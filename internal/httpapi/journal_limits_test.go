package httpapi

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"reflect"
	"strings"
	"testing"

	"surgalt/internal/ratelimit"
	"surgalt/internal/store"
)

// ---- Ухаалаг журнал: хязгаар, tombstone, үл мэдэгдэх баганын ID, уншилтын алдаа, статистикийн кэш ----

// jgCol — гар баганын JSON (id "" бол сервер ононо).
func jgCol(id, title string, deleted bool) string {
	return fmt.Sprintf(`{"id":%q,"title":%q,"short":"","kind":"num","max":10,"cat":"","after":"","date":"","deleted":%t}`, id, title, deleted)
}

// jgCols — хариуны тохиргооны баганууд: id → deleted.
func jgCols(t *testing.T, r map[string]any) (ids []string, dead map[string]bool) {
	t.Helper()
	dead = map[string]bool{}
	cfg, _ := r["config"].(map[string]any)
	cols, _ := cfg["cols"].([]any)
	for _, x := range cols {
		c := x.(map[string]any)
		id, _ := c["id"].(string)
		ids = append(ids, id)
		dead[id] = c["deleted"] == true
	}
	return ids, dead
}

// Устгасан багана (tombstone) 100 гар баганын хязгаарт тооцогдохгүй: олон удаа нэмж/устгасан ч тохиргоо түгжигдэхгүй,
// tombstone 100-аас хэтрэхгүй (эхлээд гар дүнгүй эртнийх нь хасагдана, дүнтэй нь үлдэнэ). Хадгалсан тохиргоонд байхгүй
// ID-г сэргээж болохгүй (400), устгасан гэж ирвэл зүгээр хасна; хуучин ver-тэй бол 409.
func TestJournalConfigTombstonesAndUnknownIDs(t *testing.T) {
	srv, s, st := newPlanServer(t)
	s.jcfgLim = ratelimit.New(0, 0)
	ctx := context.Background()
	tt, _ := register(t, srv, "jtb_owner", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Tombstone","price":0,"published":true}`)
	jmLesson(t, srv, tt, cid, `{"title":"Нэг","is_free":true,"blocks":[{"id":"t001","type":"text","text":"Сайн"}]}`)
	s1, uid := register(t, srv, "jtb_s", "student")
	jmEnroll(t, srv, s1, cid)
	base := "/api/me/courses/" + cid + "/journal"
	put := func(ver uint64, cols string) (int, map[string]any) {
		return call(t, srv, "PUT", base+"/config", tt, jgConfig(ver, 70, true, cols))
	}

	// Эхний багана — гар дүнтэй болгоод устгана (дүнтэй tombstone).
	code, r := put(0, "["+jgCol("", "Дүнтэй", false)+"]")
	if code != http.StatusOK {
		t.Fatalf("эхний багана: %d %v", code, r)
	}
	ver := jgVer(t, r)
	ids, _ := jgCols(t, r)
	marked := ids[0]
	if code, r := call(t, srv, "POST", base+"/marks", tt, `{"src":"grid","edits":[{"uid":"`+uid+`","col":"`+marked+`","v":7,"base":0}]}`); code != http.StatusOK || jmLen(r["saved"]) != 1 {
		t.Fatalf("гар дүн: %d %v", code, r)
	}
	// 150 удаа: шинэ багана нэмж, өмнөхийг жагсаалтаас хасна (tombstone болно).
	for i := range 150 {
		code, r = put(ver, "["+jgCol("", fmt.Sprintf("Багана %d", i), false)+"]")
		if code != http.StatusOK {
			t.Fatalf("%d-р нэмэлт түгжигдлээ: %d %v", i, code, r)
		}
		ver = jgVer(t, r)
	}
	ids, dead := jgCols(t, r)
	nDead := 0
	for _, id := range ids {
		if dead[id] {
			nDead++
		}
	}
	if nDead != store.JournalMaxColsDeleted || len(ids) != store.JournalMaxColsDeleted+1 {
		t.Fatalf("tombstone %d (нийт %d), %d байх ёстой", nDead, len(ids), store.JournalMaxColsDeleted)
	}
	if !dead[marked] {
		t.Fatal("гар дүнтэй tombstone хасагдах ёсгүй (дүнгүй эртнийх нь эхлээд)")
	}

	// Дараалал: идэвхтэй багана эхэнд, tombstone-ууд хуучнаас шинэ рүү (дүнтэй эртний багана tombstone-уудын эхэнд).
	live := ids[0]
	if dead[live] || !dead[ids[1]] || ids[1] != marked {
		t.Fatalf("баганын дараалал: %v", ids)
	}

	// Хадгалсан тохиргоонд байхгүй ID: идэвхтэй бол 400, юу ч хадгалагдахгүй.
	code, r = put(ver, "["+jgCol(live, "Идэвхтэй", false)+","+jgCol("c_zzzzz", "Хуурамч", false)+"]")
	if code != http.StatusBadRequest || r["field"] != "cols" || !strings.Contains(fmt.Sprint(r["error"]), "багана олдсонгүй") {
		t.Fatalf("үл мэдэгдэх ID: %d %v", code, r)
	}
	if _, v, _ := st.JournalConfig(ctx, cid); v != ver {
		t.Fatal("үл мэдэгдэх ID-тэй тохиргоо хадгалагдлаа")
	}
	// dry_run ч мөн адил.
	if code, r := call(t, srv, "PUT", base+"/config?dry_run=1", tt, jgConfig(ver, 70, true, "["+jgCol("c_zzzzz", "Хуурамч", false)+"]")); code != http.StatusBadRequest {
		t.Fatalf("dry_run үл мэдэгдэх ID: %d %v", code, r)
	}
	// Хуучин ver + үл мэдэгдэх ID → 409 (одоогийн тохиргоотой), клиент шинэ тохиргоон дээр давтана.
	code, r = put(ver-1, "["+jgCol("c_zzzzz", "Хуурамч", false)+"]")
	if code != http.StatusConflict || jgVer(t, r) != ver {
		t.Fatalf("хуучин ver + үл мэдэгдэх ID: %d %v", code, r)
	}
	// Устгасан гэж ирсэн үл мэдэгдэх ID зүгээр хасагдана.
	code, r = put(ver, "["+jgCol(live, "Идэвхтэй", false)+","+jgCol("c_zzzzz", "Хуурамч", true)+"]")
	if code != http.StatusOK {
		t.Fatalf("устгасан үл мэдэгдэх ID: %d %v", code, r)
	}
	ver = jgVer(t, r)
	if ids2, _ := jgCols(t, r); strings.Contains(strings.Join(ids2, ","), "c_zzzzz") || len(ids2) != len(ids) {
		t.Fatalf("үл мэдэгдэх tombstone үлдлээ: %v", ids2)
	}
	// Дахин нэг багана нэмэхэд (tombstone 101) дүнгүй хамгийн эртний tombstone (ids[2]) хасагдана; түүний ID-г сэргээж болохгүй.
	code, r = put(ver, "["+jgCol("", "Шинэ", false)+"]")
	if code != http.StatusOK {
		t.Fatalf("шинэ багана: %d %v", code, r)
	}
	ver = jgVer(t, r)
	ids3, dead3 := jgCols(t, r)
	if strings.Contains(strings.Join(ids3, ","), ids[2]) || !dead3[marked] || !dead3[live] || len(ids3) != store.JournalMaxColsDeleted+1 {
		t.Fatalf("хэтрэлтийн цэвэрлэгээ: хассан %s, үлдсэн %d", ids[2], len(ids3))
	}
	if code, r := put(ver, "["+jgCol(ids[2], "Сэргээх", false)+"]"); code != http.StatusBadRequest {
		t.Fatalf("цэвэрлэгдсэн ID-г сэргээлээ: %d %v", code, r)
	}
	// Дүнтэй tombstone-ийг сэргээх боломжтой (ID хадгалагдсан), гар дүн нь эргэн харагдана.
	code, r = put(ver, "["+jgCol(marked, "Дүнтэй", false)+"]")
	if code != http.StatusOK {
		t.Fatalf("дүнтэй баганыг сэргээх: %d %v", code, r)
	}
	ver = jgVer(t, r)
	if mk, _ := jmGet(t, srv, tt, cid, "")["marks"].(map[string]any)[uid].(map[string]any); mk[marked] == nil {
		t.Fatalf("сэргээсэн баганын гар дүн: %v", mk)
	}
	// Хэт олон багана (> 200) шууд татгалзана.
	many := make([]string, store.JournalMaxCols+store.JournalMaxColsDeleted+1)
	for i := range many {
		many[i] = jgCol("", fmt.Sprintf("Б%d", i), false)
	}
	if code, r := put(ver, "["+strings.Join(many, ",")+"]"); code != http.StatusBadRequest {
		t.Fatalf("201 багана: %d %v", code, r)
	}
}

// Гар дүн: өөрчилсөн нүдний төсөв (Reserve/Refund) — өөрчлөгдөөгүй засвар төсөв идэхгүй; хэтэрвэл 429 + retry_after,
// Retry-After. Багцын 429 ч retry_after-тай. Тохиргооны PUT/dry_run хязгаартай.
func TestJournalMarksBudget(t *testing.T) {
	srv, s, _ := newPlanServer(t)
	s.markCells = ratelimit.New(1.0/3600, 5)
	tt, _ := register(t, srv, "jbu_owner", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Төсөв","price":0,"published":true}`)
	var lids []string
	for i := range 3 {
		lids = append(lids, jmLesson(t, srv, tt, cid, fmt.Sprintf(`{"title":"Хичээл %d","is_free":true,"blocks":[{"id":"t001","type":"text","text":"Сайн"}]}`, i)))
	}
	s1, uid := register(t, srv, "jbu_s", "student")
	jmEnroll(t, srv, s1, cid)
	path := "/api/me/courses/" + cid + "/journal/marks"
	vers := map[string]uint64{}
	post := func(m string, lessons ...string) (int, map[string]any) {
		ed := make([]string, len(lessons))
		for i, l := range lessons {
			ed[i] = fmt.Sprintf(`{"uid":%q,"col":"l:%s","m":%q,"base":%d}`, uid, l, m, vers[l])
		}
		code, r := call(t, srv, "POST", path, tt, `{"src":"grid","edits":[`+strings.Join(ed, ",")+`]}`)
		if code == http.StatusOK {
			for _, x := range r["saved"].([]any) {
				sv := x.(map[string]any)
				vers[strings.TrimPrefix(sv["col"].(string), "l:")] = uint64(sv["ver"].(float64))
			}
		}
		return code, r
	}
	// 3 өөрчлөлт (үлдэгдэл 2), ижил утгыг дахин (өөрчлөлтгүй — буцаагдана), 2 өөрчлөлт (үлдэгдэл 0).
	if code, r := post("EX", lids...); code != http.StatusOK || jmLen(r["saved"]) != 3 {
		t.Fatalf("эхний багц: %d %v", code, r)
	}
	for range 3 {
		if code, r := post("EX", lids...); code != http.StatusOK {
			t.Fatalf("өөрчлөлтгүй багц төсөв идэх ёсгүй: %d %v", code, r)
		}
	}
	if code, r := post("AB", lids[0], lids[1]); code != http.StatusOK || jmLen(r["saved"]) != 2 {
		t.Fatalf("үлдэгдэл 2: %d %v", code, r)
	}
	res, body := rawCall(t, srv, "POST", path, tt, []byte(fmt.Sprintf(`{"src":"grid","edits":[{"uid":%q,"col":"l:%s","m":"AB","base":%d}]}`, uid, lids[2], vers[lids[2]])))
	if res.StatusCode != http.StatusTooManyRequests || res.Header.Get("Retry-After") == "" ||
		!strings.Contains(string(body), "хоногийн хязгаар") || !strings.Contains(string(body), `"retry_after":`) {
		t.Fatalf("төсөв дууссан: %d %s %s", res.StatusCode, res.Header.Get("Retry-After"), body)
	}
	if ms, _ := s.store.JournalMarks(context.Background(), cid); ms[uid]["l:"+lids[2]].Mark != store.JournalMarkExcused {
		t.Fatal("429-ийн үед юу ч бичигдэх ёсгүй")
	}

	// Багцын хязгаар: 429 + retry_after.
	s.markLim = ratelimit.New(1.0/3600, 1)
	s.markCells = ratelimit.New(0, 0)
	if code, _ := post("", lids[2]); code != http.StatusOK {
		t.Fatalf("эхний багц: %d", code)
	}
	if code, r := post("EX", lids[2]); code != http.StatusTooManyRequests || r["retry_after"] == nil {
		t.Fatalf("багцын хязгаар: %d %v", code, r)
	}

	// Тохиргооны PUT, dry_run — нэг хязгаар.
	s.jcfgLim = ratelimit.New(1.0/3600, 2)
	if code, r := call(t, srv, "PUT", "/api/me/courses/"+cid+"/journal/config?dry_run=1", tt, jgConfig(0, 70, true, "[]")); code != http.StatusOK {
		t.Fatalf("dry_run: %d %v", code, r)
	}
	if code, r := call(t, srv, "PUT", "/api/me/courses/"+cid+"/journal/config", tt, jgConfig(0, 70, true, "[]")); code != http.StatusOK {
		t.Fatalf("PUT: %d %v", code, r)
	}
	if code, r := call(t, srv, "PUT", "/api/me/courses/"+cid+"/journal/config?dry_run=1", tt, jgConfig(0, 70, true, "[]")); code != http.StatusTooManyRequests || r["retry_after"] == nil {
		t.Fatalf("тохиргооны хязгаар: %d %v", code, r)
	}
}

// failJournalStore — JournalConfig/JournalMarks уншилт алдаатай store.
type failJournalStore struct{ store.Store }

var errJournalRead = errors.New("туршилтын уншилтын алдаа")

func (failJournalStore) JournalConfig(context.Context, string) (*store.JournalConfig, uint64, error) {
	return nil, 0, errJournalRead
}

func (failJournalStore) JournalMarks(context.Context, string) (map[string]map[string]store.JournalMark, error) {
	return nil, errJournalRead
}

// Дүнгийн тохиргоо/гар дүн уншиж чадахгүй бол журнал 500 биш: config null, marks {}, partial true.
func TestJournalGradingReadErrorPartial(t *testing.T) {
	srv, s, st := newPlanServer(t)
	tt, _ := register(t, srv, "jre_owner", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Алдаа","price":0,"published":true}`)
	jmLesson(t, srv, tt, cid, `{"title":"Нэг","is_free":true,"blocks":[{"id":"t001","type":"text","text":"Сайн"}]}`)
	s1, uid := register(t, srv, "jre_s", "student")
	jmEnroll(t, srv, s1, cid)
	if code, r := call(t, srv, "PUT", "/api/me/courses/"+cid+"/journal/config", tt, jgConfig(0, 70, true, "[]")); code != http.StatusOK {
		t.Fatalf("тохиргоо: %d %v", code, r)
	}
	s.store = failJournalStore{st}
	j := jmGet(t, srv, tt, cid, "")
	if j["config"] != nil || j["partial"] != true || jgLen(j["marks"]) != 0 || jgNum(t, j["config_ver"], "config_ver") != 0 || jmRow(j, uid) == nil || jmRow(j, uid)["grade"] != nil {
		t.Fatalf("уншилтын алдаатай журнал: config %v partial %v marks %v", j["config"], j["partial"], j["marks"])
	}
	s.store = st
}

// Хөлийн статистик: нэгтгэл, ver, gen, мөрийн гарын үсэг таарвал кэшээс; аль нэг нь өөрчлөгдвөл дахин тооцно.
func TestJournalStatsMemo(t *testing.T) {
	jr := &journalAgg{}
	var memo *journalStatsMemo
	g := &journalGrading{cfgVer: 1, gen: 1, marks: map[string]map[string]store.JournalMark{}, cols: map[string]bool{},
		memoSet: func(m *journalStatsMemo) { memo = m }}
	ptr := func(m map[string]*JournalStat) uintptr { return reflect.ValueOf(m).Pointer() }
	a := g.statsOf(jr, nil, 0, nil)
	if memo == nil {
		t.Fatal("статистик кэшлэгдсэнгүй")
	}
	g.memo = memo
	if b := g.statsOf(jr, nil, 0, nil); ptr(a) != ptr(b) {
		t.Fatal("ижил түлхүүрээр дахин тооцох ёсгүй")
	}
	for name, mod := range map[string]func(*journalGrading){
		"gen": func(x *journalGrading) { x.gen = 2 }, "ver": func(x *journalGrading) { x.cfgVer = 2 },
	} {
		x := *g
		mod(&x)
		if b := x.statsOf(jr, nil, 0, nil); ptr(a) == ptr(b) {
			t.Fatalf("%s өөрчлөгдсөн ч кэшээс", name)
		}
	}
	if b := g.statsOf(jr, nil, statsSigAdd(0, 0, false), nil); ptr(a) == ptr(b) {
		t.Fatal("мөрийн гарын үсэг өөр ч кэшээс")
	}
	if statsSigAdd(0, 3, false) == statsSigAdd(0, 3, true) {
		t.Fatal("хуучирсан эсэх гарын үсэгт тусах ёстой")
	}
}
