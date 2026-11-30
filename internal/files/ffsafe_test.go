package files

import (
	"errors"
	"os"
	"path/filepath"
	"slices"
	"testing"
)

// `.mp4` нэртэй DASH/HLS манифест ffmpeg-ээр өөр багшийн файл, UNC зам уншуулах ёсгүй — сав танигдахгүй бол татгалзана.
func TestContainerOf(t *testing.T) {
	for _, c := range []struct {
		name string
		b    []byte
		want string
	}{
		{"mp4 ftyp", []byte("\x00\x00\x00\x20ftypisom\x00\x00\x02\x00"), "mov"},
		{"mov wide", []byte("\x00\x00\x00\x08wide\x00\x00\x00\x00mdat"), "mov"},
		{"mov moov", []byte("\x00\x00\x10\x00moov\x00\x00\x00\x6cmvhd"), "mov"},
		{"webm/mkv", []byte{0x1A, 0x45, 0xDF, 0xA3, 0x9F, 0x42, 0x86, 0x81}, "matroska"},
		{"avi", []byte("RIFF\x10\x00\x00\x00AVI LIST"), "avi"},
		{"DASH manifest", []byte(`<?xml version="1.0"?><MPD xmlns=`), ""},
		{"MPD no prolog", []byte(`<MPD><Period><BaseURL>../x`), ""},
		{"HLS", []byte("#EXTM3U\n#EXT-X-VERSION:3\n"), ""},
		{"ffconcat", []byte("ffconcat version 1.0\nfile "), ""},
		{"тэг", make([]byte, 16), ""},
		{"богино", []byte("ftyp"), ""},
		{"RIFF WAVE", []byte("RIFF\x10\x00\x00\x00WAVEfmt "), ""},
	} {
		got, err := containerOf(c.b)
		if got != c.want || (c.want == "") != errors.Is(err, errUnsafeMedia) {
			t.Errorf("%s: %q, %v (хүлээсэн %q)", c.name, got, err, c.want)
		}
	}
}

func TestFFInputArgs(t *testing.T) {
	dir := t.TempDir()
	good := filepath.Join(dir, "a.mp4")
	bad := filepath.Join(dir, "b.mp4")
	if err := os.WriteFile(good, []byte("\x00\x00\x00\x20ftypisom\x00\x00\x02\x00isomiso2"), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(bad, []byte(`<MPD><Period><AdaptationSet><Representation><BaseURL>//10.0.0.1/c$/x.mp4</BaseURL>`), 0o600); err != nil {
		t.Fatal(err)
	}
	args, err := ffInputArgs(good)
	if err != nil || !slices.Equal(args, []string{"-protocol_whitelist", "file", "-f", "mov", "-i", good}) {
		t.Fatalf("%v %v", args, err)
	}
	if _, err := ffInputArgs(bad); !errors.Is(err, errUnsafeMedia) {
		t.Fatalf("манифест татгалзах ёстой: %v", err)
	}
}
