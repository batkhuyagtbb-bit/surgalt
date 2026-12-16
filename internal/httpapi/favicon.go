package httpapi

import (
	"bytes"
	"encoding/binary"
	"image"
	"image/png"
	"net/http"
	"sync"
)

// Сайтын дүрс жинхэнэ файлаар (өмнө нь зөвхөн data: URI байсан тул /favicon.ico 404 өгдөг байв): хайлтын үр дүн,
// хавчуурга, утасны нүүр дэлгэцэд гарна.
//   - /favicon.ico          — 16, 32, 48 px (ICO доторх PNG)
//   - /apple-touch-icon.png — 180 px (булан тайраагүй: iOS өөрөө дугуйруулна)
//   - /logo.png             — 512 px (Organization JSON-LD-ийн logo; seo.go ldHome)
// Зураг нь static/favicon.svg-тэй ижил: хар хөх дэвсгэр, цагаан «s», улбар шар цэг. Нэг удаа зурж санах ойд хадгална.

var siteIcons struct {
	once             sync.Once
	ico, apple, logo []byte
}

// iconImage — size×size дүрс. round=false бол булан тайрахгүй (apple-touch-icon).
func iconImage(size int, round bool) *image.RGBA {
	dst := image.NewRGBA(image.Rect(0, 0, size, size))
	k := float64(size) / 64
	rad := float32(0)
	if round {
		rad = float32(16 * k)
	}
	ogFill(dst, dst.Bounds(), rad, ogNavy)
	bold, _ := ogFonts()
	t := newOGText(bold, 44*k)
	t.draw(dst, ogWhite, int(27*k)-t.width("s")/2, int(47*k), "s")
	r := int(6*k + .5)
	cx, cy := int(48*k), int(43*k)
	ogFill(dst, image.Rect(cx-r, cy-r, cx+r, cy+r), float32(r), ogOrange)
	return dst
}

func iconPNG(size int, round bool) []byte {
	var buf bytes.Buffer
	_ = png.Encode(&buf, iconImage(size, round))
	return buf.Bytes()
}

// icoFile — ICO сав: толгой + зураг бүрийн бичлэг + PNG өгөгдөл (PNG-тэй ICO-г орчин үеийн бүх хөтөч, Google уншина).
func icoFile(sizes ...int) []byte {
	imgs := make([][]byte, len(sizes))
	for i, s := range sizes {
		imgs[i] = iconPNG(s, true)
	}
	var buf bytes.Buffer
	le := binary.LittleEndian
	_ = binary.Write(&buf, le, [3]uint16{0, 1, uint16(len(sizes))})
	off := 6 + 16*len(sizes)
	for i, s := range sizes {
		buf.Write([]byte{byte(s), byte(s), 0, 0}) // өргөн, өндөр (256 бол 0), өнгөний тоо, нөөц
		_ = binary.Write(&buf, le, [2]uint16{1, 32})
		_ = binary.Write(&buf, le, [2]uint32{uint32(len(imgs[i])), uint32(off)})
		off += len(imgs[i])
	}
	for _, b := range imgs {
		buf.Write(b)
	}
	return buf.Bytes()
}

func siteIconFiles() (ico, apple, logo []byte) {
	siteIcons.once.Do(func() {
		siteIcons.ico, siteIcons.apple, siteIcons.logo = icoFile(16, 32, 48), iconPNG(180, false), iconPNG(512, true)
	})
	return siteIcons.ico, siteIcons.apple, siteIcons.logo
}

// handleSiteIcon: GET /favicon.ico | /apple-touch-icon.png | /logo.png
func (s *Server) handleSiteIcon(w http.ResponseWriter, r *http.Request) {
	ico, apple, logo := siteIconFiles()
	body, ctype := ico, "image/x-icon"
	switch r.URL.Path {
	case "/apple-touch-icon.png":
		body, ctype = apple, "image/png"
	case "/logo.png":
		body, ctype = logo, "image/png"
	}
	w.Header().Set("Content-Type", ctype)
	w.Header().Set("Cache-Control", "public, max-age=86400")
	_, _ = w.Write(body)
}
