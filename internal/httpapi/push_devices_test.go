package httpapi

import (
	"context"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"surgalt/internal/auth"
	"surgalt/internal/chat"
	"surgalt/internal/files"
	"surgalt/internal/ratelimit"
	"surgalt/internal/store"
)

// pushDevs — хэрэглэгчийн бүртгэлтэй төхөөрөмжүүд: "токен/платформ", эрэмбэлсэн.
func pushDevs(t *testing.T, st store.Store, uid string) []string {
	t.Helper()
	ds, err := st.PushDevicesByUsers(context.Background(), []string{uid})
	if err != nil {
		t.Fatal(err)
	}
	out := []string{}
	for _, d := range ds {
		out = append(out, d.Token+"/"+d.Platform)
	}
	slices.Sort(out)
	return out
}

// Төхөөрөмж бүртгэх/хасах: нэвтрэлт, оролтын шалгалт, токеноор upsert (өөр хүн рүү шилжинэ), хэрэглэгч бүрт 10,
// зөвхөн өөрийнхөө токеныг хасна (бусад тохиолдолд ч 204).
// newPushServer — Server-ийг өөрийг нь буцаана (хязгаарлагч солих г.м.); санах ойн store.
func newPushServer(t *testing.T) (*httptest.Server, store.Store, *Server) {
	t.Helper()
	mem := store.NewMemory()
	testStore = mem
	fs, err := files.New(t.TempDir(), []byte("k"), 10<<20)
	if err != nil {
		t.Fatal(err)
	}
	cfg := Config{TrustProxy: true, DevPayments: true, WebhookSecret: "wh", StorageFreeMB: 10, StoragePlans: []StoragePlan{{MB: 300, Price: 5000}}}
	s := New(cfg, mem, auth.NewSigner("test", time.Hour), chat.NewHub(), fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
	srv := httptest.NewServer(s.Handler())
	t.Cleanup(srv.Close)
	return srv, mem, s
}

func TestPushDevicesAPI(t *testing.T) {
	srv, st, s := newPushServer(t)
	s.pushLim = ratelimit.New(1000, 1000) // энд олон хүсэлт — хязгаарыг TestPushDeviceRateLimit шалгана
	a, aid := register(t, srv, "pusha", "student")
	b, bid := register(t, srv, "pushb", "teacher")
	const tok = "fcm-Token_1:APA91b.xyz-0123456789"

	for _, m := range []string{"POST", "DELETE"} {
		if code, _ := call(t, srv, m, "/api/me/push-devices", "", `{"token":"`+tok+`","platform":"android"}`); code != http.StatusUnauthorized {
			t.Fatalf("%s нэвтрэлтгүй: %d", m, code)
		}
	}
	bad := map[string]string{
		"хоосон токен":       `{"token":"","platform":"android"}`,
		"токенгүй":           `{"platform":"android"}`,
		"хэт урт":            `{"token":"` + strings.Repeat("a", 4097) + `","platform":"android"}`,
		"хоосон зай":         `{"token":"abc def","platform":"android"}`,
		"налуу зураас":       `{"token":"abc/def","platform":"android"}`,
		"кирилл":             `{"token":"токен","platform":"android"}`,
		"платформ буруу":     `{"token":"abc","platform":"web"}`,
		"платформгүй":        `{"token":"abc"}`,
		"том үсэг":           `{"token":"abc","platform":"Android"}`,
		"үл мэдэгдэх талбар": `{"token":"abc","platform":"ios","x":1}`,
		"JSON биш":           `token=abc`,
		"хэт том бие":        `{"token":"abc","platform":"ios","pad":"` + strings.Repeat("x", 9000) + `"}`,
	}
	for name, body := range bad {
		code, r := call(t, srv, "POST", "/api/me/push-devices", a, body)
		if code != http.StatusBadRequest || r["error"] == nil || r["error"] == "" {
			t.Fatalf("%s: %d %v", name, code, r)
		}
	}
	if _, r := call(t, srv, "POST", "/api/me/push-devices", a, `{"token":"a b","platform":"ios"}`); r["error"] != errPushToken {
		t.Fatalf("монгол мессеж: %v", r)
	}
	if got := pushDevs(t, st, aid); len(got) != 0 {
		t.Fatalf("буруу хүсэлт бүртгэгдлээ: %v", got)
	}

	// Бүртгэх, давтан бүртгэх (нэг л мөр), 4096 тэмдэгт.
	for range 2 {
		if code, _ := call(t, srv, "POST", "/api/me/push-devices", a, `{"token":"`+tok+`","platform":"android"}`); code != http.StatusNoContent {
			t.Fatalf("бүртгэх: %d", code)
		}
	}
	long := strings.Repeat("Z", 4096)
	if code, _ := call(t, srv, "POST", "/api/me/push-devices", a, `{"token":"`+long+`","platform":"ios"}`); code != http.StatusNoContent {
		t.Fatalf("4096 тэмдэгт: %d", code)
	}
	if got := pushDevs(t, st, aid); !slices.Equal(got, []string{long + "/ios", tok + "/android"}) {
		t.Fatalf("a-ийн төхөөрөмж: %v", got)
	}

	// Өөр хүн тэр утсаар нэвтэрлээ — токен түүн рүү шилжинэ.
	if code, _ := call(t, srv, "POST", "/api/me/push-devices", b, `{"token":"`+tok+`","platform":"ios"}`); code != http.StatusNoContent {
		t.Fatalf("шилжүүлэх: %d", code)
	}
	if got := pushDevs(t, st, aid); !slices.Equal(got, []string{long + "/ios"}) {
		t.Fatalf("a-аас хасагдах ёстой: %v", got)
	}
	if got := pushDevs(t, st, bid); !slices.Equal(got, []string{tok + "/ios"}) {
		t.Fatalf("b рүү шилжих ёстой: %v", got)
	}

	// Хасах: бусдын токеныг хасахгүй (гэхдээ 204), өөрийнхөө, давтан, буруу токен.
	if code, _ := call(t, srv, "DELETE", "/api/me/push-devices", a, `{"token":"`+tok+`"}`); code != http.StatusNoContent {
		t.Fatalf("бусдын токен: %d", code)
	}
	if got := pushDevs(t, st, bid); len(got) != 1 {
		t.Fatalf("бусдын токен хасагдах ёсгүй: %v", got)
	}
	for range 2 {
		if code, _ := call(t, srv, "DELETE", "/api/me/push-devices", b, `{"token":"`+tok+`"}`); code != http.StatusNoContent {
			t.Fatalf("өөрийнхөө: %d", code)
		}
	}
	if got := pushDevs(t, st, bid); len(got) != 0 {
		t.Fatalf("хасагдсангүй: %v", got)
	}
	for name, body := range map[string]string{"буруу токен": `{"token":"a/b"}`, "хоосон": `{"token":""}`, "илүү талбар": `{"token":"abc","platform":"ios"}`} {
		if code, _ := call(t, srv, "DELETE", "/api/me/push-devices", b, body); code != http.StatusBadRequest {
			t.Fatalf("DELETE %s: %d", name, code)
		}
	}

	// Хэрэглэгч бүрт 10: хамгийн удаан шинэчлээгүй нь хасагдана, сүүлд бүртгэсэн нь үлдэнэ.
	for i := range 12 {
		if code, _ := call(t, srv, "POST", "/api/me/push-devices", b, fmt.Sprintf(`{"token":"cap-%02d","platform":"android"}`, i)); code != http.StatusNoContent {
			t.Fatalf("хязгаар %d: %d", i, code)
		}
		time.Sleep(2 * time.Millisecond)
	}
	got := pushDevs(t, st, bid)
	if len(got) != store.MaxPushDevices || !slices.Contains(got, "cap-11/android") || slices.Contains(got, "cap-00/android") {
		t.Fatalf("хязгаар 10: %v", got)
	}
}

// Бүртгэл устгах, нууц үг сэргээх (бүх нэвтрэлт хүчингүй) үед төхөөрөмжүүд хасагдана — алдсан утсанд мэдэгдэл очихгүй.
func TestPushDevicesLifecycle(t *testing.T) {
	fm := &fakeMail{}
	srv, st := newTestServerWith(t, func(c *Config) { c.Mail = fm })
	defer srv.Close()
	reg := func(token, tok string) {
		t.Helper()
		if code, _ := call(t, srv, "POST", "/api/me/push-devices", token, `{"token":"`+tok+`","platform":"android"}`); code != http.StatusNoContent {
			t.Fatalf("бүртгэх: %d", code)
		}
	}

	del, delID := register(t, srv, "pushdel", "student")
	reg(del, "del-phone-1")
	if code, _ := call(t, srv, "POST", "/api/me/delete", del, `{"confirm":"УСТГАХ"}`); code != http.StatusOK {
		t.Fatalf("бүртгэл устгах: %d", code)
	}
	if got := pushDevs(t, st, delID); len(got) != 0 {
		t.Fatalf("устгасан бүртгэлийн төхөөрөмж үлдлээ: %v", got)
	}

	old, uid := register(t, srv, "pushreset", "student")
	keep, keepID := register(t, srv, "pushkeep", "student")
	reg(old, "lost-phone-1")
	reg(old, "lost-phone-2")
	reg(keep, "other-phone-1")
	if code, _ := call(t, srv, "POST", "/api/auth/forgot", "", forgotBody(t, srv, "pushreset@x.mn")); code != http.StatusOK {
		t.Fatalf("сэргээх хүсэлт: %d", code)
	}
	m := resetLinkRe.FindStringSubmatch(fm.wait(t, 1)[0].Text)
	if m == nil {
		t.Fatal("сэргээх холбоос алга")
	}
	code, r := call(t, srv, "POST", "/api/auth/reset", "", `{"token":"`+m[1]+`","password":"newpass123"}`)
	if code != http.StatusOK {
		t.Fatalf("нууц үг солих: %d", code)
	}
	if got := pushDevs(t, st, uid); len(got) != 0 {
		t.Fatalf("нууц үг сэргээсний дараа төхөөрөмж үлдлээ: %v", got)
	}
	if got := pushDevs(t, st, keepID); len(got) != 1 {
		t.Fatalf("бусдын төхөөрөмж хөндөгдөх ёсгүй: %v", got)
	}
	if code, _ := call(t, srv, "POST", "/api/me/push-devices", old, `{"token":"lost-phone-1","platform":"android"}`); code != http.StatusUnauthorized {
		t.Fatalf("хуучин нэвтрэлтээр дахин бүртгэх ёсгүй: %d", code)
	}
	reg(r["token"].(string), "new-phone-1")
	if got := pushDevs(t, st, uid); !slices.Equal(got, []string{"new-phone-1/android"}) {
		t.Fatalf("шинэ нэвтрэлтээр бүртгэнэ: %v", got)
	}
}

// fakePusher — Enqueue-д ирсэн мэдэгдлүүд.
type fakePusher struct {
	mu  sync.Mutex
	got [][]store.Notification
}

func (f *fakePusher) Enqueue(ns []store.Notification) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.got = append(f.got, ns)
}

// Хадгалагдсан мэдэгдэл (ID-тай) утсанд явна; нэгтгэсэн үзэлтийн төрлүүд явахгүй; хадгалж чадаагүй бол явахгүй.
func TestPushNotifsWiring(t *testing.T) {
	mem := store.NewMemory()
	testStore = mem
	fst := &failNotifStore{Store: mem}
	fs, err := files.New(t.TempDir(), []byte("k"), 10<<20)
	if err != nil {
		t.Fatal(err)
	}
	s := New(Config{}, fst, auth.NewSigner("test", time.Hour), chat.NewHub(), fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
	ctx := context.Background()
	if err := s.deliverNotifs(ctx, &store.Notification{UserID: "u1", Type: NotifMessage, Title: "x"}); err != nil {
		t.Fatal(err) // Push nil — алдаагүй
	}
	fp := &fakePusher{}
	s.Push = fp
	ns := []*store.Notification{
		{UserID: "u1", Type: NotifMessage, Title: "💬 Бат", Body: "сайн уу", Link: "/me#chat=c1"},
		{UserID: "u1", Type: NotifProfileView, Title: "🔥 3 хүн"},
		{UserID: "u2", Type: NotifCourseView, Title: "👀"},
		{UserID: "u2", Type: NotifLessonView, Title: "▶"},
		{UserID: "u2", Type: NotifPhoneView, Title: "☎"},
		{UserID: "u3", Type: NotifAccessRequest, Title: "🔑", Link: "grant:u3:c1:l1"},
	}
	if err := s.deliverNotifs(ctx, ns...); err != nil {
		t.Fatal(err)
	}
	if len(fp.got) != 1 || len(fp.got[0]) != 2 {
		t.Fatalf("Enqueue: %+v", fp.got)
	}
	m, ar := fp.got[0][0], fp.got[0][1]
	if m.ID == "" || m.ID != ns[0].ID || m.Type != NotifMessage || m.Body != "сайн уу" || m.Link != "/me#chat=c1" {
		t.Fatalf("мессеж: %+v", m)
	}
	if ar.ID == "" || ar.Type != NotifAccessRequest || ar.Link != "grant:u3:c1:l1" {
		t.Fatalf("нээлгэх хүсэлт: %+v", ar)
	}
	ns[0].Title = "өөрчилсөн" // хуулбар — дуудагчийн өөрчлөлт нөлөөлөхгүй
	if fp.got[0][0].Title != "💬 Бат" {
		t.Fatal("Enqueue-д хуулбар өгөх ёстой")
	}

	fp.got = nil
	if err := s.deliverNotifs(ctx, &store.Notification{UserID: "u1", Type: NotifProfileView}); err != nil || len(fp.got) != 0 {
		t.Fatalf("зөвхөн үзэлт — Enqueue дуудахгүй: %v %+v", err, fp.got)
	}
	fst.fail.Store(true)
	if err := s.deliverNotifs(ctx, &store.Notification{UserID: "u1", Type: NotifMessage, Title: "x"}); err == nil || len(fp.got) != 0 {
		t.Fatalf("хадгалж чадаагүй бол илгээхгүй: %v %+v", err, fp.got)
	}

	// Бодит урсгалаар: нууц үг солигдсон мэдэгдэл (reset.go) илгээгчид очно.
	fst.fail.Store(false)
	srv := httptest.NewServer(s.Handler())
	defer srv.Close()
	_, uid := register(t, srv, "pushwire", "student")
	tok, _ := s.tokens.Seal(resetClaim{K: resetKind, UID: uid, FP: s.resetFP(mustUser(t, mem, uid))}, time.Hour)
	fp.mu.Lock()
	fp.got = nil
	fp.mu.Unlock()
	if code, _ := call(t, srv, "POST", "/api/auth/reset", "", `{"token":"`+tok+`","password":"newpass123"}`); code != http.StatusOK {
		t.Fatalf("нууц үг солих: %d", code)
	}
	fp.mu.Lock()
	defer fp.mu.Unlock()
	if len(fp.got) != 1 || len(fp.got[0]) != 1 || fp.got[0][0].UserID != uid || fp.got[0][0].Type != NotifAccount || fp.got[0][0].ID == "" {
		t.Fatalf("бүртгэлийн мэдэгдэл утсанд: %+v", fp.got)
	}
}

func mustUser(t *testing.T, st store.Store, id string) *store.User {
	t.Helper()
	u, err := st.UserByID(context.Background(), id)
	if err != nil {
		t.Fatal(err)
	}
	return u
}

// Өөр хуулбар дээр нууц үг сэргээсэн (TokensAfter) бол энэ хуулбарын alive кэш хуучин байсан ч хүчингүй нэвтрэлт
// утсаа бүртгүүлэхгүй — 401.
func TestPushDeviceRevokedSession(t *testing.T) {
	srv, st, _ := newPushServer(t)
	tok, uid := register(t, srv, "pushrevoked", "student")
	if code, _ := call(t, srv, "GET", "/api/me", tok, ""); code != http.StatusOK { // alive кэш дүүрнэ
		t.Fatalf("/api/me: %d", code)
	}
	time.Sleep(5 * time.Millisecond)
	if _, err := st.UpdateUser(context.Background(), uid, func(u *store.User) error { // кэшийг цэвэрлэлгүй (өөр хуулбар)
		now := time.Now()
		u.TokensAfter = &now
		return nil
	}); err != nil {
		t.Fatal(err)
	}
	if code, _ := call(t, srv, "GET", "/api/me", tok, ""); code != http.StatusOK {
		t.Fatalf("кэш хуучин хэвээр байх ёстой (шалгалтын нөхцөл): %d", code)
	}
	if code, _ := call(t, srv, "POST", "/api/me/push-devices", tok, `{"token":"revoked-phone-1","platform":"android"}`); code != http.StatusUnauthorized {
		t.Fatalf("хүчингүй нэвтрэлтээр бүртгэлээ: %d", code)
	}
	if got := pushDevs(t, st, uid); len(got) != 0 {
		t.Fatalf("бүртгэгдэх ёсгүй: %v", got)
	}
	_, r := call(t, srv, "POST", "/api/auth/login", "", `{"email":"pushrevoked@x.mn","password":"password1"}`)
	if code, _ := call(t, srv, "POST", "/api/me/push-devices", r["token"].(string), `{"token":"revoked-phone-1","platform":"android"}`); code != http.StatusNoContent {
		t.Fatalf("шинэ нэвтрэлтээр бүртгэнэ: %d", code)
	}
}

// Хэрэглэгч тус бүрт нэг дор 10, дараа нь 429; өөр хэрэглэгчид нөлөөлөхгүй.
func TestPushDeviceRateLimit(t *testing.T) {
	srv, _, _ := newPushServer(t)
	a, _ := register(t, srv, "pushrl_a", "student")
	b, _ := register(t, srv, "pushrl_b", "student")
	for i := range pushBurst {
		if code, _ := call(t, srv, "POST", "/api/me/push-devices", a, fmt.Sprintf(`{"token":"rl-%d","platform":"android"}`, i)); code != http.StatusNoContent {
			t.Fatalf("%d: %d", i, code)
		}
	}
	code, r := call(t, srv, "POST", "/api/me/push-devices", a, `{"token":"rl-x","platform":"android"}`)
	if code != http.StatusTooManyRequests || r["error"] == nil {
		t.Fatalf("хязгаар: %d %v", code, r)
	}
	if code, _ := call(t, srv, "POST", "/api/me/push-devices", b, `{"token":"rl-b","platform":"ios"}`); code != http.StatusNoContent {
		t.Fatalf("өөр хэрэглэгч: %d", code)
	}
}
