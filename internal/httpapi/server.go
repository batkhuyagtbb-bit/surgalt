// Package httpapi нь HTTP давхарга: REST API, WebSocket чат, HTML хуудсууд.
package httpapi

import (
	"context"
	"errors"
	"html/template"
	"log/slog"
	"net"
	"net/http"
	"net/url"
	"runtime/debug"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"surgalt/internal/auth"
	"surgalt/internal/cache"
	"surgalt/internal/chat"
	"surgalt/internal/files"
	"surgalt/internal/khanbank"
	"surgalt/internal/mail"
	"surgalt/internal/meet"
	"surgalt/internal/oauth"
	"surgalt/internal/qpay"
	"surgalt/internal/ratelimit"
	"surgalt/internal/store"
	"surgalt/internal/verifymn"
)

type Config struct {
	PublicURL     string // жишээ нь https://surgalt.mn — QR болон OG холбоост
	WebhookSecret string
	DevPayments   bool // true бол /api/orders/{id}/dev-pay-ээр төлбөрийг дуурайна (демо)
	TrustProxy    bool // X-Real-IP / X-Forwarded-Proto-г итгэх эсэх (nginx ард)
	LogRequests   bool
	// AIKey — Anthropic API түлхүүр (ANTHROPIC_API_KEY): AI туслах багш; хоосон бол унтраалттай. AIModel — загвар (AI_MODEL).
	AIKey, AIModel string
	LoadFile       string  // ачааллын хяналтын бүртгэлийг хадгалах файл (хоосон бол зөвхөн санах ойд; loadmon.go)
	RateLimitRPS   float64 // IP тус бүрт; 0 бол хязгааргүй
	RateBurst      float64
	StorageFreeMB  int64         // багш бүрт үнэгүй багтаамж
	StoragePlans   []StoragePlan // худалдаж авах багцууд
	ContactEmail   string        // нууцлал, нөхцөлийн хуудсанд харагдах холбоо барих имэйл
	AdminEmails    []string      // чатын мэдүүлэг шийдвэрлэх хянагчид (жижиг үсгээр; moderation.go)
	Mail           mail.Sender   // нууц үг сэргээх имэйл (nil бол илгээхгүй; демо горимд холбоосыг логт гаргана)
	PayoutMin      int64         // багшийн орлого татах доод дүн (₮; 0 бол 1000)
	Bank           BankConfig    // Хаан банкаар (CGW) татах хүсэлтийг шилжүүлэх (bank.go)
	// ServiceFeePct — төлбөр бүрийн үнэ дээр нэмж авах үйлчилгээний хураамж (%, жишээ нь 1). Багшийн орлогод орохгүй.
	ServiceFeePct float64
	// PixabayKey — цагаан самбарын зураг хайлтад Pixabay (SafeSearch) ашиглах түлхүүр (хоосон бол Openverse + Wikimedia).
	PixabayKey string
	// TTS — тоглоомын лабораторийн монгол дуу хоолой (Azure Speech; tts.go). Түлхүүргүй бол унтраалттай.
	TTS TTSConfig
	// Хянагчийн самбар (admin.go): тусдаа зам ба нууц үгээр нэвтрэх (хоосон бол /admin, зөвхөн ADMIN_EMAILS).
	AdminPath     string
	AdminLogin    string
	AdminPassHash string // bcrypt

	// Хайлтын системд сайтаа баталгаажуулах код (Google Search Console, Bing Webmaster) — seo.go.
	GoogleSiteVerification, BingSiteVerification string
	// Facebook апп-ын ID (нийтийн утга): хуудсанд fb:app_id — Facebook-ийн хуваалцах шалгагч үүнийг шаарддаг.
	FacebookAppID string
	// CSPMode — Content-Security-Policy (csp.go): "" эсвэл "enforce" — хаана, "report" — зөвхөн мэдээлнэ, "off".
	CSPMode string
	// MinifyStatic — static JS/CSS-ийг minify хийж өгөх (minify.go).
	MinifyStatic bool
	// LabGuardOff — lab-sim-*.js-ийн хамгаалалтыг унтраах (LAB_GUARD=0; lab_guard.go).
	LabGuardOff bool
	// IntroDir — нүүрний танилцуулга видеоны (HD) хавтас дискэнд: /static/intro/<нэр> эндээс (хоосон бол зөвхөн embed).
	IntroDir string
	// AbcAudioDir — «Уншиж сурах» тоглоомын хүний дууны бичлэгийн хавтас (abc_audio.go); хоосон бол бичлэггүй.
	AbcAudioDir string
	// LabThumbDir — лабораторийн жагсаалтын дэлгэцийн зураг (lab_thumbs.go; tools/labdev/thumbs.js үүсгэнэ); хоосон бол зураггүй.
	LabThumbDir string
	// Өгөгдлийн сангийн автомат нөөшлөлтийн анхдагч хуваарь (backup.go; schedule.json байхгүй үед). 0 бол унтраана.
	BackupIntervalHours int // анхдагч 168 (7 хоног)
	BackupKeep          int // сүүлийн хэдийг үлдээх (анхдагч 7; 0 бол бүгдийг)
	// BackupUploadMax — хянагчийн хуулах нөөц ZIP-ийн дээд хэмжээ (байт; 0 бол files.BackupUploadMax = 2 GB).
	BackupUploadMax int64
	// BotGuard — хуулагч/хусуурдагч ботоос хамгаалалт (botguard.go). Тэг утга = унтраалттай; main.go BOTGUARD-оос асаана.
	BotGuard BotGuardConfig
}

type Server struct {
	// Давтах сануулга (review.go): сүүлд илгээсэн өдөр (процесс дотор; давхардлыг store.ClaimReviews хамгаална).
	reviewMu     sync.Mutex
	reviewDay    string
	backupMu     sync.Mutex    // нэг зэрэг нэг л нөөшлөлт (backup.go); сэргээлт ажлынхаа турш эзэмшинэ (restore.go)
	maint        maintenance   // засварын горим — сэргээлтийн үед (maintenance.go)
	bgMu         sync.RWMutex  // ард ажиллах давталтын алхам (RLock) ↔ сэргээлт (Lock) (maintenance.go)
	bgPauseWait  time.Duration // pauseBackground-ийн хүлээх дээд хугацаа
	rjob         restoreJob    // хянагчийн сэргээлтийн ажил, сүүлийн төлөв (restore.go)
	tokenFloor   atomic.Int64  // үүнээс өмнө (мс) олгосон нэвтрэлт хүчингүй — сэргээлтийн дараа (restore_guard.go)
	holdMem      atomic.Bool   // шилжүүлгийн зогсолт (дискэнд бичиж чадаагүй ч энэ процесст) (restore_guard.go)
	uploadMu     sync.Mutex    // нэг зэрэг нэг л нөөц хуулах (restore.go)
	diskFree     func() (uint64, bool)
	cfg          Config
	store        store.Store
	tokens       *auth.Signer
	hub          *chat.Hub
	files        *files.Store
	log          *slog.Logger
	tmpl         *template.Template
	limiter      *ratelimit.Limiter
	authLim      *ratelimit.Limiter // нэвтрэлт/бүртгэл/зочин токен — илүү чанга
	codeLim      *ratelimit.Limiter // сургалтын нууц үг таах оролдлого (course_code.go)
	reqLim       *ratelimit.Limiter // нээлгэх хүсэлт (хэрэглэгч тус бүрт; access_request.go)
	reqCourseLim *ratelimit.Limiter // нээлгэх хүсэлт (сургалт тус бүрт: олон бүртгэлээс нэг багшийг дарахгүй)
	grantLim     *ratelimit.Limiter // багш «Нээх» (багш тус бүрт; access_request.go)
	accessReqs   accessDedup        // нээлгэх хүсэлтийн 12 цагийн давхардал (access_request.go)
	chatLim      *ratelimit.Limiter // мессеж илгээх
	phoneLim     *ratelimit.Limiter // багшийн утасны дугаар нээх — дугаар хусуурдахаас сэргийлнэ
	resetLim     *ratelimit.Limiter // нэг имэйл рүү нууц үг сэргээх захидал (2 минутад 1 орчим)
	wipeLim      *ratelimit.Limiter // журнал: суралцагчийн өгөгдөл устгах (эзэмшигч тус бүрт; journal_meta.go)
	wipeSem      chan struct{}      // журнал: процесс дотор нэг удаад нэг устгал
	markLim      *ratelimit.Limiter // журнал: гар дүнгийн багц (багш тус бүрт секундэд 2, дараалан 120; journal_grades.go)
	markCells    *ratelimit.Limiter // журнал: өөрчилсөн нүдний хоногийн төсөв (багш тус бүрт; Reserve/Refund; journal_grades.go)
	jcfgLim      *ratelimit.Limiter // журнал: дүнгийн тохиргоо PUT ба dry_run (багш тус бүрт; journal_grades.go)
	capLim       *ratelimit.Limiter // captcha зураг (IP тутам)
	top          topCache           // нүүр хуудасны «Шилдэг багш нар» (top_teachers.go)
	topStu       topCache           // нүүр хуудасны «Идэвхтэй суралцагчид» (top_students.go)
	admLim       *ratelimit.Limiter // хянагчийн нууц үгээр нэвтрэх оролдлого (IP тус бүрт)
	boardLim     *ratelimit.Limiter // цагаан самбарын өөрчлөлт (хэрэглэгч тус бүрт; анги нэг IP-аас орж болно)
	boards       boardHub           // цагаан самбарын сессүүд (board.go)
	searchLim    *ratelimit.Limiter // самбарын зураг хайлт (хэрэглэгч тус бүрт)
	ai           *aiTutor           // AI туслах багш (ai_tutor.go); ANTHROPIC_API_KEY-гүй бол nil
	aiLim        *ratelimit.Limiter // AI туслах: суралцагч тус бүрт
	peerLim      *ratelimit.Limiter // бүлэг чатын харилцан үнэлгээ (үнэлэгч тус бүрт; peer_ratings.go)
	doneLim      *ratelimit.Limiter // «давтлаа» тэмдэг (хэрэглэгч тус бүрт; хэтэрвэл чимээгүй 204 — review_due.go)
	pushLim      *ratelimit.Limiter // гар утасны төхөөрөмж бүртгэх (хэрэглэгч тус бүрт; push_devices.go)
	peerAl       peerAlertDedup     // харилцан үнэлгээний анхааруулга: (сургалт, хүүхэд) бүрт өдөрт нэг (peer_ratings.go)
	imgs         imgSearch          // зураг хайлтын кэш, орчуулга (board_images.go)
	tts          *ttsService        // /api/tts — монгол дуу хоолой (tts.go)
	abc          *abcAudio          // «Уншиж сурах» тоглоомын хүний дууны бичлэг (abc_audio.go); nil — хавтасгүй
	thumbs       *labThumbs         // лабын дэлгэцийн зураг (lab_thumbs.go); nil — хавтасгүй
	hits         hitBuf             // сайтын хандалтын түр сан (admin.go)
	adm          adminCache         // хянагчийн самбарын агшин зураг
	load         *loadMon           // ачааллын хяналт (loadmon.go)
	sys          sysCache           // хянагчийн «Систем»: файлын сангийн хэмжээ (60 сек кэш)
	started      time.Time          // сервер асаасан мөч
	profiles     *cache.Cache[*Rendered[PublicProfile]]
	courses      *cache.Cache[*Rendered[PublicCourse]]
	qrs          *cache.Cache[[]byte]
	ogs          *cache.Cache[[]byte]            // профайлыг хуваалцах зураг (og.go)
	alive        *cache.Cache[int64]             // хэрэглэгч бүрийн «энэ цагаас өмнөх токен хүчингүй» (миллисекунд; account.go)
	planEnds     *cache.Cache[time.Time]         // багшийн системийн эрх дуусах хугацаа (plans.go)
	managed      *cache.Cache[[]TeacherRef]      // хэрэглэгчийн удирддаг байгууллагууд (org.go)
	clouds       *cache.Cache[*cloudAgg]         // үүлэн үгийн нэгтгэл (cloud.go): бүх суралцагч 2 секунд хуваалцана
	rosters      *cache.Cache[*roster]           // багшийн суралцагчид (roster.go), 60 секунд
	analyticsAgg *cache.Cache[*analyticsData]    // багшийн хяналтын нэгтгэл (analytics.go), 20 секунд
	journals     *cache.Cache[*journalAgg]       // сургалтын журнал (journal.go), 30 секунд
	jmarks       *cache.Cache[*journalMarks]     // журналын гар дүн (journal_grades.go), 30 секунд; бичихэд Delete
	grades       *cache.Cache[*gradeSet]         // журналын нийт дүн (grading.go): нэгтгэл, тохиргооны ver, гар дүнгийн gen-ээр
	jstats       *cache.Cache[*journalStatsMemo] // журналын хөлийн статистик (journal_view.go): нэгтгэл, ver, gen, шүүлтийн мөрөөр
	peers        *cache.Cache[*peerData]         // сургалтын харилцан үнэлгээ + үнэлэгчдийн баримт (peer_ratings.go), 25 секунд
	reviewDue    *cache.Cache[[]ReviewDue]       // хэрэглэгчийн давтах popup-ийн жагсаалт (review_due.go), 60 секунд
	blocks       *cache.Cache[*LessonBlock]      // суралцагч × хичээлийн хориг (blocks.go), 15 секунд
	dripOpen     *cache.Cache[bool]              // дараалсан нээлтээр нээгдсэн хичээл (service.go), 10 минут
	activeBase   *cache.Cache[int]               // сесс → тухайн хичээлийн бусад сессийн идэвхтэй секунд (activity.go), 2 минут
	cloudPush    cloudThrottle                   // үүлэн үгийн WebSocket түлхэлт (ws_topics.go)
	watch        watchBook                       // суралцагч одоо үзэж буй хичээл (presence.go)
	where        sync.Map                        // uid -> сайтын аль хэсэгт байгаа (presence.go)
	seen         presence                        // багшийн онлайн төлөв, сүүлд идэвхтэй байсан мөч (presence.go)
	smap         sitemapCache                    // /sitemap.xml (seo.go)
	notif        *notifier
	search       *searchIndex
	bg           *botGuard // хуулагч/хусуурдагч ботоос хамгаалалт (botguard.go)

	// OAuth нь Google/Microsoft/Facebook/Instagram нэвтрэлт (nil бол идэвхгүй).
	OAuth *oauth.Registry
	// Meet нь Google Meet автомат уулзалт (nil бол идэвхгүй).
	Meet *meet.Client
	// QPay нь QR төлбөр (nil бол идэвхгүй; DEV_PAYMENTS үед демо QR).
	QPay *qpay.Client
	// Khan нь Хаан банкны Corporate Gateway — багшийн орлогыг данс руу шилжүүлэх (nil бол гараар).
	Khan *khanbank.Client
	// Verify нь Verify.MN — утас баталгаажуулах, утсаар нууц үг сэргээх (nil бол идэвхгүй, утас асуухгүй).
	Verify   *verifymn.Client
	khanFrom struct {
		sync.Mutex
		acct string
	}

	// Publish нь шинэ мессежийг бусад серверүүдэд хүргэнэ.
	// nil бол зөвхөн локал hub (ClickHouse store нэг сервер хуулбартай ажилладаг).
	Publish func(store.Message)
	// PublishNotif нь мэдэгдлийг түгээнэ (change stream идэвхтэй бол nil).
	PublishNotif func(store.Notification)
	// Push нь мэдэгдлийг гар утсанд (FCM) илгээнэ (nil бол идэвхгүй; push_devices.go).
	Push Pusher
}

func New(cfg Config, st store.Store, tokens *auth.Signer, hub *chat.Hub, fstore *files.Store, log *slog.Logger) *Server {
	isNF := func(err error) bool { return errors.Is(err, store.ErrNotFound) }
	siteVerifyGoogle, siteVerifyBing = cfg.GoogleSiteVerification, cfg.BingSiteVerification
	siteURL, siteFBApp = strings.TrimRight(cfg.PublicURL, "/"), cfg.FacebookAppID
	s := &Server{
		cfg: cfg, store: st, tokens: tokens, hub: hub, files: fstore, log: log,
		tmpl:         parseTemplates(),
		limiter:      ratelimit.New(cfg.RateLimitRPS, cfg.RateBurst),
		authLim:      ratelimit.New(1, 10),
		codeLim:      ratelimit.New(1.0/30, 6),
		reqLim:       ratelimit.New(1.0/60, 5),
		reqCourseLim: ratelimit.New(30.0/3600, 30),
		grantLim:     ratelimit.New(0.5, 30),
		chatLim:      ratelimit.New(2, 10),
		phoneLim:     ratelimit.New(0.05, 8),
		resetLim:     ratelimit.New(1.0/120, 2),
		wipeLim:      ratelimit.New(1.0/60, 3),
		tts:          newTTS(cfg.TTS),
		abc:          newAbcAudio(cfg.AbcAudioDir),
		thumbs:       newLabThumbs(cfg.LabThumbDir),
		wipeSem:      make(chan struct{}, 1),
		markLim:      ratelimit.New(journalMarkRate, journalMarkBurst),
		markCells:    ratelimit.New(journalCellsPerDay/86400, journalCellsPerDay),
		jcfgLim:      ratelimit.New(journalCfgRate, journalCfgBurst),
		capLim:       ratelimit.New(0.5, 15),
		admLim:       ratelimit.New(1.0/30, 5),
		boardLim:     ratelimit.New(25, 100),
		searchLim:    ratelimit.New(0.5, 12),
		ai:           newAITutor(cfg.AIKey, cfg.AIModel),
		aiLim:        ratelimit.New(0.1, 8), // 10 секундэд нэг, дараалан 8 хүртэл
		peerLim:      ratelimit.New(0.1, 30),
		doneLim:      ratelimit.New(0.2, 10),
		pushLim:      ratelimit.New(pushRate, pushBurst),
		peers:        cache.New[*peerData](peerCacheTTL, 0, nil),
		reviewDue:    cache.New[[]ReviewDue](reviewDueTTL, 0, nil),
		profiles:     cache.New[*Rendered[PublicProfile]](30*time.Second, 5*time.Second, isNF),
		courses:      cache.New[*Rendered[PublicCourse]](30*time.Second, 5*time.Second, isNF),
		qrs:          cache.New[[]byte](time.Hour, 5*time.Second, isNF),
		ogs:          cache.New[[]byte](time.Hour, 5*time.Second, isNF),
		alive:        cache.New[int64](5*time.Minute, 5*time.Minute, isNF),
		planEnds:     cache.New[time.Time](time.Minute, 5*time.Second, isNF),
		managed:      cache.New[[]TeacherRef](2*time.Minute, 2*time.Minute, isNF),
		clouds:       cache.New[*cloudAgg](2*time.Second, 0, nil),
		rosters:      cache.New[*roster](time.Minute, 0, nil),
		analyticsAgg: cache.New[*analyticsData](20*time.Second, 0, nil),
		journals:     cache.New[*journalAgg](30*time.Second, 0, nil),
		jmarks:       cache.New[*journalMarks](30*time.Second, 0, nil),
		grades:       cache.New[*gradeSet](30*time.Second, 0, nil),
		jstats:       cache.New[*journalStatsMemo](20*time.Second, 0, nil),
		blocks:       cache.New[*LessonBlock](15*time.Second, 0, nil),
		dripOpen:     cache.New[bool](10*time.Minute, 0, nil),
		activeBase:   cache.New[int](2*time.Minute, 0, nil),
	}
	s.notif = newNotifier()
	s.started = time.Now()
	s.load = newLoadMon(cfg.LoadFile)
	s.search = &searchIndex{}
	mac := tokens.MAC
	hpMAC.Store(&mac) // урхины өдрийн токен (botguard.go)
	var bgHosts []string
	if u, err := url.Parse(cfg.PublicURL); err == nil && u.Host != "" {
		bgHosts = append(bgHosts, u.Host)
	}
	s.bg = newBotGuard(cfg.BotGuard, log, bgDeps{
		// /api-д хоригоос чөлөөлөх: хүчинтэй, зочин биш, устгагдаагүй хэрэглэгч (liveUser — кэштэй; зөвхөн хоригтой үед дуудна).
		userTok: func(r *http.Request, tok string) bool {
			c, err := s.tokens.Verify(tok)
			return err == nil && !c.IsGuest() && s.liveUser(r.Context(), c.UID, c.Iat)
		},
		mac: tokens.MAC, adminOK: s.adminCookieOK, adminPath: s.adminPath(), https: s.isHTTPS, hosts: bgHosts,
	})
	s.Publish, s.PublishNotif = hub.Deliver, hub.Notify
	s.maint.cur.Store(newMaintGen())
	s.maint.drainGrace, s.maint.drainHard, s.bgPauseWait = defDrainGrace, defDrainHard, defBgPauseWait
	if fstore != nil {
		s.diskFree = fstore.BackupsFree
	}
	s.initRestoreStatus()
	s.loadSessionFloor()
	return s
}

// Background нь кэш болон хязгаарлагчийн цэвэрлэгээг эхлүүлнэ.
func (s *Server) Background(ctx context.Context) {
	go s.profiles.Janitor(ctx, time.Minute)
	go s.courses.Janitor(ctx, time.Minute)
	go s.qrs.Janitor(ctx, 10*time.Minute)
	go s.alive.Janitor(ctx, 10*time.Minute)
	go s.planEnds.Janitor(ctx, 10*time.Minute)
	go s.managed.Janitor(ctx, 10*time.Minute)
	go s.clouds.Janitor(ctx, time.Minute)
	go s.rosters.Janitor(ctx, time.Minute)
	go s.analyticsAgg.Janitor(ctx, time.Minute)
	go s.journals.Janitor(ctx, time.Minute)
	go s.jmarks.Janitor(ctx, time.Minute)
	go s.grades.Janitor(ctx, time.Minute)
	go s.jstats.Janitor(ctx, time.Minute)
	go s.blocks.Janitor(ctx, time.Minute)
	go s.dripOpen.Janitor(ctx, 5*time.Minute)
	go s.activeBase.Janitor(ctx, time.Minute)
	go s.limiter.Janitor(ctx)
	go s.authLim.Janitor(ctx)
	go s.codeLim.Janitor(ctx)
	go s.reqLim.Janitor(ctx)
	go s.reqCourseLim.Janitor(ctx)
	go s.grantLim.Janitor(ctx)
	go s.chatLim.Janitor(ctx)
	go s.phoneLim.Janitor(ctx)
	go s.resetLim.Janitor(ctx)
	go s.wipeLim.Janitor(ctx)
	go s.tts.lim.Janitor(ctx)
	go s.markLim.Janitor(ctx)
	go s.markCells.Janitor(ctx)
	go s.jcfgLim.Janitor(ctx)
	go s.capLim.Janitor(ctx)
	go s.admLim.Janitor(ctx)
	go s.boardLim.Janitor(ctx)
	go s.searchLim.Janitor(ctx)
	go s.peerLim.Janitor(ctx)
	go s.aiLim.Janitor(ctx)
	go s.doneLim.Janitor(ctx)
	go s.pushLim.Janitor(ctx)
	go s.bg.janitor(ctx)
	go s.bg.friendly.Janitor(ctx)
	go s.bg.issueLim.Janitor(ctx)
	go s.peers.Janitor(ctx, time.Minute)
	go s.reviewDue.Janitor(ctx, time.Minute)
	go s.boardLoop(ctx)
	go s.hitLoop(ctx)
	go s.backupLoop(ctx)
	go s.notifyLoop(ctx)
	go s.payoutLoop(ctx)
	go s.planLoop(ctx)
	go s.reviewLoop(ctx)
	go s.loadLoop(ctx)
	go s.warmUp(ctx)
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"ok": true, "ws_connections": s.hub.Connections()})
	})

	// Нэвтрэлт
	mux.HandleFunc("POST /api/auth/register", s.handleRegister)
	mux.HandleFunc("POST /api/auth/login", s.handleLogin)
	mux.HandleFunc("GET /api/auth/providers", s.handleProviders)
	mux.HandleFunc("GET /auth/{provider}/start", s.handleOAuthStart)
	mux.HandleFunc("GET /auth/{provider}/callback", s.handleOAuthCallback)
	mux.HandleFunc("POST /auth/facebook/data-deletion", s.handleFBDataDeletion)

	// Өөрийн мэдээлэл
	mux.HandleFunc("GET /api/me", s.handleMe)
	mux.HandleFunc("GET /api/me/home", s.handleHome)
	mux.HandleFunc("GET /api/me/gifts", s.handleGifts)          // системийн бэлэг: зоос, бэлгийн хайрцаг, амьтдын цуглуулга
	mux.HandleFunc("POST /api/me/gifts/open", s.handleGiftOpen) // зоосоор хайрцаг нээх
	mux.HandleFunc("GET /api/me/profile/insights", s.handleProfileInsights)
	mux.HandleFunc("PUT /api/me/profile", s.handleUpdateProfile)
	mux.HandleFunc("PUT /api/me/name", s.handleUpdateName)
	mux.HandleFunc("PUT /api/me/cover-pos", s.handleCoverPos)
	mux.HandleFunc("POST /api/me/consent", s.handleConsent)
	mux.HandleFunc("POST /api/auth/forgot", s.handleForgot)
	mux.HandleFunc("GET /api/auth/captcha", s.handleCaptcha)
	mux.HandleFunc("GET /api/auth/recovery", s.handleRecovery)
	mux.HandleFunc("POST /api/auth/forgot/phone", s.handleForgotPhone)
	mux.HandleFunc("POST /api/auth/forgot/phone/check", s.handleForgotPhoneCheck)
	mux.HandleFunc("PUT /api/me/phone", s.handleMyPhoneSave)
	mux.HandleFunc("POST /api/me/phone/verify", s.handleMyPhoneStart)
	mux.HandleFunc("POST /api/me/phone/check", s.handleMyPhoneCheck)
	mux.HandleFunc("GET /api/verify/callback", s.handleVerifyCallback)
	mux.HandleFunc("POST /api/auth/reset", s.handleReset)
	mux.HandleFunc("GET /reset", s.pageStatic("reset"))
	mux.HandleFunc("GET /api/me/export", s.handleExport)
	mux.HandleFunc("POST /api/me/delete", s.handleDeleteAccount)
	mux.HandleFunc("PUT /api/me/username", s.handleUpdateUsername)
	mux.HandleFunc("GET /api/me/courses", s.handleMyCourses)
	mux.HandleFunc("GET /api/me/courses/{id}", s.handleMyCourse)
	mux.HandleFunc("GET /api/me/enrollments", s.handleMyEnrollments)
	mux.HandleFunc("GET /api/me/sales", s.handleMySales)
	mux.HandleFunc("GET /api/me/students", s.handleMyStudents)
	mux.HandleFunc("GET /api/me/courses/{id}/students", s.handleCourseStudents)
	mux.HandleFunc("GET /api/me/courses/{id}/journal", s.handleCourseJournal)
	// Журнал (journal_meta.go): багшийн өгсөн нэр, бүлэг, архив; архивласан суралцагчийн өгөгдлийг устгах (эзэмшигч).
	mux.HandleFunc("PUT /api/me/courses/{id}/journal/students/{uid}", s.handleJournalStudent)
	mux.HandleFunc("PUT /api/me/courses/{id}/journal/groups", s.handleJournalGroups)
	mux.HandleFunc("POST /api/me/courses/{id}/journal/students/{uid}/reset", s.handleJournalReset)
	// Ухаалаг журнал (journal_grades.go): дүнгийн тохиргоо (баганууд, жин, «Нэгдсэн хувь»), гар дүн/тэмдэг.
	mux.HandleFunc("PUT /api/me/courses/{id}/journal/config", s.handleJournalConfig)
	mux.HandleFunc("POST /api/me/courses/{id}/journal/marks", s.handleJournalMarks)
	// Платформын хэмжүүр (measure.go): багшид нэг суралцагчийн «Бүрэн хэмжилт».
	mux.HandleFunc("GET /api/me/courses/{id}/journal/students/{uid}/measure", s.handleJournalMeasure)
	mux.HandleFunc("POST /api/me/students/{uid}/chat", s.handleStudentChat)
	mux.HandleFunc("GET /api/me/conversations", s.handleMyConversations)
	mux.HandleFunc("GET /api/me/notifications", s.handleNotifications)
	mux.HandleFunc("POST /api/me/notifications/read", s.handleNotificationsRead)
	// Гар утасны апп-ын FCM токен (push_devices.go): мэдэгдэл апп хаалттай үед ч утсанд очно.
	mux.HandleFunc("POST /api/me/push-devices", s.handlePushDeviceAdd)
	mux.HandleFunc("DELETE /api/me/push-devices", s.handlePushDeviceDelete)

	// Сургалт
	mux.HandleFunc("POST /api/courses", s.handleCreateCourse)
	mux.HandleFunc("PUT /api/courses/{id}", s.handleUpdateCourse)
	mux.HandleFunc("POST /api/courses/{id}/lessons", s.handleCreateLesson)
	mux.HandleFunc("GET /api/courses/{id}", s.handlePublicCourse)
	mux.HandleFunc("GET /api/courses/{id}/access", s.handleCourseAccess)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}", s.handleGetLesson)
	mux.HandleFunc("POST /api/courses/{id}/enroll", s.handleEnroll)
	mux.HandleFunc("PUT /api/courses/{id}/lessons/{lid}", s.handleUpdateLesson)
	mux.HandleFunc("DELETE /api/courses/{id}", s.handleDeleteCourse)
	mux.HandleFunc("POST /api/courses/{id}/teachers", s.handleAddCourseTeacher)
	mux.HandleFunc("DELETE /api/courses/{id}/teachers/{uid}", s.handleRemoveCourseTeacher)
	mux.HandleFunc("DELETE /api/courses/{id}/lessons/{lid}", s.handleDeleteLesson)
	mux.HandleFunc("PUT /api/courses/{id}/lessons/{lid}/visibility", s.handleLessonVisibility)
	mux.HandleFunc("PUT /api/courses/{id}/section-visibility", s.handleSectionVisibility)
	// Багш хооронд хуваалцах (lesson_share.go): сургалт/хичээлийг имэйлээр — харах, хадгалах | хамт хөгжүүлэх.
	mux.HandleFunc("POST /api/courses/{id}/share", s.handleShareCourse)
	mux.HandleFunc("GET /api/courses/{id}/shares", s.handleCourseShares)
	mux.HandleFunc("DELETE /api/courses/{id}/shares/{sid}", s.handleDeleteShare)
	mux.HandleFunc("GET /api/me/shared", s.handleMyShared)
	mux.HandleFunc("GET /api/me/shared/{sid}", s.handleSharedView)
	mux.HandleFunc("POST /api/me/shared/{sid}/save", s.handleSharedSave)
	mux.HandleFunc("PUT /api/courses/{id}/lesson-order", s.handleReorderLessons)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/buy", s.handleBuyLesson)
	mux.HandleFunc("POST /api/courses/{id}/unlock", s.handleUnlockCourse)
	mux.HandleFunc("POST /api/courses/{id}/access-request", s.handleAccessRequest)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/complete", s.handleCompleteLesson)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/quiz/{bid}", s.handleAnswerQuiz)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/watched/{bid}", s.handleVideoWatched)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/reflect", s.handleSaveReflection)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}/highlights", s.handleGetHighlights)
	mux.HandleFunc("PUT /api/courses/{id}/lessons/{lid}/highlights", s.handleSetHighlights)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}/cloud/{bid}", s.handleGetCloud)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/cloud/{bid}", s.handleSendCloud)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}/board/{bid}", s.handleGetBoard)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/board/{bid}/ops", s.handleBoardOps)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/board/{bid}/presence", s.handleBoardPresence)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/board/{bid}/state", s.handleBoardState)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/board/{bid}/image", s.handleBoardImage)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/board/{bid}/fetch", s.handleBoardFetch)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}/board/{bid}/chat", s.handleBoardChat)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/board/{bid}/chat", s.handleBoardChatPost)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/board/{bid}/voice", s.handleBoardVoice)
	mux.HandleFunc("GET /board-img/{lid}/{name}", s.handleBoardImg)
	mux.HandleFunc("GET /api/board/images", s.handleBoardImages)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/progress/{bid}", s.handleVideoProgress)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}/discussion", s.handleDiscussion)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/discussion", s.handleAddComment)
	mux.HandleFunc("DELETE /api/courses/{id}/lessons/{lid}/discussion/{cid}", s.handleDeleteComment)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/like", s.handleLike)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}/assignment", s.handleAssignmentInfo)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/submit", s.handleSubmit)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}/submissions", s.handleSubmissions)
	mux.HandleFunc("PUT /api/courses/{id}/lessons/{lid}/submissions/{uid}", s.handleGrade)
	// Даалгаврыг бие биенээр үнэлүүлэх (peer_review.go): хариугаа илгээсэн суралцагч ангийн найзынхаа хариуг нэргүй үнэлнэ.
	// AI туслах багш (ai_tutor.go): хичээлийн агуулга дээр тулгуурлан суралцагчийн асуултад хариулна.
	mux.HandleFunc("GET /api/tutor", s.handleTutorInfo)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/tutor", s.handleTutor)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}/peer-review", s.handlePeerReviews)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/peer-review/{key}", s.handlePeerReview)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/late-pay", s.handleLatePay)
	mux.HandleFunc("GET /api/courses/{id}/lessons/{lid}/exam", s.handleExamInfo)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/exam/start", s.handleExamStart)
	mux.HandleFunc("POST /api/courses/{id}/lessons/{lid}/exam/submit", s.handleExamSubmit)
	mux.HandleFunc("POST /api/activity/start", s.handleActivityStart)
	mux.HandleFunc("POST /api/activity/beat", s.handleActivityBeat)
	mux.HandleFunc("POST /api/me/students/{uid}/remind", s.handleRemindStudent)
	mux.HandleFunc("POST /api/me/students/{uid}/unblock", s.handleUnblockStudent)
	mux.HandleFunc("POST /api/me/students/{uid}/grant", s.handleGrantAccess)
	mux.HandleFunc("GET /api/me/analytics", s.handleAnalytics)
	mux.HandleFunc("GET /api/me/analytics/students/{uid}", s.handleStudentAnalytics)
	mux.HandleFunc("GET /api/me/analytics/export", s.handleAnalyticsExport)
	mux.HandleFunc("GET /api/me/analytics/events", s.handleAnalyticsEvents)
	mux.HandleFunc("GET /api/quiz-template.xlsx", s.handleQuizTemplate)
	mux.HandleFunc("GET /api/search", s.handleSearch)
	mux.HandleFunc("GET /api/me/books", s.handleMyBooks)
	mux.HandleFunc("POST /api/me/books", s.handleCreateBook)
	mux.HandleFunc("PUT /api/me/books/{id}", s.handleUpdateBook)
	mux.HandleFunc("DELETE /api/me/books/{id}", s.handleDeleteBook)
	mux.HandleFunc("POST /api/me/books/{id}/pages/{n}", s.handleUploadBookPage)
	mux.HandleFunc("POST /api/me/books/{id}/pages-done", s.handleBookPagesDone)
	mux.HandleFunc("GET /api/me/book-events", s.handleBookEvents)
	mux.HandleFunc("GET /api/books/{id}", s.handleBook)
	mux.HandleFunc("GET /api/books/{id}/pages/{n}", s.handleBookPage)
	mux.HandleFunc("GET /api/books/{id}/cover", s.handleBookCover)
	mux.HandleFunc("POST /api/books/{id}/buy", s.handleBuyBook)
	mux.HandleFunc("GET /api/books/{id}/download", s.handleBookDownload)
	mux.HandleFunc("POST /api/books/{id}/interest", s.handleBookInterest)
	mux.HandleFunc("GET /api/me/notes", s.handleMyNotes)
	mux.HandleFunc("POST /api/me/story-view", s.handleStoryView)
	mux.HandleFunc("GET /api/me/courses/{id}/notes-stats", s.handleNotesStats)
	mux.HandleFunc("POST /api/me/note-images", s.handleNoteImage)
	mux.HandleFunc("GET /note-img/{uid}/{name}", s.handleNoteImg)
	mux.HandleFunc("GET /api/books/{id}/notes", s.handleGetBookNotes)
	mux.HandleFunc("PUT /api/books/{id}/notes", s.handleSetBookNotes)
	mux.HandleFunc("POST /api/me/quiz-import", s.handleQuizImport)

	// Төлбөр
	mux.HandleFunc("GET /api/orders/{id}", s.handleGetOrder)
	mux.HandleFunc("POST /api/orders/{id}/dev-pay", s.handleDevPay)
	mux.HandleFunc("POST /api/payments/webhook", s.handlePaymentWebhook)
	mux.HandleFunc("GET /api/payments/qpay", s.handleQPayCallback)
	mux.HandleFunc("POST /api/payments/qpay", s.handleQPayCallback)
	mux.HandleFunc("GET /pay/{id}", s.handlePayPage)
	// Багшийн данс: орлого татах, статистик (payouts.go)
	mux.HandleFunc("GET /api/me/payout", s.handleMyPayout)
	mux.HandleFunc("PUT /api/me/payout/account", s.handleSetPayoutAccount)
	mux.HandleFunc("POST /api/me/payout/withdraw", s.handleWithdraw)
	mux.HandleFunc("GET /api/me/earnings", s.handleMyEarnings)
	mux.HandleFunc("GET /api/admin/payouts", s.handleAdminPayouts)
	mux.HandleFunc("POST /api/admin/payouts/{id}", s.handleAdminPayout)
	mux.HandleFunc("POST /api/admin/payouts/{id}/send", s.handleAdminPayoutSend)
	mux.HandleFunc("GET /api/admin/payouts/{id}/holder", s.handleAdminPayoutHolder)
	mux.HandleFunc("GET /api/admin/bank", s.handleAdminBank)

	// Багшийн файлын сан (багш бүр тусдаа хавтастай)
	mux.HandleFunc("POST /api/me/files", s.handleUpload)
	mux.HandleFunc("GET /api/me/files", s.handleListFiles)
	mux.HandleFunc("GET /api/me/files/usage", s.handleFileUsage)
	mux.HandleFunc("DELETE /api/me/files/{visibility}/{name}", s.handleDeleteFile)
	mux.HandleFunc("GET /files/{teacher}/{visibility}/{name}", s.handleServeFile)
	mux.HandleFunc("GET /api/media/{ticket}/{name}", s.handleMedia)
	mux.HandleFunc("GET /api/storage/plans", s.handleStoragePlans)
	mux.HandleFunc("GET /api/me/storage", s.handleMyStorage)
	mux.HandleFunc("POST /api/me/storage/purchase", s.handleBuyStorage)
	mux.HandleFunc("GET /api/plans", s.handlePlans)
	mux.HandleFunc("GET /api/me/plan", s.handleMyPlan)
	mux.HandleFunc("POST /api/me/plan/purchase", s.handleBuyPlan)
	mux.HandleFunc("GET /api/me/org", s.handleMyOrg)
	mux.HandleFunc("GET /api/me/orgs", s.handleMyOrgs)
	mux.HandleFunc("POST /api/me/orgs/{id}/switch", s.handleSwitchOrg)
	mux.HandleFunc("PUT /api/me/org/programs", s.handleOrgPrograms)

	// Google Meet
	mux.HandleFunc("POST /api/me/meet/connect", s.handleMeetConnect)
	mux.HandleFunc("DELETE /api/me/meet", s.handleMeetDisconnect)
	mux.HandleFunc("GET /auth/google-meet/callback", s.handleMeetCallback)
	mux.HandleFunc("GET /api/me/meetings", s.handleMyMeetings)
	mux.HandleFunc("POST /api/me/meetings", s.handleCreateMeeting)
	mux.HandleFunc("PUT /api/me/meetings/{id}", s.handleMeetingPrice)
	mux.HandleFunc("POST /api/meetings/{id}/buy", s.handleBuyMeeting)
	mux.HandleFunc("GET /api/courses/{id}/meetings", s.handleCourseMeetings)
	mux.HandleFunc("POST /api/chat/{id}/meet", s.handleChatMeet)

	// Нээлттэй профайл
	mux.HandleFunc("GET /api/teachers/{username}", s.handlePublicProfile)
	mux.HandleFunc("POST /api/teachers/{username}/phone", s.handleRevealPhone)
	// Цаг захиалга: багшийн календарь ба захиалга
	mux.HandleFunc("GET /api/teachers/{username}/slots", s.handleTeacherSlots)
	mux.HandleFunc("POST /api/slots/{id}/book", s.handleBookSlot)
	mux.HandleFunc("GET /api/me/slots", s.handleMySlots)
	mux.HandleFunc("POST /api/me/slots", s.handleAddSlots)
	mux.HandleFunc("DELETE /api/me/slots/{id}", s.handleDeleteSlot)
	mux.HandleFunc("GET /api/me/bookings", s.handleMyBookings)
	mux.HandleFunc("PUT /api/me/slots/{id}/meet", s.handleSlotMeet)
	mux.HandleFunc("POST /api/me/slots/cancel", s.handleCancelSlots)
	mux.HandleFunc("POST /api/views", s.handleTrackView)
	mux.HandleFunc("POST /api/views/{id}/end", s.handleVisitEnd)
	mux.HandleFunc("GET /api/me/visits", s.handleMyVisits)
	mux.HandleFunc("GET /t/{username}/qr.png", s.handleQR)
	mux.HandleFunc("GET /t/{username}/og.jpg", s.handleProfileOG)
	mux.HandleFunc("GET /og.jpg", s.handleSiteOG)
	mux.HandleFunc("GET /api/top-teachers", s.handleTopTeachers)
	mux.HandleFunc("GET /api/top-students", s.handleTopStudents)
	mux.HandleFunc("PUT /api/me/rank-hidden", s.handleRankHidden)

	// Чат
	mux.HandleFunc("POST /api/teachers/{username}/chat", s.handleStartChat)
	mux.HandleFunc("GET /api/teachers/{username}/presence", s.handleTeacherPresence)
	mux.HandleFunc("GET /api/me/presence", s.handleMyPresence)
	mux.HandleFunc("POST /api/me/where", s.handleMyWhere)
	mux.HandleFunc("DELETE /api/chat/{id}", s.handleHideChat)
	mux.HandleFunc("POST /api/courses/{id}/chat", s.handleCourseChat)
	// Бүлэг чатын харилцан үнэлгээ (peer_ratings.go): суралцагчид дундаж л, хэн хэдийг өгсөн нь зөвхөн багшид.
	mux.HandleFunc("GET /api/courses/{id}/peer-ratings", s.handlePeerRatings)
	mux.HandleFunc("PUT /api/courses/{id}/peer-ratings/{uid}", s.handleRatePeer)
	mux.HandleFunc("DELETE /api/courses/{id}/peer-ratings/{uid}", s.handleDeletePeerRating)
	// Суралцагчийн өөрийн хэмжилт: хамтын ажиллагааны карт (нууцлалтай), өөрийн 8 хэмжүүр (measure.go).
	mux.HandleFunc("GET /api/courses/{id}/my-measure", s.handleMyMeasure)
	// Мартах муруйн давтах popup (review_due.go).
	mux.HandleFunc("GET /api/me/reviews/due", s.handleReviewsDue)
	mux.HandleFunc("POST /api/me/reviews/{lid}/done", s.handleReviewDone)
	mux.HandleFunc("GET /api/chat/{id}/messages", s.handleListMessages)
	mux.HandleFunc("POST /api/chat/{id}/messages", s.handleSendMessage)
	mux.HandleFunc("PUT /api/chat/{id}/messages/{mid}", s.handleEditMessage)
	mux.HandleFunc("DELETE /api/chat/{id}/messages/{mid}", s.handleDeleteMessage)
	mux.HandleFunc("POST /api/chat/{id}/react", s.handleReact)
	mux.HandleFunc("POST /api/chat/{id}/read", s.handleRead)
	mux.HandleFunc("POST /api/chat/{id}/typing", s.handleTyping)
	mux.HandleFunc("POST /api/chat/{id}/upload", s.handleChatUpload)
	mux.HandleFunc("POST /api/chat/{id}/report", s.handleReport)
	mux.HandleFunc("POST /api/chat/{id}/block", s.handleBlock)
	mux.HandleFunc("DELETE /api/chat/{id}/block", s.handleBlock)
	// Хянагчийн самбар: зөвхөн ADMIN_PATH-аар (тохируулсан бол /admin нээгдэхгүй).
	mux.HandleFunc("GET "+s.adminPath(), s.pageAdmin)
	mux.HandleFunc("POST /api/admin/login", s.handleAdminLogin)
	mux.HandleFunc("POST /api/admin/logout", s.handleAdminLogout)
	mux.HandleFunc("GET /api/admin/me", s.handleAdminMe)
	mux.HandleFunc("GET /api/admin/overview", s.handleAdminOverview)
	mux.HandleFunc("GET /api/admin/teachers", s.handleAdminTeachers)
	mux.HandleFunc("GET /api/admin/teachers/{id}", s.handleAdminTeacher)
	mux.HandleFunc("POST /api/admin/teachers/{id}/plan", s.handleAdminGrantPlan)
	// Байгууллага (org.go): хянагч үүсгэж, шимтгэл, файлын санг тогтооно.
	mux.HandleFunc("GET /api/admin/orgs", s.handleAdminOrgs)
	mux.HandleFunc("POST /api/admin/orgs", s.handleAdminCreateOrg)
	mux.HandleFunc("PUT /api/admin/orgs/{id}", s.handleAdminUpdateOrg)
	mux.HandleFunc("DELETE /api/admin/orgs/{id}", s.handleAdminDeleteOrg)
	mux.HandleFunc("POST /api/admin/orgs/{id}/managers", s.handleAdminOrgManager)
	mux.HandleFunc("DELETE /api/admin/orgs/{id}/managers/{uid}", s.handleAdminOrgManager)
	mux.HandleFunc("GET /api/admin/users", s.handleAdminUserSearch)
	mux.HandleFunc("GET /api/admin/transactions", s.handleAdminTransactions)
	mux.HandleFunc("GET /api/admin/finance", s.handleAdminFinance)
	mux.HandleFunc("GET /api/admin/system", s.handleAdminSystem)
	mux.HandleFunc("GET /api/admin/load", s.handleAdminLoad)
	// Хуулагч/хусуурдагч ботын хоригууд (botguard.go)
	mux.HandleFunc("GET /api/admin/botguard", s.handleAdminBotGuard)
	mux.HandleFunc("GET /api/admin/labs", s.handleAdminLabs) // лабораторийн хандалт (lab_stats.go)
	mux.HandleFunc("DELETE /api/admin/botguard/bans/{ip}", s.handleAdminBotGuardUnban)
	mux.HandleFunc("POST /api/admin/load/reset", s.handleAdminLoadReset)
	// Өгөгдлийн сангийн нөөц хувилбар (backup.go)
	mux.HandleFunc("GET /api/admin/backups", s.handleAdminBackups)
	mux.HandleFunc("POST /api/admin/backups", s.handleAdminCreateBackup)
	mux.HandleFunc("PUT /api/admin/backups/schedule", s.handleAdminBackupSchedule)
	mux.HandleFunc("GET /api/admin/backups/{name}", s.handleAdminBackupDownload)
	mux.HandleFunc("DELETE /api/admin/backups/{name}", s.handleAdminBackupDelete)
	// Нөөцөөс бүрэн сэргээх, ZIP хуулах (restore.go; засварын горим — maintenance.go)
	mux.HandleFunc("GET /api/admin/backups/restore-status", s.handleAdminRestoreStatus)
	mux.HandleFunc("POST /api/admin/backups/upload", s.handleAdminBackupUpload)
	mux.HandleFunc("POST /api/admin/backups/{name}/restore", s.handleAdminRestore)
	mux.HandleFunc("POST /api/admin/payout-hold/release", s.handleAdminPayoutHoldRelease)
	mux.HandleFunc("POST /api/admin/expenses", s.handleAdminAddExpense)
	mux.HandleFunc("DELETE /api/admin/expenses/{id}", s.handleAdminDeleteExpense)
	mux.HandleFunc("POST /api/hit", s.handleHit)
	mux.HandleFunc("GET /api/admin/reports", s.handleAdminReports)
	mux.HandleFunc("POST /api/admin/reports/{id}/resolve", s.handleAdminResolve)
	mux.HandleFunc("GET /api/me/classmates", s.handleClassmates)
	mux.HandleFunc("POST /api/me/dm/{uid}", s.handleStartDM)
	mux.HandleFunc("POST /api/me/teams", s.handleCreateTeam)
	mux.HandleFunc("GET /api/chat/ws", s.handleWS)

	// Хуудсууд
	mux.HandleFunc("GET /{$}", s.pageHome)
	mux.HandleFunc("GET /robots.txt", s.handleRobots)
	mux.HandleFunc("GET /sitemap.xml", s.handleSitemap)
	// SEO: AI хайлтад зориулсан танилцуулга, сургалтын каталог (seo_catalog.go), сайтын дүрс, лого (favicon.go).
	mux.HandleFunc("GET /llms.txt", s.handleLLMs)
	mux.HandleFunc("GET /courses", s.pageCourses)
	mux.HandleFunc("GET /favicon.ico", s.handleSiteIcon)
	mux.HandleFunc("GET /apple-touch-icon.png", s.handleSiteIcon)
	mux.HandleFunc("GET /logo.png", s.handleSiteIcon)
	mux.HandleFunc("GET /t/{username}", s.pageProfile)
	mux.HandleFunc("GET /c/{id}", s.pageCourse)
	mux.HandleFunc("GET /c/{id}/qr.png", s.handleCourseQR) // сургалтын QR (course_share.go)
	mux.HandleFunc("GET /c/{id}/og.jpg", s.handleCourseOG) // сургалтыг хуваалцах зураг
	mux.HandleFunc("GET /b/{id}", s.pageBook)
	mux.HandleFunc("GET /login", s.pageStatic("login"))
	mux.HandleFunc("GET /privacy", s.pageStatic("privacy"))
	mux.HandleFunc("GET /intro2", s.pageIntro)
	// «Систем хэрхэн ажилладаг вэ?» — 3D тайлбар (static/ar.html + ar.js, inline скриптгүй).
	mux.HandleFunc("GET /ar", s.pageAR)
	mux.HandleFunc("GET /ar.html", permRedirect("/ar")) // давхардсан хаяг → гол хаяг руу 301
	// «Хамтын ажиллагааны лаборатори» — виртуал 3D лаборатори (static/lab.html + lab.js; мобайл апп WebView-ээр нээнэ).
	mux.HandleFunc("GET /lab", s.pageLab)
	// Салбар бүрийн тусдаа хуудас (/lab/phys …) ба лабын дэлгэцийн зураг (lab_thumbs.go).
	mux.HandleFunc("GET /lab/{cat}", s.pageLabCat)
	mux.HandleFunc("GET /lab/{cat}/{lab}", s.pageLabItem) // лабын хуваалцах хаяг (lab_og.go)
	mux.HandleFunc("GET /lab-og/{name}", s.handleLabOG)   // лаб, салбарын хуваалцах зураг
	mux.HandleFunc("GET /lab-thumb/{name}", s.handleLabThumb)
	mux.HandleFunc("GET /api/lab/thumbs", s.handleLabThumbs)
	// «Тоглоомын лаборатори» (GameLab) — хүүхдэд зориулсан 3D сургалтын тоглоом (lab.js-ийн GAME салбарууд).
	mux.HandleFunc("GET /gamelab", s.pageGameLab)
	// Тоглоомын лабораторийн монгол дуу хоолой (Azure Speech → mp3 кэш; tts.go).
	mux.HandleFunc("GET /api/tts", s.handleTTS)
	mux.HandleFunc("GET /terms", s.pageStatic("terms"))
	mux.HandleFunc("GET /data-deletion", s.pageDataDeletion)
	// /me — нэвтэрсэн хүний өөрийн хуудас руу шилжүүлнэ (багш: /t/<нэр>, суралцагч: /). Хуучин /studio холбоос ч мөн.
	mux.HandleFunc("GET /me", s.pageStatic("me"))
	mux.HandleFunc("GET /studio", s.pageStatic("me"))
	var labOK func(*http.Request) bool
	if !s.cfg.LabGuardOff {
		labOK = s.labSimAllowed
	}
	mux.Handle("GET /static/", staticHandler(s.cfg.MinifyStatic, s.cfg.IntroDir, s.log, labOK))
	// Лабын хөдөлгүүрийн түлхүүр cookie (lab_guard.go).
	mux.HandleFunc("POST /api/lab/k", s.handleLabKey)
	// «Уншиж сурах» тоглоомын хүний дууны бичлэг (abc_audio.go).
	mux.HandleFunc("GET /api/abc/clips", s.handleAbcClips)
	mux.HandleFunc("GET /abc-audio/{name}", s.handleAbcAudioFile)
	mux.HandleFunc("PUT /api/admin/abc/clips/{k}", s.handleAdminAbcClip)
	mux.HandleFunc("DELETE /api/admin/abc/clips/{k}", s.handleAdminAbcClip)
	mux.HandleFunc("GET /embed-frame", s.pageEmbedFrame)
	mux.HandleFunc("POST /api/csp-report", s.handleCSPReport)

	return s.learnMW(s.loadMW(mux, s.recoverMW(s.logMW(s.botMW(s.limitMW(s.maintMW(s.cspMW(compressMW(s.notFoundMW(mux))))))))))
}

// ---- middleware ----

func (s *Server) recoverMW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if v := recover(); v != nil {
				if v == http.ErrAbortHandler {
					panic(v)
				}
				s.log.Error("panic", "err", v, "path", r.URL.Path, "stack", string(debug.Stack()))
				writeErr(w, http.StatusInternalServerError, "системд алдаа гарлаа — түр хүлээгээд дахин оролдоно уу")
			}
		}()
		next.ServeHTTP(w, r)
	})
}

type statusWriter struct {
	http.ResponseWriter
	status int
}

func (w *statusWriter) WriteHeader(code int)        { w.status = code; w.ResponseWriter.WriteHeader(code) }
func (w *statusWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }

func (s *Server) logMW(next http.Handler) http.Handler {
	if !s.cfg.LogRequests {
		return next
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		sw := &statusWriter{ResponseWriter: w, status: 200}
		next.ServeHTTP(sw, r)
		s.log.Info("req", "m", r.Method, "p", r.URL.Path, "s", sw.status, "d", time.Since(start))
	})
}

func (s *Server) limitMW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !strings.HasPrefix(r.URL.Path, "/static/") && !boardHot(r) && !s.limiter.Allow(s.clientIP(r)) {
			w.Header().Set("Retry-After", "1")
			writeErr(w, http.StatusTooManyRequests, "хэт олон хүсэлт ирлээ — түр хүлээгээд дахин оролдоно уу")
			return
		}
		next.ServeHTTP(w, r)
	})
}

// boardHot — цагаан самбарын байнгын хүсэлтүүд (өөрчлөлт, «байна» дохио, зураг): нэг ангийн хүүхдүүд нэг IP-аас
// орж болох тул IP-гаар биш, хэрэглэгч тус бүрээр (boardLim) хязгаарлана.
func boardHot(r *http.Request) bool {
	p := r.URL.Path
	if strings.HasPrefix(p, "/board-img/") || strings.HasPrefix(p, "/note-img/") {
		return r.Method == http.MethodGet
	}
	return r.Method == http.MethodPost && strings.HasPrefix(p, "/api/courses/") && strings.Contains(p, "/board/") &&
		(strings.HasSuffix(p, "/ops") || strings.HasSuffix(p, "/presence"))
}

func (s *Server) clientIP(r *http.Request) string {
	if s.cfg.TrustProxy {
		if ip := r.Header.Get("X-Real-IP"); ip != "" {
			return ip
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

func (s *Server) baseURL(r *http.Request) string {
	if s.cfg.PublicURL != "" {
		return strings.TrimRight(s.cfg.PublicURL, "/")
	}
	scheme := "http"
	if r.TLS != nil || (s.cfg.TrustProxy && r.Header.Get("X-Forwarded-Proto") == "https") {
		scheme = "https"
	}
	return scheme + "://" + r.Host
}
