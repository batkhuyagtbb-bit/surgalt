package httpapi

import (
	"encoding/json"
	"math"
	"slices"
	"strings"
	"testing"
	"time"

	"surgalt/internal/store"
)

// ---- «Хамтын ажиллагааны дүн» — цэвэр загварын хүснэгтэн тест (гараар тооцсон утгууд) ----

func collabPart(res CollabResult, id string) CollabPart {
	for _, p := range res.Parts {
		if p.ID == id {
			return p
		}
	}
	return CollabPart{Score: -99}
}

func collabItem(p CollabPart, id string) CollabItem {
	for _, it := range p.Items {
		if it.ID == id {
			return it
		}
	}
	return CollabItem{Score: -99}
}

func wantParts(t *testing.T, what string, res CollabResult, want [5]int) {
	t.Helper()
	got := res.partScores()
	if !slices.Equal(got, want[:]) {
		t.Fatalf("%s: хэсгүүд %v, хүлээсэн %v (%+v)", what, got, want, res)
	}
}

// balancedInput — SPEC §5.4 #1-ийн суралцагч (28 хоногийн цонх, 4 долоо хоног).
func balancedInput() (*collabInput, *collabClass) {
	return &collabInput{SpanDays: 28, Expected: 4, Attended: 3, BoardSec: 3600, BoardActiveSec: 2160, BoardDays: 3, OpsCapped: 45,
			TeamMsgs: 4, VoiceSec: 36, ChatCounted: 5, Replies: 2, Uptake: 3, CollabDays: 3, FbAssigned: 2, FbDone: 2, FbAvgRunes: 40, FbDistinct: 1,
			Peer: &peerAdj{R: 80, W: 4, Raters: 4, Raw: 84}, Rated: 4, RatedSD: 8},
		&collabClass{ChatInUse: true, PeerInUse: true, SessionDays: 4, PeerReview: true, N: 6}
}

// #1 Тэнцвэртэй суралцагч. Оролцоо: (0.75·40 + 0.6·25 + 0.75·35)/100 = 0.7125 → 71. Хувь нэмэр: засвар 45/(20·max(3, 4)) =
// 0.5625, сэтгэгдэл 2/2·(0.5 + 0.5·40/80)·1 = 0.75 → (0.5625 + 0.75)/2 = 0.65625 → 66. Харилцаа: яриа 4 + 36/12 + 5 = 12 →
// 12/(3·4) = 1; хариулт 2/4; хариу авсан 3/3 → (45 + 15 + 25)/100 = 0.85 → 85. Найзуудын үнэлгээ 80 (жин 4 ≥ 3 → бүтэн 30).
// Үнэлэгчийн хариуцлага: 4/5·60 + 1·40 = 88. Нийлмэл: (20·0.7125 + 20·0.65625 + 20·0.85 + 30·0.8 + 10·0.88)/100 = 77.175 → 77.
// Найдвартай байдал: 0.6·100 + 40·min(1, (3 + 4)/8) = 95.
// (SPEC-ийн гараар бодсон 75 / 79 / 86 нь томьёотой зөрсөн: засварын хуваарьт max(самбарын өдөр, оногдсон хичээл) = 4-ийг
// биш 3-ыг авсан, найдвартай байдлын гүнийг буруу бодсон — томьёог дагав.)
func TestCollabBalanced(t *testing.T) {
	in, cls := balancedInput()
	res := scoreCollab(in, cls)
	wantParts(t, "тэнцвэртэй", res, [5]int{71, 66, 85, 80, 88})
	if res.Score != 77 || res.Level != collabActive || res.Confidence != 95 || res.Coverage != 100 || res.Provisional || !res.Applicable ||
		res.Days != 3 || res.Raters != 4 || res.PeerRaw != 84 || len(res.Flags) != 0 {
		t.Fatalf("тэнцвэртэй: %+v", res)
	}
	p := collabPart(res, collabPartID)
	if it := collabItem(p, "sessions"); it.V != 3 || it.Of != 4 || it.Score != 75 || it.W != 40 {
		t.Fatalf("sessions: %+v", it)
	}
	if it := collabItem(p, "engaged"); it.V != 2160 || it.Of != 3600 || it.Score != 60 {
		t.Fatalf("engaged: %+v", it)
	}
	if it := collabItem(collabPart(res, collabContribID), "ops"); it.V != 45 || it.Of != 80 || it.Score != 56 {
		t.Fatalf("ops: %+v", it)
	}
	if it := collabItem(collabPart(res, collabInteractID), "talk"); it.V != 12 || it.Of != 12 || it.Score != 100 {
		t.Fatalf("talk: %+v", it)
	}
	if pp := collabPart(res, collabPeerID); pp.EffW != 30 || pp.W != 30 {
		t.Fatalf("peer: %+v", pp)
	}
	// Оногдсон хичээл самбарын өдрөөс олон биш бол засвар 45/60 = 0.75 → Хувь нэмэр 75, нийлмэл 79 (SPEC-ийн тоо).
	in.Expected, in.Attended = 3, 3
	res = scoreCollab(in, cls)
	if got := res.partScores(); got[1] != 75 {
		t.Fatalf("хувь нэмэр (оногдсон 3): %v", got)
	}
}

// #2 Зөвхөн чаттай сургалт: өдөр 2/4 → Оролцоо 50; яриа 6/12, хариулт 0, хариу авсан 1/3 → (0.5·45 + 0 + 0.3333·25)/100 =
// 0.3083 → 31; хамаарах жин 40; (20·0.5 + 20·0.3083)/40 = 0.404 → 40. Найдвартай байдал 0.6·40 + 40·2/8 = 34.
func TestCollabChatOnly(t *testing.T) {
	res := scoreCollab(&collabInput{SpanDays: 28, CollabDays: 2, ChatCounted: 6, Uptake: 1}, &collabClass{ChatInUse: true, N: 5})
	wantParts(t, "чат", res, [5]int{50, -1, 31, -1, -1})
	if res.Score != 40 || res.Coverage != 40 || res.Level != collabGrowing || res.Confidence != 34 {
		t.Fatalf("чат: %+v", res)
	}
}

// #3 Идэвхгүй оролцоо: ангийн хоёр хичээлд байсан ч идэвхтэй секунд, засвар 0 → бүгд 0 (хамаарах жин 60), «Анхаарах».
func TestCollabIdlePresence(t *testing.T) {
	res := scoreCollab(&collabInput{SpanDays: 28, Expected: 2, BoardDays: 2, BoardSec: 1800}, &collabClass{SessionDays: 2, N: 4})
	wantParts(t, "идэвхгүй", res, [5]int{0, 0, 0, -1, -1})
	if res.Score != 0 || res.Coverage != 60 || res.Level != collabAttention {
		t.Fatalf("идэвхгүй: %+v", res)
	}
	// Ижил суралцагч анги самбар ашиглаагүй сургалтад: тэг биш — хэмжих зүйлгүй.
	if r := scoreCollab(&collabInput{SpanDays: 28}, &collabClass{N: 4}); r.Score != -1 || r.Applicable {
		t.Fatalf("боломжгүй үед тэг авах ёсгүй: %+v", r)
	}
}

// #5 Хэмжих зүйлгүй сургалт: оноо −1, applicable false, бүх хэсэг −1. #6 Зөвхөн үнэлэгчийн хариуцлага хамаарах: жин 10 < 40.
func TestCollabNothingAndThreshold(t *testing.T) {
	res := scoreCollab(&collabInput{SpanDays: 60, Rated: 2, RatedSD: 5}, &collabClass{N: 5})
	wantParts(t, "хоосон", res, [5]int{-1, -1, -1, -1, -1})
	if res.Score != -1 || res.Applicable || res.Level != collabNone || collabLevelLabels[res.Level] != "Өгөгдөл хангалтгүй" {
		t.Fatalf("хоосон: %+v", res)
	}
	// 3/4·60 + 1·40 = 85, гэхдээ хамаарах жин 10.
	res = scoreCollab(&collabInput{SpanDays: 28, Rated: 3, RatedSD: 10}, &collabClass{PeerInUse: true, N: 5})
	wantParts(t, "босго", res, [5]int{-1, -1, -1, -1, 85})
	if res.Score != -1 || res.Coverage != 10 || !res.Applicable || res.Level != collabNone {
		t.Fatalf("босго: %+v", res)
	}
	// Яг 40 (Оролцоо + Харилцаа) — оноо гарна; 30 + 10 (2 үнэлэгчтэй найзуудын үнэлгээ 20 + хариуцлага 10 = 30) — гарахгүй.
	res = scoreCollab(&collabInput{SpanDays: 28, Peer: &peerAdj{R: 90, W: 2, Raters: 2, Raw: 88}, Rated: 1}, &collabClass{PeerInUse: true, N: 3})
	if res.Score != -1 || res.Coverage != 30 || collabPart(res, collabPeerID).EffW != 20 {
		t.Fatalf("2 үнэлэгч: %+v", res)
	}
}

// #7 Урьдчилсан: 5 хоногийн хугацаа — оноо харагдана, найдвартай байдал ≤ 30, дүнд тооцогдохгүй.
func TestCollabProvisional(t *testing.T) {
	in, cls := balancedInput()
	in.SpanDays = 5
	res := scoreCollab(in, cls)
	if !res.Provisional || res.Score < 0 || res.Confidence != 30 || !slices.Contains(res.Flags, flagProvisional) || res.graded() {
		t.Fatalf("урьдчилсан: %+v", res)
	}
	st := &StudentStat{collabRes: &res}
	st.Dims = st.dimScores()
	if v, ok := metricValue(st, "collab", nil); !ok || int(v) != res.Score {
		t.Fatalf("урьдчилсан оноо баганад харагдах ёстой: %v %v", v, ok)
	}
	if _, ok := metricGrade(st, "collab", nil); ok {
		t.Fatal("урьдчилсан оноо дүнд тооцогдох ёсгүй")
	}
	in.SpanDays = 7
	if r := scoreCollab(in, cls); r.Provisional || !r.graded() {
		t.Fatalf("7 хоног: %+v", r)
	}
	// Долоо хоног: clamp(ceil(хоног/7), 2, 8).
	for days, want := range map[int]int{0: 2, 5: 2, 14: 2, 15: 3, 28: 4, 56: 8, 400: 8} {
		if got := collabWeeks(days); got != want {
			t.Fatalf("collabWeeks(%d) = %d, хүлээсэн %d", days, got, want)
		}
	}
}

// Түвшин ба найдвартай байдлын үг.
func TestCollabLevels(t *testing.T) {
	for score, want := range map[int]string{-1: collabNone, 0: collabAttention, 39: collabAttention, 40: collabGrowing, 69: collabGrowing,
		70: collabActive, 84: collabActive, 85: collabLead, 100: collabLead} {
		if got := collabLevel(score); got != want {
			t.Fatalf("collabLevel(%d) = %s, хүлээсэн %s", score, got, want)
		}
	}
	if collabConfLabel(70) != "Найдвартай" || collabConfLabel(69) != "Дунд" || collabConfLabel(40) != "Дунд" || collabConfLabel(39) != "Урьдчилсан" {
		t.Fatal("найдвартай байдлын үг")
	}
}

// peerBookOf — "үнэлэгч>үнэлэгдэгч" → оноо; бүх үнэлэгч тоологдоно (counted), анги = нэрлэсэн бүх хүн.
func peerBookOf(ratings map[string]int, extra ...string) *peerBook {
	class := map[string]TeacherBrief{}
	var rs []store.PeerRating
	keys := make([]string, 0, len(ratings))
	for k := range ratings {
		keys = append(keys, k)
	}
	slices.Sort(keys)
	for _, k := range keys {
		from, to, _ := strings.Cut(k, ">")
		class[from], class[to] = TeacherBrief{ID: from, DisplayName: from}, TeacherBrief{ID: to, DisplayName: to}
		rs = append(rs, store.PeerRating{RaterID: from, RateeID: to, Score: ratings[k], UpdatedAt: time.Now()})
	}
	for _, id := range extra {
		class[id] = TeacherBrief{ID: id, DisplayName: id}
	}
	return newPeerBook(rs, class, func(string) bool { return true }, time.Time{}, "")
}

func near(a, b float64) bool { return math.Abs(a-b) < 0.01 }

// #8 Зөөлөн үнэлэгч: D бүгдэд 100 (A, B, C, E); E → A 60, B 40; F → A 80, B 70, C 60.
// μ = 710/9 = 78.89; хазайлт D +10.56 (4/8·21.11), E −9.63 (2/6·−28.89), F −3.81 (3/7·−8.89); D нэг хэвийн (n = 4, sd = 0) → жин 0.5.
// a: D→* 89.44; E→A 69.63, E→B 49.63; F→A 83.81, F→B 73.81, F→C 63.81; μ_adj = 698.47/9 = 77.61.
// A = (44.72 + 69.63 + 83.81 + 232.82)/5.5 = 78.36 → 78; B = 400.98/5.5 = 72.91 → 73; C = (44.72 + 63.81 + 232.82)/4.5 = 75.86 → 76
// (C-ийн жин 1.5 → найзуудын үнэлгээний жин 0.5-аар). Засваргүй бол A 79.44, B 74.44.
func TestAdjustPeersLeniency(t *testing.T) {
	b := peerBookOf(map[string]int{"D>A": 100, "D>B": 100, "D>C": 100, "D>E": 100, "E>A": 60, "E>B": 40, "F>A": 80, "F>B": 70, "F>C": 60})
	adj := adjustPeers(b)
	a, bb, c := adj["A"], adj["B"], adj["C"]
	if !near(a.R, 78.36) || !near(bb.R, 72.91) || !near(c.R, 75.86) {
		t.Fatalf("засварласан: A %.3f B %.3f C %.3f", a.R, bb.R, c.R)
	}
	if math.Round(a.R) != 78 || math.Round(bb.R) != 73 || math.Round(c.R) != 76 {
		t.Fatalf("бүхэлчилсэн: %v %v %v", a.R, bb.R, c.R)
	}
	if !near(a.Raw, 79.44) || !near(bb.Raw, 74.44) || a.Raters != 3 || bb.Raters != 3 || c.Raters != 2 {
		t.Fatalf("түүхий/үнэлэгч: %+v %+v %+v", a, bb, c)
	}
	if a.W != 2.5 || c.W != 1.5 || !slices.Contains(c.Flags, flagFewRaters) || !slices.Contains(a.Flags, flagFewRaters) {
		t.Fatalf("жин/тэмдэглэгээ: %+v %+v", a, c)
	}
	if d := adj["D"]; d.Raters != 0 || !slices.Equal(d.Flags, []string{flagUniformRater}) {
		t.Fatalf("нэг хэвийн үнэлэгч D: %+v", d)
	}
	// Нийлмэл оноонд C-ийн найзуудын үнэлгээний хүчинтэй жин 30·1.5/3 = 15.
	res := scoreCollab(&collabInput{SpanDays: 28, Peer: &c}, &collabClass{PeerInUse: true, N: 6})
	if p := collabPart(res, collabPeerID); p.Score != 76 || p.EffW != 15 {
		t.Fatalf("C-ийн хэсэг: %+v", p)
	}
}

// #9 Тохиролцоо: X ↔ Y бие биедээ 100; Y → Z 60; P → X 60, Y 70; Q → X 60. μ = 75, босго max(90, 90) = 90; X (n = 1), Y (n = 2)
// хоёулаа 3-аас цөөн хүн үнэлсэн → хоёр чиглэл хоёулаа тэмдэглэгдэж, жин 0.5.
// Хазайлт X +5, Y +1.67, P −3.33, Q −3 → a: X→Y 95, Y→X 98.33, Y→Z 58.33, P→X 63.33, P→Y 73.33, Q→X 63; μ_adj = 75.22.
// X = (0.5·98.33 + 63.33 + 63 + 3·75.22)/5.5 = 72.94 → 73 (харилцан жин хагаслаагүй бол 75.06 → 75).
func TestAdjustPeersCollusion(t *testing.T) {
	adj := adjustPeers(peerBookOf(map[string]int{"X>Y": 100, "Y>X": 100, "Y>Z": 60, "P>X": 60, "P>Y": 70, "Q>X": 60}))
	x, y := adj["X"], adj["Y"]
	if !near(x.R, 72.94) || math.Round(x.R) != 73 || x.W != 2.5 || !slices.Contains(x.Flags, flagMutualHigh) {
		t.Fatalf("X: %+v", x)
	}
	if !near(y.R, 77.0) || y.W != 1.5 || !slices.Contains(y.Flags, flagMutualHigh) {
		t.Fatalf("Y: %+v", y)
	}
	if z := adj["Z"]; slices.Contains(z.Flags, flagMutualHigh) || z.W != 1 {
		t.Fatalf("Z тэмдэглэгдэх ёсгүй: %+v", z)
	}
}

// #10 Захын утга тайрах: 80, 82, 78, 20 → медиан 79 → [54, 104] → 20 нь 54 болж дундаж 73.5. 4-өөс цөөн бол хөндөхгүй.
func TestWinsorize(t *testing.T) {
	got, cut := winsorize([]float64{80, 82, 78, 20})
	if !cut || !slices.Equal(got, []float64{80, 82, 78, 54}) || (got[0]+got[1]+got[2]+got[3])/4 != 73.5 {
		t.Fatalf("winsorize: %v %v", got, cut)
	}
	if got, cut := winsorize([]float64{90, 90, 10}); cut || got[2] != 10 {
		t.Fatalf("3 утга: %v %v", got, cut)
	}
	if median([]float64{5, 1, 3}) != 3 || median([]float64{4, 1, 3, 2}) != 2.5 {
		t.Fatal("median")
	}
	// Бүтэн урсгалд: A-г дөрвөн хүн үнэлсэн — гурав нь 80 орчим, нэг нь 0 → «winsorized», оноо тайрсан утгаар.
	adj := adjustPeers(peerBookOf(map[string]int{"B>A": 80, "C>A": 82, "D>A": 78, "E>A": 0}))
	if a := adj["A"]; !slices.Contains(a.Flags, flagWinsorized) || a.Raters != 4 || a.R < 60 {
		t.Fatalf("тайралт: %+v", a)
	}
}

// #11 Хүчтэй анги: бүгд бие биедээ 95 → μ = 95, харилцан өндрийн босго max(90, 110) = 110 > 100 — хэн ч тэмдэглэгдэхгүй.
func TestAdjustPeersStrongClass(t *testing.T) {
	rs := map[string]int{}
	ids := []string{"A", "B", "C", "D"}
	for _, a := range ids {
		for _, b := range ids {
			if a != b {
				rs[a+">"+b] = 95
			}
		}
	}
	for uid, pa := range adjustPeers(peerBookOf(rs)) {
		if len(pa.Flags) != 0 || !near(pa.R, 95) || pa.W != 3 {
			t.Fatalf("%s: %+v", uid, pa)
		}
	}
	// 5 хүн (хүн бүр 4 найзаа 95) — нэг хэвийн үнэлэгч гэж тэмдэглэгдэнэ, харин харилцан өндөр гэж үгүй.
	ids = append(ids, "E")
	rs = map[string]int{}
	for _, a := range ids {
		for _, b := range ids {
			if a != b {
				rs[a+">"+b] = 95
			}
		}
	}
	for uid, pa := range adjustPeers(peerBookOf(rs)) {
		if slices.Contains(pa.Flags, flagMutualHigh) || !slices.Contains(pa.Flags, flagUniformRater) {
			t.Fatalf("%s: %+v", uid, pa)
		}
	}
	// Тоологдохгүй үнэлэгчийн үнэлгээ засварт орохгүй; үнэлгээгүй бол хоосон.
	b := newPeerBook([]store.PeerRating{{RaterID: "A", RateeID: "B", Score: 10, UpdatedAt: time.Now()}},
		map[string]TeacherBrief{"A": {ID: "A"}, "B": {ID: "B"}}, func(string) bool { return false }, time.Time{}, "")
	if got := adjustPeers(b); len(got) != 0 {
		t.Fatalf("тоологдохгүй үнэлгээ: %v", got)
	}
	if got := adjustPeers(nil); len(got) != 0 {
		t.Fatal("nil ном")
	}
}

// #16 (загварын хэсэг) Суралцагчийн карт: үнэлэгчийн тоо, тэмдэглэгээ, түүхий/шууд оноо хэзээ ч орохгүй; босго хангаагүй бол
// найзуудын үнэлгээний хэсэг null; оноо 5-ын үржвэр; шууд (live) үнэлгээ өөрчлөгдөхөд карт өөрчлөгдөхгүй.
func TestStudentCollabPrivacy(t *testing.T) {
	in, cls := balancedInput()
	in.Peer.Flags = []string{flagMutualHigh, flagFewRaters}
	res := scoreCollab(in, cls)
	// Босго хангаагүй: (14.25 + 13.125 + 17 + 8.8)/70 = 0.7596 → 75.96 → 75.
	card := studentCollab(&res, PeerMe{UserID: "u1"}, true)
	raw, _ := json.Marshal(card)
	js := string(raw)
	for _, bad := range []string{`"raters"`, `"flags"`, `"peer_raw"`, `"count"`, `"eff_w"`, `"coverage"`, `"items"`, `"rater_id"`, flagMutualHigh, flagFewRaters, `"days"`} {
		if strings.Contains(js, bad) {
			t.Fatalf("суралцагчийн картад %s задарлаа: %s", bad, js)
		}
	}
	if card["score"] != 75 || card["level"] != collabActive || card["level_label"] != "Идэвхтэй" || card["applicable"] != true {
		t.Fatalf("карт: %s", js)
	}
	if _, isWord := card["confidence"].(string); !isWord {
		t.Fatalf("найдвартай байдал үг байх ёстой: %v", card["confidence"])
	}
	parts := card["parts"].([]map[string]any)
	if len(parts) != 5 || parts[3]["id"] != collabPeerID || parts[3]["score"] != nil || parts[3]["note"] != msgCollabPeerFew || parts[3]["band"] != 0 {
		t.Fatalf("найзуудын үнэлгээ босгогүй үед: %v", parts[3])
	}
	if parts[0]["band"] != 3 || parts[1]["band"] != 2 || parts[2]["band"] != 4 || parts[4]["band"] != 4 {
		t.Fatalf("зурвас: %v", parts)
	}
	for _, p := range parts { // зурвасаас өөр тоо (яг оноо) байхгүй
		if _, has := p["val"]; has || (p["id"] != collabPeerID && p["score"] != nil) {
			t.Fatalf("хэсэгт яг оноо задарлаа: %v", p)
		}
	}
	tips := card["tips"].([]map[string]any)
	if len(tips) != 2 || tips[0]["id"] != collabContribID || tips[1]["id"] != collabPartID || tips[0]["text"] != collabTips[collabContribID] {
		t.Fatalf("зөвлөмж: %v", tips)
	}
	// Босго хангасан (snapshot 85): (53.175 + 30·0.85)/100 = 78.675 → 80; жин үргэлж бүтэн 30.
	snap := 85
	card2 := studentCollab(&res, PeerMe{UserID: "u1", Avg: &snap, Enough: true}, true)
	if card2["score"] != 80 || card2["parts"].([]map[string]any)[3]["score"] != 85 {
		t.Fatalf("snapshot-той карт: %v", card2)
	}
	// Шууд үнэлгээ (засварласан рейтинг, үнэлэгчийн тоо, жин) өөрчлөгдсөн ч карт яг хэвээр.
	in.Peer = &peerAdj{R: 12, W: 1, Raters: 1, Raw: 20, Flags: []string{flagFewRaters}}
	res2 := scoreCollab(in, cls)
	if res2.Score == res.Score {
		t.Fatal("багшийн оноо шууд үнэлгээнээс хамаарах ёстой")
	}
	for _, s := range []PeerMe{{UserID: "u1"}, {UserID: "u1", Avg: &snap, Enough: true}} {
		a, _ := json.Marshal(studentCollab(&res, s, true))
		b, _ := json.Marshal(studentCollab(&res2, s, true))
		if string(a) != string(b) {
			t.Fatalf("шууд үнэлгээ картад нөлөөлөв:\n%s\n%s", a, b)
		}
	}
	in.Peer = nil
	res3 := scoreCollab(in, cls)
	a, _ := json.Marshal(studentCollab(&res, PeerMe{UserID: "u1"}, true))
	b, _ := json.Marshal(studentCollab(&res3, PeerMe{UserID: "u1"}, true))
	if string(a) != string(b) {
		t.Fatalf("үнэлгээтэй/үнэлгээгүй ялгагдав:\n%s\n%s", a, b)
	}
	// Оноо үргэлж 5-ын үржвэр; snapshot-ийн үед харилцан үнэлгээ ашиглагдаагүй бол үнэлэгчийн хариуцлага орохгүй.
	for _, sn := range []int{0, 35, 50, 70, 100} {
		v := sn
		c := studentCollab(&res, PeerMe{Avg: &v, Enough: true}, false)
		if sc, _ := c["score"].(int); sc%5 != 0 {
			t.Fatalf("оноо 5-ын үржвэр биш: %v", c["score"])
		}
		if c["parts"].([]map[string]any)[4]["band"] != 0 {
			t.Fatalf("snapshot-д ашиглагдаагүй үнэлэгчийн хариуцлага: %v", c["parts"])
		}
	}
	// Хэмжих зүйлгүй сургалт.
	none := scoreCollab(&collabInput{SpanDays: 30}, &collabClass{N: 3})
	if c := studentCollab(&none, PeerMe{}, false); c["applicable"] != false || c["score"] != nil || c["note"] != msgCollabNothing {
		t.Fatalf("хэмжих зүйлгүй: %v", c)
	}
}

// Хэд хэдэн сургалт: оноо, хэсгүүд, найдвартай байдал — байгаа утгуудын дундаж; оноогүй сургалт дундажид орохгүй.
func TestMergeCollab(t *testing.T) {
	in, cls := balancedInput()
	a := scoreCollab(in, cls)                                                                                                   // 77
	b := scoreCollab(&collabInput{SpanDays: 28, CollabDays: 2, ChatCounted: 6, Uptake: 1}, &collabClass{ChatInUse: true, N: 5}) // 40
	c := scoreCollab(&collabInput{SpanDays: 28}, &collabClass{N: 5})                                                            // −1
	if mergeCollab(nil) != nil || mergeCollab([]*CollabResult{&a}) != &a {
		t.Fatal("0/1 сургалт")
	}
	m := mergeCollab([]*CollabResult{&a, &b, &c})
	if m.Score != 59 || m.Courses != 3 || m.Level != collabGrowing || m.Provisional || !m.Applicable { // (77 + 40)/2 = 58.5 → 59
		t.Fatalf("дундаж: %+v", m)
	}
	// Оролцоо (0.7125 + 0.5)/2 = 0.606 → 61; Хувь нэмэр зөвхөн a → 66; Харилцаа (0.85 + 0.3083)/2 = 0.579 → 58.
	if got := m.partScores(); !slices.Equal(got, []int{61, 66, 58, 80, 88}) {
		t.Fatalf("хэсгүүд: %v", got)
	}
	for _, p := range m.Parts {
		if len(p.Items) != 0 {
			t.Fatalf("дундажид үзүүлэлт орох ёсгүй: %+v", p)
		}
	}
}

// Ревьюгийн засвар: зөвхөн харилцан үнэлгээтэй сургалтад шууд (өнөөдрийн) тоологдох үнэлэгчийн тоо картыг «нээж»
// болохгүй — snapshot-ийн үед үнэлгээ ашиглагдаж байсан эсвэл бусад суваг байвал л хамаарна. Мөргүй/задаргаагүй
// суралцагчийн карт ч таван хэсэгтэй.
func TestStudentCollabLiveApplicability(t *testing.T) {
	in := &collabInput{SpanDays: 28, Peer: &peerAdj{R: 70, W: 3, Raters: 3, Raw: 70}, Rated: 2, RatedSD: 5}
	live := scoreCollab(in, &collabClass{PeerInUse: true, N: 4}) // өнөөдөр 3 дахь үнэлэгч гарсан
	none := scoreCollab(in, &collabClass{N: 4})                  // өчигдөр — ашиглагдаагүй
	if !live.Applicable || live.basis || none.Applicable {
		t.Fatalf("хамаарал: live %+v none %+v", live, none)
	}
	a, _ := json.Marshal(studentCollab(&live, PeerMe{UserID: "u"}, false))
	b, _ := json.Marshal(studentCollab(&none, PeerMe{UserID: "u"}, false))
	if string(a) != string(b) {
		t.Fatalf("шууд үнэлэгчийн тоо картыг өөрчлөв:\n%s\n%s", a, b)
	}
	if c := studentCollab(&live, PeerMe{UserID: "u"}, true); c["applicable"] != true || len(c["parts"].([]map[string]any)) != 5 {
		t.Fatalf("snapshot-д ашиглагдаж байсан: %v", c)
	}
	// Бусад суваг (бүлэг чат) байвал snapshot-оос үл хамааран хамаарна.
	chat := scoreCollab(&collabInput{SpanDays: 28, CollabDays: 2, ChatCounted: 6}, &collabClass{ChatInUse: true, N: 4})
	if c := studentCollab(&chat, PeerMe{}, false); c["applicable"] != true {
		t.Fatalf("чаттай сургалт: %v", c)
	}
	if m := mergeCollab([]*CollabResult{&none, &chat}); !m.basis {
		t.Fatalf("олон сургалтын basis: %+v", m)
	}
	// Мөргүй суралцагч (measure-д задаргаагүй): хэсэг бүр «—», найзуудын үнэлгээ тайлбартай, оноо null.
	c := studentCollab(&CollabResult{V: 1, Score: -1, Applicable: true, basis: true}, PeerMe{}, true)
	parts := c["parts"].([]map[string]any)
	if c["applicable"] != true || c["score"] != nil || len(parts) != 5 || parts[3]["note"] != msgCollabPeerFew {
		t.Fatalf("мөргүй суралцагч: %v", c)
	}
	for i, p := range parts {
		if p["id"] != collabPartIDs[i] || p["band"] != 0 {
			t.Fatalf("мөргүй суралцагчийн хэсэг: %v", parts)
		}
	}
}

// Ревьюгийн засвар (координаторын шийдвэр): урьдчилсан (7 хоногоос бага) хамтын ажиллагааны оноо «Суралцахуйн оноо»-нд
// (learn_index, журналын learn хэмжүүр) орохгүй — 8 дахь хэмжүүр байхгүй мэт (бусад 7-гийн дундаж); харуулах тоо = дүнд
// орох тоо. Урьдчилсан биш бол ердийнхөөрөө орно; 3-аас цөөн хэмжүүртэй бол −1 хэвээр.
func TestLearnIndexSkipsProvisionalCollab(t *testing.T) {
	mk := func(res *CollabResult) *StudentStat {
		st := &StudentStat{TotalSec: 600, ActivePct: 80, ActiveDays: 5, Attention: 82, QuizTotal: 10, QuizAccuracy: 90, QuizQuestions: 8,
			QuizFirstTry: 75, QuizGuesses: 1, AssignOpen: 4, AssignDone: 2, AssignGraded: 2, AssignPct: 80, AssignOnTime: 1, ExamBest: 85,
			ExamAvg: 85, LessonsDone: 6, LessonsTotal: 10, ReviewDue: 4, ReviewDone: 3, Lessons: 4, Reflections: 2, ReflectionWords: 24,
			Counts: map[string]int{}, collabRes: res}
		st.finish(0, 0)
		return st
	}
	without := mk(nil)
	prov := mk(&CollabResult{Score: 10, Provisional: true, Applicable: true})
	final := mk(&CollabResult{Score: 10, Applicable: true})
	if prov.Dims[7] != 10 || final.Dims[7] != 10 || without.Dims[7] != -1 {
		t.Fatalf("dims[7]: %v %v %v", prov.Dims, final.Dims, without.Dims)
	}
	if without.LearnIndex < 0 || prov.LearnIndex != without.LearnIndex || final.LearnIndex >= without.LearnIndex {
		t.Fatalf("learn: урьдчилсан %d, хамтын ажиллагаагүй %d, эцсийн %d", prov.LearnIndex, without.LearnIndex, final.LearnIndex)
	}
	for _, st := range []*StudentStat{prov, without} {
		if v, ok := metricValue(st, "learn", nil); !ok || int(v) != without.LearnIndex {
			t.Fatalf("журналын learn: %v %v", v, ok)
		}
		if v, ok := metricGrade(st, "learn", nil); !ok || int(v) != without.LearnIndex {
			t.Fatalf("дүнд орох learn: %v %v", v, ok)
		}
	}
	// Суралцагчийн карт (my-measure-ийн dims): урьдчилсан бол 8 дахь нь тооцогдохгүй; 3-аас цөөн бол −1.
	if got := learnIndex([]int{60, 80, -1, -1, -1, -1, -1, 10}, true); got != -1 {
		t.Fatalf("2 хэмжүүр + урьдчилсан: %d", got)
	}
	if got := learnIndex([]int{60, 80, 70, -1, -1, -1, -1, 10}, true); got != 70 {
		t.Fatalf("урьдчилсныг хасаад: %d", got)
	}
	if got := learnIndex([]int{60, 80, 70, -1, -1, -1, -1, 10}, false); got != 55 {
		t.Fatalf("эцсийн оноотой: %d", got)
	}
}
