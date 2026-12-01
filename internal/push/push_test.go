package push

import (
	"bytes"
	"context"
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"encoding/pem"
	"fmt"
	"io"
	"log/slog"
	"math"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"surgalt/internal/store"
)

const (
	testProject = "surgalt-test"
	testEmail   = "push@surgalt-test.iam.gserviceaccount.com"
	fcmPath     = "/v1/projects/" + testProject + "/messages:send"
)

var testKey = sync.OnceValue(func() *rsa.PrivateKey {
	k, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		panic(err)
	}
	return k
})

func keyPEM() string {
	der, _ := x509.MarshalPKCS8PrivateKey(testKey())
	return string(pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: der}))
}

func writeFile(t *testing.T, content string) string {
	t.Helper()
	p := filepath.Join(t.TempDir(), "fcm.json")
	if err := os.WriteFile(p, []byte(content), 0o600); err != nil {
		t.Fatal(err)
	}
	return p
}

func credsJSON(fields map[string]string) string {
	m := map[string]string{"type": "service_account", "project_id": testProject, "private_key_id": "kid1",
		"private_key": keyPEM(), "client_email": testEmail, "token_uri": "https://oauth2.googleapis.com/token"}
	for k, v := range fields {
		m[k] = v
	}
	b, _ := json.Marshal(m)
	return string(b)
}

// syncBuf — олон goroutine-оос бичих лог.
type syncBuf struct {
	mu sync.Mutex
	b  bytes.Buffer
}

func (s *syncBuf) Write(p []byte) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.b.Write(p)
}

func (s *syncBuf) String() string {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.b.String()
}

// fakeGoogle — OAuth2 токены ба FCM-ийн хуурамч сервер.
type fakeGoogle struct {
	srv        *httptest.Server
	tokenCalls atomic.Int32
	mu         sync.Mutex
	bodies     map[string][]map[string]any // төхөөрөмжийн токен → ирсэн хүсэлтүүд
	auths      []string
	behave     func(token string, attempt int) (status int, body string, hdr http.Header)
	t          *testing.T
}

func newFakeGoogle(t *testing.T, behave func(token string, attempt int) (int, string, http.Header)) *fakeGoogle {
	f := &fakeGoogle{bodies: map[string][]map[string]any{}, behave: behave, t: t}
	mux := http.NewServeMux()
	mux.HandleFunc("POST /token", f.token)
	mux.HandleFunc("POST "+fcmPath, f.send)
	f.srv = httptest.NewServer(mux)
	t.Cleanup(f.srv.Close)
	return f
}

// token — JWT bearer grant: гарын үсэг, iss, scope, aud-ийг шалгана.
func (f *fakeGoogle) token(w http.ResponseWriter, r *http.Request) {
	f.tokenCalls.Add(1)
	_ = r.ParseForm()
	parts := strings.Split(r.PostForm.Get("assertion"), ".")
	if r.PostForm.Get("grant_type") != "urn:ietf:params:oauth:grant-type:jwt-bearer" || len(parts) != 3 {
		http.Error(w, `{"error":"invalid_request"}`, http.StatusBadRequest)
		return
	}
	sig, _ := base64.RawURLEncoding.DecodeString(parts[2])
	sum := sha256.Sum256([]byte(parts[0] + "." + parts[1]))
	if rsa.VerifyPKCS1v15(&testKey().PublicKey, crypto.SHA256, sum[:], sig) != nil {
		http.Error(w, `{"error":"invalid_grant"}`, http.StatusBadRequest)
		return
	}
	raw, _ := base64.RawURLEncoding.DecodeString(parts[1])
	var cl struct{ Iss, Scope, Aud string }
	_ = json.Unmarshal(raw, &cl)
	if cl.Iss != testEmail || cl.Scope != fcmScope || cl.Aud != f.srv.URL+"/token" {
		f.t.Errorf("JWT claims: %+v", cl)
	}
	w.Header().Set("Content-Type", "application/json")
	_, _ = io.WriteString(w, `{"access_token":"at-1","token_type":"Bearer","expires_in":3600}`)
}

func (f *fakeGoogle) send(w http.ResponseWriter, r *http.Request) {
	var body map[string]any
	_ = json.NewDecoder(r.Body).Decode(&body)
	msg, _ := body["message"].(map[string]any)
	tok, _ := msg["token"].(string)
	f.mu.Lock()
	f.bodies[tok] = append(f.bodies[tok], body)
	f.auths = append(f.auths, r.Header.Get("Authorization"))
	attempt := len(f.bodies[tok])
	f.mu.Unlock()
	status, resp, hdr := http.StatusOK, `{"name":"projects/`+testProject+`/messages/1"}`, http.Header(nil)
	if f.behave != nil {
		status, resp, hdr = f.behave(tok, attempt)
	}
	for k, v := range hdr {
		w.Header()[k] = v
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_, _ = io.WriteString(w, resp)
}

func (f *fakeGoogle) hits(token string) int {
	f.mu.Lock()
	defer f.mu.Unlock()
	return len(f.bodies[token])
}

func (f *fakeGoogle) total() int {
	f.mu.Lock()
	defer f.mu.Unlock()
	n := 0
	for _, b := range f.bodies {
		n += len(b)
	}
	return n
}

func (f *fakeGoogle) sender(t *testing.T, st Store, log *slog.Logger, o Options) *Sender {
	t.Helper()
	o.Endpoint, o.TokenURL, o.HTTPClient = f.srv.URL+fcmPath, f.srv.URL+"/token", f.srv.Client()
	if o.Backoff == 0 {
		o.Backoff = 5 * time.Millisecond
	}
	s := New(writeFile(t, credsJSON(nil)), st, log, o)
	if !s.Enabled() {
		t.Fatal("идэвхтэй байх ёстой")
	}
	return s
}

func waitFor(t *testing.T, what string, cond func() bool) {
	t.Helper()
	deadline := time.Now().Add(5 * time.Second)
	for !cond() {
		if time.Now().After(deadline) {
			t.Fatalf("хүлээгээд болсонгүй: %s", what)
		}
		time.Sleep(5 * time.Millisecond)
	}
}

func addDevice(t *testing.T, st store.Store, user, token, platform string) {
	t.Helper()
	if err := st.UpsertPushDevice(context.Background(), store.PushDevice{Token: token, UserID: user, Platform: platform}); err != nil {
		t.Fatal(err)
	}
}

func deviceTokens(t *testing.T, st store.Store, user string) []string {
	t.Helper()
	ds, err := st.PushDevicesByUsers(context.Background(), []string{user})
	if err != nil {
		t.Fatal(err)
	}
	var out []string
	for _, d := range ds {
		out = append(out, d.Token)
	}
	slices.Sort(out)
	return out
}

func startSender(t *testing.T, s *Sender) {
	t.Helper()
	ctx, cancel := context.WithCancel(context.Background())
	s.Start(ctx)
	t.Cleanup(func() { cancel(); s.Wait() })
}

// Төхөөрөмж бүрт нэг хүсэлт, гэрээний яг тэр JSON; OAuth токен нэг л удаа авч дахин ашиглана; төхөөрөмжгүй
// хэрэглэгчид хүсэлт явахгүй; хоосон body-г орхино.
func TestSendDelivers(t *testing.T) {
	f := newFakeGoogle(t, nil)
	mem := store.NewMemory()
	const and, ios = "andr0id-token-0000000000001", "i0s-token-00000000000000002"
	addDevice(t, mem, "u1", and, "android")
	addDevice(t, mem, "u1", ios, "ios")
	s := f.sender(t, mem, nil, Options{Workers: 3})
	startSender(t, s)
	s.Enqueue([]store.Notification{
		{ID: "n1", UserID: "u1", Type: "message", Title: "💬 Бат танд бичлээ", Body: "сайн уу <b>&", Link: "/me#chat=c1", CreatedAt: time.Now()},
		{ID: "n2", UserID: "u2", Type: "enroll", Title: "Элсэлт", CreatedAt: time.Now()},
		{ID: "n3", UserID: "u1", Type: "access_request", Title: "🔑 Хүсэлт", Link: "grant:u9:c1:l1", CreatedAt: time.Now()},
	})
	waitFor(t, "4 хүсэлт", func() bool { return f.total() == 4 })
	time.Sleep(30 * time.Millisecond)
	if n := f.total(); n != 4 {
		t.Fatalf("хүсэлтийн тоо: %d", n)
	}
	if n := f.tokenCalls.Load(); n != 1 {
		t.Fatalf("OAuth токен нэг удаа (кэш): %d", n)
	}
	f.mu.Lock()
	defer f.mu.Unlock()
	for _, a := range f.auths {
		if a != "Bearer at-1" {
			t.Fatalf("Authorization: %q", a)
		}
	}
	byID := func(tok, id string) map[string]any {
		for _, b := range f.bodies[tok] {
			if b["message"].(map[string]any)["data"].(map[string]any)["id"] == id {
				return b
			}
		}
		t.Fatalf("%s → %s алга", id, tok)
		return nil
	}
	want := map[string]any{"message": map[string]any{
		"token":        and,
		"notification": map[string]any{"title": "💬 Бат танд бичлээ", "body": "сайн уу <b>&"},
		"data":         map[string]any{"id": "n1", "type": "message", "link": "/me#chat=c1"},
		"android":      map[string]any{"priority": "HIGH", "ttl": "86400s", "notification": map[string]any{"channel_id": "surgalt_default", "tag": "n1"}},
		"apns":         map[string]any{"headers": map[string]any{"apns-priority": "10", "apns-expiration": "?"}, "payload": map[string]any{"aps": map[string]any{"sound": "default"}}},
	}}
	got := byID(and, "n1")
	// apns-expiration — одоо + 24 цаг (unix секунд).
	exp, _ := got["message"].(map[string]any)["apns"].(map[string]any)["headers"].(map[string]any)["apns-expiration"].(string)
	if e, err := strconv.ParseInt(exp, 10, 64); err != nil || math.Abs(float64(e-time.Now().Add(24*time.Hour).Unix())) > 60 {
		t.Fatalf("apns-expiration: %q", exp)
	}
	want["message"].(map[string]any)["apns"].(map[string]any)["headers"].(map[string]any)["apns-expiration"] = exp
	if !reflect.DeepEqual(got, want) {
		gb, _ := json.Marshal(got)
		t.Fatalf("FCM мессеж:\n%s", gb)
	}
	n3 := byID(ios, "n3")["message"].(map[string]any)
	if _, has := n3["notification"].(map[string]any)["body"]; has {
		t.Fatal("хоосон body-г орхих ёстой")
	}
	if n3["data"].(map[string]any)["link"] != "grant:u9:c1:l1" {
		t.Fatalf("link хэвээр: %v", n3["data"])
	}
	byID(ios, "n1")
	byID(and, "n3")
}

// Зөвхөн UNREGISTERED ба токентой холбоотой 400 → токен устна; кодгүй 404 (прокси, буруу project_id), бусад 400,
// 403 → устахгүй (тохиргооны анхааруулга); логт бүтэн токен бичихгүй.
func TestDeadTokensRemoved(t *testing.T) {
	const (
		dead   = "dead-token-000000000000001"
		gone   = "gone-token-000000000000002"
		badTok = "badtok-token-0000000000003"
		badMsg = "badmsg-token-0000000000004"
		denied = "denied-token-0000000000005"
		ok     = "ok-token-00000000000000006"
		bare   = "bare-token-000000000000007"
	)
	f := newFakeGoogle(t, func(tok string, _ int) (int, string, http.Header) {
		switch tok {
		case dead:
			return 404, `{"error":{"code":404,"message":"Requested entity was not found.","status":"NOT_FOUND","details":[{"@type":"type.googleapis.com/google.firebase.fcm.v1.FcmError","errorCode":"UNREGISTERED"}]}}`, nil
		case gone: // status NOT_FOUND, гэхдээ UNREGISTERED алга
			return 404, `{"error":{"code":404,"message":"Requested entity was not found.","status":"NOT_FOUND"}}`, nil
		case bare: // прокси
			return 404, `<html><body>404 Not Found</body></html>`, nil
		case badTok:
			return 400, `{"error":{"code":400,"message":"The registration token is not a valid FCM registration token","status":"INVALID_ARGUMENT","details":[{"@type":"type.googleapis.com/google.firebase.fcm.v1.FcmError","errorCode":"INVALID_ARGUMENT"},{"@type":"type.googleapis.com/google.rpc.BadRequest","fieldViolations":[{"field":"message.token","description":"Invalid registration token"}]}]}}`, nil
		case badMsg:
			return 400, `{"error":{"code":400,"message":"Invalid value at 'message.data'","status":"INVALID_ARGUMENT","details":[{"@type":"type.googleapis.com/google.rpc.BadRequest","fieldViolations":[{"field":"message.data"}]}]}}`, nil
		case denied:
			return 403, `{"error":{"code":403,"message":"SenderId mismatch","status":"PERMISSION_DENIED","details":[{"@type":"type.googleapis.com/google.firebase.fcm.v1.FcmError","errorCode":"SENDER_ID_MISMATCH"}]}}`, nil
		}
		return 200, `{"name":"x"}`, nil
	})
	mem := store.NewMemory()
	all := []string{dead, gone, badTok, badMsg, denied, ok, bare}
	for _, tok := range all {
		addDevice(t, mem, "u1", tok, "android")
	}
	logs := &syncBuf{}
	s := f.sender(t, mem, slog.New(slog.NewTextHandler(logs, nil)), Options{})
	startSender(t, s)
	s.Enqueue([]store.Notification{{ID: "n1", UserID: "u1", Type: "message", Title: "T", Body: "нууц агуулга"}})
	want := []string{badMsg, denied, ok, gone, bare}
	slices.Sort(want)
	waitFor(t, "хүчингүй токен устах", func() bool { return slices.Equal(deviceTokens(t, mem, "u1"), want) })
	time.Sleep(30 * time.Millisecond)
	for _, tok := range all {
		if h := f.hits(tok); h != 1 {
			t.Fatalf("%s: %d оролдлого (давтахгүй)", tok[:6], h)
		}
	}
	if got := deviceTokens(t, mem, "u1"); !slices.Equal(got, want) {
		t.Fatalf("үлдсэн: %v", got)
	}
	l := logs.String()
	if !strings.Contains(l, "FCM эрх/тохиргооны алдаа") || !strings.Contains(l, "status=403") || !strings.Contains(l, "status=404") {
		t.Fatalf("403, 404-ийн тохиргооны анхааруулга алга:\n%s", l)
	}
	for _, tok := range all {
		if strings.Contains(l, tok) {
			t.Fatalf("логт бүтэн токен: %s\n%s", tok, l)
		}
	}
	if strings.Contains(l, "нууц агуулга") || strings.Contains(l, "PRIVATE KEY") {
		t.Fatalf("логт агуулга/түлхүүр:\n%s", l)
	}
}

// 429 (Retry-After) ба 5xx-д нийт 3 хүртэл оролдлого; дараа нь болино, токеныг устгахгүй.
func TestRetry(t *testing.T) {
	const busy, down = "busy-token-000000000000001", "down-token-000000000000002"
	f := newFakeGoogle(t, func(tok string, attempt int) (int, string, http.Header) {
		switch {
		case tok == busy && attempt < 3:
			return 429, `{"error":{"code":429,"status":"RESOURCE_EXHAUSTED","details":[{"errorCode":"QUOTA_EXCEEDED"}]}}`, http.Header{"Retry-After": {"0"}}
		case tok == down:
			return 503, `{"error":{"code":503,"status":"UNAVAILABLE"}}`, nil
		}
		return 200, `{"name":"x"}`, nil
	})
	mem := store.NewMemory()
	addDevice(t, mem, "u1", busy, "android")
	addDevice(t, mem, "u1", down, "ios")
	s := f.sender(t, mem, nil, Options{})
	startSender(t, s)
	s.Enqueue([]store.Notification{{ID: "n1", UserID: "u1", Type: "message", Title: "T"}})
	waitFor(t, "3 оролдлого", func() bool { return f.hits(busy) == 3 && f.hits(down) == 3 })
	time.Sleep(100 * time.Millisecond)
	if f.hits(busy) != 3 || f.hits(down) != 3 {
		t.Fatalf("оролдлого: busy %d, down %d", f.hits(busy), f.hits(down))
	}
	if got := deviceTokens(t, mem, "u1"); len(got) != 2 {
		t.Fatalf("түр алдаанд токен устахгүй: %v", got)
	}
}

// Тохиргоогүй, уншигдахгүй, буруу файл → идэвхгүй (сервер асна), бүх дуудлага юу ч хийхгүй; логт түлхүүр бичихгүй.
func TestDisabled(t *testing.T) {
	var nilS *Sender
	nilS.Enqueue([]store.Notification{{ID: "n", UserID: "u"}})
	nilS.Start(context.Background())
	nilS.Wait()
	if nilS.Enabled() || nilS.Dropped() != 0 {
		t.Fatal("nil Sender")
	}

	logs := &syncBuf{}
	log := slog.New(slog.NewTextHandler(logs, nil))
	s := New("", store.NewMemory(), log, Options{})
	if s.Enabled() {
		t.Fatal("тохиргоогүй бол идэвхгүй")
	}
	s.Start(context.Background())
	s.Enqueue([]store.Notification{{ID: "n", UserID: "u"}})
	s.Wait()
	if s.Dropped() != 0 || !strings.Contains(logs.String(), "level=INFO") || !strings.Contains(logs.String(), "FCM_CREDENTIALS_FILE тохируулаагүй") {
		t.Fatalf("Info лог:\n%s", logs.String())
	}

	const secret = "SECRETKEYMATERIAL"
	badKey := "-----BEGIN PRIVATE KEY-----\n" + secret + "\n-----END PRIVATE KEY-----\n"
	cases := map[string]string{
		"байхгүй файл":     filepath.Join(t.TempDir(), "none.json"),
		"JSON биш":         writeFile(t, `{"private_key":"`+secret+`", "project_id": `),
		"түлхүүр буруу":    writeFile(t, credsJSON(map[string]string{"private_key": badKey})),
		"project_id-гүй":   writeFile(t, credsJSON(map[string]string{"project_id": ""})),
		"project_id буруу": writeFile(t, credsJSON(map[string]string{"project_id": "../x"})),
		"http token_uri":   writeFile(t, credsJSON(map[string]string{"token_uri": "http://evil/token"})),
		"өөр хост":         writeFile(t, credsJSON(map[string]string{"token_uri": "https://evil.example/token"})),
		"дэд хост":         writeFile(t, credsJSON(map[string]string{"token_uri": "https://oauth2.googleapis.com.evil.example/token"})),
	}
	for name, path := range cases {
		logs := &syncBuf{}
		s := New(path, store.NewMemory(), slog.New(slog.NewTextHandler(logs, nil)), Options{})
		if s.Enabled() {
			t.Fatalf("%s: идэвхгүй байх ёстой", name)
		}
		s.Enqueue([]store.Notification{{ID: "n", UserID: "u"}})
		l := logs.String()
		if !strings.Contains(l, "level=WARN") || !strings.Contains(l, "идэвхгүй") {
			t.Fatalf("%s: Warn лог:\n%s", name, l)
		}
		if strings.Contains(l, secret) || strings.Contains(l, "PRIVATE KEY") {
			t.Fatalf("%s: логт түлхүүр:\n%s", name, l)
		}
	}

	// Зөв файл: анхдагч хаяг нь project_id-аас.
	ok := New(writeFile(t, credsJSON(nil)), store.NewMemory(), nil, Options{})
	if !ok.Enabled() || ok.endpoint != "https://fcm.googleapis.com/v1/projects/"+testProject+"/messages:send" {
		t.Fatalf("анхдагч хаяг: %v %q", ok.Enabled(), ok.endpoint)
	}
}

// Дараалал дүүрвэл хүлээлгэхгүй хаяж тоолно; анхааруулга минутад нэг.
func TestQueueFull(t *testing.T) {
	f := newFakeGoogle(t, nil)
	logs := &syncBuf{}
	s := f.sender(t, store.NewMemory(), slog.New(slog.NewTextHandler(logs, nil)), Options{QueueSize: 2}) // эхлүүлээгүй
	done := make(chan struct{})
	go func() {
		for i := range 5 {
			s.Enqueue([]store.Notification{{ID: fmt.Sprint(i), UserID: "u"}})
		}
		s.Enqueue([]store.Notification{{ID: "a", UserID: "u"}, {ID: "b", UserID: "u"}})
		close(done)
	}()
	select {
	case <-done:
	case <-time.After(2 * time.Second):
		t.Fatal("Enqueue хүлээлгэх ёсгүй")
	}
	if d := s.Dropped(); d != 5 {
		t.Fatalf("хаягдсан: %d", d)
	}
	if n := strings.Count(logs.String(), "push дараалал дүүрсэн"); n != 1 {
		t.Fatalf("анхааруулга минутад нэг: %d\n%s", n, logs.String())
	}
}

// ctx цуцлагдахад ажилчид зогсоно.
func TestStop(t *testing.T) {
	f := newFakeGoogle(t, nil)
	s := f.sender(t, store.NewMemory(), nil, Options{})
	ctx, cancel := context.WithCancel(context.Background())
	s.Start(ctx)
	s.Start(ctx) // давтан — нэмэлт ажилчингүй
	cancel()
	done := make(chan struct{})
	go func() { s.Wait(); close(done) }()
	select {
	case <-done:
	case <-time.After(2 * time.Second):
		t.Fatal("зогссонгүй")
	}
}

func TestParseRetryAfter(t *testing.T) {
	now := time.Date(2026, 12, 1, 10, 0, 0, 0, time.UTC)
	cases := map[string]time.Duration{
		"": -1, "abc": -1, "-1": -1, "0": 0, "5": 5 * time.Second, " 7 ": 7 * time.Second, "999999999": time.Hour,
		now.Add(10 * time.Second).Format(http.TimeFormat): 10 * time.Second,
		now.Add(-time.Hour).Format(http.TimeFormat):       0,
	}
	for in, want := range cases {
		if got := parseRetryAfter(in, now); got != want {
			t.Errorf("%q: %v, хүлээсэн %v", in, got, want)
		}
	}
}

func TestBadTokenDetection(t *testing.T) {
	cases := map[string]bool{
		`{"error":{"code":400,"message":"The registration token is not a valid FCM registration token","status":"INVALID_ARGUMENT"}}`: true,
		`{"error":{"status":"INVALID_ARGUMENT","details":[{"fieldViolations":[{"field":"message.token"}]}]}}`:                         true,
		`{"error":{"status":"INVALID_ARGUMENT","message":"Invalid value at 'message.android.ttl'"}}`:                                  false,
		`{"error":{"status":"FAILED_PRECONDITION","message":"registration token"}}`:                                                   false,
		`not json`: false,
	}
	for body, want := range cases {
		var fe fcmError
		_ = json.Unmarshal([]byte(body), &fe)
		if got := fe.badToken(); got != want {
			t.Errorf("%s: %v", body, got)
		}
	}
}

func TestClip(t *testing.T) {
	long := strings.Repeat("ө", maxTitleRunes+50)
	r := buildRequest("tok", &store.Notification{ID: "n", Title: long, Body: "богино"}, time.Now())
	if got := []rune(r.Message.Notification.Title); len(got) != maxTitleRunes || got[len(got)-1] != '…' {
		t.Fatalf("гарчиг: %d", len(got))
	}
	if r.Message.Notification.Body != "богино" {
		t.Fatal("богино body хэвээр")
	}
}

// 15 минутаас хуучирсан мэдэгдлийг утсанд илгээхгүй (тоолно); шинэ нь явна.
func TestStaleDropped(t *testing.T) {
	f := newFakeGoogle(t, nil)
	mem := store.NewMemory()
	const tok = "stale-token-0000000000001"
	addDevice(t, mem, "u1", tok, "android")
	addDevice(t, mem, "u2", "stale-token-0000000000002", "android")
	s := f.sender(t, mem, nil, Options{})
	startSender(t, s)
	s.Enqueue([]store.Notification{
		{ID: "old", UserID: "u1", Type: "message", Title: "хуучин", CreatedAt: time.Now().Add(-16 * time.Minute)},
		{ID: "old2", UserID: "u2", Type: "message", Title: "хуучин", CreatedAt: time.Now().Add(-time.Hour)},
		{ID: "new", UserID: "u1", Type: "message", Title: "шинэ", CreatedAt: time.Now().Add(-14 * time.Minute)},
	})
	waitFor(t, "шинэ мэдэгдэл", func() bool { return f.total() == 1 })
	time.Sleep(30 * time.Millisecond)
	total := f.total()
	f.mu.Lock()
	defer f.mu.Unlock()
	if len(f.bodies[tok]) != 1 || f.bodies[tok][0]["message"].(map[string]any)["data"].(map[string]any)["id"] != "new" || total != 1 {
		t.Fatalf("зөвхөн шинэ нь: %v", f.bodies)
	}
	if s.Stale() != 2 {
		t.Fatalf("хуучирсан: %d", s.Stale())
	}
	now := time.Now()
	if tooOld(&store.Notification{}, now) || !tooOld(&store.Notification{CreatedAt: now.Add(-maxAge - time.Second)}, now) {
		t.Fatal("tooOld")
	}
}

// Засварын горим (Options.Paused): сан руу хандахгүй — төхөөрөмж уншихгүй, хүчингүй токен устгахгүй.
func TestPausedNoStoreWrites(t *testing.T) {
	const dead = "dead-token-000000000000099"
	f := newFakeGoogle(t, func(string, int) (int, string, http.Header) {
		return 404, `{"error":{"code":404,"status":"NOT_FOUND","details":[{"@type":"type.googleapis.com/google.firebase.fcm.v1.FcmError","errorCode":"UNREGISTERED"}]}}`, nil
	})
	mem := store.NewMemory()
	addDevice(t, mem, "u1", dead, "android")
	var paused atomic.Bool
	paused.Store(true)
	s := f.sender(t, mem, nil, Options{Paused: paused.Load})
	startSender(t, s)
	s.Enqueue([]store.Notification{{ID: "n1", UserID: "u1", Type: "message", Title: "T", CreatedAt: time.Now()}})
	waitFor(t, "хаягдсан тоологдох", func() bool { return s.Stale() == 1 })
	if f.total() != 0 || len(deviceTokens(t, mem, "u1")) != 1 {
		t.Fatalf("засварын горимд илгээх/устгах ёсгүй: hits=%d tokens=%v", f.total(), deviceTokens(t, mem, "u1"))
	}
	// Илгээлтийн дунд горим эхэлсэн ч хүчингүй токен устгахгүй.
	s.dropToken(context.Background(), dead, result{status: 404, code: "UNREGISTERED"})
	if len(deviceTokens(t, mem, "u1")) != 1 {
		t.Fatal("засварын горимд токен устгах ёсгүй")
	}
	paused.Store(false)
	s.Enqueue([]store.Notification{{ID: "n2", UserID: "u1", Type: "message", Title: "T", CreatedAt: time.Now()}})
	waitFor(t, "горимоос гарсны дараа устах", func() bool { return len(deviceTokens(t, mem, "u1")) == 0 })
}
