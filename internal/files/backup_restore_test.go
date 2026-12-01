package files

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"
)

// zEntry — туршилтын ZIP-ийн нэг файл; zeros > 0 бол body-гийн оронд тэр тооны тэг байт (zip bomb).
type zEntry struct {
	name  string
	body  string
	zeros int
	store bool // шахалтгүй (zip.Store)
}

func buildBackupZip(t *testing.T, entries ...zEntry) []byte {
	t.Helper()
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	for _, e := range entries {
		h := &zip.FileHeader{Name: e.name, Method: zip.Deflate}
		if e.store {
			h.Method = zip.Store
		}
		fw, err := zw.CreateHeader(h)
		if err != nil {
			t.Fatal(err)
		}
		if e.zeros > 0 {
			chunk := make([]byte, 1<<20)
			for left := e.zeros; left > 0; left -= len(chunk) {
				if _, err := fw.Write(chunk[:min(left, len(chunk))]); err != nil {
					t.Fatal(err)
				}
			}
			continue
		}
		if _, err := fw.Write([]byte(e.body)); err != nil {
			t.Fatal(err)
		}
	}
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

const (
	goodManifest = `{"created_at":"2026-11-30T10:00:00Z","database":"surgalt","engine":"ClickHouse","tables":[{"name":"users","rows":2},{"name":"orders","rows":0}]}`
	goodUsers    = "{\"id\":\"u1\"}\n{\"id\":\"u2\"}\n"
)

func goodZip(t *testing.T) []byte {
	return buildBackupZip(t, zEntry{name: "users.jsonl", body: goodUsers}, zEntry{name: "orders.jsonl"}, zEntry{name: "manifest.json", body: goodManifest})
}

func writeTemp(t *testing.T, b []byte) string {
	t.Helper()
	p := filepath.Join(t.TempDir(), "b.zip")
	if err := os.WriteFile(p, b, 0o600); err != nil {
		t.Fatal(err)
	}
	return p
}

func TestBackupKindsAndNames(t *testing.T) {
	at := time.Date(2026, 12, 1, 10, 5, 7, 0, time.Local)
	for _, k := range []string{BackupKindRegular, BackupKindPreRestore, BackupKindUpload} {
		n := NewBackupName(k, at)
		if want := "surgalt-" + k + "-20261201-100507.zip"; n != want {
			t.Fatalf("нэр %q, хүлээсэн %q", n, want)
		}
		if err := validateBackupName(n); err != nil || BackupKind(n) != k || backupStamp(n) != "20261201-100507" {
			t.Fatalf("%s: err=%v kind=%q stamp=%q", n, err, BackupKind(n), backupStamp(n))
		}
	}
	for _, bad := range []string{"surgalt-other-20261201-100507.zip", "surgalt-upload-20261201-100507.zip/../x", "pre-restore-20261201-100507.zip"} {
		if validateBackupName(bad) == nil || BackupKind(bad) != "" {
			t.Fatalf("буруу нэрийг хүлээж авлаа: %q", bad)
		}
	}
}

func TestPruneKeepsSafetyAndUploads(t *testing.T) {
	s := newStore(t)
	now := time.Now()
	makeBackup(t, s, "surgalt-backup-20261101-010000.zip", now.Add(-5*time.Hour))
	makeBackup(t, s, "surgalt-pre-restore-20261102-010000.zip", now.Add(-4*time.Hour))
	makeBackup(t, s, "surgalt-upload-20261103-010000.zip", now.Add(-3*time.Hour))
	makeBackup(t, s, "surgalt-backup-20261104-010000.zip", now.Add(-2*time.Hour))
	makeBackup(t, s, "surgalt-backup-20261105-010000.zip", now.Add(-time.Hour))
	if err := s.PruneBackups(1); err != nil {
		t.Fatal(err)
	}
	list, _ := s.ListBackups()
	var got []string
	for _, b := range list {
		got = append(got, b.Name+":"+b.Kind)
	}
	want := []string{"surgalt-backup-20261105-010000.zip:backup", "surgalt-upload-20261103-010000.zip:upload", "surgalt-pre-restore-20261102-010000.zip:pre-restore"}
	if strings.Join(got, ",") != strings.Join(want, ",") {
		t.Fatalf("эргэлтийн дараа %v, хүлээсэн %v", got, want)
	}
}

func TestRestoreCandidateKinds(t *testing.T) {
	s := newStore(t)
	makeRestoreBackup(t, s, "surgalt-backup-20261101-010000.zip", 5, false, time.Time{})
	makeRestoreBackup(t, s, "surgalt-pre-restore-20261110-010000.zip", 6, false, time.Time{})
	makeRestoreBackup(t, s, "surgalt-upload-20261120-010000.zip", 7, false, time.Time{}) // гадны — автоматаар сонгохгүй
	_, info, complete, err := s.RestoreCandidate()
	if err != nil || !complete || info.Name != "surgalt-pre-restore-20261110-010000.zip" {
		t.Fatalf("сонголт %+v complete=%v err=%v", info, complete, err)
	}
}

func TestInspectBackup(t *testing.T) {
	if bm, err := InspectBackup(writeTemp(t, goodZip(t))); err != nil || !bm.Complete || bm.Rows != 2 || len(bm.Tables) != 2 || bm.CreatedAt == "" {
		t.Fatalf("зөв нөөц: %+v %v", bm, err)
	}
	man := zEntry{name: "manifest.json", body: goodManifest}
	users, orders := zEntry{name: "users.jsonl", body: goodUsers}, zEntry{name: "orders.jsonl"}
	many := []zEntry{man, users, orders}
	for i := 0; i < BackupMaxEntries; i++ {
		many = append(many, zEntry{name: fmt.Sprintf("t%d.jsonl", i)})
	}
	cases := map[string][]byte{
		"zip биш":                []byte("not a zip at all"),
		"хоосон zip":             buildBackupZip(t),
		"manifest алга":          buildBackupZip(t, users, orders),
		"manifest JSON буруу":    buildBackupZip(t, users, orders, zEntry{name: "manifest.json", body: "{oops"}),
		"engine буруу":           buildBackupZip(t, users, zEntry{name: "manifest.json", body: `{"engine":"MySQL","tables":[{"name":"users","rows":2}]}`}),
		"manifest хоосон":        buildBackupZip(t, users, zEntry{name: "manifest.json", body: `{"engine":"ClickHouse","tables":[]}`}),
		"jsonl дутуу":            buildBackupZip(t, users, man),
		"manifest-д бүртгэлгүй":  buildBackupZip(t, users, orders, zEntry{name: "extra.jsonl"}, man),
		"../ зам":                buildBackupZip(t, users, orders, man, zEntry{name: "../evil.jsonl"}),
		"дэд хавтас":             buildBackupZip(t, users, orders, man, zEntry{name: "a/b.jsonl"}),
		"backslash зам":          buildBackupZip(t, users, orders, man, zEntry{name: `..\evil.jsonl`}),
		"дискийн зам":            buildBackupZip(t, users, orders, man, zEntry{name: "C:evil.jsonl"}),
		"хавтас":                 buildBackupZip(t, users, orders, man, zEntry{name: "dir/"}),
		"үл мэдэгдэх файл":       buildBackupZip(t, users, orders, man, zEntry{name: "readme.txt"}),
		"давхардсан jsonl":       buildBackupZip(t, users, users, orders, man),
		"давхардсан manifest":    buildBackupZip(t, users, orders, man, man),
		"буруу хүснэгтийн нэр":   buildBackupZip(t, users, orders, man, zEntry{name: "bad-name.jsonl"}),
		"хэт олон файл":          buildBackupZip(t, many...),
		"zip bomb (харьцаа)":     buildBackupZip(t, zEntry{name: "users.jsonl", zeros: 24 << 20}, orders, man),
		"manifest-ийн нэр буруу": buildBackupZip(t, users, zEntry{name: "manifest.json", body: `{"engine":"ClickHouse","tables":[{"name":"../users","rows":2}]}`}),
	}
	for name, b := range cases {
		t.Run(name, func(t *testing.T) {
			if _, err := InspectBackup(writeTemp(t, b)); !errors.Is(err, ErrBadBackup) {
				t.Fatalf("ErrBadBackup хүлээсэн, %v", err)
			}
		})
	}
	// _errors.txt — бүтэц зөв, гэхдээ бүрэн бус
	bm, err := InspectBackup(writeTemp(t, buildBackupZip(t, users, orders, man, zEntry{name: "_errors.txt", body: "orders: boom"})))
	if err != nil || bm.Complete {
		t.Fatalf("бүрэн бус: %+v %v", bm, err)
	}
}

func TestVerifyBackupData(t *testing.T) {
	ctx := context.Background()
	var seen []string
	if _, err := VerifyBackupData(ctx, writeTemp(t, goodZip(t)), func(tb string, done, total int) { seen = append(seen, fmt.Sprintf("%s %d %d", tb, done, total)) }); err != nil {
		t.Fatal(err)
	}
	if strings.Join(seen, ",") != "users 0 2,orders 1 2, 2 2" {
		t.Fatalf("явц: %v", seen)
	}
	man := zEntry{name: "manifest.json", body: goodManifest}
	orders := zEntry{name: "orders.jsonl"}
	// Хоосон мөр, CRLF-ийг тоолохгүй (store-ийн restoreChunks-тай ижил).
	if _, err := VerifyBackupData(ctx, writeTemp(t, buildBackupZip(t, zEntry{name: "users.jsonl", body: "\r\n{\"id\":1}\r\n   \n{\"id\":2}"}, orders, man)), nil); err != nil {
		t.Fatalf("хоосон мөртэй: %v", err)
	}
	for name, users := range map[string]string{
		"мөр дутуу":  "{\"id\":\"u1\"}\n",
		"мөр илүү":   goodUsers + "{\"id\":\"u3\"}\n",
		"JSON биш":   "{\"id\":\"u1\"}\nnot json\n",
		"массив мөр": "[1]\n{\"id\":2}\n",
	} {
		t.Run(name, func(t *testing.T) {
			if _, err := VerifyBackupData(ctx, writeTemp(t, buildBackupZip(t, zEntry{name: "users.jsonl", body: users}, orders, man)), nil); !errors.Is(err, ErrBadBackup) {
				t.Fatalf("ErrBadBackup хүлээсэн, %v", err)
			}
		})
	}
	t.Run("CRC эвдэрсэн", func(t *testing.T) {
		b := buildBackupZip(t, zEntry{name: "users.jsonl", body: goodUsers, store: true}, orders, man)
		i := bytes.Index(b, []byte(`"u2"`))
		if i < 0 {
			t.Fatal("өгөгдөл олдсонгүй")
		}
		b[i+2] = '9' // шахалтгүй өгөгдлийн нэг байт → CRC таарахгүй
		if _, err := VerifyBackupData(ctx, writeTemp(t, b), nil); !errors.Is(err, ErrBadBackup) {
			t.Fatalf("ErrBadBackup хүлээсэн, %v", err)
		}
	})
}

func TestImportBackup(t *testing.T) {
	tmpLeft := func(s *Store) []string {
		m, _ := filepath.Glob(filepath.Join(s.BackupsDir(), "*.tmp"))
		return m
	}
	t.Run("зөв — серверийн нэрээр хадгална", func(t *testing.T) {
		s := newStore(t)
		info, bm, err := s.ImportBackup(bytes.NewReader(goodZip(t)), 1<<20)
		if err != nil || info.Kind != BackupKindUpload || BackupKind(info.Name) != BackupKindUpload || bm.Rows != 2 {
			t.Fatalf("%+v %+v %v", info, bm, err)
		}
		info2, _, err := s.ImportBackup(bytes.NewReader(goodZip(t)), 1<<20) // нэг секундэд ч давхцахгүй
		if err != nil || info2.Name == info.Name {
			t.Fatalf("давхардсан нэр: %q %q %v", info.Name, info2.Name, err)
		}
		list, _ := s.ListBackups()
		if len(list) != 2 || len(tmpLeft(s)) != 0 {
			t.Fatalf("жагсаалт %v, tmp %v", list, tmpLeft(s))
		}
	})
	bad := map[string]struct {
		body  []byte
		limit int64
		want  error
	}{
		"хэт том":   {goodZip(t), 100, ErrTooLarge},
		"бүтэц":     {[]byte("garbage"), 1 << 20, ErrBadBackup},
		"бүрэн бус": {buildBackupZip(t, zEntry{name: "users.jsonl", body: goodUsers}, zEntry{name: "orders.jsonl"}, zEntry{name: "manifest.json", body: goodManifest}, zEntry{name: "_errors.txt", body: "x"}), 1 << 20, ErrBadBackup},
		"мөргүй":    {buildBackupZip(t, zEntry{name: "users.jsonl"}, zEntry{name: "manifest.json", body: `{"engine":"ClickHouse","tables":[{"name":"users","rows":0}]}`}), 1 << 20, ErrBadBackup},
		"зам":       {buildBackupZip(t, zEntry{name: "users.jsonl", body: goodUsers}, zEntry{name: "orders.jsonl"}, zEntry{name: "manifest.json", body: goodManifest}, zEntry{name: "../x.jsonl"}), 1 << 20, ErrBadBackup},
	}
	for name, c := range bad {
		t.Run(name, func(t *testing.T) {
			s := newStore(t)
			if _, _, err := s.ImportBackup(bytes.NewReader(c.body), c.limit); !errors.Is(err, c.want) {
				t.Fatalf("%v хүлээсэн, %v", c.want, err)
			}
			list, _ := s.ListBackups()
			if len(list) != 0 || len(tmpLeft(s)) != 0 {
				t.Fatalf("үлдэгдэл: %v %v", list, tmpLeft(s))
			}
		})
	}
	t.Run("уншилтын алдаа — tmp үлдэхгүй", func(t *testing.T) {
		s := newStore(t)
		boom := errors.New("тасарлаа")
		r := io.MultiReader(bytes.NewReader(goodZip(t)[:50]), errReader{boom})
		if _, _, err := s.ImportBackup(r, 1<<20); !errors.Is(err, boom) {
			t.Fatalf("boom хүлээсэн, %v", err)
		}
		if len(tmpLeft(s)) != 0 {
			t.Fatalf("tmp үлдлээ: %v", tmpLeft(s))
		}
	})
}

type errReader struct{ err error }

func (e errReader) Read([]byte) (int, error) { return 0, e.err }

func TestRestoreMarker(t *testing.T) {
	s := newStore(t)
	if _, err := s.ReadRestoreMarker(); !os.IsNotExist(err) {
		t.Fatalf("тэмдэггүй үед os.ErrNotExist хүлээсэн, %v", err)
	}
	m := RestoreMarker{Kind: MarkerReplace, Target: "surgalt-upload-20261201-100000.zip", Safety: "surgalt-pre-restore-20261201-100100.zip", StartedAt: time.Now().UTC().Truncate(time.Second), By: "boss"}
	if err := s.WriteRestoreMarker(m); err != nil {
		t.Fatal(err)
	}
	got, err := s.ReadRestoreMarker()
	if err != nil || *got != m {
		t.Fatalf("уншсан %+v, хүлээсэн %+v (%v)", got, m, err)
	}
	// Хуучин (JSON биш) хэлбэр → auto
	if err := os.WriteFile(s.RestoreMarkerPath(), []byte("/x/y.zip\n2026-11-30T10:00:00Z\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	if got, err := s.ReadRestoreMarker(); err != nil || got.Kind != MarkerAuto || got.Target != "/x/y.zip" {
		t.Fatalf("хуучин тэмдэг: %+v %v", got, err)
	}
	if err := s.ClearRestoreMarker(); err != nil {
		t.Fatal(err)
	}
	if err := s.ClearRestoreMarker(); err != nil { // байхгүй ч алдаагүй
		t.Fatal(err)
	}
}

func TestRestoreStatusPersist(t *testing.T) {
	s := newStore(t)
	if st, err := s.LoadRestoreStatus(); err != nil || st.State != "" {
		t.Fatalf("анхдагч: %+v %v", st, err)
	}
	now := time.Now().UTC().Truncate(time.Second)
	st := RestoreStatus{ID: "x", State: RestoreDone, Backup: "b.zip", Safety: "s.zip", Rows: 10, RowsTotal: 10, TablesDone: 2, TablesTotal: 2, StartedAt: &now, FinishedAt: &now, Message: "ok"}
	if err := s.SaveRestoreStatus(st); err != nil {
		t.Fatal(err)
	}
	got, err := s.LoadRestoreStatus()
	if err != nil || got.State != RestoreDone || got.Rows != 10 || got.Safety != "s.zip" || !got.FinishedAt.Equal(now) {
		t.Fatalf("уншсан %+v %v", got, err)
	}
	if list, _ := s.ListBackups(); len(list) != 0 {
		t.Fatalf("төлөвийн файл нөөцийн жагсаалтад орох ёсгүй: %v", list)
	}
	if RestoreRunning(RestoreDone) || !RestoreRunning(RestoreRollback) {
		t.Fatal("RestoreRunning")
	}
}

func TestVerifyBackupDataLineLimits(t *testing.T) {
	ctx := context.Background()
	man := zEntry{name: "manifest.json", body: goodManifest}
	orders := zEntry{name: "orders.jsonl"}
	// json.Valid: '{'-ээр эхэлсэн ч эвдэрсэн мөр TRUNCATE-ээс өмнө илэрнэ.
	if _, err := VerifyBackupData(ctx, writeTemp(t, buildBackupZip(t, zEntry{name: "users.jsonl", body: "{\"id\":1}\n{\"id\":\n"}, orders, man)), nil); !errors.Is(err, ErrBadBackup) {
		t.Fatalf("эвдэрсэн JSON: %v", err)
	}
	old := backupMaxLine
	backupMaxLine = 64
	t.Cleanup(func() { backupMaxLine = old })
	long := "{\"id\":\"" + strings.Repeat("x", 100) + "\"}\n{\"id\":2}\n"
	if _, err := VerifyBackupData(ctx, writeTemp(t, buildBackupZip(t, zEntry{name: "users.jsonl", body: long}, orders, man)), nil); !errors.Is(err, ErrBadBackup) || !strings.Contains(err.Error(), "хэт урт") {
		t.Fatalf("хэт урт мөр: %v", err)
	}
	if _, err := VerifyBackupData(ctx, writeTemp(t, goodZip(t)), nil); err != nil {
		t.Fatalf("богино мөрүүд хэвээр: %v", err)
	}
}

func TestComparePayments(t *testing.T) {
	before := buildBackupZip(t,
		zEntry{name: "payouts.jsonl", body: strings.Join([]string{
			`{"id":"p1","teacher_id":"t1","amount":5000,"status":"pending","ver":1}`,
			`{"id":"p1","teacher_id":"t1","amount":5000,"status":"paid","journal":"J1","ver":1764000000000000002}`,
			`{"id":"p2","teacher_id":"t2","amount":700,"status":"sending","ver":3}`,
			`{"id":"p3","teacher_id":"t3","amount":100,"status":"paid","ver":3}`,
			`{"id":"p4","teacher_id":"t4","amount":50,"status":"pending","ver":3}`,
		}, "\n")},
		zEntry{name: "orders.jsonl", body: `{"id":"o1","kind":"lesson","user_id":"s1","teacher_id":"t1","amount":7000,"status":"paid","ver":2}` + "\n" +
			`{"id":"o2","kind":"course","amount":100,"status":"paid","ver":2}` + "\n" + `{"id":"o3","status":"pending","amount":1,"ver":1}`},
		zEntry{name: "manifest.json", body: `{"engine":"ClickHouse","tables":[{"name":"payouts","rows":5},{"name":"orders","rows":3}]}`})
	after := buildBackupZip(t,
		zEntry{name: "payouts.jsonl", body: `{"id":"p1","teacher_id":"t1","amount":5000,"status":"pending","ver":1}` + "\n" +
			`{"id":"p3","teacher_id":"t3","amount":100,"status":"paid","ver":3}`},
		zEntry{name: "orders.jsonl", body: `{"id":"o2","kind":"course","amount":100,"status":"paid","ver":2}`},
		zEntry{name: "manifest.json", body: `{"engine":"ClickHouse","tables":[{"name":"payouts","rows":2},{"name":"orders","rows":1}]}`})
	d, err := ComparePayments(context.Background(), writeTemp(t, before), writeTemp(t, after))
	if err != nil {
		t.Fatal(err)
	}
	if d.LostPayouts != 2 || d.LostPayoutAmount != 5700 || d.LostOrders != 1 || d.LostOrderAmount != 7000 ||
		d.PaidOrdersBefore != 2 || d.PaidOrdersAfter != 1 || d.PayoutsBefore["paid"] != 2 || d.PayoutsAfter["pending"] != 1 {
		t.Fatalf("зөрүү: %+v", d)
	}
	if d.LostPayoutList[0] != (PayoutLoss{ID: "p1", TeacherID: "t1", Amount: 5000, Before: "paid", After: "pending", Journal: "J1"}) ||
		d.LostPayoutList[1].ID != "p2" || d.LostPayoutList[1].After != "" || d.LostOrderList[0].ID != "o1" {
		t.Fatalf("жагсаалт: %+v %+v", d.LostPayoutList, d.LostOrderList)
	}
	// payouts/orders хүснэгтгүй нөөц — хоосон зөрүү.
	if d, err := ComparePayments(context.Background(), writeTemp(t, goodZip(t)), writeTemp(t, goodZip(t))); err != nil || d.LostPayouts != 0 || d.LostOrders != 0 {
		t.Fatalf("хоосон: %+v %v", d, err)
	}
}

func TestPayoutHoldSessionFloorPrune(t *testing.T) {
	s := newStore(t)
	if h, err := s.LoadPayoutHold(); h != nil || err != nil {
		t.Fatalf("анхдагч: %+v %v", h, err)
	}
	if err := s.SavePayoutHold(PayoutHold{Since: time.Now(), Backup: "b.zip", Payments: &PaymentDiff{LostPayouts: 2}}); err != nil {
		t.Fatal(err)
	}
	if h, err := s.LoadPayoutHold(); err != nil || h.Backup != "b.zip" || h.Payments.LostPayouts != 2 {
		t.Fatalf("уншсан: %+v %v", h, err)
	}
	if err := os.WriteFile(filepath.Join(s.BackupsDir(), payoutHoldName), []byte("{broken"), 0o600); err != nil {
		t.Fatal(err)
	}
	if h, err := s.LoadPayoutHold(); h == nil || err == nil {
		t.Fatal("эвдэрсэн файл — болгоомжтойгоор зогссон гэж үзэх ёстой")
	}
	if err := s.ClearPayoutHold(); err != nil {
		t.Fatal(err)
	}
	if h, _ := s.LoadPayoutHold(); h != nil {
		t.Fatal("арилах ёстой")
	}
	t1 := time.Now().UTC().Truncate(time.Millisecond)
	if got, err := s.RaiseSessionFloor(t1, "x"); err != nil || !got.Equal(t1) {
		t.Fatalf("өсгөх: %v %v", got, err)
	}
	if got, _ := s.RaiseSessionFloor(t1.Add(-time.Hour), "y"); !got.Equal(t1) { // бууруулахгүй
		t.Fatalf("бууруулах ёсгүй: %v", got)
	}
	if got, _ := s.LoadSessionFloor(); !got.Equal(t1) {
		t.Fatalf("уншсан: %v", got)
	}
	for i := 1; i <= 4; i++ {
		makeBackup(t, s, NewBackupName(BackupKindUpload, time.Date(2026, 11, i, 0, 0, 0, 0, time.Local)), time.Time{})
	}
	keep := NewBackupName(BackupKindUpload, time.Date(2026, 11, 1, 0, 0, 0, 0, time.Local))
	if err := s.PruneKind(BackupKindUpload, 2, func(n string) bool { return n == keep }); err != nil {
		t.Fatal(err)
	}
	list, _ := s.ListBackups()
	var names []string
	for _, b := range list {
		names = append(names, b.Name)
	}
	if len(names) != 3 || !slices.Contains(names, keep) || slices.Contains(names, NewBackupName(BackupKindUpload, time.Date(2026, 11, 2, 0, 0, 0, 0, time.Local))) {
		t.Fatalf("эргэлт: %v", names)
	}
}
