package httpapi

import (
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"sync/atomic"
	"testing"
)

// /api/tts: түлхүүргүй бол унтраалттай; нэг (текст, хурд)-ыг Azure руу ганц удаа явуулж дискэнд хадгалаад дараа нь
// кэшээс өгнө; буруу текст 400; өдрийн хязгаар хэтэрвэл 429.
func TestTTS(t *testing.T) {
	off, _ := newTestServer(t)
	defer off.Close()
	if code, m := call(t, off, "GET", "/api/tts", "", ""); code != 200 || m["on"] != false {
		t.Fatalf("түлхүүргүй: %d %v", code, m)
	}
	if res, err := http.Get(off.URL + "/api/tts?t=" + url.QueryEscape("морь")); err != nil || res.StatusCode != 404 {
		t.Fatalf("түлхүүргүй бол 404: %v", res.StatusCode)
	}

	var hits atomic.Int32
	var lastSSML atomic.Value
	az := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hits.Add(1)
		b, _ := io.ReadAll(r.Body)
		lastSSML.Store(string(b))
		if r.Header.Get("Ocp-Apim-Subscription-Key") != "k" || !strings.Contains(r.Header.Get("Content-Type"), "ssml") {
			http.Error(w, "auth", 401)
			return
		}
		w.Header().Set("Content-Type", "audio/mpeg")
		_, _ = w.Write([]byte(strings.Repeat("ID3mp3", 40)))
	}))
	defer az.Close()
	dir := t.TempDir()
	srv, _ := newTestServerWith(t, func(c *Config) { c.TTS = TTSConfig{Key: "k", Endpoint: az.URL, Dir: dir, DailyChars: 12} })
	defer srv.Close()
	if code, m := call(t, srv, "GET", "/api/tts", "", ""); code != 200 || m["on"] != true {
		t.Fatalf("асаалттай: %d %v", code, m)
	}
	get := func(q string) (int, string, string) {
		res, err := http.Get(srv.URL + "/api/tts?" + q)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		b, _ := io.ReadAll(res.Body)
		return res.StatusCode, res.Header.Get("Content-Type"), string(b)
	}
	for i := 0; i < 3; i++ {
		code, ct, body := get("t=" + url.QueryEscape(" Морь  ") + "&r=0.84")
		if code != 200 || ct != "audio/mpeg" || !strings.HasPrefix(body, "ID3") {
			t.Fatalf("%d-р удаа: %d %s", i, code, ct)
		}
	}
	if hits.Load() != 1 {
		t.Fatalf("нэг үгийг ганц удаа нийлэгжүүлэх ёстой: %d", hits.Load())
	}
	if s, _ := lastSSML.Load().(string); !strings.Contains(s, `xml:lang="mn-MN"`) || !strings.Contains(s, "mn-MN-YesuiNeural") || !strings.Contains(s, `rate="-15%"`) || !strings.Contains(s, ">Морь<") {
		t.Fatalf("SSML: %s", s)
	}
	if ents, _ := os.ReadDir(dir); len(ents) != 1 || !strings.HasSuffix(ents[0].Name(), ".mp3") {
		t.Fatalf("кэш файл: %v", ents)
	}
	for _, bad := range []string{"hello", "<b>", strings.Repeat("а", ttsMaxRunes+1), ""} {
		if code, _, _ := get("t=" + url.QueryEscape(bad)); code != 400 {
			t.Errorf("%q: 400 байх ёстой, %d", bad, code)
		}
	}
	// Өдрийн хязгаар (12 тэмдэгт): «Морь» (4) аль хэдийн; «Сайн байна уу» (13) хэтэрнэ → 429, кэшлэгдсэн нь хэвээр 200.
	if code, _, _ := get("t=" + url.QueryEscape("Сайн байна уу")); code != 429 {
		t.Fatalf("өдрийн хязгаар: %d", code)
	}
	if code, _, _ := get("t=" + url.QueryEscape("морь") + "&r=0.85"); code != 200 || hits.Load() != 1 {
		t.Fatalf("кэш (жижиг үсэг, ижил хурд): %d, hits %d", code, hits.Load())
	}
	if ttsRate("9") != 0.85 || ttsRate("0.62") != 0.6 || ttsRate("x") != 0.85 {
		t.Fatal("ttsRate")
	}
}
