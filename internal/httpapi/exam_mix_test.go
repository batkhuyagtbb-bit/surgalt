package httpapi

import (
	"encoding/json"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"testing"

	"surgalt/internal/store"
)

// Шалгалт: хариултын хувилбарыг оролдлого бүрт холих, сангаас түвшний харьцаагаар сонгох, түвшнээр шүүх.
func TestExamShuffleOptionsPickLevels(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "teach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Холих","price":0,"published":true}`)
	cid := c["id"].(string)
	levels := []string{"easy", "easy", "easy", "easy", "easy", "medium", "medium", "medium", "hard", "hard"}
	type orig struct {
		opts    []string
		correct int
		level   string
	}
	src := map[string]orig{}
	var blocks []string
	for i, lv := range levels {
		id := fmt.Sprintf("qz%02d", i)
		o := orig{opts: []string{fmt.Sprintf("А%d", i), fmt.Sprintf("Б%d", i), fmt.Sprintf("В%d", i), fmt.Sprintf("Г%d", i)}, correct: i % 4, level: lv}
		src[id] = o
		ob, _ := json.Marshal(o.opts)
		blocks = append(blocks, fmt.Sprintf(`{"id":%q,"type":"quiz","quiz":{"kind":"single","level":%q,"question":"Асуулт %d","options":%s,"correct":[%d]}}`, id, lv, i, ob, o.correct))
	}
	body := func(exam string) string {
		return `{"title":"Холих шалгалт","is_free":true,"exam":` + exam + `,"blocks":[` + strings.Join(blocks, ",") + `]}`
	}
	code, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, body(`{"time_min":0,"attempts":0,"pass_pct":60,"shuffle":true,"shuffle_options":true,"pick":5,"show_answers":true}`))
	if code != http.StatusCreated && code != http.StatusOK {
		t.Fatalf("хичээл үүссэнгүй: %d %v", code, l)
	}
	lid := l["id"].(string)
	base := "/api/courses/" + cid + "/lessons/" + lid
	s1, _ := register(t, srv, "stud", "student")
	call(t, srv, "POST", "/api/courses/"+cid+"/enroll", s1, "")

	_, info := call(t, srv, "GET", base+"/exam", s1, "")
	if info["questions"].(float64) != 5 || info["pool"].(float64) != 10 {
		t.Fatalf("оролдлогод 5, санд 10 асуулт байх ёстой: %v", info)
	}
	_, st := call(t, srv, "POST", base+"/exam/start", s1, "")
	att := st["attempt"].(map[string]any)
	if att["mix"] != true {
		t.Fatalf("оролдлого хариулт холих тэмдэгтэй байх ёстой: %v", att)
	}
	qs := st["questions"].([]any)
	if len(qs) != 5 {
		t.Fatalf("5 асуулт ирэх ёстой: %d", len(qs))
	}
	count := map[string]int{}
	answers := map[string]any{}
	for _, x := range qs {
		b := x.(map[string]any)
		q := b["quiz"].(map[string]any)
		o := src[b["id"].(string)]
		if q["level"] != o.level {
			t.Fatalf("түвшин харагдах ёстой: %v", q)
		}
		count[o.level]++
		var view []string
		for _, v := range q["options"].([]any) {
			view = append(view, v.(string))
		}
		if !slices.Equal(slices.Sorted(slices.Values(view)), slices.Sorted(slices.Values(o.opts))) {
			t.Fatalf("хувилбарын олонлог өөрчлөгдсөн: %v", view)
		}
		if _, leak := q["correct"]; leak {
			t.Fatal("зөв хариулт урьдчилан илгээгдсэн")
		}
		answers[b["id"].(string)] = map[string]any{"answer": []int{slices.Index(view, o.opts[o.correct])}}
	}
	if count["easy"] != 3 || count["medium"] != 1 || count["hard"] != 1 {
		t.Fatalf("түвшний харьцаа хадгалагдаагүй (3/1/1 байх ёстой): %v", count)
	}
	// Дахин ачаалахад ижил дараалал (оролдлогын ID-гаас тогтмол).
	_, st2 := call(t, srv, "POST", base+"/exam/start", s1, "")
	if a, b := fmt.Sprint(st2["questions"]), fmt.Sprint(st["questions"]); a != b {
		t.Fatal("үргэлжлүүлэхэд асуулт, хувилбарын дараалал өөрчлөгдөх ёсгүй")
	}
	// Багш шалгалтын дундуур асуулт бүрт 5-р хувилбар нэмлээ — эхэлсэн оролдлогын харсан байрлал, дүгнэлт хэвээр.
	var blocks5 []string
	for i, lv := range levels {
		id := fmt.Sprintf("qz%02d", i)
		o := src[id]
		ob, _ := json.Marshal(append(slices.Clone(o.opts), fmt.Sprintf("Д%d", i)))
		blocks5 = append(blocks5, fmt.Sprintf(`{"id":%q,"type":"quiz","quiz":{"kind":"single","level":%q,"question":"Асуулт %d","options":%s,"correct":[%d]}}`, id, lv, i, ob, o.correct))
	}
	if code, out := call(t, srv, "PUT", base, tt, `{"title":"Холих шалгалт","is_free":true,"exam":{"pass_pct":60,"shuffle":true,"shuffle_options":true,"pick":5,"show_answers":true},"blocks":[`+strings.Join(blocks5, ",")+`]}`); code != http.StatusOK {
		t.Fatalf("хувилбар нэмж засагдсангүй: %d %v", code, out)
	}
	_, st3 := call(t, srv, "POST", base+"/exam/start", s1, "")
	for _, x := range st3["questions"].([]any) {
		b := x.(map[string]any)
		opts := b["quiz"].(map[string]any)["options"].([]any)
		var before []any
		for _, y := range st["questions"].([]any) {
			if y.(map[string]any)["id"] == b["id"] {
				before = y.(map[string]any)["quiz"].(map[string]any)["options"].([]any)
			}
		}
		if len(opts) != 5 || fmt.Sprint(opts[:4]) != fmt.Sprint(before) {
			t.Fatalf("нэмсэн хувилбар хуучин байрлалыг өөрчилсөн: %v → %v", before, opts)
		}
	}
	ab, _ := json.Marshal(map[string]any{"attempt_id": att["id"], "answers": answers})
	_, res := call(t, srv, "POST", base+"/exam/submit", s1, string(ab))
	if a := res["attempt"].(map[string]any); a["pct"].(float64) != 100 || a["passed"] != true {
		t.Fatalf("харагдах индексээр зөв хариулсан ч дүн буруу: %v", a)
	}
	rev := res["reveal"].(map[string]any)
	if len(rev) != 5 {
		t.Fatalf("зөвхөн гарсан 5 асуултын хариу харагдах ёстой: %d", len(rev))
	}
	for id, r := range rev {
		want := answers[id].(map[string]any)["answer"].([]int)[0]
		if got := r.(map[string]any)["answer"].([]any); len(got) != 1 || int(got[0].(float64)) != want {
			t.Fatalf("%s: зөв хариулт харагдах дарааллаар биш: %v (хүлээсэн %d)", id, got, want)
		}
	}

	// Түвшнээр шүүх: зөвхөн хүнд (2 асуулт) — pick 5 нь сангаас их тул 2.
	if code, out := call(t, srv, "PUT", base, tt, body(`{"pass_pct":60,"pick":5,"levels":["hard"]}`)); code != http.StatusOK {
		t.Fatalf("шалгалт засагдсангүй: %d %v", code, out)
	}
	_, info = call(t, srv, "GET", base+"/exam", s1, "")
	if info["questions"].(float64) != 2 || info["pool"].(float64) != 2 {
		t.Fatalf("хүнд түвшний 2 асуулт байх ёстой: %v", info)
	}
	// Буруу түвшин.
	if code, _ := call(t, srv, "PUT", base, tt, body(`{"pass_pct":60,"levels":["хэцүү"]}`)); code != http.StatusBadRequest {
		t.Fatalf("буруу шалгалтын түвшинг хүлээн авах ёсгүй: %d", code)
	}
	// Шүүлтэд таарах асуулт байхгүй бол хадгалахгүй (хэн ч эхлүүлж чадахгүй болохоос сэргийлнэ).
	noHard := `{"title":"x","exam":{"pass_pct":60,"levels":["hard"]},"blocks":[{"id":"ez01","type":"quiz","quiz":{"kind":"single","level":"easy","question":"?","options":["a","b"],"correct":[0]}}]}`
	if code, _ := call(t, srv, "PUT", base, tt, noHard); code != http.StatusBadRequest {
		t.Fatalf("таарах асуулгүй түвшний шүүлтийг хүлээн авах ёсгүй: %d", code)
	}
	bad := `{"title":"x","exam":{"pass_pct":60},"blocks":[{"id":"bad1","type":"quiz","quiz":{"kind":"single","level":"super","question":"?","options":["a","b"],"correct":[0]}}]}`
	if code, _ := call(t, srv, "PUT", base, tt, bad); code != http.StatusBadRequest {
		t.Fatalf("буруу асуултын түвшинг хүлээн авах ёсгүй: %d", code)
	}
}

func TestPickQuestionsKeepsLevelShare(t *testing.T) {
	var pool []store.Block
	for i := range 100 {
		lv := "easy"
		if i >= 35 {
			lv = "medium"
		}
		if i >= 75 {
			lv = "hard"
		}
		pool = append(pool, store.Block{ID: fmt.Sprintf("q%03d", i), Type: "quiz", Quiz: &store.Quiz{Level: lv}})
	}
	for range 20 {
		got := pickQuestions(pool, 20)
		n := map[string]int{}
		seen := map[string]bool{}
		last := ""
		for _, b := range got {
			n[b.Quiz.Level]++
			if seen[b.ID] || b.ID < last {
				t.Fatalf("давхардсан эсвэл анхны дарааллаар биш: %v", got)
			}
			seen[b.ID], last = true, b.ID
		}
		if len(got) != 20 || n["easy"] != 7 || n["medium"] != 8 || n["hard"] != 5 {
			t.Fatalf("35/40/25 сангаас 20 → 7/8/5 байх ёстой: %v", n)
		}
	}
	if got := pickQuestions(pool, 0); len(got) != 100 {
		t.Fatal("0 = бүгд")
	}
}

// Энгийн (холихгүй) асуултын дүгнэлт хуучнаараа: блокийн ID-гаар.
func TestQuizViewPlainUnchanged(t *testing.T) {
	q := &store.Quiz{Kind: "single", Question: "?", Options: []string{"a", "b", "c"}, Correct: []int{2}}
	if !gradeQuiz("blk1", q, QuizAnswer{Answer: []int{2}}) || gradeQuizV(quizView{Seed: "x:blk1", Mix: true}, q, QuizAnswer{Answer: []int{9}}) {
		t.Fatal("энгийн дүгнэлт өөрчлөгдсөн эсвэл хүрээнээс гарсан индекс зөв болсон")
	}
	v := quizView{Seed: "att:blk1", Mix: true}
	p := v.optPerm(3)
	view := slices.Index(p, 2) // зөв хувилбар харагдах байрлал
	if !gradeQuizV(v, q, QuizAnswer{Answer: []int{view}}) {
		t.Fatal("холисон харагдацын индексээр дүгнэгдэх ёстой")
	}
	if r := revealQuizV(v, q)["answer"].([]int); len(r) != 1 || r[0] != view {
		t.Fatalf("зөв хариулт харагдах индексээр: %v", r)
	}
	// 2 хувилбартай асуулт оролдлого бүрт аль ч дараалал гарч болно (хүн бүрт ижил урвуу биш).
	seen := map[string]int{}
	for i := range 400 {
		seen[fmt.Sprint(quizView{Seed: fmt.Sprintf("att%d:blk", i), Mix: true}.optPerm(2))]++
	}
	if len(seen) != 2 || seen["[0 1]"] < 120 || seen["[1 0]"] < 120 {
		t.Fatalf("2 хувилбарын холилт тэгш биш: %v", seen)
	}
	// Эхлэх үеийн 4 хувилбар → 6 болсон ч эхний 4-ийн байрлал хэвээр, шинэ нь араас.
	v4 := quizView{Seed: "a1:b1", Mix: true}
	p4, p6 := v4.optPerm(4), quizView{Seed: "a1:b1", Mix: true, N: 4}.optPerm(6)
	if !slices.Equal(p6[:4], p4) || p6[4] != 4 || p6[5] != 5 {
		t.Fatalf("нэмсэн хувилбар холилтыг эвдсэн: %v → %v", p4, p6)
	}
}
