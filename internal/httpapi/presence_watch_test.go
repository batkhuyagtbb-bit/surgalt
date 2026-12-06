package httpapi

import (
	"fmt"
	"io"
	"log/slog"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"surgalt/internal/auth"
	"surgalt/internal/chat"
	"surgalt/internal/files"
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
	for _, c := range [][4]string{
		{"/", "", "", "Нүүр хуудас"},
		{"/", "#my-courses", "", "Нүүр хуудас · Миний сургалтууд"},
		{"/", "#my-tasks", "", "Нүүр хуудас · Даалгавар, шалгалт"},
		{"/", "", "cards", "Flash card давтаж байна"},
		{"/", "", "<b>дурын үг</b>", "Нүүр хуудас"}, // үл мэдэгдэх үйлдэл: бичвэр болж гарахгүй
		{"/lab", "", "", "Виртуал лаборатори"},
		{"/search", "", "", "Сургалт хайж байна"},
		{"/me", "#chat=abc", "", "Чат"},
		{"/me", "#notifications", "", "Мэдэгдлээ харж байна"},
		{"/xyz", "", "", "Сайтад байна"},
	} {
		if got := s.whereLabel(t.Context(), c[0], c[1], c[2]); got != c[3] {
			t.Fatalf("%s%s (%s): %q != %q", c[0], c[1], c[2], got, c[3])
		}
	}
}

// Сургалт, багш, номын хуудсанд нэр нь хамт гарна; багш нь л харна.
func TestWhereNames(t *testing.T) {
	fs, err := files.New(t.TempDir(), []byte("k"), 10<<20)
	if err != nil {
		t.Fatal(err)
	}
	s := New(Config{TrustProxy: true, StorageFreeMB: 10}, newTestStore(t), auth.NewSigner("test", time.Hour), chat.NewHub(), fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
	srv := httptest.NewServer(s.Handler())
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	call(t, srv, "PUT", "/api/me/name", tt, `{"display_name":"Бат багш"}`)
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Физик","price":0,"published":true}`)
	cid := c["id"].(string)
	for path, want := range map[string]string{"/c/" + cid: "Сургалтын хуудас · Физик", "/t/teach": "Багшийн профайл үзэж байна · Бат багш", "/b/none": "Номын хуудас"} {
		if got := s.whereLabel(t.Context(), path, "", ""); got != want {
			t.Fatalf("%s: %q != %q", path, got, want)
		}
	}
	if got := s.whereLabel(t.Context(), "/c/"+cid, "#chat=group", ""); got != "Сургалтын бүлэг чат · Физик" {
		t.Fatalf("бүлэг чат: %q", got)
	}
}
