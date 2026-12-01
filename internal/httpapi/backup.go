package httpapi

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"

	"surgalt/internal/files"
	"surgalt/internal/store"
)

// errBackupBusy — өөр нөөшлөлт аль хэдийн явагдаж байгаа тул татгалзав.
var errBackupBusy = errors.New("нөөшлөлт аль хэдийн явагдаж байна")

// errBackupEmptyDB — сан хоосон: хоосон нөөц үүсгээд эргэлтээр (PruneBackups) жинхэнэ хуучин нөөцийг устгахаас сэргийлнэ.
var errBackupEmptyDB = errors.New("өгөгдлийн сан хоосон — нөөцлөх зүйл алга")

// ---- Хянагчийн самбар: өгөгдлийн сангийн нөөц хувилбар (backup) ----
// Бүх хүснэгтийн өгөгдлийг нэг ZIP болгон сервер дискэн дээр (<STORAGE_DIR>/backups/) үүсгэнэ: гараар эсвэл
// тогтсон хуваарьаар. Хуучныг эргэлдүүлж устгана. Файлууд нууц өгөгдөл агуулна тул зөвхөн хянагчид татагдана.

// defSchedule — хуваарийн анхдагч утга (schedule.json байхгүй үед). Env-ээр дарагдана (BACKUP_INTERVAL_HOURS, BACKUP_KEEP).
func (s *Server) defSchedule() files.BackupSchedule {
	return files.BackupSchedule{IntervalHours: s.cfg.BackupIntervalHours, Keep: s.cfg.BackupKeep}
}

// handleAdminBackups: GET /api/admin/backups — файлуудын жагсаалт, хуваарь, сүүлийн/дараагийн нөөшлөлтийн цаг.
func (s *Server) handleAdminBackups(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.requireAdmin(w, r); !ok {
		return
	}
	if s.files == nil {
		writeErr(w, http.StatusInternalServerError, "файлын сан тохируулаагүй байна")
		return
	}
	list, err := s.files.ListBackups()
	if err != nil {
		s.log.Error("backup жагсаалт", "err", err)
		writeErr(w, http.StatusInternalServerError, "системд алдаа гарлаа — түр хүлээгээд дахин оролдоно уу")
		return
	}
	sc, _ := s.files.LoadBackupSchedule(s.defSchedule())
	enabled := sc.IntervalHours > 0
	var lastAt, nextAt *time.Time
	if last, ok := lastRegular(list); ok {
		t := last.CreatedAt
		lastAt = &t
		if enabled {
			n := t.Add(time.Duration(sc.IntervalHours) * time.Hour)
			nextAt = &n
		}
	}
	_, canRestore := s.store.(store.DBReplacer)
	allowed, why := s.restoreAllowed(r)
	writeJSON(w, http.StatusOK, map[string]any{
		"restore_allowed": allowed, // нууц үгээр нэвтэрсэн хянагч л сэргээнэ
		"restore_denied":  why,
		"payout_hold":     s.payoutHold(),
		"backups":         list,
		"schedule": map[string]any{
			"interval_hours": sc.IntervalHours,
			"keep":           sc.Keep,
			"enabled":        enabled,
		},
		"last_at":     lastAt,
		"next_at":     nextAt,
		"upload_max":  s.uploadMax(),
		"can_restore": canRestore,
		"restore":     s.restoreView(),
	})
}

// lastRegular — хамгийн шинэ энгийн (гараар/хуваарьт) нөөц: хуваарийн «сүүлд нөөцөлсөн» цаг. Safety backup, хуулсан
// файл тооцогдохгүй (хуулсан файл гадны өгөгдөл; safety backup-ийн дараа ч хуваарьт нөөшлөлт хойшлох ёсгүй).
func lastRegular(list []files.BackupInfo) (files.BackupInfo, bool) {
	for _, b := range list { // ListBackups шинэ нь эхэнд
		if b.Kind == files.BackupKindRegular {
			return b, true
		}
	}
	return files.BackupInfo{}, false
}

// handleAdminCreateBackup: POST /api/admin/backups — одоо шууд нэг нөөц хувилбар үүсгэж, эргэлт хийнэ.
func (s *Server) handleAdminCreateBackup(w http.ResponseWriter, r *http.Request) {
	u, ok := s.requireAdmin(w, r)
	if !ok {
		return
	}
	if s.files == nil {
		writeErr(w, http.StatusInternalServerError, "файлын сан тохируулаагүй байна")
		return
	}
	if _, ok := s.store.(store.DBBackuper); !ok {
		writeErr(w, http.StatusNotImplemented, "Нөөц хувилбар зөвхөн ClickHouse сан дээр боломжтой (туршилтын санах ойн горимд биш)")
		return
	}
	// Том сан дээр нөөшлөлт 30 секундийн WriteTimeout-аас удаж болзошгүй тул бичих хугацааг сунгана.
	_ = http.NewResponseController(w).SetWriteDeadline(time.Now().Add(2 * time.Hour))
	info, err := s.runBackup(r.Context())
	if err != nil {
		if errors.Is(err, errBackupBusy) {
			writeErr(w, http.StatusConflict, "нөөшлөлт аль хэдийн явагдаж байна — түр хүлээгээд дахин оролдоно уу")
			return
		}
		if errors.Is(err, errBackupEmptyDB) {
			writeErr(w, http.StatusConflict, "өгөгдлийн сан хоосон байна — хоосон нөөц үүсгэвэл хуучин нөөц эргэлтээр устаж болзошгүй тул нөөцлөөгүй")
			return
		}
		s.log.Error("backup үүсгэх", "err", err)
		writeErr(w, http.StatusInternalServerError, "нөөц хувилбар үүсгэхэд алдаа гарлаа — түр хүлээгээд дахин оролдоно уу")
		return
	}
	s.log.Info("backup гараар үүсгэв", "admin", u.Email, "ip", s.clientIP(r), "name", info.Name, "size", info.Size)
	sc, _ := s.files.LoadBackupSchedule(s.defSchedule())
	if err := s.files.PruneBackups(sc.Keep); err != nil {
		s.log.Warn("backup эргэлт", "err", err)
	}
	writeJSON(w, http.StatusCreated, info)
}

// handleAdminBackupSchedule: PUT /api/admin/backups/schedule {interval_hours, keep} — хуваарийг шалгаж хадгална.
func (s *Server) handleAdminBackupSchedule(w http.ResponseWriter, r *http.Request) {
	u, ok := s.requireAdmin(w, r)
	if !ok {
		return
	}
	if s.files == nil {
		writeErr(w, http.StatusInternalServerError, "файлын сан тохируулаагүй байна")
		return
	}
	var in struct {
		IntervalHours int `json:"interval_hours"`
		Keep          int `json:"keep"`
	}
	if !decode(w, r, &in) {
		return
	}
	switch {
	case in.IntervalHours < 0 || in.IntervalHours > 8760:
		writeErr(w, http.StatusBadRequest, "давтамж 0–8760 цагийн хооронд байх ёстой")
		return
	case in.Keep < 0 || in.Keep > 365:
		writeErr(w, http.StatusBadRequest, "хадгалах тоо 0–365 хооронд байх ёстой")
		return
	case in.IntervalHours > 0 && in.Keep < 1:
		// Автомат нөөшлөлт асаалттай үед keep=0 бол файл хязгааргүй хуримтлагдаж дискийг дүүргэнэ.
		writeErr(w, http.StatusBadRequest, "автомат нөөшлөлт асаалттай үед хадгалах тоо дор хаяж 1 байх ёстой")
		return
	}
	sc := files.BackupSchedule{IntervalHours: in.IntervalHours, Keep: in.Keep}
	if err := s.files.SaveBackupSchedule(sc); err != nil {
		s.log.Error("backup хуваарь хадгалах", "err", err)
		writeErr(w, http.StatusInternalServerError, "системд алдаа гарлаа — түр хүлээгээд дахин оролдоно уу")
		return
	}
	s.log.Info("backup хуваарь солив", "admin", u.Email, "ip", s.clientIP(r), "interval_hours", sc.IntervalHours, "keep", sc.Keep)
	writeJSON(w, http.StatusOK, map[string]any{
		"interval_hours": sc.IntervalHours,
		"keep":           sc.Keep,
		"enabled":        sc.IntervalHours > 0,
	})
}

// handleAdminBackupDownload: GET /api/admin/backups/{name} — тухайн файлыг татуулна.
func (s *Server) handleAdminBackupDownload(w http.ResponseWriter, r *http.Request) {
	u, ok := s.requireAdmin(w, r)
	if !ok {
		return
	}
	if s.files == nil {
		writeErr(w, http.StatusInternalServerError, "файлын сан тохируулаагүй байна")
		return
	}
	name := r.PathValue("name")
	f, info, err := s.files.OpenBackup(name)
	if err != nil {
		writeErr(w, http.StatusNotFound, "нөөц хувилбар олдсонгүй")
		return
	}
	defer f.Close()
	// Том файл 30 секундийн WriteTimeout-аас удаан татагдаж болзошгүй тул бичих хугацааг сунгана.
	_ = http.NewResponseController(w).SetWriteDeadline(time.Now().Add(2 * time.Hour))
	h := w.Header()
	h.Set("Content-Type", "application/zip")
	h.Set("Content-Disposition", fmt.Sprintf(`attachment; filename=%q`, info.Name))
	h.Set("Content-Length", fmt.Sprintf("%d", info.Size))
	h.Set("Cache-Control", "no-store")
	h.Set("X-Content-Type-Options", "nosniff")
	s.log.Info("backup татав", "admin", u.Email, "ip", s.clientIP(r), "name", info.Name)
	_, _ = io.Copy(w, f)
}

// handleAdminBackupDelete: DELETE /api/admin/backups/{name} — устгана.
func (s *Server) handleAdminBackupDelete(w http.ResponseWriter, r *http.Request) {
	u, ok := s.requireAdmin(w, r)
	if !ok {
		return
	}
	if s.files == nil {
		writeErr(w, http.StatusInternalServerError, "файлын сан тохируулаагүй байна")
		return
	}
	name := r.PathValue("name")
	if s.backupProtected(name) {
		writeErr(w, http.StatusConflict, "Энэ нөөцийг сэргээлт эсвэл төлбөрийн тулгалт (шилжүүлгийн зогсолт) ашиглаж байна — дуусахыг хүлээнэ үү")
		return
	}
	if err := s.files.DeleteBackup(name); err != nil {
		if os.IsNotExist(err) {
			writeErr(w, http.StatusNotFound, "нөөц хувилбар олдсонгүй")
			return
		}
		if err == files.ErrBadName {
			writeErr(w, http.StatusNotFound, "нөөц хувилбар олдсонгүй")
			return
		}
		s.log.Error("backup устгах", "err", err)
		writeErr(w, http.StatusInternalServerError, "системд алдаа гарлаа — түр хүлээгээд дахин оролдоно уу")
		return
	}
	s.log.Info("backup устгав", "admin", u.Email, "ip", s.clientIP(r), "name", name)
	w.WriteHeader(http.StatusNoContent)
}

// ---- Хуваарьт автомат нөөшлөлт ----

// runBackup — одоогийн цагаар нэрлэсэн шинэ (энгийн) нөөц хувилбарыг дискэн дээр үүсгэнэ.
func (s *Server) runBackup(ctx context.Context) (files.BackupInfo, error) {
	// Нэг зэрэг нэг л нөөшлөлт: гар хүсэлт + хуваарьт ажил, эсвэл хоёр таб давхцахаас сэргийлнэ
	// (бүх хүснэгтийг зэрэг SELECT * хийх ачаалал ба нэг файл руу хольж бичих эрсдэлийг арилгана). Сэргээлт (restore.go)
	// ажлынхаа турш энэ түгжээг эзэмшинэ.
	if !s.backupMu.TryLock() {
		return files.BackupInfo{}, errBackupBusy
	}
	defer s.backupMu.Unlock()
	return s.runBackupLocked(ctx, files.BackupKindRegular)
}

// runBackupLocked — runBackup-ийн цөм; backupMu-г дуудагч эзэмшинэ. kind — нэрийн угтвар (энгийн | pre-restore).
func (s *Server) runBackupLocked(ctx context.Context, kind string) (files.BackupInfo, error) {
	b, ok := s.store.(store.DBBackuper)
	if !ok {
		return files.BackupInfo{}, fmt.Errorf("store нь нөөц хувилбарыг дэмждэггүй")
	}
	if r, ok := s.store.(store.DBRestorer); ok {
		ectx, cancel := context.WithTimeout(ctx, 30*time.Second)
		empty, err := r.DBEmpty(ectx)
		cancel()
		if err == nil && empty {
			return files.BackupInfo{}, errBackupEmptyDB
		}
	}
	// Хүсэлт тасарсан ч (таб хаах) нөөшлөлт дуусна; гэхдээ ClickHouse гацвал үүрд блоклохгүйн тулд дээд хугацаатай.
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 2*time.Hour)
	defer cancel()
	name := files.NewBackupName(kind, time.Now())
	info, err := s.files.CreateBackup(name, func(w io.Writer) error { return b.Backup(ctx, w) })
	if err != nil {
		return files.BackupInfo{}, err
	}
	// Тасарсан/эвдэрсэн ZIP эргэлтээр сайн хувилбарыг устгахаас сэргийлж, бүрэн бүтэн эсэхийг шалгана.
	if err := s.files.VerifyBackup(info.Name); err != nil {
		_ = s.files.DeleteBackup(info.Name)
		return files.BackupInfo{}, fmt.Errorf("нөөц хувилбар бүрэн бус: %w", err)
	}
	return info, nil
}

// backupLoop — хуваарьаар автомат нөөшлөлт. 30 минут тутамд шалгаж, хугацаа болсон бол нэг нөөц хувилбар
// үүсгэж, хуучныг эргэлдүүлнэ. Файлын сан эсвэл ClickHouse байхгүй бол ажиллахгүй.
func (s *Server) backupLoop(ctx context.Context) {
	if s.files == nil {
		return
	}
	if _, ok := s.store.(store.DBBackuper); !ok {
		return
	}
	s.files.CleanTempBackups() // өмнөх унасан/тасарсан нөөшлөлтийн өнчин *.tmp-г цэвэрлэнэ
	t := time.NewTicker(30 * time.Minute)
	defer t.Stop()
	s.bgTick(func() { s.backupTick(ctx) }) // эхлэхэд нэг удаа
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			s.bgTick(func() { s.backupTick(ctx) })
		}
	}
}

func (s *Server) backupTick(ctx context.Context) {
	sc, err := s.files.LoadBackupSchedule(s.defSchedule())
	if err != nil {
		s.log.Warn("backup хуваарь унших", "err", err)
	}
	if sc.IntervalHours <= 0 {
		return
	}
	var last time.Time
	if list, err := s.files.ListBackups(); err != nil {
		s.log.Warn("backup жагсаалт", "err", err)
		return
	} else if b, ok := lastRegular(list); ok {
		last = b.CreatedAt
	}
	if time.Since(last) < time.Duration(sc.IntervalHours)*time.Hour {
		return
	}
	info, err := s.runBackup(ctx)
	if errors.Is(err, errBackupEmptyDB) {
		s.log.Warn("автомат backup алгаслаа: өгөгдлийн сан хоосон")
		return
	}
	if errors.Is(err, errBackupBusy) { // гар нөөшлөлт эсвэл сэргээлт явагдаж байна — дараагийн удаа
		return
	}
	if err != nil {
		s.log.Error("автомат backup", "err", err)
		return
	}
	s.log.Info("автомат backup үүслээ", "name", info.Name, "size", info.Size)
	if err := s.files.PruneBackups(sc.Keep); err != nil {
		s.log.Warn("backup эргэлт", "err", err)
	}
}
