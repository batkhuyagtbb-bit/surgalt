package httpapi

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"math"
	"math/rand/v2"
	"net/http"
	"slices"
	"time"

	"surgalt/internal/store"
)

// lessonForUser — суралцагч (эсвэл багш) энэ хичээлийг үзэх эрхтэй эсэхийг бүрэн шалгана:
// нийтлэгдсэн, төлбөр, дараалсан нээлт. Эрхгүй бол хариуг бичээд false.
func (s *Server) lessonForUser(w http.ResponseWriter, r *http.Request, uid, cid, lid string) (*store.Course, *store.Lesson, bool) {
	course, l, err := s.LessonFor(r.Context(), uid, cid, lid)
	if s.apiErr(w, r, err) {
		return nil, nil, false
	}
	return course, l, true
}

func validateExam(e *store.Exam) string {
	if e == nil {
		return ""
	}
	switch {
	case e.TimeMin < 0 || e.TimeMin > 600:
		return "шалгалтын хугацаа 0-600 минут байх ёстой"
	case e.Attempts < 0 || e.Attempts > 100:
		return "оролдлогын тоо 0-100 хооронд байх ёстой"
	case e.PassPct < 0 || e.PassPct > 100:
		return "тэнцэх хувь 0-100 хооронд байх ёстой"
	case e.Pick < 0 || e.Pick > maxBlocks:
		return fmt.Sprintf("оролдлого бүрт гарах асуултын тоо 0-%d хооронд байх ёстой", maxBlocks)
	}
	var lv []string // давхардалгүй, тогтмол дараалал (хөнгөн → хүнд)
	for _, k := range []string{"easy", "medium", "hard"} {
		if slices.Contains(e.Levels, k) {
			lv = append(lv, k)
		}
	}
	for _, k := range e.Levels {
		if store.QuizLevels[k] == "" {
			return "шалгалтын түвшин хөнгөн, дунд, хүнд-ээс сонгогдоно"
		}
	}
	if len(lv) == len(store.QuizLevels) { // бүгдийг сонгосон = шүүлтгүй
		lv = nil
	}
	e.Levels = lv
	return validateDue(&e.Due)
}

// examPool — шалгалтын асуултын сан: Levels заасан бол зөвхөн тэр түвшний асуултууд (түвшингүй асуулт орохгүй).
func examPool(l *store.Lesson) []store.Block {
	all := examQuestions(l, nil)
	if l.Exam == nil || len(l.Exam.Levels) == 0 {
		return all
	}
	out := make([]store.Block, 0, len(all))
	for _, b := range all {
		if slices.Contains(l.Exam.Levels, b.Quiz.Level) {
			out = append(out, b)
		}
	}
	return out
}

// examCount — нэг оролдлогод гарах асуултын тоо.
func examCount(l *store.Lesson) int {
	n := len(examPool(l))
	if l.Exam != nil && l.Exam.Pick > 0 && l.Exam.Pick < n {
		return l.Exam.Pick
	}
	return n
}

// pickQuestions — сангаас n асуултыг түвшин бүрийн эзлэх хувийг хадгалан санамсаргүй сонгоно (жишээ нь 100
// асуултын 35 хөнгөн, 40 дунд, 25 хүнд бол 20-оос 7, 8, 5). Анхны (багшийн) дарааллаар буцаана.
func pickQuestions(pool []store.Block, n int) []store.Block {
	if n <= 0 || n >= len(pool) {
		return pool
	}
	groups := map[string][]int{}
	var keys []string
	for i, b := range pool {
		k := b.Quiz.Level
		if _, ok := groups[k]; !ok {
			keys = append(keys, k)
		}
		groups[k] = append(groups[k], i)
	}
	// Хамгийн их үлдэгдлийн арга: бүхэл хэсгийг өгөөд үлдсэнийг бутархай нь их бүлгүүдэд нэг нэгээр.
	quota, frac, given := map[string]int{}, map[string]float64{}, 0
	for _, k := range keys {
		exact := float64(n) * float64(len(groups[k])) / float64(len(pool))
		quota[k] = int(exact)
		frac[k] = exact - float64(quota[k])
		given += quota[k]
	}
	order := slices.Clone(keys)
	slices.SortStableFunc(order, func(a, b string) int { return cmp.Compare(frac[b], frac[a]) })
	for i := 0; given < n; i++ {
		k := order[i%len(order)]
		if quota[k] < len(groups[k]) {
			quota[k]++
			given++
		}
	}
	var picked []int
	for _, k := range keys {
		idx := slices.Clone(groups[k])
		rand.Shuffle(len(idx), func(i, j int) { idx[i], idx[j] = idx[j], idx[i] })
		picked = append(picked, idx[:quota[k]]...)
	}
	slices.Sort(picked)
	out := make([]store.Block, len(picked))
	for i, k := range picked {
		out[i] = pool[k]
	}
	return out
}

// examQuestions — шалгалтын асуултууд (оролдлогын дарааллаар).
func examQuestions(l *store.Lesson, order []string) []store.Block {
	byID := map[string]store.Block{}
	var ids []string
	for _, b := range l.Blocks {
		if b.Type == "quiz" && b.Quiz != nil {
			byID[b.ID] = b
			ids = append(ids, b.ID)
		}
	}
	if len(order) == 0 {
		order = ids
	}
	out := make([]store.Block, 0, len(order))
	for _, id := range order {
		if b, ok := byID[id]; ok {
			out = append(out, b)
		}
	}
	return out
}

func (s *Server) attemptView(a *store.ExamAttempt, l *store.Lesson) map[string]any {
	qs := examQuestions(l, a.Order)
	view := make([]store.Block, len(qs))
	for i, b := range qs {
		b.Quiz = s.viewerQuizV(attemptQuizView(a, b.ID), b.Quiz)
		view[i] = b
	}
	out := map[string]any{"attempt": a, "questions": view, "now": time.Now()}
	return out
}

// handleExamInfo: GET .../exam — тохиргоо ба өөрийн оролдлогууд (асуултыг харуулахгүй).
func (s *Server) handleExamInfo(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	_, l, ok := s.lessonForUser(w, r, c.UID, r.PathValue("id"), r.PathValue("lid"))
	if !ok {
		return
	}
	if l.Exam == nil {
		writeErr(w, http.StatusNotFound, "энэ хичээл шалгалт биш")
		return
	}
	atts, err := s.store.ExamAttempts(r.Context(), store.ActivityFilter{UserID: c.UID, LessonID: l.ID})
	if s.storeErr(w, r, err) {
		return
	}
	left := -1
	if l.Exam.Attempts > 0 {
		left = max(0, l.Exam.Attempts+s.reopenCount(r, c.UID, l.ID)-len(atts))
	}
	course, _ := s.store.CourseByID(r.Context(), r.PathValue("id"))
	ds := DueState{Open: true}
	if course != nil {
		ds = s.dueFor(r, c.UID, course, l)
	}
	writeJSON(w, http.StatusOK, map[string]any{"exam": l.Exam, "questions": examCount(l), "pool": len(examPool(l)), "attempts": atts, "left": left, "due": ds})
}

// handleExamStart: POST .../exam/start — шинэ оролдлого (эсвэл дуусаагүйг үргэлжлүүлнэ).
func (s *Server) handleExamStart(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, l, ok := s.lessonForUser(w, r, c.UID, r.PathValue("id"), r.PathValue("lid"))
	if !ok {
		return
	}
	if l.Exam == nil {
		writeErr(w, http.StatusNotFound, "энэ хичээл шалгалт биш")
		return
	}
	if len(examQuestions(l, nil)) == 0 {
		writeErr(w, http.StatusConflict, "энэ шалгалтад асуулт нэмэгдээгүй байна")
		return
	}
	if dueBlocked(w, s.dueFor(r, c.UID, course, l)) { // хугацаа: хаалттай 423, хоцорсон төлбөр 402
		return
	}
	atts, err := s.store.ExamAttempts(r.Context(), store.ActivityFilter{UserID: c.UID, LessonID: l.ID})
	if s.storeErr(w, r, err) {
		return
	}
	for i := range atts {
		a := &atts[i]
		if a.Status != store.AttemptActive {
			continue
		}
		if a.DeadlineAt == nil || time.Now().Before(*a.DeadlineAt) {
			writeJSON(w, http.StatusOK, s.attemptView(a, l)) // дахин ачаалсан: үргэлжлүүлнэ
			return
		}
		s.finishAttempt(r, a, l, course, nil, store.AttemptExpired, "хугацаа дууссан")
	}
	if allowed := l.Exam.Attempts + s.reopenCount(r, c.UID, l.ID); l.Exam.Attempts > 0 && len(atts) >= allowed && !tutors(r.Context(), course, c.UID) {
		writeErr(w, http.StatusConflict, fmt.Sprintf("боломжит бүх оролдлогоо (%d) ашигласан байна — нэмэлт оролдлого хэрэгтэй бол багшдаа хандана уу", allowed))
		return
	}
	// Шинэ оролдлогын асуултын сан (идэвхтэй оролдлого дээрх давталтад өөрийн Order-оор үргэлжилсэн тул энд л шүүнэ).
	qs := examPool(l)
	if len(qs) == 0 {
		writeErr(w, http.StatusConflict, "шалгалтын тохиргоонд сонгосон түвшинд асуулт алга — багшдаа хандана уу")
		return
	}
	a := &store.ExamAttempt{UserID: c.UID, UserName: s.displayName(r.Context(), c.UID, c.Name), CourseID: course.ID, LessonID: l.ID, TeacherID: course.TeacherID,
		StartedAt: time.Now(), Status: store.AttemptActive}
	if l.Exam.TimeMin > 0 {
		d := a.StartedAt.Add(time.Duration(l.Exam.TimeMin) * time.Minute)
		a.DeadlineAt = &d
	}
	for _, b := range pickQuestions(qs, l.Exam.Pick) {
		a.Order = append(a.Order, b.ID)
	}
	if l.Exam.Shuffle {
		rand.Shuffle(len(a.Order), func(i, j int) { a.Order[i], a.Order[j] = a.Order[j], a.Order[i] })
	}
	if a.Mix = l.Exam.ShuffleOptions; a.Mix {
		a.OptN = map[string]int{}
		for _, b := range qs {
			if k := b.Quiz.QuizKind(); (k == "single" || k == "multi") && slices.Contains(a.Order, b.ID) {
				a.OptN[b.ID] = len(b.Quiz.Options)
			}
		}
	}
	if err := s.store.CreateExamAttempt(r.Context(), a); s.storeErr(w, r, err) {
		return
	}
	s.logEvents(r.Context(), []store.ActivityEvent{{UserID: c.UID, UserName: a.UserName, CourseID: course.ID, LessonID: l.ID, TeacherID: course.TeacherID, Type: "exam_start", Detail: l.Title}})
	writeJSON(w, http.StatusCreated, s.attemptView(a, l))
}

// handleExamSubmit: POST .../exam/submit {"attempt_id", "answers": {bid: QuizAnswer}, "terminate": "copy"}
// terminate хоосон биш бол зөрчлөөр хаагдсан — одоогийн хариултаар дүгнэнэ.
func (s *Server) handleExamSubmit(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var in struct {
		AttemptID string                `json:"attempt_id"`
		Answers   map[string]QuizAnswer `json:"answers"`
		Terminate string                `json:"terminate"`
	}
	if !decode(w, r, &in) {
		return
	}
	a, err := s.store.ExamAttemptByID(r.Context(), in.AttemptID)
	if err != nil || a.UserID != c.UID || a.LessonID != r.PathValue("lid") {
		writeErr(w, http.StatusNotFound, "оролдлого олдсонгүй")
		return
	}
	course, err := s.store.CourseByID(r.Context(), a.CourseID)
	if s.storeErr(w, r, err) {
		return
	}
	l, err := s.store.LessonByID(r.Context(), a.CourseID, a.LessonID)
	if s.storeErr(w, r, err) {
		return
	}
	if a.Status != store.AttemptActive {
		writeErr(w, http.StatusConflict, "энэ оролдлого аль хэдийн дууссан байна")
		return
	}
	status, reason := store.AttemptSubmitted, ""
	if in.Terminate != "" {
		status, reason = store.AttemptTerminated, eventLabel(in.Terminate)
	} else if a.DeadlineAt != nil && time.Now().After(a.DeadlineAt.Add(30*time.Second)) { // сүлжээний 30 сек хүлцэл
		status, reason = store.AttemptExpired, "хугацаа хэтэрсэн"
	}
	if !s.finishAttempt(r, a, l, course, in.Answers, status, reason) {
		writeErr(w, http.StatusConflict, "энэ оролдлого аль хэдийн дууссан байна")
		return
	}
	out := map[string]any{"attempt": a}
	if l.Exam != nil && l.Exam.ShowAnswers {
		rev := map[string]any{}
		for _, b := range examQuestions(l, a.Order) { // зөвхөн энэ оролдлогод гарсан асуултууд, харсан дарааллаар нь
			rev[b.ID] = revealQuizV(attemptQuizView(a, b.ID), b.Quiz)
		}
		out["reveal"] = rev
	}
	writeJSON(w, http.StatusOK, out)
}

// finishAttempt нь дүгнэж хадгалаад багшид мэдэгдэнэ. Аль хэдийн дууссан бол false.
func (s *Server) finishAttempt(r *http.Request, a *store.ExamAttempt, l *store.Lesson, course *store.Course, answers map[string]QuizAnswer, status, reason string) bool {
	a.Results = map[string]bool{}
	a.Score, a.Max = 0, 0
	for _, b := range examQuestions(l, a.Order) {
		pts := quizPoints(b.Quiz)
		a.Max += pts
		ok := gradeQuizV(attemptQuizView(a, b.ID), b.Quiz, answers[b.ID])
		a.Results[b.ID] = ok
		if ok {
			a.Score += pts
		}
	}
	if a.Max > 0 {
		a.Pct = int(math.Round(a.Score / a.Max * 100))
	}
	pass := 0
	if l.Exam != nil {
		pass = l.Exam.PassPct
	}
	a.Passed = status == store.AttemptSubmitted && a.Pct >= pass
	now := time.Now()
	a.Status, a.Reason, a.FinishedAt = status, reason, &now
	if err := s.store.FinishExamAttempt(r.Context(), a); err != nil {
		if !errors.Is(err, store.ErrConflict) {
			s.log.Warn("exam finish", "err", err)
		}
		return false
	}
	typ, title := "exam_submit", fmt.Sprintf("📝 %s шалгалт өглөө: %d%%", a.UserName, a.Pct)
	if status == store.AttemptTerminated {
		typ = "exam_terminated"
	}
	evs := []store.ActivityEvent{{UserID: a.UserID, UserName: a.UserName, CourseID: a.CourseID, LessonID: a.LessonID, TeacherID: a.TeacherID,
		Type: typ, Detail: fmt.Sprintf("%s · %d%% · %s", l.Title, a.Pct, reason)}}
	if status == store.AttemptTerminated && a.UserID != course.TeacherID {
		// Хаагдсан шалгалт = хичээлийн хоригтой ижил: тохируулсан минутын дараа эсвэл багш "Дахин нээх" дармагц
		// шинэ оролдлого өгнө. auto_block нь багшид улаан товчтой мэдэгдэл үүсгэнэ.
		evs = append(evs, store.ActivityEvent{UserID: a.UserID, UserName: a.UserName, CourseID: a.CourseID, LessonID: a.LessonID, TeacherID: a.TeacherID,
			Type: "auto_block", Detail: "Шалгалт зөрчлөөр хаагдсан · " + reason, At: now})
	}
	s.logEvents(r.Context(), evs)
	if !teaches(course, a.UserID) && status != store.AttemptTerminated {
		s.notifyCourse(r.Context(), course, a.UserID, store.Notification{Type: "exam", ActorID: a.UserID, Title: title, Body: short(l.Title + " · " + reason), Link: "/me#course=" + course.ID})
	}
	if a.Passed {
		_ = s.store.MarkLessonCompleted(r.Context(), a.UserID, a.CourseID, a.LessonID)
	}
	return true
}

func (s *Server) displayName(ctx context.Context, uid, fallback string) string {
	if u, err := s.store.UserByID(ctx, uid); err == nil && u.DisplayName != "" {
		return u.DisplayName
	}
	return fallback
}

// reopenCount — багш энэ шалгалтыг суралцагчид хэдэн удаа дахин нээж өгсөн (нэмэлт оролдлого болно).
func (s *Server) reopenCount(r *http.Request, uid, lessonID string) int {
	evs, err := s.store.ActivityEvents(r.Context(), store.ActivityFilter{UserID: uid, LessonID: lessonID}, 500)
	if err != nil {
		return 0
	}
	n := 0
	for _, e := range evs {
		if e.Type == "teacher_unblock" {
			n++
		}
	}
	return n
}
