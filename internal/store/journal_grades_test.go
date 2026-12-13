package store

import (
	"context"
	"errors"
	"math"
	"strings"
	"testing"
	"time"
)

func fptr(v float64) *float64 { return &v }
func sptr(v string) *string   { return &v }

// markCell — тестэд: нэг нүдэнд утга (col "l:" бол AB тэмдэг) бичнэ.
func markCell(t *testing.T, m *Memory, cid, uid, col string, v float64) {
	t.Helper()
	e := JournalMarkEdit{UserID: uid, Col: col, SetVal: true, Val: fptr(v)}
	if strings.HasPrefix(col, "l:") {
		e = JournalMarkEdit{UserID: uid, Col: col, Mark: sptr(JournalMarkAbsent)}
	}
	if _, _, err := m.SaveJournalMarks(context.Background(), cid, "t", "grid", []JournalMarkEdit{e}); err != nil {
		t.Fatal(err)
	}
}

// journalRows — (сургалт, суралцагч)-ийн санах ойн гар дүнгийн мөр (хоосныг ч) + түүхийн мөрийн тоо.
func journalRows(m *Memory, cid, uid string) int {
	g := &m.grade
	g.mu.Lock()
	defer g.mu.Unlock()
	n := 0
	for k := range g.marks[cid] {
		if k[0] == uid {
			n++
		}
	}
	for _, l := range g.log {
		if l.CourseID == cid && l.UserID == uid {
			n++
		}
	}
	return n
}

// Тохиргоо: анхдагч утга нөхөгдөнө; ver-ээр өрсөлдөөн (хуучин ver → ErrConflict, юу ч бичигдэхгүй); буруу тохиргоо
// *JournalConfigError, хадгалагдахгүй; уншсан тохиргоог өөрчилсөн ч store хөндөгдөхгүй.
func TestJournalConfigVerConflict(t *testing.T) {
	ctx := context.Background()
	m := NewMemory()
	if cfg, v, err := m.JournalConfig(ctx, "c1"); cfg != nil || v != 0 || err != nil {
		t.Fatalf("тохиргоогүй: %+v %d %v", cfg, v, err)
	}
	if _, err := m.SaveJournalConfig(ctx, "c1", "t", 5, &JournalConfig{On: true}); !errors.Is(err, ErrConflict) {
		t.Fatalf("тохиргоогүй үед ver 5: %v", err)
	}
	v1, err := m.SaveJournalConfig(ctx, "c1", "t", 0, &JournalConfig{On: true, OutOf: 70})
	if err != nil || v1 == 0 || v1 >= JournalVerMax {
		t.Fatalf("анхны хадгалалт: %d %v", v1, err)
	}
	cfg, v, _ := m.JournalConfig(ctx, "c1")
	if v != v1 || cfg.Mode != JournalModeAvg || cfg.OutOf != 70 || cfg.Missing != JournalMissingZero || cfg.Scale.Preset != JournalScalePct ||
		cfg.Cats == nil || cfg.Cols == nil || cfg.LessonCat == nil || cfg.V != 1 {
		t.Fatalf("анхдагч утга: %+v", cfg)
	}
	cfg.Cats = append(cfg.Cats, JournalCat{ID: "x", Name: "X"})
	if again, _, _ := m.JournalConfig(ctx, "c1"); len(again.Cats) != 0 {
		t.Fatal("уншсан тохиргоог өөрчлөхөд store хөндөгдлөө")
	}
	if _, err := m.SaveJournalConfig(ctx, "c1", "t2", 0, &JournalConfig{On: false}); !errors.Is(err, ErrConflict) {
		t.Fatalf("хуучин ver 0: %v", err)
	}
	v2, err := m.SaveJournalConfig(ctx, "c1", "t2", v1, &JournalConfig{On: false, OutOf: 100})
	if err != nil || v2 <= v1 {
		t.Fatalf("дараагийн хадгалалт: %d (%d) %v", v2, v1, err)
	}
	if _, err := m.SaveJournalConfig(ctx, "c1", "t", v1, &JournalConfig{On: true}); !errors.Is(err, ErrConflict) {
		t.Fatalf("хуучин ver v1: %v", err)
	}
	var ce *JournalConfigError
	if _, err := m.SaveJournalConfig(ctx, "c1", "t", v2, &JournalConfig{OutOf: 101}); !errors.As(err, &ce) || ce.Field != "out_of" {
		t.Fatalf("буруу тохиргоо: %v", err)
	}
	if cfg, v, _ := m.JournalConfig(ctx, "c1"); v != v2 || cfg.On || cfg.OutOf != 100 {
		t.Fatalf("буруу тохиргооны дараа: %+v %d", cfg, v)
	}
	if cfg, v, _ := m.JournalConfig(ctx, "c2"); cfg != nil || v != 0 {
		t.Fatal("өөр сургалт")
	}
}

func TestJournalConfigValidate(t *testing.T) {
	cats := func(n int) []JournalCat {
		out := make([]JournalCat, n)
		for i := range out {
			out[i] = JournalCat{ID: "k" + strings.Repeat("a", i+1), Name: "Ангилал", W: 10}
		}
		return out
	}
	cols := func(n int) []JournalCol {
		out := make([]JournalCol, n)
		for i := range out {
			out[i] = JournalCol{ID: "c_" + strings.Repeat("b", i%30+1) + string(rune('a'+i/30)), Title: "Багана", Max: 10}
		}
		return out
	}
	mn := []JournalBand{{Min: 90, Label: "A", GPA: 4}, {Min: 0, Label: "F"}}
	bad := map[string]JournalConfig{
		"cats":       {Cats: cats(13)},
		"cats.w":     {Cats: []JournalCat{{ID: "exam", Name: "Шалгалт", W: 101}}},
		"cats.name":  {Cats: []JournalCat{{ID: "exam", Name: strings.Repeat("я", 41)}}},
		"cats.empty": {Cats: []JournalCat{{ID: "exam", Name: "  "}}},
		"cats.id":    {Cats: []JournalCat{{ID: "Exam!", Name: "Ш"}}},
		"cats.dup":   {Cats: []JournalCat{{ID: "a", Name: "A"}, {ID: "a", Name: "B"}}},
		"cols":       {Cols: cols(101)},
		"cols.max":   {Cols: []JournalCol{{ID: "c_a", Title: "A", Max: 1001}}},
		"cols.max0":  {Cols: []JournalCol{{ID: "c_a", Title: "A", Max: 0}}},
		"cols.short": {Cols: []JournalCol{{ID: "c_a", Title: "A", Short: "123456789", Max: 10}}},
		"cols.title": {Cols: []JournalCol{{ID: "c_a", Title: "A\x01", Max: 10}}},
		"cols.id":    {Cols: []JournalCol{{ID: "x_a", Title: "A", Max: 10}}},
		"cols.cat":   {Cols: []JournalCol{{ID: "c_a", Title: "A", Max: 10, Cat: "nope"}}},
		"cols.date":  {Cols: []JournalCol{{ID: "c_a", Title: "A", Max: 10, Date: "2026-13-01"}}},
		"cols.kind":  {Cols: []JournalCol{{ID: "c_a", Title: "A", Max: 10, Kind: "fx"}}},
		"lesson_cat": {LessonCat: map[string]string{"l1": "nope"}},
		"bands.asc":  {Scale: JournalScale{Preset: JournalScaleCustom, Bands: []JournalBand{{Min: 0, Label: "F"}, {Min: 90, Label: "A"}}}},
		"bands.zero": {Scale: JournalScale{Preset: JournalScaleCustom, Bands: []JournalBand{{Min: 90, Label: "A"}, {Min: 10, Label: "F"}}}},
		"bands.none": {Scale: JournalScale{Preset: JournalScaleCustom}},
		"preset":     {Scale: JournalScale{Preset: "xx"}},
		"out_of":     {OutOf: 70.25},
		"out_of.neg": {OutOf: -5},
		"mode":       {Mode: "sum"},
		"missing":    {Missing: "never"},
		"round":      {Round: 3},
		"pass":       {Pass: 120},
		"nan":        {Pass: math.NaN()},
	}
	for name, c := range bad {
		var ce *JournalConfigError
		if err := c.Validate(); !errors.As(err, &ce) || ce.Msg == "" {
			t.Errorf("%s: алдаа гарах ёстой: %v", name, err)
		}
	}
	good := JournalConfig{On: true, Mode: JournalModeWeighted, OutOf: 70.5, Cats: cats(12), Cols: append(cols(100), JournalCol{ID: "c_zz", Title: "Устгасан", Max: 5, Deleted: true}),
		LessonCat: map[string]string{"l1": "", "l2": "ka"}, Scale: JournalScale{Preset: JournalScaleCustom, Bands: mn}, Pass: 60, Missing: JournalMissingSkip, Round: 2}
	good.Cols[0].Kind, good.Cols[0].Max = JournalColPass, 0
	if err := good.Validate(); err != nil {
		t.Fatalf("зөв тохиргоо: %v", err)
	}
	if good.Cols[0].Max != 1 || good.Cols[1].Kind != JournalColNum {
		t.Fatalf("анхдагч: %+v %+v", good.Cols[0], good.Cols[1])
	}
	cp := good.Clone()
	if err := cp.Validate(); err != nil || len(cp.Cols) != len(good.Cols) {
		t.Fatalf("дахин шалгахад: %v", err)
	}
}

// Гар дүн: хадгалах, унших, base зөрчил (нүд бүрээр, бусад нь хадгалагдана), өөрчлөгдөөгүй утга дахин бичигдэхгүй,
// арилгасан нүд уншихад алгасагдана (base 0-оор дахин бичиж болно), тэмдэг утгаас тусдаа, түүх бичигдэнэ, буруу утга
// юу ч бичихгүй, уншсан утгыг өөрчлөхөд store хөндөгдөхгүй.
func TestJournalMarksMemory(t *testing.T) {
	ctx := context.Background()
	m := NewMemory()
	saved, conf, err := m.SaveJournalMarks(ctx, "c1", "t1", "grid", []JournalMarkEdit{
		{UserID: "u1", Col: "c_a", SetVal: true, Val: fptr(8.5)},
		{UserID: "u2", Col: "c_a", SetVal: true, Val: fptr(10)},
		{UserID: "u1", Col: "l:l1", Mark: sptr(JournalMarkExcused)},
	})
	if err != nil || len(saved) != 3 || len(conf) != 0 {
		t.Fatalf("эхний багц: %+v %+v %v", saved, conf, err)
	}
	for _, s := range saved {
		if s.Ver == 0 || s.Ver >= JournalVerMax || s.By != "t1" || s.At.IsZero() {
			t.Fatalf("хадгалсан мөр: %+v", s)
		}
	}
	all, _ := m.JournalMarks(ctx, "c1")
	if len(all) != 2 || *all["u1"]["c_a"].Val != 8.5 || all["u1"]["l:l1"].Mark != JournalMarkExcused || all["u1"]["l:l1"].Val != nil {
		t.Fatalf("унших: %+v", all)
	}
	*all["u1"]["c_a"].Val = 1
	if again, _ := m.JournalMarks(ctx, "c1"); *again["u1"]["c_a"].Val != 8.5 {
		t.Fatal("уншсан утгыг өөрчлөхөд store хөндөгдлөө")
	}
	ver1 := saved[0].Ver

	// Зөрчил: u1/c_a-г хуучин base (0)-ээр, u2/c_a-г зөв base-ээр — эхнийх нь зөрчил, хоёр дахь нь хадгалагдана.
	saved2, conf2, err := m.SaveJournalMarks(ctx, "c1", "t2", "paste", []JournalMarkEdit{
		{UserID: "u1", Col: "c_a", SetVal: true, Val: fptr(3), Base: 0},
		{UserID: "u2", Col: "c_a", SetVal: true, Val: fptr(4), Base: saved[1].Ver},
	})
	if err != nil || len(conf2) != 1 || conf2[0].UserID != "u1" || *conf2[0].Val != 8.5 || conf2[0].Ver != ver1 || conf2[0].By != "t1" {
		t.Fatalf("зөрчил: %+v %v", conf2, err)
	}
	if len(saved2) != 1 || saved2[0].UserID != "u2" || *saved2[0].Val != 4 || saved2[0].Ver <= saved[1].Ver {
		t.Fatalf("зөрчилгүй нь: %+v", saved2)
	}

	// Ижил утга: дахин бичихгүй (хуучин ver-ээрээ буцна), түүх нэмэгдэхгүй.
	before := len(m.grade.log)
	saved3, _, _ := m.SaveJournalMarks(ctx, "c1", "t1", "grid", []JournalMarkEdit{{UserID: "u1", Col: "c_a", SetVal: true, Val: fptr(8.5), Base: ver1}})
	if len(saved3) != 1 || saved3[0].Ver != ver1 || len(m.grade.log) != before {
		t.Fatalf("ижил утга: %+v, түүх %d→%d", saved3, before, len(m.grade.log))
	}

	// Тэмдэг утгыг хадгална (AB нь утгыг дарах нь дүнгийн тооцооных); утгыг арилгахад тэмдэг үлдэнэ.
	s4, _, _ := m.SaveJournalMarks(ctx, "c1", "t1", "grid", []JournalMarkEdit{{UserID: "u1", Col: "c_a", Mark: sptr(JournalMarkAbsent), Base: ver1}})
	if s4[0].Mark != JournalMarkAbsent || *s4[0].Val != 8.5 {
		t.Fatalf("тэмдэг: %+v", s4)
	}
	// Бүрэн арилгах: утга null, тэмдэг "" → хоосон мөр, уншихад алга; base 0-оор дахин бичнэ.
	s5, c5, _ := m.SaveJournalMarks(ctx, "c1", "t1", "clear", []JournalMarkEdit{{UserID: "u1", Col: "c_a", SetVal: true, Val: nil, Mark: sptr(""), Base: s4[0].Ver}})
	if len(c5) != 0 || s5[0].Val != nil || s5[0].Mark != "" || s5[0].Ver <= s4[0].Ver {
		t.Fatalf("арилгах: %+v %+v", s5, c5)
	}
	if all, _ := m.JournalMarks(ctx, "c1"); all["u1"]["c_a"].Ver != 0 || len(all["u1"]) != 1 {
		t.Fatalf("арилгасан нүд уншигдлаа: %+v", all["u1"])
	}
	if _, c6, _ := m.SaveJournalMarks(ctx, "c1", "t1", "undo", []JournalMarkEdit{{UserID: "u1", Col: "c_a", SetVal: true, Val: fptr(2), Base: 0}}); len(c6) != 0 {
		t.Fatalf("арилгасан нүдийг base 0-оор: %+v", c6)
	}
	// Арилгасан нүдийг өөр багшийн хуучин (арилгахаас өмнөх) base-ээр бичвэл зөрчил.
	if _, c7, _ := m.SaveJournalMarks(ctx, "c1", "t2", "grid", []JournalMarkEdit{{UserID: "u1", Col: "c_a", SetVal: true, Val: fptr(1), Base: ver1}}); len(c7) != 1 {
		t.Fatalf("хуучин base: %+v", c7)
	}

	// Түүх: өөрчлөлт бүр (src, хуучин/шинэ утга, тэмдэг).
	var log []JournalMarkLog
	for _, l := range m.grade.log {
		if l.UserID == "u1" && l.Col == "c_a" {
			log = append(log, l)
		}
	}
	if len(log) != 4 || log[0].OldVal != nil || *log[0].NewVal != 8.5 || log[1].NewMark != JournalMarkAbsent || log[2].Src != "clear" ||
		log[2].NewVal != nil || *log[2].OldVal != 8.5 || log[3].Src != "undo" || log[3].By != "t1" {
		t.Fatalf("түүх: %+v", log)
	}

	// Буруу засвар: юу ч бичихгүй.
	n := len(m.grade.log)
	if _, _, err := m.SaveJournalMarks(ctx, "c1", "t1", "grid", []JournalMarkEdit{{UserID: "u3", Col: "c_a", SetVal: true, Val: fptr(1)}, {UserID: "u4", Col: "c_a", SetVal: true, Val: fptr(math.Inf(1))}}); err == nil {
		t.Fatal("Inf утга")
	}
	if _, _, err := m.SaveJournalMarks(ctx, "c1", "t1", "grid", []JournalMarkEdit{{UserID: "", Col: "c_a"}}); err == nil {
		t.Fatal("хоосон суралцагч")
	}
	if all, _ := m.JournalMarks(ctx, "c1"); all["u3"] != nil || len(m.grade.log) != n {
		t.Fatal("буруу багц бичигдлээ")
	}
	if s, c, err := m.SaveJournalMarks(ctx, "c1", "t1", "grid", nil); err != nil || s == nil || c == nil {
		t.Fatalf("хоосон багц: %v %v %v", s, c, err)
	}
	// Өөр сургалт тусдаа.
	if all, _ := m.JournalMarks(ctx, "c2"); len(all) != 0 {
		t.Fatal("өөр сургалт")
	}
	// Нэг багцад нэг нүдийг хоёр удаа: дараалан хэрэглэнэ, нэг л мөр.
	s8, _, _ := m.SaveJournalMarks(ctx, "c1", "t1", "fill", []JournalMarkEdit{{UserID: "u9", Col: "c_a", SetVal: true, Val: fptr(1)}, {UserID: "u9", Col: "c_a", SetVal: true, Val: fptr(2)}})
	if len(s8) != 1 || *s8[0].Val != 2 {
		t.Fatalf("давхар засвар: %+v", s8)
	}
}

// ExamSummaries: active-ийг алгасна; (суралцагч, шалгалт) бүрт шилдэг хувь, тэнцсэн эсэх, тоо, зогсоосон, сүүлийн цаг;
// 5000-аас олон оролдлоготой ч шилдэг нь зөв.
func TestExamSummariesMemory(t *testing.T) {
	ctx := context.Background()
	m := NewMemory()
	base := time.Now().Add(-time.Hour)
	add := func(uid, lid, cid, status string, pct int, passed bool, at time.Time) {
		t.Helper()
		fin := at.Add(time.Minute)
		a := &ExamAttempt{UserID: uid, LessonID: lid, CourseID: cid, Status: status, Pct: pct, Passed: passed, StartedAt: at}
		if status != AttemptActive {
			a.FinishedAt = &fin
		}
		if err := m.CreateExamAttempt(ctx, a); err != nil {
			t.Fatal(err)
		}
	}
	add("u1", "e1", "c1", AttemptSubmitted, 40, false, base)
	add("u1", "e1", "c1", AttemptSubmitted, 85, true, base.Add(time.Minute))
	add("u1", "e1", "c1", AttemptTerminated, 10, false, base.Add(2*time.Minute))
	add("u1", "e1", "c1", AttemptActive, 100, true, base.Add(3*time.Minute)) // дуусаагүй — тооцохгүй
	add("u2", "e1", "c1", AttemptActive, 0, false, base)                     // зөвхөн active — мөргүй
	add("u1", "e2", "c1", AttemptExpired, 0, false, base)
	add("u1", "e1", "c2", AttemptSubmitted, 99, true, base) // өөр сургалт
	for i := range 5100 {
		add("u3", "e1", "c1", AttemptSubmitted, i%50, false, base.Add(time.Duration(i)*time.Second))
	}
	add("u3", "e1", "c1", AttemptSubmitted, 97, true, base.Add(-time.Hour)) // хамгийн хуучин нь шилдэг

	sums, err := m.ExamSummaries(ctx, "c1")
	if err != nil {
		t.Fatal(err)
	}
	got := map[[2]string]ExamSummary{}
	for _, s := range sums {
		got[[2]string{s.UserID, s.LessonID}] = s
	}
	if len(got) != 3 || len(sums) != 3 {
		t.Fatalf("мөр: %+v", sums)
	}
	e1 := got[[2]string{"u1", "e1"}]
	if e1.Best != 85 || !e1.Passed || e1.Tries != 3 || e1.Terminated != 1 || !e1.LastStart.Equal(base.Add(2*time.Minute)) ||
		e1.LastFinish == nil || !e1.LastFinish.Equal(base.Add(3*time.Minute)) {
		t.Fatalf("u1/e1: %+v", e1)
	}
	if e2 := got[[2]string{"u1", "e2"}]; e2.Best != 0 || e2.Passed || e2.Tries != 1 {
		t.Fatalf("u1/e2: %+v", e2)
	}
	if u3 := got[[2]string{"u3", "e1"}]; u3.Best != 97 || !u3.Passed || u3.Tries != 5101 {
		t.Fatalf("u3/e1 (5000-аас олон): %+v", u3)
	}
}
