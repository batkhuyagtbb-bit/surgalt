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
	"time"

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

// fakeReplacer — fakeRestorer + DBReplacer (хянагчийн тасарсан «бүрэн солих» сэргээлтийг эхлэх үед засах).
type fakeReplacer struct {
	fakeRestorer
	replaced   []string
	replaceErr error
}

func (f *fakeReplacer) Backup(context.Context, io.Writer) error     { return nil }
func (f *fakeReplacer) LockReplace(context.Context) (func(), error) { return func() {}, nil }
func (f *fakeReplacer) FlushBuffers(context.Context)                {}
func (f *fakeReplacer) TruncateAll(context.Context) error           { return nil }
func (f *fakeReplacer) Replace(_ context.Context, p string, _ func(store.RestoreProgress)) (*store.RestoreResult, error) {
	f.replaced = append(f.replaced, p)
	if f.replaceErr != nil {
		return nil, f.replaceErr
	}
	return &store.RestoreResult{File: p, Rows: 1, Complete: true}, nil
}

func TestResumeReplace(t *testing.T) {
	ctx := context.Background()
	const tgt, safe = "surgalt-upload-20261201-090000.zip", "surgalt-pre-restore-20261201-090100.zip"
	setup := func(t *testing.T, safety string) (*files.Store, *bytes.Buffer, *slog.Logger, string, string) {
		fs, buf, log := newRestoreEnv(t)
		tp := addBackup(t, fs, tgt)
		sp := ""
		if safety != "" {
			sp = addBackup(t, fs, safety)
		}
		if err := fs.WriteRestoreMarker(files.RestoreMarker{Kind: files.MarkerReplace, Target: tgt, Safety: safety, StartedAt: time.Now()}); err != nil {
			t.Fatal(err)
		}
		if err := fs.SaveRestoreStatus(files.RestoreStatus{State: files.RestoreFailed, Backup: tgt, Safety: safety, Error: "буцаалт бүтэлгүйтэв"}); err != nil {
			t.Fatal(err)
		}
		return fs, buf, log, tp, sp
	}
	markerLeft := func(fs *files.Store) bool { _, err := fs.ReadRestoreMarker(); return err == nil }
	newFake := func(empty bool) *fakeReplacer {
		return &fakeReplacer{fakeRestorer: fakeRestorer{Memory: store.NewMemory(), empty: empty}}
	}

	t.Run("сан хоосон биш, RESTORE_FROM алга — эхлэхгүй, юу хийхийг хэлнэ", func(t *testing.T) {
		fs, buf, log, _, sp := setup(t, safe)
		f := newFake(false)
		err := autoRestore(ctx, log, f, fs)
		if err == nil || !strings.Contains(err.Error(), "RESTORE_FROM="+sp) || len(f.replaced) != 0 || len(f.restored) != 0 {
			t.Fatalf("err=%v replaced=%v", err, f.replaced)
		}
		if !markerLeft(fs) || !strings.Contains(buf.String(), "ДУНДУУР ТАСАРСАН") {
			t.Fatalf("тэмдэг үлдэж, лог тодорхой байх ёстой: %s", buf.String())
		}
	})

	t.Run("BACKUP_AUTO_RESTORE=0 ч эхлэхгүй", func(t *testing.T) {
		fs, _, log, _, _ := setup(t, safe)
		t.Setenv("BACKUP_AUTO_RESTORE", "0")
		f := newFake(true)
		if err := autoRestore(ctx, log, f, fs); err == nil || len(f.replaced) != 0 || f.emptyCalls != 0 {
			t.Fatalf("err=%v replaced=%v empty=%d", err, f.replaced, f.emptyCalls)
		}
	})

	t.Run("RESTORE_FROM=safety — бүх хүснэгтийг цэвэрлэж ачаална", func(t *testing.T) {
		fs, _, log, _, sp := setup(t, safe)
		t.Setenv("RESTORE_FROM", sp)
		f := newFake(false)
		if err := autoRestore(ctx, log, f, fs); err != nil || !slices.Equal(f.replaced, []string{sp}) {
			t.Fatalf("err=%v replaced=%v", err, f.replaced)
		}
		if markerLeft(fs) {
			t.Fatal("тэмдэг устах ёстой")
		}
		if st, _ := fs.LoadRestoreStatus(); st.State != files.RestoreFailed || !strings.Contains(st.Message, safe) {
			t.Fatalf("safety руу буцсан — failed хэвээр, мессежтэй: %+v", st)
		}
	})

	t.Run("RESTORE_FROM=зорьсон нөөц — done", func(t *testing.T) {
		fs, _, log, tp, _ := setup(t, safe)
		t.Setenv("RESTORE_FROM", tp)
		f := newFake(false)
		if err := autoRestore(ctx, log, f, fs); err != nil || !slices.Equal(f.replaced, []string{tp}) {
			t.Fatalf("err=%v replaced=%v", err, f.replaced)
		}
		if st, _ := fs.LoadRestoreStatus(); st.State != files.RestoreDone || st.Error != "" {
			t.Fatalf("төлөв: %+v", st)
		}
	})

	t.Run("RESTORE_FROM ачаалж чадсангүй — эхлэхгүй, тэмдэг үлдэнэ", func(t *testing.T) {
		fs, _, log, _, sp := setup(t, safe)
		t.Setenv("RESTORE_FROM", sp)
		f := newFake(false)
		f.replaceErr = errors.New("сан унав")
		if err := autoRestore(ctx, log, f, fs); err == nil || !markerLeft(fs) {
			t.Fatalf("err=%v marker=%v", err, markerLeft(fs))
		}
	})

	t.Run("RESTORE_FROM буруу файл", func(t *testing.T) {
		fs, _, log, _, _ := setup(t, safe)
		t.Setenv("RESTORE_FROM", filepath.Join(t.TempDir(), "missing.zip"))
		f := newFake(false)
		if err := autoRestore(ctx, log, f, fs); err == nil || len(f.replaced) != 0 {
			t.Fatalf("err=%v replaced=%v", err, f.replaced)
		}
	})

	t.Run("сан хоосон — safety backup-аас буцаана", func(t *testing.T) {
		fs, _, log, _, sp := setup(t, safe)
		f := newFake(true)
		if err := autoRestore(ctx, log, f, fs); err != nil || !slices.Equal(f.replaced, []string{sp}) || markerLeft(fs) {
			t.Fatalf("err=%v replaced=%v marker=%v", err, f.replaced, markerLeft(fs))
		}
	})

	t.Run("сан хоосон, safety алга (өмнө нь ч хоосон) — хоосноор эхэлнэ", func(t *testing.T) {
		fs, _, log, _, _ := setup(t, "")
		f := newFake(true)
		if err := autoRestore(ctx, log, f, fs); err != nil || len(f.replaced) != 0 || markerLeft(fs) {
			t.Fatalf("err=%v replaced=%v marker=%v", err, f.replaced, markerLeft(fs))
		}
	})

	t.Run("санах ойн store — тэмдгийг устгаад үргэлжилнэ", func(t *testing.T) {
		fs, _, log, _, _ := setup(t, safe)
		if err := autoRestore(ctx, log, store.NewMemory(), fs); err != nil || markerLeft(fs) {
			t.Fatalf("err=%v marker=%v", err, markerLeft(fs))
		}
	})

	t.Run("RESTORE_FROM=зорьсон — шилжүүлгийн зогсолт, нэвтрэлтийн доод хязгаар; safety бол үгүй", func(t *testing.T) {
		fs, _, log, tp, _ := setup(t, safe)
		t.Setenv("RESTORE_FROM", tp)
		if err := autoRestore(ctx, log, newFake(false), fs); err != nil {
			t.Fatal(err)
		}
		h, _ := fs.LoadPayoutHold()
		if fl, _ := fs.LoadSessionFloor(); h == nil || h.Backup != tgt || h.Safety != safe || h.Payments == nil || fl.IsZero() {
			t.Fatalf("зогсолт %+v, доод хязгаар %v", h, fl)
		}
		fs2, _, log2, _, sp := setup(t, safe)
		t.Setenv("RESTORE_FROM", sp)
		if err := autoRestore(ctx, log2, newFake(false), fs2); err != nil {
			t.Fatal(err)
		}
		if h, _ := fs2.LoadPayoutHold(); h != nil {
			t.Fatalf("safety руу буцаахад зогсолт хэрэггүй: %+v", h)
		}
	})

	t.Run("TRUNCATE эхлээгүй — сан хэвээр байж болзошгүйг хэлнэ", func(t *testing.T) {
		fs, _, log, _, _ := setup(t, safe)
		m, _ := fs.ReadRestoreMarker()
		if m.Truncated {
			t.Fatal("setup: Truncated=false")
		}
		err := autoRestore(ctx, log, newFake(false), fs)
		if err == nil || !strings.Contains(err.Error(), "бүрэн хэвээр байх магадлалтай") {
			t.Fatalf("err=%v", err)
		}
		m.Truncated = true
		_ = fs.WriteRestoreMarker(*m)
		if err := autoRestore(ctx, log, newFake(false), fs); err == nil || strings.Contains(err.Error(), "бүрэн хэвээр") {
			t.Fatalf("TRUNCATE эхэлсэн үед: %v", err)
		}
	})

	t.Run("хоосон санг автоматаар сэргээсний дараа шилжүүлгийн зогсолт", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		if err := autoRestore(ctx, log, &fakeRestorer{Memory: store.NewMemory(), empty: true}, fs); err != nil {
			t.Fatal(err)
		}
		if h, _ := fs.LoadPayoutHold(); h == nil || h.Backup != "surgalt-backup-20261130-010000.zip" {
			t.Fatalf("зогсолт: %+v", h)
		}
	})

	t.Run("автомат сэргээлтийн тэмдэг JSON хэлбэрээр бичигдэнэ", func(t *testing.T) {
		fs, _, log := newRestoreEnv(t)
		addBackup(t, fs, "surgalt-backup-20261130-010000.zip")
		f := &fakeRestorer{Memory: store.NewMemory(), empty: true, restoreErr: errors.New("тасарлаа")}
		_ = autoRestore(ctx, log, f, fs)
		m, err := fs.ReadRestoreMarker()
		if err != nil || m.Kind != files.MarkerAuto || !strings.HasSuffix(m.Target, "surgalt-backup-20261130-010000.zip") {
			t.Fatalf("тэмдэг: %+v %v", m, err)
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
