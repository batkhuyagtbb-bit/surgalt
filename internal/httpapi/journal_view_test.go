package httpapi

import (
	"fmt"
	"reflect"
	"sort"
	"strings"
	"testing"
	"time"

	"surgalt/internal/store"
)

// viewGrading — синтетик нэгтгэлд дүнгийн нөхцөл (handler-ийн journalGrading-тэй ижил бүтэц).
func viewGrading(jr *journalAgg, cfg *store.JournalConfig, marks map[string]map[string]store.JournalMark) *journalGrading {
	now := time.Now()
	g := &journalGrading{cfg: cfg, marks: marks, now: now, stats: true, cols: map[string]bool{}}
	if cfg != nil && cfg.On {
		plan := newGradePlan(cfg, jr.lessons)
		by := map[string]*StudentGrade{}
		for i := range jr.students {
			uid := jr.students[i].UserID
			by[uid] = plan.student(jr.cells[uid], marks[uid], now)
		}
		g.grades = &gradeSet{agg: jr, plan: plan, by: by}
	}
	for _, l := range jr.lessons {
		g.cols["l:"+l.ID] = true
	}
	if cfg != nil {
		for _, c := range cfg.Cols {
			g.cols[c.ID] = !c.Deleted
		}
	}
	return g
}

// 1 000 суралцагч (хязгаар 300): эрэмбэ, шүүлт нь бүх мөрөөр (хязгаараас өмнө), хоосон нь төгсгөлд, нийт тоо зөв,
// статистик шүүсэн бүх мөрөөр; кэшлэсэн нэгтгэл хөндөгдөхгүй.
func TestJournalPageSortFilterStats(t *testing.T) {
	const n = 1000
	jr := syntheticJournal(n, time.Now())
	jr.lessons = []JournalLesson{{ID: "l1", Kind: "lesson", Max: 100}, {ID: "e1", Kind: "exam", Max: 100}, {ID: "a1", Kind: "assignment", Max: 20}}
	marks := map[string]map[string]store.JournalMark{}
	for i := range jr.students {
		uid := jr.students[i].UserID
		jr.cells[uid] = map[string]*JournalCell{"l1": {Viewed: true, Points: (i * 37) % 101}}
		if i%2 == 0 {
			jr.cells[uid]["e1"] = &JournalCell{Exam: &JournalExam{Best: (i * 13) % 100, Tries: 1}}
		}
		switch i % 4 {
		case 0:
			jr.cells[uid]["a1"] = &JournalCell{Asg: &JournalAsg{Score: gi(i % 21), Max: 20}}
		case 1:
			jr.cells[uid]["a1"] = &JournalCell{Asg: &JournalAsg{Max: 20}} // дүгнээгүй
		}
		marks[uid] = map[string]store.JournalMark{}
		if i%3 == 0 {
			marks[uid]["c_a"] = store.JournalMark{Val: gf(float64(i % 11)), Ver: 1}
		}
	}
	marks["u0004"]["l:e1"] = store.JournalMark{Mark: store.JournalMarkAbsent, Ver: 1}  // Т → 0
	marks["u0006"]["l:e1"] = store.JournalMark{Mark: store.JournalMarkExcused, Ver: 1} // Ч → хоосон
	cfg := gradeCfg(t, func(c *store.JournalConfig) {
		c.Missing = store.JournalMissingSkip
		c.Cols = []store.JournalCol{{ID: "c_a", Title: "А", Max: 10}, {ID: "c_del", Title: "Устгасан", Max: 10, Deleted: true}}
	})
	g := viewGrading(jr, cfg, marks)
	before := make([]JournalStudent, len(jr.students))
	copy(before, jr.students)

	// final desc: хуудас 300, нийт 1000, буурах дараалал; эхнийх нь бүх суралцагчийн дээд.
	v := journalPage(jr, nil, journalFilter{sort: journalSort{key: "final", desc: true}, g: g}, journalStudents)
	if len(v.students) != journalStudents || v.total != n {
		t.Fatalf("final desc: хуудас %d нийт %d", len(v.students), v.total)
	}
	best := -1.0
	for _, gr := range g.grades.by {
		if gr.Pct != nil && *gr.Pct > best {
			best = *gr.Pct
		}
	}
	for k, s := range v.students {
		if s.Grade == nil || s.Grade.Pct == nil {
			t.Fatalf("%d: дүнгүй мөр хуудсанд", k)
		}
		if k == 0 && *s.Grade.Pct != best {
			t.Fatalf("эхний мөр %v, дээд %v", *s.Grade.Pct, best)
		}
		if k > 0 && *s.Grade.Pct > *v.students[k-1].Grade.Pct {
			t.Fatalf("final desc эвдэрсэн: %d", k)
		}
	}
	if v.stats == nil || v.stats["final"] == nil || v.stats["final"].N != n {
		t.Fatalf("хязгаараас олон мөрт статистик: %+v", v.stats)
	}

	// l:e1 asc: шалгалтгүй (хоосон, Ч) нь төгсгөлд — хязгааргүйгээр бүгдийг харж шалгана; Т = 0.
	all := journalPage(jr, nil, journalFilter{sort: journalSort{key: "l:e1"}, g: g}, n)
	withExam := 0
	for i := 0; i < n; i += 2 {
		if i != 6 {
			withExam++
		}
	}
	prev := -1.0
	for k, s := range all.students {
		val, ok := jr.num(journalKey{kind: jkLesson, les: &jr.lessons[1]}, jr.idx2(s.UserID), false, g)
		if (k < withExam) != ok {
			t.Fatalf("l:e1 asc: %d-р мөр (%s) хоосон эсэх %v", k, s.UserID, !ok)
		}
		if ok && val < prev {
			t.Fatalf("l:e1 asc эвдэрсэн: %d", k)
		}
		if ok {
			prev = val
		}
	}
	if all.stats != nil {
		t.Fatal("хязгаараас бага бол статистик өгөхгүй")
	}
	if all.students[0].UserID != "u0004" && all.students[0].UserID != "u0000" {
		// Т (u0004) = 0, u0000 best 0 — хоёулаа 0; тогтвортой эрэмбээр u0000 түрүүлнэ.
		t.Fatalf("l:e1 asc эхний мөр: %s", all.students[0].UserID)
	}
	desc := journalPage(jr, nil, journalFilter{sort: journalSort{key: "l:e1", desc: true}, g: g}, n)
	if last := desc.students[n-1].UserID; jr.cells[last]["e1"] != nil && last != "u0006" {
		t.Fatalf("l:e1 desc: хоосон нь төгсгөлд биш (%s)", last)
	}

	// Шүүлт: нийт тоо бүх мөрөөр, хязгаараас үл хамааран.
	count := func(f func(i int) bool) int {
		c := 0
		for i := range n {
			if f(i) {
				c++
			}
		}
		return c
	}
	pts := func(i int) int { return (i * 37) % 101 }
	cases := []struct {
		f    []string
		want int
	}{
		{[]string{"lt:l:l1:50"}, count(func(i int) bool { return pts(i) < 50 })},
		{[]string{"gte:l:l1:50"}, count(func(i int) bool { return pts(i) >= 50 })},
		{[]string{"gte:l:l1:50", "lt:l:l1:80"}, count(func(i int) bool { return pts(i) >= 50 && pts(i) < 80 })},
		{[]string{"empty:c:c_a"}, count(func(i int) bool { return i%3 != 0 })},
		{[]string{"gte:c:c_a:5"}, count(func(i int) bool { return i%3 == 0 && i%11 >= 5 })},
		{[]string{"lt:l:a1:10"}, count(func(i int) bool { return i%4 == 0 && i%21 < 10 })},
		{[]string{"empty:l:e1"}, count(func(i int) bool { return i%2 == 1 || i == 6 })},
		{[]string{"ungraded"}, count(func(i int) bool { return i%4 == 1 })},
		{[]string{"lt:done:3"}, n},
		{[]string{"gte:final:0"}, n},
		{[]string{"bogus", "lt:l:nope:5", "lt:name:5", "empty:name", "lt:c:c_del:5", "gte:l:l1:x"}, n}, // танигдаагүйг үл тооно
	}
	for _, c := range cases {
		v := journalPage(jr, nil, journalFilter{conds: parseJournalConds(c.f), g: g}, journalStudents)
		if v.total != c.want || len(v.students) != min(c.want, journalStudents) {
			t.Fatalf("%v: нийт %d, хуудас %d (%d хүлээсэн)", c.f, v.total, len(v.students), c.want)
		}
	}
	// fail: дүн тэнцэх босгоос доош.
	fails := 0
	for _, gr := range g.grades.by {
		if gr.Pct != nil && !gr.Pass {
			fails++
		}
	}
	if v := journalPage(jr, nil, journalFilter{conds: parseJournalConds([]string{"fail"}), g: g}, journalStudents); v.total != fails || fails == 0 {
		t.Fatalf("fail: %d (%d)", v.total, fails)
	}
	// Дүнгүй (тохиргоо унтраалттай) үед fail/missing-ийг үл тооно.
	off := viewGrading(jr, nil, marks)
	if v := journalPage(jr, nil, journalFilter{conds: parseJournalConds([]string{"fail", "missing"}), g: off}, journalStudents); v.total != n {
		t.Fatalf("дүнгүй fail: %d", v.total)
	}

	// Статистик: шүүсэн бүх мөрөөр.
	st := v.stats
	l1 := st["l:l1"]
	sum, lo, hi := 0, 100, 0
	vals := make([]int, 0, n)
	pass := 0
	for i := range n {
		p := pts(i)
		sum += p
		lo, hi = min(lo, p), max(hi, p)
		vals = append(vals, p)
		if float64(p) >= cfg.Pass {
			pass++
		}
	}
	sort.Ints(vals)
	if l1.N != n || *l1.Min != float64(lo) || *l1.Max != float64(hi) || *l1.Avg != gradeRound(float64(sum)/n, 2) || *l1.Med != float64(vals[(n-1)/2]) || *l1.Pass != pass {
		t.Fatalf("l:l1 статистик: %+v avg %v med %v (хүлээсэн avg %v med %v pass %d)", l1, *l1.Avg, *l1.Med, float64(sum)/n, vals[(n-1)/2], pass)
	}
	if a := st["l:a1"]; a.N != n/4 || *a.Max != 20 || a.Pass == nil {
		t.Fatalf("l:a1 статистик: %+v", a)
	}
	if c := st["c:c_a"]; c.N != count(func(i int) bool { return i%3 == 0 }) {
		t.Fatalf("c:c_a статистик: %+v", c)
	}
	if _, ok := st["c:c_del"]; ok {
		t.Fatal("устгасан баганын статистик")
	}
	if d := st["done"]; d.N != n || *d.Med != 2 || d.Pass != nil {
		t.Fatalf("done статистик: %+v", d)
	}
	if r := st["rank"]; r.N != n || *r.Med != 40 {
		t.Fatalf("rank статистик: %+v", r)
	}
	// Шүүсэн мөрөөр: lt:l:l1:50 → l:l1-ийн дээд < 50.
	if v := journalPage(jr, nil, journalFilter{conds: parseJournalConds([]string{"lt:l:l1:50"}), g: g}, journalStudents); *v.stats["l:l1"].Max >= 50 {
		t.Fatalf("шүүсэн статистик: %+v", v.stats["l:l1"])
	}
	// Хуудасны гар дүн: устгасан баганынх орохгүй.
	marks["u0000"]["c_del"] = store.JournalMark{Val: gf(1), Ver: 1}
	pg := journalPage(jr, nil, journalFilter{g: g}, 5)
	if row := pg.marks["u0000"]; row == nil || row["c_a"].V == nil || *row["c_a"].V != 0 {
		t.Fatalf("хуудасны гар дүн: %+v", pg.marks)
	} else if _, ok := row["c_del"]; ok {
		t.Fatal("устгасан баганын гар дүн хуудсанд")
	}
	if pg.marks["u0001"] != nil {
		t.Fatal("гар дүнгүй мөр")
	}
	if !reflect.DeepEqual(before, jr.students) {
		t.Fatal("кэшлэсэн нэгтгэл өөрчлөгдлөө")
	}
	for i := range jr.students {
		if jr.students[i].Grade != nil {
			t.Fatal("кэшлэсэн нэгтгэлд дүн бичигдлээ")
		}
	}
}

// idx2 — тестэд: user_id → индекс.
func (jr *journalAgg) idx2(uid string) int {
	for i := range jr.students {
		if jr.students[i].UserID == uid {
			return i
		}
	}
	return -1
}

// Нэрийн эрэмбэ монгол цагаан толгойгоор (о<ө, у<ү), alias-ийг хэрэглэнэ; бүлгийн эрэмбэд бүлэггүй нь төгсгөлд;
// эрэмбэлэхгүй үед дараалал өөрчлөгдөхгүй.
func TestJournalPageMongolianCollation(t *testing.T) {
	names := []string{"Үүрийн", "Өлзий", "Бат", "Ургах", "Оюун", "Яргуй", "Ариун"}
	jr := &journalAgg{cells: map[string]map[string]*JournalCell{}, built: time.Now()}
	for i, nm := range names {
		jr.students = append(jr.students, JournalStudent{UserID: fmt.Sprintf("u%d", i), Name: nm, Enrolled: true})
		jr.lower = append(jr.lower, [2]string{strings.ToLower(nm), ""})
	}
	order := func(v journalView) string {
		var out []string
		for _, s := range v.students {
			out = append(out, s.Name)
		}
		return strings.Join(out, " ")
	}
	if got := order(journalPage(jr, nil, journalFilter{sort: journalSort{key: "name"}}, 100)); got != "Ариун Бат Оюун Өлзий Ургах Үүрийн Яргуй" {
		t.Fatalf("А–Я: %s", got)
	}
	if got := order(journalPage(jr, nil, journalFilter{sort: journalSort{key: "name", desc: true}}, 100)); got != "Яргуй Үүрийн Ургах Өлзий Оюун Бат Ариун" {
		t.Fatalf("Я–А: %s", got)
	}
	if got := order(journalPage(jr, nil, journalFilter{}, 100)); got != strings.Join(names, " ") {
		t.Fatalf("эрэмбэгүй: %s", got)
	}
	metas := map[string]store.CourseStudentMeta{
		"u2": {UserID: "u2", Alias: "Өнөр", Group: "5Б"}, // Бат → Өнөр
		"u0": {UserID: "u0", Group: "5А"},
		"u1": {UserID: "u1", Group: "5б"},
	}
	if got := order(journalPage(jr, metas, journalFilter{sort: journalSort{key: "name"}}, 100)); got != "Ариун Оюун Өлзий Өнөр Ургах Үүрийн Яргуй" {
		t.Fatalf("alias-аар: %s", got)
	}
	if got := order(journalPage(jr, metas, journalFilter{sort: journalSort{key: "group", desc: true}}, 100)); got != "Өнөр Өлзий Үүрийн Ургах Оюун Яргуй Ариун" {
		t.Fatalf("бүлгээр буурах (бүлэггүй нь төгсгөлд): %s", got)
	}
	if got := order(journalPage(jr, metas, journalFilter{sort: journalSort{key: "group"}}, 100)); got != "Үүрийн Өлзий Өнөр Ургах Оюун Яргуй Ариун" {
		t.Fatalf("бүлгээр өсөх (бүлэггүй нь төгсгөлд): %s", got)
	}
	if v := journalPage(jr, metas, journalFilter{conds: parseJournalConds([]string{"empty:group"})}, 100); v.total != 4 {
		t.Fatalf("бүлэггүй шүүлт: %d", v.total)
	}
}

func TestParseJournalSortConds(t *testing.T) {
	for raw, want := range map[string]journalSort{
		"final:desc": {key: "final", desc: true}, "l:ab:c:asc": {key: "l:ab:c"}, "name": {key: "name"}, "": {}, "l:x": {key: "l:x"},
	} {
		if got := parseJournalSort(raw); got != want {
			t.Errorf("%q: %+v", raw, got)
		}
	}
	got := parseJournalConds([]string{"fail", "lt:l:a:b:50", "gte:c:c_x:2,5", "empty:group", "lt:x", "zz", "gte:final:NaN"})
	want := []journalCond{{op: "fail"}, {op: "lt", key: "l:a:b", n: 50}, {op: "gte", key: "c:c_x", n: 2.5}, {op: "empty", key: "group"}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("шүүлт: %+v", got)
	}
}
