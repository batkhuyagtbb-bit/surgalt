/* surgalt.mn — лабораторийн хөдөлгүүр «cbx»: биохимийн лаборатори (chbio) — ферментийн температур ба pH, амин хүчил, эсийн энерги.
   tenz  — ферментийн идэвх ба температур: гурван эх үүсвэрийн (хүйтэнд дасан зохицсон, мезофил, халуун тэсвэртэй) β-галактозидазын
           ONPG сорил (A₄₂₀), Аррениус k(T), Q₁₀, денатурацын 1-р эрэмбийн идэвхгүйжилт k_d(T) → сорилын хугацаанаас хамаарах «харагдах T_opt»,
           урьдчилан халаах цуваа (ln(A/A₀)–t → k_d, t½). ≠ rate.enz (Михаэлис–Ментен, каталаза/амилаза).
   phenz — ферментийн идэвх ба pH: пепсин, амилаза, трипсин, шүлтлэг фосфатаза; идэвхт төвийн хоёр бүлгийн иончлол EH₂ ⇌ EH ⇌ E (хонх муруй,
           pKa₁, pKa₂ — шугаман бус тохируулга), буферийн сонголт (pKa ± 1, багтаамж β → урвалын явцад pH гулсах, саатуулагч ион),
           хэт pH-д буцалтгүй денатурац (барих → оновчтой pH-д буцааж хэмжих).
   amino — амин хүчлийн гидрохлоридыг NaOH-ээр титрлэх (цэнэгийн тэнцвэрийн нарийн бодолт), pKa (хагас саармагжилт ба Бьеррумын p̄),
           pI, цвиттерионы 3D загвар (солигдох протон, цэнэг), цаасан электрофорез (буферийн pH, хүчдэл → нингидрин толбо), үл мэдэгдэх дээж.
   atp   — ATP: эсийн хандын ATP, ADP (люцифераза), Pᵢ (малахит ногоон) → бодит ΔG = ΔG°′ + RT ln([ADP][Pᵢ]/[ATP]); фосфат бүлэг
           шилжүүлэх потенциалын шат ба энергийн хослол (ΔG°′, K′); глюкозын исэлдэлтийн ATP-ийн тооллого (гликолиз, ПДГ, Кребс, амьсгалын гинж;
           шаттл, P/O, агааргүй, задлагч/саатуулагч), ашигт үйл.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д хадгална), канвас ≤ 10 Гц,
   кадр бүрд геометр/материал үүсгэхгүй, давтагдах биет — InstancedMesh. Ферментийн параметр — «сургалтын утга»; амин хүчлийн pKa,
   ΔG°′ (гидролиз), эсийн ATP/ADP/Pᵢ — стандарт лавлах утга. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RkJ = 0.008314;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const nf = (v, d) => {
  if (v === Infinity) return "∞"; if (v == null || !Number.isFinite(v)) return "—";
  const a = Math.abs(v), s = a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); return (v < 0 && +s !== 0 ? "−" : "") + s;
};
const sgn = (v, d) => (Number.isFinite(v) && v > 0 ? "+" : "") + nf(v, d);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sci = (v, d = 1) => {
  if (!Number.isFinite(v)) return v > 0 ? "∞" : "—"; if (v === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(v)) + 1e-12); if (e >= -2 && e < 3) return nf(v, e >= 2 ? 0 : e >= 1 ? 1 : e >= 0 ? 2 : 3);
  return nf(v / 10 ** e, d) + "·10" + (e < 0 ? "⁻" : "") + String(Math.abs(e)).split("").map((c) => SUP[c]).join("");
};
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(fin(t), 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
let SEQ = 0;
const newSeed = () => (((Date.now() + ++SEQ * 7919) * 2654435761) >>> 0) || 1;
const nz = (seed, i) => rng((seed ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0).g(); // i-р хэмжилтийн давтагдах (seed-тэй) Гауссын шуугиан
const hash = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const ck = (b) => (b ? "✓" : "✗");
const pickArr = (a, n) => (Array.isArray(a) ? a.slice(-n) : []);
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
/* ---------- 3 хэмжээст вектор (массив) — молекулын координат (Å) ---------- */
const add3 = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scl3 = (v, s) => [v[0] * s, v[1] * s, v[2] * s];
const nrm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// tet3(тэнхлэг) — тэнхлэгээс 70.5°-аар хазайсан, хоорондоо 120° гурван чиглэл (sp³ –NH₃⁺ төгсгөл)
function tet3(ax, ph0 = 0) {
  const a = nrm3(ax), t = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = nrm3(cross3(a, t)), w = cross3(a, u), c = Math.cos(1.2305), s = Math.sin(1.2305);
  return [0, 1, 2].map((k) => { const p = ph0 + k * TAU / 3; return nrm3(add3(scl3(a, c), add3(scl3(u, Math.cos(p)), w, Math.sin(p)), s)); });
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
const _d = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
}
const boxG = (w, h, d) => { const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; };
function imesh(X, geo, mt, n, parent, col) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  const c = X.col(col || "#ffffff"); for (let i = 0; i < Math.max(1, n); i++) { hide(m, i); m.setColorAt(i, c); } return m;
}
function put(im, i, x, y, z, sx = 1, sy = sx, sz = sx) { _m4.makeScale(sx, sy, sz); _m4.setPosition(x, y, z); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// a → b хоёр цэгийн хоорондох цилиндр (холбоо): нэгж цилиндр (төв нь эхэнд) — байрлал, эргэлт, урт
function rod(im, i, ax, ay, az, bx, by, bz, r) {
  _d.set(bx - ax, by - ay, bz - az); const l = _d.length(); if (l < 1e-6 || r <= 0) { hide(im, i); return; }
  _d.multiplyScalar(1 / l); _q.setFromUnitVectors(UPV, _d); _m4.compose(_v.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), _q, _s.set(r, l, r)); im.setMatrixAt(i, _m4);
}
// Бөмбөлөг-саваа молекул: atoms [[элемент, x, y, z (Å), хэмжээ 0..1]], bonds [[i, j]] — k: Å → дм
const EL = { H: ["#f1f5f9", 0.3], C: ["#475569", 0.42], N: ["#2563eb", 0.42], O: ["#ef4444", 0.4], P: ["#f97316", 0.5], Zn: ["#94a3b8", 0.55], R: ["#a8a29e", 0.62] };
function molView(X, parent, nA, nB, k) {
  const A = imesh(X, new T.SphereGeometry(1, 18, 12), own(X, "#ffffff", { r: 0.32 }), nA, parent);
  const B = imesh(X, new T.CylinderGeometry(1, 1, 1, 10), own(X, "#ffffff", { r: 0.45, m: 0.1 }), nB, parent, "#cbd5e1");
  const cc = {}, colOf = (el) => cc[el] || (cc[el] = X.col(EL[el][0]));
  return { A, B, draw(at, bd) {
    for (let i = 0; i < nA; i++) { const a = at[i], s = a ? a[4] ?? 1 : 0; if (!a || s < 0.03) { hide(A, i); continue; }
      put(A, i, a[1] * k, a[2] * k, a[3] * k, EL[a[0]][1] * k * s); A.setColorAt(i, colOf(a[0])); }
    for (let i = 0; i < nB; i++) { const b = bd[i], p = b && at[b[0]], q = b && at[b[1]]; const s = p && q ? Math.min(p[4] ?? 1, q[4] ?? 1) : 0;
      if (s < 0.03) { hide(B, i); continue; } rod(B, i, p[1] * k, p[2] * k, p[3] * k, q[1] * k, q[2] * k, q[3] * k, 0.075 * k * Math.max(0.35, s)); }
    U(A); U(B);
  } };
}
// усан банн-термостат: биеэс дээш цухуйсан сорьцнууд, усны гадаргуу (өнгө T-ээр), урд дэлгэц, халаалтын гэрэл
function bathRig(X, x, z, w, d, name) {
  const g = new T.Group(); X.add(g, x, 0, z);
  g.add(X.rbox(w, 1.3, d, 0.1, "#e5e7eb", { r: 0.5 }));
  const wm = own(X, "#7dd3fc", { r: 0.08, op: 0.75 }), water = new T.Mesh(boxG(w - 0.26, 0.03, d - 0.26), wm); water.position.y = 1.22; g.add(water);
  const scr = X.screen(1.1, 0.36, { px: 256, bg: "#0b1220", fg: "#fca5a5" }); scr.mesh.position.set(-w / 2 + 0.8, 0.74, d / 2 + 0.012); g.add(scr.mesh);
  const led = new T.Mesh(new T.SphereGeometry(0.06, 10, 8), own(X, "#7f1d1d", { e: "#ef4444", ei: 0 })); led.position.set(-w / 2 + 1.6, 0.74, d / 2 + 0.03); g.add(led);
  X.tag(g, name);
  return { g, wm, scr, led };
}
function thermoRig(X, x, y, z, h) {
  const g = new T.Group(); X.add(g, x, y, z);
  const gl = X.cyl(0.07, 0.07, h, X.glass(), { seg: 12 }); gl.renderOrder = 2; g.add(gl);
  const bulb = X.sphere(0.1, "#dc2626"); bulb.position.y = 0.08; g.add(bulb);
  const colm = X.cyl(0.035, 0.035, 1, "#dc2626"); colm.position.y = 0.1; g.add(colm);
  return { g, set(t) { colm.scale.y = Math.max(0.01, (h - 0.25) * clamp((t + 5) / 90, 0.02, 1)); } };
}
// сум (гол + үзүүр) — нэг удаа барьж, байрлал, чиглэл, уртыг өөрчилнө
function arrowObj(X, hex, r = 0.04) {
  const g = new T.Group(), m = own(X, hex, { e: hex, ei: 0.45, r: 0.4 });
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0), m), hd = new T.Mesh(new T.ConeGeometry(r * 2.6, 1, 14), m); g.add(sh, hd); X.g.add(g);
  return { g, m, set(x, y, z, dx, dy, dz, len) {
    const l = Math.max(1e-3, len); g.position.set(x, y, z); _v.set(dx, dy, dz); if (_v.lengthSq() < 1e-9) _v.set(0, 1, 0); _v.normalize(); g.quaternion.setFromUnitVectors(UPV, _v);
    const hl = Math.min(l * 0.4, r * 7); sh.scale.set(1, Math.max(1e-3, l - hl), 1); hd.scale.set(1, hl, 1); hd.position.y = l - hl / 2; g.visible = len > 1e-3;
  } };
}

const M = {};

/* ======================= tenz — ферментийн идэвх ба температур: Q₁₀, денатурац, хугацааны идэвхгүйжилт ======================= */
M.tenz = (X) => {
  const P = X.p;
  const EZ = {
    psy: { n: "Хүйтэнд дасан зохицсон (психрофил) β-галактозидаза", sh: "Психрофил", c: "#0284c7", Ea: 35, a25: 0.075, T50: 37, Ed: 230 },
    meso: { n: "Мезофил β-галактозидаза (гэдэсний бактери)", sh: "Мезофил", c: "#16a34a", Ea: 52, a25: 0.023, T50: 52, Ed: 320 },
    thermo: { n: "Халуун тэсвэртэй (термофил) β-галактозидаза", sh: "Термофил", c: "#dc2626", Ea: 70, a25: 0.003, T50: 78, Ed: 420 },
  };
  const KEYS = Object.keys(EZ), EPS = 4.5, TPRE = [0, 2, 5, 10, 15, 20, 30], BATCH = [0, 10, 20, 30, 40, 50, 60, 70, 80];
  const ICOL = ["#7c3aed", "#0891b2", "#f59e0b", "#64748b"];
  let seed = 1, par = {};
  function seedPar() {
    const r = rng(seed), u = () => r() * 2 - 1;
    for (const k of KEYS) { const e = EZ[k]; par[k] = { Ea: e.Ea * (1 + 0.06 * u()), a25: e.a25 * (1 + 0.08 * u()), T50: e.T50 + 2.5 * u(), Ed: e.Ed * (1 + 0.05 * u()) }; }
  }
  const TK = (t) => t + 273.15;
  const kcat = (k, t) => par[k].a25 * Math.exp(-par[k].Ea / RkJ * (1 / TK(t) - 1 / 298.15));      // ΔA₄₂₀/мин (бүх фермент идэвхтэй)
  const kd = (k, t) => Math.LN2 / 10 * Math.exp(par[k].Ed / RkJ * (1 / TK(par[k].T50) - 1 / TK(t))); // мин⁻¹ (T50-д t½ = 10 мин)
  const Aat = (k, t, tm) => { const r = kcat(k, t), d = kd(k, t); return d * tm < 1e-7 ? r * tm : r * (1 - Math.exp(-d * tm)) / d; };
  const vOf = (A, tm) => 1000 * A / (EPS * Math.max(0.1, tm)); // мкМ/мин
  const optT = (k, tm) => { let b = 0, bv = -1; for (let t = 0; t <= 80; t += 0.5) { const a = Aat(k, t, tm); if (a > bv) { bv = a; b = t; } } return b; };
  const q10m = (k, t1) => kcat(k, t1 + 10) / kcat(k, t1);

  /* ---- 3D ---- */
  const bath = bathRig(X, -2.6, 0.3, 4.6, 2.5, "Усан банн-термостат (0–80 °C, ±0.1 °C)");
  KEYS.forEach((k, i) => { const v = X.vessel("tube", { r: 0.15, h: 1.5, color: "#eef2ff", op: 0.5, level: 0.62 }); X.add(v.g, -4.2 + i * 0.55, 0.85, -0.45);
    const cap = X.cyl(0.165, 0.165, 0.12, EZ[k].c, { r: 0.4 }); cap.position.y = 1.5; v.g.add(cap); X.tag(v.g, `Ферментийн уусмал — ${EZ[k].sh}`); });
  const rt = X.vessel("tube", { r: 0.24, h: 1.9, color: "#f8fafc", op: 0.55, level: 0.62 }); X.add(rt.g, -1.75, 0.9, 0.55);
  X.tag(rt.g, "Урвалын сорьц: ONPG + фермент (шар өнгө — о-нитрофенол)");
  const th = thermoRig(X, -0.75, 0.55, -0.55, 2.1); X.tag(th.g, "Термометр");
  const ice = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { op: 0.8, r: 0.1 }), 6, null, "#e0f2fe");
  const NSt = LOW() ? 8 : 16, steam = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#ffffff", { op: 0.3, r: 1 }), NSt, null, "#f1f5f9");
  const rk = X.rack(7, { gap: 0.34 }); X.add(rk.g, 0.9, 0, 1.95); X.tag(rk.g, "Урьдчилан халаасан дээжүүд (0, 2, 5, 10, 15, 20, 30 мин) — үлдэгдэл идэвх");
  const aliq = rk.slots.map((s) => { const v = X.vessel("tube", { r: 0.1, h: 0.78, color: "#f8fafc", op: 0.5, level: 0.55 }); X.add(v.g, 0.9 + s[0], 0.08, 1.95); return v; });
  const spec = X.device({ w: 2.6, h: 1.25, d: 1.8, label: "Спектрофотометр 420 нм", screen: { w: 1.95, h: 0.6, y: 0.86, px: 384 }, knobs: [[-0.9, 0.3], [0.9, 0.3]] });
  X.add(spec.g, 2.7, 0, -0.35, -0.25); X.tag(spec.g, "Спектрофотометр: A₄₂₀ (1 см кювет)");
  [["ONPG 2 мМ", "#7c5a2b"], ["Na₂CO₃ 1 М", "#0e7490"], ["Буфер pH 7", "#16a34a"]].forEach(([n, c], i) => X.add(X.bottle({ label: n, color: c, h: 1.0, r: 0.3 }), -0.3 + i * 0.8, 0, -2.5));
  // молекулын түвшин: уургийн гинж (эвхэгдсэн ↔ задарсан), субстрат/бүтээгдэхүүн (хөдөлгөөн ∝ √T)
  const MV = [5.7, 1.75, -0.7];
  X.add(X.cyl(1.55, 1.65, 0.22, "#1e293b", { r: 0.5, seg: 40 }), MV[0], 0, MV[2]); X.add(X.cyl(1.4, 1.4, 0.03, "#334155", { seg: 40 }), MV[0], 0.22, MV[2]);
  const NB = LOW() ? 24 : 36, NS = LOW() ? 10 : 18;
  const bead = imesh(X, new T.SphereGeometry(1, 14, 10), own(X, "#ffffff", { r: 0.35 }), NB);
  const link = imesh(X, new T.CylinderGeometry(1, 1, 1, 8), own(X, "#ffffff", { r: 0.5 }), NB - 1, null, "#94a3b8");
  const subm = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.3 }), NS, null, "#e2e8f0");
  X.tag(bead, "Уургийн полипептид гинж: эвхэгдсэн (идэвхтэй) ↔ задарсан (денатурац)"); X.tag(subm, "ONPG (цагаан) ба о-нитрофенол (шар) молекул");
  const FOLD = [], UNF = [];
  for (let i = 0; i < NB; i++) {
    const t = i / (NB - 1), a = t * Math.PI * 6.5, ph = Math.acos(1 - 2 * t);
    FOLD.push([MV[0] + 0.62 * Math.sin(ph) * Math.cos(a), MV[1] + 0.62 * Math.cos(ph), MV[2] + 0.62 * Math.sin(ph) * Math.sin(a)]);
    UNF.push([MV[0] - 1.3 + 2.6 * t, MV[1] - 0.35 + 0.3 * Math.sin(i * 1.9), MV[2] + 0.4 * Math.cos(i * 1.3) + 0.15 * Math.sin(i * 0.7)]);
    bead.setColorAt(i, X.col(mix("#2563eb", "#dc2626", t)));
  }
  const lbA = X.label("", [-1.75, 3.25, 0.55], { cls: "big" });
  X.label("Уургийн загвар", [MV[0], MV[1] + 1.3, MV[2]]); X.label("Термостат", [-3.6, 2.5, 0.3]);

  /* ---- төлөв ---- */
  let recs = [], inact = [], q10s = [], as = null, nm = 0, lastA = 0, lastFa = null;
  let tt = 0, bT = 25, uD = 0, ph3 = 0, hexW = "", hexR = "", nProd = -1, scrK = "";
  const g10 = gate(10);
  const thTxt = (r) => (r.kd == null ? "—" : r.kd > 1e-4 ? nf(Math.LN2 / r.kd, 1) : "> 7000");

  function startRun(t, fast, q) {
    as = { k: "a", e: P.enz, T: t, ta: +P.ta, t: 0, f: 1 + 0.02 * nz(seed, nm), b: 0.003 * nz(seed, nm + 50000), q: q || null, fast: !!fast }; nm++;
  }
  const curA = () => (as && as.k === "a" ? Math.max(0, Aat(as.e, as.T, as.t) * as.f + as.b * as.t / as.ta) : lastA);
  function finishRun() {
    const a = as, A = Math.max(0, Aat(a.e, a.T, a.ta) * a.f + a.b), v = vOf(A, a.ta), fa = Math.exp(-kd(a.e, a.T) * a.ta);
    const r = { e: a.e, T: a.T, ta: a.ta, A: +A.toFixed(3), v: +v.toFixed(2) }; recs.push(r); if (recs.length > 150) recs.shift();
    lastA = r.A; lastFa = +fa.toFixed(4);
    X.row(["Сорил", EZ[a.e].sh, a.T, a.ta, r.A, r.v, `идэвхтэй үлдсэн ${nf(100 * fa, 0)} %`]);
    const q = a.q; as = null;
    if (q && q.length) { X.setParam("T", q[0]); startRun(q[0], true, q.slice(1)); } else X.sync();
    X.step(1); if (new Set(recs.map((x) => x.ta)).size >= 2 || recs.length >= 12) X.step(2); setChart();
  }
  function startInact() { as = { k: "i", e: P.enz, T: +P.T, ta: 30, t: 0, n: 0, pts: [] }; aliq.forEach((v) => v.setColor("#f8fafc", 0.5)); }
  function sampleInact() {
    const a = as, i = a.n, res = Math.max(0, 100 * Math.exp(-kd(a.e, a.T) * TPRE[i]) * (1 + 0.025 * nz(seed, nm)) + 0.4 * nz(seed, nm + 70000)); nm++;
    a.pts.push([TPRE[i], +res.toFixed(1)]); aliq[i].setColor(mix("#f8fafc", "#eab308", res / 100), 0.65); a.n++;
  }
  function finishInact() {
    const a = as, ok = a.pts.filter((p) => p[1] > 2), f = ok.length >= 3 ? X.linfit(ok.map(([t, r]) => [t, Math.log(r / 100)])) : null;
    const k = f ? -f.a : NaN, rec = { e: a.e, T: a.T, pts: a.pts, kd: Number.isFinite(k) ? +k.toFixed(4) : null, r2: f ? +f.r2.toFixed(3) : 0, n: ok.length };
    inact.push(rec); if (inact.length > 8) inact.shift(); lastFa = +Math.exp(-kd(a.e, a.T) * 30).toFixed(4);
    X.row(["Идэвхгүйжилт", EZ[a.e].sh, a.T, 30, "—", "—", rec.kd != null ? `k_d = ${nf(rec.kd, 4)} мин⁻¹, t½ = ${thTxt(rec)} мин (R² ${nf(rec.r2, 3)})` : "үлдэгдэл хэт бага — T-г бууруул"]);
    X.note(rec.kd != null ? `${a.T} °C: k_d = ${nf(rec.kd, 4)} мин⁻¹, t½ = ${thTxt(rec)} мин` : "2 минутад идэвх бүрэн алдагдсан — бага температурт давт", rec.kd == null);
    as = null; X.step(4); X.setParam("gr", "inact"); setChart(); X.sync();
  }
  function doQ10() {
    const e = P.enz, t1 = +P.T, ta = +P.ta;
    if (t1 + 10 > 80) { X.note("T + 10 °C нь 80 °C-аас хэтэрнэ — бага температур сонго", true); return; }
    const f = (t) => { for (let i = recs.length - 1; i >= 0; i--) { const r = recs[i]; if (r.e === e && r.T === t && r.ta === ta) return r; } return null; };
    const a = f(t1), b = f(t1 + 10);
    if (!a || !b) { X.note(`Q₁₀-д ${EZ[e].sh} ферментийг ${t1} ба ${t1 + 10} °C-д (${ta} мин) хэмжсэн байх ёстой — ${!a ? t1 : t1 + 10} °C дутуу`, true); return; }
    if (a.v < 0.05) { X.note("Бага температурын идэвх хэт бага — Q₁₀ найдваргүй, өндөр T сонго", true); return; }
    const q = +(b.v / a.v).toFixed(2); q10s.push({ e, t1, ta, q }); if (q10s.length > 12) q10s.shift();
    X.row(["Q₁₀", EZ[e].sh, `${t1}→${t1 + 10}`, ta, "—", `${nf(a.v, 2)} → ${nf(b.v, 2)}`, `Q₁₀ = ${nf(q, 2)}`]);
    X.note(`Q₁₀ (${t1}–${t1 + 10} °C) = ${nf(q, 2)}` + (q < 1.3 ? " — идэвх бараг өсөөгүй: денатурацын бүсэд орсон байж магадгүй" : ""), q < 1.3);
    X.step(3); X.sync();
  }

  function setChart() {
    const g = P.gr, e = P.enz, ta = +P.ta;
    if (g === "arr") {
      const pts = recs.filter((r) => r.e === e && r.v > 0.02), lo = [], hi = [], tmax = pts.length ? pts.reduce((a, r) => (r.v > a.v ? r : a)).T : 80;
      pts.forEach((r) => (r.T <= tmax - 10 ? lo : hi).push([+(1000 / TK(r.T)).toFixed(4), +Math.log(r.v).toFixed(4)]));
      X.chartCfg({ x: "1000/T, К⁻¹", y: "ln v", type: "scatter", fit: true, logy: false, xr: undefined, yr: undefined, lines: [],
        series: [{ n: "Шулуун хэсэг (T ≤ T_max − 10)", c: EZ[e].c }, { n: "Денатурацын бүс", c: "#94a3b8" }] });
      X.plotSet(0, lo); X.plotSet(1, hi);
    } else if (g === "inact") {
      const runs = inact.slice(-4).reverse();
      X.chartCfg({ x: "Урьдчилан халаасан хугацаа t, мин", y: "ln(A/A₀)", type: "both", fit: runs.length > 0, logy: false, xr: [0, 30], yr: undefined, lines: [],
        series: runs.length ? runs.map((r, i) => ({ n: `${EZ[r.e].sh} ${r.T} °C`, c: ICOL[i] })) : [{ n: "" }] });
      runs.forEach((r, i) => X.plotSet(i, r.pts.filter((p) => p[1] > 2).map(([t, v]) => [t, +Math.log(v / 100).toFixed(4)])));
    } else {
      X.chartCfg({ x: "T, °C", y: "v, мкМ/мин", type: "both", fit: false, logy: false, xr: [0, 80], yr: undefined, lines: [], series: KEYS.map((k) => ({ n: `${EZ[k].sh} (${ta} мин)`, c: EZ[k].c })) });
      KEYS.forEach((k, i) => X.plotSet(i, recs.filter((r) => r.e === k && r.ta === ta).map((r) => [r.T, r.v]).sort((a, b) => a[0] - b[0])));
    }
  }

  function summary() {
    const groups = {}; recs.forEach((r) => { const id = r.e + "|" + r.ta; (groups[id] || (groups[id] = { e: r.e, ta: r.ta, m: new Map() })).m.set(r.T, r.v); });
    let best = null; for (const gq of Object.values(groups)) if (!best || gq.m.size > best.m.size) best = gq;
    const Ts = best ? [...best.m.keys()] : [], span = Ts.length ? Math.max(...Ts) - Math.min(...Ts) : 0, ok1 = Ts.length >= 7 && span >= 50;
    const tObs = best && Ts.length ? [...best.m.entries()].reduce((a, b) => (b[1] > a[1] ? b : a))[0] : NaN, tMod = best ? optT(best.e, best.ta) : NaN;
    const ok2 = ok1 && Math.abs(tObs - tMod) <= 5;
    const qB = q10s.find((q) => q.t1 + 10 <= par[q.e].T50 - 10 && Math.abs(q.q - q10m(q.e, q.t1)) <= 0.3) || null, qL = q10s[q10s.length - 1], ok3 = !!qB;
    const iB = inact.find((r) => r.kd != null && r.n >= 4 && r.r2 >= 0.95 && Math.abs(r.kd / kd(r.e, r.T) - 1) <= 0.25) || null, iL = inact[inact.length - 1], ok4 = !!iB;
    const nE = KEYS.filter((k) => new Set(recs.filter((r) => r.e === k).map((r) => r.T)).size >= 5), ok5 = nE.length >= 2;
    const e = P.enz, pts = recs.filter((r) => r.e === e && r.v > 0.02), tmax = pts.length ? pts.reduce((a, r) => (r.v > a.v ? r : a)).T : 0;
    const lo = pts.filter((r) => r.T <= tmax - 10), fA = new Set(lo.map((r) => r.T)).size >= 4 ? X.linfit(lo.map((r) => [1000 / TK(r.T), Math.log(r.v)])) : null;
    const EaE = fA ? -fA.a * 8.314 : NaN, ok6 = Number.isFinite(EaE) && Math.abs(EaE / par[e].Ea - 1) <= 0.15;
    const sc = 20 * ok1 + 15 * ok2 + 20 * ok3 + 20 * ok4 + 15 * ok5 + 10 * ok6;
    const qq = qB || qL, ii = iB || iL;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` +
      `${ck(ok1)} v–T муруй: ${best ? `${esc(EZ[best.e].sh)}, ${best.ta} мин сорил — ${Ts.length} температур, ${span} °C муж` : "хэмжилт алга"} (шаардлага ≥ 7 цэг, ≥ 50 °C)<br>` +
      `${ck(ok2)} Харагдах T<sub>opt</sub> ≈ ${nf(tObs, 0)} °C; загварын утга ${nf(tMod, 1)} °C (±5). Сорилын хугацаа урт байх тусам оргил бага T руу шилжинэ: ` +
      `${best ? `2 мин → ${nf(optT(best.e, 2), 1)} °C, 20 мин → ${nf(optT(best.e, 20), 1)} °C` : "—"} — T<sub>opt</sub> тогтмол биш, хэмжилтийн нөхцөлөөс хамаарна.<br>` +
      `${ck(ok3)} Q₁₀ = ${qq ? `${nf(qq.q, 2)} (${esc(EZ[qq.e].sh)}, ${qq.t1}–${qq.t1 + 10} °C); загвар ${nf(q10m(qq.e, qq.t1), 2)}` : "тооцоогүй"} — денатурацгүй (хүйтэн) мужид ±0.3.<br>` +
      `${ck(ok4)} Идэвхгүйжилт: ${ii ? `${esc(EZ[ii.e].sh)} ${ii.T} °C — k<sub>d</sub> = ${nf(ii.kd, 4)} мин⁻¹, t½ = ${thTxt(ii)} мин (R² ${nf(ii.r2, 3)}); ` +
        `загвар k<sub>d</sub> = ${nf(kd(ii.e, ii.T), 4)}` : "цуваа хийгээгүй"} (≥ 4 цэг, R² ≥ 0.95, ±25 %).<br>` +
      `${ck(ok5)} Харьцуулалт: ${nE.length ? nE.map((k) => esc(EZ[k].sh)).join(", ") : "—"} (≥ 2 фермент, тус бүр ≥ 5 температур).<br>` +
      `${ck(ok6)} Аррениус (${esc(EZ[e].sh)}): E<sub>a</sub> = ${nf(EaE, 1)} кЖ/моль; загвар ${nf(par[e].Ea, 1)} (±15 %).<br>` +
      `<small>Загварын параметр (сургалтын утга): ${KEYS.map((k) => `${esc(EZ[k].sh)} — E<sub>a</sub> ${nf(par[k].Ea, 0)} кЖ/моль, t½ = 10 мин болох T ${nf(par[k].T50, 1)} °C`).join("; ")}. ` +
      "Хүйтэнд дасан зохицсон фермент уян хатан бүтэцтэй — E<sub>a</sub> ба Q₁₀ бага, бага T-д идэвхтэй ч амархан денатурацид орно; термофил фермент давсны гүүр, гидрофоб цөм ихтэй — хатуу, тогтвортой.</small>");
    X.step(5);
  }

  /* ---- 3D хөдөлгөөн ---- */
  function anim3D(dt) {
    tt += dt; const tS = as ? as.T : +P.T; bT += (tS - bT) * Math.min(1, dt * 2.5);
    const hw = mix("#7dd3fc", "#fdba74", (bT - 10) / 70); if (hw !== hexW) { hexW = hw; bath.wm.color.copy(X.col(hw)); }
    th.set(bT); bath.led.material.emissiveIntensity = tS - bT > 0.4 ? 1.6 : bT > 30 ? 0.35 : 0.05;
    for (let i = 0; i < 6; i++) { if (bT < 5) put(ice, i, -4.4 + (i % 3) * 0.55 + 0.05 * Math.sin(tt + i), 1.18 + 0.02 * Math.sin(tt * 1.7 + i), -0.05 + Math.floor(i / 3) * 0.9, 0.22, 0.18, 0.22); else hide(ice, i); }
    U(ice);
    const sa = clamp((bT - 55) / 25, 0, 1);
    for (let i = 0; i < NSt; i++) { if (i >= NSt * sa) { hide(steam, i); continue; } const p = (tt * 0.35 + hash(i)) % 1;
      put(steam, i, -2.6 + (hash(i + 7) - 0.5) * 3.8, 1.3 + p * 1.3, 0.3 + (hash(i + 13) - 0.5) * 1.8, 0.07 + p * 0.14); }
    U(steam);
    const A = curA(), hr = mix("#f8fafc", "#eab308", A / 1.4); if (hr !== hexR) { hexR = hr; rt.setColor(hr, 0.6 + 0.3 * clamp(A / 1.4, 0, 1)); }
    const tg = as ? 1 - Math.exp(-kd(as.e, as.T) * as.t) : lastFa != null ? 1 - lastFa : 0; uD += (tg - uD) * Math.min(1, dt * 2);
    const amp = 0.012 + 0.035 * clamp(bT / 80, 0, 1), pp = [];
    for (let i = 0; i < NB; i++) { const f = FOLD[i], u = UNF[i];
      const x = lerp(f[0], u[0], uD) + amp * Math.sin(tt * 7 + i * 1.3), y = lerp(f[1], u[1], uD) + amp * Math.sin(tt * 6.1 + i * 2.1), z = lerp(f[2], u[2], uD) + amp * Math.sin(tt * 5.3 + i * 0.7);
      put(bead, i, x, y, z, 0.085); pp.push(x, y, z); if (i) rod(link, i - 1, pp[3 * i - 3], pp[3 * i - 2], pp[3 * i - 1], x, y, z, 0.025); }
    U(bead); U(link);
    ph3 += dt * 0.9 * Math.sqrt(TK(bT) / 298);
    for (let i = 0; i < NS; i++) { const h1 = hash(i * 3 + 1), h2 = hash(i * 3 + 2), h3 = hash(i * 3 + 3);
      put(subm, i, MV[0] + 1.25 * Math.sin(ph3 * (0.6 + h1) + h2 * 6), MV[1] + 0.7 * Math.sin(ph3 * (0.5 + h2) + h3 * 6), MV[2] + 1.0 * Math.sin(ph3 * (0.55 + h3) + h1 * 6), 0.055); }
    const np = Math.round(NS * clamp(A / 1.5, 0, 1)); if (np !== nProd) { nProd = np; for (let i = 0; i < NS; i++) subm.setColorAt(i, X.col(i < np ? "#facc15" : "#e2e8f0")); }
    U(subm);
  }
  function screens() {
    const A = curA(), e = as ? as.e : P.enz, t = as ? as.T : +P.T, key = [nf(bT, 1), nf(A, 3), as ? nf(as.t, 1) : "-", e, t].join("|");
    if (key === scrK) return; scrK = key;
    bath.scr.set([`${nf(bT, 1)} °C`]);
    spec.scr.set([`A₄₂₀ ${nf(A, 3)}`, as ? (as.k === "a" ? `${nf(as.t, 1)} / ${as.ta} мин` : `халаалт ${nf(as.t, 0)} мин`) : "бэлэн", EZ[e].sh]);
    lbA.set(`${EZ[e].sh} · ${nf(t, 0)} °C · A ${nf(A, 2)}`);
  }

  const I = {
    title: "Ферментийн идэвх ба температур: Q₁₀, оновчтой температур, дулааны денатурац",
    goal: "Гурван эх үүсвэрийн β-галактозидазын идэвхийг 0–80 °C-т ONPG-ийн задралаар (A₄₂₀) хэмжиж <b>v–T муруй</b>, <b>Q₁₀</b> ба Аррениусын <b>E<sub>a</sub></b>-г тодорхойлох; " +
      "урьдчилан халаах цувааны үлдэгдэл идэвхээс <b>денатурацын хурдны тогтмол k<sub>d</sub></b>, хагас идэвхгүйжих хугацаа <b>t½</b>-ийг олох; сорилын хугацаа «оновчтой температур»-т " +
      "хэрхэн нөлөөлдгийг харуулж, <b>хүйтэнд дасан зохицсон ба халуун тэсвэртэй</b> ферментийг харьцуулах.",
    kit: ["Усан банн-термостат 0–80 °C (±0.1 °C), мөстэй ус", "Спектрофотометр 420 нм, 1 см кювет", "ONPG (о-нитрофенил-β-D-галактопиранозид) 2 мМ, фосфатын буфер pH 7.0",
      "Na₂CO₃ 1 М — урвал зогсоох уусмал (о-нитрофенолыг шар фенолят болгоно)", "β-галактозидаза: психрофил, мезофил, термофил бактериас (тус бүр ижил уургийн хэмжээ)",
      "Автомат пипетк, секундомер, сорьцны тавиур, урьдчилан халаах 7 сорьц"],
    theory: "<p><b>Аррениус:</b> k = A·e<sup>−E<sub>a</sub>/RT</sup>; ln k = ln A − E<sub>a</sub>/(R·T) → ln v ба 1/T шулуун, налалт −E<sub>a</sub>/R. " +
      "<b>Q₁₀</b> = k(T + 10)/k(T) = exp(10·E<sub>a</sub>/(R·T·(T + 10))) — ихэнх ферментэд 1.5–3.</p>" +
      "<p><b>Дулааны денатурац</b> — уургийн орон зайн бүтэц (устөрөгчийн холбоо, гидрофоб харилцан үйлчлэл) задрах 1-р эрэмбийн процесс: dE/dt = −k<sub>d</sub>·E, " +
      "E = E₀·e<sup>−k<sub>d</sub>t</sup>, t½ = ln2/k<sub>d</sub>; k<sub>d</sub> нь T-ээс маш хүчтэй хамаарна (идэвхжлийн энерги 200–450 кЖ/моль).</p>" +
      "<p>Тогтсон хугацааны (t) сорилд үүссэн бүтээгдэхүүн: A(t) = k·(1 − e<sup>−k<sub>d</sub>t</sup>)/k<sub>d</sub>. Иймд «оновчтой температур» нь катализын хурдасгал ба денатурацын " +
      "өрсөлдөөний үр дүн бөгөөд сорил урт байх тусам бага T руу шилжинэ. Идэвх v = ΔA/(ε·l·t), ε₄₂₀(о-нитрофенол) ≈ 4.5 мМ⁻¹·см⁻¹ (сургалтын утга).</p>" +
      "<p>Психрофил фермент: уян хатан идэвхт төв, бага E<sub>a</sub>, бага Q₁₀, бага тогтвортой байдал; термофил: давсны гүүр, пролин, гидрофоб цөм их — хатуу бүтэц, " +
      "өндөр T-д л идэвхтэй. Ферментийн бүх параметр — сургалтын утга (seed-ээр бага зэрэг ялгаатай).</p>",
    safety: "ONPG ба о-нитрофенол арьс, нүд цочрооно — бээлий, хамгаалах шил зүүнэ. Na₂CO₃ 1 М шүлтлэг — нүдэнд хүргэхгүй, асгарвал их усаар угаана. " +
      "60 °C-аас дээш усан банн түлэгдэл үүсгэнэ — сорьцыг хямсаагаар авч, уур руу нүүрээ ойртуулахгүй. Бактерийн гаралтай фермент, хаягдлыг автоклавлаж эсвэл гипохлоритоор халдваргүйжүүлнэ.",
    steps: ["Фермент ба термостатын температурыг сонгоно (0–80 °C)",
      "«Сорил эхлүүлэх»: ONPG-д фермент нэмж, тогтсон хугацааны дараа Na₂CO₃-аар зогсоож A₄₂₀-г хэмжинэ; «Цуваа» — 0–80 °C-т 10° алхмаар",
      "Оргилын орчимд 2–5 °C алхмаар нэмж хэмжинэ; сорилын хугацааг (жишээ нь 2 ба 20 мин) өөрчилж харагдах T_opt шилжихийг ажиглана",
      "Хүйтэн мужид T ба T + 10 °C-д хэмжээд «Q₁₀ тооцоолох»; «Аррениус» графикаас E_a-г олно",
      "«Урьдчилан халаах цуваа»: ферментийг T-д 0–30 мин барьж, үлдэгдэл идэвхээс k_d ба t½-ийг тодорхойлно",
      "Гурван ферментийг харьцуулж «Дүгнэлт» гаргана"],
    params: [
      { k: "enz", n: "Фермент", opts: KEYS.map((k) => [k, EZ[k].n]), v: "meso" },
      { k: "T", n: "Термостатын температур", u: "°C", min: 0, max: 80, step: 1, v: 25 },
      { k: "ta", n: "Сорилын хугацаа", u: "мин", min: 2, max: 20, step: 1, v: 10 },
      { k: "gr", n: "График", opts: [["vT", "Идэвх–температур (v–T)"], ["arr", "Аррениус: ln v – 1000/T"], ["inact", "Идэвхгүйжилт: ln(A/A₀) – t"]], v: "vT" },
    ],
    actions: [{ k: "run", n: "Сорил эхлүүлэх", icon: "play", pri: true }, { k: "batch", n: "Цуваа 0–80 °C (10° алхам)", icon: "zap" },
      { k: "q10", n: "Q₁₀ тооцоолох (T ба T+10)", icon: "info" }, { k: "inact", n: "Урьдчилан халаах цуваа (t½)", icon: "fire" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "T, °C", y: "v, мкМ/мин", type: "both", xr: [0, 80], series: KEYS.map((k) => ({ n: EZ[k].sh, c: EZ[k].c })) },
    cols: ["Хэмжилт", "Фермент", "T, °C", "t, мин", "A₄₂₀", "v, мкМ/мин", "Тайлбар"],
    view: { pos: [1.2, 7.4, 15.4], target: [1.2, 1.4, 0] },
    reset() {
      seed = newSeed(); seedPar(); recs = []; inact = []; q10s = []; as = null; nm = 0; lastA = 0; lastFa = null; uD = 0; nProd = -1; scrK = "";
      aliq.forEach((v) => v.setColor("#f8fafc", 0.5)); X.clearRows(); X.result(null); setChart(); screens();
    },
    onParam(k) { if (k === "gr" || k === "ta" || k === "enz") setChart(); if (k === "T" || k === "enz") X.step(0); },
    onAction(k) {
      if (k === "chk") { summary(); return; }
      if (as) { X.note("Хэмжилт явж байна — дуусахыг хүлээнэ үү", true); return; }
      if (k === "run") startRun(+P.T, false);
      else if (k === "batch") { X.setParam("T", BATCH[0]); startRun(BATCH[0], true, BATCH.slice(1)); X.setParam("gr", "vT"); setChart(); }
      else if (k === "q10") doQ10();
      else if (k === "inact") startInact();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (as) {
        if (as.k === "a") { as.t = Math.min(as.ta, as.t + dt * as.ta / (as.fast ? 0.5 : 2.6)); if (as.t >= as.ta) finishRun(); }
        else { as.t = Math.min(30, as.t + dt * 30 / 3.2); while (as && as.n < TPRE.length && as.t >= TPRE[as.n]) sampleInact(); if (as && as.n >= TPRE.length) finishInact(); }
      }
      anim3D(dt); if (g10(dt)) screens();
    },
    read() {
      const e = as ? as.e : P.enz, t = as ? as.T : +P.T, fa = as ? Math.exp(-kd(as.e, as.T) * as.t) : lastFa, lr = recs[recs.length - 1], lq = q10s[q10s.length - 1], li = inact[inact.length - 1];
      return [["Фермент", EZ[e].sh], ["Термостат", nf(t, 0), "°C"], ["Явц", as ? `${nf(as.t, 1)} / ${as.ta}` : "бэлэн", as ? "мин" : ""], ["A₄₂₀", nf(curA(), 3)],
        ["Сүүлийн v", lr ? nf(lr.v, 2) : "—", lr ? "мкМ/мин" : ""], ["Идэвхтэй фермент", fa == null ? "—" : nf(100 * fa, 0), fa == null ? "" : "%"],
        ["Q₁₀", lq ? nf(lq.q, 2) : "—"], ["t½", li ? thTxt(li) : "—", li ? "мин" : ""]];
    },
    busy: () => !!as,
    snap: () => ({ sd: seed, nm, lA: lastA, lF: lastFa, r: recs.map((r) => [KEYS.indexOf(r.e), r.T, r.ta, r.A, r.v]),
      i: inact.map((r) => [KEYS.indexOf(r.e), r.T, r.kd, r.r2, r.n, r.pts]), q: q10s.map((q) => [KEYS.indexOf(q.e), q.t1, q.ta, q.q]),
      a: as ? { k: as.k, e: KEYS.indexOf(as.e), T: as.T, ta: as.ta, t: as.t, f: as.f, b: as.b, q: as.q, n: as.n, p: as.pts, x: as.fast } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, 1) >>> 0; seedPar(); nm = int(s.nm, 0, 1e6, 0); lastA = num(s.lA, 0, 10, 0); lastFa = s.lF == null ? null : num(s.lF, 0, 1, 0);
      const ek = (v) => KEYS[int(v, 0, KEYS.length - 1, 0)], pts = (a) => pickArr(a, TPRE.length).filter(Array.isArray).map((p) => [num(p[0], 0, 30, 0), num(p[1], 0, 200, 0)]);
      recs = pickArr(s.r, 150).filter(Array.isArray).map((a) => ({ e: ek(a[0]), T: int(a[1], 0, 80, 25), ta: int(a[2], 2, 20, 10), A: num(a[3], 0, 10, 0), v: num(a[4], 0, 1e4, 0) }));
      inact = pickArr(s.i, 8).filter(Array.isArray).map((a) => ({ e: ek(a[0]), T: int(a[1], 0, 80, 25), kd: a[2] == null ? null : num(a[2], 0, 100, 0), r2: num(a[3], 0, 1, 0), n: int(a[4], 0, 7, 0), pts: pts(a[5]) }));
      q10s = pickArr(s.q, 12).filter(Array.isArray).map((a) => ({ e: ek(a[0]), t1: int(a[1], 0, 70, 20), ta: int(a[2], 2, 20, 10), q: num(a[3], 0, 100, 1) }));
      const a = s.a; as = null;
      if (a && typeof a === "object" && (a.k === "a" || a.k === "i")) {
        as = { k: a.k, e: ek(a.e), T: int(a.T, 0, 80, 25), ta: a.k === "i" ? 30 : int(a.ta, 2, 20, 10), t: num(a.t, 0, 30, 0), f: num(a.f, 0.5, 1.5, 1), b: num(a.b, -0.1, 0.1, 0),
          q: Array.isArray(a.q) ? a.q.slice(0, 9).map((v) => int(v, 0, 80, 0)) : null, n: int(a.n, 0, TPRE.length, 0), pts: pts(a.p), fast: a.x === true };
        if (as.k === "i") { as.n = Math.min(as.n, as.pts.length); as.pts.forEach((p, i) => aliq[i].setColor(mix("#f8fafc", "#eab308", p[1] / 100), 0.65)); }
      }
      scrK = ""; setChart(); screens();
    },
    dispose() {},
  };
  return I;
};

/* ======================= phenz — ферментийн идэвх ба pH: иончлол, хонх муруй, буфер сонголт ======================= */
M.phenz = (X) => {
  const P = X.p;
  const EZ = {
    pep: { n: "Пепсин (ходоодны)", sh: "Пепсин", c: "#d97706", pK: [1.3, 3.3], irr: [0, 6.5], V: 0.12, wl: 280, pc: "#cbd5e1", sub: "гемоглобин → TCA-д уусах пептид (280 нм)",
      g: [["Asp32 –COO⁻", "acid"], ["Asp215 –COOH", "acid"]] },
    amy: { n: "α-Амилаза (шүлсний)", sh: "Амилаза", c: "#7c3aed", pK: [5.6, 8.0], irr: [4.0, 10.5], V: 0.1, wl: 540, pc: "#c2410c", sub: "цардуул → бууруулагч сахар (DNS, 540 нм)",
      g: [["Asp197 –COO⁻", "acid"], ["Glu233 –COOH", "acid"]] },
    tryp: { n: "Трипсин (нойр булчирхайн)", sh: "Трипсин", c: "#0891b2", pK: [6.9, 9.6], irr: [1.8, 11.5], V: 0.08, wl: 410, pc: "#eab308", sub: "BAPNA → п-нитроанилин (410 нм)",
      g: [["His57 имидазол", "his"], ["Ile16 –NH₃⁺", "amine"]] },
    alp: { n: "Шүлтлэг фосфатаза", sh: "Ш. фосфатаза", c: "#be123c", pK: [8.9, 11.0], irr: [5.0, 12.5], V: 0.15, wl: 405, pc: "#facc15", sub: "pNPP → п-нитрофенол (405 нм)",
      g: [["Zn²⁺–OH₂", "water"], ["Arg166 гуанидин", "amine"]] },
  };
  const KEYS = Object.keys(EZ);
  const BUF = {
    kh: { n: "KCl–HCl", sh: "KCl·HCl", pK: [], lo: 1.0, hi: 2.2, c: "#b91c1c" }, gh: { n: "Глицин–HCl", sh: "Gly·HCl", pK: [2.35, 9.78], lo: 2.2, hi: 3.6, c: "#c2410c" },
    ci: { n: "Цитрат", sh: "Цитрат", pK: [3.13, 4.76, 6.4], lo: 3.0, hi: 6.2, c: "#a16207" }, ac: { n: "Ацетат", sh: "Ацетат", pK: [4.76], lo: 3.7, hi: 5.6, c: "#4d7c0f" },
    ph: { n: "Фосфат", sh: "Фосфат", pK: [2.15, 7.2, 12.35], lo: 5.8, hi: 8.0, c: "#15803d" }, tr: { n: "Трис–HCl", sh: "Трис", pK: [8.07], lo: 7.0, hi: 9.0, c: "#0e7490" },
    gn: { n: "Глицин–NaOH", sh: "Gly·NaOH", pK: [2.35, 9.78], lo: 8.6, hi: 10.6, c: "#1d4ed8" }, ca: { n: "Карбонат–бикарбонат", sh: "Карбонат", pK: [6.35, 10.33], lo: 9.2, hi: 10.8, c: "#6d28d9" },
    kn: { n: "KCl–NaOH", sh: "KCl·NaOH", pK: [], lo: 11.0, hi: 12.5, c: "#7e22ce" },
  };
  const BK = Object.keys(BUF), CB = 0.05, KW = 1e-14, DACID = 0.8;
  let seed = 1, par = {};
  function seedPar() { const r = rng(seed), u = () => r() * 2 - 1; for (const k of KEYS) { const e = EZ[k]; par[k] = { pK: [e.pK[0] + 0.15 * u(), e.pK[1] + 0.15 * u()], V: e.V * (1 + 0.05 * u()) }; } }
  const fr = (k, pH) => { const [a, b] = par[k].pK, x1 = 10 ** (a - pH), x2 = 10 ** (pH - b), s = 1 + x1 + x2; return [x1 / s, 1 / s, x2 / s]; }; // EH₂, EH (идэвхтэй), E
  const beta = (b, pH) => { const H = 10 ** -pH; let s = H + KW / H; for (const pk of BUF[b].pK) { const Ka = 10 ** -pk; s += CB * Ka * H / (Ka + H) ** 2; } return 2303 * s; }; // мМ/pH
  const kIrr = (k, pH) => { const [lo, hi] = EZ[k].irr, d = Math.max(0, lo - pH, pH - hi); return 0.12 * d * d; }; // мин⁻¹ (сургалтын)
  const inhib = (k, b) => (k === "alp" && b === "ph" ? 0.3 : k === "alp" && b === "ci" ? 0.5 : 1);
  const optPH = (k) => (par[k].pK[0] + par[k].pK[1]) / 2;
  const theta = (pk, pH) => 1 / (1 + 10 ** (pH - pk));
  function model(k, b, pH0) {
    const dpH = clamp(-DACID / beta(b, pH0), -3, 3); let f = 0;
    for (let i = 0; i <= 4; i++) f += fr(k, pH0 + dpH * i / 4)[1] * (i === 0 || i === 4 ? 0.5 : 1); f /= 4;
    const ki = kIrr(k, pH0 + dpH / 2), irr = ki * 10 < 1e-6 ? 1 : (1 - Math.exp(-ki * 10)) / (ki * 10);
    return { v: par[k].V * f * irr * inhib(k, b), pH1: pH0 + dpH, dpH };
  }

  /* ---- 3D ---- */
  const bath = bathRig(X, -4.6, 0.35, 3.3, 2.3, "Усан банн 37 °C — сорилын температур");
  KEYS.forEach((k, i) => { const v = X.vessel("tube", { r: 0.14, h: 1.45, color: "#eef2ff", op: 0.5, level: 0.62 }); X.add(v.g, -5.8 + i * 0.48, 0.85, -0.35);
    const cap = X.cyl(0.155, 0.155, 0.12, EZ[k].c, { r: 0.4 }); cap.position.y = 1.45; v.g.add(cap); X.tag(v.g, `Ферментийн уусмал — ${EZ[k].sh}`); });
  const rt = X.vessel("tube", { r: 0.24, h: 1.9, color: "#f8fafc", op: 0.55, level: 0.62 }); X.add(rt.g, -3.7, 0.9, 0.7); X.tag(rt.g, "Урвалын сорьц (буфер + субстрат + фермент)");
  const hp = X.hotplate({}); X.add(hp.g, -1.3, 0, 0.75); X.tag(hp.g, "Соронзон хутгагч");
  const bk = X.vessel("beaker", { r: 0.55, h: 1.1, color: "#e0f2fe", op: 0.35, level: 0.55 }); X.add(bk.g, -1.3, hp.topY, 0.75); X.tag(bk.g, "Буфер уусмал (pH тохируулах)");
  X.add(X.cyl(0.05, 0.05, 1.9, "#e2e8f0", { r: 0.2 }), -1.12, 0.95, 0.7); X.add(X.cyl(0.08, 0.08, 0.4, "#1f2937"), -1.12, 2.85, 0.7);
  const phm = X.device({ w: 1.7, h: 1.0, d: 1.3, label: "pH-метр", screen: { w: 1.3, h: 0.44, y: 0.68, px: 256 } }); X.add(phm.g, 1.4, 0, -1.05, -0.2); X.tag(phm.g, "pH-метр (шилэн электрод)");
  X.wire([-1.12, 3.2, 0.7], [0.7, 0.9, -0.9], "#1f2937", { sag: 0.9 });
  const spec = X.device({ w: 2.2, h: 1.1, d: 1.6, label: "Спектрофотометр", screen: { w: 1.7, h: 0.5, y: 0.76, px: 320 } }); X.add(spec.g, 1.0, 0, 1.75, -0.15); X.tag(spec.g, "Спектрофотометр (280–540 нм)");
  const ring = new T.Mesh(new T.TorusGeometry(0.36, 0.035, 8, 32), own(X, "#22c55e", { e: "#22c55e", ei: 0.9 })); ring.rotation.x = -Math.PI / 2; X.g.add(ring);
  const BXp = (i) => -6.8 + i * 0.86;
  BK.forEach((b, i) => { const g = X.bottle({ label: BUF[b].sh, color: BUF[b].c, h: 0.95, r: 0.27 }); X.add(g, BXp(i), 0, -2.6);
    X.tag(g, `${BUF[b].n} буфер (${BUF[b].lo}–${BUF[b].hi}) — дарж сонгох`, () => { X.setParam("buf", b); onP("buf"); }); });
  // идэвхт төв: хоёр үлдэгдэл, субстрат, цэнэгийн гало
  const AS = [4.0, 2.4, -1.4], asg = new T.Group(); X.add(asg, AS[0], AS[1], AS[2]);
  const dome = X.sphere(1, own(X, "#cbd5e1", { op: 0.4, r: 0.6 }), { seg: 28 }); dome.scale.set(1.9, 0.55, 1.1); dome.position.set(0, -1.05, 0); asg.add(dome); X.tag(dome, "Ферментийн гадаргуу (идэвхт төвийн ховил)");
  const mv = molView(X, asg, 20, 20, 0.42);
  const halo = [0, 1].map(() => { const m = new T.Mesh(new T.SphereGeometry(1, 16, 12), own(X, "#ef4444", { op: 0, r: 0.4 })); m.scale.setScalar(0.32); asg.add(m); return m; });
  const subs = X.box(0.75, 0.12, 0.12, "#a3a3a3", { r: 0.4 }); subs.position.set(-0.37, 0.25, 0); asg.add(subs); X.tag(subs, "Субстрат (пептид / цардуул / фосфат эфир)");
  const glow = new T.Mesh(new T.SphereGeometry(0.22, 14, 10), own(X, "#22c55e", { e: "#22c55e", ei: 1.2, op: 0 })); glow.position.set(0, 0.3, 0); asg.add(glow);
  // хэлбэрийн популяц: 48 молекул (EH₂ улбар, EH ногоон, E хөх)
  const PN = 48, PD = [4.4, 0.18, 1.65];
  X.add(X.cyl(1.3, 1.3, 0.14, X.glass(), { seg: 40 }), PD[0], 0, PD[2]); X.add(X.cyl(1.24, 1.24, 0.06, "#e0f2fe", { seg: 40, op: 0.6 }), PD[0], 0.02, PD[2]);
  const tok = imesh(X, new T.SphereGeometry(1, 12, 8), own(X, "#ffffff", { r: 0.35 }), PN, null, "#16a34a"); X.tag(tok, "Ферментийн молекулууд: ногоон — идэвхтэй EH, улбар — EH₂, хөх — E");
  const TP = Array.from({ length: PN }, (_, i) => { const r = 1.05 * Math.sqrt((i + 0.5) / PN), a = i * 2.39996; return [PD[0] + r * Math.cos(a), PD[2] + r * Math.sin(a)]; });
  X.label("Идэвхт төв", [AS[0], AS[1] + 1.5, AS[2]]); X.label("Молекулын хэлбэрүүд", [PD[0], 0.75, PD[2] + 0.4]); const lbB = X.label("", [BXp(0), 1.6, -2.6]);
  const lbR = [0, 1].map((i) => X.label("", [AS[0] + (i ? 1.1 : -1.1), AS[1] + (i ? -0.8 : 0.6), AS[2] + 0.4])); // босоогоор зөрүүлж давхцахгүй

  function resAtoms(type, side, th) { // side −1 — зүүн (төв рүү +x), +1 — баруун; th — протонжсон хэсэг
    const s = -side, at = [], bd = [], p3 = (x, y, z = 0) => [s * x, y, z], add = (el, p, sc = 1) => (at.push([el, p[0], p[1], p[2], sc]), at.length - 1);
    const ca = add("C", p3(-3.0, -1.7)), cb = add("C", p3(-2.2, -0.75)); bd.push([ca, cb]); let hp;
    if (type === "acid") { const cg = add("C", p3(-1.15, -0.35)), o1 = add("O", p3(-0.75, 0.75, 0.3)), o2 = add("O", p3(-0.4, -1.15, -0.2)), h = add("H", p3(0.5, -0.95, -0.2), th);
      bd.push([cb, cg], [cg, o1], [cg, o2], [o2, h]); hp = o2; }
    else if (type === "his") { const c = [-0.95, -0.3], r = 0.72, ang = [180, 108, 36, -36, -108].map((a) => a * Math.PI / 180), el = ["C", "N", "C", "N", "C"];
      const ix = ang.map((a, i) => add(el[i], p3(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)))); bd.push([cb, ix[0]]); for (let i = 0; i < 5; i++) bd.push([ix[i], ix[(i + 1) % 5]]);
      const hd = add("H", p3(c[0] + 1.55 * Math.cos(ang[1]), c[1] + 1.55 * Math.sin(ang[1]))), he = add("H", p3(c[0] + 1.6 * Math.cos(ang[3]), c[1] + 1.6 * Math.sin(ang[3])), th);
      bd.push([ix[1], hd], [ix[3], he]); hp = ix[3]; }
    else if (type === "amine") { const n = add("N", p3(-1.15, -0.3)); bd.push([cb, n]);
      [[-1.2, 0.7, 0.3, 1], [-0.75, -0.95, 0.6, 1], [-0.2, -0.15, -0.35, th]].forEach(([x, y, z, sc]) => bd.push([n, add("H", p3(x, y, z), sc)])); hp = n; }
    else { const zn = add("Zn", p3(-1.55, -0.45)), o = add("O", p3(-0.3, 0.05)); bd.push([cb, zn], [zn, o]);
      [[-2.0, 0.55, 0.6], [-1.9, -1.35, -0.6]].forEach((q) => bd.push([zn, add("N", q.map((v, i) => (i ? v : s * v)))]));
      bd.push([o, add("H", p3(0.2, 0.85, 0.3))], [o, add("H", p3(0.45, -0.55, -0.3), th)]); hp = o; }
    return { at, bd, hp: at[hp] };
  }
  let drawK = "", popK = "";
  function drawSite(force) {
    const k = P.enz, pH = +P.pH, key = k + "|" + pH; if (key === drawK && !force) return; drawK = key;
    const e = EZ[k], at = [], bd = [];
    e.g.forEach(([nm, type], i) => {
      const th = theta(par[k].pK[i], pH), R = resAtoms(type, i ? 1 : -1, th), off = at.length; R.at.forEach((a) => at.push(a)); R.bd.forEach((b) => bd.push([b[0] + off, b[1] + off]));
      const neg = type === "acid" || type === "water", q = neg ? 1 - th : th, hm = halo[i];
      hm.material.color.copy(X.col(neg ? "#ef4444" : "#3b82f6")); hm.material.opacity = 0.45 * q; hm.position.set(R.hp[1] * 0.42, R.hp[2] * 0.42, R.hp[3] * 0.42); hm.visible = q > 0.02;
      lbR[i].set(`${nm}: ${neg ? (q > 0.5 ? "цэнэгтэй (−)" : "саармаг") : q > 0.5 ? "цэнэгтэй (+)" : "саармаг"} ${nf(100 * q, 0)} %`);
    });
    mv.draw(at, bd);
  }
  function drawPop() {
    const f = fr(P.enz, +P.pH), n0 = Math.round(PN * f[0]), n1 = Math.round(PN * f[1]), key = n0 + "|" + n1; if (key === popK) return; popK = key;
    for (let i = 0; i < PN; i++) tok.setColorAt(i, X.col(i < n0 ? "#f59e0b" : i < n0 + n1 ? "#16a34a" : "#3b82f6"));
  }

  /* ---- төлөв ---- */
  let recs = [], fits = {}, revs = [], as = null, nm = 0, last = null, tt = 0, hexR = "", scrK = "";
  const g10 = gate(10);
  const goodOf = (b, k, dpH) => Math.abs(dpH) < 0.1 && inhib(k, b) === 1;
  function startAssay(pH0, q) {
    const k = P.enz, b = P.buf, m = model(k, b, pH0);
    as = { k: "a", e: k, b, pH: pH0, t: 0, dur: q ? 0.55 : 2.2, v: Math.max(0, m.v * (1 + 0.025 * nz(seed, nm)) + 0.0012 * nz(seed, nm + 40000)), pE: m.pH1 + 0.02 * nz(seed, nm + 80000), dpH: m.dpH, q: q || null };
    nm++;
  }
  function finishAssay() {
    const a = as, good = goodOf(a.b, a.e, a.dpH), r = { e: a.e, b: a.b, pH: +a.pH.toFixed(2), pE: +a.pE.toFixed(2), v: +a.v.toFixed(4), good };
    recs.push(r); if (recs.length > 160) recs.shift(); last = r;
    const why = good ? "✓ буфер тохиромжтой" : inhib(a.e, a.b) < 1 ? `✗ ${BUF[a.b].n} — ${a.b === "ph" ? "фосфат бүтээгдэхүүний саатуулагч" : "цитрат Zn²⁺-ийг хелатжуулна"}` : `✗ pH гулссан ${sgn(a.pE - a.pH, 2)}`;
    X.row(["Сорил", EZ[a.e].sh, BUF[a.b].n, r.pH, r.pE, r.v, why]);
    const q = a.q; as = null;
    if (q && q.length) { X.setParam("pH", q[0]); drawSite(); drawPop(); startAssay(q[0], q.slice(1)); } else X.sync();
    X.step(2); if (KEYS.filter((k) => recs.filter((x) => x.e === k && x.good).length >= 5).length >= 2) X.step(3); setChart();
  }
  function fitPK(k) {
    const d = recs.filter((r) => r.e === k && r.good); if (d.length < 6) return null;
    const vm = Math.max(...d.map((r) => r.v)) || 1, y = d.map((r) => r.v / vm), x = d.map((r) => r.pH), n = x.length, f = new Float64Array(n);
    const sse = (a, b) => { let sfy = 0, sff = 0; for (let i = 0; i < n; i++) { f[i] = 1 / (1 + 10 ** (a - x[i]) + 10 ** (x[i] - b)); sfy += f[i] * y[i]; sff += f[i] * f[i]; }
      const V = sff > 0 ? sfy / sff : 0; let s = 0; for (let i = 0; i < n; i++) s += (y[i] - V * f[i]) ** 2; return [s, V]; };
    let best = [Infinity, 0, 0, 0];
    for (let a = 0; a <= 12.001; a += 0.1) for (let b = a + 0.3; b <= 13.5; b += 0.1) { const [s, V] = sse(a, b); if (s < best[0]) best = [s, a, b, V]; }
    const a0 = best[1], b0 = best[2];
    for (let a = a0 - 0.1; a <= a0 + 0.1001; a += 0.01) for (let b = b0 - 0.1; b <= b0 + 0.1001; b += 0.01) { if (b < a + 0.2) continue; const [s, V] = sse(a, b); if (s < best[0]) best = [s, a, b, V]; }
    return { pK1: +best[1].toFixed(2), pK2: +best[2].toFixed(2), V: +(best[3] * vm).toFixed(4), n };
  }
  function doFit() {
    const k = P.enz, f = fitPK(k);
    if (!f) { X.note(`${EZ[k].sh}: тохиромжтой буфертэй дор хаяж 6 хэмжилт хэрэгтэй (одоо ${recs.filter((r) => r.e === k && r.good).length})`, true); return; }
    fits[k] = f; X.row(["Тохируулга", EZ[k].sh, "—", f.pK1, f.pK2, f.V, `pKa₁ ${nf(f.pK1, 2)}, pKa₂ ${nf(f.pK2, 2)} → pH_opt ${nf((f.pK1 + f.pK2) / 2, 2)} (${f.n} цэг)`]);
    X.note(`${EZ[k].sh}: pKa₁ = ${nf(f.pK1, 2)}, pKa₂ = ${nf(f.pK2, 2)}, pH_opt = ${nf((f.pK1 + f.pK2) / 2, 2)}`); X.step(4); X.setParam("gr", "frac"); setChart(); X.sync();
  }
  function finishRev() {
    const a = as, res = clamp(100 * Math.exp(-15 * kIrr(a.e, a.pH)) * (1 + 0.02 * nz(seed, nm)), 0, 110); nm++;
    const r = { e: a.e, pH: +a.pH.toFixed(2), res: +res.toFixed(1) }; revs.push(r); if (revs.length > 20) revs.shift(); as = null;
    X.row(["Буцах сорил", EZ[a.e].sh, "15 мин барьсан", r.pH, +optPH(a.e).toFixed(1), "—", res >= 85 ? `үлдэгдэл ${nf(res, 0)} % — буцдаг (иончлол)` : `үлдэгдэл ${nf(res, 0)} % — буцалтгүй денатурац`]);
    X.note(res >= 85 ? `pH ${nf(r.pH, 1)}: идэвх сэргэсэн (${nf(res, 0)} %) — бууралт нь зөвхөн иончлолоос` : `pH ${nf(r.pH, 1)}: идэвх сэргээгүй (${nf(res, 0)} %) — уураг буцалтгүй задарсан`, res < 85);
    X.step(4); X.sync();
  }
  function setChart() {
    const g = P.gr, e = P.enz;
    if (g === "buf") {
      X.chartCfg({ x: "pH", y: "β, мМ/pH", type: "line", logy: true, fit: false, xr: [1, 13], yr: [0.01, 1000], lines: [{ x: +P.pH, n: "pH", c: "#64748b" }, { y: DACID / 0.1, n: "β ≥ 8: гулсалт < 0.1", c: "#16a34a" }],
        series: [{ n: BUF[P.buf].n, c: "#0891b2" }] });
      const pts = []; for (let p = 1; p <= 13.001; p += 0.1) pts.push([+p.toFixed(1), +beta(P.buf, p).toPrecision(4)]); X.plotSet(0, pts); return;
    }
    if (g === "frac") {
      const f = fits[e], d = recs.filter((r) => r.e === e && r.good), vm = Math.max(1e-9, ...d.map((r) => r.v));
      X.chartCfg({ x: "pH", y: "Хувь, %", type: "line", logy: false, fit: false, xr: [1, 13], yr: [0, 105], lines: f ? [{ x: f.pK1, n: "pKa₁", c: "#f59e0b" }, { x: f.pK2, n: "pKa₂", c: "#2563eb" }] : [],
        series: [{ n: "EH₂", c: "#f59e0b" }, { n: "EH (идэвхтэй)", c: "#16a34a" }, { n: "E", c: "#3b82f6" }, { n: "Хэмжилт", c: "#0f172a" }] });
      if (f) {
        const a = [[], [], []];
        for (let p = 1; p <= 13.001; p += 0.2) { const x1 = 10 ** (f.pK1 - p), x2 = 10 ** (p - f.pK2), s = 1 + x1 + x2, q = +p.toFixed(1);
          a[0].push([q, +(100 * x1 / s).toFixed(1)]); a[1].push([q, +(100 / s).toFixed(1)]); a[2].push([q, +(100 * x2 / s).toFixed(1)]); }
        a.forEach((pt, i) => X.plotSet(i, pt));
      }
      // хэмжсэн идэвх → α_EH (тохируулсан V-д хуваана): v = V·α_EH
      const sc = f && f.V > 0 ? 100 / f.V : 100 / vm;
      X.plotSet(3, d.map((r) => [r.pH, +Math.min(105, r.v * sc).toFixed(1)]).sort((a, b) => a[0] - b[0]));
      return;
    }
    X.chartCfg({ x: "pH", y: "Харьцангуй идэвх, %", type: "both", logy: false, fit: false, xr: [1, 12.5], yr: [0, 110], lines: [],
      series: KEYS.map((k) => ({ n: EZ[k].sh, c: EZ[k].c })).concat([{ n: "Буфер тохиромжгүй", c: "#94a3b8" }]) });
    KEYS.forEach((k, i) => { const d = recs.filter((r) => r.e === k && r.good), m = Math.max(1e-9, ...d.map((r) => r.v)); X.plotSet(i, d.map((r) => [r.pH, +(100 * r.v / m).toFixed(1)]).sort((a, b) => a[0] - b[0])); });
    const dg = recs.filter((r) => r.e === e && r.good), mg = Math.max(1e-9, ...dg.map((r) => r.v));
    X.plotSet(4, recs.filter((r) => r.e === e && !r.good).map((r) => [r.pH, +Math.min(110, 100 * r.v / mg).toFixed(1)]).sort((a, b) => a[0] - b[0]));
  }
  function summary() {
    const best = KEYS.map((k) => { const d = recs.filter((r) => r.e === k && r.good), ps = d.map((r) => r.pH), [a, b] = par[k].pK;
      return { k, n: d.length, cover: d.length >= 8 && Math.min(...ps) <= Math.max(1.0, a - 0.5) + 0.05 && Math.max(...ps) >= b + 0.5 }; }).sort((p, q) => q.cover - p.cover || q.n - p.n)[0];
    const ok1 = best.cover, ng = recs.filter((r) => r.good).length, okB = recs.length >= 8 && ng / recs.length >= 0.8;
    const fitOK = KEYS.filter((k) => fits[k] && Math.abs(fits[k].pK1 - par[k].pK[0]) <= 0.4 && Math.abs(fits[k].pK2 - par[k].pK[1]) <= 0.4);
    const optOK = KEYS.filter((k) => fits[k] && Math.abs((fits[k].pK1 + fits[k].pK2) / 2 - optPH(k)) <= 0.4);
    const nE = KEYS.filter((k) => recs.filter((r) => r.e === k && r.good).length >= 5), okR = revs.some((r) => r.res >= 85) && revs.some((r) => r.res < 85);
    const sc = 20 * ok1 + 25 * okB + 20 * (fitOK.length > 0) + 10 * (optOK.length > 0) + 15 * (nE.length >= 3) + 10 * okR;
    const fk = KEYS.filter((k) => fits[k]);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` +
      `${ck(ok1)} Хонх муруй: ${esc(EZ[best.k].sh)} — ${best.n} цэг (≥ 8, оргилын хоёр талд pKa ± 0.5 хүртэл)<br>` +
      `${ck(okB)} Буфер: ${ng}/${recs.length} хэмжилт тохиромжтой буфертэй (pH гулсалт &lt; 0.1, саатуулагч ионгүй; ≥ 80 %)<br>` +
      `${ck(fitOK.length > 0)} pKa тохируулга (±0.4): ${fk.length ? fk.map((k) => `${esc(EZ[k].sh)} ${nf(fits[k].pK1, 2)} / ${nf(fits[k].pK2, 2)} ` +
        `(загвар ${nf(par[k].pK[0], 2)} / ${nf(par[k].pK[1], 2)})`).join("; ") : "хийгээгүй"}<br>` +
      `${ck(optOK.length > 0)} pH<sub>opt</sub> = (pKa₁ + pKa₂)/2: ${fk.length ? fk.map((k) => `${esc(EZ[k].sh)} ${nf((fits[k].pK1 + fits[k].pK2) / 2, 2)} (загвар ${nf(optPH(k), 2)})`).join("; ") : "—"}<br>` +
      `${ck(nE.length >= 3)} Олон фермент: ${nE.length ? nE.map((k) => esc(EZ[k].sh)).join(", ") : "—"} (≥ 3 фермент, тус бүр ≥ 5 цэг)<br>` +
      `${ck(okR)} Буцах сорил: ${revs.length ? revs.slice(-4).map((r) => `${esc(EZ[r.e].sh)} pH ${nf(r.pH, 1)} → ${nf(r.res, 0)} %`).join("; ") : "хийгээгүй"} (буцдаг ба буцалтгүй тохиолдол хоёулаа)<br>` +
      "<small>Идэвхт төвийн нэг бүлэг депротонжсон (нуклеофил/суурь), нөгөө нь протонжсон (хүчил катализатор, давсны гүүр) байх ёстой тул идэвх нь EH хэлбэрийн хувьтай " +
      "пропорциональ — хонх муруй. Пепсин (Asp–Asp) хүчиллэг, трипсин (His57–Ile16) сул шүлтлэг орчинд ажиллана; буферийг pKa ± 1 мужид, саатуулагч ионгүйгээр " +
      "сонгоно (шүлтлэг фосфатазад фосфат, цитрат тохирохгүй). pKa — сургалтын утга.</small>");
    X.step(5);
  }

  function anim3D(dt) {
    tt += dt; const A = as && as.k === "a" ? as.v * 10 * ease(as.t / as.dur) : last ? last.v * 10 : 0, e = as ? as.e : P.enz;
    const hr = mix("#f8fafc", EZ[e].pc, A / 1.4); if (hr !== hexR) { hexR = hr; rt.setColor(hr, 0.55 + 0.3 * clamp(A / 1.4, 0, 1)); }
    const a = as && as.k === "a" ? fr(as.e, as.pH)[1] : 0; glow.material.opacity = a * (0.45 + 0.25 * Math.sin(tt * 9)); glow.scale.setScalar(0.8 + 0.5 * a);
    asg.rotation.y = 0.35 * Math.sin(tt * 0.4);
    for (let i = 0; i < PN; i++) put(tok, i, TP[i][0], PD[1] + 0.03 * Math.sin(tt * 3 + i), TP[i][1], 0.085, 0.07, 0.085);
    U(tok);
    const bi = BK.indexOf(P.buf); ring.position.set(BXp(bi), 0.04, -2.6);
  }
  function screens() {
    const b = BUF[P.buf], pHs = as && as.k === "a" ? lerp(as.pH, as.pE, ease(as.t / as.dur)) : last ? last.pE : +P.pH, key = [nf(pHs, 2), as ? nf(as.t, 1) : "-", P.enz, P.buf, last ? last.v : 0].join("|");
    if (key === scrK) return; scrK = key;
    phm.scr.set([`pH ${nf(pHs, 2)}`]); bath.scr.set(["37.0 °C"]);
    const e = EZ[as ? as.e : P.enz]; spec.scr.set([`${e.wl} нм`, as && as.k === "a" ? `ΔA/мин ${nf(as.v * ease(as.t / as.dur), 4)}` : last ? `ΔA/мин ${nf(last.v, 4)}` : "бэлэн"]);
    lbB.pos[0] = BXp(BK.indexOf(P.buf)); lbB.set(`${b.n}: pH ${b.lo}–${b.hi}`);
  }
  function onP(k) {
    if (k === "enz" || k === "pH") { drawSite(); drawPop(); }
    if (k === "buf" || k === "pH") X.step(1); if (k === "enz") X.step(0);
    setChart(); scrK = "";
  }

  const I = {
    title: "Ферментийн идэвх ба pH: идэвхт төвийн иончлол, оновчтой pH, буфер сонголт",
    goal: "Пепсин, α-амилаза, трипсин, шүлтлэг фосфатазын идэвхийг pH 1–12.5-д хэмжиж <b>хонх хэлбэрийн муруй</b> байгуулах; идэвхт төвийн хоёр бүлгийн <b>pKa₁, pKa₂</b>-г " +
      "тохируулгаар олж <b>оновчтой pH</b>-ийг тодорхойлох; pH бүрт <b>зөв буфер</b> сонгож (pKa ± 1, багтаамж, саатуулагч ион), хэт pH-ийн нөлөө <b>буцдаг эсэхийг</b> шалгах.",
    kit: ["Усан банн 37 °C, сорьцнууд", "pH-метр (шилэн электрод), соронзон хутгагч", "Спектрофотометр 280–540 нм",
      "Буферүүд 50 мМ: KCl–HCl, глицин–HCl, цитрат, ацетат, фосфат, Трис–HCl, глицин–NaOH, карбонат, KCl–NaOH",
      "Субстрат: гемоглобин (пепсин), цардуул + DNS урвалж (амилаза), BAPNA (трипсин), pNPP (шүлтлэг фосфатаза)", "TCA 5 % / NaOH — урвал зогсоох уусмал"],
    theory: "<p><b>Иончлолын загвар:</b> EH₂ ⇌ EH + H⁺ (pKa₁), EH ⇌ E + H⁺ (pKa₂); зөвхөн EH идэвхтэй: v = V·α<sub>EH</sub>, " +
      "α<sub>EH</sub> = 1/(1 + 10<sup>pKa₁−pH</sup> + 10<sup>pH−pKa₂</sup>); оргил pH<sub>opt</sub> = (pKa₁ + pKa₂)/2.</p>" +
      "<p>Пепсин: Asp32 (–COO⁻) усыг идэвхжүүлж, Asp215 (–COOH) протон өгнө. Амилаза: Asp197 нуклеофил, Glu233 хүчил катализатор. Трипсин: His57 (депротонжсон) " +
      "каталитик гурвалын суурь, Ile16-ийн –NH₃⁺ Asp194-тэй давсны гүүр үүсгэж идэвхт хэлбэрийг барина. Шүлтлэг фосфатаза: Zn²⁺-тэй холбогдсон ус OH⁻ болж идэвхжинэ.</p>" +
      "<p><b>Буфер:</b> pH = pKa + lg([A⁻]/[HA]); багтаамж β = 2.303·(C·K<sub>a</sub>[H⁺]/(K<sub>a</sub> + [H⁺])² + [H⁺] + [OH⁻]) — pKa-д хамгийн их. " +
      "Урвалын явцад 0.8 мМ хүчил үүсэхэд ΔpH ≈ −0.8/β; β &lt; 8 мМ/pH бол pH 0.1-ээс их гулсаж хэмжилт буруу. Фосфат шүлтлэг фосфатазын бүтээгдэхүүн (өрсөлдөх саатуулагч), цитрат Zn²⁺-ийг холбоно.</p>" +
      "<p>Хэт хүчиллэг/шүлтлэг орчинд уураг <b>буцалтгүй</b> задарна (пепсин pH &gt; 6.5, амилаза pH &lt; 4) — оновчтой pH-д буцааж хэмжихэд идэвх сэргэхгүй. pKa, хурд — сургалтын утга.</p>",
    safety: "Хүчил шингэлэхдээ үргэлж хүчлийг ус руу аажмаар хийнэ (эсрэгээр биш); HCl, NaOH, TCA-тай хамгаалах шил, бээлий, хуудастай ажиллана. TCA ба DNS урвалж идэмхий — татах шүүгээнд. " +
      "BAPNA, pNPP-ийн хаягдлыг тусгай саванд цуглуулна. pH-метрийн электродыг хэмжилт бүрийн дараа нэрмэл усаар зайлж, хатаахгүй хадгална.",
    steps: ["Фермент сонгоно (идэвхт төвийн бүлгүүдийг 3D загвараас харна)", "Буфер ба pH-ийг тохируулна — pH буферийн мужид (pKa ± 1) байх ёстой; «β–pH» графикаар шалга",
      "«Сорил хийх» эсвэл «Буферийн мужид 5 цэг» — идэвх (ΔA/мин) ба сорилын дараах pH-ийг бүртгэнэ", "Хэд хэдэн буфероор pH 1–12.5-ыг хамруулж, 3–4 ферментийн муруйг гаргана",
      "«pKa тооцоолох» ба «Буцах сорил» — иончлол ба буцалтгүй денатурацыг ялгана", "«Дүгнэлт» гаргана"],
    params: [
      { k: "enz", n: "Фермент", opts: KEYS.map((k) => [k, EZ[k].n]), v: "tryp" },
      { k: "buf", n: "Буфер (50 мМ)", opts: BK.map((b) => [b, `${BUF[b].n} (pH ${BUF[b].lo}–${BUF[b].hi})`]), v: "ph" },
      { k: "pH", n: "pH", min: 1, max: 12.5, step: 0.1, v: 7 },
      { k: "gr", n: "График", opts: [["act", "Идэвх–pH (бүх фермент)"], ["frac", "Иончлолын хэлбэр (тохируулга)"], ["buf", "Буферийн багтаамж β–pH"]], v: "act" },
    ],
    actions: [{ k: "run", n: "Сорил хийх", icon: "play", pri: true }, { k: "scan", n: "Буферийн мужид 5 цэг", icon: "zap" },
      { k: "fit", n: "pKa тооцоолох", icon: "info" }, { k: "rev", n: "Буцах сорил (15 мин барих)", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "pH", y: "Харьцангуй идэвх, %", type: "both", xr: [1, 12.5], yr: [0, 110] },
    cols: ["Хэмжилт", "Фермент", "Буфер", "pH (эхэнд)", "pH (төгсгөлд)", "v, ΔA/мин", "Тайлбар"],
    view: { pos: [-0.5, 7.4, 15.6], target: [-0.5, 1.4, -0.3] },
    reset() {
      seed = newSeed(); seedPar(); recs = []; fits = {}; revs = []; as = null; nm = 0; last = null; drawK = popK = scrK = hexR = "";
      X.clearRows(); X.result(null); drawSite(true); drawPop(); setChart(); screens();
    },
    onParam: (k) => onP(k),
    onAction(k) {
      if (k === "chk") { summary(); return; }
      if (as) { X.note("Сорил явж байна — дуусахыг хүлээнэ үү", true); return; }
      if (k === "run") startAssay(+P.pH);
      else if (k === "scan") { const b = BUF[P.buf], q = [0, 1, 2, 3, 4].map((i) => +(b.lo + (b.hi - b.lo) * i / 4).toFixed(1)); X.setParam("pH", q[0]); onP("pH"); startAssay(q[0], q.slice(1)); }
      else if (k === "fit") doFit();
      else if (k === "rev") { as = { k: "r", e: P.enz, pH: +P.pH, t: 0, dur: 1.6 }; }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (as) { as.t = Math.min(as.dur, as.t + dt); if (as.t >= as.dur) (as.k === "a" ? finishAssay : finishRev)(); }
      anim3D(dt); if (g10(dt)) screens();
    },
    read() {
      const b = BUF[P.buf], pH = +P.pH, f = fits[P.enz], nb = b.pK.length ? b.pK.reduce((a, p) => (Math.abs(p - pH) < Math.abs(a - pH) ? p : a)) : null;
      return [["Фермент", EZ[P.enz].sh], ["Буфер", `${b.n}${nb != null ? ` (pKa ${nb})` : ""}`], ["pH", nf(pH, 1)], ["Багтаамж β", nf(beta(P.buf, pH), 1), "мМ/pH"],
        ["Сүүлийн v", last ? nf(last.v, 4) : "—", last ? "ΔA/мин" : ""], ["pH гулсалт", last ? sgn(last.pE - last.pH, 2) : "—"],
        ["pKa₁ / pKa₂", f ? `${nf(f.pK1, 2)} / ${nf(f.pK2, 2)}` : "—"], ["Явц", as ? `${nf(100 * as.t / as.dur, 0)} %` : "бэлэн"]];
    },
    busy: () => !!as,
    snap: () => ({ sd: seed, nm, r: recs.map((r) => [KEYS.indexOf(r.e), BK.indexOf(r.b), r.pH, r.pE, r.v, r.good ? 1 : 0]), f: KEYS.map((k) => (fits[k] ? [fits[k].pK1, fits[k].pK2, fits[k].V, fits[k].n] : 0)),
      v: revs.map((r) => [KEYS.indexOf(r.e), r.pH, r.res]), l: last ? recs.indexOf(last) : -1,
      a: as ? { k: as.k, e: KEYS.indexOf(as.e), b: BK.indexOf(as.b), pH: as.pH, t: as.t, d: as.dur, v: as.v, pE: as.pE, dp: as.dpH, q: as.q } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, 1) >>> 0; seedPar(); nm = int(s.nm, 0, 1e6, 0);
      const ek = (v) => KEYS[int(v, 0, KEYS.length - 1, 0)], bk = (v) => BK[int(v, 0, BK.length - 1, 0)];
      recs = pickArr(s.r, 160).filter(Array.isArray).map((a) => ({ e: ek(a[0]), b: bk(a[1]), pH: num(a[2], 0, 14, 7), pE: num(a[3], -2, 16, 7), v: num(a[4], 0, 10, 0), good: a[5] === 1 }));
      fits = {};
      (Array.isArray(s.f) ? s.f.slice(0, KEYS.length) : []).forEach((f, i) => {
        if (Array.isArray(f)) fits[KEYS[i]] = { pK1: num(f[0], 0, 14, 0), pK2: num(f[1], 0, 14, 0), V: num(f[2], 0, 10, 0), n: int(f[3], 0, 200, 0) }; });
      revs = pickArr(s.v, 20).filter(Array.isArray).map((a) => ({ e: ek(a[0]), pH: num(a[1], 0, 14, 7), res: num(a[2], 0, 110, 0) }));
      const li = int(s.l, -1, recs.length - 1, -1); last = li >= 0 ? recs[li] : null;
      const a = s.a; as = null;
      if (a && typeof a === "object" && (a.k === "a" || a.k === "r")) {
        as = { k: a.k, e: ek(a.e), pH: num(a.pH, 1, 12.5, 7), t: num(a.t, 0, 5, 0), dur: num(a.d, 0.3, 5, 2) };
        if (a.k === "a") Object.assign(as, { b: bk(a.b), v: num(a.v, 0, 10, 0), pE: num(a.pE, -2, 16, 7), dpH: num(a.dp, -3, 3, 0), q: Array.isArray(a.q) ? a.q.slice(0, 5).map((v) => num(v, 1, 12.5, 7)) : null });
      }
      drawK = popK = scrK = hexR = ""; drawSite(true); drawPop(); setChart(); screens();
    },
    dispose() {},
  };
  return I;
};

/* ======================= amino — амин хүчил: цвиттерион, титрлэлт (pKa, pI), цэнэг–pH, электрофорез ======================= */
M.amino = (X) => {
  const P = X.p;
  const AA = {
    gly: { n: "Глицин (Gly, G)", sh: "Gly", M: 75.07, pK: [2.34, 9.6], gt: ["a", "b"], site: ["ac", "am"], c: "#64748b" },
    ala: { n: "Аланин (Ala, A)", sh: "Ala", M: 89.09, pK: [2.34, 9.69], gt: ["a", "b"], site: ["ac", "am"], c: "#0d9488" },
    asp: { n: "Аспарагины хүчил (Asp, D)", sh: "Asp", M: 133.1, pK: [1.88, 3.65, 9.6], gt: ["a", "a", "b"], site: ["ac", "sc", "am"], c: "#dc2626" },
    glu: { n: "Глутамины хүчил (Glu, E)", sh: "Glu", M: 147.13, pK: [2.19, 4.25, 9.67], gt: ["a", "a", "b"], site: ["ac", "sc", "am"], c: "#ea580c" },
    his: { n: "Гистидин (His, H)", sh: "His", M: 155.16, pK: [1.82, 6.0, 9.17], gt: ["a", "b", "b"], site: ["ac", "sc", "am"], c: "#7c3aed" },
    lys: { n: "Лизин (Lys, K)", sh: "Lys", M: 146.19, pK: [2.18, 8.95, 10.53], gt: ["a", "b", "b"], site: ["ac", "am", "sc"], c: "#2563eb" },
  };
  const AK = Object.keys(AA), SK = AK.concat(["unk"]), VE = 10, V0 = 20, NAA = 1.0, CNA = 0.1, VMAX = 50, MU = 0.0016;
  const LANES = ["asp", "gly", "his", "lys", "unk", "mix"], MIX = ["asp", "gly", "his", "lys"], SUBI = ["₁", "₂", "₃"];
  let seed = 1, unk = "gly";
  const keyOf = (s) => (s === "unk" ? unk : s), nameOf = (s) => (s === "unk" ? "X" : AA[s].sh);
  const theta = (pk, pH) => 1 / (1 + 10 ** (pH - pk));
  const charge = (k, pH) => { const A = AA[k]; let q = 0; for (let i = 0; i < A.pK.length; i++) { const t = theta(A.pK[i], pH); q += A.gt[i] === "b" ? t : t - 1; } return q; };
  const q0 = (k) => AA[k].gt.filter((g) => g === "b").length;
  const pIof = (k) => { let lo = 0, hi = 14; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (charge(k, m) > 0) lo = m; else hi = m; } return (lo + hi) / 2; };
  // цэнэгийн тэнцвэр: [H⁺] + [Na⁺] + C·q(pH) = [OH⁻] + [Cl⁻], [Cl⁻] = q₀·C (гидрохлорид) — хуваах аргаар
  function phTrue(k, V) {
    const Vt = (V0 + V) / 1000, C = NAA / 1000 / Vt, Na = CNA * V / 1000 / Vt, Cl = q0(k) * C; let lo = -1, hi = 15;
    for (let i = 0; i < 56; i++) { const m = (lo + hi) / 2, H = 10 ** -m; if (H + Na - 1e-14 / H + C * charge(k, m) - Cl > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  const phMeas = (s, V) => phTrue(keyOf(s), V) + 0.01 * nz(seed, Math.round(V * 100) + 7001 * SK.indexOf(s));
  const pbar = (V, pH) => (CNA * V + (10 ** -pH - 10 ** (pH - 14)) * (V0 + V)) / NAA; // салсан протон / молекул (Бьеррум)
  const shift = (k, pH, Uv, t) => MU * charge(k, pH) * Uv * t / Math.cbrt(AA[k].M / 100);   // см, «+» — катод (−) руу
  const dirTxt = (s) => (Math.abs(s) < 0.3 ? "≈ 0" : `${s > 0 ? "(−)" : "(+)"} ${nf(Math.abs(s), 1)} см`);
  const minPair = (a) => { let m = Infinity; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) m = Math.min(m, Math.abs(a[i] - a[j])); return m; };

  /* ---- 3D: титрлэлтийн суурь, молекул, электрофорез ---- */
  const TX = -5.4, TZ = 0.5;
  X.add(X.rbox(2.6, 0.16, 3.0, 0.06, "#2b3340", { r: 0.4 }), TX, 0, TZ - 0.6);
  X.add(X.cyl(0.06, 0.06, 6.2, "#c7ccd4", { m: 0.85, r: 0.25 }), TX, 0.16, TZ - 1.6);
  X.add(X.cyl(0.035, 0.035, 2.1, "#c7ccd4", { m: 0.85, r: 0.25 }), TX, 5.9, TZ - 1.6).rotation.x = Math.PI / 2;
  X.add(X.box(0.3, 0.26, 0.12, "#475569", { m: 0.4 }), TX, 5.78, TZ);
  const hp = X.hotplate({ color: "#f8fafc" }); X.add(hp.g, TX, 0.16, TZ); X.tag(hp.g, "Соронзон хутгагч");
  const bk = X.vessel("beaker", { r: 0.6, h: 1.2, color: "#eef6ff", op: 0.35, level: 0.28 }); X.add(bk.g, TX, 0.16 + hp.topY, TZ); X.tag(bk.g, "Амин хүчлийн гидрохлорид 1.0 ммоль + ус (20 мл)");
  const bur = X.vessel("burette", { r: 0.09, h: 4.0, color: "#eef6ff", op: 0.45, level: 1, marks: 50, every: 5, markLabels: (i) => 50 - i });
  X.add(bur.g, TX, 2.2, TZ); X.tag(bur.g, "Бюретка 50 мл — NaOH 0.100 М");
  const el = X.add(X.cyl(0.05, 0.05, 2.3, "#e2e8f0", { r: 0.2 }), TX + 0.32, 0.95, TZ + 0.1); el.rotation.z = -0.1; X.tag(el, "pH электрод (шилэн)");
  const phm = X.device({ w: 1.8, h: 1.0, d: 1.3, label: "pH-метр", screen: { w: 1.4, h: 0.44, y: 0.68, px: 256 } }); X.add(phm.g, -3.3, 0, 1.4, -0.2); X.tag(phm.g, "pH-метр");
  X.wire([TX + 0.45, 3.2, TZ + 0.1], [-3.4, 0.9, 0.9], "#1f2937", { sag: 1.2 });
  X.add(X.bottle({ label: "NaOH 0.1 М", color: "#0e7490", h: 1.1, r: 0.32 }), -3.9, 0, -1.6); X.add(X.bottle({ label: "Нингидрин", color: "#6b21a8", h: 0.85, r: 0.26 }), -3.1, 0, -2.2);
  const drop = X.sphere(0.045, "#dbeafe", { seg: 10 }); drop.scale.y = 1.35; X.g.add(drop); drop.visible = false;
  // молекул
  const MP = [-0.7, 2.5, -1.0], mg = new T.Group(); X.add(mg, MP[0], MP[1], MP[2]);
  X.add(X.cyl(1.0, 1.1, 0.18, "#1e293b", { r: 0.5, seg: 36 }), MP[0], 0, MP[2]);
  const mv = molView(X, mg, 24, 24, 0.4);
  const halos = [0, 1, 2].map(() => { const m = new T.Mesh(new T.SphereGeometry(1, 16, 12), own(X, "#ef4444", { op: 0, r: 0.4 })); m.scale.setScalar(0.4); mg.add(m); return m; });
  X.tag(mv.A, "Амин хүчлийн загвар: C — саарал, N — хөх, O — улаан, H — цагаан (зөвхөн солигдох протон); гало: улаан (−), хөх (+)");
  const lbM = X.label("", [MP[0], MP[1] + 2.6, MP[2]], { cls: "big" }), lbQ = X.label("", [MP[0], 0.55, MP[2] + 0.9]);
  // электрофорез
  const EX = 4.1, EZ = 0.6;
  X.add(X.rbox(6.5, 0.4, 2.8, 0.06, "#334155", { r: 0.5 }), EX, 0, EZ); X.add(X.box(6.2, 0.02, 2.55, own(X, "#67e8f9", { op: 0.45 })), EX, 0.4, EZ);
  const strip = X.screen(5.8, 2.3, { px: 1024, bg: "#f8f5ec" }); strip.mesh.rotation.x = -Math.PI / 2; X.add(strip.mesh, EX, 0.44, EZ);
  X.tag(strip.mesh, "Хроматографын цаасан зурвас: 6 зурвас, эх цэг голд (буфер, нингидрин будаг)");
  const eN = X.add(X.box(0.12, 0.28, 2.4, "#111827", { m: 0.5 }), EX - 3.1, 0.4, EZ), eP = X.add(X.box(0.12, 0.28, 2.4, "#dc2626", { m: 0.5 }), EX + 3.1, 0.4, EZ);
  X.tag(eN, "Катод (−)"); X.tag(eP, "Анод (+)");
  const psu = X.device({ w: 2.0, h: 1.1, d: 1.3, label: "Тэжээл 0–500 В", screen: { w: 1.6, h: 0.5, y: 0.75, px: 320 } }); X.add(psu.g, 6.4, 0, -1.9, -0.3); X.tag(psu.g, "Электрофорезын тэжээлийн блок");
  X.wire([EX - 3.1, 0.7, EZ - 1.0], [5.9, 0.6, -1.4], "#111827", { sag: 0.6 }); X.wire([EX + 3.1, 0.7, EZ - 1.0], [6.8, 0.6, -1.4], "#dc2626", { sag: 0.5 });
  X.label("Цаасан электрофорез", [EX, 1.3, EZ - 1.4]); X.label("Титрлэлт", [TX, 6.6, TZ]);

  /* ---- төлөв ---- */
  let tit = {}, ana = {}, ep = null, epOK = false, epSt = false, flowing = false, fAcc = 0, dropT = 0, tt = 0, molK = "", stripK = "", scrK = "";
  const g10 = gate(10);
  const curV = () => { const a = tit[P.aa]; return a && a.length ? a[a.length - 1] : 0; };

  const N0 = [-1.2, -0.55, 0], CA = [0, 0.25, 0], C1 = [1.25, -0.45, 0], O1 = [1.3, -1.68, 0], O2 = [2.33, 0.25, 0], HO = [3.1, -0.25, 0];
  const dR = nrm3([-0.019, 0.577, 0.817]), UPd = nrm3([0.1, 1, 0.45]), SDd = [1, 0, 0];
  function geo(s, pH) {
    const k = keyOf(s), A = AA[k], at = [], bd = [], hal = [], add = (e, p, sc = 1) => (at.push([e, p[0], p[1], p[2], sc]), at.length - 1), bo = (i, j) => bd.push([i, j]);
    const th = A.pK.map((pk) => theta(pk, pH)), tOf = (site) => th[A.site.indexOf(site)];
    const iN = add("N", N0), iCA = add("C", CA), iC = add("C", C1), iO1 = add("O", O1), iO2 = add("O", O2); bo(iN, iCA); bo(iCA, iC); bo(iC, iO1); bo(iC, iO2);
    const ta = tOf("ac"), tm = tOf("am"); bo(iO2, add("H", HO, ta)); hal.push([O2, true, 1 - ta]);
    tet3(sub3(N0, CA), 0.5).forEach((d, i) => bo(iN, add("H", add3(N0, d, 1.02), i === 2 ? tm : 1))); hal.push([N0, false, tm]);
    if (s === "unk") { bo(iCA, add("R", add3(CA, dR, 1.75))); return { at, bd, hal }; }
    if (k === "gly") { bo(iCA, add("H", add3(CA, dR, 1.09))); return { at, bd, hal }; }
    let lp = add3(CA, dR, 1.53), last = add("C", lp); bo(iCA, last);
    if (k === "ala") return { at, bd, hal };
    const ts = tOf("sc");
    const zig = (n) => { for (let j = 0; j < n; j++) { lp = add3(lp, nrm3(add3(UPd, SDd, j % 2 ? -0.85 : 0.85)), 1.5); const i = add("C", lp); bo(last, i); last = i; } };
    if (k === "asp" || k === "glu") {
      zig(k === "asp" ? 1 : 2);
      const o1 = add3(lp, nrm3(add3(UPd, SDd, 0.9)), 1.25), o2 = add3(lp, nrm3(add3(UPd, SDd, -0.9)), 1.3), io2 = add("O", o2); bo(last, add("O", o1)); bo(last, io2);
      bo(io2, add("H", add3(o2, nrm3(add3(UPd, SDd, -1.6)), 0.97), ts)); hal.push([o2, true, 1 - ts]);
    } else if (k === "lys") {
      zig(3); const nzp = add3(lp, nrm3(add3(UPd, SDd, 0.85)), 1.47), inz = add("N", nzp); bo(last, inz);
      tet3(sub3(nzp, lp), 0.3).forEach((d, i) => bo(inz, add("H", add3(nzp, d, 1.02), i === 2 ? ts : 1))); hal.push([nzp, false, ts]);
    } else {
      zig(1); const cg = last, cen = add3(lp, UPd, 1.15), ix = [cg], els = ["N", "C", "N", "C"];
      [-18, 54, 126, 198].forEach((a, j) => { const r = a * Math.PI / 180; ix.push(add(els[j], add3(cen, add3(scl3(SDd, Math.cos(r) * 1.15), UPd, Math.sin(r) * 1.15)))); });
      for (let j = 0; j < 5; j++) bo(ix[j], ix[(j + 1) % 5]);
      const rad = (i, sc) => { const p = at[i].slice(1, 4), d = nrm3(sub3(p, cen)); return add("H", add3(p, d, 1.0), sc); };
      bo(ix[1], rad(ix[1], 1)); bo(ix[3], rad(ix[3], ts)); hal.push([cen, false, ts]);
    }
    return { at, bd, hal };
  }
  function drawMol(force) {
    const s = P.aa, pH = phMeas(s, curV()), key = s + "|" + nf(pH, 2); if (key === molK && !force) return; molK = key;
    const G = geo(s, pH); mv.draw(G.at, G.bd);
    halos.forEach((h, i) => { const q = G.hal[i]; if (!q || q[2] < 0.02) { h.visible = false; return; } h.visible = true; h.position.set(q[0][0] * 0.4, q[0][1] * 0.4, q[0][2] * 0.4);
      h.material.color.copy(X.col(q[1] ? "#ef4444" : "#3b82f6")); h.material.opacity = 0.42 * q[2]; });
    const k = keyOf(s), q = s === "unk" ? null : charge(k, pH);
    lbM.set(s === "unk" ? "Үл мэдэгдэх X" : `${AA[k].sh} · pH ${nf(pH, 2)}`);
    lbQ.set(q == null ? `pH ${nf(pH, 2)} — R бүлэг тодорхойгүй` : `Цэнэг ${sgn(q, 2)} — ${Math.abs(q) < 0.15 ? "цвиттерион (саармаг)" : q > 0 ? "катион" : "анион"}`);
  }
  function drawStrip(force) {
    const key = ep ? [ep.pH, ep.U, ep.t, nf(ep.p, 2), ep.st, unk].join("|") : "-"; if (key === stripK && !force) return; stripK = key;
    strip.set((c, W, H) => {
      c.fillStyle = "#f8f5ec"; c.fillRect(0, 0, W, H);
      const cx = W / 2 + 20, pc = (W - 150) / 31, top = 46, lh = (H - top - 12) / LANES.length;
      c.lineWidth = 1; c.textBaseline = "middle"; c.textAlign = "center";
      for (let s = -15; s <= 15; s += 5) { const x = cx - s * pc; c.strokeStyle = "#d6d3d1"; c.beginPath(); c.moveTo(x, top - 6); c.lineTo(x, H - 6); c.stroke();
        c.fillStyle = "#78716c"; c.font = F(16, 700); c.fillText(String(Math.abs(s)), x, 30); }
      c.font = F(17, 800); c.textAlign = "left"; c.fillStyle = "#111827"; c.fillText("(−) катод", 6, 12); c.textAlign = "right"; c.fillStyle = "#b91c1c"; c.fillText("анод (+)", W - 6, 12);
      c.textAlign = "center"; c.fillStyle = "#57534e"; c.font = F(14, 600); c.fillText("см", cx, 12);
      LANES.forEach((ln, i) => {
        const y = top + lh * (i + 0.5); c.strokeStyle = "#e7e5e4"; c.beginPath(); c.moveTo(70, y); c.lineTo(W - 6, y); c.stroke();
        c.fillStyle = "#1f2937"; c.font = F(18, 800); c.textAlign = "left"; c.fillText(ln === "mix" ? "Хольц" : nameOf(ln), 6, y);
        c.fillStyle = "#0f172a"; c.fillRect(cx - 1.5, y - lh * 0.32, 3, lh * 0.64);
        if (!ep) return;
        const r = 7 + 0.12 * ep.t;
        (ln === "mix" ? MIX : [keyOf(ln)]).forEach((k) => {
          const x = cx - clamp(shift(k, ep.pH, ep.U, ep.t) * ep.p, -15.4, 15.4) * pc; c.beginPath(); c.ellipse(x, y, r * 1.3, r, 0, 0, TAU);
          if (ep.st) { c.fillStyle = "rgba(126,34,206,0.8)"; c.fill(); } else { c.strokeStyle = "rgba(120,113,108,0.55)"; c.setLineDash([4, 4]); c.stroke(); c.setLineDash([]); }
        });
      });
      if (ep && !ep.st) { c.fillStyle = "rgba(87,83,78,0.85)"; c.font = F(16, 700); c.textAlign = "right"; c.fillText("амин хүчил харагдахгүй — нингидринээр будна", W - 8, H - 10); }
    });
  }
  function setChart() {
    const g = P.gr, s = P.aa, Vs = tit[s] || [], cc = s === "unk" ? "#57534e" : AA[s].c;
    if (g === "ep") {
      X.chartCfg({ x: "Зурвас", y: "Шилжилт, см (+ катод руу)", type: "line", fit: false, logy: false, xr: undefined, yr: undefined, lines: [{ y: 0, n: "эх цэг", c: "#64748b" }], series: [{ n: "" }] });
      X.bars(ep && ep.st ? LANES.slice(0, 5).map((ln) => [nameOf(ln), +shift(keyOf(ln), ep.pH, ep.U, ep.t).toFixed(1), ln === "unk" ? "#a8a29e" : AA[ln].c]) : null); return;
    }
    X.bars(null);
    if (g === "pb") {
      const lines = [0.5, 1.5, 2.5].map((y, i) => ({ y, n: `p̄ = ${y} → pKa${SUBI[i]}`, c: "#94a3b8" })); if (s !== "unk") lines.push({ y: q0(s), n: "q̄ = 0 → pI", c: "#16a34a" });
      X.chartCfg({ x: "pH", y: "p̄ — салсан H⁺ / молекул", type: "both", fit: false, logy: false, xr: [1, 13], yr: [0, 3.2], lines, series: [{ n: nameOf(s), c: cc }] });
      X.plotSet(0, Vs.map((V) => { const pH = phMeas(s, V); return [+pH.toFixed(3), +clamp(pbar(V, pH), -0.5, 4).toFixed(3)]; })); return;
    }
    X.chartCfg({ x: "V(NaOH), мл", y: "pH", type: "both", fit: false, logy: false, xr: [0, 50], yr: [0, 14],
      lines: [1, 2, 3].map((i) => ({ x: i * VE, n: `${i} экв`, c: "#94a3b8" })), series: [{ n: nameOf(s), c: cc }] });
    X.plotSet(0, Vs.map((V) => [V, +phMeas(s, V).toFixed(3)]));
  }
  function addV(dv, logIt) {
    const s = P.aa, a = tit[s] || (tit[s] = []); if (!a.length) a.push(0);
    const V = Math.min(VMAX, +(a[a.length - 1] + dv).toFixed(2));
    if (V <= a[a.length - 1] + 1e-9) { X.note("Бюретка хоосон (50 мл) — «Шинэ дээж»-ээр дахин эхэлнэ", true); flowing = false; return false; }
    if (a.length >= 140) { X.note("Цэгийн тоо хязгаарт хүрсэн (140) — «Муруйг шинжлэх»", true); flowing = false; return false; }
    a.push(V); dropT = 0.35;
    if (logIt) { const pH = phMeas(s, V), pb = pbar(V, pH); X.row(["Титрлэлт", nameOf(s), V, +pH.toFixed(2), s === "unk" ? `p̄ = ${nf(pb, 2)}` : `p̄ = ${nf(pb, 2)}, q̄ = ${sgn(q0(s) - pb, 2)}`]); }
    X.step(1); return true;
  }
  const crossPH = (pts, tg) => {
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if ((a.pb - tg) * (b.pb - tg) <= 0 && a.pb !== b.pb) return a.pH + (b.pH - a.pH) * (tg - a.pb) / (b.pb - a.pb); }
    return null;
  };
  const atV = (pts, V) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (a.V <= V && b.V >= V) return b.V === a.V ? a.pH : a.pH + (b.pH - a.pH) * (V - a.V) / (b.V - a.V); } return null; };
  function analyze() {
    const s = P.aa, Vs = tit[s] || [];
    if (Vs.length < 12) { X.note(`Шинжилгээнд дор хаяж 12 цэг хэрэгтэй (одоо ${Vs.length}) — NaOH-ийг үргэлжлүүлэн нэмнэ`, true); return; }
    const k = keyOf(s), pts = Vs.map((V) => { const pH = phMeas(s, V); return { V, pH, pb: pbar(V, pH) }; }), pkb = [], pkn = [];
    for (let i = 1; i <= 3; i++) { const b = crossPH(pts, i - 0.5); if (b == null) break; pkb.push(+b.toFixed(2)); const n = atV(pts, (i - 0.5) * VE); pkn.push(n == null ? null : +n.toFixed(2)); }
    const pI = s === "unk" ? null : crossPH(pts, q0(k)), nH = Math.max(...pts.map((p) => p.pb));
    ana[s] = { pkb, pkn, pI: pI == null ? null : +pI.toFixed(2), nH: +nH.toFixed(2) };
    X.row(["Шинжилгээ", nameOf(s), Vs[Vs.length - 1], pI == null ? "—" : +pI.toFixed(2),
      `pKa (Бьеррум): ${pkb.map((v) => nf(v, 2)).join(", ") || "—"}; хагас саармагжилт: ${pkn.map((v) => nf(v, 2)).join(", ") || "—"}; p̄max ${nf(nH, 2)}`]);
    X.note(`${nameOf(s)}: pKa = ${pkb.map((v) => nf(v, 2)).join(", ") || "—"}${pI != null ? `, pI = ${nf(pI, 2)}` : ""}`); X.step(2); X.setParam("gr", "pb"); setChart(); X.sync();
  }
  function finishEP() {
    const m = MIX.map((k) => shift(k, ep.pH, ep.U, ep.t)), x = shift(unk, ep.pH, ep.U, ep.t);
    X.row(["Электрофорез", "6 зурвас", `${ep.U} В · ${ep.t} мин`, ep.pH, MIX.map((k, i) => `${AA[k].sh} ${dirTxt(m[i])}`).join(" · ") + ` · X ${dirTxt(x)}`]);
    X.note("Электрофорез дууслаа — толбыг харахын тулд «Нингидринээр будах»"); X.sync();
  }
  function stain() {
    if (!ep || ep.p < 1) { X.note(ep ? "Электрофорез дуусаагүй байна" : "Эхлээд «Электрофорез явуулах»", true); return; }
    if (ep.st) { X.note("Аль хэдийн будсан"); return; }
    ep.st = true; epSt = true; const m = MIX.map((k) => shift(k, ep.pH, ep.U, ep.t)), sep = minPair(m), off = m.some((v) => Math.abs(v) > 14.5);
    if (sep >= 1.0 && !off) epOK = true;
    X.note(off ? "Зарим толбо зурвасаас гарсан — хүчдэл эсвэл хугацааг багасга" : sep >= 1.0 ? `Хольцын 4 толбо салсан (хамгийн ойр зай ${nf(sep, 1)} см) ✓`
      : `Толбо давхацсан (хамгийн ойр ${nf(sep, 1)} см) — буферийн pH-ийг өөрчил`, off || sep < 1.0);
    X.step(4); X.setParam("gr", "ep"); setChart(); drawStrip(true); X.sync();
  }
  function summary() {
    const done = SK.filter((s) => { const a = tit[s] || []; return a.length >= 25 && a[a.length - 1] >= (AA[keyOf(s)].pK.length + 0.3) * VE; }), ok1 = done.length > 0;
    const anaOK = SK.filter((s) => { const a = ana[s]; if (!a) return false; const t = AA[keyOf(s)].pK; return a.pkb.length >= t.length && t.every((v, i) => Math.abs(a.pkb[i] - v) <= 0.15); });
    const pIOK = AK.filter((s) => ana[s] && ana[s].pI != null && Math.abs(ana[s].pI - pIof(s)) <= 0.15);
    const ok5 = P.guess === unk && ((tit.unk || []).length >= 15 || epSt), ok6 = SK.filter((s) => (tit[s] || []).length >= 15).length >= 2;
    const sc = 20 * ok1 + 20 * (anaOK.length > 0) + 15 * (pIOK.length > 0) + 20 * epOK + 15 * ok5 + 10 * ok6;
    const fa = SK.filter((s) => ana[s]);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` +
      `${ck(ok1)} Бүтэн титрлэлт (≥ 25 цэг, бүх бүлгийг саармагжуулсан): ${done.length ? done.map(nameOf).join(", ") : "—"}<br>` +
      `${ck(anaOK.length > 0)} pKa (Бьеррумын p̄, ±0.15): ${fa.length ? fa.map((s) => `${nameOf(s)} ${ana[s].pkb.map((v) => nf(v, 2)).join(" / ")}` +
        (s === "unk" ? "" : ` (лавлах ${AA[s].pK.join(" / ")})`)).join("; ") : "шинжилгээ хийгээгүй"}<br>` +
      `${ck(pIOK.length > 0)} pI: ${fa.filter((s) => s !== "unk").map((s) => `${AA[s].sh} ${nf(ana[s].pI, 2)} (лавлах ${nf(pIof(s), 2)})`).join("; ") || "—"} (±0.15)<br>` +
      `${ck(epOK)} Электрофорез: хольцын 4 толбо ≥ 1 см зайтай салж, будагдсан${ep ? ` (сүүлийн: pH ${ep.pH}, ${ep.U} В, ${ep.t} мин)` : ""}<br>` +
      `${ck(ok5)} Үл мэдэгдэх X: таамаг «${P.guess === "none" ? "—" : esc(AA[P.guess] ? AA[P.guess].sh : "—")}»${ok5 ? " — зөв" : ""} (титрлэлт эсвэл будсан электрофорезтой)<br>` +
      `${ck(ok6)} Хоёроос олон дээж титрлэсэн<br>` +
      "<small>Хагас саармагжилтын pH нь бага pKa-д (≈ 2) [H⁺] их тул pKa-аас 0.1–0.3-аар их гарна; Бьеррумын p̄ = (n<sub>NaOH</sub> + ([H⁺] − [OH⁻])·V)/n<sub>AA</sub> энэ алдааг засна. " +
      "pI-д амин хүчил цвиттерион (нийт цэнэг 0) — цахилгаан оронд хөдлөхгүй; pH &lt; pI бол катион (катод руу), pH &gt; pI бол анион (анод руу).</small>");
    X.step(5);
  }
  function anim3D(dt) {
    tt += dt; mg.rotation.y = 0.55 * Math.sin(tt * 0.35);
    const V = curV(); bur.setLevel(1 - V / VMAX); bk.setLevel(0.27 + 0.5 * V / VMAX);
    if (dropT > 0 || flowing) { dropT = Math.max(0, dropT - dt); const f = flowing ? (tt * 3) % 1 : 1 - dropT / 0.35; drop.visible = true; drop.position.set(TX, lerp(2.25, 0.16 + hp.topY + bk.y, f), TZ); }
    else drop.visible = false;
  }
  function screens() {
    const s = P.aa, V = curV(), pH = phMeas(s, V), key = [nf(pH, 2), ep ? nf(ep.p, 2) : "-", P.U, P.et].join("|");
    if (key === scrK) return; scrK = key;
    phm.scr.set([`pH ${nf(pH, 2)}`]);
    psu.scr.set([ep && ep.p < 1 ? `${ep.U} В` : `${P.U} В`, ep && ep.p < 1 ? `${nf(ep.p * ep.t, 0)} / ${ep.t} мин` : ep ? "дууссан" : `${P.et} мин`]);
  }

  const I = {
    title: "Амин хүчлийн шинж: цвиттерион, титрлэлтийн муруй, pKa, pI, электрофорез",
    goal: "Амин хүчлийн гидрохлоридыг NaOH-ээр <b>pH-метртэй титрлэж</b> муруйгаас <b>pKa₁, pKa₂ (pKa₃)</b>, <b>изоэлектрик цэг pI</b>-г тодорхойлох; 3D загвар дээр " +
      "pH-аас хамааран протон салж <b>цвиттерион</b> үүсэх, нийт цэнэг өөрчлөгдөхийг ажиглах; <b>цаасан электрофорезоор</b> Asp, Gly, His, Lys-ийг ялгаж, <b>үл мэдэгдэх амин хүчлийг</b> таних.",
    kit: ["Бюретка 50 мл, NaOH 0.100 М (стандартчилсан)", "Амин хүчлийн гидрохлорид 0.100 М × 10.0 мл (1.0 ммоль) + 10 мл ус; лизин, гистидин — дигидрохлорид", "pH-метр (3 цэгээр калибрласан), соронзон хутгагч",
      "Цаасан электрофорезын сав, тэжээл 0–500 В, буферүүд pH 2–11", "Нингидрин 0.2 % (спиртэд), халаагч шүүгээ 100 °C", "Стандарт: Asp, Gly, His, Lys 10 мМ; үл мэдэгдэх дээж X"],
    theory: "<p><b>Ерөнхий бүтэц:</b> H₃N⁺–CHR–COO⁻ — усан уусмалд цвиттерион. Хүчиллэг орчинд H₃N⁺–CHR–COOH (катион), шүлтлэгт H₂N–CHR–COO⁻ (анион).</p>" +
      "<p>Бүлэг бүр: pH = pKa + lg([депротонжсон]/[протонжсон]); протонжсон хэсэг θ = 1/(1 + 10<sup>pH−pKa</sup>). Нийт цэнэг q = Σ<sub>суурь</sub>θ − Σ<sub>хүчил</sub>(1 − θ). " +
      "<b>pI</b> — q = 0 болох pH: Gly-д pI = (pKa₁ + pKa₂)/2; хүчиллэг R-тэйд (Asp, Glu) pI = (pKa₁ + pKa<sub>R</sub>)/2, суурилаг R-тэйд (His, Lys) pI = (pKa<sub>R</sub> + pKa<sub>NH₃</sub>)/2.</p>" +
      "<p>Лавлах pKa (25 °C): Gly 2.34, 9.60; Ala 2.34, 9.69; Asp 1.88, 3.65 (R), 9.60; Glu 2.19, 4.25 (R), 9.67; His 1.82, 6.00 (R), 9.17; Lys 2.18, 8.95, 10.53 (R).</p>" +
      "<p><b>Титрлэлт:</b> 1 экв = 10.0 мл NaOH. Хагас эквивалентад pH ≈ pKa. Илүү нарийн — Бьеррумын функц p̄ = (n<sub>NaOH</sub> + ([H⁺] − [OH⁻])·V)/n<sub>AA</sub>: p̄ = 0.5, 1.5, 2.5-д pH = pKa; " +
      "q̄ = q₀ − p̄ = 0-д pH = pI. <b>Электрофорез:</b> шилжилт d ∝ q(pH)·U·t (молекулын хэмжээгээр бага зэрэг ялгаатай; сургалтын загвар, электроосмос тооцоогүй).</p>",
    safety: "NaOH идэмхий — хамгаалах шил, бээлий; бюреткийг нүдний түвшнээс доош дүүргэнэ. Электрофорезын тэжээл 500 В хүртэл — тагийг хаасны дараа асааж, унтраасны дараа л онгойлгоно, " +
      "нойтон гараар хүрэхгүй. Нингидрин арьсыг ягаан будаж, амьсгалын замыг цочрооно — татах шүүгээнд шүршиж, халаагч шүүгээнд хатаана.",
    steps: ["Амин хүчил сонгож 3D загвараас ионждог бүлгүүдийг (–COOH, –NH₃⁺, R) танина", "NaOH-ийг ΔV-ээр (эсвэл тасралтгүй) нэмж pH-ийг бүртгэнэ — бүх бүлгийг саармагжуулах хүртэл",
      "«Муруйг шинжлэх»: хагас саармагжилт ба Бьеррумын p̄-аас pKa, q̄ = 0 цэгээс pI-г олно", "Электрофорезын буферийн pH-ийг pI-үүдийн хооронд сонгож, хүчдэл, хугацааг тохируулна",
      "«Электрофорез явуулах» → «Нингидринээр будах»: толбоны чиглэлээс цэнэгийн тэмдгийг тодорхойлно", "Үл мэдэгдэх X-г таньж «Таамаг»-т сонгоод «Дүгнэлт» гаргана"],
    params: [
      { k: "aa", n: "Дээж (гидрохлорид)", opts: SK.map((s) => [s, s === "unk" ? "Үл мэдэгдэх дээж X" : AA[s].n]), v: "gly" },
      { k: "dv", n: "Нэмэх хэмжээ ΔV", u: "мл", min: 0.1, max: 2, step: 0.1, v: 0.5 },
      { k: "epH", n: "Электрофорезын буферийн pH", min: 2, max: 11, step: 0.1, v: 6 },
      { k: "U", n: "Хүчдэл", u: "В", min: 100, max: 500, step: 50, v: 300 },
      { k: "et", n: "Электрофорезын хугацаа", u: "мин", min: 10, max: 60, step: 5, v: 30 },
      { k: "guess", n: "Таамаг: X нь", opts: [["none", "— сонгоогүй —"]].concat(AK.map((k) => [k, AA[k].n])), v: "none" },
      { k: "gr", n: "График", opts: [["tit", "Титрлэлтийн муруй pH–V"], ["pb", "Бьеррум: p̄–pH (pKa, pI)"], ["ep", "Электрофорезын шилжилт"]], v: "tit" },
    ],
    actions: [{ k: "add", n: "NaOH нэмэх (ΔV)", icon: "plus", pri: true }, { k: "flow", n: "Тасралтгүй дусаах", hold: true }, { k: "ana", n: "Муруйг шинжлэх", icon: "info" },
      { k: "new", n: "Шинэ дээж", icon: "reset" }, { k: "ep", n: "Электрофорез явуулах", icon: "bolt" }, { k: "stain", n: "Нингидринээр будах", icon: "eye" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "V(NaOH), мл", y: "pH", type: "both", xr: [0, 50], yr: [0, 14] },
    cols: ["Хэмжилт", "Дээж", "V(NaOH), мл · U, t", "pH", "Тайлбар"],
    view: { pos: [0.4, 8.2, 16.8], target: [0.4, 2.0, -0.3] },
    reset() {
      seed = newSeed(); unk = AK[Math.floor(rng(seed ^ 0xA5A5)() * AK.length)]; tit = {}; ana = {}; ep = null; epOK = epSt = flowing = false; fAcc = dropT = 0; molK = stripK = scrK = "";
      X.clearRows(); X.result(null); drawMol(true); drawStrip(true); setChart(); screens();
    },
    onParam(k) {
      if (k === "aa") { molK = ""; drawMol(); X.step(0); }
      if (k === "epH" || k === "U" || k === "et") X.step(3);
      if (k === "aa" || k === "gr") setChart(); scrK = "";
    },
    onAction(k, down) {
      if (k === "flow") { flowing = down !== false && (curV() < VMAX); if (!flowing && fAcc > 0) { fAcc = 0; setChart(); X.sync(); } return; }
      if (k === "add") { if (addV(+P.dv, true)) { drawMol(); setChart(); X.sync(); } }
      else if (k === "ana") analyze();
      else if (k === "new") { delete tit[P.aa]; delete ana[P.aa]; molK = ""; drawMol(); setChart(); X.note(`${nameOf(P.aa)}: шинэ дээж (20 мл) бэлтгэлээ`); X.sync(); }
      else if (k === "ep") { if (ep && ep.p < 1) { X.note("Электрофорез явж байна", true); return; } ep = { pH: +(+P.epH).toFixed(1), U: +P.U, t: +P.et, p: 0, st: false }; drawStrip(true); setChart(); X.step(3); }
      else if (k === "stain") stain();
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (flowing) {
        fAcc += dt * 1.5;
        while (flowing && fAcc >= 0.25) { fAcc -= 0.25; const a = tit[P.aa], V0x = a && a.length ? a[a.length - 1] : 0; if (!addV(0.25, Math.round((V0x + 0.25) * 100) % 100 === 0)) break; }
        drawMol();
      }
      if (ep && ep.p < 1) { ep.p = Math.min(1, ep.p + dt / 3); if (ep.p >= 1) finishEP(); }
      anim3D(dt); if (g10(dt)) { screens(); drawStrip(); if (flowing) setChart(); }
    },
    read() {
      const s = P.aa, V = curV(), pH = phMeas(s, V), pb = pbar(V, pH);
      return [["Дээж", s === "unk" ? "X (үл мэдэгдэх)" : AA[s].sh], ["V(NaOH)", nf(V, 2), "мл"], ["pH", nf(pH, 2)], ["Эквивалент", nf(V / VE, 2)], ["Салсан H⁺, p̄", nf(pb, 2)],
        ["Дундаж цэнэг q̄", s === "unk" ? "?" : sgn(q0(s) - pb, 2)], ["Электрофорез", ep ? (ep.p < 1 ? `${nf(100 * ep.p, 0)} %` : ep.st ? "будсан" : "дууссан, будаагүй") : "—"]];
    },
    busy: () => flowing || !!(ep && ep.p < 1),
    snap: () => ({ sd: seed, t: Object.fromEntries(SK.filter((s) => tit[s] && tit[s].length).map((s) => [s, tit[s]])), an: ana, ep, eo: epOK, es: epSt }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, 1) >>> 0; unk = AK[Math.floor(rng(seed ^ 0xA5A5)() * AK.length)]; flowing = false; fAcc = 0;
      tit = {}; const t = s.t && typeof s.t === "object" ? s.t : {};
      for (const k of SK) if (Array.isArray(t[k])) {
        const a = []; for (const v of t[k].slice(0, 140)) { const x = +num(v, 0, VMAX, 0).toFixed(2); if (!a.length || x > a[a.length - 1]) a.push(x); } if (a.length) tit[k] = a; }
      ana = {}; const an = s.an && typeof s.an === "object" ? s.an : {};
      for (const k of SK) { const a = an[k]; if (!a || typeof a !== "object") continue; const arr = (x) => pickArr(x, 3).map((v) => (v == null ? null : num(v, 0, 14, 7)));
        ana[k] = { pkb: arr(a.pkb).filter((v) => v != null), pkn: arr(a.pkn), pI: a.pI == null ? null : num(a.pI, 0, 14, 7), nH: num(a.nH, -1, 5, 0) }; }
      const e = s.ep; ep = e && typeof e === "object" ? { pH: num(e.pH, 2, 11, 6), U: int(e.U, 100, 500, 300), t: int(e.t, 10, 60, 30), p: num(e.p, 0, 1, 0), st: e.st === true } : null;
      epOK = s.eo === true; epSt = s.es === true; molK = stripK = scrK = ""; drawMol(true); drawStrip(true); setChart(); screens();
    },
    dispose() {},
  };
  return I;
};

/* ======================= atp — ATP: бодит ΔG, энергийн хослол, глюкозын исэлдэлтийн ATP-ийн гарц ======================= */
M.atp = (X) => {
  const P = X.p, DG0 = -30.5, GLC = 2870, KL = 2.0e4, DIL = 100, DILP = 500, EPSP = 0.04;
  const CELL = { ery: ["Эритроцит (хүний)", "Эритроцит", [2.25, 0.25, 1.65], "#dc2626"], hep: ["Элэгний эс (гепатоцит)", "Элэг", [3.38, 1.32, 4.8], "#92400e"],
    myo: ["Булчингийн эс (тайван)", "Булчин", [8.05, 0.93, 8.05], "#be185d"], neu: ["Мэдрэлийн эс (нейрон)", "Мэдрэл", [2.59, 0.73, 2.72], "#7c3aed"],
    exe: ["Ачаалалтай булчин (сургалтын)", "Ачаалал", [6.2, 2.4, 22], "#f59e0b"] };
  const CK = Object.keys(CELL);
  const CMP = { pep: ["Фосфоенолпируват", "ФЕП", 61.9, "#dc2626"], bpg: ["1,3-Бисфосфоглицерат", "1,3-БФГ", 49.3, "#ea580c"], pcr: ["Креатинфосфат", "КрФ", 43.0, "#d97706"],
    atp: ["ATP (→ ADP + Pᵢ)", "ATP", 30.5, "#16a34a"], ppi: ["Пирофосфат PPᵢ", "PPᵢ", 19.2, "#0d9488"], g6p: ["Глюкоз-6-фосфат", "Г6Ф", 13.8, "#2563eb"], g3p: ["Глицерин-3-фосфат", "Г3Ф", 9.2, "#7c3aed"] };
  const DK = Object.keys(CMP);
  const ACC = { adp: ["ADP + Pᵢ → ATP", "atp"], glc: ["Глюкоз + Pᵢ → глюкоз-6-фосфат", "g6p"], gol: ["Глицерин + Pᵢ → глицерин-3-фосфат", "g3p"],
    cr: ["Креатин + Pᵢ → креатинфосфат", "pcr"], pyr: ["Пируват + Pᵢ → фосфоенолпируват", "pep"] };
  const AKc = Object.keys(ACC);
  const INH = { none: "Байхгүй", dnp: "2,4-Динитрофенол (задлагч)", oli: "Олигомицин (ATP синтазыг хаана)", cn: "Цианид (IV комплексийг хаана)" };
  const IK = Object.keys(INH);
  const RT = (t) => RkJ * (t + 273.15);
  const dGof = (a, d, p, t) => DG0 + RT(t) * Math.log(Math.max(1e-3, d) * Math.max(1e-3, p) / Math.max(1e-3, a) * 1e-3);
  let seed = 1;
  function trueConc(k) { const r = rng((seed ^ Math.imul(CK.indexOf(k) + 1, 0x5bd1e995)) >>> 0); return CELL[k][2].map((v) => v * (1 + 0.06 * (r() * 2 - 1))); }
  function yieldOf(sh, o2, inh) {
    const aer = !!o2 && inh !== "oli" && inh !== "cn", leak = inh === "dnp" ? 0.9 : 0, nc = sh === "ma" ? 2.5 : 1.5, k = aer ? 1 - leak : 0;
    const st = { gly: 2, gtp: aer ? 2 : 0, oxc: 2 * nc * k, oxm: 8 * 2.5 * k, oxf: 2 * 1.5 * k }, ox = st.oxc + st.oxm + st.oxf, tot = st.gly + st.gtp + ox;
    return { aer, leak, st, ox, tot, o2c: aer ? 6 : 0, lac: aer ? 0 : 2, po: aer ? ox / 12 : 0 };
  }
  const runName = (r) => (r.inh !== "none" ? { dnp: "DNP", oli: "Олигомицин", cn: "Цианид" }[r.inh] : !r.o2 ? "Агааргүй" : r.sh === "ma" ? "O₂ · МА" : "O₂ · Г3Ф");
  const coup = (a, d) => { const gA = CMP[ACC[a][1]][2], gD = CMP[d][2], net = gA - gD; return { gA, gD, net, K: Math.exp(-net / RT(25)) }; };
  const LY = (g) => 0.45 + g / 65 * 4.3;
  const atpAt = (y, f) => { const g1 = clamp(f / 0.22, 0, 1); let n = -2 * clamp(g1 / 0.35, 0, 1) + 4 * clamp((g1 - 0.35) / 0.65, 0, 1);
    if (y.aer) n += y.st.gtp * clamp((f - 0.32) / 0.23, 0, 1) + y.ox * clamp((f - 0.55) / 0.45, 0, 1); return n; };
  const stage = (y, f) => (f < 0.22 ? "Гликолиз (цитозол)" : !y.aer ? "Лактатын исгэлт (NAD⁺ сэргэнэ)" : f < 0.32 ? "Пируват → ацетил-КоА (ПДГ)" : f < 0.55 ? "Кребсийн мөчлөг" : "Амьсгалын гинж, ATP синтаз");

  /* ---- 3D: фосфат шилжүүлэх потенциалын шат ---- */
  const LX = -7.0, LZ = -1.7;
  X.add(X.rbox(1.9, 0.22, 1.0, 0.06, "#1e293b", { r: 0.5 }), LX + 0.6, 0, LZ); X.add(X.box(0.1, 4.7, 0.1, "#334155"), LX, 0.22, LZ);
  DK.forEach((k) => { const c = CMP[k]; X.add(X.rbox(0.42, 0.15, 0.24, 0.04, c[3], { r: 0.4 }), LX + 0.3, LY(c[2]) - 0.075, LZ);
    const t = X.text(`${c[1]} −${c[2].toFixed(1)}`, { w: 1.05, size: 44, color: "#0f172a", bg: "#f8fafc" }); X.add(t, LX + 1.12, LY(c[2]), LZ + 0.02); X.tag(t, `${c[0]}: ΔG°′(гидролиз) = −${c[2]} кЖ/моль`); });
  const lt = X.text("ΔG°′ гидролиз, кЖ/моль", { w: 1.9, size: 40, color: "#f8fafc", bg: "#1e293b" }); X.add(lt, LX + 0.7, 5.25, LZ);
  const arw = arrowObj(X, "#16a34a", 0.045), pball = X.sphere(0.12, "#f97316"); X.g.add(pball); pball.visible = false;
  X.tag(arw.g, "Фосфат бүлгийн шилжилт: өндөр потенциалтай донороос бага руу (ногоон — явагдана, улаан — явагдахгүй)");
  /* ---- ATP молекул, ATP–ADP мөчлөг ---- */
  const AP = [-2.5, 3.3, -1.6], ag = new T.Group(); X.add(ag, AP[0], AP[1], AP[2]);
  X.add(X.cyl(1.1, 1.2, 0.18, "#1e293b", { r: 0.5, seg: 36 }), AP[0], 0, AP[2]);
  const amv = molView(X, ag, 34, 36, 0.34);
  const BASE = (() => {
    const at = [], bd = [], add = (e, x, y, z = 0) => (at.push([e, x, y, z, 1]), at.length - 1), b = (i, j) => bd.push([i, j]), D = Math.PI / 180;
    const c6 = [-3.3, 0.9], hv = (k) => [c6[0] + 0.8 * Math.cos((90 + 60 * k) * D), c6[1] + 0.8 * Math.sin((90 + 60 * k) * D)];
    const iC6 = add("C", ...hv(0)), iN1 = add("N", ...hv(1)), iC2 = add("C", ...hv(2)), iN3 = add("N", ...hv(3)), iC4 = add("C", ...hv(4)), iC5 = add("C", ...hv(5));
    b(iC6, iN1); b(iN1, iC2); b(iC2, iN3); b(iN3, iC4); b(iC4, iC5); b(iC5, iC6); b(iC6, add("N", c6[0], c6[1] + 1.8));
    const c5 = [c6[0] + 1.244, c6[1]], pv = (a) => [c5[0] + 0.68 * Math.cos(a * D), c5[1] + 0.68 * Math.sin(a * D)];
    const iN7 = add("N", ...pv(72)), iC8 = add("C", ...pv(0)), iN9 = add("N", ...pv(-72)); b(iC5, iN7); b(iN7, iC8); b(iC8, iN9); b(iN9, iC4);
    const cr = [-0.75, -1.0], rv = (a, e) => add(e, cr[0] + 0.68 * Math.cos(a * D), cr[1] + 0.68 * Math.sin(a * D), 0.25 * Math.sin(2 * a * D));
    const r1 = rv(144, "C"), r4o = rv(72, "O"), r4 = rv(0, "C"), r3 = rv(-72, "C"), r2 = rv(-144, "C"); b(iN9, r1); b(r1, r4o); b(r4o, r4); b(r4, r3); b(r3, r2); b(r2, r1);
    const o2p = add("O", at[r2][1] - 0.3, at[r2][2] - 1.0, 0.3), o3p = add("O", at[r3][1] + 0.3, at[r3][2] - 1.0, 0.3); b(r2, o2p); b(r3, o3p);
    const c5p = add("C", 0.68, -0.4, -0.2), o5 = add("O", 1.5, -0.85), pa = add("P", 2.45, -0.45), oab = add("O", 3.4, -0.85), pb = add("P", 4.35, -0.45), obg = add("O", 5.3, -0.85), pg = add("P", 6.25, -0.45);
    b(r4, c5p); b(c5p, o5); b(o5, pa); b(pa, oab); b(oab, pb); b(pb, obg);
    [[2.45, 0.6, 0], [2.45, -0.75, 1.0]].forEach((q) => b(pa, add("O", ...q))); [[4.35, 0.6, 0], [4.35, -0.75, 1.0]].forEach((q) => b(pb, add("O", ...q)));
    const gb = bd.length; b(obg, pg); const gam = [pg]; [[6.25, 0.6, 0], [6.25, -0.75, 1.0], [7.15, -0.3, -0.6]].forEach((q) => { const i = add("O", ...q); b(pg, i); gam.push(i); });
    const w = [add("O", 8.4, 1.4, 0.2), add("H", 9.1, 1.9, 0.2), add("H", 7.8, 2.0, 0.2)]; b(w[0], w[1]); b(w[0], w[2]);
    at.forEach((a) => { a[1] -= 1.6; a[2] -= 0.4; }); return { at, bd, gam, gb, w };
  })();
  const ring = new T.Mesh(new T.TorusGeometry(2.25, 0.03, 8, 72), own(X, "#94a3b8", { r: 0.5 })); X.add(ring, AP[0], AP[1], AP[2] - 0.2);
  const cyc = imesh(X, new T.ConeGeometry(0.11, 0.3, 12), own(X, "#ffffff", { r: 0.4 }), 2, null, "#16a34a"); cyc.setColorAt(1, X.col("#f97316"));
  X.tag(ring, "ATP–ADP мөчлөг: катаболизм ADP + Pᵢ → ATP (ногоон), ажил/биосинтез ATP → ADP + Pᵢ (улбар)"); X.tag(amv.A, "ATP⁴⁻: аденин, рибоз, α-β-γ фосфат (P — улбар шар); γ-фосфоангидрид холбоо");
  /* ---- митохондри, гликолиз ---- */
  const MC = [3.7, 2.0, -1.6];
  const outer = X.sphere(1, own(X, "#fdba74", { op: 0.2, r: 0.4, side: true }), { seg: 36 }); outer.scale.set(2.6, 1.15, 1.25); X.add(outer, MC[0], MC[1], MC[2]);
  const inner = X.sphere(1, own(X, "#f9a8d4", { op: 0.26, r: 0.4, side: true }), { seg: 32 }); inner.scale.set(2.35, 0.95, 1.05); X.add(inner, MC[0], MC[1], MC[2]);
  X.tag(outer, "Митохондри: гадна ба дотор мембран, матрикс, кристууд");
  const cmat = own(X, "#f472b6", { op: 0.32, r: 0.5 });
  [-1.45, -0.55, 0.35].forEach((dx) => { const f = Math.sqrt(1 - (dx / 2.35) ** 2), h = 1.5 * f, d = 1.6 * f; X.add(X.box(0.06, h, d, cmat), MC[0] + dx, MC[1] - h / 2, MC[2]); });
  const kre = new T.Group(); X.add(kre, MC[0] - 1.0, MC[1] + 0.05, MC[2] + 0.35); kre.add(new T.Mesh(new T.TorusGeometry(0.42, 0.045, 8, 40), own(X, "#facc15", { r: 0.4, e: "#facc15", ei: 0.2 })));
  const kn = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.35 }), 8, kre, "#fde68a");
  for (let i = 0; i < 8; i++) put(kn, i, 0.42 * Math.cos(i * TAU / 8), 0.42 * Math.sin(i * TAU / 8), 0, 0.075); U(kn); X.tag(kn, "Кребсийн мөчлөг (матрикс): 3 NADH, 1 FADH₂, 1 GTP, 2 CO₂ / ацетил-КоА");
  const CX = [0.0, 0.5, 1.0], CC = ["#2563eb", "#7c3aed", "#059669"], EY = MC[1] - 0.55, EZz = MC[2] + 0.8;
  const CN = ["I комплекс (NADH дегидрогеназа)", "III комплекс (цитохром bc₁)", "IV комплекс (цитохром оксидаза)"];
  CX.forEach((dx, i) => { const c = X.cyl(0.17, 0.17, 0.6, CC[i], { r: 0.4 }); X.add(c, MC[0] + dx, EY - 0.3, EZz); X.tag(c, CN[i]); });
  const synX = MC[0] + 1.6, syn = new T.Group(); X.add(syn, synX, EY - 0.3, EZz);
  syn.add(X.cyl(0.17, 0.17, 0.2, "#b45309", { r: 0.4 })); const stalk = X.cyl(0.04, 0.04, 0.4, "#78350f"); stalk.position.y = 0.2; syn.add(stalk);
  const rotor = new T.Group(); rotor.position.y = 0.62; syn.add(rotor); rotor.add(X.sphere(0.22, "#f59e0b", { seg: 16 }));
  [0, 1, 2].forEach((i) => { const lobe = X.sphere(0.09, "#fbbf24", { seg: 10 }); lobe.position.set(0.2 * Math.cos(i * TAU / 3), 0, 0.2 * Math.sin(i * TAU / 3)); rotor.add(lobe); });
  X.tag(syn, "ATP синтаз (F₀F₁): H⁺ урсгал роторыг эргүүлж ADP + Pᵢ → ATP");
  const NH = LOW() ? 16 : 30, hp = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#ffffff", { e: "#ef4444", ei: 0.6 }), NH, null, "#ef4444"); X.tag(hp, "H⁺ — протоны градиент (мембран хоорондын зай ↔ матрикс)");
  const GN = 10, gly = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.4 }), GN, null, "#cbd5e1");
  const GP = Array.from({ length: GN }, (_, i) => [0.05 + 0.32 * Math.sin(i * 1.3), 0.55 + i * 0.27, -0.6 - 0.05 * i]);
  GP.forEach((p, i) => put(gly, i, p[0], p[1], p[2], 0.1)); U(gly); X.tag(gly, "Гликолизийн 10 урвал (цитозол): глюкоз → 2 пируват, 2 ATP (цэвэр), 2 NADH");
  /* ---- урд эгнээ: дээж, люминометр, колориметр, лактат, ATP-ийн тоолуур ---- */
  const rk = X.rack(5, { gap: 0.36 }); X.add(rk.g, -6.4, 0, 1.7); X.tag(rk.g, "Эсийн хандууд (перхлорын хүчлээр задалж саармагжуулсан)");
  CK.forEach((k, i) => { const v = X.vessel("tube", { r: 0.1, h: 0.75, color: CELL[k][3], op: 0.6, level: 0.5 }); X.add(v.g, -6.4 + rk.slots[i][0], 0.08, 1.7); X.tag(v.g, `Ханд: ${CELL[k][0]}`); });
  const lum = X.device({ w: 1.9, h: 1.2, d: 1.5, label: "Люминометр", screen: { w: 1.5, h: 0.46, y: 0.82, px: 320 } }); X.add(lum.g, -4.3, 0, 1.7, 0.1);
  X.tag(lum.g, "Люминометр: люцифераза + люциферин → гэрэл ∝ [ATP]; PK + ФЕП → ATP + ADP");
  const lwin = new T.Mesh(new T.SphereGeometry(0.16, 14, 10), own(X, "#fef9c3", { e: "#fde047", ei: 0 })); lwin.position.set(-4.3, 1.25, 1.7); X.g.add(lwin);
  const col = X.device({ w: 1.8, h: 1.0, d: 1.4, label: "Колориметр 630 нм", screen: { w: 1.4, h: 0.42, y: 0.68, px: 320 } }); X.add(col.g, -2.1, 0, 1.85, -0.05);
  X.tag(col.g, "Колориметр: Pᵢ + молибдат + малахит ногоон → ногоон-хөх цогцолбор (630 нм)");
  const cuv = X.vessel("cyl", { r: 0.12, h: 0.6, color: "#f8fafc", op: 0.6, level: 0.7 }); X.add(cuv.g, -1.5, 1.0, 1.9);
  const lac = X.vessel("beaker", { r: 0.42, h: 0.85, color: "#fef3c7", op: 0.55, level: 0.02 }); X.add(lac.g, 0.3, 0, 1.9); X.tag(lac.g, "Лактат (агааргүй нөхцөлд хуримтлагдана)");
  const NT = 40, tal = imesh(X, new T.SphereGeometry(1, 12, 8), own(X, "#ffffff", { r: 0.35, e: "#16a34a", ei: 0.15 }), NT, null, "#22c55e"); X.tag(tal, "Нэг глюкозоос гарсан ATP (бөмбөлөг бүр — 1 ATP)");
  const tp = (i) => [1.6 + (i % 8) * 0.42, 0.2 + Math.floor(i / 8) * 0.36, 2.15];
  const cnt = X.device({ w: 2.2, h: 1.1, d: 1.0, label: "ATP тоолуур", screen: { w: 1.9, h: 0.62, y: 0.68, px: 384 } }); X.add(cnt.g, 6.2, 0, 1.5, -0.35);
  X.label("Фосфат шилжүүлэх потенциал", [LX + 0.6, 5.8, LZ]); X.label("ATP⁴⁻ ба ATP–ADP мөчлөг", [AP[0], AP[1] + 2.7, AP[2]]); X.label("Митохондри", [MC[0], MC[1] + 1.55, MC[2]]);
  X.label("Гликолиз", [0.2, 3.5, -0.9]); const lbS = X.label("", [MC[0], MC[1] + 2.35, MC[2]], { cls: "big" }); // митохондрийн дээр (хананы хоосон хэсэг)

  /* ---- төлөв ---- */
  let dgs = [], cps = [], runs = [], as = null, nm = 0, tt = 0, hy = 0, hyK = -1, lacK = -1, talK = -1, scrK = "", cuvK = "";
  const g10 = gate(10);
  const lastDG = () => dgs[dgs.length - 1] || null, lastRun = () => runs[runs.length - 1] || null;
  function decode(r) {
    const atp = r.r1 / KL * DIL / 1000, adp = Math.max(0.02, (r.r2 - r.r1) / KL * DIL / 1000), pi = Math.max(0.05, r.A / EPSP * DILP / 1000);
    return Object.assign(r, { atp, adp, pi, dg: dGof(atp, adp, pi, r.T) });
  }
  function startMeas() {
    const c = P.cell, [a, d, p] = trueConc(c), g = (j) => nz(seed, nm * 7 + j);
    as = { k: "m", c, T: +P.T, t: 0, dur: 3.2, r1: Math.round(KL * a * 1000 / DIL * (1 + 0.01 * g(1))), r2: Math.round(KL * (a + d) * 1000 / DIL * (1 + 0.01 * g(2))),
      A: +(EPSP * p * 1000 / DILP * (1 + 0.015 * g(3)) + 0.002 * g(4)).toFixed(3) };
    nm++;
  }
  function finishMeas() {
    const r = decode({ c: as.c, T: as.T, r1: as.r1, r2: as.r2, A: as.A }); dgs.push(r); if (dgs.length > 20) dgs.shift(); as = null;
    X.row(["ΔG хэмжилт", `${CELL[r.c][0]}, ${r.T} °C`, `RLU ${r.r1} / ${r.r2}; A₆₃₀ ${nf(r.A, 3)}`, `ATP ${nf(r.atp, 2)} · ADP ${nf(r.adp, 2)} · Pᵢ ${nf(r.pi, 2)} мМ`, `ΔG = ${nf(r.dg, 1)} кЖ/моль`]);
    X.note(`${CELL[r.c][1]}: ΔG = ${nf(r.dg, 1)} кЖ/моль (ΔG°′ = −30.5)`); X.step(1); X.setParam("gr", "dg"); setChart(); X.sync();
  }
  function doCouple() {
    const a = P.acc, d = P.don; if (ACC[a][1] === d) { X.note("Донор ба бүтээгдэхүүн ижил нэгдэл — шилжүүлэг утгагүй (ΔG°′ = 0)", true); return; }
    const c = coup(a, d); cps.push({ a, d }); if (cps.length > 20) cps.shift(); as = { k: "c", a, d, t: 0, dur: 2.2 };
    X.row(["Хослол", `${ACC[a][0]} + ${CMP[d][1]}`, `ΔG°′ = +${c.gA} − ${c.gD}`, `K′ = ${sci(c.K)}`, c.net < 0 ? `${nf(c.net, 1)} кЖ/моль — явагдана ✓` : `${sgn(c.net, 1)} кЖ/моль — явагдахгүй ✗`]);
    X.note(c.net < 0 ? `Хослол явагдана: ΔG°′ = ${nf(c.net, 1)} кЖ/моль, K′ = ${sci(c.K)}` : `Явагдахгүй: ΔG°′ = ${sgn(c.net, 1)} кЖ/моль — донорын потенциал хүрэлцэхгүй`, c.net >= 0);
    X.step(2); X.sync();
  }
  function startGlc() { as = { k: "g", sh: P.sh, o2: !!P.o2, inh: P.inh, t: 0, dur: 7 }; X.step(3); }
  function finishGlc() {
    const r = { sh: as.sh, o2: as.o2, inh: as.inh }, y = yieldOf(r.sh, r.o2, r.inh); runs.push(r); if (runs.length > 12) runs.shift(); as = null;
    X.row(["Глюкозын исэлдэлт", `${r.o2 ? "агаартай" : "агааргүй"}, ${r.sh === "ma" ? "малат–аспартат" : "глицерин-3-фосфат"}, ${INH[r.inh]}`,
      `гликолиз ${y.st.gly} · GTP ${y.st.gtp} · ИФ ${nf(y.ox, 1)}`, `O₂ ${y.o2c}, P/O ${nf(y.po, 2)}, лактат ${y.lac}`, `${nf(y.tot, 1)} ATP, η°′ ${nf(100 * y.tot * 30.5 / GLC, 1)} %`]);
    X.note(`${runName(r)}: ${nf(y.tot, 1)} ATP / глюкоз`); X.step(4); X.setParam("gr", "yld"); setChart(); X.sync();
  }
  function setChart() {
    const g = P.gr, base = { type: "line", fit: false, logy: false, xr: undefined, yr: undefined, series: [{ n: "" }] };
    if (g === "lad") {
      X.chartCfg(Object.assign({}, base, { x: "Нэгдэл", y: "ΔG°′ (гидролиз), кЖ/моль", lines: [{ y: -30.5, n: "ATP", c: "#16a34a" }] }));
      X.bars(DK.map((k) => [CMP[k][1], -CMP[k][2], CMP[k][3]])); return;
    }
    if (g === "yld") { const r = lastRun(), y = r && yieldOf(r.sh, r.o2, r.inh);
      X.chartCfg(Object.assign({}, base, { x: r ? `Үе шат — ${runName(r)}` : "Үе шат", y: "ATP / глюкоз", lines: [] }));
      X.bars(y ? [["Гликолиз", y.st.gly, "#f59e0b"], ["Кребс GTP", y.st.gtp, "#facc15"], ["NADH цит.", +y.st.oxc.toFixed(2), "#2563eb"],
        ["NADH мит.", +y.st.oxm.toFixed(2), "#1d4ed8"], ["FADH₂", +y.st.oxf.toFixed(2), "#7c3aed"]] : null); return; }
    if (g === "cmp") { X.chartCfg(Object.assign({}, base, { x: "Нөхцөл", y: "ATP / глюкоз", lines: [] }));
      X.bars(runs.length ? runs.slice(-8).map((r) => [runName(r), +yieldOf(r.sh, r.o2, r.inh).tot.toFixed(1), r.inh !== "none" || !r.o2 ? "#94a3b8" : "#16a34a"]) : null); return; }
    X.chartCfg(Object.assign({}, base, { x: "Эсийн дээж", y: "ΔG, кЖ/моль", lines: [{ y: -30.5, n: "ΔG°′ = −30.5", c: "#e11d48" }] }));
    X.bars(dgs.length ? dgs.slice(-8).map((r) => [CELL[r.c][1], +r.dg.toFixed(1), CELL[r.c][3]]) : null);
  }
  function summary() {
    const cells = new Set(dgs.map((r) => r.c)), ok1 = cells.size >= 2 && dgs.every((r) => Math.abs(r.dg) > 30.5);
    const cv = cps.map((c) => Object.assign({}, c, coup(c.a, c.d))), ok2 = cv.some((c) => c.net < 0) && cv.some((c) => c.net > 0);
    const ok3 = cv.some((c) => c.a === "adp" && ["pep", "bpg", "pcr"].includes(c.d)) && cv.some((c) => c.d === "atp" && (c.a === "glc" || c.a === "gol"));
    const aer = runs.filter((r) => r.o2 && r.inh === "none"), ok4 = aer.some((r) => r.sh === "ma") && aer.some((r) => r.sh === "g3p");
    const ok5 = runs.some((r) => !r.o2 || r.inh !== "none"), la = aer[aer.length - 1], ya = la && yieldOf(la.sh, true, "none");
    const ok6 = !!ya && Math.abs(+P.pred - ya.tot) <= 2, ld = lastDG(), ok7 = !!ld && !!ya;
    const sc = 20 * ok1 + 15 * ok2 + 10 * ok3 + 15 * ok4 + 15 * ok5 + 10 * ok6 + 15 * ok7;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` +
      `${ck(ok1)} Бодит ΔG: ${dgs.length ? [...cells].map((c) => { const r = dgs.filter((x) => x.c === c).pop(); return `${esc(CELL[c][1])} ${nf(r.dg, 1)}`; }).join(", ") + " кЖ/моль" : "хэмжээгүй"} ` +
      "— эсэд [ATP]/[ADP][Pᵢ] тэнцвэрээс хол тул |ΔG| ≈ 47–57 кЖ/моль &gt; 30.5 (≥ 2 эс)<br>" +
      `${ck(ok2)} Хослол: ${cv.length ? cv.slice(-5).map((c) => `${esc(CMP[ACC[c.a][1]][1])}←${esc(CMP[c.d][1])} ${sgn(c.net, 1)}`).join("; ") : "шалгаагүй"} (явагдах ба явагдахгүй тохиолдол)<br>` +
      `${ck(ok3)} ATP — завсрын тээгч: ФЕП/1,3-БФГ/КрФ → ADP (субстратын түвшний фосфоржилт) ба ATP → глюкоз/глицерин хоёулаа шалгасан<br>` +
      `${ck(ok4)} Агаартай исэлдэлт: малат–аспартат 32, глицерин-3-фосфат 30 ATP (P/O: NADH 2.5, FADH₂ 1.5) — хоёр шаттл хоёулаа<br>` +
      `${ck(ok5)} Харьцуулалт: агааргүй (2 ATP + 2 лактат) эсвэл задлагч/саатуулагчтай туршилт<br>` +
      `${ck(ok6)} Таамаг ${+P.pred} ATP ↔ тооцоо ${ya ? nf(ya.tot, 0) : "—"} (±2)<br>` +
      `${ck(ok7)} Ашигт үйл: η°′ = ${ya ? nf(100 * ya.tot * 30.5 / GLC, 1) : "—"} % (ΔG°′); бодит ΔG-ээр ${ya && ld ? nf(100 * ya.tot * Math.abs(ld.dg) / GLC, 1) : "—"} % ` +
      `(ΔG°′ глюкоз = −${GLC} кЖ/моль)<br><small>Үлдсэн энерги дулаан болно (задлагч — бор өөхний UCP1 шиг). ΔG°′ утга — стандарт лавлах; ` +
      "эсийн концентрац — лавлах утга ±6 % (seed), ачаалалтай булчин — сургалтын утга.</small>");
    X.step(5);
  }

  function drawATP() {
    const k = Math.round(hy * 50); if (k === hyK) return; hyK = k;
    const e = ease(hy), at = BASE.at.map((a) => a.slice()), bd = BASE.bd.slice();
    BASE.gam.forEach((i) => { at[i][1] += 1.8 * e; at[i][2] += 1.1 * e; at[i][3] += 0.4 * e; });
    const wv = clamp(1 - Math.abs(hy - 0.45) / 0.45, 0, 1); BASE.w.forEach((i) => { at[i][4] = wv; at[i][1] -= 1.2 * wv; at[i][2] -= 0.6 * wv; });
    if (e > 0.25) bd[BASE.gb] = null; amv.draw(at, bd);
  }
  function anim3D(dt) {
    tt += dt; ag.rotation.y = 0.4 * Math.sin(tt * 0.3);
    const f = as ? clamp(as.t / as.dur, 0, 1) : 0;
    // ATP–ADP мөчлөгийн сум
    [0, 1].forEach((i) => { const a = tt * 0.6 + i * Math.PI; _q.setFromAxisAngle(_d.set(0, 0, 1), a);
      _m4.compose(_v.set(AP[0] + 2.25 * Math.cos(a), AP[1] + 2.25 * Math.sin(a), AP[2] - 0.2), _q, _s.set(1, 1, 1)); cyc.setMatrixAt(i, _m4); }); U(cyc);
    // гидролиз/хослол: γ-фосфат салж донороос хүлээн авагч руу
    const hT = as && as.k === "c" && as.d === "atp" ? Math.sin(Math.PI * f) : 0; hy += (hT - hy) * Math.min(1, dt * 5); drawATP();
    const c = coup(P.acc, P.don), gD = CMP[P.don][2], gA = CMP[ACC[P.acc][1]][2];
    arw.set(LX - 0.32, LY(gD), LZ + 0.1, 0, gA < gD ? -1 : 1, 0, Math.abs(LY(gA) - LY(gD))); arw.m.color.copy(X.col(c.net < 0 ? "#16a34a" : "#dc2626")); arw.m.emissive.copy(arw.m.color);
    pball.visible = !!(as && as.k === "c"); if (pball.visible) pball.position.set(LX - 0.32, lerp(LY(gD), LY(gA), ease(f)), LZ + 0.1);
    // хэмжилт
    lwin.material.emissiveIntensity = as && as.k === "m" && f < 0.66 ? 1.5 * (0.6 + 0.4 * Math.sin(tt * 14)) : 0.05;
    const ck2 = as && as.k === "m" && f > 0.66 ? mix("#f8fafc", "#0f766e", clamp(as.A / 0.9, 0, 1) * ease((f - 0.66) / 0.34)) : lastDG() ? mix("#f8fafc", "#0f766e", clamp(lastDG().A / 0.9, 0, 1)) : "#f8fafc";
    if (ck2 !== cuvK) { cuvK = ck2; cuv.setColor(ck2, 0.7); }
    // глюкозын исэлдэлт
    const g = as && as.k === "g" ? as : null, y = g ? yieldOf(g.sh, g.o2, g.inh) : null;
    for (let i = 0; i < GN; i++) gly.setColorAt(i, X.col(g && f >= i / GN * 0.22 ? (f < 0.22 ? "#f59e0b" : "#16a34a") : "#cbd5e1")); U(gly);
    kre.rotation.z -= dt * (g && y.aer && f > 0.32 && f < 0.55 ? 3 : 0.15);
    const oxOn = !!(g && y.aer && f > 0.55); if (oxOn) rotor.rotation.y += dt * 9 * (1 - y.leak);
    for (let i = 0; i < NH; i++) {
      if (!oxOn) { hide(hp, i); continue; } const s = (tt * 0.45 + i / NH) % 1, cx = MC[0] + CX[i % 3];
      let x, yy; if (s < 0.4) { x = cx; yy = EY - 0.5 + s / 0.4 * 1.2; } else if (s < 0.7) { const u = (s - 0.4) / 0.3; x = lerp(cx, g.inh === "dnp" ? MC[0] - 1.6 + hash(i) * 3 : synX, u); yy = EY + 0.75; }
      else { const u = (s - 0.7) / 0.3; x = g.inh === "dnp" ? MC[0] - 1.6 + hash(i) * 3 : synX; yy = EY + 0.75 - u * 1.25; }
      put(hp, i, x, yy, EZz + 0.12 * Math.sin(i), 0.05);
    }
    U(hp);
    const n = g ? atpAt(y, f) : lastRun() ? yieldOf(lastRun().sh, lastRun().o2, lastRun().inh).tot : 0, ti = clamp(Math.round(n), 0, NT);
    if (ti !== talK) { talK = ti; for (let i = 0; i < NT; i++) { if (i < ti) { const p = tp(i); put(tal, i, p[0], p[1] + 0.16, p[2], 0.15); } else hide(tal, i); } U(tal); }
    const lv = g && !y.aer ? 0.02 + 0.5 * clamp((f - 0.22) / 0.78, 0, 1) : lastRun() && !yieldOf(lastRun().sh, lastRun().o2, lastRun().inh).aer ? 0.52 : 0.02;
    if (Math.abs(lv - lacK) > 0.005) { lacK = lv; lac.setLevel(lv); }
  }
  function screens() {
    const f = as ? clamp(as.t / as.dur, 0, 1) : 0, g = as && as.k === "g" ? as : null, y = g ? yieldOf(g.sh, g.o2, g.inh) : null, lr = lastRun(), ld = lastDG();
    const n = g ? atpAt(y, f) : lr ? yieldOf(lr.sh, lr.o2, lr.inh).tot : 0, key = [nf(n, 1), as ? as.k + nf(f, 2) : "-", ld ? ld.r1 : 0].join("|"); if (key === scrK) return; scrK = key;
    cnt.scr.set([`ATP ${sgn(n, 1)}`, g ? stage(y, f) : lr ? runName(lr) : "бэлэн"]);
    lum.scr.set([as && as.k === "m" ? `RLU ${f < 0.33 ? as.r1 : f < 0.66 ? as.r2 : as.r2}` : ld ? `RLU ${ld.r1}` : "RLU —"]);
    col.scr.set([as && as.k === "m" && f > 0.66 ? `A₆₃₀ ${nf(as.A * ease((f - 0.66) / 0.34), 3)}` : ld ? `A₆₃₀ ${nf(ld.A, 3)}` : "A₆₃₀ —"]);
    lbS.set(g ? `${stage(y, f)} · ATP ${sgn(n, 1)}` : lr ? `${runName(lr)}: ${nf(n, 1)} ATP` : "ATP / глюкоз");
  }

  const I = {
    title: "Эсийн энергийн солилцоо: ATP-ийн гидролиз, энергийн хослол, глюкозын исэлдэлтийн ATP-ийн гарц",
    goal: "Эсийн хандын ATP, ADP-г <b>люциферазын гэрлээр</b>, Pᵢ-г <b>малахит ногооны</b> аргаар хэмжиж <b>бодит ΔG</b>-г тооцож стандарт ΔG°′-тэй харьцуулах; фосфат бүлэг шилжүүлэх " +
      "потенциалын шатаар <b>энергийн хослолыг</b> (ΔG°′, K′) шалгаж ATP-ийн <b>завсрын тээгч</b> үүргийг тогтоох; глюкозын исэлдэлтийн үе шат бүрийн <b>ATP-ийн гарцыг</b> " +
      "(гликолиз, Кребс, амьсгалын гинж), шаттл, хүчилтөрөгч, задлагч/саатуулагчийн нөлөөг тоолж <b>ашигт үйлийг</b> тооцох.",
    kit: ["Эсийн хандууд: эритроцит, гепатоцит, булчин, нейрон (перхлорын хүчлээр задалж KOH-оор саармагжуулсан, 100× шингэлсэн)", "Люминометр; люцифераза + D-люциферин; пируваткиназа + ФЕП (ADP → ATP)",
      "Колориметр 630 нм; молибдат + малахит ногоон урвалж", "Фосфат шилжүүлэх потенциалын хүснэгт (ΔG°′ гидролиз)",
      "Митохондрийн загвар: I, III, IV комплекс, ATP синтаз; 2,4-динитрофенол, олигомицин, цианид (зөвхөн загвар)"],
    theory: "<p><b>ATP⁴⁻</b> = аденин + рибоз + 3 фосфат; β–γ ба α–β <b>фосфоангидрид</b> холбоо. Гидролиз ATP + H₂O → ADP + Pᵢ: ΔG°′ = −30.5 кЖ/моль (pH 7, Mg²⁺). " +
      "Шалтгаан: цэнэгийн түлхэлт сулрах, Pᵢ-ийн резонансын тогтворжилт, бүтээгдэхүүний ионжилт ба гидратжилт.</p>" +
      "<p><b>Бодит ΔG</b> = ΔG°′ + RT·ln([ADP][Pᵢ]/[ATP]) (концентрац моль/л). Эритроцит: 2.25, 0.25, 1.65 мМ → ΔG ≈ −52 кЖ/моль. " +
      "Хэмжилт: RLU₁ = k·[ATP], RLU₂ = k·([ATP] + [ADP]) (k = 2·10⁴ RLU/мкМ, 100× шингэлэлт — сургалтын), [Pᵢ] = A₆₃₀/(ε·l) (500× шингэлэлт), ε = 0.040 мкМ⁻¹·см⁻¹ (сургалтын).</p>" +
      "<p><b>Хослол:</b> A + Pᵢ → A–P (ΔG°′₁ &gt; 0) + донор–P → донор (ΔG°′₂ &lt; 0): ΔG°′ = ΔG°′₁ + ΔG°′₂, K′ = e<sup>−ΔG°′/RT</sup>. Фосфат бүлэг өндөр потенциалтай (ФЕП −61.9, 1,3-БФГ −49.3, " +
      "КрФ −43.0) нэгдлээс ATP (−30.5)-руу, ATP-ээс бага потенциалтай (Г6Ф −13.8, Г3Ф −9.2) руу шилжинэ — ATP завсрын байрлалтай.</p>" +
      "<p><b>Глюкоз:</b> C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O, ΔG°′ ≈ −2870 кЖ/моль. Гликолиз: −2 + 4 = 2 ATP, 2 NADH; ПДГ: 2 NADH; Кребс (×2): 6 NADH, 2 FADH₂, 2 GTP. " +
      "Исэлдэлтийн фосфоржилт: NADH → 2.5, FADH₂ → 1.5 ATP; цитозолын NADH малат–аспартатаар 2.5, глицерин-3-фосфатаар 1.5 → 32 эсвэл 30 ATP. " +
      "Агааргүй: 2 ATP + 2 лактат. Задлагч H⁺ градиентыг алдуулж ATP-ийн оронд дулаан ялгаруулна; олигомицин, цианид амьсгалын гинжийг зогсооно.</p>",
    safety: "Перхлорын хүчил хүчтэй исэлдүүлэгч, идэмхий — татах шүүгээнд, хамгаалах шил, бээлийтэй; органик бодистой хадгалахгүй. Малахит ногоон хортой — арьсанд хүргэхгүй. " +
      "2,4-динитрофенол, олигомицин, цианид маш хортой — энд зөвхөн загвар; бодит лабораторид зөвшөөрөлтэй, тусгай журмаар. Хүний цусны дээжийг халдвартай гэж үзэж ажиллана.",
    steps: ["Эсийн хандыг сонгож температурыг (25 эсвэл 37 °C) тохируулна", "«ATP, ADP, Pᵢ хэмжих» — RLU ба A₆₃₀-аас концентрац, бодит ΔG-г тооцоолж 2–3 эсэд давтана",
      "Хүлээн авагч урвал ба фосфатын донорыг сонгож «Хослолыг шалгах» — явагдах/явагдахгүйг ΔG°′, K′-ээр тогтооно", "Таамаглалаа (ATP/глюкоз) оруулаад «Глюкозыг исэлдүүлэх»",
      "Шаттл, O₂, задлагч/саатуулагчийг өөрчилж ATP, O₂, лактатыг харьцуулна", "«Дүгнэлт» — ашигт үйл, ATP-ийн үүрэг"],
    params: [
      { k: "cell", n: "Эсийн ханд", opts: CK.map((k) => [k, CELL[k][0]]), v: "ery" },
      { k: "T", n: "Температур", opts: [[25, "25 °C (стандарт)"], [37, "37 °C (биеийн)"]], v: 37 },
      { k: "acc", n: "Хүлээн авагч урвал (ΔG°′ > 0)", opts: AKc.map((k) => [k, `${ACC[k][0]} (+${CMP[ACC[k][1]][2]})`]), v: "glc" },
      { k: "don", n: "Фосфатын донор (ΔG°′ гидролиз)", opts: DK.map((k) => [k, `${CMP[k][0]} (−${CMP[k][2]})`]), v: "atp" },
      { k: "sh", n: "Цитозолын NADH-ийн шаттл", opts: [["ma", "Малат–аспартат (2.5 ATP/NADH)"], ["g3p", "Глицерин-3-фосфат (1.5 ATP/NADH)"]], v: "ma" },
      { k: "o2", n: "Хүчилтөрөгчтэй (агаартай)", bool: true, v: true },
      { k: "inh", n: "Задлагч / саатуулагч", opts: IK.map((k) => [k, INH[k]]), v: "none" },
      { k: "pred", n: "Таны таамаг: ATP / глюкоз", min: 0, max: 40, step: 1, v: 0 },
      { k: "gr", n: "График", opts: [["dg", "Эсийн бодит ΔG"], ["lad", "Фосфат шилжүүлэх потенциал"], ["yld", "ATP-ийн гарц үе шатаар"], ["cmp", "Нөхцөлийн харьцуулалт"]], v: "dg" },
    ],
    actions: [{ k: "meas", n: "ATP, ADP, Pᵢ хэмжих → ΔG", icon: "play", pri: true }, { k: "cpl", n: "Хослолыг шалгах", icon: "arrow" },
      { k: "glc", n: "Глюкозыг исэлдүүлэх", icon: "fire" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Эсийн дээж", y: "ΔG, кЖ/моль", type: "line" },
    cols: ["Туршилт", "Нөхцөл", "Хэмжилт", "Тооцоо", "Үр дүн"],
    view: { pos: [-0.3, 8.4, 17.4], target: [-0.3, 2.2, -0.4] },
    reset() { seed = newSeed(); dgs = []; cps = []; runs = []; as = null; nm = 0; hy = 0; hyK = lacK = talK = -1; scrK = cuvK = ""; X.clearRows(); X.result(null); setChart(); drawATP(); screens(); },
    onParam(k) { if (k === "gr") setChart(); if (k === "cell" || k === "T") X.step(0); if (k === "acc" || k === "don") X.step(2); if (k === "pred") X.step(3); scrK = ""; },
    onAction(k) {
      if (k === "chk") { summary(); return; }
      if (as) { X.note("Туршилт явж байна — дуусахыг хүлээнэ үү", true); return; }
      if (k === "meas") startMeas(); else if (k === "cpl") doCouple(); else if (k === "glc") startGlc();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (as) { as.t = Math.min(as.dur, as.t + dt); if (as.t >= as.dur) { if (as.k === "m") finishMeas(); else if (as.k === "g") finishGlc(); else as = null; } }
      anim3D(dt); if (g10(dt)) screens();
    },
    read() {
      const ld = lastDG(), c = coup(P.acc, P.don), lr = lastRun(), y = lr && yieldOf(lr.sh, lr.o2, lr.inh), g = as && as.k === "g" ? as : null;
      const n = g ? atpAt(yieldOf(g.sh, g.o2, g.inh), as.t / as.dur) : y ? y.tot : null;
      return [["Эсийн ханд", CELL[P.cell][1]], ["Сүүлийн ΔG", ld ? nf(ld.dg, 1) : "—", ld ? "кЖ/моль" : ""], ["Хослол ΔG°′", ACC[P.acc][1] === P.don ? "0" : sgn(c.net, 1), "кЖ/моль"],
        ["K′ (25 °C)", ACC[P.acc][1] === P.don ? "1" : sci(c.K)], ["ATP / глюкоз", n == null ? "—" : nf(n, 1)], ["O₂ / глюкоз", y ? String(y.o2c) : "—", y ? "моль" : ""],
        ["Ашигт үйл η°′", y ? nf(100 * y.tot * 30.5 / GLC, 1) : "—", y ? "%" : ""], ["Явц", as ? `${nf(100 * as.t / as.dur, 0)} %` : "бэлэн"]];
    },
    busy: () => !!as,
    snap: () => ({ sd: seed, nm, d: dgs.map((r) => [CK.indexOf(r.c), r.T, r.r1, r.r2, r.A]), c: cps.map((c) => [AKc.indexOf(c.a), DK.indexOf(c.d)]),
      g: runs.map((r) => [r.sh === "ma" ? 1 : 0, r.o2 ? 1 : 0, IK.indexOf(r.inh)]),
      a: as ? { k: as.k, t: as.t, d: as.dur, c: as.c ? CK.indexOf(as.c) : -1, T: as.T || 0, r1: as.r1 || 0, r2: as.r2 || 0, A: as.A || 0, ac: as.a ? AKc.indexOf(as.a) : -1, dn: as.d ? DK.indexOf(as.d) : -1,
        sh: as.sh === "ma" ? 1 : 0, o2: as.o2 ? 1 : 0, in: as.inh ? IK.indexOf(as.inh) : 0 } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, 1) >>> 0; nm = int(s.nm, 0, 1e6, 0);
      const ck0 = (v) => CK[int(v, 0, CK.length - 1, 0)];
      dgs = pickArr(s.d, 20).filter(Array.isArray).map((a) => decode({ c: ck0(a[0]), T: oneOf(+a[1], [25, 37], 37), r1: int(a[2], 1, 1e7, 1), r2: int(a[3], 1, 1e7, 1), A: num(a[4], 0, 5, 0) }));
      cps = pickArr(s.c, 20).filter(Array.isArray).map((a) => ({ a: AKc[int(a[0], 0, AKc.length - 1, 0)], d: DK[int(a[1], 0, DK.length - 1, 0)] }));
      runs = pickArr(s.g, 12).filter(Array.isArray).map((a) => ({ sh: a[0] === 1 ? "ma" : "g3p", o2: a[1] === 1, inh: IK[int(a[2], 0, IK.length - 1, 0)] }));
      const a = s.a; as = null;
      if (a && typeof a === "object" && ["m", "c", "g"].includes(a.k)) {
        as = { k: a.k, t: num(a.t, 0, 10, 0), dur: num(a.d, 0.5, 10, 2) };
        if (a.k === "m") Object.assign(as, { c: ck0(a.c), T: oneOf(+a.T, [25, 37], 37), r1: int(a.r1, 1, 1e7, 1), r2: int(a.r2, 1, 1e7, 1), A: num(a.A, 0, 5, 0) });
        if (a.k === "c") Object.assign(as, { a: AKc[int(a.ac, 0, AKc.length - 1, 0)], d: DK[int(a.dn, 0, DK.length - 1, 0)] });
        if (a.k === "g") Object.assign(as, { sh: a.sh === 1 ? "ma" : "g3p", o2: a.o2 === 1, inh: IK[int(a.in, 0, IK.length - 1, 0)] });
      }
      hyK = lacK = talK = -1; scrK = cuvK = ""; setChart(); drawATP(); screens();
    },
    dispose() {},
  };
  return I;
};

L.sim("cbx", (X, mode, sub) => (M[mode] || M.tenz)(X, sub));
})();
