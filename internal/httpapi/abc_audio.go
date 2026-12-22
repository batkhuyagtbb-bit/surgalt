package httpapi

import (
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

// ---- «Уншиж сурах» тоглоомын хүний дууны бичлэг (abc_audio) ----
// TTS гийгүүлэгчийг үсгийн НЭРЭЭР («эм», «бэ») уншдаг тул үсгийг АВИАГААР нь («м-м-м») хүн бичүүлнэ: хянагч админы
// «Үсгийн дуу» хэсэгт (admin.js) микрофоноор бичиж (WAV, хөтөч дээр тайрч, түвшинг тэгшилнэ) PUT-аар хадгална;
// lab-sim-abc.js GET /api/abc/clips-ээр жагсаалт авч, байгаа бичлэгийг тоглуулна (байхгүй бол хуучнаараа — TTS/сануулга).
//   GET    /api/abc/clips            — нийтийн: [{k, g, text, hint, url}] (url хоосон — бичлэггүй)
//   GET    /abc-audio/<k>.wav?v=…    — нийтийн бичлэг (жилийн кэш; v — өөрчлөгдсөн хугацаа)
//   PUT    /api/admin/abc/clips/{k}  — хянагч: WAV бие (≤ abcMaxWav)
//   DELETE /api/admin/abc/clips/{k}  — хянагч
// Бичлэг дискэнд <AbcAudioDir>/<k>.wav. Түлхүүр зөвхөн доорх жагсаалтаас (abcClips) — дурын нэр бичихгүй.

const abcMaxWav = 3 << 20

type abcClip struct {
	K    string `json:"k"`
	G    string `json:"g"` // letter | word | prompt
	Text string `json:"text"`
	Hint string `json:"hint"`
	URL  string `json:"url"`
}

// abcLetters — үсэг, түлхүүр үг (lab-sim-abc.js KW-тай ижил байх ёстой — abc_audio_test.go шалгана).
var abcLetters = [][2]string{
	{"А", "алим"}, {"Б", "бөмбөг"}, {"В", "вандуй"}, {"Г", "гэр"}, {"Д", "дэвтэр"}, {"Е", "ес"}, {"Ё", "ёотон"}, {"Ж", "жүрж"},
	{"З", "загас"}, {"И", "инээд"}, {"Й", "далай"}, {"К", "кенгуру"}, {"Л", "лууван"}, {"М", "морь"}, {"Н", "нар"}, {"О", "од"},
	{"Ө", "өндөг"}, {"П", "пуужин"}, {"Р", "робот"}, {"С", "сар"}, {"Т", "тэмээ"}, {"У", "уул"}, {"Ү", "үхэр"}, {"Ф", "футболк"},
	{"Х", "хонь"}, {"Ц", "цэцэг"}, {"Ч", "чоно"}, {"Ш", "шувуу"}, {"Щ", "щётка"}, {"Ъ", "явъя"}, {"Ы", "хонины мах"}, {"Ь", "сургууль"},
	{"Э", "эрвээхэй"}, {"Ю", "юбка"}, {"Я", "ямаа"},
}

// abcPrompts — тоглоомын хэллэг (lab-sim-abc.js-ийн «p-…» түлхүүр).
var abcPrompts = [][3]string{
	{"p-say", "Одоо чи хэлээрэй!", "Үсгийн арал: зөв хариулсны дараа хүүхдийг давтаж хэлэхийг урина"},
	{"p-read", "Одоо чи уншаарай!", "Үгийн уул, өгүүлбэрийн цайз, дэлгүүр: бүтээсэн үг, өгүүлбэрээ өөрөө уншихыг урина"},
	{"p-back", "Чи ингэж хэллээ:", "Хүүхдийн бичлэгийг тоглуулахын өмнө"},
	{"p-good", "Сайн байна!", "Хүүхэд хэлж дуусахад"},
	{"p-quiet", "Сонсогдсонгүй. Дахиад чанга хэлээрэй!", "Микрофонд дуу орж ирээгүй үед"},
	{"p-again", "Дахиад нэг уншаарай!", "Яриа танигч буруу уншсан гэж үзсэн үед"},
	{"p-trip", "Үсгүүдийг олж цуглуулаарай!", "Аялал эхлэхэд (үсгийн арал)"},
}

const abcCont = "влмнрсфхш" // сунгаж дуудах авиа (lab-sim-abc.js CONT)

func abcKey(prefix string, ch string) string {
	r, _ := utf8.DecodeRuneInString(strings.ToLower(ch))
	return fmt.Sprintf("%s-%04x", prefix, r)
}

func abcLetterClip(ch string) (text, hint string) {
	lc := strings.ToLower(ch)
	switch lc {
	case "ъ":
		return "Энэ бол хатуугийн тэмдэг", "Тэмдэг — авиагүй; нэрийг нь хэлнэ"
	case "ь":
		return "Энэ бол зөөлний тэмдэг", "Тэмдэг — авиагүй; нэрийг нь хэлнэ"
	case "й":
		return "Энэ бол «й» үсэг", "«й» — богино, хагас «и» авиагаар"
	case "е", "ё", "ю", "я":
		return "Энэ бол «" + lc + "» үсэг", "«" + map[string]string{"е": "йэ", "ё": "йо", "ю": "йү", "я": "йа"}[lc] + "» гэж авиагаар нь"
	case "а", "э", "и", "о", "у", "ө", "ү", "ы":
		return "Энэ бол «" + lc + "» үсэг", "Эгшиг: «" + lc + "» гэж тод"
	}
	if strings.Contains(abcCont, lc) {
		return "Энэ бол «" + lc + "» үсэг", "«" + lc + "-" + lc + "-" + lc + "» гэж сунгаж, авиагаар нь (нэрээр нь биш)"
	}
	return "Энэ бол «" + lc + "» үсэг", "Богино «" + lc + "» авиагаар нь (нэрээр нь биш)"
}

var abcList = func() []abcClip {
	var out []abcClip
	for _, l := range abcLetters {
		t, h := abcLetterClip(l[0])
		out = append(out, abcClip{K: abcKey("l", l[0]), G: "letter", Text: t, Hint: h})
	}
	for _, l := range abcLetters {
		out = append(out, abcClip{K: abcKey("w", l[0]), G: "word", Text: l[1], Hint: "«" + l[0] + "» үсгийн үг — тод, удаан"})
	}
	for _, p := range abcPrompts {
		out = append(out, abcClip{K: p[0], G: "prompt", Text: p[1], Hint: p[2]})
	}
	return out
}()

var abcKnown = func() map[string]bool {
	m := map[string]bool{}
	for _, c := range abcList {
		m[c.K] = true
	}
	return m
}()

// abcAudio — бичлэгийн хувилбарын (mtime) кэш.
type abcAudio struct {
	dir  string
	mu   sync.Mutex
	vers map[string]int64 // nil — хараахан уншаагүй
}

func newAbcAudio(dir string) *abcAudio {
	if dir == "" {
		return nil
	}
	return &abcAudio{dir: dir}
}

func (a *abcAudio) path(k string) string { return filepath.Join(a.dir, k+".wav") }

func (a *abcAudio) versions() map[string]int64 {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vers == nil {
		a.vers = map[string]int64{}
		for k := range abcKnown {
			if st, err := os.Stat(a.path(k)); err == nil && st.Mode().IsRegular() {
				a.vers[k] = st.ModTime().UnixNano()
			}
		}
	}
	out := make(map[string]int64, len(a.vers))
	for k, v := range a.vers {
		out[k] = v
	}
	return out
}

func (a *abcAudio) set(k string, v int64) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vers == nil {
		return
	}
	if v == 0 {
		delete(a.vers, k)
	} else {
		a.vers[k] = v
	}
}

// validWav — RIFF/WAVE, PCM эсвэл IEEE float, 1–2 суваг.
func validWav(b []byte) error {
	if len(b) < 44 || string(b[0:4]) != "RIFF" || string(b[8:12]) != "WAVE" {
		return errors.New("WAV файл биш байна")
	}
	i := 12
	for i+8 <= len(b) {
		id, size := string(b[i:i+4]), int(binary.LittleEndian.Uint32(b[i+4:i+8]))
		if id == "fmt " {
			if size < 16 || i+8+16 > len(b) {
				break
			}
			f := b[i+8:]
			format, ch := binary.LittleEndian.Uint16(f[0:2]), binary.LittleEndian.Uint16(f[2:4])
			if (format != 1 && format != 3) || ch < 1 || ch > 2 {
				return errors.New("зөвхөн PCM WAV (1–2 суваг)")
			}
			return nil
		}
		if size < 0 || size > len(b) {
			break
		}
		i += 8 + size + size%2
	}
	return errors.New("WAV-ийн fmt хэсэг алга")
}

func (s *Server) handleAbcClips(w http.ResponseWriter, r *http.Request) {
	vers := map[string]int64{}
	if s.abc != nil {
		vers = s.abc.versions()
	}
	items := make([]abcClip, len(abcList))
	for i, c := range abcList {
		if v, ok := vers[c.K]; ok {
			c.URL = "/abc-audio/" + c.K + ".wav?v=" + strconv.FormatInt(v, 36)
		}
		items[i] = c
	}
	w.Header().Set("Cache-Control", "public, max-age=60")
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "on": s.abc != nil})
}

func (s *Server) handleAbcAudioFile(w http.ResponseWriter, r *http.Request) {
	k, ok := strings.CutSuffix(r.PathValue("name"), ".wav")
	if !ok || !abcKnown[k] || s.abc == nil {
		http.NotFound(w, r)
		return
	}
	f, err := os.Open(s.abc.path(k))
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer f.Close()
	st, err := f.Stat()
	if err != nil || !st.Mode().IsRegular() {
		http.NotFound(w, r)
		return
	}
	h := w.Header()
	h.Set("Content-Type", "audio/wav")
	h.Set("Cache-Control", "public, max-age=31536000, immutable")
	h.Set("X-Content-Type-Options", "nosniff")
	http.ServeContent(w, r, k+".wav", st.ModTime(), f)
}

func (s *Server) handleAdminAbcClip(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.requireAdmin(w, r); !ok {
		return
	}
	k := r.PathValue("k")
	if !abcKnown[k] {
		writeErr(w, http.StatusNotFound, "ийм бичлэгийн түлхүүр алга")
		return
	}
	if s.abc == nil {
		writeErr(w, http.StatusServiceUnavailable, "бичлэгийн хавтас тохируулаагүй")
		return
	}
	if r.Method == http.MethodDelete {
		if err := os.Remove(s.abc.path(k)); err != nil && !errors.Is(err, os.ErrNotExist) {
			writeErr(w, http.StatusInternalServerError, "устгаж чадсангүй")
			return
		}
		s.abc.set(k, 0)
		w.WriteHeader(http.StatusNoContent)
		return
	}
	b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, abcMaxWav+1))
	if err != nil || len(b) > abcMaxWav {
		writeErr(w, http.StatusRequestEntityTooLarge, "бичлэг хэт урт (3 MB хүртэл)")
		return
	}
	if err := validWav(b); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := os.MkdirAll(s.abc.dir, 0o755); err != nil {
		writeErr(w, http.StatusInternalServerError, "хавтас үүсгэж чадсангүй")
		return
	}
	tmp := s.abc.path(k) + ".tmp"
	if err := os.WriteFile(tmp, b, 0o644); err != nil {
		writeErr(w, http.StatusInternalServerError, "хадгалж чадсангүй")
		return
	}
	if err := os.Rename(tmp, s.abc.path(k)); err != nil {
		_ = os.Remove(tmp)
		writeErr(w, http.StatusInternalServerError, "хадгалж чадсангүй")
		return
	}
	now := time.Now()
	_ = os.Chtimes(s.abc.path(k), now, now)
	v := now.UnixNano()
	if st, err := os.Stat(s.abc.path(k)); err == nil {
		v = st.ModTime().UnixNano()
	}
	s.abc.set(k, v)
	writeJSON(w, http.StatusOK, map[string]any{"k": k, "url": "/abc-audio/" + k + ".wav?v=" + strconv.FormatInt(v, 36), "bytes": len(b)})
}
