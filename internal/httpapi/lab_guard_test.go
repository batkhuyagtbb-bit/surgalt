package httpapi

import (
	"io"
	"net/http"
	"net/http/cookiejar"
	"strings"
	"testing"
)

// lab-sim-*.js: зөвхөн лабын түлхүүр cookie-тэй, <script> ачаалалтаар, өөрийн сайтаас өгөгдөнө (lab_guard.go).
func TestLabSimGuard(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	jar, _ := cookiejar.New(nil)
	cl := &http.Client{Jar: jar}
	const sim = "/static/lab-sim-chem.js?v=1"
	get := func(c *http.Client, p string, hdr map[string]string) (int, string, http.Header) {
		t.Helper()
		req, _ := http.NewRequest("GET", srv.URL+p, nil)
		for k, v := range hdr {
			req.Header.Set(k, v)
		}
		res, err := c.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		b, _ := io.ReadAll(res.Body)
		return res.StatusCode, string(b), res.Header
	}
	script := map[string]string{"Sec-Fetch-Dest": "script", "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Mode": "no-cors"}

	// Түлхүүргүй — хөтчийн script ачаалалт ч 403.
	if code, body, _ := get(cl, sim, script); code != http.StatusForbidden || !strings.Contains(body, "лабораторийн хуудсаар") {
		t.Fatalf("түлхүүргүй: %d %.80s", code, body)
	}
	// Бусад static хөндөгдөхгүй.
	if code, _, _ := get(cl, "/static/lab.js", nil); code != 200 {
		t.Fatalf("lab.js: %d", code)
	}

	res, err := cl.Post(srv.URL+"/api/lab/k", "", nil)
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != http.StatusNoContent {
		t.Fatalf("/api/lab/k: %d", res.StatusCode)
	}
	var lk *http.Cookie
	for _, c := range res.Cookies() {
		if c.Name == labKeyCookie {
			lk = c
		}
	}
	if lk == nil || lk.Path != "/static/" || !lk.HttpOnly {
		t.Fatalf("sg_lk cookie: %+v", lk)
	}

	code, body, h := get(cl, sim, script)
	if code != 200 || !strings.Contains(body, "SGLab") {
		t.Fatalf("түлхүүртэй script: %d", code)
	}
	if cc := h.Get("Cache-Control"); !strings.HasPrefix(cc, "private,") || !strings.Contains(strings.Join(h.Values("Vary"), ","), "Sec-Fetch-Dest") {
		t.Fatalf("кэшийн толгой: %q %q", cc, h.Values("Vary"))
	}
	// Хуучин хөтөч (Sec-Fetch-гүй) — cookie хангалттай.
	if code, _, _ := get(cl, sim, nil); code != 200 {
		t.Fatalf("Sec-Fetch-гүй, cookie-тэй: %d", code)
	}
	// Cookie-тэй ч: табд шууд нээх, татах (fetch/«Save link as»), өөр сайтаас — 403.
	for _, hd := range []map[string]string{
		{"Sec-Fetch-Dest": "document", "Sec-Fetch-Site": "none", "Sec-Fetch-Mode": "navigate"},
		{"Sec-Fetch-Dest": "empty", "Sec-Fetch-Site": "same-origin"},
		{"Sec-Fetch-Dest": "script", "Sec-Fetch-Site": "cross-site"},
	} {
		if code, _, _ := get(cl, sim, hd); code != http.StatusForbidden {
			t.Fatalf("%v: %d", hd, code)
		}
	}
	// Хуурамч, хугацаа нь дууссан cookie — 403.
	for _, v := range []string{"zzzz.abc", "1.x", "garbage"} {
		req, _ := http.NewRequest("GET", srv.URL+sim, nil)
		req.AddCookie(&http.Cookie{Name: labKeyCookie, Value: v})
		r2, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		r2.Body.Close()
		if r2.StatusCode != http.StatusForbidden {
			t.Fatalf("cookie %q: %d", v, r2.StatusCode)
		}
	}
	// Өөр сайтаас түлхүүр авах — 403.
	req, _ := http.NewRequest("POST", srv.URL+"/api/lab/k", nil)
	req.Header.Set("Sec-Fetch-Site", "cross-site")
	r3, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	r3.Body.Close()
	if r3.StatusCode != http.StatusForbidden {
		t.Fatalf("cross-site /api/lab/k: %d", r3.StatusCode)
	}
}

