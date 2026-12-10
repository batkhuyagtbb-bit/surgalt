package httpapi

import (
	"net/http"
	"testing"
)

// Нуусан хичээл журналд харагдахгүй (багана, нүд), нээмэгц 30 секундын кэшийг хүлээлгүй шууд гарна.
func TestJournalExcludesHiddenLessons(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Журнал","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l1 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Нээлттэй","is_free":true}`)
	_, l2 := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt,
		`{"title":"Нуусан шалгалт","is_free":true,"exam":{"pass_pct":50},"blocks":[{"id":"q1aa","type":"quiz","quiz":{"question":"1+1","options":["1","2"],"correct":[1]}}]}`)
	s1, uid := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")
	// Шалгалтаа өгсний дараа багш нуув.
	base2 := "/api/courses/" + cid + "/lessons/" + l2["id"].(string)
	_, st := call(t, srv, "POST", base2+"/exam/start", s1, "")
	call(t, srv, "POST", base2+"/exam/submit", s1, `{"attempt_id":"`+st["attempt"].(map[string]any)["id"].(string)+`","answers":{"q1aa":{"answer":[1]}}}`)
	journal := func() (lessons []any, cells map[string]any) {
		code, j := call(t, srv, "GET", "/api/me/courses/"+cid+"/journal", tt, "")
		if code != http.StatusOK {
			t.Fatalf("журнал: %d %v", code, j)
		}
		cells, _ = j["cells"].(map[string]any)[uid].(map[string]any)
		return j["lessons"].([]any), cells
	}
	if ls, cl := journal(); len(ls) != 2 || cl[l2["id"].(string)] == nil {
		t.Fatalf("нуухаас өмнө 2 хичээл, шалгалтын нүдтэй байх ёстой: %d %v", len(ls), cl)
	}
	if code, _ := call(t, srv, "PUT", base2+"/visibility", tt, `{"hidden":true}`); code != http.StatusOK {
		t.Fatalf("нуух: %d", code)
	}
	ls, cl := journal()
	if len(ls) != 1 || ls[0].(map[string]any)["id"] != l1["id"] {
		t.Fatalf("нуусан хичээл журналд үлдсэн: %v", ls)
	}
	if cl[l2["id"].(string)] != nil {
		t.Fatalf("нуусан хичээлийн нүд үлдсэн: %v", cl)
	}
	call(t, srv, "PUT", base2+"/visibility", tt, `{"hidden":false}`)
	if ls, cl := journal(); len(ls) != 2 || cl[l2["id"].(string)] == nil {
		t.Fatalf("нээмэгц журналд шууд буцаж гарах ёстой: %d %v", len(ls), cl)
	}
}
