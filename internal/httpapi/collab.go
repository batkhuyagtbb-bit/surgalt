package httpapi

import (
	"math"
	"slices"
	"sort"
)

// ---- «Хамтын ажиллагааны дүн» — цэвэр загвар (өгөгдлийн сангүй; эх өгөгдөл нь collab_sources.go) ----
//
// 0–100 нийлмэл оноо, таван дэд хэмжүүрээс (жин): Оролцоо 20, Хувь нэмэр 20, Харилцаа ба харилцан дэмжлэг 20, Найзуудын
// үнэлгээ 30 (үнэлэгчийн жин 3-аас бага бол жин нь пропорциональ буурна), Үнэлэгчийн хариуцлага 10.
//
// Зарчим:
//   - Шалгуурт суурилсан зорилт (sat(x, T) = min(1, x/T)), ангийн доторх эрэмбэ биш — найзаа доош үнэлж өөрийгөө өсгөх
//     боломжгүй. Ангийн статистик зөвхөн үнэлэгчийн хазайлт засах, суваг ашиглагдсан эсэхийг тогтооход.
//   - Боломжийг харгалзсан тэг: үзүүлэлтэд 0 авах нь анги тэр сувгийг (самбар, чат, хэлэлцүүлэг, үнэлгээ) суралцагч
//     байх хугацаанд бодитоор ашигласан үед л; үгүй бол үзүүлэлт хасагдаж, бусдынх нь жин дахин хэвийн болно (wavg).
//   - Хамаарах жин (coverage) 40-өөс бага бол оноо −1 («Өгөгдөл хангалтгүй»); хэмжих хугацаа 7 хоногоос богино бол
//     урьдчилсан (provisional): харагдана, найдвартай байдал ≤ 30, дүнд тооцохгүй.
//   - Дутуу утга хэзээ ч тэг болохгүй.

const (
	collabWPart, collabWContrib, collabWInteract, collabWPeer, collabWRater = 20, 20, 20, 30, 10

	collabMinCoverage = 40 // үүнээс бага хамаарах жинтэй бол оноо гарахгүй
	collabMinSpanDays = 7  // үүнээс богино хугацаа — урьдчилсан

	collabOpsDay        = 20  // самбарын өдөр бүрт тооцох засварын дээд тоо (= зорилт)
	collabTeamMsgsDay   = 10  // самбарын өдөр бүрт тооцох багийн чатын мессеж
	collabVoiceUnitSec  = 12  // ярьсан 12 секунд = нэг мессеж
	collabVoiceDaySec   = 120 // самбарын өдөр бүрт тооцох ярьсан хугацаа (сек)
	collabCommentDayCap = 5   // өдөрт тооцох хэлэлцүүлгийн сэтгэгдэл
	collabTalkWeek      = 3   // долоо хоногт 3 «яриа» = дүүрэн
	collabRepliesWeek   = 1   // долоо хоногт 1 хариулт = дүүрэн
	collabUptakePeers   = 3   // 3 найзаас хариу авбал дүүрэн
	collabWeeksMin      = 2
	collabWeeksMax      = 8

	collabSessionMin    = 3   // ангийн самбарын хичээл: тэр өдөр тэр самбарт байсан суралцагчийн доод тоо
	collabEngagedMinSec = 120 // идэвхтэй хувийг тооцох самбарт байсан доод хугацаа
	collabChatUseMsgs   = 10  // бүлэг чат «ашиглагдаж байна»: тоологдох мессеж
	collabDiscUseMsgs   = 5   // хэлэлцүүлэг «ашиглагдаж байна»: суралцагчийн сэтгэгдэл
	collabUseUsers      = 3   // … ба хэдэн суралцагчаас
	collabRateTarget    = 5   // үнэлэх найзын зорилт (эсвэл анги − 1)
	collabSpreadSD      = 8   // өгсөн үнэлгээний стандарт хазайлтын зорилт
	collabReviewRunes   = 80  // даалгаврын сэтгэгдлийн уртын зорилт
	collabDepthUnits    = 8   // найдвартай байдлын «гүн»: хамтын өдөр + үнэлэгч 8 бол дүүрэн
	collabProvConfMax   = 30  // урьдчилсан үеийн найдвартай байдлын дээд хязгаар

	// Найзуудын үнэлгээний засвар (adjustPeers).
	peerAdjKappa    = 4.0  // үнэлэгчийн хазайлтын агшаалт: n/(n+κ)
	peerUniformN    = 4    // «нэг хэвийн үнэлэгч»: ийм олон хүнийг үнэлсэн …
	peerUniformSD   = 3.0  // … ба өгсөн онооны стандарт хазайлт үүнээс бага
	peerUniformW    = 0.5  // … бол жин нь хагас
	peerMutualMin   = 90.0 // харилцан өндөр үнэлгээний босго: max(90, ангийн дундаж + 15)
	peerMutualAbove = 15.0
	peerMutualGap   = 10.0 // … ба тэр оноо үнэлэгчийн бусдад өгсөн дунджаас ийм их
	peerMutualW     = 0.5
	peerWinsorN     = 4    // ийм олон үнэлэгчтэй бол захын утгыг тайрна
	peerWinsorSpan  = 25.0 // медианаас ±25
	peerFullWeight  = 3.0  // үнэлэгчийн нийт жин 3 хүрвэл найзуудын үнэлгээний жин бүрэн
)

// Түвшин (level) ба хэсгийн ID-ууд.
const (
	collabLead, collabActive, collabGrowing, collabAttention, collabNone = "lead", "active", "growing", "attention", "none"

	collabPartID, collabContribID, collabInteractID, collabPeerID, collabRaterID = "part", "contrib", "interact", "peer", "rater"

	flagMutualHigh, flagUniformRater, flagFewRaters, flagWinsorized, flagProvisional = "mutual_high", "uniform_rater", "few_raters", "winsorized", "provisional"
)

// collabPartIDs — collab_parts массивын дараалал: [Оролцоо, Хувь нэмэр, Харилцаа, Найзуудын үнэлгээ, Үнэлэгчийн хариуцлага].
var collabPartIDs = []string{collabPartID, collabContribID, collabInteractID, collabPeerID, collabRaterID}

// collabPartTitles, collabLevelLabels, collabFlagLabels — монгол нэрс (CONTRACT.md-тэй ижил; суралцагчийн хариунд, CSV-д).
var (
	collabPartTitles = map[string]string{collabPartID: "Оролцоо", collabContribID: "Хувь нэмэр", collabInteractID: "Харилцаа ба харилцан дэмжлэг",
		collabPeerID: "Найзуудын үнэлгээ", collabRaterID: "Үнэлэгчийн хариуцлага"}
	collabLevelLabels = map[string]string{collabLead: "Тэргүүлэгч", collabActive: "Идэвхтэй", collabGrowing: "Хөгжиж буй",
		collabAttention: "Анхаарах", collabNone: "Өгөгдөл хангалтгүй"}
	collabFlagLabels = map[string]string{flagMutualHigh: "Харилцан өндөр үнэлгээ", flagUniformRater: "Бүгдэд ижил оноо өгдөг",
		flagFewRaters: "Үнэлэгч цөөн", flagWinsorized: "Захын үнэлгээг тайрсан", flagProvisional: "Урьдчилсан (7 хоногоос бага)"}
	collabTips = map[string]string{
		collabPartID:     "Багийн самбарын хичээлд тогтмол орж, идэвхтэй ажиллаарай.",
		collabContribID:  "Самбар дээр өөрийн хэсгийг гүйцэтгэж, найзынхаа даалгаварт дэлгэрэнгүй сэтгэгдэл бичээрэй.",
		collabInteractID: "Ангийнхаа асуултад хариулж, санаагаа бүлэг чат, хэлэлцүүлэгт хуваалцаарай.",
		collabPeerID:     "Хамтарч ажилласан найзууд тань таныг үнэлэх тусам оноо тань бодитой болно.",
		collabRaterID:    "Хамтарч ажилласан найзуудаа шударгаар, ялгаатай үнэлээрэй.",
	}
)

const (
	msgCollabPeerFew = "Хангалттай үнэлгээ хараахан цуглаагүй"
	msgCollabNothing = "Энэ сургалтад хамтын ажиллагааг хэмжих үйл ажиллагаа алга"
)

// collabLevel — оноо → түвшин: ≥85 Тэргүүлэгч, 70–84 Идэвхтэй, 40–69 Хөгжиж буй, <40 Анхаарах, −1 Өгөгдөл хангалтгүй.
func collabLevel(score int) string {
	switch {
	case score < 0:
		return collabNone
	case score >= 85:
		return collabLead
	case score >= 70:
		return collabActive
	case score >= 40:
		return collabGrowing
	}
	return collabAttention
}

// collabConfLabel — найдвартай байдлын үг: ≥70 «Найдвартай», 40–69 «Дунд», <40 «Урьдчилсан».
func collabConfLabel(conf int) string {
	switch {
	case conf >= 70:
		return "Найдвартай"
	case conf >= 40:
		return "Дунд"
	}
	return "Урьдчилсан"
}

// collabInput — нэг суралцагчийн нэг сургалт дахь хэмжилтийн оролт (collab_sources.go бөглөнө).
type collabInput struct {
	SpanDays int // хэмжилтийн хугацаа хоногоор (тайлангийн цонх эсвэл анх харагдсанаас ангийн сүүлийн өдөр хүртэл)

	Expected, Attended int // ангийн самбарын хичээл (анх харагдсанаас хойш) ба тэдгээрээс идэвхтэй оролцсон нь
	BoardDays          int // самбар × өдөр (хэмжүүртэй)
	BoardSec           int // самбартай байсан хугацаа
	BoardActiveSec     int // зурж, бичиж, чатлаж, ярьсан хугацаа
	OpsCapped          int // Σ өдөр бүрийн min(засвар, 20)
	TeamMsgs           int // Σ самбарын өдөр бүрийн min(багийн чат, 10)
	VoiceSec           int // Σ самбарын өдөр бүрийн min(ярьсан сек, 120)

	ChatCounted    int // тоологдох бүлэг чатын мессеж
	CommentCounted int // тоологдох хэлэлцүүлгийн сэтгэгдэл
	Replies        int // найздаа хариулсан (чат + хэлэлцүүлэг)
	Uptake         int // хариу өгсөн найзуудын тоо (чат + хэлэлцүүлэг)
	CollabDays     int // хамтын ажиллагаатай өдөр (самбарт идэвхтэй, тоологдох мессеж эсвэл сэтгэгдэл)

	FbAssigned, FbDone int     // даалгаврыг бие биенээр үнэлэх: оногдсон ба үнэлсэн
	FbAvgRunes         float64 // үнэлгээний сэтгэгдлийн дундаж урт
	FbDistinct         float64 // давтагдаагүй сэтгэгдлийн хувь 0..1

	Peer    *peerAdj // найзуудын үнэлгээ (тоологдох үнэлэгчгүй бол nil эсвэл Raters = 0)
	Rated   int      // үнэлсэн ангийн найзын тоо
	RatedSD float64  // өгсөн (хосын) онооны стандарт хазайлт
}

// collabClass — сургалтын (ангийн) түвшний нөхцөл: аль суваг ашиглагдаж байна.
type collabClass struct {
	ChatInUse   bool // бүлэг чат: ≥10 тоологдох мессеж, ≥3 суралцагчаас
	DiscInUse   bool // хэлэлцүүлэг: ≥5 сэтгэгдэл, ≥3 суралцагчаас
	PeerInUse   bool // харилцан үнэлгээ: ≥3 тоологдох үнэлэгч
	SessionDays int  // ангийн самбарын хичээлийн (самбар × өдөр) тоо
	PeerReview  bool // бие биенээ үнэлэх даалгавар бий
	N           int  // ангийн суралцагчийн тоо
}

// applicable — сургалтад хэмжих хамтын үйл ажиллагаа бий эсэх.
func (c *collabClass) applicable() bool {
	return c != nil && (c.ChatInUse || c.DiscInUse || c.PeerInUse || c.SessionDays > 0 || c.PeerReview)
}

// CollabItem — хэсгийн нэг үзүүлэлт: v / of (жишээ нь 3/4 хичээл), оноо 0–100 (−1 = хамаарахгүй), жин.
type CollabItem struct {
	ID    string  `json:"id"`
	V     float64 `json:"v"`
	Of    float64 `json:"of"`
	Score int     `json:"score"`
	W     int     `json:"w"`
}

// CollabPart — дэд хэмжүүр: оноо 0–100 (−1 = хамаарахгүй), нэрлэсэн жин, хүчинтэй жин (eff_w), үзүүлэлтүүд.
type CollabPart struct {
	ID    string       `json:"id"`
	Score int          `json:"score"`
	W     int          `json:"w"`
	EffW  float64      `json:"eff_w"`
	Items []CollabItem `json:"items"`

	val float64 // бүхэлчлээгүй утга 0..1 (нийлмэл оноонд)
	ok  bool
}

// CollabResult — нэг суралцагчийн задаргаа (зөвхөн багшид; суралцагчид studentCollab).
type CollabResult struct {
	V           int          `json:"v"`
	Score       int          `json:"score"` // 0–100, −1 = өгөгдөл хангалтгүй
	Level       string       `json:"level"`
	Confidence  int          `json:"confidence"`
	Coverage    int          `json:"coverage"` // хамаарах жингийн нийлбэр 0–100
	Days        int          `json:"days"`     // хамтын ажиллагаатай өдөр
	Raters      int          `json:"raters"`   // тоологдох үнэлэгч
	PeerRaw     int          `json:"peer_raw"` // засваргүй (Bayes) рейтинг, −1 = алга
	Provisional bool         `json:"provisional"`
	Applicable  bool         `json:"applicable"` // сургалтад хэмжих үйл ажиллагаа бий эсэх
	Flags       []string     `json:"flags"`
	Parts       []CollabPart `json:"parts"`
	// Courses — хэд хэдэн сургалтын дундаж бол сургалтын тоо (нэг сургалтад алга; үзүүлэлтүүд хоосон).
	Courses int `json:"courses,omitempty"`

	weeks int
	// basis — харилцан үнэлгээнээс БУСАД суваг (самбарын хичээл, бүлэг чат, хэлэлцүүлэг, бие биенээ үнэлэх даалгавар)
	// сургалтад хэмжигдэж байгаа эсэх. Суралцагчийн картад Applicable-ийг шууд (live) үнэлэгчийн тоогоор биш, үүгээр
	// эсвэл snapshot-ийн үнэлгээгээр тогтооно (studentCollab) — өнөөдрийн үнэлгээ картыг «нээж» чадахгүй.
	basis bool
}

// collabEmptyParts — таван хэсэг, бүгд хамаарахгүй (мөргүй суралцагчийн картад).
func collabEmptyParts() []CollabPart {
	weights := []int{collabWPart, collabWContrib, collabWInteract, collabWPeer, collabWRater}
	out := make([]CollabPart, len(collabPartIDs))
	for i, id := range collabPartIDs {
		out[i] = CollabPart{ID: id, Score: -1, W: weights[i], Items: []CollabItem{}}
	}
	return out
}

func sat(x, target float64) float64 {
	if target <= 0 {
		return 0
	}
	return math.Max(0, math.Min(1, x/target))
}

func round1(x float64) float64 { return math.Round(x*10) / 10 }

// collabWeeks — clamp(ceil(хоног / 7), 2, 8).
func collabWeeks(spanDays int) int {
	return max(collabWeeksMin, min(collabWeeksMax, (max(spanDays, 0)+6)/7))
}

// collabPartOf — үзүүлэлтүүдээс хэсэг: хамаарах үзүүлэлтүүдийн жигнэсэн дундаж (жинг дахин хэвийн болгоно).
func collabPartOf(id string, w int, items ...collabItemIn) CollabPart {
	p := CollabPart{ID: id, Score: -1, W: w, Items: make([]CollabItem, 0, len(items))}
	parts := make([]dimPart, 0, len(items))
	for _, it := range items {
		ci := CollabItem{ID: it.id, V: round1(it.v), Of: round1(it.of), Score: -1, W: it.w}
		if it.ok {
			ci.Score = int(math.Round(100 * it.val))
		}
		p.Items = append(p.Items, ci)
		parts = append(parts, dimPart{v: it.val, w: float64(it.w), ok: it.ok})
	}
	if v, ok := wavg(parts...); ok {
		p.val, p.ok, p.Score, p.EffW = v, true, int(math.Round(100*v)), float64(w)
	}
	return p
}

// collabItemIn — үзүүлэлтийн тооцооны оролт: val 0..1, харуулах v/of.
type collabItemIn struct {
	id    string
	v, of float64
	val   float64
	w     int
	ok    bool
}

// scoreCollab — оролтоос задаргаа, нийлмэл оноо, түвшин, найдвартай байдал.
//
//	effW_k   = w_k × ok_k                (найзуудын үнэлгээ: × min(1, W_i / 3))
//	coverage = Σ effW_k
//	score    = round(Σ effW_k × part_k / coverage), coverage ≥ 40 үед; эс бөгөөс −1
//	depth    = min(1, (хамтын өдөр + үнэлэгч) / 8)
//	confidence = round(0.6 × coverage + 40 × depth)   (урьдчилсан бол ≤ 30)
func scoreCollab(in *collabInput, cls *collabClass) CollabResult {
	res := CollabResult{V: 1, Score: -1, Level: collabNone, PeerRaw: -1, Flags: []string{}, Applicable: cls.applicable()}
	if in == nil {
		in = &collabInput{}
	}
	if cls == nil {
		cls = &collabClass{}
	}
	res.basis = cls.ChatInUse || cls.DiscInUse || cls.SessionDays > 0 || cls.PeerReview
	weeks := collabWeeks(in.SpanDays)
	res.weeks = weeks
	wk := float64(weeks)
	talkOn := cls.ChatInUse || cls.DiscInUse
	boardOn := in.BoardDays > 0 || in.Expected >= 1
	// Оролцоо.
	sessions := collabItemIn{id: "sessions", v: float64(in.Attended), of: float64(in.Expected), w: 40, ok: in.Expected >= 1}
	if sessions.ok {
		sessions.val = sat(float64(in.Attended), float64(in.Expected))
	}
	engaged := collabItemIn{id: "engaged", v: float64(in.BoardActiveSec), of: float64(in.BoardSec), w: 25, ok: in.BoardSec >= collabEngagedMinSec}
	if engaged.ok {
		engaged.val = sat(float64(in.BoardActiveSec), float64(in.BoardSec))
	}
	days := collabItemIn{id: "days", v: float64(in.CollabDays), of: wk, w: 35, ok: talkOn || boardOn, val: sat(float64(in.CollabDays), wk)}
	// Хувь нэмэр.
	opsOf := float64(collabOpsDay * max(in.BoardDays, in.Expected))
	ops := collabItemIn{id: "ops", v: float64(in.OpsCapped), of: opsOf, w: 50, ok: boardOn, val: sat(float64(in.OpsCapped), opsOf)}
	fb := collabItemIn{id: "feedback", v: float64(in.FbDone), of: float64(in.FbAssigned), w: 50, ok: in.FbAssigned >= 1}
	if fb.ok {
		fb.val = sat(float64(in.FbDone), float64(in.FbAssigned)) * (0.5 + 0.5*sat(in.FbAvgRunes, collabReviewRunes)) * math.Max(0, math.Min(1, in.FbDistinct))
	}
	// Харилцаа ба харилцан дэмжлэг.
	talkN := float64(in.TeamMsgs) + float64(in.VoiceSec)/collabVoiceUnitSec + float64(in.ChatCounted) + float64(in.CommentCounted)
	talk := collabItemIn{id: "talk", v: talkN, of: collabTalkWeek * wk, w: 45, ok: talkOn || boardOn, val: sat(talkN, collabTalkWeek*wk)}
	replies := collabItemIn{id: "replies", v: float64(in.Replies), of: collabRepliesWeek * wk, w: 30, ok: talkOn, val: sat(float64(in.Replies), collabRepliesWeek*wk)}
	uptake := collabItemIn{id: "uptake", v: float64(in.Uptake), of: collabUptakePeers, w: 25, ok: talkOn, val: sat(float64(in.Uptake), collabUptakePeers)}
	// Үнэлэгчийн хариуцлага (харилцан үнэлгээ ашиглагдаж буй ангид л).
	rateOf := float64(max(1, min(cls.N-1, collabRateTarget)))
	cover := collabItemIn{id: "coverage", v: float64(in.Rated), of: rateOf, w: 60, ok: cls.PeerInUse, val: sat(float64(in.Rated), rateOf)}
	spread := collabItemIn{id: "spread", v: in.RatedSD, of: collabSpreadSD, w: 40, ok: cls.PeerInUse && in.Rated >= 3, val: sat(in.RatedSD, collabSpreadSD)}

	res.Parts = []CollabPart{
		collabPartOf(collabPartID, collabWPart, sessions, engaged, days),
		collabPartOf(collabContribID, collabWContrib, ops, fb),
		collabPartOf(collabInteractID, collabWInteract, talk, replies, uptake),
		{ID: collabPeerID, Score: -1, W: collabWPeer, Items: []CollabItem{}},
		collabPartOf(collabRaterID, collabWRater, cover, spread),
	}
	// Найзуудын үнэлгээ: засварласан рейтинг R_i; жин нь үнэлэгчийн нийт жингээр (W_i / 3) хязгаарлагдана.
	if pa := in.Peer; pa != nil {
		res.Flags = append(res.Flags, pa.Flags...)
		if pa.Raters > 0 {
			res.Raters = pa.Raters
			if pa.Raw >= 0 {
				res.PeerRaw = int(math.Round(pa.Raw))
			}
		}
		if pa.Raters > 0 && pa.W > 0 {
			p := &res.Parts[3]
			p.val, p.ok = math.Max(0, math.Min(1, pa.R/100)), true
			p.Score = int(math.Round(100 * p.val))
			p.EffW = round1(collabWPeer * math.Min(1, pa.W/peerFullWeight))
		}
	}
	res.Days = in.CollabDays
	if !res.Applicable {
		for i := range res.Parts { // хэмжих зүйлгүй сургалт: бүгд «—»
			res.Parts[i].Score, res.Parts[i].EffW, res.Parts[i].ok = -1, 0, false
			for j := range res.Parts[i].Items {
				res.Parts[i].Items[j].Score = -1
			}
		}
		return res
	}
	var cov, sum float64
	for i := range res.Parts {
		p := &res.Parts[i]
		if !p.ok {
			continue
		}
		w := float64(p.W)
		if p.ID == collabPeerID {
			w = collabWPeer * math.Min(1, in.Peer.W/peerFullWeight)
		}
		cov += w
		sum += w * p.val
	}
	res.Coverage = int(math.Round(cov))
	if cov >= collabMinCoverage-1e-9 {
		res.Score = max(0, min(100, int(math.Round(100*sum/cov))))
	}
	res.Level = collabLevel(res.Score)
	depth := math.Min(1, float64(in.CollabDays+res.Raters)/collabDepthUnits)
	res.Confidence = int(math.Round(0.6*cov + 40*depth))
	if in.SpanDays < collabMinSpanDays {
		res.Provisional = true
		res.Confidence = min(res.Confidence, collabProvConfMax)
		res.Flags = append(res.Flags, flagProvisional)
	}
	return res
}

// partScores — [Оролцоо, Хувь нэмэр, Харилцаа, Найзуудын үнэлгээ, Үнэлэгчийн хариуцлага], −1 = хамаарахгүй.
func (r *CollabResult) partScores() []int {
	out := []int{-1, -1, -1, -1, -1}
	if r == nil {
		return out
	}
	for i := range r.Parts {
		if i < len(out) {
			out[i] = r.Parts[i].Score
		}
	}
	return out
}

// graded — дүнд тооцож болох эсэх: оноотой, урьдчилсан биш.
func (r *CollabResult) graded() bool { return r != nil && r.Score >= 0 && !r.Provisional }

// mergeCollab — хэд хэдэн сургалтын задаргааг нэг болгоно: оноо, хэсгүүд, найдвартай байдал — байгаа утгуудын дундаж;
// үзүүлэлтүүд (items) орохгүй. Нэг л сургалт бол тэр нь өөрөө.
func mergeCollab(rs []*CollabResult) *CollabResult {
	switch len(rs) {
	case 0:
		return nil
	case 1:
		return rs[0]
	}
	out := &CollabResult{V: 1, Score: -1, PeerRaw: -1, Flags: []string{}, Courses: len(rs), Provisional: true}
	avg := func(vals []float64) (float64, bool) {
		if len(vals) == 0 {
			return 0, false
		}
		s := 0.0
		for _, v := range vals {
			s += v
		}
		return s / float64(len(vals)), true
	}
	var scores, confs, covs, raws []float64
	partVals := make([][]float64, len(collabPartIDs))
	partW := make([][]float64, len(collabPartIDs))
	for _, r := range rs {
		out.Applicable = out.Applicable || r.Applicable
		out.basis = out.basis || r.basis
		out.Days += r.Days
		out.Raters = max(out.Raters, r.Raters)
		for _, f := range r.Flags {
			if f != flagProvisional && !slices.Contains(out.Flags, f) {
				out.Flags = append(out.Flags, f)
			}
		}
		if r.PeerRaw >= 0 {
			raws = append(raws, float64(r.PeerRaw))
		}
		if r.Score < 0 {
			continue
		}
		out.Provisional = out.Provisional && r.Provisional
		scores, confs, covs = append(scores, float64(r.Score)), append(confs, float64(r.Confidence)), append(covs, float64(r.Coverage))
		for i := range r.Parts {
			if i < len(partVals) && r.Parts[i].ok {
				partVals[i] = append(partVals[i], r.Parts[i].val)
				partW[i] = append(partW[i], r.Parts[i].EffW)
			}
		}
	}
	weights := []int{collabWPart, collabWContrib, collabWInteract, collabWPeer, collabWRater}
	out.Parts = make([]CollabPart, len(collabPartIDs))
	for i, id := range collabPartIDs {
		p := CollabPart{ID: id, Score: -1, W: weights[i], Items: []CollabItem{}}
		if v, ok := avg(partVals[i]); ok {
			w, _ := avg(partW[i])
			p.val, p.ok, p.Score, p.EffW = v, true, int(math.Round(100*v)), round1(w)
		}
		out.Parts[i] = p
	}
	if v, ok := avg(scores); ok {
		out.Score = int(math.Round(v))
		c, _ := avg(confs)
		cv, _ := avg(covs)
		out.Confidence, out.Coverage = int(math.Round(c)), int(math.Round(cv))
	} else {
		out.Provisional = false
	}
	if v, ok := avg(raws); ok {
		out.PeerRaw = int(math.Round(v))
	}
	if out.Provisional {
		out.Flags = append(out.Flags, flagProvisional)
	}
	out.Level = collabLevel(out.Score)
	return out
}

// ---- найзуудын үнэлгээний засвар ----

// peerAdj — нэг суралцагчийн засварласан найзуудын үнэлгээ.
type peerAdj struct {
	R      float64  // засварласан рейтинг 0–100 (Raters = 0 бол утгагүй)
	W      float64  // үнэлэгчдийн жингийн нийлбэр (Σ ω)
	Raters int      // тоологдох үнэлэгчийн тоо
	Raw    float64  // засваргүй Bayes рейтинг (−1 = алга)
	Flags  []string // зөвхөн багшид: mutual_high, uniform_rater, few_raters, winsorized
}

// median — эрэмбэлсэн хуулбарын голч (тэгш тоотой бол дунд хоёрын дундаж).
func median(vals []float64) float64 {
	if len(vals) == 0 {
		return 0
	}
	s := slices.Clone(vals)
	sort.Float64s(s)
	if n := len(s); n%2 == 1 {
		return s[n/2]
	} else {
		return (s[n/2-1] + s[n/2]) / 2
	}
}

// winsorize — peerWinsorN+ утгатай бол тус бүрийг [медиан − 25, медиан + 25]-д тайрна; тайрсан эсэхийг буцаана.
func winsorize(vals []float64) ([]float64, bool) {
	out := slices.Clone(vals)
	if len(out) < peerWinsorN {
		return out, false
	}
	md, cut := median(out), false
	for i, v := range out {
		if c := math.Max(md-peerWinsorSpan, math.Min(md+peerWinsorSpan, v)); c != v {
			out[i], cut = c, true
		}
	}
	return out, cut
}

// sdOf — олонлогийн (population) стандарт хазайлт.
func sdOf(vals []float64) float64 {
	if len(vals) == 0 {
		return 0
	}
	m := 0.0
	for _, v := range vals {
		m += v
	}
	m /= float64(len(vals))
	ss := 0.0
	for _, v := range vals {
		ss += (v - m) * (v - m)
	}
	return math.Sqrt(ss / float64(len(vals)))
}

// adjustPeers — үнэлэгчийн хазайлтыг зассан рейтинг (тоологдох хосуудаар; peerBook нь анги доторх, өөрийгөө үнэлээгүй,
// хос бүрт нэг оноо s_ji = тэр үнэлэгчийн тэр хүнд өгсөн үнэлгээнүүдийн дундаж гэдгийг хангасан):
//
//	μ     = бүх хосын дундаж (байхгүй бол 70)
//	b_j   = n_j / (n_j + 4) × (m_j − μ)                       // агшаасан зөөлөн/хатуу хандлага
//	a_ji  = clamp(s_ji − b_j, 0, 100)
//	ω_ji  = 1 × 0.5 (n_j ≥ 4 ба sd_j < 3: нэг хэвийн үнэлэгч) × 0.5 (харилцан өндөр үнэлгээ)
//	үнэлэгдэгч ≥ 4 үнэлэгчтэй бол a_ji ← clamp(a_ji, медиан − 25, медиан + 25)
//	W_i   = Σ ω_ji;  μ_adj = бүх a_ji-ийн дундаж
//	R_i   = (Σ ω_ji × a_ji + 3 × μ_adj) / (W_i + 3)
//
// Харилцан өндөр (j → i): хоёр чиглэл хоёулаа байгаа, хоёр оноо ≥ max(90, μ + 15), мөн n_j < 3 эсвэл s_ji нь j-ийн бусдад
// өгсөн дунджаас ≥ 10 их. Үнэхээр хүчтэй ангид (μ > 85) босго 100-аас давж, хэн ч тэмдэглэгдэхгүй.
//
// Хариу: үнэлгээ авсан эсвэл нэг хэвийн үнэлэгч гэж тэмдэглэгдсэн суралцагч бүр. Багшийн самбар, анхааруулга түүхий
// оноогоороо хэвээр.
func adjustPeers(b *peerBook) map[string]peerAdj {
	out := map[string]peerAdj{}
	if b == nil {
		return out
	}
	type rating struct {
		rater, ratee string
		s, a, w      float64
	}
	var all []*rating
	byRatee := map[string][]*rating{}
	given := map[string][]float64{}  // үнэлэгч → өгсөн (тоологдох) хосын оноонууд
	score := map[[2]string]float64{} // {үнэлэгч, үнэлэгдэгч} → оноо
	ratees := make([]string, 0, len(b.pairs))
	for ratee := range b.pairs {
		ratees = append(ratees, ratee)
	}
	sort.Strings(ratees) // тогтвортой дараалал (хөвөгч таслалын нийлбэр давтагдахуйц)
	for _, ratee := range ratees {
		ps := slices.Clone(b.pairs[ratee])
		sort.Slice(ps, func(i, j int) bool { return ps[i].rater < ps[j].rater })
		for _, pp := range ps {
			if !pp.counted || pp.n == 0 {
				continue
			}
			r := &rating{rater: pp.rater, ratee: ratee, s: pp.score(), w: 1}
			all = append(all, r)
			byRatee[ratee] = append(byRatee[ratee], r)
			given[pp.rater] = append(given[pp.rater], r.s)
			score[[2]string{pp.rater, ratee}] = r.s
		}
	}
	if len(all) == 0 {
		return out
	}
	mu := b.classAvg()
	type raterStat struct {
		n       int
		sum     float64
		bias    float64
		uniform bool
	}
	raters := map[string]*raterStat{}
	for j, vals := range given {
		rs := &raterStat{n: len(vals)}
		for _, v := range vals {
			rs.sum += v
		}
		n := float64(rs.n)
		rs.bias = n / (n + peerAdjKappa) * (rs.sum/n - mu)
		rs.uniform = rs.n >= peerUniformN && sdOf(vals) < peerUniformSD
		raters[j] = rs
	}
	flags := map[string]map[string]bool{}
	flag := func(uid, f string) {
		if flags[uid] == nil {
			flags[uid] = map[string]bool{}
		}
		flags[uid][f] = true
	}
	high := math.Max(peerMutualMin, mu+peerMutualAbove)
	for _, r := range all {
		rs := raters[r.rater]
		r.a = math.Max(0, math.Min(100, r.s-rs.bias))
		if rs.uniform {
			r.w *= peerUniformW
			flag(r.rater, flagUniformRater)
		}
		if back, ok := score[[2]string{r.ratee, r.rater}]; ok && r.s >= high && back >= high {
			others := rs.n < 3
			if !others && rs.n > 1 {
				others = r.s-(rs.sum-r.s)/float64(rs.n-1) >= peerMutualGap
			}
			if others {
				r.w *= peerMutualW
				flag(r.ratee, flagMutualHigh)
			}
		}
	}
	for _, ratee := range ratees {
		rs := byRatee[ratee]
		if len(rs) < peerWinsorN {
			continue
		}
		vals := make([]float64, len(rs))
		for i, r := range rs {
			vals[i] = r.a
		}
		cut, changed := winsorize(vals)
		if changed {
			flag(ratee, flagWinsorized)
		}
		for i, r := range rs {
			r.a = cut[i]
		}
	}
	muAdj := 0.0
	for _, r := range all {
		muAdj += r.a
	}
	muAdj /= float64(len(all))
	order := []string{flagMutualHigh, flagUniformRater, flagFewRaters, flagWinsorized}
	flagList := func(uid string) []string {
		var fl []string
		for _, f := range order {
			if flags[uid][f] {
				fl = append(fl, f)
			}
		}
		return fl
	}
	for _, ratee := range ratees {
		rs := byRatee[ratee]
		if len(rs) == 0 {
			continue
		}
		var w, wa float64
		for _, r := range rs {
			w += r.w
			wa += r.w * r.a
		}
		if w < peerFullWeight-1e-9 {
			flag(ratee, flagFewRaters)
		}
		pa := peerAdj{R: (wa + peerPrior*muAdj) / (w + peerPrior), W: w, Raters: len(rs), Raw: -1}
		if raw, ok := b.bayes(ratee); ok {
			pa.Raw = raw
		}
		pa.Flags = flagList(ratee)
		out[ratee] = pa
	}
	for uid := range flags { // үнэлгээ аваагүй ч нэг хэвийн үнэлэгч
		if _, ok := out[uid]; !ok {
			out[uid] = peerAdj{Raw: -1, Flags: flagList(uid)}
		}
	}
	return out
}

// ---- суралцагчид харагдах хувилбар (нууцлал) ----

// collabBand — 4 шатлалт зурвас: 4 (≥85), 3 (70–84), 2 (40–69), 1 (<40), 0 = хамаарахгүй.
func collabBand(score int) int {
	switch {
	case score < 0:
		return 0
	case score >= 85:
		return 4
	case score >= 70:
		return 3
	case score >= 40:
		return 2
	}
	return 1
}

// studentCollab — суралцагчид өөрт нь харагдах хамтын ажиллагааны карт. Нууцлал (peer_ratings.go-ийн дүрэмтэй нийцнэ):
//   - нийлмэл оноог шууд (live), засварласан рейтингээр БИШ, өдрийн snapshot оноогоор (өнөөдөр 00:00-оос өмнөх, 5-д
//     бүхэлчилсэн, ≥3 тоологдох үнэлэгчтэй үед л) дахин тооцож, 5-д бүхэлчилнэ — задаргаанаас шууд үнэлгээг сэргээх аргагүй;
//   - босго хангаагүй бол найзуудын үнэлгээний хэсэг алга (null) — хангасан бол жин нь үргэлж бүтэн 30, тэгэхээр
//     үнэлэгчийн тоо задрахгүй;
//   - Оролцоо, Хувь нэмэр, Харилцаа, Үнэлэгчийн хариуцлага — зөвхөн 4 шатлалт зурвас;
//   - найдвартай байдал — зөвхөн үг, үнэлэгчийн тооноос хамаарахгүйгээр тооцно;
//   - үнэлэгчийн тоо, нэр, тэмдэглэгээ (flags), түүхий/засварласан шууд оноо хэзээ ч орохгүй.
//
// snapInUse — snapshot-ийн үеийн ангид харилцан үнэлгээ ашиглагдаж байсан эсэх (өнөөдрийн үнэлгээ хэсгийг асаахгүй).
func studentCollab(res *CollabResult, snap PeerMe, snapInUse bool) map[string]any {
	out := map[string]any{"v": 1, "applicable": false, "score": nil, "level": collabNone, "level_label": collabLevelLabels[collabNone],
		"confidence": collabConfLabel(0), "provisional": false, "parts": []map[string]any{}, "tips": []map[string]any{}}
	// Хамаарал: үнэлгээнээс бусад суваг хэмжигдэж байгаа, эсвэл харилцан үнэлгээ snapshot-ийн үед ч ашиглагдаж байсан.
	// Зөвхөн шууд (өнөөдрийн) тоологдох үнэлэгчийн тоогоор «нээгдвэл» ангид 3 дахь үнэлэгч өнөөдөр гарсныг задлана.
	if res == nil || !(res.basis || (res.Applicable && snapInUse)) {
		out["note"] = msgCollabNothing
		return out
	}
	out["applicable"] = true
	type cand struct {
		id  string
		val float64
	}
	var cov, sum float64
	var weak []cand
	resParts := res.Parts
	if len(resParts) != len(collabPartIDs) { // мөр/задаргаагүй (жишээ нь саяхан элссэн) — хэсгүүд «—»
		resParts = collabEmptyParts()
	}
	parts := make([]map[string]any, 0, len(resParts))
	peerMissing := false
	for i := range resParts {
		p := &resParts[i]
		row := map[string]any{"id": p.ID, "title": collabPartTitles[p.ID], "band": 0}
		switch {
		case p.ID == collabPeerID:
			row["score"] = nil
			if snap.Enough && snap.Avg != nil {
				v := math.Max(0, math.Min(1, float64(*snap.Avg)/100))
				cov += collabWPeer
				sum += collabWPeer * v
				row["score"], row["band"] = *snap.Avg, collabBand(*snap.Avg)
				weak = append(weak, cand{p.ID, v})
			} else {
				peerMissing = true
				row["note"] = msgCollabPeerFew
			}
		case p.ok && (p.ID != collabRaterID || snapInUse):
			cov += float64(p.W)
			sum += float64(p.W) * p.val
			row["band"] = collabBand(p.Score)
			weak = append(weak, cand{p.ID, p.val})
		}
		parts = append(parts, row)
	}
	out["parts"] = parts
	score := -1
	if cov >= collabMinCoverage-1e-9 {
		score = int(math.Round(100*sum/cov/peerRound)) * peerRound
		score = max(0, min(100, score))
		out["score"] = score
	}
	lvl := collabLevel(score)
	out["level"], out["level_label"] = lvl, collabLevelLabels[lvl]
	conf := int(math.Round(0.6*cov + 40*math.Min(1, float64(res.Days)/collabDepthUnits)))
	if res.Provisional {
		conf = min(conf, collabProvConfMax)
		out["provisional"] = true
	}
	out["confidence"] = collabConfLabel(conf)
	// Зөвлөмж: хамгийн сул (85-аас доош) хоёр хэсэгт; зай үлдвэл үнэлгээ цуглаагүйг сануулна.
	sort.SliceStable(weak, func(i, j int) bool { return weak[i].val < weak[j].val })
	tips := []map[string]any{}
	for _, c := range weak {
		if len(tips) < 2 && c.val < 0.85 {
			tips = append(tips, map[string]any{"id": c.id, "text": collabTips[c.id]})
		}
	}
	if peerMissing && len(tips) < 2 {
		tips = append(tips, map[string]any{"id": collabPeerID, "text": collabTips[collabPeerID]})
	}
	out["tips"] = tips
	return out
}
