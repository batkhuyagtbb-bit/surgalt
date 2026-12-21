package httpapi

import (
	"bytes"
	"encoding/binary"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"strings"
	"testing"
)

// Go-ийн үсэг/үгийн жагсаалт lab-sim-abc.js-ийн KW-тай ижил; JS-ийн хэрэглэдэг «p-…» түлхүүр бүр жагсаалтад бий.
func TestAbcClipsMatchJS(t *testing.T) {
	src, err := os.ReadFile("static/lab-sim-abc.js")
	if err != nil {
		t.Fatal(err)
	}
	js := string(src)
	if a, b := strings.Index(js, "const KW = {};"), strings.Index(js, "].forEach(([ch, w, e"); a >= 0 && b > a {
		js = js[a:b]
	}
	kw := regexp.MustCompile(`\["(.)", "([^"]+)", "[^"]+"`).FindAllStringSubmatch(js, -1)
	if len(kw) != len(abcLetters) {
		t.Fatalf("KW %d үсэг, Go %d", len(kw), len(abcLetters))
	}
	for i, m := range kw {
		if abcLetters[i][0] != m[1] || abcLetters[i][1] != m[2] {
			t.Errorf("%d: JS %s/%s, Go %s/%s", i, m[1], m[2], abcLetters[i][0], abcLetters[i][1])
		}
	}
	var all strings.Builder
	for _, f := range []string{"lab-sim-abc.js", "lab-sim-abw.js", "lab-sim-abs.js"} {
		b, _ := os.ReadFile("static/" + f)
		all.Write(b)
	}
	for _, m := range regexp.MustCompile(`"(p-[a-z]+)"`).FindAllStringSubmatch(all.String(), -1) {
		if !abcKnown[m[1]] {
			t.Errorf("JS-ийн %s Go-ийн жагсаалтад алга", m[1])
		}
	}
	if abcKey("l", "М") != "l-043c" {
		t.Fatalf("abcKey: %s", abcKey("l", "М"))
	}
}

func testWav(n int) []byte {
	var b bytes.Buffer
	b.WriteString("RIFF")
	_ = binary.Write(&b, binary.LittleEndian, uint32(36+n*2))
	b.WriteString("WAVEfmt ")
	for _, v := range []any{uint32(16), uint16(1), uint16(1), uint32(24000), uint32(48000), uint16(2), uint16(16)} {
		_ = binary.Write(&b, binary.LittleEndian, v)
	}
	b.WriteString("data")
	_ = binary.Write(&b, binary.LittleEndian, uint32(n*2))
	b.Write(make([]byte, n*2))
	return b.Bytes()
}

func TestAbcAudioHandlers(t *testing.T) {
	s := &Server{abc: newAbcAudio(t.TempDir())}
	list := func() map[string]string {
		w := httptest.NewRecorder()
		s.handleAbcClips(w, httptest.NewRequest("GET", "/api/abc/clips", nil))
		var d struct{ Items []abcClip }
		if err := json.Unmarshal(w.Body.Bytes(), &d); err != nil || len(d.Items) != len(abcList) {
			t.Fatalf("жагсаалт: %v %d", err, len(d.Items))
		}
		m := map[string]string{}
		for _, c := range d.Items {
			m[c.K] = c.URL
		}
		return m
	}
	if u := list()["l-043c"]; u != "" {
		t.Fatalf("бичлэггүй үед url: %q", u)
	}
	if validWav(testWav(100)) != nil || validWav([]byte("not a wav file at all, definitely not RIFF....................")) == nil {
		t.Fatal("validWav")
	}
	// Хадгалах (requireAdmin-ийг тойрч дискэнд шууд — хянагчийн шалгалтыг admin тестүүд хамарна)
	if err := os.WriteFile(s.abc.path("l-043c"), testWav(2400), 0o644); err != nil {
		t.Fatal(err)
	}
	s.abc.set("l-043c", 1) // кэш хараахан уншаагүй тул set нь no-op; versions() дискнээс уншина
	u := list()["l-043c"]
	if !strings.HasPrefix(u, "/abc-audio/l-043c.wav?v=") {
		t.Fatalf("url: %q", u)
	}
	req := httptest.NewRequest("GET", "/abc-audio/l-043c.wav", nil)
	req.SetPathValue("name", "l-043c.wav")
	w := httptest.NewRecorder()
	s.handleAbcAudioFile(w, req)
	if w.Code != 200 || w.Header().Get("Content-Type") != "audio/wav" || w.Body.Len() != len(testWav(2400)) {
		t.Fatalf("файл: %d %q %d", w.Code, w.Header().Get("Content-Type"), w.Body.Len())
	}
	for _, bad := range []string{"../x.wav", "zz.wav", "l-043c.mp3"} {
		req := httptest.NewRequest("GET", "/abc-audio/x", nil)
		req.SetPathValue("name", bad)
		w := httptest.NewRecorder()
		s.handleAbcAudioFile(w, req)
		if w.Code != http.StatusNotFound {
			t.Fatalf("%s: %d", bad, w.Code)
		}
	}
}

// lab.js ORDER: «Үсэг үгийн дэлгүүр» (mnread-8) «Үсгийн арал»-ын (mnread-1) дараа, id нь өөрчлөгдөхгүй.
func TestLabOrderMnread(t *testing.T) {
	for _, c := range gameLabs().Cats {
		if c.Key != "mnread" {
			continue
		}
		var ids []string
		for _, l := range c.Labs {
			ids = append(ids, l.ID)
		}
		if got := strings.Join(ids, ","); !strings.HasPrefix(got, "mnread-1,mnread-8,mnread-2,") || len(ids) != 9 {
			t.Fatalf("mnread дараалал: %s", got)
		}
		return
	}
	t.Fatal("mnread алга")
}
