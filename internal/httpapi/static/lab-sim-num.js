/* surgalt.mn — лабораторийн хөдөлгүүр: num — «Тоо бодож сурах адал явдал» (6 настай хүүхдэд монгол хэлээр тоо, бодлого).
   Горимууд (sim.mode): count, match (тоо таних), order, miss (тооны дараалал), cmp (их, бага, тэнцүү), add, sub (нэмэх, хасах —
   зураг, тооны шулуун, тэмдэг), tens (аравт, нэгж), shape (геометр дүрс), measure (урт, өндөр, жин, шоогоор хэмжих),
   story (бодлоготой түүх), mix (холимог давталт — бусад горимын даалгавар).
   Бүх горим нэг «соронзон самбар»-тай ертөнцөд (Баатар самбарын дээд тавиураар алхана); даалгавар бүр төрөлтэй (k) бөгөөд
   R[k] зурагч түүнийг барина — тиймээс mix горим бусад горимын даалгаврыг шууд хольж ашиглана.
   lab-sim-abc.js-ийн нийтлэг хэсгийг (SGLab.abcKit: kit, game, assembler) ашиглана — lab.js SD хамаарлаар түүнийг эхэлж ачаална.
   Тоог үргэлж монгол үгээр дуудна (K.say цифрийг уншдаггүй): nw — нэрийн (тав), at — тодотгол (таван алим), ab — гарахын (таваас),
   co — хамтрахын (таватай) тийн ялгал. */
(() => {
"use strict";
const L = window.SGLab, AK = L && L.abcKit; if (!L) return;
if (!AK) { L.sim("num", () => ({ title: "Тоо бодож сурах адал явдал", chart: null, goal: "Тоглоомын үндсэн файл ачаалагдсангүй — хуудсаа дахин ачаална уу." })); return; }
const { kit, game, assembler, shuffle, pickN, one, clamp, lerp, tone, pathP, PAL, FONT, SOFT } = AK;
const chk = AK.chk;
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const range = (a, b, st = 1) => { const r = []; for (let v = a; st > 0 ? v <= b : v >= b; v += st) r.push(v); return r; };
const isI = (n, a, b) => chk.int(n, a, b);
const q05 = (s) => Math.max(0.2, Math.floor(s * 20) / 20); // хэмжээг бөөрөнхийлнө — K.toyGeo-ийн хуваалцсан геометр цөөн байна

/* ======================= тоо монгол үгээр ======================= */
const NW0 = ["тэг", "нэг", "хоёр", "гурав", "дөрөв", "тав", "зургаа", "долоо", "найм", "ес", "арав"];
const AT0 = ["тэг", "нэг", "хоёр", "гурван", "дөрвөн", "таван", "зургаан", "долоон", "найман", "есөн", "арван"];
const AB0 = ["тэгээс", "нэгээс", "хоёроос", "гурваас", "дөрвөөс", "таваас", "зургаагаас", "долоогоос", "наймаас", "есөөс", "арваас"];
const CO0 = ["тэгтэй", "нэгтэй", "хоёртой", "гуравтай", "дөрөвтэй", "таватай", "зургаатай", "долоотой", "наймтай", "естэй", "аравтай"];
const nf = (base, x20) => (n) => (n <= 10 ? base[n] : n < 20 ? "арван " + base[n - 10] : x20);
const nw = nf(NW0, "хорь"), ab = nf(AB0, "хориос"), co = nf(CO0, "хорьтой");
const at = (n) => (n === 11 ? "арван нэгэн" : nf(AT0, "хорин")(n));
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/* ======================= агуулга ======================= */
// тоолох биетүүд [эможи, нэр]
const OBJ = [["🍎", "алим"], ["⭐", "од"], ["🐟", "загас"], ["🌸", "цэцэг"], ["🎈", "бөмбөлөг"], ["🐦", "шувуу"], ["🍓", "гүзээлзгэнэ"], ["🐤", "дэгдээхэй"],
  ["🍬", "чихэр"], ["⚽", "бөмбөг"], ["🐑", "хонь"], ["🥕", "лууван"], ["🐰", "туулай"], ["🦋", "эрвээхэй"], ["🍪", "жигнэмэг"], ["🥚", "өндөг"],
  ["🐝", "зөгий"], ["🍄", "мөөг"], ["🚗", "машин"], ["🦆", "нугас"]];
// геометр дүрс: flat — хавтгай (2D), бусад нь биет (3D)
const SH = [
  { n: "дугуй", acc: "дугуйг", c: "#ff6b6b", flat: 1 }, { n: "гурвалжин", acc: "гурвалжинг", c: "#ffc93c", flat: 1 },
  { n: "дөрвөлжин", acc: "дөрвөлжинг", c: "#4cc9f0", flat: 1 }, { n: "тэгш өнцөгт", acc: "тэгш өнцөгтийг", c: "#9b7bff", flat: 1 },
  { n: "шоо", acc: "шоог", c: "#3fdc8a", flat: 0 }, { n: "бөмбөрцөг", acc: "бөмбөрцгийг", c: "#ff8c42", flat: 0 }, { n: "цилиндр", acc: "цилиндрийг", c: "#ff5a8a", flat: 0 },
];
const FLATOF = { 4: 2, 5: 0, 6: 3 }; // биетийн «хавтгай ах дүү» — андуурагддаг хос (шоо↔дөрвөлжин, бөмбөрцөг↔дугуй)
// эргэн тойрны эд зүйл → дүрс [зураг, нэр, SH индекс]; # — канвас дээр өөрөө зурна (LOC)
const SOBJ = [["🕐", "цаг", 0], ["🍪", "жигнэмэг", 0], ["🌕", "сар", 0], ["🍕", "пиццаны зүсэм", 1], ["⛺", "майхан", 1], ["#sign", "замын тэмдэг", 1],
  ["🖼️", "зургийн жааз", 2], ["#win", "цонх", 2], ["🚪", "хаалга", 3], ["📱", "утас", 3], ["🍫", "шоколад", 3], ["🎁", "бэлэг", 4], ["📦", "хайрцаг", 4],
  ["⚽", "бөмбөг", 5], ["🍊", "жүрж", 5], ["🌍", "дэлхий", 5], ["🔋", "зай", 6], ["🕯️", "лаа", 6], ["#can", "лааз", 6]];
// жин (харьцуулахад л хэрэглэнэ)
const WT = [["🐘", "заан", 5000], ["🐄", "үхэр", 600], ["🐶", "нохой", 20], ["🐱", "муур", 4], ["🐰", "туулай", 2], ["🐭", "хулгана", 0.03], ["🍉", "тарвас", 6],
  ["🎃", "хулуу", 5], ["🍎", "алим", 0.2], ["🍒", "интоор", 0.01], ["🎈", "бөмбөлөг", 0.005], ["📚", "ном", 1.5], ["🪨", "чулуу", 10]];
// бодлоготой түүх: {a}, {b} — тоо (дэлгэцэнд цифр, дуунд үг), {o} — биетийн нэр; o — зөвшөөрөгдөх биетүүд (OBJ индекс)
const STY = {
  "+": [
    { s: "Баатарт {a} {o} байв. Ээж нь {b} {o} өгөв. Одоо Баатарт хэдэн {o} байна вэ?", o: [0, 8, 4, 14, 11, 9, 3] },
    { s: "Модон дээр {a} шувуу сууж байв. Дахиад {b} шувуу нисэж ирэв. Одоо хэдэн шувуу байна вэ?", o: [5] },
    { s: "Цөөрөмд {a} нугас сэлж байв. Тэдэн дээр {b} нугас ирж нэгдэв. Нийт хэдэн нугас болов?", o: [19] },
    { s: "Сагсанд {a} {o} байв. Баатар дахиад {b} {o} хийв. Сагсанд хэдэн {o} болов?", o: [0, 15, 11, 17, 6] },
    { s: "Талбайд {a} цэцэг ургажээ. Маргааш нь дахиад {b} цэцэг дэлгэрэв. Хэдэн цэцэг болов?", o: [3] },
  ],
  "-": [
    { s: "Баатарт {a} {o} байв. Тэр найздаа {b} {o} өгөв. Баатарт хэдэн {o} үлдэв?", o: [0, 8, 4, 14, 9] },
    { s: "Модон дээр {a} шувуу байв. {b} шувуу нь нисээд явчихав. Хэдэн шувуу үлдэв?", o: [5] },
    { s: "Таваг дээр {a} {o} байв. Баатар {b} {o} идэв. Хэдэн {o} үлдэв?", o: [0, 14, 6, 8, 11] },
    { s: "Баатарт {a} бөмбөлөг байв. Салхинд {b} бөмбөлөг нь нисээд одов. Хэдэн бөмбөлөг үлдэв?", o: [4] },
    { s: "Цөөрөмд {a} нугас байв. {b} нугас нь эрэг рүү гарав. Усанд хэдэн нугас үлдэв?", o: [19] },
  ],
};
const fillS = (s, a, b, o, words) => s.replace(/\{a\}/g, words ? at(a) : a).replace(/\{b\}/g, words ? at(b) : b).replace(/\{o\}/g, OBJ[o][1]);

/* ======================= даалгавар үүсгэх (GEN), хариу (ANS), шалгах (V) ======================= */
// opts — зөв хариу + ойролцоо тоонууд (±1, ±2 …) ; spread — мужаас санамсаргүй
const opts = (ans, k, lo = 0, hi = 20) => { const s = new Set([ans]); for (let d = 1; s.size < k && d <= 20; d++) for (const v of shuffle([ans - d, ans + d])) if (v >= lo && v <= hi && s.size < k) s.add(v); return shuffle([...s]); };
const spread = (ans, k, lo, hi) => shuffle([ans, ...pickN(range(lo, hi).filter((v) => v !== ans), k - 1)]);
const distinct = (n, f, key) => { const out = [], seen = new Set(); for (let g = 0; out.length < n && g < 300; g++) { const t = f(), kk = key(t); if (seen.has(kk) && g < 200) continue; seen.add(kk); out.push(t); } return out; };
const GEN = {
  count(l) { const [lo, hi, lay, k] = [[1, 5, 0, 3], [1, 10, 1, 3], [3, 10, 2, 4], [11, 15, 1, 4], [11, 20, 1, 4]][l - 1]; const n = ri(lo, hi);
    return { k: "count", n, o: ri(0, OBJ.length - 1), ch: opts(n, k, 1, 20), lay, s: ri(1, 99999) }; },
  match(l) { const [lo, hi] = [[1, 5], [1, 10], [6, 10]][l - 1], n = ri(lo, hi); return { k: "match", n, o: ri(0, OBJ.length - 1), ch: l < 3 ? spread(n, 3, lo, hi) : opts(n, 3, 1, 10) }; },
  order(l) { let seq; const s = [ri(1, 7), ri(1, 6), ri(5, 10), ri(10, 16), ri(0, 12)][l - 1];
    seq = l === 1 ? range(s, s + 3) : l === 2 || l === 4 ? range(s, s + 4) : l === 3 ? range(s, s - 4, -1) : range(s, s + 8, 2); return { k: "order", seq }; },
  miss(l) { let seq; if (l === 1) { const s = ri(1, 7); seq = range(s, s + 3); } else if (l === 2) { const s = ri(1, 6); seq = range(s, s + 4); } else if (l === 3) { const s = ri(9, 16); seq = range(s, s + 4); }
    else if (Math.random() < 0.5) { const s = ri(5, 10); seq = range(s, s - 4, -1); } else { const s = ri(0, 12); seq = range(s, s + 8, 2); }
    const gap = l === 1 ? ri(1, 2) : ri(0, seq.length - 1); return { k: "miss", seq, gap, ch: opts(seq[gap], l <= 2 ? 3 : 4, 0, 20) }; },
  cmp(l, eq) { const hi = [5, 9, 9, 10, 20][l - 1], lo = l === 5 ? 3 : 1, rel = l >= 3; const a = ri(lo, hi); let b = eq && rel ? a : ri(lo, hi); if (!(eq && rel)) while (b === a) b = ri(lo, hi);
    return { k: "cmp", a, b, q: l === 1 ? "more" : l === 2 ? "less" : "rel", pic: l <= 3 ? 1 : 0, o: ri(0, OBJ.length - 1), o2: ri(0, OBJ.length - 1) }; },
  add(l) { let s, a; if (l === 1) s = ri(2, 5); else if (l <= 3) s = ri(l === 3 ? 3 : 4, 10); else s = ri(11, 20);
    if (l === 3) { const b = ri(1, Math.min(5, s - 1)); a = s - b; } else if (l === 5) a = ri(Math.max(2, s - 9), s - 2); else a = ri(Math.max(1, s - 10), Math.min(10, s - 1));
    return { k: "add", a, b: s - a, v: ["pic", "pic", "line", "pic", "abs"][l - 1], o: ri(0, OBJ.length - 1), ch: opts(s, l === 1 ? 3 : 4, 0, 20) }; },
  sub(l) { let a, b; if (l === 1) { a = ri(2, 5); b = ri(1, a - 1); } else if (l === 2) { a = ri(4, 10); b = ri(1, a - 1); } else if (l === 3) { a = ri(3, 10); b = ri(1, Math.min(5, a - 1)); }
    else if (l === 4) { a = ri(11, 20); b = ri(1, 9); } else { a = ri(11, 20); b = ri(2, 10); }
    return { k: "sub", a, b, v: ["pic", "pic", "line", "pic", "abs"][l - 1], o: ri(0, OBJ.length - 1), ch: opts(a - b, l === 1 ? 3 : 4, 0, 20) }; },
  tens(l) { const n = l >= 3 && Math.random() < 0.25 ? one([10, 20]) : ri(11, 19), v = ["read", "build", "words", "pick"][l - 1];
    return { k: "tens", n, v, ch: v === "build" ? [] : opts(n, v === "pick" ? 3 : 4, 10, 20) }; },
  shape(l) {
    if (l === 1) return { k: "shape", v: "find", s: ri(0, 3), ob: -1, ch: shuffle([0, 1, 2, 3]) };
    if (l === 2) { const s = ri(4, 6); return { k: "shape", v: "find", s, ob: -1, ch: shuffle([4, 5, 6, FLATOF[s]]) }; }
    const ob = ri(0, SOBJ.length - 1), s = SOBJ[ob][2];
    if (l === 3) return { k: "shape", v: "obj", s, ob, ch: shuffle([s, ...pickN(range(0, 6).filter((x) => x !== s && SH[x].flat === SH[s].flat), 2)]) };
    const pair = s >= 4 ? FLATOF[s] : Object.keys(FLATOF).map(Number).find((k) => FLATOF[k] === s);
    const rest = range(0, 6).filter((x) => x !== s && x !== pair);
    return { k: "shape", v: "obj", s, ob, ch: shuffle([s, ...(pair != null ? [pair] : []), ...pickN(rest, pair != null ? 2 : 3)]) };
  },
  meas(l) {
    const v = l === 5 ? one(["len", "tall", "wt"]) : ["len", "tall", "wt", "cube"][l - 1], q = one(["max", "min"]), base = { k: "meas", v, q, vals: [], items: [], n: 0, ch: [] };
    if (v === "len") return { ...base, vals: pickN(range(2, 9), l === 5 ? 3 : 2) };
    if (v === "tall") return { ...base, vals: pickN(range(1, 5), l === 5 ? 3 : ri(2, 3)) };
    if (v === "wt") { let i, j; do { i = ri(0, WT.length - 1); j = ri(0, WT.length - 1); } while (i === j || Math.max(WT[i][2], WT[j][2]) / Math.min(WT[i][2], WT[j][2]) < 4); return { ...base, items: [i, j] }; }
    const n = ri(2, 9); return { ...base, q: "max", n, ch: opts(n, 3, 1, 10) };
  },
  story(l) {
    const op = l === 1 ? "+" : l === 2 ? "-" : one(["+", "-"]), hi = l === 4 ? 20 : 10; let a, b;
    if (op === "+") { const s = ri(l === 4 ? 11 : 3, hi); a = ri(Math.max(1, s - 10), Math.min(10, s - 1)); b = s - a; } else { a = ri(l === 4 ? 11 : 3, hi); b = ri(1, Math.min(10, a - 1)); }
    const t = ri(0, STY[op].length - 1), o = one(STY[op][t].o); return { k: "story", op, a, b, t, o, ch: opts(op === "+" ? a + b : a - b, l === 1 ? 3 : 4, 0, 20) };
  },
};
const ANS = {
  count: (t) => t.n, match: (t) => t.n, miss: (t) => t.seq[t.gap], add: (t) => t.a + t.b, sub: (t) => t.a - t.b, tens: (t) => t.n,
  story: (t) => (t.op === "+" ? t.a + t.b : t.a - t.b), cmp: (t) => (t.a > t.b ? ">" : t.a < t.b ? "<" : "="),
};
// хамтрагчийн (эсвэл эргэлтийн) snapshot-ийн даалгавар — бүтэц, муж бүрийг шалгаж шинэ (canonical) объект буцаана
const chA = (ch, ans, lo, hi, mn, mx) => chk.arr(ch, mn, mx, (v) => isI(v, lo, hi)) && chk.uniq(ch) && ch.includes(ans);
const okO = (o) => isI(o, 0, OBJ.length - 1);
const isProg = (seq) => { const d = seq[1] - seq[0]; return [1, -1, 2, -2].includes(d) && seq.every((v, i) => i === 0 || v - seq[i - 1] === d); };
const V = {
  count: (t) => (isI(t.n, 1, 20) && okO(t.o) && chA(t.ch, t.n, 0, 20, 3, 4) && isI(t.lay, 0, 2) && (t.lay !== 2 || t.n <= 10) && isI(t.s, 1, 1e6)
    ? { k: "count", n: t.n, o: t.o, ch: t.ch.slice(), lay: t.lay, s: t.s } : null),
  match: (t) => (isI(t.n, 1, 10) && okO(t.o) && chA(t.ch, t.n, 1, 10, 3, 3) ? { k: "match", n: t.n, o: t.o, ch: t.ch.slice() } : null),
  order: (t) => (chk.arr(t.seq, 3, 6, (v) => isI(v, 0, 20)) && isProg(t.seq) ? { k: "order", seq: t.seq.slice() } : null),
  miss: (t) => (chk.arr(t.seq, 4, 6, (v) => isI(v, 0, 20)) && isProg(t.seq) && isI(t.gap, 0, t.seq.length - 1) && chA(t.ch, t.seq[t.gap], 0, 20, 3, 4)
    ? { k: "miss", seq: t.seq.slice(), gap: t.gap, ch: t.ch.slice() } : null),
  cmp: (t) => (isI(t.a, 0, 20) && isI(t.b, 0, 20) && ["more", "less", "rel"].includes(t.q) && (t.q === "rel" || t.a !== t.b) && (t.pic === 0 || t.pic === 1)
    && (!t.pic || (t.a <= 10 && t.b <= 10)) && okO(t.o) && okO(t.o2) ? { k: "cmp", a: t.a, b: t.b, q: t.q, pic: t.pic, o: t.o, o2: t.o2 } : null),
  add: (t) => (isI(t.a, 0, 20) && isI(t.b, 1, 20) && t.a + t.b <= 20 && ["pic", "line", "abs"].includes(t.v) && (t.v !== "line" || t.a + t.b <= 10) && okO(t.o) && chA(t.ch, t.a + t.b, 0, 20, 3, 4)
    ? { k: "add", a: t.a, b: t.b, v: t.v, o: t.o, ch: t.ch.slice() } : null),
  sub: (t) => (isI(t.a, 1, 20) && isI(t.b, 1, t.a) && ["pic", "line", "abs"].includes(t.v) && (t.v !== "line" || t.a <= 10) && okO(t.o) && chA(t.ch, t.a - t.b, 0, 20, 3, 4)
    ? { k: "sub", a: t.a, b: t.b, v: t.v, o: t.o, ch: t.ch.slice() } : null),
  tens: (t) => (isI(t.n, 10, 20) && ["read", "build", "words", "pick"].includes(t.v) && (t.v === "build" ? chk.arr(t.ch, 0, 0) : chA(t.ch, t.n, 10, 20, 3, 4))
    ? { k: "tens", n: t.n, v: t.v, ch: t.ch.slice() } : null),
  shape: (t) => (["find", "obj"].includes(t.v) && isI(t.s, 0, 6) && chk.arr(t.ch, 3, 4, (v) => isI(v, 0, 6)) && chk.uniq(t.ch) && t.ch.includes(t.s)
    && (t.v === "find" ? t.ob === -1 : isI(t.ob, 0, SOBJ.length - 1) && SOBJ[t.ob][2] === t.s) ? { k: "shape", v: t.v, s: t.s, ob: t.ob, ch: t.ch.slice() } : null),
  meas(t) {
    if (!["len", "tall", "wt", "cube"].includes(t.v) || !["max", "min"].includes(t.q)) return null;
    const base = { k: "meas", v: t.v, q: t.q, vals: [], items: [], n: 0, ch: [] };
    if (t.v === "len") return chk.arr(t.vals, 2, 3, (v) => isI(v, 2, 9)) && chk.uniq(t.vals) ? { ...base, vals: t.vals.slice() } : null;
    if (t.v === "tall") return chk.arr(t.vals, 2, 3, (v) => isI(v, 1, 5)) && chk.uniq(t.vals) ? { ...base, vals: t.vals.slice() } : null;
    if (t.v === "wt") return chk.arr(t.items, 2, 2, (v) => isI(v, 0, WT.length - 1)) && WT[t.items[0]][2] !== WT[t.items[1]][2] ? { ...base, items: t.items.slice() } : null;
    return isI(t.n, 1, 10) && chA(t.ch, t.n, 0, 20, 3, 4) ? { ...base, q: "max", n: t.n, ch: t.ch.slice() } : null;
  },
  story: (t) => ((t.op === "+" || t.op === "-") && isI(t.t, 0, STY[t.op].length - 1) && STY[t.op][t.t].o.includes(t.o) && isI(t.a, 1, 20) && isI(t.b, 1, 20)
    && (t.op === "+" ? t.a + t.b <= 20 : t.b < t.a) && chA(t.ch, ANS.story(t), 0, 20, 3, 4) ? { k: "story", op: t.op, a: t.a, b: t.b, t: t.t, o: t.o, ch: t.ch.slice() } : null),
};
const MEASQ = { len: ["урт", "богино"], tall: ["өндөр", "намхан"], wt: ["хүнд", "хөнгөн"] };
const LBL = {
  count: (t) => OBJ[t.o][0] + " тоолох", match: (t) => t.n + " → бүлэг", order: (t) => t.seq.join(", "),
  miss: (t) => t.seq.map((v, i) => (i === t.gap ? "?" : v)).join(", "), cmp: (t) => t.a + " ? " + t.b,
  add: (t) => t.a + " + " + t.b, sub: (t) => t.a + " − " + t.b, story: (t) => t.a + (t.op === "+" ? " + " : " − ") + t.b,
  tens: (t) => (t.v === "words" ? `${Math.floor(t.n / 10)} аравт ${t.n % 10} нэгж` : t.v === "build" ? t.n + " бүтээх" : String(t.n)),
  shape: (t) => (t.v === "find" ? SH[t.s].n : SOBJ[t.ob][1]), meas: (t) => (t.v === "cube" ? "шоогоор хэмжих" : "аль нь " + MEASQ[t.v][t.q === "max" ? 0 : 1]),
};

/* ======================= горимууд ======================= */
const CPA = "<b>Сингапурын математикийн CPA арга</b> (бодит → зураг → хийсвэр тэмдэг)";
const MODES = {
  count: { kind: "count", levels: 5, mood: "day", flag: "#ff5a63", lv: ["1–5 тоолох", "1–10, арван нүд", "1–10, тарсан биет", "11–15", "11–20"],
    title: "Тоолох — хэд байна?",
    goal: "Самбар дээрх биетүүдийг <b>нэг нэгээр нь дарж тоолоод</b> тохирох тоог доороос сонгоно.",
    steps: ["Биет бүр дээр дарж чанга тоол: нэг, хоёр, гурав…", "Сүүлд хэлсэн тоо — нийт хэд байгааг заана", "Доорх тоонуудаас зөвийг нь сонго", "5 даалгавар гүйцэтгэж үеэ давна"],
    theory: "<b>Тоолох зарчим + арван нүдний хүрээ (ten-frame).</b> Биет бүрт нэг л тоо оноож (нэгийг нэгд харгалзуулах), тоолсон сүүлийн тоо нийт тоог заана гэдгийг ойлгуулна. 2-р үеэс биетүүд 5-аар эгнэж (арван нүд) байрлах тул хүүхэд «тав, дээр нь хоёр» гэж бүлэглэн харж сурна (subitizing). 3-р үед тарсан биетийг тоолж, 4–5-р үед 11–20-ыг «бүтэн арав ба нэгжүүд» бүтэцтэй нь танина.<br><small>Гараас 1–4 товчоор ч хариу сонгож болно.</small>" },
  match: { kind: "match", levels: 3, mood: "day", flag: "#ffc93c", lv: ["1–5", "1–10", "6–10, ойролцоо тоо"],
    title: "Тоо ба бүлэг",
    goal: "Самбар дээрх <b>тоог</b> хараад яг тэр тооны биеттэй картыг сонгоно.",
    steps: ["Самбар дээрх тоог нэрлэ (дарвал дуудна)", "Карт бүр дээрх биетийг тоол", "Тоотой нь тэнцүү картыг дар", "5 даалгавар гүйцэтгэж үеэ давна"],
    theory: CPA + ": хийсвэр тэмдэг (цифр)-ийг зурагтай бүлэгтэй холбож, цифр нь «хэд байгаа»-г заадгийг ойлгуулна. 3-р үед ойролцоо тоотой (6, 7, 8) картууд гарах тул анхааралтай тоолно." },
  order: { kind: "order", levels: 5, mood: "mint", flag: "#4cbcef", lv: ["4 тоо — өсөх", "5 тоо — өсөх", "5 тоо — буурах", "10–20", "2-оор алгасах"],
    title: "Тооны гүүр",
    goal: "Тоотой шоонуудыг <b>зөв дарааллаар</b> дарж гүүр барина.",
    steps: ["Самбар дээрх заавар: багаас их рүү, эсвэл ихээс бага руу", "Эхний тоог олж дар — гүүрний эхний нүдэнд суна", "Дараагийн тоонуудыг дарааллаар нь дар", "Гүүр бүтэхэд тоонуудаа чанга уншаарай"],
    theory: "<b>Тооны дараалал ба тооны шулууны ойлголт.</b> Өсөх, буурах дараалал, 2-оор алгасаж тоолох нь нэмэх, хасах үйлдлийн суурь. Хүүхэд дараалсан тоонуудыг «нэгээр их», «нэгээр бага» гэж харьцуулж сурна." },
  miss: { kind: "miss", levels: 4, mood: "mint", flag: "#5fd3a5", lv: ["1–10, дунд нь", "1–10", "11–20", "буурах, 2-оор"],
    title: "Дутуу тоо",
    goal: "Тооны цувааг уншаад <b>«?» байгаа дутуу тоог</b> доороос олно.",
    steps: ["Цувааг эхнээс нь чанга унш", "«?»-ийн өмнөх, дараах тоог хар", "Дутуу тоог доороос сонго", "5 цуваа гүйцээж үеэ давна"],
    theory: "<b>Тооны хэв маяг (pattern).</b> Цувааны дүрмийг («нэгээр нэмэгдэнэ», «нэгээр хорогдоно», «2-оор алгасна») олж, дутуу гишүүнийг таамаглана — алгебрын сэтгэлгээний эхлэл." },
  cmp: { kind: "cmp", levels: 5, mood: "gold", flag: "#ff7aa8", lv: ["аль нь их вэ?", "аль нь бага вэ?", "их, бага, тэнцүү — зураг", "их, бага, тэнцүү — тоо", "20 хүртэлх тоо"],
    title: "Их, бага, тэнцүү",
    goal: "Хоёр бүлэг (эсвэл хоёр тоо)-ийг харьцуулж <b>их, бага, тэнцүү</b>-г олно. Хариулсны дараа >, <, = тэмдэг гарна.",
    steps: ["Хоёр талын биетийг тоол (эсвэл тоог уншаарай)", "1–2-р үе: их (эсвэл бага) талыг дар", "3–5-р үе: зүүн тал нь баруунаасаа их, бага, тэнцүүг сонго", "Гарсан тэмдгийг (>, <, =) хамт уншаарай"],
    theory: CPA + ": эхлээд биетийн бүлгийг нүдээр, тоолж харьцуулаад, дараа нь зөвхөн цифрийг жишнэ. «>», «<» тэмдгийн ам нь үргэлж их тоо руугаа ангайдаг. Тэнцүү бүлэгт биет бүр хостойгоо таарна." },
  add: { kind: "add", levels: 5, mood: "dawn", flag: "#ffc93c", lv: ["5 хүртэл — зураг", "10 хүртэл — зураг", "тооны шулуун", "20 хүртэл — зураг", "20 хүртэл — тоо"],
    title: "Нэмэх — хэд болох вэ?",
    goal: "Хоёр бүлгийг <b>нийлүүлж</b> хэд болсныг олно. Тооны шулуун дээр Баатар урагш үсэрнэ.",
    steps: ["Хоёр бүлгийн биетийг тоол", "«+» дээр дарвал биетүүд нийлнэ — бүгдийг нь тоол", "Тооны шулуун: Баатар хаана буухыг тааж тэр тоог дар", "Хариугаа доороос сонго"],
    theory: CPA + ". 1–2-р үед биет нийлүүлж бүгдийг тоолно (count all), 3-р үед тооны шулуун дээр «эхний тооноос урагш тоолох» (count on) стратегид шилжинэ, 4-р үед 20 хүртэл, 5-р үед зөвхөн тэмдгээр бодно." },
  sub: { kind: "sub", levels: 5, mood: "lilac", flag: "#9b7bff", lv: ["5 хүртэл — зураг", "10 хүртэл — зураг", "тооны шулуун", "20 хүртэл — зураг", "20 хүртэл — тоо"],
    title: "Хасах — хэд үлдэх вэ?",
    goal: "Биетүүдээс хэдийг нь <b>авахад хэд үлдэхийг</b> олно. Тооны шулуун дээр Баатар ухарч үсэрнэ.",
    steps: ["Эхлээд хэдэн биет байгааг тоол", "Баатар хэдийг нь авч явна — үлдсэнийг тоол", "Тооны шулуун: Баатар хэд ухарч буухыг тааж тэр тоог дар", "Хариугаа доороос сонго"],
    theory: CPA + ". Хасахыг «авч хаях» (take away) утгаар нь эхэлж ойлгуулаад, тооны шулуун дээр «буцаж тоолох» (count back) стратегид шилжинэ. 4–5-р үед 20 хүртэлх тоогоор бодно." },
  tens: { kind: "tens", levels: 4, mood: "day", flag: "#ff9431", lv: ["аравт, нэгж унших", "тоо бүтээх", "үгээр бичсэн тоо", "зураг сонгох"],
    title: "Аравт ба нэгж — 11–20",
    goal: "Арван шоотой <b>аравтын баглаа</b>, ганц <b>нэгжийн шоо</b>-гоор 11–20 хүртэлх тоог уншиж, бүтээнэ.",
    steps: ["Улбар шар баглаа = 10 (нэг аравт), цэнхэр шоо = 1 (нэг нэгж)", "Аравтыг 10-аар, нэгжийг 1-ээр нэмж тоол", "2-р үе: «аравт», «нэгж» товчоор тоог бүтээ", "10 нэгж цугларвал нэг аравт болно!"],
    theory: "<b>Байрлалын утга (place value), Montessori-гийн алтан шоо.</b> 11–20 гэдэг нь «нэг аравт ба хэдэн нэгж». Арван ганц шоог баглаж нэг аравт болгох (regrouping) нь олон оронтой тоо, багануудын нэмэх, хасахын суурь." },
  shape: { kind: "shape", levels: 4, mood: "lilac", flag: "#4cc9f0", lv: ["хавтгай дүрс", "биет дүрс", "эд зүйл ба дүрс", "бүх дүрс"],
    title: "Геометр дүрс",
    goal: "<b>Дугуй, гурвалжин, дөрвөлжин, тэгш өнцөгт, шоо, бөмбөрцөг, цилиндр</b>-ийг таньж, эргэн тойрны эд зүйлтэй холбоно.",
    steps: ["Дүрсний нэрийг сонсоод (самбар дээр уншаад) тэр дүрсийг ол", "Эргэлдэх 3D дүрсийг сайн ажигла: хавтгай уу, биет үү?", "Эд зүйлийн зургийг хараад ямар дүрстэйг сонго", "5 даалгавар гүйцэтгэж үеэ давна"],
    theory: "<b>Ван Хилийн геометр сэтгэлгээний 1-р түвшин (харж таних).</b> Хүүхэд дүрсийг эхлээд бүхэлд нь харж танина, дараа нь шинж чанараар (булан, тал, хавтгай/биет) ялгана. Дугуй ↔ бөмбөрцөг, дөрвөлжин ↔ шоо хосыг ялгах нь 2D ба 3D-ийн ялгааг ойлгуулна." },
  measure: { kind: "meas", levels: 5, mood: "mint", flag: "#5fd3a5", lv: ["урт, богино", "өндөр, намхан", "хүнд, хөнгөн", "шоогоор хэмжих", "холимог"],
    title: "Хэмжих — урт, өндөр, жин",
    goal: "Урт, богино, өндөр, намхан, хүнд, хөнгөнийг харьцуулж, <b>шоогоор урт хэмжинэ</b>.",
    steps: ["Асуултыг сонс: аль нь урт (өндөр, хүнд) вэ?", "Биетүүдийг эхнээс нь тэгшилж харьцуул", "Жинлүүрийн доошилсон таваг — хүнд, дээшилсэн — хөнгөн", "Харандааны доорх шоог тоолж уртыг нь ол"],
    theory: "<b>Хэмжигдэхүүний ойлголт: шууд харьцуулах → стандарт бус нэгжээр хэмжих.</b> Эхлээд хоёр биетийг шууд жишиж (урт/богино), дараа нь ижил хэмжээтэй шоогоор хэмжинэ — сантиметр, килограммын ойлголтын бэлтгэл." },
  story: { kind: "story", levels: 4, mood: "dawn", flag: "#ff7aa8", lv: ["нэмэх бодлого", "хасах бодлого", "нэмэх, хасах", "20 хүртэл"],
    title: "Бодлоготой түүх — тоон хот",
    goal: "Зурагтай богино түүхийг <b>сонсож (уншиж)</b>, нэмэх эсвэл хасахыг шийдэж хариуг олно.",
    steps: ["Түүхийг 🔊 товчоор сонс, эсвэл хамтдаа унш", "Эхэндээ хэд байсан, юу болсныг ярь", "Нэмэгдсэн үү, хорогдсон уу? — зургийг хар", "Хариугаа доороос сонго"],
    theory: CPA + ". Үгэн бодлого нь математикийг амьдралтай холбоно: хүүхэд түүхийг өөрийн үгээр дахин ярьж, «нийлсэн» (нэмэх), «өгсөн, идсэн, нисэж одсон» (хасах) үйлдлийг ялгана. Сингапурын «бар загвар» (bar model)-ын бэлтгэл." },
  mix: { kind: "", levels: 3, mood: "gold", flag: "#ffc93c", lv: ["тоо, дараалал", "нэмэх, хасах, дүрс", "бүх сэдэв"],
    title: "Холимог давталт",
    goal: "Бүх сэдвийн даалгаврууд холилдон гарна: тоолох, дараалал, харьцуулах, нэмэх, хасах, аравт, дүрс, хэмжих, бодлого.",
    steps: ["Даалгавар бүрийн асуултыг 🔊 сонс", "Ямар төрлийн даалгавар болохыг таниарай", "Хариугаа сонго — 💡 тусламж үргэлж бэлэн", "3 үеийг давж тооны баатар болно"],
    theory: "<b>Холимог давталт (interleaving) ба зайтай давталт (spaced practice).</b> Өөр өөр төрлийн даалгаврыг холиход хүүхэд «аль аргыг хэрэглэх вэ?» гэж бодож сурдаг тул мэдлэг илүү удаан хадгалагдана." },
};
const MIX = [
  [["count", 2], ["match", 2], ["miss", 1], ["cmp", 3], ["order", 1], ["count", 3], ["cmp", 1]],
  [["add", 2], ["sub", 2], ["tens", 1], ["shape", 3], ["meas", 1], ["add", 3], ["sub", 3], ["meas", 2]],
  [["story", 3], ["add", 4], ["sub", 4], ["tens", 3], ["meas", 4], ["cmp", 5], ["miss", 3], ["shape", 4], ["meas", 3]],
];
const kindsOf = (mode, lv) => (mode === "mix" ? [...new Set(MIX[lv - 1].map((x) => x[0]))] : [MODES[mode].kind]);
const genOf = (mode, lv) => {
  if (mode === "mix") return pickN(MIX[lv - 1], 5).map(([k, l]) => GEN[k](l, Math.random() < 0.2));
  const k = MODES[mode].kind;
  if (k === "cmp") { const e = lv >= 3 ? ri(0, 4) : -1; return range(0, 4).map((i) => GEN.cmp(lv, i === e)); }
  const key = { count: (t) => t.n, match: (t) => t.n, order: (t) => t.seq[0], miss: (t) => t.seq.join(), add: (t) => t.a + "+" + t.b, sub: (t) => t.a + "-" + t.b, tens: (t) => t.n,
    shape: (t) => t.s + ":" + t.ob, meas: (t) => t.v + t.vals.join() + t.items.join() + t.n, story: (t) => t.op + t.t }[k];
  return distinct(5, () => GEN[k](lv), key);
};

/* ======================= канвас зураг ======================= */
const LOC = {
  "#win": (c, x, y, s) => { const h = s * 0.8, p = h * 0.08, q = (h - p * 3) / 2; c.fillStyle = "#b8743c"; AK_rr(c, x - h / 2, y - h / 2, h, h, h * 0.06); c.fill();
    c.fillStyle = "#9fdcff"; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { AK_rr(c, x - h / 2 + p + i * (q + p), y - h / 2 + p + j * (q + p), q, q, q * 0.06); c.fill(); }
    c.fillStyle = "rgba(255,255,255,.7)"; c.fillRect(x - h / 2 + p * 1.6, y - h / 2 + p * 1.6, q * 0.18, q * 0.6); },
  "#sign": (c, x, y, s) => { const r = s * 0.46, tri = (k) => { c.beginPath(); c.moveTo(x, y - r * k); c.lineTo(x + r * 0.95 * k, y + r * 0.7 * k); c.lineTo(x - r * 0.95 * k, y + r * 0.7 * k); c.closePath(); };
    c.lineJoin = "round"; c.fillStyle = "#e53935"; tri(1); c.fill(); c.fillStyle = "#ffffff"; tri(0.7); c.fill(); c.fillStyle = "#2b2b2b"; c.font = `900 ${Math.round(r * 0.7)}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("!", x, y + r * 0.14); },
  "#can": (c, x, y, s) => { const w = s * 0.5, h = s * 0.7, e = w * 0.22; c.fillStyle = "#c7ccd6"; c.fillRect(x - w / 2, y - h / 2, w, h);
    c.fillStyle = "#e53935"; c.fillRect(x - w / 2, y - h * 0.22, w, h * 0.44); c.fillStyle = "#ffffff"; c.font = `800 ${Math.round(h * 0.16)}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ЛААЗ", x, y);
    c.fillStyle = "#e3e7ee"; c.beginPath(); c.ellipse(x, y - h / 2, w / 2, e, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = "#aab0bc"; c.beginPath(); c.ellipse(x, y + h / 2, w / 2, e, 0, 0, Math.PI); c.fill(); },
};
let AK_rr = null; // K.rr (kit-ийн бөөрөнхий тэгш өнцөгт) — kit үүссэний дараа онооно

/* ======================= нэг горимын тоглоом ======================= */
function make(X, mode, K) {
  const T = X.T, P0 = K.P, D = MODES[mode]; AK_rr = K.rr;
  const drawPic = (c, e, x, y, s) => (LOC[e] ? LOC[e](c, x, y, s) : K.emoji(c, e, x, y, s));
  // самбар: босоо дэлгэцэнд нарийн, өндөр; Баатар самбарын дээд тавиураар (замын чулуу, туг) алхана
  const BW = P0 ? 6.4 : 10.6, BH = P0 ? 4.3 : 3.6, BY = P0 ? 1.75 : 0.8, BZ = -1.4, TOP = BY + BH, FZ = BZ + 0.15, PY = TOP + 0.26, AZ = P0 ? 2.25 : 2.45;
  const IN = { x0: -BW / 2 + 0.35, x1: BW / 2 - 0.35, y0: BY + 0.22, y1: TOP - 0.22 };
  const path = K.world({ mood: D.mood, flag: D.flag, gers: P0 ? 0 : 2, path: pathP(PY, BZ, P0 ? 4.8 : 8.8) });
  X.add(new T.Mesh(K.toyGeo(BW + 0.34, BH + 0.34, 0.24, 0.3), K.m("#ffb84d", { r: 0.7, vc: true })), 0, BY - 0.17, BZ - 0.06);
  X.add(new T.Mesh(K.toyGeo(BW, BH, 0.3, 0.22), K.m("#fffaf0", { r: 0.95, vc: true })), 0, BY, BZ);
  X.add(new T.Mesh(K.toyGeo(BW + 0.7, 0.26, 1.5, 0.1), K.m(PAL.wood, { r: 0.8, vc: true })), 0, TOP, BZ);
  [-1, 1].forEach((s) => X.add(X.cyl(0.13, 0.16, BY + 0.05, PAL.wood2), s * (BW / 2 - 0.6), 0, BZ));
  (P0 ? [[-4.4, -2.6, 0.9, "round"], [4.5, -2.4, 0.8, "round"]] : [[-7.8, -0.8, 1.0, "round"], [7.9, -0.6, 0.9, "round"]]).forEach(([x, z, s, k]) => K.tree(x, z, s, k));
  K.frame([0, 2.95, 0.3], 7.0, 3.85, { p: [[0, 3.95, 0.4], 3.6, 4.7] });

  let G = null, cur = null;
  const place = (o, x, y, z) => { o.position.set(x, y, z); K.tg.add(o); return o; };
  const pop = (o, k, s = 1) => { o.scale.setScalar(0.001); K.later(0.08 + k * 0.06, () => { K.grow(o, s); if (k < 6) K.pop(); }); return o; };
  const area = (x0, x1, y0, y1) => ({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 });
  const row = (n, w, gap, z = AZ) => K.rowPos(n, w, gap, { z, cols: 4 });
  const say = (s, r = 0.85) => K.say(s, r);

  /* ---------- биет (шоон токен): нэг эможид нэг материал (хуваалцсан текстур) ---------- */
  const faceM = new Map();
  const tokFace = (e) => { let m = faceM.get(e); if (!m) { const cv = K.canvas(128, 128), c = cv.getContext("2d"); drawPic(c, e, 64, 64, 100); m = new T.MeshBasicMaterial({ map: K.ctex(cv), transparent: true, toneMapped: false }); faceM.set(e, m); } return m; };
  const tok = (e, s, col) => {
    const g = new T.Group(), b = new T.Mesh(K.toyGeo(s, s, s * 0.5, s * 0.24), K.m(col, { r: 0.5, vc: true })); b.castShadow = true; g.add(b);
    const f = new T.Mesh(K.geo("tokF", () => new T.PlaneGeometry(1, 1)), tokFace(e)); f.scale.set(s * 0.84, s * 0.84, 1); f.position.set(0, s / 2, s * 0.25 + 0.012); f.renderOrder = 2; g.add(f);
    return g;
  };
  // grid — n биетийг тэгш өнцөгтөд (5-аар эгнэсэн «арван нүд», 10 баганад 5-ын дараа зай)
  const grid = (n, A, smax = 1.1, colsF = 0) => {
    const cand = colsF ? [colsF] : [...new Set([2, 3, 4, 5, 10].filter((c) => c <= n).concat(n <= 5 ? [Math.max(1, n)] : []))];
    let best = null;
    for (const cols of cand) { const rows = Math.ceil(n / cols), ex = cols === 10 ? 0.25 : 0, s = Math.min(smax, A.w / (cols * 1.2 + ex), A.h / (rows * 1.2)) * (cols === 5 || cols === n ? 1.04 : 1);
      if (!best || s > best.k + 1e-6) best = { cols, rows, k: s, ex }; }
    const { cols, rows, ex } = best, s = q05(Math.min(smax, A.w / (cols * 1.2 + ex), A.h / (rows * 1.2))), p = s * 1.2;
    return { s, pts: Array.from({ length: n }, (_, i) => { const r = Math.floor(i / cols), c = i % cols; return [A.cx + (c - (cols - 1) / 2) * p + (cols === 10 ? (c >= 5 ? 1 : -1) * ex * s / 2 : 0), A.cy + ((rows - 1) / 2 - r) * p]; }) };
  };
  const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const scat = (n, A, seed) => { // тарсан байрлал — seed-ээр тогтвортой (хамтрагч, эргэлтэд ижил)
    const R = rng(seed), gc = P0 ? 4 : 7, gr = P0 ? 5 : 3, cw = A.w / gc, chh = A.h / gr, s = q05(Math.min(0.8, cw * 0.72, chh * 0.72)), cells = range(0, gc * gr - 1);
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    return { s, pts: cells.slice(0, n).map((k) => [A.cx - A.w / 2 + (k % gc + 0.5) * cw + (R() - 0.5) * (cw - s) * 0.8, A.cy + A.h / 2 - (Math.floor(k / gc) + 0.5) * chh + (R() - 0.5) * (chh - s) * 0.8]) };
  };
  const group = (n, e, A, o = {}) => {
    const g = o.seed ? scat(n, A, o.seed) : grid(n, A, o.smax || 1.1, o.cols || 0), col = K.toyCol(o.col ?? ri(0, 5));
    return g.pts.map(([x, y], i) => { const t = tok(e, g.s, col); place(t, x, y - g.s / 2, FZ + g.s * 0.25 + 0.03); pop(t, i); t.userData.s = g.s; return t; });
  };
  // gcard — зурагтай карт (бие нь өөрийн материалтай: гэрэлтэнэ)
  const gcard = (w, h, draw, col) => {
    const g = new T.Group(), m = K.own(col, { r: 0.5, vc: true }), b = new T.Mesh(K.toyGeo(w, h, 0.24, Math.min(w, h) * 0.14), m); b.castShadow = true; g.add(b);
    const f = K.card(w - 0.16, h - 0.16, (c, W, H) => { c.fillStyle = "#fffdf8"; K.rr(c, 0, 0, W, H, W * 0.08); c.fill(); draw(c, W, H); }, { ppu: 200 }); f.position.set(0, h / 2, 0.13); g.add(f);
    g.userData.m = m; g.userData.face = f; return g;
  };
  // самбар дээрх бичигтэй хавтгай (y — төв)
  const bcard = (w, h, draw, x, y, ppu = 170) => { const c = K.card(w, h, draw, { ppu: Math.min(ppu, 1500 / Math.max(w, h) / Math.max(1, Math.min(2, window.devicePixelRatio || 1) * 0.75)) }); place(c, x, y, FZ + 0.02); pop(c, 0); return c; };
  const bword = (s, w, h, x, y, col) => bcard(w, h, (c, W, H) => (col ? K.txt(c, s, W / 2, H * 0.54, H * 0.62, col, "center", 800, W * 0.94) : K.paint(c, s, W / 2, H * 0.54, H * 0.66, { maxW: W * 0.94 })), x, y);
  // eqRow — «3 + 2 = ?» шоон мөр самбар дээр (cy — төв); самбарын өргөнд багтаана
  const eqRow = (items, cy, h) => {
    const isN = (s) => /^\d+$/.test(String(s)), wf = (s) => (isN(s) ? (String(s).length > 1 ? 1.2 : 0.95) : 0.78);
    const tot0 = items.reduce((a, s) => a + wf(s), 0) * h + h * 0.14 * (items.length - 1); h = Math.min(h, h * (IN.x1 - IN.x0) / tot0);
    const ws = items.map((s) => wf(s) * h), gap = h * 0.14; let x = -(ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1)) / 2;
    return items.map((s, k) => { const b = K.block(String(s), { w: ws[k], h, d: 0.5, c: isN(s) ? "#ffe08a" : s === "?" ? "#ffffff" : "#c9e8ff", px: 0.66 }); place(b, x + ws[k] / 2, cy - h / 2, FZ + 0.27); x += ws[k] + gap; pop(b, k);
      if (s === "?") K.glow(b, true); return b; });
  };
  // choose — сонгох объектууд (userData.ok — зөв эсэх, nm — нэр): буруу бол зөөлөн, зөв бол okFn
  const choose = (objs, okFn, badMsg) => {
    const sel = (o) => { if (!G.play()) return; if (!o.userData.ok) { G.bad(o, (typeof badMsg === "function" ? badMsg(o) : badMsg) || one(SOFT)); return; } K.glow(o, true); K.bounce(o, 0.45); okFn(o); };
    objs.forEach((o, k) => X.tag(o, o.userData.nm || "Сонголт " + (k + 1), () => sel(o)));
    const right = () => objs.find((o) => o.userData.ok);
    return { objs, sel, right, solve() { const r = right(); if (r) sel(r); }, show() { const r = right(); if (r) { K.glow(r, true); K.bounce(r, 0.4); } } };
  };
  const numCh = (vals, ans, okFn, badMsg) => {
    const w = P0 ? 1.25 : 1.4, pos = row(vals.length, w, P0 ? 0.3 : 0.55), c0 = ri(0, 5);
    const bs = vals.map((v, k) => { const b = K.block(String(v), { w, h: w, d: 0.9, c: K.toyCol(k + c0), px: 0.66 }); place(b, ...pos[k]); pop(b, k); Object.assign(b.userData, { ok: v === ans, v, nm: "Тоо " + v }); return b; });
    return choose(bs, okFn, badMsg || ((b) => `${b.userData.v} биш ээ — ${one(SOFT)}`));
  };
  const drawGroup = (c, x0, y0, W, H, n, e, cross = 0, mx = 1e9) => { // n эможи (5-аар эгнэнэ); сүүлийн cross ширхэгийг зураасаар дарна
    const cols = n <= 5 ? Math.max(1, n) : 5, rows = Math.ceil(n / cols), cs = Math.min(W * 0.94 / cols, H * 0.9 / rows, mx), xs = x0 + W / 2 - (cols - 1) * cs / 2, ys = y0 + H / 2 - (rows - 1) * cs / 2;
    for (let i = 0; i < n; i++) { const x = xs + (i % cols) * cs, y = ys + Math.floor(i / cols) * cs; c.globalAlpha = i >= n - cross ? 0.4 : 1; drawPic(c, e, x, y, cs * 0.84); c.globalAlpha = 1;
      if (i >= n - cross) { c.strokeStyle = "#e11d48"; c.lineWidth = cs * 0.1; c.lineCap = "round"; c.beginPath(); c.moveTo(x - cs * 0.32, y - cs * 0.32); c.lineTo(x + cs * 0.32, y + cs * 0.32); c.stroke(); } }
  };
  const drawTens = (c, W, H, n) => { // аравтын баглаа (улбар шар) ба нэгж (цэнхэр)
    const t = Math.floor(n / 10), o = n % 10, u = Math.min(H * 0.8 / 10, W * 0.84 / (t * 1.7 + (o ? (o > 5 ? 2.4 : 1.2) : 0) + 0.3)), y1 = H / 2 + 5 * u;
    let x = W / 2 - (t * 1.7 * u + (o ? (o > 5 ? 2.2 : 1) * u : -0.7 * u)) / 2;
    for (let k = 0; k < t; k++) { for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? "#ffb35c" : "#ff9431"; K.rr(c, x, y1 - (i + 1) * u, u, u * 0.9, u * 0.16); c.fill(); } x += u * 1.7; }
    for (let i = 0; i < o; i++) { c.fillStyle = "#4c9bff"; K.rr(c, x + Math.floor(i / 5) * u * 1.2, y1 - (i % 5 + 1) * u, u, u * 0.9, u * 0.16); c.fill(); }
  };

  /* ---------- R: даалгаврын төрөл бүрийн зурагч → {say, cue, hint, solve, keys, auto?, step?, snap?, load?} ---------- */
  const R = {};
  const midY = (IN.y0 + IN.y1) / 2, full = () => area(IN.x0, IN.x1, IN.y0, IN.y1);

  R.count = (tk) => {
    const [e, w] = OBJ[tk.o], toks = group(tk.n, e, full(), { seed: tk.lay === 2 ? tk.s : 0, cols: tk.lay === 0 ? tk.n : 0, col: tk.s % 6 });
    let cnt = 0; // хүрч тоолох: биет бүрт нэг л тоо
    toks.forEach((t) => X.tag(t, w, () => { if (!G.play()) return; if (t.userData.cn) { K.bounce(t, 0.15); return; } t.userData.cn = ++cnt; K.bounce(t, 0.35); tone([[480 + cnt * 30, 0.09, "triangle", 0.07]]); say(nw(cnt), 0.95); X.note("👆 " + cnt); }));
    const C = numCh(tk.ch, tk.n, (b) => { G.ok(LBL.count(tk), String(tk.n), 1.9, b); say(`${cap(nw(tk.n))}! ${cap(at(tk.n))} ${w}.`); toks.forEach((t, i) => K.later(0.1 + i * 0.05, () => K.bounce(t, 0.3))); });
    const q = `Хэдэн ${w} байна вэ?`;
    return { say: () => q + " Тоолоорой.", cue: () => q, keys: () => C.objs, solve: C.solve,
      hint(n) { if (n === 1) { X.note("💡 Биет бүр дээр дарж нэг нэгээр нь тоолоорой"); toks.forEach((t, i) => K.later(i * 0.3, () => K.bounce(t, 0.25))); }
        else { X.note("💡 Хамтдаа тоолъё!"); toks.forEach((t, i) => K.later(i * 0.6, () => { K.bounce(t, 0.3); say(nw(i + 1), 1); })); K.later(toks.length * 0.6, C.show); } } };
  };

  R.match = (tk) => {
    const [e, w] = OBJ[tk.o], bh = P0 ? 1.7 : 1.9, tot = bh + 0.85, y0 = midY - tot / 2;
    bword(nw(tk.n), P0 ? 3.2 : 3.6, 0.7, 0, y0 + 0.35);
    const big = K.block(String(tk.n), { w: bh, h: bh, d: 0.7, c: "#ffd75e", px: 0.7 }); place(big, 0, y0 + 0.85, FZ + 0.37); pop(big, 1);
    X.tag(big, "Тоо " + tk.n, () => { K.bounce(big, 0.3); say(nw(tk.n)); });
    const cw = P0 ? 1.95 : 2.6, chh = P0 ? 1.75 : 2.0, pos = row(3, cw, P0 ? 0.22 : 0.6);
    const cs = tk.ch.map((v, k) => { const c = gcard(cw, chh, (c, W, H) => drawGroup(c, 0, 0, W, H, v, e), K.toyCol(k + 1)); place(c, ...pos[k]); c.rotation.x = -0.12; pop(c, k);
      Object.assign(c.userData, { ok: v === tk.n, nm: "Карт " + (k + 1) }); return c; });
    const C = choose(cs, (c) => { G.ok(LBL.match(tk), tk.n + " " + e, 1.9, c); say(`Тийм! ${cap(at(tk.n))} ${w}.`); }, "Карт дээрх биетийг дахин тоолоорой 🙂");
    const q = `Яг ${at(tk.n)} ${w} байгаа картыг олоорой.`;
    return { say: () => `${cap(nw(tk.n))}. ${q}`, cue: () => `${tk.n} — ${q}`, keys: () => cs, solve: C.solve,
      hint(n) { if (n === 1) { X.note(`💡 Карт бүр дээрх биетийг тоолоод ${tk.n} гэсэн тоотой харьцуулаарай`); K.bounce(big, 0.3); say(nw(tk.n)); } else C.show(); } };
  };

  R.order = (tk) => {
    const parts = tk.seq.map(String), n = parts.length, d = tk.seq[1] - tk.seq[0];
    const cap0 = Math.abs(d) === 2 ? "2-оор алгасаж тоол" : d > 0 ? "Багаас их рүү" : "Ихээс бага руу";
    bcard(P0 ? 5.4 : 6.4, P0 ? 1.7 : 1.5, (c, W, H) => {
      K.txt(c, cap0, W / 2, H * 0.24, H * 0.3, "#7a3f14", "center", 800, W * 0.95);
      const k = 5, bw = W * 0.1, gap = W * 0.05, x0 = W / 2 - (k * bw + (k - 1) * gap) / 2, base = H * 0.95; // шат: өсөх/буурах
      for (let i = 0; i < k; i++) { const hh = H * 0.1 * (d > 0 ? i + 1 : k - i) * (Math.abs(d) === 2 ? 1 : 0.95); c.fillStyle = PAL.toy[i % PAL.toy.length]; K.rr(c, x0 + i * (bw + gap), base - hh, bw, hh, bw * 0.15); c.fill(); }
    }, 0, P0 ? IN.y1 - 1.0 : IN.y1 - 0.85);
    let fin = null;
    const A = assembler(X, K, G, { parts, width: () => (n >= 5 ? 1.15 : 1.3), h: n >= 5 ? 1.15 : 1.3, d: 0.9, slotY: 0, slotZ: 0, rowZ: 2.4, color: (k) => K.toyCol(k), px: 0.62, gap: 0.2, rgap: 0.45,
      tagName: (p) => "Тоо " + p, onDone: (b) => fin(b) });
    fin = (b) => { if (!G.ok(parts.join(", "), "✔", 1.2 + n * 0.5, b)) return; A.clap(0.5); say(tk.seq.map(nw).join(", ")); };
    const q = d > 0 && d === 1 ? "Тоонуудыг багаас нь их рүү нь дараалуулж гүүр бариарай." : d < 0 ? "Тоонуудыг ихээс нь бага руу нь дараалуулаарай." : "Тоонуудыг хоёроор алгасаж, багаас их рүү дараалуулаарай.";
    const want = () => tk.seq[A.placed];
    return { say: () => q, cue: () => q, keys: () => A.keys(), solve: () => A.solveAll(), step: () => A.solveStep(), auto: () => A.hintNext(),
      hint(m) { if (A.done) return; if (m === 1) { X.note(`💡 Дараагийнх нь: ${want()}`); say(nw(want())); } A.hintNext(); },
      snap: () => ({ placed: A.placed }), load(st) { if (!chk.obj(st)) return; A.restore(st.placed); if (A.done) fin(); } };
  };

  R.miss = (tk) => {
    const ans = tk.seq[tk.gap];
    bword("Дутуу тоо аль нь вэ?", P0 ? 5.6 : 6.2, 0.75, 0, IN.y1 - 0.45, "#7a3f14");
    const bs = eqRow(tk.seq.map((v, i) => (i === tk.gap ? "?" : String(v))), midY - 0.3, P0 ? 1.15 : 1.35), gapB = bs[tk.gap];
    bs.forEach((b, i) => { if (i !== tk.gap) X.tag(b, "Тоо " + tk.seq[i], () => { K.bounce(b, 0.25); say(nw(tk.seq[i])); }); });
    const C = numCh(tk.ch, ans, (b) => { gapB.userData.set(String(ans)); K.glow(gapB, false); K.bounce(gapB, 0.4); G.ok(LBL.miss(tk), String(ans), 1.9, b); say(tk.seq.map(nw).join(", ")); });
    const spoken = tk.seq.map((v, i) => (i === tk.gap ? "хэд" : nw(v))).join(", ");
    return { say: () => spoken + "? Дутуу тоог олоорой.", cue: () => tk.seq.map((v, i) => (i === tk.gap ? "…?" : v)).join(", "), keys: () => C.objs, solve: C.solve,
      hint(n) { if (n === 1) { const d = tk.seq[1] - tk.seq[0]; X.note(`💡 Тоо бүр ${Math.abs(d) === 2 ? "2-оор" : "1-ээр"} ${d > 0 ? "нэмэгдэж" : "хорогдож"} байна`); bs.forEach((b, i) => K.later(i * 0.45, () => K.bounce(b, 0.25))); say(spoken); } else C.show(); } };
  };

  R.cmp = (tk) => {
    const { a, b } = tk, rel = tk.q === "rel", sign = ANS.cmp(tk), mw = P0 ? 0.9 : 1.1, hw = (IN.x1 - IN.x0 - mw - 0.5) / 2;
    const LA = area(IN.x0, IN.x0 + hw, IN.y0, IN.y1), RA = area(IN.x1 - hw, IN.x1, IN.y0, IN.y1);
    const mid = K.block("?", { w: mw, h: mw, d: 0.5, c: "#ffffff", px: 0.72 }); place(mid, 0, midY - mw / 2, FZ + 0.27); pop(mid, 2); K.glow(mid, true);
    const reveal = () => { mid.userData.set(sign); K.glow(mid, false); K.bounce(mid, 0.4); };
    const sent = `${cap(nw(a))} нь ${sign === "=" ? co(b) + " тэнцүү" : ab(b) + (sign === ">" ? " их" : " бага")}.`;
    let sides = [];
    if (tk.pic) {
      const inA = (A) => area(A.cx - A.w / 2 + 0.2, A.cx + A.w / 2 - 0.2, A.cy - A.h / 2 + 0.2, A.cy + A.h / 2 - 0.2), sm = Math.min(grid(a, inA(LA)).s, grid(b, inA(RA)).s);
      sides = [[LA, a, tk.o, "#dff3ff", 0], [RA, b, tk.o2, "#ffe6ef", 3]].map(([A, n, o, tint, col]) => {
        const g = new T.Group(); place(g, A.cx, A.cy - A.h / 2, FZ); const m = K.own(tint, { r: 0.8, vc: true }), pl = new T.Mesh(K.toyGeo(A.w, A.h, 0.08, 0.22), m); pl.position.z = 0.04; g.add(pl); g.userData.m = m;
        group(n, OBJ[o][0], inA(A), { smax: sm, col }).forEach((t) => { t.position.x -= g.position.x; t.position.y -= g.position.y; t.position.z += 0.08 - g.position.z; g.add(t); });
        return g; });
    } else sides = [[LA, a], [RA, b]].map(([A, n]) => { const s = P0 ? 1.6 : 1.9, bl = K.block(String(n), { w: s * (n > 9 ? 1.2 : 1), h: s, d: 0.7, c: "#ffe08a", px: 0.7 }); place(bl, A.cx, midY - s / 2, FZ + 0.37); pop(bl, 0); return bl; });
    let C, q;
    if (!rel) {
      const want = (tk.q === "more") === (a > b) ? 0 : 1; sides.forEach((s, k) => Object.assign(s.userData, { ok: k === want, nm: k ? "Баруун тал" : "Зүүн тал" }));
      C = choose(sides, (o) => { reveal(); G.ok(LBL.cmp(tk), sign, 2.0, o); say(sent); }, tk.q === "more" ? "Аль талд олон байна? Дахин тоолоорой 🙂" : "Аль талд цөөн байна? Дахин тоолоорой 🙂");
      q = `Аль талд нь ${tk.q === "more" ? "их" : "бага"} байна вэ? Тэр талыг дараарай.`;
    } else {
      sides.forEach((s, k) => X.tag(s, k ? "Баруун тал" : "Зүүн тал", () => { K.bounce(s, 0.2); if (!tk.pic) say(nw(k ? b : a)); }));
      const W3 = [["их", ">"], ["бага", "<"], ["тэнцүү", "="]], bw = P0 ? 1.9 : 2.3, pos = row(3, bw, P0 ? 0.25 : 0.6);
      const bs = W3.map(([wd, sg], k) => { const bl = K.block(wd, { w: bw, h: 1.15, d: 0.8, c: ["#ffb3c7", "#a8e6cf", "#c9b8ff"][k], px: 0.5 }); place(bl, ...pos[k]); pop(bl, k); Object.assign(bl.userData, { ok: sg === sign, nm: wd }); return bl; });
      C = choose(bs, (o) => { reveal(); G.ok(LBL.cmp(tk), sign, 2.2, o); say(sent); }, "Хоёр талаа дахин харьцуулаарай 🙂");
      q = tk.pic ? "Зүүн талынх баруун талынхаасаа их үү, бага уу, эсвэл тэнцүү юү?" : `${cap(nw(a))} нь ${ab(b)} их үү, бага уу, эсвэл тэнцүү юү?`;
    }
    return { say: () => q, cue: () => q, keys: () => C.objs, solve: C.solve,
      hint(n) { if (n === 1) { X.note(tk.pic ? "💡 Хоёр талын биетийг тус тусад нь тоолоод тоонуудаа харьцуул" : "💡 Тоолоход аль нь түрүүлж гардаг вэ? Сүүлд гардаг нь их"); sides.forEach((s, k) => K.later(k * 0.5, () => K.bounce(s, 0.2))); } else C.show(); } };
  };

  // тооны шулуун 0–10: Баатар эхний тоон дээр зогсоно; хүүхэд буух тоог дарахад Баатар алхам алхмаар үсэрч тоолно
  const line = (tk, sg, ans, sent) => {
    const st = tk.a, pitch = P0 ? 0.6 : 0.95, tw = pitch * 0.88, th = 0.55, z = P0 ? 0.95 : 0.85, xs = (v) => (v - 5) * pitch, pony = G.pony, sc0 = P0 ? 0.55 : 0.7;
    const eq = eqRow([tk.a, sg > 0 ? "+" : "−", tk.b, "=", "?"], midY, P0 ? 1.2 : 1.35);
    const tiles = range(0, 10).map((v) => { const b = K.block(String(v), { w: tw, h: th, d: 0.8, c: v === st ? "#ffd75e" : "#bfe3ff", px: 0.72 }); place(b, xs(v), 0, z); pop(b, v); Object.assign(b.userData, { v, nm: "Тоо " + v }); return b; });
    pony.g.scale.setScalar(sc0); pony.goTo([xs(st), th, z]);
    let hop = false; const g0 = K.gen;
    const land = (v, b) => {
      if (v === ans) { hop = false; K.glow(b, true); eq[4].userData.set(String(ans)); K.glow(eq[4], false); if (G.ok(LBL[tk.k](tk), String(ans), 1.9, b)) { say(sent); K.tween(0.7, (q) => pony.g.scale.setScalar(lerp(sc0, 1, q))); } return; }
      hop = false; G.bad(b, `${Math.abs(v - st)} удаа үсэрлээ — ${tk.b} удаа үсрэх ёстой 🙂`); hop = true; K.later(0.7, () => pony.goTo([xs(st), th, z], () => { hop = false; }));
    };
    const go = (v, b) => {
      if (hop || !G.play()) return;
      if (v === st || Math.sign(v - st) !== sg) { G.bad(b, sg > 0 ? "Нэмэхэд Баатар урагш (баруун тийш) үсэрнэ 🙂" : "Хасахад Баатар ухарна (зүүн тийш) 🙂"); return; }
      hop = true; let p = st, k = 0;
      const step = () => { if (K.gen !== g0) return; if (p === v) { land(v, b); return; } p += sg; k++; say(nw(k), 1); tone([[520 + k * 40, 0.08, "triangle", 0.07]]); pony.goTo([xs(p), th, z], () => K.later(0.08, step)); };
      step();
    };
    tiles.forEach((b) => X.tag(b, b.userData.nm, () => go(b.userData.v, b)));
    return { tiles, solve: () => go(ans, tiles[ans]), keys: () => tiles,
      hint(n) { if (n === 1) { X.note(`💡 Баатар ${st}-ээс ${sg > 0 ? "урагш" : "ухарч"} ${tk.b} удаа үсэрнэ — хамт тоолоорой`); for (let k = 1; k <= tk.b; k++) K.later(k * 0.55, () => { K.bounce(tiles[st + sg * k], 0.3); say(nw(k), 1); }); }
        else { K.glow(tiles[ans], true); K.bounce(tiles[ans], 0.4); } } };
  };

  const arith = (tk, sg) => {
    const ans = sg > 0 ? tk.a + tk.b : tk.a - tk.b, [e, w] = OBJ[tk.o], opW = sg > 0 ? "нэмэх" : "хасах", opS = sg > 0 ? "+" : "−";
    const sent = `${cap(nw(tk.a))} ${opW} ${nw(tk.b)} тэнцүү ${nw(ans)}.`, qAbs = `${cap(nw(tk.a))} ${opW} ${nw(tk.b)} хэд вэ?`;
    if (tk.v === "line") { const Ln = line(tk, sg, ans, sent); const q = qAbs + " Баатар аль тоон дээр буух вэ?"; return { ...Ln, say: () => q, cue: () => `${tk.a} ${opS} ${tk.b} = ? (Баатар аль тоон дээр буух вэ?)` }; }
    let eq, toksA = [], toksB = [], plus = null, merged = false;
    const setAns = () => { const qb = eq[4]; qb.userData.set(String(ans)); K.glow(qb, false); K.bounce(qb, 0.35); };
    const merge = () => { // нэмэх: хоёр бүлэг нийлнэ (B бүлэг A-гийн араас)
      if (merged || sg < 0 || tk.v !== "pic") return; merged = true; const all = [...toksA, ...toksB], s0 = all[0]?.userData.s || 0.8;
      const g = grid(all.length, area(IN.x0, IN.x1, IN.y0 + (P0 ? 1.05 : 1.1), IN.y1), s0);
      all.forEach((t, i) => { const [x, y] = g.pts[i]; K.later(i * 0.03, () => { K.fly(t, [x, y - g.s / 2, t.position.z], 0.6, 0.6); const s1 = t.scale.x; K.tween(0.6, (q) => t.scale.setScalar(lerp(s1, g.s / s0, q))); }); });
      if (plus) K.tween(0.4, (q) => plus.scale.setScalar(Math.max(0.001, 1 - q))); K.sfx("whoosh");
    };
    if (tk.v === "abs") eq = eqRow([tk.a, opS, tk.b, "=", "?"], midY, P0 ? 1.3 : 1.55);
    else {
      const eh = P0 ? 0.85 : 0.9, gy0 = IN.y0 + eh + (P0 ? 0.2 : 0.2);
      eq = eqRow([tk.a, opS, tk.b, "=", "?"], IN.y0 + eh / 2, eh);
      if (sg > 0) {
        const pw = P0 ? 0.7 : 0.8, hw = (IN.x1 - IN.x0 - pw - 0.3) / 2, A = area(IN.x0, IN.x0 + hw, gy0, IN.y1), B = area(IN.x1 - hw, IN.x1, gy0, IN.y1), sm = Math.min(grid(tk.a, A).s, grid(tk.b, B).s);
        toksA = group(tk.a, e, A, { smax: sm, col: 0 }); toksB = group(tk.b, e, B, { smax: sm, col: 3 });
        plus = K.block("+", { w: pw, h: pw, d: 0.4, c: "#c9e8ff", px: 0.8 }); place(plus, 0, (gy0 + IN.y1) / 2 - pw / 2, FZ + 0.22); pop(plus, 3);
        X.tag(plus, "Нийлүүлэх", () => { if (G.play()) merge(); });
      } else {
        toksA = group(tk.a, e, area(IN.x0, IN.x1, gy0, IN.y1), { col: 1 });
        const away = toksA.slice(tk.a - tk.b), pony = G.pony;
        K.later(1.4, () => { away.forEach((t, i) => K.later(i * 0.15, () => { const p = pony.g.position; K.fly(t, [p.x, p.y + 1.0, p.z + 0.4], 0.8, 0.9, () => { t.visible = false; }); K.tween(0.8, (q) => t.scale.setScalar(Math.max(0.001, 1 - q * 0.9))); }));
          K.later(0.9 + away.length * 0.15, () => pony.happy()); K.sfx("whoosh"); });
      }
    }
    const C = numCh(tk.ch, ans, (b) => { merge(); setAns(); G.ok(LBL[tk.k](tk), String(ans), 2.0, b); say(sent); (sg > 0 ? [...toksA, ...toksB] : toksA.slice(0, ans)).forEach((t, i) => K.later(0.5 + i * 0.05, () => K.bounce(t, 0.25))); });
    const q = tk.v === "abs" ? qAbs : sg > 0 ? `${cap(at(tk.a))} ${w} дээр ${at(tk.b)} ${w} нэмэхэд хэд болох вэ?` : `${cap(at(tk.a))} ${w} байв. Баатар ${at(tk.b)} ${w} авлаа. Хэдэн ${w} үлдэв?`;
    return { say: () => q, cue: () => q, keys: () => C.objs, solve: C.solve,
      hint(n) {
        if (n >= 2) { C.show(); return; }
        if (tk.v === "pic" && sg > 0) { X.note("💡 Бүлгүүдийг нийлүүллээ — бүгдийг нь тоолоорой"); merge(); return; }
        if (tk.v === "pic") { X.note("💡 Үлдсэн биетүүдийг тоолоорой"); toksA.slice(0, ans).forEach((t, i) => K.later(i * 0.4, () => K.bounce(t, 0.25))); return; }
        const list = range(1, tk.b).map((k) => tk.a + sg * k); X.note(`💡 ${tk.a} гэж хэлээд цааш нь ${sg > 0 ? "урагш" : "буцааш"} ${tk.b} тоо тоолоорой: ${list.join(", ")}`); say([tk.a, ...list].map(nw).join(", "), 0.9);
      } };
  };
  R.add = (tk) => arith(tk, 1);
  R.sub = (tk) => arith(tk, -1);

  R.tens = (tk) => {
    const n = tk.n, t10 = Math.floor(n / 10), o1 = n % 10, c = P0 ? 0.31 : 0.25, pc = c + 0.03, BX = P0 ? [-1.25, -0.62] : [-1.4, -0.85], OX = P0 ? 0.12 : 0.3, yb = IN.y0 + 0.45, zb = FZ + c / 2 + 0.03;
    const bar = (k, inst) => { const list = range(0, 9).map((i) => [0, i * pc + c / 2, 0, c, c, c, i % 2 ? "#ffb35c" : "#ff9431"]); const g = new T.Group(); g.add(K.vox(list)); place(g, BX[k], yb, zb); if (!inst) pop(g, 0); return g; };
    const cube = (i, inst) => { const m = new T.Mesh(K.geo("one" + c, () => new T.BoxGeometry(c, c, c)), K.m("#4c9bff", { r: 0.55, flat: true })); m.position.y = c / 2; const g = new T.Group(); g.add(m); place(g, OX + Math.floor(i / 5) * (pc + 0.04), yb + (i % 5) * pc, zb); if (!inst) pop(g, 0); return g; };
    const caps = () => { bword("аравт", 1.2, 0.38, (BX[0] + BX[1]) / 2, IN.y0 + 0.2, "#c25e00"); bword("нэгж", 1.0, 0.38, OX + (pc + 0.04) / 2, IN.y0 + 0.2, "#1b4cab"); };
    const sent = `${cap(at(t10))} аравт, ${at(o1)} нэгж — ${nw(n)}.`;
    if (tk.v === "build") {
      caps(); const bs = P0 ? 1.15 : 1.5, tx = P0 ? -2.2 : -3.8, cx = P0 ? 2.2 : 3.6;
      const tgt = K.block(String(n), { w: bs, h: bs, d: 0.6, c: "#ffd75e", px: 0.7 }); place(tgt, tx, midY - bs / 2, FZ + 0.32); pop(tgt, 0);
      const now = K.block("0", { w: bs, h: bs, d: 0.6, c: "#ffffff", px: 0.7 }); place(now, cx, midY - bs / 2, FZ + 0.32); pop(now, 1);
      X.tag(tgt, "Тоо " + n, () => { K.bounce(tgt, 0.3); say(nw(n)); });
      let bt = 0, bo = 0, rg = false; const bars = [], ones = [];
      const clear = () => { [...bars, ...ones].forEach(K.trash); bars.length = ones.length = 0; bt = bo = 0; now.userData.set("0"); };
      const bw = P0 ? 1.85 : 2.2, bh = P0 ? 1.5 : 1.6, pos = row(3, bw, P0 ? 0.25 : 0.6);
      const btn = [
        gcard(bw, bh, (c2, W, H) => { const u = H * 0.068; for (let i = 0; i < 10; i++) { c2.fillStyle = i % 2 ? "#ffb35c" : "#ff9431"; K.rr(c2, W * 0.16, H * 0.86 - (i + 1) * u, u * 1.1, u * 0.9, u * 0.15); c2.fill(); } K.txt(c2, "+10", W * 0.62, H * 0.38, H * 0.3, "#c25e00"); K.txt(c2, "аравт", W * 0.62, H * 0.74, H * 0.19, "#7a3f14"); }, "#ffd2a6"),
        gcard(bw, bh, (c2, W, H) => { c2.fillStyle = "#4c9bff"; K.rr(c2, W * 0.12, H * 0.42, H * 0.2, H * 0.2, H * 0.04); c2.fill(); K.txt(c2, "+1", W * 0.6, H * 0.38, H * 0.3, "#1b4cab"); K.txt(c2, "нэгж", W * 0.6, H * 0.74, H * 0.19, "#1b4cab"); }, "#bfe3ff"),
        gcard(bw, bh, (c2, W, H) => { K.emoji(c2, "🧽", W / 2, H * 0.4, H * 0.42); K.txt(c2, "арилгах", W / 2, H * 0.8, H * 0.17, "#4a3b5a"); }, "#e8e0ff"),
      ];
      btn.forEach((b, k) => { place(b, ...pos[k]); b.rotation.x = -0.12; pop(b, k); });
      const press = (k, b) => {
        if (!G.play() || rg) return; K.bounce(b, 0.25);
        if (k === 2) { clear(); K.sfx("whoosh"); X.sync(); return; }
        if (k === 0) { if (bt >= 2) { G.bad(b, "Хэтэрчихлээ — арилгаад дахин бүтээгээрэй"); return; } bars.push(bar(bt)); bt++; }
        else { ones.push(cube(bo)); bo++; if (bo === 10 && bt < 2) { // 10 нэгж → 1 аравт (баглаа)
          const g0 = K.gen; rg = true; X.note("🎉 10 нэгж = 1 аравт! Баглаа боллоо"); K.later(0.5, () => { rg = false; if (K.gen !== g0) return; ones.forEach(K.trash); ones.length = 0; bo = 0; bars.push(bar(bt)); bt++; now.userData.set(String(bt * 10 + bo)); X.sync(); check(b); }); } }
        tone([[440 + (bt * 10 + bo) * 25, 0.09, "triangle", 0.08]]); now.userData.set(String(bt * 10 + bo)); X.sync(); if (bo < 10) check(b);
      };
      const check = (b) => {
        const v = bt * 10 + bo;
        if (v === n) { K.glow(now, true); K.bounce(now, 0.4); if (G.ok(LBL.tens(tk), `${bt} аравт ${bo} нэгж`, 2.0, now)) say(sent); return; }
        if (v > n) { G.bad(b, "Хэтэрчихлээ — дахин эхэлье 🙂"); K.later(0.8, clear); return; }
        say(nw(v), 0.95);
      };
      btn.forEach((b, k) => X.tag(b, ["Аравт нэмэх", "Нэгж нэмэх", "Арилгах"][k], () => press(k, b)));
      const nxt = () => (bt < t10 ? 0 : 1), solve = () => { if (bt > t10 || bo > o1) clear(); let g = 0; while (G.play() && !rg && bt * 10 + bo < n && g++ < 25) press(nxt(), btn[nxt()]); };
      const q = `${cap(nw(n))}. Энэ тоог аравт, нэгжээр бүтээгээрэй.`;
      return { say: () => q, cue: () => q, keys: () => btn, solve, step: () => { if (bt > t10 || bo > o1) clear(); if (bt * 10 + bo < n) press(nxt(), btn[nxt()]); },
        hint(m) { if (m === 1) { X.note(`💡 ${n} = ${t10} аравт, ${o1} нэгж`); say(sent); } else { const k = bt < t10 ? 0 : 1; K.glow(btn[k], true); K.bounce(btn[k], 0.4); } },
        snap: () => ({ bt, bo }),
        load(st) { if (!chk.obj(st) || !isI(st.bt, 0, 2) || !isI(st.bo, 0, 9) || st.bt * 10 + st.bo >= n) return; clear(); for (let i = 0; i < st.bt; i++) bars.push(bar(i, true)); for (let i = 0; i < st.bo; i++) ones.push(cube(i, true)); bt = st.bt; bo = st.bo; now.userData.set(String(bt * 10 + bo)); } };
    }
    let C, q;
    if (tk.v === "read") { caps(); for (let k = 0; k < t10; k++) bar(k); for (let i = 0; i < o1; i++) cube(i); q = "Хэдэн аравт, хэдэн нэгж байна? Энэ ямар тоо вэ?"; }
    else if (tk.v === "words") { bword(`${t10} аравт ${o1} нэгж`, P0 ? 5.6 : 7.5, P0 ? 1.1 : 1.3, 0, midY); q = `${cap(at(t10))} аравт, ${at(o1)} нэгж. Энэ ямар тоо вэ?`; }
    if (tk.v === "pick") {
      const bs = P0 ? 1.9 : 2.2, big = K.block(String(n), { w: bs, h: bs, d: 0.7, c: "#ffd75e", px: 0.7 }); place(big, 0, midY - bs / 2, FZ + 0.37); pop(big, 0); X.tag(big, "Тоо " + n, () => { K.bounce(big, 0.3); say(nw(n)); });
      const cw = P0 ? 1.95 : 2.4, chh = P0 ? 1.8 : 2.0, pos = row(3, cw, P0 ? 0.22 : 0.6);
      const cs = tk.ch.map((v, k) => { const c2 = gcard(cw, chh, (cc, W, H) => drawTens(cc, W, H, v), K.toyCol(k + 2)); place(c2, ...pos[k]); c2.rotation.x = -0.12; pop(c2, k); Object.assign(c2.userData, { ok: v === n, nm: "Зураг " + (k + 1) }); return c2; });
      C = choose(cs, (o) => { G.ok(LBL.tens(tk), `${t10} аравт ${o1} нэгж`, 2.0, o); say(sent); }, "Баглаа, шоогоо дахин тоолоорой 🙂");
      q = `${cap(nw(n))}. Аль зураг энэ тоог харуулж байна вэ?`;
    } else C = numCh(tk.ch, n, (b) => { G.ok(LBL.tens(tk), String(n), 2.0, b); say(sent); });
    return { say: () => q, cue: () => q, keys: () => C.objs, solve: C.solve,
      hint(m) { if (m === 1) X.note(`💡 Нэг аравт = 10 шоо. Аравтаас эхлээд нэгжүүдийг нэмж тоол: ${[t10 * 10, ...range(t10 * 10 + 1, n)].join(", ")}`); else C.show(); } };
  };

  // 3D дүрс: хавтгай дүрс (2D) нь нимгэн, биет (3D) нь бүтэн; тавцан дээр аажмаар эргэлдэнэ
  const shapeGeo = (id) => K.geo("shp" + id, () => {
    const ext = (s) => { const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }); g.center(); return g; };
    const poly = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
    switch (id) {
      case 0: return new T.CylinderGeometry(0.62, 0.62, 0.22, 40).rotateX(Math.PI / 2);
      case 1: return ext(poly([[0, 0.66], [-0.72, -0.56], [0.72, -0.56]]));
      case 2: return ext(poly([[-0.56, -0.56], [0.56, -0.56], [0.56, 0.56], [-0.56, 0.56]]));
      case 3: return ext(poly([[-0.8, -0.44], [0.8, -0.44], [0.8, 0.44], [-0.8, 0.44]]));
      case 4: return new T.BoxGeometry(0.9, 0.9, 0.9);
      case 5: return new T.SphereGeometry(0.6, 32, 20);
      default: return new T.CylinderGeometry(0.44, 0.44, 1.1, 32);
    }
  });
  const shape3 = (id) => {
    const g = new T.Group(), m = K.own(SH[id].c, { r: 0.45, flat: id === 4 }), sm = new T.Mesh(shapeGeo(id), m); sm.castShadow = true; sm.position.y = 0.92; g.add(sm);
    const ped = new T.Mesh(K.geo("ped", () => new T.CylinderGeometry(0.55, 0.62, 0.18, 28)), K.m("#fff4dc", { r: 0.8 })); ped.position.y = 0.09; g.add(ped);
    if (id === 4) sm.rotation.x = 0.4; const ph = Math.random() * 6; K.live(g, (dt, t) => { sm.rotation.y = (id === 4 ? 0.6 : 0) + Math.sin(t * 0.9 + ph) * (SH[id].flat ? 0.55 : 0.8); });
    g.userData.m = m; return g;
  };
  R.shape = (tk) => {
    const S0 = SH[tk.s], find = tk.v === "find", ob = find ? null : SOBJ[tk.ob];
    if (find) bword(S0.n, P0 ? 5.0 : 6.0, P0 ? 1.4 : 1.5, 0, midY);
    else { const pw = P0 ? 2.3 : 2.4, ph = P0 ? 2.6 : 2.75, pc = gcard(pw, ph, (c, W, H) => { drawPic(c, ob[0], W / 2, H * 0.42, Math.min(W, H) * 0.62); K.txt(c, ob[1], W / 2, H * 0.87, H * 0.11, "#4a3b5a", "center", 800, W * 0.9); }, "#ffe2a3");
      place(pc, 0, midY - ph / 2, FZ + 0.15); pop(pc, 0); X.tag(pc, ob[1], () => { K.bounce(pc, 0.3); say(ob[1]); }); }
    const sw = P0 ? 1.45 : 1.7, pos = row(tk.ch.length, sw, P0 ? 0.2 : 0.7);
    const objs = tk.ch.map((id, k) => { const g = shape3(id); place(g, ...pos[k]); pop(g, k); Object.assign(g.userData, { ok: id === tk.s, nm: SH[id].n, id }); return g; });
    const C = choose(objs, (o) => { G.ok(LBL.shape(tk), S0.n, 1.9, o); say(find ? `Тийм! Энэ бол ${S0.n}.` : `${cap(ob[1])} — ${S0.n} хэлбэртэй.`); },
      (o) => { const nm = SH[o.userData.id].n; K.later(0.3, () => say(nm)); return `Энэ бол ${nm} 🙂 — дахин хайгаарай`; });
    const q = find ? `${cap(S0.acc)} олоорой.` : `${cap(ob[1])} ямар дүрстэй вэ?`;
    return { say: () => q, cue: () => q, keys: () => objs, solve: C.solve,
      hint(n) { if (n === 1) X.note(S0.flat ? "💡 Хавтгай дүрс — цаас шиг нимгэн. Булан, талаа тоолоорой" : "💡 Биет дүрс — гартаа барьж болно. Эргэлдэж байгаа дүрсийг ажигла"); else C.show(); } };
  };

  // харандаа (тэнхлэг нь +x тийш, эхлэл x=0 — бохь)
  const pencil = (len, col) => {
    const g = new T.Group(), r = P0 ? 0.16 : 0.22, tip = r * 2.6, er = r * 1.3, body = Math.max(0.2, len - tip - er), m = K.own(col, { r: 0.55, flat: true });
    const bd = new T.Mesh(new T.CylinderGeometry(r, r, body, 6).rotateZ(-Math.PI / 2), m); bd.position.x = er + body / 2; g.add(bd);
    const wd = new T.Mesh(K.geo("ptip" + r, () => new T.ConeGeometry(r, tip, 6).rotateZ(-Math.PI / 2)), K.m("#f3d2a2", { r: 0.8, flat: true })); wd.position.x = er + body + tip / 2; g.add(wd);
    const ld = new T.Mesh(K.geo("plead" + r, () => new T.ConeGeometry(r * 0.36, tip * 0.36, 6).rotateZ(-Math.PI / 2)), K.m("#3b2f4a", { r: 0.6 })); ld.position.x = er + body + tip * 0.82; g.add(ld);
    const rb = new T.Mesh(K.geo("perase" + r, () => new T.CylinderGeometry(r, r, er, 12).rotateZ(-Math.PI / 2)), K.m("#ff9ec7", { r: 0.7 })); rb.position.x = er / 2; g.add(rb);
    g.userData.m = m; g.userData.r = r; return g;
  };
  R.meas = (tk) => {
    const big = tk.q === "max";
    if (tk.v === "cube") {
      const U = P0 ? 0.58 : 0.85, x0 = -(tk.n * U) / 2, yP = midY + (P0 ? 0.7 : 0.55), cs = U * 0.92;
      const p = pencil(tk.n * U, "#ffc93c"); place(p, x0, yP, FZ + p.userData.r + 0.05); pop(p, 0);
      const cubes = range(0, tk.n - 1).map((i) => { const m = new T.Mesh(K.geo("mcube" + cs, () => new T.BoxGeometry(cs, cs, cs)), K.m(i % 2 ? "#5fd3a5" : "#ff9ec7", { r: 0.55 })); const g = new T.Group(); m.position.y = cs / 2; g.add(m); place(g, x0 + (i + 0.5) * U, yP - 0.35 - cs, FZ + cs / 2 + 0.03); pop(g, i + 1); return g; });
      bword("Харандаа хэдэн шоо урт вэ?", P0 ? 5.6 : 7.0, 0.7, 0, IN.y1 - 0.4, "#7a3f14");
      cubes.forEach((g, i) => X.tag(g, "Шоо " + (i + 1), () => { K.bounce(g, 0.25); say(nw(i + 1), 1); }));
      const C = numCh(tk.ch, tk.n, (b) => { G.ok(LBL.meas(tk), tk.n + " шоо", 1.9, b); say(`Харандаа ${at(tk.n)} шоо урт.`); cubes.forEach((g, i) => K.later(0.4 + i * 0.12, () => K.bounce(g, 0.25))); });
      const q = "Харандаа хэдэн шоо урт вэ? Шоонуудыг тоолоорой.";
      return { say: () => q, cue: () => q, keys: () => C.objs, solve: C.solve, hint(n) { if (n === 1) { X.note("💡 Харандааны доорх шоог зүүнээс нь тоолоорой"); cubes.forEach((g, i) => K.later(i * 0.4, () => K.bounce(g, 0.2))); } else C.show(); } };
    }
    const wq = MEASQ[tk.v][big ? 0 : 1];
    bword(`Аль нь ${wq} вэ?`, P0 ? 4.6 : 5.2, 0.85, 0, IN.y1 - 0.5, "#7a3f14");
    let objs = [], okSay = "";
    if (tk.v === "len") {
      const U = P0 ? 0.55 : 0.85, n = tk.vals.length, gapY = P0 ? 0.85 : 0.82, y0 = IN.y0 + (P0 ? 1.1 : 0.35), want = big ? Math.max(...tk.vals) : Math.min(...tk.vals), cols = ["#ff6b6b", "#4c9bff", "#3fdc8a"];
      objs = tk.vals.map((v, i) => { const p = pencil(v * U, cols[i]); place(p, IN.x0 + 0.3, y0 + (n - 1 - i) * gapY, FZ + p.userData.r + 0.05); pop(p, i); Object.assign(p.userData, { ok: v === want, nm: "Харандаа " + (i + 1) }); return p; });
      okSay = big ? "Тийм! Энэ харандаа хамгийн урт." : "Тийм! Энэ харандаа хамгийн богино.";
    } else if (tk.v === "tall") {
      const n = tk.vals.length, want = big ? Math.max(...tk.vals) : Math.min(...tk.vals), pos = K.rowPos(n, 1.1, P0 ? 0.7 : 1.5, { z: P0 ? 0.6 : 0.5, cols: 3 }), hs = (v) => (P0 ? 0.7 + v * 0.55 : 0.6 + v * 0.48);
      objs = tk.vals.map((v, i) => { const g = new T.Group(), m = K.own(K.toyCol(i + 1), { r: 0.6, vc: true }), h = hs(v), bd = new T.Mesh(K.toyGeo(0.95, h, 0.95, 0.14), m); bd.castShadow = true; g.add(bd);
        const rf = new T.Mesh(K.geo("roof", () => new T.ConeGeometry(0.72, 0.6, 4).rotateY(Math.PI / 4)), K.m("#ff7b8a", { r: 0.7, flat: true })); rf.position.y = h + 0.3; g.add(rf);
        const dr = new T.Mesh(K.geo("tdoor", () => new T.BoxGeometry(0.32, 0.45, 0.04)), K.m("#8a5a2b", { r: 0.7 })); dr.position.set(0, 0.23, 0.48); g.add(dr);
        g.userData.m = m; place(g, ...pos[i]); pop(g, i); Object.assign(g.userData, { ok: v === want, nm: "Цамхаг " + (i + 1) }); return g; });
      okSay = big ? "Тийм! Энэ цамхаг хамгийн өндөр." : "Тийм! Энэ цамхаг хамгийн намхан.";
    } else { // жинлүүр: хүнд тал нь доошилно
      const [i0, i1] = tk.items, hv = WT[i0][2] > WT[i1][2] ? 0 : 1, want = big ? hv : 1 - hv, BL = P0 ? 3.4 : 4.4, PH = P0 ? 2.1 : 2.3, DROP = 1.15, z = P0 ? 0.6 : 0.5;
      const sg = new T.Group(); place(sg, 0, 0, z);
      sg.add(X.cyl(0.7, 0.85, 0.22, PAL.wood2)); const post = X.cyl(0.11, 0.13, PH, PAL.wood); sg.add(post);
      const beam = new T.Group(); beam.position.y = PH; sg.add(beam); const bm = X.box(BL, 0.16, 0.22, PAL.wood2); bm.position.y = -0.08; beam.add(bm);
      const knob = X.sphere(0.16, K.m(PAL.gold, { r: 0.3 })); beam.add(knob);
      const pans = [0, 1].map((k) => { const p = new T.Group(), m = K.own(k ? "#ffe6ef" : "#dff3ff", { r: 0.5 }); sg.add(p);
        p.add(X.cyl(0.025, 0.025, DROP, "#7a6a88")); const dish = X.cyl(0.78, 0.56, 0.12, m); p.add(dish);
        const t = tok(WT[tk.items[k]][0], 1.0, K.toyCol(k + 1)); t.position.set(0, 0.12, 0); p.add(t);
        p.userData.m = m; Object.assign(p.userData, { ok: k === want, nm: WT[tk.items[k]][1] }); return p; });
      const setA = (th) => { beam.rotation.z = th; pans.forEach((p, k) => { const s = k ? 1 : -1; p.position.set(s * BL / 2 * Math.cos(th), PH + s * BL / 2 * Math.sin(th) - DROP, 0); }); };
      setA(0); const th1 = hv === 0 ? 0.24 : -0.24; K.later(0.9, () => { K.tween(1.0, (q) => setA(th1 * K.back(q))); tone([[300, 0.2, "triangle", 0.08]]); });
      objs = pans; okSay = `${cap(WT[tk.items[want]][1])} ${wq}. ${big ? "Хүнд тал нь доошилдог." : "Хөнгөн тал нь дээшилдэг."}`;
      sg.userData.q = `${cap(WT[i0][1])}, ${WT[i1][1]} хоёрын аль нь ${wq} вэ?`;
      objs.sg = sg;
    }
    const C = choose(objs, (o) => { G.ok(LBL.meas(tk), wq, 1.9, o); say(okSay); }, tk.v === "wt" ? "Жинлүүрийг хараарай: аль таваг нь доошилсон бэ? 🙂" : "Эхнээс нь тэгшилж харьцуулаарай 🙂");
    const q = tk.v === "wt" ? objs.sg.userData.q : `Аль нь ${wq} вэ?`;
    return { say: () => q, cue: () => q, keys: () => objs, solve: C.solve,
      hint(n) { if (n === 1) X.note(tk.v === "wt" ? "💡 Жинлүүрийн доошилсон таваг дээрх нь хүнд, дээшилсэн нь хөнгөн" : "💡 Үзүүрүүдийг нь харьцуулаарай — аль нь хамгийн хол (өндөр) хүрч байна вэ?"); else C.show(); } };
  };

  R.story = (tk) => {
    const st = STY[tk.op][tk.t], [e] = OBJ[tk.o], ans = ANS.story(tk), text = fillS(st.s, tk.a, tk.b, tk.o, false), spoken = fillS(st.s, tk.a, tk.b, tk.o, true);
    const cw = IN.x1 - IN.x0, chh = IN.y1 - IN.y0;
    const card = bcard(cw, chh, (c, W, H) => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#fffdf5"); g.addColorStop(1, "#fbf1db"); c.fillStyle = g; K.rr(c, 0, 0, W, H, H * 0.06); c.fill();
      const words = text.split(" "), maxL = P0 ? 5 : 3; let px = H * (P0 ? 0.075 : 0.12), lines;
      const wrap = () => { c.font = `800 ${px}px ${FONT}`; const out = [[]]; let w = 0; const sp = c.measureText(" ").width; words.forEach((wd) => { const ww = c.measureText(wd).width; if (out[out.length - 1].length && w + sp + ww > W * 0.92) { out.push([]); w = 0; } const ln = out[out.length - 1]; w += (ln.length ? sp : 0) + ww; ln.push(wd); }); return out; };
      lines = wrap(); while (lines.length > maxL && px > H * 0.045) { px *= 0.92; lines = wrap(); }
      c.textBaseline = "middle"; c.textAlign = "left"; const lh = px * 1.3, sp = c.measureText(" ").width;
      lines.forEach((ln, i) => { const tw = ln.reduce((a, wd) => a + c.measureText(wd).width, 0) + sp * (ln.length - 1); let x = W / 2 - tw / 2;
        ln.forEach((wd) => { c.fillStyle = /\d/.test(wd) ? "#e11d48" : "#3b2f4a"; c.fillText(wd, x, H * 0.05 + px * 0.7 + i * lh); x += c.measureText(wd).width + sp; }); });
      const top = H * 0.05 + lines.length * lh + px * 0.2, ph = H - top - H * 0.04;
      if (tk.op === "+") { const mx = Math.min(...[tk.a, tk.b].map((n) => { const cl = n <= 5 ? n : 5; return Math.min(W * 0.42 * 0.94 / cl, ph * 0.9 / Math.ceil(n / cl)); })); drawGroup(c, W * 0.03, top, W * 0.42, ph, tk.a, e, 0, mx); K.txt(c, "+", W / 2, top + ph / 2, ph * 0.5, "#7a3f14"); drawGroup(c, W * 0.55, top, W * 0.42, ph, tk.b, e, 0, mx); }
      else drawGroup(c, W * 0.05, top, W * 0.9, ph, tk.a, e, tk.b, ph * 0.6);
    }, 0, midY, 150);
    X.tag(card, "Түүх", () => say(spoken));
    const C = numCh(tk.ch, ans, (b) => { G.ok(LBL.story(tk), String(ans), 2.0, b); say(`${cap(nw(tk.a))} ${tk.op === "+" ? "нэмэх" : "хасах"} ${nw(tk.b)} тэнцүү ${nw(ans)}. ${cap(at(ans))} ${OBJ[tk.o][1]}.`); });
    return { say: () => spoken, cue: () => text, keys: () => C.objs, solve: C.solve,
      hint(n) { if (n === 1) { X.note(tk.op === "+" ? `💡 Нэмэгдсэн байна: ${tk.a} + ${tk.b}` : `💡 Хорогдсон байна: ${tk.a} − ${tk.b}`); say(`${cap(nw(tk.a))} ${tk.op === "+" ? "нэмэх" : "хасах"} ${nw(tk.b)}.`); } else C.show(); } };
  };

  /* ---------- M — game()-ийн гэрээ ---------- */
  const M = {
    key: "num." + mode, levels: D.levels, path, heroS: P0 ? 1.25 : 1.45,
    lvName: (n) => n + "-р үе · " + D.lv[n - 1],
    title: D.title, goal: D.goal, steps: D.steps, theory: D.theory,
    gen: (lv) => genOf(mode, lv),
    check: (tk, lv) => (chk.obj(tk) && kindsOf(mode, lv).includes(tk.k) && V[tk.k] ? V[tk.k](tk) : null),
    label: (tk) => (LBL[tk.k] ? LBL[tk.k](tk) : "—"),
    build(tk) {
      cur = null; G.pony.g.scale.setScalar(M.heroS || 1);
      cur = R[tk.k](tk); G.pony.look([0, midY, FZ + 1.5]);
      K.later(0.8, () => { const s = cur?.say?.(); if (s) say(s); });
    },
    say: () => (cur ? cur.say() : ""),
    cue: () => (cur ? (cur.cue || cur.say)() : ""),
    hint: (n) => cur?.hint(n),
    autoHint: () => (cur?.auto ? cur.auto() : cur?.hint(2)),
    solve: () => cur?.solve(),
    solveStep: () => (cur?.step || cur?.solve)?.(),
    keys: () => (cur ? cur.keys() : []),
    snap: () => (cur?.snap ? cur.snap() : null),
    load: (st) => cur?.load?.(st),
    dispose() { faceM.forEach((m) => { m.map?.dispose(); m.dispose(); }); faceM.clear(); cur = null; },
  };
  G = game(X, K, M);
  return G.inst;
}

/* ======================= бүртгэл ======================= */
L.sim("num", (X, mode, sub) => make(X, MODES[mode] ? mode : "count", kit(X)));
})();
