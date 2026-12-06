package httpapi

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"image"
	"image/color"
	"image/draw"
	"image/jpeg"
	"image/png"
	"io"
	"log/slog"
	"math"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"surgalt/internal/auth"
	"surgalt/internal/chat"
	"surgalt/internal/files"
	"surgalt/internal/store"
)

// newTestStore: анхдагчаар санах ойн store. SURGALT_TEST_CLICKHOUSE_DSN өгвөл тест бүр өөрийн
// ClickHouse сан дээр ажиллаж, дуусахад устгана — бүх API-г жинхэнэ сан дээр шалгана.
func newTestStore(t *testing.T) store.Store {
	t.Helper()
	dsn := os.Getenv("SURGALT_TEST_CLICKHOUSE_DSN")
	if dsn == "" {
		testStore = store.NewMemory()
		return testStore
	}
	u, err := url.Parse(dsn)
	if err != nil {
		t.Fatal(err)
	}
	var rb [6]byte
	_, _ = rand.Read(rb[:])
	db := "t_" + hex.EncodeToString(rb[:])
	u.Path = "/" + db
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	var locker store.Locker
	var keeper *store.KeeperLocker
	if ka := os.Getenv("SURGALT_TEST_KEEPER"); ka != "" { // олон хуулбарын түгжээг ч жинхэнэ Keeper дээр шалгана
		keeper, err = store.NewKeeperLocker(ctx, strings.Split(ka, ","), "/"+db)
		if err != nil {
			t.Fatalf("keeper: %v", err)
		}
		locker = keeper
	}
	ch, err := store.NewClickHouse(ctx, store.ClickHouseOptions{DSN: u.String(), Locker: locker})
	if err != nil {
		t.Fatalf("clickhouse: %v", err)
	}
	t.Cleanup(func() {
		cctx, c2 := context.WithTimeout(context.Background(), 30*time.Second)
		defer c2()
		_ = ch.DropDatabase(cctx, db)
		ch.Close()
		if keeper != nil {
			keeper.Close()
		}
	})
	return ch
}

func newTestServer(t *testing.T) (*httptest.Server, store.Store) { return newTestServerWith(t, nil) }

// newTestServerWith — тохиргоог (жишээ нь ADMIN_EMAILS) өөрчилж туршина.
func newTestServerWith(t *testing.T, mod func(*Config)) (*httptest.Server, store.Store) {
	st := newTestStore(t)
	fs, err := files.New(t.TempDir(), []byte("k"), 10<<20)
	if err != nil {
		t.Fatal(err)
	}
	cfg := Config{TrustProxy: true, DevPayments: true, WebhookSecret: "wh", StorageFreeMB: 10, StoragePlans: []StoragePlan{{MB: 300, Price: 5000}}}
	if mod != nil {
		mod(&cfg)
	}
	s := New(cfg, st, auth.NewSigner("test", time.Hour), chat.NewHub(), fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
	return httptest.NewServer(s.Handler()), st
}

func call(t *testing.T, srv *httptest.Server, method, path, token, body string) (int, map[string]any) {
	req, _ := http.NewRequest(method, srv.URL+path, strings.NewReader(body))
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var out map[string]any
	_ = json.NewDecoder(res.Body).Decode(&out)
	return res.StatusCode, out
}

// callList: мэдэгдлүүд ({"items": [...]}) шиг жагсаалт буцаадаг API.
func callList(t *testing.T, srv *httptest.Server, method, path, token string) (int, []any) {
	code, out := call(t, srv, method, path, token, "")
	items, _ := out["items"].([]any)
	return code, items
}

func TestPurchaseFlow(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	_, tr := call(t, srv, "POST", "/api/auth/register", "", `{"username":"teach","email":"t@x.mn","password":"password1","role":"teacher","accept_terms":true}`)
	tt := tr["token"].(string)
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Курс","price":1000,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Төлбөртэй"}`)
	lid := l["id"].(string)

	st, _ := register(t, srv, "stud", "student")
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, st, ""); code != http.StatusPaymentRequired {
		t.Fatalf("402 хүлээсэн, %d", code)
	}
	_, e := call(t, srv, "POST", "/api/courses/"+cid+"/enroll", st, "")
	oid := e["order"].(map[string]any)["id"].(string)
	if code, _ := call(t, srv, "POST", "/api/orders/"+oid+"/dev-pay", st, ""); code != 200 {
		t.Fatal("төлбөр")
	}
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, st, ""); code != 200 {
		t.Fatalf("төлсний дараа 200 хүлээсэн, %d", code)
	}
	if code, _ := call(t, srv, "GET", "/t/teach", "", ""); code != 200 {
		t.Fatal("профайл хуудас")
	}
	if code, _ := call(t, srv, "GET", "/t/stud", "", ""); code != 404 {
		t.Fatal("суралцагчид нээлттэй профайл байх ёсгүй")
	}
}

func TestSingleLessonPurchase(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	_, tr := call(t, srv, "POST", "/api/auth/register", "", `{"username":"teach","email":"t@x.mn","password":"password1","role":"teacher","accept_terms":true}`)
	tt := tr["token"].(string)
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Хичээлээр","price":0,"published":true}`)
	cid := c["id"].(string)
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","is_free":false,"price":0}`); code != 400 {
		t.Fatal("багц үнэгүй үед үнэгүй-төлбөртэй хичээл хүлээн авагдлаа")
	}
	_, a := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"A","price":5000}`)
	_, b := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"B","price":7000}`)
	la, lb := a["id"].(string), b["id"].(string)

	_, sr := call(t, srv, "POST", "/api/auth/register", "", `{"username":"stud","email":"s@x.mn","password":"password1","accept_terms":true}`)
	st := sr["token"].(string)
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", st, "") // үнэгүй "элсэлт" төлбөртэйг нээхгүй
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+la, st, ""); code != 402 {
		t.Fatalf("402 хүлээсэн, %d", code)
	}
	_, o := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+la+"/buy", st, "")
	order := o["order"].(map[string]any)
	if order["amount"].(float64) != 5000 {
		t.Fatal("дүн буруу")
	}
	call(t, srv, "POST", "/api/orders/"+order["id"].(string)+"/dev-pay", st, "")
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+la, st, ""); code != 200 {
		t.Fatal("худалдаж авсан хичээл нээгдээгүй")
	}
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lb, st, ""); code != 402 {
		t.Fatal("бусад хичээл нээгдэх ёсгүй")
	}
}

func register(t *testing.T, srv *httptest.Server, username, role string) (token, id string) {
	t.Helper()
	code, r := call(t, srv, "POST", "/api/auth/register", "",
		`{"username":"`+username+`","email":"`+username+`@x.mn","password":"password1","role":"`+role+`","accept_terms":true}`)
	if code != http.StatusCreated {
		t.Fatalf("бүртгэл %s: %d %v", username, code, r)
	}
	u := r["user"].(map[string]any)
	id, token = u["id"].(string), r["token"].(string)
	if tk := asRole(t, id, u["username"].(string), role); tk != "" {
		token = tk
	}
	return token, id
}

// Нүүр хуудасны самбар: элссэн сургалт, дангаар авсан хичээл, төлөгдөөгүй захиалга,
// шууд хичээл, багш, чат — бүгд нэг хүсэлтээр, зөвхөн өөрийнх нь.
func TestHome(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	tt, tid := register(t, srv, "teach", "teacher")
	_, free := call(t, srv, "POST", "/api/courses", tt, `{"title":"Үнэгүй","price":0,"published":true}`)
	_, bundle := call(t, srv, "POST", "/api/courses", tt, `{"title":"Багц","price":9000,"published":true}`)
	_, single := call(t, srv, "POST", "/api/courses", tt, `{"title":"Хичээлээр","price":0,"published":true}`)
	fid, bid, sid := free["id"].(string), bundle["id"].(string), single["id"].(string)
	call(t, srv, "POST", "/api/courses/"+fid+"/lessons", tt, `{"title":"F1","is_free":true}`)
	_, sl := call(t, srv, "POST", "/api/courses/"+sid+"/lessons", tt, `{"title":"S1","price":3000}`)

	ctx := t.Context()
	soon := time.Now().Add(time.Hour)
	for _, m := range []store.Meeting{
		{TeacherID: tid, CourseID: fid, Title: "Нээлттэй", StartsAt: soon, DurationMin: 30, MeetURL: "https://meet.google.com/free"},
		{TeacherID: tid, CourseID: bid, Title: "Багцын", StartsAt: soon, DurationMin: 30, MeetURL: "https://meet.google.com/paid"},
		{TeacherID: tid, Title: "Уулзалт: Нууц хүн", StartsAt: soon, DurationMin: 30, MeetURL: "https://meet.google.com/private"},
	} {
		if err := st.CreateMeeting(ctx, &m); err != nil {
			t.Fatal(err)
		}
	}

	st1, uid := register(t, srv, "stud", "student")
	st2, _ := register(t, srv, "other", "student")

	if code, _ := call(t, srv, "GET", "/api/me/home", "", ""); code != http.StatusUnauthorized {
		t.Fatalf("нэвтрээгүй үед 401 хүлээсэн, %d", code)
	}
	call(t, srv, "POST", "/api/courses/"+fid+"/enroll", st1, "")
	call(t, srv, "POST", "/api/courses/"+bid+"/enroll", st1, "") // төлөгдөөгүй захиалга үлдэнэ
	_, o := call(t, srv, "POST", "/api/courses/"+sid+"/lessons/"+sl["id"].(string)+"/buy", st1, "")
	call(t, srv, "POST", "/api/orders/"+o["order"].(map[string]any)["id"].(string)+"/dev-pay", st1, "")
	_, ch := call(t, srv, "POST", "/api/teachers/teach/chat", st1, "")
	call(t, srv, "POST", "/api/chat/"+ch["conversation"].(map[string]any)["id"].(string)+"/messages", st1, `{"body":"Сайн уу"}`)

	code, h := call(t, srv, "GET", "/api/me/home", st1, "")
	if code != 200 {
		t.Fatalf("home: %d %v", code, h)
	}
	list := func(k string) []any { return h[k].([]any) }
	if h["user"].(map[string]any)["id"] != uid {
		t.Fatal("өөр хэрэглэгчийн мэдээлэл")
	}
	access := map[string]string{}
	for _, c := range list("courses") {
		m := c.(map[string]any)
		access[m["course"].(map[string]any)["id"].(string)] = m["access"].(string)
		if m["teacher"].(map[string]any)["username"] != "teach" {
			t.Fatal("сургалтын багш дутуу")
		}
	}
	if len(access) != 2 || access[fid] != "enrolled" || access[sid] != "lessons" {
		t.Fatalf("сургалтууд буруу: %v", access)
	}
	if n := len(list("lessons")); n != 1 {
		t.Fatalf("1 авсан хичээл хүлээсэн, %d", n)
	}
	if p := list("pending"); len(p) != 1 || p[0].(map[string]any)["course_id"] != bid {
		t.Fatalf("төлөгдөөгүй захиалга буруу: %v", p)
	}
	// Зөвхөн өөрийн сургалтуудын шууд хичээл; багцыг төлөөгүй тул тэр нь огт орохгүй.
	ms := list("meetings")
	if len(ms) != 1 || ms[0].(map[string]any)["meet_url"] != "https://meet.google.com/free" {
		t.Fatalf("шууд хичээл буруу: %v", ms)
	}
	if len(list("teachers")) != 1 || len(list("chats")) != 1 {
		t.Fatalf("багш/чат буруу: %v %v", h["teachers"], h["chats"])
	}
	if _, ok := h["teacher"]; ok {
		t.Fatal("суралцагчид багшийн самбар байх ёсгүй")
	}

	// Өөр суралцагч юу ч харахгүй.
	_, h2 := call(t, srv, "GET", "/api/me/home", st2, "")
	for _, k := range []string{"courses", "lessons", "pending", "meetings", "teachers", "chats"} {
		if n := len(h2[k].([]any)); n != 0 {
			t.Fatalf("бусдын %s харагдлаа (%d)", k, n)
		}
	}

	// Багш: самбар + бүрдлийн оноо.
	_, ht := call(t, srv, "GET", "/api/me/home", tt, "")
	tp, ok := ht["teacher"].(map[string]any)
	if !ok || tp["courses"].(float64) != 3 || tp["students"].(float64) != 1 {
		t.Fatalf("багшийн самбар буруу: %v", ht["teacher"])
	}

	// Нээлттэй профайл: Meet холбоос болон ганцаарчилсан уулзалт хэзээ ч гарахгүй.
	req, _ := http.NewRequest("GET", srv.URL+"/api/teachers/teach", nil)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	raw, _ := io.ReadAll(res.Body)
	res.Body.Close()
	body := string(raw)
	if strings.Contains(body, "meet.google.com") || strings.Contains(body, "Нууц хүн") {
		t.Fatal("нээлттэй профайлд Meet холбоос эсвэл хувийн уулзалт задарлаа")
	}
	if !strings.Contains(body, "Багцын") {
		t.Fatal("нийтлэгдсэн сургалтын шууд хичээл профайлд алга")
	}
	page, _ := http.Get(srv.URL + "/t/teach")
	raw, _ = io.ReadAll(page.Body)
	page.Body.Close()
	if strings.Contains(string(raw), "meet.google.com") {
		t.Fatal("профайл хуудсанд Meet холбоос задарлаа")
	}
}

func TestSmartProfile(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	st, _ := register(t, srv, "stud", "student")

	if code, _ := call(t, srv, "GET", "/api/me/profile/insights", st, ""); code != http.StatusForbidden {
		t.Fatalf("суралцагчид 403 хүлээсэн, %d", code)
	}
	_, before := call(t, srv, "GET", "/api/me/profile/insights", tt, "")
	if before["score"].(float64) != 0 {
		t.Fatalf("хоосон профайл 0 оноотой байх ёстой: %v", before["score"])
	}

	bad := []string{
		`{"display_name":"A","links":{"facebook":"https://evil.example/facebook.com"}}`,
		`{"display_name":"A","links":{"website":"javascript:alert(1)"}}`,
		`{"display_name":"A","links":{"tiktok":"https://tiktok.com/x"}}`,
		`{"display_name":"A","subjects":["1","2","3","4","5","6","7","8","9"]}`,
		`{"display_name":"A","subjects":["` + strings.Repeat("я", 31) + `"]}`,
		`{"display_name":"A","location":"` + strings.Repeat("я", 61) + `"}`,
		`{"display_name":"A","cover_url":"/files/000000000000000000000000/public/x.webp"}`, // бусдын файл
		`{"display_name":"A","cover_url":"javascript:alert(1)"}`,
	}
	for _, b := range bad {
		if code, r := call(t, srv, "PUT", "/api/me/profile", tt, b); code != http.StatusBadRequest {
			t.Fatalf("400 хүлээсэн (%s): %d %v", b, code, r)
		}
	}

	bio := strings.Repeat("Туршлагатай багш. ", 10)
	code, u := call(t, srv, "PUT", "/api/me/profile", tt, `{"display_name":"Багш Бат","headline":"Математик","bio":"`+bio+`",
		"cover_url":"https://example.mn/cover.webp","subjects":[" Математик ","математик","","Геометр"],"location":"  Улаанбаатар  ",
		"links":{"facebook":"m.facebook.com/bat","website":"","youtube":"https://youtu.be/abc"}}`)
	if code != 200 {
		t.Fatalf("профайл хадгалах: %d %v", code, u)
	}
	if s := u["subjects"].([]any); len(s) != 2 || s[0] != "Математик" || s[1] != "Геометр" {
		t.Fatalf("чиглэл цэгцлэгдээгүй: %v", s)
	}
	links := u["links"].(map[string]any)
	if len(links) != 2 || links["facebook"] != "https://m.facebook.com/bat" || u["location"] != "Улаанбаатар" {
		t.Fatalf("холбоос/байршил буруу: %v %v", links, u["location"])
	}

	_, after := call(t, srv, "GET", "/api/me/profile/insights", tt, "")
	if after["score"].(float64) <= before["score"].(float64) {
		t.Fatal("оноо өсөөгүй")
	}
	tips := after["tips"].([]any)
	if tips[0].(map[string]any)["done"].(bool) || !tips[len(tips)-1].(map[string]any)["done"].(bool) {
		t.Fatal("дуусаагүй зөвлөмж эхэнд байх ёстой")
	}

	// Нээлттэй профайлд шинэ талбарууд шууд (кэш цэвэрлэгдэж) гарна.
	_, p := call(t, srv, "GET", "/api/teachers/teach", "", "")
	pt := p["teacher"].(map[string]any)
	if pt["cover_url"] != "https://example.mn/cover.webp" {
		t.Fatalf("нүүр зураг нээлттэй профайлд алга: %v", pt["cover_url"])
	}
	if len(pt["subjects"].([]any)) != 2 || len(pt["links"].([]any)) != 2 || pt["links"].([]any)[0].(map[string]any)["key"] != "facebook" {
		t.Fatalf("нээлттэй профайл буруу: %v", pt)
	}
	// Суралцагч нэрээ сольж чадна, бусад талбар хэвээр.
	if code, _ := call(t, srv, "PUT", "/api/me/profile", st, `{"display_name":"Шинэ нэр"}`); code != 200 {
		t.Fatalf("суралцагчийн профайл: %d", code)
	}
}

// Бүртгэл зөвхөн имэйл, нууц үгээр: хэрэглэгчийн нэр имэйлээс үүсэж, давхардвал дагавар авна.
func TestRegisterWithoutUsername(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	code, a := call(t, srv, "POST", "/api/auth/register", "", `{"email":"Bat.Erdene@x.mn","password":"password1","role":"teacher","accept_terms":true}`)
	if code != http.StatusCreated {
		t.Fatalf("бүртгэл: %d %v", code, a)
	}
	ua := a["user"].(map[string]any)
	if ua["username"] != "bat_erdene" || ua["display_name"] != "bat_erdene" {
		t.Fatalf("нэр имэйлээс үүсээгүй: %v", ua)
	}
	if code, _ := call(t, srv, "GET", "/t/bat_erdene", "", ""); code != 200 {
		t.Fatal("автомат нэртэй багшийн профайл нээгдсэнгүй")
	}
	// Өөр домэйн, ижил нэр -> дагавартай өөр хэрэглэгчийн нэр.
	code, b := call(t, srv, "POST", "/api/auth/register", "", `{"email":"bat.erdene@y.mn","password":"password1","accept_terms":true}`)
	ub, _ := b["user"].(map[string]any)
	if code != http.StatusCreated || ub["username"] == "bat_erdene" || !strings.HasPrefix(ub["username"].(string), "bat_erdene_") {
		t.Fatalf("давхардсан нэр шийдэгдээгүй: %d %v", code, b)
	}
	// Ижил имэйл -> ойлгомжтой 409.
	if code, r := call(t, srv, "POST", "/api/auth/register", "", `{"email":"bat.erdene@x.mn","password":"password1","accept_terms":true}`); code != http.StatusConflict || !strings.Contains(r["error"].(string), "имэйл") {
		t.Fatalf("давхар имэйл: %d %v", code, r)
	}
	// Богино/кирилл нэртэй имэйл ч бүртгэгдэнэ.
	if code, r := call(t, srv, "POST", "/api/auth/register", "", `{"email":"a@x.mn","password":"password1","accept_terms":true}`); code != http.StatusCreated {
		t.Fatalf("богино имэйл: %d %v", code, r)
	}
}

// Профайлын холбоос автоматаар үүсээд, багш дараа нь өөрөө солино.
func TestChangeUsername(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	_, a := call(t, srv, "POST", "/api/auth/register", "", `{"email":"bagsh@x.mn","password":"password1","role":"teacher","accept_terms":true}`)
	tok := a["token"].(string)
	register(t, srv, "taken", "student")
	_, c := call(t, srv, "POST", "/api/courses", tok, `{"title":"Курс","price":0,"published":true}`)
	cid := c["id"].(string)
	if code, _ := call(t, srv, "GET", "/t/bagsh", "", ""); code != 200 { // кэшийг дулаацуулна
		t.Fatal("автомат холбоос ажиллахгүй байна")
	}
	call(t, srv, "GET", "/c/"+cid, "", "")

	for body, want := range map[string]int{
		`{"username":"ab"}`:            http.StatusBadRequest,
		`{"username":"Буруу нэр"}`:     http.StatusBadRequest,
		`{"username":"../admin"}`:      http.StatusBadRequest,
		`{"username":"taken"}`:         http.StatusConflict,
		`{"username":"  Math_Bagsh "}`: http.StatusOK, // тайрч, жижиг үсэг болгоно
	} {
		if code, r := call(t, srv, "PUT", "/api/me/username", tok, body); code != want {
			t.Fatalf("%s: %d хүлээсэн, %d %v", body, want, code, r)
		}
	}
	if code, _ := call(t, srv, "PUT", "/api/me/username", "", `{"username":"x_y_z"}`); code != http.StatusUnauthorized {
		t.Fatal("нэвтрээгүй хүн холбоос сольж болохгүй")
	}
	if code, _ := call(t, srv, "GET", "/t/math_bagsh", "", ""); code != 200 {
		t.Fatal("шинэ холбоос нээгдсэнгүй")
	}
	if code, _ := call(t, srv, "GET", "/t/bagsh", "", ""); code != 404 {
		t.Fatal("хуучин холбоос кэшээс үйлчилсээр байна")
	}
	res, err := http.Get(srv.URL + "/c/" + cid)
	if err != nil {
		t.Fatal(err)
	}
	raw, _ := io.ReadAll(res.Body)
	res.Body.Close()
	if !strings.Contains(string(raw), "/t/math_bagsh") || strings.Contains(string(raw), `"/t/bagsh"`) {
		t.Fatal("сургалтын хуудас багшийн хуучин холбоосыг заасаар байна")
	}
	// Шинэ токен шинэ нэртэй; хуучин нэр чөлөөлөгдөж, өөр хүн авч болно.
	_, r := call(t, srv, "PUT", "/api/me/username", tok, `{"username":"math_bagsh"}`)
	if r["user"].(map[string]any)["username"] != "math_bagsh" || r["token"] == "" {
		t.Fatalf("хариу буруу: %v", r)
	}
	st, _ := register(t, srv, "someone", "student")
	if code, _ := call(t, srv, "PUT", "/api/me/username", st, `{"username":"bagsh"}`); code != 200 {
		t.Fatal("чөлөөлөгдсөн нэрийг авч чадсангүй")
	}
}

func TestPasswordLength(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	if code, _ := call(t, srv, "POST", "/api/auth/register", "", `{"email":"a1@x.mn","password":"12345","accept_terms":true}`); code != http.StatusBadRequest {
		t.Fatalf("5 тэмдэгттэй нууц үг татгалзагдах ёстой, %d", code)
	}
	if code, r := call(t, srv, "POST", "/api/auth/register", "", `{"email":"a2@x.mn","password":"123456","accept_terms":true}`); code != http.StatusCreated {
		t.Fatalf("6 тэмдэгттэй нууц үг зөвшөөрөгдөх ёстой, %d %v", code, r)
	}
	if code, _ := call(t, srv, "POST", "/api/auth/login", "", `{"email":"a2@x.mn","password":"123456"}`); code != 200 {
		t.Fatalf("6 тэмдэгттэй нууц үгээр нэвтэрч чадсангүй, %d", code)
	}
}

// Бүлэг чат: багш нээнэ, элссэн суралцагч орно, бусад хүн орохгүй, нэрс харагдана.
func TestGroupChat(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Бүлэгтэй курс","price":0,"published":true}`)
	cid := c["id"].(string)
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"L1","is_free":true}`)
	s1, _ := register(t, srv, "stud1", "student")
	s2, _ := register(t, srv, "stud2", "student")
	call(t, srv, "PUT", "/api/me/profile", s1, `{"display_name":"Болд Бат"}`)
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")

	// Элссэн суралцагч түрүүлж орсон ч бүлэг үүснэ; элсээгүй хүнд үүсгэхгүй.
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/chat", s2, ""); code != http.StatusForbidden {
		t.Fatalf("элсээгүй суралцагчид 403 хүлээсэн, %d", code)
	}
	code, g := call(t, srv, "POST", "/api/courses/"+cid+"/chat", s1, "")
	if code != 200 || g["me"] != "visitor" || len(g["messages"].([]any)) != 1 {
		t.Fatalf("суралцагч бүлэг нээж чадсангүй: %d %v", code, g)
	}
	code, g = call(t, srv, "POST", "/api/courses/"+cid+"/chat", tt, "")
	if code != 200 || g["me"] != "teacher" {
		t.Fatalf("багш бүлэг нээж чадсангүй: %d %v", code, g)
	}
	conv := g["conversation"].(map[string]any)
	gid := conv["id"].(string)
	if conv["kind"] != "group" || conv["course_id"] != cid || len(g["messages"].([]any)) != 1 {
		t.Fatalf("бүлгийн мэдээлэл буруу: %v", g)
	}
	// Дахин дуудахад ижил бүлэг, давхар мэндчилгээ үүсэхгүй.
	_, g2 := call(t, srv, "POST", "/api/courses/"+cid+"/chat", tt, "")
	if g2["conversation"].(map[string]any)["id"] != gid || len(g2["messages"].([]any)) != 1 {
		t.Fatal("бүлэг давхардлаа")
	}
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/chat", s2, ""); code != http.StatusForbidden {
		t.Fatalf("элсээгүй суралцагчид 403 хүлээсэн, %d", code)
	}
	if code, _ := call(t, srv, "GET", "/api/chat/"+gid+"/messages", s2, ""); code != http.StatusNotFound {
		t.Fatalf("элсээгүй хүн мессеж уншиж болохгүй, %d", code)
	}
	code, m := call(t, srv, "POST", "/api/chat/"+gid+"/messages", s1, `{"body":"Сайн байцгаана уу!"}`)
	if code != http.StatusCreated || m["sender"] != "visitor" || m["sender_name"] != "Болд Бат" || m["sender_id"] == "" {
		t.Fatalf("суралцагчийн мессеж: %d %v", code, m)
	}
	code, j := call(t, srv, "POST", "/api/courses/"+cid+"/chat", s1, "")
	if code != 200 || len(j["messages"].([]any)) != 2 || j["me"] != "visitor" {
		t.Fatalf("суралцагч бүлэгт орж чадсангүй: %d %v", code, j)
	}
	// Нүүр хуудасны чат жагсаалтад бүлэг гарна.
	_, h := call(t, srv, "GET", "/api/me/home", s1, "")
	chats := h["chats"].([]any)
	if len(chats) != 1 || chats[0].(map[string]any)["kind"] != "group" || chats[0].(map[string]any)["title"] != "Бүлэгтэй курс" {
		t.Fatalf("нүүр хуудасны бүлэг чат буруу: %v", chats)
	}
	// Багшийн жагсаалтад бүлэг харагдана.
	_, list := call(t, srv, "GET", "/api/me/conversations", tt, "")
	_ = list
	res, _ := http.NewRequest("GET", srv.URL+"/api/me/conversations", nil)
	res.Header.Set("Authorization", "Bearer "+tt)
	resp, err := http.DefaultClient.Do(res)
	if err != nil {
		t.Fatal(err)
	}
	var convs []map[string]any
	_ = json.NewDecoder(resp.Body).Decode(&convs)
	resp.Body.Close()
	if len(convs) != 1 || convs[0]["kind"] != "group" {
		t.Fatalf("багшийн жагсаалт: %v", convs)
	}
}

// Багш суралцагчдаа харж, шууд чат эхлүүлнэ; гаднын хүнтэй эхлүүлж болохгүй.
func TestStudentsAndDirectChat(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Курс А","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Төлбөртэй хичээл","price":2000}`)
	s1, uid1 := register(t, srv, "stud1", "student")
	s2, uid2 := register(t, srv, "stud2", "student")
	_, uid3 := register(t, srv, "stranger", "student")
	call(t, srv, "PUT", "/api/me/profile", s1, `{"display_name":"Болд"}`)
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	_, o := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+l["id"].(string)+"/buy", s2, "")
	call(t, srv, "POST", "/api/orders/"+o["order"].(map[string]any)["id"].(string)+"/dev-pay", s2, "")

	req, _ := http.NewRequest("GET", srv.URL+"/api/me/students", nil)
	req.Header.Set("Authorization", "Bearer "+tt)
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	var rows []map[string]any
	_ = json.NewDecoder(resp.Body).Decode(&rows)
	resp.Body.Close()
	if len(rows) != 2 {
		t.Fatalf("2 суралцагч хүлээсэн: %v", rows)
	}
	byID := map[string]map[string]any{}
	for _, r := range rows {
		byID[r["user"].(map[string]any)["id"].(string)] = r
	}
	if byID[uid1]["user"].(map[string]any)["display_name"] != "Болд" || !byID[uid1]["courses"].([]any)[0].(map[string]any)["enrolled"].(bool) {
		t.Fatalf("элссэн суралцагч буруу: %v", byID[uid1])
	}
	c2 := byID[uid2]["courses"].([]any)[0].(map[string]any)
	if c2["enrolled"].(bool) || len(c2["lessons"].([]any)) != 1 || c2["lessons"].([]any)[0] != "Төлбөртэй хичээл" {
		t.Fatalf("хичээл авсан суралцагч буруу: %v", c2)
	}
	if _, has := byID[uid1]["user"].(map[string]any)["email"]; has {
		t.Fatal("суралцагчийн имэйл задрах ёсгүй")
	}
	if code, _ := call(t, srv, "GET", "/api/me/students", s1, ""); code != http.StatusForbidden {
		t.Fatal("суралцагч жагсаалт харж болохгүй")
	}
	if code, _ := call(t, srv, "POST", "/api/me/students/"+uid3+"/chat", tt, ""); code != http.StatusForbidden {
		t.Fatal("гаднын хүнтэй чат эхлүүлж болохгүй")
	}
	code, d := call(t, srv, "POST", "/api/me/students/"+uid1+"/chat", tt, "")
	if code != 200 || d["me"] != "teacher" {
		t.Fatalf("суралцагчтай чат: %d %v", code, d)
	}
	convID := d["conversation"].(map[string]any)["id"].(string)
	call(t, srv, "POST", "/api/chat/"+convID+"/messages", tt, `{"body":"Сайн уу Болд, хичээлд тавтай морил!"}`)
	// Суралцагч нүүр хуудаснаасаа энэ яриаг харна.
	_, h := call(t, srv, "GET", "/api/me/home", s1, "")
	chats := h["chats"].([]any)
	if len(chats) != 1 || chats[0].(map[string]any)["id"] != convID {
		t.Fatalf("суралцагчид багшийн яриа харагдсангүй: %v", chats)
	}
	// Жагсаалтад яриа холбогдсон.
	req2, _ := http.NewRequest("GET", srv.URL+"/api/me/courses/"+cid+"/students", nil)
	req2.Header.Set("Authorization", "Bearer "+tt)
	resp2, _ := http.DefaultClient.Do(req2)
	rows = nil
	_ = json.NewDecoder(resp2.Body).Decode(&rows)
	resp2.Body.Close()
	found := false
	for _, r := range rows {
		if r["user"].(map[string]any)["id"] == uid1 && r["conv_id"] == convID {
			found = true
		}
	}
	if !found {
		t.Fatalf("conv_id холбогдоогүй: %v", rows)
	}
}

// Дараалсан нээлт: өмнөхөө үзээгүй бол түгжээтэй, хугацаатай хичээл хүлээнэ, AlwaysOpen болон
// багц төлсөн (UnlockAllPaid) суралцагчид бүгд нээлттэй.
func TestDripUnlock(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Дараалсан","price":0,"published":true,"drip":true,"unlock_all_paid":true}`)
	cid := c["id"].(string)
	if c["drip"] != true {
		t.Fatalf("drip хадгалагдаагүй: %v", c)
	}
	_, l1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true}`)
	_, l2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хоёр","price":1000,"unlock_after_h":0}`)
	_, l3 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Гурав","price":1000,"unlock_after_h":168}`)
	_, l4 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Дөрөв","price":1000,"always_open":true}`)
	id := func(m map[string]any) string { return m["id"].(string) }
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","price":1,"unlock_after_h":99999}`); code != 400 {
		t.Fatal("хэт урт хугацаа татгалзагдах ёстой")
	}

	s1, uid := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	for _, l := range []map[string]any{l2, l3, l4} { // бүх төлбөртэй хичээлийг дангаар авна
		_, o := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+id(l)+"/buy", s1, "")
		call(t, srv, "POST", "/api/orders/"+o["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	}
	// Эхний хичээлийг үзээгүй тул 2 түгжээтэй; 4 (always_open) нээлттэй.
	if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l2), s1, ""); code != http.StatusLocked || !strings.Contains(r["error"].(string), "Нэг") {
		t.Fatalf("2-р хичээл түгжээтэй байх ёстой: %d %v", code, r)
	}
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l4), s1, ""); code != 200 {
		t.Fatal("always_open хичээл нээлттэй байх ёстой")
	}
	_, a := call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	states := a["states"].(map[string]any)
	if states[id(l1)].(map[string]any)["open"] != true || states[id(l2)].(map[string]any)["reason"] != "prev" {
		t.Fatalf("төлөв буруу: %v", states)
	}
	// 1-ийг үзэхэд 2 шууд нээгдэнэ (0 цаг), 3 нь 7 хоногийн таймертай.
	call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l1), s1, "")
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l2), s1, ""); code != 200 {
		t.Fatal("өмнөхөө үзсэний дараа 2 нээгдэх ёстой")
	}
	code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l3), s1, "")
	if code != http.StatusLocked || r["state"].(map[string]any)["reason"] != "timer" {
		t.Fatalf("3 таймертай байх ёстой: %d %v", code, r)
	}
	// Дууссан гэж тэмдэглэх → явц.
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+id(l1)+"/complete", s1, "")
	_, a = call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	if a["done"].(float64) != 1 {
		t.Fatalf("дууссан тоо буруу: %v", a["done"])
	}
	// Хугацаа өнгөрсөн мэт: 2-ын үзсэн цагийг 8 хоногийн өмнө болгож 3 нээгдэхийг шалгана (санах ойн store).
	if mem, ok := st.(*store.Memory); ok {
		mem.BackdateProgress(uid, id(l2), 8*24*time.Hour)
		if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l3), s1, ""); code != 200 {
			t.Fatal("хугацаа өнгөрсний дараа 3 нээгдэх ёстой")
		}
	}
	// Багцын төлбөр төлсөн суралцагчид (UnlockAllPaid) бүгд шууд нээлттэй.
	_, cb := call(t, srv, "POST", "/api/courses", tt, `{"title":"Багц","price":5000,"published":true,"drip":true,"unlock_all_paid":true}`)
	bid := id(cb)
	call(t, srv, "POST", "/api/courses/"+bid+"/lessons", tt, `{"title":"A"}`)
	_, b2 := call(t, srv, "POST", "/api/courses/"+bid+"/lessons", tt, `{"title":"B","unlock_after_h":720}`)
	s2, _ := register(t, srv, "payer", "student")
	_, e := call(t, srv, "POST", "/api/courses/"+bid+"/enroll", s2, "")
	call(t, srv, "POST", "/api/orders/"+e["order"].(map[string]any)["id"].(string)+"/dev-pay", s2, "")
	if code, _ := call(t, srv, "GET", "/api/courses/"+bid+"/lessons/"+id(b2), s2, ""); code != 200 {
		t.Fatal("багц төлсөн суралцагчид бүх хичээл шууд нээлттэй байх ёстой")
	}
}

func TestLessonSections(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Бүлэгтэй","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"section":"  1-р   бүлэг "}`)
	if l1["section"] != "1-р бүлэг" {
		t.Fatalf("бүлгийн нэр цэвэрлэгдээгүй: %v", l1["section"])
	}
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хоёр","is_free":true,"section":"1-р бүлэг"}`)
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Гурав","is_free":true,"section":"2-р бүлэг"}`)
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","is_free":true,"section":"`+strings.Repeat("а", 81)+`"}`); code != 400 {
		t.Fatal("хэт урт бүлгийн нэр татгалзагдах ёстой")
	}
	// Засварт бүлэг солигдоно.
	_, up := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+l1["id"].(string), tt, `{"title":"Нэг","is_free":true,"section":"Шинэ"}`)
	if up["section"] != "Шинэ" {
		t.Fatalf("бүлэг шинэчлэгдээгүй: %v", up)
	}
	_, mine := call(t, srv, "GET", "/api/me/courses/"+cid, tt, "")
	if ls := mine["lessons"].([]any); ls[0].(map[string]any)["section"] != "Шинэ" {
		t.Fatalf("багшийн жагсаалтад бүлэг алга: %v", ls[0])
	}
	// Нээлттэй хуудас бүлгүүдээр (анх таарсан дарааллаар) бүлэглэнэ.
	res, err := http.Get(srv.URL + "/c/" + cid)
	if err != nil {
		t.Fatal(err)
	}
	body, _ := io.ReadAll(res.Body)
	res.Body.Close()
	html := string(body)
	for _, want := range []string{`class="lesson-group`, "Шинэ", "1-р бүлэг", "2-р бүлэг"} {
		if !strings.Contains(html, want) {
			t.Fatalf("сургалтын хуудсанд %q алга", want)
		}
	}
	if strings.Index(html, `data-section="Шинэ"`) > strings.Index(html, `data-section="1-р бүлэг"`) || strings.Index(html, `data-section="1-р бүлэг"`) > strings.Index(html, `data-section="2-р бүлэг"`) {
		t.Fatal("бүлгүүдийн дараалал буруу")
	}
}

func TestReorderLessons(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Зөөх","price":0,"published":true,"drip":true}`)
	cid := c["id"].(string)
	var ids []string
	for _, n := range []string{"А", "Б", "В"} {
		_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"`+n+`","is_free":true}`)
		ids = append(ids, l["id"].(string))
	}
	// В-г эхэнд, "1-р бүлэг"-т; А, Б-г "2-р бүлэг"-т.
	body := `{"items":[{"id":"` + ids[2] + `","section":" 1-р  бүлэг"},{"id":"` + ids[0] + `","section":"2-р бүлэг"},{"id":"` + ids[1] + `","section":"2-р бүлэг"}]}`
	code, _ := call(t, srv, "PUT", "/api/courses/"+cid+"/lesson-order", tt, body)
	if code != 200 {
		t.Fatalf("дараалал хадгалагдсангүй: %d", code)
	}
	_, mine := call(t, srv, "GET", "/api/me/courses/"+cid, tt, "")
	ls := mine["lessons"].([]any)
	got := map[string][2]any{}
	for _, x := range ls {
		m := x.(map[string]any)
		got[m["id"].(string)] = [2]any{m["position"], m["section"]}
	}
	if got[ids[2]] != [2]any{float64(1), "1-р бүлэг"} || got[ids[0]] != [2]any{float64(2), "2-р бүлэг"} || got[ids[1]] != [2]any{float64(3), "2-р бүлэг"} {
		t.Fatalf("буруу дараалал: %v", got)
	}
	// Дутуу жагсаалт ба бусдын хичээлийг татгалзана.
	if code, _ := call(t, srv, "PUT", "/api/courses/"+cid+"/lesson-order", tt, `{"items":[{"id":"`+ids[0]+`"}]}`); code != 400 {
		t.Fatalf("дутуу жагсаалт 400 байх ёстой: %d", code)
	}
	if code, _ := call(t, srv, "PUT", "/api/courses/"+cid+"/lesson-order", tt, `{"items":[{"id":"`+ids[0]+`"},{"id":"`+ids[0]+`"},{"id":"`+ids[1]+`"}]}`); code != 400 {
		t.Fatalf("давхардсан id 400 байх ёстой: %d", code)
	}
	other, _ := register(t, srv, "other", "teacher")
	if code, _ := call(t, srv, "PUT", "/api/courses/"+cid+"/lesson-order", other, body); code == 200 {
		t.Fatal("өөр багш дараалал өөрчилж болохгүй")
	}
}

func TestLessonBlocksQuiz(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, tid := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Блок","price":5000,"published":true}`)
	cid := c["id"].(string)
	blocks := `[{"id":"h001","type":"heading","text":"Оршил"},{"id":"t001","type":"text","text":"**Тод** текст"},
		{"id":"i001","type":"image","url":"/files/` + tid + `/private/abc__a.webp","text":"Зураг"},
		{"id":"q001","type":"quiz","quiz":{"question":"2+2?","options":["3","4","5"],"correct":[1],"explain":"Учир нь 4"}}]`
	code, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"blocks":`+blocks+`}`)
	if code != 201 {
		t.Fatalf("блоктой хичээл үүссэнгүй: %d %v", code, l)
	}
	lid := l["id"].(string)
	// Буруу/давхардсан ID-г татгалзахгүй, тогтвортой зөв ID болгож хадгална (хуучин өгөгдөлтэй хичээл ч хадгалагдана).
	fixed := `[{"id":"x1","type":"text","text":"богино id"},{"id":"AB-cd","type":"text","text":"том үсэг"},{"id":"a001","type":"text","text":"a"},{"id":"a001","type":"text","text":"b"}]`
	code, fl := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хуучин ID","is_free":true,"blocks":`+fixed+`}`)
	ids := func(l map[string]any) (out []string) {
		for _, b := range l["blocks"].([]any) {
			out = append(out, b.(map[string]any)["id"].(string))
		}
		return
	}
	if code != 201 || fmt.Sprint(ids(fl)) != "[x100 abcd a001 a0011]" {
		t.Fatalf("буруу ID засагдах ёстой: %d %v", code, fl)
	}
	if code, again := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+fl["id"].(string), tt, `{"title":"Хуучин ID","is_free":true,"blocks":`+fixed+`}`); code != 200 || fmt.Sprint(ids(again)) != "[x100 abcd a001 a0011]" {
		t.Fatalf("дахин хадгалахад ID тогтвортой: %d %v", code, again)
	}
	// Буруу блокууд татгалзагдана.
	for _, bad := range []string{
		`[{"id":"a001","type":"script","text":"x"}]`,
		`[{"id":"a001","type":"image","url":"/files/other/private/a.webp"}]`,
		`[{"id":"a001","type":"quiz","quiz":{"question":"?","options":["a"],"correct":[0]}}]`,
		`[{"id":"a001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[]}}]`,
		`[{"id":"a001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0,1]}}]`,
	} {
		if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","is_free":true,"blocks":`+bad+`}`); code != 400 {
			t.Fatalf("буруу блок зөвшөөрөгдлөө (%d): %s", code, bad)
		}
	}
	// Суралцагч зөв хариултыг харахгүй, зураг гарын үсэгтэй.
	s1, _ := register(t, srv, "stud", "student")
	_, got := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, s1, "")
	bs := got["blocks"].([]any)
	q := bs[3].(map[string]any)["quiz"].(map[string]any)
	if _, leak := q["correct"]; leak || q["explain"] != nil {
		t.Fatalf("зөв хариулт задарсан: %v", q)
	}
	if u := bs[2].(map[string]any)["url"].(string); !strings.Contains(u, "sig=") {
		t.Fatalf("хувийн зураг гарын үсэггүй: %s", u)
	}
	// Хариулах: буруу → зөв, явцад хадгалагдана.
	_, r1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/quiz/q001", s1, `{"answer":[0]}`)
	if r1["correct"] != false || r1["explain"] != "Учир нь 4" {
		t.Fatalf("буруу хариулт: %v", r1)
	}
	_, r2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/quiz/q001", s1, `{"answer":[1]}`)
	if r2["correct"] != true {
		t.Fatalf("зөв хариулт: %v", r2)
	}
	_, acc := call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	if p := acc["progress"].(map[string]any)[lid].(map[string]any); p["quiz"].(map[string]any)["q001"] != true {
		t.Fatalf("асуултын үр дүн хадгалагдаагүй: %v", p)
	}
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/quiz/nope", s1, `{"answer":[1]}`); code != 404 {
		t.Fatal("байхгүй асуулт 404")
	}
	// Төлбөртэй хичээлийн асуултад эрхгүй хүн хариулахгүй.
	_, pl := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Төлбөртэй","price":1000,"blocks":[{"id":"q002","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]}`)
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+pl["id"].(string)+"/quiz/q002", s1, `{"answer":[0]}`); code != http.StatusPaymentRequired {
		t.Fatalf("төлбөргүй хариулах ёсгүй: %d", code)
	}
	// Багш өөрийн засварын жагсаалтад зөв хариултыг харна.
	_, mine := call(t, srv, "GET", "/api/me/courses/"+cid, tt, "")
	tq := mine["lessons"].([]any)[0].(map[string]any)["blocks"].([]any)[3].(map[string]any)["quiz"].(map[string]any)
	if fmt.Sprint(tq["correct"]) != "[1]" {
		t.Fatalf("багшид зөв хариулт харагдах ёстой: %v", tq)
	}
}

func TestQuizKinds(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, tid := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Төрлүүд","price":0,"published":true}`)
	cid := c["id"].(string)
	blocks := `[{"id":"qtxt","type":"quiz","quiz":{"kind":"text","question":"5x6?","answers":["30","гучин"]}},
		{"id":"qmat","type":"quiz","quiz":{"kind":"match","question":"Холбо","left":["Япон","Франц","Хятад"],"right":["Токио","Парис","Бээжин"]}},
		{"id":"qimg","type":"quiz","quiz":{"kind":"image","question":"Зүрхийг заа","image":"/files/` + tid + `/private/abc__x.webp","spot":{"x":40,"y":50,"r":10}}}]`
	code, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Т","is_free":true,"blocks":`+blocks+`}`)
	if code != 201 {
		t.Fatalf("үүссэнгүй: %d %v", code, l)
	}
	lid := l["id"].(string)
	base := "/api/courses/" + cid + "/lessons/" + lid + "/quiz/"
	s1, _ := register(t, srv, "stud", "student")
	_, got := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, s1, "")
	bs := got["blocks"].([]any)
	if q := bs[0].(map[string]any)["quiz"].(map[string]any); q["answers"] != nil {
		t.Fatal("бичгийн хариулт задарсан")
	}
	right := bs[1].(map[string]any)["quiz"].(map[string]any)["right"].([]any)
	if right[0] == "Токио" && right[1] == "Парис" && right[2] == "Бээжин" {
		t.Fatal("харгалзуулах баруун багана холилдоогүй")
	}
	if bs[2].(map[string]any)["quiz"].(map[string]any)["spot"] != nil {
		t.Fatal("зургийн зөв хэсэг задарсан")
	}
	if _, r := call(t, srv, "POST", base+"qtxt", s1, `{"text":"  Гучин. "}`); r["correct"] != true {
		t.Fatalf("бичгийн хариулт зөв байх ёстой: %v", r)
	}
	if _, r := call(t, srv, "POST", base+"qtxt", s1, `{"text":"31"}`); r["correct"] != false {
		t.Fatal("буруу бичгийн хариулт")
	}
	// Харгалзуулах: харагдаж буй баруун баганаас зөв индексийг олно.
	idx := func(v string) int {
		for i, x := range right {
			if x == v {
				return i
			}
		}
		return -1
	}
	match := fmt.Sprintf(`{"match":[%d,%d,%d]}`, idx("Токио"), idx("Парис"), idx("Бээжин"))
	if _, r := call(t, srv, "POST", base+"qmat", s1, match); r["correct"] != true {
		t.Fatalf("харгалзуулах зөв байх ёстой: %v", r)
	}
	if _, r := call(t, srv, "POST", base+"qimg", s1, `{"point":[45,52]}`); r["correct"] != true {
		t.Fatalf("зургийн цэг зөв байх ёстой: %v", r)
	}
	if _, r := call(t, srv, "POST", base+"qimg", s1, `{"point":[80,20]}`); r["correct"] != false || r["spot"] == nil {
		t.Fatalf("зургийн цэг буруу ба зөв хэсэг ирэх ёстой: %v", r)
	}
	for _, bad := range []string{`{"kind":"text","question":"?","answers":[]}`, `{"kind":"match","question":"?","left":["a","b"],"right":["x"]}`, `{"kind":"image","question":"?","image":"/files/` + tid + `/private/a.webp"}`} {
		if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","is_free":true,"blocks":[{"id":"bad1","type":"quiz","quiz":`+bad+`}]}`); code != 400 {
			t.Fatalf("буруу асуулт зөвшөөрөгдлөө: %s", bad)
		}
	}
}

func TestExamFlow(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Шалгалт","price":0,"published":true}`)
	cid := c["id"].(string)
	qs := `[{"id":"intro1","type":"text","text":"Амжилт"},{"id":"q1aa","type":"quiz","quiz":{"question":"1+1","options":["1","2"],"correct":[1],"points":2}},
		{"id":"q2aa","type":"quiz","quiz":{"kind":"text","question":"Нийслэл?","answers":["Улаанбаатар"]}}]`
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Эцсийн шалгалт","price":5000,"exam":{"time_min":30,"attempts":2,"pass_pct":60},"blocks":`+qs+`}`)
	lid := l["id"].(string)
	base := "/api/courses/" + cid + "/lessons/" + lid
	s1, uid := register(t, srv, "stud", "student")
	if code, _ := call(t, srv, "POST", base+"/exam/start", s1, ""); code != http.StatusPaymentRequired {
		t.Fatalf("төлбөргүй шалгалт эхлэх ёсгүй: %d", code)
	}
	_, o := call(t, srv, "POST", base+"/buy", s1, "")
	call(t, srv, "POST", "/api/orders/"+o["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	// Хичээлийг нээхэд асуултууд харагдахгүй.
	_, got := call(t, srv, "GET", base, s1, "")
	if n := len(got["blocks"].([]any)); n != 1 {
		t.Fatalf("шалгалтын асуулт урьдчилан харагдаж байна: %d", n)
	}
	if code, _ := call(t, srv, "POST", base+"/quiz/q1aa", s1, `{"answer":[1]}`); code != http.StatusForbidden {
		t.Fatal("шалгалтын асуултыг нэг нэгээр шалгаж болохгүй")
	}
	_, st := call(t, srv, "POST", base+"/exam/start", s1, "")
	att := st["attempt"].(map[string]any)["id"].(string)
	if len(st["questions"].([]any)) != 2 {
		t.Fatalf("2 асуулт ирэх ёстой: %v", st)
	}
	// Дахин эхлүүлэхэд мөн оролдлого.
	if _, st2 := call(t, srv, "POST", base+"/exam/start", s1, ""); st2["attempt"].(map[string]any)["id"] != att {
		t.Fatal("идэвхтэй оролдлогыг үргэлжлүүлэх ёстой")
	}
	_, res := call(t, srv, "POST", base+"/exam/submit", s1, `{"attempt_id":"`+att+`","answers":{"q1aa":{"answer":[1]},"q2aa":{"text":"улаанбаатар"}}}`)
	a := res["attempt"].(map[string]any)
	if a["pct"].(float64) != 100 || a["passed"] != true || a["status"] != "submitted" {
		t.Fatalf("дүн буруу: %v", a)
	}
	if code, _ := call(t, srv, "POST", base+"/exam/submit", s1, `{"attempt_id":"`+att+`","answers":{}}`); code != http.StatusConflict {
		t.Fatal("давхар илгээх ёсгүй")
	}
	// Хоёр дахь оролдлого зөрчлөөр хаагдана, гурав дахь нь хориотой.
	_, st3 := call(t, srv, "POST", base+"/exam/start", s1, "")
	att3 := st3["attempt"].(map[string]any)["id"].(string)
	_, res3 := call(t, srv, "POST", base+"/exam/submit", s1, `{"attempt_id":"`+att3+`","answers":{"q1aa":{"answer":[1]}},"terminate":"copy"}`)
	if a3 := res3["attempt"].(map[string]any); a3["status"] != "terminated" || a3["passed"] != false || a3["pct"].(float64) != 67 {
		t.Fatalf("зөрчлөөр хаагдах ёстой: %v", a3)
	}
	if code, _ := call(t, srv, "POST", base+"/exam/start", s1, ""); code != http.StatusConflict && code != http.StatusLocked {
		t.Fatal("оролдлогын тоо хэтэрсэн / зөрчлөөр хаагдсан")
	}
	// Багшид мэдэгдэл ба самбарт тусна.
	_, notifs := callList(t, srv, "GET", "/api/me/notifications", tt)
	found := false
	for _, n := range notifs {
		if m := n.(map[string]any); m["type"] == "blocked" && strings.Contains(m["title"].(string), "шалгалт хаагдсан") {
			found = true
		}
	}
	if !found {
		t.Fatalf("багшид шалгалт хаагдсан мэдэгдэл ирээгүй: %v", notifs)
	}
	_, an := call(t, srv, "GET", "/api/me/analytics/students/"+uid+"?course="+cid, tt, "")
	if st := an["student"].(map[string]any); st["exam_best"].(float64) != 100 || st["terminated"].(float64) != 1 {
		t.Fatalf("самбарын шалгалтын дүн буруу: %v", st)
	}
}

func TestActivityAndAnalytics(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Хяналт","price":0,"published":true,"camera":"required"}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"active_min":1}`)
	lid := l["id"].(string)
	s1, uid := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	_, st := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid+`"}`)
	sid := st["session_id"].(string)
	if st["policy"].(map[string]any)["camera"] != "required" || st["watermark"].(map[string]any)["ip"] == "" {
		t.Fatalf("бодлого/усан тэмдэг буруу: %v", st)
	}
	// Хуурамч их хугацаа хязгаарлагдана (сесс дөнгөж эхэлсэн).
	call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+sid+`","active":9999,"focus_sum":3,"focus_n":4,"camera":true,
		"events":[{"type":"copy"},{"type":"tab_switch"},{"type":"phone"},{"type":"hack_me"}]}`)
	_, an := call(t, srv, "GET", "/api/me/analytics?course="+cid, tt, "")
	sts := an["data"].(map[string]any)["students"].([]any)
	if len(sts) != 1 {
		t.Fatalf("1 суралцагч байх ёстой: %v", an)
	}
	s := sts[0].(map[string]any)
	if s["active_sec"].(float64) > 10 || s["violations"].(float64) != 3 || s["camera"] != true {
		t.Fatalf("нэгтгэл буруу: %v", s)
	}
	// Идэвхтэй хугацаа хүрээгүй тул дуусгах боломжгүй.
	if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/complete", s1, ""); code != http.StatusConflict {
		t.Fatalf("идэвхтэй хугацаа шаардах ёстой: %d %v", code, r)
	}
	// Өөр хүн сессийг ашиглаж чадахгүй.
	s2, _ := register(t, srv, "stud2", "student")
	if code, _ := call(t, srv, "POST", "/api/activity/beat", s2, `{"session_id":"`+sid+`","active":5}`); code != 404 {
		t.Fatal("бусдын сесс")
	}
	// Багш сануулга илгээнэ → суралцагчид мэдэгдэл.
	if code, _ := call(t, srv, "POST", "/api/me/students/"+uid+"/remind", tt, `{"course_id":"`+cid+`","message":"Хичээлээ анхааралтай үзээрэй"}`); code != 200 {
		t.Fatalf("сануулга илгээгдсэнгүй: %d", code)
	}
	_, ns := callList(t, srv, "GET", "/api/me/notifications", s1)
	if len(ns) == 0 || !strings.Contains(ns[0].(map[string]any)["body"].(string), "анхааралтай") {
		t.Fatalf("суралцагчид сануулга ирээгүй: %v", ns)
	}
	_, tn := callList(t, srv, "GET", "/api/me/notifications", tt)
	warn := 0
	for _, n := range tn {
		if n.(map[string]any)["type"] == "violation" {
			warn++
		}
	}
	if warn != 2 { // copy, phone (tab_switch мэдэгдэхгүй)
		t.Fatalf("багшид 2 зөрчлийн мэдэгдэл ирэх ёстой: %d", warn)
	}
	// CSV тайлан.
	req, _ := http.NewRequest("GET", srv.URL+"/api/me/analytics/export?course="+cid, nil)
	req.Header.Set("Authorization", "Bearer "+tt)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	body, _ := io.ReadAll(res.Body)
	res.Body.Close()
	if !strings.Contains(string(body), "Анхаарлын индекс") || !strings.Contains(string(body), "stud") {
		t.Fatalf("CSV буруу: %s", body)
	}
}

func TestQuizImport(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	res, err := http.Get(srv.URL + "/api/quiz-template.xlsx")
	if err != nil {
		t.Fatal(err)
	}
	tpl, _ := io.ReadAll(res.Body)
	res.Body.Close()
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	fw, _ := mw.CreateFormFile("file", "test.xlsx")
	fw.Write(tpl)
	mw.Close()
	req, _ := http.NewRequest("POST", srv.URL+"/api/me/quiz-import", &buf)
	req.Header.Set("Content-Type", mw.FormDataContentType())
	req.Header.Set("Authorization", "Bearer "+tt)
	res, err = http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	var out struct {
		Blocks   []store.Block `json:"blocks"`
		Problems []string      `json:"problems"`
	}
	json.NewDecoder(res.Body).Decode(&out)
	res.Body.Close()
	if len(out.Blocks) != 4 || len(out.Problems) != 0 {
		t.Fatalf("загварын 4 жишээ уншигдах ёстой: %d %v", len(out.Blocks), out.Problems)
	}
	if q := out.Blocks[1].Quiz; q.Kind != "multi" || fmt.Sprint(q.Correct) != "[0 2]" || q.Points != 2 {
		t.Fatalf("олон сонголт буруу: %+v", q)
	}
	if q := out.Blocks[3].Quiz; q.Kind != "match" || q.Right[1] != "Парис" {
		t.Fatalf("харгалзуулах буруу: %+v", q)
	}
}

func TestSearch(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "saraa", "teacher")
	call(t, srv, "PUT", "/api/me/profile", tt, `{"display_name":"Сарангэрэл Батболд"}`)
	_, c1 := call(t, srv, "POST", "/api/courses", tt, `{"title":"ЭЕШ Математик бэлтгэл","price":5000,"published":true,"certificate":true}`)
	call(t, srv, "POST", "/api/courses/"+c1["id"].(string)+"/lessons", tt, `{"title":"Логарифм тэгшитгэл","is_free":true}`)
	call(t, srv, "POST", "/api/courses/"+c1["id"].(string)+"/lessons", tt, `{"title":"Шалгалт","price":1000,"exam":{"pass_pct":50},"blocks":[{"id":"q1aa","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]}`)
	_, c2 := call(t, srv, "POST", "/api/courses", tt, `{"title":"Англи хэлний үндэс","price":0,"published":true}`)
	call(t, srv, "POST", "/api/courses/"+c2["id"].(string)+"/lessons", tt, `{"title":"Present simple","is_free":true}`)
	call(t, srv, "POST", "/api/courses", tt, `{"title":"Нууц ноорог математик","price":0,"published":false}`)
	time.Sleep(10 * time.Millisecond)

	ids := func(q string) []string {
		_, r := call(t, srv, "GET", "/api/search?"+q, "", "")
		var out []string
		for _, it := range r["items"].([]any) {
			out = append(out, it.(map[string]any)["title"].(string))
		}
		return out
	}
	for q, want := range map[string]string{
		"q=" + url.QueryEscape("математик"): "ЭЕШ Математик бэлтгэл", // кирилл
		"q=matematik":                        "ЭЕШ Математик бэлтгэл", // латин галиг
		"q=" + url.QueryEscape("матем"):      "ЭЕШ Математик бэлтгэл", // угтвар
		"q=" + url.QueryEscape("матиматик"):  "ЭЕШ Математик бэлтгэл", // үсгийн алдаа
		"q=" + url.QueryEscape("логарифм"):   "ЭЕШ Математик бэлтгэл", // хичээлийн гарчгаар
		"q=" + url.QueryEscape("сарангэрэл"): "ЭЕШ Математик бэлтгэл", // багшийн нэрээр
		"q=angli":   "Англи хэлний үндэс",
		"q=present": "Англи хэлний үндэс",
	} {
		got := ids(q)
		if len(got) == 0 || got[0] != want {
			t.Errorf("%s: эхнийх нь %q байх ёстой, гарсан: %v", q, want, got)
		}
	}
	if got := ids("q=" + url.QueryEscape("ноорог")); len(got) != 0 {
		t.Errorf("нийтлээгүй сургалт хайлтад гарах ёсгүй: %v", got)
	}
	if got := ids("tag=free"); len(got) != 1 || got[0] != "Англи хэлний үндэс" {
		t.Errorf("үнэгүй шүүлтүүр: %v", got)
	}
	if got := ids("tag=cert"); len(got) != 1 {
		t.Errorf("сертификат шүүлтүүр: %v", got)
	}
	_, r := call(t, srv, "GET", "/api/search?q="+url.QueryEscape("логарифм"), "", "")
	it := r["items"].([]any)[0].(map[string]any)
	tags := fmt.Sprint(it["tags"])
	if it["match"] != "Логарифм тэгшитгэл" || !strings.Contains(tags, "Сертификаттай") || !strings.Contains(tags, "Шалгалттай") || !strings.Contains(tags, "Төлбөртэй") {
		t.Fatalf("таарсан хичээл/шошго буруу: %v", it)
	}
	if it["teacher"].(map[string]any)["username"] != "saraa" {
		t.Fatal("багшийн холбоос алга")
	}
}

func TestSkeleton(t *testing.T) {
	for _, p := range [][2]string{{"Өнөөдөр", "unuudur"}, {"Хими", "khimi"}, {"Математик", "matematik"}, {"Үзэх", "uzeh"}} {
		if skeleton(p[0]) != skeleton(p[1]) {
			t.Errorf("%s (%s) ≠ %s (%s)", p[0], skeleton(p[0]), p[1], skeleton(p[1]))
		}
	}
}

func testJPEG(t *testing.T) []byte {
	img := image.NewRGBA(image.Rect(0, 0, 300, 420))
	draw.Draw(img, img.Bounds(), image.NewUniform(color.White), image.Point{}, draw.Src)
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, nil); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func rawCall(t *testing.T, srv *httptest.Server, method, path, token string, body []byte) (*http.Response, []byte) {
	req, _ := http.NewRequest(method, srv.URL+path, bytes.NewReader(body))
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	b, _ := io.ReadAll(res.Body)
	res.Body.Close()
	return res, b
}

func TestBooks(t *testing.T) {
	bookLim = &bookLimiter{win: map[string]*[2]int64{}, seen: map[string]time.Time{}}
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	code, b := call(t, srv, "POST", "/api/me/books", tt, `{"title":"Бодлогын ном","price":9000,"preview_pages":3}`)
	if code != 201 {
		t.Fatalf("ном үүссэнгүй: %d %v", code, b)
	}
	bid := b["id"].(string)
	if code, _ := call(t, srv, "PUT", "/api/me/books/"+bid, tt, `{"title":"Бодлогын ном","price":9000,"published":true}`); code != http.StatusConflict {
		t.Fatal("файлгүй ном нийтлэгдэх ёсгүй")
	}
	page := testJPEG(t)
	for p := 1; p <= 5; p++ {
		if res, body := rawCall(t, srv, "POST", fmt.Sprintf("/api/me/books/%s/pages/%d", bid, p), tt, page); res.StatusCode != 204 {
			t.Fatalf("хуудас %d: %d %s", p, res.StatusCode, body)
		}
	}
	if res, _ := rawCall(t, srv, "POST", "/api/me/books/"+bid+"/pages/6", tt, []byte("not an image")); res.StatusCode != 400 {
		t.Fatal("зураг биш файл татгалзагдах ёстой")
	}
	if code, _ := call(t, srv, "POST", "/api/me/books/"+bid+"/pages-done", tt, `{"total":6}`); code != 400 {
		t.Fatal("дутуу хуудастай бэлэн болох ёсгүй")
	}
	call(t, srv, "POST", "/api/me/books/"+bid+"/pages-done", tt, `{"total":5}`)
	call(t, srv, "PUT", "/api/me/books/"+bid, tt, `{"title":"Бодлогын ном","price":9000,"published":true}`)

	// Зочин: 1-3 хуудас, 4-р хуудаснаас төлбөр.
	if res, _ := rawCall(t, srv, "GET", "/api/books/"+bid+"/pages/1", "", nil); res.StatusCode != 200 || res.Header.Get("Content-Type") != "image/jpeg" || !strings.Contains(res.Header.Get("Cache-Control"), "no-store") {
		t.Fatalf("үнэгүй хуудас: %d %v", res.StatusCode, res.Header)
	}
	if res, body := rawCall(t, srv, "GET", "/api/books/"+bid+"/pages/4", "", nil); res.StatusCode != http.StatusPaymentRequired || !strings.Contains(string(body), "need_login") {
		t.Fatalf("4-р хуудас төлбөр нэхэх ёстой: %d %s", res.StatusCode, body)
	}
	s1, _ := register(t, srv, "reader", "student")
	if res, _ := rawCall(t, srv, "GET", "/api/books/"+bid+"/pages/4", s1, nil); res.StatusCode != http.StatusPaymentRequired {
		t.Fatal("худалдаж аваагүй уншигч 4-р хуудсыг үзэх ёсгүй")
	}
	_, info := call(t, srv, "GET", "/api/books/"+bid, s1, "")
	if info["access"].(map[string]any)["full"] != false {
		t.Fatal("эрхгүй байх ёстой")
	}
	_, buy := call(t, srv, "POST", "/api/books/"+bid+"/buy", s1, "")
	call(t, srv, "POST", "/api/orders/"+buy["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	res, full := rawCall(t, srv, "GET", "/api/books/"+bid+"/pages/4", s1, nil)
	if res.StatusCode != 200 {
		t.Fatalf("худалдаж авсны дараа нээгдэх ёстой: %d", res.StatusCode)
	}
	_, prev := rawCall(t, srv, "GET", "/api/books/"+bid+"/pages/1", "", nil)
	_, mine := rawCall(t, srv, "GET", "/api/books/"+bid+"/pages/1", s1, nil)
	if bytes.Equal(prev, mine) || len(full) == 0 {
		t.Fatal("уншигчийн тэмдэг зочныхоос ялгаатай байх ёстой")
	}
	call(t, srv, "POST", "/api/books/"+bid+"/interest", s1, "")
	// Багшийн лог ба тоолуур.
	_, lst := call(t, srv, "GET", "/api/me/books", tt, "")
	_ = lst
	res2, body := rawCall(t, srv, "GET", "/api/me/books", tt, nil)
	var bs []store.Book
	json.Unmarshal(body, &bs)
	if res2.StatusCode != 200 || len(bs) != 1 || bs[0].Sales != 1 || bs[0].Revenue != 9000 || bs[0].Reads != 1 || bs[0].Interest != 1 || bs[0].Previews < 1 {
		t.Fatalf("тоолуур буруу: %+v", bs)
	}
	_, evb := rawCall(t, srv, "GET", "/api/me/book-events", tt, nil)
	for _, want := range []string{`"purchase"`, `"paywall"`, `"read"`, `"preview"`, `"interest"`} {
		if !strings.Contains(string(evb), want) {
			t.Errorf("логт %s алга", want)
		}
	}
	if code, _ := call(t, srv, "DELETE", "/api/me/books/"+bid, tt, ""); code != http.StatusConflict {
		t.Fatal("зарагдсан номыг устгах ёсгүй")
	}
	// Хурдны хязгаар: минутад 40 хуудаснаас их бол 429, багшид мэдэгдэл.
	limited := false
	for i := 0; i < 45; i++ {
		if r, _ := rawCall(t, srv, "GET", "/api/books/"+bid+"/pages/2", s1, nil); r.StatusCode == http.StatusTooManyRequests {
			limited = true
			break
		}
	}
	if !limited {
		t.Fatal("хурдны хязгаар ажиллах ёстой")
	}
	_, ns := callList(t, srv, "GET", "/api/me/notifications", tt)
	got := ""
	for _, n := range ns {
		got += n.(map[string]any)["title"].(string) + "\n"
	}
	if !strings.Contains(got, "Ном зарагдлаа") || !strings.Contains(got, "хэт хурдан") {
		t.Fatalf("багшийн мэдэгдэл дутуу:\n%s", got)
	}
	// Нийтлэгдээгүй ном харагдахгүй, бусад багш засаж чадахгүй.
	t2, _ := register(t, srv, "other", "teacher")
	if code, _ := call(t, srv, "PUT", "/api/me/books/"+bid, t2, `{"title":"x"}`); code != 404 {
		t.Fatal("бусдын номыг засах ёсгүй")
	}
	if res, body := rawCall(t, srv, "GET", "/b/"+bid, "", nil); res.StatusCode != 200 || !strings.Contains(string(body), "Бодлогын ном") {
		t.Fatalf("номын хуудас: %d", res.StatusCode)
	}
	// Багш баталгаажуулж (?force=1) устгавал ном, хуудасны зургууд хамт устна; уншигчид 404.
	if code, out := call(t, srv, "DELETE", "/api/me/books/"+bid+"?force=1", tt, ""); code != 200 || out["ok"] != true {
		t.Fatalf("force устгалт: %d %v", code, out)
	}
	if code, _ := call(t, srv, "GET", "/api/books/"+bid, s1, ""); code != 404 {
		t.Fatalf("устгасан ном 404 байх ёстой: %d", code)
	}
	if r, _ := rawCall(t, srv, "GET", "/api/books/"+bid+"/pages/1", s1, nil); r.StatusCode != 404 {
		t.Fatalf("устгасан номын хуудас 404 байх ёстой: %d", r.StatusCode)
	}

}

func TestVideoWatchedAndFileUsage(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, tid := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Видео","price":0,"published":true}`)
	cid := c["id"].(string)
	path := "/files/" + tid + "/private/abcdef0123456789__v.webm"
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"blocks":[{"id":"vid1","type":"video","url":"`+path+`?exp=1&sig=x"},{"id":"fil1","type":"file","url":"`+path+`","download":true}]}`)
	lid := l["id"].(string)
	bs := l["blocks"].([]any)
	if u := bs[0].(map[string]any)["url"]; u != path {
		t.Fatalf("гарын үсэг хадгалагдах ёсгүй: %v", u)
	}
	if bs[1].(map[string]any)["download"] != true {
		t.Fatal("татах зөвшөөрөл хадгалагдаагүй")
	}
	s1, _ := register(t, srv, "stud", "student")
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/watched/nope", s1, ""); code != 404 {
		t.Fatal("байхгүй видео 404")
	}
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/watched/vid1", s1, ""); code != 200 {
		t.Fatal("видео үзсэн тэмдэглэгдэх ёстой")
	}
	_, acc := call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	if acc["progress"].(map[string]any)[lid].(map[string]any)["quiz"].(map[string]any)["watch_vid1"] != true {
		t.Fatal("үзсэн төлөв явцад алга")
	}
	_, use := call(t, srv, "GET", "/api/me/files/usage", tt, "")
	if us, ok := use[path].([]any); !ok || len(us) != 2 || us[0].(map[string]any)["lesson"] != "Нэг" {
		t.Fatalf("файлын ашиглалт буруу: %v", use)
	}
}

func TestEngagementEvidence(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Идэвх","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"blocks":[
		{"id":"qfast","type":"quiz","quiz":{"question":"Хурдан?","options":["a","b"],"correct":[0]}},
		{"id":"qslow","type":"quiz","quiz":{"question":"Удаан?","options":["a","b"],"correct":[1]}}]}`)
	lid := l["id"].(string)
	s1, uid := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")

	// Хэт хурдан (таамаг) ба хэвийн хурдтай хариулт.
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/quiz/qfast", s1, `{"answer":[0],"ms":300}`)
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/quiz/qslow", s1, `{"answer":[1],"ms":8000}`)

	// Дүгнэлт: хэт богино бол татгалзана, хангалттай урт бол хадгална.
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/reflect", s1, `{"text":"богино"}`); code != 400 {
		t.Fatal("3-аас цөөн үгтэй дүгнэлт зөвшөөрөгдлөө")
	}
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/reflect", tt, `{"text":"энэ бол миний л хичээл дээ"}`); code != 400 {
		t.Fatal("багш өөрийн хичээлд дүгнэлт бичих ёсгүй")
	}
	code, ref := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/reflect", s1, `{"text":"Энэ хичээлээр логарифмын дүрмийг сурлаа, маш ойлгомжтой байлаа."}`)
	if code != 200 || ref["words"].(float64) < 5 {
		t.Fatalf("дүгнэлт хадгалагдсангүй: %d %v", code, ref)
	}

	// Видео үзэлтийн зураглал: 0,1,2-р хэсгийг үзсэн, 3, 4-ийг алгассан.
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/progress/qfast", s1, `{"duration":55,"buckets":{"0":1,"1":2,"2":1}}`)
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/progress/qfast", s1, `{"duration":55,"buckets":{"0":1}}`)

	_, an := call(t, srv, "GET", "/api/me/analytics?course="+cid, tt, "")
	sts := an["data"].(map[string]any)["students"].([]any)
	if len(sts) != 1 {
		t.Fatalf("1 суралцагч байх ёстой: %v", an)
	}
	st := sts[0].(map[string]any)
	if st["quiz_total"].(float64) != 2 || st["quiz_accuracy"].(float64) != 100 {
		t.Fatalf("асуултын тоолуур буруу: %v", st)
	}
	if st["quiz_guesses"].(float64) != 1 {
		t.Fatalf("таамагласан хариулт тоологдоогүй: %v", st)
	}
	if st["reflections"].(float64) != 1 {
		t.Fatalf("дүгнэлт тоологдоогүй: %v", st)
	}
	if st["video_clips"].(float64) != 1 || st["video_coverage"].(float64) <= 0 {
		t.Fatalf("видео үзэлт тоологдоогүй: %v", st)
	}
	if st["learn_score"].(float64) <= 0 {
		t.Fatalf("суралцсан оноо тооцогдоогүй: %v", st)
	}
	// Анхаарлын индекс = төвлөрөл 60% + видео үзэлт 40% (хичээлийн сессгүй бол зөвхөн видео үзэлт).
	want := math.Round(0.6*st["focus"].(float64) + 0.4*st["video_coverage"].(float64))
	if st["total_sec"].(float64) == 0 {
		want = st["video_coverage"].(float64)
	}
	if st["attention"].(float64) != want {
		t.Fatalf("анхаарлын индекс %v, хүлээсэн %v: %v", st["attention"], want, st)
	}
	tot := an["data"].(map[string]any)["totals"].(map[string]any)
	if tot["video_students"].(float64) != 1 || tot["video_coverage"] != st["video_coverage"] || tot["focus"] != st["focus"] {
		t.Fatalf("нийт төвлөрөл, видео үзэлт буруу: %v", tot)
	}
	if tot["reflections"].(float64) != 1 {
		t.Fatalf("нийт дүгнэлт буруу: %v", tot)
	}

	_, det := call(t, srv, "GET", "/api/me/analytics/students/"+uid+"?course="+cid, tt, "")
	refs := det["reflections"].([]any)
	if len(refs) != 1 || !strings.Contains(refs[0].(map[string]any)["text"].(string), "логарифм") {
		t.Fatalf("дэлгэрэнгүйд дүгнэлт алга: %v", det)
	}
	logs := det["quiz_logs"].([]any)
	if len(logs) != 2 {
		t.Fatalf("асуултын лог 2 байх ёстой: %v", logs)
	}
	watches := det["watches"].([]any)
	if len(watches) != 1 {
		t.Fatalf("видео зураглал 1 байх ёстой: %v", watches)
	}
	buckets := watches[0].(map[string]any)["buckets"].([]any)
	if len(buckets) < 6 || buckets[0].(float64) != 2 || buckets[3].(float64) != 0 {
		t.Fatalf("хэсэг бүрийн тоо буруу: %v", buckets)
	}

	// CSV тайланд шинэ баганууд орсон эсэх.
	req, _ := http.NewRequest("GET", srv.URL+"/api/me/analytics/export?course="+cid, nil)
	req.Header.Set("Authorization", "Bearer "+tt)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	body, _ := io.ReadAll(res.Body)
	res.Body.Close()
	for _, want := range []string{"Асуултад зөв хариулсан", "Эргэцүүлэл бичсэн тоо", "Суралцахуйн оноо", "stud"} {
		if !strings.Contains(string(body), want) {
			t.Errorf("CSV-д %q алга", want)
		}
	}

	// Эрхгүй/буруу тохиолдлууд.
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/progress/qfast", "", `{"duration":10,"buckets":{"0":1}}`); code != http.StatusUnauthorized {
		t.Fatal("нэвтрээгүй хэрэглэгч видео явц илгээх ёсгүй")
	}
}

// TestRegisterDuplicateEmailConcurrent: нэг имэйлээр 20 хүсэлт ЗЭРЭГ бүртгүүлэхэд яг нэг нь л амжилттай.
func TestRegisterDuplicateEmailConcurrent(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	var wg sync.WaitGroup
	codes := make([]int, 20)
	for i := range codes {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			body := `{"email":"same@x.mn","password":"password1","role":"student","accept_terms":true}`
			req, _ := http.NewRequest("POST", srv.URL+"/api/auth/register", strings.NewReader(body))
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("X-Real-IP", fmt.Sprintf("10.9.0.%d", i+1)) // 20 өөр хэрэглэгч (IP) яг нэг мөчид
			res, err := http.DefaultClient.Do(req)
			if err != nil {
				t.Error(err)
				return
			}
			res.Body.Close()
			codes[i] = res.StatusCode
		}(i)
	}
	wg.Wait()
	ok, conflict := 0, 0
	for _, c := range codes {
		switch c {
		case 201:
			ok++
		case 409:
			conflict++
		default:
			t.Errorf("гэнэтийн код %d", c)
		}
	}
	if ok != 1 || conflict != 19 {
		t.Fatalf("яг 1 амжилт, 19 давхардал байх ёстой: ok=%d conflict=%d", ok, conflict)
	}
	u, err := st.UserByEmail(context.Background(), "same@x.mn")
	if err != nil || u.Email != "same@x.mn" {
		t.Fatalf("бүртгэгдсэн хэрэглэгч олдохгүй: %v", err)
	}
	// Мөн нэвтрэх хэвийн.
	if code, _ := call(t, srv, "POST", "/api/auth/login", "", `{"email":"same@x.mn","password":"password1"}`); code != 200 {
		t.Fatalf("нэвтрэх: %d", code)
	}
}

// uploadFile нь багшийн сан руу жинхэнэ файл хуулж, /files/... замыг буцаана.
func uploadFile(t *testing.T, srv *httptest.Server, token, name string, data []byte) string {
	t.Helper()
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	fw, _ := mw.CreateFormFile("file", name)
	fw.Write(data)
	mw.Close()
	req, _ := http.NewRequest("POST", srv.URL+"/api/me/files?visibility=private", &buf)
	req.Header.Set("Content-Type", mw.FormDataContentType())
	req.Header.Set("Authorization", "Bearer "+token)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var out map[string]any
	_ = json.NewDecoder(res.Body).Decode(&out)
	if res.StatusCode != 201 && res.StatusCode != 200 {
		t.Fatalf("файл хуулагдсангүй: %d %v", res.StatusCode, out)
	}
	return out["path"].(string)
}

// Хичээл устгахад зөвхөн тэр хичээлд ашигласан файл устаж, өөр хичээлд ч байгаа файл үлдэнэ.
func TestDeleteLessonRemovesOrphanFiles(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	tt, tid := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Устгах","price":0,"published":true}`)
	cid := c["id"].(string)
	shared := uploadFile(t, srv, tt, "shared.txt", []byte("хамтын файл"))
	only := uploadFile(t, srv, tt, "only.txt", []byte("зөвхөн нэг хичээлд"))
	fileExists := func(p string) bool {
		_, files := call(t, srv, "GET", "/api/me/files", tt, "")
		for _, f := range files["files"].([]any) {
			if f.(map[string]any)["path"] == p {
				return true
			}
		}
		return false
	}
	if !fileExists(shared) || !fileExists(only) {
		t.Fatal("хуулсан файлууд санд байх ёстой")
	}
	_, l1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"blocks":[{"id":"fil1","type":"file","url":"`+shared+`"},{"id":"fil2","type":"file","url":"`+only+`?exp=1&sig=x"}]}`)
	_, l2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хоёр","is_free":true,"blocks":[{"id":"fil1","type":"file","url":"`+shared+`"}]}`)
	lid1, lid2 := l1["id"].(string), l2["id"].(string)
	// Өөр багш устгаж чадахгүй.
	ot, _ := register(t, srv, "other", "teacher")
	if code, _ := call(t, srv, "DELETE", "/api/courses/"+cid+"/lessons/"+lid1, ot, ""); code != 404 && code != 403 {
		t.Fatalf("бусдын хичээлийг устгах ёсгүй: %d", code)
	}
	code, out := call(t, srv, "DELETE", "/api/courses/"+cid+"/lessons/"+lid1, tt, "")
	if code != 200 || out["deleted_files"].(float64) != 1 {
		t.Fatalf("1 өнчин файл устах ёстой: %d %v", code, out)
	}
	if _, err := st.LessonByID(context.Background(), cid, lid1); err != store.ErrNotFound {
		t.Fatalf("хичээл устаагүй: %v", err)
	}
	if fileExists(only) || !fileExists(shared) {
		t.Fatal("зөвхөн нэг хичээлд байсан файл устаж, хамтын файл үлдэх ёстой")
	}
	if code, _ := call(t, srv, "DELETE", "/api/courses/"+cid+"/lessons/"+lid1, tt, ""); code != 404 {
		t.Fatalf("дахин устгахад 404: %d", code)
	}
	ls, _ := st.LessonsByCourse(context.Background(), cid)
	if len(ls) != 1 || ls[0].ID != lid2 {
		t.Fatalf("нэг хичээл үлдэх ёстой: %+v", ls)
	}
	code, out = call(t, srv, "DELETE", "/api/courses/"+cid+"/lessons/"+lid2, tt, "")
	if code != 200 || out["deleted_files"].(float64) != 1 || fileExists(shared) {
		t.Fatalf("сүүлийн хичээлтэй хамт хамтын файл устах ёстой: %d %v", code, out)
	}
	_ = tid
}

// Дараалсан нээлт: өмнөх хичээлийн бүх асуултад зөв хариулсны дараа л дараагийнх (таймертайгаа) нээгдэнэ;
// багшийн статистикт асуулгын эзэмшилт, суралцагчийн дэлгэрэнгүйд хичээл бүрийн үнэлгээ харагдана.
func TestQuizMasteryUnlock(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Асуулга","price":5000,"published":true,"drip":true}`)
	cid := c["id"].(string)
	id := func(m map[string]any) string { return m["id"].(string) }
	_, l1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","blocks":[
		{"id":"q001","type":"quiz","quiz":{"question":"1+1?","options":["1","2"],"correct":[1]}},
		{"id":"q002","type":"quiz","quiz":{"question":"2+2?","options":["4","5"],"correct":[0]}}]}`)
	_, l2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хоёр","unlock_after_h":0,"blocks":[
		{"id":"q003","type":"quiz","quiz":{"question":"3+3?","options":["6","7"],"correct":[0]}}]}`)
	_, l3 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Гурав","unlock_after_h":24}`)
	s1, uid := register(t, srv, "stud", "student")
	_, en := call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	call(t, srv, "POST", "/api/orders/"+en["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l1), s1, ""); code != 200 { // үзсэн
		t.Fatalf("1-р хичээл нээлттэй байх ёстой: %d", code)
	}
	// Үзсэн ч асуултуудад хариулаагүй → 2 түгжээтэй ("quiz", 2 үлдсэн).
	code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l2), s1, "")
	stt, _ := r["state"].(map[string]any)
	if code != http.StatusLocked || stt["reason"] != "quiz" || stt["quiz_left"].(float64) != 2 {
		t.Fatalf("асуулга дуусаагүй үед 2 түгжээтэй байх ёстой: %d %v", code, r)
	}
	// Нэгийг зөв, нөгөөг буруу → түгжээтэй хэвээр (1 үлдсэн).
	_, a1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+id(l1)+"/quiz/q001", s1, `{"answer":[1],"ms":3000}`)
	if a1["mastered"] != false || a1["quiz_correct"].(float64) != 1 || a1["quiz_total"].(float64) != 2 {
		t.Fatalf("явцын тоо буруу: %v", a1)
	}
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+id(l1)+"/quiz/q002", s1, `{"answer":[1],"ms":2000}`)
	_, acc := call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	if s2 := acc["states"].(map[string]any)[id(l2)].(map[string]any); s2["open"] == true || s2["quiz_left"].(float64) != 1 {
		t.Fatalf("1 үлдсэн байх ёстой: %v", s2)
	}
	// Сүүлийнхийг зөв → эзэмшсэн, 2 нээгдэнэ, quiz_done_at хадгалагдана.
	_, a2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+id(l1)+"/quiz/q002", s1, `{"answer":[0],"ms":4000}`)
	if a2["mastered"] != true {
		t.Fatalf("бүгд зөв болсон: %v", a2)
	}
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l2), s1, ""); code != 200 {
		t.Fatalf("асуулгыг дуусгасны дараа 2 нээгдэх ёстой: %d", code)
	}
	_, acc = call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	if p := acc["progress"].(map[string]any)[id(l1)].(map[string]any); p["quiz_done_at"] == nil {
		t.Fatalf("quiz_done_at алга: %v", p)
	}
	// 3: өмнөх (2) асуулттай тул эхлээд асуулга; бүгдэд зөв хариулмагц 24 цагийн таймер үл хамааран шууд нээгдэнэ.
	if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l3), s1, ""); code != http.StatusLocked || r["state"].(map[string]any)["reason"] != "quiz" {
		t.Fatalf("3 нь 2-ын асуулгаас хамаарна: %d %v", code, r)
	}
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+id(l2)+"/quiz/q003", s1, `{"answer":[0],"ms":2500}`)
	if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l3), s1, ""); code != 200 {
		t.Fatalf("асуулга амжилттай → цаг хамаагүй шууд нээгдэнэ: %d %v", code, r)
	}
	_ = uid
	_ = st
	// Идэвхтэй хугацаа: өмнөх хичээл 10 мин шаарддаг бол асуулга зөв ч хугацаа гүйцээтэл түгжээтэй.
	_, l4 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Дөрөв","active_min":10,"blocks":[{"id":"q004","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]}`)
	_, l5 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Тав"}`)
	call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l3), s1, "")
	call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l4), s1, "")
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+id(l4)+"/quiz/q004", s1, `{"answer":[0],"ms":3000}`)
	if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l5), s1, ""); code != http.StatusLocked || r["state"].(map[string]any)["reason"] != "active" || r["state"].(map[string]any)["active_left"].(float64) != 10 {
		t.Fatalf("идэвхтэй хугацаа гүйцээгүй → active түгжээ: %d %v", code, r)
	}
	_, sess := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+id(l4)+`","kind":"lesson"}`)
	for i := 0; i < 3; i++ { // beat тус бүр дээд тал нь өнгөрсөн хугацаагаар хязгаарлагдана — complete-ээр баталгаажуулна
		call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+sess["session_id"].(string)+`","active":15}`)
	}
	if mem, ok := st.(*store.Memory); ok { // хугацааг дуурайна: "дууслаа" тэмдэглэгдсэн бол хугацаа гүйцсэнд тооцно
		mem.MarkLessonCompleted(context.Background(), uid, cid, id(l4))
		if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l5), s1, ""); code != 200 {
			t.Fatalf("хугацаа гүйцсэн (дууссан) → 5 шууд нээгдэнэ: %d %v", code, r)
		}
		// Асуултгүй, идэвхтэй хугацаатай хичээл: минутаа бүрэн үзсэн бол 7 хоногийн таймер үл хамааран шууд.
		_, l6 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Зургаа","active_min":5}`)
		_, l7 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Долоо","unlock_after_h":168}`)
		call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l6), s1, "")
		if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l7), s1, ""); code != http.StatusLocked || r["state"].(map[string]any)["reason"] != "active" {
			t.Fatalf("минут дутуу → active: %d %v", code, r)
		}
		mem.MarkLessonCompleted(context.Background(), uid, cid, id(l6))
		if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l7), s1, ""); code != 200 {
			t.Fatalf("минутаа гүйцсэн → таймер үл хамааран нээгдэнэ: %d %v", code, r)
		}
	}
	// Багш өөрөө түгжээгүй.
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l3), tt, ""); code != 200 {
		t.Fatal("багшид бүгд нээлттэй")
	}
	// Багшийн статистик: 2 асуулттай хичээл, 2-уулаа эзэмшсэн; анх удаад зөв 2/3 = 67%; 4 оролдлого / 3 асуулт.
	_, an := call(t, srv, "GET", "/api/me/analytics?course="+cid, tt, "")
	sts := an["data"].(map[string]any)["students"].([]any)
	if len(sts) != 1 {
		t.Fatalf("1 суралцагч: %v", an)
	}
	x := sts[0].(map[string]any)
	if x["quiz_lessons"].(float64) != 3 || x["quiz_mastered"].(float64) != 3 || x["quiz_first_try"].(float64) != 75 || x["quiz_questions"].(float64) != 4 {
		t.Fatalf("асуулгын эзэмшилт буруу: lessons=%v mastered=%v first=%v q=%v", x["quiz_lessons"], x["quiz_mastered"], x["quiz_first_try"], x["quiz_questions"])
	}
	tot := an["data"].(map[string]any)["totals"].(map[string]any)
	if tot["quiz_mastered"].(float64) != 3 {
		t.Fatalf("нийт эзэмшилт буруу: %v", tot)
	}
	_, det := call(t, srv, "GET", "/api/me/analytics/students/"+uid+"?course="+cid, tt, "")
	ql := det["quiz_lessons"].([]any)
	if len(ql) != 3 {
		t.Fatalf("хичээл бүрийн асуулгын мөр 2 байх ёстой: %v", ql)
	}
	var one map[string]any
	for _, row := range ql {
		if row.(map[string]any)["lesson_id"] == id(l1) {
			one = row.(map[string]any)
		}
	}
	if one == nil || one["done"] != true || one["attempts"].(float64) != 3 || one["first_try"].(float64) != 1 || one["correct"].(float64) != 2 {
		t.Fatalf("1-р хичээлийн үнэлгээ буруу: %v", one)
	}
	if len(det["quiz_logs"].([]any)) != 5 || det["lesson_titles"].(map[string]any)[id(l1)] != "Нэг" {
		t.Fatalf("лог/нэр буруу: %v", det["lesson_titles"])
	}
}

// Суралцахуйн эрэмбэ: хичээл бүр оноо нэмнэ (эрэмбэ биш), хуулах оролдлоготой хичээлийн оноо тооцогдохгүй; нэгтгэж нэг эрэмбэ.
func TestLearningRanks(t *testing.T) {
	if r := RankFor(0); r.Name != "Оч" || r.Next != 60 || r.Emoji != "✨" || r.Meaning == "" {
		t.Fatalf("эхний эрэмбэ: %+v", r)
	}
	if r := RankFor(420); r.Name != "Зальжин үнэг" || r.NextName != "Алсын шар шувуу" || r.Progress != 13 {
		t.Fatalf("420 оноо: %+v", r)
	}
	if r := RankFor(99999); r.Name != "Ертөнцийг бүтээгч" || r.Next != 0 || r.Progress != 100 || RankFor(6699).Name != "Тэнгэрийн луу" {
		t.Fatalf("дээд эрэмбэ: %+v", r)
	}
	now := time.Now()
	l := &store.Lesson{ID: "l1", Title: "Нэг", ActiveMin: 10, Blocks: []store.Block{{ID: "q001", Type: "quiz", Quiz: &store.Quiz{Question: "?"}}, {ID: "v001", Type: "video", URL: "/files/x/private/a.mp4"}}}
	full := &store.LessonProgress{LessonID: "l1", ViewedAt: now, CompletedAt: &now, Quiz: map[string]bool{"q001": true}, QuizDoneAt: &now}
	good := []*store.StudySession{{LessonID: "l1", Kind: "lesson", ActiveSec: 700, IdleSec: 60, Counts: map[string]int{}}}
	if lr := lessonPoints(l, full, good, true, 100, true); lr.Points != 100 || lr.Disqualified {
		t.Fatalf("төгс хичээл 100 оноо байх ёстой: %+v", lr)
	}
	// Таб солилт хасна.
	tabs := []*store.StudySession{{LessonID: "l1", Kind: "lesson", ActiveSec: 700, Counts: map[string]int{"tab_switch": 2}}}
	if lr := lessonPoints(l, full, tabs, true, 100, true); lr.Points != 90 {
		t.Fatalf("2 таб солилт −10: %+v", lr)
	}
	// Хуулах оролдлого → 0 оноо, тооцогдохгүй.
	cheat := []*store.StudySession{{LessonID: "l1", Kind: "lesson", ActiveSec: 700, Counts: map[string]int{"copy": 1}}}
	if lr := lessonPoints(l, full, cheat, true, 100, true); !lr.Disqualified || lr.Points != 0 {
		t.Fatalf("хуулсан хичээлд эрэмбэ олгох ёсгүй: %+v", lr)
	}
	// Хагас: дуусгаагүй, идэвхтэй хугацаа хагас, асуулга буруу, дүгнэлтгүй, видео 50%.
	half := &store.LessonProgress{LessonID: "l1", ViewedAt: now, Quiz: map[string]bool{"q001": false}}
	part := []*store.StudySession{{LessonID: "l1", Kind: "lesson", ActiveSec: 300, Counts: map[string]int{}}}
	lr := lessonPoints(l, half, part, false, 50, true)
	if lr.Points != 25 { // (5 + 15 + 5) / 100
		t.Fatalf("хагас хичээл: %+v", lr)
	}
	// Асуулга, видеогүй хичээл: 5+10+30+15 = 60-аас хувилна.
	plain := &store.Lesson{ID: "l2", Title: "Хоёр"}
	if lr := lessonPoints(plain, &store.LessonProgress{LessonID: "l2", ViewedAt: now, CompletedAt: &now}, []*store.StudySession{{LessonID: "l2", ActiveSec: 500, IdleSec: 100, Counts: map[string]int{}}}, false, 0, false); lr.Points != 75 {
		t.Fatalf("энгийн хичээл (5+10+30)/60: %+v", lr)
	}

	// Бүтэн урсгал: сурагч хичээл үзэж, асуултад зөв хариулж, дүгнэлт бичнэ → /access-д эрэмбэ; хуулсан хичээл эрэмбэгүй.
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Эрэмбэ","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"blocks":[{"id":"q001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]}`)
	_, l2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хоёр","is_free":true}`)
	lid1, lid2 := l1["id"].(string), l2["id"].(string)
	s1, uid := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid1+"/quiz/q001", s1, `{"answer":[0],"ms":3000}`)
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid1+"/reflect", s1, `{"text":"Энэ хичээлээс олон зүйл сурлаа, маш сайн байлаа."}`)
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid1+"/complete", s1, "")
	// 1-р хичээл: идэвхтэй сесс; 2-р хичээл: хуулах оролдлоготой сесс.
	_, ss1 := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid1+`","kind":"lesson"}`)
	call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+ss1["session_id"].(string)+`","active":600}`)
	_, ss2 := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid2+`","kind":"lesson"}`)
	call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+ss2["session_id"].(string)+`","active":300,"events":[{"type":"copy","detail":"ctrl+c"}]}`)
	_, acc := call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	ranks := acc["ranks"].(map[string]any)
	r1, r2 := ranks[lid1].(map[string]any), ranks[lid2].(map[string]any)
	if r1["points"].(float64) < 90 || r1["disqualified"] == true {
		t.Fatalf("1-р хичээл өндөр эрэмбэтэй байх ёстой: %v", r1)
	}
	if r2["disqualified"] != true || r2["points"].(float64) != 0 || r1["rank"] != nil || r2["rank"] != nil {
		t.Fatalf("хичээлд эрэмбэ олгохгүй, хуулсан хичээлийн оноо тооцогдохгүй: %v %v", r1, r2)
	}
	rank := acc["rank"].(map[string]any)
	if rank["name"] != "Болор хайрга" || rank["cheated"].(float64) != 1 || rank["honest"].(float64) != 1 {
		t.Fatalf("нэгдсэн эрэмбэ: %v", rank)
	}
	// Хуулсан хичээлтэй тул сургалтын интеграцын нэмэлт хаагдсан: оноо = хичээлүүдийн оноо.
	if in := rank["integration"].(map[string]any); in["bonus"].(float64) != 0 || in["lesson_points"] != rank["points"] {
		t.Fatalf("интеграц: %v", rank)
	}
	if tips, _ := rank["tips"].([]any); len(tips) == 0 || !strings.Contains(fmt.Sprint(tips), "хуулах") {
		t.Fatalf("оношилгооны зөвлөмж алга: %v", rank["tips"])
	}
	// Систем өөрөө олгосон: нэгдсэн (бүх сургалтын) эрэмбэ ба суралцагчид мэдэгдэл.
	if tot := acc["rank_total"].(map[string]any); tot["name"] != "Болор хайрга" || acc["rank_awarded"] != true {
		t.Fatalf("нэгдсэн эрэмбэ олгогдоогүй / олгосон дохио алга: %v %v", tot, acc["rank_awarded"])
	}
	_, ns := call(t, srv, "GET", "/api/me/notifications", s1, "")
	if !strings.Contains(fmt.Sprint(ns), "Шинэ эрэмбэ: Болор хайрга") {
		t.Fatalf("эрэмбэ олгосон мэдэгдэл алга: %v", ns)
	}
	call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	_, ns2 := call(t, srv, "GET", "/api/me/notifications", s1, "")
	if strings.Count(fmt.Sprint(ns2), "Шинэ эрэмбэ") != 1 {
		t.Fatalf("давхар мэдэгдэл: %v", ns2)
	}
	// Багшийн дашбоард: суралцагчийн эрэмбэ, дэлгэрэнгүйд хичээл бүрийн эрэмбэ.
	_, an := call(t, srv, "GET", "/api/me/analytics?course="+cid, tt, "")
	x := an["data"].(map[string]any)["students"].([]any)[0].(map[string]any)
	if x["rank"].(map[string]any)["name"] != "Болор хайрга" {
		t.Fatalf("дашбоард дахь эрэмбэ: %v", x["rank"])
	}
	tot := an["data"].(map[string]any)["totals"].(map[string]any)
	if tot["cheated_lessons"].(float64) != 1 || tot["rank_dist"].(map[string]any)["Болор хайрга"].(float64) != 1 {
		t.Fatalf("нийт эрэмбэ: %v", tot)
	}
	_, det := call(t, srv, "GET", "/api/me/analytics/students/"+uid+"?course="+cid, tt, "")
	lrs := det["student"].(map[string]any)["lesson_ranks"].([]any)
	if len(lrs) != 2 {
		t.Fatalf("хичээл бүрийн эрэмбэ 2 байх ёстой: %v", lrs)
	}
}

// MP4 болгосон хуучин WebM: хичээлийн ".webm" холбоос суралцагчид ".mp4" тасалбар болж video/mp4 ирнэ
// (iPhone); сангийн ашиглалт MP4 файлд тоологдоно; MP4-ийг шууд холбосон хичээлийг устгахад хуучин холбоостой
// хичээлийн видео устахгүй.
func TestLegacyWebMLinkServesMP4(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Видео","price":0,"published":true}`)
	cid := c["id"].(string)
	vid := uploadFile(t, srv, tt, "lec.mp4", bytes.Repeat([]byte("v"), 4096)) // тестэд ffmpeg-гүй — шууд .mp4
	legacy := strings.TrimSuffix(vid, ".mp4") + ".webm"
	_, l1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хуучин","is_free":true,"blocks":[{"id":"v1","type":"video","url":"`+legacy+`"}]}`)
	_, l2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Шинэ","is_free":true,"blocks":[{"id":"v2","type":"video","url":"`+vid+`"}]}`)
	s1, _ := register(t, srv, "stud", "student")
	fetch := func() *http.Response {
		_, got := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+l1["id"].(string), s1, "")
		u := got["blocks"].([]any)[0].(map[string]any)["url"].(string)
		if !strings.HasPrefix(u, "/api/media/") || !strings.HasSuffix(u, "/video.mp4") {
			t.Fatalf("хуучин .webm холбоос .mp4 тасалбар болох ёстой: %s", u)
		}
		req, _ := http.NewRequest("GET", srv.URL+u, nil)
		req.Header.Set("Sec-Fetch-Dest", "video")
		req.Header.Set("Range", "bytes=0-99")
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		return res
	}
	if r := fetch(); r.StatusCode != 206 || r.Header.Get("Content-Type") != "video/mp4" {
		t.Fatalf("MP4 ирэх ёстой: %d %v", r.StatusCode, r.Header)
	}
	_, use := call(t, srv, "GET", "/api/me/files/usage", tt, "")
	if us, ok := use[vid].([]any); !ok || len(us) != 2 {
		t.Fatalf("хоёр хичээл MP4 файлд тоологдох ёстой: %v", use)
	}
	if code, _ := call(t, srv, "DELETE", "/api/courses/"+cid+"/lessons/"+l2["id"].(string), tt, ""); code != 200 && code != 204 {
		t.Fatalf("хичээл устгах: %d", code)
	}
	if r := fetch(); r.StatusCode != 206 {
		t.Fatalf("хуучин холбоостой хичээлийн видео устах ёсгүй: %d", r.StatusCode)
	}
}

// Видео холбоос: суралцагчид бодит /files/... зам харагдахгүй (тасалбар), шинэ таб/татагчаар нээхэд 403,
// <video>-оос ирэхэд 200 + Range; багш өөрийн засварт ердийн замыг харна.
func TestMediaTicket(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, tid := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Видео","price":0,"published":true}`)
	cid := c["id"].(string)
	vid := uploadFile(t, srv, tt, "secret-lecture.webm", bytes.Repeat([]byte("v"), 4096))
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"video_url":"`+vid+`","blocks":[{"id":"vid1","type":"video","url":"`+vid+`"}]}`)
	lid := l["id"].(string)
	s1, _ := register(t, srv, "stud", "student")
	_, got := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, s1, "")
	u := got["blocks"].([]any)[0].(map[string]any)["url"].(string)
	if !strings.HasPrefix(u, "/api/media/") || strings.Contains(u, "secret-lecture") || strings.Contains(u, tid) || !strings.HasSuffix(u, "/video.webm") {
		t.Fatalf("суралцагчид бодит зам харагдах ёсгүй: %s", u)
	}
	if vu := got["video_url"].(string); !strings.HasPrefix(vu, "/api/media/") {
		t.Fatalf("хичээлийн видео ч тасалбартай байх ёстой: %s", vu)
	}
	get := func(dest, mode, rng string) *http.Response {
		req, _ := http.NewRequest("GET", srv.URL+u, nil)
		if dest != "" {
			req.Header.Set("Sec-Fetch-Dest", dest)
		}
		if mode != "" {
			req.Header.Set("Sec-Fetch-Mode", mode)
		}
		if rng != "" {
			req.Header.Set("Range", rng)
		}
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		return res
	}
	if r := get("video", "no-cors", "bytes=0-99"); r.StatusCode != 206 || r.Header.Get("Content-Type") != "video/webm" || r.Header.Get("Cache-Control") != "private, max-age=10800" { // тасалбар хэрэглэгчид холбогдсон тул хувийн кэш (media.go)
		t.Fatalf("<video>-оос Range хүсэлт 206 байх ёстой: %d %v", r.StatusCode, r.Header)
	}
	if r := get("document", "navigate", ""); r.StatusCode != 403 {
		t.Fatalf("шинэ таб-д нээхэд 403 байх ёстой: %d", r.StatusCode)
	}
	if r := get("", "", ""); r.StatusCode != 200 { // Sec-Fetch толгойгүй хуучин хөтөч/плеер
		t.Fatalf("толгойгүй хүсэлт 200: %d", r.StatusCode)
	}
	// Тасалбарыг өөрчилбөл хүчингүй.
	bad := strings.Replace(u, "/api/media/", "/api/media/x", 1)
	req, _ := http.NewRequest("GET", srv.URL+bad, nil)
	req.Header.Set("Sec-Fetch-Dest", "video")
	if res, _ := http.DefaultClient.Do(req); res.StatusCode != 403 {
		t.Fatalf("засварласан тасалбар 403: %d", res.StatusCode)
	}
	// Багш өөрийн хичээлийг засахдаа ердийн (гарын үсэгтэй) замыг харна.
	_, mine := call(t, srv, "GET", "/api/me/courses/"+cid, tt, "")
	mu := mine["lessons"].([]any)[0].(map[string]any)["blocks"].([]any)[0].(map[string]any)["url"].(string)
	if !strings.HasPrefix(mu, "/files/") {
		t.Fatalf("багшид /files/ зам байх ёстой: %s", mu)
	}
}

// Даалгавар ба хугацаа: хоцорвол төлбөртэй (402 → төлөөд илгээнэ), хаалттай (423), төлбөргүй;
// суралцагч хариу илгээж, багш дүгнэж, хоёр тал мэдэгдэл авна.
func TestAssignmentAndDueFlow(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Даалгавар","price":0,"published":true}`)
	cid := c["id"].(string)
	past, future := time.Now().Add(-time.Hour).UTC().Format(time.RFC3339), time.Now().Add(48*time.Hour).UTC().Format(time.RFC3339)
	// Буруу: хоцорвол төлбөртэй гэсэн ч төлбөргүй; шалгалт+даалгавар давхар.
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","is_free":true,"assignment":{"due":{"at":"`+past+`","late":"paid","late_fee":0}}}`); code != 400 {
		t.Fatal("төлбөргүй 'paid' бодлого татгалзагдах ёстой")
	}
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","is_free":true,"assignment":{"due":{}},"exam":{"pass_pct":50},"blocks":[{"id":"q001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]}`); code != 400 {
		t.Fatal("шалгалт ба даалгавар давхар байж болохгүй")
	}
	code, la := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Эссэ","is_free":true,"blocks":[{"id":"t001","type":"text","text":"500 үгтэй эссэ бич"}],"assignment":{"due":{"at":"`+past+`","late":"paid","late_fee":2000},"max_score":50,"allow_files":true}}`)
	if code != 201 || la["assignment"].(map[string]any)["max_score"].(float64) != 50 || la["assignment"].(map[string]any)["allow_files"] != false {
		t.Fatalf("даалгавар үүссэнгүй: %d %v", code, la)
	}
	lid := la["id"].(string)
	s1, uid := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	// Хугацаа хоцорсон → 402, due.need_pay.
	code, r := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/submit", s1, `{"text":"Миний эссэ"}`)
	if code != http.StatusPaymentRequired || r["due"].(map[string]any)["need_pay"] != true {
		t.Fatalf("хоцорсон бол 402 байх ёстой: %d %v", code, r)
	}
	_, info := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid+"/assignment", s1, "")
	if d := info["due"].(map[string]any); d["late"] != true || d["fee"].(float64) != 2000 || info["submission"] != nil {
		t.Fatalf("даалгаврын мэдээлэл: %v", info)
	}
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/complete", s1, ""); code != 409 {
		t.Fatal("хариу илгээгээгүй бол дуусгаж болохгүй")
	}
	// Хоцролтын төлбөр → захиалга → dev-pay → нээгдэнэ.
	code, lp := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/late-pay", s1, "")
	if code != 201 || lp["order"].(map[string]any)["amount"].(float64) != 2000 || lp["order"].(map[string]any)["kind"] != "late" {
		t.Fatalf("хоцролтын захиалга: %d %v", code, lp)
	}
	call(t, srv, "POST", "/api/orders/"+lp["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	_, lp2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/late-pay", s1, "")
	if lp2["unlocked"] != true {
		t.Fatalf("төлсний дараа нээлттэй байх ёстой: %v", lp2)
	}
	// Файл илгээхгүй: multipart-аар файл явуулбал 400; текст + холбоос multipart → 200 (хоцорсон).
	send := func(withFile bool) (int, map[string]any) {
		var buf bytes.Buffer
		mw := multipart.NewWriter(&buf)
		_ = mw.WriteField("text", "Миний эссэ: хоцорсон ч илгээлээ.")
		_ = mw.WriteField("links", "https://docs.google.com/esse\nhttps://youtu.be/abc")
		if withFile {
			fw, _ := mw.CreateFormFile("file", "esse.txt")
			fw.Write([]byte("эссэ…"))
		}
		mw.Close()
		req, _ := http.NewRequest("POST", srv.URL+"/api/courses/"+cid+"/lessons/"+lid+"/submit", &buf)
		req.Header.Set("Content-Type", mw.FormDataContentType())
		req.Header.Set("Authorization", "Bearer "+s1)
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		var sr map[string]any
		_ = json.NewDecoder(res.Body).Decode(&sr)
		return res.StatusCode, sr
	}
	if code, sr := send(true); code != 400 {
		t.Fatalf("файл илгээхгүй байх ёстой: %d %v", code, sr)
	}
	code, sr := send(false)
	sub, _ := sr["submission"].(map[string]any)
	if code != 200 || sub["late"] != true || len(sub["links"].([]any)) != 2 || len(sub["files"].([]any)) != 0 {
		t.Fatalf("текст+холбоостой илгээлт: %d %v", code, sr)
	}
	_, acc := call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	if acc["progress"].(map[string]any)[lid].(map[string]any)["completed_at"] == nil {
		t.Fatal("илгээсэн даалгавар дууссан гэж тэмдэглэгдэх ёстой")
	}
	_, tn := call(t, srv, "GET", "/api/me/notifications", tt, "")
	if !strings.Contains(fmt.Sprint(tn), "Даалгаврын хариу ирлээ") {
		t.Fatalf("багшид мэдэгдэл алга: %v", tn)
	}
	// Багш хариунуудыг харж дүгнэнэ; хязгаараас их оноо татгалзана.
	_, subs := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid+"/submissions", tt, "")
	if len(subs["submissions"].([]any)) != 1 {
		t.Fatalf("1 хариу: %v", subs)
	}
	if code, _ := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+lid+"/submissions/"+uid, tt, `{"score":80}`); code != 400 {
		t.Fatal("дээд оноо 50-аас их байж болохгүй")
	}
	if code, _ := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+lid+"/submissions/"+uid, s1, `{"score":10}`); code != 403 {
		t.Fatal("суралцагч дүгнэж болохгүй")
	}
	code, g := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+lid+"/submissions/"+uid, tt, `{"score":42,"feedback":"Сайн, гэхдээ дүгнэлт сул"}`)
	if code != 200 || g["score"].(float64) != 42 {
		t.Fatalf("дүгнэлт: %d %v", code, g)
	}
	_, info = call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid+"/assignment", s1, "")
	if sm := info["submission"].(map[string]any); sm["score"].(float64) != 42 || sm["feedback"] != "Сайн, гэхдээ дүгнэлт сул" {
		t.Fatalf("суралцагчид дүн харагдахгүй байна: %v", sm)
	}
	// Хэрэглээ хэмжүүр: үнэлгээ 42/50 = 84% (70%) + илгээсэн 1/1 (30%) = 89.
	_, an := call(t, srv, "GET", "/api/me/analytics?course="+cid, tt, "")
	var stu map[string]any
	for _, x := range an["data"].(map[string]any)["students"].([]any) {
		if m := x.(map[string]any); m["user_id"] == uid {
			stu = m
		}
	}
	if stu == nil || stu["assign_graded"].(float64) != 1 || stu["assign_pct"].(float64) != 84 || stu["dims"].([]any)[3].(float64) != 89 {
		t.Fatalf("хэрэглээ хэмжүүр: %v", stu)
	}
	_, sn := call(t, srv, "GET", "/api/me/notifications", s1, "")
	if !strings.Contains(fmt.Sprint(sn), "Даалгавар дүгнэгдлээ: 42/50") {
		t.Fatalf("суралцагчид дүнгийн мэдэгдэл алга: %v", sn)
	}

	// Шалгалт: хугацаа дууссан + хаалттай → 423; төлбөргүй → эхэлнэ; ирээдүйн хугацаа → эхэлнэ.
	q := `"blocks":[{"id":"q001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]`
	_, e1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хаалттай","is_free":true,`+q+`,"exam":{"pass_pct":50,"due":{"at":"`+past+`","late":"closed"}}}`)
	if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+e1["id"].(string)+"/exam/start", s1, ""); code != http.StatusLocked || r["due"].(map[string]any)["closed"] != true {
		t.Fatalf("хаалттай шалгалт 423: %d %v", code, r)
	}
	_, e2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Төлбөргүй","is_free":true,`+q+`,"exam":{"pass_pct":50,"due":{"at":"`+past+`","late":"free"}}}`)
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+e2["id"].(string)+"/exam/start", s1, ""); code != 200 && code != 201 {
		t.Fatalf("төлбөргүй хоцролт: шалгалт эхлэх ёстой: %d", code)
	}
	_, e3 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Төлбөртэй","is_free":true,`+q+`,"exam":{"pass_pct":50,"due":{"at":"`+past+`","late":"paid","late_fee":1000}}}`)
	eid := e3["id"].(string)
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+eid+"/exam/start", s1, ""); code != http.StatusPaymentRequired {
		t.Fatalf("хоцорсон төлбөртэй шалгалт 402: %d", code)
	}
	_, ei := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+eid+"/exam", s1, "")
	if ei["due"].(map[string]any)["need_pay"] != true {
		t.Fatalf("шалгалтын мэдээлэлд хоцролт харагдах ёстой: %v", ei["due"])
	}
	_, o := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+eid+"/late-pay", s1, "")
	call(t, srv, "POST", "/api/orders/"+o["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+eid+"/exam/start", s1, ""); code != 200 && code != 201 {
		t.Fatalf("төлсний дараа шалгалт эхлэх ёстой: %d", code)
	}
	// Багшид хугацаа хамаарахгүй; ирээдүйн хугацаатай даалгаварт хоцролт байхгүй.
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+e1["id"].(string)+"/exam/start", tt, ""); code != 200 && code != 201 {
		t.Fatal("багшид хаалттай шалгалт ч нээлттэй")
	}
	_, lb := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Ирээдүй","is_free":true,"assignment":{"resubmit":true,"due":{"at":"`+future+`","late":"closed"}}}`)
	if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lb["id"].(string)+"/submit", s1, `{"text":"цагтаа"}`); code != 200 || r["submission"].(map[string]any)["late"] != false {
		t.Fatalf("цагтаа илгээсэн: %d %v", code, r)
	}
	// Хоосон хариу → 400; буруу холбоос → 400; зөв холбоос хадгалагдана.
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lb["id"].(string)+"/submit", s1, `{"text":"   "}`); code != 400 {
		t.Fatal("хоосон хариу татгалзагдана")
	}
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lb["id"].(string)+"/submit", s1, `{"links":["javascript:alert(1)"]}`); code != 400 {
		t.Fatal("буруу холбоос татгалзагдана")
	}
	code, lr := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lb["id"].(string)+"/submit", s1, `{"text":"Миний ажил","links":["https://docs.google.com/x","https://github.com/me/repo"]}`)
	if ls, _ := lr["submission"].(map[string]any)["links"].([]any); code != 200 || len(ls) != 2 {
		t.Fatalf("холбоостой хариу: %d %v", code, lr)
	}
	// Эхлэх цаг болоогүй шалгалт → 423 (not_started); багшид нээлттэй.
	_, e4 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Маргааш","is_free":true,`+q+`,"exam":{"pass_pct":50,"due":{"start_at":"`+future+`"}}}`)
	if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+e4["id"].(string)+"/exam/start", s1, ""); code != http.StatusLocked || r["due"].(map[string]any)["not_started"] != true {
		t.Fatalf("эхлээгүй шалгалт 423: %d %v", code, r)
	}
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","is_free":true,`+q+`,"exam":{"pass_pct":50,"due":{"start_at":"`+future+`","at":"`+past+`"}}}`); code != 400 {
		t.Fatal("дуусах цаг эхлэхээс өмнө байж болохгүй")
	}
	// Шууд төлбөртэй шалгалт (оролцооны төлбөр 1500): 402 → fee захиалга → төлөөд эхэлнэ.
	_, e5 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Төлбөртэй шалгалт","is_free":true,`+q+`,"exam":{"pass_pct":50,"due":{"fee":1500}}}`)
	pid := e5["id"].(string)
	code, r = call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+pid+"/exam/start", s1, "")
	if code != http.StatusPaymentRequired || r["due"].(map[string]any)["need_entry"] != true || r["due"].(map[string]any)["fee"].(float64) != 1500 {
		t.Fatalf("оролцооны төлбөр 402: %d %v", code, r)
	}
	_, fo := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+pid+"/late-pay", s1, "")
	if fo["order"].(map[string]any)["kind"] != "fee" || fo["order"].(map[string]any)["amount"].(float64) != 1500 {
		t.Fatalf("fee захиалга: %v", fo)
	}
	call(t, srv, "POST", "/api/orders/"+fo["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+pid+"/exam/start", s1, ""); code != 200 && code != 201 {
		t.Fatalf("төлсний дараа шалгалт эхлэх ёстой: %d", code)
	}
	// Оролцоо + хоцролт хоёулаа дутуу → нэг захиалгаар нийлбэр (late), төлөхөд хоёулаа нээгдэнэ.
	_, e6 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хоёр төлбөр","is_free":true,`+q+`,"exam":{"pass_pct":50,"due":{"at":"`+past+`","late":"paid","late_fee":1000,"fee":2000}}}`)
	_, bo := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+e6["id"].(string)+"/late-pay", s1, "")
	if bo["order"].(map[string]any)["kind"] != "late" || bo["order"].(map[string]any)["amount"].(float64) != 3000 {
		t.Fatalf("нийлбэр захиалга 3000 байх ёстой: %v", bo)
	}
	call(t, srv, "POST", "/api/orders/"+bo["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+e6["id"].(string)+"/exam/start", s1, ""); code != 200 && code != 201 {
		t.Fatalf("хоёр төлбөрөө төлсний дараа эхлэх ёстой: %d", code)
	}
	// Суралцагчийн өөрийн хуудас: даалгавар дүнтэйгээ, эрэмбэ харагдана.
	_, home := call(t, srv, "GET", "/api/me/home", s1, "")
	tasks := home["tasks"].([]any)
	var mine map[string]any
	for _, x := range tasks {
		if m := x.(map[string]any); m["lesson_id"] == lid {
			mine = m
		}
	}
	if mine == nil || mine["status"] != "graded" || mine["score"].(float64) != 42 || mine["kind"] != "assignment" || mine["due"].(map[string]any)["late"] != true {
		t.Fatalf("өөрийн хуудсанд даалгаврын дүн алга: %v", mine)
	}
	if home["rank"] == nil || home["rank"].(map[string]any)["name"] == "" {
		t.Fatalf("өөрийн хуудсанд эрэмбэ алга: %v", home["rank"])
	}
	// Хөтөлбөрт даалгаврын мэдээлэл олон нийтэд харагдана (хугацаа).
	_, pc := call(t, srv, "GET", "/api/courses/"+cid, s1, "")
	found := false
	for _, pl := range pc["lessons"].([]any) {
		if m := pl.(map[string]any); m["id"] == lid && m["assignment"] != nil {
			found = true
		}
	}
	if !found {
		t.Fatalf("нийтийн хөтөлбөрт даалгавар алга: %v", pc["lessons"])
	}
}

// Хэлэлцүүлэг: лайк, сэтгэгдэл, хариу, устгах; хаалттай хичээлд 409; мэдэгдэл; багшийн жагсаалтад тоо.
func TestDiscussion(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Хэлэлцүүлэг","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"discussion":true,"blocks":[{"id":"t001","type":"text","text":"x"}]}`)
	_, l2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хаалттай","is_free":true,"discussion":false}`)
	lid, lid2 := l["id"].(string), l2["id"].(string)
	if l["discussion"] != true || l2["discussion"] != false {
		t.Fatalf("хэлэлцүүлгийн тохиргоо хадгалагдаагүй: %v %v", l["discussion"], l2["discussion"])
	}
	s1, _ := register(t, srv, "stud", "student")
	s2, _ := register(t, srv, "stud2", "student")
	for _, tok := range []string{s1, s2} {
		call(t, srv, "POST", "/api/courses/"+cid+"/enroll", tok, "")
	}
	base := "/api/courses/" + cid + "/lessons/" + lid
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid2+"/discussion", s1, ""); code != 409 {
		t.Fatalf("хаалттай хичээлд хэлэлцүүлэг 409: %d", code)
	}
	if code, _ := call(t, srv, "POST", base+"/discussion", s1, `{"body":""}`); code != 400 {
		t.Fatal("хоосон сэтгэгдэл татгалзагдана")
	}
	code, c1 := call(t, srv, "POST", base+"/discussion", s1, `{"body":"Энэ томьёог яаж гаргах вэ?"}`)
	if code != 201 {
		t.Fatalf("сэтгэгдэл: %d %v", code, c1)
	}
	if code, _ := call(t, srv, "POST", base+"/discussion", s1, `{"body":"давхар"}`); code != 429 {
		t.Fatalf("5 секундэд нэг сэтгэгдэл: %d", code)
	}
	// Багш хариулна (багшид хурдны хязгаар тус бүрт тул ок), өөр суралцагч хариуны хариу → эх сэтгэгдэлд очно.
	code, r1 := call(t, srv, "POST", base+"/discussion", tt, `{"body":"Ингэж гаргана…","parent_id":"`+c1["id"].(string)+`"}`)
	if code != 201 || r1["parent_id"] != c1["id"] {
		t.Fatalf("багшийн хариу: %d %v", code, r1)
	}
	code, r2 := call(t, srv, "POST", base+"/discussion", s2, `{"body":"Би ч ойлголоо","parent_id":"`+r1["id"].(string)+`"}`)
	if code != 201 || r2["parent_id"] != c1["id"] {
		t.Fatalf("хариуны хариу эх сэтгэгдэлд очих ёстой: %d %v", code, r2)
	}
	// Лайк: хичээл ба сэтгэгдэл, давтахад буцна.
	_, lk := call(t, srv, "POST", base+"/like", s1, `{"target":"lesson"}`)
	if lk["liked"] != true || lk["likes"].(float64) != 1 {
		t.Fatalf("хичээлийн лайк: %v", lk)
	}
	call(t, srv, "POST", base+"/like", s2, `{"target":"lesson"}`)
	_, lk2 := call(t, srv, "POST", base+"/like", s1, `{"target":"lesson"}`)
	if lk2["liked"] != false || lk2["likes"].(float64) != 1 {
		t.Fatalf("лайк буцаах: %v", lk2)
	}
	call(t, srv, "POST", base+"/like", s2, `{"target":"comment","id":"`+c1["id"].(string)+`"}`)
	if code, _ := call(t, srv, "POST", base+"/like", s2, `{"target":"comment","id":"nope"}`); code != 404 {
		t.Fatal("байхгүй сэтгэгдэлд лайк 404")
	}
	_, d := call(t, srv, "GET", base+"/discussion", s2, "")
	top := d["comments"].([]any)
	if d["count"].(float64) != 3 || d["likes"].(float64) != 1 || d["liked"] != true || len(top) != 1 {
		t.Fatalf("хэлэлцүүлгийн нэгтгэл: %v", d)
	}
	first := top[0].(map[string]any)
	reps := first["replies"].([]any)
	if first["likes"].(float64) != 1 || first["liked"] != true || len(reps) != 2 || reps[0].(map[string]any)["teacher"] != true || first["can_delete"] != false {
		t.Fatalf("сэтгэгдлийн харагдац: %v", first)
	}
	// Устгах: бусдынхыг болохгүй, өөрийнхөө болно, багш хэнийхийг ч.
	if code, _ := call(t, srv, "DELETE", base+"/discussion/"+c1["id"].(string), s2, ""); code != 403 {
		t.Fatal("бусдын сэтгэгдлийг устгаж болохгүй")
	}
	if code, _ := call(t, srv, "DELETE", base+"/discussion/"+r2["id"].(string), s2, ""); code != 204 {
		t.Fatal("өөрийн сэтгэгдлээ устгана")
	}
	if code, _ := call(t, srv, "DELETE", base+"/discussion/"+c1["id"].(string), tt, ""); code != 204 {
		t.Fatal("багш устгана")
	}
	_, d = call(t, srv, "GET", base+"/discussion", s1, "")
	if d["count"].(float64) != 1 { // багшийн хариу (эцэггүй болсон) л үлдэнэ
		t.Fatalf("устгасны дараа: %v", d["count"])
	}
	// Мэдэгдэл: багшид сэтгэгдэл, суралцагчид хариу.
	_, tn := call(t, srv, "GET", "/api/me/notifications", tt, "")
	if !strings.Contains(fmt.Sprint(tn), "томьёог") {
		t.Fatalf("багшид сэтгэгдлийн мэдэгдэл алга: %v", tn)
	}
	_, sn := call(t, srv, "GET", "/api/me/notifications", s1, "")
	if !strings.Contains(fmt.Sprint(sn), "танд хариуллаа") {
		t.Fatalf("суралцагчид хариуны мэдэгдэл алга: %v", sn)
	}
	// Багшийн жагсаалтад сэтгэгдлийн тоо; нийтийн хөтөлбөрт discussion тэмдэг.
	_, mine := call(t, srv, "GET", "/api/me/courses/"+cid, tt, "")
	if mine["comments"].(map[string]any)[lid].(float64) != 1 {
		t.Fatalf("сэтгэгдлийн тоо: %v", mine["comments"])
	}
	_, pc := call(t, srv, "GET", "/api/courses/"+cid, s1, "")
	if pc["lessons"].([]any)[0].(map[string]any)["discussion"] != true {
		t.Fatalf("нийтийн хөтөлбөрт discussion алга: %v", pc["lessons"].([]any)[0])
	}
	// Элсээгүй хүн төлбөртэй хичээлийн хэлэлцүүлэгт орохгүй.
	_, pc2 := call(t, srv, "POST", "/api/courses", tt, `{"title":"Төлбөртэй","price":5000,"published":true}`)
	_, pl := call(t, srv, "POST", "/api/courses/"+pc2["id"].(string)+"/lessons", tt, `{"title":"Нууц","discussion":true}`)
	s3, _ := register(t, srv, "outsider", "student")
	if code, _ := call(t, srv, "GET", "/api/courses/"+pc2["id"].(string)+"/lessons/"+pl["id"].(string)+"/discussion", s3, ""); code != 402 && code != 403 {
		t.Fatalf("эрхгүй хүнд хэлэлцүүлэг хаалттай: %d", code)
	}
}

// Чат (Messenger маягийн): хариулах (quote), реакц (toggle/солих), уншсан тэмдэг, бичиж байна.
func TestChatReactionsRepliesReads(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	s1, _ := register(t, srv, "stud", "student")
	_, d := call(t, srv, "POST", "/api/teachers/teach/chat", s1, "")
	conv := d["conversation"].(map[string]any)["id"].(string)
	_, m1 := call(t, srv, "POST", "/api/chat/"+conv+"/messages", s1, `{"body":"Багшаа, 3-р бодлого хэцүү байна"}`)
	// Хариу: quote бөглөгдөнө; байхгүй мессежид 404.
	code, m2 := call(t, srv, "POST", "/api/chat/"+conv+"/messages", tt, `{"body":"Ингэж бод: эхлээд…","reply_to":"`+m1["id"].(string)+`"}`)
	if code != 201 || m2["reply_to"] != m1["id"] || m2["reply_body"] != "Багшаа, 3-р бодлого хэцүү байна" || m2["reply_name"] == "" {
		t.Fatalf("хариу: %d %v", code, m2)
	}
	if code, _ := call(t, srv, "POST", "/api/chat/"+conv+"/messages", tt, `{"body":"x","reply_to":"nope"}`); code != 404 {
		t.Fatal("байхгүй мессежид хариулахад 404")
	}
	// Реакц: нэмэх, солих, ижилийг дахин дарахад хасах; зөвшөөрөгдөөгүй эможи 400.
	if code, _ := call(t, srv, "POST", "/api/chat/"+conv+"/react", s1, `{"message_id":"`+m2["id"].(string)+`","emoji":"🦄"}`); code != 400 {
		t.Fatal("зөвшөөрөгдөөгүй реакц 400")
	}
	_, r1 := call(t, srv, "POST", "/api/chat/"+conv+"/react", s1, `{"message_id":"`+m2["id"].(string)+`","emoji":"👍"}`)
	if r1["mine"] != "👍" || len(r1["reactions"].(map[string]any)["👍"].([]any)) != 1 {
		t.Fatalf("реакц нэмэх: %v", r1)
	}
	_, r2 := call(t, srv, "POST", "/api/chat/"+conv+"/react", s1, `{"message_id":"`+m2["id"].(string)+`","emoji":"❤️"}`)
	if rx := r2["reactions"].(map[string]any); rx["👍"] != nil || len(rx["❤️"].([]any)) != 1 {
		t.Fatalf("реакц солих: %v", r2)
	}
	call(t, srv, "POST", "/api/chat/"+conv+"/react", tt, `{"message_id":"`+m2["id"].(string)+`","emoji":"❤️"}`)
	_, r3 := call(t, srv, "POST", "/api/chat/"+conv+"/react", s1, `{"message_id":"`+m2["id"].(string)+`","emoji":"❤️"}`)
	if rx := r3["reactions"].(map[string]any); r3["mine"] != "" || len(rx["❤️"].([]any)) != 1 {
		t.Fatalf("ижил реакц дахин дарахад хасагдана (багшийнх үлдэнэ): %v", r3)
	}
	// Уншсан: суралцагч багшийн хариуг үзлээ → жагсаалтад reads.
	if code, _ := call(t, srv, "POST", "/api/chat/"+conv+"/read", s1, `{"message_id":"`+m2["id"].(string)+`"}`); code != 204 {
		t.Fatal("уншсан тэмдэг 204")
	}
	if code, _ := call(t, srv, "POST", "/api/chat/"+conv+"/typing", tt, `{}`); code != 204 {
		t.Fatal("бичиж байна 204")
	}
	_, lst := call(t, srv, "GET", "/api/chat/"+conv+"/messages", tt, "")
	msgs := lst["messages"].([]any)
	if len(msgs) != 2 || lst["me_key"] == "" {
		t.Fatalf("жагсаалт: %v", lst)
	}
	last := msgs[1].(map[string]any)
	if last["reply_to"] != m1["id"] || len(last["reactions"].(map[string]any)["❤️"].([]any)) != 1 {
		t.Fatalf("жагсаалтад quote/реакц алга: %v", last)
	}
	reads := lst["reads"].(map[string]any)
	found := false
	for k, v := range reads {
		if strings.HasPrefix(k, "u:") && k != lst["me_key"] && v == m2["id"] {
			found = true
		}
	}
	if !found {
		t.Fatalf("суралцагчийн уншсан тэмдэг алга: %v", reads)
	}
	// Зураг илгээх: зөвхөн зураг; хавсралттай мессеж гарын үсэгтэй URL-тай ирнэ; хуурамч зам → 400.
	up := func(name string, data []byte) (int, map[string]any) {
		var buf bytes.Buffer
		mw := multipart.NewWriter(&buf)
		fw, _ := mw.CreateFormFile("file", name)
		fw.Write(data)
		mw.Close()
		req, _ := http.NewRequest("POST", srv.URL+"/api/chat/"+conv+"/upload", &buf)
		req.Header.Set("Content-Type", mw.FormDataContentType())
		req.Header.Set("Authorization", "Bearer "+s1)
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		var out map[string]any
		_ = json.NewDecoder(res.Body).Decode(&out)
		return res.StatusCode, out
	}
	if code, _ := up("virus.exe", []byte("x")); code != 400 {
		t.Fatal("зураг биш файл татгалзагдана")
	}
	var pngBuf bytes.Buffer
	_ = png.Encode(&pngBuf, image.NewRGBA(image.Rect(0, 0, 2, 2)))
	code, u := up("photo.png", pngBuf.Bytes())
	if code != 201 || !strings.Contains(u["path"].(string), "__chat_") {
		t.Fatalf("зураг хуулах: %d %v", code, u)
	}
	code, im := call(t, srv, "POST", "/api/chat/"+conv+"/messages", s1, `{"body":"","attachment":"`+u["path"].(string)+`"}`)
	if code != 201 || im["body"] != "📷 Зураг" || !strings.Contains(im["attachment_url"].(string), "sig=") {
		t.Fatalf("зурагтай мессеж: %d %v", code, im)
	}
	if code, _ := call(t, srv, "POST", "/api/chat/"+conv+"/messages", s1, `{"body":"x","attachment":"/files/other/private/ab__chat_x.png"}`); code != 400 {
		t.Fatal("өөр багшийн зам татгалзагдана")
	}
	_, lst2 := call(t, srv, "GET", "/api/chat/"+conv+"/messages", tt, "")
	ms2 := lst2["messages"].([]any)
	if last := ms2[len(ms2)-1].(map[string]any); !strings.Contains(last["attachment_url"].(string), "/files/") {
		t.Fatalf("жагсаалтад хавсралтын URL алга: %v", last)
	}
	// Стикер — энгийн текст (::sticker::🎉) тул сервер хэвийн хадгална.
	if code, _ := call(t, srv, "POST", "/api/chat/"+conv+"/messages", tt, `{"body":"::sticker::🎉"}`); code != 201 {
		t.Fatal("стикер илгээгдэнэ")
	}
	// Засах/устгах: өөрийнхөө засна, бусдынхыг засахгүй; багш суралцагчийнхыг устгана; устгасан нь "deleted".
	if code, _ := call(t, srv, "PUT", "/api/chat/"+conv+"/messages/"+m1["id"].(string), tt, `{"body":"x"}`); code != 403 {
		t.Fatal("бусдын мессежийг засахгүй")
	}
	code, em := call(t, srv, "PUT", "/api/chat/"+conv+"/messages/"+m1["id"].(string), s1, `{"body":"Багшаа, 3-р бодлого (засав)"}`)
	if code != 200 || em["edited"] != true || em["body"] != "Багшаа, 3-р бодлого (засав)" {
		t.Fatalf("засах: %d %v", code, em)
	}
	_, lst3 := call(t, srv, "GET", "/api/chat/"+conv+"/messages", tt, "")
	if first := lst3["messages"].([]any)[0].(map[string]any); first["body"] != "Багшаа, 3-р бодлого (засав)" || first["edited"] != true {
		t.Fatalf("засвар жагсаалтад тусаагүй: %v", first)
	}
	if code, _ := call(t, srv, "DELETE", "/api/chat/"+conv+"/messages/"+m2["id"].(string), s1, ""); code != 403 {
		t.Fatal("суралцагч багшийн мессежийг устгахгүй")
	}
	if code, _ := call(t, srv, "DELETE", "/api/chat/"+conv+"/messages/"+m1["id"].(string), tt, ""); code != 204 {
		t.Fatal("багш суралцагчийн мессежийг устгана")
	}
	_, lst4 := call(t, srv, "GET", "/api/chat/"+conv+"/messages", s1, "")
	if first := lst4["messages"].([]any)[0].(map[string]any); first["deleted"] != true || first["body"] != "" {
		t.Fatalf("устгасан мессеж: %v", first)
	}
	if code, _ := call(t, srv, "PUT", "/api/chat/"+conv+"/messages/"+m1["id"].(string), s1, `{"body":"дахин"}`); code != 403 {
		t.Fatal("устгасныг засахгүй")
	}
	// Гадны хүн реакц дарж чадахгүй.
	s3, _ := register(t, srv, "outsider", "student")
	if code, _ := call(t, srv, "POST", "/api/chat/"+conv+"/react", s3, `{"message_id":"`+m2["id"].(string)+`","emoji":"👍"}`); code != 404 {
		t.Fatal("гадны хүнд яриа олдохгүй")
	}
}

// Ангийн найзууд: нэг багшид дагасан сурагчид хоорондоо харагдаж, хувийн яриа нээж, бүлэг үүсгэнэ;
// өөр багшийн сурагч харагдахгүй, нэвтрэхгүй.
func TestClassmatesDMAndTeam(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c1 := call(t, srv, "POST", "/api/courses", tt, `{"title":"Математик","price":0,"published":true}`)
	_, c2 := call(t, srv, "POST", "/api/courses", tt, `{"title":"Физик","price":0,"published":true}`)
	ot, _ := register(t, srv, "other", "teacher")
	_, c3 := call(t, srv, "POST", "/api/courses", ot, `{"title":"Хими","price":0,"published":true}`)
	a, aid := register(t, srv, "anu", "student")
	b, bid := register(t, srv, "bat", "student")
	d, did := register(t, srv, "dorj", "student")
	call(t, srv, "POST", "/api/courses/"+c1["id"].(string)+"/enroll", a, "")
	call(t, srv, "POST", "/api/courses/"+c2["id"].(string)+"/enroll", b, "") // өөр сургалт, ижил багш → найз
	call(t, srv, "POST", "/api/courses/"+c3["id"].(string)+"/enroll", d, "") // өөр багш → найз биш
	var list []any
	_, raw := rawCall(t, srv, "GET", "/api/me/classmates", a, nil)
	_ = json.Unmarshal(raw, &list)
	if len(list) != 1 || list[0].(map[string]any)["user"].(map[string]any)["id"] != bid || list[0].(map[string]any)["via"] == "" {
		t.Fatalf("ангийн найз зөвхөн Бат байх ёстой: %s", raw)
	}
	// Хувийн яриа: найзтай болно, бусадтай 403, өөртэйгөө 400.
	if code, _ := call(t, srv, "POST", "/api/me/dm/"+did, a, ""); code != 403 {
		t.Fatal("өөр багшийн сурагчтай чатлахгүй")
	}
	if code, _ := call(t, srv, "POST", "/api/me/dm/"+aid, a, ""); code != 400 {
		t.Fatal("өөртэйгөө чатлахгүй")
	}
	code, dm := call(t, srv, "POST", "/api/me/dm/"+bid, a, "")
	if code != 200 || dm["conversation"].(map[string]any)["kind"] != "dm" {
		t.Fatalf("хувийн яриа: %d %v", code, dm)
	}
	conv := dm["conversation"].(map[string]any)["id"].(string)
	// Нөгөө талаас нээхэд ижил яриа.
	_, dm2 := call(t, srv, "POST", "/api/me/dm/"+aid, b, "")
	if dm2["conversation"].(map[string]any)["id"] != conv {
		t.Fatal("хоёр талаас нэг л яриа байх ёстой")
	}
	if code, _ := call(t, srv, "POST", "/api/chat/"+conv+"/messages", a, `{"body":"Сайн уу Бат!"}`); code != 201 {
		t.Fatal("Ану бичнэ")
	}
	if code, _ := call(t, srv, "POST", "/api/chat/"+conv+"/messages", b, `{"body":"Сайн, Ану!"}`); code != 201 {
		t.Fatal("Бат бичнэ")
	}
	if code, _ := call(t, srv, "GET", "/api/chat/"+conv+"/messages", d, ""); code != 404 {
		t.Fatal("гадны хүн яриаг харахгүй")
	}
	_, lst := call(t, srv, "GET", "/api/chat/"+conv+"/messages", b, "")
	if len(lst["messages"].([]any)) != 2 || lst["me"] != "visitor" {
		t.Fatalf("Батын харагдац: %v", lst)
	}
	_, nb := call(t, srv, "GET", "/api/me/notifications", b, "")
	if !strings.Contains(fmt.Sprint(nb), "танд бичлээ") {
		t.Fatalf("Батад мэдэгдэл алга: %v", nb)
	}
	// Бүлэг: зөвхөн найзуудаар; гадны хүнийг нэмэхэд 403.
	if code, _ := call(t, srv, "POST", "/api/me/teams", a, `{"title":"Баг","members":["`+did+`"]}`); code != 403 {
		t.Fatal("гадны хүнийг бүлэгт нэмэхгүй")
	}
	if code, _ := call(t, srv, "POST", "/api/me/teams", a, `{"title":"Б","members":["`+bid+`"]}`); code != 400 {
		t.Fatal("богино нэр татгалзагдана")
	}
	code, tm := call(t, srv, "POST", "/api/me/teams", a, `{"title":"Математикийн баг","members":["`+bid+`"]}`)
	if code != 201 || tm["conversation"].(map[string]any)["kind"] != "team" {
		t.Fatalf("бүлэг үүсгэх: %d %v", code, tm)
	}
	team := tm["conversation"].(map[string]any)["id"].(string)
	if code, _ := call(t, srv, "POST", "/api/chat/"+team+"/messages", b, `{"body":"Баг маань!"}`); code != 201 {
		t.Fatal("гишүүн бичнэ")
	}
	if code, _ := call(t, srv, "POST", "/api/chat/"+team+"/messages", d, `{"body":"x"}`); code != 404 {
		t.Fatal("гишүүн биш бичихгүй")
	}
	_, na := call(t, srv, "GET", "/api/me/notifications", a, "")
	if !strings.Contains(fmt.Sprint(na), "бүлэгт бичлээ") {
		t.Fatalf("бүлгийн мэдэгдэл алга: %v", na)
	}
	// Нүүрний чат жагсаалтад хувийн яриа (нөгөө талын нэртэй) ба бүлэг гарна.
	_, home := call(t, srv, "GET", "/api/me/home", b, "")
	kinds := map[string]string{}
	for _, x := range home["chats"].([]any) {
		m := x.(map[string]any)
		kinds[m["kind"].(string)] = m["title"].(string)
	}
	if kinds["dm"] == "" || kinds["team"] != "Математикийн баг" {
		t.Fatalf("нүүрний чат жагсаалт: %v", kinds)
	}
	// Найзын жагсаалтад нээсэн ярианы ID орно.
	_, raw2 := rawCall(t, srv, "GET", "/api/me/classmates", a, nil)
	_ = json.Unmarshal(raw2, &list)
	if list[0].(map[string]any)["conv_id"] != conv {
		t.Fatalf("conv_id алга: %s", raw2)
	}
}

// Хичээл хэзээ нээгдэх — багшийн гараар сонгох нөхцөлүүд.
func TestUnlockRules(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	mem, _ := st.(*store.Memory)
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Дүрэм","price":0,"published":true,"drip":true}`)
	cid := c["id"].(string)
	id := func(m map[string]any) string { return m["id"].(string) }
	q := `"blocks":[{"id":"q001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]`
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","price":1000,"unlock_rule":"magic"}`); code != 400 {
		t.Fatal("буруу нөхцөл татгалзагдана")
	}
	_, a := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"A","price":1000,"active_min":5,`+q+`}`)
	_, bView := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"B","price":1000,"unlock_rule":"view","unlock_after_h":24}`)
	_ = bView
	s1, uid := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	buy := func(l map[string]any) {
		_, o := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+id(l)+"/buy", s1, "")
		call(t, srv, "POST", "/api/orders/"+o["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	}
	buy(a)
	buy(bView)
	reason := func(l map[string]any) string {
		code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(l), s1, "")
		if code == 200 {
			return "open"
		}
		return r["state"].(map[string]any)["reason"].(string)
	}
	call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+id(a), s1, "")
	// view + 24 цаг: асуулт зөв ч хугацаа болоогүй тул timer.
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+id(a)+"/quiz/q001", s1, `{"answer":[0]}`)
	if r := reason(bView); r != "timer" {
		t.Fatalf("view+24ц → timer: %s", r)
	}
	if mem != nil {
		mem.BackdateProgress(uid, id(a), 25*time.Hour)
		if r := reason(bView); r != "open" {
			t.Fatalf("24ц өнгөрсөн → open: %s", r)
		}
	}
	// Дүрэм бүрийг өмнөх хичээл A-аас хамааруулан солин шалгана (B-г засна).
	set := func(rule string, h int) {
		code, r := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+id(bView), tt, fmt.Sprintf(`{"title":"B","price":1000,"unlock_rule":%q,"unlock_after_h":%d}`, rule, h))
		if code != 200 {
			t.Fatalf("засвар %s: %d %v", rule, code, r)
		}
	}
	set("quiz", 720) // асуулт зөв → хугацаа үл хамааран шууд
	if r := reason(bView); r != "open" {
		t.Fatalf("quiz → open (таймер хамаагүй): %s", r)
	}
	set("active", 720) // 5 мин дутуу
	if r := reason(bView); r != "active" {
		t.Fatalf("active → active: %s", r)
	}
	set("quiz_active", 0)
	if r := reason(bView); r != "active" {
		t.Fatalf("quiz_active (минут дутуу) → active: %s", r)
	}
	set("complete", 0)
	if r := reason(bView); r != "complete" {
		t.Fatalf("complete → complete: %s", r)
	}
	set("manual", 0)
	if r := reason(bView); r != "manual" {
		t.Fatalf("manual → manual: %s", r)
	}
	// Дууссан → active, quiz_active, complete нээгдэнэ.
	if mem != nil {
		mem.MarkLessonCompleted(context.Background(), uid, cid, id(a))
		for _, rule := range []string{"active", "quiz_active", "complete", "exam"} {
			set(rule, 0)
			if r := reason(bView); r != "open" {
				t.Fatalf("%s (дууссан) → open: %s", rule, r)
			}
		}
	}
	// Багш "Шууд нээлттэй" (always_open) → manual ч нээгдэнэ.
	code, _ := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+id(bView), tt, `{"title":"B","price":1000,"unlock_rule":"manual","always_open":true}`)
	if code != 200 || reason(bView) != "open" {
		t.Fatal("manual + багш нээсэн → open")
	}
	_, pc := call(t, srv, "GET", "/api/courses/"+cid, s1, "")
	if pc["lessons"].([]any)[1].(map[string]any)["unlock_rule"] != "manual" {
		t.Fatalf("нийтийн хөтөлбөрт unlock_rule алга")
	}
}

// Сануулгын хязгаар: багш тоог тохируулна; хэтэрвэл (auto_block) хичээлд орохгүй, багшид "blocked"
// мэдэгдэл очиж, багш дахин нээнэ. Суралцагч өөрөө teacher_unblock илгээж чадахгүй.
func TestWarningLimitBlock(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	if code, _ := call(t, srv, "POST", "/api/courses", tt, `{"title":"x","price":0,"max_warnings":99}`); code != 400 {
		t.Fatal("сануулгын тоо 1-20")
	}
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Хяналт","price":0,"published":true,"max_warnings":5,"block_minutes":-1}`)
	cid := c["id"].(string)
	if c["max_warnings"].(float64) != 5 {
		t.Fatalf("тохиргоо хадгалагдаагүй: %v", c)
	}
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true}`)
	lid := l["id"].(string)
	s1, uid := register(t, srv, "stud", "student")
	_, acc := call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	if acc["max_warnings"].(float64) != 5 {
		t.Fatalf("access-д max_warnings алга: %v", acc["max_warnings"])
	}
	_, ss := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid+`","kind":"lesson"}`)
	sid := ss["session_id"].(string)
	if ss["policy"].(map[string]any)["max_warn"].(float64) != 5 {
		t.Fatalf("policy max_warn: %v", ss["policy"])
	}
	// Суралцагч хуурамч teacher_unblock илгээх → үл тооцогдоно.
	call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+sid+`","active":5,"events":[{"type":"teacher_unblock","detail":"хуурамч"}]}`)
	// 5 дахь сануулгаар зогсов.
	call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+sid+`","active":5,"events":[{"type":"auto_block","detail":"5 удаа хичээлээс гарсан"}],"end":"auto_block"}`)
	if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, s1, ""); code != http.StatusLocked || r["blocked"] == nil {
		t.Fatalf("хаагдсан хичээлд орохгүй: %d %v", code, r)
	}
	if code, _ := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid+`","kind":"lesson"}`); code != http.StatusLocked {
		t.Fatalf("хаагдсан хичээлд сесс нээхгүй: %d", code)
	}
	// Хаагдсан ч үзсэн хичээлийнхээ дүгнэлтийг бичиж болно (хяналт зогсоосны дараа дүгнэлтийн цонх гардаг).
	if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/reflect", s1, `{"text":"Хяналтын горимын тухай ойлголоо"}`); code != 200 {
		t.Fatalf("хаагдсан хичээлд дүгнэлт хадгалагдах ёстой: %d %v", code, r)
	}
	_, acc = call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	if b := acc["blocks"].(map[string]any)[lid]; b == nil || b.(map[string]any)["until"] != nil {
		t.Fatalf("access.blocks (багш нээтэл): %v", acc["blocks"])
	}
	// Багш хичээлдээ орж чадна.
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, tt, ""); code != 200 {
		t.Fatal("багш хоригдохгүй")
	}
	// Багшид улаан "blocked" мэдэгдэл, линк нь unblock:<uid>:<lid>.
	_, ns := call(t, srv, "GET", "/api/me/notifications", tt, "")
	found := false
	for _, x := range ns["items"].([]any) {
		n := x.(map[string]any)
		if n["type"] == "blocked" && n["link"] == "unblock:"+uid+":"+lid && strings.Contains(n["title"].(string), "«Нэг»") {
			found = true
		}
	}
	if !found {
		t.Fatalf("багшид хаагдсан мэдэгдэл алга: %v", ns["items"])
	}
	// Суралцагч өөрөө нээж чадахгүй (багшийн эрх).
	if code, _ := call(t, srv, "POST", "/api/me/students/"+uid+"/unblock", s1, `{"lesson_id":"`+lid+`"}`); code != 403 {
		t.Fatalf("суралцагч нээхгүй: %d", code)
	}
	// Багш дахин нээнэ → орно, суралцагчид мэдэгдэл; нээлттэй хуудас нь WebSocket-оор шууд шинэчлэгдэнэ.
	ws1 := wsWait(t, srv, s1)
	code, r := call(t, srv, "POST", "/api/me/students/"+uid+"/unblock", tt, `{"lesson_id":"`+lid+`"}`)
	if code != 200 || r["unblocked"].(float64) != 1 {
		t.Fatalf("багш нээх: %d %v", code, r)
	}
	if ev := ws1("lesson_unblocked"); !strings.Contains(fmt.Sprint(ev["lessons"]), lid) || !strings.Contains(fmt.Sprint(ev["lessons"]), cid) {
		t.Fatalf("суралцагчийн хуудас шууд нээгдэх үйл явдал: %v", ev)
	}
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, s1, ""); code != 200 {
		t.Fatal("нээсний дараа орно")
	}
	_, sn := call(t, srv, "GET", "/api/me/notifications", s1, "")
	if !strings.Contains(fmt.Sprint(sn), "дахин нээлээ") {
		t.Fatalf("суралцагчид мэдэгдэл алга: %v", sn)
	}
	// Дахин нээх нь давтагдахгүй (0).
	_, r = call(t, srv, "POST", "/api/me/students/"+uid+"/unblock", tt, `{"lesson_id":"`+lid+`"}`)
	if r["unblocked"].(float64) != 0 {
		t.Fatalf("давхар нээлт: %v", r)
	}
	// block_minutes > 0: until тодорхойлогдоно (давтан тул 2 дахин: 10 мин → 20 мин).
	call(t, srv, "PUT", "/api/courses/"+cid, tt, `{"title":"Хяналт","price":0,"published":true,"max_warnings":5,"block_minutes":10}`)
	_, ss2 := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid+`","kind":"lesson"}`)
	call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+ss2["session_id"].(string)+`","active":5,"events":[{"type":"auto_block","detail":"дахин"}],"end":"auto_block"}`)
	_, acc = call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	b2, _ := acc["blocks"].(map[string]any)[lid].(map[string]any)
	if b2 == nil || b2["until"] == nil || b2["count"].(float64) != 2 {
		t.Fatalf("10 минутын хориг until-тэй, 2 дахь удаа: %v", acc["blocks"])
	}
	at, _ := time.Parse(time.RFC3339Nano, b2["at"].(string))
	until, _ := time.Parse(time.RFC3339Nano, b2["until"].(string))
	if d := until.Sub(at); d != 20*time.Minute {
		t.Fatalf("давтан хоригт хугацаа 2 дахин (20 мин) байх ёстой: %v", d)
	}
}

// Хаагдсан шалгалт: шинэ оролдлого өгөхгүй (423); багш улаан товчоор нээвэл нэмэлт оролдлоготой дахин өгнө;
// эсвэл тохируулсан минут өнгөрөхөд автоматаар.
func TestExamTerminatedBlock(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Шалгалт","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Эцсийн шалгалт","is_free":true,"exam":{"pass_pct":50,"attempts":1},"blocks":[{"id":"q001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]}`)
	lid := l["id"].(string)
	s1, uid := register(t, srv, "stud", "student")
	base := "/api/courses/" + cid + "/lessons/" + lid + "/exam"
	_, a := call(t, srv, "POST", base+"/start", s1, "")
	aid := a["attempt"].(map[string]any)["id"].(string)
	if code, r := call(t, srv, "POST", base+"/submit", s1, `{"attempt_id":"`+aid+`","answers":{},"terminate":"tab_switch"}`); code != 200 {
		t.Fatalf("зөрчлөөр хаах: %d %v", code, r)
	}
	if code, r := call(t, srv, "POST", base+"/start", s1, ""); code != http.StatusLocked {
		t.Fatalf("хаагдсан шалгалт шууд дахин эхлэхгүй (423): %d %v", code, r)
	}
	_, ns := call(t, srv, "GET", "/api/me/notifications", tt, "")
	if !strings.Contains(fmt.Sprint(ns), "шалгалт хаагдсан") || !strings.Contains(fmt.Sprint(ns), "unblock:"+uid+":"+lid) {
		t.Fatalf("багшид улаан товчтой мэдэгдэл алга: %v", ns)
	}
	if code, r := call(t, srv, "POST", "/api/me/students/"+uid+"/unblock", tt, `{"lesson_id":"`+lid+`"}`); code != 200 || r["unblocked"].(float64) != 1 {
		t.Fatalf("багш нээх: %d %v", code, r)
	}
	_, info := call(t, srv, "GET", base, s1, "")
	if info["left"].(float64) != 1 {
		t.Fatalf("нэмэлт 1 оролдлого олгогдох ёстой: %v", info["left"])
	}
	if code, r := call(t, srv, "POST", base+"/start", s1, ""); code != 200 && code != 201 {
		t.Fatalf("нээсний дараа дахин эхэлнэ: %d %v", code, r)
	}
}

// Багш шалгалтыг гараар дахин нээнэ: хориг дууссан/байхгүй ч (оролдлого дууссан) +1 оролдлого олгож, суралцагчид мэдэгдэнэ.
func TestTeacherReopenExam(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	other, _ := register(t, srv, "other", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Шалгалт","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Эцсийн шалгалт","is_free":true,"exam":{"pass_pct":50,"attempts":1},"blocks":[{"id":"q001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]}`)
	lid := l["id"].(string)
	s1, uid := register(t, srv, "stud", "student")
	_, uid2 := register(t, srv, "stud2", "student")
	base := "/api/courses/" + cid + "/lessons/" + lid + "/exam"
	_, a := call(t, srv, "POST", base+"/start", s1, "")
	aid := a["attempt"].(map[string]any)["id"].(string)
	if code, r := call(t, srv, "POST", base+"/submit", s1, `{"attempt_id":"`+aid+`","answers":{}}`); code != 200 || r["passed"] == true {
		t.Fatalf("ердийн журмаар унах: %d %v", code, r)
	}
	if code, _ := call(t, srv, "POST", base+"/start", s1, ""); code != http.StatusConflict {
		t.Fatalf("оролдлого дууссан (409): %d", code)
	}
	// Өөр багш, өөр хичээлийг нээж чадахгүй.
	if code, _ := call(t, srv, "POST", "/api/me/students/"+uid+"/unblock", other, `{"lesson_id":"`+lid+`"}`); code != 404 {
		t.Fatalf("өөр багшийн шалгалт: %d", code)
	}
	// Оролдлого хийгээгүй хэрэглэгчид нээх зүйл алга — мэдэгдэл ч явахгүй.
	if code, r := call(t, srv, "POST", "/api/me/students/"+uid2+"/unblock", tt, `{"lesson_id":"`+lid+`"}`); code != 200 || r["unblocked"].(float64) != 0 {
		t.Fatalf("оролдлогогүй суралцагч: %d %v", code, r)
	}
	// Хориг байхгүй ч багш гараар нээнэ.
	code, r := call(t, srv, "POST", "/api/me/students/"+uid+"/unblock", tt, `{"lesson_id":"`+lid+`"}`)
	if code != 200 || r["unblocked"].(float64) != 1 || r["exam"] != true {
		t.Fatalf("багш шалгалтыг дахин нээх: %d %v", code, r)
	}
	_, ns := call(t, srv, "GET", "/api/me/notifications", s1, "")
	if !strings.Contains(fmt.Sprint(ns), "шалгалтыг тань дахин нээлээ") || !strings.Contains(fmt.Sprint(ns), "/c/"+cid+"#l="+lid) {
		t.Fatalf("суралцагчид шалгалт нээгдсэн мэдэгдэл (холбоостой) очно: %v", ns)
	}
	_, info := call(t, srv, "GET", base, s1, "")
	if info["left"].(float64) != 1 {
		t.Fatalf("нэмэлт 1 оролдлого: %v", info["left"])
	}
	if code, r := call(t, srv, "POST", base+"/start", s1, ""); code != 200 && code != 201 {
		t.Fatalf("нээсний дараа дахин эхэлнэ: %d %v", code, r)
	}
	// Шинжилгээнд шалгалтын мөр хичээлийн нэртэй (багш эндээс дахин нээнэ).
	_, d := call(t, srv, "GET", "/api/me/analytics/students/"+uid, tt, "")
	if titles, _ := d["lesson_titles"].(map[string]any); titles[lid] != "Эцсийн шалгалт" {
		t.Fatalf("шалгалтын хичээлийн нэр: %v", d["lesson_titles"])
	}
}

// HTML embed блок: хадгалагдана, хэмжээ шалгагдана.
func TestEmbedBlock(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Embed","price":0,"published":true}`)
	cid := c["id"].(string)
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","is_free":true,"blocks":[{"id":"emb1","type":"embed","text":"  "}]}`); code != 400 {
		t.Fatal("хоосон embed татгалзагдана")
	}
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"x","is_free":true,"blocks":[{"id":"emb1","type":"embed","text":"<b>x</b>","height":5000}]}`); code != 400 {
		t.Fatal("хэт өндөр татгалзагдана")
	}
	code, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Desmos","is_free":true,"blocks":[{"id":"emb1","type":"embed","text":"<iframe src=\"https://www.desmos.com/calculator\"></iframe>"}]}`)
	b := l["blocks"].([]any)[0].(map[string]any)
	if code != 201 || b["type"] != "embed" || b["height"].(float64) != 420 || !strings.Contains(b["text"].(string), "desmos") {
		t.Fatalf("embed хадгалагдсангүй: %d %v", code, l)
	}
}

// Гадаад видео холбоос суралцагчид харагдахгүй: YouTube/Vimeo → кодолсон ID, бусад mp4 → proxy тасалбар;
// дотоод хаяг руу proxy хийхийг хориглоно (SSRF).
func TestExternalVideoHidden(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Гадаад","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"blocks":[
		{"id":"ytb1","type":"video","url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ"},
		{"id":"vmo1","type":"video","url":"https://vimeo.com/76979871"},
		{"id":"mp41","type":"video","url":"https://127.0.0.1/secret/lecture.mp4"}]}`)
	lid := l["id"].(string)
	s1, _ := register(t, srv, "stud", "student")
	_, got := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, s1, "")
	raw := fmt.Sprint(got)
	for _, leak := range []string{"youtube.com", "dQw4w9WgXcQ", "vimeo.com", "76979871", "127.0.0.1", "lecture.mp4"} {
		if strings.Contains(raw, leak) {
			t.Fatalf("суралцагчид холбоос задарсан (%s): %s", leak, raw)
		}
	}
	bs := got["blocks"].([]any)
	yt, vm, mp := bs[0].(map[string]any)["url"].(string), bs[1].(map[string]any)["url"].(string), bs[2].(map[string]any)["url"].(string)
	if !strings.HasPrefix(yt, "yt:") || !strings.HasPrefix(vm, "vm:") || !strings.HasPrefix(mp, "/api/media/") {
		t.Fatalf("хэлбэр буруу: %s %s %s", yt, vm, mp)
	}
	if obfuscate("dQw4w9WgXcQ") != yt[3:] {
		t.Fatal("YouTube ID кодлол")
	}
	// Proxy: дотоод хаяг руу хандахгүй (502); хуудас болгон нээхэд 403.
	req, _ := http.NewRequest("GET", srv.URL+mp, nil)
	req.Header.Set("Sec-Fetch-Dest", "video")
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != http.StatusBadGateway {
		t.Fatalf("SSRF хамгаалалт: дотоод хаяг 502 байх ёстой: %d", res.StatusCode)
	}
	req, _ = http.NewRequest("GET", srv.URL+mp, nil)
	req.Header.Set("Sec-Fetch-Dest", "document")
	req.Header.Set("Sec-Fetch-Mode", "navigate")
	res, _ = http.DefaultClient.Do(req)
	res.Body.Close()
	if res.StatusCode != 403 {
		t.Fatalf("шинэ таб-д нээхэд 403: %d", res.StatusCode)
	}
	// Багш өөрийн засварт жинхэнэ холбоосыг харна.
	_, mine := call(t, srv, "GET", "/api/me/courses/"+cid, tt, "")
	if !strings.Contains(fmt.Sprint(mine), "dQw4w9WgXcQ") {
		t.Fatal("багшид жинхэнэ холбоос харагдах ёстой")
	}
}

// "Сүүлийн үйл явдал" 20-оор хуудаслагдаж, курсороор давхардалгүй, бүгдийг дамжина.
func TestAnalyticsEventsPaging(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Лог","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true}`)
	lid := l["id"].(string)
	s1, _ := register(t, srv, "stud", "student")
	_, ss := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid+`","kind":"lesson"}`)
	sid := ss["session_id"].(string)
	for i := 0; i < 9; i++ { // цохилт бүрт 5 → нийт 45 үйл явдал
		evs := strings.Repeat(`{"type":"copy","detail":"x"},`, 5)
		call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+sid+`","active":1,"events":[`+strings.TrimSuffix(evs, ",")+`]}`)
	}
	if code, _ := call(t, srv, "GET", "/api/me/analytics/events", s1, ""); code != http.StatusForbidden && code != http.StatusUnauthorized {
		t.Fatalf("сурагч багшийн лог харахгүй: %d", code)
	}
	seen, pages, cur := map[string]bool{}, 0, ""
	for {
		code, r := call(t, srv, "GET", "/api/me/analytics/events?course="+cid+cur, tt, "")
		if code != 200 {
			t.Fatalf("events: %d %v", code, r)
		}
		pages++
		evs := r["events"].([]any)
		if len(evs) > 20 {
			t.Fatalf("хуудас 20-оос их: %d", len(evs))
		}
		for _, e := range evs {
			id := e.(map[string]any)["id"].(string)
			if seen[id] {
				t.Fatalf("давхардсан: %s", id)
			}
			seen[id] = true
		}
		if r["more"] != true {
			break
		}
		cur = "&before_at=" + url.QueryEscape(r["next_at"].(string)) + "&before_id=" + r["next_id"].(string)
		if pages > 10 {
			t.Fatal("төгсгөлгүй")
		}
	}
	if len(seen) != 45 || pages != 3 {
		t.Fatalf("нийт %d үйл явдал, %d хуудас (45, 3 байх ёстой)", len(seen), pages)
	}
	if code, _ := call(t, srv, "GET", "/api/me/analytics/events?before_at=bad", tt, ""); code != 400 {
		t.Fatal("буруу курсор 400")
	}
}

// Нэгдсэн эрэмбэ: хичээлд эрэмбэ олгохгүй; бүлэг, сургалтын бүх хичээлийг шударгаар дуусгавал интеграцын нэмэлт.
func TestRankIntegration(t *testing.T) {
	now := time.Now()
	lessons := []store.Lesson{{ID: "a1", Section: "А"}, {ID: "a2", Section: "А"}, {ID: "b1", Section: "Б"}}
	e := newRankEvidence()
	for _, l := range lessons {
		e.addSession(&store.StudySession{LessonID: l.ID, Kind: "lesson", ActiveSec: 600, Counts: map[string]int{}})
	}
	done := func(ids ...string) map[string]store.LessonProgress {
		m := map[string]store.LessonProgress{}
		for _, id := range ids {
			m[id] = store.LessonProgress{LessonID: id, ViewedAt: now, CompletedAt: &now}
		}
		return m
	}
	// «А» бүлэг бүтэн: +2×10; сургалт дутуу тул зөвлөмж.
	ranks, ri := computeRanks(lessons, done("a1", "a2"), e)
	in := ri.Integration
	if len(ranks) != 3 || in.Sections != 1 || in.SectionsAll != 2 || in.Bonus != 20 || in.Courses != 0 || ri.Points != in.LessonPoints+20 {
		t.Fatalf("бүлгийн интеграц: %+v", ri)
	}
	if !strings.Contains(strings.Join(ri.Tips, "|"), "бүх 3 хичээлийг дуусгавал") {
		t.Fatalf("сургалтын интеграцын зөвлөмж алга: %v", ri.Tips)
	}
	// Бүгд дууссан: 2 бүлэг (+30) + сургалт (+3×20).
	_, ri = computeRanks(lessons, done("a1", "a2", "b1"), e)
	if in := ri.Integration; in.Sections != 2 || in.Courses != 1 || in.Bonus != 90 || ri.Points != in.LessonPoints+90 {
		t.Fatalf("бүтэн интеграц: %+v", ri)
	}
	// Нэг хичээлд хуулах оролдлого → тэр бүлэг, сургалтын нэмэлт хаагдана.
	e.addSession(&store.StudySession{LessonID: "a2", Kind: "lesson", Counts: map[string]int{"copy": 1}})
	_, ri = computeRanks(lessons, done("a1", "a2", "b1"), e)
	if in := ri.Integration; in.Sections != 1 || in.Courses != 0 || in.Bonus != 10 || ri.Cheated != 1 {
		t.Fatalf("хуулсан бол интеграц хаагдана: %+v %+v", in, ri)
	}
	// Бүх сургалтын эрэмбэ: оноо нь сургалтуудын дундаж, интеграцын задаргаа нийлбэр.
	m := mergeRanks(nil, []RankInfo{ri, ri}, []string{"Х", "Ү"})
	if m.Points != ri.Points || !m.Average || m.Integration.Bonus != 20 || m.Integration.CoursesAll != 2 || m.Name != RankFor(m.Points).Name {
		t.Fatalf("нэгтгэл: %+v", m)
	}
}

// Нэгдсэн эрэмбэ: элсээгүй сургалтын үнэгүй хичээлээр авсан оноо ч "Миний хэсэг"-ийн эрэмбэд нэгтгэгдэж,
// систем олгосон нийт оноотой ижил байна.
func TestIntegratedRankAllCourses(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	mk := func(title string) (string, string) {
		_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"`+title+`","price":0,"published":true}`)
		cid := c["id"].(string)
		_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хичээл","is_free":true}`)
		return cid, l["id"].(string)
	}
	ca, la := mk("А")
	cb, lb := mk("Б")
	s1, _ := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+ca+"/enroll", s1, "")
	study := func(cid, lid string) {
		_, ss := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid+`","kind":"lesson"}`)
		call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+ss["session_id"].(string)+`","active":120}`)
		call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/complete", s1, "")
	}
	study(ca, la)
	study(cb, lb) // «Б»-д элсээгүй, зөвхөн үнэгүй хичээл үзсэн
	call(t, srv, "GET", "/api/courses/"+ca+"/access", s1, "")
	_, acc := call(t, srv, "GET", "/api/courses/"+cb+"/access", s1, "")
	if in := acc["rank"].(map[string]any)["integration"].(map[string]any); in["courses"].(float64) != 1 || in["bonus"].(float64) != 20 {
		t.Fatalf("1 хичээлтэй сургалтыг бүтэн дуусгасан интеграц +20: %v", in)
	}
	total := acc["rank_total"].(map[string]any)["points"].(float64)
	_, home := call(t, srv, "GET", "/api/me/home", s1, "")
	rk := home["rank"].(map[string]any)
	if rk["points"].(float64) != total || len(home["course_ranks"].([]any)) != 2 || rk["integration"].(map[string]any)["courses"].(float64) != 2 {
		t.Fatalf("Миний хэсгийн эрэмбэ (%v) олгосон нийт оноотой (%v) ижил, 2 сургалт нэгтгэсэн байх ёстой: %v", rk["points"], total, rk)
	}
}

// Төлбөртэй шууд хичээл: багш үнэ тавина; Meet холбоос зөвхөн багш болон худалдаж авсан хүнд
// (үнэгүй сургалтад элссэн ч), "элссэн хүнд үнэгүй" сонголттой бол элссэн хүнд.
func TestPaidMeeting(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	ctx := context.Background()
	tt, tid := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Шууд","price":0,"published":true}`)
	cid := c["id"].(string)
	soon := time.Now().Add(2 * time.Hour)
	const url = "https://meet.google.com/abc-defg-hij"
	m := &store.Meeting{TeacherID: tid, CourseID: cid, Title: "Давтлага", StartsAt: soon, DurationMin: 60, MeetURL: url}
	solo := &store.Meeting{TeacherID: tid, Title: "Уулзалт", StartsAt: soon, DurationMin: 30, MeetURL: "https://meet.google.com/solo"}
	for _, x := range []*store.Meeting{m, solo} {
		if err := st.CreateMeeting(ctx, x); err != nil {
			t.Fatal(err)
		}
	}
	// Үнэ: сургалтгүй уулзалтад болохгүй, өөр багш өөрчилж чадахгүй, сөрөг үнэгүй.
	if code, _ := call(t, srv, "PUT", "/api/me/meetings/"+solo.ID, tt, `{"price":5000}`); code != 400 {
		t.Fatalf("сургалтгүй төлбөртэй шууд хичээл: %d", code)
	}
	t2, _ := register(t, srv, "other", "teacher")
	if code, _ := call(t, srv, "PUT", "/api/me/meetings/"+m.ID, t2, `{"price":5000}`); code != 404 {
		t.Fatalf("өөр багш: %d", code)
	}
	if code, _ := call(t, srv, "PUT", "/api/me/meetings/"+m.ID, tt, `{"price":-1}`); code != 400 {
		t.Fatal("сөрөг үнэ")
	}
	if code, r := call(t, srv, "PUT", "/api/me/meetings/"+m.ID, tt, `{"price":15000}`); code != 200 || r["price"].(float64) != 15000 {
		t.Fatalf("үнэ тавих: %d %v", code, r)
	}
	// Үнэгүй сургалтад элссэн ч, зочинд ч холбоос харагдахгүй; үнэ харагдана.
	s1, _ := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	first := func(tok string) map[string]any {
		_, d := call(t, srv, "GET", "/api/courses/"+cid+"/meetings", tok, "")
		return d["meetings"].([]any)[0].(map[string]any)
	}
	if mm := first(s1); mm["meet_url"] != nil || mm["access"] != false || mm["price"].(float64) != 15000 {
		t.Fatalf("худалдаж аваагүй хүнд холбоос задарлаа: %v", mm)
	}
	if mm := first(""); mm["meet_url"] != nil {
		t.Fatalf("зочинд холбоос задарлаа: %v", mm)
	}
	if mm := first(tt); mm["meet_url"] != url {
		t.Fatalf("багш өөрийн холбоосыг харна: %v", mm)
	}
	_, home := call(t, srv, "GET", "/api/me/home", s1, "")
	if hm := home["meetings"].([]any)[0].(map[string]any); hm["meet_url"] != nil || hm["price"].(float64) != 15000 {
		t.Fatalf("нүүр самбарт холбоос задарлаа: %v", hm)
	}
	// Худалдаж авах → нэг л захиалга → төлбөр → холбоос нээгдэнэ.
	code, b := call(t, srv, "POST", "/api/meetings/"+m.ID+"/buy", s1, "")
	if code != 201 || b["order"].(map[string]any)["amount"].(float64) != 15000 || b["order"].(map[string]any)["kind"] != "meeting" {
		t.Fatalf("захиалга: %d %v", code, b)
	}
	oid := b["order"].(map[string]any)["id"].(string)
	if _, b2 := call(t, srv, "POST", "/api/meetings/"+m.ID+"/buy", s1, ""); b2["order"].(map[string]any)["id"] != oid {
		t.Fatalf("давхар захиалга: %v", b2)
	}
	if code, _ := call(t, srv, "POST", "/api/orders/"+oid+"/dev-pay", s1, ""); code != 200 {
		t.Fatalf("төлбөр: %d", code)
	}
	if mm := first(s1); mm["meet_url"] != url || mm["access"] != true || mm["bought"] != true {
		t.Fatalf("төлсний дараа холбоос нээгдэх ёстой: %v", mm)
	}
	if _, b := call(t, srv, "POST", "/api/meetings/"+m.ID+"/buy", s1, ""); b["unlocked"] != true || b["meet_url"] != url {
		t.Fatalf("худалдаж авсан бол шууд нээлттэй: %v", b)
	}
	_, home = call(t, srv, "GET", "/api/me/home", s1, "")
	if hm := home["meetings"].([]any)[0].(map[string]any); hm["meet_url"] != url || hm["bought"] != true {
		t.Fatalf("нүүр самбарт нээгдэх ёстой: %v", hm)
	}
	// Багш: худалдаж авсан хүний тоо, борлуулалтын мэдэгдэл; сурагчид бүртгэгдсэн мэдэгдэл.
	_, mine := callList(t, srv, "GET", "/api/me/meetings", tt)
	for _, x := range mine {
		if mm := x.(map[string]any); mm["id"] == m.ID && mm["buyers"].(float64) != 1 {
			t.Fatalf("худалдаж авсан тоо: %v", mm)
		}
	}
	_, tn := callList(t, srv, "GET", "/api/me/notifications", tt)
	_, sn := callList(t, srv, "GET", "/api/me/notifications", s1)
	if !strings.Contains(fmt.Sprint(tn), "Шууд хичээл зарагдлаа") || !strings.Contains(fmt.Sprint(sn), "Шууд хичээлд бүртгэгдлээ") {
		t.Fatalf("мэдэгдэл: %v | %v", tn, sn)
	}
	// "Элссэн хүнд үнэгүй": өөр элссэн сурагч худалдаж авалгүй нэгдэнэ; элсээгүй хүн худалдаж авах ёстой.
	call(t, srv, "PUT", "/api/me/meetings/"+m.ID, tt, `{"price":15000,"members_free":true}`)
	s2, _ := register(t, srv, "stud2", "student")
	if mm := first(s2); mm["meet_url"] != nil {
		t.Fatalf("элсээгүй хүнд холбоос: %v", mm)
	}
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s2, "")
	if mm := first(s2); mm["meet_url"] != url {
		t.Fatalf("элссэн хүнд үнэгүй байх ёстой: %v", mm)
	}
	// Үнэгүй болговол: үнэгүй сургалтын шууд хичээл хүн бүрт нээлттэй, худалдан авалт хэрэггүй.
	call(t, srv, "PUT", "/api/me/meetings/"+m.ID, tt, `{"price":0}`)
	s3, _ := register(t, srv, "stud3", "student")
	if code, b := call(t, srv, "POST", "/api/meetings/"+m.ID+"/buy", s3, ""); code != 200 || b["unlocked"] != true {
		t.Fatalf("үнэгүй шууд хичээл нээлттэй: %d %v", code, b)
	}
}

// Хичээлийн баримт (PowerPoint, Word, Excel, PDF): суралцагчид бодит зам биш, тасалбар; хичээл дотроос
// (fetch) уншигдана, шинэ таб/хаягийн мөрөөс (татах) нээгдэхгүй. Багш зөвшөөрсөн файл л татагдана.
func TestLessonDocsProtected(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, tid := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Баримт","price":0,"published":true}`)
	cid := c["id"].(string)
	ppt := uploadFile(t, srv, tt, "secret-slides.pptx", bytes.Repeat([]byte("p"), 2048))
	xls := uploadFile(t, srv, tt, "grades.xlsx", bytes.Repeat([]byte("x"), 2048))
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"blocks":[`+
		`{"id":"f001","type":"file","url":"`+ppt+`","name":"Слайд"},{"id":"f002","type":"file","url":"`+xls+`","name":"Дүн","download":true}]}`)
	lid := l["id"].(string)
	s1, _ := register(t, srv, "stud", "student")
	_, got := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, s1, "")
	bs := got["blocks"].([]any)
	u := bs[0].(map[string]any)["url"].(string)
	if !strings.HasPrefix(u, "/api/media/") || !strings.HasSuffix(u, "/doc.pptx") || strings.Contains(u, "secret-slides") || strings.Contains(u, tid) {
		t.Fatalf("баримтын бодит зам харагдах ёсгүй: %s", u)
	}
	get := func(path, dest, mode string) int {
		req, _ := http.NewRequest("GET", srv.URL+path, nil)
		req.Header.Set("Sec-Fetch-Dest", dest)
		req.Header.Set("Sec-Fetch-Mode", mode)
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		return res.StatusCode
	}
	if code := get(u, "empty", "cors"); code != 200 {
		t.Fatalf("хичээлийн харагч (fetch) уншина: %d", code)
	}
	if code := get(u, "document", "navigate"); code != 403 {
		t.Fatalf("шинэ таб/татахад 403 байх ёстой: %d", code)
	}
	// Багш "татахыг зөвшөөрөх" асаасан файл: гарын үсэгтэй URL, шууд татагдана.
	if d := bs[1].(map[string]any)["url"].(string); !strings.HasPrefix(d, "/files/") || get(d, "document", "navigate") != 200 {
		t.Fatalf("зөвшөөрсөн файл татагдах ёстой: %s", d)
	}
}

// Багш өөрийн профайл, сургалт, хичээлээ үзвэл тоолохгүй, мэдэгдэл ирэхгүй; бусад хүн үзвэл ирнэ.
func TestOwnViewsNotNotified(t *testing.T) {
	st := newTestStore(t)
	fs, err := files.New(t.TempDir(), []byte("k"), 10<<20)
	if err != nil {
		t.Fatal(err)
	}
	s := New(Config{TrustProxy: true, DevPayments: true, WebhookSecret: "wh", StorageFreeMB: 10}, st, auth.NewSigner("test", time.Hour), chat.NewHub(), fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
	srv := httptest.NewServer(s.Handler())
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Үзэлт","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true}`)
	lid := l["id"].(string)
	// Багш өөрөө үзэв: профайл, сургалт, үнэгүй хичээл.
	for _, b := range []string{`{"kind":"profile","id":"teach"}`, `{"kind":"course","id":"` + cid + `"}`} {
		if code, _ := call(t, srv, "POST", "/api/views", tt, b); code != http.StatusNoContent {
			t.Fatalf("үзэлт: %d", code)
		}
	}
	call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, tt, "")
	s.flushViews(context.Background())
	_, ns := callList(t, srv, "GET", "/api/me/notifications", tt)
	if strings.Contains(fmt.Sprint(ns), "үзлээ") {
		t.Fatalf("өөрийн үзэлтэд мэдэгдэл ирэх ёсгүй: %v", ns)
	}
	// Бусад хүн (зочин, суралцагч) үзвэл мэдэгдэл ирнэ.
	s1, _ := register(t, srv, "stud", "student")
	call(t, srv, "PUT", "/api/me/name", s1, `{"display_name":"Сараа Бат"}`)
	call(t, srv, "POST", "/api/views", "", `{"kind":"profile","id":"teach"}`)
	call(t, srv, "POST", "/api/views", s1, `{"kind":"course","id":"`+cid+`"}`)
	call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, s1, "")
	s.flushViews(context.Background())
	_, ns = callList(t, srv, "GET", "/api/me/notifications", tt)
	// Хэн үзсэн нь нэрээрээ гарна; нэвтрээгүй бол «зочин». «1 хүн» гэж тоогоор бичихгүй.
	for _, want := range []string{"Нэг зочин таны профайлыг үзлээ", "Сараа Бат сургалтыг тань үзлээ", "Сараа Бат үнэгүй хичээлийг үзлээ"} {
		if !strings.Contains(fmt.Sprint(ns), want) {
			t.Fatalf("%q мэдэгдэл алга: %v", want, ns)
		}
	}
	// Үнэгүй биш хичээл ба ном: мөн хэн үзсэнийг нэрээр нь. Багш өөрийн номоо үзвэл ирэхгүй.
	lc, l2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хоёр","price":1000}`)
	if lc >= 300 {
		t.Fatalf("хоёр дахь хичээл: %d %v", lc, l2)
	}
	_, o := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+l2["id"].(string)+"/buy", s1, "")
	call(t, srv, "POST", "/api/orders/"+o["order"].(map[string]any)["id"].(string)+"/dev-pay", s1, "")
	_, bk := call(t, srv, "POST", "/api/me/books", tt, `{"title":"Бодлогын ном","price":0,"preview_pages":1}`)
	bid := bk["id"].(string)
	rawCall(t, srv, "POST", "/api/me/books/"+bid+"/pages/1", tt, testJPEG(t))
	call(t, srv, "POST", "/api/me/books/"+bid+"/pages-done", tt, `{"total":1}`)
	if code, r := call(t, srv, "PUT", "/api/me/books/"+bid, tt, `{"title":"Бодлогын ном","price":0,"preview_pages":1,"published":true}`); code != http.StatusOK {
		t.Fatalf("ном нийтлэх: %d %v", code, r)
	}
	call(t, srv, "GET", "/api/books/"+bid, tt, "")
	s.flushViews(context.Background())
	_, ns = callList(t, srv, "GET", "/api/me/notifications", tt)
	if strings.Contains(fmt.Sprint(ns), "номыг тань үзлээ") {
		t.Fatalf("өөрийн номын үзэлтэд мэдэгдэл ирэх ёсгүй: %v", ns)
	}
	if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+l2["id"].(string), s1, ""); code != http.StatusOK {
		t.Fatalf("элссэн суралцагч хичээл үзэх: %d %v", code, r)
	}
	call(t, srv, "GET", "/api/books/"+bid, s1, "")
	call(t, srv, "GET", "/api/books/"+bid, "", "")
	s.flushViews(context.Background())
	_, ns = callList(t, srv, "GET", "/api/me/notifications", tt)
	for _, want := range []string{"Сараа Бат хичээлийг үзлээ", "Сараа Бат болон өөр 1 зочин номыг тань үзлээ"} {
		if !strings.Contains(fmt.Sprint(ns), want) {
			t.Fatalf("%q мэдэгдэл алга: %v", want, ns)
		}
	}
}

// Анхны тохиргоо: багш хоригийн хугацаа сонгоогүй бол хаагдсан хичээл 30 минутын дараа автоматаар нээгдэнэ.
func TestBlockDefault30Min(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Анхдагч","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true}`)
	lid := l["id"].(string)
	s1, _ := register(t, srv, "stud", "student")
	_, ss := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid+`","kind":"lesson"}`)
	call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+ss["session_id"].(string)+`","active":5,"events":[{"type":"auto_block","detail":"3 удаа хичээлээс гарсан"}],"end":"auto_block"}`)
	_, acc := call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	b, _ := acc["blocks"].(map[string]any)[lid].(map[string]any)
	if b == nil || b["until"] == nil {
		t.Fatalf("анхдагчаар хугацаатай хориг байх ёстой: %v", acc["blocks"])
	}
	until, _ := time.Parse(time.RFC3339Nano, b["until"].(string))
	if d := time.Until(until); d < 29*time.Minute || d > 31*time.Minute {
		t.Fatalf("30 минутын дараа нээгдэх ёстой: %v", d)
	}
}

// Хаалттай (бэлтгэж дуусаагүй) хичээл: суралцагчид жагсаалт, тоо, хайлт, шууд холбоос, дарааллаас бүрэн
// нуугдана; багш харж, засна; засахад төлөв хадгалагдана; нээхэд шууд харагдана.
func TestHiddenLessons(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Нуух туршилт","price":0,"published":true,"drip":true}`)
	cid := c["id"].(string)
	mk := func(title string) string {
		_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"`+title+`","is_free":true}`)
		return l["id"].(string)
	}
	l1, l2, l3 := mk("Нэгдүгээр"), mk("Бэлтгэгдээгүйзэбра"), mk("Гуравдугаар")
	if code, r := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+l2+"/visibility", tt, `{"hidden":true}`); code != 200 || r["hidden"] != true {
		t.Fatalf("хаах: %d %v", code, r)
	}
	s1, _ := register(t, srv, "stud", "student")
	if code, _ := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+l2+"/visibility", s1, `{"hidden":false}`); code != 403 && code != 404 {
		t.Fatalf("суралцагч өөрчилж болохгүй: %d", code)
	}
	_, pc := call(t, srv, "GET", "/api/courses/"+cid, "", "")
	if ls := pc["lessons"].([]any); len(ls) != 2 || strings.Contains(fmt.Sprint(ls), l2) || pc["course"].(map[string]any)["lesson_count"].(float64) != 2 {
		t.Fatalf("нийтэд хаалттай хичээл харагдах ёсгүй: %v", pc["lessons"])
	}
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+l2, s1, ""); code != 404 {
		t.Fatalf("шууд холбоосоор ч нээгдэх ёсгүй: %d", code)
	}
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+l2, tt, ""); code != 200 {
		t.Fatalf("багш өөрөө харна: %d", code)
	}
	// Дараалал: хаалттай хичээлийг алгасаж, 1-р хичээлийг үзмэгц 3-р нээгдэнэ.
	call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+l1, s1, "")
	if code, r := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+l3, s1, ""); code != 200 {
		t.Fatalf("хаалттай хичээл дарааллыг хаах ёсгүй: %d %v", code, r)
	}
	_, acc := call(t, srv, "GET", "/api/courses/"+cid+"/access", s1, "")
	if _, ok := acc["states"].(map[string]any)[l2]; ok || acc["total"].(float64) != 2 {
		t.Fatalf("access-д хаалттай хичээл байх ёсгүй: %v", acc["states"])
	}
	if _, sr := call(t, srv, "GET", "/api/search?q=Бэлтгэгдээгүйзэбра", "", ""); strings.Contains(fmt.Sprint(sr), l2) || strings.Contains(fmt.Sprint(sr), "Бэлтгэгдээгүйзэбра") {
		t.Fatalf("хайлтад хаалттай хичээл гарах ёсгүй: %v", sr)
	}
	// Багш засахад хаалттай хэвээр.
	call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+l2, tt, `{"title":"Бэлтгэгдээгүйзэбра 2","is_free":true}`)
	if code, _ := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+l2, s1, ""); code != 404 {
		t.Fatalf("засахад нээгдэх ёсгүй: %d", code)
	}
	// Нээхэд суралцагчид шууд харагдана.
	call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+l2+"/visibility", tt, `{"hidden":false}`)
	_, pc = call(t, srv, "GET", "/api/courses/"+cid, "", "")
	if len(pc["lessons"].([]any)) != 3 || pc["course"].(map[string]any)["lesson_count"].(float64) != 3 {
		t.Fatalf("нээсний дараа 3 хичээл: %v", pc["lessons"])
	}
}

// Сургалтын журнал: суралцагч × хичээл — оноо, дууссан, асуулга; багш өөрөө, бусад багш харагдахгүй.
func TestCourseJournal(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Журнал","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нэг","is_free":true,"blocks":[{"id":"q001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]}`)
	_, l2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Хоёр","is_free":true}`)
	lid1, lid2 := l1["id"].(string), l2["id"].(string)
	s1, uid := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	_, ss := call(t, srv, "POST", "/api/activity/start", s1, `{"course_id":"`+cid+`","lesson_id":"`+lid1+`","kind":"lesson"}`)
	call(t, srv, "POST", "/api/activity/beat", s1, `{"session_id":"`+ss["session_id"].(string)+`","active":4}`)
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid1+"/quiz/q001", s1, `{"answer":[0],"ms":3000}`)
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid1+"/complete", s1, "")
	t2, _ := register(t, srv, "other", "teacher")
	if code, _ := call(t, srv, "GET", "/api/me/courses/"+cid+"/journal", t2, ""); code != 404 && code != 403 {
		t.Fatalf("өөр багш журнал харах ёсгүй: %d", code)
	}
	code, j := call(t, srv, "GET", "/api/me/courses/"+cid+"/journal", tt, "")
	if code != 200 || len(j["lessons"].([]any)) != 2 {
		t.Fatalf("журнал: %d %v", code, j)
	}
	sts := j["students"].([]any)
	if len(sts) != 1 || sts[0].(map[string]any)["user_id"] != uid || sts[0].(map[string]any)["done"].(float64) != 1 {
		t.Fatalf("суралцагч 1 (багшгүй), 1 дууссан: %v", sts)
	}
	row := j["cells"].(map[string]any)[uid].(map[string]any)
	c1 := row[lid1].(map[string]any)
	if c1["done"] != true || c1["q_ok"].(float64) != 1 || c1["q_n"].(float64) != 1 || c1["pts"].(float64) <= 0 {
		t.Fatalf("1-р хичээлийн нүд: %v", c1)
	}
	if _, ok := row[lid2]; ok {
		t.Fatalf("үзээгүй хичээлд нүд байх ёсгүй: %v", row[lid2])
	}
}

// Дахин судлах: тооцогдоогүй (хуулах оролдлоготой) эсвэл таб солилт ихтэй хичээлийг дахин бодитой судалбал хамгийн сайн
// оролдлогоор тооцно; богино нээлт тооцогдохгүй; хуваан судалсан идэвхтэй хугацаа хуримтлагдана.
func TestRestudyImprovesLesson(t *testing.T) {
	day := 24 * time.Hour
	t0 := time.Date(2026, 11, 1, 10, 0, 0, 0, time.UTC)
	l := &store.Lesson{ID: "l1", Title: "Нэг", ActiveMin: 10, Blocks: []store.Block{{ID: "q001", Type: "quiz", Quiz: &store.Quiz{Question: "?"}}, {ID: "v001", Type: "video", URL: "/files/x/private/a.mp4"}}}
	full := &store.LessonProgress{LessonID: "l1", ViewedAt: t0, CompletedAt: &t0, Quiz: map[string]bool{"q001": true}, QuizDoneAt: &t0}
	sess := func(at time.Time, active int, counts map[string]int) *store.StudySession {
		return &store.StudySession{LessonID: "l1", Kind: "lesson", StartedAt: at, LastAt: at.Add(time.Duration(active) * time.Second), ActiveSec: active, Counts: counts}
	}
	cheat := sess(t0, 700, map[string]int{"copy": 1})
	// Хуулах оролдлогын дараа дараагийн өдөр бүтэн, шударга судалсан → тооцогдоно.
	lr := lessonPoints(l, full, []*store.StudySession{cheat, sess(t0.Add(day), 700, map[string]int{})}, true, 100, true)
	if lr.Disqualified || lr.Points != 100 || !lr.Improved || lr.Attempts != 2 || !strings.Contains(strings.Join(lr.Reasons, ","), "засварласан") {
		t.Fatalf("дахин шударга судалсан: %+v", lr)
	}
	// Богино нээлт (идэвхтэй хугацаа хүрээгүй) — тооцогдоогүй хэвээр.
	if lr := lessonPoints(l, full, []*store.StudySession{cheat, sess(t0.Add(day), 100, map[string]int{})}, true, 100, true); !lr.Disqualified || lr.Points != 0 {
		t.Fatalf("богино нээлт тооцогдох ёсгүй: %+v", lr)
	}
	// Таб солилт ихтэй оролдлого (−30) → дахин цэвэр судалбал 100.
	tabby := sess(t0, 700, map[string]int{"tab_switch": 6})
	if lr := lessonPoints(l, full, []*store.StudySession{tabby}, true, 100, true); lr.Points != 70 {
		t.Fatalf("таб солилт −30: %+v", lr)
	}
	if lr := lessonPoints(l, full, []*store.StudySession{tabby, sess(t0.Add(2*day), 650, map[string]int{})}, true, 100, true); lr.Points != 100 || !lr.Improved {
		t.Fatalf("дахин цэвэр судалсан: %+v", lr)
	}
	// 60 минутын хичээлийг 50 мин судалж байгаад 3 удаа гарч автоматаар зогссон (auto_block) → дахин 12 мин судалбал
	// зөрчил уучлагдаж бүх сессээр (62 мин) тооцогдоно, таб солилтын хасалт (−15) үлдэнэ; 5 мин бол тооцогдохгүй.
	l60 := &store.Lesson{ID: "l1", Title: "Нэг", ActiveMin: 60, Blocks: l.Blocks}
	blocked := sess(t0, 3000, map[string]int{"tab_switch": 3, "auto_block": 1})
	lr = lessonPoints(l60, full, []*store.StudySession{blocked, sess(t0.Add(time.Hour), 720, map[string]int{})}, true, 100, true)
	if lr.Disqualified || lr.Points != 85 || !lr.Improved || lr.ActiveSec != 3720 || !strings.Contains(strings.Join(lr.Reasons, ","), "засварласан") {
		t.Fatalf("хаагдсаны дараа дахин судалсан: %+v", lr)
	}
	if lr := lessonPoints(l60, full, []*store.StudySession{blocked, sess(t0.Add(time.Hour), 300, map[string]int{})}, true, 100, true); !lr.Disqualified || lr.Points != 0 {
		t.Fatalf("5 минутын дахин нээлт тооцогдох ёсгүй: %+v", lr)
	}
	// Хоёр өдөр хуваан судалсан (350+350 сек): нийлбэрээр бүтэн, «сайжруулсан» биш.
	if lr := lessonPoints(l, full, []*store.StudySession{sess(t0, 350, map[string]int{}), sess(t0.Add(day), 350, map[string]int{})}, true, 100, true); lr.Points != 100 || lr.Improved || lr.Attempts != 2 {
		t.Fatalf("хуваан судалсан: %+v", lr)
	}
}
