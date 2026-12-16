package httpapi

import (
	"context"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"strings"
	"testing"
	"time"

	"surgalt/internal/auth"
	"surgalt/internal/chat"
	"surgalt/internal/files"
	"surgalt/internal/store"
)

// ctxStore — ClickHouse шиг контекстыг хүндэтгэдэг store (санах ойн store ctx-ийг үл тоодог).
type ctxStore struct{ store.Store }

func (c ctxStore) PublishedCourses(ctx context.Context, limit int) ([]store.Course, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	return c.Store.PublishedCourses(ctx, limit)
}

// Каталогийг анх бүтээж буй хүсэлтийн клиент тасарсан ч (ctx цуцлагдсан) каталог хоосон үлдэхгүй.
func TestCatalogSurvivesCancelledRequest(t *testing.T) {
	fs, err := files.New(t.TempDir(), []byte("k"), 10<<20)
	if err != nil {
		t.Fatal(err)
	}
	s := New(Config{TrustProxy: true, DevPayments: true, StorageFreeMB: 10},
		ctxStore{newTestStore(t)}, auth.NewSigner("test", time.Hour), chat.NewHub(), fs, slog.New(slog.NewTextHandler(io.Discard, nil)))
	srv := httptest.NewServer(s.Handler())
	defer srv.Close()
	tt, _ := register(t, srv, "cancelteach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Цуцлалтын сургалт","description":"Хүсэлт тасарсан ч каталогт гарах ёстой, хангалттай урт тайлбартай сургалт юм.","price":0,"published":true}`)
	id := c["id"].(string)
	call(t, srv, "POST", "/api/courses/"+id+"/lessons", tt, `{"title":"Нэг","is_free":true}`)

	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if cat := s.catalog(ctx); len(cat.Courses) != 1 || cat.Courses[0].ID != id {
		t.Fatalf("цуцлагдсан хүсэлтээр бүтээсэн каталог хоосон: %+v", cat.Courses)
	}
}

// /ar.html → /ar нь query-г хадгална (ar.js ?film, ?fit уншдаг).
func TestPermRedirectKeepsQuery(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	for from, to := range map[string]string{"/ar.html": "/ar", "/ar.html?film&fit=2": "/ar?film&fit=2"} {
		res, _ := seoGetRaw(t, srv, from)
		if res.StatusCode != http.StatusMovedPermanently || res.Header.Get("Location") != to {
			t.Errorf("%s → %s: %d %q", from, to, res.StatusCode, res.Header.Get("Location"))
		}
	}
}

// /llms.txt-д багшийн бичсэн гарчиг түүхийгээр ордог тул хөтөч HTML гэж таамаглахгүй (nosniff).
func TestLLMsTxtNoSniff(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	res, _ := seoGetRaw(t, srv, "/llms.txt")
	if res.Header.Get("X-Content-Type-Options") != "nosniff" || !strings.HasPrefix(res.Header.Get("Content-Type"), "text/plain") {
		t.Fatalf("llms.txt: %q %q", res.Header.Get("X-Content-Type-Options"), res.Header.Get("Content-Type"))
	}
}

// CSS: сургалтын замын мөр нь .course-page .hero-inner-тэй ижил өргөнтэй (багшийн чиптэй нэг шулуунд); нэвтэрсэн
// хүнд зочны цэс (.nav-pub) app.js ачаалагдахаас өмнө ч нуугдана.
func TestSEOCSSAlignment(t *testing.T) {
	app, err := os.ReadFile("static/app.css")
	if err != nil {
		t.Fatal(err)
	}
	pub, err := os.ReadFile("static/pub.css")
	if err != nil {
		t.Fatal(err)
	}
	m := regexp.MustCompile(`\.course-page \.hero-inner\{max-width:([^}]+)\}`).FindSubmatch(app)
	if m == nil {
		t.Fatal("app.css: .course-page .hero-inner max-width алга")
	}
	if !strings.Contains(string(pub), ".hero-course>.crumbs{width:100%;max-width:"+string(m[1])+";margin:0 auto 14px;padding:0}") {
		t.Errorf("pub.css: замын мөрийн өргөн hero-inner (%s)-тэй ижил байх ёстой", m[1])
	}
	if !strings.Contains(string(app), ".authed .nav-pub{display:none}") {
		t.Error("app.css: .authed .nav-pub нуугдах ёстой")
	}
}
