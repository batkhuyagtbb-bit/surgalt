package httpapi

import (
	"context"
	"encoding/csv"
	"fmt"
	"math"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"time"

	"golang.org/x/sync/errgroup"

	"surgalt/internal/store"
)

func tail(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return s[len(s)-n:]
}

// StudentStat — нэг суралцагчийн нэгтгэл.
type StudentStat struct {
	UserID     string         `json:"user_id"`
	Name       string         `json:"name"`
	Sessions   int            `json:"sessions"`
	TotalSec   int            `json:"total_sec"`
	ActiveSec  int            `json:"active_sec"`
	IdleSec    int            `json:"idle_sec"`
	AwaySec    int            `json:"away_sec"`
	ActivePct  int            `json:"active_pct"` // идэвхтэй / нийт
	Attention  int            `json:"attention"`  // анхаарлын индекс 0-100: төвлөрөл 60% + видео үзэлт 40% (attentionScore)
	Focus      int            `json:"focus"`      // хичээл үзэх үеийн төвлөрөл 0-100: идэвхтэй хувь − зөрчлийн хасалт
	Camera     bool           `json:"camera"`
	Violations int            `json:"violations"`
	Counts     map[string]int `json:"counts"`
	Lessons    int            `json:"lessons"`
	ExamBest   int            `json:"exam_best"` // -1 = шалгалт өгөөгүй
	ExamCount  int            `json:"exam_count"`
	Terminated int            `json:"terminated"`
	LastAt     time.Time      `json:"last_at"`
	Live       bool           `json:"live"`
	Risk       string         `json:"risk"` // ok | watch | risk

	// Идэвхтэй суралцсаны бодит нотолгоо (хугацаа, камераас гадна).
	QuizTotal       int `json:"quiz_total"`
	QuizCorrect     int `json:"quiz_correct"`
	QuizAccuracy    int `json:"quiz_accuracy"`    // зөв хариултын хувь (0 = асуулт хараахан авч үзээгүй)
	QuizAvgMs       int `json:"quiz_avg_ms"`      // хариулахад дундаж зарцуулсан хугацаа
	QuizGuesses     int `json:"quiz_guesses"`     // 1.5 секундээс богино хугацаанд хариулсан (таамаглал)
	Reflections     int `json:"reflections"`      // "юу сурсан бэ?" гэж бичсэн тоо
	ReflectionWords int `json:"reflection_words"` // дундаж үгийн тоо
	VideoClips      int `json:"video_clips"`      // хэдэн видео эхэлсэн
	VideoCoverage   int `json:"video_coverage"`   // видеоны дундаж хэдэн хувийг нь үзсэн (0-100)
	// Хичээл доторх асуулгын эзэмшилт (сурсан эсэхийн "статик" үнэлгээ).
	QuizLessons   int `json:"quiz_lessons"`   // асуулттай хичээлээс хэдийг нь эхэлсэн
	QuizMastered  int `json:"quiz_mastered"`  // хэдийнх нь бүх асуултад зөв хариулж дуусгасан
	QuizFirstTry  int `json:"quiz_first_try"` // анхны оролдлогоор зөв хариулсан хувь
	QuizQuestions int `json:"quiz_questions"` // хариулж үзсэн өөр өөр асуултын тоо
	QuizAttempts  int `json:"quiz_attempts"`  // нэг асуултад дунджаар хэдэн оролдлого (×10: 15 = 1.5)
	// Суралцахуйн эрэмбэ: шударга, идэвхтэй суралцсаны нийлбэр.
	Rank        RankInfo     `json:"rank"`
	LessonRanks []LessonRank `json:"lesson_ranks,omitempty"` // зөвхөн суралцагчийн дэлгэрэнгүйд
	ActiveDays  int          `json:"active_days"`            // энэ хугацаанд суралцсан өдрийн тоо
	StreakDays  int          `json:"streak_days"`            // дараалсан өдрийн тоо (өнөөдөр/өчигдрөөс)
	LearnScore  int          `json:"learn_score"`            // идэвхтэй суралцсан нэгдсэн оноо 0-100
	// Багаар ажилласан нь (цагаан самбар: засвар, багийн чат, дуут өрөө — board_chat.go).
	BoardDays      int `json:"board_days"`       // самбар дээр ажилласан (самбар × өдөр)
	BoardSec       int `json:"board_sec"`        // өөрийн/багийн самбартай байсан хугацаа
	BoardActiveSec int `json:"board_active_sec"` // зурж, бичиж, чатлаж, ярьж байсан хугацаа
	BoardOps       int `json:"board_ops"`        // самбарт хийсэн засвар
	BoardMsgs      int `json:"board_msgs"`       // багийн чатад бичсэн мессеж
	BoardVoiceSec  int `json:"board_voice_sec"`  // дуут өрөөнд ярьсан хугацаа
	BoardTeam      int `json:"board_team"`       // сүүлд байсан баг (-1 = алга)
	CollabScore    int `json:"collab_score"`     // багаар ажилласан оноо 0-100 (зөвхөн самбар — хуучин утга хэвээр)
	// «Хамтын ажиллагааны дүн» (collab.go): 5 дэд хэмжүүрийн нийлмэл оноо — Dims[7]. CollabParts = [Оролцоо, Хувь нэмэр,
	// Харилцаа, Найзуудын үнэлгээ, Үнэлэгчийн хариуцлага] (−1 = хамаарахгүй), түвшин, найдвартай байдал; Collab — бүтэн
	// задаргаа, зөвхөн нэг суралцагчийн хариунд. collabRes — дотоод (жагсаалтын хариунд задаргаа гарахгүй).
	CollabParts []int         `json:"collab_parts"`
	CollabLevel string        `json:"collab_level"`
	CollabConf  int           `json:"collab_conf"`
	Collab      *CollabResult `json:"collab,omitempty"`
	collabRes   *CollabResult
	// LearnIndex — 8 хэмжүүрээс өгөгдөлтэйгийнх нь дундаж (3-аас цөөн бол −1): журналын «Суралцахуйн оноо».
	LearnIndex int `json:"learn_index"`
	// ExamAvg — шалгалт бүрийн шилдэг хувийн дундаж (−1 = шалгалт өгөөгүй): «Үр дүн» хэмжүүрт.
	ExamAvg int `json:"exam_avg"`
	// Мартах муруйн давталт: энэ хугацаанд болсон үе шат (1, 3, 7, 14, 30 хоног) ба тэрэнд эргэж орж давтсан нь.
	ReviewDue  int `json:"review_due"`
	ReviewDone int `json:"review_done"`
	// Даалгавар (Хэрэглээ): нээсэн, илгээсэн, багш үнэлсэн тоо, үнэлгээний дундаж хувь, хугацаандаа илгээсэн нь.
	AssignOpen   int `json:"assign_open"`
	AssignDone   int `json:"assign_done"`
	AssignGraded int `json:"assign_graded"`
	AssignPct    int `json:"assign_pct"`
	AssignOnTime int `json:"assign_on_time"`
	// Хичээл дуусгалт (Үр дүн): оролцсон сургалтуудын нийт хичээлээс «дууслаа» гэж тэмдэглэсэн нь.
	LessonsDone  int `json:"lessons_done"`
	LessonsTotal int `json:"lessons_total"`
	// Regularity — тогтмол байдал 0-100: долоо хоногт 3 ба түүнээс олон өдөр суралцвал дүүрэн (тархмал дадлага).
	Regularity int `json:"regularity"`
	// Гүйцэтгэлийн хугацаа (measure.go): WorkPct — идэвхтэй суралцсан хугацааг ангийн P75-тай харьцуулсан хувь (−1 = тооцоогүй,
	// зөвхөн сургалтын хэмжилтэд); FinishDays — эхний хичээлээ нээснээс бүх хичээлээ дуусгах хүртэлх хоног (−1 = дуусгаагүй).
	WorkPct    int `json:"work_pct"`
	FinishDays int `json:"finish_days"`
	firstView  time.Time
	lastDone   time.Time
	// Dims — 8 талын хэмжүүр (0-100, −1 = өгөгдөлгүй): студийн radar график (dimScores).
	Dims []int `json:"dims"`
}

// dimNames — Dims-ийн дараалал: суралцахуйн оролцоо (зан үйлийн, танин мэдэхүйн, метатанин мэдэхүйн, нийгмийн)
// ба үр дүнгийн 8 хэмжүүр.
var dimNames = []string{"activity", "attention", "understanding", "application", "outcome", "self_regulation", "reflection", "collaboration"}

// dimPart — хэмжүүрийн нэг бүрэлдэхүүн: утга (0-100), жин, өгөгдөл байгаа эсэх.
type dimPart struct {
	v, w float64
	ok   bool
}

// wavg — өгөгдөлтэй бүрэлдэхүүнүүдийн жигнэсэн дундаж (жинг дахин хэвийн болгоно); аль нь ч байхгүй бол false.
func wavg(parts ...dimPart) (float64, bool) {
	var sum, w float64
	for _, p := range parts {
		if p.ok {
			sum += p.v * p.w
			w += p.w
		}
	}
	if w == 0 {
		return 0, false
	}
	return sum / w, true
}

// pctOf — a/b хувиар (b = 0 бол 0).
func pctOf(a, b int) float64 {
	if b <= 0 {
		return 0
	}
	return math.Min(100, float64(a)*100/float64(b))
}

// dimScores — суралцагчийг 8 талаас 0-100 оноогоор (тухайн талд өгөгдөл байхгүй бол −1, дундажид орохгүй;
// бүрэлдэхүүний аль нэг нь байхгүй бол бусдынх нь жинг дахин хэвийн болгоно):
//   - идэвх: идэвхтэй хувь (60%) + суралцсан өдөр (40%, 5 өдөр = дүүрэн);
//   - анхаарал: анхаарлын индекс — хичээлийн үеийн төвлөрөл (60%) + видео үзэлт (40%);
//   - ойлголт: зөв хариултын хувь (60%) + анхны оролдлогоор зөв (40%) − таамаг (1.5 сек-ээс хурдан, ≤20);
//   - хэрэглээ: даалгаврын үнэлгээний дундаж хувь (70%) + нээсэн даалгавраа гүйцэтгэж илгээсэн хувь (30%);
//   - үр дүн: шалгалт бүрийн шилдэг хувийн дундаж (60%) + хичээл дуусгалт (40%);
//   - өөрийн зохицуулалт: мартах муруйн дагуу давтсан (50%) + тогтмол байдал (30%) + даалгавраа хугацаандаа илгээсэн (20%);
//   - эргэцүүлэл: эргэцүүлэл бичсэн хичээлийн хувь × үгийн тоо (дунджаар 12+ үг = дүүрэн);
//   - хамтын ажиллагаа: «Хамтын ажиллагааны дүн» — оролцоо, хувь нэмэр, харилцаа, найзуудын үнэлгээ, үнэлэгчийн
//     хариуцлага гэсэн 5 талын нийлмэл оноо (collab.go; өгөгдөл хангалтгүй бол −1).
func (st *StudentStat) dimScores() []int {
	clamp := func(v float64) int { return max(0, min(100, int(math.Round(v)))) }
	d := []int{-1, -1, -1, -1, -1, -1, -1, -1}
	set := func(i int) func(float64, bool) {
		return func(v float64, ok bool) {
			if ok {
				d[i] = clamp(v)
			}
		}
	}
	if st.TotalSec > 0 {
		d[0] = clamp(0.6*float64(st.ActivePct) + 0.4*math.Min(100, float64(st.ActiveDays)*20))
	}
	if st.TotalSec > 0 || st.VideoClips > 0 {
		d[1] = clamp(float64(st.Attention))
	}
	if st.QuizTotal > 0 {
		first := float64(st.QuizAccuracy)
		if st.QuizQuestions > 0 {
			first = float64(st.QuizFirstTry)
		}
		guess := math.Min(20, float64(st.QuizGuesses)*50/float64(st.QuizTotal))
		d[2] = clamp(0.6*float64(st.QuizAccuracy) + 0.4*first - guess)
	}
	set(3)(wavg(dimPart{float64(st.AssignPct), 0.7, st.AssignGraded > 0}, dimPart{pctOf(st.AssignDone, st.AssignOpen), 0.3, st.AssignOpen > 0}))
	set(4)(wavg(dimPart{float64(st.ExamAvg), 0.6, st.ExamAvg >= 0}, dimPart{pctOf(st.LessonsDone, st.LessonsTotal), 0.4, st.LessonsTotal > 0}))
	set(5)(wavg(dimPart{pctOf(st.ReviewDone, st.ReviewDue), 0.5, st.ReviewDue > 0}, dimPart{float64(st.Regularity), 0.3, st.ActiveDays > 0},
		dimPart{pctOf(st.AssignOnTime, st.AssignDone), 0.2, st.AssignDone > 0}))
	if st.Lessons > 0 || st.Reflections > 0 {
		words := 1.0
		if st.Reflections > 0 {
			words = math.Min(1, float64(st.ReflectionWords)/12)
		}
		d[6] = clamp(float64(st.Reflections) * 100 / math.Max(1, float64(st.Lessons)) * words)
	}
	if st.collabRes != nil && st.collabRes.Score >= 0 {
		d[7] = clamp(float64(st.collabRes.Score))
	}
	return d
}

// learnIndex — «Суралцахуйн оноо» (журналын хэмжүүр): өгөгдөлтэй хэмжүүрүүдийн дундаж; 3-аас цөөн хэмжүүртэй бол −1.
// Хуучин learn_score KPI-аас өөр (тэр нь өнөөдрийн дараалсан өдрөөс хамаардаг тул дүнд тохирохгүй). collabProv — хамтын
// ажиллагааны оноо урьдчилсан (7 хоногоос бага): дүнд тооцогдохгүй тул энд ч 8 дахь хэмжүүрийг байхгүй гэж үзнэ —
// баганын тоо = дүнд орох тоо.
func learnIndex(dims []int, collabProv bool) int {
	sum, n := 0, 0
	for i, v := range dims {
		if collabProv && i == 7 {
			continue
		}
		if v >= 0 {
			sum += v
			n++
		}
	}
	if n < 3 {
		return -1
	}
	return int(math.Round(float64(sum) / float64(n)))
}

// avgDims — ангийн дундаж: тал бүрт өгөгдөлтэй суралцагчдын дундаж (хэн ч байхгүй бол −1).
func avgDims(list []*StudentStat) []int {
	sum, n := make([]int, len(dimNames)), make([]int, len(dimNames))
	for _, st := range list {
		for i, v := range st.Dims {
			if v >= 0 && i < len(sum) {
				sum[i] += v
				n[i]++
			}
		}
	}
	out := make([]int, len(dimNames))
	for i := range out {
		out[i] = -1
		if n[i] > 0 {
			out[i] = int(math.Round(float64(sum[i]) / float64(n[i])))
		}
	}
	return out
}

// collabScore — «Багаар ажилласан оноо» 0-100: самбар дээр идэвхтэй байсан хувь (40%), самбарт хийсэн
// засвар (30%), багтайгаа харилцсан нь — чат, дуу (30%). Самбарын өдөр бүрт 20 засвар, 5 мессеж
// (эсвэл 1 минут ярих) хийвэл тэр хэсэг дүүрэн.
func (st *StudentStat) collabScore() int {
	if st.BoardDays == 0 {
		return 0
	}
	n := float64(st.BoardDays)
	act := 0.0
	if st.BoardSec > 0 {
		act = math.Min(1, float64(st.BoardActiveSec)/float64(st.BoardSec))
	}
	ops := math.Min(1, float64(st.BoardOps)/(20*n))
	talk := math.Min(1, (float64(st.BoardMsgs)+float64(st.BoardVoiceSec)/12)/(5*n))
	return int(math.Round(100 * (0.4*act + 0.3*ops + 0.3*talk)))
}

func (st *StudentStat) add(x *store.StudySession) {
	st.Sessions++
	st.ActiveSec += x.ActiveSec
	st.IdleSec += x.IdleSec
	st.AwaySec += x.AwaySec
	st.Camera = st.Camera || x.Camera
	for k, v := range x.Counts {
		st.Counts[k] += v
		if eventInfo[k].Violation {
			st.Violations += v
		}
	}
	if x.LastAt.After(st.LastAt) {
		st.LastAt = x.LastAt
	}
	if !x.Ended && time.Since(x.LastAt) < 45*time.Second {
		st.Live = true
	}
}

// Анхаарлын индексийн жин: хичээл үзэх үеийн төвлөрөл ба видеог хэр бүрэн үзсэн нь.
const attnFocusW, attnVideoW = 0.6, 0.4

// attentionScore — Анхаарлын индекс 0-100 = төвлөрөл × 60% + видео үзэлт × 40%. Видео үзээгүй бол зөвхөн
// төвлөрөл, хичээлийн сессгүй (зөвхөн видео) бол зөвхөн видео үзэлт.
func (st *StudentStat) attentionScore() int {
	switch {
	case st.VideoClips == 0:
		return st.Focus
	case st.TotalSec == 0:
		return st.VideoCoverage
	}
	return max(0, min(100, int(math.Round(attnFocusW*float64(st.Focus)+attnVideoW*float64(st.VideoCoverage)))))
}

// finish — хувь, индекс, эрсдэлийн түвшин. Төвлөрөл = идэвхтэй хувь × дундаж төвлөрөл
// (камергүй бол төвлөрөл = 1) − зөрчлийн торгууль; Анхаарлын индекс нь төвлөрөл ба видео үзэлтийг жигнэнэ.
// learnScore нь хугацаанаас гадуур бодит сурсан эсэхийг нэгтгэнэ: зөв хариулт, эргэцүүлэл бичсэн,
// тогтмол ирсэн эсэх (видео үзэлт Анхаарлын индекст орно) — байхгүй дохио дундажид орохгүй.
func (st *StudentStat) learnScore() int {
	var sum float64
	n := 0
	if st.QuizTotal > 0 {
		sum += float64(st.QuizAccuracy)
		n++
	}
	if st.Lessons > 0 {
		sum += math.Min(100, float64(st.Reflections)/float64(st.Lessons)*100)
		n++
	}
	if st.ActiveDays > 0 {
		sum += math.Min(100, float64(st.StreakDays)*20)
		n++
	}
	if n == 0 {
		return 0
	}
	score := sum / float64(n)
	if st.QuizTotal > 0 { // таамаглалаар зөв хариулсан мэт харагдахаас хамгаална
		score -= math.Min(25, float64(st.QuizGuesses)/float64(st.QuizTotal)*50)
	}
	return max(0, min(100, int(math.Round(score))))
}

func (st *StudentStat) finish(focusSum float64, focusN int) {
	st.TotalSec = st.ActiveSec + st.IdleSec + st.AwaySec
	if st.TotalSec > 0 {
		st.ActivePct = int(math.Round(float64(st.ActiveSec) / float64(st.TotalSec) * 100))
	}
	focus := 1.0
	if focusN > 0 {
		focus = focusSum / float64(focusN)
	}
	hours := math.Max(float64(st.TotalSec)/3600, 0.25)
	penalty := math.Min(30, float64(st.Violations)/hours*2)
	st.Focus = max(0, int(math.Round(float64(st.ActivePct)*focus-penalty)))
	if st.QuizTotal > 0 {
		st.QuizAccuracy = int(math.Round(float64(st.QuizCorrect) / float64(st.QuizTotal) * 100))
		st.QuizAvgMs /= st.QuizTotal
	}
	if st.VideoClips > 0 {
		st.VideoCoverage /= st.VideoClips
	}
	if st.Reflections > 0 {
		st.ReflectionWords /= st.Reflections
	}
	st.Attention = st.attentionScore()
	st.LearnScore = st.learnScore()
	st.CollabScore = st.collabScore()
	st.Dims = st.dimScores()
	if st.LessonsTotal > 0 && st.LessonsDone >= st.LessonsTotal && !st.firstView.IsZero() && !st.lastDone.Before(st.firstView) {
		st.FinishDays = int(st.lastDone.Sub(st.firstView).Hours()/24) + 1 // нэг өдөрт дуусгасан = 1 хоног
	}
	st.LearnIndex = learnIndex(st.Dims, st.collabRes != nil && st.collabRes.Provisional)
	st.CollabParts, st.CollabLevel, st.CollabConf = st.collabRes.partScores(), collabLevel(collabScoreInt(st.collabRes)), 0
	if st.collabRes != nil {
		st.CollabConf = st.collabRes.Confidence
	}
	switch {
	case st.TotalSec == 0:
		st.Risk = "ok"
	case st.Focus < 40 || st.Terminated > 0 || st.Counts["copy"]+st.Counts["screenshot"]+st.Counts["phone"] > 2:
		st.Risk = "risk"
	case st.Focus < 70 || st.Violations > 5:
		st.Risk = "watch"
	default:
		st.Risk = "ok"
	}
}

type analyticsData struct {
	Students []*StudentStat        `json:"students"`
	Daily    []map[string]any      `json:"daily"`
	Events   []store.ActivityEvent `json:"events"`
	Totals   map[string]any        `json:"totals"`
}

func (s *Server) buildAnalytics(ctx context.Context, teacherID, courseID, userID string, days int) (*analyticsData, []store.StudySession, []store.ExamAttempt, error) {
	return s.buildAnalyticsLesson(ctx, teacherID, courseID, userID, "", days)
}

// buildAnalyticsLesson — lessonID хоосон биш бол зөвхөн тэр хичээлийн өгөгдлөөр (сесс, асуулт, эргэцүүлэл, видео, шалгалт,
// явц): «энэ хичээл дээр анги ямар байна» гэдгийг харуулна. Хамтын ажиллагааны рейтинг сургалтын хэмжээнд хэвээр.
func (s *Server) buildAnalyticsLesson(ctx context.Context, teacherID, courseID, userID, lessonID string, days int) (*analyticsData, []store.StudySession, []store.ExamAttempt, error) {
	d, ss, atts, _, err := s.buildAnalyticsOpt(ctx, analyticsOpt{teacherID: teacherID, courseID: courseID, userID: userID, lessonID: lessonID, days: days})
	return d, ss, atts, err
}

// analyticsOpt — нэгтгэлийн хүрээ. whole — сургалтын БҮХ хугацаа (журналын хэмжилт, measure.go): хугацааны шүүлтгүй, эх
// өгөгдлийн хязгаар journalSourceMax (хүрвэл partial), шалгалтыг нэгтгэлээс (ExamSummaries — 5000 мөрийн хязгааргүй),
// тогтмол байдлыг суралцагчийн өөрийн суралцсан хугацаагаар, ангийн бүх гишүүнийг (юу ч хийгээгүй ч) оруулна; өдөр
// тутмын график, үйл явдлын лог уншихгүй.
type analyticsOpt struct {
	teacherID, courseID, userID, lessonID string
	days                                  int
	whole                                 bool
}

// buildAnalyticsOpt — partial: эх өгөгдлийн нэг нь хязгаартаа хүрсэн эсвэл хамтын ажиллагааны эх сурвалж уншигдаагүй.
func (s *Server) buildAnalyticsOpt(ctx context.Context, o analyticsOpt) (*analyticsData, []store.StudySession, []store.ExamAttempt, bool, error) {
	teacherID, courseID, userID, lessonID, days := o.teacherID, o.courseID, o.userID, o.lessonID, o.days
	since, srcMax, partial := time.Now().AddDate(0, 0, -days), 20000, false
	if o.whole {
		since, srcMax, days = time.Time{}, journalSourceMax, 0
	}
	f := store.ActivityFilter{TeacherID: teacherID, CourseID: courseID, UserID: userID, LessonID: lessonID, Since: since}
	// Багш нар өөрсдөө урьдчилан үзсэн нь тоологдохгүй: эзэмшигч ба (байгууллагын сургалтад) холбосон багш нар.
	skip := map[string]bool{teacherID: true}
	if courseID != "" {
		if co, err := s.store.CourseByID(ctx, courseID); err == nil {
			for _, t := range co.Teachers {
				skip[t] = true
			}
		}
	}
	ss, err := s.store.Sessions(ctx, f, srcMax)
	if err != nil {
		return nil, nil, nil, false, err
	}
	var atts []store.ExamAttempt
	var evs []store.ActivityEvent
	if !o.whole {
		if atts, err = s.store.ExamAttempts(ctx, store.ActivityFilter{TeacherID: teacherID, CourseID: courseID, UserID: userID, LessonID: lessonID, Since: since}); err != nil {
			return nil, nil, nil, false, err
		}
		evLimit := 100
		if userID != "" {
			evLimit = 500
		}
		if evs, err = s.store.ActivityEvents(ctx, f, evLimit); err != nil {
			return nil, nil, nil, false, err
		}
	}
	quizLogs, err := s.store.QuizLogs(ctx, f, srcMax)
	if err != nil {
		return nil, nil, nil, false, err
	}
	refs, err := s.store.Reflections(ctx, f, srcMax)
	if err != nil {
		return nil, nil, nil, false, err
	}
	watches, err := s.store.VideoWatches(ctx, f)
	if err != nil {
		return nil, nil, nil, false, err
	}
	if o.whole && (len(ss) >= srcMax || len(quizLogs) >= srcMax || len(refs) >= srcMax) {
		partial = true
	}
	if lessonID != "" { // сан шүүлтийг дэмжээгүй байсан ч зөв: энд дахин шүүнэ
		ss = slices.DeleteFunc(ss, func(x store.StudySession) bool { return x.LessonID != lessonID })
		atts = slices.DeleteFunc(atts, func(x store.ExamAttempt) bool { return x.LessonID != lessonID })
		evs = slices.DeleteFunc(evs, func(x store.ActivityEvent) bool { return x.LessonID != lessonID })
		quizLogs = slices.DeleteFunc(quizLogs, func(x store.QuizLog) bool { return x.LessonID != lessonID })
		refs = slices.DeleteFunc(refs, func(x store.Reflection) bool { return x.LessonID != lessonID })
		watches = slices.DeleteFunc(watches, func(x store.VideoWatch) bool { return x.LessonID != lessonID })
	}
	by := map[string]*StudentStat{}
	focus := map[string][2]float64{}
	lessons := map[string]map[string]bool{}
	get := func(uid, name string) *StudentStat {
		st := by[uid]
		if st == nil {
			st = &StudentStat{UserID: uid, Name: name, Counts: map[string]int{}, ExamBest: -1, ExamAvg: -1, BoardTeam: -1, WorkPct: -1, FinishDays: -1}
			by[uid] = st
			lessons[uid] = map[string]bool{}
		}
		if st.Name == "" {
			st.Name = name
		}
		return st
	}
	dayActive := map[string][2]int{}
	userDays := map[string]map[string]bool{}       // uid -> "2006-01-02" -> идэвхтэй байсан эсэх
	firstSess := map[string]map[string]time.Time{} // сургалт → суралцагч → анхны сесс (хамтын ажиллагааны «анх харагдсан»)
	lastStudy := map[string]time.Time{}            // сургалт → ангийн сүүлд суралцсан мөч
	mine0 := func(uid string) bool { return !skip[uid] && (userID == "" || uid == userID) }
	for i := range ss {
		x := &ss[i]
		if skip[x.UserID] {
			continue // багш өөрөө үзсэнийг тоолохгүй
		}
		if firstSess[x.CourseID] == nil {
			firstSess[x.CourseID] = map[string]time.Time{}
		}
		if t, ok := firstSess[x.CourseID][x.UserID]; !ok || x.StartedAt.Before(t) {
			firstSess[x.CourseID][x.UserID] = x.StartedAt
		}
		if x.StartedAt.After(lastStudy[x.CourseID]) {
			lastStudy[x.CourseID] = x.StartedAt
		}
		st := get(x.UserID, x.UserName)
		st.add(x)
		fs := focus[x.UserID]
		focus[x.UserID] = [2]float64{fs[0] + x.FocusSum, fs[1] + float64(x.FocusN)}
		lessons[x.UserID][x.LessonID] = true
		d := x.StartedAt.Local().Format("2006-01-02")
		da := dayActive[d]
		dayActive[d] = [2]int{da[0] + x.ActiveSec, da[1] + x.IdleSec + x.AwaySec}
		if x.ActiveSec > 0 {
			if userDays[x.UserID] == nil {
				userDays[x.UserID] = map[string]bool{}
			}
			userDays[x.UserID][d] = true
		}
	}
	firstTry := map[string][2]int{}           // uid → [анх удаад зөв, нийт асуулт]
	seenQ := map[string]bool{}                // uid|lesson|block — хамгийн эртний лог = анхны оролдлого
	for i := len(quizLogs) - 1; i >= 0; i-- { // QuizLogs шинэ → хуучин ирдэг тул урвуугаар
		l := quizLogs[i]
		if skip[l.UserID] {
			continue
		}
		st := get(l.UserID, l.UserName)
		st.QuizTotal++
		st.QuizAvgMs += l.Ms
		if l.Correct {
			st.QuizCorrect++
		}
		if l.Ms > 0 && l.Ms < 1500 {
			st.QuizGuesses++
		}
		if k := l.UserID + "|" + l.LessonID + "|" + l.BlockID; !seenQ[k] {
			seenQ[k] = true
			ft := firstTry[l.UserID]
			ft[1]++
			if l.Correct {
				ft[0]++
			}
			firstTry[l.UserID] = ft
		}
	}
	for uid, ft := range firstTry {
		st := get(uid, "")
		st.QuizQuestions = ft[1]
		st.QuizFirstTry = int(math.Round(float64(ft[0]) / float64(ft[1]) * 100))
		st.QuizAttempts = int(math.Round(float64(st.QuizTotal) / float64(ft[1]) * 10))
	}
	// Асуулттай хичээл бүрт: эхэлсэн үү, бүх асуултад зөв хариулж дуусгасан уу (явцаас).
	scope := s.scopeCourses(ctx, teacherID, courseID)
	if lessonID != "" { // хуулбар дээр: кэштэй жагсаалтыг өөрчлөхгүй
		scope = slices.Clone(scope)
		for i := range scope {
			var ls []store.Lesson
			for _, l := range scope[i].lessons {
				if l.ID == lessonID {
					ls = append(ls, l)
				}
			}
			scope[i].lessons = ls
		}
	}
	boards, boardsOK := s.addBoardStats(ctx, scope, teacherID, userID, since, get)
	if !boardsOK {
		partial = true
	}
	for _, m := range quizMasteryFromScope(scope, userID) {
		if skip[m.UserID] {
			continue
		}
		st := get(m.UserID, "")
		st.QuizLessons++
		if m.Done {
			st.QuizMastered++
		}
	}
	// Суралцахуйн эрэмбэ: суралцагч × сургалт бүрт нотолгоог нэгтгэж, хичээлийн оноог нийлбэрлэнэ.
	evidence := map[[2]string]*rankEvidence{} // {uid, course}
	ev := func(uid, cid string) *rankEvidence {
		k := [2]string{uid, cid}
		if evidence[k] == nil {
			evidence[k] = newRankEvidence()
		}
		return evidence[k]
	}
	for i := range ss {
		if !skip[ss[i].UserID] {
			ev(ss[i].UserID, ss[i].CourseID).addSession(&ss[i])
		}
	}
	for _, rf := range refs {
		ev(rf.UserID, rf.CourseID).reflect[rf.LessonID] = true
	}
	for i := range watches {
		ev(watches[i].UserID, watches[i].CourseID).addWatch(&watches[i])
	}
	rankInfos := map[string][]RankInfo{}
	rankTitles := map[string][]string{}
	rankRows := map[string][]LessonRank{}
	for _, sc := range scope {
		users := map[string]bool{}
		for uid := range sc.progress {
			users[uid] = true
		}
		for k := range evidence {
			if k[1] == sc.course.ID {
				users[k[0]] = true
			}
		}
		for uid := range users {
			if skip[uid] || (userID != "" && uid != userID) {
				continue
			}
			ranks, info := computeRanks(sc.lessons, sc.progress[uid], ev(uid, sc.course.ID))
			if len(ranks) == 0 {
				continue
			}
			rankInfos[uid] = append(rankInfos[uid], info)
			rankTitles[uid] = append(rankTitles[uid], sc.course.Title)
			rankRows[uid] = append(rankRows[uid], ranks...)
		}
	}
	for uid, rows := range rankRows {
		st := get(uid, "")
		st.Rank = mergeRanks(rows, rankInfos[uid], rankTitles[uid])
		if userID != "" {
			st.LessonRanks = rows
		}
	}
	for _, rf := range refs {
		if skip[rf.UserID] {
			continue
		}
		st := get(rf.UserID, rf.UserName)
		st.Reflections++
		st.ReflectionWords += rf.Words
	}
	for _, v := range watches {
		if skip[v.UserID] || v.Duration <= 0 {
			continue
		}
		st := get(v.UserID, v.UserName)
		total := (v.Duration + store.VideoBucketSec - 1) / store.VideoBucketSec
		if total == 0 {
			continue
		}
		st.VideoClips++
		st.VideoCoverage += min(100, len(v.Buckets)*100/total)
	}
	days0 := days // тайлант хугацаа (хоног); доорх давталтын days-ээс ялгана
	for uid, days := range userDays {
		st := get(uid, "")
		st.ActiveDays = len(days)
		streak, d := 0, time.Now()
		for {
			if !days[d.Format("2006-01-02")] {
				if d.Format("2006-01-02") == time.Now().Format("2006-01-02") {
					d = d.AddDate(0, 0, -1) // өнөөдөр хараахан ороогүй ч өчигдрөөс тоолно
					continue
				}
				break
			}
			streak++
			d = d.AddDate(0, 0, -1)
		}
		st.StreakDays = streak
		span := days0
		if o.whole { // сургалтын бүх хугацаа: суралцагчийн анхны суралцсан өдрөөс СҮҮЛИЙН суралцсан өдөр хүртэл (14–365 хоног) —
			// дууссан сургалтын дүн цаг өнгөрөхөд буурахгүй
			lo, hi := "", ""
			for day := range days {
				if lo == "" || day < lo {
					lo = day
				}
				hi = max(hi, day)
			}
			a, _ := dayNum(lo)
			b, _ := dayNum(hi)
			span = max(14, min(365, b-a+1))
		}
		st.Regularity = int(math.Min(100, math.Round(float64(len(days))*100/math.Max(1, math.Round(float64(span)*3/7)))))
	}
	examBest := map[[2]string]int{} // {суралцагч, шалгалт} → шилдэг хувь (exam_avg: шалгалт бүрийн шилдгийн дундаж)
	for _, a := range atts {
		if skip[a.UserID] {
			continue
		}
		st := get(a.UserID, a.UserName)
		st.ExamCount++
		if a.Status == store.AttemptTerminated {
			st.Terminated++
		}
		if a.Status != store.AttemptActive {
			if a.Pct > st.ExamBest {
				st.ExamBest = a.Pct
			}
			if k := [2]string{a.UserID, a.LessonID}; a.Pct > examBestOr(examBest, k) {
				examBest[k] = a.Pct
			}
		}
	}
	if o.whole { // дууссан оролдлогуудын (суралцагч, шалгалт) нэгтгэл — нуусан хичээлийнх орохгүй
		for _, sc := range scope {
			vis := map[string]bool{}
			for _, l := range sc.lessons {
				if l.Exam != nil && !l.Hidden {
					vis[l.ID] = true
				}
			}
			if len(vis) == 0 {
				continue
			}
			sums, err := s.store.ExamSummaries(ctx, sc.course.ID)
			if err != nil {
				s.log.Warn("хэмжилт: шалгалтын нэгтгэл уншиж чадсангүй", "err", err, "course", sc.course.ID)
				partial = true
				continue
			}
			for _, a := range sums {
				if !mine0(a.UserID) || !vis[a.LessonID] {
					continue
				}
				st := get(a.UserID, "")
				st.ExamCount += a.Tries
				st.Terminated += a.Terminated
				st.ExamBest = max(st.ExamBest, a.Best)
				if k := [2]string{a.UserID, a.LessonID}; a.Best > examBestOr(examBest, k) {
					examBest[k] = a.Best
				}
			}
		}
	}
	examSum, examN := map[string]int{}, map[string]int{}
	for k, v := range examBest {
		examSum[k[0]] += v
		examN[k[0]]++
	}
	for uid, n := range examN {
		if st := by[uid]; st != nil {
			st.ExamAvg = int(math.Round(float64(examSum[uid]) / float64(n)))
		}
	}
	// Санах ой (мартах муруй): хичээлийг анх үзсэнээс 1, 3, 7, 14, 30 хоногийн дараа («давтаарай» сануулга очих үе)
	// тэр хичээлдээ эргэж орсон эсэх — энэ тайлант хугацаанд болсон үе шат бүрээр (curveReviews).
	visits := map[[2]string][]time.Time{}
	for i := range ss {
		k := [2]string{ss[i].UserID, ss[i].LessonID}
		visits[k] = append(visits[k], ss[i].StartedAt)
	}
	nowT := time.Now()
	for _, sc := range scope {
		for uid, byLesson := range sc.progress {
			if skip[uid] || (userID != "" && uid != userID) {
				continue
			}
			for lid, p := range byLesson {
				if p.ViewedAt.IsZero() {
					continue
				}
				if due, done := curveReviews(p.ViewedAt, visits[[2]string{uid, lid}], since, nowT); due > 0 {
					st := get(uid, "")
					st.ReviewDue += due
					st.ReviewDone += done
				}
			}
		}
	}
	// Хэрэглээ: даалгаврын гүйцэтгэл (нээсэн/илгээсэн, багшийн үнэлгээ = оноо/дээд оноо, хугацаандаа эсэх);
	// Үр дүн: оролцсон сургалт бүрийн нээлттэй хичээлээс «дууслаа» гэж тэмдэглэсэн нь.
	assignSum := map[string]float64{}
	subsBy := map[string][]store.Submission{} // хичээл → хариунууд (хамтын ажиллагааны «бие биенээ үнэлэх» хэсэгт дахин уншихгүй)
	mine := mine0
	for _, sc := range scope {
		total := 0
		for _, l := range sc.lessons {
			if !l.Hidden {
				total++
			}
		}
		for uid, byLesson := range sc.progress {
			if !mine(uid) || len(byLesson) == 0 {
				continue
			}
			done := 0
			st := get(uid, "")
			for _, p := range byLesson {
				if p.ViewedAt.Unix() > 0 && (st.firstView.IsZero() || p.ViewedAt.Before(st.firstView)) {
					st.firstView = p.ViewedAt // эрх л хадгалсан (нээгээгүй, notViewedAt) мөрийг алгасна
				}
				if p.CompletedAt != nil {
					done++
					if p.CompletedAt.After(st.lastDone) {
						st.lastDone = *p.CompletedAt
					}
				}
			}
			st.LessonsTotal += total
			st.LessonsDone += min(done, total)
		}
		for _, l := range sc.lessons {
			if l.Assignment == nil || l.Hidden {
				continue
			}
			subs, serr := s.store.Submissions(ctx, l.ID)
			if serr == nil {
				subsBy[l.ID] = subs
			}
			opened := map[string]bool{}
			for uid, byLesson := range sc.progress {
				if p, ok := byLesson[l.ID]; ok && !p.ViewedAt.IsZero() {
					opened[uid] = true
				}
			}
			for _, sb := range subs {
				opened[sb.UserID] = true
			}
			for uid := range opened {
				if mine(uid) {
					get(uid, "").AssignOpen++
				}
			}
			mx := l.Assignment.MaxScore
			if mx <= 0 {
				mx = 100
			}
			for _, sb := range subs {
				if !mine(sb.UserID) {
					continue
				}
				st := get(sb.UserID, sb.UserName)
				st.AssignDone++
				if !sb.Late {
					st.AssignOnTime++
				}
				if sb.Score != nil {
					st.AssignGraded++
					assignSum[sb.UserID] += math.Min(100, float64(*sb.Score)*100/float64(mx))
				}
			}
		}
	}
	for uid, sum := range assignSum {
		if st := by[uid]; st != nil && st.AssignGraded > 0 {
			st.AssignPct = int(math.Round(sum / float64(st.AssignGraded)))
		}
	}
	// Хамтын ажиллагааны дүн: сургалт бүрээр тооцож (collab_sources.go), хэд хэдэн сургалттай бол дундажлана. Тайлангийн
	// цонхонд шинэ мөр зөвхөн энэ хугацаанд хамтын ажиллагааны ул мөртэй суралцагчид нээгдэнэ; бүх хугацааны хэмжилтэд
	// ангийн бүх гишүүн орно (анги сувгийг ашигласан бол юу ч хийгээгүй суралцагч 0 авна — боломжийг харгалзсан тэг).
	chatOn, commentsOn := s.collabChannels(ctx, scope, since)
	couts := make([]*collabOut, len(scope))
	cg, cctx := errgroup.WithContext(ctx)
	cg.SetLimit(4)
	nowC := time.Now()
	for i := range scope {
		cg.Go(func() error {
			cid := scope[i].course.ID
			couts[i] = s.collabCourse(cctx, &collabReq{sc: &scope[i], since: since, days: days, board: boards[cid], first: firstSess[cid],
				lastStudy: lastStudy[cid], subs: subsBy, chat: chatOn[cid], comments: commentsOn[cid], members: o.whole, now: nowC})
			return nil
		})
	}
	_ = cg.Wait()
	collabBy := map[string][]*CollabResult{}
	for _, co := range couts {
		if co == nil {
			continue
		}
		partial = partial || co.partial
		for uid, res := range co.res {
			if !mine0(uid) || (by[uid] == nil && !o.whole && !co.evidence[uid]) {
				continue
			}
			get(uid, co.names[uid])
			collabBy[uid] = append(collabBy[uid], res)
		}
	}
	for uid, rs := range collabBy {
		st := by[uid]
		st.collabRes = mergeCollab(rs)
		if userID != "" {
			st.Collab = st.collabRes
		}
	}
	out := &analyticsData{Students: []*StudentStat{}, Daily: []map[string]any{}, Events: []store.ActivityEvent{}}
	var tot StudentStat
	tot.Counts = map[string]int{}
	live := 0
	for uid, st := range by {
		st.Lessons = len(lessons[uid])
		st.finish(focus[uid][0], int(focus[uid][1]))
		out.Students = append(out.Students, st)
		tot.ActiveSec += st.ActiveSec
		tot.IdleSec += st.IdleSec
		tot.AwaySec += st.AwaySec
		tot.Violations += st.Violations
		if st.Live {
			live++
		}
	}
	slices.SortFunc(out.Students, func(a, b *StudentStat) int { return b.LastAt.Compare(a.LastAt) })
	for i := days - 1; i >= 0; i-- {
		d := time.Now().AddDate(0, 0, -i).Format("2006-01-02")
		v := dayActive[d]
		out.Daily = append(out.Daily, map[string]any{"day": d, "active_min": v[0] / 60, "inactive_min": v[1] / 60, "active_sec": v[0], "inactive_sec": v[1]})
	}
	for _, e := range evs {
		if !skip[e.UserID] || e.Type == "teacher_remind" {
			out.Events = append(out.Events, e)
		}
	}
	total := tot.ActiveSec + tot.IdleSec + tot.AwaySec
	activePct, attention, focusAvg, learn, reflections, qLessons, qMastered, cheated := 0, 0, 0, 0, 0, 0, 0, 0
	videoN, video := 0, 0 // видео үзсэн суралцагч ба тэдний видео үзэлтийн нийлбэр
	boardN, collab, boardOps, boardMsgs, boardVoice, boardActive := 0, 0, 0, 0, 0, 0
	rankDist := map[string]int{}
	riskN := map[string]int{"ok": 0, "watch": 0, "risk": 0} // бүх суралцагчаар (жагсаалт хуудаслагдсан ч)
	topRank := RankInfo{}
	for _, st := range out.Students {
		riskN[st.Risk]++
		if st.BoardDays > 0 {
			boardN++
			collab += st.CollabScore
			boardOps += st.BoardOps
			boardMsgs += st.BoardMsgs
			boardVoice += st.BoardVoiceSec
			boardActive += st.BoardActiveSec
		}
		if st.Rank.Name == "" {
			st.Rank = RankFor(0)
		}
		attention += st.Attention
		focusAvg += st.Focus
		if st.VideoClips > 0 {
			videoN++
			video += st.VideoCoverage
		}
		learn += st.LearnScore
		reflections += st.Reflections
		qLessons += st.QuizLessons
		qMastered += st.QuizMastered
		cheated += st.Rank.Cheated
		rankDist[st.Rank.Name]++
		if st.Rank.Points > topRank.Points {
			topRank = st.Rank
		}
	}
	if total > 0 {
		activePct = int(math.Round(float64(tot.ActiveSec) / float64(total) * 100))
	}
	if n := len(out.Students); n > 0 {
		attention /= n
		focusAvg /= n
		learn /= n
	}
	out.Totals = map[string]any{"students": len(out.Students), "live": live, "active_sec": tot.ActiveSec, "total_sec": total, "active_pct": activePct,
		"attention": attention, "focus": focusAvg, "video_coverage": video / max(videoN, 1), "video_students": videoN, "violations": tot.Violations, "exams": len(atts), "learn_score": learn, "reflections": reflections,
		"quiz_lessons": qLessons, "quiz_mastered": qMastered, "rank_dist": rankDist, "top_rank": topRank, "cheated_lessons": cheated,
		"board_students": boardN, "collab_score": collab / max(boardN, 1), "board_ops": boardOps, "board_msgs": boardMsgs,
		"board_voice_sec": boardVoice, "board_active_sec": boardActive, "risk": riskN, "dims": avgDims(out.Students)}
	out.Totals["collab_avg"], out.Totals["collab_parts_avg"], out.Totals["collab_dist"] = collabAvg(out.Students)
	return out, ss, atts, partial, nil
}

// examBestOr — тэмдэглэгдээгүй бол −1 (0 хувь ч «шилдэг» болж чадна).
func examBestOr(m map[[2]string]int, k [2]string) int {
	if v, ok := m[k]; ok {
		return v
	}
	return -1
}

// collabChannels — хүрээний сургалт бүрт бүлэг чат, хэлэлцүүлгийг унших шаардлагатай эсэх (хоёр хөнгөн асуулгаар): бүлэг
// чаттай бөгөөд хугацаанд мессежтэй; хичээлүүд нь сэтгэгдэлтэй. Хоосон сургалтуудад сувгийн уншилт хийгдэхгүй. Шалгаж
// чадаагүй бол бүгдийг уншина.
func (s *Server) collabChannels(ctx context.Context, scope []scopedCourse, since time.Time) (chat, comments map[string]bool) {
	chat, comments = map[string]bool{}, map[string]bool{}
	var cids, lids []string
	lessonCourse := map[string]string{}
	for i := range scope {
		cids = append(cids, scope[i].course.ID)
		for _, l := range scope[i].lessons {
			lids = append(lids, l.ID)
			lessonCourse[l.ID] = scope[i].course.ID
		}
	}
	if len(cids) == 0 {
		return chat, comments
	}
	if convs, err := s.store.GroupConversationsByCourses(ctx, cids); err != nil {
		for _, cid := range cids {
			chat[cid] = true
		}
	} else {
		for _, cv := range convs {
			if since.IsZero() || !cv.LastMessageAt.Before(since) {
				chat[cv.CourseID] = true
			}
		}
	}
	if counts, err := s.store.CommentCounts(ctx, lids); err != nil {
		for _, cid := range cids {
			comments[cid] = true
		}
	} else {
		for lid, n := range counts {
			if n > 0 {
				comments[lessonCourse[lid]] = true
			}
		}
	}
	return chat, comments
}

// quizMasteryRow — нэг суралцагчийн нэг асуулттай хичээл дэх байдал (багшийн статистик, суралцагчийн дэлгэрэнгүйд).
type quizMasteryRow struct {
	UserID   string     `json:"user_id"`
	CourseID string     `json:"course_id"`
	LessonID string     `json:"lesson_id"`
	Title    string     `json:"title"`
	Total    int        `json:"total"`   // хичээлийн асуултын тоо
	Correct  int        `json:"correct"` // одоо зөв хариулагдсан нь
	Done     bool       `json:"done"`
	DoneAt   *time.Time `json:"done_at,omitempty"`
	ViewedAt time.Time  `json:"viewed_at"`
}

// scopedCourse — багшийн нэг сургалт: хичээлүүд ба бүх суралцагчийн явц (статистикт нэг удаа ачаална).
type scopedCourse struct {
	course   store.Course
	lessons  []store.Lesson
	progress map[string]map[string]store.LessonProgress // uid → lesson → явц
}

func (s *Server) scopeCourses(ctx context.Context, teacherID, courseID string) []scopedCourse {
	var courses []store.Course
	if courseID != "" {
		if c, err := s.store.CourseByID(ctx, courseID); err == nil && c.TeacherID == teacherID {
			courses = []store.Course{*c}
		}
	} else {
		courses, _ = s.store.CoursesByTeacher(ctx, teacherID, false)
	}
	out := make([]scopedCourse, 0, len(courses))
	for _, c := range courses {
		lessons, err := s.store.LessonsByCourse(ctx, c.ID)
		if err != nil {
			continue
		}
		prog, err := s.store.CourseProgress(ctx, c.ID)
		if err != nil {
			continue
		}
		out = append(out, scopedCourse{course: c, lessons: lessons, progress: prog})
	}
	return out
}

// quizMasteryRows — багшийн (эсвэл нэг сургалтын) асуулттай хичээл бүрт, эхэлсэн суралцагч бүрийн эзэмшилт.
func (s *Server) quizMasteryRows(ctx context.Context, teacherID, courseID, userID string) []quizMasteryRow {
	return quizMasteryFromScope(s.scopeCourses(ctx, teacherID, courseID), userID)
}

func quizMasteryFromScope(scope []scopedCourse, userID string) []quizMasteryRow {
	var out []quizMasteryRow
	for _, sc := range scope {
		c := sc.course
		withQuiz := sc.lessons[:0:0]
		for _, l := range sc.lessons {
			if len(quizBlockIDs(&l)) > 0 {
				withQuiz = append(withQuiz, l)
			}
		}
		if len(withQuiz) == 0 {
			continue
		}
		for uid, byLesson := range sc.progress {
			if userID != "" && uid != userID {
				continue
			}
			for i := range withQuiz {
				p, ok := byLesson[withQuiz[i].ID]
				if !ok {
					continue
				}
				got, total, done, at := quizMastery(&withQuiz[i], &p)
				row := quizMasteryRow{UserID: uid, CourseID: c.ID, LessonID: withQuiz[i].ID, Title: withQuiz[i].Title, Total: total, Correct: got, Done: done, ViewedAt: p.ViewedAt}
				if done {
					row.DoneAt = &at
				}
				out = append(out, row)
			}
		}
	}
	return out
}

func analyticsDays(r *http.Request) int {
	d, _ := strconv.Atoi(r.URL.Query().Get("days"))
	if d <= 0 || d > 365 {
		return 30
	}
	return d
}

// analyticsStudents — «Суралцагч бүрээр» хүснэгтэд нэг дор өгөх дээд тоо (сүүлд идэвхтэй байснаас; бусдыг нэрээр хайна).
const analyticsStudents = 300

// handleAnalytics: GET /api/me/analytics?course=&days=&q= — нэгтгэл бүх суралцагчаар, хүснэгт нь хязгаартай.
// Студи минут тутам шинэчилдэг тул нэгтгэлийг 20 секунд кэшилнэ (хэд хэдэн цонх, давтан хүсэлт сангаас дахин тооцохгүй).
func (s *Server) handleAnalytics(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	tid, ok := s.analyticsOwner(w, r, c.UID) // байгууллагын сургалтад эзэмшигчийн хүрээ
	if !ok {
		return
	}
	course, days := r.URL.Query().Get("course"), analyticsDays(r)
	lesson := r.URL.Query().Get("lesson")
	if course == "" || !blockIDRe.MatchString(strings.ToLower(lesson)) && len(lesson) > 64 {
		lesson = "" // хичээлээр шүүх нь нэг сургалтын хүрээнд л
	}
	data, err := s.analyticsAgg.GetOrLoad(r.Context(), tid+"|"+course+"|"+lesson+"|"+strconv.Itoa(days), func(ctx context.Context) (*analyticsData, error) {
		d, _, _, err := s.buildAnalyticsLesson(ctx, tid, course, "", lesson, days)
		return d, err
	})
	if s.storeErr(w, r, err) {
		return
	}
	q := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("q")))
	students := data.Students
	if q != "" {
		students = make([]*StudentStat, 0, 64)
		for _, st := range data.Students {
			if strings.Contains(strings.ToLower(st.Name), q) {
				students = append(students, st)
			}
		}
	}
	total := len(students)
	if len(students) > analyticsStudents {
		students = students[:analyticsStudents]
	}
	out := *data // кэшлэгдсэн өгөгдлийг өөрчлөхгүй
	out.Students = students
	writeJSON(w, http.StatusOK, map[string]any{"data": &out, "labels": eventLabels(), "students_total": total})
}

// handleAnalyticsEvents: GET /api/me/analytics/events?course=&student=&days=&limit=20&before_at=&before_id=
// "Сүүлийн үйл явдал"-ыг хуудсаар (scroll хийхэд дараагийн 20) өгнө. (at, id) курсороор тогтвортой.
func (s *Server) handleAnalyticsEvents(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	tid, ok := s.analyticsOwner(w, r, c.UID)
	if !ok {
		return
	}
	q := r.URL.Query()
	limit, _ := strconv.Atoi(q.Get("limit"))
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	f := store.ActivityFilter{TeacherID: tid, CourseID: q.Get("course"), UserID: q.Get("student"),
		Since: time.Now().AddDate(0, 0, -analyticsDays(r))}
	if v := q.Get("before_at"); v != "" {
		t, err := time.Parse(time.RFC3339Nano, v)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "буруу курсор"})
			return
		}
		f.BeforeAt, f.BeforeID = t, q.Get("before_id")
	}
	evs, err := s.store.ActivityEvents(r.Context(), f, limit)
	if s.storeErr(w, r, err) {
		return
	}
	out := []store.ActivityEvent{}
	for _, e := range evs {
		if (e.UserID != tid && e.UserID != c.UID) || e.Type == "teacher_remind" {
			out = append(out, e)
		}
	}
	resp := map[string]any{"events": out, "labels": eventLabels(), "more": len(evs) == limit}
	if n := len(evs); n == limit {
		resp["next_at"], resp["next_id"] = evs[n-1].At.UTC().Format(time.RFC3339Nano), evs[n-1].ID
	}
	writeJSON(w, http.StatusOK, resp)
}

// handleStudentAnalytics: GET /api/me/analytics/students/{uid}?course=&days=
func (s *Server) handleStudentAnalytics(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	tid, ok := s.analyticsOwner(w, r, c.UID)
	if !ok {
		return
	}
	uid := r.PathValue("uid")
	days := analyticsDays(r)
	courseID := r.URL.Query().Get("course")
	lessonID := ""
	if courseID != "" && len(r.URL.Query().Get("lesson")) <= 64 {
		lessonID = r.URL.Query().Get("lesson") // «Суралцагч бүрээр» таб: нэг хичээл дээрх үзүүлэлт
	}
	data, ss, atts, err := s.buildAnalyticsLesson(r.Context(), tid, courseID, uid, lessonID, days)
	if s.storeErr(w, r, err) {
		return
	}
	f := store.ActivityFilter{TeacherID: tid, CourseID: courseID, UserID: uid, Since: time.Now().AddDate(0, 0, -days)}
	quizLogs, err := s.store.QuizLogs(r.Context(), f, 300)
	if s.storeErr(w, r, err) {
		return
	}
	refs, err := s.store.Reflections(r.Context(), f, 100)
	if s.storeErr(w, r, err) {
		return
	}
	watches, err := s.store.VideoWatches(r.Context(), f)
	if s.storeErr(w, r, err) {
		return
	}
	titleByLesson := map[string]string{}
	for _, x := range ss {
		titleByLesson[x.LessonID] = x.Title
	}
	// Асуулгын үнэлгээ: хичээл бүрт асуултын тоо, зөв нь, дууссан эсэх, оролдлого, анх удаад зөв, дундаж хугацаа, таамаг.
	type quizLessonRow struct {
		quizMasteryRow
		Attempts  int `json:"attempts"`
		FirstTry  int `json:"first_try"` // анхны оролдлогоор зөв хариулсан асуулт
		AvgMs     int `json:"avg_ms"`
		Guesses   int `json:"guesses"`
		Questions int `json:"questions"` // хариулж үзсэн асуулт
	}
	qrows := map[string]*quizLessonRow{}
	var qorder []string
	for _, m := range s.quizMasteryRows(r.Context(), tid, courseID, uid) {
		qrows[m.LessonID] = &quizLessonRow{quizMasteryRow: m}
		qorder = append(qorder, m.LessonID)
		titleByLesson[m.LessonID] = m.Title
	}
	for _, a := range atts { // шалгалтын мөрөнд хичээлийн нэр (багш эндээс дахин нээнэ)
		if _, ok := titleByLesson[a.LessonID]; !ok {
			if l, err := s.store.LessonByID(r.Context(), a.CourseID, a.LessonID); err == nil {
				titleByLesson[a.LessonID] = l.Title
			}
		}
	}
	allLogs, _ := s.store.QuizLogs(r.Context(), f, 20000)
	seen := map[string]bool{}
	for i := len(allLogs) - 1; i >= 0; i-- {
		l := allLogs[i]
		qr := qrows[l.LessonID]
		if qr == nil {
			continue
		}
		qr.Attempts++
		qr.AvgMs += l.Ms
		if l.Ms > 0 && l.Ms < 1500 {
			qr.Guesses++
		}
		if !seen[l.BlockID+"|"+l.LessonID] {
			seen[l.BlockID+"|"+l.LessonID] = true
			qr.Questions++
			if l.Correct {
				qr.FirstTry++
			}
		}
	}
	quizLessons := make([]*quizLessonRow, 0, len(qorder))
	for _, id := range qorder {
		qr := qrows[id]
		if qr.Attempts > 0 {
			qr.AvgMs /= qr.Attempts
		}
		quizLessons = append(quizLessons, qr)
	}
	// Видео хэсэг бүрийг хэдэн удаа үзсэн — алгассан ба давтаж үзсэн хэсгийг харуулна.
	type watchView struct {
		LessonID string `json:"lesson_id"`
		Lesson   string `json:"lesson"`
		Duration int    `json:"duration"`
		Buckets  []int  `json:"buckets"`
	}
	watchRows := make([]watchView, len(watches))
	for i, v := range watches {
		total := (v.Duration + store.VideoBucketSec - 1) / store.VideoBucketSec
		row := make([]int, total)
		for k, n := range v.Buckets {
			if k < total {
				row[k] = n
			}
		}
		watchRows[i] = watchView{LessonID: v.LessonID, Lesson: titleByLesson[v.LessonID], Duration: v.Duration, Buckets: row}
	}
	// Хичээл тус бүрийн нэгтгэл.
	type lessonRow struct {
		LessonID  string `json:"lesson_id"`
		Title     string `json:"title"`
		CourseID  string `json:"course_id"`
		ActiveSec int    `json:"active_sec"`
		TotalSec  int    `json:"total_sec"`
		Sessions  int    `json:"sessions"`
		Violation int    `json:"violations"`
	}
	rows := map[string]*lessonRow{}
	var order []string
	for _, x := range ss {
		lr := rows[x.LessonID]
		if lr == nil {
			lr = &lessonRow{LessonID: x.LessonID, Title: x.Title, CourseID: x.CourseID}
			rows[x.LessonID] = lr
			order = append(order, x.LessonID)
		}
		lr.Sessions++
		lr.ActiveSec += x.ActiveSec
		lr.TotalSec += x.ActiveSec + x.IdleSec + x.AwaySec
		for k, v := range x.Counts {
			if eventInfo[k].Violation {
				lr.Violation += v
			}
		}
	}
	perLesson := make([]*lessonRow, 0, len(order))
	for _, id := range order {
		perLesson = append(perLesson, rows[id])
	}
	if len(ss) > 100 {
		ss = ss[:100]
	}
	var st *StudentStat
	if len(data.Students) > 0 {
		st = data.Students[0]
	}
	writeJSON(w, http.StatusOK, map[string]any{"student": st, "sessions": ss, "lessons": perLesson, "exams": atts, "events": data.Events, "daily": data.Daily, "labels": eventLabels(),
		"quiz_logs": quizLogs, "quiz_lessons": quizLessons, "lesson_titles": titleByLesson, "reflections": refs, "watches": watchRows,
		"blocks": s.teacherStudentBlocks(r, tid, uid, titleByLesson)})
}

func eventLabels() map[string]string {
	out := make(map[string]string, len(eventInfo))
	for k, v := range eventInfo {
		out[k] = v.Label
	}
	return out
}

// handleAnalyticsExport: GET /api/me/analytics/export?course=&student=&days= — Excel-д нээгдэх CSV (UTF-8 BOM).
func (s *Server) handleAnalyticsExport(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	tid, ok := s.analyticsOwner(w, r, c.UID)
	if !ok {
		return
	}
	q := r.URL.Query()
	data, ss, atts, err := s.buildAnalytics(r.Context(), tid, q.Get("course"), q.Get("student"), analyticsDays(r))
	if s.storeErr(w, r, err) {
		return
	}
	name := "angi-tailan"
	if q.Get("student") != "" {
		name = "suragch-tailan"
	}
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s-%s.csv"`, name, time.Now().Format("2006-01-02")))
	_, _ = w.Write([]byte{0xEF, 0xBB, 0xBF}) // UTF-8 BOM: Excel монгол үсгийг зөв уншина
	cw := csv.NewWriter(w)
	_ = cw.Write([]string{"Суралцагч", "Нийт хугацаа (мин)", "Идэвхтэй (мин)", "Идэвхгүй (мин)", "Өөр цонхонд (мин)", "Идэвхтэй хувь %", "Төвлөрөл %", "Анхаарлын индекс %",
		"Хамгаалалтын зөрчил", "Таб шилжсэн", "Хуулах", "Автоматаар зогссон", "Хичээл", "Шалгалтын шилдэг %", "Хаагдсан шалгалт",
		"Асуултад зөв хариулсан %", "Дундаж хариулах хугацаа (сек)", "Таамагласан хариулт", "Асуултыг бүрэн эзэмшсэн хичээл", "Асуулттай хичээл", "Эхний оролдлогоор зөв %", "Эргэцүүлэл бичсэн тоо", "Видео үзэлтийн бүрэн байдал %",
		"Суралцсан өдөр", "Суралцахуйн оноо", "Эрэмбэ", "Эрэмбийн оноо", "Эрэмбэгүй хичээл", "Эрсдэл", "Сүүлд",
		"Самбар дээр (мин)", "Самбарт идэвхтэй (мин)", "Самбарын засвар", "Багийн чат", "Ярьсан (мин)", "Хамтын ажлын оноо",
		"Хамтын ажиллагааны дүн", "Оролцоо", "Хувь нэмэр", "Харилцаа ба харилцан дэмжлэг", "Найзуудын үнэлгээ", "Үнэлэгчийн хариуцлага", "Найдвартай байдал %"})
	csvScore := func(v int) string { // −1 (өгөгдөлгүй) → хоосон нүд
		if v < 0 {
			return ""
		}
		return strconv.Itoa(v)
	}
	risk := map[string]string{"ok": "Хэвийн", "watch": "Анхаарах", "risk": "Эрсдэлтэй"}
	for _, st := range data.Students {
		best := ""
		if st.ExamBest >= 0 {
			best = strconv.Itoa(st.ExamBest)
		}
		accuracy := ""
		if st.QuizTotal > 0 {
			accuracy = strconv.Itoa(st.QuizAccuracy)
		}
		_ = cw.Write([]string{st.Name, strconv.Itoa(st.TotalSec / 60), strconv.Itoa(st.ActiveSec / 60), strconv.Itoa(st.IdleSec / 60), strconv.Itoa(st.AwaySec / 60),
			strconv.Itoa(st.ActivePct), strconv.Itoa(st.Focus), strconv.Itoa(st.Attention), strconv.Itoa(st.Violations), strconv.Itoa(st.Counts["tab_switch"]), strconv.Itoa(st.Counts["copy"]),
			strconv.Itoa(st.Counts["auto_block"]), strconv.Itoa(st.Lessons), best, strconv.Itoa(st.Terminated),
			accuracy, strconv.Itoa(st.QuizAvgMs / 1000), strconv.Itoa(st.QuizGuesses), strconv.Itoa(st.QuizMastered), strconv.Itoa(st.QuizLessons), strconv.Itoa(st.QuizFirstTry), strconv.Itoa(st.Reflections), strconv.Itoa(st.VideoCoverage),
			strconv.Itoa(st.StreakDays), strconv.Itoa(st.LearnScore), st.Rank.Name, strconv.Itoa(st.Rank.Points), strconv.Itoa(st.Rank.Cheated), risk[st.Risk], st.LastAt.Local().Format("2006-01-02 15:04"),
			strconv.Itoa(st.BoardSec / 60), strconv.Itoa(st.BoardActiveSec / 60), strconv.Itoa(st.BoardOps), strconv.Itoa(st.BoardMsgs), strconv.Itoa(st.BoardVoiceSec / 60), strconv.Itoa(st.CollabScore),
			csvScore(collabScoreInt(st.collabRes)), csvScore(st.CollabParts[0]), csvScore(st.CollabParts[1]), csvScore(st.CollabParts[2]), csvScore(st.CollabParts[3]),
			csvScore(st.CollabParts[4]), csvScore(collabConfOr(st.collabRes))})
	}
	if q.Get("student") != "" { // суралцагчийн дэлгэрэнгүй: сесс, шалгалт, лог
		_ = cw.Write(nil)
		_ = cw.Write([]string{"Хичээл", "Эхэлсэн", "Идэвхтэй (мин)", "Нийт (мин)", "Төлөв"})
		for _, x := range ss {
			end := "Үргэлжилж байна"
			if x.Ended {
				end = eventLabel(x.EndReason)
			}
			_ = cw.Write([]string{x.Title, x.StartedAt.Local().Format("2006-01-02 15:04"), strconv.Itoa(x.ActiveSec / 60), strconv.Itoa((x.ActiveSec + x.IdleSec + x.AwaySec) / 60), end})
		}
		_ = cw.Write(nil)
		_ = cw.Write([]string{"Шалгалт", "Огноо", "Оноо %", "Төлөв", "Зөрчил"})
		for _, a := range atts {
			_ = cw.Write([]string{a.LessonID, a.StartedAt.Local().Format("2006-01-02 15:04"), strconv.Itoa(a.Pct), a.Status + " " + a.Reason, strconv.Itoa(a.Violations)})
		}
		_ = cw.Write(nil)
		_ = cw.Write([]string{"Цаг", "Үйл явдал", "Дэлгэрэнгүй"})
		for _, e := range data.Events {
			_ = cw.Write([]string{e.At.Local().Format("2006-01-02 15:04:05"), eventLabel(e.Type), e.Detail})
		}
	}
	cw.Flush()
}

// teacherStudentBlocks — багшийн сургалтууд дахь суралцагчийн идэвхтэй хоригууд (нэртэй).
func (s *Server) teacherStudentBlocks(r *http.Request, teacherID, uid string, titles map[string]string) []LessonBlock {
	courses, _ := s.store.CoursesByTeacher(r.Context(), teacherID, false)
	hours := map[string]int{}
	for _, co := range courses {
		hours[co.ID] = blockMinutes(&co)
	}
	bs := s.lessonBlocks(r.Context(), uid, store.ActivityFilter{TeacherID: teacherID}, func(cid string) int { return hours[cid] })
	out := make([]LessonBlock, 0, len(bs))
	for _, b := range bs {
		if b.Title == "" {
			b.Title = titles[b.LessonID]
		}
		out = append(out, b)
	}
	return out
}

// curveReviews — нэг хичээлийн мартах муруйн үе шатуудаас (reviewStages: анх үзсэнээс 1, 3, 7, 14, 30 хоног) хэд нь
// [since, now] хугацаанд болсон (сануулга очиж, хариу өгөх 24 цаг өнгөрсөн — due), хэдэд нь суралцагч тэр хичээлдээ
// эргэж орсон (done): сануулгаас 12 цагийн өмнөөс дараагийн үе шат хүртэл (сүүлийнхэд 30 хоног) сесс эхэлсэн бол.
func curveReviews(viewed time.Time, visits []time.Time, since, now time.Time) (due, done int) {
	for i, d := range reviewStages {
		at := viewed.AddDate(0, 0, d)
		if at.Before(since) || at.Add(24*time.Hour).After(now) {
			continue
		}
		end := viewed.AddDate(0, 0, d+30)
		if i+1 < len(reviewStages) {
			end = viewed.AddDate(0, 0, reviewStages[i+1])
		}
		due++
		from := at.Add(-12 * time.Hour)
		for _, v := range visits {
			if !v.Before(from) && v.Before(end) {
				done++
				break
			}
		}
	}
	return due, done
}
