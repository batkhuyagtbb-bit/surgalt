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
