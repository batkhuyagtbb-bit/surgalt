package httpapi

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"surgalt/internal/files"
	"surgalt/internal/store"
)

const maxPrice = 100_000_000 // ₮

type courseInput struct {
	Title         string `json:"title"`
	Description   string `json:"description"`
	Price         int64  `json:"price"`
	Published     bool   `json:"published"`
	Drip          bool   `json:"drip"`            // хичээлүүд дарааллаар нээгдэнэ
	UnlockAllPaid bool   `json:"unlock_all_paid"` // багц төлсөн бол бүгд шууд
	Camera        string `json:"camera"`          // off | optional | required
	Certificate   bool   `json:"certificate"`     // сертификат олгоно
	MaxWarnings   int    `json:"max_warnings"`    // таб солих сануулгын тоо (1-20, 0 = 3)
	BlockHours    int    `json:"block_hours"`     // (хуучин) хориг, цаг
	BlockMinutes  int    `json:"block_minutes"`   // хэтэрвэл хэдэн минутын дараа автоматаар нээгдэх (0 = анхдагч 30 мин, -1 = багш нээтэл)
	// AccessCode — нууц үгтэй сургалт ("" = нууц үггүй); ирээгүй (nil) бол одоогийнхоо хэвээр.
	AccessCode *string `json:"access_code"`
	// Cover — толгойн зургийн загвар (t01–t20, "" = градиент); ирээгүй (nil) бол одоогийнх хэвээр.
	Cover *string `json:"cover"`
	// ProgramID — байгууллагын мэргэжлийн хөтөлбөр ("" = хөтөлбөргүй); ирээгүй (nil) бол хэвээр.
	ProgramID *string `json:"program_id"`
}

// teacherCourse — багшид: нууц үгтэй сургалтын нууц үг харагдана (нийтэд хэзээ ч гарахгүй).
type teacherCourse struct {
	*store.Course
	AccessCode string `json:"access_code"`
}

func (in *courseInput) validate() string {
	in.Title = strings.TrimSpace(in.Title)
	switch {
	case in.Title == "" || utf8.RuneCountInString(in.Title) > 200:
		return "гарчиг 1-200 тэмдэгт байх ёстой"
	case len(strings.Fields(in.Description)) > maxDescWords:
		return "товч тайлбар 50 үгэнд багтах ёстой"
	case utf8.RuneCountInString(in.Description) > 20000:
		return "тайлбар хэт урт байна"
	case in.Price < 0 || in.Price > maxPrice:
		return "үнэ 0-100,000,000₮ хооронд байх ёстой"
	}
	if in.MaxWarnings < 0 || in.MaxWarnings > 20 {
		return "сануулгын тоо 1-20 хооронд байх ёстой"
	}
	if in.BlockHours < 0 || in.BlockHours > 24*30 {
		return "хоригийн хугацаа 0-720 цаг байх ёстой"
	}
	if in.BlockMinutes < blockManual || in.BlockMinutes > 60*24*30 {
		return "хоригийн хугацаа 0-43200 минут байх ёстой (−1 = багш нээх хүртэл)"
	}
	if in.BlockMinutes == 0 && in.BlockHours > 0 { // хуучин талбараар ирвэл минут руу хөрвүүлнэ
		in.BlockMinutes = in.BlockHours * 60
	}
	in.BlockHours = 0
	if in.AccessCode != nil {
		code := strings.Join(strings.Fields(*in.AccessCode), " ")
		if n := utf8.RuneCountInString(code); code != "" && (n < minCodeLen || n > maxCodeLen) {
			return "нууц үг 4-64 тэмдэгт байх ёстой"
		}
		in.AccessCode = &code
	}
	switch in.Camera {
	case "":
		in.Camera = "optional"
	case "off", "optional", "required":
	default:
		return "камерын горим: off, optional, required"
	}
	return ""
}

// invalidateTeacher нь багшийн профайл болон сургалтуудын кэшийг цэвэрлэнэ.
func (s *Server) invalidateTeacher(r *http.Request, teacherID, username string) {
	s.profiles.Delete(username)
	if cs, err := s.store.CoursesByTeacher(r.Context(), teacherID, false); err == nil {
		for _, c := range cs {
			s.courses.Delete(c.ID)
			s.search.markDirty()
		}
	}
	// Байгууллагын сургалтад холбогдсон бол тэдгээрийн хуудас, байгууллагын профайл багшийн нэр, зургийг харуулдаг.
	if cs, err := s.store.CoursesTaughtBy(r.Context(), teacherID); err == nil {
		for i := range cs {
			s.courseEdited(r.Context(), &cs[i])
		}
	}
}

// courseProgram — сургалтын хөтөлбөрийг шалгана: байгууллагын хөтөлбөр эсвэл хоосон.
func (s *Server) courseProgram(w http.ResponseWriter, r *http.Request, uid string, id *string) (string, bool) {
	if id == nil || *id == "" {
		return "", true
	}
	org, _ := s.orgOf(r.Context(), uid)
	p, ok := validProgram(org, *id)
	if !ok {
		writeErr(w, http.StatusBadRequest, "ийм мэргэжлийн хөтөлбөр олдсонгүй — хуудсаа сэргээнэ үү")
	}
	return p, ok
}

func (s *Server) handleCreateCourse(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacher(w, r)
	if !ok {
		return
	}
	var in courseInput
	if !decode(w, r, &in) {
		return
	}
	if msg := in.validate(); msg != "" {
		writeErr(w, http.StatusBadRequest, msg)
		return
	}
	program, ok := s.courseProgram(w, r, c.UID, in.ProgramID)
	if !ok {
		return
	}
	course := &store.Course{TeacherID: c.UID, Title: in.Title, Description: in.Description, Price: in.Price, Published: in.Published, Drip: in.Drip, UnlockAllPaid: in.UnlockAllPaid, Camera: in.Camera, Certificate: in.Certificate, MaxWarnings: in.MaxWarnings, BlockHours: in.BlockHours, BlockMinutes: in.BlockMinutes, ProgramID: program}
	if in.AccessCode != nil {
		course.AccessCode, course.Locked = *in.AccessCode, *in.AccessCode != ""
	}
	if in.Cover != nil {
		if msg := coverOK(*in.Cover, c.UID); msg != "" {
			writeErr(w, http.StatusBadRequest, msg)
			return
		}
		course.Cover = *in.Cover
	}
	if err := s.store.CreateCourse(r.Context(), course); s.storeErr(w, r, err) {
		return
	}
	s.profiles.Delete(c.Name)
	s.search.markDirty()
	writeJSON(w, http.StatusCreated, teacherCourse{course, course.AccessCode})
}

func (s *Server) handleUpdateCourse(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacher(w, r)
	if !ok {
		return
	}
	var in courseInput
	if !decode(w, r, &in) {
		return
	}
	if msg := in.validate(); msg != "" {
		writeErr(w, http.StatusBadRequest, msg)
		return
	}
	course := &store.Course{ID: r.PathValue("id"), TeacherID: c.UID, Title: in.Title, Description: in.Description, Price: in.Price, Published: in.Published, Drip: in.Drip, UnlockAllPaid: in.UnlockAllPaid, Camera: in.Camera, Certificate: in.Certificate, MaxWarnings: in.MaxWarnings, BlockHours: in.BlockHours, BlockMinutes: in.BlockMinutes}
	if in.AccessCode != nil {
		course.AccessCode = *in.AccessCode
	} else if cur, err := s.store.CourseByID(r.Context(), course.ID); err == nil && cur.TeacherID == c.UID {
		course.AccessCode = cur.AccessCode // «Нийтлэх» г.м хэсэгчилсэн хадгалалт нууц үгийг арилгахгүй
	}
	if in.Cover != nil {
		if msg := coverOK(*in.Cover, c.UID); msg != "" {
			writeErr(w, http.StatusBadRequest, msg)
			return
		}
		course.Cover = *in.Cover
	} else if cur, err := s.store.CourseByID(r.Context(), course.ID); err == nil {
		course.Cover = cur.Cover // хэсэгчилсэн хадгалалт зургийг арилгахгүй
	}
	program, ok := s.courseProgram(w, r, c.UID, in.ProgramID)
	if !ok {
		return
	}
	if err := s.store.UpdateCourse(r.Context(), course); s.storeErr(w, r, err) {
		return
	}
	if in.ProgramID != nil && program != course.ProgramID {
		updated, err := s.store.SetCourseOrg(r.Context(), c.UID, course.ID, program, course.Teachers)
		if s.storeErr(w, r, err) {
			return
		}
		course = updated
	}
	s.courseEdited(r.Context(), course)
	writeJSON(w, http.StatusOK, teacherCourse{course, course.AccessCode})
}

// ownCourse нь сургалтыг ачаалж, дуудагч эзэмшигч мөн эсэхийг шалгана.
func (s *Server) ownCourse(w http.ResponseWriter, r *http.Request, uid string) (*store.Course, bool) {
	course, err := s.store.CourseByID(r.Context(), r.PathValue("id"))
	if s.storeErr(w, r, err) {
		return nil, false
	}
	if course.TeacherID != uid {
		writeErr(w, http.StatusNotFound, "мэдээлэл олдсонгүй — устгагдсан байж магадгүй")
		return nil, false
	}
	if !s.planOpen(w, r, uid) {
		return nil, false
	}
	return course, true
}

type lessonInput struct {
	Hidden       bool              `json:"hidden"` // шинээр үүсгэхэд: бэлтгэж дуусаагүй — суралцагчдад харагдахгүй
	Title        string            `json:"title"`
	Content      string            `json:"content"`
	VideoURL     string            `json:"video_url"`
	IsFree       bool              `json:"is_free"`
	Price        int64             `json:"price"`          // төлбөртэй хичээлийн дангаар худалдах үнэ (₮)
	UnlockAfterH int               `json:"unlock_after_h"` // өмнөх хичээлийг үзснээс хойш хэдэн цагийн дараа (0 = шууд)
	AlwaysOpen   bool              `json:"always_open"`    // дарааллаас үл хамааран нээлттэй
	Format       string            `json:"format"`         // lecture | seminar | practice | lab | ""
	Mode         string            `json:"mode"`           // classroom | online | blended | ""
	Section      string            `json:"section"`        // хичээлийн бүлэг (модуль), хоосон = бүлэггүй
	Blocks       []store.Block     `json:"blocks"`         // дэлгэрэнгүй агуулга (текст, зураг, дуу, видео, файл, асуулт)
	ActiveMin    int               `json:"active_min"`     // идэвхтэй суралцах ёстой минут
	Exam         *store.Exam       `json:"exam"`           // хоосон биш бол шалгалт
	Assignment   *store.Assignment `json:"assignment"`     // хоосон биш бол даалгавар
	Discussion   bool              `json:"discussion"`     // хэлэлцүүлэгтэй (лайк, сэтгэгдэл)
	UnlockRule   string            `json:"unlock_rule"`    // дараалалд нээгдэх нөхцөл (store.UnlockRules)
}

// Толгойн зургийн эх сурвалж (Course.Cover): "tNN" загвар | өөрийн public файл (/files/<багш>/public/…) | https зургийн
// холбоос | "embed:" + HTML/холбоос (суралцагчид sandbox iframe-д, блокийн embed-тэй ижил).
const coverEmbedPrefix, maxCoverEmbed = "embed:", 20_000

func coverOK(cover, teacherID string) string {
	switch {
	case cover == "", coverRe.MatchString(cover):
		return ""
	case strings.HasPrefix(cover, coverEmbedPrefix):
		t := strings.TrimSpace(strings.TrimPrefix(cover, coverEmbedPrefix))
		if t == "" || len(t) > maxCoverEmbed {
			return "embed код 1-20,000 тэмдэгт байх ёстой"
		}
		return ""
	case strings.HasPrefix(cover, "/files/"):
		if !strings.HasPrefix(cover, "/files/"+teacherID+"/"+files.Public+"/") {
			return "толгойн зураг нь өөрийн нээлттэй (public) файл байх ёстой"
		}
		return ""
	case validURL(cover) && len(cover) <= maxBlockURL:
		return ""
	}
	return "толгойн зураг нь загвар, өөрийн файл, https холбоос эсвэл embed байх ёстой"
}

// coverKind — харагдацад: tpl | img | embed | "" (загвар.html, студи ижил дүрмээр).
func coverKind(cover string) string {
	switch {
	case cover == "":
		return ""
	case coverRe.MatchString(cover):
		return "tpl"
	case strings.HasPrefix(cover, coverEmbedPrefix):
		return "embed"
	}
	return "img"
}

// coverRe — толгойн зургийн загварын ID (/static/covers/t01.svg … t20.svg).
var coverRe = regexp.MustCompile(`^t(0[1-9]|[1-9][0-9]|1[01][0-9]|120)$`) // t01–t100 (салбар бүр), t101–t120 (хөдөлгөөнт)

// maxDescWords — сургалтын товч тайлбарын дээд үгийн тоо (карт, нийтийн хуудасны толгойд багтахуйц).
const maxDescWords = 50

const maxUnlockHours = 24 * 365

// validate: агуулга бүр үнэгүй эсвэл төлбөртэй; төлбөртэй бол үнээ заана
// (сургалтад багц үнэ байвал 0 = "зөвхөн багцаар").
func (in *lessonInput) validate(teacherID string, course *store.Course) string {
	in.Title = strings.TrimSpace(in.Title)
	in.Section = strings.Join(strings.Fields(in.Section), " ")
	if in.IsFree {
		in.Price = 0
	}
	switch {
	case in.Title == "" || utf8.RuneCountInString(in.Title) > 200:
		return "гарчиг 1-200 тэмдэгт байх ёстой"
	case len(in.Content) > 200_000:
		return "агуулга хэт урт байна"
	case in.VideoURL != "" && !validURL(in.VideoURL) && !files.OwnedBy(in.VideoURL, teacherID):
		return "медиа нь http(s) холбоос эсвэл өөрийн файлын сангийн файл байх ёстой"
	case in.Price < 0 || in.Price > maxPrice:
		return "үнэ 0-100,000,000₮ хооронд байх ёстой"
	case !in.IsFree && in.Price == 0 && course.Price == 0 && !course.Locked: // нууц үгтэй сургалтад нууц үгээр нээгдэнэ
		return "төлбөртэй хичээлийн үнийг заана уу (эсвэл сургалтад багц үнэ тавина уу)"
	case in.UnlockAfterH < 0 || in.UnlockAfterH > maxUnlockHours:
		return "нээгдэх хугацаа 0-8760 цаг байх ёстой"
	case in.Format != "" && store.LessonFormats[in.Format] == "":
		return "сургалтын хэлбэрээ сонгоно уу: лекц, семинар, дадлага эсвэл лаборатори"
	case in.Mode != "" && store.LessonModes[in.Mode] == "":
		return "заах аргын төрлөө сонгоно уу: танхимын, цахим эсвэл холимог"
	case utf8.RuneCountInString(in.Section) > 80:
		return "бүлгийн нэр 80 тэмдэгтээс хэтрэхгүй байх ёстой"
	case store.UnlockRules[in.UnlockRule] == "":
		return "нээгдэх нөхцөлөө сонгоно уу"
	}
	if in.ActiveMin < 0 || in.ActiveMin > 600 {
		return "идэвхтэй суралцах хугацаа 0-600 минут байх ёстой"
	}
	if in.Exam != nil && in.Assignment != nil {
		return "нэг хичээл зэрэг шалгалт, даалгавар байх боломжгүй — аль нэгийг нь сонгоно уу"
	}
	if msg := validateExam(in.Exam); msg != "" {
		return msg
	}
	if msg := validateAssignment(in.Assignment); msg != "" {
		return msg
	}
	if msg := validateBlocks(in.Blocks, teacherID); msg != "" {
		return msg
	}
	// Түвшнээр шүүсэн шалгалтад тэр түвшний асуулт дор хаяж нэг байх ёстой (эс бөгөөс хэн ч эхлүүлж чадахгүй).
	if in.Exam != nil && len(in.Exam.Levels) > 0 && !slices.ContainsFunc(in.Blocks, func(b store.Block) bool {
		return b.Type == "quiz" && b.Quiz != nil && slices.Contains(in.Exam.Levels, b.Quiz.Level)
	}) {
		return "шалгалтад сонгосон түвшний асуулт алга — асуултуудад түвшин тавих эсвэл бүх түвшнийг сонгоно уу"
	}
	return ""
}

func lessonFromInput(in lessonInput, courseID string) *store.Lesson {
	return &store.Lesson{CourseID: courseID, Title: in.Title, Content: in.Content, VideoURL: in.VideoURL, IsFree: in.IsFree, Price: in.Price,
		UnlockAfterH: in.UnlockAfterH, AlwaysOpen: in.AlwaysOpen, Format: in.Format, Mode: in.Mode, Section: in.Section, Blocks: in.Blocks, ActiveMin: in.ActiveMin, Exam: in.Exam, Assignment: in.Assignment, Discussion: in.Discussion, UnlockRule: in.UnlockRule, Hidden: in.Hidden}
}

func (s *Server) handleCreateLesson(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	course, ok := s.teachCourse(w, r, c.UID)
	if !ok {
		return
	}
	var in lessonInput
	if !decode(w, r, &in) {
		return
	}
	if msg := in.validate(course.TeacherID, course); msg != "" {
		writeErr(w, http.StatusBadRequest, msg)
		return
	}
	l := lessonFromInput(in, course.ID)
	if !l.Hidden { // хаалттай модульд нэмсэн хичээл ч хаалттай — модуль бүхэлдээ хамт нээгдэж/хаагдана
		if ls, err := s.store.LessonsByCourse(r.Context(), course.ID); err == nil && sectionClosed(ls, l.Section, nil) {
			l.Hidden = true
		}
	}
	if err := s.store.CreateLesson(r.Context(), l); s.storeErr(w, r, err) {
		return
	}
	s.courseEdited(r.Context(), course)
	writeJSON(w, http.StatusCreated, l)
}

func (s *Server) handleUpdateLesson(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	course, ok := s.teachCourse(w, r, c.UID)
	if !ok {
		return
	}
	var in lessonInput
	if !decode(w, r, &in) {
		return
	}
	if msg := in.validate(course.TeacherID, course); msg != "" {
		writeErr(w, http.StatusBadRequest, msg)
		return
	}
	l := lessonFromInput(in, course.ID)
	l.ID = r.PathValue("lid")
	before, _ := s.store.LessonsByCourse(r.Context(), course.ID)
	if err := s.store.UpdateLesson(r.Context(), l); s.storeErr(w, r, err) {
		return
	}
	// Бүлгийг нь сольж хаалттай модуль руу оруулсан бол хамт хаагдана.
	if after, err := s.store.LessonsByCourse(r.Context(), course.ID); err == nil && before != nil {
		if err := s.hideMovedIntoClosed(r, course.ID, before, after); s.storeErr(w, r, err) {
			return
		}
		if cur, err := s.store.LessonByID(r.Context(), course.ID, l.ID); err == nil {
			l.Hidden = cur.Hidden
		}
	}
	s.courseEdited(r.Context(), course)
	writeJSON(w, http.StatusOK, l)
}

// handleReorderLessons: багш хичээлүүдийг чирж зөөсний дараа бүх дараалал ба бүлгийг нэг дор хадгална.
func (s *Server) handleReorderLessons(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	course, ok := s.teachCourse(w, r, c.UID)
	if !ok {
		return
	}
	var in struct {
		Items []store.LessonOrder `json:"items"`
	}
	if !decode(w, r, &in) {
		return
	}
	if len(in.Items) > 2000 {
		writeErr(w, http.StatusBadRequest, "хичээл хэт олон байна")
		return
	}
	for i := range in.Items {
		in.Items[i].Section = strings.Join(strings.Fields(in.Items[i].Section), " ")
		if utf8.RuneCountInString(in.Items[i].Section) > 80 {
			writeErr(w, http.StatusBadRequest, "бүлгийн нэр 80 тэмдэгтээс хэтрэхгүй байх ёстой")
			return
		}
	}
	before, _ := s.store.LessonsByCourse(r.Context(), course.ID)
	if err := s.store.ReorderLessons(r.Context(), course.ID, in.Items); err != nil {
		if errors.Is(err, store.ErrNotFound) {
			writeErr(w, http.StatusBadRequest, "хичээлийн жагсаалт таарахгүй байна — хуудсаа сэргээнэ үү")
			return
		}
		s.storeErr(w, r, err)
		return
	}
	// Нээлттэй хичээлийг хаалттай модуль руу чирж оруулбал хамт хаагдана.
	if after, err := s.store.LessonsByCourse(r.Context(), course.ID); err == nil && before != nil {
		if err := s.hideMovedIntoClosed(r, course.ID, before, after); s.storeErr(w, r, err) {
			return
		}
	}
	s.courseEdited(r.Context(), course)
	lessons, err := s.store.LessonsByCourse(r.Context(), course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	writeJSON(w, http.StatusOK, lessons)
}

// lessonAccess: үнэгүй, багш, дангаар худалдаж авсан, эсвэл үнэтэй багцад элссэн.
// Нууц үгтэй сургалт: зөвхөн багш болон одоогийн нууц үгийг оруулсан хүн (өмнө нь элссэн ч) — үнэгүй хичээл ч түгжээтэй.
func (s *Server) lessonAccess(ctx context.Context, uid string, course *store.Course, l *store.Lesson) (bool, error) {
	if tutors(ctx, course, uid) {
		return true, nil
	}
	if course.Locked {
		return s.codeUnlocked(ctx, uid, course)
	}
	if l.IsFree {
		return true, nil
	}
	if course.Price > 0 {
		if ok, err := s.store.IsEnrolled(ctx, uid, course.ID); err != nil || ok {
			return ok, err
		}
	}
	bought, err := s.store.PurchasedLessons(ctx, uid, course.ID)
	if err != nil {
		return false, err
	}
	for _, id := range bought {
		if id == l.ID {
			return true, nil
		}
	}
	return false, nil
}

// ---- дараалсан нээлт (drip) ----

// LessonState нь суралцагчид нэг хичээл одоо нээлттэй юу, үгүй бол яагаад, хэзээ нээгдэхийг хэлнэ.
type LessonState struct {
	Open       bool       `json:"open"`
	Reason     string     `json:"reason,omitempty"` // "prev" — өмнөхөө үзээгүй, "quiz" — өмнөхийн асуултуудад бүрэн зөв хариулаагүй, "timer" — хугацаа болоогүй
	PrevTitle  string     `json:"prev_title,omitempty"`
	UnlockAt   *time.Time `json:"unlock_at,omitempty"`
	QuizLeft   int        `json:"quiz_left,omitempty"`   // quiz: хэдэн асуулт зөв хариулагдаагүй үлдсэн
	QuizTotal  int        `json:"quiz_total,omitempty"`  // quiz: өмнөх хичээлийн нийт асуулт
	ActiveLeft int        `json:"active_left,omitempty"` // active: өмнөх хичээлд дутуу идэвхтэй минут
	ActiveMin  int        `json:"active_min,omitempty"`
}

// quizBlockIDs — хичээл доторх өөрийгөө сорих асуултуудын ID (шалгалтын хичээлд хамаарахгүй: тэр тусдаа тэнцдэг).
func quizBlockIDs(l *store.Lesson) []string {
	if l.Exam != nil {
		return nil
	}
	var ids []string
	for _, b := range l.Blocks {
		if b.Type == "quiz" && b.Quiz != nil && b.ShowIf == nil { // нөхцөлт (салаалсан) хэсгийн асуулт заавал биш
			ids = append(ids, b.ID)
		}
	}
	return ids
}

// quizMastery — хичээлийн асуултуудаас хэд нь зөв хариулагдсан, бүгд зөв үү, хэзээ дууссан бэ.
// QuizDoneAt хадгалагдаагүй хуучин явцад "бүгд зөв" байвал үзсэн цагаар тооцно.
func quizMastery(l *store.Lesson, p *store.LessonProgress) (correct, total int, done bool, at time.Time) {
	ids := quizBlockIDs(l)
	total = len(ids)
	if p == nil {
		return 0, total, total == 0, time.Time{}
	}
	for _, id := range ids {
		if p.Quiz[id] {
			correct++
		}
	}
	done = correct == total
	at = p.ViewedAt
	if p.QuizDoneAt != nil {
		done, at = true, *p.QuizDoneAt
	}
	return
}

// dripExtra — дарааллын шалгалтад хэрэгтэй нэмэлт баримт: хичээл бүрийн идэвхтэй секунд, тэнцсэн шалгалт.
type dripExtra struct {
	active  map[string]int
	passed  map[string]bool
	granted map[string]bool // «багш гараар нээнэ» хичээлүүдээс багш энэ суралцагчид нээсэн нь (lesson_grants)
}

// dripFacts — lessons: сургалтын хичээлүүд (багш гараар нээдэг хичээл байхгүй бол нээсэн эрхийг уншихгүй).
func (s *Server) dripFacts(ctx context.Context, uid, courseID string, lessons []store.Lesson) dripExtra {
	x := dripExtra{active: map[string]int{}, passed: map[string]bool{}, granted: map[string]bool{}}
	if slices.ContainsFunc(lessons, func(l store.Lesson) bool { return l.UnlockRule == "manual" && !l.AlwaysOpen }) {
		if g, err := s.store.LessonGrants(ctx, uid, courseID); err == nil {
			x.granted = g
		}
	}
	if ss, err := s.store.Sessions(ctx, store.ActivityFilter{UserID: uid, CourseID: courseID}, 5000); err == nil {
		for _, v := range ss {
			x.active[v.LessonID] += v.ActiveSec
		}
	}
	if atts, err := s.store.ExamAttempts(ctx, store.ActivityFilter{UserID: uid, CourseID: courseID}); err == nil {
		for _, a := range atts {
			if a.Passed {
				x.passed[a.LessonID] = true
			}
		}
	}
	return x
}

// dripState — дараагийн хичээл нээгдэх дүрэм:
//  1. Өмнөх хичээлийг үзсэн байх.
//  2. Өмнөх хичээлийн идэвхтэй суралцах хугацааг (ActiveMin) гүйцээсэн байх (эсвэл "дууслаа" гэсэн).
//  3. Өмнөх нь шалгалт бол тэнцсэн, асуулттай бол бүгдэд нь зөв хариулсан байх — тэгвэл цаг, өдрөөс
//     үл хамааран ШУУД нээгдэнэ (таймер хамаарахгүй).
//     Идэвхтэй хугацаатай хичээлийн минутыг бүрэн үзсэн бол мөн шууд нээгдэнэ.
//  4. Асуулт, шалгалт, идэвхтэй хугацаа аль нь ч үгүй хичээлд л хүлээх хугацаа (UnlockAfterH) үйлчилнэ.
func dripState(course *store.Course, lessons []store.Lesson, l *store.Lesson, progress map[string]store.LessonProgress, fullAccess bool, now time.Time, x dripExtra) LessonState {
	if !course.Drip || l.AlwaysOpen || fullAccess {
		return LessonState{Open: true}
	}
	var prev *store.Lesson
	for i := range lessons {
		if lessons[i].Position < l.Position && (prev == nil || lessons[i].Position > prev.Position) {
			prev = &lessons[i]
		}
	}
	if prev == nil {
		return LessonState{Open: true}
	}
	if l.UnlockRule == "manual" { // багш гараар нээнэ ("Шууд нээлттэй болгох" = AlwaysOpen; нэг суралцагчид — lesson_grants)
		if x.granted[l.ID] {
			return LessonState{Open: true}
		}
		return LessonState{Reason: "manual", PrevTitle: prev.Title}
	}
	p, ok := progress[prev.ID]
	if !ok {
		return LessonState{Reason: "prev", PrevTitle: prev.Title}
	}
	if l.UnlockRule != "" {
		return ruleState(l, prev, &p, now, x)
	}
	if need := prev.ActiveMin * 60; need > 0 && p.CompletedAt == nil && x.active[prev.ID] < need {
		left := (need - x.active[prev.ID] + 59) / 60
		return LessonState{Reason: "active", PrevTitle: prev.Title, ActiveLeft: left, ActiveMin: prev.ActiveMin}
	}
	if prev.Exam != nil {
		if x.passed[prev.ID] {
			return LessonState{Open: true}
		}
		return LessonState{Reason: "exam", PrevTitle: prev.Title}
	}
	correct, total, done, _ := quizMastery(prev, &p)
	if total > 0 {
		if done {
			return LessonState{Open: true} // асуултуудад бүгдэд нь зөв → цаг, өдөр хамаагүй шууд
		}
		return LessonState{Reason: "quiz", PrevTitle: prev.Title, QuizLeft: total - correct, QuizTotal: total}
	}
	if prev.ActiveMin > 0 {
		return LessonState{Open: true} // идэвхтэй минутаа бүрэн үзсэн → цаг, өдөр хамаагүй шууд
	}
	base := p.ViewedAt
	if p.CompletedAt != nil {
		base = *p.CompletedAt
	}
	at := base.Add(time.Duration(l.UnlockAfterH) * time.Hour)
	if now.Before(at) {
		return LessonState{Reason: "timer", PrevTitle: prev.Title, UnlockAt: &at}
	}
	return LessonState{Open: true}
}

// fullAccess: багш, эсвэл үнэтэй багцад элссэн бөгөөд сургалт "багц төлсөн бол бүгд нээлттэй" тохиргоотой.
func fullAccess(ctx context.Context, course *store.Course, uid string, enrolled bool) bool {
	return tutors(ctx, course, uid) || (course.UnlockAllPaid && enrolled && course.Price > 0)
}

// handleCompleteLesson: суралцагч хичээлээ дууссан гэж тэмдэглэнэ (явцын хэсэгт харагдана).
func (s *Server) handleCompleteLesson(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, err := s.store.CourseByID(r.Context(), r.PathValue("id"))
	if s.storeErr(w, r, err) {
		return
	}
	l, err := s.store.LessonByID(r.Context(), course.ID, r.PathValue("lid"))
	if s.storeErr(w, r, err) {
		return
	}
	if hiddenFrom(r.Context(), l, course, c.UID) {
		s.apiErr(w, r, errLessonHidden)
		return
	}
	has, err := s.lessonAccess(r.Context(), c.UID, course, l)
	if s.storeErr(w, r, err) {
		return
	}
	if !has {
		writeErr(w, http.StatusForbidden, "танд энэ хичээлийг үзэх эрх байхгүй")
		return
	}
	if l.Exam != nil && !tutors(r.Context(), course, c.UID) {
		writeErr(w, http.StatusConflict, "энэ хичээл шалгалтад тэнцсэнээр дуусна")
		return
	}
	if l.Assignment != nil && !tutors(r.Context(), course, c.UID) {
		if _, err := s.store.SubmissionFor(r.Context(), c.UID, l.ID); err != nil {
			writeErr(w, http.StatusConflict, "энэ хичээл даалгаврын хариугаа илгээснээр дуусна")
			return
		}
	}
	if l.ActiveMin > 0 && !tutors(r.Context(), course, c.UID) {
		done, err := s.lessonActiveSec(r.Context(), c.UID, l.ID)
		if s.storeErr(w, r, err) {
			return
		}
		if done < l.ActiveMin*60 {
			writeJSON(w, http.StatusConflict, map[string]any{"error": fmt.Sprintf("Идэвхтэй суралцах хугацаа хараахан хүрээгүй байна: %d/%d мин", done/60, l.ActiveMin), "active_done_sec": done, "active_min": l.ActiveMin})
			return
		}
	}
	if err := s.store.MarkLessonCompleted(r.Context(), c.UID, course.ID, l.ID); s.storeErr(w, r, err) {
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"completed": true})
}

// handleBuyLesson: нэг хичээлийг дангаар нь худалдаж авах захиалга.
func (s *Server) handleBuyLesson(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, err := s.store.CourseByID(r.Context(), r.PathValue("id"))
	if s.storeErr(w, r, err) {
		return
	}
	if !course.Published {
		writeErr(w, http.StatusNotFound, "мэдээлэл олдсонгүй — устгагдсан байж магадгүй")
		return
	}
	l, err := s.store.LessonByID(r.Context(), course.ID, r.PathValue("lid"))
	if s.storeErr(w, r, err) {
		return
	}
	if hiddenFrom(r.Context(), l, course, c.UID) {
		s.apiErr(w, r, errLessonHidden)
		return
	}
	has, err := s.lessonAccess(r.Context(), c.UID, course, l)
	if s.storeErr(w, r, err) {
		return
	}
	if has {
		writeJSON(w, http.StatusOK, map[string]any{"unlocked": true})
		return
	}
	if course.Locked { // нууц үгтэй сургалтын хичээлийг дангаар зарахгүй
		writeJSON(w, http.StatusForbidden, map[string]any{"error": "Энэ сургалт нууц үгтэй — багшаасаа авсан нууц үгээ оруулна уу", "need_code": true})
		return
	}
	if l.Price <= 0 {
		writeErr(w, http.StatusBadRequest, "энэ хичээл зөвхөн сургалтын багцаар нээгдэнэ")
		return
	}
	if !s.sellerOpen(w, r, course.TeacherID) {
		return
	}
	o, err := s.store.CreateOrGetPendingLessonOrder(r.Context(), c.UID, course, l)
	if s.storeErr(w, r, err) {
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"unlocked": false, "order": o,
		"payment": s.paymentInfo(r, o),
	})
}

func (s *Server) handleMyCourses(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacher(w, r)
	if !ok {
		return
	}
	ctx := r.Context()
	cs, err := s.store.CoursesByTeacher(ctx, c.UID, false)
	if s.storeErr(w, r, err) {
		return
	}
	// ?shared=1 — студийн «Сургалтууд»: байгууллагаас энэ багшийг холбосон сургалтуудыг ч (shared, org) нэмнэ.
	// Бусад дуудлага (шууд хичээл, суралцагчид…) зөвхөн өөрийн сургалтыг авна.
	var shared []store.Course
	if r.URL.Query().Get("shared") == "1" {
		if shared, err = s.store.CoursesTaughtBy(ctx, c.UID); s.storeErr(w, r, err) {
			return
		}
	}
	var ids []string
	for _, list := range [][]store.Course{cs, shared} {
		for _, co := range list {
			ids = append(ids, co.Teachers...)
			ids = append(ids, co.TeacherID)
		}
	}
	refs := map[string]TeacherRef{}
	if len(shared) > 0 || slices.ContainsFunc(cs, func(co store.Course) bool { return len(co.Teachers) > 0 }) {
		refs = s.peopleRefs(ctx, ids)
	}
	out := make([]myCourse, 0, len(cs)+len(shared))
	for _, co := range cs {
		out = append(out, myCourse{Course: co, TeacherList: pickRefs(refs, co.Teachers)})
	}
	for _, co := range shared {
		mc := myCourse{Course: co, Shared: true, TeacherList: pickRefs(refs, co.Teachers)}
		if o, ok := refs[co.TeacherID]; ok {
			mc.Org = &o
		}
		out = append(out, mc)
	}
	writeJSON(w, http.StatusOK, out)
}

// myCourse — студийн сургалтын жагсаалтын мөр: холбосон багш нар; байгууллагаас хуваалцсан бол Shared ба байгууллага.
type myCourse struct {
	store.Course
	TeacherList []TeacherRef `json:"teacher_list"`
	Shared      bool         `json:"shared,omitempty"`
	Org         *TeacherRef  `json:"org,omitempty"`
}

func (s *Server) handleMyCourse(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacherAny(w, r)
	if !ok {
		return
	}
	course, ok := s.teachCourse(w, r, c.UID)
	if !ok {
		return
	}
	lessons, err := s.store.LessonsByCourse(r.Context(), course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	for i := range lessons {
		lessons[i].VideoURL = s.media(lessons[i].VideoURL)
		for j := range lessons[i].Blocks { // багш өөрийн хувийн файлыг засварлагч дээр урьдчилан харна
			if u := lessons[i].Blocks[j].URL; u != "" {
				if parts := s.files.Parts(u); lessons[i].Blocks[j].Type == "video" && len(parts) > 1 {
					lessons[i].Blocks[j].Parts = make([]string, len(parts))
					for k, p := range parts {
						lessons[i].Blocks[j].Parts[k] = s.media(p)
					}
				}
				lessons[i].Blocks[j].URL = s.media(u)
			}
			if q := lessons[i].Blocks[j].Quiz; q != nil && q.Image != "" {
				qc := *q
				qc.Image = s.media(q.Image)
				lessons[i].Blocks[j].Quiz = &qc
			}
			lessons[i].Blocks[j].HTML = s.richMedia(lessons[i].Blocks[j].HTML)
		}
	}
	ids := make([]string, len(lessons))
	for i := range lessons {
		ids[i] = lessons[i].ID
	}
	counts, _ := s.store.CommentCounts(r.Context(), ids) // хэлэлцүүлгийн сэтгэгдлийн тоо (жагсаалтад)
	out := map[string]any{"course": teacherCourse{course, course.AccessCode}, "lessons": lessons, "comments": counts}
	// Байгууллагын сургалт: эзэмшигчид хөтөлбөрүүд, холбосон багш нар; холбосон багшид — байгууллага (shared).
	refs := s.peopleRefs(r.Context(), append(slices.Clone(course.Teachers), course.TeacherID))
	out["teacher_list"] = pickRefs(refs, course.Teachers)
	if course.TeacherID != c.UID {
		out["shared"] = true
		if o, ok := refs[course.TeacherID]; ok {
			out["org"] = o
		}
	} else if org, ok := s.orgOf(r.Context(), c.UID); ok {
		out["programs"] = viewOrg(org.Org).Programs
	}
	writeJSON(w, http.StatusOK, out)
}

func (s *Server) handleMyEnrollments(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	cs, err := s.store.EnrolledCourses(r.Context(), c.UID)
	if s.storeErr(w, r, err) {
		return
	}
	writeJSON(w, http.StatusOK, cs)
}

func (s *Server) handleMySales(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireTeacher(w, r)
	if !ok {
		return
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	sum, err := s.store.TeacherSales(r.Context(), c.UID, limit)
	if s.storeErr(w, r, err) {
		return
	}
	writeJSON(w, http.StatusOK, sum)
}

func (s *Server) handleCourseAccess(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, err := s.store.CourseByID(r.Context(), r.PathValue("id"))
	if s.storeErr(w, r, err) {
		return
	}
	owner := tutors(r.Context(), course, c.UID)
	if owner && r.URL.Query().Get("view") == "student" {
		s.studentPreviewAccess(w, r, course)
		return
	}
	enrolled := owner
	if !owner {
		if enrolled, err = s.store.IsEnrolled(r.Context(), c.UID, course.ID); s.storeErr(w, r, err) {
			return
		}
	}
	bought, err := s.store.PurchasedLessons(r.Context(), c.UID, course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	lessons, err := s.store.LessonsByCourse(r.Context(), course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	lessons = visibleLessons(lessons, owner) // хаалттай хичээл суралцагчид огт харагдахгүй
	progress, err := s.store.LessonProgress(r.Context(), c.UID, course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	full := fullAccess(r.Context(), course, c.UID, enrolled)
	facts := s.dripFacts(r.Context(), c.UID, course.ID, lessons)
	states := make(map[string]LessonState, len(lessons))
	done := 0
	for i := range lessons {
		states[lessons[i].ID] = dripState(course, lessons, &lessons[i], progress, full, time.Now(), facts)
		if p, ok := progress[lessons[i].ID]; ok && p.CompletedAt != nil {
			done++
		}
	}
	// Суралцахуйн эрэмбэ: энэ сургалт дахь хичээл бүрийн үнэлгээ ба нийлбэр.
	ranks, rank := s.courseRanks(r.Context(), c.UID, course.ID, lessons, progress)
	rankBy := make(map[string]LessonRank, len(ranks))
	for _, lr := range ranks {
		rankBy[lr.LessonID] = lr
	}
	var total RankInfo
	awarded := false
	if !owner && len(ranks) > 0 {
		total, awarded = s.autoAward(r.Context(), c.UID, course.ID, "/c/"+course.ID, rank.Points) // систем өөрөө олгоно
	}
	codeOK, _ := s.codeUnlocked(r.Context(), c.UID, course)
	w.Header().Set("Cache-Control", "private, no-store")
	// all: бүх хичээл төлбөрийн хувьд нээлттэй (багш, үнэтэй багц худалдаж авсан, эсвэл нууц үгээр нээсэн).
	// teaches: энэ сургалтыг заадаг (суралцах горимд owner=false ч) — клиент «Багшаар орох» холбоос харуулна.
	writeJSON(w, http.StatusOK, map[string]any{"enrolled": enrolled, "owner": owner, "teaches": teaches(course, c.UID),
		"all": owner || (course.Locked && codeOK) || (!course.Locked && enrolled && course.Price > 0), "lessons": bought, "need_code": course.Locked && !owner && !codeOK,
		"states": states, "progress": progress, "done": done, "total": len(lessons),
		"ranks": rankBy, "rank": rank, "rank_total": total, "rank_awarded": awarded,
		"blocks":       s.lessonBlocks(r.Context(), c.UID, store.ActivityFilter{CourseID: course.ID}, func(string) int { return blockMinutes(course) }),
		"max_warnings": maxWarnings(course)})
}

// handleGetLesson: хичээлийн агуулга — бүх хичээлийг (үнэгүйг ч) зөвхөн бүртгэлтэй, нэвтэрсэн хэрэглэгч үзнэ.
func (s *Server) handleGetLesson(w http.ResponseWriter, r *http.Request) {
	cid, lid := r.PathValue("id"), r.PathValue("lid")
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, err := s.store.CourseByID(r.Context(), cid)
	if s.storeErr(w, r, err) {
		return
	}
	if !tutors(r.Context(), course, c.UID) && !course.Published {
		writeErr(w, http.StatusNotFound, "мэдээлэл олдсонгүй — устгагдсан байж магадгүй")
		return
	}
	l, err := s.store.LessonByID(r.Context(), cid, lid)
	if s.storeErr(w, r, err) {
		return
	}
	if hiddenFrom(r.Context(), l, course, c.UID) {
		s.apiErr(w, r, errLessonHidden)
		return
	}
	has, err := s.lessonAccess(r.Context(), c.UID, course, l)
	if s.storeErr(w, r, err) {
		return
	}
	if !has {
		writeJSON(w, http.StatusPaymentRequired, map[string]any{"error": "энэ хичээл төлбөртэй — үзэхийн тулд худалдаж авна уу", "lesson_price": l.Price, "course_price": course.Price})
		return
	}
	// Дараалсан нээлт: өмнөх хичээлээ үзсэн, хүлээх хугацаа нь өнгөрсөн байх ёстой (үнэгүй хичээл үргэлж нээлттэй).
	if course.Drip && !l.AlwaysOpen && !l.IsFree && !tutors(r.Context(), course, c.UID) {
		lessons, err := s.store.LessonsByCourse(r.Context(), course.ID)
		if s.storeErr(w, r, err) {
			return
		}
		lessons = visibleLessons(lessons, false) // хаалттай хичээл дараалалд тооцогдохгүй
		progress, err := s.store.LessonProgress(r.Context(), c.UID, course.ID)
		if s.storeErr(w, r, err) {
			return
		}
		enrolled, _ := s.store.IsEnrolled(r.Context(), c.UID, course.ID)
		if st := dripState(course, lessons, l, progress, fullAccess(r.Context(), course, c.UID, enrolled), time.Now(), s.dripFacts(r.Context(), c.UID, course.ID, lessons)); !st.Open {
			msg := "Эхлээд «" + st.PrevTitle + "» хичээлийг үзнэ үү"
			if st.Reason == "quiz" {
				msg = fmt.Sprintf("Эхлээд «%s» хичээлийн асуултуудад бүгдэд нь зөв хариулна уу (%d/%d үлдсэн)", st.PrevTitle, st.QuizLeft, st.QuizTotal)
			}
			if st.Reason == "active" {
				msg = fmt.Sprintf("Эхлээд «%s» хичээлийн идэвхтэй суралцах хугацааг гүйцээнэ үү (%d мин дутуу)", st.PrevTitle, st.ActiveLeft)
			}
			if st.Reason == "exam" {
				msg = "Эхлээд «" + st.PrevTitle + "» шалгалтад тэнцэнэ үү"
			}
			if st.Reason == "complete" {
				msg = "Эхлээд «" + st.PrevTitle + "» хичээлийг дуусгана уу"
			}
			if st.Reason == "manual" {
				msg = "Энэ хичээлийг багш нээх хүртэл хүлээнэ үү"
			}
			if st.Reason == "timer" {
				msg = "Энэ хичээл " + st.UnlockAt.Local().Format("01/02 15:04") + "-д нээгдэнэ"
			}
			writeJSON(w, http.StatusLocked, map[string]any{"error": msg, "state": st})
			return
		}
	}
	if b := s.lessonBlocked(r.Context(), c.UID, course, l.ID); b != nil {
		b.Title = l.Title
		s.apiErr(w, r, blockedErr(b))
		return
	}
	if !tutors(r.Context(), course, c.UID) {
		_ = s.store.MarkLessonViewed(r.Context(), c.UID, course.ID, l.ID)
		// Хичээл үзсэнийг багшид мэдэгдэнэ (нэгтгэж, хэн үзсэнийг нэрээр нь): үнэгүй ч, төлбөртэй ч.
		viewer, kind := "", viewPaidLesson
		if p, ok := s.principal(r); ok && !p.IsGuest() {
			viewer = p.UID
		}
		if l.IsFree {
			kind = NotifLessonView
		}
		if !teaches(course, c.UID) { // суралцах горимд өөрийн сургалтаа үзэж буй багшид өөрт нь мэдэгдэл явуулахгүй
			s.trackView(r, viewer, course.TeacherID, kind, l.ID, l.Title, "/c/"+cid)
		}
	}
	// ?include=highlights,discussion — хичээл нээхэд тодруулга, хэлэлцүүлгийг нэг хүсэлтээр (тус бүр эрх шалгадаг
	// тусдаа 2 хүсэлтийн оронд).
	var hl, disc any
	if inc := r.URL.Query().Get("include"); inc != "" && l.Exam == nil {
		if strings.Contains(inc, "highlights") {
			if hs, err := s.store.Highlights(r.Context(), c.UID, l.ID); err == nil {
				hl = map[string]any{"highlights": hs}
			}
		}
		if strings.Contains(inc, "discussion") && l.Discussion {
			if d, err := s.discussionData(r.Context(), c.UID, course, l); err == nil {
				disc = d
			}
		}
	}
	l.VideoURL = s.viewerMedia(l.VideoURL, c.UID)
	l.Blocks = s.viewerBlocks(examIntro(l))
	if hl != nil || disc != nil {
		writeJSON(w, http.StatusOK, lessonBundle{Lesson: l, Highlights: hl, Discussion: disc})
		return
	}
	writeJSON(w, http.StatusOK, l)
}

// lessonBundle — хичээл + (хүссэн бол) тодруулга, хэлэлцүүлэг.
type lessonBundle struct {
	*store.Lesson
	Highlights any `json:"_highlights,omitempty"`
	Discussion any `json:"_discussion,omitempty"`
}

// handleEnroll: үнэгүй бол шууд элсүүлнэ, төлбөртэй бол захиалга үүсгэнэ.
func (s *Server) handleEnroll(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, err := s.store.CourseByID(r.Context(), r.PathValue("id"))
	if s.storeErr(w, r, err) {
		return
	}
	if !course.Published {
		writeErr(w, http.StatusNotFound, "мэдээлэл олдсонгүй — устгагдсан байж магадгүй")
		return
	}
	if tutors(r.Context(), course, c.UID) {
		writeErr(w, http.StatusBadRequest, "өөрийн сургалтыг худалдан авах боломжгүй")
		return
	}
	if ok, _ := s.codeUnlocked(r.Context(), c.UID, course); course.Locked && !ok {
		writeJSON(w, http.StatusForbidden, map[string]any{"error": "Энэ сургалт нууц үгтэй — багшаасаа авсан нууц үгээ оруулна уу", "need_code": true})
		return
	}
	enrolled, err := s.store.IsEnrolled(r.Context(), c.UID, course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	if enrolled {
		writeJSON(w, http.StatusOK, map[string]any{"enrolled": true})
		return
	}
	if !s.sellerOpen(w, r, course.TeacherID) {
		return
	}
	if course.Price == 0 {
		if err := s.store.Enroll(r.Context(), c.UID, course); s.storeErr(w, r, err) {
			return
		}
		s.rosterChanged(course.TeacherID)
		if c.UID != course.TeacherID { // багш өөрийн сургалтад суралцагчаар элсэхэд өөрт нь мэдэгдэхгүй
			s.notify(r.Context(), &store.Notification{UserID: course.TeacherID, Type: NotifEnroll, Count: 1, ActorID: c.UID,
				Title: "🎓 Шинэ суралцагч элслээ", Body: c.Name + " — " + course.Title, Link: "/c/" + course.ID})
		}
		writeJSON(w, http.StatusCreated, map[string]any{"enrolled": true})
		return
	}
	order, err := s.store.CreateOrGetPendingOrder(r.Context(), c.UID, course)
	if s.storeErr(w, r, err) {
		return
	}
	// Энд төлбөрийн үйлчилгээ (QPay, SocialPay г.м)-нд invoice үүсгэж,
	// QR/deeplink-ийг хариунд оруулна. Төлөгдсөний дараа тэд webhook руу мэдэгдэнэ.
	writeJSON(w, http.StatusCreated, map[string]any{
		"enrolled": false,
		"order":    order,
		"payment":  s.paymentInfo(r, order),
	})
}

func (s *Server) handleGetOrder(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	o, err := s.store.OrderByID(r.Context(), r.PathValue("id"))
	if s.storeErr(w, r, err) {
		return
	}
	if o.UserID != c.UID {
		writeErr(w, http.StatusNotFound, "мэдээлэл олдсонгүй — устгагдсан байж магадгүй")
		return
	}
	o = s.syncPayment(r.Context(), o, false) // QPay-ээс төлөгдсөн эсэхийг шалгана (callback ирээгүй ч)
	writeJSON(w, http.StatusOK, o)
}

// handleDevPay нь зөвхөн DEV_PAYMENTS=1 үед: төлбөрийн системгүйгээр урсгалыг турших.
func (s *Server) handleDevPay(w http.ResponseWriter, r *http.Request) {
	if !s.cfg.DevPayments {
		writeErr(w, http.StatusNotFound, "мэдээлэл олдсонгүй — устгагдсан байж магадгүй")
		return
	}
	id := r.PathValue("id")
	byQR := constantEq(r.URL.Query().Get("t"), s.payMAC(id)) // демо QR-ыг утсаар уншуулсан: нэвтрэлтгүй
	uid := ""
	if !byQR {
		c, ok := s.requireUser(w, r)
		if !ok {
			return
		}
		uid = c.UID
	}
	o, err := s.store.OrderByID(r.Context(), id)
	if s.storeErr(w, r, err) {
		return
	}
	if !byQR && o.UserID != uid {
		writeErr(w, http.StatusNotFound, "мэдээлэл олдсонгүй — устгагдсан байж магадгүй")
		return
	}
	wasPaid := o.Status == store.OrderPaid
	o, err = s.store.MarkOrderPaid(r.Context(), o.ID, o.Amount, s.orderFee(o))
	if s.storeErr(w, r, err) {
		return
	}
	if !wasPaid {
		s.notifyPaid(r.Context(), o)
	}
	writeJSON(w, http.StatusOK, o)
}

// handlePaymentWebhook: төлбөрийн үйлчилгээ X-Webhook-Secret толгойтой дуудна.
// Идемпотент — ижил мэдэгдэл олон ирсэн ч нэг л удаа элсүүлнэ.
func (s *Server) handlePaymentWebhook(w http.ResponseWriter, r *http.Request) {
	if s.cfg.WebhookSecret == "" || !constantEq(r.Header.Get("X-Webhook-Secret"), s.cfg.WebhookSecret) {
		writeErr(w, http.StatusUnauthorized, "unauthorized")
		return
	}
	var in struct {
		OrderID string `json:"order_id"`
		Amount  int64  `json:"amount"`
	}
	if !decode(w, r, &in) {
		return
	}
	before, err := s.store.OrderByID(r.Context(), in.OrderID)
	if s.storeErr(w, r, err) {
		return
	}
	if in.Amount < before.Amount { // дутуу төлбөр
		writeErr(w, http.StatusConflict, "дүн таарахгүй")
		return
	}
	o, err := s.store.MarkOrderPaid(r.Context(), in.OrderID, before.Amount, in.Amount-before.Amount) // илүү нь үйлчилгээний хураамж
	if s.storeErr(w, r, err) {
		return
	}
	if before.Status != store.OrderPaid {
		s.notifyPaid(r.Context(), o)
	}
	writeJSON(w, http.StatusOK, o)
}

// ruleState — багшийн гараар сонгосон нөхцөлөөр (нөхцөл биелсэн мөчөөс хүлээх хугацаа тоологдоно).
func ruleState(l, prev *store.Lesson, p *store.LessonProgress, now time.Time, x dripExtra) LessonState {
	base := p.ViewedAt
	switch l.UnlockRule {
	case "complete":
		if p.CompletedAt == nil {
			return LessonState{Reason: "complete", PrevTitle: prev.Title}
		}
		base = *p.CompletedAt
	case "active": // хугацааг бүрэн судалсан бол шууд
		if need := prev.ActiveMin * 60; need > 0 && p.CompletedAt == nil && x.active[prev.ID] < need {
			return LessonState{Reason: "active", PrevTitle: prev.Title, ActiveLeft: (need - x.active[prev.ID] + 59) / 60, ActiveMin: prev.ActiveMin}
		}
		return LessonState{Open: true}
	case "quiz": // асуултуудад бүрэн зөв хариулсан бол шууд
		correct, total, done, _ := quizMastery(prev, p)
		if total > 0 && !done {
			return LessonState{Reason: "quiz", PrevTitle: prev.Title, QuizLeft: total - correct, QuizTotal: total}
		}
		return LessonState{Open: true}
	case "quiz_active": // асуулт бүрэн зөв БА хугацаа бүрэн
		if need := prev.ActiveMin * 60; need > 0 && p.CompletedAt == nil && x.active[prev.ID] < need {
			return LessonState{Reason: "active", PrevTitle: prev.Title, ActiveLeft: (need - x.active[prev.ID] + 59) / 60, ActiveMin: prev.ActiveMin}
		}
		if correct, total, done, _ := quizMastery(prev, p); total > 0 && !done {
			return LessonState{Reason: "quiz", PrevTitle: prev.Title, QuizLeft: total - correct, QuizTotal: total}
		}
		return LessonState{Open: true}
	case "exam": // шалгалтад тэнцсэн бол шууд
		if prev.Exam != nil && !x.passed[prev.ID] {
			return LessonState{Reason: "exam", PrevTitle: prev.Title}
		}
		return LessonState{Open: true}
	}
	at := base.Add(time.Duration(l.UnlockAfterH) * time.Hour)
	if now.Before(at) {
		return LessonState{Reason: "timer", PrevTitle: prev.Title, UnlockAt: &at}
	}
	return LessonState{Open: true}
}

// studentPreviewAccess — «👁 Суралцагчаар үзэх» (GET /api/courses/{id}/access?view=student, зөвхөн тухайн сургалтын багш):
// сургалтыг шинэ суралцагчийн (элсээгүй, төлөөгүй, нууц үг оруулаагүй, явцгүй) нүдээр харуулна — хаалттай хичээл
// харагдахгүй, дарааллын түгжээ, төлбөр, нууц үг суралцагчийнхтай ижил. Юу ч бичихгүй (явц, эрэмбэ, мэдэгдэл).
func (s *Server) studentPreviewAccess(w http.ResponseWriter, r *http.Request, course *store.Course) {
	lessons, err := s.store.LessonsByCourse(r.Context(), course.ID)
	if s.storeErr(w, r, err) {
		return
	}
	lessons = visibleLessons(lessons, false)
	progress := map[string]store.LessonProgress{}
	states := make(map[string]LessonState, len(lessons))
	now := time.Now()
	for i := range lessons {
		states[lessons[i].ID] = dripState(course, lessons, &lessons[i], progress, false, now, dripExtra{})
	}
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, map[string]any{"enrolled": false, "owner": true, "preview": true,
		"all": false, "lessons": []string{}, "need_code": course.Locked,
		"states": states, "progress": progress, "done": 0, "total": len(lessons),
		"ranks": map[string]LessonRank{}, "rank": RankInfo{}, "rank_total": RankInfo{}, "rank_awarded": false,
		"blocks": map[string]LessonBlock{}, "max_warnings": maxWarnings(course)})
}
