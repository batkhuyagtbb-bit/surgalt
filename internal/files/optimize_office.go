package files

import (
	"archive/zip"
	"bytes"
	"compress/flate"
	"context"
	"errors"
	"fmt"
	"hash/crc32"
	"image"
	"io"
	"math"
	"os"
	"path"
	"path/filepath"
	"strings"
)

// Office (OOXML: .pptx .docx .xlsx …) баримт бол zip. Хэмжээний 96% нь */media/ доторх зураг, видео тул тэдгээрийг
// шахаж, бусад бүх оруулгыг АГУУЛГААР НЬ өөрчлөлгүй дахин бичнэ: XML/текстийг Deflate (хамгийн сайн)-аар, аль хэдийн
// шахагдсан форматыг (зураг, видео, zip) Store-оор (эх Deflate нь жинхэнэ хэмнэлттэй байсан бол эхээр нь) хуулна.
// [Content_Types].xml эхэнд, бусад нь эх дарааллаараа. Гаралтыг бүрэн шалгасны (validateOOXML) дараа л хэрэглэнэ.

const contentTypesName = "[Content_Types].xml"

var errNotOOXML = errors.New("OOXML баримт биш (zip биш эсвэл [Content_Types].xml алга — нууц үгтэй баримт байж болно)")

func isOOXMLExt(ext string) bool {
	switch strings.ToLower(ext) {
	case ".pptx", ".pptm", ".ppsx", ".ppsm", ".potx", ".potm",
		".docx", ".docm", ".dotx", ".dotm",
		".xlsx", ".xlsm", ".xltx", ".xltm":
		return true
	}
	return false
}

// isMediaEntry — zip доторх "*/media/*" оруулга (ppt/media/image1.png, word/media/…, xl/media/…).
func isMediaEntry(name string) bool {
	dir := path.Dir(name)
	for dir != "." && dir != "/" && dir != "" {
		if strings.EqualFold(path.Base(dir), "media") {
			return true
		}
		dir = path.Dir(dir)
	}
	return false
}

func isEmbeddedVideoExt(ext string) bool {
	switch strings.ToLower(ext) {
	case ".mp4", ".mov", ".m4v":
		return true
	}
	return false
}

// isCompressedExt — аль хэдийн шахагдсан формат: дахин Deflate хийхэд хэмнэлт бараг гарахгүй.
func isCompressedExt(ext string) bool {
	switch strings.ToLower(ext) {
	case ".png", ".jpg", ".jpeg", ".jpe", ".jfif", ".gif", ".webp", ".avif", ".heic",
		".mp4", ".m4v", ".mov", ".webm", ".mkv", ".avi", ".wmv", ".asf", ".mpg", ".mpeg",
		".mp3", ".m4a", ".aac", ".wma", ".ogg", ".opus", ".flac",
		".zip", ".gz", ".7z", ".rar",
		".pptx", ".pptm", ".ppsx", ".docx", ".docm", ".xlsx", ".xlsm", ".odt", ".odp", ".ods":
		return true
	}
	return false
}

// videoFunc — баримт доторх видеог in-ээс out руу дахин кодлох (ffmpeg); тестэд хуурамчаар солигдоно.
type videoFunc func(ctx context.Context, in, out string) error

type officeStats struct {
	Images, Videos int
	Notes          []string        // хөндөөгүй шалтгаан (видео кодлох алдаа г.м.) — логт
	changed        map[string]bool // агуулга нь солигдсон оруулгууд
}

// ooxmlOrder нь оруулгуудыг шалгаж бичих дарааллыг өгнө ([Content_Types].xml эхэнд). Давхардсан нэр, шифрлэсэн
// эсвэл Store/Deflate-ээс өөр шахалттай, 4GB-аас том оруулга, задарсан нийт хэмжээ хэт их (zip bomb) бол алдаа —
// ийм баримтыг хөндөхгүй.
func ooxmlOrder(zr *zip.Reader) ([]*zip.File, error) {
	seen := make(map[string]bool, len(zr.File))
	var ct *zip.File
	out := make([]*zip.File, 0, len(zr.File))
	var total uint64
	for _, f := range zr.File {
		k := strings.ToLower(f.Name)
		if seen[k] {
			return nil, fmt.Errorf("давхардсан оруулга %q", f.Name)
		}
		seen[k] = true
		if f.Flags&0x1 != 0 {
			return nil, fmt.Errorf("%q: шифрлэсэн оруулга", f.Name)
		}
		if f.Method != zip.Store && f.Method != zip.Deflate {
			return nil, fmt.Errorf("%q: дэмжигдэхгүй шахалт (%d)", f.Name, f.Method)
		}
		if f.UncompressedSize64 >= math.MaxUint32 || f.CompressedSize64 >= math.MaxUint32 {
			return nil, fmt.Errorf("%q: 4GB-аас том оруулга", f.Name)
		}
		total += f.UncompressedSize64
		if strings.EqualFold(f.Name, contentTypesName) {
			ct = f
			continue
		}
		out = append(out, f)
	}
	if ct == nil {
		return nil, errNotOOXML
	}
	if total > officeMaxUnpacked {
		return nil, fmt.Errorf("задарсан нийт хэмжээ %d байт — хэт их", total)
	}
	return append([]*zip.File{ct}, out...), nil
}

// rewriteOOXML нь order дахь оруулгуудыг w руу шинэ zip болгон бичнэ. video == nil бол видеог хөндөхгүй;
// workDir — видео задлах түр хавтас.
func rewriteOOXML(ctx context.Context, order []*zip.File, comment string, w io.Writer, video videoFunc, workDir string) (*officeStats, error) {
	zw := zip.NewWriter(w)
	if comment != "" {
		_ = zw.SetComment(comment)
	}
	st := &officeStats{changed: map[string]bool{}}
	for _, f := range order {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		ext := strings.ToLower(path.Ext(f.Name))
		if isMediaEntry(f.Name) && !strings.HasSuffix(f.Name, "/") {
			if rasterFormat(ext) != "" && f.UncompressedSize64 >= officeMinImageBytes && f.UncompressedSize64 <= officeMaxImageBytes {
				data, err := readEntry(f)
				if err != nil {
					return nil, err
				}
				if out, ok := optimizeRaster(data, ext); ok {
					if err := writeEntry(zw, f, zip.Store, out, crc32.ChecksumIEEE(out), uint64(len(out))); err != nil {
						return nil, err
					}
					st.Images++
					st.changed[f.Name] = true
					continue
				}
			}
			if video != nil && isEmbeddedVideoExt(ext) && f.UncompressedSize64 > 0 {
				ok, err := replaceVideoEntry(ctx, zw, f, video, workDir)
				if err != nil {
					if ctx.Err() != nil {
						return nil, ctx.Err()
					}
					if errors.Is(err, errAbortDoc) {
						return nil, err
					}
					st.Notes = append(st.Notes, f.Name+": "+err.Error())
				} else if ok {
					st.Videos++
					st.changed[f.Name] = true
					continue
				}
			}
		}
		if err := copyEntry(zw, f); err != nil {
			return nil, err
		}
	}
	return st, zw.Close()
}

// entryHeader — эх оруулгын нэр, огноо, UTF-8 тэмдэгтэй шинэ толгой. Эх толгойн extra талбар (хуучин zip64,
// цагийн тэмдэг), data descriptor тэмдгийг дамжуулахгүй — CreateRaw хэмжээг local header-т шууд бичнэ.
func entryHeader(f *zip.File, method uint16, crc uint32, comp, size uint64) *zip.FileHeader {
	return &zip.FileHeader{
		Name:               f.Name,
		Method:             method,
		CreatorVersion:     20,
		ReaderVersion:      20,
		Flags:              f.Flags & 0x800, // нэр UTF-8
		ModifiedTime:       f.ModifiedTime,  // эх MS-DOS огноо яг хэвээр (Modified-ийг бөглөвөл extra талбар нэмэгдэнэ)
		ModifiedDate:       f.ModifiedDate,
		CRC32:              crc,
		CompressedSize64:   comp,
		UncompressedSize64: size,
	}
}

// writeEntry — бэлэн (method-оор шахсан) өгөгдлийг бичнэ.
func writeEntry(zw *zip.Writer, f *zip.File, method uint16, data []byte, crc uint32, size uint64) error {
	w, err := zw.CreateRaw(entryHeader(f, method, crc, uint64(len(data)), size))
	if err != nil {
		return err
	}
	_, err = w.Write(data)
	return err
}

// readEntry — оруулгыг бүтнээр уншина (EOF дээр zip CRC-г шалгана).
func readEntry(f *zip.File) ([]byte, error) {
	rc, err := f.Open()
	if err != nil {
		return nil, err
	}
	defer rc.Close()
	b, err := io.ReadAll(rc)
	if err != nil {
		return nil, fmt.Errorf("%s: %w", f.Name, err)
	}
	return b, nil
}

// copyEntry нь оруулгын агуулгыг өөрчлөлгүй хамгийн бага хэмжээгээр хуулна: эх шахсан байдлаар (raw), Deflate
// (хамгийн сайн)-аар дахин шахаж, эсвэл Store — аль нь бага вэ.
func copyEntry(zw *zip.Writer, f *zip.File) error {
	if strings.HasSuffix(f.Name, "/") { // хавтас
		return rawCopy(zw, f)
	}
	stored := f.Method == zip.Store
	if isCompressedExt(path.Ext(f.Name)) || f.UncompressedSize64 > officeRecompressMax {
		if stored || f.CompressedSize64 < f.UncompressedSize64 {
			return rawCopy(zw, f)
		}
		return storeCopy(zw, f) // Deflate хэмнэлтгүй байсан — Store
	}
	rc, err := f.Open()
	if err != nil {
		return err
	}
	var buf bytes.Buffer
	fw, _ := flate.NewWriter(&buf, flate.BestCompression)
	crc := crc32.NewIEEE()
	n, err := io.Copy(io.MultiWriter(fw, crc), rc)
	rc.Close()
	if err != nil {
		return fmt.Errorf("%s: %w", f.Name, err) // CRC зөрсөн г.м. — баримтыг хөндөхгүй
	}
	if err := fw.Close(); err != nil {
		return err
	}
	d, orig := uint64(buf.Len()), f.CompressedSize64
	switch {
	case d < orig && d < uint64(n):
		return writeEntry(zw, f, zip.Deflate, buf.Bytes(), crc.Sum32(), uint64(n))
	case uint64(n) < orig:
		return storeCopy(zw, f)
	}
	return rawCopy(zw, f)
}

// rawCopy — эх шахсан байтыг задлахгүй хуулна (агуулга яг ижил).
func rawCopy(zw *zip.Writer, f *zip.File) error {
	r, err := f.OpenRaw()
	if err != nil {
		return err
	}
	w, err := zw.CreateRaw(entryHeader(f, f.Method, f.CRC32, f.CompressedSize64, f.UncompressedSize64))
	if err != nil {
		return err
	}
	n, err := io.Copy(w, r)
	if err == nil && uint64(n) != f.CompressedSize64 {
		err = fmt.Errorf("%s: дутуу хуулагдлаа", f.Name)
	}
	return err
}

// storeCopy — задалж, шахалтгүй (Store) хуулна.
func storeCopy(zw *zip.Writer, f *zip.File) error {
	rc, err := f.Open()
	if err != nil {
		return err
	}
	defer rc.Close()
	w, err := zw.CreateRaw(entryHeader(f, zip.Store, f.CRC32, f.UncompressedSize64, f.UncompressedSize64))
	if err != nil {
		return err
	}
	n, err := io.Copy(w, rc)
	if err == nil && uint64(n) != f.UncompressedSize64 {
		err = fmt.Errorf("%s: дутуу хуулагдлаа", f.Name)
	}
	return err
}

// replaceVideoEntry нь видеог задалж дахин кодлоод officeVideoMinGain-аас их хэмнэсэн бол Store-оор бичнэ.
// ok=false, err=nil — хангалттай багасаагүй (эх оруулгыг дуудагч хуулна).
func replaceVideoEntry(ctx context.Context, zw *zip.Writer, f *zip.File, video videoFunc, workDir string) (bool, error) {
	ext := strings.ToLower(path.Ext(f.Name))
	in, out := filepath.Join(workDir, "in"+ext), filepath.Join(workDir, "out"+ext)
	defer os.Remove(in)
	defer os.Remove(out)
	if err := extractEntry(f, in); err != nil {
		return false, err
	}
	if err := video(ctx, in, out); err != nil {
		return false, err
	}
	fi, err := os.Stat(out)
	if err != nil {
		return false, err
	}
	if fi.Size() == 0 || float64(fi.Size()) > float64(f.UncompressedSize64)*(1-officeVideoMinGain) {
		return false, nil
	}
	src, err := os.Open(out)
	if err != nil {
		return false, err
	}
	defer src.Close()
	crc := crc32.NewIEEE()
	if _, err := io.Copy(crc, src); err != nil {
		return false, err
	}
	if _, err := src.Seek(0, io.SeekStart); err != nil {
		return false, err
	}
	size := uint64(fi.Size())
	w, err := zw.CreateRaw(entryHeader(f, zip.Store, crc.Sum32(), size, size))
	if err != nil {
		return false, fmt.Errorf("%w: %v", errAbortDoc, err)
	}
	if n, err := io.Copy(w, src); err != nil || uint64(n) != size {
		// zip-д хагас бичигдсэн тул энэ баримтыг бүхэлд нь орхино
		return false, fmt.Errorf("%w: видео бичихэд алдаа: %v", errAbortDoc, err)
	}
	return true, nil
}

// errAbortDoc — zip бичих явц эвдэрсэн: баримтыг бүхэлд нь хөндөхгүй.
var errAbortDoc = errors.New("баримтыг дахин бичих боломжгүй")

func extractEntry(f *zip.File, dst string) error {
	rc, err := f.Open()
	if err != nil {
		return err
	}
	defer rc.Close()
	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	_, err = io.Copy(out, rc)
	if cerr := out.Close(); err == nil {
		err = cerr
	}
	return err
}

// validateOOXML нь шинэ zip-ийг эх баримттай тулгана: zip болж нээгдэх, [Content_Types].xml эхэнд, оруулгын нэрс
// яг ижил, оруулга бүр задарч CRC таарах, солиогүй оруулгын CRC ба хэмжээ эхнийхтэй ижил (агуулга өөрчлөгдөөгүй),
// солисон зураг уншигдах.
func validateOOXML(order []*zip.File, outPath string, changed map[string]bool) error {
	f, err := os.Open(outPath)
	if err != nil {
		return err
	}
	defer f.Close()
	fi, err := f.Stat()
	if err != nil {
		return err
	}
	zr, err := zip.NewReader(f, fi.Size())
	if err != nil {
		return fmt.Errorf("шинэ zip нээгдсэнгүй: %w", err)
	}
	if len(zr.File) != len(order) {
		return fmt.Errorf("оруулгын тоо зөрлөө: %d → %d", len(order), len(zr.File))
	}
	if zr.File[0].Name != contentTypesName && !strings.EqualFold(zr.File[0].Name, contentTypesName) {
		return errors.New("[Content_Types].xml эхэнд алга")
	}
	byName := make(map[string]*zip.File, len(order))
	for _, of := range order {
		byName[of.Name] = of
	}
	for _, nf := range zr.File {
		of := byName[nf.Name]
		if of == nil {
			return fmt.Errorf("оруулгын нэр зөрлөө: %q", nf.Name)
		}
		delete(byName, nf.Name)
		if !changed[nf.Name] && (nf.CRC32 != of.CRC32 || nf.UncompressedSize64 != of.UncompressedSize64) {
			return fmt.Errorf("%q: агуулга өөрчлөгдсөн", nf.Name)
		}
		rc, err := nf.Open()
		if err != nil {
			return fmt.Errorf("%q: %w", nf.Name, err)
		}
		var r io.Reader = rc
		var head bytes.Buffer
		img := changed[nf.Name] && rasterFormat(path.Ext(nf.Name)) != ""
		if img {
			r = io.TeeReader(rc, &head)
		}
		_, err = io.Copy(io.Discard, r)
		rc.Close()
		if err != nil {
			return fmt.Errorf("%q: %w", nf.Name, err)
		}
		if img {
			if _, format, err := image.DecodeConfig(&head); err != nil || format != rasterFormat(path.Ext(nf.Name)) {
				return fmt.Errorf("%q: шинэ зураг уншигдсангүй", nf.Name)
			}
		}
	}
	if len(byName) != 0 {
		return errors.New("зарим оруулга алга болсон")
	}
	return nil
}
