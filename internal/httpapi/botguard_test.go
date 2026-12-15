package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"math/rand"
	"net"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"

	"surgalt/internal/auth"
	"surgalt/internal/chat"
	"surgalt/internal/files"
	"surgalt/internal/ratelimit"
)

const (
	uaChrome  = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
	uaIOS     = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
	uaOldIPad = "Mozilla/5.0 (iPad; CPU OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1"
	uaSamsung = "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36"
	uaWebView = "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36"
	uaFirefox = "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0"
	uaEdge    = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"
	uaFBApp   = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0]"
	uaDart    = "Dart/3.6 (dart:io)"
	uaGoogle  = "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
	uaBing    = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.0.0 Safari/537.36"
	uaHTTrack = "Mozilla/4.5 (compatible; HTTrack 3.0x; Windows 98)"
)

type fakeClock struct {
	mu sync.Mutex
	t  time.Time
}

func (c *fakeClock) Now() time.Time      { c.mu.Lock(); defer c.mu.Unlock(); return c.t }
func (c *fakeClock) Add(d time.Duration) { c.mu.Lock(); c.t = c.t.Add(d); c.mu.Unlock() }

// fakeRes — reverse/forward DNS. ptr байхгүй бол NXDOMAIN; delay — удаан DNS; fail — SERVFAIL.
type fakeRes struct {
	mu    sync.Mutex
	ptr   map[string][]string
	host  map[string][]string
	fail  map[string]bool
	delay time.Duration
	calls int
}

func (f *fakeRes) LookupAddr(ctx context.Context, ip string) ([]string, error) {
	f.mu.Lock()
	f.calls++
	d, fail, names := f.delay, f.fail[ip], f.ptr[ip]
	f.mu.Unlock()
	if d > 0 {
		select {
		case <-time.After(d):
		case <-ctx.Done():
			return nil, &net.DNSError{Err: "timeout", IsTimeout: true}
		}
	}
	if fail {
		return nil, &net.DNSError{Err: "server misbehaving", IsTemporary: true}
	}
	if len(names) == 0 {
		return nil, &net.DNSError{Err: "no such host", IsNotFound: true}
	}
	return names, nil
}

func (f *fakeRes) LookupHost(ctx context.Context, h string) ([]string, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	if a := f.host[h]; len(a) > 0 {
		return a, nil
	}
	return nil, &net.DNSError{Err: "no such host", IsNotFound: true}
}

type bgEnv struct {
	s   *Server
	h   http.Handler
	clk *fakeClock
	res *fakeRes
	srv *httptest.Server // loopback (чөлөөтэй) — бүртгэл г.м бэлтгэл
}

func newBGLog(t *testing.T, logw io.Writer, mod func(*Config)) *bgEnv {
	t.Helper()
	st := newTestStore(t)
	fs, err := files.New(t.TempDir(), []byte("k"), 10<<20)
	if err != nil {
		t.Fatal(err)
	}
	cfg := Config{TrustProxy: true, DevPayments: true, WebhookSecret: "wh", StorageFreeMB: 10, StoragePlans: []StoragePlan{{MB: 300, Price: 5000}},
		BotGuard: BotGuardConfig{Mode: BotGuardOn}}
	if mod != nil {
		mod(&cfg)
	}
	s := New(cfg, st, auth.NewSigner("test", time.Hour), chat.NewHub(), fs, slog.New(slog.NewTextHandler(logw, nil)))
	clk := &fakeClock{t: time.Date(2026, 12, 1, 9, 0, 0, 0, time.UTC)}
	res := &fakeRes{ptr: map[string][]string{}, host: map[string][]string{}, fail: map[string]bool{}}
	s.bg.now, s.bg.epoch, s.bg.res = clk.Now, clk.Now(), res
	h := s.Handler()
	srv := httptest.NewServer(h)
	t.Cleanup(srv.Close)
	return &bgEnv{s: s, h: h, clk: clk, res: res, srv: srv}
}

func newBG(t *testing.T, mod func(*Config)) *bgEnv { return newBGLog(t, io.Discard, mod) }

// do — X-Real-IP-аар IP дуурайна (TrustProxy). hdr: "Нэр: утга" хэлбэрээр.
func (e *bgEnv) do(method, path, ip, ua string, hdr ...string) *httptest.ResponseRecorder {
	var body io.Reader
	if method == http.MethodPost {
		body = strings.NewReader(`{"p":"/"}`)
	}
	r := httptest.NewRequest(method, path, body)
	if ip != "" {
		r.Header.Set("X-Real-IP", ip)
	}
	if ua != "" {
		r.Header.Set("User-Agent", ua)
	}
	if method == http.MethodPost {
		r.Header.Set("Content-Type", "application/json")
	}
	for _, h := range hdr {
		if h == "" {
			continue
		}
		k, v, _ := strings.Cut(h, ": ")
		r.Header.Set(k, v)
	}
	w := httptest.NewRecorder()
	e.h.ServeHTTP(w, r)
	return w
}

// cookie — хариунаас sg_bc-г «Cookie: …» толгой болгоно ("" — олгоогүй).
func bgCookieHdr(w *httptest.ResponseRecorder) string {
	for _, c := range w.Result().Cookies() {
		if c.Name == bgCookie {
			return "Cookie: " + c.Name + "=" + c.Value
		}
	}
	return ""
}

// cookieFor — JS-тэй хөтөч POST /api/hit-ээр cookie авна.
func (e *bgEnv) cookieFor(t *testing.T, ip, ua string) string {
	t.Helper()
	c := bgCookieHdr(e.do("POST", "/api/hit", ip, ua, "Sec-Fetch-Site: same-origin", "Sec-Fetch-Mode: cors"))
	if c == "" {
		t.Fatal("cookie олгогдсонгүй")
	}
	return c
}

var navHdr = []string{"Sec-Fetch-Site: same-origin", "Sec-Fetch-Mode: navigate", "Sec-Fetch-Dest: document", "Accept-Language: mn-MN,mn;q=0.9"}
var scriptHdr = []string{"Sec-Fetch-Site: same-origin", "Sec-Fetch-Mode: no-cors", "Sec-Fetch-Dest: script"}

func hdrs(base []string, extra ...string) []string {
	return append(append([]string(nil), base...), extra...)
}

func isBan(w *httptest.ResponseRecorder) bool {
	return w.Code == http.StatusForbidden && strings.Contains(w.Body.String(), "автоматаар хуулж")
}
func isUABlock(w *httptest.ResponseRecorder) bool {
	return w.Code == http.StatusForbidden && strings.Contains(w.Body.String(), "Автомат хуулбарлах")
}
func isGuardDeny(w *httptest.ResponseRecorder) bool {
	return isBan(w) || isUABlock(w) || (w.Code == http.StatusTooManyRequests && w.Header().Get("X-Robots-Tag") != "")
}
func retryAfter(w *httptest.ResponseRecorder) time.Duration {
	n, _ := strconv.Atoi(w.Header().Get("Retry-After"))
	return time.Duration(n) * time.Second
}

func TestBotGuardUABlocking(t *testing.T) {
	e := newBG(t, nil)
	blocked := []string{
		uaHTTrack, "CyotekWebCopy/1.9 CyotekHTTP/6.4", "Wget/1.21.4",
		"WebZIP/7.0", "Teleport Pro/1.29", "Offline Explorer/8.5", "SiteSucker/3.2", "WebReaper v9.7", "WebCopier v4.6",
		"libwww-perl/6.72", "python-requests/2.32.3", "Python-urllib/3.12", "Python/3.12 aiohttp/3.10", "python-httpx/0.27",
		"Scrapy/2.11 (+https://scrapy.org)", "Go-http-client/1.1", "Java/17.0.2", "okhttp/4.12.0", "node-fetch/1.0", "axios/1.7.7",
		"Mozilla/5.0 (Unknown; Linux) AppleWebKit/538.1 (KHTML, like Gecko) PhantomJS/2.1.1 Safari/538.1",
		"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
		"curl/8.9.1", "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)", "Mozilla/5.0 (compatible; SemrushBot/7~bl)",
		"Mozilla/5.0 (compatible; MJ12bot/v1.4.8)", "Mozilla/5.0 (compatible; DotBot/1.2)", "Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)",
		"Mozilla/5.0 (compatible; PetalBot;+https://webmaster.petalsearch.com/site/petalbot)", "Mozilla/5.0 (compatible; DataForSeoBot/1.0)",
		"Mozilla/5.0 (compatible; BLEXBot/1.0)", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
		"CCBot/2.0 (https://commoncrawl.org/faq/)", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
		"anthropic-ai", "Mozilla/5.0 (compatible; Amazonbot/0.1)", "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
		"HTTrack" + strings.Repeat("x", 10000), // урт UA ч эхэндээ таарна
	}
	for i, ua := range blocked {
		ip := fmt.Sprintf("198.51.100.%d", i+1)
		for _, p := range []string{"/", "/static/app.css", "/static/lab-sim-chem.js", "/c/abc"} {
			if w := e.do("GET", p, ip, ua); !isUABlock(w) {
				t.Errorf("%.40q %s: хаагдах ёстой, %d", ua, p, w.Code)
			}
		}
	}
	// UA-г 512 байтаар таслан шалгана: түүнээс хойших дэд мөр хамаарахгүй.
	if w := e.do("GET", "/", "198.51.100.199", uaChrome+strings.Repeat(" a", 300)+" HTTrack"); isGuardDeny(w) {
		t.Errorf("512 байтаас хойших тааралт: %d", w.Code)
	}
	for _, p := range []string{"/", "/static/app.js"} {
		if w := e.do("GET", p, "198.51.100.200", ""); !isUABlock(w) {
			t.Errorf("хоосон UA %s: %d", p, w.Code)
		}
	}
	for i, ua := range []string{uaChrome, uaIOS, uaSamsung, uaWebView, uaFirefox, uaEdge, uaFBApp, uaOldIPad} {
		ip := fmt.Sprintf("203.0.113.%d", i+1)
		for _, p := range []string{"/", "/static/app.css", "/lab", "/static/lab-sim-chem.js", "/static/bgc.js"} {
			if w := e.do("GET", p, ip, ua, navHdr...); w.Code != http.StatusOK {
				t.Errorf("хөтөч %q %s: %d", ua, p, w.Code)
			}
		}
	}
	for _, p := range []string{"/api/plans", "/api/courses/x", "/static/app.css", "/api/books/x/cover", "/robots.txt"} {
		if w := e.do("GET", p, "203.0.113.50", uaDart); isGuardDeny(w) {
			t.Errorf("Dart %s: хаагдлаа %d", p, w.Code)
		}
	}
	if w := e.do("GET", "/api/plans", "198.51.100.210", "python-requests/2.32"); !isUABlock(w) {
		t.Errorf("python /api GET: %d", w.Code)
	}
	if w := e.do("GET", "/api/me", "198.51.100.211", "okhttp/4.12", "Authorization: Bearer x.y"); isGuardDeny(w) {
		t.Errorf("токентой okhttp /api: %d", w.Code)
	}
	if w := e.do("POST", "/api/hit", "198.51.100.212", "curl/8.0"); isGuardDeny(w) {
		t.Errorf("POST /api curl: %d", w.Code)
	}
}

func TestBotGuardWebhooksNeverBlocked(t *testing.T) {
	e := newBG(t, nil)
	ip := "198.51.100.77"
	e.do("GET", hpPath(), ip, uaChrome)
	if w := e.do("GET", "/", ip, uaChrome); !isBan(w) {
		t.Fatalf("хориг ажиллаагүй: %d", w.Code)
	}
	for _, ua := range []string{"", "Java/1.8.0_351", "okhttp/4.9", "Go-http-client/2.0", "curl/7.68", "python-requests/2.31", "facebookexternalua"} {
		for _, rq := range [][2]string{{"POST", "/api/payments/webhook"}, {"GET", "/api/payments/qpay?id=1"}, {"POST", "/api/payments/qpay?id=1"},
			{"GET", "/api/verify/callback"}, {"GET", "/auth/google/callback?code=x"}, {"POST", "/auth/facebook/data-deletion"},
			{"GET", "/healthz"}, {"GET", "/robots.txt"}, {"GET", "/auth/google-meet/callback"}} {
			for _, src := range []string{ip, "198.51.100.78"} {
				if w := e.do(rq[0], rq[1], src, ua); isGuardDeny(w) {
					t.Errorf("%s %s ua=%q ip=%s: botguard хаалаа (%d)", rq[0], rq[1], ua, src, w.Code)
				}
			}
		}
	}
}

func TestBotGuardSearchEngines(t *testing.T) {
	e := newBG(t, nil)
	e.res.ptr["66.249.66.1"] = []string{"crawl-66-249-66-1.googlebot.com."}
	e.res.host["crawl-66-249-66-1.googlebot.com"] = []string{"66.249.66.1"}
	e.res.ptr["157.55.39.1"] = []string{"msnbot-157-55-39-1.search.msn.com."}
	e.res.host["msnbot-157-55-39-1.search.msn.com"] = []string{"157.55.39.1"}
	e.res.ptr["203.0.113.66"] = []string{"evil.example.net."}
	e.res.ptr["203.0.113.67"] = []string{"crawl-fake.googlebot.com."}
	e.res.host["crawl-fake.googlebot.com"] = []string{"66.249.66.200"}
	e.res.fail["203.0.113.68"] = true
	for _, c := range [][2]string{{"66.249.66.1", uaGoogle}, {"157.55.39.1", uaBing}} {
		for _, p := range []string{"/", "/robots.txt", "/sitemap.xml", "/static/app.js"} {
			if w := e.do("GET", p, c[0], c[1]); w.Code != http.StatusOK {
				t.Errorf("%s %s: %d", c[1][:30], p, w.Code)
			}
		}
		e.do("GET", hpPath(), c[0], c[1])
		for i := 0; i < 400; i++ {
			if w := e.do("GET", fmt.Sprintf("/c/crawl%d", i), c[0], c[1]); isGuardDeny(w) {
				t.Fatalf("баталгаажсан хайлтын системийг хаалаа (%d хуудас): %d", i, w.Code)
			}
		}
		if w := e.do("GET", "/", c[0], c[1]); w.Code != http.StatusOK {
			t.Errorf("урхи/мөлхөлтийн дараа %s: %d", c[0], w.Code)
		}
	}
	for _, ip := range []string{"203.0.113.66", "203.0.113.67", "203.0.113.69"} {
		if w := e.do("GET", "/", ip, uaGoogle); w.Code != http.StatusForbidden {
			t.Errorf("хуурамч Googlebot %s: %d", ip, w.Code)
		}
	}
	if w := e.do("GET", "/", "203.0.113.68", uaGoogle); w.Code != http.StatusOK {
		t.Errorf("DNS алдаатай үед Googlebot хаагдлаа: %d", w.Code)
	}
	if w := e.do("GET", "/", "20.191.45.212", "DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)"); w.Code != http.StatusOK {
		t.Errorf("DuckDuckBot: %d", w.Code)
	}
}

func TestBotGuardSlowDNSFailsOpen(t *testing.T) {
	e := newBG(t, nil)
	e.res.delay = 2 * time.Second
	e.s.bg.dnsWait = 50 * time.Millisecond
	start := time.Now()
	if w := e.do("GET", "/", "66.249.66.9", uaGoogle); w.Code != http.StatusOK {
		t.Fatalf("удаан DNS үед эхний хүсэлт: %d", w.Code)
	}
	if d := time.Since(start); d > time.Second {
		t.Fatalf("хүсэлт DNS-ийг хэт удаан хүлээлээ: %v", d)
	}
}

// Минутад bgDNSPerMin-оос олон шинэ DNS хайлт хийхгүй; хэтэрсэн нь зөөлөн зөвшөөрөл (хаахгүй).
func TestBotGuardDNSPerMinuteCap(t *testing.T) {
	e := newBG(t, nil)
	g := e.s.bg
	g.friendly = ratelimit.New(1e6, 1e6)
	soft := 0
	for i := 0; i < bgDNSPerMin+100; i++ {
		ip := fmt.Sprintf("100.64.%d.%d", i/250, i%250+1)
		e.res.ptr[ip] = []string{"x.example.net."} // хуурамч — хайлт хийгдвэл 403
		if g.verifySearch(ip, &searchFamilies[0]) == dnsPending {
			soft++
		}
	}
	e.res.mu.Lock()
	calls := e.res.calls
	e.res.mu.Unlock()
	if calls > bgDNSPerMin {
		t.Fatalf("минутын хязгаар: %d хайлт", calls)
	}
	if soft < 100 {
		t.Fatalf("хязгаараас хэтэрсэн нь зөөлөн байх ёстой: %d", soft)
	}
	e.clk.Add(time.Minute)
	if st := g.verifySearch("100.64.200.1", &searchFamilies[0]); st != dnsSpoof {
		t.Fatalf("дараагийн минутад дахин хайх ёстой: %v", st)
	}
}

func TestBotGuardFriendlyBots(t *testing.T) {
	e := newBG(t, nil)
	friendly := []string{
		"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)",
		"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
		"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
		"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
		"Mozilla/5.0 (compatible; Claude-SearchBot/1.0)", "Mozilla/5.0 (compatible; Claude-User/1.0)",
		"DuckAssistBot/1.2; (+http://duckduckgo.com/duckassistbot.html)",
		"facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", "Twitterbot/1.0", "TelegramBot (like TwitterBot)",
		"WhatsApp/2.23.20.0", "LinkedInBot/1.0", "Slackbot-LinkExpanding 1.0", "Mozilla/5.0 (compatible; Discordbot/2.0)", "Mozilla/5.0 (compatible; vkShare)",
	}
	for i, ua := range friendly {
		ip := fmt.Sprintf("192.0.2.%d", i+1)
		for _, p := range []string{"/", "/og.jpg", "/robots.txt"} {
			if w := e.do("GET", p, ip, ua); w.Code != http.StatusOK {
				t.Errorf("%q %s: %d", ua, p, w.Code)
			}
		}
		if w := e.do("GET", "/static/lab-sim-chem.js", ip, ua); w.Code != http.StatusForbidden {
			t.Errorf("%q lab JS: %d", ua, w.Code)
		}
	}
	ua, ip := friendly[0], "192.0.2.200"
	e.do("GET", hpPath(), ip, ua)
	limited := 0
	for i := 0; i < 60; i++ {
		w := e.do("GET", fmt.Sprintf("/c/p%d", i), ip, ua)
		switch {
		case w.Code == http.StatusTooManyRequests:
			limited++
		case isBan(w):
			t.Fatalf("найрсаг ботыг бандлаа (%d)", i)
		}
	}
	if limited == 0 {
		t.Fatal("найрсаг ботын хурдны хязгаар ажиллаагүй")
	}
}

// Найрсаг UA-г хуурч сайтыг бүхлээр нь татахаас: IP тутамд өдрийн ялгаатай хуудасны дээд тоо (on — 429, log — зөвхөн лог).
func TestBotGuardFriendlyDailyCap(t *testing.T) {
	ua := "Mozilla/5.0 (compatible; Claude-SearchBot/1.0)"
	for _, mode := range []string{BotGuardOn, BotGuardLog} {
		e := newBG(t, func(c *Config) { c.BotGuard.Mode = mode })
		e.s.bg.friendly = ratelimit.New(1e6, 1e6)
		e.s.bg.friendDay = 60
		capped := 0
		for i := 0; i < 150; i++ {
			w := e.do("GET", fmt.Sprintf("/c/day%d", i), "192.0.2.77", ua)
			if w.Code == http.StatusTooManyRequests {
				capped++
				if i < 50 {
					t.Fatalf("%s: хэт эрт хязгаарлалаа (%d)", mode, i)
				}
			} else if isGuardDeny(w) {
				t.Fatalf("%s: найрсаг ботыг хаалаа: %d", mode, w.Code)
			}
		}
		if mode == BotGuardOn && capped == 0 {
			t.Fatal("өдрийн хязгаар ажиллаагүй")
		}
		if mode == BotGuardLog && capped != 0 {
			t.Fatalf("log горимд хязгаарлах ёсгүй: %d", capped)
		}
		// Дараагийн өдөр шинээр.
		if mode == BotGuardOn {
			e.clk.Add(24 * time.Hour)
			if w := e.do("GET", "/c/nextday", "192.0.2.77", ua); w.Code != 404 {
				t.Fatalf("маргааш нь: %d", w.Code)
			}
		}
	}
}

func TestBotGuardHoneypotAndRobots(t *testing.T) {
	e := newBG(t, nil)
	w := e.do("GET", "/", "203.0.113.10", uaChrome, navHdr...)
	if w.Code != 200 || !strings.Contains(w.Body.String(), `<a href="`+hpPath()+`" hidden aria-hidden="true" tabindex="-1" rel="nofollow"></a>`) {
		t.Fatalf("хуудсанд урхины холбоос алга: %d", w.Code)
	}
	// Мөлхөгч (Sec-Fetch-гүй) — энгийн зөрчил: эхний удаа 15 минут.
	w = e.do("GET", hpPath(), "203.0.113.10", uaChrome)
	if !isBan(w) || w.Header().Get("Cache-Control") != "no-store" || retryAfter(w) > 16*time.Minute {
		t.Fatalf("урхи: %d %q %v", w.Code, w.Header().Get("Cache-Control"), retryAfter(w))
	}
	w = e.do("GET", "/", "203.0.113.10", uaChrome, navHdr...)
	if !isBan(w) || !strings.Contains(w.Body.String(), `<script src="/static/bgc.js?v=`) || !strings.Contains(w.Body.String(), `id="bgBan"`) {
		t.Fatalf("хоригийн хуудас (bgc.js): %d", w.Code)
	}
	if w := e.do("GET", "/api/plans", "203.0.113.10", uaChrome); !isBan(w) || !strings.HasPrefix(w.Header().Get("Content-Type"), "application/json") {
		t.Fatalf("API-д JSON хориг: %d %s", w.Code, w.Header().Get("Content-Type"))
	}
	e.clk.Add(16 * time.Minute)
	if w := e.do("GET", "/", "203.0.113.10", uaChrome, navHdr...); w.Code != 200 {
		t.Fatalf("15 минутын дараа: %d", w.Code)
	}
	// Дахин — 1 цаг (шатлал).
	if w := e.do("GET", hpPath(), "203.0.113.10", uaChrome); !isBan(w) || retryAfter(w) < 59*time.Minute || retryAfter(w) > 61*time.Minute {
		t.Fatalf("2 дахь урхи 1 цаг байх ёстой: %v", retryAfter(w))
	}
	// Өчигдрийн токен (кэштэй хуудас) ч урхи; зохиомол /_hp/… — энгийн 404, хориггүй.
	if w := e.do("GET", hpPrefix+hpToken(hpDay(time.Now())-1), "203.0.113.11", uaChrome); !isBan(w) {
		t.Fatalf("өчигдрийн урхи: %d", w.Code)
	}
	for _, p := range []string{"/_hp/x", "/_hp/old0token", hpPrefix + hpToken(hpDay(time.Now())-5)} {
		if w := e.do("GET", p, "203.0.113.12", uaChrome); w.Code != 404 {
			t.Fatalf("%s: 404 хүлээсэн, %d", p, w.Code)
		}
	}
	// Хүн дарсан/бичсэн навигаци хэзээ ч хоригт оруулахгүй (NAT, гар утасны оператор).
	for i, h := range [][]string{{"Sec-Fetch-User: ?1", "Sec-Fetch-Site: same-origin", "Sec-Fetch-Mode: navigate"},
		{"Sec-Fetch-Site: none", "Sec-Fetch-Mode: navigate"}, {"Sec-Fetch-Site: cross-site", "Sec-Fetch-Mode: navigate"}} {
		if w := e.do("GET", hpPath(), "203.0.113.12", uaChrome, h...); w.Code != 404 {
			t.Fatalf("хүний навигаци %d: %d", i, w.Code)
		}
	}
	if w := e.do("GET", "/", "203.0.113.12", uaChrome, navHdr...); w.Code != 200 {
		t.Fatalf("хүний навигацийн дараа: %d", w.Code)
	}
	// same-origin, хэрэглэгч дараагүй (далд холбоос дагасан) — хориг.
	if w := e.do("GET", hpPath(), "203.0.113.13", uaChrome, "Sec-Fetch-Site: same-origin", "Sec-Fetch-Mode: navigate"); !isBan(w) {
		t.Fatalf("далд холбоос дагасан: %d", w.Code)
	}
	if n := e.s.bg.nBans.Load(); n != 4 {
		t.Fatalf("хориг: %d", n)
	}

	rb := e.do("GET", "/robots.txt", "203.0.113.10", uaChrome).Body.String()
	for _, want := range []string{"User-agent: *\nAllow: /\n", "Disallow: /api/\n", "Disallow: /_hp/\n", "User-agent: GPTBot\n", "User-agent: CCBot\n",
		"User-agent: ClaudeBot\n", "User-agent: Google-Extended\n", "User-agent: Applebot-Extended\n", "User-agent: AhrefsBot\n",
		"User-agent: Bytespider\n", "User-agent: HTTrack\n", "Disallow: /\n\nSitemap: ", "/sitemap.xml\n"} {
		if !strings.Contains(rb, want) {
			t.Errorf("robots.txt-д %q алга:\n%s", want, rb)
		}
	}
	for _, bad := range []string{"Googlebot", "bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "Claude-User",
		"DuckAssistBot", "Applebot", "YandexBot", "DuckDuckBot"} {
		if strings.Contains(strings.ToLower(rb), "user-agent: "+strings.ToLower(bad)+"\n") {
			t.Errorf("robots.txt %s-ийг хаах ёсгүй", bad)
		}
	}
}

// TestBotGuardClassroom — 40 суралцагч нэг NAT IP, нэг ижил UA (сургуулийн компьютерийн анги), 30 минут.
// Хөтөч бүр эхний хуудсаараа /api/hit (эсвэл лабораторид /api/bgc)-ээр cookie авч, түүнээс хойш тусдаа тоологдоно.
// Хэзээ ч хориглогдохгүй.
func TestBotGuardClassroom(t *testing.T) {
	type variant struct {
		name     string
		ua       string
		page     []string // хуудасны толгой (хуучин iPad — Sec-Fetch-гүй)
		js       []string // скрипт/fetch-ийн толгой
		browse   bool     // суралцагч бүр өөр өөр сургалт үзнэ
		labsets  int      // хэдэн өөр салбарын лаборатори
		noCookie bool     // хөтөч cookie хадгалдаггүй
	}
	ref := "Referer: http://example.com/lab"
	for _, v := range []variant{
		{"modern-same-lesson", uaChrome, navHdr, scriptHdr, false, 2, false},
		{"old-ipads-no-secfetch", uaOldIPad, nil, []string{ref}, false, 3, false},
		{"modern-free-browse", uaChrome, navHdr, scriptHdr, true, 38, false},
		{"old-ipads-cookies-blocked", uaOldIPad, nil, []string{ref}, true, 38, true},
	} {
		t.Run(v.name, func(t *testing.T) {
			e := newBG(t, nil)
			ip := "202.131.1.10"
			rng := rand.New(rand.NewSource(1))
			cookies := make([]string, 40)
			fail := func(w *httptest.ResponseRecorder, what string) {
				if isGuardDeny(w) {
					t.Fatalf("анги хориглогдлоо: %s (%d)", what, w.Code)
				}
			}
			for minute := 0; minute < 30; minute++ {
				for s := 0; s < 40; s++ {
					pages := []string{"/c/course1", "/lab"}
					if minute == 0 {
						pages = []string{"/", "/login", "/c/course1"}
					}
					if v.browse {
						pages = []string{fmt.Sprintf("/c/course%d", (s*7+minute*3)%60), fmt.Sprintf("/t/teacher%d", (s+minute)%25), "/lab"}
					}
					for _, p := range pages {
						fail(e.do("GET", p, ip, v.ua, hdrs(v.page, cookies[s])...), p)
						if minute == 0 && s%3 == 0 {
							fail(e.do("GET", "/static/app.js", ip, v.ua, hdrs(v.js, cookies[s])...), "app.js")
						}
						path := "/api/hit"
						if p == "/lab" {
							path = "/api/bgc" // лаборатори: bgc.js
						}
						w := e.do("POST", path, ip, v.ua, hdrs(v.js, cookies[s])...)
						fail(w, path)
						if c := bgCookieHdr(w); c != "" && !v.noCookie {
							cookies[s] = c
						}
					}
					// Лаборатори: суралцагч минутад 2–3 туршилт нээнэ (санамсаргүй салбар, нэг салбарт 1–2 файл).
					for k := 0; k < 2+rng.Intn(2); k++ {
						lab := fmt.Sprintf("/static/lab-sim-f%d.js?v=1", rng.Intn(v.labsets))
						fail(e.do("GET", lab, ip, v.ua, hdrs(v.js, cookies[s])...), lab)
					}
				}
				e.clk.Add(time.Minute)
			}
			if n := e.s.bg.nBans.Load() + e.s.bg.nWouldBan.Load(); n != 0 {
				t.Fatalf("хориг: %d", n)
			}
		})
	}
}

// Шүүмжлэгчийн загвар: 40 нэрээ нууцалсан суралцагч (cookie-гүй) 2 минутын дотор 2–3 лаборатори нээх, 1000 удаа.
func TestBotGuardLabClassSimulation(t *testing.T) {
	g := newBotGuard(BotGuardConfig{Mode: BotGuardOn}, nil, bgDeps{})
	rng := rand.New(rand.NewSource(7))
	for _, old := range []bool{false, true} {
		for trial := 0; trial < 1000; trial++ {
			st := &bgIP{}
			now := g.epoch.Add(time.Duration(trial) * time.Hour)
			for s := 0; s < 40; s++ {
				for k := 0; k < 2+rng.Intn(2); k++ {
					r := httptest.NewRequest("GET", fmt.Sprintf("/static/lab-sim-f%d.js", rng.Intn(38)), nil)
					if old {
						r.Header.Set("Referer", "http://"+r.Host+"/lab")
					} else {
						r.Header.Set("Sec-Fetch-Dest", "script")
					}
					if g.labBrowser(r) {
						continue // хөтчийн татлага тоологдохгүй
					}
					if g.labRule(st, now, r.URL.Path) != "" {
						t.Fatalf("анги лабораторийн дүрэмд өртлөө (old=%v)", old)
					}
				}
			}
		}
	}
}

// crawl — мөлхөгчийг дуурайна; хориглогдсон хүсэлтийн дугаарыг (1-ээс) буцаана, 0 = хориглогдоогүй.
func (e *bgEnv) crawl(ip, ua string, n int, step time.Duration, js bool, extra ...string) int {
	for i := 1; i <= n; i++ {
		var hdr []string
		if js {
			hdr = navHdr
		}
		w := e.do("GET", fmt.Sprintf("/c/page%d", i), ip, ua, hdrs(hdr, extra...)...)
		if isBan(w) {
			return i
		}
		if js {
			e.do("POST", "/api/hit", ip, ua, hdrs(scriptHdr, extra...)...)
		}
		e.clk.Add(step)
	}
	return 0
}

func TestBotGuardCrawlerBanned(t *testing.T) {
	e := newBG(t, nil)
	if n := e.crawl("198.18.0.1", uaChrome, 200, 333*time.Millisecond, false); n == 0 || n > 41 {
		t.Fatalf("JS-гүй мөлхөгч %d-д хориглогдсон (≤41 хүлээсэн)", n)
	}
	if n := e.crawl("198.18.0.2", uaChrome, 400, 400*time.Millisecond, true); n == 0 || n > bgBurstPages+1 {
		t.Fatalf("JS мөлхөгч %d-д (≤%d хүлээсэн)", n, bgBurstPages+1)
	}
	if n := e.crawl("198.18.0.3", uaChrome, 1000, 2*time.Second, true); n == 0 || n > bgWidePages+1 {
		t.Fatalf("удаан мөлхөгч %d-д (≤%d хүлээсэн)", n, bgWidePages+1)
	}
	// Лабораторийн файлыг скриптээр (Sec-Fetch-гүй, Referer-гүй) бөөнөөр — 12 дахь файлд.
	ip, banned := "198.18.0.4", 0
	for i := 0; i < 38 && banned == 0; i++ {
		if w := e.do("GET", fmt.Sprintf("/static/lab-sim-f%d.js", i), ip, uaChrome); isBan(w) {
			banned = i + 1
		}
	}
	if banned != bgLabBare {
		t.Fatalf("lab файл хусагч %d-д (%d хүлээсэн)", banned, bgLabBare)
	}
}

// Cookie-тэй (JS ажиллуулдаг) мөлхөгч — зөвхөн тэр cookie хоригдоно; нэг IP-ийн бусад хөтөч, cookie-гүй хүсэлт хэвийн.
func TestBotGuardPerClientBan(t *testing.T) {
	e := newBG(t, nil)
	ip := "198.18.5.5"
	bot := e.cookieFor(t, ip, uaChrome)
	kid := e.cookieFor(t, ip, uaChrome)
	if n := e.crawl(ip, uaChrome, 400, 400*time.Millisecond, true, bot); n == 0 || n > bgBurstPages+1 {
		t.Fatalf("cookie-тэй мөлхөгч %d-д", n)
	}
	if !isBan(e.do("GET", "/", ip, uaChrome, hdrs(navHdr, bot)...)) {
		t.Fatal("мөлхөгчийн cookie хоригтой байх ёстой")
	}
	if w := e.do("GET", "/", ip, uaChrome, hdrs(navHdr, kid)...); w.Code != 200 {
		t.Fatalf("нэг IP-ийн өөр хөтөч: %d", w.Code)
	}
	if w := e.do("GET", "/", ip, uaChrome, navHdr...); w.Code != 200 {
		t.Fatalf("нэг IP-ийн cookie-гүй хүсэлт: %d", w.Code)
	}
	// Урхи cookie-тэй бол тэр cookie-г л хорино.
	ip2 := "198.18.5.6"
	c := e.cookieFor(t, ip2, uaChrome)
	e.do("GET", hpPath(), ip2, uaChrome, c)
	if !isBan(e.do("GET", "/", ip2, uaChrome, c)) || isBan(e.do("GET", "/", ip2, uaChrome, navHdr...)) {
		t.Fatal("урхи: зөвхөн cookie хоригдох ёстой")
	}
	// Cookie сольж зугтах: IP тутамд олголт хязгаартай.
	issued := 0
	for i := 0; i < 300; i++ {
		if e.do("POST", "/api/bgc", "198.18.5.7", uaChrome).Header().Get("X-BG") == "1" {
			issued++
		}
	}
	if issued > 101 || issued < 50 {
		t.Fatalf("cookie олголт: %d", issued)
	}
	// Хуурамч cookie — cookie-гүйтэй адил (IP-гаар).
	if _, ok := e.s.bg.clientID(httptest.NewRequest("GET", "/", nil)); ok {
		t.Fatal("cookie-гүй")
	}
	r := httptest.NewRequest("GET", "/", nil)
	r.Header.Set("Cookie", bgCookie+"=0123456789abcdef01.forged")
	if _, ok := e.s.bg.clientID(r); ok {
		t.Fatal("хуурамч cookie хүлээн авлаа")
	}
}

func TestBotGuardEscalationAndExpiry(t *testing.T) {
	e := newBG(t, nil)
	ip := "198.18.1.1"
	want := []time.Duration{15 * time.Minute, time.Hour, 24 * time.Hour}
	for round, d := range want {
		if n := e.crawl(ip, uaChrome, 200, 300*time.Millisecond, false); n == 0 {
			t.Fatalf("%d-р удаа хориглогдсонгүй", round+1)
		}
		if !isBan(e.do("GET", "/", ip, uaChrome)) {
			t.Fatalf("хориг хэвээр байх ёстой")
		}
		e.clk.Add(d - time.Minute)
		if !isBan(e.do("GET", "/", ip, uaChrome)) {
			t.Fatalf("%v хоригийн дуусахаас өмнө нээгдлээ", d)
		}
		e.clk.Add(2 * time.Minute)
		if w := e.do("GET", "/", ip, uaChrome, navHdr...); w.Code != 200 {
			t.Fatalf("%v-ийн дараа нээгдээгүй: %d", d, w.Code)
		}
		e.clk.Add(11 * time.Minute)
	}
	e.crawl(ip, uaChrome, 200, 300*time.Millisecond, false)
	e.clk.Add(23 * time.Hour)
	if !isBan(e.do("GET", "/", ip, uaChrome)) {
		t.Fatal("4 дэх зөрчил 24 цаг байх ёстой")
	}
	e.clk.Add(26 * time.Hour)
	e.crawl(ip, uaChrome, 200, 300*time.Millisecond, false)
	e.clk.Add(16 * time.Minute)
	if w := e.do("GET", "/", ip, uaChrome, navHdr...); w.Code != 200 {
		t.Fatalf("мартагдсан зөрчил: 15 минутын хориг хүлээсэн, %d", w.Code)
	}
}

// B1: Bearer токен зөвхөн /api-д (жинхэнэ) хоригоос чөлөөлнө; хуудас, lab-д токен тоололтыг алгасахгүй.
func TestBotGuardBearerOnlyForAPI(t *testing.T) {
	e := newBG(t, nil)
	tok, _ := register(t, e.srv, "bgstud", "student")
	auth := "Authorization: Bearer " + tok
	// Токентой мөлхөгч — хуудсаар ч хориглогдоно.
	if n := e.crawl("198.18.2.3", uaChrome, 200, 333*time.Millisecond, false, auth); n == 0 || n > 41 {
		t.Fatalf("токентой хуудасны мөлхөгч: %d", n)
	}
	if !isBan(e.do("GET", "/", "198.18.2.3", uaChrome, auth)) {
		t.Fatal("хуудсанд токен хоригоос чөлөөлөх ёсгүй")
	}
	ip := "198.18.2.1"
	e.do("GET", hpPath(), ip, uaChrome)
	if !isBan(e.do("GET", "/api/me", ip, uaChrome)) {
		t.Fatal("токенгүй хүсэлт хориглогдох ёстой")
	}
	if w := e.do("GET", "/api/me", ip, uaChrome, auth); w.Code != 200 {
		t.Fatalf("нэвтэрсэн хэрэглэгч хоригтой IP-аас /api: %d", w.Code)
	}
	guest, _, _ := e.s.tokens.SignGuest("Зочин")
	gone, _ := e.s.tokens.SignUser("no-such-user", "student", "x") // устгагдсан/байхгүй — liveUser
	for _, bad := range []string{guest, gone, "forged.token"} {
		if !isBan(e.do("GET", "/api/me", ip, uaChrome, "Authorization: Bearer "+bad)) {
			t.Fatalf("хүчингүй токен хоригоос чөлөөлөв: %.20s", bad)
		}
	}
}

// M2: хоригтой IP-д ч хэрэглэгчийн медиа, самбарын зураг, хянагчийн хуудас хаагдахгүй; cookie-тэй хөтөч ажилласаар;
// хоригийн хуудаснаас JS-тэй хөтөч cookie авч орно.
func TestBotGuardBanCollateral(t *testing.T) {
	e := newBG(t, nil)
	ip := "198.18.6.6"
	before := e.cookieFor(t, ip, uaChrome) // хоригоос өмнө сайтад орсон хүүхэд
	e.do("GET", hpPath(), ip, uaChrome)
	if !isBan(e.do("GET", "/", ip, uaChrome)) {
		t.Fatal("IP хоригдоогүй")
	}
	for _, p := range []string{"/files/t1/public/a.png", "/api/media/tk/a.mp4", "/board-img/l1/a.png", "/note-img/u1/a.png", "/static/bgc.js"} {
		if w := e.do("GET", p, ip, uaChrome); isGuardDeny(w) {
			t.Errorf("%s хаагдлаа: %d", p, w.Code)
		}
	}
	if w := e.do("GET", "/", ip, uaChrome, hdrs(navHdr, before)...); w.Code != 200 {
		t.Fatalf("cookie-тэй хөтөч: %d", w.Code)
	}
	if w := e.do("GET", "/static/lab-sim-chem.js", ip, uaChrome, hdrs(scriptHdr, before)...); w.Code != 200 {
		t.Fatalf("cookie-тэй хөтөч lab: %d", w.Code)
	}
	// Хянагчийн хуудас (ADMIN_PATH) + түүний asset: хуудас cookie олгоно.
	w := e.do("GET", e.s.adminPath(), ip, uaChrome, navHdr...)
	adm := bgCookieHdr(w)
	if w.Code != 200 || adm == "" {
		t.Fatalf("хянагчийн хуудас: %d cookie=%q", w.Code, adm)
	}
	if w := e.do("GET", "/static/admin.js", ip, uaChrome, hdrs(scriptHdr, adm)...); w.Code != 200 {
		t.Fatalf("хянагчийн asset: %d", w.Code)
	}
	// JS сорил: POST /api/bgc → cookie → хуудас нээгдэнэ.
	w = e.do("POST", "/api/bgc", ip, uaChrome, "Sec-Fetch-Site: same-origin", "Sec-Fetch-Mode: cors")
	c := bgCookieHdr(w)
	if w.Code != http.StatusNoContent || w.Header().Get("X-BG") != "1" || c == "" {
		t.Fatalf("bgc: %d %q", w.Code, w.Header().Get("X-BG"))
	}
	if w := e.do("GET", "/", ip, uaChrome, hdrs(navHdr, c)...); w.Code != 200 {
		t.Fatalf("сорилын дараа: %d", w.Code)
	}
	if w := e.do("POST", "/api/bgc", ip, uaChrome, c); w.Code != http.StatusNoContent || w.Header().Get("X-BG") != "" {
		t.Fatalf("cookie-тэй bgc дахин олгох ёсгүй: %d %q", w.Code, w.Header().Get("X-BG"))
	}
	if w := e.do("GET", "/api/bgc", ip, uaChrome); w.Code != http.StatusMethodNotAllowed {
		t.Fatalf("GET bgc: %d", w.Code)
	}
	// Cookie шинж: HttpOnly, SameSite=Lax, Path=/.
	for _, ck := range e.do("POST", "/api/bgc", "198.18.6.7", uaChrome).Result().Cookies() {
		if ck.Name == bgCookie && (!ck.HttpOnly || ck.SameSite != http.SameSiteLaxMode || ck.Path != "/") {
			t.Fatalf("cookie шинж: %+v", ck)
		}
	}
	// lab.html bgc.js-ийг ачаална.
	if b := e.do("GET", "/lab", "198.18.6.8", uaChrome, navHdr...).Body.String(); !strings.Contains(b, `src="/static/bgc.js?v=`) {
		t.Fatal("lab.html-д bgc.js алга")
	}
}

// BOTGUARD=log: UA дүрэм, хуурамч хайлтын бот хэрэгжинэ; урхи, зан төлөв зөвхөн логлогдоно.
func TestBotGuardLogMode(t *testing.T) {
	var buf bytes.Buffer
	var mu sync.Mutex
	e := newBGLog(t, &lockedWriter{w: &buf, mu: &mu}, func(c *Config) { c.BotGuard.Mode = BotGuardLog; c.AdminEmails = []string{"boss@x.mn"} })
	if w := e.do("GET", "/", "198.18.7.1", uaHTTrack); !isUABlock(w) {
		t.Fatalf("log горимд UA хориг: %d", w.Code)
	}
	if w := e.do("GET", "/", "198.18.7.2", uaGoogle); w.Code != http.StatusForbidden {
		t.Fatalf("log горимд хуурамч Googlebot: %d", w.Code)
	}
	if w := e.do("GET", hpPath(), "198.18.7.3", uaChrome); isGuardDeny(w) {
		t.Fatalf("log горимд урхи хаалаа: %d", w.Code)
	}
	if n := e.crawl("198.18.7.4", uaChrome, 300, 333*time.Millisecond, false); n != 0 {
		t.Fatalf("log горимд мөлхөгчийг хаалаа: %d", n)
	}
	if w := e.do("GET", "/", "198.18.7.3", uaChrome); w.Code != 200 {
		t.Fatalf("log горим: %d", w.Code)
	}
	if e.s.bg.nWouldBan.Load() != 2 || e.s.bg.nBans.Load() != 0 {
		t.Fatalf("would_ban=%d bans=%d", e.s.bg.nWouldBan.Load(), e.s.bg.nBans.Load())
	}
	adm, _ := register(t, e.srv, "boss", "student")
	code, out := call(t, e.srv, "GET", "/api/admin/botguard", adm, "")
	raw, _ := json.Marshal(out)
	if code != 200 || !strings.Contains(string(raw), `"mode":"log"`) || !strings.Contains(string(raw), `"enforced":false`) || !strings.Contains(string(raw), `"would_ban":2`) {
		t.Fatalf("admin: %d %s", code, raw)
	}
	mu.Lock()
	logs := buf.String()
	mu.Unlock()
	if strings.Count(logs, "хориглох байсан") != 2 {
		t.Fatalf("would-ban лог 2 удаа (давхардалгүй) байх ёстой:\n%s", logs)
	}
}

type lockedWriter struct {
	w  io.Writer
	mu *sync.Mutex
}

func (l *lockedWriter) Write(p []byte) (int, error) {
	l.mu.Lock()
	defer l.mu.Unlock()
	return l.w.Write(p)
}

func TestBotGuardModesFromEnv(t *testing.T) {
	env := func(m map[string]string) func(string) string { return func(k string) string { return m[k] } }
	cases := map[string]string{"": BotGuardLog, "log": BotGuardLog, "off": BotGuardOff, "0": BotGuardOff, "on": BotGuardOn,
		"enforce": BotGuardOn, "ON": BotGuardOn, "weird": BotGuardLog}
	for in, want := range cases {
		if c := BotGuardFromEnv(env(map[string]string{"BOTGUARD": in})); c.Mode != want {
			t.Errorf("BOTGUARD=%q: %s (%s хүлээсэн)", in, c.Mode, want)
		}
	}
	if c := BotGuardFromEnv(env(map[string]string{"BOTGUARD_ALLOW_IPS": " 1.2.3.4 , 10.0.0.0/8,"})); len(c.AllowIPs) != 2 {
		t.Fatalf("allow: %v", c.AllowIPs)
	}
}

func TestBotGuardExemptions(t *testing.T) {
	e := newBG(t, func(c *Config) { c.BotGuard.AllowIPs = []string{"10.0.0.0/8", "198.18.9.9", "bad-value"} })
	r := httptest.NewRequest("GET", "/", nil)
	r.RemoteAddr = "127.0.0.1:5555"
	r.Header.Set("User-Agent", "HeadlessChrome/131")
	w := httptest.NewRecorder()
	e.h.ServeHTTP(w, r)
	if w.Code != 200 {
		t.Fatalf("loopback: %d", w.Code)
	}
	for _, ip := range []string{"::1", "127.0.0.1", "10.20.30.40", "198.18.9.9", "::ffff:198.18.9.9"} {
		if w := e.do("GET", hpPath(), ip, uaHTTrack); isGuardDeny(w) {
			t.Errorf("%s чөлөөтэй байх ёстой: %d", ip, w.Code)
		}
		if w := e.do("GET", "/", ip, uaHTTrack); w.Code != 200 {
			t.Errorf("%s: %d", ip, w.Code)
		}
	}
	if w := e.do("GET", "/", "198.18.9.10", uaHTTrack); !isUABlock(w) {
		t.Errorf("жагсаалтгүй IP: %d", w.Code)
	}
	env := func(m map[string]string) func(string) string { return func(k string) string { return m[k] } }
	off := newBG(t, func(c *Config) { c.BotGuard = BotGuardFromEnv(env(map[string]string{"BOTGUARD": "off"})) })
	if w := off.do("GET", hpPath(), "198.18.9.11", uaHTTrack); isGuardDeny(w) {
		t.Fatalf("унтраалттай үед урхи: %d", w.Code)
	}
	if w := off.do("GET", "/", "198.18.9.11", uaHTTrack); w.Code != 200 {
		t.Fatalf("унтраалттай үед HTTrack: %d", w.Code)
	}
	// Тэг утгын Config — унтраалттай (бусад тестүүд).
	zero := newBG(t, func(c *Config) { c.BotGuard = BotGuardConfig{} })
	if w := zero.do("GET", "/", "198.18.9.12", uaHTTrack); w.Code != 200 {
		t.Fatalf("тэг Config: %d", w.Code)
	}
}

// TRUST_PROXY үед X-Real-IP ирэхгүй (loopback) — нэг удаа WARN.
func TestBotGuardProxyHeaderWarning(t *testing.T) {
	var buf bytes.Buffer
	var mu sync.Mutex
	e := newBGLog(t, &lockedWriter{w: &buf, mu: &mu}, nil)
	for i := 0; i < 3; i++ {
		r := httptest.NewRequest("GET", "/", nil)
		r.RemoteAddr = "127.0.0.1:4000"
		r.Header.Set("User-Agent", uaChrome)
		e.h.ServeHTTP(httptest.NewRecorder(), r)
	}
	mu.Lock()
	n := strings.Count(buf.String(), "X-Real-IP ирсэнгүй")
	mu.Unlock()
	if n != 1 {
		t.Fatalf("WARN %d удаа", n)
	}
}

func TestBotGuardAdmin(t *testing.T) {
	e := newBG(t, func(c *Config) { c.AdminEmails = []string{"boss@x.mn"} })
	adm, _ := register(t, e.srv, "boss", "student")
	usr, _ := register(t, e.srv, "pleb", "student")
	longUA := uaChrome + strings.Repeat("Ж", 1000)
	e.do("GET", hpPath(), "198.18.3.3", longUA)
	e.do("GET", hpPath(), "::ffff:198.18.3.4", uaChrome)
	c := e.cookieFor(t, "198.18.3.5", uaChrome)
	e.do("GET", hpPath(), "198.18.3.5", uaChrome, c)
	if code, _ := call(t, e.srv, "GET", "/api/admin/botguard", "", ""); code != http.StatusUnauthorized {
		t.Fatalf("нэвтрээгүй: %d", code)
	}
	if code, _ := call(t, e.srv, "GET", "/api/admin/botguard", usr, ""); code != http.StatusForbidden {
		t.Fatalf("энгийн хэрэглэгч: %d", code)
	}
	if code, _ := call(t, e.srv, "DELETE", "/api/admin/botguard/bans/198.18.3.3", usr, ""); code != http.StatusForbidden {
		t.Fatalf("энгийн хэрэглэгч unban: %d", code)
	}
	code, out := call(t, e.srv, "GET", "/api/admin/botguard", adm, "")
	if code != 200 {
		t.Fatalf("хянагч: %d", code)
	}
	var lst struct {
		Bans []bgBanRow `json:"bans"`
	}
	raw, _ := json.Marshal(out)
	_ = json.Unmarshal(raw, &lst)
	var clientKey string
	seen := map[string]bool{}
	for _, b := range lst.Bans {
		seen[b.Key] = true
		if len(b.UA) > bgTrimLen || len(b.Path) > bgTrimLen {
			t.Fatalf("UA/зам таслагдаагүй: %d", len(b.UA))
		}
		if b.Kind == "client" {
			clientKey = b.Key
		}
		if b.Reason != "honeypot" || !b.Enforced {
			t.Fatalf("мөр: %+v", b)
		}
	}
	if !seen["198.18.3.3"] || !seen["198.18.3.4"] || clientKey == "" || seen["198.18.3.5"] {
		t.Fatalf("жагсаалт: %s", raw)
	}
	for _, k := range []string{"198.18.3.3", "::ffff:198.18.3.4", clientKey} {
		if code, out := call(t, e.srv, "DELETE", "/api/admin/botguard/bans/"+k, adm, ""); code != 200 || out["found"] != true {
			t.Fatalf("unban %s: %d %v", k, code, out)
		}
	}
	if w := e.do("GET", "/", "198.18.3.4", uaChrome, navHdr...); w.Code != 200 {
		t.Fatalf("unban-ий дараа: %d", w.Code)
	}
	if w := e.do("GET", "/", "198.18.3.5", uaChrome, hdrs(navHdr, c)...); w.Code != 200 {
		t.Fatalf("клиент unban-ий дараа: %d", w.Code)
	}
	for _, bad := range []string{"not-an-ip", "c:short"} {
		if code, _ := call(t, e.srv, "DELETE", "/api/admin/botguard/bans/"+bad, adm, ""); code != http.StatusBadRequest {
			t.Fatalf("буруу %s: %d", bad, code)
		}
	}
}

func TestBotGuardMemoryBounds(t *testing.T) {
	e := newBG(t, nil)
	g := e.s.bg
	for i := 0; i < 20000; i++ {
		e.do("GET", "/static/app.css", fmt.Sprintf("10.%d.%d.%d", 100+i/65536, (i/256)%256, i%256), "Wget/1.21")
	}
	if n := g.tracked(); n > bgShards*bgShardCap {
		t.Fatalf("түлхүүрийн тоо хязгаараас хэтэрлээ: %d", n)
	}
	e.do("GET", hpPath(), "198.18.4.4", uaChrome)
	for i := 0; i < 20000; i++ {
		e.do("GET", "/static/app.css", fmt.Sprintf("11.%d.%d.%d", i/65536, (i/256)%256, i%256), "Wget/1.21")
	}
	if !isBan(e.do("GET", "/", "198.18.4.4", uaChrome)) {
		t.Fatal("хоригтой IP шахагдаж гарлаа")
	}
	var list []bgEntry
	for i := 0; i < 5000; i++ {
		list, _, _ = g.touch(list, e.clk.Now(), uint32(i), bgWindow, bgBurstWin, bgPageCap)
	}
	if len(list) > bgPageCap {
		t.Fatalf("хуудасны бүртгэл: %d", len(list))
	}
	for i := 0; i < bgDNSCap+2000; i++ {
		if i%bgDNSPerMin == 0 {
			e.clk.Add(time.Minute)
		}
		g.verifySearch(fmt.Sprintf("172.16.%d.%d", i/256, i%256), &searchFamilies[0])
	}
	time.Sleep(50 * time.Millisecond)
	g.dnsMu.Lock()
	n := len(g.dns)
	g.dnsMu.Unlock()
	if n > bgDNSCap+bgDNSConc {
		t.Fatalf("DNS кэш: %d", n)
	}
	// Найрсаг ботын өдрийн тоолуур: 1 KB, ойролцоо тоо.
	var d bgDayCount
	est := 0
	for i := 0; i < 3000; i++ {
		est = d.add(pathHash(fmt.Sprintf("/c/%d", i)))
	}
	if est < 2700 || est > 3300 {
		t.Fatalf("өдрийн тоолуурын үнэлгээ: %d", est)
	}
	e.clk.Add(48 * time.Hour)
	g.sweep()
	if n := g.tracked(); n > 10 {
		t.Fatalf("цэвэрлэгээний дараа: %d", n)
	}
}
