/* surgalt.mn — лабораторийн хөдөлгүүр «bim» (архитектур, барилгын инженерчлэл — их сургууль).
   info  — BIM мэдээлэл, тоо хэмжээ: IFC ангитай элементүүдээс бүрдсэн 2–3 давхар оффисын барилга; шинж чанарын самбар (Pset),
           IFC анги ба түвшний шүүлтүүр, давхраар задалсан харагдац, тоо хэмжээний хүснэгт (QTO), төсөв, гал/дулааны нормын шалгалт.
   clash — Мөргөлдөөн илрүүлэх: коридорын таазны бүсийн бүтэц + инженерийн шугам (агаарын суваг, ус, бохир, кабелийн тавиур);
           OBB/SAT огтлолцлын тест (hard / clearance), мөргөлдөөний жагсаалт, давталтын график.
   seq   — 4D барилгажилт: 17 ажлын жагсаалт (FS/SS), CPM (эрт/хожуу хугацаа, нөөц, критик зам), Гант график, цамхаг кран, S-муруй.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; загварын координат метрээр, масштаб S-ээр дм болгоно. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const nf = (v, d) => { if (v == null || !isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
// мянгатаар бүлэглэсэн тоо: 1 234 567
const sp = (v, d = 0) => { if (v == null || !isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d).split("."); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " "); return (v < 0 ? "−" : "") + s.join("."); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mm = (m) => String(Math.round(m * 1000));
const lvTxt = (y) => Math.abs(y) < 1e-6 ? "±0.000" : (y > 0 ? "+" : "−") + Math.abs(y).toFixed(3);
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
function fitTx(c, s, x, y, maxW, o = {}) { const sz = o.s || 15; c.font = `${o.w || 600} ${sz}px ${o.m ? MONO : FN}`; const w = c.measureText(String(s)).width; tx(c, s, x, y, w > maxW ? Object.assign({}, o, { s: Math.max(7, sz * maxW / w) }) : o); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
function hash32(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// IFC GlobalId — 128 бит → 22 тэмдэгт (IFC-ийн base64 цагаан толгой); түлхүүрээс тогтмол утга
const B64 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$";
const guid = (key) => { const r = rng(hash32("surgalt-bim:" + key)); let s = B64[Math.floor(r() * 4)]; for (let i = 1; i < 22; i++) s += B64[Math.floor(r() * 64)]; return s; };
// mergeBoxes([[cx,cy,cz,w,h,d],…]) — олон хайрцгийг нэг BufferGeometry болгоно (нэг элемент = нэг draw call)
let UB = null;
function mergeBoxes(list) {
  if (!UB) { const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(); UB = { p: Float32Array.from(g.attributes.position.array), n: Float32Array.from(g.attributes.normal.array) }; g.dispose(); }
  const n = list.length, P = new Float32Array(n * 108), N = new Float32Array(n * 108);
  for (let i = 0; i < n; i++) { const b = list[i]; for (let j = 0; j < 108; j += 3) { const o = i * 108 + j; P[o] = b[0] + UB.p[j] * b[3]; P[o + 1] = b[1] + UB.p[j + 1] * b[4]; P[o + 2] = b[2] + UB.p[j + 2] * b[5]; N[o] = UB.n[j]; N[o + 1] = UB.n[j + 1]; N[o + 2] = UB.n[j + 2]; } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
// kill(obj) — объектыг үзэгдлээс авч геометрийг чөлөөлнө. Элементийн материал бүгд дундын сан (pool) тул энд биш, туршилтын dispose()-д чөлөөлнө
// (ашиглагдаж буй материалыг dispose хийвэл шэйдер дахин хөрвүүлэгдэж, загвар дахин барихад саатал үүсдэг).
function kill(o) { if (!o) return; o.traverse((m) => { m.geometry?.dispose?.(); }); o.parent?.remove(o); }
const freeMats = (list) => { for (const m of list) try { m?.map?.dispose?.(); m?.dispose?.(); } catch {} };
function ctex(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
const UPV = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 цилиндрийг a → b хооронд байрлуулна
// setVis(obj, v) — бүлэг ба доторх бүх объектын харагдацыг солино (lab.js-ийн hit() зөвхөн mesh-ийн visible-ийг шалгадаг)
function setVis(o, v) { o.traverse((m) => { m.visible = v; }); }
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.y = len; m.quaternion.setFromUnitVectors(UPV, _d.divideScalar(len)); }

/* ======================= барилгын BIM загвар (метр) ======================= */
// Тэнхлэг: 1–4 (x = 0, 6, 12, 18 м), А–В (z = 0, 5.4, 10.8 м; А — урд фасад). Давхрын өндөр 3.3 м, хавтан 200 мм.
const H = 3.3, TS = 0.2, GX = [0, 6, 12, 18], GZ = [0, 5.4, 10.8], XN = ["1", "2", "3", "4"], ZN = ["А", "Б", "В"];
const FRAME = {
  rc: { n: "Цутгамал төмөр бетон", c: 0.4, dn: 0.3, steel: 0, prot: 0 },
  st: { n: "Ган каркас, хамгаалалтгүй", c: 0.24, dn: 0.4, steel: 1, prot: 0 },
  stp: { n: "Ган каркас + галаас хамгаалах хавтан", c: 0.29, dn: 0.425, steel: 1, prot: 1 },
};
const WALL = {
  b380: { n: "Тоосго 380 + эрдэс хөвөн 150", t: 0.55, pr: 310, fire: 240, L: [["Шавардлага (дотор)", 0.02, 0.81], ["Бүрэн биет тоосго, ЦЭ зуурмаг", 0.38, 0.81], ["Эрдэс хөвөн хавтан", 0.15, 0.045], ["Нимгэн шавардлага (фасад)", 0.008, 0.93]] },
  b510: { n: "Тоосго 510, дулаалгагүй", t: 0.55, pr: 262, fire: 330, L: [["Шавардлага (дотор)", 0.02, 0.81], ["Бүрэн биет тоосго, ЦЭ зуурмаг", 0.51, 0.81], ["Шавардлага (фасад)", 0.02, 0.93]] },
  aac: { n: "Хийт бетон блок D500 400 + эрдэс хөвөн 100", t: 0.53, pr: 268, fire: 240, L: [["Шавардлага (дотор)", 0.02, 0.81], ["Хийт бетон блок D500", 0.4, 0.147], ["Эрдэс хөвөн хавтан", 0.1, 0.045], ["Нимгэн шавардлага (фасад)", 0.008, 0.93]] },
};
const RSI = 0.115, RSE = 0.043;
const Rwall = (w) => RSI + RSE + w.L.reduce((s, l) => s + l[1] / l[2], 0);
const ROOF_L = [["ТБ хавтан", 0.2, 2.04], ["Эрдэс хөвөн хавтан (дээвэр)", 0.18, 0.042], ["Цементэн цутгалга", 0.05, 0.93], ["Битум-полимер мембран, 2 үе", 0.008, 0.17]];
const R_ROOF = RSI + RSE + ROOF_L.reduce((s, l) => s + l[1] / l[2], 0), R_WIN = 0.72;
const GSOP = (20 + 9) * 240; // Улаанбаатар: tв = 20 °C, халаалтын улирал ≈ 240 хоног, дундаж ≈ −9 °C
const RREQ = { wall: 0.0003 * GSOP + 1.2, roof: 0.0004 * GSOP + 1.6, win: 0.00005 * GSOP + 0.2 };
// Галд тэсвэрлэх хязгаарын шаардлага (минут), галд тэсвэрлэх зэрэг I–III (СНиП 21-01-97* хүснэгт 4-тэй дүйцэхүйц)
const FREQ = { 1: { lb: 120, fl: 60, ew: 30, sw: 120, st: 60, rf: 30, dr: 30 }, 2: { lb: 90, fl: 45, ew: 15, sw: 90, st: 60, rf: 15, dr: 30 }, 3: { lb: 45, fl: 45, ew: 15, sw: 60, st: 45, rf: 15, dr: 30 } };
const FPRE = { lb: "R", fl: "REI", ew: "E", sw: "REI", st: "R", rf: "RE", dr: "EI" };
const FROLE = { lb: "даацын элемент", fl: "давхар хоорондын хавтан", ew: "гадна даацгүй хана", sw: "шатны хонгилын хана", st: "шатны гарам, талбай", rf: "дээврийн хавтан", dr: "шатны хонгилын хаалга" };
// Жишиг нэгж үнэ (мян.₮), 2025, Улаанбаатар — сургалтын зориулалттай
const CONC = { "C20/25": 285, "C25/30": 310, "C30/37": 345 };
const PLACE = { ftg: 160, fbeam: 230, gslab: 120, col: 520, beam: 460, slab: 300, stair: 650 }; // хэв, цутгалт, арчилгаа
const RHO = { ftg: 85, fbeam: 120, gslab: 45, col: 190, beam: 165, slab: 105, stair: 115 };      // арматур, кг/м³
const SEIS = { 7: 0.88, 8: 1.0, 9: 1.18 };
const P_REBAR = 4300, P_STEEL = 7800, P_BOARD = 145, P_SWALL = 125, P_PWALL = 78, P_WIN = 650, P_ROOF = 185, P_PARA = 140;
const P_DOOR = { ent: 3800, fire: 1650, int: 680 }, MK = { oh: 0.12, pf: 0.08, vat: 0.1 }, KGM = { col: 83.2, beam: 66.3 };

function bldSpec(N, fk, wk) {
  const F = FRAME[fk] || FRAME.rc, W = WALL[wk] || WALL.b380, c2 = F.c / 2, t = W.t, ed = t / 2, E = (k) => k * H, els = [], cnt = {};
  const lv = [{ n: "Суурь", y: -1.6 }];
  for (let k = 0; k < N; k++) lv.push({ n: `${k + 1}-р давхар`, y: E(k) });
  lv.push({ n: "Дээвэр", y: E(N) });
  const bx = (x0, y0, z0, x1, y1, z1) => [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)];
  const V = (bs) => bs.reduce((s, b) => s + (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]), 0);
  const mkBX = (ax, g) => (a0, a1, y0, y1, d0, d1) => ax ? bx(a0, y0, g + d0, a1, y1, g + d1) : bx(g + d0, y0, a0, g + d1, y1, a1);
  const add = (e) => { cnt[e.typ] = (cnt[e.typ] || 0) + 1; e.tag = `${e.typ}.${String(cnt[e.typ]).padStart(2, "0")}`; e.i = els.length; els.push(e); return e; };
  const frMat = F.steel ? (F.prot ? "Ган S355 + кальцийн силикат хавтан 25 мм" : "Ган S355, зэврэлтээс хамгаалах будаг") : "Бетон {C}, арматур A500C";
  // — суурь (тусгаар суурь + тулгуур), суурийн дам нуруу —
  GX.forEach((x, xi) => GZ.forEach((z, zi) => {
    const b = [bx(x - 1.1, -1.6, z - 1.1, x + 1.1, -1.0, z + 1.1), bx(x - 0.25, -1.0, z - 0.25, x + 0.25, -0.15, z + 0.25)];
    add({ key: `F${xi}${zi}`, cls: "IfcFooting", pt: "PAD_FOOTING", kind: "ftg", typ: "Ф1", typName: "Тусгаар суурь 2200×2200", name: `Тусгаар суурь Ф1 · ${XN[xi]}/${ZN[zi]}`, lvl: 0, parts: [{ k: "ftg", b }],
      dims: "2200×2200×600 + тулгуур 500×500×850", mat: "Бетон {C}, арматур A500C", vol: V(b), area: 4.84, lb: 1, ext: 0, grow: "y" });
  }));
  const gbeam = (xa, za, xb, zb, where) => {
    const ax = za === zb, b = [ax ? bx(xa + 0.25, -0.65, za - 0.2, xb - 0.25, -0.15, za + 0.2) : bx(xa - 0.2, -0.65, za + 0.25, xa + 0.2, -0.15, zb - 0.25)], len = (ax ? xb - xa : zb - za) - 0.5;
    add({ key: `FB${xa}-${za}-${xb}-${zb}`, cls: "IfcFooting", pt: "FOOTING_BEAM", kind: "fbeam", typ: "ФБ1", typName: "Суурийн дам нуруу 400×500", name: `Суурийн дам нуруу ФБ1 · ${where}`, lvl: 0, parts: [{ k: "ftg", b }],
      dims: `400×500, L = ${mm(len)}`, mat: "Бетон {C}, арматур A500C", vol: V(b), len, lb: 1, ext: 0, grow: ax ? "x" : "z" });
  };
  for (let i = 0; i < 3; i++) { gbeam(GX[i], 0, GX[i + 1], 0, `тэнхлэг А, ${XN[i]}–${XN[i + 1]}`); gbeam(GX[i], 10.8, GX[i + 1], 10.8, `тэнхлэг В, ${XN[i]}–${XN[i + 1]}`); }
  for (let j = 0; j < 2; j++) { gbeam(0, GZ[j], 0, GZ[j + 1], `тэнхлэг 1, ${ZN[j]}–${ZN[j + 1]}`); gbeam(18, GZ[j], 18, GZ[j + 1], `тэнхлэг 4, ${ZN[j]}–${ZN[j + 1]}`); }
  // — шалны хавтан (газар дээр) —
  { const b = [bx(-ed, -0.15, -ed, 18 + ed, 0, 10.8 + ed)], A = (18 + 2 * ed) * (10.8 + 2 * ed);
    add({ key: "GS", cls: "IfcSlab", pt: "BASESLAB", kind: "gslab", typ: "ПШ1", typName: "Шалны хавтан 150", name: "Шалны хавтан ПШ1 (хөрсөн дээр) · ±0.000", lvl: 1, parts: [{ k: "slab", b }],
      dims: `${mm(18 + 2 * ed)}×${mm(10.8 + 2 * ed)}×150`, mat: "Бетон {C}, тор арматур A500C, хайрган дэр 150", vol: A * 0.15, area: A, lb: 1, ext: 0, grow: "x" }); }
  // — багана —
  for (let k = 0; k < N; k++) GX.forEach((x, xi) => GZ.forEach((z, zi) => {
    const y0 = E(k), y1 = E(k + 1) - TS, h = y1 - y0; let b, pk;
    if (!F.steel) { pk = "conc"; b = [bx(x - 0.2, y0, z - 0.2, x + 0.2, y1, z + 0.2)]; }
    else if (!F.prot) { pk = "steel"; b = [bx(x - 0.12, y0, z - 0.12, x + 0.12, y1, z - 0.103), bx(x - 0.12, y0, z + 0.103, x + 0.12, y1, z + 0.12), bx(x - 0.005, y0, z - 0.103, x + 0.005, y1, z + 0.103)]; }
    else { pk = "board"; b = [bx(x - 0.145, y0, z - 0.145, x + 0.145, y1, z + 0.145)]; }
    add({ key: `C${k}${xi}${zi}`, cls: "IfcColumn", pt: "COLUMN", kind: "col", typ: "К1", typName: F.steel ? "HEB 240" : "ТБ 400×400", name: `Багана К1 · ${XN[xi]}/${ZN[zi]} · ${k + 1}-р давхар`, lvl: k + 1, st: k, parts: [{ k: pk, b }],
      dims: F.steel ? `HEB 240 (240×240), L = ${mm(h)}${F.prot ? ", бүрээс 290×290" : ""}` : `400×400, L = ${mm(h)}`, mat: frMat, len: h,
      vol: F.steel ? KGM.col * h / 7850 : V(b), steelKg: F.steel ? KGM.col * h : 0, board: F.prot ? 4 * 0.29 * h : 0, fire: F.steel ? (F.prot ? 120 : 15) : 150, fp: "R", role: "lb", lb: 1, ext: 0, grow: "y" });
  }));
  // — дам нуруу (хавтан бүрийн доор; хавтантайгаа нэг түвшинд) —
  for (let j = 1; j <= N; j++) {
    const yT = E(j) - TS, yB = yT - F.dn, li = j + 1;
    const beam = (xa, za, xb, zb, where) => {
      const ax = za === zb, u0 = (ax ? xa : za) + c2, u1 = (ax ? xb : zb) - c2, len = u1 - u0, BX = mkBX(ax, ax ? za : xa); let b, pk;
      if (!F.steel) { pk = "conc"; b = [BX(u0, u1, yB, yT, -0.15, 0.15)]; }
      else if (!F.prot) { pk = "steel"; b = [BX(u0, u1, yT - 0.0135, yT, -0.09, 0.09), BX(u0, u1, yB, yB + 0.0135, -0.09, 0.09), BX(u0, u1, yB + 0.0135, yT - 0.0135, -0.0043, 0.0043)]; }
      else { pk = "board"; b = [BX(u0, u1, yB, yT, -0.115, 0.115)]; }
      add({ key: `B${j}${ax ? "x" : "z"}${xa}-${za}`, cls: "IfcBeam", pt: "BEAM", kind: "beam", typ: "Д1", typName: F.steel ? "IPE 400" : "ТБ 300×500", name: `Дам нуруу Д1 · ${where} · ${lvTxt(E(j))}`, lvl: li, parts: [{ k: pk, b }],
        dims: F.steel ? `IPE 400 (400×180), L = ${mm(len)}` : `300×500 (хавтангийн доор 300×300), L = ${mm(len)}`, mat: frMat, len,
        vol: F.steel ? KGM.beam * len / 7850 : V(b), steelKg: F.steel ? KGM.beam * len : 0, board: F.prot ? (2 * 0.425 + 0.23) * len : 0, fire: F.steel ? (F.prot ? 120 : 15) : 120, fp: "R", role: "lb", lb: 1, ext: 0, grow: ax ? "x" : "z" });
    };
    for (let zi = 0; zi < 3; zi++) for (let xi = 0; xi < 3; xi++) beam(GX[xi], GZ[zi], GX[xi + 1], GZ[zi], `тэнхлэг ${ZN[zi]}, ${XN[xi]}–${XN[xi + 1]}`);
    for (let xi = 0; xi < 4; xi++) for (let zi = 0; zi < 2; zi++) beam(GX[xi], GZ[zi], GX[xi], GZ[zi + 1], `тэнхлэг ${XN[xi]}, ${ZN[zi]}–${ZN[zi + 1]}`);
    // хавтан (шатны нүхтэй; дээврийн хавтан — нүхгүй)
    const yb = E(j) - TS, yt = E(j), roof = j === N;
    const b = roof ? [bx(-ed, yb, -ed, 18 + ed, yt, 10.8 + ed)] : [bx(-ed, yb, -ed, 18 + ed, yt, 5.55), bx(-ed, yb, 10.5, 18 + ed, yt, 10.8 + ed), bx(-ed, yb, 5.55, 1.4, yt, 10.5), bx(5.85, yb, 5.55, 18 + ed, yt, 10.5)];
    const A = V(b) / TS;
    add({ key: `S${j}`, cls: "IfcSlab", pt: roof ? "ROOF" : "FLOOR", kind: roof ? "rslab" : "slab", typ: roof ? "ПД1" : "П1", typName: "ТБ хавтан 200", name: `${roof ? "Дээврийн хавтан ПД1" : "Давхар хоорондын хавтан П1"} · ${lvTxt(E(j))}`, lvl: li, parts: [{ k: "slab", b }],
      dims: `${mm(18 + 2 * ed)}×${mm(10.8 + 2 * ed)}×200${roof ? "" : ", шатны нүх 4450×4950"}`, mat: "Бетон {C}, арматур A500C", vol: A * TS, area: A, fire: 180, fp: "REI", role: roof ? "rf" : "fl", lb: 1, ext: 0, grow: "x" });
  }
  // — нүх (цонх, хаалга) —
  const win = (k, ax, g, o, where) => {
    const BX = mkBX(ax, g), yb = E(k), y0 = yb + o.y0, y1 = yb + o.y1, l = o.c - o.w / 2, r = o.c + o.w / 2, f = 0.07, dd = 0.045;
    const fr = [BX(l, r, y1 - f, y1, -dd, dd), BX(l, r, y0, y0 + f, -dd, dd), BX(l, l + f, y0 + f, y1 - f, -dd, dd), BX(r - f, r, y0 + f, y1 - f, -dd, dd), BX(o.c - f / 2, o.c + f / 2, y0 + f, y1 - f, -dd, dd)];
    const gl = [BX(l + f, o.c - f / 2, y0 + f, y1 - f, -0.012, 0.012), BX(o.c + f / 2, r - f, y0 + f, y1 - f, -0.012, 0.012)];
    add({ key: `O${k}${ax ? "x" : "z"}${g}-${o.c}`, cls: "IfcWindow", pt: "WINDOW", kind: "win", typ: "Ц1", typName: "ПВХ 1500×1500, 3 давхар шил", name: `Цонх Ц1 1500×1500 · ${where} · ${k + 1}-р давхар`, lvl: k + 1, st: k,
      parts: [{ k: "frame", b: fr }, { k: "glass", b: gl }], dims: `${mm(o.w)}×${mm(o.y1 - o.y0)}, доод ирмэг +${mm(o.y0)}`, mat: "ПВХ профиль 70 мм (5 камер), шил 4-16Ar-4-16Ar-4",
      area: o.w * (o.y1 - o.y0), w: o.w, h: o.y1 - o.y0, ext: 1, lb: 0, grow: "n" });
  };
  const door = (k, ax, g, o, tt, where) => {
    const BX = mkBX(ax, g), yb = E(k), y1 = yb + o.y1, l = o.c - o.w / 2, r = o.c + o.w / 2, f = 0.06, dd = Math.min(0.05, tt / 2 - 0.006), sub = o.door;
    const fr = [BX(l, l + f, yb, y1, -dd, dd), BX(r - f, r, yb, y1, -dd, dd), BX(l + f, r - f, y1 - f, y1, -dd, dd)];
    const parts = sub === "ent" ? [{ k: "alu", b: fr.concat([BX(o.c - 0.025, o.c + 0.025, yb, y1 - f, -0.02, 0.02)]) }, { k: "glass", b: [BX(l + f, o.c - 0.025, yb, y1 - f, -0.012, 0.012), BX(o.c + 0.025, r - f, yb, y1 - f, -0.012, 0.012)] }]
      : [{ k: sub === "fire" ? "alu" : "frame", b: fr }, { k: sub === "fire" ? "fdoor" : "door", b: [BX(l + f, r - f, yb, y1 - f, -0.022, 0.022)] }];
    const nm = { ent: ["Х1", "Орцны хаалга Х1 2000×2400 (хөнгөн цагаан, шил)", "Хөнгөн цагаан профиль, давхар шил"], fire: ["Х2", "Галд тэсвэртэй хаалга Х2 EI 30, 1000×2100", "Ган, эрдэс хөвөн дүүргэлт, битүүмжлэх тууз"], int: ["Х3", "Дотор хаалга Х3 1000×2100", "МДФ хавтан, мод хүрээ"] }[sub];
    add({ key: `D${k}${ax ? "x" : "z"}${g}-${o.c}`, cls: "IfcDoor", pt: "DOOR", kind: "door", sub, typ: nm[0], typName: nm[1], name: `${nm[1]} · ${where} · ${k + 1}-р давхар`, lvl: k + 1, st: k, parts,
      dims: `${mm(o.w)}×${mm(o.y1)}`, mat: nm[2], area: o.w * o.y1, w: o.w, h: o.y1, fire: sub === "fire" ? 30 : null, fp: "EI", role: sub === "fire" ? "dr" : null, ext: sub === "ent" ? 1 : 0, lb: 0, grow: "n" });
  };
  // — хана (нүхтэй) —
  const wall = (k, ax, g, u0, u1, ops, tt, kind, where) => {
    const BX = mkBX(ax, g), yb = E(k), yt = E(k + 1) - TS - F.dn, hw = yt - yb, d = tt / 2, b = []; let cur = u0;
    ops.sort((p, q) => p.c - q.c);
    for (const o of ops) { const l = o.c - o.w / 2, r = o.c + o.w / 2; if (l > cur + 1e-6) b.push(BX(cur, l, yb, yt, -d, d)); if (o.y0 > 1e-6) b.push(BX(l, r, yb, yb + o.y0, -d, d)); if (o.y1 < hw - 1e-6) b.push(BX(l, r, yb + o.y1, yt, -d, d)); cur = r; }
    if (u1 > cur + 1e-6) b.push(BX(cur, u1, yb, yt, -d, d));
    const len = u1 - u0, open = ops.reduce((s, o) => s + o.w * (Math.min(o.y1, hw) - o.y0), 0), area = len * hw - open;
    const M = { ewall: ["НС1", `Гадна хана НС1 (${W.n})`, W.n + ", шавардлагатай", W.fire, "ew"], swall: ["ВС1", "Шатны хонгилын хана ВС1 (тоосго 250)", "Бүрэн биет тоосго 250, хоёр талдаа шавардлага", 180, "sw"], pwall: ["ВС2", "Хуваах хана ВС2 (тоосго 120)", "Бүрэн биет тоосго 120, хоёр талдаа шавардлага", 150, null] }[kind];
    add({ key: `W${kind}${k}${ax ? "x" : "z"}${g}-${u0.toFixed(2)}`, cls: "IfcWall", pt: kind === "pwall" ? "PARTITIONING" : "SOLIDWALL", kind, typ: M[0], typName: M[1], name: `${M[1]} · ${where} · ${k + 1}-р давхар`, lvl: k + 1, st: k,
      parts: [{ k: kind === "ewall" ? "ewall" : "iwall", b }], dims: `L = ${mm(len)}, H = ${mm(hw)}, t = ${mm(tt)}; нүх ${ops.length} ш`, mat: M[2], vol: area * tt, area, len, fire: M[3], fp: "EI", role: M[4], lb: 0, ext: kind === "ewall" ? 1 : 0, grow: "y" });
    for (const o of ops) o.door ? door(k, ax, g, o, tt, where) : win(k, ax, g, o, where);
  };
  // — шат (хоёр гарамтай, завсрын талбайтай) —
  const stair = (k) => {
    const y = E(k), b = [];
    for (let i = 0; i < 10; i++) { const top = y + (i + 1) * 0.15; b.push(bx(1.4 + i * 0.3, Math.max(y, top - 0.32), 9.1, 1.7 + i * 0.3, top, 10.5)); }
    b.push(bx(4.4, y + 1.45, 5.55, 5.78, y + 1.65, 10.5));
    for (let i = 0; i < 10; i++) { const top = y + 1.65 + (i + 1) * 0.15; b.push(bx(4.1 - i * 0.3, top - 0.32, 5.55, 4.4 - i * 0.3, top, 6.95)); }
    add({ key: `ST${k}`, cls: "IfcStair", pt: "HALF_TURN_STAIR", kind: "stair", typ: "Ш1", typName: "ТБ шат, 2 гарам", name: `Шат Ш1 · ${k + 1}→${k + 2}-р давхар`, lvl: k + 1, st: k, parts: [{ k: "stair", b }],
      dims: "2 гарам × 11 өргөлт 150×300, гарамын өргөн 1400", mat: "Бетон {C}, арматур A500C", vol: V(b), fire: 60, fp: "R", role: "st", lb: 1, ext: 0, grow: "y" });
  };
  const WN = { o: 0.9, c: 2.4 }; // цонхны доод ба дээд ирмэг (давхрын шалнаас)
  for (let k = 0; k < N; k++) {
    for (let xi = 0; xi < 3; xi++) {
      const a = GX[xi], two = [{ c: a + 1.5, w: 1.5, y0: WN.o, y1: WN.c }, { c: a + 4.5, w: 1.5, y0: WN.o, y1: WN.c }];
      wall(k, true, 0, a + c2, GX[xi + 1] - c2, k === 0 && xi === 1 ? [{ c: 9, w: 2, y0: 0, y1: 2.4, door: "ent" }] : two, t, "ewall", `тэнхлэг А, ${XN[xi]}–${XN[xi + 1]}`);
      wall(k, true, 10.8, a + c2, GX[xi + 1] - c2, xi === 0 ? [{ c: 3, w: 1.5, y0: WN.o, y1: WN.c }] : [{ c: a + 1.5, w: 1.5, y0: WN.o, y1: WN.c }, { c: a + 4.5, w: 1.5, y0: WN.o, y1: WN.c }], t, "ewall", `тэнхлэг В, ${XN[xi]}–${XN[xi + 1]}`);
    }
    for (let zi = 0; zi < 2; zi++) {
      const a = GZ[zi];
      wall(k, false, 0, a + c2, GZ[zi + 1] - c2, [{ c: a + 2.7, w: 1.5, y0: WN.o, y1: WN.c }], t, "ewall", `тэнхлэг 1, ${ZN[zi]}–${ZN[zi + 1]}`);
      wall(k, false, 18, a + c2, GZ[zi + 1] - c2, [{ c: a + 2.7, w: 1.5, y0: WN.o, y1: WN.c }], t, "ewall", `тэнхлэг 4, ${ZN[zi]}–${ZN[zi + 1]}`);
    }
    wall(k, true, 5.4, c2, 6 - c2, [{ c: 0.85, w: 1, y0: 0, y1: 2.1, door: "fire" }], 0.25, "swall", "тэнхлэг Б, 1–2");
    wall(k, false, 6, 5.4 + c2, 10.8 - c2, [], 0.25, "swall", "тэнхлэг 2, Б–В");
    wall(k, false, 12, c2, 5.4 - c2, [{ c: 2.7, w: 1, y0: 0, y1: 2.1, door: "int" }], 0.12, "pwall", "тэнхлэг 3, А–Б");
    wall(k, false, 12, 5.4 + c2, 10.8 - c2, [], 0.12, "pwall", "тэнхлэг 3, Б–В");
    if (k < N - 1) stair(k);
  }
  // — дээвэр: парапет, бүрээс —
  const yR = E(N), pt = 0.25, ph = 0.9;
  [[bx(-ed, yR, -ed, 18 + ed, yR + ph, -ed + pt), "тэнхлэг А", 18 + 2 * ed], [bx(-ed, yR, 10.8 + ed - pt, 18 + ed, yR + ph, 10.8 + ed), "тэнхлэг В", 18 + 2 * ed],
    [bx(-ed, yR, -ed + pt, -ed + pt, yR + ph, 10.8 + ed - pt), "тэнхлэг 1", 10.8 + 2 * ed - 2 * pt], [bx(18 + ed - pt, yR, -ed + pt, 18 + ed, yR + ph, 10.8 + ed - pt), "тэнхлэг 4", 10.8 + 2 * ed - 2 * pt]].forEach(([b, where, len], i) =>
    add({ key: `PR${i}`, cls: "IfcWall", pt: "PARAPET", kind: "para", typ: "Пр1", typName: "Парапет 250×900", name: `Парапет Пр1 · ${where}`, lvl: N + 1, parts: [{ k: "para", b: [b] }],
      dims: `L = ${mm(len)}, H = 900, t = 250`, mat: "Бүрэн биет тоосго 250, цайрдсан төмөр таг", vol: len * ph * pt, area: len * ph, len, fire: null, ext: 1, lb: 0, grow: "y" }));
  { const b = bx(-ed + pt, yR, -ed + pt, 18 + ed - pt, yR + 0.28, 10.8 + ed - pt), A = (b[3] - b[0]) * (b[5] - b[2]);
    add({ key: "RF", cls: "IfcRoof", pt: "FLAT_ROOF", kind: "roof", typ: "Дв1", typName: "Хавтгай дээвэр, урвуу биш", name: "Дээврийн бүрээс Дв1 (хавтгай дээвэр)", lvl: N + 1, parts: [{ k: "roof", b: [b] }],
      dims: `${mm(b[3] - b[0])}×${mm(b[5] - b[2])}, зузаан 280`, mat: "Уурын хаалт, эрдэс хөвөн 180, цутгалга 50, битум-полимер мембран 2 үе", area: A, ext: 1, lb: 0, fire: null, grow: "x" }); }
  return { els, lv, N, ed, F, W, gfa: N * (18 + 2 * ed) * (10.8 + 2 * ed) };
}

// Элементийн өртөг (мян.₮); P = {conc, seis, wall}
function elCost(e, P) {
  const kk = e.kind === "rslab" ? "slab" : e.kind, ks = SEIS[P.seis] || 1;
  if (PLACE[kk] != null && !e.steelKg) {
    const cp = CONC[P.conc] || 310, up = cp + PLACE[kk], rebar = (e.vol || 0) * RHO[kk] * ks;
    return { qk: kk, u: "м³", q: e.vol || 0, up, rebar, steel: 0, cost: (e.vol || 0) * up + rebar / 1000 * P_REBAR, upTxt: `${sp(up)} мян.₮/м³ (бетон ${cp} + хэв, цутгалт ${PLACE[kk]}) + арматур ${sp(P_REBAR)} мян.₮/т` };
  }
  if (e.steelKg) { const cost = e.steelKg / 1000 * P_STEEL + (e.board || 0) * P_BOARD; return { qk: "steel", u: "т", q: e.steelKg / 1000, up: P_STEEL, rebar: 0, steel: e.steelKg, cost, upTxt: `ган ${sp(P_STEEL)} мян.₮/т${e.board ? ` + хавтан ${P_BOARD} мян.₮/м² × ${nf(e.board, 1)} м²` : ""}` }; }
  const pr = { ewall: (WALL[P.wall] || WALL.b380).pr, swall: P_SWALL, pwall: P_PWALL, para: P_PARA, win: P_WIN, roof: P_ROOF }[kk];
  if (pr != null) return { qk: kk, u: "м²", q: e.area || 0, up: pr, rebar: 0, steel: 0, cost: (e.area || 0) * pr, upTxt: `${sp(pr)} мян.₮/м²` };
  if (kk === "door") { const up = P_DOOR[e.sub] || 0; return { qk: "door", u: "ш", q: 1, up, rebar: 0, steel: 0, cost: up, upTxt: `${sp(up)} мян.₮/ш` }; }
  return { qk: kk, u: "", q: 0, up: 0, rebar: 0, steel: 0, cost: 0, upTxt: "—" };
}
const QN = { ftg: "Бетон {C} — тусгаар суурь Ф1", fbeam: "Бетон {C} — суурийн дам нуруу ФБ1", gslab: "Бетон {C} — шалны хавтан 150 мм", col: "Бетон {C} — багана", beam: "Бетон {C} — дам нуруу (хавтангийн доорх хэсэг)",
  slab: "Бетон {C} — давхар хоорондын ба дээврийн хавтан 200 мм", stair: "Бетон {C} — шат, завсрын талбай", rebar: "Арматур A500C (норм × k_сейсм)", steel: "Ган бүтээц S355: HEB 240, IPE 400", board: "Галаас хамгаалах хавтан 25 мм",
  ewall: "Гадна хана — {W}", swall: "Шатны хонгилын хана, тоосго 250", pwall: "Хуваах хана, тоосго 120", para: "Парапет, тоосго 250 + таг", win: "Цонх ПВХ, 3 давхар шил", door: "Хаалга (орцны, EI 30, дотор)", roof: "Дээврийн бүрээс: эрдэс хөвөн 180, цутгалга, мембран" };
const QO = ["ftg", "fbeam", "gslab", "col", "beam", "slab", "stair", "rebar", "steel", "board", "ewall", "swall", "pwall", "para", "win", "door", "roof"];
const QG = { ftg: "Суурь", fbeam: "Суурь", gslab: "Суурь", col: "Каркас", beam: "Каркас", stair: "Каркас", steel: "Каркас", board: "Каркас", slab: "Хавтан", ewall: "Хана", swall: "Хана", pwall: "Хана", para: "Хана", win: "Цонх", door: "Цонх", roof: "Дээвэр", rebar: "Арм." };
const QGC = { "Суурь": "#78716c", "Каркас": "#64748b", "Хавтан": "#94a3b8", "Хана": "#d97706", "Цонх": "#0ea5e9", "Дээвэр": "#334155", "Арм.": "#b91c1c" };
function quantities(spec, P) {
  const R = {}, G = { "Суурь": 0, "Каркас": 0, "Хавтан": 0, "Хана": 0, "Цонх": 0, "Дээвэр": 0, "Арм.": 0 };
  const put = (k, u, q, up, cost) => { const r = R[k] || (R[k] = { k, u, q: 0, up, cost: 0, n: 0 }); r.q += q; r.cost += cost; r.n++; G[QG[k]] += cost; };
  let rebar = 0, steel = 0, conc = 0, nWin = 0, winA = 0, nDoor = 0;
  for (const e of spec.els) {
    const c = elCost(e, P); e.c = c;
    if (c.qk === "steel") { put("steel", "т", c.q, P_STEEL, c.q * P_STEEL); if (e.board) put("board", "м²", e.board, P_BOARD, e.board * P_BOARD); steel += c.steel; }
    else if (c.u === "м³") { put(c.qk, "м³", c.q, c.up, c.q * c.up); conc += c.q; rebar += c.rebar; }
    else if (c.cost) { put(c.qk, c.u, c.q, c.up, c.cost); if (c.qk === "win") { nWin++; winA += c.q; } if (c.qk === "door") nDoor++; }
  }
  if (rebar) put("rebar", "т", rebar / 1000, P_REBAR, rebar / 1000 * P_REBAR);
  if (R.door) R.door.up = R.door.cost / Math.max(1, R.door.q);
  const direct = Object.values(R).reduce((s, r) => s + r.cost, 0), oh = direct * MK.oh, pf = (direct + oh) * MK.pf, vat = (direct + oh + pf) * MK.vat;
  return { R, G, rebar, steel, conc, nWin, winA, nDoor, direct, oh, pf, vat, total: direct + oh + pf + vat, gfa: spec.gfa };
}
const mkMats = (X) => ({
  ftg: X.mat("#85817a", { r: 0.9 }), conc: X.mat("#a7a49c", { r: 0.82 }), slab: X.mat("#b9b5ac", { r: 0.85 }), steel: X.mat("#3b6aa6", { m: 0.5, r: 0.42 }), board: X.mat("#ebe7df", { r: 0.95 }),
  ewall: X.mat("#dcc39b", { r: 0.92 }), iwall: X.mat("#f1ece3", { r: 0.92 }), para: X.mat("#c9ae84", { r: 0.92 }), frame: X.mat("#f8fafc", { r: 0.45 }), glass: X.mat("#79b4de", { op: 0.45, r: 0.06, m: 0.15 }),
  door: X.mat("#9a6a3e", { r: 0.6 }), fdoor: X.mat("#94a3b8", { r: 0.45, m: 0.4 }), alu: X.mat("#475569", { m: 0.6, r: 0.35 }), roof: X.mat("#3f4651", { r: 0.75 }), stair: X.mat("#cbc7bf", { r: 0.85 }),
});
// Элементийн 3D: хэсэг бүр нэг merged mesh; бүлгийн эх цэг — элементийн доод төв (өсөлт, задлалтад)
function elMesh(e, S, Xm, Ym, Zm, MT) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const p of e.parts) for (const b of p.b) { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); z0 = Math.min(z0, b[2]); x1 = Math.max(x1, b[3]); y1 = Math.max(y1, b[4]); z1 = Math.max(z1, b[5]); }
  const ax = (x0 + x1) / 2, az = (z0 + z1) / 2, g = new T.Group(); g.position.set(Xm(ax), Ym(y0), Zm(az));
  const meshes = e.parts.map((p) => {
    const m = new T.Mesh(mergeBoxes(p.b.map((b) => [((b[0] + b[3]) / 2 - ax) * S, ((b[1] + b[4]) / 2 - y0) * S, -((b[2] + b[5]) / 2 - az) * S, (b[3] - b[0]) * S, (b[4] - b[1]) * S, (b[5] - b[2]) * S])), MT[p.k]);
    m.castShadow = !MT[p.k].transparent; m.receiveShadow = true; g.add(m); return { m, k: p.k };
  });
  const top = new T.Object3D(); top.position.y = (y1 - y0) * S + 0.03; g.add(top);
  return { e, g, meshes, top, h: (y1 - y0) * S, sx: (x1 - x0) * S, sz: (z1 - z0) * S, cx: ax, cz: az, ty: y1 };
}
const ifcLine = (e, gid) => {
  const n = 1000 + e.i * 4, ex = e.cls === "IfcWindow" ? `,${(e.h || 0).toFixed(1)},${(e.w || 0).toFixed(1)},.WINDOW.,.DOUBLE_PANEL_VERTICAL.,$` : e.cls === "IfcDoor" ? `,${(e.h || 0).toFixed(1)},${(e.w || 0).toFixed(1)},.DOOR.,${e.sub === "ent" ? ".DOUBLE_DOOR_SINGLE_SWING." : ".SINGLE_SWING_LEFT."},$` : `,.${e.pt}.`;
  return `#${n}= ${e.cls.toUpperCase()}('${gid}',#5,'${e.typ}:${e.tag}',$,'${e.typName}',#${n + 1},#${n + 2},'${e.tag}'${ex});\n#${n + 3}= IFCRELCONTAINEDINSPATIALSTRUCTURE('${guid("rel" + e.key)}',#5,$,$,(#${n}),#${200 + e.lvl});`;
};

/* ======================= info — BIM мэдээлэл, тоо хэмжээ ======================= */
function INFO(X) {
  const S = 0.5, OX = -2.4, OZ = 0, BY = 0.14; // масштаб 1:20
  const Xm = (x) => OX + (x - 9) * S, Ym = (y) => BY + (y + 1.6) * S, Zm = (z) => OZ + (5.4 - z) * S;
  const MT = mkMats(X), GH = X.mat("#9aa8bb", { op: 0.1 }), HL = X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5, r: 0.5 }), HLG = X.mat("#fbbf24", { op: 0.6, e: "#f59e0b", ei: 0.5 }),
    FAIL = X.mat("#ef4444", { e: "#b91c1c", ei: 0.45, r: 0.6 }), FAILG = X.mat("#f87171", { op: 0.55, e: "#b91c1c", ei: 0.4 });
  // макетын тавцан, хөрс (−1.600 … −0.300, тунгалаг)
  X.add(X.rbox(10.9, BY, 6.9, 0.05, "#d6dde6", { r: 0.6 }), OX, 0, OZ);
  X.add(X.box(10.6, 1.3 * S, 6.6, X.mat("#c9b48c", { op: 0.2, r: 1 })), OX, BY, OZ);
  const mon = X.monitor({ w: 4.3, h: 2.7 }); X.add(mon.g, 5.45, 0, -0.95, -0.34); X.tag(mon.g, "Монитор — тоо хэмжээ ба төсвийн хүснэгт (QTO)");
  X.add(X.rbox(1.9, 0.07, 0.62, 0.03, "#e5e7eb", { r: 0.5 }), 5.0, 0, 1.15, -0.25); X.add(X.rbox(0.28, 0.08, 0.42, 0.06, "#e5e7eb", { r: 0.4 }), 6.5, 0, 1.0);
  const R0 = new T.Group(); X.g.add(R0);
  const lvG = [0, 1, 2, 3, 4].map(() => { const g = new T.Group(); R0.add(g); return g; });
  const lvA = lvG.map((g) => { const a = new T.Object3D(); g.add(a); return a; });
  const lvL = lvA.map((a) => X.label("", a));
  const selL = X.label("", [0, 0, 0], { cls: "hot" }); selL.show(false);
  let spec = null, M = [], sel = null, chk = false, Q = null, qtoDone = false, sig = "", nVis = 0;

  function build() {
    for (const o of M) kill(o.g); M = [];
    spec = bldSpec(+X.p.N || 3, X.p.frame, X.p.wall);
    for (const e of spec.els) {
      const o = elMesh(e, S, Xm, Ym, Zm, MT); o.tagName = `${e.cls} · ${e.name}`; o.pick = () => select(o);
      X.tag(o.g, o.tagName, o.pick); lvG[e.lvl].add(o.g); M.push(o);
    }
    lvA.forEach((a, i) => { const lv = spec.lv[i]; if (!lv) { lvL[i].show(false); return; } a.position.set(Xm(0) - 0.8, Ym(lv.y) + 0.12, Zm(-0.3)); /* зүүн талд — мониторыг халхлахгүй */ setL(lvL[i], `${lv.n} ${lvTxt(lv.y)}`); lvL[i].show(true); });
    sig = `${X.p.N}|${X.p.frame}|${X.p.wall}`;
    explode(); quant();
  }
  function quant() { Q = quantities(spec, X.p); X.bars(Object.entries(Q.G).map(([n, v]) => [n, +(v / 1000).toFixed(2), QGC[n]])); drawMon(); }
  const lvSel = () => { const v = String(X.p.fL); if (v === "all") return -1; if (v === "R") return spec.N + 1; const n = +v; return n <= spec.N ? n : 99; };
  const match = (e, ls = lvSel()) => (X.p.fT === "all" || e.cls === X.p.fT) && (ls < 0 || e.lvl === ls);
  function fireOf(e) {
    if (e.fire == null) return { txt: "—", ok: true };
    const v = `${e.fp || "R"} ${e.fire}`;
    if (!e.role) return { txt: `${v} (норм тогтоогоогүй)`, ok: true };
    const rq = FREQ[X.p.fdeg]?.[e.role] ?? 0, ok = e.fire >= rq;
    return { txt: `${v} · шаардлага ${FPRE[e.role]} ${rq} ${ok ? "✓" : "✗"}`, ok, rq, v };
  }
  function thermOf(e) {
    if (e.kind === "ewall") { const R = Rwall(spec.W); return { R, req: RREQ.wall, ok: R >= RREQ.wall }; }
    if (e.kind === "win") return { R: R_WIN, req: RREQ.win, ok: R_WIN >= RREQ.win };
    if (e.kind === "roof") return { R: R_ROOF, req: RREQ.roof, ok: R_ROOF >= RREQ.roof };
    return null;
  }
  const failOf = (e) => { if (!fireOf(e).ok) return true; const th = thermOf(e); return !!th && !th.ok; };
  function paint() {
    const ls = lvSel(); let n = 0;
    for (const o of M) {
      const mt = match(o.e, ls), bad = chk && mt && failOf(o.e); if (mt) n++;
      for (const q of o.meshes) { const gl = q.k === "glass", m = o === sel ? (gl ? HLG : HL) : !mt ? GH : bad ? (gl ? FAILG : FAIL) : MT[q.k]; if (q.m.material !== m) q.m.material = m; q.m.castShadow = mt && !gl; }
      if (mt) { o.g.userData.tag = o.tagName; o.g.userData.pick = o.pick; } else { delete o.g.userData.tag; delete o.g.userData.pick; }
    }
    nVis = n;
  }
  function select(o) {
    sel = o || null;
    if (sel) { selL.obj = sel.top; setL(selL, `${sel.e.tag} — ${sel.e.cls}`); selL.show(true); X.step(0); } else selL.show(false);
    paint(); ui();
  }
  function explode() { const f = clamp(+X.p.ex || 0, 0, 100) / 100; lvG.forEach((g, i) => { g.position.y = i * 1.3 * S * f; }); }
  function drawMon() {
    if (!Q) return;
    const c = mon.ctx, W = mon.W, q = Q, qq = (k) => q.R[k]?.q || 0, st = spec.F.steel;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, mon.H);
    c.fillStyle = "#1d4ed8"; c.fillRect(0, 0, W, 62);
    tx(c, "BIM · Тоо хэмжээ ба төсөв (QTO)", 22, 32, { s: 28, w: 800, c: "#fff" });
    tx(c, `IFC4 · ${spec.N} давхар · GFA ${nf(q.gfa, 0)} м²`, W - 20, 32, { s: 19, w: 700, c: "#dbeafe", a: "right" });
    tx(c, "Бүлэг", 26, 90, { s: 18, w: 700, c: "#94a3b8" }); tx(c, "Тоо хэмжээ", 660, 90, { s: 18, w: 700, c: "#94a3b8", a: "right" }); tx(c, "сая ₮", W - 26, 90, { s: 18, w: 700, c: "#94a3b8", a: "right" });
    const lines = [["Суурь (Ф, ФБ, шалны хавтан)", `${nf(qq("ftg") + qq("fbeam") + qq("gslab"), 1)} м³`, "Суурь"],
      [st ? "Каркас (ган) ба шат" : "Каркас: багана, дам нуруу, шат", st ? `${nf(qq("steel"), 1)} т + ${nf(qq("stair"), 1)} м³` : `${nf(qq("col") + qq("beam") + qq("stair"), 1)} м³`, "Каркас"],
      ["Хавтан 200 мм", `${nf(qq("slab"), 1)} м³`, "Хавтан"],
      ["Хана (гадна, дотор, парапет)", `${nf(qq("ewall") + qq("swall") + qq("pwall") + qq("para"), 0)} м²`, "Хана"],
      ["Цонх, хаалга", `${q.nWin} + ${q.nDoor} ш`, "Цонх"],
      ["Дээврийн бүрээс", `${nf(qq("roof"), 0)} м²`, "Дээвэр"],
      ["Арматур A500C", `${nf(q.rebar / 1000, 2)} т`, "Арм."]];
    const mx = Math.max(1, ...lines.map((l) => q.G[l[2]]));
    lines.forEach(([n, qt, g], i) => {
      const y = 134 + i * 44, v = q.G[g];
      c.fillStyle = i % 2 ? "#0f172a" : "#111c33"; c.fillRect(20, y - 21, W - 40, 42); c.fillStyle = QGC[g]; c.fillRect(20, y - 21, 8, 42);
      fitTx(c, n, 40, y, 410, { s: 21, w: 700, c: "#e2e8f0" }); fitTx(c, qt, 660, y, 200, { s: 20, c: "#cbd5e1", a: "right", m: 1 });
      c.fillStyle = QGC[g] + "aa"; c.fillRect(690, y - 9, 190 * v / mx, 18); tx(c, nf(v / 1000, 1), W - 26, y, { s: 21, w: 700, c: "#fff", a: "right", m: 1 });
    });
    let y = 134 + 7 * 44 - 4;
    c.fillStyle = "#334155"; c.fillRect(20, y - 8, W - 40, 2);
    [["Шууд зардал", q.direct], [`Ерөнхий зардал ${MK.oh * 100} % + ашиг ${MK.pf * 100} %`, q.oh + q.pf], [`НӨАТ ${MK.vat * 100} %`, q.vat]].forEach(([n, v], i) => {
      tx(c, n, 40, y + 20 + i * 33, { s: 20, c: "#94a3b8" }); tx(c, sp(v / 1000, 1), W - 26, y + 20 + i * 33, { s: 20, c: "#cbd5e1", a: "right", m: 1 }); });
    y += 20 + 3 * 33 + 14;
    c.fillStyle = "#064e3b"; rr(c, 20, y - 22, W - 40, 44, 8); c.fill();
    tx(c, "НИЙТ ӨРТӨГ", 40, y, { s: 23, w: 800, c: "#6ee7b7" });
    tx(c, `${nf(q.total / 1e6, 3)} тэрбум ₮ · ${nf(q.total / q.gfa / 1000, 2)} сая ₮/м²`, W - 26, y, { s: 22, w: 800, c: "#fff", a: "right" });
    mon.refresh();
  }
  const PSET = { IfcWall: "Wall", IfcSlab: "Slab", IfcColumn: "Column", IfcBeam: "Beam", IfcWindow: "Window", IfcDoor: "Door", IfcStair: "Stair", IfcRoof: "Roof", IfcFooting: "Footing" };
  function propsHTML(e) {
    const c = e.c || elCost(e, X.p), lv = spec.lv[e.lvl] || spec.lv[0], fr = fireOf(e), th = thermOf(e), gid = guid(e.key), ps = PSET[e.cls] || "Element";
    const row = (k, v, st) => `<tr><td style="padding:3px 8px;color:#64748b;vertical-align:top;width:40%">${k}</td><td style="padding:3px 8px;${st || ""}">${v}</td></tr>`;
    const sec = (t) => `<tr><th colspan="2" style="text-align:left;background:#f1f5f9;padding:4px 8px;font-size:11px;color:#334155">${t}</th></tr>`;
    const OK = "color:#047857;font-weight:800", BAD = "color:#b91c1c;font-weight:800";
    let h = `<div style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;font-size:12px;line-height:1.35"><div style="background:#0f172a;color:#fff;padding:8px 10px;font-weight:800">${esc(e.name)}`
      + `<div style="font:700 11px ${MONO};color:#93c5fd;margin-top:3px">${e.cls} · .${e.pt}. · ${esc(e.tag)}</div></div><table style="width:100%;border-collapse:collapse">`;
    h += sec("Ерөнхий мэдээлэл (Identity Data)") + row("GlobalId", `<code style="font-size:11px">${gid}</code>`) + row("Түвшин (IfcBuildingStorey)", `${lv.n} ${lvTxt(lv.y)}`) + row("Төрөл (ObjectType)", esc(e.typName)) + row("Материал", esc(String(e.mat || "—").replace("{C}", X.p.conc)));
    h += sec(`Тоо хэмжээ (Qto_${ps}BaseQuantities)`) + row("Хэмжээ, мм", esc(e.dims)) + (e.len ? row("Урт", `${nf(e.len, 2)} м`) : "")
      + (e.area ? row(e.kind === "win" || e.kind === "door" ? "Нүхний талбай" : e.cls === "IfcWall" ? "Цэвэр талбай (нүх хассан)" : "Талбай", `${nf(e.area, 2)} м²`) : "")
      + (e.vol && !e.steelKg ? row("Эзэлхүүн (NetVolume)", `${nf(e.vol, 3)} м³`) : "") + (c.rebar ? row("Арматур (μ·V·k)", `${nf(c.rebar, 0)} кг`) : "")
      + (e.steelKg ? row("Гангийн масс", `${nf(e.steelKg, 0)} кг (${e.kind === "col" ? KGM.col : KGM.beam} кг/м)`) : "") + (e.board ? row("Хамгаалах хавтан", `${nf(e.board, 2)} м²`) : "");
    h += sec(`Pset_${ps}Common`) + row("LoadBearing", e.lb ? "TRUE" : "FALSE") + row("IsExternal", e.ext ? "TRUE" : "FALSE") + row("FireRating", esc(fr.txt), e.role ? (fr.ok ? OK : BAD) : "")
      + (th ? row("ThermalTransmittance", `U = ${nf(1 / th.R, 2)} Вт/(м²·К); R₀ = ${nf(th.R, 2)} (шаардлага ≥ ${nf(th.req, 2)}) ${th.ok ? "✓" : "✗"}`, th.ok ? OK : BAD) : "");
    if (e.kind === "ewall") h += sec("Үе давхарга (IfcMaterialLayerSet)") + spec.W.L.map((l) => row(esc(l[0]), `δ = ${mm(l[1])} мм, λ = ${l[2]}, R = ${nf(l[1] / l[2], 3)}`)).join("");
    h += sec("Өртөг (жишиг нэгж үнэ, 2025, УБ)") + row("Нэгж үнэ", esc(c.upTxt)) + row("Өртөг", `<b>${sp(c.cost, 0)} мян.₮</b>`);
    return h + `</table><div style="background:#0b1220;color:#a5f3fc;font:600 10.5px/1.45 ${MONO};padding:7px 9px;white-space:pre-wrap;word-break:break-all">${esc(ifcLine(e, gid))}</div></div>`;
  }
  function ui() {
    if (!spec) return;
    if (sel) { X.ui(propsHTML(sel.e)); return; }
    const by = {}, ls = lvSel();
    for (const o of M) { const r = by[o.e.cls] || (by[o.e.cls] = [0, 0]); r[1]++; if (match(o.e, ls)) r[0]++; }
    X.ui(`<div style="font-size:12.5px;line-height:1.45"><b>Загварын бүтэц (IFC4)</b> — элемент дээр дарж шинж чанарыг (Pset) харна.<table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:12px">`
      + `<tr style="background:#f1f5f9"><th style="text-align:left;padding:4px 8px">IFC анги</th><th style="text-align:right;padding:4px 8px">Харагдаж буй / нийт</th></tr>`
      + Object.entries(by).map(([k, [a, b]]) => `<tr><td style="padding:3px 8px;font-family:${MONO}">${k}</td><td style="padding:3px 8px;text-align:right;${a ? "" : "color:#94a3b8"}">${a} / ${b}</td></tr>`).join("") + `</table></div>`);
  }
  // doQTO(keepRes) — тоо хэмжээний хүснэгт; параметр өөрчлөгдөхөд дахин гаргана (хуучирсан хүснэгт загвартай зөрөхгүй)
  function doQTO(keepRes) {
    X.clearRows(); const R = Q.R;
    for (const k of QO) {
      const r = R[k]; if (!r || !r.q) continue;
      let n = QN[k].replace("{C}", X.p.conc).replace("{W}", spec.W.n);
      if (k === "win") n += ` (${Q.nWin} ш)`; if (k === "door") n += ` (${Q.nDoor} ш)`; if (k === "rebar") n = n.replace("k_сейсм", `k = ${(SEIS[X.p.seis] || 1).toFixed(2)}`);
      X.row([n, r.u, nf(r.q, r.u === "т" ? 2 : r.u === "ш" ? 0 : 1), sp(r.up), nf(r.cost / 1000, 2)]);
    }
    X.row(["Шууд зардал (нийт)", "", "", "", nf(Q.direct / 1000, 1)]); X.row([`Ерөнхий зардал ${MK.oh * 100} %`, "", "", "", nf(Q.oh / 1000, 1)]);
    X.row([`Ашиг ${MK.pf * 100} %`, "", "", "", nf(Q.pf / 1000, 1)]); X.row([`НӨАТ ${MK.vat * 100} %`, "", "", "", nf(Q.vat / 1000, 1)]); X.row(["НИЙТ ӨРТӨГ", "", "", "", nf(Q.total / 1000, 1)]);
    qtoDone = true; X.step(3); if (keepRes) return;
    X.result(`Тоо хэмжээ: бетон <b>${nf(Q.conc, 1)} м³</b>, арматур <b>${nf(Q.rebar / 1000, 2)} т</b> (дундаж ${nf(Q.conc ? Q.rebar / Q.conc : 0, 0)} кг/м³)${spec.F.steel ? `, ган <b>${nf(Q.steel / 1000, 2)} т</b>` : ""}, гадна хана <b>${nf(Q.R.ewall?.q, 0)} м²</b>, цонх <b>${Q.nWin} ш</b> (${nf(Q.winA, 1)} м²). `
      + `Шууд зардал ${nf(Q.direct / 1000, 1)} сая ₮ → НӨАТ-тэй нийт <b>${nf(Q.total / 1e6, 3)} тэрбум ₮</b>, 1 м² талбайд <b>${nf(Q.total / Q.gfa / 1000, 2)} сая ₮</b> (зөвхөн бүтэц ба гадна бүрхүүл; инженерийн систем, дотор засал ороогүй).`);
  }
  function evalCheck(quiet) {
    const fails = M.filter((o) => failOf(o.e)), by = {};
    for (const o of fails) {
      const fr = fireOf(o.e), th = thermOf(o.e);
      const key = !fr.ok ? `${o.e.cls} (${FROLE[o.e.role]}): ${fr.v} < ${FPRE[o.e.role]} ${fr.rq}` : `${o.e.cls}: R₀ = ${nf(th.R, 2)} < ${nf(th.req, 2)} м²·К/Вт`;
      by[key] = (by[key] || 0) + 1;
    }
    const deg = ["", "I", "II", "III"][X.p.fdeg] || "II", head = `Нормын шалгалт (галд тэсвэрлэх ${deg} зэрэг; градус-хоног D ≈ ${sp(GSOP)} °C·хоног): `;
    X.result(fails.length ? head + `<b>${fails.length} элемент шаардлага хангахгүй</b> (улаанаар) — ${Object.entries(by).map(([k, n]) => `${esc(k)} × ${n}`).join("; ")}.`
      : head + `бүх элемент галд тэсвэрлэх хязгаар ба дулааны эсэргүүцлийн шаардлагыг <b>хангаж байна</b> ✓ (гадна хана R₀ = ${nf(Rwall(spec.W), 2)} ≥ ${nf(RREQ.wall, 2)}, дээвэр ${nf(R_ROOF, 2)} ≥ ${nf(RREQ.roof, 2)}, цонх ${R_WIN} ≥ ${nf(RREQ.win, 2)} м²·К/Вт).`);
    if (!quiet) X.note(fails.length ? `⚠️ ${fails.length} элемент нормд нийцэхгүй` : "✅ Загвар нормд нийцэж байна", !!fails.length);
  }
  function next() {
    const ls = lvSel(), list = M.filter((o) => match(o.e, ls));
    if (!list.length) { X.note("Шүүлтүүрт тохирох элемент алга", true); return; }
    let i = sel ? list.indexOf(sel) : -1;
    if (!sel) { let j = list.findIndex((o) => o.e.key === "C110"); if (j < 0) j = list.findIndex((o) => o.e.cls === "IfcColumn" && o.e.lvl === 2); i = j >= 0 ? j - 1 : -1; } // эхлээд 2/А багана (2-р давхар)
    select(list[(i + 1) % list.length]);
  }

  const lvOpts = [["all", "Бүх түвшин"], ["0", "Суурь −1.600"], ["1", "1-р давхар ±0.000"], ["2", "2-р давхар +3.300"], ["3", "3-р давхар +6.600"], ["R", "Дээвэр"]];
  const clsOpts = [["all", "Бүх анги"], ["IfcFooting", "IfcFooting — суурь"], ["IfcColumn", "IfcColumn — багана"], ["IfcBeam", "IfcBeam — дам нуруу"], ["IfcSlab", "IfcSlab — хавтан"], ["IfcWall", "IfcWall — хана"],
    ["IfcWindow", "IfcWindow — цонх"], ["IfcDoor", "IfcDoor — хаалга"], ["IfcStair", "IfcStair — шат"], ["IfcRoof", "IfcRoof — дээвэр"]];
  return {
    title: "BIM мэдээлэл ба тоо хэмжээний тооцоо (IFC, QTO)",
    goal: "IFC ангитай элементүүдээс бүрдсэн оффисын барилгын BIM загвараас элементийн шинж чанарыг (Pset) уншиж, IFC анги ба түвшнээр шүүх, тоо хэмжээний хүснэгт (QTO) гаргаж төсөв тооцох, галд тэсвэрлэх хязгаар ба дулаан хамгаалалтын шаардлагыг загвар дээр шалгах.",
    kit: ["BIM загвар — IFC4, LOD 300: 18.0 × 10.8 м, 2–3 давхар, каркас систем", "BIM харагч: шинж чанарын самбар, IFC анги/түвшний шүүлтүүр, давхраар задлах", "Тоо хэмжээний хүснэгт (QTO), төсвийн загвар", "Нормын шалгалтын дүрэм: галд тэсвэрлэх зэрэг I–III, дулаан хамгаалалт (D ≈ 6960 °C·хоног)", "Жишиг нэгж үнэ (2025, Улаанбаатар)", "Монитор, гар, хулгана"],
    theory: `<p><b>BIM</b> (Building Information Modeling) — барилгын элемент бүр геометр ба мэдээлэлтэй (анги, материал, хэмжээ, шинж чанар, өртөг) объект. Нээлттэй солилцооны формат <b>IFC</b> (ISO 16739-1:2018, IFC4): IfcFooting, IfcColumn, IfcBeam, IfcSlab, IfcWall, IfcWindow, IfcDoor, IfcStair, IfcRoof. Элемент бүр давтагдашгүй <b>GlobalId</b> (128 бит → 22 тэмдэгт), түвшин (IfcBuildingStorey), шинж чанарын багц (<b>Pset_WallCommon</b>: FireRating, ThermalTransmittance, IsExternal, LoadBearing) ба тоо хэмжээний багцтай (Qto_*BaseQuantities).</p>`
      + `<p><b>Тоо хэмжээ (QTO).</b> V = ΣV<sub>i</sub>. Давхар тоолохгүйн тулд багана — давхрын өндрөөс хавтангийн зузааныг хасаж, дам нуруу — баганын нүүр хоорондын цэвэр уртаар, хавтангийн доорх хэсгээр; хана — нүхийг хасаж: A<sub>цэвэр</sub> = L·H − ΣA<sub>нүх</sub>. Арматур: m = μ·V·k<sub>с</sub> (μ, кг/м³: суурь 85, багана 190, дам нуруу 165, хавтан 105, шат 115; k<sub>с</sub> — газар хөдлөлтийн эрчмийн коэффициент, Улаанбаатар 8 балл).</p>`
      + `<p><b>Төсөв.</b> Шууд зардал C<sub>0</sub> = Σq<sub>i</sub>·p<sub>i</sub>; ерөнхий зардал 12 %, ашиг 8 %, НӨАТ 10 %: C = C<sub>0</sub>·1.12·1.08·1.10.</p>`
      + `<p><b>Галд тэсвэрлэх хязгаар</b> (R — даац, E — бүрэн бүтэн байдал, I — дулаан тусгаарлалт; минутаар). II зэргийн барилгад: даацын элемент R 90, давхар хоорондын хавтан REI 45, гадна даацгүй хана E 15, шатны хонгилын хана REI 90, шатны гарам R 60, шатны хонгилын хаалга EI 30. Хамгаалалтгүй ган (A<sub>m</sub>/V ≈ 150–200 м⁻¹) ойролцоогоор 15 минутад 500–550 °C хүрч даацаа алддаг тул R 15.</p>`
      + `<p><b>Дулаан хамгаалалт.</b> R<sub>0</sub> = R<sub>si</sub> + Σδ<sub>i</sub>/λ<sub>i</sub> + R<sub>se</sub> (R<sub>si</sub> = 0.115, R<sub>se</sub> = 0.043 м²·К/Вт), U = 1/R<sub>0</sub>. Улаанбаатар: t<sub>в</sub> = 20 °C, халаалтын улирал ≈ 240 хоног, дундаж −9 °C → D = (20 + 9)·240 ≈ 6960 °C·хоног; олон нийтийн барилгад хана R ≥ 0.0003·D + 1.2 ≈ ${nf(RREQ.wall, 2)}, дээвэр R ≥ 0.0004·D + 1.6 ≈ ${nf(RREQ.roof, 2)}, цонх R ≥ ${nf(RREQ.win, 2)} м²·К/Вт. Гадна агаарын тооцооны температур −39 °C.</p>`,
    safety: "Загварын өгөгдлийг хувилбарын хяналттай нийтлэг өгөгдлийн орчинд (CDE, ISO 19650) хадгална; IFC экспортын өмнө GlobalId давхардал, түвшингийн оноолт, анги зөв эсэхийг шалгана. Жишиг үнэ сургалтын зориулалттай — бодит төсөвт батлагдсан норм, зах зээлийн үнийг ашиглана. Компьютерт 45–60 минут тутам завсарлаж, дэлгэцийг нүднээс 50–70 см зайд байрлуулна.",
    steps: ["Загварыг эргүүлж, элемент дээр дарж IFC шинж чанарыг (GlobalId, түвшин, материал, Pset) үзнэ", "IFC анги ба түвшний шүүлтүүрээр элементүүдийг ялгана (бусад нь сүүдэрлэгдэнэ)", "Давхраар задалсан харагдацаар (≥ 30 %) түвшин бүрийн бүрэлдэхүүнийг судална",
      "«Тоо хэмжээ гаргах» — бетон, арматур, өрлөг, цонхны тоо хэмжээ, төсвийг хүснэгтэд гаргана", "Давхрын тоо, каркас, ханын бүтэц, бетоны ангийг өөрчилж өртгийг харьцуулна", "«Норм шалгах» — галд тэсвэрлэх хязгаар ба дулааны эсэргүүцлийг шалгаж, нийцээгүй элементийг засна"],
    params: [
      { k: "N", n: "Давхрын тоо", opts: [[3, "3 давхар"], [2, "2 давхар"]], v: 3 },
      { k: "frame", n: "Каркасын систем", opts: [["rc", "Цутгамал ТБ: багана 400×400, дам нуруу 300×500"], ["st", "Ган HEB 240 / IPE 400 — хамгаалалтгүй"], ["stp", "Ган + галаас хамгаалах хавтан 25 мм"]], v: "rc" },
      { k: "wall", n: "Гадна ханын бүтэц", opts: Object.entries(WALL).map(([k, w]) => [k, w.n]), v: "b380" },
      { k: "conc", n: "Бетоны анги", opts: [["C20/25", "C20/25 (B20)"], ["C25/30", "C25/30 (B25)"], ["C30/37", "C30/37 (B30)"]], v: "C25/30" },
      { k: "seis", n: "Газар хөдлөлтийн эрчим (арматурын норм)", opts: [[7, "7 балл — k = 0.88"], [8, "8 балл (Улаанбаатар) — k = 1.00"], [9, "9 балл — k = 1.18"]], v: 8 },
      { k: "fdeg", n: "Галд тэсвэрлэх зэрэг", opts: [[1, "I зэрэг"], [2, "II зэрэг"], [3, "III зэрэг"]], v: 2 },
      { k: "fT", n: "Шүүлтүүр — IFC анги", opts: clsOpts, v: "all" },
      { k: "fL", n: "Шүүлтүүр — түвшин", opts: lvOpts, v: "all" },
      { k: "ex", n: "Давхраар задлах", u: "%", min: 0, max: 100, step: 5, v: 0 },
    ],
    actions: [{ k: "qto", n: "Тоо хэмжээ гаргах", icon: "check", pri: true }, { k: "check", n: "Норм шалгах (гал, дулаан)", icon: "fire" }, { k: "clear", n: "Сонголт цуцлах", icon: "x" }, { k: "next", n: "Дараагийн элемент", icon: "shuffle" }],
    chart: { x: "Ажлын бүлэг", y: "Өртөг, сая ₮" },
    cols: ["Ажил / материал", "Нэгж", "Тоо хэмжээ", "Нэгж үнэ, мян.₮", "Өртөг, сая ₮"],
    view: { pos: [-2.6, 10.8, 18.6], target: [-0.4, 3.6, 0] }, // урдаас, дээрээс: А фасад ба дээвэр; 100 % задалсан харагдац ч кадрт багтана
    reset() { build(); sel = null; chk = false; qtoDone = false; selL.show(false); paint(); ui(); X.result(null); },
    onParam(k) {
      if (!spec) return;
      if (k === "N" || k === "frame" || k === "wall") { const key = sel?.e.key; build(); const o = key ? M.find((m) => m.e.key === key) || null : null; if (qtoDone) { doQTO(chk); X.step(4); } if (chk) evalCheck(true); select(o); }
      else if (k === "fT" || k === "fL") { if (sel && !match(sel.e)) { sel = null; selL.show(false); } X.step(1); paint(); ui(); }
      else if (k === "ex") { explode(); if (+X.p.ex >= 30) X.step(2); }
      else { quant(); if (qtoDone && k !== "fdeg") { doQTO(chk); X.step(4); } if (chk) evalCheck(true); paint(); ui(); }
    },
    onAction(k) {
      if (!spec) return;
      if (k === "qto") doQTO();
      else if (k === "check") { chk = true; paint(); evalCheck(false); X.step(5); }
      else if (k === "clear") select(null);
      else if (k === "next") next();
    },
    read() {
      if (!Q) return [];
      const st = spec.F.steel;
      return [["Сонгосон элемент", sel ? `${sel.e.typ} ${sel.e.tag}` : "—"], ["Харагдаж буй элемент", `${nVis} / ${M.length}`], ["Нийт талбай (GFA)", nf(Q.gfa, 0), "м²"], ["Бетон", nf(Q.conc, 1), "м³"],
        [st ? "Ган бүтээц" : "Арматур", nf((st ? Q.steel : Q.rebar) / 1000, 2), "т"], ["Нийт өртөг (НӨАТ-тэй)", nf(Q.total / 1e6, 3), "тэрбум ₮"], ["1 м² өртөг", nf(Q.total / Q.gfa / 1000, 2), "сая ₮/м²"]];
    },
    snap: () => ({ sel: sel ? sel.e.key : null, chk, q: qtoDone }),
    load(s) {
      if (!s) return;
      if (`${X.p.N}|${X.p.frame}|${X.p.wall}` !== sig) build();
      chk = !!s.chk; qtoDone = !!s.q; explode();
      select(s.sel ? M.find((m) => m.e.key === s.sel) || null : null);
    },
    dispose() { freeMats(Object.values(MT).concat([GH, HL, HLG, FAIL, FAILG])); },
  };
}
/* ======================= clash — мөргөлдөөн илрүүлэх ======================= */
// OBB: {c:[x,y,z], u:[тэнхлэг×3], e:[хагас хэмжээ×3]} (метр). SAT — 15 тэнхлэг.
const AX3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const aabb = (cx, cy, cz, hx, hy, hz) => ({ c: [cx, cy, cz], u: AX3, e: [hx, hy, hz] });
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function sat(A, B) {
  const d = [B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]]; let mg = -Infinity, mo = Infinity;
  const test = (L) => {
    const ra = A.e[0] * Math.abs(dot3(A.u[0], L)) + A.e[1] * Math.abs(dot3(A.u[1], L)) + A.e[2] * Math.abs(dot3(A.u[2], L));
    const rb = B.e[0] * Math.abs(dot3(B.u[0], L)) + B.e[1] * Math.abs(dot3(B.u[1], L)) + B.e[2] * Math.abs(dot3(B.u[2], L));
    const g = Math.abs(dot3(d, L)) - ra - rb; if (g > mg) mg = g; if (-g < mo) mo = -g;
  };
  for (let i = 0; i < 3; i++) { test(A.u[i]); test(B.u[i]); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const a = A.u[i], b = B.u[j], L = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(L[0], L[1], L[2]);
    if (l > 1e-6) test([L[0] / l, L[1] / l, L[2] / l]);
  }
  return mg > 0 ? { sep: true, gap: mg } : { sep: false, pen: Math.max(0, mo) };
}
function CLASH(X) {
  const S = 1.2, Y0 = 0.12, SOF = 3.2, CEIL = 2.82, XL = 6, QA = 2400; // масштаб 1:8.3; Т1 сувгийн агаарын зарцуулалт, м³/ц
  const Xm = (x) => x * S, Ym = (y) => Y0 + (y + 0.2) * S, Zm = (z) => z * S;
  const DS = { "600x300": [0.6, 0.3], "800x250": [0.8, 0.25], "1000x200": [1.0, 0.2], "1250x160": [1.25, 0.16] };
  // n — хэвийн, H/C — тойм горимд мөргөлдөж буй элемент (улаан/шар туяа), A/B — сонгосон мөргөлдөөний хос (Navisworks маягаар улаан/ногоон)
  const mats = (hex, o = {}) => {
    const tr = o.op != null, f = (c) => X.mat(c, Object.assign({}, o, { e: c, ei: 0.5 }, tr ? { op: Math.max(0.5, o.op) } : {}));
    return { n: X.mat(hex, o), H: X.mat(hex, Object.assign({}, o, { e: "#ef4444", ei: 0.32 })), C: X.mat(hex, Object.assign({}, o, { e: "#f59e0b", ei: 0.28 })), A: f("#ef4444"), B: f("#22c55e") };
  };
  const EL = {}, STR = [], MEP = [];
  const def = (id, n, sh, kind, mt) => { const e = { id, n, sh, kind, mt, ms: [], st: "" }; EL[id] = e; (kind === "m" ? MEP : STR).push(e); return e; };
  const regM = (e, m) => { m.material = e.mt.n; e.ms.push(m); return m; };
  // тавцан, доод хавтан, шалны өнгөлгөө
  X.add(X.rbox(15.2, Y0, 4.3, 0.04, "#d6dde6", { r: 0.6 }), 0, 0, 0);
  X.add(X.box(14.4, 0.2 * S, 3.6, "#c4c1ba", { r: 0.85 }), 0, Y0, 0);
  X.add(X.box(14.4, 0.012, 2.6 * S, "#ddd6c8", { r: 0.5 }), 0, Ym(0), 0);
  // — бүтэц —
  const mtSlab = mats("#a9a59c", { op: 0.22 }), mtBeam = mats("#8f8b84", { r: 0.85 }), mtWall = mats("#d6c6aa", { r: 0.9 }), mtWallF = mats("#cbd5e1", { op: 0.05 });
  const eS = def("slab", "ТБ хавтан 200 (+3.700 … +3.900)", "Хавтан", "s", mtSlab); eS.o = aabb(0, 3.8, 0, XL, 0.1, 1.5); regM(eS, X.add(X.box(14.4, 0.2 * S, 3.6, mtSlab.n), 0, Ym(3.7), 0));
  [-4.5, 0, 4.5].forEach((xb, i) => {
    const e = def("b" + i, `ТБ дам нуруу Д${i + 2} 400×700 (тэнхлэг ${i + 2})`, `Д${i + 2}`, "s", mtBeam); e.o = aabb(xb, 3.45, 0, 0.2, 0.25, 1.3);
    X.tag(regM(e, X.add(X.box(0.4 * S, 0.5 * S, 2.6 * S, mtBeam.n), Xm(xb), Ym(SOF), 0)), `${e.n} — доод ирмэг +3.200`);
  });
  const eWb = def("wb", "Коридорын хана (тэнхлэг Б)", "Хана Б", "s", mtWall); eWb.o = aabb(0, 1.85, -1.4, XL, 1.85, 0.1);
  X.tag(regM(eWb, X.add(X.box(14.4, 3.7 * S, 0.2 * S, mtWall.n), 0, Ym(0), Zm(-1.4))), "Коридорын хана (тэнхлэг Б), тоосго 200");
  const eWf = def("wf", "Коридорын хана (тэнхлэг А, огтлолоор тунгалаг)", "Хана А", "s", mtWallF); eWf.o = aabb(0, 1.85, 1.4, XL, 1.85, 0.1);
  regM(eWf, X.add(X.box(14.4, 3.7 * S, 0.2 * S, mtWallF.n), 0, Ym(0), Zm(1.4)));
  // түдгэлзүүлсэн тааз 600×600 (канвас бэлтгэл)
  const ccv = canvas(1200, 260), cc = ccv.getContext("2d");
  cc.fillStyle = "#f5f5f4"; cc.fillRect(0, 0, 1200, 260);
  for (let i = 1; i < 20; i += 3) { cc.fillStyle = "#fffbeb"; cc.fillRect(i * 60 + 5, 105, 50, 50); cc.strokeStyle = "#d6d3d1"; cc.lineWidth = 2; cc.strokeRect(i * 60 + 5, 105, 50, 50); }
  cc.strokeStyle = "#a8a29e"; cc.lineWidth = 3; cc.beginPath();
  for (let x = 0; x <= 1200; x += 60) { cc.moveTo(x, 0); cc.lineTo(x, 260); }
  for (let y = 10; y <= 260; y += 60) { cc.moveTo(0, y); cc.lineTo(1200, y); }
  cc.stroke();
  const ctx0 = ctex(ccv), cmN = new T.MeshStandardMaterial({ map: ctx0, roughness: 0.9 }), cmH = cmN.clone(), cmC = cmN.clone(), cmA = cmN.clone(), cmB = cmN.clone();
  cmH.emissive = X.col("#ef4444"); cmH.emissiveIntensity = 0.4; cmC.emissive = X.col("#f59e0b"); cmC.emissiveIntensity = 0.35;
  cmA.color = X.col("#fca5a5"); cmA.emissive = X.col("#ef4444"); cmA.emissiveIntensity = 0.5; cmB.color = X.col("#86efac"); cmB.emissive = X.col("#22c55e"); cmB.emissiveIntensity = 0.45;
  const eC = def("ceil", "Түдгэлзүүлсэн тааз 600×600 (+2.800 … +2.820)", "Тааз", "s", { n: cmN, H: cmH, C: cmC, A: cmA, B: cmB }); eC.o = aabb(0, 2.81, 0, XL, 0.01, 1.3);
  const ceilM = regM(eC, X.add(X.box(14.4, 0.02 * S, 2.6 * S, cmN), 0, Ym(2.8), 0)); X.tag(ceilM, "Түдгэлзүүлсэн тааз 600×600, дээд тал +2.820");
  // — инженерийн шугам —
  const unitB = new T.BoxGeometry(1, 1, 1);
  const mtDuct = mats("#4f86c6", { r: 0.38, m: 0.35 }), mtCW = mats("#2563eb", { r: 0.4 }), mtHW = mats("#dc2626", { r: 0.4 }), mtSW = mats("#92400e", { r: 0.55 }), mtTray = mats("#eab308", { r: 0.45, m: 0.35 });
  const eD = def("duct", "Т1 агаар оруулах суваг", "Т1 суваг", "m", mtDuct);
  const ductB = regM(eD, new T.Mesh(unitB, mtDuct.n)); X.g.add(ductB);
  const fl = [-5.25, -3.75, -2.25, -0.75, 0.75, 2.25, 3.75, 5.25].map((x) => { const m = regM(eD, new T.Mesh(unitB, mtDuct.n)); m.position.x = Xm(x); X.g.add(m); return m; });
  const eCW = def("cw", "В1 хүйтэн ус DN50 (дулаалгатай, Ø86)", "В1", "m", mtCW);
  const cwM = regM(eCW, new T.Mesh(new T.CylinderGeometry(0.043 * S, 0.043 * S, 12 * S, 16), mtCW.n)); cwM.rotation.z = Math.PI / 2; X.g.add(cwM);
  const eHW = def("hw", "Т3 халуун ус DN40 (дулаалгатай, Ø88)", "Т3", "m", mtHW);
  const hwM = regM(eHW, new T.Mesh(new T.CylinderGeometry(0.044 * S, 0.044 * S, 12 * S, 16), mtHW.n)); hwM.rotation.z = Math.PI / 2; X.g.add(hwM);
  const eSW = def("sw", "К1 бохир ус DN110 (ПВХ, налуутай)", "К1", "m", mtSW);
  const swM = regM(eSW, new T.Mesh(new T.CylinderGeometry(0.055 * S, 0.055 * S, 12.004 * S, 18), mtSW.n)); X.g.add(swM);
  const eT = def("tray", "Кабелийн тавиур 300×100", "Тавиур", "m", mtTray);
  const trG = new T.Group(); X.g.add(trG);
  trG.add(regM(eT, new T.Mesh(mergeBoxes([[0, 0.004 * S, 0, 12 * S, 0.008 * S, 0.3 * S], [0, 0.05 * S, 0.146 * S, 12 * S, 0.1 * S, 0.008 * S], [0, 0.05 * S, -0.146 * S, 12 * S, 0.1 * S, 0.008 * S]]), mtTray.n)));
  [[-0.08, "#111827"], [-0.035, "#374151"], [0.01, "#1f2937"], [0.055, "#4b5563"], [0.1, "#111827"]].forEach(([z, c]) => { const k = new T.Mesh(new T.CylinderGeometry(0.016 * S, 0.016 * S, 11.9 * S, 8), X.mat(c, { r: 0.6 })); k.rotation.z = Math.PI / 2; k.position.set(0, 0.024 * S, z * S); trG.add(k); });
  X.tag(ductB, "Т1 агаар оруулах суваг — дарж мөргөлдөөнийг харах", () => focusOn("duct"));
  X.tag(cwM, "В1 хүйтэн усны хоолой DN50 — дарж мөргөлдөөнийг харах", () => focusOn("cw"));
  X.tag(hwM, "Т3 халуун усны хоолой DN40 — дарж мөргөлдөөнийг харах", () => focusOn("hw"));
  X.tag(swM, "К1 бохирын хоолой DN110 (налуутай) — дарж мөргөлдөөнийг харах", () => focusOn("sw"));
  X.tag(trG, "Кабелийн тавиур 300×100 — дарж мөргөлдөөнийг харах", () => focusOn("tray"));
  const ALL = STR.concat(MEP);
  // өлгүүр (ороомог шон M10, траверс) — мөргөлдөөний тестэд оролцохгүй
  const rodG = new T.CylinderGeometry(1, 1, 1, 6); rodG.translate(0, 0.5, 0); const rodMt = X.mat("#64748b", { m: 0.7, r: 0.35 });
  const rod = () => { const m = new T.Mesh(rodG, rodMt); X.g.add(m); return m; }, bar = () => { const m = new T.Mesh(unitB, rodMt); X.g.add(m); return m; };
  const HG = [-5.25, -2.25, 2.25, 5.25].map((x) => ({ x, d: [rod(), rod(), bar()], p: [rod(), rod(), bar()], t: [rod(), rod(), bar()], s: rod() }));
  const pRod = (m, x, z, y0, y1) => { m.position.set(Xm(x), Ym(y0), Zm(z)); m.scale.set(0.016, Math.max(0.001, (y1 - y0) * S), 0.016); };
  const pBar = (m, x, z, y, wz) => { m.position.set(Xm(x), Ym(y), Zm(z)); m.scale.set(0.05 * S, 0.03 * S, wz * S); };
  // огтлолын өндрийн хэмжүүр (зүүн төгсгөл, огтлолын хавтгай дээр) — шугам нь канвас, бичиг нь HTML шошго
  { const Hm = 3.9, cv = canvas(128, 768), c = cv.getContext("2d"), yp = (e) => 768 * (1 - e / Hm);
    c.fillStyle = "rgba(34,197,94,.38)"; c.fillRect(14, yp(SOF), 114, yp(CEIL) - yp(SOF));
    c.fillStyle = "rgba(148,163,184,.35)"; c.fillRect(14, yp(3.9), 114, yp(3.7) - yp(3.9));
    c.strokeStyle = "#0f172a"; c.lineWidth = 5; c.beginPath(); c.moveTo(16, yp(0)); c.lineTo(16, yp(Hm)); c.stroke();
    for (const e of [0, CEIL, SOF, 3.7, 3.9]) { c.fillStyle = "#0f172a"; c.fillRect(0, yp(e) - 3, 128, 6); c.beginPath(); c.moveTo(16, yp(e)); c.lineTo(34, yp(e) - 16); c.lineTo(-2, yp(e) - 16); c.closePath(); c.fill(); }
    for (let e = 0.5; e < 2.8; e += 0.5) c.fillRect(8, yp(e) - 2, 18, 4);
    const pl = new T.Mesh(new T.PlaneGeometry(0.6, Hm * S), new T.MeshBasicMaterial({ map: ctex(cv), transparent: true, depthWrite: false, toneMapped: false }));
    pl.position.set(Xm(-XL) + 0.3, Ym(0) + Hm * S / 2, Zm(1.5) + 0.012); pl.renderOrder = 3; X.g.add(pl);
    X.label("Чөлөөт бүс: тааз +2.820 … дам нуруу +3.200 = 380 мм", [Xm(-XL) + 2.75, Ym(CEIL) - 0.34, Zm(1.5)], { cls: "hot" }); }
  // шошго, мөргөлдөөний тэмдэглэгээ (шошго бүр x-ийн тусдаа хэсэгт — давхцахгүй)
  const lb = { duct: X.label("Т1 агаар оруулах суваг", [0, 0, 0]), pipe: X.label("В1 / Т3 ус хангамж", [0, 0, 0]), sw: X.label("К1 бохир DN110", [0, 0, 0]), tray: X.label("Кабелийн тавиур 300×100", [0, 0, 0]) };
  X.label("ТБ дам нуруу 400×700", [Xm(4.5), Ym(SOF) - 0.3, Zm(1.3)]);
  const ceilL = X.label("Түдгэлзүүлсэн тааз 600×600", [Xm(1.2), Ym(CEIL) - 0.34, Zm(1.3)]);
  const lf = X.label("", [0, 0, 0], { cls: "hot" }); lf.show(false);
  const mkH = new T.MeshBasicMaterial({ color: X.col("#ef4444"), transparent: true, opacity: 0.92, depthTest: false }), mkC = new T.MeshBasicMaterial({ color: X.col("#f59e0b"), transparent: true, opacity: 0.92, depthTest: false });
  const mkG = new T.SphereGeometry(0.085, 14, 10);
  const MKS = Array.from({ length: 36 }, () => { const m = new T.Mesh(mkG, mkH); m.renderOrder = 10; m.visible = false; X.g.add(m); return m; });

  let A = 0.6, B = 0.3, ti = 0.02, th = 0, list = [], focus = -1, it = 0, lastP = null, hyd = null;
  const swY = (x) => (+X.p.kEl || 3.3) - (x + XL) * ti;
  function geom() {
    const ds = DS[X.p.duct] || DS["600x300"]; A = ds[0]; B = ds[1];
    const dEl = +X.p.dEl, off = +X.p.dOff, pEl = +X.p.pEl, tEl = +X.p.tEl; ti = clamp(+X.p.kI || 0.02, 0.005, 0.05); th = Math.atan(ti);
    const cs = Math.cos(th), sn = Math.sin(th);
    eD.o = aabb(0, dEl + B / 2, off, XL, B / 2, A / 2);
    eCW.o = aabb(0, pEl, -1.08, XL, 0.043, 0.043); eHW.o = aabb(0, pEl, -0.86, XL, 0.044, 0.044);
    eSW.o = { c: [0, swY(0), -0.56], u: [[cs, -sn, 0], [sn, cs, 0], [0, 0, 1]], e: [XL / cs, 0.055, 0.055] };
    eT.o = aabb(0, tEl + 0.05, 1.04, XL, 0.05, 0.15);
    ductB.position.set(0, Ym(dEl + B / 2), Zm(off)); ductB.scale.set(12 * S, B * S, A * S);
    for (const m of fl) { m.position.y = Ym(dEl + B / 2); m.position.z = Zm(off); m.scale.set(0.035 * S, (B + 0.05) * S, (A + 0.05) * S); }
    cwM.position.set(0, Ym(pEl), Zm(-1.08)); hwM.position.set(0, Ym(pEl), Zm(-0.86));
    swM.position.set(0, Ym(swY(0)), Zm(-0.56)); swM.rotation.z = Math.PI / 2 - th;
    trG.position.set(0, Ym(tEl), Zm(1.04));
    for (const h of HG) {
      pBar(h.d[2], h.x, off, dEl - 0.015, A + 0.12); pRod(h.d[0], h.x, off - A / 2 - 0.04, dEl - 0.03, 3.7); pRod(h.d[1], h.x, off + A / 2 + 0.04, dEl - 0.03, 3.7);
      pBar(h.p[2], h.x, -0.97, pEl - 0.059, 0.42); pRod(h.p[0], h.x, -1.16, pEl - 0.074, 3.7); pRod(h.p[1], h.x, -0.78, pEl - 0.074, 3.7);
      pBar(h.t[2], h.x, 1.04, tEl - 0.015, 0.38); pRod(h.t[0], h.x, 0.86, tEl - 0.03, 3.7); pRod(h.t[1], h.x, 1.22, tEl - 0.03, 3.7);
      pRod(h.s, h.x, -0.56, swY(h.x) + 0.055, 3.7);
    }
    lb.duct.pos = [Xm(2.25), Ym(dEl + B) + 0.04, Zm(off)]; setL(lb.duct, `Т1 агаар оруулах суваг ${Math.round(A * 1000)}×${Math.round(B * 1000)}`);
    lb.pipe.pos = [Xm(3.2), Ym(pEl + 0.05), Zm(-0.97)];
    lb.sw.pos = [Xm(5.8), Ym(swY(5.8) + 0.06), Zm(-0.56)];
    lb.tray.pos = [Xm(1.0), Ym(tEl + 0.1), Zm(1.04)];
  }
  const iv = (O, k) => { const r = O.e[0] * Math.abs(O.u[0][k]) + O.e[1] * Math.abs(O.u[1][k]) + O.e[2] * Math.abs(O.u[2][k]); return [O.c[k] - r, O.c[k] + r]; };
  // мөргөлдөөний цэг: тэнхлэг бүрийн давхцлын (эсвэл завсрын) дунд; налуу хоолойд — босоо зай хамгийн бага байх x
  function point(a, b) {
    const p = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const ia = iv(a.o, k), ib = iv(b.o, k); p[k] = (Math.max(ia[0], ib[0]) + Math.min(ia[1], ib[1])) / 2; }
    const sw = a.id === "sw" ? a : b.id === "sw" ? b : null;
    if (sw) {
      const ot = (sw === a ? b : a).o, ix = iv(ot, 0), iy = iv(ot, 1);
      if (ix[1] - ix[0] > 10) { let bx = 0, bd = Infinity; for (let x = -5.9; x <= 5.91; x += 0.1) { const yc = swY(x), dd = Math.max(iy[0] - (yc + 0.055), (yc - 0.055) - iy[1]); if (dd < bd) { bd = dd; bx = x; } } p[0] = bx; }
      const yc = swY(p[0]); p[1] = (Math.max(yc - 0.055, iy[0]) + Math.min(yc + 0.055, iy[1])) / 2;
    }
    return p;
  }
  function test() {
    const tol = (+X.p.tol || 0) / 1000, clr = (+X.p.clr || 0) / 1000, out = [];
    const chk = (a, b) => {
      const r = sat(a.o, b.o); let ty = null, v = 0;
      if (!r.sep) { if (r.pen > tol) { ty = "H"; v = r.pen; } else { ty = "C"; v = -r.pen; } }
      else if (r.gap < clr) { ty = "C"; v = r.gap; }
      if (ty) out.push({ a, b, ty, v, p: point(a, b) });
    };
    for (const m of MEP) for (const s of STR) chk(m, s);
    for (let i = 0; i < MEP.length; i++) for (let j = i + 1; j < MEP.length; j++) chk(MEP[i], MEP[j]);
    out.sort((p, q) => (p.ty !== q.ty ? (p.ty === "H" ? -1 : 1) : p.p[0] - q.p[0]));
    out.forEach((c, i) => { c.id = "C-" + String(i + 1).padStart(2, "0"); });
    return out;
  }
  const valTxt = (c) => c.ty === "H" ? `гүн ${nf(c.v * 1000, 0)} мм` : c.v < 0 ? `давхцал ${nf(-c.v * 1000, 0)} мм` : `зай ${nf(c.v * 1000, 0)} мм`;
  // тойм (focus < 0): элементүүд өөрийн өнгөөр, мөргөлдөөний цэг бүр тэмдэгтэй (улаан — hard, шар — clearance);
  // сонгосон мөргөлдөөн: хос нь A — улаан, B — ногоон (Navisworks-ийн дүрслэл)
  function paint() {
    for (const e of ALL) e.st = "";
    const fc = list[focus];
    if (fc) { fc.a.st = "A"; fc.b.st = "B"; }
    for (const e of ALL) { const m = e.st ? e.mt[e.st] : e.mt.n; for (const ms of e.ms) if (ms.material !== m) ms.material = m; }
    MKS.forEach((m, i) => { const c = list[i]; m.visible = !!c; if (c) { m.material = c.ty === "H" ? mkH : mkC; m.position.set(Xm(c.p[0]), Ym(c.p[1]), Zm(c.p[2])); m.userData.f = i === focus ? 1.7 : 1; } });
  }
  function hydr() {
    const a = A, b = B, v = QA / 3600 / (a * b), Dh = 2 * a * b / (a + b), De = 1.3 * Math.pow(a * b, 0.625) / Math.pow(a + b, 0.25), Re = v * Dh / 1.5e-5;
    const lam = 0.11 * Math.pow(0.0001 / Dh + 68 / Re, 0.25); return { v, Dh, De, Re, R: lam / Dh * 1.2 * v * v / 2, P: 2 * (a + b) };
  }
  const nH = () => list.filter((c) => c.ty === "H").length;
  function ui() {
    const h = nH(), cN = list.length - h, td = "padding:3px 5px";
    const rows = list.slice(0, 24).map((c, i) => `<tr data-ci="${i}" style="cursor:pointer;${i === focus ? "background:#fef3c7;" : ""}border-top:1px solid #eef2f7"><td style="${td};font-family:${MONO};font-weight:700">${c.id}</td>`
      + `<td style="${td}"><span style="display:inline-block;padding:1px 6px;border-radius:6px;font-size:10.5px;font-weight:800;color:#fff;background:${c.ty === "H" ? "#dc2626" : "#d97706"}">${c.ty === "H" ? "Hard" : "Clear."}</span></td>`
      + `<td style="${td}">${esc(c.a.sh)} ↔ ${esc(c.b.sh)}</td><td style="${td};text-align:right;white-space:nowrap">${valTxt(c)}</td><td style="${td};text-align:right">${nf(c.p[0], 1)}</td></tr>`).join("");
    const fc = list[focus], sw = (c) => `<i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${c};vertical-align:-1px;margin-right:3px"></i>`;
    const box = X.ui(`<div style="font-size:12px;line-height:1.35"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>Мөргөлдөөний жагсаалт</b><span><b style="color:#dc2626">Hard ${h}</b> · <b style="color:#d97706">Clearance ${cN}</b></span></div>`
      + (fc ? `<div style="margin-bottom:6px;padding:5px 8px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0">Сонгосон <b>${fc.id}</b>: ${sw("#ef4444")}A — ${esc(fc.a.n)}; ${sw("#22c55e")}B — ${esc(fc.b.n)}</div>`
        : list.length ? `<div style="margin-bottom:6px;color:#64748b">Тойм: мөргөлдөөний цэг — ${sw("#ef4444")}hard, ${sw("#f59e0b")}clearance. Мөр дээр дарж хосыг сонгоно.</div>` : "")
      + (list.length ? `<table style="width:100%;border-collapse:collapse"><tr style="background:#f1f5f9;font-size:11px"><th style="${td};text-align:left">ID</th><th style="${td};text-align:left">Төрөл</th><th style="${td};text-align:left">Элемент A ↔ B</th><th style="${td};text-align:right">Гүн / зай</th><th style="${td};text-align:right">x, м</th></tr>${rows}</table>`
        + (list.length > 24 ? `<div style="color:#64748b;margin-top:4px">… бас ${list.length - 24} мөргөлдөөн</div>` : "")
        : `<div style="padding:10px;border-radius:10px;background:#ecfdf5;color:#065f46;font-weight:700">✓ Мөргөлдөөн илрээгүй — зохицуулалт дууссан.</div>`) + `</div>`);
    // мөр дээр дарахад тухайн мөргөлдөөнийг сонгоно (листенер — дотор div-д, туршилт солигдоход хамт устна)
    const rt = box?.firstElementChild; if (rt) rt.onclick = (ev) => { const tr = ev.target.closest?.("[data-ci]"); if (tr) { goTo(+tr.dataset.ci); X.step(1); } };
  }
  function focusLbl() {
    const c = list[focus];
    if (!c) { lf.show(false); return; }
    lf.pos = [Xm(c.p[0]), Ym(c.p[1]) + 0.1, Zm(c.p[2])]; setL(lf, `${c.id} · ${c.ty === "H" ? "Hard" : "Clearance"} · ${c.a.sh} ↔ ${c.b.sh} · ${valTxt(c)}`); lf.show(true);
  }
  function steps() {
    const inv = (id) => list.some((c) => c.a.id === id || c.b.id === id);
    if (!list.some((c) => c.a.id === "duct" && c.b.id[0] === "b")) X.step(2);
    if (!inv("cw") && !inv("hw") && !inv("tray")) X.step(3);
    if (!inv("sw")) X.step(4);
  }
  // параметр өөрчлөгдөхөд сонгосон хосыг (A|B) хадгална; шийдэгдсэн бол тойм горимд шилжинэ
  function update() { const f = list[focus], fk = f ? f.a.id + "|" + f.b.id : ""; geom(); list = test(); focus = fk ? list.findIndex((c) => c.a.id + "|" + c.b.id === fk) : -1; paint(); hyd = hydr(); ui(); focusLbl(); steps(); }
  function goTo(i) {
    focus = i; const c = list[i]; if (!c) return;
    X.look([Xm(c.p[0]), Ym(c.p[1]), Zm(c.p[2])], 6.5); paint(); focusLbl(); ui();
  }
  function focusOn(id) {
    X.step(0); const i = list.findIndex((c) => c.a.id === id || c.b.id === id);
    if (i < 0) { X.note(`${EL[id].n}: мөргөлдөөнгүй ✓`); return; }
    goTo(i);
  }
  const PN = { duct: "Т1", dEl: "Т1 h", dOff: "Т1 z", pEl: "В1/Т3 h", kEl: "К1 h", kI: "К1 i", tEl: "Тавиур h", tol: "хүлцэл", clr: "зай" };
  const pv = (k) => k === "duct" ? String(X.p.duct).replace("x", "×") : k === "kI" ? `${nf(+X.p.kI * 100, 1)} %` : k === "tol" || k === "clr" ? `${X.p[k]} мм` : nf(+X.p[k], 2);
  function rec() {
    const h = nH(), cN = list.length - h;
    const ch = lastP ? Object.keys(PN).filter((k) => lastP[k] !== X.p[k]).map((k) => `${PN[k]} ${pv(k)}`).join("; ") || "өөрчлөлтгүй" : "Анхны загвар";
    X.row([it, h, cN, h + cN, ch]); X.plot(0, it, h); X.plot(1, it, cN);
    lastP = Object.assign({}, X.p);
    return { h, cN, n: it++ };
  }
  const V = { pos: [1.8, 12.0, 15.5], target: [0, 3.4, 0] }; // 12 м коридор бүхэлдээ кадрт, таазны бүс дээрээс ба огтлолоор харагдана
  return {
    title: "Мөргөлдөөн илрүүлэх: бүтэц ба инженерийн шугамын зохицуулалт",
    goal: "Коридорын таазны бүсэд бүтцийн (хавтан, дам нуруу, хана, тааз) ба инженерийн шугамын (агаарын суваг, ус хангамж, бохир, кабелийн тавиур) загварыг нэгтгэж, OBB огтлолцлын тестээр hard ба clearance мөргөлдөөнийг илрүүлэх; шугамын өндөр, хэмжээ, байрлал, налууг өөрчилж мөргөлдөөнгүй болтол зохицуулах.",
    kit: ["Нэгтгэсэн загвар: бүтэц + агааржуулалт + ус хангамж, ариутгах татуурга + цахилгаан", "Мөргөлдөөн шалгагч: OBB/SAT, хүлцэл ба зай авах шаардлага", "Коридор: цэвэр өргөн 2.6 м, давхрын өндөр 3.9 м, хавтан 200 мм, ТБ дам нуруу 400×700, тааз +2.800", "Т1 агаар оруулах суваг, L = 2400 м³/ц", "Өлгүүр: M10 ороомог шон, траверс", "Мөргөлдөөний жагсаалт (BCF маягийн)"],
    theory: `<p><b>Hard clash</b> — хоёр элементийн эзлэхүүн огтлолцсон, нэвтрэлтийн гүн нь хүлцэлээс их. <b>Clearance (soft) clash</b> — огтлолцоогүй ч засвар үйлчилгээ, дулаалга, суурилуулалтад шаардлагатай зайнаас дөт; хүлцэлд багтах жижиг нэвтрэлтийг ч ийм гэж тооцно.</p>`
      + `<p><b>Тусгаарлах тэнхлэгийн теорем (SAT)</b>: хоёр гүдгэр биет огтлолцохгүй ⇔ тэдгээрийн проекц давхцахгүй тэнхлэг L оршино. Хоёр хайрцагт (OBB) 15 тэнхлэг шалгана — A-гийн 3, B-гийн 3, хос векторын үржвэр 9: r<sub>A</sub> = Σe<sub>i</sub>|u<sub>i</sub>·L|, g = |(c<sub>B</sub> − c<sub>A</sub>)·L| − r<sub>A</sub> − r<sub>B</sub>. max g &gt; 0 бол тусгаарлагдсан (зайн доод хязгаар), бүх g ≤ 0 бол нэвтрэлтийн гүн = min(−g). Дугуй хоолойг OBB-ээр ойролцоолно (аюулгүй талдаа).</p>`
      + `<p><b>Чөлөөт бүс</b>: дам нурууны доод +3.200, таазны дээд +2.820 → 380 мм. Хоёр талдаа 50 мм зай авахад 280 мм-ээс өндөр суваг дам нурууны доогуур багтахгүй тул сувгийн харьцааг өөрчилнө. Тэгш өнцөгт сувгийн хурд v = L/(3600·ab), гидравлик диаметр d<sub>h</sub> = 2ab/(a+b), эквивалент диаметр d<sub>e</sub> = 1.30·(ab)<sup>0.625</sup>/(a+b)<sup>0.25</sup>, үрэлтийн алдагдал R = λ/d<sub>h</sub>·ρv²/2, λ = 0.11·(Δ/d<sub>h</sub> + 68/Re)<sup>0.25</sup> (Альтшуль, Δ = 0.1 мм). Хавтгай суваг R ба төмрийн зарцуулалтыг (периметр 2(a+b)) нэмэгдүүлнэ.</p>`
      + `<p><b>Бохирын хоолой</b> өөрийн урсгалаар ажилладаг тул налуутай: DN110-д хэвийн налуу i = 0.02, хамгийн бага i = 0.012. 12 м-т i = 0.02 нь 240 мм уналт өгөх тул 380 мм бүсэд багтахгүй байж болно — налуу ба эхлэлийн өндрийг хамтад нь зохицуулна.</p>`
      + `<p>Ажлын урсгал (ISO 19650): загвар нэгтгэх → тест → мөргөлдөөнийг бүлэглэж хариуцагчид BCF-ээр илгээх → засвар → дахин тест, 0 болтол.</p>`,
    safety: "Бодит барилгад инженерийн шугамыг ТБ дам нуруугаар нэвтрүүлэх нүхийг зөвхөн бүтцийн инженерийн тооцоо, зөвшөөрлөөр гаргана; галын хаалт (EI) нэвтэрсэн нүхийг галд тэсвэртэй битүүмжлэлээр хаана. Цахилгааны кабелийн тавиурыг ус, бохирын хоолойн доор байрлуулахгүй. Таазны дээд бүсэд ажиллахдаа шат, хөдөлгөөнт тавцангийн аюулгүй ажиллагааг мөрдөнө.",
    steps: ["Загварыг эргүүлж, бүтэц ба инженерийн шугамыг танина (шугам дээр дарахад түүний мөргөлдөөн харагдана)", "«Дараагийн мөргөлдөөн»-өөр мөргөлдөөн бүрийг харж, шалтгааныг тодорхойлно",
      "Т1 сувгийн хэмжээ, өндөр, хөндлөн байрлалыг өөрчилж дам нуруутай мөргөлдөхгүй болгоно", "В1/Т3 хоолой, кабелийн тавиурыг тааз ба дам нурууны хоорондох бүсэд багтаана",
      "К1 бохирын налуу (i ≥ 0.012) ба эхлэлийн өндрийг зохицуулна", "«Шалгалт ажиллуулах»-аар дахин шалгаж, мөргөлдөөн 0 болтол давтана; давталтын графикийг тайлбарлана"],
    params: [
      { k: "duct", n: "Т1 сувгийн хэмжээ a×b, мм", opts: [["600x300", "600×300"], ["800x250", "800×250"], ["1000x200", "1000×200"], ["1250x160", "1250×160"]], v: "600x300" },
      { k: "dEl", n: "Т1 доод ирмэгийн өндөр", u: "м", min: 2.75, max: 3.4, step: 0.01, v: 2.95 },
      { k: "dOff", n: "Т1 хөндлөн шилжилт (тэнхлэгээс)", u: "м", min: -0.6, max: 0.6, step: 0.01, v: 0.15 },
      { k: "pEl", n: "В1/Т3 хоолойн тэнхлэгийн өндөр", u: "м", min: 2.85, max: 3.45, step: 0.01, v: 3.25 },
      { k: "kEl", n: "К1 эхлэлийн тэнхлэгийн өндөр (x = −6 м)", u: "м", min: 2.9, max: 3.5, step: 0.01, v: 3.3 },
      { k: "kI", n: "К1 налуу i", opts: [[0.012, "0.012 (хамгийн бага)"], [0.015, "0.015"], [0.02, "0.020 (хэвийн)"], [0.025, "0.025"]], v: 0.02 },
      { k: "tEl", n: "Кабелийн тавиурын доод өндөр", u: "м", min: 2.85, max: 3.45, step: 0.01, v: 3.12 },
      { k: "tol", n: "Hard хүлцэл", u: "мм", min: 0, max: 25, step: 1, v: 10 },
      { k: "clr", n: "Шаардлагатай зай (clearance)", u: "мм", min: 0, max: 100, step: 5, v: 50 },
      { k: "ceil", n: "Таазыг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Шалгалт ажиллуулах", icon: "check", pri: true }, { k: "next", n: "Дараагийн мөргөлдөөн", icon: "search" }, { k: "home", n: "Ерөнхий харагдац", icon: "eye" }],
    chart: { x: "Давталт №", y: "Мөргөлдөөн, ш", type: "both", xr: [0, null], yr: [0, null], series: [{ n: "Hard", c: "#dc2626" }, { n: "Clearance", c: "#f59e0b" }] },
    cols: ["Давталт", "Hard", "Clearance", "Нийт", "Өөрчлөлт"],
    view: V,
    reset() { it = 0; lastP = null; focus = -1; X.clearRows(); X.plotClear(); ceilM.visible = X.p.ceil !== false; ceilL.show(ceilM.visible); update(); rec(); X.result(null); if (list.length) { focus = 0; paint(); focusLbl(); ui(); } },
    onParam(k) { if (k === "ceil") { ceilM.visible = !!X.p.ceil; ceilL.show(ceilM.visible); return; } update(); },
    onAction(k) {
      if (k === "run") {
        const r = rec();
        if (!list.length) {
          X.result(`Давталт ${r.n}: <b>мөргөлдөөн 0</b> ✓ — Т1 ${A * 1000}×${B * 1000} мм (доод ирмэг +${(+X.p.dEl).toFixed(3)}, v = ${nf(hyd.v, 2)} м/с, R = ${nf(hyd.R, 2)} Па/м), В1/Т3 тэнхлэг +${(+X.p.pEl).toFixed(3)}, К1 i = ${ti} (+${swY(-XL).toFixed(3)} → +${swY(XL).toFixed(3)}), тавиур +${(+X.p.tEl).toFixed(3)}. Зохицуулалт ${r.n} давталтаар дууслаа.`);
          X.step(5); X.note("✅ Мөргөлдөөнгүй загвар");
        } else {
          const w = list.reduce((m, c) => (c.ty === "H" && (!m || c.v > m.v) ? c : m), null);
          X.result(`Давталт ${r.n}: Hard <b>${r.h}</b>, Clearance <b>${r.cN}</b>.${w ? ` Хамгийн гүн: ${w.id} ${w.a.sh} ↔ ${w.b.sh} — ${nf(w.v * 1000, 0)} мм.` : ""} Чөлөөт бүс: тааз +2.820 … дам нуруу +3.200 = 380 мм; Т1 ${A * 1000}×${B * 1000}: v = ${nf(hyd.v, 2)} м/с.`);
        }
      } else if (k === "next") {
        if (!list.length) { X.note("Мөргөлдөөн алга ✓"); return; }
        goTo((focus + 1) % list.length); X.step(1);
      } else if (k === "home") { focus = -1; paint(); focusLbl(); ui(); X.view(V.pos, V.target); }
    },
    tick(dt, t) { const s = 1 + 0.28 * Math.sin(t * 5); for (const m of MKS) if (m.visible) m.scale.setScalar(s * (m.userData.f || 1)); },
    read() {
      if (!hyd) return [];
      const h = nH();
      return [["Hard мөргөлдөөн", String(h)], ["Clearance", String(list.length - h)], ["Т1: хурд v", nf(hyd.v, 2), "м/с"], ["Т1: үрэлтийн алдагдал R", nf(hyd.R, 2), "Па/м"], ["Т1: эквивалент диаметр", nf(hyd.De * 1000, 0), "мм"],
        ["К1 төгсгөлийн өндөр (x = +6 м)", "+" + swY(XL).toFixed(3), "м"], ["Чөлөөт бүс (тааз → дам нуруу)", nf((SOF - CEIL) * 1000, 0), "мм"], ["Давталт", String(Math.max(0, it - 1))]];
    },
    snap: () => ({ it, focus }),
    load(s) { if (!s) return; it = s.it ?? it; focus = s.focus ?? -1; if (focus >= list.length) focus = -1; paint(); focusLbl(); ui(); },
    dispose() { const ls = [mkH, mkC]; for (const e of ALL) ls.push(...Object.values(e.mt)); freeMats(ls); },
  };
}
/* ======================= seq — 4D барилгажилт (CPM) ======================= */
// pre: [[өмнөх ажлын индекс, "FS"|"SS", lag өдөр]]; w — ажлын өртөг (сая ₮, S-муруйн жин); wk — өвлийн бүтээмжийн ангилал; dl — саатлын параметр
const TK = [
  { n: "Талбайн бэлтгэл, түр байгууламж", sh: "Талбайн бэлтгэл", D: 6, pre: [], w: 25 },
  { n: "Цамхаг кран угсрах", sh: "Цамхаг кран угсрах", D: 4, pre: [[0, "FS", 0]], w: 30 },
  { n: "Шороон ажил — суурийн нүх ухах", sh: "Шороон ажил (нүх)", D: 8, pre: [[0, "FS", 0]], w: 35, wk: "exc" },
  { n: "Суурь: бетон дэвсгэр, ТБ тусгаар суурь", sh: "Суурь", D: 14, pre: [[2, "FS", 0]], w: 95, wk: "conc", dl: "dW" },
  { n: "Буцаан дүүргэлт, шалны хавтан", sh: "Дүүргэлт, шалны хавтан", D: 7, pre: [[3, "FS", 0]], w: 45, wk: "conc" },
  { n: "Каркас: 1-р давхар (багана, дам нуруу, хавтан)", sh: "Каркас 1-р давхар", D: 14, pre: [[4, "FS", 0], [1, "FS", 0]], w: 110, wk: "conc", fr: 1 },
  { n: "Каркас: 2-р давхар", sh: "Каркас 2-р давхар", D: 14, pre: [[5, "FS", 0]], w: 110, wk: "conc", fr: 1 },
  { n: "Каркас: 3-р давхар, дээврийн хавтан", sh: "Каркас 3-р давхар", D: 14, pre: [[6, "FS", 0]], w: 120, wk: "conc", fr: 1 },
  { n: "Дээвэр: дулаалга, мембран, парапет", sh: "Дээвэр", D: 9, pre: [[7, "FS", 0]], w: 45, wk: "roof" },
  { n: "Гадна хана (өрлөг), фасадын дулаалга", sh: "Гадна хана, фасад", D: 30, pre: [[6, "FS", 0]], w: 125, wk: "mas" },
  { n: "Цонх захиалах, үйлдвэрлэх, нийлүүлэх", sh: "Цонх нийлүүлэлт", D: 45, pre: [[0, "FS", 0]], w: 0, dl: "dP" },
  { n: "Цонх, орцны хаалга суурилуулах", sh: "Цонх суурилуулах", D: 12, pre: [[9, "SS", 10], [10, "FS", 0]], w: 75 },
  { n: "Инженерийн шугам: халаалт, агааржуулалт, ус, цахилгаан", sh: "Инженерийн шугам", D: 24, pre: [[7, "FS", 0]], w: 140, dl: "dM" },
  { n: "Цамхаг кран буулгах", sh: "Кран буулгах", D: 3, pre: [[8, "FS", 0]], w: 12 },
  { n: "Дотор хана, засал чимэглэл", sh: "Дотор засал", D: 30, pre: [[11, "FS", 0], [12, "FS", 0], [8, "FS", 0]], w: 150 },
  { n: "Гадна тохижилт, зам талбай", sh: "Гадна тохижилт", D: 10, pre: [[9, "FS", 0], [13, "FS", 0]], w: 50 },
  { n: "Комисс хүлээн авах, ашиглалтад оруулах", sh: "Хүлээн авах", D: 4, pre: [[14, "FS", 0], [15, "FS", 0]], w: 5 },
];
const WKF = { exc: 1.5, conc: 1.35, mas: 1.3, roof: 1.25 }, WINTER = [11, 12, 1, 2, 3];
const START = { 4: [2027, 3, 1], 6: [2027, 5, 1], 8: [2027, 7, 2], 10: [2027, 9, 1] };
const MON = ["", "1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"];
// ажлын календарь: долоо хоногт 6 ажлын өдөр (ням гараг амарна)
function calDays(sm) {
  const s = START[sm] || START[4], out = [], dt = new Date(Date.UTC(s[0], s[1], s[2]));
  for (let n = 0; out.length < 420 && n < 1000; n++) { if (dt.getUTCDay() !== 0) out.push([dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()]); dt.setUTCDate(dt.getUTCDate() + 1); }
  return out;
}
const dTxt = (c) => c ? `${c[0]}.${String(c[1]).padStart(2, "0")}.${String(c[2]).padStart(2, "0")}` : "—";
function cpmCalc(P) {
  const n = TK.length, D = [], ES = [], EF = [], LS = [], LF = [], TF = [], FF = [], win = [], cal = calDays(+P.start || 4);
  for (let i = 0; i < n; i++) {
    const t = TK[i]; let es = 0;
    for (const [j, ty, lag] of t.pre) es = Math.max(es, ty === "SS" ? ES[j] + lag : EF[j] + lag);
    let d = t.fr ? (+P.crew === 2 ? 9 : 14) : t.D, wd = 0;
    // өвлийн бүтээмж — календарийн өдөр бүрээр: 11–3-р сард хийгдэх өдөр бүр ажлын 1/k хэсгийг л гүйцэтгэнэ
    if (t.wk) { let rem = d, k = es; while (rem > 1e-9 && k - es < 400) { const w = WINTER.includes(cal[Math.min(k, cal.length - 1)][1]); if (w) wd++; rem -= w ? 1 / WKF[t.wk] : 1; k++; } d = k - es; }
    if (t.dl) d += clamp(Math.round(+P[t.dl] || 0), 0, 200);
    ES[i] = es; D[i] = Math.max(1, d); EF[i] = es + D[i]; win[i] = wd > 0;
  }
  const end = Math.max(...EF);
  for (let i = n - 1; i >= 0; i--) {
    let lf = end, ff = end - EF[i];
    for (let j = i + 1; j < n; j++) for (const [p, ty, lag] of TK[j].pre) if (p === i) {
      lf = Math.min(lf, ty === "SS" ? LS[j] - lag + D[i] : LS[j] - lag);
      ff = Math.min(ff, ty === "SS" ? ES[j] - lag - ES[i] : ES[j] - lag - EF[i]);
    }
    LF[i] = lf; LS[i] = lf - D[i]; TF[i] = LS[i] - ES[i]; FF[i] = Math.max(0, ff);
  }
  const crit = TF.map((v) => v <= 1e-9), cp = [];
  for (let i = 0; i < n; i++) if (crit[i]) cp.push(i + 1);
  const wsum = TK.reduce((s, t) => s + t.w, 0), curve = (st) => { const pts = []; for (let d = 0; d <= end; d++) { let s = 0; for (let i = 0; i < n; i++) s += TK[i].w * clamp((d - st[i]) / D[i], 0, 1); pts.push([d, +(100 * s / wsum).toFixed(2)]); } return pts; };
  return { D, ES, EF, LS, LF, TF, FF, crit, end, cal, win, cp: cp.join("→"), pES: curve(ES), pLS: curve(LS) };
}
function SEQ(X) {
  const S = 0.36, OX = -3.6, OZ = 0.2, G0 = 0.72; // масштаб 1:28
  const Xm = (x) => OX + (x - 9) * S, Ym = (y) => G0 + (y + 0.3) * S, Zm = (z) => OZ + (5.4 - z) * S;
  const MT = mkMats(X), GH = X.mat("#9aa8bb", { op: 0.12 }), ACT = X.mat("#fb923c", { e: "#f97316", ei: 0.45, r: 0.6 }), ACTG = X.mat("#fdba74", { op: 0.55, e: "#f97316", ei: 0.4 });
  // — талбай: хөрс, суурийн нүх (налуугүй, бэхэлгээтэй гэж үзэв) —
  const PX0 = Xm(-1.6), PX1 = Xm(19.6), PZ0 = Zm(12.4), PZ1 = Zm(-1.6), PY = Ym(-1.6), SX0 = -7.9, SX1 = 1.95, SZ0 = -3.25, SZ1 = 3.15, hh = G0 - PY;
  const soilB = X.mat("#8d7151", { r: 1 }), soilM = X.mat("#b09470", { r: 1 });
  X.add(X.box(SX1 - SX0, PY, SZ1 - SZ0, soilB), (SX0 + SX1) / 2, 0, (SZ0 + SZ1) / 2);
  X.add(X.box(PX0 - SX0, hh, SZ1 - SZ0, soilM), (SX0 + PX0) / 2, PY, (SZ0 + SZ1) / 2);
  X.add(X.box(SX1 - PX1, hh, SZ1 - SZ0, soilM), (PX1 + SX1) / 2, PY, (SZ0 + SZ1) / 2);
  X.add(X.box(PX1 - PX0, hh, SZ1 - PZ1, soilM), (PX0 + PX1) / 2, PY, (PZ1 + SZ1) / 2);
  X.add(X.box(PX1 - PX0, hh, PZ0 - SZ0, soilM), (PX0 + PX1) / 2, PY, (SZ0 + PZ0) / 2);
  const plug = X.add(X.box(PX1 - PX0, hh, PZ1 - PZ0, soilM), (PX0 + PX1) / 2, PY, (PZ0 + PZ1) / 2);
  X.tag(plug, "Суурийн нүх: −1.600 хүртэл ухна, дараа нь буцаан дүүргэнэ");
  const paveF = X.add(X.box(PX1 - PX0, 0.02, SZ1 - PZ1 - 0.06, "#4b5563", { r: 0.9 }), (PX0 + PX1) / 2, G0, (PZ1 + SZ1) / 2);
  const paveR = X.add(X.box(SX1 - PX1 - 0.08, 0.02, 4.6, "#6b7280", { r: 0.9 }), (PX1 + SX1) / 2, G0, 0.75);
  // материалын овоолго (арматур, хэвний хавтан)
  const stock = [];
  for (let i = 0; i < 3; i++) stock.push(X.add(X.box(0.5, 0.06, 0.9, "#7c2d12", { m: 0.5 }), 1.42, G0 + i * 0.06, -1.45));
  for (let i = 0; i < 4; i++) stock.push(X.add(X.box(0.42, 0.04, 0.62, i % 2 ? "#ca8a04" : "#a16207"), 1.42, G0 + 0.18 + i * 0.04, -1.45));
  stock.forEach((m) => X.tag(m, "Материалын талбай: арматур A500C, хэвний фанер"));
  // — барилга (BIM элемент ↔ ажил) —
  const spec = bldSpec(3, "rc", "b380"), M4 = [];
  for (const e of spec.els) {
    const o = elMesh(e, S, Xm, Ym, Zm, MT); X.g.add(o.g); M4.push(o);
    let ti = 0, p = [0, 1], cr = 0;
    switch (e.kind) {
      case "ftg": ti = 3; p = [0, 0.75]; break;
      case "fbeam": ti = 3; p = [0.7, 1]; break;
      case "gslab": ti = 4; p = [0.45, 1]; break;
      case "col": ti = 4 + e.lvl; p = [0, 0.42]; cr = 1; break;
      case "stair": ti = 4 + e.lvl; p = [0.38, 0.55]; cr = 1; break;
      case "beam": ti = 3 + e.lvl; p = [0.42, 0.72]; cr = 1; break;
      case "slab": case "rslab": ti = 3 + e.lvl; p = [0.7, 1]; cr = 1; break;
      case "ewall": ti = 9; p = [e.st / 3, (e.st + 1) / 3]; cr = 1; break;
      case "win": ti = 11; p = [e.st * 0.3, e.st * 0.3 + 0.3]; break;
      case "door": if (e.sub === "ent") { ti = 11; p = [0.9, 1]; } else { ti = 14; p = [0.5, 0.85]; } break;
      case "swall": case "pwall": ti = 14; p = [e.st * 0.15, e.st * 0.15 + 0.2]; break;
      case "para": ti = 8; p = [0, 0.45]; cr = 1; break;
      case "roof": ti = 8; p = [0.35, 1]; break;
    }
    Object.assign(o, { ti, p, cr, s4: -1, t0: 0, t1: 1 });
    X.tag(o.g, `${e.name} — ажил ${ti + 1}: ${TK[ti].sh}`);
  }
  { const gr = {};
    for (const o of M4) (gr[`${o.ti}|${o.p[0]}|${o.p[1]}`] ||= []).push(o);
    for (const k in gr) { const g = gr[k]; g.sort((a, b) => a.g.position.x - b.g.position.x || b.g.position.z - a.g.position.z); g.forEach((o, i) => { o.f0 = o.p[0] + (o.p[1] - o.p[0]) * i / g.length; o.f1 = o.p[0] + (o.p[1] - o.p[0]) * Math.min(1, (i + 2.5) / g.length); }); } }
  // — цамхаг кран —
  const CX = 1.2, CZ = -2.55, MH = 15 * S, JL = 26 * S, CJ = 8 * S, CB = G0 + 0.12, CY = CB + MH, PARK = Math.atan2(-(OZ - CZ), OX - CX);
  function lattice(rx, ry, horiz) {
    const cv = canvas(64, 64), c = cv.getContext("2d"); c.strokeStyle = "#fff"; c.lineCap = "square";
    c.lineWidth = 9; c.beginPath();
    if (horiz) { c.moveTo(0, 4); c.lineTo(64, 4); c.moveTo(0, 60); c.lineTo(64, 60); } else { c.moveTo(4, 0); c.lineTo(4, 64); c.moveTo(60, 0); c.lineTo(60, 64); }
    c.stroke(); c.lineWidth = 5; c.beginPath();
    if (horiz) { c.moveTo(0, 60); c.lineTo(32, 4); c.lineTo(64, 60); } else { c.moveTo(4, 64); c.lineTo(60, 32); c.lineTo(4, 0); c.moveTo(0, 2); c.lineTo(64, 2); }
    c.stroke();
    const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry);
    return new T.MeshStandardMaterial({ map: t, color: X.col("#f5c518"), alphaTest: 0.45, side: T.DoubleSide, roughness: 0.5, metalness: 0.25 });
  }
  const cBase = X.add(X.box(0.95, 0.12, 0.95, "#9ca3af", { r: 0.8 }), CX, G0, CZ);
  const mast = X.add(X.box(0.58, MH, 0.58, lattice(1, Math.round(MH / 0.58), false)), CX, CB, CZ);
  const slew = new T.Group(); slew.position.set(CX, CY, CZ); X.g.add(slew);
  slew.add(X.cyl(0.36, 0.36, 0.14, "#374151", { m: 0.4, r: 0.4 }));
  const cab = X.box(0.34, 0.3, 0.3, "#facc15", { r: 0.45 }); cab.position.set(0.12, 0.14, 0.42); slew.add(cab);
  const cabW = X.box(0.02, 0.17, 0.24, "#1e3a5f", { r: 0.15, m: 0.3 }); cabW.position.set(0.3, 0.22, 0.42); slew.add(cabW);
  const head = X.cyl(0.03, 0.27, 1.15, "#facc15", { seg: 4, r: 0.45 }); head.position.y = 0.14; head.rotation.y = Math.PI / 4; slew.add(head);
  const jib = X.box(JL, 0.34, 0.34, lattice(Math.round(JL / 0.34), 1, true)); jib.position.set(0.2 + JL / 2, 0.14, 0); slew.add(jib);
  const cjb = X.box(CJ, 0.28, 0.34, lattice(Math.round(CJ / 0.3), 1, true)); cjb.position.set(-0.2 - CJ / 2, 0.16, 0); slew.add(cjb);
  for (let i = 0; i < 3; i++) { const w = X.box(0.2, 0.5, 0.42, "#9ca3af", { r: 0.85 }); w.position.set(-CJ + 0.05 + i * 0.22, -0.34, 0); slew.add(w); }
  const pend = (bx, by) => { const m = X.cyl(0.012, 0.012, 1, "#475569", { seg: 6 }); slew.add(m); seg(m, 0, 1.29, 0, bx, by, 0); };
  pend(0.2 + JL * 0.62, 0.48); pend(-0.2 - CJ + 0.12, 0.44);
  const trolley = X.box(0.3, 0.1, 0.36, "#374151", { m: 0.4 }); slew.add(trolley);
  const rope = X.cyl(0.008, 0.008, 1, "#111827", { seg: 5 }); slew.add(rope);
  const hook = new T.Group(); slew.add(hook);
  hook.add(X.box(0.16, 0.16, 0.12, "#f59e0b", { r: 0.5 }));
  const hk = X.cyl(0.0, 0.035, 0.1, "#374151", { m: 0.5 }); hk.position.y = -0.1; hook.add(hk);
  const bucket = X.cyl(0.13, 0.08, 0.24, "#6b7280", { m: 0.4, r: 0.5 }); bucket.position.y = -0.36; hook.add(bucket);
  X.tag(mast, "Цамхаг кран: өндөр 16 м, сум 26 м, даац 6 т (r ≤ 10 м), 60 т·м");
  // — бетон зөөвөрлөх машин —
  const truck = new T.Group(); truck.position.set(1.08, G0, 1.2); X.g.add(truck);
  { const ch = X.box(0.84, 0.12, 3.0, "#374151", { m: 0.4 }); ch.position.y = 0.2; truck.add(ch); }
  { const cb = X.box(0.84, 0.6, 0.72, "#e5e7eb", { r: 0.4 }); cb.position.set(0, 0.32, 1.12); truck.add(cb); const wd = X.box(0.72, 0.22, 0.02, "#1e3a5f", { r: 0.15 }); wd.position.set(0, 0.62, 1.49); truck.add(wd);
    [1.05, -0.45, -1.05].forEach((z) => [-0.42, 0.42].forEach((x) => { const wh = X.cyl(0.2, 0.2, 0.14, "#111827", { r: 0.8 }); wh.rotation.z = Math.PI / 2; wh.position.set(x + (x > 0 ? -0.07 : 0.07), 0.2, z); truck.add(wh); })); }
  const drumG = new T.Group(); drumG.position.set(0, 0.78, -0.35); drumG.rotation.x = Math.PI / 2 + 0.2; truck.add(drumG);
  const drum = new T.Mesh(new T.CylinderGeometry(0.42, 0.28, 1.7, 18), X.mat("#f97316", { r: 0.45 })); drumG.add(drum);
  X.tag(truck, "Бетон зөөвөрлөх машин (миксер) — бетоны ажлын үед");
  // — монитор (Гант график) —
  const mon = X.monitor({ w: 5.0, h: 3.2 }); X.add(mon.g, 5.0, 0, 0.3, -0.22); X.tag(mon.g, "Монитор — Гант график (CPM), критик зам улаанаар");
  const craneL = X.label("Цамхаг кран · сум 26 м", [CX, CY + 1.45, CZ]), nowL = X.label("", [OX, Ym(12.8), OZ], { cls: "big" });

  let C = null, dayF = 72, playing = false, dirty = true, lastDay = -1, gDay = -1, gT = 0, actKey = "", lastInt = -1, scen = 0, base0 = null;
  let ang = PARK, cr = 3, hy = -1.2, tgt = null;
  const prog = (i) => clamp((dayF - C.ES[i]) / C.D[i], 0, 1);
  function sched4D() {
    for (const o of M4) {
      const es = C.ES[o.ti], d = C.D[o.ti]; let t0 = es + d * o.f0, t1 = es + d * o.f1;
      if (o.e.kind === "ewall" || o.e.kind === "win") t0 = Math.max(t0, C.EF[5 + o.e.st]); // давхрын каркас дууссаны дараа
      if (o.e.kind === "win") t0 = Math.max(t0, C.ES[9] + C.D[9] * (o.e.st + 0.7) / 3);
      if (t1 < t0 + 0.3) t1 = t0 + 0.3; o.t0 = t0; o.t1 = t1;
    }
    dirty = true;
  }
  function upd4D() {
    const d = dayF, gh = !!X.p.ghost;
    for (const o of M4) {
      let s4, g = 1;
      if (d < o.t0) s4 = gh ? 1 : 0; else if (d < o.t1) { s4 = 2; g = (d - o.t0) / (o.t1 - o.t0); } else s4 = 3;
      // нуугдсан элементийн mesh-ийг ч нууна — эс тэгвээс raycast хүрч, үл харагдах элементийн шошго гарна
      if (s4 === 0) { if (o.g.visible) setVis(o.g, false); o.s4 = 0; continue; }
      if (!o.g.visible) setVis(o.g, true);
      const sc = s4 === 2 ? Math.max(0.03, ease(g)) : 1;
      if (o.e.grow === "y") o.g.scale.y = sc; else if (o.e.grow === "x") o.g.scale.x = sc; else if (o.e.grow === "z") o.g.scale.z = sc;
      if (o.s4 !== s4) { o.s4 = s4; for (const q of o.meshes) { const gl = q.k === "glass"; q.m.material = s4 === 1 ? GH : s4 === 2 ? (gl ? ACTG : ACT) : MT[q.k]; q.m.castShadow = s4 >= 2 && !gl; } }
    }
    const pe = prog(2), pb = prog(4);
    plug.scale.y = Math.max(0.002, pe < 1 ? 1 - pe : clamp(pb / 0.45, 0, 1));
    let conc = false; for (const i of [3, 4, 5, 6, 7]) if (d >= C.ES[i] && d < C.EF[i]) conc = true;
    if (truck.visible !== conc) setVis(truck, conc);
    const pz = prog(15); paveF.visible = pz > 0.3; paveR.visible = pz > 0.6;
    const st = d >= C.ES[0] + 2 && pz < 0.6; for (const m of stock) m.visible = st;
  }
  function drawGantt() {
    const c = mon.ctx, W = mon.W, Hh = mon.H, n = TK.length, x0 = 318, x1 = W - 22, top = 96, rh = Math.floor((Hh - top - 48) / n), Dm = Math.max(40, Math.ceil((C.end + 6) / 20) * 20), xd = (v) => x0 + (x1 - x0) * v / Dm, di = Math.floor(dayF);
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, Hh);
    c.fillStyle = "#14532d"; c.fillRect(0, 0, W, 58);
    tx(c, "4D төлөвлөгөө · Гант график (CPM)", 20, 30, { s: 27, w: 800, c: "#fff" });
    tx(c, `Өдөр ${di} / ${C.end} · ${dTxt(C.cal[Math.min(di, C.end - 1)])}`, W - 20, 30, { s: 20, w: 700, c: "#bbf7d0", a: "right" });
    for (let v = 0; v <= Dm; v += 20) { const x = xd(v); c.fillStyle = "#1e293b"; c.fillRect(x, top - 6, 1.5, rh * n + 6); tx(c, String(v), x, top - 18, { s: 15, c: "#94a3b8", a: "center" }); }
    for (let i = 0; i < n; i++) {
      const y = top + i * rh, cy = y + rh / 2, crit = C.crit[i], b0 = xd(C.ES[i]), b1 = xd(C.EF[i]), bh = rh * 0.58;
      if (i % 2) { c.fillStyle = "rgba(148,163,184,.07)"; c.fillRect(8, y, W - 16, rh); }
      fitTx(c, `${i + 1}. ${TK[i].sh}`, 14, cy, x0 - 26, { s: 17, w: crit ? 800 : 600, c: crit ? "#fca5a5" : "#e2e8f0" });
      if (C.TF[i] > 0) { const xl = xd(C.LF[i]); c.strokeStyle = "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(b1, cy); c.lineTo(xl, cy); c.stroke(); c.fillStyle = "#64748b"; c.fillRect(xl - 1.5, cy - bh / 3, 3, bh * 2 / 3); }
      c.fillStyle = crit ? "#991b1b" : "#1e40af"; rr(c, b0, cy - bh / 2, Math.max(4, b1 - b0), bh, 4); c.fill();
      const pe = clamp((dayF - C.ES[i]) / C.D[i], 0, 1);
      if (pe > 0) { c.fillStyle = crit ? "#f87171" : "#60a5fa"; rr(c, b0, cy - bh / 2, Math.max(4, (b1 - b0) * pe), bh, 4); c.fill(); }
      if (C.win[i]) { c.strokeStyle = "#7dd3fc"; c.lineWidth = 3; rr(c, b0, cy - bh / 2, Math.max(4, b1 - b0), bh, 4); c.stroke(); }
    }
    const xt = xd(Math.min(dayF, Dm)); c.strokeStyle = "#facc15"; c.lineWidth = 3; c.setLineDash([9, 6]); c.beginPath(); c.moveTo(xt, top - 8); c.lineTo(xt, top + rh * n); c.stroke(); c.setLineDash([]);
    const fy = Hh - 24;
    tx(c, `T = ${C.end} ажлын өдөр · ${dTxt(C.cal[0])} → ${dTxt(C.cal[C.end - 1])}`, 14, fy, { s: 18, w: 700, c: "#e2e8f0" });
    fitTx(c, `Критик зам: ${C.cp}`, W - 14, fy, 470, { s: 18, w: 800, c: "#fca5a5", a: "right" });
    mon.refresh();
  }
  function cpmUI(force) {
    let key = ""; for (let i = 0; i < TK.length; i++) key += dayF >= C.ES[i] && dayF < C.EF[i] ? "1" : "0";
    if (!force && key === actKey) return; actKey = key;
    const th = (s, al = "right") => `<th style="padding:3px 4px;text-align:${al}">${s}</th>`;
    X.ui(`<div style="font-size:11.5px;line-height:1.3"><div style="margin-bottom:5px"><b>CPM хүснэгт</b> · T = <b>${C.end}</b> ажлын өдөр · <span style="color:#b91c1c;font-weight:800">улаан — критик (TF = 0)</span> · <span style="background:#fef3c7;padding:0 4px">шар — өнөөдөр явагдаж буй</span></div>`
      + `<table style="width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums"><tr style="background:#f1f5f9">${th("№", "left")}${th("Ажил ← өмнөх", "left")}${th("D")}${th("ES")}${th("EF")}${th("LS")}${th("LF")}${th("TF")}${th("FF")}</tr>`
      + TK.map((t, i) => `<tr style="border-top:1px solid #eef2f7;${key[i] === "1" ? "background:#fef3c7;" : ""}${C.crit[i] ? "color:#b91c1c;font-weight:800;" : ""}"><td style="padding:2px 4px">${i + 1}</td><td style="padding:2px 4px">${esc(t.sh)}${C.win[i] ? " ❄" : ""}`
        + `${t.pre.length ? `<span style="color:#94a3b8;font-weight:600"> ← ${t.pre.map(([j, ty, lag]) => `${j + 1}${ty === "SS" ? " SS+" + lag : ""}`).join(", ")}</span>` : ""}</td>`
        + [C.D[i], C.ES[i], C.EF[i], C.LS[i], C.LF[i], C.TF[i], C.FF[i]].map((v) => `<td style="padding:2px 4px;text-align:right">${v}</td>`).join("") + `</tr>`).join("") + `</table></div>`);
  }
  function curves() { X.plotSet(0, C.pES); X.plotSet(1, C.pLS); X.chartCfg({ xr: [0, Math.max(10, C.end)], lines: [{ x: Math.min(dayF, C.end), n: "өнөөдөр", c: "#0f172a" }] }); }
  function sched() { C = cpmCalc(X.p); sched4D(); curves(); drawGantt(); gDay = Math.floor(dayF); cpmUI(true); nowTxt(); }
  function nowTxt() {
    const di = Math.floor(dayF), act = []; for (let i = 0; i < TK.length; i++) if (dayF >= C.ES[i] && dayF < C.EF[i]) act.push(TK[i].sh);
    setL(nowL, di >= C.end ? `Өдөр ${di} · Барилга ашиглалтад орсон` : `Өдөр ${di} · ${act.slice(0, 2).join(" + ") || "—"}`);
  }
  const pvAt = (d) => C.pES[clamp(Math.round(d), 0, C.pES.length - 1)][1];
  function craneTick(dt) {
    const ce = prog(1), cd = prog(13);
    mast.visible = ce > 0 && cd < 1; mast.scale.y = Math.max(0.002, cd > 0 ? 1 - cd : Math.min(1, ce / 0.8));
    slew.visible = ce >= 0.8 && cd <= 0; craneL.show(slew.visible);
    tgt = null;
    if (slew.visible) for (const o of M4) if (o.cr && dayF >= o.t0 && dayF < o.t1 && (!tgt || o.t0 > tgt.t0)) tgt = o;
    let ta = PARK, tr = 3, ty = -1.3;
    if (tgt) { const dx = tgt.g.position.x - CX, dz = tgt.g.position.z - CZ; ta = Math.atan2(-dz, dx); tr = clamp(Math.hypot(dx, dz), 0.7, JL); ty = clamp(tgt.g.position.y + tgt.h * Math.min(1, tgt.g.scale.y) + 0.45 - CY, G0 + 0.45 - CY, -0.35); }
    const da = Math.atan2(Math.sin(ta - ang), Math.cos(ta - ang)); ang += clamp(da, -0.9 * dt, 0.9 * dt); slew.rotation.y = ang;
    cr += (tr - cr) * Math.min(1, dt * 1.6); hy += (ty - hy) * Math.min(1, dt * 1.6);
    trolley.position.set(cr, 0.04, 0); hook.position.set(cr, hy, 0); rope.position.set(cr, hy + 0.16, 0); rope.scale.y = Math.max(0.01, 0.04 - (hy + 0.16));
    bucket.visible = !!tgt;
  }
  function stopPlay() { playing = false; X.act("play", { on: false, n: "Тоглуулах", icon: "play" }); }
  function summary() {
    const w = C.win.map((v, i) => (v ? i + 1 : 0)).filter(Boolean);
    return `T = <b>${C.end} ажлын өдөр</b> (${dTxt(C.cal[0])} → <b>${dTxt(C.cal[C.end - 1])}</b>), критик зам: <b>${C.cp}</b>. Нөөц: цонх нийлүүлэлт TF = ${C.TF[10]}, гадна хана TF = ${C.TF[9]}, кран угсралт TF = ${C.TF[1]} өдөр.`
      + (w.length ? ` ❄ Өвлийн сард (11–3) хийгдэх хэсэгтэй ажил: ${w.join(", ")} (бүтээмж буурч, хугацаа уртассан).` : "");
  }
  function rec(quiet) {
    scen++; if (base0 == null) base0 = C.end;
    X.row([scen, MON[+X.p.start] || "—", `${X.p.crew}`, `${X.p.dW}/${X.p.dP}/${X.p.dM}`, C.end, dTxt(C.cal[C.end - 1]), C.cp]);
    if (!quiet) { X.step(0); X.step(1); X.result(`Хувилбар ${scen}: ${summary()}${scen > 1 ? ` Анхны хувилбараас ${C.end - base0 >= 0 ? "+" : "−"}${Math.abs(C.end - base0)} өдөр.` : ""}`); }
  }
  return {
    title: "4D барилгажилтын төлөвлөлт: CPM, Гант график, цамхаг кран",
    goal: "3 давхар каркас барилгын ажлын жагсаалт, үргэлжлэх хугацаа, хамаарлаас критик замын аргаар (CPM) эрт/хожуу хугацаа, нөөц хугацаа, критик замыг тодорхойлж, 4D загвараар барилгажилтын дарааллыг дүрслэх; саатал, бригадын тоо, өвлийн нөхцөл нийт хугацаанд хэрхэн нөлөөлөхийг шинжлэх.",
    kit: ["4D BIM загвар (3D элемент ↔ ажил): 18.0 × 10.8 м, 3 давхар, цутгамал ТБ каркас", "Ажлын жагсаалт — 17 ажил, FS/SS + lag хамаарал", "CPM тооцоолуур, Гант график (монитор), S-муруй", "Цамхаг кран: сум 26 м, даац 6 т (r ≤ 10 м), ачааны момент 60 т·м", "Ажлын календарь: долоо хоногт 6 ажлын өдөр, 2027 он"],
    theory: `<p><b>Критик замын арга (CPM).</b> Урагш тооцоо: ES<sub>j</sub> = max(EF<sub>i</sub> + lag) (FS — дуусгаад эхлэх), ES<sub>j</sub> = max(ES<sub>i</sub> + lag) (SS — эхлүүлээд эхлэх); EF = ES + D. Ухрах тооцоо: LF<sub>i</sub> = min(LS<sub>j</sub> − lag) (FS), LF<sub>i</sub> = min(LS<sub>j</sub> − lag) + D<sub>i</sub> (SS); LS = LF − D.</p>`
      + `<p>Нийт нөөц <b>TF = LS − ES</b>, чөлөөт нөөц FF = min(ES<sub>j</sub> − lag − EF<sub>i</sub>). TF = 0 ажлууд критик зам үүсгэнэ — тэдгээрийн саатал төслийн хугацааг шууд уртасгана; нөөцтэй ажлын саатал TF-ээс хэтэрвэл тэр ажил критик болно.</p>`
      + `<p><b>4D BIM</b> — 3D элемент бүрийг хуваарийн ажилтай холбож барилгажилтыг хугацааны дагуу дүрсэлнэ: дараалал, кран ба талбайн зохион байгуулалт, логикийн алдааг (жишээ нь өрлөг каркаснаас түрүүлэх) урьдчилан илрүүлнэ. Өнгө: улбар шар — угсарч буй, саарал тунгалаг — төлөвлөсөн.</p>`
      + `<p><b>S-муруй</b>: PV(t) = Σw<sub>i</sub>·min(1, max(0, (t − S<sub>i</sub>)/D<sub>i</sub>)) / Σw (w — ажлын өртөг). ES ба LS хуваарийн муруйн хоорондох «гадил» мужид бодит гүйцэтгэл байх ёстой.</p>`
      + `<p><b>Өвлийн нөхцөл (Улаанбаатар)</b>: 11–3-р сард агаарын дундаж температур 0 °C-аас доош (1-р сард ≈ −21 °C) — бетоныг халаах (электрод, дулаан хашаа, хүйтэнд тэсвэртэй нэмэлт), хөлдсөн хөрс ухах, өвлийн өрлөг шаардлагатай тул бүтээмж буурна: шороо ×1.5, бетон ×1.35, өрлөг ×1.3, дээвэр ×1.25. Хугацааг ажлын календараар тооцно: өвлийн сард тохиох ажлын өдөр бүр ажлын 1/k хэсгийг гүйцэтгэнэ (D = Σ өдөр, Σ(1 эсвэл 1/k) = D<sub>0</sub>) — ажил эхлэх сар өөрчлөгдөхөд хугацаа, критик зам өөрчлөгдөнө.</p>`
      + `<p><b>Кран</b>: даацын график Q(r) = min(6 т; 60 т·м / r); бетоны 0.75 м³ хувин ≈ 2.15 т — 26 м радиуст Q = 2.3 т.</p>`,
    safety: "Цамхаг краны ажиллах бүсийг (сумын радиус + ачаа унах бүс) хашиж, ачааг хүний дээгүүр зөөхгүй; салхи 15 м/с-ээс хүчтэй үед өргөлтийг зогсооно. Кран угсрах, буулгах ажлыг зөвшөөрөлтэй мэргэжлийн баг гүйцэтгэнэ. Суурийн нүхний хананы налуу, бэхэлгээг хөрсний төрлөөр тогтооно. Өвлийн бетон халаалтад цахилгааны аюулгүй ажиллагааг мөрдөнө.",
    steps: ["Ажлын жагсаалт, үргэлжлэх хугацаа ба хамаарлыг (FS, SS + lag) CPM хүснэгтээс судална", "«Хувилбар бүртгэх» — нийт хугацаа, дуусах огноо, критик замыг хүснэгтэд бүртгэнэ",
      "Хугацааны шугамыг гүйлгэж эсвэл «Тоглуулах»-аар 4D барилгажилт, кран, нүхний ажлыг ажиглана", "Саатлын параметрийг өөрчилж нийт хугацаа ба критик зам хэрхэн өөрчлөгдөхийг шинжилнэ (нөөцтэй ажлыг олно)",
      "Ажил эхлэх сар ба каркасын бригадын тоог өөрчилж өвлийн нөхцөл, нөөцийн нөлөөг үнэлнэ", "Төсөл дуустал тоглуулж, S-муруйгаар (ES/LS) төлөвлөсөн гүйцэтгэлийн хүрээг тайлбарлана"],
    params: [
      { k: "day", n: "Хугацааны шугам", u: "ажлын өдөр", min: 0, max: 300, step: 1, v: 72 },
      { k: "start", n: "Ажил эхлэх сар (2027 он)", opts: [[4, "4-р сар — барилгын улирал"], [6, "6-р сар"], [8, "8-р сар"], [10, "10-р сар — өвөл рүү"]], v: 4 },
      { k: "crew", n: "Каркасын бригад", opts: [[1, "1 бригад — 14 өдөр/давхар"], [2, "2 бригад — 9 өдөр/давхар"]], v: 1 },
      { k: "dW", n: "Цаг агаарын саатал (суурь)", u: "өдөр", min: 0, max: 20, step: 1, v: 0 },
      { k: "dP", n: "Цонх нийлүүлэлтийн саатал", u: "өдөр", min: 0, max: 60, step: 1, v: 0 },
      { k: "dM", n: "Инженерийн шугамын саатал", u: "өдөр", min: 0, max: 20, step: 1, v: 0 },
      { k: "ghost", n: "Төлөвлөсөн элементийг сүүдэрлэх", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх (CPM)", icon: "rec" }, { k: "wk", n: "+1 долоо хоног", icon: "plus" }, { k: "play", n: "Тоглуулах", icon: "play", pri: true }],
    chart: { x: "Ажлын өдөр", y: "Төлөвлөсөн гүйцэтгэл, %", type: "line", yr: [0, 100], series: [{ n: "ES (эрт)", c: "#2563eb" }, { n: "LS (хожуу)", c: "#e11d48" }] },
    cols: ["Хувилбар", "Эхлэх", "Бриг.", "Саатал С/Ц/И", "T, өдөр", "Дуусах", "Критик зам"],
    view: { pos: [0.2, 8.4, 18.0], target: [-0.7, 2.9, 0] },
    reset() {
      playing = false; dayF = clamp(+X.p.day || 0, 0, 300); scen = 0; base0 = null; X.clearRows();
      for (const m of [mast, jib, cjb]) m.castShadow = false;
      sched(); rec(true); X.result(null); stopPlay();
    },
    onParam(k) {
      if (!C) return;
      if (k === "day") { dayF = clamp(+X.p.day || 0, 0, 300); X.step(2); dirty = true; return; }
      if (k === "ghost") { for (const o of M4) o.s4 = -1; dirty = true; return; }
      sched();
      if (k === "dW" || k === "dP" || k === "dM") X.step(3);
      if (k === "start" || k === "crew") X.step(4);
    },
    onAction(k) {
      if (!C) return;
      if (k === "play") {
        if (playing) stopPlay();
        else { if (dayF >= C.end) dayF = 0; playing = true; X.step(2); X.act("play", { on: true, n: "Зогсоох", icon: "pause" }); }
      } else if (k === "wk") { dayF = Math.min(300, Math.floor(dayF) + 6); X.setParam("day", Math.floor(dayF)); X.step(2); dirty = true; }
      else if (k === "rec") rec(false);
    },
    tick(dt) {
      if (!C) return;
      if (playing) { dayF = Math.min(C.end, dayF + dt * 6); if (dayF >= C.end) { stopPlay(); X.step(5); X.result(`Барилга ашиглалтад орлоо. ${summary()}`); } }
      const di = Math.floor(dayF);
      if (di !== lastInt) { lastInt = di; if (+X.p.day !== di) X.setParam("day", di); nowTxt(); cpmUI(false); X.chartCfg({ lines: [{ x: Math.min(dayF, C.end), n: "өнөөдөр", c: "#0f172a" }] }); }
      if (dirty || dayF !== lastDay) { upd4D(); lastDay = dayF; dirty = false; }
      gT += dt; if (di !== gDay && gT > 0.12) { gT = 0; gDay = di; drawGantt(); }
      craneTick(dt);
      if (truck.visible) drum.rotation.y += dt * 2.2;
    },
    read() {
      if (!C) return [];
      const di = Math.floor(dayF), act = []; for (let i = 0; i < TK.length; i++) if (dayF >= C.ES[i] && dayF < C.EF[i]) act.push(TK[i].sh);
      const rM = cr / S, Q = Math.min(6, 60 / Math.max(rM, 1));
      return [["Ажлын өдөр", `${di} / ${C.end}`], ["Огноо", dTxt(C.cal[Math.min(di, C.end - 1)])], ["Гүйцэтгэл (ES төлөвлөгөө)", nf(pvAt(dayF), 1), "%"], ["Идэвхтэй ажил", act.slice(0, 2).join(", ") || (di >= C.end ? "Дууссан" : "—")],
        ["Нийт хугацаа", String(C.end), "ажлын өдөр"], ["Дуусах огноо", dTxt(C.cal[C.end - 1])], ["Критик зам", C.cp], ["Кран: радиус · даац", tgt ? `${nf(rM, 1)} м · ${nf(Q, 2)} т ≥ 2.15 т ✓` : "—"]];
    },
    busy: () => playing,
    snap: () => ({ play: playing, d: +dayF.toFixed(2) }),
    load(s) { if (!s || !C) return; if (s.d != null) dayF = clamp(+s.d, 0, 300); if (!!s.play !== playing) { if (s.play) { playing = true; X.act("play", { on: true, n: "Зогсоох", icon: "pause" }); } else stopPlay(); } dirty = true; },
    dispose() { freeMats(Object.values(MT).concat([GH, ACT, ACTG])); },
  };
}

L.sim("bim", (X, mode) => (mode === "clash" ? CLASH : mode === "seq" ? SEQ : INFO)(X));
})();
