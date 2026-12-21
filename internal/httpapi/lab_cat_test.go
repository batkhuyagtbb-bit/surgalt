package httpapi

import (
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// /lab/<салбар> — тусдаа хуудас (data-lab-cat, өөрийн title, canonical, замын мөр); үл мэдэгдэх салбар → /lab.
func TestLabCategoryPage(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	cl := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, err := cl.Get(srv.URL + "/lab/phys")
	if err != nil {
		t.Fatal(err)
	}
	b, _ := io.ReadAll(res.Body)
	res.Body.Close()
	body := string(b)
	if res.StatusCode != 200 {
		t.Fatalf("/lab/phys: %d", res.StatusCode)
	}
	for _, want := range []string{`data-lab-page data-lab-cat="phys"`, `<link rel="canonical" href="`, `/lab/phys"`, "виртуал 3D лаборатори | surgalt.mn</title>", `href="/lab/phys#phys-1"`, "← Бүх салбар"} {
		if !strings.Contains(body, want) {
			t.Errorf("/lab/phys-д %q алга", want)
		}
	}
	if res, err := cl.Get(srv.URL + "/lab/nope"); err != nil || res.StatusCode != http.StatusFound || res.Header.Get("Location") != "/lab" {
		t.Fatalf("/lab/nope: %v %v", err, res)
	}
	_, lab := getPage(t, srv, "/lab")
	if !strings.Contains(lab, `href="/lab/phys"`) {
		t.Error("/lab-ийн серверийн жагсаалтад /lab/phys холбоос алга")
	}
	_, sm := getPage(t, srv, "/sitemap.xml")
	if !strings.Contains(sm, "/lab/phys</loc>") {
		t.Error("sitemap-д /lab/phys алга")
	}
}

func TestLabThumbs(t *testing.T) {
	dir := t.TempDir()
	_ = os.WriteFile(filepath.Join(dir, "phys-1.webp"), []byte("RIFF....WEBPVP8 "), 0o644)
	_ = os.WriteFile(filepath.Join(dir, "bad name.webp"), []byte("x"), 0o644)
	s := &Server{thumbs: newLabThumbs(dir)}
	w := httptest.NewRecorder()
	s.handleLabThumbs(w, httptest.NewRequest("GET", "/api/lab/thumbs", nil))
	if !strings.Contains(w.Body.String(), `"ids":["phys-1"]`) {
		t.Fatalf("жагсаалт: %s", w.Body.String())
	}
	for name, code := range map[string]int{"phys-1.webp": 200, "chem-1.webp": 404, "../x.webp": 404, "phys-1.png": 404} {
		r := httptest.NewRequest("GET", "/lab-thumb/x", nil)
		r.SetPathValue("name", name)
		w := httptest.NewRecorder()
		s.handleLabThumb(w, r)
		if w.Code != code || (code == 200 && w.Header().Get("Content-Type") != "image/webp") {
			t.Errorf("%s: %d %q", name, w.Code, w.Header().Get("Content-Type"))
		}
	}
}
