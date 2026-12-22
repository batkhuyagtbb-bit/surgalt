package httpapi

import (
	"crypto/subtle"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// ---- Лабораторийн хөдөлгүүрийн (lab-sim-*.js) хамгаалалт ----
// Хөтөч кодыг татаж байж ажиллуулдаг тул 100% хаах боломжгүй; зорилго — энгийн хуулбарыг (хаягаар нь шууд нээх,
// «Save link as», curl/wget, өөр сайтаас холбох) хаах. Файлыг зөвхөн:
//   1. <script> ачаалалтаар (Sec-Fetch-Dest: script — хаягийг табд нээвэл "document", татвал "empty"),
//   2. өөрийн сайтаас (Sec-Fetch-Site: same-origin),
//   3. хүчинтэй лабын түлхүүр cookie-тэй (sg_lk — lab.js POST /api/lab/k-ээр авна, labKeyTTL хүчинтэй)
// хүсэлтэд өгнө. Sec-Fetch толгой илгээдэггүй хуучин хөтөчид зөвхөн cookie шаардана. URL өөрчлөгдөхгүй тул хөтчийн
// жилийн кэш хэвээр (Vary: Sec-Fetch-Dest — табд нээхэд кэшээс өгөхгүй). LAB_GUARD=0 бол унтраана.

const (
	labKeyCookie  = "sg_lk"
	labKeyTTL     = 24 * time.Hour
	labKeyPurpose = "lab-key"
	labDenyMsg    = "Лабораторийн файлыг зөвхөн surgalt.mn-ийн лабораторийн хуудсаар ажиллуулна."
)

func isLabSim(name string) bool {
	return strings.HasPrefix(name, "lab-sim-") && strings.HasSuffix(name, ".js") && !strings.Contains(name, "/")
}

func (s *Server) labKeyValue(exp int64) string {
	e := strconv.FormatInt(exp, 36)
	return e + "." + s.tokens.MAC(labKeyPurpose, e)
}

func (s *Server) labKeyOK(r *http.Request, now time.Time) bool {
	c, err := r.Cookie(labKeyCookie)
	if err != nil || len(c.Value) > 128 {
		return false
	}
	e, mac, ok := strings.Cut(c.Value, ".")
	if !ok || mac == "" {
		return false
	}
	exp, err := strconv.ParseInt(e, 36, 64)
	if err != nil || now.Unix() > exp || exp-now.Unix() > int64(labKeyTTL/time.Second)+60 {
		return false
	}
	want := s.tokens.MAC(labKeyPurpose, e)
	return subtle.ConstantTimeCompare([]byte(mac), []byte(want)) == 1
}

// labSimAllowed — lab-sim файлыг өгөх эсэх (дээрх 3 нөхцөл).
func (s *Server) labSimAllowed(r *http.Request) bool {
	if d := r.Header.Get("Sec-Fetch-Dest"); d != "" && d != "script" {
		return false
	}
	if st := r.Header.Get("Sec-Fetch-Site"); st != "" && st != "same-origin" {
		return false
	}
	return s.labKeyOK(r, time.Now())
}

// handleLabKey: POST /api/lab/k — lab.js хөдөлгүүр ачаалахын өмнө дуудна; sg_lk cookie (Path=/static/, HttpOnly).
func (s *Server) handleLabKey(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if st := r.Header.Get("Sec-Fetch-Site"); st != "" && st != "same-origin" {
		writeErr(w, http.StatusForbidden, labDenyMsg)
		return
	}
	exp := time.Now().Add(labKeyTTL).Unix()
	http.SetCookie(w, &http.Cookie{Name: labKeyCookie, Value: s.labKeyValue(exp), Path: "/static/", MaxAge: int(labKeyTTL / time.Second),
		HttpOnly: true, Secure: s.isHTTPS(r), SameSite: http.SameSiteStrictMode})
	w.WriteHeader(http.StatusNoContent)
}

func labSimDeny(w http.ResponseWriter) {
	h := w.Header()
	h.Set("Cache-Control", "no-store")
	h.Set("Content-Type", "text/plain; charset=utf-8")
	h.Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(http.StatusForbidden)
	_, _ = w.Write([]byte(labDenyMsg + "\n"))
}
