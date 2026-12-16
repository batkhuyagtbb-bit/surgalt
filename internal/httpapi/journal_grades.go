package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"time"

	"surgalt/internal/store"
)

// ---- Ухаалаг журнал: дүнгийн тохиргоо (PUT …/journal/config), гар дүн (POST …/journal/marks) ----
// Эрх: журналын бусад замтай ижил — сургалтын багш (эзэмшигч эсвэл хамтран заагч), requireTeacherAny + teachCourse.
// Суралцагчид эдгээрийг хэзээ ч уншиж, бичиж чадахгүй.

const (
	journalMarksMax  = 2000 // нэг багц дахь засварын дээд тоо
	journalChangeMax = 500  // dry_run-ийн changes жагсаалтын дээд урт (count нь бүгдийг тоолно)

	// Гар дүнгийн багц: багш тус бүрт секундэд 2, дараалан 120 (вэб клиент 1.1 секундэд нэгээс олонгүй илгээнэ — олон таб,
	// гар утас зэрэг ажиллахад зай үлдэнэ).
	journalMarkRate  = 2
	journalMarkBurst = 120
	// Өөрчилсөн нүдний төсөв: багш тус бүрт 24 цагт 30 000 (token-bucket — тасралтгүй нөхөгдөнө). 300 мөр × 10 баганыг
	// өдөрт хэд хэдэн удаа буулгахад хүрэлцэнэ; journal_marks/journal_mark_log-ийг хязгааргүй өсгөхөөс сэргийлнэ.
	journalCellsPerDay = 30000.0
	// Дүнгийн тохиргоо (PUT, dry_run): багш тус бүрт 2 секундэд 1, дараалан 20.
	journalCfgRate  = 0.5
	journalCfgBurst = 20
)

// journalTooMany — 429: Retry-After толгой ба {"error", "retry_after": секунд}.
func journalTooMany(w http.ResponseWriter, msg string, wait time.Duration) {
	sec := max(1, int(math.Ceil(wait.Seconds())))
	w.Header().Set("Retry-After", strconv.Itoa(sec))
	writeJSON(w, http.StatusTooManyRequests, map[string]any{"error": msg, "retry_after": sec})
}

// journalWaitText — хүлээх хугацаа: «5 минутын», «2 цагийн».
func journalWaitText(d time.Duration) string {
	if m := int(math.Ceil(d.Minutes())); m < 60 {
		return strconv.Itoa(max(1, m)) + " минутын"
	}
	return strconv.Itoa(int(math.Ceil(d.Hours()))) + " цагийн"
}

// journalMarksFor — сургалтын гар дүн (30 сек кэш; энэ хуулбарт бичихэд Delete хийнэ).
func (s *Server) journalMarksFor(ctx context.Context, courseID string) (*journalMarks, error) {
	return s.jmarks.GetOrLoad(ctx, courseID, func(ctx context.Context) (*journalMarks, error) {
		m, err := s.store.JournalMarks(ctx, courseID)
		if err != nil {
			return nil, err
		}
		return &journalMarks{by: m, gen: journalMarksGen.Add(1)}, nil
	})
}

// courseGrades — бүх суралцагчийн нийт дүн (тохиргоо асаалттай үед л; эс бөгөөс nil). Нэгтгэл (заагч), тохиргооны ver,
// гар дүнгийн gen (ба платформын хэмжүүр тооцдог бол хэмжилтийн gen) таарвал кэшээс. ms — сургалтын хэмжилт (nil байж
// болно: тооцох хэмжүүрүүд алгасагдана).
func (s *Server) courseGrades(courseID string, jr *journalAgg, cfg *store.JournalConfig, cfgVer uint64, mk *journalMarks, ms *measureSet, now time.Time) *gradeSet {
	if cfg == nil || !cfg.On {
		return nil
	}
	mgen := ms.genOf()
	if gs, ok := s.grades.Peek(courseID); ok && gs.agg == jr && gs.cfgVer == cfgVer && gs.gen == mk.gen && (!gs.plan.metrics || gs.mgen == mgen) {
		return gs
	}
	plan := newGradePlan(cfg, jr.lessons)
	by := make(map[string]*StudentGrade, len(jr.students))
	for i := range jr.students {
		uid := jr.students[i].UserID
		by[uid] = plan.studentM(jr.cells[uid], mk.by[uid], ms.stat(uid), now)
	}
	gs := &gradeSet{agg: jr, cfgVer: cfgVer, gen: mk.gen, mgen: mgen, plan: plan, by: by}
	s.grades.Set(courseID, gs)
	return gs
}

// journalCountsMetric — тохиргоо асаалттай бөгөөд платформын хэмжүүрийг нийт дүнд тооцдог эсэх.
func journalCountsMetric(cfg *store.JournalConfig) bool {
	if cfg == nil || !cfg.On {
		return false
	}
	for _, m := range cfg.EffectiveMetrics() {
		if m.Count {
			return true
		}
	}
	return false
}

// countedMeasures — өгөгдсөн тохиргоонуудын аль нэг нь хэмжүүр тооцдог бол сургалтын хэмжилт (5 минут кэштэй); үгүй бол,
// эсвэл хэмжилт тооцогдоогүй бол nil (тооцох хэмжүүрүүд алгасагдана — хэзээ ч 0 болохгүй).
func (s *Server) countedMeasures(ctx context.Context, course *store.Course, cfgs ...*store.JournalConfig) *measureSet {
	if !slices.ContainsFunc(cfgs, journalCountsMetric) {
		return nil
	}
	ms, err := s.measuresFor(ctx, course)
	if err != nil {
		s.log.Warn("журнал: хэмжилт тооцож чадсангүй", "err", err, "course", course.ID)
		return nil
	}
	return ms
}

// journalGrading — хүсэлтийн дүнгийн нөхцөл: тохиргоо (дуудагч хүсэлт бүрт уншина), гар дүн, хэмжилт, нийт дүн.
func (s *Server) journalGrading(ctx context.Context, courseID string, jr *journalAgg, cfg *store.JournalConfig, ver uint64, ms *measureSet) (*journalGrading, error) {
	mk, err := s.journalMarksFor(ctx, courseID)
	if err != nil {
		return nil, err
	}
	now := time.Now()
	g := &journalGrading{cfg: cfg, marks: mk.by, now: now, cols: map[string]bool{}, cfgVer: ver, gen: mk.gen, ms: ms, mgen: ms.genOf(),
		metrics: cfg.EffectiveMetrics()}
	g.grades = s.courseGrades(courseID, jr, cfg, ver, mk, ms, now)
	if s.jstats != nil {
		g.memo, _ = s.jstats.Peek(courseID)
		g.memoSet = func(m *journalStatsMemo) { s.jstats.Set(courseID, m) }
	}
	for i := range jr.lessons {
		g.cols["l:"+jr.lessons[i].ID] = true
	}
	if cfg != nil {
		for i := range cfg.Cols {
			if !cfg.Cols[i].Deleted {
				g.cols[cfg.Cols[i].ID] = true
			}
		}
	}
	for _, id := range store.JournalMetricIDs() { // хэмжүүрийн нүдний «Ч» тэмдэг
		g.cols["m:"+id] = true
	}
	return g, nil
}

// keepJournalMetrics — "metrics" түлхүүргүй (nil) ирсэн тохиргоо хадгалсан хэмжүүрийн жагсаалтыг хэвээр авч явна: хуучин
// клиент (вэб, мобайл) дүнгийн тохиргоо хадгалахад багшийн сонгосон хэмжүүрүүд алдагдахгүй. Жагсаалтын ангилал шинэ
// тохиргоонд байхгүй болсон бол анхдагч ангилал руу буцаана (хадгалалт алдаа өгөхгүй). Тодорхой [] — анхдагч руу буцаана.
func keepJournalMetrics(cur, next *store.JournalConfig) {
	if next.Metrics != nil || cur == nil || len(cur.Metrics) == 0 {
		return
	}
	cats := make(map[string]bool, len(next.Cats))
	for _, c := range next.Cats {
		cats[c.ID] = true
	}
	next.Metrics = append([]store.JournalMetric{}, cur.Metrics...)
	for i := range next.Metrics {
		if next.Metrics[i].Cat != "" && !cats[next.Metrics[i].Cat] {
			next.Metrics[i].Cat = ""
		}
	}
}

// Нэрийн шалгалтын мессежүүд (journalText).
var (
	catMsgs   = journalMsgs{"ангиллын нэрэнд зөвшөөрөгдөөгүй тэмдэгт байна", "ангиллын нэр 40 тэмдэгтээс хэтрэхгүй байх ёстой", "ангиллын нэрэнд дор хаяж нэг үсэг эсвэл тоо байх ёстой"}
	colMsgs   = journalMsgs{"баганын нэрэнд зөвшөөрөгдөөгүй тэмдэгт байна", "баганын нэр 40 тэмдэгтээс хэтрэхгүй байх ёстой", "баганын нэрэнд дор хаяж нэг үсэг эсвэл тоо байх ёстой"}
	shortMsgs = journalMsgs{"товч нэрэнд зөвшөөрөгдөөгүй тэмдэгт байна", "товч нэр 8 тэмдэгтээс хэтрэхгүй байх ёстой", "товч нэрэнд дор хаяж нэг үсэг эсвэл тоо байх ёстой"}
	bandMsgs  = journalMsgs{"хуваарийн нэрэнд зөвшөөрөгдөөгүй тэмдэгт байна", "хуваарийн нэр 16 тэмдэгтээс хэтрэхгүй байх ёстой", "хуваарийн нэрэнд дор хаяж нэг үсэг эсвэл тоо байх ёстой"}
)

// cleanJournalConfig — нэрсийг journalText-ээр (NFC, хориглосон тэмдэгт, хоосон зай) цэвэрлэнэ; алдаа бол (талбар, мессеж).
func cleanJournalConfig(cfg *store.JournalConfig) (string, string) {
	var msg string
	for i := range cfg.Cats {
		if cfg.Cats[i].Name, msg = journalText(cfg.Cats[i].Name, store.JournalTitleMax, catMsgs); msg != "" {
			return "cats", msg
		}
	}
	for i := range cfg.Cols {
		c := &cfg.Cols[i]
		if c.Title, msg = journalText(c.Title, store.JournalTitleMax, colMsgs); msg != "" {
			return "cols", msg
		}
		if c.Short, msg = journalText(c.Short, store.JournalShortMax, shortMsgs); msg != "" {
			return "cols", msg
		}
	}
	for i := range cfg.Scale.Bands {
		if cfg.Scale.Bands[i].Label, msg = journalText(cfg.Scale.Bands[i].Label, store.JournalBandLabelMax, bandMsgs); msg != "" {
			return "scale", msg
		}
	}
	return "", ""
}

// keepJournalCols — шинэ тохиргоонд ID-гүй багана шинэ ID ("c_" + NewID) авна; хуучин тохиргооны баганыг жагсаалтаас
// хассан бол устгасан (deleted) хэвээр үлдээнэ — гар дүнгийн col_id дахин хэзээ ч өөр баганад оногдохгүй. Клиентийн
// илгээсэн, хадгалсан тохиргоонд байхгүй ID (хэзээ ч олгоогүй, эсвэл хуучин устгасан ба цэвэрлэгдсэн): deleted бол
// хасна, эс бөгөөс алдааны мессеж — хуучин ID-г сэргээж түүний гар дүнг амилуулахгүй.
//
// Дараалал: идэвхтэй баганууд (клиентийн дарааллаар), дараа нь tombstone-ууд хуучнаас шинэ рүү — өмнө нь устсан
// (хадгалсан дарааллаар), дараа нь энэ удаа устсан. Ингэснээр pruneJournalTombstones эхнийхийг нь хамгийн эртнийх гэж үзнэ.
func keepJournalCols(cur, next *store.JournalConfig) string {
	known, wasDead := map[string]bool{}, map[string]bool{}
	if cur != nil {
		for i := range cur.Cols {
			known[cur.Cols[i].ID] = true
			wasDead[cur.Cols[i].ID] = cur.Cols[i].Deleted
		}
	}
	seen := map[string]bool{}
	oldDead := map[string]store.JournalCol{}
	var live, newDead []store.JournalCol
	for _, col := range next.Cols {
		switch {
		case col.ID == "":
			if col.Deleted { // шинэ боловч устгасан — хадгалах зүйлгүй
				continue
			}
			col.ID = "c_" + store.NewID()
		case seen[col.ID]:
			return "баганын дугаар давхардсан байна"
		case !known[col.ID]:
			if col.Deleted {
				continue
			}
			return "багана олдсонгүй эсвэл устгагдсан — хуудсаа сэргээгээд дахин оролдоно уу"
		}
		seen[col.ID] = true
		switch {
		case !col.Deleted:
			live = append(live, col)
		case wasDead[col.ID]:
			oldDead[col.ID] = col
		default:
			newDead = append(newDead, col)
		}
	}
	if cur != nil {
		for _, c := range cur.Cols {
			if seen[c.ID] {
				continue
			}
			c.Deleted = true
			if wasDead[c.ID] {
				oldDead[c.ID] = c
			} else {
				newDead = append(newDead, c)
			}
		}
	}
	cols := make([]store.JournalCol, 0, len(live)+len(oldDead)+len(newDead))
	cols = append(cols, live...)
	if cur != nil {
		for _, c := range cur.Cols {
			if col, ok := oldDead[c.ID]; ok {
				cols = append(cols, col)
			}
		}
	}
	next.Cols = append(cols, newDead...)
	return ""
}

// pruneJournalTombstones — устгасан баганы (tombstone) тоо store.JournalMaxColsDeleted-ээс, эсвэл тохиргооны JSON
// store.JournalConfigMaxBytes-ээс хэтэрвэл хамгийн эртний tombstone-уудыг хасна: эхлээд гар дүнгүйг, дараа нь (хэтрэлт
// арилаагүй бол) дүнтэйг. Хассан ID хадгалсан тохиргоонд байхгүй тул keepJournalCols түүнийг дахин хүлээж авахгүй.
// marked — гар дүнтэй col_id-ууд (хэрэгтэй үед л дуудна).
func pruneJournalTombstones(cfg *store.JournalConfig, marked func() map[string]bool) {
	dead := 0
	for i := range cfg.Cols {
		if cfg.Cols[i].Deleted {
			dead++
		}
	}
	if dead == 0 {
		return
	}
	size := 0
	if b, err := json.Marshal(cfg); err == nil {
		size = len(b)
	}
	over := func() bool { return dead > store.JournalMaxColsDeleted || size > store.JournalConfigMaxBytes }
	if !over() {
		return
	}
	has := marked()
	drop := map[int]bool{}
	for pass := 0; pass < 2 && over(); pass++ {
		for i := range cfg.Cols {
			if !over() {
				break
			}
			c := &cfg.Cols[i]
			if !c.Deleted || drop[i] || (pass == 0 && has[c.ID]) {
				continue
			}
			drop[i] = true
			dead--
			if b, err := json.Marshal(c); err == nil {
				size -= len(b) + 1
			}
		}
	}
	cols := cfg.Cols[:0]
	for i, c := range cfg.Cols {
		if !drop[i] {
			cols = append(cols, c)
		}
	}
	cfg.Cols = cols
}

// handleJournalConfig: PUT /api/me/courses/{id}/journal/config — {"ver":N,"config":{…}} → {"config","ver"}.
// Хуучин ver бол 409 {"error","config","ver"} (одоогийн тохиргоо). ?dry_run=1 — юу ч хадгалахгүй,
// {"changes":[{"user_id","name","from","to"}],"count"} (үнэлгээ өөрчлөгдөх суралцагчид).
func (s *Server) handleJournalConfig(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	course, ok := s.teachCourse(w, r, c.UID)
	if !ok {
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	if !s.jcfgLim.Allow(c.UID) {
		journalTooMany(w, "хэт олон хүсэлт ирлээ — түр хүлээгээд дахин оролдоно уу", 2*time.Second)
		return
	}
	var in struct {
		Ver    uint64               `json:"ver"`
		Config *store.JournalConfig `json:"config"`
	}
	if !decode(w, r, &in) {
		return
	}
	if in.Config == nil {
		writeErr(w, http.StatusBadRequest, "тохиргоо хоосон байна")
		return
	}
	next := in.Config
	if len(next.Cols) > store.JournalMaxCols+store.JournalMaxColsDeleted || len(next.Cats) > store.JournalMaxCats*2 {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "багана эсвэл ангилал хэт олон байна", "field": "cols"})
		return
	}
	if len(next.Metrics) > store.JournalMaxMetrics {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "платформын хэмжүүр хэт олон байна", "field": "metrics"})
		return
	}
	if field, msg := cleanJournalConfig(next); msg != "" {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": msg, "field": field})
		return
	}
	ctx := r.Context()
	cur, curVer, err := s.store.JournalConfig(ctx, course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	dry := r.URL.Query().Get("dry_run") == "1"
	if msg := keepJournalCols(cur, next); msg != "" {
		if dry || in.Ver == curVer {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": msg, "field": "cols"})
			return
		}
		err = store.ErrConflict // хуучин тохиргоонд үндэслэсэн — 409 (клиент шинэ тохиргоон дээр дахин оролдоно)
	} else {
		keepJournalMetrics(cur, next)
		pruneJournalTombstones(next, func() map[string]bool {
			has := map[string]bool{}
			mk, err := s.journalMarksFor(ctx, course.ID)
			if err != nil { // мэдэхгүй бол бүгдийг дүнтэй гэж үзнэ (зөвхөн хэтрэлтийг арилгах хэмжээнд хасна)
				s.log.Warn("журнал: гар дүн уншиж чадсангүй (tombstone цэвэрлэгээ)", "err", err, "course", course.ID)
				for i := range next.Cols {
					has[next.Cols[i].ID] = true
				}
				return has
			}
			for _, row := range mk.by {
				for col := range row {
					has[col] = true
				}
			}
			return has
		})
		if err := next.Validate(); err != nil {
			s.journalConfigErr(w, r, err)
			return
		}
		if dry {
			s.journalConfigDryRun(w, r, course, cur, curVer, next)
			return
		}
	}
	var ver uint64
	if err == nil {
		ver, err = s.store.SaveJournalConfig(ctx, course.ID, c.UID, in.Ver, next)
	}
	if errors.Is(err, store.ErrConflict) {
		fresh, fv, ferr := s.store.JournalConfig(ctx, course.ID)
		if s.storeErr(w, r, ferr) {
			return
		}
		var fc any
		if fresh != nil {
			fc = fresh
		}
		writeJSON(w, http.StatusConflict, map[string]any{"error": "өөр багш дүнгийн тохиргоог өөрчилсөн байна — дахин оролдоно уу", "config": fc, "ver": fv})
		return
	}
	if err != nil {
		s.journalConfigErr(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"config": next, "ver": ver})
}

func (s *Server) journalConfigErr(w http.ResponseWriter, r *http.Request, err error) {
	var ce *store.JournalConfigError
	if errors.As(err, &ce) {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": ce.Msg, "field": ce.Field})
		return
	}
	s.storeErr(w, r, err)
}

// journalChange — dry_run: үнэлгээ өөрчлөгдөх суралцагч. from/to — үсэгтэй хуваарьт үсэг, эс бөгөөс «Нэгдсэн» утга
// (тоо, текстээр); дүнгүй (тохиргоо унтраалттай, тооцох зүйлгүй) бол null.
type journalChange struct {
	UserID string  `json:"user_id"`
	Name   string  `json:"name"`
	From   *string `json:"from"`
	To     *string `json:"to"`
}

func (s *Server) journalConfigDryRun(w http.ResponseWriter, r *http.Request, course *store.Course, cur *store.JournalConfig, curVer uint64, next *store.JournalConfig) {
	ctx := r.Context()
	jr, err := s.journal(ctx, course)
	if s.storeErr(w, r, err) {
		return
	}
	metas, err := s.store.CourseStudentMetas(ctx, course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	mk, err := s.journalMarksFor(ctx, course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	now := time.Now()
	ms := s.countedMeasures(ctx, course, cur, next)
	old := s.courseGrades(course.ID, jr, cur, curVer, mk, ms, now)
	var plan *gradePlan
	if next.On {
		plan = newGradePlan(next, jr.lessons)
	}
	changes := []journalChange{}
	count := 0
	for i := range jr.students {
		js := &jr.students[i]
		m := metas[js.UserID]
		if m.Archived || (m.ResetAt != nil && m.ResetAt.After(jr.built)) {
			continue
		}
		var from, to *string
		if old != nil {
			from = old.by[js.UserID].label()
		}
		if plan != nil {
			to = plan.studentM(jr.cells[js.UserID], mk.by[js.UserID], ms.stat(js.UserID), now).label()
		}
		if (from == nil) == (to == nil) && (from == nil || *from == *to) {
			continue
		}
		count++
		if len(changes) < journalChangeMax {
			name := js.Name
			if m.Alias != "" {
				name = m.Alias
			}
			changes = append(changes, journalChange{UserID: js.UserID, Name: name, From: from, To: to})
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"changes": changes, "count": count, "warnings": metricWarnings(next, jr.lessons, ms)})
}

// journalMarkOut — marks POST хариуны хадгалсан нүд (v: null = утгагүй, m: "" | "EX" | "AB").
type journalMarkOut struct {
	UID string   `json:"uid"`
	Col string   `json:"col"`
	V   *float64 `json:"v"`
	M   string   `json:"m"`
	Ver uint64   `json:"ver"`
}

type journalMarkCur struct {
	V      *float64 `json:"v"`
	M      string   `json:"m"`
	Ver    uint64   `json:"ver"`
	ByName string   `json:"by_name"`
}

type journalMarkConflict struct {
	UID string         `json:"uid"`
	Col string         `json:"col"`
	Cur journalMarkCur `json:"cur"`
}

type journalMarkReject struct {
	UID    string `json:"uid"`
	Col    string `json:"col"`
	Reason string `json:"reason"`
}

// handleJournalMarks: POST /api/me/courses/{id}/journal/marks — {"src","edits":[{"uid","col","v"?,"m"?,"base"}]} →
// {"saved","conflicts","rejected","grades"}.
func (s *Server) handleJournalMarks(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	course, ok := s.teachCourse(w, r, c.UID)
	if !ok {
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	var in struct {
		Src   string `json:"src"`
		Edits []struct {
			UID  string          `json:"uid"`
			Col  string          `json:"col"`
			V    json.RawMessage `json:"v"`
			M    *string         `json:"m"`
			Base uint64          `json:"base"`
		} `json:"edits"`
	}
	if !decode(w, r, &in) {
		return
	}
	switch in.Src {
	case "grid", "paste", "fill", "undo", "clear":
	default:
		writeErr(w, http.StatusBadRequest, "засварын эх сурвалж буруу байна")
		return
	}
	if len(in.Edits) == 0 {
		writeErr(w, http.StatusBadRequest, "засвар алга")
		return
	}
	if len(in.Edits) > journalMarksMax {
		writeErr(w, http.StatusBadRequest, "нэг удаад 2000 хүртэл нүд засах боломжтой")
		return
	}
	if !s.markLim.Allow(c.UID) {
		journalTooMany(w, "хэт олон хүсэлт ирлээ — түр хүлээгээд дахин оролдоно уу", time.Second)
		return
	}
	ctx := r.Context()
	jr, err := s.journal(ctx, course)
	if s.storeErr(w, r, err) {
		return
	}
	cfg, _, err := s.store.JournalConfig(ctx, course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	cols := map[string]*store.JournalCol{}
	if cfg != nil {
		for i := range cfg.Cols {
			if !cfg.Cols[i].Deleted {
				cols[cfg.Cols[i].ID] = &cfg.Cols[i]
			}
		}
	}
	rejected := []journalMarkReject{}
	reject := func(uid, col, reason string) {
		rejected = append(rejected, journalMarkReject{UID: uid, Col: col, Reason: reason})
	}
	edits := make([]store.JournalMarkEdit, 0, len(in.Edits))
	for _, e := range in.Edits {
		switch {
		case e.UID == "" || e.Col == "":
			reject(e.UID, e.Col, "суралцагч эсвэл багана хоосон байна")
			continue
		case e.UID == course.TeacherID || slices.Contains(course.Teachers, e.UID):
			reject(e.UID, e.Col, "сургалтын багшид дүн тавих боломжгүй")
			continue
		}
		if _, ok := jr.idx[e.UID]; !ok {
			reject(e.UID, e.Col, "суралцагч журналд олдсонгүй — хуудсаа сэргээнэ үү")
			continue
		}
		ed := store.JournalMarkEdit{UserID: e.UID, Col: e.Col, Base: e.Base}
		var col *store.JournalCol
		if lid, isLesson := strings.CutPrefix(e.Col, "l:"); isLesson {
			if _, ok := jr.lessonIndex(lid); !ok {
				reject(e.UID, e.Col, "багана олдсонгүй — хуудсаа сэргээнэ үү")
				continue
			}
			if len(e.V) > 0 {
				reject(e.UID, e.Col, "платформын нүдэнд зөвхөн «Ч» эсвэл «Т» тэмдэг тавина")
				continue
			}
		} else if mid, isMetric := strings.CutPrefix(e.Col, "m:"); isMetric {
			// Платформын хэмжүүрийн нүд: утгыг систем тооцдог — зөвхөн чөлөөлөх («Ч») тэмдэг тавих, арилгах боломжтой.
			if _, ok := store.JournalMetricKind(mid); !ok {
				reject(e.UID, e.Col, "багана олдсонгүй — хуудсаа сэргээнэ үү")
				continue
			}
			if len(e.V) > 0 || (e.M != nil && *e.M != "" && *e.M != store.JournalMarkExcused) {
				reject(e.UID, e.Col, msgMetricMark)
				continue
			}
		} else if col = cols[e.Col]; col == nil {
			reject(e.UID, e.Col, "багана олдсонгүй эсвэл устгагдсан — хуудсаа сэргээнэ үү")
			continue
		}
		if e.M != nil {
			switch *e.M {
			case "", store.JournalMarkExcused, store.JournalMarkAbsent:
				m := *e.M
				ed.Mark = &m
			default:
				reject(e.UID, e.Col, "тэмдэг буруу — «Ч» эсвэл «Т»")
				continue
			}
		}
		if len(e.V) > 0 {
			ed.SetVal = true
			if string(e.V) != "null" {
				var v float64
				if err := json.Unmarshal(e.V, &v); err != nil || math.IsNaN(v) || math.IsInf(v, 0) {
					reject(e.UID, e.Col, "тоо биш утга")
					continue
				}
				if reason := journalValueErr(col, v); reason != "" {
					reject(e.UID, e.Col, reason)
					continue
				}
				ed.Val = &v
			}
		}
		if !ed.SetVal && ed.Mark == nil {
			reject(e.UID, e.Col, "өөрчлөх утга алга")
			continue
		}
		edits = append(edits, ed)
	}
	saved, conflicts := []store.JournalMark{}, []store.JournalMark{}
	if len(edits) > 0 {
		// Өөрчилсөн нүдний хоногийн төсөв: засварын тоогоор урьдчилан хасаад, өөрчлөгдөөгүйг нь буцаана.
		reserve := float64(len(edits))
		if ok, wait := s.markCells.Reserve(c.UID, reserve); !ok {
			journalTooMany(w, "Дүнгийн өөрчлөлтийн хоногийн хязгаарт (30 000 нүд) хүрлээ — "+journalWaitText(wait)+" дараа дахин оролдоно уу", wait)
			return
		}
		saved, conflicts, err = s.store.SaveJournalMarks(ctx, course.ID, c.UID, in.Src, edits)
		if err != nil && errors.Is(err, store.ErrJournalLog) {
			s.log.Warn("журнал: гар дүнгийн түүх бичигдсэнгүй", "err", err, "course", course.ID, "actor", c.UID)
			err = nil
		}
		s.jmarks.Delete(course.ID) // алдаа гарсан ч (хэсэгчлэн бичигдсэн байж болно)
		if err != nil {
			s.markCells.Refund(c.UID, reserve)
		} else {
			s.markCells.Refund(c.UID, reserve-float64(journalChanged(edits, saved)))
		}
		if s.storeErr(w, r, err) {
			return
		}
	}
	out := map[string]any{"saved": []journalMarkOut{}, "conflicts": []journalMarkConflict{}, "rejected": rejected, "grades": map[string]*StudentGrade{}}
	touched := map[string]bool{}
	so := make([]journalMarkOut, len(saved))
	for i, m := range saved {
		so[i] = journalMarkOut{UID: m.UserID, Col: m.Col, V: m.Val, M: m.Mark, Ver: m.Ver}
		touched[m.UserID] = true
	}
	out["saved"] = so
	if len(conflicts) > 0 {
		names := map[string]string{}
		var ids []string
		for _, m := range conflicts {
			if m.By != "" && !slices.Contains(ids, m.By) {
				ids = append(ids, m.By)
			}
		}
		if us, err := s.store.UsersByIDs(ctx, ids); err == nil {
			for _, u := range us {
				names[u.ID] = u.DisplayName
			}
		}
		co := make([]journalMarkConflict, len(conflicts))
		for i, m := range conflicts {
			co[i] = journalMarkConflict{UID: m.UserID, Col: m.Col, Cur: journalMarkCur{V: m.Val, M: m.Mark, Ver: m.Ver, ByName: names[m.By]}}
			touched[m.UserID] = true
		}
		out["conflicts"] = co
	}
	if cfg != nil && cfg.On && len(touched) > 0 {
		if mk, err := s.journalMarksFor(ctx, course.ID); err != nil {
			s.log.Warn("журнал: гар дүн дахин уншиж чадсангүй", "err", err, "course", course.ID)
		} else {
			plan := newGradePlan(cfg, jr.lessons)
			ms := s.countedMeasures(ctx, course, cfg)
			now := time.Now()
			gr := make(map[string]*StudentGrade, len(touched))
			for uid := range touched {
				gr[uid] = plan.studentM(jr.cells[uid], mk.by[uid], ms.stat(uid), now)
			}
			out["grades"] = gr
		}
	}
	writeJSON(w, http.StatusOK, out)
}

// journalValueErr — гар баганын утгын алдаа ("" бол зөв): 0 ≤ v ≤ max, 2 хүртэлх орон; тэнцсэн/тэнцээгүй бол 0 эсвэл 1.
func journalValueErr(col *store.JournalCol, v float64) string {
	if col.Kind == store.JournalColPass {
		if v != 0 && v != 1 {
			return "тэнцсэн бол 1, тэнцээгүй бол 0"
		}
		return ""
	}
	if v < 0 || v > col.Max {
		return "утга 0–" + gradeFmt(col.Max) + " хооронд байх ёстой"
	}
	if math.Abs(v*100-math.Round(v*100)) > 1e-6 {
		return "бутархай 2 орноос ихгүй байх ёстой"
	}
	return ""
}

// journalChanged — хадгалсан нүднүүдээс өөрчлөгдсөний тоо: шинэ ver нь засварын base-аас ялгаатай (өөрчлөгдөөгүй нүд хуучин
// ver-ээрээ буцна; арилгасан нүдийг дахин арилгахыг л илүү тоолж болно).
func journalChanged(edits []store.JournalMarkEdit, saved []store.JournalMark) int {
	base := make(map[[2]string]uint64, len(edits))
	for _, e := range edits {
		k := [2]string{e.UserID, e.Col}
		if _, ok := base[k]; !ok {
			base[k] = e.Base
		}
	}
	n := 0
	for _, m := range saved {
		if m.Ver != base[[2]string{m.UserID, m.Col}] {
			n++
		}
	}
	return n
}
