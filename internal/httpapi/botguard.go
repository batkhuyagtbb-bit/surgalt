package httpapi

import (
	"context"
	"crypto/subtle"
	"errors"
	"hash/fnv"
	"log/slog"
	"math"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"surgalt/internal/ratelimit"
)

// ---- Botguard: сайтыг бүхлээр нь хуулагч (HTTrack, Cyotek WebCopy, wget …), хусуурдагч скрипт, сургалтын/SEO
// мөлхөгчөөс хамгаална. Жинхэнэ хэрэглэгч, сургууль (нэг NAT IP-ийн ард олон суралцагч), мобайл апп (Dart UA),
// апп доторх WebView, холбоос урьдчилан харагч, хайлтын систем, AI хайлтын ботод нөлөөлөхгүй байхаар:
//
//  1. UA дүрэм — мэдэгдэж буй офлайн хуулагч, HTTP сан/скрипт, SEO хэрэгслийн мөлхөгчийг (botBlockUA) хуудас, /static,
//     og/номын зурагт 403 (хэрэглэгчийн файл/медиа — /files, /api/media, самбарын зураг — хэзээ ч биш). /api-д зөвхөн
//     ХҮЧИНТЭЙ токенгүй энгийн GET-д (мобайл апп «Dart/…» UA-тай тул хамаарахгүй). UA-г 512 байтаар
//     таслан шалгана. Хайлтын систем, AI хайлт/туслахын мөлхөгч (GPTBot, ClaudeBot, CCBot …) ХЭЗЭЭ Ч энд орохгүй.
//  2. Хайлтын систем (Google, Bing, Yandex, DuckDuckGo, Apple) — reverse DNS + forward-confirm (кэштэй, минутад
//     bgDNSPerMin хүртэл хайлт). Баталгаажсан бол бүх шалгалтаас чөлөөтэй; DNS удаан/алдаатай/хариу ирээгүй бол ч
//     баталгаажсантай адил нэвтрүүлнэ (HTML, static-д хэзээ ч 403/429 өгөхгүй); зөвхөн НОТЛОГДСОН хуурамчийг
//     (PTR өөр домэйн, forward таарахгүй) on горимд 403.
//  3. Найрсаг бот (холбоос урьдчилан харагч; AI хайлт/туслах: OAI-SearchBot, ChatGPT-User, GPTBot, PerplexityBot,
//     ClaudeBot, Claude-SearchBot, CCBot, Amazonbot …; бусад хайлтын систем) — хэзээ ч бандахгүй, UA-гаар хаахгүй:
//     /static, зураг хязгааргүй; зөвхөн HTML хуудсанд IP тутмын хурдны хязгаар (429) ба өдрийн ялгаатай хуудасны дээд тоо
//     (хуурамч UA-г хязгаарлана). robots.txt-д хаалттай lab-sim файл, /api-д on горимд 403.
//  4. Хөтчийн «клиент» cookie (sg_bc, HMAC, HttpOnly, SameSite=Lax) — зөвхөн JS ажиллуулсан хөтөчид олгоно
//     (app.js-ийн POST /api/hit, /static/bgc.js-ийн POST /api/bgc — лаборатори, хоригийн хуудас; хянагчийн хуудас).
//     Хүчинтэй cookie-той хүсэлтийг IP-гаар биш, cookie-гоор нь (тухайн хөтчөөр) тоолж, хорино — нэг NAT-ийн ард
//     бусад хүүхэд хоригт өртөхгүй. Cookie олголт IP тутамд хязгаартай (cookie сольж зугтах мөлхөгчөөс).
//  5. Урхи (honeypot) — хуудас бүрт харагдахгүй холбоос (/_hp/<өдрийн токен>, robots.txt-д Disallow). Зөвхөн
//     өнөөдрийн/өчигдрийн токен урхи (бусад /_hp/… — энгийн 404). Хүн дарсан/бичсэн навигаци (Sec-Fetch-User: ?1,
//     Sec-Fetch-Site: none|cross-site), хуудсанд шигтгэсэн дэд нөөц (<img src=/_hp/…>), гадны Referer-тэй хүсэлт хэзээ ч
//     хоригт оруулахгүй (trapInnocent). Бусад нь тухайн клиентийн (cookie, эсвэл IP) энгийн зөрчил (15 мин → 1 цаг → 24 цаг).
//  6. Зан төлөв — клиент (cookie, эсвэл cookie-гүй бол IP) тутмын гулсах цонх: олон ЯЛГААТАЙ хуудас, JS-гүй (хөтчийн
//     нотолгоогүй) олон хуудас (зөвхөн cookie-гүй IP), хөтчийн бус (Sec-Fetch-гүй, манай Referer-гүй) олон lab-sim файл.
//  7. Хориг — 15 мин → 1 цаг → 24 цаг (зөрчил хориг дууссанаас 24 цагийн дараа мартагдана), санах ойд, хязгаартай.
//     Хэзээ ч хаахгүй: /files, /api/media, самбарын зураг, ADMIN_PATH, /static/bgc.js, POST /api/hit|/api/bgc; /api-д
//     хүчинтэй нэвтрэлтийн токен (liveUser-ээр шалгасан), /api/admin-д хянагчийн cookie. IP-ийн (cookie-гүй) хориг зөвхөн
//     HTML хуудас, /static, lab-sim-ийг хаана — /api ба бусад asset нээлттэй (мобайл апп нэг NAT IP-д). Хоригийн хуудас
//     bgc.js-ээр хөтөчид cookie авч нэг удаа дахин ачаална (JS-гүй мөлхөгч хоригтоо үлдэнэ). Нэг IP-аас 24 цагт 2 cookie-клиент
//     хоригдвол тэр IP-д шинэ cookie олгохгүй (cookie сольж зугтах).
//
// Горим (BOTGUARD): off — бүрэн унтраана; log — ЮУ Ч ХЭРЭГЖИХГҮЙ (403/429 огт өгөхгүй): UA дүрэм, хуурамч хайлтын бот,
// найрсаг ботын хязгаар, урхи, зан төлөвийн хоригийг зөвхөн логлож тоолно (хянагчийн GET-д харагдана); robots.txt л
// үйлчилнэ. on — бүгд хэрэгжинэ. Production-д BOTGUARD тохируулаагүй бол АНХДАГЧ «log» (эхлээд ажиглаад дараа нь on болгоно).
// BOTGUARD_ALLOW_IPS — IP/CIDR жагсаалт бүрэн чөлөөлнө; loopback үргэлж чөлөөтэй (TRUST_PROXY үед X-Real-IP ирэхгүй
// бол бүх хүсэлт loopback болж хамгаалалт унтрах тул нэг удаа WARN логлоно).
// Хянагч: GET /api/admin/botguard, DELETE /api/admin/botguard/bans/{ip | c:<клиент>}.
// АНХААР: cmd/server/main.go gRPC/Connect handler-ийг (grpcapi) srv.Handler()-ээс ГАДУУР холбодог тул botguard түүнд
// хамаарахгүй.

// Botguard-ийн горимууд.
const (
	BotGuardOff = "off"
	BotGuardLog = "log"
	BotGuardOn  = "on"
)

// BotGuardConfig — Config.BotGuard. Тэг утга (Mode "") = унтраалттай (тестүүд); main.go BotGuardFromEnv-ээр тохируулна.
type BotGuardConfig struct {
	Mode     string   // off | log | on
	AllowIPs []string // IP эсвэл CIDR
}

// BotGuardFromEnv — BOTGUARD (off|log|on; тохируулаагүй/танихгүй бол log), BOTGUARD_ALLOW_IPS (таслалаар).
func BotGuardFromEnv(getenv func(string) string) BotGuardConfig {
	c := BotGuardConfig{Mode: BotGuardLog}
	switch strings.ToLower(strings.TrimSpace(getenv("BOTGUARD"))) {
	case "off", "0", "false", "no", "disabled":
		c.Mode = BotGuardOff
	case "on", "1", "true", "yes", "enforce":
		c.Mode = BotGuardOn
	}
	for _, p := range strings.Split(getenv("BOTGUARD_ALLOW_IPS"), ",") {
		if p = strings.TrimSpace(p); p != "" {
			c.AllowIPs = append(c.AllowIPs, p)
		}
	}
	return c
}

// ---- UA жагсаалтууд (жижиг үсгээр, дэд мөрөөр таарна) ----

// botBlockUA — офлайн хуулагч, ерөнхий HTTP сан, хайлтад ач холбогдолгүй сургалтын/SEO мөлхөгч.
// АНХААР: мобайл апп «Dart/x (dart:io)» UA-тай (package:http) — "dart" энд хэзээ ч орохгүй.
var botBlockUA = []string{
	// офлайн хуулагч
	"httrack", "cyotek", "webcopy", "webzip", "teleport", "offline explorer", "sitesucker", "webreaper", "webcopier",
	"webstripper", "webwhacker", "sitesnagger", "blackwidow", "website extractor", "website quester",
	// HTTP сан, скрипт
	"wget", "curl/", "libwww-perl", "lwp-", "python-requests", "python-urllib", "python-httpx", "python/", "aiohttp",
	"httpx", "scrapy", "mechanize", "go-http-client", "java/", "apache-httpclient", "okhttp", "node-fetch", "axios/",
	"undici", "phantomjs", "headlesschrome",
	// SEO хэрэгсэл/өгөгдөл цуглуулагч мөлхөгч (хайлт, AI хариултад харагдуулдаггүй). Хайлтын систем, AI туслахын
	// компанийн мөлхөгч (GPTBot, ClaudeBot, CCBot, Amazonbot …) ЭНД ОРОХГҮЙ — botFriendlyUA-д; AI-аас зөвхөн Bytespider.
	"bytespider", "ahrefsbot", "ahrefssiteaudit", "semrushbot", "siteauditbot", "mj12bot", "dotbot",
	"dataforseobot", "blexbot", "imagesiftbot", "diffbot", "omgili", "megaindex", "serpstatbot",
	"barkrowler", "screaming frog",
}

// robotsBlockAgents — robots.txt-д «Disallow: /» бүлэг: SEO хэрэгсэл/өгөгдөл цуглуулагч мөлхөгч, офлайн хуулагч. Хайлтын
// систем, AI хайлт/туслахын мөлхөгч (GPTBot, ClaudeBot, CCBot, Google-Extended, Applebot-Extended …) ОРОХГҮЙ — сайт хайлт
// болон AI хариултад харагдах ёстой.
var robotsBlockAgents = []string{
	"Bytespider", "AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "DataForSeoBot", "BLEXBot", "ImagesiftBot", "Diffbot", "omgili",
	"MegaIndex", "serpstatbot", "barkrowler", "Screaming Frog SEO Spider", "HTTrack", "WebCopy", "WebZIP", "Teleport",
	"Offline Explorer", "SiteSucker", "WebReaper", "WebCopier", "Wget",
}

// botFriendlyUA — хэзээ ч бандахгүй, UA-гаар хаахгүй (зөвхөн ХУУДСАНД даруухан хурдны хязгаар; /static хязгааргүй):
// холбоос урьдчилан харагч, AI хайлт/туслахын мөлхөгч, DNS-ээр баталгаажуулдаггүй бусад хайлтын систем.
var botFriendlyUA = []string{
	// холбоос урьдчилан харагч
	"facebookexternalhit", "facebookcatalog", "meta-externalfetcher", "twitterbot", "telegrambot", "whatsapp",
	"linkedinbot", "slackbot", "slack-imgproxy", "discordbot", "vkshare", "skypeuripreview", "viber", "pinterestbot",
	"redditbot", "embedly", "iframely",
	// AI хайлт, хариултын систем
	"oai-searchbot", "chatgpt-user", "gptbot", "perplexitybot", "perplexity-user", "claude-searchbot", "claude-user",
	"claudebot", "claude-web", "anthropic-ai", "duckassistbot", "ccbot", "amazonbot", "meta-externalagent", "facebookbot",
	"cohere-ai", "mistralai-user", "youbot",
	// бусад хайлтын систем
	"petalbot", "baiduspider", "seznambot", "qwant", "mojeekbot", "naverbot", "yeti/", "sogou", "coccocbot", "kagibot",
	"bravebot", "timpibot",
}

// searchFamily — DNS-ээр баталгаажуулах хайлтын систем.
type searchFamily struct {
	name    string
	tokens  []string // UA дэд мөр
	domains []string // reverse DNS-ийн зөвшөөрөгдөх домэйн
	// ptrRequired — PTR бичлэггүй (NXDOMAIN) бол хуурамч гэж үзэх (бичлэгээ баримтжуулсан систем). false бол «тодорхойгүй».
	ptrRequired bool
}

var searchFamilies = []searchFamily{
	{"google", []string{"googlebot", "google-inspectiontool", "adsbot-google", "storebot-google", "googleother",
		"mediapartners-google", "apis-google"}, []string{"googlebot.com", "google.com"}, true},
	{"bing", []string{"bingbot", "bingpreview", "msnbot", "adidxbot"}, []string{"search.msn.com"}, true},
	{"yandex", []string{"yandexbot", "yandeximages", "yandexmobilebot", "yandexvideo", "yandexrenderresourcesbot",
		"yandexaccessibilitybot", "yandexwebmaster", "yandexfavicons"}, []string{"yandex.ru", "yandex.net", "yandex.com"}, true},
	{"duckduckgo", []string{"duckduckbot"}, []string{"duckduckgo.com"}, false},
	{"apple", []string{"applebot"}, []string{"applebot.apple.com"}, true},
}

func uaHas(lua string, list []string) string {
	for _, t := range list {
		if strings.Contains(lua, t) {
			return t
		}
	}
	return ""
}

func searchClaim(lua string) *searchFamily {
	for i := range searchFamilies {
		if uaHas(lua, searchFamilies[i].tokens) != "" {
			return &searchFamilies[i]
		}
	}
	return nil
}

// ---- урхи ----

const hpPrefix = "/_hp/"

// hpMAC — урхины токены түлхүүр (New-д серверийн токены нууцаас онооно; deploy/рестартаас үл хамааран тогтвортой тул
// кэштэй хуудасны холбоос хүчинтэй хэвээр). Оноогоогүй бол процесс бүрийн санамсаргүй түлхүүр.
var (
	hpMAC      atomic.Pointer[func(purpose, msg string) string]
	hpFallback = randHex(8)
)

// hpToken — өдрийн (UTC) токен: өдөр бүр солигдоно, өмнөх өдрийнх ч хүчинтэй.
func hpToken(day int64) string {
	msg := strconv.FormatInt(day, 10)
	var m string
	if f := hpMAC.Load(); f != nil {
		m = (*f)("botguard-hp", msg)
	} else {
		m = hpFallback + msg
	}
	out := make([]byte, 0, 12)
	for i := 0; i < len(m) && len(out) < 12; i++ {
		if c := m[i]; (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') {
			out = append(out, c)
		}
	}
	return string(out)
}

func hpDay(t time.Time) int64 { return t.Unix() / 86400 }

// hpPath — загварт {{hp}}: өнөөдрийн урхины зам.
func hpPath() string { return hpPrefix + hpToken(hpDay(time.Now())) }

// hpValid — өнөөдрийн эсвэл өчигдрийн токен уу.
func hpValid(p string) bool {
	tok, ok := strings.CutPrefix(p, hpPrefix)
	if !ok || tok == "" {
		return false
	}
	d := hpDay(time.Now())
	return tok == hpToken(d) || tok == hpToken(d-1)
}

// ---- босго ----
//
// Анги (40 суралцагч нэг IP): хөтөч бүр эхний хуудсаа ачаалмагц app.js (POST /api/hit) эсвэл лабораторид bgc.js-ээр
// өөрийн cookie авна — түүнээс хойш хүүхэд бүр ТУСДАА тоологдоно (нэг хүн минутад 120 ялгаатай хуудас нээхгүй).
// IP-гаар зөвхөн cookie-гүй хүсэлт тоологдоно: анги ~40 эхний ачаалал, ялгаатай нь ~5 (/, /c/<id>, /lab, /login,
// /t/<багш>) — босгоос хол. «JS-гүй» дүрэм зөвхөн cookie-гүй IP-д, хөтчийн нотолгоо бараг байхгүй үед.
// Лаборатори: хөтөч lab-sim-ийг <script>-ээр татдаг — орчин үеийнх Sec-Fetch-Dest: script, хуучин Safari манай
// Referer-тэй илгээнэ; эдгээрийг ОГТ тоолохгүй. Зөвхөн хоёулаа байхгүй (скрипт/хусагч) татсан файлыг тоолно.
// Мөлхөгч: HTTrack/WebCopy/wget (UA хуурсан, JS-гүй, cookie-гүй, 2–5 хуудас/с) ~40 хуудсанд (≈10–20 с), JS
// ажиллуулдаг headless мөлхөгч (cookie-тэй ч, cookie-гүй ч) 2+ хуудас/с бол минутын дотор, 0.5 хуудас/с бол 10 минутад.
const (
	bgShards     = 64
	bgShardCap   = 256 // түлхүүр/хэсэг → нийт ≤ 16384 (IP + хөтчийн cookie)
	bgWindow     = 10 * time.Minute
	bgBurstWin   = time.Minute
	bgBurstPages = 120 // 1 минутад ялгаатай хуудас (клиент тутам)
	bgWidePages  = 300 // 10 минутад ялгаатай хуудас
	bgNoJSPages  = 40  // 10 минутад cookie-гүй хуудас (IP) …
	bgNoJSDist   = 20  // … ялгаатай нь ≥ 20, хөтчийн нотолгоо < хуудас/8
	bgNoJSRatio  = 8
	bgLabWin     = 2 * time.Minute
	bgLabBare    = 12  // 2 минутад хөтчийн бус аргаар татсан ялгаатай lab-sim файл (бүгд ~38)
	bgPageCap    = 320 // клиент тутмын ялгаатай хуудасны бүртгэл (≥ bgWidePages)
	bgLabCap     = 64
	bgOffDecay   = 24 * time.Hour
	bgUALogEvery = time.Hour
	bgTrimLen    = 256 // хадгалах UA/замын урт
	bgUAMatchLen = 512 // UA-г шалгахдаа таслах урт
	bgDNSWait    = 300 * time.Millisecond
	bgDNSTimeout = 4 * time.Second
	bgDNSCap     = 4096
	bgDNSConc    = 64  // зэрэг DNS хайлт
	bgDNSPerMin  = 300 // минутад шинэ DNS хайлт (нийт)
	bgFriendDay  = 3000
	bgCBanMax    = 2 // IP-аас 24 цагт хоригдсон cookie-клиент — хүрвэл тэр IP-д шинэ cookie олгохгүй (cookie сольж зугтах)
	bgCookie     = "sg_bc"
	bgCookieAge  = 365 * 24 * time.Hour
)

var bgBanSteps = []time.Duration{15 * time.Minute, time.Hour, 24 * time.Hour}

type bgEntry struct {
	h uint32 // замын hash
	t uint32 // epoch-оос хойших секунд
}

type bgBucket struct {
	min       int64
	pages, ev int32
}

// bgDayCount — өдрийн ялгаатай хуудасны ойролцоо тоо (linear counting, 8192 бит = 1 KB).
type bgDayCount struct {
	day    int64
	bits   [128]uint64
	logged bool
}

func (d *bgDayCount) add(h uint32) int {
	i := h % 8192
	d.bits[i/64] |= 1 << (i % 64)
	zero := 0
	for _, w := range d.bits {
		zero += 64 - popcount(w)
	}
	if zero == 0 {
		return math.MaxInt32
	}
	return int(-8192 * math.Log(float64(zero)/8192))
}

func popcount(x uint64) int {
	n := 0
	for x != 0 {
		x &= x - 1
		n++
	}
	return n
}

type bgIP struct {
	seen     int64 // unix nano
	banUntil int64
	shadow   bool // log горим: хориглох байсан (хэрэгжүүлэхгүй)
	offences int
	lastOff  int64 // сүүлийн хоригийн дуусах мөч
	reason   string
	ua, path string // хоригийн үеийн (жагсаалтад; bgTrimLen хүртэл)
	uaLog    int64
	cbans    int   // энэ IP-аас хоригдсон cookie-клиент (noteClientBan)
	cbanAt   int64 // сүүлийнх нь
	pages    []bgEntry
	labs     []bgEntry
	buckets  [10]bgBucket
	fd       *bgDayCount // найрсаг бот: өдрийн ялгаатай хуудас
}

type bgShard struct {
	mu sync.Mutex
	m  map[string]*bgIP
}

type dnsStatus int8

const (
	dnsPending dnsStatus = iota
	dnsVerified
	dnsSpoof
	dnsUnknown
)

type dnsEntry struct {
	st   dnsStatus
	exp  int64
	done chan struct{}
}

// bgResolver — net.Resolver (тестэд хуурамч).
type bgResolver interface {
	LookupAddr(ctx context.Context, addr string) ([]string, error)
	LookupHost(ctx context.Context, host string) ([]string, error)
}

// bgDeps — серверээс авах функцууд.
type bgDeps struct {
	userTok   func(r *http.Request, tok string) bool // хүчинтэй, зочин биш, liveUser
	mac       func(purpose, msg string) string
	adminOK   func(r *http.Request) bool
	adminPath string
	https     func(r *http.Request) bool
	hosts     []string // манай хост (PublicURL) — Referer шалгах
}

type botGuard struct {
	mode      int8 // 0 off, 1 log, 2 on
	allow     []netip.Prefix
	log       *slog.Logger
	now       func() time.Time
	epoch     time.Time
	res       bgResolver
	dnsWait   time.Duration
	shards    [bgShards]bgShard
	dnsMu     sync.Mutex
	dns       map[string]*dnsEntry
	dnsPend   int   // хүлээгдэж буй хайлт (dnsMu)
	dnsMin    int64 // одоогийн минут (dnsMu)
	dnsMinN   int   // энэ минутын хайлт (dnsMu)
	friendly  *ratelimit.Limiter
	friendDay int
	issueLim  *ratelimit.Limiter // cookie олголт IP тутам
	deps      bgDeps
	warnProxy atomic.Bool

	nUA, nSpoof, nHoneypot, nBans, nWouldBan, nBanned, nFriendlyLimited, nFriendlyDay, nVerified, nSoft,
	nIssued, nDNSCapped, nIssueRefused atomic.Int64
}

const (
	bgModeOff int8 = iota
	bgModeLog
	bgModeOn
)

func newBotGuard(cfg BotGuardConfig, log *slog.Logger, deps bgDeps) *botGuard {
	g := &botGuard{log: log, now: time.Now, res: net.DefaultResolver, dnsWait: bgDNSWait, dns: map[string]*dnsEntry{},
		friendly: ratelimit.New(1, 30), friendDay: bgFriendDay, issueLim: ratelimit.New(0.1, 100), deps: deps}
	switch cfg.Mode {
	case BotGuardOn:
		g.mode = bgModeOn
	case BotGuardLog:
		g.mode = bgModeLog
	}
	g.epoch = g.now()
	for i := range g.shards {
		g.shards[i].m = map[string]*bgIP{}
	}
	for _, a := range cfg.AllowIPs {
		if p, err := netip.ParsePrefix(a); err == nil {
			g.allow = append(g.allow, p.Masked())
		} else if ip, err := netip.ParseAddr(a); err == nil {
			g.allow = append(g.allow, netip.PrefixFrom(ip.Unmap(), ip.Unmap().BitLen()))
		} else if log != nil {
			log.Warn("BOTGUARD_ALLOW_IPS: буруу утга алгаслаа", "value", a)
		}
	}
	return g
}

func (g *botGuard) enforce() bool { return g.mode == bgModeOn }

func (g *botGuard) modeName() string {
	switch g.mode {
	case bgModeOn:
		return BotGuardOn
	case bgModeLog:
		return BotGuardLog
	}
	return BotGuardOff
}

func (g *botGuard) shard(key string) *bgShard {
	h := fnv.New32a()
	_, _ = h.Write([]byte(key))
	return &g.shards[h.Sum32()%bgShards]
}

func (g *botGuard) sec(t time.Time) uint32 { return uint32(t.Sub(g.epoch) / time.Second) }

func pathHash(p string) uint32 {
	h := fnv.New32a()
	_, _ = h.Write([]byte(p))
	return h.Sum32()
}

func canonIP(ip string) string {
	if a, err := netip.ParseAddr(strings.TrimSpace(ip)); err == nil {
		return a.Unmap().String()
	}
	return ip
}

// exemptIP — бүх шалгалтаас чөлөөтэй IP (loopback, BOTGUARD_ALLOW_IPS).
func (g *botGuard) exemptIP(ip string) bool {
	a, err := netip.ParseAddr(ip)
	if err != nil {
		return false
	}
	a = a.Unmap()
	if a.IsLoopback() {
		return true
	}
	for _, p := range g.allow {
		if p.Contains(a) {
			return true
		}
	}
	return false
}

// bgExemptPath — төлбөрийн webhook (QPay, …), Verify.MN, OAuth callback, Facebook өгөгдөл устгах, health, robots,
// sitemap, llms.txt, favicon:
// ямар ч UA-тай ирж болох тул хэзээ ч шалгахгүй.
func bgExemptPath(p string) bool {
	switch p {
	case "/healthz", "/robots.txt", "/sitemap.xml", "/llms.txt", "/favicon.ico", "/apple-touch-icon.png", "/logo.png",
		"/api/verify/callback", "/api/csp-report":
		return true
	}
	return strings.HasPrefix(p, "/api/payments/") || strings.HasPrefix(p, "/auth/") || strings.HasPrefix(p, "/.well-known/")
}

type bgKind int8

const (
	kPage bgKind = iota
	kStatic
	kLab
	kAsset
	kAPI
	kTrap
	kOther
)

func bgClassify(r *http.Request) bgKind {
	p := r.URL.Path
	switch {
	case strings.HasPrefix(p, hpPrefix):
		if hpValid(p) {
			return kTrap
		}
		return kPage // хуучин/зохиомол /_hp/… — энгийн 404 хуудас
	case strings.HasPrefix(p, "/api/"):
		if strings.HasPrefix(p, "/api/books/") && strings.HasSuffix(p, "/cover") {
			return kAsset
		}
		return kAPI
	case strings.HasPrefix(p, "/static/lab-sim-") && strings.HasSuffix(p, ".js"):
		return kLab
	case strings.HasPrefix(p, "/static/"):
		return kStatic
	}
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		return kOther
	}
	if strings.HasPrefix(p, "/files/") || strings.HasPrefix(p, "/board-img/") || strings.HasPrefix(p, "/note-img/") {
		return kAsset
	}
	last := p[strings.LastIndexByte(p, '/')+1:]
	if i := strings.LastIndexByte(last, '.'); i >= 0 && !strings.EqualFold(last[i:], ".html") {
		return kAsset // og.jpg, qr.png, sitemap.xml, favicon.ico …
	}
	return kPage
}

// neverBan — хоригтой IP-д ч хаахгүй: хэрэглэгчийн медиа/файл (апп, хөтчийн тэмдэглэл, самбар), хянагчийн хуудас,
// cookie авах зам (bgc.js, /api/hit, /api/bgc).
func (g *botGuard) neverBan(r *http.Request) bool {
	p := r.URL.Path
	if bgMediaPath(p) || p == "/static/bgc.js" {
		return true
	}
	if r.Method == http.MethodPost && (p == "/api/hit" || p == "/api/bgc") {
		return true
	}
	return g.isAdminPage(r)
}

// bgMediaPath — хэрэглэгчийн файл/медиа (хавсралт, видео тасалбар, самбар/тэмдэглэлийн зураг): апп-ын тоглуулагч
// (ExoPlayer, AppleCoreMedia), татагч, хуваалцсан холбоосыг ямар ч UA-тай татаж болох тул UA дүрэм ч, хориг ч хамаарахгүй.
func bgMediaPath(p string) bool {
	return strings.HasPrefix(p, "/files/") || strings.HasPrefix(p, "/api/media/") || strings.HasPrefix(p, "/board-img/") ||
		strings.HasPrefix(p, "/note-img/")
}

func (g *botGuard) isAdminPage(r *http.Request) bool {
	return g.deps.adminPath != "" && r.URL.Path == g.deps.adminPath && (r.Method == http.MethodGet || r.Method == http.MethodHead)
}

// browserEvidence — зөвхөн жинхэнэ хөтөч (JS ажиллуулдаг) илгээдэг дохио: Sec-Fetch-* толгой, API-д бичих хүсэлт,
// WebSocket. HTTrack, wget, requests зэрэг нь илгээдэггүй.
func browserEvidence(r *http.Request, k bgKind) bool {
	if r.Header.Get("Sec-Fetch-Site") != "" || r.Header.Get("Sec-Fetch-Mode") != "" || r.Header.Get("Upgrade") != "" {
		return true
	}
	return k == kAPI && r.Method != http.MethodGet && r.Method != http.MethodHead
}

// trapInnocent — урхинд хүрсэн ч ХОРИГЛОХГҮЙ хүсэлт (энгийн 404 болно). Далд холбоосыг хүн дарж чадахгүй тул хүний
// навигаци (дарсан/бичсэн, өөр сайтаас ирсэн) болон хуудсанд шигтгэсэн дэд нөөц (<img src=/_hp/…> — багшийн агуулга, чат,
// гадны сайтаар бусдыг хоригт оруулах оролдлого) хэзээ ч зөрчил биш. Зөрчил: Sec-Fetch-гүй (хөтөч биш) эсвэл хэрэглэгч
// дараагүй same-origin навигаци/fetch (далд холбоосыг скриптээр дагасан мөлхөгч).
func (g *botGuard) trapInnocent(r *http.Request) bool {
	h := r.Header
	if h.Get("Sec-Fetch-User") == "?1" {
		return true
	}
	// Хөтчийн урьдчилан татах/рендерлэх (speculation rules, <link rel=prefetch>, хуучин Firefox/Safari): хуудсан дахь
	// холбоосыг хэрэглэгчийн өмнөөс автоматаар татдаг — далд холбоосыг ч хамарч болзошгүй.
	if h.Get("Sec-Purpose") != "" {
		return true
	}
	if p := strings.ToLower(h.Get("Purpose") + " " + h.Get("X-Purpose") + " " + h.Get("X-Moz")); strings.Contains(p, "prefetch") ||
		strings.Contains(p, "preview") || strings.Contains(p, "prerender") {
		return true
	}
	switch h.Get("Sec-Fetch-Site") {
	case "none", "cross-site":
		return true
	}
	if d := h.Get("Sec-Fetch-Dest"); d != "" && d != "document" && d != "empty" {
		return true // зураг, скрипт, iframe …
	}
	if h.Get("Sec-Fetch-Site") == "" && h.Get("Sec-Fetch-Mode") == "" && h.Get("Sec-Fetch-Dest") == "" { // хуучин хөтөч эсвэл хөтөч биш
		if a := h.Get("Accept"); strings.HasPrefix(a, "image/") || strings.HasPrefix(a, "video/") || strings.HasPrefix(a, "audio/") {
			return true
		}
		if own, present := g.ownReferer(r); present && !own {
			return true // гадны хуудаснаас
		}
	}
	return false
}

// ownReferer — Referer манай хостынх уу (present=false: байхгүй/уншигдахгүй).
func (g *botGuard) ownReferer(r *http.Request) (own, present bool) {
	ref := r.Header.Get("Referer")
	if ref == "" {
		return false, false
	}
	u, err := url.Parse(ref)
	if err != nil || u.Host == "" {
		return false, false
	}
	if strings.EqualFold(u.Host, r.Host) {
		return true, true
	}
	for _, h := range g.deps.hosts {
		if strings.EqualFold(u.Host, h) {
			return true, true
		}
	}
	return false, true
}

// labBrowser — lab-sim-ийг хөтөч <script>-ээр татсан уу: Sec-Fetch-* (орчин үеийн) эсвэл манай хуудасны Referer
// (хуучин Safari).
func (g *botGuard) labBrowser(r *http.Request) bool {
	if r.Header.Get("Sec-Fetch-Dest") != "" || r.Header.Get("Sec-Fetch-Site") != "" || r.Header.Get("Sec-Fetch-Mode") != "" {
		return true
	}
	own, _ := g.ownReferer(r)
	return own
}

func reqToken(r *http.Request) string {
	if t := bearer(r); t != "" {
		return t
	}
	if r.URL.Path == "/api/chat/ws" {
		return r.URL.Query().Get("token")
	}
	return ""
}

func (g *botGuard) authed(r *http.Request) bool {
	t := reqToken(r)
	return t != "" && g.deps.userTok != nil && g.deps.userTok(r, t)
}

// ---- хөтчийн cookie ----

func (g *botGuard) cookieMAC(id string) string {
	if g.deps.mac == nil {
		return ""
	}
	return g.deps.mac("botguard-client", id)
}

// clientID — хүчинтэй sg_bc cookie-ийн ID (HMAC; ямар ч түгжээгүйгээр).
func (g *botGuard) clientID(r *http.Request) (string, bool) {
	c, err := r.Cookie(bgCookie)
	if err != nil || len(c.Value) > 128 {
		return "", false
	}
	id, mac, ok := strings.Cut(c.Value, ".")
	if !ok || len(id) != 18 || mac == "" {
		return "", false
	}
	want := g.cookieMAC(id)
	if want == "" || subtle.ConstantTimeCompare([]byte(mac), []byte(want)) != 1 {
		return "", false
	}
	return id, true
}

// issue — шинэ cookie (IP тутмын хязгаартай; force — хянагчийн хуудас).
func (g *botGuard) issue(w http.ResponseWriter, r *http.Request, ip string, force bool) bool {
	if g.deps.mac == nil {
		return false
	}
	if !force && g.enforce() && g.issueBlocked(ip) {
		g.nIssueRefused.Add(1)
		return false
	}
	if !force && !g.issueLim.Allow(ip) {
		return false
	}
	id := randHex(9)
	secure := g.deps.https != nil && g.deps.https(r)
	http.SetCookie(w, &http.Cookie{Name: bgCookie, Value: id + "." + g.cookieMAC(id), Path: "/", MaxAge: int(bgCookieAge / time.Second),
		HttpOnly: true, Secure: secure, SameSite: http.SameSiteLaxMode})
	w.Header().Set("X-BG", "1")
	g.nIssued.Add(1)
	return true
}

// serveBGC: POST /api/bgc — bgc.js (лаборатори, хоригийн хуудас): cookie байхгүй бол олгоно.
func (g *botGuard) serveBGC(w http.ResponseWriter, r *http.Request, ip string, has bool) {
	w.Header().Set("Cache-Control", "no-store")
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", "POST")
		writeErr(w, http.StatusMethodNotAllowed, "POST шаардлагатай")
		return
	}
	if !has {
		g.issue(w, r, ip, false)
	}
	w.WriteHeader(http.StatusNoContent)
}

// ---- хариу ----

const (
	bgMsgBanned = "Энэ сүлжээ эсвэл хөтчөөс ирж буй хүсэлтүүд сайтыг автоматаар хуулж буй мэт харагдсан тул хандалтыг түр хаалаа. " +
		"Хөтчөөр орж байгаа бол хуудас өөрөө дахин ачаалагдана; эс бөгөөс хэсэг хугацааны дараа дахин оролдоно уу. " +
		"Алдаа гэж үзвэл бидэнтэй холбогдоно уу."
	bgMsgUA      = "Автомат хуулбарлах хэрэгсэл, скриптээр энэ сайтад хандах боломжгүй. Хөтчөөр (browser) нээнэ үү."
	bgMsgLimited = "хэт олон хүсэлт ирлээ — түр хүлээгээд дахин оролдоно уу"
)

func bgDeny(w http.ResponseWriter, r *http.Request, status int, msg string, retry time.Duration, challenge bool) {
	h := w.Header()
	h.Set("Cache-Control", "no-store")
	h.Set("X-Robots-Tag", "noindex, nofollow")
	if retry > 0 {
		h.Set("Retry-After", strconv.FormatInt(int64(retry/time.Second)+1, 10))
	}
	if strings.HasPrefix(r.URL.Path, "/api/") {
		writeErr(w, status, msg)
		return
	}
	h.Set("Content-Type", "text/html; charset=utf-8")
	w.WriteHeader(status)
	if r.Method == http.MethodHead {
		return
	}
	script := ""
	if challenge { // хөтөч JS-ээр cookie аваад нэг удаа дахин ачаална (CSP: зөвхөн 'self' скрипт)
		script = `<script src="/static/bgc.js?v=` + assetVersion + `" defer></script>`
	}
	_, _ = w.Write([]byte(`<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
		`<meta name="robots" content="noindex"><title>Хандалт хязгаарлагдлаа — surgalt.mn</title>` + script + `</head><body><main id="bgBan"><h1>Хандалт хязгаарлагдлаа</h1><p>` +
		msg + `</p><p><a href="/">surgalt.mn</a></p></main></body></html>`))
}

func trimStr(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return strings.ToValidUTF8(s[:n], "")
}

// ---- middleware ----

func (s *Server) botMW(next http.Handler) http.Handler {
	g := s.bg
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if g.mode == bgModeOff || bgExemptPath(r.URL.Path) {
			if r.URL.Path == "/api/bgc" { // bgc.js: унтраалттай үед ч чимээгүй
				w.WriteHeader(http.StatusNoContent)
				return
			}
			next.ServeHTTP(w, r)
			return
		}
		if s.cfg.TrustProxy && r.Header.Get("X-Real-IP") == "" && !g.warnProxy.Load() {
			if host, _, err := net.SplitHostPort(r.RemoteAddr); err == nil {
				if a, err := netip.ParseAddr(host); err == nil && a.Unmap().IsLoopback() && g.warnProxy.CompareAndSwap(false, true) && g.log != nil {
					g.log.Warn("botguard: TRUST_PROXY асаалттай ч X-Real-IP ирсэнгүй (loopback) — reverse proxy X-Real-IP дамжуулахгүй бол хамгаалалт ажиллахгүй",
						"remote", r.RemoteAddr, "path", r.URL.Path)
				}
			}
		}
		ip := canonIP(s.clientIP(r))
		if g.exemptIP(ip) && (!isLoopbackIP(ip) || peerLoopback(r)) { // X-Real-IP: 127.0.0.1-ийг гаднаас хуурч чөлөөлөгдөхгүй
			if r.URL.Path == "/api/bgc" {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			next.ServeHTTP(w, r)
			return
		}
		if g.check(w, r, ip) {
			next.ServeHTTP(w, r)
		}
	})
}

func isLoopbackIP(ip string) bool {
	a, err := netip.ParseAddr(ip)
	return err == nil && a.Unmap().IsLoopback()
}

// peerLoopback — TCP холболт өөрөө loopback-аас (IIS/nginx нэг машинд) ирсэн эсэх. TRUST_PROXY үед Go-гийн порт гаднаас
// шууд хүрэх боломжтой байсан ч «X-Real-IP: 127.0.0.1» илгээж бүх шалгалтаас чөлөөлөгдөхгүй.
func peerLoopback(r *http.Request) bool {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		host = r.RemoteAddr
	}
	return isLoopbackIP(host)
}

// check — true бол хүсэлтийг цааш дамжуулна; false бол хариу аль хэдийн бичигдсэн.
func (g *botGuard) check(w http.ResponseWriter, r *http.Request, ip string) bool {
	ua := r.UserAgent()
	lua := strings.ToLower(trimStr(ua, bgUAMatchLen))
	k := bgClassify(r)

	// 1) Хайлтын систем гэж мэдүүлсэн — DNS-ээр шалгана.
	if fam := searchClaim(lua); fam != nil {
		switch g.verifySearch(ip, fam) {
		case dnsVerified:
			g.nVerified.Add(1)
			return true
		case dnsSpoof: // НОТЛОГДСОН хуурамч (PTR өөр домэйн / forward таарахгүй): зөвхөн on горимд 403
			g.nSpoof.Add(1)
			if g.enforce() {
				bgDeny(w, r, http.StatusForbidden, bgMsgUA, 0, false)
				return false
			}
			return true
		}
		// DNS удаан/алдаатай/хязгаарт тулсан — хуурамч гэж үзэхгүй: баталгаажсантай адил бүрэн нэвтрүүлнэ (HTML, static-д
		// хэзээ ч 403/429 өгөхгүй). Урхи — энгийн 404 (бандахгүй).
		g.nSoft.Add(1)
		return true
	}
	// 2) Найрсаг бот (урьдчилан харагч, AI хайлт) — хэзээ ч бандахгүй.
	if uaHas(lua, botFriendlyUA) != "" {
		return g.friendlyPass(w, r, ip, k)
	}
	// 3) Хуулагч, скрипт, SEO мөлхөгч (log горимд зөвхөн логлоно — blockUA true буцаана).
	if ua == "" && (k == kPage || k == kStatic || k == kLab) && !bgMediaPath(r.URL.Path) {
		return g.blockUA(w, r, ip, "(хоосон)")
	}
	if t := uaHas(lua, botBlockUA); t != "" && !bgMediaPath(r.URL.Path) {
		// /api: зөвхөн нэвтрээгүй, энгийн GET (бичих хүсэлт, WebSocket, ХҮЧИНТЭЙ токентой хүсэлтэд хамаарахгүй — дурын
		// «Authorization: Bearer x» толгойгоор UA дүрмийг тойрохгүй; токен шалгалт зөвхөн хориотой UA-д л хийгдэнэ).
		if k != kAPI || ((r.Method == http.MethodGet || r.Method == http.MethodHead) && r.Header.Get("Upgrade") == "" && !g.authed(r)) {
			return g.blockUA(w, r, ip, t)
		}
	}

	// 4) Клиент: хүчинтэй cookie бол түүгээр, эс бөгөөс IP-гаар (HMAC — түгжээгүй).
	cid, hasC := g.clientID(r)
	key := ip
	if hasC {
		key = "c:" + cid
	}
	if r.URL.Path == "/api/bgc" {
		g.serveBGC(w, r, ip, hasC)
		return false
	}
	if !hasC && ((r.Method == http.MethodPost && r.URL.Path == "/api/hit") || g.isAdminPage(r)) {
		g.issue(w, r, ip, g.isAdminPage(r))
	}
	nb := g.neverBan(r)

	// 5) Урхи: хүний навигаци, шигтгэсэн дэд нөөц (trapInnocent) — энгийн 404; бусад — зөрчил.
	if k == kTrap {
		if g.trapInnocent(r) {
			k = kPage
		} else {
			g.nHoneypot.Add(1)
			d, enforced, fresh := g.ban(key, "honeypot", ua, r.URL.Path)
			if enforced && fresh && hasC {
				g.noteClientBan(ip)
			}
			if enforced {
				bgDeny(w, r, http.StatusForbidden, bgMsgBanned, d, true)
				return false
			}
			return true
		}
	}

	// 6) Хориг.
	now := g.now()
	sh := g.shard(key)
	sh.mu.Lock()
	st := sh.m[key]
	if st != nil && st.banUntil > now.UnixNano() {
		left, shadow := time.Duration(st.banUntil-now.UnixNano()), st.shadow
		sh.mu.Unlock()
		if shadow || nb { // log горим: хэрэгжүүлэхгүй; хэзээ ч хаахгүй зам
			return true
		}
		// IP-ийн (cookie-гүй) хориг зөвхөн хуулагчийн гадаргууг (HTML хуудас, /static, lab-sim) хаана. /api, бусад asset
		// (номын хавтас, og зураг …) нээлттэй: нэг NAT/CGNAT IP-ийг мобайл апп (Dart — cookie, JS-гүй тул сорилыг давж
		// чадахгүй) хуваалцдаг — нэвтрэх, зочноор үзэх, токен сэргээх нь хэзээ ч хаагдахгүй. Хуулагчийн зан төлөвийг
		// /api-гаар тоолдоггүй тул энэ нь хамгаалалтыг сулруулахгүй.
		if !hasC && k != kPage && k != kStatic && k != kLab {
			return true
		}
		// /api: хүчинтэй нэвтрэлтийн токен (нэвтэрсэн хэрэглэгч — хариуцлагатай), /api/admin: хянагчийн cookie.
		if k == kAPI && (g.authed(r) || (strings.HasPrefix(r.URL.Path, "/api/admin/") && g.deps.adminOK != nil && g.deps.adminOK(r))) {
			return true
		}
		g.nBanned.Add(1)
		bgDeny(w, r, http.StatusForbidden, bgMsgBanned, left, true)
		return false
	}

	// 7) Зан төлөв.
	ev := browserEvidence(r, k)
	var reason string
	kk := k
	if nb {
		kk = kOther // хэзээ ч хаахгүй зам: зөвхөн хөтчийн нотолгоо
	}
	switch kk {
	case kPage:
		if st == nil {
			st = g.insert(sh, key, now)
		}
		st.seen = now.UnixNano()
		g.bump(st, now, true, ev)
		reason = g.pageRule(st, now, r.URL.Path, !hasC)
	case kLab:
		if !g.labBrowser(r) {
			if st == nil {
				st = g.insert(sh, key, now)
			}
			st.seen = now.UnixNano()
			reason = g.labRule(st, now, r.URL.Path)
		}
	default:
		if st != nil {
			st.seen = now.UnixNano()
			if ev && !hasC {
				g.bump(st, now, false, true)
			}
		}
	}
	if reason != "" {
		d, enforced := g.offend(st, now, reason, ua, r.URL.Path)
		sh.mu.Unlock()
		g.logBan(key, ip, reason, ua, r.URL.Path, d, enforced)
		if enforced && hasC {
			g.noteClientBan(ip)
		}
		if enforced {
			bgDeny(w, r, http.StatusForbidden, bgMsgBanned, d, true)
			return false
		}
		return true
	}
	sh.mu.Unlock()
	// Cookie-тэй хөтчийн хөтчийн нотолгоо IP-ийн JS-гүй дүрэмд ч тооцогдоно (нэг NAT-ийн ард хүүхдүүд).
	if hasC && ev {
		ish := g.shard(ip)
		ish.mu.Lock()
		if ist := ish.m[ip]; ist != nil {
			g.bump(ist, now, false, true)
		}
		ish.mu.Unlock()
	}
	return true
}

// friendlyPass — найрсаг бот. /static (CSS, JS, фонт), зураг — хязгааргүй (хуудас рендерлэхэд саадгүй). Хурдны хязгаар ба
// өдрийн дээд тоо зөвхөн HTML хуудсанд. robots.txt-д хаалттай замууд (lab-sim файл, /api, урхи) — on горимд 403
// (хэзээ ч бандахгүй). log горимд юу ч хэрэгжихгүй.
func (g *botGuard) friendlyPass(w http.ResponseWriter, r *http.Request, ip string, k bgKind) bool {
	enf := g.enforce()
	if k == kTrap || k == kLab || k == kAPI {
		if !enf {
			return true
		}
		bgDeny(w, r, http.StatusForbidden, bgMsgUA, 0, false)
		return false
	}
	if k != kPage {
		return true
	}
	if !g.friendly.Allow(ip) {
		g.nFriendlyLimited.Add(1)
		if !enf {
			return true
		}
		bgDeny(w, r, http.StatusTooManyRequests, bgMsgLimited, 2*time.Second, false)
		return false
	}
	// Өдрийн ялгаатай хуудасны дээд тоо — найрсаг UA-г хуурч сайтыг бүхлээр нь татахаас.
	now := g.now()
	day := now.Unix() / 86400
	sh := g.shard(ip)
	sh.mu.Lock()
	st := sh.m[ip]
	if st == nil {
		st = g.insert(sh, ip, now)
	}
	st.seen = now.UnixNano()
	if st.fd == nil || st.fd.day != day {
		st.fd = &bgDayCount{day: day}
	}
	n := st.fd.add(pathHash(normPath(r.URL.Path)))
	over := n > g.friendDay
	first := over && !st.fd.logged
	if first {
		st.fd.logged = true
	}
	sh.mu.Unlock()
	if !over {
		return true
	}
	if first && g.log != nil {
		g.log.Warn("botguard: найрсаг ботын өдрийн хязгаар", "ip", ip, "ua", trimStr(r.UserAgent(), bgTrimLen), "pages", n, "enforced", enf)
	}
	if !enf {
		return true
	}
	g.nFriendlyDay.Add(1)
	left := time.Unix((day+1)*86400, 0).Sub(now)
	bgDeny(w, r, http.StatusTooManyRequests, bgMsgLimited, left, false)
	return false
}

// blockUA — UA дүрэм: on горимд 403 (false буцаана), log горимд зөвхөн лог/тоолуур (true — хүсэлт цааш явна).
func (g *botGuard) blockUA(w http.ResponseWriter, r *http.Request, ip, token string) bool {
	g.nUA.Add(1)
	now := g.now()
	sh := g.shard(ip)
	sh.mu.Lock()
	st := sh.m[ip]
	if st == nil {
		st = g.insert(sh, ip, now)
	}
	st.seen = now.UnixNano()
	logIt := now.UnixNano()-st.uaLog > int64(bgUALogEvery)
	if logIt {
		st.uaLog = now.UnixNano()
	}
	sh.mu.Unlock()
	if logIt && g.log != nil {
		g.log.Warn("botguard: UA хориглов", "ip", ip, "match", token, "ua", trimStr(r.UserAgent(), bgTrimLen), "path", trimStr(r.URL.Path, bgTrimLen),
			"enforced", g.enforce())
	}
	if !g.enforce() {
		return true
	}
	bgDeny(w, r, http.StatusForbidden, bgMsgUA, 0, false)
	return false
}

// insert — shard.mu түгжээтэй. Дүүрсэн бол: хоригогүйгээс хамгийн удаан идэвхгүйг, бүгд хоригтой бол хамгийн түрүүнд
// дуусахыг гаргана.
func (g *botGuard) insert(sh *bgShard, key string, now time.Time) *bgIP {
	if len(sh.m) >= bgShardCap {
		var victim string
		var vScore int64
		n := now.UnixNano()
		for k, v := range sh.m {
			score := v.seen // бага нь эхэлж гарна
			if v.banUntil > n {
				score = v.banUntil + int64(365*24*time.Hour) // хоригтой нь хамгийн сүүлд
			}
			if victim == "" || score < vScore {
				victim, vScore = k, score
			}
		}
		delete(sh.m, victim)
	}
	st := &bgIP{seen: now.UnixNano()}
	sh.m[key] = st
	return st
}

func (g *botGuard) bump(st *bgIP, now time.Time, page, ev bool) {
	m := now.Unix() / 60
	b := &st.buckets[m%int64(len(st.buckets))]
	if b.min != m {
		*b = bgBucket{min: m}
	}
	if page {
		b.pages++
	}
	if ev {
		b.ev++
	}
}

func (st *bgIP) window(now time.Time) (pages, ev int) {
	m := now.Unix() / 60
	for _, b := range st.buckets {
		if b.min > m-int64(len(st.buckets)) && b.min <= m {
			pages += int(b.pages)
			ev += int(b.ev)
		}
	}
	return
}

// touch — бүртгэл шинэчилж (цонхноос гарсныг хасна): [нийт window, сүүлийн short] дахь ялгаатай тоо.
func (g *botGuard) touch(list []bgEntry, now time.Time, h uint32, window, short time.Duration, cap int) ([]bgEntry, int, int) {
	n := g.sec(now)
	win, sh := uint32(window/time.Second), uint32(short/time.Second)
	out := list[:0]
	found := false
	for _, e := range list {
		if n >= e.t && n-e.t >= win {
			continue
		}
		if e.h == h {
			e.t, found = n, true
		}
		out = append(out, e)
	}
	if !found {
		if len(out) >= cap { // хамгийн хуучныг гаргана
			oldest := 0
			for i := range out {
				if out[i].t < out[oldest].t {
					oldest = i
				}
			}
			out = append(out[:oldest], out[oldest+1:]...)
		}
		out = append(out, bgEntry{h: h, t: n})
	}
	recent := 0
	for _, e := range out {
		if n-e.t < sh {
			recent++
		}
	}
	return out, len(out), recent
}

func normPath(p string) string {
	if len(p) > 1 {
		p = strings.TrimRight(p, "/")
	}
	return strings.ToLower(p)
}

// pageRule — noJS: зөвхөн cookie-гүй (IP) клиентэд — cookie нь JS ажилласны нотолгоо.
func (g *botGuard) pageRule(st *bgIP, now time.Time, p string, noJSRule bool) string {
	var all, recent int
	st.pages, all, recent = g.touch(st.pages, now, pathHash(normPath(p)), bgWindow, bgBurstWin, bgPageCap)
	switch {
	case recent >= bgBurstPages:
		return "burst"
	case all >= bgWidePages:
		return "wide"
	}
	if noJSRule && all >= bgNoJSDist {
		if pages, ev := st.window(now); pages >= bgNoJSPages && ev*bgNoJSRatio < pages {
			return "nojs"
		}
	}
	return ""
}

func (g *botGuard) labRule(st *bgIP, now time.Time, p string) string {
	var all int
	st.labs, all, _ = g.touch(st.labs, now, pathHash(p), bgLabWin, bgLabWin, bgLabCap)
	if all >= bgLabBare {
		return "labs"
	}
	return ""
}

// offend — shard.mu түгжээтэй. Зөрчлийн тоо хориг дууссанаас хойш 24 цагт мартагдана; хугацаа 15 мин → 1 цаг → 24 цаг.
// log горимд «хориглох байсан» (shadow) — хэрэгжүүлэхгүй, давхар логлохгүй.
func (g *botGuard) offend(st *bgIP, now time.Time, reason, ua, path string) (time.Duration, bool) {
	n := now.UnixNano()
	if st.lastOff != 0 && n-st.lastOff > int64(bgOffDecay) {
		st.offences = 0
	}
	st.offences++
	d := bgBanSteps[min(st.offences, len(bgBanSteps))-1]
	st.banUntil = n + int64(d)
	st.lastOff = st.banUntil
	st.shadow = !g.enforce()
	st.reason, st.ua, st.path = reason, trimStr(ua, bgTrimLen), trimStr(path, bgTrimLen)
	st.pages, st.labs = nil, nil // хоригийн үед хэрэггүй — санах ойг чөлөөлнө
	st.buckets = [10]bgBucket{}
	if st.shadow {
		g.nWouldBan.Add(1)
	} else {
		g.nBans.Add(1)
	}
	return d, !st.shadow
}

// ban — урхи: клиентийн түлхүүрт энгийн зөрчил (аль хэдийн хоригтой бол дахин тоолохгүй; fresh=false).
func (g *botGuard) ban(key, reason, ua, path string) (d time.Duration, enforced, fresh bool) {
	now := g.now()
	sh := g.shard(key)
	sh.mu.Lock()
	st := sh.m[key]
	if st == nil {
		st = g.insert(sh, key, now)
	}
	st.seen = now.UnixNano()
	if st.banUntil > now.UnixNano() {
		d, enforced = time.Duration(st.banUntil-now.UnixNano()), !st.shadow
		sh.mu.Unlock()
		return d, enforced, false
	}
	d, enforced = g.offend(st, now, reason, ua, path)
	sh.mu.Unlock()
	g.logBan(key, "", reason, ua, path, d, enforced)
	return d, enforced, true
}

// noteClientBan — on горимд cookie-тэй клиент хоригдоход түүний IP-д тэмдэглэнэ. Нэг IP-аас 24 цагт bgCBanMax
// cookie-клиент хоригдвол тэр IP-д шинэ cookie олгохгүй (issue): cookie-г хаяж шинийг авч (POST /api/bgc JS шаарддаггүй)
// хоригоос зугтах мөлхөгч cookie-гүй (IP-ийн) дүрэмд буцаж орно. Хүн минутад 120 ялгаатай хуудас нээдэггүй тул анги
// үүнд өртөхгүй; өртсөн ч cookie-гүй хүүхдүүд IP-гаар (хориггүй) хэвийн үзсээр байна.
func (g *botGuard) noteClientBan(ip string) {
	now := g.now()
	n := now.UnixNano()
	sh := g.shard(ip)
	sh.mu.Lock()
	st := sh.m[ip]
	if st == nil {
		st = g.insert(sh, ip, now)
	}
	if n-st.cbanAt > int64(bgOffDecay) {
		st.cbans = 0
	}
	st.cbans++
	st.cbanAt = n
	sh.mu.Unlock()
}

// issueBlocked — энэ IP-аас сүүлийн 24 цагт bgCBanMax+ cookie-клиент хоригдсон уу.
func (g *botGuard) issueBlocked(ip string) bool {
	n := g.now().UnixNano()
	sh := g.shard(ip)
	sh.mu.Lock()
	defer sh.mu.Unlock()
	st := sh.m[ip]
	return st != nil && st.cbans >= bgCBanMax && n-st.cbanAt <= int64(bgOffDecay)
}

func (g *botGuard) logBan(key, ip, reason, ua, path string, d time.Duration, enforced bool) {
	if g.log == nil {
		return
	}
	msg := "botguard: хориглолоо"
	if !enforced {
		msg = "botguard: хориглох байсан (log горим)"
	}
	g.log.Warn(msg, "key", key, "ip", ip, "reason", reason, "for", d.String(), "ua", trimStr(ua, bgTrimLen), "path", trimStr(path, bgTrimLen))
}

// ---- хайлтын системийн DNS баталгаажуулалт ----

// verifySearch — кэштэй; шинэ IP бол хайлтыг ард эхлүүлж dnsWait хүртэл хүлээнэ, дуусаагүй бол dnsPending (зөөлөн).
// Зэрэг (bgDNSConc) ба минутын (bgDNSPerMin) хязгаараас хэтэрвэл хайхгүй — зөөлөн зөвшөөрөл.
func (g *botGuard) verifySearch(ip string, fam *searchFamily) dnsStatus {
	key := fam.name + "|" + ip
	nowT := g.now()
	now := nowT.UnixNano()
	g.dnsMu.Lock()
	e := g.dns[key]
	if e != nil && e.st != dnsPending && now > e.exp {
		e = nil
	}
	if e == nil {
		if m := nowT.Unix() / 60; m != g.dnsMin {
			g.dnsMin, g.dnsMinN = m, 0
		}
		if g.dnsPend >= bgDNSConc || g.dnsMinN >= bgDNSPerMin {
			g.dnsMu.Unlock()
			g.nDNSCapped.Add(1)
			return dnsPending
		}
		if len(g.dns) >= bgDNSCap {
			g.pruneDNS(now)
		}
		g.dnsPend++
		g.dnsMinN++
		e = &dnsEntry{st: dnsPending, done: make(chan struct{})}
		g.dns[key] = e
		go g.lookup(ip, fam, e)
	}
	st, done := e.st, e.done
	g.dnsMu.Unlock()
	if st != dnsPending {
		return st
	}
	t := time.NewTimer(g.dnsWait)
	defer t.Stop()
	select {
	case <-done:
		g.dnsMu.Lock()
		st = e.st
		g.dnsMu.Unlock()
		return st
	case <-t.C:
		return dnsPending
	}
}

// pruneDNS — dnsMu түгжээтэй: хугацаа дууссаныг, хангалтгүй бол дурын хагасыг устгана.
func (g *botGuard) pruneDNS(now int64) {
	for k, e := range g.dns {
		if e.st != dnsPending && now > e.exp {
			delete(g.dns, k)
		}
	}
	if len(g.dns) >= bgDNSCap {
		i := 0
		for k, e := range g.dns {
			if e.st != dnsPending && i%2 == 0 {
				delete(g.dns, k)
			}
			i++
		}
	}
}

func (g *botGuard) lookup(ip string, fam *searchFamily, e *dnsEntry) {
	ctx, cancel := context.WithTimeout(context.Background(), bgDNSTimeout)
	defer cancel()
	st := g.resolve(ctx, ip, fam)
	ttl := 5 * time.Minute
	switch st {
	case dnsVerified:
		ttl = 24 * time.Hour
	case dnsSpoof:
		ttl = 6 * time.Hour
	}
	g.dnsMu.Lock()
	e.st, e.exp = st, g.now().Add(ttl).UnixNano()
	g.dnsPend--
	close(e.done)
	g.dnsMu.Unlock()
	if st == dnsSpoof && g.log != nil { // хайлт бүрт нэг удаа (кэш 6 цаг)
		g.log.Warn("botguard: хуурамч хайлтын бот", "ip", ip, "claims", fam.name, "enforced", g.enforce())
	}
}

func (g *botGuard) resolve(ctx context.Context, ip string, fam *searchFamily) dnsStatus {
	want, err := netip.ParseAddr(ip)
	if err != nil {
		return dnsSpoof
	}
	want = want.Unmap()
	names, err := g.res.LookupAddr(ctx, ip)
	if err != nil {
		var de *net.DNSError
		if errors.As(err, &de) && de.IsNotFound {
			if fam.ptrRequired {
				return dnsSpoof
			}
			return dnsUnknown
		}
		return dnsUnknown // хугацаа хэтэрсэн, SERVFAIL — хэзээ ч хаахгүй
	}
	transient := false
	for _, n := range names {
		n = strings.ToLower(strings.TrimSuffix(n, "."))
		ok := false
		for _, d := range fam.domains {
			if n == d || strings.HasSuffix(n, "."+d) {
				ok = true
				break
			}
		}
		if !ok {
			continue
		}
		addrs, err := g.res.LookupHost(ctx, n)
		if err != nil {
			var de *net.DNSError
			if !(errors.As(err, &de) && de.IsNotFound) {
				transient = true
			}
			continue
		}
		for _, a := range addrs {
			if got, err := netip.ParseAddr(a); err == nil && got.Unmap() == want {
				return dnsVerified
			}
		}
	}
	if transient || (len(names) == 0 && !fam.ptrRequired) {
		return dnsUnknown
	}
	return dnsSpoof
}

// ---- цэвэрлэгээ ----

func (g *botGuard) janitor(ctx context.Context) {
	t := time.NewTicker(time.Minute)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			g.sweep()
		}
	}
}

// sweep — идэвхгүй (15+ мин), хоригогүй, зөрчил нь мартагдсан, найрсаг ботын өдрийн тоололгүй түлхүүрийг устгана.
func (g *botGuard) sweep() {
	now := g.now()
	n := now.UnixNano()
	day := now.Unix() / 86400
	for i := range g.shards {
		sh := &g.shards[i]
		sh.mu.Lock()
		for k, v := range sh.m {
			if n-v.seen > int64(bgWindow+5*time.Minute) && v.banUntil < n && (v.offences == 0 || n-v.lastOff > int64(bgOffDecay)) &&
				(v.cbans == 0 || n-v.cbanAt > int64(bgOffDecay)) && (v.fd == nil || v.fd.day != day) {
				delete(sh.m, k)
			}
		}
		sh.mu.Unlock()
	}
	g.dnsMu.Lock()
	for k, e := range g.dns {
		if e.st != dnsPending && n > e.exp {
			delete(g.dns, k)
		}
	}
	g.dnsMu.Unlock()
}

func (g *botGuard) tracked() int {
	n := 0
	for i := range g.shards {
		sh := &g.shards[i]
		sh.mu.Lock()
		n += len(sh.m)
		sh.mu.Unlock()
	}
	return n
}

// ---- хянагч ----

type bgBanRow struct {
	Key      string    `json:"key"`
	Kind     string    `json:"kind"` // ip | client
	IP       string    `json:"ip,omitempty"`
	Until    time.Time `json:"until"`
	Reason   string    `json:"reason"`
	Offences int       `json:"offences"`
	Enforced bool      `json:"enforced"` // false — log горимд «хориглох байсан»
	UA       string    `json:"ua,omitempty"`
	Path     string    `json:"path,omitempty"`
}

// handleAdminBotGuard: GET /api/admin/botguard — идэвхтэй (болон log горимын «хориглох байсан») хоригууд, тоолуур.
func (s *Server) handleAdminBotGuard(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.requireAdmin(w, r); !ok {
		return
	}
	g := s.bg
	now := g.now()
	bans := []bgBanRow{}
	for i := range g.shards {
		sh := &g.shards[i]
		sh.mu.Lock()
		for key, v := range sh.m {
			if v.banUntil > now.UnixNano() {
				row := bgBanRow{Key: key, Kind: "ip", Until: time.Unix(0, v.banUntil), Reason: v.reason, Offences: v.offences,
					Enforced: !v.shadow, UA: v.ua, Path: v.path}
				if strings.HasPrefix(key, "c:") {
					row.Kind = "client"
				} else {
					row.IP = key
				}
				bans = append(bans, row)
			}
		}
		sh.mu.Unlock()
	}
	sort.Slice(bans, func(i, j int) bool { return bans[i].Until.After(bans[j].Until) })
	if len(bans) > 500 {
		bans = bans[:500]
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"mode": g.modeName(), "enabled": g.mode != bgModeOff, "tracked": g.tracked(), "bans": bans,
		"counters": map[string]int64{
			"ua_blocked": g.nUA.Load(), "spoofed_search": g.nSpoof.Load(), "honeypot": g.nHoneypot.Load(),
			"bans": g.nBans.Load(), "would_ban": g.nWouldBan.Load(), "banned_requests": g.nBanned.Load(),
			"friendly_limited": g.nFriendlyLimited.Load(), "friendly_daily_cap": g.nFriendlyDay.Load(),
			"verified_search": g.nVerified.Load(), "search_unverified_soft": g.nSoft.Load(),
			"client_cookies_issued": g.nIssued.Load(), "dns_capped": g.nDNSCapped.Load(), "client_cookies_refused": g.nIssueRefused.Load(),
		},
		"thresholds": map[string]int{
			"burst_pages_per_min": bgBurstPages, "wide_pages_per_10min": bgWidePages, "nojs_pages_per_10min": bgNoJSPages,
			"nojs_distinct": bgNoJSDist, "lab_files_nonbrowser_per_2min": bgLabBare, "friendly_pages_per_day": g.friendDay,
			"dns_lookups_per_min": bgDNSPerMin,
		},
	})
}

// handleAdminBotGuardUnban: DELETE /api/admin/botguard/bans/{ip} — хоригийг цуцалж, зөрчлийн тоог тэглэнэ.
// {ip} нь IP (::ffff: хэлбэрийг Unmap хийнэ) эсвэл жагсаалтын «c:<клиент>» түлхүүр.
func (s *Server) handleAdminBotGuardUnban(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.requireAdmin(w, r); !ok {
		return
	}
	key := strings.TrimSpace(r.PathValue("ip"))
	if id, ok := strings.CutPrefix(key, "c:"); ok {
		if len(id) != 18 {
			writeErr(w, http.StatusBadRequest, "клиентийн түлхүүр буруу")
			return
		}
	} else if a, err := netip.ParseAddr(key); err == nil {
		key = a.Unmap().String()
	} else {
		writeErr(w, http.StatusBadRequest, "IP хаяг буруу")
		return
	}
	g := s.bg
	sh := g.shard(key)
	sh.mu.Lock()
	_, found := sh.m[key]
	delete(sh.m, key)
	sh.mu.Unlock()
	if g.log != nil {
		g.log.Info("botguard: хянагч хоригийг цуцаллаа", "key", key, "found", found)
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "found": found})
}
