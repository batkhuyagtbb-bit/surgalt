package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"surgalt/internal/files"
	"surgalt/internal/store"
)

// restoreTimeout — эхлэх үеийн автомат сэргээлтийн дээд хугацаа (том сан ч багтана; ClickHouse гацвал үүрд хүлээхгүй).
const restoreTimeout = time.Hour

// replaceTimeout — тасарсан хянагчийн сэргээлтийг эхлэх үед засах (бүрэн солих) дээд хугацаа — самбарын ажилтай ижил.
const replaceTimeout = 6 * time.Hour

// restoreMarkerName — сэргээлт эхлэхэд <backups>/-д үлдээж, амжилттай дуусахад устгах тэмдэг. Процесс сэргээлтийн
// дундуур унавал (тог тасрах, kill) эсвэл TRUNCATE rollback амжилтгүй болбол дараагийн асалтад хагас сэргээсэн
// санг «хоосон биш» гэж чимээгүй ажиллуулахаас сэргийлнэ. Хянагчийн «бүрэн солих» сэргээлт (httpapi) ч ижил тэмдгийг
// kind=replace-аар бичнэ — resumeReplace.
const restoreMarkerName = files.RestoreMarkerName

// autoRestore — «сан алга бол backup-аас сэргээгээд ажиллах»: ClickHouse сан бүрэн хоосон бол хамгийн сүүлийн бүрэн
// нөөц хувилбарыг (<STORAGE_DIR>/backups) эсвэл RESTORE_FROM-д заасан ZIP-ийг сэргээгээд хэвийн эхэлнэ.
//   - BACKUP_AUTO_RESTORE=0 (false) — унтраана (анхдагч: асаалттай).
//   - Санах ойн store (DBRestorer биш) — юу ч хийхгүй.
//   - Сан хоосон биш — юу ч хийхгүй (байгаа өгөгдлийг хэзээ ч дарж бичихгүй).
//   - Сэргээх backup алга — хоосноор эхэлнэ (шинэ суулгалт).
//   - Автоматаар зөвхөн бүрэн (_errors.txt-гүй) backup-ийг сэргээнэ; бүрэн бусыг зөвхөн RESTORE_FROM-оор.
//   - Сэргээлт амжилтгүй — алдаа буцааж service-ийг эхлүүлэхгүй: хоосон сан чимээгүй ажиллаж эхлэх ёсгүй.
//   - Өмнөх сэргээлт тасарсан (restore.inprogress үлдсэн): сан хоосон бол дахин сэргээнэ, хоосон биш бол эхлэхгүй.
//   - Хянагчийн «бүрэн солих» сэргээлт тасарсан (kind=replace) — BACKUP_AUTO_RESTORE-оос үл хамааран resumeReplace.
func autoRestore(ctx context.Context, log *slog.Logger, st store.Store, fstore *files.Store) error {
	if fstore != nil {
		if m, err := fstore.ReadRestoreMarker(); err == nil && m.Kind == files.MarkerReplace {
			return resumeReplace(ctx, log, st, fstore, m)
		}
	}
	r, ok := st.(store.DBRestorer)
	if !ok || !envOn("BACKUP_AUTO_RESTORE") {
		return nil
	}
	marker, interrupted := "", false
	if fstore != nil {
		marker = fstore.RestoreMarkerPath()
		_, err := os.Stat(marker)
		interrupted = err == nil
	}
	clearMarker := func() {
		if fstore == nil {
			return
		}
		if err := fstore.ClearRestoreMarker(); err != nil {
			log.Warn("сэргээлтийн тэмдгийг устгаж чадсангүй", "file", marker, "err", err)
		}
	}
	ectx, cancel := context.WithTimeout(ctx, 30*time.Second)
	empty, err := r.DBEmpty(ectx)
	cancel()
	if err != nil {
		if interrupted {
			return fmt.Errorf("өмнөх автомат сэргээлт дундуур тасарсан (%s), сан хоосон эсэхийг ч шалгаж чадсангүй: %w", marker, err)
		}
		// Энэ шалгалт сервис асах БҮРТ ажилладаг тул алдаа нь хэвийн (өгөгдөлтэй) production-ийг асаахгүй байх ёсгүй.
		// Сан холбогдож, хүснэгтүүд нь (ensureSchema) үүссэн тул бодитоор хоосон байх магадлал маш бага — сэргээлтгүй үргэлжилнэ.
		log.Error("өгөгдлийн сан хоосон эсэхийг шалгаж чадсангүй — автомат сэргээлтгүй үргэлжилнэ", "err", err)
		return nil
	}
	from := strings.TrimSpace(os.Getenv("RESTORE_FROM"))
	if !empty {
		if interrupted {
			return fmt.Errorf("өмнөх автомат сэргээлт дундуур тасарсан — сан хагас сэргээгдсэн байж болзошгүй тул эхлэхгүй. "+
				"Сангаа шалгаж (бүх хүснэгтийг хоосолбол дахин сэргээнэ), дараа нь %s файлыг устгана уу", marker)
		}
		if from != "" {
			log.Info("RESTORE_FROM тохируулсан ч өгөгдлийн сан хоосон биш — сэргээлтгүй үргэлжилнэ", "file", from)
		}
		return nil
	}

	var path string
	var size int64
	var complete bool
	if from != "" {
		// Операторын заасан файл: ямар ч нэртэй байж болно, гэхдээ уншигддаг ZIP + manifest.json байх ёстой.
		fi, err := os.Stat(from)
		if err != nil {
			return fmt.Errorf("RESTORE_FROM: %w", err)
		}
		if !fi.Mode().IsRegular() {
			return fmt.Errorf("RESTORE_FROM: %s нь файл биш", from)
		}
		chk, err := files.CheckBackupFile(from)
		if err != nil {
			return fmt.Errorf("RESTORE_FROM: %s: %w", from, err)
		}
		path, size, complete = from, fi.Size(), chk.Complete
	} else {
		if fstore == nil {
			return nil
		}
		p, info, c, err := fstore.RestoreCandidate()
		if errors.Is(err, files.ErrNoBackup) {
			log.Info("өгөгдлийн сан хоосон, сэргээх backup алга — хоосноор эхэлнэ", "dir", fstore.BackupsDir())
			clearMarker() // сан хоосон тул хагас сэргээлт үлдээгүй
			return nil
		}
		if err != nil {
			return fmt.Errorf("сэргээх backup хайхад: %w", err)
		}
		if !c {
			return fmt.Errorf("зөвхөн бүрэн бус backup олдлоо (%s, _errors.txt-тэй) — автоматаар сэргээхгүй. "+
				"Энэ файлаар сэргээх бол RESTORE_FROM-д зааж өгнө үү; хоосноор эхлүүлэх бол BACKUP_AUTO_RESTORE=0", p)
		}
		path, size, complete = p, info.Size, c
	}

	log.Warn("өгөгдлийн сан хоосон — backup-аас сэргээж байна", "file", path, "size", size, "complete", complete)
	if !complete {
		log.Warn("сонгосон backup бүрэн бус (_errors.txt-тэй) — зарим хүснэгт дутуу сэргэж магадгүй", "file", path)
	}
	if fstore != nil {
		if err := fstore.WriteRestoreMarker(files.RestoreMarker{Kind: files.MarkerAuto, Target: path, StartedAt: time.Now()}); err != nil {
			return fmt.Errorf("сэргээлтийн тэмдэг бичиж чадсангүй (%s): %w", marker, err)
		}
	}
	rctx, cancel := context.WithTimeout(ctx, restoreTimeout)
	defer cancel()
	res, err := r.Restore(rctx, path)
	if errors.Is(err, store.ErrRestoreNotEmpty) {
		// Олон хуулбар зэрэг эхлэхэд нөгөө нь түрүүлж сэргээсэн — хэвийн (энэ процесс юу ч оруулаагүй).
		clearMarker()
		log.Info("өгөгдлийн сан аль хэдийн хоосон биш болсон (өөр хуулбар сэргээсэн байж магадгүй) — сэргээлтгүй үргэлжилнэ")
		return nil
	}
	if err != nil {
		// Тэмдэг үлдэнэ: rollback амжилттай бол сан дахин хоосон → дараагийн асалт дахин оролдоно; амжилтгүй бол
		// хагас сантай асахаас хамгаална.
		log.Error("backup-аас сэргээж чадсангүй — service эхлэхгүй", "file", path, "err", err)
		return fmt.Errorf("backup-аас сэргээх (%s): %w", path, err)
	}
	// Сан алдагдаж нөөцөөс сэргэсэн: нөөцөөс хойш шилжүүлсэн татах хүсэлт дахин «хүлээгдэж буй» болсон байж болзошгүй.
	if fstore != nil {
		holdAfterRestore(log, fstore, path, "", "Хоосон санг эхлэх үед нөөцөөс автоматаар сэргээв", nil)
	}
	clearMarker()
	perTable := make(map[string]uint64, len(res.Tables))
	for _, t := range res.Tables {
		perTable[t.Name] = t.Rows
	}
	log.Info("backup-аас сэргээлээ", "file", path, "backup_created_at", res.CreatedAt, "source_db", res.Source,
		"rows", res.Rows, "tables", perTable, "duration", res.Duration.Round(time.Millisecond).String(),
		"skipped", res.Skipped, "missing", res.Missing)
	if len(res.Mismatches) > 0 {
		log.Warn("сэргээсэн мөрийн тоо manifest-тай зөрлөө", "mismatches", res.Mismatches)
	}
	if len(res.Errors) > 0 {
		log.Warn("backup үүсгэх үед алдаатай байсан хүснэгтүүд", "errors", res.Errors)
	}
	return nil
}

// resumeReplace — хянагчийн «бүрэн солих» сэргээлт (httpapi/restore.go) дундуур тасарсан: процесс унасан эсвэл буцаалт
// (rollback) ч амжилтгүй болсон. Сан хагас сэргээгдсэн байж болзошгүй тул хэзээ ч чимээгүй ажиллахгүй:
//   - RESTORE_FROM тохируулсан — оператор файлаа сонгосон: бүх хүснэгтийг цэвэрлэж тэр файлаас ачаална (Replace),
//     амжилттай бол тэмдгийг устгаад хэвийн эхэлнэ.
//   - Сан хоосон (TRUNCATE-ийн дараа юу ч ороогүй) ба BACKUP_AUTO_RESTORE асаалттай — safety backup-аас (сэргээлтийн
//     өмнөх байдал) буцаана; safety алга (сэргээлтийн өмнө сан хоосон байсан) бол хоосноор эхэлнэ.
//   - Бусад тохиолдолд эхлэхгүй — логт оператор юу хийхийг (RESTORE_FROM=<safety backup>) тодорхой бичнэ.
//   - Санах ойн store (DBReplacer биш) үргэлж хоосон эхэлдэг — тэмдгийг устгаад үргэлжилнэ.
func resumeReplace(ctx context.Context, log *slog.Logger, st store.Store, fstore *files.Store, m *files.RestoreMarker) error {
	rp, ok := st.(store.DBReplacer)
	if !ok {
		log.Warn("хянагчийн сэргээлтийн тэмдэг үлдсэн ч санах ойн store — тэмдгийг устгаад үргэлжилнэ", "file", fstore.RestoreMarkerPath())
		if err := fstore.ClearRestoreMarker(); err != nil {
			log.Warn("сэргээлтийн тэмдгийг устгаж чадсангүй", "err", err)
		}
		return nil
	}
	dir := fstore.BackupsDir()
	targetPath, safetyPath := filepath.Join(dir, m.Target), ""
	if m.Safety != "" {
		safetyPath = filepath.Join(dir, m.Safety)
	}
	howto := fmt.Sprintf("Сэргээлтийн өмнөх байдал руу буцаах бол RESTORE_FROM=%s тохируулж service-ийг дахин эхлүүлнэ үү "+
		"(бүх хүснэгтийг цэвэрлээд тэр файлаас ачаална); зорьсон нөөцийг дахин ачаалах бол RESTORE_FROM=%s. "+
		"Амжилттай эхэлсний дараа RESTORE_FROM-ийг арилгана уу", safetyPath, targetPath)
	if safetyPath == "" {
		howto = fmt.Sprintf("Сэргээлтийн өмнө сан хоосон байсан (safety backup алга): зорьсон нөөцийг дахин ачаалах бол "+
			"RESTORE_FROM=%s тохируулж service-ийг дахин эхлүүлнэ үү (бүх хүснэгтийг цэвэрлээд ачаална), эсвэл бүх хүснэгтийг "+
			"гараар хоослоод %s-ийг устгана уу", targetPath, fstore.RestoreMarkerPath())
	}
	if !m.Truncated {
		howto = fmt.Sprintf("TRUNCATE эхлээгүй байсан тул өгөгдлийн сан бүрэн хэвээр байх магадлалтай: сангаа шалгаад өөрчлөгдөөгүй бол "+
			"%s-ийг устгаад service-ийг дахин эхлүүлнэ үү. Эсвэл: %s", fstore.RestoreMarkerPath(), howto)
	}
	replace := func(path, why string) error {
		log.Warn(why, "file", path, "target", m.Target, "safety", m.Safety)
		rctx, cancel := context.WithTimeout(ctx, replaceTimeout)
		defer cancel()
		res, err := rp.Replace(rctx, path, nil)
		if err != nil {
			log.Error("тасарсан хянагчийн сэргээлтийг засаж чадсангүй — service эхлэхгүй", "file", path, "err", err)
			return fmt.Errorf("%s-аас сэргээж чадсангүй: %w. %s", path, err, howto)
		}
		// Сэргээлтийн өмнөх safety-ээс өөр файл ачаалсан бол төлөв хуучирсан: шилжүүлгийг зогсоож, нэвтрэлтийг хүчингүй болгоно.
		if !sameFile(path, safetyPath) {
			var diff *files.PaymentDiff
			if safetyPath != "" {
				if d, err := files.ComparePayments(ctx, safetyPath, path); err == nil {
					diff = d
				} else {
					log.Warn("төлбөрийн зөрүүг тооцож чадсангүй", "err", err)
				}
			}
			holdAfterRestore(log, fstore, path, m.Safety, "Сервер эхлэхдээ RESTORE_FROM-оор сэргээв", diff)
		}
		if err := fstore.ClearRestoreMarker(); err != nil {
			log.Warn("сэргээлтийн тэмдгийг устгаж чадсангүй", "err", err)
		}
		state, msg := files.RestoreFailed, "Сервер эхлэхдээ "+filepath.Base(path)+"-аас сэргээлээ (өмнөх сэргээлт дундуур тасарсан байсан)."
		if sameFile(path, targetPath) {
			state = files.RestoreDone
		}
		markRestoreStatus(log, fstore, state, msg)
		log.Info("тасарсан хянагчийн сэргээлтийг заслаа", "file", path, "rows", res.Rows, "skipped", res.Skipped, "missing", res.Missing)
		if len(res.Mismatches) > 0 {
			log.Warn("сэргээсэн мөрийн тоо manifest-тай зөрлөө", "mismatches", res.Mismatches)
		}
		return nil
	}
	if from := strings.TrimSpace(os.Getenv("RESTORE_FROM")); from != "" {
		fi, err := os.Stat(from)
		if err != nil {
			return fmt.Errorf("RESTORE_FROM: %w", err)
		}
		if !fi.Mode().IsRegular() {
			return fmt.Errorf("RESTORE_FROM: %s нь файл биш", from)
		}
		if _, err := files.CheckBackupFile(from); err != nil {
			return fmt.Errorf("RESTORE_FROM: %s: %w", from, err)
		}
		return replace(from, "тасарсан хянагчийн сэргээлт: RESTORE_FROM-оос бүх хүснэгтийг цэвэрлэж ачаалж байна")
	}
	if r, ok := st.(store.DBRestorer); ok && envOn("BACKUP_AUTO_RESTORE") {
		ectx, cancel := context.WithTimeout(ctx, 30*time.Second)
		empty, err := r.DBEmpty(ectx)
		cancel()
		if err == nil && empty {
			if safetyPath == "" {
				log.Warn("тасарсан хянагчийн сэргээлт: сан хоосон, сэргээлтийн өмнө ч хоосон байсан — хоосноор эхэлнэ")
				if err := fstore.ClearRestoreMarker(); err != nil {
					log.Warn("сэргээлтийн тэмдгийг устгаж чадсангүй", "err", err)
				}
				markRestoreStatus(log, fstore, files.RestoreFailed, "Сэргээлт дундуур тасарсан; сан хоосон хэвээр (сэргээлтийн өмнө ч хоосон байсан).")
				return nil
			}
			if _, err := files.CheckBackupFile(safetyPath); err != nil {
				return fmt.Errorf("тасарсан хянагчийн сэргээлт: safety backup (%s) уншигдсангүй: %w. %s", safetyPath, err, howto)
			}
			return replace(safetyPath, "тасарсан хянагчийн сэргээлт: сан хоосон — safety backup-аас (сэргээлтийн өмнөх байдал) буцааж байна")
		}
	}
	started := m.StartedAt.Format(time.RFC3339)
	log.Error("ХЯНАГЧИЙН СЭРГЭЭЛТ ДУНДУУР ТАСАРСАН — өгөгдлийн сан хагас сэргээгдсэн байж болзошгүй тул service эхлэхгүй",
		"target", targetPath, "safety", safetyPath, "started_at", started, "marker", fstore.RestoreMarkerPath(), "howto", howto)
	return fmt.Errorf("хянагчийн сэргээлт (%s, %s-д эхэлсэн) дундуур тасарсан — өгөгдлийн сан хагас сэргээгдсэн байж болзошгүй тул эхлэхгүй. %s",
		m.Target, started, howto)
}

// markRestoreStatus — хянагчийн самбарт харагдах сүүлийн сэргээлтийн төлөвийг шинэчилнэ (сервер эхлэх үеийн засвар).
func markRestoreStatus(log *slog.Logger, fstore *files.Store, state, msg string) {
	st, err := fstore.LoadRestoreStatus()
	if err != nil {
		log.Warn("сэргээлтийн төлөв унших", "err", err)
	}
	now := time.Now()
	st.State, st.Message, st.FinishedAt, st.Table = state, msg, &now, ""
	if state == files.RestoreDone {
		st.Error = ""
	}
	if err := fstore.SaveRestoreStatus(st); err != nil {
		log.Warn("сэргээлтийн төлөв хадгалах", "err", err)
	}
}

func statOrNil(p string) os.FileInfo {
	if p == "" {
		return nil
	}
	fi, err := os.Stat(p)
	if err != nil {
		return nil
	}
	return fi
}

// sameFile — хоёр зам нэг файлыг заах эсэх (аль нэг нь алга бол false).
func sameFile(a, b string) bool {
	fa, fb := statOrNil(a), statOrNil(b)
	return fa != nil && fb != nil && os.SameFile(fa, fb)
}

// holdAfterRestore — нөөцөөс сэргээсний дараа (төлөв хуучирсан): банкны шилжүүлгийг зогсоож (payout-hold.json), өмнө
// олгосон бүх нэвтрэлтийг хүчингүй болгоно (session-floor.json). httpapi эхлэхдээ хоёуланг нь уншина.
func holdAfterRestore(log *slog.Logger, fstore *files.Store, backup, safety, reason string, diff *files.PaymentDiff) {
	now := time.Now()
	if err := fstore.SavePayoutHold(files.PayoutHold{Since: now, Backup: filepath.Base(backup), Safety: safety, Reason: reason, Payments: diff}); err != nil {
		log.Error("!!! банкны шилжүүлгийн зогсолтыг бичиж чадсангүй — автомат татахыг гараар унтраана уу", "err", err)
	}
	if _, err := fstore.RaiseSessionFloor(now, reason+": "+filepath.Base(backup)); err != nil {
		log.Error("нэвтрэлтийн доод хязгаарыг бичиж чадсангүй", "err", err)
	}
	log.Warn("нөөцөөс сэргээсэн тул банкны шилжүүлэг, автомат татах түр зогссон; бүх нэвтрэлт хүчингүй — хянагч төлбөрийг тулгаад самбараас сэргээнэ",
		"backup", backup, "safety", safety)
}

// envOn — тохируулаагүй бол true; "0", "false", "off", "no" бол false.
func envOn(k string) bool {
	v := strings.TrimSpace(os.Getenv(k))
	if v == "" {
		return true
	}
	switch strings.ToLower(v) {
	case "off", "no":
		return false
	}
	b, err := strconv.ParseBool(v)
	return err != nil || b
}
