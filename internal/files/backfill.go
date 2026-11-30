package files

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// Backfill — өмнө нь оруулсан Office/PDF файлуудыг (teachers/<id>/{public,private}/…) шахах `surgalt optimize-files`
// тушаалын цөм. Анхдагчаар туршилт (dry-run): шахаж үзээд өмнө/дараах хэмжээг хэвлэж, түр файлыг устгана.
// Apply үед эх файл бүрийг <root>/_originals/<yyyymmdd>/<ижил харьцангуй зам> руу хадгалж (гараар буцаахад),
// шахсан хувилбарыг атомаар (rename) тавина — эх файлд хэзээ ч шууд бичихгүй. Ажиллаж буй сервертэй зэрэг аюулгүй:
// түгжээтэй файлыг алгасаж мэдээлнэ, шахах явцад өөрчлөгдсөн файлд хүрэхгүй. Видео файлд (тусдаа скрипт) хүрэхгүй.

// BackfillOptions — optimize-files тушаалын тохиргоо.
type BackfillOptions struct {
	Root    string    // STORAGE_DIR
	Apply   bool      // false — зөвхөн тооцоолж хэвлэнэ
	Teacher string    // хоосон бол бүх багш
	NoVideo bool      // баримт доторх видеог дахин кодлохгүй
	Out     io.Writer // мөр бүрийн тайлан
	Opt     *Optimizer
	// LockWaits — түгжээтэй файлыг солих давталтын хүлээлт (nil — 3 удаа 1 секунд).
	LockWaits []time.Duration
	Now       func() time.Time
}

// BackfillReport — нийт дүн. Before/After нь солигдсон (dry-run: солигдох) файлуудынх.
type BackfillReport struct {
	Files, Replaced, Kept, Skipped, Locked, Failed int
	Before, After                                  int64
	OriginalsDir                                   string
}

// Backfill нь файлын санг гүйж Office/PDF файл бүрийг шахна.
func Backfill(ctx context.Context, o BackfillOptions) (*BackfillReport, error) {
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
	opt := NewOptimizer(root)
	if o.Opt != nil {
		c := *o.Opt
		opt = &c
	}
	if opt.TmpDir == "" {
		opt.TmpDir = filepath.Join(root, optimizeTmpDir)
	}
	if o.NoVideo {
		opt.FFmpeg, opt.video = "", nil
	}
	rep := &BackfillReport{OriginalsDir: filepath.Join(root, "_originals", now().Format("20060102"))}

	mode := "ТУРШИЛТ (dry-run) — файлд хүрэхгүй; бодитоор солих бол -apply"
	if o.Apply {
		mode = "СОЛИНО (-apply) — эх файлууд: " + rep.OriginalsDir
	}
	fmt.Fprintf(out, "Горим: %s\nСан: %s\n", mode, root)
	fmt.Fprintf(out, "ffmpeg (баримт доторх видео): %s\nqpdf (PDF): %s\n\n", toolState(opt.FFmpeg, "алгасна"), toolState(opt.QPDF, "PDF-ийг алгасна"))

	groups, err := backfillGroups(root, o.Teacher)
	if err != nil {
		return nil, err
	}
	pdfSkipped := 0
	for _, g := range groups {
		if ctx.Err() != nil {
			fmt.Fprintln(out, "Тасаллаа.")
			break
		}
		rel, _ := filepath.Rel(root, g[0])
		links := ""
		if len(g) > 1 {
			links = fmt.Sprintf("  (+%d hard link)", len(g)-1)
		}
		if strings.EqualFold(filepath.Ext(g[0]), ".pdf") && opt.QPDF == "" {
			pdfSkipped++
			rep.Skipped++
			continue
		}
		rep.Files++
		res, err := opt.Optimize(ctx, g[0])
		switch {
		case err != nil:
			if ctx.Err() != nil {
				continue
			}
			rep.Failed++
			fmt.Fprintf(out, "алдаа      %s%s: %v\n", rel, links, err)
			continue
		case !res.Worth():
			rep.Kept++
			fmt.Fprintf(out, "хэвээр     %s  %s%s: %s\n", rel, mb(res.Before), links, res.Skip)
			continue
		}
		detail := sizeLine(res) + links
		if !o.Apply {
			os.Remove(res.Tmp)
			rep.Replaced++
			rep.Before += res.Before
			rep.After += res.After
			fmt.Fprintf(out, "солино     %s  %s\n", rel, detail)
			continue
		}
		done, problems := applyGroup(ctx, root, rep.OriginalsDir, g, res, waits)
		if done > 0 {
			rep.Replaced++
			rep.Before += res.Before
			rep.After += res.After
			fmt.Fprintf(out, "солив      %s  %s\n", rel, detail)
		}
		for _, p := range problems {
			prel, _ := filepath.Rel(root, p.path)
			if errors.Is(p.err, ErrLocked) {
				rep.Locked++
				fmt.Fprintf(out, "түгжээтэй  %s: файл нээлттэй байна — дараа дахин ажиллуулна уу\n", prel)
			} else {
				rep.Failed++
				fmt.Fprintf(out, "алдаа      %s: %v\n", prel, p.err)
			}
		}
	}

	verb := "солигдох"
	if o.Apply {
		verb = "солигдсон"
	}
	fmt.Fprintf(out, "\nНийт: %d файл шалгав; %s %d — %s → %s, хэмнэлт %s (%.1f%%); хэвээр %d, алдаа %d, түгжээтэй %d\n",
		rep.Files, verb, rep.Replaced, mb(rep.Before), mb(rep.After), mb(rep.Before-rep.After), pct(rep.Before, rep.After),
		rep.Kept, rep.Failed, rep.Locked)
	if pdfSkipped > 0 {
		fmt.Fprintf(out, "PDF: %d файл алгассан — qpdf олдсонгүй (QPDF_PATH эсвэл <exe хавтас>\\tools\\qpdf\\bin\\qpdf.exe)\n", pdfSkipped)
	}
	if o.Apply && rep.Replaced > 0 {
		fmt.Fprintf(out, "Эх файлууд %s дотор (буцаах бол тэндээс хуулна). Диск бодитоор чөлөөлөгдөхийн тулд шалгасны дараа энэ хавтсыг устгана.\n", rep.OriginalsDir)
	}
	return rep, nil
}

// backfillGroups — шахах файлууд, hard link-ээр нэг файлыг заасан замуудыг нэг бүлэгт (нэг л удаа шахаж бүгдэд
// нь нэг шинэ файлыг холбоно — хуваалцсан зай хэвээр).
func backfillGroups(root, teacher string) ([][]string, error) {
	tdirs, err := os.ReadDir(filepath.Join(root, "teachers"))
	if err != nil {
		return nil, err
	}
	var groups [][]string
	idx := map[string]int{}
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
			for _, e := range entries {
				n := e.Name()
				ext := strings.ToLower(filepath.Ext(n))
				// хавтас, symlink, нуугдмал/түр/хөрвүүлж буй файл, Office/PDF-ээс бусад (видео г.м.) — хөндөхгүй
				if !e.Type().IsRegular() || strings.HasPrefix(n, ".") || (!isOOXMLExt(ext) && ext != ".pdf") {
					continue
				}
				p := filepath.Join(dir, n)
				key, nlink, err := fileKey(p)
				if err != nil || nlink <= 1 {
					groups = append(groups, []string{p})
					continue
				}
				if i, ok := idx[key]; ok {
					groups[i] = append(groups[i], p)
					continue
				}
				idx[key] = len(groups)
				groups = append(groups, []string{p})
			}
		}
	}
	return groups, nil
}

type pathErr struct {
	path string
	err  error
}

// applyGroup нь бүлгийн зам бүрийн эхийг _originals руу хадгалж, шахсан файлыг атомаар тавина. Эхийг хадгалж
// чадаагүй замыг хэзээ ч солихгүй. Эхийг нэг удаа ХУУЛЖ (бүлгийн бусад зам тэр хуулбарт hard link), эх файлд
// hard link хийхгүй: Windows дээр өөр процесст нээлттэй файлын холбоосыг устгах боломжгүй тул солиогүй (түгжээтэй)
// үед _originals-д илүүдэл үлдэнэ. Эх файл солигдмогц чөлөөлөгдөх тул дискний эцсийн зарцуулалт ижил.
func applyGroup(ctx context.Context, root, origDir string, g []string, res *OptimizeResult, waits []time.Duration) (int, []pathErr) {
	defer os.Remove(res.Tmp)
	keepModTime(res.Tmp, res.Orig)
	var problems []pathErr
	done := 0
	master := "" // эхний амжилттай хуулбар
	for _, p := range g {
		rel, err := filepath.Rel(root, p)
		if err != nil {
			problems = append(problems, pathErr{p, err})
			continue
		}
		bak, err := backupOriginal(p, filepath.Join(origDir, rel), master, res.Orig)
		if err != nil {
			problems = append(problems, pathErr{p, fmt.Errorf("эх файлыг хадгалж чадсангүй: %w", err)})
			continue
		}
		// Бүлгийн зам бүр нэг шинэ файлыг заана (hard link) — rename нь тухайн замыг л солино.
		lnk := filepath.Join(filepath.Dir(res.Tmp), ".optimize-link-"+randHex(8)+filepath.Ext(p))
		if err := os.Link(res.Tmp, lnk); err != nil {
			os.Remove(bak)
			problems = append(problems, pathErr{p, err})
			continue
		}
		if err := replaceOptimized(ctx, lnk, p, res.Orig, waits); err != nil {
			os.Remove(lnk)
			os.Remove(bak)
			problems = append(problems, pathErr{p, err})
			continue
		}
		if master == "" {
			master = bak
		}
		done++
	}
	return done, problems
}

// backupOriginal — эх файлыг dst-д (давхцвал .2, .3 …) хадгална: master байвал түүнд hard link (бүлгийн ижил
// агуулга), үгүй бол src-ээс хуулна. Хуулсан агуулга нь шахаж эхэлсэн эх файл (orig) мөн эсэхийг шалгана.
func backupOriginal(src, dst, master string, orig os.FileInfo) (string, error) {
	if err := os.MkdirAll(filepath.Dir(dst), 0o750); err != nil {
		return "", err
	}
	cand := dst
	for i := 2; ; i++ {
		if _, err := os.Lstat(cand); errors.Is(err, fs.ErrNotExist) {
			break
		}
		if i > 100 {
			return "", fmt.Errorf("%s: хэт олон хуулбар", dst)
		}
		cand = fmt.Sprintf("%s.%d", dst, i)
	}
	if master != "" && os.Link(master, cand) == nil {
		return cand, nil
	}
	in, err := openShared(src)
	if err != nil {
		return "", err
	}
	defer in.Close()
	if fi, err := in.Stat(); err != nil || !os.SameFile(fi, orig) || fi.Size() != orig.Size() || !fi.ModTime().Equal(orig.ModTime()) {
		return "", errChanged
	}
	out, err := os.OpenFile(cand, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o640)
	if err != nil {
		return "", err
	}
	n, err := io.Copy(out, in)
	if err == nil && n != orig.Size() {
		err = errChanged
	}
	if err == nil {
		err = out.Sync()
	}
	if cerr := out.Close(); err == nil {
		err = cerr
	}
	if err != nil {
		os.Remove(cand)
		return "", err
	}
	_ = os.Chtimes(cand, time.Now(), orig.ModTime())
	return cand, nil
}

func randHex(n int) string {
	b := make([]byte, n)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func toolState(bin, missing string) string {
	if bin == "" {
		return "олдсонгүй — " + missing
	}
	return bin
}

func sizeLine(r *OptimizeResult) string {
	s := fmt.Sprintf("%s → %s  -%.1f%%", mb(r.Before), mb(r.After), pct(r.Before, r.After))
	if r.Kind == "office" {
		s += fmt.Sprintf("  (зураг %d, видео %d)", r.Images, r.Videos)
	}
	return s
}

func mb(n int64) string {
	if n < 1<<20 && n > -(1<<20) {
		return fmt.Sprintf("%.0f KB", float64(n)/(1<<10))
	}
	return fmt.Sprintf("%.1f MB", float64(n)/(1<<20))
}

func pct(before, after int64) float64 {
	if before <= 0 {
		return 0
	}
	return 100 * float64(before-after) / float64(before)
}
