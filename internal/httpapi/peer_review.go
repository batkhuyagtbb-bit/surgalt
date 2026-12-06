package httpapi

import (
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"sort"
	"strings"
	"time"
	"unicode/utf8"

	"surgalt/internal/store"
)

// ---- Даалгаврыг бие биенээр үнэлүүлэх (peer review) ----
// Багш даалгаварт «бие биенээ үнэлэх: N» гэж тохируулбал хариугаа илгээсэн суралцагч бүр ангийн N найзынхаа хариуг
// уншиж, оноо (0..MaxScore) ба сэтгэгдэл өгнө. Хоёр тал нэргүй: үнэлэгч хэний хариу болохыг, зохиогч хэн үнэлснийг
// мэдэхгүй (түлхүүр нь таамаглах боломжгүй хэш). Багш хэн хэдийг өгснийг харна; эцсийн дүнг багш өөрөө тавина —
// найзуудын дундаж нь зөвлөмж. Хариугаа дахин илгээвэл өмнөх үнэлгээнүүд арилна.

const (
	peerCommentMin = 10
	peerCommentMax = 1000
)

// peerKey — үнэлэгчид өгөх хариуны түлхүүр: зохиогчийн ID-г нууна.
func peerKey(lessonID, reviewerID, authorID string) string {
	sum := sha256.Sum256([]byte("peer-review:" + lessonID + "|" + reviewerID + "|" + authorID))
	return hex.EncodeToString(sum[:8])
}

// peerAnon — зохиогчид харуулах үнэлгээнүүд: оноо, сэтгэгдэл л (хэн өгсөн нь үгүй).
func peerAnon(ps []store.PeerReview) []map[string]any {
	out := make([]map[string]any, len(ps))
	for i, p := range ps {
		out[i] = map[string]any{"score": p.Score, "comment": p.Comment, "at": p.At}
	}
	return out
}

func peerBy(ps []store.PeerReview, reviewerID string) *store.PeerReview {
	for i := range ps {
		if ps[i].ReviewerID == reviewerID {
			return &ps[i]
		}
	}
	return nil
}

// peerAssigned — reviewer-т оногдох хариунууд: аль хэдийн үнэлсэн нь эхэнд, дараа нь хамгийн цөөн үнэлгээ авсан
// хариунууд (тэнцвэл түлхүүрээр — хүн бүрт өөр, тогтвортой дараалал). Багшийн өөрийн туршилтын хариу орохгүй.
func peerAssigned(l *store.Lesson, course *store.Course, reviewerID string, subs []store.Submission, n int) []*store.Submission {
	var done, rest []*store.Submission
	for i := range subs {
		sb := &subs[i]
		if sb.UserID == reviewerID || teaches(course, sb.UserID) {
			continue
		}
		if peerBy(sb.Peers, reviewerID) != nil {
			done = append(done, sb)
		} else {
			rest = append(rest, sb)
		}
	}
	sort.SliceStable(rest, func(i, j int) bool {
		if len(rest[i].Peers) != len(rest[j].Peers) {
			return len(rest[i].Peers) < len(rest[j].Peers)
		}
		return peerKey(l.ID, reviewerID, rest[i].UserID) < peerKey(l.ID, reviewerID, rest[j].UserID)
	})
	out := done
	for _, sb := range rest {
		if len(out) >= n {
			break
		}
		out = append(out, sb)
	}
	return out
}

// peerLesson — бие биенээ үнэлэх даалгавар ба үнэлэгчийн өөрийн хариу (үнэлэхээс өмнө өөрөө илгээсэн байх ёстой).
func (s *Server) peerLesson(w http.ResponseWriter, r *http.Request) (uid string, course *store.Course, l *store.Lesson, subs []store.Submission, ok bool) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	course, l, ok = s.lessonForUser(w, r, c.UID, r.PathValue("id"), r.PathValue("lid"))
	if !ok {
		return
	}
	if l.Assignment == nil || l.Assignment.PeerN <= 0 {
		writeErr(w, http.StatusNotFound, "энэ даалгаварт бие биенээ үнэлэх тохиргоо алга")
		return "", nil, nil, nil, false
	}
	subs, err := s.store.Submissions(r.Context(), l.ID)
	if s.storeErr(w, r, err) {
		return "", nil, nil, nil, false
	}
	mine := false
	for i := range subs {
		mine = mine || subs[i].UserID == c.UID
	}
	if !mine {
		writeErr(w, http.StatusForbidden, "эхлээд өөрийн хариугаа илгээнэ үү — дараа нь ангийн найзынхаа хариуг үнэлнэ")
		return "", nil, nil, nil, false
	}
	return c.UID, course, l, subs, true
}

// handlePeerReviews: GET /api/courses/{id}/lessons/{lid}/peer-review → үнэлэх хариунууд (нэргүй) ба өөрийн өгсөн үнэлгээ.
func (s *Server) handlePeerReviews(w http.ResponseWriter, r *http.Request) {
	uid, course, l, subs, ok := s.peerLesson(w, r)
	if !ok {
		return
	}
	items := []map[string]any{}
	done := 0
	for _, sb := range peerAssigned(l, course, uid, subs, l.Assignment.PeerN) {
		links := sb.Links
		if links == nil {
			links = []string{}
		}
		it := map[string]any{"key": peerKey(l.ID, uid, sb.UserID), "text": sb.Text, "html": sb.HTML, "links": links}
		if p := peerBy(sb.Peers, uid); p != nil {
			it["mine"] = map[string]any{"score": p.Score, "comment": p.Comment}
			done++
		}
		items = append(items, it)
	}
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, map[string]any{"need": l.Assignment.PeerN, "done": done, "max_score": l.Assignment.MaxScore, "items": items})
}

// handlePeerReview: POST /api/courses/{id}/lessons/{lid}/peer-review/{key} {"score": 0..max, "comment": "…"}
func (s *Server) handlePeerReview(w http.ResponseWriter, r *http.Request) {
	uid, course, l, subs, ok := s.peerLesson(w, r)
	if !ok {
		return
	}
	var in struct {
		Score   int    `json:"score"`
		Comment string `json:"comment"`
	}
	if !decode(w, r, &in) {
		return
	}
	in.Comment = strings.TrimSpace(in.Comment)
	switch n := utf8.RuneCountInString(in.Comment); {
	case in.Score < 0 || in.Score > l.Assignment.MaxScore:
		writeErr(w, http.StatusBadRequest, "оноо 0-"+itoa(l.Assignment.MaxScore)+" хооронд байх ёстой")
		return
	case n < peerCommentMin:
		writeErr(w, http.StatusBadRequest, "сэтгэгдлээ бичнэ үү — юу сайн болсон, юуг сайжруулахыг (дор хаяж 10 тэмдэгт)")
		return
	case n > peerCommentMax:
		writeErr(w, http.StatusBadRequest, "сэтгэгдэл 1000 тэмдэгтээс хэтрэхгүй байх ёстой")
		return
	}
	key := r.PathValue("key")
	var target *store.Submission
	for _, sb := range peerAssigned(l, course, uid, subs, l.Assignment.PeerN) { // зөвхөн өөрт оногдсон хариуг л
		if peerKey(l.ID, uid, sb.UserID) == key {
			target = sb
		}
	}
	if target == nil {
		writeErr(w, http.StatusNotFound, "хариу олдсонгүй — хуудсаа сэргээнэ үү")
		return
	}
	first := peerBy(target.Peers, uid) == nil
	if err := s.store.AddPeerReview(r.Context(), l.ID, target.UserID, store.PeerReview{ReviewerID: uid, Score: in.Score, Comment: in.Comment, At: time.Now().UTC()}); s.storeErr(w, r, err) {
		return
	}
	if first {
		s.notify(r.Context(), &store.Notification{UserID: target.UserID, Type: "grade", Count: 1,
			Title: "👥 Ангийн найз тань даалгаврыг тань үнэллээ", Body: l.Title, Link: "/c/" + course.ID + "#l=" + l.ID})
	}
	writeJSON(w, http.StatusOK, map[string]any{"saved": true})
}
