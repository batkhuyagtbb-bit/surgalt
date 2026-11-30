package files

import (
	"errors"
	"io"
	"os"
)

// errUnsafeMedia — файлын эхний байт нь зөвшөөрөгдсөн видео сав (MP4/MOV, Matroska/WebM, AVI) биш.
var errUnsafeMedia = errors.New("видео сав танигдсангүй — ffmpeg-ээр боловсруулахгүй")

// ffInputArgs — итгэлгүй (багшийн оруулсан) файлыг ffmpeg-д өгөх аргументууд. ffmpeg форматыг агуулгаар нь таадаг тул
// `.mp4` нэртэй DASH/HLS манифест өгвөл манифестэд заасан өөр файл (өөр багшийн хувийн видео) эсвэл UNC зам
// (\\host\share — SSRF, NTLM hash алдагдах) уншиж гаралтад бичдэг байв. Үүнээс сэргийлж: савыг эхний байтаар нь Go
// талд тодорхойлж, ffmpeg-ийг тэр демуксерээр (-f) хүчээр хязгаарлаж, зөвхөн локал файл протоколыг зөвшөөрнө.
// Танигдаагүй бол ffmpeg ажиллуулахгүй (эх файл хэвээр үлдэнэ). MOV-ийн гадаад холбоос (dref) ffmpeg-д анхдагчаар унтраалттай.
func ffInputArgs(path string) ([]string, error) {
	format, err := sniffContainer(path)
	if err != nil {
		return nil, err
	}
	return []string{"-protocol_whitelist", "file", "-f", format, "-i", path}, nil
}

// sniffContainer — файлын эхний 16 байтаар ffmpeg-ийн демуксерийн нэр: mov | matroska | avi.
func sniffContainer(path string) (string, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer f.Close()
	var b [16]byte
	n, _ := io.ReadFull(f, b[:])
	return containerOf(b[:n])
}

// containerOf — цэвэр функц (тест): ISO BMFF/QuickTime-ийн эхний box, EBML толгой, RIFF/AVI.
func containerOf(b []byte) (string, error) {
	if len(b) >= 8 {
		switch string(b[4:8]) {
		case "ftyp", "moov", "mdat", "free", "wide", "skip", "pnot":
			return "mov", nil
		}
	}
	if len(b) >= 4 && b[0] == 0x1A && b[1] == 0x45 && b[2] == 0xDF && b[3] == 0xA3 {
		return "matroska", nil
	}
	if len(b) >= 12 && string(b[0:4]) == "RIFF" && string(b[8:12]) == "AVI " {
		return "avi", nil
	}
	return "", errUnsafeMedia
}
