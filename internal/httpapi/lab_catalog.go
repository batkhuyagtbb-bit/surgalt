package httpapi

import (
	"bytes"
	"html"
	"regexp"
	"strconv"
	"strings"
	"sync"
)

// /lab-ийн каталог серверт (SEO, JS ажиллуулдаггүй мөлхөгч, AI хайлт): static/lab.js-ийн CATS (салбар, лаборатори,
// тайлбар), SN (туршилтын нэр), PENDING (нээгдээгүй хөдөлгүүр)-ийг эх файлаас нь уншина — lab.js нь цорын ганц эх
// сурвалж хэвээр, тоо (салбар, лаборатори) хаана ч гараар бичигдэхгүй. Дүрэм нь lab.js-ийнхтэй яг ижил:
//   - лабораторийн id = «<салбар>-<мөрийн дугаар>» (нуусан мөр бусдын id-г хөдөлгөхгүй);
//   - туршилт нь PENDING-д (хөдөлгүүр «sim» эсвэл «sim.mode») байвал хасагдана; бүх туршилт нь хасагдсан лаборатори
//     болон лабораторигүй үлдсэн салбар жагсаалтад гарахгүй.

type labItem struct {
	ID, Name, Desc string
	Exps           []string // туршилтын нэрс (SN-д нэртэй нь)
}

type labCat struct {
	Key, Name, Emoji string
	Labs             []labItem
}

type labCatalog struct {
	Cats []labCat
	Labs int
}

var (
	labCatsRe    = regexp.MustCompile(`(?s)const CATS = \[(.*?)\n\]\.map\(`)
	labCatRe     = regexp.MustCompile("(?s)\\[\\s*(\"(?:[^\"\\\\]|\\\\.)*\")\\s*,\\s*(\"(?:[^\"\\\\]|\\\\.)*\")\\s*,\\s*(\"(?:[^\"\\\\]|\\\\.)*\")\\s*,\\s*\"(?:[^\"\\\\]|\\\\.)*\"\\s*,\\s*`([^`]*)`\\s*\\]")
	labPendingRe = regexp.MustCompile(`(?s)const PENDING = new Set\(\[(.*?)\]\)`)
	labNamesRe   = regexp.MustCompile(`(?s)const SN = \{(.*?)\n\};`)
	labPairRe    = regexp.MustCompile(`("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")`)
	labStrRe     = regexp.MustCompile(`"((?:[^"\\]|\\.)*)"`)
)

// jsStr — JS-ийн давхар хашилттай мөрийг задална (\" \\ \uXXXX); Go-д танигдахгүй escape байвал хашилтыг л авна.
func jsStr(q string) string {
	if s, err := strconv.Unquote(q); err == nil {
		return s
	}
	return strings.Trim(q, `"`)
}

// parseLabCatalog — lab.js-ийн эх текстээс нээлттэй лабораториудын каталог.
func parseLabCatalog(src string) labCatalog {
	pending := map[string]bool{}
	if m := labPendingRe.FindStringSubmatch(src); m != nil {
		for _, q := range labStrRe.FindAllStringSubmatch(m[1], -1) {
			pending[q[1]] = true
		}
	}
	names := map[string]string{}
	if m := labNamesRe.FindStringSubmatch(src); m != nil {
		for _, p := range labPairRe.FindAllStringSubmatch(m[1], -1) {
			names[jsStr(p[1])] = jsStr(p[2])
		}
	}
	var out labCatalog
	block := labCatsRe.FindStringSubmatch(src)
	if block == nil {
		return out
	}
	for _, m := range labCatRe.FindAllStringSubmatch(block[1], -1) {
		cat := labCat{Key: jsStr(m[1]), Name: jsStr(m[2]), Emoji: jsStr(m[3])}
		for i, ln := range strings.Split(strings.TrimSpace(m[4]), "\n") {
			parts := strings.Split(ln, "|")
			if len(parts) < 3 {
				continue
			}
			lab := labItem{ID: cat.Key + "-" + strconv.Itoa(i+1), Name: strings.TrimSpace(parts[0]), Desc: strings.TrimSpace(parts[1])}
			live := 0
			seen := map[string]bool{}
			for _, x := range strings.Split(parts[2], ",") {
				key := strings.TrimSpace(x) // sim.mode[:sub]
				sm, _, _ := strings.Cut(key, ":")
				sim, mode, _ := strings.Cut(sm, ".")
				mode, _, _ = strings.Cut(mode, ".")
				if key == "" || pending[sim] || pending[sim+"."+mode] {
					continue
				}
				live++
				n := names[key]
				if n == "" {
					n = names[sm]
				}
				if n != "" && !seen[n] {
					seen[n] = true
					lab.Exps = append(lab.Exps, n)
				}
			}
			if live == 0 {
				continue
			}
			cat.Labs = append(cat.Labs, lab)
		}
		if len(cat.Labs) > 0 {
			out.Cats = append(out.Cats, cat)
			out.Labs += len(cat.Labs)
		}
	}
	return out
}

var labsCache struct {
	once sync.Once
	c    labCatalog
}

// labs — embed хийсэн lab.js-ийн каталог (нэг удаа уншина).
func labs() labCatalog {
	labsCache.once.Do(func() {
		if b, err := staticFS.ReadFile("static/lab.js"); err == nil {
			labsCache.c = parseLabCatalog(string(b))
		}
	})
	return labsCache.c
}

// approxCount — «300 гаруй»: зуутаар доош бүхэлтгэнэ (100-аас бага бол яг тоо). Тоо нь каталогоос гардаг тул
// лаборатори нэмэгдэхэд текст дагаж өөрчлөгдөнө.
func approxCount(n int) string {
	if n < 100 || n%100 == 0 {
		return strconv.Itoa(n)
	}
	return strconv.Itoa(n/100*100) + " гаруй"
}

const labTitle = "Виртуал лаборатори — хими, физик, биологийн 3D туршилт онлайн | surgalt.mn"

func labDesc(c labCatalog) string {
	return "Хими, физик, биологи, инженерчлэл зэрэг " + strconv.Itoa(len(c.Cats)) + " салбарын " + approxCount(c.Labs) +
		" виртуал 3D лаборатори. Туршилтаа хөтөч дээрээ хийж, хэмжилтээ график, хүснэгтэд буулгаарай."
}

// labHead — /lab-ийн <head>-ийн SEO хэсэг (title, description, canonical, Open Graph, JSON-LD).
func labHead(c labCatalog, base string) string {
	e := html.EscapeString
	url, desc := base+"/lab", labDesc(c)
	var b strings.Builder
	b.WriteString("<title>" + e(labTitle) + "</title>\n")
	b.WriteString(`<meta name="description" content="` + e(desc) + `">` + "\n")
	b.WriteString(`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">` + "\n")
	b.WriteString(`<link rel="canonical" href="` + e(url) + `">` + "\n")
	// Дүрсийн /favicon.ico, apple-touch холбоосыг энд (серверт) л нэмнэ: lab.html-ийг tools/labdev/serve.js шууд (API,
	// /favicon.ico-гүй) үйлчилдэг тул эх файлд зөвхөн /static/favicon.svg үлдэнэ.
	b.WriteString(`<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png">` + "\n")
	b.WriteString(`<meta property="og:site_name" content="surgalt.mn"><meta property="og:locale" content="mn_MN"><meta property="og:type" content="website">` + "\n")
	b.WriteString(`<meta property="og:url" content="` + e(url) + `">` + "\n")
	b.WriteString(`<meta property="og:title" content="Виртуал 3D лаборатори — surgalt.mn">` + "\n")
	b.WriteString(`<meta property="og:description" content="` + e(desc) + `">` + "\n")
	img := base + "/og.jpg"
	b.WriteString(`<meta property="og:image" content="` + e(img) + `"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` +
		`<meta property="og:image:alt" content="surgalt.mn — виртуал 3D лаборатори"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="` + e(img) + `">` + "\n")

	// JSON-LD: CollectionPage + замын мөр + салбаруудын жагсаалт (салбар бүр LearningResource; холбоос нь эхний лаборатори руу).
	items := make([]map[string]any, 0, len(c.Cats))
	for i, cat := range c.Cats {
		ns := make([]string, len(cat.Labs))
		for j, l := range cat.Labs {
			ns[j] = l.Name
		}
		items = append(items, map[string]any{"@type": "ListItem", "position": i + 1, "item": map[string]any{
			"@type": "LearningResource", "name": cat.Name + " — виртуал лаборатори", "learningResourceType": "Виртуал лаборатори",
			"inLanguage": "mn", "url": url + "#" + cat.Labs[0].ID, "description": metaDesc(strconv.Itoa(len(cat.Labs)) + " лаборатори: " + strings.Join(ns, ", "))}})
	}
	page := map[string]any{"@type": "CollectionPage", "@id": url, "url": url, "name": "Виртуал 3D лаборатори", "description": desc, "inLanguage": "mn",
		"isPartOf": ldWebsiteRef(base), "primaryImageOfPage": img}
	list := map[string]any{"@type": "ItemList", "name": "Виртуал лабораторийн салбарууд", "numberOfItems": len(items), "itemListElement": items}
	crumbs := ldCrumbs([2]string{"surgalt.mn", base + "/"}, [2]string{"Виртуал лаборатори", url})
	b.WriteString(`<script type="application/ld+json">` + string(ldJS(map[string]any{"@context": "https://schema.org", "@graph": []any{page, list, crumbs}})) + `</script>`)
	return b.String()
}

// labStatic — каталогийн серверээс гарах HTML: H1, оршил, салбар бүр (h2), лаборатори бүр (h3 + тайлбар + туршилтын
// нэрс, /lab#<id> холбоос). JS-гүй уншигчид (хайлтын болон AI бот) бүх лабораторийг эндээс уншина; lab.js ачаалмагц
// lab-static.js энэ блокийг нууж, интерактив апп (бүтэн дэлгэц) дээр нь нээгдэнэ.
func labStatic(c labCatalog) string {
	e := html.EscapeString
	var b strings.Builder
	nc, nl := strconv.Itoa(len(c.Cats)), strconv.Itoa(c.Labs)
	b.WriteString(`<main class="lab-static" id="labStatic">` + "\n")
	b.WriteString(`<header class="ls-top"><a class="ls-brand" href="/">surgalt<b>.mn</b></a><nav aria-label="Сайтын цэс"><a href="/courses">Сургалтууд</a><a href="/">Нүүр хуудас</a></nav></header>` + "\n")
	b.WriteString(`<h1>Виртуал 3D лаборатори</h1>` + "\n")
	b.WriteString(`<p class="ls-lead">surgalt.mn-ийн виртуал лаборатори нь ` + nc + ` салбарын ` + nl + ` лабораторийн ажлыг хөтөч дээрээ, 3D орчинд хийх боломж олгоно. ` +
		`Багаж, төхөөрөмжөө сонгож туршилтаа явуулаад, хэмжилтээ хүснэгт, графикт буулгана. Програм суулгах, бүртгүүлэх шаардлагагүй — лабораторио сонгоод шууд эхэлнэ.</p>` + "\n")
	b.WriteString(`<nav class="ls-cats" aria-label="Салбарууд">`)
	for _, cat := range c.Cats {
		b.WriteString(`<a href="#s-` + e(cat.Key) + `"><span aria-hidden="true">` + e(cat.Emoji) + `</span> ` + e(cat.Name) + ` <i>` + strconv.Itoa(len(cat.Labs)) + `</i></a>`)
	}
	b.WriteString("</nav>\n")
	for _, cat := range c.Cats {
		b.WriteString(`<section id="s-` + e(cat.Key) + `"><h2><span aria-hidden="true">` + e(cat.Emoji) + `</span> ` + e(cat.Name) + ` <small>` + strconv.Itoa(len(cat.Labs)) + ` лаборатори</small></h2><ul>` + "\n")
		for _, l := range cat.Labs {
			b.WriteString(`<li id="` + e(l.ID) + `"><h3><a href="/lab#` + e(l.ID) + `">` + e(l.Name) + `</a></h3><p>` + e(l.Desc) + `</p>`)
			if len(l.Exps) > 0 {
				b.WriteString(`<p class="ls-ex"><b>Туршилт:</b> ` + e(strings.Join(l.Exps, " · ")) + `</p>`)
			}
			b.WriteString("</li>\n")
		}
		b.WriteString("</ul></section>\n")
	}
	b.WriteString("</main>")
	return b.String()
}

var (
	labHeadRe   = regexp.MustCompile(`(?s)<!--LAB_HEAD-->.*?<!--/LAB_HEAD-->`)
	labStaticRe = regexp.MustCompile(`(?s)<!--LAB_STATIC-->.*?<!--/LAB_STATIC-->`)
	labPages    sync.Map // base URL → []byte (бэлэн хуудас; embed файл, каталог өөрчлөгддөггүй)
)

// labPageHTML — static/lab.html-д SEO толгой, каталогийн жагсаалтыг суулгаж, скрипт/CSS-д ?v= залгасан бэлэн хуудас.
func labPageHTML(base string) ([]byte, error) {
	if v, ok := labPages.Load(base); ok {
		return v.([]byte), nil
	}
	b, err := staticFS.ReadFile("static/lab.html")
	if err != nil {
		return nil, err
	}
	c := labs()
	b = labHeadRe.ReplaceAllLiteral(b, []byte(labHead(c, base)))
	b = labStaticRe.ReplaceAllLiteral(b, []byte(labStatic(c)))
	for _, f := range []string{"/static/lab.js", "/static/vendor/three-r128.min.js", "/static/bgc.js", "/static/lab-static.js"} {
		b = bytes.ReplaceAll(b, []byte(`src="`+f+`"`), []byte(`src="`+f+`?v=`+assetVersion+`"`))
	}
	b = bytes.ReplaceAll(b, []byte(`href="/static/lab.css"`), []byte(`href="/static/lab.css?v=`+assetVersion+`"`))
	b = bytes.ReplaceAll(b, []byte(`href="/static/favicon.svg"`), []byte(`href="/static/favicon.svg?v=`+assetVersion+`"`))
	labPages.Store(base, b)
	return b, nil
}
