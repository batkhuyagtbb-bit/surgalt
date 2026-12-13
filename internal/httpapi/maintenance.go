package httpapi

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

// ---- Засварын горим (maintenance) ----
// Хянагчийн «бүрэн солих» сэргээлтийн үед (restore.go) сайтын бүх энгийн хүсэлт 503 авна (API — JSON, хуудас — энгийн
// монгол хуудас, WebSocket upgrade татгалзана). Хянагчийн самбар (хуудас, GET API, нэвтрэх/гарах, сэргээлтийн
// төлөв), /healthz, static файл ажиллана. Горим эхлэхэд урт холболт (WebSocket, gRPC Beat stream) шууд цуцлагдана;
// бусад идэвхтэй хүсэлтийг drainGrace хүртэл дуусгаж, дараа нь цуцалж, drainHard хүртэл хүлээнэ — сэргээлт идэвхтэй
// хүсэлт 0 болохоос өмнө санд хүрэхгүй. Ард ажиллах давталтын алхам бүр bgTick-ээр хамгаалагдана.

const (
	maintMsg        = "Систем засвартай байна — түр хүлээнэ үү"
	maintRetryAfter = "120"
	defDrainGrace   = 15 * time.Second // идэвхтэй хүсэлтийг байгалийн жамаар дуусгах хугацаа
	defDrainHard    = 15 * time.Second // цуцалсны дараа хүлээх хугацаа
	defBgPauseWait  = 2 * time.Minute  // ард ажиллаж буй алхам (банкны шилжүүлэг г.м.) дуусахыг хүлээх
)

// maintPage — засварын үеийн HTML хуудас (static файлгүй, inline загвартай).
const maintPage = `<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Засвар — surgalt.mn</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f3f5fa;color:#0f1b45;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:460px;padding:32px 28px;border:1px solid #e3e8f2;border-radius:20px;background:#fff;text-align:center;box-shadow:0 20px 50px -30px rgba(15,27,69,.35)}
h1{margin:0 0 10px;font-size:1.4rem}p{margin:0 0 8px;color:#55617f}b{color:#2f56d6}
</style></head><body><main><h1>Систем засвартай байна</h1><p>Өгөгдлийн санг шинэчилж байна — хэдэн минутын дараа хуудсаа дахин ачаална уу.</p><p><b>surgalt.mn</b></p></main></body></html>`

type maintenance struct {
	on       atomic.Bool
	inflight atomic.Int64 // засварын хамгаалалттай идэвхтэй хүсэлт
	mu       sync.Mutex   // асаах/унтраах
	cur      atomic.Pointer[maintGen]
	// Тестэд богиносгоно (New анхдагчийг тавина).
	drainGrace, drainHard time.Duration
}

// maintGen — нэг «засваргүй үе»-ийн контекстууд: горим эхлэхэд streams шууд, all нь drainGrace-ийн дараа цуцлагдана.
type maintGen struct {
	all, streams             context.Context
	cancelAll, cancelStreams context.CancelFunc
}

func newMaintGen() *maintGen {
	g := &maintGen{}
	g.all, g.cancelAll = context.WithCancel(context.Background())
	g.streams, g.cancelStreams = context.WithCancel(g.all)
	return g
}

// inMaintenance — засварын горим идэвхтэй эсэх.
func (s *Server) inMaintenance() bool { return s.maint.on.Load() }

// InMaintenance — засварын горим (main.go: push илгээгчийг зогсооход).
func (s *Server) InMaintenance() bool { return s.maint.on.Load() }

// maintMW — засварын горимд чөлөөлөгдөөгүй хүсэлтийг 503-аар татгалзана.
func (s *Server) maintMW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if s.maintExempt(r) {
			next.ServeHTTP(w, r)
			return
		}
		s.serveGuarded(next, w, r)
	})
}

// GuardMaintenance — Protobuf/Connect API-д (grpcapi): засварын горимд 503, идэвхтэй хүсэлтийг тоолж, горим
// эхлэхэд контекстыг нь цуцална.
func (s *Server) GuardMaintenance(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { s.serveGuarded(next, w, r) })
}

// serveGuarded — хүсэлтийг тоолж (inflight), горим идэвхтэй бол 503; үгүй бол горим эхлэхэд цуцлагдах контексттэй
// дамжуулна. inflight-ийг эхлээд нэмээд дараа нь горимыг шалгадаг тул (seq-cst atomic) enterMaintenance-ийн дараах
// waitDrain энэ хүсэлтийг заавал харна, эсвэл хүсэлт горимыг харж татгалзана — завсар үлдэхгүй.
func (s *Server) serveGuarded(next http.Handler, w http.ResponseWriter, r *http.Request) {
	m := &s.maint
	m.inflight.Add(1)
	defer m.inflight.Add(-1)
	if m.on.Load() {
		writeMaintenance(w, r)
		return
	}
	g := m.cur.Load()
	parent := g.all
	if longLived(r) {
		parent = g.streams
	}
	ctx, cancel := context.WithCancel(r.Context())
	stop := context.AfterFunc(parent, cancel)
	defer func() {
		stop()
		cancel()
	}()
	next.ServeHTTP(w, r.WithContext(ctx))
}

// longLived — дуусахгүй хүсэлт: WebSocket, gRPC Beat stream. Горим эхлэхэд шууд цуцлагдана (drain-ийг хүлээлгэхгүй).
func longLived(r *http.Request) bool {
	return r.Header.Get("Upgrade") != "" || strings.HasSuffix(r.URL.Path, "/Beat")
}

// maintExempt — засварын горимд ч ажиллах (тоологдохгүй) хүсэлт: /healthz, static, хянагчийн самбарын хуудас, хянагчийн
// GET API (төлөв, жагсаалт, татах), нэвтрэх/гарах, нөөц хуулах (зөвхөн диск), сэргээлт эхлүүлэх (ажлыг өөрөө зохицуулна —
// буцаалт бүтэлгүйтсэн үед засварын горимоос дахин сэргээж засах боломж). Бусад хянагчийн өөрчлөх хүсэлт санд бичдэг тул
// хоригдоно.
func (s *Server) maintExempt(r *http.Request) bool {
	p := r.URL.Path
	switch {
	case p == "/healthz", strings.HasPrefix(p, "/static/"), p == s.adminPath():
		return true
	case strings.HasPrefix(p, "/api/admin/"):
		if r.Method == http.MethodGet || r.Method == http.MethodHead {
			return true
		}
		switch p {
		case "/api/admin/login", "/api/admin/logout", "/api/admin/backups/upload":
			return true
		}
		return r.Method == http.MethodPost && strings.HasPrefix(p, "/api/admin/backups/") && strings.HasSuffix(p, "/restore")
	}
	return false
}

// writeMaintenance — 503: API, WebSocket, gRPC-д JSON; бусад GET-д энгийн HTML хуудас.
func writeMaintenance(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	h.Set("Retry-After", maintRetryAfter)
	h.Set("Cache-Control", "no-store")
	if (r.Method == http.MethodGet || r.Method == http.MethodHead) && !strings.HasPrefix(r.URL.Path, "/api/") && r.Header.Get("Upgrade") == "" {
		h.Set("Content-Type", "text/html; charset=utf-8")
		h.Set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'")
		h.Set("X-Robots-Tag", "noindex")
		w.WriteHeader(http.StatusServiceUnavailable)
		if r.Method == http.MethodGet {
			_, _ = io.WriteString(w, maintPage)
		}
		return
	}
	writeErr(w, http.StatusServiceUnavailable, maintMsg)
}

// enterMaintenance — горимыг асааж урт холболтуудыг шууд цуцална. Өмнө нь асаалттай байсан эсэхийг буцаана.
func (s *Server) enterMaintenance() (wasOn bool) {
	m := &s.maint
	m.mu.Lock()
	defer m.mu.Unlock()
	wasOn = m.on.Swap(true)
	m.cur.Load().cancelStreams()
	return wasOn
}

// exitMaintenance — горимыг унтрааж шинэ контекстын үе эхлүүлнэ.
func (s *Server) exitMaintenance() {
	m := &s.maint
	m.mu.Lock()
	defer m.mu.Unlock()
	if !m.on.Load() {
		return
	}
	old := m.cur.Swap(newMaintGen()) // шинэ үеийг эхэлж тавина: горим унтармагц ирсэн хүсэлт хуучин (цуцлагдсан) үеийг авахгүй
	m.on.Store(false)
	old.cancelAll()
}

// waitDrain — идэвхтэй хүсэлтүүд дуусахыг хүлээнэ: drainGrace хүртэл байгалийн жамаар, дараа нь контекстыг нь цуцалж
// drainHard хүртэл. Дуусахгүй бол алдаа (сэргээлт санд хүрэлгүй цуцлагдана).
func (s *Server) waitDrain(ctx context.Context) error {
	m := &s.maint
	if waitZero(ctx, &m.inflight, m.drainGrace) {
		return nil
	}
	m.cur.Load().cancelAll()
	if waitZero(ctx, &m.inflight, m.drainHard) {
		return nil
	}
	return fmt.Errorf("%d идэвхтэй хүсэлт дуусахгүй байна", m.inflight.Load())
}

func waitZero(ctx context.Context, n *atomic.Int64, d time.Duration) bool {
	deadline := time.Now().Add(d)
	for {
		if n.Load() <= 0 {
			return true
		}
		if ctx.Err() != nil || time.Now().After(deadline) {
			return false
		}
		time.Sleep(10 * time.Millisecond)
	}
}

// bgTick — ард ажиллах давталтын (мэдэгдэл, хандалт, самбар, автомат татах, сануулга, нөөшлөлт) нэг алхам. Засварын
// горимд алгасна; алхам ажиллаж байх үед сэргээлт (pauseBackground) түүнийг дуустал хүлээнэ — TRUNCATE, ачаалалтай
// зэрэг сан руу бичихгүй.
func (s *Server) bgTick(fn func()) {
	if !s.bgMu.TryRLock() {
		return
	}
	defer s.bgMu.RUnlock()
	if s.maint.on.Load() {
		return
	}
	fn()
}

// pauseBackground — ард ажиллаж буй алхмууд дуустал (bgPauseWait хүртэл) хүлээж шинийг зогсооно; resume-ээр сэргээнэ.
func (s *Server) pauseBackground(ctx context.Context) (resume func(), err error) {
	deadline := time.Now().Add(s.bgPauseWait)
	for !s.bgMu.TryLock() {
		if ctx.Err() != nil || time.Now().After(deadline) {
			return nil, errors.New("ард ажиллаж буй ажил дуусахгүй байна")
		}
		time.Sleep(10 * time.Millisecond)
	}
	var once sync.Once
	return func() { once.Do(s.bgMu.Unlock) }, nil
}

// dataCaches — өгөгдлийн сангаас уншсан утгын кэшүүд (сэргээлтийн дараа бүгд цэвэрлэгдэнэ). Server-т шинэ
// *cache.Cache нэмбэл энд нэмнэ (TestResetCachesCoversAll шалгана).
func (s *Server) dataCaches() []interface{ Clear() } {
	return []interface{ Clear() }{s.profiles, s.courses, s.qrs, s.ogs, s.alive, s.planEnds, s.managed, s.clouds,
		s.rosters, s.analyticsAgg, s.journals, s.jmarks, s.grades, s.jstats, s.peers, s.reviewDue, s.blocks, s.dripOpen, s.activeBase}
}

// resetCaches — өгөгдлийн сан бүхэлдээ солигдсоны дараа процесс доторх бүх кэш, санах ойн төлөвийг хаяна (store-ийн
// уншилтын кэш, бичилтийн буферийг store.Replace өөрөө цэвэрлэдэг). Service wrapper (svc/main.go) процессыг дахин
// эхлүүлдэггүй тул restart-ын оронд энд тодорхой цэвэрлэнэ.
func (s *Server) resetCaches() {
	for _, c := range s.dataCaches() {
		c.Clear()
	}
	s.adminInvalidate()
	for _, t := range []*topCache{&s.top, &s.topStu} {
		t.mu.Lock()
		t.at, t.body = time.Time{}, nil
		t.mu.Unlock()
	}
	s.smap.mu.Lock()
	s.smap.at, s.smap.body = time.Time{}, nil
	s.smap.mu.Unlock()
	s.search.mu.Lock()
	s.search.docs, s.search.built = nil, time.Time{}
	s.search.mu.Unlock()
	s.accessReqs.mu.Lock()
	s.accessReqs.m = nil
	s.accessReqs.mu.Unlock()
	s.peerAl.mu.Lock()
	s.peerAl.day, s.peerAl.sent = "", nil
	s.peerAl.mu.Unlock()
	s.seen.last.Clear()
	s.seen.book.mu.Lock()
	s.seen.book.m = nil
	s.seen.book.mu.Unlock()
	n := s.notif
	n.mu.Lock()
	n.views, n.seen, n.msgLast, n.phoneSeen = map[viewKey]*viewAgg{}, map[string]struct{}{}, map[string]time.Time{}, map[string]time.Time{}
	n.mu.Unlock()
	s.hits.mu.Lock()
	s.hits.hs = nil
	s.hits.mu.Unlock()
	// Цагаан самбарын сессүүд: санах ойгоос буулгаж (gone) дараагийн хандалтад шинэ сангаас ачаална.
	h := &s.boards
	h.mu.Lock()
	sessions := h.m
	h.m, h.grants = nil, nil
	h.mu.Unlock()
	for _, bs := range sessions {
		bs.mu.Lock()
		bs.gone = true
		bs.mu.Unlock()
	}
}
