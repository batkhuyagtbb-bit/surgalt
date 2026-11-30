package main

import (
	"archive/zip"
	"bytes"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// syntheticPPTX — шахаагүй (Store) том XML-тэй хамгийн энгийн OOXML баримт.
func syntheticPPTX(t *testing.T) []byte {
	t.Helper()
	var xml strings.Builder
	xml.WriteString(`<?xml version="1.0" encoding="UTF-8"?><p:presentation>`)
	for i := 0; xml.Len() < 300<<10; i++ {
		fmt.Fprintf(&xml, `<p:sldId id="%d" r:id="rId%d"/><a:t>Слайд %d</a:t>`, 256+i, i, i)
	}
	xml.WriteString(`</p:presentation>`)
	var b bytes.Buffer
	zw := zip.NewWriter(&b)
	for _, e := range []struct{ name, data string }{
		{"[Content_Types].xml", `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>`},
		{"ppt/presentation.xml", xml.String()},
	} {
		w, err := zw.CreateHeader(&zip.FileHeader{Name: e.name, Method: zip.Store})
		if err != nil {
			t.Fatal(err)
		}
		w.Write([]byte(e.data))
	}
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
	return b.Bytes()
}

func TestOptimizeFilesCLI(t *testing.T) {
	root := t.TempDir()
	dir := filepath.Join(root, "teachers", "0123456789abcdef01234567", "private")
	if err := os.MkdirAll(dir, 0o750); err != nil {
		t.Fatal(err)
	}
	doc := syntheticPPTX(t)
	p := filepath.Join(dir, "0123456789abcdef__Лекц.pptx")
	os.WriteFile(p, doc, 0o644)
	os.WriteFile(filepath.Join(dir, "0123456789abcdef__lec.mp4"), []byte("video"), 0o644)

	var out, errb bytes.Buffer
	if code := runOptimizeFiles([]string{"-dir", root}, &out, &errb); code != 0 {
		t.Fatalf("dry-run код %d: %s", code, errb.String())
	}
	s := out.String()
	for _, want := range []string{"ТУРШИЛТ", "солино", "Лекц.pptx", "Нийт: 1 файл", "солигдох 1"} {
		if !strings.Contains(s, want) {
			t.Fatalf("гаралтад %q алга:\n%s", want, s)
		}
	}
	if b, _ := os.ReadFile(p); !bytes.Equal(b, doc) {
		t.Fatal("dry-run файлд хүрэх ёсгүй")
	}

	out.Reset()
	if code := runOptimizeFiles([]string{"-apply", "-dir", root}, &out, &errb); code != 0 {
		t.Fatalf("apply код %d: %s", code, errb.String())
	}
	fi, _ := os.Stat(p)
	if fi.Size() >= int64(len(doc)) || !strings.Contains(out.String(), "солив") {
		t.Fatalf("шахагдах ёстой (%d → %d):\n%s", len(doc), fi.Size(), out.String())
	}
	ms, _ := filepath.Glob(filepath.Join(root, "_originals", "*", "teachers", "*", "private", "*Лекц.pptx"))
	if len(ms) != 1 {
		t.Fatalf("эх файл _originals-д: %v", ms)
	}

	if code := runOptimizeFiles([]string{"-dir", root, "-teacher", "bad"}, &out, &errb); code != 1 {
		t.Fatalf("буруу багш: код %d", code)
	}
	if code := runOptimizeFiles([]string{"-unknown"}, &out, &errb); code != 2 {
		t.Fatalf("буруу туг: код %d", code)
	}
}
