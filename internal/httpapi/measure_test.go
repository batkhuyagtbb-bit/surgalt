package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"reflect"
	"slices"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"surgalt/internal/store"
)

// ---- Сургалтын хэмжилт ба журналын платформын хэмжүүр (measure.go) ----

const mxCats = `[{"id":"exam","name":"Шалгалт","w":40},{"id":"asg","name":"Даалгавар","w":30},{"id":"manual","name":"Гар дүн","w":10},` +
	`{"id":"lesson","name":"Хичээл (идэвх)","w":10},{"id":"collab","name":"Хамтын ажиллагаа","w":10},{"id":"learn","name":"Суралцахуй","w":0}]`

// mxConfig — дүнгийн тохиргооны PUT бие. metrics "" бол "metrics" түлхүүр огт орохгүй (хуучин клиент).
func mxConfig(ver uint64, on bool, mode, missing, cats, metrics string) string {
	m := ""
	if metrics != "" {
		m = `,"metrics":` + metrics
	}
	return fmt.Sprintf(`{"ver":%d,"config":{"v":1,"on":%t,"mode":"%s","out_of":100,"cats":%s,"lesson_cat":{},"cols":[],"scale":{"preset":"pct"},"pass":60,"missing":"%s","round":1%s}}`,
		ver, on, mode, cats, missing, m)
}

func mxPut(t *testing.T, p *prClass, body string) (int, map[string]any) {
	t.Helper()
	return call(t, p.srv, "PUT", "/api/me/courses/"+p.cid+"/journal/config", p.tt, body)
}

func mxPutOK(t *testing.T, p *prClass, body string) uint64 {
	t.Helper()
	code, r := mxPut(t, p, body)
	if code != http.StatusOK {
		t.Fatalf("тохиргоо: %d %v", code, r)
	}
	return jgVer(t, r)
}

// mxMetrics — журналын хариуны "metrics" ба хэмжүүрийн байр (defs дахь индекс).
func mxMetrics(t *testing.T, j map[string]any) (map[string]any, map[string]int, map[string]map[string]any) {
	t.Helper()
	m, _ := j["metrics"].(map[string]any)
	if m == nil {
		t.Fatalf("metrics алга: %v", j)
	}
	idx, defs := map[string]int{}, map[string]map[string]any{}
	for i, x := range m["defs"].([]any) {
		d := x.(map[string]any)
		idx[d["id"].(string)], defs[d["id"].(string)] = i, d
	}
	return m, idx, defs
}

// mxVal — суралцагчийн хэмжүүрийн утга (nil: хоосон эсвэл мөр алга).
func mxVal(m map[string]any, idx map[string]int, uid, id string) any {
	row, _ := m["vals"].(map[string]any)[uid].([]any)
	if row == nil {
		return nil
	}
	return row[idx[id]]
}

func mxWarnCodes(v any) []string {
	out := []string{}
	switch ws := v.(type) {
	case []metricWarning:
		for _, w := range ws {
			out = append(out, w.Code)
		}
	case []any:
		for _, w := range ws {
			out = append(out, w.(map[string]any)["code"].(string))
		}
	}
	return out
}

// mxChatClass — 3 суралцагчтай анги (10 хоногийн өмнө элссэн), бүлэг чатад өнөөдөр 11 урт мессеж (A 4, B 4, C 3; B нь A-д
// нэг удаа хариулсан) — бүлэг чат «ашиглагдаж байна».
// A: Оролцоо — өдөр 1/2 = 50; Харилцаа — яриа 4/6·45 + хариу авсан 1/3·25 = 38.3 → 38; хамаарах жин 40;
// оноо (20·0.5 + 20·0.3833)/40 = 0.4417 → 44 («Хөгжиж буй»); найдвартай байдал 0.6·40 + 40·1/8 = 29.
func mxChatClass(t *testing.T, prefix string) *prClass {
	t.Helper()
	p := newPRClass(t, prefix, 3, 1)
	ctx, now := context.Background(), time.Now()
	for _, uid := range p.uids {
		if !p.mem.SetEnrolledAt(uid, p.cid, now.Add(-10*24*time.Hour)) {
			t.Fatal("элсэлт")
		}
	}
	p.s.rosters.Delete(p.tid)
	conv, err := p.st.GetOrCreateGroupConversation(ctx, p.tid, p.cid, "Анги")
	if err != nil {
		t.Fatal(err)
	}
	send := func(i int, n int, reply string) string {
		msg := &store.Message{ConversationID: conv.ID, Sender: store.SenderVisitor, SenderID: p.uids[i], ReplyTo: reply,
			Body: fmt.Sprintf("%d-р суралцагчийн %d дахь утга бүхий урт мессеж", i, n)}
		if err := p.st.AddMessage(ctx, msg); err != nil {
			t.Fatal(err)
		}
		return msg.ID
	}
	a1 := send(0, 1, "")
	for n := 2; n <= 4; n++ {
		send(0, n, "")
	}
	send(1, 1, a1)
	for n := 2; n <= 4; n++ {
		send(1, n, "")
	}
	for n := 1; n <= 3; n++ {
		send(2, n, "")
	}
	return p
}

// Бүтэн урсгал: бүлэг чатаас хамтын ажиллагааны дүн → аналитик (жагсаалт: collab_parts/level/conf, нийт дүнд collab_avg,
// collab_dist; нэг суралцагч: бүтэн задаргаа), журналын m:collab багана, дүнд тооцох, «Ч» тэмдэг, багшийн «Бүрэн
// хэмжилт», суралцагчийн өөрийн карт (5-д бүхэлчилсэн).
func TestMeasureChatFlow(t *testing.T) {
	p := mxChatClass(t, "mxc_")
	a := p.uids[0]
	// Аналитикийн жагсаалт (30 хоног): задаргаа орохгүй, хэсгүүд ба түвшин орно.
	code, r := call(t, p.srv, "GET", "/api/me/analytics?course="+p.cid+"&days=30", p.tt, "")
	if code != http.StatusOK {
		t.Fatalf("аналитик: %d %v", code, r)
	}
	data := r["data"].(map[string]any)
	var row map[string]any
	for _, x := range data["students"].([]any) {
		if m := x.(map[string]any); m["user_id"] == a {
			row = m
		}
	}
	if row == nil {
		t.Fatalf("чатад бичсэн суралцагч жагсаалтад алга: %v", data["students"])
	}
	parts := row["collab_parts"].([]any)
	if prNum(parts[0]) != 50 || prNum(parts[1]) != -1 || prNum(parts[2]) != 38 || prNum(parts[3]) != -1 || prNum(parts[4]) != -1 ||
		row["collab_level"] != "growing" || prNum(row["collab_conf"]) != 29 || prNum(row["dims"].([]any)[7]) != 44 || prNum(row["collab_score"]) != 0 {
		t.Fatalf("жагсаалтын мөр: %v", row)
	}
	if _, has := row["collab"]; has {
		t.Fatalf("жагсаалтад бүтэн задаргаа орох ёсгүй: %v", row["collab"])
	}
	if _, has := row["learn_index"]; !has || prNum(row["exam_avg"]) != -1 {
		t.Fatalf("learn_index/exam_avg: %v", row)
	}
	tot := data["totals"].(map[string]any)
	dist, _ := tot["collab_dist"].(map[string]any)
	if dist == nil || prNum(dist["growing"])+prNum(dist["attention"]) != 3 || prNum(dist["none"]) != 0 || jmLen(tot["collab_parts_avg"]) != 5 || prNum(tot["collab_avg"]) < 30 {
		t.Fatalf("нийт: %v %v %v", tot["collab_avg"], tot["collab_parts_avg"], tot["collab_dist"])
	}
	// Нэг суралцагч: бүтэн задаргаа (үзүүлэлттэй).
	code, r = call(t, p.srv, "GET", "/api/me/analytics/students/"+a+"?course="+p.cid+"&days=30", p.tt, "")
	if code != http.StatusOK {
		t.Fatalf("суралцагчийн аналитик: %d %v", code, r)
	}
	col, _ := r["student"].(map[string]any)["collab"].(map[string]any)
	if col == nil || prNum(col["score"]) != 44 || prNum(col["coverage"]) != 40 || col["level"] != "growing" || col["provisional"] != false ||
		prNum(col["days"]) != 1 || prNum(col["raters"]) != 0 || prNum(col["peer_raw"]) != -1 || col["applicable"] != true {
		t.Fatalf("задаргаа: %v", col)
	}
	inter := col["parts"].([]any)[2].(map[string]any)
	var talk, uptake map[string]any
	for _, x := range inter["items"].([]any) {
		switch it := x.(map[string]any); it["id"] {
		case "talk":
			talk = it
		case "uptake":
			uptake = it
		}
	}
	if prNum(talk["v"]) != 4 || prNum(talk["of"]) != 6 || prNum(talk["score"]) != 67 || prNum(uptake["v"]) != 1 || prNum(uptake["score"]) != 33 {
		t.Fatalf("үзүүлэлт: %v %v", talk, uptake)
	}

	// Журнал: анхдагчаар «Суралцахуйн оноо», «Хамтын ажиллагаа» харагдана, юу ч тооцогдохгүй.
	j := jmGet(t, p.srv, p.tt, p.cid, "")
	m, idx, defs := mxMetrics(t, j)
	if len(idx) != 19 || defs["learn"]["show"] != true || defs["collab"]["show"] != true || defs["collab"]["count"] != false ||
		defs["activity"]["show"] != false || defs["collab"]["applicable"] != true || defs["collab"]["cat"] != "collab" || defs["learn"]["cat"] != "learn" ||
		defs["collab"]["title"] != "Хамтын ажиллагаа" || defs["collab"]["short"] != "ХА" || defs["collab"]["kind"] != "score" || defs["days"]["unit"] != "days" ||
		defs["violations"]["kind"] != "info" || m["loaded"] != true || m["partial"] != false || j["partial"] != false {
		t.Fatalf("каталог: %v", m)
	}
	if v := mxVal(m, idx, a, "collab"); v != float64(44) {
		t.Fatalf("m:collab: %v (%v)", v, m["vals"])
	}
	if v := mxVal(m, idx, a, "learn"); v != nil {
		t.Fatalf("3-аас цөөн хэмжүүртэй үед «Суралцахуйн оноо» хоосон байх ёстой: %v", v)
	}
	if cb := m["collab"].(map[string]any)[a].([]any); len(cb) != 8 || prNum(cb[0]) != 50 || prNum(cb[2]) != 38 || prNum(cb[5]) != 29 || prNum(cb[6]) != 0 || prNum(cb[7]) != 0 {
		t.Fatalf("collab массив: %v", cb)
	}
	if jmLen(m["warnings"]) != 0 {
		t.Fatalf("анхааруулга: %v", m["warnings"])
	}
	// Эрэмбэ, шүүлт m: түлхүүрээр.
	j = jmGet(t, p.srv, p.tt, p.cid, "sort=m:collab:desc")
	first := j["students"].([]any)[0].(map[string]any)["user_id"]
	j2 := jmGet(t, p.srv, p.tt, p.cid, "sort=m:collab:asc")
	last := j2["students"].([]any)[2].(map[string]any)["user_id"]
	if first != last {
		t.Fatalf("эрэмбэ: буурахын эхнийх %v, өсөхийн сүүлийнх %v", first, last)
	}
	if ids := jmIDs(jmGet(t, p.srv, p.tt, p.cid, "f=gte:m:collab:44&f=lt:m:collab:45")); len(ids) != 1 || !ids[a] {
		t.Fatalf("шүүлт gte/lt: %v", ids)
	}
	if ids := jmIDs(jmGet(t, p.srv, p.tt, p.cid, "f=empty:m:learn")); len(ids) != 3 {
		t.Fatalf("шүүлт empty: %v", ids)
	}
	if ids := jmIDs(jmGet(t, p.srv, p.tt, p.cid, "f=lt:m:nope:5")); len(ids) != 3 {
		t.Fatalf("танигдаагүй хэмжүүрийн шүүлтийг үл тоох ёстой: %v", ids)
	}

	// Дүнд тооцох: зөвхөн хамтын ажиллагаа (avg, хоосон хичээлийг алгасна) → нийт хувь = 44.
	ver := mxPutOK(t, p, mxConfig(0, true, "avg", "skip", mxCats, `[{"id":"learn","show":true},{"id":"collab","show":true,"count":true}]`))
	j = jmGet(t, p.srv, p.tt, p.cid, "")
	if g := jmRow(j, a)["grade"].(map[string]any); g["pct"] != float64(44) || jmLen(g["flags"]) != 0 {
		t.Fatalf("дүн: %v", g)
	}
	// Хэмжүүрийн нүдэнд зөвхөн «Ч»: тоо, «Т» татгалзана; «Ч» тавихад дүнгээс хасагдана, утга хэвээр харагдана.
	marks := func(body string) map[string]any {
		t.Helper()
		code, r := call(t, p.srv, "POST", "/api/me/courses/"+p.cid+"/journal/marks", p.tt, `{"src":"grid","edits":[`+body+`]}`)
		if code != http.StatusOK {
			t.Fatalf("гар дүн: %d %v", code, r)
		}
		return r
	}
	rj := marks(`{"uid":"` + a + `","col":"m:collab","v":50,"base":0},{"uid":"` + a + `","col":"m:collab","m":"AB","base":0},` +
		`{"uid":"` + a + `","col":"m:collab","v":null,"m":"EX","base":0},{"uid":"` + a + `","col":"m:zzz","m":"EX","base":0}`)
	rej := rj["rejected"].([]any)
	if len(rej) != 4 || jmLen(rj["saved"]) != 0 || rej[0].(map[string]any)["reason"] != msgMetricMark || rej[1].(map[string]any)["reason"] != msgMetricMark ||
		rej[2].(map[string]any)["reason"] != msgMetricMark || rej[3].(map[string]any)["reason"] != "багана олдсонгүй — хуудсаа сэргээнэ үү" {
		t.Fatalf("татгалзах ёстой: %v", rj)
	}
	rj = marks(`{"uid":"` + a + `","col":"m:collab","m":"EX","base":0}`)
	if jmLen(rj["saved"]) != 1 || rj["grades"].(map[string]any)[a].(map[string]any)["pct"] != nil {
		t.Fatalf("«Ч» тавихад дүн: %v", rj)
	}
	j = jmGet(t, p.srv, p.tt, p.cid, "")
	m, idx, _ = mxMetrics(t, j)
	mk := j["marks"].(map[string]any)[a].(map[string]any)["m:collab"].(map[string]any)
	if mk["m"] != "EX" || jmRow(j, a)["grade"].(map[string]any)["pct"] != nil || mxVal(m, idx, a, "collab") != float64(44) {
		t.Fatalf("«Ч»-ийн дараа: %v %v", mk, jmRow(j, a)["grade"])
	}
	if ids := jmIDs(jmGet(t, p.srv, p.tt, p.cid, "f=empty:m:collab")); len(ids) != 1 || !ids[a] {
		t.Fatalf("«Ч» тэмдэгтэй нүд шүүлтэд хоосон: %v", ids)
	}
	marks(`{"uid":"` + a + `","col":"m:collab","m":"","base":` + fmt.Sprint(jgVer(t, mk)) + `}`)
	if g := jmRow(jmGet(t, p.srv, p.tt, p.cid, ""), a)["grade"].(map[string]any); g["pct"] != float64(44) {
		t.Fatalf("«Ч» арилгасны дараа: %v", g)
	}
	_ = ver

	// Багшийн «Бүрэн хэмжилт».
	base := "/api/me/courses/" + p.cid + "/journal/students/"
	code, r = call(t, p.srv, "GET", base+a+"/measure", p.tt, "")
	if code != http.StatusOK {
		t.Fatalf("бүрэн хэмжилт: %d %v", code, r)
	}
	ms := r["measure"].(map[string]any)
	cls := r["class"].(map[string]any)
	if prNum(ms["collab"].(map[string]any)["score"]) != 44 || r["metrics"].(map[string]any)["collab"] != float64(44) || r["metrics"].(map[string]any)["learn"] != nil ||
		r["collab_graded"] != true || prNum(cls["students"]) != 3 || cls["collab_applicable"] != true || jmLen(cls["dims"]) != 8 || jmLen(r["defs"]) != 19 ||
		r["labels"].(map[string]any)["levels"].(map[string]any)["lead"] != "Тэргүүлэгч" || prNum(r["model"].(map[string]any)["min_coverage"]) != 40 {
		t.Fatalf("бүрэн хэмжилт: %v", r)
	}
	// Эрх: суралцагч 403, өөр багш 404, нэвтрээгүй 401, сургалтад байхгүй хүн 404.
	tx, _ := register(t, p.srv, "mxc_other", "teacher")
	_, stranger := register(t, p.srv, "mxc_str", "student")
	if code, _ := call(t, p.srv, "GET", base+a+"/measure", p.tok[0], ""); code != http.StatusForbidden {
		t.Fatalf("суралцагч багшийн хэмжилтийг уншлаа: %d", code)
	}
	if code, _ := call(t, p.srv, "GET", base+a+"/measure", tx, ""); code != http.StatusNotFound {
		t.Fatalf("өөр багш: %d", code)
	}
	if code, _ := call(t, p.srv, "GET", base+a+"/measure", "", ""); code != http.StatusUnauthorized {
		t.Fatalf("нэвтрээгүй: %d", code)
	}
	if code, _ := call(t, p.srv, "GET", base+stranger+"/measure", p.tt, ""); code != http.StatusNotFound {
		t.Fatalf("сургалтад байхгүй суралцагч: %d", code)
	}

	// Суралцагчийн өөрийн карт: (20·0.5 + 20·0.3833)/40 = 44.2 → 5-д бүхэлчилж 45; найзуудын үнэлгээ цуглаагүй.
	res, body := rawCall(t, p.srv, "GET", "/api/courses/"+p.cid+"/my-measure", p.tok[0], nil)
	if res.StatusCode != http.StatusOK {
		t.Fatalf("my-measure: %d %s", res.StatusCode, body)
	}
	var mine map[string]any
	if err := json.Unmarshal(body, &mine); err != nil {
		t.Fatal(err)
	}
	card := mine["collab"].(map[string]any)
	cp := card["parts"].([]any)
	if card["score"] != float64(45) || card["level"] != "growing" || card["level_label"] != "Хөгжиж буй" || card["confidence"] != "Урьдчилсан" ||
		cp[0].(map[string]any)["band"] != float64(2) || cp[2].(map[string]any)["band"] != float64(1) || cp[3].(map[string]any)["score"] != nil ||
		cp[3].(map[string]any)["note"] != msgCollabPeerFew || prNum(mine["dims"].([]any)[7]) != 45 || jmLen(card["tips"]) != 2 {
		t.Fatalf("суралцагчийн карт: %s", body)
	}
	for _, bad := range []string{`"raters"`, `"flags"`, `"peer_raw"`, `"count"`, `"items"`, `"eff_w"`, `"coverage"`, p.uids[1], p.uids[2]} {
		if strings.Contains(string(body), bad) {
			t.Fatalf("суралцагчийн хариунд %s задарлаа: %s", bad, body)
		}
	}
	// Багш, гишүүн биш, нэвтрээгүй хүн суралцагчийн замыг уншихгүй.
	if code, _ := call(t, p.srv, "GET", "/api/courses/"+p.cid+"/my-measure", p.tt, ""); code != http.StatusForbidden {
		t.Fatalf("багш my-measure: %d", code)
	}
	sx, _ := register(t, p.srv, "mxc_out", "student")
	if code, _ := call(t, p.srv, "GET", "/api/courses/"+p.cid+"/my-measure", sx, ""); code != http.StatusForbidden {
		t.Fatalf("гишүүн биш my-measure: %d", code)
	}
	if code, _ := call(t, p.srv, "GET", "/api/courses/"+p.cid+"/my-measure", "", ""); code != http.StatusUnauthorized {
		t.Fatalf("нэвтрээгүй my-measure: %d", code)
	}
}

// #16 Нууцлал (HTTP): суралцагчийн хариунд үнэлэгчийн тоо, тэмдэглэгээ, түүхий/шууд оноо хэзээ ч орохгүй; 3-аас цөөн
// үнэлэгчтэй бол найзуудын үнэлгээ null; оноо 5-ын үржвэр; ӨНӨӨДӨР өгсөн үнэлгээ хариуг өөрчлөхгүй (багшийнх өөрчлөгдөнө).
func TestMyMeasurePrivacy(t *testing.T) {
	p := newPRClass(t, "mxp_", 5, 1)
	p.season(t, 0, 1, 2, 3, 4)
	p.s.rosters.Delete(p.tid)
	// Өчигдрийн үнэлгээ: 1, 2, 3 → 0-ийг 80, 80, 85. Дундаж 81.67 → Bayes (245 + 3·81.67)/6 = 81.67 → snapshot 80.
	p.rateAged(t, 1, 0, "", 80)
	p.rateAged(t, 2, 0, "", 80)
	p.rateAged(t, 3, 0, "", 85)
	get := func(i int) (map[string]any, string) {
		t.Helper()
		res, body := rawCall(t, p.srv, "GET", "/api/courses/"+p.cid+"/my-measure", p.tok[i], nil)
		if res.StatusCode != http.StatusOK {
			t.Fatalf("my-measure %d: %d %s", i, res.StatusCode, body)
		}
		if cc := res.Header.Get("Cache-Control"); !strings.Contains(cc, "no-store") {
			t.Fatalf("Cache-Control: %q", cc)
		}
		var out map[string]any
		if err := json.Unmarshal(body, &out); err != nil {
			t.Fatal(err)
		}
		return out, string(body)
	}
	leak := func(body string) {
		t.Helper()
		for _, bad := range []string{`"raters"`, `"flags"`, `"peer_raw"`, `"count"`, `"rater_id"`, `"rater_name"`, `"items"`, `"eff_w"`, `"coverage"`, `"ratings"`, `mutual_high`, `few_raters`,
			p.uids[1], p.uids[2], p.uids[3], p.uids[4]} {
			if strings.Contains(body, bad) {
				t.Fatalf("суралцагчийн хариунд %s задарлаа: %s", bad, body)
			}
		}
	}
	// 0: найзуудын үнэлгээ 80 (жин 30) + үнэлэгчийн хариуцлага 0 (хэнийг ч үнэлээгүй, жин 10) → 30·0.8/40 = 60.
	before, body := get(0)
	leak(body)
	card := before["collab"].(map[string]any)
	parts := card["parts"].([]any)
	if card["score"] != float64(60) || parts[3].(map[string]any)["score"] != float64(80) || parts[4].(map[string]any)["band"] != float64(1) ||
		prNum(before["dims"].([]any)[7]) != 60 {
		t.Fatalf("0-ийн карт: %s", body)
	}
	// Багшид: шууд, засварласан, үнэлэгчийн тоотой.
	tm := func() map[string]any {
		t.Helper()
		code, r := call(t, p.srv, "GET", "/api/me/courses/"+p.cid+"/journal/students/"+p.uids[0]+"/measure", p.tt, "")
		if code != http.StatusOK {
			t.Fatalf("багшийн хэмжилт: %d %v", code, r)
		}
		return r["measure"].(map[string]any)["collab"].(map[string]any)
	}
	t1 := tm()
	if prNum(t1["raters"]) != 3 || prNum(t1["peer_raw"]) != 82 {
		t.Fatalf("багшийн задаргаа: %v", t1)
	}
	// Өнөөдөр: 4 → 0-ийг 0 оноо (шууд рейтинг унана), 2 үнэлгээгээ устгана. Хэмжилтийг шинээр тооцуулсан ч суралцагчийн хариу яг хэвээр.
	p.rateOK(t, 4, 0, 0)
	if code := p.del(t, p.tok[2], p.uids[0], ""); code != http.StatusNoContent {
		t.Fatalf("устгах: %d", code)
	}
	p.s.measuresForget(p.cid)
	t2 := tm()
	if prNum(t2["raters"]) != 3 || prNum(t2["peer_raw"]) >= prNum(t1["peer_raw"]) || reflect.DeepEqual(t1["parts"], t2["parts"]) {
		t.Fatalf("багшийн задаргаа шууд үнэлгээг тусгах ёстой: %v → %v", t1, t2)
	}
	after, body := get(0)
	leak(body)
	if !reflect.DeepEqual(before["collab"], after["collab"]) || !reflect.DeepEqual(before["dims"], after["dims"]) || before["learn_index"] != after["learn_index"] {
		t.Fatalf("өнөөдрийн үнэлгээ суралцагчийн хариуг өөрчлөв:\n%v\n%v", before, after)
	}
	// 1: хэн ч үнэлээгүй (босго хангаагүй) → найзуудын үнэлгээ null, тайлбартай; хамаарах жин 10 → оноо null.
	one, body := get(1)
	leak(strings.ReplaceAll(body, p.uids[1], ""))
	c1 := one["collab"].(map[string]any)
	p1 := c1["parts"].([]any)[3].(map[string]any)
	if c1["score"] != nil || p1["score"] != nil || p1["note"] != msgCollabPeerFew || c1["level"] != "none" || prNum(one["dims"].([]any)[7]) != -1 {
		t.Fatalf("1-ийн карт: %s", body)
	}
	// Хоёр үнэлэгчтэй (босго 3) суралцагч: үнэлгээ байгаа ч харагдахгүй — 0 үнэлэгчтэйгээс ялгагдахгүй бүтэц.
	p.rateAged(t, 0, 4, "", 90)
	p.rateAged(t, 1, 4, "", 90)
	p.s.measuresForget(p.cid)
	four, body := get(4)
	p4 := four["collab"].(map[string]any)["parts"].([]any)[3].(map[string]any)
	if p4["score"] != nil || p4["note"] != msgCollabPeerFew || !slices.Equal(mapKeys(p4), mapKeys(p1)) {
		t.Fatalf("2 үнэлэгчтэй: %s", body)
	}
	// Оноо байвал үргэлж 5-ын үржвэр.
	for i := range p.uids {
		o, _ := get(i)
		if sc, ok := o["collab"].(map[string]any)["score"].(float64); ok && int(sc)%5 != 0 {
			t.Fatalf("%d-ийн оноо 5-ын үржвэр биш: %v", i, sc)
		}
	}
	// Архивласан суралцагч уншихгүй.
	jmArchive(t, p.srv, p.tt, p.cid, p.uids[3])
	if code, _ := call(t, p.srv, "GET", "/api/courses/"+p.cid+"/my-measure", p.tok[3], ""); code != http.StatusForbidden {
		t.Fatalf("архивласан суралцагч: %d", code)
	}
}

func mapKeys(m map[string]any) []string {
	ks := make([]string, 0, len(m))
	for k := range m {
		ks = append(ks, k)
	}
	slices.Sort(ks)
	return ks
}

// #12 Дүн: тооцох хэмжүүр утгатай; утгагүй нь «zero» бодлогод ч алгасагдана (missing тэмдэггүй); «Ч» алгасна; урьдчилсан
// хамтын ажиллагаа алгасагдана; weighted аргад ангилал байхгүй бол тооцогдохгүй; avg аргад нэг зүйл.
func TestGradingMetrics(t *testing.T) {
	now := time.Now()
	col := store.JournalCol{ID: "c_a", Title: "А", Max: 10}
	marks := map[string]store.JournalMark{"c_a": {Val: gf(5), Ver: 1}} // 50%
	st := &StudentStat{LearnIndex: 80, Dims: []int{80, 80, 80, -1, -1, -1, -1, 60}, collabRes: &CollabResult{Score: 60}}
	learn := func(c *store.JournalConfig) {
		c.Cols = []store.JournalCol{col}
		c.Metrics = []store.JournalMetric{{ID: "learn", Show: true, Count: true}}
	}
	pct := func(g *StudentGrade) float64 {
		if g.Pct == nil {
			return -1
		}
		return *g.Pct
	}
	plan := newGradePlan(gradeCfg(t, learn), nil) // missing: zero
	if !plan.metrics || len(plan.items) != 2 {
		t.Fatalf("төлөвлөгөө: %+v", plan.items)
	}
	if g := plan.studentM(nil, marks, st, now); pct(g) != 65 || len(g.Flags) != 0 { // avg: (50 + 80)/2
		t.Fatalf("утгатай хэмжүүр: %v %v", pct(g), g.Flags)
	}
	empty := &StudentStat{LearnIndex: -1, Dims: []int{-1, -1, -1, -1, -1, -1, -1, -1}}
	for what, mrow := range map[string]*StudentStat{"утгагүй": empty, "хэмжилтгүй": nil} {
		if g := plan.studentM(nil, marks, mrow, now); pct(g) != 50 || len(g.Flags) != 0 || g.missing != 0 {
			t.Fatalf("%s хэмжүүр «zero» бодлогод 0 болж болохгүй: %v %v", what, pct(g), g.Flags)
		}
	}
	if g := plan.student(nil, marks, now); pct(g) != 50 {
		t.Fatalf("student (хэмжилтгүй): %v", pct(g))
	}
	if g := plan.studentM(nil, nil, empty, now); g.Pct != nil && pct(g) != 0 { // багана хоосон → zero бодлогоор 0, хэмжүүр алгасагдана
		t.Fatalf("зөвхөн хоосон багана: %v", pct(g))
	}
	ex := map[string]store.JournalMark{"c_a": marks["c_a"], "m:learn": {Mark: store.JournalMarkExcused, Ver: 1}}
	if g := plan.studentM(nil, ex, st, now); pct(g) != 50 {
		t.Fatalf("«Ч» тэмдэгтэй хэмжүүр: %v", pct(g))
	}
	ab := map[string]store.JournalMark{"c_a": marks["c_a"], "m:learn": {Mark: store.JournalMarkAbsent, Ver: 1}}
	if g := plan.studentM(nil, ab, st, now); pct(g) != 65 { // «Т» хэмжүүрийн нүдэнд хүчингүй (API ч хүлээж авахгүй) — утгаараа
		t.Fatalf("«Т» тэмдэг хэмжүүрт нөлөөлөх ёсгүй: %v", pct(g))
	}
	// Хамтын ажиллагаа: урьдчилсан бол алгасна; үгүй бол (50 + 60)/2.
	collab := func(c *store.JournalConfig) {
		c.Cols = []store.JournalCol{col}
		c.Metrics = []store.JournalMetric{{ID: "collab", Show: true, Count: true}}
	}
	cplan := newGradePlan(gradeCfg(t, collab), nil)
	if g := cplan.studentM(nil, marks, st, now); pct(g) != 55 {
		t.Fatalf("хамтын ажиллагаа: %v", pct(g))
	}
	prov := &StudentStat{LearnIndex: 80, Dims: st.Dims, collabRes: &CollabResult{Score: 60, Provisional: true}}
	if g := cplan.studentM(nil, marks, prov, now); pct(g) != 50 || len(g.Flags) != 0 {
		t.Fatalf("урьдчилсан хамтын ажиллагаа: %v", pct(g))
	}
	// weighted: хэмжүүрийн ангилал («learn») байхгүй → тооцогдохгүй (зөвхөн «Гар дүн» 50), анхааруулга гарна.
	w := gradeCfg(t, func(c *store.JournalConfig) { learn(c); c.Mode = store.JournalModeWeighted })
	if g := newGradePlan(w, nil).studentM(nil, marks, st, now); pct(g) != 50 {
		t.Fatalf("weighted, ангилалгүй: %v", pct(g))
	}
	if codes := mxWarnCodes(metricWarnings(w, nil, nil)); !slices.Equal(codes, []string{"metric_cat_missing"}) {
		t.Fatalf("ангилалгүй анхааруулга: %v", codes)
	}
	// weighted: «learn» ангилал 20, «Гар дүн» 20 → (20·50 + 20·80)/40 = 65; ангиллын дүн харагдана.
	w2 := gradeCfg(t, func(c *store.JournalConfig) {
		learn(c)
		c.Mode = store.JournalModeWeighted
		c.Cats = append(c.Cats, store.JournalCat{ID: "learn", Name: "Суралцахуй", W: 20})
	})
	g := newGradePlan(w2, nil).studentM(nil, marks, st, now)
	if pct(g) != 65 || g.Cats["learn"] == nil || *g.Cats["learn"] != 80 {
		t.Fatalf("weighted, ангилалтай: %v %v", pct(g), g.Cats)
	}
	// Өөр ангилал сонгосон (cat: manual) → «Гар дүн» ангилалд хамт дундажлагдана: (50 + 80)/2 = 65.
	w3 := gradeCfg(t, func(c *store.JournalConfig) {
		c.Cols = []store.JournalCol{col}
		c.Mode = store.JournalModeWeighted
		c.Metrics = []store.JournalMetric{{ID: "learn", Count: true, Cat: "manual"}}
	})
	if g := newGradePlan(w3, nil).studentM(nil, marks, st, now); pct(g) != 65 || *g.Cats["manual"] != 65 {
		t.Fatalf("сонгосон ангилал: %v %v", pct(g), g.Cats)
	}
	// Харагдах боловч тооцохгүй хэмжүүр, анхдагч (nil) жагсаалт дүнд нөлөөлөхгүй.
	for _, ms := range [][]store.JournalMetric{nil, {{ID: "learn", Show: true}, {ID: "days", Show: true}}} {
		c := gradeCfg(t, func(c *store.JournalConfig) { c.Cols = []store.JournalCol{col}; c.Metrics = ms })
		if pl := newGradePlan(c, nil); pl.metrics || pct(pl.studentM(nil, marks, st, now)) != 50 {
			t.Fatalf("тооцохгүй хэмжүүр дүнд орлоо: %+v", ms)
		}
	}
}

// #13 Тохиргоо: танигдаагүй ID, давхардал, мэдээллийн хэмжүүрийг тооцох, олдохгүй ангилал — 400; "metrics" түлхүүргүй PUT
// хадгалсан жагсаалтыг хэвээр үлдээнэ (хуучин клиент); [] — анхдагч руу буцаана.
func TestJournalConfigMetrics(t *testing.T) {
	p := newPRClass(t, "mxk_", 1, 1)
	ctx := context.Background()
	bad := map[string]string{
		`[{"id":"nope","show":true}]`:                              "платформын хэмжүүр танигдсангүй",
		`[{"id":"learn","show":true},{"id":"learn","show":false}]`: "платформын хэмжүүр давхардсан байна",
		`[{"id":"integrity","show":true,"count":true}]`:            "энэ хэмжүүрийг нийт дүнд тооцох боломжгүй — зөвхөн мэдээллийн зориулалттай",
		`[{"id":"violations","count":true}]`:                       "энэ хэмжүүрийг нийт дүнд тооцох боломжгүй — зөвхөн мэдээллийн зориулалттай",
		`[{"id":"streak","count":true}]`:                           "энэ хэмжүүрийг нийт дүнд тооцох боломжгүй — зөвхөн мэдээллийн зориулалттай",
		`[{"id":"collab","show":true,"count":true,"cat":"zzz"}]`:   "хэмжүүрт олдохгүй ангилал оноосон байна",
	}
	for metrics, msg := range bad {
		code, r := mxPut(t, p, mxConfig(0, true, "avg", "skip", mxCats, metrics))
		if code != http.StatusBadRequest || r["error"] != msg || r["field"] != "metrics" {
			t.Fatalf("%s: %d %v", metrics, code, r)
		}
	}
	if cfg, _, _ := p.st.JournalConfig(ctx, p.cid); cfg != nil {
		t.Fatalf("буруу тохиргоо хадгалагдлаа: %+v", cfg)
	}
	// Зөв жагсаалт: хадгалагдаж, хариунд буцна; мэдээллийн хэмжүүрийг харуулж болно.
	list := `[{"id":"collab","show":true,"count":true,"cat":"collab"},{"id":"learn","show":false},{"id":"integrity","show":true}]`
	code, r := mxPut(t, p, mxConfig(0, true, "weighted", "skip", mxCats, list))
	if code != http.StatusOK {
		t.Fatalf("хадгалах: %d %v", code, r)
	}
	ver := jgVer(t, r)
	got := r["config"].(map[string]any)["metrics"].([]any)
	if len(got) != 3 || got[0].(map[string]any)["id"] != "collab" || got[0].(map[string]any)["count"] != true || got[0].(map[string]any)["cat"] != "collab" {
		t.Fatalf("хариуны metrics: %v", got)
	}
	stored := func() []store.JournalMetric {
		t.Helper()
		cfg, _, err := p.st.JournalConfig(ctx, p.cid)
		if err != nil || cfg == nil {
			t.Fatalf("тохиргоо: %v %v", cfg, err)
		}
		return cfg.Metrics
	}
	want := []store.JournalMetric{{ID: "collab", Show: true, Count: true, Cat: "collab"}, {ID: "learn"}, {ID: "integrity", Show: true}}
	if !reflect.DeepEqual(stored(), want) {
		t.Fatalf("хадгалсан: %+v", stored())
	}
	j := jmGet(t, p.srv, p.tt, p.cid, "")
	_, _, defs := mxMetrics(t, j)
	if defs["learn"]["show"] != false || defs["collab"]["count"] != true || defs["integrity"]["show"] != true || defs["activity"]["show"] != false ||
		jmLen(j["config"].(map[string]any)["metrics"]) != 3 {
		t.Fatalf("журналын каталог: %v", defs)
	}
	// "metrics" түлхүүргүй PUT (хуучин клиент) → жагсаалт хэвээр.
	ver = mxPutOK(t, p, mxConfig(ver, true, "weighted", "zero", mxCats, ""))
	if !reflect.DeepEqual(stored(), want) {
		t.Fatalf("түлхүүргүй PUT жагсаалтыг өөрчлөв: %+v", stored())
	}
	// "metrics": null — мөн хэвээр.
	ver = mxPutOK(t, p, mxConfig(ver, true, "weighted", "zero", mxCats, "null"))
	if !reflect.DeepEqual(stored(), want) {
		t.Fatalf("null жагсаалтыг өөрчлөв: %+v", stored())
	}
	// Түлхүүргүй PUT хэмжүүрийн ангиллыг («collab») устгавал хадгалалт унахгүй: ангилал нь анхдагч руу буцна.
	noCollab := `[{"id":"exam","name":"Шалгалт","w":40},{"id":"asg","name":"Даалгавар","w":30},{"id":"manual","name":"Гар дүн","w":20},{"id":"lesson","name":"Хичээл (идэвх)","w":10}]`
	ver = mxPutOK(t, p, mxConfig(ver, true, "weighted", "zero", noCollab, ""))
	if got := stored(); len(got) != 3 || got[0].Cat != "" || !got[0].Count {
		t.Fatalf("ангилал устсаны дараа: %+v", got)
	}
	// dry_run: хадгалахгүй, анхааруулгатай (weighted аргад «collab» ангилалгүй тул хэмжүүр тооцогдохгүй).
	code, r = call(t, p.srv, "PUT", "/api/me/courses/"+p.cid+"/journal/config?dry_run=1", p.tt, mxConfig(ver, true, "weighted", "zero", noCollab, ""))
	if code != http.StatusOK || !slices.Equal(mxWarnCodes(r["warnings"]), []string{"metric_cat_missing"}) || r["changes"] == nil {
		t.Fatalf("dry_run: %d %v", code, r)
	}
	w0 := r["warnings"].([]any)[0].(map[string]any)
	if w0["level"] != "info" || w0["text"] != metricWarnTexts["metric_cat_missing"] || jmLen(w0["ids"]) != 1 || w0["ids"].([]any)[0] != "collab" {
		t.Fatalf("анхааруулгын бүтэц: %v", w0)
	}
	// avg аргад тооцогдоно: энэ сургалтад хэмжих хамтын ажиллагаа алга → collab_not_applicable (+ ганц зүйл тул жин өндөр).
	code, r = call(t, p.srv, "PUT", "/api/me/courses/"+p.cid+"/journal/config?dry_run=1", p.tt, mxConfig(ver, true, "avg", "zero", noCollab, ""))
	if code != http.StatusOK || !slices.Contains(mxWarnCodes(r["warnings"]), "collab_not_applicable") {
		t.Fatalf("dry_run (avg): %d %v", code, r)
	}
	// [] — жагсаалт арилж анхдагч («Суралцахуйн оноо», «Хамтын ажиллагаа» харагдана, юу ч тооцогдохгүй).
	mxPutOK(t, p, mxConfig(ver, true, "weighted", "zero", noCollab, "[]"))
	if got := stored(); got != nil {
		t.Fatalf("[] жагсаалтыг арилгах ёстой: %+v", got)
	}
	_, _, defs = mxMetrics(t, jmGet(t, p.srv, p.tt, p.cid, ""))
	if defs["learn"]["show"] != true || defs["collab"]["show"] != true || defs["collab"]["count"] != false || defs["integrity"]["show"] != false {
		t.Fatalf("анхдагч: %v", defs)
	}
	// Хэмжүүр хэт олон.
	many := make([]string, 0, 40)
	for range 40 {
		many = append(many, `{"id":"learn"}`)
	}
	if code, r := mxPut(t, p, mxConfig(0, true, "avg", "skip", mxCats, "["+strings.Join(many, ",")+"]")); code != http.StatusBadRequest || r["field"] != "metrics" {
		t.Fatalf("хэт олон: %d %v", code, r)
	}
	// store.Validate шууд: анхдагч жагсаалт, давтан дуудахад өөрчлөлтгүй.
	c := &store.JournalConfig{Metrics: []store.JournalMetric{}}
	if err := c.Validate(); err != nil || c.Metrics != nil || len(c.EffectiveMetrics()) != 2 || len((*store.JournalConfig)(nil).EffectiveMetrics()) != 2 {
		t.Fatalf("анхдагч: %v %+v", err, c.Metrics)
	}
	if cl := (&store.JournalConfig{Metrics: want}).Clone(); !reflect.DeepEqual(cl.Metrics, want) || &cl.Metrics[0] == &want[0] {
		t.Fatal("Clone хэмжүүрийг гүн хуулах ёстой")
	}
}

// #14 Харагдац: m: түлхүүрээр эрэмбэ/шүүлт, статистик (харагдаж буй/тооцож буй хэмжүүр бүр), хуучирсан мөрийн хэмжүүр хоосон.
func TestJournalViewMetrics(t *testing.T) {
	const n = 400
	jr := syntheticJournal(n, time.Now())
	jr.lessons = []JournalLesson{{ID: "l1", Kind: "lesson", Max: 100}}
	ms := &measureSet{gen: 7, built: time.Now(), by: map[string]*StudentStat{}}
	ms.class.Applicable = true
	for i := range jr.students {
		uid := jr.students[i].UserID
		if i%10 == 9 {
			continue // хэмжилтэд байхгүй суралцагч
		}
		st := &StudentStat{UserID: uid, Sessions: 1, ActiveDays: i % 7, LearnIndex: i % 101, Dims: []int{-1, -1, -1, -1, -1, -1, -1, -1}}
		if i%2 == 0 {
			st.collabRes = &CollabResult{Score: (i * 3) % 101, Confidence: 50, Raters: 2, Parts: []CollabPart{{Score: 10}, {Score: -1}, {Score: 30}, {Score: -1}, {Score: -1}}}
			st.Dims[7] = st.collabRes.Score
		}
		if i%50 == 0 {
			st.LearnIndex = -1
		}
		ms.by[uid] = st
	}
	cfg := gradeCfg(t, func(c *store.JournalConfig) {
		c.Missing = store.JournalMissingSkip
		c.Metrics = []store.JournalMetric{{ID: "learn", Show: true, Count: true}, {ID: "collab", Show: true}, {ID: "days", Show: true}, {ID: "streak"}}
	})
	marks := map[string]map[string]store.JournalMark{"u0001": {"m:learn": {Mark: store.JournalMarkExcused, Ver: 1}}}
	g := viewGrading(jr, cfg, marks)
	g.ms, g.mgen, g.metrics = ms, ms.gen, cfg.EffectiveMetrics()
	reset := time.Now().Add(time.Hour)
	metas := map[string]store.CourseStudentMeta{"u0002": {UserID: "u0002", ResetAt: &reset}} // өгөгдөл нь устсан (хуучирсан) мөр

	v := journalPage(jr, metas, journalFilter{sort: journalSort{key: "m:learn", desc: true}, g: g}, journalStudents)
	if v.total != n || len(v.students) != journalStudents || v.students[0].UserID != "u0201" { // 201 % 101 = 100 — хамгийн их (u0100 утгагүй)
		t.Fatalf("m:learn desc: нийт %d, эхнийх %s", v.total, v.students[0].UserID)
	}
	prev := 101.0
	for _, s := range v.students {
		x, ok := metricValue(ms.by[s.UserID], "learn", nil)
		if !ok || x > prev {
			t.Fatalf("буурах дараалал эвдэрсэн: %s %v > %v", s.UserID, x, prev)
		}
		prev = x
	}
	// Хоосон (хэмжилтгүй, утгагүй, «Ч», хуучирсан) нь эрэмбийн төгсгөлд; empty шүүлт яг тэднийг өгнө.
	empty := journalPage(jr, metas, journalFilter{conds: []journalCond{{op: "empty", key: "m:learn"}}, g: g}, n)
	wantEmpty := n/10 + 8 + 1 + 1 // хэмжилтэд байхгүй 40 + LearnIndex −1 (i%50 = 0: 8) + «Ч» (u0001) + хуучирсан (u0002)
	if empty.total != wantEmpty {
		t.Fatalf("empty:m:learn: %d, хүлээсэн %d", empty.total, wantEmpty)
	}
	ids := map[string]bool{}
	for _, s := range empty.students {
		ids[s.UserID] = true
	}
	if !ids["u0001"] || !ids["u0002"] || !ids["u0009"] || !ids["u0050"] || ids["u0003"] {
		t.Fatalf("empty:m:learn гишүүд: %v", ids)
	}
	asc := journalPage(jr, metas, journalFilter{sort: journalSort{key: "m:learn"}, g: g}, n)
	for _, s := range asc.students[n-wantEmpty:] {
		if !ids[s.UserID] {
			t.Fatalf("хоосон нь төгсгөлд байх ёстой: %s", s.UserID)
		}
	}
	if lt := journalPage(jr, metas, journalFilter{conds: []journalCond{{op: "lt", key: "m:collab", n: 40}}, g: g}, n); lt.total == 0 || lt.total >= n/2 {
		t.Fatalf("lt:m:collab:40: %d", lt.total)
	} else {
		for _, s := range lt.students {
			if x, ok := metricValue(ms.by[s.UserID], "collab", nil); !ok || x >= 40 {
				t.Fatalf("lt шүүлт: %s %v", s.UserID, x)
			}
		}
	}
	// Статистик: харагдаж буй/тооцож буй хэмжүүрүүд (learn, collab, days) — нуусан streak орохгүй; pass зөвхөн оноон хэмжүүрт.
	st := v.stats
	if st == nil || st["m:learn"] == nil || st["m:collab"] == nil || st["m:days"] == nil || st["m:streak"] != nil {
		t.Fatalf("статистикийн түлхүүрүүд: %v", st)
	}
	if st["m:learn"].N != n-wantEmpty || st["m:learn"].Pass == nil || st["m:days"].Pass != nil || st["m:collab"].N != 199 || *st["m:days"].Max != 6 {
		t.Fatalf("статистик: learn %+v days %+v collab %+v", st["m:learn"], st["m:days"], st["m:collab"])
	}
	// Хэмжилтгүй (ms nil) үед m: түлхүүр бүгд хоосон, статистикт орохгүй; танигдаагүй хэмжүүр түлхүүр биш.
	g2 := viewGrading(jr, cfg, marks)
	g2.metrics = cfg.EffectiveMetrics()
	v2 := journalPage(jr, metas, journalFilter{conds: []journalCond{{op: "empty", key: "m:learn"}}, g: g2}, journalStudents)
	if v2.total != n || v2.stats["m:learn"] != nil {
		t.Fatalf("хэмжилтгүй: %d %v", v2.total, v2.stats["m:learn"])
	}
	if _, ok := jr.key("m:nope", g); ok {
		t.Fatal("танигдаагүй хэмжүүр түлхүүр болж болохгүй")
	}
	// Хариуны metrics: хуучирсан мөр ба хэмжилтэд байхгүй суралцагч vals-д орохгүй; урьдчилсан эсэх 8 дахь элемент.
	ms.by["u0004"].collabRes.Provisional = true
	page := journalPage(jr, metas, journalFilter{g: g}, 20)
	mv := journalMetricsView(g, jr, metas, page.students, true)
	vals := mv["vals"].(map[string][]any)
	if _, has := vals["u0002"]; has || vals["u0009"] != nil || vals["u0000"] == nil || len(vals["u0003"]) != len(metricDefs) {
		t.Fatalf("vals: %v", vals)
	}
	if vals["u0000"][0] != nil || vals["u0003"][0] != float64(3) || vals["u0003"][1] != nil || vals["u0004"][1] != float64(12) {
		t.Fatalf("vals утга: %v %v %v", vals["u0000"], vals["u0003"], vals["u0004"])
	}
	cb := mv["collab"].(map[string][]int)
	if !slices.Equal(cb["u0004"], []int{10, -1, 30, -1, -1, 50, 2, 1}) || !slices.Equal(cb["u0006"], []int{10, -1, 30, -1, -1, 50, 2, 0}) || cb["u0003"] != nil {
		t.Fatalf("collab: %v", cb)
	}
	// Дүн: урьдчилсан u0004-ийн collab тооцогдохгүй ч learn тооцогдоно (энд зөвхөн learn тооцож буй).
	if mv["loaded"] != true || mv["partial"] != false {
		t.Fatalf("төлөв: %v", mv)
	}
	if none := journalMetricsView(g2, jr, metas, page.students, true); none["loaded"] != false || none["partial"] != true || len(none["vals"].(map[string][]any)) != 0 {
		t.Fatalf("хэмжилтгүй хариу: %v", none)
	}
}

// #15 Анхааруулга: код бүр нөхцөлдөө гарна, бусад үед гарахгүй.
func TestMetricWarnings(t *testing.T) {
	lessons := []JournalLesson{{ID: "e1", Kind: "exam", Max: 100}, {ID: "a1", Kind: "assignment", Max: 10}, {ID: "l1", Kind: "lesson", Max: 100}}
	cats7 := func(c *store.JournalConfig) { // 7 зүйлтэй болгох гар баганууд (avg-д нэг зүйлийн хувь бага байхаар)
		for i := range 12 {
			c.Cols = append(c.Cols, store.JournalCol{ID: fmt.Sprintf("c_%d", i), Title: "Б", Max: 10})
		}
	}
	count := func(ids ...string) []store.JournalMetric {
		out := make([]store.JournalMetric, len(ids))
		for i, id := range ids {
			out[i] = store.JournalMetric{ID: id, Show: true, Count: true}
		}
		return out
	}
	applicable, nothing := &measureSet{}, &measureSet{}
	applicable.class.Applicable = true
	type tc struct {
		name    string
		mod     func(*store.JournalConfig)
		lessons []JournalLesson
		ms      *measureSet
		want    []string
	}
	weighted := func(metricW float64, mods ...func(*store.JournalConfig)) func(*store.JournalConfig) {
		return func(c *store.JournalConfig) {
			c.Mode = store.JournalModeWeighted
			c.Cats = append(c.Cats, store.JournalCat{ID: "collab", Name: "Хамтын ажиллагаа", W: metricW}, store.JournalCat{ID: "learn", Name: "Суралцахуй", W: metricW})
			for _, m := range mods {
				m(c)
			}
		}
	}
	cases := []tc{
		{"хэмжүүр тооцохгүй", func(c *store.JournalConfig) { c.Metrics = []store.JournalMetric{{ID: "learn", Show: true}} }, lessons, applicable, nil},
		{"анхдагч (nil)", nil, lessons, applicable, nil},
		{"зөвхөн хамтын ажиллагаа, олон зүйл", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("collab") }, lessons, applicable, nil},
		{"хамтын ажиллагаа хэмжих зүйлгүй сургалтад", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("collab") }, lessons, nothing, []string{"collab_not_applicable"}},
		{"хэмжилт мэдэгдэхгүй бол collab_not_applicable гарахгүй", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("collab") }, lessons, nil, nil},
		{"learn + хэмжүүр", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("learn", "collab") }, lessons, applicable, []string{"learn_with_dims"}},
		{"learn дангаараа (олон зүйл)", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("learn") }, lessons, applicable, nil},
		{"learn дангаараа (цөөн зүйл: 1/4 > 15%)", func(c *store.JournalConfig) { c.Metrics = count("learn") }, lessons, applicable, []string{"learn_with_items"}},
		{"үр дүн + шалгалт", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("outcome") }, lessons, applicable, []string{"outcome_with_exams"}},
		{"үр дүн, шалгалтгүй", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("outcome") }, lessons[1:], applicable, nil},
		{"үр дүн, шалгалтыг дүнгээс хассан", func(c *store.JournalConfig) {
			cats7(c)
			c.Metrics = count("outcome")
			c.LessonCat = map[string]string{"e1": ""}
		}, lessons, applicable, nil},
		{"хэрэглээ + даалгавар", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("application") }, lessons, applicable, []string{"application_with_asg"}},
		{"хэрэглээ, даалгаваргүй", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("application") }, lessons[:1], applicable, nil},
		{"үйл явцын хэмжүүр + хичээл", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("activity", "reflection") }, lessons, applicable, []string{"process_with_lessons"}},
		{"үйл явцын хэмжүүр, хичээлгүй", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("attention") }, lessons[:2], applicable, nil},
		{"өөрийн зохицуулалт хичээлтэй давхцахгүй", func(c *store.JournalConfig) { cats7(c); c.Metrics = count("self_regulation") }, lessons, applicable, nil},
		{"олон хэмжүүр (avg: 6/21 < 30%... 7/22 > 30%)", func(c *store.JournalConfig) {
			cats7(c)
			c.Metrics = count("collab", "self_regulation", "outcome", "application", "activity", "attention", "understanding")
		}, nil, applicable, []string{"metric_weight_high"}},
		{"weighted: ангилал байхгүй", func(c *store.JournalConfig) { c.Mode = store.JournalModeWeighted; c.Metrics = count("collab") }, lessons, applicable, []string{"metric_cat_missing"}},
		{"weighted: ангиллын жин 0", weighted(0, func(c *store.JournalConfig) { c.Metrics = count("collab") }), lessons, applicable, []string{"metric_cat_missing"}},
		{"weighted: хамтын ажиллагаа 10/110", weighted(10, func(c *store.JournalConfig) { c.Metrics = count("collab") }), lessons, applicable, nil},
		{"weighted: learn 10/110 < 15%", weighted(10, func(c *store.JournalConfig) { c.Metrics = count("learn") }), lessons, applicable, nil},
		{"weighted: learn 30/130 > 15%", weighted(30, func(c *store.JournalConfig) { c.Metrics = count("learn") }), lessons, applicable, []string{"learn_with_items"}},
		{"weighted: хэмжүүрүүд 60/160 > 30%", weighted(30, func(c *store.JournalConfig) { c.Metrics = count("collab", "self_regulation") }), lessons, applicable,
			[]string{"metric_weight_high"}},
		{"weighted: жин 0 ангилалд learn + хэмжүүр — тооцогдохгүй тул давхардалгүй", weighted(0, func(c *store.JournalConfig) { c.Metrics = count("learn", "outcome") }), lessons, applicable,
			[]string{"metric_cat_missing"}},
	}
	for _, c := range cases {
		cfg := gradeCfg(t, c.mod)
		got := metricWarnings(cfg, c.lessons, c.ms)
		if codes := mxWarnCodes(got); !slices.Equal(codes, append([]string{}, c.want...)) {
			t.Errorf("%s: %v, хүлээсэн %v", c.name, codes, c.want)
		}
		for _, w := range got {
			if w.Text == "" || w.Text != metricWarnTexts[w.Code] || len(w.IDs) == 0 || (w.Level != "dup" && w.Level != "partial" && w.Level != "info") {
				t.Errorf("%s: анхааруулгын бүтэц %+v", c.name, w)
			}
		}
	}
	if got := metricWarnings(nil, lessons, nil); got == nil || len(got) != 0 {
		t.Fatalf("тохиргоогүй: %v", got)
	}
	// Түвшин ба ID-ууд.
	got := metricWarnings(gradeCfg(t, func(c *store.JournalConfig) { cats7(c); c.Metrics = count("learn", "outcome", "collab") }), lessons, applicable)
	if len(got) != 2 || got[0].Code != "learn_with_dims" || got[0].Level != "dup" || !slices.Equal(got[0].IDs, []string{"learn", "collab", "outcome"}) ||
		got[1].Code != "outcome_with_exams" || got[1].Level != "dup" {
		t.Fatalf("түвшин/ID: %+v", got)
	}
}

// #18 Кэш: хэмжүүр тооцдоггүй тохиргоонд хэмжилт шинэчлэгдэх нь дүнгийн кэшийг хөндөхгүй; тооцдог бол дахин тооцно.
// Мөн: хэмжилт 5 минут кэштэй (суралцагчийн үйлдэл хүчингүй болгохгүй), ?refresh_metrics=1 ба багшийн үйлдэл шинэчилнэ.
func TestMeasureGradeCache(t *testing.T) {
	p := mxChatClass(t, "mxg_")
	peekM := func() *measureSet {
		ms, _ := p.s.measures().cache.Peek(p.cid)
		return ms
	}
	peekG := func() *gradeSet {
		gs, _ := p.s.grades.Peek(p.cid)
		return gs
	}
	ver := mxPutOK(t, p, mxConfig(0, true, "avg", "skip", mxCats, `[{"id":"collab","show":true}]`)) // харагдана, тооцохгүй
	jmGet(t, p.srv, p.tt, p.cid, "")
	m1, g1 := peekM(), peekG()
	if m1 == nil || g1 == nil || g1.plan.metrics {
		t.Fatalf("эхний: %v %v", m1, g1)
	}
	jmGet(t, p.srv, p.tt, p.cid, "")
	if peekM() != m1 || peekG() != g1 {
		t.Fatal("кэш ашиглагдаагүй")
	}
	// Суралцагчийн үйлдэл (үнэлгээ өгөх, өөрийн хэмжилтийг унших) хэмжилтийг дахин тооцуулахгүй.
	p.rateOK(t, 0, 1, 70)
	if code, _ := call(t, p.srv, "GET", "/api/courses/"+p.cid+"/my-measure", p.tok[0], ""); code != http.StatusOK {
		t.Fatalf("my-measure: %d", code)
	}
	jmGet(t, p.srv, p.tt, p.cid, "")
	if peekM() != m1 {
		t.Fatal("суралцагчийн үйлдэл хэмжилтийг хүчингүй болгов")
	}
	// refresh_metrics=1 → шинэ хэмжилт; хэмжүүр тооцдоггүй тул дүнгийн кэш хэвээр.
	jmGet(t, p.srv, p.tt, p.cid, "refresh_metrics=1")
	m2 := peekM()
	if m2 == nil || m2 == m1 || m2.gen == m1.gen {
		t.Fatalf("refresh_metrics шинэчлээгүй: %v %v", m1, m2)
	}
	if peekG() != g1 {
		t.Fatal("хэмжүүр тооцдоггүй тохиргоонд хэмжилтийн шинэчлэл дүнгийн кэшийг хөндөв")
	}
	// Хэмжүүр тооцдог тохиргоо: хэмжилт шинэчлэгдэхэд дүн дахин тооцогдоно.
	mxPutOK(t, p, mxConfig(ver, true, "avg", "skip", mxCats, `[{"id":"collab","show":true,"count":true}]`))
	jmGet(t, p.srv, p.tt, p.cid, "")
	g2 := peekG()
	if g2 == nil || g2 == g1 || !g2.plan.metrics || g2.mgen != peekM().gen || *g2.by[p.uids[0]].Pct != 44 {
		t.Fatalf("тооцдог тохиргоо: %+v", g2)
	}
	jmGet(t, p.srv, p.tt, p.cid, "")
	if peekG() != g2 {
		t.Fatal("хэмжилт өөрчлөгдөөгүй байхад дүн дахин тооцогдов")
	}
	p.s.measuresForget(p.cid)
	jmGet(t, p.srv, p.tt, p.cid, "")
	g3 := peekG()
	if g3 == g2 || g3.mgen == g2.mgen || g3.mgen != peekM().gen {
		t.Fatalf("хэмжилт шинэчлэгдсэний дараа дүн дахин тооцогдох ёстой: %v %v", g2.mgen, g3.mgen)
	}
	// Багшийн үйлдлүүд хүчингүй болгоно: харилцан үнэлгээ устгах, архивлах.
	m3 := peekM()
	if code := p.del(t, p.tt, p.uids[1], "rater="+p.uids[0]); code != http.StatusNoContent {
		t.Fatalf("багш үнэлгээ устгах: %d", code)
	}
	if peekM() != nil {
		t.Fatal("багш үнэлгээ устгахад хэмжилт хүчингүй болох ёстой")
	}
	jmGet(t, p.srv, p.tt, p.cid, "")
	if peekM() == nil || peekM() == m3 {
		t.Fatal("хэмжилт дахин тооцогдоогүй")
	}
	jmArchive(t, p.srv, p.tt, p.cid, p.uids[2])
	if peekM() != nil {
		t.Fatal("архивлахад хэмжилт хүчингүй болох ёстой")
	}
	// Бүх хэмжүүр нуугдсан, тооцохгүй бол журнал хэмжилтийг огт ачаалахгүй (m: эрэмбэ хүсвэл ачаална).
	_, cv, _ := p.st.JournalConfig(context.Background(), p.cid)
	mxPutOK(t, p, mxConfig(cv, true, "avg", "skip", mxCats, `[{"id":"collab","show":false}]`))
	j := jmGet(t, p.srv, p.tt, p.cid, "")
	if m, _, _ := mxMetrics(t, j); peekM() != nil || m["loaded"] != false || m["wanted"] != false || m["partial"] != false || j["partial"] != false {
		t.Fatalf("нуусан үед ачаалагдлаа: %v", m)
	}
	jmGet(t, p.srv, p.tt, p.cid, "sort=m:collab:desc")
	if peekM() == nil {
		t.Fatal("m: эрэмбэд хэмжилт ачаалагдах ёстой")
	}
}

// Бүх хугацааны хэмжилт: суралцсан суралцагчид хэмжүүрүүд, «Суралцахуйн оноо»; юу ч хийгээгүй элссэн суралцагч мөртэй ч
// утгагүй (дүнд 0 болохгүй); хэмжих хамтын ажиллагаагүй сургалтад «Хамтын ажиллагаа» хамаарахгүй.
func TestMeasureWholeCourse(t *testing.T) {
	srv, s, st := newPlanServer(t)
	tt, _ := register(t, srv, "mxw_t", "teacher")
	cid := jmCourse(t, srv, tt, `{"title":"Хэмжилт","price":0,"published":true}`)
	l1 := jmLesson(t, srv, tt, cid, `{"title":"Нэг","is_free":true,"blocks":`+jmLessonBlocks+`}`)
	s1, u1 := register(t, srv, "mxw_a", "student")
	s2, u2 := register(t, srv, "mxw_b", "student")
	jmEnroll(t, srv, s1, cid)
	jmEnroll(t, srv, s2, cid)
	jmLearn(t, srv, s1, cid, l1)
	_ = s2
	j := jmGet(t, srv, tt, cid, "")
	m, idx, defs := mxMetrics(t, j)
	if defs["collab"]["applicable"] != false || m["collab_note"] != msgCollabNothing || m["loaded"] != true {
		t.Fatalf("хамтын ажиллагаа хамаарахгүй байх ёстой: %v", m)
	}
	learn, ok := mxVal(m, idx, u1, "learn").(float64)
	if !ok || learn <= 0 || learn > 100 || mxVal(m, idx, u1, "collab") != nil || mxVal(m, idx, u1, "understanding") == nil ||
		mxVal(m, idx, u1, "outcome") != float64(100) || mxVal(m, idx, u1, "days") != float64(1) || mxVal(m, idx, u1, "integrity") == nil ||
		mxVal(m, idx, u1, "violations") != float64(0) {
		t.Fatalf("суралцсан суралцагч: %v", m["vals"].(map[string]any)[u1])
	}
	row2, _ := m["vals"].(map[string]any)[u2].([]any)
	if row2 == nil {
		t.Fatalf("элссэн боловч эхлээгүй суралцагч хэмжилтэд мөртэй байх ёстой: %v", m["vals"])
	}
	for i, v := range row2 {
		if v != nil {
			t.Fatalf("эхлээгүй суралцагчийн %d-р хэмжүүр хоосон байх ёстой: %v", i, row2)
		}
	}
	// «Суралцахуйн оноо»-г тооцоход: суралцсан нь утгаараа, эхлээгүй нь алгасагдана («zero» бодлогод ч 0 биш).
	code, r := call(t, srv, "PUT", "/api/me/courses/"+cid+"/journal/config", tt,
		fmt.Sprintf(`{"ver":0,"config":{"v":1,"on":true,"mode":"avg","out_of":100,"cats":%s,"lesson_cat":{"%s":""},"cols":[],"scale":{"preset":"pct"},"pass":60,"missing":"zero","round":1,"metrics":[{"id":"learn","show":true,"count":true}]}}`, mxCats, l1))
	if code != http.StatusOK {
		t.Fatalf("тохиргоо: %d %v", code, r)
	}
	j = jmGet(t, srv, tt, cid, "")
	g1, g2 := jmRow(j, u1)["grade"].(map[string]any), jmRow(j, u2)["grade"].(map[string]any)
	if g1["pct"] != learn || g2["pct"] != nil || jmLen(g2["flags"]) != 0 {
		t.Fatalf("дүн: %v %v (learn %v)", g1, g2, learn)
	}
	m, _, _ = mxMetrics(t, j)
	if codes := mxWarnCodes(m["warnings"]); !slices.Equal(codes, []string{"learn_with_items", "metric_weight_high"}) { // ганц тооцох зүйл
		t.Fatalf("анхааруулга: %v", codes)
	}
	// Хэмжилтийн багц: gen, ангийн нэгтгэл, шалгалтын дундаж −1.
	ms, _ := s.measures().cache.Peek(cid)
	if ms == nil || ms.class.Students != 2 || ms.class.Applicable || ms.class.LearnAvg != int(learn) || ms.by[u1].ExamAvg != -1 || ms.partial {
		t.Fatalf("багц: %+v", ms)
	}
	// Хичээл нуухад (courseEdited) хэмжилт хүчингүй болно.
	if code, r := call(t, srv, "PUT", "/api/courses/"+cid+"/lessons/"+l1, tt, `{"title":"Нэг (засав)","is_free":true,"blocks":`+jmLessonBlocks+`}`); code/100 != 2 {
		t.Fatalf("хичээл засах: %d %v", code, r)
	}
	if got, _ := s.measures().cache.Peek(cid); got != nil {
		t.Fatal("хичээл засахад хэмжилт хүчингүй болох ёстой")
	}
	_ = st
}

// Эх өгөгдлийн цуглуулалт (collab_sources.go): самбарын өдрийн дээд хязгаар, ангийн самбарын хичээл (≥3 суралцагч), анх
// харагдсанаас хойших оногдсон/оролцсон хичээл, багшийг хасах, хэлэлцүүлэг, бие биенээ үнэлэх, хугацаа (цонх ба бүх хугацаа).
func TestCollabCourseSources(t *testing.T) {
	p := newPRClass(t, "mxs_", 4, 2)
	ctx, now := context.Background(), time.Now()
	day := func(n int) string { return now.AddDate(0, 0, -n).Format(time.DateOnly) }
	for i, uid := range p.uids { // A, B, C — 20 хоногийн өмнө; D — 2 хоногийн өмнө элссэн
		ago := 20
		if i == 3 {
			ago = 2
		}
		if !p.mem.SetEnrolledAt(uid, p.cid, now.AddDate(0, 0, -ago)) {
			t.Fatal("элсэлт")
		}
	}
	p.s.rosters.Delete(p.tid)
	course, err := p.st.CourseByID(ctx, p.cid)
	if err != nil {
		t.Fatal(err)
	}
	lessons, err := p.st.LessonsByCourse(ctx, p.cid)
	if err != nil || len(lessons) != 2 {
		t.Fatalf("хичээл: %v %d", err, len(lessons))
	}
	lessons[1].Assignment = &store.Assignment{MaxScore: 10, PeerN: 2}
	sc := &scopedCourse{course: *course, lessons: lessons}
	A, B, C, D := p.uids[0], p.uids[1], p.uids[2], p.uids[3]
	bc := &boardCollab{first: map[string]string{}, names: map[string]string{}, uses: []boardUse{
		// 10 хоногийн өмнө: A, B, C байсан (багш тоологдохгүй) → ангийн хичээл. A: 50 засвар, 30 чат, 300 сек яриа — өдрийн хязгаартай.
		{board: "l/b", day: day(10), u: map[string][5]int{A: {600, 300, 50, 30, 300000}, B: {600, 0, 0, 0, 0}, C: {600, 60, 5, 1, 0}, p.tid: {900, 900, 99, 9, 0}}},
		// 5 хоногийн өмнө: A, B, C → ангийн хичээл (C байсан ч идэвхгүй).
		{board: "l/b", day: day(5), u: map[string][5]int{A: {300, 100, 10, 2, 24000}, B: {300, 50, 3, 0, 0}, C: {10, 0, 0, 0, 0}}},
		// 3 хоногийн өмнө: зөвхөн A, B → ангийн хичээл биш.
		{board: "l/b", day: day(3), u: map[string][5]int{A: {100, 100, 5, 0, 0}, B: {100, 20, 1, 0, 0}}},
		// Өчигдөр: A (идэвхгүй), B, D → ангийн хичээл; D элссэнээсээ хойших ганц хичээлдээ оролцсон.
		{board: "l/b", day: day(1), u: map[string][5]int{A: {200, 0, 0, 0, 0}, B: {200, 100, 2, 0, 0}, D: {200, 150, 8, 3, 0}}},
	}}
	long := strings.Repeat("Маш сайн тайлбарласан, жишээ нэмбэл бүр ойлгомжтой болно. ", 2) // 80+ тэмдэгт
	subs := map[string][]store.Submission{lessons[1].ID: {
		{UserID: A, SubmittedAt: now.AddDate(0, 0, -2), Peers: []store.PeerReview{{ReviewerID: B, Comment: long}}},
		{UserID: B, SubmittedAt: now.AddDate(0, 0, -2), Peers: []store.PeerReview{{ReviewerID: A, Comment: "Сайн ажил болжээ"}}},
		{UserID: C, SubmittedAt: now.AddDate(0, 0, -2), Peers: []store.PeerReview{{ReviewerID: A, Comment: "сайн  АЖИЛ болжээ"}, {ReviewerID: p.tid, Comment: long}}},
		{UserID: p.tid, SubmittedAt: now, Peers: []store.PeerReview{{ReviewerID: A, Comment: long}}}, // багшийн туршилтын хариу — тоологдохгүй
	}}
	out := p.s.collabCourse(ctx, &collabReq{sc: sc, since: now.AddDate(0, 0, -30), days: 30, board: bc, subs: subs, now: now})
	if out.partial || out.cls.SessionDays != 3 || out.cls.N != 4 || out.cls.ChatInUse || out.cls.DiscInUse || out.cls.PeerInUse || !out.cls.PeerReview || !out.cls.applicable() {
		t.Fatalf("анги: %+v (partial %v)", out.cls, out.partial)
	}
	if out.in[p.tid] != nil || out.res[p.tid] != nil {
		t.Fatal("багш хэмжигдэх ёсгүй")
	}
	a := out.in[A]
	if a.Expected != 3 || a.Attended != 2 || a.BoardDays != 4 || a.BoardSec != 1200 || a.BoardActiveSec != 500 || a.OpsCapped != 35 || a.TeamMsgs != 12 ||
		a.VoiceSec != 144 || a.CollabDays != 3 || a.SpanDays != 21 || a.FbAssigned != 2 || a.FbDone != 2 || a.FbAvgRunes != 16 || a.FbDistinct != 0.5 {
		t.Fatalf("A: %+v", a)
	}
	// A: Оролцоо (2/3·40 + 500/1200·25 + 3/3·35)/100 = 0.7208 → 72; Хувь нэмэр: засвар 35/80 = 0.4375, сэтгэгдэл 1·(0.5 + 0.5·16/80)·0.5 = 0.3 →
	// 0.3688 → 37; Харилцаа: яриа (12 + 144/12)/(3·3) → 1 → 100. Оноо (20·0.7208 + 20·0.3688 + 20·1)/60 = 0.6965 → 70.
	if ra := out.res[A]; !slices.Equal(ra.partScores(), []int{72, 37, 100, -1, -1}) || ra.Score != 70 || ra.Coverage != 60 || ra.Provisional {
		t.Fatalf("A-ийн задаргаа: %+v", ra)
	}
	if b := out.in[B]; b.Expected != 3 || b.Attended != 2 || b.FbAssigned != 2 || b.FbDone != 1 || b.FbAvgRunes < 80 || b.FbDistinct != 1 || b.CollabDays != 3 {
		t.Fatalf("B: %+v", b)
	}
	if c := out.in[C]; c.Expected != 3 || c.Attended != 1 || c.FbAssigned != 2 || c.FbDone != 0 || c.BoardDays != 2 || c.CollabDays != 1 {
		t.Fatalf("C: %+v", c)
	}
	// D: элссэнээс өмнөх хичээлүүд оногдохгүй (1/1); 3 хоног → урьдчилсан; даалгавар илгээгээгүй тул сэтгэгдэл хамаарахгүй.
	d := out.in[D]
	if d.Expected != 1 || d.Attended != 1 || d.SpanDays != 3 || d.FbAssigned != 0 || !out.res[D].Provisional || out.res[D].graded() {
		t.Fatalf("D: %+v %+v", d, out.res[D])
	}
	if !out.evidence[A] || !out.evidence[D] {
		t.Fatalf("ул мөр: %v", out.evidence)
	}
	// Цонхноос өмнө илгээсэн даалгавар оногдохгүй (үнэлгээ нь ч цонхны гадна байж болзошгүй).
	out = p.s.collabCourse(ctx, &collabReq{sc: sc, since: now.AddDate(0, 0, -1), days: 1, board: &boardCollab{}, subs: subs, now: now})
	if x := out.in[A]; x != nil && (x.FbAssigned != 0 || x.FbDone != 0) {
		t.Fatalf("цонхны гаднах даалгавар: %+v", x)
	}

	// Хэлэлцүүлэг: 5 сэтгэгдэл, 3 суралцагч → ашиглагдаж байна. A-д B (урт), C хариулсан; B-ийн богино сэтгэгдэл тоологдохгүй.
	add := func(uid, parent, body string) string {
		t.Helper()
		cm := &store.Comment{CourseID: p.cid, LessonID: lessons[0].ID, TeacherID: p.tid, UserID: uid, UserName: uid, ParentID: parent, Body: body}
		if err := p.st.AddComment(ctx, cm); err != nil {
			t.Fatal(err)
		}
		return cm.ID
	}
	a1 := add(A, "", "Энэ хичээлийн гол санаа юу вэ?")
	add(A, a1, "Өөртөө хариулсан нь тооцогдохгүй ээ") // өөртөө
	add(B, "", "ok")
	add(B, a1, "Гол санаа нь хамтран ажиллах юм")
	add(C, a1, "Би ч гэсэн тэгж бодож байна")
	t1 := add(p.tid, a1, "Багшийн тайлбар энд байна шүү")
	add(C, t1, "Багшид хариулсан нь найздаа биш") // багшид
	out = p.s.collabCourse(ctx, &collabReq{sc: sc, since: now.AddDate(0, 0, -30), days: 30, board: bc, comments: true, now: now})
	if !out.cls.DiscInUse || out.cls.ChatInUse {
		t.Fatalf("хэлэлцүүлэг ашиглагдаж байна гэж гарах ёстой: %+v", out.cls)
	}
	if x := out.in[A]; x.CommentCounted != 2 || x.Replies != 0 || x.Uptake != 2 || x.CollabDays != 4 {
		t.Fatalf("A (хэлэлцүүлэг): %+v", x)
	}
	if x := out.in[B]; x.CommentCounted != 1 || x.Replies != 1 || x.Uptake != 0 {
		t.Fatalf("B (хэлэлцүүлэг): %+v", x)
	}
	if x := out.in[C]; x.CommentCounted != 2 || x.Replies != 1 {
		t.Fatalf("C (хэлэлцүүлэг): %+v", x)
	}
	// Сургалтын бүх хугацаа (журнал): ангийн бүх гишүүн, хугацаа — анх харагдсанаас ангийн сүүлийн өдөр (өнөөдөр) хүртэл.
	out = p.s.collabCourse(ctx, &collabReq{sc: sc, board: bc, comments: true, members: true, lastStudy: now, now: now})
	if len(out.in) != 4 || out.in[A].SpanDays != 21 || out.in[D].SpanDays != 3 || !out.res[D].Provisional || out.res[A].weeks != 3 {
		t.Fatalf("бүх хугацаа: A %+v D %+v", out.in[A], out.in[D])
	}
	// Хэмжих зүйлгүй сургалт (цонхтой тайлан): оролт үүсэхгүй, анги уншигдахгүй.
	empty := p.s.collabCourse(ctx, &collabReq{sc: &scopedCourse{course: *course, lessons: lessons[:1]}, since: now.AddDate(0, 0, -30), days: 30, now: now})
	if len(empty.in) != 0 || empty.cls.applicable() || empty.cls.N != 0 {
		t.Fatalf("хоосон сургалт: %+v %+v", empty.in, empty.cls)
	}
}

// Ревьюгийн засвар: зөвхөн харилцан үнэлгээтэй сургалтад өнөөдөр 3 дахь тоологдох үнэлэгч гарахад суралцагчийн карт
// «хамаарахгүй» хэвээр (өчигдрийн snapshot-д ашиглагдаагүй); snapshot болсны дараа л нээгдэнэ. Багшид шууд хамаарна.
func TestMyMeasureLiveRatersHidden(t *testing.T) {
	p := newPRClass(t, "mxl_", 4, 1)
	p.season(t, 0, 1, 2, 3)
	p.s.rosters.Delete(p.tid)
	get := func() map[string]any {
		t.Helper()
		code, r := call(t, p.srv, "GET", "/api/courses/"+p.cid+"/my-measure", p.tok[3], "")
		if code != http.StatusOK {
			t.Fatalf("my-measure: %d %v", code, r)
		}
		return r["collab"].(map[string]any)
	}
	before := get()
	if before["applicable"] != false {
		t.Fatalf("хоосон сургалт: %v", before)
	}
	// Өнөөдөр 0, 1, 2 → 3-ыг үнэлэв (шууд 3 тоологдох үнэлэгч).
	p.rateOK(t, 0, 3, 80)
	p.rateOK(t, 1, 3, 70)
	p.rateOK(t, 2, 3, 90)
	p.s.measuresForget(p.cid)
	if code, r := call(t, p.srv, "GET", "/api/me/courses/"+p.cid+"/journal/students/"+p.uids[3]+"/measure", p.tt, ""); code != http.StatusOK ||
		r["class"].(map[string]any)["collab_applicable"] != true {
		t.Fatalf("багшид шууд хамаарах ёстой: %d %v", code, r)
	}
	if now := get(); !reflect.DeepEqual(before, now) {
		t.Fatalf("өнөөдрийн үнэлгээ суралцагчийн картыг нээв:\n%v\n%v", before, now)
	}
	// Өчигдрийнх болговол (snapshot) нээгдэнэ.
	for _, from := range []int{0, 1, 2} {
		p.age(t, from, 3, "")
	}
	p.s.peers.Delete(p.cid)
	if c := get(); c["applicable"] != true || len(c["parts"].([]any)) != 5 {
		t.Fatalf("snapshot-ийн дараа: %v", c)
	}
}

// mxFailStore — whole-course хэмжилтийн эхний уншилтыг (Sessions) унагаж, дуудлагыг тоолно.
type mxFailStore struct {
	store.Store
	n *atomic.Int32
}

func (f mxFailStore) Sessions(context.Context, store.ActivityFilter, int) ([]store.StudySession, error) {
	f.n.Add(1)
	return nil, errors.New("сангийн алдаа")
}

// Ревьюгийн засвар: бүтэлгүйтсэн хэмжилт measureFailTTL хугацаанд кэшлэгдэнэ — дараагийн хүсэлтүүд (суралцагчийн хуудас
// үзэлт г.м.) хүнд тооцоог дахин эхлүүлэхгүй, 503 шууд; багшийн refresh (measuresForget) нь дахин оролдуулна.
func TestMeasureFailureCached(t *testing.T) {
	p := newPRClass(t, "mxe_", 2, 1)
	ctx := context.Background()
	course, err := p.st.CourseByID(ctx, p.cid)
	if err != nil {
		t.Fatal(err)
	}
	n := &atomic.Int32{}
	orig := p.s.store
	p.s.store = mxFailStore{orig, n}
	defer func() { p.s.store = orig }()
	for range 3 {
		if _, err := p.s.measuresFor(ctx, course); err == nil {
			t.Fatal("алдаа хүлээсэн")
		}
	}
	if n.Load() != 1 {
		t.Fatalf("бүтэлгүйтсэн тооцоо %d удаа эхэлсэн, 1 хүлээсэн", n.Load())
	}
	res, body := rawCall(t, p.srv, "GET", "/api/courses/"+p.cid+"/my-measure", p.tok[0], nil)
	if res.StatusCode != http.StatusServiceUnavailable || res.Header.Get("Retry-After") != "5" || n.Load() != 1 {
		t.Fatalf("кэшлэгдсэн алдаа: %d %s (%d)", res.StatusCode, body, n.Load())
	}
	p.s.measuresForget(p.cid)
	if _, err := p.s.measuresFor(ctx, course); err == nil || n.Load() != 2 {
		t.Fatalf("forget-ийн дараа дахин оролдох ёстой: %v %d", err, n.Load())
	}
	p.s.store = orig
	p.s.measuresForget(p.cid)
	if ms, err := p.s.measuresFor(ctx, course); err != nil || ms == nil {
		t.Fatalf("сэргэсний дараа: %v", err)
	}
}
