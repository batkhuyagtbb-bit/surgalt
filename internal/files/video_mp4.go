package files

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

// ConvertWebM — өмнө нь WebM (VP9) болгосон видеог MP4 (H.264 + AAC) болгох `surgalt video-mp4` тушаалын цөм:
// iPhone/iPad (iOS 17.4-өөс өмнөх Safari, апп-ын AVPlayer) WebM тоглуулдаггүй. Анхдагчаар туршилт (dry-run) —
// хөрвүүлэх видеонуудыг л жагсаана. Apply үед хэсэг бүрийг (6 минутын хил хэвээр) MP4 болгож, эхний хэсгийг
// хамгийн сүүлд тавина (харагдах үед бусад хэсэг, ".parts" жагсаалт бэлэн); дараа нь эх WebM-үүдийг
// <root>/_originals/<yyyymmdd>/<ижил харьцангуй зам> руу зөөнө (буцаахад). Хичээлд холбогдсон хуучин
// "<нэр>.webm" зам өөрчлөгдөхгүй — Canonical/Open/Parts "<нэр>.mp4"-ийг олгоно (MP4 байвал түүнийг илүүд үзнэ),
// тиймээс ажиллаж буй сервертэй зэрэг аюулгүй. Сервер тухайн үед WebM-ийг дамжуулж (нээлттэй) байвал эх файлыг
// зөөж чадахгүй — «түгжээтэй» гэж мэдээлнэ; дахин ажиллуулахад (MP4 нь бэлэн тул) зөвхөн эхийг зөөнө.

// WebMOptions — video-mp4 тушаалын тохиргоо.
type WebMOptions struct {
	Root    string    // STORAGE_DIR
	Apply   bool      // false — зөвхөн жагсаана
	Teacher string    // хоосон бол бүх багш
	Out     io.Writer // мөр бүрийн тайлан
	FFmpeg  string    // хоосон бол findFFmpeg()
	// LockWaits — түгжээтэй эх файлыг зөөх давталтын хүлээлт (nil — 3 удаа 1 секунд).
	LockWaits []time.Duration
	Now       func() time.Time
}

// WebMReport — нийт дүн. Before/After нь хөрвүүлсэн видеонуудын (бүх хэсгийн) хэмжээ.
type WebMReport struct {
	Videos, Converted, Moved, Failed, Locked int
	Before, After                            int64
	OriginalsDir                             string
}

type webmVideo struct {
	dir   string   // .../teachers/<id>/<vis>
	names []string // хэсгүүд (эхнийх нь "<нэр>.webm")
}

// mp4Name — "<нэр>.webm" / "<нэр>.p02.webm" → ".mp4".
func mp4Name(webm string) string { return strings.TrimSuffix(webm, ".webm") + ".mp4" }

// ConvertWebM нь файлын санг гүйж WebM видео бүрийг MP4 болгоно.
func ConvertWebM(ctx context.Context, o WebMOptions) (*WebMReport, error) {
	root, err := filepath.Abs(o.Root)
	if err != nil {
		return nil, err
	}
	if fi, err := os.Stat(filepath.Join(root, "teachers")); err != nil || !fi.IsDir() {
		return nil, fmt.Errorf("%s дотор teachers хавтас олдсонгүй", root)
	}
	if o.Teacher != "" && !idRe.MatchString(o.Teacher) {
		return nil, ErrBadName
	}
	out := o.Out
	if out == nil {
		out = io.Discard
	}
	now := time.Now
	if o.Now != nil {
		now = o.Now
	}
	waits := o.LockWaits
	if waits == nil {
		waits = []time.Duration{time.Second, time.Second, time.Second}
	}
	ff := o.FFmpeg
	if ff == "" {
		ff = findFFmpeg()
	}
	if ff == "" && o.Apply {
		return nil, errors.New("ffmpeg олдсонгүй (FFMPEG_PATH эсвэл <exe хавтас>\\tools\\ffmpeg\\bin)")
	}
	rep := &WebMReport{OriginalsDir: filepath.Join(root, "_originals", now().Format("20060102"))}
	mode := "ТУРШИЛТ (dry-run) — файлд хүрэхгүй; бодитоор хөрвүүлэх бол -apply"
	if o.Apply {
		mode = "ХӨРВҮҮЛНЭ (-apply) — эх WebM файлууд: " + rep.OriginalsDir
	}
	fmt.Fprintf(out, "Горим: %s\nСан: %s\nffmpeg: %s\n\n", mode, root, toolState(ff, "олдсонгүй"))

	vids, err := webmVideos(root, o.Teacher)
	if err != nil {
		return nil, err
	}
	for _, v := range vids {
		if ctx.Err() != nil {
			fmt.Fprintln(out, "Тасаллаа.")
			break
		}
		rep.Videos++
		rel, _ := filepath.Rel(root, filepath.Join(v.dir, v.names[0]))
		var size int64
		for _, n := range v.names {
			if fi, err := os.Stat(filepath.Join(v.dir, n)); err == nil {
				size += fi.Size()
			}
		}
		parts := ""
		if len(v.names) > 1 {
			parts = fmt.Sprintf("  (%d хэсэг)", len(v.names))
		}
		_, err := os.Stat(filepath.Join(v.dir, mp4Name(v.names[0])))
		ready := err == nil // өмнө хөрвүүлсэн, эх нь түгжээтэй байсан
		if !o.Apply {
			if ready {
				fmt.Fprintf(out, "MP4 бэлэн  %s: эх WebM-ийг л зөөнө\n", rel)
			} else {
				rep.Before += size
				fmt.Fprintf(out, "хөрвүүлнэ  %s  %s%s\n", rel, mb(size), parts)
			}
			continue
		}
		if !ready {
			start := time.Now()
			after, err := convertVideo(ctx, ff, v)
			if err != nil {
				if ctx.Err() != nil {
					continue
				}
				rep.Failed++
				fmt.Fprintf(out, "алдаа      %s: %v\n", rel, err)
				continue
			}
			rep.Converted++
			rep.Before += size
			rep.After += after
			fmt.Fprintf(out, "хөрвүүлэв  %s  %s → %s%s  (%s)\n", rel, mb(size), mb(after), parts, time.Since(start).Round(time.Second))
		}
		// Эх WebM-үүд (ба тэдгээрийн ".parts") → _originals.
		olds := slices.Clone(v.names)
		if _, err := os.Stat(partsFile(filepath.Join(v.dir, v.names[0]))); err == nil {
			olds = append(olds, filepath.Base(partsFile(filepath.Join(v.dir, v.names[0]))))
		}
		for _, n := range olds {
			src := filepath.Join(v.dir, n)
			srel, _ := filepath.Rel(root, src)
			if err := moveOriginal(ctx, src, filepath.Join(rep.OriginalsDir, srel), waits); err != nil {
				if errors.Is(err, ErrLocked) {
					rep.Locked++
					fmt.Fprintf(out, "түгжээтэй  %s: файл нээлттэй байна — дараа дахин ажиллуулна уу (MP4 нь аль хэдийн ашиглагдаж байна)\n", srel)
				} else {
					rep.Failed++
					fmt.Fprintf(out, "алдаа      %s: эхийг зөөж чадсангүй: %v\n", srel, err)
				}
				continue
			}
			rep.Moved++
		}
	}

	if o.Apply {
		fmt.Fprintf(out, "\nНийт: %d WebM видео; хөрвүүлсэн %d — %s → %s; эх файл зөөсөн %d; алдаа %d, түгжээтэй %d\n",
			rep.Videos, rep.Converted, mb(rep.Before), mb(rep.After), rep.Moved, rep.Failed, rep.Locked)
		if rep.Moved > 0 {
			fmt.Fprintf(out, "Эх WebM файлууд %s дотор (буцаах бол тэндээс хуулж, MP4-ийг устгана). Шалгасны дараа энэ хавтсыг устгаж болно.\n", rep.OriginalsDir)
		}
	} else {
		fmt.Fprintf(out, "\nНийт: %d WebM видео (%s) хөрвүүлэгдэнэ\n", rep.Videos, mb(rep.Before))
	}
	return rep, nil
}

// webmVideos — teachers/<id>/{public,private} доторх WebM видеонууд (дараагийн хэсгүүд эхнийхийнхээ дотор).
func webmVideos(root, teacher string) ([]webmVideo, error) {
	tdirs, err := os.ReadDir(filepath.Join(root, "teachers"))
	if err != nil {
		return nil, err
	}
	var vids []webmVideo
	for _, td := range tdirs {
		if !td.IsDir() || !idRe.MatchString(td.Name()) || (teacher != "" && td.Name() != teacher) {
			continue
		}
		for _, vis := range []string{Public, Private} {
			dir := filepath.Join(root, "teachers", td.Name(), vis)
			entries, err := os.ReadDir(dir)
			if errors.Is(err, fs.ErrNotExist) {
				continue
			}
			if err != nil {
				return nil, err
			}
			has := make(map[string]bool, len(entries))
			for _, e := range entries {
				has[e.Name()] = true
			}
			for _, e := range entries {
				n := e.Name()
				// хавтас, нуугдмал/түр/хөрвүүлж буй файл, WebM биш, дараагийн хэсэг — алгасна
				if !e.Type().IsRegular() || strings.HasPrefix(n, ".") || !strings.HasSuffix(n, ".webm") || !fileNameRe.MatchString(n) {
					continue
				}
				if partRe.MatchString(n) && has["."+firstPartOf(n)+".parts"] {
					continue
				}
				vids = append(vids, webmVideo{dir: dir, names: webmParts(dir, n)})
			}
		}
	}
	return vids, nil
}

// webmParts — ".<нэр>.webm.parts" жагсаалт хүчинтэй бол бүх хэсэг, үгүй бол зөвхөн тухайн файл.
func webmParts(dir, first string) []string {
	b, err := os.ReadFile(partsFile(filepath.Join(dir, first)))
	if err != nil {
		return []string{first}
	}
	var names []string
	if json.Unmarshal(b, &names) != nil || len(names) < 2 || names[0] != first {
		return []string{first}
	}
	for _, n := range names {
		if !fileNameRe.MatchString(n) || !strings.HasSuffix(n, ".webm") {
			return []string{first}
		}
		if _, err := os.Stat(filepath.Join(dir, n)); err != nil {
			return []string{first}
		}
	}
	return names
}

// convertVideo — хэсэг бүрийг түр хавтсанд MP4 болгож, бүгд амжилттай бол байранд нь тавина (эхнийхийг сүүлд).
// Буцаах утга — MP4 хэсгүүдийн нийт хэмжээ.
func convertVideo(ctx context.Context, ff string, v webmVideo) (int64, error) {
	work, err := os.MkdirTemp(v.dir, ".video-")
	if err != nil {
		return 0, err
	}
	defer os.RemoveAll(work)
	outs := make([]string, len(v.names))
	var total int64
	for i, n := range v.names {
		src := filepath.Join(v.dir, n)
		input, err := ffInputArgs(src)
		if err != nil {
			return 0, err
		}
		outs[i] = filepath.Join(work, fmt.Sprintf("p%03d.mp4", i))
		cctx, cancel := context.WithTimeout(ctx, 2*time.Hour)
		cmd := exec.CommandContext(cctx, ff, slices.Concat(
			[]string{"-hide_banner", "-nostdin", "-loglevel", "error", "-y"}, input, h264Args(),
			[]string{"-movflags", "+faststart", "-f", "mp4", outs[i]})...)
		out, err := runLimited(cmd, ffmpegMemLimit)
		cancel()
		if err != nil {
			return 0, fmt.Errorf("%s: %v: %s", n, err, strings.TrimSpace(string(out)))
		}
		fi, err := os.Stat(outs[i])
		if err != nil || fi.Size() == 0 {
			return 0, fmt.Errorf("%s: ffmpeg гаралт хоосон", n)
		}
		total += fi.Size()
	}
	mp4s := make([]string, len(v.names))
	for i, n := range v.names {
		mp4s[i] = mp4Name(n)
		// Хөрвүүлж байх хооронд багш устгасан бол MP4-ийг тавихгүй (устгасан видео «амилж» квот эзлэхгүй).
		st, err := os.Stat(filepath.Join(v.dir, n))
		if err != nil {
			return 0, fmt.Errorf("%s: хөрвүүлэх явцад устгагдсан — алгасав", n)
		}
		keepModTime(outs[i], st) // жагсаалтын дараалал хэвээр; Last-Modified өөр (хөтөч хуучин Range-тэй холихгүй)
	}
	if len(mp4s) > 1 { // жагсаалтыг эхэлж — дараагийн хэсгүүд сангийн жагсаалтад тусдаа харагдахгүй
		b, _ := json.Marshal(mp4s)
		if err := os.WriteFile(partsFile(filepath.Join(v.dir, mp4s[0])), b, 0o644); err != nil {
			return 0, err
		}
	}
	for i := len(outs) - 1; i >= 0; i-- { // эхний хэсэг хамгийн сүүлд
		if err := os.Rename(outs[i], filepath.Join(v.dir, mp4s[i])); err != nil {
			return 0, err
		}
	}
	return total, nil
}

// moveOriginal — эх файлыг dst руу (давхцвал .2, .3 …) зөөнө; нээлттэй (түгжээтэй) бол waits-ийн дагуу давтаж,
// эцэст нь ErrLocked.
func moveOriginal(ctx context.Context, src, dst string, waits []time.Duration) error {
	if err := os.MkdirAll(filepath.Dir(dst), 0o750); err != nil {
		return err
	}
	cand := dst
	for i := 2; ; i++ {
		if _, err := os.Lstat(cand); errors.Is(err, fs.ErrNotExist) {
			break
		}
		if i > 100 {
			return fmt.Errorf("%s: хэт олон хуулбар", dst)
		}
		cand = fmt.Sprintf("%s.%d", dst, i)
	}
	for i := 0; ; i++ {
		err := os.Rename(src, cand)
		if err == nil {
			return nil
		}
		if _, serr := os.Stat(src); errors.Is(serr, fs.ErrNotExist) {
			return nil // өөр процесс (багш устгасан г.м.) аль хэдийн зөөсөн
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
