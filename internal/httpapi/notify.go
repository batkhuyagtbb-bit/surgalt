package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"surgalt/internal/store"
)

// Мэдэгдлийн төрлүүд
const (
	NotifProfileView = "profile_view"
	NotifCourseView  = "course_view"
	NotifLessonView  = "lesson_view"
	NotifBookView    = "book_view" // номын хуудсыг нээсэн (books.go)
	NotifEnroll      = "enroll"
	NotifPurchase    = "purchase"
	NotifMessage     = "message"
	NotifStorage     = "storage"
	NotifPhoneView   = "phone_view"
	NotifBooking     = "booking" // цаг захиалга (booking.go)
	NotifReport      = "report"  // чатын мэдүүлэг (moderation.go)
	NotifAccount     = "account" // бүртгэлийн аюулгүй байдал (нууц үг солигдсон г.м.; reset.go)
	NotifPayout      = "payout"  // багшийн орлого татах (payouts.go)
	NotifPlan        = "plan"    // багшийн системийн эрх: сунгасан, дуусах гэж буй (plans.go)
	// Нээлгэх хүсэлт (access_request.go): суралцагч → багш (Link "grant:<uid>:<сургалт>:<хичээл>"), багш нээсэн → суралцагч.
	NotifAccessRequest = "access_request"
	NotifAccessGranted = "access_granted"
)

type viewKey struct{ teacher, kind, id string }

type viewAgg struct {
	count       int64
	title, link string
	users       []string // нэвтэрсэн үзэгчид (дарааллаар, давхардалгүй, дээд тал нь maxViewUsers)
}

const maxViewUsers = 20

// viewPaidLesson — дотоод түлхүүр: үнэгүй биш (элссэн суралцагчийн үзсэн) хичээл. Мэдэгдлийн төрөл нь lesson_view
// хэвээр, гарчигт «үнэгүй» гэж бичихгүй.
const viewPaidLesson = "lesson_view:paid"

// notifier нь үзэлтүүдийг санах ойд нэгтгэж, flushEvery тутамд нэг мэдэгдэл болгоно.
// 10000 rps-д үзэлт бүрийг DB-д бичвэл сан хэт ачаалагдана — нэгтгэснээр
// 30 секундэд багш бүрт хамгийн ихдээ хэдхэн бичилт болно.
type notifier struct {
	mu      sync.Mutex
	views   map[viewKey]*viewAgg
	seen    map[string]struct{}  // ip|kind|id — нэг цонхонд нэг л удаа тоолно
	msgLast map[string]time.Time // яриа -> сүүлд мэдэгдсэн
	// багш|зочин -> утасны дугаарыг сүүлд нээсэн (phone.go)
	phoneSeen map[string]time.Time
}

const (
	flushEvery   = 30 * time.Second
	maxSeen      = 200_000
	msgThrottle  = 2 * time.Minute
	notifBodyLen = 140
)

func newNotifier() *notifier {
	return &notifier{views: map[viewKey]*viewAgg{}, seen: map[string]struct{}{}, msgLast: map[string]time.Time{}, phoneSeen: map[string]time.Time{}}
}

// trackView нь маш хурдан (зөвхөн map-д нэмнэ) тул халуун зам дээр аюулгүй.
// uid — нэвтэрсэн үзэгч (зочин бол хоосон): мэдэгдэлд нэр нь гарна.
func (s *Server) trackView(r *http.Request, uid, teacherID, kind, id, title, link string) {
	n := s.notif
	who := s.clientIP(r)
	if uid != "" {
		who = "u:" + uid
	}
	dedupe := who + "|" + kind + "|" + id
	n.mu.Lock()
	defer n.mu.Unlock()
	if len(n.seen) < maxSeen {
		if _, ok := n.seen[dedupe]; ok {
			return
		}
		n.seen[dedupe] = struct{}{}
	}
	k := viewKey{teacherID, kind, id}
	a := n.views[k]
	if a == nil {
		a = &viewAgg{title: title, link: link}
		n.views[k] = a
	}
	a.count++
	if uid != "" && len(a.users) < maxViewUsers && !slices.Contains(a.users, uid) {
		a.users = append(a.users, uid)
	}
}

// viewers — "Бат", "Бат, Дорж", "Бат, Дорж болон 3 зочин", "2 зочин" гэх мэт: хэн үзсэнийг нэрээр нь.
// Нэвтрээгүй хүнийг нэрлэх боломжгүй тул "зочин" гэж тоолно. Ганц нэртэй үзэгч бол ID-г нь буцаана (аватарт).
func (s *Server) viewers(ctx context.Context, a *viewAgg) (string, string) {
	const show = 3
	var names []string
	actor := ""
	for _, uid := range a.users {
		if len(names) == show {
			break
		}
		if nm := s.displayName(ctx, uid, ""); nm != "" {
			names = append(names, nm)
			actor = uid
		}
	}
	rest := a.count - int64(len(names))
	if len(names) == 0 {
		if a.count == 1 {
			return "Нэг зочин", ""
		}
		return fmt.Sprintf("%d зочин", a.count), ""
	}
	if len(names) != 1 || rest > 0 {
		actor = ""
	}
	out := strings.Join(names, ", ")
	if rest > 0 {
		kind := "зочин"
		if int64(len(a.users)) > int64(len(names)) {
			kind = "хүн" // үлдсэн дотор нэвтэрсэн хэрэглэгч ч бий
		}
		out += fmt.Sprintf(" болон өөр %d %s", rest, kind)
	}
	return out, actor
}

func (s *Server) notifyLoop(ctx context.Context) {
	t := time.NewTicker(flushEvery)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			s.flushViews(context.Background()) // зогсохдоо алдахгүй
			return
		case <-t.C:
			s.bgTick(func() { s.flushViews(ctx) })
		}
	}
}

func (s *Server) flushViews(ctx context.Context) {
	n := s.notif
	n.mu.Lock()
	views := n.views
	n.views, n.seen = map[viewKey]*viewAgg{}, map[string]struct{}{}
	for k, t := range n.msgLast {
		if time.Since(t) > msgThrottle {
			delete(n.msgLast, k)
		}
	}
	for k, t := range n.phoneSeen {
		if time.Since(t) > phoneRepeat {
			delete(n.phoneSeen, k)
		}
	}
	n.mu.Unlock()
	if len(views) == 0 {
		return
	}
	profile, course := map[string]int64{}, map[string]int64{}
	var out []*store.Notification
	nctx, ncancel := context.WithTimeout(ctx, 10*time.Second)
	defer ncancel()
	for k, a := range views {
		who, actor := s.viewers(nctx, a)
		nt := &store.Notification{UserID: k.teacher, Type: k.kind, Link: a.link, Count: a.count, ActorID: actor}
		switch k.kind {
		case NotifProfileView:
			profile[k.teacher] += a.count
			nt.Title = "🔥 " + who + " таны профайлыг үзлээ"
		case NotifCourseView:
			course[k.id] += a.count
			nt.Title = "👀 " + who + " сургалтыг тань үзлээ"
			nt.Body = a.title
		case NotifLessonView:
			nt.Title = "▶ " + who + " үнэгүй хичээлийг үзлээ"
			nt.Body = a.title
		case viewPaidLesson:
			nt.Type = NotifLessonView
			nt.Title = "▶ " + who + " хичээлийг үзлээ"
			nt.Body = a.title
		case NotifBookView:
			nt.Title = "📖 " + who + " номыг тань үзлээ"
			nt.Body = a.title
		}
		out = append(out, nt)
	}
	cctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	if err := s.store.IncViews(cctx, profile, course); err != nil {
		s.log.Warn("views flush", "err", err)
	}
	s.saveNotifs(cctx, out...)
}

// notify нь шууд мэдэгдэл (худалдан авалт, элсэлт, мессеж) илгээнэ.
func (s *Server) notify(ctx context.Context, ns ...*store.Notification) {
	cctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	s.saveNotifs(cctx, ns...)
}

func (s *Server) saveNotifs(ctx context.Context, ns ...*store.Notification) {
	if err := s.deliverNotifs(ctx, ns...); err != nil {
		s.log.Warn("notifications", "err", err)
	}
}

// deliverNotifs — мэдэгдлийг хадгалж түгээнэ; хадгалж чадаагүй бол алдааг буцаана (дуудагч хэрэглэгчид мэдэгдэх
// эсвэл давхардлын тэмдгээ буцаах ёстой үед: access_request.go).
func (s *Server) deliverNotifs(ctx context.Context, ns ...*store.Notification) error {
	if len(ns) == 0 {
		return nil
	}
	if err := s.store.AddNotifications(ctx, ns); err != nil {
		return err
	}
	if s.PublishNotif != nil {
		for _, n := range ns {
			s.PublishNotif(*n)
		}
	}
	// Гар утас: зөвхөн мэдэгдлийг үүсгэсэн хуулбар илгээнэ (PublishNotif олон хуулбарт nil, ClickHouse-оор түгдэг).
	s.pushNotifs(ns)
	return nil
}

func short(s string) string {
	if utf8.RuneCountInString(s) <= notifBodyLen {
		return s
	}
	return string([]rune(s)[:notifBodyLen]) + "…"
}

// msgFresh — яриа (ба чиглэл) тутамд 2 минутад нэг л мэдэгдэл: true бол мэдэгдэж болно.
func (s *Server) msgFresh(key string) bool {
	n := s.notif
	n.mu.Lock()
	defer n.mu.Unlock()
	if t, ok := n.msgLast[key]; ok && time.Since(t) < msgThrottle {
		return false
	}
	n.msgLast[key] = time.Now()
	return true
}

// notifyMessage: зочны мессежийг багшид, багшийн хариуг бүртгэлтэй суралцагчид (хувийн яриа) мэдэгдэнэ
// (яриа тутамд 2 минутад нэг удаа). Холбоос /me#chat=<яриа> — дарвал тухайн чат шууд нээгдэнэ.
func (s *Server) notifyMessage(ctx context.Context, conv *store.Conversation, m *store.Message) {
	if m.Sender == store.SenderTeacher {
		if conv.Kind == "" && conv.UserID != "" && s.msgFresh(conv.ID+":t") {
			who := m.SenderName
			if who == "" {
				who = "Багш"
			}
			s.notify(ctx, &store.Notification{UserID: conv.UserID, Type: NotifMessage, Count: 1, ActorID: m.SenderID,
				Title: "💬 " + who + " танд хариу бичлээ", Body: short(m.Body), Link: "/me#chat=" + conv.ID})
		}
		return
	}
	if m.Sender != store.SenderVisitor || !s.msgFresh(conv.ID) {
		return
	}
	title := "💬 " + conv.VisitorName + " танд бичлээ"
	if conv.Kind == store.ConvGroup {
		who := m.SenderName
		if who == "" {
			who = "Суралцагч"
		}
		title = "💬 " + who + " · " + conv.VisitorName + " бүлэгт бичлээ"
		if co, err := s.store.CourseByID(ctx, conv.CourseID); err == nil && len(co.Teachers) > 0 { // байгууллагын холбосон багш нарт ч
			s.notifyCourse(ctx, co, m.SenderID, store.Notification{Type: NotifMessage, Count: 1, ActorID: m.SenderID,
				Title: title, Body: short(m.Body), Link: "/me#chat=" + conv.ID})
			return
		}
	}
	s.notify(ctx, &store.Notification{UserID: conv.TeacherID, Type: NotifMessage, Count: 1, ActorID: m.SenderID,
		Title: title, Body: short(m.Body), Link: "/me#chat=" + conv.ID})
}

// notifyPeers — сурагч хоорондын хувийн яриа ба бүлэгт: илгээгчээс бусад оролцогчид мэдэгдэнэ.
func (s *Server) notifyPeers(ctx context.Context, conv *store.Conversation, m *store.Message) {
	var to []string
	switch conv.Kind {
	case store.ConvDM:
		if m.SenderID == conv.TeacherID {
			to = []string{conv.UserID}
		} else {
			to = []string{conv.TeacherID}
		}
	case store.ConvTeam:
		members, _ := s.store.TeamMembers(ctx, conv.ID)
		for _, u := range members {
			if u != m.SenderID {
				to = append(to, u)
			}
		}
	default:
		return
	}
	who := m.SenderName
	if who == "" {
		who = "Найз"
	}
	title := "💬 " + who + " танд бичлээ"
	if conv.Kind == store.ConvTeam {
		title = "💬 " + who + " · " + conv.VisitorName + " бүлэгт бичлээ"
	}
	for _, u := range to {
		s.notify(ctx, &store.Notification{UserID: u, Type: NotifMessage, Count: 1, ActorID: m.SenderID, Title: title, Body: short(m.Body), Link: "/me#chat=" + conv.ID})
	}
}

// mnLoc — Улаанбаатарын цаг (UTC+8, зуны цаг байхгүй): мэдэгдэлд цагийг хэрэглэгчийн цагаар бичнэ.
var mnLoc = time.FixedZone("ULAT", 8*3600)

// notifyPaid нь төлбөр баталгаажсаны дараа багш болон худалдан авагчид мэдэгдэнэ.
func (s *Server) notifyPaid(ctx context.Context, o *store.Order) {
	if o.TeacherID != "" {
		s.rosterChanged(o.TeacherID) // шинэ суралцагч багшийн жагсаалт, ангийн найзуудад харагдана
	}
	if !o.Platform() {
		defer s.instantPayout(context.WithoutCancel(ctx), o.TeacherID) // «Шууд» татах хуваарьтай багшид
	}
	if o.Kind == store.OrderKindPlan {
		s.planPaid(ctx, o)
		return
	}
	if o.Kind == store.OrderKindSlot {
		s.slotPaid(ctx, o)
		return
	}
	if o.Kind == store.OrderKindStorage {
		s.notify(ctx, &store.Notification{UserID: o.UserID, Type: NotifStorage, Count: 1,
			Title: "💾 Файлын сангийн багтаамж нэмэгдлээ", Body: fmt.Sprintf("%s · %d сар", sizeLabel(o.StorageMB), o.Months), Link: "/me#files"})
		return
	}
	if o.Kind == store.OrderKindBook || o.Kind == store.OrderKindBookDL {
		buyer := "Уншигч"
		if u, err := s.store.UserByID(ctx, o.UserID); err == nil {
			buyer = u.DisplayName
		}
		what, done := "", "✅ Номыг худалдаж авлаа — бүтнээр нь уншина уу"
		if o.Kind == store.OrderKindBookDL {
			what, done = " (татах эрх)", "✅ Номыг татаж авах эрх нээгдлээ — «Татаж авах» дарна уу"
		}
		cctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
		defer cancel()
		_ = s.store.AddBookEvent(cctx, store.BookEvent{BookID: o.BookID, TeacherID: o.TeacherID, UserID: o.UserID, UserName: buyer, Type: "purchase", Detail: money(o.Amount) + what})
		s.notify(ctx,
			&store.Notification{UserID: o.TeacherID, Type: NotifPurchase, Count: 1, ActorID: o.UserID, Title: fmt.Sprintf("📚 Ном зарагдлаа%s · %s", what, money(o.Amount)), Body: buyer + " — " + o.Title, Link: "/me#books"},
			&store.Notification{UserID: o.UserID, Type: NotifPurchase, Count: 1, ActorID: o.TeacherID, Title: done, Body: o.Title, Link: "/b/" + o.BookID})
		return
	}
	if o.Kind == store.OrderKindMeeting {
		buyer := "Суралцагч"
		if u, err := s.store.UserByID(ctx, o.UserID); err == nil {
			buyer = u.DisplayName
		}
		when := ""
		if m, err := s.store.MeetingByID(ctx, o.MeetingID); err == nil {
			when = " · " + m.StartsAt.In(mnLoc).Format("01/02 15:04")
		}
		s.notify(ctx,
			&store.Notification{UserID: o.TeacherID, Type: NotifPurchase, Count: 1, ActorID: o.UserID, Title: fmt.Sprintf("📹 Шууд хичээл зарагдлаа · %s", money(o.Amount)), Body: buyer + " — " + o.Title, Link: "/me#live"},
			&store.Notification{UserID: o.UserID, Type: NotifPurchase, Count: 1, ActorID: o.TeacherID, Title: "✅ Шууд хичээлд бүртгэгдлээ — эхлэх цагт «Нэгдэх» дарна уу", Body: o.Title + when, Link: "/c/" + o.CourseID + "#meet=" + o.MeetingID})
		return
	}
	title := o.Title
	if title == "" {
		if c, err := s.store.CourseByID(ctx, o.CourseID); err == nil {
			title = c.Title
		}
	}
	buyer := "Суралцагч"
	if u, err := s.store.UserByID(ctx, o.UserID); err == nil {
		buyer = u.DisplayName
	}
	s.notify(ctx,
		&store.Notification{UserID: o.TeacherID, Type: NotifPurchase, Count: 1, ActorID: o.UserID,
			Title: fmt.Sprintf("💰 Шинэ борлуулалт · %s", money(o.Amount)), Body: buyer + " — " + title, Link: "/me#overview"},
		&store.Notification{UserID: o.UserID, Type: NotifPurchase, Count: 1, ActorID: o.TeacherID,
			Title: "✅ Худалдан авалт амжилттай — үзэх эрх нээгдлээ", Body: title, Link: "/c/" + o.CourseID},
	)
}

// notifOut — мэдэгдэл + түүнийг үүсгэсэн хүний нэр, зураг (жагсаалтад аватар, дээр нь төрлийн жижиг тэмдэг).
type notifOut struct {
	store.Notification
	Actor *TeacherBrief `json:"actor,omitempty"`
}

func (s *Server) handleNotifications(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	// ?before=<id> — «Өмнөх мэдэгдлүүдийг харах»: тэр мэдэгдлээс хуучныг дараагийн хуудсаар.
	const page = 50
	before := r.URL.Query().Get("before")
	if before != "" && !lessonIDRe.MatchString(before) {
		writeErr(w, http.StatusBadRequest, "буруу мэдэгдэл")
		return
	}
	items, unread, err := s.store.Notifications(r.Context(), c.UID, before, page+1)
	if s.storeErr(w, r, err) {
		return
	}
	more := len(items) > page
	if more {
		items = items[:page]
	}
	var ids []string
	want := map[string]bool{}
	for _, n := range items {
		if n.ActorID != "" && !want[n.ActorID] {
			want[n.ActorID] = true
			ids = append(ids, n.ActorID)
		}
	}
	actors := map[string]*TeacherBrief{}
	if len(ids) > 0 {
		if us, err := s.store.UsersByIDs(r.Context(), ids); err == nil {
			for _, u := range us {
				actors[u.ID] = &TeacherBrief{ID: u.ID, Username: u.Username, DisplayName: u.DisplayName, AvatarURL: u.AvatarURL}
			}
		}
	}
	out := make([]notifOut, len(items))
	for i, n := range items {
		out[i] = notifOut{Notification: n, Actor: actors[n.ActorID]}
	}
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, map[string]any{"items": out, "unread": unread, "more": more})
}

// handleNotificationsRead: POST /api/me/notifications/read — {"id": "…"} бол тэр нэг мэдэгдлийг (дээр нь дарсан),
// хоосон бол бүгдийг уншсан болгоно («Бүгдийг уншсан болгох»).
func (s *Server) handleNotificationsRead(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var in struct {
		ID string `json:"id"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 1024)).Decode(&in); err != nil && !errors.Is(err, io.EOF) {
		writeErr(w, http.StatusBadRequest, "буруу хүсэлт")
		return
	}
	var err error
	switch {
	case in.ID == "":
		err = s.store.MarkNotificationsRead(r.Context(), c.UID)
	case len(in.ID) > 64:
		writeErr(w, http.StatusBadRequest, "буруу мэдэгдэл")
		return
	default:
		err = s.store.MarkNotificationRead(r.Context(), c.UID, in.ID)
	}
	if s.storeErr(w, r, err) {
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
