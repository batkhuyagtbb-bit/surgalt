package httpapi

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"

	qrcode "github.com/skip2/go-qrcode"

	"surgalt/internal/store"
)

// Rendered нь кэшлэгдсэн харагдац: JSON болон HTML-ийг урьдчилан сериалчилсан
// тул халуун зам дээр зөвхөн байт бичнэ (JSON marshal, template execute хийхгүй).
type Rendered[T any] struct {
	Data T
	JSON []byte
	HTML []byte
	ETag string
}

type PublicTeacher struct {
	ID              string       `json:"id"`
	Username        string       `json:"username"`
	DisplayName     string       `json:"display_name"`
	Headline        string       `json:"headline"`
	Bio             string       `json:"bio"`
	AvatarURL       string       `json:"avatar_url"`
	CoverURL        string       `json:"cover_url"`
	CoverY          int          `json:"cover_y"` // нүүр зургийн босоо байрлал (%)
	Subjects        []string     `json:"subjects"`
	Location        string       `json:"location"`
	Links           []PublicLink `json:"links"`
	JoinedYear      int          `json:"joined_year"`
	StudentCount    int64        `json:"student_count"`
	CourseCount     int          `json:"course_count"`
	LessonCount     int          `json:"lesson_count"`
	FreeLessonCount int          `json:"free_lesson_count"`
	// Утасны эхний 4 орон (бүтэн дугаарыг POST /api/teachers/{username}/phone өгнө — хуудас кэштэй тул энд хэзээ ч орохгүй).
	PhoneHint string `json:"phone_hint,omitempty"`
	// SlotCount — захиалж болох сул цагийн тоо (0 бол «Цаг авах» товч гарахгүй).
	SlotCount int `json:"slot_count"`
}

// PublicLink нь профайл дээрх гадаад холбоос (store.LinkKeys-ийн дарааллаар).
type PublicLink struct {
	Key   string `json:"key"`
	Label string `json:"label"`
	URL   string `json:"url"`
}

// PublicMeeting нь товлосон шууд хичээлийн НЭЭЛТТЭЙ хэсэг. Meet холбоос энд хэзээ ч орохгүй:
// энэ өгөгдөл кэшлэгдэж, нэвтрээгүй хүнд ч очдог.
type PublicMeeting struct {
	ID          string    `json:"id"`
	Title       string    `json:"title"`
	Price       int64     `json:"price,omitempty"` // төлбөртэй шууд хичээл (₮)
	CourseID    string    `json:"course_id"`
	CourseTitle string    `json:"course_title"`
	StartsAt    time.Time `json:"starts_at"`
	DurationMin int       `json:"duration_min"`
}

type PublicProfile struct {
	Teacher PublicTeacher  `json:"teacher"`
	Courses []store.Course `json:"courses"`
	// TopCourseID — хамгийн их үзэлттэй сургалт (2+ сургалттай, үзэлттэй үед).
	TopCourseID string          `json:"top_course_id,omitempty"`
	Meetings    []PublicMeeting `json:"meetings"`
	Books       []PublicBook    `json:"books"`

	// Байгууллага: мэргэжлийн хөтөлбөрөөр бүлэглэсэн сургалтууд (хөтөлбөргүйг сүүлийн нэргүй бүлэгт), сургалт бүрийн
	// багш нар ба нийт багш нар — нэр нь багшийн профайл руу холбогдоно (сургалт багшийн профайлд гардаггүй).
	Org            bool                    `json:"org,omitempty"`
	Programs       []PublicProgram         `json:"programs,omitempty"`
	CourseTeachers map[string][]TeacherRef `json:"course_teachers,omitempty"`
	Staff          []TeacherRef            `json:"staff,omitempty"`

	// Facebook, Messenger-т хуваалцахад: зураг (og.go) ба тайлбар.
	OGImage string `json:"-"`
	OGDesc  string `json:"-"`
	// Thin — нимгэн профайл (танилцуулгагүй, индекслэгдэх сургалт/номгүй): noindex (seo_catalog.go).
	Thin bool `json:"-"`
}

// PublicLesson: хичээлийн гарчиг, тохиргоо (агуулга нь нэвтэрсэн хэрэглэгчид л — handleGetLesson).
type PublicLesson struct {
	ID       string `json:"id"`
	Title    string `json:"title"`
	IsFree   bool   `json:"is_free"`
	Locked   bool   `json:"locked,omitempty"` // нууц үгтэй сургалтын хичээл
	Price    int64  `json:"price"`
	Position int    `json:"position"`
	// Дараалсан нээлтийн тохиргоо (харуулахад): өмнөхийн дараа хэдэн цаг хүлээх, дарааллаас гадуур эсэх.
	UnlockAfterH int               `json:"unlock_after_h"`
	AlwaysOpen   bool              `json:"always_open"`
	Format       string            `json:"format,omitempty"`
	Mode         string            `json:"mode,omitempty"`
	Section      string            `json:"section,omitempty"`
	ActiveMin    int               `json:"active_min,omitempty"`
	Exam         *store.Exam       `json:"exam,omitempty"`
	Assignment   *store.Assignment `json:"assignment,omitempty"`
	Discussion   bool              `json:"discussion"`
	UnlockRule   string            `json:"unlock_rule,omitempty"`
}

// PublicSection — хөтөлбөрийн нэг бүлэг (модуль). Бүлэггүй хичээлүүд хоосон гарчигтай бүлэгт орно.
type PublicSection struct {
	Title   string         `json:"title"`
	Lessons []PublicLesson `json:"lessons"`
}

// PublicProgram — байгууллагын мэргэжлийн хөтөлбөр ба түүний нийтлэгдсэн сургалтууд.
type PublicProgram struct {
	ID          string         `json:"id"`
	Name        string         `json:"name"`
	Description string         `json:"description,omitempty"`
	Courses     []store.Course `json:"courses"`
}

type PublicCourse struct {
	Course  store.Course  `json:"course"`
	Teacher PublicTeacher `json:"teacher"`
	// Байгууллагын сургалт: Teacher нь байгууллага; Teachers — хичээл заадаг багш нар, Program — мэргэжлийн хөтөлбөр.
	Org      bool            `json:"org,omitempty"`
	Teachers []TeacherRef    `json:"teachers,omitempty"`
	Program  string          `json:"program,omitempty"`
	Lessons  []PublicLesson  `json:"lessons"`
	Sections []PublicSection `json:"sections"`
	// Grouped: дор хаяж нэг хичээл бүлэгтэй — хөтөлбөрийг бүлгээр харуулна.
	Grouped bool `json:"grouped"`
	// SEO (зөвхөн HTML-д): Modified — сургалт эсвэл хамгийн шинэ хичээлийн огноо (dateModified); More — энэ багшийн
	// бусад нийтийн сургалт (хуудасны доорх дотоод холбоос).
	Modified time.Time      `json:"-"`
	More     []store.Course `json:"-"`
}

// groupLessons нь хичээлүүдийг дарааллаар нь явж, бүлгийн нэрээр (анх таарсан дарааллаар) нэгтгэнэ.
func groupLessons(ls []PublicLesson) ([]PublicSection, bool) {
	var out []PublicSection
	idx := map[string]int{}
	grouped := false
	for _, l := range ls {
		if l.Section != "" {
			grouped = true
		}
		i, ok := idx[l.Section]
		if !ok {
			i = len(out)
			idx[l.Section] = i
			out = append(out, PublicSection{Title: l.Section, Lessons: []PublicLesson{}})
		}
		out[i].Lessons = append(out[i].Lessons, l)
	}
	if out == nil {
		out = []PublicSection{}
	}
	return out, grouped
}

func publicTeacher(u *store.User) PublicTeacher {
	t := PublicTeacher{ID: u.ID, Username: u.Username, DisplayName: u.DisplayName, Headline: u.Headline, Bio: u.Bio, AvatarURL: u.AvatarURL, CoverURL: u.CoverURL, CoverY: u.CoverY,
		Subjects: u.Subjects, Location: u.Location, Links: []PublicLink{}, JoinedYear: u.CreatedAt.Year()}
	_, _, t.PhoneHint = phoneParts(u.Phone)
	if t.Subjects == nil {
		t.Subjects = []string{}
	}
	for _, k := range store.LinkKeys {
		if v := u.Links[k]; v != "" {
			t.Links = append(t.Links, PublicLink{Key: k, Label: linkLabels[k], URL: v})
		}
	}
	return t
}

const profileMaxMeetings = 5

// publicMeetings: зөвхөн нийтлэгдсэн сургалтад хамаарах шууд хичээлүүд. Чатаас үүсгэсэн
// ганцаарчилсан уулзалт (сургалтгүй) нь зочны нэрийг агуулдаг тул нээлттэй гаргахгүй.
func (s *Server) publicMeetings(ctx context.Context, courses []store.Course) ([]PublicMeeting, error) {
	out := []PublicMeeting{}
	if len(courses) == 0 {
		return out, nil
	}
	ids := make([]string, len(courses))
	titles := make(map[string]string, len(courses))
	for i, c := range courses {
		ids[i], titles[c.ID] = c.ID, c.Title
	}
	ms, err := s.store.MeetingsByCourses(ctx, ids, time.Now(), profileMaxMeetings)
	if err != nil {
		return nil, err
	}
	for _, m := range ms {
		out = append(out, PublicMeeting{ID: m.ID, Title: m.Title, Price: m.Price, CourseID: m.CourseID, CourseTitle: titles[m.CourseID], StartsAt: m.StartsAt, DurationMin: m.DurationMin})
	}
	return out, nil
}

func topCourse(courses []store.Course) string {
	if len(courses) < 2 {
		return ""
	}
	best := courses[0]
	for _, c := range courses[1:] {
		if c.Views > best.Views {
			best = c
		}
	}
	if best.Views == 0 {
		return ""
	}
	return best.ID
}

func render[T any](s *Server, data T, page string) (*Rendered[T], error) {
	j, err := json.Marshal(data)
	if err != nil {
		return nil, err
	}
	var buf bytes.Buffer
	if err := s.tmpl.ExecuteTemplate(&buf, page, map[string]any{"D": data, "PublicURL": s.cfg.PublicURL}); err != nil {
		return nil, err
	}
	// ETag нь JSON + HTML хоёроос: HTML-д л орох талбар (json:"-" — холбоотой сургалт, noindex) өөрчлөгдөхөд ч шинэчлэгдэнэ.
	h := sha256.New()
	h.Write(j)
	h.Write(buf.Bytes())
	return &Rendered[T]{Data: data, JSON: j, HTML: buf.Bytes(), ETag: `"` + hex.EncodeToString(h.Sum(nil)[:8]) + `"`}, nil
}

func (s *Server) publicProfile(ctx context.Context, username string) (*Rendered[PublicProfile], error) {
	return s.profiles.GetOrLoad(ctx, username, func(ctx context.Context) (*Rendered[PublicProfile], error) {
		u, err := s.store.UserByUsername(ctx, username)
		if err != nil {
			return nil, err
		}
		if u.Role != store.RoleTeacher {
			return nil, store.ErrNotFound
		}
		courses, err := s.store.CoursesByTeacher(ctx, u.ID, true)
		if err != nil {
			return nil, err
		}
		students, err := s.store.TeacherStudentCount(ctx, u.ID)
		if err != nil {
			return nil, err
		}
		t := publicTeacher(u)
		t.StudentCount, t.CourseCount, t.SlotCount = students, len(courses), s.freeSlotCount(ctx, u.ID)
		for _, c := range courses {
			t.LessonCount += c.LessonCount
			if !c.Locked { // нууц үгтэй сургалтын хичээл үнэгүй нээлттэй биш
				t.FreeLessonCount += c.FreeLessonCount
			}
		}
		meetings, err := s.publicMeetings(ctx, courses)
		if err != nil {
			return nil, err
		}
		books := []PublicBook{}
		bs, err := s.store.BooksByTeacher(ctx, t.ID, true)
		if err != nil {
			bs = nil
		}
		for i := range bs {
			books = append(books, publicBook(&bs[i], false))
		}
		pp := PublicProfile{Teacher: t, Courses: courses, TopCourseID: topCourse(courses), Meetings: meetings, Books: books, Thin: profileIsThin(t, courses, bs)}
		if u.Org != nil {
			s.orgProfile(ctx, u.Org, &pp)
		}
		pp.OGImage = s.cfg.PublicURL + "/t/" + t.Username + "/og.jpg?v=" + ogVersion(t, len(books))
		pp.OGDesc = profileShareDesc(t, len(books))
		return render(s, pp, "profile.html")
	})
}

func (s *Server) publicCourse(ctx context.Context, id string) (*Rendered[PublicCourse], error) {
	return s.courses.GetOrLoad(ctx, id, func(ctx context.Context) (*Rendered[PublicCourse], error) {
		c, err := s.store.CourseByID(ctx, id)
		if err != nil {
			return nil, err
		}
		if !c.Published {
			return nil, store.ErrNotFound
		}
		u, err := s.store.UserByID(ctx, c.TeacherID)
		if err != nil {
			return nil, err
		}
		lessons, err := s.store.LessonsByCourse(ctx, c.ID)
		if err != nil {
			return nil, err
		}
		lessons = visibleLessons(lessons, false) // нийтэд (кэштэй хуудас) хаалттай хичээл огт орохгүй
		pls := make([]PublicLesson, len(lessons))
		for i, l := range lessons {
			pls[i] = PublicLesson{ID: l.ID, Title: l.Title, IsFree: l.IsFree && !c.Locked, Locked: c.Locked, Price: l.Price, Position: l.Position, UnlockAfterH: l.UnlockAfterH, AlwaysOpen: l.AlwaysOpen, Format: l.Format, Mode: l.Mode, Section: l.Section, ActiveMin: l.ActiveMin, Exam: l.Exam, Assignment: l.Assignment, Discussion: l.Discussion, UnlockRule: l.UnlockRule}
		}
		secs, grouped := groupLessons(pls)
		pc := PublicCourse{Course: *c, Teacher: publicTeacher(u), Lessons: pls, Sections: secs, Grouped: grouped, Modified: c.UpdatedAt}
		for _, l := range lessons {
			pc.Modified = latest(pc.Modified, l.CreatedAt)
		}
		// Энэ багшийн (байгууллагын) бусад нийтийн сургалт — нууц үгтэй, нимгэнийг оруулахгүй; алдаа гарвал хоосон.
		if more, err := s.store.CoursesByTeacher(ctx, c.TeacherID, true); err == nil {
			for _, m := range more {
				if m.ID != c.ID && len(pc.More) < 6 && !courseThin(m.Locked, m.LessonCount, descRunes(m.Description)) {
					pc.More = append(pc.More, m)
				}
			}
		}
		if u.Org != nil {
			pc.Org, pc.Teachers = true, pickRefs(s.peopleRefs(ctx, c.Teachers), c.Teachers)
			if p := u.Org.ProgramByID(c.ProgramID); p != nil {
				pc.Program = p.Name
			}
		}
		return render(s, pc, "course.html")
	})
}

// orgProfile — байгууллагын профайлд хөтөлбөрүүд, сургалт бүрийн багш нар, нийт багш нарыг бөглөнө.
func (s *Server) orgProfile(ctx context.Context, org *store.Org, pp *PublicProfile) {
	pp.Org = true
	var ids []string
	for _, c := range pp.Courses {
		ids = append(ids, c.Teachers...)
	}
	refs := s.peopleRefs(ctx, ids)
	pp.CourseTeachers = map[string][]TeacherRef{}
	seen := map[string]bool{}
	for _, c := range pp.Courses {
		ts := pickRefs(refs, c.Teachers)
		if len(ts) == 0 {
			continue
		}
		pp.CourseTeachers[c.ID] = ts
		for _, t := range ts {
			if !seen[t.ID] {
				seen[t.ID] = true
				pp.Staff = append(pp.Staff, t)
			}
		}
	}
	if len(org.Programs) == 0 {
		return
	}
	placed := map[string]bool{}
	for _, p := range org.Programs {
		pg := PublicProgram{ID: p.ID, Name: p.Name, Description: p.Description, Courses: []store.Course{}}
		for _, c := range pp.Courses {
			if c.ProgramID == p.ID {
				pg.Courses = append(pg.Courses, c)
				placed[c.ID] = true
			}
		}
		if len(pg.Courses) > 0 {
			pp.Programs = append(pp.Programs, pg)
		}
	}
	rest := PublicProgram{Courses: []store.Course{}}
	for _, c := range pp.Courses {
		if !placed[c.ID] {
			rest.Courses = append(rest.Courses, c)
		}
	}
	if len(rest.Courses) > 0 {
		pp.Programs = append(pp.Programs, rest)
	}
}

// serveRendered нь ETag-аар 304 буцааж, CDN/браузерт богино кэш зөвшөөрнө.
func serveRendered(w http.ResponseWriter, r *http.Request, etag string, body []byte, ctype string) {
	h := w.Header()
	h.Set("ETag", etag)
	h.Set("Cache-Control", "public, max-age=10, stale-while-revalidate=30")
	if r.Header.Get("If-None-Match") == etag {
		w.WriteHeader(http.StatusNotModified)
		return
	}
	h.Set("Content-Type", ctype)
	h.Set("Content-Length", strconv.Itoa(len(body)))
	_, _ = w.Write(body)
}

func (s *Server) handlePublicProfile(w http.ResponseWriter, r *http.Request) {
	p, err := s.publicProfile(r.Context(), r.PathValue("username"))
	if s.storeErr(w, r, err) {
		return
	}
	serveRendered(w, r, p.ETag, p.JSON, "application/json; charset=utf-8")
}

func (s *Server) handlePublicCourse(w http.ResponseWriter, r *http.Request) {
	c, err := s.publicCourse(r.Context(), r.PathValue("id"))
	if s.storeErr(w, r, err) {
		return
	}
	serveRendered(w, r, c.ETag, c.JSON, "application/json; charset=utf-8")
}

// handleQR нь профайлын холбоосыг QR PNG болгож өгнө (?size=256..1024, ?download=1).
func (s *Server) handleQR(w http.ResponseWriter, r *http.Request) {
	username := r.PathValue("username")
	if _, err := s.publicProfile(r.Context(), username); s.storeErr(w, r, err) {
		return
	}
	size, _ := strconv.Atoi(r.URL.Query().Get("size"))
	size = min(max(size, 256), 1024)
	url := s.baseURL(r) + "/t/" + username
	png, err := s.qrs.GetOrLoad(r.Context(), url+"|"+strconv.Itoa(size), func(context.Context) ([]byte, error) {
		return qrcode.Encode(url, qrcode.High, size)
	})
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "QR үүсгэж чадсангүй")
		return
	}
	w.Header().Set("Content-Type", "image/png")
	w.Header().Set("Cache-Control", "public, max-age=86400")
	if r.URL.Query().Get("download") == "1" {
		w.Header().Set("Content-Disposition", `attachment; filename="`+username+`-qr.png"`)
	}
	_, _ = w.Write(png)
}

// ---- HTML хуудсууд ----

func (s *Server) pageProfile(w http.ResponseWriter, r *http.Request) {
	p, err := s.publicProfile(r.Context(), r.PathValue("username"))
	if err != nil {
		s.pageError(w, r, err)
		return
	}
	serveRendered(w, r, p.ETag, p.HTML, "text/html; charset=utf-8") // үзэлтийг хөтөч /api/views-ээр мэдээлнэ
}

func (s *Server) pageCourse(w http.ResponseWriter, r *http.Request) {
	c, err := s.publicCourse(r.Context(), r.PathValue("id"))
	if err != nil {
		s.pageError(w, r, err)
		return
	}
	serveRendered(w, r, c.ETag, c.HTML, "text/html; charset=utf-8")
}

// handleTrackView: POST /api/views {kind: profile|course, id} — профайл, сургалтын хуудас нээгдэхэд хөтөч
// (нэвтэрсэн бол токентой) мэдээлнэ. HTML хуудас токенгүй ирдэг тул үзэгчийг энд л танина: багш өөрийнхөө
// профайл, сургалтыг үзвэл тоолохгүй, мэдэгдэл явуулахгүй.
// handleTrackView: POST /api/views {kind, id, vid, ref} — үзэлтийг тоолж (мэдэгдэл), багшид зориулсан
// үзэлтийн бичлэг үүсгэнэ; хариуд нь хугацаа илгээх ID, гарын үсэг өгнө. Багш өөрийнхийгөө үзвэл тоологдохгүй.
func (s *Server) handleTrackView(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Kind string `json:"kind"`
		ID   string `json:"id"`
		VID  string `json:"vid"` // хөтчийн санамсаргүй ID (давтагдаагүй зочин тоолоход)
		Ref  string `json:"ref"` // хаанаас ирсэн (домэйн; "self" = сайтын дотроос)
	}
	if !decode(w, r, &in) {
		return
	}
	uid := ""
	if p, ok := s.principal(r); ok && !p.IsGuest() {
		uid = p.UID
	}
	teacherID, target := "", ""
	switch in.Kind {
	case "profile":
		if p, err := s.publicProfile(r.Context(), in.ID); err == nil && p.Data.Teacher.ID != uid {
			t := p.Data.Teacher
			s.trackView(r, uid, t.ID, NotifProfileView, t.ID, "", "/t/"+t.Username)
			teacherID, target = t.ID, t.ID
		}
	case "course":
		if c, err := s.publicCourse(r.Context(), in.ID); err == nil && !teaches(&c.Data.Course, uid) {
			s.trackView(r, uid, c.Data.Course.TeacherID, NotifCourseView, c.Data.Course.ID, c.Data.Course.Title, "/c/"+c.Data.Course.ID)
			teacherID, target = c.Data.Course.TeacherID, c.Data.Course.ID
		}
	}
	if teacherID == "" || botRe.MatchString(r.UserAgent()) {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	v := &store.PageVisit{TeacherID: teacherID, Kind: in.Kind, TargetID: target, At: time.Now(), Referrer: refName(in.Ref), Device: deviceOf(r.UserAgent())}
	switch vid := cleanVID(in.VID); {
	case uid != "":
		v.VisitorID, v.UserName = uid, s.displayName(r.Context(), uid, "")
	case vid != "":
		v.VisitorID = "a:" + vid
	default:
		v.VisitorID = "ip:" + s.tokens.MAC("ip", s.clientIP(r))
	}
	if err := s.store.SaveVisit(r.Context(), v); err != nil {
		s.log.Warn("үзэлт хадгалах", "err", err)
		w.WriteHeader(http.StatusNoContent)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"visit": v.ID, "t": s.tokens.MAC("visit", v.ID)})
}

func (s *Server) pageError(w http.ResponseWriter, r *http.Request, err error) {
	status, msg := http.StatusInternalServerError, "Алдаа гарлаа"
	if errors.Is(err, store.ErrNotFound) {
		status, msg = http.StatusNotFound, "Хуудас олдсонгүй"
	} else {
		s.log.Error("page", "err", err, "path", r.URL.Path)
	}
	s.renderError(w, r, status, msg)
}

// renderError — сайтын загвартай алдааны хуудас (404 бол хайсан хаяг, санал болгох холбоосуудтай).
func (s *Server) renderError(w http.ResponseWriter, r *http.Request, status int, msg string) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if r.Method == http.MethodHead {
		return
	}
	p := r.URL.Path
	if len([]rune(p)) > 120 {
		p = string([]rune(p)[:120]) + "…"
	}
	_ = s.tmpl.ExecuteTemplate(w, "error.html", map[string]any{"Status": status, "Message": msg, "Path": p, "Contact": s.cfg.ContactEmail})
}

// notFoundMW — бүртгэлгүй хаягт Go-ийн «404 page not found» текстийн оронд сайтын загвартай 404 хуудас.
// API (/api/...) болон бусад method-ийн хариу хэвээр (JSON клиентүүд, 405).
func (s *Server) notFoundMW(mux *http.ServeMux) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if (r.Method == http.MethodGet || r.Method == http.MethodHead) && !strings.HasPrefix(r.URL.Path, "/api/") {
			if _, pattern := mux.Handler(r); pattern == "" {
				if to := slashRedirect(mux, r); to != "" { // /c/<id>/ → /c/<id> (404 биш, гол хаяг руу 301)
					http.Redirect(w, r, to, http.StatusMovedPermanently)
					return
				}
				s.renderError(w, r, http.StatusNotFound, "Хуудас олдсонгүй")
				return
			}
		}
		mux.ServeHTTP(w, r)
	})
}

func (s *Server) pageHome(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=60")
	data := map[string]any{"PublicURL": s.cfg.PublicURL, "Contact": s.cfg.ContactEmail, "Pricing": s.homePricing()}
	s.homeSEO(r.Context(), data) // гарчиг, серверээс гарах сургалт/багшийн холбоос, FAQ (seo_catalog.go)
	if err := s.tmpl.ExecuteTemplate(w, "home.html", data); err != nil {
		s.log.Error("template", "err", err, "page", "home")
	}
}

// pricePlan — нүүрний «Үнэ» хэсгийн нэг багц.
type pricePlan struct {
	Name, Term, Storage string
	Price, PerMonth     int64
	Save                int  // сарын багцтай харьцуулсан хэмнэлт (%)
	Best                bool // сард ногдох үнэ нь ганцаараа хамгийн бага
}

// homePricing — багш, байгууллагын багц (store.Plans, store.OrgPlans), үнэгүй хугацаа, шимтгэл: нүүрэнд үнэ өөрчлөгдөхөд
// дагаж шинэчлэгдэнэ.
func (s *Server) homePricing() map[string]any {
	conv := func(ps []store.Plan) []pricePlan {
		var monthly int64
		low, lowN := int64(0), 0
		for _, p := range ps {
			per := p.Price / int64(p.Months)
			if p.Months == 1 {
				monthly = p.Price
			}
			switch {
			case lowN == 0 || per < low:
				low, lowN = per, 1
			case per == low:
				lowN++
			}
		}
		out := make([]pricePlan, 0, len(ps))
		for _, p := range ps {
			pp := pricePlan{Name: p.Name, Term: store.PlanTerm(p.Months), Storage: sizeLabel(p.StorageMB), Price: p.Price, PerMonth: p.Price / int64(p.Months)}
			if monthly > 0 && p.Months > 1 {
				pp.Save = int(math.Round((1 - float64(pp.PerMonth)/float64(monthly)) * 100))
			}
			pp.Best = p.Months > 1 && pp.PerMonth == low && lowN == 1
			out = append(out, pp)
		}
		return out
	}
	return map[string]any{"Teacher": conv(store.Plans), "Org": conv(store.OrgPlans), "TrialMonths": store.PlanTrialMonths,
		"TeacherFee": store.TransactionFeePct, "OrgFee": store.OrgFeePct, "BuyerFee": s.cfg.ServiceFeePct, "FreeMB": sizeLabel(s.cfg.StorageFreeMB)}
}

// pageIntro — танилцуулгын кино интро (static/intro2.html, бие даасан хуудас: template-гүй, JS template literal хэвээр).
func (s *Server) pageIntro(w http.ResponseWriter, r *http.Request) {
	b, err := staticFS.ReadFile("static/intro2.html")
	if err != nil {
		http.NotFound(w, r)
		return
	}
	b = bytes.Replace(b, []byte("<!--SEO-->"), []byte(staticHead(strings.TrimRight(s.cfg.PublicURL, "/"), "/intro2")), 1)
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=300")
	_, _ = w.Write(b)
}

// pageAR — «Систем хэрхэн ажилладаг вэ?» 3D тайлбар (static/ar.html: template-гүй, скрипт нь /static/ar.js).
// /static нь жилийн "immutable" кэштэй тул скриптүүдийг ?v=<assetVersion>-тэй холбоно: эс бөгөөс өмнө орсон
// браузер (утас) хуучин ar.js-ээ кэшээс ашигласаар, шинэ HTML-тэй таарахгүй (жишээ нь карт хумигдахгүй) болдог.
func (s *Server) pageAR(w http.ResponseWriter, r *http.Request) {
	b, err := staticFS.ReadFile("static/ar.html")
	if err != nil {
		http.NotFound(w, r)
		return
	}
	for _, f := range []string{"/static/ar.js", "/static/vendor/three-r128.min.js"} {
		b = bytes.ReplaceAll(b, []byte(`src="`+f+`"`), []byte(`src="`+f+`?v=`+assetVersion+`"`))
	}
	b = bytes.Replace(b, []byte("<!--SEO-->"), []byte(staticHead(strings.TrimRight(s.cfg.PublicURL, "/"), "/ar")), 1)
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=300")
	_, _ = w.Write(b)
}

// pageLab — «Хамтын ажиллагааны лаборатори» (static/lab.html: template-гүй, inline скриптгүй). Скрипт, CSS-ийг
// ?v=<assetVersion>-тэй холбоно; lab.js туршилтын файлуудаа (lab-sim-*.js) өөрийн v-ээр ачаална. SEO толгой (title,
// canonical, JSON-LD) болон бүх салбар, лабораторийн нэр, тайлбарын жагсаалтыг lab.js-ийн каталогоос серверт
// суулгана (lab_catalog.go) — JS ажиллуулдаггүй мөлхөгч, AI хайлт агуулгыг уншина.
func (s *Server) pageLab(w http.ResponseWriter, r *http.Request) { s.labPage(w, r, labPageLab) }

// pageGameLab — «Тоглоомын лаборатори» (/gamelab): ижил lab.html + lab.js, зөвхөн lab.js-ийн GAME салбарууд (хүүхдийн тоглоом).
func (s *Server) pageGameLab(w http.ResponseWriter, r *http.Request) { s.labPage(w, r, labPageGame) }

func (s *Server) labPage(w http.ResponseWriter, r *http.Request, pg labPage) {
	b, err := labPageHTML(strings.TrimRight(s.cfg.PublicURL, "/"), pg)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=300")
	_, _ = w.Write(b)
}

func (s *Server) pageStatic(name string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=60")
		if err := s.tmpl.ExecuteTemplate(w, name+".html", map[string]any{"PublicURL": s.cfg.PublicURL, "Contact": s.cfg.ContactEmail, "Providers": s.providers()}); err != nil {
			s.log.Error("template", "err", err, "page", name)
		}
	}
}
