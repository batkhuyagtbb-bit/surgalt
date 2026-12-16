package httpapi

import (
	"context"
	"math"
	"strings"
	"time"
	"unicode/utf8"

	"surgalt/internal/store"
)

// ---- «Хамтын ажиллагааны дүн»: эх өгөгдлийг нэг сургалтаар цуглуулах (загвар нь collab.go) ----
// Эх сурвалж: цагаан самбарын оролцооны хэмжүүр ("_m", board_chat.go), сургалтын бүлэг чат, хичээлийн хэлэлцүүлэг
// (store/collab_stats.go), харилцан үнэлгээ (peer_ratings.go), даалгаврыг бие биенээр үнэлэх (submissions.peers).
// Хувийн яриа, суралцагчдын өөрсдийн бүлэг хэзээ ч хэмжигдэхгүй. Эх сурвалжийн аль нэг нь уншигдахгүй бол хэмжилт
// бүхэлдээ унахгүй: лог бичиж, тэр сувгийг «ашиглагдаагүй» гэж үзээд partial тэмдэглэнэ.

// collabReq — нэг сургалтын хэмжилтийн хүсэлт.
type collabReq struct {
	sc        *scopedCourse
	since     time.Time                     // тэг = сургалтын бүх хугацаа (журналын хэмжилт)
	days      int                           // тайлангийн цонх хоногоор (бүх хугацаанд 0)
	board     *boardCollab                  // самбарын оролцоо (nil байж болно)
	first     map[string]time.Time          // суралцагч → энэ сургалт дахь анхны сесс
	lastStudy time.Time                     // ангийн сүүлд суралцсан мөч (бүх хугацааны хэмжилтэд)
	subs      map[string][]store.Submission // хичээл → даалгаврын хариунууд (уншсан бол; үгүй бол эндээс уншина)
	chat      bool                          // бүлэг чатыг унших (яриа байгаа, хугацаанд мессежтэй)
	comments  bool                          // хэлэлцүүлгийг унших (сэтгэгдэлтэй)
	members   bool                          // ангийн бүх гишүүнийг оруулах (нотолгоогүй ч — боломжийг харгалзсан тэг)
	now       time.Time
}

// collabOut — сургалтын хэмжилт: суралцагч бүрийн оролт ба задаргаа.
type collabOut struct {
	in       map[string]*collabInput
	res      map[string]*CollabResult
	names    map[string]string
	evidence map[string]bool // энэ хугацаанд хамтын ажиллагааны ул мөртэй (самбар, чат, хэлэлцүүлэг, авсан үнэлгээ)
	cls      *collabClass
	partial  bool
}

// dayNum — "2006-01-02" → хоногийн дугаар (ялгавар тооцоход); буруу бол ok=false.
func dayNum(day string) (int, bool) {
	t, err := time.Parse(time.DateOnly, day)
	if err != nil {
		return 0, false
	}
	return int(t.Unix() / 86400), true
}

// collabCourse — нэг сургалтын бүх суралцагчийн хамтын ажиллагааны оролт, задаргаа. Алдаа буцаахгүй (partial).
func (s *Server) collabCourse(ctx context.Context, rq *collabReq) *collabOut {
	course := &rq.sc.course
	out := &collabOut{in: map[string]*collabInput{}, res: map[string]*CollabResult{}, names: map[string]string{}, evidence: map[string]bool{}, cls: &collabClass{}}
	cls := out.cls
	warn := func(what string, err error) {
		out.partial = true
		s.log.Warn("хамтын ажиллагаа: эх өгөгдөл уншиж чадсангүй", "what", what, "err", err, "course", course.ID)
	}
	student := func(uid string) bool { return uid != "" && !teaches(course, uid) }
	at := func(uid string) *collabInput {
		in := out.in[uid]
		if in == nil {
			in = &collabInput{FbDistinct: 1}
			out.in[uid] = in
		}
		return in
	}
	collabDays := map[string]map[string]bool{} // суралцагч → хамтын ажиллагаатай өдрүүд
	firstDay := map[string]string{}            // суралцагч → мэдэгдэж буй хамгийн эрт өдөр
	lastDay := ""                              // ангийн сүүлийн (хамтын эсвэл суралцсан) өдөр
	active := func(uid, day string) {
		if collabDays[uid] == nil {
			collabDays[uid] = map[string]bool{}
		}
		collabDays[uid][day] = true
	}
	early := func(m map[string]string, uid, day string) {
		if day == "" {
			return
		}
		if d, ok := m[uid]; !ok || day < d {
			m[uid] = day
		}
	}
	sinceOK := func(t time.Time) bool { return rq.since.IsZero() || !t.Before(rq.since) }

	// 1. Цагаан самбар: өдөр бүрийн дээд хязгаартай нийлбэр, ангийн самбарын хичээл (≥3 суралцагч байсан самбар × өдөр).
	type sessDay struct {
		day string
		u   map[string][5]int
	}
	var sessions []sessDay
	if bc := rq.board; bc != nil {
		for uid, day := range bc.first {
			early(firstDay, uid, day)
		}
		for uid, n := range bc.names {
			out.names[uid] = n
		}
		for _, bu := range bc.uses {
			present := 0
			for uid, d := range bu.u {
				if !student(uid) {
					continue
				}
				if d[0] > 0 || d[1] > 0 {
					present++
				}
				in := at(uid)
				in.BoardDays++
				in.BoardSec += d[0]
				in.BoardActiveSec += d[1]
				in.OpsCapped += min(d[2], collabOpsDay)
				in.TeamMsgs += min(d[3], collabTeamMsgsDay)
				in.VoiceSec += min(d[4]/1000, collabVoiceDaySec)
				if d[1] > 0 {
					active(uid, bu.day)
				}
				out.evidence[uid] = true
			}
			lastDay = max(lastDay, bu.day)
			if present >= collabSessionMin {
				sessions = append(sessions, sessDay{bu.day, bu.u})
			}
		}
	}
	cls.SessionDays = len(sessions)

	// 2. Бүлэг чат.
	used := len(sessions) > 0 || (rq.board != nil && len(rq.board.uses) > 0)
	if rq.chat {
		teachers := append([]string{course.TeacherID}, course.Teachers...)
		st, err := s.store.GroupChatStats(ctx, course.ID, course.TeacherID, teachers, rq.since)
		if err != nil {
			warn("group_chat", err)
		} else {
			out.partial = out.partial || st.Partial
			total, users := 0, map[string]bool{}
			for _, d := range st.Days {
				if !student(d.UserID) {
					continue
				}
				used = true
				in := at(d.UserID)
				in.ChatCounted += d.Counted
				in.Replies += d.Replies
				if d.Counted > 0 {
					total += d.Counted
					users[d.UserID] = true
					active(d.UserID, d.Day)
				}
				out.evidence[d.UserID] = true
				lastDay = max(lastDay, d.Day)
			}
			for uid, n := range st.Uptake {
				if student(uid) {
					at(uid).Uptake += n
				}
			}
			cls.ChatInUse = total >= collabChatUseMsgs && len(users) >= collabUseUsers
		}
	}

	// 3. Хичээлийн хэлэлцүүлэг: тоологдох сэтгэгдэл (≥12 тэмдэгт, өдөрт 5 хүртэл), найзын сэтгэгдэлд хариулсан, хариу авсан.
	if rq.comments {
		ids := make([]string, 0, len(rq.sc.lessons))
		for i := range rq.sc.lessons {
			ids = append(ids, rq.sc.lessons[i].ID)
		}
		rows, err := s.store.CourseCommentRows(ctx, ids)
		if err != nil {
			warn("comments", err)
		} else {
			author := make(map[string]string, len(rows))
			for i := range rows {
				author[rows[i].ID] = rows[i].UserID
			}
			total, users := 0, map[string]bool{}
			perDay := map[[2]string]int{}
			uptake := map[string]map[string]bool{}
			for i := range rows {
				r := &rows[i]
				if r.Deleted || !student(r.UserID) || !sinceOK(r.CreatedAt) {
					continue
				}
				used = true
				day := localDay(r.CreatedAt)
				in := at(r.UserID)
				total++
				users[r.UserID] = true
				out.evidence[r.UserID] = true
				lastDay = max(lastDay, day)
				if k := [2]string{r.UserID, day}; r.Runes >= store.CollabChatMinRunes && perDay[k] < collabCommentDayCap {
					perDay[k]++
					in.CommentCounted++
					active(r.UserID, day)
				}
				if p := author[r.ParentID]; r.ParentID != "" && student(p) && p != r.UserID {
					in.Replies++
					if uptake[p] == nil {
						uptake[p] = map[string]bool{}
					}
					uptake[p][r.UserID] = true
				}
			}
			for uid, peers := range uptake {
				at(uid).Uptake += len(peers)
			}
			cls.DiscInUse = total >= collabDiscUseMsgs && len(users) >= collabUseUsers
		}
	}

	// 4. Даалгаврыг бие биенээр үнэлэх: оногдсон (min(PeerN, бусдын хариу)) ба үнэлсэн, сэтгэгдлийн урт, давтагдаагүй нь.
	type fbAcc struct {
		runes, n int
		seen     map[string]bool
	}
	fb := map[string]*fbAcc{}
	for i := range rq.sc.lessons {
		l := &rq.sc.lessons[i]
		if l.Assignment == nil || l.Assignment.PeerN <= 0 || l.Hidden {
			continue
		}
		cls.PeerReview, used = true, true
		subs, ok := rq.subs[l.ID]
		if !ok {
			var err error
			if subs, err = s.store.Submissions(ctx, l.ID); err != nil {
				warn("submissions", err)
				continue
			}
		}
		authors := 0
		for j := range subs {
			if student(subs[j].UserID) {
				authors++
			}
		}
		assigned := map[string]int{}
		for j := range subs {
			sb := &subs[j]
			if !student(sb.UserID) || !sinceOK(sb.SubmittedAt) {
				continue
			}
			if n := min(l.Assignment.PeerN, authors-1); n > 0 {
				assigned[sb.UserID] = n
				at(sb.UserID).FbAssigned += n
			}
		}
		done := map[string]int{}
		for j := range subs {
			sb := &subs[j]
			if !student(sb.UserID) {
				continue
			}
			for _, p := range sb.Peers {
				r := p.ReviewerID
				if r == sb.UserID || !student(r) || done[r] >= assigned[r] {
					continue
				}
				done[r]++
				a := fb[r]
				if a == nil {
					a = &fbAcc{seen: map[string]bool{}}
					fb[r] = a
				}
				text := strings.ToLower(strings.Join(strings.Fields(p.Comment), " "))
				a.n++
				a.runes += utf8.RuneCountInString(text)
				a.seen[text] = true
			}
		}
		for uid, n := range done {
			at(uid).FbDone += n
		}
	}
	for uid, a := range fb {
		in := at(uid)
		in.FbAvgRunes, in.FbDistinct = float64(a.runes)/float64(a.n), float64(len(a.seen))/float64(a.n)
	}

	// 5. Харилцан үнэлгээ: засварласан рейтинг, үнэлсэн найзын тоо ба онооны тархалт. Ангийн гишүүд.
	d, err := s.loadPeers(ctx, course)
	if err != nil {
		warn("peer_ratings", err)
		d = &peerData{}
	}
	used = used || len(d.ratings) > 0
	if !used && !rq.members { // хэмжих зүйлгүй сургалт: жагсаалт, журналын мэдээлэл уншихгүй
		return out
	}
	var class map[string]TeacherBrief
	if metas, err := s.store.CourseStudentMetas(ctx, course.ID); err != nil {
		warn("student_metas", err)
	} else if class, err = s.peerClass(ctx, course, metas); err != nil {
		warn("roster", err)
		class = nil
	}
	cls.N = len(class)
	for uid, u := range class {
		out.names[uid] = briefName(u)
	}
	if class != nil && len(d.ratings) > 0 {
		b := liveBook(d, class, rq.now, "")
		adj := adjustPeers(b)
		raters := map[string]bool{}
		given := map[string][]float64{}
		for _, ps := range b.pairs {
			for _, pp := range ps {
				if pp.n == 0 {
					continue
				}
				given[pp.rater] = append(given[pp.rater], pp.score())
				if pp.counted {
					raters[pp.rater] = true
				}
			}
		}
		cls.PeerInUse = len(raters) >= peerMinRaters
		for uid, pa := range adj {
			pa := pa
			at(uid).Peer = &pa
			if pa.Raters > 0 {
				out.evidence[uid] = true
			}
		}
		for uid, vals := range given {
			in := at(uid)
			in.Rated, in.RatedSD = len(vals), sdOf(vals)
		}
	}
	if rq.members {
		for uid := range class {
			at(uid)
		}
	}

	// 6. Анх харагдсан өдөр (элссэн, анхны сесс, анхны самбарын өдөр — хамгийн эрт нь), хэмжилтийн хугацаа, ангийн
	// самбарын хичээлээс оногдсон/оролцсон нь.
	if ro, err := s.teacherRoster(ctx, course.TeacherID); err != nil {
		warn("roster", err)
	} else {
		for uid := range out.in {
			i, ok := ro.index[uid]
			if !ok {
				continue
			}
			for _, sc := range ro.rows[i].Courses {
				if sc.CourseID == course.ID && sc.EnrolledAt != nil {
					early(firstDay, uid, localDay(*sc.EnrolledAt))
				}
			}
		}
	}
	for uid, t := range rq.first {
		if !t.IsZero() {
			early(firstDay, uid, localDay(t))
		}
	}
	if !rq.lastStudy.IsZero() {
		lastDay = max(lastDay, localDay(rq.lastStudy))
	}
	today := localDay(rq.now)
	classFirst := ""
	for _, day := range firstDay {
		if classFirst == "" || day < classFirst {
			classFirst = day
		}
	}
	span := func(uid string) int {
		first, known := firstDay[uid]
		if rq.days > 0 { // тайлангийн цонх: шинээр орсон суралцагчид орсноос хойших хугацаа
			if a, ok := dayNum(first); known && ok {
				if b, ok := dayNum(today); ok {
					return max(1, min(rq.days, b-a+1))
				}
			}
			return rq.days
		}
		if !known { // мэдэгдэхгүй бол туршлагатай гэж үзнэ: ангийн бүх хугацаа (доод тал нь 7 хоног)
			first = classFirst
		}
		a, okA := dayNum(first)
		b, okB := dayNum(lastDay)
		if !okA || !okB {
			return collabMinSpanDays
		}
		if !known {
			return max(collabMinSpanDays, b-a+1)
		}
		return max(1, b-a+1)
	}
	for uid, in := range out.in {
		in.SpanDays = span(uid)
		in.CollabDays = len(collabDays[uid])
		first, known := firstDay[uid]
		for _, sd := range sessions {
			if known && sd.day < first {
				continue
			}
			in.Expected++
			if d, ok := sd.u[uid]; ok && d[1] > 0 {
				in.Attended++
			}
		}
		res := scoreCollab(in, cls)
		out.res[uid] = &res
	}
	return out
}

// collabScoreInt — нийлмэл оноо (−1 = алга).
func collabScoreInt(r *CollabResult) int {
	if r == nil {
		return -1
	}
	return r.Score
}

// collabAvg — жагсаалтын хамтын ажиллагааны дундаж (оноотой суралцагчдаар), хэсгүүдийн дундаж, түвшний тархалт.
func collabAvg(list []*StudentStat) (int, []int, map[string]int) {
	dist := map[string]int{collabLead: 0, collabActive: 0, collabGrowing: 0, collabAttention: 0, collabNone: 0}
	sum, n := 0, 0
	psum, pn := make([]int, len(collabPartIDs)), make([]int, len(collabPartIDs))
	for _, st := range list {
		score := collabScoreInt(st.collabRes)
		dist[collabLevel(score)]++
		if score >= 0 {
			sum += score
			n++
		}
		for i, v := range st.collabRes.partScores() {
			if v >= 0 {
				psum[i] += v
				pn[i]++
			}
		}
	}
	avg := -1
	if n > 0 {
		avg = int(math.Round(float64(sum) / float64(n)))
	}
	parts := make([]int, len(collabPartIDs))
	for i := range parts {
		parts[i] = -1
		if pn[i] > 0 {
			parts[i] = int(math.Round(float64(psum[i]) / float64(pn[i])))
		}
	}
	return avg, parts, dist
}

// collabConfOr — найдвартай байдал (задаргаагүй бол −1).
func collabConfOr(r *CollabResult) int {
	if r == nil {
		return -1
	}
	return r.Confidence
}
