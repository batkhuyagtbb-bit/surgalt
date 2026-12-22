package httpapi

import (
	"bytes"
	"image/png"
	"os"
	"path/filepath"
	"testing"
)

func TestPrettyQR(t *testing.T) {
	for _, size := range []int{256, 512, 1024} {
		b, err := prettyQR("https://surgalt.mn/c/6af1271c54c2b10cbcbd3384#join", size)
		if err != nil {
			t.Fatal(err)
		}
		img, err := png.Decode(bytes.NewReader(b))
		if err != nil || img.Bounds().Dx() != size || img.Bounds().Dy() != size {
			t.Fatalf("%d: %v %v", size, err, img.Bounds())
		}
		if r, _, _, _ := img.At(2, 2).RGBA(); r>>8 != 255 { // чөлөөт хүрээ цагаан
			t.Fatalf("%d: булан цагаан биш", size)
		}
		if dir := os.Getenv("QR_OUT"); dir != "" {
			_ = os.WriteFile(filepath.Join(dir, "qr"+string(rune('0'+size/256))+".png"), b, 0o644)
		}
	}
}
