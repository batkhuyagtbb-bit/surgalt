package httpapi

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"html"
	"io"
	"math"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"surgalt/internal/ratelimit"
)

// /api/tts — монгол текстийг (тоглоомын лабораторийн үсэг, үе, үг, өгүүлбэр) Azure Speech-ийн монгол neural
// хоолойгоор mp3 болгоно. Утас, таблетад монгол TTS хоолой ихэвчлэн суугаагүй тул хүүхдийн тоглоом үүгээр уншина.
//   - Нэг (текст, хурд)-ыг нэг л удаа нийлэгжүүлж <Dir>/<sha256>.mp3-д хадгална; дараагийнх нь дискнээс (Azure-д очихгүй).
//   - Зардлын хязгаар: зөвхөн монгол кирилл + цэг таслал, ≤ ttsMaxRunes тэмдэгт; ШИНЭ нийлэгжүүлэлт IP тус бүрт
//     ratelimit, өдөрт нийт DailyChars тэмдэгт (Azure-ийн үнэгүй багц сард 500 мянга).
//   - Түлхүүргүй бол {"on":false} — тоглоом төхөөрөмжийн хоолой эсвэл дэлгэцийн сануулгаар үргэлжилнэ.
// GET /api/tts → {"on":bool}; GET /api/tts?t=<текст>&r=<хурд 0.5–1.2> → audio/mpeg.

type TTSConfig struct {
	Key, Region string // Azure Speech (AZURE_SPEECH_KEY, AZURE_SPEECH_REGION)
	Voice       string // анхдагч mn-MN-YesuiNeural
	Dir         string // кэшийн хавтас (STORAGE_DIR/tts)
	DailyChars  int    // өдөрт шинээр нийлэгжүүлэх тэмдэгтийн дээд хэмжээ (0 бол 20000)
	Endpoint    string // тест: Azure-ийн оронд
}

const ttsMaxRunes = 160

var ttsTextRe = regexp.MustCompile(`^[а-яёөүА-ЯЁӨҮ0-9 .,!?…:;'"«»()\-–—]+$`)

type ttsService struct {
	cfg    TTSConfig
	client *http.Client
	lim    *ratelimit.Limiter // шинэ нийлэгжүүлэлт (кэшгүй), IP тус бүрт

	mu       sync.Mutex
	day      string
	used     int
	inflight map[string]chan struct{}
}

func newTTS(c TTSConfig) *ttsService {
	if c.Voice == "" {
		c.Voice = "mn-MN-YesuiNeural"
	}
	if c.DailyChars <= 0 {
		c.DailyChars = 20000
	}
	return &ttsService{cfg: c, client: &http.Client{Timeout: 15 * time.Second}, lim: ratelimit.New(1, 40), inflight: map[string]chan struct{}{}}
}

func (t *ttsService) on() bool {
	return t.cfg.Dir != "" && t.cfg.Key != "" && (t.cfg.Region != "" || t.cfg.Endpoint != "")
}

// ttsNorm — текстийг цэвэрлэж шалгана: илүү зай хасна, урт ба тэмдэгтийн хязгаар.
func ttsNorm(s string) (string, bool) {
	s = strings.Join(strings.Fields(s), " ")
	if s == "" || utf8.RuneCountInString(s) > ttsMaxRunes || !ttsTextRe.MatchString(s) {
		return "", false
	}
	return s, true
}

// ttsRate — 0.5–1.2, 0.05-ийн алхамтай (кэшийн түлхүүр цөөн байна); буруу бол 0.85.
func ttsRate(q string) float64 {
	r, err := strconv.ParseFloat(q, 64)
	if err != nil || r < 0.5 || r > 1.2 {
		r = 0.85
	}
	return float64(int(r*20+0.5)) / 20
}

func (s *Server) handleTTS(w http.ResponseWriter, r *http.Request) {
	t := s.tts
	q := r.URL.Query()
	if !q.Has("t") {
		w.Header().Set("Cache-Control", "no-store")
		writeJSON(w, http.StatusOK, map[string]any{"on": t.on()})
		return
	}
	if !t.on() {
		http.NotFound(w, r)
		return
	}
	text, ok := ttsNorm(q.Get("t"))
	if !ok {
		http.Error(w, "bad text", http.StatusBadRequest)
		return
	}
	rate := ttsRate(q.Get("r"))
	sum := sha256.Sum256([]byte(t.cfg.Voice + "|" + strconv.FormatFloat(rate, 'f', 2, 64) + "|" + strings.ToLower(text)))
	key := hex.EncodeToString(sum[:16])
	path := filepath.Join(t.cfg.Dir, key+".mp3")
	if err := t.ensure(r.Context(), s.clientIP(r), path, key, text, rate); err != nil {
		switch {
		case errors.Is(err, errTTSLimit):
			w.Header().Set("Retry-After", "60")
			http.Error(w, "limit", http.StatusTooManyRequests)
		default:
			s.log.Warn("tts", "err", err)
			http.Error(w, "tts unavailable", http.StatusBadGateway)
		}
		return
	}
	f, err := os.Open(path)
	if err != nil {
		http.Error(w, "tts unavailable", http.StatusBadGateway)
		return
	}
	defer f.Close()
	w.Header().Set("Content-Type", "audio/mpeg")
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	http.ServeContent(w, r, "", time.Time{}, f)
}

var errTTSLimit = errors.New("tts limit")

// ensure — кэшид байхгүй бол нийлэгжүүлж хадгална (нэг түлхүүрийг зэрэг хоёр удаа Azure руу явуулахгүй).
func (t *ttsService) ensure(ctx context.Context, ip, path, key, text string, rate float64) error {
	for {
		if _, err := os.Stat(path); err == nil {
			return nil
		}
		t.mu.Lock()
		if ch, ok := t.inflight[key]; ok {
			t.mu.Unlock()
			select {
			case <-ch:
				continue
			case <-ctx.Done():
				return ctx.Err()
			}
		}
		if !t.lim.Allow(ip) {
			t.mu.Unlock()
			return errTTSLimit
		}
		if d := time.Now().Format("2006-01-02"); d != t.day {
			t.day, t.used = d, 0
		}
		n := utf8.RuneCountInString(text)
		if t.used+n > t.cfg.DailyChars {
			t.mu.Unlock()
			return errTTSLimit
		}
		t.used += n
		ch := make(chan struct{})
		t.inflight[key] = ch
		t.mu.Unlock()

		err := t.synth(path, text, rate)
		t.mu.Lock()
		delete(t.inflight, key)
		if err != nil {
			t.used -= n
		}
		t.mu.Unlock()
		close(ch)
		return err
	}
}

func (t *ttsService) synth(path, text string, rate float64) error {
	url := t.cfg.Endpoint
	if url == "" {
		url = "https://" + t.cfg.Region + ".tts.speech.microsoft.com/cognitiveservices/v1"
	}
	pct := int(math.Round((rate - 1) * 100)) // 0.8 → −20 (int()-ээр −19 болно)
	ssml := `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="mn-MN"><voice name="` + html.EscapeString(t.cfg.Voice) + `">` +
		`<prosody rate="` + fmt.Sprintf("%+d%%", pct) + `">` + html.EscapeString(text) + `</prosody></voice></speak>`
	// Хүсэлтийн контекстээс салгана: хэрэглэгч хүлээлгүй гарсан ч бэлэн бичлэг кэшид үлдэнэ.
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, strings.NewReader(ssml))
	if err != nil {
		return err
	}
	req.Header.Set("Ocp-Apim-Subscription-Key", t.cfg.Key)
	req.Header.Set("Content-Type", "application/ssml+xml")
	req.Header.Set("X-Microsoft-OutputFormat", "audio-24khz-48kbitrate-mono-mp3")
	req.Header.Set("User-Agent", "surgalt-tts")
	res, err := t.client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	body, err := io.ReadAll(io.LimitReader(res.Body, 4<<20))
	if err != nil {
		return err
	}
	if res.StatusCode != http.StatusOK || len(body) < 100 || !bytes.Contains([]byte(res.Header.Get("Content-Type")), []byte("audio")) {
		return fmt.Errorf("azure tts: %d %s", res.StatusCode, strings.TrimSpace(string(body[:min(len(body), 200)])))
	}
	if err := os.MkdirAll(t.cfg.Dir, 0o755); err != nil {
		return err
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, body, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, path)
}
