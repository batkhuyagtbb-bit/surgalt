package files

import (
	"archive/zip"
	"bufio"
	"context"
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"math"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime/debug"
	"strconv"
	"strings"
	"time"
)

// Баримтын шахалт (Office, PDF): оруулсны дараа ард, нэр/зам/URL-ийг өөрчлөхгүйгээр, харагдах чанар алдалгүй.
//
//   - Office (OOXML): */media/ доторх PNG/JPEG-ийг ижил форматаар (урт тал ≤1920px), видеог H.264-өөр (ffmpeg
//     байвал) дахин кодолж, бусад оруулгыг агуулгаар нь өөрчлөлгүй дахин шахна (optimize_office.go, optimize_image.go).
//   - PDF: qpdf олдвол алдагдалгүй (flate дахин шахах, object stream, linearize).
//
// Шахсан хувилбарыг түр файлд бичиж, шалгаад, баримт бүхэлдээ ≥5% багассан үед л эх файлын оронд атомаар (rename)
// тавина — эх файлд хэзээ ч шууд бичихгүй. Алдаа гарвал эх файл хэвээр үлдэнэ.

// Шахалтын бодлого — бүх босго нэг дор.
const (
	optimizeMinGain = 0.05 // баримт бүхэлдээ ≥5% багассан үед л эх файлыг солино

	officeMaxSide       = 1920      // media доторх зургийн урт тал (px); түүнээс том бол багасгана
	officeJPEGQuality   = 85        // JPEG дахин кодлох чанар
	officeMinImageBytes = 64 << 10  // үүнээс жижиг зургийг хөндөхгүй
	officeMaxImageBytes = 200 << 20 // үүнээс том зургийг санах ойд задлахгүй
	officeImageMinGain  = 0.10      // зураг ≥10% багассан үед л солино
	officeVideoMaxSide  = 1920      // баримт доторх видеоны урт тал (px)
	officeVideoMinGain  = 0.15      // видео ≥15% багассан үед л солино
	officeRecompressMax = 32 << 20  // XML/текстийг Deflate-ээр дахин шахах дээд хэмжээ (томыг эх шахалтаар нь хуулна)
	officeMaxUnpacked   = 8 << 30   // задарсан нийт хэмжээ үүнээс их бол (zip bomb) хөндөхгүй
	officeMaxEntries    = 20000     // zip оруулгын тоо үүнээс их бол хөндөхгүй (жинхэнэ баримтад хэдэн зуу л байдаг)

	optimizeJobTimeout = 30 * time.Minute // нэг файлыг шахах нийт хугацааны дээд хязгаар (ард ажиллагч)

	pdfMaxBytes    = 300 << 20 // үүнээс том PDF-ийг qpdf-ээр хөндөхгүй
	qpdfMemLimit   = 1 << 30   // qpdf процессын санах ойн дээд хязгаар (Windows Job Object)
	ffmpegMemLimit = 3 << 30   // ffmpeg процессын санах ойн дээд хязгаар (итгэлгүй видео задлах)

	// optimizeTmpDir — <STORAGE_DIR> доторх түр хавтас: багшийн хавтсанд биш тул багтаамжид тоологдохгүй,
	// rename атомаар (нэг диск) хийгдэнэ.
	optimizeTmpDir = ".optimize-tmp"
	// optimizePendingPrefix — шахах дараалалд орсон файлын тэмдэг (".optimize-pending-<нэр>", 0 байт). Сервер
	// дахин эхлэхэд үүгээр тасарсан ажлыг үргэлжлүүлнэ.
	optimizePendingPrefix = ".optimize-pending-"
)

// ErrLocked — файл өөр процесст нээлттэй тул солиж чадсангүй (Windows дээр нээлттэй файлыг rename-ээр дарж болдоггүй).
var ErrLocked = errors.New("файл өөр процесст нээлттэй (түгжээтэй)")

// errChanged — шахах явцад эх файл өөрчлөгдсөн, устсан эсвэл өөр процесс сольсон.
var errChanged = errors.New("шахах явцад эх файл өөрчлөгдсөн эсвэл устсан")

// Optimizer — баримт шахагч. Store-ийн ард ажиллагч ба optimize-files тушаал хоёулаа хэрэглэнэ.
type Optimizer struct {
	FFmpeg string    // "" — баримт доторх видеог хөндөхгүй
	QPDF   string    // "" — PDF-ийг хөндөхгүй
	TmpDir string    // түр файлууд — шахах файлтай нэг дискэнд байх ёстой
	video  videoFunc // тестэд ffmpeg-ийн оронд
}

// NewOptimizer — ffmpeg, qpdf-ийг хайж олоод <root>/.optimize-tmp-д түр файл бичих шахагч.
func NewOptimizer(root string) *Optimizer {
	return &Optimizer{FFmpeg: findFFmpeg(), QPDF: findQPDF(), TmpDir: filepath.Join(root, optimizeTmpDir)}
}

// Optimizable — энэ өргөтгөлтэй файлыг шахаж чадах эсэх.
func (o *Optimizer) Optimizable(ext string) bool {
	ext = strings.ToLower(ext)
	return isOOXMLExt(ext) || (ext == ".pdf" && o.QPDF != "")
}

// OptimizeResult — нэг файлыг шахсан үр дүн.
type OptimizeResult struct {
	Kind   string // office | pdf
	Before int64
	After  int64 // шахсан хувилбарын хэмжээ (солихгүй байсан ч)
	Images int   // солигдсон зураг
	Videos int   // солигдсон видео
	Notes  []string
	// Tmp — баримт ≥5% багассан бол шахсан хувилбар (TmpDir дотор). Дуудагч эх файлын оронд тавих эсвэл устгана.
	Tmp string
	// Orig — шахаж эхлэхэд эх файлын байдал (солихын өмнө өөрчлөгдөөгүйг шалгана).
	Orig os.FileInfo
	Skip string // солихгүй шалтгаан
}

// Worth — эх файлыг солих нь ашигтай (≥5% бага).
func (r *OptimizeResult) Worth() bool { return r.Tmp != "" }

// Optimize нь path файлыг шахаж TmpDir-д бичнэ. Эх файлд хүрэхгүй. Ашигтай бол res.Tmp-д шахсан хувилбар.
func (o *Optimizer) Optimize(ctx context.Context, path string) (*OptimizeResult, error) {
	ext := strings.ToLower(filepath.Ext(path))
	res := &OptimizeResult{}
	switch {
	case isOOXMLExt(ext):
		res.Kind = "office"
	case ext == ".pdf":
		res.Kind = "pdf"
		if o.QPDF == "" {
			res.Skip = "qpdf олдсонгүй"
			return res, nil
		}
	default:
		res.Skip = "дэмжигдэхгүй төрөл"
		return res, nil
	}
	if err := os.MkdirAll(o.TmpDir, 0o750); err != nil {
		return res, err
	}
	// Уншихдаа устгах/солихыг хориглохгүй (Windows FILE_SHARE_DELETE): багш файлаа устгаж, өөр процесс сольж
	// чадна — тэр үед солихын өмнөх шалгалт (replaceOptimized) зөрөөг илрүүлж хөндөхгүй.
	f, err := openShared(path)
	if err != nil {
		return res, err
	}
	fi, err := f.Stat()
	if err != nil {
		f.Close()
		return res, err
	}
	res.Before, res.Orig = fi.Size(), fi
	var tmp string
	if res.Kind == "office" {
		tmp, err = o.optimizeOffice(ctx, f, fi.Size(), ext, res)
		f.Close()
	} else {
		f.Close()
		if fi.Size() > pdfMaxBytes { // qpdf бүх stream-ийг задалдаг — асар том PDF-ийг хөндөхгүй
			res.Skip = fmt.Sprintf("PDF хэт том (%d MB > %d MB)", fi.Size()>>20, pdfMaxBytes>>20)
			return res, nil
		}
		tmp, err = o.optimizePDF(ctx, path)
	}
	if err != nil {
		return res, err
	}
	st, err := os.Stat(tmp)
	if err != nil {
		os.Remove(tmp)
		return res, err
	}
	res.After = st.Size()
	if float64(res.After) > float64(res.Before)*(1-optimizeMinGain) {
		os.Remove(tmp)
		res.Skip = fmt.Sprintf("хэмнэлт %.1f%% — %.0f%%-иас бага", 100*(1-float64(res.After)/math.Max(1, float64(res.Before))), 100*optimizeMinGain)
		return res, nil
	}
	res.Tmp = tmp
	return res, nil
}

func (o *Optimizer) optimizeOffice(ctx context.Context, f *os.File, size int64, ext string, res *OptimizeResult) (string, error) {
	zr, err := zip.NewReader(f, size)
	if err != nil {
		return "", fmt.Errorf("%w: %v", errNotOOXML, err)
	}
	if len(zr.File) > officeMaxEntries { // санах ой, CPU-г барих зориудаар олон оруулгатай zip
		return "", fmt.Errorf("%w: оруулга хэт олон (%d)", errNotOOXML, len(zr.File))
	}
	order, err := ooxmlOrder(zr)
	if err != nil {
		return "", err
	}
	tmp, err := os.CreateTemp(o.TmpDir, ".optimize-*"+ext)
	if err != nil {
		return "", err
	}
	ok := false
	defer func() {
		if !ok {
			tmp.Close()
			os.Remove(tmp.Name())
		}
	}()
	video := o.video
	if video == nil && o.FFmpeg != "" {
		bin := o.FFmpeg
		video = func(ctx context.Context, in, out string) error { return transcodeH264(ctx, bin, in, out) }
	}
	work := ""
	if video != nil {
		if work, err = os.MkdirTemp(o.TmpDir, ".optimize-work-*"); err != nil {
			return "", err
		}
		defer os.RemoveAll(work)
	}
	bw := bufio.NewWriterSize(tmp, 1<<20)
	st, err := rewriteOOXML(ctx, order, zr.Comment, bw, video, work)
	if err != nil {
		return "", err
	}
	if err := bw.Flush(); err != nil {
		return "", err
	}
	if err := tmp.Sync(); err != nil {
		return "", err
	}
	if err := tmp.Close(); err != nil {
		return "", err
	}
	if err := validateOOXML(order, tmp.Name(), st.changed); err != nil {
		return "", fmt.Errorf("шинэ баримт шалгалтад тэнцсэнгүй: %w", err)
	}
	res.Images, res.Videos, res.Notes = st.Images, st.Videos, st.Notes
	ok = true
	return tmp.Name(), nil
}

// optimizePDF — qpdf-ээр алдагдалгүй шахна. qpdf анхааруулга (exit 3) өгвөл эх PDF эвдэрсэн байж болзошгүй тул
// хөндөхгүй; гаралтыг `qpdf --check`-ээр шалгана.
func (o *Optimizer) optimizePDF(ctx context.Context, path string) (string, error) {
	tmp, err := os.CreateTemp(o.TmpDir, ".optimize-*.pdf")
	if err != nil {
		return "", err
	}
	tmp.Close()
	cctx, cancel := context.WithTimeout(ctx, 10*time.Minute)
	defer cancel()
	// Итгэлгүй PDF: flate bomb stream-ийг задлахад санах ой хэт өсвөл OS (Job Object) qpdf-ийг зогсооно.
	out, err := runLimited(exec.CommandContext(cctx, o.QPDF, "--recompress-flate", "--compression-level=9",
		"--object-streams=generate", "--linearize", path, tmp.Name()), qpdfMemLimit)
	if err == nil {
		out, err = runLimited(exec.CommandContext(cctx, o.QPDF, "--check", tmp.Name()), qpdfMemLimit)
	}
	if err != nil {
		os.Remove(tmp.Name())
		if ctx.Err() != nil {
			return "", ctx.Err()
		}
		return "", fmt.Errorf("qpdf: %v: %s", err, tail(out, 300))
	}
	return tmp.Name(), nil
}

// transcodeH264 — баримт доторх видеог H.264 (CRF 23, урт тал ≤1920, yuv420p) + AAC 128k, +faststart болгоно;
// өргөтгөл (сав) хэвээр. Эвдэрсэн видеог ffmpeg алгасаж богино гаралт өгч болох тул үргэлжлэх хугацааг тулгана.
func transcodeH264(ctx context.Context, ffmpeg, in, out string) error {
	cctx, cancel := context.WithTimeout(ctx, 30*time.Minute)
	defer cancel()
	format := "mp4"
	if strings.EqualFold(filepath.Ext(out), ".mov") {
		format = "mov"
	}
	side := strconv.Itoa(officeVideoMaxSide)
	input, err := ffInputArgs(in) // итгэлгүй файл: сав танигдахгүй бол (манифест г.м.) ffmpeg-д өгөхгүй
	if err != nil {
		return err
	}
	b, err := runLimited(exec.CommandContext(cctx, ffmpeg, append(append([]string{"-hide_banner", "-nostdin", "-loglevel", "error", "-y"}, input...),
		"-map", "0:v:0", "-map", "0:a:0?", "-sn", "-dn",
		// Зөвхөн багасгана (жижиг видеог томруулахгүй), харьцаа хэвээр, хэмжээ тэгш тоо (yuv420p-д шаардлагатай).
		"-vf", "scale='min("+side+",iw)':'min("+side+",ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
		"-c:v", "libx264", "-preset", "medium", "-crf", "23", "-pix_fmt", "yuv420p",
		"-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-f", format, out)...), ffmpegMemLimit)
	if err != nil {
		if ctx.Err() != nil {
			return ctx.Err()
		}
		return fmt.Errorf("ffmpeg: %v: %s", err, tail(b, 300))
	}
	din, err := mediaDuration(cctx, ffmpeg, in)
	if err != nil {
		return fmt.Errorf("эх видеоны үргэлжлэх хугацаа: %w", err)
	}
	dout, err := mediaDuration(cctx, ffmpeg, out)
	if err != nil || math.Abs(din-dout) > math.Max(1, din*0.02) {
		return fmt.Errorf("үргэлжлэх хугацаа таарахгүй (%.1fс → %.1fс)", din, dout)
	}
	return nil
}

// Мөрийн эхэнд (ffmpeg «  Duration: …» гэж догол мөртэй бичдэг) — metadata доторх «Duration:» текстээр хуурахгүй.
var durationRe = regexp.MustCompile(`(?m)^\s+Duration: (\d+):(\d{2}):(\d{2}(?:\.\d+)?)`)

// mediaDuration — `ffmpeg -i` мэдээллээс үргэлжлэх хугацаа (секунд).
func mediaDuration(ctx context.Context, ffmpeg, path string) (float64, error) {
	input, err := ffInputArgs(path)
	if err != nil {
		return 0, err
	}
	b, _ := runLimited(exec.CommandContext(ctx, ffmpeg, append([]string{"-hide_banner", "-nostdin"}, input...)...), ffmpegMemLimit) // гаралтгүй тул exit 1
	m := durationRe.FindSubmatch(b)
	if m == nil {
		return 0, errors.New("тодорхойгүй")
	}
	h, _ := strconv.ParseFloat(string(m[1]), 64)
	mi, _ := strconv.ParseFloat(string(m[2]), 64)
	s, _ := strconv.ParseFloat(string(m[3]), 64)
	return h*3600 + mi*60 + s, nil
}

func tail(b []byte, n int) string {
	s := strings.TrimSpace(string(b))
	if len(s) > n {
		s = "…" + s[len(s)-n:]
	}
	return s
}

// replaceOptimized нь tmp-г path-ын оронд атомаар (rename) тавина — эх файлд шууд бичихгүй тул hard link-ийн бусад
// зам эх агуулгаа хадгална. Шахаж эхэлснээс хойш path өөрчлөгдсөн/устсан бол хөндөхгүй (errChanged). Түгжээтэй
// (уншиж байгаа) бол waits-ийн дагуу хүлээж давтана, эцэст нь ErrLocked.
func replaceOptimized(ctx context.Context, tmp, path string, orig os.FileInfo, waits []time.Duration) error {
	for i := 0; ; i++ {
		cur, err := os.Stat(path)
		if err != nil || !os.SameFile(cur, orig) || cur.Size() != orig.Size() || !cur.ModTime().Equal(orig.ModTime()) {
			return errChanged
		}
		err = os.Rename(tmp, path)
		if err == nil {
			return nil
		}
		if !lockedErr(err) {
			return err
		}
		if i >= len(waits) {
			return ErrLocked
		}
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(waits[i]):
		}
	}
}

// keepModTime — шахсан файлын огноог эх огноо + 1 секунд болгоно: багшийн файлын жагсаалтын (огноогоор)
// дараалал хэвээр, харин HTTP Last-Modified өөрчлөгдөж хөтөч/кэш хуучин хувилбарын хэсгүүдийг (Range)
// шинэтэй холихгүй.
func keepModTime(tmp string, orig os.FileInfo) {
	_ = os.Chtimes(tmp, time.Now(), orig.ModTime().Add(time.Second))
}

// ---- ард ажиллагч (оруулсны дараа) ----

// optWorker — оруулсан Office/PDF-ийг нэг нэгээр нь ард шахна (вэб серверээс CPU булаахгүйн тулд 1 ажиллагч).
type optWorker struct {
	o    *Optimizer
	jobs chan string
	log  *slog.Logger
}

// workerWaits — файл татагдаж байвал солихыг ~2 минут хүртэл давтана.
var workerWaits = []time.Duration{time.Second, 2 * time.Second, 4 * time.Second, 8 * time.Second, 15 * time.Second, 30 * time.Second, 60 * time.Second}

func (s *Store) startOptimizer(ctx context.Context, o *Optimizer, log *slog.Logger) {
	w := &optWorker{o: o, jobs: make(chan string, 1024), log: log}
	s.opt = w
	go func() {
		for {
			select {
			case <-ctx.Done():
				return
			case p := <-w.jobs:
				w.process(ctx, p)
			}
		}
	}()
	go func() {
		cleanStaleTmp(o.TmpDir, 24*time.Hour)
		// Өмнө нь тасарсан (сервер зогссон, дараалал дүүрсэн) ажлууд.
		ms, _ := filepath.Glob(filepath.Join(s.root, "teachers", "*", "*", optimizePendingPrefix+"*"))
		for _, m := range ms {
			dir, name := filepath.Split(m)
			target := filepath.Join(dir, strings.TrimPrefix(name, optimizePendingPrefix))
			if _, err := os.Stat(target); err != nil || !o.Optimizable(filepath.Ext(target)) {
				os.Remove(m)
				continue
			}
			select {
			case w.jobs <- target:
			case <-ctx.Done():
				return
			}
		}
	}()
}

// queueOptimize нь шинээр хадгалсан файлыг (Office, qpdf байвал PDF) ард шахах дараалалд оруулна. Хариу хүлээхгүй.
func (s *Store) queueOptimize(path string) {
	w := s.opt
	if w == nil || !w.o.Optimizable(filepath.Ext(path)) {
		return
	}
	dir, name := filepath.Split(path)
	_ = os.WriteFile(filepath.Join(dir, optimizePendingPrefix+name), nil, 0o640)
	select {
	case w.jobs <- path:
	default: // дүүрсэн — дахин эхлэхэд тэмдгээс нь
	}
}

func (w *optWorker) process(parent context.Context, path string) {
	// Итгэлгүй файлын задлалтад (image, zip) алдаа гарвал нэг файлаас болж бүх сайт унахгүй.
	defer func() {
		if r := recover(); r != nil {
			w.log.Error("файл шахах үед panic — эх файл хэвээр", "path", path, "panic", r, "stack", string(debug.Stack()))
		}
	}()
	// Нэг файлд нийт хугацааны дээд хязгаар — олон зуун том зурагтай баримт ажиллагчийг цагаар эзлэхгүй.
	ctx, cancel := context.WithTimeout(parent, optimizeJobTimeout)
	defer cancel()
	dir, name := filepath.Split(path)
	marker := filepath.Join(dir, optimizePendingPrefix+name)
	defer func() {
		if parent.Err() == nil { // сервер зогсвол тэмдэг үлдэж дараа үргэлжилнэ (хугацаа хэтэрсэн бол дахин оролдохгүй)
			os.Remove(marker)
		}
	}()
	start := time.Now()
	res, err := w.o.Optimize(ctx, path)
	switch {
	case err != nil:
		if ctx.Err() == nil && !errors.Is(err, fs.ErrNotExist) {
			w.log.Warn("баримт шахаж чадсангүй — эх файл хэвээр", "file", path, "err", err)
		}
		return
	case !res.Worth():
		w.log.Info("баримт шахагдсангүй — эх файл хэвээр", "file", filepath.Base(path), "reason", res.Skip, "notes", res.Notes)
		return
	}
	keepModTime(res.Tmp, res.Orig)
	if err := replaceOptimized(ctx, res.Tmp, path, res.Orig, workerWaits); err != nil {
		os.Remove(res.Tmp)
		if ctx.Err() == nil {
			w.log.Warn("шахсан баримтыг сольж чадсангүй — эх файл хэвээр", "file", path, "err", err)
		}
		return
	}
	w.log.Info("баримт шахагдлаа", "file", filepath.Base(path), "kind", res.Kind, "before", res.Before, "after", res.After,
		"images", res.Images, "videos", res.Videos, "notes", res.Notes, "took", time.Since(start).Round(time.Millisecond))
}

// cleanStaleTmp — тасарсан ажлаас үлдсэн хуучин түр файлуудыг устгана (optimize-files зэрэг ажиллаж байж
// болзошгүй тул зөвхөн хуучныг).
func cleanStaleTmp(dir string, age time.Duration) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	for _, e := range entries {
		if fi, err := e.Info(); err == nil && time.Since(fi.ModTime()) > age && strings.HasPrefix(e.Name(), ".optimize-") {
			os.RemoveAll(filepath.Join(dir, e.Name()))
		}
	}
}

// ---- гадны програм хайх ----

// findTool — envVar орчны хувьсагч → PATH → програмын хавтас доторх tools\<name>\bin. Windows сервис системийн
// PATH-ийн өөрчлөлтийг сервер дахин ачаалах хүртэл хардаггүй тул програмын хажууд байрлуулсан хэрэгслийг шууд олно.
func findTool(envVar, name string) string {
	if p := strings.TrimSpace(os.Getenv(envVar)); p != "" {
		if fi, err := os.Stat(p); err == nil && fi.Mode().IsRegular() {
			return p
		}
	}
	if bin, err := exec.LookPath(name); err == nil {
		return bin
	}
	if exe, err := os.Executable(); err == nil {
		for _, n := range []string{name + ".exe", name} {
			p := filepath.Join(filepath.Dir(exe), "tools", name, "bin", n)
			if fi, err := os.Stat(p); err == nil && fi.Mode().IsRegular() {
				return p
			}
		}
	}
	return ""
}

// findQPDF — qpdf-ийн зам: QPDF_PATH → PATH → <exe хавтас>\tools\qpdf\bin\qpdf.exe.
func findQPDF() string { return findTool("QPDF_PATH", "qpdf") }
