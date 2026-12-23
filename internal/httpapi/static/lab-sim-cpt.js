/* surgalt.mn — лабораторийн хөдөлгүүр «cpt»: физик химийн лаборатори — химийн термодинамик ба тэнцвэр (ангилал chphys).
   gibbs — ΔG = ΔH − TΔS: битүү кварцан ампулд 6 урвал ба үл мэдэгдэх урвалын тэнцвэрийн K-г янз бүрийн T-д хэмжиж ΔG° = −RT·ln K – T
           шулуунаас ΔH°, ΔS°, урвуу температур T* = ΔH°/ΔS°-ийг олох; ΔH, ΔS-ийн тэмдгийн дөрвөн тохиолдлын диаграмм, таамаг шалгах.
   enth  — хөөсөн аяган калориметр: халуун/хүйтэн усаар калориметрийн тогтмол, NaOH-ийн уусалт, саармагжуулалт, NaOH(s) + HCl, NH₄NO₃-ийн
           уусалт; T–t муруйг холих агшин руу экстраполяцлах, q = −(m·c + C)·ΔT, ΔH = q/n, Гессийн хууль ΔH₃ = ΔH₁ + ΔH₂.
   entr  — энтропийн бичил төлөв S = k·ln W: бөөмсийг хайрцагт тараах (биномын тархалт), хоёр хий холилдох, мөсийг Дьюарын саванд халааж
           хайлах/ууршихад ΔS = q/T, стандарт энтропи S°-оос урвалын ΔS°-ийг тооцож тэмдгийг таамаглах.
   eq    — Q ба K: урвалын чиглэлийг таамаглах, хоёр колбод хоёр талаас (урвалж ба бүтээгдэхүүнээс) тэнцвэрт хүрэх концентрацийн муруй,
           өнгөт бодисын тэнцвэрийн концентрацийг хэмжиж ICE хүснэгтээр Kc тооцох, үл мэдэгдэх урвалын K-г тодорхойлох.
   ΔHf°, S°, уусалт/саармагжуулалтын ΔH° — 298 K-ийн стандарт хүснэгтийн утга; калориметрийн тогтмол, дулаан алдагдал, халаагчийн η, урвалын
   хурдны тогтмол, үл мэдэгдэх урвал — СУРГАЛТЫН УТГА. Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Кадр бүрд геометр/материал үүсгэхгүй;
   бөөмс — InstancedMesh; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д хадгална); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RG = 8.314462618, KB = 1.380649e-23;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => {
  if (v == null || !Number.isFinite(v)) return "—";
  const a = Math.abs(v), s = a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2));
  return (v < 0 && +s !== 0 ? "−" : "") + s;
};
const sg = (v, d) => (Number.isFinite(v) && v > 0 ? "+" : "") + nf(v, d);
const SUPC = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (n) => String(n).split("").map((c) => SUPC[c] || c).join("");
const sci = (v, d = 2) => {
  if (v === Infinity) return "∞"; if (!Number.isFinite(v)) return "—"; if (v === 0) return "0";
  const a = Math.abs(v), s = v < 0 ? "−" : "";
  if (a >= 0.01 && a < 1e4) return s + String(+a.toPrecision(d + 1));
  let e = Math.floor(Math.log10(a)), m = a / 10 ** e; if (+m.toFixed(d) >= 10) { e++; m /= 10; }
  return s + m.toFixed(d) + "·10" + sup(e);
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.get = () => s; f.set = (v) => { s = (v >>> 0) || 1; };
  return f;
}
const newSeed = () => (Date.now() * 2654435761 >>> 0) || 1;
const LNF = [0]; for (let i = 1; i <= 400; i++) LNF[i] = LNF[i - 1] + Math.log(i);
const lnC = (n, k) => (k < 0 || k > n ? -Infinity : LNF[n] - LNF[k] - LNF[n - k]);
const tick = (b) => (b ? "✓" : "✗");

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }
function arrow(c, x1, y1, x2, y2, col, w = 3) {
  line(c, x1, y1, x2, y2, col, w); const a = Math.atan2(y2 - y1, x2 - x1), h = 7 + w * 2;
  c.fillStyle = col; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45)); c.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45)); c.closePath(); c.fill();
}
function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
const niceStep = (span, n = 5) => { const s0 = span / n, m = 10 ** Math.floor(Math.log10(s0)), r = s0 / m; return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * m; };

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
function imesh(X, geo, mt, n, parent, col) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i);
  if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); }
  return m;
}
function put(im, i, x, y, z, s = 1) { _q.set(0, 0, 0, 1); _m4.compose(_v.set(x, y, z), _q, _s.set(s, s, s)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
// бөөмийн санамсаргүй алхам: v — нэгж чиглэл (Float32Array 3·i), j — индекс·3, jit — чиглэлийн сарнил
function wander(v, j, r, jit) {
  let x = v[j] + (r() - 0.5) * jit, y = v[j + 1] + (r() - 0.5) * jit, z = v[j + 2] + (r() - 0.5) * jit; const l = Math.hypot(x, y, z) || 1;
  v[j] = x / l; v[j + 1] = y / l; v[j + 2] = z / l;
}
// бөмбөрцөг дотор ойлт (төв 0): p — байрлал, v — чиглэл
function sphBounce(p, v, j, R) {
  const d = Math.hypot(p[j], p[j + 1], p[j + 2]); if (d <= R) return;
  const nx = p[j] / d, ny = p[j + 1] / d, nz = p[j + 2] / d, vn = v[j] * nx + v[j + 1] * ny + v[j + 2] * nz;
  p[j] = nx * R; p[j + 1] = ny * R; p[j + 2] = nz * R; if (vn > 0) { v[j] -= 2 * vn * nx; v[j + 1] -= 2 * vn * ny; v[j + 2] -= 2 * vn * nz; }
}
// цагаан самбар (X.screen хөлтэй)
function board(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.38, 0, -0.06); g.add(leg); });
  return { g, scr };
}

const M = {};

/* ======================= gibbs — ΔG = ΔH − TΔS, ΔG° = −RT·ln K, урвуу температур, дөрвөн тохиолдол ======================= */
M.gibbs = (X) => {
  const P = X.p, VA = 1e-4; // ампулын эзлэхүүн 0.100 л = 1·10⁻⁴ м³
  // [томьёо, ΔHf° кЖ/моль, S° Ж/(моль·K), фаз, өнгө, бөөмийн радиус, өнгөний хүч 1/кПа] — 298 K стандарт хүснэгт
  const SP = {
    N2O4: ["N₂O₄", 9.16, 304.29, "g", "#fde68a", 0.075, 0], NO2: ["NO₂", 33.18, 240.06, "g", "#b45309", 0.06, 1 / 110],
    CaCO3: ["CaCO₃", -1206.92, 92.9, "s", "#f8fafc"], CaO: ["CaO", -635.09, 39.75, "s", "#a8a29e"], CO2: ["CO₂", -393.51, 213.74, "g", "#64748b", 0.062, 0],
    N2: ["N₂", 0, 191.61, "g", "#3b82f6", 0.058, 0], H2: ["H₂", 0, 130.68, "g", "#e2e8f0", 0.042, 0], NH3: ["NH₃", -46.11, 192.45, "g", "#a855f7", 0.06, 0],
    SO2: ["SO₂", -296.83, 248.22, "g", "#eab308", 0.062, 0], O2: ["O₂", 0, 205.14, "g", "#ef4444", 0.056, 0], SO3: ["SO₃", -395.72, 256.76, "g", "#f97316", 0.07, 0],
    H2O2: ["H₂O₂", -187.78, 109.6, "l", "#93c5fd"], H2O: ["H₂O", -285.83, 69.91, "l", "#e0f2fe"], O3: ["O₃", 142.7, 238.93, "g", "#60a5fa", 0.064, 1 / 700],
    A: ["A", 0, 0, "g", "#16a34a", 0.072, 0], B: ["B", 0, 0, "g", "#db2777", 0.056, 1 / 160],
  };
  const RX = {
    n2o4: { n: "N₂O₄(g) ⇌ 2NO₂(g)", sh: "N₂O₄", s: [["N2O4", -1, 0.004], ["NO2", 2, 0]] },
    caco3: { n: "CaCO₃(s) ⇌ CaO(s) + CO₂(g)", sh: "CaCO₃", s: [["CaCO3", -1, 0.05], ["CaO", 1, 0], ["CO2", 1, 0]] },
    nh3: { n: "N₂(g) + 3H₂(g) ⇌ 2NH₃(g)", sh: "NH₃", s: [["N2", -1, 0.001], ["H2", -3, 0.003], ["NH3", 2, 0]] },
    so3: { n: "2SO₂(g) + O₂(g) ⇌ 2SO₃(g)", sh: "SO₃", s: [["SO2", -2, 0.002], ["O2", -1, 0.001], ["SO3", 2, 0]] },
    h2o2: { n: "2H₂O₂(l) → 2H₂O(l) + O₂(g)", sh: "H₂O₂", s: [["H2O2", -2, 0.01], ["H2O", 2, 0], ["O2", 1, 0]] },
    o3: { n: "3O₂(g) → 2O₃(g)", sh: "O₃", s: [["O2", -3, 0.004], ["O3", 2, 0]] },
    unk: { n: "Үл мэдэгдэх урвал: A(g) ⇌ 2B(g)", sh: "X", s: [["A", -1, 0.004], ["B", 2, 0]], unk: true },
  };
  const RK = Object.keys(RX), CK = ["all", "hi", "lo", "never"];
  const CN = { all: "Бүх T-д аяндаа", hi: "Өндөр T-д аяндаа (T > T*)", lo: "Бага T-д аяндаа (T < T*)", never: "Хэзээ ч аяндаа биш" };
  const CC = { all: "#22c55e", hi: "#f59e0b", lo: "#38bdf8", never: "#ef4444" };
  const caseOf = (H, S) => (H < 0 ? (S > 0 ? "all" : "lo") : (S > 0 ? "hi" : "never"));
  let sd = newSeed(), UH = 60, US = 150, Ta = 300, xi = 0, ms = {}, ft = {}, pr = {}, nm = 0, prog = null, done = false, dirty = true, eqK = "", eqV = 0, lastTa = -1;
  const hs = (k) => { const r = RX[k]; if (r.unk) return [UH, US]; let H = 0, S = 0; for (const [s, nu] of r.s) { H += nu * SP[s][1]; S += nu * SP[s][2]; } return [H, S]; };
  const lnK = (k, TT) => { const [H, S] = hs(k); return -(H * 1000 - TT * S) / (RG * TT); };
  const tstar = (H, S) => (S !== 0 && H / S > 0 ? H * 1000 / S : NaN);
  function unkGen() { const r = rng(sd ^ 0x5bd1e995); UH = Math.round((48 + 44 * r()) * 10) / 10; const Ts = 420 + 420 * r(); US = Math.round(UH * 1e4 / Ts) / 10; }
  function bounds(k) {
    let lo = -Infinity, hi = Infinity; for (const [, nu, n0] of RX[k].s) { if (nu < 0) hi = Math.min(hi, n0 / -nu); else lo = Math.max(lo, -n0 / nu); }
    return [Number.isFinite(lo) ? lo : 0, Number.isFinite(hi) ? hi : 0];
  }
  const pb = (n, TT) => Math.max(1e-30, n) * RG * TT / VA / 1e5; // бар
  function eqXi(k, TT) {
    const r = RX[k], [lo, hi] = bounds(k), lk = lnK(k, TT);
    const f = (x) => { let q = 0; for (const [s, nu, n0] of r.s) if (SP[s][3] === "g") q += nu * Math.log(pb(n0 + nu * x, TT)); return q - lk; };
    if (f(hi) <= 0) return hi; if (f(lo) >= 0) return lo;
    let a = lo, b = hi; for (let i = 0; i < 64; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return (a + b) / 2;
  }
  const xe = () => { const key = P.rx + "|" + Ta; if (key !== eqK) { eqK = key; eqV = eqXi(P.rx, Ta); } return eqV; };
  function comp() {
    const o = { n: [], p: [], pt: 0 };
    RX[P.rx].s.forEach(([s, nu, n0], i) => { const n = Math.max(0, n0 + nu * xi); o.n[i] = n; o.p[i] = SP[s][3] === "g" ? n * RG * Ta / VA / 1000 : 0; o.pt += o.p[i]; });
    return o;
  }
  const tol = () => { const [lo, hi] = bounds(P.rx); return Math.max(1e-12, 2e-3 * Math.abs(xe()), 1e-6 * (hi - lo)); };
  const settled = () => Math.abs(Ta - +P.T) < 0.5 && Math.abs(xi - xe()) <= tol();

  /* ---- 3D: цахилгаан зуух, кварцан ампул, манометр, хянагч, монитор ---- */
  const AX = -2.5, AZ = 0.2, PR = 0.33, PY0 = 0.5, PY1 = 2.75;
  X.tag(X.add(X.rbox(2.2, 0.32, 2.0, 0.08, "#374151", { r: 0.5 }), AX, 0, AZ), "Цилиндр зуухны суурь (250–1250 K)");
  const coilM = own(X, "#7f1d1d", { e: "#ff5a1f", ei: 0, r: 0.5, m: 0.3 }), torG = new T.TorusGeometry(0.66, 0.04, 8, 40);
  for (let i = 0; i < 8; i++) { const m = new T.Mesh(torG, coilM); m.rotation.x = Math.PI / 2; m.position.set(AX, 0.62 + i * 0.32, AZ); X.g.add(m); if (!i) X.tag(m, "Халаах ороомог"); }
  [0, 2.1, 4.2].forEach((a) => X.add(X.cyl(0.035, 0.035, 2.85, "#9ca3af", { m: 0.7 }), AX + Math.cos(a) * 0.72, 0.3, AZ + Math.sin(a) * 0.72));
  const ring = new T.Mesh(new T.TorusGeometry(0.72, 0.07, 8, 40), own(X, "#6b7280", { m: 0.5 })); ring.rotation.x = Math.PI / 2; ring.position.set(AX, 3.12, AZ); X.g.add(ring);
  const amp = new T.Group(); amp.position.set(AX, 0.34, AZ); X.g.add(amp);
  const gl = X.lathe([[0, 0], [0.2, 0.03], [0.36, 0.14], [0.42, 0.36], [0.42, 2.9], [0.3, 3.05], [0.09, 3.2], [0.09, 3.6], [0.11, 3.62]], X.glass(), { seg: 32 });
  gl.renderOrder = 2; amp.add(gl); X.tag(gl, "Кварцан ампул, битүү (V = 0.100 л)");
  const gasM = own(X, "#b45309", { op: 0.01, r: 0.2 }), gas = X.cyl(0.39, 0.39, 2.45, gasM, { seg: 28 }); gas.position.y = 0.42; gas.renderOrder = 1; amp.add(gas);
  const sedM = own(X, "#f8fafc", { r: 0.85 }), sed = X.cyl(0.37, 0.37, 1, sedM, { seg: 24 }); sed.position.y = 0.1; amp.add(sed); X.tag(sed, "Хатуу/шингэн бодис");
  const MX = -0.35, MY = 2.55, MZ = AZ - 0.1;
  X.tube([[AX, 3.96, AZ], [AX, 4.3, AZ], [MX - 0.6, 4.25, MZ], [MX, MY + 0.62, MZ]], 0.035, "#94a3b8");
  X.add(X.cyl(0.04, 0.04, MY, "#64748b", { m: 0.6 }), MX, 0, MZ - 0.12); X.add(X.cyl(0.32, 0.36, 0.08, "#334155"), MX, 0, MZ - 0.12);
  const mb = X.cyl(0.62, 0.62, 0.16, "#334155", { m: 0.5 }); mb.rotation.x = Math.PI / 2; X.add(mb, MX, MY, MZ - 0.1); X.tag(mb, "Манометр 0–1000 кПа");
  const dial = X.screen(0.86, 0.86, { px: 256, bg: "#334155" }); dial.mesh.position.set(MX, MY, MZ + 0.075); X.g.add(dial.mesh);
  const ctrl = X.device({ w: 2.2, h: 1.3, d: 1.3, label: "Термостат-хянагч", labelY: 0.24, screen: { w: 1.84, h: 0.62, y: 0.86, px: 360, bg: "#0b1220", fg: "#7dd3fc" }, knobs: [[-0.75, 0.3], [0.75, 0.3]] });
  X.add(ctrl.g, -4.8, 0, 0.6); X.tag(ctrl.g, "Термопартай температурын хянагч (± 0.5 K)");
  X.wire([-3.75, 0.4, 0.8], [AX - 0.9, 0.2, AZ], "#111827", { sag: 0.1 });
  const mon = X.monitor({ w: 5.4, h: 3.3 }); X.add(mon.g, 3.3, 0, -0.8, -0.12); X.tag(mon.mesh, "ΔG°–T ба дөрвөн тохиолдлын диаграмм");
  X.label("Кварцан ампул", [AX, 4.55, AZ]); X.label("Манометр", [MX, MY + 0.85, MZ]);
  // бөөмс
  const NP = LOW() ? 40 : 84, pim = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.35 }), NP, amp, "#ffffff"); X.tag(pim, "Хийн молекулууд (өнгө — бодис)");
  const pp = new Float32Array(NP * 3), pv = new Float32Array(NP * 3), psz = new Float32Array(NP), psp = new Int8Array(NP).fill(-1), vr = rng(97531);
  for (let i = 0; i < NP; i++) {
    const a = vr() * TAU, r0 = Math.sqrt(vr()) * PR; pp[i * 3] = Math.cos(a) * r0; pp[i * 3 + 1] = lerp(PY0, PY1, vr()); pp[i * 3 + 2] = Math.sin(a) * r0;
    pv[i * 3] = 1; wander(pv, i * 3, vr, 6);
  }
  let nAct = 0, spCol = [], cR = null, cP = null;
  function setRx() {
    const r = RX[P.rx]; spCol = r.s.map(([s]) => X.col(SP[s][4])); psp.fill(-1);
    const cr = r.s.find(([s, nu]) => nu < 0 && SP[s][3] !== "g"), cp = r.s.find(([s, nu]) => nu > 0 && SP[s][3] !== "g");
    cR = cr ? X.col(SP[cr[0]][4]) : null; cP = cp ? X.col(SP[cp[0]][4]) : cR; eqK = ""; dirty = true;
  }
  function assign(o) {
    const r = RX[P.rx]; let ng = 0; const gi = []; r.s.forEach(([s], i) => { if (SP[s][3] === "g") { gi.push(i); ng += o.n[i]; } });
    nAct = ng > 0 ? Math.round(NP * clamp(Math.sqrt(o.pt / 900), 0, 1)) : 0;
    let acc = 0, j = 0;
    for (const i of gi) { acc += o.n[i] / ng; const end = Math.min(nAct, Math.round(acc * nAct)); for (; j < end; j++) setSp(j, i); }
    for (; j < nAct; j++) setSp(j, gi[gi.length - 1]);
  }
  function setSp(j, i) { if (psp[j] === i) return; psp[j] = i; pim.setColorAt(j, spCol[i]); psz[j] = SP[RX[P.rx].s[i][0]][5]; }
  function moveP(dt) {
    const sp = 0.55 * Math.sqrt(Ta / 300);
    for (let i = 0; i < NP; i++) {
      if (i >= nAct) { hide(pim, i); continue; }
      const j = i * 3; wander(pv, j, vr, 5 * dt);
      let x = pp[j] + pv[j] * sp * dt, y = pp[j + 1] + pv[j + 1] * sp * dt, z = pp[j + 2] + pv[j + 2] * sp * dt; const rq = Math.hypot(x, z);
      if (rq > PR) { x *= PR / rq; z *= PR / rq; const d = (pv[j] * x + pv[j + 2] * z) / PR; if (d > 0) { pv[j] -= 2 * d * x / PR; pv[j + 2] -= 2 * d * z / PR; } }
      if (y < PY0) { y = PY0; pv[j + 1] = Math.abs(pv[j + 1]); } else if (y > PY1) { y = PY1; pv[j + 1] = -Math.abs(pv[j + 1]); }
      pp[j] = x; pp[j + 1] = y; pp[j + 2] = z; put(pim, i, x, y, z, psz[i]);
    }
    U(pim);
  }
  function visual() {
    const o = comp(), r = RX[P.rx]; assign(o);
    let op = 0, ti = -1; r.s.forEach(([s], i) => { const tn = SP[s][6] || 0; if (tn && o.p[i] * tn > op) { op = o.p[i] * tn; ti = i; } });
    gasM.opacity = clamp(op, 0, 1) * 0.7; if (ti >= 0) gasM.color.copy(spCol[ti]); gas.visible = gasM.opacity > 0.01;
    let nc = 0, n0c = 0, np = 0; r.s.forEach(([s, nu, n0], i) => { if (SP[s][3] !== "g") { nc += o.n[i]; n0c += n0; if (nu > 0) np += o.n[i]; } });
    sed.visible = nc > 1e-9; if (sed.visible) { sed.scale.y = 0.26 * clamp(nc / Math.max(1e-12, n0c), 0.05, 1.5); sedM.color.copy(cR).lerp(cP, clamp(np / nc, 0, 1)); }
    coilM.emissiveIntensity = 2.2 * clamp((Ta - 420) / 800, 0, 1);
    ctrl.scr.set([`Зад. T: ${+P.T} K`, `Бод. T: ${nf(Ta, 1)} K`, settled() ? "● ТЭНЦВЭРТ" : "○ тогтворжиж байна"]);
    drawDial(o.pt);
  }
  function drawDial(p) {
    dial.set((c, W, H) => {
      const cx = W / 2, cy = H / 2, R = W * 0.43, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, PM = 1000;
      dot(c, cx, cy, R + 8, "#f8fafc"); c.strokeStyle = "#94a3b8"; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R + 8, 0, TAU); c.stroke();
      for (let v = 0; v <= PM; v += 50) {
        const a = lerp(a0, a1, v / PM), big = v % 200 === 0, r1 = R * (big ? 0.8 : 0.88);
        line(c, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * R, cy + Math.sin(a) * R, "#0f172a", big ? 4 : 2);
        if (big) txt(c, String(v), cx + Math.cos(a) * R * 0.62, cy + Math.sin(a) * R * 0.62, { f: F(17, 700), a: "center" });
      }
      txt(c, "кПа", cx, cy + R * 0.32, { f: F(18, 700), a: "center", c: "#475569" });
      txt(c, nf(p, 1), cx, cy + R * 0.62, { f: F(24, 800), a: "center", c: p > PM ? "#dc2626" : "#0f172a" });
      const a = lerp(a0, a1, clamp(p / PM, 0, 1.03)); line(c, cx, cy, cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86, "#dc2626", 5); dot(c, cx, cy, 9, "#0f172a");
    });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, k = P.rx, r = RX[k], [Hr, Sr] = hs(k), f = ft[k], a = ms[k] || [], showRef = !r.unk || done;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, r.n, 26, 34, { f: F(30, 800), c: "#f8fafc" });
    txt(c, showRef ? `Хүснэгтээр: ΔH° = ${sg(Hr, 1)} кЖ/моль,  ΔS° = ${sg(Sr, 1)} Ж/(моль·K)` : "ΔH°, ΔS° — үл мэдэгдэх: K-г хэмжиж тодорхойлно", 26, 72, { f: F(21, 700), c: "#93c5fd" });
    const x0 = 92, x1 = 568, y0 = 110, y1 = H - 62, T0 = 200, T1 = 1300;
    const ys = [0]; if (showRef) ys.push(Hr - T0 * Sr / 1000, Hr - T1 * Sr / 1000); a.forEach((q) => ys.push(q[1])); if (f) ys.push(f[0] - T0 * f[1] / 1000, f[0] - T1 * f[1] / 1000);
    let lo = Math.min(...ys), hi = Math.max(...ys); if (hi - lo < 20) { hi += 10; lo -= 10; } const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    const XT = (t) => x0 + (t - T0) / (T1 - T0) * (x1 - x0), YG = (g) => y1 - (g - lo) / (hi - lo) * (y1 - y0), yz = clamp(YG(0), y0, y1);
    c.fillStyle = "rgba(34,197,94,.13)"; c.fillRect(x0, yz, x1 - x0, y1 - yz); c.fillStyle = "rgba(239,68,68,.10)"; c.fillRect(x0, y0, x1 - x0, yz - y0);
    for (let t = 200; t <= 1300; t += 200) { line(c, XT(t), y0, XT(t), y1, "#1e293b", 1); txt(c, String(t), XT(t), y1 + 18, { f: F(16, 600), a: "center", c: "#94a3b8" }); }
    const st = niceStep(hi - lo, 5);
    for (let g = Math.ceil(lo / st) * st; g <= hi; g += st) { line(c, x0, YG(g), x1, YG(g), "#1e293b", 1); txt(c, nf(g, st < 1 ? 1 : 0), x0 - 8, YG(g), { f: F(15, 600), a: "right", c: "#94a3b8" }); }
    line(c, x0, yz, x1, yz, "#e2e8f0", 2); c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    txt(c, "ΔG° < 0 — аяндаа", x1 - 8, Math.min(y1 - 12, yz + 18), { f: F(16, 700), a: "right", c: "#4ade80" });
    txt(c, "ΔG° > 0", x1 - 8, Math.max(y0 + 12, yz - 16), { f: F(16, 700), a: "right", c: "#f87171" });
    c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
    if (showRef) line(c, XT(T0), YG(Hr - T0 * Sr / 1000), XT(T1), YG(Hr - T1 * Sr / 1000), "#94a3b8", 3, [12, 9]);
    if (f) line(c, XT(T0), YG(f[0] - T0 * f[1] / 1000), XT(T1), YG(f[0] - T1 * f[1] / 1000), "#f43f5e", 3);
    a.forEach((q) => dot(c, XT(q[0]), YG(q[1]), 7, "#60a5fa"));
    line(c, XT(Ta), y0, XT(Ta), y1, "#fbbf24", 2, [6, 5]);
    const Tm = f ? tstar(f[0], f[1]) : showRef ? tstar(Hr, Sr) : NaN;
    if (Number.isFinite(Tm) && Tm > T0 && Tm < T1) { dot(c, XT(Tm), yz, 8, f ? "#f43f5e" : "#94a3b8"); txt(c, `T* ≈ ${nf(Tm, 0)} K`, XT(Tm) + 10, yz - 16, { f: F(17, 800), c: "#fecdd3" }); }
    c.restore();
    txt(c, `T = ${nf(Ta, 0)} K`, clamp(XT(Ta) + 6, x0 + 4, x1 - 90), y0 + 16, { f: F(16, 800), c: "#fbbf24" });
    txt(c, "T, K", (x0 + x1) / 2, H - 18, { f: F(17, 700), a: "center", c: "#cbd5e1" });
    c.save(); c.translate(22, (y0 + y1) / 2); c.rotate(-Math.PI / 2); txt(c, "ΔG°, кЖ/моль", 0, 0, { f: F(17, 700), a: "center", c: "#cbd5e1" }); c.restore();
    // дөрвөн тохиолдол: ΔH (хэвтээ) × ΔS (босоо)
    const qx0 = 612, qx1 = W - 22, qy0 = 110, qy1 = H - 62, cx = (qx0 + qx1) / 2, cy = (qy0 + qy1) / 2;
    [["all", qx0, qy0], ["hi", cx, qy0], ["lo", qx0, cy], ["never", cx, cy]].forEach(([cs, x, y]) => {
      c.fillStyle = CC[cs] + "2a"; c.fillRect(x, y, cx - qx0, cy - qy0);
      txt(c, CN[cs].split(" (")[0], x + 10, y + 20, { f: F(16, 800), c: CC[cs] });
      const sx = x + (cx - qx0) - 84, sy = y + (cy - qy0) - 64, g0 = cs === "all" || cs === "lo" ? 44 : 14, g1 = cs === "all" ? 58 : cs === "hi" ? 52 : cs === "lo" ? 6 : 2;
      line(c, sx, sy + 30, sx + 70, sy + 30, "#64748b", 1); line(c, sx, sy + g0, sx + 70, sy + g1, CC[cs], 3);
    });
    line(c, qx0, cy, qx1, cy, "#e2e8f0", 2); line(c, cx, qy0, cx, qy1, "#e2e8f0", 2);
    txt(c, "ΔH < 0", qx0 + 6, qy1 + 18, { f: F(15, 700), c: "#94a3b8" }); txt(c, "ΔH > 0", qx1 - 6, qy1 + 18, { f: F(15, 700), a: "right", c: "#94a3b8" });
    txt(c, "ΔS > 0", cx + 6, qy0 - 12, { f: F(15, 700), c: "#94a3b8" }); txt(c, "ΔS < 0", cx + 6, qy1 + 18, { f: F(15, 700), c: "#94a3b8" });
    const QX = (h) => clamp(cx + h / 320 * (qx1 - cx), qx0 + 8, qx1 - 8), QY = (s) => clamp(cy - s / 240 * (cy - qy0), qy0 + 8, qy1 - 8);
    for (const kk of RK) {
      const known = !RX[kk].unk, fk = ft[kk]; if (!(known ? pr[kk] != null : !!fk)) continue;
      const [h, s] = known ? hs(kk) : fk; dot(c, QX(h), QY(s), kk === k ? 9 : 7, kk === k ? "#fde047" : "#f8fafc");
      txt(c, RX[kk].sh + (pr[kk] === 1 ? " ✓" : pr[kk] === 0 ? " ✗" : ""), QX(h) + 11, QY(s), { f: F(16, 800), c: "#f8fafc" });
    }
    txt(c, "ΔG = ΔH − TΔS", qx1 - 6, qy0 - 12, { f: F(15, 700), a: "right", c: "#cbd5e1" });
    mon.refresh();
  }
  function drawUi() {
    const cell = (cs) => {
      const it = RK.filter((k) => pr[k] != null && caseOf(...hs(k)) === cs).map((k) => esc(RX[k].sh) + (pr[k] ? " ✓" : " ✗"));
      return `<td style="background:${CC[cs]}22;padding:6px;border:1px solid #cbd5e1;vertical-align:top"><b>${CN[cs]}</b><br><small>${it.join(", ") || "—"}</small></td>`;
    };
    X.ui(`<p style="margin:0 0 4px;font-weight:700">ΔH, ΔS-ийн тэмдгийн дөрвөн тохиолдол (ΔG = ΔH − TΔS)</p>` +
      `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr><th></th><th>ΔH &lt; 0</th><th>ΔH &gt; 0</th></tr>` +
      `<tr><th>ΔS &gt; 0</th>${cell("all")}${cell("hi")}</tr><tr><th>ΔS &lt; 0</th>${cell("lo")}${cell("never")}</tr></table>` +
      `<small>Таамгаа шалгасан урвал жинхэнэ тохиолдолдоо ✓/✗-тэй гарна. X — үл мэдэгдэх урвал.</small>`);
  }
  function plotPts() {
    const k = P.rx, a = (ms[k] || []).map((q) => [q[0], q[1]]), f = ft[k], [Hr, Sr] = hs(k), showRef = RX[k].unk ? done : !!(f || done);
    const Tm = f ? tstar(f[0], f[1]) : NaN, lines = [{ y: 0, n: "ΔG° = 0", c: "#64748b" }, { x: +P.T, n: "T", c: "#f59e0b" }];
    if (Number.isFinite(Tm) && Tm > 200 && Tm < 1300) lines.push({ x: +Tm.toFixed(1), n: "T*", c: "#e11d48" });
    X.chartCfg({ fit: !!f && a.length >= 2, lines }); X.plotSet(0, a);
    const ref = []; if (showRef) for (let t = 200; t <= 1300; t += 50) ref.push([t, +(Hr - t * Sr / 1000).toFixed(3)]); X.plotSet(1, ref);
  }
  function measure(auto) {
    if (!settled()) { if (!auto) X.note("Тэнцвэр хараахан тогтоогүй — температур ба даралт тогтворжихыг хүлээнэ үү", true); return false; }
    const k = P.rx, r = RX[k], lk = lnK(k, Ta), o = comp();
    if (Math.abs(lk) > 9.21) {
      X.row([r.sh, +Ta.toFixed(1), +o.pt.toFixed(1), lk > 0 ? "> 10⁴" : "< 10⁻⁴", "хэмжих боломжгүй"]);
      X.note(lk > 0 ? "K > 10⁴ — урвал бараг бүрэн явагдсан: урвалжийн хэсэгчилсэн даралт мэдрэх босгоос бага" : "K < 10⁻⁴ — бүтээгдэхүүн мэдрэх босгоос бага (урвал бараг явагдаагүй)", true);
      return false;
    }
    nm++; const g = rng((sd + Math.imul(7919, nm)) >>> 0); let lm = 0;
    r.s.forEach(([s, nu], i) => { if (SP[s][3] === "g") lm += nu * Math.log(o.p[i] / 100 * (1 + 0.012 * g.g())); });
    const dG = -RG * Ta * lm / 1000, a = (ms[k] ||= []);
    a.push([+Ta.toFixed(1), +dG.toFixed(3), +lm.toFixed(4)]); if (a.length > 14) a.shift();
    X.row([r.sh, +Ta.toFixed(1), +o.pt.toFixed(1), sci(Math.exp(lm), 2), +dG.toFixed(2)]);
    plotPts(); X.step(2); dirty = true; return true;
  }
  function fit() {
    const k = P.rx, a = ms[k] || [];
    if (a.length < 3) { X.note("Шулуун тааруулахад дор хаяж 3 хэмжилт хэрэгтэй (энэ урвалд " + a.length + ")", true); return; }
    const Ts = a.map((q) => q[0]); if (Math.max(...Ts) - Math.min(...Ts) < 60) { X.note("Температурын муж хэт нарийн (< 60 K) — илүү өргөн мужид хэмжинэ үү", true); return; }
    const f = X.linfit(a.map((q) => [q[0], q[1]])); if (!f) return;
    const H = f.b, S = -f.a * 1000; ft[k] = [+H.toFixed(2), +S.toFixed(2), +f.r2.toFixed(5)];
    plotPts(); drawUi(); X.step(3); if (RX[k].unk) X.step(4); dirty = true;
    X.note(`ΔH° ≈ ${sg(H, 1)} кЖ/моль, ΔS° ≈ ${sg(S, 1)} Ж/(моль·K), T* = ΔH°/ΔS° ≈ ${nf(tstar(H, S), 0)} K (R² = ${nf(f.r2, 4)})`);
  }
  function check() {
    const k = P.rx, pv = P.pred;
    if (pv === "-") { X.note("Эхлээд «Таамаг» сонголтоос аяндаа явагдах нөхцөлийг сонгоно уу", true); return; }
    if (RX[k].unk && !ft[k]) { X.note("Үл мэдэгдэх урвалын ΔH°, ΔS°-ийг эхлээд хэмжилтээр (K → ΔG°–T шулуун) тодорхойлно уу", true); return; }
    const cs = caseOf(...hs(k)), ok = cs === pv; pr[k] = ok ? 1 : 0;
    X.note(`${ok ? "✓ Зөв" : "✗ Буруу"}: ${RX[k].sh} — ${CN[cs]}${cs === "hi" || cs === "lo" ? `, T* ≈ ${nf(tstar(...hs(k)), 0)} K` : ""}`, !ok);
    X.step(1); drawUi(); dirty = true;
  }
  function progStart() {
    if (prog) { prog = null; X.note("Программт халаалтыг зогсоолоо"); return; }
    const k = P.rx, ok = []; for (let t = 250; t <= 1250; t += 5) if (Math.abs(lnK(k, t)) <= 8) ok.push(t);
    if (ok.length < 6) { X.note("Энэ урвалын K нь 250–1250 K-д шинжилгээний мужид (10⁻⁴…10⁴) орохгүй — дөрвөн тохиолдлын диаграммаар ангилна уу", true); return; }
    prog = { q: Array.from({ length: 6 }, (_, i) => ok[Math.round(i * (ok.length - 1) / 5)]), i: 0 };
    X.setParam("T", prog.q[0]); plotPts(); X.note(`Программ: ${prog.q.join(", ")} K — цэг бүрт тэнцвэр тогтмогц K-г автоматаар хэмжинэ`);
  }
  function summary() {
    let best = null; for (const k of RK) if (!RX[k].unk && (ms[k] || []).length > (best ? ms[best].length : 0)) best = k;
    const a = best ? ms[best] : [], Ts = a.map((q) => q[0]), span = a.length ? Math.max(...Ts) - Math.min(...Ts) : 0, c1 = a.length >= 5 && span >= 150;
    const fk = best && ft[best] ? best : RK.find((k) => !RX[k].unk && ft[k]) || null, f = fk ? ft[fk] : null, [Hr, Sr] = fk ? hs(fk) : [NaN, NaN];
    const eH = f ? Math.abs(f[0] - Hr) / Math.abs(Hr) : NaN, eS = f ? Math.abs(f[1] - Sr) / Math.abs(Sr) : NaN;
    const Tm = f ? tstar(f[0], f[1]) : NaN, Tr = tstar(Hr, Sr), eT = Math.abs(Tm - Tr) / Tr;
    const okC = CK.filter((cs) => RK.some((k) => pr[k] === 1 && caseOf(...hs(k)) === cs));
    const fu = ft.unk, uOk = !!fu && Math.abs(fu[0] - UH) / UH <= 0.12 && Math.abs(fu[1] - US) / US <= 0.12;
    const sc = Math.round((c1 ? 15 : 0) + (f && f[2] >= 0.98 ? 5 : 0) + (eH <= 0.1 ? 10 : 0) + (eS <= 0.1 ? 10 : 0) + (eT <= 0.05 ? 10 : 0) + (uOk ? 20 : 0) + okC.length * 7.5);
    done = true; plotPts(); X.step(5); dirty = true;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` +
      `${tick(c1)} Хэмжилт: ${a.length} цэг, ${nf(span, 0)} K муж${best ? ` (${esc(RX[best].sh)})` : ""} — шаардлага ≥ 5 цэг, ≥ 150 K<br>` +
      (f ? `${tick(f[2] >= 0.98)} ΔG°–T шулуун (${esc(RX[fk].sh)}): R² = ${nf(f[2], 4)}<br>` +
        `${tick(eH <= 0.1)} ΔH° = ${sg(f[0], 1)} кЖ/моль (хүснэгтээр ${sg(Hr, 1)}, зөрүү ${nf(eH * 100, 1)}%)<br>` +
        `${tick(eS <= 0.1)} ΔS° = ${sg(f[1], 1)} Ж/(моль·K) (хүснэгтээр ${sg(Sr, 1)}, зөрүү ${nf(eS * 100, 1)}%)<br>` +
        `${tick(eT <= 0.05)} Урвуу температур T* = ${nf(Tm, 0)} K (хүснэгтээр ${nf(Tr, 0)} K)<br>` : "✗ Мэдэгдэх урвалын ΔG°–T шулууныг тааруулаагүй — ΔH°, ΔS°, T* тодорхойлогдоогүй<br>") +
      `${tick(uOk)} Үл мэдэгдэх урвал: ${fu ? `ΔH° = ${sg(fu[0], 1)}, ΔS° = ${sg(fu[1], 1)}` : "тодорхойлоогүй"} (жинхэнэ ΔH° = ${sg(UH, 1)} кЖ/моль, ΔS° = ${sg(US, 1)} Ж/(моль·K), ` +
      `T* = ${nf(tstar(UH, US), 0)} K — ${CN[caseOf(UH, US)]})<br>` +
      `${tick(okC.length === 4)} Дөрвөн тохиолдлын таамаг: зөв ${okC.length}/4${okC.length ? " — " + okC.map((cs) => CN[cs].split(" (")[0]).join("; ") : ""}<br>` +
      `<small>ΔG° = −RT·ln K: 298 K-д N₂O₄ ⇌ 2NO₂-ийн K = ${sci(Math.exp(lnK("n2o4", 298.15)), 2)} (хэмжсэн утга ≈ 0.15); ΔH°, ΔS°-ийг T-ээс үл хамаарна гэж үзсэн.</small>`);
    return sc;
  }

  const gV = gate(8), gM = gate(4);
  const I = {
    title: "Гиббсийн энерги: аяндаа явагдах нөхцөл, урвуу температур, ΔG° = −RT·ln K",
    goal: "Битүү кварцан ампул дахь хийн тэнцвэрийн <b>K</b>-г цахилгаан зуухны янз бүрийн температурт манометр ба хийн шинжилгээгээр хэмжиж <b>ΔG° = −RT·ln K</b>-г тооцох; " +
      "ΔG°–T шулууны огтлол ба налалтаас <b>ΔH°, ΔS°</b>, <b>урвуу температур T* = ΔH°/ΔS°</b>-ийг олж хүснэгтийн утгатай харьцуулах; ΔH, ΔS-ийн тэмдгийн " +
      "<b>дөрвөн тохиолдлыг</b> диаграммаар ангилж таамаглах; үл мэдэгдэх урвалын термодинамик үзүүлэлтийг тодорхойлох.",
    kit: ["Кварцан ампул 0.100 л (битүү), хамгаалах дэлгэц", "Цилиндр цахилгаан зуух 250–1250 K, термопар ба хянагч (± 0.5 K)", "Манометр 0–1000 кПа", "Хийн шинжилгээний багаж (хэсэгчилсэн даралт, ± 1.2%)",
      "Урвалжууд: N₂O₄, CaCO₃, N₂/H₂, SO₂/O₂, H₂O₂ 30%, O₂", "ΔH<sub>f</sub>° ба S°-ийн хүснэгт (298 K)", "Үл мэдэгдэх хийн дээж A (сургалтын)"],
    theory: "<p><b>Гиббсийн энерги</b> G = H − TS; тогтмол T, p-д ΔG = ΔH − TΔS. ΔG &lt; 0 — урвал аяндаа явагдана, ΔG = 0 — тэнцвэр, ΔG &gt; 0 — урвуу чиглэл аяндаа.</p>" +
      "<p><b>Стандарт ΔG° ба K:</b> ΔG° = −RT·ln K, иймд ln K = −ΔH°/(RT) + ΔS°/R. Хийн урвалд K = Π(p<sub>i</sub>/p°)<sup>ν<sub>i</sub></sup> (p° = 1 бар), хатуу ба шингэн бодисын " +
      "идэвх 1 — жишээ нь CaCO₃(s) ⇌ CaO(s) + CO₂(g)-д K = p(CO₂)/p°. Ампулд p<sub>i</sub> = n<sub>i</sub>RT/V.</p>" +
      "<p><b>Урвуу температур</b> T* = ΔH°/ΔS° (ΔG° = 0, K = 1) — ΔH ба ΔS ижил тэмдэгтэй үед л оршино. Дөрвөн тохиолдол: ΔH &lt; 0, ΔS &gt; 0 — бүх T-д аяндаа; " +
      "ΔH &gt; 0, ΔS &gt; 0 — T &gt; T* үед; ΔH &lt; 0, ΔS &lt; 0 — T &lt; T* үед; ΔH &gt; 0, ΔS &lt; 0 — хэзээ ч аяндаа биш.</p>" +
      "<p>ΔH°<sub>урвал</sub> = Σν·ΔH<sub>f</sub>°, ΔS°<sub>урвал</sub> = Σν·S° (298 K-ийн хүснэгт); ΔH°, ΔS°-ийг температураас үл хамаарна гэж үзсэн (Эллингхэмийн ойролцоолол), " +
      "тиймээс ΔG°–T нь шулуун: огтлол = ΔH°, налалт = −ΔS°. Шинжилгээ K-г зөвхөн 10⁻⁴…10⁴ мужид хэмжинэ. Үл мэдэгдэх урвалын ΔH°, ΔS° ба хэмжилтийн алдаа — сургалтын утга.</p>",
    safety: "NO₂, SO₂, SO₃, NH₃, O₃ — хортой хий: ампулыг зөвхөн татах шүүгээнд цэнэглэж, нээнэ. Битүү ампул халаахад даралт 1 МПа хүрч болно — хамгаалах дэлгэцийн ард ажиллаж, " +
      "даралтын зэрэглэлгүй шилийг хэзээ ч битүүгээр халаахгүй. Зуух 1250 K хүртэл халдаг — халуунд тэсвэртэй бээлий, хавчуур; ампулыг бүрэн хөрсний дараа гаргана. " +
      "H₂O₂ 30% — идэмхий исэлдүүлэгч: хамгаалах шил, бээлий.",
    steps: ["Урвал сонгож хүснэгтийн ΔH°, ΔS° ба ΔG°–T диаграммыг үз", "ΔH, ΔS-ийн тэмдгээр тохиолдлыг таамаглаж шалга (дөрвөн тохиолдол бүгд)",
      "Температурыг өөрчилж тэнцвэр тогтсоны дараа K-г хэмж (≥ 5 цэг, ≥ 150 K муж)", "ΔG°–T шулуунаас ΔH°, ΔS°, T* = ΔH°/ΔS°-ийг тодорхойл",
      "Үл мэдэгдэх урвалын ΔH°, ΔS°-ийг ижил аргаар олж ангил", "Дүгнэлт: хэмжсэн ба хүснэгтийн утгыг харьцуул"],
    params: [
      { k: "rx", n: "Урвал (ампул)", opts: RK.map((k) => [k, RX[k].n]), v: "n2o4" },
      { k: "T", n: "Зуухны температур T", u: "K", min: 250, max: 1250, step: 5, v: 300 },
      { k: "pred", n: "Таамаг: аяндаа явагдах нөхцөл", opts: [["-", "— сонгоно уу —"]].concat(CK.map((c) => [c, CN[c]])), v: "-" },
    ],
    actions: [{ k: "meas", n: "Тэнцвэрийн K-г хэмжих", icon: "rec", pri: true }, { k: "prog", n: "Программт халаалт (6 цэг)", icon: "fire" },
      { k: "fit", n: "ΔH°, ΔS° тодорхойлох (шулуун)", icon: "zap" }, { k: "chk", n: "Таамгаа шалгах", icon: "eye" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "T, K", y: "ΔG°, кЖ/моль", type: "scatter", xr: [200, 1300], series: [{ n: "Хэмжсэн ΔG° = −RT·ln K", c: "#2563eb" }, { n: "Хүснэгтээр ΔH° − TΔS°", c: "#94a3b8" }],
      lines: [{ y: 0, n: "ΔG° = 0", c: "#64748b" }] },
    cols: ["Урвал", "T, K", "p, кПа", "K", "ΔG°, кЖ/моль"],
    view: { pos: [-0.2, 5.2, 15.2], target: [-0.2, 2.0, 0] },
    reset() { sd = newSeed(); unkGen(); Ta = +P.T; xi = 0; ms = {}; ft = {}; pr = {}; nm = 0; prog = null; done = false; setRx(); plotPts(); drawUi(); X.clearRows(); X.result(null); },
    onParam(k) {
      if (k === "rx") { const [lo] = bounds(P.rx); xi = lo; prog = null; setRx(); X.step(0); }
      if (k === "T") prog = null;
      plotPts(); dirty = true;
    },
    onAction(k) {
      if (k === "meas") measure(false); else if (k === "prog") progStart(); else if (k === "fit") fit(); else if (k === "chk") check(); else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      const Ts = +P.T; Ta += (Ts - Ta) * (1 - Math.exp(-2.2 * dt)); if (Math.abs(Ts - Ta) < 0.01) Ta = Ts;
      const [lo, hi] = bounds(P.rx), e = xe(); xi = clamp(xi + (e - xi) * (1 - Math.exp(-3 * dt)), lo, hi); if (Math.abs(e - xi) < 1e-7 * (hi - lo) + 1e-15) xi = e;
      if (prog) {
        const q = prog.q[prog.i];
        if (Math.abs(+P.T - q) > 0.1) X.setParam("T", q);
        else if (settled()) {
          measure(true); prog.i++;
          if (prog.i >= prog.q.length) { prog = null; X.note("Программ дууслаа — «ΔH°, ΔS° тодорхойлох»-ыг дарна уу"); } else { X.setParam("T", prog.q[prog.i]); plotPts(); }
        }
      }
      moveP(dt);
      if (gV(dt)) visual();
      if (Math.abs(Ta - lastTa) > 0.5) { lastTa = Ta; dirty = true; }
      if (dirty && gM(dt)) { dirty = false; drawMon(); }
    },
    read() {
      const o = comp(), lk = lnK(P.rx, Ta), ok = Math.abs(lk) <= 9.21, f = ft[P.rx];
      return [["Реакторын T", `${nf(Ta, 1)} K (${nf(Ta - 273.15, 1)} °C)`], ["Нийт даралт", nf(o.pt, 1), "кПа"],
        ["K (шинжилгээ)", ok ? sci(Math.exp(lk), 2) : lk > 0 ? "> 10⁴" : "< 10⁻⁴"], ["ΔG° = −RT·ln K", ok ? nf(-RG * Ta * lk / 1000, 2) : "—", "кЖ/моль"],
        ["Төлөв", settled() ? "тэнцвэрт" : "тогтворжиж байна"], ["Хэмжилт (энэ урвал)", String((ms[P.rx] || []).length)],
        ["Тааруулсан ΔH° / ΔS°", f ? `${sg(f[0], 1)} кЖ / ${sg(f[1], 1)} Ж/K` : "—"], ["T* = ΔH°/ΔS°", f ? nf(tstar(f[0], f[1]), 0) : "—", "K"]];
    },
    busy: () => !!prog || !settled(),
    snap: () => ({ sd, Ta, xi, ms, ft, pr, nm, pg: prog ? [prog.q, prog.i] : null, dn: done }),
    load(s) {
      if (!s || typeof s !== "object") return;
      sd = Math.round(num(s.sd, 1, 4294967295, sd)) >>> 0; unkGen(); Ta = num(s.Ta, 200, 1300, Ta);
      const [lo, hi] = bounds(P.rx); xi = num(s.xi, lo, hi, lo); ms = {}; ft = {}; pr = {};
      for (const k of RK) {
        const a = s.ms && Array.isArray(s.ms[k]) ? s.ms[k].slice(-14).filter(Array.isArray) : [];
        if (a.length) ms[k] = a.map((q) => [num(q[0], 200, 1300, 300), num(q[1], -1e4, 1e4, 0), num(q[2], -60, 60, 0)]);
        const f = s.ft && Array.isArray(s.ft[k]) ? s.ft[k] : null; if (f) ft[k] = [num(f[0], -1e4, 1e4, 0), num(f[1], -1e5, 1e5, 0), num(f[2], -1, 1, 0)];
        if (s.pr && (s.pr[k] === 0 || s.pr[k] === 1)) pr[k] = s.pr[k];
      }
      nm = Math.round(num(s.nm, 0, 1e6, 0)); done = s.dn === true;
      prog = Array.isArray(s.pg) && Array.isArray(s.pg[0]) ? { q: s.pg[0].slice(0, 6).map((v) => num(v, 250, 1250, 300)), i: Math.round(num(s.pg[1], 0, 6, 0)) } : null;
      if (prog && (!prog.q.length || prog.i >= prog.q.length)) prog = null;
      setRx(); plotPts(); drawUi();
    },
    dispose() {},
  };
  return I;
};

/* ======================= enth — хөөсөн аяган калориметр, ΔH = q/n, Гессийн хууль ======================= */
M.enth = (X) => {
  const P = X.p, CW = 4.184, TM = 30, TEND = 300, DT = 5;
  const DH = { r1: -44.51, r2: -55.84, r4: 25.69 }; DH.r3 = DH.r1 + DH.r2;
  const RN = { cal: "Тохируулга: халуун + хүйтэн ус (C_кал)", r1: "1) NaOH(s) → Na⁺(aq) + OH⁻(aq)", r2: "2) NaOH(aq) + HCl(aq) → NaCl(aq) + H₂O(l)",
    r3: "3) NaOH(s) + HCl(aq) → NaCl(aq) + H₂O(l)", r4: "NH₄NO₃(s) → NH₄⁺(aq) + NO₃⁻(aq)" };
  const SH = { cal: "Тохируулга", r1: "1) NaOH уусах", r2: "2) Саармагжих", r3: "3) NaOH(s) + HCl", r4: "NH₄NO₃ уусах" };
  const RKS = Object.keys(RN), SOLID = { r1: 1, r3: 1, r4: 1 }, NPL = 20;
  let sd = newSeed(), Tr = 21, Cc = 30, run = null, t = 0, nx = 0, res = {}, hd = NaN, dirtyB = true, endN = false, lk = null;
  function envGen() { const r = rng(sd ^ 0x2545f491); Tr = Math.round((20 + 3 * r()) * 100) / 100; Cc = Math.round((20 + 22 * r()) * 10) / 10; }
  function model(cf) {
    const h = cf.lid ? 0.08 : 0.45; let mw, Q = 0, tau, n = 0;
    if (cf.k === "cal") { mw = 2 * cf.V; tau = 4; }
    else if (cf.k === "r1") { mw = cf.V + cf.m; n = cf.m / 40.0; Q = -n * DH.r1 * 1e3; tau = 14; }
    else if (cf.k === "r2") { mw = 2 * cf.V; n = Math.min(1.0, cf.c) * cf.V / 1000; Q = -n * DH.r2 * 1e3; tau = 3; }
    else if (cf.k === "r3") { mw = cf.V + cf.m; n = cf.m / 40.0; Q = -(n * DH.r1 + Math.min(n, cf.c * cf.V / 1000) * DH.r2) * 1e3; tau = 14; }
    else { mw = cf.V + cf.m; n = cf.m / 80.04; Q = -n * DH.r4 * 1e3; tau = 20; }
    const C = mw * CW + Cc, kp = h / (cf.V * CW + Cc), u0 = (cf.T0 - cf.Tr) * Math.exp(-kp * TM);
    if (cf.k === "cal") Q = cf.V * CW * (cf.Th - (cf.Tr + u0));
    return { C, Q, tau, n, k: h / C, kp, u0, mw };
  }
  // T(t): холихоос өмнө өрөөний T руу удаан ойртоно; дараа нь C·dT/dt = (Q/τ)·e^(−s/τ) − h(T − T_өрөө)-ийн шийд
  function Tt(cf, md, tt) {
    if (tt <= TM) return cf.Tr + (cf.T0 - cf.Tr) * Math.exp(-md.kp * tt);
    const s = tt - TM, B = (md.Q / (md.C * md.tau)) / (md.k - 1 / md.tau);
    return cf.Tr + (md.u0 - B) * Math.exp(-md.k * s) + B * Math.exp(-s / md.tau);
  }
  const noiseAt = (i) => { const r = rng((sd ^ Math.imul(i + 7, 0x9e3779b1)) >>> 0); r(); return r.g(); };
  const Tread = (tt) => Math.round((run ? Tt(run.cf, run.md, tt) + 0.012 * noiseAt(Math.round(tt * 2)) : Tr - 0.25) * 100) / 100;
  const samples = (up) => { const a = []; for (let i = 0; i * DT <= up + 1e-9; i++) a.push([i * DT, Tread(i * DT)]); return a; };
  const spdAt = (tt) => (tt > TM - 4 && tt < TM + 10 ? 5 : 24);

  /* ---- 3D: соронзон хутгагч, хоёр давхар хөөсөн аяга, термометр, жин, халуун ус, самбар ---- */
  const CX = 0, CZ = 0.4, hp = X.hotplate(); X.add(hp.g, CX, 0, CZ); hp.set(0); X.tag(hp.g, "Соронзон хутгагч (халаалтгүй)");
  hp.g.children.forEach((o) => { if (o.geometry && o.geometry.type === "TorusGeometry") o.visible = false; }); // халаах ороомоггүй — зөвхөн хутгана
  const cupY = hp.topY + 0.02, cupM = own(X, "#f8fafc", { r: 0.95, op: 0.3, side: true }), cupP = [[0, 0], [0.5, 0], [0.68, 1.6], [0.72, 1.62]];
  const cup1 = X.lathe(cupP, cupM, { seg: 36 }); cup1.renderOrder = 2; X.add(cup1, CX, cupY, CZ); X.tag(cup1, "Хөөсөн (полистирол) хоёр давхар аяга");
  const cup2 = X.lathe(cupP.map(([r, y]) => [r * 0.93, y + 0.05]), cupM, { seg: 36 }); cup2.renderOrder = 2; X.add(cup2, CX, cupY, CZ);
  const liqM = own(X, "#38bdf8", { op: 0.85, r: 0.1 }), liq = X.cyl(0.58, 0.45, 1, liqM, { seg: 32 }); liq.renderOrder = 1; X.add(liq, CX, cupY + 0.06, CZ); X.tag(liq, "Уусмал");
  const bar = X.box(0.32, 0.05, 0.07, "#f8fafc"); X.add(bar, CX, cupY + 0.08, CZ); X.tag(bar, "Соронзон хутгуур");
  const lid = X.cyl(0.78, 0.78, 0.06, "#e5e7eb", { r: 0.9 }); X.add(lid, CX, cupY + 1.63, CZ); X.tag(lid, "Таг (дулаан алдагдлыг бууруулна)");
  const probe = X.cyl(0.025, 0.025, 1.75, "#cbd5e1", { m: 0.6 }); X.add(probe, CX + 0.22, cupY + 0.22, CZ + 0.05); X.tag(probe, "Термометрийн мэдрэгч");
  const thm = X.device({ w: 1.9, h: 1.05, d: 1.2, label: "Дижитал термометр", labelY: 0.2, screen: { w: 1.5, h: 0.56, y: 0.68, px: 320, bg: "#0b1220", fg: "#7dffb2" } });
  X.add(thm.g, 2.25, 0, 0.9); X.tag(thm.g, "Дижитал термометр (0.01 °C)"); X.wire([CX + 0.22, cupY + 1.95, CZ + 0.05], [1.55, 0.8, 0.9], "#111827", { sag: 0.5 });
  const bal = X.device({ w: 1.6, h: 0.45, d: 1.6, color: "#f1f5f9", screen: { w: 1.0, h: 0.24, y: 0.26, px: 220 } }); X.add(bal.g, -2.7, 0, 0.9); X.tag(bal.g, "Электрон жин (0.01 г)");
  X.add(X.cyl(0.55, 0.55, 0.04, "#cbd5e1", { m: 0.7, r: 0.3 }), -2.7, 0.45, 0.9); X.add(X.box(0.74, 0.05, 0.5, "#e2e8f0"), -2.7, 0.49, 0.9);
  const pim = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#f8fafc", { r: 0.6 }), NPL, null, "#f8fafc"); X.tag(pim, "Хатуу бодисын мөхлөг");
  const vrp = rng(1357), PB = [], PC = [];
  for (let i = 0; i < NPL; i++) {
    PB.push([-2.7 + (vrp() - 0.5) * 0.55, 0.57, 0.9 + (vrp() - 0.5) * 0.32]);
    const a = vrp() * TAU, r = Math.sqrt(vrp()) * 0.34; PC.push([CX + Math.cos(a) * r, cupY + 0.12, CZ + Math.sin(a) * r]);
  }
  const hp2 = X.hotplate(); X.add(hp2.g, -4.95, 0, -0.6); hp2.set(0.55); X.tag(hp2.g, "Халаагч");
  const hot = X.vessel("beaker", { r: 0.55, h: 1.3, color: "#dbeafe", op: 0.45, level: 0.62 }); X.add(hot.g, -4.95, hp2.topY, -0.6); X.tag(hot.g, "Халуун ус (тохируулгад)");
  X.bubbles({ parent: hot.g, r: 0.32, y0: 0.06, y1: () => hot.y, size: 0.02, n: 16, speed: 0.9, rate: 0.35 });
  const gc = X.vessel("cyl", { r: 0.2, h: 2.2, color: "#e0f2fe", op: 0.5, level: 0.45, marks: 10 }); X.add(gc.g, -1.5, 0, -1.0); X.tag(gc.g, "Хэмжээст цилиндр 100 мл");
  [["NaOH\n(хатуу)", "#f8fafc"], ["NaOH\n1.0 M", "#e0f2fe"], ["HCl\n(aq)", "#fef9c3"], ["NH₄NO₃\n(хатуу)", "#f1f5f9"]].forEach(([l], i) => {
    const b = X.bottle({ label: l, amber: i % 2 === 1 ? false : undefined, color: i === 2 ? "#7c2d12" : "#8a5a2b" }); X.add(b, -3.6 + i * 0.9, 0, -2.4); X.tag(b, l.replace("\n", " "));
  });
  // асгах аяга ба урсгал (тохируулга, саармагжуулалт)
  const pour = X.vessel("beaker", { r: 0.32, h: 0.8, color: "#dbeafe", op: 0.5, level: 0.6 }); pour.g.visible = false; X.g.add(pour.g); pour.g.position.set(CX - 0.95, cupY + 1.9, CZ); pour.g.rotation.z = -1.9;
  const stream = X.cyl(0.03, 0.03, 1, own(X, "#bfdbfe", { op: 0.65 })); stream.visible = false; X.add(stream, CX - 0.2, cupY + 0.5, CZ);
  const bd = board(X, 4.0, 2.6, 0.3, { bg: "#f8fafc" }); X.add(bd.g, 4.55, 0, -0.9, -0.26); X.tag(bd.scr.mesh, "Гессийн хуулийн энергийн диаграмм");
  X.label("Калориметр", [CX, cupY + 2.2, CZ]);

  function pellets() {
    const k = run ? run.cf.k : P.run, m = run ? run.cf.m : +P.m, nv = SOLID[k] ? clamp(Math.round(3 + m * 3.4), 3, NPL) : 0, s = run ? t - TM : -9, tau = run ? run.md.tau : 14;
    for (let i = 0; i < NPL; i++) {
      if (i >= nv) { hide(pim, i); continue; }
      const b = PB[i], c = PC[i];
      if (s < -2) put(pim, i, b[0], b[1], b[2], 0.05);
      else if (s < 1) { const u = clamp((s + 2) / 3, 0, 1); put(pim, i, lerp(b[0], c[0], u), lerp(b[1], c[1], u) + Math.sin(u * Math.PI) * 1.4, lerp(b[2], c[2], u), 0.05); }
      else { const f = Math.exp(-s / tau); if (f < 0.03) hide(pim, i); else put(pim, i, c[0], c[1], c[2], 0.05 * Math.cbrt(f)); }
    }
    U(pim);
  }
  function scene(rt) {
    const k = run ? run.cf.k : P.run, V = run ? run.cf.V : +P.V, two = k === "cal" || k === "r2", s = run ? t - TM : -9;
    const vol = V + (two ? V * clamp(s / 3, 0, 1) : 0) + (SOLID[k] ? (run ? run.cf.m : +P.m) * 0.5 : 0);
    liq.scale.y = Math.max(0.02, Math.min(1.5, 1.55 * vol / 220));
    const pv = two && s > -2.5 && s < 4; pour.g.visible = pv; stream.visible = two && s >= 0 && s < 3;
    if (pv) { pour.setLevel(0.6 * (1 - clamp(s / 3, 0, 1))); pour.setColor(k === "cal" ? "#fecaca" : "#e0f2fe", 0.55); }
    if (stream.visible) { stream.position.y = cupY + 0.06 + liq.scale.y; stream.scale.y = Math.max(0.05, 1.6 - liq.scale.y); }
    lid.visible = run ? run.cf.lid : !!P.lid; bar.rotation.y += (run && t < TEND ? 14 : 0) * rt;
    hot.setLevel(k === "cal" && run && s > 0 ? 0.62 - 0.25 * clamp(s / 3, 0, 1) : 0.62);
    pellets();
  }
  function screens() {
    thm.scr.set([`${nf(Tread(t), 2)} °C`, run ? `t = ${nf(t, 0)} с` : "t = —", run ? (t < TM ? "суурь шугам" : t < TEND ? "бичиж байна" : "дууссан") : "бэлэн"]);
    bal.scr.set([`${(SOLID[P.run] ? +P.m : 0).toFixed(2)} г`]);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Гессийн хууль: NaOH(s) + HCl(aq) → NaCl(aq) + H₂O(l)", 28, 40, { f: F(30, 800) });
      const s = 3.5, y0 = 120, y1 = y0 + 44.5 * s, y2 = y0 + 100.3 * s, v = (o) => (o ? `${nf(o.dH, 1)} кЖ/моль` : "?");
      [[y0, "NaOH(s) + H⁺(aq) + Cl⁻(aq)"], [y1, "Na⁺(aq) + OH⁻(aq) + H⁺(aq) + Cl⁻(aq)"], [y2, "Na⁺(aq) + Cl⁻(aq) + H₂O(l)"]].forEach(([y, l]) => {
        line(c, 40, y, 560, y, "#0f172a", 4); txt(c, l, 50, y - 16, { f: F(20, 700), c: "#334155" });
      });
      arrow(c, 130, y0 + 4, 130, y1 - 4, "#2563eb", 4); txt(c, "ΔH₁ = " + v(res.r1), 142, (y0 + y1) / 2 + 6, { f: F(21, 800), c: "#1d4ed8" });
      arrow(c, 130, y1 + 4, 130, y2 - 4, "#0891b2", 4); txt(c, "ΔH₂ = " + v(res.r2), 142, (y1 + y2) / 2 + 6, { f: F(21, 800), c: "#0e7490" });
      arrow(c, 470, y0 + 4, 470, y2 - 4, "#dc2626", 5); txt(c, "ΔH₃ = " + v(res.r3), 480, (y0 + y2) / 2 + 30, { f: F(21, 800), c: "#b91c1c", a: "left" });
      const x = 640; let y = 120; txt(c, "Хэмжсэн / лавлах", x, y - 26, { f: F(22, 800) });
      const kv = (a, b, col) => { txt(c, a, x, y, { f: F(20, 700), c: "#475569" }); txt(c, b, W - 26, y, { f: F(21, 800), c: col || "#0f172a", a: "right" }); y += 42; };
      kv("C_кал", res.cal ? `${nf(res.cal.C, 1)} Ж/K` : "—");
      kv("ΔH₁", `${res.r1 ? nf(res.r1.dH, 1) : "—"} / ${nf(DH.r1, 1)}`); kv("ΔH₂", `${res.r2 ? nf(res.r2.dH, 1) : "—"} / ${nf(DH.r2, 1)}`);
      kv("ΔH₃", `${res.r3 ? nf(res.r3.dH, 1) : "—"} / ${nf(DH.r3, 1)}`); kv("ΔH (NH₄NO₃)", `${res.r4 ? sg(res.r4.dH, 1) : "—"} / ${sg(DH.r4, 1)}`);
      if (Number.isFinite(hd)) { kv("ΔH₁ + ΔH₂", nf(res.r1.dH + res.r2.dH, 1)); kv("Зөрүү ΔH₃-аас", nf(hd, 1) + " %", hd <= 5 ? "#15803d" : "#dc2626"); }
      txt(c, "кЖ/моль · q = −(m·c + C_кал)·ΔT,  ΔH = q/n", x, H - 30, { f: F(17, 600), c: "#64748b" });
    });
  }
  function analyse() {
    const pts = samples(TEND), base = pts.filter((p) => p[0] < TM), T0m = base.reduce((s, p) => s + p[1], 0) / base.length, post = pts.filter((p) => p[0] > TM);
    const ex = run.md.Q >= 0 ? Math.max(...post.map((p) => p[1])) : Math.min(...post.map((p) => p[1])), tE = post.find((p) => p[1] === ex)[0];
    const tail = post.filter((p) => p[0] >= tE + 30), f = tail.length >= 4 ? X.linfit(tail) : null, Tx = f ? f.a * TM + f.b : ex;
    return { T0m, Tx, dT: Tx - T0m, f };
  }
  function record() {
    if (!run || t < TEND) { X.note(run ? "Бичлэг дуусаагүй — 300 с хүртэл хүлээнэ үү" : "Эхлээд «Холих (эхлүүлэх)»-ийг дарж хэмжилт хийнэ үү", true); return; }
    const { cf, md } = run, A = analyse(), k = cf.k;
    X.plotSet(1, A.f ? [[TM, +A.Tx.toFixed(3)], [TEND, +(A.f.a * TEND + A.f.b).toFixed(3)]] : []);
    if (Math.abs(A.dT) < 0.05) { X.note("ΔT хэт бага — масс эсвэл концентрацийг нэмнэ үү", true); return; }
    if (k === "cal") {
      const qh = cf.V * CW * (cf.Th - A.Tx), C = (qh - cf.V * CW * (A.Tx - A.T0m)) / A.dT;
      res.cal = { C: +C.toFixed(2), dT: +A.dT.toFixed(3), qh: Math.round(qh), V: cf.V, Th: cf.Th, Tf: +A.Tx.toFixed(2), T0: +A.T0m.toFixed(2) };
      X.row([SH.cal, `${cf.V} мл ${nf(cf.Th, 0)} °C + ${cf.V} мл ${nf(A.T0m, 1)} °C`, "—", +A.dT.toFixed(2), Math.round(qh), `C = ${nf(C, 1)} Ж/K`]);
      X.note(`Калориметрийн тогтмол C_кал = ${nf(C, 1)} Ж/K (T_f = ${nf(A.Tx, 2)} °C, экстраполяцаар)`); X.step(0);
    } else {
      const Cu = res.cal ? res.cal.C : 0, q = -(md.mw * CW + Cu) * A.dT, dH = q / md.n / 1000;
      res[k] = { dH: +dH.toFixed(3), n: +md.n.toFixed(5), dT: +A.dT.toFixed(3), Cu: +Cu.toFixed(2), mw: +md.mw.toFixed(2), q: Math.round(q) };
      const cmp = k === "r1" ? `${cf.m} г NaOH + ${cf.V} мл H₂O` : k === "r2" ? `${cf.V} мл NaOH 1.0 M + ${cf.V} мл HCl ${cf.c} M`
        : k === "r3" ? `${cf.m} г NaOH + ${cf.V} мл HCl ${cf.c} M` : `${cf.m} г NH₄NO₃ + ${cf.V} мл H₂O`;
      X.row([SH[k], cmp, +md.n.toFixed(4), +A.dT.toFixed(2), Math.round(q), +dH.toFixed(1)]);
      let w = ""; if (!res.cal) w = " — C_кал-гүй (0) тооцлоо: эхлээд тохируулга хийнэ үү";
      if (k === "r3" && cf.c * cf.V / 1000 < md.n) w += " — HCl дутуу: илүүдэл NaOH зөвхөн уусна";
      if (k === "r2" && cf.c < 1.0) w += " — HCl хязгаарлагч бодис";
      X.note(`ΔH = ${sg(dH, 1)} кЖ/моль (лавлах ${sg(DH[k], 1)})${w}`, !!w && !res.cal); X.step(k === "r4" ? 5 : k === "r1" ? 1 : k === "r2" ? 2 : 3);
    }
    lk = k; calcUI(); dirtyB = true;
  }
  // сүүлийн бүртгэлийн тооцоог алхам алхмаар (зөвхөн тоо, хэрэглэгчийн текст алга)
  function calcUI() {
    const o = lk && res[lk], row = (a, v) => `<tr><td style="padding:3px 6px;color:#475569">${a}</td><td style="padding:3px 6px;font-weight:700">${v}</td></tr>`;
    if (!o) { X.ui(`<p style="margin:0"><b>Тооцоо</b> — бичлэг дуусмагц «ΔT ба ΔH-ийг тооцоолж бүртгэх»-ийг дарахад алхам бүр энд гарна.</p>`); return; }
    let h;
    if (lk === "cal") {
      h = row("T<sub>х</sub> (суурь) → T<sub>f</sub> (экстраполяц)", `${nf(o.T0, 2)} → ${nf(o.Tf, 2)} °C, ΔT = ${sg(o.dT, 2)} K`) +
        row("q<sub>h</sub> = m<sub>h</sub>·c·(T<sub>h</sub> − T<sub>f</sub>)", `${nf(o.V, 0)} г × 4.184 × (${nf(o.Th, 1)} − ${nf(o.Tf, 2)}) = ${nf(o.qh, 0)} Ж`) +
        row("C<sub>кал</sub> = (q<sub>h</sub> − m<sub>х</sub>·c·ΔT) / ΔT", `${nf(o.C, 1)} Ж/K`);
    } else {
      const e = Math.abs(o.dH - DH[lk]) / Math.abs(DH[lk]) * 100;
      h = row("ΔT (холих агшин руу экстраполяц)", `${sg(o.dT, 2)} K`) +
        row("m·c + C<sub>кал</sub>", `${nf(o.mw, 1)} г × 4.184 + ${nf(o.Cu, 1)} = ${nf(o.mw * CW + o.Cu, 1)} Ж/K`) +
        row("q = −(m·c + C<sub>кал</sub>)·ΔT", `${nf(o.q, 0)} Ж`) + row("n (хязгаарлагч бодис)", `${nf(o.n, 4)} моль`) +
        row("ΔH = q / n", `${sg(o.dH, 1)} кЖ/моль (лавлах ${sg(DH[lk], 1)}, зөрүү ${nf(e, 1)}%)`);
    }
    X.ui(`<p style="margin:0 0 4px;font-weight:700">Тооцоо — ${esc(SH[lk])}</p><table style="width:100%;border-collapse:collapse;font-size:12px">${h}</table>`);
  }
  function hess() {
    const a = res.r1, b = res.r2, c = res.r3;
    if (!a || !b || !c) { X.note("Гессийн хуулийг шалгахад 1, 2, 3-р урвалыг бүгдийг хэмжинэ үү", true); return; }
    const sum = a.dH + b.dH; hd = Math.abs(sum - c.dH) / Math.abs(c.dH) * 100;
    X.row(["Гесс: ΔH₁ + ΔH₂", "1) + 2)", "—", "—", "—", +sum.toFixed(1)]); X.row(["ΔH₃ (шууд хэмжсэн)", "3)", c.n, c.dT, "—", +c.dH.toFixed(1)]);
    X.note(`ΔH₁ + ΔH₂ = ${nf(sum, 1)}, ΔH₃ = ${nf(c.dH, 1)} кЖ/моль — зөрүү ${nf(hd, 1)}%`, hd > 5); X.step(4); dirtyB = true;
  }
  function summary() {
    const e = (k) => (res[k] ? Math.abs(res[k].dH - DH[k]) / Math.abs(DH[k]) : NaN), eC = res.cal ? Math.abs(res.cal.C - Cc) / Cc : NaN;
    const c0 = eC <= 0.25, c1 = e("r1") <= 0.07, c2 = e("r2") <= 0.07, c3 = e("r3") <= 0.07, cH = hd <= 5, c4 = !!res.r4 && res.r4.dH > 0 && e("r4") <= 0.15;
    const cU = ["r1", "r2", "r3"].every((k) => res[k] && res[k].Cu > 0);
    const sc = (c0 ? 15 : 0) + (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (cH ? 20 : 0) + (c4 ? 10 : 0) + (cU ? 10 : 0);
    const L1 = (k, n) => `${tick(e(k) <= (k === "r4" ? 0.15 : 0.07))} ${n}: ${res[k] ? sg(res[k].dH, 1) : "—"} кЖ/моль (лавлах ${sg(DH[k], 1)}${res[k] ? `, зөрүү ${nf(e(k) * 100, 1)}%` : ""})<br>`;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` +
      `${tick(c0)} Калориметрийн тогтмол C_кал = ${res.cal ? nf(res.cal.C, 1) : "—"} Ж/K (жинхэнэ ${nf(Cc, 1)} Ж/K — сургалтын, ±25%)<br>` +
      L1("r1", "ΔH₁ — NaOH(s)-ийн уусалт") + L1("r2", "ΔH₂ — саармагжуулалт") + L1("r3", "ΔH₃ — NaOH(s) + HCl(aq)") +
      `${tick(cH)} Гессийн хууль: ΔH₁ + ΔH₂ = ${res.r1 && res.r2 ? nf(res.r1.dH + res.r2.dH, 1) : "—"} ба ΔH₃ = ${res.r3 ? nf(res.r3.dH, 1) : "—"} кЖ/моль, зөрүү ${nf(hd, 1)}% (≤ 5%)<br>` +
      L1("r4", "NH₄NO₃-ийн уусалт (эндотерм, ΔH > 0)") +
      `${tick(cU)} C_кал-ыг 1–3-р урвалын тооцоонд ашигласан<br><small>Алдааны эх үүсвэр: аяга ба тагийн дулаан алдагдал, уусмалын c ≈ 4.18 Ж/(г·K) ба ρ ≈ 1.00 г/мл гэсэн ойролцоолол, NaOH чийг шингээх.</small>`);
    X.step(5); return sc;
  }

  const gS = gate(6), gB = gate(2);
  const I = {
    title: "Энтальпийн өөрчлөлт: хөөсөн аяган калориметр ба Гессийн хууль",
    goal: "Хөөсөн аяган калориметрийн <b>тогтмол C<sub>кал</sub></b>-ыг халуун, хүйтэн ус холих аргаар тодорхойлж; NaOH-ийн <b>уусалт</b>, NaOH ба HCl-ийн <b>саармагжуулалт</b>, " +
      "хатуу NaOH ба HCl-ийн урвал, NH₄NO₃-ийн (эндотерм) уусалтын T–t муруйг бичиж, ΔT-г холих агшин руу экстраполяцлан <b>q = −(m·c + C<sub>кал</sub>)·ΔT</b>, " +
      "<b>ΔH = q/n</b>-ийг тооцох; <b>Гессийн хуулиар</b> ΔH₁ + ΔH₂ = ΔH₃ гэдгийг шалгах.",
    kit: ["Хөөсөн (полистирол) хоёр давхар аяга, таг", "Дижитал термометр (0.01 °C) ба мэдрэгч", "Соронзон хутгагч, хутгуур", "Электрон жин (0.01 г)", "Хэмжээст цилиндр 100 мл",
      "Халаагч ба халуун ус (35–70 °C)", "NaOH (хатуу), NaOH 1.0 M, HCl 0.5–2.0 M, NH₄NO₃ (хатуу)", "Секундомер: 30 с суурь шугам, 300 с хүртэл бичлэг"],
    theory: "<p><b>Калориметр:</b> хөөсөн аяга дулаан муу дамжуулдаг, тогтмол даралттай тул ялгарсан дулаан q<sub>p</sub> = ΔH. Урвалын дулааныг уусмал ба аяга шингээнэ: " +
      "q<sub>урвал</sub> = −(m·c·ΔT + C<sub>кал</sub>·ΔT), ΔH = q<sub>урвал</sub>/n, n — хязгаарлагч бодисын моль. Уусмалын c ≈ 4.184 Ж/(г·K), ρ ≈ 1.00 г/мл (ойролцоолол).</p>" +
      "<p><b>Калориметрийн тогтмол:</b> V мл хүйтэн ус (T<sub>х</sub>) байгаа аяганд V мл халуун ус (T<sub>h</sub>) хийнэ: " +
      "C<sub>кал</sub> = [m<sub>h</sub>·c·(T<sub>h</sub> − T<sub>f</sub>) − m<sub>х</sub>·c·(T<sub>f</sub> − T<sub>х</sub>)] / (T<sub>f</sub> − T<sub>х</sub>).</p>" +
      "<p><b>Экстраполяц:</b> урвал агшин зуур явагддаггүй, аяга бага зэрэг дулаан алддаг тул оргилын утгыг биш, оргилын дараах шулуун хэсгийг холих агшин (t = 30 с) руу " +
      "үргэлжлүүлж T<sub>f</sub>-г авна (графикийн тасархай шугам).</p>" +
      "<p><b>Гессийн хууль:</b> урвалын дулаан замаас үл хамаарна. (1) NaOH(s) → Na⁺(aq) + OH⁻(aq), ΔH₁ = −44.5; (2) OH⁻(aq) + H⁺(aq) → H₂O(l), ΔH₂ = −55.8; " +
      "(3) NaOH(s) + H⁺(aq) → Na⁺(aq) + H₂O(l), ΔH₃ = ΔH₁ + ΔH₂ = −100.3 кЖ/моль (ΔH<sub>f</sub>°-ийн хүснэгт, 298 K, шингэрүүлсэн уусмал). NH₄NO₃-ийн уусалт эндотерм: " +
      "ΔH = +25.7 кЖ/моль — уусмал хөрнө. Калориметрийн жинхэнэ тогтмол, дулаан алдагдал, өрөөний температур — сургалтын утга.</p>",
    safety: "NaOH (хатуу ба уусмал), HCl — идэмхий: хамгаалах шил, бээлий заавал. NaOH-ийн мөхлөгийг халбагаар, хурдан жинлэнэ (агаарын чийг шингээнэ); усанд уусахад их дулаан " +
      "ялгардаг тул бага багаар хийж хутгана. Хүчил шингэлэхдээ үргэлж хүчлийг усанд хийнэ, эсрэгээр хэзээ ч биш. Халуун ус (≤ 70 °C) — түлэгдэхээс болгоомжил. " +
      "Асгарсан хүчил/шүлтийг их усаар угааж саармагжуулна; хаягдал уусмалыг саармагжуулж зориулалтын саванд асгана.",
    steps: ["Халуун, хүйтэн усыг холиж калориметрийн тогтмол C_кал-ыг тодорхойл", "NaOH(s)-ийн уусалтын дулаан ΔH₁-ийг хэмж", "NaOH(aq) + HCl(aq) саармагжуулалтын ΔH₂-ийг хэмж",
      "NaOH(s) + HCl(aq) урвалын ΔH₃-ийг хэмж", "Гессийн хуулиар ΔH₁ + ΔH₂-ийг ΔH₃-тай харьцуул", "NH₄NO₃-ийн уусалтыг (эндотерм) хэмжиж дүгнэ"],
    params: [
      { k: "run", n: "Туршилт", opts: RKS.map((k) => [k, RN[k]]), v: "cal" },
      { k: "m", n: "Хатуу бодисын масс", u: "г", min: 0.5, max: 5, step: 0.1, v: 2 },
      { k: "V", n: "Ус / уусмалын эзлэхүүн (хэсэг бүр)", u: "мл", min: 25, max: 100, step: 5, v: 50 },
      { k: "c", n: "HCl-ийн концентраци", u: "M", min: 0.5, max: 2, step: 0.1, v: 1 },
      { k: "Th", n: "Халуун усны температур (тохируулга)", u: "°C", min: 35, max: 70, step: 1, v: 55 },
      { k: "lid", n: "Таг ба хоёр давхар аяга", bool: true, v: true },
    ],
    actions: [{ k: "go", n: "Холих (эхлүүлэх)", icon: "drop", pri: true }, { k: "rec", n: "ΔT ба ΔH-ийг тооцоолж бүртгэх", icon: "rec" },
      { k: "hess", n: "Гессийн хуулиар шалгах", icon: "zap" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с", y: "T, °C", type: "line", xr: [0, TEND], series: [{ n: "T (термометр)", c: "#e11d48" }, { n: "Экстраполяц", c: "#0f172a" }], lines: [{ x: TM, n: "холих", c: "#64748b" }] },
    cols: ["Туршилт", "Найрлага", "n, моль", "ΔT, K", "q, Ж", "ΔH, кЖ/моль"],
    view: { pos: [-0.1, 5.6, 15.0], target: [-0.1, 1.5, 0] },
    reset() { sd = newSeed(); envGen(); run = null; t = 0; nx = 0; res = {}; hd = NaN; endN = false; lk = null; dirtyB = true; X.plotClear(); X.clearRows(); X.result(null); calcUI(); screens(); scene(0); },
    onParam(k) { if (!run || t >= TEND) screens(); if (k === "run" && run && t >= TEND) { run = null; t = 0; } scene(0); },
    onAction(k) {
      if (k === "go") {
        if (run && t < TEND) { X.note("Хэмжилт явагдаж байна — дуустал хүлээнэ үү", true); return; }
        const cf = { k: P.run, m: +P.m, V: +P.V, c: +P.c, Th: +P.Th, lid: !!P.lid, Tr, T0: Math.round((Tr - 0.25) * 100) / 100 };
        run = { cf, md: model(cf) }; t = 0; nx = 0; endN = false; X.plotSet(0, []); X.plotSet(1, []);
        X.note(`${RN[cf.k]}: 30 с суурь шугам бичээд холино`);
      } else if (k === "rec") record(); else if (k === "hess") hess(); else if (k === "res") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && t < TEND) {
        t = Math.min(TEND, t + dt * spdAt(t));
        while (nx * DT <= t + 1e-9 && nx * DT <= TEND) { X.plot(0, nx * DT, Tread(nx * DT)); nx++; }
        if (t >= TEND && !endN) { endN = true; X.note("Бичлэг дууслаа (300 с) — «ΔT ба ΔH-ийг тооцоолж бүртгэх»-ийг дарна уу"); }
      }
      scene(dt);
      if (gS(dt)) screens();
      if (dirtyB && gB(dt)) { dirtyB = false; drawBoard(); }
    },
    read() {
      const st = run ? (t < TM ? "суурь шугам" : t < TEND ? "холисон — бичиж байна" : "дууссан") : "бэлэн";
      const v = (k) => (res[k] ? sg(res[k].dH, 1) : "—");
      return [["Температур", nf(Tread(t), 2), "°C"], ["Хугацаа", run ? nf(t, 0) : "—", "с"], ["Төлөв", st], ["C_кал (хэмжсэн)", res.cal ? nf(res.cal.C, 1) : "—", "Ж/K"],
        ["ΔH₁ (NaOH уусах)", v("r1"), "кЖ/моль"], ["ΔH₂ (саармагжих)", v("r2"), "кЖ/моль"], ["ΔH₃ (NaOH(s) + HCl)", v("r3"), "кЖ/моль"], ["ΔH (NH₄NO₃)", v("r4"), "кЖ/моль"]];
    },
    busy: () => !!run && t < TEND,
    snap: () => ({ sd, run: run ? run.cf : null, t, res, hd: Number.isFinite(hd) ? hd : null, lk }),
    load(s) {
      if (!s || typeof s !== "object") return;
      sd = Math.round(num(s.sd, 1, 4294967295, sd)) >>> 0; envGen();
      const r = s.run && typeof s.run === "object" ? s.run : null;
      if (r) {
        const cf = { k: oneOf(r.k, RKS, "cal"), m: num(r.m, 0.5, 5, 2), V: num(r.V, 25, 100, 50), c: num(r.c, 0.5, 2, 1), Th: num(r.Th, 35, 70, 55),
          lid: r.lid !== false, Tr: num(r.Tr, 15, 30, Tr), T0: num(r.T0, 15, 30, Tr) };
        run = { cf, md: model(cf) }; t = num(s.t, 0, TEND, 0); nx = Math.floor(t / DT + 1e-9) + 1; endN = t >= TEND;
        X.plotSet(0, samples(t));
      } else { run = null; t = 0; nx = 0; }
      res = {}; const rs = s.res && typeof s.res === "object" ? s.res : {};
      const c0 = rs.cal && typeof rs.cal === "object" ? rs.cal : null;
      if (c0) res.cal = { C: num(c0.C, -1e4, 1e4, 0), dT: num(c0.dT, -100, 100, 0), qh: num(c0.qh, -1e7, 1e7, 0), V: num(c0.V, 0, 200, 0), Th: num(c0.Th, 0, 100, 0),
        Tf: num(c0.Tf, -50, 150, 0), T0: num(c0.T0, -50, 150, 0) };
      for (const k of ["r1", "r2", "r3", "r4"]) {
        const o = rs[k]; if (!o || typeof o !== "object") continue;
        res[k] = { dH: num(o.dH, -1e4, 1e4, 0), n: num(o.n, 0, 10, 0), dT: num(o.dT, -100, 100, 0), Cu: num(o.Cu, -1e4, 1e4, 0), mw: num(o.mw, 0, 1000, 0), q: num(o.q, -1e7, 1e7, 0) };
      }
      hd = s.hd == null ? NaN : num(s.hd, 0, 1e6, NaN); lk = oneOf(s.lk, RKS, null); if (lk && !res[lk]) lk = null;
      calcUI(); dirtyB = true; screens(); scene(0);
    },
    dispose() {},
  };
  return I;
};

/* ======================= entr — S = k·ln W, хий холилдох, фазын шилжилтийн ΔS, урвалын ΔS° ======================= */
M.entr = (X) => {
  const P = X.p, NMAX = LOW() ? 48 : 100, NPH = LOW() ? 27 : 64, GS = Math.round(Math.cbrt(NPH)), PRAD = 0.085;
  const BXC = -2.1, BX0 = BXC - 2.5, BX1 = BXC + 2.5, BY0 = 0.32, BY1 = 2.72, BZ = 1.0;
  const SCN = { box: "Бөөмсийг хайрцагт тараах", mix: "Хоёр хий холилдох", phase: "Хайлах ба ууршихад (H₂O)", rxn: "Урвалын ΔS° (S°-оос)" }, SK = Object.keys(SCN);
  // H₂O: C_p (Ж/(моль·K)), ΔH (Ж/моль), S°(l, 298.15 K) = 69.91
  const CS = 37.7, CL = 75.3, CG = 33.6, HF = 6010, HV = 40650, TF = 273.15, TB = 373.15, T0 = 250, TMAX = 420, SPH = 20;
  const SL298 = 69.91, SL273 = SL298 - CL * Math.log(298.15 / TF), SS273 = SL273 - HF / TF, SL373 = SL273 + CL * Math.log(TB / TF), SG373 = SL373 + HV / TB;
  const Q1 = CS * (TF - T0), Q2 = Q1 + HF, Q3 = Q2 + CL * (TB - TF), Q4 = Q3 + HV;
  const SR = {
    h2o: { n: "2H₂(g) + O₂(g) → 2H₂O(l)", s: [["H₂", -2, 130.68, "g", "#e2e8f0"], ["O₂", -1, 205.14, "g", "#ef4444"], ["H₂O", 2, 69.91, "l", "#3b82f6"]] },
    caco3: { n: "CaCO₃(s) → CaO(s) + CO₂(g)", s: [["CaCO₃", -1, 92.9, "s", "#f8fafc"], ["CaO", 1, 39.75, "s", "#a8a29e"], ["CO₂", 1, 213.74, "g", "#64748b"]] },
    nh3: { n: "N₂(g) + 3H₂(g) → 2NH₃(g)", s: [["N₂", -1, 191.61, "g", "#3b82f6"], ["H₂", -3, 130.68, "g", "#e2e8f0"], ["NH₃", 2, 192.45, "g", "#a855f7"]] },
    nh4cl: { n: "NH₄Cl(s) → NH₃(g) + HCl(g)", s: [["NH₄Cl", -1, 94.6, "s", "#f1f5f9"], ["NH₃", 1, 192.45, "g", "#a855f7"], ["HCl", 1, 186.91, "g", "#22c55e"]] },
    hcl: { n: "H₂(g) + Cl₂(g) → 2HCl(g)", s: [["H₂", -1, 130.68, "g", "#e2e8f0"], ["Cl₂", -1, 223.07, "g", "#a3e635"], ["HCl", 2, 186.91, "g", "#22c55e"]] },
    co2: { n: "C(графит) + O₂(g) → CO₂(g)", s: [["C", -1, 5.74, "s", "#1f2937"], ["O₂", -1, 205.14, "g", "#ef4444"], ["CO₂", 1, 213.74, "g", "#64748b"]] },
    n2o4: { n: "2NO₂(g) → N₂O₄(g)", s: [["NO₂", -2, 240.06, "g", "#b45309"], ["N₂O₄", 1, 304.29, "g", "#fde68a"]] },
  };
  const RXK = Object.keys(SR), PRN = { "+": "ΔS° > 0 (эмх замбараагүй байдал өснө)", 0: "ΔS° ≈ 0 (|ΔS°| < 40 Ж/K)", "−": "ΔS° < 0 (эмх цэгц өснө)" };
  const dS = (k) => SR[k].s.reduce((a, [, nu, s]) => a + nu * s, 0), dng = (k) => SR[k].s.reduce((a, [, nu, , ph]) => a + (ph === "g" ? nu : 0), 0);
  const signOf = (v) => (v > 40 ? "+" : v < -40 ? "−" : "0");
  let sd = newSeed(), R = rng(sd), N = 20, open = false, hist = [], hN = {}, auto = 0, autoT = 0, tO = 0, lnWt = [], mixMax = 0, plotT = 0;
  let Qh = 0, Eel = 0, heat = false, tP = 0, pl = [null, null, null, null], phPts = [], phT = 0, eta = 0.98, rxd = {}, shown = "r", dirty = true, partY = 0;
  const pos = new Float32Array(NMAX * 3), vel = new Float32Array(NMAX * 3), typ = new Int8Array(NMAX);

  /* ---- 3D ---- */
  X.add(X.rbox(5.6, 0.3, 2.6, 0.06, "#334155", { r: 0.5 }), BXC, 0, 0);
  const boxG = X.box(5.0, 2.4, 2.0, X.glass()); boxG.renderOrder = 2; X.add(boxG, BXC, BY0, 0); X.tag(boxG, "Тунгалаг хайрцаг (бөөмсийн загвар)");
  const fm = own(X, "#94a3b8", { m: 0.6, r: 0.35 });
  for (const [x, z] of [[BX0, -BZ], [BX0, BZ], [BX1, -BZ], [BX1, BZ]]) X.add(X.box(0.05, 2.4, 0.05, fm), x, BY0, z);
  for (const y of [BY0, BY1]) for (const z of [-BZ, BZ]) X.add(X.box(5.05, 0.04, 0.04, fm), BXC, y - 0.02, z);
  for (const y of [BY0, BY1]) for (const x of [BX0, BX1]) X.add(X.box(0.04, 0.04, 2.05, fm), x, y - 0.02, 0);
  const part = X.box(0.05, 2.36, 1.96, own(X, "#60a5fa", { op: 0.38 })); X.add(part, BXC, BY0 + 0.02, 0); X.tag(part, "Хаалт (авдаг)");
  const heatM = own(X, "#7f1d1d", { e: "#ff4d1a", ei: 0, r: 0.6 }), heater = X.box(4.8, 0.04, 1.8, heatM); X.add(heater, BXC, BY0, 0); X.tag(heater, "Цахилгаан халаагч (Дьюарын сав дотор)");
  const dev = X.device({ w: 1.7, h: 1.0, d: 1.1, label: "T ба q хэмжигч", labelY: 0.18, screen: { w: 1.4, h: 0.55, y: 0.65, px: 300, bg: "#0b1220", fg: "#fde68a" } });
  X.add(dev.g, 1.15, 0, 1.15); X.tag(dev.g, "Термометр ба цахилгаан энерги хэмжигч (Ж)");
  const mon = X.monitor({ w: 5.0, h: 3.1 }); X.add(mon.g, 3.7, 0, -0.8, -0.13); X.tag(mon.mesh, "Бичил төлөвийн тооцоо, S–T диаграмм");
  const pim = imesh(X, new T.SphereGeometry(1, 12, 8), own(X, "#ffffff", { r: 0.3 }), NMAX, null, "#ffffff"); X.tag(pim, "Бөөмс (молекул)");
  const lbL = X.label("", [BXC - 1.25, BY1 + 0.35, 0]), lbR = X.label("", [BXC + 1.25, BY1 + 0.35, 0]);
  const cA = X.col("#ef4444"), cB = X.col("#3b82f6"), cSol = X.col("#e0f2fe"), cLiq = X.col("#2563eb"), cGas = X.col("#cbd5e1");
  let rxCol = [];

  // H₂O: Q → T, S, фазын хувь
  function phase(q) {
    if (q < Q1) { const t = T0 + q / CS; return { T: t, S: SS273 - CS * Math.log(TF / T0) + CS * Math.log(t / T0), fs: 1, fl: 0, ph: "мөс" }; }
    if (q < Q2) { const f = (q - Q1) / HF; return { T: TF, S: SS273 + (q - Q1) / TF, fs: 1 - f, fl: f, ph: "мөс + ус (хайлж байна)" }; }
    if (q < Q3) { const t = TF + (q - Q2) / CL; return { T: t, S: SL273 + CL * Math.log(t / TF), fs: 0, fl: 1, ph: "ус" }; }
    if (q < Q4) { const f = (q - Q3) / HV; return { T: TB, S: SL373 + (q - Q3) / TB, fs: 0, fl: 1 - f, ph: "ус + уур (буцалж байна)" }; }
    const t = TB + (q - Q4) / CG; return { T: t, S: SG373 + CG * Math.log(t / TB), fs: 0, fl: 0, ph: "уур" };
  }
  const nAct = () => (P.sc === "phase" ? NPH : P.sc === "rxn" ? rxList().length : N);
  function rxList() { const r = SR[P.rx], out = []; r.s.forEach(([, nu, , ph], i) => { if ((shown === "r") === (nu < 0)) for (let k = 0; k < Math.abs(nu) * 4; k++) out.push([i, ph]); }); return out; }
  function layout() {
    const sc = P.sc, n = nAct(); R.set(sd ^ 0x1234567); open = false; tO = 0;
    for (let i = 0; i < NMAX; i++) {
      const j = i * 3, left = sc === "box" || (sc === "mix" && i < n / 2), x0 = left ? BX0 + PRAD : BXC + PRAD, x1 = left ? BXC - PRAD : BX1 - PRAD;
      pos[j] = sc === "box" || sc === "mix" ? lerp(x0, x1, R()) : lerp(BX0 + PRAD, BX1 - PRAD, R()); pos[j + 1] = lerp(BY0 + PRAD, BY1 - PRAD, R()); pos[j + 2] = lerp(-BZ + PRAD, BZ - PRAD, R());
      vel[j] = 1; wander(vel, j, R, 6); typ[i] = sc === "mix" ? (i < n / 2 ? 0 : 1) : 0;
    }
    if (sc === "rxn") { rxCol = SR[P.rx].s.map((q) => X.col(q[4])); rxList().forEach(([si], i) => { typ[i] = si; }); }
    colors(); dirty = true;
  }
  function colors() {
    const sc = P.sc, n = nAct(), lst = sc === "rxn" ? rxList() : null;
    for (let i = 0; i < NMAX; i++) pim.setColorAt(i, sc === "mix" ? (typ[i] ? cB : cA) : sc === "rxn" ? (i < n ? rxCol[lst[i][0]] : cA) : sc === "phase" ? cLiq : cA);
    U(pim);
  }
  function counts() { let nL = 0, aL = 0, bL = 0; const n = N; for (let i = 0; i < n; i++) if (pos[i * 3] < BXC) { nL++; if (typ[i]) bL++; else aL++; } return { nL, aL, bL }; }
  const lnWof = (c) => (P.sc === "mix" ? lnC(N / 2, c.aL) + lnC(N / 2, c.bL) : lnC(N, c.nL));
  const lnWmax = () => (P.sc === "mix" ? 2 * lnC(N / 2, Math.floor(N / 4)) : lnC(N, Math.floor(N / 2)));
  function stepGas(dt) {
    const n = N, v0 = 1.5;
    for (let i = 0; i < n; i++) {
      const j = i * 3, xo = pos[j]; wander(vel, j, R, 6 * dt);
      let x = xo + vel[j] * v0 * dt; const y = pos[j + 1] + vel[j + 1] * v0 * dt, z = pos[j + 2] + vel[j + 2] * v0 * dt;
      if (!open && partY < 0.2) { if (xo < BXC && x > BXC - PRAD) { x = BXC - PRAD; vel[j] = -Math.abs(vel[j]); } else if (xo >= BXC && x < BXC + PRAD) { x = BXC + PRAD; vel[j] = Math.abs(vel[j]); } }
      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z; walls(j);
    }
  }
  function walls(j, yTop = BY1) {
    if (pos[j] < BX0 + PRAD) { pos[j] = BX0 + PRAD; vel[j] = Math.abs(vel[j]); } else if (pos[j] > BX1 - PRAD) { pos[j] = BX1 - PRAD; vel[j] = -Math.abs(vel[j]); }
    if (pos[j + 1] < BY0 + PRAD) { pos[j + 1] = BY0 + PRAD; vel[j + 1] = Math.abs(vel[j + 1]); } else if (pos[j + 1] > yTop - PRAD) { pos[j + 1] = yTop - PRAD; vel[j + 1] = -Math.abs(vel[j + 1]); }
    if (pos[j + 2] < -BZ + PRAD) { pos[j + 2] = -BZ + PRAD; vel[j + 2] = Math.abs(vel[j + 2]); } else if (pos[j + 2] > BZ - PRAD) { pos[j + 2] = BZ - PRAD; vel[j + 2] = -Math.abs(vel[j + 2]); }
  }
  const ST = [0, 0, 0], site = (i, g, y0) => { ST[0] = BXC + ((i % g) - (g - 1) / 2) * 0.24; ST[1] = y0 + Math.floor(i / g) % g * 0.24; ST[2] = (Math.floor(i / (g * g)) - (g - 1) / 2) * 0.24; return ST; };
  function stepPhase(dt, tt) {
    const ph = phase(Qh), ns = Math.round(NPH * ph.fs), nl = Math.round(NPH * ph.fl), vib = 0.012 + 0.03 * ph.T / TF, vg = 1.8 * Math.sqrt(ph.T / TB);
    for (let i = 0; i < NPH; i++) {
      const j = i * 3;
      if (i < ns) { const s = site(i, GS, BY0 + 0.16), k = Math.min(1, dt * 5); for (let a = 0; a < 3; a++) pos[j + a] = lerp(pos[j + a], s[a] + vib * Math.sin(tt * 17 + i * 1.7 + a * 2.1), k); }
      else if (i < ns + nl) { wander(vel, j, R, 6 * dt); for (let a = 0; a < 3; a++) pos[j + a] += vel[j + a] * 0.45 * dt; if (pos[j + 1] > BY0 + 0.7) pos[j + 1] -= dt * 1.5; walls(j, BY1); }
      else { wander(vel, j, R, 4 * dt); for (let a = 0; a < 3; a++) pos[j + a] += vel[j + a] * vg * dt; walls(j); }
      pim.setColorAt(i, i < ns ? cSol : i < ns + nl ? cLiq : cGas);
    }
  }
  function stepRxn(dt, tt) {
    const lst = rxList(); let ci = 0;
    lst.forEach(([, ph], i) => {
      const j = i * 3;
      if (ph === "g") { wander(vel, j, R, 5 * dt); for (let a = 0; a < 3; a++) pos[j + a] += vel[j + a] * 1.3 * dt; walls(j); }
      else { const s = site(ci++, 3, BY0 + 0.12), k = Math.min(1, dt * 4); for (let a = 0; a < 3; a++) pos[j + a] = lerp(pos[j + a], s[a] + (ph === "l" ? 0.04 * Math.sin(tt * 3 + i + a) : 0), k); }
    });
  }
  function sample(silent) {
    const c = counts();
    if (P.sc === "box") { hist[c.nL] = (hist[c.nL] || 0) + 1; hN[N] = (hN[N] || 0) + 1; plotBox(); }
    else { const lw = lnWof(c); X.row([SCN.mix, N, `A ${c.aL}/${N / 2}, B ${c.bL}/${N / 2}`, sci(Math.exp(lw), 2), +lw.toFixed(3), sci(KB * lw, 2)]); }
    if (!silent && P.sc === "box") X.row([SCN.box, N, `${c.nL} / ${N - c.nL}`, sci(Math.exp(lnWof(c)), 2), +lnWof(c).toFixed(3), sci(KB * lnWof(c), 2)]);
    const tot = hist.reduce((a, b) => a + (b || 0), 0); if (tot >= 30) X.step(1);
  }
  function plotBox() {
    const tot = hist.reduce((a, b) => a + (b || 0), 0), ob = [], th = [];
    for (let n = 0; n <= N; n++) { th.push([n, +Math.exp(lnC(N, n) - N * Math.LN2).toFixed(5)]); ob.push([n, tot ? +((hist[n] || 0) / tot).toFixed(5) : 0]); }
    X.plotSet(0, tot ? ob : []); X.plotSet(1, th);
  }
  function setChart() {
    const sc = P.sc; X.bars(null);
    if (sc === "box") {
      X.chartCfg({ x: "Зүүн талын бөөмсийн тоо n", y: "Харьцангуй давтамж", type: "both", series: [{ n: "Ажигласан", c: "#2563eb" }, { n: "Онол C(N,n)/2ᴺ", c: "#e11d48" }],
        lines: [], xr: [0, N], yr: null, logy: false }); plotBox();
    } else if (sc === "mix") {
      X.chartCfg({ x: "t, с (хаалт авснаас)", y: "S/k = ln W", type: "line", series: [{ n: "ln W", c: "#7c3aed" }], xr: null, yr: null, logy: false,
        lines: [{ y: +lnWmax().toFixed(2), n: "ln W_max", c: "#e11d48" }, { y: +(N * Math.LN2).toFixed(2), n: "N·ln 2", c: "#16a34a" }] }); X.plotSet(0, lnWt);
    } else if (sc === "phase") {
      X.chartCfg({ x: "T, K", y: "S, Ж/(моль·K)", type: "line", series: [{ n: "S (халаалтаар)", c: "#2563eb" }], xr: [240, 430], yr: [0, 220], logy: false,
        lines: [{ x: TF, n: "273.15 K", c: "#38bdf8" }, { x: TB, n: "373.15 K", c: "#f97316" }] }); X.plotSet(0, phPts);
    }
    else { X.chartCfg({ x: "Бодис", y: "Ж/(моль·K)", type: "line", series: [{ n: "S°" }], lines: [{ y: 0, c: "#64748b" }], xr: null, yr: null, logy: false }); rxBars(); }
  }
  function rxBars() {
    const r = SR[P.rx], d = rxd[P.rx];
    if (d) X.bars(r.s.map(([n, nu, s]) => [`${nu > 0 ? "+" : "−"}${Math.abs(nu) > 1 ? Math.abs(nu) : ""}${n}`, +(nu * s).toFixed(2), nu > 0 ? "#16a34a" : "#dc2626"]).concat([["ΔS°", +dS(P.rx).toFixed(2), "#7c3aed"]]));
    else X.bars(r.s.map(([n, , s, , c]) => [n, s, c === "#f8fafc" || c === "#e2e8f0" || c === "#f1f5f9" ? "#94a3b8" : c]));
  }
  function toggleOpen() {
    if (P.sc !== "box" && P.sc !== "mix") { X.setParam("sc", "box"); scene(); }
    open = !open; if (open) { tO = 0; if (P.sc === "mix") { lnWt = []; mixMax = 0; X.plotSet(0, []); } X.step(0); }
    else { for (let i = 0; i < N; i++) { const j = i * 3; if (Math.abs(pos[j] - BXC) < PRAD) pos[j] = pos[j] < BXC ? BXC - PRAD : BXC + PRAD; } }
    X.note(open ? "Хаалтыг авлаа — бөөмс хоёр тал руу чөлөөтэй шилжинэ" : "Хаалтыг буцааж хийлээ — бөөмс одоогийн талдаа түгжигдэнэ");
  }
  function calc() {
    if (P.sc !== "rxn") { X.setParam("sc", "rxn"); scene(); }
    const k = P.rx, v = dS(k), s = signOf(v), p = P.pr, ok = p === "-" ? null : p === s;
    rxd[k] = { s: +v.toFixed(2), ok: ok == null ? -1 : ok ? 1 : 0 }; shown = "p"; layout(); rxBars();
    X.row([SR[k].n, dng(k), "—", "—", +v.toFixed(2), p === "-" ? "таамаггүй" : ok ? "✓ зөв" : "✗ буруу"]);
    X.note(`ΔS° = ${sg(v, 1)} Ж/K (Δn(хий) = ${sg(dng(k), 0)})${ok == null ? " — таамаг сонгоогүй" : ok ? " ✓ таамаг зөв" : " ✗ таамаг буруу"}`, ok === false);
    if (Object.values(rxd).filter((d) => d.ok === 1).length >= 4) X.step(4); dirty = true;
  }
  function scene() { shown = "r"; layout(); setChart(); partY = open ? 2.5 : 0; dirty = true; }
  // огтлолцлын агшны цахилгаан энерги — tick-ийн дотор шугаман интерполяц (бага fps / өндөр чадалд tick-ийн алхмын алдаагүй)
  function plateaus(q0, q1) {
    const at = (Qk) => Eel - (q1 - Qk) / eta;
    if (q0 < Q1 && q1 >= Q1) pl[0] = at(Q1); if (q0 < Q2 && q1 >= Q2 && pl[0] != null) { pl[1] = at(Q2); rowPl(0); }
    if (q0 < Q3 && q1 >= Q3) pl[2] = at(Q3); if (q0 < Q4 && q1 >= Q4 && pl[2] != null) { pl[3] = at(Q4); rowPl(1); }
  }
  function rowPl(w) {
    const H = pl[w * 2 + 1] - pl[w * 2], Tt = w ? TB : TF, s = H / Tt, ref = (w ? HV : HF) / Tt;
    X.row([w ? "Уурших (373.15 K)" : "Хайлах (273.15 K)", "1 моль", `ΔH = ${nf(H / 1000, 2)} кЖ`, nf(Tt, 2) + " K", +s.toFixed(2), `лавлах ${nf(ref, 1)}`]);
    X.note(`${w ? "Ууршилт" : "Хайлалт"}: ΔS = q/T = ${nf(H, 0)} Ж / ${nf(Tt, 2)} K = ${nf(s, 1)} Ж/(моль·K) (лавлах ${nf(ref, 1)})`); X.step(3);
  }
  const dSm = (w) => (pl[w * 2] != null && pl[w * 2 + 1] != null ? (pl[w * 2 + 1] - pl[w * 2]) / (w ? TB : TF) : NaN);
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, sc = P.sc; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, SCN[sc], 26, 36, { f: F(32, 800), c: "#f8fafc" });
    if (sc === "box" || sc === "mix") {
      const ct = counts(), lw = lnWof(ct), lm = lnWmax();
      txt(c, sc === "box" ? "W = N! / (n!·(N − n)!)" : "W = C(N_A, a)·C(N_B, b)", 26, 84, { f: F(26, 700), c: "#93c5fd" });
      const kv = [["N", String(N)], sc === "box" ? ["Зүүн / баруун", `${ct.nL} / ${N - ct.nL}`] : ["A ба B зүүн талд", `${ct.aL} / ${ct.bL}`], ["W", sci(Math.exp(lw), 3)], ["S/k = ln W", nf(lw, 2)],
        ["ln W_max (N·ln 2)", `${nf(lm, 2)} (${nf(N * Math.LN2, 2)})`], ["S = k·ln W", sci(KB * lw, 3) + " Ж/K"],
        sc === "box" ? ["P(бүгд нэг талд)", sci(2 ** (1 - N), 2)] : ["ΔS (1 моль хий)", `R·ln 2 = ${nf(RG * Math.LN2, 2)} Ж/K`]];
      kv.forEach(([a, b], i) => { txt(c, a, 26, 140 + i * 50, { f: F(24, 700), c: "#cbd5e1" }); txt(c, b, 560, 140 + i * 50, { f: F(26, 800), c: "#f8fafc", a: "right" }); });
      const gx = 600, gw = W - gx - 30, gy = 120, gh = H - gy - 70, nn = sc === "box" ? N : N / 2, mx = lnC(nn, Math.floor(nn / 2));
      txt(c, sc === "box" ? "ln W(n) — макро төлөв бүрийн бичил төлөв" : "ln C(N_A, a) — A-ийн тархалт", gx, gy - 14, { f: F(18, 700), c: "#cbd5e1" });
      const bw = gw / (nn + 1), cur = sc === "box" ? ct.nL : ct.aL;
      for (let n = 0; n <= nn; n++) { const h = gh * (lnC(nn, n) + 0.3) / (mx + 0.3); c.fillStyle = n === cur ? "#fbbf24" : "#3b82f6"; c.fillRect(gx + n * bw + bw * 0.12, gy + gh - h, bw * 0.76, h); }
      line(c, gx, gy + gh, gx + gw, gy + gh, "#94a3b8", 2); txt(c, "0", gx, gy + gh + 18, { f: F(16, 600), c: "#94a3b8" }); txt(c, String(nn), gx + gw, gy + gh + 18, { f: F(16, 600), c: "#94a3b8", a: "right" });
    } else if (sc === "phase") {
      const ph = phase(Qh), x0 = 90, x1 = W - 40, y0 = 90, y1 = H - 60, XT = (t) => x0 + (t - 240) / 190 * (x1 - x0), YS = (s) => y1 - s / 220 * (y1 - y0);
      c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
      for (let t = 250; t <= 425; t += 25) { line(c, XT(t), y0, XT(t), y1, "#1e293b", 1); txt(c, String(t), XT(t), y1 + 18, { f: F(15, 600), a: "center", c: "#94a3b8" }); }
      for (let s = 0; s <= 200; s += 50) { line(c, x0, YS(s), x1, YS(s), "#1e293b", 1); txt(c, String(s), x0 - 8, YS(s), { f: F(15, 600), a: "right", c: "#94a3b8" }); }
      c.strokeStyle = "#94a3b8"; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath();
      for (let q = 0; q <= Q4 + CG * (TMAX - TB); q += 300) { const p = phase(q); const X1 = XT(p.T), Y1 = YS(p.S); q ? c.lineTo(X1, Y1) : c.moveTo(X1, Y1); } c.stroke(); c.setLineDash([]);
      dot(c, XT(ph.T), YS(ph.S), 10, "#fbbf24");
      txt(c, `T = ${nf(ph.T, 2)} K · S = ${nf(ph.S, 1)} Ж/(моль·K) · ${ph.ph}`, 26, 76, { f: F(21, 700), c: "#fde68a" });
      txt(c, `ΔS_хайл = ${nf(dSm(0), 1)}   ΔS_ууршил = ${nf(dSm(1), 1)} Ж/(моль·K)`, x0 + 10, y0 + 22, { f: F(19, 700), c: "#a7f3d0" });
      txt(c, "мөс", XT(255), YS(30), { f: F(18, 800), c: "#e0f2fe" }); txt(c, "ус", XT(320), YS(65), { f: F(18, 800), c: "#60a5fa" }); txt(c, "уур", XT(395), YS(170), { f: F(18, 800), c: "#cbd5e1" });
    } else {
      const k = P.rx, r = SR[k], d = rxd[k];
      txt(c, r.n, 26, 86, { f: F(30, 800), c: "#93c5fd" });
      r.s.forEach(([n, nu, s, ph], i) => {
        const y = 150 + i * 48; txt(c, `${nu < 0 ? "урвалж" : "бүтээгдэхүүн"}: ${Math.abs(nu)} × ${n}(${ph})`, 40, y, { f: F(24, 700), c: "#cbd5e1" });
        txt(c, `S° = ${nf(s, 2)} Ж/(моль·K)`, W - 40, y, { f: F(24, 800), c: "#f8fafc", a: "right" });
      });
      const y = 170 + r.s.length * 48;
      txt(c, `Δn(хий) = ${sg(dng(k), 0)}`, 40, y, { f: F(26, 800), c: "#fde68a" });
      txt(c, d ? `ΔS° = Σν·S°(бүтээгдэхүүн) − Σν·S°(урвалж) = ${sg(d.s, 1)} Ж/K` : "ΔS° = ? — таамаглаад «ΔS°-ийг тооцоолох»", 40, y + 56, { f: F(26, 800), c: d ? "#a7f3d0" : "#f8fafc" });
    }
    mon.refresh();
  }
  function summary() {
    let bN = 0; for (const k of Object.keys(hN)) if ((hN[k] || 0) > (hN[bN] || 0)) bN = +k;
    const tot = hist.reduce((a, b) => a + (b || 0), 0), mean = tot ? hist.reduce((a, b, n) => a + (b || 0) * n, 0) / tot / N : NaN;
    const cB = tot >= 30 && Math.abs(mean - 0.5) <= 0.08, cN = Object.values(hN).filter((v) => v >= 20).length >= 2, cM = mixMax >= 0.8;
    const ef = Math.abs(dSm(0) - HF / TF) / (HF / TF), ev = Math.abs(dSm(1) - HV / TB) / (HV / TB), okR = Object.values(rxd).filter((d) => d.ok === 1).length;
    const sc = Math.round((cB ? 20 : 0) + (cN ? 10 : 0) + (cM ? 15 : 0) + (ef <= 0.05 ? 12.5 : 0) + (ev <= 0.05 ? 12.5 : 0) + Math.min(4, okR) * 7.5);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` +
      `${tick(cB)} Тараах: ${tot} агшин, дундаж n/N = ${nf(mean, 3)} (хамгийн магадлалтай 0.5; хамгийн их W нь n = N/2)<br>` +
      `${tick(cN)} Өөр N-ийн тархалт (≥ 2 өөр N, тус бүр ≥ 20 агшин): N өсөх тусам тархалт нарийсч, 2⁻ᴺ магадлал алга болно<br>` +
      `${tick(cM)} Холилдох: ln W хамгийн ихдээ ln W_max-ийн ${nf(mixMax * 100, 0)}% (≥ 80%); 1 моль хийд ΔS = R·ln 2 = ${nf(RG * Math.LN2, 2)} Ж/K<br>` +
      `${tick(ef <= 0.05)} Хайлах ΔS = ${nf(dSm(0), 1)} Ж/(моль·K) (лавлах ${nf(HF / TF, 1)})<br>` +
      `${tick(ev <= 0.05)} Уурших ΔS = ${nf(dSm(1), 1)} Ж/(моль·K) (лавлах ${nf(HV / TB, 1)}) — уур хамгийн их энтропитэй<br>` +
      `${tick(okR >= 4)} Урвалын ΔS°-ийн тэмдгийн зөв таамаг: ${okR} (≥ 4)<br><small>Хэмжсэн ΔS нь халаагчийн η-гаас (сургалтын утга) болж бага зэрэг их гарна.</small>`);
    X.step(5); return sc;
  }

  const gD = gate(8), gM = gate(4);
  const I = {
    title: "Энтропи ба бичил төлөв: S = k·ln W, холилдох, фазын шилжилт, урвалын ΔS°",
    goal: "Бөөмсийн загвараар <b>S = k·ln W</b>-г судлах: хаалттай хайрцгаас бөөмс тархахад макро төлөвийн бичил төлөвийн тоо W = C(N, n) өсөж, ажигласан тархалт " +
      "<b>C(N, n)/2ᴺ</b>-тэй таарахыг шалгах; хоёр хий холилдоход ln W → N·ln 2; мөсийг халааж <b>хайлах, ууршихад ΔS = q/T</b>-г хэмжих; стандарт энтропи S°-оос " +
      "урвалын <b>ΔS°</b>-ийг тооцож тэмдгийг хийн молийн тооны өөрчлөлтөөр таамаглах.",
    kit: ["Тунгалаг хайрцаг, авдаг хаалттай (бөөмсийн загвар, N = 4–" + (LOW() ? 40 : 80) + ")", "Дьюарын сав, цахилгаан халаагч 50–400 Вт, термометр, энерги хэмжигч (Ж)",
      "1 моль H₂O (18.02 г мөс, 250 K)", "S°-ийн хүснэгт (298 K)", "Секундомер"],
    theory: "<p><b>Больцманы томьёо:</b> S = k·ln W, k = 1.380649·10⁻²³ Ж/K, W — макро төлөвт харгалзах бичил төлөвийн тоо. N бөөмс хоёр тэнцүү хэсэгт байхад n нь зүүн талд байх " +
      "бичил төлөв W = C(N, n) = N!/(n!(N − n)!), магадлал P(n) = C(N, n)/2<sup>N</sup>. Хамгийн их W — n = N/2; бүх бөөмс нэг талд цугларах магадлал 2<sup>1−N</sup> " +
      "(N = 80 үед ≈ 10⁻²⁴) тул тархалт өөрөө буцдаггүй.</p>" +
      "<p><b>Хий холилдох:</b> W = C(N<sub>A</sub>, a)·C(N<sub>B</sub>, b); Стирлингээр ln C(N, N/2) ≈ N·ln 2, иймд 1 моль хийд ΔS<sub>холилд</sub> = −R·Σx<sub>i</sub>ln x<sub>i</sub> = R·ln 2 = 5.76 Ж/K.</p>" +
      "<p><b>Фазын шилжилт:</b> тогтмол T-д q = ΔH, ΔS = ΔH/T: хайлах 6.01 кЖ/273.15 K = 22.0, уурших 40.65 кЖ/373.15 K = 108.9 Ж/(моль·K). Халаахад ΔS = C<sub>p</sub>·ln(T₂/T₁) " +
      "(C<sub>p</sub>: мөс 37.7, ус 75.3, уур 33.6 Ж/(моль·K)); S°(H₂O, l, 298 K) = 69.9 Ж/(моль·K).</p>" +
      "<p><b>Урвалын ΔS°</b> = Σν·S°(бүтээгдэхүүн) − Σν·S°(урвалж). Хийн молийн тоо өсвөл ΔS° &gt; 0, буурвал &lt; 0, өөрчлөгдөхгүй бол |ΔS°| бага (энд &lt; 40 Ж/K бол «≈ 0»). " +
      "S° — 298 K-ийн стандарт хүснэгт; халаагчийн ашигт үйлийн коэффициент η — сургалтын утга.</p>",
    safety: "Дьюарын савыг битүү таглахгүй — уур даралт үүсгэнэ. 100 °C-ийн уур ба буцалж буй ус түлэгдүүлнэ — бээлий, хамгаалах шил. Цахилгаан халаагчийг хуурай асаахгүй, " +
      "тэжээлийн утсыг уснаас хол байлгана. Урвалын жишээн дэх H₂ (шатамхай), Cl₂, NH₃, HCl, NO₂ (хортой) хийтэй зөвхөн татах шүүгээнд бага хэмжээгээр ажиллана.",
    steps: ["Хаалттай хайрцагт бөөмсийг зүүн талд байрлуулж, хаалтыг авч тархалтыг ажигла", "Агшныг олон удаа бүртгэж (≥ 30) C(N,n)/2ᴺ-тэй харьцуул; N-ийг өөрчилж давт",
      "Хоёр хийг холиж ln W өсөхийг ln W_max ≈ N·ln 2-той харьцуул", "Мөсийг халааж хайлах, ууршихын ΔS = q/T-г хэмж", "Урвалын ΔS°-ийн тэмдгийг таамаглаад S°-оос тооцоолж шалга (≥ 4 урвал)", "Дүгнэлт"],
    params: [
      { k: "sc", n: "Туршилтын хэсэг", opts: SK.map((k) => [k, SCN[k]]), v: "box" },
      { k: "N", n: "Бөөмсийн тоо N (тараах, холилдох)", min: 4, max: LOW() ? 40 : 80, step: 2, v: 20 },
      { k: "pw", n: "Халаагчийн чадал (хайлах/уурших)", u: "Вт", min: 50, max: 400, step: 10, v: 200 },
      { k: "rx", n: "Урвал (ΔS°)", opts: RXK.map((k) => [k, SR[k].n]), v: "h2o" },
      { k: "pr", n: "Таамаг: ΔS°-ийн тэмдэг", opts: [["-", "— сонгоно уу —"], ["+", PRN["+"]], ["0", PRN[0]], ["−", PRN["−"]]], v: "-" },
    ],
    actions: [{ k: "open", n: "Хаалтыг авах / буцааж хийх", icon: "shuffle", pri: true }, { k: "rec", n: "Агшныг бүртгэх", icon: "rec" }, { k: "auto", n: "100 агшин автоматаар", icon: "timer" },
      { k: "heat", n: "Мөсийг халаах / зогсоох", icon: "fire" }, { k: "calc", n: "ΔS°-ийг тооцоолох (урвал явуулах)", icon: "zap" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зүүн талын бөөмсийн тоо n", y: "Харьцангуй давтамж", type: "both", series: [{ n: "Ажигласан", c: "#2563eb" }, { n: "Онол C(N,n)/2ᴺ", c: "#e11d48" }] },
    cols: ["Хэсэг", "N", "Макро төлөв", "W", "ln W | ΔS", "S, Ж/K | тайлбар"],
    view: { pos: [0.1, 5.2, 15.0], target: [0.1, 1.7, 0] },
    reset() {
      sd = newSeed(); R = rng(sd); eta = 0.96 + 0.035 * rng(sd ^ 0x777)(); N = Math.round(+P.N); hist = []; hN = {}; auto = 0; lnWt = []; mixMax = 0;
      Qh = 0; Eel = 0; heat = false; tP = 0; pl = [null, null, null, null]; phPts = []; rxd = {}; X.clearRows(); X.result(null); scene();
    },
    onParam(k, v) {
      if (k === "sc") { auto = 0; scene(); }
      else if (k === "N") { N = Math.round(+v); hist = []; auto = 0; if (P.sc === "mix") { lnWt = []; mixMax = 0; } scene(); }
      else if (k === "rx") { if (P.sc === "rxn") scene(); else dirty = true; }
      dirty = true;
    },
    onAction(k) {
      if (k === "open") toggleOpen();
      else if (k === "rec") {
        if (P.sc === "phase") { const p = phase(Qh); X.row([SCN.phase, "1 моль", p.ph, nf(p.T, 2) + " K", +p.S.toFixed(2), `q = ${nf(Qh / 1000, 2)} кЖ`]); }
        else if (P.sc === "rxn") calc();
        else sample(false);
      } else if (k === "auto") { if (P.sc !== "box" && P.sc !== "mix") { X.setParam("sc", "box"); scene(); } if (!open) toggleOpen(); auto = 100; autoT = 0; X.note("100 агшныг 0.2 с тутам автоматаар бүртгэнэ"); }
      else if (k === "heat") {
        if (P.sc !== "phase") { X.setParam("sc", "phase"); scene(); }
        if (!heat && phase(Qh).T >= TMAX - 0.01) { X.note("Уур 420 K хүрсэн — «Эхнээс»-ээр шинэ дээж авна уу", true); return; }
        heat = !heat; X.note(heat ? `Халааж байна: ${+P.pw} Вт (хурдасгасан ×${SPH})` : "Халаалтыг зогсоолоо");
      } else if (k === "calc") calc();
      else if (k === "res") summary();
    },
    tick(dt, tt) {
      dt = clamp(fin(dt), 0, 0.05); const sc = P.sc;
      partY = lerp(partY, open && (sc === "box" || sc === "mix") ? 2.5 : 0, Math.min(1, dt * 4)); part.position.y = BY0 + 0.02 + partY; part.visible = sc === "box" || sc === "mix";
      heater.visible = sc === "phase"; heatM.emissiveIntensity = heat ? 0.7 + 0.6 * +P.pw / 400 : 0;
      if (sc === "box" || sc === "mix") {
        stepGas(dt); if (open) tO += dt;
        if (auto > 0 && (autoT += dt) >= 0.2) { autoT = 0; auto--; sample(true); if (!auto) { X.note("100 агшин бүртгэгдлээ"); plotBox(); } }
        if (sc === "mix" && open && (plotT += dt) >= 0.25) {
          plotT = 0; const lw = lnWof(counts()), r = lw / Math.max(1e-9, lnWmax()); mixMax = Math.max(mixMax, r);
          if (lnWt.length < 160) { lnWt.push([+tO.toFixed(2), +lw.toFixed(3)]); X.plot(0, +tO.toFixed(2), +lw.toFixed(3)); }
          if (r >= 0.8) X.step(2);
        }
      } else if (sc === "phase") {
        if (heat) {
          const ds = dt * SPH, q0 = Qh; Eel += +P.pw * ds; Qh += eta * +P.pw * ds; tP += ds; plateaus(q0, Qh);
          if (phase(Qh).T >= TMAX) { heat = false; X.note("420 K хүрлээ — халаалт автоматаар зогсов"); }
          if ((phT += ds) >= 2 && phPts.length < 220) { phT = 0; const p = phase(Qh); phPts.push([+p.T.toFixed(2), +p.S.toFixed(2)]); X.plot(0, phPts[phPts.length - 1][0], phPts[phPts.length - 1][1]); }
        }
        stepPhase(dt, tt);
      } else stepRxn(dt, tt);
      const n = nAct(); for (let i = 0; i < NMAX; i++) { if (i < n) put(pim, i, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], sc === "phase" ? 0.075 : PRAD); else hide(pim, i); } U(pim);
      if (gD(dt)) {
        if (sc === "box" || sc === "mix") {
          const c = counts(); lbL.set(sc === "box" ? `зүүн: ${c.nL}` : `A ${c.aL} · B ${c.bL}`); lbR.set(sc === "box" ? `баруун: ${N - c.nL}` : `A ${N / 2 - c.aL} · B ${N / 2 - c.bL}`);
        }
        lbL.show(sc === "box" || sc === "mix"); lbR.show(sc === "box" || sc === "mix");
        const p = phase(Qh); dev.scr.set([`T = ${nf(p.T, 1)} K`, `E = ${nf(Eel / 1000, 2)} кЖ`, heat ? `● ${+P.pw} Вт` : "○ зогссон"]); dirty = true;
      }
      if (dirty && gM(dt)) { dirty = false; drawMon(); }
    },
    read() {
      const sc = P.sc;
      if (sc === "box" || sc === "mix") {
        const c = counts(), lw = lnWof(c), tot = hist.reduce((a, b) => a + (b || 0), 0);
        return [["N", String(N)], sc === "box" ? ["Зүүн / баруун", `${c.nL} / ${N - c.nL}`] : ["A / B зүүн талд", `${c.aL} / ${c.bL}`], ["W", sci(Math.exp(lw), 2)], ["S/k = ln W", nf(lw, 2)],
          ["S = k·ln W", sci(KB * lw, 2), "Ж/K"], ["ln W_max", nf(lnWmax(), 2)], ["Хаалт", open ? "авсан" : "хаалттай"],
          sc === "box" ? ["Бүртгэсэн агшин", String(tot)] : ["ln W / ln W_max (их)", nf(mixMax * 100, 0) + " %"]];
      }
      if (sc === "phase") { const p = phase(Qh); return [["T", nf(p.T, 2), "K"], ["Фаз", p.ph], ["S (1 моль H₂O)", nf(p.S, 1), "Ж/(моль·K)"], ["Цахилгаан энерги E", nf(Eel / 1000, 2), "кЖ"],
        ["ΔS хайлах (хэмжсэн)", nf(dSm(0), 1), "Ж/(моль·K)"], ["ΔS уурших (хэмжсэн)", nf(dSm(1), 1), "Ж/(моль·K)"], ["Халаагч", heat ? `${+P.pw} Вт` : "зогссон"]]; }
      const d = rxd[P.rx], okR = Object.values(rxd).filter((q) => q.ok === 1).length;
      return [["Урвал", SR[P.rx].n], ["Δn(хий)", sg(dng(P.rx), 0)], ["ΔS°", d ? sg(d.s, 1) : "?", "Ж/K"], ["Зөв таамаг", `${okR} / ${Object.keys(rxd).length}`]];
    },
    busy: () => heat || auto > 0 || ((P.sc === "box" || P.sc === "mix") && open),
    snap() {
      const n = P.sc === "box" || P.sc === "mix" ? N : 0, ps = []; for (let i = 0; i < n * 3; i++) ps.push(+pos[i].toFixed(3));
      return { sd, rs: R.get(), op: open, h: Array.from({ length: Math.min(81, hist.length) }, (_, i) => hist[i] || 0), hN, au: auto, lw: lnWt, mm: +mixMax.toFixed(4),
        Q: Qh, E: Eel, ht: heat, pl, pp: phPts, rx: rxd, sh: shown, ps };
    },
    load(s) {
      if (!s || typeof s !== "object") return;
      sd = Math.round(num(s.sd, 1, 4294967295, sd)) >>> 0; eta = 0.96 + 0.035 * rng(sd ^ 0x777)(); N = Math.round(num(P.N, 4, 80, 20));
      hist = Array.isArray(s.h) ? s.h.slice(0, N + 1).map((v) => Math.round(num(v, 0, 1e6, 0))) : [];
      hN = {}; if (s.hN && typeof s.hN === "object") for (let k = 4; k <= 80; k += 2) if (s.hN[k] != null) hN[k] = Math.round(num(s.hN[k], 0, 1e6, 0));
      auto = Math.round(num(s.au, 0, 100, 0)); lnWt = Array.isArray(s.lw) ? s.lw.slice(0, 160).filter(Array.isArray).map((q) => [num(q[0], 0, 1e5, 0), num(q[1], 0, 1e3, 0)]) : [];
      mixMax = num(s.mm, 0, 1, 0); Qh = num(s.Q, 0, 1e6, 0); Eel = num(s.E, 0, 2e6, 0); heat = s.ht === true;
      pl = [0, 1, 2, 3].map((i) => (Array.isArray(s.pl) && s.pl[i] != null ? num(s.pl[i], 0, 2e6, 0) : null));
      phPts = Array.isArray(s.pp) ? s.pp.slice(0, 220).filter(Array.isArray).map((q) => [num(q[0], 200, 500, 250), num(q[1], 0, 300, 0)]) : [];
      rxd = {}; if (s.rx && typeof s.rx === "object") for (const k of RXK) { const d = s.rx[k]; if (d && typeof d === "object") rxd[k] = { s: num(d.s, -1e3, 1e3, 0), ok: Math.round(num(d.ok, -1, 1, -1)) }; }
      shown = s.sh === "p" ? "p" : "r"; layout();
      open = s.op === true; partY = open ? 2.5 : 0;
      const n = P.sc === "box" || P.sc === "mix" ? N : 0;
      if (Array.isArray(s.ps) && s.ps.length === n * 3) for (let i = 0; i < n * 3; i++) pos[i] = num(s.ps[i], -8, 8, pos[i]);
      R.set(Math.round(num(s.rs, 1, 4294967295, 1)) >>> 0); setChart(); colors(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= eq — Q ба K, ICE хүснэгт, хоёр талаас тэнцвэрт хүрэх ======================= */
M.eq = (X) => {
  const P = X.p, NS = 3000, SPAN = 20; // нэг явуулалт: NS RK4 алхам, ≈ SPAN с бодит хугацаа; хугацааны цонх T ≈ 18/λ (λ — тэнцвэрийн ойролцоох сулрал)
  const RX = {
    hi: { n: "H₂(g) + I₂(g) ⇌ 2HI(g)", sp: [["H₂", -1, "#e2e8f0"], ["I₂", -1, "#7c3aed"], ["HI", 2, "#f9a8d4"]], K: 50.0, kf: 0.5, key: 1, tint: [1, "#6d28d9", 2.2], gas: true,
      d: [0.5, 0.5, 0, 0], Tl: "721 K (448 °C)", Kt: "Kc = 50.0 (721 K, лавлах)", km: "колориметр — I₂ (ягаан)" },
    no2: { n: "N₂O₄(g) ⇌ 2NO₂(g)", sp: [["N₂O₄", -1, "#fde68a"], ["NO₂", 2, "#b45309"]], K: 4.63e-3, kf: 0.06, key: 1, tint: [1, "#92400e", 14], gas: true,
      d: [0.1, 0, 0, 0], Tl: "298 K (25 °C)", Kt: "Kc = 4.63·10⁻³ моль/л (298 K, лавлах)", km: "колориметр — NO₂ (хүрэн)" },
    est: { n: "CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O", sp: [["CH₃COOH", -1, "#ef4444"], ["C₂H₅OH", -1, "#3b82f6"], ["CH₃COOC₂H₅", 1, "#22c55e"], ["H₂O", 1, "#93c5fd"]], K: 4.0, kf: 0.25,
      key: 0, tint: null, gas: false, d: [1, 1, 0, 0], Tl: "298 K (25 °C)", Kt: "Kc ≈ 4 (сургалтын, 25 °C)", km: "NaOH-оор титрлэх — CH₃COOH" },
    unk: { n: "Үл мэдэгдэх: A + 2B ⇌ C", sp: [["A", -1, "#2563eb"], ["B", -2, "#f59e0b"], ["C", 1, "#16a34a"]], K: NaN, kf: 0.6, key: 0, tint: [0, "#1d4ed8", 1.4], gas: false,
      d: [0.5, 1, 0, 0], Tl: "298 K (25 °C)", Kt: "K = ? (тодорхойлох)", km: "колориметр — A (цэнхэр)" },
  };
  const RK = Object.keys(RX), PK = ["c1", "c2", "c3", "c4"], DIRN = { fwd: "Q < K → баруун тийш (бүтээгдэхүүн үүснэ)", rev: "Q > K → зүүн тийш (урвалж үүснэ)", eq: "Q = K → тэнцвэрт байна" };
  let sd = newSeed(), Ku = 10, run = null, nm = 0, preds = [], ks = [], both = false, meas = null, dirty = true, acc = 0, cs = 1, mUnk = NaN;
  const sc = [0, 0, 0, 0];
  const R0 = () => RX[P.rx], Kof = (k = P.rx) => (RX[k].K === RX[k].K ? RX[k].K : Ku);
  const pmap = (r) => { const o = []; let nr = 0, np = 0; r.sp.forEach(([, nu]) => o.push(nu < 0 ? PK[nr++] : PK[2 + np++])); return o; };
  const initA = () => { const r = R0(), m = pmap(r); return r.sp.map((_, i) => +num(P[m[i]], 0, 1, 0)); };
  function xr(r, c0) {
    let lo = -Infinity, hi = Infinity; r.sp.forEach(([, nu], i) => { if (nu < 0) hi = Math.min(hi, c0[i] / -nu); else lo = Math.max(lo, -c0[i] / nu); });
    return [Number.isFinite(lo) ? lo : 0, Number.isFinite(hi) ? hi : 0];
  }
  const cAt = (r, c0, x, o) => { r.sp.forEach(([, nu], i) => { o[i] = Math.max(0, c0[i] + nu * x); }); return o; };
  function Qof(r, c) { let nu1 = 1, de = 1; r.sp.forEach(([, nu], i) => { if (nu < 0) de *= c[i] ** -nu; else nu1 *= c[i] ** nu; }); return de === 0 ? (nu1 === 0 ? NaN : Infinity) : nu1 / de; }
  function xeq(r, c0, K) {
    const [lo, hi] = xr(r, c0); if (hi - lo < 1e-12) return lo; const lk = Math.log(K);
    const g = (x) => { let s = 0; r.sp.forEach(([, nu], i) => { s += nu * Math.log(Math.max(1e-300, c0[i] + nu * x)); }); return s - lk; };
    let a = lo, b = hi; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (g(m) > 0) b = m; else a = m; } return (a + b) / 2;
  }
  const dirOf = (Q, K) => (Number.isNaN(Q) ? "—" : Q === Infinity ? "rev" : Q === 0 ? "fwd" : Math.abs(Math.log(Q / K)) < 0.01 ? "eq" : Q < K ? "fwd" : "rev");
  function initB(r, c0, K) { const [lo, hi] = xr(r, c0), d = dirOf(Qof(r, c0), K); return cAt(r, c0, d === "rev" ? lo : hi, []); }
  function rate(r, c0, x, K) { cAt(r, c0, x, sc); let f = r.kf, b = r.kf / K; r.sp.forEach(([, nu], i) => { if (nu < 0) f *= sc[i] ** -nu; else b *= sc[i] ** nu; }); return f - b; }
  function rk4(r, c0, x, K, H) {
    const [lo, hi] = xr(r, c0), a = rate(r, c0, x, K), b = rate(r, c0, clamp(x + a * H / 2, lo, hi), K), c = rate(r, c0, clamp(x + b * H / 2, lo, hi), K), d = rate(r, c0, clamp(x + c * H, lo, hi), K);
    return clamp(x + H / 6 * (a + 2 * b + 2 * c + d), lo, hi);
  }
  function stepRun() {
    const r = R0(), K = Kof(), H = run.T / NS; run.xA = rk4(r, run.a, run.xA, K, H); run.xB = rk4(r, run.b, run.xB, K, H); run.n++;
    if (run.n % 25 === 0) run.h.push([+(run.n * H).toPrecision(6), run.xA, run.xB]);
  }
  // хугацааны цонх: λ = −d(rate)/dx тэнцвэрт → T = 18/λ (5…20000 мин, «гоё» тоо руу дугуйлна)
  function winT(r, a, K) {
    const [lo, hi] = xr(r, a), xe = xeq(r, a, K), d = 1e-6 * Math.max(hi - lo, 1e-9);
    const lam = Math.max(1e-6, -(rate(r, a, clamp(xe + d, lo, hi), K) - rate(r, a, clamp(xe - d, lo, hi), K)) / (Math.min(hi, xe + d) - Math.max(lo, xe - d) || 1));
    const t = clamp(18 / lam, 5, 20000), m = 10 ** Math.floor(Math.log10(t)) / 2; return Math.ceil(t / m) * m;
  }
  const atEq = (c0, x) => { const r = R0(), [lo, hi] = xr(r, c0); return Math.abs(x - xeq(r, c0, Kof())) <= 5e-4 * Math.max(hi - lo, 1e-9); };
  const eqA = () => !!run && atEq(run.a, run.xA), eqB = () => !!run && atEq(run.b, run.xB);
  function unkGen() { Ku = Math.round(10 ** (0.4 + 1.3 * rng(sd ^ 0x3c6ef372)()) * 100) / 100; }

  /* ---- 3D: термостат блок, хоёр битүү колба, анализатор, монитор ---- */
  const BX = -2.2, FX = [BX - 1.35, BX + 1.35], FY = 0.5, FZ = 0.1, FR = 0.72;
  X.tag(X.add(X.rbox(5.4, 0.5, 2.2, 0.08, "#94a3b8", { m: 0.5, r: 0.35 }), BX, 0, 0), "Термостат блок");
  const tscr = X.screen(1.3, 0.3, { px: 260, bg: "#0b1220", fg: "#fde68a" }); tscr.mesh.position.set(BX, 0.25, 1.11); X.g.add(tscr.mesh);
  const fl = FX.map((x, i) => {
    const v = X.vessel("rbf", { r: FR, color: "#f8fafc", op: 0.15, level: 0.96 }); X.add(v.g, x, FY, FZ);
    X.tag(v.g, i ? "Б колба — бүтээгдэхүүнээс (урвуу)" : "А колба — урвалжаас (шууд)"); return v;
  });
  FX.forEach((x) => X.add(X.cyl(0.24, 0.19, 0.3, "#7f1d1d", { r: 0.7 }), x, FY + FR * 2 + 1.1 - 0.1, FZ));
  const an = X.device({ w: 1.9, h: 1.1, d: 1.2, label: "Анализатор", labelY: 0.2, screen: { w: 1.6, h: 0.62, y: 0.74, px: 340, bg: "#0b1220", fg: "#7dffb2" } });
  X.add(an.g, 1.05, 0, 1.1); X.tag(an.g, "Колориметр / анализатор");
  const mon = X.monitor({ w: 5.0, h: 3.1 }); X.add(mon.g, 3.75, 0, -0.8, -0.13); X.tag(mon.mesh, "Q ба K-гийн тэнхлэг, концентраци");
  X.label("А — урвалжаас", [FX[0] - 0.2, 3.6, FZ]); X.label("Б — бүтээгдэхүүнээс", [FX[1] + 0.3, 4.5, FZ]); // өндрөөр зөрүүлэв — утсан дээр давхцахгүй
  const NPF = LOW() ? 24 : 40, pim = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.35 }), NPF * 2, null, "#ffffff"); X.tag(pim, "Молекулууд (өнгө — бодис)");
  const pp = new Float32Array(NPF * 6), pv = new Float32Array(NPF * 6), psp = new Int8Array(NPF * 2).fill(-1), vr = rng(24680), nAct = [0, 0];
  for (let i = 0; i < NPF * 2; i++) { const j = i * 3; pp[j] = (vr() - 0.5) * 0.6; pp[j + 1] = (vr() - 0.5) * 0.6; pp[j + 2] = (vr() - 0.5) * 0.6; pv[j] = 1; wander(pv, j, vr, 6); }
  let spCol = [], cBase = X.col("#f8fafc"), cTint = X.col("#6d28d9");
  function setRx() { const r = R0(); spCol = r.sp.map((s) => X.col(s[2])); psp.fill(-1); if (r.tint) cTint = X.col(r.tint[1]); fl.forEach((v) => v.setLevel(r.gas ? 0.96 : 0.55)); dirty = true; }
  function cur(f) { const r = R0(); if (run) return cAt(r, f ? run.b : run.a, f ? run.xB : run.xA, new Array(r.sp.length)); const a = initA(); return f ? initB(r, a, Kof()) : a; }
  function scaleC() { const r = R0(), a = run ? run.a : initA(), b = run ? run.b : initB(r, a, Kof()); cs = Math.max(1e-9, a.reduce((s, v) => s + v, 0), b.reduce((s, v) => s + v, 0)); }
  function assign() {
    const r = R0();
    for (let f = 0; f < 2; f++) {
      const c = cur(f); let j = 0;
      r.sp.forEach((_, i) => { const n = Math.round(NPF * c[i] / cs); for (let q = 0; q < n && j < NPF; q++, j++) setSp(f * NPF + j, i); });
      nAct[f] = j;
      const v = fl[f], t = r.tint ? clamp(c[r.tint[0]] * r.tint[2] * 0.6, 0, 1) : 0;
      v.liquid.material.color.copy(cBase).lerp(cTint, t); v.surface.material.color.copy(v.liquid.material.color); v.liquid.material.opacity = lerp(0.12, 0.85, t); v.surface.material.opacity = lerp(0.18, 0.9, t);
      if (!r.tint) { v.liquid.material.color.copy(cBase); v.liquid.material.opacity = 0.3; }
    }
  }
  function setSp(j, i) { if (psp[j] === i) return; psp[j] = i; pim.setColorAt(j, spCol[i]); }
  function moveP(dt) {
    const gas = R0().gas, Rm = FR - 0.16;
    for (let f = 0; f < 2; f++) for (let q = 0; q < NPF; q++) {
      const i = f * NPF + q, j = i * 3; if (q >= nAct[f]) { hide(pim, i); continue; }
      wander(pv, j, vr, 5 * dt); for (let a = 0; a < 3; a++) pp[j + a] += pv[j + a] * (gas ? 0.6 : 0.25) * dt;
      sphBounce(pp, pv, j, Rm); if (!gas && pp[j + 1] > 0.02) { pp[j + 1] = 0.02; pv[j + 1] = -Math.abs(pv[j + 1]); }
      put(pim, i, FX[f] + pp[j], FY + FR + pp[j + 1], FZ + pp[j + 2], 0.065);
    }
    U(pim);
  }
  function setChart() {
    const r = R0(), n0 = r.sp[0][0], np = r.sp.find((s) => s[1] > 0)[0];
    if (P.cv === "q") X.chartCfg({ x: "t, мин", y: "Q (лог)", type: "line", logy: true, xr: [0, run ? run.T : 60], yr: null, series: [{ n: "Q — А колба", c: "#2563eb" }, { n: "Q — Б колба", c: "#f97316" }],
      lines: r.K === r.K ? [{ y: r.K, n: "K", c: "#16a34a" }] : Number.isFinite(mUnk) ? [{ y: mUnk, n: "K (хэмжсэн)", c: "#16a34a" }] : [] });
    else X.chartCfg({ x: "t, мин", y: "c, моль/л", type: "line", logy: false, xr: [0, run ? run.T : 60], yr: null, lines: [],
      series: [{ n: `А: [${n0}]`, c: "#2563eb" }, { n: `А: [${np}]`, c: "#dc2626" }, { n: `Б: [${n0}]`, c: "#93c5fd" }, { n: `Б: [${np}]`, c: "#fca5a5" }] });
    replot();
  }
  function ptsOf(h) {
    const r = R0(), ip = r.sp.findIndex((s) => s[1] > 0), cA = [], cB = [];
    if (P.cv === "q") {
      const qa = [], qb = [];
      for (const [t, xa, xb] of h) {
        const a = Qof(r, cAt(r, run.a, xa, cA)), b = Qof(r, cAt(r, run.b, xb, cB));
        if (a === a) qa.push([t, clamp(a, 1e-6, 1e6)]); if (b === b) qb.push([t, clamp(b, 1e-6, 1e6)]);
      }
      return [qa, qb];
    }
    const s = [[], [], [], []];
    for (const [t, xa, xb] of h) {
      cAt(r, run.a, xa, cA); cAt(r, run.b, xb, cB);
      s[0].push([t, +cA[0].toFixed(5)]); s[1].push([t, +cA[ip].toFixed(5)]); s[2].push([t, +cB[0].toFixed(5)]); s[3].push([t, +cB[ip].toFixed(5)]);
    }
    return s;
  }
  function replot() { if (!run) { X.plotClear(); return; } const h = [[0, 0, 0]].concat(run.h), s = ptsOf(h); s.forEach((p, i) => X.plotSet(i, p)); }
  function start() {
    const r = R0(), a = initA(), [lo, hi] = xr(r, a), K = Kof();
    if (hi - lo < 1e-9) { X.note("Урвал явагдах боломжгүй — урвалж бүгд эсвэл бүтээгдэхүүн бүгд байх ёстой (эсвэл аль нэг тал бүрэн)", true); return; }
    const Q0 = Qof(r, a), d = dirOf(Q0, K), Tw = winT(r, a, K), tw = ` · хугацааны цонх ${Tw} мин${Tw > 600 ? " (шингэрүүлсэн — урвал удаан)" : ""}`;
    if (P.pred !== "-") {
      const ok = P.pred === d; preds.push([d, ok ? 1 : 0]); if (preds.length > 30) preds.shift(); X.step(1);
      X.note(`${ok ? "✓ Таамаг зөв" : "✗ Таамаг буруу"}: Q₀ = ${sci(Q0, 3)} — ${DIRN[d]}${tw}`, !ok);
    }
    else X.note(`Q₀ = ${sci(Q0, 3)}. Таамаг сонгоогүй — муруйгаас чиглэлийг ажиглана уу${tw}`);
    run = { a, b: initB(r, a, K), xA: 0, xB: 0, n: 0, h: [], T: Tw }; acc = 0; meas = null; scaleC(); setChart(); ice(); X.step(0); X.step(2); dirty = true;
  }
  function measure() {
    if (!run) { X.note("Эхлээд «Урвалыг эхлүүлэх»-ийг дарна уу", true); return; }
    if (!eqA() || !eqB()) { X.note("Тэнцвэрт хараахан хүрээгүй — хоёр колбын концентраци тогтворжихыг хүлээнэ үү", true); return; }
    nm++; const g = rng((sd + Math.imul(104729, nm)) >>> 0), r = R0(), key = r.key, K = Kof();
    const one = (c0, x) => {
      const c = cAt(r, c0, x, []), Ek = c[key] * (1 + 0.01 * g.g()), xm = (Ek - c0[key]) / r.sp[key][1], E = c0.map((v, i) => Math.max(1e-9, v + r.sp[i][1] * xm));
      return { xm: +xm.toFixed(6), E: E.map((v) => +v.toFixed(6)), K: +Qof(r, E).toPrecision(5) };
    };
    meas = { a: one(run.a, run.xA), b: one(run.b, run.xB) };
    const same = meas.a.E.every((v, i) => Math.abs(v - meas.b.E[i]) <= 0.02 * Math.max(v, meas.b.E[i], 1e-6)); if (same) { both = true; X.step(4); }
    const km = Math.sqrt(meas.a.K * meas.b.K); ks.push([P.rx, +km.toPrecision(5)]); if (ks.length > 20) ks.shift(); if (P.rx === "unk") { mUnk = km; X.step(5); setChart(); }
    const Q0 = Qof(r, run.a);
    const dn = (q) => (DIRN[dirOf(q, K)] || "—").split(" →")[0];
    X.row([r.n, "А", sci(Q0, 2), dn(Q0), meas.a.xm, sci(meas.a.K, 3)]); X.row([r.n, "Б", sci(Qof(r, run.b), 2), dn(Qof(r, run.b)), meas.b.xm, sci(meas.b.K, 3)]);
    X.note(`Kc (А) = ${sci(meas.a.K, 3)}, Kc (Б) = ${sci(meas.b.K, 3)}${same ? " — хоёр талаас ижил тэнцвэрт хүрсэн ✓" : ""}`); X.step(3); ice(); dirty = true;
  }
  function ice() {
    const r = R0(), a = run ? run.a : initA(), b = run ? run.b : initB(r, a, Kof());
    const th = "padding:3px 5px;border:1px solid #cbd5e1;text-align:left;background:#f1f5f9", td = "padding:3px 5px;border:1px solid #cbd5e1;text-align:right";
    const cf = (nu) => `${nu < 0 ? "−" : "+"}${Math.abs(nu) === 1 ? "" : Math.abs(nu)}x`;
    const tbl = (lab, c0, m) => `<div style="overflow-x:auto"><table style="border-collapse:collapse;font-size:12px;width:100%;margin:4px 0">` +
      `<caption style="text-align:left;font-weight:700;padding:2px 0">${lab}</caption>` +
      `<tr><th style="${th}"></th>${r.sp.map((s) => `<th style="${th}">[${esc(s[0])}]</th>`).join("")}</tr>` +
      `<tr><th style="${th}">I — эхлэл</th>${c0.map((v) => `<td style="${td}">${nf(v, 3)}</td>`).join("")}</tr>` +
      `<tr><th style="${th}">C — өөрчлөлт</th>${r.sp.map((s) => `<td style="${td}">${cf(s[1])}</td>`).join("")}</tr>` +
      `<tr><th style="${th}">E — тэнцвэр</th>${m ? m.E.map((v) => `<td style="${td}"><b>${nf(v, 4)}</b></td>`).join("")
        : c0.map((v, i) => `<td style="${td}">${nf(v, 3)} ${cf(r.sp[i][1])}</td>`).join("")}</tr></table>` +
      `<small>${m ? `x = ${nf(m.xm, 4)} моль/л → K<sub>c</sub> = ${sci(m.K, 3)}` : "x — тэнцвэрийн концентрацийг хэмжсэний дараа"}</small></div>`;
    X.ui(tbl("А колба — урвалжаас (шууд)", a, meas && meas.a) + tbl("Б колба — бүтээгдэхүүнээс (урвуу)", b, meas && meas.b) +
      `<small>Хэмжих бодис: ${esc(r.km)}. K<sub>c</sub> = Π[бүтээгдэхүүн]<sup>ν</sup> / Π[урвалж]<sup>ν</sup>; Q — дурын агшинд ижил томьёо. Концентраци — моль/л.</small>`);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, Hh = mon.H, r = R0(), known = r.K === r.K, K = Kof(), ca = cur(0), cb = cur(1), qa = Qof(r, ca), qb = Qof(r, cb);
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, Hh);
    txt(c, r.n, 26, 36, { f: F(30, 800), c: "#f8fafc" }); txt(c, `${r.Tl} · ${known ? r.Kt : Number.isFinite(mUnk) ? `K ≈ ${sci(mUnk, 3)} (хэмжсэн)` : r.Kt}`, 26, 74, { f: F(20, 700), c: "#93c5fd" });
    const showK = known || Number.isFinite(mUnk), lk = Math.log10(showK ? (known ? K : mUnk) : 1), x0 = 60, x1 = W - 60, y = 190, XL = (v) => x0 + (clamp(v, lk - 4, lk + 4) - (lk - 4)) / 8 * (x1 - x0);
    c.fillStyle = "rgba(37,99,235,.18)"; c.fillRect(x0, y - 40, XL(lk) - x0, 80); c.fillStyle = "rgba(234,88,12,.18)"; c.fillRect(XL(lk), y - 40, x1 - XL(lk), 80);
    line(c, x0, y, x1, y, "#e2e8f0", 3);
    for (let e = Math.ceil(lk - 4); e <= lk + 4; e++) { line(c, XL(e), y - 8, XL(e), y + 8, "#e2e8f0", 2); txt(c, "10" + sup(e), XL(e), y + 26, { f: F(16, 600), a: "center", c: "#94a3b8" }); }
    txt(c, "Q < K → баруун тийш", x0 + 8, y - 80, { f: F(18, 800), c: "#93c5fd" }); txt(c, "Q > K → зүүн тийш", x1 - 8, y - 80, { f: F(18, 800), c: "#fdba74", a: "right" });
    if (showK) { line(c, XL(lk), y - 44, XL(lk), y + 44, "#22c55e", 5); txt(c, "K", XL(lk) + 14, y - 30, { f: F(22, 800), c: "#4ade80" }); }
    const mark = (q, col, lab, dy) => {
      if (!(q === q)) return; const v = q === Infinity ? lk + 4 : q === 0 ? lk - 4 : Math.log10(q), xx = XL(v);
      c.fillStyle = col; c.beginPath(); c.moveTo(xx, y + dy * 12); c.lineTo(xx - 11, y + dy * 32); c.lineTo(xx + 11, y + dy * 32); c.closePath(); c.fill();
      txt(c, `${lab} = ${sci(q, 2)}`, clamp(xx, x0 + 70, x1 - 70), y + dy * 48, { f: F(17, 800), c: col, a: "center" }); };
    mark(qa, "#60a5fa", "Q(А)", 1); mark(qb, "#fb923c", "Q(Б)", -1);
    const by = 318, bh = Hh - by - 44, n = r.sp.length, gw = (W - 120) / 2, cm = Math.max(...ca, ...cb, 1e-6);
    [ca, cb].forEach((cc, f) => {
      const gx = 60 + f * gw; txt(c, f ? "Б колба" : "А колба", gx, by - 14, { f: F(18, 800), c: f ? "#fdba74" : "#93c5fd" });
      cc.forEach((v, i) => {
        const bw = (gw - 40) / n, h = bh * v / cm; c.fillStyle = r.sp[i][2]; c.fillRect(gx + i * bw + 6, by + bh - h, bw - 12, h);
        txt(c, r.sp[i][0], gx + i * bw + bw / 2, by + bh + 18, { f: F(15, 700), a: "center", c: "#cbd5e1" });
        txt(c, nf(v, 3), gx + i * bw + bw / 2, by + bh - h - 12, { f: F(15, 700), a: "center", c: "#f8fafc" }); });
    });
    txt(c, run ? `t = ${nf(run.n * run.T / NS, 1)} / ${run.T} мин · ${eqA() && eqB() ? "тэнцвэрт хүрсэн" : "явагдаж байна"}` : "Урвал эхлээгүй", W - 26, 36, { f: F(18, 800), a: "right", c: "#fde68a" });
    mon.refresh();
  }
  function summary() {
    const ok = preds.filter((p) => p[1]), dirs = new Set(ok.map((p) => p[0])), cP = Math.min(3, ok.length) * 6 + (dirs.has("fwd") && dirs.has("rev") ? 12 : 0);
    const kn = ks.filter((q) => q[0] !== "unk"), kErr = kn.map((q) => Math.abs(q[1] - RX[q[0]].K) / RX[q[0]].K), cK = kErr.some((e) => e <= 0.05);
    const cU = Number.isFinite(mUnk) && Math.abs(mUnk - Ku) / Ku <= 0.1;
    const by = {}; ks.forEach(([k, v]) => (by[k] ||= []).push(v)); const cC = Object.values(by).some((a) => a.length >= 3 && (Math.max(...a) - Math.min(...a)) / Math.min(...a) <= 0.1);
    const s = cP + (both ? 20 : 0) + (cK ? 20 : 0) + (cU ? 20 : 0) + (cC ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>` +
      `${tick(cP >= 30)} Чиглэлийн таамаг: зөв ${ok.length} / ${preds.length}${dirs.size ? ` (${[...dirs].map((d) => DIRN[d].split(" →")[0]).join("; ")})` : ""} — Q < K ба Q > K тохиолдол хоёулаа хэрэгтэй<br>` +
      `${tick(both)} Хоёр талаас (урвалж ба бүтээгдэхүүнээс) ижил тэнцвэрийн концентрацид хүрснийг хэмжсэн<br>` +
      `${tick(cK)} ICE хүснэгтээр Kc: ${kn.length ? kn.slice(-3).map((q) => `${esc(RX[q[0]].sp.map((x) => x[0]).join("/"))} ${sci(q[1], 3)} (лавлах ${sci(RX[q[0]].K, 3)})`).join("; ") : "хэмжээгүй"}<br>` +
      `${tick(cU)} Үл мэдэгдэх урвалын K = ${Number.isFinite(mUnk) ? sci(mUnk, 3) : "—"} (жинхэнэ ${sci(Ku, 3)} л²/моль², ±10%)<br>` +
      `${tick(cC)} Нэг урвалд ≥ 3 өөр эхлэлээс Kc тогтмол (зөрүү ≤ 10%) — K нь зөвхөн температураас хамаарна`);
    X.step(5); return s;
  }

  const gA = gate(8), gM = gate(4);
  const I = {
    title: "Химийн тэнцвэр: Q ба K, ICE хүснэгт, хоёр талаас тэнцвэрт хүрэх",
    goal: "Эхлэлийн концентрациас урвалын хувь <b>Q₀</b>-г тооцож тэнцвэрийн тогтмол <b>K</b>-тай харьцуулан урвалын <b>чиглэлийг таамаглах</b>; ижил атомын нөөцтэй хоёр колбыг " +
      "<b>урвалжаас ба бүтээгдэхүүнээс</b> эхлүүлж концентрацийн муруй нэг тэнцвэрт нийлэхийг ажиглах; өнгөт бодисын тэнцвэрийн концентрацийг хэмжиж " +
      "<b>ICE (эхлэл–өөрчлөлт–тэнцвэр) хүснэгтээр Kc</b>-г тооцох; үл мэдэгдэх урвалын K-г тодорхойлох.",
    kit: ["Битүү колба 2 ширхэг (А ба Б), термостат блок", "H₂, I₂, HI (721 K); N₂O₄/NO₂ (298 K); CH₃COOH, C₂H₅OH (H₂SO₄ катализатортой)", "Колориметр (I₂, NO₂, A-ийн өнгө), NaOH 0.1 M-ээр титрлэх багаж",
      "Секундомер (хугацаа — минутаар)", "ICE хүснэгтийн загвар", "Үл мэдэгдэх урвал A + 2B ⇌ C (сургалтын)"],
    theory: "<p><b>Урвалын хувь</b> Q = Π[бүтээгдэхүүн]<sup>ν</sup> / Π[урвалж]<sup>ν</sup> — дурын агшинд; тэнцвэрт Q = K<sub>c</sub>. <b>Q &lt; K</b> — урвал баруун тийш (бүтээгдэхүүн үүснэ), " +
      "<b>Q &gt; K</b> — зүүн тийш, <b>Q = K</b> — тэнцвэрт. K нь зөвхөн температураас хамаарна — эхлэлийн концентрациас үл хамаарна.</p>" +
      "<p><b>ICE хүснэгт:</b> I — эхлэлийн концентраци, C — өөрчлөлт ν·x (урвалжид −, бүтээгдэхүүнд +), E = I + C. Нэг бодисын тэнцвэрийн концентрацийг хэмжвэл x, " +
      "үлдсэн бүх E ба K<sub>c</sub> тодорхойлогдоно.</p>" +
      "<p><b>Хоёр талаас:</b> урвалжаас эхэлсэн (А) ба бүгдийг бүтээгдэхүүн болгосон ижил атомын нөөцтэй (Б) колбо нэг тэнцвэрийн төлөвт хүрнэ — динамик тэнцвэр. " +
      "Хийн урвалд K<sub>p</sub> = K<sub>c</sub>·(RT)<sup>Δn</sup>; H₂ + I₂-д Δn = 0 тул K<sub>p</sub> = K<sub>c</sub>.</p>" +
      "<p>Лавлах: H₂ + I₂ ⇌ 2HI K<sub>c</sub> = 50.0 (721 K); N₂O₄ ⇌ 2NO₂ K<sub>c</sub> = 4.63·10⁻³ моль/л (298 K); эфиржих урвал K<sub>c</sub> ≈ 4 (сургалтын). " +
      "Хурдыг энгийн урвалын хуулиар r = k<sub>1</sub>Π[урвалж] − k<sub>−1</sub>Π[бүтээгдэхүүн], k<sub>−1</sub> = k<sub>1</sub>/K гэж загварчилсан; хурдны тогтмол, хэмжилтийн алдаа (± 1%), " +
      "үл мэдэгдэх K — сургалтын утга.</p>",
    safety: "I₂-ийн уур, HI, NO₂ — хортой: колбыг битүүгээр, татах шүүгээнд цэнэглэнэ. 721 K-ийн битүү колба — даралтын эсрэг хамгаалах дэлгэц, халуунд тэсвэртэй бээлий. " +
      "Этанол, этил ацетат шатамхай — задгай галаас хол. Төвлөрсөн H₂SO₄ (катализатор) — хүчлийг бага багаар хийж, хамгаалах шил, бээлий зүүнэ.",
    steps: ["Урвал ба эхлэлийн концентрацийг сонгож Q₀-ийг тооцоол", "Q₀-ийг K-тай харьцуулж чиглэлийг таамагла (Q < K → баруун, Q > K → зүүн)",
      "Урвалыг эхлүүлж хоёр колбод (урвалж ба бүтээгдэхүүнээс) концентрацийн муруйг ажигла", "Тэнцвэрт хүрсний дараа өнгөт бодисыг хэмжиж ICE хүснэгтээр Kc тооцоол",
      "Хоёр талаас ижил тэнцвэрт хүрснийг шалга; эхлэлийг өөрчилж Kc тогтмол эсэхийг үз", "Үл мэдэгдэх урвалын K-г тодорхойлоод дүгнэ"],
    params: [
      { k: "rx", n: "Урвал", opts: RK.map((k) => [k, RX[k].n]), v: "hi" },
      { k: "c1", n: "А колба: 1-р урвалж [R₁]₀", u: "моль/л", min: 0, max: 1, step: 0.01, v: 0.5 },
      { k: "c2", n: "А колба: 2-р урвалж [R₂]₀", u: "моль/л", min: 0, max: 1, step: 0.01, v: 0.5 },
      { k: "c3", n: "А колба: 1-р бүтээгдэхүүн [P₁]₀", u: "моль/л", min: 0, max: 1, step: 0.01, v: 0 },
      { k: "c4", n: "А колба: 2-р бүтээгдэхүүн [P₂]₀", u: "моль/л", min: 0, max: 1, step: 0.01, v: 0 },
      { k: "pred", n: "Таамаг: А колбын чиглэл", opts: [["-", "— сонгоно уу —"], ["fwd", DIRN.fwd], ["rev", DIRN.rev], ["eq", DIRN.eq]], v: "-" },
      { k: "cv", n: "График", opts: [["conc", "Концентраци — хоёр колба"], ["q", "Q (лог) ба K"]], v: "conc" },
    ],
    actions: [{ k: "go", n: "Урвалыг эхлүүлэх", icon: "play", pri: true }, { k: "meas", n: "Тэнцвэрийн концентрацийг хэмжих (ICE)", icon: "rec" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, мин", y: "c, моль/л", type: "line", xr: [0, 60], series: [{ n: "А: [R₁]", c: "#2563eb" }, { n: "А: [P₁]", c: "#dc2626" }, { n: "Б: [R₁]", c: "#93c5fd" }, { n: "Б: [P₁]", c: "#fca5a5" }] },
    cols: ["Урвал", "Колба", "Q₀", "Чиглэл", "x, моль/л", "Kc"],
    view: { pos: [0.1, 5.2, 15.0], target: [0.1, 1.8, 0] },
    reset() { sd = newSeed(); unkGen(); run = null; nm = 0; preds = []; ks = []; both = false; meas = null; mUnk = NaN; setRx(); scaleC(); setChart(); ice(); X.clearRows(); X.result(null); },
    onParam(k) {
      if (k === "rx") { const d = RX[P.rx].d; PK.forEach((p, i) => X.setParam(p, d[i])); run = null; meas = null; setRx(); setChart(); }
      if (PK.includes(k)) { if (run) { run = null; meas = null; X.plotClear(); } X.step(0); }
      if (k === "cv") setChart();
      scaleC(); ice(); dirty = true;
    },
    onAction(k) { if (k === "go") start(); else if (k === "meas") measure(); else if (k === "res") summary(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && run.n < NS) {
        acc += dt * NS / SPAN; let added = false;
        while (acc >= 1 && run.n < NS) { acc -= 1; const h0 = run.h.length; stepRun(); if (run.h.length > h0) added = true; }
        if (added) { const h = run.h[run.h.length - 1], s = ptsOf([h]); s.forEach((p, i) => p[0] && X.plot(i, p[0][0], p[0][1])); }
      }
      moveP(dt);
      if (gA(dt)) {
        assign(); const r = R0(), qa = Qof(r, cur(0)), qb = Qof(r, cur(1));
        an.scr.set([`Q(А) = ${sci(qa, 2)}`, `Q(Б) = ${sci(qb, 2)}`, r.K === r.K ? `K = ${sci(r.K, 2)}` : Number.isFinite(mUnk) ? `K ≈ ${sci(mUnk, 2)}` : "K = ?"]);
        tscr.set([`T = ${r.Tl}`]); dirty = true;
      }
      if (dirty && gM(dt)) { dirty = false; drawMon(); }
    },
    read() {
      const r = R0(), a = cur(0), qa = Qof(r, a), qb = Qof(r, cur(1)), known = r.K === r.K, d = run ? (eqA() ? "тэнцвэрт" : (DIRN[dirOf(qa, Kof())] || "—").split(" →")[1] || "—") : "—";
      return [["Урвал", r.n], ["Хугацаа", run ? nf(run.n * run.T / NS, 1) : "—", "мин"], ["Q₀ (А)", sci(Qof(r, run ? run.a : a), 3)], ["Q (А) / Q (Б)", `${sci(qa, 2)} / ${sci(qb, 2)}`],
        ["K", known ? sci(r.K, 3) : Number.isFinite(mUnk) ? "≈ " + sci(mUnk, 3) : "?"], ["А колбын явц", d.trim()], ["Төлөв", run ? (eqA() && eqB() ? "хоёулаа тэнцвэрт" : "явагдаж байна") : "эхлээгүй"]];
    },
    busy: () => !!run && run.n < NS && !(eqA() && eqB()),
    snap: () => ({ sd, run: run ? { a: run.a, n: run.n } : null, nm, pr: preds, ks, bo: both, ms: meas, mu: Number.isFinite(mUnk) ? mUnk : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      sd = Math.round(num(s.sd, 1, 4294967295, sd)) >>> 0; unkGen(); setRx();
      nm = Math.round(num(s.nm, 0, 1e6, 0)); both = s.bo === true; mUnk = s.mu == null ? NaN : num(s.mu, 1e-9, 1e9, NaN);
      preds = Array.isArray(s.pr) ? s.pr.slice(-30).filter(Array.isArray).map((p) => [oneOf(p[0], ["fwd", "rev", "eq"], "fwd"), p[1] ? 1 : 0]) : [];
      ks = Array.isArray(s.ks) ? s.ks.slice(-20).filter(Array.isArray).map((q) => [oneOf(q[0], RK, "hi"), num(q[1], 0, 1e9, 0)]) : [];
      const r = R0(), ns = r.sp.length;
      if (s.run && Array.isArray(s.run.a) && s.run.a.length === ns) {
        const a = s.run.a.map((v) => num(v, 0, 1, 0)), K = Kof(); run = { a, b: initB(r, a, K), xA: 0, xB: 0, n: 0, h: [], T: winT(r, a, K) };
        const n = Math.round(num(s.run.n, 0, NS, 0)); while (run.n < n) stepRun(); acc = 0;
      } else run = null;
      const okM = (m) => m && typeof m === "object" && Array.isArray(m.E) && m.E.length === ns;
      const mm = (m) => ({ xm: num(m.xm, -10, 10, 0), E: m.E.map((v) => num(v, 0, 10, 0)), K: num(m.K, 0, 1e12, 0) });
      meas = s.ms && okM(s.ms.a) && okM(s.ms.b) ? { a: mm(s.ms.a), b: mm(s.ms.b) } : null;
      scaleC(); setChart(); ice(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

L.sim("cpt", (X, mode, sub) => (M[mode] || M.gibbs)(X, sub));
})();
