package httpapi

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"runtime/debug"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"surgalt/internal/files"
	"surgalt/internal/store"
)

// ---- Хянагчийн самбар: өгөгдлийн санг нөөцөөс бүрэн сэргээх (import / restore) ----
// POST /api/admin/backups/{name}/restore {"confirm":"СЭРГЭЭХ"} — ард ажил эхлүүлж 202 буцаана:
//  1. validating — нөөцийг бүрэн задалж шалгана (CRC, мөр бүр JSON, мөрийн тоо = manifest); сайт хэвийн ажиллана.
//  2. backup — засварын горим (maintenance.go): энгийн хүсэлт 503, идэвхтэй хүсэлт дуустал хүлээж, ард ажиллах давталтыг
//     зогсоож, санах ойн буферийг (хандалт, үзэлт, самбар, сесс) сан руу бичээд одоогийн сангийн safety backup авна
//     (surgalt-pre-restore-…). Аль нэг нь бүтэлгүйтвэл юуг ч өөрчлөхгүй, горимоос гарна.
//  3. restore.inprogress тэмдэг (safety-ийн нэртэй, fsync) → restoring: бүх хүснэгтийг TRUNCATE хийж нөөцөөс ачаална.
//  4. алдаа → rollback: safety backup-аас буцааж ачаална (сан хоосон байсан бол TRUNCATE). Буцаалт ч бүтэлгүйтвэл
//     засварын горим, тэмдэг үлдэнэ (дараагийн асалт эхлэхгүй — cmd/server/restore.go, RESTORE_FROM).
//  5. амжилт → тэмдгийг устгаж, бүх кэшийг цэвэрлэж (resetCaches), аудитын лог бичээд горимоос гарна.
// Төлөв restore-status.json-д хадгалагдана — сервер дахин эхэлсэн ч done/failed харагдана.

const (
	restoreConfirmText = "СЭРГЭЭХ"
	restoreJobTimeout  = 6 * time.Hour
	restoreLockWait    = 3 * time.Second // өөр хуулбарын түгжээг хүлээх (давбал 409)
)

// restoreJob — процесс дотор нэг л сэргээлт; сүүлийн төлөв.
type restoreJob struct {
	mu      sync.Mutex
	running bool
	st      files.RestoreStatus
	saveMu  sync.Mutex // restore-status.json-ийг дараалуулж бичнэ
}

// restoreArgs — нэг сэргээлтийн оролт.
type restoreArgs struct {
	rp     store.DBReplacer
	unlock func() // LockReplace
	name   string // нөөцийн нэр
	path   string
	admin  string
	ip     string
}

// restoreView — GET restore-status-ийн хариу.
type restoreView struct {
	files.RestoreStatus
	Running     bool `json:"running"`
	Maintenance bool `json:"maintenance"`
}

func (s *Server) restoreView() restoreView {
	s.rjob.mu.Lock()
	st, running := s.rjob.st, s.rjob.running
	s.rjob.mu.Unlock()
	if st.State == "" {
		st.State = files.RestoreIdle
	}
	return restoreView{RestoreStatus: st, Running: running, Maintenance: s.inMaintenance()}
}

// initRestoreStatus — эхлэхэд сүүлийн төлөвийг уншина; «явагдаж буй» төлөвтэй үлдсэн бол (процесс тасарсан) failed болгоно.
func (s *Server) initRestoreStatus() {
	if s.files == nil {
		return
	}
	st, err := s.files.LoadRestoreStatus()
	if err != nil {
		s.log.Warn("сэргээлтийн төлөв унших", "err", err)
		return
	}
	if files.RestoreRunning(st.State) {
		prev := st.State
		now := time.Now()
		st.State, st.FinishedAt, st.Table = files.RestoreFailed, &now, ""
		if prev == files.RestoreValidating || prev == files.RestoreBackup {
			st.Error = "Сэргээлт эхлэхээс өмнө сервер дахин эхэлсэн — ажил тасарсан. Өгөгдлийн сан өөрчлөгдөөгүй."
		} else {
			st.Error = "Сэргээлт дуусаагүй байхад сервер дахин эхэлсэн — ажил тасарсан. Өгөгдлийн сангийн байдлыг шалгана уу."
		}
		if err := s.files.SaveRestoreStatus(st); err != nil {
			s.log.Warn("сэргээлтийн төлөв хадгалах", "err", err)
		}
	}
	s.rjob.st = st
}

// setRestore — төлөвийг өөрчилнө; persist бол дискэнд хадгална (төлөв солигдох үед — явцын шинэчлэлд биш).
func (s *Server) setRestore(fn func(st *files.RestoreStatus), persist bool) {
	s.rjob.mu.Lock()
	fn(&s.rjob.st)
	st := s.rjob.st
	s.rjob.mu.Unlock()
	if persist && s.files != nil {
		s.rjob.saveMu.Lock()
		err := s.files.SaveRestoreStatus(st)
		s.rjob.saveMu.Unlock()
		if err != nil {
			s.log.Warn("сэргээлтийн төлөв хадгалах", "err", err)
		}
	}
}

func (s *Server) restoreState(state, msg string) {
	s.setRestore(func(st *files.RestoreStatus) { st.State, st.Message = state, msg }, true)
}

// finishRestore — ажлын эцсийн төлөв (done | failed).
func (s *Server) finishRestore(state, errMsg, msg string) {
	now := time.Now()
	s.setRestore(func(st *files.RestoreStatus) {
		st.State, st.FinishedAt, st.Error, st.Message, st.Table = state, &now, errMsg, msg, ""
	}, true)
}

// backupInUse — нөөцийг явагдаж буй (эсвэл буцаалт нь бүтэлгүйтсэн) сэргээлт ашиглаж байгаа эсэх: устгахыг хориглоно.
func (s *Server) backupInUse(name string) bool {
	s.rjob.mu.Lock()
	running, st := s.rjob.running, s.rjob.st
	s.rjob.mu.Unlock()
	if running && (st.Backup == name || st.Safety == name) {
		return true
	}
	if s.files != nil {
		if m, err := s.files.ReadRestoreMarker(); err == nil && m.Kind == files.MarkerReplace && (m.Target == name || m.Safety == name) {
			return true
		}
	}
	return false
}

func (s *Server) uploadMax() int64 {
	if s.cfg.BackupUploadMax > 0 {
		return s.cfg.BackupUploadMax
	}
	return files.BackupUploadMax
}

// handleAdminRestoreStatus: GET /api/admin/backups/restore-status — одоогийн/сүүлийн сэргээлтийн төлөв.
func (s *Server) handleAdminRestoreStatus(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.requireAdmin(w, r); !ok {
		return
	}
	writeJSON(w, http.StatusOK, s.restoreView())
}

// handleAdminRestore: POST /api/admin/backups/{name}/restore {"confirm":"СЭРГЭЭХ"} — сэргээлтийг ард эхлүүлнэ (202).
// 400 — баталгаажуулах үг буруу, нөөц буруу/бүрэн бус/хоосон; 404 — нөөц алга; 409 — сэргээлт эсвэл нөөшлөлт явагдаж
// байна (өөр хуулбар дээр ч); 501 — санах ойн store.
func (s *Server) handleAdminRestore(w http.ResponseWriter, r *http.Request) {
	u, ok := s.requireAdmin(w, r)
	if !ok {
		return
	}
	if s.files == nil {
		writeErr(w, http.StatusInternalServerError, "файлын сан тохируулаагүй байна")
		return
	}
	rp, ok := s.store.(store.DBReplacer)
	if !ok {
		writeErr(w, http.StatusNotImplemented, "Сэргээлт зөвхөн ClickHouse сан дээр боломжтой (туршилтын санах ойн горимд биш)")
		return
	}
	var in struct {
		Confirm string `json:"confirm"`
	}
	if !decode(w, r, &in) {
		return
	}
	if strings.TrimSpace(in.Confirm) != restoreConfirmText {
		writeErr(w, http.StatusBadRequest, "Баталгаажуулахын тулд «"+restoreConfirmText+"» гэж бичнэ үү")
		return
	}
	name := r.PathValue("name")
	path, err := s.files.BackupPath(name)
	if err != nil {
		writeErr(w, http.StatusNotFound, "нөөц хувилбар олдсонгүй")
		return
	}
	if fi, err := os.Stat(path); err != nil || !fi.Mode().IsRegular() {
		writeErr(w, http.StatusNotFound, "нөөц хувилбар олдсонгүй")
		return
	}
	bm, err := files.InspectBackup(path)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "Нөөц файл буруу: "+err.Error())
		return
	}
	if !bm.Complete {
		writeErr(w, http.StatusBadRequest, "Энэ нөөц бүрэн бус (_errors.txt-тэй) — зарим хүснэгтийн өгөгдөл дутуу тул бүрэн солих сэргээлт хийхгүй. Бүрэн нөөц сонгоно уу.")
		return
	}
	if bm.Rows == 0 {
		writeErr(w, http.StatusBadRequest, "Нөөцөд нэг ч мөр алга — сэргээвэл бүх өгөгдөл устах тул татгалзав")
		return
	}
	// Нэг зэрэг нэг л ажил: эхлээд процесс дотор захиална, дараа нь нөөшлөлтийн ба бүх хуулбарын түгжээ.
	s.rjob.mu.Lock()
	if s.rjob.running {
		s.rjob.mu.Unlock()
		writeErr(w, http.StatusConflict, "Сэргээлт аль хэдийн явагдаж байна — дуусахыг хүлээнэ үү")
		return
	}
	s.rjob.running = true
	s.rjob.mu.Unlock()
	release := func() {
		s.rjob.mu.Lock()
		s.rjob.running = false
		s.rjob.mu.Unlock()
	}
	if !s.backupMu.TryLock() {
		release()
		writeErr(w, http.StatusConflict, "Нөөшлөлт явагдаж байна — дуусахыг хүлээгээд дахин оролдоно уу")
		return
	}
	lctx, cancel := context.WithTimeout(r.Context(), restoreLockWait)
	unlock, err := rp.LockReplace(lctx)
	cancel()
	if err != nil {
		s.backupMu.Unlock()
		release()
		writeErr(w, http.StatusConflict, "Өөр серверийн хуулбар дээр сэргээлт явагдаж байна — түр хүлээнэ үү")
		return
	}
	now := time.Now()
	ip := s.clientIP(r)
	s.setRestore(func(st *files.RestoreStatus) {
		*st = files.RestoreStatus{ID: now.Format("20060102-150405"), State: files.RestoreValidating, Backup: name,
			TablesTotal: len(bm.Tables), RowsTotal: bm.Rows, StartedAt: &now, Admin: u.Email,
			Message: "Нөөц файлыг шалгаж байна (сайт хэвийн ажиллаж байна)…"}
	}, true)
	s.log.Warn("хянагч өгөгдлийн санг нөөцөөс сэргээж эхэллээ", "admin", u.Email, "ip", ip, "backup", name, "rows", bm.Rows, "tables", len(bm.Tables))
	go s.runRestore(restoreArgs{rp: rp, unlock: unlock, name: name, path: path, admin: u.Email, ip: ip})
	writeJSON(w, http.StatusAccepted, s.restoreView())
}

// runRestore — сэргээлтийн ажил (дээрх 1–5 алхам). backupMu, LockReplace-ийг дуудагч авсан; энд чөлөөлнө.
func (s *Server) runRestore(a restoreArgs) {
	ctx, cancel := context.WithTimeout(context.Background(), restoreJobTimeout)
	defer cancel()
	defer func() {
		a.unlock()
		s.backupMu.Unlock()
		s.rjob.mu.Lock()
		s.rjob.running = false
		s.rjob.mu.Unlock()
	}()
	// Өмнөх сэргээлтийн буцаалт бүтэлгүйтсэн (тэмдэг үлдсэн, засварын горим асаалттай) — сан эвдэрсэн байж болзошгүй:
	// шинэ safety backup авахгүй (эвдэрсэн санг хадгалах нь утгагүй), анхны safety-г хэвээр ашиглана.
	recov, _ := s.files.ReadRestoreMarker()
	if recov != nil && recov.Kind != files.MarkerReplace {
		recov = nil
	}
	keepMaint := recov != nil // сан эвдэрсэн хэвээр бол горимоос гарахгүй
	entered := false
	resume := func() {}
	defer func() {
		if v := recover(); v != nil {
			s.log.Error("сэргээлтийн ажил panic", "err", v, "stack", string(debug.Stack()))
			if m, err := s.files.ReadRestoreMarker(); err == nil && m.Kind == files.MarkerReplace {
				keepMaint = true // сан өөрчлөгдөж эхэлсэн байж болзошгүй
			}
			s.finishRestore(files.RestoreFailed, "Сэргээлтийн үед системийн алдаа гарлаа — серверийн логийг шалгана уу", "")
		}
		resume()
		if entered && !keepMaint {
			s.exitMaintenance()
		}
	}()
	unchanged := "Өгөгдлийн сан өөрчлөгдөөгүй."
	if recov != nil {
		unchanged = "Өмнөх сэргээлтийн буцаалт бүтэлгүйтсэн тул сайт засварын горимд хэвээр."
	}

	// 1. Гүн шалгалт (сайт хэвийн ажиллаж байхад).
	if _, err := files.VerifyBackupData(ctx, a.path, func(t string, done, total int) {
		s.setRestore(func(st *files.RestoreStatus) { st.Table, st.TablesDone, st.TablesTotal = t, done, total }, false)
	}); err != nil {
		s.log.Warn("сэргээх нөөц шалгалтад тэнцсэнгүй", "backup", a.name, "err", err)
		s.finishRestore(files.RestoreFailed, "Нөөц файл шалгалтад тэнцсэнгүй: "+errText(err)+". "+unchanged, "")
		return
	}

	// 2. Засварын горим, идэвхтэй хүсэлт ба ард ажиллах давталтыг зогсоох.
	s.setRestore(func(st *files.RestoreStatus) {
		st.State, st.Table, st.TablesDone, st.Message = files.RestoreBackup, "", 0, "Засварын горимд шилжиж, идэвхтэй хүсэлтүүдийг дуусгаж байна…"
	}, true)
	s.enterMaintenance()
	entered = true
	if err := s.waitDrain(ctx); err != nil {
		s.log.Warn("сэргээлт цуцлагдлаа: идэвхтэй хүсэлт дуусахгүй байна", "err", err)
		s.finishRestore(files.RestoreFailed, "Идэвхтэй хүсэлтүүд дуусахгүй байна ("+err.Error()+") — сэргээлтийг цуцаллаа. "+unchanged, "")
		return
	}
	r, err := s.pauseBackground(ctx)
	if err != nil {
		s.finishRestore(files.RestoreFailed, "Ард ажиллаж буй ажил дуусахгүй байна — сэргээлтийг цуцаллаа. "+unchanged, "")
		return
	}
	resume = r
	s.flushPending(ctx, a.rp)

	// 3. Safety backup.
	safety := ""
	if recov != nil {
		safety = recov.Safety
		s.log.Warn("өмнөх сэргээлтийн буцаалт бүтэлгүйтсэн — шинэ safety backup авахгүй, анхныхыг ашиглана", "safety", safety)
	} else {
		s.restoreState(files.RestoreBackup, "Одоогийн сангийн safety backup авч байна…")
		info, err := s.runBackupLocked(ctx, files.BackupKindPreRestore)
		switch {
		case errors.Is(err, errBackupEmptyDB):
			s.log.Info("сэргээлт: одоогийн сан хоосон — safety backup шаардлагагүй")
		case err != nil:
			s.log.Error("сэргээлт цуцлагдлаа: safety backup үүсгэж чадсангүй", "err", err)
			s.finishRestore(files.RestoreFailed, "Одоогийн сангийн safety backup үүсгэж чадсангүй ("+errText(err)+") — сэргээлтийг цуцаллаа. "+unchanged, "")
			return
		default:
			safety = info.Name
			s.log.Info("сэргээлт: safety backup үүслээ", "name", info.Name, "size", info.Size)
		}
	}
	s.setRestore(func(st *files.RestoreStatus) { st.Safety = safety }, true)

	// 4. Тэмдэг (TRUNCATE-ээс өмнө дискэнд заавал байх ёстой).
	if err := s.files.WriteRestoreMarker(files.RestoreMarker{Kind: files.MarkerReplace, Target: a.name, Safety: safety,
		StartedAt: time.Now(), By: a.admin}); err != nil {
		s.log.Error("сэргээлт цуцлагдлаа: тэмдэг бичиж чадсангүй", "err", err)
		s.finishRestore(files.RestoreFailed, "Сэргээлтийн тэмдэг бичиж чадсангүй — сэргээлтийг цуцаллаа. "+unchanged, "")
		return
	}

	// 5. Солих.
	s.restoreState(files.RestoreRestoring, "")
	progress := s.restoreProgress()
	res, err := a.rp.Replace(ctx, a.path, progress)
	if err == nil {
		err = mismatchErr(res)
	}
	if err != nil {
		if errors.Is(err, store.ErrReplaceUnchanged) && recov == nil {
			if cerr := s.files.ClearRestoreMarker(); cerr != nil {
				s.log.Warn("сэргээлтийн тэмдгийг устгаж чадсангүй", "err", cerr)
			}
			s.log.Warn("сэргээлт эхэлж чадсангүй (сан өөрчлөгдөөгүй)", "backup", a.name, "err", err)
			s.finishRestore(files.RestoreFailed, "Сэргээлт эхэлж чадсангүй: "+errText(err)+". "+unchanged, "")
			return
		}
		keepMaint = !s.rollbackRestore(a, safety, err, progress)
		return
	}

	// 6. Амжилт.
	if err := s.files.ClearRestoreMarker(); err != nil {
		s.log.Error("сэргээлт амжилттай ч тэмдгийг устгаж чадсангүй — дараагийн асалт эхлэхгүй; файлыг гараар устгана уу",
			"file", s.files.RestoreMarkerPath(), "err", err)
	}
	s.resetCaches()
	keepMaint = false
	perTable := make(map[string]uint64, len(res.Tables))
	for _, t := range res.Tables {
		perTable[t.Name] = t.Rows
	}
	s.log.Warn("АУДИТ: өгөгдлийн санг нөөцөөс бүрэн сэргээв", "admin", a.admin, "ip", a.ip, "backup", a.name,
		"safety", safety, "rows", res.Rows, "tables", perTable, "skipped", res.Skipped, "missing", res.Missing,
		"duration", res.Duration.Round(time.Millisecond).String())
	msg := fmt.Sprintf("%s-аас %d хүснэгт, %d мөр сэргээлээ.", a.name, len(res.Tables), res.Rows)
	if safety != "" {
		msg += " Сэргээлтийн өмнөх байдал: " + safety + "."
	}
	if len(res.Skipped) > 0 {
		msg += " Одоогийн санд байхгүй тул алгассан хүснэгт: " + strings.Join(res.Skipped, ", ") + "."
	}
	if len(res.Missing) > 0 {
		msg += " Нөөцөд байхгүй тул хоосон үлдсэн хүснэгт: " + strings.Join(res.Missing, ", ") + "."
	}
	msg += " Шинэ нөөц хувилбар үүсгэхийг зөвлөж байна."
	s.setRestore(func(st *files.RestoreStatus) {
		st.Rows, st.TablesDone = res.Rows, len(res.Tables)
	}, false)
	s.finishRestore(files.RestoreDone, "", msg)
}

// restoreProgress — store.Replace-ийн явцыг төлөвт буулгана (дискэнд бичихгүй).
func (s *Server) restoreProgress() func(store.RestoreProgress) {
	return func(p store.RestoreProgress) {
		s.setRestore(func(st *files.RestoreStatus) {
			if p.Phase == "truncate" {
				st.Table, st.TablesDone, st.Rows, st.Message = "", 0, 0, "Хүснэгтүүдийг цэвэрлэж байна…"
				return
			}
			st.Table, st.TablesDone, st.TablesTotal, st.Rows, st.Message = p.Table, p.TablesDone, p.TablesTotal, p.Rows, ""
		}, false)
	}
}

// rollbackRestore — сэргээлт бүтэлгүйтсэн: safety backup-аас (сэргээлтийн өмнө сан хоосон байсан бол TRUNCATE) буцаана.
// Амжилттай бол тэмдгийг устгаж true; бүтэлгүйтвэл тэмдэг, засварын горим үлдэж false.
func (s *Server) rollbackRestore(a restoreArgs, safety string, cause error, progress func(store.RestoreProgress)) bool {
	s.log.Error("сэргээлт бүтэлгүйтэв — сэргээлтийн өмнөх байдал руу буцааж байна", "backup", a.name, "safety", safety, "err", cause)
	s.setRestore(func(st *files.RestoreStatus) {
		st.State, st.Error, st.Message = files.RestoreRollback, "Сэргээлт бүтэлгүйтэв: "+errText(cause), "Сэргээлтийн өмнөх байдал руу буцааж байна…"
	}, true)
	// Ажлын контекст хугацаа дууссан байж болох тул шинэ контекст.
	ctx, cancel := context.WithTimeout(context.Background(), restoreJobTimeout)
	defer cancel()
	var err error
	safetyPath := ""
	if safety != "" {
		safetyPath = filepath.Join(s.files.BackupsDir(), safety)
		var res *store.RestoreResult
		if res, err = a.rp.Replace(ctx, safetyPath, progress); err == nil {
			err = mismatchErr(res)
		}
	} else {
		err = a.rp.TruncateAll(ctx)
	}
	if err != nil {
		howto := "серверт RESTORE_FROM=" + safetyPath + " тохируулж service-ийг дахин эхлүүлнэ үү, эсвэл энэ самбараас " + safety + "-г дахин сэргээж оролдоно уу"
		if safety == "" {
			howto = "сэргээлтийн өмнө сан хоосон байсан: энэ самбараас нөөцийг дахин сэргээж оролдох, эсвэл серверт RESTORE_FROM=" + a.path + " тохируулж service-ийг дахин эхлүүлнэ үү"
		}
		s.log.Error("!!! СЭРГЭЭЛТИЙН БУЦААЛТ Ч БҮТЭЛГҮЙТЭВ — өгөгдлийн сан хагас сэргээгдсэн байж болзошгүй; сайт ЗАСВАРЫН ГОРИМД үлдлээ",
			"backup", a.name, "safety", safetyPath, "cause", cause, "err", err, "marker", s.files.RestoreMarkerPath(), "howto", howto)
		s.finishRestore(files.RestoreFailed, "Сэргээлт бүтэлгүйтэв ("+errText(cause)+"), буцаалт ч бүтэлгүйтэв ("+errText(err)+
			"). Сайт засварын горимд үлдлээ — "+howto+".", "")
		return false
	}
	if cerr := s.files.ClearRestoreMarker(); cerr != nil {
		s.log.Error("буцаалт амжилттай ч тэмдгийг устгаж чадсангүй — дараагийн асалт эхлэхгүй; файлыг гараар устгана уу",
			"file", s.files.RestoreMarkerPath(), "err", cerr)
	}
	s.resetCaches()
	back := "Өгөгдлийн санг сэргээлтийн өмнөх байдал руу буцаалаа (" + safety + ")."
	if safety == "" {
		back = "Сэргээлтийн өмнө сан хоосон байсан тул бүх хүснэгтийг хоосолж буцаалаа."
	}
	s.log.Warn("АУДИТ: сэргээлт бүтэлгүйтэж буцаав", "admin", a.admin, "ip", a.ip, "backup", a.name, "safety", safety, "cause", cause)
	s.finishRestore(files.RestoreFailed, "Сэргээлт бүтэлгүйтэв: "+errText(cause)+". "+back, "")
	return true
}

// flushPending — санах ойд хуримтлагдсан бичилтийг (хандалт, үзэлт, самбар, сесс) safety backup-аас өмнө сан руу бичнэ.
func (s *Server) flushPending(ctx context.Context, rp store.DBReplacer) {
	s.flushHits(ctx)
	s.flushViews(ctx)
	fctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	s.flushBoards(fctx, true)
	cancel()
	rp.FlushBuffers(ctx)
}

// mismatchErr — оруулсан мөрийн тоо manifest-тай зөрвөл алдаа (бүрэн солих үед өгөгдөл дутуу орсон гэсэн үг).
func mismatchErr(res *store.RestoreResult) error {
	if res == nil || len(res.Mismatches) == 0 {
		return nil
	}
	m := res.Mismatches[0]
	return fmt.Errorf("%s хүснэгтийн мөрийн тоо manifest-тай зөрлөө (хүлээсэн %d, оруулсан %d; нийт %d хүснэгтэд зөрүүтэй)",
		m.Table, m.Expected, m.Restored, len(res.Mismatches))
}

// errText — алдааны текстийг төлөвт харуулахад тохиромжтой урттай болгоно.
func errText(err error) string {
	s := err.Error()
	if utf8.RuneCountInString(s) > 600 {
		s = string([]rune(s)[:600]) + "…"
	}
	return s
}

// handleAdminBackupUpload: POST /api/admin/backups/upload (multipart, "file" талбарт нэг ZIP) — шалгаж хадгална (201).
// 400 — бүтэц буруу (manifest, файлын нэр, zip bomb, бүрэн бус), 413 — хэт том.
func (s *Server) handleAdminBackupUpload(w http.ResponseWriter, r *http.Request) {
	u, ok := s.requireAdmin(w, r)
	if !ok {
		return
	}
	if s.files == nil {
		writeErr(w, http.StatusInternalServerError, "файлын сан тохируулаагүй байна")
		return
	}
	limit := s.uploadMax()
	tooBig := fmt.Sprintf("Файл хэт том байна — дээд хэмжээ %s", humanBytes(limit))
	if r.ContentLength > limit+1<<20 {
		writeErr(w, http.StatusRequestEntityTooLarge, tooBig)
		return
	}
	rc := http.NewResponseController(w)
	_ = rc.SetReadDeadline(time.Now().Add(2 * time.Hour))
	_ = rc.SetWriteDeadline(time.Now().Add(2 * time.Hour))
	r.Body = http.MaxBytesReader(w, r.Body, limit+1<<20)
	mr, err := r.MultipartReader()
	if err != nil {
		writeErr(w, http.StatusBadRequest, "multipart/form-data хэлбэрээр илгээнэ үү")
		return
	}
	var info files.BackupInfo
	var bm files.BackupManifest
	got := false
	fail := func(status int, msg string) {
		if got {
			_ = s.files.DeleteBackup(info.Name)
		}
		writeErr(w, status, msg)
	}
	for {
		part, err := mr.NextPart()
		if err == io.EOF {
			break
		}
		if err != nil {
			var mbe *http.MaxBytesError
			if errors.As(err, &mbe) {
				fail(http.StatusRequestEntityTooLarge, tooBig)
				return
			}
			fail(http.StatusBadRequest, "multipart өгөгдөл буруу байна")
			return
		}
		if part.FileName() == "" {
			_ = part.Close()
			continue
		}
		if got || part.FormName() != "file" {
			_ = part.Close()
			fail(http.StatusBadRequest, `Зөвхөн нэг файлыг "file" талбарт илгээнэ үү`)
			return
		}
		info, bm, err = s.files.ImportBackup(part, limit)
		_ = part.Close()
		if err != nil {
			var mbe *http.MaxBytesError
			switch {
			case errors.As(err, &mbe), errors.Is(err, files.ErrTooLarge):
				writeErr(w, http.StatusRequestEntityTooLarge, tooBig)
			case errors.Is(err, files.ErrBadBackup):
				writeErr(w, http.StatusBadRequest, "Нөөц файл буруу: "+err.Error())
			default:
				s.log.Error("backup хуулах", "err", err)
				writeErr(w, http.StatusInternalServerError, "файл хадгалахад алдаа гарлаа — дахин оролдоно уу")
			}
			return
		}
		got = true
	}
	if !got {
		writeErr(w, http.StatusBadRequest, `"file" талбарт ZIP файл олдсонгүй`)
		return
	}
	s.log.Info("backup хуулав", "admin", u.Email, "ip", s.clientIP(r), "name", info.Name, "size", info.Size,
		"tables", len(bm.Tables), "rows", bm.Rows, "created_at", bm.CreatedAt)
	writeJSON(w, http.StatusCreated, map[string]any{
		"name": info.Name, "kind": info.Kind, "size": info.Size, "created_at": info.CreatedAt,
		"backup_created_at": bm.CreatedAt, "tables": len(bm.Tables), "rows": bm.Rows,
	})
}

// humanBytes — «2 GB» маягийн товч хэмжээ.
func humanBytes(n int64) string {
	switch {
	case n >= 1<<30 && n%(1<<30) == 0:
		return fmt.Sprintf("%d GB", n>>30)
	case n >= 1<<20:
		return fmt.Sprintf("%d MB", n>>20)
	case n >= 1<<10:
		return fmt.Sprintf("%d KB", n>>10)
	}
	return fmt.Sprintf("%d B", n)
}
