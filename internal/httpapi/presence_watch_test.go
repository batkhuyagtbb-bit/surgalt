package httpapi

import (
	"fmt"
	"strings"
	"testing"
)

// Багш чатын жагсаалтаас суралцагч яг одоо ямар хичээл үзэж байгааг харна; өөр багш, ангийн найз харахгүй;
// хичээлээс гармагц арилна. Сайтын аль хэсэгт байгаа нь бичвэрийг сервер зохиодог тул дурын үг дамжихгүй.
func TestPresenceWatching(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "pwteach", "teacher")
	other, _ := register(t, srv, "pwother", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Физик","price":0,"published":true}`)
	cid := c["id"].(string)
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Ньютоны хууль","is_free":true}`)
	lid := l["id"].(string)
	st, sid := register(t, srv, "pwstud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", st, "")
	_, ss := call(t, srv, "POST", "/api/activity/start", st, `{"course_id":"`+cid+`","lesson_id":"`+lid+`","kind":"lesson"}`)
	if code, _ := call(t, srv, "POST", "/api/me/where", st, `{"path":"/c/`+cid+`","hash":"<b>x</b>"}`); code != 204 {
		t.Fatalf("where: %d", code)
	}
	callList(t, srv, "GET", "/api/me/students", tt) // жагсаалтаа ачаалсан багшид л төлөв өгнө
	_, d := call(t, srv, "GET", "/api/me/presence", tt, "")
	w, _ := d["watching"].(map[string]any)[sid].(map[string]any)
	if w == nil || w["lesson"] != "Ньютоны хууль" || w["course"] != "Физик" {
		t.Fatalf("үзэж буй хичээл алга: %v", d)
	}
	if !strings.Contains(fmt.Sprint(d["online"]), sid) {
		t.Fatalf("хичээл үзэж буй суралцагч онлайн гэж гарах ёстой: %v", d)
	}
	_, d = call(t, srv, "GET", "/api/me/presence", other, "")
	if strings.Contains(fmt.Sprint(d), "Ньютон") {
		t.Fatalf("өөр багшид харагдах ёсгүй: %v", d)
	}
	call(t, srv, "POST", "/api/activity/beat", st, `{"session_id":"`+ss["session_id"].(string)+`","active":5,"end":"closed"}`)
	_, d = call(t, srv, "GET", "/api/me/presence", tt, "")
	if strings.Contains(fmt.Sprint(d), "Ньютон") {
		t.Fatalf("хичээлээс гарсны дараа арилах ёстой: %v", d)
	}
}

func TestWhereLabel(t *testing.T) {
	s := &Server{}
	for path, want := range map[string]string{"/": "Нүүр хуудас", "/lab": "Виртуал лаборатори", "/t/bat": "Багшийн профайл үзэж байна", "/xyz": "Сайтад байна"} {
		if got := s.whereLabel(t.Context(), path, ""); got != want {
			t.Fatalf("%s: %q != %q", path, got, want)
		}
	}
	if got := s.whereLabel(t.Context(), "/me", "#chat=abc"); got != "Чат" {
		t.Fatalf("чат: %q", got)
	}
}
