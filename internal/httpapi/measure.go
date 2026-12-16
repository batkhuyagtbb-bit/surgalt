package httpapi

import (
	"context"
	"errors"
	"math"
	"net/http"
	"slices"
	"sync"
	"sync/atomic"
	"time"

	"surgalt/internal/cache"
	"surgalt/internal/store"
)

// ---- Сургалтын хэмжилт (measure set) ба журналын платформын хэмжүүрүүд (m:<id>) ----
//
// Сургалт бүрт НЭГ хэмжилтийн багц: сургалтын бүх хугацаагаар тооцсон суралцагч бүрийн StudentStat (8 хэмжүүр, хамтын
// ажиллагааны задаргаа, зуршил, шударга байдал) — buildAnalyticsOpt(whole) сургалтын эзэмшигчийн хүрээгээр. 5 минут
// кэштэй (singleflight), нэг зэрэг хамгийн ихдээ measureBuilds сургалтыг тооцно. Журналын багана, нийт дүн, эрэмбэ/шүүлт/
// статистик, багшийн «Бүрэн хэмжилт», суралцагчийн өөрийн карт бүгд эндээс уншина.
//
// Кэшийг зөвхөн БАГШИЙН үйлдэл хүчингүй болгоно (courseEdited, журналын устгал/архив, багш харилцан үнэлгээ устгах,
// ?refresh_metrics=1) — суралцагчийн үйлдэл хэзээ ч үгүй (суралцагч дахин тооцоог албадаж чадахгүй).
//
// Дутуу утга хэзээ ч тэг биш: утгагүй хэмжүүр null (нүд «—»), дүнд тооцогдохгүй (grading.go itemMetric).

const (
	measureTTL      = 5 * time.Minute
	measureBuilds   = 2                // нэг зэрэг тооцох сургалтын дээд тоо
	measureWait     = 5 * time.Second  // хүсэлт хэмжилтийг хүлээх дээд хугацаа (хэтэрвэл хэмжүүргүй, partial; тооцоо ард үргэлжилнэ)
	measureBuildMax = 25 * time.Second // нэг тооцооны дээд хугацаа
	measureFailTTL  = 30 * time.Second // бүтэлгүйтсэн тооцоог дахин эхлүүлэхгүй байх хугацаа

	metricScore = "score" // 0–100 оноо, нийт дүнд тооцож болно
	metricInfo  = "info"  // зөвхөн мэдээлэл
	// metricPenalty — хасалтын хэмжүүр (0–100 хувь): тооцвол нийт дүнгээс ХАСНА (дундажд орохгүй, grading.go studentM).
	metricPenalty = "penalty"
	metricPct     = "pct"
	metricDays    = "days"
	metricCount   = "count"
	metricHours   = "hours"

	// worktimeFloorSec — «Ажилласан хугацаа»-ны жишгийн доод хязгаар: анги бүхэлдээ бага суралцсан бол хэдэн минут
	// суралцсан хүн 100% авахгүй.
	worktimeFloorSec = 30 * 60

	msgMetricMark  = "хэмжүүрийн нүдэнд зөвхөн «Ч» (чөлөөлөх) тэмдэг тавина"
	msgMeasureBusy = "хэмжилт тооцоолж байна — хэдэн секундийн дараа дахин оролдоно уу"
)

// metricDef — платформын нэг хэмжүүр (журналын багана, гар дүнгийн түлхүүр нь "m:<id>").
type metricDef struct {
	ID      string `json:"id"`
	Title   string `json:"title"`
	Short   string `json:"short"`
	Kind    string `json:"kind"` // score | info | penalty
	Unit    string `json:"unit"` // pct | days | count | hours
	Hint    string `json:"hint"`
	Default bool   `json:"default"` // анхдагчаар харагдах
	dim     int    // Dims-ийн индекс (−1 = хэмжүүр биш)
}

// metricDefs — хэмжүүрийн каталог (харуулах дарааллаар; ID, оноон эсэх нь store.JournalMetricKind-тэй таарна).
var metricDefs = []metricDef{
	{"learn", "Суралцахуйн оноо", "СО", metricScore, metricPct, "8 хэмжүүрээс өгөгдөлтэй хэмжүүрүүдийн дундаж", true, -1},
	{"collab", "Хамтын ажиллагаа", "ХА", metricScore, metricPct, "оролцоо, хувь нэмэр, харилцаа, найзуудын үнэлгээ, үнэлэгчийн хариуцлага — 5 талын нэгдсэн оноо", true, 7},
	{"activity", "Идэвх", "Ид", metricScore, metricPct, "идэвхтэй хувь (60%) + суралцсан өдөр (40%)", false, 0},
	{"attention", "Анхаарал", "Анх", metricScore, metricPct, "хичээлийн үеийн төвлөрөл (60%) + видео үзэлт (40%)", false, 1},
	{"understanding", "Ойлголт", "Ойл", metricScore, metricPct, "зөв хариулт (60%) + анхны оролдлогоор зөв (40%) − таамаг", false, 2},
	{"application", "Хэрэглээ", "Хэр", metricScore, metricPct, "даалгаврын үнэлгээ (70%) + нээсэн даалгавраа гүйцэтгэсэн (30%)", false, 3},
	{"outcome", "Үр дүн", "ҮД", metricScore, metricPct, "шалгалт бүрийн шилдэг онооны дундаж (60%) + хичээл дуусгалт (40%)", false, 4},
	{"self_regulation", "Өөрийн зохицуулалт", "ӨЗ", metricScore, metricPct, "давталт (50%) + тогтмол байдал (30%) + даалгавраа хугацаандаа илгээсэн (20%)", false, 5},
	{"reflection", "Эргэцүүлэл", "Эрг", metricScore, metricPct, "эргэцүүлэл бичсэн хичээлийн хувь × үгийн тоо", false, 6},
	{"completion", "Бүрэн судалсан", "Бүр", metricScore, metricPct, "нээлттэй хичээлүүдээс бүрэн судалж дуусгасан хувь", false, -1},
	{"worktime", "Ажилласан хугацаа", "Хуг", metricScore, metricPct, "идэвхтэй суралцсан хугацаа — ангийн хамгийн их суралцсан 25%-ийн түвшинд (P75) хүрвэл 100", false, -1},
	{"hours", "Нийт цаг", "Цаг", metricInfo, metricHours, "идэвхтэй суралцсан нийт цаг", false, -1},
	{"finish_days", "Дуусгасан хугацаа", "Дуус", metricInfo, metricDays, "эхний хичээлээ нээснээс бүх хичээлээ бүрэн дуусгах хүртэлх хоног", false, -1},
	{"penalty", "Анхааруулгын хасалт", "Хас", metricPenalty, metricPct, "анхааруулга (хамгаалалтын зөрчил) бүрт хасах хувь — тооцвол нийт дүнгээс хасна", false, -1},
	{"regularity", "Тогтмол байдал", "Тог", metricInfo, metricPct, "долоо хоногт 3 ба түүнээс олон өдөр суралцвал 100", false, -1},
	{"streak", "Дараалсан өдөр", "Дар", metricInfo, metricDays, "өнөөдөр эсвэл өчигдрөөс тоолсон дараалсан суралцсан өдөр", false, -1},
	{"days", "Суралцсан өдөр", "Өдөр", metricInfo, metricDays, "идэвхтэй суралцсан өдрийн тоо", false, -1},
	{"integrity", "Шударга байдал", "Шуд", metricInfo, metricPct, "хуулах оролдлогогүй хичээлийн хувь (үнэлэгдсэн хичээлүүдээс)", false, -1},
	{"violations", "Зөрчил", "Зөр", metricInfo, metricCount, "хамгаалалтын зөрчлийн тоо (таб солих, хуулах г.м.)", false, -1},
}

// metricByID — каталогийн мөр (танигдаагүй бол nil).
func metricByID(id string) *metricDef {
	for i := range metricDefs {
		if metricDefs[i].ID == id {
			return &metricDefs[i]
		}
	}
	return nil
}

// penaltyHint — «Анхааруулгын хасалт»-ын тохиргоотой тайлбар.
func penaltyHint(cfg *store.JournalConfig) string {
	per, mx := cfg.PenaltyRule()
	return "анхааруулга (хамгаалалтын зөрчил: таб солих, хуулах г.м.) бүрт −" + gradeFmt(per) + "%, нийтдээ −" + gradeFmt(mx) +
		"%-иас ихгүй — тооцвол нийт дүнгээс хасна"
}

// metricValue — хэмжүүрийн харуулах утга (ok=false: хоосон «—»). Оноон хэмжүүрт −1 (өгөгдөлгүй) хоосон; зуршлын
// тоонууд суралцах сессгүй суралцагчид хоосон; шударга байдал үнэлэгдсэн хичээлгүй бол хоосон. cfg — журналын тохиргоо
// (хасалтын дүрэм; nil = анхдагч). «Анхааруулгын хасалт» нь хасах хувь (эерэг тоо: 6 = −6%).
func metricValue(st *StudentStat, id string, cfg *store.JournalConfig) (float64, bool) {
	d := metricByID(id)
	if st == nil || d == nil {
		return 0, false
	}
	if d.dim >= 0 {
		if d.dim < len(st.Dims) && st.Dims[d.dim] >= 0 {
			return float64(st.Dims[d.dim]), true
		}
		return 0, false
	}
	switch id {
	case "learn":
		return float64(st.LearnIndex), st.LearnIndex >= 0
	case "regularity":
		return float64(st.Regularity), st.Sessions > 0
	case "streak":
		return float64(st.StreakDays), st.Sessions > 0
	case "days":
		return float64(st.ActiveDays), st.Sessions > 0
	case "integrity":
		if st.Rank.Lessons > 0 {
			return math.Round(float64(st.Rank.Honest) * 100 / float64(st.Rank.Lessons)), true
		}
	case "violations":
		return float64(st.Violations), st.Sessions > 0
	case "completion":
		if st.LessonsTotal > 0 {
			return math.Round(float64(min(st.LessonsDone, st.LessonsTotal)) * 100 / float64(st.LessonsTotal)), true
		}
	case "worktime":
		return float64(st.WorkPct), st.WorkPct >= 0
	case "hours":
		return math.Round(float64(st.ActiveSec)/360) / 10, st.Sessions > 0
	case "finish_days":
		return float64(st.FinishDays), st.FinishDays > 0
	case "penalty":
		per, mx := cfg.PenaltyRule()
		return gradeRound(math.Min(mx, per*float64(st.Violations)), 2), st.Sessions > 0
	}
	return 0, false
}

// setWorktime — «Ажилласан хугацаа»: суралцсан суралцагчдын идэвхтэй хугацааны P75 (доод хязгаар worktimeFloorSec)-тай
// харьцуулсан хувь (100-аар таслана). Суралцах сессгүй суралцагчид −1 (хоосон).
func setWorktime(students []*StudentStat) {
	var secs []int
	for _, x := range students {
		if x.Sessions > 0 {
			secs = append(secs, x.ActiveSec)
		}
	}
	if len(secs) == 0 {
		return
	}
	slices.Sort(secs)
	bench := max(secs[int(math.Ceil(float64(len(secs))*0.75))-1], worktimeFloorSec)
	for _, x := range students {
		if x.Sessions > 0 {
			x.WorkPct = int(math.Round(math.Min(100, float64(x.ActiveSec)*100/float64(bench))))
		}
	}
}

// metricGrade — нийт дүнд тооцох утга: зөвхөн оноон хэмжүүр; утгагүй, эсвэл хамтын ажиллагаа урьдчилсан (7 хоногоос
// бага) бол ok=false (алгасна — хэзээ ч 0 биш).
func metricGrade(st *StudentStat, id string, cfg *store.JournalConfig) (float64, bool) {
	d := metricByID(id)
	if st == nil || d == nil || (d.Kind != metricScore && d.Kind != metricPenalty) {
		return 0, false
	}
	if id == "collab" && !st.collabRes.graded() {
		return 0, false
	}
	return metricValue(st, id, cfg)
}

// countable — хэмжүүрийг нийт дүнд тооцож болох эсэх (оноон эсвэл хасалтын).
func (d metricDef) countable() bool { return d.Kind == metricScore || d.Kind == metricPenalty }

// ---- хэмжилтийн багц ----

// classMeasure — ангийн нэгтгэл (багшийн «Бүрэн хэмжилт»-ийн харьцуулалтад).
type classMeasure struct {
	Students    int            `json:"students"`
	Applicable  bool           `json:"collab_applicable"` // сургалтад хэмжих хамтын үйл ажиллагаа бий
	Dims        []int          `json:"dims"`              // 8 хэмжүүрийн ангийн дундаж (−1 = өгөгдөлгүй)
	LearnAvg    int            `json:"learn_avg"`
	CollabAvg   int            `json:"collab_avg"`
	CollabParts []int          `json:"collab_parts_avg"`
	CollabDist  map[string]int `json:"collab_dist"`
	basis       bool           // үнэлгээнээс бусад хамтын суваг бий (CollabResult.basis; суралцагчийн картад)
}

// measureSet — нэг сургалтын хэмжилт (кэшэд хуваалцана: ЗӨВХӨН УНШИНА). gen — тооцоо бүрт шинэ дугаар (дүнгийн кэшид).
type measureSet struct {
	gen     uint64
	built   time.Time
	partial bool
	by      map[string]*StudentStat
	class   classMeasure
}

func (ms *measureSet) genOf() uint64 {
	if ms == nil {
		return 0
	}
	return ms.gen
}

// stat — суралцагчийн хэмжилт (багц эсвэл суралцагч байхгүй бол nil).
func (ms *measureSet) stat(uid string) *StudentStat {
	if ms == nil {
		return nil
	}
	return ms.by[uid]
}

// measureState — серверийн хэмжилтийн кэш ба зэрэг тооцооны хязгаар.
type measureState struct {
	cache *cache.Cache[*measureSet]
	sem   chan struct{}
	gen   atomic.Uint64
}

// measureStates — *Server → *measureState. Server бүтцэд талбар нэмэхгүйгээр (server.go-г хөндөхгүй) энд хадгална;
// анх хэрэглэхэд үүсч, цэвэрлэгч нь процессын турш ажиллана.
var measureStates sync.Map

func (s *Server) measures() *measureState {
	if v, ok := measureStates.Load(s); ok {
		return v.(*measureState)
	}
	// Бүтэлгүйтсэн тооцоо (25 сек хэтэрсэн, сангийн алдаа) measureFailTTL хугацаанд кэшлэгдэнэ: том сургалтын хүнд
	// тооцоог суралцагчдын хуудас үзэлт бүр дахин дахин эхлүүлэхгүй. Багшийн refresh_metrics=1 / courseEdited шууд арилгана.
	st := &measureState{cache: cache.New[*measureSet](measureTTL, measureFailTTL, func(err error) bool { return err != nil }),
		sem: make(chan struct{}, measureBuilds)}
	v, loaded := measureStates.LoadOrStore(s, st)
	if !loaded {
		go st.cache.Janitor(context.Background(), time.Minute)
	}
	return v.(*measureState)
}

// measuresForget — сургалтын хэмжилтийг хүчингүй болгоно (зөвхөн багшийн үйлдлээс дуудна).
func (s *Server) measuresForget(courseID string) {
	if v, ok := measureStates.Load(s); ok {
		v.(*measureState).cache.Delete(courseID)
	}
}

// measuresFor — сургалтын хэмжилт (5 минут кэш). Хүсэлт хамгийн ихдээ measureWait хүлээнэ: тооцоо удвал алдаа буцааж
// (дуудагч хэмжүүргүйгээр үргэлжлүүлнэ), тооцоо ард дуусаад дараагийн хүсэлтэд кэшээс бэлэн байна.
func (s *Server) measuresFor(ctx context.Context, course *store.Course) (*measureSet, error) {
	st := s.measures()
	tid, cid := course.TeacherID, course.ID
	wctx, cancel := context.WithTimeout(ctx, measureWait)
	defer cancel()
	return st.cache.GetOrLoad(wctx, cid, func(lctx context.Context) (*measureSet, error) {
		// Кэшийн ачааллын 5 секундийн хязгаараас үл хамааран (том сургалт): өөрийн хугацаатай, хүсэлт цуцлагдсан ч дуусна.
		bctx, cancel := context.WithTimeout(context.WithoutCancel(lctx), measureBuildMax)
		defer cancel()
		select {
		case st.sem <- struct{}{}:
			defer func() { <-st.sem }()
		case <-bctx.Done():
			return nil, bctx.Err()
		}
		built := time.Now()
		d, _, _, partial, err := s.buildAnalyticsOpt(bctx, analyticsOpt{teacherID: tid, courseID: cid, whole: true})
		if err != nil {
			return nil, err
		}
		setWorktime(d.Students)
		ms := &measureSet{gen: st.gen.Add(1), built: built, partial: partial, by: make(map[string]*StudentStat, len(d.Students))}
		learnSum, learnN := 0, 0
		for _, x := range d.Students {
			ms.by[x.UserID] = x
			ms.class.Applicable = ms.class.Applicable || (x.collabRes != nil && x.collabRes.Applicable)
			ms.class.basis = ms.class.basis || (x.collabRes != nil && x.collabRes.basis)
			if x.LearnIndex >= 0 {
				learnSum += x.LearnIndex
				learnN++
			}
		}
		ms.class.Students, ms.class.Dims, ms.class.LearnAvg = len(d.Students), avgDims(d.Students), -1
		if learnN > 0 {
			ms.class.LearnAvg = int(math.Round(float64(learnSum) / float64(learnN)))
		}
		ms.class.CollabAvg, ms.class.CollabParts, ms.class.CollabDist = collabAvg(d.Students)
		return ms, nil
	})
}

// journalNeedsMeasures — журналын хүсэлтэд хэмжилт хэрэгтэй эсэх: аль нэг хэмжүүр харагдаж эсвэл тооцогдож байгаа, эсвэл
// эрэмбэ/шүүлтийн түлхүүр "m:"-ээр эхэлсэн.
func journalNeedsMeasures(cfg *store.JournalConfig, sort journalSort, conds []journalCond) bool {
	for _, m := range cfg.EffectiveMetrics() {
		if m.Show || m.Count {
			return true
		}
	}
	isM := func(k string) bool { return len(k) > 2 && k[:2] == "m:" }
	return isM(sort.key) || slices.ContainsFunc(conds, func(c journalCond) bool { return isM(c.key) })
}

// journalMetricsView — журналын хариуны "metrics": каталог (тохиргоотой нь), хуудасны суралцагчдын утгууд (defs-ийн
// дарааллаар; утгагүй нь null), хамтын ажиллагааны задаргаа [Оролцоо, Хувь нэмэр, Харилцаа, Найзуудын үнэлгээ, Үнэлэгчийн
// хариуцлага, найдвартай байдал, үнэлэгчийн тоо, урьдчилсан (0|1)], анхааруулгууд. Хэмжилтгүй (ачаалаагүй, тооцогдоогүй)
// бол vals хоосон, loaded:false. Өгөгдөл нь устсан (хуучирсан) мөр, хэмжилтэд байхгүй суралцагч vals-д орохгүй.
func journalMetricsView(g *journalGrading, jr *journalAgg, metas map[string]store.CourseStudentMeta, students []JournalStudent, wanted bool) map[string]any {
	conf := map[string]store.JournalMetric{}
	for _, m := range g.metrics {
		conf[m.ID] = m
	}
	ms := g.ms
	defs := make([]map[string]any, len(metricDefs))
	for i, d := range metricDefs {
		m := conf[d.ID]
		cat := store.JournalMetricDefaultCat(d.ID)
		if m.Cat != "" {
			cat = m.Cat
		}
		hint := d.Hint
		if d.ID == "penalty" {
			hint = penaltyHint(g.cfg)
		}
		defs[i] = map[string]any{"id": d.ID, "title": d.Title, "short": d.Short, "kind": d.Kind, "unit": d.Unit, "hint": hint,
			"show": m.Show, "count": m.Count && d.countable(), "cat": cat, "applicable": d.ID != "collab" || ms == nil || ms.class.Applicable}
	}
	vals, collab := map[string][]any{}, map[string][]int{}
	out := map[string]any{"defs": defs, "vals": vals, "collab": collab, "loaded": ms != nil, "wanted": wanted, "partial": false, "built_at": nil,
		"warnings": []metricWarning{}}
	if g.cfg != nil && g.cfg.On {
		out["warnings"] = metricWarnings(g.cfg, jr.lessons, ms)
	}
	if ms == nil {
		out["partial"] = wanted // хэрэгтэй байсан ч тооцогдоогүй
		return out
	}
	out["partial"], out["built_at"] = ms.partial, ms.built.UTC()
	if !ms.class.Applicable {
		out["collab_note"] = msgCollabNothing
	}
	for i := range students {
		uid := students[i].UserID
		st := ms.by[uid]
		if m := metas[uid]; st == nil || (m.ResetAt != nil && m.ResetAt.After(jr.built)) {
			continue
		}
		row := make([]any, len(metricDefs))
		for k := range metricDefs {
			if v, ok := metricValue(st, metricDefs[k].ID, g.cfg); ok {
				row[k] = v
			}
		}
		vals[uid] = row
		if r := st.collabRes; r != nil {
			prov := 0
			if r.Provisional {
				prov = 1
			}
			collab[uid] = append(r.partScores(), r.Confidence, r.Raters, prov)
		}
	}
	return out
}

// ---- давхар тооцооны анхааруулга ----

// metricWarning — платформын хэмжүүрийг дүнд тооцохтой холбоотой анхааруулга (хадгалахыг хориглохгүй).
// level: dup — бүтэн давхар тооцоо, partial — хэсэгчилсэн давхцал, info — мэдээлэл.
type metricWarning struct {
	Code  string   `json:"code"`
	Level string   `json:"level"`
	IDs   []string `json:"ids"`
	Text  string   `json:"text"`
}

const (
	warnLearnShare  = 0.15 // «Суралцахуйн оноо»-ны ангиллын жингийн хувь үүнээс их бол анхааруулна
	warnMetricShare = 0.30 // бүх хэмжүүрийн нийт жингийн хувь үүнээс их бол анхааруулна
)

var metricWarnTexts = map[string]string{
	"learn_with_dims":       "«Суралцахуйн оноо» нь 8 хэмжүүрийн дундаж тул тусдаа хэмжүүртэй хамт тооцвол давхар тооцогдоно. Нэгдсэн оноо ЭСВЭЛ тусдаа хэмжүүрийг тооцно — хоёуланг нь биш.",
	"outcome_with_exams":    "«Үр дүн» хэмжүүрийн 60% нь шалгалтын оноо — шалгалтын багана дүнд аль хэдийн тооцогдож байгаа тул давхар тооцогдоно.",
	"application_with_asg":  "«Хэрэглээ» хэмжүүрийн 70% нь даалгаврын оноо — даалгаврын багана дүнд аль хэдийн тооцогдож байгаа тул давхар тооцогдоно.",
	"process_with_lessons":  "«Идэвх», «Анхаарал», «Ойлголт», «Эргэцүүлэл» нь хичээлийн идэвхийн оноотой ижил нотолгоонд суурилдаг — хичээлийн багануудтай хамт тооцвол хэсэгчлэн давхардана.",
	"learn_with_items":      "«Суралцахуйн оноо» нийт дүнгийн 15%-иас их жинтэй байна — шалгалт, даалгавар, хичээлийн оноотой хэсэгчлэн давхардах тул жинг нь багасгана уу.",
	"collab_not_applicable": "Энэ сургалтад хамтын ажиллагааг хэмжих үйл ажиллагаа алга — «Хамтын ажиллагаа» одоогоор дүнд тооцогдохгүй.",
	"metric_cat_missing":    "Хэмжүүрийн ангилал алга эсвэл жин нь 0 байна — жинтэй аргад энэ хэмжүүр дүнд тооцогдохгүй.",
	"metric_weight_high":    "Платформын хэмжүүрүүд нийт дүнгийн 30%-иас их жинтэй байна.",
}

// metricWarnings — тохиргооны (асаалттай эсэхээс үл хамааран) хэмжүүрийн анхааруулгууд. «Тооцогдож буй» гэдэг нь:
// avg аргад count:true хэмжүүр / нийт дүнгээс хасаагүй хичээл; weighted аргад түүн дээр ангилал нь байгаа, жин нь > 0.
//
//	learn_with_dims       dup      «Суралцахуйн оноо» аль нэг хэмжүүртэй (хамтын ажиллагаа орно) хамт тооцогдож байна
//	outcome_with_exams    dup      «Үр дүн» ба шалгалтын хичээл хамт
//	application_with_asg  dup      «Хэрэглээ» ба даалгаврын хичээл хамт
//	process_with_lessons  partial  Идэвх/Анхаарал/Ойлголт/Эргэцүүлэл ба энгийн хичээл хамт
//	learn_with_items      partial  «Суралцахуйн оноо»-ны ангиллын жингийн хувь (avg-д: нэг зүйлийн хувь) > 15%
//	collab_not_applicable info     «Хамтын ажиллагаа» тооцогдож байгаа ч сургалтад хэмжих зүйл алга (ms мэдэгдэж байвал)
//	metric_cat_missing    info     weighted аргад хэмжүүрийн ангилал алга эсвэл жин нь 0
//	metric_weight_high    info     бүх хэмжүүрийн нийт жингийн хувь > 30%
func metricWarnings(cfg *store.JournalConfig, lessons []JournalLesson, ms *measureSet) []metricWarning {
	out := []metricWarning{}
	if cfg == nil {
		return out
	}
	plan := newGradePlan(cfg, lessons)
	if !plan.metrics {
		return out
	}
	weighted := cfg.Mode == store.JournalModeWeighted
	nc := len(cfg.Cats)
	items, mets := make([]int, nc), make([]int, nc)
	total, totalM := 0, 0
	counted := map[string]bool{}
	kinds := map[int]bool{}
	learnCat := -1
	var catMissing []string
	for i := range plan.items {
		it := &plan.items[i]
		on := !weighted || (it.cat >= 0 && cfg.Cats[it.cat].W > 0)
		if it.kind == itemMetric {
			if !on {
				catMissing = append(catMissing, it.met)
				continue
			}
			counted[it.met] = true
			totalM++
			if it.met == "learn" {
				learnCat = it.cat
			}
		} else if !on {
			continue
		} else {
			kinds[it.kind] = true
		}
		total++
		if it.cat >= 0 {
			items[it.cat]++
			if it.kind == itemMetric {
				mets[it.cat]++
			}
		}
	}
	add := func(code, level string, ids ...string) {
		out = append(out, metricWarning{Code: code, Level: level, IDs: ids, Text: metricWarnTexts[code]})
	}
	pick := func(ids ...string) []string { // тооцогдож буй нь каталогийн дарааллаар
		var got []string
		for _, id := range ids {
			if counted[id] {
				got = append(got, id)
			}
		}
		return got
	}
	if counted["learn"] {
		if dims := pick("collab", "activity", "attention", "understanding", "application", "outcome", "self_regulation", "reflection"); len(dims) > 0 {
			add("learn_with_dims", "dup", append([]string{"learn"}, dims...)...)
		}
	}
	if counted["outcome"] && kinds[itemExam] {
		add("outcome_with_exams", "dup", "outcome")
	}
	if counted["application"] && kinds[itemAsg] {
		add("application_with_asg", "dup", "application")
	}
	if proc := pick("activity", "attention", "understanding", "reflection"); len(proc) > 0 && kinds[itemLesson] {
		add("process_with_lessons", "partial", proc...)
	}
	// Жингийн хувь: weighted — зүйлтэй ангиллуудын жингээр; avg — зүйлийн тоогоор.
	learnShare, metricShare := 0.0, 0.0
	if weighted {
		wtot := 0.0
		for i, c := range cfg.Cats {
			if c.W > 0 && items[i] > 0 {
				wtot += c.W
			}
		}
		if wtot > 0 {
			for i, c := range cfg.Cats {
				if c.W > 0 && items[i] > 0 {
					metricShare += c.W / wtot * float64(mets[i]) / float64(items[i])
				}
			}
			if learnCat >= 0 {
				learnShare = cfg.Cats[learnCat].W / wtot
			}
		}
	} else if total > 0 {
		metricShare = float64(totalM) / float64(total)
		learnShare = 1 / float64(total)
	}
	if counted["learn"] && learnShare > warnLearnShare+1e-9 {
		add("learn_with_items", "partial", "learn")
	}
	if counted["collab"] && ms != nil && !ms.class.Applicable {
		add("collab_not_applicable", "info", "collab")
	}
	if len(catMissing) > 0 {
		add("metric_cat_missing", "info", catMissing...)
	}
	if metricShare > warnMetricShare+1e-9 {
		ids := pick(store.JournalMetricIDs()...)
		add("metric_weight_high", "info", ids...)
	}
	return out
}

// ---- багшийн «Бүрэн хэмжилт», суралцагчийн өөрийн карт ----

// countedRaters — номын (book) тоологдох давтагдашгүй үнэлэгчийн тоо.
func (b *peerBook) countedRaters() int {
	seen := map[string]bool{}
	for _, ps := range b.pairs {
		for _, pp := range ps {
			if pp.counted && pp.n > 0 {
				seen[pp.rater] = true
			}
		}
	}
	return len(seen)
}

// measureLabels — задаргааны ID-уудын монгол нэрс (вэб, мобайл ижил үгээр харуулна).
func measureLabels() map[string]any {
	return map[string]any{
		"levels": collabLevelLabels, "flags": collabFlagLabels, "parts": collabPartTitles,
		"items": map[string]string{"sessions": "Ангийн самбарын хичээлд оролцсон", "engaged": "Самбар дээр идэвхтэй байсан хугацаа (сек)",
			"days": "Хамтран ажилласан өдөр", "ops": "Самбарын засвар", "feedback": "Найзын даалгаварт өгсөн үнэлгээ, сэтгэгдэл",
			"talk": "Бичсэн, ярьсан нь", "replies": "Найздаа хариулсан", "uptake": "Хариу өгсөн найзууд", "coverage": "Үнэлсэн найзууд",
			"spread": "Өгсөн үнэлгээний ялгаа"},
		"confidence": []map[string]any{{"min": 70, "label": collabConfLabel(70)}, {"min": 40, "label": collabConfLabel(40)}, {"min": 0, "label": collabConfLabel(0)}},
		"dims":       dimNames,
	}
}

// collabModelInfo — «Яаж бодогдсон бэ?»: жин, босго, томьёоны товч тайлбар.
func collabModelInfo() map[string]any {
	return map[string]any{
		"weights":      map[string]int{collabPartID: collabWPart, collabContribID: collabWContrib, collabInteractID: collabWInteract, collabPeerID: collabWPeer, collabRaterID: collabWRater},
		"min_coverage": collabMinCoverage, "min_span_days": collabMinSpanDays,
		"levels": []map[string]any{{"id": collabLead, "min": 85}, {"id": collabActive, "min": 70}, {"id": collabGrowing, "min": 40}, {"id": collabAttention, "min": 0}},
		"text": "Хамтын ажиллагааны дүн = хамаарах хэсгүүдийн жигнэсэн дундаж: Оролцоо 20, Хувь нэмэр 20, Харилцаа ба харилцан дэмжлэг 20, " +
			"Найзуудын үнэлгээ 30 (үнэлэгч 3-аас цөөн бол жин нь буурна), Үнэлэгчийн хариуцлага 10. Анги ашиглаагүй сувгийн үзүүлэлт " +
			"хасагдаж, жин дахин хуваарилагдана; хамаарах жин 40-өөс бага бол «Өгөгдөл хангалтгүй». Найзуудын үнэлгээнд үнэлэгчийн " +
			"зөөлөн/хатуу хандлагыг засаж, бүгдэд ижил оноо өгдөг үнэлэгч ба харилцан өндөр үнэлгээний жинг хагаслана. 7 хоногоос " +
			"бага хугацааны дүн урьдчилсан бөгөөд нийт дүнд тооцогдохгүй.",
	}
}

// measureErr — хэмжилт тооцогдоогүй үеийн хариу: хүсэлт цуцлагдсан бол ердийн алдаа, эс бөгөөс 503 (дахин оролдоно).
func (s *Server) measureErr(w http.ResponseWriter, r *http.Request, course *store.Course, err error) {
	if r.Context().Err() != nil || errors.Is(err, store.ErrNotFound) {
		s.storeErr(w, r, err)
		return
	}
	s.log.Warn("хэмжилт тооцож чадсангүй", "err", err, "course", course.ID)
	w.Header().Set("Retry-After", "5")
	writeErr(w, http.StatusServiceUnavailable, msgMeasureBusy)
}

// handleJournalMeasure: GET /api/me/courses/{id}/journal/students/{uid}/measure — багшид нэг суралцагчийн бүрэн хэмжилт
// (сургалтын бүх хугацаагаар): 14 хэмжүүрийн утга, 8 хэмжүүр, хамтын ажиллагааны бүтэн задаргаа (үзүүлэлт, тэмдэглэгээ,
// түүхий ба засварласан үнэлгээ), ангийн дундаж ба түвшний тархалт, нэрс, томьёоны тайлбар. Эрх: журналтай ижил.
func (s *Server) handleJournalMeasure(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	course, ok := s.teachCourse(w, r, c.UID)
	if !ok {
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	ctx, uid := r.Context(), r.PathValue("uid")
	if teaches(course, uid) {
		writeErr(w, http.StatusBadRequest, "сургалтын багшийг журналд засах боломжгүй")
		return
	}
	ms, err := s.measuresFor(ctx, course)
	if err != nil {
		s.measureErr(w, r, course, err)
		return
	}
	st := ms.stat(uid)
	if st == nil { // хэмжилтэд байхгүй: журналын суралцагч мөн эсэх
		member, err := s.journalMember(ctx, uid, course.ID)
		if s.storeErr(w, r, err) {
			return
		}
		if !member {
			writeErr(w, http.StatusNotFound, "энэ суралцагч таны сургалтад байхгүй байна")
			return
		}
	}
	name := ""
	if u, err := s.store.UserByID(ctx, uid); err == nil {
		name = u.DisplayName
	}
	if metas, err := s.store.CourseStudentMetas(ctx, course.ID); err == nil && metas[uid].Alias != "" {
		name = metas[uid].Alias
	}
	var measure any
	vals := map[string]any{}
	graded := false
	if st != nil {
		cp := *st // кэшлэгдсэн мөрийг өөрчлөхгүй
		cp.Collab = st.collabRes
		if name == "" {
			name = st.Name
		}
		measure, graded = &cp, st.collabRes.graded()
	}
	cfg, _, _ := s.store.JournalConfig(ctx, course.ID) // хасалтын дүрэм (алдаа/тохиргоогүй бол анхдагч)
	defs := slices.Clone(metricDefs)
	for i, d := range defs {
		vals[d.ID] = nil
		if v, ok := metricValue(st, d.ID, cfg); ok {
			vals[d.ID] = v
		}
		if d.ID == "penalty" {
			defs[i].Hint = penaltyHint(cfg)
		}
	}
	if name == "" {
		name = "Суралцагч"
	}
	writeJSON(w, http.StatusOK, map[string]any{"user_id": uid, "name": name, "measure": measure, "metrics": vals, "collab_graded": graded,
		"defs": defs, "class": ms.class, "built_at": ms.built.UTC(), "partial": ms.partial, "labels": measureLabels(), "model": collabModelInfo()})
}

// handleMyMeasure: GET /api/courses/{id}/my-measure — суралцагчийн ӨӨРИЙН хэмжилт: хамтын ажиллагааны карт (studentCollab —
// 5-д бүхэлчилсэн оноо, түвшин, зурвасууд, зөвлөмж) ба өөрийн 8 хэмжүүр. Эрх: бүлэг чат, харилцан үнэлгээтэй ижил
// (нийтлэгдсэн сургалтын гишүүн, журналд архивлаагүй). Бусдын оноо, үнэлэгчийн тоо/нэр, тэмдэглэгээ, шууд (live) үнэлгээ
// хэзээ ч орохгүй; хамтын ажиллагааны хэмжүүр (dims[7]) нь картын бүхэлчилсэн оноо.
func (s *Server) handleMyMeasure(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	ctx := r.Context()
	course, err := s.store.CourseByID(ctx, r.PathValue("id"))
	if s.storeErr(w, r, err) {
		return
	}
	if teaches(course, c.UID) {
		writeErr(w, http.StatusForbidden, "энэ хэсэг зөвхөн суралцагчид — багш журналаас харна")
		return
	}
	_, metas, ok := s.peerAccess(w, r, c.UID, course)
	if !ok {
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	ms, err := s.measuresFor(ctx, course)
	if err != nil {
		s.measureErr(w, r, course, err)
		return
	}
	d, err := s.loadPeers(ctx, course)
	if s.storeErr(w, r, err) {
		return
	}
	class, err := s.peerClass(ctx, course, metas, c.UID)
	if s.storeErr(w, r, err) {
		return
	}
	sb := studentBook(d, class, time.Now(), "") // өнөөдрөөс өмнөх snapshot — өнөөдрийн үнэлгээ юуг ч өөрчлөхгүй
	st := ms.stat(c.UID)
	res := &CollabResult{V: 1, Score: -1, Level: collabNone, PeerRaw: -1, Applicable: ms.class.Applicable, basis: ms.class.basis}
	dims := []int{-1, -1, -1, -1, -1, -1, -1, -1}
	if st != nil {
		copy(dims, st.Dims)
		if st.collabRes != nil {
			res = st.collabRes
		}
	}
	card := studentCollab(res, sb.me(c.UID), sb.countedRaters() >= peerMinRaters)
	dims[7] = -1
	if v, ok := card["score"].(int); ok {
		dims[7] = v
	}
	writeJSON(w, http.StatusOK, map[string]any{"collab": card, "dims": dims, "dim_names": dimNames, "learn_index": learnIndex(dims, card["provisional"] == true),
		"built_at": ms.built.UTC()})
}
