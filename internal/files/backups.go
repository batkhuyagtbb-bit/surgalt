package files

import (
	"archive/zip"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"time"
)

// ---- Өгөгдлийн сангийн нөөц хувилбар (backup): дискэн дээрх <root>/backups/ дотор ----
// Файлууд нууц өгөгдөл агуулна (password_hash, token, утас) тул зөвхөн хянагчид татагдана (requireAdmin).
// <root>/backups/ нь нээлттэй файл үйлчилгээний замд (teachers/<id>/public) байрлахгүй тул ил гарахгүй.

// BackupInfo — дискэн дээрх нэг нөөц хувилбарын файл.
type BackupInfo struct {
	Name      string    `json:"name"`
	Kind      string    `json:"kind"` // BackupKindRegular | BackupKindPreRestore | BackupKindUpload (нэрнээс)
	Size      int64     `json:"size"`
	CreatedAt time.Time `json:"created_at"`
}

// Нөөц файлын төрөл (нэрийн угтвараар): surgalt-<kind>-YYYYMMDD-HHMMSS.zip.
const (
	BackupKindRegular    = "backup"      // гараар эсвэл хуваарьаар үүсгэсэн — эргэлтэд (PruneBackups) орно
	BackupKindPreRestore = "pre-restore" // сэргээлтийн өмнө авсан safety backup — эргэлтэд орохгүй, хянагч устгана
	BackupKindUpload     = "upload"      // хянагчийн хуулсан ZIP — эргэлтэд орохгүй, автомат сэргээлтэд сонгогдохгүй
)

// BackupKind — нэрнээс төрлийг буцаана; хүлээн зөвшөөрөгдөөгүй нэр бол "".
func BackupKind(name string) string {
	if m := backupNameRe.FindStringSubmatch(name); m != nil {
		return m[1]
	}
	return ""
}

// backupStamp — нэрэн дэх үүсгэсэн цаг ("YYYYMMDD-HHMMSS"); буруу нэр бол "".
func backupStamp(name string) string {
	if m := backupNameRe.FindStringSubmatch(name); m != nil {
		return m[2]
	}
	return ""
}

// NewBackupName — kind төрлийн, t цагаар нэрлэсэн нөөц файлын нэр.
func NewBackupName(kind string, t time.Time) string {
	return "surgalt-" + kind + "-" + t.Format("20060102-150405") + ".zip"
}

// BackupSchedule — автомат нөөшлөлтийн хуваарь (<root>/backups/schedule.json).
type BackupSchedule struct {
	IntervalHours int `json:"interval_hours"`
	Keep          int `json:"keep"`
}

// backupNameRe — нөөц файлын нэрийн хатуу хэлбэр: surgalt-{backup|pre-restore|upload}-YYYYMMDD-HHMMSS.zip.
// Path separator, "..", нуусан зам бүгд энд таслагдана (аюулгүй байдалд чухал).
var backupNameRe = regexp.MustCompile(`^surgalt-(backup|pre-restore|upload)-([0-9]{8}-[0-9]{6})\.zip$`)

// validateBackupName — нэр нь зөвхөн файлын нэр (замгүй) бөгөөд хүлээн зөвшөөрөгдсөн хэлбэртэй эсэхийг шалгана.
func validateBackupName(name string) error {
	if name != filepath.Base(name) || !backupNameRe.MatchString(name) {
		return ErrBadName
	}
	return nil
}

// BackupsDir — нөөц хувилбаруудын хавтас.
func (s *Store) BackupsDir() string { return filepath.Join(s.root, "backups") }

// ListBackups — бүх нөөц файл, шинэ нь эхэнд (CreatedAt = ModTime). Хавтас байхгүй бол хоосон.
func (s *Store) ListBackups() ([]BackupInfo, error) {
	entries, err := os.ReadDir(s.BackupsDir())
	if err != nil {
		if os.IsNotExist(err) {
			return []BackupInfo{}, nil
		}
		return nil, err
	}
	out := []BackupInfo{}
	for _, e := range entries {
		if e.IsDir() || validateBackupName(e.Name()) != nil {
			continue
		}
		fi, err := e.Info()
		if err != nil {
			continue
		}
		out = append(out, BackupInfo{Name: e.Name(), Kind: BackupKind(e.Name()), Size: fi.Size(), CreatedAt: fi.ModTime()})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].CreatedAt.After(out[j].CreatedAt) })
	return out, nil
}

// BackupPath — нэрийг шалгаж (замгүй, хүлээн зөвшөөрөгдсөн хэлбэр) бүтэн замыг буцаана.
func (s *Store) BackupPath(name string) (string, error) {
	if err := validateBackupName(name); err != nil {
		return "", err
	}
	return filepath.Join(s.BackupsDir(), name), nil
}

// CreateBackup — write(f)-ийг <name>.tmp руу дуудаж, амжилттай бол атомик байдлаар <name> болгон нэрлэнэ
// (хагас файл жагсаалтад гарахгүй). Алдаа гарвал tmp-ийг устгана.
func (s *Store) CreateBackup(name string, write func(io.Writer) error) (BackupInfo, error) {
	if err := validateBackupName(name); err != nil {
		return BackupInfo{}, err
	}
	dir := s.BackupsDir()
	if err := os.MkdirAll(dir, 0o750); err != nil {
		return BackupInfo{}, err
	}
	final := filepath.Join(dir, name)
	// Давтагдашгүй tmp нэр: нэг секундэд хоёр нөөшлөлт зэрэг ажиллавал нэг файл руу хольж бичихээс сэргийлнэ.
	f, err := os.CreateTemp(dir, name+".*.tmp")
	if err != nil {
		return BackupInfo{}, err
	}
	tmp := f.Name()
	if err := write(f); err != nil {
		f.Close()
		os.Remove(tmp)
		return BackupInfo{}, err
	}
	if err := f.Close(); err != nil {
		os.Remove(tmp)
		return BackupInfo{}, err
	}
	if err := os.Rename(tmp, final); err != nil {
		os.Remove(tmp)
		return BackupInfo{}, err
	}
	fi, err := os.Stat(final)
	if err != nil {
		return BackupInfo{}, err
	}
	return BackupInfo{Name: name, Kind: BackupKind(name), Size: fi.Size(), CreatedAt: fi.ModTime()}, nil
}

// VerifyBackup — ZIP бүрэн нээгдэж, manifest.json агуулж байгааг шалгана (тасарсан/эвдэрсэн нөөшлөлтийг илрүүлнэ).
// zip.OpenReader нь зөвхөн төв директорыг уншдаг тул том файлд ч хурдан.
func (s *Store) VerifyBackup(name string) error {
	if err := validateBackupName(name); err != nil {
		return err
	}
	zr, err := zip.OpenReader(filepath.Join(s.BackupsDir(), name))
	if err != nil {
		return err
	}
	defer zr.Close()
	for _, f := range zr.File {
		if f.Name == "manifest.json" {
			return nil
		}
	}
	return errors.New("manifest.json дутуу — нөөц хувилбар бүрэн бус")
}

// ErrNoBackup — сэргээхэд тохирох (manifest-тэй, мөртэй) нөөц хувилбар алга.
var ErrNoBackup = errors.New("сэргээх нөөц хувилбар алга")

// BackupCheck — нөөц ZIP-ийн агуулгыг шалгасан дүн (сэргээхийн өмнө).
type BackupCheck struct {
	Complete  bool   // _errors.txt алга — бүх хүснэгт алдаагүй нөөшлөгдсөн
	Tables    int    // manifest-ийн хүснэгтийн тоо
	Rows      uint64 // manifest-ийн нийт мөр
	CreatedAt string // manifest-ийн created_at
}

// CheckBackupFile — дурын замтай (нэрийн хэлбэр шалгахгүй — RESTORE_FROM-д) ZIP-ийг нээж, manifest.json-ийг
// уншиж задалж, _errors.txt байгаа эсэхийг шалгана. Зөвхөн төв директор ба manifest-ийг уншина (хурдан).
func CheckBackupFile(path string) (BackupCheck, error) {
	var chk BackupCheck
	zr, err := zip.OpenReader(path)
	if err != nil {
		return chk, err
	}
	defer zr.Close()
	var manifest *zip.File
	chk.Complete = true
	for _, f := range zr.File {
		switch f.Name {
		case "manifest.json":
			manifest = f
		case "_errors.txt":
			chk.Complete = false
		}
	}
	if manifest == nil {
		return chk, errors.New("manifest.json дутуу — нөөц хувилбар бүрэн бус")
	}
	rc, err := manifest.Open()
	if err != nil {
		return chk, err
	}
	defer rc.Close()
	var m struct {
		CreatedAt string `json:"created_at"`
		Tables    []struct {
			Name string `json:"name"`
			Rows uint64 `json:"rows"`
		} `json:"tables"`
	}
	if err := json.NewDecoder(io.LimitReader(rc, 64<<20)).Decode(&m); err != nil {
		return chk, fmt.Errorf("manifest.json уншигдсангүй: %w", err)
	}
	chk.Tables, chk.CreatedAt = len(m.Tables), m.CreatedAt
	for _, t := range m.Tables {
		chk.Rows += t.Rows
	}
	return chk, nil
}

// RestoreCandidate — хоосон санг сэргээх нөөц хувилбар: хамгийн шинэ, VerifyBackup-ийг давсан, manifest нь
// уншигддаг, нэг ч мөртэй, _errors.txt-гүй (complete=true) файл. Бүрэн нь алга бол хамгийн шинэ бүрэн бусыг
// complete=false-тай буцаана. Аль нь ч алга бол ErrNoBackup.
// «Шинэ» — файлын нэрэн дэх үүссэн цагаар (surgalt-backup-YYYYMMDD-HHMMSS): файлуудыг өөр сервер рүү хуулахад
// ModTime өөрчлөгддөг ч нэр хэвээр үлдэнэ. 0 мөртэй (хоосон сангаас авсан) backup-ийг алгасна — түүнийг
// «сэргээх» нь утгагүй бөгөөд өмнөх жинхэнэ хувилбарыг халхлах ёсгүй.
// Сэргээлтийн өмнөх safety backup (pre-restore) энэ сервер дээрх сангийн жинхэнэ агшин тул нэр дэх цагаараа
// оролцоно; хянагчийн хуулсан (upload) файл гадны, үүссэн цаг нь тодорхойгүй тул автоматаар сонгогдохгүй.
func (s *Store) RestoreCandidate() (path string, info BackupInfo, complete bool, err error) {
	all, err := s.ListBackups()
	if err != nil {
		return "", BackupInfo{}, false, err
	}
	list := all[:0]
	for _, b := range all {
		if b.Kind != BackupKindUpload {
			list = append(list, b)
		}
	}
	sort.SliceStable(list, func(i, j int) bool {
		if a, b := backupStamp(list[i].Name), backupStamp(list[j].Name); a != b {
			return a > b
		}
		return list[i].CreatedAt.After(list[j].CreatedAt)
	})
	var partial *BackupInfo
	for i := range list {
		b := list[i]
		if s.VerifyBackup(b.Name) != nil {
			continue
		}
		chk, err := CheckBackupFile(filepath.Join(s.BackupsDir(), b.Name))
		if err != nil || chk.Rows == 0 {
			continue
		}
		if chk.Complete {
			return filepath.Join(s.BackupsDir(), b.Name), b, true, nil
		}
		if partial == nil {
			partial = &b
		}
	}
	if partial != nil {
		return filepath.Join(s.BackupsDir(), partial.Name), *partial, false, nil
	}
	return "", BackupInfo{}, false, ErrNoBackup
}

// CleanTempBackups — өмнөх унасан/тасарсан нөөшлөлтөөс үлдсэн түр файлуудыг (*.tmp) устгана. Эхлэх үед дуудна.
func (s *Store) CleanTempBackups() {
	matches, _ := filepath.Glob(filepath.Join(s.BackupsDir(), "*.tmp"))
	for _, m := range matches {
		_ = os.Remove(m)
	}
}

// OpenBackup — нэрээр нь нээж, мэдээллийг нь буцаана. Дуудагч *os.File-ийг хаана.
func (s *Store) OpenBackup(name string) (*os.File, BackupInfo, error) {
	if err := validateBackupName(name); err != nil {
		return nil, BackupInfo{}, err
	}
	f, err := os.Open(filepath.Join(s.BackupsDir(), name))
	if err != nil {
		return nil, BackupInfo{}, err
	}
	fi, err := f.Stat()
	if err != nil {
		f.Close()
		return nil, BackupInfo{}, err
	}
	return f, BackupInfo{Name: name, Kind: BackupKind(name), Size: fi.Size(), CreatedAt: fi.ModTime()}, nil
}

// DeleteBackup — нэрээр нь устгана. Байхгүй бол os.ErrNotExist-ийг дамжуулна.
func (s *Store) DeleteBackup(name string) error {
	if err := validateBackupName(name); err != nil {
		return err
	}
	return os.Remove(filepath.Join(s.BackupsDir(), name))
}

// PruneBackups — энгийн (BackupKindRegular) нөөцөөс хамгийн шинэ keep-ийг үлдээж бусдыг устгана. keep<=0 бол юу ч
// хийхгүй (бүгдийг үлдээх). Сэргээлтийн өмнөх safety backup ба хуулсан файлыг эргэлтээр хэзээ ч устгахгүй — тэдгээрийг
// хянагч өөрөө устгана (safety backup дараагийн хуваарьт нөөшлөлтөөр алга болвол буцаах боломж алдагдана).
func (s *Store) PruneBackups(keep int) error {
	if keep <= 0 {
		return nil
	}
	all, err := s.ListBackups()
	if err != nil {
		return err
	}
	list := all[:0]
	for _, b := range all {
		if b.Kind == BackupKindRegular {
			list = append(list, b)
		}
	}
	var firstErr error
	for _, b := range list[min(keep, len(list)):] {
		if err := s.DeleteBackup(b.Name); err != nil && firstErr == nil {
			firstErr = err
		}
	}
	return firstErr
}

// schedulePath — хуваарийн тохиргооны файл.
func (s *Store) schedulePath() string { return filepath.Join(s.BackupsDir(), "schedule.json") }

// LoadBackupSchedule — хуваарийг уншина; файл байхгүй бол def-ийг (алдаагүй) буцаана.
func (s *Store) LoadBackupSchedule(def BackupSchedule) (BackupSchedule, error) {
	b, err := os.ReadFile(s.schedulePath())
	if err != nil {
		if os.IsNotExist(err) {
			return def, nil
		}
		return def, err
	}
	var sc BackupSchedule
	if err := json.Unmarshal(b, &sc); err != nil {
		return def, err
	}
	return sc, nil
}

// SaveBackupSchedule — хуваарийг атомик байдлаар (tmp+rename) хадгална.
func (s *Store) SaveBackupSchedule(sc BackupSchedule) error {
	dir := s.BackupsDir()
	if err := os.MkdirAll(dir, 0o750); err != nil {
		return err
	}
	b, err := json.MarshalIndent(sc, "", "  ")
	if err != nil {
		return err
	}
	tmp := s.schedulePath() + ".tmp"
	if err := os.WriteFile(tmp, b, 0o640); err != nil {
		return err
	}
	if err := os.Rename(tmp, s.schedulePath()); err != nil {
		os.Remove(tmp)
		return err
	}
	return nil
}
