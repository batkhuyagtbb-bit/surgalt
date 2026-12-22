package httpapi

import (
	"bytes"
	"image"
	"image/color"
	"image/draw"
	"image/png"

	"github.com/skip2/go-qrcode"
	"golang.org/x/image/vector"
)

// prettyQR — сургалт, багшийн профайлын QR (хуваалцах, хэвлэх): нүд бүр бүхэл пикселийн хэмжээтэй (сарнихгүй), бөөрөнхий
// булантай, булангийн 3 тэмдэг брэндийн өнгөөр. Medium засварын түвшин — High-ээс сийрэг тул жижиг хэмжээнд ч тод уншигдана.
// Цайвар дэвсгэр дээр бараан (#172c6b) нүд — уншигчдын шаардах ялгаралтай. Зураг size×size, QR төвд, 3 нүдний чөлөөт хүрээтэй.
func prettyQR(text string, size int) ([]byte, error) {
	q, err := qrcode.New(text, qrcode.Medium)
	if err != nil {
		return nil, err
	}
	q.DisableBorder = true
	bm := q.Bitmap()
	n := len(bm)
	const quiet = 3
	scale := size / (n + 2*quiet)
	if scale < 2 {
		scale = 2
	}
	side := max(size, (n+2*quiet)*scale)
	img := image.NewRGBA(image.Rect(0, 0, side, side))
	draw.Draw(img, img.Bounds(), image.White, image.Point{}, draw.Src)
	off := float32((side - n*scale) / 2)
	s := float32(scale)
	finder := func(x, y int) bool { return (x < 7 && y < 7) || (x >= n-7 && y < 7) || (x < 7 && y >= n-7) }

	dots := vector.NewRasterizer(side, side)
	for y := range n {
		for x := range n {
			if bm[y][x] && !finder(x, y) {
				rrect(dots, off+float32(x)*s, off+float32(y)*s, s, s, s*0.32, false)
			}
		}
	}
	dots.Draw(img, img.Bounds(), image.NewUniform(color.RGBA{0x17, 0x2c, 0x6b, 0xff}), image.Point{})

	eyes := vector.NewRasterizer(side, side)
	for _, c := range [][2]int{{0, 0}, {n - 7, 0}, {0, n - 7}} {
		x, y := off+float32(c[0])*s, off+float32(c[1])*s
		rrect(eyes, x, y, 7*s, 7*s, 2.1*s, false)          // гадна хүрээ
		rrect(eyes, x+s, y+s, 5*s, 5*s, 1.45*s, true)      // нүх (эсрэг чиглэл)
		rrect(eyes, x+2*s, y+2*s, 3*s, 3*s, 0.95*s, false) // төв
	}
	eyes.Draw(img, img.Bounds(), image.NewUniform(color.RGBA{0x1f, 0x3c, 0x8f, 0xff}), image.Point{})

	var b bytes.Buffer
	if err := (&png.Encoder{CompressionLevel: png.BestCompression}).Encode(&b, img); err != nil {
		return nil, err
	}
	return b.Bytes(), nil
}

// rrect — бөөрөнхий булантай тэгш өнцөгт (ccw — эсрэг чиглэлд: өмнөх дүрсээс хасна).
func rrect(z *vector.Rasterizer, x, y, w, h, r float32, ccw bool) {
	k := 0.5523 * r
	if !ccw {
		z.MoveTo(x+r, y)
		z.LineTo(x+w-r, y)
		z.CubeTo(x+w-r+k, y, x+w, y+r-k, x+w, y+r)
		z.LineTo(x+w, y+h-r)
		z.CubeTo(x+w, y+h-r+k, x+w-r+k, y+h, x+w-r, y+h)
		z.LineTo(x+r, y+h)
		z.CubeTo(x+r-k, y+h, x, y+h-r+k, x, y+h-r)
		z.LineTo(x, y+r)
		z.CubeTo(x, y+r-k, x+r-k, y, x+r, y)
	} else {
		z.MoveTo(x+r, y)
		z.CubeTo(x+r-k, y, x, y+r-k, x, y+r)
		z.LineTo(x, y+h-r)
		z.CubeTo(x, y+h-r+k, x+r-k, y+h, x+r, y+h)
		z.LineTo(x+w-r, y+h)
		z.CubeTo(x+w-r+k, y+h, x+w, y+h-r+k, x+w, y+h-r)
		z.LineTo(x+w, y+r)
		z.CubeTo(x+w, y+r-k, x+w-r+k, y, x+w-r, y)
	}
	z.ClosePath()
}
