package files

import (
	"bytes"
	"encoding/binary"
	"image"
	"image/draw"
	"image/jpeg"
	"image/png"
	"strings"

	xdraw "golang.org/x/image/draw"
)

// Office баримт доторх (ppt/media, word/media, xl/media) PNG/JPEG зургийг ИЖИЛ формат, ИЖИЛ нэрээр нь дахин
// кодолно: урт тал officeMaxSide-аас их бол CatmullRom-оор багасгаж, PNG-г хамгийн сайн шахалтаар (alpha хэвээр),
// JPEG-ийг officeJPEGQuality чанараар. Харагдах байдлыг өөрчлөхгүйн тулд өнгөний профайл (PNG: iCCP/sRGB/gAMA/cHRM,
// JPEG: ICC_PROFILE) болон JPEG-ийн EXIF эргэлтийн (Orientation) тэмдэглэгээг шинэ файлд хуулна — пикселийг
// эргүүлэхгүй, тэмдэглэгээ нь хэвээр тул ямар ч програм өмнөхтэйгөө адил харуулна.

// rasterFormat — өргөтгөлөөс image.DecodeConfig-ийн буцаах форматын нэр ("" — энэ модуль хөндөхгүй).
func rasterFormat(ext string) string {
	switch strings.ToLower(ext) {
	case ".png":
		return "png"
	case ".jpg", ".jpeg", ".jpe":
		return "jpeg"
	}
	return "" // gif (хөдөлгөөнт байж болно), emf/wmf/svg/tiff/bmp/glb … — хөндөхгүй
}

// optimizeRaster нь нэг зургийг шахна. ok=false бол эхээр нь үлдээнэ: officeMinImageBytes-аас жижиг, өргөтгөл
// ба агуулга зөрсөн, хөдөлгөөнт PNG (APNG), CMYK JPEG, дэд түүвэрлэлтгүй (4:4:4) JPEG-ийг багасгах шаардлагагүй
// үед, эсвэл үр дүн officeImageMinGain-аас бага хэмнэсэн бол.
func optimizeRaster(data []byte, ext string) ([]byte, bool) {
	format := rasterFormat(ext)
	if format == "" || len(data) < officeMinImageBytes {
		return nil, false
	}
	cfg, got, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || got != format || cfg.Width < 1 || cfg.Height < 1 || cfg.Width*cfg.Height > maxPixels {
		return nil, false
	}
	scale := max(cfg.Width, cfg.Height) > officeMaxSide

	var pm pngMeta
	var jm jpegMeta
	switch format {
	case "png":
		var ok bool
		if pm, ok = parsePNG(data); !ok || pm.animated {
			return nil, false
		}
	case "jpeg":
		var ok bool
		// Go-ийн JPEG encoder үргэлж 4:2:0 бичдэг: 4:4:4 (дэлгэцийн зураг, өнгөт жижиг бичиг) зургийг багасгахгүй
		// бол өнгөний ирмэг бүдгэрч болзошгүй тул хөндөхгүй.
		if jm, ok = parseJPEG(data); !ok || jm.components == 4 || (jm.fullChroma && !scale) {
			return nil, false
		}
	}

	src, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, false
	}
	if _, cmyk := src.(*image.CMYK); cmyk {
		return nil, false
	}
	img := fitImage(src, officeMaxSide)

	var buf bytes.Buffer
	var out []byte
	switch format {
	case "png":
		enc := png.Encoder{CompressionLevel: png.BestCompression}
		if err := enc.Encode(&buf, img); err != nil {
			return nil, false
		}
		keep := pm.color
		if _, gray := img.(*image.Gray); pm.gray != gray { // саарал ICC профайл өнгөт зурагт (эсвэл эсрэгээр) тохирохгүй
			keep = withoutChunk(keep, "iCCP")
		}
		out = insertPNGChunks(buf.Bytes(), keep)
	case "jpeg":
		if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: officeJPEGQuality}); err != nil {
			return nil, false
		}
		var segs [][]byte
		if jm.orientation > 1 && jm.orientation <= 8 {
			segs = append(segs, exifOrientationSegment(jm.orientation))
		}
		out = insertJPEGSegments(buf.Bytes(), append(segs, jm.icc...))
	}
	if float64(len(out)) > float64(len(data))*(1-officeImageMinGain) {
		return nil, false
	}
	return out, true
}

// fitImage — урт тал maxSide-аас их бол харьцааг хадгалан CatmullRom-оор багасгана. Багасгах шаардлагагүй бол
// эх зургийг (16 бит бол 8 бит болгож — нүдэнд ялгаагүй, хэмжээ 2 дахин бага) буцаана. Саарал зураг саарлаараа,
// alpha-тай зураг alpha-тайгаа үлдэнэ.
func fitImage(src image.Image, maxSide int) image.Image {
	b := src.Bounds()
	w, h := b.Dx(), b.Dy()
	m := max(w, h)
	if m <= maxSide {
		switch src.(type) {
		case *image.Gray16:
			dst := image.NewGray(image.Rect(0, 0, w, h))
			draw.Draw(dst, dst.Bounds(), src, b.Min, draw.Src)
			return dst
		case *image.NRGBA64, *image.RGBA64:
			dst := image.NewNRGBA(image.Rect(0, 0, w, h))
			draw.Draw(dst, dst.Bounds(), src, b.Min, draw.Src)
			return dst
		}
		return src
	}
	w, h = max(1, (w*maxSide+m/2)/m), max(1, (h*maxSide+m/2)/m)
	r := image.Rect(0, 0, w, h)
	var dst draw.Image
	switch src.(type) {
	case *image.Gray, *image.Gray16:
		dst = image.NewGray(r)
	case *image.YCbCr: // JPEG — тунгалаг биш
		dst = image.NewRGBA(r)
	default:
		dst = image.NewNRGBA(r)
	}
	xdraw.CatmullRom.Scale(dst, r, src, b, draw.Src, nil)
	return dst
}

// ---- PNG chunk ----

const pngSignature = "\x89PNG\r\n\x1a\n"

type pngMeta struct {
	animated bool     // acTL — APNG (Go зөвхөн эхний кадрыг уншина, дахин кодолбол хөдөлгөөн алга болно)
	gray     bool     // IHDR color type 0/4 — саарал
	color    [][]byte // iCCP, sRGB, gAMA, cHRM — бүтнээр нь (урт, төрөл, өгөгдөл, CRC)
}

// parsePNG нь IDAT хүртэлх chunk-уудыг уншина (өнгөний мэдээлэл, хөдөлгөөн бүгд IDAT-аас өмнө байдаг).
func parsePNG(b []byte) (pngMeta, bool) {
	var m pngMeta
	if len(b) < 8+25 || string(b[:8]) != pngSignature || string(b[12:16]) != "IHDR" {
		return m, false
	}
	ct := b[25] // 8 (гарын үсэг) + 8 (урт, төрөл) + 4 (өргөн) + 4 (өндөр) + 1 (бит)
	m.gray = ct == 0 || ct == 4
	for p := 8; p+12 <= len(b); {
		n := int(binary.BigEndian.Uint32(b[p:]))
		if n > len(b)-p-12 {
			return m, false
		}
		switch string(b[p+4 : p+8]) {
		case "acTL":
			m.animated = true
		case "iCCP", "sRGB", "gAMA", "cHRM":
			m.color = append(m.color, b[p:p+12+n])
		case "IDAT", "IEND":
			return m, true
		}
		p += 12 + n
	}
	return m, false
}

func withoutChunk(chunks [][]byte, typ string) [][]byte {
	out := chunks[:0:0]
	for _, c := range chunks {
		if string(c[4:8]) != typ {
			out = append(out, c)
		}
	}
	return out
}

// insertPNGChunks — chunk-уудыг IHDR-ийн дараа (PLTE, IDAT-аас өмнө — стандартын шаардлага) оруулна.
func insertPNGChunks(enc []byte, chunks [][]byte) []byte {
	if len(chunks) == 0 || len(enc) < 8+12 {
		return enc
	}
	at := 8 + 12 + int(binary.BigEndian.Uint32(enc[8:]))
	if at > len(enc) {
		return enc
	}
	n := len(enc)
	for _, c := range chunks {
		n += len(c)
	}
	out := make([]byte, 0, n)
	out = append(out, enc[:at]...)
	for _, c := range chunks {
		out = append(out, c...)
	}
	return append(out, enc[at:]...)
}

// ---- JPEG сегмент ----

type jpegMeta struct {
	orientation int      // EXIF Orientation (1-8)
	icc         [][]byte // APP2 "ICC_PROFILE" сегментүүд бүтнээр (FF E2 …)
	components  int      // 1 — саарал, 3 — YCbCr, 4 — CMYK/YCCK
	fullChroma  bool     // өнгөний дэд түүвэрлэлтгүй (4:4:4)
}

// parseJPEG нь SOS хүртэлх толгойн сегментүүдийг уншина.
func parseJPEG(b []byte) (jpegMeta, bool) {
	m := jpegMeta{orientation: jpegOrientation(b)}
	if len(b) < 4 || b[0] != 0xFF || b[1] != 0xD8 {
		return m, false
	}
	for p := 2; p+4 <= len(b); {
		if b[p] != 0xFF {
			return m, false
		}
		mk := b[p+1]
		if mk == 0xFF { // дүүргэлтийн байт
			p++
			continue
		}
		if mk == 0x01 || (mk >= 0xD0 && mk <= 0xD8) { // урт талбаргүй тэмдэглэгээ
			p += 2
			continue
		}
		n := int(b[p+2])<<8 | int(b[p+3])
		if n < 2 || p+2+n > len(b) {
			return m, false
		}
		seg := b[p : p+2+n]
		switch {
		case mk == 0xDA: // SOS — толгой дууслаа
			return m, m.components > 0
		case mk == 0xE2 && len(seg) >= 16 && string(seg[4:16]) == "ICC_PROFILE\x00":
			m.icc = append(m.icc, seg)
		case mk >= 0xC0 && mk <= 0xCF && mk != 0xC4 && mk != 0xC8 && mk != 0xCC: // SOFn
			if len(seg) < 10 {
				return m, false
			}
			nf := int(seg[9])
			if nf < 1 || len(seg) < 10+3*nf {
				return m, false
			}
			m.components = nf
			// бүрэлдэхүүн бүр: id, (H<<4 | V), Tq — бүгд ижил H/V бол дэд түүвэрлэлтгүй
			m.fullChroma = nf == 3 && seg[11] == seg[14] && seg[11] == seg[17]
		}
		p += 2 + n
	}
	return m, false
}

// exifOrientationSegment — зөвхөн Orientation тэмдэглэгээтэй хамгийн бага EXIF APP1 сегмент.
func exifOrientationSegment(o int) []byte {
	return []byte{0xFF, 0xE1, 0x00, 0x22, 'E', 'x', 'i', 'f', 0, 0,
		'M', 'M', 0, 42, 0, 0, 0, 8, // TIFF толгой (big-endian), IFD0 8-р байтаас
		0, 1, // 1 оруулга
		0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, byte(o), 0, 0, // Orientation, SHORT, 1 ширхэг, утга
		0, 0, 0, 0} // дараагийн IFD байхгүй
}

// insertJPEGSegments — сегментүүдийг SOI-ийн дараа оруулна (Go-ийн encoder APP сегмент бичдэггүй).
func insertJPEGSegments(enc []byte, segs [][]byte) []byte {
	if len(segs) == 0 || len(enc) < 2 {
		return enc
	}
	n := len(enc)
	for _, s := range segs {
		n += len(s)
	}
	out := make([]byte, 0, n)
	out = append(out, enc[:2]...)
	for _, s := range segs {
		out = append(out, s...)
	}
	return append(out, enc[2:]...)
}
