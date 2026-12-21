package httpapi

import (
	"io"
	"net/http"
	"net/http/cookiejar"
	"os"
	"regexp"
	"strings"
	"testing"
)

// «Хамтын ажиллагааны лаборатори» (/lab): хуудас, скрипт нь манай серверээс, хувилбартай, inline скриптгүй (CSP);
// бүх туршилтын файл (lab-sim-*.js) static-д байна.
func TestLabPage(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	jar, _ := cookiejar.New(nil)
	cl := &http.Client{Jar: jar}
	if res, err := cl.Post(srv.URL+"/api/lab/k", "", nil); err == nil { // lab-sim-д лабын түлхүүр (lab_guard.go)
		res.Body.Close()
	}
	get := func(p string) (int, string) {
		res, err := cl.Get(srv.URL + p)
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
	// lab.js-ийн SF хүснэгтэд заасан файл бүр байх ёстой (ачаалагдахгүй бол туршилт нээгдэхгүй). Үл хамаарах нь: бүх
	// хөдөлгүүр нь PENDING-д (бэлэн болоогүй, жагсаалтад гардаггүй) байгаа файл. Served lab.js багасгагдсан тул эх файлаас уншина.
	src, err := os.ReadFile("static/lab.js")
	if err != nil {
		t.Fatal(err)
	}
	pending := map[string]bool{}
	if m := regexp.MustCompile(`(?s)const PENDING = new Set\(\[(.*?)\]\)`).FindStringSubmatch(string(src)); m != nil {
		for _, q := range regexp.MustCompile(`"([a-z.]+)"`).FindAllStringSubmatch(m[1], -1) {
			pending[q[1]] = true
		}
	}
	files := map[string]bool{}
	for _, m := range regexp.MustCompile(`(\w+): "(lab-sim-[a-z]+)"`).FindAllStringSubmatch(string(src), -1) {
		files[m[2]] = files[m[2]] || !pending[m[1]]
	}
	if len(files) < 5 {
		t.Fatalf("lab.js-д туршилтын файлын жагсаалт олдсонгүй: %v", files)
	}
	for f, need := range files {
		if !need {
			continue
		}
		if !strings.Contains(js, `"`+f+`"`) {
			t.Errorf("served lab.js-д %s алга", f)
		}
		if c, _ := get("/static/" + f + ".js"); c != 200 {
			t.Errorf("/static/%s.js: %d", f, c)
		}
	}
	if ValidAdminPath("/lab") {
		t.Fatal("/lab нь хянагчийн замд давхцахгүй")
	}
}
