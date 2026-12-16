package httpapi

import (
	"math"
	"strconv"
	"sync/atomic"
	"time"

	"surgalt/internal/store"
)

// ---- Ухаалаг журнал: нийт дүнгийн тооцоо (зөвхөн сервер; вэб, мобайл зөвхөн харуулна) ----
// Тооцох зүйл (item): журналын харагдах хичээл бүр (lesson_cat[lid] === "" бол хасна) ба устгаагүй гар багана бүр.
// Зүйлийн хувь (0–100): шалгалт — шилдэг хувь; даалгавар — оноо/дээд×100 (илгээсэн боловч дүгнээгүй бол хоосон, «ungraded»);
// хичээл — үзсэн бол эрэмбийн оноо (хасагдсан бол 0); гар багана — v/max×100 (тэнцсэн/тэнцээгүй: 100/0).
// Тэмдэг: EX (Ч) — зүйлийг тооцохгүй; AB (Т) — 0 (ямар ч утгыг дарна).
// Хоосон зүйл: missing = skip — тооцохгүй, zero_due — хугацаа (хичээлийн due эсвэл баганын огноо) өнгөрсөн бол 0,
// zero — үргэлж 0. «missing» тоо = 0 гэж тооцсон эсвэл хугацаа нь өнгөрсөн хоосон зүйл.
// mode avg — бүх тооцсон зүйлийн энгийн дундаж; weighted — ангилал бүрийн дундаж, Σ(w·анг)/Σw (w>0, тооцсон зүйлтэй ангилал).
// Бутархай: хөвөгч таслалын алдааг (1e-9) арилгаад cfg.round орон хүртэл (тэгээс холдуулж) тоймлоно (gradeRound).
// val = round(pct × out_of / 100) — «Нэгдсэн хувь».
//
// Платформын хэмжүүр (itemMetric, cfg.metrics-д count:true оноон хэмжүүр бүр; гар дүнгийн багана нь "m:<id>"): утга нь
// сургалтын бүх хугацааны хэмжилтээс (measure.go) хувиар. EX (Ч) — тооцохгүй. Утга байхгүй, урьдчилсан (7 хоногоос бага)
// эсвэл хамаарахгүй бол ТООЦОХГҮЙ — хоосон дүнгийн бодлогоос үл хамааран хэзээ ч 0 болохгүй, «missing»-д ч орохгүй.
// avg аргад бусад зүйлтэй адил нэг зүйл; weighted аргад ангилалдаа орно (ангилал байхгүй бол зөвхөн avg-д тооцогдоно).
// «Анхааруулгын хасалт» (m:penalty, count:true) зүйл биш: тооцсон нийт хувиас хасах хувийг хасна (0-ээс доош биш), «Ч» бол
// хасахгүй; тооцох зүйлгүй (pct null) бол юу ч хийхгүй.

// StudentGrade — нэг суралцагчийн тооцсон дүн (journal GET: students[i].grade; marks POST: grades).
type StudentGrade struct {
	Pct    *float64            `json:"pct"`              // нийт хувь 0–100 (тооцох зүйлгүй бол null)
	Val    *float64            `json:"val"`              // pct × out_of / 100 («Нэгдсэн /X»); pct null бол null
	OutOf  float64             `json:"out_of"`           // «Нэгдсэн хувь»
	Letter string              `json:"letter,omitempty"` // хуваарийн үнэлгээ (pct хуваарьт байхгүй)
	GPA    *float64            `json:"gpa,omitempty"`    // голч (mn, af, custom)
	Pass   bool                `json:"pass"`             // pct ≥ cfg.pass
	Cats   map[string]*float64 `json:"cats,omitempty"`   // ангилал бүрийн дундаж хувь (тооцсон зүйлгүй бол null)
	Flags  []string            `json:"flags"`            // "ungraded:N", "missing:N", "penalty:X" (тэгээс их бол л)

	ungraded, missing int
	penalty           float64 // хассан хувь (Flags-д "penalty:X")
}

// Дүнгийн хуваарийн бэлэн загварууд.
var (
	bandsMN = []store.JournalBand{{Min: 96, Label: "A", GPA: 4.0}, {Min: 91, Label: "A−", GPA: 3.7}, {Min: 88, Label: "B+", GPA: 3.3},
		{Min: 84, Label: "B", GPA: 3.0}, {Min: 81, Label: "B−", GPA: 2.7}, {Min: 78, Label: "C+", GPA: 2.3}, {Min: 74, Label: "C", GPA: 2.0},
		{Min: 71, Label: "C−", GPA: 1.7}, {Min: 68, Label: "D+", GPA: 1.3}, {Min: 64, Label: "D", GPA: 1.0}, {Min: 60, Label: "D−", GPA: 0.7},
		{Min: 0, Label: "F", GPA: 0}}
	bandsAF = []store.JournalBand{{Min: 90, Label: "A", GPA: 4}, {Min: 80, Label: "B", GPA: 3}, {Min: 70, Label: "C", GPA: 2},
		{Min: 60, Label: "D", GPA: 1}, {Min: 0, Label: "F", GPA: 0}}
)

// gradeBands — тохиргооны хуваарь ба голч харуулах эсэх (pct бол nil).
func gradeBands(cfg *store.JournalConfig) ([]store.JournalBand, bool) {
	switch cfg.Scale.Preset {
	case store.JournalScaleMN:
		return bandsMN, true
	case store.JournalScaleAF:
		return bandsAF, true
	case store.JournalScalePass:
		return []store.JournalBand{{Min: cfg.Pass, Label: "Тэнцсэн"}, {Min: 0, Label: "Тэнцээгүй"}}, false
	case store.JournalScaleCustom:
		return cfg.Scale.Bands, true
	}
	return nil, false
}

// gradeRound — d орон хүртэл тэгээс холдуулж тоймлоно; өмнө нь хөвөгч таслалын алдааг (1e-9) арилгана:
// 89.5→90, 89.49999999999999→90, 89.4999999→89, 1.005→1.01 (d=2).
func gradeRound(x float64, d int) float64 {
	p := math.Pow10(d)
	y := math.Round(x*p*1e9) / 1e9
	return math.Round(y) / p
}

// gradeFmt — тоог илүү тэггүйгээр (56.3, 70).
func gradeFmt(x float64) string { return strconv.FormatFloat(x, 'f', -1, 64) }

// ulaanbaatar — баганын огнооны (YYYY-MM-DD) хугацаа: тэр өдрийн төгсгөл Улаанбаатарын цагаар.
var ulaanbaatar = time.FixedZone("ULAT", 8*3600)

const (
	itemExam = iota
	itemAsg
	itemLesson
	itemNum
	itemPass
	itemMetric
)

// gradeItem — тооцох нэг зүйл (хичээл эсвэл гар багана).
type gradeItem struct {
	kind int
	lid  string  // хичээлийн ID (хичээл)
	mcol string  // гар дүнгийн col_id: "l:<lid>", "c_<ID>" эсвэл "m:<хэмжүүр>"
	met  string  // платформын хэмжүүрийн ID (itemMetric)
	cat  int     // cfg.Cats-ийн индекс (-1: ангилалгүй — зөвхөн avg-д тооцогдоно)
	max  float64 // гар баганын дээд оноо
	due  *time.Time
}

// gradePlan — тохиргоо ба хичээлүүдээс бэлдсэн тооцоо (суралцагч бүрт давтагдана).
type gradePlan struct {
	cfg   *store.JournalConfig
	items []gradeItem
	bands []store.JournalBand
	gpa   bool
	// metrics — тооцох платформын хэмжүүр бий: дүн хэмжилтийн gen-ээс хамаарна (кэш), суралцагчийн хэмжилт хэрэгтэй.
	metrics bool
	// penalty — «Анхааруулгын хасалт» тооцогдоно: нийт хувиас хасна (дундажд орохгүй).
	penalty bool
}

func newGradePlan(cfg *store.JournalConfig, lessons []JournalLesson) *gradePlan {
	p := &gradePlan{cfg: cfg}
	p.bands, p.gpa = gradeBands(cfg)
	catIdx := make(map[string]int, len(cfg.Cats))
	for i, c := range cfg.Cats {
		catIdx[c.ID] = i
	}
	cat := func(id string) int {
		if i, ok := catIdx[id]; ok {
			return i
		}
		return -1
	}
	for _, l := range lessons {
		id, ok := cfg.LessonCat[l.ID]
		if ok && id == "" { // нийт дүнд тооцохгүй
			continue
		}
		it := gradeItem{lid: l.ID, mcol: "l:" + l.ID, due: l.Due}
		switch l.Kind {
		case "exam":
			it.kind = itemExam
			if !ok {
				id = "exam"
			}
		case "assignment":
			it.kind = itemAsg
			if !ok {
				id = "asg"
			}
		default:
			it.kind = itemLesson
			if !ok {
				id = "lesson"
			}
		}
		it.cat = cat(id)
		p.items = append(p.items, it)
	}
	for i := range cfg.Cols {
		c := &cfg.Cols[i]
		if c.Deleted {
			continue
		}
		it := gradeItem{kind: itemNum, mcol: c.ID, max: c.Max}
		if c.Kind == store.JournalColPass {
			it.kind = itemPass
		}
		id := c.Cat
		if id == "" { // ангилал сонгоогүй гар багана — «Гар дүн»
			id = "manual"
		}
		it.cat = cat(id)
		if d, err := time.ParseInLocation(time.DateOnly, c.Date, ulaanbaatar); err == nil {
			end := d.AddDate(0, 0, 1)
			it.due = &end
		}
		p.items = append(p.items, it)
	}
	for _, m := range cfg.EffectiveMetrics() {
		if score, ok := store.JournalMetricKind(m.ID); !ok || !score || !m.Count {
			continue
		}
		if d := metricByID(m.ID); d != nil && d.Kind == metricPenalty {
			p.penalty, p.metrics = true, true
			continue
		}
		p.items = append(p.items, gradeItem{kind: itemMetric, mcol: "m:" + m.ID, met: m.ID, cat: cat(m.MetricCat())})
		p.metrics = true
	}
	return p
}

// clampPct — зүйлийн хувийг 0–100-д (дээд оноог багасгасан баганын хуучин утга г.м.).
func clampPct(x float64) float64 { return min(100, max(0, x)) }

// item — зүйлийн хувь: counted=false бол тооцохгүй (EX, хоосон+skip, дүгнээгүй).
func (p *gradePlan) item(it *gradeItem, cell *JournalCell, marks map[string]store.JournalMark, mrow *StudentStat, now time.Time, g *StudentGrade) (float64, bool) {
	mk := marks[it.mcol]
	if it.kind == itemMetric { // зөвхөн «Ч» тэмдэг хүчинтэй; утгагүй бол алгасна (хэзээ ч 0, missing биш)
		if mk.Mark == store.JournalMarkExcused {
			return 0, false
		}
		v, ok := metricGrade(mrow, it.met, p.cfg)
		if !ok {
			return 0, false
		}
		return clampPct(v), true
	}
	switch mk.Mark {
	case store.JournalMarkExcused:
		return 0, false
	case store.JournalMarkAbsent:
		return 0, true
	}
	switch it.kind {
	case itemExam:
		if cell != nil && cell.Exam != nil && cell.Exam.Best >= 0 {
			return clampPct(float64(cell.Exam.Best)), true
		}
	case itemAsg:
		if cell != nil && cell.Asg != nil {
			if cell.Asg.Score == nil { // илгээсэн, дүгнээгүй — хоосон (missing биш)
				g.ungraded++
				return 0, false
			}
			mx := cell.Asg.Max
			if mx <= 0 {
				mx = 100
			}
			return clampPct(float64(*cell.Asg.Score) / float64(mx) * 100), true
		}
	case itemLesson:
		if cell != nil && cell.Viewed {
			if cell.Disq {
				return 0, true
			}
			return clampPct(float64(cell.Points)), true
		}
	case itemNum:
		if mk.Val != nil {
			return clampPct(*mk.Val / it.max * 100), true
		}
	case itemPass:
		if mk.Val != nil {
			if *mk.Val > 0 {
				return 100, true
			}
			return 0, true
		}
	}
	overdue := it.due != nil && now.After(*it.due)
	switch p.cfg.Missing {
	case store.JournalMissingZero:
		g.missing++
		return 0, true
	case store.JournalMissingZeroDue:
		if overdue {
			g.missing++
			return 0, true
		}
	default: // skip
		if overdue {
			g.missing++
		}
	}
	return 0, false
}

// student — нэг суралцагчийн дүн платформын хэмжүүргүйгээр (хэмжүүр тооцдоггүй тохиргоо, тест).
func (p *gradePlan) student(cells map[string]*JournalCell, marks map[string]store.JournalMark, now time.Time) *StudentGrade {
	return p.studentM(cells, marks, nil, now)
}

// studentM — нэг суралцагчийн дүн. cells — тэр суралцагчийн нүднүүд (nil байж болно), marks — гар дүн, mrow — сургалтын
// бүх хугацааны хэмжилт (measure.go; nil — хэмжилтгүй эсвэл хуучирсан мөр: тооцох хэмжүүрүүд алгасагдана).
func (p *gradePlan) studentM(cells map[string]*JournalCell, marks map[string]store.JournalMark, mrow *StudentStat, now time.Time) *StudentGrade {
	cfg := p.cfg
	g := &StudentGrade{OutOf: cfg.OutOf, Flags: []string{}}
	nc := len(cfg.Cats)
	sum, cnt := make([]float64, nc), make([]int, nc)
	var all float64
	n := 0
	for i := range p.items {
		it := &p.items[i]
		var cell *JournalCell
		if it.lid != "" && cells != nil {
			cell = cells[it.lid]
		}
		v, ok := p.item(it, cell, marks, mrow, now, g)
		if !ok {
			continue
		}
		all += v
		n++
		if it.cat >= 0 {
			sum[it.cat] += v
			cnt[it.cat]++
		}
	}
	if nc > 0 {
		g.Cats = make(map[string]*float64, nc)
	}
	var wsum, wtot float64
	for i, c := range cfg.Cats {
		if cnt[i] == 0 {
			g.Cats[c.ID] = nil
			continue
		}
		mean := sum[i] / float64(cnt[i])
		r := gradeRound(mean, cfg.Round)
		g.Cats[c.ID] = &r
		if c.W > 0 {
			wsum += c.W * mean
			wtot += c.W
		}
	}
	var pct float64
	has := false
	if cfg.Mode == store.JournalModeWeighted {
		if wtot > 0 {
			pct, has = wsum/wtot, true
		}
	} else if n > 0 {
		pct, has = all/float64(n), true
	}
	if has && p.penalty && marks["m:penalty"].Mark != store.JournalMarkExcused {
		if v, ok := metricGrade(mrow, "penalty", cfg); ok && v > 0 {
			pct = max(0, pct-v)
			g.penalty = v
		}
	}
	if has {
		pr := gradeRound(pct, cfg.Round)
		val := gradeRound(pr*cfg.OutOf/100, cfg.Round)
		g.Pct, g.Val = &pr, &val
		g.Pass = pr >= cfg.Pass
		for _, b := range p.bands {
			if pr >= b.Min {
				g.Letter = b.Label
				if p.gpa {
					gpa := b.GPA
					g.GPA = &gpa
				}
				break
			}
		}
	}
	if g.ungraded > 0 {
		g.Flags = append(g.Flags, "ungraded:"+strconv.Itoa(g.ungraded))
	}
	if g.missing > 0 {
		g.Flags = append(g.Flags, "missing:"+strconv.Itoa(g.missing))
	}
	if g.penalty > 0 {
		g.Flags = append(g.Flags, "penalty:"+gradeFmt(g.penalty))
	}
	return g
}

// label — dry_run-ийн харьцуулалтын текст: үсэгтэй хуваарьт үсэг, эс бөгөөс «Нэгдсэн» утга; дүнгүй бол nil.
func (g *StudentGrade) label() *string {
	if g == nil || g.Pct == nil {
		return nil
	}
	s := g.Letter
	if s == "" {
		s = gradeFmt(*g.Val)
	}
	return &s
}

// computeGrades — бүх суралцагчийн дүн (тохиргоо асаалттай үед л дуудна).
func computeGrades(cfg *store.JournalConfig, lessons []JournalLesson, students []JournalStudent, cells map[string]map[string]*JournalCell,
	marks map[string]map[string]store.JournalMark, now time.Time) map[string]*StudentGrade {
	p := newGradePlan(cfg, lessons)
	out := make(map[string]*StudentGrade, len(students))
	for i := range students {
		uid := students[i].UserID
		out[uid] = p.student(cells[uid], marks[uid], now)
	}
	return out
}

// ---- кэш ----

// journalMarks — сургалтын гар дүн (30 секунд кэштэй; энэ хуулбарт бичихэд Delete). gen — ачаалалт бүрт шинэ дугаар.
type journalMarks struct {
	by  map[string]map[string]store.JournalMark
	gen uint64
}

var journalMarksGen atomic.Uint64

// gradeSet — нэг сургалтын бүх суралцагчийн дүн: нэгтгэл (заагч), тохиргооны ver, гар дүнгийн gen таарвал дахин ашиглана.
// mgen — хэмжилтийн gen (measureSet.gen): зөвхөн plan.metrics үед харьцуулна — хэмжүүр тооцдоггүй тохиргоонд хэмжилт
// шинэчлэгдэх нь дүнгийн кэшийг хөндөхгүй.
type gradeSet struct {
	agg    *journalAgg
	cfgVer uint64
	gen    uint64
	mgen   uint64
	plan   *gradePlan
	by     map[string]*StudentGrade
}
