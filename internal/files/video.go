package files

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"sort"
	"strconv"
	"strings"
	"time"
)

// Видеог бүх төхөөрөмж (iPhone/iPad-ийн Safari ба апп-ын AVPlayer, Android, бүх хөтөч) тоглуулдаг
// MP4 (H.264 + AAC) болгон ард хөрвүүлж, 6 минутаас урт бол 6 минутын хэсгүүдэд хуваана (хэсэг бүр бие даасан
// MP4, moov эхэндээ — шууд тоглож эхэлнэ, хил дээр keyframe). Эхний хэсэг нь "<нэр>.mp4" (хичээлд холбосон зам
// хэвээр), дараагийнх нь "<нэр>.p02.mp4"… Хэсгүүдийн жагсаалт ".<нэр>.mp4.parts" нуугдмал файлд хадгалагдана —
// тоглуулагч тэдгээрийг дараалан тасралтгүй тоглуулна.
// Хөрвүүлж байх үед эх файл ".processing-<эцсийн нэр>.<эх өргөтгөл>" нэртэй
// нуугдмал байна; дуусмагц "<эцсийн нэр>.mp4" болж, эх нь устана.
// Эцсийн зам upload-ийн хариунд шууд очих тул хичээлд тэр даруй холбож болно.
//
// Өмнө нь WebM (VP9 + Opus) болгодог байсан — iOS 17.4-өөс өмнөх Safari, апп-ын AVPlayer тоглуулдаггүй.
// Хуучин "<нэр>.webm" холбоосууд хичээлд хэвээр: MP4 болгон хөрвүүлсэн бол (`surgalt video-mp4`, video_mp4.go)
// Canonical/Open/Parts нь "<нэр>.mp4"-ийг олгоно.

const (
	processingPrefix = ".processing-"
	failedPrefix     = ".failed-"
	// SegmentSec — видеоны нэг хэсгийн урт (6 минут).
	SegmentSec = 360
)

// partRe — эхний хэсгээс бусад хэсгүүдийн нэр ("….p02.mp4", хуучин "….p02.webm").
var partRe = regexp.MustCompile(`\.p\d{2}(\.(?:webm|mp4))$`)

// firstPartOf — "<нэр>.p02.mp4" → "<нэр>.mp4" (эхний хэсгийн нэр).
func firstPartOf(name string) string { return partRe.ReplaceAllString(name, "$1") }

func partsFile(dst string) string {
	dir, name := filepath.Split(dst)
	return filepath.Join(dir, "."+name+".parts")
}

// h264Args — ffmpeg-ийн кодлох тохиргоо: H.264 High + AAC стерео. 1280px-ээс өргөн бол багасгана (тэгш хэмжээ —
// yuv420p-д заавал); CRF чанарын горим ба дээд bitrate (100 Mbps сувагт олон үзэгч). Тогтмол fps, дээд тал нь 30:
// лекцэд хангалттай, дэлгэцийн бичлэгийн буруу таньсан fps (WebM-ийн 1000/1) кадрыг давхардуулахгүй, x264 level-ийг
// зөв (720p30 → 3.1) тооцно — хувьсах fps-д 1000 fps гэж үзээд level 6.0 тэмдэглэдэг (утас тоглуулахгүй байж болно),
// мөн 6 минутын хил яг тусна.
func h264Args() []string {
	return []string{
		"-vf", "scale='min(1280,trunc(iw/2)*2)':-2,format=yuv420p", "-fpsmax", "30",
		"-c:v", "libx264", "-preset", "medium", "-crf", "25", "-maxrate", "2500k", "-bufsize", "5000k", "-profile:v", "high",
		"-c:a", "aac", "-b:a", "96k", "-ac", "2",
	}
}

// mp4Sibling — хуучин "<нэр>.webm" → "<нэр>.mp4" (WebM биш эсвэл хүчингүй нэр бол "").
func mp4Sibling(name string) string {
	if !strings.HasSuffix(name, ".webm") {
		return ""
	}
	alt := strings.TrimSuffix(name, ".webm") + ".mp4"
	if !fileNameRe.MatchString(alt) {
		return ""
	}
	return alt
}

// Canonical — хичээлд холбогдсон хуучин "/files/<teacher>/<vis>/<нэр>.webm" замыг MP4 болгон хөрвүүлсэн бол
// "<нэр>.mp4" руу чиглүүлнэ (MP4 байвал түүнийг илүүд үзнэ — iPhone WebM тоглуулдаггүй). Бусад зам, асуулгатай
// (гарын үсэгтэй) замыг хэвээр нь буцаана.
func (s *Store) Canonical(path string) string {
	if !strings.HasPrefix(path, "/files/") || strings.ContainsAny(path, "?#") || !strings.HasSuffix(path, ".webm") {
		return path
	}
	teacher, vis, name, ok := SplitPath(path)
	if !ok || (vis != Public && vis != Private) {
		return path
	}
	alt := mp4Sibling(name)
	if alt == "" {
		return path
	}
	dir, err := s.teacherDir(teacher)
	if err != nil {
		return path
	}
	if fi, err := os.Stat(filepath.Join(dir, vis, alt)); err != nil || !fi.Mode().IsRegular() {
		return path
	}
	return "/files/" + teacher + "/" + vis + "/" + url.PathEscape(alt)
}

// Parts нь "/files/<teacher>/<vis>/<name>.mp4" (эсвэл хуучин .webm) видеоны бүх хэсгийн замыг (эхнийхийг
// оруулаад) буцаана. Хуваагдаагүй бол nil.
func (s *Store) Parts(path string) []string {
	path = s.Canonical(strings.SplitN(path, "?", 2)[0])
	if lp := strings.ToLower(path); !strings.HasPrefix(path, "/files/") || (!strings.HasSuffix(lp, ".webm") && !strings.HasSuffix(lp, ".mp4")) {
		return nil
	}
	rest := strings.Split(strings.TrimPrefix(path, "/files/"), "/")
	if len(rest) != 3 {
		return nil
	}
	name, err := url.PathUnescape(rest[2])
	if err != nil || !fileNameRe.MatchString(name) || (rest[1] != Public && rest[1] != Private) {
		return nil
	}
	dir, err := s.teacherDir(rest[0])
	if err != nil {
		return nil
	}
	b, err := os.ReadFile(partsFile(filepath.Join(dir, rest[1], name)))
	if err != nil {
		return nil
	}
	var names []string
	if json.Unmarshal(b, &names) != nil || len(names) < 2 {
		return nil
	}
	out := make([]string, 0, len(names))
	for _, n := range names {
		if !fileNameRe.MatchString(n) {
			return nil
		}
		out = append(out, "/files/"+rest[0]+"/"+rest[1]+"/"+url.PathEscape(n))
	}
	return out
}

// isOfficeExt: LibreOffice-оор PDF болгож болох баримтууд. Excel (.xls/.xlsx/.ods) хөрвүүлэхгүй — хичээл
// дотор хүснэгт хэлбэрээр (томьёо бодогдоно) шууд харуулна.
func isOfficeExt(ext string) bool {
	switch ext {
	case ".doc", ".docx", ".ppt", ".pptx", ".odt", ".odp", ".rtf":
		return true
	}
	return false
}

// isLegacyOfficeExt: хөтөч шууд харуулж чадахгүй хуучин формат — үргэлж PDF болгоно. Орчин үеийн .pptx/.docx
// эх хэвээрээ үлдэж хичээл дотор слайд тоглуулагч (нисэж орж ирдэг), Word харагчаар харагдана.
func isLegacyOfficeExt(ext string) bool {
	switch ext {
	case ".doc", ".ppt", ".odt", ".odp", ".rtf":
		return true
	}
	return false
}

// targetExt нь хөрвүүлэлтийн дараах өргөтгөл ("" бол хөрвүүлэхгүй). officePDF: бүх Office-ийг PDF болгох
// (жишээ нь ном оруулахад).
func (t *Transcoder) targetExt(ext string, officePDF bool) string {
	switch {
	case t == nil:
		return ""
	case isVideoExt(ext) && t.ffmpeg != "":
		return ".mp4"
	case t.soffice != "" && (isLegacyOfficeExt(ext) || (officePDF && isOfficeExt(ext))):
		return ".pdf"
	}
	return ""
}

func isVideoExt(ext string) bool {
	switch ext {
	case ".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi":
		return true
	}
	return false
}

type job struct{ src, dst string }

// Transcoder нь хязгаарлагдмал тооны ffmpeg процесс ажиллуулна.
type Transcoder struct {
	ffmpeg   string
	soffice  string
	jobs     chan job
	log      *slog.Logger
	optimize func(path string) // PDF болсон баримтыг шахах дараалалд (optimize.go)
}

// StartTranscoder: ffmpeg (видео → MP4/H.264), soffice (Office → PDF). Аль нь олдоогүй
// төрлийг хөрвүүлэхгүй, эх форматаар хадгална. Мөн баримт шахагчийг (optimize.go) эхлүүлнэ — Office доторх
// зургийг цэвэр Go-оор шахдаг тул гадны програм олдоогүй ч ажиллана.
func (s *Store) StartTranscoder(ctx context.Context, workers int, log *slog.Logger) {
	t := &Transcoder{jobs: make(chan job, 1024), log: log}
	if bin := findFFmpeg(); bin != "" {
		t.ffmpeg = bin
		log.Info("ffmpeg олдлоо — видеог MP4 (H.264) болгон шахна", "bin", bin)
	} else {
		log.Warn("ffmpeg олдсонгүй — видеог MP4 болгохгүй, эх форматаар хадгална")
	}
	for _, name := range []string{"soffice", "libreoffice"} {
		if bin, err := exec.LookPath(name); err == nil {
			t.soffice = bin
			break
		}
	}
	if t.soffice == "" {
		log.Warn("LibreOffice (soffice) олдсонгүй — Word/PowerPoint-ийг PDF болгохгүй")
	}
	opt := &Optimizer{FFmpeg: t.ffmpeg, QPDF: findQPDF(), TmpDir: filepath.Join(s.root, optimizeTmpDir)}
	if opt.QPDF != "" {
		log.Info("qpdf олдлоо — PDF-ийг алдагдалгүй шахна", "bin", opt.QPDF)
	} else {
		log.Warn("qpdf олдсонгүй — PDF-ийг шахахгүй (QPDF_PATH эсвэл <exe хавтас>\\tools\\qpdf\\bin)")
	}
	s.startOptimizer(ctx, opt, log)
	if t.ffmpeg == "" && t.soffice == "" {
		return
	}
	t.optimize = s.queueOptimize
	s.tc = t
	for i := 0; i < max(1, workers); i++ {
		go t.worker(ctx)
	}
	// Өмнө нь тасарсан ажлуудыг үргэлжлүүлнэ.
	go func() {
		matches, _ := filepath.Glob(filepath.Join(s.root, "teachers", "*", "*", processingPrefix+"*"))
		for _, m := range matches {
			t.enqueue(m, dstFor(m))
		}
	}()
}

func dstFor(src string) string {
	dir, name := filepath.Split(src)
	name = strings.TrimPrefix(name, processingPrefix)
	ext := strings.ToLower(filepath.Ext(name))
	target := ".mp4"
	if isOfficeExt(ext) {
		target = ".pdf"
	}
	return filepath.Join(dir, strings.TrimSuffix(name, filepath.Ext(name))+target)
}

func (t *Transcoder) enqueue(src, dst string) { t.jobs <- job{src, dst} }

func (t *Transcoder) worker(ctx context.Context) {
	for {
		select {
		case <-ctx.Done():
			return
		case j := <-t.jobs:
			t.run(ctx, j)
		}
	}
}

func (t *Transcoder) run(ctx context.Context, j job) {
	if strings.HasSuffix(j.dst, ".pdf") {
		t.runOffice(ctx, j)
		return
	}
	if t.ffmpeg == "" {
		return
	}
	start := time.Now()
	work, err := os.MkdirTemp(filepath.Dir(j.src), ".video-")
	if err != nil {
		t.fail(ctx, j, err, nil)
		return
	}
	defer os.RemoveAll(work)
	cctx, cancel := context.WithTimeout(ctx, 6*time.Hour)
	defer cancel()
	seg := strconv.Itoa(SegmentSec)
	input, err := ffInputArgs(j.src) // итгэлгүй файл: сав танигдахгүй бол (манифест г.м.) ffmpeg-д өгөхгүй
	if err != nil {
		t.fail(ctx, j, err, nil)
		return
	}
	cmd := exec.CommandContext(cctx, t.ffmpeg, slices.Concat(
		[]string{"-hide_banner", "-nostdin", "-loglevel", "error", "-y"}, input, h264Args(),
		// 6 минут тутам keyframe — хэсгүүд яг хил дээрээ эхэлнэ. segment_time_delta: B-frame-тэй үед timestamp-ийн
		// дугуйралтаас болж албадсан keyframe хилээс өчүүхэн өмнө тусдаг — үгүй бол хэсэг дараагийн keyframe хүртэл сунана.
		[]string{"-force_key_frames", "expr:gte(t,n_forced*" + seg + ")",
			"-f", "segment", "-segment_time", seg, "-segment_time_delta", "0.1", "-segment_format", "mp4",
			"-segment_format_options", "movflags=+faststart", "-reset_timestamps", "1",
			filepath.Join(work, "p%03d.mp4")})...)
	out, err := runLimited(cmd, ffmpegMemLimit) // итгэлгүй видео: санах ойн дээд хязгаартай
	if err != nil {
		t.fail(ctx, j, err, out)
		return
	}
	segs, _ := filepath.Glob(filepath.Join(work, "p*.mp4"))
	sort.Strings(segs)
	if len(segs) == 0 {
		t.fail(ctx, j, errors.New("ffmpeg гаралт хоосон"), out)
		return
	}
	stem := strings.TrimSuffix(filepath.Base(j.dst), filepath.Ext(j.dst))
	dir := filepath.Dir(j.dst)
	names := make([]string, len(segs))
	for i := range segs {
		names[i] = filepath.Base(j.dst)
		if i > 0 {
			names[i] = fmt.Sprintf("%s.p%02d.mp4", stem, i+1)
		}
	}
	// Жагсаалтыг эхэлж (дараагийн хэсгүүд сангийн жагсаалтад тусдаа харагдахгүй), эхний хэсгийг хамгийн сүүлд
	// тавина: түүнийг харагдах үед хэсгүүд, жагсаалт бэлэн (хуучин .webm холбоосыг Canonical шууд MP4 руу чиглүүлдэг).
	if len(names) > 1 {
		b, _ := json.Marshal(names)
		if err := os.WriteFile(partsFile(j.dst), b, 0o644); err != nil {
			t.fail(ctx, j, err, nil)
			return
		}
	}
	for i := len(segs) - 1; i >= 0; i-- {
		if err := os.Rename(segs[i], filepath.Join(dir, names[i])); err != nil {
			t.log.Error("видео хэсэг rename", "err", err)
			return
		}
	}
	os.Remove(j.src)
	t.log.Info("видео MP4 (H.264) боллоо", "dst", filepath.Base(j.dst), "parts", len(names), "took", time.Since(start).Round(time.Second))
}

func (t *Transcoder) fail(ctx context.Context, j job, err error, out []byte) {
	if ctx.Err() != nil {
		return // сервер зогсож байна — дараа үргэлжилнэ
	}
	dir, _ := filepath.Split(j.src)
	_ = os.Rename(j.src, filepath.Join(dir, failedPrefix+filepath.Base(j.dst)))
	t.log.Error("хөрвүүлэлт амжилтгүй", "src", j.src, "err", err, "out", string(out))
}

// runOffice нь Word/PowerPoint/Excel-ийг PDF болгоно (3D номоор үзүүлэхэд).
func (t *Transcoder) runOffice(ctx context.Context, j job) {
	if t.soffice == "" {
		return
	}
	start := time.Now()
	work, err := os.MkdirTemp(filepath.Dir(j.src), ".office-")
	if err != nil {
		t.fail(ctx, j, err, nil)
		return
	}
	defer os.RemoveAll(work)
	// soffice нь гаралтын нэрийг оролтоос авдаг тул тусгаарласан хавтсанд хуулна.
	in := filepath.Join(work, "in"+filepath.Ext(j.src))
	if err := os.Link(j.src, in); err != nil {
		t.fail(ctx, j, err, nil)
		return
	}
	cctx, cancel := context.WithTimeout(ctx, 10*time.Minute)
	defer cancel()
	cmd := exec.CommandContext(cctx, t.soffice, "--headless", "--norestore", "--nolockcheck",
		"-env:UserInstallation=file://"+filepath.Join(work, "profile"),
		"--convert-to", "pdf", "--outdir", work, in)
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.fail(ctx, j, err, out)
		return
	}
	if err := os.Rename(filepath.Join(work, "in.pdf"), j.dst); err != nil {
		t.fail(ctx, j, err, out)
		return
	}
	os.Remove(j.src)
	t.log.Info("баримт PDF боллоо", "dst", filepath.Base(j.dst), "took", time.Since(start).Round(time.Millisecond))
	if t.optimize != nil {
		t.optimize(j.dst)
	}
}

// findFFmpeg — ffmpeg-ийн зам: FFMPEG_PATH орчны хувьсагч → PATH → програмын хавтас доторх tools\ffmpeg\bin.
// Windows сервис системийн PATH-ийн өөрчлөлтийг сервер дахин ачаалах хүртэл хардаггүй тул програмын хажууд
// байрлуулсан ffmpeg-ийг шууд олно.
func findFFmpeg() string { return findTool("FFMPEG_PATH", "ffmpeg") }
