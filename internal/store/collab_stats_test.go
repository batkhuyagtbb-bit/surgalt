package store

import (
	"context"
	"fmt"
	"testing"
	"time"
)

// Бүлэг чатын нэгтгэл (buildChatStats — санах ой, ClickHouse хоёулаа үүгээр): спам тоологдохгүй (SPEC §5.4 #4).
func TestChatStatsSpam(t *testing.T) {
	day := time.Date(2026, 12, 1, 10, 0, 0, 0, time.Local)
	var rows []chatMsgRow
	for i := range 200 { // 200 ижил, 3 тэмдэгттэй мессеж
		rows = append(rows, chatMsgRow{ID: fmt.Sprintf("a%03d", i), Sender: SenderVisitor, SenderID: "spam", Body: "за аа", At: day.Add(time.Duration(i) * time.Second)})
	}
	for i := range 200 { // 200 өөр, урт мессеж нэг өдөрт
		rows = append(rows, chatMsgRow{ID: fmt.Sprintf("b%03d", i), Sender: SenderVisitor, SenderID: "long", Body: fmt.Sprintf("Энэ бол %d дахь утга бүхий урт мессеж", i),
			At: day.Add(time.Duration(i) * time.Second)})
	}
	for i := range 20 { // ижил урт мессежийг 20 удаа (том жижиг үсэг, хоосон зайгаар өөрчилсөн ч)
		body := "Маргааш хамт даалгавраа хийе"
		if i%2 == 1 {
			body = "  МАРГААШ   хамт даалгавраа  хийе "
		}
		rows = append(rows, chatMsgRow{ID: fmt.Sprintf("c%03d", i), Sender: SenderVisitor, SenderID: "echo", Body: body, At: day.Add(time.Duration(i) * time.Second)})
	}
	st := buildChatStats(rows, nil, nil, time.Time{})
	got := map[string]ChatDayStat{}
	for _, d := range st.Days {
		if _, dup := got[d.UserID]; dup {
			t.Fatalf("нэг өдөрт нэг мөр байх ёстой: %+v", st.Days)
		}
		got[d.UserID] = d
	}
	if d := got["spam"]; d.Msgs != 200 || d.Counted != 0 {
		t.Fatalf("богино ижил мессеж: %+v", d)
	}
	if d := got["long"]; d.Msgs != 200 || d.Counted != CollabChatDayCap || len(st.Days) != 3 {
		t.Fatalf("нэг өдрийн 200 урт мессеж 8-аар хязгаарлагдана, өдөр 1: %+v (%d мөр)", d, len(st.Days))
	}
	if d := got["echo"]; d.Counted != 1 {
		t.Fatalf("давтсан мессеж нэг л удаа: %+v", d)
	}
	// Хоёр өдөрт хуваавал өдөр бүр тусдаа хязгаартай; өмнөх өдөр бичсэнээ давтвал тоологдохгүй.
	rows = rows[:0]
	for i := range 12 {
		rows = append(rows, chatMsgRow{ID: fmt.Sprintf("d%03d", i), Sender: SenderVisitor, SenderID: "u", Body: fmt.Sprintf("Эхний өдрийн %d дахь урт мессеж", i), At: day.Add(time.Duration(i) * time.Minute)})
	}
	for i := range 3 {
		rows = append(rows, chatMsgRow{ID: fmt.Sprintf("e%03d", i), Sender: SenderVisitor, SenderID: "u", Body: fmt.Sprintf("Эхний өдрийн %d дахь урт мессеж", i), At: day.AddDate(0, 0, 1)})
	}
	rows = append(rows, chatMsgRow{ID: "f", Sender: SenderVisitor, SenderID: "u", Attachment: "/files/x.png", At: day.AddDate(0, 0, 1).Add(time.Hour)})
	st = buildChatStats(rows, nil, nil, time.Time{})
	if len(st.Days) != 2 || st.Days[0].Counted != 8 || st.Days[1].Counted != 1 || st.Days[1].Msgs != 4 {
		t.Fatalf("хоёр өдөр: %+v", st.Days)
	}
}

// Санах ойн store: устгасан ба багшийн мессеж тоологдохгүй, өөртөө болон багшид хариулсан нь «найздаа хариулсан» биш,
// хариу авсан найзууд (хариулт + реакц) давтагдашгүй, хугацааны шүүлт, өөр сургалт/хувийн яриа орохгүй (SPEC §5.4 #17 —
// ClickHouse хувилбар ижил buildChatStats-ийг ижил мөрүүд дээр дуудна; SQL-ийг тестээр биш, хянаж шалгана).
func TestGroupChatStatsMemory(t *testing.T) {
	ctx := context.Background()
	m := NewMemory()
	mk := func(name string, role Role) string {
		u := &User{Username: name, Email: name + "@x.mn", DisplayName: name, Role: role}
		if err := m.CreateUser(ctx, u); err != nil {
			t.Fatal(err)
		}
		return u.ID
	}
	tid, co := mk("teach", RoleTeacher), mk("coteach", RoleTeacher)
	a, b, c := mk("anu", RoleStudent), mk("bat", RoleStudent), mk("cecee", RoleStudent)
	course := &Course{TeacherID: tid, Title: "Анги", Published: true, Teachers: []string{co}}
	other := &Course{TeacherID: tid, Title: "Өөр", Published: true}
	for _, x := range []*Course{course, other} {
		if err := m.CreateCourse(ctx, x); err != nil {
			t.Fatal(err)
		}
	}
	conv, err := m.GetOrCreateGroupConversation(ctx, tid, course.ID, "Анги")
	if err != nil {
		t.Fatal(err)
	}
	conv2, err := m.GetOrCreateGroupConversation(ctx, tid, other.ID, "Өөр")
	if err != nil {
		t.Fatal(err)
	}
	send := func(cv, sender, uid, body, reply string) string {
		t.Helper()
		msg := &Message{ConversationID: cv, Sender: sender, SenderID: uid, Body: body, ReplyTo: reply}
		if err := m.AddMessage(ctx, msg); err != nil {
			t.Fatal(err)
		}
		return msg.ID
	}
	long := func(s string) string { return s + " — энэ бол хангалттай урт мессеж" }
	a1 := send(conv.ID, SenderVisitor, a, long("Анугийн асуулт"), "")
	t1 := send(conv.ID, SenderTeacher, tid, long("Багшийн зар"), "")
	c1 := send(conv.ID, SenderVisitor, co, long("Хамтран заагчийн зар"), "") // хамтран заагч: teachers жагсаалтаар хасагдана
	b1 := send(conv.ID, SenderVisitor, b, long("Батын хариулт"), a1)         // найздаа хариулсан
	send(conv.ID, SenderVisitor, b, "ok", t1)                                // багшид хариулсан — тоологдохгүй
	send(conv.ID, SenderVisitor, b, long("Хамтран заагчид хариулав"), c1)    // багшид хариулсан — тоологдохгүй
	send(conv.ID, SenderVisitor, a, long("Өөртөө хариулав"), a1)             // өөртөө — тоологдохгүй
	del := send(conv.ID, SenderVisitor, c, long("Устгах мессеж"), a1)        // устгана
	send(conv.ID, SenderVisitor, c, long("Цэцээгийн хариулт"), b1)
	send(conv2.ID, SenderVisitor, a, long("Өөр сургалтын мессеж"), "")
	if err := m.DeleteMessage(ctx, conv.ID, del); err != nil {
		t.Fatal(err)
	}
	react := func(mid, uid, emoji string) {
		t.Helper()
		if err := m.ReactMessage(ctx, conv.ID, mid, "u:"+uid, "x", emoji); err != nil {
			t.Fatal(err)
		}
	}
	react(a1, c, "👍")   // Ану: Цэцээгээс реакц
	react(a1, b, "❤️")  // Бат аль хэдийн хариулсан — давхар тоологдохгүй
	react(a1, tid, "👍") // багшийн реакц орохгүй
	react(a1, a, "👍")   // өөрийн реакц орохгүй
	react(b1, a, "👍")
	react(b1, a, "") // авсан реакц — орохгүй
	teachers := []string{tid, co}
	st, err := m.GroupChatStats(ctx, course.ID, tid, teachers, time.Time{})
	if err != nil {
		t.Fatal(err)
	}
	by := map[string]ChatDayStat{}
	for _, d := range st.Days {
		by[d.UserID] = d
	}
	if len(by) != 3 || by[tid].Msgs != 0 || by[co].Msgs != 0 {
		t.Fatalf("багш нар орох ёсгүй: %+v", st.Days)
	}
	if d := by[a]; d.Msgs != 2 || d.Counted != 2 || d.Replies != 0 {
		t.Fatalf("Ану: %+v", d)
	}
	if d := by[b]; d.Msgs != 3 || d.Counted != 2 || d.Replies != 1 {
		t.Fatalf("Бат: %+v", d)
	}
	if d := by[c]; d.Msgs != 1 || d.Counted != 1 || d.Replies != 1 {
		t.Fatalf("Цэцээ (устгасан мессеж орохгүй): %+v", d)
	}
	if st.Uptake[a] != 2 || st.Uptake[b] != 1 || st.Uptake[c] != 0 || len(st.Uptake) != 2 || st.Partial {
		t.Fatalf("хариу авсан найзууд: %+v", st.Uptake)
	}
	// Хугацааны шүүлт: ирээдүйгээс хойш — хоосон; өөр эзэмшигчийн ID-гаар — хоосон.
	if st, _ := m.GroupChatStats(ctx, course.ID, tid, teachers, time.Now().Add(time.Hour)); len(st.Days) != 0 || len(st.Uptake) != 0 {
		t.Fatalf("хугацаанаас гадуур: %+v", st)
	}
	if st, _ := m.GroupChatStats(ctx, course.ID, "nobody", teachers, time.Time{}); len(st.Days) != 0 {
		t.Fatalf("өөр эзэмшигч: %+v", st)
	}
	if st, _ := m.GroupChatStats(ctx, other.ID, tid, teachers, time.Time{}); len(st.Days) != 1 || st.Days[0].UserID != a || st.Days[0].Counted != 1 {
		t.Fatalf("өөр сургалт: %+v", st)
	}
}

// Хэлэлцүүлгийн хөнгөн мөрүүд: устгасан нь тэмдэгтэй (хариултын эхийг олоход), зөвхөн өгөгдсөн хичээлүүд, уртыг тэмдэгтээр.
func TestCourseCommentRowsMemory(t *testing.T) {
	ctx := context.Background()
	m := NewMemory()
	add := func(lesson, uid, parent, body string) string {
		t.Helper()
		cm := &Comment{CourseID: "c1", LessonID: lesson, TeacherID: "t", UserID: uid, UserName: uid, ParentID: parent, Body: body}
		if err := m.AddComment(ctx, cm); err != nil {
			t.Fatal(err)
		}
		return cm.ID
	}
	p := add("l1", "u1", "", "Сайн байна уу")
	r := add("l1", "u2", p, "Тийм")
	add("l2", "u3", "", "өөр хичээл")
	add("l9", "u4", "", "хүрээнээс гадуур")
	if err := m.DeleteComment(ctx, p); err != nil {
		t.Fatal(err)
	}
	rows, err := m.CourseCommentRows(ctx, []string{"l1", "l2"})
	if err != nil || len(rows) != 3 {
		t.Fatalf("мөр: %v %+v", err, rows)
	}
	by := map[string]CommentRow{}
	for _, x := range rows {
		by[x.ID] = x
	}
	if x := by[p]; !x.Deleted || x.Runes != 13 || x.UserID != "u1" || x.CreatedAt.IsZero() {
		t.Fatalf("устгасан эх: %+v", x)
	}
	if x := by[r]; x.Deleted || x.ParentID != p || x.Runes != 4 || x.LessonID != "l1" {
		t.Fatalf("хариулт: %+v", x)
	}
	if rows, _ := m.CourseCommentRows(ctx, nil); len(rows) != 0 {
		t.Fatalf("хичээлгүй: %+v", rows)
	}
}
