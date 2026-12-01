package httpapi

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"time"

	"surgalt/internal/files"
	"surgalt/internal/store"
)

// ---- Сэргээлтийн дараах хамгаалалт (restore.go-оос дуудагдана) ----
//   - Банкны шилжүүлгийн түр зогсолт (payout-hold.json): хуучин нөөц сэргээвэл түүнээс хойш шилжүүлсэн татах хүсэлт
//     дахин «хүлээгдэж буй» болно — хянагч банкны хуулгатай тулгаж самбараас тодорхой товчоор сэргээтэл автомат татах,
//     автомат ба гар банкны шилжүүлэг зогсоно (давхар төлбөрөөс хамгаална).
//   - Нэвтрэлтийн доод хязгаар (session-floor.json): сэргээлтээс өмнө олгосон бүх токен, хянагчийн cookie хүчингүй.
//   - Дискний сул зай, нөөцийн эргэлт (safety ба хуулсан нөөцөөс сүүлийн 3-ыг үлдээнэ).
//   - Засварын горимоос гарсны дараа хүлээгдэж буй захиалгыг QPay-ээс дахин шалгах.

const (
	diskMargin     = 1 << 30 // safety backup, хуулахад шаардах нэмэлт сул зай
	keepPreRestore = 3       // сэргээлтийн өмнөх safety backup-аас үлдээх тоо
	keepUploads    = 3       // хуулсан нөөцөөс үлдээх тоо
	recheckMax     = 500     // нэг удаа дахин шалгах захиалгын дээд тоо
)

// recheckGap — QPay руу дараалан асуух завсар (тестэд богиносгоно).
var recheckGap = 200 * time.Millisecond

// errPayoutHold — сэргээлтийн дараах зогсолтын үед банкны шилжүүлэг (handleAdminPayoutSend 409).
var errPayoutHold = errors.New("Өгөгдлийн санг нөөцөөс сэргээсэн тул автомат татах ба банкны шилжүүлэг түр зогссон. " +
	"Хянагчийн самбарын «Систем → Нөөц хувилбар» хэсэгт төлбөрүүдийг банкны хуулгатай тулгаад " +
	"«Төлбөрийг тулгасан — шилжүүлгийг сэргээх» товчийг дарна уу")

// payoutHold — идэвхтэй зогсолт (nil — үгүй). Файл уншигдахгүй бол болгоомжтойгоор зогссон гэж үзнэ; дискэнд бичиж
// чадаагүй ч энэ процесст санах ойн тэмдгээр зогсоно.
func (s *Server) payoutHold() *files.PayoutHold {
	var h *files.PayoutHold
	if s.files != nil {
		var err error
		if h, err = s.files.LoadPayoutHold(); err != nil {
			s.log.Warn("шилжүүлгийн зогсолтын файл уншигдсангүй — зогссон гэж үзнэ", "err", err)
		}
	}
	if h == nil && s.holdMem.Load() {
		h = &files.PayoutHold{Reason: "Сэргээлтийн дараах зогсолт (дискэнд бичиж чадаагүй — зөвхөн энэ процесст)"}
	}
	return h
}

func (s *Server) payoutHeld() bool { return s.payoutHold() != nil }

// setPayoutHold — зогсолтыг асаана (санах ойд ба дискэнд).
func (s *Server) setPayoutHold(h files.PayoutHold) {
	s.holdMem.Store(true)
	if s.files == nil {
		return
	}
	if err := s.files.SavePayoutHold(h); err != nil {
		s.log.Error("!!! шилжүүлгийн зогсолтыг дискэнд бичиж чадсангүй — зөвхөн энэ процесс зогсооно; дахин эхлүүлэхээс өмнө засна уу", "err", err)
	}
}

// handleAdminPayoutHoldRelease: POST /api/admin/payout-hold/release {"confirm":true} — хянагч төлбөрийг банкны
// хуулгатай тулгасныг баталж автомат татах, банкны шилжүүлгийг сэргээнэ. 409 — сэргээлт явагдаж байна.
func (s *Server) handleAdminPayoutHoldRelease(w http.ResponseWriter, r *http.Request) {
	u, ok := s.requireAdmin(w, r)
	if !ok {
		return
	}
	var in struct {
		Confirm bool `json:"confirm"`
	}
	if !decode(w, r, &in) {
		return
	}
	if !in.Confirm {
		writeErr(w, http.StatusBadRequest, "Төлбөрийг тулгасан гэдгээ баталгаажуулна уу")
		return
	}
	s.rjob.mu.Lock()
	running := s.rjob.running
	s.rjob.mu.Unlock()
	if running {
		writeErr(w, http.StatusConflict, "Сэргээлт явагдаж байна — дуусахыг хүлээнэ үү")
		return
	}
	h := s.payoutHold()
	if s.files != nil {
		if err := s.files.ClearPayoutHold(); err != nil {
			s.log.Error("шилжүүлгийн зогсолтыг арилгаж чадсангүй", "err", err)
			writeErr(w, http.StatusInternalServerError, "системд алдаа гарлаа — түр хүлээгээд дахин оролдоно уу")
			return
		}
	}
	s.holdMem.Store(false)
	if h != nil {
		s.log.Warn("АУДИТ: сэргээлтийн дараах шилжүүлгийн зогсолтыг хянагч арилгав", "admin", u.Email, "ip", s.clientIP(r),
			"since", h.Since, "backup", h.Backup, "safety", h.Safety)
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "released": h != nil})
}

// ---- нэвтрэлтийн доод хязгаар ----

// loadSessionFloor — эхлэхэд дискнээс уншина.
func (s *Server) loadSessionFloor() {
	if s.files == nil {
		return
	}
	t, err := s.files.LoadSessionFloor()
	if err != nil {
		s.log.Warn("нэвтрэлтийн доод хязгаар унших", "err", err)
	}
	if !t.IsZero() {
		s.tokenFloor.Store(t.UnixMilli())
	}
}

// raiseSessionFloor — t-ээс өмнө олгосон бүх нэвтрэлтийг хүчингүй болгоно (санах ойд шууд, дискэнд хадгална).
func (s *Server) raiseSessionFloor(t time.Time, reason string) {
	if ms := t.UnixMilli(); ms > s.tokenFloor.Load() {
		s.tokenFloor.Store(ms)
	}
	if s.files != nil {
		if _, err := s.files.RaiseSessionFloor(t, reason); err != nil {
			s.log.Error("нэвтрэлтийн доод хязгаарыг дискэнд бичиж чадсангүй — дахин эхлэхэд хуучин токен хүчинтэй болно", "err", err)
		}
	}
}

// ---- диск, эргэлт ----

// checkDisk — size хэмжээтэй нөөц бичихэд size×2 + 1 GB сул зай байгаа эсэх. Хэмжиж чадахгүй бол зөвшөөрнө (логт).
func (s *Server) checkDisk(size int64) error {
	if s.diskFree == nil {
		return nil
	}
	free, ok := s.diskFree()
	if !ok {
		s.log.Warn("дискний сул зайг хэмжиж чадсангүй — шалгалтгүй үргэлжилнэ")
		return nil
	}
	need := uint64(max(size, 0))*2 + diskMargin
	if free < need {
		return fmt.Errorf("Дискний сул зай хүрэлцэхгүй: %s хэрэгтэй, %s байна — хуучин нөөцөө устгаад дахин оролдоно уу",
			humanBytes(int64(need)), humanBytes(int64(free)))
	}
	return nil
}

// backupSizeEstimate — одоогийн сангийн нөөц хэр том болохыг (хамгийн шинэ энгийн эсвэл safety нөөцөөр), extra-тай
// харьцуулж томыг нь буцаана.
func (s *Server) backupSizeEstimate(extra int64) int64 {
	est := extra
	if list, err := s.files.ListBackups(); err == nil {
		for _, b := range list {
			if b.Kind == files.BackupKindRegular || b.Kind == files.BackupKindPreRestore {
				est = max(est, b.Size)
				break // шинэ нь эхэнд
			}
		}
	}
	return est
}

// backupProtected — эргэлт, гар устгалаас хамгаалах нөөц: явагдаж буй сэргээлт, тэмдэг, шилжүүлгийн зогсолт ашиглаж буй.
func (s *Server) backupProtected(name string) bool {
	if s.backupInUse(name) {
		return true
	}
	h := s.payoutHold()
	return h != nil && (h.Backup == name || h.Safety == name)
}

// pruneKind — safety / хуулсан нөөцийн эргэлт (хамгаалагдсаныг үлдээнэ).
func (s *Server) pruneKind(kind string, keep int) {
	if s.files == nil {
		return
	}
	if err := s.files.PruneKind(kind, keep, s.backupProtected); err != nil {
		s.log.Warn("нөөцийн эргэлт", "kind", kind, "err", err)
	}
}

// ---- засварын горимоос гарсны дараах төлбөрийн шалгалт ----

// recheckPayments — засварын үеэр QPay-ийн callback 503 авсан байж болох тул сүүлийн 24 цагийн хүлээгдэж буй захиалгыг
// QPay-ээс дараалан (завсартай, recheckMax хүртэл) дахин шалгана. Горим дахин асвал зогсоно. Дүнг jobID-тай ажлын
// төлөвт (Recheck) бичнэ.
func (s *Server) recheckPayments(ctx context.Context, jobID string) {
	if s.QPay == nil {
		return
	}
	orders, err := s.store.AdminOrders(ctx, time.Now().Add(-24*time.Hour))
	if err != nil {
		s.log.Warn("засварын дараах төлбөрийн шалгалт: захиалга унших", "err", err)
		return
	}
	checked, paid := 0, 0
	for i := range orders {
		o := orders[i]
		if o.Status != store.OrderPending {
			continue
		}
		if checked >= recheckMax || s.inMaintenance() || ctx.Err() != nil {
			break
		}
		checked++
		s.bgTick(func() {
			if po := s.syncPayment(ctx, &o, true); po != nil && po.Status == store.OrderPaid {
				paid++
			}
		})
		time.Sleep(recheckGap)
	}
	msg := fmt.Sprintf("Засварын үеэр хийгдсэн байж болох төлбөрийг QPay-ээс дахин шалгалаа: сүүлийн 24 цагийн %d хүлээгдэж буй захиалга, үүнээс %d нь төлөгдсөн байв.", checked, paid)
	s.log.Info("засварын дараах төлбөрийн шалгалт", "checked", checked, "paid", paid)
	s.setRestore(func(st *files.RestoreStatus) {
		if st.ID == jobID {
			st.Recheck = msg
		}
	}, true)
}
