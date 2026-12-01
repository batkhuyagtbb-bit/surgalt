package store

import (
	"archive/zip"
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/ClickHouse/clickhouse-go/v2"
	"github.com/ClickHouse/clickhouse-go/v2/lib/driver"
)

// ---- Өгөгдлийн сангийн сэргээлт: Backup-ийн ZIP-ээс бүрэн хоосон сан руу ----
// Зорилго: шинэ (хоосон) ClickHouse дээр service эхлэхэд сүүлийн нөөц хувилбарыг автоматаар буцааж оруулах.
// Аюулгүй байдлын зарчим: хоосон биш санд хэзээ ч бичихгүй, юуг ч DROP хийхгүй; алдаа гарвал зөвхөн энэ удаа
// оруулсан (өмнө нь хоосон байсан) хүснэгтүүдийг TRUNCATE хийнэ.

var (
	_ DBRestorer = (*ClickHouse)(nil)
	_ DBReplacer = (*ClickHouse)(nil)
)

// restoreChunkBytes — нэг INSERT-д оруулах NDJSON-ийн дээд хэмжээ (escape хийхээс өмнө). Үүнээс том ганц мөр
// өөрөө нэг багц болно; max_query_size-ийг query бүрийн бодит урттай нь тааруулж өгнө.
const restoreChunkBytes = 4 << 20

// restoreMaxLine — нэг NDJSON мөрийн дээд урт (files.backupMaxLine-тай ижил): үүнээс урт мөрийг санах ойд хураахгүй,
// алдаа буцаана (тестэд богиносгоно).
var restoreMaxLine = 64 << 20

// restoreLockKey — олон app хуулбар зэрэг эхлэхэд зөвхөн нэг нь сэргээнэ (Keeper түгжээ); нөгөө нь хүлээгээд
// сан хоосон биш болсныг хараад ErrRestoreNotEmpty авна. Replace, TruncateAll ч энэ түгжээг авна: хянагч санг
// солиж байх үед (TRUNCATE-ийн дараа сан түр хоосон) өөр хуулбарын автомат сэргээлт давхар ачаалахгүй.
const restoreLockKey = "db-restore"

// replaceJobLockKey — хянагчийн «бүрэн солих» ажил бүхэлдээ (safety backup + солих + буцаалт) — LockReplace.
const replaceJobLockKey = "db-replace-job"

// restoreTableInfo — system.tables-ийн нэг мөр.
type restoreTableInfo struct {
	name, engine string
	rows         *uint64 // total_rows; MergeTree бүлэгт мэдэгдэнэ, зарим engine-д NULL
}

// restoreColumn — system.columns-ийн нэг мөр.
type restoreColumn struct {
	Name, Type, DefaultKind string
}

// restorePlan — нэг хүснэгтийн INSERT ... SELECT ... FROM format(JSONEachRow, ...) бүтэц.
type restorePlan struct {
	Cols      []string // INSERT-ийн баганууд (хүснэгтийн дарааллаар)
	Exprs     []string // SELECT-ийн илэрхийлэл (Cols-тэй ижил дараалал)
	Structure string   // format()-ийн бүтэц: "`a` String, `b` UInt64"
	Defaulted []string // хүснэгтэд байгаа ч backup-д алга (DEFAULT илэрхийлэл ажиллана)
	Ignored   []string // backup-д байгаа ч хүснэгтэд алга (input_format_skip_unknown_fields-ээр алгасна)
}

// isViewEngine — өөрийн өгөгдөлгүй (View, MaterializedView, LiveView, WindowView) хүснэгт. Backup ч тэднийг алгасдаг.
func isViewEngine(engine string) bool { return strings.Contains(engine, "View") }

// restoreTables — одоогийн сангийн (түр биш) бүх хүснэгт.
func (c *ClickHouse) restoreTables(ctx context.Context) ([]restoreTableInfo, error) {
	var out []restoreTableInfo
	err := c.query(ctx, `SELECT name, engine, total_rows FROM system.tables
		WHERE database = currentDatabase() AND NOT is_temporary ORDER BY name`, nil, func(r driver.Rows) error {
		var t restoreTableInfo
		if err := r.Scan(&t.name, &t.engine, &t.rows); err != nil {
			return err
		}
		out = append(out, t)
		return nil
	})
	return out, err
}

// DBEmpty — одоогийн санд нэг ч мөр байхгүй бол true. MergeTree бүлэгт system.tables.total_rows-оор (хурдан,
// өгөгдлийг уншихгүй). total_rows NULL бол: орон нутгийн энгийн engine-д (Log, Memory, Buffer) нэг мөр уншиж
// шалгана; гадаад эх сурвалжтай engine-ийг (Kafka, URL, S3, Distributed, MySQL г.м.) уншихад аюултай/удаан
// тул хоосон гэж батлахгүй — false.
func (c *ClickHouse) DBEmpty(ctx context.Context) (bool, error) {
	tables, err := c.restoreTables(ctx)
	if err != nil {
		return false, err
	}
	seen := 0 // view биш хүснэгт — нэг ч харагдахгүй бол (эрхгүй г.м.) хоосон гэж батлахгүй
	for _, t := range tables {
		if isViewEngine(t.engine) {
			continue
		}
		seen++
		// Replicated/Shared: total_rows нь зөвхөн энэ replica-ийн part-ууд — шинэ replica өгөгдлөө татаж амжаагүй
		// бол 0 харагдаж, бүх кластерт давхар сэргээх эрсдэлтэй тул хоосон гэж батлахгүй.
		if strings.HasPrefix(t.engine, "Replicated") || strings.HasPrefix(t.engine, "Shared") {
			return false, nil
		}
		if t.rows != nil {
			if *t.rows > 0 {
				return false, nil
			}
			continue
		}
		switch t.engine {
		case "Null": // өгөгдөл хадгалдаггүй
			continue
		case "Log", "TinyLog", "StripeLog", "Memory", "Buffer":
			var n uint64
			if err := c.conn.QueryRow(ctx, "SELECT count() FROM (SELECT 1 FROM "+quoteIdent(t.name)+" LIMIT 1)").Scan(&n); err != nil {
				return false, fmt.Errorf("%s хүснэгт хоосон эсэхийг шалгахад: %w", t.name, err)
			}
			if n > 0 {
				return false, nil
			}
		default:
			return false, nil
		}
	}
	return seen > 0, nil
}

// restoreManifest — backup-ийн manifest.json (clickhouse_admin.go Backup бичдэг).
type restoreManifest struct {
	CreatedAt string            `json:"created_at"`
	Database  string            `json:"database"`
	Version   string            `json:"version"`
	Engine    string            `json:"engine"`
	Tables    []backupTableInfo `json:"tables"`
}

// backupZip — нээсэн backup ZIP (Restore, Replace хоёулаа ашиглана).
type backupZip struct {
	zr       *zip.ReadCloser
	man      *restoreManifest
	jsonl    map[string]*zip.File // хүснэгт → <table>.jsonl
	complete bool                 // _errors.txt алга
	errors   []string             // _errors.txt-ийн эхний мөрүүд
}

// openBackupZip — ZIP-ийг нээж manifest.json-ийг уншина (ClickHouse-ийн backup эсэхийг шалгана).
func openBackupZip(zipPath string) (*backupZip, error) {
	zr, err := zip.OpenReader(zipPath)
	if err != nil {
		return nil, fmt.Errorf("backup нээх: %w", err)
	}
	bz := &backupZip{zr: zr, jsonl: map[string]*zip.File{}, complete: true}
	var manifestFile *zip.File
	for _, f := range zr.File {
		switch {
		case f.Name == "manifest.json":
			manifestFile = f
		case f.Name == "_errors.txt":
			bz.complete = false
			bz.errors = readZipLines(f, 20)
		case strings.HasSuffix(f.Name, ".jsonl") && !strings.ContainsAny(f.Name, "/\\"):
			bz.jsonl[strings.TrimSuffix(f.Name, ".jsonl")] = f
		}
	}
	if manifestFile == nil {
		zr.Close()
		return nil, errors.New("backup-д manifest.json алга — бүрэн бус файл")
	}
	man, err := readRestoreManifest(manifestFile)
	if err != nil {
		zr.Close()
		return nil, err
	}
	if man.Engine != "" && man.Engine != "ClickHouse" {
		zr.Close()
		return nil, fmt.Errorf("backup-ийн engine %q — зөвхөн ClickHouse-ийн backup сэргээнэ", man.Engine)
	}
	bz.man = man
	return bz, nil
}

func (b *backupZip) Close() error { return b.zr.Close() }

// result — сэргээлтийн дүнгийн толгой (manifest-ээс).
func (b *backupZip) result(zipPath string) *RestoreResult {
	return &RestoreResult{File: zipPath, Complete: b.complete, Errors: b.errors, Tables: []RestoreTable{},
		CreatedAt: b.man.CreatedAt, Source: b.man.Database, Version: b.man.Version}
}

// order — оруулах дараалал: manifest-ийн хүснэгтүүд, дараа нь manifest-д байхгүй jsonl-ууд (нэрээр).
// expected — manifest-ийн мөрийн тоо.
func (b *backupZip) order() ([]string, map[string]int64) {
	expected := map[string]int64{}
	var order []string
	for _, t := range b.man.Tables {
		if _, dup := expected[t.Name]; dup {
			continue
		}
		expected[t.Name] = int64(t.Rows)
		order = append(order, t.Name)
	}
	var extra []string
	for name := range b.jsonl {
		if _, ok := expected[name]; !ok {
			extra = append(extra, name)
		}
	}
	slices.Sort(extra)
	return append(order, extra...), expected
}

// Restore — zipPath-ийн <table>.jsonl бүрийг одоогийн сангийн ижил нэртэй хүснэгт рүү оруулна.
// Санд байхгүй хүснэгтийг алгасаж (Skipped), backup-д байхгүй хүснэгтийг хоосон үлдээнэ (Missing).
// Сан хоосон биш бол ErrRestoreNotEmpty (түгжээ дотор дахин шалгана). Алдаа гарвал энэ удаа оруулсан хүснэгтүүдийг
// TRUNCATE хийж алдааг буцаана — хагас сэргээсэн сан үлдэхгүй.
func (c *ClickHouse) Restore(ctx context.Context, zipPath string) (*RestoreResult, error) {
	start := time.Now()
	unlock, err := c.lock(ctx, restoreLockKey)
	if err != nil {
		return nil, err
	}
	defer unlock()
	empty, err := c.DBEmpty(ctx)
	if err != nil {
		return nil, err
	}
	if !empty {
		return nil, ErrRestoreNotEmpty
	}
	bz, err := openBackupZip(zipPath)
	if err != nil {
		return nil, err
	}
	defer bz.Close()
	res := bz.result(zipPath)
	// Одоогийн сангийн хүснэгтүүд (view-гүй).
	tables, err := c.restoreTables(ctx)
	if err != nil {
		return nil, err
	}
	var touched []string // INSERT оролдсон хүснэгтүүд — алдаа гарвал TRUNCATE
	if err := c.loadBackup(ctx, bz, tables, res, &touched, nil); err != nil {
		if terr := c.truncateTables(ctx, touched); terr != nil {
			err = fmt.Errorf("%w; буцаах (TRUNCATE) үед: %v", err, terr)
		}
		c.forgetAll()
		return nil, err
	}
	c.forgetAll()
	res.Duration = time.Since(start)
	return res, nil
}

// Replace — хянагчийн «бүрэн солих» сэргээлт (DBReplacer): өгөгдөлтэй бүх хүснэгтийг TRUNCATE хийж zipPath-аас
// ачаална. Restore-оос ялгаа: сан хоосон байх шаардлагагүй, алдаа гарвал юуг ч цэвэрлэхгүй (дуудагч safety backup-аас
// буцаана). Санд хүрэхээс өмнөх алдаа ErrReplaceUnchanged-ийг wrap хийнэ. Ажлын турш сесс/үзэлтийн буферийн flush
// зогсож, дуусахад буфер ба уншилтын кэш хаягдана (хуучин сангийн мөр шинэ сан руу бичигдэхгүй).
func (c *ClickHouse) Replace(ctx context.Context, zipPath string, progress func(RestoreProgress)) (*RestoreResult, error) {
	start := time.Now()
	if progress == nil {
		progress = func(RestoreProgress) {}
	}
	unlock, err := c.lock(ctx, restoreLockKey)
	if err != nil {
		return nil, fmt.Errorf("%w: %w", ErrReplaceUnchanged, err)
	}
	defer unlock()
	bz, err := openBackupZip(zipPath)
	if err != nil {
		return nil, fmt.Errorf("%w: %w", ErrReplaceUnchanged, err)
	}
	defer bz.Close()
	tables, err := c.restoreTables(ctx)
	if err != nil {
		return nil, fmt.Errorf("%w: %w", ErrReplaceUnchanged, err)
	}
	trunc, err := replaceTargets(tables)
	if err != nil {
		return nil, fmt.Errorf("%w: %w", ErrReplaceUnchanged, err)
	}
	release := c.holdBuffers()
	defer func() {
		c.dropBuffers()
		release()
		c.forgetAll()
	}()
	res := bz.result(zipPath)
	progress(RestoreProgress{Phase: "truncate", TablesTotal: len(trunc)})
	if err := c.truncateTables(ctx, trunc); err != nil {
		return nil, fmt.Errorf("хүснэгтүүдийг цэвэрлэхэд (TRUNCATE): %w", err)
	}
	var touched []string
	if err := c.loadBackup(ctx, bz, tables, res, &touched, progress); err != nil {
		return nil, err
	}
	res.Duration = time.Since(start)
	return res, nil
}

// TruncateAll — өгөгдөлтэй бүх хүснэгтийг хоосолно (DBReplacer: хоосон сан руу сэргээж бүтэлгүйтвэл буцаах).
func (c *ClickHouse) TruncateAll(ctx context.Context) error {
	unlock, err := c.lock(ctx, restoreLockKey)
	if err != nil {
		return err
	}
	defer unlock()
	tables, err := c.restoreTables(ctx)
	if err != nil {
		return err
	}
	trunc, err := replaceTargets(tables)
	if err != nil {
		return err
	}
	release := c.holdBuffers()
	defer func() {
		c.dropBuffers()
		release()
		c.forgetAll()
	}()
	return c.truncateTables(ctx, trunc)
}

// LockReplace — DBReplacer: бүх хуулбарт нэг л «бүрэн солих» ажил.
func (c *ClickHouse) LockReplace(ctx context.Context) (func(), error) {
	return c.lock(ctx, replaceJobLockKey)
}

// FlushBuffers — DBReplacer: санах ойн сесс, хуудас үзэлтийн буферийг одоо сан руу бичнэ (safety backup-д орно).
func (c *ClickHouse) FlushBuffers(ctx context.Context) {
	if c.sess != nil {
		c.sess.flush(ctx)
	}
	if c.visits != nil {
		c.visits.flush(ctx)
	}
}

// holdBuffers — бичилтийн буферийн flush-ийг зогсооно (буцаасан функцийг дуудтал).
func (c *ClickHouse) holdBuffers() (release func()) {
	var rs []func()
	if c.sess != nil {
		rs = append(rs, c.sess.hold())
	}
	if c.visits != nil {
		rs = append(rs, c.visits.hold())
	}
	return func() {
		for _, r := range rs {
			r()
		}
	}
}

// dropBuffers — бичилтийн буферийн бүх бичлэгийг (бичигдээгүй өөрчлөлтийн хамт) хаяна: сан солигдсон тул хуучин сангийн
// сесс/үзэлт шинэ сан руу бичигдэх ёсгүй; дараагийн хандалт сангаас дахин ачаална.
func (c *ClickHouse) dropBuffers() {
	if c.sess != nil {
		c.sess.drop(func(*StudySession) bool { return true })
	}
	if c.visits != nil {
		c.visits.clear()
	}
}

// replaceTargets — бүрэн солих үед TRUNCATE хийх хүснэгтүүд: орон нутгийн өгөгдөлтэй engine (MergeTree бүлэг —
// Replicated/Shared ч, Log бүлэг, Memory). View, Null-ийг алгасна. Бусад engine (Buffer, Distributed, Kafka, URL, S3,
// MySQL, Dictionary г.м.) гадаад эх сурвалж эсвэл өөр хүснэгт рүү дамжуулдаг тул TRUNCATE хийх нь аюултай/утгагүй —
// ийм хүснэгт байвал санд хүрэлгүй татгалзана.
func replaceTargets(tables []restoreTableInfo) ([]string, error) {
	var out []string
	for _, t := range tables {
		switch {
		case isViewEngine(t.engine), t.engine == "Null":
			continue
		case strings.HasSuffix(t.engine, "MergeTree"), t.engine == "Log", t.engine == "TinyLog", t.engine == "StripeLog", t.engine == "Memory":
			out = append(out, t.name)
		default:
			return nil, fmt.Errorf("%s хүснэгтийн engine %q — бүрэн солих сэргээлтэд TRUNCATE хийх нь аюултай тул татгалзав", t.name, t.engine)
		}
	}
	return out, nil
}

// loadBackup — bz-ийн хүснэгт бүрийг одоогийн сангийн ижил нэртэй хүснэгт рүү оруулна (Restore, Replace). Санд байхгүй
// хүснэгтийг алгасаж (Skipped), manifest-д байгаа ч файлгүйг зөрүүд (Mismatches), backup-д байхгүй хүснэгтийг Missing-д
// тэмдэглэнэ. touched — INSERT эхэлсэн хүснэгтүүд (алдаа гарвал дуудагч цэвэрлэнэ). progress nil байж болно.
func (c *ClickHouse) loadBackup(ctx context.Context, bz *backupZip, tables []restoreTableInfo, res *RestoreResult, touched *[]string, progress func(RestoreProgress)) error {
	if progress == nil {
		progress = func(RestoreProgress) {}
	}
	// Одоогийн сангийн хүснэгт, баганууд (view-гүй).
	dbCols := map[string][]restoreColumn{}
	for _, t := range tables {
		if !isViewEngine(t.engine) {
			dbCols[t.name] = nil
		}
	}
	err := c.query(ctx, `SELECT table, name, type, default_kind FROM system.columns
		WHERE database = currentDatabase() ORDER BY table, position`, nil, func(r driver.Rows) error {
		var table string
		var col restoreColumn
		if err := r.Scan(&table, &col.Name, &col.Type, &col.DefaultKind); err != nil {
			return err
		}
		if cols, ok := dbCols[table]; ok {
			dbCols[table] = append(cols, col)
		}
		return nil
	})
	if err != nil {
		return err
	}
	order, expected := bz.order()
	total := len(order)
	for i, name := range order {
		exp, inManifest := expected[name]
		if !inManifest {
			exp = -1
		}
		f, ok := bz.jsonl[name]
		if !ok {
			// manifest-д байгаа ч файл нь алга — эвдэрсэн backup; зөрүүг тэмдэглээд үргэлжилнэ.
			res.Mismatches = append(res.Mismatches, RestoreMismatch{Table: name, Expected: exp})
			continue
		}
		cols, ok := dbCols[name]
		if !ok {
			res.Skipped = append(res.Skipped, name)
			continue
		}
		base := res.Rows
		progress(RestoreProgress{Phase: "load", Table: name, TablesDone: i, TablesTotal: total, Rows: base})
		rt, err := c.restoreTable(ctx, f, name, cols, func() { *touched = append(*touched, name) }, func(done uint64) {
			progress(RestoreProgress{Phase: "load", Table: name, TablesDone: i, TablesTotal: total, Rows: base + done})
		})
		if err != nil {
			return err
		}
		rt.Expected = exp
		res.Tables = append(res.Tables, rt)
		res.Rows += rt.Rows
		if exp >= 0 && uint64(exp) != rt.Rows {
			res.Mismatches = append(res.Mismatches, RestoreMismatch{Table: name, Expected: exp, Restored: rt.Rows})
		}
	}
	progress(RestoreProgress{Phase: "load", TablesDone: total, TablesTotal: total, Rows: res.Rows})
	// Сэргээсэн мөрүүдийн ver (цаг нь урагшилсан серверээс авсан нөөц ч) шинэ бичилтийг дарахгүй байх (best-effort).
	var withVer []string
	for _, rt := range res.Tables {
		for _, col := range dbCols[rt.Name] {
			if col.Name == "ver" && col.Type == "UInt64" && rt.Rows > 0 {
				withVer = append(withVer, rt.Name)
			}
		}
	}
	_ = c.raiseVersions(ctx, withVer)
	for _, t := range tables {
		if isViewEngine(t.engine) {
			continue
		}
		if _, ok := bz.jsonl[t.name]; !ok {
			res.Missing = append(res.Missing, t.name)
		}
	}
	return nil
}

// raiseVer — процесс доторх хувилбарын тоолуурыг (ver()) хамгийн багадаа v болгоно: шинэ бичилт ReplacingMergeTree-д
// сэргээсэн мөрөөс үргэлж их ver-тэй байна.
func raiseVer(v uint64) {
	verMu.Lock()
	if v > lastVer {
		lastVer = v
	}
	verMu.Unlock()
}

// raiseVersions — tables-ийн max(ver)-ээр тоолуурыг өсгөнө (нэг query).
func (c *ClickHouse) raiseVersions(ctx context.Context, tables []string) error {
	if len(tables) == 0 {
		return nil
	}
	parts := make([]string, len(tables))
	for i, t := range tables {
		parts[i] = "SELECT max(ver) AS v FROM " + quoteIdent(t)
	}
	var v uint64
	if err := c.conn.QueryRow(ctx, "SELECT max(v) FROM ("+strings.Join(parts, " UNION ALL ")+")").Scan(&v); err != nil {
		return err
	}
	raiseVer(v)
	return nil
}

// restoreTable — нэг <table>.jsonl-ийг багцаар оруулна. Багана: хүснэгтийн (MATERIALIZED/ALIAS/EPHEMERAL-гүй)
// баганууд ∩ эхний мөрийн түлхүүрүүд — хуучин backup-д байхгүй баганад DEFAULT илэрхийлэл ажиллана.
// touch — эхний INSERT-ээс өмнө дуудагдана (алдаа гарвал TRUNCATE хийх жагсаалтад). onChunk — багц бүрийн дараа
// энэ хүснэгтээс одоог хүртэл оруулсан мөрийн тоогоор (nil байж болно).
func (c *ClickHouse) restoreTable(ctx context.Context, f *zip.File, table string, cols []restoreColumn, touch func(), onChunk func(done uint64)) (RestoreTable, error) {
	rt := RestoreTable{Name: table}
	rc, err := f.Open()
	if err != nil {
		return rt, fmt.Errorf("%s.jsonl нээх: %w", table, err)
	}
	defer rc.Close()
	var plan *restorePlan
	var done uint64
	rows, err := restoreChunks(rc, restoreChunkBytes, func(chunk []byte, lines int) error {
		if plan == nil {
			first := chunk[:bytes.IndexByte(chunk, '\n')]
			var keys map[string]json.RawMessage
			if err := json.Unmarshal(first, &keys); err != nil {
				return fmt.Errorf("%s.jsonl: эхний мөр JSON обьект биш: %w", table, err)
			}
			p := buildRestorePlan(cols, keys)
			if len(p.Cols) == 0 {
				return fmt.Errorf("%s.jsonl: хүснэгтийн аль ч баганатай таарах түлхүүр алга", table)
			}
			plan = &p
			rt.Defaulted, rt.Ignored = p.Defaulted, p.Ignored
			touch()
		}
		q := restoreInsertSQL(table, *plan, chunk)
		if err := c.conn.Exec(clickhouse.Context(ctx, clickhouse.WithSettings(restoreSettings(len(q)))), q); err != nil {
			return fmt.Errorf("%s: %d–%d-р мөрийг оруулахад: %w", table, done+1, done+uint64(lines), shortErr{err})
		}
		done += uint64(lines)
		if onChunk != nil {
			onChunk(done)
		}
		return nil
	})
	rt.Rows = rows
	return rt, err
}

// restoreSettings — сэргээх INSERT-ийн тохиргоо. max_query_size — өгөгдөл query-ийн текстэд орох тул бодит
// урт + нөөц. Синхрон (async_insert=0), давхардал хасахгүй (insert_deduplicate=0: ижил агуулгатай хоёр багц
// Replicated хүснэгтэд «давхардал» гэж хаягдахаас сэргийлнэ). log_queries_cut_to_length — query_log ба серверийн
// логт query-ийн толгой хэсэг л үлдэнэ (анхдагч 100KB бол багц бүрийн мөрүүд — нууц үгийн hash, утас — тэнд хуулбарлагдана).
func restoreSettings(queryLen int) clickhouse.Settings {
	return clickhouse.Settings{
		"max_query_size":                   queryLen + 1<<20,
		"input_format_skip_unknown_fields": 1,
		"input_format_null_as_default":     1,
		"date_time_input_format":           "best_effort",
		"async_insert":                     0,
		"insert_deduplicate":               0,
		"max_partitions_per_insert_block":  0,
		"log_queries_cut_to_length":        2048,
	}
}

// shortErr — ClickHouse-ийн алдааны текстийг (задлалтын алдаа мөрийн хэсгийг иш татдаг, query-ийн хэсэг орж
// болзошгүй) логт хэт урт/нууц өгөгдөлтэй гарахаас сэргийлж таслана. errors.Is/As-д эх алдаа хэвээр.
type shortErr struct{ err error }

const shortErrMax = 1500

func (e shortErr) Error() string {
	s := e.err.Error()
	if len(s) <= shortErrMax {
		return s
	}
	cut := shortErrMax
	for cut > 0 && !utf8.RuneStart(s[cut]) {
		cut--
	}
	return s[:cut] + fmt.Sprintf("… (%d байт таслав)", len(s)-cut)
}

func (e shortErr) Unwrap() error { return e.err }

// truncateTables — алдааны дараа энэ удаа оруулсан хүснэгтүүдийг хоосолно (өмнө нь хоосон байсныг Restore
// түгжээ дотор шалгасан). ctx цуцлагдсан (service зогсоосон) байсан ч цэвэрлэгээ хийгдэнэ.
func (c *ClickHouse) truncateTables(ctx context.Context, tables []string) error {
	if len(tables) == 0 {
		return nil
	}
	cctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Minute)
	defer cancel()
	var errs []error
	for _, t := range tables {
		if err := c.conn.Exec(cctx, "TRUNCATE TABLE IF EXISTS "+quoteIdent(t)); err != nil {
			errs = append(errs, fmt.Errorf("%s: %w", t, err))
		}
	}
	return errors.Join(errs...)
}

func readRestoreManifest(f *zip.File) (*restoreManifest, error) {
	rc, err := f.Open()
	if err != nil {
		return nil, fmt.Errorf("manifest.json нээх: %w", err)
	}
	defer rc.Close()
	var m restoreManifest
	if err := json.NewDecoder(io.LimitReader(rc, 64<<20)).Decode(&m); err != nil {
		return nil, fmt.Errorf("manifest.json уншихад: %w", err)
	}
	return &m, nil
}

// readZipLines — жижиг текст файлын эхний max мөр (_errors.txt-ийг логт харуулахад).
func readZipLines(f *zip.File, max int) []string {
	rc, err := f.Open()
	if err != nil {
		return nil
	}
	defer rc.Close()
	var out []string
	sc := bufio.NewScanner(io.LimitReader(rc, 1<<20))
	for sc.Scan() && len(out) < max {
		if line := strings.TrimSpace(sc.Text()); line != "" {
			out = append(out, line)
		}
	}
	return out
}

// ---- цэвэр (ClickHouse-гүй тестлэгддэг) туслахууд ----

// restoreChunks — r-ээс NDJSON мөрүүдийг уншиж, нийт хэмжээ нь limit-ээс хэтрэхгүй багцаар fn-д дамжуулна.
// Хоосон мөрийг алгасна (CRLF-ийг ч цэвэрлэнэ); багц дахь мөр бүр '\n'-ээр төгсөнө. limit-ээс том ганц мөр
// өөрөө нэг багц болно. chunk-ийг fn буцсаны дараа дахин ашиглана (хадгалж болохгүй).
// Буцаах утга — амжилттай fn-д дамжсан мөрийн нийт тоо.
func restoreChunks(r io.Reader, limit int, fn func(chunk []byte, lines int) error) (uint64, error) {
	br := bufio.NewReaderSize(r, 1<<20)
	var chunk, line []byte
	var total uint64
	n := 0
	flush := func() error {
		if n == 0 {
			return nil
		}
		if err := fn(chunk, n); err != nil {
			return err
		}
		total += uint64(n)
		chunk, n = chunk[:0], 0
		return nil
	}
	for {
		line = line[:0]
		var err error
		for {
			var part []byte
			part, err = br.ReadSlice('\n')
			if len(line)+len(part) > restoreMaxLine { // санах ойд хязгааргүй хураахгүй
				return total, fmt.Errorf("%d-р мөр хэт урт (%d MB-аас их)", total+uint64(n)+1, restoreMaxLine>>20)
			}
			line = append(line, part...)
			if err != bufio.ErrBufferFull {
				break
			}
		}
		if err != nil && err != io.EOF {
			return total, err
		}
		if t := bytes.TrimSpace(line); len(t) > 0 {
			if n > 0 && len(chunk)+len(t)+1 > limit {
				if ferr := flush(); ferr != nil {
					return total, ferr
				}
			}
			chunk = append(chunk, t...)
			chunk = append(chunk, '\n')
			n++
		}
		if err == io.EOF {
			break
		}
	}
	return total, flush()
}

// buildRestorePlan — хүснэгтийн баганууд (system.columns-ийн дарааллаар) ба backup-ийн түлхүүрүүдээс INSERT-ийн
// бүтцийг гаргана. MATERIALIZED / ALIAS / EPHEMERAL баганыг оруулахгүй (бичиж болохгүй, тооцоологдоно).
func buildRestorePlan(cols []restoreColumn, keys map[string]json.RawMessage) restorePlan {
	var p restorePlan
	var parts []string
	insertable := map[string]bool{}
	for _, c := range cols {
		switch strings.ToUpper(c.DefaultKind) {
		case "MATERIALIZED", "ALIAS", "EPHEMERAL":
			continue
		}
		insertable[c.Name] = true
		if _, ok := keys[c.Name]; !ok {
			p.Defaulted = append(p.Defaulted, c.Name)
			continue
		}
		st, expr := restoreColumnSQL(c.Name, c.Type)
		p.Cols = append(p.Cols, c.Name)
		p.Exprs = append(p.Exprs, expr)
		parts = append(parts, quoteIdent(c.Name)+" "+st)
	}
	for k := range keys {
		if !insertable[k] {
			p.Ignored = append(p.Ignored, k)
		}
	}
	slices.Sort(p.Ignored)
	p.Structure = strings.Join(parts, ", ")
	return p
}

// restoreColumnSQL — нэг баганын format()-ийн бүтцэд зарлах төрөл ба SELECT-ийн илэрхийлэл.
// Ихэнх төрлийг зорилтот төрлөөр нь шууд уншина. Date/Date32/DateTime/DateTime64 (Nullable, LowCardinality
// бүрхүүлтэй ч) нь String-ээр уншигдаж parseDateTime64BestEffortOr{Zero,Null}-оор хөрвөнө: Go
// "2026-11-30T10:56:55.123Z" / "+08:00" (RFC3339, бүс, цагтай) бичдэг тул Date-ийн энгийн уншилт татгалздаг, эвдэрсэн
// утга бүх INSERT-ийг унагах ёсгүй (OrZero → 1970-01-01, Nullable бол NULL).
//   - Нарийвчлал: DateTime64(P)-д P (зорилтот багана үүнээс илүүг хадгалахгүй; 9-өөр уншвал Int64 наносекунд
//     1677–2262 оноос гадуур халина), DateTime/Date-д 0.
//   - Date/Date32: драйвер Date-ийг серверийн бүсийн шөнө дунд болгож бичдэг ("…T00:00:00+08:00") тул эхний 10
//     тэмдэгтийг (огноог) л авна — UTC руу шилжүүлбэл өмнөх өдөр болох байсан.
func restoreColumnSQL(name, typ string) (structType, expr string) {
	id := quoteIdent(name)
	base, nullable := unwrapCHType(typ)
	prec, src := 0, id
	switch {
	case base == "Date" || base == "Date32":
		src = "substring(" + id + ", 1, 10)"
	case base == "DateTime" || strings.HasPrefix(base, "DateTime("):
	case strings.HasPrefix(base, "DateTime64("):
		prec = dateTime64Precision(base)
	default:
		return typ, id
	}
	fn, st := "parseDateTime64BestEffortOrZero", "String"
	if nullable {
		fn, st = "parseDateTime64BestEffortOrNull", "Nullable(String)"
	}
	return st, "CAST(" + fn + "(" + src + ", " + strconv.Itoa(prec) + ", 'UTC') AS " + typ + ")"
}

// unwrapCHType — LowCardinality(...) ба Nullable(...) бүрхүүлийг (ямар ч дарааллаар) хуулж үндсэн төрлийг буцаана.
func unwrapCHType(typ string) (base string, nullable bool) {
	base = strings.TrimSpace(typ)
	for {
		switch {
		case strings.HasPrefix(base, "LowCardinality(") && strings.HasSuffix(base, ")"):
			base = strings.TrimSpace(base[len("LowCardinality(") : len(base)-1])
		case strings.HasPrefix(base, "Nullable(") && strings.HasSuffix(base, ")"):
			base, nullable = strings.TrimSpace(base[len("Nullable("):len(base)-1]), true
		default:
			return base, nullable
		}
	}
}

// dateTime64Precision — "DateTime64(3, 'UTC')" → 3. Уншиж чадахгүй бол 3 (ClickHouse-ийн анхдагч).
func dateTime64Precision(base string) int {
	s := strings.TrimPrefix(base, "DateTime64(")
	if i := strings.IndexAny(s, ",)"); i >= 0 {
		s = s[:i]
	}
	if p, err := strconv.Atoi(strings.TrimSpace(s)); err == nil && p >= 0 && p <= 9 {
		return p
	}
	return 3
}

// restoreInsertSQL — нэг багцын INSERT. Өгөгдөл ба бүтэц нь нэг хашилттай string literal болж query-д орно.
func restoreInsertSQL(table string, p restorePlan, data []byte) string {
	b := make([]byte, 0, len(data)+len(data)/8+len(p.Structure)+64*len(p.Cols)+128)
	b = append(b, "INSERT INTO "...)
	b = append(b, quoteIdent(table)...)
	b = append(b, " ("...)
	for i, c := range p.Cols {
		if i > 0 {
			b = append(b, ", "...)
		}
		b = append(b, quoteIdent(c)...)
	}
	b = append(b, ") SELECT "...)
	b = append(b, strings.Join(p.Exprs, ", ")...)
	b = append(b, " FROM format(JSONEachRow, "...)
	b = appendCHString(b, []byte(p.Structure))
	b = append(b, ", "...)
	b = appendCHString(b, data)
	b = append(b, ')')
	return string(b)
}

// chStringLiteral — s-ийг ClickHouse-ийн нэг хашилттай string literal болгоно (тестэд, жижиг утгад).
func chStringLiteral(s string) string { return string(appendCHString(nil, []byte(s))) }

// appendCHString — ClickHouse-ийн нэг хашилттай string literal үүсгэнэ: ташуу зураас бүрийг давхарлана,
// нэг хашилтын өмнө ташуу зураас тавина, NUL байтыг \0 болгоно. Литерал доторх бусад тэмдэгт (мөр шилжилт, UTF-8,
// '?' г.м.) байгаагаараа үлдэнэ; ташуу зураас бүрийг давхарласан тул JSON-ий escape (\" \n \t, \uXXXX)
// ClickHouse-ийн литерал задлалтаар өөрчлөгдөхгүй.
func appendCHString(dst, s []byte) []byte {
	dst = append(dst, '\'')
	for _, ch := range s {
		switch ch {
		case '\\':
			dst = append(dst, '\\', '\\')
		case '\'':
			dst = append(dst, '\\', '\'')
		case 0:
			dst = append(dst, '\\', '0')
		default:
			dst = append(dst, ch)
		}
	}
	return append(dst, '\'')
}
