package store

import (
	"encoding/json"
	"math"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

// ---- Ухаалаг журналын дүнгийн тохиргоо (journal_config.data, JSON) ----
// Сургалт бүрт нэг тохиргоо: дүн тооцох эсэх, тооцох арга (бүх хичээлийн энгийн дундаж эсвэл ангиллын жинтэй),
// «Нэгдсэн хувь» (out_of), ангилал ба жин, хичээл → ангилал, гар баганууд, дүнгийн хуваарь, тэнцэх босго, хоосон дүнгийн
// бодлого, бутархайн орон. Дүнг зөвхөн сервер (httpapi) тооцно; store нь бүтэц ба хязгаарыг л шалгана (Validate).
// Нэр, товч нэрийг NFC болгож хориглосон тэмдэгтийг шүүх (journalText) нь httpapi-ийн үүрэг; энд зөвхөн урт, хоосон
// эсэх, удирдах тэмдэгтийг (хамгаалалтын давхарга) шалгана.

const (
	JournalConfigVersion  = 1
	JournalMaxCats        = 12
	JournalMaxCols        = 100 // устгаагүй гар багана
	JournalMaxColsDeleted = 100 // устгасан (deleted:true) багана — гар баганын хязгаарт тооцохгүй; хэтэрвэл httpapi эртнийхийг хасна
	JournalTitleMax       = 40  // баганын болон ангиллын нэр (тэмдэгт)
	JournalShortMax       = 8   // баганын товч нэр
	JournalBandLabelMax   = 16  // хуваарийн үсэг/нэр («Тэнцээгүй» г.м.)
	JournalMaxBands       = 20
	JournalColMaxMax      = 1000 // гар баганын дээд оноо 1–1000
	JournalConfigMaxBytes = 64 << 10
	journalIDMax          = 64 // хичээл, ангиллын ID-ийн урт
)

// Тооцох арга (JournalConfig.Mode).
const (
	JournalModeAvg      = "avg"      // бүх тооцогдох нүдний энгийн дундаж (анхдагч)
	JournalModeWeighted = "weighted" // ангиллын жинтэй
)

// Гар баганын төрөл (JournalCol.Kind).
const (
	JournalColNum  = "num"  // оноо 0..max
	JournalColPass = "pass" // тэнцсэн / тэнцээгүй
)

// Хоосон дүнгийн бодлого (JournalConfig.Missing).
const (
	JournalMissingSkip    = "skip"     // тооцохгүй
	JournalMissingZeroDue = "zero_due" // хугацаа өнгөрсөн бол 0
	JournalMissingZero    = "zero"     // үргэлж 0 (шинэ тохиргооны анхдагч)
)

// Дүнгийн хуваарийн бэлэн загвар (JournalScale.Preset).
const (
	JournalScalePct    = "pct"    // зөвхөн хувь (анхдагч)
	JournalScaleMN     = "mn"     // МУИС 12 шатлал
	JournalScaleAF     = "af"     // A–F
	JournalScalePass   = "pass"   // Тэнцсэн / Тэнцээгүй
	JournalScaleCustom = "custom" // багшийн өөрийн (bands заавал)
)

// JournalConfig — сургалтын дүн тооцох тохиргоо.
type JournalConfig struct {
	V     int          `json:"v"`
	On    bool         `json:"on"`
	Mode  string       `json:"mode"`   // avg | weighted
	OutOf float64      `json:"out_of"` // «Нэгдсэн хувь»: 0 < out_of ≤ 100, ≤1 орны бутархай
	Cats  []JournalCat `json:"cats"`
	// LessonCat — хичээл → ангиллын ID (төрлийн анхдагчийг дарна); "" = нийт дүнд тооцохгүй (хоёр аргад ч).
	LessonCat map[string]string `json:"lesson_cat"`
	Cols      []JournalCol      `json:"cols"`
	Scale     JournalScale      `json:"scale"`
	Pass      float64           `json:"pass"`    // тэнцэх босго, хувь 0–100
	Missing   string            `json:"missing"` // skip | zero_due | zero
	Round     int               `json:"round"`   // бутархайн орон 0–2
	// Metrics — платформын хэмжүүрийн баганууд (m:<id>): nil = анхдагч (EffectiveMetrics), nil биш бол жагсаалт нь
	// шийдвэрлэнэ (ороогүй хэмжүүр нуугдана). Хуучин тохиргоонд энэ талбар байхгүй.
	Metrics []JournalMetric `json:"metrics,omitempty"`
	// PenaltyPer, PenaltyMax — «Анхааруулгын хасалт» (m:penalty): анхааруулга (хамгаалалтын зөрчил) бүрт хасах хувь ба
	// хамгийн ихдээ хасах хувь. 0 = анхдагч (JournalPenaltyPer, JournalPenaltyMax). Хуучин тохиргоонд байхгүй.
	PenaltyPer float64 `json:"penalty_per,omitempty"`
	PenaltyMax float64 `json:"penalty_max,omitempty"`
}

// Анхааруулгын хасалтын анхдагч дүрэм: анхааруулга бүрт −2%, нийтдээ −20%-иас ихгүй.
const (
	JournalPenaltyPer = 2.0
	JournalPenaltyMax = 20.0
)

// PenaltyRule — хүчинтэй хасалтын дүрэм (тохиргоогүй бол анхдагч).
func (c *JournalConfig) PenaltyRule() (per, maxPct float64) {
	per, maxPct = JournalPenaltyPer, JournalPenaltyMax
	if c != nil && c.PenaltyPer > 0 {
		per = c.PenaltyPer
	}
	if c != nil && c.PenaltyMax > 0 {
		maxPct = c.PenaltyMax
	}
	return per, maxPct
}

// JournalMaxMetrics — тохиргоонд орох платформын хэмжүүрийн дээд тоо.
const JournalMaxMetrics = 32

// JournalMetric — платформын нэг хэмжүүрийн баганын тохиргоо.
type JournalMetric struct {
	ID    string `json:"id"`
	Show  bool   `json:"show"`
	Count bool   `json:"count"`         // нийт дүнд тооцох (зөвхөн оноон хэмжүүр)
	Cat   string `json:"cat,omitempty"` // weighted аргад орох ангилал; "" = анхдагч (JournalMetricDefaultCat)
}

// journalMetrics — платформын хэмжүүрийн ID-ууд (харуулах дарааллаар) ба дүнд тооцож болох (оноон) эсэх.
// Нэр, тайлбар нь httpapi/measure.go-д (metricDefs).
var journalMetrics = []struct {
	id    string
	score bool
}{
	{"learn", true}, {"collab", true}, {"activity", true}, {"attention", true}, {"understanding", true}, {"application", true},
	{"outcome", true}, {"self_regulation", true}, {"reflection", true},
	{"completion", true}, {"worktime", true}, {"hours", false}, {"finish_days", false}, {"penalty", true},
	{"regularity", false}, {"streak", false}, {"days", false}, {"integrity", false}, {"violations", false},
}

// JournalMetricIDs — бүх хэмжүүрийн ID харуулах дарааллаар.
func JournalMetricIDs() []string {
	out := make([]string, len(journalMetrics))
	for i, m := range journalMetrics {
		out[i] = m.id
	}
	return out
}

// JournalMetricKind — хэмжүүр танигдсан эсэх ба оноон (дүнд тооцож болох) эсэх.
func JournalMetricKind(id string) (score, ok bool) {
	for _, m := range journalMetrics {
		if m.id == id {
			return m.score, true
		}
	}
	return false, false
}

// JournalMetricDefaultCat — хэмжүүрийн анхдагч ангилал: хамтын ажиллагаа — "collab", бусад — "learn".
func JournalMetricDefaultCat(id string) string {
	if id == "collab" {
		return "collab"
	}
	return "learn"
}

// EffectiveMetrics — хүчинтэй хэмжүүрийн жагсаалт: тохиргоогүй эсвэл Metrics nil бол анхдагч («Суралцахуйн оноо»,
// «Хамтын ажиллагаа» харагдана, юу ч тооцогдохгүй); nil биш бол жагсаалт өөрөө (ороогүй нь нуугдсан).
func (c *JournalConfig) EffectiveMetrics() []JournalMetric {
	if c == nil || c.Metrics == nil {
		return []JournalMetric{{ID: "learn", Show: true}, {ID: "collab", Show: true}}
	}
	return c.Metrics
}

// MetricCat — тооцох хэмжүүрийн ангилал (сонгоогүй бол анхдагч).
func (m JournalMetric) MetricCat() string {
	if m.Cat != "" {
		return m.Cat
	}
	return JournalMetricDefaultCat(m.ID)
}

// JournalCat — дүнгийн ангилал ба жин.
type JournalCat struct {
	ID   string  `json:"id"`
	Name string  `json:"name"`
	W    float64 `json:"w"` // 0–100 (нийлбэр 100 байх албагүй — харьцаагаар)
}

// JournalCol — гар багана. ID нь "c_<NewID>"; журналын нүдний col_id-тай ижил.
type JournalCol struct {
	ID      string  `json:"id"`
	Title   string  `json:"title"`
	Short   string  `json:"short"`
	Kind    string  `json:"kind"`  // num | pass
	Max     float64 `json:"max"`   // 1–1000 (pass: 1)
	Cat     string  `json:"cat"`   // ангиллын ID эсвэл ""
	After   string  `json:"after"` // энэ хичээлийн дараа (""/олдохгүй бол төгсгөлд)
	Date    string  `json:"date"`  // YYYY-MM-DD эсвэл ""
	Deleted bool    `json:"deleted"`
}

// JournalScale — дүнгийн хуваарь. Preset нь custom биш бол Bands хоосон байж болно (httpapi бэлэн загварыг хэрэглэнэ).
type JournalScale struct {
	Preset string        `json:"preset"`
	Bands  []JournalBand `json:"bands,omitempty"` // Min-ээр буурах дарааллаар, сүүлийнх нь 0
}

// JournalBand — хуваарийн нэг шат: хувь ≥ Min бол Label (ба GPA).
type JournalBand struct {
	Min   float64 `json:"min"`
	Label string  `json:"label"`
	GPA   float64 `json:"gpa"`
}

// JournalConfigError — тохиргооны алдаа (хэрэглэгчид харуулах монгол мессеж). httpapi үүнийг 400 болгоно.
type JournalConfigError struct {
	Field string // ж: "cols[3].max"
	Msg   string
}

func (e *JournalConfigError) Error() string { return e.Msg }

func cfgErr(field, msg string) error { return &JournalConfigError{Field: field, Msg: msg} }

func finite(x float64) bool { return !math.IsNaN(x) && !math.IsInf(x, 0) }

// maxDecimals — x нь n-ээс ихгүй орны бутархайтай.
func maxDecimals(x float64, n int) bool {
	p := math.Pow10(n)
	return math.Abs(x*p-math.Round(x*p)) < 1e-6
}

// cfgText — нэр (хоосон зайг тайрсан): хоосон эсэх, урт, удирдах тэмдэгт.
func cfgText(s *string, limit int, allowEmpty bool) bool {
	*s = strings.TrimSpace(*s)
	if !utf8.ValidString(*s) || utf8.RuneCountInString(*s) > limit || (!allowEmpty && *s == "") {
		return false
	}
	return !strings.ContainsFunc(*s, unicode.IsControl)
}

// cfgID — ангиллын ID: 1–32 латин жижиг үсэг, тоо, "_", "-".
func cfgID(s string) bool {
	if s == "" || len(s) > 32 {
		return false
	}
	for _, r := range s {
		if !(r >= 'a' && r <= 'z' || r >= '0' && r <= '9' || r == '_' || r == '-') {
			return false
		}
	}
	return true
}

// colID — гар баганын ID: "c_" + 1–32 латин жижиг үсэг/тоо.
func colID(s string) bool {
	rest, ok := strings.CutPrefix(s, "c_")
	if !ok || rest == "" || len(rest) > 32 {
		return false
	}
	for _, r := range rest {
		if !(r >= 'a' && r <= 'z' || r >= '0' && r <= '9') {
			return false
		}
	}
	return true
}

// refID — хичээлийн ID (lesson_cat-ийн түлхүүр, col.after): 1–64 байт, хоосон зай, удирдах тэмдэгтгүй.
func refID(s string) bool {
	return s != "" && len(s) <= journalIDMax && utf8.ValidString(s) &&
		!strings.ContainsFunc(s, func(r rune) bool { return unicode.IsSpace(r) || unicode.IsControl(r) })
}

// Validate — тохиргоог шалгаж, анхдагч утгаар нөхнө (байранд нь): v 0→1, mode ""→avg, out_of 0→100, missing ""→zero,
// scale.preset ""→pct, col.kind ""→num, pass баганын max 0→1, nil жагсаалт/map → хоосон, нэрсийн хоосон зайг тайрна.
// Дахин дуудахад өөрчлөлтгүй (idempotent). Алдаа нь *JournalConfigError.
func (c *JournalConfig) Validate() error {
	if c == nil {
		return cfgErr("config", "тохиргоо хоосон байна")
	}
	if c.V == 0 {
		c.V = JournalConfigVersion
	}
	if c.V != JournalConfigVersion {
		return cfgErr("v", "тохиргооны хувилбар танигдсангүй")
	}
	switch c.Mode {
	case "":
		c.Mode = JournalModeAvg
	case JournalModeAvg, JournalModeWeighted:
	default:
		return cfgErr("mode", "тооцох арга буруу байна")
	}
	if c.OutOf == 0 {
		c.OutOf = 100
	}
	if !finite(c.OutOf) || c.OutOf <= 0 || c.OutOf > 100 || !maxDecimals(c.OutOf, 1) {
		return cfgErr("out_of", "нэгдсэн хувь 0-ээс их, 100-аас ихгүй, нэг орноос ихгүй бутархайтай байх ёстой")
	}

	if len(c.Cats) > JournalMaxCats {
		return cfgErr("cats", "ангилал 12-оос олон байж болохгүй")
	}
	if c.Cats == nil {
		c.Cats = []JournalCat{}
	}
	cats := map[string]bool{}
	for i := range c.Cats {
		k := &c.Cats[i]
		if !cfgID(k.ID) || cats[k.ID] {
			return cfgErr("cats", "ангиллын дугаар буруу эсвэл давхардсан байна")
		}
		cats[k.ID] = true
		if !cfgText(&k.Name, JournalTitleMax, false) {
			return cfgErr("cats", "ангиллын нэр хоосон эсвэл 40 тэмдэгтээс урт байна")
		}
		if !finite(k.W) || k.W < 0 || k.W > 100 {
			return cfgErr("cats", "ангиллын жин 0–100 байх ёстой")
		}
	}

	if c.LessonCat == nil {
		c.LessonCat = map[string]string{}
	}
	for lid, cat := range c.LessonCat {
		if !refID(lid) {
			return cfgErr("lesson_cat", "хичээлийн дугаар буруу байна")
		}
		if cat != "" && !cats[cat] {
			return cfgErr("lesson_cat", "хичээлд олдохгүй ангилал оноосон байна")
		}
	}

	if c.Cols == nil {
		c.Cols = []JournalCol{}
	}
	cols, live, dead := map[string]bool{}, 0, 0
	for i := range c.Cols {
		col := &c.Cols[i]
		if !colID(col.ID) || cols[col.ID] {
			return cfgErr("cols", "баганын дугаар буруу эсвэл давхардсан байна")
		}
		cols[col.ID] = true
		if col.Deleted {
			dead++
		} else {
			live++
		}
		if !cfgText(&col.Title, JournalTitleMax, false) {
			return cfgErr("cols", "баганын нэр хоосон эсвэл 40 тэмдэгтээс урт байна")
		}
		if !cfgText(&col.Short, JournalShortMax, true) {
			return cfgErr("cols", "баганын товч нэр 8 тэмдэгтээс урт байна")
		}
		switch col.Kind {
		case "":
			col.Kind = JournalColNum
		case JournalColNum:
		case JournalColPass:
			if col.Max == 0 {
				col.Max = 1
			}
		default:
			return cfgErr("cols", "баганын төрөл буруу байна")
		}
		if !finite(col.Max) || col.Max < 1 || col.Max > JournalColMaxMax || !maxDecimals(col.Max, 2) {
			return cfgErr("cols", "дээд оноо 1–1000 байх ёстой")
		}
		if col.Cat != "" && !cats[col.Cat] {
			return cfgErr("cols", "баганад олдохгүй ангилал оноосон байна")
		}
		if col.After != "" && !refID(col.After) {
			return cfgErr("cols", "баганын байрлал буруу байна")
		}
		if col.Date != "" {
			if _, err := time.Parse(time.DateOnly, col.Date); err != nil {
				return cfgErr("cols", "баганын огноо буруу байна")
			}
		}
	}
	if live > JournalMaxCols {
		return cfgErr("cols", "гар багана 100-аас олон байж болохгүй")
	}
	if dead > JournalMaxColsDeleted {
		return cfgErr("cols", "устгасан багана хэт олон байна")
	}

	switch c.Scale.Preset {
	case "":
		c.Scale.Preset = JournalScalePct
	case JournalScalePct, JournalScaleMN, JournalScaleAF, JournalScalePass, JournalScaleCustom:
	default:
		return cfgErr("scale", "дүнгийн хуваарь буруу байна")
	}
	if c.Scale.Preset == JournalScaleCustom && len(c.Scale.Bands) == 0 {
		return cfgErr("scale", "өөрийн хуваарьт дор хаяж нэг шат хэрэгтэй")
	}
	if len(c.Scale.Bands) > JournalMaxBands {
		return cfgErr("scale", "хуваарийн шат 20-оос олон байж болохгүй")
	}
	for i := range c.Scale.Bands {
		b := &c.Scale.Bands[i]
		if !finite(b.Min) || b.Min < 0 || b.Min > 100 || (i > 0 && b.Min >= c.Scale.Bands[i-1].Min) {
			return cfgErr("scale", "хуваарийн босго 100-аас 0 хүртэл буурах дарааллаар байх ёстой")
		}
		if !cfgText(&b.Label, JournalBandLabelMax, false) {
			return cfgErr("scale", "хуваарийн нэр хоосон эсвэл хэт урт байна")
		}
		if !finite(b.GPA) || b.GPA < 0 || b.GPA > 10 {
			return cfgErr("scale", "голч дүн 0–10 байх ёстой")
		}
	}
	if n := len(c.Scale.Bands); n > 0 && c.Scale.Bands[n-1].Min != 0 {
		return cfgErr("scale", "хуваарийн сүүлийн шат 0-ээс эхлэх ёстой")
	}

	if len(c.Metrics) > JournalMaxMetrics {
		return cfgErr("metrics", "платформын хэмжүүр хэт олон байна")
	}
	if len(c.Metrics) == 0 {
		c.Metrics = nil // хоосон жагсаалт = анхдагч (JSON-д бичигдэхгүй)
	}
	mseen := map[string]bool{}
	for i := range c.Metrics {
		mt := &c.Metrics[i]
		score, ok := JournalMetricKind(mt.ID)
		if !ok {
			return cfgErr("metrics", "платформын хэмжүүр танигдсангүй")
		}
		if mseen[mt.ID] {
			return cfgErr("metrics", "платформын хэмжүүр давхардсан байна")
		}
		mseen[mt.ID] = true
		if mt.Count && !score {
			return cfgErr("metrics", "энэ хэмжүүрийг нийт дүнд тооцох боломжгүй — зөвхөн мэдээллийн зориулалттай")
		}
		if mt.Cat != "" && !cats[mt.Cat] {
			return cfgErr("metrics", "хэмжүүрт олдохгүй ангилал оноосон байна")
		}
	}

	if !finite(c.PenaltyPer) || c.PenaltyPer < 0 || c.PenaltyPer > 50 {
		return cfgErr("penalty_per", "анхааруулга бүрийн хасалт 0–50% байх ёстой")
	}
	if !finite(c.PenaltyMax) || c.PenaltyMax < 0 || c.PenaltyMax > 100 {
		return cfgErr("penalty_max", "хасалтын дээд хязгаар 0–100% байх ёстой")
	}
	if !finite(c.Pass) || c.Pass < 0 || c.Pass > 100 {
		return cfgErr("pass", "тэнцэх босго 0–100 байх ёстой")
	}
	switch c.Missing {
	case "":
		c.Missing = JournalMissingZero
	case JournalMissingSkip, JournalMissingZeroDue, JournalMissingZero:
	default:
		return cfgErr("missing", "хоосон дүнгийн тооцоо буруу байна")
	}
	if c.Round < 0 || c.Round > 2 {
		return cfgErr("round", "бутархайн орон 0–2 байх ёстой")
	}
	if b, err := json.Marshal(c); err != nil || len(b) > JournalConfigMaxBytes {
		return cfgErr("config", "тохиргоо хэт том байна")
	}
	return nil
}

// Clone — гүн хуулбар (кэшэлсэн тохиргоог дуудагч өөрчилсөн ч хөндөгдөхгүй).
func (c *JournalConfig) Clone() *JournalConfig {
	if c == nil {
		return nil
	}
	out := *c
	if c.Cats != nil {
		out.Cats = append([]JournalCat{}, c.Cats...)
	}
	if c.Cols != nil {
		out.Cols = append([]JournalCol{}, c.Cols...)
	}
	if c.LessonCat != nil {
		out.LessonCat = make(map[string]string, len(c.LessonCat))
		for k, v := range c.LessonCat {
			out.LessonCat[k] = v
		}
	}
	if c.Scale.Bands != nil {
		out.Scale.Bands = append([]JournalBand{}, c.Scale.Bands...)
	}
	if c.Metrics != nil {
		out.Metrics = append([]JournalMetric{}, c.Metrics...)
	}
	return &out
}

// encodeJournalConfig — шалгаад (Validate, байранд нь нөхнө) хадгалах JSON.
func encodeJournalConfig(c *JournalConfig) ([]byte, error) {
	if err := c.Validate(); err != nil {
		return nil, err
	}
	return json.Marshal(c)
}

// decodeJournalConfig — хадгалсан JSON-оос (хоосон бол nil).
func decodeJournalConfig(data []byte) (*JournalConfig, error) {
	if len(data) == 0 {
		return nil, nil
	}
	var c JournalConfig
	if err := json.Unmarshal(data, &c); err != nil {
		return nil, err
	}
	if c.Cats == nil {
		c.Cats = []JournalCat{}
	}
	if c.Cols == nil {
		c.Cols = []JournalCol{}
	}
	if c.LessonCat == nil {
		c.LessonCat = map[string]string{}
	}
	return &c, nil
}
