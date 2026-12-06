package httpapi

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
	"time"
)

// Ачааллын хяналт: замаар нэгтгэнэ, удаан хүсэлт ба оргилыг тэмдэглэнэ, урсгал замын хугацааг тооцохгүй,
// файлд хадгалж дахин асахад сэргээнэ.
func TestLoadMon(t *testing.T) {
	file := filepath.Join(t.TempDir(), "load.json")
	lm := newLoadMon(file)
	lm.record("GET /api/courses/{id}", 200, 20*time.Millisecond)
	lm.record("GET /api/courses/{id}", 500, 40*time.Millisecond)
	lm.record("GET /api/me/home", 200, 1500*time.Millisecond)
	lm.record("GET /files/{teacher}/{visibility}/{name}", 200, 30*time.Second) // татах хурдаас хамаарна
	r := lm.st.Routes["GET /api/courses/{id}"]
	if r == nil || r.Count != 2 || r.Err != 1 || r.MaxMs != 40 || r.TotalUs != 60000 {
		t.Fatalf("замын нэгтгэл: %+v", r)
	}
	if f := lm.st.Routes["GET /files/{teacher}/{visibility}/{name}"]; f == nil || f.Count != 1 || f.TotalUs != 0 || f.MaxMs != 0 {
		t.Fatalf("урсгал замын хугацаа тооцогдох ёсгүй: %+v", f)
	}
	if len(lm.st.Slow) != 1 || lm.st.Slow[0].Route != "GET /api/me/home" || lm.st.Peaks["slow"].Value != 1500 {
		t.Fatalf("удаан хүсэлт: %+v %+v", lm.st.Slow, lm.st.Peaks)
	}
	m := lm.st.Minutes[len(lm.st.Minutes)-1]
	if m.Req != 4 || m.Err != 1 || m.Timed != 3 || m.MaxMs != 1500 {
		t.Fatalf("минутын нэгтгэл: %+v", m)
	}
	lm.save()
	b, err := os.ReadFile(file)
	if err != nil || !json.Valid(b) {
		t.Fatalf("хадгалсан файл: %v", err)
	}
	if again := newLoadMon(file); again.st.Routes["GET /api/me/home"] == nil || again.st.Peaks["slow"].Value != 1500 {
		t.Fatalf("сэргээлт: %+v", again.st)
	}
	// 24 цагаас хуучин минутууд хаягдана.
	for i := 0; i < loadMinutes+50; i++ {
		lm.minute(time.Unix(int64(i)*60, 0))
	}
	if len(lm.st.Minutes) != loadMinutes {
		t.Fatalf("минутын тоо: %d", len(lm.st.Minutes))
	}
}
