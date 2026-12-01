package files

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

// MP4 болгосон хуучин WebM видео: хичээлийн ".webm" зам MP4 руу чиглэнэ (Canonical/Open/Parts/Resolve);
// MP4 хэсгүүд жагсаалтад нуугдана, харин багшийн өөрийн "x.p02.mp4" (".parts"-гүй) файл харагдана.
func TestLegacyWebMResolvesToMP4(t *testing.T) {
	s := newStore(t)
	dir := filepath.Join(s.root, "teachers", tid, Private)
	_ = os.MkdirAll(dir, 0o755)
	old := []string{"00000000000000aa__lec.mp4", "00000000000000aa__lec.p02.mp4"}
	for i, n := range old {
		_ = os.WriteFile(filepath.Join(dir, n), make([]byte, 10*(i+1)), 0o644)
	}
	b, _ := json.Marshal(old)
	_ = os.WriteFile(filepath.Join(dir, ".00000000000000aa__lec.mp4.parts"), b, 0o644)
	_ = os.WriteFile(filepath.Join(dir, "00000000000000bb__notes.p02.mp4"), []byte("x"), 0o644)
	_ = os.WriteFile(filepath.Join(dir, "00000000000000cc__still.webm"), []byte("w"), 0o644)

	legacy := "/files/" + tid + "/private/00000000000000aa__lec.webm"
	want := "/files/" + tid + "/private/00000000000000aa__lec.mp4"
	if got := s.Canonical(legacy); got != want {
		t.Fatalf("Canonical: %s", got)
	}
	still := "/files/" + tid + "/private/00000000000000cc__still.webm"
	if got := s.Canonical(still); got != still {
		t.Fatalf("MP4 байхгүй WebM хэвээр: %s", got)
	}
	if got := s.Canonical(legacy + "?exp=1&sig=x"); got != legacy+"?exp=1&sig=x" {
		t.Fatal("гарын үсэгтэй замыг өөрчлөх ёсгүй")
	}
	if got := s.Canonical("/files/" + tid + "/private/../x.webm"); !strings.Contains(got, "..") {
		t.Fatal("хүчингүй зам хэвээр")
	}
	if ps := s.Parts(legacy); len(ps) != 2 || ps[0] != want || !strings.HasSuffix(ps[1], "__lec.p02.mp4") {
		t.Fatalf("Parts(.webm): %v", ps)
	}
	if ps := s.Parts(want + "?exp=1&sig=x"); len(ps) != 2 {
		t.Fatalf("Parts(.mp4?…): %v", ps)
	}
	f, fi, err := s.Open(tid, Private, "00000000000000aa__lec.webm")
	if err != nil {
		t.Fatal(err)
	}
	f.Close()
	if fi.Name() != "00000000000000aa__lec.mp4" {
		t.Fatalf("Open бодит нэр: %s", fi.Name())
	}
	if u := s.Resolve(legacy, time.Hour); !strings.HasPrefix(u, want+"?exp=") {
		t.Fatalf("Resolve MP4-ийг гарын үсэглэх ёстой: %s", u)
	}
	list, _ := s.List(tid)
	names := map[string]int{}
	for _, in := range list {
		names[in.Name] = in.Parts
	}
	if len(list) != 3 || names["00000000000000aa__lec.mp4"] != 2 {
		t.Fatalf("жагсаалт: %+v", names)
	}
	if _, ok := names["00000000000000bb__notes.p02.mp4"]; !ok {
		t.Fatal(".parts-гүй \"x.p02.mp4\" файл жагсаалтад харагдах ёстой")
	}

	// WebM ба MP4 хоёул байвал (эх нь түгжээтэй үлдсэн): шинэ холбоос (Canonical) MP4, харин хуучин .webm
	// тасалбараар дамжуулж буй тоглуулагч WebM-ээ үргэлжлүүлэн авна (байт холилдохгүй).
	_ = os.WriteFile(filepath.Join(dir, "00000000000000aa__lec.webm"), []byte("old"), 0o644)
	if got := s.Canonical(legacy); got != want {
		t.Fatalf("MP4-ийг илүүд үзэх ёстой: %s", got)
	}
	f2, fi2, err := s.Open(tid, Private, "00000000000000aa__lec.webm")
	if err != nil {
		t.Fatal(err)
	}
	f2.Close()
	if fi2.Name() != "00000000000000aa__lec.webm" {
		t.Fatal("байгаа WebM-ийг яг тэр нэрээр нь өгөх ёстой")
	}
	// MP4-ийг устгахад үлдсэн WebM ихэр хамт устна (хуучин холбоосоор дахин олдохгүй).
	if err := s.Delete(tid, Private, "00000000000000aa__lec.mp4"); err != nil {
		t.Fatal(err)
	}
	for _, n := range []string{"00000000000000aa__lec.mp4", "00000000000000aa__lec.p02.mp4", ".00000000000000aa__lec.mp4.parts", "00000000000000aa__lec.webm"} {
		if _, err := os.Stat(filepath.Join(dir, n)); err == nil {
			t.Fatalf("устгагдах ёстой: %s", n)
		}
	}
	if _, err := os.Stat(filepath.Join(dir, "00000000000000cc__still.webm")); err != nil {
		t.Fatal("өөр видео хөндөгдөх ёсгүй")
	}
}

func testFFmpeg(t *testing.T) string {
	t.Helper()
	if p := os.Getenv("FFMPEG_PATH"); p != "" {
		return p
	}
	for _, p := range []string{"../../tools/ffmpeg/bin/ffmpeg.exe", "../../tools/ffmpeg/bin/ffmpeg"} {
		if abs, err := filepath.Abs(p); err == nil {
			if _, err := os.Stat(abs); err == nil {
				return abs
			}
		}
	}
	if p, err := exec.LookPath("ffmpeg"); err == nil {
		return p
	}
	t.Skip("ffmpeg олдсонгүй")
	return ""
}

func mp4Codec(t *testing.T, path string) {
	t.Helper()
	var b []byte
	var err error
	for i := 0; i < 50; i++ { // шинэ файлыг вирусны хамгаалалт (Defender) хэсэг хугацаанд нээлттэй барьж болно
		if b, err = os.ReadFile(path); err == nil {
			break
		}
		time.Sleep(100 * time.Millisecond)
	}
	if err != nil {
		t.Fatal(err)
	}
	if len(b) < 12 || string(b[4:8]) != "ftyp" {
		t.Fatalf("%s: MP4 биш", filepath.Base(path))
	}
	if i, j := bytes.Index(b, []byte("moov")), bytes.Index(b, []byte("mdat")); i < 0 || j < 0 || i > j {
		t.Fatalf("%s: moov эхэнд байх ёстой (faststart): moov=%d mdat=%d", filepath.Base(path), i, j)
	}
	if !bytes.Contains(b, []byte("avc1")) {
		t.Fatalf("%s: H.264 (avc1) биш", filepath.Base(path))
	}
}

// video-mp4: dry-run файлд хүрэхгүй; -apply хэсэг бүрийг MP4 болгож, ".parts"-ийг шинэчилж, эх WebM-үүдийг
// _originals руу зөөнө; дахин ажиллуулахад хийх юм үлдэхгүй.
func TestConvertWebM(t *testing.T) {
	ff := testFFmpeg(t)
	s := newStore(t)
	dir := filepath.Join(s.root, "teachers", tid, Public)
	_ = os.MkdirAll(dir, 0o755)
	mk := func(name string, video bool) {
		t.Helper()
		args := []string{"-hide_banner", "-loglevel", "error", "-y"}
		if video {
			args = append(args, "-f", "lavfi", "-i", "testsrc2=size=161x120:rate=15", "-t", "2", "-c:v", "libvpx-vp9", "-deadline", "realtime", "-cpu-used", "8", "-an")
		} else {
			args = append(args, "-f", "lavfi", "-i", "sine=frequency=300", "-t", "1", "-c:a", "libopus")
		}
		if out, err := exec.Command(ff, append(args, filepath.Join(dir, name))...).CombinedOutput(); err != nil {
			t.Fatalf("тестийн WebM: %v %s", err, out)
		}
	}
	split := []string{"00000000000000aa__lec.webm", "00000000000000aa__lec.p02.webm"}
	mk(split[0], true)
	mk(split[1], true)
	b, _ := json.Marshal(split)
	_ = os.WriteFile(filepath.Join(dir, ".00000000000000aa__lec.webm.parts"), b, 0o644)
	mk("00000000000000bb__voice.webm", false) // микрофоны бичлэг (зөвхөн дуу)
	past := time.Date(2026, 1, 2, 3, 4, 5, 0, time.UTC)
	_ = os.Chtimes(filepath.Join(dir, split[0]), past, past)

	day := func() time.Time { return time.Date(2026, 12, 1, 9, 0, 0, 0, time.UTC) }
	var out bytes.Buffer
	rep, err := ConvertWebM(context.Background(), WebMOptions{Root: s.root, FFmpeg: ff, Out: &out, Now: day})
	if err != nil {
		t.Fatal(err)
	}
	if rep.Videos != 2 || rep.Converted != 0 {
		t.Fatalf("dry-run: %+v\n%s", rep, out.String())
	}
	if _, err := os.Stat(filepath.Join(dir, "00000000000000aa__lec.mp4")); err == nil {
		t.Fatal("dry-run MP4 үүсгэх ёсгүй")
	}

	out.Reset()
	rep, err = ConvertWebM(context.Background(), WebMOptions{Root: s.root, FFmpeg: ff, Apply: true, Out: &out, Now: day})
	if err != nil {
		t.Fatal(err)
	}
	if rep.Converted != 2 || rep.Failed != 0 || rep.Locked != 0 || rep.Moved != 4 {
		t.Fatalf("apply: %+v\n%s", rep, out.String())
	}
	for _, n := range []string{"00000000000000aa__lec.mp4", "00000000000000aa__lec.p02.mp4"} {
		mp4Codec(t, filepath.Join(dir, n))
	}
	if fi, err := os.Stat(filepath.Join(dir, "00000000000000bb__voice.mp4")); err != nil || fi.Size() == 0 {
		t.Fatal("дууны бичлэг MP4 болох ёстой")
	}
	if fi, _ := os.Stat(filepath.Join(dir, "00000000000000aa__lec.mp4")); !fi.ModTime().Equal(past.Add(time.Second)) {
		t.Fatalf("огноо эх + 1 сек байх ёстой: %v", fi.ModTime())
	}
	pb, err := os.ReadFile(filepath.Join(dir, ".00000000000000aa__lec.mp4.parts"))
	if err != nil || string(pb) != `["00000000000000aa__lec.mp4","00000000000000aa__lec.p02.mp4"]` {
		t.Fatalf("MP4 .parts: %s %v", pb, err)
	}
	left, _ := os.ReadDir(dir)
	for _, e := range left {
		if strings.HasSuffix(e.Name(), ".webm") || strings.HasSuffix(e.Name(), ".webm.parts") || strings.HasPrefix(e.Name(), ".video-") {
			t.Fatalf("эх/түр файл үлдсэн: %s", e.Name())
		}
	}
	orig := filepath.Join(s.root, "_originals", "20261201", "teachers", tid, Public)
	for _, n := range append(split, ".00000000000000aa__lec.webm.parts", "00000000000000bb__voice.webm") {
		if _, err := os.Stat(filepath.Join(orig, n)); err != nil {
			t.Fatalf("эх файл _originals-д байх ёстой: %s", n)
		}
	}
	legacy := "/files/" + tid + "/public/00000000000000aa__lec.webm"
	if ps := s.Parts(legacy); len(ps) != 2 || !strings.HasSuffix(ps[1], "__lec.p02.mp4") {
		t.Fatalf("хуучин холбоосын хэсгүүд: %v", ps)
	}
	if list, _ := s.List(tid); len(list) != 2 {
		t.Fatalf("жагсаалт: %+v", list)
	}

	rep, err = ConvertWebM(context.Background(), WebMOptions{Root: s.root, FFmpeg: ff, Apply: true, Out: io.Discard, Now: day})
	if err != nil || rep.Videos != 0 {
		t.Fatalf("дахин ажиллуулахад хийх юм үлдэх ёсгүй: %+v %v", rep, err)
	}
}

// Шинэ байршуулалт: видео → "<нэр>.mp4" (6 минутын хэсэг, H.264, faststart).
func TestTranscodeUploadToMP4(t *testing.T) {
	ff := testFFmpeg(t)
	s := newStore(t)
	t.Setenv("FFMPEG_PATH", ff)
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	s.StartTranscoder(ctx, 1, quietLog())
	src := filepath.Join(t.TempDir(), "in.webm")
	if out, err := exec.Command(ff, "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=320x240:rate=15",
		"-f", "lavfi", "-i", "sine", "-t", "2", "-c:v", "libvpx-vp9", "-deadline", "realtime", "-cpu-used", "8", "-c:a", "libopus", src).CombinedOutput(); err != nil {
		t.Fatalf("%v %s", err, out)
	}
	fh, _ := os.Open(src)
	defer fh.Close()
	info, err := s.Save(tid, Private, "Лекц 1.webm", fh, 1<<30)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasSuffix(info.Name, "__Лекц_1.mp4") || info.ContentType != "video/mp4" || info.Status != StatusProcessing {
		t.Fatalf("upload хариу: %+v", info)
	}
	dst := filepath.Join(s.root, "teachers", tid, Private, info.Name)
	deadline := time.Now().Add(2 * time.Minute)
	for {
		if _, err := os.Stat(dst); err == nil {
			break
		}
		if time.Now().After(deadline) {
			t.Fatal("хөрвүүлэлт дуусаагүй")
		}
		time.Sleep(200 * time.Millisecond)
	}
	mp4Codec(t, dst)
}
