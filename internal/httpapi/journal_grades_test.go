package httpapi

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"testing"

	"surgalt/internal/store"
)

// ---- Ухаалаг журнал: дүнгийн тохиргоо, гар дүн — HTTP түвшний тест ----

const jgCats = `[{"id":"exam","name":"Шалгалт","w":40},{"id":"asg","name":"Даалгавар","w":30},{"id":"manual","name":"Гар дүн","w":20},{"id":"lesson","name":"Хичээл (идэвх)","w":10}]`

// jgConfig — «Нэгдсэн хувь» оруулахад вэбийн илгээх анхдагч тохиргоо (A1) + баганууд.
func jgConfig(ver uint64, outOf float64, on bool, cols string) string {
	return fmt.Sprintf(`{"ver":%d,"config":{"v":1,"on":%t,"mode":"avg","out_of":%s,"cats":%s,"lesson_cat":{},"cols":%s,"scale":{"preset":"pct"},"pass":60,"missing":"zero","round":1}}`,
		ver, on, gradeFmt(outOf), jgCats, cols)
}

func jgNum(t *testing.T, v any, what string) float64 {
	t.Helper()
	f, ok := v.(float64)
	if !ok {
		t.Fatalf("%s: тоо биш %v", what, v)
	}
	return f
}

func jgLen(v any) int {
	switch x := v.(type) {
	case []any:
		return len(x)
	case map[string]any:
		return len(x)
	}
	return 0
}

// jgVer — ver нь JSON тоогоор (JavaScript Number) алдагдалгүй байх ёстой (< 2^53).
func jgVer(t *testing.T, r map[string]any) uint64 {
	t.Helper()
	f := jgNum(t, r["ver"], "ver")
	if f <= 0 || f >= store.JournalVerMax {
		t.Fatalf("ver JavaScript-д алдагдана: %v", f)
	}
	return uint64(f)
}

func TestJournalGradesAuth(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "jga_owner", "teacher")
	tc, _ := register(t, srv, "jga_co", "teacher")
	tx, _ := register(t, srv, "jga_other", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Эрх","price":0,"published":true}`)
	jmLesson(t, srv, tt, cid, `{"title":"Нэг","is_free":true,"blocks":[{"id":"t001","type":"text","text":"Сайн"}]}`)
	s1, uid := register(t, srv, "jga_s", "student")
	jmEnroll(t, srv, s1, cid)
	if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/share", tt, `{"who":"@jga_co","mode":"edit"}`); code != http.StatusCreated {
		t.Fatalf("хамтран заагч: %d %v", code, r)
	}
	base := "/api/me/courses/" + cid + "/journal"
	routes := []struct{ method, path, body string }{
		{"PUT", base + "/config", jgConfig(0, 70, true, "[]")},
		{"PUT", base + "/config?dry_run=1", jgConfig(0, 70, true, "[]")},
		{"POST", base + "/marks", `{"src":"grid","edits":[{"uid":"` + uid + `","col":"l:x","m":"EX","base":0}]}`},
	}
	for _, rt := range routes {
		if code, r := call(t, srv, rt.method, rt.path, "", rt.body); code != http.StatusUnauthorized {
			t.Fatalf("нэвтрээгүй %s %s: %d %v", rt.method, rt.path, code, r)
		}
		code, r := call(t, srv, rt.method, rt.path, s1, rt.body)
		jmFail(t, "суралцагч "+rt.method+" "+rt.path, code, r, 403, "энэ үйлдлийг зөвхөн багш хийх боломжтой")
		code, r = call(t, srv, rt.method, rt.path, tx, rt.body)
		jmFail(t, "өөр багш "+rt.method+" "+rt.path, code, r, 404, "мэдээлэл олдсонгүй — устгагдсан байж магадгүй")
	}
	if cfg, _, _ := st.JournalConfig(context.Background(), cid); cfg != nil {
		t.Fatalf("татгалзсан хүсэлт тохиргоо бичлээ: %+v", cfg)
	}
	if code, _ := call(t, srv, "GET", base, s1, ""); code != http.StatusForbidden {
		t.Fatal("суралцагч журнал (дүн, гар дүн) уншиж болохгүй")
	}
	// Хамтран заагч зөвшөөрөгдөнө.
	code, r := call(t, srv, "PUT", base+"/config", tc, jgConfig(0, 70, true, "[]"))
	if code != http.StatusOK {
		t.Fatalf("хамтран заагч тохиргоо: %d %v", code, r)
	}
	code, r = call(t, srv, "POST", base+"/marks", tc, `{"src":"grid","edits":[{"uid":"`+uid+`","col":"l:nope","m":"EX","base":0}]}`)
	if code != http.StatusOK || jmLen(r["rejected"]) != 1 {
		t.Fatalf("хамтран заагч гар дүн: %d %v", code, r)
	}
	// Суралцагчид харагдах хариунуудад дүнгийн тохиргоо, гар дүн хэзээ ч орохгүй.
	for _, p := range []string{"/api/courses/" + cid + "/access", "/api/courses/" + cid, "/api/me", "/api/me/home"} {
		res, body := rawCall(t, srv, "GET", p, s1, nil)
		if res.StatusCode != http.StatusOK {
			t.Fatalf("суралцагч %s: %d", p, res.StatusCode)
		}
		if s := string(body); strings.Contains(s, "out_of") || strings.Contains(s, "config_ver") {
			t.Fatalf("суралцагчид %s хариунд дүнгийн тохиргоо задарлаа: %s", p, s)
		}
	}
}

// Бүтэн урсгал: «Нэгдсэн хувь» → анхдагч тохиргоо, багана нэмэх, гар дүн, дүн хариунд, 409, dry_run, шалгалтууд,
// багана устгах, унтраах, устгалын дараа гар дүн алга.
func TestJournalGradesFlow(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	ctx := context.Background()
	tt, tid := register(t, srv, "jgf_owner", "teacher")
	tc, coID := register(t, srv, "jgf_co", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Дүн","price":0,"published":true}`)
	l1 := jmLesson(t, srv, tt, cid, `{"title":"Нэг","is_free":true,"blocks":[{"id":"t001","type":"text","text":"Сайн"}]}`)
	jmLesson(t, srv, tt, cid, `{"title":"Хоёр","is_free":true,"blocks":[{"id":"t001","type":"text","text":"Сайн"}]}`)
	s1, uid := register(t, srv, "jgf_s1", "student")
	jmEnroll(t, srv, s1, cid)
	_, outsider := register(t, srv, "jgf_out", "student")
	if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/share", tt, `{"who":"@jgf_co","mode":"edit"}`); code != http.StatusCreated {
		t.Fatalf("хамтран заагч: %d %v", code, r)
	}
	base := "/api/me/courses/" + cid + "/journal"
	put := func(tok, query, body string) (int, map[string]any) {
		return call(t, srv, "PUT", base+"/config"+query, tok, body)
	}
	post := func(tok, body string) (int, map[string]any) { return call(t, srv, "POST", base+"/marks", tok, body) }

	// Тохиргоогүй: config null, config_ver 0, дүн алга, partial false, marks {}.
	j := jmGet(t, srv, tt, cid, "")
	if j["config"] != nil || jgNum(t, j["config_ver"], "config_ver") != 0 || j["partial"] != false || jgLen(j["marks"]) != 0 || jmRow(j, uid)["grade"] != nil {
		t.Fatalf("тохиргоогүй журнал: config %v ver %v partial %v marks %v", j["config"], j["config_ver"], j["partial"], j["marks"])
	}
	if ls := j["lessons"].([]any); jgNum(t, ls[0].(map[string]any)["max"], "lessons.max") != 100 {
		t.Fatalf("lessons[].max: %v", ls[0])
	}

	// «Нэгдсэн хувь» 70: анхдагч тохиргоо.
	code, r := put(tt, "", jgConfig(0, 70, true, "[]"))
	if code != http.StatusOK || r["config"].(map[string]any)["out_of"] != 70.0 || jgVer(t, r) == 0 {
		t.Fatalf("тохиргоо: %d %v", code, r)
	}
	ver1 := jgVer(t, r)
	j = jmGet(t, srv, tt, cid, "")
	g := jmRow(j, uid)["grade"].(map[string]any)
	if uint64(jgNum(t, j["config_ver"], "config_ver")) != ver1 || g["out_of"] != 70.0 || g["pct"] != 0.0 || g["val"] != 0.0 || g["pass"] != false ||
		fmt.Sprint(g["flags"]) != "[missing:2]" || g["letter"] != nil {
		t.Fatalf("дүн (үзээгүй, missing zero): %v", g)
	}

	// 409: хуучин ver — одоогийн тохиргоо, ver-тэй.
	code, r = put(tc, "", jgConfig(0, 50, true, "[]"))
	if code != http.StatusConflict || jgVer(t, r) != ver1 || r["config"].(map[string]any)["out_of"] != 70.0 || r["error"] == "" {
		t.Fatalf("409: %d %v", code, r)
	}

	// Гар багана нэмэх: ID-г сервер ононо.
	code, r = put(tt, "", jgConfig(ver1, 70, true, `[{"id":"","title":"  Ам   шалгалт ","short":"Ам1","kind":"num","max":10,"cat":"manual","after":"`+l1+`","date":"","deleted":false}]`))
	if code != http.StatusOK {
		t.Fatalf("багана нэмэх: %d %v", code, r)
	}
	ver2 := jgVer(t, r)
	col := r["config"].(map[string]any)["cols"].([]any)[0].(map[string]any)
	cx, _ := col["id"].(string)
	if !strings.HasPrefix(cx, "c_") || col["title"] != "Ам шалгалт" || ver2 <= ver1 {
		t.Fatalf("шинэ багана: %v", col)
	}

	// Гар дүн: 8/10 → (0 + 0 + 80) / 3 = 26.7; × 70% = 18.7.
	code, r = post(tt, `{"src":"grid","edits":[{"uid":"`+uid+`","col":"`+cx+`","v":8,"base":0}]}`)
	saved, _ := r["saved"].([]any)
	if code != http.StatusOK || len(saved) != 1 || jmLen(r["conflicts"]) != 0 || jmLen(r["rejected"]) != 0 {
		t.Fatalf("гар дүн: %d %v", code, r)
	}
	sv := saved[0].(map[string]any)
	if sv["uid"] != uid || sv["col"] != cx || sv["v"] != 8.0 || sv["m"] != "" || jgNum(t, sv["ver"], "ver") == 0 {
		t.Fatalf("хадгалсан нүд: %v", sv)
	}
	markVer := uint64(jgNum(t, sv["ver"], "ver"))
	gr := r["grades"].(map[string]any)[uid].(map[string]any)
	if gr["pct"] != 26.7 || gr["val"] != 18.7 || gr["out_of"] != 70.0 {
		t.Fatalf("хариуны дүн: %v", gr)
	}
	j = jmGet(t, srv, tt, cid, "")
	mk := j["marks"].(map[string]any)[uid].(map[string]any)[cx].(map[string]any)
	if mk["v"] != 8.0 || uint64(jgNum(t, mk["ver"], "ver")) != markVer || mk["m"] != nil {
		t.Fatalf("журналын гар дүн: %v", mk)
	}
	if g := jmRow(j, uid)["grade"].(map[string]any); g["pct"] != 26.7 || g["val"] != 18.7 {
		t.Fatalf("журналын дүн: %v", g)
	}

	// Зөрчил: өөр багш хуучин base-ээр — одоогийн утга, засварласан багшийн нэр; юу ч өөрчлөгдөхгүй.
	code, r = post(tc, `{"src":"paste","edits":[{"uid":"`+uid+`","col":"`+cx+`","v":5,"base":0}]}`)
	conf, _ := r["conflicts"].([]any)
	if code != http.StatusOK || len(conf) != 1 || jmLen(r["saved"]) != 0 {
		t.Fatalf("зөрчил: %d %v", code, r)
	}
	cur := conf[0].(map[string]any)["cur"].(map[string]any)
	if cur["v"] != 8.0 || uint64(jgNum(t, cur["ver"], "ver")) != markVer || cur["by_name"] == "" || cur["m"] != "" {
		t.Fatalf("зөрчлийн одоогийн утга: %v", cur)
	}

	// Шалгалтууд: нэг багцад татгалзсан, хадгалсан холимог.
	edits := []string{
		`{"uid":"` + uid + `","col":"` + cx + `","v":11,"base":` + fmt.Sprint(markVer) + `}`, // > max
		`{"uid":"` + uid + `","col":"` + cx + `","v":1.234,"base":` + fmt.Sprint(markVer) + `}`,
		`{"uid":"` + uid + `","col":"` + cx + `","v":-1,"base":` + fmt.Sprint(markVer) + `}`,
		`{"uid":"` + uid + `","col":"c_nope","v":1,"base":0}`,
		`{"uid":"` + tid + `","col":"` + cx + `","v":1,"base":0}`,
		`{"uid":"` + coID + `","col":"` + cx + `","v":1,"base":0}`,
		`{"uid":"` + outsider + `","col":"` + cx + `","v":1,"base":0}`,
		`{"uid":"` + uid + `","col":"l:` + l1 + `","v":1,"base":0}`,
		`{"uid":"` + uid + `","col":"l:` + l1 + `","m":"XX","base":0}`,
		`{"uid":"` + uid + `","col":"` + cx + `","base":` + fmt.Sprint(markVer) + `}`,
		`{"uid":"` + uid + `","col":"` + cx + `","v":"8","base":` + fmt.Sprint(markVer) + `}`,
		`{"uid":"` + uid + `","col":"l:` + l1 + `","m":"EX","base":0}`, // хадгалагдана: l1-ийг тооцохгүй
	}
	code, r = post(tt, `{"src":"grid","edits":[`+strings.Join(edits, ",")+`]}`)
	if code != http.StatusOK || jmLen(r["rejected"]) != len(edits)-1 || jmLen(r["saved"]) != 1 {
		t.Fatalf("шалгалтууд: %d %v", code, r)
	}
	for _, x := range r["rejected"].([]any) {
		if x.(map[string]any)["reason"] == "" {
			t.Fatalf("шалтгаангүй татгалзал: %v", x)
		}
	}
	// l1 Ч: (0 + 80) / 2 = 40; × 70% = 28.
	if gr := r["grades"].(map[string]any)[uid].(map[string]any); gr["pct"] != 40.0 || gr["val"] != 28.0 {
		t.Fatalf("Ч-ийн дараах дүн: %v", gr)
	}
	if ms, _ := st.JournalMarks(ctx, cid); len(ms[uid]) != 2 || ms[tid] != nil || ms[outsider] != nil || *ms[uid][cx].Val != 8 {
		t.Fatalf("сангийн гар дүн: %+v", ms)
	}
	// Буруу багц.
	for _, bad := range []string{`{"src":"magic","edits":[{"uid":"` + uid + `","col":"` + cx + `","v":1,"base":0}]}`, `{"src":"grid","edits":[]}`,
		`{"src":"grid","edits":[{"uid":"` + uid + `","col":"` + cx + `","v":1,"base":0}],"extra":1}`} {
		if code, r := post(tt, bad); code != http.StatusBadRequest {
			t.Fatalf("буруу багц %s: %d %v", bad, code, r)
		}
	}
	many := make([]string, journalMarksMax+1)
	for i := range many {
		many[i] = `{"uid":"` + uid + `","col":"` + cx + `","v":1,"base":0}`
	}
	if code, _ := post(tt, `{"src":"paste","edits":[`+strings.Join(many, ",")+`]}`); code != http.StatusBadRequest {
		t.Fatal("2000-аас олон засвар")
	}

	// dry_run: нэгдсэн 100 болговол «Нэгдсэн» 28 → 40; юу ч хадгалагдахгүй.
	keep := `[{"id":"` + cx + `","title":"Ам шалгалт","short":"Ам1","kind":"num","max":10,"cat":"manual","after":"","date":"","deleted":false}]`
	code, r = put(tt, "?dry_run=1", jgConfig(ver2, 100, true, keep))
	chg, _ := r["changes"].([]any)
	if code != http.StatusOK || jgNum(t, r["count"], "count") != 1 || len(chg) != 1 {
		t.Fatalf("dry_run: %d %v", code, r)
	}
	if c := chg[0].(map[string]any); c["user_id"] != uid || c["from"] != "28" || c["to"] != "40" || c["name"] == "" {
		t.Fatalf("dry_run өөрчлөлт: %v", c)
	}
	if cfg, v, _ := st.JournalConfig(ctx, cid); v != ver2 || cfg.OutOf != 70 {
		t.Fatalf("dry_run хадгаллаа: %+v %d", cfg, v)
	}
	// dry_run: өөрчлөлтгүй бол хоосон.
	if code, r = put(tt, "?dry_run=1", jgConfig(ver2, 70, true, keep)); code != http.StatusOK || jgNum(t, r["count"], "count") != 0 || jmLen(r["changes"]) != 0 {
		t.Fatalf("өөрчлөлтгүй dry_run: %d %v", code, r)
	}

	// Тохиргооны шалгалт: 400 + field; юу ч хадгалагдахгүй.
	cats13 := make([]string, 13)
	for i := range cats13 {
		cats13[i] = fmt.Sprintf(`{"id":"k%d","name":"Анг %d","w":5}`, i, i)
	}
	cols101 := make([]string, 101)
	for i := range cols101 {
		cols101[i] = fmt.Sprintf(`{"id":"","title":"Багана %d","kind":"num","max":10}`, i)
	}
	invalid := map[string]string{
		"cats":       `{"ver":%d,"config":{"on":true,"cats":[` + strings.Join(cats13, ",") + `]}}`,
		"cats.w":     `{"ver":%d,"config":{"on":true,"cats":[{"id":"exam","name":"Шалгалт","w":101}]}}`,
		"cats.name":  `{"ver":%d,"config":{"on":true,"cats":[{"id":"exam","name":"Шал\u0007галт","w":10}]}}`,
		"cols.title": `{"ver":%d,"config":{"on":true,"cols":[{"id":"c_a","title":"!!!","kind":"num","max":10}]}}`,
		"cols.long":  `{"ver":%d,"config":{"on":true,"cols":[{"id":"c_a","title":"` + strings.Repeat("я", 41) + `","kind":"num","max":10}]}}`,
		"cols":       `{"ver":%d,"config":{"on":true,"cols":[` + strings.Join(cols101, ",") + `]}}`,
		"cols.max":   `{"ver":%d,"config":{"on":true,"cols":[{"id":"","title":"А","kind":"num","max":1001}]}}`,
		"out_of":     `{"ver":%d,"config":{"on":true,"out_of":101}}`,
		"unknown":    `{"ver":%d,"config":{"on":true,"bogus":1}}`,
		"null":       `{"ver":%d,"config":null}`,
	}
	for name, body := range invalid {
		code, r := put(tt, "", fmt.Sprintf(body, ver2))
		if code != http.StatusBadRequest || r["error"] == "" {
			t.Fatalf("%s: %d %v", name, code, r)
		}
	}
	if _, v, _ := st.JournalConfig(ctx, cid); v != ver2 {
		t.Fatal("буруу тохиргоо хадгалагдлаа")
	}

	// Баганыг жагсаалтаас хасахад устгасан (deleted) хэвээр үлдэнэ; түүнд бичих боломжгүй, журналд гар дүн нь харагдахгүй.
	code, r = put(tt, "", jgConfig(ver2, 70, true, "[]"))
	if code != http.StatusOK {
		t.Fatalf("багана хасах: %d %v", code, r)
	}
	ver3 := jgVer(t, r)
	if cols := r["config"].(map[string]any)["cols"].([]any); len(cols) != 1 || cols[0].(map[string]any)["id"] != cx || cols[0].(map[string]any)["deleted"] != true {
		t.Fatalf("хассан багана: %v", cols)
	}
	code, r = post(tt, `{"src":"grid","edits":[{"uid":"`+uid+`","col":"`+cx+`","v":3,"base":`+fmt.Sprint(markVer)+`}]}`)
	if code != http.StatusOK || jmLen(r["rejected"]) != 1 || jmLen(r["saved"]) != 0 {
		t.Fatalf("устгасан баганад бичих: %d %v", code, r)
	}
	j = jmGet(t, srv, tt, cid, "")
	if row := j["marks"].(map[string]any)[uid].(map[string]any); len(row) != 1 || row["l:"+l1].(map[string]any)["m"] != "EX" {
		t.Fatalf("устгасан баганын гар дүн журналд: %v", row)
	}

	// Унтраах: тохиргоо (баганууд) хадгалагдана, дүн алга.
	code, r = put(tt, "", jgConfig(ver3, 70, false, "[]"))
	if code != http.StatusOK {
		t.Fatalf("унтраах: %d %v", code, r)
	}
	j = jmGet(t, srv, tt, cid, "")
	if c := j["config"].(map[string]any); c["on"] != false || jmLen(c["cols"]) != 1 || jmRow(j, uid)["grade"] != nil {
		t.Fatalf("унтраасан журнал: %v %v", c, jmRow(j, uid))
	}

	// Архивлаад өгөгдөл устгахад гар дүн алга.
	jmArchive(t, srv, tt, cid, uid)
	jmResetOK(t, srv, "устгал", tt, cid, uid, `{"confirm":true}`)
	if ms, _ := st.JournalMarks(ctx, cid); len(ms[uid]) != 0 {
		t.Fatalf("устгалын дараа гар дүн үлдлээ: %+v", ms)
	}
	j = jmGet(t, srv, tt, cid, "")
	if jgLen(j["marks"]) != 0 {
		t.Fatalf("устгалын дараа журналд гар дүн: %v", j["marks"])
	}
}

// Даалгаврын дүнд feedback өгөөгүй бол хадгалсан тайлбар хэвээр.
func TestGradeKeepsFeedbackWhenOmitted(t *testing.T) {
	srv, st := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "gk_teach", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Даалгавар","price":0,"published":true}`)
	lid := jmLesson(t, srv, tt, cid, `{"title":"Эссэ","is_free":true,"blocks":[{"id":"t001","type":"text","text":"Бич"}],"assignment":{"due":{},"max_score":10}}`)
	s1, uid := register(t, srv, "gk_stud", "student")
	jmEnroll(t, srv, s1, cid)
	if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/submit", s1, `{"text":"Миний эссэ"}`); code != http.StatusOK {
		t.Fatalf("илгээх: %d %v", code, r)
	}
	path := "/api/courses/" + cid + "/lessons/" + lid + "/submissions/" + uid
	if code, r := call(t, srv, "PUT", path, tt, `{"score":7,"feedback":"  Сайн  "}`); code != http.StatusOK || r["feedback"] != "Сайн" {
		t.Fatalf("дүгнэх: %d %v", code, r)
	}
	for _, body := range []string{`{"score":9}`, `{"score":9,"feedback":null}`} {
		code, r := call(t, srv, "PUT", path, tt, body)
		if code != http.StatusOK || r["score"] != 9.0 || r["feedback"] != "Сайн" {
			t.Fatalf("%s: %d %v", body, code, r)
		}
	}
	if code, r := call(t, srv, "PUT", path, tt, `{"score":9,"feedback":""}`); code != http.StatusOK || r["feedback"] != nil && r["feedback"] != "" {
		t.Fatalf("тайлбар арилгах: %d %v", code, r)
	}
	if sub, _ := st.SubmissionFor(context.Background(), uid, lid); sub.Feedback != "" || *sub.Score != 9 {
		t.Fatalf("сангийн хариу: %+v", sub)
	}
}

// Суралцагчид зөвхөн анх дүгнэсэн, оноо эсвэл тайлбар өөрчлөгдсөн үед мэдэгдэнэ.
func TestGradeNotifiesOnlyOnChange(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "gn_teach", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Даалгавар","price":0,"published":true}`)
	lid := jmLesson(t, srv, tt, cid, `{"title":"Эссэ","is_free":true,"blocks":[{"id":"t001","type":"text","text":"Бич"}],"assignment":{"due":{},"max_score":10}}`)
	s1, uid := register(t, srv, "gn_stud", "student")
	jmEnroll(t, srv, s1, cid)
	if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/lessons/"+lid+"/submit", s1, `{"text":"Миний эссэ"}`); code != http.StatusOK {
		t.Fatalf("илгээх: %d %v", code, r)
	}
	path := "/api/courses/" + cid + "/lessons/" + lid + "/submissions/" + uid
	grades := func() int {
		n := 0
		for _, x := range jmNotifs(t, srv, s1) {
			if x["type"] == "grade" {
				n++
			}
		}
		return n
	}
	steps := []struct {
		body string
		want int
	}{
		{`{"score":7}`, 1},                     // анх
		{`{"score":7}`, 1},                     // ижил
		{`{"score":7,"feedback":""}`, 1},       // тайлбар хоосон хэвээр
		{`{"score":8}`, 2},                     // оноо өөрчлөгдсөн
		{`{"score":8,"feedback":"Сайн"}`, 3},   // тайлбар өөрчлөгдсөн
		{`{"score":8,"feedback":" Сайн "}`, 3}, // ижил (тайрсны дараа)
		{`{"score":8}`, 3},
	}
	for i, st := range steps {
		if code, r := call(t, srv, "PUT", path, tt, st.body); code != http.StatusOK {
			t.Fatalf("%d %s: %d %v", i, st.body, code, r)
		}
		if n := grades(); n != st.want {
			t.Fatalf("%d %s: мэдэгдэл %d (%d хүлээсэн)", i, st.body, n, st.want)
		}
	}
}
