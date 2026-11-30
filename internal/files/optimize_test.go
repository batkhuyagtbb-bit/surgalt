package files

import (
	"archive/zip"
	"bytes"
	"compress/flate"
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"hash/crc32"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"io"
	"log/slog"
	"math/rand/v2"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
	"time"
)

// ---- синтетик зураг, баримт ----

// gradient — жигд өнгөний шилжилттэй (сайн шахагддаг) зураг; alpha бол зүүн дээд дөрөвний нэг нь тунгалаг.
func gradient(w, h int, alpha bool) *image.NRGBA {
	img := image.NewNRGBA(image.Rect(0, 0, w, h))
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			a := uint8(255)
			if alpha && x < w/2 && y < h/2 {
				a = 0
			}
			img.SetNRGBA(x, y, color.NRGBA{uint8(x * 255 / w), uint8(y * 255 / h), uint8((x + y) % 256), a})
		}
	}
	return img
}

// photo — шуугиантай «зураг» (JPEG-д бодитой ачаалал).
func photo(w, h int) *image.RGBA {
	r := rand.New(rand.NewPCG(1, 2))
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			n := uint8(r.IntN(40))
			img.SetRGBA(x, y, color.RGBA{uint8(x*200/w) + n, uint8(y*200/h) + n, 120 + n, 255})
		}
	}
	return img
}

func encPNG(t *testing.T, img image.Image, level png.CompressionLevel) []byte {
	t.Helper()
	var b bytes.Buffer
	if err := (&png.Encoder{CompressionLevel: level}).Encode(&b, img); err != nil {
		t.Fatal(err)
	}
	return b.Bytes()
}

func encJPEG(t *testing.T, img image.Image, q int) []byte {
	t.Helper()
	var b bytes.Buffer
	if err := jpeg.Encode(&b, img, &jpeg.Options{Quality: q}); err != nil {
		t.Fatal(err)
	}
	return b.Bytes()
}

func pngChunk(typ string, data []byte) []byte {
	c := make([]byte, 8, 12+len(data))
	binary.BigEndian.PutUint32(c, uint32(len(data)))
	copy(c[4:], typ)
	c = append(c, data...)
	return binary.BigEndian.AppendUint32(c, crc32.ChecksumIEEE(c[4:]))
}

type zent struct {
	name   string
	data   []byte
	method uint16
}

func buildZip(t *testing.T, ents []zent) []byte { return buildZipLevel(t, ents, false) }

// buildZipBest — Deflate-ийн хамгийн сайн шахалттай (дахин шахахад хэмнэлтгүй) zip.
func buildZipBest(t *testing.T, ents []zent) []byte { return buildZipLevel(t, ents, true) }

func buildZipLevel(t *testing.T, ents []zent, best bool) []byte {
	t.Helper()
	var b bytes.Buffer
	zw := zip.NewWriter(&b)
	if best {
		zw.RegisterCompressor(zip.Deflate, func(w io.Writer) (io.WriteCloser, error) { return newBestFlate(w) })
	}
	for _, e := range ents {
		w, err := zw.CreateHeader(&zip.FileHeader{Name: e.name, Method: e.method})
		if err != nil {
			t.Fatal(err)
		}
		if _, err := w.Write(e.data); err != nil {
			t.Fatal(err)
		}
	}
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
	return b.Bytes()
}

func readZip(t *testing.T, path string) (*zip.Reader, map[string][]byte) {
	t.Helper()
	b, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	zr, err := zip.NewReader(bytes.NewReader(b), int64(len(b)))
	if err != nil {
		t.Fatal(err)
	}
	m := map[string][]byte{}
	for _, f := range zr.File {
		rc, err := f.Open()
		if err != nil {
			t.Fatal(err)
		}
		d, err := io.ReadAll(rc)
		rc.Close()
		if err != nil {
			t.Fatalf("%s: %v", f.Name, err)
		}
		m[f.Name] = d
	}
	return zr, m
}

func xmlBlob(n int) []byte {
	var b strings.Builder
	b.WriteString(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld>`)
	for i := 0; b.Len() < n; i++ {
		fmt.Fprintf(&b, `<p:sp><p:nvSpPr><p:cNvPr id="%d" name="Shape %d"/></p:nvSpPr><a:t>Сайн байна уу %d</a:t></p:sp>`, i, i, i)
	}
	b.WriteString(`</p:sld>`)
	return []byte(b.String())
}

const ctXML = `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="png" ContentType="image/png"/></Types>`

// samplePPTX — media доторх том PNG (шахагдана), жижиг PNG (хөндөхгүй), GIF, хоёр видео, XML-ийг агуулсан баримт.
// [Content_Types].xml санаатайгаар эхэнд биш.
func samplePPTX(t *testing.T) ([]byte, []zent) {
	ents := []zent{
		{"_rels/.rels", []byte(`<?xml version="1.0"?><Relationships/>`), zip.Store},
		{contentTypesName, []byte(ctXML), zip.Deflate},
		{"ppt/presentation.xml", xmlBlob(200 << 10), zip.Store}, // шахаагүй XML — Deflate болно
		{"ppt/media/image1.png", encPNG(t, gradient(2400, 1600, true), png.NoCompression), zip.Store},
		{"ppt/media/image2.png", encPNG(t, gradient(32, 32, false), png.BestCompression), zip.Store},
		{"ppt/media/anim.gif", bytes.Repeat([]byte("GIF89a-not-really"), 8000), zip.Store},
		{"ppt/media/media1.mp4", bytes.Repeat([]byte{0, 1, 2, 3, 4, 5, 6, 7}, 20000), zip.Store},
		{"ppt/media/media2.mov", bytes.Repeat([]byte{9, 8, 7, 6}, 20000), zip.Store},
		{"ppt/embeddings/oleObject1.bin", bytes.Repeat([]byte("OLE data "), 5000), zip.Deflate},
		{"docProps/thumbnail.jpeg", encJPEG(t, photo(800, 600), 100), zip.Store},
	}
	return buildZip(t, ents), ents
}

// fakeVideo — mp4-ийг хоёр дахин багасгаж, mov-ийг ердөө 5% (босгоос бага) багасгана.
func fakeVideo(_ context.Context, in, out string) error {
	b, err := os.ReadFile(in)
	if err != nil {
		return err
	}
	keep := len(b) / 2
	if strings.HasSuffix(in, ".mov") {
		keep = len(b) * 95 / 100
	}
	return os.WriteFile(out, b[:keep], 0o644)
}

func quietLog() *slog.Logger { return slog.New(slog.NewTextHandler(io.Discard, nil)) }

func newBestFlate(w io.Writer) (io.WriteCloser, error) {
	return flate.NewWriter(w, flate.BestCompression)
}

func dirEmpty(t *testing.T, dir string) {
	t.Helper()
	es, _ := os.ReadDir(dir)
	if len(es) != 0 {
		var names []string
		for _, e := range es {
			names = append(names, e.Name())
		}
		t.Fatalf("%s хоосон байх ёстой: %v", dir, names)
	}
}

// ---- зураг ----

func TestOptimizeRasterPNG(t *testing.T) {
	// Том PNG: 1920 хүртэл багасна, PNG хэвээр, alpha хэвээр, gAMA хуулагдана.
	gama := pngChunk("gAMA", []byte{0, 0, 0xB1, 0x8F})
	orig := insertPNGChunks(encPNG(t, gradient(2400, 1600, true), png.NoCompression), [][]byte{gama})
	out, ok := optimizeRaster(orig, ".PNG")
	if !ok {
		t.Fatal("том PNG шахагдах ёстой")
	}
	img, format, err := image.Decode(bytes.NewReader(out))
	if err != nil || format != "png" {
		t.Fatalf("PNG биш: %v %s", err, format)
	}
	if b := img.Bounds(); b.Dx() != 1920 || b.Dy() != 1280 {
		t.Fatalf("хэмжээ %v, хүлээсэн 1920x1280", b)
	}
	if _, _, _, al := img.At(10, 10).RGBA(); al != 0 {
		t.Fatal("тунгалаг хэсэг тунгалаг байх ёстой")
	}
	if _, _, _, al := img.At(1900, 1200).RGBA(); al != 0xffff {
		t.Fatal("тунгалаг биш хэсэг")
	}
	if !bytes.Contains(out, []byte("gAMA")) {
		t.Fatal("gAMA (өнгөний мэдээлэл) алга болсон")
	}

	// Багасгах шаардлагагүй ч муу шахсан PNG — хэмжээ хэвээр, илүү сайн шахалт.
	small := encPNG(t, gradient(800, 600, false), png.NoCompression)
	out, ok = optimizeRaster(small, ".png")
	if !ok || len(out) >= len(small)*9/10 {
		t.Fatal("шахаагүй PNG ≥10% багасах ёстой")
	}
	if cfg, _ := png.DecodeConfig(bytes.NewReader(out)); cfg.Width != 800 || cfg.Height != 600 {
		t.Fatalf("хэмжээ өөрчлөгдөх ёсгүй: %+v", cfg)
	}

	// Аль хэдийн сайн шахсан — 10%-иас бага хэмнэлт → хөндөхгүй.
	good := encPNG(t, gradient(800, 600, false), png.BestCompression)
	if _, ok := optimizeRaster(good, ".png"); ok {
		t.Fatal("хэмнэлт 10%-иас бага бол эхээр нь үлдээнэ")
	}
	// 64KB-аас жижиг.
	if _, ok := optimizeRaster(encPNG(t, gradient(40, 40, false), png.NoCompression), ".png"); ok {
		t.Fatal("жижиг зургийг хөндөхгүй")
	}
	// Өргөтгөл ба агуулга зөрсөн.
	if _, ok := optimizeRaster(small, ".jpg"); ok {
		t.Fatal(".jpg нэртэй PNG-г хөндөхгүй")
	}
	// Дэмжигдэхгүй формат.
	if _, ok := optimizeRaster(small, ".gif"); ok {
		t.Fatal("GIF-ийг хөндөхгүй")
	}
}

func TestOptimizeRasterAPNGSkipped(t *testing.T) {
	orig := encPNG(t, gradient(2400, 1600, false), png.NoCompression)
	actl := pngChunk("acTL", []byte{0, 0, 0, 2, 0, 0, 0, 0})
	if _, ok := optimizeRaster(insertPNGChunks(orig, [][]byte{actl}), ".png"); ok {
		t.Fatal("хөдөлгөөнт PNG (APNG)-г хөндөхгүй")
	}
}

func TestOptimizeRasterGrayAnd16bit(t *testing.T) {
	g := image.NewGray(image.Rect(0, 0, 2400, 1000))
	for y := 0; y < 1000; y++ {
		for x := 0; x < 2400; x++ {
			g.SetGray(x, y, color.Gray{uint8(x / 10)})
		}
	}
	// Саарал зурагт саарал ICC профайл хэвээр үлдэнэ.
	iccp := pngChunk("iCCP", append([]byte("gray\x00\x00"), 0x78, 0x9c, 0x03, 0x00, 0x00, 0x00, 0x00, 0x01))
	out, ok := optimizeRaster(insertPNGChunks(encPNG(t, g, png.NoCompression), [][]byte{iccp}), ".png")
	if !ok {
		t.Fatal("саарал PNG шахагдах ёстой")
	}
	if out[25] != 0 { // IHDR color type
		t.Fatalf("саарал хэвээр байх ёстой, color type %d", out[25])
	}
	if !bytes.Contains(out, []byte("iCCP")) {
		t.Fatal("саарал зурагт iCCP хэвээр")
	}

	// 16 бит → 8 бит (багасгахгүй ч).
	r := rand.New(rand.NewPCG(3, 4))
	w := image.NewNRGBA64(image.Rect(0, 0, 600, 400))
	for y := 0; y < 400; y++ {
		for x := 0; x < 600; x++ { // доод битүүд шуугиантай (бодит 16 битийн зураг шиг)
			w.SetNRGBA64(x, y, color.NRGBA64{uint16(x*100 + r.IntN(600)), uint16(y*150 + r.IntN(600)), 30000, 0xffff})
		}
	}
	out, ok = optimizeRaster(encPNG(t, w, png.DefaultCompression), ".png")
	if !ok {
		t.Fatal("16 битийн PNG 8 бит болж багасах ёстой")
	}
	if out[24] != 8 {
		t.Fatalf("битийн гүн %d, хүлээсэн 8", out[24])
	}
}

func TestOptimizeRasterJPEG(t *testing.T) {
	icc := append([]byte{0xFF, 0xE2, 0, 0}, append([]byte("ICC_PROFILE\x00\x01\x01"), bytes.Repeat([]byte{7}, 100)...)...)
	binary.BigEndian.PutUint16(icc[2:], uint16(len(icc)-2))
	orig := insertJPEGSegments(encJPEG(t, photo(2400, 1600), 100), [][]byte{exifOrientationSegment(6), icc})
	if jpegOrientation(orig) != 6 {
		t.Fatal("тестийн JPEG-д эргэлт алга")
	}
	out, ok := optimizeRaster(orig, ".jpeg")
	if !ok {
		t.Fatal("q100 JPEG шахагдах ёстой")
	}
	if len(out) > len(orig)*9/10 {
		t.Fatalf("хангалттай багасаагүй: %d → %d", len(orig), len(out))
	}
	cfg, format, err := image.DecodeConfig(bytes.NewReader(out))
	if err != nil || format != "jpeg" || cfg.Width != 1920 || cfg.Height != 1280 {
		t.Fatalf("1920x1280 JPEG (эргүүлэхгүй) хүлээсэн: %v %s %+v", err, format, cfg)
	}
	if jpegOrientation(out) != 6 {
		t.Fatal("EXIF эргэлт хадгалагдах ёстой")
	}
	m, ok := parseJPEG(out)
	if !ok || len(m.icc) != 1 || !bytes.Equal(m.icc[0], icc) {
		t.Fatal("ICC профайл хуулагдах ёстой")
	}

	// q75 жижиг JPEG-ийг q85-аар дахин кодлоход томорно → хөндөхгүй.
	if _, ok := optimizeRaster(encJPEG(t, photo(1200, 800), 70), ".jpg"); ok {
		t.Fatal("аль хэдийн шахсан JPEG-ийг хөндөхгүй")
	}
}

func TestParseJPEGSubsampling(t *testing.T) {
	hdr := func(hv0, hv1, hv2 byte) []byte {
		return []byte{0xFF, 0xD8,
			0xFF, 0xC0, 0, 17, 8, 0, 16, 0, 16, 3, 1, hv0, 0, 2, hv1, 1, 3, hv2, 1, // SOF0
			0xFF, 0xDA, 0, 2} // SOS
	}
	if m, ok := parseJPEG(hdr(0x11, 0x11, 0x11)); !ok || !m.fullChroma || m.components != 3 {
		t.Fatalf("4:4:4 таних ёстой: %+v %v", m, ok)
	}
	if m, ok := parseJPEG(hdr(0x22, 0x11, 0x11)); !ok || m.fullChroma {
		t.Fatalf("4:2:0 бол fullChroma=false: %+v", m)
	}
	if _, ok := parseJPEG([]byte{0xFF, 0xD8, 0xFF, 0xC0, 0, 200}); ok {
		t.Fatal("тасарсан толгой")
	}
}

// ---- Office ----

func TestOptimizeOfficeRewrite(t *testing.T) {
	dir := t.TempDir()
	doc, ents := samplePPTX(t)
	p := filepath.Join(dir, "deck.pptx")
	if err := os.WriteFile(p, doc, 0o644); err != nil {
		t.Fatal(err)
	}
	tmpDir := filepath.Join(dir, optimizeTmpDir)
	o := &Optimizer{TmpDir: tmpDir, video: fakeVideo}
	res, err := o.Optimize(context.Background(), p)
	if err != nil {
		t.Fatal(err)
	}
	if !res.Worth() || res.Images != 1 || res.Videos != 1 || res.Kind != "office" {
		t.Fatalf("үр дүн: %+v", res)
	}
	if got, _ := os.ReadFile(p); !bytes.Equal(got, doc) {
		t.Fatal("Optimize эх файлд хүрэх ёсгүй")
	}
	if res.After >= res.Before*95/100 {
		t.Fatalf("хангалттай багасаагүй: %d → %d", res.Before, res.After)
	}
	zr, got := readZip(t, res.Tmp)
	if zr.File[0].Name != contentTypesName {
		t.Fatalf("[Content_Types].xml эхэнд байх ёстой: %s", zr.File[0].Name)
	}
	if len(zr.File) != len(ents) {
		t.Fatalf("оруулгын тоо %d, хүлээсэн %d", len(zr.File), len(ents))
	}
	// Эх дараалал ([Content_Types].xml-ээс бусад).
	want := []string{contentTypesName}
	for _, e := range ents {
		if e.name != contentTypesName {
			want = append(want, e.name)
		}
	}
	method := map[string]uint16{}
	for i, f := range zr.File {
		if f.Name != want[i] {
			t.Fatalf("%d-р оруулга %s, хүлээсэн %s", i, f.Name, want[i])
		}
		method[f.Name] = f.Method
	}
	for _, e := range ents {
		switch e.name {
		case "ppt/media/image1.png":
			cfg, format, err := image.DecodeConfig(bytes.NewReader(got[e.name]))
			if err != nil || format != "png" || cfg.Width != 1920 || cfg.Height != 1280 {
				t.Fatalf("image1.png: %v %s %+v", err, format, cfg)
			}
		case "ppt/media/media1.mp4":
			if len(got[e.name]) != len(e.data)/2 {
				t.Fatal("media1.mp4 солигдох ёстой")
			}
		default: // бусад бүх оруулга агуулгаараа яг ижил
			if !bytes.Equal(got[e.name], e.data) {
				t.Fatalf("%s агуулга өөрчлөгдсөн", e.name)
			}
		}
	}
	for name, m := range map[string]uint16{
		"ppt/presentation.xml": zip.Deflate, "ppt/embeddings/oleObject1.bin": zip.Deflate,
		"ppt/media/image1.png": zip.Store, "ppt/media/media1.mp4": zip.Store, "ppt/media/anim.gif": zip.Store,
		"docProps/thumbnail.jpeg": zip.Store,
	} {
		if method[name] != m {
			t.Fatalf("%s шахалт %d, хүлээсэн %d", name, method[name], m)
		}
	}
	os.Remove(res.Tmp)
	dirEmpty(t, tmpDir) // видео задалсан түр хавтас ч үлдэхгүй
}

func TestOptimizeOfficeNotWorth(t *testing.T) {
	dir := t.TempDir()
	// Сайн шахсан XML-ээс өөр юмгүй баримт — 5%-иас бага хэмнэлт.
	doc := buildZipBest(t, []zent{{contentTypesName, []byte(ctXML), zip.Deflate}, {"word/document.xml", xmlBlob(50 << 10), zip.Deflate}})
	p := filepath.Join(dir, "a.docx")
	os.WriteFile(p, doc, 0o644)
	tmpDir := filepath.Join(dir, "tmp")
	res, err := (&Optimizer{TmpDir: tmpDir}).Optimize(context.Background(), p)
	if err != nil {
		t.Fatal(err)
	}
	if res.Worth() || res.Skip == "" {
		t.Fatalf("солих ёсгүй: %+v", res)
	}
	dirEmpty(t, tmpDir)
}

func TestOptimizeOfficeRejectsBadInput(t *testing.T) {
	dir := t.TempDir()
	tmpDir := filepath.Join(dir, "tmp")
	o := &Optimizer{TmpDir: tmpDir}
	write := func(name string, b []byte) string {
		p := filepath.Join(dir, name)
		os.WriteFile(p, b, 0o644)
		return p
	}
	// zip биш (нууц үгтэй Office бол OLE файл).
	if _, err := o.Optimize(context.Background(), write("enc.docx", []byte("\xd0\xcf\x11\xe0 not a zip"))); !errors.Is(err, errNotOOXML) {
		t.Fatalf("zip биш: %v", err)
	}
	// [Content_Types].xml алга.
	if _, err := o.Optimize(context.Background(), write("noct.pptx", buildZip(t, []zent{{"a.xml", []byte("<a/>"), zip.Deflate}}))); !errors.Is(err, errNotOOXML) {
		t.Fatalf("[Content_Types].xml алга: %v", err)
	}
	// Эвдэрсэн media (CRC зөрсөн, raw хуулах зам) — шалгалт илрүүлж эх файл хэвээр.
	doc := buildZip(t, []zent{{contentTypesName, []byte(ctXML), zip.Deflate},
		{"ppt/media/x.gif", bytes.Repeat([]byte("abcdefgh"), 4000), zip.Store},
		{"ppt/slides/slide1.xml", xmlBlob(100 << 10), zip.Store}})
	i := bytes.Index(doc, []byte("abcdefgh"))
	doc[i+100] ^= 0xff
	p := write("bad.pptx", doc)
	if _, err := o.Optimize(context.Background(), p); err == nil {
		t.Fatal("CRC зөрсөн оруулгатай баримтыг хөндөх ёсгүй")
	}
	if got, _ := os.ReadFile(p); !bytes.Equal(got, doc) {
		t.Fatal("эх файл өөрчлөгдсөн")
	}
	dirEmpty(t, tmpDir)
}

func TestIsMediaEntry(t *testing.T) {
	for name, want := range map[string]bool{
		"ppt/media/image1.png": true, "word/media/a.jpeg": true, "xl/media/x.png": true, "media/a.png": true,
		"ppt/slides/slide1.xml": false, "docProps/thumbnail.jpeg": false, "ppt/mediaX/a.png": false,
	} {
		if isMediaEntry(name) != want {
			t.Fatalf("%s: %v", name, !want)
		}
	}
}

// ---- солих ----

func TestReplaceOptimizedChecks(t *testing.T) {
	dir := t.TempDir()
	p := filepath.Join(dir, "a.pptx")
	os.WriteFile(p, []byte("original"), 0o644)
	fi, _ := os.Stat(p)
	tmp := filepath.Join(dir, "tmp")

	// Шахах явцад файл өөрчлөгдсөн → хөндөхгүй.
	os.WriteFile(tmp, []byte("opt"), 0o644)
	time.Sleep(20 * time.Millisecond)
	os.WriteFile(p, []byte("teacher re-uploaded"), 0o644)
	if err := replaceOptimized(context.Background(), tmp, p, fi, nil); !errors.Is(err, errChanged) {
		t.Fatalf("өөрчлөгдсөн файл: %v", err)
	}
	if b, _ := os.ReadFile(p); string(b) != "teacher re-uploaded" {
		t.Fatal("өөрчлөгдсөн файлыг дарж бичих ёсгүй")
	}
	// Устгагдсан → сэргээхгүй.
	fi, _ = os.Stat(p)
	os.Remove(p)
	if err := replaceOptimized(context.Background(), tmp, p, fi, nil); !errors.Is(err, errChanged) {
		t.Fatalf("устсан файл: %v", err)
	}
	if _, err := os.Stat(p); err == nil {
		t.Fatal("устгасан файлыг сэргээх ёсгүй")
	}
}

func TestReplaceOptimizedLocked(t *testing.T) {
	if runtime.GOOS != "windows" {
		t.Skip("Unix дээр нээлттэй файлыг rename-ээр дарж болно")
	}
	dir := t.TempDir()
	p := filepath.Join(dir, "a.pptx")
	os.WriteFile(p, []byte("original"), 0o644)
	fi, _ := os.Stat(p)
	tmp := filepath.Join(dir, "tmp")
	os.WriteFile(tmp, []byte("opt"), 0o644)
	f, err := os.Open(p) // сервер файлыг татуулж байна (Go-ийн os.Open устгах/rename-ийг хориглодог)
	if err != nil {
		t.Fatal(err)
	}
	if err := replaceOptimized(context.Background(), tmp, p, fi, []time.Duration{10 * time.Millisecond}); !errors.Is(err, ErrLocked) {
		t.Fatalf("түгжээтэй: %v", err)
	}
	f.Close()
	if err := replaceOptimized(context.Background(), tmp, p, fi, nil); err != nil {
		t.Fatal(err)
	}
	if b, _ := os.ReadFile(p); string(b) != "opt" {
		t.Fatal("солигдох ёстой")
	}
}

// Шахаж байх үед багш файлаа устгаж чадна (уншихдаа FILE_SHARE_DELETE).
func TestOpenSharedAllowsDelete(t *testing.T) {
	p := filepath.Join(t.TempDir(), "a.pdf")
	os.WriteFile(p, []byte("x"), 0o644)
	f, err := openShared(p)
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	if err := os.Remove(p); err != nil {
		t.Fatalf("нээлттэй байхад устгах боломжтой байх ёстой: %v", err)
	}
}

// ---- оруулсны дараах ард ажиллагч ----

func waitFor(t *testing.T, what string, cond func() bool) {
	t.Helper()
	for deadline := time.Now().Add(30 * time.Second); time.Now().Before(deadline); time.Sleep(50 * time.Millisecond) {
		if cond() {
			return
		}
	}
	t.Fatalf("хүлээгээд болсонгүй: %s", what)
}

func TestUploadQueuesOptimization(t *testing.T) {
	s := newStore(t)
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	s.startOptimizer(ctx, &Optimizer{TmpDir: filepath.Join(s.root, optimizeTmpDir)}, quietLog())
	doc, _ := samplePPTX(t)
	info, err := s.Save(tid, Private, "Лекц 1.pptx", bytes.NewReader(doc), 100<<20)
	if err != nil {
		t.Fatal(err)
	}
	if info.Status != StatusReady || info.Size != int64(len(doc)) {
		t.Fatalf("файл шууд бэлэн байх ёстой: %+v", info)
	}
	p := filepath.Join(s.root, "teachers", tid, Private, info.Name)
	marker := filepath.Join(s.root, "teachers", tid, Private, optimizePendingPrefix+info.Name)
	waitFor(t, "шахагдах", func() bool {
		fi, err := os.Stat(p)
		_, merr := os.Stat(marker)
		return err == nil && fi.Size() < int64(len(doc)) && errors.Is(merr, os.ErrNotExist)
	})
	fi, _ := os.Stat(p)
	if !fi.ModTime().Equal(info.ModTime.Add(time.Second)) {
		t.Fatalf("огноо эх + 1с байх ёстой: %v → %v", info.ModTime, fi.ModTime())
	}
	_, got := readZip(t, p)
	if len(got) != 10 {
		t.Fatalf("оруулгын тоо %d", len(got))
	}
	list, _ := s.List(tid)
	if len(list) != 1 || list[0].Name != info.Name || list[0].Size != fi.Size() {
		t.Fatalf("жагсаалт: %+v", list) // тэмдэг, түр файл харагдахгүй, нэр хэвээр
	}
	dirEmpty(t, filepath.Join(s.root, optimizeTmpDir))
}

// Сервер дахин эхлэхэд тасарсан ажил тэмдгээс нь үргэлжилнэ; файл нь устсан тэмдэг арилна.
func TestOptimizerResumesPending(t *testing.T) {
	s := newStore(t)
	dir := filepath.Join(s.root, "teachers", tid, Private)
	os.MkdirAll(dir, 0o750)
	doc, _ := samplePPTX(t)
	name := "0123456789abcdef__deck.pptx"
	os.WriteFile(filepath.Join(dir, name), doc, 0o644)
	os.WriteFile(filepath.Join(dir, optimizePendingPrefix+name), nil, 0o640)
	os.WriteFile(filepath.Join(dir, optimizePendingPrefix+"0123456789abcdef__gone.pptx"), nil, 0o640)
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	s.startOptimizer(ctx, &Optimizer{TmpDir: filepath.Join(s.root, optimizeTmpDir)}, quietLog())
	waitFor(t, "үргэлжлэх", func() bool {
		fi, err := os.Stat(filepath.Join(dir, name))
		ms, _ := filepath.Glob(filepath.Join(dir, optimizePendingPrefix+"*"))
		return err == nil && fi.Size() < int64(len(doc)) && len(ms) == 0
	})
}

// PDF: qpdf байхгүй бол дараалалд ч орохгүй; Office үргэлж.
func TestOptimizableRules(t *testing.T) {
	o := &Optimizer{}
	for ext, want := range map[string]bool{".pptx": true, ".DOCX": true, ".xlsx": true, ".xlsm": true, ".pdf": false, ".mp4": false, ".webp": false, ".ppt": false} {
		if o.Optimizable(ext) != want {
			t.Fatalf("%s: %v", ext, !want)
		}
	}
	if !(&Optimizer{QPDF: "qpdf"}).Optimizable(".pdf") {
		t.Fatal("qpdf байвал PDF")
	}
}

func TestFindQPDFEnv(t *testing.T) {
	p := filepath.Join(t.TempDir(), "qpdf.exe")
	os.WriteFile(p, []byte("x"), 0o755)
	t.Setenv("QPDF_PATH", p)
	if got := findQPDF(); got != p {
		t.Fatalf("QPDF_PATH: %q", got)
	}
	t.Setenv("QPDF_PATH", filepath.Join(t.TempDir(), "missing.exe"))
	if got := findQPDF(); strings.Contains(got, "missing") {
		t.Fatalf("байхгүй замыг буцаах ёсгүй: %q", got)
	}
}

// ---- гадны програмтай (суусан үед л) ----

// testVideo — ffmpeg-ээр өндөр битрейттэй (mpeg4 q2) туршилтын видео үүсгэнэ.
func testVideo(t *testing.T, bin, path, size string) {
	t.Helper()
	if b, err := exec.Command(bin, "-hide_banner", "-loglevel", "error", "-y",
		"-f", "lavfi", "-i", "testsrc=size="+size+":rate=25:duration=2",
		"-f", "lavfi", "-i", "sine=frequency=440:duration=2",
		"-c:v", "mpeg4", "-q:v", "2", "-c:a", "aac", "-shortest", path).CombinedOutput(); err != nil {
		t.Fatalf("тест видео: %v %s", err, b)
	}
}

// Урт тал ≤1920 (босоо ч), сондгой хэмжээ тэгш болно, жижиг видеог томруулахгүй.
func TestTranscodeH264WithFFmpeg(t *testing.T) {
	bin := findFFmpeg()
	if bin == "" {
		t.Skip("ffmpeg олдсонгүй")
	}
	for _, c := range []struct{ in, want string }{
		{"2560x1440", "1920x1080"}, {"1081x1921", "1080x1920"}, {"640x360", "640x360"}, {"1279x720", "1278x720"},
	} {
		dir := t.TempDir()
		in, out := filepath.Join(dir, "in.mp4"), filepath.Join(dir, "out.mp4")
		testVideo(t, bin, in, c.in)
		if err := transcodeH264(context.Background(), bin, in, out); err != nil {
			t.Fatalf("%s: %v", c.in, err)
		}
		b, _ := exec.Command(bin, "-hide_banner", "-i", out).CombinedOutput()
		if !bytes.Contains(b, []byte("h264")) || !bytes.Contains(b, []byte(c.want)) || !bytes.Contains(b, []byte("aac")) || !bytes.Contains(b, []byte("yuv420p")) {
			t.Fatalf("%s → H.264 %s yuv420p + AAC хүлээсэн:\n%s", c.in, c.want, b)
		}
	}
}

// Баримт доторх видео бодит ffmpeg-ээр H.264 болж, ижил нэрээр Store-оор солигдоно.
func TestOptimizeOfficeEmbeddedVideoWithFFmpeg(t *testing.T) {
	bin := findFFmpeg()
	if bin == "" {
		t.Skip("ffmpeg олдсонгүй")
	}
	dir := t.TempDir()
	v := filepath.Join(dir, "v.mp4")
	testVideo(t, bin, v, "1920x1080")
	vb, _ := os.ReadFile(v)
	p := filepath.Join(dir, "deck.pptx")
	os.WriteFile(p, buildZip(t, []zent{{contentTypesName, []byte(ctXML), zip.Deflate}, {"ppt/media/media1.mp4", vb, zip.Store}}), 0o644)
	res, err := (&Optimizer{FFmpeg: bin, TmpDir: filepath.Join(dir, "tmp")}).Optimize(context.Background(), p)
	if err != nil {
		t.Fatal(err)
	}
	if !res.Worth() || res.Videos != 1 {
		t.Fatalf("видео шахагдах ёстой: %+v", res)
	}
	zr, got := readZip(t, res.Tmp)
	if zr.File[1].Name != "ppt/media/media1.mp4" || zr.File[1].Method != zip.Store || len(got["ppt/media/media1.mp4"]) >= len(vb) {
		t.Fatalf("media1.mp4: %+v", zr.File[1].FileHeader)
	}
}

func TestOptimizePDFWithQPDF(t *testing.T) {
	bin := findQPDF()
	if bin == "" {
		t.Skip("qpdf олдсонгүй")
	}
	dir := t.TempDir()
	p := filepath.Join(dir, "a.pdf")
	os.WriteFile(p, minimalPDF(strings.Repeat("BT /F1 12 Tf 72 712 Td (Hello world) Tj ET\n", 3000)), 0o644)
	res, err := (&Optimizer{QPDF: bin, TmpDir: filepath.Join(dir, "tmp")}).Optimize(context.Background(), p)
	if err != nil {
		t.Fatal(err)
	}
	if !res.Worth() {
		t.Fatalf("шахаагүй урсгалтай PDF багасах ёстой: %+v", res)
	}
	if b, _ := os.ReadFile(res.Tmp); !bytes.HasPrefix(b, []byte("%PDF-")) {
		t.Fatal("PDF биш")
	}
}

// minimalPDF — шахаагүй нэг контент урсгалтай нэг хуудас PDF (xref-ийн байрлалыг тооцоолно).
func minimalPDF(content string) []byte {
	objs := []string{
		"<< /Type /Catalog /Pages 2 0 R >>",
		"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
		"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>",
		fmt.Sprintf("<< /Length %d >>\nstream\n%s\nendstream", len(content)+1, content),
	}
	var b bytes.Buffer
	b.WriteString("%PDF-1.4\n")
	offs := make([]int, len(objs))
	for i, o := range objs {
		offs[i] = b.Len()
		fmt.Fprintf(&b, "%d 0 obj\n%s\nendobj\n", i+1, o)
	}
	x := b.Len()
	fmt.Fprintf(&b, "xref\n0 %d\n0000000000 65535 f \n", len(objs)+1)
	for _, o := range offs {
		fmt.Fprintf(&b, "%010d 00000 n \n", o)
	}
	fmt.Fprintf(&b, "trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n", len(objs)+1, x)
	return b.Bytes()
}
