package files

import (
	"bytes"
	"context"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
	"time"
)

const tid2 = "abcdef0123456789abcdef01"

// backfillRoot — <root>/teachers/... дотор: шахагдах pptx (өөр багшийн санд hard link-тэй), шахах шаардлагагүй docx,
// PDF (qpdf байхгүй), видео, хөрвүүлж буй нуугдмал файл.
func backfillRoot(t *testing.T) (root string, deck []byte, paths map[string]string) {
	root = t.TempDir()
	priv := filepath.Join(root, "teachers", tid, Private)
	pub := filepath.Join(root, "teachers", tid, Public)
	priv2 := filepath.Join(root, "teachers", tid2, Private)
	for _, d := range []string{priv, pub, priv2} {
		if err := os.MkdirAll(d, 0o750); err != nil {
			t.Fatal(err)
		}
	}
	deck, _ = samplePPTX(t)
	small := buildZipBest(t, []zent{{contentTypesName, []byte(ctXML), 8}, {"word/document.xml", xmlBlob(50 << 10), 8}})
	paths = map[string]string{
		"deck":  filepath.Join(priv, "aaaaaaaaaaaaaaaa__deck.pptx"),
		"link":  filepath.Join(priv2, "eeeeeeeeeeeeeeee__deck.pptx"),
		"small": filepath.Join(priv, "bbbbbbbbbbbbbbbb__small.docx"),
		"pdf":   filepath.Join(pub, "cccccccccccccccc__doc.pdf"),
		"video": filepath.Join(priv, "dddddddddddddddd__lec.mp4"),
		"proc":  filepath.Join(priv, processingPrefix+"ffffffffffffffff__x.pptx"),
	}
	write := map[string][]byte{"deck": deck, "small": small, "pdf": []byte("%PDF-1.4 test"), "video": bytes.Repeat([]byte{1}, 1000), "proc": deck}
	for k, b := range write {
		if err := os.WriteFile(paths[k], b, 0o644); err != nil {
			t.Fatal(err)
		}
	}
	old := time.Now().Add(-48 * time.Hour).Truncate(time.Second)
	os.Chtimes(paths["deck"], old, old)
	if err := os.Link(paths["deck"], paths["link"]); err != nil {
		t.Fatal(err)
	}
	return root, deck, paths
}

func fixedNow() time.Time { return time.Date(2026, 11, 30, 10, 0, 0, 0, time.Local) }

func TestBackfillDryRun(t *testing.T) {
	root, deck, paths := backfillRoot(t)
	var out bytes.Buffer
	rep, err := Backfill(context.Background(), BackfillOptions{Root: root, Out: &out, Opt: &Optimizer{}, Now: fixedNow})
	if err != nil {
		t.Fatal(err)
	}
	if rep.Files != 2 || rep.Replaced != 1 || rep.Kept != 1 || rep.Skipped != 1 || rep.Failed != 0 {
		t.Fatalf("тайлан: %+v\n%s", rep, out.String())
	}
	if rep.Before != int64(len(deck)) || rep.After <= 0 || rep.After >= rep.Before {
		t.Fatalf("хэмжээ: %+v", rep)
	}
	s := out.String()
	for _, want := range []string{"ТУРШИЛТ", "солино", "aaaaaaaaaaaaaaaa__deck.pptx", "(+1 hard link)", "хэвээр", "qpdf олдсонгүй", "Нийт: 2 файл"} {
		if !strings.Contains(s, want) {
			t.Fatalf("гаралтад %q алга:\n%s", want, s)
		}
	}
	if strings.Contains(s, "lec.mp4") || strings.Contains(s, processingPrefix) {
		t.Fatalf("видео/нуугдмал файлд хүрэх ёсгүй:\n%s", s)
	}
	if b, _ := os.ReadFile(paths["deck"]); !bytes.Equal(b, deck) {
		t.Fatal("dry-run файлд хүрэх ёсгүй")
	}
	if _, err := os.Stat(filepath.Join(root, "_originals")); err == nil {
		t.Fatal("dry-run _originals үүсгэх ёсгүй")
	}
	dirEmpty(t, filepath.Join(root, optimizeTmpDir))
}

func TestBackfillApply(t *testing.T) {
	root, deck, paths := backfillRoot(t)
	before, _ := os.Stat(paths["deck"])
	var out bytes.Buffer
	rep, err := Backfill(context.Background(), BackfillOptions{Root: root, Apply: true, Out: &out, Opt: &Optimizer{}, Now: fixedNow})
	if err != nil {
		t.Fatal(err)
	}
	if rep.Replaced != 1 || rep.Failed != 0 || rep.Locked != 0 {
		t.Fatalf("тайлан: %+v\n%s", rep, out.String())
	}
	a, _ := os.Stat(paths["deck"])
	b, _ := os.Stat(paths["link"])
	if a.Size() >= int64(len(deck)) || !os.SameFile(a, b) {
		t.Fatal("hard link-ийн хоёр зам хоёулаа нэг шинэ (шахсан) файлыг заах ёстой")
	}
	if !a.ModTime().Equal(before.ModTime().Add(time.Second)) {
		t.Fatalf("огноо эх + 1с: %v → %v", before.ModTime(), a.ModTime())
	}
	_, got := readZip(t, paths["deck"])
	if len(got) != 10 {
		t.Fatalf("оруулга %d", len(got))
	}
	day := filepath.Join(root, "_originals", "20261130")
	for _, p := range []string{paths["deck"], paths["link"]} {
		rel, _ := filepath.Rel(root, p)
		if ob, err := os.ReadFile(filepath.Join(day, rel)); err != nil || !bytes.Equal(ob, deck) {
			t.Fatalf("эх файл _originals/%s-д хадгалагдах ёстой: %v", rel, err)
		}
	}
	if vb, _ := os.ReadFile(paths["video"]); len(vb) != 1000 {
		t.Fatal("видео өөрчлөгдсөн")
	}
	if pb, _ := os.ReadFile(paths["proc"]); !bytes.Equal(pb, deck) {
		t.Fatal("хөрвүүлж буй файлд хүрэх ёсгүй")
	}
	dirEmpty(t, filepath.Join(root, optimizeTmpDir))

	// Дахин ажиллуулахад бүгд аль хэдийн шахагдсан — юу ч солихгүй.
	out.Reset()
	rep, err = Backfill(context.Background(), BackfillOptions{Root: root, Apply: true, Out: &out, Opt: &Optimizer{}, Now: fixedNow})
	if err != nil || rep.Replaced != 0 {
		t.Fatalf("давтан ажиллуулахад солих ёсгүй: %+v %v\n%s", rep, err, out.String())
	}
}

func TestBackfillTeacherFilterAndErrors(t *testing.T) {
	root, _, _ := backfillRoot(t)
	var out bytes.Buffer
	rep, err := Backfill(context.Background(), BackfillOptions{Root: root, Teacher: tid2, Out: &out, Opt: &Optimizer{}})
	if err != nil {
		t.Fatal(err)
	}
	if rep.Files != 1 || rep.Replaced != 1 || !strings.Contains(out.String(), tid2) || strings.Contains(out.String(), "small.docx") {
		t.Fatalf("зөвхөн %s: %+v\n%s", tid2, rep, out.String())
	}
	if _, err := Backfill(context.Background(), BackfillOptions{Root: root, Teacher: "../x", Opt: &Optimizer{}}); err == nil {
		t.Fatal("буруу багшийн ID")
	}
	if _, err := Backfill(context.Background(), BackfillOptions{Root: t.TempDir(), Opt: &Optimizer{}}); err == nil {
		t.Fatal("teachers хавтасгүй сан")
	}
}

// Сервер файлыг татуулж байх үед (Windows дээр нээлттэй файлыг rename-ээр дарж болохгүй) тухайн замыг алгасаж
// мэдээлнэ; эх файл, _originals хэвээр/цэвэр.
func TestBackfillLockedFile(t *testing.T) {
	if runtime.GOOS != "windows" {
		t.Skip("Unix дээр нээлттэй файлыг rename-ээр дарж болно")
	}
	root, deck, paths := backfillRoot(t)
	os.Remove(paths["link"])
	f, err := os.Open(paths["deck"])
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	var out bytes.Buffer
	rep, err := Backfill(context.Background(), BackfillOptions{Root: root, Apply: true, Out: &out, Opt: &Optimizer{},
		Now: fixedNow, LockWaits: []time.Duration{10 * time.Millisecond}})
	if err != nil {
		t.Fatal(err)
	}
	if rep.Locked != 1 || rep.Replaced != 0 || !strings.Contains(out.String(), "түгжээтэй") {
		t.Fatalf("түгжээтэй файл: %+v\n%s", rep, out.String())
	}
	if b, _ := os.ReadFile(paths["deck"]); !bytes.Equal(b, deck) {
		t.Fatal("эх файл хэвээр байх ёстой")
	}
	rel, _ := filepath.Rel(root, paths["deck"])
	if _, err := os.Stat(filepath.Join(root, "_originals", "20261130", rel)); err == nil {
		t.Fatal("солиогүй файлын хуулбар _originals-д үлдэх ёсгүй")
	}
	dirEmpty(t, filepath.Join(root, optimizeTmpDir))
}
