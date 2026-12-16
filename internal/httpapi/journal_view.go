package httpapi

import (
	"bytes"
	"math"
	"slices"
	"sort"
	"strconv"
	"strings"
	"time"

	"golang.org/x/text/collate"
	"golang.org/x/text/language"

	"surgalt/internal/store"
)

// ---- Журналын хуудас: баганаар эрэмбэлэх, шүүх, статистик (сервер талд, 300 мөрийн хязгаараас өмнө) ----
// Түлхүүр (key): name | group | done | avg | rank | final | l:<хичээлийн ID> | c:<гар баганын ID> | m:<платформын хэмжүүр>.
// m: — сургалтын бүх хугацааны хэмжилтийн утга (measure.go): «Ч» тэмдэгтэй, хэмжилтгүй, хуучирсан мөрт хоосон.
// Утга: done — дууссан хичээл, avg — идэвхийн дундаж оноо, rank — эрэмбийн оноо, final — нийт хувь (grade.pct);
// l: — нүдний харуулах тоо (шалгалт — шилдэг %, даалгавар — оноо, хичээл — оноо), c: — гар утга (v). Тэмдэг: Т (AB) = 0,
// Ч (EX) = хоосон. Хоосон утга эрэмбэд үргэлж төгсгөлд.
// sort=<key>:<asc|desc>; f= (давтагдана): fail | ungraded | missing | empty:<key> | lt:<key>:<n> | gte:<key>:<n>.
// Танигдаагүй утгыг үл тооно.

type journalSort struct {
	key  string
	desc bool
}

type journalCond struct {
	op  string // fail | ungraded | missing | empty | lt | gte
	key string
	n   float64
}

// parseJournalSort — "final:desc", "l:abc:asc", "name" (чиглэлгүй бол өсөхөөр).
func parseJournalSort(raw string) journalSort {
	raw = strings.TrimSpace(raw)
	if raw == "" || len(raw) > 200 {
		return journalSort{}
	}
	if i := strings.LastIndex(raw, ":"); i > 0 {
		switch raw[i+1:] {
		case "asc":
			return journalSort{key: raw[:i]}
		case "desc":
			return journalSort{key: raw[:i], desc: true}
		}
	}
	return journalSort{key: raw}
}

// parseJournalConds — f= утгууд (хамгийн ихдээ 20).
func parseJournalConds(vals []string) []journalCond {
	var out []journalCond
	for _, raw := range vals {
		if len(out) >= 20 {
			break
		}
		raw = strings.TrimSpace(raw)
		if len(raw) > 200 {
			continue
		}
		switch {
		case raw == "fail" || raw == "ungraded" || raw == "missing":
			out = append(out, journalCond{op: raw})
		case strings.HasPrefix(raw, "empty:"):
			out = append(out, journalCond{op: "empty", key: raw[len("empty:"):]})
		case strings.HasPrefix(raw, "lt:") || strings.HasPrefix(raw, "gte:"):
			op, rest, _ := strings.Cut(raw, ":")
			i := strings.LastIndex(rest, ":")
			if i <= 0 {
				continue
			}
			n, err := strconv.ParseFloat(strings.Replace(rest[i+1:], ",", ".", 1), 64)
			if err != nil || math.IsNaN(n) || math.IsInf(n, 0) {
				continue
			}
			out = append(out, journalCond{op: op, key: rest[:i], n: n})
		}
	}
	return out
}

// journalGrading — нэг хүсэлтийн дүнгийн нөхцөл: тохиргоо, гар дүн, нийт дүн.
type journalGrading struct {
	cfg    *store.JournalConfig // nil: тохиргоогүй
	grades *gradeSet            // nil: нийт дүн тооцохгүй (тохиргоогүй эсвэл унтраасан)
	marks  map[string]map[string]store.JournalMark
	cols   map[string]bool // хариунд өгөх гар дүнгийн col_id-ууд: устгаагүй гар багана + "l:<харагдах хичээл>"
	now    time.Time
	stats  bool // хязгаараас олон мөртэй үед статистик тооцох
	// cfgVer, gen — тохиргооны ver, гар дүнгийн gen (статистикийн кэшийн түлхүүрт). memo — сургалтын сүүлийн статистик
	// (nil бол кэшгүй); статистик тооцсоны дараа memoSet-ээр хадгална.
	cfgVer, gen uint64
	memo        *journalStatsMemo
	memoSet     func(*journalStatsMemo)
	// Платформын хэмжүүр: ms — сургалтын хэмжилт (nil: ачаалаагүй/тооцогдоогүй — m: түлхүүрүүд хоосон), mgen — түүний gen
	// (статистикийн кэшийн түлхүүрт), metrics — хүчинтэй хэмжүүрийн тохиргоо (харуулах/тооцох).
	ms      *measureSet
	mgen    uint64
	metrics []store.JournalMetric
}

// journalStatsMemo — сургалтын сүүлд тооцсон хөлийн статистик. Нэгтгэл (заагч), тохиргооны ver, гар дүнгийн gen, шүүлтэд
// тэнцсэн мөрүүдийн гарын үсэг (индекс + хуучирсан эсэх) таарвал дахин ашиглана — 300-аас олон мөртэй журналыг GET бүрт
// дахин тоолохгүй.
type journalStatsMemo struct {
	agg         *journalAgg
	cfgVer, gen uint64
	mgen        uint64
	sig         uint64
	n           int
	stats       map[string]*JournalStat
}

// statsSigAdd — мөрийн гарын үсэгт нэг мөр нэмнэ (splitmix64; дараалалд хамааралтай — нэгтгэлийн дарааллаар дуудна).
func statsSigAdd(h uint64, i int, stale bool) uint64 {
	x := uint64(i) << 1
	if stale {
		x |= 1
	}
	h ^= x + 0x9e3779b97f4a7c15 + (h << 6) + (h >> 2)
	h ^= h >> 30
	h *= 0xbf58476d1ce4e5b9
	h ^= h >> 27
	h *= 0x94d049bb133111eb
	return h ^ (h >> 31)
}

// statsOf — шүүсэн мөрүүдийн статистик (кэштэй бол memo-оос).
func (g *journalGrading) statsOf(jr *journalAgg, idx []int, sig uint64, metas map[string]store.CourseStudentMeta) map[string]*JournalStat {
	if m := g.memo; m != nil && m.agg == jr && m.cfgVer == g.cfgVer && m.gen == g.gen && m.mgen == g.mgen && m.sig == sig && m.n == len(idx) {
		return m.stats
	}
	st := jr.stats(idx, metas, g)
	if g.memoSet != nil {
		g.memoSet(&journalStatsMemo{agg: jr, cfgVer: g.cfgVer, gen: g.gen, mgen: g.mgen, sig: sig, n: len(idx), stats: st})
	}
	return st
}

// gradeOf — хуудасны мөрийн дүн (өгөгдөл нь нэгтгэлээс хойш устсан мөрт — нүдгүйгээр дахин тооцно).
func (g *journalGrading) gradeOf(uid string, stale bool) *StudentGrade {
	if g == nil || g.grades == nil {
		return nil
	}
	if stale {
		return g.grades.plan.student(nil, g.marks[uid], g.now)
	}
	return g.grades.by[uid]
}

// journalMarkView — хариуны гар дүн: v (утга, байхгүй бол алга), m ("EX" | "AB", байхгүй бол алга), ver.
type journalMarkView struct {
	V   *float64 `json:"v,omitempty"`
	M   string   `json:"m,omitempty"`
	Ver uint64   `json:"ver"`
}

func (g *journalGrading) markView(uid string) map[string]journalMarkView {
	row := g.marks[uid]
	if len(row) == 0 {
		return nil
	}
	out := map[string]journalMarkView{}
	for col, m := range row {
		if g.cols[col] {
			out[col] = journalMarkView{V: m.Val, M: m.Mark, Ver: m.Ver}
		}
	}
	if len(out) == 0 {
		return nil
	}
	return out
}

// ---- түлхүүр ----

const (
	jkName = iota
	jkGroup
	jkDone
	jkAvg
	jkRank
	jkFinal
	jkLesson
	jkCol
	jkMetric
)

type journalKey struct {
	kind int
	les  *JournalLesson
	col  *store.JournalCol
	met  *metricDef
}

// key — түлхүүрийг задлана (танигдаагүй, устгасан багана, нуусан хичээл бол ok=false).
func (jr *journalAgg) key(s string, g *journalGrading) (journalKey, bool) {
	switch s {
	case "name":
		return journalKey{kind: jkName}, true
	case "group":
		return journalKey{kind: jkGroup}, true
	case "done":
		return journalKey{kind: jkDone}, true
	case "avg":
		return journalKey{kind: jkAvg}, true
	case "rank":
		return journalKey{kind: jkRank}, true
	case "final":
		return journalKey{kind: jkFinal}, true
	}
	if lid, ok := strings.CutPrefix(s, "l:"); ok {
		if i, ok := jr.lessonIndex(lid); ok {
			return journalKey{kind: jkLesson, les: &jr.lessons[i]}, true
		}
		return journalKey{}, false
	}
	if mid, ok := strings.CutPrefix(s, "m:"); ok {
		if d := metricByID(mid); d != nil {
			return journalKey{kind: jkMetric, met: d}, true
		}
		return journalKey{}, false
	}
	if cid, ok := strings.CutPrefix(s, "c:"); ok && g != nil && g.cfg != nil {
		for i := range g.cfg.Cols {
			if c := &g.cfg.Cols[i]; c.ID == cid && !c.Deleted {
				return journalKey{kind: jkCol, col: c}, true
			}
		}
	}
	return journalKey{}, false
}

func (jr *journalAgg) lessonIndex(lid string) (int, bool) {
	if jr.lix != nil {
		i, ok := jr.lix[lid]
		return i, ok
	}
	for i := range jr.lessons {
		if jr.lessons[i].ID == lid {
			return i, true
		}
	}
	return 0, false
}

// num — i-р мөрийн тоон утга (ok=false: хоосон). name, group-д хэрэглэхгүй.
func (jr *journalAgg) num(k journalKey, i int, stale bool, g *journalGrading) (float64, bool) {
	js := &jr.students[i]
	switch k.kind {
	case jkDone:
		if stale {
			return 0, true
		}
		return float64(js.Done), true
	case jkAvg:
		if stale {
			return 0, true
		}
		return float64(js.Avg), true
	case jkRank:
		if stale {
			return float64(jr.blank.Points), true
		}
		return float64(js.Rank.Points), true
	case jkFinal:
		if gr := g.gradeOf(js.UserID, stale); gr != nil && gr.Pct != nil {
			return *gr.Pct, true
		}
		return 0, false
	case jkLesson:
		var mk store.JournalMark
		if g != nil {
			mk = g.marks[js.UserID]["l:"+k.les.ID]
		}
		switch mk.Mark {
		case store.JournalMarkAbsent:
			return 0, true
		case store.JournalMarkExcused:
			return 0, false
		}
		if stale {
			return 0, false
		}
		cl := jr.cells[js.UserID][k.les.ID]
		if cl == nil {
			return 0, false
		}
		switch k.les.Kind {
		case "exam":
			if cl.Exam != nil && cl.Exam.Best >= 0 {
				return float64(cl.Exam.Best), true
			}
		case "assignment":
			if cl.Asg != nil && cl.Asg.Score != nil {
				return float64(*cl.Asg.Score), true
			}
		default:
			if cl.Viewed {
				return float64(cl.Points), true
			}
		}
		return 0, false
	case jkCol:
		if g == nil {
			return 0, false
		}
		mk := g.marks[js.UserID][k.col.ID]
		switch {
		case mk.Mark == store.JournalMarkAbsent:
			return 0, true
		case mk.Mark == store.JournalMarkExcused || mk.Val == nil:
			return 0, false
		}
		return *mk.Val, true
	case jkMetric:
		if g == nil || g.ms == nil || stale || g.marks[js.UserID]["m:"+k.met.ID].Mark == store.JournalMarkExcused {
			return 0, false
		}
		return metricValue(g.ms.stat(js.UserID), k.met.ID, g.cfg)
	}
	return 0, false
}

// pct — утгыг хувь болгоно (статистикийн «тэнцсэн»-д); ok=false: тэнцэх ойлголтгүй түлхүүр (done, rank, final — тусдаа).
func (k journalKey) pct(v float64) (float64, bool) {
	switch k.kind {
	case jkAvg:
		return v, true
	case jkLesson:
		if k.les.Kind == "assignment" {
			mx := float64(k.les.Max)
			if mx <= 0 {
				mx = 100
			}
			return v / mx * 100, true
		}
		return v, true
	case jkCol:
		if k.col.Kind == store.JournalColPass {
			return v * 100, true
		}
		return v / k.col.Max * 100, true
	case jkMetric: // «тэнцсэн» тоо зөвхөн оноон хэмжүүрт
		if k.met.Kind == metricScore {
			return v, true
		}
	}
	return 0, false
}

// hi — статистикийн гистограммын хүрээ [0, hi] (0: яг утгуудаар).
func (jr *journalAgg) hi(k journalKey) float64 {
	switch k.kind {
	case jkDone:
		return float64(max(1, len(jr.lessons)))
	case jkAvg, jkFinal:
		return 100
	case jkLesson:
		if k.les.Kind == "assignment" && k.les.Max > 0 {
			return float64(k.les.Max)
		}
		return 100
	case jkCol:
		return k.col.Max
	case jkMetric: // хувиар хэмжигддэг нь 0–100; тоо (өдөр, зөрчил) нь яг утгуудаар
		if k.met.Unit == metricPct {
			return 100
		}
	}
	return 0
}

// ---- шүүлт ----

type journalCondR struct {
	op string
	k  journalKey
	n  float64
}

// resolveConds — түлхүүрийг задалж, хэрэглэх боломжгүйг (дүнгүй үед fail/missing, танигдаагүй түлхүүр) хасна.
func (jr *journalAgg) resolveConds(conds []journalCond, g *journalGrading) []journalCondR {
	var out []journalCondR
	for _, c := range conds {
		switch c.op {
		case "fail", "missing":
			if g != nil && g.grades != nil {
				out = append(out, journalCondR{op: c.op})
			}
		case "ungraded":
			out = append(out, journalCondR{op: c.op})
		case "empty", "lt", "gte":
			k, ok := jr.key(c.key, g)
			if !ok || (c.op != "empty" && (k.kind == jkName || k.kind == jkGroup)) || k.kind == jkName {
				continue
			}
			out = append(out, journalCondR{op: c.op, k: k, n: c.n})
		}
	}
	return out
}

func (jr *journalAgg) condsMatch(conds []journalCondR, i int, m store.CourseStudentMeta, stale bool, g *journalGrading) bool {
	uid := jr.students[i].UserID
	for _, c := range conds {
		switch c.op {
		case "fail":
			gr := g.gradeOf(uid, stale)
			if gr == nil || gr.Pct == nil || gr.Pass {
				return false
			}
		case "missing":
			if gr := g.gradeOf(uid, stale); gr == nil || gr.missing == 0 {
				return false
			}
		case "ungraded":
			if stale || !jr.hasUngraded(uid) {
				return false
			}
		case "empty":
			if c.k.kind == jkGroup {
				if m.Group != "" {
					return false
				}
				continue
			}
			if _, ok := jr.num(c.k, i, stale, g); ok {
				return false
			}
		case "lt", "gte":
			v, ok := jr.num(c.k, i, stale, g)
			if !ok || (c.op == "lt" && v >= c.n) || (c.op == "gte" && v < c.n) {
				return false
			}
		}
	}
	return true
}

// hasUngraded — илгээсэн боловч дүгнээгүй даалгавартай эсэх.
func (jr *journalAgg) hasUngraded(uid string) bool {
	for _, cl := range jr.cells[uid] {
		if cl.Asg != nil && cl.Asg.Score == nil {
			return true
		}
	}
	return false
}

// ---- эрэмбэ ----

// sortRows — idx-ийг түлхүүрээр (тогтвортой; хоосон нь төгсгөлд) эрэмбэлнэ. Танигдаагүй түлхүүр бол өөрчлөхгүй.
func (jr *journalAgg) sortRows(idx []int, s journalSort, metas map[string]store.CourseStudentMeta, g *journalGrading) {
	k, ok := jr.key(s.key, g)
	if !ok || len(idx) < 2 {
		return
	}
	type row struct {
		i   int
		ok  bool
		v   float64
		key []byte
	}
	rows := make([]row, len(idx))
	var coll *collate.Collator
	var buf collate.Buffer
	collKey := func(text string) []byte {
		if coll == nil {
			coll = collate.New(language.Mongolian)
		}
		b := append([]byte(nil), coll.KeyFromString(&buf, text)...)
		buf.Reset()
		return b
	}
	groupKeys := map[string][]byte{}
	for n, i := range idx {
		js := &jr.students[i]
		m := metas[js.UserID]
		r := row{i: i}
		switch k.kind {
		case jkName:
			r.ok = true
			if m.Alias != "" {
				r.key = collKey(m.Alias)
			} else if i < len(jr.ckey) {
				r.key = jr.ckey[i]
			} else {
				r.key = collKey(js.Name)
			}
		case jkGroup:
			if m.Group != "" {
				gk, seen := groupKeys[m.Group]
				if !seen {
					gk = collKey(m.Group)
					groupKeys[m.Group] = gk
				}
				r.ok, r.key = true, gk
			}
		default:
			stale := m.ResetAt != nil && m.ResetAt.After(jr.built)
			r.v, r.ok = jr.num(k, i, stale, g)
		}
		rows[n] = r
	}
	text := k.kind == jkName || k.kind == jkGroup
	sort.SliceStable(rows, func(a, b int) bool {
		ra, rb := &rows[a], &rows[b]
		if ra.ok != rb.ok {
			return ra.ok // хоосон нь үргэлж төгсгөлд
		}
		if !ra.ok {
			return false
		}
		c := 0
		if text {
			c = bytes.Compare(ra.key, rb.key)
		} else if ra.v < rb.v {
			c = -1
		} else if ra.v > rb.v {
			c = 1
		}
		if s.desc {
			return c > 0
		}
		return c < 0
	})
	for n := range rows {
		idx[n] = rows[n].i
	}
}

// ---- статистик ----

// JournalStat — нэг баганын статистик (шүүсэн бүх мөрөөр): n — утгатай мөр, avg/med/min/max (хоосон бол null),
// pass — утга нь тэнцэх босгоос (cfg.pass, тохиргоогүй бол 60%) дээш мөрийн тоо (done, rank-д алга).
type JournalStat struct {
	N    int      `json:"n"`
	Avg  *float64 `json:"avg"`
	Med  *float64 `json:"med"`
	Min  *float64 `json:"min"`
	Max  *float64 `json:"max"`
	Pass *int     `json:"pass,omitempty"`
}

// statAcc — нэг түлхүүрийн хуримтлал: hi > 0 бол 1001 нүдтэй гистограмм (0.1% нарийвчлал) медианд, эс бөгөөс утгууд.
type statAcc struct {
	k        journalKey
	hi       float64
	n        int
	sum      float64
	lo, top  float64
	pass     int
	withPass bool
	hist     []int32
	vals     []float64
}

func (a *statAcc) add(v float64) {
	if a.n == 0 || v < a.lo {
		a.lo = v
	}
	if a.n == 0 || v > a.top {
		a.top = v
	}
	a.n++
	a.sum += v
	if a.hi > 0 {
		b := int(math.Round(v / a.hi * 1000))
		a.hist[min(1000, max(0, b))]++
	} else {
		a.vals = append(a.vals, v)
	}
}

func (a *statAcc) result() *JournalStat {
	st := &JournalStat{N: a.n}
	if a.withPass {
		p := a.pass
		st.Pass = &p
	}
	if a.n == 0 {
		return st
	}
	r := func(x float64) *float64 { v := gradeRound(x, 2); return &v }
	st.Avg, st.Min, st.Max = r(a.sum/float64(a.n)), r(a.lo), r(a.top)
	target := (a.n + 1) / 2 // доод медиан (1-ээс)
	if a.hi > 0 {
		cum := 0
		for b, c := range a.hist {
			if cum += int(c); cum >= target {
				st.Med = r(min(a.top, max(a.lo, float64(b)*a.hi/1000)))
				break
			}
		}
	} else {
		slices.Sort(a.vals)
		st.Med = r(a.vals[target-1])
	}
	return st
}

// stats — шүүсэн бүх мөрийн статистик: done, avg, rank, final (дүн асаалттай үед), l:<хичээл> бүр, c:<гар багана> бүр.
func (jr *journalAgg) stats(idx []int, metas map[string]store.CourseStudentMeta, g *journalGrading) map[string]*JournalStat {
	pass := 60.0
	if g.cfg != nil {
		pass = g.cfg.Pass
	}
	names := []string{"done", "avg", "rank"}
	if g.grades != nil {
		names = append(names, "final")
	}
	for i := range jr.lessons {
		names = append(names, "l:"+jr.lessons[i].ID)
	}
	if g.cfg != nil {
		for i := range g.cfg.Cols {
			if !g.cfg.Cols[i].Deleted {
				names = append(names, "c:"+g.cfg.Cols[i].ID)
			}
		}
	}
	if g.ms != nil { // харагдаж буй эсвэл тооцож буй хэмжүүр бүр
		for _, m := range g.metrics {
			if m.Show || m.Count {
				names = append(names, "m:"+m.ID)
			}
		}
	}
	accs := make([]*statAcc, 0, len(names))
	keep := names[:0]
	for _, name := range names {
		k, ok := jr.key(name, g)
		if !ok {
			continue
		}
		a := &statAcc{k: k, hi: jr.hi(k)}
		if a.hi > 0 {
			a.hist = make([]int32, 1001)
		}
		_, a.withPass = k.pct(0)
		a.withPass = a.withPass || k.kind == jkFinal
		accs = append(accs, a)
		keep = append(keep, name)
	}
	for _, i := range idx {
		m := metas[jr.students[i].UserID]
		stale := m.ResetAt != nil && m.ResetAt.After(jr.built)
		for _, a := range accs {
			v, ok := jr.num(a.k, i, stale, g)
			if !ok {
				continue
			}
			a.add(v)
			if a.k.kind == jkFinal {
				if gr := g.gradeOf(jr.students[i].UserID, stale); gr != nil && gr.Pass {
					a.pass++
				}
			} else if p, ok := a.k.pct(v); ok && p >= pass {
				a.pass++
			}
		}
	}
	out := make(map[string]*JournalStat, len(accs))
	for n, a := range accs {
		out[keep[n]] = a.result()
	}
	return out
}
