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

// runVideoMP4 — `surgalt video-mp4 [-apply] [-dir STORAGE_DIR] [-teacher ID]`: өмнө нь WebM (VP9) болгосон
// видеог iPhone тоглуулдаг MP4 (H.264 + AAC) болгоно. Анхдагчаар туршилт (dry-run) — хөрвүүлэх видеонуудыг
// жагсаана. -apply үед эх WebM-ийг <dir>/_originals/<огноо>/ руу зөөнө. Хичээлийн хуучин .webm холбоос хэвээр
// ажиллана (MP4 руу автоматаар чиглэнэ). Ажиллаж буй сервертэй зэрэг аюулгүй.
func runVideoMP4(args []string, stdout, stderr io.Writer) int {
	fs := flag.NewFlagSet("video-mp4", flag.ContinueOnError)
	fs.SetOutput(stderr)
	apply := fs.Bool("apply", false, "бодитоор хөрвүүлэх (анхдагч: зөвхөн жагсаана)")
	dir := fs.String("dir", env("STORAGE_DIR", "./data"), "файлын сан (STORAGE_DIR)")
	teacher := fs.String("teacher", "", "зөвхөн энэ багшийн видео (24 тэмдэгт ID)")
	fs.Usage = func() {
		fmt.Fprintln(stderr, "Хэрэглээ: surgalt video-mp4 [-apply] [-dir STORAGE_DIR] [-teacher ID]")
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
	rep, err := files.ConvertWebM(ctx, files.WebMOptions{Root: *dir, Apply: *apply, Teacher: *teacher, Out: stdout})
	if err != nil {
		fmt.Fprintln(stderr, "алдаа:", err)
		return 1
	}
	if rep.Failed > 0 {
		return 1
	}
	return 0
}
