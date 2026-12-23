/* surgalt.mn — лабораторийн хөдөлгүүр «chg»: ерөнхий хими (chgen) ба цахилгаан хими (chelec) — 6 горим.
   sol   — уусах чанар: 8 бодис × 4 уусгагчийн (ус, этанол, ацетон, гексан) сорьцны матриц (чанарын сорил 0.05 г / 5 г), ханасан уусмалыг
           ууршуулж аналитик жингээр (0.1 мг) S, г/100 г хэмжих; «уусдаг / бага уусдаг / уусдаггүй», уусгагчийн туйлшрал ε ба бөөмсийн загвар
   ph    — универсал индикатор цаас: дээжийг дүрж өнгийг шкалтай харьцуулан уншиж 3D pH шкал дээр байрлуулах, [H⁺] ↔ pH тооцоо (асуулт),
           HCl / NaOH / CH₃COOH-ийн 10× шаталсан шингэрүүлэлт — хүчтэй хүчил нэгжээр, сул хүчил хагас нэгжээр өөрчлөгдөж 7-д ойртох
   mass  — 0.01 г жин дээр задгай / бөмбөлөгтэй / бөглөөтэй колбонд CaCO₃ + HCl, CuSO₄ + NaOH, төмөр ноосны шаталт; Δm, агаарын түлхэлт,
           бөглөө нисэх даралт, битүү савыг нээхэд гарах/орох хий, n(CO₂):n(CaCO₃) харьцаагаар коэффициент батлах
   pot   — СУЭ (Pt | H₂ | H⁺), каломель, Ag/AgCl лавлах электродын эсрэг 7 металлын потенциал, E° шат, Нернстийн муруй E–lg c (налалт 59/n мВ, T),
           хоёр хагас элементийн хүчдэлийг урьдчилан таамаглаж шалгах
   ser   — 6 металл × 6 ионы шилжүүлэх урвалын дусал хавтан + галогены (Cl₂, Br₂, I₂ × Cl⁻, Br⁻, I⁻) сорил, урвалын тоогоор цуваа эрэмбэлэх,
           Cu-тай шүүлтүүр цаасан микро элементийн хүчдэлээр батлах, E°-ээр урвал аяндаа явагдах эсэхийг таамаглах
   redox — исэлдэлтийн зэрэг (асуулт), MnO₄⁻ + Fe²⁺, Cr₂O₇²⁻ + I⁻, MnO₄⁻ + C₂O₄²⁻, Cu + Ag⁺ урвалын өнгө ба электрон тоологч, электрон-ионы
           аргаар хагас урвал тэгшитгэх тоглоом (H₂O, H⁺, e⁻, үржвэр), бичил түвшний электрон шилжих анимаци
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй — зөвхөн seed-тэй mulberry32 (snap-д). Лавлах утга: E°, молийн масс,
   усан дахь уусах чанар (20–25 °C); бусдыг (органик уусгагч дахь S, хэмжилтийн хазайлт, бөглөө нисэх даралт) «сургалтын утга» гэж тэмдэглэв. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const arr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const nf = (v, d = 2) => { if (v == null || !Number.isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d);
    return (v < 0 && +s !== 0 ? "−" : "") + s; };
const sgn = (v, d = 3) => !Number.isFinite(v) ? "—" : (v > 0 && +v.toFixed(d) !== 0 ? "+" : "") + nf(v, d);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sup = (n) => String(n).replace(/[-−+0-9]/g, (c) => c === "+" ? "⁺" : c === "-" || c === "−" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]);
const sci = (v, d = 1) => {
  if (!Number.isFinite(v)) return "—"; if (v === 0) return "0";
  const a = Math.abs(v); let e = Math.floor(Math.log10(a) + 1e-9), m = a / 10 ** e; if (+m.toFixed(d) >= 10) { m /= 10; e++; }
  return (v < 0 ? "−" : "") + m.toFixed(d) + "·10" + sup(e);
};
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// seed + дугаараар давтагдах тоо (хэмжилтийн шуугиан, үл мэдэгдэх дээж) — load()-ийн дараа ижил гарна
const hr = (seed, k) => rng((seed ^ Math.imul(k + 1, 0x9E3779B1)) >>> 0)();
const hg = (seed, k) => { const r = rng((seed ^ Math.imul(k + 7, 0x85EBCA77)) >>> 0); let u = 0; while (!u) u = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
let SEQ = 0; const newSeed = () => ((Date.now() ^ Math.imul(++SEQ, 0x9E3779B1)) >>> 0) || 1;
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gate = (hz) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const h2r = (h) => { const n = parseInt(String(h).slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = h2r(a), B = h2r(b); t = clamp(fin(t), 0, 1);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const glow = (X, hex, op = 0.9) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending,
    depthWrite: false, toneMapped: false });
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null,
    _e = T ? new T.Euler() : null;
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e);
    _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function imesh(X, geo, mt, n, parent) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false;
  const c = X.col("#ffffff"); for (let i = 0; i < m.count; i++) { hide(m, i); m.setColorAt(i, c); } (parent || X.g).add(m); return m;
}
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const cylG = (r, h, seg = 14, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(0, h / 2, 0); return g; };
// сорьц (дугуй ёроолтой, задгай) — InstancedMesh-д нэг удаа барина
function tubeG(r, h) {
  const p = []; for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + Math.PI / 2 * k / 6;
      p.push(new T.Vector2(Math.max(0.001, r * Math.cos(a)), r + r * Math.sin(a))); }
  p.push(new T.Vector2(r, h), new T.Vector2(r * 1.12, h + 0.015)); return new T.LatheGeometry(p, 18);
}
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle";
    c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1);
    c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }
// хөлтэй самбар (X.screen) → {g, scr}
function board(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.14, h + 0.14, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.07, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) [-1, 1].forEach((s) => { const leg = X.cyl(0.045, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.36, 0, -0.06);
      g.add(leg); });
  return { g, scr };
}
// электрон жин: тавцан + дэлгэц → {g, scr, topY}
function balance(X, o = {}) {
  const w = o.w || 2.2, d = o.d || 2.1, h = 0.5;
  const dv = X.device({ w, h, d, color: o.color || "#e5e7eb", screen: { w: w * 0.56, h: 0.27, y: 0.25, px: 320, bg: "#0b1a14", fg: "#7dffb2" } });
  const pan = o.sq ? X.rbox(w * 0.82, 0.05, d * 0.62, 0.02, "#cbd5e1", { m: 0.75, r: 0.3 }) : X.cyl(Math.min(w, d) * 0.34, Math.min(w, d) * 0.34,
      0.05, "#cbd5e1", { m: 0.75, r: 0.3 });
  pan.position.set(0, h, o.sq ? -d * 0.12 : -0.1); dv.g.add(pan); return { g: dv.g, scr: dv.scr, topY: h + 0.05 };
}
// дүгнэлт: items [[авсан, дээд, текст]] → {s, html} (текстэд хэрэглэгчийн өгөгдөл орохгүй — тоо, тогтмол л)
function grade(title, items, extra = "") {
  let got = 0, max = 0;
  const li = items.map(([g, m, t]) => { g = clamp(Math.round(fin(g)), 0, m); got += g; max += m;
      return `<li>${g >= m ? "✓" : "✗"} ${t} — <b>${g}/${m}</b></li>`; }).join("");
  const s = Math.round(100 * got / Math.max(1, max));
  return { s, html: `<b>${title}: ${s}/100 оноо</b><ul>${li}</ul>${extra}` };
}
const UIS = "font:600 12.5px/1.45 Manrope,system-ui,sans-serif;color:#334155";
// lab-ui-г дахин зурахад гарын фокусыг ижил data-түлхүүртэй товч руу буцаана
function uiKeep(X, html, attr) {
  const a = document.activeElement, k = a && a.closest && a.closest(".lab-ui") && a.getAttribute ? a.getAttribute(attr) : null;
  const box = X.ui(html); if (k != null) { const b = box.querySelector(`[${attr}="${CSS.escape(k)}"]`); if (b) b.focus({ preventScroll: true }); }
  return box;
}

const M = {};

/* ======================= sol — уусах чанар: бодис × уусгагчийн матриц, ханасан уусмалын жингийн арга, туйлшрал ======================= */
M.sol = (X) => {
  const P = X.p, NS = 8, NV = 4, N = NS * NV, TEST = 1; // чанарын сорил: 0.05 г бодис / 5.00 г уусгагч = 1 г/100 г
  // [нэр, томьёо, ε (20 °C), уусгагчийн өнгө, туйлшрал, бөөмсийн өнгө]
  const SV = [["Ус", "H₂O", 80.1, "#dcebfa", "туйлт, H-холбоо үүсгэнэ", "#3b82f6"],
      ["Этанол", "C₂H₅OH", 24.5, "#e6eff8", "туйлт, H-холбоо үүсгэнэ", "#60a5fa"],
    ["Ацетон", "(CH₃)₂CO", 20.7, "#edf2f8", "туйлт, H-холбооны донор биш", "#22d3ee"],
        ["Гексан (бензин)", "C₆H₁₄", 1.9, "#f6f1df", "туйлгүй", "#a8a29e"]];
  const TY = { i: ["Ионы нэгдэл", "#7c3aed"], p: ["Туйлт молекул", "#0891b2"], n: ["Туйлгүй молекул", "#d97706"] }, TK = ["i", "p", "n"];
  // S, г/100 г уусгагч, 20–25 °C: [ус, этанол, ацетон, гексан]; sol — уусмалын өнгө; subl — ууршуулахад сублимацид орно
  const SU = [
    { n: "Натрийн хлорид", f: "NaCl", t: "i", c: "#f8fafc", S: [36.0, 0.065, 0.00004, 0] },
    { n: "Зэс(II) сульфат (усгүй)", f: "CuSO₄", t: "i", c: "#dfe3e6", S: [20.3, 0.002, 0, 0], sol: ["#2f7fe0", null, null, null] },
    { n: "Сахароз", f: "C₁₂H₂₂O₁₁", t: "p", c: "#fbfbf5", S: [203.9, 0.59, 0.002, 0] },
    { n: "Мочевин", f: "CO(NH₂)₂", t: "p", c: "#f3f5f7", S: [108, 5.4, 1.5, 0.002] },
    { n: "Бензойн хүчил", f: "C₆H₅COOH", t: "p", c: "#f4f4ee", S: [0.29, 46, 40, 0.9] },
    { n: "Иод", f: "I₂", t: "n", c: "#3b2a4a", S: [0.029, 21.4, 20, 1.3], sol: ["#d9a94e", "#7a3510", "#8a4a18", "#8b3fb0"], subl: true },
    { n: "Нафталин", f: "C₁₀H₈", t: "n", c: "#f6f6ef", S: [0.003, 7.7, 40, 12], subl: true },
    { n: "Парафин (лав)", f: "C₂₅H₅₂", t: "n", c: "#efe4c2", S: [0, 0.05, 0.2, 15] }];
  const CL = ["уусдаг", "бага уусдаг", "уусдаггүй"], OBS = ["бүрэн уусна", "хэсэгчлэн уусна", "уусахгүй"], SYM = ["●", "◐", "○"],
      OBG = ["#bbf7d0", "#fde68a", "#e2e8f0"];
  const cls = (S) => S >= 1 ? 0 : S >= 0.01 ? 1 : 2, oc = (f) => f >= 0.98 ? 0 : f >= 0.01 ? 1 : 2;
  const fOf = (i, j) => Math.min(1, SU[i].S[j] / TEST), ix = (i, j) => i * NV + j, r4 = (v) => Math.round(v * 1e4) / 1e4;
  const fmtS = (S) => !Number.isFinite(S) ? "—" : S <= 0 ? "< 0.001" : S >= 100 ? nf(S, 0) : S >= 10 ? nf(S, 1) : S >= 1 ? nf(S,
      2) : S >= 0.01 ? nf(S, 3) : nf(S, 4);
  const XC = (i) => -5.5 + i * 0.7, ZR = (j) => -2.0 + j * 1.0, TB = 0.06, TR = 0.11, TH = 1.2, LH = 0.62;
  let seed = newSeed(), obs = new Array(N).fill(-1), meas = [], K = 0, run = null, queue = [], qn = null, dirtyUI = true, balS = "";

  /* ---- 3D: 4 эгнээ сорьцны тавиур, уусгагчийн лонх, жингийн арга, бөөмсийн загвар ---- */
  for (let j = 0; j < NV; j++) {
    X.add(X.box(5.9, 0.06, 0.4, "#94a3b8", { r: 0.6 }), -3.05, 0, ZR(j)); X.add(X.box(5.9, 0.035, 0.34, "#64748b", { r: 0.6 }), -3.05, 0.22, ZR(j));
    for (const x of [-5.97, -0.13]) X.add(X.box(0.06, 0.22, 0.34, "#475569"), x, 0.04, ZR(j));
    X.add(X.text(SV[j][1], { w: 0.2 + 0.075 * SV[j][1].length, size: 46, color: "#0f172a", bg: "#f8fafc" }), -6.45, 0.35, ZR(j));
    const b = X.bottle({ label: SV[j][1], color: "#64748b", h: 1.0, r: 0.3, amber: false }); X.add(b, -5.0 + j * 1.2, 0, -2.95);
        X.tag(b, `${SV[j][0]} (${SV[j][1]}), ε = ${SV[j][2]} — ${SV[j][4]}`);
  }
  SU.forEach((s, i) => { const t = X.text(s.f, { w: Math.min(0.66, 0.14 + 0.06 * s.f.length), size: 40, color: "#0f172a", bg: "#fffbeb" });
      t.rotation.x = -1.05; X.add(t, XC(i), 0.06, 1.55); });
  const glassI = imesh(X, tubeG(TR, TH), X.glass(), N); glassI.renderOrder = 2; X.tag(glassI, "Сорьц: 5.00 г уусгагч + 0.05 г бодис (чанарын сорил)");
  const liqI = imesh(X, cylG(TR * 0.84, 1, 14), own(X, "#ffffff", { op: 0.88, r: 0.15 }), N); liqI.renderOrder = 1;
  const resI = imesh(X, cylG(TR * 0.7, 1, 10), own(X, "#ffffff", { r: 0.9 }), N);
  const ring = new T.Mesh(new T.TorusGeometry(TR * 1.5, 0.016, 8, 28), own(X, "#f59e0b", { e: "#f59e0b", ei: 0.9 })); ring.rotation.x = Math.PI / 2;
      X.g.add(ring);
  const spat = new T.Group(); spat.add(X.box(0.05, 0.015, 0.55, "#cbd5e1", { m: 0.85, r: 0.3 })); X.g.add(spat); spat.visible = false;
  const pileM = own(X, "#ffffff", { r: 0.9 }), pile = new T.Mesh(new T.SphereGeometry(0.045, 10, 6), pileM); pile.scale.y = 0.45;
      pile.position.set(0, 0.02, 0.24); spat.add(pile);
  const bal = balance(X, { w: 2.0, d: 1.9 }); X.add(bal.g, 1.2, 0, 0.9); X.tag(bal.g, "Аналитик жин — 0.1 мг (0.0001 г)");
  const hp = X.hotplate(); X.add(hp.g, 3.75, 0, 0.9); X.tag(hp.g, "Халаагч — ууршуулах (органик уусгагчийг зөвхөн татах шүүгээнд)");
  const dish = new T.Group(); X.g.add(dish); dish.add(X.lathe([[0, 0], [0.26, 0.01], [0.4, 0.09], [0.48, 0.2], [0.5, 0.21]],
      own(X, "#f8fafc", { r: 0.35, side: true })));
  const dLiqM = own(X, "#dcebfa", { op: 0.75, r: 0.1 }), dLiq = new T.Mesh(cylG(0.36, 0.012, 24), dLiqM); dish.add(dLiq);
  const dResM = own(X, "#ffffff", { r: 0.9 }), dRes = new T.Mesh(cylG(0.2, 0.025, 18), dResM); dRes.position.y = 0.012; dish.add(dRes);
      X.tag(dish, "Шаазан ууршуулах аяга");
  const vap = X.bubbles({ x: 3.75, z: 0.9, r: 0.22, y0: 0.95, y1: 2.3, size: 0.05, n: LOW() ? 12 : 26, speed: 0.6, color: "#f1f5f9" });
  const fl = X.vessel("flask", { r: 0.48, h: 1.2, level: 0, op: 0.7 }); X.add(fl.g, 2.0, 0, -1.6);
      X.tag(fl.g, "Ханасан уусмал (илүүдэл бодистой, 20 °C, хутгасан)");
  const fResM = own(X, "#ffffff", { r: 0.9 }), fRes = X.add(new T.Mesh(cylG(0.3, 0.05, 20, 0.34), fResM), 2.0, 0.04, -1.6);
  const bk = X.vessel("beaker", { r: 0.3, h: 0.72, level: 0, op: 0.7 }); X.add(bk.g, 3.3, 0, -1.6); X.tag(bk.g, "Шүүгдэс (ханасан уусмал)");
  const fun = X.lathe([[0.035, 0], [0.035, 0.3], [0.34, 0.6], [0.36, 0.62]], X.glass()); X.add(fun, 3.3, 0.74, -1.6);
      X.tag(fun, "Шүүлтүүр юүлүүр, шүүлтүүр цаас");
  const PB = 0.66, NB = LOW() ? 24 : 48, pbox = new T.Group(); pbox.position.set(5.5, 1.55, -1.0); X.g.add(pbox);
  X.add(X.cyl(0.05, 0.09, 0.89, "#94a3b8", { m: 0.5 }), 5.5, 0, -1.0);
  pbox.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(PB * 2, PB * 2, PB * 2)), new T.LineBasicMaterial({ color: X.col("#475569") })));
  const vI = imesh(X, new T.SphereGeometry(0.05, 8, 6), own(X, "#ffffff", { r: 0.4 }), NB, pbox),
      sI = imesh(X, new T.SphereGeometry(0.068, 10, 8), own(X, "#ffffff", { r: 0.35 }), 27, pbox);
  X.tag(vI, "Бөөмсийн загвар: жижиг — уусгагчийн молекул, том — уусах бодисын бөөм (уусахдаа торноосоо салж тархана)");
  const vr = rng(97), VP = Array.from({ length: NB }, () => [(vr() * 2 - 1) * 0.55, (vr() * 2 - 1) * 0.55, (vr() * 2 - 1) * 0.55, 0, 0, 0]);
  const LAT = Array.from({ length: 27 }, (_, k) => [((k % 3) - 1) * 0.14, -PB + 0.09 + Math.floor(k / 9) * 0.14, (Math.floor(k / 3) % 3 - 1) * 0.14]),
      SP = LAT.map((p) => [...p, 0, 0, 0]);
  X.label("Бөөмсийн загвар", [5.5, 2.4, -1.0]); X.label("Жингийн арга", [2.6, 1.75, -1.6]);
  const lblB = X.label("", [1.2, 1.1, 1.75], { cls: "big" });

  /* ---- дүрслэл ---- */
  function tubeVis(i, j, f, added, jig = 0) {
    const k = ix(i, j), x = XC(i) + jig, z = ZR(j), s = SU[i], sc = s.sol && s.sol[j];
    put(glassI, k, x, TB, z); put(liqI, k, x, TB + 0.05, z, 1, LH, 1);
        liqI.setColorAt(k, X.col(sc ? mix(SV[j][3], sc, Math.pow(f, 0.35)) : SV[j][3]));
    if (added && f < 0.985) { put(resI, k, x, TB + 0.04, z, 1, 0.02 + 0.06 * (1 - f), 1); resI.setColorAt(k, X.col(s.c)); } else hide(resI, k);
  }
  function tubesAll() { for (let i = 0; i < NS; i++) for (let j = 0; j < NV; j++) { const o = obs[ix(i, j)]; tubeVis(i, j, o >= 0 ? o : 0, o >= 0);
      } U(glassI); U(liqI); U(resI); }
  function onSel() {
    const i = +P.su, j = +P.sv; ring.position.set(XC(i), TB + TH + 0.02, ZR(j));
    for (let k = 0; k < NB; k++) vI.setColorAt(k, X.col(SV[j][5]));
    const t = SU[i].t; for (let k = 0; k < 27; k++) sI.setColorAt(k,
        X.col(t === "i" ? (k % 2 ? "#a855f7" : "#22c55e") : t === "p" ? "#e11d48" : "#f59e0b"));
    U(vI); U(sI); dirtyUI = true;
  }
  const liqCol = (i, j) => { const sc = SU[i].sol && SU[i].sol[j]; return sc ? mix(SV[j][3], sc, Math.pow(fOf(i, j), 0.35)) : SV[j][3]; };
  const dishM = (k) => r4(30 + 6 * hr(seed, 300 + k));
  function grav(i, j, k) { // ханасан уусмалын ~10 г-ийг ууршуулах: m0 — аяга, ms — уусмал, mr — үлдэгдэл
    const s = SU[i], S = s.S[j], m0 = dishM(k), ms = r4(10 + 0.5 * (hr(seed, 400 + k) - 0.5)), x = S / (100 + S);
    const loss = s.subl ? 0.7 + 0.15 * hr(seed, 500 + k) : 1, mr = Math.max(0, r4(ms * x * loss * (1 + 0.005 * hg(seed, 600 + k))));
    return { m0, ms, mr, S: mr > 0 ? mr / (ms - mr) * 100 : 0 };
  }
  const PH = [0, 2.0, 1.2, 2.6, 1.0], DB = [1.2, 0.55, 0.8], DH = [3.75, 0.7, 0.9];
  function balR() {
    if (!qn) return dishM(K);
    const e = qn.t / PH[qn.ph], v = qn.v;
    return qn.ph === 1 ? v.m0 : qn.ph === 2 ? (e < 0.6 ? v.m0 + v.ms * e / 0.6 : v.m0 + v.ms) : qn.ph === 3 ? (e < 0.25 ? v.m0 + v.ms : 0) : (e < 0.4 ? 0 : v.m0 + v.mr);
  }
  function quantVis() {
    const last = meas[meas.length - 1], pi = qn ? qn.i : last ? last[0] : -1, pj = qn ? qn.j : last ? last[1] : 0;
    let dp = DB, lv = 0, res = false, heat = 0, flv = pi >= 0 ? 0.42 : 0, bkl = pi >= 0 ? 0.3 : 0;
    if (qn) {
      const e = qn.t / PH[qn.ph], mv = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(Math.PI * k) * 0.6, lerp(a[2], b[2], k)];
      if (qn.ph === 1) { flv = 0.42 * smooth(e * 1.6); bkl = 0; }
      else if (qn.ph === 2) { lv = smooth(e / 0.6); bkl = 0.3 * smooth(e * 2); }
      else if (qn.ph === 3) { dp = mv(DB, DH, smooth(e / 0.25)); lv = 1 - smooth((e - 0.25) / 0.7); heat = e > 0.2 ? 1 : 0;
          res = e > 0.75 && qn.v.mr > 0; }
      else { dp = mv(DH, DB, smooth(e / 0.4)); res = qn.v.mr > 0; }
    } else res = !!(last && last[3] > 0);
    dish.position.set(dp[0], dp[1], dp[2]); dLiq.scale.y = Math.max(0.001, lv * 5); dLiq.visible = lv > 0.01; dRes.visible = res;
    if (pi >= 0) { dLiqM.color.copy(X.col(liqCol(pi, pj))); dResM.color.copy(X.col(SU[pi].c)); fl.setColor(liqCol(pi, pj), 0.7);
        bk.setColor(liqCol(pi, pj), 0.7); fResM.color.copy(X.col(SU[pi].c)); }
    fl.setLevel(flv); bk.setLevel(bkl); fRes.visible = pi >= 0; hp.set(heat); vap.set(heat && lv > 0.05 ? 0.8 : 0);
  }
  function walk(p, dt, s, r) { for (let a = 0; a < 3; a++) { p[3 + a] = clamp(p[3 + a] + (r() - 0.5) * 5 * dt, -s, s); p[a] += p[3 + a] * dt;
      const lim = PB - 0.07; if (Math.abs(p[a]) > lim) { p[a] = Math.sign(p[a]) * lim; p[3 + a] *= -1; } } }
  function parts(dt) {
    const i = +P.su, j = +P.sv, o = obs[ix(i, j)], live = run && run.i === i && run.j === j;
    const f = live ? fOf(i, j) * smooth((run.t - 0.75) / 1.1) : o >= 0 ? o : 0, nd = f > 0.004 ? Math.max(1, Math.round(27 * f)) : 0;
    for (let k = 0; k < NB; k++) { const p = VP[k]; walk(p, dt, 0.7, vr); put(vI, k, p[0], p[1], p[2]); }
    for (let k = 0; k < 27; k++) {
      const p = SP[k];
      if (k >= 27 - nd) walk(p, dt, 0.45, vr); else for (let a = 0; a < 3; a++) { p[a] += (LAT[k][a] - p[a]) * Math.min(1, dt * 3); p[3 + a] = 0; }
      put(sI, k, p[0], p[1], p[2]);
    }
    U(vI); U(sI);
  }

  /* ---- чанарын сорил ---- */
  function enqueue(i,
      j) { if (queue.length < 32 && !(run && run.i === i && run.j === j) && !queue.some((q) => q[0] === i && q[1] === j)) queue.push([i, j]);
      X.step(0); }
  function startTest(q) { run = { i: q[0], j: q[1], t: 0 }; spat.visible = true; pileM.color.copy(X.col(SU[q[0]].c)); }
  function animTest(dt) {
    run.t += dt; const { i, j } = run, x = XC(i), z = ZR(j), t = run.t, top = TB + TH;
    if (t < 0.55) { const e = smooth(t / 0.55); spat.position.set(x, lerp(2.3, top + 0.14, e), lerp(z + 0.9, z + 0.04, e) - 0.24);
        spat.rotation.x = 0; }
    else if (t < 0.75) spat.rotation.x = 0.9 * smooth((t - 0.55) / 0.2);
    else spat.position.y += dt * 3;
    pile.visible = t < 0.68; spat.visible = t < 1.4;
    tubeVis(i, j, fOf(i, j) * smooth((t - 0.75) / 1.1), t >= 0.68, t > 0.75 && t < 1.8 ? 0.012 * Math.sin(t * 46) : 0); U(glassI); U(liqI); U(resI);
    if (t >= 1.9) endTest();
  }
  function endTest() {
    const { i, j } = run, f = fOf(i, j); obs[ix(i, j)] = r4(f); run = null; spat.visible = false; tubeVis(i, j, f, true); U(glassI); U(liqI); U(resI);
        dirtyUI = true;
    if (obs.filter((v) => v >= 0).length >= 24) X.step(1);
    if (!queue.length) X.note(`${SU[i].f} + ${SV[j][0]}: ${OBS[oc(f)]} (${CL[oc(f)]})`);
  }

  /* ---- жингийн арга ---- */
  function startGrav() {
    if (qn) return X.note("Өмнөх хэмжилт дуусаагүй байна", true);
    const i = +P.su, j = +P.sv; qn = { i, j, ph: 1, t: 0, v: grav(i, j, K) }; X.step(2);
  }
  function endGrav() {
    const { i, j, v } = qn; qn = null; K++; meas.push([i, j, v.ms, v.mr, +v.S.toPrecision(4)]); if (meas.length > 40) meas.shift();
    X.row([SU[i].f, SV[j][0], nf(v.ms, 4), nf(v.mr, 4), fmtS(v.S), CL[cls(v.S)]]);
    X.plot(TK.indexOf(SU[i].t), SV[j][2], +Math.log10(Math.max(v.S, 5e-4)).toFixed(3));
    if (SU[i].subl) X.note(`⚠ ${SU[i].f} ууршуулахад сублимацид орж алдагдсан — S бага гарна`, true);
        else X.note(`S(${SU[i].f}, ${SV[j][0]}) = ${fmtS(v.S)} г/100 г — ${CL[cls(v.S)]}`);
    if (new Set(meas.map((m) => ix(m[0], m[1]))).size >= 4) X.step(3);
  }

  /* ---- lab-ui: матриц ---- */
  function ui() {
    dirtyUI = false; const si = +P.su, sj = +P.sv;
    const th = SV.map((s) => `<th scope="col" style="padding:2px;font-size:11px;font-weight:800">${s[1]}</th>`).join("");
    const rows = SU.map((s, i) => `<tr><th scope="row" style="text-align:left;padding:2px ` +
        `4px;font-size:11.5px;white-space:nowrap">${s.f}</th>${SV.map((v, j) => {
      const o = obs[ix(i, j)], c = o >= 0 ? oc(o) : -1, sel = i === si && j === sj;
      return `<td style="padding:2px"><button type="button" class="lab-mini" data-c="${i},${j}"${sel ? ' aria-current="true"' : ""} ` +
          `aria-label="${esc(`${s.n} — ${v[0]}: ${c < 0 ? "шалгаагүй" : OBS[c]}`)}" ` +
          `style="width:100%;min-height:30px;font-size:15px;color:#0f172a;background:${c < 0 ? "#fff" : OBG[c]};${sel ? "box-shadow:0 0 0 2px #f59e0b " +
              "" +
          "inset;" : ""}">${c < 0 ? "?" : SYM[c]}</button></td>`;
    }).join("")}</tr>`).join("");
    const box = uiKeep(X, `<div style="${UIS}"><b>Уусах чанарын матриц</b> — нүдийг дарж сорил хийнэ (0.05 г бодис + 5.00 г уусгагч, 20 °C)` +
      `<table style="border-collapse:collapse;width:100%;margin:6px 0;table-layout:fixed"><thead><tr><th ` +
          `style="width:31%"></th>${th}</tr></thead><tbody>${rows}</tbody></table>` +
      `<div>${SYM.map((s, k) => `<span style="display:inline-block;margin-right:8px;white-space:nowrap"><span style="background:${OBG[k]};padding:0 ` +
          `` +
          `4px;border-radius:4px">${s}</span> ${OBS[k]} → ${CL[k]}</span>`).join("")}<span style="white-space:nowrap">? — ` +
          `шалгаагүй</span></div></div>`, "data-c");
    box.onclick = (e) => {
      const b = e.target.closest("button[data-c]"); if (!b) return; const [i, j] = b.dataset.c.split(",").map(Number);
          if (!(i >= 0 && i < NS && j >= 0 && j < NV)) return;
      X.setParam("su", String(i)); X.setParam("sv", String(j)); onSel(); enqueue(i, j); X.sync();
    };
  }

  /* ---- дүгнэлт ---- */
  function summary() {
    const tested = (i, j) => obs[ix(i, j)] >= 0, nT = obs.filter((v) => v >= 0).length, pairs = new Set(meas.map((m) => ix(m[0], m[1])));
    const cset = new Set(meas.map((m) => cls(m[4]))), acc = meas.filter((m) => !SU[m[0]].subl && SU[m[0]].S[m[1]] >= 0.01);
    const good = acc.filter((m) => Math.abs(m[4] / SU[m[0]].S[m[1]] - 1) <= 0.1),
        like = [0, 1].some((i) => tested(i, 0) && tested(i, 3)) && [6, 7].some((i) => tested(i, 0) && tested(i, 3));
    const multi = SU.some((_, i) => new Set(meas.filter((m) => m[0] === i).map((m) => m[1])).size >= 3);
    const best = (t) => { const L2 = []; SU.forEach((s, i) => { if (s.t !== t) return;
        const ok = SV.filter((_, j) => tested(i, j) && oc(obs[ix(i, j)]) === 0).map((v) => v[0]); if (ok.length) L2.push(`${s.f} — ${ok.join(", " +
        "")}`); }); return L2.length ? L2.join("; ") : "сорил хийгээгүй"; };
    const cmp = meas.slice(-6).map((m) => `${SU[m[0]].f}/${SV[m[1]][1]}: ${fmtS(m[4])} (лавлах ${fmtS(SU[m[0]].S[m[1]])}${SU[m[0]].subl ? ", " +
        "сублимац" : ""})`).join("; ");
    const g = grade("Уусах чанарын дүгнэлт", [
      [20 * Math.min(1, nT / 24), 20, `Матрицын ${nT}/32 нүдийг чанарын сорилоор шалгасан (≥ 24)`],
      [pairs.size >= 4 ? 15 : pairs.size * 3, 15, `Ханасан уусмалын жингийн аргаар ${pairs.size} хос хэмжсэн (≥ 4)`],
      [cset.size * 5, 15, `Тоон хэмжилтээр ${cset.size}/3 ангилал илэрсэн (уусдаг, бага уусдаг, уусдаггүй)`],
      [acc.length ? 20 * good.length / acc.length : 0, 20, `Нарийвчлал: сублимацгүй ${acc.length} хэмжилтийн ${good.length} нь лавлах утгаас ≤ 10 %`],
      [like ? 15 : 0, 15, "Ионы (NaCl, CuSO₄) ба туйлгүй (нафталин, парафин) бодисыг ус, гександ харьцуулсан"],
      [multi ? 15 : 0, 15, "Нэг бодисыг ≥ 3 уусгагчид тоон хэмжиж S–ε хамаарлыг графикт гаргасан"]],
      `<p>Бүрэн уусгасан уусгагч — <b>ионы:</b> ${best("i")}. <b>Туйлт:</b> ${best("p")}. <b>Туйлгүй:</b> ${best("n")}.</p>` +
      `<p>«Төстэй нь төстэйдөө уусна»: ионы талстыг зөвхөн их ε-тэй, H-холбоо үүсгэдэг ус уусгадаг (ион–диполь), туйлгүй парафин гександ уусна. Иод, ` +
          `` +
          `бензойн хүчил аль алинд нь хагас туйлт шинжтэй.</p>` +
      (cmp ? `<p>Хэмжилт ↔ лавлах (г/100 г): ${cmp}.</p>` : ""));
    X.result(g.html); X.step(4); return g.s;
  }

  const g10 = gate(10);
  return {
    title: "Уусах чанар: бодис × уусгагчийн матриц, жингийн арга, туйлшрал",
    goal: "Найман бодисыг <b>ус, этанол, ацетон, гексан (бензин)</b>-д чанарын сорилоор шалгаж «<b>уусдаг, бага уусдаг, уусдаггүй</b>» гэж ангилах; " +
        "" +
        "ханасан уусмалыг ууршуулж <b>S, г/100 г</b>-ийг аналитик жингээр хэмжих; уусгагчийн туйлшрал (ε) ба бодисын төрлөөр (ионы, туйлт, туйлгүй) " +
            "" +
        "«<b>төстэй нь төстэйдөө уусна</b>» зарчмыг батлах.",
    kit: ["Сорьцны тавиур 4 × 8, сорьц 32 (тус бүр 5.00 г уусгагч)", "Уусгагч: нэрмэл ус, этанол 96 %, ацетон, гексан (бензиний фракц)",
        "Бодис: NaCl, CuSO₄ (усгүй), сахароз, мочевин, бензойн хүчил, иод, нафталин, парафин", "Аналитик жин 0.1 мг, шаазан ууршуулах аяга, халаагч",
        "Конус колба, шүүлтүүр юүлүүр, шүүлтүүр цаас, шпатель", "Лавлах S: усан дахь — 20–25 °C хүснэгтийн утга; органик уусгагч дахь утга ойролцоо " +
            "" +
        "(сургалтын утга)"],
    theory: "<p><b>Уусах чанар</b> S — тодорхой температурт 100 г уусгагчид уусаж ханасан уусмал үүсгэх бодисын хамгийн их масс (г/100 г). Ангилал: " +
        "" +
        "<b>уусдаг</b> S &gt; 1 г, <b>бага уусдаг</b> 0.01–1 г, <b>уусдаггүй</b> S &lt; 0.01 г. Чанарын сорил: 0.05 г бодисыг 5 г уусгагчид (= 1 " +
            "г/100 " +
        "г) хийхэд бүрэн уусвал уусдаг, үлдэгдэлтэй боловч хэсэгчлэн уусвал бага уусдаг, өөрчлөлтгүй бол уусдаггүй.</p>" +
      "<p><b>«Төстэй нь төстэйдөө уусна».</b> Ионы талст ба туйлт молекул (H-холбоо үүсгэдэг сахароз, мочевин) нь туйлт уусгагчид уусна — ионууд " +
          "диполь молекулаар сольватлагдаж (ион–диполь) талстын торын энергийг нөхнө. Туйлгүй бодис (парафин, нафталин) туйлгүй уусгагчтай дисперсийн " +
              "" +
          "(Лондоны) хүчээр холилдоно; ус H-холбооны сүлжээгээ хадгалж туйлгүй молекулыг «шахан гаргана». Туйлшралын хэмжүүр — диэлектрик тогтмол ε: " +
              "" +
          "ус 80.1, этанол 24.5, ацетон 20.7, гексан 1.9.</p>" +
      "<p><b>Жингийн арга:</b> ханасан уусмалаас m<sub>уусмал</sub> ≈ 10 г шүүж ууршуулаад үлдэгдэл m<sub>б</sub>-г жинлэнэ: S = " +
          "m<sub>б</sub>/(m<sub>уусмал</sub> − m<sub>б</sub>)·100. Илрүүлэх доод хязгаар ≈ 0.001 г/100 г (жингийн 0.1 мг). Сублимацид ордог бодис " +
          "(иод, нафталин) ууршуулахад алдагдаж S бага гарна — тэдгээрийг титрлэлт, спектрофотометрээр тодорхойлдог.</p>",
    safety: "Этанол, ацетон, гексан <b>маш шатамхай</b> — ил гал, халуун хавтангийн дэргэд задгай бүү хадгал; органик уусгагчийг зөвхөн <b>татах " +
        "шүүгээнд</b>, усан халаагуурт ууршуулна. Иодын уур, нафталины тоос хортой — хамгаалах шил, нитрил бээлий. Гексан мэдрэлийн системд хортой — " +
            "" +
        "уурыг бүү амьсгал. CuSO₄ нүд, ходоод цочроодог. Хаягдлыг усан ба галогенгүй органик гэж тусад нь цуглуулна.",
    steps: ["Матрицаас бодис × уусгагчийн нүдийг сонгож чанарын сорил хийнэ (0.05 г / 5 г)",
        "Бодис бүрийг 4 уусгагчид шалгаж «уусдаг, бага уусдаг, уусдаггүй» гэж ангилна (≥ 24 нүд)",
      "Ханасан уусмалаас ~10 г шүүж ууршуулан үлдэгдлийг аналитик жингээр жинлэнэ", "S, г/100 г-ийг ≥ 4 хосод тооцож S–ε графикт харьцуулна",
          "Ионы, туйлт, туйлгүй бодисыг уусгагчийн туйлшралтай холбож дүгнэнэ"],
    params: [{ k: "su", n: "Бодис", opts: SU.map((s, i) => [String(i), `${s.n} (${s.f}) — ${TY[s.t][0].toLowerCase()}`]), v: "0" },
      { k: "sv", n: "Уусгагч", opts: SV.map((s, j) => [String(j), `${s[0]} — ${s[1]}, ε = ${s[2]}`]), v: "0" }],
    actions: [{ k: "test", n: "Чанарын сорил (сонгосон нүд)", icon: "drop", pri: true }, { k: "row", n: "Бодисыг 4 уусгагчид шалгах", icon: "flask" },
      { k: "grav", n: "Ханасан уусмалаас S хэмжих", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Уусгагчийн диэлектрик тогтмол ε", y: "lg S (г/100 г)", type: "scatter", xr: [0, 85], yr: [-4, 3],
      series: TK.map((t) => ({ n: TY[t][0], c: TY[t][1] })), lines: [{ y: 0, n: "1 г — уусдаг", c: "#16a34a" },
          { y: -2, n: "0.01 г — уусдаггүй", c: "#64748b" }] },
    cols: ["Бодис", "Уусгагч", "m(уусмал), г", "m(үлдэгдэл), г", "S, г/100 г", "Ангилал"],
    view: { pos: [0, 12.6, 11.9], target: [0, 0.4, -0.4] },
    reset() { seed = newSeed(); obs = new Array(N).fill(-1); meas = []; K = 0; run = null; queue = []; qn = null; spat.visible = false; tubesAll();
        quantVis(); onSel(); X.clearRows(); X.plotClear(); X.result(null); },
    onParam(k) { if (k === "su" || k === "sv") onSel(); },
    onAction(k) {
      const i = +P.su, j = +P.sv;
      if (k === "test") enqueue(i, j);
      else if (k === "row") for (let jj = 0; jj < NV; jj++) enqueue(i, jj);
      else if (k === "grav") startGrav();
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (!run && queue.length) startTest(queue.shift());
      if (run) animTest(dt);
      if (qn) { qn.t += dt; if (qn.t >= PH[qn.ph]) { qn.t = 0; qn.ph++; if (qn.ph > 4) endGrav(); } }
      quantVis(); parts(dt); ring.scale.setScalar(1 + 0.08 * Math.sin(performance.now() / 260));
      if (g10(dt)) { const s = nf(balR(), 4) + " г"; if (s !== balS) { balS = s; bal.scr.set([s]); lblB.set(s); } if (dirtyUI) ui(); }
    },
    read() {
      const i = +P.su, j = +P.sv, o = obs[ix(i, j)], last = meas[meas.length - 1];
      return [["Сонгосон", `${SU[i].f} · ${SV[j][0]}`], ["Чанарын сорил",
          run && run.i === i && run.j === j ? "явагдаж байна…" : o >= 0 ? `${OBS[oc(o)]} → ${CL[oc(o)]}` : "шалгаагүй"],
        ["Матриц", `${obs.filter((v) => v >= 0).length}/32`], ["Жингийн заалт", nf(balR(), 4), "г"],
        ["S (сүүлийн)", last ? `${fmtS(last[4])} · ${SU[last[0]].f}/${SV[last[1]][1]}` : "—", last ? "г/100 г" : ""],
        ["Жингийн арга", qn ? ["", "ханасан уусмал бэлтгэж байна", "шүүж жинлэж байна", "ууршуулж байна",
            "үлдэгдлийг жинлэж байна"][qn.ph] : `${meas.length} хэмжилт`]];
    },
    busy: () => !!(run || queue.length || qn),
    snap: () => ({ sd: seed, o: obs.slice(), m: meas.map((m) => m.slice()), K, r: run ? [run.i, run.j, +run.t.toFixed(3)] : null,
        q: queue.map((q) => q.slice()), qn: qn ? [qn.i, qn.j, qn.ph, +qn.t.toFixed(3)] : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); const so = arr(s.o, N);
      obs = Array.from({ length: N }, (_, k) => { const v = +so[k]; return Number.isFinite(v) && v >= 0 ? r4(fOf(Math.floor(k / NV), k % NV)) : -1;
          });
      const ij = (a) => [int(a[0], 0, NS - 1, 0), int(a[1], 0, NV - 1, 0)];
      meas = arr(s.m, 40).filter(Array.isArray).map((m) => [...ij(m), num(m[2], 0, 20, 10), num(m[3], 0, 20, 0), num(m[4], 0, 1000, 0)]);
      K = int(s.K, 0, 1e6, meas.length);
      run = Array.isArray(s.r) ? { i: ij(s.r)[0], j: ij(s.r)[1], t: num(s.r[2], 0, 2, 0) } : null; spat.visible = !!run;
      queue = arr(s.q, 32).filter(Array.isArray).map(ij);
      qn = Array.isArray(s.qn) ? (() => { const [i, j] = ij(s.qn); return { i, j, ph: int(s.qn[2], 1, 4, 1), t: num(s.qn[3], 0, 2.6, 0),
          v: grav(i, j, K) }; })() : null;
      tubesAll(); quantVis(); onSel(); balS = "";
    },
    dispose() { X.ui(""); },
  };
};

/* ======================= ph — универсал индикатор цаас, pH шкал, [H⁺] ↔ pH, 10× шаталсан шингэрүүлэлт ======================= */
M.ph = (X) => {
  const P = X.p, KW = 1e-14, KA = 1.8e-5, KB = 1.8e-5, NT = 7, NSTR = 10, NMK = 12, PAPER = "#f2c46d";
  const UNI = ["#c8102e", "#d7191c", "#e8431f", "#f26a21", "#f7941d", "#f9c623", "#d9d928", "#4caf50", "#2a9d7a", "#1f8aa5", "#2563c9", "#3949ab",
      "#4b3aa8", "#5e2aa0", "#5b1a8b"];
  const uni = (p) => { p = clamp(fin(p, 7), 0, 14); const a = Math.floor(p), b = Math.min(14, a + 1); return mix(UNI[a], UNI[b], p - a); };
  const uName = (p) => p < 2.5 ? "улаан" : p < 4.5 ? "улбар шар" : p < 6.5 ? "шар" : p < 7.5 ? "ногоон" : p < 9.5 ? "хөх " +
      "ногоон" : p < 11.5 ? "хөх" : "нил ягаан";
  const med = (p) => p < 6.5 ? "хүчиллэг" : p <= 7.5 ? "саармаг" : "суурилаг";
  const pHsa = (C) => -Math.log10(C / 2 + Math.sqrt(C * C / 4 + KW)), pHsb = (C) => 14 + Math.log10(C / 2 + Math.sqrt(C * C / 4 + KW));
  const pHwa = (C, Ka = KA) => { let lo = 0, hi = 14; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2, H = 10 ** -m;
      if (H - Ka * C / (Ka + H) - KW / H > 0) lo = m; else hi = m; } return (lo + hi) / 2; };
  const SK = ["sa", "sb", "wa"], SER = { sa: ["HCl", "давсны хүчил (хүчтэй хүчил)", pHsa], sb: ["NaOH", "натрийн гидроксид (хүчтэй суурь)", pHsb],
      wa: ["CH₃COOH", "цууны хүчил (сул хүчил)", (C) => pHwa(C)] };
  // [нэр, богино, pH (тоо | функц | u0/u1/ser), уусмалын өнгө, тунгалаг бус байдал]
  const SMP = [["Нимбэгний шүүс", "Нимбэг", 2.3, "#f2e88c", 0.6], ["Улаан лоолийн шүүс", "Лоол", 4.3, "#d9472f", 0.88],
      ["Борооны ус (агаарын CO₂-той)", "Бороо", 5.6, "#e3eef9", 0.25],
    ["Нэрмэл ус (шинэ)", "Ус", 7.0, "#dcebfa", 0.22], ["Хүнсний сод NaHCO₃, 1 %", "Сод", 8.3, "#eef3f8", 0.3],
        ["Савангийн уусмал", "Саван", 9.9, "#e9eef2", 0.6],
    ["Аммиакийн ус (ахуйн)", "NH₃ ахуй", 11.6, "#d6e9fb", 0.35], ["HCl 0.1 М", "HCl", () => pHsa(0.1), "#e8f1fb", 0.25],
        ["CH₃COOH 0.1 М", "CH₃COOH", () => pHwa(0.1), "#eef3f8", 0.25],
    ["NaOH 0.1 М", "NaOH", () => pHsb(0.1), "#eef3f8", 0.25], ["NH₃ 0.1 М", "NH₃", () => 14 - pHwa(0.1, KB), "#e8f1fb", 0.25],
    ["Үл мэдэгдэх дээж А", "А", "u0", "#e7eef6", 0.3], ["Үл мэдэгдэх дээж Б", "Б", "u1", "#efe9f5", 0.3],
        ["Шингэрүүлэлтийн цувааны сүүлийн сорьц", "Цуваа", "ser", "#e8f1fb", 0.22]];
  const NSM = SMP.length, SERI = NSM - 1;
  let seed = newSeed(), serN = 0, dips = [], nDip = 0, recs = [], picks = [-1, -1, -1], QS = [], dipA = null, dilA = null, dirtyUI = true,
      dirtyMk = true;
  const unk = (k) => +(1.5 + 11 * hr(seed, 20 + k)).toFixed(1), Cn = (n) => 0.1 * 10 ** -n, sk = () => oneOf(P.ser, SK, "sa");
  function pHof(s, n, si) { const v = SMP[s][2]; if (v === "ser") return SER[SK[si]][2](Cn(n));
      if (v === "u0" || v === "u1") return unk(v === "u0" ? 0 : 1); return typeof v === "function" ? v() : v; }
  const obsP = (d) => clamp(pHof(d[0], d[1], d[2]) + 0.3 * hg(seed, 50 + d[3]), 0, 14); // цаасны өнгө (гэрэлтүүлэг, цаасны жигд бус байдал)
  const dName = (s, n, si) => SMP[s][2] === "ser" ? `${SER[SK[si]][0]} ${sci(Cn(n), 0)} М` : SMP[s][0];
  const curDip = () => dips.length ? dips[dips.length - 1] : null;

  /* ---- [H⁺] ↔ pH асуулт (seed-ээр) ---- */
  function mkQuiz() {
    const r = rng((seed ^ 0x5bd1e995) >>> 0), A = [2, 2.5, 3.2, 4, 5, 6.3, 8], qs = [];
    const fin4 = (q, ok, opt) => { const o = [...new Set(opt)]; let k = 2; while (o.length < 4) o.push(nf(+ok + k++, 2)); shuffle(o, r);
        return { q, ok, opt: o, okI: o.indexOf(ok) }; };
    { const a = A[Math.floor(r() * A.length)], b = 2 + Math.floor(r() * 10), v = b - Math.log10(a);
        qs.push(fin4(`[H⁺] = ${a}·10${sup(-b)} М бол pH = ?`, nf(v, 2), [nf(v, 2), nf(b, 2), nf(v + 1, 2), nf(14 - v, 2)])); }
    { const p = +(r() < 0.5 ? 2 + r() * 4.5 : 7.6 + r() * 4.4).toFixed(1);
        qs.push(fin4(`pH = ${nf(p, 1)} бол [H⁺] = ? М`, sci(10 ** -p, 1),
        [sci(10 ** -p, 1), sci(10 ** -(14 - p), 1), sci(10 ** -p * 10, 1), sci(10 ** -p / 10, 1)])); }
    { const a = A[Math.floor(r() * A.length)], b = 2 + Math.floor(r() * 5), po = b - Math.log10(a), v = 14 - po;
        qs.push(fin4(`[OH⁻] = ${a}·10${sup(-b)} М бол pH = ?`, nf(v, 2), [nf(v, 2), nf(po, 2), nf(v - 1, 2), nf(v + 1, 2)])); }
    return qs;
  }

  /* ---- 3D ---- */
  const BXp = [-4.7, 0, 0.3], bkr = X.vessel("beaker", { r: 0.55, h: 1.2, level: 0.6, op: 0.4 }); X.add(bkr.g, BXp[0], 0, BXp[2]);
      X.tag(bkr.g, "Сонгосон дээж (50 мл аяга)");
  ["HCl 0.1 М", "CH₃COOH", "NaOH 0.1 М", "NH₃ 0.1 М"].forEach((l, k) => X.add(X.bottle({ label: l.split(" " +
      "")[0], color: k % 2 ? "#0e7490" : "#7c5a2b", h: 1.0, r: 0.3 }), -6.2 + k * 0.95, 0, -2.6));
  X.tag(X.add(X.box(3.1, 0.08, 1.35, "#f8fafc", { r: 0.3 }), -1.5, 0, 0.5), "Цагаан шаазан хавтан — индикатор цаасны тууз");
  const SLX = (k) => -2.85 + k * 0.3, stripI = imesh(X, (() => { const g = new T.BoxGeometry(0.18, 0.008, 0.9); g.translate(0, 0.004, 0); return g;
      })(), own(X, "#ffffff", { r: 0.85 }), NSTR);
  X.tag(stripI, "Универсал индикатор цаасны тууз");
  const rod = new T.Group(); rod.add(X.cyl(0.022, 0.022, 1.5, own(X, "#dbeafe", { op: 0.55, r: 0.1 }))); X.g.add(rod); X.tag(rod, "Шилэн саваа");
  const REST = [-1.5, 0.12, -0.45]; rod.position.set(...REST); rod.rotation.z = Math.PI / 2;
  const chartS = X.screen(2.7, 0.95, { px: 1024, bg: "#fffbeb" }); X.add(chartS.mesh, 1.35, 0.85, 0.05); chartS.mesh.rotation.x = -0.35;
  X.add(X.box(2.8, 0.7, 0.12, "#e2e8f0"), 1.35, 0, -0.2); X.tag(chartS.mesh, "Универсал индикаторын өнгөний шкал (цаасны хайрцгийн таг)");
  chartS.set((c, W, H) => {
    c.fillStyle = "#fffbeb"; c.fillRect(0, 0, W, H); txt(c, "Универсал индикатор цаас · pH 0–14", W / 2, 46, { f: F(40, 800), a: "center" });
    const sw = (W - 60) / 15; UNI.forEach((u, k) => { c.fillStyle = u; c.fillRect(30 + k * sw + 3, 90, sw - 6, H - 190);
        txt(c, String(k), 30 + (k + 0.5) * sw, H - 62, { f: F(40, 800), a: "center" }); });
  });
  const rk = X.rack(NT, { gap: 0.42 }), RX0 = 4.55, RZ = -0.4; X.add(rk.g, RX0, 0, RZ); X.tag(rk.g, "Шингэрүүлэлтийн цуваа: сорьц бүр 10 мл");
  const RX = (n) => RX0 + rk.slots[n][0], tG = tubeG(0.13, 1.15), tubeI = imesh(X, tG, X.glass(), NT),
      tliqI = imesh(X, cylG(0.11, 1, 14), own(X, "#ffffff", { op: 0.7, r: 0.15 }), NT);
  tubeI.renderOrder = 2; tliqI.renderOrder = 1; for (let n = 0; n < NT; n++) { put(tubeI, n, RX(n), 0.08, RZ); tliqI.setColorAt(n, X.col("#dbeafe"));
      } U(tubeI);
  for (let n = 0; n < NT; n++) { const t = X.text(`10${sup(-n - 1)}`, { w: 0.34, size: 44, color: "#0f172a", bg: "#f8fafc" }); t.rotation.x = -1.0;
      X.add(t, RX(n), 0.05, RZ + 0.52); }
  X.add(X.bottle({ label: "H₂O", amber: false, h: 1.05, r: 0.3 }), 6.75, 0, -1.4);
  const pip = new T.Group(); pip.add(X.cyl(0.02, 0.025, 1.3, own(X, "#e0f2fe", { op: 0.6, r: 0.1 }))); const bulb = X.sphere(0.07, "#ef4444");
      bulb.position.y = 1.35; pip.add(bulb); X.g.add(pip); pip.visible = false;
  X.tag(pip, "Пипетка 1 мл");
  const scale = X.screen(11.2, 0.62, { px: 2048, bg: "#ffffff" }); X.add(scale.mesh, 0, 0.2, 2.45); scale.mesh.rotation.x = -1.15;
      X.tag(scale.mesh, "pH шкал: дээжийг уншилтын дагуу байрлуулна");
  X.add(X.box(11.5, 0.06, 0.75, "#e2e8f0"), 0, 0, 2.5);
  const SX = (p) => -5.4 + 10.8 * p / 14;
  scale.set((c, W, H) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const x0 = W * (0.2 / 11.2), x1 = W - x0;
    for (let x = x0; x < x1; x += 2) { c.fillStyle = uni(14 * (x - x0) / (x1 - x0)); c.fillRect(x, 10, 3, H * 0.52); }
    for (let p = 0; p <= 14; p++) { const x = x0 + (x1 - x0) * p / 14; line(c, x, H * 0.52 + 10, x, H * 0.62 + 10, "#0f172a", 3);
        txt(c, String(p), x, H * 0.82, { f: F(30, 800), a: "center" }); }
    txt(c, "← ХҮЧИЛЛЭГ", x0 + 12, H * 0.3, { f: F(30, 800), c: "#ffffff" });
        txt(c, "СААРМАГ", W / 2, H * 0.3, { f: F(28, 800), c: "#ffffff", a: "center" });
        txt(c, "СУУРИЛАГ →", x1 - 12, H * 0.3, { f: F(30, 800), c: "#ffffff", a: "right" });
  });
  const mkI = imesh(X, (() => { const g = new T.ConeGeometry(0.09, 0.28, 12); g.rotateX(Math.PI); g.translate(0, 0.14, 0); return g; })(),
      own(X, "#ffffff", { r: 0.4 }), NMK);
  const mkL = Array.from({ length: NMK }, () => { const l = X.label("", [0, 0, 0]); l.show(false); return l; });
  const lblC = X.label("", [-1.5, 1.0, 1.25], { cls: "big" });

  /* ---- дүрслэл ---- */
  function sampleVis() {
    const s = +P.smp, isS = SMP[s][2] === "ser";
    bkr.setColor(isS ? SMP[s][3] : SMP[s][3], SMP[s][4]); bkr.setLevel(isS ? 0.15 : 0.6);
    for (let n = 0; n < NT; n++) { if (n <= serN && !(dilA && n === serN + 1)) put(tliqI, n, RX(n), 0.13, RZ, 1, 0.85, 1); else hide(tliqI, n);
        } U(tliqI);
  }
  function stripsVis(k = 1) {
    const N0 = Math.max(0, dips.length - NSTR);
    for (let q = 0; q < NSTR; q++) {
      const d = dips[N0 + q]; if (!d) { hide(stripI, q); continue; }
      const isCur = N0 + q === dips.length - 1; put(stripI, q, SLX(q), 0.08, 0.5);
          stripI.setColorAt(q, X.col(isCur ? mix(PAPER, uni(obsP(d)), k) : uni(obsP(d))));
    }
    U(stripI);
  }
  function marks() {
    dirtyMk = false; const L2 = recs.slice(-NMK), cnt = new Map();
    for (let q = 0; q < NMK; q++) {
      const r = L2[q]; if (!r) { hide(mkI, q); mkL[q].show(false); continue; }
      const st = cnt.get(r[3]) || 0; cnt.set(r[3], st + 1); const x = SX(r[3]), y = 0.55 + st * 0.42;
      put(mkI, q, x, y - 0.14, 2.35); mkI.setColorAt(q, X.col(uni(r[3]))); mkL[q].pos[0] = x; mkL[q].pos[1] = y + 0.3; mkL[q].pos[2] = 2.35;
      mkL[q].set(SMP[r[0]][2] === "ser" ? `${SER[SK[r[2]]][0]} 10${sup(-r[1] - 1)}` : SMP[r[0]][1]); mkL[q].show(true);
    }
    U(mkI);
  }
  function setChart() {
    const si = SK.indexOf(sk()), th = [], me = new Map();
    for (let n = 0; n < NT; n++) th.push([n, +SER[SK[si]][2](Cn(n)).toFixed(2)]);
    recs.forEach((r) => { if (SMP[r[0]][2] === "ser" && r[2] === si) me.set(r[1], r[3]); });
    X.plotSet(0, [...me].sort((a, b) => a[0] - b[0])); X.plotSet(1, th);
  }

  /* ---- үйлдэл ---- */
  function dip() {
    if (dipA || dilA) return X.note("Өмнөх үйлдэл дуусаагүй байна", true);
    const s = +P.smp; dips.push([s, SMP[s][2] === "ser" ? serN : -1, SMP[s][2] === "ser" ? SK.indexOf(sk()) : -1, nDip++, 0]);
        if (dips.length > 30) dips.shift();
    dipA = { t: 0 }; X.step(0);
  }
  function rec() {
    const d = curDip(); if (!d || dipA) return X.note("Эхлээд дээжид цаас дүрнэ үү", true);
    if (d[4]) return X.note("Энэ туузыг аль хэдийн бүртгэсэн — шинэ цаас дүрнэ үү", true);
    const rd = int(P.rd, 0, 14, 7), tp = pHof(d[0], d[1], d[2]); d[4] = 1;
    recs.push([d[0], d[1], d[2], rd, +tp.toFixed(2)]); if (recs.length > 30) recs.shift();
    const calc = d[1] >= 0 && d[2] !== 2 ? nf(d[2] === 0 ? -Math.log10(Cn(d[1])) : 14 + Math.log10(Cn(d[1])), 0) : "—";
    X.row([dName(d[0], d[1], d[2]), uName(obsP(d)), rd, sci(10 ** -rd, 0), calc, med(rd)]); X.step(1);
    if (new Set(recs.filter((r) => SMP[r[0]][2] !== "ser").map((r) => r[0])).size >= 6) X.step(2);
    dirtyMk = true; setChart();
  }
  function dil() {
    if (dipA || dilA) return X.note("Өмнөх үйлдэл дуусаагүй байна", true);
    if (serN >= NT - 1) return X.note("Цуваа 10⁻⁷ М хүрсэн — цувааг солих эсвэл «Эхнээс»", true);
    dilA = { t: 0 }; pip.visible = true;
  }
  function summary() {
    const nonS = recs.filter((r) => SMP[r[0]][2] !== "ser"), us = new Set(nonS.map((r) => r[0])), meds = new Set(nonS.map((r) => med(r[4])));
    const okN = recs.filter((r) => Math.abs(r[3] - r[4]) <= 1).length; let ser = null;
    for (let si = 0; si < 3; si++) {
      const by = new Map(); recs.forEach((r) => { if (SMP[r[0]][2] === "ser" && r[2] === si) by.set(r[1], r[3]); }); if (by.size < 4) continue;
      const pts = [...by], fm = X.linfit(pts), ft = X.linfit(pts.map(([n]) => [n, SER[SK[si]][2](Cn(n))]));
      if (fm && ft && (!ser || Math.abs(fm.a - ft.a) < Math.abs(ser.am - ser.at))) ser = { si, am: fm.a, at: ft.a, n: by.size };
    }
    const qOk = picks.filter((p, k) => QS[k] && p === QS[k].okI).length;
    const unkT = [11, 12].map((s) => { const r = recs.filter((q) => q[0] === s).pop();
        return `${SMP[s][0]}: ${r ? `уншилт ${r[3]}, бодит pH ${nf(r[4], 1)} ${Math.abs(r[3] - r[4]) <= 1 ? "✓" : "✗"}` : "шалгаагүй"}`;
        }).join("; ");
    const g = grade("pH тодорхойлолтын дүгнэлт", [
      [Math.min(12, 2 * us.size) + (meds.size === 3 ? 8 : 0), 20, `pH шкал дээр ${us.size} дээж (≥ 6), орчин ${meds.size}/3 (хүчиллэг, саармаг, ` +
          `суурилаг)`],
      [recs.length ? 25 * Math.min(1, okN / recs.length / 0.8) : 0, 25,
          `Уншилтын нарийвчлал: ${okN}/${recs.length} нь бодит pH-аас ±1 дотор (≥ 80 %)`],
      [ser ? 15 : 0, 15, `Шаталсан шингэрүүлэлт ≥ 4 сорьцыг цаасаар бүртгэсэн${ser ? ` (${SER[SK[ser.si]][0]}, ${ser.n} сорьц)` : ""}`],
      [ser && Math.abs(ser.am - ser.at) <= 0.35 ? 15 : 0, 15, ser ? `Налалт: хэмжсэн ${sgn(ser.am, 2)}, онол ${sgn(ser.at,
          2)} pH/шингэрүүлэлт (±0.35)` : "Налалт: цувааны өгөгдөл дутуу"],
      [25 * qOk / 3, 25, `[H⁺] ↔ pH тооцооны асуулт: ${qOk}/3 зөв`]],
      `<p>${unkT}.</p><p>Хүчтэй хүчил/суурийг 10 дахин шингэрүүлэхэд pH 1 нэгжээр 7 рүү ойртоно; сул хүчлийнх ≈ 0.5 нэгжээр (pH ≈ ½(pK<sub>a</sub> − ` +
          `` +
          `lg C)). Маш шингэн (10⁻⁷ М) хүчлийн pH 7-г давахгүй — усны өөрийн иончлол [H⁺] = 10⁻⁷ М давамгайлна.</p>`);
    X.result(g.html); X.step(5); return g.s;
  }

  /* ---- lab-ui ---- */
  function ui() {
    dirtyUI = false; const d = curDip(), dc = d && !dipA ? uni(obsP(d)) : null;
    const sw = UNI.map((u, k) => `<span ` +
        `style="flex:1;background:${u};color:${k > 3 && k < 10 ? "#0f172a" : "#fff"};text-align:center;font-weight:800;font-size:11px;line-height:24px;border-radius:3px">${k}</span>`).join("");
    const qh = QS.map((q, i) => `<div style="margin-top:8px"><div>${i + 1}. ${q.q}</div><div ` +
        `style="display:flex;flex-wrap:wrap;gap:4px;margin-top:3px">${q.opt.map((o, k) => {
      const done = picks[i] >= 0, bg = done && k === q.okI ? "#bbf7d0" : done && k === picks[i] ? "#fecaca" : "#fff";
      return `<button type="button" class="lab-mini" data-q="${i},${k}" ` +
          `style="min-height:30px;min-width:64px;color:#0f172a;background:${bg}"${done ? ' aria-disabled="true"' : ""}>${o}</button>`;
          }).join("")}${picks[i] >= 0 ? `<span style="align-self:center">${picks[i] === q.okI ? "✓ зөв" : "✗ " +
          "буруу"}</span>` : ""}</div></div>`).join("");
    const box = uiKeep(X, `<div style="${UIS}"><b>Өнгөний шкал</b><div style="display:flex;gap:2px;margin:5px 0" aria-hidden="true">${sw}</div>` +
      `<div>Сүүлийн цаас: ${dc ? `<span style="display:inline-block;width:46px;height:16px;vertical-align:middle;border:1px solid ` +
          `#94a3b8;border-radius:3px;background:${dc}"></span> ${uName(obsP(d))}` : "—"} — шкалтай харьцуулж «Таны уншилт»-ыг тохируулаад ` +
          `бүртгэнэ.</div>` +
      `<div style="margin-top:8px"><b>[H⁺] ↔ pH тооцоо</b> (pH = −lg[H⁺], pH + pOH = 14)</div>${qh}</div>`, "data-q");
    box.onclick = (e) => {
      const b = e.target.closest("button[data-q]"); if (!b) return; const [i, k] = b.dataset.q.split(",").map(Number);
      if (!QS[i] || picks[i] >= 0 || !(k >= 0 && k < 4)) return; picks[i] = k; dirtyUI = true; if (picks.every((p) => p >= 0)) X.step(4); X.sync();
    };
  }

  const g10 = gate(10);
  return {
    title: "pH шкал: универсал индикатор цаас, [H⁺] ↔ pH, шаталсан шингэрүүлэлт",
    goal: "Ахуйн ба лабораторийн уусмал, үл мэдэгдэх хоёр дээжийн pH-ийг <b>универсал индикатор цаасаар</b> тодорхойлж <b>pH шкал</b> дээр " +
        "байрлуулах; <b>pH = −lg[H⁺]</b> тооцох; 0.1 М хүчил, суурийг <b>10 дахин шаталсан шингэрүүлж</b> pH нэгжээр өөрчлөгдөхийг шалгах, хүчиллэг, " +
            "" +
        "саармаг, суурилаг орчныг ялгах.",
    kit: ["Универсал индикатор цаас (pH 0–14, 1 нэгжийн шкалтай)", "Цагаан шаазан хавтан, шилэн саваа",
        "Дээж: нимбэг, лоолийн шүүс, борооны ус, нэрмэл ус, сод, саван, аммиакийн ус", "HCl, CH₃COOH, NaOH, NH₃ — 0.1 М; үл мэдэгдэх дээж А, Б",
        "Сорьц 7, сорьцны тавиур, 1 мл пипетка, 10 мл хэмжээст сорьц, нэрмэл ус", "Ахуйн дээжийн pH — ердийн утга (сургалтын утга)"],
    theory: "<p><b>pH = −lg[H⁺]</b>, [H⁺] = 10<sup>−pH</sup> моль/л; 25 °C-д K<sub>w</sub> = [H⁺][OH⁻] = 10⁻¹⁴ тул <b>pH + pOH = 14</b>. pH &lt; 7 — " +
        "" +
        "хүчиллэг, 7 — саармаг, &gt; 7 — суурилаг (шүлтлэг). pH 1 нэгжээр буурах нь [H⁺] 10 дахин өсөх гэсэн үг.</p>" +
      "<p><b>Универсал индикатор</b> — хэд хэдэн индикаторын холимог (метил улаан, бромтимол хөх, фенолфталеин г.м.); pH-ийн мужид өнгө нь улаан → " +
          "улбар шар → шар → ногоон → хөх → нил ягаан болж өөрчлөгдөнө. Цаасаар ±1 нэгжийн нарийвчлалтай; илүү нарийн хэмжилтэд pH метр " +
          "хэрэглэнэ.</p>" +
      "<p><b>Шингэрүүлэлт:</b> хүчтэй хүчил [H⁺] = C тул 10× шингэрүүлэхэд pH +1 (0.1 М → 1, 0.01 → 2 …). Хүчтэй суурь: pH = 14 + lg C, нэгжээр " +
          "буурна. Сул хүчил: [H⁺] ≈ √(K<sub>a</sub>C), pH ≈ ½(pK<sub>a</sub> − lg C) — 10× шингэрүүлэхэд ≈ 0.5 нэгж. Маш шингэн үед усны иончлол " +
          "(10⁻⁷ М) давамгайлж pH 7 рүү тэмүүлнэ, 7-г давахгүй.</p>",
    safety: "Хамгаалах шил, бээлий өмсөнө. 0.1 М HCl, NaOH нүд, арьс цочроодог — асгарвал их усаар угаана; аммиакийн уурыг бүү үнэрлэ (татах " +
        "шүүгээнд). Пипеткийг амаар бүү сор — резин лийр ашигла. <b>Хүчлийг усанд</b> нэмж шингэрүүлнэ (эсрэгээр биш). Дээжийг амсахгүй, хүнсний " +
        "дээжийг ч лабораторийн саванд авсан бол идэхгүй.",
    steps: ["Дээжийг сонгож шилэн саваагаар индикатор цаасанд дусаана",
        "Цаасны өнгийг шкалтай харьцуулж уншилтыг тохируулаад бүртгэнэ (pH шкал дээр гарна)",
        "Хүчиллэг, саармаг, суурилаг орчны ≥ 6 дээжийг шкалд байрлуулна",
      "0.1 М уусмалыг 10 дахин шаталсан шингэрүүлж (1 мл + 9 мл ус) сорьц бүрийг цаасаар шалгана", "[H⁺] ↔ pH тооцооны асуултад хариулна",
          "Шингэрүүлэлт бүрд pH хэдэн нэгжээр өөрчлөгдөж, 7-г давах эсэхийг дүгнэнэ"],
    params: [{ k: "smp", n: "Дээж", opts: SMP.map((s, i) => [String(i), s[0]]), v: "0" },
        { k: "rd", n: "Таны уншилт (цаасны өнгө → pH)", min: 0, max: 14, step: 1, v: 7 },
      { k: "ser", n: "Шингэрүүлэх уусмал (0.1 М)", opts: SK.map((k) => [k, `${SER[k][0]} — ${SER[k][1]}`]), v: "sa" }],
    actions: [{ k: "dip", n: "Цаас дүрэх", icon: "drop", pri: true }, { k: "rec", n: "Уншилтыг бүртгэх (шкалд)", icon: "rec" },
        { k: "dil", n: "10× шингэрүүлэх (1 мл + 9 мл)", icon: "plus" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Шингэрүүлэлт n (C = 0.1·10⁻ⁿ М)", y: "pH", type: "both", xr: [0, 6], yr: [0, 14],
        series: [{ n: "Цаасны уншилт", c: "#e11d48" }, { n: "Тооцоолсон", c: "#2563eb" }], lines: [{ y: 7, n: "саармаг", c: "#16a34a" }] },
    cols: ["Дээж", "Цаасны өнгө", "Уншилт pH", "[H⁺], М", "Тооцоолсон pH", "Орчин"],
    view: { pos: [0, 10.6, 12.8], target: [0, 0.6, 0.3] },
    reset() {
      seed = newSeed(); serN = 0; dips = []; nDip = 0; recs = []; picks = [-1, -1, -1]; QS = mkQuiz(); dipA = dilA = null; pip.visible = false;
      rod.position.set(...REST); rod.rotation.z = Math.PI / 2; sampleVis(); stripsVis(); dirtyMk = true; dirtyUI = true; X.clearRows(); X.plotClear();
          X.result(null); setChart();
    },
    onParam(k) { if (k === "smp") sampleVis(); if (k === "ser") { serN = 0; dilA = null; pip.visible = false; sampleVis(); setChart(); } },
    onAction(k) { if (k === "dip") dip(); else if (k === "rec") rec(); else if (k === "dil") dil(); else if (k === "chk") summary(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (dipA) {
        const t = (dipA.t += dt), d = curDip(), isS = d[1] >= 0, src = isS ? [RX(d[1]), 1.32, RZ] : [BXp[0], 1.35, BXp[2]],
            slot = Math.min(dips.length, NSTR) - 1, dst = [SLX(slot), 0.1, 0.5];
        rod.rotation.z = 0; let p;
        if (t < 0.4) { const e = smooth(t / 0.4); p = [lerp(REST[0], src[0], e), lerp(REST[1], src[1] + 0.5, e), lerp(REST[2], src[2], e)]; }
        else if (t < 0.8) { const e = Math.sin(Math.PI * (t - 0.4) / 0.4); p = [src[0], src[1] + 0.5 - 0.95 * e, src[2]]; }
        else if (t < 1.2) { const e = smooth((t - 0.8) / 0.4); p = [lerp(src[0], dst[0], e), lerp(src[1] + 0.5, 0.7, e), lerp(src[2], dst[2], e)]; }
        else if (t < 1.4) { const e = Math.sin(Math.PI * (t - 1.2) / 0.2); p = [dst[0], 0.7 - 0.58 * e, dst[2]]; } else p = [dst[0], 0.7, dst[2]];
        rod.position.set(p[0], p[1], p[2]); stripsVis(smooth((t - 1.25) / 0.45));
        if (t >= 1.7) { dipA = null; rod.position.set(...REST); rod.rotation.z = Math.PI / 2; stripsVis(); dirtyUI = true; const dd = curDip();
            X.note(`Цаасны өнгө: ${uName(obsP(dd))} — шкалтай харьцуулна уу`); }
      }
      if (dilA) {
        const t = (dilA.t += dt), a = [RX(serN), 1.5, RZ], b = [RX(serN + 1), 1.5, RZ], e = smooth(clamp((t - 0.4) / 0.6, 0, 1));
        pip.position.set(lerp(a[0], b[0], e),
            (t < 0.4 ? 1.6 - 0.6 * Math.sin(Math.PI * t / 0.4) : t > 1.0 ? 1.6 - 0.5 * Math.sin(Math.PI * clamp((t - 1.0) / 0.5, 0,
            1)) : 1.6 + 0.4 * Math.sin(Math.PI * e)), RZ);
        if (t > 1.05) { put(tliqI, serN + 1, RX(serN + 1), 0.13, RZ, 1, 0.85 * smooth((t - 1.05) / 0.5), 1); U(tliqI); }
        if (t >= 1.6) { dilA = null; pip.visible = false; serN++; X.setParam("smp", String(SERI)); sampleVis(); X.step(3);
            X.note(`${SER[sk()][0]}: ${sci(Cn(serN), 0)} М сорьц бэлэн — цаас дүрж шалгана`); }
      }
      if (g10(dt)) {
        if (dirtyUI) ui(); if (dirtyMk) marks();
        const d = curDip(); lblC.set(d && !dipA ? `Цаас: ${uName(obsP(d))}` : "");
      }
    },
    read() {
      const s = +P.smp, d = curDip(), isS = SMP[s][2] === "ser", rd = int(P.rd, 0, 14, 7);
      return [["Дээж", isS ? `${SER[sk()][0]} ${sci(Cn(serN), 0)} М` : SMP[s][0]],
          ["Сүүлийн цаас", d && !dipA ? `${uName(obsP(d))} · ${dName(d[0], d[1], d[2])}` : dipA ? "дүрж байна…" : "—"],
        ["Таны уншилт", `pH ${rd} · ${med(rd)}`], ["[H⁺] (уншилтаар)", sci(10 ** -rd, 0), "М"], ["Цуваа", `${SER[sk()][0]}: ${serN + 1}/${NT} сорьц`],
            ["Шкал дээр", `${recs.length} дээж`]];
    },
    busy: () => !!(dipA || dilA),
    snap: () => ({ sd: seed, n: serN, d: dips.map((d) => d.slice()), nd: nDip, r: recs.map((r) => r.slice()), q: picks.slice(),
        da: dipA ? +dipA.t.toFixed(3) : -1, la: dilA ? +dilA.t.toFixed(3) : -1 }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); QS = mkQuiz(); serN = int(s.n, 0, NT - 1, 0); nDip = int(s.nd, 0, 1e6, 0);
      // дээж, сорьц, цувааны индексийг хамтад нь шалгана: «цуваа» дээжид n 0..NT−1, si 0..2; бусад дээжид n = si = −1 (SER[SK[−1]] алдаанаас сэргийлнэ)
      const dsi = (v, n, i) => { const s0 = int(v, 0, NSM - 1, 0); return SMP[s0][2] === "ser" ? [s0, int(n, 0, NT - 1, 0), int(i, 0, 2, 0)] : [s0, -1, -1]; };
      dips = arr(s.d, 30).filter(Array.isArray).map((d) => [...dsi(d[0], d[1], d[2]), int(d[3], 0, 1e6, 0), d[4] ? 1 : 0]);
      recs = arr(s.r, 30).filter(Array.isArray).map((r) => [...dsi(r[0], r[1], r[2]), int(r[3], 0, 14, 7), num(r[4], 0, 14, 7)]);
      picks = [0, 1, 2].map((k) => int(arr(s.q, 3)[k], -1, 3, -1));
      dipA = +s.da >= 0 && dips.length ? { t: num(s.da, 0, 1.7, 0) } : null; dilA = +s.la >= 0 && serN < NT - 1 ? { t: num(s.la, 0, 1.6, 0) } : null;
          pip.visible = !!dilA;
      if (!dipA) { rod.position.set(...REST); rod.rotation.z = Math.PI / 2; }
      sampleVis(); stripsVis(); dirtyMk = true; dirtyUI = true; setChart();
    },
    dispose() { X.ui(""); },
  };
};

/* ======================= mass — массын хадгалагдах хууль: задгай ба битүү систем, 3 урвал, жин 0.01 г ======================= */
M.mass = (X) => {
  const P = X.p, VM = 24.06, RHO = 1.20, VH = 0.23, PPOP = 1.6, RET = 0.0002, NO2 = 0.21 * VH / 24.06, M_BAL = 2.05, M_STOP = 8.4;
  const RX = {
    carb: { n: "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑", s: "CaCO₃ + HCl", r: "CaCO₃ (гантигийн хэлтэрхий)", M: 100.09, liq: 20.6, lc: "#e6f0fa", tau: 7 },
    prec: { n: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄", s: "CuSO₄ + NaOH", r: "CuSO₄·5H₂O", M: 249.69, liq: 25.4, lc: "#4f97e8", tau: 2.5 },
    burn: { n: "4Fe + 3O₂ → 2Fe₂O₃ (төмөр ноос шатах)", s: "Fe шаталт", r: "Fe (төмөр ноос)", M: 55.85, liq: 0, lc: "#e6f0fa", tau: 6 } };
  const SY = { open: "Задгай колба", balloon: "Бөмбөлөгтэй колба (битүү)", stop: "Бөглөөтэй колба (битүү)" }, RK = Object.keys(RX),
      SK = Object.keys(SY);
  const rx = () => oneOf(P.rx, RK, "carb"), sy = () => oneOf(P.sys, SK, "open"), mR = () => num(P.m, 0.2, 1.0, 0.5);
  let seed = newSeed(), rn = 0, st = 0, t = 0, m1 = null, pop = -1, op = false, hist = [], tPl = 0, fly = 1, labS = "", pm = null, dirtyUI = true;
  const PMN = { "-1": "буурна (−)", 0: "өөрчлөгдөхгүй (0)", 1: "нэмэгдэнэ (+)" }, sgnD = (d) => d < -0.02 ? -1 : d > 0.02 ? 1 : 0;

  /* ---- загвар ---- */
  function m0() { // урвалын өмнөх жинхэнэ масс: колба + уусмал + урвалж + нэмэлт (жинлэх завь, бөмбөлөг, бөглөө, сорьц)
    const r = rx(), s = sy(); let m = 104 + 12 * hr(seed, rn * 10 + 1) + RX[r].liq + mR();
    if (r === "prec") m += 4.6 + 10.4; if (r === "carb" && s === "open") m += 1.3; if (r === "carb" && s === "stop") m += 4.6;
    if (s === "balloon") m += M_BAL; if (s === "stop") m += M_STOP + (r === "burn" ? 1.2 : 0); return m;
  }
  const bias = () => (hr(seed, 7) - 0.5) * 0.008;
  const xmax = () => { if (rx() !== "burn") return 1; const xo = 0.6 + 0.2 * hr(seed, rn * 10 + 3);
      return sy() === "open" ? xo : Math.min(xo, NO2 * 4 / 3 / (mR() / 55.85)); };
  const xi = () => st === 0 ? 0 : st === 2 ? 1 : rx() === "burn" ? smooth(t / RX.burn.tau) : Math.min(1,
      (1 - Math.exp(-3 * t / RX[rx()].tau)) / 0.95);
  const gas = () => rx() === "carb" ? Math.max(0, mR() / RX.carb.M * xi() - RET) : 0; // гарсан CO₂, моль (уусмалд ууссаныг хасав)
  const o2u = () => rx() === "burn" ? 0.75 * mR() / 55.85 * xi() * xmax() : 0; // нэгдсэн O₂, моль
  const pres = () => rx() === "carb" && sy() === "stop" && pop < 0 && !op ? 1 + gas() * VM / VH : rx() === "burn" && sy() !== "open" && !op ? 1 - o2u() * VM / VH : 1;
  function app() { // жингийн «харагдах» масс
    let m = m0(); const s = sy();
    if (rx() === "carb") { const g = gas(); if (s === "open" || pop >= 0 || op) m -= g * 44.01; else if (s === "balloon") m -= RHO * g * VM;
        if (pop >= 0) m -= M_STOP; }
    else if (rx() === "burn") { const o = o2u(); if (s === "open") m += o * 32.0; else if (op) m += o * 28.96; }
    return m;
  }
  const rdg = () => Math.round((app() + bias()) * 100) / 100;

  /* ---- 3D ---- */
  const bal = balance(X, { w: 2.8, d: 2.6, sq: true }); X.add(bal.g, 0, 0, 0.3); X.tag(bal.g, "Техникийн жин: 0.01 г, 600 г хүртэл");
  const PY = bal.topY, FX = -0.3, FZ = 0.0;
  const fl = X.vessel("flask", { r: 0.5, h: 1.35, level: 0.2, op: 0.45 }); X.add(fl.g, FX, PY, FZ); X.tag(fl.g, "Конус колба 250 мл");
  const NY = PY + 1.35, bubbles = X.bubbles({ parent: fl.g, r: 0.3, y0: 0.06, y1: () => fl.y, size: 0.022, n: LOW() ? 18 : 36, speed: 0.8 });
  const balM = own(X, "#ef4444", { r: 0.45 }), balloon = new T.Mesh(new T.SphereGeometry(1, 24, 16), balM); X.g.add(balloon);
      X.tag(balloon, "Бөмбөлөг — хий цуглуулна (агаарын түлхэлт!)");
  const stopper = X.cyl(0.17, 0.12, 0.22, own(X, "#7f1d1d", { r: 0.8 })); X.g.add(stopper); X.tag(stopper, "Резин бөглөө");
  const vial = X.vessel("tube", { r: 0.08, h: 0.75, level: 0.6, color: "#eef4fb", op: 0.5 }); X.add(vial.g, FX + 0.16, PY + 0.05, FZ);
      vial.g.rotation.z = 0.28; X.tag(vial.g, "Жижиг сорьц (урвалжийг тусад нь)");
  const boat = X.add(X.box(0.55, 0.05, 0.36, "#e5e7eb"), 0.75, PY, 0.45); X.tag(boat, "Жинлэх завь — CaCO₃");
  const chipI = imesh(X, new T.IcosahedronGeometry(0.055, 0), own(X, "#f5f5f0", { r: 0.8 }), 8); X.tag(chipI, "CaCO₃ — гантигийн хэлтэрхий");
  const cr = rng(31), CH = Array.from({ length: 8 }, () => [cr() - 0.5, cr() - 0.5, cr() * 6]);
  const pptI = imesh(X, new T.SphereGeometry(0.022, 6, 4), own(X, "#6aa8e8", { r: 0.7 }), 40, fl.g),
      PPT = Array.from({ length: 40 }, () => [Math.sqrt(cr()) * 0.36, cr() * TAU, cr(), cr()]);
  const woolM = own(X, "#6b7280", { m: 0.6, r: 0.55 }), wool = new T.Mesh(new T.TorusKnotGeometry(0.15, 0.028, 80, 6, 3, 5), woolM);
      wool.position.set(0, 0.22, 0); fl.g.add(wool); X.tag(wool, "Төмөр ноос (Fe)");
  const sparkI = imesh(X, new T.SphereGeometry(0.018, 6, 4), glow(X, "#ffb347"), 30, fl.g),
      SPK = Array.from({ length: 30 }, () => [cr() * TAU, 0.3 + cr() * 0.9, cr()]);
  const batt = new T.Group(); batt.add(X.box(0.5, 0.9, 0.3, "#1f2937")); const tp = X.cyl(0.05, 0.05, 0.08, "#9ca3af", { m: 0.8 });
      tp.position.set(-0.12, 0.9, 0); batt.add(tp);
  const tn = tp.clone(); tn.position.x = 0.12; batt.add(tn); X.add(batt, 2.2, 0, 1.3); X.tag(batt, "9 В батарей — төмөр ноосыг асаана");
  const wires = [X.wire([2.08, 0.98, 1.3], [FX - 0.05, NY + 0.12, FZ], "#dc2626", { sag: 0.4 }),
      X.wire([2.32, 0.98, 1.3], [FX + 0.05, NY + 0.12, FZ], "#111827", { sag: 0.5 })];
  X.add(X.bottle({ label: "HCl 2 М", color: "#7c5a2b", h: 1.0, r: 0.3 }), -2.6, 0, -1.6);
      X.add(X.bottle({ label: "NaOH 1 М", color: "#0e7490", h: 1.0, r: 0.3 }), -1.8, 0, -1.9);
  X.add(X.bottle({ label: "CuSO₄", color: "#1d4ed8", h: 0.8, r: 0.26 }), -3.3, 0, -1.3);
  const lblR = X.label("", [0, 2.55, 0.3], { cls: "big" }), lblP = X.label("", [FX, NY + 0.75, FZ]);

  function vis(dt) {
    const r = rx(), s = sy(), x = xi(), R = RX[r];
    fl.setLevel(r === "burn" ? 0 : r === "prec" ? 0.26 : 0.22);
    fl.setColor(r === "prec" ? mix(R.lc, "#9cc7ef", x) : R.lc, r === "prec" ? 0.55 + 0.35 * x : 0.42);
    bubbles.set(r === "carb" && st === 1 ? 0.25 + 0.75 * (1 - x) : 0);
    // бөмбөлөг
    balloon.visible = s === "balloon" && r !== "burn";
    if (balloon.visible) { if (op) { balloon.position.set(0.7, PY + 0.06, -0.35); balloon.scale.set(0.16, 0.05, 0.12); }
      else { const V = r === "carb" ? gas() * VM : 0, rr = 0.11 + Math.cbrt(3 * V / (4 * Math.PI)); balloon.scale.set(rr, rr * 1.08, rr);
          balloon.position.set(FX, NY + rr * 0.95, FZ); } }
    // бөглөө
    stopper.visible = s === "stop" || (s === "balloon" && r === "burn");
    if (stopper.visible) {
      if (pop >= 0) { fly = Math.min(1, fly + (dt || 0) / 0.8); const e = fly;
          stopper.position.set(lerp(FX, 2.0, e), lerp(NY - 0.1, 0, e) + 2.2 * Math.sin(Math.PI * e), lerp(FZ, 1.4, e)); stopper.rotation.z = e * 9;
          if (e >= 1) stopper.position.y = 0; }
      else if (op) { stopper.position.set(0.75, PY, -0.35); stopper.rotation.z = Math.PI / 2; }
      else { stopper.position.set(FX, NY - 0.1, FZ); stopper.rotation.z = 0; }
    }
    // жижиг сорьц ба CaCO₃
    vial.g.visible = r === "prec" || (r === "carb" && s === "stop"); vial.setColor(r === "prec" ? "#eef4fb" : "#f8fafc", 0.5);
    vial.setLevel(r === "prec" ? 0.6 * (1 - Math.min(1, x * 3)) : 0);
        vial.g.rotation.z = 0.28 + (st > 0 ? 0.5 * Math.min(1, (st === 2 ? 1 : t) * 2) : 0);
    boat.visible = r === "carb" && s === "open";
    const ns = r === "carb" ? Math.cbrt(Math.max(0, 1 - Math.min(1, x))) * (0.6 + 0.8 * mR()) : 0;
    for (let k = 0; k < 8; k++) {
      if (r !== "carb" || ns < 0.02) { hide(chipI, k); continue; } const c = CH[k];
      let p = st === 0 ? (s === "open" ? [0.75 + c[0] * 0.35, PY + 0.07, 0.45 + c[1] * 0.2] : s === "balloon" ? [FX + c[0] * 0.12,
          NY + 0.18 + c[1] * 0.06, FZ + c[1] * 0.1] : [FX + 0.25 + c[0] * 0.05, PY + 0.25 + k * 0.05, FZ]) : [FX + c[0] * 0.5, PY + 0.07,
          FZ + c[1] * 0.5];
      if (st === 1 && t < 0.5) { const e = smooth(t / 0.5), p0 = s === "open" ? [0.75, PY + 0.07, 0.45] : s === "balloon" ? [FX, NY + 0.18,
          FZ] : [FX + 0.25, PY + 0.4, FZ]; p = [lerp(p0[0], p[0], e), lerp(p0[1] + 0.6, p[1], e), lerp(p0[2], p[2], e)]; }
      put(chipI, k, p[0], p[1], p[2], ns, ns, ns, c[2], c[2] * 0.7, 0);
    }
    U(chipI);
    // тунадас
    const np = r === "prec" ? Math.round(40 * x) : 0;
    for (let k = 0; k < 40; k++) { if (k >= np) { hide(pptI, k); continue; } const q = PPT[k], set = st === 2 ? 1 : smooth(t / R.tau - q[3] * 0.4);
        put(pptI, k, Math.cos(q[1]) * q[0] * 0.9, lerp(0.08 + q[2] * 0.25, 0.06 + q[2] * 0.03, set), Math.sin(q[1]) * q[0] * 0.9); }
    U(pptI);
    // төмөр ноос
    wool.visible = r === "burn"; const burnOn = r === "burn" && st === 1;
    if (wool.visible) { woolM.color.copy(X.col(mix("#6b7280", "#7a3b1d", x * xmax()))); woolM.emissive.copy(X.col("#ff6a00"));
        woolM.emissiveIntensity = burnOn ? 0.9 + 0.5 * Math.sin(t * 31) : 0; }
    for (let k = 0; k < 30; k++) { if (!burnOn) { hide(sparkI, k); continue; } const q = SPK[k], ph = (t * 1.6 + q[2]) % 1;
      put(sparkI, k, Math.cos(q[0]) * ph * 0.42, 0.24 + q[1] * ph * 0.5 - ph * ph * 0.35, Math.sin(q[0]) * ph * 0.42); }
    U(sparkI);
    batt.visible = wires[0].visible = wires[1].visible = r === "burn";
  }
  function setLines() { X.chartCfg({ lines: m1 != null ? [{ y: m1, n: "m₁", c: "#16a34a" }] : [] }); }

  /* ---- үйлдэл ---- */
  function prep() { rn++; st = 0; t = 0; m1 = null; pop = -1; op = false; fly = 1; tPl = 0; pm = null; dirtyUI = true; X.plotClear(); setLines();
      X.step(0); }
  // урвалаас өмнө Δm-ийн тэмдгийг таамаглана — m₂ бүртгэхэд хэмжилттэй харьцуулна
  function ui() {
    dirtyUI = false; const lk = st !== 0, last = hist.length ? hist[hist.length - 1] : null;
    uiKeep(X, `<div style="${UIS}"><b>Таамаглал:</b> ${esc(RX[rx()].s)}, ${esc(SY[sy()])} — урвалын дараа жингийн заалт…` +
      `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${[-1, 0,
          1].map((v) => `<button type="button" class="lab-mini" data-pm="${v}" ` +
        `aria-pressed="${pm === v}" style="min-height:30px;color:#0f172a;background:${pm === v ? "#fde68a" : "#fff"}"${lk ? " " +
            "disabled" : ""}>${PMN[v]}</button>`).join("")}</div>` +
      `<div style="font-size:12px">${lk ? (pm == null ? "Таамаглаагүй эхлүүлсэн." : `Таны таамаг: ${PMN[pm]}`) : "Урвал эхлүүлэхээс өмнө сонгоно."}` +
      `${last && last[6] > -2 ? ` · Өмнөх: таамаг ${PMN[last[6]]}, хэмжсэн ${PMN[sgnD(last[4] - last[3])]} ` +
          `${last[6] === sgnD(last[4] - last[3]) ? "✓" : "✗"}` : ""}</div></div>`,
    "data-pm").onclick = (e) => { const b = e.target.closest("button[data-pm]"); if (!b || st !== 0) return; pm = int(b.dataset.pm, -1, 1, 0);
        dirtyUI = true; X.sync(); };
  }
  function note(h) {
    const r = RK[h[0]], s = SK[h[1]], dm = h[4] - h[3], n = h[2] / RX[r].M;
    if (h[5] === 2) return "Бөглөө нисэв — хий алдагдаж, бөглөө жингээс унасан";
    if (r === "carb") { if (s === "open" || h[5] === 1) return `CO₂ гарсан: n = ${nf(-dm / 44.01, 4)} моль; n(CO₂)/n(CaCO₃) = ${nf(-dm / 44.01 / n,
        2)}`;
      if (s === "balloon") return `Агаарын түлхэлт: бөмбөлөг ≈ ${nf(Math.max(0, n - RET) * VM * 1000,
          0)} мл → ≈ −${nf(Math.max(0, n - RET) * VM * RHO, 2)} г`; return "Масс хадгалагдсан (битүү, даралт ихэссэн)"; }
    if (r === "prec") return "Cu(OH)₂↓ тунадас — масс хадгалагдсан";
    if (s === "open") return `O₂ нэгдсэн: +${nf(dm, 2)} г (n(O) = ${nf(dm / 16, 4)} моль)`;
    return h[5] === 1 ? `Нээхэд агаар орсон: +${nf(dm, 2)} г (O₂-ийн оронд)` : "Доторх O₂-оор шатсан — масс хадгалагдсан (даралт буурсан)";
  }
  function w2() {
    if (m1 == null) return X.note("Эхлээд урвалын өмнөх m₁-ийг бүртгэнэ үү", true);
    if (st !== 2) return X.note("Урвал дуусаагүй байна — заалт тогтворжихыг хүлээнэ үү", true);
    const h = [RK.indexOf(rx()), SK.indexOf(sy()), mR(), m1, rdg(), pop >= 0 ? 2 : op ? 1 : 0, pm == null ? -2 : pm]; hist.push(h);
        if (hist.length > 30) hist.shift();
    const pt = pm == null ? "" : ` · таамаг ${sgnD(h[4] - m1) === pm ? "✓" : "✗"}`; dirtyUI = true;
    X.row([RX[rx()].s, SY[sy()] + (op ? " → нээсэн" : ""), mR(), nf(m1, 2), nf(h[4], 2), sgn(h[4] - m1, 2), note(h) + pt]); X.step(op ? 4 : 3);
  }
  function summary() {
    const H = (r, s) => hist.filter((h) => RK[h[0]] === r && (s == null || SK[h[1]] === s)), dm = (h) => h[4] - h[3];
    const co = H("carb", "open").filter((h) => dm(h) < -0.02).map((h) => -dm(h) / 44.01 / (h[2] / RX.carb.M)),
        ratio = co.length ? co[co.length - 1] : NaN;
    const bal1 = H("carb", "balloon").some((h) => h[5] === 0 && dm(h) < -0.02), opened = hist.some((h) => h[5] === 1);
    const nP = hist.filter((h) => h[6] > -2 && h[6] === sgnD(dm(h))).length, nT = hist.filter((h) => h[6] > -2).length;
    const g = grade("Массын хадгалагдах хуулийн дүгнэлт", [
      [H("carb", "open").some((h) => dm(h) < -0.05) ? 15 : 0, 15, "CaCO₃ + HCl задгай системд масс буурсан (CO₂ гарсан)"],
      [H("carb", "stop").some((h) => h[5] === 0 && Math.abs(dm(h)) <= 0.02) ? 15 : 0, 15, "CaCO₃ + HCl бөглөөтэй битүү системд |Δm| ≤ 0.02 г"],
      [H("prec").some((h) => Math.abs(dm(h)) <= 0.02) ? 15 : 0, 15, "Тунадас үүсэх урвалд масс өөрчлөгдөөгүй"],
      [H("burn", "open").some((h) => dm(h) > 0.05) ? 15 : 0, 15, "Төмөр ноос задгай шатахад масс нэмэгдсэн (O₂ нэгдсэн)"],
      [Math.abs(ratio - 1) <= 0.1 ? 15 : 0, 15, `Коэффициент: n(CO₂)/n(CaCO₃) = ${Number.isFinite(ratio) ? nf(ratio, 2) : "—"} (онол 1 : 1, ±0.1)`],
      [Math.min(10, nP * 10 / 3), 10, `Δm-ийн тэмдгийг урьдчилан зөв таамагласан: ${nP}/${nT} (≥ 3)`],
      [(bal1 ? 8 : 0) + (opened ? 7 : 0), 15, `Бөмбөлөгтэй колбонд агаарын түлхэлтийг ажигласан ${bal1 ? "✓" : "✗"}; битүү савыг нээж массын ` +
          `өөрчлөлтийг бүртгэсэн ${opened ? "✓" : "✗"}`]],
      "<p>Битүү системд урвалын өмнөх ба дараах масс тэнцүү — <b>масс хадгалагдана</b>. Задгай системд хий гарвал (CO₂) масс буурч, агаараас хий " +
          "нэгдвэл (O₂ + Fe) нэмэгддэг нь хууль зөрчсөн биш, системийн хил дээгүүр бодис дамжсаных. Бөмбөлөг томрох нь агаарыг түлхэж " +
          "(ρ<sub>агаар</sub> ≈ 1.2 г/л) жингийн заалтыг ~0.1 г бууруулдаг тул хатуу бөглөөтэй сав илүү зөв боловч даралтыг хязгаарлах " +
              "хэрэгтэй.</p>");
    X.result(g.html); X.step(5); return g.s;
  }

  const g10 = gate(10);
  return {
    title: "Массын хадгалагдах хууль: задгай ба битүү систем, гурван урвал",
    goal: "Техникийн жин (0.01 г) дээр <b>задгай ба битүү</b> (бөмбөлөгтэй, бөглөөтэй) колбонд гурван урвал — <b>CaCO₃ + HCl</b> (хий ялгарах), " +
        "<b>CuSO₄ + NaOH</b> (тунадас), <b>төмөр ноосны шаталт</b> — явуулж урвалын өмнөх m₁ ба дараах m₂-ийг жинлэх; хий алдагдах/нэгдэхэд масс " +
        "өөрчлөгдөх шалтгааныг тайлбарлаж, Δm-ээр <b>тэгшитгэлийн коэффициентыг</b> батлах.",
    kit: ["Техникийн жин 0.01 г", "Конус колба 250 мл, резин бөглөө (электродтой), бөмбөлөг",
        "HCl 2 М — 20 мл, CaCO₃ (гантиг) 0.2–1.0 г, жинлэх завь", "CuSO₄·5H₂O 25 мл усанд, NaOH 1 М — 10 мл жижиг сорьцонд",
        "Төмөр ноос, 9 В батарей", "Бөглөө нисэх даралт ≈ 1.6 атм — сургалтын утга"],
    theory: "<p><b>Массын хадгалагдах хууль</b> (Ломоносов, Лавуазье): урвалд орсон бодисын масс = үүссэн бодисын масс. Тэгшитгэлийн коэффициент нь " +
        "" +
        "атомын тоог тэнцүүлдэг тул масс ч тэнцүү.</p>" +
      "<p><b>CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑</b>: задгай савнаас CO₂ гарч Δm = −m(CO₂). n(CO₂) = |Δm|/44.01 ба n(CaCO₃) = m/100.09 → 1 : 1 харьцаа " +
          "" +
          "коэффициентыг батална (уусмалд ~0.2 ммоль CO₂ ууссан хэвээр үлддэг). Бөглөөтэй 250 мл савд даралт p ≈ 1 + " +
          "n(CO₂)·V<sub>m</sub>/V<sub>хий</sub>; хэт их урвалж бөглөөг түлхэн гаргана.</p>" +
      "<p><b>Агаарын түлхэлт:</b> бөмбөлөг V эзэлхүүнээр томровол жингийн заалт ρ<sub>агаар</sub>·V-ээр (1.2 г/л) буурна — масс алдагдсан биш. <b>4Fe " +
          "" +
          "+ 3O₂ → 2Fe₂O₃</b>: задгай шатахад агаарын O₂ нэгдэж масс өснө; битүү савд доторх O₂ зарцуулагдаж даралт буурна — нээхэд агаар орж жин " +
          "нэмэгдэнэ. <b>CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄</b>: хийгүй тул ямар ч системд масс хадгалагдана.</p>",
    safety: "Хамгаалах шил өмсөнө. HCl 2 М арьс, нүд түлэх аюултай; NaOH 1 М — нүдэнд маш аюултай. Бөглөөтэй савд хий ялгаруулах урвалыг <b>бага " +
        "хэмжээгээр</b> явуулна — даралт ихсэхэд бөглөө нисэж, шил хагарч болно; савыг нүүрэндээ ойртуулахгүй. Төмөр ноос шатаахдаа халуунд тэсвэртэй " +
            "" +
        "тавцан, ойролцоо шатамхай зүйлгүй; халуун колбыг жин дээр удаан бүү тавь (агаарын урсгал заалтыг гажуудуулна). Зэсийн давсыг бохир усанд бүү " +
            "" +
        "асга.",
    steps: ["Урвал, систем, урвалжийн массыг сонгоно (колба жин дээр)", "Урвалын өмнөх масс m₁-ийг бүртгэнэ",
        "Урвалыг эхлүүлж жингийн заалтыг графикаар ажиглана",
      "Урвал дууссаны дараа m₂-ийг бүртгэж Δm-ийг тооцно", "Битүү савыг нээж массын өөрчлөлтийг тайлбарлана",
          "Гурван урвалыг задгай ба битүү системд харьцуулж n(CO₂):n(CaCO₃)-аар коэффициентыг батална"],
    params: [{ k: "rx", n: "Урвал", opts: RK.map((k) => [k, RX[k].n]), v: "carb" },
        { k: "sys", n: "Систем", opts: SK.map((k) => [k, SY[k]]), v: "open" },
      { k: "m", n: "Гол урвалжийн масс", u: "г", min: 0.2, max: 1.0, step: 0.05, v: 0.5 }],
    actions: [{ k: "w1", n: "m₁ бүртгэх (урвалын өмнө)", icon: "rec" }, { k: "go", n: "Урвал эхлүүлэх", icon: "play", pri: true },
        { k: "w2", n: "m₂ бүртгэх (урвалын дараа)", icon: "rec" },
      { k: "open", n: "Битүү савыг нээх", icon: "eye" }, { k: "prep", n: "Шинээр бэлтгэх", icon: "flask" },
          { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с", y: "Жингийн заалт, г", type: "line", series: [{ n: "Масс" }] },
    cols: ["Урвал", "Систем", "m(урвалж), г", "m₁, г", "m₂, г", "Δm, г", "Тайлбар"],
    view: { pos: [0.6, 4.4, 7.4], target: [0, 1.1, 0.2] },
    reset() { seed = newSeed(); rn = 0; hist = []; prep(); X.clearRows(); X.result(null); vis(0); },
    onParam(k) { if (k === "rx" || k === "sys" || k === "m") prep(); vis(0); },
    onAction(k) {
      if (k === "w1") { if (st !== 0) return X.note("m₁-ийг урвал эхлэхээс өмнө бүртгэнэ — «Шинээр бэлтгэх»", true); m1 = rdg(); setLines();
          X.step(1); X.note(`m₁ = ${nf(m1, 2)} г`); }
      else if (k === "go") {
        if (st === 1) return; if (st === 2) return X.note("Урвал дууссан — шинэ туршилтад «Шинээр бэлтгэх»", true);
        if (m1 == null) { m1 = rdg(); setLines(); X.note(`m₁ = ${nf(m1, 2)} г автоматаар бүртгэв`); }
        st = 1; t = 0; tPl = 0; dirtyUI = true; X.plotClear(); X.plot(0, 0, m1); X.step(2);
      } else if (k === "w2") w2();
      else if (k === "open") {
        if (sy() === "open") return X.note("Задгай колба — нээх шаардлагагүй", true); if (st !== 2) return X.note("Урвал дууссаны дараа нээнэ", true);
        if (op || pop >= 0) return X.note("Сав аль хэдийн нээлттэй", true); op = true;
        X.note(rx() === "carb" ? "Хий гарлаа — жингийн заалт буурав" : rx() === "burn" ? "Агаар орж ирлээ — жингийн заалт нэмэгдэв" : "Хий байхгүй — " +
            "" +
            "заалт өөрчлөгдөөгүй");
      } else if (k === "prep") prep();
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (st === 1) {
        t += dt; if (rx() === "carb" && sy() === "stop" && pop < 0 && 1 + gas() * VM / VH > PPOP) { pop = t; fly = 0;
            X.note("⚠ Даралт хэт ихсэж бөглөө нисэв! Урвалжийг багасгана уу", true); }
        if ((tPl += dt) >= 0.25) { tPl = 0; X.plot(0, +t.toFixed(2), rdg()); }
        if (t >= RX[rx()].tau) { st = 2; t = RX[rx()].tau; X.plot(0, +t.toFixed(2), rdg()); X.note("Урвал дууслаа — m₂-ийг бүртгэнэ үү"); }
      }
      vis(dt);
      if (g10(dt)) { if (dirtyUI) ui(); const s = nf(rdg(), 2) + " г"; if (s !== labS) { labS = s; bal.scr.set([s]); lblR.set(s); }
        const pr = pres(); lblP.set(sy() === "balloon" && rx() === "carb" && !op ? `V(CO₂) ≈ ${nf(gas() * VM * 1000,
            0)} мл` : Math.abs(pr - 1) > 0.005 ? `p ≈ ${nf(pr, 2)} атм` : ""); }
    },
    read() {
      const r = rdg(), pr = pres();
      return [["Урвал", RX[rx()].s], ["Систем", SY[sy()] + (pop >= 0 ? " · бөглөө нисэв" : op ? " · нээсэн" : "")], ["Жингийн заалт", nf(r, 2), "г"],
          ["m₁", m1 != null ? nf(m1, 2) : "—", m1 != null ? "г" : ""],
        ["Δm (одоо)", m1 != null ? sgn(r - m1, 2) : "—", m1 != null ? "г" : ""], ["Урвалын явц", nf(xi() * 100, 0), "%"],
        ["Даралт", sy() === "open" || op || pop >= 0 ? "1.00 (задгай)" : sy() === "balloon" && rx() === "carb" ? `≈ 1.00 (V = ${nf(gas() * VM * 1000,
            0)} мл)` : nf(pr, 2), "атм"]];
    },
    busy: () => st === 1,
    snap: () => ({ sd: seed, rn, st, t: +t.toFixed(3), m1, pop: +pop.toFixed(3), op, pm, h: hist.map((h) => h.slice()) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); rn = int(s.rn, 0, 1e6, 0); st = int(s.st, 0, 2, 0); t = num(s.t, 0, 10, 0);
          m1 = s.m1 == null ? null : num(s.m1, 0, 1000, 0);
      pop = st > 0 && rx() === "carb" && sy() === "stop" ? num(s.pop, -1, 10, -1) : -1; op = !!s.op && st === 2 && sy() !== "open"; fly = 1;
      hist = arr(s.h, 30).filter(Array.isArray).map((h) => [int(h[0], 0, 2, 0), int(h[1], 0, 2, 0), num(h[2], 0.2, 1, 0.5), num(h[3], 0, 1000, 0),
          num(h[4], 0, 1000, 0), int(h[5], 0, 2, 0), int(h[6], -2, 1, -2)]);
      pm = s.pm == null ? null : int(s.pm, -1, 1, 0); setLines(); vis(0); labS = ""; dirtyUI = true;
    },
    dispose() { X.ui(""); },
  };
};

/* ======================= pot — электродын потенциал: СУЭ / каломель / Ag-AgCl, E° шат, Нернстийн муруй, хос элемент ======================= */
M.pot = (X) => {
  const P = X.p, FAR = 96485.3, RG = 8.314;
  // [тэмдэг, нэр, ион, n, E° (В, 25 °C), металлын өнгө, ионы уусмалын өнгө | null]
  const MT = [["Zn", "Цайр", "Zn²⁺", 2, -0.762, "#a1a1aa", null], ["Fe", "Төмөр", "Fe²⁺", 2, -0.447, "#6b7280", "#bfe3a8"],
      ["Ni", "Никель", "Ni²⁺", 2, -0.257, "#b5b0a8", "#5fbf78"],
    ["Sn", "Цагаан тугалга", "Sn²⁺", 2, -0.138, "#d4d4d8", null], ["Pb", "Хар тугалга", "Pb²⁺", 2, -0.126, "#71717a", null],
        ["Cu", "Зэс", "Cu²⁺", 2, 0.342, "#b87333", "#2f7fe0"],
    ["Ag", "Мөнгө", "Ag⁺", 1, 0.800, "#e5e7eb", null]];
  const RF = [["she", "Стандарт устөрөгчийн электрод (СУЭ)", 0, "СУЭ"], ["sce", "Каломель электрод (ханасан KCl)", 0.241, "КЭ"],
      ["agcl", "Хлор мөнгөн электрод Ag/AgCl (ханасан KCl)", 0.197, "Ag/AgCl"]];
  const NM = MT.length, mi = () => int(P.met, 0, NM - 1, 5), mj = () => int(P.met2, 0, NM - 1, 0),
      ri = () => Math.max(0, RF.findIndex((r) => r[0] === P.ref));
  const pair = () => P.cell === "pair", lcv = () => num(P.lc, -4, 0, 0), Tv = () => num(P.T, 15, 45, 25);
  const slope = (n, T) => 2.302585 * RG * (T + 273.15) / (n * FAR), Em = (i, lc, T) => MT[i][4] + slope(MT[i][3], T) * lc; // идэвхжил ≈ концентрац
  let seed = newSeed(), recs = [], preds = [], seq = null, dirtyB = true, scrS = "", QZ = [], pq = [-1, -1, -1, -1], dirtyUI = true;
  const noise = (i, lc, T, r) => 0.0011 * hg(seed, 1000 + i * 131 + Math.round((lc + 5) * 10) * 7 + T * 3 + r * 17); // ≈ ±1 мВ, seed-ээр давтагдана
  const Vt = () => pair() ? Em(mi(), lcv(), Tv()) - Em(mj(), 0, Tv()) : Em(mi(), lcv(), Tv()) - RF[ri()][2];
  const V = () => Vt() + noise(mi(), lcv(), Tv(), pair() ? 9 + mj() : ri());
  const half = (i) => `${MT[i][0]} | ${MT[i][2]}`, cellN = () => pair() ? `${half(mj())} (1 М) ‖ ${half(mi())}` : `${RF[ri()][3]} ‖ ${half(mi())}`;
  const cTx = (lc) => lc > -0.01 ? "1" : sci(10 ** lc, 0);
  const ionCol = (i, lc) => MT[i][6] ? mix("#eef3f8", MT[i][6], Math.pow(clamp((lc + 4.3) / 4.3, 0, 1), 1.3)) : "#eef3f8";

  /* ---- тооцооны асуулт (seed-ээр): лавлах электрод → СУЭ, Нернст, хос элементийн хүчдэл, анод ---- */
  function mkQ() {
    const r = rng((seed ^ 0x5A17C0DE) >>> 0), pk = (n) => Math.floor(r() * n);
    const uq = (a) => a.map((v, k) => +(v + (a.slice(0, k).some((w) => Math.abs(w - v) < 0.0005) ? 0.1 * k : 0)).toFixed(3)),
        vt = (v) => sgn(v, 3) + " В";
    const i = pk(NM), rf = 1 + pk(2), U = MT[i][4] - RF[rf][2], j = [0, 1, 2, 5, 6][pk(5)], k = 1 + pk(3), s = 0.0592 / MT[j][3];
    const a = pk(NM), b = (a + 1 + pk(NM - 1)) % NM, d = MT[b][4] - MT[a][4];
    const q = [[`${RF[rf][3]} ‖ ${half(i)} (1 М): U = ${sgn(U, 3)} В. E (СУЭ-ийн эсрэг) = ?`,
        uq([U + RF[rf][2], U - RF[rf][2], U, -(U + RF[rf][2])]).map(vt)],
      [`${half(j)}, c = ${sci(10 ** -k, 0)} М, 25 °C: E = ?`, uq([MT[j][4] - s * k, MT[j][4] + s * k, MT[j][4] - (MT[j][3] === 1 ? s / 2 : 2 * s) * k,
          MT[j][4]]).map(vt)],
      [`${half(a)} (1 М) ‖ ${half(b)} (1 М): U = ?`, uq([d, -d, MT[a][4] + MT[b][4], d + 0.0592]).map(vt)],
      [`${MT[a][0]} ба ${MT[b][0]} хос элементийн анод (−)?`, [MT[d > 0 ? a : b][0], MT[d > 0 ? b : a][0], "Аль нь ч биш (U = 0)"]]];
    QZ = q.map(([t, o]) => { const ix = shuffle(o.map((_, n) => n), r); return { t, o: ix.map((n) => o[n]), c: ix.indexOf(0) }; }); // эхнийх нь зөв
  }
  function ui() {
    dirtyUI = false; const ok = QZ.filter((q, k) => pq[k] === q.c).length,
        bg = (k, n) => pq[k] < 0 ? "#fff" : n === QZ[k].c ? "#bbf7d0" : n === pq[k] ? "#fecaca" : "#fff";
    uiKeep(X, `<div style="${UIS}"><b>Тооцоо</b> (25 °C, 2.303RT/F = 0.0592 В) — ${ok}/${QZ.length} зөв` + QZ.map((q, k) => `<div ` +
        `style="margin-top:6px">${k + 1}. ${q.t}</div>` +
      `<div style="display:flex;flex-wrap:wrap;gap:4px">${q.o.map((o, n) => `<button type="button" class="lab-mini" data-pq="${k},${n}" ` +
        `style="min-height:30px;color:#0f172a;background:${bg(k, n)}"${pq[k] >= 0 ? ' ' +
            'aria-disabled="true"' : ""}>${o}</button>`).join("")}</div>`).join("") + "</div>",
    "data-pq").onclick = (e) => {
      const b = e.target.closest("button[data-pq]"); if (!b) return; const [k, n] = b.dataset.pq.split(",").map((v) => int(v, 0, 3, 0));
      if (!QZ[k] || pq[k] >= 0 || n >= QZ[k].o.length) return; pq[k] = n;
      X.note(n === QZ[k].c ? `✓ ${QZ[k].o[n]}` : `✗ Зөв нь ${QZ[k].o[QZ[k].c]}`, n !== QZ[k].c); dirtyUI = true; X.sync();
    };
  }

  /* ---- 3D ---- */
  const LX = -2.2, RXc = 1.6, BZ = 0.3;
  const lb = X.vessel("beaker", { r: 0.7, h: 1.5, level: 0.62, op: 0.4 }); X.add(lb.g, LX, 0, BZ);
      X.tag(lb.g, "Зүүн хагас элемент (лавлах эсвэл хос металл)");
  const rb = X.vessel("beaker", { r: 0.7, h: 1.5, level: 0.62, op: 0.45 }); X.add(rb.g, RXc, 0, BZ);
      X.tag(rb.g, "Баруун хагас элемент: металл | ионы уусмал");
  const she = new T.Group(); X.add(she, LX, 0, BZ);
  const bell = X.cyl(0.2, 0.2, 1.45, X.glass(), { open: true, seg: 24 }); bell.position.y = 0.3; bell.renderOrder = 2; she.add(bell);
  const pt = X.box(0.22, 0.3, 0.012, "#3f3f46", { m: 0.6, r: 0.5 }); pt.position.y = 0.42; she.add(pt);
      const ptw = X.cyl(0.012, 0.012, 1.6, "#d4d4d8", { m: 0.9 }); ptw.position.y = 0.7; she.add(ptw);
  X.tag(bell, "СУЭ: цагаан алтжуулсан Pt хавтан, H₂ 1 атм, H⁺ 1 М (E = 0)");
  const cylH = X.cyl(0.24, 0.24, 2.2, "#b91c1c", { m: 0.3, r: 0.4 }); X.add(cylH, -3.9, 0, -1.7); X.tag(cylH, "H₂ хийн баллон (редуктортой)");
  const h2t = X.tube([[-3.9, 2.35, -1.7], [-3.5, 2.8, -0.9], [-2.6, 2.6, 0.1], [LX + 0.12, 1.78, BZ]], 0.03, "#e2e8f0"); X.g.add(h2t);
  const h2b = X.bubbles({ x: LX + 0.08, z: BZ, r: 0.1, y0: 0.32, y1: () => lb.y, size: 0.03, n: LOW() ? 10 : 22, speed: 0.7 });
  const mkRef = (cap, core) => { const g = new T.Group(); const b = X.cyl(0.1, 0.1, 1.95, own(X, "#e2e8f0", { op: 0.55, r: 0.15 }));
      b.position.y = 0.25; g.add(b);
    const c = X.cyl(0.05, 0.05, 0.4, core); c.position.y = 0.5; g.add(c); const k = X.cyl(0.12, 0.12, 0.25, cap); k.position.y = 2.15; g.add(k);
        X.add(g, LX, 0, BZ); return g; };
  const sce = mkRef("#1d4ed8", "#334155"), agc = mkRef("#16a34a", "#7c2d12");
      X.tag(sce, "Каломель электрод: Hg | Hg₂Cl₂ | KCl (ханасан), E = +0.241 В"); X.tag(agc, "Ag | AgCl | KCl (ханасан), E = +0.197 В");
  const kclI = imesh(X, new T.BoxGeometry(0.07, 0.07, 0.07), own(X, "#f8fafc", { r: 0.8 }), 8); const kr = rng(5);
  for (let k = 0; k < 8; k++) put(kclI, k, LX + (kr() - 0.5) * 0.9, 0.08, BZ + (kr() - 0.5) * 0.9, 1, 1, 1, 0, kr() * 3, 0); U(kclI);
  const lmM = own(X, "#a1a1aa", { m: 0.85, r: 0.3 }), lStrip = X.add(X.box(0.32, 1.6, 0.03, lmM), LX, 0.3, BZ),
      rmM = own(X, "#b87333", { m: 0.85, r: 0.3 }), rStrip = X.add(X.box(0.32, 1.6, 0.03, rmM), RXc, 0.3, BZ);
  X.tag(rStrip, "Металл электрод (зүлгэсэн)"); X.tag(lStrip, "Хос элементийн металл электрод");
  X.g.add(X.tube([[LX + 0.35, 0.75, BZ], [LX + 0.35, 1.9, BZ], [-0.3, 2.3, BZ], [RXc - 0.35, 1.9, BZ], [RXc - 0.35, 0.75, BZ]], 0.09,
      own(X, "#f1f5f9", { op: 0.6, r: 0.2 })));
  X.label("Давсан гүүр (KNO₃)", [-0.3, 2.65, BZ]);
  const vm = X.device({ w: 2.3, h: 1.3, d: 1.0, label: "Вольтметр (10 МОм)", screen: { w: 1.75, h: 0.52, y: 0.9, px: 384 } });
      X.add(vm.g, -0.3, 0, 2.75); X.tag(vm.g, "Өндөр эсэргүүцэлтэй вольтметр — гүйдэлгүй хэмжинэ");
  X.wire([RXc, 1.92, BZ], [0.15, 0.45, 3.26], "#dc2626", { sag: 0.5 }); X.wire([LX, 2.3, BZ], [-0.75, 0.45, 3.26], "#111827", { sag: 0.6 });
  const th = X.cyl(0.025, 0.025, 1.7, own(X, "#f8fafc", { op: 0.7 })); X.add(th, RXc + 0.42, 0.25, BZ - 0.2); X.tag(th, "Термометр");
  const lblL = X.label("", [LX, 2.75, BZ], { cls: "big" }), lblR = X.label("", [RXc, 2.3, BZ], { cls: "big" }),
      nmL = X.label("", [LX - 0.2, 0.2, BZ + 1.0]), nmR = X.label("", [RXc, 0.2, BZ + 1.0]);
  const lad = board(X, 2.5, 3.3, 0.35, { px: 768 }); X.add(lad.g, 4.4, 0, -1.2, -0.4);
      X.tag(lad.scr.mesh, "E° шат: хүснэгт ба таны хэмжилт (шар цэг)");

  function vis() {
    const p = pair(), r = ri(), i = mi(), j = mj();
    she.visible = !p && r === 0; sce.visible = !p && r === 1; agc.visible = !p && r === 2; kclI.visible = !p && r > 0;
        h2t.visible = cylH.visible = !p && r === 0; h2b.set(!p && r === 0 ? 0.6 : 0);
    lStrip.visible = p; lmM.color.copy(X.col(MT[j][5])); rmM.color.copy(X.col(MT[i][5]));
    lb.setColor(p ? ionCol(j, 0) : "#eef3f8", 0.4); rb.setColor(ionCol(i, lcv()), 0.45);
    nmL.set(p ? `${MT[j][0]} | ${MT[j][2]} 1 М` : RF[r][3]); nmR.set(`${MT[i][0]} | ${MT[i][2]} ${cTx(lcv())} М`);
    const v = V(); lblR.set(v >= 0 ? "+" : "−"); lblL.set(v >= 0 ? "−" : "+"); dirtyB = true;
  }
  function drawLad() {
    dirtyB = false; const i = mi(), meas = new Map();
    recs.forEach((q) => { if (q[1] >= 0 && Math.abs(q[3]) < 1e-6) meas.set(q[0], q[5] + RF[q[1]][2]); });
    lad.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, "E° шат (СУЭ-ийн эсрэг), В", W / 2, 44, { f: F(34, 800), c: "#e2e8f0", a: "center" });
      const Y = (E) => 100 + (0.95 - E) / 1.9 * (H - 150), x0 = 150;
      for (let E = -0.8; E <= 0.81; E += 0.2) { line(c, x0, Y(E), W - 20, Y(E), "#1e293b", 2);
          txt(c, nf(E, 1), x0 - 12, Y(E), { f: F(24, 700), c: "#94a3b8", a: "right" }); }
      line(c, x0, Y(0), W - 20, Y(0), "#f8fafc", 3); txt(c, "H⁺/H₂ 0.000", W - 24, Y(0) - 16, { f: F(22, 800), c: "#f8fafc", a: "right" });
      [[0.241, "КЭ"], [0.197, "Ag/AgCl"]].forEach(([E, n], k) => { line(c, x0, Y(E), W - 20, Y(E), "#38bdf8", 2, [8, 6]);
          txt(c, n, x0 + 8 + k * 120, Y(E) - 14, { f: F(20, 700), c: "#38bdf8" }); });
      MT.forEach((m, k) => {
        const y = Y(m[4]), sel = k === i; line(c, x0 + 230, y, W - 20, y, sel ? "#fbbf24" : "#64748b", sel ? 4 : 2);
        txt(c, `${m[2]}/${m[0]}  ${sgn(m[4], 3)}`, W - 24, y + (k === 4 ? 16 : k === 3 ? -16 : -14),
            { f: F(24, sel ? 800 : 700), c: sel ? "#fbbf24" : "#cbd5e1", a: "right" });
        if (meas.has(k)) { c.fillStyle = "#facc15"; c.beginPath(); c.arc(x0 + 190, Y(meas.get(k)), 11, 0, TAU); c.fill();
            txt(c, m[0], x0 + 165, Y(meas.get(k)), { f: F(22, 800), c: "#facc15", a: "right" }); }
      });
      txt(c, "↑ исэлдүүлэгч хүчтэй", 24, 90, { f: F(22, 700), c: "#f87171" });
          txt(c, "↓ ангижруулагч хүчтэй", 24, H - 30, { f: F(22, 700), c: "#4ade80" });
    });
  }
  function setChart() {
    if (P.cv === "ladder") {
      const by = new Map(); recs.forEach((q) => { if (q[1] >= 0 && Math.abs(q[3]) < 1e-6) by.set(q[0], q[5] + RF[q[1]][2]); });
      X.chartCfg({ x: "Металл (1 М, хэмжсэн)", y: "E (СУЭ), В", type: "line", fit: false, xr: null, yr: null, series: [{ n: "E" }],
          lines: [{ y: 0, n: "СУЭ", c: "#64748b" }] });
      X.bars(MT.map((m, k) => by.has(k) ? [m[0], +by.get(k).toFixed(3), m[5] === "#e5e7eb" ? "#94a3b8" : m[5]] : null).filter(Boolean)); return;
    }
    const i = mi(), T0 = Tv(); X.bars(null);
    X.chartCfg({ x: "lg c(" + MT[i][2] + ")", y: "E (СУЭ-ийн эсрэг), В", type: "scatter", fit: true, xr: [-4.5, 0.5], yr: null,
        series: [{ n: `${MT[i][0]}, ${T0} °C` }], lines: [{ y: MT[i][4], n: "E°", c: "#16a34a" }] });
    X.plotSet(0, recs.filter((q) => q[0] === i && q[1] >= 0 && q[4] === T0).map((q) => [q[3], +(q[5] + RF[q[1]][2]).toFixed(4)]));
  }
  function record() {
    if (pair()) return X.note("Хос элементэд «Таамаглалыг шалгах»-аар бүртгэнэ", true);
    const i = mi(), r = ri(), lc = lcv(), T0 = Tv(), v = +V().toFixed(4); recs.push([i, r, -1, lc, T0, v]); if (recs.length > 60) recs.shift();
    X.row([half(i), RF[r][3], sci(10 ** lc, 1), T0, sgn(v, 4), sgn(v + RF[r][2], 4), sgn(MT[i][4], 3)]);
    X.step(r ? 1 : 0); if (new Set(recs.filter((q) => Math.abs(q[3]) < 1e-6).map((q) => q[0])).size >= 5) X.step(2);
    if (new Set(recs.filter((q) => q[0] === i && q[4] === T0).map((q) => q[3])).size >= 4) X.step(3);
    setChart(); dirtyB = true;
  }
  function check() {
    if (!pair()) return X.note("«Хэлхээ»-г хоёр металлын хагас элемент болгоно уу", true);
    const i = mi(), j = mj(); if (i === j) return X.note("Ижил хоёр электрод — хүчдэл 0, өөр металл сонгоно уу", true);
    const pr = num(P.pred, -1.6, 1.6, 0), v = +V().toFixed(4), ok = Math.abs(pr - Vt()) <= 0.03; preds.push([i, j, lcv(), Tv(), pr, v]);
        if (preds.length > 20) preds.shift();
    X.row([half(i), `${half(j)} 1 М`, sci(10 ** lcv(), 1), Tv(), sgn(v, 4), "—", `таамаг ${sgn(pr, 2)} ${ok ? "✓" : "✗"}`]); X.step(4);
    X.note(ok ? `Таамаглал зөв: ${sgn(pr, 2)} В ≈ ${sgn(v, 3)} В` : `Хэмжсэн ${sgn(v, 3)} В ≠ таамаг ${sgn(pr,
        2)} В — E(баруун) − E(зүүн), Нернстийг тооцсон уу?`, !ok);
  }
  function summary() {
    const at1 = recs.filter((q) => q[1] >= 0 && Math.abs(q[3]) < 1e-6), mets = new Set(at1.map((q) => q[0])), grp = new Map();
    recs.forEach((q) => { if (q[1] < 0) return; const k = `${q[0]}|${q[3]}|${q[4]}`; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(q); });
    const refOk = [...grp.values()].some((g) => new Set(g.map((q) => q[1])).size >= 2 && (() => { const e = g.map((q) => q[5] + RF[q[1]][2]);
        return Math.max(...e) - Math.min(...e) <= 0.005; })());
    let nb = null; const byMT = new Map();
    recs.forEach((q) => { if (q[1] < 0) return; const k = `${q[0]}|${q[4]}`; if (!byMT.has(k)) byMT.set(k, new Map());
        byMT.get(k).set(q[3], q[5] + RF[q[1]][2]); });
    for (const [k, m] of byMT) { if (m.size < 3) continue; const [i, T0] = k.split("|").map(Number), f = X.linfit([...m]); if (!f) continue;
        const s0 = slope(MT[i][3], T0), err = Math.abs(f.a / s0 - 1);
      if (!nb || (m.size >= 4 && (nb.n < 4 || err < nb.err))) nb = { i, T0, a: f.a, s0, err, n: m.size }; }
    const nq = QZ.filter((q, k) => pq[k] === q.c).length, tOk = [...byMT].some(([k, m]) => m.size >= 3 && +k.split("|")[1] !== 25),
        pOk = preds.filter((q) => Math.abs(q[4] - (Em(q[0], q[2], q[3]) - Em(q[1], 0, q[3]))) <= 0.03).length;
    const g = grade("Электродын потенциалын дүгнэлт", [
      [4 * Math.min(5, mets.size), 20, `1 М-д ${mets.size} металлын E (СУЭ)-ийг хэмжиж E° хүснэгттэй харьцуулсан (≥ 5)`],
      [refOk ? 15 : 0, 15, "Нэг электродыг ≥ 2 лавлах электродоор хэмжиж E (СУЭ) тохирсон (±5 мВ)"],
      [nb && nb.n >= 4 && nb.err <= 0.15 ? 25 : 0, 25, nb ? `Нернст: ${MT[nb.i][0]}, ${nb.T0} °C — налалт ${nf(nb.a * 1000,
          1)} мВ/декад, онол ${nf(nb.s0 * 1000, 1)} (≥ 4 концентрац, ±15 %)` : "Нернст: нэг металлд ≥ 4 концентрац хэмжээгүй"],
      [pOk >= 2 ? 20 : pOk ? 12 : 0, 20, `Хос элементийн хүчдэлийг ±0.03 В-оор зөв таамагласан: ${pOk} удаа (≥ 2)`],
      [2.5 * nq, 10, `Тооцоо (СУЭ-д шилжүүлэх, Нернст, U, анод): ${nq}/4 зөв`],
      [tOk ? 10 : 0, 10, "25 °C-аас өөр температурт Нернстийн цуваа хэмжсэн (налалт ∝ T)"]],
      `<p>E(Mⁿ⁺/M) = E° + (2.303RT/nF)·lg c: 25 °C-д нэг валенттай ионд 59.2, хоёр валенттайд 29.6 мВ/декад. E° бага (сөрөг) металл — хүчтэй ` +
          `ангижруулагч, хос элементэд анод (−); хүчдэл U = E(катод) − E(анод).</p>`);
    X.result(g.html); X.step(5); return g.s;
  }

  const g10 = gate(10), g4 = gate(4);
  return {
    title: "Электродын потенциал: лавлах электрод, E° шат, Нернстийн тэгшитгэл",
    goal: "<b>Стандарт устөрөгчийн электрод</b> ба каломель, Ag/AgCl <b>лавлах электродын эсрэг</b> долоон металлын электродын потенциалыг хэмжиж E " +
        "" +
        "(СУЭ)-д шилжүүлэн <b>E° хүснэгт</b>-тэй харьцуулах; ионы <b>концентрацийн нөлөөг</b> (Нернст, налалт 59/n мВ, T) муруйгаар батлах; хоёр " +
            "хагас " +
        "элементийн хос сонгож <b>хүчдэлийг урьдчилан таамаглаад</b> хэмжилтээр шалгах.",
    kit: ["СУЭ: цагаан алтжуулсан Pt, H₂ баллон, 1 М HCl", "Каломель (ханасан KCl) ба Ag/AgCl электрод",
        "Zn, Fe, Ni, Sn, Pb, Cu, Ag электрод (зүлгэсэн)", "Ионы уусмал 1 М → 10⁻⁴ М (шаталсан шингэрүүлэлт)",
        "KNO₃-тай давсан гүүр, өндөр эсэргүүцэлтэй вольтметр (10 МОм)", "Термометр, усан халаагуур 15–45 °C",
        "Идэвхжлийг концентрацаар орлуулсан, шуугиан ±1 мВ — сургалтын утга"],
    theory: "<p><b>Электродын потенциал</b>-ыг дангаар нь хэмжих боломжгүй — лавлах электродтой хос элемент угсарч хүчдэлийг хэмжинэ: U = E(баруун) − " +
        "" +
        "E(зүүн). <b>СУЭ</b>: 2H⁺ + 2e⁻ ⇌ H₂, E° = 0 (тодорхойлолтоор). Практикт тогтвортой <b>каломель</b> (+0.241 В) ба <b>Ag/AgCl</b> (+0.197 В, " +
            "" +
        "ханасан KCl) хэрэглэж E(СУЭ) = U + E<sub>лавлах</sub> гэж шилжүүлнэ.</p>" +
      "<p><b>Нернстийн тэгшитгэл:</b> E = E° + (RT/nF)·ln c = E° + (2.303RT/nF)·lg c. 25 °C-д 2.303RT/F = 0.0592 В тул Cu²⁺ (n = 2) 10 дахин " +
          "шингэрэхэд 29.6 мВ, Ag⁺ (n = 1) 59.2 мВ буурна; налалт температуртай шууд пропорциональ.</p>" +
      "<p><b>E° шат:</b> Zn²⁺/Zn −0.762, Fe²⁺/Fe −0.447, Ni²⁺/Ni −0.257, Sn²⁺/Sn −0.138, Pb²⁺/Pb −0.126, 2H⁺/H₂ 0, Cu²⁺/Cu +0.342, Ag⁺/Ag +0.800 В. " +
          "" +
          "Хос элементийн хүчдэл U = E<sub>катод</sub> − E<sub>анод</sub> &gt; 0 бол урвал аяндаа явагдана (ΔG = −nFU).</p>",
    safety: "H₂ хий тэсрэмтгий — ил галгүй, агааржуулалттай орчин, баллоны редукторыг зөв хаана. Каломель электрод мөнгөн ус агуулдаг — хагалахгүй, " +
        "" +
        "хаягдлыг тусгай саванд. Pb, Ni-ийн давс хортой, никель харшил үүсгэдэг — бээлий; хүнд металлын уусмалыг бохир усанд бүү асга. Электродыг " +
        "зүлгэхдээ тоосыг амьсгалахгүй.",
    steps: ["СУЭ-ийн эсрэг металлын электродыг 1 М-д хэмжиж E (СУЭ) тооцно", "Каломель эсвэл Ag/AgCl-аар дахин хэмжиж E (СУЭ) тохирохыг шалгана",
        "≥ 5 металлыг хэмжиж E° шаттай харьцуулна",
      "Нэг металлын ионыг шаталсан шингэрүүлж (≥ 4 концентрац) Нернстийн налалтыг олно",
          "Хоёр хагас элементийн хүчдэлийг таамаглаж хэмжилтээр шалгана", "Лавлах электрод, концентрац, температурын нөлөөг дүгнэнэ"],
    params: [{ k: "met", n: "Металл электрод (баруун)", opts: MT.map((m, k) => [String(k), `${m[1]} — ${m[0]} | ${m[2]}`]), v: "5" },
      { k: "ref", n: "Лавлах электрод (зүүн)", opts: RF.map((r) => [r[0], r[1]]), v: "she" },
      { k: "lc", n: "lg c(Mⁿ⁺)", min: -4, max: 0, step: 0.5, v: 0, fmt: (v) => `${nf(v, 1)} (c = ${cTx(v)} М)` },
      { k: "T", n: "Температур", u: "°C", min: 15, max: 45, step: 5, v: 25 },
      { k: "cell", n: "Хэлхээ", opts: [["ref", "Металл ‖ лавлах электрод"], ["pair", "Хоёр металлын хагас элемент"]], v: "ref" },
      { k: "met2", n: "Хос элементийн зүүн металл (1 М)", opts: MT.map((m, k) => [String(k), `${m[1]} — ${m[0]} | ${m[2]}`]), v: "0" },
      { k: "pred", n: "Таны таамаглал U (хос элемент)", u: "В", min: -1.6, max: 1.6, step: 0.01, v: 0 },
      { k: "cv", n: "График", opts: [["nern", "Нернстийн муруй E – lg c"], ["ladder", "Хэмжсэн E (1 М) — шат"]], v: "nern" }],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", icon: "rec", pri: true }, { k: "ser", n: "5 концентрацаар цуваа хэмжих", icon: "play" },
        { k: "chk", n: "Таамаглалыг шалгах (хос)", icon: "zap" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "lg c", y: "E (СУЭ-ийн эсрэг), В", type: "scatter", fit: true, xr: [-4.5, 0.5], series: [{ n: "E" }] },
    cols: ["Электрод", "Харьцуулах", "c, М", "T, °C", "U, В", "E (СУЭ), В", "E° / таамаглал"],
    view: { pos: [1.0, 6.6, 12.4], target: [1.0, 1.2, 0.3] },
    reset() { seed = newSeed(); recs = []; preds = []; seq = null; mkQ(); pq = [-1, -1, -1, -1]; dirtyUI = true; X.clearRows(); X.result(null); vis();
        setChart(); scrS = ""; },
    onParam(k) { if (k === "cell" && P.cell === "pair") X.step(4); vis(); if (k !== "pred") setChart(); },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "ser") { if (seq) return; if (pair()) { X.setParam("cell", "ref"); vis(); } X.setParam("lc", 0); vis(); seq = { k: 0, t: 0 }; }
      else if (k === "chk") check();
      else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (seq && (seq.t += dt) >= 0.9) { record(); seq.k++; seq.t = 0; if (seq.k > 4 || pair()) seq = null;
          else { X.setParam("lc", -seq.k); vis(); } }
      if (g10(dt)) { if (dirtyUI) ui(); const v = V(), s = `${sgn(v, 3)} В|${cellN()}`;
          if (s !== scrS) { scrS = s; vm.scr.set([`${sgn(v, 3)} В`, pair() ? `${MT[mj()][0]} | ${MT[mi()][0]}` : `${RF[ri()][3]} | ${MT[mi()][0]}`]);
          } }
      if (dirtyB && g4(dt)) drawLad();
    },
    read() {
      const p = pair(), v = V(), i = mi();
      return [["Хэлхээ", cellN()], ["Вольтметр U", sgn(v, 3), "В"], ["E (СУЭ-ийн эсрэг)", p ? "—" : sgn(v + RF[ri()][2], 3), p ? "" : "В"],
          ["E° (хүснэгт)", sgn(MT[i][4], 3), "В"],
        ["c(" + MT[i][2] + ")", cTx(lcv()), "М"], ["Нернстийн налалт", nf(slope(MT[i][3], Tv()) * 1000, 1), "мВ/декад"],
            ["Бүртгэл", `${recs.length} хэмжилт, ${preds.length} таамаглал`]];
    },
    busy: () => !!seq,
    snap: () => ({ sd: seed, r: recs.map((q) => q.slice()), p: preds.map((q) => q.slice()), sq: seq ? [seq.k, +seq.t.toFixed(3)] : null,
        z: pq.slice() }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed);
      recs = arr(s.r, 60).filter(Array.isArray).map((q) => [int(q[0], 0, NM - 1, 0), int(q[1], -1, 2, 0), int(q[2], -1, NM - 1, -1),
          num(q[3], -4, 0, 0), num(q[4], 15, 45, 25), num(q[5], -3, 3, 0)]);
      preds = arr(s.p, 20).filter(Array.isArray).map((q) => [int(q[0], 0, NM - 1, 0), int(q[1], 0, NM - 1, 0), num(q[2], -4, 0, 0),
          num(q[3], 15, 45, 25), num(q[4], -1.6, 1.6, 0), num(q[5], -3, 3, 0)]);
      seq = Array.isArray(s.sq) ? { k: int(s.sq[0], 0, 4, 0), t: num(s.sq[1], 0, 0.9, 0) } : null; vis(); dirtyB = true; scrS = "";
      mkQ(); const z = arr(s.z, 4); pq = [0, 1, 2, 3].map((k) => Math.min(int(z[k], -1, 3, -1), QZ[k].o.length - 1)); dirtyUI = true;
    },
    dispose() { X.ui(""); },
  };
};

/* ======================= ser — цахилгаан химийн цуваа: шилжүүлэх урвалын матриц, галогены сорил, Cu-тай микро элемент ======================= */
M.ser = (X) => {
  const P = X.p, NM = 6, NW = NM * NM;
  // [тэмдэг, нэр, E° (В), металлын өнгө, ион, давс, уусмалын өнгө | null, тунадасын өнгө, тунадасын нэр]
  const MT = [["Mg", "Магни", -2.372, "#d8dde3", "Mg²⁺", "Mg(NO₃)₂", null, "#8d99a6", "—"],
      ["Zn", "Цайр", -0.762, "#a1a1aa", "Zn²⁺", "Zn(NO₃)₂", null, "#6b7280", "саарал өнгөр"],
    ["Fe", "Төмөр", -0.447, "#6b7280", "Fe²⁺", "FeSO₄", "#cfe8c4", "#27272a", "хар өнгөр"],
        ["Sn", "Цагаан тугалга", -0.138, "#d4d4d8", "Sn²⁺", "SnCl₂", null, "#9ca3af", "мөнгөлөг ширхэгт «мод»"],
    ["Cu", "Зэс", 0.342, "#b87333", "Cu²⁺", "Cu(NO₃)₂", "#4f97e8", "#9a3412", "улаан хүрэн өнгөр"],
        ["Ag", "Мөнгө", 0.800, "#e5e7eb", "Ag⁺", "AgNO₃", null, "#3f3f46", "саарал-хар мөнгөн талст"]];
  // [X₂, нэр, E°(X₂/X⁻), ус дахь өнгө, гексан дахь өнгө, галогенид]
  const HL = [["Cl₂", "Хлорын ус", 1.358, "#eef5c9", "#e9f2b8", "Cl⁻ (KCl)"], ["Br₂", "Бромын ус", 1.087, "#f3c178", "#e67e22", "Br⁻ (KBr)"],
      ["I₂", "Иодын ус", 0.536, "#d8a95a", "#8e44ad", "I⁻ (KI)"]];
  const HP = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]]; // [нэмсэн галоген, галогенид]
  const FV = [0.66, 0.88, 0.72, 0.8, 1, 0.9]; // микро элементийн хүчдэл / ΔE° (оксидын хальс, туйлшрал — сургалтын утга)
  const QP = [["Ni + Cu²⁺ → Ni²⁺ + Cu", 0.342, -0.257], ["Pb + Zn²⁺ → Pb²⁺ + Zn", -0.762, -0.126], ["2Fe³⁺ + 2I⁻ → 2Fe²⁺ + I₂", 0.771, 0.536],
      ["Br₂ + 2Cl⁻ → 2Br⁻ + Cl₂", 1.087, 1.358],
    ["Cu + 2H⁺ → Cu²⁺ + H₂↑", 0.0, 0.342], ["Zn + 2H⁺ → Zn²⁺ + H₂↑", 0.0, -0.762], ["Ag + Fe³⁺ → Ag⁺ + Fe²⁺", 0.771, 0.800],
        ["Cl₂ + 2Fe²⁺ → 2Cl⁻ + 2Fe³⁺", 1.358, 0.771],
    ["2Al + 3Cu²⁺ → 2Al³⁺ + 3Cu", 0.342, -1.662], ["Sn + Pb²⁺ → Sn²⁺ + Pb", -0.126, -0.138], ["I₂ + 2Br⁻ → 2I⁻ + Br₂", 0.536, 1.087],
        ["Fe + 2Ag⁺ → Fe²⁺ + 2Ag", 0.800, -0.447]];
  const reacts = (i, j) => i !== j && MT[i][2] < MT[j][2] - 0.02, hreacts = (k) => HL[HP[k][0]][2] > HL[HP[k][1]][2] + 0.02,
      ix = (i, j) => i * NM + j;
  const rate = (i, j) => reacts(i, j) ? 1 / (0.9 + 1.1 * (1 - Math.min(1, (MT[j][2] - MT[i][2]) / 1.2))) : 1 / 0.6;
  const mi = () => int(P.met, 0, NM - 1, 1), ji = () => int(P.ion, 0, NM - 1, 4);
  let seed = newSeed(), wp = new Array(NW).fill(-1), hp = new Array(6).fill(-1), volt = new Array(NM).fill(null), order = [], hord = [], picks = [],
      QS = [];
  let queue = [], hq = [], drp = null, prb = null, dirtyUI = true, dirtyB = true, scrS = "";
  const vMeas = (i) => +((MT[4][2] - MT[i][2]) * FV[i] + 0.008 * hg(seed, 70 + i)).toFixed(3);
  function initSeeded() {
    const r = rng((seed ^ 0x2545F491) >>> 0); order = shuffle([0, 1, 2, 3, 4, 5], r); hord = shuffle([0, 1, 2], r);
    if (order.every((v, k) => v === k)) order.reverse(); if (hord.every((v, k) => v === k)) hord.reverse();
    QS = shuffle(QP.map((_, k) => k), r).slice(0, 4); picks = [-1, -1, -1, -1];
  }

  /* ---- 3D ---- */
  const CX = -3.3, CZ = 0.15, WX = (j) => CX + (j - 2.5) * 0.6, WZ = (i) => CZ + (i - 2.5) * 0.6;
  X.tag(X.add(X.rbox(4.0, 0.22, 4.0, 0.08, "#f8fafc", { r: 0.25 }), CX, 0, CZ), "Шаазан дусал хавтан 6 × 6: мөр — металл, багана — давсны уусмал");
  const rimI = imesh(X, cylG(0.23, 0.012, 18), own(X, "#d6dbe2", { r: 0.4 }), NW),
      wLiqI = imesh(X, cylG(0.2, 0.02, 18), own(X, "#ffffff", { op: 0.75, r: 0.1 }), NW);
  const metI = imesh(X, new T.BoxGeometry(0.22, 0.04, 0.12), own(X, "#ffffff", { m: 0.75, r: 0.35 }), NW),
      depI = imesh(X, new T.SphereGeometry(1, 10, 6), own(X, "#ffffff", { r: 0.85 }), NW);
  wLiqI.renderOrder = 1; X.tag(metI, "Металлын хэсэг (зүлгэсэн)"); X.tag(depI, "Шилжиж тунасан металл");
  for (let i = 0; i < NM; i++) for (let j = 0; j < NM; j++) { const k = ix(i, j); put(rimI, k, WX(j), 0.215, WZ(i));
      put(metI, k, WX(j), 0.245, WZ(i), 1, 1, 1, 0, 0.5, 0); metI.setColorAt(k, X.col(MT[i][3])); }
  U(rimI); U(metI);
  MT.forEach((m, i) => { X.add(X.text(m[0], { w: 0.36, size: 48, color: "#0f172a", bg: "#f1f5f9" }), CX - 2.3, 0.3, WZ(i));
      const t = X.text(m[4], { w: 0.42, size: 44, color: "#0f172a", bg: "#fffbeb" }); t.rotation.x = -0.6; X.add(t, WX(i), 0.35, CZ - 2.2);
    const b = X.bottle({ label: m[5].replace(/\(NO₃\)₂/, "(NO₃)₂"), color: "#64748b", h: 0.7, r: 0.2, cap: "#1f2937" });
        X.add(b, WX(i), 0, CZ - 2.85); X.tag(b, `${m[5]} 0.1 М — дуслын лонх`); });
  const drop = new T.Group(); drop.add(X.cyl(0.03, 0.02, 0.9, own(X, "#e0f2fe", { op: 0.6 }))); const db = X.sphere(0.07, "#111827");
      db.position.y = 0.95; drop.add(db); X.g.add(drop); drop.visible = false;
  const rk = X.rack(6, { gap: 0.45 }), HX = 0.9, HZ = -1.6; X.add(rk.g, HX, 0, HZ);
      X.tag(rk.g, "Галогены сорил: галогенид + галогены ус + гексан (дээд давхарга)");
  const HXo = (k) => HX + rk.slots[k][0], htI = imesh(X, tubeG(0.13, 1.15), X.glass(), 6),
      aqI = imesh(X, cylG(0.11, 1, 14), own(X, "#ffffff", { op: 0.7 }), 6), hxI = imesh(X, cylG(0.11, 1, 14), own(X, "#ffffff", { op: 0.8 }), 6);
  htI.renderOrder = 2; aqI.renderOrder = 1; hxI.renderOrder = 1;
  HP.forEach(([a, b], k) => { const t = X.text(`${HL[a][0]} + ${HL[b][0].replace("₂", "")}⁻`, { w: 0.42, size: 40, color: "#0f172a", bg: "#f8fafc" });
      t.rotation.x = -1.0; X.add(t, HXo(k), 0.05, HZ + 0.5); });
  X.tag(hxI, "Гексаны давхарга: Br₂ — улбар шар, I₂ — нил ягаан");
  const PX = 1.7, PZ = 1.4, pap = X.add(X.cyl(1.05, 1.05, 0.02, "#e7e5e4", { r: 0.95 }), PX, 0, PZ);
      X.tag(pap, "Шүүлтүүр цаас (KNO₃-аар норгосон) — микро элемент");
  const PA = (i) => -Math.PI / 2 + (i < 4 ? i : i - 1) * TAU / 5, PP = (i) => i === 4 ? [PX, PZ] : [PX + Math.cos(PA(i)) * 0.72,
      PZ + Math.sin(PA(i)) * 0.72];
  MT.forEach((m, i) => { const [x, z] = PP(i), b = X.box(0.2, 0.03, 0.2, own(X, m[3], { m: 0.8, r: 0.3 })); X.add(b, x, 0.02, z);
      X.add(X.text(m[0], { w: 0.22, size: 40, color: "#0f172a" }), x, 0.32, z); });
  const vm = X.device({ w: 1.9, h: 1.2, d: 0.9, label: "Вольтметр", screen: { w: 1.45, h: 0.48, y: 0.84, px: 320 } });
      X.add(vm.g, 4.05, 0, 1.3, -0.3);
  X.wire([PX, 0.06, PZ], [3.85, 0.4, 1.72], "#dc2626", { sag: 0.25 });
  const probe = new T.Group(); probe.add(X.cyl(0.025, 0.012, 0.7, "#111827")); X.g.add(probe); probe.position.set(PX + 0.95, 0.02, PZ + 0.6);
  const lad = board(X, 2.3, 2.9, 0.35, { px: 768 }); X.add(lad.g, 5.0, 0, -1.6, -0.45); X.tag(lad.scr.mesh, "Таны байгуулсан цуваа");
  const ring = new T.Mesh(new T.TorusGeometry(0.27, 0.018, 8, 28), own(X, "#f59e0b", { e: "#f59e0b", ei: 0.9 })); ring.rotation.x = Math.PI / 2;
      X.g.add(ring);

  /* ---- дүрслэл ---- */
  function wellVis(i, j) {
    const k = ix(i, j), p = wp[k], x = WX(j), z = WZ(i);
    if (p < 0) { hide(wLiqI, k); hide(depI, k); return; }
    const base = MT[j][6] || "#eef3f8", r = reacts(i, j), e = Math.min(1, p);
    put(wLiqI, k, x, 0.222, z); wLiqI.setColorAt(k, X.col(r ? mix(base, MT[i][6] || "#eef3f8", e * 0.85) : base));
    if (r && e > 0.02) { const s = 0.3 + 0.7 * e; put(depI, k, x, 0.268, z, 0.12 * s, 0.03 * s, 0.075 * s, 0, 0.5, 0);
        depI.setColorAt(k, X.col(MT[j][7])); } else hide(depI, k);
  }
  function hVis(k) {
    const x = HXo(k), p = hp[k], [a, b] = HP[k]; put(htI, k, x, 0.08, HZ); put(aqI, k, x, 0.13, HZ, 1, 0.45, 1); put(hxI, k, x, 0.6, HZ, 1, 0.24, 1);
    if (p < 0) { aqI.setColorAt(k, X.col("#eef3f8")); hxI.setColorAt(k, X.col("#f8f6e8")); return; }
    const e = Math.min(1, p), x2 = hreacts(k) ? b : a; aqI.setColorAt(k, X.col(mix("#eef3f8", HL[a][3], 0.6 * (1 - e) + 0.15)));
        hxI.setColorAt(k, X.col(mix("#f8f6e8", HL[x2][4], smooth((e - 0.3) / 0.7))));
  }
  function allVis() { for (let i = 0; i < NM; i++) for (let j = 0; j < NM; j++) wellVis(i, j); for (let k = 0; k < 6; k++) hVis(k); U(wLiqI); U(depI);
      U(htI); U(aqI); U(hxI); }
  const cnt = (i) => { let n = 0, t = 0; for (let j = 0; j < NM; j++) if (j !== i && wp[ix(i, j)] >= 1) { t++; if (reacts(i, j)) n++; } return [n, t];
      };
  const obsW = (i, j) => { const p = wp[ix(i, j)]; if (p < 0) return "шалгаагүй"; if (p < 1) return "ажиглаж байна…";
      if (i === j) return "өөрчлөлтгүй (ижил металл — хяналт)";
    if (!reacts(i, j)) return "өөрчлөлтгүй"; return `${MT[j][0]}↓ ${MT[j][8]}${MT[j][6] ? "; уусмалын өнгө цайрав" : ""}${MT[i][6] ? `; уусмал ` +
        `${i === 4 ? "хөх" : "цайвар ногоон"} болов` : ""}`; };
  const obsH = (k) => { const p = hp[k], [a, b] = HP[k]; if (p < 0) return "шалгаагүй"; if (p < 1) return "сэгсэрч байна…";
      return hreacts(k) ? `гексан ${b === 1 ? "улбар шар — Br₂" : "нил ягаан — I₂"} үүссэн` : `гексан ${a === 0 ? "бараг өнгөгүй" : a === 1 ? "улбар " +
          "" +
      "шар" : "нил ягаан"} — ${HL[a][0]} өөрчлөгдөөгүй`; };
  function drawLad() {
    dirtyB = false;
    lad.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, "Таны цуваа", W / 2, 44, { f: F(36, 800), c: "#e2e8f0", a: "center" });
      txt(c, "ангижруулагчийн хүч ↓", W / 2, 90, { f: F(24, 700), c: "#4ade80", a: "center" });
      order.forEach((i, k) => { const y = 150 + k * 92, [n, t] = cnt(i); c.fillStyle = "#1e293b"; c.fillRect(40, y - 36, W - 80, 74);
        txt(c, `${k + 1}. ${MT[i][0]}`, 64, y, { f: F(36, 800), c: "#f8fafc" });
            txt(c, `${t ? `${n}/${t} урвал` : "—"}${volt[i] != null ? ` · ${sgn(volt[i], 2)} В` : ""}`, W - 60, y,
            { f: F(26, 700), c: "#fbbf24", a: "right" }); });
      const y0 = 150 + 6 * 92 + 10; txt(c, "Исэлдүүлэгч (галоген) хүч ↓", W / 2, y0, { f: F(24, 700), c: "#f87171", a: "center" });
      txt(c, hord.map((h) => HL[h][0]).join("  >  "), W / 2, y0 + 56, { f: F(40, 800), c: "#f8fafc", a: "center" });
    });
  }

  /* ---- үйлдэл ---- */
  function enq(i, j) { const k = ix(i, j); if (wp[k] < 0 && !queue.includes(k) && queue.length < NW) queue.push(k);
      else if (wp[k] >= 0) X.note(`${MT[i][0]} + ${MT[j][4]}: ${obsW(i, j)}`); }
  function enqH(k) { if (hp[k] < 0 && !hq.includes(k)) hq.push(k); }
  function stepDrop(dt) {
    if (!drp && queue.length) drp = { k: queue.shift(), t: 0 };
    if (drp) {
      const t = (drp.t += dt), i = Math.floor(drp.k / NM), j = drp.k % NM, x = WX(j), z = WZ(i); drop.visible = true;
      drop.position.set(x, 0.55 + 0.9 * (1 - smooth(t / 0.3)), z);
      if (t >= 0.32 && wp[drp.k] < 0) { wp[drp.k] = 0; X.drop([x, 0.5, z], 0.24, MT[j][6] || "#dbeafe"); X.step(0); }
      if (t >= 0.5) { drp = null; if (!queue.length) drop.visible = false; }
    }
    let ch = false;
    for (let k = 0; k < NW; k++) if (wp[k] >= 0 && wp[k] < 1) { const i = Math.floor(k / NM), j = k % NM;
        wp[k] = Math.min(1, wp[k] + dt * rate(i, j)); wellVis(i, j); ch = true;
      if (wp[k] >= 1) { dirtyUI = dirtyB = true; if (wp.filter((v, q) => v >= 1 && Math.floor(q / NM) !== q % NM).length >= 24) X.step(1);
          if (!queue.length && !drp) X.note(`${MT[i][0]} + ${MT[j][4]}: ${obsW(i, j)}`); } }
    if (!drp && hq.length) { const k = hq.shift(); hp[k] = 0; X.step(2); }
    for (let k = 0; k < 6; k++) if (hp[k] >= 0 && hp[k] < 1) { hp[k] = Math.min(1, hp[k] + dt / 1.4); hVis(k); ch = true;
        if (hp[k] >= 1) { dirtyUI = true; if (!hq.length) X.note(`${HL[HP[k][0]][0]} + ${HL[HP[k][1]][5]}: ${obsH(k)}`); } }
    if (ch) { U(wLiqI); U(depI); U(htI); U(aqI); U(hxI); }
  }
  function probeVis() {
    if (!prb) return; const [x, z] = PP(prb.i), e = smooth(Math.min(1, prb.t / 0.6));
    probe.position.set(lerp(prb.x0, x + 0.05, e), 0.03 + 0.5 * Math.sin(Math.PI * e), lerp(prb.z0, z + 0.05, e));
  }
  function setChart() {
    if (P.cv === "volt") { X.chartCfg({ x: "Металл", y: "U (Cu-тай), В" });
        X.bars(MT.map((m, i) => volt[i] != null ? [m[0], volt[i], m[3] === "#e5e7eb" ? "#94a3b8" : m[3]] : null).filter(Boolean)); }
    else { X.chartCfg({ x: "Металл", y: "Шилжүүлэх урвалын тоо" }); X.bars(MT.map((m, i) => { const [n, t] = cnt(i);
        return t ? [m[0], n, m[3] === "#e5e7eb" ? "#94a3b8" : m[3]] : null; }).filter(Boolean)); }
  }
  function summary() {
    const nW = wp.filter((v, q) => v >= 1 && Math.floor(q / NM) !== q % NM).length, nH = hp.filter((v) => v >= 1).length,
        nV = volt.filter((v, i) => v != null && i !== 4).length;
    let adj = 0; for (let k = 0; k < NM - 1; k++) if (MT[order[k]][2] < MT[order[k + 1]][2]) adj++;
    const hOk = HL[hord[0]][2] > HL[hord[1]][2] && HL[hord[1]][2] > HL[hord[2]][2],
        qOk = picks.filter((p, k) => p >= 0 && (p === 1) === (QP[QS[k]][1] - QP[QS[k]][2] > 0)).length;
    const g = grade("Цахилгаан химийн цувааны дүгнэлт", [
      [20 * Math.min(1, nW / 24), 20, `Шилжүүлэх урвалын матрицын ${nW}/30 нүдийг ажигласан (≥ 24)`], [nH * 10 / 6, 10, `Галогены сорил ${nH}/6`],
      [3 * nV, 15, `Cu-тай микро элементээр ${nV}/5 металлын хүчдэл хэмжсэн`],
          [5 * adj, 25, `Металлын цуваа: зэргэлдээ ${adj}/5 хос зөв эрэмбэлэгдсэн (${order.map((i) => MT[i][0]).join(" > ")})`],
      [hOk ? 10 : 0, 10, `Галогены исэлдүүлэх хүч: ${hord.map((h) => HL[h][0]).join(" > ")}`],
          [5 * qOk, 20, `E°-ээр аяндаа явагдах эсэхийг таамагласан: ${qOk}/4 зөв`]],
      `<p>Зөв цуваа: <b>Mg &gt; Zn &gt; Fe &gt; Sn &gt; Cu &gt; Ag</b> (ангижруулагч), галоген <b>Cl₂ &gt; Br₂ &gt; I₂</b> (исэлдүүлэгч). Идэвхтэй ` +
          `металл идэвх багатай металлын ионыг уусмалаас шахан гаргана: E°(исэлдүүлэгч) − E°(ангижруулагч) &gt; 0 бол урвал аяндаа явагдана. Микро ` +
          `элементийн хүчдэл оксидын хальс, туйлшралаас болж E°-ийн зөрүүнээс бага боловч эрэмбэ ижил.</p>`);
    X.result(g.html); X.step(5); return g.s;
  }

  /* ---- lab-ui ---- */
  function ui() {
    dirtyUI = false; const si = mi(), sj = ji();
    const th = MT.map((m) => `<th scope="col" style="font-size:11px;padding:1px">${m[4]}</th>`).join("");
    const rows = MT.map((m, i) => `<tr><th scope="row" style="padding:1px 4px;font-size:12px">${m[0]}</th>${MT.map((n, j) => {
      const p = wp[ix(i, j)], d = i === j, s = p < 0 ? "?" : p < 1 ? "…" : d ? "×" : reacts(i, j) ? "✓" : "—",
          bg = p < 1 ? "#fff" : d ? "#f1f5f9" : reacts(i, j) ? "#bbf7d0" : "#e2e8f0", sel = i === si && j === sj;
      return `<td style="padding:1px"><button type="button" class="lab-mini" data-w="${i},${j}" aria-label="${esc(`${m[1]} + ${n[5]}: ${obsW(i,
          j)}`)}" style="width:100%;min-height:28px;color:#0f172a;background:${bg};${sel ? "box-shadow:0 0 0 2px #f59e0b " +
          "inset;" : ""}">${s}</button></td>`; }).join("")}</tr>`).join("");
    const hb = HP.map(([a, b], k) => { const p = hp[k], s = p < 0 ? "?" : p < 1 ? "…" : hreacts(k) ? "✓" : "—";
      return `<button type="button" class="lab-mini" data-h="${k}" aria-label="${esc(`${HL[a][1]} + ${HL[b][5]}: ${obsH(k)}`)}" ` +
          `style="min-height:28px;color:#0f172a;background:${p >= 1 ? (hreacts(k) ? "#bbf7d0" : "#e2e8f0") : "#fff"}">${HL[a][0]} + ` +
          `${HL[b][0].replace("₂", "")}⁻ ${s}</button>`; }).join(" ");
    const ord = (lst, nm, key) => lst.map((v, k) => `<div style="display:flex;align-items:center;gap:4px;margin:2px 0"><span ` +
        `style="min-width:110px">${k + 1}. ${nm(v)}</span>` +
      `<button type="button" class="lab-mini" data-${key}="${k},-1" aria-label="${esc(nm(v))} дээш"${k ? "" : " disabled"}>↑</button><button ` +
          `type="button" class="lab-mini" data-${key}="${k},1" aria-label="${esc(nm(v))} доош"${k < lst.length - 1 ? "" : " " +
          "disabled"}>↓</button></div>`).join("");
    const qz = QS.map((q, k) => { const p = picks[k], ok = QP[q][1] - QP[q][2] > 0, done = p >= 0;
      return `<div style="margin-top:6px">${k + 1}. ${QP[q][0]} — аяндаа явагдах уу?<div ` +
          `style="display:flex;gap:4px;margin-top:3px;flex-wrap:wrap">${["Явагдахгүй", "Явагдана"].map((n, v) =>
        `<button type="button" class="lab-mini" data-z="${k},${v}" ` +
            `style="min-height:28px;color:#0f172a;background:${done && (v === 1) === ok ? "#bbf7d0" : done && v === p ? "#fecaca" : "#fff"}"${done ? ' ' +
            'aria-disabled="true"' : ""}>${n}</button>`).join("")}` +
        `${done ? `<span style="align-self:center">${(p === 1) === ok ? "✓" : "✗"} E°<sub>элем</sub> = ${sgn(QP[q][1] - QP[q][2],
            3)} В</span>` : ""}</div></div>`; }).join("");
    const box = uiKeep(X, `<div style="${UIS}"><b>Шилжүүлэх урвалын матриц</b> (мөр — металл, багана — уусмал; ✓ урвал явсан, — өөрчлөлтгүй)` +
      `<table style="border-collapse:collapse;width:100%;margin:4px 0;table-layout:fixed"><thead><tr><th ` +
          `style="width:14%"></th>${th}</tr></thead><tbody>${rows}</tbody></table>` +
      `<b>Галоген + галогенид (гексантай сэгсэрнэ)</b><div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${hb}</div>` +
      `<b>Металлын цуваа</b> (хүчтэй ангижруулагч дээр)${ord(order, (i) => `${MT[i][0]} — ${MT[i][1]}`,
          "o")}<b>Галогены цуваа</b> (хүчтэй исэлдүүлэгч дээр)${ord(hord, (h) => HL[h][0], "p")}` +
      `<div style="margin-top:6px"><b>E°-ээр таамаглах</b></div>${qz}</div>`, "data-w");
    box.onclick = (e) => {
      const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
      if (d.w) { const [i, j] = d.w.split(",").map(Number); if (!(i >= 0 && i < NM && j >= 0 && j < NM)) return; X.setParam("met", String(i));
          X.setParam("ion", String(j)); ringPos(); enq(i, j); dirtyUI = true; }
      else if (d.h) { const k = +d.h; if (k >= 0 && k < 6) enqH(k); }
      else if (d.o || d.p) { const L2 = d.o ? order : hord, [k, s] = (d.o || d.p).split(",").map(Number), q = k + s;
          if (q < 0 || q >= L2.length || !(k >= 0 && k < L2.length)) return;
        [L2[k], L2[q]] = [L2[q], L2[k]]; dirtyUI = dirtyB = true; X.step(4); }
      else if (d.z) { const [k, v] = d.z.split(",").map(Number); if (!QS[k] || picks[k] >= 0 || (v !== 0 && v !== 1)) return; picks[k] = v;
          dirtyUI = true; }
      else return;
      X.sync();
    };
  }
  const ringPos = () => ring.position.set(WX(ji()), 0.3, WZ(mi()));

  const g10 = gate(10), g4 = gate(4);
  return {
    title: "Цахилгаан химийн цуваа: шилжүүлэх урвал, галоген, микро элемент",
    goal: "Зургаан металлыг зургаан давсны уусмалтай <b>шилжүүлэх урвалын матрицаар</b> харьцуулж металлын идэвхийн <b>цахилгаан химийн цувааг</b> " +
        "байгуулах; галогены ус ба галогенидын сорилоор <b>исэлдүүлэгчийн хүч</b>-ийг эрэмбэлэх; металл бүрийг Cu-тай <b>микро элементэд</b> холбож " +
            "" +
        "хэмжсэн хүчдэлээр цувааг батлах; <b>E°-ээр</b> урвал аяндаа явагдах эсэхийг таамаглах.",
    kit: ["Шаазан дусал хавтан 6 × 6, зүлгэсэн металлын хэсэг: Mg, Zn, Fe, Sn, Cu, Ag",
        "Дуслын лонх 0.1 М: Mg(NO₃)₂, Zn(NO₃)₂, FeSO₄, SnCl₂, Cu(NO₃)₂, AgNO₃", "Хлорын ус, бромын ус, иодын ус; KCl, KBr, KI; гексан; сорьц 6",
      "Шүүлтүүр цаас (KNO₃-аар норгосон), вольтметр", "Микро элементийн хүчдэл (оксидын хальс, туйлшрал) — сургалтын утга"],
    theory: "<p><b>Шилжүүлэх урвал:</b> идэвхтэй металл идэвх багатай металлын ионыг ангижруулж уусмалаас шахан гаргана: Zn + Cu²⁺ → Zn²⁺ + Cu↓. " +
        "Металл бүрийн «урвалд орсон» тоогоор эрэмбэлбэл <b>Mg &gt; Zn &gt; Fe &gt; Sn &gt; Cu &gt; Ag</b> — ангижруулагчийн хүч буурах, ионых нь " +
        "исэлдүүлэгчийн хүч өсөх дараалал.</p>" +
      "<p><b>Галоген:</b> Cl₂ + 2Br⁻ → 2Cl⁻ + Br₂ (гександ улбар шар), Cl₂ ба Br₂ нь I⁻-ийг I₂ (гександ нил ягаан) болгож исэлдүүлнэ; эсрэг чиглэлд " +
          "" +
          "урвал явахгүй → <b>Cl₂ &gt; Br₂ &gt; I₂</b> (E° = 1.36, 1.09, 0.54 В).</p>" +
      "<p><b>Урвал аяндаа явагдах нөхцөл:</b> E°<sub>элем</sub> = E°(исэлдүүлэгчийн хос) − E°(ангижруулагчийн хос) &gt; 0, ΔG° = −nFE° &lt; 0. Cu-тай " +
          "" +
          "микро элементийн хүчдэл U ≈ E°(Cu²⁺/Cu) − E°(Mⁿ⁺/M); Mg, Fe-ийн оксидын хальс хүчдэлийг бууруулдаг ч эрэмбэ хадгалагдана.</p>",
    safety: "AgNO₃ арьсыг харлуулна, нүдэнд аюултай; хлорын ба бромын ус хортой уур ялгаруулна — <b>татах шүүгээнд</b>, хамгаалах шил, бээлийтэй. " +
        "Гексан шатамхай, ил галгүй. Mg-ийн хэсгийг гал, хүчлээс хол. Хүнд металлын (Ag, Sn, Cu) хаягдлыг тусгай саванд цуглуулна.",
    steps: ["Дусал хавтанд металлын хэсэг бүр дээр давсны уусмал дусааж ажиглана", "≥ 24 нүдийг шалгаж металл бүрийн урвалын тоог тоолно",
        "Галогены ус ба галогенидын 6 сорилыг гексантай сэгсэрч өнгөөр таньна",
      "Металл бүрийг Cu-тай шүүлтүүр цаасан элементэд холбож хүчдэл хэмжинэ", "Металлын ба галогены цувааг ↑↓ товчоор эрэмбэлнэ",
          "E°-ээр урвал аяндаа явагдах эсэхийг таамаглаж дүгнэнэ"],
    params: [{ k: "met", n: "Металл (мөр)", opts: MT.map((m, i) => [String(i), `${m[1]} (${m[0]})`]), v: "1" },
        { k: "ion", n: "Уусмал (багана)", opts: MT.map((m, i) => [String(i), `${m[5]} — ${m[4]}`]), v: "4" },
      { k: "cv", n: "График", opts: [["cnt", "Металл бүрийн урвалын тоо"], ["volt", "Cu-тай микро элементийн хүчдэл"]], v: "cnt" }],
    actions: [{ k: "drop", n: "Дусаах (сонгосон нүд)", icon: "drop", pri: true }, { k: "row", n: "Металлыг 6 уусмалд", icon: "flask" },
        { k: "hal", n: "Галогены 6 сорил", icon: "shuffle" },
      { k: "volt", n: "Cu-тай хүчдэл хэмжих", icon: "zap" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Металл", y: "Шилжүүлэх урвалын тоо", type: "line", series: [{ n: "" }] },
    cols: ["Металл", "Cu-тай U, В", "Урвалын тоо", "E° (лавлах), В"],
    view: { pos: [0.2, 10.8, 12.6], target: [0.2, 0.4, -0.2] },
    reset() { seed = newSeed(); wp.fill(-1); hp.fill(-1); volt.fill(null); queue = []; hq = []; drp = prb = null; drop.visible = false; initSeeded();
        allVis(); ringPos(); dirtyUI = dirtyB = true; X.clearRows(); X.result(null); setChart(); },
    onParam(k) { if (k === "met" || k === "ion") { ringPos(); dirtyUI = true; } if (k === "cv") setChart(); },
    onAction(k) {
      const i = mi();
      if (k === "drop") enq(i, ji());
      else if (k === "row") for (let j = 0; j < NM; j++) enq(i, j);
      else if (k === "hal") for (let q = 0; q < 6; q++) enqH(q);
      else if (k === "volt") {
        if (i === 4) return X.note("Cu — харьцуулах электрод (U = 0)", true); if (prb) return;
        prb = { i, t: 0, x0: probe.position.x, z0: probe.position.z };
      } else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); stepDrop(dt);
      if (prb) { prb.t += dt; probeVis(); if (prb.t >= 0.8) { const i = prb.i; volt[i] = vMeas(i); prb = null;
          X.row([`${MT[i][0]} | Cu`, sgn(volt[i], 3), `${cnt(i)[0]}/${cnt(i)[1]}`, sgn(MT[i][2], 3)]); X.step(3); dirtyUI = dirtyB = true;
          setChart(); } }
      ring.scale.setScalar(1 + 0.08 * Math.sin(performance.now() / 260));
      if (g10(dt)) { if (dirtyUI) { ui(); if (P.cv === "cnt") setChart(); } const i = mi(), s = volt[i] != null ? `${sgn(volt[i], 3)} В` : "— В";
          if (s !== scrS) { scrS = s; vm.scr.set([s, `Cu (+) | ${MT[i][0]} (−)`]); } }
      if (dirtyB && g4(dt)) drawLad();
    },
    read() {
      const i = mi(), j = ji(), [n, t] = cnt(i);
      return [["Сонгосон нүд", `${MT[i][0]} + ${MT[j][4]}`], ["Ажиглалт", obsW(i, j)],
          ["Матриц", `${wp.filter((v, q) => v >= 1 && Math.floor(q / NM) !== q % NM).length}/30`],
        [`${MT[i][0]}: урвал`, t ? `${n}/${t}` : "—"], ["U (Cu-тай)", volt[i] != null ? sgn(volt[i], 3) : "—", volt[i] != null ? "В" : ""],
            ["Галоген", `${hp.filter((v) => v >= 1).length}/6`]];
    },
    busy: () => !!(queue.length || hq.length || drp || prb || wp.some((v) => v >= 0 && v < 1) || hp.some((v) => v >= 0 && v < 1)),
    snap: () => ({ sd: seed, w: wp.map((v) => +v.toFixed(3)), h: hp.map((v) => +v.toFixed(3)), v: volt.slice(), o: order.slice(), ho: hord.slice(),
        z: picks.slice(), q: queue.slice(), hq: hq.slice(), d: drp ? [drp.k, +drp.t.toFixed(3)] : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); initSeeded();
      const pr = (v) => { v = +v; return Number.isFinite(v) && v >= 0 ? Math.min(1, v) : -1; };
      wp = Array.from({ length: NW }, (_, k) => pr(arr(s.w, NW)[k])); hp = Array.from({ length: 6 }, (_, k) => pr(arr(s.h, 6)[k]));
      volt = Array.from({ length: NM }, (_, i) => arr(s.v, NM)[i] == null || i === 4 ? null : vMeas(i));
      const perm = (a, n) => { const v = arr(a, n).map((x) => int(x, 0, n - 1, 0)); return new Set(v).size === n ? v : null; };
      order = perm(s.o, NM) || order; hord = perm(s.ho, 3) || hord; picks = [0, 1, 2, 3].map((k) => int(arr(s.z, 4)[k], -1, 1, -1));
      queue = arr(s.q, NW).map((k) => int(k, 0, NW - 1, 0)).filter((k, n, a) => wp[k] < 0 && a.indexOf(k) === n);
          hq = arr(s.hq, 6).map((k) => int(k, 0, 5, 0)).filter((k, n, a) => hp[k] < 0 && a.indexOf(k) === n);
      drp = Array.isArray(s.d) ? { k: int(s.d[0], 0, NW - 1, 0), t: num(s.d[1], 0, 0.5, 0) } : null; drop.visible = !!drp; prb = null;
      allVis(); ringPos(); dirtyUI = dirtyB = true; scrS = ""; setChart();
    },
    dispose() { X.ui(""); },
  };
};

/* ======================= redox — исэлдэлтийн зэрэг, хагас урвал, электрон-ионы тэгшитгэл, электрон тоологч ======================= */
M.redox = (X) => {
  const P = X.p, NA = 6.022e23, NQ = 8;
  // [томьёо, элемент, исэлдэлтийн зэрэг]
  const OXQ = [["KMnO₄", "Mn", 7], ["MnO₂", "Mn", 4], ["K₂Cr₂O₇", "Cr", 6], ["H₂O₂", "O", -1], ["NH₃", "N", -3], ["HNO₃", "N", 5], ["NO₂", "N", 4],
      ["H₂SO₄", "S", 6],
    ["H₂S", "S", -2], ["Na₂S₂O₃", "S", 2], ["Fe₂O₃", "Fe", 3], ["CH₄", "C", -4], ["C₂O₄²⁻", "C", 3], ["KClO₃", "Cl", 5], ["NaH", "H", -1],
        ["SO₃²⁻", "S", 4], ["N₂H₄", "N", -2], ["OF₂", "O", 2], ["Cl₂", "Cl", 0]];
  // ox → red: ангижрах хагас урвал (O — исэлдүүлэгч дэх O, qL/qR — цэнэг); oh: [ангижруулагч, бүтээгдэхүүн, цэнэг зүүн, цэнэг баруун]
  // ept — титрантын 1 моль дахь электрон; CAP — эквивалент цэг хүртэлх дусал; cols: [эхний, бүтээгдэхүүн, илүүдэл титрант]; pc: бөөмсийн өнгө [ангиж., бүтээгд., исэлд., ангижирсан]
  const RXN = {
    mnfe: { n: "MnO₄⁻ + Fe²⁺ (хүчиллэг)", ox: "MnO₄⁻", red: "Mn²⁺", O: 4, qL: -1, qR: 2, oh: ["Fe²⁺", "Fe³⁺", 2, 3], kr: 1, ko: 5,
        tot: "MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O",
      tit: "KMnO₄ 0.02 М", an: "FeSO₄ 0.02 М + H₂SO₄", ept: 5, cols: ["#c4e3a8", "#efd98a", "#c026d3"],
          pc: ["#86c46b", "#e0a73a", "#7e22ce", "#f9a8d4"] },
    cri: { n: "Cr₂O₇²⁻ + I⁻ (хүчиллэг)", ox: "Cr₂O₇²⁻", red: "2Cr³⁺", O: 7, qL: -2, qR: 6, oh: ["2I⁻", "I₂", -2, 0], kr: 1, ko: 3,
        tot: "Cr₂O₇²⁻ + 6I⁻ + 14H⁺ → 2Cr³⁺ + 3I₂ + 7H₂O",
      tit: "K₂Cr₂O₇ 0.02 М", an: "KI 0.024 М + H₂SO₄", ept: 6, cols: ["#eef3f8", "#8a4a12", "#5f7d3a"],
          pc: ["#cbd5e1", "#7c2d12", "#f97316", "#16a34a"] },
    mnox: { n: "MnO₄⁻ + C₂O₄²⁻ (хүчиллэг, 60 °C)", ox: "MnO₄⁻", red: "Mn²⁺", O: 4, qL: -1, qR: 2, oh: ["C₂O₄²⁻", "2CO₂", -2, 0], kr: 2, ko: 5,
        tot: "2MnO₄⁻ + 5C₂O₄²⁻ + 16H⁺ → 2Mn²⁺ + 10CO₂ + 8H₂O",
      tit: "KMnO₄ 0.02 М", an: "Na₂C₂O₄ 0.01 М + H₂SO₄", ept: 5, cols: ["#eef3f8", "#f1f5f9", "#c026d3"],
          pc: ["#94a3b8", "#e2e8f0", "#7e22ce", "#f9a8d4"] },
    cuag: { n: "Cu + Ag⁺", ox: "Ag⁺", red: "Ag", O: 0, qL: 1, qR: 0, oh: ["Cu", "Cu²⁺", 0, 2], kr: 2, ko: 1, tot: "Cu + 2Ag⁺ → Cu²⁺ + 2Ag",
      tit: "Cu утас", an: "AgNO₃ 0.1 М", ept: 1, cols: ["#eef3f8", "#4f97e8", "#4f97e8"], pc: ["#b87333", "#3b82f6", "#e5e7eb", "#6b7280"] } };
  const RK = Object.keys(RXN), rx = () => oneOf(P.rx, RK, "mnfe"), R = () => RXN[rx()], CAP = 100, NDR = 1e-6; // 1 дусал = 0.05 мл × 0.02 М
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const gv = () => ({ w: int(P.w, 0, 10, 0), h: int(P.h, 0, 16, 0), er: int(P.er, 0, 8, 0), eo: int(P.eo, 0, 4, 0), kr: int(P.kr, 1, 6, 1),
      ko: int(P.ko, 1, 6, 1) });
  function chk() {
    const r = R(), v = gv(), okO = v.w === r.O, okH = v.h === 2 * v.w, okQ = r.qL + v.h - v.er === r.qR, okE = r.oh[3] - r.oh[2] === v.eo && v.eo > 0;
    const okM = okQ && okE && v.kr * v.er === v.ko * v.eo, okMin = gcd(v.kr, v.ko) === 1;
        return { v, okO, okH, okQ, okE, okM, okMin, all: okO && okH && okQ && okE && okM && okMin };
  }
  const term = (k, sp) => k <= 0 ? null : (k === 1 ? "" : k) + sp;
  const redEq = (v) => `${[R().ox, term(v.h, "H⁺"), term(v.er, "e⁻")].filter(Boolean).join(" + ")} → ${[R().red,
      term(v.w, "H₂O")].filter(Boolean).join(" + ")}`;
  const oxEq = (v) => `${R().oh[0]} → ${[R().oh[1], term(v.eo, "e⁻")].filter(Boolean).join(" + ")}`;
  let seed = newSeed(), QI = [], qp = [], solved = {}, dm = {}, nd = 0, pend = 0, ti = 0, on = false, acc = 0, dirtyB = true, dirtyUI = true,
      scrS = "", eAcc = 0;
  const CC = {}, cc = (h) => CC[h] || (CC[h] = X.col(h)), TMAX = 60, DR = [[0, -1], [0, -1], [0, -1], [0, -1]]; // DR: унаж буй дусал [y, v]
  function mkQ() { const r = rng((seed ^ 0x68E31DA4) >>> 0); QI = shuffle(OXQ.map((_, k) => k), r).slice(0, NQ); }

  /* ---- демо урвалын загвар ---- */
  const xiD = () => rx() === "cuag" ? 1 - Math.exp(-ti / 10) : Math.min(1, (nd - pend) / CAP);          // эквивалентийн хэсэг
  const exc = () => rx() === "cuag" ? 0 : Math.max(0, nd - pend - CAP) + (rx() === "mnox" ? pend : 0); // өнгө өгөх урвалд ороогүй титрант (дусал)
  const eMol = () => rx() === "cuag" ? 2.5e-3 * xiD() : Math.min(nd - pend, CAP) * NDR * R().ept;
  const solCol = () => { const r = R(), x = xiD(), e = exc(); let c = mix(r.cols[0], r.cols[1],
      rx() === "cri" ? Math.pow(x, 0.6) : x * (rx() === "cuag" ? 0.8 : 1));
    if (rx() === "cri" && nd - pend > CAP) c = mix(c, "#9a6b2f", Math.min(1, (nd - CAP) / 40));
        else if (e > 0) c = mix(c, r.cols[2], Math.min(0.85, e / (rx() === "mnox" ? 3 : 6))); return c; };

  /* ---- 3D ---- */
  const BX = -3.0, BZ = 0.5, hp = X.hotplate(); X.add(hp.g, BX, 0, BZ); X.tag(hp.g, "Соронзон хутгагч, халаагч");
  const bk = X.vessel("beaker", { r: 0.62, h: 1.35, level: 0.45, op: 0.5 }); X.add(bk.g, BX, hp.topY, BZ); X.tag(bk.g, "Урвалын аяга");
  const sbar = new T.Group(), sb0 = X.cyl(0.04, 0.04, 0.36, "#ffffff", { r: 0.3 }); sb0.rotation.z = Math.PI / 2; sb0.position.x = 0.18;
      sbar.add(sb0); X.add(sbar, BX, hp.topY + 0.1, BZ);
  const pip = new T.Group(); pip.add(X.cyl(0.035, 0.02, 1.0, own(X, "#cbd5e1", { op: 0.8, r: 0.15 }))); const pb = X.sphere(0.1, "#b91c1c");
      pb.position.y = 1.05; pip.add(pb); X.add(pip, BX, 2.35, BZ); X.tag(pip, "Дуслын пипетка (титрант)");
  const dropI = imesh(X, new T.SphereGeometry(0.045, 10, 8), own(X, "#7e22ce", { r: 0.2, op: 0.85 }), 4);
  const wire = new T.Group(); wire.add(new T.Mesh(new T.TorusKnotGeometry(0.2, 0.025, 80, 6, 2, 7), own(X, "#b87333", { m: 0.85, r: 0.3 })));
      const ws = X.cyl(0.02, 0.02, 1.4, own(X, "#b87333", { m: 0.85, r: 0.3 })); ws.position.y = 0.15; wire.add(ws);
  X.add(wire, BX, 2.3, BZ); X.tag(wire, "Зэс утас (ороомог)");
  const agI = imesh(X, (() => { const g = new T.BoxGeometry(0.014, 0.1, 0.014); g.translate(0, 0.05, 0); return g; })(),
      own(X, "#d1d5db", { m: 0.9, r: 0.25 }), 36, wire); const ar = rng(11), AGP = Array.from({ length: 36 }, () => [ar() * TAU, ar() * TAU, ar()]);
  X.tag(agI, "Мөнгөний талст (Ag) — «мөнгөн мод»");
  X.add(X.bottle({ label: "KMnO₄", color: "#4c1d95", h: 0.9, r: 0.26 }), -4.6, 0, -1.6);
      X.add(X.bottle({ label: "K₂Cr₂O₇", color: "#c2410c", h: 0.9, r: 0.26 }), -3.95, 0, -1.75);
  X.add(X.bottle({ label: "AgNO₃", color: "#78350f", h: 0.9, r: 0.26 }), -2.1, 0, -1.75);
      X.add(X.bottle({ label: "H₂SO₄", color: "#0e7490", h: 0.9, r: 0.26 }), -1.45, 0, -1.6);
  const MBX = [0.3, 2.15, -0.9], mbox = new T.Group(); mbox.position.set(...MBX); X.g.add(mbox);
  mbox.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.4, 1.5, 1.0)), new T.LineBasicMaterial({ color: X.col("#475569") })));
  X.add(X.cyl(0.05, 0.08, 1.4, "#94a3b8", { m: 0.5 }), MBX[0], 0, MBX[2]); X.label("Бичил түвшин: электрон шилжилт", [MBX[0], MBX[1] + 1.0, MBX[2]]);
  const redI = imesh(X, new T.SphereGeometry(0.1, 14, 10), own(X, "#ffffff", { r: 0.35 }), 8, mbox),
      oxI = imesh(X, new T.SphereGeometry(0.12, 14, 10), own(X, "#ffffff", { r: 0.35 }), 8, mbox);
  const elI = imesh(X, new T.SphereGeometry(0.04, 8, 6), glow(X, "#facc15"), 16, mbox), EL = Array.from({ length: 16 }, () => [-1, 0, 0]);
  const PR = (k) => [-0.75 + (k % 2) * 0.3, -0.45 + Math.floor(k / 2) * 0.3, (k % 3 - 1) * 0.2],
      PO = (k) => [0.75 - (k % 2) * 0.3, -0.45 + Math.floor(k / 2) * 0.3, ((k + 1) % 3 - 1) * 0.2];
  for (let k = 0; k < 8; k++) { put(redI, k, ...PR(k)); put(oxI, k, ...PO(k)); } U(redI); U(oxI);
      X.tag(redI, "Зүүн — ангижруулагч (электрон өгнө), баруун — исэлдүүлэгч (электрон авна)");
  const ec = X.device({ w: 2.3, h: 1.2, d: 0.9, label: "Электрон тоологч", screen: { w: 1.9, h: 0.55, y: 0.82, px: 384 } });
      X.add(ec.g, -0.3, 0, 2.1); X.tag(ec.g, "Электрон тоологч: n(e⁻) ба тоо");
  const bd = board(X, 4.0, 2.6, 0.35, { px: 1024 }); X.add(bd.g, 3.6, 0, -0.9, -0.32);
      X.tag(bd.scr.mesh, "Исэлдэлтийн зэрэг ба электрон-ионы тэгшитгэл");

  function vis(dt) {
    const r = R(), cu = rx() === "cuag", x = xiD();
    bk.setColor(solCol(), cu ? 0.5 : 0.62); bk.setLevel(0.45 + Math.min(0.1, nd * 0.0004)); pip.visible = !cu; wire.visible = cu;
    hp.set(rx() === "mnox" ? 0.45 : 0); sbar.rotation.y += (dt || 0) * 12; const ly = hp.topY + bk.y;
    for (let k = 0; k < 4; k++) { const d = DR[k]; if (d[1] < 0) { hide(dropI, k); continue; } d[1] += 30 * (dt || 0); d[0] -= d[1] * (dt || 0);
      if (d[0] <= ly) { d[1] = -1; hide(dropI, k); } else put(dropI, k, BX, d[0], BZ, 1, 1.35, 1); } U(dropI);
    if (cu) { const tgt = on ? hp.topY + 0.32 : 2.3; wire.position.y += (tgt - wire.position.y) * Math.min(1, (dt || 1) * 4);
      const ng = Math.round(36 * x); for (let k = 0; k < 36; k++) { if (k >= ng) { hide(agI, k); continue; } const q = AGP[k],
          s = 0.5 + 1.2 * Math.min(1, x * 1.3 - q[2] * 0.3);
        put(agI, k, Math.cos(q[0]) * 0.22, -0.02 + Math.sin(q[1]) * 0.05, Math.sin(q[0]) * 0.22, 1, Math.max(0.1, s), 1, Math.sin(q[1]) * 1.2, 0,
            Math.cos(q[0]) * 1.2); } U(agI); }
    const nr = Math.round(8 * Math.min(1, x)); for (let k = 0; k < 8; k++) { redI.setColorAt(k, cc(k < nr ? r.pc[1] : r.pc[0]));
        oxI.setColorAt(k, cc(k < nr ? r.pc[3] : r.pc[2])); } U(redI); U(oxI);
    // электрон: шилжсэн n(e⁻)-ийн өсөлтөөр (eAcc — tick-д нэмэгдэнэ) бөмбөлөг ниснэ
    let free = EL.findIndex((e) => e[0] < 0);
    while (eAcc >= 1 && free >= 0) { eAcc -= 1; EL[free] = [0, free % 8, (free * 3 + 1) % 8]; free = EL.findIndex((e) => e[0] < 0);
        } eAcc = Math.min(eAcc, 6);
    for (let k = 0; k < 16; k++) { const e = EL[k]; if (e[0] < 0) { hide(elI, k); continue; } e[0] += (dt || 0) * 1.4;
        if (e[0] >= 1) { e[0] = -1; hide(elI, k); continue; }
      const a = PR(e[1]), b = PO(e[2]), s = e[0]; put(elI, k, lerp(a[0], b[0], s), lerp(a[1], b[1], s) + Math.sin(Math.PI * s) * 0.35,
          lerp(a[2], b[2], s)); }
    U(elI);
  }
  function drawB() {
    dirtyB = false; const c0 = chk(), v = c0.v, q = QI.findIndex((_, k) => qp[k] == null), r = R();
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const ck = (b) => b ? "✓" : "✗", kc = (b) => b ? "#4ade80" : "#f87171";
      txt(c, "Исэлдэлтийн зэрэг", 32, 40, { f: F(30, 800), c: "#93c5fd" });
      if (q >= 0) { const o = OXQ[QI[q]]; txt(c, o[0], 32, 110, { f: F(64, 800), c: "#f8fafc" });
          txt(c, `${o[1]}-ийн исэлдэлтийн зэрэг = ?`, 360, 110, { f: F(32, 700), c: "#fde68a" }); }
      else txt(c, "Бүх асуултад хариулсан", 32, 110, { f: F(40, 800), c: "#4ade80" });
      txt(c, QI.map((i, k) => qp[k] == null ? null : `${OXQ[i][0]}: ${OXQ[i][1]} ` +
          `${sgn(OXQ[i][2], 0)}${qp[k] === OXQ[i][2] ? "✓" : "✗"}`).filter(Boolean).slice(-4).join("   "), 32, 170, { f: F(22, 700), c: "#cbd5e1" });
      line(c, 24, 200, W - 24, 200, "#334155", 2);
      txt(c, `Электрон-ионы арга: ${r.n}`, 32, 240, { f: F(30, 800), c: "#93c5fd" });
      txt(c, `Ангижрах:  ${redEq(v)}`, 32, 300, { f: F(34, 800), c: "#f8fafc" });
          txt(c, `O ${ck(c0.okO)}  H ${ck(c0.okH)}  цэнэг ${ck(c0.okQ)}`, W - 32, 345,
          { f: F(26, 800), c: kc(c0.okO && c0.okH && c0.okQ), a: "right" });
      txt(c, `Исэлдэх:   ${oxEq(v)}`, 32, 395, { f: F(34, 800), c: "#f8fafc" });
          txt(c, `цэнэг ${ck(c0.okE)}`, W - 32, 440, { f: F(26, 800), c: kc(c0.okE), a: "right" });
      txt(c, `×${v.kr} / ×${v.ko}:  авсан e⁻ ${v.kr * v.er} — алдсан e⁻ ${v.ko * v.eo}  ${ck(c0.okM)}${c0.okM && !c0.okMin ? " (хамгийн бага " +
          "биш)" : ""}`, 32, 490, { f: F(28, 800), c: kc(c0.okM && c0.okMin) });
      txt(c, c0.all ? r.tot : "Нийлбэр тэгшитгэл — бүх шалгуур ✓ болоход гарна", 32, 560,
          { f: F(c0.all ? 34 : 24, 800), c: c0.all ? "#4ade80" : "#64748b" });
      txt(c, `Тэгшитгэсэн: ${RK.filter((k) => solved[k]).map((k) => RXN[k].n.split(" (")[0]).join(", ") || "—"}`, 32, H - 30,
          { f: F(22, 700), c: "#94a3b8" });
    });
  }

  /* ---- үйлдэл ---- */
  function fresh() { nd = 0; pend = 0; ti = 0; on = false; acc = 0; eAcc = 0; EL.forEach((e) => { e[0] = -1; }); DR.forEach((d) => { d[1] = -1; });
      wire.position.y = 2.3; X.act("go", { n: rx() === "cuag" ? "Cu утсыг дүрэх" : "Дусаах (тасралтгүй)", on: false });
      X.act("d1", { disabled: rx() === "cuag" }); }
  function addDrop() {
    if (nd >= 160) { on = false; X.act("go", { on: false }); return X.note("Аяга дүүрэх дөхлөө — «Шинэ уусмал»", true); }
    nd++; if (rx() === "mnox") pend++; X.step(1); const f = DR.findIndex((d) => d[1] < 0); if (f >= 0) DR[f] = [2.3, 0];
    dropI.material.color.copy(cc(rx() === "cri" ? "#ea580c" : "#7e22ce"));
  }
  function solve() {
    const c0 = chk(); X.step(3);
    if (!c0.all) return X.note(`${c0.okO ? "" : "O тэнцээгүй (H₂O). "}${c0.okH ? "" : "H тэнцээгүй (H⁺). "}${c0.okQ ? "" : "Ангижрах хагас урвалын " +
        "цэнэг (e⁻). "}${c0.okE ? "" : "Исэлдэх хагас урвалын e⁻. "}${c0.okM ? (c0.okMin ? "" : "Үржвэрийг хамгийн бага бүхэл тоо болго.") : "Алдсан " +
            "≠ " +
        "авсан электрон."}`, true);
    if (!solved[rx()]) { solved[rx()] = true; X.row([R().n, redEq(c0.v), oxEq(c0.v), `×${c0.v.kr} / ×${c0.v.ko}`, c0.v.kr * c0.v.er, R().tot]); }
    X.step(4); X.note("✓ Тэгшитгэл зөв: " + R().tot); if (RK.every((k) => solved[k])) X.step(5); dirtyB = true;
  }
  function summary() {
    const ans = qp.filter((v) => v != null).length, ok = QI.filter((i, k) => qp[k] === OXQ[i][2]).length, ns = RK.filter((k) => solved[k]).length;
    const g = grade("Исэлдэн ангижрах урвалын дүгнэлт", [
      [30 * Math.min(1, ok / 6), 30, `Исэлдэлтийн зэрэг: ${ok}/${ans} зөв (≥ 6 зөв)`],
          [10 * ns, 40, `Электрон-ионы аргаар тэгшитгэсэн урвал: ${ns}/4`],
      [dm.mnfe ? 10 : 0, 10, "KMnO₄ + Fe²⁺: Fe²⁺ дуусаж ягаан өнгө тогтсон"],
          [dm.cuag ? 10 : 0, 10, "Cu + Ag⁺: мөнгөн талст ургаж уусмал хөхөрсөн (≥ 90 %)"],
      [dm.cri || dm.mnox ? 10 : 0, 10, "Cr₂O₇²⁻ + I⁻ эсвэл MnO₄⁻ + C₂O₄²⁻ урвалыг эквивалент цэг хүртэл явуулсан"]],
      "<p>Исэлдүүлэгч электрон <b>авч</b> ангижирна (исэлдэлтийн зэрэг буурна), ангижруулагч электрон <b>өгч</b> исэлдэнэ. Электрон-ионы арга: (1) " +
          "гол элементийг тэнцүүлэх, (2) O-г H₂O-оор, (3) H-ийг H⁺-ээр (хүчиллэг орчин), (4) цэнэгийг e⁻-ээр, (5) алдсан = авсан электрон болтол " +
              "хагас " +
          "урвалуудыг үржүүлж нэмнэ. Электрон тоологч: n(e⁻) = 5·n(MnO₄⁻) = n(Fe²⁺), тоо = n·N<sub>A</sub>.</p>");
    X.result(g.html); X.step(5); return g.s;
  }

  /* ---- lab-ui ---- */
  function ui() {
    dirtyUI = false; const q = QI.findIndex((_, k) => qp[k] == null), c0 = chk(), v = c0.v, r = R(), mk = (b) => b ? "✓" : "✗";
    const qb = q >= 0 ? `<div>${q + 1}/${NQ}. <b style="font-size:16px">${OXQ[QI[q]][0]}</b> — ${OXQ[QI[q]][1]}-ийн исэлдэлтийн зэрэг:</div><div ` +
        `style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">${
      [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" class="lab-mini" data-x="${n}" ` +
          `style="min-width:38px;min-height:30px;color:#0f172a">${sgn(n, 0)}</button>`).join("")}</div>` : "<div>✓ Бүх асуултад хариулсан.</div>";
    const hist = QI.map((i, k) => qp[k] == null ? "" : `<span style="white-space:nowrap;margin-right:8px">${OXQ[i][0]}: ${OXQ[i][1]} ${sgn(OXQ[i][2],
        0)} ${qp[k] === OXQ[i][2] ? "✓" : `✗ (та ${sgn(qp[k], 0)})`}</span>`).join("");
    uiKeep(X, `<div style="${UIS}"><b>Исэлдэлтийн зэрэг</b>${qb}<div style="font-size:12px">${hist}</div>` +
      `<div style="margin-top:8px"><b>Тэнцвэрийн шалгалт</b> — ${esc(r.n)}</div><div>O: зүүн ${r.O} | баруун ${v.w} ${mk(c0.okO)} · H: зүүн ${v.h} | ` +
          `` +
          `баруун ${2 * v.w} ${mk(c0.okH)}</div>` +
      `<div>Цэнэг (ангижрах): зүүн ${sgn(r.qL + v.h - v.er, 0)} | баруун ${sgn(r.qR, 0)} ${mk(c0.okQ)} · исэлдэх: ${sgn(r.oh[2],
          0)} | ${sgn(r.oh[3] - v.eo, 0)} ${mk(c0.okE)}</div>` +
      `<div>Электрон: авсан ${v.kr}·${v.er} = ${v.kr * v.er}, алдсан ${v.ko}·${v.eo} = ${v.ko * v.eo} ${mk(c0.okM && c0.okMin)}</div></div>`,
          "data-x").onclick = (e) => {
      const b = e.target.closest("button[data-x]"); if (!b) return; const n = int(b.dataset.x, -4, 7, 0), k = QI.findIndex((_, j) => qp[j] == null);
          if (k < 0) return;
      qp[k] = n; X.note(n === OXQ[QI[k]][2] ? `✓ ${OXQ[QI[k]][0]}: ${OXQ[QI[k]][1]} ${sgn(n, 0)}` : `✗ ${OXQ[QI[k]][0]}: зөв нь ${sgn(OXQ[QI[k]][2],
          0)}`, n !== OXQ[QI[k]][2]);
      if (qp.filter((x) => x != null).length >= 6) X.step(0); dirtyUI = dirtyB = true; X.sync();
    };
  }

  const g10 = gate(10), g4 = gate(4);
  const par = (k, n, max, v, min = 0) => ({ k, n, min, max, step: 1, v });
  return {
    title: "Исэлдэн ангижрах урвал: исэлдэлтийн зэрэг, хагас урвал, электрон тоологч",
    goal: "Томьёон дахь элементийн <b>исэлдэлтийн зэргийг</b> тогтоох; <b>KMnO₄ + Fe²⁺</b>, <b>Cr₂O₇²⁻ + I⁻</b>, <b>MnO₄⁻ + C₂O₄²⁻</b>, <b>Cu + " +
        "Ag⁺</b> урвалын өнгөний өөрчлөлтийг ажиглаж <b>электрон тоологчоор</b> шилжсэн электроныг тоолох; <b>электрон-ионы аргаар</b> хагас " +
        "урвалуудыг (H₂O, H⁺, e⁻) тэнцүүлж, алдсан = авсан электрон болох үржвэрийг олж нийлбэр тэгшитгэл гаргах.",
    kit: ["Соронзон хутгагч-халаагч, 100 мл аяга, дуслын пипетка (1 дусал ≈ 0.05 мл)", "KMnO₄ 0.02 М, K₂Cr₂O₇ 0.02 М, H₂SO₄ 1 М",
        "FeSO₄ 0.02 М, KI 0.024 М, Na₂C₂O₄ 0.01 М — тус бүр 25 мл", "Зэс утас (ороомог), AgNO₃ 0.1 М — 25 мл",
        "Электрон тоологч: n(e⁻) = титрантын моль × шилжих электрон (сургалтын багаж)"],
    theory: "<p><b>Исэлдэлтийн зэрэг:</b> энгийн бодист 0; нэгдэлд O ихэвчлэн −2 (H₂O₂-т −1, OF₂-т +2), H +1 (металлын гидридэд −1), шүлтийн металл " +
        "" +
        "+1; нийлбэр = бөөмийн цэнэг. KMnO₄: 1 + x + 4(−2) = 0 → Mn +7.</p>" +
      "<p><b>Хагас урвал:</b> исэлдэх (электрон алдах) Fe²⁺ → Fe³⁺ + e⁻; ангижрах (электрон авах) MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O. <b>Электрон-ионы " +
          "" +
          "арга</b> (хүчиллэг орчин): гол элемент → O-г H₂O-оор → H-ийг H⁺-ээр → цэнэгийг e⁻-ээр тэнцүүлж, хагас урвалуудыг алдсан = авсан электрон " +
              "" +
          "болтол хамгийн бага бүхэл тоогоор үржүүлнэ.</p>" +
      "<p><b>Өнгө:</b> MnO₄⁻ нил ягаан → Mn²⁺ бараг өнгөгүй; Fe²⁺ цайвар ногоон → Fe³⁺ шаргал; Cr₂O₇²⁻ улбар шар → Cr³⁺ ногоон, I⁻ → I₂ (I₃⁻) хүрэн; " +
          "" +
          "Cu + 2Ag⁺ → Cu²⁺ (хөх) + 2Ag (мөнгөн талст). MnO₄⁻ + C₂O₄²⁻ эхэндээ удаан, үүссэн Mn²⁺ катализатор болж хурдасна (автокатализ). n(e⁻) = " +
          "5·n(MnO₄⁻); 1 моль e⁻ = 6.022·10²³ электрон = 96 485 Кл.</p>",
    safety: "KMnO₄, K₂Cr₂O₇ хүчтэй исэлдүүлэгч; <b>дихромат хорт, хавдар үүсгэгч</b> — бээлий, хамгаалах шил, хаягдлыг Cr(VI)-ийн тусгай саванд. " +
        "H₂SO₄-ийг усанд аажмаар нэмж шингэлнэ. AgNO₃ арьсыг харлуулна. Оксалат хортой — амсахгүй, гараа угаана. 60 °C хүртэл халаахдаа буцалгахгүй.",
    steps: ["Томьёо бүрийн тодруулсан элементийн исэлдэлтийн зэргийг тогтооно (≥ 6)",
        "Урвалыг сонгож титрант дусааж (эсвэл Cu утсыг AgNO₃-д дүрж) өнгийн өөрчлөлтийг ажиглана",
        "Эквивалент цэг хүртэл явуулж электрон тоологчийн заалтыг тэмдэглэнэ",
      "Ангижрах хагас урвалд H₂O, H⁺, e⁻-ийг тохируулж O, H, цэнэгийг тэнцүүлнэ",
          "Исэлдэх хагас урвалын e⁻ ба үржвэрийг сонгож алдсан = авсан электрон болгоно", "Дөрвөн урвалыг тэгшитгэж дүгнэнэ"],
    params: [{ k: "rx", n: "Урвал", opts: RK.map((k) => [k, RXN[k].n]), v: "mnfe" }, par("w", "Ангижрах: H₂O (баруун)", 10, 0),
        par("h", "Ангижрах: H⁺ (зүүн)", 16, 0), par("er", "Ангижрах: e⁻ (зүүн)", 8, 0),
      par("eo", "Исэлдэх: e⁻ (баруун)", 4, 0), par("kr", "Ангижрах хагас урвалын үржвэр", 6, 1, 1),
          par("ko", "Исэлдэх хагас урвалын үржвэр", 6, 1, 1)],
    actions: [{ k: "go", n: "Дусаах (тасралтгүй)", icon: "drop", pri: true }, { k: "d1", n: "1 дусал", icon: "drop" },
        { k: "chk", n: "Тэгшитгэлийг шалгах", icon: "check" },
      { k: "fresh", n: "Шинэ уусмал", icon: "flask" }, { k: "res", n: "Дүгнэлт", icon: "board" }],
    chart: { x: "Дусал (эсвэл t, с)", y: "n(e⁻), мкмоль", type: "line", series: [{ n: "n(e⁻)" }] },
    cols: ["Урвал", "Ангижрах хагас урвал", "Исэлдэх хагас урвал", "Үржвэр", "e⁻ (нийт)", "Нийлбэр тэгшитгэл"],
    view: { pos: [0.4, 6.9, 12.9], target: [0.4, 1.4, -0.2] },
    reset() { seed = newSeed(); mkQ(); qp = new Array(NQ).fill(null); solved = {}; dm = {}; fresh(); X.clearRows(); X.plotClear(); X.result(null);
        dirtyB = dirtyUI = true; vis(0); },
    onParam(k) {
      if (k === "rx") { for (const [q, d] of [["w", 0], ["h", 0], ["er", 0], ["eo", 0], ["kr", 1], ["ko", 1]]) X.setParam(q, d); fresh();
          X.plotClear(); }
      else X.step(["eo", "kr", "ko"].includes(k) ? 4 : 3);
      dirtyB = dirtyUI = true;
    },
    onAction(k) {
      if (k === "go") { if (rx() === "cuag" && !on && ti >= TMAX) return X.note("Урвал дууссан — «Шинэ уусмал»", true);
        on = !on; X.act("go", { on }); if (rx() === "cuag") { X.act("go", { n: on ? "Утсыг гаргах" : "Cu утсыг дүрэх" }); X.step(1); } }
      else if (k === "d1") { if (rx() === "cuag") return X.note("Энэ урвалд зэс утсыг дүрнэ", true); addDrop();
          X.plot(0, nd, +(eMol() * 1e6).toFixed(2)); }
      else if (k === "chk") solve();
      else if (k === "fresh") { fresh(); X.plotClear(); }
      else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const e0 = eMol();
      if (rx() === "cuag") { if (on) { ti = Math.min(TMAX, ti + dt);
          if ((acc += dt) >= 0.5) { acc = 0; X.plot(0, +ti.toFixed(1), +(eMol() * 1e6).toFixed(1)); }
        if (xiD() >= 0.9 && !dm.cuag) { dm.cuag = true; X.step(2); X.note("Ag⁺-ийн 90 % ангижирлаа — уусмал хөхөрч, мөнгөн талст ургав"); }
        if (ti >= TMAX) { on = false; X.act("go", { on: false, n: "Cu утсыг дүрэх" }); X.note("Ag⁺ бараг бүрэн ангижирлаа (> 99 %)"); } } }
      else { if (on && (acc += dt) >= 0.125) { acc = 0; addDrop(); X.plot(0, nd, +(eMol() * 1e6).toFixed(2)); }
        if (pend > 0) { const k = 0.12 + 3.5 * Math.min(1, (nd - pend) / CAP); pend = Math.max(0, pend - dt * k * Math.max(1, pend * 0.5));
            if (pend < 0.02) pend = 0; }
        if (!dm[rx()] && nd - pend >= CAP + 3) { dm[rx()] = true; X.step(2);
            X.note(rx() === "cri" ? "Эквивалент цэг: илүүдэл дихромат — өнгө хүрэн-ногоон" : "Эквивалент цэг: ягаан өнгө арилахгүй байна"); } }
      eAcc += Math.max(0, eMol() - e0) / (rx() === "cuag" ? 2.5e-5 : 2.5e-6);
      vis(dt);
      if (g10(dt)) { const n = eMol(), s = `${sci(n * NA, 2)}|${sci(n, 2)}`;
          if (s !== scrS) { scrS = s; ec.scr.set([`e⁻: ${n > 0 ? sci(n * NA, 2) : "0"}`, `n = ${n > 0 ? sci(n, 2) : "0"} моль`]);
          } if (dirtyUI) ui(); }
      if (dirtyB && g4(dt)) drawB();
    },
    read() {
      const c0 = chk(), n = eMol(), cu = rx() === "cuag";
      return [["Урвал", R().n], [cu ? "Дүрсэн хугацаа" : "Нэмсэн дусал", cu ? nf(ti, 1) : String(nd), cu ? "с" : `(${nf(nd * 0.05, 2)} мл)`],
          ["Эквивалентийн хэсэг", nf(Math.min(1, xiD()) * 100, 0), "%"],
        ["n(e⁻)", n > 0 ? sci(n, 2) : "0", "моль"], ["Электроны тоо", n > 0 ? sci(n * NA, 2) : "0"],
            ["Ангижрах хагас", `O ${c0.okO ? "✓" : "✗"} · H ${c0.okH ? "✓" : "✗"} · цэнэг ${c0.okQ ? "✓" : "✗"}`],
        ["Электрон тэнцвэр", `${c0.v.kr * c0.v.er} = ${c0.v.ko * c0.v.eo} ${c0.okM && c0.okMin ? "✓" : "✗"}`],
            ["Исэлдэлтийн зэрэг", `${QI.filter((i, k) => qp[k] === OXQ[i][2]).length}/${qp.filter((v) => v != null).length} зөв`]];
    },
    busy: () => on || pend > 0,
    snap: () => ({ sd: seed, q: qp.slice(), s: RK.filter((k) => solved[k]), m: RK.filter((k) => dm[k]), nd, pe: +pend.toFixed(4), ti: +ti.toFixed(3),
        on }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); mkQ(); qp = Array.from({ length: NQ },
          (_, k) => { const v = arr(s.q, NQ)[k]; return v == null ? null : int(v, -4, 7, 0); });
      solved = {}; arr(s.s, 4).forEach((k) => { if (RK.includes(k)) solved[k] = true; }); dm = {};
          arr(s.m, 4).forEach((k) => { if (RK.includes(k)) dm[k] = true; });
      const cu = rx() === "cuag"; nd = cu ? 0 : int(s.nd, 0, 160, 0); pend = rx() === "mnox" ? num(s.pe, 0, nd, 0) : 0;
          ti = cu ? num(s.ti, 0, TMAX, 0) : 0; on = s.on === true && (cu ? ti < TMAX : nd < 160);
      X.act("go", { n: cu ? (on ? "Утсыг гаргах" : "Cu утсыг дүрэх") : "Дусаах (тасралтгүй)", on }); X.act("d1", { disabled: cu });
      wire.position.y = cu && on ? hp.topY + 0.32 : 2.3; eAcc = 0; EL.forEach((e) => { e[0] = -1; }); DR.forEach((d) => { d[1] = -1; });
          dirtyB = dirtyUI = true; scrS = ""; vis(0);
    },
    dispose() { X.ui(""); },
  };
};

L.sim("chg", (X, mode, sub) => (M[mode] || M.sol)(X, sub));
})();
