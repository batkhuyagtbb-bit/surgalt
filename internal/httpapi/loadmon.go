package httpapi

import (
	"bufio"
	"context"
	"encoding/json"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

// Ачааллын хяналт (хянагчийн «Ачаалал» хуудас): хүсэлт бүрийн хугацааг зам (route)-аар нь нэгтгэж, минут тутмын
// хүсэлтийн тоо, зэрэг боловсруулж буй хүсэлт, процессын ба серверийн CPU, санах ойг сүүлийн 24 цагаар хадгална.
// Хамгийн их ачаалал (оргил) хэзээ, ямар байсныг тэмдэглэнэ — аль замыг хурдлуулах, сервер хэзээ дутахыг тоогоор харна.
// Бүгд санах ойд; LoadFile тохируулсан бол минут тутам файлд хадгалж, дахин асахад сэргээнэ (deploy-оор арилахгүй).

const (
	loadMinutes  = 24 * 60
	loadSample   = 5 * time.Second
	loadSlowMs   = 800 // үүнээс удаан хүсэлтийг «удаан хүсэлт»-ийн жагсаалтад бичнэ
	loadSlowKeep = 40
	loadMaxRoute = 600
)

// loadMinute — нэг минутын нэгтгэл.
type loadMinute struct {
	T     int64   `json:"t"`      // минутын эхлэл (unix сек)
	Req   int64   `json:"req"`    // хүсэлтийн тоо
	Err   int64   `json:"err"`    // 5xx алдаа
	DurUs int64   `json:"dur_us"` // нийт боловсруулсан хугацаа (микросекунд; урсгал хүсэлтгүй)
	Timed int64   `json:"timed"`  // хугацаа нь тооцогдсон хүсэлт
	MaxMs int64   `json:"max_ms"` // хамгийн удаан хүсэлт
	Conc  int64   `json:"conc"`   // зэрэг боловсруулж байсан хүсэлтийн оргил
	RPS   float64 `json:"rps"`    // секундын хүсэлтийн оргил (5 сек дунджаар)
	CPU   float64 `json:"cpu"`    // процессын CPU-ийн оргил, % (серверийн бүх цөм = 100)
	Sys   float64 `json:"sys"`    // серверийн нийт CPU-ийн оргил, % (-1: мэдэгдэхгүй)
	Mem   uint64  `json:"mem"`    // процессын санах ойн оргил (байт)
	WS    int64   `json:"ws"`     // шууд холболтын оргил
}

type loadRoute struct {
	Count   int64     `json:"count"`
	Err     int64     `json:"err"`
	TotalUs int64     `json:"total_us"`
	MaxMs   int64     `json:"max_ms"`
	MaxAt   time.Time `json:"max_at"`
}

type loadPeak struct {
	Value float64   `json:"value"`
	At    time.Time `json:"at"`
	Note  string    `json:"note,omitempty"`
}

type loadSlow struct {
	At     time.Time `json:"at"`
	Route  string    `json:"route"`
	Ms     int64     `json:"ms"`
	Status int       `json:"status"`
}

// loadState — файлд хадгалагдах хэсэг.
type loadState struct {
	Since   time.Time             `json:"since"` // бүртгэл эхэлсэн (эсвэл цэвэрлэсэн) мөч
	Minutes []loadMinute          `json:"minutes"`
	Routes  map[string]*loadRoute `json:"routes"`
	Peaks   map[string]loadPeak   `json:"peaks"` // rpm, rps, conc, cpu, sys, mem, ws, slow
	Slow    []loadSlow            `json:"slow"`
}

type loadNow struct {
	At         time.Time `json:"at"`
	RPS        float64   `json:"rps"`
	Conc       int64     `json:"conc"`
	CPU        float64   `json:"cpu"`
	Sys        float64   `json:"sys"`
	Mem        uint64    `json:"mem"`
	Heap       uint64    `json:"heap"`
	WS         int64     `json:"ws"`
	Goroutines int       `json:"goroutines"`
	Cores      int       `json:"cores"`
}

type loadMon struct {
	inflight atomic.Int64
	concPeak atomic.Int64 // одоогийн түүврийн (5 сек) завсар дахь зэрэг хүсэлтийн оргил
	reqs     atomic.Int64 // нийт хүсэлт (секундын хурдыг ялгавраар)

	mu   sync.Mutex
	st   loadState
	now  loadNow
	file string
}

func newLoadMon(file string) *loadMon {
	lm := &loadMon{file: file, st: loadState{Since: time.Now(), Routes: map[string]*loadRoute{}, Peaks: map[string]loadPeak{}}}
	if file == "" {
		return lm
	}
	if b, err := os.ReadFile(file); err == nil {
		var st loadState
		if json.Unmarshal(b, &st) == nil && !st.Since.IsZero() {
			if st.Routes == nil {
				st.Routes = map[string]*loadRoute{}
			}
			if st.Peaks == nil {
				st.Peaks = map[string]loadPeak{}
			}
			lm.st = st
		}
	}
	return lm
}

// minute — одоогийн минутын нэгтгэл (mu түгжээтэй үед дуудна); 24 цагаас хуучныг хаяна.
func (lm *loadMon) minute(now time.Time) *loadMinute {
	t := now.Unix() / 60 * 60
	if n := len(lm.st.Minutes); n > 0 && lm.st.Minutes[n-1].T == t {
		return &lm.st.Minutes[n-1]
	}
	lm.st.Minutes = append(lm.st.Minutes, loadMinute{T: t, Sys: -1})
	if n := len(lm.st.Minutes); n > loadMinutes {
		lm.st.Minutes = append(lm.st.Minutes[:0], lm.st.Minutes[n-loadMinutes:]...)
	}
	return &lm.st.Minutes[len(lm.st.Minutes)-1]
}

func (lm *loadMon) peak(key string, v float64, at time.Time, note string) {
	if p, ok := lm.st.Peaks[key]; !ok || v > p.Value {
		lm.st.Peaks[key] = loadPeak{Value: v, At: at, Note: note}
	}
}

// loadStream — хариу нь хэрэглэгчийн татах хурдаас хамаардаг (файл, видео, зураг) эсвэл урт холболттой замууд:
// хүсэлтийн тоонд орно, харин хариу өгөх хугацааны тооцоонд орохгүй.
func loadStream(route string) bool {
	for _, p := range []string{"/files/", "/api/media/", "/board-img/", "/note-img/", "/api/chat/ws", "/download", "/api/admin/backups"} {
		if strings.Contains(route, p) {
			return true
		}
	}
	return strings.Contains(route, "/upload") || strings.HasSuffix(route, "/files") && strings.HasPrefix(route, "POST ")
}

func (lm *loadMon) record(route string, status int, d time.Duration) {
	now := time.Now()
	ms := d.Milliseconds()
	stream := loadStream(route)
	lm.mu.Lock()
	defer lm.mu.Unlock()
	m := lm.minute(now)
	m.Req++
	if status >= 500 {
		m.Err++
	}
	rs := lm.st.Routes[route]
	if rs == nil {
		if len(lm.st.Routes) >= loadMaxRoute {
			return
		}
		rs = &loadRoute{}
		lm.st.Routes[route] = rs
	}
	rs.Count++
	if status >= 500 {
		rs.Err++
	}
	if stream {
		return
	}
	m.Timed++
	m.DurUs += d.Microseconds()
	if ms > m.MaxMs {
		m.MaxMs = ms
	}
	rs.TotalUs += d.Microseconds()
	if ms > rs.MaxMs {
		rs.MaxMs, rs.MaxAt = ms, now
	}
	if ms >= loadSlowMs {
		lm.st.Slow = append(lm.st.Slow, loadSlow{At: now, Route: route, Ms: ms, Status: status})
		if n := len(lm.st.Slow); n > loadSlowKeep {
			lm.st.Slow = append(lm.st.Slow[:0], lm.st.Slow[n-loadSlowKeep:]...)
		}
		lm.peak("slow", float64(ms), now, route)
	}
}

// loadWriter — хариуны кодыг барина; WebSocket (Hijack), урсгал (Flush)-ыг доод бичигч рүү дамжуулна.
type loadWriter struct {
	http.ResponseWriter
	status int
}

func (w *loadWriter) WriteHeader(code int)        { w.status = code; w.ResponseWriter.WriteHeader(code) }
func (w *loadWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }
func (w *loadWriter) Flush() {
	if f, ok := w.ResponseWriter.(http.Flusher); ok {
		f.Flush()
	}
}
func (w *loadWriter) Hijack() (net.Conn, *bufio.ReadWriter, error) {
	return http.NewResponseController(w.ResponseWriter).Hijack()
}

// loadMW — хүсэлт бүрийг хэмжинэ. Замыг mux-ийн загвараар (ж: "GET /api/courses/{id}") нэгтгэнэ — ID бүрээр биш.
func (s *Server) loadMW(mux *http.ServeMux, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := r.URL.Path
		if strings.HasPrefix(p, "/static/") || p == "/healthz" || p == "/api/chat/ws" {
			next.ServeHTTP(w, r) // статик файл (кэштэй), урт холболтыг тоолохгүй
			return
		}
		lm := s.load
		lm.reqs.Add(1)
		n := lm.inflight.Add(1)
		for {
			old := lm.concPeak.Load()
			if n <= old || lm.concPeak.CompareAndSwap(old, n) {
				break
			}
		}
		_, route := mux.Handler(r)
		if route == "" || route == "/" {
			route = "(бусад) " + r.Method
		}
		lw := &loadWriter{ResponseWriter: w, status: http.StatusOK}
		start := time.Now()
		defer func() {
			lm.inflight.Add(-1)
			lm.record(route, lw.status, time.Since(start))
		}()
		next.ServeHTTP(lw, r)
	})
}

// loadLoop — 5 секунд тутам CPU, санах ой, холболт, хүсэлтийн хурдыг түүвэрлэж, минутын оргил ба нийт оргилыг шинэчилнэ.
func (s *Server) loadLoop(ctx context.Context) {
	lm := s.load
	t := time.NewTicker(loadSample)
	defer t.Stop()
	cores := runtime.NumCPU()
	lastAt, lastCPU, lastReq := time.Now(), procCPUTime(), lm.reqs.Load()
	lastBusy, lastTotal, _ := sysCPUTimes()
	lastSave := time.Now()
	for {
		select {
		case <-ctx.Done():
			lm.save()
			return
		case now := <-t.C:
			wall := now.Sub(lastAt).Seconds()
			if wall <= 0 {
				continue
			}
			cpuT, req := procCPUTime(), lm.reqs.Load()
			cpu := (cpuT - lastCPU).Seconds() / wall / float64(cores) * 100
			rps := float64(req-lastReq) / wall
			sys := -1.0
			if busy, total, ok := sysCPUTimes(); ok {
				if total > lastTotal {
					sys = float64(busy-lastBusy) / float64(total-lastTotal) * 100
				}
				lastBusy, lastTotal = busy, total
			}
			lastAt, lastCPU, lastReq = now, cpuT, req
			var ms runtime.MemStats
			runtime.ReadMemStats(&ms)
			conc := lm.concPeak.Swap(lm.inflight.Load())
			ws := s.hub.Connections()

			lm.mu.Lock()
			lm.now = loadNow{At: now, RPS: rps, Conc: conc, CPU: cpu, Sys: sys, Mem: ms.Sys, Heap: ms.HeapAlloc, WS: ws, Goroutines: runtime.NumGoroutine(), Cores: cores}
			m := lm.minute(now)
			m.Conc, m.RPS, m.CPU, m.Sys = max(m.Conc, conc), max(m.RPS, rps), max(m.CPU, cpu), max(m.Sys, sys)
			m.Mem, m.WS = max(m.Mem, ms.Sys), max(m.WS, ws)
			lm.peak("rps", rps, now, "")
			lm.peak("conc", float64(conc), now, "")
			lm.peak("cpu", cpu, now, "")
			lm.peak("mem", float64(ms.Sys), now, "")
			lm.peak("ws", float64(ws), now, "")
			if sys >= 0 {
				lm.peak("sys", sys, now, "")
			}
			if n := len(lm.st.Minutes); n > 1 { // дууссан минутын хүсэлтийн тоо
				prev := lm.st.Minutes[n-2]
				lm.peak("rpm", float64(prev.Req), time.Unix(prev.T, 0), "")
			}
			lm.mu.Unlock()
			if now.Sub(lastSave) >= time.Minute {
				lastSave = now
				lm.save()
			}
		}
	}
}

func (lm *loadMon) save() {
	if lm.file == "" {
		return
	}
	lm.mu.Lock()
	b, err := json.Marshal(&lm.st)
	lm.mu.Unlock()
	if err != nil {
		return
	}
	_ = os.MkdirAll(filepath.Dir(lm.file), 0o755)
	tmp := lm.file + ".tmp"
	if os.WriteFile(tmp, b, 0o644) == nil {
		_ = os.Rename(tmp, lm.file)
	}
}

type loadRouteRow struct {
	Route string `json:"route"`
	loadRoute
	AvgMs float64 `json:"avg_ms"`
}

// handleAdminLoad: GET /api/admin/load — одоогийн ачаалал, оргилууд, сүүлийн 24 цагийн минут тутмын график,
// хамгийн их цаг зарцуулсан ба хамгийн удаан замууд, удаан хүсэлтийн жагсаалт.
func (s *Server) handleAdminLoad(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.requireAdmin(w, r); !ok {
		return
	}
	lm := s.load
	lm.mu.Lock()
	rows := make([]loadRouteRow, 0, len(lm.st.Routes))
	for k, v := range lm.st.Routes {
		row := loadRouteRow{Route: k, loadRoute: *v}
		if !loadStream(k) && v.Count > 0 {
			row.AvgMs = float64(v.TotalUs) / float64(v.Count) / 1000
		}
		rows = append(rows, row)
	}
	out := map[string]any{"since": lm.st.Since, "now": lm.now, "peaks": lm.st.Peaks,
		"minutes": append([]loadMinute(nil), lm.st.Minutes...), "slow": append([]loadSlow(nil), lm.st.Slow...),
		"slow_ms": loadSlowMs, "started_at": s.started}
	lm.mu.Unlock()
	sort.Slice(rows, func(i, j int) bool { return rows[i].TotalUs > rows[j].TotalUs })
	out["routes"] = rows
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, out)
}

// handleAdminLoadReset: POST /api/admin/load/reset — бүртгэлийг цэвэрлэж шинээр эхлүүлнэ (оновчлол хийсний дараа харьцуулахад).
func (s *Server) handleAdminLoadReset(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.requireAdmin(w, r); !ok {
		return
	}
	lm := s.load
	lm.mu.Lock()
	lm.st = loadState{Since: time.Now(), Routes: map[string]*loadRoute{}, Peaks: map[string]loadPeak{}}
	lm.mu.Unlock()
	lm.save()
	w.WriteHeader(http.StatusNoContent)
}

// warmUp — сервер асмагц хамгийн үнэтэй кэшүүдийг (хайлтын индекс, sitemap) арын горимд урьдчилан бэлдэнэ:
// deploy-ийн дараах эхний хэрэглэгч 1+ секунд хүлээхгүй.
func (s *Server) warmUp(ctx context.Context) {
	wctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	if _, err := s.searchDocs(wctx); err != nil {
		s.log.Warn("warm-up: хайлт", "err", err)
	}
	if _, err := s.sitemap(wctx); err != nil {
		s.log.Warn("warm-up: sitemap", "err", err)
	}
}
