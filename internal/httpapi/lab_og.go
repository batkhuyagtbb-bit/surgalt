package httpapi

import (
	"bytes"
	"context"
	"image"
	"image/color"
	"image/draw"
	"image/jpeg"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/gen2brain/webp"
	"golang.org/x/image/vector"
)

// ---- Лабораторийг Facebook, Messenger-т хуваалцах ----
// Facebook хаягийн #-ийг үл тоодог тул лаб бүр тусдаа хаягтай: /lab/<салбар>/<лаб> — өөрийн title, тайлбар, og:image;
// нээхэд лаб шууд эхэлнэ (lab.js data-lab-id). Хуваалцах зураг (1200×630): зүүн талд «ВИРТУАЛ 3D ЛАБОРАТОРИ»,
// салбар, нэр, туршилтын тоо, «▶ Шууд эхлүүлэх»; баруун талд лабын 3D дэлгэцийн зураг (lab_thumbs.go).
//   GET /lab/{cat}/{lab}        — лабын хуудас
//   GET /lab-og/<лаб>.jpg       — лабын хуваалцах зураг
//   GET /lab-og/c-<салбар>.jpg  — салбарын хуваалцах зураг (салбарын эхний зурагтай лаб)

// labFind — нээлттэй (тоглоом биш) лаб ба түүний салбар.
func labFind(id string) (labCat, labItem, bool) {
	for _, c := range labs().Cats {
		for _, l := range c.Labs {
			if l.ID == id {
				return c, l, true
			}
		}
	}
	return labCat{}, labItem{}, false
}

// labItemPage — /lab/<салбар>/<лаб> хуудасны SEO, хуваалцах мэдээлэл (салбарын хуудсан дээр суурилна).
func labItemPage(cat labCat, l labItem) labPage {
	pg, _ := labCatPage(cat.Key)
	pg.path, pg.labID = "/lab/"+cat.Key+"/"+l.ID, l.ID
	pg.parent2 = [2]string{cat.Name, "/lab/" + cat.Key}
	pg.title = l.Name + " — " + cat.Name + " · виртуал 3D лаборатори | surgalt.mn"
	pg.h1 = l.Name
	pg.ogTitle = l.Name + " — виртуал 3D лаборатори"
	pg.ogAlt = l.Name + " — surgalt.mn виртуал лаборатори"
	pg.crumb = l.Name
	pg.ogImg = "/lab-og/" + l.ID + ".jpg"
	desc := l.Desc
	if len(l.Exps) > 0 {
		desc += " Туршилт: " + strings.Join(l.Exps, ", ") + "."
	}
	desc += " Хөтөч дээрээ үнэгүй, бүртгэлгүй шууд хийнэ."
	pg.desc = func(labCatalog) string { return metaDesc(desc) }
	return pg
}

func (s *Server) pageLabItem(w http.ResponseWriter, r *http.Request) {
	cat, l, ok := labFind(r.PathValue("lab"))
	if !ok {
		http.Redirect(w, r, "/lab/"+r.PathValue("cat"), http.StatusFound)
		return
	}
	if cat.Key != r.PathValue("cat") { // салбар буруу — зөв хаяг руу
		http.Redirect(w, r, "/lab/"+cat.Key+"/"+l.ID, http.StatusMovedPermanently)
		return
	}
	s.labPage(w, r, labItemPage(cat, l))
}

// handleLabOG: GET /lab-og/{name} — <лаб>.jpg эсвэл c-<салбар>.jpg.
func (s *Server) handleLabOG(w http.ResponseWriter, r *http.Request) {
	name, ok := strings.CutSuffix(r.PathValue("name"), ".jpg")
	if !ok {
		http.NotFound(w, r)
		return
	}
	var title, label, sub, thumb string
	if key, isCat := strings.CutPrefix(name, "c-"); isCat {
		pg, ok := labCatPage(key)
		if !ok {
			http.NotFound(w, r)
			return
		}
		c := pg.cat().Cats[0]
		exps := 0
		for _, l := range c.Labs {
			exps += len(l.Exps)
			if thumb == "" && s.labThumbFile(l.ID) != "" {
				thumb = l.ID
			}
		}
		title, label = c.Name, "ВИРТУАЛ 3D ЛАБОРАТОРИ"
		sub = strconv.Itoa(len(c.Labs)) + " лаборатори · " + strconv.Itoa(exps) + " туршилт"
	} else {
		c, l, ok := labFind(name)
		if !ok {
			http.NotFound(w, r)
			return
		}
		title, label, thumb = l.Name, strings.ToUpper(ogClean(c.Name)), l.ID
		sub = strconv.Itoa(len(l.Exps)) + " туршилт · хөтөч дээр, үнэгүй"
	}
	ver := ""
	if s.thumbs != nil {
		ver, _ = s.thumbs.list()
	}
	img, err := s.ogs.GetOrLoad(r.Context(), "lab|"+name+"|"+ver, func(context.Context) ([]byte, error) {
		return s.renderLabOG(title, label, sub, s.labThumbFile(thumb))
	})
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "зураг үүсгэж чадсангүй")
		return
	}
	h := w.Header()
	h.Set("Content-Type", "image/jpeg")
	h.Set("Cache-Control", "public, max-age=86400")
	_, _ = w.Write(img)
}

// labThumbFile — лабын дэлгэцийн зургийн зам (байхгүй бол "").
func (s *Server) labThumbFile(id string) string {
	if s.thumbs == nil || id == "" || !labThumbIDRe.MatchString(id) {
		return ""
	}
	p := filepath.Join(s.thumbs.dir, id+".webp")
	if st, err := os.Stat(p); err != nil || !st.Mode().IsRegular() {
		return ""
	}
	return p
}

// ogClean — фонтод дүрсгүй тэмдэгтийг (emoji) хасна.
func ogClean(s string) string {
	bold, _ := ogFonts()
	return strings.TrimSpace(newOGText(bold, 20).clean(s))
}

func (s *Server) renderLabOG(title, label, sub, thumbPath string) ([]byte, error) {
	bold, reg := ogFonts()
	dst := ogBrandBG()
	ogDots(dst)

	// Баруун тал: 3D дэлгэцийн зураг (560×350 — бараг жинхэнэ хэмжээгээр тод), цагаан хүрээ, сүүдэр
	const ix, iy, iw, ih = 600, 140, 540, 338
	ogFill(dst, image.Rect(ix-4, iy+10, ix+iw+14, iy+ih+22), 26, color.NRGBA{0, 0, 0, 60}) // сүүдэр
	ogFill(dst, image.Rect(ix-10, iy-10, ix+iw+10, iy+ih+10), 26, ogWhite)
	var pic image.Image
	if thumbPath != "" {
		if f, err := os.Open(thumbPath); err == nil {
			pic, _ = webp.Decode(f)
			f.Close()
		}
	}
	mask := image.NewAlpha(image.Rect(0, 0, iw, ih))
	ogRoundRect(mask, mask.Bounds(), 18, image.Opaque)
	if pic != nil {
		draw.DrawMask(dst, image.Rect(ix, iy, ix+iw, iy+ih), ogCover(pic, iw, ih, 0.5), image.Point{}, mask, image.Point{}, draw.Over)
	} else {
		draw.DrawMask(dst, image.Rect(ix, iy, ix+iw, iy+ih), image.NewUniform(color.RGBA{232, 238, 252, 255}), image.Point{}, mask, image.Point{}, draw.Over)
	}

	// Зүүн тал: шошго, нэр, дэд мөр, товч, брэнд
	const tx, maxW = 64, 500
	lt := newOGText(bold, 20)
	label = lt.fit(lt.clean(label), maxW-36)
	ogFill(dst, image.Rect(tx, 92, tx+lt.width(label)+36, 130), 19, ogOrange)
	lt.draw(dst, ogNavy, tx+18, 118, label)
	size := 54.0
	nt := newOGText(bold, size)
	lines := nt.wrap(nt.clean(title), maxW, 3)
	if len(lines) == 3 { // урт нэр — жижиг фонтоор
		size = 46
		nt = newOGText(bold, size)
		lines = nt.wrap(nt.clean(title), maxW, 3)
	}
	y := 206
	for _, ln := range lines {
		nt.draw(dst, ogWhite, tx, y, ln)
		y += int(size * 1.16)
	}
	st := newOGText(reg, 28)
	st.draw(dst, ogSoft, tx, y+14, st.fit(st.clean(sub), maxW))
	ct := newOGText(bold, 27)
	cta := "Шууд эхлүүлэх"
	cy := 486
	ogFill(dst, image.Rect(tx, cy, tx+ct.width(cta)+86, cy+60), 30, ogWhite)
	play := vector.NewRasterizer(ogW, ogH) // ▶ — фонтод байхгүй тул вектороор
	play.MoveTo(float32(tx+26), float32(cy+18))
	play.LineTo(float32(tx+48), float32(cy+30))
	play.LineTo(float32(tx+26), float32(cy+42))
	play.ClosePath()
	play.Draw(dst, dst.Bounds(), image.NewUniform(ogOrange), image.Point{})
	ct.draw(dst, ogNavy, tx+60, cy+40, cta)
	bt := newOGText(bold, 30)
	w := bt.draw(dst, ogWhite, tx, 590, "surgalt")
	bt.draw(dst, ogOrange, tx+w, 590, ".mn")

	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, dst, &jpeg.Options{Quality: 88}); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}
