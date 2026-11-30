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

// restoreMarkerName — сэргээлт эхлэхэд <backups>/-д үлдээж, амжилттай дуусахад устгах тэмдэг. Процесс сэргээлтийн
// дундуур унавал (тог тасрах, kill) эсвэл TRUNCATE rollback амжилтгүй болбол дараагийн асалтад хагас сэргээсэн
// санг «хоосон биш» гэж чимээгүй ажиллуулахаас сэргийлнэ.
const restoreMarkerName = "restore.inprogress"

// autoRestore — «сан алга бол backup-аас сэргээгээд ажиллах»: ClickHouse сан бүрэн хоосон бол хамгийн сүүлийн бүрэн
// нөөц хувилбарыг (<STORAGE_DIR>/backups) эсвэл RESTORE_FROM-д заасан ZIP-ийг сэргээгээд хэвийн эхэлнэ.
//   - BACKUP_AUTO_RESTORE=0 (false) — унтраана (анхдагч: асаалттай).
//   - Санах ойн store (DBRestorer биш) — юу ч хийхгүй.
//   - Сан хоосон биш — юу ч хийхгүй (байгаа өгөгдлийг хэзээ ч дарж бичихгүй).
//   - Сэргээх backup алга — хоосноор эхэлнэ (шинэ суулгалт).
//   - Автоматаар зөвхөн бүрэн (_errors.txt-гүй) backup-ийг сэргээнэ; бүрэн бусыг зөвхөн RESTORE_FROM-оор.
//   - Сэргээлт амжилтгүй — алдаа буцааж service-ийг эхлүүлэхгүй: хоосон сан чимээгүй ажиллаж эхлэх ёсгүй.
//   - Өмнөх сэргээлт тасарсан (restore.inprogress үлдсэн): сан хоосон бол дахин сэргээнэ, хоосон биш бол эхлэхгүй.
func autoRestore(ctx context.Context, log *slog.Logger, st store.Store, fstore *files.Store) error {
	r, ok := st.(store.DBRestorer)
	if !ok || !envOn("BACKUP_AUTO_RESTORE") {
		return nil
	}
	marker, interrupted := "", false
	if fstore != nil {
		marker = filepath.Join(fstore.BackupsDir(), restoreMarkerName)
		_, err := os.Stat(marker)
		interrupted = err == nil
	}
	clearMarker := func() {
		if marker == "" {
			return
		}
		if err := os.Remove(marker); err != nil && !os.IsNotExist(err) {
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
	if marker != "" {
		err := os.MkdirAll(filepath.Dir(marker), 0o750)
		if err == nil {
			err = os.WriteFile(marker, []byte(path+"\n"+time.Now().Format(time.RFC3339)+"\n"), 0o600)
		}
		if err != nil {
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
