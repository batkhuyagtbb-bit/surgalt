package files

import (
	"archive/zip"
	"encoding/json"
	"errors"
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
	Size      int64     `json:"size"`
	CreatedAt time.Time `json:"created_at"`
}

// BackupSchedule — автомат нөөшлөлтийн хуваарь (<root>/backups/schedule.json).
type BackupSchedule struct {
	IntervalHours int `json:"interval_hours"`
	Keep          int `json:"keep"`
}

// backupNameRe — нөөц файлын нэрийн хатуу хэлбэр: surgalt-backup-YYYYMMDD-HHMMSS.zip.
// Path separator, "..", нуусан зам бүгд энд таслагдана (аюулгүй байдалд чухал).
var backupNameRe = regexp.MustCompile(`^surgalt-backup-[0-9]{8}-[0-9]{6}\.zip$`)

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
		out = append(out, BackupInfo{Name: e.Name(), Size: fi.Size(), CreatedAt: fi.ModTime()})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].CreatedAt.After(out[j].CreatedAt) })
	return out, nil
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
	return BackupInfo{Name: name, Size: fi.Size(), CreatedAt: fi.ModTime()}, nil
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
	return f, BackupInfo{Name: name, Size: fi.Size(), CreatedAt: fi.ModTime()}, nil
}

// DeleteBackup — нэрээр нь устгана. Байхгүй бол os.ErrNotExist-ийг дамжуулна.
func (s *Store) DeleteBackup(name string) error {
	if err := validateBackupName(name); err != nil {
		return err
	}
	return os.Remove(filepath.Join(s.BackupsDir(), name))
}

// PruneBackups — хамгийн шинэ keep-ийг үлдээж бусдыг устгана. keep<=0 бол юу ч хийхгүй (бүгдийг үлдээх).
func (s *Store) PruneBackups(keep int) error {
	if keep <= 0 {
		return nil
	}
	list, err := s.ListBackups()
	if err != nil {
		return err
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
