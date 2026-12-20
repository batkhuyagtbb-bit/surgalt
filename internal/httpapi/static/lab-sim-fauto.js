/* surgalt.mn — лабораторийн хөдөлгүүр «fauto»: үйлдвэрлэлийн автоматжуулалт (их сургуулийн «Үйлдвэрлэлийн процессын автоматжуулалт» хөтөлбөр).
   sorter — PLC ангилагч шугам: функцийн блок диаграмм (IEC 61131-3 FBD: AND/OR/TON/TOF/CTU/SR/SHIFT) засварлагч, скан мөчлөг, энкодероор
            цагтай шилжих регистрээр эд анги мөрдөх, өндөр/металл/өнгөний мэдрэгч, 3 түлхэгч, I/O хүчлэх, автомат шалгалт, хурдны шүүрдэлт
   batch  — SCADA/HMI: жигнүүртэй реакторын багц — ISA-88 төлөвийн машин, жор ба фазууд, масс ба дулааны баланс (экзотерм урвал, Аррениус),
            түгжээний матриц, дохиолол хүлээн зөвшөөрөх, багцын тайлан, OEE = A·P·Q
   cell   — 6R үйлдвэрийн робот: DH шууд кинематик, DLS урвуу кинематик, заах самбар (үе/дэлхий/багажийн jog, цэг заах, MoveJ/MoveL/MoveC,
            хурд ба zone, хавчуурын I/O), палетчлал (Offs), трапец профиль, онцгой цэгийн ойролцоо хурд хязгаарлах, мөргөлдөөний бүс, T1/AUTO
   line   — угсралтын шугамын тэнцвэржилт: дарааллын граф, такт, RPW/LCR/MF эвристик, тэнцвэрийн үр ашиг; буфер, MTBF/MTTR-тэй seed-тэй
            дискрет үйл явдлын симуляц (гарц, WIP, саад станц, Литтлийн хууль, OEE), станцын төлөвийн өнгө, Гантын диаграмм
   fault  — автомат станцын гэмтэл хайх: 24 В DC хэлхээний зангилааны шинжилгээ (MNA), мультиметр V/Ω/мА, 4–20 мА калибратор, NAMUR NE43,
            PLC-ийн I/O LED, seed-тэй гэмтэл, эд анги солих, хагаслан хуваах арга, алхмын тоо ба MTTR-ийн оноо
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Загвар бүр тогтмол дэд алхамтай (dt ≤ 0.05), санамсаргүй тоо зөвхөн
   seed-тэй mulberry32. Кадр бүрд геометр, материал үүсгэхгүй; канвас, DOM-ыг өөрчлөгдсөн үед, ≤ 10 Гц давтамжтай шинэчилнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// seed-тэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.exp = (m) => { let u = 0; while (!u) u = f(); return -Math.log(u) * m; };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }

/* ---------- 3D туслах ---------- */
const UBOX = () => { const g = new T.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; };
// inst(X, geo, mat, [[x,y,z, sx,sy,sz, rx,ry,rz]], өнгө[]) — давтагдах биетийг нэг InstancedMesh-ээр
function inst(X, geo, m, list, cols, parent) {
  const im = new T.InstancedMesh(geo, m, list.length), o = new T.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6] || 0, q[7] || 0, q[8] || 0); o.scale.set(q[3] ?? 1, q[4] ?? 1, q[5] ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (cols) im.setColorAt(i, X.col(cols[i % cols.length])); });
  im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; (parent || X.g).add(im); return im;
}
// LED-ийн багц (гэрэлд үл хамаарах, InstancedMesh-ийн өнгө): set(i, Color) — өөрчлөгдсөн үед л шинэчилнэ
function ledBank(X, pos, parent) {
  const n = pos.length, im = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n), o = new T.Object3D(), off = X.col("#3b4048"), cur = new Array(n).fill(null);
  pos.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.setScalar(p[3] || 0.04); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, off); });
  im.instanceMatrix.needsUpdate = true; (parent || X.g).add(im);
  return { im, off, set(i, c) { if (cur[i] === c) return; cur[i] = c; im.setColorAt(i, c); im.instanceColor.needsUpdate = true; } };
}
// хөлтэй дэлгэцийн самбар: {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); });
  return { g, scr };
}
// хоёр цэгийн шугам (мэдрэгчийн цацраг): өнгийг өөрийн материалаар солино
function beamLine(X, a, b, hex) { const g = new T.BufferGeometry().setFromPoints([new T.Vector3(a[0], a[1], a[2]), new T.Vector3(b[0], b[1], b[2])]); const l = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), toneMapped: false })); X.g.add(l); return l; }
// урсгалын судалтай текстур (offset-ийг tick-д шилжүүлнэ)
function stripeTex(a, b, w = 64) { const [cv, c] = canvas(w, 16); c.fillStyle = a; c.fillRect(0, 0, w, 16); c.fillStyle = b; c.fillRect(0, 0, w * 0.35, 16); const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
// X.ui-г нэг удаа холбох: box солигдсон үед л үйл явдлын сонсогч нэмнэ
function uiMount(X, html, bind, st) { const box = X.ui(html); if (box && st.box !== box) { st.box = box; bind(box); } return box; }
// трапец профиль: D зай, V хурд, A хурдатгал → {T, s(t)}
function trap(D, V, A) {
  D = Math.max(0, D); V = Math.max(1e-6, V); A = Math.max(1e-6, A);
  const ta0 = V / A; let ta, vm;
  if (D >= V * ta0) { ta = ta0; vm = V; } else { ta = Math.sqrt(D / A); vm = A * ta; }
  const tc = D > 0 ? (D - vm * ta) / vm : 0, Tt = 2 * ta + Math.max(0, tc);
  return { T: Tt, vm, ta, D, s(t) { if (t <= 0) return 0; if (t >= Tt) return D; if (t < ta) return 0.5 * A * t * t; if (t < Tt - ta) return 0.5 * A * ta * ta + vm * (t - ta); const u = Tt - t; return D - 0.5 * A * u * u; }, v(t) { if (t <= 0 || t >= Tt) return 0; if (t < ta) return A * t; if (t < Tt - ta) return vm; return A * (Tt - t); } };
}
// хоёртын овоолго (үйл явдлын жагсаалт): {push(t, a, b, c), pop() → [t, a, b, c], size}
function heap() {
  const H = [];
  const less = (i, j) => H[i][0] < H[j][0] || (H[i][0] === H[j][0] && H[i][4] < H[j][4]);
  let sq = 0;
  return { get size() { return H.length; }, peek: () => H[0],
    push(t, a, b, c) { H.push([t, a, b, c, sq++]); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (!less(i, p)) break; [H[i], H[p]] = [H[p], H[i]]; i = p; } },
    pop() { const top = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < H.length && less(l, m)) m = l; if (r < H.length && less(r, m)) m = r; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } } return top; } };
}

const M = {};

/* ======================= sorter — PLC: ангилагч шугамын FBD программ ======================= */
// Шугам: тэжээгч (xF) → таних станц (xS: B1 фото, B2 өндөр, B3 индуктив, B4 өнгө) → 3 түлхэгч (xp) → төгсгөлийн сав (xE). p — энкодерийн алхам, дм/импульс.
const SO = { xS: -3.4, xE: 5.0, xF: -5.7, x6: 4.4, BY: 1.15, HW: 0.5, z0: 0.18, r: 0.2, p: 0.2, xp: [-1.0, 0.8, 2.6], hT: 0.42, hS: 0.24, hB: 0.33, tE: 0.12, f0: 0.54, st: 0.95, pw: 0.25, NR: 32, MB: 16, DT: 0.001 };
const SO_T = [
  { n: "Металл, өндөр", m: 1, h: 1, red: 0, c: "#c3c9d2" }, { n: "Металл, нам", m: 1, h: 0, red: 0, c: "#c3c9d2" },
  { n: "Улаан хуванцар, өндөр", m: 0, h: 1, red: 1, c: "#dc2626" }, { n: "Улаан хуванцар, нам", m: 0, h: 0, red: 1, c: "#dc2626" },
  { n: "Хар хуванцар, өндөр", m: 0, h: 1, red: 0, c: "#2b2d31" }, { n: "Хар хуванцар, нам", m: 0, h: 0, red: 0, c: "#2b2d31" }];
const SO_IN = [["I0", "B1 Оролтын фото"], ["I1", "B2 Өндөр"], ["I2", "B3 Металл (индуктив)"], ["I3", "B4 Улаан (өнгө)"], ["I4", "B5 Энкодер"], ["I5", "B6 Төгсгөлийн фото"], ["I6", "S1 Сав солисон"]];
const SO_OUT = [["Q1", "Y1 Түлхэгч 1"], ["Q2", "Y2 Түлхэгч 2"], ["Q3", "Y3 Түлхэгч 3"], ["Q4", "H1 Сав дүүрсэн"]];
const SO_BT = { AND: { p: ["IN1", "IN2"] }, OR: { p: ["IN1", "IN2"] }, TON: { p: ["IN"], par: ["PT", "мс", 0, 10000, 10, 100] }, TOF: { p: ["IN"], par: ["PT", "мс", 0, 10000, 10, 100] },
  CTU: { p: ["CU", "R"], par: ["PV", "ш", 1, 999, 1, 5] }, SR: { p: ["S1", "R"] }, SHIFT: { p: ["D", "CLK"], par: ["N", "алхам", 1, 31, 1, 12] } };
const SO_TC = { AND: 0, OR: 1, TON: 2, TOF: 3, CTU: 4, SR: 5, SHIFT: 6 };
const SO_TASK = { mat: "Материалаар: металл → 1, улаан → 2, хар өндөр → 3, хар нам → төгсгөл", cnt: "Тоолууртай: материалаар + 1-р сав 5 ширхэгээр дүүрнэ (H1); дүүрсэн үед металл → төгсгөл; S1 товчоор сэргээнэ", hgt: "Өндрөөр: өндөр бүгд → 1, нам металл → 2, нам улаан → 3, нам хар → төгсгөл" };
const soB = (t, s, ng, p) => ({ t, s: s.slice(), ng: ng ? ng.slice() : s.map(() => false), p: p ?? (SO_BT[t].par ? SO_BT[t].par[5] : 0) });
// хүлээгдэх сав (0 — төгсгөл); cnt даалгаварт 1-р савны «үнэн» тоолуур S.tc
function soExp(task, ty, S) { const t = SO_T[ty]; if (task === "hgt") return t.h ? 1 : t.m ? 2 : t.red ? 3 : 0; if (t.m) { if (task !== "cnt") return 1; if (S.tc < 5) { S.tc++; return 1; } return 0; } return t.red ? 2 : t.h ? 3 : 0; }
function soMat() { // материалаар ангилах лавлах хэсэг (B1…B12)
  return [soB("AND", ["I0", "I2"]), soB("SHIFT", ["B1", "I4"], 0, 12), soB("TOF", ["B2"], 0, 60),
    soB("AND", ["I0", "I2"], [false, true]), soB("AND", ["B4", "I3"]), soB("SHIFT", ["B5", "I4"], 0, 21), soB("TOF", ["B6"], 0, 60),
    soB("AND", ["B4", "I3"], [false, true]), soB("AND", ["B8", "I1"]), soB("SHIFT", ["B9", "I4"], 0, 30), soB("TOF", ["B10"], 0, 60)];
}
function soRef(task) {
  if (task === "hgt") return { b: [soB("AND", ["I0", "I1"]), soB("SHIFT", ["B1", "I4"], 0, 12), soB("TOF", ["B2"], 0, 60), soB("AND", ["I0", "I1"], [false, true]), soB("AND", ["B4", "I2"]), soB("SHIFT", ["B5", "I4"], 0, 21), soB("TOF", ["B6"], 0, 60), soB("AND", ["B4", "I3"]), soB("SHIFT", ["B8", "I4"], 0, 30), soB("TOF", ["B9"], 0, 60)], q: { Q1: "B3", Q2: "B7", Q3: "B10", Q4: "" } };
  const b = soMat();
  if (task === "cnt") { b.push(soB("CTU", ["B3", "I6"], [true, false], 5), soB("AND", ["B3", "B12"], [false, true])); return { b, q: { Q1: "B13", Q2: "B7", Q3: "B11", Q4: "B12" } }; }
  return { b, q: { Q1: "B3", Q2: "B7", Q3: "B11", Q4: "" } };
}
function soStart(task) { // эхлэл: дутуу ба алдаатай (N буруу) программ
  if (task === "hgt") return { b: [soB("AND", ["I0", "I1"]), soB("SHIFT", ["B1", "I4"], 0, 9)], q: { Q1: "B2", Q2: "", Q3: "", Q4: "" } };
  if (task === "cnt") { const r = soRef("mat"); return { b: r.b, q: r.q }; }
  return { b: [soB("AND", ["I0", "I2"]), soB("SHIFT", ["B1", "I4"], 0, 10)], q: { Q1: "B2", Q2: "", Q3: "", Q4: "" } };
}
const soCode = (s) => !s ? -1 : s === "1" ? -2 : s[0] === "I" ? clamp(+s.slice(1) | 0, 0, 6) : s[0] === "B" ? 100 + clamp((+s.slice(1) | 0) - 1, 0, SO.MB - 1) : -1;
function soCompile(S) { S.cp = S.prog.b.map((b) => ({ t: SO_TC[b.t] ?? 0, a: b.s.map(soCode), n: b.ng.map((x) => (x ? 1 : 0)), p: +b.p || 0 })); S.qc = SO_OUT.map(([q]) => soCode(S.prog.q[q])); }
function soInit(S) { S.bs = S.prog.b.map(() => ({ et: 0, q: 0, cv: 0, pv: 0, bits: new Uint8Array(SO.NR) })); S.bv.fill(0); S.first = true; }
function soMk(prog, P, seed) {
  const S = { P, prog, run: 0, t: 0, belt: 0, since: 99, encPh: 0, pulses: 0, plcPulses: 0, prevEnc: 0, scans: 0, acc: 0, stepT: 0, first: true, img: new Uint8Array(7), phys: new Uint8Array(7),
    force: new Int8Array(7).fill(-1), fq: new Int8Array(5).fill(-1), Qp: new Uint8Array(5), Q: new Uint8Array(5), e: [0, 0, 0], parts: [], fed: 0, max: 1e9, seq: null, r: rng(seed),
    queue: [], cnt: [0, 0, 0, 0], ok: 0, bad: 0, done: 0, tc: 0, btn: 0, bv: new Uint8Array(SO.MB), bs: [], cp: [], qc: [] };
  for (let i = 0; i < 3; i++) S.queue.push(Math.floor(S.r() * 6));
  soCompile(S); soInit(S); return S;
}
function soPhys(S) {
  const ph = S.phys, P = S.parts; let a = 0, b = 0, m = 0, rd = 0, e6 = 0;
  for (let i = 0; i < P.length; i++) { const q = P[i]; if (q.st) continue; const t = SO_T[q.ty], dx = Math.abs(q.x - SO.xS);
    if (Math.abs(q.z - SO.z0) < 0.3) { if (dx < SO.r) { a = 1; if (t.h) b = 1; } if (dx < SO.r && t.m) m = 1; if (dx < 0.5 * SO.r && t.red) rd = 1; }
    if (Math.abs(q.x - SO.x6) < SO.r) e6 = 1; }
  ph[0] = a; ph[1] = b; ph[2] = m; ph[3] = rd; ph[4] = S.encPh; ph[5] = e6; ph[6] = S.btn > 0 ? 1 : 0;
}
const soSv = (S, c, ng) => { const v = c === -2 ? 1 : c < 0 ? 0 : c >= 100 ? S.bv[c - 100] : S.img[c]; return ng ? 1 - v : v; };
function soOut(S) { for (let i = 1; i < 5; i++) S.Q[i] = S.fq[i] >= 0 ? S.fq[i] : S.run ? S.Qp[i] : 0; }
// нэг скан: оролт унших → блокуудыг дээрээс доош гүйцэтгэх → гаралт бичих
function soScan(S, Ts) {
  soPhys(S); for (let i = 0; i < 7; i++) S.img[i] = S.force[i] >= 0 ? S.force[i] : S.phys[i];
  if (S.img[4] && !S.prevEnc) S.plcPulses++; S.prevEnc = S.img[4];
  const cp = S.cp, bv = S.bv, bs = S.bs, ms = Ts * 1000;
  for (let k = 0; k < cp.length && k < SO.MB; k++) {
    const b = cp[k], st = bs[k], a0 = soSv(S, b.a[0], b.n[0]), a1 = b.a.length > 1 ? soSv(S, b.a[1], b.n[1]) : 0; let q = 0;
    switch (b.t) {
      case 0: q = a0 & a1; break;
      case 1: q = a0 | a1; break;
      case 2: if (a0) { st.et = Math.min(b.p, st.et + ms); q = st.et >= b.p ? 1 : 0; } else { st.et = 0; q = 0; } break;
      case 3: if (a0) { st.et = 0; q = 1; } else if (st.q) { st.et = Math.min(b.p, st.et + ms); q = st.et < b.p ? 1 : 0; } else q = 0; break;
      case 4: if (a1) st.cv = 0; else if (a0 && !st.pv && !S.first) st.cv = Math.min(32767, st.cv + 1); st.pv = a0; q = st.cv >= b.p ? 1 : 0; break;
      case 5: q = a0 ? 1 : a1 ? 0 : st.q; break;
      case 6: if (a1 && !st.pv && !S.first) { const bt = st.bits; for (let j = bt.length - 1; j > 0; j--) bt[j] = bt[j - 1]; bt[0] = a0; } st.pv = a1; q = st.bits[clamp(b.p | 0, 1, SO.NR - 1)]; break;
    }
    st.q = q; bv[k] = q;
  }
  for (let i = 0; i < 4; i++) S.Qp[i + 1] = soSv(S, S.qc[i], 0);
  S.first = false; S.scans++; soOut(S);
}
function soRes(S, q, bin) { q.st = 1; q.bin = bin; q.ft = 0; q.fx = q.x; q.fz = q.z; S.cnt[bin]++; q.slot = S.cnt[bin] - 1; q.ok = soExp(S.P.task, q.ty, S) === bin; if (q.ok) S.ok++; else S.bad++; S.done++; }
// физикийн нэг дэд алхам (1 мс): конвейер, энкодер, тэжээгч, түлхэгч, эд ангийн мөргөлдөөн
function soStep(S, dt) {
  const v = S.P.v, mv = S.run === 1 || S.stepT > 0, P = S.parts;
  S.t += dt; if (S.btn > 0) S.btn -= dt;
  for (let k = 0; k < 3; k++) S.e[k] = clamp(S.e[k] + (S.Q[k + 1] ? dt : -dt) / SO.tE, 0, 1);
  if (mv) { S.belt += v * dt; S.since += v * dt; const ph = Math.floor(S.belt / (SO.p / 2)) & 1; if (ph && !S.encPh) S.pulses++; S.encPh = ph; }
  if (mv && S.since >= S.P.gap && S.fed < S.max) {
    let clear = true; for (let i = 0; i < P.length; i++) if (!P[i].st && P[i].x < SO.xF + 2 * SO.r + 0.03) clear = false;
    if (clear) { const ty = S.seq ? S.seq[S.fed] : S.queue.shift(); if (!S.seq) S.queue.push(Math.floor(S.r() * 6)); P.push({ ty: ty | 0, x: SO.xF, z: SO.z0, st: 0, bin: -1, ft: 0, fx: 0, fz: 0, slot: 0, ok: true, blk: 0, id: S.fed }); S.fed++; S.since = 0; }
  }
  let prev = null;
  for (let i = 0; i < P.length; i++) {
    const q = P[i]; if (q.st) continue;
    if (mv) q.x += v * dt;
    for (let k = 0; k < 3; k++) {
      const e = S.e[k]; if (e < 0.01) continue; const fz = SO.f0 - e * SO.st, xp = SO.xp[k];
      if (q.z + SO.r <= fz) continue;
      if (Math.abs(q.x - xp) <= SO.pw + SO.r * 0.5) q.z = fz - SO.r; // хавтан эд ангийг хажуу тийш түлхэнэ
      else if (q.x < xp && q.x + SO.r > xp - SO.pw) { q.x = xp - SO.pw - SO.r; q.blk += dt; } // сунасан хавтанд тулж зогсоно
    }
    if (prev && Math.abs(q.z - prev.z) < 2 * SO.r && q.x > prev.x - 2 * SO.r) q.x = prev.x - 2 * SO.r;
    prev = q;
    if (q.z < -SO.HW) { let bk = 1, dm = 99; for (let k = 0; k < 3; k++) { const d = Math.abs(q.x - SO.xp[k]); if (d < dm) { dm = d; bk = k + 1; } } soRes(S, q, bk); }
    else if (q.x > SO.xE) soRes(S, q, 0);
  }
  if (P.length > 44) { const j = P.findIndex((q) => q.st === 2); if (j >= 0) P.splice(j, 1); }
}
function soAdv(S, H, scan = true) {
  const n = Math.max(1, Math.ceil(H / SO.DT - 1e-9)), h = H / n, Ts = Math.max(0.001, S.P.scan / 1000);
  for (let i = 0; i < n; i++) { soStep(S, h); if (scan && S.run === 1) { S.acc += h; while (S.acc >= Ts) { S.acc -= Ts; soScan(S, Ts); } } }
}
// шалгалтын тогтмол дараалал (бүх суралцагчид ижил): cnt — 2 үе шат (дунд нь S1 товч)
function soSeq(task) { const r = rng(4242 + (task === "cnt" ? 7 : task === "hgt" ? 13 : 0)); const mk = (n) => shuffle(Array.from({ length: n }, (_, i) => i % 6), r); return task === "cnt" ? [mk(18), mk(12)] : [mk(24)]; }
function soTest(prog, P) {
  const S = soMk(prog, Object.assign({}, P), 77), seqs = soSeq(P.task); S.run = 1; S.seq = []; let tot = 0; const R = { lamp1: null, lamp0: null };
  seqs.forEach((sq, ph) => {
    if (ph) { S.btn = 0.3; S.tc = 0; soAdv(S, 0.6); R.lamp0 = S.Q[4]; }
    S.seq = S.seq.concat(sq); tot += sq.length; S.max = tot;
    for (let g = 0; S.done < tot && g < 600; g++) soAdv(S, 0.5);
    if (!ph) R.lamp1 = S.Q[4];
  });
  const errs = new Array(6).fill(0); S.parts.forEach((q) => { if (q.st && !q.ok) errs[q.ty]++; });
  return Object.assign(R, { n: tot, ok: S.ok, done: S.done, pct: tot ? S.ok / tot * 100 : 0, miss: S.pulses - S.plcPulses, pulses: S.pulses, errs, jam: S.parts.reduce((a, q) => a + (q.blk > 0.05 ? 1 : 0), 0) });
}
function beltTex() { const [cv, c] = canvas(128, 64); c.fillStyle = "#23272e"; c.fillRect(0, 0, 128, 64); c.fillStyle = "#30363f"; for (let i = 0; i < 4; i++) c.fillRect(i * 32 + 4, 0, 10, 64); c.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 40; i++) c.fillRect((i * 37) % 128, (i * 23) % 64, 2, 2); const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }

M.sorter = (X) => {
  const P = X.p, BY = SO.BY, ust = { box: null };
  let prog = soStart("mat"), seed = newSeed(), S = null, last = null, sweep = [], drag = null, hmiKey = "", uiKey = "";
  const g5 = gate(5), g10 = gate(10), PL = { task: "mat", v: 2, scan: 10, gap: 1.6 }, wrong = [0, 0, 0, 0];
  const live = () => { PL.task = P.task || "mat"; PL.v = +P.v || 2; PL.scan = +P.scan || 10; PL.gap = +P.gap || 1.6; return PL; };

  /* ---- 3D: конвейер, тэжээгч ---- */
  const X0 = -6.3, LEN = SO.xE - X0, XC = (X0 + SO.xE) / 2;
  const btex = beltTex(); btex.repeat.set(LEN / 0.5, 1); const beltM = own(X, "#ffffff", { r: 0.9, map: btex });
  X.tag(X.add(X.box(LEN, 0.05, 1.04, beltM), XC, BY - 0.05, 0), "Туузан конвейер (M1), тууз 100 мм");
  [-0.56, 0.56].forEach((z) => X.add(X.box(LEN, 0.16, 0.08, "#9aa3ae", { m: 0.7, r: 0.35 }), XC, BY - 0.16, z));
  const ub = UBOX();
  inst(X, ub, X.mat("#7b8591", { m: 0.6, r: 0.4 }), [-5.9, -3.0, 0, 3.0, 4.7].flatMap((x) => [[x, 0, -0.5, 0.1, BY - 0.16, 0.1], [x, 0, 0.5, 0.1, BY - 0.16, 0.1]]));
  [X0, SO.xE].forEach((x) => { const r = X.cyl(0.08, 0.08, 1.1, "#c7ccd4", { m: 0.8, r: 0.3, seg: 16 }); r.rotation.x = Math.PI / 2; X.add(r, x, BY - 0.08, 0.55); });
  const mot = X.cyl(0.16, 0.16, 0.5, "#2563eb", { m: 0.4, seg: 18 }); mot.rotation.x = Math.PI / 2; X.tag(X.add(mot, SO.xE - 0.1, BY - 0.2, 0.9), "M1 — конвейерийн мотор-редуктор (Q0, RUN үед)");
  const mag = X.cyl(0.26, 0.26, 1.5, own(X, "#dbeafe", { op: 0.28, r: 0.1, side: 1 }), { open: true, seg: 24 }); X.tag(X.add(mag, SO.xF, BY + 0.08, SO.z0), "Гравитацийн тэжээгч (дэлгүүр): дараагийн 3 эд анги харагдана");
  X.add(X.box(0.7, 0.06, 0.7, "#64748b", { m: 0.5 }), SO.xF, BY + 1.58, SO.z0);
  /* ---- таних станц: гүүр, мэдрэгчүүд ---- */
  const xS = SO.xS;
  inst(X, ub, X.mat("#475569", { m: 0.5, r: 0.4 }), [[xS, 0, -0.82, 0.08, BY + 0.95, 0.08], [xS, 0, 0.82, 0.08, BY + 0.95, 0.08], [xS, BY + 0.95, 0, 0.12, 0.08, 1.8], [SO.x6, 0, -0.8, 0.07, BY + 0.3, 0.07], [SO.x6, 0, 0.8, 0.07, BY + 0.3, 0.07]]);
  const sHead = inst(X, ub, X.mat("#ffffff", { r: 0.45 }), [[xS, BY + 0.1, 0.74, 0.12, 0.1, 0.1], [xS, BY + 0.1, -0.74, 0.12, 0.1, 0.1], [xS, BY + SO.hB - 0.05, 0.74, 0.12, 0.1, 0.1], [xS, BY + SO.hB - 0.05, -0.74, 0.12, 0.1, 0.1], [xS, BY + 0.78, SO.z0, 0.16, 0.12, 0.16], [SO.x6, BY + 0.1, 0.74, 0.1, 0.1, 0.1], [SO.x6, BY + 0.1, -0.74, 0.1, 0.1, 0.1]],
    ["#f59e0b", "#f59e0b", "#0ea5e9", "#0ea5e9", "#7c3aed", "#f59e0b", "#f59e0b"]);
  X.tag(sHead, "Таних станц: B1 дамжих цацрагт фото, B2 өндрийн цацраг, B4 өнгөний мэдрэгч (дээрээс)");
  const ind = X.cyl(0.07, 0.07, 0.3, "#9ca3af", { m: 0.8, r: 0.3, seg: 14 }); ind.rotation.x = Math.PI / 2; X.tag(X.add(ind, xS, BY + 0.06, 0.62), "B3 — индуктив мэдрэгч M18 (S_n ≈ 8 мм; зөвхөн металл)");
  const beams = [beamLine(X, [xS, BY + 0.15, 0.68], [xS, BY + 0.15, -0.68], "#ef4444"), beamLine(X, [xS, BY + SO.hB, 0.68], [xS, BY + SO.hB, -0.68], "#ef4444"),
    beamLine(X, [xS, BY + 0.06, 0.48], [xS, BY + 0.06, 0.05], "#a3e635"), beamLine(X, [xS, BY + 0.77, SO.z0], [xS, BY, SO.z0], "#c084fc"), beamLine(X, [SO.x6, BY + 0.15, 0.68], [SO.x6, BY + 0.15, -0.68], "#ef4444")];
  const bOn = X.col("#ff2d2d"), bOff = X.col("#7f1d1d"), gOn = X.col("#bef264"), gOff = X.col("#3f6212"), pOn = X.col("#f0abfc"), pOff = X.col("#581c87");
  const enc = X.cyl(0.12, 0.12, 0.06, "#111827", { r: 0.7, seg: 18 }); enc.rotation.x = Math.PI / 2; X.add(enc, -4.6, BY + 0.12, -0.4); X.tag(enc, `B5 — энкодерийн дугуй: ${SO.p * 100} мм/импульс`);
  X.add(X.box(0.1, 0.36, 0.1, "#334155"), -4.6, BY + 0.0, -0.62);
  /* ---- түлхэгчүүд ба савнууд ---- */
  const rg = new T.CylinderGeometry(0.035, 0.035, 1, 10); rg.rotateX(Math.PI / 2); rg.translate(0, 0, -0.5);
  const rodM = X.mat("#d1d5db", { m: 0.9, r: 0.2 }), padM = X.mat("#f59e0b", { r: 0.5 });
  const push = SO.xp.map((xp, k) => {
    const body = X.cyl(0.08, 0.08, 0.8, "#94a3b8", { m: 0.7, r: 0.3, seg: 16 }); body.rotation.x = Math.PI / 2; X.add(body, xp, BY + 0.12, 0.75);
    const rod = new T.Mesh(rg, rodM); X.add(rod, xp, BY + 0.12, 0.76);
    const pad = X.box(0.5, 0.22, 0.05, padM); X.add(pad, xp, BY + 0.01, SO.f0 + 0.025);
    X.tag(body, `Y${k + 1} — пневматик түлхэгч (Ø16, явалт ${SO.st * 100} мм, ${SO.tE * 1000} мс)`);
    return { rod, pad };
  });
  X.add(X.box(2.0, 0.18, 0.3, "#334155", { m: 0.4 }), 0.8, 0.0, 2.05); X.tag(X.add(X.box(1.9, 0.26, 0.24, "#64748b", { m: 0.5 }), 0.8, 0.18, 2.05), "Хавхлагын блок: 3 × 5/2 соленоид хавхлага (Y1–Y3)");
  SO.xp.forEach((xp, k) => X.g.add(X.tube([[0.2 + k * 0.6, 0.44, 2.0], [0.2 + k * 0.6, BY + 0.3, 1.8], [xp, BY + 0.3, 1.6], [xp, BY + 0.14, 1.4]], 0.018, "#2563eb", { seg: 24 })));
  const binC = [[SO.xp[0], -1.0], [SO.xp[1], -1.0], [SO.xp[2], -1.0], [5.6, SO.z0]], binW = [[1.0, 0.8], [1.0, 0.8], [1.0, 0.8], [0.9, 1.2]], walls = [], wc = [];
  binC.forEach(([bx, bz], k) => { const [w, d] = binW[k], h = 0.75, c = ["#3b82f6", "#ef4444", "#334155", "#f59e0b"][k];
    walls.push([bx, 0, bz - d / 2, w, h, 0.04], [bx, 0, bz + d / 2, w, h, 0.04], [bx - w / 2, 0, bz, 0.04, h, d], [bx + w / 2, 0, bz, 0.04, h, d], [bx, 0, bz, w, 0.04, d]); for (let i = 0; i < 5; i++) wc.push(c); });
  X.tag(inst(X, ub, X.mat("#ffffff", { r: 0.6 }), walls, wc), "Ангиллын савнууд: 1, 2, 3 ба төгсгөлийн сав");
  const binL = binC.map(([bx, bz], k) => X.label("", [bx, 1.0, bz]));
  /* ---- эд ангиуд (InstancedMesh) ---- */
  const NP = 52, pg = new T.CylinderGeometry(1, 1, 1, 22); pg.translate(0, 0.5, 0);
  const pim = new T.InstancedMesh(pg, own(X, "#ffffff", { r: 0.35, m: 0.35 }), NP); X.g.add(pim); pim.castShadow = true;
  const PC = SO_T.map((t) => X.col(t.c)), bad = X.col("#fb923c"), m4 = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3();
  for (let i = 0; i < NP; i++) { pim.setColorAt(i, PC[0]); m4.makeScale(0, 0, 0); pim.setMatrixAt(i, m4); }
  X.tag(pim, "Эд анги: Ø40 мм; өндөр 42 мм / нам 24 мм; металл, улаан, хар хуванцар");
  /* ---- удирдлагын шүүгээ, HMI ---- */
  const cab = new T.Group(); X.add(cab, 6.9, 0, -2.0);
  cab.add(X.box(1.8, 2.8, 0.5, "#cbd5e1", { r: 0.6 })); const pl = X.box(1.6, 2.5, 0.04, "#e2e8f0", { r: 0.7 }); pl.position.set(0, 0.15, 0.26); cab.add(pl);
  const cpu = X.box(0.42, 0.6, 0.3, "#1f2937", { r: 0.5 }); cpu.position.set(-0.5, 1.7, 0.3); cab.add(cpu); X.tag(cpu, "PLC CPU: скан мөчлөг, FBD программ");
  const di = X.box(0.42, 0.6, 0.3, "#334155", { r: 0.5 }); di.position.set(-0.03, 1.7, 0.3); cab.add(di); X.tag(di, "DI модуль: I0…I6 (24 В DC)");
  const dq = X.box(0.42, 0.6, 0.3, "#334155", { r: 0.5 }); dq.position.set(0.44, 1.7, 0.3); cab.add(dq); X.tag(dq, "DO модуль: Q1…Q4 (24 В DC, 0.5 А)");
  const psu = X.box(0.6, 0.5, 0.3, "#9ca3af", { r: 0.5 }); psu.position.set(-0.3, 0.85, 0.3); cab.add(psu); X.tag(psu, "Тэжээлийн блок 24 В DC");
  const LP = []; for (let i = 0; i < 7; i++) LP.push([6.9 - 0.03 - 0.1 + (i % 2) * 0.2 - 0.0, 2.2 - Math.floor(i / 2) * 0.12, -2.0 + 0.47, 0.035]);
  for (let i = 0; i < 4; i++) LP.push([6.9 + 0.44 - 0.1 + (i % 2) * 0.2, 2.2 - Math.floor(i / 2) * 0.12, -2.0 + 0.47, 0.035]);
  LP.push([6.9 - 0.62, 2.2, -1.53, 0.035], [6.9, 2.98, -2.0, 0.1], [6.9, 3.2, -2.0, 0.1], [6.9, 3.42, -2.0, 0.1]);
  const leds = ledBank(X, LP), pole = X.cyl(0.05, 0.05, 0.62, "#475569"); pole.position.set(0, 2.8, 0); cab.add(pole);
  X.tag(leds.im, "I/O LED: ногоон — оролт, шар — гаралт; гэрлийн багана: RUN, АЛХАМ, H1");
  const LC = { in: X.col("#22c55e"), out: X.col("#f59e0b"), run: X.col("#22c55e"), step: X.col("#facc15"), red: X.col("#ef4444") };
  const hmi = board(X, 3.6, 2.2, { y: 1.35, px: 1024 }); X.add(hmi.g, 0.8, 0, -2.7); X.tag(hmi.scr.mesh, "HMI: FBD программын амьд төлөв (ногоон — 1)");
  X.label("Таних станц", [xS, BY + 1.15, 0]); X.label("Тэжээгч", [SO.xF, BY + 1.75, SO.z0]); X.label("PLC", [6.9, 3.65, -2.0]);
  const lblS = X.label("", [-4.4, 4.4, -2.0], { cls: "big" });

  /* ---- FBD-г HMI дээр зурах ---- */
  function srcVal(s) { if (!S || !s) return 0; if (s === "1") return 1; if (s[0] === "I") return S.img[+s.slice(1)] | 0; if (s[0] === "B") return S.bv[+s.slice(1) - 1] | 0; return 0; }
  function drawFBD() {
    const b = prog.b, n = b.length, vals = b.map((_, k) => (S ? S.bv[k] : 0)).join("") + "|" + (S ? Array.from(S.img).join("") + Array.from(S.Q).join("") + S.run : "");
    const key = JSON.stringify(prog) + vals; if (key === hmiKey) return; hmiKey = key;
    hmi.scr.set((c, W, H) => {
      txt(c, `FBD · CPU ${S && S.run === 1 ? "RUN" : S && S.run === 2 ? "АЛХАМ" : "STOP"} · скан ${live().scan} мс · ${S ? S.scans : 0} скан`, 16, 24, { f: F(22, 800), c: S && S.run ? "#86efac" : "#fca5a5" });
      txt(c, SO_TASK[P.task || "mat"], 16, 54, { f: F(16, 600), c: "#94a3b8" });
      if (!n) { txt(c, "Программ хоосон — FBD засварлагчаар блок нэмнэ", W / 2, H / 2, { f: F(26, 700), c: "#64748b", a: "center" }); return; }
      const lv = new Array(n).fill(1); b.forEach((bk, k) => bk.s.forEach((s) => { if (s && s[0] === "B") { const j = +s.slice(1) - 1; if (j < k) lv[k] = Math.max(lv[k], lv[j] + 1); } }));
      const used = SO_IN.filter(([a]) => b.some((bk) => bk.s.includes(a)) || Object.values(prog.q).includes(a)).map(([a]) => a);
      const maxL = Math.max(...lv), pos = [], rowY = new Array(maxL + 1).fill(78);
      b.forEach((bk, k) => { const np = SO_BT[bk.t].p.length, h = 30 + np * 26; pos[k] = { x: 0, y: rowY[lv[k]], h, np }; rowY[lv[k]] += h + 12; });
      const sc = clamp((H - 70) / Math.max(...rowY, 92 + used.length * 40, 380), 0.8, 1.45), Wd = W / sc, x0 = 132, xR = Wd - 150, cw = (xR - x0) / maxL, bw = Math.min(150, cw - 34);
      b.forEach((bk, k) => { pos[k].x = x0 + (lv[k] - 1) * cw + 16; });
      c.save(); c.translate(0, 64); c.scale(sc, sc); c.translate(0, -64);
      const ip = {}; used.forEach((a, i) => { const y = 92 + i * 40; ip[a] = y; txt(c, a, 14, y, { f: FM(18), c: srcVal(a) ? "#4ade80" : "#cbd5e1" }); txt(c, ((SO_IN.find((q) => q[0] === a) || ["", ""])[1].split(" ")[1]) || "", 50, y, { f: F(16, 600), c: "#64748b" }); });
      const anchor = (s) => { if (!s) return null; if (s[0] === "I" && ip[s] != null) return [112, ip[s]]; if (s[0] === "B") { const j = +s.slice(1) - 1; if (pos[j]) return [pos[j].x + bw, pos[j].y + 28]; } return null; };
      const wire = (s, x, y, neg) => { const a = anchor(s), on = srcVal(s); c.strokeStyle = on ? "#22c55e" : "#475569"; c.lineWidth = on ? 3.5 : 2; c.beginPath();
        if (a) { const mx = a[0] < x ? Math.max(a[0] + 8, x - 14 - ((a[1] * 7) % 22)) : x - 12; c.moveTo(a[0], a[1]); c.lineTo(mx, a[1]); c.lineTo(mx, y); c.lineTo(x, y); } else { c.moveTo(x - 26, y); c.lineTo(x, y); txt(c, s === "1" ? "1" : "0", x - 40, y, { f: FM(16), c: "#94a3b8" }); }
        c.stroke(); if (neg) { c.fillStyle = "#0b1220"; c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.beginPath(); c.arc(x + 5, y, 5, 0, TAU); c.fill(); c.stroke(); } };
      b.forEach((bk, k) => { const p = pos[k]; bk.s.forEach((s, j) => wire(s, p.x, p.y + 28 + j * 26, bk.ng[j])); });
      b.forEach((bk, k) => { const p = pos[k], on = S ? S.bv[k] : 0, st = S && S.bs[k];
        c.fillStyle = "#111a2e"; c.strokeStyle = on ? "#22c55e" : "#94a3b8"; c.lineWidth = 2.5; rr(c, p.x, p.y, bw, p.h, 8); c.fill(); c.stroke();
        txt(c, bk.t, p.x + bw / 2, p.y + 13, { f: F(16, 800), c: "#fbbf24", a: "center" }); txt(c, "B" + (k + 1), p.x + bw - 6, p.y + p.h - 11, { f: FM(16), c: "#64748b", a: "right" });
        SO_BT[bk.t].p.forEach((pn, j) => txt(c, pn, p.x + 12, p.y + 28 + j * 26, { f: FM(16), c: "#cbd5e1" }));
        if (SO_BT[bk.t].par) { const pr = SO_BT[bk.t].par[0], ex = bk.t === "CTU" && st ? ` ${st.cv}/` : (bk.t === "TON" || bk.t === "TOF") && st ? ` ${Math.round(st.et)}/` : " "; txt(c, pr + ex + bk.p, p.x + bw / 2, p.y + p.h + 9, { f: FM(16), c: "#94a3b8", a: "center" }); }
        c.strokeStyle = on ? "#22c55e" : "#475569"; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x + bw, p.y + 28); c.lineTo(p.x + bw + 8, p.y + 28); c.stroke(); });
      SO_OUT.forEach(([q, nm], i) => { const y = 110 + i * 70, s = prog.q[q], on = S ? S.Q[i + 1] : 0; if (s) wire(s, xR + 20, y, false);
        c.strokeStyle = on ? "#f59e0b" : "#64748b"; c.lineWidth = 3; c.beginPath(); c.arc(xR + 40, y, 16, 0, TAU); c.stroke(); txt(c, q, xR + 64, y - 10, { f: FM(18), c: on ? "#fbbf24" : "#e2e8f0" }); txt(c, nm.split(" ")[0], xR + 64, y + 12, { f: F(16, 600), c: "#64748b" }); });
      c.restore();
    });
  }
  /* ---- FBD засварлагч (DOM) ---- */
  function opts(sel, k) {
    let h = `<option value=""${!sel ? " selected" : ""}>— (0)</option><option value="1"${sel === "1" ? " selected" : ""}>1 (TRUE)</option>`;
    for (const [a, nm] of SO_IN) h += `<option value="${a}"${sel === a ? " selected" : ""}>${a} ${esc(nm)}</option>`;
    prog.b.forEach((b, j) => { const v = "B" + (j + 1); h += `<option value="${v}"${sel === v ? " selected" : ""}>${v} ${b.t}${j === k ? " (өөрийн өмнөх скан)" : ""}</option>`; });
    return h;
  }
  function renderUI() {
    const chip = (a, t) => `<button type="button" class="lab-mini" data-src="${a}" title="${esc(t)} — блокийн оролт руу чирнэ" style="touch-action:none;cursor:grab;min-height:30px">${a}</button>`;
    const chips = SO_IN.map(([a, nm]) => chip(a, nm)).join("") + prog.b.map((b, j) => chip("B" + (j + 1), b.t)).join("") + chip("1", "TRUE");
    const adds = Object.keys(SO_BT).map((t) => `<button type="button" class="lab-mini" data-add="${t}" style="min-height:30px">+ ${t}</button>`).join("");
    const blocks = prog.b.map((b, k) => { const d = SO_BT[b.t];
      return `<div data-blk="${k}" style="border:1px solid #cbd5e1;border-radius:10px;padding:6px 8px;background:#f8fafc;display:grid;gap:4px">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b>B${k + 1}</b><span style="font-weight:800;color:#4338ca">${b.t}</span><span data-val="${k}" style="margin-left:auto;font:700 12px ui-monospace,monospace"></span>
        <button type="button" class="lab-mini" data-mv="${k}:-1" aria-label="B${k + 1} дээш">↑</button><button type="button" class="lab-mini" data-mv="${k}:1" aria-label="B${k + 1} доош">↓</button><button type="button" class="lab-mini" data-del="${k}" aria-label="B${k + 1} устгах">✕</button></div>
        ${d.p.map((pn, j) => `<div data-pin="${k}:${j}" style="display:flex;align-items:center;gap:6px;border-radius:8px"><span style="width:34px;font-weight:700">${pn}</span><select data-ps="${k}:${j}" aria-label="B${k + 1} ${pn} оролт" style="flex:1;min-width:0;height:32px">${opts(b.s[j], k)}</select><label style="display:flex;align-items:center;gap:3px" title="Урвуулах (¬)"><input type="checkbox" data-ng="${k}:${j}"${b.ng[j] ? " checked" : ""}>¬</label></div>`).join("")}
        ${d.par ? `<label style="display:flex;align-items:center;gap:6px"><span style="width:34px;font-weight:700">${d.par[0]}</span><input type="number" data-par="${k}" min="${d.par[2]}" max="${d.par[3]}" step="${d.par[4]}" value="${b.p}" style="width:92px;height:30px"> ${d.par[1]}</label>` : ""}</div>`; }).join("");
    const outs = SO_OUT.map(([q, nm]) => `<div data-pin="${q}" style="display:flex;align-items:center;gap:6px;border-radius:8px"><span style="min-width:112px;font-weight:700">${q} ${esc(nm)}</span><select data-out="${q}" aria-label="${q} гаралтын эх үүсвэр" style="flex:1;min-width:0;height:32px">${opts(prog.q[q], -1)}</select></div>`).join("");
    const frc = [...SO_IN.map(([a]) => a), ...SO_OUT.map(([q]) => q)].map((a) => `<button type="button" class="lab-mini" data-frc="${a}" aria-label="${a} хүчлэх (— → 1 → 0)" style="min-height:30px">${a}: <span data-fv="${a}">—</span></button>`).join("");
    uiMount(X, `<div style="display:grid;gap:8px"><b>FBD засварлагч (IEC 61131-3)</b><small>Сигналыг (I, B) чирж блокийн оролт эсвэл гаралтын мөрөнд тавина; эсвэл жагсаалтаас сонгоно. Блокууд дээрээс доош гүйцэтгэгдэнэ.</small>
      <div style="display:flex;flex-wrap:wrap;gap:4px" aria-label="Сигналууд">${chips}</div><div style="display:flex;flex-wrap:wrap;gap:4px" aria-label="Блок нэмэх">${adds}</div>
      ${blocks || `<p class="lab-muted">Программ хоосон — дээрх товчоор блок нэмнэ үү.</p>`}<b>Гаралт</b>${outs}<b>I/O хүчлэх (— → 1 → 0)</b><div style="display:flex;flex-wrap:wrap;gap:4px">${frc}</div></div>`, bindUI, ust);
    uiKey = ""; liveUI(true);
  }
  function liveUI(force) {
    const box = ust.box; if (!box || !S) return;
    const key = Array.from(S.bv).join("") + S.bs.map((s) => s.cv + "," + Math.round(s.et)).join(";") + Array.from(S.force).join("") + Array.from(S.fq).join(""); if (!force && key === uiKey) return; uiKey = key;
    prog.b.forEach((b, k) => { const el = box.querySelector(`[data-val="${k}"]`), st = S.bs[k]; if (!el || !st) return; el.textContent = (S.bv[k] ? "● 1" : "○ 0") + (b.t === "CTU" ? ` CV=${st.cv}` : b.t === "TON" || b.t === "TOF" ? ` ET=${Math.round(st.et)}` : b.t === "SHIFT" ? ` ${Array.from(st.bits.slice(0, 12)).join("")}…` : ""); el.style.color = S.bv[k] ? "#15803d" : "#64748b"; });
    box.querySelectorAll("[data-fv]").forEach((el) => { const a = el.dataset.fv, v = a[0] === "I" ? S.force[+a.slice(1)] : S.fq[+a.slice(1)]; el.textContent = v < 0 ? "—" : String(v); el.parentElement.classList.toggle("on", v >= 0); });
  }
  function progChanged(struct) {
    if (!S) return; S.prog = prog; if (struct || S.bs.length !== prog.b.length) soInit(S); soCompile(S); hmiKey = ""; X.step(1);
    if (struct) renderUI(); X.sync();
  }
  const renum = (f) => { prog.b.forEach((b) => { b.s = b.s.map(f); }); for (const q in prog.q) prog.q[q] = f(prog.q[q]); };
  function addBlock(t) { if (prog.b.length >= SO.MB) { X.note(`Блокийн тоо ${SO.MB}-аас хэтрэхгүй`, true); return; } prog.b.push(soB(t, SO_BT[t].p.map(() => ""))); progChanged(true); }
  function delBlock(k) { const id = "B" + (k + 1); prog.b.splice(k, 1); renum((s) => (s === id ? "" : s && s[0] === "B" && +s.slice(1) > k + 1 ? "B" + (+s.slice(1) - 1) : s)); progChanged(true); }
  function moveBlock(k, d) { const j = k + d; if (j < 0 || j >= prog.b.length) return; [prog.b[k], prog.b[j]] = [prog.b[j], prog.b[k]]; const a = "B" + (k + 1), c = "B" + (j + 1); renum((s) => (s === a ? c : s === c ? a : s)); progChanged(true); }
  function assign(pin, src) {
    if (src && src[0] === "B" && +src.slice(1) > prog.b.length) return;
    if (/^Q\d$/.test(pin)) { prog.q[pin] = src; } else { const [k, j] = pin.split(":").map(Number); const b = prog.b[k]; if (!b || j >= b.s.length) return; b.s[j] = src; }
    X.note(`${src || "0"} → ${/^Q/.test(pin) ? pin : "B" + (+pin.split(":")[0] + 1) + "." + SO_BT[prog.b[+pin.split(":")[0]].t].p[+pin.split(":")[1]]}`); progChanged(true);
  }
  function cycleForce(a) {
    if (!S) return; const arr = a[0] === "I" ? S.force : S.fq, i = +a.slice(1); arr[i] = arr[i] < 0 ? 1 : arr[i] === 1 ? 0 : -1; soOut(S); X.step(3); liveUI(true);
    X.note(arr[i] < 0 ? `${a}: хүчлэлт цуцлагдав` : `${a} = ${arr[i]} хүчлэгдлээ (программыг үл харгалзана)`, arr[i] >= 0);
  }
  function dragEnd(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return; const d = drag; drag = null;
    window.removeEventListener("pointermove", dragMove); window.removeEventListener("pointerup", dragEnd); window.removeEventListener("pointercancel", dragEnd); d.gh.remove();
    if (d.hl) d.hl.style.outline = "";
    if (!e || e.type !== "pointerup") return; const el = document.elementFromPoint(e.clientX, e.clientY), tg = el && el.closest ? el.closest("[data-pin]") : null;
    if (tg && ust.box && ust.box.contains(tg)) { assign(tg.dataset.pin, d.src); X.step(1); } else if (d.moved) X.note("Сигналыг блокийн оролтын мөрөн дээр тавина уу");
  }
  function dragMove(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.gh.style.left = e.clientX + "px"; drag.gh.style.top = e.clientY + "px"; drag.moved = true;
    const el = document.elementFromPoint(e.clientX, e.clientY), tg = el && el.closest ? el.closest("[data-pin]") : null;
    if (drag.hl !== tg) { if (drag.hl) drag.hl.style.outline = ""; drag.hl = tg; if (tg) tg.style.outline = "2px dashed #4338ca"; }
  }
  function bindUI(box) {
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b || !box.contains(b)) return;
      if (b.dataset.add) addBlock(b.dataset.add);
      else if (b.dataset.del != null) delBlock(+b.dataset.del);
      else if (b.dataset.mv) { const [k, d] = b.dataset.mv.split(":").map(Number); moveBlock(k, d); }
      else if (b.dataset.frc) cycleForce(b.dataset.frc);
      X.sync();
    });
    box.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset.ps) { const [k, j] = t.dataset.ps.split(":").map(Number); if (prog.b[k]) { prog.b[k].s[j] = t.value; progChanged(false); } }
      else if (t.dataset.ng) { const [k, j] = t.dataset.ng.split(":").map(Number); if (prog.b[k]) { prog.b[k].ng[j] = t.checked; progChanged(false); } }
      else if (t.dataset.par) { const k = +t.dataset.par, b = prog.b[k]; if (b) { const d = SO_BT[b.t].par; b.p = clamp(Math.round((+t.value || 0) / d[4]) * d[4], d[2], d[3]); t.value = b.p; progChanged(false); if (b.t === "SHIFT") X.step(2); } }
      else if (t.dataset.out) { prog.q[t.dataset.out] = t.value; progChanged(false); }
      X.sync();
    });
    box.addEventListener("pointerdown", (e) => {
      const c = e.target.closest("[data-src]"); if (!c || e.button > 0 || drag) return; e.preventDefault();
      const gh = document.createElement("div"); gh.textContent = c.dataset.src;
      gh.style.cssText = "position:fixed;z-index:3000;pointer-events:none;padding:4px 9px;border-radius:8px;background:#4338ca;color:#fff;font:800 14px ui-monospace,monospace;transform:translate(-50%,-140%)";
      gh.style.left = e.clientX + "px"; gh.style.top = e.clientY + "px"; document.body.append(gh);
      drag = { src: c.dataset.src === "1" ? "1" : c.dataset.src, gh, id: e.pointerId, hl: null, moved: false };
      window.addEventListener("pointermove", dragMove); window.addEventListener("pointerup", dragEnd); window.addEventListener("pointercancel", dragEnd);
    });
  }
  /* ---- симуляц, шалгалт ---- */
  function newSim() { S = soMk(prog, live(), seed); hmiKey = ""; X.act("run", { on: false, n: "RUN" }); }
  function setChart() {
    const Ts = live().scan / 1000, vmax = SO.p / (2 * Ts);
    X.chartCfg({ x: "Туузны хурд v, дм/с", y: "Зөв ангилсан, % · алдсан импульс, %", type: "both", series: [{ n: "Зөв ангилсан, %", c: "#16a34a" }, { n: "Алдсан импульс, %", c: "#e11d48" }], xr: [0, 6.5], yr: [0, 105], lines: [{ x: +Math.min(6.4, vmax).toFixed(2), n: `v_max = p/(2T_s) = ${nf(vmax, 2)}`, c: "#7c3aed" }] });
    X.plotSet(0, sweep.map((q) => [q.v, q.pct])); X.plotSet(1, sweep.map((q) => [q.v, q.mp]));
  }
  function verdict(R, task) { const lampOk = task !== "cnt" || (R.lamp1 === 1 && R.lamp0 === 0); return R.pct >= 99.99 && lampOk; }
  function runTest() {
    const p = live(), R = soTest(prog, p); last = Object.assign({ v: p.v, scan: p.scan, task: p.task }, R);
    const ok = verdict(R, p.task), worst = R.errs.map((n, i) => [n, i]).filter((q) => q[0]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([n, i]) => `${SO_T[i].n} (${n})`).join(", ");
    X.row([p.task, p.v, p.scan, +(p.v / SO.p).toFixed(1), R.n, +R.pct.toFixed(1), R.miss, ok ? "ДАВСАН" : "унасан"]);
    if (ok) X.step(4);
    X.result(`<b>Автомат шалгалт (${R.n} эд анги, v = ${p.v} дм/с, T<sub>s</sub> = ${p.scan} мс): ${nf(R.pct, 1)} % зөв</b> ${ok ? "— программ даалгаврыг бүрэн биелүүлж байна ✓" : "— унасан."}` +
      (worst ? ` Буруу ангилсан: ${esc(worst)}.` : "") + (R.miss ? ` PLC <b>${R.miss}</b> энкодерийн импульс алдсан (f = ${nf(p.v / SO.p, 1)} Гц > 1/(2T<sub>s</sub>) = ${nf(500 / p.scan, 1)} Гц) — шилжих регистр хоцорно.` : "") +
      (R.jam ? ` ${R.jam} эд анги түлхэгчид тээглэсэн (хугацаа буруу).` : "") + (p.task === "cnt" ? ` H1: 1-р үе шатны төгсгөлд ${R.lamp1 ? "асав ✓" : "<b>асаагүй</b>"}, S1-ийн дараа ${R.lamp0 === 0 ? "унтрав ✓" : "<b>унтраагүй</b>"}.` : ""));
  }
  function runSweep() {
    const p = live(); sweep = [];
    for (const v of [1, 2, 3, 4, 5, 6]) { const R = soTest(prog, Object.assign({}, p, { v })); sweep.push({ v, pct: +R.pct.toFixed(1), mp: R.pulses ? +(R.miss / R.pulses * 100).toFixed(1) : 0 }); }
    setChart(); X.step(5); const good = sweep.filter((q) => q.pct >= 99.99).map((q) => q.v), vmax = SO.p / (2 * p.scan / 1000);
    X.result(`<b>Хурдны шүүрдэлт (T<sub>s</sub> = ${p.scan} мс):</b> 100 % зөв ангилсан хурд: ${good.length ? good.join(", ") + " дм/с" : "алга"}. Онолын хязгаар (энкодерийн импульсийг алдахгүй) v<sub>max</sub> = p/(2·T<sub>s</sub>) = ${nf(vmax, 2)} дм/с; түүнээс гадна түлхэгчийн хоцрогдол t<sub>Y</sub>·v нь ${nf(SO.tE * 6 / SO.p, 1)} алхам хүртэл өсдөг тул TOF-оор импульсийг сунгаж, N-ийг тохируулна.`);
  }
  function stats() { const n = S ? S.done : 0; return { n, pct: n ? S.ok / n * 100 : 0 }; }
  /* ---- дүрслэл ---- */
  const PY = (q) => (SO_T[q.ty].h ? SO.hT : SO.hS);
  function draw(dt) {
    let i = 0;
    if (S) {
      btex.offset.x = -(S.belt / 0.5) % 1; enc.rotation.y = -S.belt / 0.12;
      for (const q of S.parts) { if (i >= NP - 3) break; const h = PY(q); let x = q.x, y = BY, z = q.z;
        if (q.st) { const [bx, bz] = binC[q.bin], sl = q.slot % 12, tx = bx + ((sl % 2) - 0.5) * 0.42, tz = bz + ((Math.floor(sl / 2) % 2) - 0.5) * 0.34, ty = 0.05 + Math.floor(sl / 4) * 0.12;
          if (q.st === 1) { q.ft = Math.min(1, q.ft + dt / 0.35); const u = q.ft; x = lerp(q.fx, tx, u); z = lerp(q.fz, tz, u); y = lerp(BY, ty, u * u); if (u >= 1) q.st = 2; } else { x = tx; z = tz; y = ty; } }
        _p.set(x, y, z); _s.set(SO.r, h, SO.r); m4.compose(_p, _q, _s); pim.setMatrixAt(i, m4); pim.setColorAt(i, PC[q.ty]); i++; }
      for (let j = 0; j < 3; j++) { const ty = S.queue[j] ?? 0, h = SO_T[ty].h ? SO.hT : SO.hS; _p.set(SO.xF, BY + 0.06 + 0.1 + j * 0.45, SO.z0); _s.set(SO.r, h, SO.r); m4.compose(_p, _q, _s); pim.setMatrixAt(i, m4); pim.setColorAt(i, PC[ty]); i++; }
      push.forEach((pp, k) => { const fz = SO.f0 - S.e[k] * SO.st; pp.pad.position.z = fz + 0.025; pp.rod.scale.z = Math.max(0.01, 0.76 - (fz + 0.05)); });
      const ph = S.phys; beams[0].material.color.copy(ph[0] ? bOn : bOff); beams[1].material.color.copy(ph[1] ? bOn : bOff); beams[2].material.color.copy(ph[2] ? gOn : gOff); beams[3].material.color.copy(ph[3] ? pOn : pOff); beams[4].material.color.copy(ph[5] ? bOn : bOff);
    }
    for (; i < NP; i++) { m4.makeScale(0, 0, 0); pim.setMatrixAt(i, m4); }
    pim.instanceMatrix.needsUpdate = true; if (pim.instanceColor) pim.instanceColor.needsUpdate = true;
  }
  function leds10() {
    if (!S) return; soPhys(S); const src = S.run ? S.img : S.phys;
    for (let i = 0; i < 7; i++) leds.set(i, (S.force[i] >= 0 ? S.force[i] : src[i]) ? LC.in : leds.off);
    for (let i = 0; i < 4; i++) leds.set(7 + i, S.Q[i + 1] ? LC.out : leds.off);
    leds.set(11, S.run === 1 ? LC.run : leds.off); leds.set(12, S.run === 1 ? LC.run : leds.off); leds.set(13, S.run === 2 ? LC.step : leds.off); leds.set(14, S.Q[4] ? LC.red : leds.off);
    wrong.fill(0); for (let i = 0; i < S.parts.length; i++) { const q = S.parts[i]; if (q.st && !q.ok && q.bin >= 0) wrong[q.bin]++; }
    binL.forEach((l, k) => { const b = k === 3 ? 0 : k + 1, n = S.cnt[b], bd = wrong[b]; setL(l, `${k === 3 ? "Төгсгөл" : "Сав " + b}: ${n}${bd ? ` (✗${bd})` : ""}`); });
    const st = stats(); setL(lblS, `v ${nf(live().v, 1)} дм/с · f ${nf(live().v / SO.p, 1)} Гц · ${S.done ? nf(st.pct, 0) + " % зөв" : "—"}`);
  }

  const I = {
    title: "PLC программчлал: ангилагч шугамын функцийн блок диаграмм (FBD) — таймер, тоолуур, шилжих регистр, скан мөчлөг",
    goal: "Өндөр, металл, өнгөөр эд анги ангилах конвейерийн PLC программыг <b>функцийн блок диаграмм (IEC 61131-3 FBD)</b>-аар угсрах: AND/OR логик ба урвуулалт, <b>TON/TOF таймер, CTU тоолуур, SR триггер</b>, энкодероор цагтай <b>шилжих регистр</b>-ээр эд ангийг таних станцаас түлхэгч хүртэл мөрдөх; <b>скан мөчлөг</b> (оролт → логик → гаралт)-ийг алхамаар ажиглах, I/O хүчлэх, автомат шалгалтыг 100 %-иар давах, туузны хурд ба скан хугацааны хязгаарыг тогтоох.",
    kit: ["Модульчлагдсан ангилагч станц: туузан конвейер (M1), гравитацийн тэжээгч", "Мэдрэгч: дамжих цацрагт фото (B1), өндрийн фото (B2), индуктив M18 (B3), өнгөний мэдрэгч (B4), энкодер 20 мм/имп (B5), төгсгөлийн фото (B6)", "3 пневматик түлхэгч ба 5/2 соленоид хавхлагын блок", "PLC (CPU, DI/DO 24 В), HMI", "Программчлалын орчин (IEC 61131-3 FBD)", "Туршилтын эд анги: металл, улаан ба хар хуванцар, 2 өндөр"],
    theory: "<p><b>Скан мөчлөг:</b> оролтын дүрс унших → программ (FBD-д блокуудыг гүйцэтгэх дарааллаар) → гаралтын дүрс бичих; хугацаа T<sub>s</sub>. Скан доторх оролтын өөрчлөлт дараагийн сканд л харагдана. Санах ойт блокийн оролтод хойшхи блокийн гаралт холбогдвол өмнөх скан дахь утгыг уншина (буцах холбоо).</p>" +
      "<p><b>Блокууд (IEC 61131-3):</b> TON — IN нь PT хугацаа тасралтгүй 1 байхад Q = 1; TOF — IN унасны дараа Q нь PT хугацаа 1 хэвээр (импульс сунгах); CTU — CU-ийн өсөх ирмэг бүрт CV + 1, Q = (CV ≥ PV), R давамгай; SR — S1 давамгай бистабиль: Q = S1 + Q·R̄; оролтын ¬ — урвуулалт (Булийн NOT). Де Морган: ¬(a·b) = ¬a + ¬b.</p>" +
      "<p><b>Эд анги мөрдөх (шилжих регистр):</b> энкодерийн импульс бүрт регистрийг 1 байрлал шилжүүлж D-д таних станцын ангиллын битийг ачаална. Түлхэгч хүртэлх алхам N = (x<sub>түлхэгч</sub> − x<sub>мэдрэгч</sub>)/p; хавхлага ба цилиндрийн хоцрогдол t<sub>Y</sub>-ийг N' = N − t<sub>Y</sub>·v/p эсвэл TOF-оор нөхнө.</p>" +
      "<p><b>Түүвэрлэлтийн нөхцөл:</b> PLC импульс бүрийн 1 ба 0 үеийг хоёуланг нь «харах» ёстой: T<sub>s</sub> &lt; p/(2v) → v<sub>max</sub> = p/(2·T<sub>s</sub>), f<sub>энк</sub> = v/p &lt; 1/(2T<sub>s</sub>) (Найквистын санаа). Түүнээс хурдан бол өндөр хурдны тоолуур (HSC) эсвэл тасалдал хэрэглэнэ.</p>" +
      "<p><b>Мэдрэгч:</b> индуктив — зөвхөн металл, S<sub>n</sub> (Fe 1.0, Al ≈ 0.4); фото — цацраг таслагдахад; өнгөний мэдрэгч — RGB ялгаруулж ойлтын спектрээр. Ангиллын чанар = зөв ангилсан / нийт · 100 %.</p>",
    safety: "Пневматик түлхэгч хавчих аюултай — ажиллаж байхад гар хийхгүй, засвар хийхийн өмнө шахсан агаарыг хаагаад шугамын даралтыг гаргана (ISO 4414). Аваарын зогсоолт (ISO 13850) программаас үл хамааран тэжээлийг таслах ёстой. Оролт/гаралтыг хүчлэх нь машиныг гэнэт хөдөлгөж болох тул зөвхөн хамгаалалтын хаалт хаалттай, хүнгүй үед; хүчлэлтийг ажлын төгсгөлд заавал цуцална. Конвейерийн шүдлэн, эргэх булны хаалт.",
    steps: ["Даалгавар, I/O хүснэгтийг судалж ангиллын нөхцөлийг Булийн илэрхийллээр бичнэ", "FBD засварлагчид AND/OR блок, урвуулалтаар ангиллын логикийг угсарна", "Шилжих регистрийн N-ийг түлхэгч бүрийн зайгаар тооцож оруулна", "RUN горимд ажиллуулж, «Нэг скан»-аар скан мөчлөгийг ажиглан I/O хүчилж шалгана", "Автомат шалгалтыг 100 %-иар давна (cnt: CTU-ээр сав дүүргэх)", "Хурдны шүүрдэлтээр скан хугацааны хязгаар ба импульс алдалтыг тогтооно"],
    params: [
      { k: "task", n: "Даалгавар", opts: [["mat", "1. Материалаар ангилах"], ["cnt", "2. Тоолууртай (CTU, H1)"], ["hgt", "3. Өндрөөр ангилах"]], v: "mat" },
      { k: "v", n: "Туузны хурд v", u: "дм/с", min: 0.5, max: 6, step: 0.1, v: 2 },
      { k: "scan", n: "Скан хугацаа T_s", u: "мс", min: 1, max: 100, step: 1, v: 10 },
      { k: "gap", n: "Эд ангийн хоорондох зай", u: "дм", min: 1, max: 3, step: 0.1, v: 1.6 },
      { k: "ts", n: "Симуляцийн хурд", opts: [[1, "×1 (бодит хугацаа)"], [0.25, "×0.25 (удаашруулсан)"]], v: 1 },
    ],
    actions: [{ k: "run", n: "RUN", pri: true, icon: "play" }, { k: "scan1", n: "Нэг скан", icon: "timer" }, { k: "test", n: "Автомат шалгалт", icon: "check" }, { k: "sweep", n: "Хурдны шүүрдэлт", icon: "shuffle" },
      { k: "box", n: "S1: сав солисон", icon: "reset" }, { k: "ref", n: "Лавлах шийдэл", icon: "info" }, { k: "clear", n: "Программ цэвэрлэх", icon: "x" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Туузны хурд v, дм/с", y: "Зөв ангилсан, %", type: "both", series: [{ n: "Зөв ангилсан, %", c: "#16a34a" }, { n: "Алдсан импульс, %", c: "#e11d48" }] },
    cols: ["Даалгавар", "v, дм/с", "T_s, мс", "f_энк, Гц", "Эд анги", "Зөв, %", "Алдсан импульс", "Дүгнэлт"],
    view: { pos: [0.2, 9.6, 11.8], target: [0.4, 0.8, -0.7] },
    reset() { prog = soStart(P.task || "mat"); seed = newSeed(); sweep = []; last = null; newSim(); renderUI(); setChart(); X.result(null); drawFBD(); leds10(); draw(0); },
    onParam(k) {
      if (k === "task") { prog = soStart(P.task); newSim(); renderUI(); X.step(0); X.note(SO_TASK[P.task]); }
      else if (S) S.P = live();
      if (k === "scan") setChart();
    },
    onAction(k) {
      if (!S) newSim();
      if (k === "run") { S.run = S.run === 1 ? 0 : 1; S.stepT = 0; if (S.run) { S.acc = 0; X.step(3); } soOut(S); X.act("run", { on: S.run === 1, n: S.run === 1 ? "STOP" : "RUN" }); X.note(S.run ? "CPU RUN: конвейер ажиллаж, программ скан бүрт гүйцэтгэгдэнэ" : "CPU STOP: гаралтууд 0 (хүчлэлтээс бусад)"); }
      else if (k === "scan1") { if (S.run === 1) { X.note("Эхлээд STOP хийнэ үү — алхамаар горим", true); return; } S.run = 2; S.stepT = live().scan / 1000; X.step(3); X.act("run", { on: false, n: "RUN" }); }
      else if (k === "test") runTest();
      else if (k === "sweep") runSweep();
      else if (k === "box") { S.btn = 0.3; S.tc = 0; X.note("S1: сав солигдсон дохио (0.3 с) — I6 = 1"); }
      else if (k === "ref") { const r = soRef(P.task || "mat"); prog = { b: r.b, q: r.q }; progChanged(true); X.note("Лавлах шийдэл ачааллаа — блок бүрийг судлаад туршина уу"); }
      else if (k === "clear") { prog = { b: [], q: { Q1: "", Q2: "", Q3: "", Q4: "" } }; progChanged(true); }
      else if (k === "rec") { const st = stats(), p = live(); X.row([p.task, p.v, p.scan, +(p.v / SO.p).toFixed(1), st.n, +st.pct.toFixed(1), S.pulses - S.plcPulses, "амьд ажиллагаа"]); }
    },
    tick(dt) {
      if (S) {
        const H = Math.min(0.05, dt) * (+P.ts || 1);
        if (S.stepT > 0) { const h = Math.min(H, S.stepT); soAdv(S, h, false); S.stepT -= h; if (S.stepT <= 1e-9) { S.stepT = 0; soScan(S, live().scan / 1000); hmiKey = ""; } }
        else soAdv(S, H, true);
      }
      draw(dt);
      if (g10(dt)) leds10();
      if (g5(dt)) { drawFBD(); liveUI(false); }
    },
    read() {
      const p = live(), Ts = p.scan / 1000, st = stats(), r = [["CPU", !S ? "—" : S.run === 1 ? "RUN" : S.run === 2 ? "АЛХАМ" : "STOP"], ["Скан T_s / тоо", `${p.scan} мс / ${S ? S.scans : 0}`], ["Энкодер f = v/p", nf(p.v / SO.p, 1), "Гц"], ["f_max = 1/(2T_s)", nf(1 / (2 * Ts), 1), "Гц"], ["v_max = p/(2T_s)", nf(SO.p / (2 * Ts), 2), "дм/с"]];
      if (S) r.push(["Импульс физ / PLC", `${S.pulses} / ${S.plcPulses}`], ["Тэжээсэн / шийдсэн", `${S.fed} / ${S.done}`], ["Зөв ангилсан", S.done ? nf(st.pct, 1) : "—", "%"], ["Сав 1 / 2 / 3 / төгс", S.cnt[1] + " / " + S.cnt[2] + " / " + S.cnt[3] + " / " + S.cnt[0]]);
      if (S) { const k = prog.b.findIndex((b) => b.t === "CTU"); if (k >= 0 && S.bs[k]) r.push(["CTU (B" + (k + 1) + ") CV/PV", `${S.bs[k].cv} / ${prog.b[k].p}`]); }
      if (last) r.push(["Сүүлийн шалгалт", `${nf(last.pct, 1)} % (${last.v} дм/с)`]);
      return r;
    },
    busy: () => !!S && S.run === 1,
    snap: () => ({ seed, prog, run: S ? S.run : 0, force: S ? Array.from(S.force) : null, fq: S ? Array.from(S.fq) : null, sweep, last: last ? { pct: last.pct, v: last.v, scan: last.scan, task: last.task } : null }),
    load(s) {
      if (!s || !s.prog || !Array.isArray(s.prog.b)) return;
      const ok = (x) => typeof x === "string" && /^(I[0-6]|B\d{1,2}|1)?$/.test(x);
      prog = { b: s.prog.b.slice(0, SO.MB).filter((b) => b && SO_BT[b.t]).map((b) => soB(b.t, SO_BT[b.t].p.map((_, j) => (ok(b.s && b.s[j]) ? b.s[j] : "")), SO_BT[b.t].p.map((_, j) => !!(b.ng && b.ng[j])), clamp(+b.p || 0, 0, 10000))), q: {} };
      SO_OUT.forEach(([q]) => { prog.q[q] = ok(s.prog.q && s.prog.q[q]) ? s.prog.q[q] : ""; });
      seed = (+s.seed >>> 0) || seed; newSim(); S.run = s.run === 1 ? 1 : 0;
      if (Array.isArray(s.force)) s.force.forEach((v, i) => { if (i < 7) S.force[i] = clamp(+v | 0, -1, 1); });
      if (Array.isArray(s.fq)) s.fq.forEach((v, i) => { if (i < 5) S.fq[i] = clamp(+v | 0, -1, 1); });
      soOut(S); X.act("run", { on: S.run === 1, n: S.run === 1 ? "STOP" : "RUN" });
      sweep = Array.isArray(s.sweep) ? s.sweep.filter((q) => q && Number.isFinite(+q.v)).map((q) => ({ v: +q.v, pct: +q.pct || 0, mp: +q.mp || 0 })) : []; last = s.last || null;
      renderUI(); setChart();
    },
    dispose() { if (drag) dragEnd(null); btex.dispose(); beltM.dispose(); pim.material.dispose(); },
  };
  return I;
};

/* ======================= batch — SCADA: багцын реакторын HMI (ISA-88) ======================= */
// Нэгж: масс кг, T °C, дулаан кЖ, чадал кВт, хугацаа с. Пилот реактор 100 л (3D-д масштабтай загвар). Урвал A + ½… : 2 кг A + 1 кг B → 3 кг P, B-ээр 1-р эрэмбийн, экзотерм.
const BA = { cp: 2.5, Cv: 30, Cj: 25, UA0: 0.32, UAl: 0.012, Ta: 20, Tf: 20, dH: 250, kr: 0.0025, Tr: 343.15, Ea: 60000, Rg: 8.314, Ph: 12, Pc: 15, QA: 1.6, QB: 1.0, Qo: 2.5, tau: 1.2, mMax: 95, mJ: 25, mAg: 15, capA: 120, capB: 60, h: 0.5, Kp: 3, Ki: 3 / 600 };
const BA_PH = [["chA", "A цэнэглэх"], ["chB", "B цэнэглэх"], ["heat", "Халаах"], ["react", "Урвал (барих)"], ["cool", "Хөргөх"], ["dis", "Юүлэх"]];
const BA_ST = ["IDLE", "RUNNING", "HOLDING", "HELD", "RESTARTING", "STOPPING", "STOPPED", "ABORTING", "ABORTED", "COMPLETE"];
const BA_STN = { IDLE: "Сул (Idle)", RUNNING: "Ажиллаж байна (Running)", HOLDING: "Түр зогсоож байна (Holding)", HELD: "Түр зогссон (Held)", RESTARTING: "Сэргээж байна (Restarting)", STOPPING: "Зогсоож байна (Stopping)", STOPPED: "Зогссон (Stopped)", ABORTING: "Таслан зогсоож байна (Aborting)", ABORTED: "Таслан зогссон (Aborted)", COMPLETE: "Дууссан (Complete)" };
const BA_CMD = { start: { IDLE: "RUNNING" }, hold: { RUNNING: "HOLDING", RESTARTING: "HOLDING" }, restart: { HELD: "RESTARTING" }, stop: { RUNNING: "STOPPING", HELD: "STOPPING", HOLDING: "STOPPING" },
  abort: { RUNNING: "ABORTING", HOLDING: "ABORTING", HELD: "ABORTING", RESTARTING: "ABORTING", STOPPING: "ABORTING" }, reset: { COMPLETE: "IDLE", STOPPED: "IDLE", ABORTED: "IDLE" } };
const BA_TR = { HOLDING: ["HELD", 15], RESTARTING: ["RUNNING", 10], STOPPING: ["STOPPED", 20], ABORTING: ["ABORTED", 15] };
const BA_ACT = new Set(["RUNNING", "HOLDING", "HELD", "RESTARTING", "STOPPING", "ABORTING"]);
const BA_IL = [["XV-101/P-101 · A цэнэглэх", "dosA", [["outC", "XV-301 хаалттай"], ["lslA", "LSL-101 танк A > 2 кг"], ["lshh", "LSHH-201 m < 95 кг"]]],
  ["XV-102/P-102 · B цэнэглэх", "dosB", [["outC", "XV-301 хаалттай"], ["lslB", "LSL-102 танк B > 2 кг", "tB"], ["lshh", "LSHH-201 m < 95 кг"]]],
  ["TCU · хүрмийг халаах", "heat", [["agRun", "M-201 ажиллаж байна"], ["lvJ", "Түвшин ≥ хүрэм (25 кг)"], ["tahh", "TAHH-201: T < T_set + 12"]]],
  ["M-201 · хутгагч", "agit", [["lvAg", "Түвшин ≥ сэнс (15 кг)"], ["sw", "Орон нутгийн сэлгүүр AUTO", "sw"]]],
  ["XV-301 · юүлэх", "dis", [["t50", "TT-201 ≤ 50 °C"], ["drum", "Бочка байрлалд (ZS-302)", "drum"], ["dosC", "Цэнэглэх урсгал 0"]]],
  ["Хөргөлтийн ус", "cw", [["cw", "FSL-205 хөргөлтийн урсгал", "cool"]]]];
function baMk(seed) { return { st: "IDLE", stT: 0, ph: -1, t: 0, A: 0, B: 0, P: 0, T: 20, Tj: 20, Tjsp: 20, Qh: 0, tA: 100, tB: 50, drum: 0, fA: 0, fB: 0, fO: 0, pA: 0, pB: 0, out: 0, ag: 0, agSw: 1, drumOk: 1, coolOk: 1, coolArm: 0,
  I: 0, rB: 0, W: 0, dos0: 0, dosEnd: 0, rx: 0, Bin: 0, Xd: 0, hold: "", r: rng(seed), alm: [], rcp: null, b: null, hist: [], nb: 0, IL: { c: {} } }; }
function baIlk(S, R, o) { // o — дахин ашиглах объект (кадр бүрд шинээр үүсгэхгүй)
  o = o || { c: {} }; const m = S.A + S.B + S.P, c = o.c;
  c.outC = !S.out; c.lslA = S.tA > 2; c.lslB = S.tB > 2; c.lshh = m < BA.mMax; c.agRun = S.ag > 0; c.lvJ = m >= BA.mJ; c.tahh = S.T < R.Tset + 12; c.lvAg = m >= BA.mAg; c.sw = !!S.agSw; c.t50 = S.T <= 50; c.drum = !!S.drumOk; c.dosC = !S.pA && !S.pB && S.fA + S.fB < 0.02; c.cw = !!S.coolOk;
  o.dosA = c.outC && c.lslA && c.lshh; o.dosB = c.outC && c.lslB && c.lshh; o.heat = c.agRun && c.lvJ && c.tahh; o.agit = c.lvAg && c.sw; o.dis = c.t50 && c.drum && c.dosC; o.cw = c.cw; return o;
}
function baAlm(S, id, on, msg, pr) {
  let a = null; for (let i = 0; i < S.alm.length; i++) if (S.alm[i].id === id) a = S.alm[i];
  if (on) { if (!a) { S.alm.unshift({ id, msg, pr, on: 1, ack: 0, t: S.t }); if (S.alm.length > 14) S.alm.pop(); } else if (!a.on) { a.on = 1; a.ack = 0; a.t = S.t; a.msg = msg; } }
  else if (a && a.on) { a.on = 0; if (a.ack) S.alm.splice(S.alm.indexOf(a), 1); }
}
const baIdeal = (R) => { const m = R.mA + R.mB, C = m * BA.cp + BA.Cv; return R.mA / BA.QA + R.mB / BA.QB + C * Math.max(0, R.Tset - 20) / 10 + R.tHold * 60 + C * Math.max(0, R.Tset - R.Tdis) / 9 + m / BA.Qo + 60; };
function baCmd(S, k) {
  const to = (BA_CMD[k] || {})[S.st]; if (!to) return false;
  if (k === "start") { S.rcp = Object.assign({}, S.R); S.b = { id: ++S.nb, t0: S.t, held: 0, Tmax: S.T, dos: [0, 0], fin: 0 }; S.ph = 0; S.dos0 = S.W; S.dosEnd = 0; S.I = 0; S.rx = 0; S.Bin = 0; S.Xd = 0; S.hold = ""; }
  if (k === "restart") S.hold = "";
  if (k === "reset") { S.ph = -1; S.b = null; S.tA = BA.capA * 0.83; S.tB = S.R.fault === "lowB" ? 12 : 50; S.drum = 0; S.alm = S.alm.filter((a) => a.on); }
  S.st = to; S.stT = 0; return true;
}
function baFin(S, how) {
  const b = S.b; if (!b || b.fin) return; const R = S.rcp; b.fin = 1; b.how = how; b.cyc = S.t - b.t0; b.X = how === "COMPLETE" ? S.Xd : S.Bin > 0 ? 1 - S.B / S.Bin : 0;
  b.ideal = baIdeal(R); b.R = R; b.ok = how === "COMPLETE" && b.X >= 0.95 && b.Tmax <= R.Tset + 8 && Math.abs(b.dos[0] - R.mA) <= 0.015 * R.mA && Math.abs(b.dos[1] - R.mB) <= 0.015 * R.mB;
  S.hist.push({ id: b.id, how, cyc: b.cyc, held: b.held, ideal: b.ideal, ok: b.ok, X: b.X, Tmax: b.Tmax, dos: b.dos.slice(), mA: R.mA, mB: R.mB, preA: R.preA, preB: R.preB, Tset: R.Tset }); if (S.hist.length > 30) S.hist.shift();
  S.fin = b;
}
// нэг дэд алхам (h с): ISA-88 төлөв + фазын логик + түгжээ + масс/дулааны баланс
function baStep(S, h) {
  const R = S.rcp || S.R, ph = S.ph >= 0 && BA_PH[S.ph] ? BA_PH[S.ph][0] : "", IL = baIlk(S, R, S.IL), m = S.A + S.B + S.P;
  S.t += h; S.stT += h;
  if (S.b && !S.b.fin && (S.st === "HOLDING" || S.st === "HELD" || S.st === "RESTARTING")) S.b.held += h;
  const tr = BA_TR[S.st]; if (tr && S.stT >= tr[1]) { S.st = tr[0]; S.stT = 0; if (S.st === "STOPPED" || S.st === "ABORTED") baFin(S, S.st); }
  if (S.R.fault === "cool" && S.coolArm && S.st === "RUNNING" && ((ph === "heat" && S.T >= R.Tset - 12) || ph === "react")) { S.coolOk = 0; S.coolArm = 0; } // халаалтын төгсгөлд хөргөлт тасарна
  // фазын логик
  let pA = 0, pB = 0, out = 0, mode = "idle";
  const run = S.st === "RUNNING", dosD = S.W - S.dos0;
  if (run && ph === "chA") { if (!IL.dosA) baHold(S, "Түгжээ: A цэнэглэх хориглогдсон (" + (IL.c.lslA ? "LSHH/XV-301" : "LSL-101 танк A хоосон") + ")"); else if (!S.dosEnd && dosD < R.mA - R.preA) pA = R.drib && dosD > R.mA - 3 ? 0.2 : 1; else S.dosEnd = 1; }
  if (run && ph === "chB") { if (!IL.dosB) baHold(S, "Түгжээ: B цэнэглэх хориглогдсон (" + (IL.c.lslB ? "LSHH/XV-301" : "LSL-102 танк B хоосон") + ")"); else if (!S.dosEnd && dosD < R.mB - R.preB) pB = R.drib && dosD > R.mB - 3 ? 0.2 : 1; else S.dosEnd = 1; }
  if ((ph === "heat" || ph === "react") && BA_ACT.has(S.st) && S.st !== "STOPPING" && S.st !== "ABORTING") mode = "pid";
  if (run && (ph === "heat" || ph === "react") && !IL.heat) baHold(S, IL.c.agRun ? "TAHH эсвэл түвшин бага — халаалт хориглогдов" : "Түгжээ: M-201 хутгагч ажиллахгүй — халааж болохгүй");
  if (run && ph === "cool") mode = "cool";
  if (run && ph === "dis") { if (!IL.dis) baHold(S, "Түгжээ: XV-301 юүлэх хориглогдсон (" + (!IL.c.drum ? "бочка байхгүй" : !IL.c.t50 ? "T > 50 °C" : "цэнэглэлт идэвхтэй") + ")"); else out = 1; mode = "cool"; }
  if (S.st === "STOPPING" || S.st === "STOPPED" || S.st === "ABORTING" || S.st === "ABORTED") mode = "cool";
  S.pA = pA; S.pB = pB; S.out = out;
  S.ag = BA_ACT.has(S.st) && S.ph >= 0 && IL.agit ? 1 : 0;
  // температурын удирдлага: каскад — мастер PI (реактор) → TCU (хүрэм)
  if (mode === "pid") { const e = R.Tset - S.T; if (Math.abs(e) < 6) S.I = clamp(S.I + BA.Ki * e * h, -30, 30); S.Tjsp = clamp(R.Tset + BA.Kp * e + S.I, 10, Math.min(140, R.Tset + 40)); } // нөхцөлт интеграл — windup-аас хамгаална
  else if (mode === "cool") { S.Tjsp = 12; } else S.Tjsp = S.Tj;
  S.Qh = clamp(2.0 * (S.Tjsp - S.Tj), -(S.coolOk ? BA.Pc : 0), IL.heat || mode !== "pid" ? (mode === "cool" ? 0 : BA.Ph) : 0); if (mode === "idle") S.Qh = 0;
  // масс
  const qa = S.pA * BA.QA * (S.tA > 0.05 ? 1 : 0), qb = S.pB * BA.QB * (S.tB > 0.05 ? 1 : 0), kf = Math.min(1, h / BA.tau);
  S.fA += (qa - S.fA) * kf; S.fB += (qb - S.fB) * kf; if (S.fA < 1e-4) S.fA = 0; if (S.fB < 1e-4) S.fB = 0;
  const dA = Math.min(S.fA * h, S.tA), dB = Math.min(S.fB * h, S.tB); S.tA -= dA; S.tB -= dB; S.A += dA; S.B += dB; S.Bin += dB;
  if (S.b && !S.b.fin) { if (ph === "chA") S.b.dos[0] += dA; if (ph === "chB") S.b.dos[1] += dB; }
  S.fO += ((S.out ? BA.Qo * Math.min(1, m / 4) : 0) - S.fO) * Math.min(1, h / 0.8); if (S.fO < 1e-4) S.fO = 0;
  if (m > 1e-6 && S.fO > 0) { const q = Math.min(S.fO * h, m), f = q / m; S.A -= S.A * f; S.B -= S.B * f; S.P -= S.P * f; S.drum += q; }
  // урвал (Аррениус, хутгалтгүй үед массын шилжилт удаан)
  const k = BA.kr * Math.exp(-BA.Ea / BA.Rg * (1 / (S.T + 273.15) - 1 / BA.Tr)) * (S.ag ? 1 : 0.3);
  const rB = Math.max(0, Math.min(k * Math.min(S.B, S.A / 2), S.B / h, S.A / (2 * h))); S.B -= rB * h; S.A -= 2 * rB * h; S.P += 3 * rB * h; S.rB = rB;
  // дулаан: (m·c_p + C_v)·dT/dt = UA(T_j − T) + ΔH·r_B − UA_алд(T − T_орч) + ṁ_орох·c_p(T_f − T)
  const M2 = S.A + S.B + S.P, C = M2 * BA.cp + BA.Cv, UA = BA.UA0 * Math.min(1, M2 / 60) * (S.ag ? Math.pow(Math.max(0.2, R.rpm / 150), 0.67) : 0.3), qj = UA * (S.Tj - S.T);
  S.Tj += (S.Qh - qj - 0.02 * (S.Tj - BA.Ta)) / BA.Cj * h;
  S.T += (qj + BA.dH * rB - BA.UAl * (S.T - BA.Ta) + (dA + dB) / h * BA.cp * (BA.Tf - S.T) + (S.ag ? 0.12 : 0)) / C * h;
  if (!Number.isFinite(S.T) || !Number.isFinite(S.Tj)) { S.T = 20; S.Tj = 20; }
  S.W = Math.max(0, S.A + S.B + S.P + S.r.g() * 0.03);
  if (S.b && !S.b.fin) S.b.Tmax = Math.max(S.b.Tmax, S.T);
  // фазын шилжилт
  if (run && S.st === "RUNNING") {
    let next = false;
    if ((ph === "chA" || ph === "chB") && S.dosEnd && S.fA + S.fB < 0.005) next = true;
    else if (ph === "heat" && S.T >= R.Tset - 0.5) next = true;
    else if (ph === "react") { if (Math.abs(S.T - R.Tset) <= 3) S.rx += h; if (S.rx >= R.tHold * 60) next = true; }
    else if (ph === "cool" && S.T <= R.Tdis) next = true;
    else if (ph === "dis" && M2 < 0.3) { S.st = "COMPLETE"; S.stT = 0; S.ph = BA_PH.length; baFin(S, "COMPLETE"); }
    if (next) { if (ph === "react" || (ph === "cool" && !S.Xd)) S.Xd = S.Bin > 0 ? 1 - S.B / S.Bin : 0; S.ph++; S.dos0 = S.W; S.dosEnd = 0; if (BA_PH[S.ph] && BA_PH[S.ph][0] === "dis") S.Xd = S.Bin > 0 ? 1 - S.B / S.Bin : 0; }
  }
  // дохиолол (ISA-18.2: идэвхтэй / хүлээн зөвшөөрөөгүй)
  const act = BA_ACT.has(S.st);
  baAlm(S, "TAH", act && S.T > R.Tset + 6, "TAH-201: реакторын T өндөр (> T_set + 6 °C)", 2);
  baAlm(S, "TAHH", S.T > R.Tset + 12, "TAHH-201: T хэт өндөр (> T_set + 12 °C) — АВТОМАТ ABORT", 1);
  if (S.T > R.Tset + 12 && (S.st === "RUNNING" || S.st === "HOLDING" || S.st === "HELD" || S.st === "RESTARTING")) baCmd(S, "abort");
  baAlm(S, "LSLB", S.tB <= 2, "LSL-102: танк B-ийн түвшин бага", 2); baAlm(S, "LSLA", S.tA <= 2, "LSL-101: танк A-ийн түвшин бага", 2);
  baAlm(S, "FSL", !S.coolOk, "FSL-205: хөргөлтийн усны урсгал алга", 1);
  baAlm(S, "ILK", !!S.hold && act, S.hold || "Түгжээ", 2);
}
function baHold(S, why) { if (S.st !== "RUNNING") return; S.hold = why; S.st = "HOLDING"; S.stT = 0; S.pA = S.pB = S.out = 0; }
// хүрмийн шингэний шэйдер: температурын өнгө + урсгалын судал (GLSL ES 1.0)
const JK_VS = "varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const JK_FS = "uniform float uT; uniform float uTime; uniform float uFlow; varying vec2 vUv; varying vec3 vN;" +
  "vec3 ramp(float t){ t = clamp(t, 0.0, 1.0); vec3 c1 = vec3(0.12, 0.42, 0.95); vec3 c2 = vec3(0.95, 0.82, 0.22); vec3 c3 = vec3(0.92, 0.18, 0.08); return t < 0.5 ? mix(c1, c2, t * 2.0) : mix(c2, c3, t * 2.0 - 1.0); }" +
  "void main(){ float s = sin(vUv.y * 22.0 + vUv.x * 37.7 - uTime * uFlow * 5.0) * 0.5 + 0.5; vec3 c = ramp(uT) * (0.72 + 0.28 * s); float rim = pow(1.0 - abs(vN.z), 2.0); gl_FragColor = vec4(c + rim * 0.12, 0.5 + 0.22 * s); }";

M.batch = (X) => {
  const P = X.p, ust = { box: null };
  let S = null, seed = newSeed(), lastPlot = -1, uiKeys = {}, g4 = gate(4), g10 = gate(10), simT = 0;
  const rcp = () => ({ mA: +P.mA, mB: +P.mB, Tset: +P.Tset, tHold: +P.tHold, Tdis: +P.Tdis, rpm: +P.rpm, preA: +P.preA, preB: +P.preB, drib: !!P.drib, fault: P.fault || "none" });
  /* ---- 3D: түүхий эдийн танкууд ---- */
  const ub = UBOX(), cA = X.col("#60a5fa"), cB = X.col("#facc15"), cP = X.col("#22c55e"), tmpC = X.col("#ffffff"), vOn = X.col("#22c55e"), vOff = X.col("#9ca3af");
  const tank = (x, z, hex, nm) => { const g = new T.Group(); X.add(g, x, 0, z);
    inst(X, ub, X.mat("#64748b", { m: 0.6 }), [[-0.45, 0, -0.45, 0.08, 0.95, 0.08], [0.45, 0, -0.45, 0.08, 0.95, 0.08], [-0.45, 0, 0.45, 0.08, 0.95, 0.08], [0.45, 0, 0.45, 0.08, 0.95, 0.08]], null, g);
    const sh = X.cyl(0.62, 0.62, 2.0, own(X, "#e2e8f0", { op: 0.3, r: 0.15, side: 1 }), { seg: 28 }); sh.position.y = 0.95; sh.renderOrder = 2; g.add(sh);
    const lq = X.cyl(0.58, 0.58, 1, own(X, hex, { op: 0.82, r: 0.2 }), { seg: 28 }); lq.position.y = 0.97; lq.renderOrder = 1; g.add(lq);
    const top = X.cyl(0.64, 0.64, 0.06, "#94a3b8", { m: 0.6 }); top.position.y = 2.95; g.add(top); X.tag(sh, nm); return lq; };
  const lqA = tank(-6.3, -1.5, "#60a5fa", "Танк T-101: түүхий эд A (120 кг), LSL-101"), lqB = tank(-6.3, 1.5, "#facc15", "Танк T-102: түүхий эд B (60 кг), LSL-102");
  const valve = (x, y, z, nm) => { const v = X.box(0.2, 0.2, 0.2, "#475569", { m: 0.5 }); X.add(v, x, y - 0.1, z); const cap = X.box(0.16, 0.12, 0.16, own(X, "#9ca3af", { r: 0.4 })); X.add(cap, x, y + 0.1, z); X.tag(v, nm); return cap.material; };
  const vA = valve(-5.5, 0.5, -1.5, "XV-101 — A-ийн хавхлага"), vB = valve(-5.5, 0.5, 1.5, "XV-102 — B-ийн хавхлага"), vO = valve(-1.2, 1.25, 0.55, "XV-301 — юүлэх хавхлага");
  const pump = (x, z, nm) => { const b = X.cyl(0.24, 0.24, 0.3, "#0e7490", { m: 0.4, seg: 20 }); b.rotation.x = Math.PI / 2; X.add(b, x, 0.3, z - 0.15); const mo = X.cyl(0.17, 0.17, 0.5, "#1d4ed8", { m: 0.4, seg: 18 }); mo.rotation.z = Math.PI / 2; X.add(mo, x + 0.42, 0.3, z); X.tag(b, nm); return b; };
  const pmA = pump(-4.4, -1.5, "P-101 — A-ийн тунлах насос (1.6 кг/с)"), pmB = pump(-4.4, 1.5, "P-102 — B-ийн тунлах насос (1.0 кг/с)");
  const flowT = [stripeTex("#93c5fd", "#1e3a8a"), stripeTex("#fde68a", "#a16207"), stripeTex("#86efac", "#166534"), stripeTex("#fca5a5", "#7f1d1d"), stripeTex("#bfdbfe", "#1e40af")];
  const pipe = (pts, ti, len) => { flowT[ti].repeat.set(len / 0.35, 1); const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), 64, 0.045, 8, false), own(X, "#ffffff", { r: 0.4, map: flowT[ti] })); X.g.add(m); return m; };
  pipe([[-5.7, 0.45, -1.5], [-4.6, 0.32, -1.5], [-3.6, 0.6, -1.4], [-3.2, 4.25, -1.0], [-2.0, 4.35, -0.4], [-1.45, 3.95, -0.25]], 0, 9);
  pipe([[-5.7, 0.45, 1.5], [-4.6, 0.32, 1.5], [-3.6, 0.6, 1.4], [-3.2, 4.25, 1.0], [-2.0, 4.35, 0.4], [-1.45, 3.95, 0.25]], 1, 9);
  pipe([[-1.2, 1.5, 0.0], [-1.2, 1.2, 0.35], [-1.2, 1.15, 1.2], [-1.2, 1.1, 1.8], [-1.2, 1.05, 2.05]], 2, 2.6);
  pipe([[1.2, 0.9, -1.55], [0.6, 1.0, -1.2], [-0.2, 1.9, -0.6], [-0.3, 1.95, -0.45]], 3, 3);
  pipe([[1.2, 1.2, -1.45], [0.5, 2.6, -1.0], [-0.25, 3.0, -0.55], [-0.3, 3.0, -0.45]], 4, 3);
  /* ---- реактор R-201 ---- */
  const RX = -1.2, RY = 1.6, RH = 2.2;
  inst(X, ub, X.mat("#475569", { m: 0.6 }), [[RX - 0.85, 0, -0.85, 0.1, RY + 0.4, 0.1], [RX + 0.85, 0, -0.85, 0.1, RY + 0.4, 0.1], [RX - 0.85, 0, 0.85, 0.1, RY + 0.4, 0.1], [RX + 0.85, 0, 0.85, 0.1, RY + 0.4, 0.1], [RX, RY + 0.35, 0, 1.9, 0.06, 1.9]]);
  inst(X, new T.CylinderGeometry(0.11, 0.11, 0.14, 14), X.mat("#cbd5e1", { m: 0.8 }), [[RX - 0.85, 0.07, -0.85], [RX + 0.85, 0.07, -0.85], [RX, 0.07, 0.85]]);
  const glass = X.lathe([[0.0, 0.0], [0.5, 0.05], [0.78, 0.25], [0.8, 0.5], [0.8, RH], [0.0, RH]], X.glass(), { seg: 36 }); X.add(glass, RX, RY, 0); glass.renderOrder = 3;
  X.tag(glass, "R-201: шилэн хүрэмт реактор 100 л (жигнүүр WT-201 дээр), TT-201");
  const jk = new T.ShaderMaterial({ uniforms: { uT: { value: 0.1 }, uTime: { value: 0 }, uFlow: { value: 0 } }, vertexShader: JK_VS, fragmentShader: JK_FS, transparent: true, depthWrite: false });
  const jacket = new T.Mesh(new T.CylinderGeometry(0.93, 0.93, 1.5, 40, 1, true), jk); X.add(jacket, RX, RY + 1.05, 0); jacket.renderOrder = 2; X.tag(jacket, "Халаах/хөргөх хүрэм: термо тос, TCU-ээс (өнгө — T_хүрэм)");
  const lqM = own(X, "#60a5fa", { op: 0.85, r: 0.15 }), liq = X.cyl(0.74, 0.74, 1, lqM, { seg: 32 }); X.add(liq, RX, RY + 0.12, 0); liq.renderOrder = 1;
  const lid = X.cyl(0.86, 0.86, 0.12, "#94a3b8", { m: 0.7, r: 0.3, seg: 32 }); X.add(lid, RX, RY + RH, 0);
  const mtr = X.cyl(0.22, 0.22, 0.6, "#1d4ed8", { m: 0.4, seg: 20 }); X.tag(X.add(mtr, RX, RY + RH + 0.12, 0), "M-201 — хутгагчийн мотор (VFD, 50–250 эрг/мин)");
  const imp = new T.Group(); X.add(imp, RX, RY + 0.35, 0); const shf = X.cyl(0.03, 0.03, RH - 0.2, "#d1d5db", { m: 0.9 }); imp.add(shf);
  [0, 1].forEach((i) => { const bl = X.box(1.0, 0.05, 0.16, "#cbd5e1", { m: 0.8 }); bl.rotation.set(0.5, i * Math.PI / 2, 0); bl.position.y = 0.05; imp.add(bl); });
  const tw = X.cyl(0.03, 0.03, 1.5, "#9ca3af", { m: 0.8 }); X.tag(X.add(tw, RX + 0.45, RY + 0.6, 0.35), "TT-201 — Pt100 термохоолой");
  const wt = X.screen(1.0, 0.34, { px: 256, bg: "#0b1a12" }); X.add(wt.mesh, RX, 1.1, 0.97); X.tag(wt.mesh, "WT-201 жигнүүрийн заалт (3 ачааллын мэдрэгч)");
  /* ---- TCU, бочка, HMI ---- */
  const tcu = X.box(1.1, 1.5, 0.8, "#e2e8f0", { r: 0.5 }); X.tag(X.add(tcu, 1.7, 0, -1.6), "TCU — термостат (халаах 12 кВт / хөргөх 15 кВт, TV-201)");
  const tsc = X.screen(0.8, 0.34, { px: 256, bg: "#1a0b0b" }); X.add(tsc.mesh, 1.7, 1.15, -1.19);
  const drum = X.cyl(0.45, 0.45, 1.0, own(X, "#1e40af", { r: 0.5, m: 0.3 }), { seg: 26 }); X.tag(X.add(drum, -1.2, 0, 2.05), "Бүтээгдэхүүний бочка (ZS-302 байрлалын мэдрэгч)");
  const drumL = X.cyl(0.4, 0.4, 1, own(X, "#22c55e", { op: 0.9 }), { seg: 22 }); X.add(drumL, -1.2, 0.05, 2.05); drumL.visible = false;
  const mon = X.monitor({ w: 4.0, h: 2.5 }); X.add(mon.g, 4.6, 0, -1.3, -0.25); X.tag(mon.g, "SCADA HMI: мнемосхем, фаз, тренд, дохиолол");
  const beacon = ledBank(X, [[0.4, 2.2, -2.5, 0.11], [0.4, 2.45, -2.5, 0.11], [0.4, 2.7, -2.5, 0.11]]); X.add(X.cyl(0.05, 0.05, 2.1, "#475569"), 0.4, 0, -2.5); X.tag(beacon.im, "Гэрлэн багана: ногоон — Running, шар — Held, улаан — хүлээн зөвшөөрөөгүй дохиолол");
  const BC = [X.col("#ef4444"), X.col("#facc15"), X.col("#22c55e")];
  X.label("T-101 A", [-6.3, 3.3, -1.5]); X.label("T-102 B", [-6.3, 3.3, 1.5]); X.label("R-201", [RX, 4.8, 0]); X.label("TCU", [1.7, 1.8, -1.6]);
  const lblT = X.label("", [RX + 2.3, 4.6, 0.4], { cls: "big" });

  /* ---- HMI зурах ---- */
  function drawHMI() {
    const c = mon.ctx, W = mon.W, H = mon.H, R = S.rcp || S.R; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const stc = S.st === "RUNNING" ? "#22c55e" : S.st === "HELD" || S.st === "HOLDING" ? "#facc15" : S.st === "ABORTED" || S.st === "ABORTING" ? "#ef4444" : "#94a3b8";
    txt(c, `Багц #${S.b ? S.b.id : S.nb} · ${S.st}`, 20, 30, { f: F(30, 800), c: stc }); txt(c, `t = ${nf(S.t / 60, 1)} мин · фаз: ${S.ph >= 0 && BA_PH[S.ph] ? BA_PH[S.ph][1] : "—"}`, W - 20, 30, { f: F(24, 700), c: "#cbd5e1", a: "right" });
    const lvl = (x, y, w, h, f, col, nm, v) => { c.strokeStyle = "#94a3b8"; c.lineWidth = 3; c.strokeRect(x, y, w, h); c.fillStyle = col; const hh = h * clamp(f, 0, 1); c.fillRect(x + 2, y + h - hh, w - 4, hh); txt(c, nm, x + w / 2, y - 16, { f: F(20, 800), c: "#e2e8f0", a: "center" }); txt(c, v, x + w / 2, y + h + 20, { f: FM(20), c: "#7dffb2", a: "center" }); };
    lvl(40, 110, 90, 170, S.tA / BA.capA, "#3b82f6", "T-101 A", nf(S.tA, 1) + " кг"); lvl(40, 360, 90, 140, S.tB / BA.capB, "#eab308", "T-102 B", nf(S.tB, 1) + " кг");
    const m = S.A + S.B + S.P; lvl(420, 120, 170, 260, m / 100, "#22c55e", "R-201", nf(S.W, 2) + " кг");
    const vsym = (x, y, on) => { c.fillStyle = on ? "#22c55e" : "#475569"; c.beginPath(); c.moveTo(x - 14, y - 10); c.lineTo(x + 14, y + 10); c.lineTo(x + 14, y - 10); c.lineTo(x - 14, y + 10); c.closePath(); c.fill(); };
    c.strokeStyle = "#64748b"; c.lineWidth = 4; c.beginPath(); c.moveTo(130, 260); c.lineTo(440, 260); c.moveTo(130, 470); c.lineTo(380, 470); c.lineTo(380, 300); c.lineTo(440, 300); c.moveTo(505, 380); c.lineTo(505, 470); c.lineTo(640, 470); c.stroke();
    vsym(190, 260, S.fA > 0.01); vsym(190, 470, S.fB > 0.01); vsym(505, 430, S.out);
    c.strokeStyle = S.pA ? "#22c55e" : "#475569"; c.beginPath(); c.arc(290, 260, 20, 0, TAU); c.stroke(); c.strokeStyle = S.pB ? "#22c55e" : "#475569"; c.beginPath(); c.arc(290, 470, 20, 0, TAU); c.stroke();
    txt(c, `TT-201 ${nf(S.T, 1)} °C`, 610, 150, { f: FM(24), c: S.T > R.Tset + 6 ? "#f87171" : "#fbbf24" }); txt(c, `TCU ${nf(S.Tj, 1)} °C`, 610, 190, { f: FM(22), c: "#fca5a5" }); txt(c, `SP ${R.Tset} °C`, 610, 228, { f: FM(22), c: "#cbd5e1" });
    txt(c, `M-201 ${S.ag ? R.rpm + " эрг/мин" : "зогссон"}`, 610, 266, { f: FM(20), c: S.ag ? "#7dffb2" : "#94a3b8" }); txt(c, `X = ${nf((S.Bin > 0 ? 1 - S.B / S.Bin : 0) * 100, 1)} %`, 610, 304, { f: FM(22), c: "#e2e8f0" });
    txt(c, `Бочка ${nf(S.drum, 1)} кг`, 650, 470, { f: FM(20), c: S.drumOk ? "#7dffb2" : "#f87171" });
    BA_PH.forEach(([, nm], i) => { const y = 360 + i * 30, st = i < S.ph ? "✓" : i === S.ph ? "▶" : "·"; txt(c, `${st} ${nm}`, 840, y, { f: F(20, 700), c: i === S.ph ? "#fbbf24" : i < S.ph ? "#86efac" : "#64748b" }); });
    const al = S.alm.find((a) => a.on && !a.ack) || S.alm.find((a) => a.on);
    if (al) { c.fillStyle = al.ack ? "#78350f" : (Math.floor(simT * 2) % 2 ? "#b91c1c" : "#7f1d1d"); c.fillRect(0, H - 52, W, 52); txt(c, `⚠ ${al.msg}${al.ack ? " (хүлээн зөвшөөрсөн)" : ""}`, 20, H - 26, { f: F(22, 800), c: "#fff" }); }
    mon.refresh();
  }
  /* ---- HMI-ийн DOM самбар ---- */
  function renderUI() {
    const rin = (k, n, u, mn, mx, st) => `<label style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span>${n}</span><span><input type="number" data-rk="${k}" min="${mn}" max="${mx}" step="${st}" value="${+P[k]}" style="width:78px;height:30px" aria-label="${n}"> ${u}</span></label>`;
    uiMount(X, `<div style="display:grid;gap:8px"><b>ISA-88 төлөвийн машин</b><div data-sm style="display:flex;flex-wrap:wrap;gap:4px"></div>
      <details><summary><b>Жор засах</b> (дараагийн багцад үйлчилнэ)</summary><div style="display:grid;gap:4px;margin-top:6px">${rin("mA", "A цэнэг", "кг", 10, 60, 0.5)}${rin("mB", "B цэнэг", "кг", 5, 30, 0.5)}${rin("Tset", "Урвалын T", "°C", 40, 90, 1)}${rin("tHold", "Барих хугацаа", "мин", 5, 60, 1)}${rin("Tdis", "Юүлэх T ≤", "°C", 25, 50, 1)}${rin("preA", "A in-flight нөхөлт", "кг", 0, 4, 0.05)}${rin("preB", "B in-flight нөхөлт", "кг", 0, 4, 0.05)}</div></details>
      <b>Фазууд</b><div data-phs style="display:grid;gap:3px"></div><b>Түгжээний матриц</b><div data-ilk style="display:grid;gap:5px"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><b>Дохиолол</b><button type="button" class="lab-mini" data-ack>Бүгдийг хүлээн зөвшөөрөх</button></div><div data-alm style="display:grid;gap:3px"></div></div>`, bindUI, ust);
    uiKeys = {}; liveUI();
  }
  function setHTML(sel, html) { const el = ust.box && ust.box.querySelector(sel); if (el && uiKeys[sel] !== html) { uiKeys[sel] = html; el.innerHTML = html; } }
  function liveUI() {
    if (!ust.box || !S) return; const R = S.rcp || S.R, IL = baIlk(S, R), cmds = Object.keys(BA_CMD).filter((k) => BA_CMD[k][S.st]);
    setHTML("[data-sm]", BA_ST.map((s) => `<span style="padding:3px 7px;border-radius:8px;font:700 11.5px ui-monospace,monospace;${s === S.st ? "background:#4338ca;color:#fff" : "background:#eef2ff;color:#475569"}">${s}</span>`).join("") + `<small style="flex-basis:100%">Зөвшөөрөгдөх команд: <b>${cmds.map((k) => k.toUpperCase()).join(", ") || "—"}</b>${S.hold ? ` · ⚠ ${esc(S.hold)}` : ""}</small>`);
    setHTML("[data-phs]", BA_PH.map(([k, nm], i) => { const pr = i < S.ph ? 1 : i === S.ph ? (k === "react" ? S.rx / Math.max(1, R.tHold * 60) : k === "heat" ? clamp((S.T - 20) / Math.max(1, R.Tset - 20), 0, 1) : k === "cool" ? clamp((R.Tset - S.T) / Math.max(1, R.Tset - R.Tdis), 0, 1) : k === "dis" ? clamp(1 - S.W / 60, 0, 1) : clamp((S.W - S.dos0) / Math.max(1, k === "chA" ? R.mA : R.mB), 0, 1)) : 0;
      return `<div style="display:flex;align-items:center;gap:6px"><span style="width:118px;font-weight:${i === S.ph ? 800 : 600};color:${i === S.ph ? "#4338ca" : i < S.ph ? "#15803d" : "#64748b"}">${i < S.ph ? "✓" : i === S.ph ? "▶" : "·"} ${nm}</span><span style="flex:1;height:8px;border-radius:4px;background:#e2e8f0;overflow:hidden"><span style="display:block;height:100%;width:${Math.round(pr * 100)}%;background:${i < S.ph ? "#22c55e" : "#4338ca"}"></span></span></div>`; }).join(""));
    setHTML("[data-ilk]", BA_IL.map(([nm, k, cs]) => `<div style="border:1px solid ${IL[k] ? "#bbf7d0" : "#fecaca"};border-radius:10px;padding:5px 8px;background:${IL[k] ? "#f0fdf4" : "#fef2f2"}"><b style="font-size:12.5px">${nm}</b> — <b style="color:${IL[k] ? "#15803d" : "#b91c1c"}">${IL[k] ? "ЗӨВШӨӨРСӨН" : "ХОРИГЛОСОН"}</b><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:3px">${cs.map(([ck, cn, fx]) => `<span style="font-size:12px;padding:2px 6px;border-radius:6px;background:#fff;border:1px solid #e2e8f0">${IL.c[ck] ? "✓" : "✗"} ${cn}${!IL.c[ck] && fx ? ` <button type="button" class="lab-mini" data-fix="${fx}">Засах</button>` : ""}</span>`).join("")}</div></div>`).join(""));
    setHTML("[data-alm]", S.alm.length ? S.alm.map((a) => `<div style="padding:4px 8px;border-radius:8px;font-size:12.5px;background:${a.on ? (a.ack ? "#fef3c7" : "#fee2e2") : "#f1f5f9"};color:${a.on ? "#7f1d1d" : "#64748b"}">${a.pr === 1 ? "🔴" : "🟠"} ${nf(a.t / 60, 1)} мин · ${esc(a.msg)} · <b>${a.on ? (a.ack ? "идэвхтэй, хүлээн зөвшөөрсөн" : "ИДЭВХТЭЙ, ХҮЛЭЭН ЗӨВШӨӨРӨӨГҮЙ") : "арилсан, хүлээн зөвшөөрөөгүй"}</b></div>`).join("") : `<p class="lab-muted">Идэвхтэй дохиолол алга.</p>`);
  }
  function bindUI(box) {
    box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.ack != null) I.onAction("ack"); else if (b.dataset.fix) fix(b.dataset.fix); X.sync(); });
    box.addEventListener("change", (e) => { const t = e.target; if (!t.dataset.rk) return; const k = t.dataset.rk, p = I.params.find((q) => q.k === k); if (!p) return; const v = clamp(Math.round((+t.value || 0) / p.step) * p.step, p.min, p.max); t.value = v; X.setParam(k, v); I.onParam(k, v); X.sync(); });
  }
  function fix(w) {
    if (!S) return; let msg = "";
    if (w === "tB" || (!w && S.tB < S.R.mB + 2)) { S.tB = BA.capB; S.tA = Math.max(S.tA, 60); msg = "Танк B-г дүүргэв (LSL-102 сэргэв)"; }
    else if (w === "sw" || (!w && !S.agSw)) { S.agSw = 1; msg = "M-201-ийн орон нутгийн сэлгүүрийг AUTO болгов"; }
    else if (w === "drum" || (!w && !S.drumOk)) { S.drumOk = 1; msg = "Хоосон бочкыг байрлуулав (ZS-302)"; }
    else if (w === "cool" || (!w && (!S.coolOk || S.coolArm))) { S.coolOk = 1; S.coolArm = 0; msg = "Хөргөлтийн усны хаалтыг нээж урсгалыг сэргээв"; }
    if (msg) { X.note(msg + (S.st === "HELD" ? " — одоо RESTART хийнэ" : "")); X.step(2); } else X.note("Засах шаардлагатай нөхцөл алга");
    liveUI();
  }
  function applyFault() {
    if (!S) return; const f = P.fault || "none"; S.agSw = f === "agit" ? 0 : 1; S.drumOk = f === "drum" ? 0 : 1; S.coolArm = f === "cool" ? 1 : 0; S.coolOk = 1;
    if (f === "lowB" && S.st === "IDLE") S.tB = 12; else if (f !== "lowB" && S.st === "IDLE" && S.tB < 40) S.tB = 50;
  }
  function setChart() { const R = S ? S.rcp || S.R : rcp(); X.chartCfg({ x: "t, мин", y: "T, °C · жин, кг", type: "line", series: [{ n: "TT-201 реактор, °C", c: "#e11d48" }, { n: "TCU хүрэм, °C", c: "#f59e0b" }, { n: "WT-201 жин, кг", c: "#2563eb" }], lines: [{ y: R.Tset, n: "T_set", c: "#7c3aed" }, { y: R.Tset + 6, n: "TAH", c: "#ef4444" }] }); }
  function oee() {
    const H = S.hist; if (!H.length) return null; let plan = 0, run = 0, ideal = 0, good = 0;
    for (const b of H) { plan += b.cyc; run += b.cyc - b.held; ideal += b.ideal; if (b.ok) good++; }
    const A = plan > 0 ? run / plan : 0, Pf = run > 0 ? Math.min(1, ideal / run) : 0, Q = good / H.length; return { A, P: Pf, Q, O: A * Pf * Q, n: H.length, good };
  }
  function report(b) {
    const R = b.R, inA = b.dos[0] - (R.mA - R.preA), inB = b.dos[1] - (R.mB - R.preB), o = oee();
    X.row([b.id, b.how, `${R.mA} / ${nf(b.dos[0], 2)}`, `${R.mB} / ${nf(b.dos[1], 2)}`, +nf(b.Tmax, 1), +nf(b.X * 100, 1), +nf(b.cyc / 60, 1), +nf(b.held / 60, 1), b.ok ? "OK" : "NOK"]);
    X.step(4); if (S.hist.length >= 2) X.step(5);
    X.result(`<b>Багц #${b.id} — ${esc(BA_STN[b.how])}.</b> A: ${nf(b.dos[0], 2)} кг (зорилт ${R.mA}, хазайлт ${nf((b.dos[0] / R.mA - 1) * 100, 2)} %), B: ${nf(b.dos[1], 2)} кг (${nf((b.dos[1] / R.mB - 1) * 100, 2)} %); бодит in-flight ≈ A ${nf(inA, 2)} кг, B ${nf(inB, 2)} кг → нөхөлтийг A ${nf(R.preA + b.dos[0] - R.mA, 2)}, B ${nf(R.preB + b.dos[1] - R.mB, 2)} кг болгож засна. ` +
      `T<sub>max</sub> = ${nf(b.Tmax, 1)} °C (≤ ${R.Tset + 8}), хувиргалт X = ${nf(b.X * 100, 1)} % (≥ 95), цикл ${nf(b.cyc / 60, 1)} мин (стандарт ${nf(b.ideal / 60, 1)}), түр зогссон ${nf(b.held / 60, 1)} мин → <b>${b.ok ? "чанар ХАНГАСАН" : "чанар ХАНГААГҮЙ"}</b>.` +
      (o ? ` <b>OEE (${o.n} багц) = A·P·Q = ${nf(o.A * 100, 1)} % × ${nf(o.P * 100, 1)} % × ${nf(o.Q * 100, 1)} % = ${nf(o.O * 100, 1)} %</b>.` : ""));
  }
  function newSim() { S = baMk(seed); S.R = rcp(); applyFault(); lastPlot = -1; X.plotClear(); setChart(); }
  /* ---- дүрслэл ---- */
  function draw(dt) {
    const m = S.A + S.B + S.P, f = clamp(m / 100, 0, 1);
    lqA.scale.y = Math.max(0.001, 1.96 * S.tA / BA.capA); lqB.scale.y = Math.max(0.001, 1.96 * S.tB / BA.capB);
    liq.scale.y = Math.max(0.001, (RH - 0.3) * f); liq.visible = m > 0.05;
    if (m > 0.05) { tmpC.copy(cA).multiplyScalar(S.A / m); _c2.copy(cB).multiplyScalar(S.B / m); tmpC.add(_c2); _c2.copy(cP).multiplyScalar(S.P / m); tmpC.add(_c2); lqM.color.copy(tmpC); }
    if (S.ag) imp.rotation.y += dt * (+P.rpm || 120) / 60 * TAU * 0.25;
    jk.uniforms.uT.value = clamp((S.Tj - 10) / 120, 0, 1); jk.uniforms.uTime.value = simT; jk.uniforms.uFlow.value = Math.min(1, Math.abs(S.Qh) / 6 + 0.15);
    flowT[0].offset.x -= S.fA * dt * 0.8; flowT[1].offset.x -= S.fB * dt * 0.8; flowT[2].offset.x -= S.fO * dt * 0.6; const jf = Math.abs(S.Qh) > 0.2 ? dt * 0.6 : 0; flowT[3].offset.x -= jf; flowT[4].offset.x += jf;
    pmA.rotation.y += S.pA ? dt * 12 : 0; pmB.rotation.y += S.pB ? dt * 12 : 0;
    vA.color.copy(S.fA > 0.01 || S.pA ? vOn : vOff); vB.color.copy(S.fB > 0.01 || S.pB ? vOn : vOff); vO.color.copy(S.out ? vOn : vOff);
    drumL.visible = S.drum > 0.2; drumL.scale.y = Math.max(0.001, 0.9 * clamp(S.drum / 100, 0, 1)); drum.visible = !!S.drumOk;
    let unack = false; for (let i = 0; i < S.alm.length; i++) if (!S.alm[i].ack) unack = true; const blink = Math.floor(simT * 3) % 2;
    beacon.set(0, unack && blink ? BC[0] : beacon.off); beacon.set(1, S.st === "HELD" || S.st === "HOLDING" ? BC[1] : beacon.off); beacon.set(2, S.st === "RUNNING" ? BC[2] : beacon.off);
  }
  const _c2 = X.col("#000000");

  const I = {
    title: "SCADA/HMI: багцын реакторын процесс — ISA-88 төлөвийн машин, жор, түгжээ, дохиолол, багцын тайлан ба OEE",
    goal: "Жигнүүртэй хүрэмт реакторт хоёр түүхий эдийг холих экзотерм <b>багцын процесс</b>-ийг SCADA/HMI-ээр удирдах: <b>жор</b> (ISA-88: процедур → фаз) засах, багцыг START хийж <b>фазын төлөв</b> (Running, Held, Aborted…)-ийн шилжилтийг Hold, Restart, Stop, Abort командаар судлах; <b>түгжээний матриц</b>-ийн нөхцөлийг биелүүлэх, дохиоллыг хүлээн зөвшөөрөх; масс ба дулааны балансын загвараар тунлалтын in-flight хазайлт, температурын хэтрэлт, хувиргалт, цикл хугацааг үнэлж <b>багцын тайлан</b> болон <b>OEE = A·P·Q</b>-г тооцох.",
    kit: ["Пилот реактор R-201 (100 л, шилэн, хүрэмтэй), 3 ачааллын мэдрэгчтэй жигнүүр WT-201", "Түүхий эдийн танк T-101/T-102, тунлах насос P-101/P-102, хавхлага XV-101/102/301", "Термостат TCU (12 кВт халаах / 15 кВт хөргөх), Pt100 TT-201", "Хутгагч M-201 (VFD)", "PLC/DCS, SCADA HMI, гэрлэн багана", "Бүтээгдэхүүний бочка, байрлалын мэдрэгч ZS-302"],
    theory: "<p><b>ISA-88 (IEC 61512):</b> физик загвар (талбай → нэгж → удирдлагын модуль), процедурын загвар (процедур → нэгжийн процедур → үйлдэл → <b>фаз</b>), жор (ерөнхий → мастер → удирдлагын). Төлөвүүд: Idle → Running → Complete; Running → Holding → Held → Restarting → Running; Stopping → Stopped; Aborting → Aborted; Reset → Idle. Hold — процессыг аюулгүй түр зогсоож үргэлжлүүлж болно, Abort — яаралтай зогсоол, багц ихэвчлэн гологдол.</p>" +
      "<p><b>Масс баланс:</b> dm/dt = ṁ<sub>A</sub> + ṁ<sub>B</sub> − ṁ<sub>гарах</sub>; тунлалтыг жингээр, насосыг m ≥ m<sub>зорилт</sub> − m<sub>in-flight</sub> үед зогсооно; in-flight ≈ Q·τ (хоолойд үлдсэн, хавхлагын хаалтын хугацаа) → дараагийн багцад нөхөлтийг засна; удаан тунлалт (dribble) in-flight-ийг багасгана.</p>" +
      "<p><b>Урвал:</b> 2A + B → 3P (масс), r<sub>B</sub> = k(T)·min(m<sub>B</sub>, m<sub>A</sub>/2), k = k<sub>ref</sub>·exp[−E<sub>a</sub>/R·(1/T − 1/T<sub>ref</sub>)], E<sub>a</sub> = 60 кЖ/моль, k<sub>ref</sub>(70 °C) = 0.0025 1/с, ΔH = 250 кЖ/кг B (сургалтын утга).</p>" +
      "<p><b>Дулааны баланс:</b> (m·c<sub>p</sub> + C<sub>v</sub>)·dT/dt = UA·(T<sub>j</sub> − T) + ΔH·r<sub>B</sub> − UA<sub>алд</sub>·(T − T<sub>орч</sub>) + ṁ<sub>орох</sub>·c<sub>p</sub>·(T<sub>f</sub> − T); UA ∝ (норм. хутгалт)<sup>2/3</sup> ба норсон талбай. Каскад удирдлага: мастер PI (T) → TCU (T<sub>j</sub>). Адиабат өсөлт ΔT<sub>ad</sub> = ΔH·m<sub>B</sub>/(m·c<sub>p</sub>) ≈ 28 K — хөргөлт тасарвал T хэтэрч TAH, цаашид TAHH (автомат Abort).</p>" +
      "<p><b>Түгжээ (interlock):</b> гүйцэтгэх элемент бүрийн зөвшөөрөл = нөхцлүүдийн AND (матриц); фаз ажиллаж байхад зөвшөөрөл алга болбол нэгж автоматаар Hold. <b>Дохиолол</b> (ISA-18.2): идэвхтэй/арилсан × хүлээн зөвшөөрсөн/үгүй.</p>" +
      "<p><b>OEE = A·P·Q:</b> A = (төлөвлөсөн − зогсолт)/төлөвлөсөн, P = (стандарт цикл × багцын тоо)/ажилласан хугацаа, Q = чанарт тэнцсэн/нийт багц.</p>",
    safety: "Экзотерм урвалд хөргөлтийн чадал ба TAHH түгжээг программаар тойрохгүй (IEC 61511 SIS); хүрмийг халаахаас өмнө хутгагч ажиллаж, хүрэм бүрэн норсон байх; халуун (> 50 °C) бүтээгдэхүүнийг юүлэхгүй; түүхий эд химийн бодистой ажиллахад нүдний шил, бээлий, бочка газардуулах (статик цэнэг); савыг хэт дүүргэлтээс LSHH хамгаална; засварын өмнө LOTO.",
    steps: ["Жорыг (A, B масс, T, барих хугацаа, in-flight нөхөлт) шалгаж засна", "Багцыг START-аар эхлүүлж цэнэглэх фазыг жигнүүрээр хянана", "Түгжээний нөхцөлийг (хутгагч, танк, бочка, хөргөлт) биелүүлж RESTART хийнэ", "Дохиоллыг хүлээн зөвшөөрч, Hold ба Abort-ын ялгааг туршина", "Урвал, хөргөлт, юүлэлтийг дуусгаж багцын тайланг гаргана", "Хоёроос дээш багцаар OEE = A·P·Q ба тунлалтын хазайлтыг шинжилнэ"],
    params: [
      { k: "ts", n: "Симуляцийн хурд", opts: [[30, "×30"], [60, "×60"], [120, "×120"], [240, "×240"]], v: 120 },
      { k: "mA", n: "Жор: A цэнэг", u: "кг", min: 10, max: 60, step: 0.5, v: 40 },
      { k: "mB", n: "Жор: B цэнэг", u: "кг", min: 5, max: 30, step: 0.5, v: 20 },
      { k: "Tset", n: "Жор: урвалын T", u: "°C", min: 40, max: 90, step: 1, v: 70 },
      { k: "tHold", n: "Жор: барих хугацаа", u: "мин", min: 5, max: 60, step: 1, v: 25 },
      { k: "Tdis", n: "Жор: юүлэх T ≤", u: "°C", min: 25, max: 50, step: 1, v: 40 },
      { k: "rpm", n: "Хутгагчийн эргэлт", u: "эрг/мин", min: 50, max: 250, step: 5, v: 150 },
      { k: "preA", n: "A in-flight нөхөлт", u: "кг", min: 0, max: 4, step: 0.05, v: 0.5 },
      { k: "preB", n: "B in-flight нөхөлт", u: "кг", min: 0, max: 4, step: 0.05, v: 0.5 },
      { k: "drib", n: "Удаан тунлалт (сүүлийн 3 кг-д 20 %)", bool: true, v: false },
      { k: "fault", n: "Нөхцөл байдал", opts: [["none", "Хэвийн"], ["lowB", "Танк B-д түүхий эд хүрэлцэхгүй"], ["agit", "Хутгагчийн сэлгүүр гараар унтарсан"], ["drum", "Бочка байрлуулаагүй"], ["cool", "Урвалын үед хөргөлтийн ус тасрах"]], v: "none" },
    ],
    actions: [{ k: "start", n: "START", pri: true, icon: "play" }, { k: "hold", n: "HOLD", icon: "pause" }, { k: "restart", n: "RESTART", icon: "play" }, { k: "stop", n: "STOP", icon: "stop" }, { k: "abort", n: "ABORT", icon: "x" },
      { k: "reset", n: "RESET", icon: "reset" }, { k: "ack", n: "Дохиолол хүлээн зөвшөөрөх", icon: "check" }, { k: "fix", n: "Нөхцөл биелүүлэх", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, мин", y: "T, °C · жин, кг", type: "line", series: [{ n: "TT-201 реактор, °C", c: "#e11d48" }, { n: "TCU хүрэм, °C", c: "#f59e0b" }, { n: "WT-201 жин, кг", c: "#2563eb" }] },
    cols: ["Багц", "Төгсгөл", "A зорилт/бодит, кг", "B зорилт/бодит, кг", "T_max, °C", "X, %", "Цикл, мин", "Held, мин", "Чанар"],
    view: { pos: [-0.4, 7.6, 15.2], target: [-0.6, 1.8, -0.4] },
    reset() { seed = newSeed(); newSim(); renderUI(); drawHMI(); draw(0); X.result(null); },
    onParam(k) {
      if (!S) return; S.R = rcp();
      if (k === "fault") { applyFault(); X.note("Нөхцөл: " + (I.params.find((p) => p.k === "fault").opts.find((o) => o[0] === P.fault) || ["", ""])[1]); }
      if (["mA", "mB", "Tset", "tHold", "Tdis", "preA", "preB", "drib"].includes(k)) { X.step(0); if (S.st !== "IDLE" && S.st !== "COMPLETE") X.note("Жорын өөрчлөлт дараагийн багцад үйлчилнэ (ажиллаж буй багцын жор түгжигдсэн)"); }
      const box = ust.box && ust.box.querySelector(`[data-rk="${k}"]`); if (box) box.value = P[k];
      if (k === "Tset" && (S.st === "IDLE" || S.st === "COMPLETE")) setChart();
    },
    onAction(k) {
      if (!S) newSim();
      if (BA_CMD[k]) {
        const was = S.st; if (!baCmd(S, k)) { X.note(`${k.toUpperCase()} команд ${S.st} төлөвт зөвшөөрөгдөхгүй (ISA-88)`, true); return; }
        if (k === "start") { X.plotClear(); lastPlot = -1; setChart(); X.step(1); } if (k === "restart") X.step(2); if (k === "hold" || k === "abort") X.step(3);
        if (k === "reset") applyFault();
        X.note(`${k.toUpperCase()}: ${was} → ${S.st}`); liveUI(); return;
      }
      if (k === "ack") { let n = 0; S.alm.forEach((a) => { if (!a.ack) { a.ack = 1; n++; } }); S.alm = S.alm.filter((a) => a.on); X.note(n ? `${n} дохиолол хүлээн зөвшөөрөгдөв` : "Хүлээн зөвшөөрөх дохиолол алга"); if (n) X.step(3); liveUI(); }
      else if (k === "fix") fix(null);
      else if (k === "rec") { const R = S.rcp || S.R; X.row([S.b ? S.b.id : "—", S.st, `${R.mA} / ${nf(S.b ? S.b.dos[0] : 0, 2)}`, `${R.mB} / ${nf(S.b ? S.b.dos[1] : 0, 2)}`, +nf(S.b ? S.b.Tmax : S.T, 1), +nf((S.Bin > 0 ? 1 - S.B / S.Bin : 0) * 100, 1), +nf(S.b ? (S.t - S.b.t0) / 60 : 0, 1), +nf(S.b ? S.b.held / 60 : 0, 1), "явц"]); }
    },
    tick(dt) {
      if (!S) return; simT += dt; const H = Math.min(0.05, dt) * (+P.ts || 60), n = Math.max(1, Math.ceil(H / BA.h - 1e-9)), h = H / n;
      for (let i = 0; i < n; i++) { baStep(S, h); if (S.fin) { const b = S.fin; S.fin = null; report(b); } }
      if (BA_ACT.has(S.st) && S.t - lastPlot >= 15) { lastPlot = S.t; const tm = +(S.t / 60).toFixed(2); X.plot(0, tm, +S.T.toFixed(2)); X.plot(1, tm, +S.Tj.toFixed(2)); X.plot(2, tm, +S.W.toFixed(2)); }
      draw(dt);
      if (g10(dt)) { setL(lblT, `${S.st} · T ${nf(S.T, 1)} °C · W ${nf(S.W, 1)} кг`); wt.set([`${nf(S.W, 2)} кг`]); tsc.set([`${nf(S.Tj, 1)} °C`]); }
      if (g4(dt)) { drawHMI(); liveUI(); }
    },
    read() {
      const R = S.rcp || S.R, o = oee(), r = [["ISA-88 төлөв", S.st], ["Фаз", S.ph >= 0 && BA_PH[S.ph] ? BA_PH[S.ph][1] : "—"], ["Процессын хугацаа", nf(S.t / 60, 1), "мин"], ["WT-201 жин", nf(S.W, 2), "кг"], ["TT-201 / TCU", `${nf(S.T, 1)} / ${nf(S.Tj, 1)}`, "°C"], ["Хүрмийн чадал Q_h", nf(S.Qh, 2), "кВт"],
        ["Урвалын хурд r_B", nf(S.rB * 1000, 2), "г/с"], ["Хувиргалт X", nf((S.Bin > 0 ? 1 - S.B / S.Bin : 0) * 100, 1), "%"], ["Танк A / B", `${nf(S.tA, 1)} / ${nf(S.tB, 1)}`, "кг"], ["Идэвхтэй дохиолол", String(S.alm.filter((a) => a.on).length)]];
      if (S.b) r.push(["Тунлалт A / B", `${nf(S.b.dos[0], 2)} / ${nf(S.b.dos[1], 2)}`, "кг"], ["T_max", nf(S.b.Tmax, 1), "°C"]);
      r.push(["Стандарт цикл", nf(baIdeal(R) / 60, 1), "мин"]);
      if (o) r.push(["OEE (A·P·Q)", `${nf(o.O * 100, 1)} % (${nf(o.A * 100, 0)}·${nf(o.P * 100, 0)}·${nf(o.Q * 100, 0)})`]);
      return r;
    },
    busy: () => !!S && BA_ACT.has(S.st),
    snap: () => { const k = ["st", "stT", "ph", "t", "A", "B", "P", "T", "Tj", "tA", "tB", "drum", "agSw", "drumOk", "coolOk", "coolArm", "I", "dos0", "dosEnd", "rx", "Bin", "Xd", "nb", "hold"], o = {}; k.forEach((q) => (o[q] = S[q])); o.rcp = S.rcp; o.b = S.b; o.hist = S.hist; o.alm = S.alm; o.seed = seed; return o; },
    load(s) {
      if (!s || !BA_ST.includes(s.st)) return; seed = (+s.seed >>> 0) || seed; newSim();
      ["stT", "ph", "t", "A", "B", "P", "T", "Tj", "tA", "tB", "drum", "I", "dos0", "rx", "Bin", "Xd", "nb"].forEach((q) => { S[q] = fin(+s[q], S[q]); });
      ["agSw", "drumOk", "coolOk", "coolArm", "dosEnd"].forEach((q) => { S[q] = s[q] ? 1 : 0; }); S.st = s.st; S.hold = String(s.hold || "").slice(0, 160);
      const num = (o, ks) => { const r = {}; ks.forEach((q) => { r[q] = fin(+(o || {})[q], 0); }); return r; };
      S.rcp = s.rcp ? Object.assign(num(s.rcp, ["mA", "mB", "Tset", "tHold", "Tdis", "rpm", "preA", "preB"]), { drib: !!s.rcp.drib, fault: String(s.rcp.fault || "none") }) : null;
      S.b = s.b ? Object.assign(num(s.b, ["id", "t0", "held", "Tmax"]), { dos: [fin(+(s.b.dos || [])[0]), fin(+(s.b.dos || [])[1])], fin: s.b.fin ? 1 : 0 }) : null;
      S.hist = Array.isArray(s.hist) ? s.hist.slice(-30).map((b) => Object.assign(num(b, ["id", "cyc", "held", "ideal", "X", "Tmax", "mA", "mB", "preA", "preB", "Tset"]), { how: String(b.how || ""), ok: !!b.ok, dos: [fin(+(b.dos || [])[0]), fin(+(b.dos || [])[1])] })) : [];
      S.alm = Array.isArray(s.alm) ? s.alm.slice(0, 14).map((a) => ({ id: String(a.id || ""), msg: String(a.msg || "").slice(0, 160), pr: a.pr === 1 ? 1 : 2, on: a.on ? 1 : 0, ack: a.ack ? 1 : 0, t: fin(+a.t) })) : [];
      setChart(); liveUI(); drawHMI();
    },
    dispose() { flowT.forEach((t) => t.dispose()); jk.dispose(); },
  };
  return I;
};

/* ======================= cell — 6R робот: заах самбар ба палетчлал ======================= */
// Стандарт DH (IRB 120 төст, жинхэнэ хэмжээ дм-ээр): d1 = 2.9, a2 = 2.7, a3 = 0.7, d4 = 3.02, d6 = 0.72, θ2-ийн шилжилт −90°; хавчуурын TCP — фланцаас 0.95 дм.
// Суурийн (робот) координат: Z дээш; 3D-д w = B + (y, z, x): робот ширээний ард төвд, +x — урагш (ажлын бүс), −y — зүүн (конвейер), +y — баруун (палет).
const CE = { d: [2.9, 0, 0, 3.02, 0, 0.72], a: [0, 2.7, 0.7, 0, 0, 0], al: [-Math.PI / 2, 0, -Math.PI / 2, Math.PI / 2, -Math.PI / 2, 0], off: [0, -Math.PI / 2, 0, 0, 0, 0],
  lo: [-165, -110, -110, -160, -120, -400].map((v) => v * D2R), hi: [165, 110, 70, 160, 120, 400].map((v) => v * D2R),
  w: [250, 250, 250, 320, 320, 420].map((v) => v * D2R), ac: [700, 700, 700, 1200, 1200, 1600].map((v) => v * D2R),
  tool: 0.95, B: [0, 0, -1.4], aL: 25, vT1: 2.5, wo: 400 * D2R, hb: [0.35, 0.45, 0.25], grab: 0.15, cvY: 0.8, cvX: -2.4, cvZ: 0.6, pal: [3.0, 0.16, 0.6], DT: 0.004, NB: 28, eps: 0.12, lam: 0.015, sg: 0.1 };
const CE_HOME = [0, 0, 0, 0, 90 * D2R, 0];
// дэлхийн (3D) саад: [нэр, x0, x1, y0, y1, z0, z1]
const CE_OB = [["конвейер", -7.9, -1.9, 0, 0.8, 0.05, 1.15], ["робот хянагч", -5.0, -3.0, 0, 1.2, -3.2, -2.0], ["палет", 1.35, 4.65, 0, 0.16, -0.75, 1.95], ["хориотой бүс (World Zone)", -1.6, 1.6, 0, 8, 2.85, 3.45]];
const ceK = () => ({ o: new Float64Array(21), z: new Float64Array(21), R: new Float64Array(9), p: new Float64Array(3) });
const CK = ceK(), CJ = new Float64Array(36), CA = new Float64Array(36), CEr = new Float64Array(6), CY = new Float64Array(6), CQ = new Float64Array(6), C9 = new Float64Array(9), CW = new Float64Array(3);
let CW0 = 1;
// шууд кинематик: K.o[i], K.z[i] — i-р хүрээний эх ба z тэнхлэг (i = 0…6), K.p, K.R — TCP
function ceFK(q, K) {
  let r0 = 1, r1 = 0, r2 = 0, r3 = 0, r4 = 1, r5 = 0, r6 = 0, r7 = 0, r8 = 1, px = 0, py = 0, pz = 0;
  K.o[0] = K.o[1] = K.o[2] = 0; K.z[0] = 0; K.z[1] = 0; K.z[2] = 1;
  for (let i = 0; i < 6; i++) {
    const th = q[i] + CE.off[i], ct = Math.cos(th), st = Math.sin(th), ca = Math.cos(CE.al[i]), sa = Math.sin(CE.al[i]), a = CE.a[i], d = CE.d[i];
    const tx = a * ct, ty = a * st; px += r0 * tx + r1 * ty + r2 * d; py += r3 * tx + r4 * ty + r5 * d; pz += r6 * tx + r7 * ty + r8 * d;
    const b01 = -st * ca, b02 = st * sa, b11 = ct * ca, b12 = -ct * sa;
    const n0 = r0 * ct + r1 * st, n1 = r0 * b01 + r1 * b11 + r2 * sa, n2 = r0 * b02 + r1 * b12 + r2 * ca;
    const n3 = r3 * ct + r4 * st, n4 = r3 * b01 + r4 * b11 + r5 * sa, n5 = r3 * b02 + r4 * b12 + r5 * ca;
    const n6 = r6 * ct + r7 * st, n7 = r6 * b01 + r7 * b11 + r8 * sa, n8 = r6 * b02 + r7 * b12 + r8 * ca;
    r0 = n0; r1 = n1; r2 = n2; r3 = n3; r4 = n4; r5 = n5; r6 = n6; r7 = n7; r8 = n8;
    const j = (i + 1) * 3; K.o[j] = px; K.o[j + 1] = py; K.o[j + 2] = pz; K.z[j] = r2; K.z[j + 1] = r5; K.z[j + 2] = r8;
  }
  const R = K.R; R[0] = r0; R[1] = r1; R[2] = r2; R[3] = r3; R[4] = r4; R[5] = r5; R[6] = r6; R[7] = r7; R[8] = r8;
  K.p[0] = px + r2 * CE.tool; K.p[1] = py + r5 * CE.tool; K.p[2] = pz + r8 * CE.tool; return K;
}
const ceCp = (a, b) => { a.o.set(b.o); a.z.set(b.z); a.R.set(b.R); a.p.set(b.p); };
// геометр Якобиан 6×6 (мөрөөр): Jv = z_i × (p − o_i), Jw = z_i
function ceJac(K, J) {
  for (let c = 0; c < 6; c++) { const i = c * 3, zx = K.z[i], zy = K.z[i + 1], zz = K.z[i + 2], dx = K.p[0] - K.o[i], dy = K.p[1] - K.o[i + 1], dz = K.p[2] - K.o[i + 2];
    J[c] = zy * dz - zz * dy; J[6 + c] = zz * dx - zx * dz; J[12 + c] = zx * dy - zy * dx; J[18 + c] = zx; J[24 + c] = zy; J[30 + c] = zz; }
}
// Гауссын арга (тэргүүлэх элементтэй): A·x = b, b-д хариу; det-ийг буцаана
function ceSolve(A, b) {
  let det = 1;
  for (let k = 0; k < 6; k++) {
    let m = k, mv = Math.abs(A[k * 6 + k]); for (let r = k + 1; r < 6; r++) { const v = Math.abs(A[r * 6 + k]); if (v > mv) { mv = v; m = r; } }
    if (mv < 1e-14) return 0;
    if (m !== k) { for (let c = 0; c < 6; c++) { const t = A[k * 6 + c]; A[k * 6 + c] = A[m * 6 + c]; A[m * 6 + c] = t; } if (b) { const t = b[k]; b[k] = b[m]; b[m] = t; } det = -det; }
    const pv = A[k * 6 + k]; det *= pv;
    for (let r = k + 1; r < 6; r++) { const f = A[r * 6 + k] / pv; if (!f) continue; for (let c = k; c < 6; c++) A[r * 6 + c] -= f * A[k * 6 + c]; if (b) b[r] -= f * b[k]; }
  }
  if (b) for (let k = 5; k >= 0; k--) { let s = b[k]; for (let c = k + 1; c < 6; c++) s -= A[k * 6 + c] * b[c]; b[k] = s / A[k * 6 + k]; }
  return det;
}
const ceW = (K) => { ceJac(K, CJ); CA.set(CJ); return Math.abs(ceSolve(CA, null)) / CW0; }; // маниплуляц w/w₀ = |det J|/|det J_home|
CW0 = 1; CW0 = ceW(ceFK(CE_HOME, CK)) || 1;
// эргэлтийн вектор: Rd·Rᵀ = Rot(ax, θ) → θ (ax-д нэгж вектор)
const ceRe = (A, B, i, j) => A[i * 3] * B[j * 3] + A[i * 3 + 1] * B[j * 3 + 1] + A[i * 3 + 2] * B[j * 3 + 2];
function ceRotV(Rd, R, ax) {
  const vx = (ceRe(Rd, R, 2, 1) - ceRe(Rd, R, 1, 2)) / 2, vy = (ceRe(Rd, R, 0, 2) - ceRe(Rd, R, 2, 0)) / 2, vz = (ceRe(Rd, R, 1, 0) - ceRe(Rd, R, 0, 1)) / 2;
  const s = Math.hypot(vx, vy, vz), c = (ceRe(Rd, R, 0, 0) + ceRe(Rd, R, 1, 1) + ceRe(Rd, R, 2, 2) - 1) / 2, th = Math.atan2(s, c);
  if (s > 1e-9) { ax[0] = vx / s; ax[1] = vy / s; ax[2] = vz / s; return th; }
  if (c > 0) { ax[0] = 0; ax[1] = 0; ax[2] = 1; return 0; }
  const xx = Math.sqrt(Math.max(0, (ceRe(Rd, R, 0, 0) + 1) / 2)), yy = Math.sqrt(Math.max(0, (ceRe(Rd, R, 1, 1) + 1) / 2)), zz = Math.sqrt(Math.max(0, (ceRe(Rd, R, 2, 2) + 1) / 2));
  ax[0] = xx; ax[1] = yy * (ceRe(Rd, R, 0, 1) < 0 ? -1 : 1); ax[2] = zz * (ceRe(Rd, R, 0, 2) < 0 ? -1 : 1); const n = Math.hypot(ax[0], ax[1], ax[2]) || 1; ax[0] /= n; ax[1] /= n; ax[2] /= n; return Math.PI;
}
// Родригес: out = Rot(ax, θ)·R (out ≠ R)
function ceRot(ax, th, R, out) {
  const c = Math.cos(th), s = Math.sin(th), t = 1 - c, x = ax[0], y = ax[1], z = ax[2];
  const m0 = t * x * x + c, m1 = t * x * y - s * z, m2 = t * x * z + s * y, m3 = t * x * y + s * z, m4 = t * y * y + c, m5 = t * y * z - s * x, m6 = t * x * z - s * y, m7 = t * y * z + s * x, m8 = t * z * z + c;
  for (let j = 0; j < 3; j++) { const a = R[j], b = R[3 + j], d = R[6 + j]; out[j] = m0 * a + m1 * b + m2 * d; out[3 + j] = m3 * a + m4 * b + m5 * d; out[6 + j] = m6 * a + m7 * b + m8 * d; }
}
function ceErr(K, pd, Rd, e) { e[0] = pd[0] - K.p[0]; e[1] = pd[1] - K.p[1]; e[2] = pd[2] - K.p[2]; const th = ceRotV(Rd, K.R, CW); e[3] = CW[0] * th; e[4] = CW[1] * th; e[5] = CW[2] * th; return Math.hypot(e[0], e[1], e[2]) + 0.3 * th; }
// DLS урвуу кинематик: Δq = Jᵀ(J·Jᵀ + λ²I)⁻¹·e, λ² — онцгой цэгийн ойролцоо (w/w₀ < ε) өсөх дасан зохицох саармагжуулалт
function ceDLS(K, e, dq) {
  ceJac(K, CJ); CA.set(CJ); const wn = Math.abs(ceSolve(CA, null)) / CW0, l2 = wn < CE.eps ? CE.lam * (1 - (wn / CE.eps) ** 2) : 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { let s = r === c ? l2 + 1e-9 : 0; for (let k = 0; k < 6; k++) s += CJ[r * 6 + k] * CJ[c * 6 + k]; CA[r * 6 + c] = s; }
  CY.set(e); ceSolve(CA, CY); for (let i = 0; i < 6; i++) { let s = 0; for (let r = 0; r < 6; r++) s += CJ[r * 6 + i] * CY[r]; dq[i] = s; } return wn;
}
function ceIK(q, pd, Rd, it) {
  let err = 1e9;
  for (let n = 0; ; n++) {
    ceFK(q, CK); err = ceErr(CK, pd, Rd, CEr); if (err < 2e-6 || n >= it) break;
    ceDLS(CK, CEr, CQ); let mx = 0; for (let i = 0; i < 6; i++) mx = Math.max(mx, Math.abs(CQ[i])); const k = mx > 0.25 ? 0.25 / mx : 1;
    for (let i = 0; i < 6; i++) q[i] = clamp(q[i] + fin(CQ[i]) * k, CE.lo[i], CE.hi[i]);
  }
  return err;
}
// багаж доош харсан чиглэл: z_t = −Z, x_t = (cos ψ, sin ψ, 0)
function ceDown(psi, R) { const c = Math.cos(psi), s = Math.sin(psi); R[0] = c; R[1] = s; R[2] = 0; R[3] = s; R[4] = -c; R[5] = 0; R[6] = 0; R[7] = 0; R[8] = -1; return R; }
// робот → дэлхий
const ceWx = (p) => CE.B[0] + p[1], ceWy = (p) => CE.B[1] + p[2], ceWz = (p) => CE.B[2] + p[0];
const CE_OPS = ["MoveJ", "MoveL", "MoveC", "GripOn", "GripOff", "WaitDI", "WaitT"], CE_MV = { MoveJ: 1, MoveL: 2, MoveC: 3 };
const CE_TG = [["home", "pHome"], ["pick", "pPick"], ["slot", "pSlot"], ["pal", "pPal"], ["p1", "P1"], ["p2", "P2"]];
const CE_V = [100, 200, 300, 500, 800, 1000, 1500, 2000, 3000], CE_Z = [0, 1, 10, 30, 50, 100];
const ceL = (op, tg, dz, v, z, via) => ({ op, tg: tg || "pick", dz: dz || 0, v: v || 1000, z: z || 0, via: via || "p1" });
const ceProg0 = () => [ceL("MoveJ", "home", 0, 1000, 50), ceL("WaitDI"), ceL("MoveJ", "pick", 100, 1000, 50), ceL("MoveL", "pick", 0, 200, 0), ceL("GripOn"), ceL("MoveL", "pick", 100, 200, 0),
  ceL("MoveJ", "slot", 150, 1000, 50), ceL("MoveL", "slot", 0, 200, 0), ceL("GripOff"), ceL("MoveL", "slot", 150, 200, 0)];
const ceProg1 = () => [ceL("WaitDI"), ceL("MoveJ", "pick", 80, 3000, 30), ceL("MoveL", "pick", 0, 800, 0), ceL("GripOn"), ceL("MoveL", "pick", 80, 1500, 30),
  ceL("MoveJ", "slot", 100, 3000, 20), ceL("MoveL", "slot", 0, 800, 0), ceL("GripOff"), ceL("MoveL", "slot", 100, 1500, 30)];
function ceTg(S, k) { return S.tg[k] || (S.tg[k] = { p: new Float64Array(3), R: new Float64Array(9), q: new Float64Array(6), ok: 0 }); }
function ceMk() {
  const v3 = () => new Float64Array(3), m9 = () => new Float64Array(9), q6 = () => new Float64Array(6);
  const mv = { ty: 0, q0: q6(), q1: q6(), p0: v3(), p1: v3(), cr: v3(), d: v3(), lb: 0, tw: 0, R0: m9(), ax: v3(), ang: 0, c: v3(), a: v3(), b: v3(), phi: 0, L: 1, u: 0, v: 0, vmax: 1, am: 1, zone: 0 };
  const S = { q: q6(), qn: q6(), K: ceK(), pd: v3(), Rd: m9(), mv, t: 0, opm: "T1", ovr: 1, vlim: CE.vT1, run: 0, hold: 0, step1: 0, man: 0, pp: 0, ins: 0, wt: 0, grip: 0, gq: 0, door: 0,
    jog: 0, jm: "j", jax: 0, jv: 0.4, err: "", msg: "", nMsg: 0, lay: { rows: 2, cols: 3, lay: 2, gap: 0.05 }, slot: 0, bx: [], cbox: -1, hbox: -1, feedT: 0, dib: 0,
    tLast: -1, tStart: -1, cyc: [], nPl: 0, nCol: 0, nDrop: 0, nMiss: 0, sing: 0, lim: 0, wn: 1, vt: 0, pPrev: v3(), pv: v3(), done: 0, jogHit: "", cvRun: 0, rel: m9(), relP: v3(), tg: {}, rows: [] };
  for (let i = 0; i < CE.NB; i++) S.bx.push({ st: 0, p: v3(), yaw: 0, ok: 0 });
  S.q.set(CE_HOME); ceFK(S.q, S.K); S.pPrev.set(S.K.p); S.wn = ceW(S.K);
  const home = ceTg(S, "home"); home.p.set(S.K.p); home.R.set(S.K.R); home.q.set(S.q); home.ok = 1;
  const def = (k, x, y, z) => { const t = ceTg(S, k); t.p[0] = x; t.p[1] = y; t.p[2] = z; ceDown(0, t.R); t.q.set(CE_HOME); t.q[0] = Math.atan2(y, x); t.ok = ceIK(t.q, t.p, t.R, 300) < 1e-4 ? 1 : 0; };
  def("pick", CE.cvZ - CE.B[2], CE.cvX - CE.B[0], CE.cvY + CE.hb[2] + CE.grab);
  def("pal", CE.pal[2] - 0.75 - CE.B[2], CE.pal[0] - 0.95 - CE.B[0], CE.pal[1] + CE.hb[2] + CE.grab);
  ["p1", "p2"].forEach((k) => { const t = ceTg(S, k); t.p.set(home.p); t.R.set(home.R); t.q.set(home.q); t.ok = 0; });
  ceSpawn(S, CE.cvX); return S;
}
function ceSpawn(S, x) { for (let i = 0; i < CE.NB; i++) { const b = S.bx[i]; if (b.st) continue; b.st = 1; b.yaw = 0; b.ok = 0; b.p[0] = CE.cvZ - CE.B[2]; b.p[1] = x - CE.B[0]; b.p[2] = CE.cvY + CE.hb[2]; S.cbox = i; return true; } return false; }
const ceN = (S) => S.lay.rows * S.lay.cols * S.lay.lay;
// pSlot = Offs(pPal, r·Δx, c·Δy, l·Δz): r — мөр (робот X), c — багана (робот Y), l — давхар
function ceSlot(S, n, out) { const L = S.lay, per = L.rows * L.cols, l = Math.floor(n / per), m = n % per, r = Math.floor(m / L.cols), c = m % L.cols, t = S.tg.pal;
  out[0] = t.p[0] + r * (2 * CE.hb[0] + L.gap); out[1] = t.p[1] + c * (2 * CE.hb[1] + L.gap); out[2] = t.p[2] + l * 2 * CE.hb[2]; return out; }
// цэгийг шийдэх: pd, Rd, seed q (S.qn) — false: заагаагүй
function ceRes(S, key, dz) {
  const t = S.tg[key === "slot" ? "pal" : key]; if (!t || !t.ok) return false;
  if (key === "slot") ceSlot(S, Math.min(S.slot, ceN(S) - 1), S.pd); else S.pd.set(t.p);
  S.pd[2] += dz / 100; S.Rd.set(t.R); S.qn.set(t.q); return true;
}
// саадын шалгалт (дэлхийн координат): цэг ба радиус
function ceHitP(x, y, z, r, skipBox) {
  if (x < -7.7 + r || x > 7.7 - r || z < -3.45 + r || z > 3.5 - r) return "хамгаалалтын хашаа";
  if (y - r < 0 && Math.hypot(x - CE.B[0], z - CE.B[2]) > 1.0) return "ширээ";
  for (let i = 0; i < CE_OB.length; i++) { const o = CE_OB[i]; if (x > o[1] - r && x < o[2] + r && y > o[3] - r && y < o[4] + r && z > o[5] - r && z < o[6] + r) return o[0]; }
  return "";
}
// мөргөлдөөн шалгах цэгүүд: [хүрээ a, хүрээ b, t, радиус] — 7 нь TCP
const ceO = (K, i, c) => (i === 7 ? K.p[c] : K.o[i * 3 + c]);
const CE_PT = [[1, 2, 0.5, 0.36], [2, 2, 0, 0.34], [3, 4, 0.5, 0.28], [4, 4, 0, 0.26], [6, 6, 0, 0.2], [6, 7, 0.5, 0.18], [7, 7, 0, 0.06]];
function ceHit(S, K) {
  for (let i = 0; i < CE_PT.length; i++) {
    const e = CE_PT[i], a = e[0], b = e[1], t = e[2], r = e[3];
    const qx = ceO(K, a, 0) + (ceO(K, b, 0) - ceO(K, a, 0)) * t, qy = ceO(K, a, 1) + (ceO(K, b, 1) - ceO(K, a, 1)) * t, qz = ceO(K, a, 2) + (ceO(K, b, 2) - ceO(K, a, 2)) * t;
    let h = ceHitP(CE.B[0] + qy, CE.B[1] + qz, CE.B[2] + qx, r);
    if (!h && i < 6) for (let j = 0; j < CE.NB; j++) { const bb = S.bx[j]; if (j === S.hbox || (bb.st !== 3 && bb.st !== 1)) continue; if (ceInBox(bb, qx, qy, qz, r * 0.6)) { h = "хайрцаг"; break; } }
    if (h) return h;
  }
  if (S.hbox >= 0) { // авч яваа хайрцаг: TCP-тэй хамт
    const R = K.R, rp = S.relP, cx = K.p[0] + R[0] * rp[0] + R[1] * rp[1] + R[2] * rp[2], cy = K.p[1] + R[3] * rp[0] + R[4] * rp[1] + R[5] * rp[2], cz = K.p[2] + R[6] * rp[0] + R[7] * rp[1] + R[8] * rp[2];
    const yaw = ceYaw(K.R, S.rel), c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = c * CE.hb[0] + s * CE.hb[1], hy = s * CE.hb[0] + c * CE.hb[1], hz = CE.hb[2];
    for (let k = 0; k < 4; k++) { const ox = (k & 1 ? 1 : -1) * hx * 0.98, oy = (k & 2 ? 1 : -1) * hy * 0.98, x = cx + ox, y = cy + oy, z = cz - hz + 0.012;
      const h = ceHitP(CE.B[0] + y, CE.B[1] + z, CE.B[2] + x, 0); if (h) return h + " (хайрцаг)"; }
    for (let j = 0; j < CE.NB; j++) { const bb = S.bx[j]; if (j === S.hbox || (bb.st !== 3 && bb.st !== 1)) continue;
      const bc = Math.abs(Math.cos(bb.yaw)), bs = Math.abs(Math.sin(bb.yaw)), gx = bc * CE.hb[0] + bs * CE.hb[1], gy = bs * CE.hb[0] + bc * CE.hb[1];
      if (Math.abs(cx - bb.p[0]) < hx + gx - 0.012 && Math.abs(cy - bb.p[1]) < hy + gy - 0.012 && Math.abs(cz - bb.p[2]) < 2 * hz - 0.012) return "хайрцаг (мөргөлдсөн)"; }
  }
  return "";
}
function ceInBox(b, x, y, z, r) { const c = Math.abs(Math.cos(b.yaw)), s = Math.abs(Math.sin(b.yaw)), hx = c * CE.hb[0] + s * CE.hb[1], hy = s * CE.hb[0] + c * CE.hb[1];
  return Math.abs(x - b.p[0]) < hx + r && Math.abs(y - b.p[1]) < hy + r && Math.abs(z - b.p[2]) < CE.hb[2] + r; }
// авч яваа хайрцгийн yaw: R_box = R_tcp·rel, yaw = atan2(R10, R00)
const ceYaw = (R, rel) => Math.atan2(R[3] * rel[0] + R[4] * rel[3] + R[5] * rel[6], R[0] * rel[0] + R[1] * rel[3] + R[2] * rel[6]);
function ceMsg(S, m, bad) { S.msg = (bad ? "!" : "") + m; S.nMsg++; }
// хөдөлгөөн эхлүүлэх: ty 1 — MoveJ (үеийн синхрон PTP), 2 — MoveL, 3 — MoveC; f0 — өмнөх хөдөлгөөний хурдны хувь (zone)
function ceStart(S, ty, v, zone, f0) {
  // zone: дараагийн MoveL/MoveC нь програмчилсан булангаас (өмнөх цэг) эхэлж, одоогийн байрлалын зөрүү d нь замын эхний хэсэгт тэг рүү бууна
  const m = S.mv, bl = f0 > 0 && ty > 1; m.cr.set(m.p1); m.ty = ty; m.u = 0; m.tw = 0; m.zone = zone / 100; m.p0.set(bl ? m.cr : S.K.p); m.p1.set(S.pd);
  for (let i = 0; i < 3; i++) m.d[i] = bl ? S.K.p[i] - m.p0[i] : 0;
  if (ty === 1) {
    if (ceIK(S.qn, S.pd, S.Rd, 300) > 5e-4) { m.ty = 0; return false; }
    m.q0.set(S.q); m.q1.set(S.qn); let vm = 1e9, am = 1e9; const k = clamp(v / 3000, 0.02, 1) * S.ovr;
    for (let i = 0; i < 6; i++) { const d = Math.abs(m.q1[i] - m.q0[i]); if (d > 1e-7) { vm = Math.min(vm, CE.w[i] * k / d); am = Math.min(am, CE.ac[i] / d); } }
    if (vm > 1e8) { m.ty = 0; return true; } m.L = 1; m.vmax = vm; m.am = am; ceFK(m.q1, CK); m.p1.set(CK.p);
  } else {
    const vv = Math.min(v / 100 * S.ovr, S.vlim); m.R0.set(S.K.R); m.ang = ceRotV(S.Rd, S.K.R, m.ax); let Lp = Math.hypot(S.pd[0] - m.p0[0], S.pd[1] - m.p0[1], S.pd[2] - m.p0[2]);
    if (ty === 3) { // тойрог: p0 → via (S.pv) → p1, төв = (|u|²w − |w|²u) × (u × w) / (2|u × w|²)
      const u0 = S.pv[0] - m.p0[0], u1 = S.pv[1] - m.p0[1], u2 = S.pv[2] - m.p0[2], w0 = S.pd[0] - m.p0[0], w1 = S.pd[1] - m.p0[1], w2 = S.pd[2] - m.p0[2];
      const n0 = u1 * w2 - u2 * w1, n1 = u2 * w0 - u0 * w2, n2 = u0 * w1 - u1 * w0, nn = n0 * n0 + n1 * n1 + n2 * n2;
      if (nn < 1e-6) { m.ty = 2; ceMsg(S, "MoveC: гурван цэг нэг шулуун дээр — MoveL-ээр гүйцэтгэв", true); }
      else { const uu = u0 * u0 + u1 * u1 + u2 * u2, ww = w0 * w0 + w1 * w1 + w2 * w2, a0 = uu * w0 - ww * u0, a1 = uu * w1 - ww * u1, a2 = uu * w2 - ww * u2;
        const c0 = (a1 * n2 - a2 * n1) / (2 * nn), c1 = (a2 * n0 - a0 * n2) / (2 * nn), c2 = (a0 * n1 - a1 * n0) / (2 * nn), nl = Math.sqrt(nn);
        m.c[0] = m.p0[0] + c0; m.c[1] = m.p0[1] + c1; m.c[2] = m.p0[2] + c2; m.a[0] = -c0; m.a[1] = -c1; m.a[2] = -c2;
        const k0 = n0 / nl, k1 = n1 / nl, k2 = n2 / nl; m.b[0] = k1 * m.a[2] - k2 * m.a[1]; m.b[1] = k2 * m.a[0] - k0 * m.a[2]; m.b[2] = k0 * m.a[1] - k1 * m.a[0];
        const e0 = S.pd[0] - m.c[0], e1 = S.pd[1] - m.c[1], e2 = S.pd[2] - m.c[2]; let phi = Math.atan2(m.b[0] * e0 + m.b[1] * e1 + m.b[2] * e2, m.a[0] * e0 + m.a[1] * e1 + m.a[2] * e2);
        if (phi <= 1e-6) phi += TAU; m.phi = phi; Lp = Math.hypot(c0, c1, c2) * phi; }
    }
    m.L = Math.max(Lp, m.ang * vv / CE.wo, 1e-6); m.vmax = vv; m.am = CE.aL; m.lb = Math.min(0.5, 1.2 * Math.hypot(m.d[0], m.d[1], m.d[2]) / Math.max(1e-6, Lp));
  }
  m.v = clamp(f0 || 0, 0, 1) * m.vmax; return true;
}
function cePath(S, lam) {
  const m = S.mv;
  if (m.ty === 3) { const th = m.phi * lam, c = Math.cos(th), s = Math.sin(th); for (let i = 0; i < 3; i++) S.pd[i] = m.c[i] + m.a[i] * c + m.b[i] * s; }
  else for (let i = 0; i < 3; i++) S.pd[i] = m.p0[i] + (m.p1[i] - m.p0[i]) * lam;
  if (m.lb > 0 && lam < m.lb) { const f = (1 - lam / m.lb) ** 2; for (let i = 0; i < 3; i++) S.pd[i] += m.d[i] * f; }
  ceRot(m.ax, m.ang * lam, m.R0, S.Rd);
}
// программын заавар эхлүүлэх
function ceBegin(S, prog, f0) {
  const ln = prog[S.pp]; if (!ln) { S.pp = 0; return false; }
  const ty = CE_MV[ln.op] || 0;
  if (ty) {
    if (!ceRes(S, ln.tg, ln.dz)) { S.err = `${S.pp + 1}-р мөр: ${ln.tg === "slot" ? "pPal" : ln.tg} цэгийг заагаагүй`; return false; }
    if (ty === 3) { const t = S.tg[ln.via]; if (!t || !t.ok) { S.err = `${S.pp + 1}-р мөр: MoveC-ийн дамжих цэг ${ln.via.toUpperCase()}-г заагаагүй`; return false; } S.pv.set(t.p); }
    if (!ceStart(S, ty, ln.v, ln.z, f0)) { S.err = `${S.pp + 1}-р мөр: цэг хүрээнээс гадуур — урвуу кинематик нийлсэнгүй`; return false; }
    S.ins = 1;
  } else if (ln.op === "GripOn" || ln.op === "GripOff") { S.grip = ln.op === "GripOn" ? 1 : 0; if (!S.grip) ceRelease(S); S.ins = 2; S.wt = S.grip ? 0.25 : 0.15; }
  else if (ln.op === "WaitDI") S.ins = 3;
  else { S.ins = 2; S.wt = clamp(ln.dz, 0, 5000) / 1000; }
  return true;
}
function ceEnd(S, prog) {
  const ln = prog[S.pp]; if (ln && ln.op === "GripOn") ceAttach(S);
  S.ins = 0; S.mv.ty = 0; S.pp++; if (S.step1) S.step1 = 0;
  if (S.pp >= prog.length) { S.pp = 0; if (S.slot >= ceN(S)) { S.done = 1; S.run = 0; ceMsg(S, `Палет дүүрэв: ${S.slot} хайрцаг`); } }
}
function ceAttach(S) {
  if (S.hbox >= 0) return; const K = S.K; let best = -1, bd = 0.08;
  for (let i = 0; i < CE.NB; i++) { const b = S.bx[i]; if (b.st !== 1 && b.st !== 3) continue; const d = Math.hypot(K.p[0] - b.p[0], K.p[1] - b.p[1], K.p[2] - CE.grab - b.p[2]); if (d < bd) { bd = d; best = i; } }
  if (best < 0 || K.R[8] > -0.97) { S.nMiss++; ceMsg(S, "Хавчуур хоосон хаагдав — TCP хайрцгийн бариулах цэгт (±8 мм) босоо байх ёстой", true); return; }
  const b = S.bx[best], c = Math.cos(b.yaw), s = Math.sin(b.yaw), R = K.R, dx = b.p[0] - K.p[0], dy = b.p[1] - K.p[1], dz = b.p[2] - K.p[2];
  ceRelSet(S, c, s); S.relP[0] = R[0] * dx + R[3] * dy + R[6] * dz; S.relP[1] = R[1] * dx + R[4] * dy + R[7] * dz; S.relP[2] = R[2] * dx + R[5] * dy + R[8] * dz;
  if (b.st === 1) { S.cbox = -1; S.feedT = 0.8; S.dib = 0; } b.st = 2; S.hbox = best;
}
function ceRelSet(S, c, s) { const R = S.K.R, r = S.rel; // rel = R_tcpᵀ·Rz(yaw): rel[i][j] = Σ_k R[k][i]·Rz[k][j]
  for (let i = 0; i < 3; i++) { r[i * 3] = R[i] * c + R[3 + i] * s; r[i * 3 + 1] = -R[i] * s + R[3 + i] * c; r[i * 3 + 2] = R[6 + i]; } }
// авч яваа хайрцгийн төв (робот координат) → out
function ceHeld(S, K, out) { const R = K.R, rp = S.relP; for (let i = 0; i < 3; i++) out[i] = K.p[i] + R[i * 3] * rp[0] + R[i * 3 + 1] * rp[1] + R[i * 3 + 2] * rp[2]; return out; }
function ceRelease(S) {
  if (S.hbox < 0) return; const b = S.bx[S.hbox]; ceHeld(S, S.K, b.p); b.yaw = ceYaw(S.K.R, S.rel); S.hbox = -1;
  const wx = ceWx(b.p), wz = ceWz(b.p); let sup = 0;
  if (wx > CE_OB[2][1] && wx < CE_OB[2][2] && wz > CE_OB[2][5] && wz < CE_OB[2][6]) sup = CE.pal[1];
  if (wx > CE_OB[0][1] && wx < CE_OB[0][2] && wz > CE_OB[0][5] && wz < CE_OB[0][6]) sup = CE.cvY;
  for (let j = 0; j < CE.NB; j++) { const o = S.bx[j]; if (o === b || o.st !== 3) continue; if (Math.abs(o.p[0] - b.p[0]) < 0.3 && Math.abs(o.p[1] - b.p[1]) < 0.35 && o.p[2] + CE.hb[2] <= b.p[2] - CE.hb[2] + 0.05) sup = Math.max(sup, o.p[2] + CE.hb[2]); }
  const drop = b.p[2] - CE.hb[2] - sup; b.p[2] = sup + CE.hb[2]; b.st = 3; const yd = Math.round(b.yaw / (Math.PI / 2)) * Math.PI / 2, yok = Math.abs(b.yaw - yd) < 5 * D2R; if (yok) b.yaw = yd;
  if (drop > 0.08) { S.nDrop++; ceMsg(S, `Хайрцгийг ${nf(drop * 100, 0)} мм өндрөөс суллав — унаж гэмтэх эрсдэлтэй`, true); }
  if (sup === CE.pal[1] || (sup > CE.pal[1] && wx > CE_OB[2][1] && wx < CE_OB[2][2])) {
    const n = S.slot, e = ceSlot(S, Math.min(n, ceN(S) - 1), CW), err = Math.hypot(b.p[0] - (e[0]), b.p[1] - e[1], b.p[2] - (e[2] - CE.grab)) * 100;
    b.ok = err <= 10 && yok && Math.abs(yd) < 0.1 && drop <= 0.08 ? 1 : 0; S.slot++; S.nPl++;
    const cyc = S.tLast >= 0 ? S.t - S.tLast : S.t - S.tStart; S.tLast = S.t; S.cyc.push(cyc); if (S.cyc.length > 60) S.cyc.shift();
    S.rows.push([S.slot, n, cyc, err, b.ok]);
  } else ceMsg(S, "Хайрцгийг палетын гадна тавив", true);
}
// конвейер: хайрцаг тэжээх ба зогсоол руу зөөх (1.6 дм/с)
function ceFeed(S, h) {
  if (S.cbox < 0) { S.feedT -= h; if (S.feedT <= 0) ceSpawn(S, -7.4); return; }
  const b = S.bx[S.cbox], x = ceWx(b.p); if (x < CE.cvX - 1e-6) { b.p[1] = Math.min(CE.cvX, x + 1.6 * h) - CE.B[0]; S.cvRun = 1; } else S.cvRun = 0;
  S.dib = ceWx(b.p) >= CE.cvX - 1e-4 ? 1 : 0;
}
// нэг дэд алхам: программ эсвэл jog
function ceStep(S, prog, h) {
  S.t += h; ceFeed(S, h); S.gq = clamp(S.gq + ((S.grip ? 1 : 0) - S.gq > 0 ? h / 0.2 : -h / 0.2), 0, 1);
  const act = !S.err && (S.man || S.step1 || (S.opm === "AUTO" ? S.run && !S.door : S.hold));
  if (S.opm === "AUTO" && S.door && (S.run || S.step1 || S.man) && !S.err) { S.err = "Хамгаалалтын хаалга нээлттэй — хамгаалалтын зогсолт (AUTO)"; S.run = 0; S.step1 = 0; S.man = 0; S.ins = 0; S.mv.ty = 0; }
  S.pPrev.set(S.K.p);
  if (act) { if (S.tStart < 0) S.tStart = S.t; ceExec(S, prog, h); } else { S.mv.v = 0; if (S.jog && !S.err) ceJog(S, h); }
  S.vt = Math.hypot(S.K.p[0] - S.pPrev[0], S.K.p[1] - S.pPrev[1], S.K.p[2] - S.pPrev[2]) / h;
}
function ceExec(S, prog, h) {
  if (S.done && !S.man) { S.run = 0; S.hold = 0; S.step1 = 0; return; }
  if (!S.ins && !S.man && !ceBegin(S, prog, 0)) { S.run = 0; S.hold = 0; S.step1 = 0; return; }
  if (S.ins === 2) { S.wt -= h; if (S.wt <= 0) ceEnd(S, prog); return; }
  if (S.ins === 3) { if (S.dib) ceEnd(S, prog); return; }
  if (S.mv.ty) ceMove(S, prog, h); else if (S.man) { S.man = 0; S.ins = 0; } else ceEnd(S, prog);
}
function ceMove(S, prog, h) {
  const m = S.mv; let ks = 1;
  if (m.ty > 1) { S.wn = ceW(S.K); if (S.wn < CE.sg) { ks = clamp(S.wn / CE.sg, 0.1, 1); S.sing += h; } }
  const rem = m.L - m.u, tgt = Math.min(m.vmax * ks, Math.sqrt(2 * m.am * Math.max(0, rem)));
  m.v = m.v < tgt ? Math.min(tgt, m.v + m.am * h) : Math.max(tgt, m.v - 3 * m.am * h); if (rem > 0) m.v = Math.max(m.v, Math.min(rem / h, 0.004 * m.vmax));
  let du = Math.min(rem, m.v * h), err = 0;
  for (let pass = 0; pass < 2; pass++) {
    const lam = m.L > 0 ? Math.min(1, (m.u + du) / m.L) : 1;
    if (m.ty === 1) for (let i = 0; i < 6; i++) S.qn[i] = m.q0[i] + (m.q1[i] - m.q0[i]) * lam;
    else { cePath(S, lam); S.qn.set(S.q); err = ceIK(S.qn, S.pd, S.Rd, lam >= 1 ? 30 : 3); let f = 1;
      for (let i = 0; i < 6; i++) { const d = Math.abs(S.qn[i] - S.q[i]), mx = CE.w[i] * h; if (d > mx) f = Math.min(f, mx / d); }
      if (f < 1) { S.lim += h; for (let i = 0; i < 6; i++) S.qn[i] = S.q[i] + (S.qn[i] - S.q[i]) * f; du *= f; m.v *= f; } }
    ceFK(S.qn, CK); const d = Math.hypot(CK.p[0] - S.K.p[0], CK.p[1] - S.K.p[1], CK.p[2] - S.K.p[2]);
    if (pass === 0 && d > S.vlim * h * 1.02) { du *= S.vlim * h / d; m.v = du / h; continue; }
    break;
  }
  const hit = ceHit(S, CK);
  if (hit) { S.err = `Мөргөлдөөн: ${hit} — хамгаалалтын зогсолт`; S.nCol++; S.run = 0; S.hold = 0; S.step1 = 0; S.man = 0; m.v = 0; return; }
  S.q.set(S.qn); ceCp(S.K, CK); m.u += du; if (m.ty === 1) S.wn = ceW(S.K);
  if (m.ty > 1 && m.u >= m.L - 1e-9 && err > 5e-4) { m.tw = (m.tw || 0) + h; if (m.tw > 1.5) { S.err = "Замыг дагах боломжгүй — цэг хүрээнээс гадуур эсвэл онцгой цэг дээр"; S.run = 0; S.hold = 0; } return; }
  const left = Math.hypot(S.K.p[0] - m.p1[0], S.K.p[1] - m.p1[1], S.K.p[2] - m.p1[2]);
  if (m.u >= m.L - 1e-9) { if (S.man) { S.man = 0; S.ins = 0; m.ty = 0; ceMsg(S, "Цэгт хүрэв"); } else ceEnd(S, prog); return; }
  if (m.zone > 0 && !S.man && !S.step1 && left < m.zone) { const nx = prog[(S.pp + 1) % prog.length]; if (nx && CE_MV[nx.op]) { const f0 = m.v / m.vmax; ceEnd(S, prog); if (!S.done && !ceBegin(S, prog, f0)) { S.run = 0; S.hold = 0; } } }
}
// jog: үе (j), суурь (w), багаж (t); T1-д TCP ≤ 250 мм/с
function ceJog(S, h) {
  const ax = S.jax, dir = S.jog, k = S.jv; S.qn.set(S.q); if (S.ins === 1) { S.ins = 0; S.mv.ty = 0; } // jog-ийн дараа заавар одоогийн байрлалаас дахин эхэлнэ
  if (S.jm === "j") { S.qn[ax] = clamp(S.q[ax] + dir * CE.w[ax] * 0.25 * k * h, CE.lo[ax], CE.hi[ax]); if (S.qn[ax] === S.q[ax]) { if (S.jogHit !== "lim") { S.jogHit = "lim"; ceMsg(S, `J${ax + 1} үеийн хязгаарт хүрэв`, true); } return; } }
  else {
    S.pd.set(S.K.p); S.Rd.set(S.K.R); const R = S.K.R;
    if (ax < 3) { const s = CE.vT1 * k * h * dir; if (S.jm === "w") S.pd[ax] += s; else { S.pd[0] += R[ax] * s; S.pd[1] += R[3 + ax] * s; S.pd[2] += R[6 + ax] * s; } }
    else { const a = ax - 3; if (S.jm === "w") { CW[0] = a === 0 ? 1 : 0; CW[1] = a === 1 ? 1 : 0; CW[2] = a === 2 ? 1 : 0; } else { CW[0] = R[a]; CW[1] = R[3 + a]; CW[2] = R[6 + a]; }
      ceRot(CW, 60 * D2R * k * h * dir, R, S.Rd); for (let i = 0; i < 3; i++) S.pd[i] = S.K.p[i]; }
    ceIK(S.qn, S.pd, S.Rd, 4);
    let f = 1; for (let i = 0; i < 6; i++) { const d = Math.abs(S.qn[i] - S.q[i]), mx = CE.w[i] * 0.5 * h; if (d > mx) f = Math.min(f, mx / d); }
    if (f < 1) { S.lim += h; for (let i = 0; i < 6; i++) S.qn[i] = S.q[i] + (S.qn[i] - S.q[i]) * f; }
  }
  ceFK(S.qn, CK); const d = Math.hypot(CK.p[0] - S.K.p[0], CK.p[1] - S.K.p[1], CK.p[2] - S.K.p[2]);
  if (d > CE.vT1 * h * 1.02) { const f = CE.vT1 * h / d; for (let i = 0; i < 6; i++) S.qn[i] = S.q[i] + (S.qn[i] - S.q[i]) * f; ceFK(S.qn, CK); }
  const hit = ceHit(S, CK); if (hit) { if (S.jogHit !== hit) { S.jogHit = hit; ceMsg(S, `Jog зогсов: ${hit}-тэй мөргөлдөх гэж байна`, true); } return; }
  S.jogHit = ""; S.q.set(S.qn); ceCp(S.K, CK); S.wn = ceW(S.K);
}

M.cell = (X) => {
  const P = X.p, ust = { box: null };
  let S = null, prog = ceProg0(), simT = 0, lastPlot = -1, nPts = 0, lastMsg = 0, lastRows = 0, wasDone = 0, tpKey = "", uiKeys = {}, plotN = 0, lastRun = 0, lastErr = "";
  const g5 = gate(5), g4 = gate(4), _o = new T.Object3D(), _m = new T.Matrix4(), RB = new Float64Array(9);
  /* ---- робот: DH-ийн хүрээний шатлал (R_i: эргэлт θ_i тойрон z, K_i: (a, 0, d) ба α) ---- */
  const rb0 = new T.Group(); rb0.position.set(CE.B[0], CE.B[1], CE.B[2]); rb0.rotation.y = -Math.PI / 2; X.g.add(rb0);
  const rf = new T.Group(); rf.rotation.x = -Math.PI / 2; rb0.add(rf);
  const wm = X.mat("#e9edf1", { r: 0.4, m: 0.15 }), dk = X.mat("#374151", { r: 0.5, m: 0.4 }), ac = X.mat("#f97316", { r: 0.45, m: 0.2 });
  const zc = (r, h, c, z0, par) => { const m = X.cyl(r, r, h, c, { seg: 28 }); m.rotation.x = Math.PI / 2; m.position.z = z0; par.add(m); return m; };
  zc(0.78, 0.55, dk, 0, rf); zc(0.64, 0.2, wm, 0.55, rf);
  const JG = []; let par = rf;
  for (let i = 0; i < 6; i++) { const r = new T.Group(); par.add(r); JG.push(r); const k = new T.Group(); k.position.set(CE.a[i], 0, CE.d[i]); k.rotation.x = CE.al[i]; r.add(k); par = k; }
  const KF = par; // фланцын хүрээ
  zc(0.52, 2.0, wm, 0.75, JG[0]); { const sh = X.cyl(0.5, 0.5, 1.0, wm); sh.position.set(0, -0.5, 2.9); JG[0].add(sh); }
  zc(0.44, 0.62, ac, -0.31, JG[1]); const ua = X.box(2.7, 0.52, 0.46, wm); ua.position.set(1.35, -0.26, 0); JG[1].add(ua);
  zc(0.38, 0.56, ac, -0.28, JG[2]); { const eb = X.box(1.0, 0.56, 0.5, wm); eb.position.set(0.3, -0.28, 0); JG[2].add(eb); const fp = X.cyl(0.32, 0.32, 0.7, wm); fp.position.set(0.7, 0, 0); JG[2].add(fp); }
  zc(0.26, 2.2, wm, 0.7, JG[3]); zc(0.24, 0.48, ac, -0.24, JG[4]); zc(0.19, 0.66, wm, 0, JG[5]); zc(0.22, 0.06, dk, 0.66, JG[5]);
  const gb = new T.Mesh(new T.BoxGeometry(1.1, 0.3, 0.3).translate(0, 0, 0.15), dk); KF.add(gb);
  const fgG = new T.BoxGeometry(0.07, 0.28, 0.65).translate(0, 0, 0.625), fg = [-1, 1].map(() => { const m = new T.Mesh(fgG, X.mat("#9ca3af", { m: 0.7, r: 0.3 })); KF.add(m); return m; });
  const tcpG = new T.Group(); tcpG.position.z = CE.tool; KF.add(tcpG); tcpG.add(new T.AxesHelper(0.5));
  shadow(rb0); X.tag(ua, "6R үйлдвэрийн робот (IRB 120 төст): 3 кг, хүрэх зай 580 мм, ±0.01 мм давтамж");
  /* ---- конвейер, палет, хашаа, шүүгээ ---- */
  const ub = UBOX(), cvL = -1.9 - -7.9, btex = stripeTex("#3f4652", "#2b3038", 64); btex.repeat.set(cvL / 0.5, 1);
  X.tag(X.add(X.box(cvL, 0.72, 1.0, "#475569", { m: 0.4 }), -4.9, 0, CE.cvZ), "Оролтын конвейер 1.6 дм/с, зогсоол ба фото мэдрэгч diBox");
  const belt = X.box(cvL, 0.08, 0.9, own(X, "#ffffff", { r: 0.8, map: btex })); X.add(belt, -4.9, 0.72, CE.cvZ);
  X.add(X.box(0.1, 0.25, 1.0, "#facc15"), -1.88, 0.8, CE.cvZ); inst(X, ub, X.mat("#64748b", { m: 0.5 }), [[-2.4, 0.8, CE.cvZ - 0.58, 0.06, 0.32, 0.06], [-2.4, 0.8, CE.cvZ + 0.58, 0.06, 0.32, 0.06]]);
  const beam = beamLine(X, [-2.4, 0.95, CE.cvZ - 0.56], [-2.4, 0.95, CE.cvZ + 0.56], "#ef4444"), bOn = X.col("#22c55e"), bOff = X.col("#ef4444");
  const pal = [], px = CE.pal[0], pz = CE.pal[2]; [-1.1, 0, 1.1].forEach((dz) => pal.push([px, 0, pz + dz, 3.3, 0.08, 0.3])); for (let i = 0; i < 6; i++) pal.push([px, 0.08, pz - 1.15 + i * 0.46, 3.3, 0.08, 0.34]);
  X.tag(inst(X, ub, X.mat("#c08a4e", { r: 0.85 }), pal), "Модон палет: загвар мөр × багана × давхар");
  const fence = [[0, 0, -3.45, 15.4, 2.4, 0.03], [-7.7, 0, -1.72, 0.03, 2.4, 3.45], [-7.7, 0, 2.35, 0.03, 2.4, 2.3], [7.7, 0, 0.03, 0.03, 2.4, 6.95], [-4.6, 0, 3.5, 6.2, 2.4, 0.03], [4.6, 0, 3.5, 6.2, 2.4, 0.03]];
  const fm = own(X, "#94a3b8", { op: 0.13, r: 0.3 }); inst(X, ub, fm, fence).castShadow = false;
  const posts = []; [-7.7, -3.85, 0, 3.85, 7.7].forEach((x) => posts.push([x, 0, -3.45, 0.09, 2.5, 0.09])); [-7.7, -4.6, -1.5, 1.5, 4.6, 7.7].forEach((x) => posts.push([x, 0, 3.5, 0.09, 2.5, 0.09])); [-7.7, 7.7].forEach((x) => posts.push([x, 0, 0.05, 0.09, 2.5, 0.09]));
  X.tag(inst(X, ub, X.mat("#facc15", { r: 0.5 }), posts), "Хамгаалалтын хашаа (ISO 10218-2, ISO 13857) — хаалганы түгжээтэй");
  const door = X.box(3.0, 2.3, 0.04, own(X, "#93c5fd", { op: 0.22 })); X.add(door, 0, 0.1, 3.42); X.tag(door, "Хамгаалалтын хаалга: AUTO-д нээвэл хамгаалалтын зогсолт", () => I.onAction("door"));
  const [zcv, zc2] = canvas(256, 64); zc2.fillStyle = "rgba(239,68,68,0.25)"; zc2.fillRect(0, 0, 256, 64); zc2.strokeStyle = "rgba(220,38,38,0.85)"; zc2.lineWidth = 10; for (let x = -64; x < 320; x += 36) { zc2.beginPath(); zc2.moveTo(x, 64); zc2.lineTo(x + 40, 0); zc2.stroke(); }
  const ztex = ctex(zcv), zone = new T.Mesh(new T.PlaneGeometry(3.2, 0.6), new T.MeshBasicMaterial({ map: ztex, transparent: true, depthWrite: false, toneMapped: false })); zone.rotation.x = -Math.PI / 2; X.add(zone, 0, 0.012, 3.15);
  X.tag(zone, "Хориотой бүс (World Zone): ажилтны ачаалах байр — роботын аль ч хэсэг орвол зогсоно");
  const zl = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(3.2, 1.2, 0.6)), new T.LineBasicMaterial({ color: X.col("#ef4444"), transparent: true, opacity: 0.55, toneMapped: false })); X.add(zl, 0, 0.6, 3.15);
  X.tag(X.add(X.box(2.0, 1.2, 1.2, "#334155", { m: 0.3 }), -4.0, 0, -2.6), "Робот хянагч (IRC): серво өсгөгч, хамгаалалтын хэлхээ, SafeMove");
  const stack = ledBank(X, [[-3.3, 1.75, -2.3, 0.1], [-3.3, 1.98, -2.3, 0.1], [-3.3, 2.21, -2.3, 0.1]]); X.add(X.cyl(0.04, 0.04, 0.5, "#475569"), -3.3, 1.2, -2.3);
  const SC = [X.col("#ef4444"), X.col("#facc15"), X.col("#22c55e")];
  X.wire([-3.0, 0.3, -2.4], [-0.6, 0.25, -1.6], "#1f2937", { sag: 0.25, r: 0.05 });
  /* ---- заах самбар (FlexPendant төст) ---- */
  const tp = new T.Group(); X.add(tp, -4.5, 0, 2.5); tp.rotation.y = 0.12;
  tp.add(X.box(0.5, 0.9, 0.4, "#475569")); const tpb = new T.Group(); tpb.position.set(0, 1.55, 0); tpb.rotation.x = -0.55; tp.add(tpb);
  tpb.add(X.rbox(2.3, 1.55, 0.16, 0.06, "#e5e7eb", { r: 0.5 })); const tps = X.screen(1.75, 1.15, { px: 560, bg: "#0b1220" }); tps.mesh.position.set(-0.12, 0.78, 0.09); tpb.add(tps.mesh);
  const es = X.cyl(0.13, 0.13, 0.1, "#dc2626", { r: 0.4 }); es.rotation.x = Math.PI / 2; es.position.set(0.95, 1.3, 0.1); tpb.add(es);
  X.tag(tps.mesh, "Заах самбар: горим, программын заагч (PP), TCP ба үеийн утга; 3 байрлалтай идэвхжүүлэх товч — T1 jog/ажиллуулах товчийг дарж барина");
  /* ---- хайрцгууд, зам ---- */
  const [kcv, kc] = canvas(128, 128); kc.fillStyle = "#c79a5b"; kc.fillRect(0, 0, 128, 128); kc.fillStyle = "#b88a4a"; for (let i = 0; i < 128; i += 6) kc.fillRect(0, i, 128, 2); kc.fillStyle = "#e8d2a6"; kc.fillRect(54, 0, 20, 128);
  const ktex = ctex(kcv), boxes = new T.InstancedMesh(new T.BoxGeometry(2 * CE.hb[1], 2 * CE.hb[2], 2 * CE.hb[0]), new T.MeshStandardMaterial({ map: ktex, roughness: 0.85 }), CE.NB);
  boxes.castShadow = true; boxes.receiveShadow = true; _o.scale.set(0, 0, 0); _o.updateMatrix(); for (let i = 0; i < CE.NB; i++) boxes.setMatrixAt(i, _o.matrix); X.g.add(boxes); X.tag(boxes, "Хайрцаг 90 × 70 × 50 мм");
  const NP = 1200, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.BufferAttribute(pPos, 3)); pg.setAttribute("color", new T.BufferAttribute(pCol, 3)); pg.setDrawRange(0, 0);
  const path = new T.Line(pg, new T.LineBasicMaterial({ vertexColors: true, toneMapped: false })); path.frustumCulled = false; X.g.add(path);
  const PC = [X.col("#f59e0b"), X.col("#3b82f6"), X.col("#22c55e"), X.col("#a855f7")];
  const lblS = X.label("", [3.4, 5.2, -2.6], { cls: "big" }); X.label("pPick", [CE.cvX, 2.3, CE.cvZ]); X.label("pPal", [CE.pal[0] - 0.95, 1.6, CE.pal[2] - 0.75]);
  X.label("Заах самбар", [-4.5, 3.0, 2.5]); X.label("Хориотой бүс", [0, 1.4, 3.15]);

  /* ---- туслах ---- */
  const T1 = () => (P.opm || "T1") === "T1";
  const live = () => { S.opm = T1() ? "T1" : "AUTO"; S.vlim = T1() ? CE.vT1 : 1e9; S.ovr = clamp(+P.ovr || 100, 10, 100) / 100; S.jm = P.jm || "j"; S.jax = clamp(+P.ax || 0, 0, 5); S.jv = clamp(+P.jv || 40, 5, 100) / 100;
    S.lay.rows = clamp(+P.rows || 2, 1, 3); S.lay.cols = clamp(+P.cols || 3, 1, 3); S.lay.lay = clamp(+P.lay || 2, 1, 3); S.lay.gap = clamp(+P.gap || 0, 0, 20) / 100; };
  const active = () => !!S && (S.man || S.step1 || (S.opm === "AUTO" ? S.run : S.hold));
  const mm = (v) => nf(v * 100, 1), deg = (v) => nf(v * R2D, 1);
  const eul = (R, o) => { o[1] = Math.asin(clamp(-R[6], -1, 1)); o[2] = Math.atan2(R[3], R[0]); o[0] = Math.atan2(R[7], R[8]); return o; }, EU = [0, 0, 0];
  function newSim(keep) { const old = S; S = ceMk(); if (keep && old) { for (const k in old.tg) S.tg[k] = old.tg[k]; S.q.set(old.q); ceFK(S.q, S.K); S.wn = ceW(S.K); } live(); lastPlot = -1; nPts = 0; pg.setDrawRange(0, 0); lastMsg = 0; lastRows = 0; wasDone = 0; plotN = 0; X.plotClear(); }
  function slotTxt(n) { const L = S.lay, per = L.rows * L.cols, l = Math.floor(n / per), m = n % per; return `${Math.floor(m / L.cols) + 1}·${(m % L.cols) + 1}·${l + 1}`; }
  /* ---- DOM: заах самбар ---- */
  const opt = (list, cur) => list.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(cur) ? " selected" : ""}>${esc(n)}</option>`).join("");
  const sel = (f, i, list, cur, lb) => `<select data-f="${f}" data-i="${i}" aria-label="${esc(lb)} — ${i + 1}-р мөр" style="height:30px;max-width:108px">${opt(list, cur)}</select>`;
  function renderUI() {
    uiMount(X, `<div style="display:grid;gap:8px"><div data-st style="display:flex;flex-wrap:wrap;gap:4px;align-items:center"></div>
      <div data-pos style="font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;background:#0f172a;color:#e2e8f0;border-radius:10px;padding:6px 8px"></div>
      <b>Цэгүүд (robtarget, суурийн координат, мм)</b><div data-tg style="display:grid;gap:3px"></div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;justify-content:space-between"><b>Программ (RAPID төст)</b><span style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="lab-mini" data-add>+ Мөр</button><button type="button" class="lab-mini" data-def>Анхны</button><button type="button" class="lab-mini" data-opt>Хурдасгасан жишээ</button></span></div>
      <div data-prog style="display:grid;gap:3px"></div><small class="lab-muted">Сүүлийн мөрийн дараа программ 1-р мөрөөс давтагдана. pSlot = Offs(pPal, мөр·Δx, багана·Δy, давхар·Δz) нь хайрцгийг палет дээр тавих бүрт дараагийн байрлал руу шилжинэ. +Z — Offs(…, 0, 0, Z) ойртох өндөр.</small></div>`, bindUI, ust);
    uiKeys = {}; renderProg(); liveUI();
  }
  function setHTML(q, html) { const el = ust.box && ust.box.querySelector(q); if (el && uiKeys[q] !== html) { uiKeys[q] = html; el.innerHTML = html; } }
  function renderProg() {
    uiKeys["[data-prog]"] = null; const tg = CE_TG.filter((t) => t[0] !== "pal"), vv = CE_V.map((v) => [v, "v" + v]), zz = CE_Z.map((z) => [z, z ? "z" + z : "fine"]);
    setHTML("[data-prog]", prog.map((l, i) => { const mv = CE_MV[l.op];
      return `<div data-ln="${i}" style="display:flex;flex-wrap:wrap;align-items:center;gap:3px;padding:3px 4px;border-radius:8px;border:1px solid #e2e8f0"><b style="width:20px;font:700 12px ui-monospace,monospace">${i + 1}</b>${sel("op", i, CE_OPS.map((o) => [o, o]), l.op, "Заавар")}` +
        (mv ? `${sel("tg", i, tg, l.tg, "Цэг")}<label style="font-size:12px">+Z <input type="number" data-f="dz" data-i="${i}" min="0" max="400" step="10" value="${l.dz}" style="width:58px;height:30px" aria-label="Ойртох өндөр, мм — ${i + 1}-р мөр"></label>${sel("v", i, vv, l.v, "Хурд")}${sel("z", i, zz, l.z, "Zone")}${mv === 3 ? `<label style="font-size:12px">via ${sel("via", i, [["p1", "P1"], ["p2", "P2"]], l.via, "Дамжих цэг")}</label>` : ""}`
          : l.op === "WaitT" ? `<label style="font-size:12px"><input type="number" data-f="dz" data-i="${i}" min="0" max="5000" step="50" value="${l.dz}" style="width:70px;height:30px" aria-label="Хүлээх хугацаа, мс — ${i + 1}-р мөр"> мс</label>` : `<small class="lab-muted">${l.op === "WaitDI" ? "diBox = 1 хүлээнэ" : l.op === "GripOn" ? "doGrip := 1 (0.25 с)" : "doGrip := 0 (0.15 с)"}</small>`) +
        `<span style="margin-left:auto;display:flex;gap:2px"><button type="button" class="lab-mini" data-mv="-1" data-i="${i}" aria-label="${i + 1}-р мөрийг дээш">▲</button><button type="button" class="lab-mini" data-mv="1" data-i="${i}" aria-label="${i + 1}-р мөрийг доош">▼</button><button type="button" class="lab-mini" data-del="${i}" aria-label="${i + 1}-р мөрийг устгах">✕</button></span></div>`; }).join(""));
    uiKeys.pp = -1;
  }
  function liveUI() {
    if (!ust.box || !S) return; const K = S.K, e = eul(K.R, EU), st = S.err ? "АЛДАА" : S.done ? "ДУУССАН" : active() ? "АЖИЛЛАЖ БАЙНА" : S.jog ? "JOG" : "БЭЛЭН";
    const chip = (t, bg, fg) => `<span style="padding:3px 8px;border-radius:8px;font:700 12px ui-monospace,monospace;background:${bg};color:${fg}">${t}</span>`;
    setHTML("[data-st]", chip(S.opm, S.opm === "T1" ? "#fef3c7" : "#dbeafe", S.opm === "T1" ? "#92400e" : "#1e40af") + chip(st, S.err ? "#fee2e2" : active() ? "#dcfce7" : "#f1f5f9", S.err ? "#b91c1c" : active() ? "#166534" : "#334155") + chip(S.door ? "Хаалга НЭЭЛТТЭЙ" : "Хаалга хаалттай", S.door ? "#fee2e2" : "#f1f5f9", S.door ? "#b91c1c" : "#334155") + chip(`Палет ${S.slot}/${ceN(S)}`, "#f1f5f9", "#334155") + (S.err ? `<small style="flex-basis:100%;color:#b91c1c">⚠ ${esc(S.err)}</small>` : ""));
    setHTML("[data-pos]", `J1…J6: ${Array.from(S.q, (v) => deg(v)).join(" · ")} °<br>TCP X ${mm(K.p[0])} · Y ${mm(K.p[1])} · Z ${mm(K.p[2])} мм<br>Rx ${deg(e[0])} · Ry ${deg(e[1])} · Rz ${deg(e[2])} ° · w/w₀ ${nf(S.wn, 2)}${S.wn < CE.sg ? " ⚠ онцгой цэг" : ""}<br>v_TCP ${nf(S.vt * 100, 0)} мм/с · хавчуур ${S.hbox >= 0 ? "хайрцагтай" : S.grip ? "хаалттай" : "нээлттэй"} · diBox ${S.dib}`);
    setHTML("[data-tg]", CE_TG.filter((t) => t[0] !== "slot").map(([k, n]) => { const t = S.tg[k];
      return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-size:12.5px"><b style="width:52px">${n}</b><span style="flex:1;font:12px ui-monospace,monospace;color:${t && t.ok ? "#0f172a" : "#94a3b8"}">${t && t.ok ? `${mm(t.p[0])}, ${mm(t.p[1])}, ${mm(t.p[2])}` : "заагаагүй"}</span><button type="button" class="lab-mini" data-teach="${k}">Заах</button><button type="button" class="lab-mini" data-go="${k}"${t && t.ok ? "" : " disabled"}>Очих</button></div>`; }).join(""));
    if (uiKeys.pp !== S.pp) { uiKeys.pp = S.pp; ust.box.querySelectorAll("[data-ln]").forEach((el) => { const on = +el.dataset.ln === S.pp; el.style.background = on ? "#eef2ff" : ""; el.style.borderColor = on ? "#6366f1" : "#e2e8f0"; }); }
  }
  function bindUI(box) {
    box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || !S) return; const d = b.dataset;
      if (d.add != null) { if (prog.length >= 16) { X.note("Программ 16 мөрөөс хэтрэхгүй", true); return; } prog.splice(Math.min(prog.length, S.pp + 1), 0, ceL("MoveL", "p1", 0, 500, 0)); progChanged(); }
      else if (d.def != null) { prog = ceProg0(); progChanged(); X.note("Анхны программыг ачааллаа"); }
      else if (d.opt != null) { prog = ceProg1(); progChanged(); X.note("Хурдасгасан жишээ: том хурд, zone, бага ойртох өндөр — мөргөлдөөнгүй эсэхийг шалгана"); }
      else if (d.del != null) { if (prog.length <= 1) return; prog.splice(+d.del, 1); progChanged(); }
      else if (d.mv != null) { const i = +d.i, j = i + +d.mv; if (j < 0 || j >= prog.length) return; [prog[i], prog[j]] = [prog[j], prog[i]]; progChanged(); }
      else if (d.teach) teach(d.teach); else if (d.go) goTo(d.go);
      X.sync(); });
    box.addEventListener("change", (e) => { const t = e.target, f = t.dataset.f, i = +t.dataset.i; if (!f || !prog[i]) return; const l = prog[i];
      if (f === "op") { if (CE_OPS.includes(t.value)) l.op = t.value; if (l.op === "WaitT" && !l.dz) l.dz = 200; renderProg(); liveUI(); const el = ust.box.querySelector(`[data-f="op"][data-i="${i}"]`); if (el) el.focus(); }
      else if (f === "tg" || f === "via") { if (CE_TG.some((q) => q[0] === t.value)) l[f] = t.value; }
      else if (f === "v" || f === "z") { const v = +t.value; if ((f === "v" ? CE_V : CE_Z).includes(v)) l[f] = v; }
      else if (f === "dz") { const mx = l.op === "WaitT" ? 5000 : 400, v = clamp(Math.round((+t.value || 0) / 10) * 10, 0, mx); l.dz = v; t.value = v; }
      if (S.pp === i && S.ins) { S.ins = 0; S.mv.ty = 0; } X.step(2); X.sync(); });
  }
  function progChanged() { if (S) { S.pp = Math.min(S.pp, prog.length - 1); S.ins = 0; S.mv.ty = 0; } renderProg(); liveUI(); X.step(2); }
  function teach(k) { if (!S) return; if (k === "slot") k = "pal"; const t = ceTg(S, k); t.p.set(S.K.p); t.R.set(S.K.R); t.q.set(S.q); t.ok = 1; S.err = "";
    X.note(`${k === "pal" ? "pPal" : k === "pick" ? "pPick" : k === "home" ? "pHome" : k.toUpperCase()} := CRobT() — X ${mm(t.p[0])}, Y ${mm(t.p[1])}, Z ${mm(t.p[2])} мм`); X.step(1); liveUI(); }
  function goTo(k) {
    if (!S) return; if (active()) { X.note("Программ ажиллаж байна — эхлээд зогсооно", true); return; }
    if (S.opm === "AUTO" && S.door) { X.note("AUTO горимд хаалга нээлттэй үед хөдөлгөхгүй", true); return; }
    if (k === "slot") k = "pal"; S.err = ""; if (!ceRes(S, k, 0)) { X.note("Цэгийг заагаагүй", true); return; }
    if (!ceStart(S, 1, S.opm === "T1" ? 600 : 1000, 0, 0)) { X.note("Хүрэх боломжгүй цэг", true); return; } S.ins = 1; S.man = 1; X.note(`MoveJ ${k} (гараар, ${S.opm === "T1" ? "≤ 250 мм/с" : "v1000"})`);
  }
  /* ---- 3D шинэчлэл ---- */
  function drawTP() {
    const key = `${S.opm}|${S.pp}|${S.err}|${active()}|${S.slot}|${prog.length}|${Math.round(S.ovr * 100)}|${S.jm}${S.jax}|${S.done}`; if (key === tpKey) return; tpKey = key;
    tps.set((c, W, H) => { c.fillStyle = S.opm === "T1" ? "#facc15" : "#3b82f6"; c.fillRect(0, 0, W, 44); txt(c, `${S.opm} · ${S.err ? "Хамгаалалтын зогсолт" : active() ? "Ажиллаж байна" : "Зогссон"}`, 12, 23, { f: F(22, 800), c: "#0b1220" }); txt(c, `${Math.round(S.ovr * 100)} %`, W - 12, 23, { f: F(22, 800), c: "#0b1220", a: "right" });
      const a = Math.max(0, Math.min(S.pp - 3, prog.length - 8));
      for (let i = a; i < Math.min(prog.length, a + 8); i++) { const l = prog[i], y = 66 + (i - a) * 34, mv = CE_MV[l.op]; if (i === S.pp) { c.fillStyle = "#1e3a8a"; c.fillRect(0, y - 16, W, 32); }
        txt(c, `${i === S.pp ? "▶" : " "}${String(i + 1).padStart(2, " ")} ${l.op}${mv ? ` ${l.tg === "slot" ? "pSlot" : l.tg === "pick" ? "pPick" : l.tg === "home" ? "pHome" : l.tg.toUpperCase()}${l.dz ? "+" + l.dz : ""}, v${l.v}, ${l.z ? "z" + l.z : "fine"}` : l.op === "WaitT" ? " " + l.dz + " мс" : ""}`, 10, y, { f: FM(20), c: i === S.pp ? "#fff" : "#cbd5e1" }); }
      txt(c, S.err ? S.err.slice(0, 44) : `Палет ${S.slot}/${ceN(S)} · jog ${S.jm === "j" ? "J" + (S.jax + 1) : (S.jm === "w" ? "World " : "Tool ") + ["X", "Y", "Z", "Rx", "Ry", "Rz"][S.jax]}`, 10, H - 18, { f: F(18, 700), c: S.err ? "#f87171" : "#7dffb2" }); });
  }
  function boxM(i) {
    const b = S.bx[i];
    if (!b.st) { _o.position.set(0, -50, 0); _o.scale.set(0.001, 0.001, 0.001); _o.rotation.set(0, 0, 0); _o.updateMatrix(); boxes.setMatrixAt(i, _o.matrix); return; }
    if (b.st === 2) { const R = S.K.R, r = S.rel; for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) RB[a * 3 + c] = R[a * 3] * r[c] + R[a * 3 + 1] * r[3 + c] + R[a * 3 + 2] * r[6 + c];
      ceHeld(S, S.K, b.p); _m.set(RB[4], RB[5], RB[3], ceWx(b.p), RB[7], RB[8], RB[6], ceWy(b.p), RB[1], RB[2], RB[0], ceWz(b.p), 0, 0, 0, 1); boxes.setMatrixAt(i, _m); return; }
    _o.position.set(ceWx(b.p), ceWy(b.p), ceWz(b.p)); _o.rotation.set(0, b.yaw, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); boxes.setMatrixAt(i, _o.matrix);
  }
  function draw(dt) {
    for (let i = 0; i < 6; i++) JG[i].rotation.z = S.q[i] + CE.off[i];
    const fx = lerp(0.52, S.hbox >= 0 ? CE.hb[0] + 0.035 : 0.16, S.gq); fg[0].position.x = -fx; fg[1].position.x = fx;
    for (let i = 0; i < CE.NB; i++) boxM(i); boxes.instanceMatrix.needsUpdate = true;
    if (S.cvRun) btex.offset.x -= dt * 1.6 / 0.5 * (+P.ts || 1);
    beam.material.color.copy(S.dib ? bOn : bOff);
    door.position.x = lerp(door.position.x, S.door ? 3.0 : 0, Math.min(1, dt * 6));
    const blink = Math.floor(simT * 3) % 2; stack.set(0, S.err && blink ? SC[0] : stack.off); stack.set(1, S.opm === "T1" ? SC[1] : stack.off); stack.set(2, active() && !S.err ? SC[2] : stack.off);
  }
  function trail() {
    const moving = S.vt > 0.02; if (!moving) return; if (nPts >= NP) { pPos.copyWithin(0, 300 * 3, NP * 3); pCol.copyWithin(0, 300 * 3, NP * 3); nPts -= 300; }
    const k = nPts * 3, c = PC[active() ? S.mv.ty || 0 : 0]; pPos[k] = ceWx(S.K.p); pPos[k + 1] = ceWy(S.K.p); pPos[k + 2] = ceWz(S.K.p); pCol[k] = c.r; pCol[k + 1] = c.g; pCol[k + 2] = c.b; nPts++;
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true; pg.setDrawRange(0, nPts);
  }
  function events() {
    if (S.nMsg !== lastMsg) { lastMsg = S.nMsg; X.note(S.msg.replace(/^!/, ""), S.msg[0] === "!"); }
    while (lastRows < S.rows.length) { const r = S.rows[lastRows++]; X.row([r[0], slotTxt(r[1]), +nf(r[2], 2), +nf(r[3], 1), r[4] ? "OK" : "NOK", S.opm, Math.round(S.ovr * 100), S.nCol]); X.step(S.opm === "AUTO" ? 3 : 2); }
    if (S.err && S.err !== lastErr) { lastErr = S.err; X.note(S.err, true); } if (!S.err) lastErr = "";
    if (S.done && !wasDone) { wasDone = 1; const c = S.cyc.slice(1), avg = c.length ? c.reduce((a, b) => a + b, 0) / c.length : S.cyc[0] || 0, okN = S.bx.filter((b) => b.st === 3 && b.ok).length, tot = S.t - S.tStart;
      X.result(`<b>Палет дүүрэв: ${S.slot} хайрцаг (${S.lay.rows} × ${S.lay.cols} × ${S.lay.lay}).</b> Нийт ${nf(tot, 1)} с, дундаж цикл <b>${nf(avg, 2)} с/хайрцаг</b> → ${nf(3600 / Math.max(0.1, avg), 0)} хайрцаг/цаг; зөв байрлал ${okN}/${S.slot}, мөргөлдөөн ${S.nCol}, унагасан ${S.nDrop}, хоосон барьсан ${S.nMiss}; онцгой цэгийн ойролцоо хурд бууруулсан ${nf(S.sing, 2)} с, үеийн хурдны хязгаар ${nf(S.lim, 2)} с. Горим ${S.opm}, override ${Math.round(S.ovr * 100)} %.`);
      X.step(S.opm === "AUTO" ? 4 : 3); if (S.sing > 0.05 || S.lim > 0.05) X.step(5); }
  }
  const I = {
    title: "6R үйлдвэрийн робот: заах самбар, MoveJ/MoveL/MoveC, палетчлал, онцгой цэг ба мөргөлдөөний бүс",
    goal: "Үйлдвэрийн 6 тэнхлэгт роботыг <b>заах самбараар</b> програмчлах: үе, суурь, багажийн координатаар <b>jog</b> хийж цэг заах, <b>MoveJ / MoveL / MoveC</b> заавар, хурд (v) ба <b>zone</b>-ийг сонгож хайрцгийг конвейерээс авч <b>палетын загвар</b> (Offs) бүрэн гүйцээх; DH шууд кинематик, DLS урвуу кинематик, онцгой цэгийн ойролцоо хурд хязгаарлалт, трапец профиль ба мөргөлдөөний бүсийн загвараар <b>цикл хугацааг</b> мөргөлдөөнгүйгээр багасгах.",
    kit: ["6R робот (IRB 120 төст: d1 = 290, a2 = 270, a3 = 70, d4 = 302, d6 = 72 мм), пневмат хавчуур", "Робот хянагч (IRC), заах самбар (FlexPendant төст, 3 байрлалтай идэвхжүүлэх товч, яаралтай зогсоол)", "Оролтын конвейер, зогсоол ба фото мэдрэгч (diBox)", "Модон палет, 90 × 70 × 50 мм хайрцгууд", "Хамгаалалтын хашаа, түгжээтэй хаалга, хориотой бүс (World Zone)"],
    theory: "<p><b>DH шууд кинематик:</b> A<sub>i</sub> = Rot<sub>z</sub>(θ<sub>i</sub>)·Trans<sub>z</sub>(d<sub>i</sub>)·Trans<sub>x</sub>(a<sub>i</sub>)·Rot<sub>x</sub>(α<sub>i</sub>), T = A<sub>1</sub>⋯A<sub>6</sub>·T<sub>tool</sub>. <b>Якобиан</b> J (6×6): J<sub>v,i</sub> = z<sub>i−1</sub> × (p − o<sub>i−1</sub>), J<sub>ω,i</sub> = z<sub>i−1</sub>.</p>" +
      "<p><b>DLS урвуу кинематик:</b> Δq = Jᵀ(JJᵀ + λ²I)⁻¹·e; e — байрлал ба эргэлтийн (тэнхлэг·өнцөг) алдаа. Маниплуляцын үзүүлэлт w = |det J| (энд w/w₀, w₀ — гэрийн байрлал). w жижгэрэх (<b>онцгой цэг</b>: бугуй q5 ≈ 0, мөр — бугуйн төв J1 тэнхлэг дээр, тохой — гар бүрэн сунасан) үед λ² = λ₀²(1 − (w/ε)²) өсөж, үеийн хурд хэт өсөхөөс сэргийлнэ; MoveL-ийн TCP хурдыг w/w₀-той пропорциональ бууруулна.</p>" +
      "<p><b>Хөдөлгөөн:</b> MoveJ — үеүдийн синхрон PTP (хамгийн удаан үе хугацааг тодорхойлно, TCP зам шулуун биш); MoveL — TCP шулуун шугам, чиглэл Rot(k, θ·λ)·R₀; MoveC — одоогийн, дамжих, төгсгөлийн цэгээр тойрог. Профиль: трапец (a ≤ a<sub>max</sub>, v ≤ v<sub>max</sub>), <b>zone</b> zN — цэгт N мм ойртоход дараагийн хөдөлгөөн руу зогсолтгүй шилжиж буланг тайрна (fine — бүрэн зогсоно).</p>" +
      "<p><b>Палетчлал:</b> pSlot = Offs(pPal, r·(70 + g), c·(90 + g), l·50) мм; ойртох цэг = Offs(…, 0, 0, Z). Цикл хугацаа = хөдөлгөөн + хавчуурын хугацаа + хүлээлт; гарц = 3600 / цикл.</p>" +
      "<p><b>Аюулгүй ажиллагаа (ISO 10218-1/2):</b> T1 — гар горим, TCP ≤ 250 мм/с, идэвхжүүлэх товчийг дарж байх үед л хөдөлнө; AUTO — хашаа, хаалга хаалттай; хаалга нээгдвэл хамгаалалтын зогсолт. World Zone — роботын аль ч хэсэг орж болохгүй бүс.</p>",
    safety: "Хашааны дотор зөвхөн T1 горимд, заах самбарын идэвхжүүлэх товчтой орно; AUTO горимд хаалга, хамгаалалтын хэлхээг тойрохгүй. Шинэ программыг эхлээд T1-д бага хурдаар (override 25 %) алхамаар шалгана. Хүрээний ойролцоо, онцгой цэгийн орчимд MoveL-ээр хурдан хөдөлгөхгүй. Хавчуурын агаарыг таслахад ачаа унахаас сэргийлнэ. Засварын өмнө LOTO.",
    steps: ["T1 горимд үе, суурь, багажийн jog-оор роботыг хөдөлгөж координатын системийг танина", "pPick, pPal цэгүүдийг шалгаж, шаардлагатай бол дахин заана (Цэг заах)", "Программын мөрүүдийг засаж T1-д (барих товч, нэг заавар) шалгана", "Хаалгыг хааж AUTO горимд палетын загварыг бүрэн гүйцээнэ", "Цикл хугацааг хурд, zone, ойртох өндрөөр багасгаж мөргөлдөөнгүй хэвээр үлдээнэ", "Онцгой цэгийн ойролцоо MoveL-ийн хурд буурах, үеийн хязгаарыг MoveJ-тэй харьцуулна"],
    params: [
      { k: "opm", n: "Ажиллах горим", opts: [["T1", "T1 — гар ажиллагаа (≤ 250 мм/с)"], ["AUTO", "AUTO — автомат"]], v: "T1" },
      { k: "ovr", n: "Хурдны override", u: "%", min: 10, max: 100, step: 5, v: 100 },
      { k: "jm", n: "Jog-ийн координат", opts: [["j", "Үе (joint)"], ["w", "Суурь (world)"], ["t", "Багаж (tool)"]], v: "j" },
      { k: "ax", n: "Jog тэнхлэг", opts: [[0, "J1 · X"], [1, "J2 · Y"], [2, "J3 · Z"], [3, "J4 · Rx"], [4, "J5 · Ry"], [5, "J6 · Rz"]], v: 0 },
      { k: "jv", n: "Jog хурд", u: "%", min: 5, max: 100, step: 5, v: 40 },
      { k: "tp", n: "Заах / очих цэг", opts: [["home", "pHome"], ["pick", "pPick — конвейер"], ["pal", "pPal — палетын 1-р байрлал"], ["p1", "P1"], ["p2", "P2"]], v: "p1" },
      { k: "rows", n: "Палет: мөр (X)", min: 1, max: 3, step: 1, v: 2 }, { k: "cols", n: "Палет: багана (Y)", min: 1, max: 3, step: 1, v: 3 }, { k: "lay", n: "Палет: давхар", min: 1, max: 3, step: 1, v: 2 },
      { k: "gap", n: "Хайрцаг хоорондын зай g", u: "мм", min: 0, max: 20, step: 1, v: 5 },
      { k: "ts", n: "Симуляцийн хурд", opts: [[1, "×1 (бодит)"], [2, "×2"], [4, "×4"]], v: 1 },
    ],
    actions: [{ k: "jn", n: "Jog −", icon: "minus", hold: true }, { k: "jp", n: "Jog +", icon: "plus", hold: true }, { k: "teach", n: "Цэг заах", icon: "tag" }, { k: "goto", n: "Цэг рүү очих", icon: "eye" },
      { k: "t1", n: "T1 ажиллуулах (барих)", icon: "play", hold: true }, { k: "run", n: "AUTO ажиллуулах", icon: "play", pri: true }, { k: "step", n: "Нэг заавар", icon: "timer" },
      { k: "grip", n: "Хавчуур нээх/хаах", icon: "zap" }, { k: "door", n: "Хаалга нээх/хаах", icon: "info" }, { k: "pp", n: "PP → Main, палет хоослох", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "TCP хурд, м/с · w/w₀", type: "line", series: [{ n: "TCP хурд, м/с", c: "#2563eb" }, { n: "Маниплуляц w/w₀", c: "#f59e0b" }] },
    cols: ["№", "Байрлал (мөр·багана·давхар)", "Цикл, с", "Байрлалын алдаа, мм", "Үнэлгээ", "Горим", "Override, %", "Мөргөлдөөн"],
    view: { pos: [0.3, 9.8, 12.6], target: [-0.4, 2.7, -0.3] },
    reset() { prog = ceProg0(); newSim(false); renderUI(); drawTP(); draw(0); X.result(null); X.act("run", { on: false, n: "AUTO ажиллуулах" }); },
    onParam(k) {
      if (!S) return; live();
      if (k === "opm") { S.run = 0; S.hold = 0; S.step1 = 0; S.jog = 0; X.act("run", { on: false, n: "AUTO ажиллуулах" }); X.note(S.opm === "T1" ? "T1: гар горим — TCP ≤ 250 мм/с, хөдөлгөөн зөвхөн товч дарж байх үед" : "AUTO: хаалгыг хааж «AUTO ажиллуулах»; jog хийх боломжгүй"); }
      if (["rows", "cols", "lay", "gap"].includes(k) && S.slot > 0) X.note("Палетын загвар өөрчлөгдөв — «PP → Main, палет хоослох»-оор шинээр эхлүүлнэ", true);
    },
    onAction(k, down) {
      if (!S) newSim(false);
      if (k === "jn" || k === "jp") { if (!down) { S.jog = 0; return; } if (S.opm !== "T1") { X.note("Jog зөвхөн T1 (гар) горимд — ISO 10218-1", true); return; } if (active()) { X.note("Программ ажиллаж байна", true); return; } S.err = ""; S.jog = k === "jp" ? 1 : -1; X.step(0); return; }
      if (k === "t1") { if (!down) { S.hold = 0; return; } if (S.opm !== "T1") { X.note("Энэ товч зөвхөн T1 горимд (идэвхжүүлэх товч)", true); return; } if (S.done) { X.note("Палет дүүрсэн — «PP → Main»", true); return; } S.err = ""; S.hold = 1; X.step(2); return; }
      if (down === false) return;
      if (k === "teach") teach(P.tp || "p1");
      else if (k === "goto") goTo(P.tp || "p1");
      else if (k === "run") {
        if (S.opm !== "AUTO") { X.note("AUTO ажиллуулахын тулд горимыг AUTO болгоно (T1-д барих товчоор ажиллуулна)", true); return; }
        if (S.run) { S.run = 0; X.note("Программ зогсов (Stop)"); } else if (S.door) { X.note("Хамгаалалтын хаалга нээлттэй — AUTO эхлэхгүй", true); return; } else if (S.done) { X.note("Палет дүүрсэн — «PP → Main»", true); return; } else { S.err = ""; S.run = 1; X.step(3); }
        X.act("run", { on: !!S.run, n: S.run ? "AUTO зогсоох" : "AUTO ажиллуулах" });
      } else if (k === "step") { if (S.opm === "AUTO" && S.door) { X.note("Хаалга нээлттэй", true); return; } if (S.done) return; S.err = ""; S.step1 = 1; X.step(2); }
      else if (k === "grip") { if (active()) { X.note("Программ ажиллаж байна", true); return; } S.grip = S.grip ? 0 : 1; if (S.grip) ceAttach(S); else ceRelease(S); X.note(S.grip ? (S.hbox >= 0 ? "Хавчуур хаагдаж хайрцгийг барив" : "Хавчуур хаагдав") : "Хавчуур нээгдэв"); }
      else if (k === "door") { S.door = S.door ? 0 : 1; X.note(S.door ? "Хаалга нээгдэв" + (S.opm === "AUTO" ? " — AUTO-д хамгаалалтын зогсолт" : "") : "Хаалга хаагдав"); }
      else if (k === "pp") { newSim(true); X.result(null); X.act("run", { on: false, n: "AUTO ажиллуулах" }); renderUI(); X.note("PP → Main: программын заагч 1-р мөрөнд, палет хоосон"); }
      else if (k === "rec") { const c = S.cyc.slice(1), avg = c.length ? c.reduce((a, b) => a + b, 0) / c.length : 0; X.row(["—", `явц ${S.slot}/${ceN(S)}`, +nf(avg, 2), "—", S.err ? "АЛДАА" : "явц", S.opm, Math.round(S.ovr * 100), S.nCol]); }
    },
    tick(dt) {
      if (!S) return; simT += dt; const H = Math.min(0.05, dt) * (+P.ts || 1), n = Math.max(1, Math.ceil(H / CE.DT - 1e-9)), h = H / n;
      for (let i = 0; i < n; i++) ceStep(S, prog, h);
      if (lastRun && !S.run) X.act("run", { on: false, n: "AUTO ажиллуулах" }); lastRun = S.run;
      trail(); draw(dt); events();
      if ((active() || S.jog) && S.t - lastPlot >= 0.1) { lastPlot = S.t; if (++plotN > 1500) { X.plotClear(); plotN = 0; } const tm = +S.t.toFixed(2); X.plot(0, tm, +(S.vt / 10).toFixed(3)); X.plot(1, tm, +clamp(S.wn, 0, 2).toFixed(3)); }
      if (g5(dt)) { liveUI(); setL(lblS, `${S.opm} · ${S.err ? "ЗОГСОЛТ" : active() ? "PP " + (S.pp + 1) : S.jog ? "JOG" : "бэлэн"} · ${nf(S.vt * 100, 0)} мм/с · палет ${S.slot}/${ceN(S)}`); }
      if (g4(dt)) drawTP();
    },
    read() {
      const K = S.K, e = eul(K.R, EU), c = S.cyc.slice(1), avg = c.length ? c.reduce((a, b) => a + b, 0) / c.length : NaN;
      return [["Горим", S.opm], ["Төлөв", S.err ? "Хамгаалалтын зогсолт" : S.done ? "Палет дүүрсэн" : active() ? "Ажиллаж байна" : "Зогссон"], ["Программын заагч (PP)", `${S.pp + 1}: ${prog[S.pp] ? prog[S.pp].op : "—"}`],
        ["J1…J6", Array.from(S.q, (v) => deg(v)).join(" / "), "°"], ["TCP X / Y / Z", `${mm(K.p[0])} / ${mm(K.p[1])} / ${mm(K.p[2])}`, "мм"], ["Rx / Ry / Rz", `${deg(e[0])} / ${deg(e[1])} / ${deg(e[2])}`, "°"],
        ["Маниплуляц w/w₀", nf(S.wn, 3)], ["TCP хурд", nf(S.vt * 100, 0), "мм/с"], ["Палет", `${S.slot} / ${ceN(S)}`], ["Дундаж цикл", nf(avg, 2), "с"], ["Гарц", Number.isFinite(avg) ? nf(3600 / avg, 0) : "—", "хайрцаг/цаг"],
        ["Мөргөлдөөн / унагасан / хоосон барьсан", `${S.nCol} / ${S.nDrop} / ${S.nMiss}`], ["Онцгой цэг / үеийн хязгаар", `${nf(S.sing, 2)} / ${nf(S.lim, 2)}`, "с"]];
    },
    busy: () => active() || !!(S && S.jog),
    snap: () => { const tg = {}; for (const k in S.tg) { const t = S.tg[k]; tg[k] = { p: Array.from(t.p), R: Array.from(t.R), q: Array.from(t.q), ok: t.ok }; }
      return { q: Array.from(S.q), prog: prog.map((l) => Object.assign({}, l)), tg, slot: S.slot, pp: S.pp, door: S.door, grip: S.grip, nCol: S.nCol, nDrop: S.nDrop, nMiss: S.nMiss, t: S.t, tStart: S.tStart, tLast: S.tLast, cyc: S.cyc.slice(), sing: S.sing, lim: S.lim,
        bx: S.bx.map((b) => (b.st === 3 ? [b.p[0], b.p[1], b.p[2], b.yaw, b.ok] : null)) }; },
    load(s) {
      if (!s || !Array.isArray(s.q) || s.q.length !== 6) return; newSim(false);
      s.q.forEach((v, i) => { S.q[i] = clamp(fin(+v), CE.lo[i], CE.hi[i]); }); ceFK(S.q, S.K); S.wn = ceW(S.K);
      if (Array.isArray(s.prog) && s.prog.length) prog = s.prog.slice(0, 16).filter((l) => l && CE_OPS.includes(l.op)).map((l) => ceL(l.op, CE_TG.some((q) => q[0] === l.tg) ? l.tg : "pick", clamp(Math.round(fin(+l.dz)), 0, 5000), CE_V.includes(+l.v) ? +l.v : 1000, CE_Z.includes(+l.z) ? +l.z : 0, l.via === "p2" ? "p2" : "p1"));
      if (!prog.length) prog = ceProg0();
      if (s.tg && typeof s.tg === "object") for (const k of ["home", "pick", "pal", "p1", "p2"]) { const o = s.tg[k]; if (!o || !Array.isArray(o.p) || !Array.isArray(o.R) || !Array.isArray(o.q)) continue; const t = ceTg(S, k);
        for (let i = 0; i < 3; i++) t.p[i] = fin(+o.p[i]); for (let i = 0; i < 9; i++) t.R[i] = fin(+o.R[i]); for (let i = 0; i < 6; i++) t.q[i] = clamp(fin(+o.q[i]), CE.lo[i], CE.hi[i]); t.ok = o.ok ? 1 : 0; }
      ["slot", "nCol", "nDrop", "nMiss"].forEach((k) => { S[k] = clamp(Math.round(fin(+s[k])), 0, 999); }); S.pp = clamp(Math.round(fin(+s.pp)), 0, prog.length - 1); S.door = s.door ? 1 : 0;
      ["t", "tStart", "tLast", "sing", "lim"].forEach((k) => { S[k] = fin(+s[k], S[k]); }); S.cyc = Array.isArray(s.cyc) ? s.cyc.slice(-60).map((v) => fin(+v)) : [];
      if (Array.isArray(s.bx)) { S.bx.forEach((b) => { b.st = 0; }); S.cbox = -1; let j = 0;
        s.bx.forEach((b) => { if (!Array.isArray(b) || j >= CE.NB - 1) return; const o = S.bx[j++]; o.st = 3; for (let i = 0; i < 3; i++) o.p[i] = fin(+b[i]); o.yaw = fin(+b[3]); o.ok = b[4] ? 1 : 0; }); ceSpawn(S, CE.cvX); }
      S.done = S.slot >= ceN(S) ? 1 : 0; wasDone = S.done; renderUI(); drawTP();
    },
    dispose() { btex.dispose(); ktex.dispose(); ztex.dispose(); pg.dispose(); },
  };
  return I;
};

/* ======================= line — угсралтын шугамын тэнцвэржилт ба дискрет үйл явдлын симуляц ======================= */
// Бүтээгдэхүүн: ширээний сэнс. Ажил: [код, нэр, хугацаа с, өмнөх ажлууд]. Σt = 340 с.
const LN_T = [["A", "Суурийг бэхэлгээнд суулгах", 25, ""], ["B", "Хөлийн хоолой угсрах", 30, "A"], ["C", "Моторын суурь бэхлэх", 40, "A"], ["D", "Мотор суулгах", 45, "C"], ["E", "Утас холбох", 35, "D"], ["F", "Унтраалга суулгах", 20, "B"],
  ["G", "Сэнсний ир угсрах", 30, "D"], ["H", "Арын тор суулгах", 25, "D"], ["I", "Урд тор, бэхэлгээ", 30, "GH"], ["J", "Цахилгааны шалгалт", 25, "EF"], ["K", "Шошго, чанарын хяналт", 15, "IJ"], ["L", "Савлах", 20, "K"]];
const LN = { NS: 8, NT: LN_T.length, SUM: LN_T.reduce((a, t) => a + t[2], 0), NU: 64, HC: 96 };
const LN_P = LN_T.map((t) => Array.from(t[3], (c) => c.charCodeAt(0) - 65));
const LN_F = LN_T.map((_, i) => { const s = new Set(), st = [i]; while (st.length) { const j = st.pop(); LN_P.forEach((p, k) => { if (p.includes(j) && !s.has(k)) { s.add(k); st.push(k); } }); } return [...s]; }); // бүх дараагийн ажлууд
const LN_W = LN_T.map((t, i) => t[2] + LN_F[i].reduce((a, k) => a + LN_T[k][2], 0)); // RPW жин
const LN_LV = (() => { const lv = []; LN_T.forEach((_, i) => { lv[i] = LN_P[i].length ? 1 + Math.max(...LN_P[i].map((p) => lv[p])) : 0; }); return lv; })();
const LN_ST = [["Сул (хоосон)", "#facc15"], ["Ажиллаж байна", "#22c55e"], ["Хаагдсан (дараагийнх нь дүүрэн)", "#f97316"], ["Эвдэрсэн", "#ef4444"]];
const LN_PAL = ["#2563eb", "#16a34a", "#d97706", "#9333ea", "#db2777", "#0891b2", "#65a30d", "#dc2626"];
const LN_HN = { rpw: "RPW (байрлалын жин)", lcr: "LCR (урт ажил эхэлж)", mf: "MF (олон дагагчтай)", man: "Гар хуваарилалт" };
// эвристик: станц бүрийг дарааллаар нээж, боломжтой (өмнөх ажлууд нь хуваарилагдсан, такт-д багтах) ажлуудаас тэргүүлэх зэрэг өндрийг сонгоно
function lnHeur(kind, takt, out) {
  out.fill(-1); const pr = (i) => (kind === "lcr" ? LN_T[i][2] * 1e3 + LN_W[i] : kind === "mf" ? LN_F[i].length * 1e3 + LN_W[i] : LN_W[i]);
  let s = 0, load = 0, left = LN.NT;
  while (left > 0) {
    let best = -1;
    for (let i = 0; i < LN.NT; i++) { if (out[i] >= 0 || LN_T[i][2] > takt - load + 1e-9) continue; if (!LN_P[i].every((p) => out[p] >= 0)) continue; if (best < 0 || pr(i) > pr(best)) best = i; }
    if (best >= 0) { out[best] = s; load += LN_T[best][2]; left--; } else { if (load === 0) return false; s++; load = 0; if (s >= LN.NS) return false; }
  }
  return true;
}
// хуваарилалтын үнэлгээ: станцын ачаалал, цикл c, үр ашиг E = Σt/(n·c), тэнцвэрийн алдагдал, жигд байдлын индекс SI
function lnEval(asg, takt) {
  const st = new Array(LN.NS).fill(0), bad = new Array(LN.NT).fill(false); let un = 0; const viol = [];
  asg.forEach((s, i) => { if (s < 0) un++; else st[s] += LN_T[i][2]; });
  LN_T.forEach((t, i) => { if (asg[i] < 0) return; LN_P[i].forEach((p) => { if (asg[p] >= 0 && asg[p] > asg[i]) { bad[i] = bad[p] = true; viol.push(`${LN_T[p][0]} → ${t[0]}: ${t[0]} нь ${LN_T[p][0]}-ээс өмнөх станцад байна`); } }); });
  const used = st.map((v, k) => (v > 0 ? k : -1)).filter((k) => k >= 0), n = used.length, c = n ? Math.max(...used.map((k) => st[k])) : 0;
  const over = used.filter((k) => st[k] > takt + 1e-9).map((k) => k + 1);
  return { st, un, viol, bad, used, n, c, over, E: n && c ? LN.SUM / (n * c) : 0, Et: n ? LN.SUM / (n * takt) : 0, SI: n ? Math.sqrt(used.reduce((a, k) => a + (c - st[k]) ** 2, 0)) : 0, nmin: Math.ceil(LN.SUM / takt - 1e-9), ok: !un && !viol.length && n > 0 };
}
/* ---- DES: станц k (идэвхтэй дарааллаар), төлөв 0 сул, 1 ажил, 2 хаагдсан, 3 эвдэрсэн; буфер buf[k] — k-гийн өмнөх (BAS блоклолт) ---- */
function lnMk(ev, R, seed) {
  const n = ev.used.length, f64 = (m) => new Float64Array(m);
  const S = { n, map: Int8Array.from(ev.used), T: Float64Array.from(ev.used.map((k) => ev.st[k])), t: 0, end: R.shift, B: R.buf, cv: R.cv, mtbf: R.mtbf, mttr: R.mttr, scrap: R.scrap, r: rng(seed), seed,
    st: new Int8Array(n), was: new Int8Array(n), has: new Uint8Array(n), buf: new Int16Array(n), rem: f64(n), tEnd: f64(n), ver: new Int32Array(n), acc: f64(n * 4), last: f64(n),
    hT: f64(LN.HC), hY: new Int8Array(LN.HC), hK: new Int16Array(LN.HC), hV: new Int32Array(LN.HC), hN: 0, eT: 0, eY: 0, eK: 0, eV: 0, out: 0, good: 0, started: 0, wipA: 0, wipMax: 0, onSt: null, done: 0, nFail: 0 };
  S.sig = Math.sqrt(Math.log(1 + S.cv * S.cv)); S.mu = -S.sig * S.sig / 2;
  for (let k = 0; k < n; k++) lhPush(S, S.r.exp(S.mtbf), 2, k, 0);
  lnPull(S, 0); return S;
}
function lhPush(S, t, y, k, v) {
  if (S.hN >= LN.HC) return; let i = S.hN++;
  while (i > 0) { const p = (i - 1) >> 1; if (S.hT[p] <= t) break; S.hT[i] = S.hT[p]; S.hY[i] = S.hY[p]; S.hK[i] = S.hK[p]; S.hV[i] = S.hV[p]; i = p; }
  S.hT[i] = t; S.hY[i] = y; S.hK[i] = k; S.hV[i] = v;
}
function lhPop(S) {
  S.eT = S.hT[0]; S.eY = S.hY[0]; S.eK = S.hK[0]; S.eV = S.hV[0]; const n = --S.hN; if (n <= 0) return;
  const t = S.hT[n], y = S.hY[n], k = S.hK[n], v = S.hV[n]; let i = 0;
  for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && S.hT[c + 1] < S.hT[c]) c++; if (S.hT[c] >= t) break; S.hT[i] = S.hT[c]; S.hY[i] = S.hY[c]; S.hK[i] = S.hK[c]; S.hV[i] = S.hV[c]; i = c; }
  S.hT[i] = t; S.hY[i] = y; S.hK[i] = k; S.hV[i] = v;
}
function lnSet(S, k, s) { const o = S.st[k]; S.acc[k * 4 + o] += S.t - S.last[k]; if (S.onSt && S.t > S.last[k]) S.onSt(k, o, S.last[k], S.t); S.last[k] = S.t; S.st[k] = s; }
function lnStart(S, k) {
  S.has[k] = 1; if (k === 0) S.started++; const pt = S.T[k] * (S.cv > 0 ? Math.exp(S.mu + S.sig * S.r.g()) : 1);
  S.tEnd[k] = S.t + Math.max(0.5, pt); lhPush(S, S.tEnd[k], 1, k, ++S.ver[k]); lnSet(S, k, 1);
}
function lnPull(S, k) {
  if (S.st[k] !== 0 || S.has[k]) return;
  if (k === 0) { lnStart(S, 0); return; }
  if (S.buf[k] > 0) { S.buf[k]--; lnStart(S, k); lnPush(S, k - 1); return; }
  if (S.st[k - 1] === 2) { S.has[k - 1] = 0; lnSet(S, k - 1, 0); lnStart(S, k); lnPull(S, k - 1); }
}
function lnPush(S, k) {
  if (S.st[k] !== 2) return; const j = k + 1;
  if (S.st[j] === 0 && !S.has[j] && S.buf[j] === 0) { S.has[k] = 0; lnSet(S, k, 0); lnStart(S, j); lnPull(S, k); }
  else if (S.buf[j] < S.B) { S.buf[j]++; S.has[k] = 0; lnSet(S, k, 0); lnPull(S, k); }
}
function lnEvt(S) {
  const k = S.eK;
  if (S.eY === 1) { if (S.eV !== S.ver[k] || S.st[k] !== 1) return;
    if (k === S.n - 1) { S.out++; if (S.r() >= S.scrap) S.good++; S.has[k] = 0; lnSet(S, k, 0); lnPull(S, k); } else { lnSet(S, k, 2); lnPush(S, k); } }
  else if (S.eY === 2) { S.was[k] = S.st[k]; if (S.st[k] === 1) { S.rem[k] = S.tEnd[k] - S.t; S.ver[k]++; } lnSet(S, k, 3); S.nFail++; lhPush(S, S.t + Math.max(1, S.r.exp(S.mttr)), 3, k, 0); }
  else { const w = S.was[k]; lhPush(S, S.t + S.r.exp(S.mtbf), 2, k, 0);
    if (w === 1) { lnSet(S, k, 1); S.tEnd[k] = S.t + S.rem[k]; lhPush(S, S.tEnd[k], 1, k, ++S.ver[k]); } else if (w === 2) { lnSet(S, k, 2); lnPush(S, k); } else { lnSet(S, k, 0); lnPull(S, k); } }
}
function lnRun(S, tTo) {
  tTo = Math.min(tTo, S.end); let guard = 0;
  while (S.hN && S.hT[0] <= tTo && guard++ < 200000) { lhPop(S); const w = S.started - S.out; S.wipA += w * (S.eT - S.t); S.t = S.eT; lnEvt(S); S.wipMax = Math.max(S.wipMax, S.started - S.out); }
  S.wipA += (S.started - S.out) * (tTo - S.t); S.t = tTo; if (S.t >= S.end - 1e-9) S.done = 1;
}
// статистик: төлвийн хувь, саад станц, Литтлийн хууль, OEE = A·P·Q
function lnStats(S, c) {
  const T = Math.max(1e-9, S.t), fr = []; let bn = 0, bv = -1;
  for (let k = 0; k < S.n; k++) { const a = [0, 1, 2, 3].map((s) => (S.acc[k * 4 + s] + (S.st[k] === s ? S.t - S.last[k] : 0)) / T); fr.push(a); const v = a[1] + a[3]; if (v > bv) { bv = v; bn = k; } }
  const TH = S.out / T, WIP = S.wipA / T, A = 1 - fr[bn][3], Q = S.out ? S.good / S.out : 0, Pf = A > 0 ? Math.min(1, S.out * c / (T * A)) : 0;
  return { fr, bn, TH, WIP, LT: TH > 0 ? WIP / TH : 0, A, P: Pf, Q, OEE: A * Pf * Q };
}

M.line = (X) => {
  const P = X.p, ust = { box: null };
  let asg = new Int8Array([0, 0, 1, 2, 3, 3, 4, 4, 5, 6, 6, 7]), how = "man", S = null, seed = newSeed(), simOn = 0, uiKeys = {}, ev = null, gDirty = 1, lastRow = -1;
  const g4 = gate(4), g2 = gate(2), _o = new T.Object3D();
  const takt = () => clamp(+P.avail || 450, 300, 480) * 60 / clamp(+P.dem || 400, 100, 800);
  const xs = (k) => -6.3 + k * 1.8;
  /* ---- 3D: конвейер, станцууд, ажилчид ---- */
  const ub = UBOX(), btex = stripeTex("#4b5563", "#374151", 64); btex.repeat.set(15.6 / 0.4, 1);
  X.tag(X.add(X.box(15.6, 0.82, 0.8, "#475569", { m: 0.4 }), 0, 0, 0.5), "Угсралтын конвейер (станц хооронд буфер)");
  X.add(X.box(15.6, 0.06, 0.7, own(X, "#ffffff", { r: 0.8, map: btex })), 0, 0.82, 0.5);
  const bench = []; for (let k = 0; k < LN.NS; k++) bench.push([xs(k), 0, -0.45, 1.45, 0.9, 0.9]);
  inst(X, ub, X.mat("#94a3b8", { m: 0.4, r: 0.5 }), bench);
  const opB = inst(X, new T.CylinderGeometry(0.24, 0.3, 1.5, 14).translate(0, 0.75, 0), X.mat("#ffffff", { r: 0.7 }), bench.map((b) => [b[0], 0, -1.35]));
  const opH = inst(X, new T.SphereGeometry(0.22, 16, 12), X.mat("#f1c27d", { r: 0.7 }), bench.map((b) => [b[0], 1.75, -1.35]));
  const andon = ledBank(X, bench.map((b) => [b[0] + 0.6, 1.65, -0.85, 0.12])); inst(X, ub, X.mat("#475569"), bench.map((b) => [b[0] + 0.6, 0.9, -0.85, 0.05, 0.65, 0.05]));
  for (let k = 0; k < LN.NS; k++) opB.setColorAt(k, X.col("#e2e8f0")); X.tag(opB, "Ажилчид (станц бүрд 1)"); X.tag(andon.im, "Andon гэрэл: ногоон — ажиллаж, шар — сул, улбар шар — хаагдсан, улаан — эвдэрсэн, саарал — ашиглаагүй");
  const AC = LN_ST.map((s) => X.col(s[1])), AG = X.col("#64748b"), OC = LN_ST.map((s) => X.col(s[1])), OW = X.col("#e2e8f0");
  const prod = new T.InstancedMesh(new T.CylinderGeometry(0.17, 0.2, 0.34, 16).translate(0, 0.17, 0), new T.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 }), LN.NU);
  prod.castShadow = true; _o.scale.set(0.001, 0.001, 0.001); _o.position.set(0, -20, 0); _o.updateMatrix(); for (let i = 0; i < LN.NU; i++) { prod.setMatrixAt(i, _o.matrix); prod.setColorAt(i, X.col(LN_PAL[i % 8])); } X.g.add(prod); X.tag(prod, "Угсарч буй сэнс (өнгө — гүйцэтгэсэн станц)");
  const PCOL = LN_PAL.map((c) => X.col(c)), lbl = bench.map((b, k) => X.label(`${k + 1}`, [b[0], 2.35, -1.35]));
  const lblS = X.label("", [0, 5.9, -2.9], { cls: "big" });
  /* ---- самбарууд: дарааллын граф ба Гантт ---- */
  const bG = board(X, 6.6, 2.5, { y: 2.4, px: 1024 }); X.add(bG.g, -3.8, 0, -2.9); X.tag(bG.scr.mesh, "Дарааллын граф: өнгө — хуваарилсан станц");
  const bT = board(X, 6.6, 2.5, { y: 2.4, px: 1024 }); X.add(bT.g, 3.8, 0, -2.9); X.tag(bT.scr.mesh, "Гантт: станц бүрийн төлөв ээлжийн турш");
  const [gcv, gc] = canvas(1024, 388), GL = 92, GW = 1024 - GL - 16, GH = 30;
  function drawGraph() {
    const E = ev; bG.scr.set((c, W, H) => {
      txt(c, "Дарааллын граф (ажил · с)", 20, 26, { f: F(24, 800), c: "#e2e8f0" }); txt(c, `такт ${nf(takt(), 1)} с · Σt ${LN.SUM} с`, W - 20, 26, { f: F(20, 700), c: "#94a3b8", a: "right" });
      const pos = LN_T.map((_, i) => { const lv = LN_LV[i], same = LN_T.map((__, j) => j).filter((j) => LN_LV[j] === lv), r = same.indexOf(i); return [70 + lv * ((W - 140) / 6), 80 + (H - 130) * (same.length === 1 ? 0.5 : r / (same.length - 1))]; });
      c.strokeStyle = "#64748b"; c.lineWidth = 3; c.fillStyle = "#64748b";
      LN_P.forEach((ps, i) => ps.forEach((p) => { const [x0, y0] = pos[p], [x1, y1] = pos[i], a = Math.atan2(y1 - y0, x1 - x0), ex = x1 - Math.cos(a) * 40, ey = y1 - Math.sin(a) * 40;
        c.beginPath(); c.moveTo(x0 + Math.cos(a) * 40, y0 + Math.sin(a) * 40); c.lineTo(ex, ey); c.stroke(); c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - 14 * Math.cos(a - 0.4), ey - 14 * Math.sin(a - 0.4)); c.lineTo(ex - 14 * Math.cos(a + 0.4), ey - 14 * Math.sin(a + 0.4)); c.fill(); }));
      LN_T.forEach((t, i) => { const [x, y] = pos[i], s = asg[i]; c.fillStyle = s >= 0 ? LN_PAL[s] : "#334155"; c.beginPath(); c.arc(x, y, 38, 0, TAU); c.fill(); c.strokeStyle = E && E.bad[i] ? "#f87171" : "#e2e8f0"; c.lineWidth = E && E.bad[i] ? 6 : 3; c.stroke();
        txt(c, t[0], x, y - 9, { f: F(26, 800), c: "#fff", a: "center" }); txt(c, `${t[2]} с`, x, y + 15, { f: F(17, 700), c: "#e2e8f0", a: "center" }); if (s >= 0) txt(c, `S${s + 1}`, x + 30, y - 34, { f: F(17, 800), c: LN_PAL[s] }); });
    });
  }
  function ganttReset() {
    gc.fillStyle = "#0b1220"; gc.fillRect(0, 0, gcv.width, gcv.height); txt(gc, "Гантт — станцын төлөв (ээлж)", 16, 22, { f: F(22, 800), c: "#e2e8f0" });
    const n = S ? S.n : 0, tot = S ? S.end : 1; for (let k = 0; k < n; k++) txt(gc, `S${S.map[k] + 1}`, 16, 56 + k * (GH + 8) + GH / 2, { f: F(19, 800), c: LN_PAL[S.map[k]] });
    gc.fillStyle = "#94a3b8"; gc.font = F(16, 700); gc.textAlign = "center"; for (let h = 0; h <= tot / 3600 + 1e-9; h++) { const x = GL + GW * Math.min(1, h * 3600 / tot); gc.fillRect(x, 48, 1, Math.max(1, n) * (GH + 8)); gc.fillText(`${h} ц`, x, 52 + Math.max(1, n) * (GH + 8) + 14); }
    let x = GL; LN_ST.forEach(([nm, col]) => { gc.fillStyle = col; gc.fillRect(x, gcv.height - 26, 18, 14); txt(gc, nm.split(" (")[0], x + 24, gcv.height - 19, { f: F(16, 700), c: "#cbd5e1" }); x += 36 + gc.measureText(nm.split(" (")[0]).width + 10; });
    if (!S) { txt(gc, ev && ev.ok ? "«Ээлж эхлүүлэх» эсвэл «Ээлжийг дуусгах» — DES симуляц" : "Бүх ажлыг дарааллын дагуу станцад хуваарилна", gcv.width / 2, 150, { f: F(22, 700), c: "#94a3b8", a: "center" });
      txt(gc, "станц бүрийн ажиллах / хүлээх / бөглөрөх / эвдрэл төлөв энд зурагдана", gcv.width / 2, 186, { f: F(18, 600), c: "#64748b", a: "center" }); }
    gDirty = 1;
  }
  function paint(k, s, t0, t1) { const x0 = GL + GW * t0 / S.end, x1 = GL + GW * t1 / S.end; if (x1 - x0 < 0.02) return; gc.fillStyle = LN_ST[s][1]; gc.fillRect(x0, 50 + k * (GH + 8), Math.max(0.6, x1 - x0), GH); gDirty = 1; }
  function ganttShow() { if (S) for (let k = 0; k < S.n; k++) paint(k, S.st[k], S.last[k], S.t); if (gDirty) { gDirty = 0; bT.scr.set((c, W, H) => c.drawImage(gcv, 0, 0, W, H)); } }
  /* ---- DOM ---- */
  function renderUI() {
    uiMount(X, `<div style="display:grid;gap:8px"><div data-sum style="display:grid;gap:2px;font-size:12.5px"></div>
      <div style="display:flex;flex-wrap:wrap;gap:4px"><button type="button" class="lab-mini" data-h="rpw">RPW</button><button type="button" class="lab-mini" data-h="lcr">LCR</button><button type="button" class="lab-mini" data-h="mf">MF</button><button type="button" class="lab-mini" data-h="clr">Цэвэрлэх</button></div>
      <div data-tk style="display:grid;gap:2px"></div><div data-des style="display:grid;gap:3px"></div></div>`, bindUI, ust);
    uiKeys = {}; liveUI(true);
  }
  function setHTML(q, html) { const el = ust.box && ust.box.querySelector(q); if (el && uiKeys[q] !== html) { uiKeys[q] = html; el.innerHTML = html; } }
  function liveUI(force) {
    if (!ust.box) return; const E = ev, tk = takt();
    setHTML("[data-sum]", `<div>Такт = ${nf(+P.avail || 450, 0)} мин × 60 / ${+P.dem || 400} ш = <b>${nf(tk, 1)} с</b> · Σt = ${LN.SUM} с · n<sub>min</sub> = ⌈Σt/такт⌉ = <b>${E.nmin}</b></div>
      <div>${esc(LN_HN[how] || how)}: станц n = <b>${E.n}</b>, цикл c = <b style="color:${E.c > tk + 1e-9 ? "#b91c1c" : "#15803d"}">${nf(E.c, 0)} с</b>, үр ашиг E = Σt/(n·c) = <b>${nf(E.E * 100, 1)} %</b> (такт-аар ${nf(E.Et * 100, 1)} %), алдагдал ${nf((1 - E.E) * 100, 1)} %, SI = ${nf(E.SI, 1)} с</div>` +
      (E.un ? `<div style="color:#b45309">⚠ ${E.un} ажил хуваарилагдаагүй</div>` : "") + (E.viol.length ? `<div style="color:#b91c1c">⚠ Дарааллын зөрчил: ${E.viol.map(esc).join("; ")}</div>` : "") + (E.over.length ? `<div style="color:#b45309">⚠ Такт-аас хэтэрсэн станц: ${E.over.join(", ")} — эрэлт хангагдахгүй</div>` : ""));
    if (force) { const so = () => `<option value="-1">—</option>` + Array.from({ length: LN.NS }, (_, k) => `<option value="${k}">S${k + 1}</option>`).join("");
      setHTML("[data-tk]", `<div style="display:flex;gap:4px;font-size:11.5px;color:#64748b"><span style="width:18px"></span><span style="flex:1">Ажил</span><span style="width:34px">t, с</span><span style="width:34px">өмнө</span><span style="width:40px">RPW</span><span style="width:64px">Станц</span></div>` +
        LN_T.map((t, i) => `<div style="display:flex;gap:4px;align-items:center;font-size:12.5px"><b data-tl="${i}" style="width:18px">${t[0]}</b><span style="flex:1">${esc(t[1])}</span><span style="width:34px">${t[2]}</span><span style="width:34px">${t[3] || "—"}</span><span style="width:40px">${LN_W[i]}</span><select data-t="${i}" aria-label="${t[0]} ажлын станц" style="width:64px;height:30px">${so()}</select></div>`).join("")); uiKeys.asg = ""; }
    if (uiKeys.asg !== asg.join()) { uiKeys.asg = asg.join(); ust.box.querySelectorAll("select[data-t]").forEach((el) => { const i = +el.dataset.t; if (+el.value !== asg[i]) el.value = String(asg[i]); const b = ust.box.querySelector(`[data-tl="${i}"]`); if (b) b.style.color = asg[i] >= 0 ? LN_PAL[asg[i]] : "#64748b"; }); }
    if (S) { const st = lnStats(S, E.c);
      setHTML("[data-des]", `<b>Ээлжийн симуляц: ${nf(S.t / 3600, 2)} / ${nf(S.end / 3600, 2)} ц${S.done ? " — дууссан" : ""}</b><div style="font-size:12.5px">Гарц ${S.out} ш (чанартай ${S.good}), ${nf(st.TH * 3600, 1)} ш/ц · WIP ${nf(st.WIP, 2)} ш (макс ${S.wipMax}) · LT = WIP/TH ≈ ${nf(st.LT / 60, 2)} мин · эвдрэл ${S.nFail} · саад станц <b>S${S.map[st.bn] + 1}</b> · OEE ${nf(st.OEE * 100, 1)} %</div>` +
        st.fr.map((a, k) => `<div style="display:flex;align-items:center;gap:6px;font-size:12px"><b style="width:26px;color:${LN_PAL[S.map[k]]}">S${S.map[k] + 1}</b><span style="flex:1;display:flex;height:12px;border-radius:4px;overflow:hidden;background:#e2e8f0">${[1, 2, 0, 3].map((s) => `<span style="width:${(a[s] * 100).toFixed(1)}%;background:${LN_ST[s][1]}" title="${LN_ST[s][0]}"></span>`).join("")}</span><span style="width:44px;text-align:right">${nf(a[1] * 100, 0)} %</span></div>`).join("") +
        `<small class="lab-muted">Ногоон — ажил, улбар шар — хаагдсан, шар — сул, улаан — эвдэрсэн; хувь — ажилласан хугацаа.</small>`); }
    else setHTML("[data-des]", `<small class="lab-muted">«Ээлж эхлүүлэх» — сонгосон хуваарилалтаар 1 ээлжийг (seed-тэй) симуляцлана.</small>`);
  }
  function bindUI(box) {
    box.addEventListener("click", (e) => { const b = e.target.closest("button[data-h]"); if (!b) return; I.onAction(b.dataset.h); X.sync(); });
    box.addEventListener("change", (e) => { const t = e.target; if (t.dataset.t == null) return; const i = +t.dataset.t, v = clamp(Math.round(+t.value), -1, LN.NS - 1); if (!(i >= 0 && i < LN.NT)) return; asg[i] = v; how = "man"; changed(); X.step(1); X.sync(); });
  }
  function changed() { ev = lnEval(Array.from(asg), takt()); S = null; simOn = 0; X.act("sim", { on: false, n: "Ээлж эхлүүлэх" }); setBars(); drawGraph(); liveUI(); ganttReset(); ganttShow(); }
  function setBars() { const tk = takt(); X.plotClear(); X.chartCfg({ x: "Станц (Ямазуми)", y: "Ажлын агуулга, с", lines: [{ y: tk, n: `такт ${nf(tk, 1)} с`, c: "#e11d48" }] }); X.bars(ev.st.map((v, k) => [`S${k + 1}`, v, v > tk + 1e-9 ? "#ef4444" : v > 0 ? LN_PAL[k] : "#cbd5e1"])); }
  function rcp() { return { shift: clamp(+P.avail || 450, 300, 480) * 60, buf: clamp(Math.round(+P.buf || 0), 0, 6), cv: clamp(+P.cv || 0, 0, 0.6), mtbf: clamp(+P.mtbf || 60, 5, 600) * 60, mttr: clamp(+P.mttr || 3, 0.5, 30) * 60, scrap: clamp(+P.scrap || 0, 0, 10) / 100 }; }
  function startSim() { if (!ev.ok) { X.note(ev.un ? "Бүх ажлыг станцад хуваарилна" : "Дарааллын зөрчлийг засна", true); return false; } S = lnMk(ev, rcp(), seed); S.onSt = paint; ganttReset(); return true; }
  function report() {
    const st = lnStats(S, ev.c), tk = takt(), dem = +P.dem || 400, sh = S.end / 3600;
    X.row([LN_HN[how] || how, ev.n, ev.c, +nf(ev.E * 100, 1), +nf(ev.SI, 1), S.good, +nf(S.good / dem * 100, 1), +nf(st.WIP, 2), `S${S.map[st.bn] + 1}`, +nf(st.OEE * 100, 1)]);
    X.result(`<b>Ээлж дууслаа (${nf(sh, 2)} ц).</b> Гарц ${S.out} ш, чанартай ${S.good} ш → эрэлтийн ${nf(S.good / dem * 100, 1)} % (${dem} ш). Онолын дээд гарц = ажлын хугацаа / c = ${nf(S.end / Math.max(1, ev.c), 0)} ш (c = ${ev.c} с, такт ${nf(tk, 1)} с). ` +
      `Дундаж WIP = ${nf(st.WIP, 2)} ш, гарц TH = ${nf(st.TH * 3600, 1)} ш/ц → Литтлийн хууль: LT = WIP/TH = ${nf(st.LT / 60, 2)} мин. Саад станц S${S.map[st.bn] + 1} (ажил ${nf(st.fr[st.bn][1] * 100, 0)} %, эвдрэл ${nf(st.fr[st.bn][3] * 100, 1)} %). ` +
      `<b>OEE = A·P·Q = ${nf(st.A * 100, 1)} % × ${nf(st.P * 100, 1)} % × ${nf(st.Q * 100, 1)} % = ${nf(st.OEE * 100, 1)} %</b>.`);
    X.step(4); if (X.p && lastRow >= 0) X.step(5); lastRow++;
  }
  /* ---- дүрслэл ---- */
  function draw(dt) {
    let u = 0;
    for (let k = 0; k < LN.NS; k++) { const kk = S ? S.map.indexOf(k) : -1, s = kk >= 0 ? S.st[kk] : ev.st[k] > 0 ? 0 : -1;
      andon.set(k, s < 0 ? AG : AC[s]); opB.setColorAt(k, s === 1 ? OC[1] : s === 3 ? OC[3] : s === 2 ? OC[2] : OW);
      _o.position.set(xs(k), s === 1 ? Math.abs(Math.sin(simT * 6 + k)) * 0.05 : 0, -1.35); _o.rotation.set(0, s === 1 ? Math.sin(simT * 4 + k) * 0.25 : 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); opB.setMatrixAt(k, _o.matrix); }
    opB.instanceColor.needsUpdate = true; opB.instanceMatrix.needsUpdate = true;
    if (S) for (let k = 0; k < S.n && u < LN.NU; k++) { const x = xs(S.map[k]);
      if (S.has[k]) { _o.position.set(x, 0.9, -0.3); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); prod.setMatrixAt(u, _o.matrix); prod.setColorAt(u, PCOL[S.map[k]]); u++; }
      for (let b = 0; b < S.buf[k] && u < LN.NU; b++) { _o.position.set(x - 0.55 - b * 0.42, 0.88, 0.5); _o.updateMatrix(); prod.setMatrixAt(u, _o.matrix); prod.setColorAt(u, PCOL[S.map[k - 1] || 0]); u++; } }
    _o.position.set(0, -20, 0); _o.scale.set(0.001, 0.001, 0.001); _o.updateMatrix(); for (let i = u; i < LN.NU; i++) prod.setMatrixAt(i, _o.matrix);
    prod.instanceMatrix.needsUpdate = true; if (prod.instanceColor) prod.instanceColor.needsUpdate = true;
    if (simOn) btex.offset.x -= dt * 0.8;
  }
  let simT = 0;
  const I = {
    title: "Угсралтын шугамын тэнцвэржилт: такт, RPW эвристик, буфер ба MTBF/MTTR-тэй ээлжийн симуляц",
    goal: "Ширээний сэнсний угсралтын 12 ажлыг (дарааллын граф) 8 станцтай конвейерт <b>хуваарилах</b>: эрэлтээс <b>такт</b> хугацааг тооцож, гараар болон <b>RPW / LCR / MF</b> эвристикээр тэнцвэржүүлж, станцын тоо, цикл, <b>тэнцвэрийн үр ашиг</b>, жигд байдлын индексийг харьцуулах; дараа нь буфер, ажлын хугацааны хэлбэлзэл, <b>MTBF/MTTR</b>-тэй эвдрэлийг тооцсон дискрет үйл явдлын симуляцаар ээлжийн гарц, WIP, саад станц, Литтлийн хууль ба <b>OEE</b>-г шинжлэх.",
    kit: ["8 станцтай угсралтын конвейер, станц бүрд ажилчин ба andon гэрэл", "Дарааллын граф ба Гантт диаграммын самбар", "Ажлын хугацааны хэмжилт (стандарт хугацаа)", "Ээлжийн симуляцийн загвар (seed-тэй)"],
    theory: "<p><b>Такт</b> = ажлын хугацаа / эрэлт; станцын доод тоо n<sub>min</sub> = ⌈Σt / такт⌉. Хуваарилалтын <b>цикл</b> c = max станцын ачаалал (c ≤ такт байх ёстой). Тэнцвэрийн үр ашиг E = Σt/(n·c), тэнцвэрийн алдагдал d = 1 − E, жигд байдлын индекс SI = √Σ(c − S<sub>k</sub>)².</p>" +
      "<p><b>RPW</b> (Helgeson–Birnie): байрлалын жин = ажлын хугацаа + бүх дараагийн ажлуудын хугацааны нийлбэр; жингийн буурах дарааллаар, дарааллын нөхцөл ба такт-д багтвал одоогийн станцад өгнө. <b>LCR</b> — хамгийн урт ажил эхэлж, <b>MF</b> — хамгийн олон дагагчтай ажил эхэлж.</p>" +
      "<p><b>Дискрет үйл явдлын симуляц:</b> үйл явдал (ажил дуусах, эвдрэх, засагдах)-ын овоолго; ажлын хугацаа лог-хэвийн (CV), эвдрэлийн хоорондох хугацаа ~ Exp(MTBF), засварын хугацаа ~ Exp(MTTR); буфер дүүрвэл станц <b>хаагдана</b> (BAS), хоосон бол <b>сул</b> зогсоно. Хүртээмж A = MTBF/(MTBF + MTTR).</p>" +
      "<p><b>Литтлийн хууль:</b> WIP = TH × LT. <b>OEE</b> = A·P·Q = (чанартай гарц × c) / ажлын хугацаа. Буфер нь эвдрэл, хэлбэлзлийн нөлөөг шингээж гарцыг нэмэх боловч WIP ба LT-г өсгөнө.</p>",
    safety: "Угсралтын шугамын андон утсыг татахад шугам зогсоно — эвдрэлийг засах үед LOTO; ажилчны ачаалал (такт) эргономикийн хязгаараас (давтамжит хөдөлгөөн, өргөлт) хэтрэхгүй; конвейерийн хавчих цэгт хамгаалалт; цахилгааны шалгалтын станцад тусгаарлагдсан хэрэгсэл.",
    steps: ["Эрэлт ба ажлын цагаас такт хугацааг тооцоолно", "Ажлуудыг станцуудад гараар хуваарилж дарааллын нөхцлийг шалгана", "RPW (LCR, MF) эвристикээр хуваарилж үр ашиг, алдагдлыг харьцуулна", "Буфер, MTBF/MTTR, хэлбэлзлийг тохируулж ээлжийг симуляцлана", "Гарц, WIP, саад станц, Литтлийн хууль, OEE-г шинжилнэ", "Буфер ба тэнцвэржилтийн нөлөөг 2-оос дээш туршилтаар харьцуулна"],
    params: [
      { k: "dem", n: "Эрэлт (ээлжинд)", u: "ш", min: 200, max: 600, step: 10, v: 400 },
      { k: "avail", n: "Ээлжийн ажлын хугацаа", u: "мин", min: 360, max: 480, step: 10, v: 450 },
      { k: "buf", n: "Буферийн багтаамж (станц хооронд)", u: "ш", min: 0, max: 6, step: 1, v: 1 },
      { k: "cv", n: "Ажлын хугацааны хэлбэлзэл CV", min: 0, max: 0.5, step: 0.05, v: 0.15 },
      { k: "mtbf", n: "MTBF (станц бүр)", u: "мин", min: 10, max: 240, step: 5, v: 60 },
      { k: "mttr", n: "MTTR", u: "мин", min: 0.5, max: 15, step: 0.5, v: 3 },
      { k: "scrap", n: "Гологдлын хувь", u: "%", min: 0, max: 5, step: 0.5, v: 1 },
      { k: "ts", n: "Симуляцийн хурд", opts: [[60, "×60"], [120, "×120"], [300, "×300"], [600, "×600"]], v: 120 },
    ],
    actions: [{ k: "rpw", n: "RPW хуваарилалт", icon: "shuffle", pri: true }, { k: "lcr", n: "LCR", icon: "shuffle" }, { k: "mf", n: "MF", icon: "shuffle" }, { k: "clr", n: "Хуваарилалт цэвэрлэх", icon: "x" },
      { k: "sim", n: "Ээлж эхлүүлэх", icon: "play" }, { k: "fin", n: "Ээлжийг дуусгах", icon: "timer" }, { k: "seed", n: "Шинэ seed", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Станц (Ямазуми)", y: "Ажлын агуулга, с" },
    cols: ["Арга", "Станц n", "Цикл c, с", "Үр ашиг E, %", "SI, с", "Чанартай гарц, ш", "Эрэлт хангасан, %", "WIP, ш", "Саад станц", "OEE, %"],
    view: { pos: [0, 8.8, 12.4], target: [0, 2.0, -0.8] },
    reset() { asg = new Int8Array([0, 0, 1, 2, 3, 3, 4, 4, 5, 6, 6, 7]); how = "man"; seed = newSeed(); lastRow = -1; ev = lnEval(Array.from(asg), takt()); renderUI(); changed(); X.result(null); },
    onParam(k) {
      if (k === "dem" || k === "avail") { X.step(0); changed(); return; }
      if (k !== "ts" && S) { S = null; simOn = 0; X.act("sim", { on: false, n: "Ээлж эхлүүлэх" }); ganttReset(); ganttShow(); liveUI(); X.note("Симуляцийн нөхцөл өөрчлөгдөв — ээлжийг дахин эхлүүлнэ"); }
    },
    onAction(k) {
      if (k === "rpw" || k === "lcr" || k === "mf") { const out = new Int8Array(LN.NT), tk = takt(); if (!lnHeur(k, tk, out)) { X.note(`${LN_HN[k]}: такт ${nf(tk, 1)} с-д ${LN.NS} станцаар хуваарилах боломжгүй (хамгийн урт ажил 45 с эсвэл станц хүрэлцэхгүй)`, true); return; } asg = out; how = k; changed(); X.step(2); X.note(`${LN_HN[k]}: ${ev.n} станц, c = ${ev.c} с, E = ${nf(ev.E * 100, 1)} %`); return; }
      if (k === "clr") { asg.fill(-1); how = "man"; changed(); X.step(1); return; }
      if (k === "seed") { seed = newSeed(); if (S) { S = null; simOn = 0; X.act("sim", { on: false, n: "Ээлж эхлүүлэх" }); } ganttReset(); ganttShow(); liveUI(); X.note(`Шинэ seed: ${seed}`); return; }
      if (k === "sim") { if (simOn) { simOn = 0; X.act("sim", { on: false, n: "Үргэлжлүүлэх" }); return; } if (!S || S.done) { if (!startSim()) return; } simOn = 1; X.step(3); X.act("sim", { on: true, n: "Түр зогсоох" }); return; }
      if (k === "fin") { if (!S || S.done) { if (!startSim()) return; } lnRun(S, S.end); simOn = 0; X.act("sim", { on: false, n: "Ээлж эхлүүлэх" }); ganttShow(); report(); liveUI(); X.step(3); return; }
      if (k === "rec") { if (!S) { X.row([LN_HN[how] || how, ev.n, ev.c, +nf(ev.E * 100, 1), +nf(ev.SI, 1), "—", "—", "—", "—", "—"]); return; } const st = lnStats(S, ev.c); X.row([LN_HN[how] || how, ev.n, ev.c, +nf(ev.E * 100, 1), +nf(ev.SI, 1), S.good, +nf(S.good / (+P.dem || 400) * 100, 1), +nf(st.WIP, 2), `S${S.map[st.bn] + 1}`, +nf(st.OEE * 100, 1)]); }
    },
    tick(dt) {
      simT += dt; if (!ev) return;
      if (S && simOn && !S.done) { lnRun(S, S.t + Math.min(0.05, dt) * (+P.ts || 120)); if (S.done) { simOn = 0; X.act("sim", { on: false, n: "Ээлж эхлүүлэх" }); ganttShow(); report(); } }
      draw(dt);
      if (g4(dt)) { ganttShow(); if (S) setL(lblS, `${nf(S.t / 3600, 2)} ц · гарц ${S.out} ш · WIP ${S.started - S.out} ш`); else setL(lblS, `такт ${nf(takt(), 1)} с · c ${ev.c} с · E ${nf(ev.E * 100, 1)} %`); }
      if (g2(dt)) { liveUI(); for (let k = 0; k < LN.NS; k++) setL(lbl[k], ev.st[k] > 0 ? `S${k + 1} · ${ev.st[k]} с` : `S${k + 1}`); }
    },
    read() {
      const r = [["Такт", nf(takt(), 1), "с"], ["Хуваарилалт", LN_HN[how] || how], ["Станцын тоо n (доод ⌈Σt/такт⌉)", `${ev.n} (${ev.nmin})`], ["Цикл c", String(ev.c), "с"], ["Тэнцвэрийн үр ашиг E", nf(ev.E * 100, 1), "%"], ["Жигд байдлын индекс SI", nf(ev.SI, 1), "с"]];
      if (S) { const st = lnStats(S, ev.c); r.push(["Симуляцийн хугацаа", nf(S.t / 3600, 2), "ц"], ["Гарц / чанартай", `${S.out} / ${S.good}`, "ш"], ["Гарцын хурд TH", nf(st.TH * 3600, 1), "ш/ц"], ["Дундаж WIP", nf(st.WIP, 2), "ш"], ["LT = WIP/TH", nf(st.LT / 60, 2), "мин"], ["Саад станц", `S${S.map[st.bn] + 1}`], ["OEE", nf(st.OEE * 100, 1), "%"]); }
      return r;
    },
    busy: () => !!simOn,
    snap: () => ({ asg: Array.from(asg), how, seed, t: S ? S.t : 0, run: S ? 1 : 0 }),
    load(s) {
      if (!s || !Array.isArray(s.asg) || s.asg.length !== LN.NT) return;
      asg = Int8Array.from(s.asg.map((v) => clamp(Math.round(fin(+v, -1)), -1, LN.NS - 1))); how = LN_HN[s.how] ? s.how : "man"; seed = (+s.seed >>> 0) || seed; changed();
      if (s.run && ev.ok && startSim()) { lnRun(S, clamp(fin(+s.t), 0, S.end)); ganttShow(); liveUI(); }
    },
    dispose() { btex.dispose(); },
  };
  ev = lnEval(Array.from(asg), takt());
  return I;
};

/* ======================= fault — автомат станцын гэмтэл хайх: 24 В DC хэлхээ (MNA), мультиметр, 4–20 мА ======================= */
// Зангилаа: 0 — M (0 В, газардуулга), 1 L+, 2 F1 (мэдрэгчийн тэжээл), 3 F2 (DO 1L+), 4 F3 (K1:13), 5 F4 (хүрээний +), 6 X1:3 (B1 гаралт), 7 I0.0, 8 X1:5 (B2), 9 I0.1,
// 10 Q0.0, 11 K1:A1, 12 K1:A2, 13 K1:14, 14 Y1+, 15 Y1−, 16 X1:10 (PT1−), 17 AI0+, 18 PT1+.
const FT = { N: 18, NE: 28, PI: 0.05, Vs: 24, fuse: [2, 1, 2, 0.5], p: 6 };
const FT_E = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 0], [2, 6], [6, 0], [6, 7], [7, 0], [2, 0], [2, 8], [8, 0], [8, 9], [9, 0], [3, 10], [10, 0], [10, 11], [11, 12], [12, 0], [4, 13], [13, 14], [14, 15], [15, 0], [5, 18], [18, 16], [16, 17], [17, 0], [1, 0]];
const FT_TP = [["M — G1 0 В", 0, [0.35, 3.55, -2.15]], ["G1 +24 В", 1, [0.85, 3.55, -2.15]], ["F1 гаралт", 2, [1.7, 3.35, -2.15]], ["F2 гаралт", 3, [2.15, 3.35, -2.15]], ["F3 гаралт", 4, [2.6, 3.35, -2.15]], ["F4 гаралт", 5, [3.05, 3.35, -2.15]],
  ["X1:3 — B1 гаралт", 6, [1.3, 0.78, -2.15]], ["I0.0 — PLC оролт", 7, [1.9, 1.95, -2.15]], ["X1:5 — B2 гаралт", 8, [2.1, 0.78, -2.15]], ["I0.1 — PLC оролт", 9, [2.33, 1.95, -2.15]], ["Q0.0 — PLC гаралт", 10, [2.95, 1.95, -2.15]],
  ["K1:A1 — ороомог +", 11, [4.05, 4.15, -2.15]], ["K1:A2 — ороомог −", 12, [4.05, 3.35, -2.15]], ["K1:14 — контакт", 13, [4.5, 3.35, -2.15]], ["Y1+ — хавхлага", 14, [-2.55, 1.05, 1.55]], ["Y1− — хавхлага", 15, [-2.05, 1.05, 1.55]],
  ["X1:10 — PT1 (−)", 16, [4.1, 0.78, -2.15]], ["AI0+ — PLC аналог", 17, [3.85, 1.95, -2.15]]];
const tpI = (v) => clamp(v | 0, 0, FT_TP.length - 1); // щупын цэгийн индекс (хамтрагчийн/хуучин snap-аас мужаас гарсан утгыг хязгаарлана)
const FT_F = { f1: ["F1 гал хамгаалагч тасарсан (мэдрэгчийн тэжээл)", "F1"], f2: ["F2 гал хамгаалагч тасарсан (DO тэжээл)", "F2"], w3: ["X1:3 → I0.0 утас тасарсан", "X1:3"], t8: ["X1:8 клемм сул (≈ 800 Ω)", "X1:8"],
  kco: ["K1 релений ороомог тасарсан", "K1"], ksh: ["K1 ороомог богино холбогдсон → F2 тасална", "K1"], y1o: ["Y1 хавхлагын ороомог тасарсан", "Y1"], b1d: ["B1 мэдрэгч гэмтсэн (гаралт идэвхждэггүй)", "B1"],
  pth: ["PT1 дамжуулагч гэмтсэн — NE43 өндөр (21.5 мА)", "PT1"], lpo: ["4–20 мА хүрээний утас тасарсан (X1:10)", "X1:10"] };
const FT_FK = Object.keys(FT_F);
const FT_CAL = { s4: 4, s12: 12, s20: 20, s35: 3.5 }; // калибраторын тэжээх гүйдэл, мА
const FT_REP = [["F1", "F1 гал хамгаалагч", 2], ["F2", "F2 гал хамгаалагч", 2], ["F3", "F3 гал хамгаалагч", 2], ["F4", "F4 гал хамгаалагч", 2], ["B1", "B1 индуктив мэдрэгч", 6], ["B2", "B2 геркон мэдрэгч", 6], ["K1", "K1 реле", 4], ["Y1", "Y1 соленоид ороомог", 6],
  ["PT1", "PT1 даралтын дамжуулагч", 8], ["X1:3", "X1:3 → I0.0 утас", 5], ["X1:7", "X1:7 → K1:A1 утас", 5], ["X1:8", "X1:8 клемм чангалах", 2], ["X1:10", "X1:10 хүрээний утас", 5], ["G1", "G1 тэжээлийн блок", 10]];
function ftMk(seed, lvl) {
  const r = rng(seed), f = {}, ks = shuffle(FT_FK.slice(), r); let n = 0;
  for (const k of ks) { if (n >= lvl) break; if ((k === "ksh" && (f.kco || f.f2)) || ((k === "kco" || k === "f2") && f.ksh) || (k === "pth" && f.lpo) || (k === "lpo" && f.pth)) continue; f[k] = 1; n++; }
  const S = { seed, f, fix: {}, fuse: [f.f1 ? 0 : 1, f.f2 ? 0 : 1, 1, 1], pwr: 1, V: new Float64Array(FT.N + 1), R: new Float64Array(FT.NE), G: new Float64Array(FT.N * FT.N), I: new Float64Array(FT.N),
    q0: 0, k1: 0, y1: 0, i0: 0, i1: 0, ma: 0, cyl: 0, part: 1, partT: 0, nCyc: 0, ovT: new Float64Array(4), t: 0, cal: "off", steps: 0, wrong: 0, safe: 0, tests: 0, min: 1, hints: 0, log: [], solved: 0 };
  ftLogic(S, 0); return S;
}
const ftF = (S, k) => !!S.f[k] && !S.fix[k];
// элементийн эсэргүүцэл: төлөв ба гэмтлээс
function ftSetR(S, ohm) {
  const R = S.R, on = S.pwr && !ohm, OPEN = 1e9;
  R[0] = S.fuse[0] ? 0.05 : OPEN; R[1] = S.fuse[1] ? 0.05 : OPEN; R[2] = S.fuse[2] ? 0.05 : OPEN; R[3] = S.fuse[3] ? 0.1 : OPEN;
  R[4] = 2400; R[5] = on && S.part && !ftF(S, "b1d") && S.V[2] > 15 ? 1 : OPEN; R[6] = 1e5; R[7] = ftF(S, "w3") ? OPEN : 0.2; R[8] = 4700;
  R[9] = 2400; R[10] = on && S.cyl >= 0.98 && S.V[2] > 15 ? 1 : OPEN; R[11] = 1e5; R[12] = 0.2; R[13] = 4700;
  R[14] = on && S.q0 ? 0.2 : OPEN; R[15] = 1e5; R[16] = 0.2; R[17] = ftF(S, "kco") ? OPEN : ftF(S, "ksh") ? 2 : 600; R[18] = 0.1;
  R[19] = on && S.k1 ? 0.05 : OPEN; R[20] = ftF(S, "t8") ? 800 : 0.2; R[21] = ftF(S, "y1o") ? OPEN : 120; R[22] = 0.1;
  R[23] = 1; R[24] = S.cal !== "off" && S.cal !== "meas" ? OPEN : 1e7; R[25] = ftF(S, "lpo") ? OPEN : 1; R[26] = 250; R[27] = on ? FT.PI : 1e4;
}
// MNA: G·V = I (зангилаа 1…N), Гауссын арга; inj — [a, b, I] туршилтын гүйдэл (Ω хэмжилт)
function ftSolve(S, ohm, ia, ib) {
  const G = S.G, I = S.I, N = FT.N, R = S.R; G.fill(0); I.fill(0);
  for (let e = 0; e < FT.NE; e++) { const a = FT_E[e][0] - 1, b = FT_E[e][1] - 1, g = 1 / R[e]; if (a >= 0) G[a * N + a] += g; if (b >= 0) G[b * N + b] += g; if (a >= 0 && b >= 0) { G[a * N + b] -= g; G[b * N + a] -= g; } }
  for (let i = 0; i < N; i++) G[i * N + i] += 1e-9;
  if (!ohm) { if (S.pwr) I[0] += FT.Vs / FT.PI;
    const ipt = ftPT(S); I[17] -= ipt; I[15] += ipt; // PT1: 18 → 16 гүйдлийн эх үүсвэр (хүрээ бүрэн үед)
    const ic = FT_CAL[S.cal]; if (ic && S.pwr) I[16] += ic / 1000; }
  else { if (ia > 0) I[ia - 1] += 1e-3; if (ib > 0) I[ib - 1] -= 1e-3; }
  for (let k = 0; k < N; k++) { let m = k, mv = Math.abs(G[k * N + k]); for (let r = k + 1; r < N; r++) { const v = Math.abs(G[r * N + k]); if (v > mv) { mv = v; m = r; } }
    if (m !== k) { for (let c = 0; c < N; c++) { const t = G[k * N + c]; G[k * N + c] = G[m * N + c]; G[m * N + c] = t; } const t = I[k]; I[k] = I[m]; I[m] = t; }
    const pv = G[k * N + k] || 1e-18; for (let r = k + 1; r < N; r++) { const f = G[r * N + k] / pv; if (!f) continue; for (let c = k; c < N; c++) G[r * N + c] -= f * G[k * N + c]; I[r] -= f * I[k]; } }
  for (let k = N - 1; k >= 0; k--) { let s = I[k]; for (let c = k + 1; c < N; c++) s -= G[k * N + c] * S.V[c + 1]; S.V[k + 1] = fin(s / (G[k * N + k] || 1e-18)); }
  S.V[0] = 0;
}
// PT1 гаралт (А): хүрээ бүрэн, тэжээл хүрэлцэхүйц үед 4 + 16·p/10 мА; гэмтэлд NE43 21.5 мА
function ftPT(S) { if (!S.pwr || !S.fuse[3] || ftF(S, "lpo") || (S.cal !== "off" && S.cal !== "meas")) return 0; return (ftF(S, "pth") ? 21.5 : 4 + 16 * FT.p / 10) / 1000; }
// нэг логик алхам: хэлхээ ↔ PLC ↔ механизм (тогтвортой болтол 4 давталт)
function ftLogic(S, dt) {
  S.t += dt;
  for (let it = 0; it < 4; it++) {
    ftSetR(S, false); ftSolve(S, false);
    const V = S.V; S.i0 = S.pwr && V[7] >= 15 ? 1 : 0; S.i1 = S.pwr && V[9] >= 15 ? 1 : 0; S.ma = V[17] / 250 * 1000;
    S.aiF = S.ma < 3.6 || S.ma > 21 ? 1 : 0; const pOk = !S.aiF && S.ma >= 10.4;
    const q = S.pwr && S.i0 && pOk && !S.i1 ? 1 : 0, k1 = S.pwr && V[11] - V[12] >= 16.8 && S.R[17] < 1e6 ? 1 : 0;
    if (q === S.q0 && k1 === S.k1) break; S.q0 = q; S.k1 = k1;
  }
  const V = S.V; S.y1 = S.pwr && V[14] - V[15] >= 19 && S.R[21] < 1e6 ? 1 : 0;
  for (let i = 0; i < 4; i++) { const a = FT_E[i][0], b = FT_E[i][1], cur = Math.abs(V[a] - V[b]) / S.R[i]; // гал хамгаалагчийн хэт гүйдэл (энгийн I²t)
    if (S.fuse[i] && cur > FT.fuse[i]) { S.ovT[i] += dt * (cur / FT.fuse[i]) ** 2; if (S.ovT[i] > 0.05) { S.fuse[i] = 0; S.ovT[i] = 0; S.blown = (S.blown || 0) + 1; S.msg = `F${i + 1} тасарлаа (${nf(cur, 1)} А > ${FT.fuse[i]} А)`; } } else S.ovT[i] = 0; }
  if (dt > 0) {
    S.cyl = clamp(S.cyl + (S.y1 ? dt / 0.5 : -dt / 0.4), 0, 1);
    if (S.part && S.cyl >= 0.98) { S.part = 0; S.partT = 1.5; S.nCyc++; }
    if (!S.part && S.cyl < 0.05) { S.partT -= dt; if (S.partT <= 0) S.part = 1; }
  }
}
// хэмжилт: V — V(улаан) − V(хар); Ω — тэжээлгүй үед 1 мА туршилтын гүйдлээр
function ftMeas(S, mode, a, b) {
  if (mode === "R") { if (S.pwr) return { v: NaN, s: "ERR", bad: "Ω горимоор хүчдэлтэй хэлхээнд хэмжив — багаж гэмтэх/буруу заалт (тэжээлийг таслах ёстой)" };
    if (a === b) return { v: 0, s: "0.0 Ω" }; ftSetR(S, true); ftSolve(S, true, a, b); const r = (S.V[a] - S.V[b]) / 1e-3; ftLogic(S, 0);
    return { v: r, s: r > 2e7 ? "OL" : r >= 1e6 ? nf(r / 1e6, 2) + " MΩ" : r >= 1e3 ? nf(r / 1e3, 2) + " kΩ" : nf(r, r < 10 ? 2 : 1) + " Ω" }; }
  const v = S.V[a] - S.V[b]; return { v, s: `${v >= 0 ? " " : ""}${v.toFixed(2)} V` };
}
// туршилтын ажиллуулалт: 6 с-д дор хаяж 1 мөчлөг
function ftTest(S) { const c = S.nCyc; for (let i = 0; i < 120; i++) ftLogic(S, 0.05); return S.nCyc > c; }

M.fault = (X) => {
  const P = X.p, ust = { box: null };
  let S = null, seed = newSeed(), hist = [], uiKeys = {}, mKey = "", last = null, lastBl = 0, dmS = "";
  const g10 = gate(10), g4 = gate(4);
  /* ---- шүүгээ ---- */
  X.tag(X.add(X.box(7.6, 4.9, 0.12, "#e5e7eb", { r: 0.7 }), 3.1, 0.15, -2.82), "Удирдлагын шүүгээний монтажны хавтан");
  inst(X, UBOX(), X.mat("#9ca3af", { m: 0.7, r: 0.3 }), [[3.1, 3.05, -2.72, 7.2, 0.12, 0.05], [3.1, 1.75, -2.72, 7.2, 0.12, 0.05], [3.1, 0.45, -2.72, 7.2, 0.12, 0.05]]);
  inst(X, UBOX(), X.mat("#6b7280", { r: 0.6 }), [[3.1, 2.65, -2.68, 7.2, 0.3, 0.2], [3.1, 1.25, -2.68, 7.2, 0.3, 0.2]]);
  X.tag(X.add(X.box(1.3, 1.25, 0.6, "#cbd5e1", { r: 0.5 }), 0.6, 3.05, -2.45), "G1 — 24 В DC тэжээлийн блок (5 А)");
  const fz = inst(X, UBOX(), X.mat("#1f2937"), [1.7, 2.15, 2.6, 3.05].map((x) => [x, 3.05, -2.5, 0.36, 1.05, 0.5])); X.tag(fz, "F1 (2 А), F2 (1 А), F3 (2 А), F4 (0.5 А) — тасарсныг заах LED-тэй гал хамгаалагчийн клемм");
  X.tag(X.add(X.box(0.8, 1.3, 0.6, "#334155"), 4.25, 3.05, -2.45), "K1 — завсрын реле 24 В DC (ороомог 600 Ω, LED)");
  X.tag(X.add(X.box(1.5, 1.1, 0.65, "#0f766e", { r: 0.5 }), 0.65, 1.75, -2.45), "PLC CPU");
  const mods = [[2.1, "DI 8×24 В DC (I0.0…I0.7), type 1: ON ≥ 15 В"], [2.95, "DO 8×24 В DC 0.5 А (Q0.0…)"], [3.85, "AI 4–20 мА (250 Ω), NAMUR NE43"]];
  mods.forEach(([x, nm]) => X.tag(X.add(X.box(0.78, 1.1, 0.6, "#115e59", { r: 0.5 }), x, 1.75, -2.45), nm));
  X.tag(inst(X, UBOX(), X.mat("#9ca3af", { r: 0.5 }), Array.from({ length: 12 }, (_, i) => [0.5 + i * 0.4, 0.45, -2.55, 0.32, 0.62, 0.35])), "X1 — клеммийн мөр (X1:3 B1, X1:5 B2, X1:7 K1, X1:8 Y1, X1:10 PT1)");
  const qsw = X.cyl(0.32, 0.32, 0.14, own(X, "#facc15", { r: 0.4 })); qsw.rotation.x = Math.PI / 2; X.add(qsw, 6.3, 3.6, -2.68); const qh = X.box(0.5, 0.12, 0.1, own(X, "#dc2626", { r: 0.4 })); X.add(qh, 6.3, 3.55, -2.58);
  X.tag(qsw, "Q1 — үндсэн таслуур (LOTO) — дарж тэжээлийг таслах/залгах", () => I.onAction("pwr")); X.tag(qh, "Q1 бариул", () => I.onAction("pwr"));
  /* ---- станц: мэдрэгч, цилиндр, хавхлага, даралтын дамжуулагч ---- */
  X.add(X.box(6.0, 0.12, 2.6, "#94a3b8", { m: 0.3 }), -4.6, 0, 0.6);
  const part = X.box(0.55, 0.5, 0.55, own(X, "#2563eb", { r: 0.4, m: 0.3 })); X.add(part, -5.0, 0.12, 0.6); X.tag(part, "Эд анги (B1 мэдрэнэ)");
  const b1 = X.cyl(0.11, 0.11, 0.7, "#475569", { m: 0.6 }); b1.rotation.x = -Math.PI / 2; X.add(b1, -5.0, 0.4, 1.62); X.tag(b1, "B1 — индуктив мэдрэгч PNP (LED)");
  const cylB = X.cyl(0.18, 0.18, 1.6, "#cbd5e1", { m: 0.7, r: 0.3 }); cylB.rotation.z = Math.PI / 2; X.add(cylB, -2.6, 0.37, 0.6); X.tag(cylB, "Пневмат цилиндр, B2 — геркон (төгсгөлийн байрлал)");
  const rod = X.cyl(0.06, 0.06, 1.4, "#e5e7eb", { m: 0.9, r: 0.2 }); rod.rotation.z = Math.PI / 2; X.add(rod, -2.85, 0.37, 0.6); const pad = X.box(0.12, 0.4, 0.4, "#64748b"); X.add(pad, -4.31, 0.17, 0.6);
  X.tag(X.add(X.box(0.8, 0.5, 0.45, "#1e293b"), -2.3, 0.12, 1.55), "Y1 — 5/2 соленоид хавхлага (24 В, 120 Ω), залгуурт LED");
  const pt = X.cyl(0.14, 0.14, 0.6, "#e2e8f0", { m: 0.5 }); X.add(pt, -1.6, 0.5, 1.6); X.tag(pt, "PT1 — даралтын дамжуулагч 0–10 бар → 4–20 мА (2 утастай)");
  const ptS = X.screen(0.34, 0.2, { px: 128, bg: "#0b1a12" }); X.add(ptS.mesh, -1.6, 1.25, 1.75);
  X.g.add(X.tube([[-2.6, 0.62, 1.55], [-2.7, 0.8, 1.0], [-2.4, 0.6, 0.7]], 0.03, "#60a5fa"));
  X.g.add(X.tube([[-1.6, 0.5, 1.6], [-1.6, 0.25, 1.9], [-2.3, 0.3, 1.9], [-2.3, 0.4, 1.8]], 0.035, "#60a5fa"));
  X.wire([-2.2, 0.6, 1.5], [0.9, 0.5, -2.4], "#1f2937", { sag: 0.25, r: 0.04 }); X.wire([-4.9, 0.5, 1.4], [0.5, 0.45, -2.4], "#1f2937", { sag: 0.3, r: 0.035 });
  /* ---- LED-үүд: 0–7 DI, 8–15 DO, 16 AI SF, 17 B1, 18 B2, 19 K1, 20 Y1, 21–24 F1–F4, 25 G1 DC OK, 26 Q1 ---- */
  const LP = []; for (let i = 0; i < 8; i++) LP.push([1.86 + (i % 2) * 0.24, 2.55 - Math.floor(i / 2) * 0.12, -2.14, 0.045]); for (let i = 0; i < 8; i++) LP.push([2.71 + (i % 2) * 0.24, 2.55 - Math.floor(i / 2) * 0.12, -2.14, 0.045]);
  LP.push([3.85, 2.55, -2.14, 0.05], [-5.0, 0.4, 1.66, 0.06], [-4.0, 0.58, 0.8, 0.05], [4.5, 4.2, -2.14, 0.06], [-2.55, 0.66, 1.78, 0.06]); [1.7, 2.15, 2.6, 3.05].forEach((x) => LP.push([x, 4.0, -2.24, 0.06])); LP.push([0.2, 4.15, -2.14, 0.06], [6.3, 4.15, -2.6, 0.08]);
  const led = ledBank(X, LP), LG = X.col("#22c55e"), LR = X.col("#ef4444"), LY = X.col("#facc15");
  /* ---- хэмжих цэгүүд (TP), мультиметр, калибратор ---- */
  const tpM = FT_TP.map(([nm, , p], i) => { const t = X.text(String(i), { w: 0.42, size: 54, bg: "#fde047", color: "#111827" }); X.add(t, p[0], p[1], p[2] + 0.1); X.tag(t, `TP${i}: ${nm} — дарж улаан щупыг тавина`, () => setProbe("red", i)); return t; });
  const dmm = new T.Group(); X.add(dmm, 1.6, 0, 2.3); dmm.rotation.y = -0.15; dmm.add(X.rbox(1.5, 0.3, 2.2, 0.1, "#f59e0b", { r: 0.6 })); const dS = X.screen(1.1, 0.55, { px: 320, bg: "#c7d2b8", fg: "#111827" }); dS.mesh.rotation.x = -Math.PI / 2; dS.mesh.position.set(0, 0.31, -0.45); dmm.add(dS.mesh);
  const dial = X.cyl(0.32, 0.32, 0.06, "#1f2937"); dial.position.set(0, 0.3, 0.35); dmm.add(dial); X.tag(dmm.children[0], "Мультиметр (CAT III): V DC / Ω — улаан ба хар щуп");
  const cal = new T.Group(); X.add(cal, 4.4, 0, 2.3); cal.rotation.y = -0.3; cal.add(X.rbox(1.3, 0.3, 1.9, 0.1, "#0ea5e9", { r: 0.6 })); const cS = X.screen(0.95, 0.5, { px: 320, bg: "#0b1a2a", fg: "#7dd3fc" }); cS.mesh.rotation.x = -Math.PI / 2; cS.mesh.position.set(0, 0.31, -0.35); cal.add(cS.mesh); X.tag(cal.children[0], "4–20 мА калибратор: хүрээний гүйдэл хэмжих / AI оролтыг тэжээх");
  const lead = (hex) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(24 * 3), 3)); const l = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), toneMapped: false })); l.frustumCulled = false; X.g.add(l); return l; };
  const leadR = lead("#ef4444"), leadB = lead("#111827");
  function setLead(l, i, ox) { const a = l.geometry.attributes.position.array, s = [1.6 + ox, 0.35, 2.0], e = FT_TP[i][2]; for (let k = 0; k < 24; k++) { const u = k / 23; a[k * 3] = lerp(s[0], e[0], u); a[k * 3 + 1] = lerp(s[1], e[1], u) + Math.sin(u * Math.PI) * 0.9; a[k * 3 + 2] = lerp(s[2], e[2] + 0.12, u); } l.geometry.attributes.position.needsUpdate = true; }
  /* ---- схемийн самбар ---- */
  const sch = board(X, 5.6, 3.0, { y: 1.5, px: 1024, bg: "#f8fafc", frame: "#475569" }); X.add(sch.g, -4.4, 0, -2.4); X.tag(sch.scr.mesh, "Цахилгааны схем: шар дугуй — хэмжих цэг (TP)");
  function drawSch() {
    const red = tpI(P.red), blk = tpI(P.blk);
    sch.scr.set((c, W, H) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); txt(c, "Схем: станц S1 — 24 В DC, PLC, 4–20 мА", 18, 26, { f: F(24, 800) }); c.strokeStyle = "#0f172a"; c.lineWidth = 3;
      const y0 = 80, yM = H - 40, xL = 60, rungs = [[2, "F1", "B1 → X1:3 → I0.0 (4.7 kΩ)", [6, 7]], [2, "F1", "B2 → X1:5 → I0.1", [8, 9]], [3, "F2", "Q0.0 → X1:7 → K1:A1 (600 Ω) A2", [10, 11, 12]], [4, "F3", "K1:13-14 → X1:8 → Y1 (120 Ω)", [13, 14, 15]], [5, "F4", "PT1 (4–20 мА) → X1:10 → AI0 (250 Ω)", [16, 17]]];
      c.beginPath(); c.moveTo(xL, y0); c.lineTo(xL, yM - 40); c.moveTo(W - 50, y0); c.lineTo(W - 50, yM); c.stroke(); txt(c, "+24 В (G1)", xL - 10, y0 - 22, { f: F(18, 800), c: "#b91c1c" }); txt(c, "0 В (M)", W - 50, y0 - 22, { f: F(18, 800), c: "#1d4ed8", a: "center" });
      const dot = (x, y, i) => { c.fillStyle = i === red ? "#ef4444" : i === blk ? "#111827" : "#fde047"; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.stroke(); txt(c, String(i), x, y + 1, { f: F(17, 800), c: i === red || i === blk ? "#fff" : "#111827", a: "center" }); c.lineWidth = 3; c.strokeStyle = "#0f172a"; };
      rungs.forEach(([n, fu, label, tps], j) => { const y = y0 + 30 + j * ((yM - y0 - 60) / 5); c.beginPath(); c.moveTo(xL, y); c.lineTo(W - 50, y); c.stroke(); c.fillStyle = "#fff"; c.fillRect(xL + 40, y - 12, 60, 24); c.strokeRect(xL + 40, y - 12, 60, 24); txt(c, fu, xL + 70, y, { f: F(16, 800), a: "center" });
        txt(c, label, xL + 150, y - 22, { f: F(18, 700), c: "#334155" }); dot(xL + 125, y, [0, 0, 2, 3, 4, 5][n]); tps.forEach((tp, q) => dot(xL + 260 + q * 190, y, tp)); });
      dot(xL, y0, 1); dot(W - 50, yM, 0); });
  }
  /* ---- DOM ---- */
  function renderUI() {
    uiMount(X, `<div style="display:grid;gap:8px"><div data-sy style="display:grid;gap:3px"></div><b>Хэмжилтийн тэмдэглэл</b><div data-log style="display:grid;gap:2px;font:12px ui-monospace,Menlo,Consolas,monospace"></div><div data-sc style="font-size:12.5px"></div></div>`, () => {}, ust);
    uiKeys = {}; liveUI();
  }
  function setHTML(q, html) { const el = ust.box && ust.box.querySelector(q); if (el && uiKeys[q] !== html) { uiKeys[q] = html; el.innerHTML = html; } }
  const lamp = (on, nm, col) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:8px;background:#f1f5f9;font-size:12px"><span style="width:10px;height:10px;border-radius:50%;background:${on ? col : "#94a3b8"}"></span>${nm}</span>`;
  function liveUI() {
    if (!ust.box || !S) return;
    setHTML("[data-sy]", `<div style="display:flex;flex-wrap:wrap;gap:4px">${lamp(S.pwr, "Q1 тэжээл", "#22c55e")}${lamp(S.i0, "I0.0 (B1)", "#22c55e")}${lamp(S.i1, "I0.1 (B2)", "#22c55e")}${lamp(S.q0, "Q0.0", "#22c55e")}${lamp(S.aiF, "AI SF", "#ef4444")}${lamp(S.pwr && S.fuse[0] && S.part && !ftF(S, "b1d"), "B1 LED", "#facc15")}${lamp(S.pwr && S.V[11] - S.V[12] >= 16.8, "K1 LED", "#facc15")}${lamp(S.pwr && S.V[14] - S.V[15] >= 19, "Y1 LED", "#facc15")}</div>` +
      `<div style="font-size:12.5px">Станц: ${S.solved ? "<b style='color:#15803d'>засагдсан, хэвийн ажиллаж байна</b>" : S.cyl > 0.1 ? "цилиндр түлхэж байна" : S.part ? "эд анги хүлээгдэж байна — <b style='color:#b91c1c'>цилиндр хөдлөхгүй</b>" : "дараагийн эд анги"} · AI0 = ${nf(S.ma, 2)} мА${S.aiF ? " (NE43 гэмтэл)" : ` → ${nf(clamp((S.ma - 4) / 16 * 10, 0, 10), 1)} бар`} · мөчлөг ${S.nCyc}</div>`);
    setHTML("[data-log]", S.log.length ? S.log.slice(-12).map((l) => `<div>${esc(l)}</div>`).join("") : `<span class="lab-muted" style="font-family:inherit">Щупыг TP дээр тавихад (сонголт эсвэл 3D-д дарах) энд бичигдэнэ.</span>`);
    setHTML("[data-sc]", `Алхам ${S.steps} · буруу солилт ${S.wrong} · аюулгүй байдлын зөрчил ${S.safe} · MTTR ≈ <b>${nf(S.min, 1)} мин</b> · оноо <b>${score()}</b>`);
  }
  const score = () => Math.max(0, Math.round(100 - 2 * Math.max(0, S.steps - 8) - 12 * S.wrong - 10 * S.safe - 5 * Math.max(0, S.tests - 1) - 4 * S.hints - Math.max(0, S.min - 20)));
  /* ---- хэмжилт ---- */
  function measure(log) {
    const a = FT_TP[tpI(P.red)][1], b = FT_TP[tpI(P.blk)][1], m = ftMeas(S, P.dmm === "R" ? "R" : "V", a, b); last = m;
    dmmShow(m.s); const key = `${P.dmm}|${P.red}|${P.blk}|${S.pwr}|${m.s}`;
    if (log && key !== mKey) { mKey = key; S.steps++; S.min += 0.5; S.log.push(`TP${tpI(P.red)}–TP${tpI(P.blk)} ${P.dmm === "R" ? "Ω" : "V"}${S.pwr ? "" : " (тэжээлгүй)"}: ${m.s}`); if (S.log.length > 40) S.log.shift(); X.step(1); if (P.dmm === "R" && !S.pwr) X.step(2);
      if (m.bad) { S.safe++; X.note(m.bad, true); } }
    calShow(); liveUI();
  }
  function dmmShow(s) { if (s !== dmS) { dmS = s; dS.set([s]); } }
  let cSk = "";
  function calShow() { const md = P.cal || "off", ma = nf(md === "meas" ? Math.max(0, S.ma) : S.ma, 2), key = md + "|" + ma; if (key === cSk) return; cSk = key;
    cS.set(md === "off" ? ["—"] : md === "meas" ? [`${ma} mA`, "MEASURE"] : [`${(FT_CAL[md] || 0).toFixed(2)} mA`, `SOURCE · PLC ${ma}`]); }
  function setProbe(k, i) { X.setParam(k, i); I.onParam(k); X.sync(); }
  function newFault(ns) { if (ns) seed = newSeed(); S = ftMk(seed, clamp(+P.lvl || 1, 1, 2)); S.cal = P.cal || "off"; mKey = ""; lastBl = 0; ftLogic(S, 0); measure(false); drawSch(); liveUI(); X.result(null); }
  function draw(dt) {
    led.set(0, S.i0 ? LG : led.off); led.set(1, S.i1 ? LG : led.off); led.set(8, S.q0 ? LG : led.off); led.set(16, S.aiF && S.pwr ? LR : led.off);
    led.set(17, S.pwr && S.fuse[0] && S.part && !ftF(S, "b1d") ? LY : led.off); led.set(18, S.pwr && S.fuse[0] && S.cyl >= 0.98 ? LY : led.off); led.set(19, S.pwr && S.V[11] - S.V[12] >= 16.8 ? LY : led.off); led.set(20, S.pwr && S.V[14] - S.V[15] >= 19 ? LY : led.off);
    for (let i = 0; i < 4; i++) led.set(21 + i, S.pwr && !S.fuse[i] ? LR : led.off); led.set(25, S.pwr ? LG : led.off); led.set(26, S.pwr ? LG : LR);
    rod.position.x = -2.85 - S.cyl; pad.position.x = -4.31 - S.cyl; part.visible = !!S.part; part.position.x = Math.min(-5.0, -4.31 - S.cyl - 0.335); qh.rotation.z = S.pwr ? 0 : Math.PI / 2;
  }
  function solved() {
    S.solved = 1; const sc = score(), desc = Object.keys(S.f).map((k) => FT_F[k][0]).join(" + ");
    hist.push([hist.length + 1, sc, S.min]); X.plot(0, hist.length, sc); X.plot(1, hist.length, +nf(S.min, 1));
    X.row([hist.length, desc, S.steps, S.wrong, S.safe, +nf(S.min, 1), sc]); X.step(4); if (hist.length >= 2) X.step(5);
    X.result(`<b>Гэмтэл засагдлаа:</b> ${esc(desc)}. Хэмжилт ${S.steps}, буруу солилт ${S.wrong}, аюулгүй байдлын зөрчил ${S.safe}, туршилт ${S.tests}, зөвлөмж ${S.hints} → <b>MTTR ≈ ${nf(S.min, 1)} мин, оноо ${sc}/100</b>. Дараагийн гэмтэл — «Шинэ гэмтэл».`);
  }
  const I = {
    title: "Автомат станцын гэмтэл хайх: 24 В DC хэлхээ, мультиметр, 4–20 мА калибратор, PLC-ийн I/O",
    goal: "PLC-ээр удирдсан пневмат станц (B1 мэдрэгч → PLC → K1 реле → Y1 хавхлага → цилиндр, PT1 даралтын 4–20 мА хүрээ) ажиллахгүй байна. <b>Шинж тэмдэг</b> (PLC-ийн I/O LED, мэдрэгч, релений LED), <b>схем</b>, <b>мультиметр</b> (V, тэжээлгүй үед Ω) ба <b>4–20 мА калибратор</b>-ыг ашиглан хагаслан хуваах аргаар гэмтлийг олж, зөв эд ангийг солих; хэмжилтийн тоо, буруу солилт, аюулгүй байдал ба <b>MTTR</b>-ээр үнэлэгдэнэ.",
    kit: ["Удирдлагын шүүгээ: G1 24 В DC, F1–F4 гал хамгаалагч, PLC (DI/DO/AI), K1 реле, X1 клемм", "Станц: B1 индуктив, B2 геркон мэдрэгч, Y1 соленоид хавхлага, цилиндр, PT1 0–10 бар / 4–20 мА", "Мультиметр (CAT III), 4–20 мА калибратор", "Цахилгааны схем, LOTO түгжээ"],
    theory: "<p><b>Хэлхээний загвар:</b> зангилааны шинжилгээ (MNA) G·V = I — эсэргүүцэл бүр дамжуулалт g = 1/R болж матрицад орно; G1 — Нортоны эквивалент (24 В, 0.05 Ω), PT1 — гүйдлийн эх үүсвэр. Тасархай утас ≈ 10⁹ Ω, сул клемм — нэмэлт эсэргүүцэл (хүчдэлийн уналт ачааллын дор л илэрнэ).</p>" +
      "<p><b>PLC-ийн оролт</b> (IEC 61131-2 type 1): ON ≥ 15 В, OFF ≤ 5 В. Гаралтын LED нь <i>программын төлөв</i>-ийг харуулна — тэжээл (F2) тасарсан ч асна. Релений LED ороомгийн хүчдэлийг заана — ороомог тасарсан ч асна.</p>" +
      "<p><b>4–20 мА, NAMUR NE43:</b> 3.8–20.5 мА — хэмжих муж; &lt; 3.6 мА эсвэл &gt; 21 мА — дамжуулагч/хүрээний гэмтэл (утас тасрах → 0 мА). Калибраторын «тэжээх» горимоор AI оролтыг тусад нь шалгаж гэмтэл талбайд уу, PLC-д үү гэдгийг ялгана.</p>" +
      "<p><b>Арга:</b> шинж тэмдэг → схем → хагаслан хуваах (дундаас нь хэмжиж хагасыг хасах) → эсэргүүцлийг зөвхөн тэжээлгүй үед (LOTO) → засах → туршилт. MTTR = оношлох + засах + шалгах хугацаа.</p>",
    safety: "Шүүгээнд ажиллахаас өмнө Q1-ийг таслан LOTO түгжээ зүүж, хүчдэлгүйг шалгана (батлагдсан тестерээр, ажиллах-тасарсан-ажиллах). Ω горимоор хүчдэлтэй хэлхээнд хэмжихгүй; эд ангийг тэжээлтэй үед солихгүй. 24 В DC ч богино холболтод гал хамгаалагч, утас халж түлэгдэх эрсдэлтэй. Пневмат системийн даралтыг гаргасны дараа хавхлага, цилиндрт хүрнэ.",
    steps: ["Шинж тэмдгийг (I/O LED, станцын төлөв) ажиглаж схемээр хэлхээг тодорхойлно", "Мультиметрээр TP-үүдийн хүчдэлийг хэмжиж гэмтлийн байрыг хагаслан хуваана", "Тэжээлийг таслаж (LOTO) эсэргүүцлийг хэмжинэ", "Гэмтэлтэй эд ангийг солиж/засаж туршилтын ажиллуулалт хийнэ", "Гэмтлийг засаж оноо, MTTR-ийг бүртгэнэ", "Дор хаяж 2 гэмтлийг засаж MTTR-ийн чиг хандлагыг харьцуулна"],
    params: [
      { k: "dmm", n: "Мультиметр", opts: [["V", "V DC (хүчдэл)"], ["R", "Ω (зөвхөн тэжээлгүй)"]], v: "V" },
      { k: "red", n: "Улаан щуп (+)", opts: FT_TP.map(([nm], i) => [i, `TP${i} · ${nm}`]), v: 1 },
      { k: "blk", n: "Хар щуп (COM)", opts: FT_TP.map(([nm], i) => [i, `TP${i} · ${nm}`]), v: 0 },
      { k: "cal", n: "4–20 мА калибратор", opts: [["off", "Салгасан"], ["meas", "Хүрээний гүйдэл хэмжих"], ["s4", "AI0-г 4 мА-ээр тэжээх"], ["s12", "AI0-г 12 мА-ээр тэжээх"], ["s20", "AI0-г 20 мА-ээр тэжээх"], ["s35", "AI0-г 3.5 мА (NE43 доод)"]], v: "off" },
      { k: "rep", n: "Солих / засах эд анги", opts: FT_REP.map(([k, n]) => [k, n]), v: "F1" },
      { k: "lvl", n: "Гэмтлийн тоо", opts: [[1, "Нэг гэмтэл"], [2, "Хоёр гэмтэл (зэрэг)"]], v: 1 },
    ],
    actions: [{ k: "pwr", n: "Q1 тэжээл таслах/залгах", icon: "bolt", pri: true }, { k: "rep", n: "Солих / засах", icon: "zap" }, { k: "test", n: "Туршилтын ажиллуулалт", icon: "play" },
      { k: "hint", n: "Зөвлөмж (−4 оноо)", icon: "info" }, { k: "new", n: "Шинэ гэмтэл (seed)", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Оролдлого", y: "Оноо · MTTR, мин", type: "line", series: [{ n: "Оноо", c: "#16a34a" }, { n: "MTTR, мин", c: "#e11d48" }] },
    cols: ["#", "Гэмтэл", "Хэмжилт", "Буруу солилт", "Аюулгүйн зөрчил", "MTTR, мин", "Оноо"],
    view: { pos: [-0.6, 8.4, 13.4], target: [-0.4, 2.0, -0.8] },
    reset() { hist = []; newFault(true); renderUI(); X.plotClear(); setLead(leadR, tpI(P.red), 0.25); setLead(leadB, tpI(P.blk), -0.25); draw(0); },
    onParam(k) {
      if (!S) return;
      if (k === "red" || k === "blk") { setLead(leadR, tpI(P.red), 0.25); setLead(leadB, tpI(P.blk), -0.25); drawSch(); measure(true); }
      else if (k === "dmm") measure(true);
      else if (k === "cal") { S.cal = P.cal || "off"; ftLogic(S, 0); if (S.cal !== "off") { S.steps++; S.min += 0.5; S.log.push(`Калибратор ${S.cal === "meas" ? "хэмжих" : "тэжээх"}: хүрээ ${nf(S.ma, 2)} мА, AI0 ${S.aiF ? "SF" : nf(clamp((S.ma - 4) / 16 * 10, 0, 10), 1) + " бар"}`); X.step(1); } calShow(); measure(false); }
      else if (k === "lvl") X.note("Гэмтлийн тоо дараагийн «Шинэ гэмтэл»-д үйлчилнэ");
    },
    onAction(k) {
      if (!S) newFault(true);
      if (k === "pwr") { S.pwr = S.pwr ? 0 : 1; S.min += 0.5; S.log.push(S.pwr ? "Q1 залгав" : "Q1 таслав — LOTO"); if (!S.pwr) X.step(2); ftLogic(S, 0); measure(false); X.note(S.pwr ? "Тэжээл залгагдав" : "Тэжээл тасарлаа (LOTO): одоо Ω хэмжиж, эд анги сольж болно"); }
      else if (k === "rep") {
        const r = P.rep || "F1", d = FT_REP.find((q) => q[0] === r); if (!d) return; S.min += d[2]; S.steps++;
        if (S.pwr) { S.safe++; X.note("Тэжээлтэй үед эд анги солив — аюулгүй байдлын зөрчил (LOTO)", true); }
        const fi = ["F1", "F2", "F3", "F4"].indexOf(r); let useful = false;
        if (fi >= 0 && !S.fuse[fi]) { S.fuse[fi] = 1; useful = true; if (fi === 0 && S.f.f1) S.fix.f1 = 1; if (fi === 1 && S.f.f2) S.fix.f2 = 1; }
        for (const fk of Object.keys(S.f)) if (!S.fix[fk] && FT_F[fk][1] === r && fi < 0) { S.fix[fk] = 1; useful = true; }
        if (!useful) S.wrong++; S.log.push(`${d[1]} солив/засав${useful ? "" : " — гэмтэлгүй байсан"}`); if (S.log.length > 40) S.log.shift();
        X.note(useful ? `${d[1]}: солив/засав` : `${d[1]} гэмтэлгүй байсан — шаардлагагүй солилт (зардал, хугацаа)`, !useful); X.step(3); ftLogic(S, 0); measure(false);
      }
      else if (k === "test") { if (!S.pwr) { X.note("Туршилтын өмнө тэжээлийг залгана", true); return; } S.tests++; S.min += 1; const ok = ftTest(S) && Object.keys(S.f).every((f) => S.fix[f]); S.log.push(`Туршилт: ${ok ? "станц хэвийн" : "ажиллахгүй"}`);
        if (ok && !S.solved) solved(); else if (!ok) X.note(`Станц ажиллахгүй хэвээр${S.msg ? " · " + S.msg : ""}`, true); measure(false); }
      else if (k === "hint") { S.hints++; S.min += 2; const f = Object.keys(S.f).find((q) => !S.fix[q]); X.note(!f ? "Бүх гэмтэл засагдсан — туршилт хийнэ" : { f1: "B1, B2-ийн LED унтраастай — мэдрэгчийн тэжээлийн гал хамгаалагчийн гаралтыг хэмж", f2: "Q0.0 LED асаалттай ч K1 ажиллахгүй — TP10 (Q0.0)-ийн хүчдэл, түүний тэжээл F2-ийг шалга", w3: "B1-ийн LED асаалттай, I0.0 унтраастай — X1:3 ба I0.0-ийн хүчдэлийг харьцуул", t8: "K1 ажиллаж байгаа ч Y1 хөдлөхгүй — K1:14 ба Y1+ хоорондын хүчдэлийн уналтыг хэмж", kco: "K1-ийн LED асаалттай ч контакт хаагдахгүй — тэжээлгүйгээр A1–A2 эсэргүүцлийг хэмж", ksh: "F2 дахин дахин тасарна — тэжээлгүйгээр K1:A1–A2 эсэргүүцлийг хэмж (600 Ω байх ёстой)", y1o: "Y1-ийн LED асаалттай ч цилиндр хөдлөхгүй — тэжээлгүйгээр Y1+ ба Y1− хооронд Ω хэмж", b1d: "Эд анги байгаа ч B1 LED унтраастай, тэжээл хэвийн — мэдрэгч өөрөө", pth: "AI SF асаалттай — калибратороор хүрээний гүйдлийг хэмж (NE43: > 21 мА)", lpo: "AI SF асаалттай, гүйдэл 0 — калибратороор AI0-г тэжээж PLC-г шалга, дараа нь хүрээний утсыг" }[f]); }
      else if (k === "new") { newFault(true); X.note(`Шинэ гэмтэл (seed ${seed}) — шинж тэмдгийг ажигла`); }
      else if (k === "rec") X.row([hist.length + 1, S.solved ? "засагдсан" : "явц", S.steps, S.wrong, S.safe, +nf(S.min, 1), score()]);
    },
    tick(dt) {
      if (!S) return; const h = Math.min(0.05, dt), n = Math.max(1, Math.ceil(h / 0.02)); for (let i = 0; i < n; i++) ftLogic(S, h / n);
      if ((S.blown || 0) !== lastBl) { lastBl = S.blown || 0; X.note(S.msg, true); S.log.push(S.msg); measure(false); }
      draw(dt);
      if (g10(dt)) { if (P.dmm !== "R") { const a = FT_TP[tpI(P.red)][1], b = FT_TP[tpI(P.blk)][1], v = S.V[a] - S.V[b]; dmmShow(`${v >= 0 ? " " : ""}${v.toFixed(2)} V`); } const pv = S.pwr && S.fuse[3] && !ftF(S, "lpo") ? `${nf(FT.p, 1)} bar` : "—"; if (pv !== ptS._s) { ptS._s = pv; ptS.set([pv]); } }
      if (g4(dt)) { liveUI(); if (P.cal === "meas") calShow(); }
    },
    read() {
      const a = FT_TP[tpI(P.red)], b = FT_TP[tpI(P.blk)];
      return [["Тэжээл Q1", S.pwr ? "залгаатай" : "тасархай (LOTO)"], ["Мультиметр", `${P.dmm === "R" ? "Ω" : "V DC"}: ${last ? last.s : "—"}`], ["Улаан / хар щуп", `TP${tpI(P.red)} ${a[0]} / TP${tpI(P.blk)} ${b[0]}`], ["PLC I0.0 / I0.1 / Q0.0", `${S.i0} / ${S.i1} / ${S.q0}`],
        ["AI0 (4–20 мА)", `${nf(S.ma, 2)} мА${S.aiF ? " — NE43 гэмтэл" : ""}`], ["K1 / Y1", `${S.k1 ? "татсан" : "сул"} / ${S.y1 ? "идэвхтэй" : "идэвхгүй"}`], ["Станцын мөчлөг", String(S.nCyc)], ["Хэмжилт / буруу солилт / зөрчил", `${S.steps} / ${S.wrong} / ${S.safe}`], ["MTTR", nf(S.min, 1), "мин"], ["Оноо", String(score())]];
    },
    snap: () => ({ seed, lvl: +P.lvl || 1, fix: S.fix, fuse: S.fuse.slice(), pwr: S.pwr, steps: S.steps, wrong: S.wrong, safe: S.safe, tests: S.tests, hints: S.hints, min: S.min, solved: S.solved, log: S.log.slice(-20), hist }),
    load(s) {
      if (!s || !Number.isFinite(+s.seed)) return; seed = +s.seed >>> 0; S = ftMk(seed, clamp(+s.lvl || 1, 1, 2)); S.cal = P.cal || "off"; lastBl = 0;
      if (s.fix && typeof s.fix === "object") for (const k of FT_FK) if (s.fix[k]) S.fix[k] = 1; if (Array.isArray(s.fuse)) for (let i = 0; i < 4; i++) S.fuse[i] = s.fuse[i] ? 1 : 0;
      S.pwr = s.pwr ? 1 : 0; ["steps", "wrong", "safe", "tests", "hints"].forEach((k) => { S[k] = clamp(Math.round(fin(+s[k])), 0, 9999); }); S.min = fin(+s.min, 1); S.solved = s.solved ? 1 : 0;
      S.log = Array.isArray(s.log) ? s.log.slice(-20).map((l) => String(l).slice(0, 160)) : []; hist = Array.isArray(s.hist) ? s.hist.slice(-30).map((h) => [fin(+h[0]), fin(+h[1]), fin(+h[2])]) : [];
      X.plotClear(); hist.forEach((h) => { X.plot(0, h[0], h[1]); X.plot(1, h[0], h[2]); }); ftLogic(S, 0); mKey = ""; measure(false); drawSch(); liveUI();
    },
    dispose() {},
  };
  return I;
};

L.sim("fauto", (X, mode, sub) => (M[mode] || M.sorter)(X, sub));
})();
