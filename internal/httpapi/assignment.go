package httpapi

import (
	"context"
	"fmt"
	"io"
	"math"
	"mime"
	"net/http"
	"slices"
	"sort"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"surgalt/internal/files"
	"surgalt/internal/store"
)

// Шалгалт, даалгаврын дуусах хугацаа ба хоцорсон тохиолдлын бодлого (төлбөргүй / төлбөртэй / хаалттай),
// даалгаврын хариу илгээх, багш дүгнэх.

// DueState — суралцагчид одоо юу харагдах вэ: эхлээгүй / нээлттэй / хоцорсон (төлбөргүй, төлбөртэй, хаалттай),
// оролцооны төлбөр (шууд төлбөртэй шалгалт). Fee = одоо төлөх нийт дүн (оролцоо + хоцролт).
type DueState struct {
	StartAt    *time.Time `json:"start_at,omitempty"`
	At         *time.Time `json:"at,omitempty"`
	Policy     string     `json:"policy,omitempty"` // free | paid | closed
	NotStarted bool       `json:"not_started"`      // эхлэх цаг болоогүй
	Late       bool       `json:"late"`             // дуусах хугацаа өнгөрсөн
	Open       bool       `json:"open"`             // одоо илгээж/өгч болно
	NeedPay    bool       `json:"need_pay"`         // төлбөр төлж нээнэ (оролцоо ба/эсвэл хоцролт)
	Closed     bool       `json:"closed"`           // хаалттай
	Fee        int64      `json:"fee,omitempty"`    // одоо төлөх нийт дүн
	EntryFee   int64      `json:"entry_fee,omitempty"`
	LateFee    int64      `json:"late_fee,omitempty"`
	Paid       bool       `json:"paid,omitempty"`      // шаардлагатай төлбөрүүд төлөгдсөн
	NeedLate   bool       `json:"need_late,omitempty"` // хоцролтын төлбөр дутуу
	NeedEntry  bool       `json:"need_entry,omitempty"`
}

func dueStateOf(d store.Due, latePass, feePass bool, now time.Time) DueState {
	ds := DueState{StartAt: d.StartAt, At: d.At, Policy: d.Late, Open: true, EntryFee: d.Fee}
	if d.StartAt != nil && now.Before(*d.StartAt) {
		ds.NotStarted, ds.Open = true, false
		return ds
	}
	if d.At != nil && now.After(*d.At) {
		ds.Late = true
		switch d.Late {
		case "closed":
			ds.Open, ds.Closed = false, true
			return ds
		case "paid":
			ds.LateFee = d.LateFee
			if !latePass {
				ds.NeedLate = true
			}
		}
	}
	if d.Fee > 0 && !feePass {
		ds.NeedEntry = true
	}
	if ds.NeedLate || ds.NeedEntry {
		ds.Open, ds.NeedPay = false, true
		if ds.NeedEntry {
			ds.Fee += d.Fee
		}
		if ds.NeedLate {
			ds.Fee += d.LateFee
		}
	} else if d.Fee > 0 || (ds.Late && d.Late == "paid") {
		ds.Paid = true
	}
	return ds
}

func validateDue(d *store.Due) string {
	switch {
	case d.Late != "" && store.LatePolicies[d.Late] == "":
		return "хугацаа хэтэрсэн үеийн нөхцөлөө сонгоно уу: төлбөргүй, төлбөртэй эсвэл хаалттай"
	case d.Late == "paid" && (d.LateFee <= 0 || d.LateFee > maxPrice):
		return "хугацаа хэтэрсэн үеийн төлбөрийг заана уу (1-100,000,000₮)"
	case d.Late != "paid" && d.LateFee != 0:
		d.LateFee = 0
	}
	if d.Fee < 0 || d.Fee > maxPrice {
		return "оролцооны төлбөр 0-100,000,000₮ хооронд байх ёстой"
	}
	if d.StartAt != nil && d.StartAt.IsZero() {
		d.StartAt = nil
	}
	if d.At != nil && d.At.IsZero() {
		d.At = nil
	}
	if d.StartAt != nil && d.At != nil && !d.At.After(*d.StartAt) {
		return "дуусах цаг эхлэх цагаас хойш байх ёстой"
	}
	return ""
}

func validateAssignment(a *store.Assignment) string {
	if a == nil {
		return ""
	}
	switch a.Grading {
	case "", "score": // тоогоор
		a.Grading, a.Rubric = "", nil
		if a.MaxScore <= 0 {
			a.MaxScore = 100
		}
		if a.MaxScore > 1000 {
			return "даалгаврын дээд оноо 1-1000 хооронд байх ёстой"
		}
	case "rubric": // рубрикаар: дээд оноо = шалгуур бүрийн хамгийн их онооны нийлбэр
		if msg := validateRubric(a.Rubric); msg != "" {
			return msg
		}
		if a.MaxScore = a.Rubric.Max(); a.MaxScore <= 0 {
			return "рубрикийн нийт оноо 0-ээс их байх ёстой"
		}
	default:
		return "үнэлэх аргаа сонгоно уу"
	}
	a.AllowFiles = false // хариу зөвхөн текст ба холбоосоор — файл илгээхгүй
	if a.PeerN < 0 || a.PeerN > 3 {
		return "бие биенээ үнэлэх хариуны тоо 0-3 хооронд байх ёстой"
	}
	if a.Words < 0 || a.Words > 5000 {
		return "үгийн тооны баримжаа 0-5000 хооронд байх ёстой"
	}
	return validateDue(&a.Due)
}

// validateRubric — 2-8 түвшин (багана), 1-20 шалгуур (мөр); нүд бүр 0-1000 оноо, 500 хүртэл тэмдэгтийн тайлбартай.
func validateRubric(r *store.Rubric) string {
	if r == nil || len(r.Levels) < 2 || len(r.Levels) > 8 {
		return "рубрик 2-8 түвшинтэй (багана) байх ёстой"
	}
	if len(r.Criteria) == 0 || len(r.Criteria) > 20 {
		return "рубрик 1-20 шалгууртай (мөр) байх ёстой"
	}
	for i := range r.Levels {
		r.Levels[i] = strings.TrimSpace(r.Levels[i])
		if n := utf8.RuneCountInString(r.Levels[i]); n == 0 || n > 60 {
			return fmt.Sprintf("%d-р түвшний нэр 1-60 тэмдэгт байх ёстой", i+1)
		}
	}
	seen := map[string]bool{}
	for i := range r.Criteria {
		c := &r.Criteria[i]
		c.ID = fixBlockID(c.ID, seen)
		seen[c.ID] = true
		c.Name = strings.TrimSpace(c.Name)
		if n := utf8.RuneCountInString(c.Name); n == 0 || n > 200 {
			return fmt.Sprintf("%d-р шалгуурын нэр 1-200 тэмдэгт байх ёстой", i+1)
		}
		pts, desc := make([]int, len(r.Levels)), make([]string, len(r.Levels))
		for j := range r.Levels {
			if j < len(c.Points) {
				pts[j] = c.Points[j]
			}
			if pts[j] < 0 || pts[j] > 1000 {
				return fmt.Sprintf("«%s» шалгуурын оноо 0-1000 хооронд байх ёстой", c.Name)
			}
			if j < len(c.Desc) {
				desc[j] = strings.TrimSpace(c.Desc[j])
			}
			if utf8.RuneCountInString(desc[j]) > 500 {
				return fmt.Sprintf("«%s» шалгуурын тайлбар 500 тэмдэгтээс хэтрэхгүй байх ёстой", c.Name)
			}
		}
		c.Points, c.Desc = pts, desc
	}
	if r.Max() > 10000 {
		return "рубрикийн нийт оноо 10000-аас хэтрэхгүй байх ёстой"
	}
	return ""
}

// passes — хоцролтын ба оролцооны төлбөрийг төлсөн эсэх (явцын тэмдгүүд; хичээлийг үзээгүй, зөвхөн эрхтэй мөрийнх ч).
func (s *Server) passes(r *http.Request, uid, courseID, lessonID string) (late, fee bool) {
	ps, err := s.store.LessonPasses(r.Context(), uid, courseID)
	if err != nil {
		return false, false
	}
	q := ps[lessonID]
	return q[store.LatePassKey], q[store.FeePassKey]
}

// dueFor — тухайн хичээлийн (шалгалт эсвэл даалгавар) хугацааны төлөв; багшид үргэлж нээлттэй.
func (s *Server) dueFor(r *http.Request, uid string, course *store.Course, l *store.Lesson) DueState {
	var d store.Due
	switch {
	case l.Exam != nil:
		d = l.Exam.Due
	case l.Assignment != nil:
		d = l.Assignment.Due
	}
	if tutors(r.Context(), course, uid) {
		return DueState{StartAt: d.StartAt, At: d.At, Policy: d.Late, Open: true, EntryFee: d.Fee}
	}
	lp, fp := s.passes(r, uid, course.ID, l.ID)
	if !fp && d.Fee > 0 && s.boughtLesson(r.Context(), uid, course.ID, l.ID) {
		fp = true // хичээлийг тусад нь худалдаж авсан — оролцооны төлбөрийг дахин авахгүй
	}
	return dueStateOf(d, lp, fp, time.Now())
}

// boughtLesson — суралцагч энэ хичээлийг тусад нь (хичээлийн үнээр) худалдаж авсан эсэх.
// Шалгалт/даалгаврын хичээлийн үнэ төлсөн бол түүний оролцооны төлбөрт тооцогдоно (давхар төлбөргүй).
func (s *Server) boughtLesson(ctx context.Context, uid, courseID, lessonID string) bool {
	ids, err := s.store.PurchasedLessons(ctx, uid, courseID)
	return err == nil && slices.Contains(ids, lessonID)
}

// dueBlocked — эхлээгүй/хаалттай (423) эсвэл төлбөр шаардлагатай (402) бол хариулаад true.
func dueBlocked(w http.ResponseWriter, ds DueState) bool {
	switch {
	case ds.NotStarted:
		writeJSON(w, http.StatusLocked, map[string]any{"error": "даалгавар хараахан нээгдээгүй байна. Эхлэх цаг: " + ds.StartAt.Local().Format("01/02 15:04"), "due": ds})
		return true
	case ds.Closed:
		writeJSON(w, http.StatusLocked, map[string]any{"error": "даалгаврын хугацаа дууссан тул хаагдсан", "due": ds})
		return true
	case ds.NeedPay:
		msg := fmt.Sprintf("%d₮ оролцооны төлбөр төлж нээнэ үү", ds.Fee)
		if ds.NeedLate {
			msg = fmt.Sprintf("хугацаа хэтэрсэн — %d₮ төлж нээнэ үү", ds.Fee)
		}
		writeJSON(w, http.StatusPaymentRequired, map[string]any{"error": msg, "due": ds})
		return true
	}
	return false
}

// handleLatePay: POST .../late-pay — хоцорсон шалгалт/даалгаврыг нээх захиалга.
func (s *Server) handleLatePay(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, l, ok := s.lessonForUser(w, r, c.UID, r.PathValue("id"), r.PathValue("lid"))
	if !ok {
		return
	}
	ds := s.dueFor(r, c.UID, course, l)
	if !ds.NeedPay {
		writeJSON(w, http.StatusOK, map[string]any{"unlocked": true, "due": ds})
		return
	}
	kind := store.OrderKindFee
	if ds.NeedLate {
		kind = store.OrderKindLate // хоцролт + (дутуу бол) оролцоо нэг төлбөрөөр
	}
	o, err := s.store.CreateOrGetPendingPassOrder(r.Context(), c.UID, course, l, kind, ds.Fee)
	if s.storeErr(w, r, err) {
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"unlocked": false, "order": o,
		"payment": s.paymentInfo(r, o)})
}

func (s *Server) subView(sub *store.Submission) map[string]any {
	urls := make([]map[string]string, 0, len(sub.Files))
	for _, p := range sub.Files {
		name := p[strings.LastIndexByte(p, '/')+1:]
		if i := strings.Index(name, "__"); i >= 0 {
			name = name[i+2:]
		}
		urls = append(urls, map[string]string{"name": name, "url": s.media(p)})
	}
	links := sub.Links
	if links == nil {
		links = []string{}
	}
	out := map[string]any{"user_id": sub.UserID, "user_name": sub.UserName, "text": sub.Text, "files": urls, "links": links,
		"submitted_at": sub.SubmittedAt, "late": sub.Late, "tab_switches": sub.TabSwitches, "html": sub.HTML, "feedback": sub.Feedback, "graded_at": sub.GradedAt}
	if sub.Score != nil {
		out["score"] = *sub.Score
	}
	if len(sub.Rubric) > 0 {
		out["rubric"] = sub.Rubric
	}
	if n := len(sub.Peers); n > 0 { // ангийн найзуудын үнэлгээ: тоо, дундаж (хэн өгснийг peerView зөвхөн багшид нэмнэ)
		sum := 0
		for _, p := range sub.Peers {
			sum += p.Score
		}
		out["peer_n"], out["peer_avg"] = n, int(math.Round(float64(sum)/float64(n)))
	}
	return out
}

// handleAssignmentInfo: GET .../assignment — даалгаврын нөхцөл, хугацаа, өөрийн хариу.
func (s *Server) handleAssignmentInfo(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, l, ok := s.lessonForUser(w, r, c.UID, r.PathValue("id"), r.PathValue("lid"))
	if !ok {
		return
	}
	if l.Assignment == nil {
		writeErr(w, http.StatusNotFound, "энэ хичээл даалгавар биш")
		return
	}
	out := map[string]any{"assignment": l.Assignment, "due": s.dueFor(r, c.UID, course, l)}
	if sub, err := s.store.SubmissionFor(r.Context(), c.UID, l.ID); err == nil {
		v := s.subView(sub)
		v["peers"] = peerAnon(sub.Peers) // үнэлэгчийн нэргүй: оноо, сэтгэгдэл л
		out["submission"] = v
	}
	writeJSON(w, http.StatusOK, out)
}

const maxSubmissionFiles = 3

// handleSubmit: POST .../submit — multipart (text, file...) эсвэл JSON {text}. Дахин илгээвэл шинэчлэгдэнэ.
func (s *Server) handleSubmit(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, l, ok := s.lessonForUser(w, r, c.UID, r.PathValue("id"), r.PathValue("lid"))
	if !ok {
		return
	}
	if l.Assignment == nil {
		writeErr(w, http.StatusNotFound, "энэ хичээл даалгавар биш")
		return
	}
	if tutors(r.Context(), course, c.UID) {
		writeErr(w, http.StatusBadRequest, "багш өөрийн даалгаварт хариу илгээх боломжгүй")
		return
	}
	ds := s.dueFor(r, c.UID, course, l)
	if dueBlocked(w, ds) {
		return
	}
	sub := &store.Submission{UserID: c.UID, UserName: s.displayName(r.Context(), c.UID, c.Name), CourseID: course.ID, LessonID: l.ID,
		TeacherID: course.TeacherID, SubmittedAt: time.Now(), Late: ds.Late, Files: []string{}, Links: []string{}}
	var rawLinks []string
	ct, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if ct == "multipart/form-data" {
		mr, err := r.MultipartReader()
		if err != nil {
			writeErr(w, http.StatusBadRequest, "multipart/form-data хэлбэрээр илгээнэ үү")
			return
		}
		var quota int64 = -1
		for {
			part, err := mr.NextPart()
			if err == io.EOF {
				break
			}
			if err != nil {
				writeErr(w, http.StatusBadRequest, "илгээлт тасарлаа — дахин оролдоно уу")
				return
			}
			if part.FormName() == "text" {
				b, _ := io.ReadAll(io.LimitReader(part, 60_000))
				sub.Text = string(b)
				continue
			}
			if part.FormName() == "links" { // мөр эсвэл таслалаар тусгаарласан холбоосууд
				b, _ := io.ReadAll(io.LimitReader(part, 10_000))
				rawLinks = append(rawLinks, strings.FieldsFunc(string(b), func(r rune) bool { return r == '\n' || r == ',' || r == ' ' })...)
				continue
			}
			if part.FileName() == "" {
				continue
			}
			if !l.Assignment.AllowFiles { // одоогоор үргэлж: хариуг текст, холбоосоор илгээнэ
				writeErr(w, http.StatusBadRequest, "энэ даалгаварт файл хавсаргах боломжгүй — хариугаа бичих эсвэл холбоос (Google Docs, видео г.м.) оруулна уу")
				return
			}
			if len(sub.Files) >= maxSubmissionFiles {
				writeErr(w, http.StatusBadRequest, fmt.Sprintf("дээд тал нь %d файл хавсаргах боломжтой", maxSubmissionFiles))
				return
			}
			if quota < 0 { // багшийн сангийн багтаамжид хадгална
				u, err := s.store.UserByID(r.Context(), course.TeacherID)
				if s.storeErr(w, r, err) {
					return
				}
				quota = s.quotaOf(u)
			}
			info, err := s.files.Save(course.TeacherID, files.Private, "daalgavar_"+tail(c.UID, 6)+"_"+part.FileName(), part, quota)
			if err != nil {
				s.filesErr(w, err)
				return
			}
			sub.Files = append(sub.Files, info.Path)
		}
	} else {
		var in struct {
			Text        string   `json:"text"`
			Links       []string `json:"links"`
			TabSwitches int      `json:"tab_switches"` // хариу бичих явцад таб сольсон тоо (хөтчөөс)
			HTML        string   `json:"html"`         // текст засварлагчийн HTML (цэвэрлэгдэнэ; Text нь түүнээс гарна)
		}
		if !decode(w, r, &in) {
			return
		}
		sub.Text, rawLinks, sub.TabSwitches = in.Text, in.Links, max(0, min(in.TabSwitches, 1000))
		if strings.TrimSpace(in.HTML) != "" {
			if len(in.HTML) > 120_000 {
				writeErr(w, http.StatusBadRequest, "хариу хэт урт байна")
				return
			}
			out, text, _ := sanitizeRich(in.HTML, "") // зураг, файл оруулахгүй — зөвхөн текстийн хэлбэржүүлэлт
			sub.HTML, sub.Text = out, strings.TrimSpace(text)
		}
	}
	for _, u := range rawLinks {
		u = strings.TrimSpace(u)
		if u == "" {
			continue
		}
		if !validURL(u) || len(u) > 500 {
			writeErr(w, http.StatusBadRequest, "холбоос http(s)://-ээр эхэлсэн байх ёстой: "+short(u))
			return
		}
		if len(sub.Links) >= 5 {
			writeErr(w, http.StatusBadRequest, "дээд тал нь 5 холбоос оруулах боломжтой")
			return
		}
		sub.Links = append(sub.Links, u)
	}
	sub.Text = strings.TrimSpace(sub.Text)
	if sub.Text == "" && len(sub.Files) == 0 && len(sub.Links) == 0 {
		writeErr(w, http.StatusBadRequest, "хариугаа бичих эсвэл холбоос, файл хавсаргана уу")
		return
	}
	if utf8.RuneCountInString(sub.Text) > 20_000 {
		writeErr(w, http.StatusBadRequest, "хариу хэт урт байна (дээд тал нь 20,000 тэмдэгт)")
		return
	}
	// Хариуг нэг л удаа илгээнэ — багш «дахин илгээх»-ийг зөвшөөрсөн бол шинэчилнэ.
	if !l.Assignment.Resubmit {
		if _, err := s.store.SubmissionFor(r.Context(), c.UID, l.ID); err == nil {
			writeErr(w, http.StatusConflict, "та хариугаа аль хэдийн илгээсэн байна — хариуг зөвхөн нэг удаа илгээдэг")
			return
		}
	}
	if err := s.store.SaveSubmission(r.Context(), sub); s.storeErr(w, r, err) {
		return
	}
	_ = s.store.MarkLessonCompleted(r.Context(), c.UID, course.ID, l.ID)
	s.notifyCourse(r.Context(), course, c.UID, store.Notification{Type: "assignment", ActorID: c.UID, Title: "📎 Даалгаврын хариу ирлээ",
		Body: sub.UserName + " — «" + l.Title + "»" + map[bool]string{true: " (хоцорсон)", false: ""}[sub.Late], Link: "/me#course=" + course.ID})
	s.courses.Delete(course.ID)
	writeJSON(w, http.StatusOK, map[string]any{"submission": s.subView(sub), "due": ds})
}

// submissionsPage — нэг удаад өгөх хариуны тоо (дүгнээгүй нь эхэнд; «Цааш» дарж дараагийнхыг авна).
const submissionsPage = 200

// handleSubmissions: GET .../submissions?offset= — багшид хариунууд: дүгнээгүй нь эхэнд, дараа нь шинээс.
func (s *Server) handleSubmissions(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	course, ok := s.teachCourse(w, r, c.UID)
	if !ok {
		return
	}
	l, err := s.store.LessonByID(r.Context(), course.ID, r.PathValue("lid"))
	if s.storeErr(w, r, err) {
		return
	}
	subs, err := s.store.Submissions(r.Context(), l.ID)
	if s.storeErr(w, r, err) {
		return
	}
	sort.SliceStable(subs, func(i, j int) bool {
		if (subs[i].Score == nil) != (subs[j].Score == nil) {
			return subs[i].Score == nil
		}
		return subs[i].SubmittedAt.After(subs[j].SubmittedAt)
	})
	total, offset := len(subs), 0
	if n, err := strconv.Atoi(r.URL.Query().Get("offset")); err == nil && n > 0 {
		offset = min(n, total)
	}
	page := subs[offset:min(offset+submissionsPage, total)]
	out := make([]map[string]any, len(page))
	for i := range page {
		out[i] = s.subView(&page[i])
		if len(page[i].Peers) > 0 { // багшид: хэн хэдэн оноо өгсөн
			ps := make([]map[string]any, len(page[i].Peers))
			for k, p := range page[i].Peers {
				ps[k] = map[string]any{"reviewer_id": p.ReviewerID, "reviewer": s.displayName(r.Context(), p.ReviewerID, ""), "score": p.Score, "comment": p.Comment, "at": p.At}
			}
			out[i]["peers"] = ps
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"lesson": l.Title, "assignment": l.Assignment, "submissions": out, "total": total, "offset": offset})
}

// handleGrade: PUT .../submissions/{uid} — {"score","feedback"?,"rubric"?}. feedback-ийг өгөөгүй (эсвэл null) бол хадгалсан
// тайлбар хэвээр (журналын нүдэнд оноо оруулахад). Суралцагчид зөвхөн анх дүгнэсэн, оноо эсвэл тайлбар өөрчлөгдсөн үед мэдэгдэнэ.
func (s *Server) handleGrade(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	course, ok := s.teachCourse(w, r, c.UID)
	if !ok {
		return
	}
	l, err := s.store.LessonByID(r.Context(), course.ID, r.PathValue("lid"))
	if s.storeErr(w, r, err) {
		return
	}
	var in struct {
		Score    int            `json:"score"`
		Feedback *string        `json:"feedback"` // nil: хадгалсан тайлбар хэвээр
		Rubric   map[string]int `json:"rubric"`   // рубрикаар: шалгуурын ID → сонгосон түвшний индекс
	}
	if !decode(w, r, &in) {
		return
	}
	maxScore := 100
	if l.Assignment != nil && l.Assignment.MaxScore > 0 {
		maxScore = l.Assignment.MaxScore
	}
	var picks map[string]int
	if a := l.Assignment; a != nil && a.Grading == "rubric" && a.Rubric != nil { // оноог сервер өөрөө бодно
		picks, in.Score = map[string]int{}, 0
		for _, cr := range a.Rubric.Criteria {
			idx, ok := in.Rubric[cr.ID]
			if !ok || idx < 0 || idx >= len(cr.Points) {
				writeErr(w, http.StatusBadRequest, "«"+cr.Name+"» шалгуурын түвшинг сонгоно уу")
				return
			}
			picks[cr.ID], in.Score = idx, in.Score+cr.Points[idx]
		}
	}
	if in.Score < 0 || in.Score > maxScore {
		writeErr(w, http.StatusBadRequest, fmt.Sprintf("оноо 0-%d хооронд байх ёстой", maxScore))
		return
	}
	var feedback *string
	if in.Feedback != nil {
		if utf8.RuneCountInString(*in.Feedback) > 5000 {
			writeErr(w, http.StatusBadRequest, "эргэх холбоо хэт урт байна")
			return
		}
		fb := strings.TrimSpace(*in.Feedback)
		feedback = &fb
	}
	uid := r.PathValue("uid")
	prev, err := s.store.GradeSubmission(r.Context(), l.ID, uid, in.Score, feedback, picks)
	if s.storeErr(w, r, err) {
		return
	}
	s.journals.Delete(course.ID) // журнал шинэ дүнг шууд харуулна
	// Ижил оноог дахин хадгалахад (журналын нүд, давтан дарсан) суралцагчид дахин мэдэгдэхгүй.
	if prev.Score == nil || *prev.Score != in.Score || (feedback != nil && *feedback != prev.Feedback) {
		body := "«" + l.Title + "»"
		if feedback != nil && *feedback != "" {
			body += " — " + *feedback
		}
		s.notify(r.Context(), &store.Notification{UserID: uid, Type: "grade", ActorID: course.TeacherID, Title: fmt.Sprintf("✅ Даалгавар дүгнэгдлээ: %d/%d", in.Score, maxScore),
			Body: body, Link: "/c/" + course.ID + "#l=" + l.ID})
	}
	sub, err := s.store.SubmissionFor(r.Context(), uid, l.ID)
	if s.storeErr(w, r, err) {
		return
	}
	writeJSON(w, http.StatusOK, s.subView(sub))
}
