package httpapi

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// learnCall — call шиг, гэхдээ суралцах горимын толгойтой (X-Learn: 1).
func learnCall(t *testing.T, srv *httptest.Server, method, path, token, body string) (int, map[string]any) {
	t.Helper()
	req, _ := http.NewRequest(method, srv.URL+path, strings.NewReader(body))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("X-Learn", "1")
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	out := map[string]any{}
	_ = json.NewDecoder(res.Body).Decode(&out)
	return res.StatusCode, out
}

// Суралцах горим: багш өөрийн сургалтад бусадтай яг адил — давуу эрхгүй. Төлбөрөө төлж элсэнэ, нууц үгээ оруулна,
// явц нь хадгалагдана. Толгойгүй (студи, хуучин апп) бол хуучин хэвээр багшийн эрхтэй.
func TestLearnModeOwnCourse(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "lmteach", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Төлбөртэй","price":5000,"published":true}`)
	free := jmLesson(t, srv, tt, cid, `{"title":"Үнэгүй","is_free":true}`)
	paid := jmLesson(t, srv, tt, cid, `{"title":"Төлбөртэй хичээл"}`)
	hid := jmLesson(t, srv, tt, cid, `{"title":"Нуусан"}`)
	if code, r := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+hid+"/visibility", tt, `{"hidden":true}`); code != 200 {
		t.Fatalf("нуух: %d %v", code, r)
	}
	lesson := "/api/courses/" + cid + "/lessons/"

	// Багшийн горим (толгойгүй): бүгд нээлттэй.
	if code, r := call(t, srv, "GET", lesson+paid, tt, ""); code != 200 {
		t.Fatalf("багш өөрийн хичээлээ нээх ёстой: %d %v", code, r)
	}
	if _, a := call(t, srv, "GET", "/api/courses/"+cid+"/access", tt, ""); a["owner"] != true || a["all"] != true || a["teaches"] != true {
		t.Fatalf("багшийн горим: %v", a)
	}

	// Суралцах горим: эрхгүй — элсээгүй, төлбөртэй хичээл түгжээтэй, нуусан хичээл харагдахгүй.
	_, a := learnCall(t, srv, "GET", "/api/courses/"+cid+"/access", tt, "")
	if a["owner"] != false || a["teaches"] != true || a["enrolled"] != false || a["all"] != false {
		t.Fatalf("суралцах горимд давуу эрхгүй байх ёстой: %v", a)
	}
	if st := a["states"].(map[string]any); st[hid] != nil {
		t.Fatalf("нуусан хичээл харагдах ёсгүй: %v", st)
	}
	if code, _ := learnCall(t, srv, "GET", lesson+paid, tt, ""); code != http.StatusPaymentRequired {
		t.Fatalf("төлбөртэй хичээл 402 байх ёстой: %d", code)
	}
	if code, _ := learnCall(t, srv, "GET", lesson+hid, tt, ""); code == 200 {
		t.Fatal("нуусан хичээл нээгдэх ёсгүй")
	}
	if code, r := learnCall(t, srv, "GET", lesson+free, tt, ""); code != 200 {
		t.Fatalf("үнэгүй хичээл нээгдэх ёстой: %d %v", code, r)
	}
	// Багшийн горимд худалдаж авах боломжгүй хэвээр; суралцах горимд бусдын адил захиалга үүснэ.
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/enroll", tt, ""); code != http.StatusBadRequest {
		t.Fatalf("багшийн горимд элсэлт 400: %d", code)
	}
	code, e := learnCall(t, srv, "POST", "/api/courses/"+cid+"/enroll", tt, "")
	if code != http.StatusCreated || e["enrolled"] != false || e["order"] == nil {
		t.Fatalf("суралцах горимд захиалга үүсэх ёстой: %d %v", code, e)
	}
	if code, r := call(t, srv, "POST", "/api/orders/"+e["order"].(map[string]any)["id"].(string)+"/dev-pay", tt, ""); code != 200 {
		t.Fatalf("төлбөр: %d %v", code, r)
	}
	if code, r := learnCall(t, srv, "GET", lesson+paid, tt, ""); code != 200 {
		t.Fatalf("төлсний дараа нээгдэх ёстой: %d %v", code, r)
	}
	_, a = learnCall(t, srv, "GET", "/api/courses/"+cid+"/access", tt, "")
	if a["enrolled"] != true || a["all"] != true || a["owner"] != false {
		t.Fatalf("төлсний дараах төлөв: %v", a)
	}
	if p, _ := a["progress"].(map[string]any); p[paid] == nil {
		t.Fatalf("үзсэн явц хадгалагдах ёстой: %v", a["progress"])
	}
	// Нүүр хуудасны «Миний сургалтууд»-д өөрийн сургалт бусадтай адил гарна.
	_, h := learnCall(t, srv, "GET", "/api/me/home", tt, "")
	if !strings.Contains(toJSON(h["courses"]), cid) {
		t.Fatalf("элссэн өөрийн сургалт нүүрт гарах ёстой: %v", h["courses"])
	}
	// Удирдлагын API-д толгой нөлөөлөхгүй.
	if code, _ := learnCall(t, srv, "GET", "/api/me/courses/"+cid, tt, ""); code != 200 {
		t.Fatalf("студийн API: %d", code)
	}
}

// Нууц үгтэй сургалт: суралцах горимд багш ч нууц үгээ оруулж орно.
func TestLearnModeCode(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "lmcode", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Нууц","price":0,"published":true,"access_code":"abc123"}`)
	l := jmLesson(t, srv, tt, cid, `{"title":"Нэг","is_free":true}`)
	_, a := learnCall(t, srv, "GET", "/api/courses/"+cid+"/access", tt, "")
	if a["need_code"] != true {
		t.Fatalf("суралцах горимд багш ч нууц үг оруулах ёстой: %v", a)
	}
	if code, _ := learnCall(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+l, tt, ""); code == 200 {
		t.Fatal("нууц үг оруулаагүй бол нээгдэх ёсгүй")
	}
	if code, r := learnCall(t, srv, "POST", "/api/courses/"+cid+"/unlock", tt, `{"code":"abc123"}`); code >= 300 {
		t.Fatalf("нууц үг оруулах: %d %v", code, r)
	}
	if code, r := learnCall(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+l, tt, ""); code != 200 {
		t.Fatalf("нууц үгийн дараа нээгдэх ёстой: %d %v", code, r)
	}
}

func toJSON(v any) string { b, _ := json.Marshal(v); return string(b) }
