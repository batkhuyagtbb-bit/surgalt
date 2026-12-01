package httpapi

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"slices"
	"strings"
	"testing"
	"time"

	"surgalt/internal/auth"
	"surgalt/internal/chat"
	"surgalt/internal/files"
	"surgalt/internal/qpay"
	"surgalt/internal/qpay/qpaytest"
	"surgalt/internal/store"
)

// Хуучин нөөц сэргээсний дараа: шилжүүлгийн зогсолт (автомат татах, банкны шилжүүлэг), төлбөрийн зөрүү, бүх нэвтрэлт
// хүчингүй, хянагч дахин нэвтэрч чадна, тодорхой товчоор зогсолтыг арилгана.
func TestRestorePayoutHoldAndSessionFloor(t *testing.T) {
	before := cloneTables(oldData)
	before["payouts"] = []string{
		`{"id":"p1","teacher_id":"t1","amount":5000,"status":"pending","journal":"","ver":1}`,
		`{"id":"p1","teacher_id":"t1","amount":5000,"status":"paid","journal":"J77","ver":2}`, // сүүлийн хувилбар
		`{"id":"p2","teacher_id":"t1","amount":900,"status":"rejected","ver":5}`,
	}
	before["orders"] = []string{`{"id":"o1","kind":"lesson","user_id":"s1","teacher_id":"t1","amount":7000,"status":"paid","ver":3}`}
	after := cloneTables(newData)
	after["payouts"] = []string{`{"id":"p1","teacher_id":"t1","amount":5000,"status":"pending","ver":1}`}
	f := newFake(before)
	e := newRestoreEnv(t, f, nil)
	e.addBackup(target, after)
	tok, uid := register(t, e.srv, "teach", "teacher")
	if err := f.Memory.SetPayoutAccount(context.Background(), &store.PayoutAccount{TeacherID: uid, Bank: "khan", AccountNo: "5000123456",
		AccountName: "Бат", Schedule: store.PayoutInstant}); err != nil {
		t.Fatal(err)
	}
	var oldAdmin *http.Cookie
	u, _ := url.Parse(e.srv.URL + "/api/admin")
	for _, c := range e.cl.Jar.Cookies(u) {
		if c.Name == adminCookie {
			oldAdmin = c
		}
	}
	if oldAdmin == nil {
		t.Fatal("хянагчийн cookie алга")
	}

	e.restore(target)
	st := e.waitDone()
	if st["state"] != files.RestoreDone {
		t.Fatalf("төлөв: %v", st)
	}
	msg, _ := st["message"].(string)
	for _, want := range []string{"дахин нэвтэрнэ", "нууц үг", "Файлын сан", "Төлбөрийг тулгасан"} {
		if !strings.Contains(msg, want) {
			t.Errorf("мессежид %q алга: %s", want, msg)
		}
	}
	pay, _ := st["payments"].(map[string]any)
	if pay["lost_payouts"] != float64(1) || pay["lost_payout_amount"] != float64(5000) || pay["lost_orders"] != float64(1) || pay["lost_order_amount"] != float64(7000) {
		t.Fatalf("төлбөрийн зөрүү: %v", pay)
	}
	if lp := pay["lost_payout_list"].([]any)[0].(map[string]any); lp["id"] != "p1" || lp["before"] != "paid" || lp["after"] != "pending" || lp["journal"] != "J77" {
		t.Fatalf("алга болсон татах хүсэлт: %v", lp)
	}
	if st["payout_hold"] == nil {
		t.Fatal("restore-status-д зогсолт харагдах ёстой")
	}
	h, err := e.fs.LoadPayoutHold()
	if err != nil || h == nil || h.Backup != target || h.Safety != st["safety"] || h.Payments == nil || h.Payments.LostPayouts != 1 {
		t.Fatalf("payout-hold.json: %+v %v", h, err)
	}

	// Нэвтрэлт: хуучин токен, хуучин хянагчийн cookie хүчингүй; дахин нэвтэрч болно.
	if code, _ := call(t, e.srv, "GET", "/api/me", tok, ""); code != http.StatusUnauthorized {
		t.Fatalf("хуучин токен: %d", code)
	}
	if code, out := call(t, e.srv, "POST", "/api/auth/login", "", `{"email":"teach@x.mn","password":"password1"}`); code != 200 {
		t.Fatalf("дахин нэвтрэх: %d %v", code, out)
	} else if code, _ := call(t, e.srv, "GET", "/api/me", out["token"].(string), ""); code != 200 {
		t.Fatalf("шинэ токен: %d", code)
	}
	req, _ := http.NewRequest("GET", e.srv.URL+"/api/admin/backups/restore-status", nil)
	req.AddCookie(oldAdmin)
	if res, err := http.DefaultClient.Do(req); err != nil || res.StatusCode != http.StatusUnauthorized {
		t.Fatalf("хуучин хянагчийн cookie: %v %v", res.StatusCode, err)
	}
	if e.relogins == 0 {
		t.Fatal("хянагч дахин нэвтэрсэн байх ёстой")
	}
	if fl, _ := e.fs.LoadSessionFloor(); fl.IsZero() {
		t.Fatal("session-floor.json хадгалагдах ёстой")
	}
	s2 := New(Config{}, f, auth.NewSigner("test", time.Hour), chat.NewHub(), e.fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
	if s2.tokenFloor.Load() == 0 || !s2.payoutHeld() {
		t.Fatal("дахин эхлэхэд доод хязгаар, зогсолт дискнээс уншигдах ёстой")
	}

	// Зогсолтын үед: автомат татах (хуваарьт ба «шууд»), банкны шилжүүлэг зогсоно.
	e.s.runAutoPayouts(context.Background(), time.Now())
	e.s.instantPayout(context.Background(), uid)
	if f.accCalls.Load() != 0 || f.balCalls.Load() != 0 {
		t.Fatalf("автомат татах ажиллах ёсгүй: accounts=%d balance=%d", f.accCalls.Load(), f.balCalls.Load())
	}
	code, out := e.do("POST", "/api/admin/payouts/p1/send", "", nil)
	if errMsg, _ := out["error"].(string); code != http.StatusConflict || !strings.Contains(errMsg, "Төлбөрийг тулгасан") {
		t.Fatalf("банкны шилжүүлэг: %d %v", code, out)
	}

	// Тодорхой баталгаажуулалтгүйгээр арилгахгүй; дараа нь сэргээнэ.
	if code, _ := e.do("POST", "/api/admin/payout-hold/release", `{}`, nil); code != http.StatusBadRequest {
		t.Fatalf("баталгаажуулалтгүй: %d", code)
	}
	if code, _ := e.do("POST", "/api/admin/payout-hold/release", `{"confirm":true}`, map[string]string{"Origin": "https://evil.example"}); code != http.StatusForbidden {
		t.Fatalf("өөр сайтаас: %d", code)
	}
	if code, out := e.do("POST", "/api/admin/payout-hold/release", `{"confirm":true}`, nil); code != 200 || out["released"] != true {
		t.Fatalf("арилгах: %d %v", code, out)
	}
	if h, _ := e.fs.LoadPayoutHold(); h != nil || e.s.payoutHeld() {
		t.Fatal("зогсолт арилах ёстой")
	}
	e.s.runAutoPayouts(context.Background(), time.Now())
	e.s.instantPayout(context.Background(), uid)
	if f.accCalls.Load() != 1 || f.balCalls.Load() == 0 {
		t.Fatalf("зогсолтын дараа автомат татах ажиллана: accounts=%d balance=%d", f.accCalls.Load(), f.balCalls.Load())
	}
	if code, out := e.do("POST", "/api/admin/payouts/p1/send", "", nil); strings.Contains(out["error"].(string), "Төлбөрийг тулгасан") {
		t.Fatalf("зогсолтгүй үед өөр шалтгаан байх ёстой: %d %v", code, out)
	}
}

// B2: safety backup бүрэн бус (_errors.txt) эсвэл эвдэрсэн бол TRUNCATE-ээс өмнө цуцлагдана, safety устна.
func TestRestoreIncompleteSafety(t *testing.T) {
	for _, mode := range []string{"errors", "badjson"} {
		t.Run(mode, func(t *testing.T) {
			f := newFake(cloneTables(oldData))
			f.broken = mode
			e := newRestoreEnv(t, f, nil)
			e.addBackup(target, newData)
			e.restore(target)
			st := e.waitDone()
			if msg, _ := st["error"].(string); st["state"] != files.RestoreFailed || !strings.Contains(msg, "safety backup бүрэн бус") || !strings.Contains(msg, "өөрчлөгдөөгүй") {
				t.Fatalf("төлөв: %v", st)
			}
			if calls := f.callList(); slices.ContainsFunc(calls, func(c string) bool { return strings.HasPrefix(c, "replace:") }) {
				t.Fatalf("сан өөрчлөгдөх ёсгүй: %v", calls)
			}
			if n := e.backupNames(files.BackupKindPreRestore); len(n) != 0 {
				t.Fatalf("бүрэн бус safety устах ёстой: %v", n)
			}
			if _, err := e.fs.ReadRestoreMarker(); !os.IsNotExist(err) || e.s.inMaintenance() || e.s.payoutHeld() {
				t.Fatalf("тэмдэггүй, горимгүй, зогсолтгүй байх ёстой: %v", err)
			}
		})
	}
}

// S5: сэргээлтийг зөвхөн нууц үгээр нэвтэрсэн хянагч хийнэ.
func TestRestoreRequiresPasswordAdmin(t *testing.T) {
	t.Run("OAuth хянагч", func(t *testing.T) {
		f := newFake(cloneTables(oldData))
		e := newRestoreEnv(t, f, func(c *Config) { c.AdminEmails, c.DevPayments = []string{"boss@x.mn"}, true })
		e.addBackup(target, newData)
		tok, _ := register(t, e.srv, "boss", "teacher")
		code, out := call(t, e.srv, "POST", "/api/admin/backups/"+target+"/restore", tok, `{"confirm":"СЭРГЭЭХ"}`)
		if errMsg, _ := out["error"].(string); code != http.StatusForbidden || !strings.Contains(errMsg, "нууц үгээр") {
			t.Fatalf("OAuth хянагч: %d %v", code, out)
		}
		if _, list := call(t, e.srv, "GET", "/api/admin/backups", tok, ""); list["restore_allowed"] != false || list["restore_denied"] == "" {
			t.Fatalf("жагсаалт: %v", list)
		}
		if _, list := e.do("GET", "/api/admin/backups", "", nil); list["restore_allowed"] != true {
			t.Fatalf("нууц үгээр нэвтэрсэн: %v", list)
		}
		if len(f.callList()) != 0 {
			t.Fatal("юу ч хийгдэх ёсгүй")
		}
	})
	t.Run("нууц үгийн тохиргоогүй", func(t *testing.T) {
		st := newFake(cloneTables(oldData))
		testStore = st
		fs, _ := files.New(t.TempDir(), []byte("k"), 1<<20)
		s := New(Config{AdminEmails: []string{"boss@x.mn"}, DevPayments: true}, st, auth.NewSigner("test", time.Hour), chat.NewHub(), fs,
			slog.New(slog.NewTextHandler(io.Discard, nil)))
		srv := httptest.NewServer(s.Handler())
		defer srv.Close()
		tok, _ := register(t, srv, "boss", "teacher")
		code, out := call(t, srv, "POST", "/api/admin/backups/"+target+"/restore", tok, `{"confirm":"СЭРГЭЭХ"}`)
		if errMsg, _ := out["error"].(string); code != http.StatusForbidden || !strings.Contains(errMsg, "ADMIN_LOGIN") {
			t.Fatalf("тохиргоогүй: %d %v", code, out)
		}
	})
}

// S6: дискний сул зай, нэг зэрэг нэг л хуулалт.
func TestRestoreDiskAndUploadLimits(t *testing.T) {
	f := newFake(cloneTables(oldData))
	e := newRestoreEnv(t, f, nil)
	e.addBackup(target, newData)
	e.s.diskFree = func() (uint64, bool) { return 500 << 20, true } // 1 GB нөөцөөс бага
	code, out := e.restore(target)
	if errMsg, _ := out["error"].(string); code != http.StatusInsufficientStorage || !strings.Contains(errMsg, "сул зай") {
		t.Fatalf("сэргээх — диск: %d %v", code, out)
	}
	upload := func() (int, map[string]any) {
		body, ct := multipartBody(t, [2]string{"file", "x"})
		res := e.req("POST", "/api/admin/backups/upload", body, map[string]string{"Content-Type": ct})
		defer res.Body.Close()
		var o map[string]any
		_ = json.NewDecoder(res.Body).Decode(&o)
		return res.StatusCode, o
	}
	if code, out := upload(); code != http.StatusInsufficientStorage {
		t.Fatalf("хуулах — диск: %d %v", code, out)
	}
	e.s.diskFree = func() (uint64, bool) { return 0, false } // хэмжиж чадахгүй — зөвшөөрнө
	e.s.uploadMu.Lock()
	if code, out := upload(); code != http.StatusConflict {
		t.Fatalf("давхар хуулалт: %d %v", code, out)
	}
	e.s.uploadMu.Unlock()
	if code, _ := upload(); code != http.StatusBadRequest { // «x» — ZIP биш, гэхдээ хязгаарыг давсан
		t.Fatalf("хуулах: %d", code)
	}
	if len(f.callList()) != 0 {
		t.Fatal("сан хөндөгдөх ёсгүй")
	}
}

// S6: safety ба хуулсан нөөцөөс сүүлийн 3-ыг үлдээнэ; тэмдэг/зогсолт ашиглаж буйг устгахгүй.
func TestBackupRetention(t *testing.T) {
	e := newRestoreEnv(t, newFake(map[string][]string{}), nil)
	for i := 1; i <= 5; i++ {
		e.addBackup(files.NewBackupName(files.BackupKindPreRestore, time.Date(2026, 11, i, 1, 0, 0, 0, time.Local)), newData)
		e.addBackup(files.NewBackupName(files.BackupKindUpload, time.Date(2026, 11, i, 2, 0, 0, 0, time.Local)), newData)
		e.addBackup(files.NewBackupName(files.BackupKindRegular, time.Date(2026, 11, i, 3, 0, 0, 0, time.Local)), newData)
	}
	oldUpload := files.NewBackupName(files.BackupKindUpload, time.Date(2026, 11, 1, 2, 0, 0, 0, time.Local))
	oldSafety := files.NewBackupName(files.BackupKindPreRestore, time.Date(2026, 11, 2, 1, 0, 0, 0, time.Local))
	if err := e.fs.SavePayoutHold(files.PayoutHold{Since: time.Now(), Backup: oldUpload}); err != nil {
		t.Fatal(err)
	}
	if err := e.fs.WriteRestoreMarker(files.RestoreMarker{Kind: files.MarkerReplace, Target: "x", Safety: oldSafety}); err != nil {
		t.Fatal(err)
	}
	e.s.pruneKind(files.BackupKindUpload, keepUploads)
	e.s.pruneKind(files.BackupKindPreRestore, keepPreRestore)
	if got := e.backupNames(files.BackupKindUpload); len(got) != 4 || !slices.Contains(got, oldUpload) {
		t.Fatalf("upload: %v", got)
	}
	if got := e.backupNames(files.BackupKindPreRestore); len(got) != 4 || !slices.Contains(got, oldSafety) {
		t.Fatalf("pre-restore: %v", got)
	}
	if got := e.backupNames(files.BackupKindRegular); len(got) != 5 {
		t.Fatalf("энгийн нөөцөд хүрэхгүй: %v", got)
	}
}

// S2: засварын горимоос гарсны дараа сүүлийн 24 цагийн хүлээгдэж буй захиалгыг QPay-ээс дахин шалгана.
func TestRecheckPaymentsAfterMaintenance(t *testing.T) {
	old := recheckGap
	recheckGap = time.Millisecond
	t.Cleanup(func() { recheckGap = old })
	fake := qpaytest.New()
	t.Cleanup(fake.Close)
	f := newFake(cloneTables(oldData))
	e := newRestoreEnv(t, f, func(c *Config) { c.StorageFreeMB = 10 })
	e.s.QPay = qpay.New(fake.URL, qpaytest.User, qpaytest.Pass, "TEST_INVOICE")
	e.addBackup(target, newData)
	tt, _ := register(t, e.srv, "teach", "teacher")
	_, c := call(t, e.srv, "POST", "/api/courses", tt, `{"title":"Төлбөртэй","price":50000,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, e.srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Логарифм","price":15000,"content":"x"}`)
	s1, _ := register(t, e.srv, "stud", "student")
	code, d := call(t, e.srv, "POST", "/api/courses/"+cid+"/lessons/"+l["id"].(string)+"/buy", s1, "")
	if code != 201 {
		t.Fatalf("худалдан авах: %d %v", code, d)
	}
	oid := d["order"].(map[string]any)["id"].(string)
	fake.Pay(fake.Invoices()[0].ID) // засварын үеэр төлсөн (callback 503 авсан) гэж үзнэ

	e.restore(target)
	if st := e.waitDone(); st["state"] != files.RestoreDone {
		t.Fatalf("төлөв: %v", st)
	}
	deadline := time.Now().Add(10 * time.Second)
	for {
		_, st := e.do("GET", "/api/admin/backups/restore-status", "", nil)
		if r, _ := st["recheck"].(string); strings.Contains(r, "1 хүлээгдэж буй") && strings.Contains(r, "1 нь төлөгдсөн") {
			break
		}
		if time.Now().After(deadline) {
			t.Fatalf("дахин шалгалт: %v", st["recheck"])
		}
		time.Sleep(20 * time.Millisecond)
	}
	if o, err := f.Memory.OrderByID(context.Background(), oid); err != nil || o.Status != store.OrderPaid {
		t.Fatalf("захиалга төлөгдсөн болох ёстой: %+v %v", o, err)
	}
}
