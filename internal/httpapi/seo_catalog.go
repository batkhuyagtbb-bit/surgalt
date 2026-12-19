package httpapi

import (
	"context"
	"html/template"
	"net/http"
	"net/url"
	"path"
	"sort"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"
	"unicode/utf8"

	"surgalt/internal/store"
)

// SEO-ийн нийтийн каталог: нүүр хуудасны серверээс гарах холбоосууд (сургалт, багш, /lab), /courses каталог хуудас,
// /llms.txt, «surgalt.mn гэж юу вэ» + түгээмэл асуулт (FAQPage), нимгэн хуудасны дүрэм, төгсгөлийн «/»-ийн 301.
// Өгөгдөл нь хайлтын индексээс (search.go searchDocs — санах ойд, 2 минут кэштэй): DB-д нэмэлт ачаалал өгөхгүй.

// ---- Нимгэн хуудасны дүрэм ----
// Хайлтын системд ач холбогдолгүй (туршилтын, хоосон) хуудсыг нэрээр нь биш, доорх бодит хэмжүүрээр тодорхойлно.
// Нимгэн хуудас: <meta name="robots" content="noindex, follow"> авч, sitemap.xml, /courses, нүүрний жагсаалт,
// /llms.txt-д орохгүй. Багш агуулгаа нэмэхэд (хичээл, тайлбар) өөрөө индекслэгдэх болно.
//   - Сургалт: нууц үгтэй (ангийн дотоод) ЭСВЭЛ харагдах хичээлгүй ЭСВЭЛ (хичээл < 3 БА тайлбар < 50 тэмдэгт).
//   - Ном:     тайлбар < 20 тэмдэгт БА гарчиг < 5 тэмдэгт.
//   - Профайл: танилцуулга (bio), мэргэжил (headline) хоёул хоосон БА нимгэн биш сургалт, номгүй.
const (
	thinCourseLessons = 3
	thinCourseDesc    = 50
	thinBookDesc      = 20
	thinBookTitle     = 5
)

// descRunes — илүүдэл зайг нэгтгэсэн текстийн тэмдэгтийн тоо.
func descRunes(s string) int { return utf8.RuneCountInString(strings.Join(strings.Fields(s), " ")) }

func courseThin(locked bool, lessons, descLen int) bool {
	return locked || lessons == 0 || (lessons < thinCourseLessons && descLen < thinCourseDesc)
}

func bookThin(title, desc string) bool {
	return descRunes(desc) < thinBookDesc && descRunes(title) < thinBookTitle
}

func profileThin(t PublicTeacher, hasIndexable bool) bool {
	return strings.TrimSpace(t.Bio) == "" && strings.TrimSpace(t.Headline) == "" && !hasIndexable
}

// thinCourse — сургалтын хуудас (course.html): харагдах хичээлийн тоогоор.
func thinCourse(pc PublicCourse) bool {
	return courseThin(pc.Course.Locked, len(pc.Lessons), descRunes(pc.Course.Description))
}

// thinBook — номын хуудас (book.html).
func thinBook(b PublicBook) bool { return bookThin(b.Title, b.Description) }

// profileIsThin — профайлын хуудас (publicProfile): сургалт, номын бүрэн өгөгдлөөр.
func profileIsThin(t PublicTeacher, courses []store.Course, books []store.Book) bool {
	for _, c := range courses {
		if !courseThin(c.Locked, c.LessonCount, descRunes(c.Description)) {
			return profileThin(t, true)
		}
	}
	for _, b := range books {
		if !bookThin(b.Title, b.Description) {
			return profileThin(t, true)
		}
	}
	return profileThin(t, false)
}

// ---- Каталог ----

type catCourse struct {
	ID, Title, Desc, Cover string
	Teacher, TeacherUser   string
	Lessons, Free, Paid    int
	Price                  int64
	Views                  int64
	Created, Modified      time.Time
}

// PriceLabel — картын үнэ (profile.html pfCourseCard-тай ижил дүрэм).
func (c catCourse) PriceLabel() string {
	switch {
	case c.Price > 0:
		return money(c.Price)
	case c.Paid > 0:
		return "Хичээлээр"
	}
	return "Үнэгүй"
}

type catTeacher struct {
	Username, Name, Headline, Avatar string
	Courses                          int
	Views                            int64
}

// siteCatalog — индекслэгдэх (нимгэн биш, нууц үггүй) сургалтууд ба тэдгээрийн багш нар.
type siteCatalog struct {
	at       time.Time
	Courses  []catCourse  // үзэлтээр буурах
	Popular  []catCourse  // нүүрэнд: эхний 12
	Newest   []catCourse  // нүүрэнд: Popular-д ороогүй хамгийн шинэ 8
	Teachers []catTeacher // сургалтуудын нийт үзэлтээр буурах
	Updated  time.Time    // хамгийн сүүлд өөрчлөгдсөн сургалт/хичээл
}

type siteCatalogCache struct {
	mu  sync.Mutex
	cur atomic.Pointer[siteCatalog]
}

const (
	catalogTTL      = 2 * time.Minute
	catalogRetry    = 15 * time.Second // индекс уншиж чадаагүй бол дахин оролдох завсар
	catalogTimeout  = 5 * time.Second
	homePopular     = 12
	homeNewest      = 8
	homeTeachers    = 12
	coursesPageSize = 48
)

// catalog — кэштэй каталог. Хэзээ ч nil буцаахгүй; индекс уншигдаагүй бол хоосон (нүүр хуудас жагсаалтгүй гарна).
// Нэг л хүсэлт шинэчилнэ: бусад нь өмнөх хувилбарыг шууд авна (DB удааширсан үед хүсэлт овоорохгүй).
func (s *Server) catalog(ctx context.Context) *siteCatalog {
	cc := &s.smap.cat
	fresh := func() *siteCatalog {
		if cur := cc.cur.Load(); cur != nil && time.Since(cur.at) < catalogTTL {
			return cur
		}
		return nil
	}
	if cur := fresh(); cur != nil {
		return cur
	}
	if !cc.mu.TryLock() {
		if cur := cc.cur.Load(); cur != nil {
			return cur
		}
		cc.mu.Lock()
	}
	defer cc.mu.Unlock()
	if cur := fresh(); cur != nil {
		return cur
	}
	// Хүсэлтээс салгана: шинэчилж буй хүсэлтийн клиент тасарвал (мөлхөгч, хурдан хаасан хөтөч) каталог хоосон үлдэхгүй.
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), catalogTimeout)
	defer cancel()
	docs, err := s.searchDocs(ctx)
	if err != nil {
		s.log.Warn("каталог", "err", err)
		old := cc.cur.Load()
		if old == nil {
			old = &siteCatalog{}
		}
		cp := *old
		cp.at = time.Now().Add(catalogRetry - catalogTTL)
		cc.cur.Store(&cp)
		return &cp
	}
	cat := buildCatalog(docs)
	cc.cur.Store(cat)
	return cat
}

func buildCatalog(docs []*searchDoc) *siteCatalog {
	cat := &siteCatalog{at: time.Now()}
	teachers := map[string]*catTeacher{}
	var order []string
	for _, d := range docs {
		c := d.course
		if courseThin(c.Locked, c.LessonCount, d.descLen) {
			continue
		}
		cat.Courses = append(cat.Courses, catCourse{ID: c.ID, Title: c.Title, Desc: d.desc, Cover: c.Cover, Teacher: d.teacher.DisplayName, TeacherUser: d.teacher.Username,
			Lessons: c.LessonCount, Free: c.FreeLessonCount, Paid: c.LessonCount - c.FreeLessonCount, Price: c.Price, Views: c.Views, Created: c.CreatedAt, Modified: d.modified})
		if d.modified.After(cat.Updated) {
			cat.Updated = d.modified
		}
		t := teachers[c.TeacherID]
		if t == nil {
			t = &catTeacher{Username: d.teacher.Username, Name: d.teacher.DisplayName, Headline: d.teacher.Headline, Avatar: d.teacher.AvatarURL}
			teachers[c.TeacherID] = t
			order = append(order, c.TeacherID)
		}
		t.Courses++
		t.Views += c.Views
	}
	sort.SliceStable(cat.Courses, func(i, j int) bool {
		a, b := cat.Courses[i], cat.Courses[j]
		if a.Views != b.Views {
			return a.Views > b.Views
		}
		if !a.Created.Equal(b.Created) {
			return a.Created.After(b.Created)
		}
		return a.ID < b.ID
	})
	cat.Popular = cat.Courses[:min(len(cat.Courses), homePopular)]
	if rest := cat.Courses[len(cat.Popular):]; len(rest) > 0 {
		nw := append([]catCourse(nil), rest...)
		sort.SliceStable(nw, func(i, j int) bool { return nw[i].Created.After(nw[j].Created) })
		cat.Newest = nw[:min(len(nw), homeNewest)]
	}
	for _, id := range order {
		cat.Teachers = append(cat.Teachers, *teachers[id])
	}
	sort.SliceStable(cat.Teachers, func(i, j int) bool {
		a, b := cat.Teachers[i], cat.Teachers[j]
		if a.Views != b.Views {
			return a.Views > b.Views
		}
		if a.Courses != b.Courses {
			return a.Courses > b.Courses
		}
		return a.Username < b.Username
	})
	return cat
}

// TopTeachers — нүүр, /courses-ийн эхний хуудсанд харуулах багш нар.
func (c *siteCatalog) TopTeachers() []catTeacher {
	return c.Teachers[:min(len(c.Teachers), homeTeachers)]
}

// ---- Нүүр хуудас ----

const (
	homeTitle = "Онлайн сургалт, цахим хичээлийн платформ | surgalt.mn"
	homeH1    = "Монгол багш нарын онлайн сургалт, цахим хичээл"
)

type faqItem struct {
	Q, A           string
	LinkText, Link string
}

func homeDesc(l labCatalog) string {
	return "surgalt.mn — Монгол багш нарын онлайн сургалт, цахим хичээл, ном, шууд хичээл, " + approxCount(l.Labs) +
		" виртуал 3D лаборатори нэг дор. Үнэгүй бүртгүүлж, QPay-ээр төлөөд суралцаарай."
}

// homeAbout — «surgalt.mn гэж юу вэ?»-ийн баримтын догол мөр (AI хайлт эшлэхэд тохиромжтой, уриа үггүй).
func homeAbout(l labCatalog) string {
	return "surgalt.mn бол Монгол багш нар онлайн сургалт, цахим ном, шууд хичээлээ байршуулж зардаг, суралцагчид нэг дороос сонгон суралцдаг монгол хэл дээрх платформ юм. " +
		"Хичээл, шалгалт, даалгавар, багштай чатлах боломж болон " + strconv.Itoa(len(l.Cats)) + " салбарын " + strconv.Itoa(l.Labs) + " виртуал 3D лаборатори нэг дор бий. " +
		"Суралцагчийн бүртгэл үнэгүй, төлбөрийг QPay-ээр төлнө. Платформыг Улаанбаатар хотод байрлах ОРД ДАТА СОФТ ХХК эрхлэн ажиллуулдаг."
}

// homeFAQ — нүүрний түгээмэл асуулт. Хариулт бүр кодоос шалгагдах баримт (үнэгүй бүртгэл, QPay, үнэгүй хугацаа —
// store.PlanTrialMonths, лабораторийн тоо — lab.js); хуудсанд харагдаж байгаа текстээс л FAQPage JSON-LD үүснэ.
func homeFAQ(l labCatalog) []faqItem {
	return []faqItem{
		{Q: "Онлайн сургалтад хэрхэн суралцаж эхлэх вэ?",
			A:        "Үнэгүй бүртгүүлээд сургалтаа сонгоно. Бүртгүүлсний дараа үнэгүй хичээлийг шууд үзнэ; төлбөртэй сургалт, хичээлийн агуулга төлбөр баталгаажмагц нээгдэнэ.",
			LinkText: "Бүх сургалтыг үзэх", Link: "/courses"},
		{Q: "Төлбөрөө яаж төлөх вэ?",
			A: "Төлбөрийг QPay-ээр, банкны аппаасаа төлнө. Үнэ төгрөгөөр харагдана. Төлбөр баталгаажмагц сургалт, хичээл, ном шууд нээгдэнэ."},
		{Q: "Багш сургалтаа хэрхэн байршуулж, орлого олох вэ?",
			A: "Бүртгүүлж багшийн профайлаа бөглөөд, хичээлээ текст, видео, зураг, файл, асуултаас бүрдүүлж нийтэлнэ. Сургалт, хичээл, номоо үнэгүй эсвэл төлбөртэй болгож болно. " +
				"Эхний " + strconv.Itoa(store.PlanTrialMonths) + " сар үнэгүй; дараа нь профайлын багц авна.",
			LinkText: "Багцын үнийг харах", Link: "/#pricing"},
		{Q: "Виртуал лаборатори гэж юу вэ?",
			A: "Хими, физик, биологи, инженерчлэл зэрэг " + strconv.Itoa(len(l.Cats)) + " салбарын " + strconv.Itoa(l.Labs) + " лабораторийн ажлыг хөтөч дээрээ, 3D орчинд хийх хэсэг юм. " +
				"Туршилтаа явуулж, хэмжилтээ хүснэгт, графикт буулгана. Програм суулгах, бүртгүүлэх шаардлагагүй.",
			LinkText: "Виртуал лаборатори нээх", Link: "/lab"},
	}
}

const homeAboutQ = "surgalt.mn гэж юу вэ?"

// ldFAQ — FAQPage: «surgalt.mn гэж юу вэ?» (догол мөр) + түгээмэл асуултууд — бүгд хуудсанд харагдана.
func ldFAQ(about string, faq []faqItem, base string) template.JS {
	qa := func(q, a string) map[string]any {
		return map[string]any{"@type": "Question", "name": q, "acceptedAnswer": map[string]any{"@type": "Answer", "text": a}}
	}
	list := []any{qa(homeAboutQ, about)}
	for _, f := range faq {
		list = append(list, qa(f.Q, f.A))
	}
	return ldJS(map[string]any{"@context": "https://schema.org", "@type": "FAQPage", "@id": base + "/#faq", "inLanguage": "mn", "mainEntity": list})
}

// homeSEO — нүүрний загварт: гарчиг, тайлбар, H1, серверээс гарах жагсаалт (сургалт, багш), лабораторийн тоо, FAQ.
func (s *Server) homeSEO(ctx context.Context, data map[string]any) {
	l := labs()
	about, faq := homeAbout(l), homeFAQ(l)
	names := make([]string, 0, 8)
	for _, c := range l.Cats[:min(len(l.Cats), 8)] {
		names = append(names, c.Name)
	}
	data["Title"], data["Desc"], data["H1"] = homeTitle, homeDesc(l), homeH1
	data["Cat"] = s.catalog(ctx)
	data["Lab"] = map[string]any{"Cats": len(l.Cats), "Labs": l.Labs, "Names": names}
	data["About"], data["AboutQ"], data["FAQ"] = about, homeAboutQ, faq
	data["FAQLD"] = ldFAQ(about, faq, strings.TrimRight(s.cfg.PublicURL, "/"))
}

// ---- /courses ----

// pageCourses: GET /courses[?page=N] — нийтлэгдсэн (индекслэгдэх) бүх сургалтын каталог: мөлхөгчид бүх сургалт, багш руу
// HTML холбоосоор хүрнэ. Хуудас бүр өөрийн canonical-тай.
func (s *Server) pageCourses(w http.ResponseWriter, r *http.Request) {
	cat := s.catalog(r.Context())
	pages := max(1, (len(cat.Courses)+coursesPageSize-1)/coursesPageSize)
	page := 1
	if q := r.URL.Query().Get("page"); q != "" {
		n, err := strconv.Atoi(q)
		if err != nil || n < 1 || n > pages {
			s.renderError(w, r, http.StatusNotFound, "Хуудас олдсонгүй")
			return
		}
		if n == 1 { // /courses?page=1 → /courses (нэг хаяг)
			http.Redirect(w, r, "/courses", http.StatusMovedPermanently)
			return
		}
		page = n
	}
	base := strings.TrimRight(s.cfg.PublicURL, "/")
	pageURL := func(n int) string {
		if n <= 1 {
			return "/courses"
		}
		return "/courses?page=" + strconv.Itoa(n)
	}
	from := (page - 1) * coursesPageSize
	list := cat.Courses[min(from, len(cat.Courses)):min(from+coursesPageSize, len(cat.Courses))]
	title := "Онлайн сургалтууд — монгол багш нарын цахим хичээл | surgalt.mn"
	if page > 1 {
		title = "Онлайн сургалтууд — " + strconv.Itoa(page) + "-р хуудас | surgalt.mn"
	}
	desc := "surgalt.mn дээр нийтлэгдсэн " + strconv.Itoa(len(cat.Courses)) + " онлайн сургалт: багш, хичээлийн тоо, үнийн хамт. Сургалтаа сонгоод үнэгүй бүртгүүлж, QPay-ээр төлөөд суралцаарай."
	items := make([]map[string]any, len(list))
	for i, c := range list {
		items[i] = map[string]any{"@type": "ListItem", "position": from + i + 1, "url": base + "/c/" + c.ID, "name": c.Title}
	}
	ld := ldJS(map[string]any{"@context": "https://schema.org", "@graph": []any{
		map[string]any{"@type": "CollectionPage", "@id": base + pageURL(page), "url": base + pageURL(page), "name": "Онлайн сургалтууд", "description": desc,
			"inLanguage": "mn", "isPartOf": ldWebsiteRef(base)},
		map[string]any{"@type": "ItemList", "name": "Онлайн сургалтууд", "numberOfItems": len(cat.Courses), "itemListElement": items},
		ldCrumbs([2]string{"surgalt.mn", base + "/"}, [2]string{"Сургалтууд", base + "/courses"}),
	}})
	data := map[string]any{"PublicURL": s.cfg.PublicURL, "Title": title, "Desc": desc, "URL": base + pageURL(page), "LD": ld,
		"Courses": list, "Total": len(cat.Courses), "Page": page, "Pages": pages, "Lab": map[string]any{"Cats": len(labs().Cats), "Labs": labs().Labs}}
	if page > 1 {
		data["Prev"] = pageURL(page - 1)
	} else {
		data["Teachers"] = cat.TopTeachers()
	}
	if page < pages {
		data["Next"] = pageURL(page + 1)
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=60")
	if err := s.tmpl.ExecuteTemplate(w, "courses.html", data); err != nil {
		s.log.Error("template", "err", err, "page", "courses")
	}
}

// ---- /llms.txt ----

// handleLLMs: GET /llms.txt — AI туслах, хайлтад зориулсан товч, баримтын танилцуулга (Markdown; llmstxt.org-ийн хэлбэр):
// сайт юу болох, гол хуудсууд, сургалтууд, багш нар, лабораторийн салбарууд, холбоо барих. Кодоос шалгагдах баримт л орно.
func (s *Server) handleLLMs(w http.ResponseWriter, r *http.Request) {
	base := strings.TrimRight(s.cfg.PublicURL, "/")
	if base == "" {
		base = s.baseURL(r)
	}
	cat, l, gl := s.catalog(r.Context()), labs(), gameLabs()
	md := func(s string) string { // Markdown холбоосын текстэд хаалт, мөр таслалгүй
		return strings.NewReplacer("[", "(", "]", ")", "\n", " ", "\r", " ").Replace(strings.Join(strings.Fields(s), " "))
	}
	var b strings.Builder
	b.WriteString("# surgalt.mn\n\n")
	b.WriteString("> surgalt.mn бол Монгол багш нар онлайн сургалт, цахим ном, шууд хичээлээ байршуулж зардаг, суралцагчид нэг дороос сонгон суралцдаг монгол хэл дээрх платформ. " +
		strconv.Itoa(len(l.Cats)) + " салбарын " + strconv.Itoa(l.Labs) + " виртуал 3D лабораторитой.\n\n")
	b.WriteString("- Хэл: монгол (кирилл)\n")
	b.WriteString("- Суралцагчийн бүртгэл үнэгүй; хичээлийн агуулгыг үзэхэд бүртгэл шаардлагатай.\n")
	b.WriteString("- Төлбөртэй сургалт, хичээл, номын төлбөрийг QPay-ээр төгрөгөөр төлнө.\n")
	b.WriteString("- Виртуал лабораторийг бүртгэлгүйгээр, хөтөч дээрээс шууд ашиглана.\n")
	b.WriteString("- Платформыг Улаанбаатар хотод байрлах ОРД ДАТА СОФТ ХХК эрхлэн ажиллуулдаг.\n\n")
	b.WriteString("## Гол хуудсууд\n\n")
	b.WriteString("- [Нүүр хуудас](" + base + "/): платформын танилцуулга, багш ба байгууллагын багцын үнэ, түгээмэл асуулт\n")
	b.WriteString("- [Онлайн сургалтууд](" + base + "/courses): нийтлэгдсэн " + strconv.Itoa(len(cat.Courses)) + " сургалтын жагсаалт\n")
	b.WriteString("- [Виртуал 3D лаборатори](" + base + "/lab): " + strconv.Itoa(len(l.Cats)) + " салбарын " + strconv.Itoa(l.Labs) + " лаборатори, нэр, тайлбартайгаа\n")
	if gl.Labs > 0 {
		b.WriteString("- [Тоглоомын лаборатори (GameLab)](" + base + "/gamelab): хүүхдэд зориулсан " + strconv.Itoa(gl.Labs) + " 3D сургалтын тоглоом — монгол хэлээр уншиж сурах\n")
	}
	b.WriteString("- [Систем хэрхэн ажилладаг вэ](" + base + "/ar): платформын 3D тайлбар\n")
	b.WriteString("- [Үйлчилгээний нөхцөл](" + base + "/terms)\n")
	b.WriteString("- [Нууцлалын бодлого](" + base + "/privacy)\n")
	if len(cat.Courses) > 0 {
		b.WriteString("\n## Сургалтууд\n\n")
		for _, c := range cat.Courses[:min(len(cat.Courses), 40)] {
			b.WriteString("- [" + md(c.Title) + "](" + base + "/c/" + c.ID + "): багш " + md(c.Teacher) + " · " + strconv.Itoa(c.Lessons) + " хичээл")
			if c.Free > 0 {
				b.WriteString(" (" + strconv.Itoa(c.Free) + " үнэгүй)")
			}
			b.WriteString(" · " + c.PriceLabel() + "\n")
		}
	}
	if len(cat.Teachers) > 0 {
		b.WriteString("\n## Багш нар\n\n")
		for _, t := range cat.Teachers[:min(len(cat.Teachers), 40)] {
			b.WriteString("- [" + md(t.Name) + "](" + base + "/t/" + t.Username + ")")
			if h := md(t.Headline); h != "" {
				b.WriteString(": " + h)
			}
			b.WriteString(" · " + strconv.Itoa(t.Courses) + " сургалт\n")
		}
	}
	if len(l.Cats) > 0 {
		b.WriteString("\n## Виртуал лабораторийн салбарууд\n\n")
		for _, c := range l.Cats {
			ns := make([]string, len(c.Labs))
			for i, x := range c.Labs {
				ns[i] = x.Name
			}
			b.WriteString("- " + c.Name + " (" + strconv.Itoa(len(c.Labs)) + " лаборатори): " + strings.Join(ns, ", ") + "\n")
		}
	}
	b.WriteString("\n## Холбоо барих\n\n")
	b.WriteString("- Утас: +976 9985 8233, +976 9906 2437\n")
	if s.cfg.ContactEmail != "" {
		b.WriteString("- И-мэйл: " + s.cfg.ContactEmail + "\n")
	}
	b.WriteString("- Хаяг: Улаанбаатар, Сүхбаатар дүүрэг, 1-р хороо, Тээвэрчдийн гудамж, Flamingo Tower, 503 тоот\n")
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff") // багшийн бичсэн гарчиг, нэр түүхийгээр орно — HTML гэж таамаглуулахгүй
	w.Header().Set("Cache-Control", "public, max-age=3600")
	_, _ = w.Write([]byte(b.String()))
}

// ---- Жижиг туслахууд ----

// permRedirect — давхардсан хаягийг гол хаяг руу 301 (жишээ нь /ar.html → /ar). Query хадгалагдана (/ar.html?film → /ar?film).
func permRedirect(to string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, (&url.URL{Path: to, RawQuery: r.URL.RawQuery}).String(), http.StatusMovedPermanently)
	}
}

// slashRedirect — «/c/<id>/» зэрэг төгсгөлдөө илүү «/»-тэй, бүртгэлгүй хаягийн «/»-гүй хувилбар бүртгэлтэй бол түүнийг
// буцаана (301-д; хоосон бол 404 хэвээр). Зөвхөн цэвэр зам: «//», «..», «\»-тэй хаягийг хэзээ ч шилжүүлэхгүй
// (гадаад сайт руу шилжүүлэх цоорхой үүсгэхгүй).
func slashRedirect(mux *http.ServeMux, r *http.Request) string {
	p := r.URL.Path
	if len(p) < 2 || !strings.HasSuffix(p, "/") {
		return ""
	}
	t := strings.TrimRight(p, "/")
	if t == "" || !strings.HasPrefix(t, "/") || strings.Contains(t, `\`) || path.Clean(t) != t {
		return ""
	}
	r2 := r.Clone(r.Context())
	r2.URL.Path, r2.URL.RawPath = t, ""
	if _, pattern := mux.Handler(r2); pattern == "" {
		return ""
	}
	return (&url.URL{Path: t, RawQuery: r.URL.RawQuery}).String()
}

// staticHead — template-гүй статик хуудсуудын (/ar, /intro2) canonical, og:url, хуваалцах зураг.
func staticHead(base, p string) string {
	u, img := template.HTMLEscapeString(base+p), template.HTMLEscapeString(base+"/og.jpg")
	return `<link rel="canonical" href="` + u + `"><meta property="og:url" content="` + u + `"><meta property="og:site_name" content="surgalt.mn"><meta property="og:locale" content="mn_MN">` +
		`<meta property="og:image" content="` + img + `"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`
}
