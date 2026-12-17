package httpapi

import (
	"context"
	"net/http"
	"slices"
	"sort"
	"strings"
	"sync"
	"time"

	"surgalt/internal/chat"
	"surgalt/internal/store"
)

// Багшийн онлайн төлөв: нэвтэрсэн хэрэглэгч сайтын аль ч хуудсанд нэг WebSocket холболттой (чат, мэдэгдэл),
// тиймээс нээлттэй холболт = одоо сайтад байна. Сүүлд гарсан мөчийг санах ойд хадгална (сервер дахин асахад цэвэрлэгдэнэ).
type presence struct {
	last sync.Map // uid -> time.Time
	book contactBook
}

func (p *presence) left(uid string) { p.last.Store(uid, time.Now().UTC()) }

func (p *presence) lastSeen(uid string) (time.Time, bool) {
	v, ok := p.last.Load(uid)
	if !ok {
		return time.Time{}, false
	}
	return v.(time.Time), true
}

// watching — суралцагч яг одоо аль хичээлийг үзэж байгаа (санах ойд). Идэвхийн сесс эхлэхэд бичигдэж, beat бүрт
// (15 сек) шинэчлэгдэнэ; watchTTL дотор beat ирээгүй бол хүчингүй. Зөвхөн тухайн сургалтын багш нарт харагдана.
type watching struct {
	CourseID string `json:"course_id"`
	LessonID string `json:"lesson_id"`
	Course   string `json:"course"`
	Lesson   string `json:"lesson"`
	Kind     string `json:"kind"` // lesson | exam
	teachers []string
	at       time.Time
}

const watchTTL = 50 * time.Second

type watchBook struct{ m sync.Map } // uid -> *watching

func (b *watchBook) set(uid string, w *watching) { w.at = time.Now(); b.m.Store(uid, w) }

// clear — бичлэгийг арилгаж, хэнд харагдаж байсныг (багш нар) буцаана.
func (b *watchBook) clear(uid string) []string {
	if v, ok := b.m.LoadAndDelete(uid); ok {
		return v.(*watching).teachers
	}
	return nil
}

// touch — beat ирлээ: бичлэгийг сунгана. Сервер дахин ассаны дараа бичлэг байхгүй бол сессээс сэргээнэ.
func (b *watchBook) touch(sess *store.StudySession) {
	if v, ok := b.m.Load(sess.UserID); ok {
		if w := v.(*watching); w.LessonID == sess.LessonID {
			nw := *w
			b.set(sess.UserID, &nw)
			return
		}
	}
	b.set(sess.UserID, &watching{CourseID: sess.CourseID, LessonID: sess.LessonID, Lesson: sess.Title, Kind: sess.Kind, teachers: []string{sess.TeacherID}})
}

// get — viewer нь тухайн сургалтын багш бол суралцагчийн одоо үзэж буй хичээл.
func (b *watchBook) get(uid, viewer string) *watching {
	v, ok := b.m.Load(uid)
	if !ok {
		return nil
	}
	w := v.(*watching)
	if time.Since(w.at) > watchTTL {
		b.m.CompareAndDelete(uid, v)
		return nil
	}
	if !slices.Contains(w.teachers, viewer) {
		return nil
	}
	return w
}

// contactBook — хэрэглэгч бүрд чатын жагсаалтад нь аль хэдийн харуулсан хүмүүс (яриа, суралцагчид, багш нар,
// ангийн найзууд). Онлайн төлөвийг зөвхөн тэдэнд нь өгнө: гадны хүн ID таамаглаж хэн сайтад байгааг шалгаж чадахгүй.
// Санах ойд л хадгална; 24 цаг жагсаалтаа ачаалаагүй хэрэглэгчийнх цэвэрлэгдэнэ.
type contactBook struct {
	mu    sync.Mutex
	m     map[string]*contactSet
	rev   map[string]map[string]struct{} // id -> түүнийг жагсаалтдаа харсан хүмүүс (төлөв өөрчлөгдөхөд хэнд мэдэгдэх)
	prune time.Time
}

type contactSet struct {
	stu map[string]struct{} // эдгээрээс миний суралцагчид (багшид л): аль хэсэгт байгааг нь харна
	ids map[string]struct{}
	at  time.Time
}

const (
	contactTTL  = 24 * time.Hour
	maxContacts = 5000
)

func (b *contactBook) add(uid string, ids ...string) {
	if uid == "" || len(ids) == 0 {
		return
	}
	now := time.Now()
	b.mu.Lock()
	defer b.mu.Unlock()
	if b.m == nil {
		b.m = map[string]*contactSet{}
	}
	if b.rev == nil {
		b.rev = map[string]map[string]struct{}{}
	}
	if now.Sub(b.prune) > 10*time.Minute {
		b.prune = now
		for k, cs := range b.m {
			if now.Sub(cs.at) > contactTTL {
				for id := range cs.ids {
					if delete(b.rev[id], k); len(b.rev[id]) == 0 {
						delete(b.rev, id)
					}
				}
				delete(b.m, k)
			}
		}
	}
	cs := b.m[uid]
	if cs == nil {
		cs = &contactSet{ids: map[string]struct{}{}}
		b.m[uid] = cs
	}
	cs.at = now
	for _, id := range ids {
		if id != "" && id != uid && len(cs.ids) < maxContacts {
			cs.ids[id] = struct{}{}
			if b.rev[id] == nil {
				b.rev[id] = map[string]struct{}{}
			}
			b.rev[id][uid] = struct{}{}
		}
	}
}

// viewers — id-г жагсаалтдаа харсан хүмүүс; studentsOnly бол зөвхөн түүнийг суралцагчаа гэж харсан багш нар.
func (b *contactBook) viewers(id string, studentsOnly bool) []string {
	b.mu.Lock()
	defer b.mu.Unlock()
	out := make([]string, 0, len(b.rev[id]))
	for v := range b.rev[id] {
		if studentsOnly {
			if cs := b.m[v]; cs == nil || cs.stu == nil {
				continue
			} else if _, ok := cs.stu[id]; !ok {
				continue
			}
		}
		out = append(out, v)
	}
	return out
}

// Төлөв өөрчлөгдөхөд сонирхсон хүмүүсийн нээлттэй холболт руу хоосон дохио түлхэнэ: клиент /api/me/presence-ээс
// дахин уншина (хэнд юу харагдах дүрэм ганц тэнд). Дохио өөрөө ямар ч мэдээлэл агуулахгүй.
var presenceEvent = map[string]string{"type": "presence"}

// presenceChanged — uid онлайн/офлайн болсон (studentsOnly=false) эсвэл өөр хэсэгт шилжсэн (true: багш нарт нь л).
func (s *Server) presenceChanged(uid string, studentsOnly bool) {
	s.hub.SendUsers(s.seen.book.viewers(uid, studentsOnly), presenceEvent)
}

// offlineGrace — хуудас солих бүрт холболт хоромхон тасардаг тул «гарлаа» гэж мэдэгдэхээс өмнө хүлээх хугацаа.
const offlineGrace = 4 * time.Second

func (s *Server) wentOffline(uid string) {
	time.AfterFunc(offlineGrace, func() {
		if !s.online(uid) {
			s.presenceChanged(uid, false)
		}
	})
}

// addStudents — багшийн суралцагчдын жагсаалтаас: харилцагч + «миний суралцагч» тэмдэг.
func (b *contactBook) addStudents(uid string, ids ...string) {
	b.add(uid, ids...)
	b.mu.Lock()
	defer b.mu.Unlock()
	cs := b.m[uid]
	if cs == nil {
		return
	}
	if cs.stu == nil {
		cs.stu = map[string]struct{}{}
	}
	for _, id := range ids {
		if _, ok := cs.ids[id]; ok {
			cs.stu[id] = struct{}{}
		}
	}
}

func (b *contactBook) isStudent(uid, id string) bool {
	b.mu.Lock()
	defer b.mu.Unlock()
	cs := b.m[uid]
	if cs == nil {
		return false
	}
	_, ok := cs.stu[id]
	return ok
}

// whereActs — хуудасны доторх үйлдэл (замд тусдаггүй цонх): клиент зөвхөн түлхүүрийг илгээнэ, бичвэрийг сервер өгнө.
var whereActs = map[string]string{
	"cards":  "Flash card давтаж байна",
	"notes":  "Тэмдэглэлээ давтаж байна",
	"review": "Хичээлээ давтаж байна",
	"search": "Сургалт хайж байна",
	"notifs": "Мэдэгдлээ харж байна",
	"chat":   "Чат",
	"pay":    "Төлбөр төлж байна",
	"tutor":  "AI туслахаас асууж байна",
}

// homeSections — нүүр хуудасны (суралцагчийн самбар) хэсгүүд: #my-… зангуу.
var homeSections = map[string]string{
	"my-courses":  "Миний сургалтууд",
	"my-lessons":  "Дангаар авсан хичээлүүд",
	"my-study":    "Суралцах явцаа харж байна",
	"my-tasks":    "Даалгавар, шалгалт",
	"my-live":     "Шууд хичээл",
	"my-gifts":    "Системийн бэлэг · эрэмбэ",
	"my-rank":     "Системийн бэлэг · эрэмбэ",
	"my-teachers": "Миний багш нар",
	"my-chats":    "Чат",
	"my-pending":  "Төлбөр хүлээгдэж буй",
	"cards":       "Flash card давтаж байна",
}

// whereLabel — хуудасны зам (ба хуудасны доторх үйлдэл)-аас «сайтын яг аль хэсэгт байгаа»-г гаргана. Бичвэрийг
// сервер өөрөө зохиодог тул суралцагч багшид дурын үг харуулж чадахгүй. Апп мөн адил вэбийн замаар мэдэгдэнэ.
func (s *Server) whereLabel(ctx context.Context, path, hash, act string) string {
	if l, ok := whereActs[act]; ok {
		return l
	}
	seg := strings.Split(strings.Trim(path, "/"), "/")
	hash = strings.TrimPrefix(hash, "#")
	key, _, _ := strings.Cut(hash, "=")
	switch seg[0] {
	case "":
		if l, ok := homeSections[key]; ok {
			return "Нүүр хуудас · " + l
		}
		return "Нүүр хуудас"
	case "c":
		l := "Сургалтын хуудас"
		if key == "chat" {
			l = "Сургалтын бүлэг чат"
		}
		if len(seg) > 1 {
			if c, err := s.publicCourse(ctx, seg[1]); err == nil {
				return l + " · " + c.Data.Course.Title
			}
		}
		return l
	case "t":
		l := "Багшийн профайл үзэж байна"
		if key == "chat" {
			l = "Багштай чатлаж байна"
		}
		if len(seg) > 1 {
			if p, err := s.publicProfile(ctx, seg[1]); err == nil && p.Data.Teacher.DisplayName != "" {
				return l + " · " + p.Data.Teacher.DisplayName
			}
		}
		return l
	case "b":
		if len(seg) > 1 {
			if b, err := s.store.BookByID(ctx, seg[1]); err == nil && b.Published {
				return "Ном уншиж байна · " + b.Title
			}
		}
		return "Номын хуудас"
	case "lab":
		return "Виртуал лаборатори"
	case "gamelab":
		return "Тоглоомын лаборатори"
	case "ar":
		return "AR / 3D загвар"
	case "me", "studio":
		switch key {
		case "chat":
			return "Чат"
		case "notifications":
			return "Мэдэгдлээ харж байна"
		case "profile", "settings", "edit", "about":
			return "Профайлаа засаж байна"
		}
		return "Миний хуудас"
	case "pay":
		return "Төлбөр төлж байна"
	case "search":
		return "Сургалт хайж байна"
	}
	return "Сайтад байна"
}

// handleMyWhere: POST /api/me/where {path, hash, act} — хуудас нээх, таб солих, цонх (flash card г.м) нээх бүрт:
// одоо сайтын аль хэсэгт байгаа. Санах ойд л хадгална; зөвхөн багш нь (суралцагчдынхаа) харна.
func (s *Server) handleMyWhere(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var in struct {
		Path string `json:"path"`
		Hash string `json:"hash"`
		Act  string `json:"act"`
	}
	if !decode(w, r, &in) {
		return
	}
	if len(in.Path) > 200 || len(in.Hash) > 200 || len(in.Act) > 20 {
		writeErr(w, http.StatusBadRequest, "зам хэт урт")
		return
	}
	label := s.whereLabel(r.Context(), in.Path, in.Hash, in.Act)
	if old, _ := s.where.Swap(c.UID, label); old != label {
		s.presenceChanged(c.UID, true)
	}
	w.WriteHeader(http.StatusNoContent)
}

func (b *contactBook) list(uid string) []string {
	b.mu.Lock()
	defer b.mu.Unlock()
	cs := b.m[uid]
	if cs == nil || time.Since(cs.at) > contactTTL {
		return nil
	}
	out := make([]string, 0, len(cs.ids))
	for id := range cs.ids {
		out = append(out, id)
	}
	return out
}

// knowConvs — хувийн яриа, ангийн найзын ярианы нөгөө талыг харилцагчид нэмнэ (бүлэг чатыг үл тооно).
func (s *Server) knowConvs(uid string, convs []store.Conversation) {
	ids := make([]string, 0, len(convs))
	for _, cv := range convs {
		switch cv.Kind {
		case "", store.ConvDM:
			if cv.TeacherID == uid {
				ids = append(ids, cv.UserID)
			} else {
				ids = append(ids, cv.TeacherID)
			}
		}
	}
	s.seen.book.add(uid, ids...)
}

// handleMyPresence: GET /api/me/presence → {"online": [uid…], "seen": {uid: time}, "watching": {uid: {course, lesson…}}, "where": {uid: "хэсэг"}} — чатын жагсаалтын хүмүүсээс
// хэн одоо сайтад байгаа (нээлттэй WebSocket), хэн сүүлийн 24 цагт идэвхтэй байсан.
func (s *Server) handleMyPresence(w http.ResponseWriter, r *http.Request) {
	c, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	online, seen, watch, where := []string{}, map[string]time.Time{}, map[string]*watching{}, map[string]string{}
	for _, id := range s.seen.book.list(c.UID) {
		if w := s.watch.get(id, c.UID); w != nil { // аппаас үзэж буй (WebSocket-гүй) суралцагч ч гэсэн
			watch[id] = w
		}
		if s.hub.Online(chat.TeacherKey(id)) { // бүртгэлтэй хэрэглэгч бүр өөрийн ID-н сувагт холбогддог
			online = append(online, id)
			if v, ok := s.where.Load(id); ok && s.seen.book.isStudent(c.UID, id) {
				where[id] = v.(string)
			}
		} else if watch[id] != nil {
			online = append(online, id)
		} else if t, ok := s.seen.lastSeen(id); ok && time.Since(t) < 24*time.Hour {
			seen[id] = t
		}
	}
	sort.Strings(online)
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, map[string]any{"online": online, "seen": seen, "watching": watch, "where": where})
}

// handleTeacherPresence: GET /api/teachers/{username}/presence → {"online": bool, "last_seen"?: time}
func (s *Server) handleTeacherPresence(w http.ResponseWriter, r *http.Request) {
	p, err := s.publicProfile(r.Context(), r.PathValue("username"))
	if s.storeErr(w, r, err) {
		return
	}
	id := p.Data.Teacher.ID
	online := s.hub.Online(chat.TeacherKey(id))
	out := map[string]any{"online": online}
	if t, ok := s.seen.lastSeen(id); ok && !online {
		out["last_seen"] = t
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, out)
}

// handleHideChat: DELETE /api/chat/{id} — «Чат устгах»: яриаг зөвхөн өөрийн жагсаалтаас устгана.
// Өмнөх мессеж танд харагдахгүй болно; нөгөө тал яриагаа хэвээр харна, шинэ мессеж ирвэл яриа дахин гарна.
func (s *Server) handleHideChat(w http.ResponseWriter, r *http.Request) {
	c, conv, _, ok := s.loadConv(w, r)
	if !ok {
		return
	}
	if err := s.store.HideChat(r.Context(), c.UID, conv.ID, time.Now()); s.storeErr(w, r, err) {
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"hidden": true})
}

// dropHiddenConvs — хэрэглэгчийн устгасан яриаг (устгаснаас хойш шинэ мессеж ирээгүй бол) жагсаалтаас хасна.
func (s *Server) dropHiddenConvs(ctx context.Context, uid string, convs []store.Conversation) []store.Conversation {
	hides, err := s.store.ChatHides(ctx, uid)
	if err != nil || len(hides) == 0 {
		return convs
	}
	out := make([]store.Conversation, 0, len(convs))
	for _, cv := range convs {
		if at, ok := hides[cv.ID]; ok && !cv.LastMessageAt.After(at) {
			continue
		}
		out = append(out, cv)
	}
	return out
}

// dropHiddenMsgs — устгасан ярианы тэр мөчөөс өмнөх мессежийг хасна (зөвхөн устгасан хүнд).
func (s *Server) dropHiddenMsgs(ctx context.Context, uid, convID string, msgs []store.Message) []store.Message {
	if uid == "" {
		return msgs
	}
	at, err := s.store.ChatHideAt(ctx, uid, convID)
	if err != nil || at.IsZero() {
		return msgs
	}
	out := make([]store.Message, 0, len(msgs))
	for _, m := range msgs {
		if m.CreatedAt.After(at) {
			out = append(out, m)
		}
	}
	return out
}
