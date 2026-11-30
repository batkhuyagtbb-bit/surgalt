package files

import (
	"archive/zip"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"testing"
	"time"
)

// writeRestoreZip — Backup-ийн хэлбэртэй zip: <table>.jsonl, manifest.json (rows мөртэй нэг хүснэгт),
// withErrors бол _errors.txt. manifest == "" бол manifest-ийн агуулгыг rows-оос үүсгэнэ.
func writeRestoreZip(t *testing.T, w io.Writer, rows uint64, withErrors bool, manifest string) {
	t.Helper()
	zw := zip.NewWriter(w)
	add := func(name, body string) {
		fw, err := zw.Create(name)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := fw.Write([]byte(body)); err != nil {
			t.Fatal(err)
		}
	}
	add("users.jsonl", "")
	if manifest == "" {
		manifest = fmt.Sprintf(`{"created_at":"2026-11-30T10:00:00Z","engine":"ClickHouse","tables":[{"name":"users","rows":%d},{"name":"orders","rows":0}]}`, rows)
	}
	add("manifest.json", manifest)
	if withErrors {
		add("_errors.txt", "orders: boom\n")
	}
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
}

// makeRestoreBackup — root/backups/<name>-д сэргээх боломжтой backup; mod-оор ModTime тавина (0 бол хэвээр).
func makeRestoreBackup(t *testing.T, s *Store, name string, rows uint64, withErrors bool, mod time.Time) {
	t.Helper()
	if _, err := s.CreateBackup(name, func(w io.Writer) error {
		writeRestoreZip(t, w, rows, withErrors, "")
		return nil
	}); err != nil {
		t.Fatal(err)
	}
	if !mod.IsZero() {
		if err := os.Chtimes(filepath.Join(s.BackupsDir(), name), mod, mod); err != nil {
			t.Fatal(err)
		}
	}
}

func TestCheckBackupFile(t *testing.T) {
	dir := t.TempDir()
	write := func(name string, rows uint64, withErrors bool, manifest string) string {
		p := filepath.Join(dir, name)
		f, err := os.Create(p)
		if err != nil {
			t.Fatal(err)
		}
		writeRestoreZip(t, f, rows, withErrors, manifest)
		f.Close()
		return p
	}
	// Дурын нэр (RESTORE_FROM) зөвшөөрөгдөнө.
	chk, err := CheckBackupFile(write("my restore.zip", 7, false, ""))
	if err != nil || !chk.Complete || chk.Rows != 7 || chk.Tables != 2 || chk.CreatedAt != "2026-11-30T10:00:00Z" {
		t.Fatalf("бүрэн: %+v %v", chk, err)
	}
	chk, err = CheckBackupFile(write("partial.zip", 3, true, ""))
	if err != nil || chk.Complete || chk.Rows != 3 {
		t.Fatalf("_errors.txt-тэй: %+v %v", chk, err)
	}
	if _, err := CheckBackupFile(write("badmanifest.zip", 0, false, "x")); err == nil {
		t.Fatal("задрахгүй manifest: алдаа хүлээсэн")
	}
	// manifest-гүй zip.
	p := filepath.Join(dir, "nomanifest.zip")
	f, _ := os.Create(p)
	writeZip(t, f, "users.jsonl")
	f.Close()
	if _, err := CheckBackupFile(p); err == nil {
		t.Fatal("manifest-гүй: алдаа хүлээсэн")
	}
	// zip биш, байхгүй файл.
	np := filepath.Join(dir, "plain.zip")
	_ = os.WriteFile(np, []byte("not a zip"), 0o600)
	if _, err := CheckBackupFile(np); err == nil {
		t.Fatal("zip биш: алдаа хүлээсэн")
	}
	if _, err := CheckBackupFile(filepath.Join(dir, "missing.zip")); err == nil {
		t.Fatal("байхгүй файл: алдаа хүлээсэн")
	}
}

func TestRestoreCandidate(t *testing.T) {
	t.Run("хавтас алга", func(t *testing.T) {
		s := newStore(t)
		if _, _, _, err := s.RestoreCandidate(); !errors.Is(err, ErrNoBackup) {
			t.Fatalf("ErrNoBackup хүлээсэн, %v", err)
		}
	})

	t.Run("хамгийн шинэ бүрэн", func(t *testing.T) {
		s := newStore(t)
		now := time.Now()
		makeRestoreBackup(t, s, "surgalt-backup-20261101-010000.zip", 5, false, now.Add(-3*time.Hour))
		makeRestoreBackup(t, s, "surgalt-backup-20261115-010000.zip", 6, false, now.Add(-2*time.Hour))
		makeRestoreBackup(t, s, "surgalt-backup-20261120-010000.zip", 0, false, now.Add(-90*time.Minute)) // хоосон — алгасна
		makeRestoreBackup(t, s, "surgalt-backup-20261125-010000.zip", 7, true, now.Add(-time.Hour))       // бүрэн бус — алгасна
		// manifest-гүй (VerifyBackup унах) ба задрахгүй manifest-тэй хамгийн шинэ файлууд — алгасна.
		if _, err := s.CreateBackup("surgalt-backup-20261129-010000.zip", func(w io.Writer) error {
			writeZip(t, w, "users.jsonl")
			return nil
		}); err != nil {
			t.Fatal(err)
		}
		makeBackup(t, s, "surgalt-backup-20261130-010000.zip", time.Time{}) // manifest.json = "x"
		path, info, complete, err := s.RestoreCandidate()
		if err != nil || !complete || info.Name != "surgalt-backup-20261115-010000.zip" ||
			path != filepath.Join(s.BackupsDir(), info.Name) {
			t.Fatalf("сонголт: %q %+v complete=%v err=%v", path, info, complete, err)
		}
	})

	t.Run("зөвхөн бүрэн бус", func(t *testing.T) {
		s := newStore(t)
		makeRestoreBackup(t, s, "surgalt-backup-20261101-010000.zip", 5, true, time.Time{})
		makeRestoreBackup(t, s, "surgalt-backup-20261102-010000.zip", 6, true, time.Time{})
		_, info, complete, err := s.RestoreCandidate()
		if err != nil || complete || info.Name != "surgalt-backup-20261102-010000.zip" {
			t.Fatalf("бүрэн бусаас хамгийн шинэ: %+v complete=%v err=%v", info, complete, err)
		}
	})

	t.Run("нэрээр эрэмбэлнэ (ModTime-аар биш)", func(t *testing.T) {
		// Өөр сервер рүү хуулахад ModTime солигддог — нэрэн дэх цаг шийднэ.
		s := newStore(t)
		now := time.Now()
		makeRestoreBackup(t, s, "surgalt-backup-20261101-010000.zip", 5, false, now)
		makeRestoreBackup(t, s, "surgalt-backup-20261110-010000.zip", 6, false, now.Add(-48*time.Hour))
		_, info, _, err := s.RestoreCandidate()
		if err != nil || info.Name != "surgalt-backup-20261110-010000.zip" {
			t.Fatalf("нэрээрх эрэмбэ: %+v %v", info, err)
		}
	})

	t.Run("бүгд хоосон эсвэл эвдэрсэн", func(t *testing.T) {
		s := newStore(t)
		makeRestoreBackup(t, s, "surgalt-backup-20261101-010000.zip", 0, false, time.Time{})
		makeBackup(t, s, "surgalt-backup-20261102-010000.zip", time.Time{})
		if _, _, _, err := s.RestoreCandidate(); !errors.Is(err, ErrNoBackup) {
			t.Fatalf("ErrNoBackup хүлээсэн, %v", err)
		}
	})
}
