package store

import (
	"context"
	"fmt"
	"time"

	"github.com/ClickHouse/clickhouse-go/v2"
	"github.com/ClickHouse/clickhouse-go/v2/lib/driver"
)

// eraseByUser — хэрэглэгчийн хувийн мөрүүдийг бүрэн устгах хүснэгтүүд (багана → утга нь ID эсвэл "u:<ID>").
var eraseByUser = []struct{ table, col string }{
	{"activity_events", "user_id"}, {"study_sessions", "user_id"}, {"quiz_logs", "user_id"}, {"reflections", "user_id"},
	{"video_watches", "user_id"}, {"book_events", "user_id"}, {"lesson_progress", "user_id"}, {"exam_attempts", "user_id"},
	{"submissions", "user_id"}, {"comments", "user_id"}, {"likes", "user_id"}, {"rank_points", "user_id"}, {"rank_levels", "user_id"}, {"box_opens", "user_id"},
	{"notifications", "user_id"}, {"notification_reads", "user_id"}, {"notification_opens", "user_id"}, {"enrollments", "user_id"}, {"lesson_access", "user_id"},
	{"book_access", "user_id"}, {"meeting_access", "user_id"}, {"identities", "user_id"}, {"conversation_members", "user_id"},
	{"page_visits", "visitor_id"}, {"highlights", "user_id"}, {"cloud_answers", "user_id"}, {"course_unlocks", "user_id"}, {"chat_hides", "user_id"}, {"review_reminders", "user_id"},
	{"course_student_meta", "user_id"}, // багшийн журналд өгсөн нэр, бүлэг
	{"journal_marks", "user_id"},       // багшийн журналд оруулсан гар дүн, тэмдэг
	{"journal_mark_log", "user_id"},    // гар дүнгийн өөрчлөлтийн түүх
	{"lesson_grants", "user_id"},       // багш гараар нээсэн хичээлүүд
	{"peer_ratings", "rater_id"},       // бүлэг чатад ангийн найздаа өгсөн үнэлгээ
	{"peer_ratings", "ratee_id"},       // ангийн найзуудаас авсан үнэлгээ
	{"payout_accounts", "teacher_id"},  // дансны мэдээлэл (татах хүсэлтүүд санхүүгийн баримт тул үлдэнэ)
	{"push_devices", "user_id"},        // гар утасны push токенууд
}

// eraseOwnedCourse — бүртгэлээ устгасан багшийн ӨӨРИЙН сургалтуудын журналын хүснэгтүүд (course_id-аар бүхэлд нь).
// Сургалт устгахад (DeleteCourse) ч эдгээрийг мөн устгана.
var eraseOwnedCourse = []string{"course_student_meta", "journal_config", "journal_marks", "journal_mark_log"}

func (c *ClickHouse) DeleteUserData(ctx context.Context, uid string) error {
	defer c.forgetAll() // нэр, сургалт, элсэлт олон газар өөрчлөгдөнө
	unlock, err := c.lock(ctx, "user:"+uid)
	if err != nil {
		return err
	}
	defer unlock()
	u, err := c.UserByID(ctx, uid)
	if err != nil {
		return err
	}
	key := "u:" + uid
	for _, t := range eraseByUser {
		if err := c.conn.Exec(ctx, "DELETE FROM "+t.table+" WHERE "+t.col+" = ?", uid); err != nil {
			return fmt.Errorf("erase %s: %w", t.table, err)
		}
	}
	if err := c.conn.Exec(ctx, "DELETE FROM board_rooms WHERE room = ?", key); err != nil { // цагаан самбар дээрх хувийн самбар
		return fmt.Errorf("erase board_rooms: %w", err)
	}
	// Багшийн өөрийн сургалтуудын журнал: суралцагчдад өгсөн нэр, бүлэг (course_student_meta), дүнгийн тохиргоо, гар дүн,
	// түүх (journal_config, journal_marks, journal_mark_log).
	var owned []string
	if err := c.query(ctx, "SELECT DISTINCT id FROM courses WHERE teacher_id = ?", []any{uid}, func(r driver.Rows) error {
		var id string
		if err := r.Scan(&id); err != nil {
			return err
		}
		owned = append(owned, id)
		return nil
	}); err != nil {
		return err
	}
	if len(owned) > 0 {
		for _, t := range eraseOwnedCourse {
			if err := c.conn.Exec(ctx, "DELETE FROM "+t+" WHERE has(?, course_id)", owned); err != nil {
				return fmt.Errorf("erase %s: %w", t, err)
			}
		}
	}
	for _, t := range []string{"message_reactions", "conversation_reads"} {
		if err := c.conn.Exec(ctx, "DELETE FROM "+t+" WHERE user_key = ?", key); err != nil {
			return fmt.Errorf("erase %s: %w", t, err)
		}
	}
	// Чат: өөрийн мессежүүдийг «устгагдсан» болгож (харагдах давхарга), хадгалсан нэр, агуулгыг арилгана.
	var ids []string
	var convs []string
	if err := c.query(ctx, "SELECT id, conversation_id FROM messages WHERE sender_id = ? OR (sender_id = '' AND sender = ? AND visitor_key = ?)",
		[]any{uid, SenderVisitor, key}, func(r driver.Rows) error {
			var id, conv string
			if err := r.Scan(&id, &conv); err != nil {
				return err
			}
			ids, convs = append(ids, id), append(convs, conv)
			return nil
		}); err != nil {
		return err
	}
	if len(ids) > 0 {
		b, err := c.conn.PrepareBatch(ctx, "INSERT INTO message_edits (message_id, conversation_id, body, deleted, edited_at, ver)")
		if err != nil {
			return err
		}
		now := time.Now().UTC()
		for i := range ids {
			if err := b.Append(ids[i], convs[i], "", true, now, ver()); err != nil {
				return err
			}
		}
		if err := b.Send(); err != nil {
			return err
		}
	}
	type stmt struct {
		sql  string
		args []any
	}
	alters := []stmt{
		{"ALTER TABLE conversations UPDATE visitor_name = ?, last_message = '' WHERE user_id = ? AND kind = ''", []any{DeletedName, uid}},
		{"ALTER TABLE slots UPDATE student_name = ?, note = '' WHERE student_id = ?", []any{DeletedName, uid}},
	}
	if len(ids) > 0 { // хадгалсан нэр, агуулга, бусдын хариултад иш татсан хэсэг
		alters = append(alters,
			stmt{"ALTER TABLE messages UPDATE sender_name = ?, body = '', attachment = '', reply_body = '' WHERE has(?, id)", []any{DeletedName, ids}},
			stmt{"ALTER TABLE messages UPDATE reply_body = '', reply_name = ? WHERE has(?, reply_to)", []any{DeletedName, ids}})
	}
	sync := clickhouse.Context(ctx, clickhouse.WithSettings(clickhouse.Settings{"mutations_sync": 2}))
	for _, q := range alters {
		if err := c.conn.Exec(sync, q.sql, q.args...); err != nil {
			return fmt.Errorf("anonymize: %w", err)
		}
	}
	anonymize(u)
	return c.writeUser(ctx, u, true)
}
