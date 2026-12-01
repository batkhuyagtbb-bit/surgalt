package files

import (
	"archive/zip"
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
)

// ---- Хянагчийн сэргээлт: хуулсан ZIP-ийг шалгах, сэргээхийн өмнөх гүн шалгалт, тэмдэг, төлөв ----
// Backup ZIP-ийн хэлбэр (store.ClickHouse.Backup): manifest.json + хүснэгт бүр <table>.jsonl (NDJSON) + (алдаатай бол)
// _errors.txt. Гаднаас ирсэн файлыг дискэнд задлахгүй — archive/zip-ээр урсгаж уншина; зарласан хэмжээ (UncompressedSize64)
// нь уншилтын үед archive/zip-ээр хязгаарлагддаг тул төв директорын хэмжээ, харьцааг шалгах нь zip bomb-оос хамгаална.

// Хуулах ZIP-ийн хязгаар.
const (
	BackupUploadMax       int64  = 2 << 30  // хуулах ZIP-ийн дээд хэмжээ (Config.BackupUploadMax-аар өөрчилнө)
	BackupMaxEntries             = 1000     // ZIP доторх файлын дээд тоо
	BackupMaxUncompressed uint64 = 64 << 30 // задарсан нийт хэмжээ
	BackupMaxRatio               = 200      // нийт задарсан / шахсан харьцааны дээд хязгаар
	BackupMaxEntryRatio          = 500      // нэг файлын харьцааны дээд хязгаар (backupRatioMinBytes-аас том файлд)
	backupRatioMinBytes          = 1 << 20  // үүнээс бага задарсан хэмжээнд харьцааг шалгахгүй (жижиг файл хэт шахагддаг)
	backupManifestMax            = 8 << 20  // manifest.json-ийн дээд хэмжээ
)

// ErrBadBackup — нөөц ZIP-ийн бүтэц буруу (400). Дэлгэрэнгүй шалтгаан нь алдааны текстэд (монголоор).
var ErrBadBackup = errors.New("нөөц файл буруу")

type badBackupError struct{ msg string }

func (e *badBackupError) Error() string        { return e.msg }
func (e *badBackupError) Is(target error) bool { return target == ErrBadBackup }

func badBackup(format string, a ...any) error { return &badBackupError{msg: fmt.Sprintf(format, a...)} }

// backupTableRe — ZIP доторх хүснэгтийн нэр (<table>.jsonl): зөвхөн латин үсэг, тоо, доогуур зураас.
var backupTableRe = regexp.MustCompile(`^[A-Za-z0-9_]{1,128}$`)

// BackupTable — manifest.json доторх нэг хүснэгт.
type BackupTable struct {
	Name string `json:"name"`
	Rows uint64 `json:"rows"`
}

// BackupManifest — InspectBackup-ийн дүн.
type BackupManifest struct {
	CreatedAt    string        `json:"created_at"`
	Database     string        `json:"database"`
	Version      string        `json:"version"`
	Engine       string        `json:"engine"`
	Tables       []BackupTable `json:"tables"`
	Rows         uint64        `json:"rows"`         // manifest-ийн нийт мөр
	Complete     bool          `json:"complete"`     // _errors.txt алга
	Uncompressed uint64        `json:"uncompressed"` // зарласан задарсан нийт хэмжээ
}

// InspectBackup — ZIP-ийн бүтцийг хатуу шалгана (хуулах, сэргээхийн өмнө): файлын тоо, нэр (замгүй, «..»-гүй,
// зөвхөн manifest.json / _errors.txt / <table>.jsonl), давхардал, шахалтын арга, задарсан хэмжээ ба харьцаа
// (zip bomb), manifest.json уншигдаж буй эсэх, manifest-ийн хүснэгтүүд ба .jsonl файлууд яг таарч буй эсэх.
// Зөвхөн төв директор ба manifest.json-ийг уншина (хурдан).
func InspectBackup(path string) (BackupManifest, error) {
	zr, err := zip.OpenReader(path)
	if err != nil && !errors.Is(err, zip.ErrInsecurePath) {
		return BackupManifest{}, badBackup("ZIP файл биш эсвэл эвдэрсэн байна")
	}
	if zr == nil {
		return BackupManifest{}, badBackup("ZIP файл биш эсвэл эвдэрсэн байна")
	}
	defer zr.Close()
	bm, _, err := inspectZip(&zr.Reader)
	return bm, err
}

// inspectZip — InspectBackup-ийн цөм; хүснэгт бүрийн *zip.File-ийг (manifest-ийн дарааллаар) буцаана.
func inspectZip(zr *zip.Reader) (BackupManifest, []*zip.File, error) {
	var bm BackupManifest
	if len(zr.File) == 0 {
		return bm, nil, badBackup("ZIP хоосон байна")
	}
	if len(zr.File) > BackupMaxEntries {
		return bm, nil, badBackup("ZIP-д хэт олон файл байна (%d > %d)", len(zr.File), BackupMaxEntries)
	}
	jsonl := map[string]*zip.File{}
	var manifest *zip.File
	bm.Complete = true
	var comp, unc uint64
	for _, f := range zr.File {
		name := f.Name
		if name == "" || name == "." || name == ".." || strings.ContainsAny(name, "/\\:\x00") || f.Mode()&fs.ModeType != 0 {
			return bm, nil, badBackup("ZIP доторх файлын нэр зөвшөөрөгдөөгүй: %q (хавтас, зам агуулж болохгүй)", name)
		}
		if f.Method != zip.Store && f.Method != zip.Deflate {
			return bm, nil, badBackup("%s: дэмжигдээгүй шахалтын арга", name)
		}
		switch {
		case name == "manifest.json":
			if manifest != nil {
				return bm, nil, badBackup("manifest.json давхардсан байна")
			}
			manifest = f
		case name == "_errors.txt":
			bm.Complete = false
		case strings.HasSuffix(name, ".jsonl"):
			t := strings.TrimSuffix(name, ".jsonl")
			if !backupTableRe.MatchString(t) {
				return bm, nil, badBackup("ZIP доторх файлын нэр зөвшөөрөгдөөгүй: %q", name)
			}
			if jsonl[t] != nil {
				return bm, nil, badBackup("%s давхардсан байна", name)
			}
			jsonl[t] = f
		default:
			return bm, nil, badBackup("ZIP-д үл мэдэгдэх файл байна: %q (зөвхөн manifest.json, <хүснэгт>.jsonl)", name)
		}
		comp += f.CompressedSize64
		unc += f.UncompressedSize64
		if f.UncompressedSize64 > backupRatioMinBytes && f.UncompressedSize64/max(f.CompressedSize64, 1) > BackupMaxEntryRatio {
			return bm, nil, badBackup("%s: шахалтын харьцаа хэт өндөр — zip bomb байж болзошгүй тул татгалзав", name)
		}
	}
	if unc > BackupMaxUncompressed {
		return bm, nil, badBackup("задарсан нийт хэмжээ хэт их (%d GB-аас их)", BackupMaxUncompressed>>30)
	}
	if unc > backupRatioMinBytes && unc/max(comp, 1) > BackupMaxRatio {
		return bm, nil, badBackup("шахалтын харьцаа хэт өндөр — zip bomb байж болзошгүй тул татгалзав")
	}
	bm.Uncompressed = unc
	if manifest == nil {
		return bm, nil, badBackup("manifest.json алга — нөөц хувилбар бүрэн бус")
	}
	if manifest.UncompressedSize64 > backupManifestMax {
		return bm, nil, badBackup("manifest.json хэт том байна")
	}
	rc, err := manifest.Open()
	if err != nil {
		return bm, nil, badBackup("manifest.json нээгдсэнгүй")
	}
	var m struct {
		CreatedAt string        `json:"created_at"`
		Database  string        `json:"database"`
		Version   string        `json:"version"`
		Engine    string        `json:"engine"`
		Tables    []BackupTable `json:"tables"`
	}
	err = json.NewDecoder(io.LimitReader(rc, backupManifestMax)).Decode(&m)
	rc.Close()
	if err != nil {
		return bm, nil, badBackup("manifest.json уншигдсангүй (JSON буруу)")
	}
	if m.Engine != "" && m.Engine != "ClickHouse" {
		return bm, nil, badBackup("manifest.json: engine %q — зөвхөн ClickHouse-ийн нөөцийг сэргээнэ", m.Engine)
	}
	if len(m.Tables) == 0 {
		return bm, nil, badBackup("manifest.json-д хүснэгт алга")
	}
	bm.CreatedAt, bm.Database, bm.Version, bm.Engine, bm.Tables = m.CreatedAt, m.Database, m.Version, m.Engine, m.Tables
	seen := make(map[string]bool, len(m.Tables))
	order := make([]*zip.File, 0, len(m.Tables))
	for _, t := range m.Tables {
		if !backupTableRe.MatchString(t.Name) {
			return bm, nil, badBackup("manifest.json: хүснэгтийн нэр зөвшөөрөгдөөгүй: %q", t.Name)
		}
		if seen[t.Name] {
			return bm, nil, badBackup("manifest.json: %s хүснэгт давхардсан", t.Name)
		}
		seen[t.Name] = true
		f := jsonl[t.Name]
		if f == nil {
			return bm, nil, badBackup("manifest.json-д бүртгэлтэй %s хүснэгтийн файл (%s.jsonl) алга", t.Name, t.Name)
		}
		order = append(order, f)
		bm.Rows += t.Rows
	}
	for t := range jsonl {
		if !seen[t] {
			return bm, nil, badBackup("%s.jsonl manifest.json-д бүртгэлгүй байна", t)
		}
	}
	return bm, order, nil
}

// VerifyBackupData — бүх .jsonl файлыг бүрэн задалж (CRC, зарласан хэмжээг archive/zip шалгана) мөр бүр JSON обьект
// ('{'-ээр эхэлсэн) бөгөөд мөрийн тоо manifest-тай яг таарч буйг шалгана. Удаан (бүх өгөгдлийг уншина) — сэргээлтийн
// өмнө, сайт хэвийн ажиллаж байхад дуудна: эвдэрсэн файлыг сан өөрчлөгдөхөөс өмнө илрүүлнэ.
// progress(хүснэгт, дууссан, нийт) — хүснэгт бүрийн өмнө.
func VerifyBackupData(ctx context.Context, path string, progress func(table string, done, total int)) (BackupManifest, error) {
	zr, err := zip.OpenReader(path)
	if err != nil && !errors.Is(err, zip.ErrInsecurePath) {
		return BackupManifest{}, badBackup("ZIP файл биш эсвэл эвдэрсэн байна")
	}
	if zr == nil {
		return BackupManifest{}, badBackup("ZIP файл биш эсвэл эвдэрсэн байна")
	}
	defer zr.Close()
	bm, order, err := inspectZip(&zr.Reader)
	if err != nil {
		return bm, err
	}
	for i, f := range order {
		t := bm.Tables[i]
		if progress != nil {
			progress(t.Name, i, len(order))
		}
		rc, err := f.Open()
		if err != nil {
			return bm, badBackup("%s нээгдсэнгүй: %v", f.Name, err)
		}
		n, err := countJSONLRows(ctx, rc)
		rc.Close()
		if err != nil {
			if ctx.Err() != nil {
				return bm, ctx.Err()
			}
			return bm, badBackup("%s: %v", f.Name, err)
		}
		if n != t.Rows {
			return bm, badBackup("%s: мөрийн тоо manifest-тай зөрж байна (manifest %d, файлд %d) — файл эвдэрсэн байж болзошгүй", f.Name, t.Rows, n)
		}
	}
	if progress != nil {
		progress("", len(order), len(order))
	}
	return bm, nil
}

// backupMaxLine — NDJSON-ийн нэг мөрийн дээд урт (store-ийн restoreMaxLine-тай ижил). Үүнээс урт мөртэй нөөцийг
// TRUNCATE-ээс өмнө татгалзана (тестэд богиносгоно).
var backupMaxLine = 64 << 20

// countJSONLRows — хоосон биш мөрийн тоо (store-ийн restoreChunks-тай ижил дүрэм: зөвхөн хоосон зай/CR-тай мөрийг
// алгасна). Хоосон биш мөр бүр хүчинтэй JSON обьект ('{', json.Valid) байх ёстой; backupMaxLine-аас урт мөрийг
// хураахгүй, алдаа буцаана.
func countJSONLRows(ctx context.Context, r io.Reader) (uint64, error) {
	var n uint64
	err := scanJSONL(ctx, r, func(line []byte) error {
		if line[0] != '{' || !json.Valid(line) {
			return fmt.Errorf("%d-р мөр JSON обьект биш (эсвэл эвдэрсэн)", n+1)
		}
		n++
		return nil
	})
	return n, err
}

// scanJSONL — хоосон биш мөр бүрийг (хоосон зайг хассан) fn-д дамжуулна; line-ийг fn буцсаны дараа дахин ашиглана.
func scanJSONL(ctx context.Context, r io.Reader, fn func(line []byte) error) error {
	br := bufio.NewReaderSize(r, 1<<20)
	var line []byte
	var count uint64
	for {
		line = line[:0]
		var err error
		for {
			var part []byte
			part, err = br.ReadSlice('\n')
			if len(line)+len(part) > backupMaxLine {
				return fmt.Errorf("%d-р мөр хэт урт (%d MB-аас их)", count+1, backupMaxLine>>20)
			}
			line = append(line, part...)
			if err != bufio.ErrBufferFull {
				break
			}
		}
		if err != nil && err != io.EOF {
			return err
		}
		if t := bytes.TrimSpace(line); len(t) > 0 {
			count++
			if ferr := fn(t); ferr != nil {
				return ferr
			}
		}
		if err == io.EOF {
			return nil
		}
		if count%4096 == 0 && ctx.Err() != nil {
			return ctx.Err()
		}
	}
}

// importMu — хуулсан файлын нэрийг давхцуулахгүй (нэр сонгох + rename нэг дор).
var importMu sync.Mutex

// ImportBackup — хянагчийн хуулсан ZIP-ийг (r) <backups>/-д түр файл руу урсгаж бичнэ: limit-ээс хэтэрвэл ErrTooLarge,
// InspectBackup-ийг давахгүй бол ErrBadBackup; бүрэн бус (_errors.txt-тэй) эсвэл нэг ч мөргүй нөөцийг хүлээж авахгүй
// (бүрэн солих сэргээлтэд ашиглах боломжгүй). Амжилттай бол серверийн үүсгэсэн нэрээр (surgalt-upload-…) атомик
// байдлаар нэрлэнэ. Ямар ч алдаанд түр файл устна. r-ийн алдааг (ж. *http.MaxBytesError) wrap хийж буцаана.
func (s *Store) ImportBackup(r io.Reader, limit int64) (BackupInfo, BackupManifest, error) {
	dir := s.BackupsDir()
	if err := os.MkdirAll(dir, 0o750); err != nil {
		return BackupInfo{}, BackupManifest{}, err
	}
	f, err := os.CreateTemp(dir, "upload-*.zip.tmp")
	if err != nil {
		return BackupInfo{}, BackupManifest{}, err
	}
	tmp := f.Name()
	keep := false
	defer func() {
		if !keep {
			_ = f.Close()
			_ = os.Remove(tmp)
		}
	}()
	n, err := io.Copy(f, io.LimitReader(r, limit+1))
	if err != nil {
		return BackupInfo{}, BackupManifest{}, fmt.Errorf("файл хүлээн авахад: %w", err)
	}
	if n > limit {
		return BackupInfo{}, BackupManifest{}, ErrTooLarge
	}
	if err := f.Sync(); err != nil {
		return BackupInfo{}, BackupManifest{}, err
	}
	if err := f.Close(); err != nil {
		return BackupInfo{}, BackupManifest{}, err
	}
	bm, err := InspectBackup(tmp)
	if err != nil {
		return BackupInfo{}, bm, err
	}
	if !bm.Complete {
		return BackupInfo{}, bm, badBackup("бүрэн бус нөөц (_errors.txt-тэй) — зарим хүснэгт дутуу тул хүлээж авсангүй")
	}
	if bm.Rows == 0 {
		return BackupInfo{}, bm, badBackup("нөөцөд нэг ч мөр алга — хүлээж авсангүй")
	}
	importMu.Lock()
	defer importMu.Unlock()
	t := time.Now()
	for i := 0; ; i++ {
		name := NewBackupName(BackupKindUpload, t)
		final := filepath.Join(dir, name)
		if _, err := os.Lstat(final); os.IsNotExist(err) {
			if err := os.Rename(tmp, final); err != nil {
				return BackupInfo{}, bm, err
			}
			keep = true
			fi, err := os.Stat(final)
			if err != nil {
				return BackupInfo{}, bm, err
			}
			return BackupInfo{Name: name, Kind: BackupKindUpload, Size: fi.Size(), CreatedAt: fi.ModTime()}, bm, nil
		}
		if i >= 120 {
			return BackupInfo{}, bm, errors.New("давтагдашгүй файлын нэр олдсонгүй")
		}
		t = t.Add(time.Second)
	}
}

// ---- сэргээлтийн тэмдэг (restore.inprogress) ----

// RestoreMarkerName — сэргээлт эхлэхэд <backups>/-д үлдээж, амжилттай дуусахад устгах тэмдэг. Процесс сэргээлтийн
// дундуур унавал (тог тасрах, kill) эсвэл буцаалт амжилтгүй болбол дараагийн асалтад хагас сэргээсэн санг чимээгүй
// ажиллуулахаас сэргийлнэ (cmd/server/restore.go).
const RestoreMarkerName = "restore.inprogress"

// Тэмдгийн төрөл.
const (
	MarkerAuto    = "auto"    // эхлэх үеийн автомат сэргээлт (хоосон сан руу)
	MarkerReplace = "replace" // хянагчийн «бүрэн солих» сэргээлт (өгөгдөлтэй санг бүхэлд нь солино)
)

// RestoreMarker — restore.inprogress-ийн агуулга.
type RestoreMarker struct {
	Kind      string    `json:"kind"`             // MarkerAuto | MarkerReplace
	Target    string    `json:"target"`           // auto: файлын зам; replace: <backups>/ доторх файлын нэр
	Safety    string    `json:"safety,omitempty"` // replace: сэргээлтийн өмнөх safety backup-ийн нэр (хоосон — сан хоосон байсан)
	StartedAt time.Time `json:"started_at"`
	By        string    `json:"by,omitempty"` // хянагч (лог)
	// Truncated — replace: TRUNCATE эхэлсэн (false бол сан бүрэн хэвээр байх магадлалтай — операторын зааварт).
	Truncated bool `json:"truncated,omitempty"`
}

// RestoreMarkerPath — тэмдгийн файлын зам.
func (s *Store) RestoreMarkerPath() string { return filepath.Join(s.BackupsDir(), RestoreMarkerName) }

// ReadRestoreMarker — тэмдгийг уншина; байхгүй бол os.ErrNotExist. Хуучин (JSON биш, «зам\nцаг») хэлбэр нь
// MarkerAuto гэж уншигдана.
func (s *Store) ReadRestoreMarker() (*RestoreMarker, error) {
	b, err := os.ReadFile(s.RestoreMarkerPath())
	if err != nil {
		return nil, err
	}
	var m RestoreMarker
	if t := bytes.TrimSpace(b); len(t) > 0 && t[0] == '{' && json.Unmarshal(t, &m) == nil && m.Kind != "" {
		return &m, nil
	}
	first, _, _ := strings.Cut(string(b), "\n")
	return &RestoreMarker{Kind: MarkerAuto, Target: strings.TrimSpace(first)}, nil
}

// WriteRestoreMarker — тэмдгийг бичиж дискэнд баталгаажуулна (fsync + rename): дараагийн алхам (TRUNCATE) эхлэхээс
// өмнө тэмдэг заавал дискэнд байх ёстой.
func (s *Store) WriteRestoreMarker(m RestoreMarker) error {
	b, err := json.MarshalIndent(m, "", "  ")
	if err != nil {
		return err
	}
	return writeFileSync(s.RestoreMarkerPath(), append(b, '\n'), 0o600)
}

// ClearRestoreMarker — тэмдгийг устгана (байхгүй бол алдаагүй).
func (s *Store) ClearRestoreMarker() error {
	if err := os.Remove(s.RestoreMarkerPath()); err != nil && !os.IsNotExist(err) {
		return err
	}
	return nil
}

// ---- хянагчийн сэргээлтийн сүүлийн төлөв (restore-status.json) ----

// Сэргээлтийн ажлын төлөв.
const (
	RestoreIdle       = "idle"
	RestoreValidating = "validating" // нөөцийг бүрэн задалж шалгаж байна (сайт хэвийн ажиллана)
	RestoreBackup     = "backup"     // засварын горим; одоогийн сангийн safety backup авч байна
	RestoreRestoring  = "restoring"  // хүснэгтүүдийг цэвэрлэж нөөцөөс ачаалж байна
	RestoreRollback   = "rollback"   // алдаа гарсан — safety backup руу буцааж байна
	RestoreDone       = "done"
	RestoreFailed     = "failed"
)

// RestoreRunning — ажил явагдаж буй төлөв эсэх.
func RestoreRunning(state string) bool {
	switch state {
	case RestoreValidating, RestoreBackup, RestoreRestoring, RestoreRollback:
		return true
	}
	return false
}

// RestoreStatus — хянагчийн сэргээлтийн сүүлийн (эсвэл одоогийн) ажил. Төлөв солигдох бүрт дискэнд хадгалагдана
// (сервер дахин эхэлсэн ч «done/failed» харагдана).
type RestoreStatus struct {
	ID          string     `json:"id,omitempty"`
	State       string     `json:"state"`
	Backup      string     `json:"backup,omitempty"` // сэргээж буй нөөц
	Safety      string     `json:"safety,omitempty"` // сэргээлтийн өмнөх safety backup
	Table       string     `json:"table,omitempty"`  // одоо боловсруулж буй хүснэгт
	TablesDone  int        `json:"tables_done"`
	TablesTotal int        `json:"tables_total"`
	Rows        uint64     `json:"rows"`       // одоог хүртэл оруулсан мөр
	RowsTotal   uint64     `json:"rows_total"` // manifest-ийн нийт мөр
	StartedAt   *time.Time `json:"started_at,omitempty"`
	FinishedAt  *time.Time `json:"finished_at,omitempty"`
	Error       string     `json:"error,omitempty"`   // алдаа (монголоор)
	Message     string     `json:"message,omitempty"` // мэдээлэл (монголоор)
	Admin       string     `json:"admin,omitempty"`
	// Payments — сэргээлтийн өмнөх (safety) ба сэргээсэн өгөгдлийн төлбөрийн зөрүү (ComparePayments).
	Payments *PaymentDiff `json:"payments,omitempty"`
	// Recheck — засварын горимоос гарсны дараа хүлээгдэж буй захиалгыг QPay-ээс дахин шалгасан дүн (монголоор).
	Recheck string `json:"recheck,omitempty"`
}

const restoreStatusName = "restore-status.json"

// LoadRestoreStatus — сүүлийн төлөв; файл байхгүй бол хоосон (State "") төлөв, алдаагүй.
func (s *Store) LoadRestoreStatus() (RestoreStatus, error) {
	var st RestoreStatus
	b, err := os.ReadFile(filepath.Join(s.BackupsDir(), restoreStatusName))
	if err != nil {
		if os.IsNotExist(err) {
			return st, nil
		}
		return st, err
	}
	err = json.Unmarshal(b, &st)
	return st, err
}

// SaveRestoreStatus — төлөвийг атомик байдлаар хадгална.
func (s *Store) SaveRestoreStatus(st RestoreStatus) error {
	b, err := json.MarshalIndent(st, "", "  ")
	if err != nil {
		return err
	}
	return writeFileSync(filepath.Join(s.BackupsDir(), restoreStatusName), append(b, '\n'), 0o640)
}

// writeFileSync — <path>.tmp руу бичиж fsync хийгээд rename (хагас файл үлдэхгүй).
func writeFileSync(path string, b []byte, perm os.FileMode) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o750); err != nil {
		return err
	}
	tmp := path + ".tmp"
	f, err := os.OpenFile(tmp, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, perm)
	if err != nil {
		return err
	}
	if _, err := f.Write(b); err != nil {
		f.Close()
		os.Remove(tmp)
		return err
	}
	if err := f.Sync(); err != nil {
		f.Close()
		os.Remove(tmp)
		return err
	}
	if err := f.Close(); err != nil {
		os.Remove(tmp)
		return err
	}
	if err := os.Rename(tmp, path); err != nil {
		os.Remove(tmp)
		return err
	}
	return nil
}
