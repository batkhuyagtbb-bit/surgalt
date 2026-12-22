package httpapi

import (
	"bytes"
	"html"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
)

// /lab-ийн каталог серверт (SEO, JS ажиллуулдаггүй мөлхөгч, AI хайлт): static/lab.js-ийн CATS (салбар, лаборатори,
// тайлбар), SN (туршилтын нэр), PENDING (нээгдээгүй хөдөлгүүр)-ийг эх файлаас нь уншина — lab.js нь цорын ганц эх
// сурвалж хэвээр, тоо (салбар, лаборатори) хаана ч гараар бичигдэхгүй. Дүрэм нь lab.js-ийнхтэй яг ижил:
//   - лабораторийн id = «<салбар>-<мөрийн дугаар>» (нуусан мөр бусдын id-г хөдөлгөхгүй);
//   - туршилт нь PENDING-д (хөдөлгүүр «sim» эсвэл «sim.mode») байвал хасагдана; бүх туршилт нь хасагдсан лаборатори
//     болон лабораторигүй үлдсэн салбар жагсаалтад гарахгүй;
//   - GAME-д бичигдсэн салбар (хүүхдийн сургалтын тоглоом) /lab-д биш, тусдаа /gamelab хуудсанд гарна.

type labItem struct {
	ID, Name, Desc string
	Exps           []string // туршилтын нэрс (SN-д нэртэй нь)
}

type labCat struct {
	Key, Name, Emoji string
	Game             bool // GAME-д бичигдсэн: /gamelab-ийн салбар
	Labs             []labItem
}

type labCatalog struct {
	Cats []labCat
	Labs int
}

var (
	labCatsRe    = regexp.MustCompile(`(?s)const CATS = \[(.*?)\n\]\.map\(`)
	labCatRe     = regexp.MustCompile("(?s)\\[\\s*(\"(?:[^\"\\\\]|\\\\.)*\")\\s*,\\s*(\"(?:[^\"\\\\]|\\\\.)*\")\\s*,\\s*(\"(?:[^\"\\\\]|\\\\.)*\")\\s*,\\s*\"(?:[^\"\\\\]|\\\\.)*\"\\s*,\\s*`([^`]*)`\\s*\\]")
	labGameRe    = regexp.MustCompile(`(?s)const GAME = new Set\(\[(.*?)\]\)`)
	labPendingRe = regexp.MustCompile(`(?s)const PENDING = new Set\(\[(.*?)\]\)`)
	labOrderRe   = regexp.MustCompile(`const ORDER = \{(.*?)\};`)
	labOrdPairRe = regexp.MustCompile(`(\w+)\s*:\s*\[([\d,\s]*)\]`)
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
	game := map[string]bool{}
	if m := labGameRe.FindStringSubmatch(src); m != nil {
		for _, q := range labStrRe.FindAllStringSubmatch(m[1], -1) {
			game[q[1]] = true
		}
	}
	names := map[string]string{}
	if m := labNamesRe.FindStringSubmatch(src); m != nil {
		for _, p := range labPairRe.FindAllStringSubmatch(m[1], -1) {
			names[jsStr(p[1])] = jsStr(p[2])
		}
	}
	order := map[string][]int{}
	if m := labOrderRe.FindStringSubmatch(src); m != nil {
		for _, p := range labOrdPairRe.FindAllStringSubmatch(m[1], -1) {
			for _, x := range strings.Split(p[2], ",") {
				if n, err := strconv.Atoi(strings.TrimSpace(x)); err == nil {
					order[p[1]] = append(order[p[1]], n)
				}
			}
		}
	}
	var out labCatalog
	block := labCatsRe.FindStringSubmatch(src)
	if block == nil {
		return out
	}
	for _, m := range labCatRe.FindAllStringSubmatch(block[1], -1) {
		cat := labCat{Key: jsStr(m[1]), Name: jsStr(m[2]), Emoji: jsStr(m[3])}
		cat.Game = game[cat.Key]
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
		if o := order[cat.Key]; len(o) > 0 { // lab.js ORDER — харагдах дараалал (id тогтмол)
			rank := func(l labItem) int {
				n, _ := strconv.Atoi(strings.TrimPrefix(l.ID, cat.Key+"-"))
				for k, v := range o {
					if v == n {
						return k
					}
				}
				return len(o) + 1
			}
			sort.SliceStable(cat.Labs, func(a, b int) bool { return rank(cat.Labs[a]) < rank(cat.Labs[b]) })
		}
		if len(cat.Labs) > 0 {
			out.Cats = append(out.Cats, cat)
			out.Labs += len(cat.Labs)
		}
	}
	return out
}

// only — зөвхөн тоглоомын (game=true) эсвэл зөвхөн лабораторийн салбарууд.
func (c labCatalog) only(game bool) labCatalog {
	var o labCatalog
	for _, k := range c.Cats {
		if k.Game == game {
			o.Cats = append(o.Cats, k)
			o.Labs += len(k.Labs)
		}
	}
	return o
}

var labsCache struct {
	once       sync.Once
	lab, games labCatalog
}

func loadLabs() {
	labsCache.once.Do(func() {
		if b, err := staticFS.ReadFile("static/lab.js"); err == nil {
			all := parseLabCatalog(string(b))
			labsCache.lab, labsCache.games = all.only(false), all.only(true)
		}
	})
}

// labs — embed хийсэн lab.js-ийн /lab-ийн каталог (тоглоомын салбаргүй; нэг удаа уншина).
func labs() labCatalog { loadLabs(); return labsCache.lab }

// gameLabs — /gamelab-ийн каталог (lab.js-ийн GAME салбарууд).
func gameLabs() labCatalog { loadLabs(); return labsCache.games }

// approxCount — «300 гаруй»: зуутаар доош бүхэлтгэнэ (100-аас бага бол яг тоо). Тоо нь каталогоос гардаг тул
// лаборатори нэмэгдэхэд текст дагаж өөрчлөгдөнө.
func approxCount(n int) string {
	if n < 100 || n%100 == 0 {
		return strconv.Itoa(n)
	}
	return strconv.Itoa(n/100*100) + " гаруй"
}

const (
	labTitle  = "Виртуал лаборатори — хими, физик, биологийн 3D туршилт онлайн | surgalt.mn"
	gameTitle = "Тоглоомын лаборатори — хүүхдэд зориулсан 3D сургалтын тоглоом | surgalt.mn"
)

func labDesc(c labCatalog) string {
	return "Хими, физик, биологи, инженерчлэл зэрэг " + strconv.Itoa(len(c.Cats)) + " салбарын " + approxCount(c.Labs) +
		" виртуал 3D лаборатори. Туршилтаа хөтөч дээрээ хийж, хэмжилтээ график, хүснэгтэд буулгаарай."
}

func gameDesc(c labCatalog) string {
	ns := make([]string, len(c.Cats))
	for i, k := range c.Cats {
		ns[i] = k.Name
	}
	return "Хүүхдэд зориулсан " + strconv.Itoa(c.Labs) + " 3D сургалтын тоглоом: " + strings.Join(ns, ", ") +
		". Монгол хэлээр үсэг, авиа, үе, үг, өгүүлбэр уншиж сурах тоглоомыг хөтөч дээрээ шууд тоглоно."
}

// labPage — /lab ба /gamelab хуудасны ялгаатай хэсэг (ижил lab.html, lab.js).
type labPage struct {
	path, title, h1, ogTitle, ogAlt, crumb, listName, resType, unit, exLabel string
	desc, lead                                                               func(labCatalog) string
	other                                                                    [2]string // нөгөө хуудасны холбоос: зам, нэр
	game                                                                     bool
	cat                                                                      func() labCatalog
	catKey                                                                   string    // /lab/<салбар> хуудас (labCatPage): <html data-lab-cat>
	parent                                                                   [2]string // замын мөрийн дунд шат (нэр, зам) — салбарын хуудсанд «Виртуал лаборатори»
	parent2                                                                  [2]string // лабын хуудсанд: салбар (нэр, зам)
	labID                                                                    string    // /lab/<салбар>/<лаб> (lab_og.go): <html data-lab-id>
	ogImg                                                                    string    // хуваалцах зургийн зам (хоосон бол /og.jpg)
}

// labCatPage — /lab/<салбар>: нэг салбарын лабораториудын тусдаа хуудас (өөрийн title, description, canonical, JSON-LD,
// серверийн жагсаалт). Ижил lab.html + lab.js — <html data-lab-cat="<салбар>">-аар зөвхөн тэр салбарыг харуулна.
func labCatPage(key string) (labPage, bool) {
	for _, c := range labs().Cats {
		if c.Key != key {
			continue
		}
		cat, n := c, strconv.Itoa(len(c.Labs))
		one := labCatalog{Cats: []labCat{cat}, Labs: len(cat.Labs)}
		pg := labPageLab
		pg.path, pg.catKey, pg.parent = "/lab/"+key, key, [2]string{labPageLab.crumb, labPageLab.path}
		pg.title = cat.Name + " — виртуал 3D лаборатори | surgalt.mn"
		pg.h1 = cat.Name + " — виртуал лаборатори"
		pg.ogTitle = cat.Name + " — виртуал 3D лаборатори · surgalt.mn"
		pg.ogAlt = "surgalt.mn — " + cat.Name + " виртуал лаборатори"
		pg.crumb, pg.listName = cat.Name, cat.Name+" — лабораториуд"
		pg.cat = func() labCatalog { return one }
		pg.ogImg = "/lab-og/c-" + key + ".jpg"
		names := make([]string, len(cat.Labs))
		for i, l := range cat.Labs {
			names[i] = l.Name
		}
		pg.desc = func(labCatalog) string {
			return metaDesc(cat.Name + ": " + n + " виртуал 3D лаборатори — " + strings.Join(names, ", ") + ". Хөтөч дээрээ туршилт хийж, хэмжилтээ график, хүснэгтэд буулгаарай.")
		}
		pg.lead = func(labCatalog) string {
			return html.EscapeString(cat.Name) + ` салбарын ` + n + ` лабораторийн ажлыг хөтөч дээрээ, 3D орчинд хийнэ. Програм суулгах, бүртгүүлэх шаардлагагүй.`
		}
		return pg, true
	}
	return labPage{}, false
}

var (
	labPageLab = labPage{path: "/lab", title: labTitle, h1: "Виртуал 3D лаборатори", ogTitle: "Виртуал 3D лаборатори — surgalt.mn",
		ogAlt: "surgalt.mn — виртуал 3D лаборатори", crumb: "Виртуал лаборатори", listName: "Виртуал лабораторийн салбарууд",
		resType: "Виртуал лаборатори", unit: "лаборатори", exLabel: "Туршилт", desc: labDesc, cat: labs,
		other: [2]string{"/gamelab", "Тоглоомын лаборатори"},
		lead: func(c labCatalog) string {
			return `surgalt.mn-ийн виртуал лаборатори нь ` + strconv.Itoa(len(c.Cats)) + ` салбарын ` + strconv.Itoa(c.Labs) + ` лабораторийн ажлыг хөтөч дээрээ, 3D орчинд хийх боломж олгоно. ` +
				`Багаж, төхөөрөмжөө сонгож туршилтаа явуулаад, хэмжилтээ хүснэгт, графикт буулгана. Програм суулгах, бүртгүүлэх шаардлагагүй — лабораторио сонгоод шууд эхэлнэ.`
		}}
	labPageGame = labPage{path: "/gamelab", title: gameTitle, h1: "Тоглоомын лаборатори (GameLab)", ogTitle: "Тоглоомын лаборатори (GameLab) — surgalt.mn",
		ogAlt: "surgalt.mn — хүүхдэд зориулсан 3D сургалтын тоглоом", crumb: "Тоглоомын лаборатори", listName: "Сургалтын тоглоомын цуглуулгууд",
		resType: "Сургалтын тоглоом", unit: "тоглоом", exLabel: "Тоглоом", desc: gameDesc, cat: gameLabs, game: true,
		other: [2]string{"/lab", "Виртуал лаборатори"},
		lead: func(c labCatalog) string {
			return `surgalt.mn-ийн тоглоомын лаборатори нь хүүхдэд зориулсан ` + strconv.Itoa(c.Labs) + ` 3D сургалтын тоглоомыг хөтөч дээр шууд тоглох боломж олгоно. ` +
				`Том дүрс товч, дуу авиа, од, наалтаар урамшуулж, хүүхэд өөрөө тоглон суралцана; эцэг эх, багшид зориулсан зорилго, арга зүйн тайлбар тоглоом бүрт бий. Програм суулгах, бүртгүүлэх шаардлагагүй.`
		}}
)

// labHead — /lab-ийн <head>-ийн SEO хэсэг (title, description, canonical, Open Graph, JSON-LD).
func labHead(c labCatalog, base string) string { return labPageLab.head(c, base) }

func (pg labPage) head(c labCatalog, base string) string {
	e := html.EscapeString
	url, desc := base+pg.path, pg.desc(c)
	var b strings.Builder
	b.WriteString("<title>" + e(pg.title) + "</title>\n")
	b.WriteString(`<meta name="description" content="` + e(desc) + `">` + "\n")
	b.WriteString(`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">` + "\n")
	b.WriteString(`<link rel="canonical" href="` + e(url) + `">` + "\n")
	// Дүрсийн /favicon.ico, apple-touch холбоосыг энд (серверт) л нэмнэ: lab.html-ийг tools/labdev/serve.js шууд (API,
	// /favicon.ico-гүй) үйлчилдэг тул эх файлд зөвхөн /static/favicon.svg үлдэнэ.
	b.WriteString(`<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png">` + "\n")
	b.WriteString(`<meta property="og:site_name" content="surgalt.mn"><meta property="og:locale" content="mn_MN"><meta property="og:type" content="website">` + "\n")
	b.WriteString(`<meta property="og:url" content="` + e(url) + `">` + "\n")
	b.WriteString(`<meta property="og:title" content="` + e(pg.ogTitle) + `">` + "\n")
	b.WriteString(`<meta property="og:description" content="` + e(desc) + `">` + "\n")
	img := base + "/og.jpg"
	if pg.ogImg != "" {
		img = base + pg.ogImg
	}
	b.WriteString(`<meta property="og:image" content="` + e(img) + `"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` +
		`<meta property="og:image:alt" content="` + e(pg.ogAlt) + `"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="` + e(img) + `">` + "\n")

	// JSON-LD: CollectionPage + замын мөр + салбаруудын жагсаалт (салбар бүр LearningResource; холбоос нь эхний лаборатори руу).
	items := make([]map[string]any, 0, len(c.Cats))
	for i, cat := range c.Cats {
		ns := make([]string, len(cat.Labs))
		for j, l := range cat.Labs {
			ns[j] = l.Name
		}
		items = append(items, map[string]any{"@type": "ListItem", "position": i + 1, "item": map[string]any{
			"@type": "LearningResource", "name": cat.Name + " — " + pg.crumbLower(), "learningResourceType": pg.resType,
			"inLanguage": "mn", "url": url + "#" + cat.Labs[0].ID, "description": metaDesc(strconv.Itoa(len(cat.Labs)) + " " + pg.unit + ": " + strings.Join(ns, ", "))}})
	}
	page := map[string]any{"@type": "CollectionPage", "@id": url, "url": url, "name": pg.h1, "description": desc, "inLanguage": "mn",
		"isPartOf": ldWebsiteRef(base), "primaryImageOfPage": img}
	list := map[string]any{"@type": "ItemList", "name": pg.listName, "numberOfItems": len(items), "itemListElement": items}
	crumbs := ldCrumbs([2]string{"surgalt.mn", base + "/"}, [2]string{pg.crumb, url})
	if pg.parent2[0] != "" {
		crumbs = ldCrumbs([2]string{"surgalt.mn", base + "/"}, [2]string{pg.parent[0], base + pg.parent[1]}, [2]string{pg.parent2[0], base + pg.parent2[1]}, [2]string{pg.crumb, url})
	} else if pg.parent[0] != "" {
		crumbs = ldCrumbs([2]string{"surgalt.mn", base + "/"}, [2]string{pg.parent[0], base + pg.parent[1]}, [2]string{pg.crumb, url})
	}
	if pg.labID != "" { // лабын хуудас: LearningResource (жагсаалт биш)
		res := map[string]any{"@type": "LearningResource", "@id": url, "url": url, "name": pg.h1, "description": desc, "inLanguage": "mn",
			"learningResourceType": pg.resType, "isAccessibleForFree": true, "image": img, "isPartOf": ldWebsiteRef(base)}
		b.WriteString(`<script type="application/ld+json">` + string(ldJS(map[string]any{"@context": "https://schema.org", "@graph": []any{res, crumbs}})) + `</script>`)
		return b.String()
	}
	b.WriteString(`<script type="application/ld+json">` + string(ldJS(map[string]any{"@context": "https://schema.org", "@graph": []any{page, list, crumbs}})) + `</script>`)
	return b.String()
}

// crumbLower — JSON-LD-ийн салбарын нэрийн дагавар («виртуал лаборатори», «тоглоомын лаборатори»).
func (pg labPage) crumbLower() string {
	if pg.game {
		return "тоглоомын лаборатори"
	}
	return "виртуал лаборатори"
}

// labStatic — каталогийн серверээс гарах HTML: H1, оршил, салбар бүр (h2), лаборатори бүр (h3 + тайлбар + туршилтын
// нэрс, /lab#<id> холбоос). JS-гүй уншигчид (хайлтын болон AI бот) бүх лабораторийг эндээс уншина; lab.js ачаалмагц
// lab-static.js энэ блокийг нууж, интерактив апп (бүтэн дэлгэц) дээр нь нээгдэнэ.
func labStatic(c labCatalog) string { return labPageLab.static(c) }

func (pg labPage) static(c labCatalog) string {
	e := html.EscapeString
	var b strings.Builder
	b.WriteString(`<main class="lab-static" id="labStatic">` + "\n")
	b.WriteString(`<header class="ls-top"><a class="ls-brand" href="/">surgalt<b>.mn</b></a><nav aria-label="Сайтын цэс"><a href="/courses">Сургалтууд</a><a href="` + pg.other[0] + `">` + e(pg.other[1]) + `</a><a href="/">Нүүр хуудас</a></nav></header>` + "\n")
	b.WriteString(`<h1>` + e(pg.h1) + `</h1>` + "\n")
	b.WriteString(`<p class="ls-lead">` + pg.lead(c) + `</p>` + "\n")
	b.WriteString(`<nav class="ls-cats" aria-label="Салбарууд">`)
	if pg.parent[0] != "" {
		b.WriteString(`<a href="` + e(pg.parent[1]) + `">← Бүх салбар</a>`)
	}
	for _, cat := range c.Cats {
		href := "#s-" + cat.Key
		if !pg.game && pg.catKey == "" {
			href = pg.path + "/" + cat.Key // салбар бүр тусдаа хуудастай (/lab/<салбар>)
		}
		b.WriteString(`<a href="` + e(href) + `"><span aria-hidden="true">` + e(cat.Emoji) + `</span> ` + e(cat.Name) + ` <i>` + strconv.Itoa(len(cat.Labs)) + `</i></a>`)
	}
	b.WriteString("</nav>\n")
	for _, cat := range c.Cats {
		b.WriteString(`<section id="s-` + e(cat.Key) + `"><h2><span aria-hidden="true">` + e(cat.Emoji) + `</span> ` + e(cat.Name) + ` <small>` + strconv.Itoa(len(cat.Labs)) + ` ` + pg.unit + `</small></h2><ul>` + "\n")
		for _, l := range cat.Labs {
			b.WriteString(`<li id="` + e(l.ID) + `"><h3><a href="` + pg.path + `#` + e(l.ID) + `">` + e(l.Name) + `</a></h3><p>` + e(l.Desc) + `</p>`)
			if len(l.Exps) > 0 {
				b.WriteString(`<p class="ls-ex"><b>` + pg.exLabel + `:</b> ` + e(strings.Join(l.Exps, " · ")) + `</p>`)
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
	labPages    sync.Map // base URL + зам → []byte (бэлэн хуудас; embed файл, каталог өөрчлөгддөггүй)
)

// labPageHTML — static/lab.html-д SEO толгой, каталогийн жагсаалтыг суулгаж, скрипт/CSS-д ?v= залгасан бэлэн хуудас.
// /gamelab нь ижил апп: <html data-lab-page="game"> — lab.js зөвхөн тоглоомын салбаруудыг харуулна.
func labPageHTML(base string, pg labPage) ([]byte, error) {
	key := base + "\x00" + pg.path
	if v, ok := labPages.Load(key); ok {
		return v.([]byte), nil
	}
	b, err := staticFS.ReadFile("static/lab.html")
	if err != nil {
		return nil, err
	}
	c := pg.cat()
	b = labHeadRe.ReplaceAllLiteral(b, []byte(pg.head(c, base)))
	b = labStaticRe.ReplaceAllLiteral(b, []byte(pg.static(c)))
	if pg.game {
		b = bytes.Replace(b, []byte("<html lang=\"mn\" data-lab-page>"), []byte("<html lang=\"mn\" data-lab-page=\"game\">"), 1)
	} else if pg.catKey != "" {
		attr := " data-lab-cat=\"" + html.EscapeString(pg.catKey) + "\""
		if pg.labID != "" {
			attr += " data-lab-id=\"" + html.EscapeString(pg.labID) + "\""
		}
		b = bytes.Replace(b, []byte("<html lang=\"mn\" data-lab-page>"), []byte("<html lang=\"mn\" data-lab-page"+attr+">"), 1)
	}
	for _, f := range []string{"/static/lab.js", "/static/vendor/three-r128.min.js", "/static/bgc.js", "/static/lab-static.js"} {
		b = bytes.ReplaceAll(b, []byte(`src="`+f+`"`), []byte(`src="`+f+`?v=`+assetVersion+`"`))
	}
	b = bytes.ReplaceAll(b, []byte(`href="/static/lab.css"`), []byte(`href="/static/lab.css?v=`+assetVersion+`"`))
	b = bytes.ReplaceAll(b, []byte(`href="/static/favicon.svg"`), []byte(`href="/static/favicon.svg?v=`+assetVersion+`"`))
	labPages.Store(key, b)
	return b, nil
}
