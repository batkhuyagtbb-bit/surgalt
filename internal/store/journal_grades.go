package store

import (
	"context"
	"errors"
	"fmt"
	"math"
	"sync"
	"time"

	"github.com/ClickHouse/clickhouse-go/v2/lib/driver"
)

// ---- Ухаалаг журнал: дүнгийн тохиргоо ба гар дүн (journal_config, journal_marks, journal_mark_log) ----
// journal_config — сургалт бүрт нэг тохиргоо (JSON, journal_config.go), ver-ээр өрсөлдөөнийг илрүүлнэ ("jcfg:" түгжээ).
// journal_marks — (сургалт, суралцагч, багана) бүрт сүүлийн утга: гар баганын оноо (col "c_<ID>") эсвэл платформын нүдний
// тэмдэг (col "l:<хичээлийн ID>"). Арилгасан нүд = val NULL, mark "", note "" мөр — уншихад алгасна.
// journal_mark_log — өөрчлөлт бүрийн түүх (730 хоног).
// "jcfg:", "jmark:", "cmeta:" түгжээг хэзээ ч давхарлан авахгүй.

// Нүдний тэмдэг (JournalMark.Mark), 1-р үе шат.
const (
	JournalMarkExcused = "EX" // Ч «Чөлөөтэй» — дүнд тооцохгүй
	JournalMarkAbsent  = "AB" // Т «Тасалсан» — 0 гэж тооцно (ямар ч утгыг дарна)
)

// ErrJournalLog — гар дүн хадгалагдсан боловч түүх (journal_mark_log) бичигдсэнгүй. SaveJournalMarks-ийн saved,
// conflicts нь энэ үед ч бүрэн үнэн (дуудагч амжилт гэж үзээд анхааруулга бичиж болно).
var ErrJournalLog = errors.New("журналын дүнгийн түүх бичигдсэнгүй")

// JournalMark — нэг нүдний багшийн оруулсан утга/тэмдэг. Ver — ReplacingMergeTree-ийн хувилбар (хоосон нүд = 0);
// клиент засахдаа үүнийг Base болгож буцаана.
type JournalMark struct {
	UserID string    `json:"uid,omitempty"`
	Col    string    `json:"col,omitempty"`
	Val    *float64  `json:"v,omitempty"` // nil = утгагүй
	Mark   string    `json:"m,omitempty"` // "" | EX | AB
	Note   string    `json:"note,omitempty"`
	By     string    `json:"-"` // сүүлд засварласан багшийн ID
	At     time.Time `json:"-"`
	Ver    uint64    `json:"ver"`
}

// Empty — арилгасан (уншихад алгасах) нүд.
func (m JournalMark) Empty() bool { return m.Val == nil && m.Mark == "" && m.Note == "" }

func (m JournalMark) clone() JournalMark {
	m.Val = cloneFloat(m.Val)
	return m
}

func (m JournalMark) sameContent(o JournalMark) bool {
	return sameFloat(m.Val, o.Val) && m.Mark == o.Mark && m.Note == o.Note
}

func cloneFloat(p *float64) *float64 {
	if p == nil {
		return nil
	}
	v := *p
	return &v
}

func sameFloat(a, b *float64) bool {
	if a == nil || b == nil {
		return a == nil && b == nil
	}
	return *a == *b
}

// JournalMarkEdit — нэг нүдний засвар. Өгөөгүй талбар (SetVal=false, Mark/Note nil) хадгалсан утгаараа үлдэнэ.
type JournalMarkEdit struct {
	UserID string
	Col    string
	SetVal bool     // true бол Val-ийг тавина (nil = утгыг арилгана)
	Val    *float64 // зөвхөн SetVal үед
	Mark   *string  // nil = хэвээр, "" = тэмдгийг арилгана
	Note   *string  // nil = хэвээр (тэмдэглэл, 2-р үе шат)
	// Base — клиентийн харсан ver. Хадгалсан ver-тэй таарахгүй бол зөрчил (хоосон нүдэнд 0 үргэлж таарна).
	Base uint64
}

// JournalMarkLog — journal_mark_log-ийн мөр (тэмдэглэл түүхэнд орохгүй).
type JournalMarkLog struct {
	CourseID string
	UserID   string
	Col      string
	OldVal   *float64
	NewVal   *float64
	OldMark  string
	NewMark  string
	Src      string // grid | paste | fill | undo | clear
	By       string
	At       time.Time
}

type JournalGradeStore interface {
	// JournalConfig — сургалтын дүнгийн тохиргоо ба ver. Тохиргоогүй бол (nil, 0, nil).
	JournalConfig(ctx context.Context, courseID string) (*JournalConfig, uint64, error)
	// SaveJournalConfig — cfg-г шалгаж (cfg.Validate, байранд нь нөхнө; алдаа нь *JournalConfigError) "jcfg:"+courseID
	// түгжээн дор хадгална. Хадгалсан ver ≠ baseVer бол ErrConflict (тохиргоогүй үед ver = 0). Шинэ ver-ийг буцаана.
	SaveJournalConfig(ctx context.Context, courseID, by string, baseVer uint64, cfg *JournalConfig) (uint64, error)
	// JournalMarks — сургалтын хоосон биш нүднүүд: user_id → col → утга (FINAL).
	JournalMarks(ctx context.Context, courseID string) (map[string]map[string]JournalMark, error)
	// SaveJournalMarks — "jmark:"+courseID түгжээн дор хөндсөн суралцагчдын мөрийг дахин уншиж засваруудыг дарааллаар
	// хэрэглэнэ. Засвар бүрийн Base-ийг БАГЦААС ӨМНӨХ хадгалсан ver-тэй харьцуулна: таарахгүй бол тэр засварыг алгасаж,
	// нүдний одоогийн утгыг (By, Ver-тэй) conflicts-д нэг удаа нэмнэ. saved — хөндсөн нүд бүрийн эцсийн утга (анх гарсан
	// дарааллаар); утга өөрчлөгдөөгүй нүдийг бичихгүй (хуучин Ver-ээрээ saved-д). Өөрчлөгдсөн нүднүүдийг journal_marks-д
	// нэг INSERT, journal_mark_log-д нэг INSERT-ээр бичнэ. uid/col хоосон эсвэл Val нь тоо биш бол юу ч бичихгүйгээр
	// алдаа. Түүх бичигдээгүй бол алдаа нь ErrJournalLog-ийг агуулна (дүн хадгалагдсан).
	// Багана байгаа эсэх, утгын хүрээ, тэмдгийн төрөл, суралцагчийн гишүүнчлэлийг httpapi шалгана.
	SaveJournalMarks(ctx context.Context, courseID, by, src string, edits []JournalMarkEdit) (saved, conflicts []JournalMark, err error)
}

type markKey = [2]string // (user, col)

// nextVer — prev-ээс заавал их шинэ ver (өөр хуулбарын цаг түрүүлсэн ч сүүлийн бичилт ялна). Микросекунд: клиент
// (JavaScript Number, JSON float64) ver-ийг алдагдалгүй буцаах ёстой тул 2^53-аас бага (наносекундын ver() биш).
func nextVer(prev uint64) uint64 {
	v := uint64(time.Now().UnixMicro())
	if v <= prev {
		v = prev + 1
	}
	return v
}

// JournalVerMax — журналын ver-ийн дээд хязгаар (2^53): JSON тоогоор алдагдалгүй дамжина.
const JournalVerMax = 1 << 53

func checkMarkEdits(edits []JournalMarkEdit) error {
	for _, e := range edits {
		if e.UserID == "" || e.Col == "" {
			return fmt.Errorf("журналын дүн: суралцагч эсвэл багана хоосон")
		}
		if e.SetVal && e.Val != nil && (math.IsNaN(*e.Val) || math.IsInf(*e.Val, 0)) {
			return fmt.Errorf("журналын дүн %s/%s: тоо биш утга", e.UserID, e.Col)
		}
	}
	return nil
}

// applyMarkEdits — SaveJournalMarks-ийн цэвэр хэсэг. cur — хөндсөн нүднүүдийн хадгалсан мөрүүд (хоосон мөрийг ч).
// rows — бичих мөрүүд (шинэ Ver, By, At), logs — түүх.
func applyMarkEdits(cur map[markKey]JournalMark, courseID, by, src string, now time.Time, edits []JournalMarkEdit) (
	rows []JournalMark, logs []JournalMarkLog, saved, conflicts []JournalMark) {
	orig := func(k markKey) JournalMark {
		if m, ok := cur[k]; ok {
			return m
		}
		return JournalMark{UserID: k[0], Col: k[1]}
	}
	state := map[markKey]JournalMark{}
	conflicted := map[markKey]bool{}
	var order []markKey
	for _, e := range edits {
		k := markKey{e.UserID, e.Col}
		o := orig(k)
		if e.Base != o.Ver && !(o.Empty() && e.Base == 0) {
			if !conflicted[k] {
				conflicted[k] = true
				conflicts = append(conflicts, o.clone())
			}
			continue
		}
		s, ok := state[k]
		if !ok {
			s = o.clone()
			order = append(order, k)
		}
		if e.SetVal {
			s.Val = cloneFloat(e.Val)
		}
		if e.Mark != nil {
			s.Mark = *e.Mark
		}
		if e.Note != nil {
			s.Note = *e.Note
		}
		state[k] = s
	}
	saved = make([]JournalMark, 0, len(order))
	for _, k := range order {
		s, o := state[k], orig(k)
		if s.sameContent(o) {
			saved = append(saved, o.clone())
			continue
		}
		s.UserID, s.Col = k[0], k[1]
		s.Ver, s.By, s.At = nextVer(o.Ver), by, now
		rows = append(rows, s)
		logs = append(logs, JournalMarkLog{CourseID: courseID, UserID: k[0], Col: k[1], OldVal: cloneFloat(o.Val), NewVal: cloneFloat(s.Val),
			OldMark: o.Mark, NewMark: s.Mark, Src: src, By: by, At: now})
		saved = append(saved, s.clone())
	}
	if conflicts == nil {
		conflicts = []JournalMark{}
	}
	return rows, logs, saved, conflicts
}

func distinctUsers(edits []JournalMarkEdit) []string {
	seen := map[string]bool{}
	var out []string
	for _, e := range edits {
		if !seen[e.UserID] {
			seen[e.UserID] = true
			out = append(out, e.UserID)
		}
	}
	return out
}

// ---- ClickHouse ----

func (c *ClickHouse) JournalConfig(ctx context.Context, courseID string) (*JournalConfig, uint64, error) {
	var data string
	var v uint64
	if err := c.query(ctx, "SELECT data, ver FROM journal_config FINAL WHERE course_id = ? LIMIT 1", []any{courseID}, func(r driver.Rows) error {
		return r.Scan(&data, &v)
	}); err != nil {
		return nil, 0, err
	}
	cfg, err := decodeJournalConfig([]byte(data))
	if err != nil {
		return nil, 0, fmt.Errorf("journal_config %s: %w", courseID, err)
	}
	return cfg, v, nil
}

func (c *ClickHouse) SaveJournalConfig(ctx context.Context, courseID, by string, baseVer uint64, cfg *JournalConfig) (uint64, error) {
	data, err := encodeJournalConfig(cfg)
	if err != nil {
		return 0, err
	}
	unlock, err := c.lock(ctx, "jcfg:"+courseID)
	if err != nil {
		return 0, err
	}
	defer unlock()
	var cur uint64 // FINAL-ийн сонгох мөр = хамгийн их ver; мөргүй бол 0
	if err := c.query(ctx, "SELECT max(ver) FROM journal_config WHERE course_id = ?", []any{courseID}, func(r driver.Rows) error {
		return r.Scan(&cur)
	}); err != nil {
		return 0, err
	}
	if cur != baseVer {
		return 0, ErrConflict
	}
	nv := nextVer(cur)
	if err := c.insert(ctx, "journal_config", []string{"course_id", "data", "updated_by", "updated_at", "ver"},
		courseID, string(data), by, time.Now().UTC(), nv); err != nil {
		return 0, err
	}
	return nv, nil
}

const jmarkCols = "user_id, col_id, val, mark, note, updated_by, updated_at, ver"

func scanJournalMark(r driver.Rows) (JournalMark, error) {
	var m JournalMark
	err := r.Scan(&m.UserID, &m.Col, &m.Val, &m.Mark, &m.Note, &m.By, &m.At, &m.Ver)
	return m, err
}

func (c *ClickHouse) JournalMarks(ctx context.Context, courseID string) (map[string]map[string]JournalMark, error) {
	out := map[string]map[string]JournalMark{}
	err := c.query(ctx, "SELECT "+jmarkCols+" FROM journal_marks FINAL WHERE course_id = ?", []any{courseID}, func(r driver.Rows) error {
		m, err := scanJournalMark(r)
		if err != nil || m.Empty() {
			return err
		}
		if out[m.UserID] == nil {
			out[m.UserID] = map[string]JournalMark{}
		}
		out[m.UserID][m.Col] = m
		return nil
	})
	return out, err
}

func (c *ClickHouse) SaveJournalMarks(ctx context.Context, courseID, by, src string, edits []JournalMarkEdit) ([]JournalMark, []JournalMark, error) {
	if err := checkMarkEdits(edits); err != nil {
		return nil, nil, err
	}
	if len(edits) == 0 {
		return []JournalMark{}, []JournalMark{}, nil
	}
	unlock, err := c.lock(ctx, "jmark:"+courseID)
	if err != nil {
		return nil, nil, err
	}
	defer unlock()
	cur := map[markKey]JournalMark{}
	if err := c.query(ctx, "SELECT "+jmarkCols+" FROM journal_marks FINAL WHERE course_id = ? AND has(?, user_id)",
		[]any{courseID, distinctUsers(edits)}, func(r driver.Rows) error {
			m, err := scanJournalMark(r)
			if err == nil {
				cur[markKey{m.UserID, m.Col}] = m // хоосон мөр ч (ver-ийг нь харьцуулна)
			}
			return err
		}); err != nil {
		return nil, nil, err
	}
	rows, logs, saved, conflicts := applyMarkEdits(cur, courseID, by, src, time.Now().UTC(), edits)
	if len(rows) == 0 {
		return saved, conflicts, nil
	}
	b, err := c.conn.PrepareBatch(ctx, "INSERT INTO journal_marks (course_id, user_id, col_id, val, mark, note, updated_by, updated_at, ver)")
	if err != nil {
		return nil, nil, err
	}
	for _, m := range rows {
		if err := b.Append(courseID, m.UserID, m.Col, m.Val, m.Mark, m.Note, m.By, m.At, m.Ver); err != nil {
			return nil, nil, err
		}
	}
	if err := b.Send(); err != nil {
		return nil, nil, err
	}
	if err := c.writeMarkLog(ctx, logs); err != nil {
		return saved, conflicts, fmt.Errorf("%w: %w", ErrJournalLog, err)
	}
	return saved, conflicts, nil
}

func (c *ClickHouse) writeMarkLog(ctx context.Context, logs []JournalMarkLog) error {
	b, err := c.conn.PrepareBatch(ctx, "INSERT INTO journal_mark_log (course_id, user_id, col_id, old_val, new_val, old_mark, new_mark, src, edited_by, at)")
	if err != nil {
		return err
	}
	for _, l := range logs {
		if err := b.Append(l.CourseID, l.UserID, l.Col, l.OldVal, l.NewVal, l.OldMark, l.NewMark, l.Src, l.By, l.At); err != nil {
			return err
		}
	}
	return b.Send()
}

// ---- Memory ----

// gradeMem — санах ойн дүнгийн тохиргоо, гар дүн, түүх. Нэг mu нь ClickHouse-ийн "jcfg:"/"jmark:" түгжээг орлоно.
// Түгжээний дараалал: m.mu эсвэл m.cmetaMu → grade.mu (grade.mu-г барьж байхдаа бусдыг хэзээ ч авахгүй).
type gradeMem struct {
	mu    sync.Mutex
	cfg   map[string]gradeCfg                // course → тохиргоо
	marks map[string]map[markKey]JournalMark // course → (user, col) → сүүлийн мөр (хоосон мөрийг ч)
	log   []JournalMarkLog
}

type gradeCfg struct {
	data []byte
	by   string
	at   time.Time
	ver  uint64
}

func (m *Memory) JournalConfig(_ context.Context, courseID string) (*JournalConfig, uint64, error) {
	g := &m.grade
	g.mu.Lock()
	row, ok := g.cfg[courseID]
	g.mu.Unlock()
	if !ok {
		return nil, 0, nil
	}
	cfg, err := decodeJournalConfig(row.data)
	if err != nil {
		return nil, 0, err
	}
	return cfg, row.ver, nil
}

func (m *Memory) SaveJournalConfig(_ context.Context, courseID, by string, baseVer uint64, cfg *JournalConfig) (uint64, error) {
	data, err := encodeJournalConfig(cfg)
	if err != nil {
		return 0, err
	}
	g := &m.grade
	g.mu.Lock()
	defer g.mu.Unlock()
	cur := g.cfg[courseID].ver
	if cur != baseVer {
		return 0, ErrConflict
	}
	if g.cfg == nil {
		g.cfg = map[string]gradeCfg{}
	}
	nv := nextVer(cur)
	g.cfg[courseID] = gradeCfg{data: data, by: by, at: time.Now().UTC(), ver: nv}
	return nv, nil
}

func (m *Memory) JournalMarks(_ context.Context, courseID string) (map[string]map[string]JournalMark, error) {
	g := &m.grade
	g.mu.Lock()
	defer g.mu.Unlock()
	out := map[string]map[string]JournalMark{}
	for k, v := range g.marks[courseID] {
		if v.Empty() {
			continue
		}
		if out[k[0]] == nil {
			out[k[0]] = map[string]JournalMark{}
		}
		out[k[0]][k[1]] = v.clone()
	}
	return out, nil
}

func (m *Memory) SaveJournalMarks(_ context.Context, courseID, by, src string, edits []JournalMarkEdit) ([]JournalMark, []JournalMark, error) {
	if err := checkMarkEdits(edits); err != nil {
		return nil, nil, err
	}
	if len(edits) == 0 {
		return []JournalMark{}, []JournalMark{}, nil
	}
	g := &m.grade
	g.mu.Lock()
	defer g.mu.Unlock()
	cur := map[markKey]JournalMark{}
	for _, e := range edits {
		k := markKey{e.UserID, e.Col}
		if v, ok := g.marks[courseID][k]; ok {
			cur[k] = v.clone()
		}
	}
	rows, logs, saved, conflicts := applyMarkEdits(cur, courseID, by, src, time.Now().UTC(), edits)
	if len(rows) > 0 {
		if g.marks == nil {
			g.marks = map[string]map[markKey]JournalMark{}
		}
		if g.marks[courseID] == nil {
			g.marks[courseID] = map[markKey]JournalMark{}
		}
		for _, r := range rows {
			g.marks[courseID][markKey{r.UserID, r.Col}] = r.clone()
		}
		g.log = append(g.log, logs...)
	}
	return saved, conflicts, nil
}

// dropCourses — сургалтуудын тохиргоо, гар дүн, түүхийг устгана.
func (g *gradeMem) dropCourses(ids map[string]bool) {
	if len(ids) == 0 {
		return
	}
	g.mu.Lock()
	defer g.mu.Unlock()
	for id := range ids {
		delete(g.cfg, id)
		delete(g.marks, id)
	}
	g.filterLog(func(l JournalMarkLog) bool { return ids[l.CourseID] })
}

// dropUser — суралцагчийн гар дүн, түүх (courseID "" бол бүх сургалтаас). Устгасан мөрийн (хоосон мөрийг ч) тоо.
func (g *gradeMem) dropUser(courseID, userID string) int {
	g.mu.Lock()
	defer g.mu.Unlock()
	n := 0
	for cid, rows := range g.marks {
		if courseID != "" && cid != courseID {
			continue
		}
		for k := range rows {
			if k[0] == userID {
				delete(rows, k)
				n++
			}
		}
	}
	return n + g.filterLog(func(l JournalMarkLog) bool {
		return l.UserID == userID && (courseID == "" || l.CourseID == courseID)
	})
}

// filterLog — drop(l) true мөрүүдийг хасна (g.mu түгжээтэй үед); хассан тоо.
func (g *gradeMem) filterLog(drop func(JournalMarkLog) bool) int {
	keep := g.log[:0]
	for _, l := range g.log {
		if !drop(l) {
			keep = append(keep, l)
		}
	}
	n := len(g.log) - len(keep)
	clear(g.log[len(keep):])
	g.log = keep
	return n
}
