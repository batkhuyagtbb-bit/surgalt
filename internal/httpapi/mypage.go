package httpapi

import (
	"context"
	"sort"
	"time"

	"surgalt/internal/store"
)

// Суралцагчийн өөрийн хуудас ("Миний хэсэг"): эрэмбэ, зөвлөмж, сургалт бүрийн эрэмбэ, даалгавар ба шалгалтын
// хугацаа, төлөв, дүн — бүгдийг нэг дор.

// HomeCourseRank — нэг сургалт дахь эрэмбэ.
type HomeCourseRank struct {
	CourseID string       `json:"course_id"`
	Title    string       `json:"title"`
	Rank     RankInfo     `json:"rank"`
	Lessons  []LessonRank `json:"lessons"`
}

// HomeTask — даалгавар эсвэл шалгалт: хугацаа, миний төлөв.
type HomeTask struct {
	CourseID    string         `json:"course_id"`
	CourseTitle string         `json:"course_title"`
	LessonID    string         `json:"lesson_id"`
	Title       string         `json:"title"`
	Kind        string         `json:"kind"` // exam | assignment
	Due         DueState       `json:"due"`
	Status      string         `json:"status"` // open | submitted | graded | passed | failed | need_pay | closed
	Score       *int           `json:"score,omitempty"`
	MaxScore    int            `json:"max_score,omitempty"`
	Feedback    string         `json:"feedback,omitempty"`
	ExamBest    int            `json:"exam_best,omitempty"`
	ExamCount   int            `json:"exam_count,omitempty"`
	SubmittedAt *time.Time     `json:"submitted_at,omitempty"`
	Extra       map[string]any `json:"extra,omitempty"`
}

// myProgress — суралцагчийн бүх сургалтаар эрэмбэ ба даалгавар/шалгалтын төлөвийг нэгтгэнэ.
// Эрэмбийг системээр дахин тооцож (autoAward) шинэ түвшин олгогдсон бол awarded=true.
func (s *Server) myProgress(ctx context.Context, uid string, courses []HomeCourse) (rank RankInfo, byCourse []HomeCourseRank, tasks []HomeTask, awarded bool) {
	var all []LessonRank
	var infos []RankInfo
	var titles []string
	now := time.Now()
	for _, hc := range courses {
		c := hc.Course
		if tutors(ctx, &c, uid) { // багшийн өөрийн сургалт (урьдчилан үзсэн) эрэмбэ, даалгаварт орохгүй
			continue
		}
		lessons, err := s.store.LessonsByCourse(ctx, c.ID)
		if err != nil {
			continue
		}
		lessons = visibleLessons(lessons, false)
		progress, err := s.store.LessonProgress(ctx, uid, c.ID)
		if err != nil {
			continue
		}
		ranks, info := s.courseRanksCtx(ctx, uid, c.ID, lessons, progress)
		for i := range ranks {
			ranks[i].CourseID, ranks[i].CourseTitle = c.ID, c.Title
		}
		if len(ranks) > 0 {
			_, aw := s.autoAward(ctx, uid, c.ID, "/c/"+c.ID, info.Points)
			awarded = awarded || aw
			all = append(all, ranks...)
			infos, titles = append(infos, info), append(titles, c.Title)
			byCourse = append(byCourse, HomeCourseRank{CourseID: c.ID, Title: c.Title, Rank: info, Lessons: ranks})
		}
		var passes map[string]map[string]bool // төлсөн эрх (зөвхөн эрхтэй, үзээгүй мөрийнх ч) — шалгалт/даалгавартай үед л
		for i := range lessons {
			l := &lessons[i]
			if l.Exam == nil && l.Assignment == nil {
				continue
			}
			if passes == nil {
				if passes, _ = s.store.LessonPasses(ctx, uid, c.ID); passes == nil {
					passes = map[string]map[string]bool{}
				}
			}
			t := HomeTask{CourseID: c.ID, CourseTitle: c.Title, LessonID: l.ID, Title: l.Title, Kind: "assignment"}
			var d store.Due
			if l.Exam != nil {
				t.Kind, d = "exam", l.Exam.Due
			} else {
				d, t.MaxScore = l.Assignment.Due, l.Assignment.MaxScore
			}
			feePass := passes[l.ID][store.FeePassKey] || (d.Fee > 0 && s.boughtLesson(ctx, uid, c.ID, l.ID))
			t.Due = dueStateOf(d, passes[l.ID][store.LatePassKey], feePass, now)
			switch {
			case t.Due.NotStarted:
				t.Status = "not_started"
			case t.Due.Closed:
				t.Status = "closed"
			case t.Due.NeedPay:
				t.Status = "need_pay"
			default:
				t.Status = "open"
			}
			if l.Assignment != nil {
				if sub, err := s.store.SubmissionFor(ctx, uid, l.ID); err == nil {
					t.SubmittedAt, t.Score, t.Feedback = &sub.SubmittedAt, sub.Score, sub.Feedback
					t.Status = "submitted"
					if sub.Score != nil {
						t.Status = "graded"
					}
				}
			} else if atts, err := s.store.ExamAttempts(ctx, store.ActivityFilter{UserID: uid, LessonID: l.ID}); err == nil && len(atts) > 0 {
				t.ExamBest = -1
				for _, a := range atts {
					if a.Status == store.AttemptActive {
						continue
					}
					t.ExamCount++
					if a.Pct > t.ExamBest {
						t.ExamBest = a.Pct
					}
					if a.Passed {
						t.Status = "passed"
					}
				}
				if t.Status != "passed" && t.ExamCount > 0 {
					t.Status = "failed"
				}
			}
			tasks = append(tasks, t)
		}
	}
	// Нэгдсэн эрэмбэ бүх хичээлийг нэгтгэнэ: элсээгүй ч үнэгүй хичээл үзэж оноо авсан сургалтууд мөн орно
	// (систем олгосон нийт оноотой ижил байна).
	seen := make(map[string]bool, len(courses))
	for _, hc := range courses {
		seen[hc.Course.ID] = true
	}
	if ids, err := s.store.RankCourseIDs(ctx, uid); err == nil {
		for _, id := range ids {
			if seen[id] {
				continue
			}
			c, err := s.store.CourseByID(ctx, id)
			if err != nil || tutors(ctx, c, uid) {
				continue
			}
			lessons, err := s.store.LessonsByCourse(ctx, c.ID)
			if err != nil {
				continue
			}
			lessons = visibleLessons(lessons, false)
			progress, err := s.store.LessonProgress(ctx, uid, c.ID)
			if err != nil {
				continue
			}
			ranks, info := s.courseRanksCtx(ctx, uid, c.ID, lessons, progress)
			if len(ranks) == 0 {
				continue
			}
			for i := range ranks {
				ranks[i].CourseID, ranks[i].CourseTitle = c.ID, c.Title
			}
			_, aw := s.autoAward(ctx, uid, c.ID, "/c/"+c.ID, info.Points)
			awarded = awarded || aw
			all = append(all, ranks...)
			infos, titles = append(infos, info), append(titles, c.Title)
			byCourse = append(byCourse, HomeCourseRank{CourseID: c.ID, Title: c.Title, Rank: info, Lessons: ranks})
		}
	}
	// Хугацаа ойрхон, дуусаагүй нь эхэнд.
	sort.SliceStable(tasks, func(i, j int) bool {
		di, dj := tasks[i].Due.At, tasks[j].Due.At
		switch {
		case di == nil && dj == nil:
			return false
		case di == nil:
			return false
		case dj == nil:
			return true
		}
		return di.Before(*dj)
	})
	rank = mergeRanks(all, infos, titles)
	return
}

// courseRanksCtx — courseRanks-ийн context хувилбар (нүүр хуудсанд).
func (s *Server) courseRanksCtx(ctx context.Context, userID, courseID string, lessons []store.Lesson, progress map[string]store.LessonProgress) ([]LessonRank, RankInfo) {
	return s.courseRanks(ctx, userID, courseID, lessons, progress)
}
