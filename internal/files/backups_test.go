package files

import (
	"archive/zip"
	"bytes"
	"errors"
	"io"
	"os"
	"path/filepath"
	"testing"
	"time"
)

// writeZip — жижиг туршилтын zip бичигч. names доторх файл бүрийг хоосон агуулгатай нэмнэ.
func writeZip(t *testing.T, w io.Writer, names ...string) {
	t.Helper()
	zw := zip.NewWriter(w)
	for _, n := range names {
		fw, err := zw.Create(n)
		if err != nil {
			t.Fatalf("zip create %s: %v", n, err)
		}
		if _, err := fw.Write([]byte("x")); err != nil {
			t.Fatalf("zip write %s: %v", n, err)
		}
	}
	if err := zw.Close(); err != nil {
		t.Fatalf("zip close: %v", err)
	}
}

// makeBackup — root/backups/<name> дээр жинхэнэ (manifest-тэй) zip файл үүсгэнэ.
func makeBackup(t *testing.T, s *Store, name string, mod time.Time) {
	t.Helper()
	if _, err := s.CreateBackup(name, func(w io.Writer) error {
		writeZip(t, w, "manifest.json", "data.sql")
		return nil
	}); err != nil {
		t.Fatalf("CreateBackup %s: %v", name, err)
	}
	if !mod.IsZero() {
		p := filepath.Join(s.BackupsDir(), name)
		if err := os.Chtimes(p, mod, mod); err != nil {
			t.Fatalf("Chtimes %s: %v", name, err)
		}
	}
}

func TestValidateBackupName(t *testing.T) {
	good := "surgalt-backup-20261130-142205.zip"
	if err := validateBackupName(good); err != nil {
		t.Fatalf("зөв нэр %q татгалзлаа: %v", good, err)
	}
	bad := []string{
		"../x",
		"a/b.zip",
		"surgalt-backup-x.zip",
		"schedule.json",
		"surgalt-backup-20261130-142205.zip.tmp",
		"",
		"surgalt-backup-20261130-142205.ZIP",
	}
	for _, n := range bad {
		if err := validateBackupName(n); !errors.Is(err, ErrBadName) {
			t.Errorf("буруу нэр %q: ErrBadName хүлээсэн, авсан %v", n, err)
		}
	}
}

func TestCreateBackupWritesFullContent(t *testing.T) {
	s := newStore(t)
	name := "surgalt-backup-20261130-142205.zip"
	payload := []byte("hello backup payload")
	info, err := s.CreateBackup(name, func(w io.Writer) error {
		_, err := w.Write(payload)
		return err
	})
	if err != nil {
		t.Fatalf("CreateBackup: %v", err)
	}
	if info.Name != name {
		t.Errorf("info.Name = %q, хүсэн %q", info.Name, name)
	}
	if info.Size != int64(len(payload)) {
		t.Errorf("info.Size = %d, хүсэн %d", info.Size, len(payload))
	}
	got, err := os.ReadFile(filepath.Join(s.BackupsDir(), name))
	if err != nil {
		t.Fatalf("дискнээс унших: %v", err)
	}
	if !bytes.Equal(got, payload) {
		t.Errorf("агуулга зөрүүтэй: %q != %q", got, payload)
	}
}

func TestCreateBackupBadName(t *testing.T) {
	s := newStore(t)
	_, err := s.CreateBackup("../evil.zip", func(w io.Writer) error { return nil })
	if !errors.Is(err, ErrBadName) {
		t.Fatalf("буруу нэр: ErrBadName хүсэн, авсан %v", err)
	}
}

func TestCreateBackupWriteErrorLeavesNoFile(t *testing.T) {
	s := newStore(t)
	name := "surgalt-backup-20261130-142205.zip"
	wantErr := errors.New("бичих явцад таслав")
	_, err := s.CreateBackup(name, func(w io.Writer) error {
		w.Write([]byte("хагас"))
		return wantErr
	})
	if !errors.Is(err, wantErr) {
		t.Fatalf("CreateBackup алдаа = %v, хүсэн %v", err, wantErr)
	}
	// Эцсийн файл үүсээгүй байх ёстой.
	if _, err := os.Stat(filepath.Join(s.BackupsDir(), name)); !os.IsNotExist(err) {
		t.Errorf("хагас нөөц файл үлдсэн: %v", err)
	}
	// .tmp файл ч backups dir-д үлдэхгүй.
	matches, _ := filepath.Glob(filepath.Join(s.BackupsDir(), "*.tmp"))
	if len(matches) != 0 {
		t.Errorf(".tmp файл цэвэрлэгдээгүй: %v", matches)
	}
}

func TestListBackupsNoDir(t *testing.T) {
	s := newStore(t)
	list, err := s.ListBackups()
	if err != nil {
		t.Fatalf("ListBackups: %v", err)
	}
	if len(list) != 0 {
		t.Errorf("хавтас байхгүй үед хоосон хүсэн, авсан %d", len(list))
	}
}

func TestListBackupsSortedNewestFirst(t *testing.T) {
	s := newStore(t)
	base := time.Date(2026, 11, 1, 10, 0, 0, 0, time.UTC)
	// Нэр бүрт өөр ModTime тавина (нэрийн эрэмбэ биш, ModTime-оор эрэмбэлэхийг батлах).
	names := []string{
		"surgalt-backup-20261101-100000.zip",
		"surgalt-backup-20261102-100000.zip",
		"surgalt-backup-20261103-100000.zip",
	}
	// Хамгийн шинэ ModTime-ийг дундын нэрэнд өгнө.
	makeBackup(t, s, names[0], base)                   // хуучин
	makeBackup(t, s, names[1], base.Add(72*time.Hour)) // хамгийн шинэ
	makeBackup(t, s, names[2], base.Add(24*time.Hour)) // дунд
	// Зөв бус нэртэй болон .tmp файлуудыг гараар нэмж, алгасагдахыг шалгана.
	os.WriteFile(filepath.Join(s.BackupsDir(), "schedule.json"), []byte("{}"), 0o640)
	os.WriteFile(filepath.Join(s.BackupsDir(), "random.zip"), []byte("x"), 0o640)
	os.WriteFile(filepath.Join(s.BackupsDir(), "surgalt-backup-20261104-100000.zip.tmp"), []byte("x"), 0o640)

	list, err := s.ListBackups()
	if err != nil {
		t.Fatalf("ListBackups: %v", err)
	}
	if len(list) != 3 {
		t.Fatalf("зөвхөн зөв нэртэй 3 файл хүсэн, авсан %d: %+v", len(list), list)
	}
	want := []string{names[1], names[2], names[0]} // шинэ → хуучин
	for i, w := range want {
		if list[i].Name != w {
			t.Errorf("эрэмбэ[%d] = %q, хүсэн %q", i, list[i].Name, w)
		}
	}
}

func TestOpenBackup(t *testing.T) {
	s := newStore(t)
	name := "surgalt-backup-20261130-142205.zip"
	makeBackup(t, s, name, time.Time{})

	f, info, err := s.OpenBackup(name)
	if err != nil {
		t.Fatalf("OpenBackup: %v", err)
	}
	defer f.Close()
	if info.Name != name {
		t.Errorf("info.Name = %q, хүсэн %q", info.Name, name)
	}
	if info.Size <= 0 {
		t.Errorf("info.Size = %d, 0-с их байх ёстой", info.Size)
	}

	if _, _, err := s.OpenBackup("../x"); !errors.Is(err, ErrBadName) {
		t.Errorf("буруу нэр: ErrBadName хүсэн, авсан %v", err)
	}
	_, _, err = s.OpenBackup("surgalt-backup-20001231-000000.zip")
	if !errors.Is(err, os.ErrNotExist) {
		t.Errorf("байхгүй файл: os.ErrNotExist хүсэн, авсан %v", err)
	}
}

func TestDeleteBackup(t *testing.T) {
	s := newStore(t)
	name := "surgalt-backup-20261130-142205.zip"
	makeBackup(t, s, name, time.Time{})

	if err := s.DeleteBackup("../x"); !errors.Is(err, ErrBadName) {
		t.Errorf("буруу нэр: ErrBadName хүсэн, авсан %v", err)
	}
	if err := s.DeleteBackup(name); err != nil {
		t.Fatalf("DeleteBackup: %v", err)
	}
	if _, err := os.Stat(filepath.Join(s.BackupsDir(), name)); !os.IsNotExist(err) {
		t.Errorf("устгасны дараа файл үлдсэн: %v", err)
	}
	// Дахин устгахад os.IsNotExist.
	if err := s.DeleteBackup(name); !os.IsNotExist(err) {
		t.Errorf("байхгүй файл устгах: os.IsNotExist хүсэн, авсан %v", err)
	}
}

func TestPruneBackups(t *testing.T) {
	s := newStore(t)
	base := time.Date(2026, 11, 1, 10, 0, 0, 0, time.UTC)
	names := []string{
		"surgalt-backup-20261101-100000.zip",
		"surgalt-backup-20261102-100000.zip",
		"surgalt-backup-20261103-100000.zip",
		"surgalt-backup-20261104-100000.zip",
	}
	for i, n := range names {
		makeBackup(t, s, n, base.Add(time.Duration(i)*24*time.Hour))
	}

	// keep<=0 — юу ч устгахгүй.
	if err := s.PruneBackups(0); err != nil {
		t.Fatalf("PruneBackups(0): %v", err)
	}
	if list, _ := s.ListBackups(); len(list) != 4 {
		t.Fatalf("keep=0 дараа 4 хүсэн, авсан %d", len(list))
	}

	// keep=2 — хамгийн шинэ 2-ыг үлдээнэ.
	if err := s.PruneBackups(2); err != nil {
		t.Fatalf("PruneBackups(2): %v", err)
	}
	list, _ := s.ListBackups()
	if len(list) != 2 {
		t.Fatalf("keep=2 дараа 2 хүсэн, авсан %d: %+v", len(list), list)
	}
	// Үлдсэн нь хамгийн шинэ 2 (103, 104) байх ёстой.
	keepNames := map[string]bool{names[3]: true, names[2]: true}
	for _, b := range list {
		if !keepNames[b.Name] {
			t.Errorf("буруу файл үлдсэн: %q", b.Name)
		}
	}
}

func TestVerifyBackup(t *testing.T) {
	s := newStore(t)
	// manifest-тэй жинхэнэ zip — nil.
	good := "surgalt-backup-20261130-142205.zip"
	makeBackup(t, s, good, time.Time{})
	if err := s.VerifyBackup(good); err != nil {
		t.Errorf("зөв zip: nil хүсэн, авсан %v", err)
	}

	// manifest.json-гүй zip — алдаа.
	nomanifest := "surgalt-backup-20261130-142206.zip"
	if _, err := s.CreateBackup(nomanifest, func(w io.Writer) error {
		writeZip(t, w, "data.sql")
		return nil
	}); err != nil {
		t.Fatalf("CreateBackup: %v", err)
	}
	if err := s.VerifyBackup(nomanifest); err == nil {
		t.Errorf("manifest-гүй zip: алдаа хүсэн, авсан nil")
	}

	// буруу нэр — ErrBadName.
	if err := s.VerifyBackup("../x"); !errors.Is(err, ErrBadName) {
		t.Errorf("буруу нэр: ErrBadName хүсэн, авсан %v", err)
	}
}

func TestCleanTempBackups(t *testing.T) {
	s := newStore(t)
	zipName := "surgalt-backup-20261130-142205.zip"
	makeBackup(t, s, zipName, time.Time{})
	// Гараар .tmp файлууд нэмнэ.
	tmp1 := filepath.Join(s.BackupsDir(), "surgalt-backup-20261130-142205.zip.abc.tmp")
	tmp2 := filepath.Join(s.BackupsDir(), "leftover.tmp")
	os.WriteFile(tmp1, []byte("x"), 0o640)
	os.WriteFile(tmp2, []byte("x"), 0o640)

	s.CleanTempBackups()

	if matches, _ := filepath.Glob(filepath.Join(s.BackupsDir(), "*.tmp")); len(matches) != 0 {
		t.Errorf(".tmp файлууд үлдсэн: %v", matches)
	}
	// Зөв zip хэвээр.
	if _, err := os.Stat(filepath.Join(s.BackupsDir(), zipName)); err != nil {
		t.Errorf("зөв zip устсан: %v", err)
	}
}

func TestBackupSchedule(t *testing.T) {
	s := newStore(t)
	def := BackupSchedule{IntervalHours: 24, Keep: 7}

	// Файл байхгүй — def.
	got, err := s.LoadBackupSchedule(def)
	if err != nil {
		t.Fatalf("LoadBackupSchedule (байхгүй): %v", err)
	}
	if got != def {
		t.Errorf("байхгүй үед %+v хүсэн, авсан %+v", def, got)
	}

	// Save → Load ижил утга.
	want := BackupSchedule{IntervalHours: 6, Keep: 3}
	if err := s.SaveBackupSchedule(want); err != nil {
		t.Fatalf("SaveBackupSchedule: %v", err)
	}
	got, err = s.LoadBackupSchedule(def)
	if err != nil {
		t.Fatalf("LoadBackupSchedule: %v", err)
	}
	if got != want {
		t.Errorf("Load дараа %+v хүсэн, авсан %+v", want, got)
	}

	// Эвдэрсэн JSON — def руу унах (алдаатай).
	if err := os.WriteFile(s.schedulePath(), []byte("{ эвдэрсэн"), 0o640); err != nil {
		t.Fatalf("бичих: %v", err)
	}
	got, err = s.LoadBackupSchedule(def)
	if err == nil {
		t.Errorf("эвдэрсэн JSON: алдаа хүсэн, авсан nil")
	}
	if got != def {
		t.Errorf("эвдэрсэн JSON: def %+v руу унах ёстой, авсан %+v", def, got)
	}
}
