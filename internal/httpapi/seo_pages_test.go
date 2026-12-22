package httpapi

import (
	"bytes"
	"context"
	"encoding/binary"
	"encoding/json"
	"encoding/xml"
	"image/png"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"strconv"
	"strings"
	"testing"
	"time"
)

// seoGetRaw — redirect дагахгүй GET (301-ийн Location-ийг шалгахад).
func seoGetRaw(t *testing.T, srv *httptest.Server, path string) (*http.Response, []byte) {
	t.Helper()
	req, _ := http.NewRequest("GET", srv.URL+path, nil)
	res, err := http.DefaultTransport.RoundTrip(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(res.Body)
	return res, b
}

type seoFixture struct {
	good, good2, empty, short, locked string // сургалтын ID
}

// seoSeed — баян профайлтай багш (2 бүрэн сургалт, 1 хичээлгүй, 1 тайлбаргүй ганц хичээлтэй, 1 нууц үгтэй) ба
// танилцуулгагүй, зөвхөн хоосон сургалттай «нимгэн» багш.
func seoSeed(t *testing.T, srv *httptest.Server) seoFixture {
	t.Helper()
	tt, _ := register(t, srv, "richteach", "teacher")
	call(t, srv, "PUT", "/api/me/profile", tt, `{"display_name":"Баян Багш","headline":"Физикийн багш","bio":"15 жил физик заасан.","subjects":["Физик"],"links":{}}`)
	mk := func(tok, body string) string {
		code, c := call(t, srv, "POST", "/api/courses", tok, body)
		if code != http.StatusCreated && code != http.StatusOK {
			t.Fatalf("сургалт үүсгэх: %d %v", code, c)
		}
		return c["id"].(string)
	}
	var f seoFixture
	f.good = mk(tt, `{"title":"Механикийн үндэс","description":"Ньютоны хуулиуд, хөдөлгөөн, энерги, импульсийн сэдвийг жишээ бодлоготой тайлбарласан бүрэн сургалт.","price":15000,"published":true}`)
	call(t, srv, "POST", "/api/courses/"+f.good+"/lessons", tt, `{"title":"Ньютоны нэгдүгээр хууль","is_free":true}`)
	f.good2 = mk(tt, `{"title":"Цахилгаан соронзон","price":0,"published":true}`)
	for _, n := range []string{"Цэнэг", "Гүйдэл", "Соронзон орон"} {
		call(t, srv, "POST", "/api/courses/"+f.good2+"/lessons", tt, `{"title":"`+n+`","is_free":true}`)
	}
	f.empty = mk(tt, `{"title":"Хоосон сургалт","description":"Удахгүй хичээл нэмэгдэх бөгөөд одоогоор агуулга байхгүй байгаа туршилтын сургалт юм шүү.","price":0,"published":true}`)
	f.short = mk(tt, `{"title":"test","price":0,"published":true}`)
	call(t, srv, "POST", "/api/courses/"+f.short+"/lessons", tt, `{"title":"нэг","is_free":true}`)
	f.locked = mk(tt, `{"title":"11Б анги","description":"Ангийн дотоод сургалт: зөвхөн нууц үгээр нээгдэх бөгөөд гаднын хүнд зориулаагүй болно.","price":0,"published":true,"access_code":"Анги-11Б"}`)
	for _, n := range []string{"а", "б", "в"} {
		call(t, srv, "POST", "/api/courses/"+f.locked+"/lessons", tt, `{"title":"`+n+`","is_free":true}`)
	}
	t2, _ := register(t, srv, "thinteach", "teacher")
	mk(t2, `{"title":"zzz","price":0,"published":true}`)
	return f
}

// Sitemap: каталог, /lab, хууль зүйн хуудсууд орно; нимгэн (хичээлгүй, тайлбаргүй ганц хичээлтэй, нууц үгтэй) сургалт,
// нимгэн профайл орохгүй. Хуудас бүрийн robots meta нь sitemap-тай нийцнэ (нимгэн → noindex, follow).
func TestSEOSitemapThinRule(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	f := seoSeed(t, srv)

	code, sm := getPage(t, srv, "/sitemap.xml")
	if code != 200 {
		t.Fatalf("sitemap: %d", code)
	}
	var us struct {
		URLs []struct {
			Loc     string `xml:"loc"`
			LastMod string `xml:"lastmod"`
		} `xml:"url"`
	}
	if err := xml.Unmarshal([]byte(sm), &us); err != nil {
		t.Fatalf("sitemap XML: %v", err)
	}
	locs := map[string]string{}
	for _, u := range us.URLs {
		locs[u.Loc] = u.LastMod
	}
	today := time.Now().UTC().Format("2006-01-02")
	for _, p := range []string{"/", "/courses", "/lab", "/ar", "/terms", "/privacy", "/t/richteach", "/c/" + f.good, "/c/" + f.good2} {
		if _, ok := locs[p]; !ok {
			t.Errorf("sitemap-д %s байх ёстой: %v", p, locs)
		}
	}
	for _, p := range []string{"/c/" + f.empty, "/c/" + f.short, "/c/" + f.locked, "/t/thinteach", "/data-deletion", "/login", "/ar.html"} {
		if _, ok := locs[p]; ok {
			t.Errorf("sitemap-д %s орох ёсгүй", p)
		}
	}
	if locs["/c/"+f.good] != today || locs["/courses"] != today {
		t.Errorf("lastmod: сургалт %q, /courses %q (хүлээсэн %s)", locs["/c/"+f.good], locs["/courses"], today)
	}

	const idx, thin = `content="index, follow, max-image-preview:large`, `<meta name="robots" content="noindex, follow">`
	for p, want := range map[string]string{
		"/c/" + f.good: idx, "/c/" + f.good2: idx, "/t/richteach": idx,
		"/c/" + f.empty: thin, "/c/" + f.short: thin, "/c/" + f.locked: thin, "/t/thinteach": thin,
	} {
		code, body := getPage(t, srv, p)
		if code != 200 || !strings.Contains(body, want) {
			t.Errorf("%s (%d): robots meta %q байх ёстой", p, code, want)
		}
		if strings.Count(body, `<meta name="robots"`) != 1 {
			t.Errorf("%s: robots meta нэг л байх ёстой", p)
		}
	}
}

func TestThinRules(t *testing.T) {
	long := strings.Repeat("а", 50)
	for _, c := range []struct {
		locked  bool
		lessons int
		desc    string
		thin    bool
	}{
		{false, 0, long, true},  // хичээлгүй
		{false, 1, "", true},    // цөөн хичээл + тайлбаргүй
		{false, 2, "богино", true},
		{false, 1, long, false}, // цөөн хичээл ч тайлбартай
		{false, 3, "", false},   // тайлбаргүй ч 3+ хичээлтэй
		{true, 10, long, true},  // нууц үгтэй
	} {
		if got := courseThin(c.locked, c.lessons, descRunes(c.desc)); got != c.thin {
			t.Errorf("courseThin(%v, %d, %d тэмдэгт) = %v", c.locked, c.lessons, descRunes(c.desc), got)
		}
	}
	if !bookThin("nom", "") || bookThin("nom", strings.Repeat("т", 20)) || bookThin("Алгебрийн ном", "") {
		t.Error("bookThin: тайлбаргүй БА гарчиг < 5 тэмдэгт үед л нимгэн")
	}
	if !profileThin(PublicTeacher{}, false) || profileThin(PublicTeacher{Bio: "x"}, false) || profileThin(PublicTeacher{Headline: "x"}, false) || profileThin(PublicTeacher{}, true) {
		t.Error("profileThin: bio, headline хоосон БА индекслэгдэх агуулгагүй үед л нимгэн")
	}
	if descRunes("  а  б\n\nв ") != 5 {
		t.Error("descRunes: зай нэгтгэнэ")
	}
}

// lastmod / dateModified нь сургалтад хичээл нэмэгдэхэд шинэчлэгдэнэ (сургалтын UpdatedAt хөдлөөгүй ч).
func TestSEOLastModFollowsLessons(t *testing.T) {
	srv, s, _ := newPlanServer(t)
	tt, _ := register(t, srv, "modteach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Огноо","price":0,"published":true}`)
	cid := c["id"].(string)
	time.Sleep(15 * time.Millisecond)
	call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Шинэ хичээл","is_free":true}`)
	docs, err := s.searchDocs(context.Background())
	if err != nil || len(docs) != 1 {
		t.Fatalf("docs: %v %d", err, len(docs))
	}
	d := docs[0]
	if d.modified.Before(d.course.UpdatedAt) || d.modified.Before(d.course.CreatedAt.Add(10*time.Millisecond)) {
		t.Fatalf("modified (%v) нь хичээл нэмэгдсэн цаг байх ёстой (сургалт %v)", d.modified, d.course.CreatedAt)
	}
	// Сургалтын хуудасны JSON-LD: dateModified = хамгийн шинэ хичээл.
	old := time.Date(2025, 1, 2, 3, 4, 5, 0, time.UTC)
	pc := PublicCourse{Modified: old.Add(48 * time.Hour)}
	pc.Course.ID, pc.Course.Title, pc.Course.CreatedAt, pc.Course.UpdatedAt = "x", "X", old, old
	var doc struct {
		Graph []map[string]any `json:"@graph"`
	}
	if err := json.Unmarshal([]byte(ldCourse(pc, "https://surgalt.mn")), &doc); err != nil {
		t.Fatal(err)
	}
	if got := doc.Graph[0]["dateModified"]; got != "2025-01-04T03:04:05Z" {
		t.Fatalf("dateModified: %v", got)
	}
	crumbs, _ := doc.Graph[1]["itemListElement"].([]any)
	if len(crumbs) != 4 || crumbs[1].(map[string]any)["item"] != "https://surgalt.mn/courses" {
		t.Fatalf("замын мөрөнд /courses байх ёстой: %v", crumbs)
	}
}

// Нүүр ба /courses: сургалт, багш, /lab руу серверээс гарсан <a href> (JS-гүй), түлхүүр үгтэй гарчиг/H1, FAQPage нь
// хуудсанд харагдах асуултаас; каталогт нимгэн, нууц үгтэй сургалт орохгүй.
func TestHomeAndCoursesCatalogue(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	f := seoSeed(t, srv)
	l := labs()

	code, home := getPage(t, srv, "/")
	if code != 200 {
		t.Fatalf("/: %d", code)
	}
	if !strings.Contains(home, "<title>"+homeTitle+"</title>") || !strings.Contains(home, `<h1 class="eyebrow shine home-h1">`+homeH1+`</h1>`) {
		t.Error("нүүр: түлхүүр үгтэй title, H1 байх ёстой")
	}
	if strings.Count(home, "<h1") != 1 {
		t.Errorf("нүүр: H1 нэг л байх ёстой (%d)", strings.Count(home, "<h1"))
	}
	if !strings.Contains(home, `<meta name="description" content="`+homeDesc(l)+`">`) || !strings.Contains(homeDesc(l), approxCount(l.Labs)) {
		t.Error("нүүр: description (лабораторийн тоо каталогоос)")
	}
	for _, want := range []string{`href="/c/` + f.good + `"`, `href="/c/` + f.good2 + `"`, `href="/t/richteach"`, `href="/courses"`, `href="/lab"`,
		"Сур, сур, бас дахин сур", homeAboutQ, strconv.Itoa(len(l.Cats)) + " салбарын " + strconv.Itoa(l.Labs) + " виртуал 3D лаборатори"} {
		if !strings.Contains(home, want) {
			t.Errorf("нүүрэнд %q алга", want)
		}
	}
	for _, bad := range []string{"/c/" + f.empty, "/c/" + f.short, "/c/" + f.locked, "/t/thinteach"} {
		if strings.Contains(home, `href="`+bad+`"`) {
			t.Errorf("нүүрэнд нимгэн хуудас руу холбоос байх ёсгүй: %s", bad)
		}
	}
	// JSON-LD: эхнийх нь WebSite + Organization (logo-той), дараагийнх нь FAQPage — асуулт, хариулт бүр хуудсанд харагдана.
	lds := ldRe.FindAllStringSubmatch(home, -1)
	if len(lds) != 2 {
		t.Fatalf("нүүрэнд 2 JSON-LD байх ёстой: %d", len(lds))
	}
	types, _ := ldTypes(t, home)
	logo, _ := types["Organization"]["logo"].(map[string]any)
	if logo == nil || !strings.HasSuffix(logo["url"].(string), "/logo.png") || logo["width"].(float64) != 512 {
		t.Errorf("Organization.logo: %v", types["Organization"]["logo"])
	}
	var faq struct {
		Type string `json:"@type"`
		Main []struct {
			Name   string `json:"name"`
			Answer struct {
				Text string `json:"text"`
			} `json:"acceptedAnswer"`
		} `json:"mainEntity"`
	}
	if err := json.Unmarshal([]byte(lds[1][1]), &faq); err != nil || faq.Type != "FAQPage" || len(faq.Main) < 4 {
		t.Fatalf("FAQPage: %v %+v", err, faq)
	}
	visible := ldRe.ReplaceAllString(home, "")
	for _, q := range faq.Main {
		if !strings.Contains(visible, q.Name) || !strings.Contains(visible, q.Answer.Text) {
			t.Errorf("FAQ-ийн асуулт/хариулт хуудсанд харагдах ёстой: %q", q.Name)
		}
	}

	// /courses
	code, cat := getPage(t, srv, "/courses")
	if code != 200 || !strings.Contains(cat, "<h1>Онлайн сургалтууд</h1>") || !strings.Contains(cat, `<link rel="canonical" href="/courses">`) {
		t.Fatalf("/courses: %d", code)
	}
	for _, want := range []string{`href="/c/` + f.good + `"`, `href="/c/` + f.good2 + `"`, `href="/t/richteach"`, `href="/lab"`, "Механикийн үндэс", "Баян Багш", "| surgalt.mn</title>", `content="index, follow`} {
		if !strings.Contains(cat, want) {
			t.Errorf("/courses-д %q алга", want)
		}
	}
	for _, bad := range []string{f.empty, f.short, f.locked, "thinteach"} {
		if strings.Contains(cat, bad) {
			t.Errorf("/courses-д нимгэн/нууц үгтэй зүйл орох ёсгүй: %s", bad)
		}
	}
	ct, raw := ldTypes(t, cat)
	if ct["CollectionPage"] == nil || ct["BreadcrumbList"] == nil || ct["ItemList"] == nil {
		t.Fatalf("/courses JSON-LD: %s", raw)
	}
	if items := ct["ItemList"]["itemListElement"].([]any); len(items) != 2 {
		t.Errorf("/courses ItemList: %d зүйл", len(items))
	}
	if res, _ := seoGetRaw(t, srv, "/courses?page=1"); res.StatusCode != http.StatusMovedPermanently || res.Header.Get("Location") != "/courses" {
		t.Errorf("/courses?page=1 → /courses: %d %q", res.StatusCode, res.Header.Get("Location"))
	}
	for _, p := range []string{"/courses?page=2", "/courses?page=0", "/courses?page=x"} {
		if res, _ := seoGetRaw(t, srv, p); res.StatusCode != http.StatusNotFound {
			t.Errorf("%s: %d (404 байх ёстой)", p, res.StatusCode)
		}
	}
	if ValidAdminPath("/courses") {
		t.Error("/courses нь хянагчийн замд давхцахгүй")
	}
}

// Каталог олон хуудастай үед: хуудас бүр өөрийн canonical, өмнөх/дараах холбоостой.
func TestCoursesPaging(t *testing.T) {
	docs := make([]*searchDoc, 0, coursesPageSize+5)
	for i := 0; i < coursesPageSize+5; i++ {
		d := &searchDoc{descLen: 80, desc: "тайлбар"}
		d.course.ID, d.course.Title, d.course.LessonCount, d.course.Views = "c"+strconv.Itoa(i), "Сургалт "+strconv.Itoa(i), 4, int64(1000-i)
		d.course.TeacherID, d.teacher.Username, d.teacher.DisplayName = "t1", "pager", "Пэйжэр"
		docs = append(docs, d)
	}
	srv, s, _ := newPlanServer(t)
	s.smap.cat.cur.Store(buildCatalog(docs))
	_, p1 := getPage(t, srv, "/courses")
	if !strings.Contains(p1, `href="/courses?page=2" rel="next"`) || strings.Contains(p1, `rel="prev"`) || !strings.Contains(p1, `href="/c/c0"`) || strings.Contains(p1, `href="/c/c`+strconv.Itoa(coursesPageSize)+`"`) {
		t.Error("1-р хуудас: дараах холбоос, эхний сургалтууд")
	}
	code, p2 := getPage(t, srv, "/courses?page=2")
	if code != 200 || !strings.Contains(p2, `<link rel="canonical" href="/courses?page=2">`) || !strings.Contains(p2, `href="/courses" rel="prev"`) || !strings.Contains(p2, `href="/c/c`+strconv.Itoa(coursesPageSize)+`"`) {
		t.Errorf("2-р хуудас: %d", code)
	}
	if cat := s.smap.cat.cur.Load(); len(cat.Popular) != homePopular || len(cat.Newest) != homeNewest || len(cat.Teachers) != 1 || cat.Teachers[0].Courses != coursesPageSize+5 {
		t.Errorf("каталог: %d эрэлттэй, %d шинэ, %d багш", len(cat.Popular), len(cat.Newest), len(cat.Teachers))
	}
}

// lab.js-ийн каталогийг серверт уншихдаа PENDING-ийн дүрэм lab.js-тэй ижил: хөдөлгүүр («sim») эсвэл туршилт («sim.mode»)
// нь хүлээгдэж буй бол хасна; бүх туршилт нь хасагдсан лаборатори, хоосон салбар гарахгүй; id нь мөрийн дугаараар.
func TestParseLabCatalog(t *testing.T) {
	src := "const CATS = [\n" +
		"[\"aa\", \"Нэг салбар\", \"⚗️\", \"#7c3aed\", `\n" +
		"Эхний лаб|Тайлбар нэг.|sim.a,pend.x\n" +
		"Нуугдсан лаб|Бүх хөдөлгүүр хүлээгдэж буй.|pend.x,pend.y\n" +
		"Гурав дахь|Тайлбар гурав.|sim.b:sub\n" +
		"Туршилт нь хүлээгдэж буй|Зөвхөн нэг горим.|sim.wait\n" +
		"`],\n" +
		"[\"bb\", \"Хоосон салбар\", \"🧪\", \"#111111\", `\n" +
		"Хэзээ ч гарахгүй|Тайлбар.|pend.z\n" +
		"`],\n" +
		"].map(([k, n, e, c, L]) => ({ k, n, e, c, L }));\n" +
		"const SN = {\n  \"sim.a\": \"Титрлэлт\", \"sim.b\": \"Ерөнхий\", \"sim.b:sub\": \"Тусгай \\\"хувилбар\\\"\", \"pend.x\": \"Нууц\",\n};\n" +
		"const PENDING = new Set([\n  \"pend\", \"sim.wait\",\n]);\n"
	c := parseLabCatalog(src)
	if len(c.Cats) != 1 || c.Labs != 2 || c.Cats[0].Key != "aa" || c.Cats[0].Name != "Нэг салбар" || c.Cats[0].Emoji != "⚗️" {
		t.Fatalf("каталог: %+v", c)
	}
	a, b := c.Cats[0].Labs[0], c.Cats[0].Labs[1]
	if a.ID != "aa-1" || a.Name != "Эхний лаб" || a.Desc != "Тайлбар нэг." || len(a.Exps) != 1 || a.Exps[0] != "Титрлэлт" {
		t.Errorf("эхний лаб: %+v", a)
	}
	if b.ID != "aa-3" || len(b.Exps) != 1 || b.Exps[0] != `Тусгай "хувилбар"` {
		t.Errorf("гурав дахь лаб (id нь мөрийн дугаараар): %+v", b)
	}
	html := labStatic(c)
	if strings.Contains(html, "Нуугдсан лаб") || strings.Contains(html, "Хоосон салбар") || strings.Contains(html, "Нууц") || !strings.Contains(html, `href="/lab#aa-3"`) {
		t.Errorf("статик жагсаалт: %s", html)
	}
	if approxCount(309) != "300 гаруй" || approxCount(300) != "300" || approxCount(42) != "42" {
		t.Error("approxCount")
	}
}

// /lab: харагдах H1, оршил, canonical, og:image, JSON-LD, бүх нээлттэй лабораторийн нэр/тайлбар/холбоос серверийн HTML-д;
// PENDING-ийн лаборатори байхгүй. lab.js-ийг эндээс бие даасан (мөр мөрөөр) аргаар дахин уншиж тулгана.
func TestLabStaticCatalogue(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	code, body := getPage(t, srv, "/lab")
	if code != 200 {
		t.Fatalf("/lab: %d", code)
	}
	l := labs()
	if len(l.Cats) < 20 || l.Labs < 250 {
		t.Fatalf("lab.js-ийн каталог уншигдсангүй: %d салбар, %d лаборатори", len(l.Cats), l.Labs)
	}
	for _, want := range []string{"<title>" + labTitle + "</title>", `<h1>Виртуал 3D лаборатори</h1>`, `<link rel="canonical" href="/lab">`, `property="og:image" content="/og.jpg"`,
		`name="twitter:card"`, `content="index, follow`, `<main class="lab-static" id="labStatic">`,
		strconv.Itoa(len(l.Cats)) + " салбарын " + strconv.Itoa(l.Labs) + " лабораторийн ажлыг",
		strconv.Itoa(len(l.Cats)) + " салбарын " + approxCount(l.Labs) + " виртуал 3D лаборатори",
		`<h3><a href="/lab#chem-1">Ерөнхий хими</a></h3>`, "Уусмал бэлтгэх, титрлэлт, pH хэмжилт", `src="/static/lab-static.js?v=` + assetVersion + `"`, `href="/favicon.ico"`} {
		if !strings.Contains(body, want) {
			t.Errorf("/lab-д %q алга", want)
		}
	}
	// хуучин хатуу бичсэн «200 гаруй» (каталог өсөхөд «1200 гаруй» гэх мэт тоо зөв — цифргүй өмнөх тэмдэгттэй үед л алдаа)
	if regexp.MustCompile(`(^|[^0-9])200 гаруй`).MatchString(body) && l.Labs/100 != 2 {
		t.Error("/lab-д хуучин «200 гаруй» текст байх ёсгүй")
	}
	for _, bad := range []string{"LAB_HEAD", "LAB_STATIC", "data:image/svg+xml"} {
		if strings.Contains(body, bad) {
			t.Errorf("/lab-д %q байх ёсгүй", bad)
		}
	}
	// Жагсаалт серверийн HTML-д нуугдаагүй (display:none / hidden биш) — зөвхөн [hidden] үед л нуух дүрэмтэй.
	if regexp.MustCompile(`<main class="lab-static" id="labStatic"[^>]*(hidden|style=)`).MatchString(body) || regexp.MustCompile(`\.lab-static\{[^}]*display:none`).MatchString(body) {
		t.Error("статик жагсаалт серверийн HTML-д нуугдсан байж болохгүй")
	}
	types, raw := ldTypes(t, body)
	if types["CollectionPage"] == nil || types["BreadcrumbList"] == nil || types["ItemList"] == nil {
		t.Fatalf("/lab JSON-LD: %.300s", raw)
	}
	if n := len(types["ItemList"]["itemListElement"].([]any)); n != len(l.Cats) {
		t.Errorf("JSON-LD салбар: %d ≠ %d", n, len(l.Cats))
	}

	// Бие даасан уншилт: lab.js-ийг мөр мөрөөр (TestLabPage-ийн PENDING regex-тэй) — нээлттэй/хүлээгдэж буй лаборатори.
	src, err := os.ReadFile("static/lab.js")
	if err != nil {
		t.Fatal(err)
	}
	pending := map[string]bool{}
	if m := regexp.MustCompile(`(?s)const PENDING = new Set\(\[(.*?)\]\)`).FindStringSubmatch(string(src)); m != nil {
		for _, q := range regexp.MustCompile(`"([a-z0-9.]+)"`).FindAllStringSubmatch(m[1], -1) {
			pending[q[1]] = true
		}
	}
	game := map[string]bool{}
	if m := regexp.MustCompile(`(?s)const GAME = new Set\(\[(.*?)\]\)`).FindStringSubmatch(string(src)); m != nil {
		for _, q := range regexp.MustCompile(`"([a-z0-9]+)"`).FindAllStringSubmatch(m[1], -1) {
			game[q[1]] = true
		}
	}
	_, gbody := getPage(t, srv, "/gamelab")
	catRe, key, n := regexp.MustCompile(`^\["([a-z0-9]+)", "`), "", 0
	live, glive, hidden := 0, 0, 0
	for _, ln := range strings.Split(strings.ReplaceAll(string(src), "\r", ""), "\n") {
		if strings.HasPrefix(ln, "].map(") {
			break
		}
		if m := catRe.FindStringSubmatch(ln); m != nil {
			key, n = m[1], 0
			continue
		}
		parts := strings.Split(ln, "|")
		if key == "" || len(parts) < 3 {
			continue
		}
		n++
		open := false
		for _, e := range strings.Split(parts[2], ",") {
			sm := strings.SplitN(strings.TrimSpace(e), ":", 2)[0]
			if !pending[strings.SplitN(sm, ".", 2)[0]] && !pending[sm] {
				open = true
			}
		}
		// Тоглоомын (GAME) салбар /gamelab-д, бусад нь /lab-д; нөгөө хуудсанд огт гарахгүй.
		pg, in, out := "/lab", body, gbody
		if game[key] {
			pg, in, out = "/gamelab", gbody, body
		}
		if strings.Contains(out, `<li id="`+key+`-`+strconv.Itoa(n)+`"`) {
			t.Errorf("%s-%d (%s) буруу хуудсанд гарсан", key, n, parts[0])
		}
		link := `<li id="` + key + `-` + strconv.Itoa(n) + `"><h3><a href="` + pg + `#` + key + `-` + strconv.Itoa(n) + `">`
		if open {
			if game[key] {
				glive++
			} else {
				live++
			}
			if !strings.Contains(in, link) {
				t.Errorf("нээлттэй лаборатори %s-%d (%s) жагсаалтад алга", key, n, parts[0])
			}
		} else {
			hidden++
			if strings.Contains(in, link) {
				t.Errorf("PENDING лаборатори %s-%d (%s) жагсаалтад гарсан", key, n, parts[0])
			}
		}
	}
	if live != l.Labs || strings.Count(body, `<li id="`) != live {
		t.Errorf("лабораторийн тоо: бие даасан %d, каталог %d, HTML %d", live, l.Labs, strings.Count(body, `<li id="`))
	}
	if gl := gameLabs(); len(game) == 0 || glive == 0 || glive != gl.Labs || strings.Count(gbody, `<li id="`) != glive {
		t.Errorf("тоглоомын тоо: GAME %v, бие даасан %d, каталог %d, HTML %d", game, glive, gl.Labs, strings.Count(gbody, `<li id="`))
	}
	t.Logf("lab.js: %d салбар, %d нээлттэй, %d тоглоом, %d хүлээгдэж буй лаборатори", len(l.Cats), live, glive, hidden)
}

// /gamelab — «Тоглоомын лаборатори»: ижил апп (data-lab-page="game"), өөрийн SEO толгой, зөвхөн тоглоомын салбар.
func TestGameLabPage(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	code, body := getPage(t, srv, "/gamelab")
	if code != 200 {
		t.Fatalf("/gamelab: %d", code)
	}
	for _, want := range []string{`<html lang="mn" data-lab-page="game">`, "<title>" + gameTitle + "</title>", `<h1>Тоглоомын лаборатори (GameLab)</h1>`,
		`<link rel="canonical" href="/gamelab">`, `<h3><a href="/gamelab#mnread-1">`, "Уншиж сурах адал явдал", `href="/lab">Виртуал лаборатори</a>`,
		`src="/static/lab.js?v=` + assetVersion + `"`} {
		if !strings.Contains(body, want) {
			t.Errorf("/gamelab-д %q алга", want)
		}
	}
	for _, bad := range []string{"Ерөнхий хими", "LAB_HEAD", "LAB_STATIC"} {
		if strings.Contains(body, bad) {
			t.Errorf("/gamelab-д %q байх ёсгүй", bad)
		}
	}
	_, lab := getPage(t, srv, "/lab")
	if strings.Contains(lab, "Уншиж сурах адал явдал") || strings.Contains(lab, `data-lab-page="game"`) || !strings.Contains(lab, `href="/gamelab">Тоглоомын лаборатори</a>`) {
		t.Error("/lab: тоглоомын салбар гарах ёсгүй, /gamelab холбоостой байх ёстой")
	}
	if _, sm := getPage(t, srv, "/sitemap.xml"); !strings.Contains(sm, "/gamelab</loc>") {
		t.Error("sitemap-д /gamelab алга")
	}
	if _, txt := getPage(t, srv, "/llms.txt"); !strings.Contains(txt, "/gamelab)") {
		t.Error("llms.txt-д /gamelab алга")
	}
	if ValidAdminPath("/gamelab") {
		t.Fatal("/gamelab нь хянагчийн замд давхцахгүй")
	}
}

// /llms.txt, сайтын дүрс (жинхэнэ файл), лого.
func TestLLMsTxtAndIcons(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	f := seoSeed(t, srv)

	res, b := seoGetRaw(t, srv, "/llms.txt")
	txt := string(b)
	if res.StatusCode != 200 || !strings.HasPrefix(res.Header.Get("Content-Type"), "text/plain") || !strings.HasPrefix(txt, "# surgalt.mn\n\n> ") {
		t.Fatalf("llms.txt: %d %s %.80q", res.StatusCode, res.Header.Get("Content-Type"), txt)
	}
	for _, want := range []string{"/courses)", "/lab)", "/terms)", "/privacy)", "/c/" + f.good + ")", "[Механикийн үндэс](", "/t/richteach)", "QPay", "## Виртуал лабораторийн салбарууд", "Хими, химийн технологи",
		strconv.Itoa(labs().Labs) + " виртуал 3D лаборатори"} {
		if !strings.Contains(txt, want) {
			t.Errorf("llms.txt-д %q алга", want)
		}
	}
	for _, bad := range []string{f.empty, f.short, f.locked, "thinteach"} {
		if strings.Contains(txt, bad) {
			t.Errorf("llms.txt-д нимгэн/нууц үгтэй зүйл орох ёсгүй: %s", bad)
		}
	}

	res, ico := seoGetRaw(t, srv, "/favicon.ico")
	if res.StatusCode != 200 || res.Header.Get("Content-Type") != "image/x-icon" || len(ico) < 22 || !bytes.Equal(ico[:4], []byte{0, 0, 1, 0}) || binary.LittleEndian.Uint16(ico[4:]) != 3 {
		t.Fatalf("favicon.ico: %d %s %d байт", res.StatusCode, res.Header.Get("Content-Type"), len(ico))
	}
	for i, size := range []int{16, 32, 48} { // бичлэг бүр: хэмжээ, PNG-ийн урт, байрлал → PNG нь заасан хэмжээтэй
		e := ico[6+16*i:]
		n, off := int(binary.LittleEndian.Uint32(e[8:])), int(binary.LittleEndian.Uint32(e[12:]))
		cfg, err := png.DecodeConfig(bytes.NewReader(ico[off : off+n]))
		if int(e[0]) != size || err != nil || cfg.Width != size || cfg.Height != size {
			t.Errorf("favicon.ico-ийн %d px зураг: %v %+v", size, err, cfg)
		}
	}
	for p, size := range map[string]int{"/apple-touch-icon.png": 180, "/logo.png": 512} {
		res, img := seoGetRaw(t, srv, p)
		cfg, err := png.DecodeConfig(bytes.NewReader(img))
		if res.StatusCode != 200 || res.Header.Get("Content-Type") != "image/png" || err != nil || cfg.Width != size || cfg.Height != size {
			t.Errorf("%s: %d %v %+v", p, res.StatusCode, err, cfg)
		}
	}
	if code, svg := getPage(t, srv, "/static/favicon.svg"); code != 200 || !strings.Contains(svg, "<svg") {
		t.Errorf("favicon.svg: %d", code)
	}
	// Хуудсууд data: URI биш, жинхэнэ файлыг заана.
	for _, p := range []string{"/", "/login", "/ar", "/lab"} {
		_, body := getPage(t, srv, p)
		if !strings.Contains(body, `rel="icon" href="/favicon.ico"`) || strings.Contains(body, `rel="icon" href="data:`) {
			t.Errorf("%s: favicon нь /favicon.ico байх ёстой", p)
		}
	}
}

// Canonical (хууль зүйн хуудас, /ar, /lab, /intro2), /ar.html → /ar, төгсгөлийн «/» → гол хаяг руу 301 (нээлттэй
// шилжүүлэлтгүй), /intro2-ийн гарчиг, номын хуудасны twitter:card.
func TestCanonicalAndRedirects(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	f := seoSeed(t, srv)

	for _, p := range []string{"/privacy", "/terms", "/data-deletion", "/ar", "/lab", "/intro2", "/courses", "/c/" + f.good, "/t/richteach"} {
		code, body := getPage(t, srv, p)
		if code != 200 || !strings.Contains(body, `<link rel="canonical" href="`+p+`">`) {
			t.Errorf("%s (%d): canonical алга", p, code)
		}
	}
	if _, body := getPage(t, srv, "/data-deletion?code=abc"); !strings.Contains(body, `<link rel="canonical" href="/data-deletion">`) {
		t.Error("/data-deletion?code=… нь параметргүй canonical-тай байх ёстой")
	}
	if _, body := getPage(t, srv, "/intro2"); strings.Contains(body, "Intro 2") || !strings.Contains(body, "<title>surgalt.mn танилцуулга") || strings.Contains(body, "<!--SEO-->") {
		t.Error("/intro2: жинхэнэ гарчигтай байх ёстой")
	}
	if _, body := getPage(t, srv, "/ar"); strings.Contains(body, "<!--SEO-->") || !strings.Contains(body, `property="og:image"`) {
		t.Error("/ar: og:image, canonical суусан байх ёстой")
	}
	for from, to := range map[string]string{
		"/ar.html":             "/ar",
		"/c/" + f.good + "/":   "/c/" + f.good,
		"/t/richteach/":        "/t/richteach",
		"/lab/":                "/lab",
		"/courses/":            "/courses",
		"/privacy//":           "/privacy",
		"/courses/?page=1&x=1": "/courses?page=1&x=1",
	} {
		res, _ := seoGetRaw(t, srv, from)
		if res.StatusCode != http.StatusMovedPermanently || res.Header.Get("Location") != to {
			t.Errorf("%s → %s: %d %q", from, to, res.StatusCode, res.Header.Get("Location"))
		}
	}
	// Бүртгэлгүй хаяг 404 хэвээр; «//», «\», «..»-тэй хаягийг хэзээ ч шилжүүлэхгүй (гадаад сайт руу шилжих цоорхойгүй).
	for _, p := range []string{"/nope/", "/c/" + f.good + "/x/", "//evil.example/", "/%2F%2Fevil.example/", "/%5Cevil.example/", "/c/..//evil.example/", "//evil.example/lab/"} {
		res, _ := seoGetRaw(t, srv, p)
		if loc := res.Header.Get("Location"); res.StatusCode != http.StatusNotFound || loc != "" {
			t.Errorf("%s: 404 байх ёстой (шилжүүлэлтгүй): %d %q", p, res.StatusCode, loc)
		}
	}
	if res, _ := seoGetRaw(t, srv, "/api/nope/"); res.StatusCode == http.StatusMovedPermanently {
		t.Error("/api/… шилжүүлэхгүй")
	}

	// twitter:card: зурагтай хуудас бүрт (номын хавтас — хэмжээгүй зураг → summary; 1200×630 → summary_large_image).
	var buf bytes.Buffer
	tmpl := parseTemplates()
	if err := tmpl.ExecuteTemplate(&buf, "head", map[string]any{"Title": "Ном", "Desc": "d", "Image": "https://x/cover.jpg", "Page": "book", "Thin": true}); err != nil {
		t.Fatal(err)
	}
	if h := buf.String(); strings.Count(h, `name="twitter:card"`) != 1 || !strings.Contains(h, `<meta name="twitter:card" content="summary">`) || !strings.Contains(h, `content="noindex, follow"`) {
		t.Errorf("номын толгой: %s", h)
	}
	buf.Reset()
	_ = tmpl.ExecuteTemplate(&buf, "head", map[string]any{"Title": "С", "Desc": "d", "Image": "https://x/og.jpg", "ImageW": 1200, "ImageH": 630, "Page": "course"})
	if h := buf.String(); strings.Count(h, `name="twitter:card"`) != 1 || !strings.Contains(h, `content="summary_large_image"`) {
		t.Errorf("сургалтын толгой: %s", h)
	}
}

// JS-гүй уншигч (AI бот): тоолуурууд серверийн HTML-д бодит тоогоор (өмнө нь «0»), далд хөдөлгөөнт агуулгад noscript
// нөөц загвар; сургалтын хуудсанд харагдах замын мөр ба энэ багшийн бусад сургалт.
func TestNoJSCountsAndCourseLinks(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	f := seoSeed(t, srv)
	countRe := regexp.MustCompile(`data-count="(\d+)">([^<]*)<`)
	for _, p := range []string{"/c/" + f.good, "/c/" + f.good2, "/c/" + f.locked, "/t/richteach"} {
		code, body := getPage(t, srv, p)
		ms := countRe.FindAllStringSubmatch(body, -1)
		if code != 200 || len(ms) < 1 {
			t.Fatalf("%s: %d, тоолуур %d", p, code, len(ms))
		}
		for _, m := range ms {
			if m[1] != m[2] {
				t.Errorf("%s: тоолуур HTML-д %q гэж бичигдсэн (бодит %s)", p, m[2], m[1])
			}
		}
		if !strings.Contains(body, `<noscript><style>.reveal{opacity:1!important`) {
			t.Errorf("%s: noscript нөөц загвар алга", p)
		}
	}
	_, body := getPage(t, srv, "/c/"+f.good2)
	if !strings.Contains(body, `data-count="3">3</b><span>үнэгүй хичээл</span>`) {
		t.Error("сургалтын хуудас: «3 үнэгүй хичээл» серверийн HTML-д байх ёстой")
	}
	_, body = getPage(t, srv, "/c/"+f.good)
	for _, want := range []string{`<nav class="crumbs" aria-label="Замын мөр"><a href="/">surgalt.mn</a>`, `<a href="/courses">Сургалтууд</a>`, `<a href="/t/richteach">Баян Багш</a>`,
		"Энэ багшийн бусад сургалт", `href="/c/` + f.good2 + `"`} {
		if !strings.Contains(body, want) {
			t.Errorf("сургалтын хуудсанд %q алга", want)
		}
	}
	for _, bad := range []string{`href="/c/` + f.empty + `"`, `href="/c/` + f.short + `"`, `href="/c/` + f.locked} {
		if strings.Contains(body, bad) {
			t.Errorf("«бусад сургалт»-д нимгэн/нууц үгтэй сургалт орох ёсгүй: %s", bad)
		}
	}
}
