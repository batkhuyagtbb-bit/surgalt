package httpapi

import (
	"testing"
	"time"

	"surgalt/internal/store"
)

// Гүйцэтгэлийн хэмжүүрүүд: «Бүрэн судалсан», «Ажилласан хугацаа», «Нийт цаг», «Дуусгасан хугацаа», «Анхааруулгын хасалт».
func TestPerfMetricValues(t *testing.T) {
	st := &StudentStat{Sessions: 3, ActiveSec: 5400, LessonsDone: 3, LessonsTotal: 4, Violations: 4, WorkPct: 75, FinishDays: -1}
	want := map[string]float64{"completion": 75, "worktime": 75, "hours": 1.5, "penalty": 8}
	for id, w := range want {
		if v, ok := metricValue(st, id, nil); !ok || v != w {
			t.Fatalf("%s: %v %v, хүлээсэн %v", id, v, ok, w)
		}
	}
	if _, ok := metricValue(st, "finish_days", nil); ok {
		t.Fatal("бүх хичээлээ дуусгаагүй бол «Дуусгасан хугацаа» хоосон байх ёстой")
	}
	// Тохиргооны дүрэм: −5% / анхааруулга, дээд тал −15%.
	cfg := &store.JournalConfig{PenaltyPer: 5, PenaltyMax: 15}
	if v, _ := metricValue(st, "penalty", cfg); v != 15 {
		t.Fatalf("хасалтын дээд хязгаар: %v", v)
	}
	// Анхдагч дээд хязгаар −20%.
	if v, _ := metricValue(&StudentStat{Sessions: 1, Violations: 50}, "penalty", nil); v != 20 {
		t.Fatalf("анхдагч дээд хязгаар: %v", v)
	}
	// Суралцаагүй суралцагч: бүгд хоосон.
	none := &StudentStat{WorkPct: -1, FinishDays: -1}
	for _, id := range []string{"completion", "worktime", "hours", "finish_days", "penalty"} {
		if _, ok := metricValue(none, id, nil); ok {
			t.Fatalf("%s: суралцаагүй бол хоосон байх ёстой", id)
		}
	}
}

func TestSetWorktime(t *testing.T) {
	mk := func(sec int) *StudentStat { return &StudentStat{Sessions: 1, ActiveSec: sec, WorkPct: -1} }
	xs := []*StudentStat{mk(3600), mk(7200), mk(10800), mk(14400), {WorkPct: -1}}
	setWorktime(xs) // P75 of [1,2,3,4] цаг = 3 цаг
	got := []int{xs[0].WorkPct, xs[1].WorkPct, xs[2].WorkPct, xs[3].WorkPct, xs[4].WorkPct}
	if want := []int{33, 67, 100, 100, -1}; !equalInts(got, want) {
		t.Fatalf("ажилласан хугацаа: %v, хүлээсэн %v", got, want)
	}
	// Анги бүхэлдээ бага суралцсан: доод жишиг 30 минут.
	ys := []*StudentStat{mk(600)}
	setWorktime(ys)
	if ys[0].WorkPct != 33 {
		t.Fatalf("доод жишиг: %v", ys[0].WorkPct)
	}
}

func equalInts(a, b []int) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

func TestFinishDays(t *testing.T) {
	t0 := time.Date(2026, 12, 1, 10, 0, 0, 0, time.UTC)
	st := &StudentStat{Counts: map[string]int{}, ExamBest: -1, ExamAvg: -1, WorkPct: -1, FinishDays: -1, LessonsDone: 5, LessonsTotal: 5,
		firstView: t0, lastDone: t0.Add(50 * time.Hour)}
	st.finish(1, 0)
	if st.FinishDays != 3 {
		t.Fatalf("дуусгасан хугацаа: %d", st.FinishDays)
	}
	st2 := &StudentStat{Counts: map[string]int{}, ExamBest: -1, ExamAvg: -1, WorkPct: -1, FinishDays: -1, LessonsDone: 4, LessonsTotal: 5,
		firstView: t0, lastDone: t0.Add(time.Hour)}
	st2.finish(1, 0)
	if st2.FinishDays != -1 {
		t.Fatalf("дуусгаагүй: %d", st2.FinishDays)
	}
}

// «Анхааруулгын хасалт» тооцвол нийт хувиас хасна (дундажд орохгүй); «Ч» бол хасахгүй; 0-ээс доош биш.
func TestGradingPenalty(t *testing.T) {
	now := time.Now()
	col := store.JournalCol{ID: "c_a", Title: "А", Max: 10}
	marks := map[string]store.JournalMark{"c_a": {Val: gf(8), Ver: 1}} // 80%
	cfg := gradeCfg(t, func(c *store.JournalConfig) {
		c.Cols = []store.JournalCol{col}
		c.Metrics = []store.JournalMetric{{ID: "penalty", Show: true, Count: true}, {ID: "completion", Count: true}}
	})
	plan := newGradePlan(cfg, nil)
	if !plan.penalty || !plan.metrics || len(plan.items) != 2 { // гар багана + «Бүрэн судалсан»; хасалт зүйл биш
		t.Fatalf("төлөвлөгөө: %+v", plan)
	}
	st := &StudentStat{Sessions: 2, Violations: 3, LessonsDone: 2, LessonsTotal: 5, WorkPct: -1, FinishDays: -1}
	g := plan.studentM(nil, marks, st, now) // (80 + 40)/2 = 60 − 6 = 54
	if g.Pct == nil || *g.Pct != 54 || len(g.Flags) != 1 || g.Flags[0] != "penalty:6" {
		t.Fatalf("хасалт: %v %v", g.Pct, g.Flags)
	}
	ex := map[string]store.JournalMark{"c_a": {Val: gf(8), Ver: 1}, "m:penalty": {Mark: store.JournalMarkExcused, Ver: 1}}
	if g := plan.studentM(nil, ex, st, now); *g.Pct != 60 || len(g.Flags) != 0 {
		t.Fatalf("«Ч» хасалт: %v %v", *g.Pct, g.Flags)
	}
	low := map[string]store.JournalMark{"c_a": {Val: gf(0), Ver: 1}}
	zero := &StudentStat{Sessions: 1, Violations: 30, LessonsTotal: 5, WorkPct: -1, FinishDays: -1}
	if g := plan.studentM(nil, low, zero, now); *g.Pct != 0 {
		t.Fatalf("0-ээс доош: %v", *g.Pct)
	}
	if g := plan.studentM(nil, marks, nil, now); *g.Pct != 80 || len(g.Flags) != 0 { // хэмжилтгүй — хасахгүй
		t.Fatalf("хэмжилтгүй: %v %v", *g.Pct, g.Flags)
	}
}

func TestPenaltyConfigValidate(t *testing.T) {
	for _, bad := range []store.JournalConfig{{PenaltyPer: -1}, {PenaltyPer: 51}, {PenaltyMax: 101}} {
		c := bad
		c.On, c.Mode, c.OutOf, c.Pass = true, store.JournalModeAvg, 100, 60
		if err := c.Validate(); err == nil {
			t.Fatalf("буруу хасалтын тохиргоо зөвшөөрөгдлөө: %+v", bad)
		}
	}
	c := gradeCfg(t, func(c *store.JournalConfig) { c.PenaltyPer, c.PenaltyMax = 3, 30 })
	if per, mx := c.PenaltyRule(); per != 3 || mx != 30 {
		t.Fatalf("дүрэм: %v %v", per, mx)
	}
}
