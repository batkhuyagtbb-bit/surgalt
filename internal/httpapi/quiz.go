package httpapi

import (
	"hash/fnv"
	"math/rand/v2"
	"regexp"
	"slices"
	"strings"
	"unicode"
	"unicode/utf8"

	"surgalt/internal/files"
	"surgalt/internal/store"
)

// QuizAnswer — суралцагчийн хариулт (асуултын төрлөөс хамаарч нэг талбар).
type QuizAnswer struct {
	Answer []int     `json:"answer,omitempty"` // single / multi: сонгосон хувилбарууд
	Text   string    `json:"text,omitempty"`   // text: бичсэн хариулт
	Match  []int     `json:"match,omitempty"`  // match: зүүн мөр бүрт сонгосон баруун (харагдаж буй дарааллын) индекс
	Point  []float64 `json:"point,omitempty"`  // image: дарсан цэг [x, y] хувиар
	Order  []int     `json:"order,omitempty"`  // order: суралцагчийн байрлуулсан дараалал (харагдаж буй индексүүд)
	Fills  []string  `json:"fills,omitempty"`  // fill: хоосон зай бүрт бичсэн үг
	Groups []int     `json:"groups,omitempty"` // group: харагдаж буй зүйл бүрт сонгосон ангилал
}

var quizKinds = map[string]string{"single": "нэг сонголттой", "multi": "олон сонголттой", "text": "бичгээр хариулах", "match": "харгалзуулах", "image": "зурган дээр заах",
	"order": "дараалалд оруулах", "fill": "хоосон зай нөхөх", "group": "ангилах"}

// fillRe — нөхөх асуултын хоосон зай: [[зөв хариулт|өөр зөв хувилбар]].
var fillRe = regexp.MustCompile(`\[\[([^\[\]]*)\]\]`)

// fillBlanks — хоосон зай бүрийн зөвд тооцох хариултууд.
func fillBlanks(question string) [][]string {
	var out [][]string
	for _, m := range fillRe.FindAllStringSubmatch(question, -1) {
		var alts []string
		for _, a := range strings.Split(m[1], "|") {
			if a = strings.TrimSpace(a); a != "" {
				alts = append(alts, a)
			}
		}
		out = append(out, alts)
	}
	return out
}

// shufflePerm — order/group төрлийн зүйлсийг суралцагчид холих тогтмол дараалал (matchPerm-ээс өөр үр).
func shufflePerm(blockID string, n int) []int { return matchPerm(blockID+"~", n) }

// quizView — асуултыг суралцагчид харуулах холилтын түлхүүр. Seed нь энгийн асуултад блокийн ID (хүн бүрт ижил),
// хариулт холих шалгалтад оролдлого+блок (оролдлого бүрт өөр). Mix үед нэг/олон сонголттой асуултын хувилбарууд ч
// холилдоно. Бүх дараалал Seed-ээс тогтмол гардаг тул хадгалахгүйгээр дүгнэхэд дахин гаргана.
type quizView struct {
	Seed string
	Mix  bool
	// N — оролдлого эхлэх үеийн хувилбарын тоо (0 = одоогийнх). Багш шалгалтын дундуур хувилбар нэмбэл хуучнууд нь
	// суралцагчийн харсан байрлалдаа үлдэж, шинэ нь араас нь (холилтгүй) гарна — дүгнэлт зөрөхгүй.
	N int
}

func plainView(blockID string) quizView { return quizView{Seed: blockID} }

// attemptQuizView — шалгалтын оролдлогын асуултын харагдац (эхлэх үед хариулт холихоор тохируулсан бол).
func attemptQuizView(a *store.ExamAttempt, blockID string) quizView {
	if a != nil && a.Mix && a.ID != "" {
		return quizView{Seed: a.ID + ":" + blockID, Mix: true, N: a.OptN[blockID]}
	}
	return plainView(blockID)
}

// optPerm — нэг/олон сонголттой асуултын хувилбаруудын холих дараалал: view[j] = Options[perm[j]]. Холихгүй бол nil.
// matchPerm-ээс ялгаатай нь анхны дараалал ч гарч болно (тэгш санамсаргүй) — эс бөгөөс 2 хувилбартай асуулт хүн бүрт
// ижилхэн урвуу гарна.
func (v quizView) optPerm(n int) []int {
	if !v.Mix || n < 2 {
		return nil
	}
	if v.N > 1 && v.N < n {
		p := seededPerm(v.Seed+"#", v.N)
		for i := v.N; i < n; i++ {
			p = append(p, i)
		}
		return p
	}
	return seededPerm(v.Seed+"#", n)
}

// seededPerm — үрээс тогтмол гарах тэгш санамсаргүй сэлгэмэл.
func seededPerm(seed string, n int) []int {
	h := fnv.New64a()
	_, _ = h.Write([]byte(seed))
	return rand.New(rand.NewPCG(h.Sum64(), 0x0b75)).Perm(n)
}

// validateQuiz нь асуултыг төрлөөр нь шалгаж цэвэрлэнэ.
func validateQuiz(q *store.Quiz, teacherID string) string {
	q.Kind = q.QuizKind()
	if quizKinds[q.Kind] == "" {
		return "асуултын төрлөө сонгоно уу"
	}
	q.Question, q.Explain, q.Image = strings.TrimSpace(q.Question), strings.TrimSpace(q.Explain), stripSig(strings.TrimSpace(q.Image))
	q.Level = strings.TrimSpace(q.Level)
	name := "«" + q.Question + "» асуулт"
	switch {
	case q.Level != "" && store.QuizLevels[q.Level] == "":
		return name + ": түвшин хөнгөн, дунд, хүнд-ийн аль нэг байх ёстой"
	case q.Question == "" || utf8.RuneCountInString(q.Question) > 1000:
		return "асуулт 1-1000 тэмдэгт байх ёстой"
	case utf8.RuneCountInString(q.Explain) > 1000:
		return "тайлбар 1000 тэмдэгтээс хэтрэхгүй байх ёстой"
	case q.Points < 0 || q.Points > 100:
		return "оноо 0-100 хооронд байх ёстой"
	case len(q.Hints) > 3:
		return name + ": 3 хүртэл сэжүүр бичих боломжтой"
	case q.Image != "" && (len(q.Image) > maxBlockURL || (!validURL(q.Image) && !files.OwnedBy(q.Image, teacherID))):
		return name + ": зургаа өөрийн файлын сангаас сонгох эсвэл http(s) холбоос оруулна уу"
	}
	trimAll := func(xs []string, max int) bool {
		for i := range xs {
			xs[i] = strings.TrimSpace(xs[i])
			if xs[i] == "" || utf8.RuneCountInString(xs[i]) > max {
				return false
			}
		}
		return true
	}
	q.HintN, q.Blanks = 0, 0
	hints := q.Hints[:0]
	for _, h := range q.Hints {
		if h = strings.TrimSpace(h); h != "" {
			if utf8.RuneCountInString(h) > 300 {
				return name + ": сэжүүр 300 тэмдэгтээс хэтрэхгүй байх ёстой"
			}
			hints = append(hints, h)
		}
	}
	if q.Hints = hints; len(hints) == 0 {
		q.Hints = nil
	}
	switch q.Kind {
	case "order":
		q.Correct, q.Answers, q.Left, q.Right, q.Spot, q.Multi = nil, nil, nil, nil, nil, false
		if len(q.Options) < 2 || len(q.Options) > maxQuizOptions || !trimAll(q.Options, 300) {
			return name + ": зөв дарааллаар нь 2-8 зүйл бичнэ үү"
		}
	case "fill":
		q.Options, q.Correct, q.Answers, q.Left, q.Right, q.Spot, q.Multi = nil, nil, nil, nil, nil, nil, false
		bl := fillBlanks(q.Question)
		if len(bl) < 1 || len(bl) > 10 {
			return name + ": нөхөх үгээ [[давхар хаалтанд]] бичнэ үү (1-10 хоосон зай)"
		}
		for _, alts := range bl {
			if len(alts) == 0 {
				return name + ": хоосон [[ ]] байна — дотор нь зөв хариултыг бичнэ үү"
			}
		}
	case "group":
		q.Answers, q.Right, q.Spot, q.Multi = nil, nil, nil, false
		if len(q.Left) < 2 || len(q.Left) > 4 || !trimAll(q.Left, 100) {
			return name + ": 2-4 ангилал бичнэ үү"
		}
		if len(q.Options) < 2 || len(q.Options) > 12 || !trimAll(q.Options, 200) {
			return name + ": ангилах 2-12 зүйл бичнэ үү"
		}
		if len(q.Correct) != len(q.Options) {
			return name + ": зүйл бүрийн ангиллыг сонгоно уу"
		}
		for _, c := range q.Correct {
			if c < 0 || c >= len(q.Left) {
				return name + ": зүйл бүрийн ангиллыг сонгоно уу"
			}
		}
	case "single", "multi":
		q.Multi = q.Kind == "multi"
		q.Answers, q.Left, q.Right, q.Spot = nil, nil, nil, nil
		if len(q.Options) < 2 || len(q.Options) > maxQuizOptions {
			return name + " 2-8 хариулттай байх ёстой"
		}
		if !trimAll(q.Options, 300) {
			return name + "ын хариулт хоосон эсвэл хэт урт байна"
		}
		slices.Sort(q.Correct)
		q.Correct = slices.Compact(q.Correct)
		if len(q.Correct) == 0 {
			return name + "ын зөв хариултыг сонгоно уу"
		}
		for _, c := range q.Correct {
			if c < 0 || c >= len(q.Options) {
				return "зөв хариултын дугаар буруу"
			}
		}
		if !q.Multi && len(q.Correct) != 1 {
			return name + ": нэг сонголттой асуултад зөвхөн нэг зөв хариулт байх ёстой"
		}
	case "text":
		q.Options, q.Correct, q.Left, q.Right, q.Spot, q.Multi = nil, nil, nil, nil, nil, false
		if len(q.Answers) < 1 || len(q.Answers) > 10 || !trimAll(q.Answers, 200) {
			return name + ": зөвд тооцох 1-10 хариулт бичнэ үү"
		}
	case "match":
		q.Options, q.Correct, q.Answers, q.Spot, q.Multi = nil, nil, nil, nil, false
		if len(q.Left) < 2 || len(q.Left) > 10 || len(q.Left) != len(q.Right) {
			return name + ": 2-10 хос бөглөнө үү"
		}
		if !trimAll(q.Left, 200) || !trimAll(q.Right, 200) {
			return name + ": хос бүрийн хоёр талыг бөглөнө үү"
		}
	case "image":
		q.Options, q.Correct, q.Answers, q.Left, q.Right, q.Multi = nil, nil, nil, nil, nil, false
		if q.Image == "" {
			return name + ": зураг оруулна уу"
		}
		if q.Spot == nil || q.Spot.X < 0 || q.Spot.X > 100 || q.Spot.Y < 0 || q.Spot.Y > 100 || q.Spot.R < 1 || q.Spot.R > 50 {
			return name + ": зураг дээр зөв хэсгийг дарж тэмдэглэнэ үү"
		}
	}
	return ""
}

// matchPerm — харгалзуулах асуултын баруун баганын холих дараалал. Блокийн ID-гаас тогтмол
// гардаг тул сервер хадгалахгүйгээр дахин гаргана. view[j] = Right[perm[j]].
func matchPerm(blockID string, n int) []int {
	h := fnv.New64a()
	_, _ = h.Write([]byte(blockID))
	r := rand.New(rand.NewPCG(h.Sum64(), 0x5eed))
	p := r.Perm(n)
	if n > 1 && slices.Equal(p, identity(n)) { // хэзээ ч шууд таарахгүй
		p[0], p[1] = p[1], p[0]
	}
	return p
}

func identity(n int) []int {
	p := make([]int, n)
	for i := range p {
		p[i] = i
	}
	return p
}

// normText: том жижиг үсэг, илүүдэл зай, төгсгөлийн цэг таслалыг үл тооно.
func normText(s string) string {
	s = strings.ToLower(strings.Join(strings.Fields(s), " "))
	return strings.TrimRightFunc(s, func(r rune) bool { return unicode.IsPunct(r) })
}

// gradeQuiz — хариулт зөв эсэх (энгийн асуулт: блокийн ID-гаар холисон харагдац).
func gradeQuiz(blockID string, q *store.Quiz, a QuizAnswer) bool {
	return gradeQuizV(plainView(blockID), q, a)
}

// gradeQuizV — суралцагчийн харсан (v) дарааллын индексүүдээр ирсэн хариултыг шалгана.
func gradeQuizV(v quizView, q *store.Quiz, a QuizAnswer) bool {
	blockID := v.Seed
	switch q.QuizKind() {
	case "single", "multi":
		ans := slices.Clone(a.Answer)
		if p := v.optPerm(len(q.Options)); p != nil { // харагдах индекс → багшийн бичсэн индекс
			for k, j := range ans {
				if j < 0 || j >= len(p) {
					return false
				}
				ans[k] = p[j]
			}
		}
		slices.Sort(ans)
		return slices.Equal(slices.Compact(ans), q.Correct)
	case "text":
		t := normText(a.Text)
		return t != "" && slices.ContainsFunc(q.Answers, func(x string) bool { return normText(x) == t })
	case "match":
		perm := matchPerm(blockID, len(q.Left))
		if len(a.Match) != len(q.Left) {
			return false
		}
		for i, j := range a.Match {
			if j < 0 || j >= len(perm) || perm[j] != i {
				return false
			}
		}
		return true
	case "image":
		if q.Spot == nil || len(a.Point) != 2 {
			return false
		}
		dx, dy := a.Point[0]-q.Spot.X, a.Point[1]-q.Spot.Y
		return dx*dx+dy*dy <= q.Spot.R*q.Spot.R
	case "order":
		perm := shufflePerm(blockID, len(q.Options))
		if len(a.Order) != len(perm) {
			return false
		}
		for k, j := range a.Order {
			if j < 0 || j >= len(perm) || perm[j] != k {
				return false
			}
		}
		return true
	case "fill":
		bl := fillBlanks(q.Question)
		if len(a.Fills) != len(bl) {
			return false
		}
		for i, alts := range bl {
			t := normText(a.Fills[i])
			if t == "" || !slices.ContainsFunc(alts, func(x string) bool { return normText(x) == t }) {
				return false
			}
		}
		return true
	case "group":
		perm := shufflePerm(blockID, len(q.Options))
		if len(a.Groups) != len(perm) || len(q.Correct) != len(perm) {
			return false
		}
		for j, g := range a.Groups {
			if g != q.Correct[perm[j]] {
				return false
			}
		}
		return true
	}
	return false
}

// answered — хоосон хариулт эсэх.
func (a QuizAnswer) empty() bool {
	return len(a.Answer) == 0 && strings.TrimSpace(a.Text) == "" && len(a.Match) == 0 && len(a.Point) == 0 && len(a.Order) == 0 && len(a.Fills) == 0 && len(a.Groups) == 0
}

// revealQuiz — хариулсны дараа харуулах зөв хариулт.
func revealQuiz(blockID string, q *store.Quiz) map[string]any {
	return revealQuizV(plainView(blockID), q)
}

// revealQuizV — зөв хариултыг суралцагчийн харсан (v) дарааллын индексээр буцаана.
func revealQuizV(v quizView, q *store.Quiz) map[string]any {
	blockID := v.Seed
	out := map[string]any{"explain": q.Explain}
	switch q.QuizKind() {
	case "single", "multi":
		if p := v.optPerm(len(q.Options)); p != nil {
			inv := make([]int, len(p)) // багшийн индекс → харагдах индекс
			for j, i := range p {
				inv[i] = j
			}
			ans := make([]int, 0, len(q.Correct))
			for _, c := range q.Correct {
				if c >= 0 && c < len(inv) {
					ans = append(ans, inv[c])
				}
			}
			slices.Sort(ans)
			out["answer"] = ans
		} else {
			out["answer"] = q.Correct
		}
	case "text":
		out["answers"] = q.Answers
	case "match":
		perm := matchPerm(blockID, len(q.Left))
		m := make([]int, len(q.Left))
		for j, i := range perm {
			m[i] = j
		}
		out["match"] = m
	case "image":
		out["spot"] = q.Spot
	case "order":
		perm := shufflePerm(blockID, len(q.Options))
		m := make([]int, len(perm))
		for j, i := range perm {
			m[i] = j
		}
		out["order"] = m
	case "fill":
		bl := fillBlanks(q.Question)
		fs := make([]string, len(bl))
		for i, alts := range bl {
			if len(alts) > 0 {
				fs[i] = alts[0]
			}
		}
		out["fills"] = fs
	case "group":
		perm := shufflePerm(blockID, len(q.Options))
		g := make([]int, len(perm))
		for j, i := range perm {
			if i < len(q.Correct) {
				g[j] = q.Correct[i]
			}
		}
		out["groups"] = g
	}
	return out
}

// viewerQuiz — суралцагчид илгээх хуулбар: зөв хариултгүй, баруун багана холилдсон.
func (s *Server) viewerQuiz(blockID string, q *store.Quiz) *store.Quiz {
	return s.viewerQuizV(plainView(blockID), q)
}

// viewerQuizV — viewerQuiz, харагдацын түлхүүрээр (шалгалтын оролдлогод хариултын хувилбарууд ч холилдоно).
func (s *Server) viewerQuizV(qv quizView, q *store.Quiz) *store.Quiz {
	blockID := qv.Seed
	v := store.Quiz{Kind: q.QuizKind(), Question: q.Question, Options: slices.Clone(q.Options), Multi: q.QuizKind() == "multi", Left: slices.Clone(q.Left), Points: q.Points, Level: q.Level, HintN: len(q.Hints)}
	switch v.Kind {
	case "single", "multi":
		if p := qv.optPerm(len(q.Options)); p != nil {
			for j, i := range p {
				v.Options[j] = q.Options[i]
			}
		}
	case "order", "group": // зүйлсийг холино (order-т зөв дараалал, group-т багшийн бичсэн бүлэглэл нь мэдэгдэхгүй)
		perm := shufflePerm(blockID, len(q.Options))
		for j, i := range perm {
			v.Options[j] = q.Options[i]
		}
	case "fill": // зөв үгсийг хасаж, хоосон зайг [[ ]] болгоно
		v.Blanks = len(fillBlanks(q.Question))
		v.Question = fillRe.ReplaceAllString(q.Question, "[[ ]]")
	}
	if q.Image != "" {
		v.Image = s.media(q.Image)
	}
	if len(q.Right) > 0 {
		perm := matchPerm(blockID, len(q.Right))
		v.Right = make([]string, len(perm))
		for j, i := range perm {
			v.Right[j] = q.Right[i]
		}
	}
	return &v
}

// quizPoints — шалгалтын оноо (0 бол 1).
func quizPoints(q *store.Quiz) float64 {
	if q.Points <= 0 {
		return 1
	}
	return float64(q.Points)
}
