package httpapi

import (
	"fmt"
	"strings"
	"testing"
)

// Интерактив хичээл: шинэ төрлийн асуулт (дараалал, нөхөх, ангилах), сэжүүр, видеон доторх асуулт, салаалсан хэсэг.
func TestInteractiveBlocks(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "iteach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Интерактив","price":0,"published":true}`)
	cid := c["id"].(string)
	blocks := `[
		{"id":"qord","type":"quiz","quiz":{"kind":"order","question":"Эрэмбэл","options":["нэг","хоёр","гурав","дөрөв"]}},
		{"id":"qfil","type":"quiz","quiz":{"kind":"fill","question":"Монголын нийслэл [[Улаанбаатар|УБ]], далайгүй [[орон]]."}},
		{"id":"qgrp","type":"quiz","quiz":{"kind":"group","question":"Ангил","left":["Жимс","Ногоо"],"options":["алим","лууван","усан үзэм","байцаа"],"correct":[0,1,0,1]}},
		{"id":"qhnt","type":"quiz","quiz":{"question":"2+2?","options":["3","4"],"correct":[1],"explain":"Дөрөв","hints":["Гурваас их","Таваас бага"]}},
		{"id":"txtw","type":"text","text":"Нэмэлт тайлбар","show_if":{"block":"qhnt","when":"wrong"}},
		{"id":"qext","type":"quiz","quiz":{"question":"Нэмэлт?","options":["a","b"],"correct":[0]},"show_if":{"block":"qhnt","when":"wrong"}},
		{"id":"vid1","type":"video","url":"https://example.com/v.mp4","cues":[
			{"id":"cue2","at":90,"quiz":{"question":"Хоёр дахь?","options":["x","y"],"correct":[1]}},
			{"id":"cue1","at":30,"quiz":{"question":"Эхний?","options":["x","y"],"correct":[0]}}]}]`
	code, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"И","is_free":true,"blocks":`+blocks+`}`)
	if code != 201 {
		t.Fatalf("үүссэнгүй: %d %v", code, l)
	}
	lid := l["id"].(string)
	base := "/api/courses/" + cid + "/lessons/" + lid + "/quiz/"
	st, _ := register(t, srv, "istud", "student")
	_, got := call(t, srv, "GET", "/api/courses/"+cid+"/lessons/"+lid, st, "")
	bs := got["blocks"].([]any)
	quiz := func(i int) map[string]any { return bs[i].(map[string]any)["quiz"].(map[string]any) }
	pos := func(view []any, v string) int {
		for i, x := range view {
			if x == v {
				return i
			}
		}
		return -1
	}

	// Дараалал: зүйлс холилдож очно; зөв дарааллаар нь харагдаж буй индексүүдийг илгээнэ.
	ord := quiz(0)["options"].([]any)
	if fmt.Sprint(ord) == "[нэг хоёр гурав дөрөв]" {
		t.Fatal("дарааллын зүйлс холилдоогүй")
	}
	good := fmt.Sprintf(`{"order":[%d,%d,%d,%d]}`, pos(ord, "нэг"), pos(ord, "хоёр"), pos(ord, "гурав"), pos(ord, "дөрөв"))
	if _, r := call(t, srv, "POST", base+"qord", st, good); r["correct"] != true {
		t.Fatalf("дараалал зөв байх ёстой: %v", r)
	}
	if _, r := call(t, srv, "POST", base+"qord", st, `{"order":[0,1,2,3]}`); r["correct"] != false || r["order"] == nil {
		t.Fatalf("буруу дараалал ба зөв нь ирэх ёстой: %v", r)
	}

	// Нөхөх: зөв үгс суралцагчид очихгүй.
	fq := quiz(1)
	if strings.Contains(fmt.Sprint(fq), "Улаанбаатар") || fq["blanks"] != float64(2) || !strings.Contains(fq["question"].(string), "[[ ]]") {
		t.Fatalf("нөхөх асуултын зөв үг задарсан эсвэл хоосон зай буруу: %v", fq)
	}
	if _, r := call(t, srv, "POST", base+"qfil", st, `{"fills":["уб","Орон."]}`); r["correct"] != true {
		t.Fatalf("нөхөх зөв байх ёстой: %v", r)
	}
	if _, r := call(t, srv, "POST", base+"qfil", st, `{"fills":["Дархан","орон"]}`); r["correct"] != false || fmt.Sprint(r["fills"]) != "[Улаанбаатар орон]" {
		t.Fatalf("нөхөх буруу ба зөв нь ирэх ёстой: %v", r)
	}

	// Ангилах: зүйл бүрт (харагдаж буй дарааллаар) ангиллын дугаар.
	gq := quiz(2)
	if gq["correct"] != nil {
		t.Fatal("ангиллын зөв хариулт задарсан")
	}
	cat := map[string]int{"алим": 0, "лууван": 1, "усан үзэм": 0, "байцаа": 1}
	var gs []string
	for _, it := range gq["options"].([]any) {
		gs = append(gs, fmt.Sprint(cat[it.(string)]))
	}
	if _, r := call(t, srv, "POST", base+"qgrp", st, `{"groups":[`+strings.Join(gs, ",")+`]}`); r["correct"] != true {
		t.Fatalf("ангилал зөв байх ёстой: %v", r)
	}
	if _, r := call(t, srv, "POST", base+"qgrp", st, `{"groups":[0,0,0,0]}`); r["correct"] != false {
		t.Fatal("буруу ангилал")
	}

	// Сэжүүр: урьдчилж очихгүй; буруу хариулах бүрт дараагийнх нь, дууссаны дараа л зөв хариу.
	hq := quiz(3)
	if hq["hints"] != nil || hq["hint_n"] != float64(2) {
		t.Fatalf("сэжүүр задарсан эсвэл тоо буруу: %v", hq)
	}
	if _, r := call(t, srv, "POST", base+"qhnt", st, `{"answer":[0],"tries":0}`); r["hint"] != "Гурваас их" || r["retry"] != true || r["answer"] != nil || r["explain"] != nil {
		t.Fatalf("эхний сэжүүр: %v", r)
	}
	if _, r := call(t, srv, "POST", base+"qhnt", st, `{"answer":[0],"tries":1}`); r["hint"] != "Таваас бага" || r["answer"] != nil {
		t.Fatalf("хоёр дахь сэжүүр: %v", r)
	}
	if _, r := call(t, srv, "POST", base+"qhnt", st, `{"answer":[0],"tries":2}`); r["hint"] != nil || fmt.Sprint(r["answer"]) != "[1]" {
		t.Fatalf("сэжүүр дууссаны дараа зөв хариу: %v", r)
	}
	_, r := call(t, srv, "POST", base+"qhnt", st, `{"answer":[1],"tries":0}`)
	// Салаалсан хэсгийн асуулт (qext) заавал биш: үндсэн 4 асуултад зөв хариулахад эзэмшсэнд тооцно.
	if r["correct"] != true || r["quiz_total"] != float64(4) || r["mastered"] != true {
		t.Fatalf("нөхцөлт асуулт эзэмшилд тооцогдох ёсгүй: %v", r)
	}
	if si := bs[4].(map[string]any)["show_if"].(map[string]any); si["block"] != "qhnt" || si["when"] != "wrong" {
		t.Fatalf("нөхцөл очих ёстой: %v", si)
	}

	// Видеон доторх асуулт: цагаар эрэмбэлэгдэж, зөв хариултгүй очно; /quiz/{cue}-ээр хариулна.
	cues := bs[6].(map[string]any)["cues"].([]any)
	c0 := cues[0].(map[string]any)
	if len(cues) != 2 || c0["id"] != "cue1" || c0["at"] != float64(30) || c0["quiz"].(map[string]any)["correct"] != nil {
		t.Fatalf("видеоны асуулт: %v", cues)
	}
	if _, r := call(t, srv, "POST", base+"cue1", st, `{"answer":[0]}`); r["correct"] != true {
		t.Fatalf("видеоны асуултад хариулах: %v", r)
	}

	// Буруу нөхцөл: дараагийн асуултыг заасан, эсвэл асуулт биш хэсэг.
	for _, bad := range []string{
		`[{"id":"txt1","type":"text","text":"a","show_if":{"block":"q001","when":"right"}},{"id":"q001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}}]`,
		`[{"id":"q001","type":"quiz","quiz":{"question":"?","options":["a","b"],"correct":[0]}},{"id":"txt1","type":"text","text":"a","show_if":{"block":"q001","when":"maybe"}}]`,
		`[{"id":"q001","type":"quiz","quiz":{"kind":"fill","question":"хоосон зайгүй"}}]`,
		`[{"id":"q001","type":"quiz","quiz":{"kind":"group","question":"?","left":["a","b"],"options":["x","y"],"correct":[0]}}]`,
	} {
		if code, r := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Б","is_free":true,"blocks":`+bad+`}`); code != 400 {
			t.Fatalf("буруу агуулга хадгалагдах ёсгүй: %d %v", code, r)
		}
	}
}

// Бие биенээ үнэлэх даалгавар: хариугаа илгээсний дараа л ангийн найзынхаа хариуг нэргүй үнэлнэ; зохиогч оноо,
// сэтгэгдлийг л харна (хэн өгснийг үгүй), багш хэн өгснийг харна.
func TestPeerReview(t *testing.T) {
	srv, _ := newTestServer(t)
	defer srv.Close()
	tt, _ := register(t, srv, "prteach", "teacher")
	_, c := call(t, srv, "POST", "/api/courses", tt, `{"title":"Эссе","price":0,"published":true}`)
	cid := c["id"].(string)
	if code, _ := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Э","is_free":true,"assignment":{"max_score":10,"peer_n":9}}`); code != 400 {
		t.Fatalf("peer_n хязгаар: %d", code)
	}
	_, l := call(t, srv, "POST", "/api/courses/"+cid+"/lessons", tt, `{"title":"Эссе бич","is_free":true,"assignment":{"max_score":10,"peer_n":2}}`)
	base := "/api/courses/" + cid + "/lessons/" + l["id"].(string)
	toks, ids := []string{}, []string{}
	for _, n := range []string{"pra", "prb", "prc"} {
		tok, uid := register(t, srv, n, "student")
		call(t, srv, "POST", "/api/courses/"+cid+"/enroll", tok, "")
		toks, ids = append(toks, tok), append(ids, uid)
	}
	if code, _ := call(t, srv, "GET", base+"/peer-review", toks[0], ""); code != 403 {
		t.Fatalf("хариугаа илгээгээгүй бол үнэлэхгүй: %d", code)
	}
	for i, tok := range toks {
		if code, r := call(t, srv, "POST", base+"/submit", tok, fmt.Sprintf(`{"text":"хариу %d дугаар суралцагчийн"}`, i)); code != 200 && code != 201 {
			t.Fatalf("илгээх: %d %v", code, r)
		}
	}
	_, d := call(t, srv, "GET", base+"/peer-review", toks[0], "")
	items := d["items"].([]any)
	if len(items) != 2 || d["need"] != float64(2) || d["done"] != float64(0) {
		t.Fatalf("үнэлэх 2 хариу оногдох ёстой: %v", d)
	}
	if s := fmt.Sprint(d); strings.Contains(s, ids[1]) || strings.Contains(s, ids[2]) || strings.Contains(s, "хариу 0 ") {
		t.Fatalf("зохиогчийн ID задарсан эсвэл өөрийн хариу оногдсон: %v", d)
	}
	key := items[0].(map[string]any)["key"].(string)
	if code, _ := call(t, srv, "POST", base+"/peer-review/"+key, toks[0], `{"score":11,"comment":"маш сайн болсон байна"}`); code != 400 {
		t.Fatalf("оноо хязгаараас хэтэрсэн: %d", code)
	}
	if code, _ := call(t, srv, "POST", base+"/peer-review/"+key, toks[0], `{"score":8,"comment":"ок"}`); code != 400 {
		t.Fatalf("богино сэтгэгдэл: %d", code)
	}
	if code, r := call(t, srv, "POST", base+"/peer-review/"+key, toks[0], `{"score":8,"comment":"Бүтэц сайн, жишээ нэмбэл зүгээр"}`); code != 200 {
		t.Fatalf("үнэлэх: %d %v", code, r)
	}
	if code, _ := call(t, srv, "POST", base+"/peer-review/deadbeefdeadbeef", toks[0], `{"score":8,"comment":"Бүтэц сайн, жишээ нэмбэл зүгээр"}`); code != 404 {
		t.Fatalf("оногдоогүй хариу: %d", code)
	}
	_, d = call(t, srv, "GET", base+"/peer-review", toks[0], "")
	if d["done"] != float64(1) {
		t.Fatalf("нэг үнэлсэн байх ёстой: %v", d)
	}
	// Зохиогч: оноо, сэтгэгдэл харагдана, үнэлэгчийн ID үгүй.
	seen := false
	for i := 1; i < 3; i++ {
		_, a := call(t, srv, "GET", base+"/assignment", toks[i], "")
		sub := a["submission"].(map[string]any)
		if ps, _ := sub["peers"].([]any); len(ps) == 1 {
			seen = true
			if strings.Contains(fmt.Sprint(sub), ids[0]) || sub["peer_avg"] != float64(8) {
				t.Fatalf("үнэлэгч задарсан эсвэл дундаж буруу: %v", sub)
			}
		}
	}
	if !seen {
		t.Fatal("зохиогчид үнэлгээ харагдах ёстой")
	}
	// Багш: хэн өгснийг харна.
	_, ts := call(t, srv, "GET", base+"/submissions", tt, "")
	if !strings.Contains(fmt.Sprint(ts), ids[0]) {
		t.Fatalf("багшид үнэлэгч харагдах ёстой: %v", ts)
	}
}
