package httpapi

import (
	"archive/zip"
	"bufio"
	"bytes"
	"context"
	crand "crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"mime/multipart"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/coder/websocket"

	"surgalt/internal/auth"
	"surgalt/internal/chat"
	"surgalt/internal/files"
	"surgalt/internal/store"
)

// ---- fakeReplacer: санах ойн store + DBReplacer ----
// «Хүснэгт → NDJSON мөрүүд»-ийг жинхэнэ backup ZIP хэлбэрээр (manifest.json + <table>.jsonl) Backup/Replace хийнэ —
// сэргээлтийн ажлыг (safety backup, засварын горим, буцаалт, тэмдэг, төлөв) ClickHouse-гүйгээр бүрэн шалгана.
type fakeReplacer struct {
	*store.Memory
	mu        sync.Mutex
	tables    map[string][]string
	calls     []string
	backupErr error
	failFn    func(base string) error // Replace(<zip нэр>) — TRUNCATE хийж эхний хүснэгтийг ачаалсны дараа алдаа
	truncErr  error
	gate      chan struct{} // nil биш бол Replace эхлээд үүнийг хаагдахыг хүлээнэ
	entered   chan struct{}
	lockBusy  bool   // өөр хуулбар түгжээ эзэмшиж байна
	broken    string // Backup: "errors" — _errors.txt нэмнэ; "badjson" — эвдэрсэн мөр
	accCalls  atomic.Int32
	balCalls  atomic.Int32
}

// PayoutAccounts / TeacherBalance — автомат татах ажилласан эсэхийг тоолно.
func (f *fakeReplacer) PayoutAccounts(ctx context.Context) ([]store.PayoutAccount, error) {
	f.accCalls.Add(1)
	return f.Memory.PayoutAccounts(ctx)
}

func (f *fakeReplacer) TeacherBalance(ctx context.Context, id string) (*store.Balance, error) {
	f.balCalls.Add(1)
	return f.Memory.TeacherBalance(ctx, id)
}

func newFake(tables map[string][]string) *fakeReplacer {
	return &fakeReplacer{Memory: store.NewMemory(), tables: tables, entered: make(chan struct{}, 4)}
}

func (f *fakeReplacer) call(c string) {
	f.mu.Lock()
	f.calls = append(f.calls, c)
	f.mu.Unlock()
}

func (f *fakeReplacer) callList() []string {
	f.mu.Lock()
	defer f.mu.Unlock()
	return slices.Clone(f.calls)
}

func (f *fakeReplacer) snapshot() map[string][]string {
	f.mu.Lock()
	defer f.mu.Unlock()
	out := map[string][]string{}
	for k, v := range f.tables {
		if len(v) > 0 {
			out[k] = slices.Clone(v)
		}
	}
	return out
}

func (f *fakeReplacer) Backup(_ context.Context, w io.Writer) error {
	f.call("backup")
	if f.backupErr != nil {
		return f.backupErr
	}
	tables := f.snapshot()
	switch f.broken {
	case "errors": // ClickHouse Backup нэг хүснэгтэд алдаа гарвал _errors.txt бичдэг
		var buf bytes.Buffer
		if err := writeTablesZip(&buf, tables); err != nil {
			return err
		}
		zr, _ := zip.NewReader(bytes.NewReader(buf.Bytes()), int64(buf.Len()))
		zw := zip.NewWriter(w)
		for _, file := range zr.File {
			_ = zw.Copy(file)
		}
		ew, _ := zw.Create("_errors.txt")
		_, _ = io.WriteString(ew, "orders: timeout\n")
		return zw.Close()
	case "badjson":
		for k, v := range tables {
			if len(v) > 0 {
				tables[k] = append([]string{`{"id":`}, v[1:]...) // мөрийн тоо ижил, гэхдээ эвдэрсэн JSON
				break
			}
		}
	}
	return writeTablesZip(w, tables)
}

func (f *fakeReplacer) DBEmpty(context.Context) (bool, error) { return len(f.snapshot()) == 0, nil }

func (f *fakeReplacer) Restore(context.Context, string) (*store.RestoreResult, error) {
	return nil, errors.New("fake: Restore ашиглагдах ёсгүй")
}

func (f *fakeReplacer) LockReplace(ctx context.Context) (func(), error) {
	if f.lockBusy {
		return nil, context.DeadlineExceeded
	}
	return func() {}, nil
}

func (f *fakeReplacer) FlushBuffers(context.Context) { f.call("flush") }

func (f *fakeReplacer) Replace(_ context.Context, zipPath string, progress func(store.RestoreProgress)) (*store.RestoreResult, error) {
	base := filepath.Base(zipPath)
	f.call("replace:" + base)
	if f.gate != nil {
		f.entered <- struct{}{}
		<-f.gate
	}
	data, order, err := readTablesZip(zipPath)
	if err != nil {
		return nil, fmt.Errorf("%w: %w", store.ErrReplaceUnchanged, err)
	}
	var fail error
	if f.failFn != nil {
		fail = f.failFn(base)
	}
	progress(store.RestoreProgress{Phase: "truncate", TablesTotal: len(order)})
	f.mu.Lock()
	defer f.mu.Unlock()
	f.tables = map[string][]string{}
	res := &store.RestoreResult{File: zipPath, Complete: true}
	for i, t := range order {
		progress(store.RestoreProgress{Phase: "load", Table: t, TablesDone: i, TablesTotal: len(order), Rows: res.Rows})
		f.tables[t] = data[t]
		res.Tables = append(res.Tables, store.RestoreTable{Name: t, Rows: uint64(len(data[t])), Expected: int64(len(data[t]))})
		res.Rows += uint64(len(data[t]))
		if fail != nil {
			return nil, fail // хагас ачаалсан сан үлдэнэ
		}
	}
	return res, nil
}

func (f *fakeReplacer) TruncateAll(context.Context) error {
	f.call("truncate")
	if f.truncErr != nil {
		return f.truncErr
	}
	f.mu.Lock()
	f.tables = map[string][]string{}
	f.mu.Unlock()
	return nil
}

// writeTablesZip — backup-ийн хэлбэртэй ZIP (хүснэгтүүд нэрээр эрэмбэлэгдэнэ).
func writeTablesZip(w io.Writer, tables map[string][]string) error {
	zw := zip.NewWriter(w)
	names := make([]string, 0, len(tables))
	for n := range tables {
		names = append(names, n)
	}
	slices.Sort(names)
	type tinfo struct {
		Name string `json:"name"`
		Rows int    `json:"rows"`
	}
	infos := []tinfo{}
	for _, n := range names {
		fw, err := zw.Create(n + ".jsonl")
		if err != nil {
			return err
		}
		for _, l := range tables[n] {
			if _, err := io.WriteString(fw, l+"\n"); err != nil {
				return err
			}
		}
		infos = append(infos, tinfo{n, len(tables[n])})
	}
	mw, err := zw.Create("manifest.json")
	if err != nil {
		return err
	}
	if err := json.NewEncoder(mw).Encode(map[string]any{"created_at": time.Now().UTC().Format(time.RFC3339), "engine": "ClickHouse", "tables": infos}); err != nil {
		return err
	}
	return zw.Close()
}

func readTablesZip(path string) (map[string][]string, []string, error) {
	zr, err := zip.OpenReader(path)
	if err != nil {
		return nil, nil, err
	}
	defer zr.Close()
	var man struct {
		Tables []struct{ Name string } `json:"tables"`
	}
	data := map[string][]string{}
	for _, f := range zr.File {
		rc, err := f.Open()
		if err != nil {
			return nil, nil, err
		}
		if f.Name == "manifest.json" {
			err = json.NewDecoder(rc).Decode(&man)
		} else if t, ok := strings.CutSuffix(f.Name, ".jsonl"); ok {
			sc := bufio.NewScanner(rc)
			for sc.Scan() {
				if l := strings.TrimSpace(sc.Text()); l != "" {
					data[t] = append(data[t], l)
				}
			}
			err = sc.Err()
		}
		rc.Close()
		if err != nil {
			return nil, nil, err
		}
	}
	var order []string
	for _, t := range man.Tables {
		order = append(order, t.Name)
	}
	return data, order, nil
}

// ---- туршилтын орчин ----

var (
	admHashOnce sync.Once
	admHash     string
)

func testAdminHash(t *testing.T) string {
	admHashOnce.Do(func() {
		h, err := auth.HashPassword(context.Background(), "admin-secret-pass")
		if err != nil {
			t.Fatal(err)
		}
		admHash = h
	})
	return admHash
}

type restoreEnv struct {
	t        *testing.T
	s        *Server
	srv      *httptest.Server
	fs       *files.Store
	cl       *http.Client
	relogins int
}

func newRestoreEnv(t *testing.T, st store.Store, mod func(*Config)) *restoreEnv {
	t.Helper()
	testStore = st // register()/asRole энэ store-ийг ашиглана
	fs, err := files.New(t.TempDir(), []byte("k"), 10<<20)
	if err != nil {
		t.Fatal(err)
	}
	cfg := Config{TrustProxy: true, AdminPath: "/sg-control-x1", AdminLogin: "boss", AdminPassHash: testAdminHash(t)}
	if mod != nil {
		mod(&cfg)
	}
	s := New(cfg, st, auth.NewSigner("test", time.Hour), chat.NewHub(), fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
	s.maint.drainGrace, s.maint.drainHard, s.bgPauseWait = 300*time.Millisecond, 300*time.Millisecond, 2*time.Second
	srv := httptest.NewServer(s.Handler())
	t.Cleanup(srv.Close)
	jar, _ := cookiejar.New(nil)
	e := &restoreEnv{t: t, s: s, srv: srv, fs: fs, cl: &http.Client{Jar: jar}}
	if code, out := e.do("POST", "/api/admin/login", `{"login":"boss","password":"admin-secret-pass"}`, nil); code != 200 {
		t.Fatalf("хянагч нэвтрэх: %d %v", code, out)
	}
	return e
}

func (e *restoreEnv) req(method, path string, body io.Reader, hdr map[string]string) *http.Response {
	e.t.Helper()
	req, _ := http.NewRequest(method, e.srv.URL+path, body)
	for k, v := range hdr {
		req.Header.Set(k, v)
	}
	res, err := e.cl.Do(req)
	if err != nil {
		e.t.Fatal(err)
	}
	return res
}

// do — хянагчийн cookie-гоор; амжилттай сэргээлтийн дараа (нэвтрэлтийн доод хязгаар) 401 авбал дахин нэвтэрч нэг удаа давтана.
func (e *restoreEnv) do(method, path, body string, hdr map[string]string) (int, map[string]any) {
	e.t.Helper()
	code, out := e.do1(method, path, body, hdr)
	if code == http.StatusUnauthorized && strings.HasPrefix(path, "/api/admin/") && path != "/api/admin/login" {
		e.relogins++
		if c, o := e.do1("POST", "/api/admin/login", `{"login":"boss","password":"admin-secret-pass"}`, nil); c != 200 {
			e.t.Fatalf("дахин нэвтрэх: %d %v", c, o)
		}
		code, out = e.do1(method, path, body, hdr)
	}
	return code, out
}

func (e *restoreEnv) do1(method, path, body string, hdr map[string]string) (int, map[string]any) {
	e.t.Helper()
	res := e.req(method, path, strings.NewReader(body), hdr)
	defer res.Body.Close()
	var out map[string]any
	_ = json.NewDecoder(res.Body).Decode(&out)
	return res.StatusCode, out
}

func (e *restoreEnv) restore(name string) (int, map[string]any) {
	return e.do("POST", "/api/admin/backups/"+name+"/restore", `{"confirm":"СЭРГЭЭХ"}`, nil)
}

// waitDone — сэргээлт дуустал (running=false) төлөвийг асууна.
func (e *restoreEnv) waitDone() map[string]any {
	e.t.Helper()
	deadline := time.Now().Add(15 * time.Second)
	for time.Now().Before(deadline) {
		code, st := e.do("GET", "/api/admin/backups/restore-status", "", nil)
		if code != 200 {
			e.t.Fatalf("restore-status: %d %v", code, st)
		}
		if st["running"] == false && !files.RestoreRunning(fmt.Sprint(st["state"])) {
			return st
		}
		time.Sleep(20 * time.Millisecond)
	}
	e.t.Fatal("сэргээлт дуусахгүй байна")
	return nil
}

// addBackup — files.Store-д tables-ийн агуулгатай нөөц үүсгэнэ.
func (e *restoreEnv) addBackup(name string, tables map[string][]string) {
	e.t.Helper()
	if _, err := e.fs.CreateBackup(name, func(w io.Writer) error { return writeTablesZip(w, tables) }); err != nil {
		e.t.Fatal(err)
	}
}

func (e *restoreEnv) backupNames(kind string) []string {
	list, err := e.fs.ListBackups()
	if err != nil {
		e.t.Fatal(err)
	}
	var out []string
	for _, b := range list {
		if kind == "" || b.Kind == kind {
			out = append(out, b.Name)
		}
	}
	return out
}

var (
	oldData = map[string][]string{"users": {`{"id":"old1"}`, `{"id":"old2"}`}, "orders": {`{"id":"o-old"}`}}
	newData = map[string][]string{"users": {`{"id":"new1"}`}, "payments": {`{"id":"p1"}`, `{"id":"p2"}`}}
)

const target = "surgalt-backup-20261130-010000.zip"

// ---- тестүүд ----

func TestRestoreValidation(t *testing.T) {
	t.Run("санах ойн store — 501", func(t *testing.T) {
		e := newRestoreEnv(t, store.NewMemory(), nil)
		e.addBackup(target, newData)
		if code, out := e.restore(target); code != http.StatusNotImplemented {
			t.Fatalf("%d %v", code, out)
		}
	})
	f := newFake(cloneTables(oldData))
	e := newRestoreEnv(t, f, nil)
	e.addBackup(target, newData)
	if _, err := e.fs.CreateBackup("surgalt-backup-20261129-010000.zip", func(w io.Writer) error {
		zw := zip.NewWriter(w)
		for n, b := range map[string]string{"users.jsonl": "{\"id\":1}\n", "manifest.json": `{"engine":"ClickHouse","tables":[{"name":"users","rows":1}]}`, "_errors.txt": "orders: boom"} {
			fw, _ := zw.Create(n)
			_, _ = io.WriteString(fw, b)
		}
		return zw.Close()
	}); err != nil {
		t.Fatal(err)
	}
	e.addBackup("surgalt-backup-20261128-010000.zip", map[string][]string{"users": nil})
	if _, err := e.fs.CreateBackup("surgalt-backup-20261127-010000.zip", func(w io.Writer) error {
		zw := zip.NewWriter(w)
		fw, _ := zw.Create("manifest.json")
		_, _ = io.WriteString(fw, "{bad")
		return zw.Close()
	}); err != nil {
		t.Fatal(err)
	}
	cases := []struct {
		name, path, body string
		want             int
	}{
		{"баталгаажуулах үг алга", target, `{}`, 400},
		{"баталгаажуулах үг буруу", target, `{"confirm":"сэргээх"}`, 400},
		{"хоосон бие", target, ``, 400},
		{"үл мэдэгдэх талбар", target, `{"confirm":"СЭРГЭЭХ","force":true}`, 400},
		{"буруу нэр", "x.zip", `{"confirm":"СЭРГЭЭХ"}`, 404},
		{"байхгүй нөөц", "surgalt-backup-20200101-000000.zip", `{"confirm":"СЭРГЭЭХ"}`, 404},
		{"бүрэн бус", "surgalt-backup-20261129-010000.zip", `{"confirm":"СЭРГЭЭХ"}`, 400},
		{"мөргүй", "surgalt-backup-20261128-010000.zip", `{"confirm":"СЭРГЭЭХ"}`, 400},
		{"manifest эвдэрсэн", "surgalt-backup-20261127-010000.zip", `{"confirm":"СЭРГЭЭХ"}`, 400},
	}
	for _, c := range cases {
		if code, out := e.do("POST", "/api/admin/backups/"+c.path+"/restore", c.body, nil); code != c.want {
			t.Errorf("%s: %d (хүлээсэн %d) %v", c.name, code, c.want, out)
		}
	}
	// Нэвтрээгүй
	if code, _ := call(t, e.srv, "POST", "/api/admin/backups/"+target+"/restore", "", `{"confirm":"СЭРГЭЭХ"}`); code != http.StatusUnauthorized {
		t.Fatalf("нэвтрээгүй: %d", code)
	}
	// Өөр сайтаас (cookie-той ч)
	if code, _ := e.do("POST", "/api/admin/backups/"+target+"/restore", `{"confirm":"СЭРГЭЭХ"}`, map[string]string{"Origin": "https://evil.example"}); code != http.StatusForbidden {
		t.Fatalf("өөр сайтаас: %d", code)
	}
	if calls := f.callList(); len(calls) != 0 || !reflect.DeepEqual(f.snapshot(), oldData) {
		t.Fatalf("юу ч хийгдэх ёсгүй: %v", calls)
	}
}

func cloneTables(m map[string][]string) map[string][]string {
	out := map[string][]string{}
	for k, v := range m {
		out[k] = slices.Clone(v)
	}
	return out
}

func TestRestoreSuccess(t *testing.T) {
	f := newFake(cloneTables(oldData))
	e := newRestoreEnv(t, f, nil)
	e.addBackup(target, newData)
	// Сэргээлтийн дараа цэвэрлэгдэх ёстой кэшүүд
	e.s.alive.Set("u-old", 1)
	e.s.top.body, e.s.top.at = []byte("[]"), time.Now()
	e.s.boards.m = map[string]*boardSess{"x": {}}

	code, out := e.restore(target)
	if code != http.StatusAccepted || out["state"] != files.RestoreValidating || out["running"] != true || out["backup"] != target {
		t.Fatalf("202 хүлээсэн: %d %v", code, out)
	}
	st := e.waitDone()
	if st["state"] != files.RestoreDone || st["error"] != nil || st["maintenance"] != false {
		t.Fatalf("төлөв: %v", st)
	}
	safety, _ := st["safety"].(string)
	if files.BackupKind(safety) != files.BackupKindPreRestore {
		t.Fatalf("safety backup: %q", safety)
	}
	if msg, _ := st["message"].(string); !strings.Contains(msg, "3 мөр") || !strings.Contains(msg, safety) {
		t.Fatalf("мессеж: %q", msg)
	}
	// Дараалал: буфер → safety backup → солих
	calls := f.callList()
	if want := []string{"flush", "backup", "replace:" + target}; !reflect.DeepEqual(calls, want) {
		t.Fatalf("дуудлага %v, хүлээсэн %v", calls, want)
	}
	if got := f.snapshot(); !reflect.DeepEqual(got, newData) {
		t.Fatalf("сан %v, хүлээсэн %v", got, newData)
	}
	// Safety backup-д хуучин өгөгдөл
	bm, err := files.InspectBackup(filepath.Join(e.fs.BackupsDir(), safety))
	if err != nil || bm.Rows != 3 {
		t.Fatalf("safety backup: %+v %v", bm, err)
	}
	if _, err := e.fs.ReadRestoreMarker(); !os.IsNotExist(err) {
		t.Fatalf("тэмдэг устах ёстой: %v", err)
	}
	e.s.top.mu.Lock()
	topBody := e.s.top.body
	e.s.top.mu.Unlock()
	e.s.boards.mu.Lock()
	boards := e.s.boards.m
	e.s.boards.mu.Unlock()
	if e.s.inMaintenance() || e.s.alive.Len() != 0 || topBody != nil || boards != nil {
		t.Fatal("засварын горим унтарч, кэш цэвэрлэгдэх ёстой")
	}
	if code, _ := call(t, e.srv, "GET", "/api/me", "", ""); code != http.StatusUnauthorized {
		t.Fatalf("сэргээлтийн дараа сайт хэвийн: %d", code)
	}
	// Жагсаалтад төлөв, can_restore
	_, list := e.do("GET", "/api/admin/backups", "", nil)
	if list["can_restore"] != true || list["restore"].(map[string]any)["state"] != files.RestoreDone {
		t.Fatalf("жагсаалт: %v", list)
	}
	// Төлөв дискэнд хадгалагдсан — сервер дахин эхэлсэн ч done
	if ps, err := e.fs.LoadRestoreStatus(); err != nil || ps.State != files.RestoreDone || ps.Safety != safety {
		t.Fatalf("хадгалсан төлөв: %+v %v", ps, err)
	}
	s2 := New(Config{}, f, auth.NewSigner("test", time.Hour), chat.NewHub(), e.fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
	if v := s2.restoreView(); v.State != files.RestoreDone || v.Backup != target {
		t.Fatalf("дахин эхэлсний дараа: %+v", v)
	}
	// Safety backup-ийг эргэлт устгахгүй
	if err := e.fs.PruneBackups(1); err != nil {
		t.Fatal(err)
	}
	if names := e.backupNames(files.BackupKindPreRestore); len(names) != 1 {
		t.Fatalf("safety backup эргэлтээр устах ёсгүй: %v", names)
	}
}

func TestRestoreSafetyBackupFails(t *testing.T) {
	f := newFake(cloneTables(oldData))
	f.backupErr = errors.New("диск дүүрсэн")
	e := newRestoreEnv(t, f, nil)
	e.addBackup(target, newData)
	if code, out := e.restore(target); code != http.StatusAccepted {
		t.Fatalf("%d %v", code, out)
	}
	st := e.waitDone()
	if msg, _ := st["error"].(string); st["state"] != files.RestoreFailed || !strings.Contains(msg, "safety backup") || !strings.Contains(msg, "өөрчлөгдөөгүй") {
		t.Fatalf("төлөв: %v", st)
	}
	if calls := f.callList(); slices.ContainsFunc(calls, func(c string) bool { return strings.HasPrefix(c, "replace:") || c == "truncate" }) {
		t.Fatalf("сан өөрчлөгдөх ёсгүй: %v", calls)
	}
	if !reflect.DeepEqual(f.snapshot(), oldData) || e.s.inMaintenance() {
		t.Fatal("өгөгдөл хэвээр, засварын горим унтарсан байх ёстой")
	}
	if _, err := e.fs.ReadRestoreMarker(); !os.IsNotExist(err) {
		t.Fatalf("тэмдэг бичигдэх ёсгүй: %v", err)
	}
	if n := e.backupNames(files.BackupKindPreRestore); len(n) != 0 {
		t.Fatalf("хагас safety backup үлдэх ёсгүй: %v", n)
	}
}

func TestRestoreRollback(t *testing.T) {
	f := newFake(cloneTables(oldData))
	f.failFn = func(base string) error {
		if base == target {
			return errors.New("ClickHouse холболт тасарлаа")
		}
		return nil
	}
	e := newRestoreEnv(t, f, nil)
	e.addBackup(target, newData)
	if code, out := e.restore(target); code != http.StatusAccepted {
		t.Fatalf("%d %v", code, out)
	}
	st := e.waitDone()
	safety, _ := st["safety"].(string)
	msg, _ := st["error"].(string)
	if st["state"] != files.RestoreFailed || !strings.Contains(msg, "ClickHouse холболт тасарлаа") || !strings.Contains(msg, "буцаалаа") {
		t.Fatalf("төлөв: %v", st)
	}
	if calls := f.callList(); !reflect.DeepEqual(calls, []string{"flush", "backup", "replace:" + target, "replace:" + safety}) {
		t.Fatalf("дуудлага: %v", calls)
	}
	if got := f.snapshot(); !reflect.DeepEqual(got, oldData) {
		t.Fatalf("буцаалтын дараа хуучин өгөгдөл байх ёстой: %v", got)
	}
	if _, err := e.fs.ReadRestoreMarker(); !os.IsNotExist(err) || e.s.inMaintenance() {
		t.Fatalf("тэмдэг устаж, горим унтрах ёстой: %v", err)
	}
}

func TestRestoreEmptyDB(t *testing.T) {
	// Сан хоосон — safety backup авахгүй; бүтэлгүйтвэл TRUNCATE-аар хоосон байдал руу буцна.
	f := newFake(map[string][]string{})
	f.failFn = func(string) error { return errors.New("эвдэрсэн мөр") }
	e := newRestoreEnv(t, f, nil)
	e.addBackup(target, newData)
	e.restore(target)
	st := e.waitDone()
	if msg, _ := st["error"].(string); st["state"] != files.RestoreFailed || st["safety"] != nil || !strings.Contains(msg, "хоосолж буцаалаа") {
		t.Fatalf("төлөв: %v", st)
	}
	if calls := f.callList(); !reflect.DeepEqual(calls, []string{"flush", "replace:" + target, "truncate"}) { // хоосон сан — Backup дуудагдахгүй
		t.Fatalf("дуудлага: %v", calls)
	}
	if got := f.snapshot(); len(got) != 0 {
		t.Fatalf("хоосон байх ёстой: %v", got)
	}
	f.failFn = nil
	e.restore(target)
	if st := e.waitDone(); st["state"] != files.RestoreDone || st["safety"] != nil {
		t.Fatalf("хоосон сан руу сэргээх: %v", st)
	}
	if !reflect.DeepEqual(f.snapshot(), newData) || len(e.backupNames(files.BackupKindPreRestore)) != 0 {
		t.Fatal("сэргээлт эсвэл safety")
	}
}

func TestRestoreRollbackFailsKeepsMaintenance(t *testing.T) {
	f := newFake(cloneTables(oldData))
	f.failFn = func(string) error { return errors.New("сан унав") } // солих ч, буцаах ч бүтэлгүйтнэ
	e := newRestoreEnv(t, f, nil)
	e.addBackup(target, newData)
	e.restore(target)
	st := e.waitDone()
	safety, _ := st["safety"].(string)
	msg, _ := st["error"].(string)
	if st["state"] != files.RestoreFailed || st["maintenance"] != true || !strings.Contains(msg, "RESTORE_FROM=") || !strings.Contains(msg, safety) {
		t.Fatalf("төлөв: %v", st)
	}
	m, err := e.fs.ReadRestoreMarker()
	if err != nil || m.Kind != files.MarkerReplace || m.Safety != safety || m.Target != target || !m.Truncated {
		t.Fatalf("тэмдэг (TRUNCATE эхэлсэн) үлдэх ёстой: %+v %v", m, err)
	}
	if code, out := call(t, e.srv, "GET", "/api/me", "", ""); code != http.StatusServiceUnavailable || out["error"] != maintMsg {
		t.Fatalf("засварын горимд үлдэх ёстой: %d %v", code, out)
	}
	if code, _ := e.do("DELETE", "/api/admin/backups/"+safety, "", nil); code == http.StatusNoContent {
		t.Fatal("safety backup-ийг устгах ёсгүй")
	}
	if !e.s.backupInUse(safety) || !e.s.backupInUse(target) {
		t.Fatal("backupInUse")
	}
	// Засвар: самбараас safety backup-ийг сэргээнэ (засварын горимд ч POST restore чөлөөлөгдсөн). Эвдэрсэн сангаас шинэ
	// safety backup авахгүй — анхны safety хэвээр.
	f.failFn = nil
	before := len(f.callList())
	if code, out := e.restore(safety); code != http.StatusAccepted {
		t.Fatalf("засварын горимд сэргээх: %d %v", code, out)
	}
	st = e.waitDone()
	if st["state"] != files.RestoreDone || st["maintenance"] != false || st["safety"] != safety {
		t.Fatalf("засварын дараах төлөв: %v", st)
	}
	if calls := f.callList()[before:]; !reflect.DeepEqual(calls, []string{"flush", "replace:" + safety}) {
		t.Fatalf("засварын дуудлага: %v", calls)
	}
	if !reflect.DeepEqual(f.snapshot(), oldData) {
		t.Fatalf("хуучин өгөгдөл сэргэх ёстой: %v", f.snapshot())
	}
	if _, err := e.fs.ReadRestoreMarker(); !os.IsNotExist(err) {
		t.Fatalf("тэмдэг устах ёстой: %v", err)
	}
}

func TestRestoreConcurrencyAndMaintenance(t *testing.T) {
	f := newFake(cloneTables(oldData))
	f.gate = make(chan struct{})
	e := newRestoreEnv(t, f, nil)
	e.addBackup(target, newData)
	tok, _ := register(t, e.srv, "teach", "teacher")

	// Нөөшлөлт явагдаж байх үед — 409.
	e.s.backupMu.Lock()
	if code, out := e.restore(target); code != http.StatusConflict {
		t.Fatalf("нөөшлөлтийн үед: %d %v", code, out)
	}
	e.s.backupMu.Unlock()
	// Өөр хуулбар түгжээ эзэмшинэ — 409.
	f.lockBusy = true
	if code, out := e.restore(target); code != http.StatusConflict {
		t.Fatalf("өөр хуулбар: %d %v", code, out)
	}
	f.lockBusy = false

	// Нээлттэй WebSocket — засварын горим эхлэхэд хаагдана.
	dctx, dcancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer dcancel()
	ws, _, err := websocket.Dial(dctx, "ws"+strings.TrimPrefix(e.srv.URL, "http")+"/api/chat/ws?token="+tok, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer ws.CloseNow()
	wsClosed := make(chan error, 1)
	go func() { // хөтөч шиг байнга уншина (хаах фреймд хариулна)
		for {
			if _, _, err := ws.Read(context.Background()); err != nil {
				wsClosed <- err
				return
			}
		}
	}()

	if code, out := e.restore(target); code != http.StatusAccepted {
		t.Fatalf("%d %v", code, out)
	}
	select {
	case <-f.entered:
	case <-time.After(10 * time.Second):
		t.Fatal("Replace эхэлсэнгүй")
	}
	select {
	case err := <-wsClosed:
		if websocket.CloseStatus(err) != websocket.StatusTryAgainLater {
			t.Fatalf("WebSocket засварын горимд 1013-аар хаагдах ёстой: %v", err)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("WebSocket хаагдсангүй")
	}
	if code, out := e.restore(target); code != http.StatusConflict {
		t.Fatalf("давхар сэргээлт: %d %v", code, out)
	}
	if code, out := e.do("POST", "/api/admin/backups", "", nil); code != http.StatusServiceUnavailable {
		t.Fatalf("сэргээлтийн үед нөөшлөх: %d %v", code, out)
	}
	if code, _ := e.do("DELETE", "/api/admin/backups/"+target, "", nil); code == http.StatusNoContent {
		t.Fatal("сэргээж буй нөөцийг устгах ёсгүй")
	}

	// Засварын горим: энгийн хүсэлт 503, хянагч/healthz/static ажиллана.
	res := e.req("GET", "/api/me", nil, map[string]string{"Authorization": "Bearer " + tok})
	var body map[string]any
	_ = json.NewDecoder(res.Body).Decode(&body)
	res.Body.Close()
	if res.StatusCode != 503 || body["error"] != maintMsg || res.Header.Get("Retry-After") == "" {
		t.Fatalf("API: %d %v", res.StatusCode, body)
	}
	res = e.req("GET", "/", nil, map[string]string{"Accept": "text/html"})
	page, _ := io.ReadAll(res.Body)
	res.Body.Close()
	if res.StatusCode != 503 || !strings.Contains(res.Header.Get("Content-Type"), "text/html") || !strings.Contains(string(page), "Систем засвартай байна") {
		t.Fatalf("HTML: %d %s", res.StatusCode, page)
	}
	res = e.req("GET", "/api/chat/ws?token="+tok, nil, map[string]string{"Connection": "Upgrade", "Upgrade": "websocket", "Sec-WebSocket-Version": "13", "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ=="})
	res.Body.Close()
	if res.StatusCode != 503 {
		t.Fatalf("WebSocket upgrade татгалзах ёстой: %d", res.StatusCode)
	}
	for _, c := range []struct{ method, path, body string }{
		{"POST", "/api/auth/login", `{"email":"teach@x.mn","password":"password1"}`},
		{"POST", "/api/hit", `{"p":"/"}`},
		{"POST", "/api/admin/expenses", `{"date":"2026-01-05","category":"x","amount":1}`},
		{"GET", "/robots.txt", ""},
	} {
		if code, _ := e.do(c.method, c.path, c.body, nil); code != 503 {
			t.Errorf("%s %s: %d (503 хүлээсэн)", c.method, c.path, code)
		}
	}
	for _, p := range []string{"/healthz", "/sg-control-x1", "/static/admin.js", "/api/admin/me", "/api/admin/backups"} {
		res := e.req("GET", p, nil, nil)
		res.Body.Close()
		if res.StatusCode != 200 {
			t.Errorf("%s: %d (200 хүлээсэн)", p, res.StatusCode)
		}
	}
	if code, st := e.do("GET", "/api/admin/backups/restore-status", "", nil); code != 200 || st["state"] != files.RestoreRestoring || st["maintenance"] != true || st["running"] != true {
		t.Fatalf("төлөв: %d %v", code, st)
	}
	// Protobuf/Connect API-ийн хамгаалалт
	rec := httptest.NewRecorder()
	e.s.GuardMaintenance(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(200) })).
		ServeHTTP(rec, httptest.NewRequest("POST", "/surgalt.v1.Surgalt/Me", nil))
	if rec.Code != 503 {
		t.Fatalf("gRPC: %d", rec.Code)
	}

	close(f.gate)
	if st := e.waitDone(); st["state"] != files.RestoreDone {
		t.Fatalf("дууссан төлөв: %v", st)
	}
	if code, _ := call(t, e.srv, "GET", "/healthz", "", ""); code != 200 {
		t.Fatal("healthz")
	}
	if code, _ := e.do("POST", "/api/admin/expenses", `{"date":"2026-01-05","category":"Сервер","amount":5,"note":"VPS"}`, nil); code != http.StatusCreated {
		t.Fatalf("горимоос гарсны дараа: %d", code)
	}
}

func TestMaintenanceDrain(t *testing.T) {
	e := newRestoreEnv(t, newFake(map[string][]string{}), nil)
	s := e.s
	s.maint.drainGrace, s.maint.drainHard = 200*time.Millisecond, 200*time.Millisecond
	release := make(chan struct{})
	started := make(chan struct{}, 3)
	h := s.GuardMaintenance(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		started <- struct{}{}
		switch r.URL.Path {
		case "/ignore": // контекстыг тоохгүй удаан хүсэлт
			<-release
		default: // контекст цуцлагдтал хүлээнэ (урт холболт эсвэл энгийн)
			<-r.Context().Done()
		}
	}))
	srv := httptest.NewServer(h)
	defer srv.Close()
	get := func(p string) {
		go func() {
			if res, err := http.Get(srv.URL + p); err == nil {
				res.Body.Close()
			}
		}()
		<-started
	}

	// Урт холболт (Beat) — шууд цуцлагдана; энгийн (контекст тоодог) — хүлээх хугацааны дараа цуцлагдана.
	get("/surgalt.v1.Surgalt/Beat")
	get("/plain")
	t0 := time.Now()
	s.enterMaintenance()
	if err := s.waitDrain(context.Background()); err != nil {
		t.Fatalf("drain: %v", err)
	}
	if d := time.Since(t0); d < 150*time.Millisecond {
		t.Fatalf("энгийн хүсэлтийг хүлээх хугацаанд цуцлах ёсгүй (%v)", d)
	}
	s.exitMaintenance()

	// Контекстыг тоохгүй хүсэлт — drain бүтэлгүйтнэ (сэргээлт санд хүрэлгүй цуцлагдана).
	get("/ignore")
	s.enterMaintenance()
	if err := s.waitDrain(context.Background()); err == nil {
		t.Fatal("дуусахгүй хүсэлттэй үед алдаа хүлээсэн")
	}
	close(release)
	s.exitMaintenance()
	deadline := time.Now().Add(2 * time.Second)
	for s.maint.inflight.Load() != 0 && time.Now().Before(deadline) {
		time.Sleep(5 * time.Millisecond)
	}
	if n := s.maint.inflight.Load(); n != 0 {
		t.Fatalf("inflight %d", n)
	}
}

func TestBgTickPausedInMaintenance(t *testing.T) {
	e := newRestoreEnv(t, newFake(map[string][]string{}), nil)
	s := e.s
	ran := false
	s.enterMaintenance()
	s.bgTick(func() { ran = true })
	if ran {
		t.Fatal("засварын горимд ард ажиллах алхам алгасагдах ёстой")
	}
	s.exitMaintenance()
	s.bgTick(func() { ran = true })
	if !ran {
		t.Fatal("горимгүй үед ажиллах ёстой")
	}
	// pauseBackground — ажиллаж буй алхмыг дуустал хүлээнэ.
	inTick, done := make(chan struct{}), make(chan struct{})
	go s.bgTick(func() {
		close(inTick)
		time.Sleep(150 * time.Millisecond)
		close(done)
	})
	<-inTick
	resume, err := s.pauseBackground(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	select {
	case <-done:
	default:
		t.Fatal("pauseBackground ажиллаж буй алхмыг хүлээх ёстой")
	}
	resume()
}

// Server-т нэмсэн *cache.Cache бүр сэргээлтийн дараа цэвэрлэгддэг эсэх (dataCaches-д бүртгэгдсэн эсэх).
func TestResetCachesCoversAll(t *testing.T) {
	e := newRestoreEnv(t, newFake(map[string][]string{}), nil)
	v := reflect.ValueOf(e.s).Elem()
	fields := map[uintptr]string{}
	for i := 0; i < v.NumField(); i++ {
		f := v.Field(i)
		if f.Kind() == reflect.Pointer && strings.HasPrefix(f.Type().String(), "*cache.Cache[") {
			fields[f.Pointer()] = v.Type().Field(i).Name
		}
	}
	listed := map[uintptr]bool{}
	for _, c := range e.s.dataCaches() {
		listed[reflect.ValueOf(c).Pointer()] = true
	}
	for p, name := range fields {
		if !listed[p] {
			t.Errorf("%s кэш dataCaches-д алга — сэргээлтийн дараа хуучирсан утга үлдэнэ", name)
		}
	}
	if len(fields) != len(listed) {
		t.Fatalf("талбар %d, жагсаалт %d", len(fields), len(listed))
	}
}

func TestRestoreStatusAfterRestart(t *testing.T) {
	for prev, want := range map[string]string{files.RestoreRestoring: "шалгана уу", files.RestoreBackup: "өөрчлөгдөөгүй"} {
		fs, err := files.New(t.TempDir(), []byte("k"), 1<<20)
		if err != nil {
			t.Fatal(err)
		}
		if err := fs.SaveRestoreStatus(files.RestoreStatus{State: prev, Backup: target}); err != nil {
			t.Fatal(err)
		}
		s := New(Config{}, store.NewMemory(), auth.NewSigner("test", time.Hour), chat.NewHub(), fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
		v := s.restoreView()
		if v.State != files.RestoreFailed || !strings.Contains(v.Error, "дахин эхэлсэн") || !strings.Contains(v.Error, want) || v.Running {
			t.Fatalf("%s: %+v", prev, v)
		}
		if ps, _ := fs.LoadRestoreStatus(); ps.State != files.RestoreFailed {
			t.Fatalf("%s: дискэнд failed болох ёстой: %+v", prev, ps)
		}
	}
}

// ---- ZIP хуулах ----

func multipartBody(t *testing.T, parts ...[2]string) (io.Reader, string) {
	t.Helper()
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	for _, p := range parts { // [талбар, агуулга]; талбар "file*" бол файл
		if strings.HasPrefix(p[0], "file") {
			fw, err := mw.CreateFormFile(strings.TrimRight(p[0], "0123456789"), "backup.zip")
			if err != nil {
				t.Fatal(err)
			}
			_, _ = fw.Write([]byte(p[1]))
		} else {
			_ = mw.WriteField(p[0], p[1])
		}
	}
	_ = mw.Close()
	return &buf, mw.FormDataContentType()
}

func zipBytes(t *testing.T, entries ...[2]string) []byte {
	t.Helper()
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	for _, e := range entries {
		fw, err := zw.Create(e[0])
		if err != nil {
			t.Fatal(err)
		}
		_, _ = io.WriteString(fw, e[1])
	}
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func TestBackupUpload(t *testing.T) {
	e := newRestoreEnv(t, newFake(cloneTables(oldData)), func(c *Config) { c.BackupUploadMax = 64 << 10 })
	upload := func(parts ...[2]string) (int, map[string]any) {
		body, ct := multipartBody(t, parts...)
		res := e.req("POST", "/api/admin/backups/upload", body, map[string]string{"Content-Type": ct})
		defer res.Body.Close()
		var out map[string]any
		_ = json.NewDecoder(res.Body).Decode(&out)
		return res.StatusCode, out
	}
	var good bytes.Buffer
	if err := writeTablesZip(&good, newData); err != nil {
		t.Fatal(err)
	}
	man := [2]string{"manifest.json", `{"engine":"ClickHouse","tables":[{"name":"users","rows":1}]}`}
	users := [2]string{"users.jsonl", "{\"id\":1}\n"}
	var bomb bytes.Buffer
	{
		zw := zip.NewWriter(&bomb)
		fw, _ := zw.Create("users.jsonl")
		_, _ = fw.Write(make([]byte, 8<<20)) // 8 MB тэг → ~8 KB: харьцаа ~1000
		mw, _ := zw.Create("manifest.json")
		_, _ = io.WriteString(mw, man[1])
		_ = zw.Close()
	}
	noise := make([]byte, 80<<10) // шахагдахгүй — хэмжээний хязгаараас том
	_, _ = crand.Read(noise)
	cases := []struct {
		name  string
		parts [][2]string
		want  int
	}{
		{"manifest эвдэрсэн", [][2]string{{"file", string(zipBytes(t, users, [2]string{"manifest.json", "{oops"}))}}, 400},
		{"../ зам", [][2]string{{"file", string(zipBytes(t, users, man, [2]string{"../evil.jsonl", "x"}))}}, 400},
		{"дэд хавтас", [][2]string{{"file", string(zipBytes(t, users, man, [2]string{"a/b.jsonl", "x"}))}}, 400},
		{"zip bomb", [][2]string{{"file", bomb.String()}}, 400},
		{"хэт том", [][2]string{{"file", string(zipBytes(t, [2]string{"users.jsonl", string(noise)}, man))}}, 413},
		{"zip биш", [][2]string{{"file", "hello"}}, 400},
		{"бүрэн бус", [][2]string{{"file", string(zipBytes(t, users, man, [2]string{"_errors.txt", "x"}))}}, 400},
		{"файлгүй", [][2]string{{"note", "x"}}, 400},
		{"хоёр файл", [][2]string{{"file", good.String()}, {"file2", good.String()}}, 400},
	}
	for _, c := range cases {
		if code, out := upload(c.parts...); code != c.want {
			t.Errorf("%s: %d (хүлээсэн %d) %v", c.name, code, c.want, out)
		}
	}
	if names := e.backupNames(""); len(names) != 0 {
		t.Fatalf("буруу файл хадгалагдах ёсгүй: %v", names)
	}
	if tmp, _ := filepath.Glob(filepath.Join(e.fs.BackupsDir(), "*.tmp")); len(tmp) != 0 {
		t.Fatalf("түр файл үлдлээ: %v", tmp)
	}
	// Нэвтрээгүй
	body, ct := multipartBody(t, [2]string{"file", good.String()})
	req, _ := http.NewRequest("POST", e.srv.URL+"/api/admin/backups/upload", body)
	req.Header.Set("Content-Type", ct)
	if res, err := http.DefaultClient.Do(req); err != nil || res.StatusCode != http.StatusUnauthorized {
		t.Fatalf("нэвтрээгүй: %v %v", res.StatusCode, err)
	}
	// Зөв файл
	code, out := upload([2]string{"file", good.String()})
	name, _ := out["name"].(string)
	if code != http.StatusCreated || files.BackupKind(name) != files.BackupKindUpload || out["rows"] != float64(3) {
		t.Fatalf("зөв файл: %d %v", code, out)
	}
	_, list := e.do("GET", "/api/admin/backups", "", nil)
	bs, _ := list["backups"].([]any)
	if len(bs) != 1 || bs[0].(map[string]any)["name"] != name || bs[0].(map[string]any)["kind"] != files.BackupKindUpload || list["upload_max"] != float64(64<<10) {
		t.Fatalf("жагсаалт: %v", list)
	}
	// Хуулсан файлаар сэргээнэ
	e.restore(name)
	if st := e.waitDone(); st["state"] != files.RestoreDone {
		t.Fatalf("хуулсан файлаар сэргээх: %v", st)
	}
	// Шилжүүлгийн зогсолт энэ нөөцийг ашиглаж байх хооронд устгахгүй; тулгасны дараа устгана.
	if code, _ := e.do("DELETE", "/api/admin/backups/"+name, "", nil); code != http.StatusConflict {
		t.Fatalf("зогсолтын үед устгах: %d", code)
	}
	if code, out := e.do("POST", "/api/admin/payout-hold/release", `{"confirm":true}`, nil); code != 200 || out["released"] != true {
		t.Fatalf("зогсолт арилгах: %d %v", code, out)
	}
	if code, _ := e.do("DELETE", "/api/admin/backups/"+name, "", nil); code != http.StatusNoContent {
		t.Fatalf("устгах: %d", code)
	}
}
