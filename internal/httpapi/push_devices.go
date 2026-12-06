package httpapi

import (
	"context"
	"errors"
	"net/http"
	"time"

	"surgalt/internal/store"
)

// ---- Гар утасны push мэдэгдэл (internal/push, FCM) ----
// Апп нэвтэрмэгц (мөн асах бүрт, токен солигдоход) FCM токеноо POST /api/me/push-devices-ээр бүртгэнэ, гарахдаа
// DELETE-ээр хасна. Мэдэгдэл хадгалагдмагц (deliverNotifs) хүлээн авагчийн бүх төхөөрөмжид илгээгдэнэ.

// Pusher — мэдэгдлийг гар утсанд илгээх үйлчилгээ (*push.Sender). Enqueue хэзээ ч хүлээлгэхгүй.
type Pusher interface {
	Enqueue(ns []store.Notification)
}

// noPush — нэгтгэсэн үзэлтийн тоо: хэт олон тул утсанд түлхэхгүй (апп доторх жагсаалтад л харагдана).
var noPush = map[string]bool{
	NotifProfileView: true,
	NotifCourseView:  true,
	NotifLessonView:  true,
	NotifBookView:    true,
	NotifPhoneView:   true,
}

// pushNotifs — хадгалагдсан (ID-тай) мэдэгдлүүдийн хуулбарыг илгээгчид өгнө; төхөөрөмжийг илгээгч өөрөө уншина.
func (s *Server) pushNotifs(ns []*store.Notification) {
	if s.Push == nil {
		return
	}
	var out []store.Notification
	for _, n := range ns {
		if n != nil && n.UserID != "" && n.ID != "" && !noPush[n.Type] {
			out = append(out, *n)
		}
	}
	if len(out) > 0 {
		s.Push.Enqueue(out)
	}
}

const (
	pushTokenMax = 4096
	pushBodyMax  = 8 << 10
	// Апп асах бүрт бүртгэдэг: хэрэглэгч тус бүрт минутад 5 орчим, нэг дор 10 хүртэл.
	pushRate  = 5.0 / 60
	pushBurst = 10
)

// validPushToken — FCM/APNs токены тэмдэгтүүд: [A-Za-z0-9_:.-], 1..4096.
func validPushToken(t string) bool {
	if t == "" || len(t) > pushTokenMax {
		return false
	}
	for i := 0; i < len(t); i++ {
		c := t[i]
		if !('a' <= c && c <= 'z' || 'A' <= c && c <= 'Z' || '0' <= c && c <= '9' || c == '_' || c == ':' || c == '.' || c == '-') {
			return false
		}
	}
	return true
}

const errPushToken = "төхөөрөмжийн токен буруу байна"

// handlePushDeviceAdd: POST /api/me/push-devices {token, platform: android|ios} — токеноор бүртгэнэ (өөр хүнийх
// байсан бол энэ хэрэглэгч рүү шилжинэ; хэрэглэгч бүрт сүүлийн 10 төхөөрөмж). 204; хүчингүй болсон нэвтрэлт 401;
// хэт олон удаа 429.
func (s *Server) handlePushDeviceAdd(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	if !s.pushLim.Allow(c.UID) {
		writeErr(w, http.StatusTooManyRequests, "хэт олон удаа оролдлоо — түр хүлээгээд дахин оролдоно уу")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, pushBodyMax)
	var in struct {
		Token    string `json:"token"`
		Platform string `json:"platform"`
	}
	if !decode(w, r, &in) {
		return
	}
	if !validPushToken(in.Token) {
		writeErr(w, http.StatusBadRequest, errPushToken)
		return
	}
	if in.Platform != "android" && in.Platform != "ios" {
		writeErr(w, http.StatusBadRequest, "platform нь «android» эсвэл «ios» байх ёстой")
		return
	}
	// alive кэш (5 минут) хуучин байж болно: өөр хуулбар дээр нууц үг сэргээсэн / удирдагчийг хассан бол хүчингүй
	// болсон нэвтрэлт утсаа дахин бүртгүүлэхгүй — TokensAfter-ийг сангаас шууд шалгана.
	u, err := s.store.UserByID(r.Context(), c.UID)
	if errors.Is(err, store.ErrNotFound) || (err == nil && u.TokensAfter != nil && c.Iat < u.TokensAfter.UnixMilli()) {
		writeErr(w, http.StatusUnauthorized, "нэвтэрнэ үү")
		return
	}
	if s.storeErr(w, r, err) {
		return
	}
	err = s.store.UpsertPushDevice(r.Context(), store.PushDevice{Token: in.Token, UserID: c.UID, Platform: in.Platform, UpdatedAt: time.Now()})
	if s.storeErr(w, r, err) {
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// handlePushDeviceDelete: DELETE /api/me/push-devices {token} — зөвхөн өөрийнх бол хасна; үргэлж 204 (идемпотент).
func (s *Server) handlePushDeviceDelete(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, pushBodyMax)
	var in struct {
		Token string `json:"token"`
	}
	if !decode(w, r, &in) {
		return
	}
	if !validPushToken(in.Token) {
		writeErr(w, http.StatusBadRequest, errPushToken)
		return
	}
	if s.storeErr(w, r, s.store.DeletePushDevice(r.Context(), c.UID, in.Token)) {
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// dropPushDevices — хэрэглэгчийн бүх төхөөрөмжийг хасна (бүх нэвтрэлтийг хүчингүй болгосон үед: алдсан утсанд
// мэдэгдэл очихгүй). Алдааг логлоод үргэлжилнэ.
func (s *Server) dropPushDevices(ctx context.Context, uid string) {
	cctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	if err := s.store.DeleteUserPushDevices(cctx, uid); err != nil {
		s.log.Warn("push төхөөрөмж хасах", "err", err, "user", uid)
	}
}
