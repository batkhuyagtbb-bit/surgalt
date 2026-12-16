package store

import (
	"context"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/ClickHouse/clickhouse-go/v2/lib/driver"
)

// ---- Хамтын ажиллагааны хэмжилтийн эх өгөгдөл (httpapi/collab_sources.go) ----
// Сургалтын бүлэг чат ба хичээлийн хэлэлцүүлгээс суралцагч × өдрийн хөнгөн тоонууд. Сангаас зөвхөн энгийн мөрүүдийг
// уншиж, тоологдох дүрмийг (доор) Go-д нэг газар (buildChatStats) хэрэглэнэ — санах ойн ба ClickHouse хувилбар яг ижил
// утгатай. Хувийн яриа (DM), суралцагчдын өөрсдийн үүсгэсэн бүлэг хэзээ ч уншигдахгүй.
//
// Тоологдох бүлэг чатын мессеж: устгаагүй, багшийнх биш, бүртгэлтэй хүнийх, CollabChatMinRunes+ тэмдэгт эсвэл
// хавсралттай, хэвийн болгосон агуулгаараа (жижиг үсэг, хоосон зай нэгтгэсэн) тэр хүний өмнөх тоологдсон мессежтэй
// давхцаагүй, өдөрт CollabChatDayCap хүртэл.

const (
	CollabChatMinRunes = 12    // тоологдох мессеж, сэтгэгдлийн доод урт (тэмдэгт)
	CollabChatDayCap   = 8     // нэг өдөрт тоологдох бүлэг чатын мессежийн дээд тоо
	CollabChatMax      = 50000 // нэг сургалтын бүлэг чатаас унших мессежийн дээд тоо (сүүлийнхээс; хүрвэл Partial)
	// collabReplyLookback — хугацаатай тайланд хариултын эх мессежийг (хэнд хариулсныг) олохын тулд since-ээс өмнө
	// нэмж унших хугацаа; түүнээс хуучин мессежид өгсөн хариулт «найздаа хариулсан»-д тоологдохгүй.
	collabReplyLookback = 30 * 24 * time.Hour
	collabBodyRunes     = 200 // давхардал шалгахад хадгалах агуулгын эхний тэмдэгтүүд
	// collabBodySQL — сангаас агуулгын зөвхөн эхний collabBodyRunes тэмдэгтийг уншина (50 000 мессеж × 2000 тэмдэгт биш).
	collabBodySQL = "substringUTF8(body, 1, 200)"
)

// ChatDayStat — нэг суралцагчийн нэг өдрийн (серверийн цагийн бүс) бүлэг чат.
type ChatDayStat struct {
	UserID  string
	Day     string // "2006-01-02"
	Msgs    int    // устгаагүй бүх мессеж
	Counted int    // тоологдох мессеж (дээрх дүрмээр, өдөрт CollabChatDayCap хүртэл)
	Replies int    // өөр суралцагчийн мессежид хариулсан (өөртөө, багшид хариулсан орохгүй)
}

// ChatStats — сургалтын бүлэг чатын нэгтгэл.
type ChatStats struct {
	Days []ChatDayStat
	// Uptake — суралцагчийн (since-ээс хойших) мессежид хариулсан эсвэл реакц дарсан өөр суралцагчдын тоо (давтагдашгүй).
	Uptake  map[string]int
	Partial bool // CollabChatMax-д хүрсэн — хуучин мессежүүд ороогүй
}

// CommentRow — хэлэлцүүлгийн сэтгэгдлийн хөнгөн мөр (агуулгагүй): хэн, хэнд (parent), хэзээ, урт.
type CommentRow struct {
	ID        string
	LessonID  string
	UserID    string
	ParentID  string
	CreatedAt time.Time
	Runes     int
	Deleted   bool
}

type CollabStatsStore interface {
	// GroupChatStats — сургалтын бүлэг чатын суралцагч × өдрийн тоо ба «хариу авсан» найзуудын тоо. teacherID —
	// сургалтын эзэмшигч (яриаг түүгээр нь индексээр олно), teachers — тоонд оруулахгүй багш нар (эзэмшигч, хамтран
	// заагчид). since тэг бол бүх хугацаа.
	GroupChatStats(ctx context.Context, courseID, teacherID string, teachers []string, since time.Time) (*ChatStats, error)
	// CourseCommentRows — өгөгдсөн хичээлүүдийн бүх сэтгэгдэл (устгасныг Deleted-тэй нь — хариултын эхийг олоход),
	// дараалал баталгаагүй. Хугацаагаар дуудагч шүүнэ.
	CourseCommentRows(ctx context.Context, lessonIDs []string) ([]CommentRow, error)
}

// chatMsgRow — бүлэг чатын мессежийн хөнгөн мөр (засвар/устгалыг тусгасан).
type chatMsgRow struct {
	ID, Sender, SenderID, Body, ReplyTo, Attachment string
	At                                              time.Time
	Deleted                                         bool
}

// chatReact — мессежид реакц дарсан хүн (UserKey = "u:<uid>" | "g:<зочин>").
type chatReact struct{ MessageID, UserKey string }

// clipRunes — эхний n тэмдэгт.
func clipRunes(s string, n int) string {
	if len(s) <= n {
		return s
	}
	i := 0
	for j := range s {
		if i == n {
			return s[:j]
		}
		i++
	}
	return s
}

// buildChatStats — мөрүүдээс нэгтгэл (rows-ийн дараалал хамаагүй; дотроо цаг, ID-гаар эрэмбэлнэ).
func buildChatStats(rows []chatMsgRow, reacts []chatReact, teachers []string, since time.Time) *ChatStats {
	out := &ChatStats{Days: []ChatDayStat{}, Uptake: map[string]int{}}
	isT := make(map[string]bool, len(teachers))
	for _, t := range teachers {
		isT[t] = true
	}
	// student — тоонд орох зохиогч: бүртгэлтэй, багш биш.
	student := func(r *chatMsgRow) bool { return r.SenderID != "" && r.Sender != SenderTeacher && !isT[r.SenderID] }
	slices.SortStableFunc(rows, func(a, b chatMsgRow) int {
		if c := a.At.Compare(b.At); c != 0 {
			return c
		}
		return strings.Compare(a.ID, b.ID)
	})
	byID := make(map[string]*chatMsgRow, len(rows))
	for i := range rows {
		byID[rows[i].ID] = &rows[i]
	}
	type dayKey struct{ uid, day string }
	days := map[dayKey]*ChatDayStat{}
	var order []dayKey
	seen := map[string]map[string]bool{}   // uid → хэвийн болгосон агуулга
	uptake := map[string]map[string]bool{} // uid → хариу өгсөн найзууд
	up := func(author, peer string) {
		if uptake[author] == nil {
			uptake[author] = map[string]bool{}
		}
		uptake[author][peer] = true
	}
	for i := range rows {
		r := &rows[i]
		if r.Deleted || !student(r) || (!since.IsZero() && r.At.Before(since)) {
			continue
		}
		k := dayKey{r.SenderID, r.At.Local().Format(time.DateOnly)}
		d := days[k]
		if d == nil {
			d = &ChatDayStat{UserID: k.uid, Day: k.day}
			days[k] = d
			order = append(order, k)
		}
		d.Msgs++
		body := strings.ToLower(strings.Join(strings.Fields(r.Body), " "))
		if utf8.RuneCountInString(body) >= CollabChatMinRunes || r.Attachment != "" {
			key := body
			if key == "" {
				key = "\x00" + r.Attachment // зөвхөн хавсралттай мессеж: хавсралтаараа ялгагдана
			}
			if seen[r.SenderID] == nil {
				seen[r.SenderID] = map[string]bool{}
			}
			if !seen[r.SenderID][key] {
				seen[r.SenderID][key] = true
				if d.Counted < CollabChatDayCap {
					d.Counted++
				}
			}
		}
		if t := byID[r.ReplyTo]; r.ReplyTo != "" && t != nil && student(t) && t.SenderID != r.SenderID {
			d.Replies++
			up(t.SenderID, r.SenderID)
		}
	}
	for _, x := range reacts {
		uid, ok := strings.CutPrefix(x.UserKey, "u:")
		t := byID[x.MessageID]
		if !ok || uid == "" || isT[uid] || t == nil || t.Deleted || !student(t) || t.SenderID == uid || (!since.IsZero() && t.At.Before(since)) {
			continue
		}
		up(t.SenderID, uid)
	}
	for _, k := range order {
		out.Days = append(out.Days, *days[k])
	}
	for uid, peers := range uptake {
		out.Uptake[uid] = len(peers)
	}
	return out
}

// ---- ClickHouse ----

// GroupChatStats — гурван энгийн уншилт: бүлэг чатын мессежүүд (анхдагч түлхүүр conversation_id-аар, сүүлийн
// CollabChatMax), засвар/устгалын давхарга, реакцууд; нэгтгэл нь buildChatStats-д.
func (c *ClickHouse) GroupChatStats(ctx context.Context, courseID, teacherID string, teachers []string, since time.Time) (*ChatStats, error) {
	convs, err := c.convsWhere(ctx, "teacher_id = ? AND kind = ? AND course_id = ?", "LIMIT 1", teacherID, ConvGroup, courseID)
	if err != nil {
		return nil, err
	}
	if len(convs) == 0 {
		return buildChatStats(nil, nil, teachers, since), nil
	}
	conv := convs[0].ID
	from := time.Unix(0, 0).UTC()
	if !since.IsZero() {
		from = since.Add(-collabReplyLookback).UTC()
	}
	rows := []chatMsgRow{}
	if err := c.query(ctx, `SELECT id, sender, sender_id, `+collabBodySQL+`, created_at, reply_to, attachment
		FROM messages WHERE conversation_id = ? AND created_at >= ? ORDER BY id DESC LIMIT ?`,
		[]any{conv, from, CollabChatMax}, func(r driver.Rows) error {
			var m chatMsgRow
			if err := r.Scan(&m.ID, &m.Sender, &m.SenderID, &m.Body, &m.At, &m.ReplyTo, &m.Attachment); err != nil {
				return err
			}
			m.Body = clipRunes(m.Body, collabBodyRunes)
			rows = append(rows, m)
			return nil
		}); err != nil {
		return nil, err
	}
	byID := make(map[string]int, len(rows))
	for i := range rows {
		byID[rows[i].ID] = i
	}
	if err := c.query(ctx, "SELECT message_id, "+collabBodySQL+", deleted FROM message_edits FINAL WHERE conversation_id = ?", []any{conv}, func(r driver.Rows) error {
		var id, body string
		var del bool
		if err := r.Scan(&id, &body, &del); err != nil {
			return err
		}
		if i, ok := byID[id]; ok {
			if del {
				rows[i].Deleted, rows[i].Body, rows[i].Attachment = true, "", ""
			} else {
				rows[i].Body = clipRunes(body, collabBodyRunes)
			}
		}
		return nil
	}); err != nil {
		return nil, err
	}
	reacts := []chatReact{}
	if err := c.query(ctx, `SELECT message_id, user_key FROM message_reactions FINAL WHERE emoji != '' AND message_id IN (
		SELECT id FROM messages WHERE conversation_id = ? AND created_at >= ?)`, []any{conv, from}, func(r driver.Rows) error {
		var x chatReact
		if err := r.Scan(&x.MessageID, &x.UserKey); err != nil {
			return err
		}
		reacts = append(reacts, x)
		return nil
	}); err != nil {
		return nil, err
	}
	out := buildChatStats(rows, reacts, teachers, since)
	out.Partial = len(rows) >= CollabChatMax
	return out, nil
}

// CourseCommentRows — comments нь ORDER BY (lesson_id, id): хичээлүүдээр (CommentCounts-той ижил шүүлт).
func (c *ClickHouse) CourseCommentRows(ctx context.Context, lessonIDs []string) ([]CommentRow, error) {
	out := []CommentRow{}
	if len(lessonIDs) == 0 {
		return out, nil
	}
	err := c.query(ctx, "SELECT id, lesson_id, user_id, parent_id, created_at, toInt64(lengthUTF8(body)), deleted FROM comments FINAL WHERE has(?, lesson_id)",
		[]any{lessonIDs}, func(r driver.Rows) error {
			var cm CommentRow
			var n int64
			if err := r.Scan(&cm.ID, &cm.LessonID, &cm.UserID, &cm.ParentID, &cm.CreatedAt, &n, &cm.Deleted); err != nil {
				return err
			}
			cm.Runes = int(n)
			out = append(out, cm)
			return nil
		})
	return out, err
}

// ---- санах ой ----

func (m *Memory) GroupChatStats(_ context.Context, courseID, teacherID string, teachers []string, since time.Time) (*ChatStats, error) {
	from := time.Time{}
	if !since.IsZero() {
		from = since.Add(-collabReplyLookback)
	}
	rows := []chatMsgRow{}
	m.mu.RLock()
	for _, cv := range m.convs {
		if cv.Kind != ConvGroup || cv.CourseID != courseID || cv.TeacherID != teacherID {
			continue
		}
		// ClickHouse-тэй ижил: эхлээд хугацаагаар шүүж, дараа нь хамгийн сүүлийн CollabChatMax (ID-гаар).
		for _, msg := range m.messages[cv.ID] {
			if msg.CreatedAt.Before(from) {
				continue
			}
			rows = append(rows, chatMsgRow{ID: msg.ID, Sender: msg.Sender, SenderID: msg.SenderID, Body: clipRunes(msg.Body, collabBodyRunes),
				ReplyTo: msg.ReplyTo, Attachment: msg.Attachment, At: msg.CreatedAt, Deleted: msg.Deleted})
		}
		slices.SortFunc(rows, func(a, b chatMsgRow) int { return strings.Compare(a.ID, b.ID) })
		if len(rows) > CollabChatMax {
			rows = rows[len(rows)-CollabChatMax:]
		}
		break
	}
	m.mu.RUnlock()
	reacts := []chatReact{}
	x := m.cx()
	x.mu.RLock()
	for i := range rows {
		for key := range x.reactions[rows[i].ID] {
			if x.emoji[[2]string{rows[i].ID, key}] != "" {
				reacts = append(reacts, chatReact{MessageID: rows[i].ID, UserKey: key})
			}
		}
	}
	x.mu.RUnlock()
	out := buildChatStats(rows, reacts, teachers, since)
	out.Partial = len(rows) >= CollabChatMax
	return out, nil
}

func (m *Memory) CourseCommentRows(_ context.Context, lessonIDs []string) ([]CommentRow, error) {
	d := m.dm()
	d.mu.RLock()
	defer d.mu.RUnlock()
	out := []CommentRow{}
	for _, c := range d.comments {
		if slices.Contains(lessonIDs, c.LessonID) {
			out = append(out, CommentRow{ID: c.ID, LessonID: c.LessonID, UserID: c.UserID, ParentID: c.ParentID, CreatedAt: c.CreatedAt,
				Runes: utf8.RuneCountInString(c.Body), Deleted: c.Deleted})
		}
	}
	return out, nil
}
