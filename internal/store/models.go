// Package store нь өгөгдлийн давхарга: загварууд болон Store интерфэйс.
// ID бүр 24 тэмдэгттэй hex мөр (цаг хугацаагаар эрэмбэлэгддэг, store.NewID).
package store

import (
	"context"
	"errors"
	"time"
)

var (
	ErrNotFound = errors.New("олдсонгүй")
	ErrConflict = errors.New("давхардсан эсвэл зөрчилтэй")
)

type Role string

const (
	RoleTeacher Role = "teacher"
	RoleStudent Role = "student"
)

type User struct {
	ID           string `json:"id"`
	Username     string `json:"username"`
	Email        string `json:"email,omitempty"`
	PasswordHash string `json:"-"`
	Role         Role   `json:"role"`
	DisplayName  string `json:"display_name"`
	Headline     string `json:"headline"`
	Bio          string `json:"bio"`
	AvatarURL    string `json:"avatar_url"`
	CoverURL     string `json:"cover_url"` // профайлын дээд талын өргөн зураг
	// CoverY — нүүр зургийн босоо байрлал (0 = дээд тал, 50 = гол, 100 = доод тал; CSS object-position). Эзэмшигч
	// зургийг чирж тохируулна; шинэ зураг тавихад 50 болно.
	CoverY int `json:"cover_y"`
	// Утас: нээлттэй профайлд зөвхөн эхний 4 орон харагдана; бүтэн дугаарыг зочин дарж нээхэд л
	// (багшид мэдэгдэж, бүртгэгдэнэ) өгнө — тиймээс JSON-д автоматаар гарахгүй.
	Phone string `json:"-"`
	// PhoneVerified — verify.mn-ээр (хэрэглэгч өөрийн утаснаас SMS илгээж) баталгаажуулсан дугаар: нууц үг сэргээхэд.
	PhoneVerified string `json:"-"`
	// PhonePending — хэрэглэгч оруулсан, SMS-ээр хараахан баталгаажуулаагүй дугаар (түр хадгална; утсаар сэргээхэд SMS-ээр баталгаажна).
	PhonePending string `json:"-"`
	// RankHidden — нүүр хуудасны «Идэвхтэй суралцагчид» жагсаалтад өөрийгөө харуулахгүй.
	RankHidden bool `json:"-"`
	// Үйлчилгээний нөхцөл, нууцлалын бодлогыг зөвшөөрсөн хувилбар ба цаг (Хувь хүний мэдээлэл хамгаалах тухай хууль).
	// Google/Facebook-ээр эсвэл өмнө бүртгүүлсэн хэрэглэгч нэвтрэхдээ зөвшөөрнө.
	ConsentVersion string     `json:"-"`
	ConsentAt      *time.Time `json:"-"`
	// TokensAfter — энэ цагаас өмнө олгосон нэвтрэлтийн токен хүчингүй (нууц үгээ сэргээсэн).
	TokensAfter *time.Time `json:"-"`
	// Нээлттэй профайлын нэмэлт мэдээлэл (багш).
	Subjects  []string          `json:"subjects"` // заадаг чиглэлүүд
	Location  string            `json:"location"` // хот / байршил
	Links     map[string]string `json:"links"`    // LinkKeys-ийн аль нэг -> https холбоос
	CreatedAt time.Time         `json:"created_at"`
	// Худалдан авсан нэмэлт багтаамж (байт) ба дуусах хугацаа.
	StorageExtraBytes int64      `json:"storage_extra_bytes"`
	StorageExpiresAt  *time.Time `json:"storage_expires_at,omitempty"`
	// Plan — багшийн системийн эрх: үнэгүй хугацаа, худалдаж авсан багцууд (plans.go).
	Plan PlanState `json:"-"`
	// Google Meet: шифрлэгдсэн refresh token (JSON-д гарахгүй).
	GoogleToken   string `json:"-"`
	MeetConnected bool   `json:"meet_connected"`
	ProfileViews  int64  `json:"profile_views"`
	// Org — байгууллагын бүртгэл (хянагч үүсгэнэ; nil бол энгийн хэрэглэгч). Байгууллага нь багшийн бүх боломжтой
	// (сургалт, данс, файлын сан): үнэгүй хугацааны дараа байгууллагын багц (OrgPlans) авна; гүйлгээний шимтгэл (Org.Pct),
	// нэмэлт файлын санг (Org.StorageMB — багцынхаас их бол) хянагч гэрээгээр тогтооно.
	Org *Org `json:"-"`
}

// Org — байгууллагын гэрээний нөхцөл ба мэргэжлийн хөтөлбөрүүд (users.org баганад JSON-оор).
type Org struct {
	Pct       float64   `json:"commission_pct"` // гүйлгээний шимтгэл (%), анхдагч OrgFeePct
	StorageMB int64     `json:"storage_mb"`     // гэрээний файлын сан (багцынхаас их бол түүнийг орлоно)
	Programs  []Program `json:"programs"`
	// Managers — байгууллагыг удирдах хэрэглэгчид (хянагч холбоно): өөрийн бүртгэлээр нэвтэрч байгууллагын профайл руу
	// шилжиж удирдана (Facebook Page шиг).
	Managers []string `json:"managers,omitempty"`
}

// Program — байгууллагын мэргэжлийн хөтөлбөр: сургалтуудыг бүлэглэнэ (Course.ProgramID).
type Program struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
}

// ProgramByID — байгууллагын хөтөлбөр (олдохгүй бол nil).
func (o *Org) ProgramByID(id string) *Program {
	if o == nil || id == "" {
		return nil
	}
	for i := range o.Programs {
		if o.Programs[i].ID == id {
			return &o.Programs[i]
		}
	}
	return nil
}

// LinkKeys — профайл дээр зөвшөөрөгдсөн гадаад холбоосын төрлүүд (харуулах дарааллаар).
var LinkKeys = []string{"website", "facebook", "instagram", "youtube"}

// ProfileUpdate нь хэрэглэгч өөрөө засаж болох профайлын талбарууд.
type ProfileUpdate struct {
	DisplayName string
	Headline    string
	Bio         string
	AvatarURL   string
	CoverURL    string
	Subjects    []string
	Location    string
	Links       map[string]string
	Phone       string
}

// Notification — хэрэглэгчид (ихэвчлэн багшид) очих мэдэгдэл.
type Notification struct {
	ID        string    `json:"id"`
	UserID    string    `json:"user_id"`
	Type      string    `json:"type"` // profile_view, course_view, lesson_view, enroll, purchase, message, storage
	Title     string    `json:"title"`
	Body      string    `json:"body"`
	Link      string    `json:"link"`
	Count     int64     `json:"count"`
	Read      bool      `json:"read"`
	CreatedAt time.Time `json:"created_at"`

	// ActorID — мэдэгдлийг үүсгэсэн хүн (бичсэн, элссэн, худалдаж авсан…); жагсаалтад аватар нь харагдана. Системийнх бол хоосон.
	ActorID string `json:"actor_id,omitempty"`
}

// Meeting нь Google Meet-ээр явагдах шууд хичээл/уулзалт.
// Share — багш хооронд хуваалцалт: FromID багш ToID багшид сургалтаа (LessonID хоосон) эсвэл нэг хичээлээ (шалгалт,
// даалгавар ч хичээл) ShareView (харах, өөрийн сургалтад хадгалах) эсвэл ShareEdit (хамт хөгжүүлэх — Course.Teachers-т
// орно, зөвхөн сургалтаар) эрхээр өгнө.
type Share struct {
	ID        string    `json:"id"`
	FromID    string    `json:"from_id"`
	ToID      string    `json:"to_id"`
	CourseID  string    `json:"course_id"`
	LessonID  string    `json:"lesson_id,omitempty"`
	Mode      string    `json:"mode"`
	CreatedAt time.Time `json:"created_at"`
}

const (
	ShareView = "view"
	ShareEdit = "edit"
)

type Meeting struct {
	ID          string    `json:"id"`
	TeacherID   string    `json:"teacher_id"`
	CourseID    string    `json:"course_id,omitempty"`
	Title       string    `json:"title"`
	StartsAt    time.Time `json:"starts_at"`
	DurationMin int       `json:"duration_min"`
	MeetURL     string    `json:"meet_url,omitempty"`
	// Price — шууд хичээлийн үнэ (₮). 0 = үнэгүй (сургалтын дүрмээр: үнэгүй сургалт эсвэл элссэн хүн);
	// >0 бол багц биш, тусдаа худалдаж авсан хүн л Meet холбоос харна.
	Price int64 `json:"price"`
	// MembersFree — төлбөртэй ч сургалтад элссэн (багц авсан) суралцагчдад үнэгүй.
	MembersFree bool      `json:"members_free,omitempty"`
	EventID     string    `json:"-"`
	CreatedAt   time.Time `json:"created_at"`
	Buyers      int       `json:"buyers,omitempty"` // зөвхөн багшид: худалдаж авсан хүний тоо (хадгалагдахгүй)
}

// StorageQuota нь суурь хэмжээ (үнэгүй эсвэл системийн эрхийн багцад багтсан — аль их нь) + хүчинтэй худалдан авсан багтаамж.
func (u *User) StorageQuota(freeBytes int64, now time.Time) int64 {
	base := u.StorageBase(freeBytes, now)
	if u.StorageExpiresAt != nil && now.Before(*u.StorageExpiresAt) {
		return base + u.StorageExtraBytes
	}
	return base
}

// StorageBase — үнэгүй хэмжээ эсвэл идэвхтэй багцад багтсан файлын сан (аль их нь).
func (u *User) StorageBase(freeBytes int64, now time.Time) int64 {
	return max(freeBytes, u.PlanStorageBytes(now))
}

// Course бол багшийн явуулдаг сургалт. Price нь төгрөгөөр, 0 бол үнэгүй.
type Course struct {
	ID          string `json:"id"`
	TeacherID   string `json:"teacher_id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Price       int64  `json:"price"`
	Published   bool   `json:"published"`
	// Дараалсан нээлт (drip): хичээлүүд өмнөхөө үзсэний дараа л нээгдэнэ.
	Drip bool `json:"drip"`
	// UnlockAllPaid: багцын төлбөр төлсөн суралцагчид дарааллаас үл хамааран бүгд нээлттэй.
	UnlockAllPaid bool `json:"unlock_all_paid"`
	// Cover — толгойн зургийн загвар (t01–t20: /static/covers/<id>.svg — шинжлэх ухаан, абстракт); "" = өнгөт градиент.
	Cover string `json:"cover"`
	// Camera — камертай анхаарлын хяналт: off | optional | required.
	Camera string `json:"camera"`
	// Certificate — сургалтыг дүүргэсэн суралцагчид сертификат олгоно (хайлтад шошго болно).
	Certificate bool `json:"certificate"`
	// AccessCode — нууц үгтэй сургалт: багшийн өгсөн үгийг оруулсан суралцагч элсэж бүх хичээлийг үзнэ.
	// Нийтэд хэзээ ч гарахгүй (json:"-"); Locked нь зөвхөн нууц үгтэй эсэхийг харуулна.
	AccessCode string `json:"-"`
	Locked     bool   `json:"locked"`
	// MaxWarnings — хичээл үзэж байхад таб/цонх солих сануулгын тоо (0 = анхдагч 3). Хэтэрвэл хичээл зогсоно.
	MaxWarnings int `json:"max_warnings"`
	// BlockHours — (хуучин) хориг хэдэн цаг; BlockMinutes байвал түүнийг ашиглана.
	BlockHours int `json:"block_hours"`
	// BlockMinutes — сануулга хэтэрсний дараа хориг хэдэн минутын дараа автоматаар нээгдэх (0 = багш нээтэл).
	BlockMinutes int `json:"block_minutes"`
	// ProgramID — байгууллагын сургалтын мэргэжлийн хөтөлбөр (Org.Programs). Хоосон = хөтөлбөргүй.
	ProgramID string `json:"program_id,omitempty"`
	// Teachers — байгууллагын сургалтад холбосон багш нар: хичээл оруулж, зохион байгуулна. Сургалт тэдний
	// профайл дээр гарахгүй — зөвхөн байгууллагын хуудаснаас «хэн заадаг»-аар нь профайл руу холбогдоно.
	Teachers        []string  `json:"teachers,omitempty"`
	LessonCount     int       `json:"lesson_count"`
	FreeLessonCount int       `json:"free_lesson_count"`
	Views           int64     `json:"views"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

// Lesson нь сургалтын нэг хичээл. IsFree=true бол хэн ч үзэж болно (preview).
type Lesson struct {
	ID       string `json:"id"`
	CourseID string `json:"course_id"`
	Title    string `json:"title"`
	Content  string `json:"content"`
	VideoURL string `json:"video_url"`
	IsFree   bool   `json:"is_free"`
	// Price — төлбөртэй хичээлийг дангаар нь худалдах үнэ (₮).
	// 0 бол зөвхөн сургалтын багцаар нээгдэнэ.
	Price int64 `json:"price"`
	// Дараалсан нээлтийн тохиргоо: өмнөх хичээлийг үзснээс хойш хэдэн цагийн дараа нээгдэх (0 = шууд).
	UnlockAfterH int `json:"unlock_after_h"`
	// AlwaysOpen: дарааллаас үл хамааран нээлттэй (төлбөрийн шалгалт хэвээр).
	AlwaysOpen bool `json:"always_open"`
	// Format — сургалтын хэлбэр (LessonFormats), Mode — заах аргын төрөл (LessonModes). Хоосон бол заагаагүй.
	Format string `json:"format"`
	Mode   string `json:"mode"`
	// Section — хичээлийн бүлэг (модуль): хөтөлбөр дээр ижил нэртэй хичээлүүд нэг бүлэгт харагдана. Хоосон = бүлэггүй.
	Section string `json:"section"`
	// Blocks — хичээлийн дэлгэрэнгүй агуулга: текст, гарчиг, зураг, дуу, видео, файл, асуулт дарааллаараа.
	Blocks []Block `json:"blocks"`
	// ActiveMin — суралцагч идэвхтэй үзэх ёстой хамгийн бага хугацаа (минут). 0 = шаардлагагүй.
	ActiveMin int `json:"active_min"`
	// Exam — хоосон биш бол энэ хичээл шалгалт (хугацаатай, хамгаалалт хатуу).
	Exam *Exam `json:"exam,omitempty"`
	// Assignment — хоосон биш бол энэ хичээл даалгавар (хугацаатай, хариу илгээж дүгнүүлнэ).
	Assignment *Assignment `json:"assignment,omitempty"`
	// Discussion — хэлэлцүүлэгтэй: доор нь лайк, сэтгэгдэл, асуулт, хариу бичиж хоорондоо ярилцана.
	Discussion bool `json:"discussion"`
	// UnlockRule — энэ хичээл ямар нөхцөлөөр нээгдэх (дараалалтай сургалтад, багш гараар сонгоно):
	// "" автомат, "view" өмнөхийг үзмэгц, "complete" өмнөхийг дуусгамагц, "active" өмнөхийн идэвхтэй минут
	// гүйцмэгц, "quiz" өмнөхийн асуултууд бүгд зөв, "exam" өмнөх шалгалтад тэнцмэгц, "manual" багш гараар нээнэ.
	UnlockRule string `json:"unlock_rule,omitempty"`
	// Hidden — багш бэлтгэж дуусаагүй тул хаасан: суралцагчдад огт харагдахгүй (жагсаалт, хайлт, тоо,
	// дараалал, эрэмбэ, шууд холбоос). Багш өөрөө харж, засна.
	Hidden    bool      `json:"hidden,omitempty"`
	Position  int       `json:"position"`
	CreatedAt time.Time `json:"created_at"`
}

// Block — хичээлийн агуулгын нэг хэсэг. Text нь text төрөлд хэлбэржүүлсэн текст (аюулгүй
// энгийн тэмдэглэгээ: **тод**, *налуу*, __доогуур__, ==тодруулга==, [холбоос](https://…), "- " жагсаалт, "> " ишлэл),
// heading-д гарчиг, медиа төрөлд тайлбар.
type Block struct {
	ID   string `json:"id"`
	Type string `json:"type"`
	Text string `json:"text,omitempty"`
	// HTML — текстийн хэсгийн Word шиг агуулга (сервер цэвэрлэсэн: өнгө, хэмжээ, хүснэгт, текст доторх зураг).
	// Энэ үед Text нь цэвэр текст (хайлт, тойм, AI-д).
	HTML string `json:"html,omitempty"`
	URL  string `json:"url,omitempty"`
	Name string `json:"name,omitempty"`
	Size int64  `json:"size,omitempty"`
	Quiz *Quiz  `json:"quiz,omitempty"`
	// Height — embed (HTML) хэсгийн өндөр, px.
	Height int `json:"height,omitempty"`
	// Parts — 6 минутаар хуваагдсан видеоны хэсгүүдийн URL (хариу буцаахад бөглөгдөнө, хадгалагдахгүй).
	Parts []string `json:"parts,omitempty"`
	// Download — файлын хэсэгт: суралцагч татаж авахыг багш зөвшөөрсөн эсэх (анхдагч: зөвхөн үзнэ).
	Download bool `json:"download,omitempty"`
	// Max — үүлэн үг (cloud) хэсэгт: нэг суралцагч хэдэн үг илгээх (1-3).
	Max int `json:"max,omitempty"`
	// Cues — видеон доторх асуултууд: видео At секундэд зогсож асуулт асууна, хариулсны дараа үргэлжилнэ.
	Cues []Cue `json:"cues,omitempty"`
	// ShowIf — салаалсан хичээл: энэ хэсэг заасан асуултад зөв/буруу хариулсан суралцагчид л харагдана.
	ShowIf *ShowIf `json:"show_if,omitempty"`
}

// Cue — видеон доторх нэг асуулт. ID нь хичээлийн хэсгүүдийн ID-тай нэг орон зайд (давхардахгүй) — хариултыг
// энгийн асуултын адил /quiz/{id}-ээр шалгана.
type Cue struct {
	ID   string `json:"id"`
	At   int    `json:"at"` // секунд
	Quiz *Quiz  `json:"quiz"`
}

// ShowIf — хэсгийг харуулах нөхцөл: Block (өмнөх асуултын ID)-д When = "right" | "wrong" хариулсан бол.
type ShowIf struct {
	Block string `json:"block"`
	When  string `json:"when"`
}

// Quiz — нэг асуулт. Зөв хариулт (Correct, Answers, Spot, Right-ийн дараалал) ба Explain нь
// суралцагчид хариулахаас өмнө илгээгдэхгүй.
type Quiz struct {
	// Kind: single (нэг сонголт), multi (олон сонголт), text (бичгээр), match (харгалзуулах), image (зурган дээр заах),
	// order (дараалалд оруулах: Options нь зөв дарааллаараа), fill (нөхөх: Question доторх [[зөв|өөр хувилбар]] нь хоосон зай),
	// group (ангилах: Left — ангиллууд, Options — зүйлс, Correct[i] — i-р зүйлийн ангилал).
	Kind     string   `json:"kind,omitempty"`
	Question string   `json:"question"`
	Image    string   `json:"image,omitempty"` // асуултын зураг; image төрөлд заавал
	Options  []string `json:"options,omitempty"`
	Correct  []int    `json:"correct,omitempty"`
	Multi    bool     `json:"multi,omitempty"`
	Answers  []string `json:"answers,omitempty"` // text: зөвд тооцох хариултууд
	Left     []string `json:"left,omitempty"`    // match: зүүн багана
	Right    []string `json:"right,omitempty"`   // match: Right[i] нь Left[i]-ийн хос
	Spot     *Spot    `json:"spot,omitempty"`    // image: зөв хэсэг (хувиар)
	Points   int      `json:"points,omitempty"`  // шалгалтын оноо (0 = 1)
	// Level — хүндийн түвшин (QuizLevels): "easy" хөнгөн, "medium" дунд, "hard" хүнд. Хоосон = заагаагүй.
	Level   string `json:"level,omitempty"`
	Explain string `json:"explain,omitempty"`
	// Hints — сэжүүрүүд: буруу хариулах бүрт дараагийнх нь гарч, дахин оролдоно; дууссаны дараа л зөв хариу харагдана.
	// Суралцагчид урьдчилж илгээгдэхгүй (HintN — хэдэн сэжүүртэйг л мэдэгдэнэ). Шалгалтад хэрэглэгдэхгүй.
	Hints []string `json:"hints,omitempty"`
	HintN int      `json:"hint_n,omitempty"`
	// Blanks — fill төрлийг суралцагчид илгээхэд: хоосон зайн тоо (Question-д [[ ]] болж очно).
	Blanks int `json:"blanks,omitempty"`
}

// Spot — зураг дээрх зөв хэсэг: төв (X, Y) ба радиус R, зургийн өргөн/өндрийн хувиар.
type Spot struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
	R float64 `json:"r"`
}

// QuizLevels — асуултын хүндийн түвшний түлхүүр → монгол нэр.
var QuizLevels = map[string]string{"easy": "хөнгөн", "medium": "дунд", "hard": "хүнд"}

// QuizKind нь хуучин (Kind хоосон) асуултыг Multi-аар нь ангилна.
func (q *Quiz) QuizKind() string {
	if q.Kind != "" {
		return q.Kind
	}
	if q.Multi {
		return "multi"
	}
	return "single"
}

// Exam — хичээлийг шалгалт болгоно: асуулт блокууд нь шалгалтын даалгавар.
type Exam struct {
	TimeMin     int  `json:"time_min"`     // хугацаа (минут), 0 = хязгааргүй
	Attempts    int  `json:"attempts"`     // оролдлогын тоо, 0 = хязгааргүй
	PassPct     int  `json:"pass_pct"`     // тэнцэх хувь
	Shuffle     bool `json:"shuffle"`      // асуултын дарааллыг холих
	ShowAnswers bool `json:"show_answers"` // дууссаны дараа зөв хариултыг харуулах
	Due         Due  `json:"due"`          // дуусах хугацаа ба хоцорсон тохиолдлын бодлого
	// ShuffleOptions — хариултын хувилбаруудыг (сонголт, харгалзуулах, дараалал, ангилах) оролдлого бүрт өөр
	// дарааллаар холино: хажуугийн суралцагчийнхаас хуулах, «3-р хариулт» гэж цээжлэхээс сэргийлнэ.
	ShuffleOptions bool `json:"shuffle_options"`
	// Pick — оролдлого бүрт асуултын сангаас санамсаргүй сонгох асуултын тоо (түвшний харьцааг хадгална). 0 = бүгд.
	Pick int `json:"pick,omitempty"`
	// Levels — шалгалтад оруулах түвшнүүд (QuizLevels-ийн түлхүүр). Хоосон = бүх асуулт.
	Levels []string `json:"levels,omitempty"`
}

// Due — шалгалт, даалгаврын дуусах хугацаа. At хоосон бол хугацаагүй. Хугацаа өнгөрсний дараа:
// Late = "free" (төлбөргүй үргэлжлүүлнэ), "paid" (LateFee төлж нээнэ), "closed" (хаалттай).
type Due struct {
	StartAt *time.Time `json:"start_at,omitempty"` // эхлэх цаг: үүнээс өмнө хаалттай (хоосон = шууд)
	At      *time.Time `json:"at,omitempty"`       // дуусах цаг
	Late    string     `json:"late,omitempty"`
	LateFee int64      `json:"late_fee,omitempty"`
	Fee     int64      `json:"fee,omitempty"` // оролцооны төлбөр (шууд төлбөртэй шалгалт/даалгавар), 0 = үнэгүй
}

// LatePassKey — хоцорсон шалгалт/даалгаврын төлбөр төлсөн тэмдэг (LessonProgress.Quiz дотор).
const LatePassKey = "late_pass"

// FeePassKey — оролцооны төлбөр төлсөн тэмдэг (шууд төлбөртэй шалгалт/даалгавар).
const FeePassKey = "fee_pass"

// LatePolicies — хоцорсон тохиолдлын бодлогын түлхүүр → монгол нэр.
var LatePolicies = map[string]string{"": "төлбөргүй", "free": "төлбөргүй", "paid": "төлбөртэй", "closed": "хаалттай"}

// Assignment — даалгавар: суралцагч текст, файлаар хариугаа илгээж, багш оноо, тайлбар өгнө.
type Assignment struct {
	Due        Due  `json:"due"`
	MaxScore   int  `json:"max_score"`   // дээд оноо (анхдагч 100; рубрикт мөр бүрийн хамгийн их онооны нийлбэр)
	AllowFiles bool `json:"allow_files"` // файл хавсаргахыг зөвшөөрөх
	// Words — хариуны үгийн баримжаа (0 = анхдагч 500): суралцагчид тоолуураар харагдана, хатуу хязгаар биш.
	Words int `json:"words,omitempty"`
	// Resubmit — дахин илгээхийг зөвшөөрөх; false бол хариуг нэг л удаа илгээнэ.
	Resubmit bool `json:"resubmit"`
	// PeerN — бие биенээ үнэлэх: хариугаа илгээсэн суралцагч бүр ангийн хэдэн найзынхаа хариуг үнэлэх (0 = үгүй, 1-3).
	PeerN int `json:"peer_n,omitempty"`
	// Grading — үнэлэх арга: "" = тоогоор (0..MaxScore), "rubric" = рубрикаар (шалгуур × түвшин).
	Grading string  `json:"grading,omitempty"`
	Rubric  *Rubric `json:"rubric,omitempty"`
}

// Rubric — үнэлгээний хүснэгт: багана нь түвшин (Маш сайн, Сайн…), мөр нь шалгуур. Нүд бүр тайлбар, оноотой.
type Rubric struct {
	Levels   []string          `json:"levels"`
	Criteria []RubricCriterion `json:"criteria"`
}

type RubricCriterion struct {
	ID     string   `json:"id"`
	Name   string   `json:"name"`
	Points []int    `json:"points"` // багана бүрийн оноо
	Desc   []string `json:"desc"`   // багана бүрийн тайлбар
}

// Max — рубрикийн дээд оноо: шалгуур бүрийн хамгийн их онооны нийлбэр.
func (r *Rubric) Max() int {
	if r == nil {
		return 0
	}
	total := 0
	for _, c := range r.Criteria {
		top := 0
		for _, p := range c.Points {
			top = max(top, p)
		}
		total += top
	}
	return total
}

// Comment — хичээлийн доорх хэлэлцүүлгийн нэг сэтгэгдэл (ParentID байвал хариу).
type Comment struct {
	ID        string    `json:"id"`
	CourseID  string    `json:"course_id"`
	LessonID  string    `json:"lesson_id"`
	TeacherID string    `json:"teacher_id"`
	UserID    string    `json:"user_id"`
	UserName  string    `json:"user_name"`
	ParentID  string    `json:"parent_id,omitempty"`
	Body      string    `json:"body"`
	CreatedAt time.Time `json:"created_at"`
	Deleted   bool      `json:"-"`
}

// Лайк: Target = "lesson" | "comment".
const (
	LikeLesson  = "lesson"
	LikeComment = "comment"
)

// DiscussionStore — хичээлийн хэлэлцүүлэг: сэтгэгдэл ба лайк.
type DiscussionStore interface {
	AddComment(ctx context.Context, c *Comment) error
	Comments(ctx context.Context, lessonID string, limit int) ([]Comment, error)
	CommentByID(ctx context.Context, id string) (*Comment, error)
	DeleteComment(ctx context.Context, id string) error
	// CommentCounts нь хичээл бүрийн сэтгэгдлийн тоо (багшийн жагсаалтад).
	CommentCounts(ctx context.Context, lessonIDs []string) (map[string]int, error)
	// ToggleLike: байвал хасна, байхгүй бол нэмнэ; одоогийн төлөв ба нийт тоог буцаана.
	ToggleLike(ctx context.Context, userID, target, targetID string) (liked bool, total int, err error)
	// Likes нь өгөгдсөн зорилтуудын нийт тоо ба userID лайк дарсан эсэх.
	Likes(ctx context.Context, userID, target string, targetIDs []string) (counts map[string]int, mine map[string]bool, err error)
}

// Submission — нэг суралцагчийн нэг даалгаварт илгээсэн хариу (дахин илгээвэл шинэчлэгдэнэ).
type Submission struct {
	ID          string     `json:"id"` // user:lesson
	UserID      string     `json:"user_id"`
	UserName    string     `json:"user_name"`
	CourseID    string     `json:"course_id"`
	LessonID    string     `json:"lesson_id"`
	TeacherID   string     `json:"teacher_id"`
	Text        string     `json:"text"`
	// HTML — текст засварлагчаар бичсэн хариу (сервер цэвэрлэсэн; Text нь түүний цэвэр текст).
	HTML        string     `json:"html,omitempty"`
	Files       []string   `json:"files"` // багшийн сан дахь /files/... замууд
	Links       []string   `json:"links"` // суралцагчийн илгээсэн холбоосууд (Google Docs, GitHub, видео г.м)
	SubmittedAt time.Time  `json:"submitted_at"`
	Late        bool       `json:"late"`
	// TabSwitches — хариу бичих явцад таб/цонх сольсон тоо (суралцагчийн хөтчөөс; багшид харагдана).
	TabSwitches int        `json:"tab_switches"`
	Score       *int       `json:"score,omitempty"`
	Feedback    string     `json:"feedback,omitempty"`
	GradedAt    *time.Time `json:"graded_at,omitempty"`
	// Rubric — рубрикаар үнэлсэн бол шалгуур бүрээс сонгосон түвшин (шалгуурын ID → баганын индекс).
	Rubric map[string]int `json:"rubric,omitempty"`
	// Peers — ангийн найзуудын өгсөн үнэлгээ (бие биенээ үнэлэх даалгавар). Дахин илгээхэд цэвэрлэгдэнэ.
	Peers []PeerReview `json:"peers,omitempty"`
}

// PeerReview — нэг суралцагчийн өөр суралцагчийн хариунд өгсөн үнэлгээ. Үнэлэгч нь зохиогчид хэзээ ч харагдахгүй.
type PeerReview struct {
	ReviewerID string    `json:"reviewer_id"`
	Score      int       `json:"score"`
	Comment    string    `json:"comment"`
	At         time.Time `json:"at"`
}

// BlockTypes — зөвшөөрөгдсөн блокийн төрлүүд.
var BlockTypes = map[string]bool{"text": true, "heading": true, "image": true, "audio": true, "video": true, "file": true, "quiz": true, "embed": true, "cloud": true, "board": true, "lab": true}

// LessonOrder — чирж зөөсний дараах нэг хичээлийн байр: ID ба бүлэг.
type LessonOrder struct {
	ID      string `json:"id"`
	Section string `json:"section"`
}

// Хичээлийн хэлбэр ба заах аргын төрөл: түлхүүр → монгол нэр.
var LessonFormats = map[string]string{"lecture": "Лекц", "seminar": "Семинар", "practice": "Дадлага", "lab": "Лаборатори"}
var UnlockRules = map[string]string{"": "Автомат", "view": "Цагаар", "complete": "Өмнөхийг дуусгамагц", "active": "Хугацааг бүрэн судалсан", "quiz": "Асуултад бүрэн зөв", "quiz_active": "Асуулт + хугацаа хоёулаа", "exam": "Шалгалтад тэнцмэгц", "manual": "Багш гараар нээнэ"}
var LessonModes = map[string]string{"classroom": "Танхимын", "online": "Цахим", "blended": "Холимог"}

// LessonProgress нь суралцагчийн нэг хичээл дээрх явц: анх үзсэн ба дууссан цаг.
type LessonProgress struct {
	LessonID    string     `json:"lesson_id"`
	ViewedAt    time.Time  `json:"viewed_at"`
	CompletedAt *time.Time `json:"completed_at,omitempty"`
	// Quiz — асуулт (блокийн ID) → сүүлийн хариулт зөв эсэх.
	Quiz map[string]bool `json:"quiz,omitempty"`
	// QuizDoneAt — хичээлийн бүх асуултад зөв хариулж дуусгасан мөч (дараагийн хичээлийн таймер эндээс эхэлнэ).
	QuizDoneAt *time.Time `json:"quiz_done_at,omitempty"`
}

// notViewedAt — зөвхөн төлсөн эрх (late_pass/fee_pass) хадгалсан, хичээлийг нээгээгүй мөрийн viewed_at (GrantLessonPass).
var notViewedAt = time.Unix(0, 0).UTC()

// Viewed — хичээлийг үнэхээр нээсэн эсэх. Суралцагчийн өгөгдлийг устгасны дараа сэргээсэн төлсөн эрхийн мөр (viewed_at
// = 1970 эсвэл тэг) үзээгүйд тооцогдоно: LessonProgress/CourseProgress ийм мөрийг буцаахгүй (эрэмбэ, дараалсан нээлт,
// журнал, давтах сануулга «эхлээгүй» гэж харна); эрхийг LessonPasses уншина.
func (p LessonProgress) Viewed() bool { return p.ViewedAt.Unix() > 0 || p.CompletedAt != nil }

// isPassKey — Quiz доторх төлсөн эрхийн тэмдэг (асуултын хариулт биш).
func isPassKey(k string) bool { return k == LatePassKey || k == FeePassKey }

type OrderStatus string

const (
	OrderPending OrderStatus = "pending"
	OrderPaid    OrderStatus = "paid"
)

const (
	OrderKindCourse  = "course"  // сургалтын багц (бүх хичээл)
	OrderKindLesson  = "lesson"  // нэг хичээл
	OrderKindStorage = "storage" // файлын сангийн багтаамж
	OrderKindLate    = "late"    // хугацаа хоцорсон шалгалт/даалгаврын төлбөр (late_pass + fee_pass)
	OrderKindFee     = "fee"     // шалгалт/даалгаврын оролцооны төлбөр (fee_pass)
	OrderKindMeeting = "meeting" // төлбөртэй шууд хичээл (Google Meet)
	OrderKindPlan    = "plan"    // багшийн системийн эрх (plans.go)
)

// StorageMonth — багтаамжийн нэг сарын үргэлжлэх хугацаа.
const StorageMonth = 30 * 24 * time.Hour

type Order struct {
	ID        string      `json:"id"`
	Kind      string      `json:"kind"`
	StorageMB int64       `json:"storage_mb,omitempty"`
	Months    int         `json:"months,omitempty"`
	UserID    string      `json:"user_id"`
	CourseID  string      `json:"course_id,omitempty"`
	LessonID  string      `json:"lesson_id,omitempty"`
	BookID    string      `json:"book_id,omitempty"`
	MeetingID string      `json:"meeting_id,omitempty"`
	SlotID    string      `json:"slot_id,omitempty"` // багштай уулзах цаг (slots.go)
	TeacherID string      `json:"teacher_id,omitempty"`
	Title     string      `json:"title,omitempty"`
	Amount    int64       `json:"amount"`
	// Plan — системийн эрхийн захиалгын багц (kind = plan).
	Plan string `json:"plan,omitempty"`
	// CommissionPct — төлөгдөх үеийн багшийн шимтгэлийн хувь (0 бол хуучин захиалга — TEACHER_COMMISSION_PERCENT).
	CommissionPct float64 `json:"-"`
	// Fee — үнэ дээр нэмж авсан үйлчилгээний хураамж (платформын орлого; багшийн орлогод орохгүй). Төлөгдөх үед бүртгэгдэнэ.
	Fee       int64       `json:"fee,omitempty"`
	Status    OrderStatus `json:"status"`
	CreatedAt time.Time   `json:"created_at"`
	PaidAt    *time.Time  `json:"paid_at,omitempty"`
}

// PageVisit — нээлттэй хуудсанд (профайл, сургалт) нэг удаа орсон нь: хэн, хэзээ, хэр удаан, хаанаас, ямар төхөөрөмжөөр.
type PageVisit struct {
	ID        string    `json:"id"`
	TeacherID string    `json:"teacher_id"`
	Kind      string    `json:"kind"`       // profile | course
	TargetID  string    `json:"target_id"`  // профайл бол багшийн ID, сургалт бол сургалтын ID
	VisitorID string    `json:"visitor_id"` // нэвтэрсэн бол хэрэглэгчийн ID, үгүй бол "a:" + хөтчийн санамсаргүй ID
	UserName  string    `json:"user_name,omitempty"`
	At        time.Time `json:"at"`
	Seconds   int       `json:"seconds"`  // хуудсанд идэвхтэй байсан хугацаа
	Referrer  string    `json:"referrer"` // эх сурвалж: facebook.com, google, шууд, surgalt.mn дотроос…
	Device    string    `json:"device"`   // mobile | tablet | desktop
}

// PaymentInvoice — төлбөрийн үйлчилгээ (QPay)-нд захиалгад үүсгэсэн нэхэмжлэх: QR-ын текст, банкны апп-уудын холбоос.
type PaymentInvoice struct {
	OrderID   string    `json:"order_id"`
	Provider  string    `json:"provider"` // "qpay"
	InvoiceID string    `json:"invoice_id"`
	Amount    int64     `json:"amount"`
	QRText    string    `json:"qr_text"`
	URLs      string    `json:"urls"` // банкны апп-уудын холбоос (JSON)
	CreatedAt time.Time `json:"created_at"`
}

type Sale struct {
	OrderID       string    `json:"order_id"`
	CourseID      string    `json:"course_id"`
	CourseTitle   string    `json:"course_title"`
	BuyerUsername string    `json:"buyer_username"`
	Amount        int64     `json:"amount"`
	PaidAt        time.Time `json:"paid_at"`
}

// CourseStudent нь сургалтад элссэн эсвэл хичээл худалдаж авсан нэг суралцагч.
type CourseStudent struct {
	UserID     string     `json:"user_id"`
	EnrolledAt *time.Time `json:"enrolled_at,omitempty"`
	LessonIDs  []string   `json:"lesson_ids"`
}

type SalesSummary struct {
	TotalAmount int64  `json:"total_amount"`
	Count       int64  `json:"count"`
	Recent      []Sale `json:"recent"`
}

// Conversation нь багш ба зочин (нэвтэрсэн эсвэл нэвтрээгүй) хоорондын яриа,
// эсвэл сургалтын бүлэг чат (Kind == ConvGroup). VisitorKey: "u:<userID>", "g:<guestID>",
// бүлэгт "course:<courseID>" — ингэснээр нэг сургалтад нэг л бүлэг байна.
type Conversation struct {
	ID          string `json:"id"`
	TeacherID   string `json:"teacher_id"`
	VisitorKey  string `json:"-"`
	VisitorName string `json:"visitor_name"` // бүлэгт: бүлгийн нэр
	UserID      string `json:"user_id,omitempty"`
	// Бүлэг чат
	Kind          string    `json:"kind,omitempty"` // "" (хувийн) | ConvGroup
	CourseID      string    `json:"course_id,omitempty"`
	LastMessage   string    `json:"last_message"`
	CreatedAt     time.Time `json:"created_at"`
	LastMessageAt time.Time `json:"last_message_at"`
}

const (
	SenderTeacher = "teacher"
	SenderVisitor = "visitor"

	ConvGroup = "group"
	ConvDM    = "dm"   // сурагч ↔ сурагч (нэг багшийн ангийн найзууд): TeacherID = эхлүүлэгч, UserID = нөгөө
	ConvTeam  = "team" // сурагчдын өөрсдийн үүсгэсэн бүлэг: TeacherID = үүсгэгч, гишүүд conversation_members-д
)

// GroupVisitorKey нь сургалтын бүлэг чатын түлхүүр.
func GroupVisitorKey(courseID string) string { return "course:" + courseID }

// TeamVisitorKey — сурагчдын бүлгийн сувгийн түлхүүр.
func TeamVisitorKey(convID string) string { return "team:" + convID }

type Message struct {
	ID             string `json:"id"`
	ConversationID string `json:"conversation_id"`
	TeacherID      string `json:"-"`
	VisitorKey     string `json:"-"`
	Sender         string `json:"sender"`
	// Бүлэг чатад хэн бичсэнийг ялгана (хувийн яриад ч бөглөгдөнө).
	SenderID   string    `json:"sender_id,omitempty"`
	SenderName string    `json:"sender_name,omitempty"`
	Body       string    `json:"body"`
	CreatedAt  time.Time `json:"created_at"`
	// Хариулсан мессеж (Messenger маягийн quote): ID ба товч хуулбар (нэгдэх шаардлагагүй).
	ReplyTo   string `json:"reply_to,omitempty"`
	ReplyBody string `json:"reply_body,omitempty"`
	ReplyName string `json:"reply_name,omitempty"`
	// Attachment — зураг (багшийн сан дахь /files/... зам); AttachmentURL нь хариуд гарын үсэгтэй холбоос.
	Attachment    string `json:"attachment,omitempty"`
	AttachmentURL string `json:"attachment_url,omitempty"`
	// Реакцууд: эможи → хэн дарсан (хариу буцаахад бөглөгдөнө, хадгалагдахгүй).
	Reactions map[string][]ReactUser `json:"reactions,omitempty"`
	// Засварласан / устгасан (message_edits давхаргаас).
	Edited  bool `json:"edited,omitempty"`
	Deleted bool `json:"deleted,omitempty"`
}

// ReactUser — мессежид реакц дарсан хүн (түлхүүр нь зочин/хэрэглэгчийн VisitorKey).
type ReactUser struct {
	Key  string `json:"key"`
	Name string `json:"name"`
}

// ChatExtras — хариулах, реакц, уншсан тэмдэг; сурагч хоорондын хувийн яриа ба бүлэг.
type ChatExtras interface {
	// CreateDM: a ба b хоёрын хувийн ярианы өрөө (байвал тэрийг буцаана; дараалал хамаарахгүй).
	CreateDM(ctx context.Context, a, b, bName string) (*Conversation, error)
	// CreateTeam: creator-ийн үүсгэсэн сурагчдын бүлэг; members-д creator орно.
	CreateTeam(ctx context.Context, creator, title string, members []string) (*Conversation, error)
	TeamMembers(ctx context.Context, convID string) ([]string, error)
	IsTeamMember(ctx context.Context, convID, userID string) (bool, error)
	UserDMConversations(ctx context.Context, userID string, limit int) ([]Conversation, error)
	UserTeamConversations(ctx context.Context, userID string, limit int) ([]Conversation, error)
	// Засах/устгах: messages хүснэгт append-only тул давхаргад хадгалж, уншихад тусгана.
	EditMessage(ctx context.Context, conversationID, messageID, body string) error
	DeleteMessage(ctx context.Context, conversationID, messageID string) error
	MessageByID(ctx context.Context, conversationID, id string) (*Message, error)
	// ReactMessage: emoji хоосон бол хасна; нэг хүн нэг мессежид нэг эможи.
	ReactMessage(ctx context.Context, conversationID, messageID, userKey, name, emoji string) error
	MessageReactions(ctx context.Context, messageIDs []string) (map[string]map[string][]ReactUser, error)
	// Уншсан тэмдэг: яриа бүрт оролцогч бүрийн сүүлд үзсэн мессежийн ID.
	MarkRead(ctx context.Context, conversationID, userKey, lastID string) error
	ConversationReads(ctx context.Context, conversationID string) (map[string]string, error)
}

type Store interface {
	LearningStore
	DiscussionStore
	ChatExtras
	BookStore
	PayoutStore
	HighlightStore
	CourseUnlockStore
	LessonGrantStore
	NotificationProof
	JournalMetaStore
	ChatHideStore
	PushDeviceStore
	CloudStore
	ReviewStore
	PeerRatingStore
	BoardStore
	AdminStore
	CreateUser(ctx context.Context, u *User) error
	UserByID(ctx context.Context, id string) (*User, error)
	UserByEmail(ctx context.Context, email string) (*User, error)
	// UsersByRecoveryPhone — тухайн дугаарыг (баталгаажсан эсвэл түр хадгалсан) сэргээх утсаараа бүртгүүлсэн бүртгэлүүд.
	UsersByRecoveryPhone(ctx context.Context, phone string) ([]User, error)
	UserByUsername(ctx context.Context, username string) (*User, error)
	UpdateProfile(ctx context.Context, id string, p ProfileUpdate) error
	// UpdateUsername нь хэрэглэгчийн нэрийг (профайлын холбоос) солино. Нэр эзэнтэй бол ErrConflict.
	UpdateUsername(ctx context.Context, id, username string) error
	// UsersByIDs нь өгөгдсөн хэрэглэгчдийг буцаана (олдоогүйг алгасна, дараалал баталгаагүй).
	UsersByIDs(ctx context.Context, ids []string) ([]User, error)
	// TeacherRanks — багш бүрийн үзэлт, сургалт, суралцагч, харилцааны тоо (нүүр хуудасны зэрэглэлд; багш бус ID байж болно).
	TeacherRanks(ctx context.Context) (map[string]*TeacherRank, error)
	// StudentRanks — суралцагч бүрийн сургалт, эрэмбэ, бүтээл, идэвхтэй минут, сануулга, харилцааны тоо (warn — сануулгын төрлүүд).
	StudentRanks(ctx context.Context, warn []string) (map[string]*StudentRank, error)
	TeacherStudentCount(ctx context.Context, teacherID string) (int64, error)
	SetGoogleToken(ctx context.Context, userID, encrypted string) error
	// Чатын мэдүүлэг (reports.go): нэг хүн нэг мессежийг давтан мэдүүлбэл ErrConflict.
	CreateReport(ctx context.Context, r *Report) error
	Reports(ctx context.Context, status string, limit int) ([]Report, error) // status хоосон бол бүгд, шинэ нь эхэндээ
	UpdateReport(ctx context.Context, id string, fn func(*Report) error) (*Report, error)
	// Чатын хориг: side нь хориглосон тал (SenderTeacher | SenderVisitor).
	SetConversationBlock(ctx context.Context, convID, side string, on bool) error
	ConversationBlocks(ctx context.Context, convID string) (map[string]bool, error)
	// DeleteUserData — бүртгэлээ устгасан хэрэглэгчийн хувийн мэдээллийг устгаж, мөрийг нэргүй болгоно (erase.go).
	DeleteUserData(ctx context.Context, userID string) error
	// UpdateUser — хэрэглэгчийн мөрийг түгжиж уншаад fn-ээр өөрчилж хадгална (нөхцөлийн зөвшөөрөл г.м.).
	// Имэйл, нэр (username) солиход ашиглахгүй — тэдгээр нь өвөрмөц байх ёстой.
	UpdateUser(ctx context.Context, id string, fn func(*User) error) (*User, error)
	// Үзэлтийн тоолуурууд (нэгтгэж, багцаар нэмэгдүүлнэ).
	IncViews(ctx context.Context, profile map[string]int64, course map[string]int64) error
	// Мэдэгдэл
	AddNotifications(ctx context.Context, ns []*Notification) error
	// Notifications — хамгийн шинэ нь эхэндээ; before хоосон биш бол түүнээс өмнөх (хуучин) мэдэгдлүүд.
	Notifications(ctx context.Context, userID, before string, limit int) ([]Notification, int64, error)
	MarkNotificationsRead(ctx context.Context, userID string) error
	// MarkNotificationRead — нэг мэдэгдлийг уншсан болгоно (дээр нь дарсан).
	MarkNotificationRead(ctx context.Context, userID, id string) error
	CreateMeeting(ctx context.Context, m *Meeting) error
	MeetingByID(ctx context.Context, id string) (*Meeting, error)
	// SetMeetingPrice — шууд хичээлийн үнэ, элссэн хүнд үнэгүй эсэхийг өөрчилнө.
	SetMeetingPrice(ctx context.Context, id string, price int64, membersFree bool) error
	// CreateOrGetPendingMeetingOrder — хэрэглэгч+шууд хичээл дээр хүлээгдэж буй нэг л захиалга.
	CreateOrGetPendingMeetingOrder(ctx context.Context, userID string, m *Meeting, title string) (*Order, error)
	// MeetingAccess — хэрэглэгчийн худалдаж авсан шууд хичээлүүд (id → true).
	MeetingAccess(ctx context.Context, userID string) (map[string]bool, error)
	// MeetingBuyers — багшийн шууд хичээл бүрийг худалдаж авсан хүний тоо.
	MeetingBuyers(ctx context.Context, teacherID string) (map[string]int, error)
	// Meetings нь from-оос хойшхи уулзалтууд (courseID хоосон бол багшийн бүх).
	Meetings(ctx context.Context, teacherID, courseID string, from time.Time, limit int) ([]Meeting, error)
	DeleteMeeting(ctx context.Context, id string) error
	// Багш хооронд хуваалцалт (lesson_share.go): CreateShare ID, CreatedAt тавина.
	CreateShare(ctx context.Context, sh *Share) error
	ShareByID(ctx context.Context, id string) (*Share, error)
	SharesTo(ctx context.Context, toID string) ([]Share, error)          // надад хуваалцсан (шинэ нь эхэндээ)
	SharesOfCourse(ctx context.Context, courseID string) ([]Share, error) // сургалтын (эзэмшигчид)
	DeleteShare(ctx context.Context, id string) error
	// SubmissionFor — суралцагчийн тухайн даалгаврын хариу (байхгүй бол ErrNotFound).
	SubmissionFor(ctx context.Context, userID, lessonID string) (*Submission, error)
	// SetMeetingURL — Meet холбоосыг гараар тавих (meet.new-ээс хуулсан).
	SetMeetingURL(ctx context.Context, id, url string) error
	// Цаг захиалга (slots.go): багшийн сул цагууд ба тэдгээрийн захиалга.
	AddSlots(ctx context.Context, slots []*Slot) error
	SlotByID(ctx context.Context, id string) (*Slot, error)
	// Slots — багшийн [from, to) хооронд эхлэх цагууд, эхлэх цагаар эрэмбэлсэн.
	Slots(ctx context.Context, teacherID string, from, to time.Time) ([]Slot, error)
	// StudentSlots — тухайн хүний захиалсан, from-оос хойш эхлэх цагууд.
	StudentSlots(ctx context.Context, userID string, from time.Time) ([]Slot, error)
	// UpdateSlot — түгжээтэй уншиж fn-ээр өөрчлөөд хадгална; fn алдаа буцаавал хадгалахгүй.
	UpdateSlot(ctx context.Context, id string, fn func(*Slot) error) (*Slot, error)
	DeleteSlot(ctx context.Context, id string) error
	// DeleteFreeSlots — өгөгдсөн цагуудаас одоо ч сул (захиалаагүй, төлбөр хүлээгдээгүй) байгааг нь хасаж, тоог буцаана.
	DeleteFreeSlots(ctx context.Context, ids []string, now time.Time) (int, error)
	// CreateOrGetPendingSlotOrder — хэрэглэгч+цаг дээр хүлээгдэж буй нэг л захиалга.
	CreateOrGetPendingSlotOrder(ctx context.Context, userID string, s *Slot, title string) (*Order, error)
	// Гадаад нэвтрэлт (Google, Facebook ...): provider+subject -> хэрэглэгч.
	UserByIdentity(ctx context.Context, provider, subject string) (*User, error)
	LinkIdentity(ctx context.Context, userID, provider, subject string) error
	// UnlinkIdentity — холболтыг салгана (Facebook-ийн өгөгдөл устгах хүсэлт г.м).
	UnlinkIdentity(ctx context.Context, provider, subject string) error
	// IdentityProviders — хэрэглэгчид холбогдсон гадаад нэвтрэлтүүд (google, facebook ...).
	IdentityProviders(ctx context.Context, userID string) ([]string, error)

	CreateCourse(ctx context.Context, c *Course) error
	// UpdateCourse нь зөвхөн c.TeacherID эзэмшдэг сургалтыг шинэчилнэ.
	UpdateCourse(ctx context.Context, c *Course) error
	// DeleteCourse — багш өөрийн сургалтыг устгана (мөр deleted болно; хичээл, явцын түүх санд үлдэнэ).
	DeleteCourse(ctx context.Context, teacherID, courseID string) error
	CourseByID(ctx context.Context, id string) (*Course, error)
	CoursesByTeacher(ctx context.Context, teacherID string, onlyPublished bool) ([]Course, error)
	// OrgsManagedBy — хэрэглэгчийн удирддаг байгууллагууд (Org.Managers).
	OrgsManagedBy(ctx context.Context, userID string) ([]User, error)
	// CoursesTaughtBy — байгууллагаас энэ багшийг холбосон сургалтууд (Course.Teachers).
	CoursesTaughtBy(ctx context.Context, teacherID string) ([]Course, error)
	// SetCourseOrg — байгууллага (эзэмшигч) сургалтынхаа хөтөлбөр, холбосон багш нарыг тохируулна.
	SetCourseOrg(ctx context.Context, ownerID, courseID, programID string, teachers []string) (*Course, error)
	// PublishedCourses нь хайлтын индексэд: бүх нийтлэгдсэн сургалт (limit хүртэл).
	PublishedCourses(ctx context.Context, limit int) ([]Course, error)
	// LessonOutlines нь сургалтуудын хичээлийн гарчиг, бүлэг, хэлбэр (агуулга, блокгүй — хөнгөн).
	LessonOutlines(ctx context.Context, courseIDs []string) ([]Lesson, error)

	CreateLesson(ctx context.Context, l *Lesson) error
	LessonsByCourse(ctx context.Context, courseID string) ([]Lesson, error)
	LessonByID(ctx context.Context, courseID, lessonID string) (*Lesson, error)
	// LessonsByIDs — ID-гаар хичээлүүд (олдоогүйг алгасна, дараалал баталгаагүй).
	LessonsByIDs(ctx context.Context, ids []string) ([]Lesson, error)
	// UpdateLesson нь гарчиг, агуулга, медиа, үнэгүй/төлбөртэй, үнэ, дараалсан нээлтийн тохиргоог шинэчилнэ.
	UpdateLesson(ctx context.Context, l *Lesson) error
	// SetLessonHidden — хичээлийг суралцагчдад нээх (false) / хаах (true).
	SetLessonHidden(ctx context.Context, courseID, lessonID string, hidden bool) error
	// SetSectionHidden — бүлгийн (модулийн) БҮХ хичээлийг нэг түгжээн дор хамт нээх/хаах; өөрчлөгдсөн тоог буцаана.
	SetSectionHidden(ctx context.Context, courseID, section string, hidden bool) (int, error)
	// DeleteLesson нь хичээлийг устгана (явц, худалдан авалтын түүх хэвээр үлдэнэ).
	DeleteLesson(ctx context.Context, courseID, lessonID string) error
	// ReorderLessons нь хичээлүүдийн дараалал (1..n) ба бүлгийг нэг дор шинэчилнэ. items нь сургалтын бүх хичээлийг агуулна.
	ReorderLessons(ctx context.Context, courseID string, items []LessonOrder) error
	// SaveQuizResult нь суралцагчийн асуултын хариултыг (зөв/буруу) явцад хадгална; нэгэнт зөв бол дахин буруу
	// хариулсан ч зөв хэвээр (дахин судлахад ахиц зөвхөн сайжирна).
	SaveQuizResult(ctx context.Context, userID, courseID, lessonID, blockID string, correct bool) error
	// Явц: MarkLessonViewed идемпотент (анхны үзэлтийн цаг хадгална), MarkLessonCompleted дууссаныг тэмдэглэнэ.
	MarkLessonViewed(ctx context.Context, userID, courseID, lessonID string) error
	MarkLessonCompleted(ctx context.Context, userID, courseID, lessonID string) error
	// MarkQuizDone нь хичээлийн бүх асуултад зөв хариулсныг нэг удаа тэмдэглэнэ (идемпотент).
	MarkQuizDone(ctx context.Context, userID, courseID, lessonID string) error
	// CourseProgress нь сургалтын бүх суралцагчийн явц: user_id → lesson_id → явц (багшийн статистикт).
	CourseProgress(ctx context.Context, courseID string) (map[string]map[string]LessonProgress, error)
	LessonProgress(ctx context.Context, userID, courseID string) (map[string]LessonProgress, error)
	// LessonPasses — хичээл бүрийн төлсөн эрхийн тэмдгүүд (LatePassKey, FeePassKey → true), үзээгүй мөрийнх ч.
	LessonPasses(ctx context.Context, userID, courseID string) (map[string]map[string]bool, error)
	// GrantLessonPass — төлсөн эрхийн тэмдгүүдийг тавина; мөр байхгүй бол хичээлийг «үзээгүй» мөр үүсгэнэ (Viewed() false).
	GrantLessonPass(ctx context.Context, userID, courseID, lessonID string, keys ...string) error

	IsEnrolled(ctx context.Context, userID, courseID string) (bool, error)
	Enroll(ctx context.Context, userID string, c *Course) error
	EnrolledCourses(ctx context.Context, userID string) ([]Course, error)
	// CoursesByIDs нь өгөгдсөн сургалтуудыг буцаана (олдоогүйг алгасна, дараалал баталгаагүй).
	CoursesByIDs(ctx context.Context, ids []string) ([]Course, error)
	// UserOrders нь хэрэглэгчийн сургалт/хичээлийн захиалгууд (багтаамжийнх орохгүй), шинээс хуучин.
	UserOrders(ctx context.Context, userID string, limit int) ([]Order, error)
	// UserConversations нь бүртгэлтэй хэрэглэгчийн багш нартай хийсэн яриа, сүүлийн мессежээр эрэмбэлсэн.
	UserConversations(ctx context.Context, userID string, limit int) ([]Conversation, error)
	// MeetingsByCourses нь өгөгдсөн сургалтуудын from-оос хойш дуусах шууд хичээлүүд, эхлэх цагаар.
	MeetingsByCourses(ctx context.Context, courseIDs []string, from time.Time, limit int) ([]Meeting, error)

	// CreateOrGetPendingOrder нь хэрэглэгч+сургалт дээр хүлээгдэж буй нэг л
	// захиалга байлгана (давхар дарсан ч нэг захиалга).
	CreateOrGetPendingOrder(ctx context.Context, userID string, c *Course) (*Order, error)
	// CreateOrGetPendingLessonOrder — нэг хичээл худалдан авах захиалга.
	CreateOrGetPendingLessonOrder(ctx context.Context, userID string, c *Course, l *Lesson) (*Order, error)
	// CreateOrGetPendingPassOrder — шалгалт/даалгаврын төлбөрийн захиалга: kind = late (хоцролт, оролцоог хамт) эсвэл fee (оролцоо).
	CreateOrGetPendingPassOrder(ctx context.Context, userID string, c *Course, l *Lesson, kind string, amount int64) (*Order, error)
	// PurchasedLessons нь хэрэглэгчийн тухайн сургалтаас дангаар худалдаж авсан хичээлүүд.
	PurchasedLessons(ctx context.Context, userID, courseID string) ([]string, error)
	// CreateStorageOrder нь багтаамж худалдан авах захиалга.
	CreateStorageOrder(ctx context.Context, userID string, mb int64, months int, amount int64) (*Order, error)
	// CreatePlanOrder — багшийн системийн эрх (багц) худалдан авах захиалга.
	CreatePlanOrder(ctx context.Context, userID string, p Plan) (*Order, error)
	OrderByID(ctx context.Context, id string) (*Order, error)
	// MarkOrderPaid нь идемпотент: дахин дуудахад алдаагүй, элсэлт/багтаамж давхардахгүй.
	MarkOrderPaid(ctx context.Context, orderID string, amount, fee int64) (*Order, error)
	// SaveVisit / VisitByID / Visits — хуудасны үзэлт (хугацаа шинэчлэхэд SaveVisit-ээр дахин бичнэ).
	SaveVisit(ctx context.Context, v *PageVisit) error
	VisitByID(ctx context.Context, id string) (*PageVisit, error)
	Visits(ctx context.Context, teacherID string, since time.Time) ([]PageVisit, error)
	// SaveInvoice / InvoiceByOrder — захиалгын сүүлийн нэхэмжлэх (QR); байхгүй бол ErrNotFound.
	SaveInvoice(ctx context.Context, inv *PaymentInvoice) error
	InvoiceByOrder(ctx context.Context, orderID string) (*PaymentInvoice, error)
	TeacherSales(ctx context.Context, teacherID string, limit int) (*SalesSummary, error)
	// CourseStudents нь сургалтын суралцагчид (элссэн + дангаар хичээл авсан), шинээс хуучин.
	CourseStudents(ctx context.Context, courseID string) ([]CourseStudent, error)

	// Чат
	GetOrCreateConversation(ctx context.Context, teacherID, visitorKey, visitorName, userID string) (*Conversation, error)
	// GetOrCreateGroupConversation нь сургалтын бүлэг чат (нэг сургалтад нэг).
	GetOrCreateGroupConversation(ctx context.Context, teacherID, courseID, title string) (*Conversation, error)
	// UserGroupConversations нь хэрэглэгчийн элссэн эсвэл хичээл худалдаж авсан сургалтуудын бүлэг чатууд.
	UserGroupConversations(ctx context.Context, userID string, limit int) ([]Conversation, error)
	// GroupConversationsByCourses — сургалтуудын бүлэг чатууд (байгууллагын сургалтад холбосон багшид).
	GroupConversationsByCourses(ctx context.Context, courseIDs []string) ([]Conversation, error)
	ConversationByID(ctx context.Context, id string) (*Conversation, error)
	// AddMessage нь m.TeacherID, m.VisitorKey-г яриагаас бөглөнө.
	AddMessage(ctx context.Context, m *Message) error
	// Messages нь beforeID-с өмнөх ("" бол хамгийн сүүлийн) limit мессежийг хуучнаас шинэ рүү буцаана.
	Messages(ctx context.Context, conversationID, beforeID string, limit int) ([]Message, error)
	TeacherConversations(ctx context.Context, teacherID string, limit int) ([]Conversation, error)

	Close()
}
