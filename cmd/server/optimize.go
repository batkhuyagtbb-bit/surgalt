package main

import (
	"context"
	"flag"
	"fmt"
	"io"
	"os"
	"os/signal"
	"syscall"

	"surgalt/internal/files"
)

// runOptimizeFiles — `surgalt optimize-files [-apply] [-dir STORAGE_DIR] [-teacher ID] [-no-video]`:
// өмнө нь оруулсан Office (pptx/docx/xlsx) ба PDF (qpdf байвал) файлуудыг шахна. Анхдагчаар туршилт (dry-run) —
// файл бүрийн өмнө/дараах хэмжээ, нийт хэмнэлтийг хэвлэнэ. -apply үед эх файлыг <dir>/_originals/<огноо>/ руу
// хадгалж, шахсан хувилбарыг атомаар тавина. Видео файлд хүрэхгүй. Ажиллаж буй сервертэй зэрэг аюулгүй.
func runOptimizeFiles(args []string, stdout, stderr io.Writer) int {
	fs := flag.NewFlagSet("optimize-files", flag.ContinueOnError)
	fs.SetOutput(stderr)
	apply := fs.Bool("apply", false, "бодитоор солих (анхдагч: зөвхөн тооцоолж хэвлэнэ)")
	dir := fs.String("dir", env("STORAGE_DIR", "./data"), "файлын сан (STORAGE_DIR)")
	teacher := fs.String("teacher", "", "зөвхөн энэ багшийн файлууд (24 тэмдэгт ID)")
	noVideo := fs.Bool("no-video", false, "баримт доторх видеог дахин кодлохгүй (зөвхөн зураг, XML)")
	fs.Usage = func() {
		fmt.Fprintln(stderr, "Хэрэглээ: surgalt optimize-files [-apply] [-dir STORAGE_DIR] [-teacher ID] [-no-video]")
		fs.PrintDefaults()
	}
	if err := fs.Parse(args); err != nil {
		if err == flag.ErrHelp {
			return 0
		}
		return 2
	}
	if fs.NArg() > 0 {
		fs.Usage()
		return 2
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	_, err := files.Backfill(ctx, files.BackfillOptions{Root: *dir, Apply: *apply, Teacher: *teacher, NoVideo: *noVideo, Out: stdout})
	if err != nil {
		fmt.Fprintln(stderr, "алдаа:", err)
		return 1
	}
	return 0
}
