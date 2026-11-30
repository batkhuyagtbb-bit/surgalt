package main

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"io"
	"log/slog"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"surgalt/internal/files"
	"surgalt/internal/store"
)

// fakeRestorer — санах ойн store дээр DBRestorer-ийг дуурайна (жинхэнэ ClickHouse-гүй).
type fakeRestorer struct {
	*store.Memory
	empty      bool
	emptyErr   error
	restoreErr error
	emptyCalls int
	restored   []string
}

func (f *fakeRestorer) DBEmpty(context.Context) (bool, error) {
	f.emptyCalls++
	return f.empty, f.emptyErr
}

func (f *fakeRestorer) Restore(_ context.Context, p string) (*store.RestoreResult, error) {
	f.restored = append(f.restored, p)
	if f.restoreErr != nil {
		return nil, f.restoreErr
	}
	return &store.RestoreResult{File: p, Rows: 3, Complete: true, Tables: []store.RestoreTable{{Name: "users", Rows: 3, Expected: 3}}}, nil
}

func writeBackupZip(t *testing.T, w io.Writer, manifest string) {
	t.Helper()
	zw := zip.NewWriter(w)
	for name, body := range map[string]string{"users.jsonl": `{"id":"u1"}` + "\n", "manifest.json": manifest} {
		fw, err := zw.Create(name)
		if err != nil {
			t.Fatal(err)
		}
		_, _ = fw.Write([]byte(body))
	}
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
}

const testManifest = `{"engine":"ClickHouse","tables":[{"name":"users","rows":1}]}`

func newRestoreEnv(t *testing.T) (*files.Store, *bytes.Buffer, *slog.Logger) {
	t.Helper()
	t.Setenv("BACKUP_AUTO_RESTORE", "")
	t.Setenv("RESTORE_FROM", "")
	fs, err := files.New(t.TempDir(), []byte("k"), 10<<20)
	if err != nil {
		t.Fatal(err)
	}
	var buf bytes.Buffer
	return fs, &buf, slog.New(slog.NewTextHandler(&buf, nil))
}

func addBackup(t *testing.T, fs *files.Store, name string) string {
	t.Helper()
	if _, err := fs.CreateBackup(name, func(w io.Writer) error {
		writeBackupZip(t, w, testManifest)
		return nil
	}); err != nil {
		t.Fatal(err)
	}
	return filepath.Join(fs.BackupsDir(), name)
}

func TestAutoRestore(t *testing.T) {
	ctx := context.Background()

	t.Run("санах ойн store — юу ч хийхгүй", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		if err := autoRestore(ctx, log, store.NewMemory(), fs); err != nil {
			t.Fatal(err)
		}
	})

	t.Run("сан хоосон биш — сэргээхгүй", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		f := &fakeRestorer{Memory: store.NewMemory(), empty: false}
		if err := autoRestore(ctx, log, f, fs); err != nil || len(f.restored) != 0 {
			t.Fatalf("err=%v restored=%v", err, f.restored)
		}
	})

	t.Run("BACKUP_AUTO_RESTORE=0 — шалгахгүй", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		t.Setenv("BACKUP_AUTO_RESTORE", "0")
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true}
		if err := autoRestore(ctx, log, f, fs); err != nil || len(f.restored) != 0 || f.emptyCalls != 0 {
			t.Fatalf("err=%v restored=%v emptyCalls=%d", err, f.restored, f.emptyCalls)
		}
	})

	t.Run("хоосон, backup алга — хоосноор эхэлнэ", func(t *testing.T) {
		fs, buf, log := newRestoreEnv(t)
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true}
		if err := autoRestore(ctx, log, f, fs); err != nil || len(f.restored) != 0 {
			t.Fatalf("err=%v restored=%v", err, f.restored)
		}
		if !strings.Contains(buf.String(), "сэргээх backup алга") {
			t.Fatalf("лог: %s", buf.String())
		}
	})

	t.Run("хоосон — хамгийн шинэ backup-ийг сэргээнэ", func(t *testing.T) {
		fs, buf, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261101-010000.zip")
		want := addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true}
		if err := autoRestore(ctx, log, f, fs); err != nil {
			t.Fatal(err)
		}
		if !slices.Equal(f.restored, []string{want}) {
			t.Fatalf("сэргээсэн %v, хүлээсэн %s", f.restored, want)
		}
		if !strings.Contains(buf.String(), "backup-аас сэргээлээ") {
			t.Fatalf("лог: %s", buf.String())
		}
	})

	t.Run("RESTORE_FROM — дурын нэртэй файл", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip") // RESTORE_FROM давамгайлна
		p := filepath.Join(t.TempDir(), "гараар сонгосон.zip")
		f0, _ := os.Create(p)
		writeBackupZip(t, f0, testManifest)
		f0.Close()
		t.Setenv("RESTORE_FROM", p)
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true}
		if err := autoRestore(ctx, log, f, fs); err != nil || !slices.Equal(f.restored, []string{p}) {
			t.Fatalf("err=%v restored=%v", err, f.restored)
		}
	})

	t.Run("RESTORE_FROM буруу — эхлэхгүй", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		dir := t.TempDir()
		notZip := filepath.Join(dir, "x.zip")
		_ = os.WriteFile(notZip, []byte("not zip"), 0o600)
		noManifest := filepath.Join(dir, "nomanifest.zip")
		f0, _ := os.Create(noManifest)
		zw := zip.NewWriter(f0)
		_, _ = zw.Create("users.jsonl")
		_ = zw.Close()
		f0.Close()
		for _, p := range []string{filepath.Join(dir, "missing.zip"), notZip, noManifest, dir} {
			t.Setenv("RESTORE_FROM", p)
			f := &fakeRestorer{Memory: store.NewMemory(), empty: true}
			if err := autoRestore(ctx, log, f, fs); err == nil || len(f.restored) != 0 {
				t.Fatalf("%s: алдаа хүлээсэн, err=%v restored=%v", p, err, f.restored)
			}
		}
	})

	t.Run("сэргээлт амжилтгүй — алдаа буцаана", func(t *testing.T) {
		fs, buf, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		boom := errors.New("boom")
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true, restoreErr: boom}
		if err := autoRestore(ctx, log, f, fs); !errors.Is(err, boom) {
			t.Fatalf("boom хүлээсэн, %v", err)
		}
		if !strings.Contains(buf.String(), "service эхлэхгүй") {
			t.Fatalf("лог: %s", buf.String())
		}
	})

	t.Run("өөр хуулбар түрүүлж сэргээсэн — үргэлжилнэ", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true, restoreErr: store.ErrRestoreNotEmpty}
		if err := autoRestore(ctx, log, f, fs); err != nil {
			t.Fatalf("nil хүлээсэн, %v", err)
		}
	})

	t.Run("хоосон эсэхийг шалгаж чадсангүй — сэргээлтгүй эхэлнэ", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		f := &fakeRestorer{Memory: store.NewMemory(), emptyErr: errors.New("system.tables")}
		if err := autoRestore(ctx, log, f, fs); err != nil {
			t.Fatalf("сервис асах ёстой: %v", err)
		}
		if len(f.restored) != 0 {
			t.Fatalf("сэргээх ёсгүй: %v", f.restored)
		}
	})

	marker := func(fs *files.Store) string { return filepath.Join(fs.BackupsDir(), restoreMarkerName) }
	exists := func(p string) bool { _, err := os.Stat(p); return err == nil }

	t.Run("амжилттай сэргээлт — тэмдэг үлдэхгүй", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true}
		if err := autoRestore(ctx, log, f, fs); err != nil || len(f.restored) != 1 {
			t.Fatalf("err=%v restored=%v", err, f.restored)
		}
		if exists(marker(fs)) {
			t.Fatal("тэмдэг устах ёстой")
		}
	})

	t.Run("сэргээлт амжилтгүй — тэмдэг үлдэнэ, дараагийн асалтад хоосон бол дахин сэргээнэ", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true, restoreErr: errors.New("тасарлаа")}
		if err := autoRestore(ctx, log, f, fs); err == nil {
			t.Fatal("алдаа хүлээсэн")
		}
		if !exists(marker(fs)) {
			t.Fatal("тэмдэг үлдэх ёстой")
		}
		f.restoreErr = nil // rollback амжилттай → сан хоосон хэвээр → дахин оролдоно
		if err := autoRestore(ctx, log, f, fs); err != nil || len(f.restored) != 2 || exists(marker(fs)) {
			t.Fatalf("err=%v restored=%v marker=%v", err, f.restored, exists(marker(fs)))
		}
	})

	t.Run("тасарсан сэргээлт + сан хоосон биш — эхлэхгүй", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		if err := os.WriteFile(marker(fs), []byte("x"), 0o600); err != nil {
			t.Fatal(err)
		}
		f := &fakeRestorer{Memory: store.NewMemory(), empty: false}
		if err := autoRestore(ctx, log, f, fs); err == nil || len(f.restored) != 0 {
			t.Fatalf("эхлэх ёсгүй: err=%v restored=%v", err, f.restored)
		}
		f.emptyErr = errors.New("system.tables") // шалгаж чадахгүй бол ч эхлэхгүй
		if err := autoRestore(ctx, log, f, fs); err == nil {
			t.Fatal("тэмдэгтэй үед DBEmpty алдаа → эхлэхгүй")
		}
	})

	t.Run("зөвхөн бүрэн бус backup — автоматаар сэргээхгүй, эхлэхгүй", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		if _, err := fs.CreateBackup("surgalt-backup-20261130-010000.zip", func(w io.Writer) error {
			zw := zip.NewWriter(w)
			for name, body := range map[string]string{"users.jsonl": `{"id":"u1"}` + "\n", "manifest.json": testManifest, "_errors.txt": "orders: алдаа\n"} {
				fw, err := zw.Create(name)
				if err != nil {
					return err
				}
				_, _ = fw.Write([]byte(body))
			}
			return zw.Close()
		}); err != nil {
			t.Fatal(err)
		}
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true}
		if err := autoRestore(ctx, log, f, fs); err == nil || len(f.restored) != 0 {
			t.Fatalf("err=%v restored=%v", err, f.restored)
		}
	})
}

func TestEnvOn(t *testing.T) {
	for v, want := range map[string]bool{"": true, "1": true, "true": true, "yes-ish": true,
		"0": false, "false": false, "FALSE": false, "off": false, "no": false} {
		t.Setenv("X_TEST_ENV_ON", v)
		if got := envOn("X_TEST_ENV_ON"); got != want {
			t.Errorf("envOn(%q) = %v, хүлээсэн %v", v, got, want)
		}
	}
}
