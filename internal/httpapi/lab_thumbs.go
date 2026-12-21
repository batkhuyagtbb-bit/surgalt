package httpapi

import (
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
)

// ---- Лабораторийн жагсаалтын дэлгэцийн зураг (tools/labdev/thumbs.js үүсгэнэ: 560×350 WebP, ~7 KB) ----
//   GET /lab-thumb/<labID>.webp — зураг (жилийн кэш; холбоос ?v=<хувилбар>)
//   GET /api/lab/thumbs        — {"v": хувилбар, "ids": [зурагтай лабууд]} (lab.js нэг удаа татна; 60 сек кэш)
// Зургууд програмд шингэхгүй (exe-ийн хэмжээ) — STORAGE_DIR/lab-thumbs-д.

var labThumbIDRe = regexp.MustCompile(`^[a-z][a-z0-9]{0,15}-\d{1,3}$`)

type labThumbs struct {
	dir string
	mu  sync.Mutex
	at  time.Time
	v   string
	ids []string
}

func newLabThumbs(dir string) *labThumbs {
	if dir == "" {
		return nil
	}
	return &labThumbs{dir: dir}
}

func (t *labThumbs) list() (string, []string) {
	t.mu.Lock()
	defer t.mu.Unlock()
	if time.Since(t.at) < time.Minute && t.at != (time.Time{}) {
		return t.v, t.ids
	}
	ids := []string{}
	h := sha256.New()
	if es, err := os.ReadDir(t.dir); err == nil {
		for _, e := range es {
			id, ok := strings.CutSuffix(e.Name(), ".webp")
			if !ok || e.IsDir() || !labThumbIDRe.MatchString(id) {
				continue
			}
			ids = append(ids, id)
			if fi, err := e.Info(); err == nil {
				h.Write([]byte(id + fi.ModTime().UTC().Format(time.RFC3339Nano)))
			}
		}
	}
	sort.Strings(ids)
	t.v, t.ids, t.at = hex.EncodeToString(h.Sum(nil))[:10], ids, time.Now()
	return t.v, t.ids
}

func (s *Server) handleLabThumbs(w http.ResponseWriter, r *http.Request) {
	v, ids := "", []string{}
	if s.thumbs != nil {
		v, ids = s.thumbs.list()
	}
	w.Header().Set("Cache-Control", "public, max-age=60")
	writeJSON(w, http.StatusOK, map[string]any{"v": v, "ids": ids})
}

func (s *Server) handleLabThumb(w http.ResponseWriter, r *http.Request) {
	id, ok := strings.CutSuffix(r.PathValue("name"), ".webp")
	if !ok || !labThumbIDRe.MatchString(id) || s.thumbs == nil {
		http.NotFound(w, r)
		return
	}
	f, err := os.Open(filepath.Join(s.thumbs.dir, id+".webp"))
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
	h.Set("Content-Type", "image/webp")
	h.Set("Cache-Control", "public, max-age=31536000, immutable")
	h.Set("X-Content-Type-Options", "nosniff")
	http.ServeContent(w, r, id+".webp", st.ModTime(), f)
}

// pageLabCat: GET /lab/{cat} — салбарын тусдаа хуудас (lab_catalog.go labCatPage); үл мэдэгдэх салбар → /lab.
func (s *Server) pageLabCat(w http.ResponseWriter, r *http.Request) {
	pg, ok := labCatPage(r.PathValue("cat"))
	if !ok {
		http.Redirect(w, r, "/lab", http.StatusFound)
		return
	}
	s.labPage(w, r, pg)
}
