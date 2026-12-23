package store

import (
	"context"
	"errors"
	"io"
	"time"
)

// ---- Хянагчийн самбар: платформын хэмжээний өгөгдөл (Go-д нэгтгэнэ), сайтын хандалт, зардлын бүртгэл ----

// SiteHit — сайтын аль нэг хуудсыг нэг удаа нээсэн нь (хөтчөөс илгээнэ: JS ажилласан жинхэнэ зочин).
type SiteHit struct {
	At        time.Time
	VisitorID string // "u:<хэрэглэгч>" | "a:<хөтчийн ID>" | "ip:<hmac>"
	UserID    string
	Path      string
	Referrer  string // refName-ээр ойлгомжтой болгосон эх сурвалж
	Device    string // mobile | tablet | desktop
}

// TrafficQuery — хандалтын статистикийн хугацааны хил (серверийн цагийн бүсээр тооцсон).
type TrafficQuery struct {
	Since    time.Time // өдөр бүрийн графикийн эхлэл
	Today    time.Time // өнөөдрийн 00:00
	Week     time.Time // сүүлийн 7 хоногийн эхлэл
	Month    time.Time // сүүлийн 30 хоногийн эхлэл
	Online   time.Time // «одоо сайтад» (сүүлийн хэдэн минут)
	TZOffset int       // UTC-ээс зөрөх секунд (өдрөөр бүлэглэхэд)
}

type TrafficDay struct {
	Day     string `json:"day"` // 2006-01-02
	Views   int64  `json:"views"`
	Unique  int64  `json:"unique"`
	Members int64  `json:"members"` // нэвтэрсэн давтагдаагүй хэрэглэгч
}

type TrafficWindow struct {
	Views  int64 `json:"views"`
	Unique int64 `json:"unique"`
}

// PathHits — нэг замын хандалт: нийт нээлт, давтагдаагүй зочин.
type PathHits struct {
	Path   string `json:"path"`
	Views  int64  `json:"views"`
	Unique int64  `json:"unique"`
}

// LabHitStats — лабораторийн хандалтын нэгтгэл (админы «Лабораторийн хандалт»).
type LabHitStats struct {
	Paths  []PathHits    `json:"paths"`
	Daily  []TrafficDay  `json:"daily"`
	Total  TrafficWindow `json:"total"`
	Source []NameCount   `json:"source"`
	Device []NameCount   `json:"device"`
}

type NameCount struct {
	Name  string `json:"name"`
	Count int64  `json:"count"`
}

type SiteTraffic struct {
	Daily     []TrafficDay  `json:"daily"` // хоосон өдөр алга — handler нөхнө
	Online    TrafficWindow `json:"online"`
	Today     TrafficWindow `json:"today"`
	Week      TrafficWindow `json:"week"`
	Month     TrafficWindow `json:"month"`
	Period    TrafficWindow `json:"period"` // Since-ээс хойш
	Pages     []NameCount   `json:"pages"`
	Referrers []NameCount   `json:"referrers"`
	Devices   []NameCount   `json:"devices"`
}

// Enrollment — суралцагч сургалтад элссэн (Lesson=false) эсвэл нэг хичээл худалдаж авсан (Lesson=true).
type Enrollment struct {
	UserID    string
	CourseID  string
	TeacherID string
	At        time.Time
	Lesson    bool
}

// Expense — платформын зардал (сервер, сурталчилгаа, цалин г.м); хянагч гараар бүртгэнэ.
// Багшид шилжүүлсэн орлого (payouts) тусдаа тооцогдоно.
type Expense struct {
	ID        string    `json:"id"`
	Date      time.Time `json:"date"`
	Category  string    `json:"category"`
	Amount    int64     `json:"amount"`
	Note      string    `json:"note"`
	CreatedBy string    `json:"created_by"`
	CreatedAt time.Time `json:"created_at"`
}

type AdminStore interface {
	// AdminUsers — устгагдаагүй бүх хэрэглэгч, шинэ нь эхэндээ.
	AdminUsers(ctx context.Context) ([]User, error)
	// AdminCourses — бүх сургалт (нийтлээгүй ч), шинэ нь эхэндээ.
	AdminCourses(ctx context.Context) ([]Course, error)
	AdminBooks(ctx context.Context) ([]Book, error)
	// AdminOrders — since-ээс хойш үүссэн бүх захиалга (бүх төлөв), шинэ нь эхэндээ.
	AdminOrders(ctx context.Context, since time.Time) ([]Order, error)
	AdminEnrollments(ctx context.Context) ([]Enrollment, error)

	AddSiteHits(ctx context.Context, hs []SiteHit) error
	SiteTraffic(ctx context.Context, q TrafficQuery) (*SiteTraffic, error)
	// LabHits — лабораторийн хандалт (зам нь /lab/… эсвэл /gamelab/…): since-ээс хойш зам тус бүрээр ба өдөр бүрээр.
	LabHits(ctx context.Context, since time.Time, tzOffset int) (*LabHitStats, error)

	SaveExpense(ctx context.Context, e *Expense) error
	DeleteExpense(ctx context.Context, id string) error
	// Expenses — since-ээс хойших (Date) зардал, шинэ нь эхэндээ.
	Expenses(ctx context.Context, since time.Time) ([]Expense, error)
}

// DBTable — өгөгдлийн сангийн нэг хүснэгтийн эзлэх хэмжээ.
type DBTable struct {
	Name  string `json:"name"`
	Rows  uint64 `json:"rows"`
	Bytes uint64 `json:"bytes"` // дискэн дээр (шахсан)
	Raw   uint64 `json:"raw"`   // шахаагүй
}

// DBDisk — өгөгдлийн сангийн серверийн диск.
type DBDisk struct {
	Name  string `json:"name"`
	Free  uint64 `json:"free"`
	Total uint64 `json:"total"`
}

// DBStats — өгөгдлийн сангийн хэмжээ (хянагчийн самбарт).
type DBStats struct {
	Engine   string    `json:"engine"`
	Version  string    `json:"version,omitempty"`
	Database string    `json:"database,omitempty"`
	Rows     uint64    `json:"rows"`
	Bytes    uint64    `json:"bytes"`
	Raw      uint64    `json:"raw"`
	Tables   []DBTable `json:"tables"`
	Disks    []DBDisk  `json:"disks"`
}

// DBStatser — сангийн хэмжээг гаргаж чаддаг store (ClickHouse); санах ойн store хэрэгжүүлэхгүй.
type DBStatser interface {
	DBStats(ctx context.Context) (*DBStats, error)
}

// DBBackuper — бүх хүснэгтийн өгөгдлийг ZIP болгон бичиж чаддаг store. Зөвхөн ClickHouse хэрэгжүүлнэ.
type DBBackuper interface {
	Backup(ctx context.Context, w io.Writer) error
}

// ErrRestoreNotEmpty — сан хоосон биш тул сэргээлтээс татгалзав (байгаа өгөгдлийг хэзээ ч дарж бичихгүй).
// Олон хуулбар зэрэг эхлэхэд нөгөө хуулбар түрүүлж сэргээсэн үед ч энэ алдаа ирнэ.
var ErrRestoreNotEmpty = errors.New("өгөгдлийн сан хоосон биш — сэргээлтээс татгалзав")

// DBRestorer — Backup-ийн ZIP-ээс бүрэн хоосон санг сэргээж чаддаг store. Зөвхөн ClickHouse хэрэгжүүлнэ
// (санах ойн store хэрэгжүүлэхгүй — type assertion бүтэлгүйтвэл боломж унтарна).
type DBRestorer interface {
	// DBEmpty — одоогийн санд нэг ч хүснэгтэд мөр байхгүй бол true. Өгөгдөлтэй эсэх нь тодорхойгүй хүснэгт
	// (гадаад эх сурвалжтай engine г.м.) байвал false (хоосон гэж батлахгүй).
	DBEmpty(ctx context.Context) (bool, error)
	// Restore — zipPath-ийн хүснэгт бүрийг одоогийн сангийн ижил нэртэй хүснэгт рүү оруулна. Сан хоосон биш бол
	// ErrRestoreNotEmpty. Алдаа гарвал энэ удаа оруулсан хүснэгтүүдийг TRUNCATE хийж (өмнө нь хоосон байсан) алдааг буцаана.
	Restore(ctx context.Context, zipPath string) (*RestoreResult, error)
}

// ErrReplaceUnchanged — Replace өгөгдлийн санд хүрэхээс өмнө татгалзсан (түгжээ, нөөц нээгдээгүй, аюултай engine):
// сан өөрчлөгдөөгүй тул буцаах (rollback) шаардлагагүй.
var ErrReplaceUnchanged = errors.New("сэргээлт эхлээгүй — өгөгдлийн сан өөрчлөгдөөгүй")

// RestoreProgress — DBReplacer.Replace-ийн явц (хүснэгт бүрийн өмнө ба оруулсан багц бүрийн дараа дуудагдана).
type RestoreProgress struct {
	Phase       string `json:"phase"` // "truncate" | "load"
	Table       string `json:"table,omitempty"`
	TablesDone  int    `json:"tables_done"`
	TablesTotal int    `json:"tables_total"`
	Rows        uint64 `json:"rows"` // энэ дуудлагаар одоог хүртэл оруулсан мөр
}

// DBReplacer — хянагчийн «бүрэн солих» сэргээлт: өгөгдөлтэй санг бүхэлд нь backup-ийн агуулгаар солино. Зөвхөн
// ClickHouse хэрэгжүүлнэ (санах ойн store хэрэгжүүлэхгүй — httpapi 501 буцаана). Дуудагч (httpapi) нь засварын горим,
// safety backup, буцаалт (rollback), тэмдгийг хариуцна; энэ интерфейс зөвхөн сантай ажиллана.
type DBReplacer interface {
	DBBackuper
	// LockReplace — бүх app хуулбарт нэг л «бүрэн солих» ажил (Locker; ctx-ийн хугацаа дуусвал алдаа). Replace,
	// TruncateAll өөрсдөө Restore-той ижил түгжээг (db-restore) авдаг тул энэ түлхүүр тэднээс өөр.
	LockReplace(ctx context.Context) (unlock func(), err error)
	// FlushBuffers — санах ойн бичилтийн буферийг (идэвхтэй сесс, хуудас үзэлт) сан руу бичнэ: safety backup-ийн өмнө.
	FlushBuffers(ctx context.Context)
	// Replace — өгөгдөлтэй бүх хүснэгтийг TRUNCATE хийж zipPath-аас ачаална (backup-д байхгүй хүснэгт хоосон үлдэнэ —
	// Missing). Санд хүрэхээс өмнө татгалзвал ErrReplaceUnchanged-ийг wrap хийнэ; түүнээс хойшхи алдаанд сан хагас
	// (эсвэл хоосон) үлдэх тул дуудагч буцаана. Дууссаны дараа (алдаатай ч) уншилтын кэш, бичилтийн буфер цэвэрлэгдэнэ.
	Replace(ctx context.Context, zipPath string, progress func(RestoreProgress)) (*RestoreResult, error)
	// TruncateAll — өгөгдөлтэй бүх хүснэгтийг хоосолно (хоосон сан руу сэргээж бүтэлгүйтсэн үеийн буцаалт).
	TruncateAll(ctx context.Context) error
}

// RestoreResult — сэргээлтийн дүн (лог, тайланд).
type RestoreResult struct {
	File       string            `json:"file"`
	CreatedAt  string            `json:"created_at"` // manifest.json-ийн created_at (backup үүссэн цаг)
	Source     string            `json:"source"`     // backup авсан сангийн нэр
	Version    string            `json:"version"`    // backup авсан ClickHouse-ийн хувилбар
	Complete   bool              `json:"complete"`   // _errors.txt алга (бүх хүснэгт бүрэн нөөшлөгдсөн)
	Errors     []string          `json:"errors,omitempty"`
	Tables     []RestoreTable    `json:"tables"`
	Rows       uint64            `json:"rows"`
	Skipped    []string          `json:"skipped,omitempty"`    // backup-д байгаа ч одоогийн санд алга — алгасав
	Missing    []string          `json:"missing,omitempty"`    // санд байгаа ч backup-д алга — хоосон үлдэнэ
	Mismatches []RestoreMismatch `json:"mismatches,omitempty"` // оруулсан мөр manifest-ийн тоотой зөрсөн
	Duration   time.Duration     `json:"duration"`
}

// RestoreTable — нэг хүснэгтийн сэргээлт.
type RestoreTable struct {
	Name      string   `json:"name"`
	Rows      uint64   `json:"rows"`                // оруулсан мөр (jsonl-ийн мөр)
	Expected  int64    `json:"expected"`            // manifest-ийн мөр; -1 = manifest-д алга
	Defaulted []string `json:"defaulted,omitempty"` // backup-д байхгүй тул DEFAULT-аар бөглөгдсөн баганууд
	Ignored   []string `json:"ignored,omitempty"`   // одоогийн хүснэгтэд байхгүй тул алгассан түлхүүрүүд
}

// RestoreMismatch — manifest-д бичигдсэн ба бодитоор оруулсан мөрийн тоо зөрсөн хүснэгт.
type RestoreMismatch struct {
	Table    string `json:"table"`
	Expected int64  `json:"expected"`
	Restored uint64 `json:"restored"`
}
