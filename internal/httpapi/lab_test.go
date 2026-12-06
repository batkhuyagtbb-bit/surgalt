package httpapi

import (
	"io"
	"net/http"
	"regexp"
	"strings"
	"testing"
)

// «Хамтын ажиллагааны лаборатори» (/lab): хуудас, скрипт нь манай серверээс, хувилбартай, inline скриптгүй (CSP);
// бүх туршилтын файл (lab-sim-*.js) static-д байна.
func TestLabPage(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	get := func(p string) (int, string) {
		res, err := http.Get(srv.URL + p)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		b, _ := io.ReadAll(res.Body)
		return res.StatusCode, string(b)
	}
	code, body := get("/lab")
	if code != 200 || !strings.Contains(body, `src="/static/lab.js?v=`+assetVersion+`"`) || !strings.Contains(body, `src="/static/vendor/three-r128.min.js?v=`+assetVersion+`"`) || !strings.Contains(body, `href="/static/lab.css?v=`+assetVersion+`"`) {
		t.Fatalf("/lab: %d", code)
	}
	if regexp.MustCompile(`<script>`).MatchString(body) || strings.Contains(body, " onclick=") || !strings.Contains(body, "data-lab-page") {
		t.Fatal("/lab: inline скрипт байж болохгүй, data-lab-page шаардлагатай")
	}
	code, js := get("/static/lab.js")
	if code != 200 || !strings.Contains(js, "SGLab") {
		t.Fatalf("lab.js: %d", code)
	}
	// lab.js-ийн SF хүснэгтэд заасан файл бүр байх ёстой (ачаалагдахгүй бол туршилт нээгдэхгүй).
	files := map[string]bool{}
	for _, m := range regexp.MustCompile(`"(lab-sim-[a-z]+)"`).FindAllStringSubmatch(js, -1) {
		files[m[1]] = true
	}
	if len(files) < 5 {
		t.Fatalf("lab.js-д туршилтын файлын жагсаалт олдсонгүй: %v", files)
	}
	for f := range files {
		if c, _ := get("/static/" + f + ".js"); c != 200 {
			t.Errorf("/static/%s.js: %d", f, c)
		}
	}
	if ValidAdminPath("/lab") {
		t.Fatal("/lab нь хянагчийн замд давхцахгүй")
	}
}
