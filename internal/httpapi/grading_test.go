package httpapi

import (
	"reflect"
	"testing"
	"time"

	"surgalt/internal/store"
)

func gf(v float64) *float64 { return &v }
func gi(v int) *int         { return &v }

// gradeCfg — анхдагч тохиргоо (4 ангилал, avg, missing zero, 1 орон) + өөрчлөлт; Validate-ээр нөхнө.
func gradeCfg(t *testing.T, mod func(*store.JournalConfig)) *store.JournalConfig {
	t.Helper()
	c := &store.JournalConfig{On: true, Mode: store.JournalModeAvg, OutOf: 100, Pass: 60, Missing: store.JournalMissingZero, Round: 1,
		Cats: []store.JournalCat{{ID: "exam", Name: "Шалгалт", W: 40}, {ID: "asg", Name: "Даалгавар", W: 30},
			{ID: "manual", Name: "Гар дүн", W: 20}, {ID: "lesson", Name: "Хичээл (идэвх)", W: 10}}}
	if mod != nil {
		mod(c)
	}
	if err := c.Validate(); err != nil {
		t.Fatalf("тохиргоо: %v", err)
	}
	return c
}

// Нийт дүнгийн хүснэгтэн тест: avg/weighted, «Нэгдсэн хувь», хоосон дүнгийн бодлого, Ч/Т, хасалт, бутархай, хуваарь.
func TestComputeGrades(t *testing.T) {
	now := time.Date(2026, 12, 11, 12, 0, 0, 0, time.UTC)
	past, future := now.Add(-time.Hour), now.Add(time.Hour)
	lessons := []JournalLesson{{ID: "e1", Kind: "exam", Max: 100}, {ID: "a1", Kind: "assignment", Max: 10}, {ID: "l1", Kind: "lesson", Max: 100}}
	withDue := func(d time.Time) []JournalLesson {
		ls := append([]JournalLesson{}, lessons...)
		ls[1].Due = &d
		return ls
	}
	cells := func(exam int, asg *int, lesson int) map[string]*JournalCell {
		out := map[string]*JournalCell{}
		if exam >= 0 {
			out["e1"] = &JournalCell{Exam: &JournalExam{Best: exam, Tries: 1}}
		}
		if asg != nil {
			out["a1"] = &JournalCell{Asg: &JournalAsg{Score: asg, Max: 10}}
		}
		if lesson >= 0 {
			out["l1"] = &JournalCell{Viewed: true, Points: lesson}
		}
		return out
	}
	full := cells(80, gi(8), 80) // бүгд 80%
	mark := func(col, m string, v *float64) map[string]store.JournalMark {
		return map[string]store.JournalMark{col: {Mark: m, Val: v, Ver: 1}}
	}
	col := func(id, kind string, max float64) store.JournalCol {
		return store.JournalCol{ID: id, Title: "Багана", Kind: kind, Max: max}
	}
	weighted := func(c *store.JournalConfig) { c.Mode = store.JournalModeWeighted }

	tests := []struct {
		name    string
		cfg     func(*store.JournalConfig)
		lessons []JournalLesson // nil бол lessons
		noLes   bool
		cells   map[string]*JournalCell
		marks   map[string]store.JournalMark
		pct     *float64
		val     *float64
		letter  string
		gpa     *float64
		pass    bool
		flags   []string
		cats    map[string]*float64
	}{
		{name: "avg, нэгдсэн 70: дундаж 80 → 56", cfg: func(c *store.JournalConfig) { c.OutOf = 70 }, cells: full, pct: gf(80), val: gf(56), pass: true, flags: []string{},
			cats: map[string]*float64{"exam": gf(80), "asg": gf(80), "manual": nil, "lesson": gf(80)}},
		{name: "avg, нэгдсэн 100", cells: full, pct: gf(80), val: gf(80), pass: true, flags: []string{}},
		{name: "avg, нэгдсэн 70.5", cfg: func(c *store.JournalConfig) { c.OutOf = 70.5 }, cells: cells(70, gi(7), 70), pct: gf(70), val: gf(49.4), pass: true, flags: []string{}},
		{name: "missing zero: үзээгүй хичээл 0", cells: cells(80, gi(8), -1), pct: gf(53.3), val: gf(53.3), flags: []string{"missing:1"}},
		{name: "missing skip: үзээгүй хичээлийг тооцохгүй", cfg: func(c *store.JournalConfig) { c.Missing = store.JournalMissingSkip }, cells: cells(80, gi(8), -1), pct: gf(80), val: gf(80), pass: true, flags: []string{}},
		{name: "lesson_cat \"\": хичээлийг хасна (zero-д ч)", cfg: func(c *store.JournalConfig) { c.LessonCat = map[string]string{"l1": ""} }, cells: cells(80, gi(8), -1), pct: gf(80), val: gf(80), pass: true, flags: []string{}},
		{name: "lesson_cat \"\": weighted-д ч", cfg: func(c *store.JournalConfig) { weighted(c); c.LessonCat = map[string]string{"e1": ""} }, cells: cells(0, gi(8), 80), pct: gf(80), val: gf(80), pass: true, flags: []string{}},
		{name: "EX: зүйлийг тооцохгүй", cells: cells(20, gi(8), 80), marks: mark("l:e1", store.JournalMarkExcused, nil), pct: gf(80), val: gf(80), pass: true, flags: []string{}},
		{name: "AB: 0 (утгыг дарна)", cells: cells(90, gi(8), 80), marks: mark("l:e1", store.JournalMarkAbsent, nil), pct: gf(53.3), val: gf(53.3), flags: []string{}},
		{name: "AB: оролдоогүй ч 0, missing биш", cfg: func(c *store.JournalConfig) { c.Missing = store.JournalMissingSkip }, cells: cells(-1, gi(8), 80), marks: mark("l:e1", store.JournalMarkAbsent, nil), pct: gf(53.3), val: gf(53.3), flags: []string{}},
		{name: "zero_due: хугацаа өнгөрөөгүй — тооцохгүй", cfg: func(c *store.JournalConfig) { c.Missing = store.JournalMissingZeroDue }, lessons: withDue(future), cells: cells(80, nil, 80), pct: gf(80), val: gf(80), pass: true, flags: []string{}},
		{name: "zero_due: хугацаа өнгөрсөн — 0", cfg: func(c *store.JournalConfig) { c.Missing = store.JournalMissingZeroDue }, lessons: withDue(past), cells: cells(80, nil, 80), pct: gf(53.3), val: gf(53.3), flags: []string{"missing:1"}},
		{name: "zero_due: хугацаагүй хичээл — тооцохгүй", cfg: func(c *store.JournalConfig) { c.Missing = store.JournalMissingZeroDue }, cells: cells(80, gi(8), -1), pct: gf(80), val: gf(80), pass: true, flags: []string{}},
		{name: "skip: хугацаа өнгөрсөн — тооцохгүй, missing тэмдэг", cfg: func(c *store.JournalConfig) { c.Missing = store.JournalMissingSkip }, lessons: withDue(past), cells: cells(80, nil, 80), pct: gf(80), val: gf(80), pass: true, flags: []string{"missing:1"}},
		{name: "дүгнээгүй даалгавар: тооцохгүй, ungraded", cells: map[string]*JournalCell{"e1": {Exam: &JournalExam{Best: 80}}, "a1": {Asg: &JournalAsg{Max: 10}}, "l1": {Viewed: true, Points: 80}},
			pct: gf(80), val: gf(80), pass: true, flags: []string{"ungraded:1"}},
		{name: "хасагдсан хичээл: 0", cells: map[string]*JournalCell{"e1": {Exam: &JournalExam{Best: 90}}, "a1": {Asg: &JournalAsg{Score: gi(9), Max: 10}}, "l1": {Viewed: true, Disq: true, Points: 55}},
			pct: gf(60), val: gf(60), pass: true, flags: []string{}},
		{name: "weighted: жин 100 биш — харьцаагаар", cfg: weighted, cells: cells(90, gi(6), 100), pct: gf(80), val: gf(80), pass: true, flags: []string{},
			cats: map[string]*float64{"exam": gf(90), "asg": gf(60), "manual": nil, "lesson": gf(100)}},
		{name: "weighted: жин 150", cfg: func(c *store.JournalConfig) {
			weighted(c)
			c.Cats = []store.JournalCat{{ID: "exam", Name: "Ш", W: 50}, {ID: "asg", Name: "Д", W: 50}, {ID: "lesson", Name: "Х", W: 50}}
		}, cells: cells(90, gi(6), 100), pct: gf(83.3), val: gf(83.3), pass: true, flags: []string{}},
		{name: "weighted: өгөгдөлгүй ангилал хуваарьт орохгүй", cfg: func(c *store.JournalConfig) { weighted(c); c.Missing = store.JournalMissingSkip }, cells: cells(90, nil, 100),
			pct: gf(92), val: gf(92), pass: true, flags: []string{}, cats: map[string]*float64{"exam": gf(90), "asg": nil, "manual": nil, "lesson": gf(100)}},
		{name: "weighted: жин 0 ангилал тооцогдохгүй", cfg: func(c *store.JournalConfig) { weighted(c); c.Cats[3].W = 0 }, cells: cells(90, gi(6), 0), pct: gf(77.1), val: gf(77.1), pass: true, flags: []string{}},
		{name: "weighted: бүх жин 0 — дүнгүй", cfg: func(c *store.JournalConfig) {
			weighted(c)
			for i := range c.Cats {
				c.Cats[i].W = 0
			}
		}, cells: full, flags: []string{}},
		{name: "гар багана: оноо ба тэнцсэн", cfg: func(c *store.JournalConfig) {
			c.Cols = []store.JournalCol{col("c_a", "num", 20), col("c_b", "pass", 1)}
		}, cells: full, marks: map[string]store.JournalMark{"c_a": {Val: gf(15)}, "c_b": {Val: gf(1)}}, pct: gf(83), val: gf(83), pass: true, flags: []string{}},
		{name: "гар багана: устгасныг тооцохгүй", cfg: func(c *store.JournalConfig) {
			x := col("c_x", "num", 10)
			x.Deleted = true
			c.Cols = []store.JournalCol{x}
		}, cells: full, marks: map[string]store.JournalMark{"c_x": {Val: gf(0)}}, pct: gf(80), val: gf(80), pass: true, flags: []string{}},
		{name: "гар багана: огноо өнгөрсөн, zero_due — 0", cfg: func(c *store.JournalConfig) {
			c.Missing = store.JournalMissingZeroDue
			d := col("c_d", "num", 10)
			d.Date = "2020-01-01"
			f := col("c_f", "num", 10)
			f.Date = "2099-01-01"
			c.Cols = []store.JournalCol{d, f}
		}, cells: full, pct: gf(60), val: gf(60), pass: true, flags: []string{"missing:1"}},
		{name: "гар багана: AB утгыг дарна, хэтэрсэн утга 100", cfg: func(c *store.JournalConfig) {
			c.Cols = []store.JournalCol{col("c_a", "num", 10), col("c_b", "num", 10)}
		}, noLes: true, marks: map[string]store.JournalMark{"c_a": {Val: gf(10), Mark: store.JournalMarkAbsent}, "c_b": {Val: gf(15)}}, pct: gf(50), val: gf(50), flags: []string{}},
		{name: "гар багана: ангилалгүй нь «Гар дүн»", cfg: func(c *store.JournalConfig) {
			weighted(c)
			c.Cols = []store.JournalCol{col("c_a", "num", 10)}
		}, noLes: true, marks: map[string]store.JournalMark{"c_a": {Val: gf(7)}}, pct: gf(70), val: gf(70), pass: true, flags: []string{},
			cats: map[string]*float64{"exam": nil, "asg": nil, "manual": gf(70), "lesson": nil}},
		{name: "бутархай: 89.5 → 90", cfg: func(c *store.JournalConfig) {
			c.Round, c.OutOf = 0, 70
			c.Cols = []store.JournalCol{col("c_a", "num", 200)}
		}, noLes: true, marks: map[string]store.JournalMark{"c_a": {Val: gf(179)}}, pct: gf(90), val: gf(63), pass: true, flags: []string{}},
		{name: "бутархай: 89.4 → 89", cfg: func(c *store.JournalConfig) {
			c.Round = 0
			c.Cols = []store.JournalCol{col("c_a", "num", 1000)}
		}, noLes: true, marks: map[string]store.JournalMark{"c_a": {Val: gf(894)}}, pct: gf(89), val: gf(89), pass: true, flags: []string{}},
		{name: "тооцох зүйлгүй — дүнгүй", noLes: true, flags: []string{}},
	}
	mnCase := func(v float64, pct float64, letter string, gpa float64, pass bool) {
		tests = append(tests, struct {
			name    string
			cfg     func(*store.JournalConfig)
			lessons []JournalLesson
			noLes   bool
			cells   map[string]*JournalCell
			marks   map[string]store.JournalMark
			pct     *float64
			val     *float64
			letter  string
			gpa     *float64
			pass    bool
			flags   []string
			cats    map[string]*float64
		}{name: "МУИС хуваарь " + letter, cfg: func(c *store.JournalConfig) {
			c.Scale.Preset = store.JournalScaleMN
			c.Cols = []store.JournalCol{col("c_a", "num", 1000)}
		}, noLes: true, marks: map[string]store.JournalMark{"c_a": {Val: gf(v)}}, pct: gf(pct), val: gf(pct), letter: letter, gpa: gf(gpa), pass: pass, flags: []string{}})
	}
	mnCase(960, 96, "A", 4.0, true)
	mnCase(959, 95.9, "A−", 3.7, true)
	mnCase(880, 88, "B+", 3.3, true)
	mnCase(600, 60, "D−", 0.7, true)
	mnCase(599, 59.9, "F", 0, false)
	mnCase(0, 0, "F", 0, false)

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			cfg := gradeCfg(t, tc.cfg)
			ls := lessons
			if tc.lessons != nil {
				ls = tc.lessons
			}
			if tc.noLes {
				ls = nil
			}
			g := newGradePlan(cfg, ls).student(tc.cells, tc.marks, now)
			eq := func(a, b *float64) bool { return (a == nil) == (b == nil) && (a == nil || *a == *b) }
			if !eq(g.Pct, tc.pct) || !eq(g.Val, tc.val) || g.Letter != tc.letter || !eq(g.GPA, tc.gpa) || g.Pass != tc.pass ||
				!reflect.DeepEqual(g.Flags, tc.flags) || g.OutOf != cfg.OutOf {
				t.Fatalf("дүн: pct %v val %v letter %q gpa %v pass %v flags %v out_of %v",
					fv(g.Pct), fv(g.Val), g.Letter, fv(g.GPA), g.Pass, g.Flags, g.OutOf)
			}
			for id, want := range tc.cats {
				if got, ok := g.Cats[id]; !ok || !eq(got, want) {
					t.Fatalf("ангилал %s: %v (%v)", id, fv(got), fv(want))
				}
			}
		})
	}
}

func fv(p *float64) any {
	if p == nil {
		return nil
	}
	return *p
}

func TestGradeRound(t *testing.T) {
	for _, c := range []struct {
		x    float64
		d    int
		want float64
	}{{89.5, 0, 90}, {89.4999999, 0, 89}, {89.49999999999999, 0, 90}, {-2.5, 0, -3}, {56.25, 1, 56.3}, {56.24, 1, 56.2}, {1.005, 2, 1.01}, {80 * 0.7, 1, 56}} {
		if got := gradeRound(c.x, c.d); got != c.want {
			t.Errorf("gradeRound(%v, %d) = %v, %v хүлээсэн", c.x, c.d, got, c.want)
		}
	}
}

// «Тэнцсэн/Тэнцээгүй» хуваарь cfg.pass-аар; pct хуваарьт үсэг, голч алга; computeGrades бүх суралцагчид; label.
func TestGradeScales(t *testing.T) {
	now := time.Now()
	cfg := gradeCfg(t, func(c *store.JournalConfig) {
		c.Scale.Preset, c.Pass = store.JournalScalePass, 50
		c.Cols = []store.JournalCol{{ID: "c_a", Title: "А", Max: 100}}
	})
	students := []JournalStudent{{UserID: "u1"}, {UserID: "u2"}, {UserID: "u3"}}
	marks := map[string]map[string]store.JournalMark{"u1": {"c_a": {Val: gf(55)}}, "u2": {"c_a": {Val: gf(45)}}}
	gs := computeGrades(cfg, nil, students, nil, marks, now)
	if len(gs) != 3 || gs["u1"].Letter != "Тэнцсэн" || !gs["u1"].Pass || gs["u1"].GPA != nil || gs["u2"].Letter != "Тэнцээгүй" || gs["u2"].Pass {
		t.Fatalf("тэнцсэн хуваарь: %+v %+v", gs["u1"], gs["u2"])
	}
	if gs["u3"].Pct == nil || *gs["u3"].Pct != 0 || *gs["u3"].label() != "Тэнцээгүй" { // missing zero
		t.Fatalf("оруулаагүй: %+v", gs["u3"])
	}
	cfg.Scale.Preset = store.JournalScalePct
	cfg.OutOf = 70
	g := newGradePlan(cfg, nil).student(nil, marks["u1"], now)
	if g.Letter != "" || g.GPA != nil || *g.Val != 38.5 || *g.label() != "38.5" {
		t.Fatalf("хувийн хуваарь: %+v", g)
	}
	if (*StudentGrade)(nil).label() != nil || newGradePlan(gradeCfg(t, nil), nil).student(nil, nil, now).label() != nil {
		t.Fatal("дүнгүй label")
	}
}
