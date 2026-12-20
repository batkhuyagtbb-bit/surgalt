/* surgalt.mn — лабораторийн хөдөлгүүр «railm»: төмөр замын тээврийн удирдлага, зохион байгуулалт — 2-р хөдөлгүүр (ангилал «railops»).
   Их сургуулийн «Төмөр замын тээврийн ашиглалт», «Ачаа тээврийн технологи», «Хөдөлгөөний аюулгүй байдал», «Тээврийн эдийн засаг»
   хөтөлбөрийн түвшин; 1520 мм цариг. Норм, нэгж үнэ, хуваарь, урсгал — бүгд СУРГАЛТЫН УТГА (Монголын төмөр замын жишээгээр, албан ёсны тоо биш).
   station — зорчигчийн вокзал: тасалбарын цонх M/M/c (Эрланг C) ↔ seeded үйл явдлын симуляц (batch means 95% итгэх завсар), галт тэрэгт
             тавцан оноох (эзлэлтийн давхцал, ашигтай урт), суух/буух урсгал (шат, хаалга, тасалбар шалгалт), Фруиний LOS (танхим, тавцан, шат)
   freight — ангилах довжоо: отцепийн өнхрөлт dv/dt = g′(i − w)/1000, g′ = g/(1 + 0.42n/q), w₀(T), агаар + салхи, сум, муруй 700/R,
             ТП-1/ТП-2 удаашруулагч, холболтын хурд ≤ 5 км/ц, сумын дор нийлэлт, довжооны өндрийн шалгалт, бүрдүүлэх төлөвлөгөө N·t_эк ≥ c·m, вагоны эргэлт θ
   safety  — муруй: h = 12.5v²/R, дутагдал/илүүдэл, a_нп = v²/R − g·h/s ≤ 0.7 м/с², v_max; Надал (Y/Q)_lim = (tanα − μ)/(1 + μ·tanα) ба бэлдмэл-статик
             Y = H + μQ_дотор, Q_гадна; гарамын анхааруулах хугацаа t = (l_п + l_м + l_о)/v_м + t_г ↔ мэдэгдэх хэсэг; SPAD-ын гүйлт ↔ хамгаалах хэсэг
   econ    — тээвэрлэлтийн өөрийн өртөг: зардлын хэмжигч (галт тэрэг-км, брутто т-км, зүтгүүр-, вагон-, бригад-цаг) × нэгж үнэ + тогтмол, тэнцэх ачаа
             эргэлт, үйл ажиллагааны харьцаа, нэвтрүүлэх чадварын ачаалал; одоо байгаа шугамыг хос зам/цахилгаанжуулалтаар сайжруулах NPV, IRR
   risk    — уулзварын тоон эрсдэл: аюулын бүртгэл, үйл явдлын мод (давтамж × салааны магадлал), FWI, PLL, хувь хүний эрсдэл, F–N ба ALARP
             (VPF × GDF), THR → SIL (EN 50126/50129), seeded Монте-Карло (лог-хэвийн тодорхойгүй байдал, P5/P50/P95)
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; диорам масштабтай (хөндлөн чиглэлд томруулсан). Кадр бүрд геометр, материал
   үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GR = 9.81, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? (v < 0 ? "−" : "") + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SUPC = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sci = (v, d = 1) => { if (!Number.isFinite(v)) return "—"; if (v <= 0) return "0"; const e = Math.floor(Math.log10(v) + 1e-12), m = v / 10 ** e; return (m >= 9.95 && d <= 1 ? "1.0·10" + String(e + 1).split("").map((c) => SUPC[c] || c).join("") : m.toFixed(d) + "·10" + String(e).split("").map((c) => SUPC[c] || c).join("")); };
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const hash = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Date.now() * 2654435761 >>> 0) || 1;
const hm = (min) => { if (!Number.isFinite(min)) return "—"; let m = Math.round(min); m = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
const _a = T ? new T.Vector3() : null, _b = T ? new T.Vector3() : null, _c3 = T ? new T.Vector3() : null;
function imesh(X, geo, mt, n, parent, col) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); for (let i = 0; i < Math.max(1, n); i++) hide(m, i); if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); } return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function put3(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx, ry, rz, "YZX"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 12, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
function mergeG(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
// 3D хоёр цэгийн хоорондох хавтгай дам (зам төмөр, балласт): урт тэнхлэг a→b, w — хөндлөн, h — өндөр, off — хөндлөн шилжилт
function beamG(a, b, w, h, off = 0, yo = 0) {
  _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const Ln = _a.length(); if (Ln < 1e-5) return null; _a.multiplyScalar(1 / Ln);
  _c3.crossVectors(_a, UPV); if (_c3.lengthSq() < 1e-8) _c3.set(0, 0, 1); _c3.normalize(); _b.crossVectors(_c3, _a).normalize();
  const g = new T.BoxGeometry(Ln + 0.004, h, w); _m4.makeBasis(_a, _b, _c3); g.applyMatrix4(_m4);
  g.translate((a[0] + b[0]) / 2 + _c3.x * off + _b.x * yo, (a[1] + b[1]) / 2 + _c3.y * off + _b.y * yo, (a[2] + b[2]) / 2 + _c3.z * off + _b.z * yo); return g;
}
// зам: олон шугамын (polyline [[x,y,z],…]) жагсаалтаас зам төмөр + балласт (2 merged mesh) — нэг удаа барина
function trackGeo(lines, ga = 0.07) {
  const R = [], B = [];
  for (const pts of lines) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    for (const s of [-1, 1]) { const g = beamG(a, b, 0.012, 0.016, s * ga / 2, 0.03); if (g) R.push(g); }
    const gb = beamG(a, b, ga * 2.4, 0.022, 0, 0.004); if (gb) B.push(gb);
  }
  return [mergeG(R), mergeG(B)];
}
function trackMesh(X, lines, o = {}) {
  const [gr, gb] = trackGeo(lines, o.ga ?? 0.07);
  const rm = new T.Mesh(gr, own(X, o.rail || "#a1a1aa", { m: 0.8, r: 0.35 })), bm = new T.Mesh(gb, own(X, o.bal || "#8b857a", { r: 0.95 }));
  bm.receiveShadow = true; X.g.add(rm, bm); return { rm, bm };
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.38, 0, -0.06); g.add(leg); }); }
  return { g, scr };
}
// сум (хүч): гол + үзүүр, урт ба чиглэлийг тохируулна (геометр нэг удаа)
function arrow(X, hex, r = 0.025) {
  const g = new T.Group(), m = own(X, hex, { e: hex, ei: 0.5, r: 0.4 });
  const sh = new T.Mesh(cylG(r, 1), m), hd = new T.Mesh(new T.ConeGeometry(r * 2.6, 1, 14), m); g.add(sh, hd); X.g.add(g);
  const A = { g, set(x, y, z, dx, dy, dz, len) {
    const l = Math.max(1e-3, len); g.position.set(x, y, z); _v.set(dx, dy, dz); if (_v.lengthSq() < 1e-9) _v.set(0, 1, 0); _v.normalize(); g.quaternion.setFromUnitVectors(UPV, _v);
    const hl = Math.min(l * 0.4, r * 7); sh.scale.set(1, Math.max(1e-3, l - hl), 1); hd.scale.set(1, hl, 1); hd.position.y = l - hl / 2; g.visible = len > 1e-3; } };
  return A;
}

const M = {};

/* ======================= station — зорчигчийн вокзал: M/M/c, тавцан, суух/буух урсгал, Фруиний LOS ======================= */
M.station = (X) => {
  const P = X.p, low = LOW(), NP = low ? 150 : 400, KV = low ? 8 : 3, HW = 3, TEND = 120, MX = 33.3, TA = 3.0, AH = 850, QS = 56, QW = 75, NCELL = 24, QCAP = 4000, NC = 80;
  // тавцан: L — урт (м), W — ашигтай өргөн (захын 0.9 м хамгаалах зурвасыг хасаад), xs — шат/хаалганы байрлал (м), 3D байрлал
  const GP = [
    { n: "1-р тавцан (хажуугийн)", L: 520, W: 8.2, xs: 226, z: -1.32, w3: 0.56, x0: -7.8, st: false },
    { n: "Арлан тавцан (2, 3-р зам)", L: 430, W: 4.2, xs: 182, z: 0.75, w3: 0.8, x0: -6.45, st: true } ];
  const TZ = [0, -0.74, 0.1, 1.4], TL = [0, 520, 430, 430], grpOf = (k) => (k === 1 ? 0 : 1);
  // сургалтын хуваарь: мин (07:00-оос), A — буух, B — суух зорчигч
  const TD = [
    { no: "501", n: "Улаанбаатар → Эрдэнэт", k: "dep", ta: null, td: 45, cars: 12, A: 0, B: 380 },
    { no: "502", n: "Замын-Үүд → Улаанбаатар", k: "arr", ta: 55, td: null, cars: 14, A: 520, B: 0 },
    { no: "503", n: "Москва → Бээжин (дамжин өнгөрөх)", k: "thr", ta: 65, td: 90, cars: 15, A: 90, B: 140 },
    { no: "504", n: "Сүхбаатар → Улаанбаатар", k: "arr", ta: 80, td: null, cars: 10, A: 300, B: 0 },
    { no: "505", n: "Улаанбаатар → Замын-Үүд", k: "dep", ta: null, td: 110, cars: 17, A: 0, B: 640 } ];
  const NT = TD.length, lenOf = (d) => 36 + d.cars * 25.5;
  const occOf = (j) => { const d = TD[j]; return d.k === "dep" ? [d.td - +P.topen, d.td + 2] : d.k === "arr" ? [d.ta - 1, d.ta + 20] : [d.ta - 1, d.td + 2]; };
  for (const g of GP) {
    const cl = g.L / NCELL; g.cl = cl; g.cellA = cl * g.W; g.wn = new Float64Array(NCELL); g.cdf = new Float64Array(NCELL); let s = 0;
    for (let i = 0; i < NCELL; i++) { const u = (i + 0.5) * cl; g.wn[i] = 0.35 + 2.0 * Math.exp(-Math.abs(u - g.xs) / 45); s += g.wn[i]; }
    let c = 0, mx = 0; for (let i = 0; i < NCELL; i++) { g.wn[i] /= s; mx = Math.max(mx, g.wn[i]); c += g.wn[i]; g.cdf[i] = c; }
    g.maxwn = mx; g.N = 0; g.aNow = Infinity; g.qNow = 0;
  }
  const losW = (a) => a >= 1.21 ? "A" : a >= 0.93 ? "B" : a >= 0.65 ? "C" : a >= 0.28 ? "D" : a >= 0.19 ? "E" : "F";
  const losS = (q) => q <= 16 ? "A" : q <= 23 ? "B" : q <= 33 ? "C" : q <= 43 ? "D" : q <= 56 ? "E" : "F";
  const LHEX = { A: "#22c55e", B: "#84cc16", C: "#eab308", D: "#f97316", E: "#dc2626", F: "#7f1d1d", "-": "#cbd5e1" };
  const LC = {}; for (const k in LHEX) LC[k] = X.col(LHEX[k]);

  /* ---- тасалбарын цонх: M/M/c — Эрланг C ба үйл явдлын симуляц ---- */
  const cOf = () => clamp(Math.round(+P.c), 1, 8), lamS = () => +P.lam / 3600, muS = () => 1 / Math.max(1, +P.ts);
  function erlang(c, lam, mu) {
    const a = lam / mu, rho = a / c; if (rho >= 1) return { a, rho, C: 1, Wq: Infinity, Lq: Infinity };
    let term = 1, sum = 0; for (let k = 0; k < c; k++) { sum += term; term *= a / (k + 1); }
    const pc = term / (1 - rho), C = pc / (sum + pc), Wq = C / (c * mu - lam); return { a, rho, C, Wq, Lq: lam * Wq };
  }
  let D = null;
  const expo = (r, rate) => -Math.log(1 - r()) / Math.max(1e-9, rate);
  function desReset() { const r = rng(seed ^ 0x9e3779b9); D = { r, tA: 0, srv: new Float64Array(8).fill(Infinity), q: new Float64Array(QCAP), qh: 0, qn: 0, tl: 0, areaQ: 0, n: 0, sw: 0, bm: [], bs: 0, bc: 0, lost: 0, served: 0, nW: 0 }; D.tA = expo(r, lamS()); }
  function rec(w) { D.n++; D.sw += w; if (w > 0) D.nW++; D.bs += w; D.bc++; if (D.bc === 25) { if (D.bm.length < 400) D.bm.push(D.bs / 25); D.bs = 0; D.bc = 0; } }
  function desTo(tEnd) {
    const c = cOf(), lam = lamS(), mu = muS(); let g = 0;
    while (g++ < 20000) {
      let k = -1, tk = Infinity; for (let i = 0; i < 8; i++) if (D.srv[i] < tk) { tk = D.srv[i]; k = i; }
      const tn = Math.min(D.tA, tk); if (tn > tEnd) break;
      D.areaQ += D.qn * (tn - D.tl); D.tl = tn;
      if (D.tA <= tk) {
        let f = -1; for (let i = 0; i < c; i++) if (D.srv[i] === Infinity) { f = i; break; }
        if (f >= 0) { D.srv[f] = tn + expo(D.r, mu); rec(0); } else if (D.qn < QCAP) { D.q[(D.qh + D.qn) % QCAP] = tn; D.qn++; } else D.lost++;
        D.tA = tn + expo(D.r, lam);
      } else {
        D.served++;
        if (k < c && D.qn > 0) { const ta = D.q[D.qh]; D.qh = (D.qh + 1) % QCAP; D.qn--; D.srv[k] = tk + expo(D.r, mu); rec(tk - ta); } else D.srv[k] = Infinity;
      }
    }
    D.areaQ += D.qn * (tEnd - D.tl); D.tl = tEnd;
  }
  function desFill() { const c = cOf(), mu = muS(); for (let i = 0; i < c; i++) if (D.srv[i] === Infinity && D.qn > 0) { const ta = D.q[D.qh]; D.qh = (D.qh + 1) % QCAP; D.qn--; D.srv[i] = t + expo(D.r, mu); rec(t - ta); } }
  const busyN = () => { let b = 0; for (let i = 0; i < 8; i++) if (D.srv[i] !== Infinity) b++; return b; };
  function ci95() { const b = D.bm, n = b.length; if (n < 5) return null; let m = 0; for (const x of b) m += x; m /= n; let v = 0; for (const x of b) v += (x - m) * (x - m); v /= n - 1; return { m, h: 1.96 * Math.sqrt(v / n) }; }

  /* ---- төлөв ---- */
  let seed = 1, t = 0, acc = 0, run = true, done = false, AS = [1, 1, 2, 2, 3], S = [], occT = [-1, -1, -1, -1], hallN = 0;
  let mins = { hall: Infinity, g: [Infinity, Infinity], q: [0, 0] }, serQ = [], serD0 = [], serD1 = [], dirty = true, uiKey = "", bKey = "", chartN = 0;
  // хамтын replay: явцын дундах параметр (c, λ, …) ба тавцан оноолтын өөрчлөлтийг {t, k, v} жагсаалтаар бүртгэнэ (p0, as0 — эхний утга)
  const DYN = ["c", "lam", "ts", "topen", "ws", "tb", "sep", "temp"], MAXCH = 200;
  let ch = [], p0 = {}, as0 = AS.slice();
  // параметрийн утгыг тодорхойлолтоор нь цэвэрлэнэ (хамтрагчаас ирсэн утга)
  function pvS(k, v) { const d = I.params.find((p) => p.k === k); if (!d) return v; if (d.bool) return !!v; const x = +v; return Number.isFinite(x) ? clamp(x, d.min, d.max) : +d.v; }
  const logCh = (e) => { if (ch.length >= MAXCH) { X.note(`Өөрчлөлтийн бүртгэл дүүрэв (${MAXCH}) — хамтрагч дээр давтагдахгүй; «Шинэ симуляц» эхлүүлнэ үү`, true); return false; } e.t = t; ch.push(e); return true; };
  function resetSim() {
    t = 0; acc = 0; done = false; occT = [-1, -1, -1, -1]; hallN = 0; ch = []; p0 = {}; for (const k of DYN) p0[k] = pvS(k, P[k]); as0 = AS.slice();
    S = TD.map(() => ({ st: "wait", hall: 0, plat: 0, brd: 0, arrB: 0, alT: 0, alP: 0, tIn: 0, tAt: 0, tOut: -1e9, delay: 0, blk: 0, pm: 0, minA: Infinity }));
    mins = { hall: Infinity, g: [Infinity, Infinity], q: [0, 0] }; serQ = []; serD0 = []; serD1 = []; for (const g of GP) { g.N = 0; g.aNow = Infinity; g.qNow = 0; }
    desReset(); X.clearRows(); X.result(null); dirty = true; uiKey = ""; bKey = "";
  }

  /* ---- тавцангийн төлөвлөгөөний шалгалт: эзлэлтийн давхцал (+3 мин чөлөөлөлт), ашигтай урт ---- */
  function planCheck() {
    const conf = [], len = [];
    for (let i = 0; i < NT; i++) {
      if (lenOf(TD[i]) > TL[AS[i]]) len.push(i);
      for (let j = i + 1; j < NT; j++) if (AS[i] === AS[j]) { const a = occOf(i), b = occOf(j); if (a[0] < b[1] + HW && b[0] < a[1] + HW) conf.push([i, j]); }
    }
    return { conf, len };
  }
  function autoAssign() {
    const ord = TD.map((d, j) => j).sort((a, b) => lenOf(TD[b]) - lenOf(TD[a])), as = [0, 0, 0, 0, 0];
    for (const j of ord) {
      let best = 0;
      for (const k of [1, 2, 3]) {
        if (lenOf(TD[j]) > TL[k]) continue; const a = occOf(j); let ok = true;
        for (let i = 0; i < NT; i++) if (as[i] === k) { const b = occOf(i); if (a[0] < b[1] + HW && b[0] < a[1] + HW) { ok = false; break; } }
        if (ok) { best = k; break; }
      }
      as[j] = best || 1;
    }
    for (let j = 0; j < NT; j++) if (S[j].st === "wait" && AS[j] !== as[j]) { if (!logCh({ k: "as", j, v: as[j] })) break; AS[j] = as[j]; }
  }

  /* ---- 1 секундын алхам ---- */
  function stepSim() {
    t += 1; const tm = t / 60, sep = !!P.sep, tb = Math.max(1, +P.tb), ws = Math.max(0.5, +P.ws);
    desTo(t);
    for (let j = 0; j < NT; j++) {
      const d = TD[j], s = S[j], k = AS[j];
      if (s.st === "wait") { if (tm >= occOf(j)[0]) { if (occT[k] < 0) { s.st = "in"; s.tIn = t; occT[k] = j; } else s.blk += 1 / 60; } }
      else if (s.st === "in" && t - s.tIn >= 60) { s.st = "at"; s.tAt = t; s.alT = d.A; }
      if (d.B > 0 && tm > d.td - 55 && tm <= d.td - 6) { const a = d.B / (49 * 60); s.arrB += a; s.hall += a; }
    }
    // гарц: 1-р тавцан — танхимын хаалга (6 м), арлан тавцан — 2 шат (тус бүр ws м) ба газар доорх гарц
    for (let gi = 0; gi < 2; gi++) {
      const g = GP[gi]; let Dd = 0, Ud = 0;
      for (let j = 0; j < NT; j++) { if (grpOf(AS[j]) !== gi) continue; const s = S[j]; if (s.st === "at" && TD[j].B > 0) Dd += s.hall; Ud += s.alP; }
      g.qNow = 0; if (Dd + Ud < 1e-6) continue;
      let cd, cu;
      if (!g.st) { cd = cu = 6 * QW / 60; }
      else if (sep) { cd = cu = ws * QS / 60; }
      else { const both = Dd > 0.5 && Ud > 0.5, r = both ? Math.min(Dd, Ud) / (Dd + Ud) : 0, tot = 2 * ws * QS / 60 * (1 - 1.2 * r * (1 - r)); cd = both ? tot * Dd / (Dd + Ud) : tot; cu = both ? tot * Ud / (Dd + Ud) : tot; }
      const md = Math.min(Dd, cd), mu = Math.min(Ud, cu);
      for (let j = 0; j < NT; j++) { if (grpOf(AS[j]) !== gi) continue; const s = S[j]; if (Dd > 0 && s.st === "at" && TD[j].B > 0) { const x = s.hall / Dd * md; s.hall -= x; s.plat += x; } if (Ud > 0) s.alP -= s.alP / Ud * mu; }
      const q = !g.st ? Math.max(md, mu) * 60 / 6 : sep ? Math.max(md, mu) * 60 / ws : (md + mu) * 60 / (2 * ws);
      g.qNow = q; if (q > mins.q[gi]) mins.q[gi] = q;
    }
    // хаалга: буух n/t_a, суух n/t_b (салгаагүй үед хоёулаа зэрэг → харилцан саад φ = 0.65)
    for (let j = 0; j < NT; j++) {
      const d = TD[j], s = S[j]; if (s.st !== "at") continue;
      const nd = d.cars;
      if (s.alT > 0) { const x = Math.min(s.alT, nd / TA * (!sep && s.plat > 0.5 ? 0.65 : 1)); s.alT -= x; s.alP += x; }
      if (s.plat > 0 && (!sep || s.alT <= 0.01)) { const x = Math.min(s.plat, nd / tb * (!sep && s.alT > 0.01 ? 0.65 : 1)); s.plat -= x; s.brd += x; }
      s.pm += s.plat / 60;
      if (d.k === "arr") { if (s.alT < 0.5 && tm >= Math.max(d.ta + 20, s.tAt / 60 + 12)) depart(j); }
      else if (tm >= d.td && s.hall + s.plat < 0.5 && s.alT < 0.5) depart(j);
    }
    // нягтрал ба LOS
    for (let gi = 0; gi < 2; gi++) {
      const g = GP[gi]; let N = 0; for (let j = 0; j < NT; j++) if (grpOf(AS[j]) === gi) N += S[j].plat + S[j].alP;
      g.N = N; const a = N > 2 ? g.cellA / (N * g.maxwn) : Infinity; g.aNow = a; if (a < mins.g[gi]) mins.g[gi] = a;
      for (let j = 0; j < NT; j++) if (grpOf(AS[j]) === gi && S[j].st === "at" && a < S[j].minA) S[j].minA = a;
    }
    let hp = D.qn + busyN(); for (let j = 0; j < NT; j++) hp += S[j].hall; hallN = hp;
    const ah = hp > 2 ? AH / hp : Infinity; if (ah < mins.hall) mins.hall = ah;
    if (t % 30 === 0) {
      if (D.n) { serQ.push([+tm.toFixed(2), +(D.sw / D.n / 60).toFixed(3)]); if (serQ.length > 600) serQ.shift(); }
      serD0.push([+tm.toFixed(2), +Math.min(5, GP[0].aNow).toFixed(3)]); serD1.push([+tm.toFixed(2), +Math.min(5, GP[1].aNow).toFixed(3)]);
      if (serD0.length > 600) { serD0.shift(); serD1.shift(); }
    }
    if (tm >= TEND && !done) { done = true; run = false; X.act("run", { n: "Үргэлжлүүлэх", icon: "play", on: true }); summary(true); }
  }
  const doorMin = (d) => { const tb = +P.tb; return d.cars ? ((d.A * TA + d.B * tb) / d.cars / (P.sep || !d.A || !d.B ? 1 : 0.65) + 60) / 60 : 0; };
  function depart(j) {
    const d = TD[j], s = S[j]; s.st = "gone"; s.tOut = t; if (occT[AS[j]] === j) occT[AS[j]] = -1;
    s.delay = d.k === "arr" ? s.blk : Math.max(0, t / 60 - d.td);
    const tooLong = lenOf(d) > TL[AS[j]], cw = s.brd > 1 ? s.pm / s.brd : 0, notes = [];
    if (tooLong) notes.push("тавцанд багтаагүй");
    if (s.blk > 0.2) notes.push(`зам эзлэгдсэн — ${nf(s.blk, 1)} мин хүлээв`);
    if (d.B > 0 && +P.temp < -10 && cw > 8) notes.push(`хүйтэнд ${nf(cw, 0)} мин`);
    X.row([`№${d.no}`, d.n, `${AS[j]}-р зам`, `${Math.round(lenOf(d))} / ${TL[AS[j]]}`, Math.round(d.A), Math.round(s.brd), +nf(doorMin(d), 1), +nf(s.delay, 1), Number.isFinite(s.minA) ? `${nf(s.minA, 2)} (${losW(s.minA)})` : "—", notes.join("; ") || "хэвийн"]);
    dirty = true; X.step(3);
  }
  const coldWait = () => { let pm = 0, b = 0; for (let j = 0; j < NT; j++) if (TD[j].B > 0) { pm += S[j].pm; b += S[j].brd; } return b > 1 ? pm / b : 0; };

  function summary(fin) {
    const pc = planCheck(), c = cOf(), E = erlang(c, lamS(), muS()), wq = D.n ? D.sw / D.n : 0, ci = ci95();
    let sc = 0; const ok = (b) => b ? "✓" : "✗";
    const sT = E.rho < 1 && wq / 60 <= 5 ? 20 : E.rho < 1 && wq / 60 <= 10 ? 10 : 0; sc += sT;
    const sP = Math.max(0, 25 - 10 * pc.conf.length - 10 * pc.len.length); sc += sP;
    const amin = Math.min(mins.g[0], mins.g[1]), sL = amin >= 0.65 ? 15 : amin >= 0.28 ? 8 : 0; sc += sL;
    const sH = mins.hall >= 0.65 ? 10 : mins.hall >= 0.28 ? 5 : 0; sc += sH;
    const qx = Math.max(mins.q[0], mins.q[1]), sS = qx <= 43 ? 10 : qx <= 56 ? 5 : 0; sc += sS;
    let dl = 0; for (let j = 0; j < NT; j++) dl += S[j].delay + (TD[j].k === "thr" ? S[j].blk : 0); const sD = Math.max(0, Math.round(10 - 2 * dl)); sc += sD;
    const cw = coldWait(), sC = +P.temp >= -10 || cw <= 8 ? 10 : cw <= 15 ? 5 : 0; sc += sC;
    X.step(4);
    X.result(`<b>${fin ? "Оргил цаг дууслаа (07:00–09:00)" : "Явцын үнэлгээ"} — оноо ${sc}/100.</b><br>` +
      `${ok(sT === 20)} Тасалбарын цонх: c = ${c}, ρ = ${nf(E.rho, 2)}; Эрланг C: P(хүлээх) = ${nf(E.C, 2)}, W<sub>q</sub> = ${Number.isFinite(E.Wq) ? nf(E.Wq / 60, 2) + " мин" : "∞ (тогтворгүй)"}; симуляц: W<sub>q</sub> = ${nf(wq / 60, 2)} мин${ci ? ` (95% ИИ ${nf(ci.m / 60, 2)} ± ${nf(ci.h / 60, 2)})` : ""}, n = ${D.n} (зорилт ≤ 5 мин).<br>` +
      `${ok(sP === 25)} Тавцан оноолт: давхцал ${pc.conf.length ? pc.conf.map(([a, b]) => `№${TD[a].no}↔№${TD[b].no}`).join(", ") : "алга"}; урт хэтэрсэн ${pc.len.length ? pc.len.map((j) => "№" + TD[j].no).join(", ") : "алга"}.<br>` +
      `${ok(sL === 15)} Тавцангийн хамгийн нягт хэсэг: ${nf(mins.g[0], 2)} / ${nf(mins.g[1], 2)} м²/хүн (LOS ${losW(mins.g[0])} / ${losW(mins.g[1])}, зорилт ≥ C).<br>` +
      `${ok(sH === 10)} Танхим: ${nf(mins.hall, 2)} м²/хүн (LOS ${losW(mins.hall)}). ${ok(sS === 10)} Шат/гарц: оргил урсгал ${nf(qx, 0)} хүн/мин/м (LOS ${losS(qx)}).<br>` +
      `${ok(sD === 10)} Хоцролт нийт ${nf(dl, 1)} мин. ${ok(sC === 10)} Тавцанд дундаж хүлээх ${nf(cw, 1)} мин (T = ${+P.temp} °C).`);
    return sc;
  }

  /* ---- 3D: танхим, тасалбарын цонх, тавцан, шат, зам, самбар ---- */
  X.add(X.box(10.0, 0.05, 1.75, "#e7e5e4", { r: 0.85 }), -2.8, 0, -2.58);
  X.add(X.box(10.0, 0.62, 0.08, "#d6d3d1", { r: 0.8 }), -2.8, 0, -3.45);
  X.add(X.box(0.08, 0.62, 1.75, "#d6d3d1", { r: 0.8 }), -7.8, 0, -2.58);
  const front = X.box(10.0, 0.16, 0.06, "#a8a29e", { r: 0.8 }); X.add(front, -2.8, 0, -1.72); X.tag(front, "Танхимын тавцан руу гарах хаалга (6 м өргөн, 75 хүн/мин/м — сургалтын)");
  const WX = (i) => -7.35 + i * 0.6;
  const booth = new T.InstancedMesh(boxG(0.5, 0.42, 0.22), own(X, "#f5f5f4", { r: 0.7 }), 8), wl = imesh(X, boxG(0.3, 0.12, 0.02), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 8, null, "#475569");
  for (let i = 0; i < 8; i++) { put(booth, i, WX(i), 0, -3.3); put(wl, i, WX(i), 0.26, -3.18); } X.g.add(booth); U(booth); U(wl);
  X.tag(booth, "Тасалбарын цонх: нэгдсэн дараалал (M/M/c) — ногоон гэрэл = нээлттэй цонх");
  const p1 = X.box(15.6, 0.09, 0.62, "#d6d3d1", { r: 0.85 }); X.add(p1, 0, 0, GP[0].z); X.tag(p1, "1-р тавцан: 520 м, ашигтай өргөн 8.2 м (захын хамгаалах зурвасыг хасав)");
  const p2 = X.box(12.9, 0.09, 0.82, "#d6d3d1", { r: 0.85 }); X.add(p2, 0, 0, GP[1].z); X.tag(p2, "Арлан тавцан (2, 3-р зам): 430 м, өргөн 6 м → ашигтай 4.2 м");
  trackMesh(X, [1, 2, 3].map((k) => [[-8, 0, TZ[k]], [8, 0, TZ[k]]]));
  const heat = GP.map((g) => {
    const geo = new T.PlaneGeometry(g.L / MX, g.w3 * 0.92, NCELL, 1); geo.rotateX(-Math.PI / 2);
    const col = new Float32Array(geo.attributes.position.count * 3); geo.setAttribute("color", new T.BufferAttribute(col, 3));
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.78, depthWrite: false, toneMapped: false }));
    m.position.set(g.x0 + g.L / MX / 2, 0.095, g.z); m.renderOrder = 2; X.g.add(m); X.tag(m, `${g.n}: нягтралын зураг — Фруиний LOS (ногоон A … хүрэн F)`); return { geo, col };
  });
  const stairM = [own(X, "#94a3b8", { r: 0.7 }), own(X, "#94a3b8", { r: 0.7 })], stairX = [-1.5, -0.5];
  stairM.forEach((m, i) => { const gs = []; for (let k = 0; k < 6; k++) gs.push(boxG(0.3, 0.015, 0.09, 0, 0.09 - k * 0.015, -0.27 + k * 0.09)); const st = new T.Mesh(mergeG(gs), m); st.position.set(stairX[i], 0, GP[1].z); X.g.add(st); X.tag(st, i ? "Шат Б — урсгалыг салгахад: зөвхөн гарах (буусан зорчигч)" : "Шат А — урсгалыг салгахад: зөвхөн орох (суух зорчигч)"); });
  const tun = X.box(1.4, 0.012, 2.0, "#334155", { op: 0.35 }); X.add(tun, -1.0, 0.002, -0.6); X.tag(tun, "Газар доорх гарц (схем): танхим ↔ арлан тавцангийн шат");
  const car = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.5, m: 0.2 }), NC, null, "#166534"); X.tag(car, "Галт тэрэг: зүтгүүр 36 м + вагон 25.5 м");
  const cCar = X.col("#166534"), cLoc = X.col("#1d4ed8"), cInt = X.col("#7f1d1d");
  const figG = mergeG([cylG(0.03, 0.12, 0, 0, 0, 8), (() => { const s = new T.SphereGeometry(0.03, 8, 6); s.translate(0, 0.15, 0); return s; })()]);
  const fig = imesh(X, figG, own(X, "#ffffff", { r: 0.7 }), NP, null, "#64748b"); X.tag(fig, `Зорчигч (тавцан, танхимд 1 дүрс = ${KV} хүн; дараалалд 1 = 1)`);
  const cQ = X.col("#2563eb"), cSv = X.col("#7c3aed"), cH = X.col("#64748b"), cB = X.col("#f59e0b"), cAl = X.col("#16a34a"), cWon = X.col("#22c55e"), cWoff = X.col("#475569");
  const brd = stand(X, 4.6, 2.3, 0.3, { px: 1024, bg: "#0b1220" }); X.add(brd.g, 5.1, 0, -2.9); X.tag(brd.scr.mesh, "Галт тэрэгний хуваарийн самбар");
  X.label("Тасалбарын танхим", [-5.4, 0.75, -3.2]); X.label("Хүлээлгийн танхим", [-0.5, 0.75, -3.2]);
  X.label("1-р зам", [7.3, 0.3, TZ[1]]); X.label("2-р зам", [7.3, 0.3, TZ[2]]); X.label("3-р зам", [7.3, 0.3, TZ[3]]);

  let wlKey = -1;
  function drawWin() { const c = cOf(); if (c === wlKey) return; wlKey = c; for (let i = 0; i < 8; i++) wl.setColorAt(i, i < c ? cWon : cWoff); U(wl); }
  function drawFigs() {
    let n = 0;
    for (let i = 0; i < 8 && n < NP; i++) if (D.srv[i] !== Infinity) { put(fig, n, WX(i), 0.05, -3.0); fig.setColorAt(n++, cSv); }
    const qn = Math.min(D.qn, 72);
    for (let q = 0; q < qn && n < NP; q++) { const row = (q / 12) | 0, cl = q % 12; put(fig, n, -7.2 + (row % 2 ? 11 - cl : cl) * 0.33, 0.05, -2.8 + row * 0.15); fig.setColorAt(n++, cQ); }
    let hw = 0; for (let j = 0; j < NT; j++) hw += S[j].hall;
    const nh = Math.min(Math.round(hw / KV), 154);
    for (let i = 0; i < nh && n < NP; i++) { const c = i % 22, r = (i / 22) | 0; put(fig, n, -2.7 + c * 0.2 + (hash(i) - 0.5) * 0.08, 0.05, -3.15 + r * 0.17 + (hash(i + 99) - 0.5) * 0.06); fig.setColorAt(n++, cH); }
    for (let gi = 0; gi < 2; gi++) {
      const g = GP[gi]; let pb = 0, pa = 0; for (let j = 0; j < NT; j++) if (grpOf(AS[j]) === gi) { pb += S[j].plat; pa += S[j].alP; }
      const nb = Math.round(pb / KV), na = Math.round(pa / KV), tot = Math.min(nb + na, NP - n);
      for (let m = 0; m < tot; m++) {
        const pu = (m + 0.5) / tot; let ci = 0; while (ci < NCELL - 1 && g.cdf[ci] < pu) ci++;
        const u = (ci + hash(m * 3 + gi * 977)) * g.cl;
        put(fig, n, g.x0 + u / MX, 0.09, g.z + (hash(m * 7 + 1 + gi * 31) - 0.5) * g.w3 * 0.8); fig.setColorAt(n++, m < nb ? cB : cAl);
      }
    }
    for (; n < NP; n++) hide(fig, n); U(fig);
  }
  function drawTrains() {
    let n = 0;
    for (let j = 0; j < NT; j++) {
      const s = S[j], d = TD[j]; let sh;
      if (s.st === "in") { const p = clamp((t - s.tIn) / 60, 0, 1); sh = (1 - p) * (1 - p) * 10; }
      else if (s.st === "at") sh = 0;
      else if (s.st === "gone" && t - s.tOut < 45) { const p = (t - s.tOut) / 45; sh = -p * p * 16; }
      else continue;
      const k = AS[j], z = TZ[k]; let x = GP[grpOf(k)].x0 + 0.12 + sh;
      for (let c = 0; c < d.cars + 2 && n < NC; c++) {
        const w = (c < 2 ? 18 : 25.5) / MX, xc = x + w / 2;
        if (xc < -8.1 || xc > 8.1) hide(car, n); else { put(car, n, xc, 0.05, z, w * 0.94, 0.17, 0.2); car.setColorAt(n, c < 2 ? cLoc : d.k === "thr" ? cInt : cCar); }
        n++; x += w;
      }
    }
    for (; n < NC; n++) hide(car, n); U(car);
  }
  function drawHeat() {
    for (let gi = 0; gi < 2; gi++) {
      const g = GP[gi], h = heat[gi], N = g.N;
      for (let ix = 0; ix <= NCELL; ix++) {
        const w = (g.wn[Math.max(0, ix - 1)] + g.wn[Math.min(NCELL - 1, ix)]) / 2, a = N > 2 ? g.cellA / (N * w) : Infinity, c = N > 2 ? LC[losW(a)] : LC["-"];
        for (let iy = 0; iy < 2; iy++) { const o = (iy * (NCELL + 1) + ix) * 3; h.col[o] = c.r; h.col[o + 1] = c.g; h.col[o + 2] = c.b; }
      }
      h.geo.attributes.color.needsUpdate = true;
    }
    for (let i = 0; i < 2; i++) stairM[i].color.copy(GP[1].qNow > 0.5 ? LC[losS(GP[1].qNow)] : LC["-"]);
  }
  function drawBoard() {
    const tm = t / 60; let key = String(Math.floor(tm)); for (let j = 0; j < NT; j++) key += S[j].st[0] + AS[j];
    if (key === bKey) return; bKey = key;
    brd.scr.set((c, W, Hh) => {
      txt(c, "ГАЛТ ТЭРЭГНИЙ ХУВААРЬ", 28, 40, { f: F(34, 800), c: "#fde68a" }); txt(c, hm(420 + tm), W - 28, 40, { f: F(40, 800), c: "#fde68a", a: "right" });
      const y0 = 100, rh = (Hh - y0 - 20) / NT;
      txt(c, "Цаг", 28, 78, { f: F(20, 700), c: "#94a3b8" }); txt(c, "Галт тэрэг", 140, 78, { f: F(20, 700), c: "#94a3b8" }); txt(c, "Зам", 720, 78, { f: F(20, 700), c: "#94a3b8" }); txt(c, "Төлөв", 800, 78, { f: F(20, 700), c: "#94a3b8" });
      for (let j = 0; j < NT; j++) {
        const d = TD[j], s = S[j], y = y0 + rh * (j + 0.5), tt = d.k === "arr" ? d.ta : d.td;
        const st = s.st === "gone" ? (s.delay > 0.5 ? `явсан +${nf(s.delay, 0)}` : "явсан") : s.st === "at" ? (d.B > 0 ? "СУУЛТ" : "буулт") : s.st === "in" ? "ирж байна" : s.blk > 0 ? "зам эзэлсэн" : "хүлээгдэж";
        txt(c, hm(420 + tt), 28, y, { f: F(26, 800), c: "#f8fafc" }); txt(c, `${d.no} ${d.n}`.slice(0, 38), 140, y, { f: F(24, 700), c: "#e2e8f0" });
        txt(c, String(AS[j]), 735, y, { f: F(28, 800), c: lenOf(d) > TL[AS[j]] ? "#f87171" : "#86efac" });
        txt(c, st, 800, y, { f: F(24, 800), c: s.st === "at" ? "#4ade80" : s.blk > 0 ? "#f87171" : "#cbd5e1" });
      }
    });
  }
  function drawUI() {
    const pc = planCheck(), key = AS.join("") + "|" + pc.conf.map((c) => c.join("-")).join(",") + "|" + pc.len.join(",") + "|" + P.topen + "|" + S.map((s) => s.st === "wait" ? 0 : 1).join("");
    if (key === uiKey) return; uiKey = key;
    const bad = new Set(); pc.conf.forEach(([a, b]) => { bad.add(a); bad.add(b); });
    const rows = TD.map((d, j) => { const o = occOf(j), lock = S[j].st !== "wait";
      const bt = [1, 2, 3].map((k) => { const on = AS[j] === k, err = on && (bad.has(j) || pc.len.includes(j)), tl = lenOf(d) > TL[k];
        return `<button type="button" data-j="${j}" data-k="${k}" ${lock ? "disabled" : ""} style="min-width:40px;min-height:40px;margin:1px;border-radius:8px;font-weight:800;border:2px solid ${on ? (err ? "#dc2626" : "#15803d") : "#cbd5e1"};background:${on ? (err ? "#fee2e2" : "#dcfce7") : "#fff"};color:${tl ? "#94a3b8" : "#0f172a"}">${k}</button>`; }).join("");
      return `<tr><td style="padding:3px 4px"><b>№${d.no}</b> ${esc(d.n)}<br><small>${d.k === "dep" ? "эхлэх" : d.k === "arr" ? "төгсөх" : "дамжин"} · ${Math.round(lenOf(d))} м · эзлэх ${hm(420 + o[0])}–${hm(420 + o[1])}</small></td><td style="white-space:nowrap">${bt}</td></tr>`; }).join("");
    const box = X.ui(`<div style="font-weight:800;margin:2px 0 4px">Тавцан оноох (ногоон — зөв, улаан — давхцал/урт хэтэрсэн; саарал тоо — галт тэрэг багтахгүй)</div><table style="width:100%;border-collapse:collapse;font-size:12px">${rows}</table><div style="font-size:12px;margin-top:4px;color:${pc.conf.length || pc.len.length ? "#b91c1c" : "#15803d"}">${pc.conf.length || pc.len.length ? `Давхцал: ${pc.conf.map(([a, b]) => `№${TD[a].no}↔№${TD[b].no}`).join(", ") || "—"}; урт: ${pc.len.map((j) => "№" + TD[j].no).join(", ") || "—"}` : "Төлөвлөгөө зөрчилгүй (чөлөөлөлтийн 3 мин тооцов)"}</div>`);
    box.onclick = (e) => { const b = e.target.closest && e.target.closest("button[data-j]"); if (!b || b.disabled) return; const j = clamp(+b.dataset.j | 0, 0, NT - 1); if (S[j].st !== "wait") return; const v = clamp(+b.dataset.k | 0, 1, 3); if (v === AS[j] || !logCh({ k: "as", j, v })) return; AS[j] = v; uiKey = ""; dirty = true; X.step(1); X.sync(); };
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "dens") { X.chartCfg({ x: "Хугацаа, мин (07:00-оос)", y: "Хамгийн нягт хэсэг, м²/хүн", type: "line", series: [{ n: "1-р тавцан", c: "#2563eb" }, { n: "Арлан тавцан", c: "#e11d48" }], lines: [{ y: 0.93, n: "B/C", c: "#84cc16" }, { y: 0.65, n: "C/D", c: "#eab308" }, { y: 0.28, n: "D/E", c: "#dc2626" }], xr: [0, TEND], yr: [0, 5] }); X.plotSet(0, serD0); X.plotSet(1, serD1); return; }
    if (cv === "dl") { X.chartCfg({ x: "Галт тэрэг", y: "мин", type: "line", series: [{ n: "мин" }], lines: [], xr: null, yr: null });
      const L2 = []; TD.forEach((d, j) => { L2.push([`№${d.no} хаалга`, +nf(doorMin(d), 1), "#2563eb"]); if (d.k !== "arr") L2.push([`№${d.no} хоцролт`, +nf(S[j].delay, 1), "#dc2626"]); if (d.B > 0) L2.push([`№${d.no} хүйтэнд`, +nf(S[j].brd > 1 ? S[j].pm / S[j].brd : 0, 1), "#0891b2"]); }); X.bars(L2); return; }
    const E = erlang(cOf(), lamS(), muS());
    X.chartCfg({ x: "Симуляцийн хугацаа, мин", y: "Дундаж хүлээх W_q, мин", type: "line", series: [{ n: "Симуляц (гүйлгэх дундаж)", c: "#2563eb" }], lines: Number.isFinite(E.Wq) ? [{ y: +(E.Wq / 60).toFixed(3), n: "Эрланг C", c: "#e11d48" }] : [], xr: [0, TEND], yr: null }); X.plotSet(0, serQ);
  }

  const g10 = gate(10), g4 = gate(4), g2 = gate(2);
  const I = {
    title: "Вокзалын оргил цаг: тасалбарын дараалал (M/M/c), тавцан оноолт, суух/буух урсгал, Фруиний LOS",
    goal: "Төв вокзалын <b>07:00–09:00 оргил цагийг</b> (5 галт тэрэг, сургалтын хуваарь) төлөвлөж ажиллуулах: тасалбарын цонхны тоог <b>Эрланг C</b>-ийн тооцоогоор сонгож, seeded <b>үйл явдлын симуляцтай тулгах</b>; галт тэрэг бүрт <b>тавцан оноож</b> эзлэлтийн давхцал, ашигтай уртын зөрчлийг арилгах; суулт зарлах хугацаа, шатны өргөн, <b>суух ба буух урсгалыг салгах</b> эсэхийг сонгож танхим, тавцан, шатны <b>Фруиний үйлчилгээний түвшин (LOS)</b> ≥ C, хоцролтгүй, хүйтэнд хэт удаан хүлээлгэхгүй байх.",
    kit: ["Тасалбарын 8 цонх, нэгдсэн дараалал (M/M/c)", "Хүлээлгийн танхим (ашигтай 850 м² — сургалтын)", "1-р хажуугийн тавцан 520 м, арлан тавцан 430 м (2, 3-р зам)", "Газар доорх гарц ба 2 шат", "Галт тэрэгний хуваарийн самбар", "Зорчигчийн урсгалын тоолуур, нягтралын зураглал"],
    theory: "<p><b>M/M/c дараалал (Эрланг C):</b> a = λ/μ (Эрланг), ρ = a/c &lt; 1 үед тогтвортой. P(хүлээх) = C(c, a) = [a<sup>c</sup>/c!·1/(1−ρ)] / [Σ<sub>k&lt;c</sub> a<sup>k</sup>/k! + a<sup>c</sup>/c!·1/(1−ρ)], W<sub>q</sub> = C/(cμ − λ), L<sub>q</sub> = λW<sub>q</sub> (Литтлийн томьёо), W = W<sub>q</sub> + 1/μ. Симуляц нь экспоненциал ирэлт, үйлчилгээг seed-тэй гаргана; 25 үйлчлүүлэгчийн багцын дундажаар (batch means) 95% итгэх завсар. ρ → 1 үед хүлээлт огцом өсч, симуляц удаан нийлдэг.</p>" +
      "<p><b>Тавцангийн эзлэлт:</b> эхлэх галт тэрэг [t<sub>хөд</sub> − t<sub>суулт</sub>, t<sub>хөд</sub> + 2], төгсөх [t<sub>ир</sub> − 1, t<sub>ир</sub> + 20], дамжин [t<sub>ир</sub> − 1, t<sub>хөд</sub> + 2] мин; нэг замд дараалсан хоёр эзлэлтийн хооронд ≥ 3 мин чөлөөлөлт. Галт тэрэгний урт l = 36 + 25.5·n<sub>ваг</sub> м ≤ тавцангийн урт.</p>" +
      "<p><b>Суух/буух урсгал:</b> хаалга бүр (урт замын вагонд 1) буулт t<sub>a</sub> = 3 с/хүн (тээштэй), суулт t<sub>b</sub> = тасалбар шалгалт + суулт; хаалганы хугацаа t = 1 мин + (A·t<sub>a</sub> + B·t<sub>b</sub>)/n<sub>хаалга</sub>. Шатны нэвтрүүлэх чадвар 56 хүн/мин/м, танхимын хаалга 75 хүн/мин/м (Фруины E түвшний дээд хязгаар — сургалтын). Урсгалыг салгаагүй үед эсрэг урсгал чадварыг 1 − 1.2·r(1 − r) дахин (r — бага урсгалын хувь) бууруулж, хаалган дээр харилцан саад φ = 0.65; салгахад шат бүр нэг чиглэлд, эхлээд буулгана. Тэнцвэргүй урсгалд (бараг зөвхөн суух) салгах нь заримдаа <i>муу</i> — шалгаж үз.</p>" +
      "<p><b>Фруиний LOS:</b> хүлээх талбай, м²/хүн: A ≥ 1.21, B 0.93–1.21, C 0.65–0.93, D 0.28–0.65, E 0.19–0.28, F &lt; 0.19; шат, хүн/мин/м: A ≤ 16, B ≤ 23, C ≤ 33, D ≤ 43, E ≤ 56, F — бөглөрөл. Тавцан дээр хүмүүс шат орчимд бөөгнөрдөг тул нягтыг 24 хэсгээр (шат хүртэлх зайгаар жигнэж) тооцож, хамгийн нягт хэсгээр үнэлнэ.</p>" +
      "<p>Монголын нөхцөл: өвлийн −20…−35 °C-т тавцанд урт хугацаагаар хүлээлгэх нь эрүүл мэндийн эрсдэлтэй — суулт эрт зарлах (танхим сулрах) ба хүйтэнд хүлээх хугацааны тэнцвэрийг ол.</p>",
    safety: "Тавцангийн захын шар зурвас (≥ 0.9 м) дотор зорчигч хүлээлгэхгүй; галт тэрэг зам руу орж ирэх, хөдлөх үед дуут зарлал, жижүүрийн хяналт; шат, гарцын өргөнийг оргил урсгалд тооцож, нягтрал LOS E-д хүрвэл урсгалыг хязгаарлах (суулт шатлан зарлах); өвөл тавцан, шатыг мөс, цаснаас цэвэрлэж элс цацна; хүүхэд, хөгжлийн бэрхшээлтэй зорчигчид тусгай гарц; яаралтай нүүлгэлтийн замыг (танхимын хаалга) хэзээ ч хаахгүй.",
    steps: ["λ, 1/μ-г уншиж Эрланг C-ээр ρ < 1, W_q ≤ 5 мин байх цонхны тоо c-г тооцоол", "Галт тэрэг бүрт тавцан оноож давхцал, уртын зөрчлийг арилга (эсвэл «автомат»)", "Симуляцыг ажиллуулж W_q-г Эрланг C-тэй тулга, тавцан, танхимын нягтыг ажигла", "Галт тэрэг явах бүрт хаалганы хугацаа, хоцролт, LOS-ийг хүснэгтээс уншина", "Оргил цагийн төлөвлөгөөг үнэлж (≥ 80 оноо) суулт зарлах хугацаа, шат, урсгал салгахыг сайжруул"],
    params: [
      { k: "c", n: "Нээлттэй тасалбарын цонх c", min: 1, max: 8, step: 1, v: 3 },
      { k: "lam", n: "Тасалбар авагчийн урсгал λ", u: "хүн/ц", min: 30, max: 400, step: 10, v: 150 },
      { k: "ts", n: "Үйлчилгээний дундаж хугацаа 1/μ", u: "с", min: 30, max: 150, step: 5, v: 60 },
      { k: "topen", n: "Суулт зарлах (хөдлөхөөс өмнө)", u: "мин", min: 8, max: 45, step: 1, v: 20 },
      { k: "ws", n: "Арлан тавцангийн шат бүрийн өргөн", u: "м", min: 1.5, max: 6, step: 0.5, v: 3 },
      { k: "tb", n: "Хаалган дээрх шалгалт + суулт t_b", u: "с/хүн", min: 2, max: 8, step: 0.5, v: 5 },
      { k: "sep", n: "Суух, буух урсгалыг салгах (шат тус бүр нэг чиглэл, эхлээд буулгах)", bool: true, v: false },
      { k: "temp", n: "Агаарын температур", u: "°C", min: -35, max: 25, step: 1, v: -22 },
      { k: "sp", n: "Цагийн хурдасгал", u: "×", min: 10, max: 120, step: 10, v: 40 },
      { k: "cv", n: "График", opts: [["q", "Дараалал: симуляц ↔ Эрланг C"], ["dens", "Тавцангийн хамгийн нягт хэсэг (LOS)"], ["dl", "Галт тэрэг: хаалга, хоцролт, хүйтэнд хүлээх"]], v: "q" },
    ],
    actions: [{ k: "run", n: "Түр зогсоох", icon: "pause" }, { k: "win", n: "Цонх нэмж нээх (+1)", icon: "plus" }, { k: "auto", n: "Тавцан автоматаар оноох", icon: "zap", pri: true }, { k: "chk", n: "Оргил цагийн төлөвлөгөөг үнэлэх", icon: "check" }, { k: "new", n: "Шинэ симуляц (seed)", icon: "reset" }],
    chart: { x: "Симуляцийн хугацаа, мин", y: "Дундаж хүлээх W_q, мин", type: "line", series: [{ n: "Симуляц (гүйлгэх дундаж)" }] },
    cols: ["Галт тэрэг", "Чиглэл", "Зам", "Урт / тавцан, м", "Буусан", "Суусан", "Хаалганы хугацаа, мин", "Хоцролт, мин", "Тавцан min, м²/хүн (LOS)", "Тэмдэглэл"],
    view: { pos: [0.5, 9.4, 11.6], target: [0, 0.2, -0.8] },
    reset() { seed = newSeed(); run = true; AS = [1, 1, 2, 2, 3]; resetSim(); setChart(); X.act("run", { n: "Түр зогсоох", icon: "pause", on: false }); },
    onParam(k) {
      if (DYN.includes(k)) logCh({ k, v: pvS(k, P[k]) }); // явцын дундах өөрчлөлтийг хамтрагчийн replay-д
      if (k === "c") { desFill(); wlKey = -1; X.step(0); }
      if (k === "topen") { uiKey = ""; }
      if (k === "cv" || k === "c" || k === "lam" || k === "ts") setChart();
      dirty = true;
    },
    onAction(k) {
      if (k === "run") { if (done) { X.note("Оргил цаг дууссан — «Шинэ симуляц»-аар дахин эхлүүлнэ үү"); return; } run = !run; X.act("run", run ? { n: "Түр зогсоох", icon: "pause", on: false } : { n: "Үргэлжлүүлэх", icon: "play", on: true }); }
      else if (k === "win") { const c = cOf(); if (c >= 8) { X.note("Бүх 8 цонх нээлттэй", true); return; } if (!logCh({ k: "c", v: c + 1 })) return; X.setParam("c", c + 1); desFill(); wlKey = -1; setChart(); const E = erlang(c + 1, lamS(), muS()); X.note(`${c + 1} цонх: ρ = ${nf(E.rho, 2)}, W_q (Эрланг C) = ${Number.isFinite(E.Wq) ? nf(E.Wq / 60, 2) + " мин" : "∞"}`); X.step(0); }
      else if (k === "auto") { autoAssign(); uiKey = ""; const pc = planCheck(); X.step(1); X.note(pc.conf.length || pc.len.length ? "Автомат оноолт бүрэн шийдэж чадсангүй — суулт зарлах хугацааг өөрчил" : "Автомат оноолт: урт галт тэрэг эхэлж, давхцалгүй замд"); }
      else if (k === "chk") { summary(done); setChart(); }
      else if (k === "new") { seed = newSeed(); run = true; resetSim(); setChart(); X.act("run", { n: "Түр зогсоох", icon: "pause", on: false }); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && !done) { acc += dt * clamp(+P.sp || 40, 1, 200); let n = 0; while (acc >= 1 && n < 300) { acc -= 1; stepSim(); n++; } if (n >= 300) acc = 0; }
      drawWin(); drawTrains();
      if (g10(dt)) drawFigs();
      if (g4(dt)) { drawHeat(); drawBoard(); }
      if (g2(dt)) { drawUI(); if (++chartN % 3 === 0 && P.cv !== "dl") setChart(); }
    },
    read() {
      const E = erlang(cOf(), lamS(), muS()), ci = ci95();
      return [["Цаг", hm(420 + t / 60)], ["ρ = λ/(cμ)", nf(E.rho, 2)], ["W_q Эрланг C", Number.isFinite(E.Wq) ? nf(E.Wq / 60, 2) : "∞", "мин"],
        ["W_q симуляц", D.n ? nf(D.sw / D.n / 60, 2) + (ci ? ` ± ${nf(ci.h / 60, 2)}` : "") : "—", "мин"], ["Дараалалд / танхимд", `${D.qn} / ${Math.round(hallN)}`, "хүн"],
        ["Тавцан (1 / арал) нягт", `${nf(GP[0].aNow, 2)} (${GP[0].N > 2 ? losW(GP[0].aNow) : "—"}) / ${nf(GP[1].aNow, 2)} (${GP[1].N > 2 ? losW(GP[1].aNow) : "—"})`, "м²/хүн"],
        ["Шатны урсгал", `${nf(GP[1].qNow, 0)} (${GP[1].qNow > 0.5 ? losS(GP[1].qNow) : "—"})`, "хүн/мин/м"]];
    },
    busy: () => run && !done,
    // as0, p0 — эхний оноолт/параметр; ch — явцын дундах өөрчлөлт {t, k, v(, j)} (≤ MAXCH)
    snap: () => ({ seed, as: AS.slice(), as0: as0.slice(), p0, ch, t, run }),
    load(s) {
      if (!s) return;
      const sd = (+s.seed >>> 0) || seed, end = clamp(+s.t | 0, 0, TEND * 60), TM = TEND * 60;
      const asv = (a) => (Array.isArray(a) && a.length === NT ? a.map((v) => clamp(+v | 0, 1, 3)) : null), asF = asv(s.as), as0i = asv(s.as0) || asF || as0.slice();
      const p0i = {}; for (const k of DYN) p0i[k] = pvS(k, s.p0 && typeof s.p0 === "object" && Object.hasOwn(s.p0, k) ? s.p0[k] : P[k]);
      const chi = (Array.isArray(s.ch) ? s.ch.slice(0, MAXCH) : []).filter((e) => e && typeof e.k === "string" && (e.k === "as" || DYN.includes(e.k)))
        .map((e) => (e.k === "as" ? { k: "as", j: clamp(+e.j | 0, 0, NT - 1), v: clamp(+e.v | 0, 1, 3), t: clamp(+e.t | 0, 0, TM) } : { k: e.k, v: pvS(e.k, e.v), t: clamp(+e.t | 0, 0, TM) }));
      const eq = (a, b) => a.t === b.t && a.k === b.k && a.v === b.v && (a.j | 0) === (b.j | 0);
      // ижил seed, эхний нөхцөл, өөрийн өөрчлөлтүүд ирсэн жагсаалтын угтвар, шинэ өөрчлөлт одоогоос хойш бол одоогийн төлвөөс үргэлжлүүлнэ
      let cont = sd === seed && as0i.join() === as0.join() && DYN.every((k) => p0i[k] === p0[k]) && ch.length <= chi.length && t - end <= Math.max(120, 3 * clamp(+P.sp || 40, 1, 200)) && !(s.run === false && t > end);
      for (let i = 0; cont && i < ch.length; i++) if (!eq(ch[i], chi[i])) cont = false;
      for (let i = ch.length; cont && i < chi.length; i++) if (chi[i].t < t) cont = false;
      let ci = ch.length;
      if (!cont) { seed = sd; AS = as0i.slice(); resetSim(); p0 = p0i; ci = 0; }
      ch = chi;
      // параметрийг тухайн мөчийн утгаар (p0 + хэрэглэсэн өөрчлөлт) тавьж алхам хийнэ, эцэст нь одоогийн утгыг сэргээнэ
      const cur = {}; for (const k of DYN) { cur[k] = P[k]; P[k] = p0[k]; } for (let i = 0; i < ci; i++) if (ch[i].k !== "as") P[ch[i].k] = ch[i].v;
      const apply = () => { while (ci < ch.length && ch[ci].t <= t) { const e = ch[ci++]; if (e.k === "as") { if (S[e.j].st === "wait") AS[e.j] = e.v; } else { P[e.k] = e.v; if (e.k === "c") desFill(); } } };
      try { apply(); while (t < end && !done) { stepSim(); apply(); } } finally { for (const k of DYN) P[k] = cur[k]; }
      if (asF) for (let j = 0; j < NT; j++) if (S[j].st === "wait") AS[j] = asF[j];
      if (typeof s.run === "boolean" && !done && s.run !== run) { run = s.run; X.act("run", run ? { n: "Түр зогсоох", icon: "pause", on: false } : { n: "Үргэлжлүүлэх", icon: "play", on: true }); }
      uiKey = ""; if (!cont) setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= freight — ангилах довжоо: отцепийн өнхрөлт, удаашруулагч, бүрдүүлэх төлөвлөгөө ======================= */
M.freight = (X) => {
  const P = X.p, low = LOW(), H = 0.05, LT = 650, S0 = -140, SEND = 210 + LT, NCAR = low ? 160 : 220, CL = 14;
  const XS = 15.6 / (SEND - S0), YS = 0.1, Z0 = 0.55, LV = [100, 130, 160], SPR = [0.9, 0.45, 0.225];
  const TP1 = [55, 85], TP2 = [183, 207], HC1 = 1.1, HC2 = 1.3, VCT = 4 / 3.6, RC = 200;
  const CT = { load: { n: "ачаатай полувагон", q: 88, w0: 0.9, cx: 7.6, c: "#44403c" }, cont: { n: "чингэлэгтэй платформ", q: 62, w0: 1.1, cx: 9.5, c: "#1d4ed8" },
    tank: { n: "цистерн", q: 72, w0: 1.0, cx: 8.4, c: "#0f172a" }, empty: { n: "хоосон полувагон", q: 24, w0: 2.4, cx: 10.4, c: "#9a3412" } };
  const FL = [
    { n: "Замын-Үүд", N: 260, tek: 4.5, d: 1, tr: 0 }, { n: "Эрээн (чингэлэг)", N: 170, tek: 3.5, d: 1, tr: 1 }, { n: "Чойр (орон нутаг)", N: 35, tek: 0, d: 1, tr: 2, loc: true },
    { n: "Сүхбаатар", N: 140, tek: 4.0, d: -1, tr: 3 }, { n: "Эрдэнэт", N: 60, tek: 5.0, d: -1, tr: 4 }, { n: "Дархан (орон нутаг)", N: 40, tek: 0, d: -1, tr: 5, loc: true } ];
  const TRN = ["1 Замын-Үүд", "2 Эрээн", "3 Чойр/өмнөд хэсгийн", "4 Сүхбаатар", "5 Эрдэнэт", "6 Дархан/хойд хэсгийн", "7 Засвартай вагон", "8 Нөөц"];
  const M57 = 57, LCUR = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => RC * (3 + 1.5 * Math.abs(k - 3.5)) * D2R);
  let dir = [false, false, true, false, false, true];
  const trkOf = (f, crip) => crip ? 6 : (FL[f].loc || dir[f]) ? FL[f].tr : (FL[f].d > 0 ? 2 : 5);

  /* ---- уртааш профиль: i, ‰ (хөдөлгөөний чиглэлд уруудах +) ---- */
  const hH = () => { const h = +P.H; return Number.isFinite(h) ? clamp(h, 1.5, 9) : 3.5; };
  const iaOf = (Hh) => Math.max(5, (Hh - 1.32) * 1000 / 50);
  const iAtH = (s, Hh) => s < 0 ? -8 : s < 50 ? iaOf(Hh) : s < 90 ? 12 : s < 180 ? 8 : s < 210 ? 4 : 0.6;
  const hAtH = (s, Hh) => { const ia = iaOf(Hh); if (s < 0) return Hh + 8 * s / 1000; if (s < 50) return Hh - ia * s / 1000; let h = Hh - ia * 0.05; if (s < 90) return h - 12 * (s - 50) / 1000; h -= 0.48; if (s < 180) return h - 8 * (s - 90) / 1000; h -= 0.72; if (s < 210) return h - 4 * (s - 180) / 1000; return h - 0.12 - 0.6 * (s - 210) / 1000; };
  const tf = () => 1 + 0.02 * Math.max(0, -(+P.temp));
  const gpOf = (q) => GR / (1 + 0.42 * 4 / q);
  const wAir = (v, cxS, qc) => { const vr = v + +P.wind; return 17.8 * cxS * vr * Math.abs(vr) / ((273 + +P.temp) * qc); };
  const zAt = (s, trk) => { let z = Z0; for (let l = 0; l < 3; l++) z += (((trk >> (2 - l)) & 1) ? 1 : -1) * SPR[l] * smooth((s - LV[l]) / 28); return z; };
  const xAt = (s) => -7.8 + (s - S0) * XS, yAt = (s) => 0.03 + Math.max(0, hAtH(s, hH()) + 0.45) * YS;

  /* ---- төлөв ---- */
  let seed = 1, t = 0, acc = 0, run = true, done = false, cuts = [], fill = [], sHead = 0, rel = -1, ov = {}, viol = [], catches = 0, misr = 0, chk = null, dirty = true, uiKey = "", rbOn = new Uint8Array(9);
  // хамтын replay: явцын дундах параметр ба бүрдүүлэх төлөвлөгөөний (dir) өөрчлөлтийг {t, k, v} жагсаалтаар бүртгэнэ (p0, dir0 — эхний утга)
  const DYN = ["H", "vp", "v1", "v2", "auto", "temp", "wind"], MAXCH = 200;
  let ch = [], p0 = {}, dir0 = dir.slice();
  function pvS(k, v) { const d = I.params.find((p) => p.k === k); if (!d) return v; if (d.bool) return !!v; const x = +v; return Number.isFinite(x) ? clamp(x, d.min, d.max) : +d.v; }
  const logCh = (e) => { if (ch.length >= MAXCH) { X.note(`Өөрчлөлтийн бүртгэл дүүрэв (${MAXCH}) — хамтрагч дээр давтагдахгүй; «Шинэ задлах хуудас» эхлүүлнэ үү`, true); return false; } e.t = t; ch.push(e); return true; };
  function genCuts() {
    const r = rng(seed), n = clamp(Math.round(+P.ncut), 6, 20), wt = FL.map((f) => f.N), sw = wt.reduce((a, b) => a + b, 0);
    cuts = []; fill = [];
    for (let k = 0; k < 8; k++) fill.push(k < 6 ? Math.round(80 + r() * 380) : k === 6 ? 60 : 0);
    for (let i = 0; i < n; i++) {
      let u = r() * sw, f = 0; while (f < FL.length - 1 && u > wt[f]) { u -= wt[f]; f++; }
      const crip = r() < 0.06, nc = r() < 0.5 ? 1 : r() < 0.6 ? 2 : 3;
      const ty = f === 1 ? "cont" : r() < 0.55 ? (f !== 0 && r() < 0.3 ? "tank" : "load") : "empty", C = CT[ty], wf = Math.exp(0.25 * r.g());
      cuts.push({ id: i, f, crip, n: nc, ty, q: C.q, gp: gpOf(C.q), w0b: C.w0 * wf, cx: C.cx * (1 + 0.35 * (nc - 1)), len: nc * CL, want: 0, trk: 0, s: 0, v: 0, st: "q", vT1: 0, vT2: -1, vc: -1, gap: 0, note: "", hist: new Float32Array(400), hn: 0, lastH: -1e9, wmax: 0 });
    }
    remap();
  }
  function remap() { for (const c of cuts) if (c.st === "q") { c.want = trkOf(c.f, c.crip); c.trk = c.want; } }
  function resetSim() {
    t = 0; acc = 0; done = false; rel = -1; viol = []; catches = 0; misr = 0; chk = null; rbOn.fill(0);
    ch = []; p0 = {}; for (const k of DYN) p0[k] = pvS(k, P[k]); dir0 = dir.slice();
    genCuts(); sHead = 0; let s = 0; for (const c of cuts) { c.s = s; s -= c.len; }
    X.clearRows(); X.result(null); dirty = true; uiKey = "";
  }
  const sc = (k) => SEND - fill[k];
  // оператор/АРС-ийн тооцоо: ТП-2-оос гарах хурд (нэрлэсэн w₀, одоогийн цаг агаар)
  function recV(c) {
    const D = Math.max(0, sc(c.trk) - (TP2[1] + c.len / 2)), w = CT[c.ty].w0 * tf() + wAir(2.5, c.cx, c.q * c.n) - 0.6;
    return Math.sqrt(Math.max(VCT * VCT, VCT * VCT + 2 * c.gp * D * w / 1000));
  }
  const v2Of = (c) => P.auto ? recV(c) : (Number.isFinite(ov[c.id]) ? ov[c.id] : +P.v2) / 3.6;
  const shares = (a, b, s) => { let L2 = 0; for (let l = 0; l < 3; l++) if (s >= LV[l]) L2++; return L2 === 0 || (a >> (3 - L2)) === (b >> (3 - L2)); };

  /* ---- нэг алхам ---- */
  function stepSim() {
    t += H; rbOn.fill(0);
    // түлхэлт ба салгалт
    let qi = -1; for (let i = 0; i < cuts.length; i++) if (cuts[i].st === "q") { qi = i; break; }
    if (qi >= 0) {
      const vp = +P.vp / 3.6; sHead += vp * H; let s = sHead;
      for (let i = qi; i < cuts.length; i++) { const c = cuts[i]; if (c.st !== "q") continue; c.s = s; c.v = vp; s -= c.len; }
      const c = cuts[qi]; if (c.s - c.len / 2 >= 0) { c.st = "r"; c.vT1 = +P.v1 / 3.6; rel = qi; sHead = c.s - c.len; X.step(1); }
    }
    let prev = null;
    for (const c of cuts) {
      if (c.st !== "r") { if (c.st === "d") prev = null; continue; }
      const s0 = c.s, cg = c.s - c.len / 2, i = iAtH(cg, hH()), w0 = c.w0b * tf(), wa = wAir(c.v, c.cx, c.q * c.n);
      const wc = cg >= 100 && cg <= 100 + LCUR[c.trk] ? 700 / RC : 0; c.wmax = Math.max(c.wmax, w0 + wa + wc);
      let a = c.gp * (i - w0 - wa - wc) / 1000, tgt = -1, br = 0;
      if (cg >= TP1[0] && cg <= TP1[1] && c.v > c.vT1) { br = c.gp * HC1 / (TP1[1] - TP1[0]); tgt = c.vT1; rbOn[0] = 1; }
      if (cg >= TP2[0] - 1 && c.vT2 < 0) c.vT2 = v2Of(c);
      if (cg >= TP2[0] && cg <= TP2[1] && c.v > c.vT2) { br = c.gp * HC2 / (TP2[1] - TP2[0]); tgt = c.vT2; rbOn[1 + c.trk] = 1; }
      let v1 = c.v + (a - br) * H; if (br && v1 < tgt) v1 = Math.max(tgt, c.v + a * H);
      if (v1 < 0) v1 = 0;
      c.s += (c.v + v1) / 2 * H; c.v = v1;
      // сумаар өнгөрөх: эрчмийн өндрийн алдагдал 0.56·v²·10⁻³ м (сургалтын), сумын дор нийлэлт
      for (let l = 0; l < 3; l++) if (s0 < LV[l] && c.s >= LV[l]) {
        c.v = Math.sqrt(Math.max(0, c.v * c.v * (1 - 2 * c.gp * 0.56e-3)));
        if (prev && prev.s - prev.len < LV[l] + 6 && shares(prev.trk, c.trk, LV[l] - 1)) {
          const pb = (prev.trk >> (2 - l)) & 1, cb = (c.trk >> (2 - l)) & 1;
          if (pb !== cb) { c.trk = (c.trk & ~(1 << (2 - l))) | (pb << (2 - l)); misr++; c.note = "сумын дор нийлэлт → буруу зам"; viol.push(`Отцеп ${c.id + 1}: ${l + 1}-р түвшний сум өмнөх отцепийн дор хөрвөж чадсангүй`); }
        }
      }
      // гүйцэлт (нагон)
      if (prev && prev.st === "r" && shares(prev.trk, c.trk, c.s) && c.s > prev.s - prev.len - 0.3) { const rv = c.v - prev.v; if (rv > 0.3) { catches++; viol.push(`Отцеп ${c.id + 1} өмнөхөө ${nf(rv * 3.6, 1)} км/ц-аар гүйцэв (нагон)`); c.note = c.note || "нагон"; } c.s = prev.s - prev.len - 0.3; c.v = Math.min(c.v, prev.v); }
      if (c.s - c.hist[Math.max(0, c.hn - 2)] >= 5 && c.hn < 398) { c.hist[c.hn++] = c.s; c.hist[c.hn++] = c.v * 3.6; }
      // холболт ба зогсолт
      const scp = sc(c.trk);
      if (c.s >= scp && c.s > 200) { c.vc = c.v; c.s = scp; finish(c, 0); }
      else if (c.v <= 1e-3 && a <= 0) { c.vc = 0; finish(c, scp - c.s); }
      prev = c;
    }
    let nd = 0; for (const c of cuts) if (c.st === "d") nd++;
    if (!done && cuts.length && nd === cuts.length) { done = true; run = false; X.act("run", { n: "Түлхэлт дууссан", icon: "check", on: false }); summary(true); }
  }
  function finish(c, gap) {
    c.st = "d"; c.gap = gap;
    if (c.s < 210) { c.note = "сумын бүсэд зогссон — зүтгүүрээр татав"; viol.push(`Отцеп ${c.id + 1} сумын бүсэд зогсов`); }
    else fill[c.trk] = clamp(SEND - (c.s - c.len), 0, LT + 200);
    const vk = c.vc * 3.6, wrong = c.trk !== c.want;
    const ev = c.s < 210 ? "зогссон" : wrong ? "буруу зам" : vk > 8 ? "гэмтэл (> 8 км/ц)" : vk > 5 ? "хурд хэтэрсэн" : gap > 30 ? `цонх ${nf(gap, 0)} м` : "✓";
    c.ev = ev;
    X.row([c.id + 1, c.n, CT[c.ty].n + (c.crip ? " (засвартай)" : ""), `${FL[c.f].n} → ${c.trk + 1}`, +nf(c.w0b * tf(), 2), c.vT2 > 0 ? +nf(c.vT2 * 3.6, 1) : "—", +nf(vk, 1), Math.round(gap), ev]);
    if (vk > 5) X.note(`Отцеп ${c.id + 1}: холболтын хурд ${nf(vk, 1)} км/ц > 5 км/ц`, true);
    dirty = true; X.step(2);
  }

  /* ---- довжооны өндрийн шалгалт: муу гүйгч (өвөл, эсрэг салхи) хамгийн хүнд замын тооцооны цэгт (350 м) хүрэх; сайн гүйгчийн илүүдэл энерги ---- */
  function roll(Hh, w0, q, cx, T, wind, toS, trk) {
    let s = 0, v = +P.vp / 3.6, n = 0; const gp = gpOf(q);
    while (n++ < 40000) {
      const vr = v + wind, wa = 17.8 * cx * vr * Math.abs(vr) / ((273 + T) * q), wc = s >= 100 && s <= 100 + LCUR[trk] ? 700 / RC : 0;
      const a = gp * (iAtH(s, Hh) - w0 - wa - wc) / 1000, s0 = s; let v1 = v + a * 0.1; if (v1 <= 0) return { s, v: 0 };
      s += (v + v1) / 2 * 0.1; v = v1; for (let l = 0; l < 3; l++) if (s0 < LV[l] && s >= LV[l]) v = Math.sqrt(Math.max(0, v * v * (1 - 2 * gp * 0.56e-3)));
      if (s >= toS) return { s, v };
    }
    return { s, v };
  }
  function heightCheck() {
    const T = +P.temp, wind = Math.max(+P.wind, 0) + 2, wBad = 3.5 * tf(), target = 210 + 350;
    const ok = (Hh) => roll(Hh, wBad, 24, 10.4, T, wind, target, 0).s >= target - 0.5;
    let lo = 1.5, hi = 9; if (!ok(hi)) hi = 99; else for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
    const bad = roll(hH(), wBad, 24, 10.4, T, wind, target, 0), good = roll(hH(), 0.6, 88, 7.6, 20, -2, 260, 3), gq = gpOf(88);
    const exc = good.v * good.v / (2 * gq) - VCT * VCT / (2 * gq), cap = HC1 + HC2;
    chk = { Hreq: hi, sBad: bad.s, exc, cap };
    X.step(3);
    X.note(`Муу гүйгч (хоосон, w₀ = ${nf(wBad, 1)} Н/кН, T = ${T} °C, эсрэг салхи ${nf(wind, 0)} м/с): шаардлагатай H = ${hi > 50 ? "> 9" : nf(hi, 2)} м; одоо ${nf(hH(), 1)} м → ${bad.s >= target - 0.5 ? "тооцооны цэгт (замын 350 м) хүрнэ" : `${nf(bad.s, 0)} м-т зогсоно`}. Сайн гүйгчийн илүүдэл ${nf(exc, 2)} м э.ө. ${exc <= cap ? "≤" : ">"} удаашруулагчийн чадал ${nf(cap, 1)} м`, bad.s < target - 0.5 || exc > cap);
  }
  // бүрдүүлэх төлөвлөгөө: шууд галт тэрэг үндэслэлтэй ⇔ N·t_эк ≥ c·m (абсолют нөхцөл); вагоны эргэлт θ
  const cm = () => +P.cm * M57;
  const planCost = (d) => FL.reduce((s, f, i) => s + (f.loc ? 0 : (d[i] ? cm() : f.N * f.tek)), 0);
  const optDir = () => FL.map((f, i) => f.loc ? true : f.N * f.tek >= cm());
  const theta = (direct, tek) => (1300 / 38 + (1300 / 220) * 5 - (direct ? 2 * tek : 0) + 2 * 30) / 24;

  function summary(fin) {
    const dn = cuts.filter((c) => c.st === "d"), okN = dn.filter((c) => c.ev === "✓").length, over = dn.filter((c) => c.vc * 3.6 > 5).length, dmg = dn.filter((c) => c.vc * 3.6 > 8).length, gaps = dn.filter((c) => c.gap > 30).length;
    const pc = planCost(dir), po = planCost(optDir()), sc2 = Math.round(clamp(100 * okN / Math.max(1, dn.length) - 6 * misr - 4 * catches - 3 * dmg - (pc > po + 1 ? 10 : 0) - (chk ? 0 : 5), 0, 100));
    X.step(4);
    X.result(`<b>${fin ? "Задлалт дууслаа" : "Явцын дүгнэлт"} — оноо ${sc2}/100.</b> ${dn.length}/${cuts.length} отцеп: зөв холбогдсон ${okN}, холболтын хурд > 5 км/ц — ${over} (үүнээс гэмтэл > 8 км/ц — ${dmg}), цонх > 30 м — ${gaps}, сумын дор нийлэлт ${misr}, нагон ${catches}. ` +
      `Бүрдүүлэх төлөвлөгөө: ${grp(pc)} вагон-цаг/хоног (оновчтой ${grp(po)}; c·m = ${grp(cm())}). ${chk ? `Довжооны өндөр: шаардлагатай ${chk.Hreq > 50 ? "> 9" : nf(chk.Hreq, 2)} м, бодит ${nf(hH(), 1)} м; сайн гүйгчийн илүүдэл ${nf(chk.exc, 2)} м ${chk.exc <= chk.cap ? "≤" : "> "} ТП-ийн чадал ${nf(chk.cap, 1)} м.` : "Довжооны өндрийг шалгаагүй."}` +
      (viol.length ? `<br><b style="color:#b91c1c">${esc(viol.slice(-4).join("; "))}</b>` : ""));
    return sc2;
  }

  /* ---- 3D ---- */
  // профайл нь H-ээс хамаарна: геометрийг H өөрчлөгдөхөд шинэчилнэ (mesh, tag хэвээр)
  const profLines = () => { const lines = [], cm3 = []; for (let s = S0; s <= 110; s += 5) cm3.push([xAt(s), yAt(s), zAt(s, 0)]); lines.push(cm3);
    for (let k = 0; k < 8; k++) { const pts = []; for (let s = 100; s <= SEND; s += s < 220 ? 5 : 40) pts.push([xAt(s), yAt(s), zAt(s, k)]); lines.push(pts); } return lines; };
  const tm = trackMesh(X, profLines()); let profH = hH(); X.tag(tm.bm, "Довжоо: түлхэх хэсэг → орой → хурдны хэсэг (ТП-1) → сумын бүс (3 түвшин) → ТП-2 → 8 ангилах зам (650 м)");
  // далан (профайл)
  const embG = (s0, s1, d, zc) => { const sh = new T.Shape(); sh.moveTo(xAt(s0), 0); for (let s = s0; s <= s1; s += 5) sh.lineTo(xAt(s), Math.max(0.005, yAt(s) - 0.012)); sh.lineTo(xAt(s1), 0);
    const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, zc - d / 2); return g; };
  const embank = (g) => { const m = new T.Mesh(g, own(X, "#a8a29e", { r: 0.95 })); X.g.add(m); return m; };
  const emb1 = embank(embG(S0, 110, 0.6, Z0)), emb2 = embank(embG(95, 240, 3.9, Z0)); X.tag(emb1, "Довжооны далан (өндрийг 10 дахин томруулсан)"); X.tag(emb2, "Сумын бүс ба удаашруулагчийн хэсэг");
  // удаашруулагч: ТП-1 (2 дам) + ТП-2 (8 × 2 дам)
  const rbm = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.45, m: 0.5 }), 18, null, "#64748b");
  const cRb = X.col("#64748b"), cRbOn = X.col("#ef4444"); let rbKey = -1;
  function placeRet(i, s0, s1, trk, side) {
    const x0 = xAt(s0), x1 = xAt(s1), y0 = yAt(s0), y1 = yAt(s1), z0 = zAt(s0, trk), z1 = zAt(s1, trk), Ln = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
    put3(rbm, i, (x0 + x1) / 2, (y0 + y1) / 2 + 0.015, (z0 + z1) / 2 + side * 0.062, Ln, 0.03, 0.018, 0, Math.atan2(-(z1 - z0), x1 - x0), Math.atan2(y1 - y0, Math.hypot(x1 - x0, z1 - z0)));
  }
  const placeRets = () => { [-1, 1].forEach((sd, j) => placeRet(j, TP1[0], TP1[1], 0, sd)); for (let k = 0; k < 8; k++) [-1, 1].forEach((sd, j) => placeRet(2 + k * 2 + j, TP2[0], TP2[1], k, sd)); U(rbm); };
  placeRets();
  X.tag(rbm, "Вагоны удаашруулагч (замын тоормос): ТП-1 — интервалын, ТП-2 — зорилтот; улаан = тоормосолж байна");
  const car = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.6, m: 0.15 }), NCAR, null, "#57534e"); X.tag(car, "Вагон (14 м); отцеп — нэг зам руу хамт өнхрөх вагоны бүлэг");
  const loco = new T.Group(); const lb = X.box(0.5, 0.11, 0.09, "#b45309", { r: 0.5 }); const lc = X.box(0.14, 0.07, 0.09, "#78350f", { r: 0.5 }); lc.position.set(-0.12, 0.11, 0); loco.add(lb, lc); X.g.add(loco); X.tag(lb, "Сэлгээний зүтгүүр ТЭМ2 — бүрэлдэхүүнийг довжоо руу түлхэнэ");
  const sig = X.cyl(0.03, 0.03, 0.5, "#9ca3af", { m: 0.5 }); X.add(sig, xAt(-5), yAt(0) - 0.02, Z0 - 0.35);
  const sigL = new T.Mesh(new T.SphereGeometry(0.05, 12, 8), new T.MeshBasicMaterial({ color: X.col("#22c55e"), toneMapped: false })); X.add(sigL, xAt(-5), yAt(0) + 0.5, Z0 - 0.35); X.tag(sigL, "Довжооны дохио: ногоон — түлхэх, улаан — зогс");
  const brd = stand(X, 5.0, 2.0, 0.25, { px: 1024, bg: "#0b1220" }); X.add(brd.g, -4.0, 0, -2.9); X.tag(brd.scr.mesh, "Довжооны жижүүрийн дэлгэц: задлах хуудас, отцепийн хурд");
  TRN.forEach((n, k) => X.label(n, [7.9, 0.12, zAt(900, k)]));
  const lbO = [xAt(0), yAt(0) + 0.25, Z0], lb1 = [xAt(70), yAt(70) + 0.2, Z0 - 0.3], lb2 = [xAt(195), yAt(195) + 0.25, -1.4];
  X.label("Орой", lbO); X.label("ТП-1", lb1); X.label("ТП-2", lb2);
  function rebuildProfile() {
    if (Math.abs(hH() - profH) < 1e-6) return; profH = hH();
    const [gr, gb] = trackGeo(profLines()); tm.rm.geometry.dispose(); tm.bm.geometry.dispose(); tm.rm.geometry = gr; tm.bm.geometry = gb;
    emb1.geometry.dispose(); emb1.geometry = embG(S0, 110, 0.6, Z0); emb2.geometry.dispose(); emb2.geometry = embG(95, 240, 3.9, Z0);
    placeRets(); sig.position.y = yAt(0) - 0.02; sigL.position.y = yAt(0) + 0.5; lbO[1] = yAt(0) + 0.25; lb1[1] = yAt(70) + 0.2; lb2[1] = yAt(195) + 0.25;
  }
  const cFill = ["#57534e", "#44403c", "#78716c", "#9a3412", "#1e3a8a", "#3f3f46"].map((h) => X.col(h)), cTy = {}; for (const k in CT) cTy[k] = X.col(CT[k].c);
  const cCrip = X.col("#facc15"), cSgG = X.col("#22c55e"), cSgR = X.col("#ef4444");
  function pose(i, sC, trk, sx, col) {
    const sa = sC + 3, sb = sC - 3, xa = xAt(sa), xb = xAt(sb), ya = yAt(sa), yb = yAt(sb), za = zAt(sa, trk), zb = zAt(sb, trk);
    if (xa > 8.0 || xb < -8.0) { hide(car, i); return; }
    put3(car, i, (xa + xb) / 2, (ya + yb) / 2 + 0.035, (za + zb) / 2, sx, 0.085, 0.075, 0, Math.atan2(-(za - zb), xa - xb), Math.atan2(ya - yb, Math.hypot(xa - xb, za - zb)));
    car.setColorAt(i, col);
  }
  function draw3D() {
    let n = 0; const sx = CL * XS * 0.9;
    for (const c of cuts) { if (c.st === "d") continue;
      for (let j = 0; j < c.n && n < NCAR; j++) pose(n++, c.s - (j + 0.5) * CL, c.trk, sx, c.crip && j === 0 ? cCrip : cTy[c.ty]); }
    for (let k = 0; k < 8; k++) { const s0 = sc(k); for (let j = 0; j < 14 && n < NCAR; j++) { const s = s0 + (j + 0.5) * CL; if (s > SEND) break; pose(n++, s, k, sx, cFill[(k * 5 + j * 3 + (fill[k] | 0)) % cFill.length]); } }
    for (; n < NCAR; n++) hide(car, n); U(car);
    // түлхэх зүтгүүр
    let ls = null; for (let i = cuts.length - 1; i >= 0; i--) if (cuts[i].st === "q") { ls = cuts[i].s - cuts[i].len; break; }
    if (ls == null) ls = Math.min(-20, sHead - 10); const lsC = ls - 8.5, xa = xAt(lsC + 3), xb = xAt(lsC - 3), ya = yAt(lsC + 3), yb = yAt(lsC - 3);
    loco.position.set(xAt(lsC), yAt(lsC) + 0.035, Z0); loco.rotation.set(0, 0, Math.atan2(ya - yb, xa - xb)); loco.visible = xAt(lsC) > -8.1;
    let key = 0; for (let k = 0; k < 9; k++) key = key * 2 + rbOn[k]; if (key !== rbKey) { rbKey = key; for (let j = 0; j < 2; j++) rbm.setColorAt(j, rbOn[0] ? cRbOn : cRb); for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) rbm.setColorAt(2 + k * 2 + j, rbOn[1 + k] ? cRbOn : cRb); U(rbm); }
    let anyQ = false; for (const c of cuts) if (c.st === "q") { anyQ = true; break; } sigL.material.color.copy(run && !done && anyQ ? cSgG : cSgR);
  }
  function drawBoard() {
    brd.scr.set((c, W, Hh) => {
      txt(c, "ДОВЖООНЫ ЖИЖҮҮР · задлах хуудас", 24, 34, { f: F(30, 800), c: "#93c5fd" }); txt(c, `t = ${nf(t, 0)} с · H = ${nf(hH(), 1)} м · ${+P.temp} °C · салхи ${+P.wind} м/с`, W - 24, 34, { f: F(22, 700), c: "#fde68a", a: "right" });
      txt(c, "№  ваг  төрөл              зам   v, км/ц   ТП-2   холб.", 24, 76, { f: F(20, 700), c: "#94a3b8" });
      let y = 110; const act = cuts.filter((x) => x.st !== "d").slice(0, 6), last = cuts.filter((x) => x.st === "d").slice(-3);
      for (const x of last.concat(act)) { const d = x.st === "d";
        txt(c, `${String(x.id + 1).padEnd(3)} ${x.n}   ${CT[x.ty].n.slice(0, 16).padEnd(17)} ${String(x.trk + 1).padEnd(4)} ${d ? "—" : nf(x.v * 3.6, 1).padStart(5)}    ${x.vT2 > 0 ? nf(x.vT2 * 3.6, 1) : x.st === "q" ? nf(v2Of(x) * 3.6, 1) + "*" : "—"}   ${d ? nf(x.vc * 3.6, 1) + " " + x.ev : x.st === "q" ? "хүлээж" : "өнхөрч"}`.slice(0, 74), 24, y, { f: F(20, 700), c: d ? (x.ev === "✓" ? "#86efac" : "#fca5a5") : x.st === "r" ? "#f8fafc" : "#cbd5e1" }); y += 30; }
      txt(c, "* — төлөвлөсөн (ТП-2-д орохдоо тогтооно)", 24, Hh - 22, { f: F(18, 600), c: "#64748b" });
    });
  }
  function drawUI() {
    const nx = cuts.filter((c) => c.st === "q" || (c.st === "r" && c.vT2 < 0)).slice(0, 7), dd = dir.join(""), key = nx.map((c) => c.id + ":" + (ov[c.id] ?? "") + c.trk).join(",") + "|" + dd + "|" + (+!!P.auto) + "|" + P.cm + "|" + P.v2;
    if (key === uiKey) return; uiKey = key;
    const cmv = cm(), opt = optDir();
    const rowC = nx.map((c) => { const v = v2Of(c) * 3.6; return `<tr><td>${c.id + 1}</td><td>${c.n}×${esc(CT[c.ty].n)}</td><td>${c.trk + 1}</td><td style="white-space:nowrap">${P.auto ? `<b>${nf(v, 1)}</b> АРС` : `<button type="button" data-c="${c.id}" data-d="-1" style="min-width:40px;min-height:40px">−</button> <b>${nf(v, 1)}</b> <button type="button" data-c="${c.id}" data-d="1" style="min-width:40px;min-height:40px">+</button>`}</td></tr>`; }).join("");
    const rowF = FL.map((f, i) => f.loc ? "" : `<tr><td>${esc(f.n)}</td><td>${f.N}</td><td>${grp(f.N * f.tek)}${f.N * f.tek >= cmv ? " ≥" : " <"} ${grp(cmv)}</td><td><button type="button" data-f="${i}" style="min-height:40px;min-width:76px;border-radius:8px;font-weight:800;border:2px solid ${dir[i] === opt[i] ? "#15803d" : "#f59e0b"};background:${dir[i] ? "#dbeafe" : "#f1f5f9"}">${dir[i] ? "шууд" : "хэсгийн"}</button></td></tr>`).join("");
    const box = X.ui(`<div style="font-weight:800;margin:2px 0 4px">Задлах хуудас — ТП-2-оос гаргах хурд, км/ц</div><table style="width:100%;font-size:12px;border-collapse:collapse"><tr style="color:#64748b"><td>№</td><td>Вагон</td><td>Зам</td><td>v<sub>ТП-2</sub></td></tr>${rowC || "<tr><td colspan=4>Отцеп үлдсэнгүй</td></tr>"}</table>` +
      `<div style="font-weight:800;margin:8px 0 4px">Бүрдүүлэх төлөвлөгөө (c·m = ${nf(+P.cm, 1)}·${M57} = ${grp(cmv)} вагон-цаг)</div><table style="width:100%;font-size:12px;border-collapse:collapse"><tr style="color:#64748b"><td>Чиглэл</td><td>N, ваг/хоног</td><td>N·t<sub>эк</sub></td><td>Галт тэрэг</td></tr>${rowF}</table><div style="font-size:12px;margin-top:3px">Нийт: <b>${grp(planCost(dir))}</b> вагон-цаг/хоног (оновчтой ${grp(planCost(opt))}); Замын-Үүдийн вагоны эргэлт θ = ${nf(theta(dir[0], FL[0].tek), 2)} хоног</div>`);
    box.onclick = (e) => { const b = e.target.closest && e.target.closest("button"); if (!b) return;
      if (b.dataset.c != null) { const id = clamp(+b.dataset.c | 0, 0, cuts.length - 1), c = cuts[id]; if (!c || c.vT2 >= 0) return; const v = Number.isFinite(ov[id]) ? ov[id] : +P.v2; ov[id] = clamp(Math.round((v + 0.5 * (+b.dataset.d || 0)) * 2) / 2, 5, 25); uiKey = ""; X.sync(); }
      else if (b.dataset.f != null) { const i = clamp(+b.dataset.f | 0, 0, FL.length - 1); if (FL[i].loc) return; const nd = dir.slice(); nd[i] = !nd[i]; if (!logCh({ k: "dir", v: nd.slice() })) return; dir = nd; remap(); uiKey = ""; X.step(0); setChart(); X.sync(); } };
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "vc") { X.chartCfg({ x: "Отцеп", y: "Холболтын хурд, км/ц", type: "line", series: [{ n: "км/ц" }], lines: [{ y: 5, n: "5 км/ц", c: "#dc2626" }], xr: null, yr: null });
      X.bars(cuts.filter((c) => c.st === "d").map((c) => [`${c.id + 1}`, +nf(c.vc * 3.6, 1), c.vc * 3.6 > 5 ? "#dc2626" : c.gap > 30 ? "#f59e0b" : "#16a34a"])); return; }
    if (cv === "plan") { X.chartCfg({ x: "Чиглэл", y: "Вагон-цаг/хоног", type: "line", series: [{ n: "ваг-ц" }], lines: [{ y: cm(), n: "c·m", c: "#7c3aed" }], xr: null, yr: null });
      X.bars(FL.filter((f) => !f.loc).map((f) => [f.n.split(" ")[0], f.N * f.tek, f.N * f.tek >= cm() ? "#2563eb" : "#94a3b8"])); return; }
    X.chartCfg({ x: "Зай s, м (оройгоос)", y: "Хурд v, км/ц", type: "line", series: [{ n: "", c: "#2563eb" }, { n: "", c: "#e11d48" }, { n: "", c: "#16a34a" }], lines: [{ y: 5, n: "5 км/ц", c: "#dc2626" }, { x: TP1[0], n: "ТП-1", c: "#94a3b8" }, { x: TP2[0], n: "ТП-2", c: "#94a3b8" }], xr: [0, SEND], yr: [0, 30] });
    const st = cuts.filter((c) => c.st !== "q").slice(-3);
    for (let k = 0; k < 3; k++) { const c = st[k], pts = []; if (c) for (let j = 0; j + 1 < c.hn; j += 2) pts.push([Math.round(c.hist[j]), +c.hist[j + 1].toFixed(2)]); X.plotSet(k, pts); }
  }

  const g4 = gate(4), g2 = gate(2), g1 = gate(1);
  const I = {
    title: "Ангилах довжоо: отцепийн өнхрөлт, удаашруулагчийн удирдлага, бүрдүүлэх төлөвлөгөө",
    goal: "Ачааны галт тэрэгний бүрэлдэхүүнийг <b>ангилах довжоонд задлах</b>: задлах хуудсаар отцеп бүрийг өөрийн чиглэлийн замд <b>≤ 5 км/ц</b> хурдтай холбох (цонхгүй, гэмтэлгүй), ТП-1, ТП-2 удаашруулагчийн гаргах хурдыг удирдаж <b>сумын дор нийлэлт, нагон</b> гаргахгүй байх; цаг агаар (өвлийн хүйтэн, салхи) муу гүйгч ба сайн гүйгчид хэрхэн нөлөөлөхийг үзэж <b>довжооны өндрийг шалгах</b>; <b>бүрдүүлэх төлөвлөгөөг</b> N·t<sub>эк</sub> ≥ c·m нөхцөлөөр оновчлох.",
    kit: ["Механикжсан ангилах довжоо: түлхэх хэсэг, орой, хурдны хэсэг", "ТП-1 (интервалын), ТП-2 (зорилтот) вагоны удаашруулагч — сургалтын чадал 1.1 ба 1.3 м э.ө.", "Сумын 3 түвшин, 8 ангилах зам (ашигтай урт 650 м)", "Сэлгээний зүтгүүр ТЭМ2, довжооны дохио", "Задлах хуудас (сортировочный листок)", "Хурд хэмжигч радар, автомат зай-хурдны тооцоо (АРС)"],
    theory: "<p><b>Отцепийн хөдөлгөөн:</b> dv/dt = g′·(i − w)/1000, g′ = g/(1 + 0.42·n<sub>тэнх</sub>/q) — эргэх массын засвар (q — вагоны масс, т). Нийт хувийн эсэргүүцэл w = w<sub>0</sub> + w<sub>агаар</sub> + w<sub>муруй</sub> (Н/кН ≈ кгс/тс): w<sub>0</sub> — үндсэн (сайн гүйгч 0.6–1.0, хоосон вагон 2–4), хүйтэнд тосолгоо өтгөрч w<sub>0</sub>(T) ≈ w<sub>0</sub>·(1 + 0.02·|T|) (T &lt; 0, сургалтын); w<sub>агаар</sub> = 17.8·c<sub>x</sub>S·(v + v<sub>салхи</sub>)²/((273 + T)·q) (олон вагонт отцепт c<sub>x</sub>S·(1 + 0.35(n − 1))); w<sub>муруй</sub> = 700/R; сум бүрт эрчмийн өндрийн алдагдал ≈ 0.56·v²·10⁻³ м (ПНПСУ-ийн хэлбэр, сургалтын).</p>" +
      "<p><b>Эрчмийн өндөр</b> h = v²/(2g′): довжооны өндөр нь муу гүйгчийг (хоосон вагон, өвөл, эсрэг салхи) хамгийн хүнд замын тооцооны цэг хүртэл хүргэх ёстой; сайн гүйгчийн илүүдэл h<sub>илүү</sub> = h(v<sub>s</sub>) − h(v<sub>холб</sub>) нь ТП-1 + ТП-2-ийн чадлаас ихгүй байх ёстой. Удаашруулагч нь гаргах хурдаас их үед бүрэн чадлаар тоормосолно.</p>" +
      "<p><b>Зай-хурдны тооцоо</b> (ТП-2-ын гаргах хурд): v<sub>гар</sub>² = v<sub>холб</sub>² + 2g′·D·(w − i)/1000, D — ТП-2-оос холболтын цэг (тухайн замын дүүргэлт) хүртэлх зай. Холболтын хурд ≤ 5 км/ц (вагон, ачаа гэмтэхгүй); бага хурдаар зогсвол «цонх» үлдэж түлхэлт шаардана. Дараалсан отцепүүдийн хооронд сум хөрвөх зай (интервал) хангагдахгүй бол сумын дор нийлж буруу зам руу орно.</p>" +
      "<p><b>Бүрдүүлэх төлөвлөгөө:</b> N вагон/хоног урсгалыг тусгай (шууд) галт тэрэг болгоход хуримтлалын зардал c·m вагон-цаг (c — хуримтлалын параметр, m — бүрэлдэхүүний вагоны тоо), харин шууд биш үед завсрын техникийн өртөөнд дахин ангилахад N·t<sub>эк</sub>. Абсолют нөхцөл: N·t<sub>эк</sub> ≥ c·m бол шууд галт тэрэг. Вагоны эргэлт θ = (l/v<sub>уч</sub> + (l/L<sub>тех</sub>)·t<sub>тех</sub> + k<sub>м</sub>·t<sub>гр</sub>)/24 хоног; шууд галт тэрэг техникийн өртөөний зогсолтыг багасгана. Бүх тоо — сургалтын.</p>",
    safety: "Довжооны бүсэд зөвхөн задлах хуудас, довжооны дохиогоор ажиллана; түлхэлтийн үед вагоны завсар хүн орохгүй, холбоо (автосцепка) салгагч нь зөвхөн зогссон эсвэл ≤ 5 км/ц-д ажиллана; удаашруулагчийн бүсэд хөл тавихгүй (хавчилт); тоормосны башмак тавигч ангилах зам дээр отцепийн өмнөөс гарахгүй; аюултай ачаатай (цистерн) вагоныг довжоогоор «хөөрүүлэхгүй» эсвэл хамгаалах вагонтайгаар, тусгай хурдаар; засвартай вагоныг тусгай зам руу; өвлийн хүйтэнд удаашруулагч, сумын цасыг цэвэрлэнэ.",
    steps: ["Задлах хуудсыг уншиж отцеп бүрийн төрөл, чиглэл, зам, ТП-2 гаргах хурдыг төлөвлө", "Түлхэлтийг эхлүүлж ТП-1, ТП-2-ын ажиллагаа, отцепийн хурдыг ажигла", "Холболтын хурд, цонх, буруу замыг хүснэгтээс үнэл; хурдыг засах эсвэл АРС асаа", "Довжооны өндрийг муу/сайн гүйгчээр шалгаж, цаг агаарын нөлөөг дүгнэ", "Бүрдүүлэх төлөвлөгөөг N·t_эк ≥ c·m-ээр оновчлоод нийт дүгнэлт гарга"],
    params: [
      { k: "H", n: "Довжооны өндөр (орой → ангилах зам)", u: "м", min: 2.5, max: 4.5, step: 0.1, v: 3.5 },
      { k: "vp", n: "Түлхэх хурд", u: "км/ц", min: 3, max: 8, step: 0.5, v: 5 },
      { k: "v1", n: "ТП-1 (интервалын) гаргах хурд", u: "км/ц", min: 10, max: 25, step: 1, v: 18 },
      { k: "v2", n: "ТП-2 (зорилтот) гаргах хурд — гар горимын анхны утга", u: "км/ц", min: 5, max: 25, step: 0.5, v: 12 },
      { k: "auto", n: "Автомат зай-хурдны тооцоо (АРС)", bool: true, v: false },
      { k: "temp", n: "Агаарын температур", u: "°C", min: -35, max: 30, step: 1, v: -20 },
      { k: "wind", n: "Салхи (+ эсрэг, − ар талаас)", u: "м/с", min: -10, max: 10, step: 1, v: 4 },
      { k: "cm", n: "Хуримтлалын параметр c", u: "ц", min: 8, max: 12, step: 0.5, v: 10.5 },
      { k: "ncut", n: "Задлах хуудасны отцепийн тоо", min: 6, max: 20, step: 1, v: 12 },
      { k: "sp", n: "Цагийн хурдасгал", u: "×", min: 1, max: 8, step: 1, v: 3 },
      { k: "cv", n: "График", opts: [["v", "v(s): сүүлийн 3 отцеп"], ["vc", "Холболтын хурд (отцеп бүр)"], ["plan", "Бүрдүүлэх төлөвлөгөө: N·t_эк ↔ c·m"]], v: "v" },
    ],
    actions: [{ k: "run", n: "Түлхэлтийг түр зогсоох", icon: "pause" }, { k: "hchk", n: "Довжооны өндрийг шалгах (муу/сайн гүйгч)", icon: "search", pri: true }, { k: "opt", n: "Бүрдүүлэх төлөвлөгөөг оновчлох", icon: "zap" }, { k: "chk", n: "Задлалтыг дүгнэх", icon: "check" }, { k: "new", n: "Шинэ задлах хуудас", icon: "reset" }],
    chart: { x: "Зай s, м (оройгоос)", y: "Хурд v, км/ц", type: "line", series: [{ n: "" }, { n: "" }, { n: "" }] },
    cols: ["Отцеп", "Вагон", "Төрөл", "Чиглэл → зам", "w₀ бодит, Н/кН", "v ТП-2, км/ц", "v холболт, км/ц", "Цонх, м", "Үнэлгээ"],
    view: { pos: [-0.9, 7.4, 12.2], target: [-0.4, 0.2, 0.0] },
    reset() { rebuildProfile(); seed = newSeed(); ov = {}; dir = [false, false, true, false, false, true]; run = true; resetSim(); setChart(); X.act("run", { n: "Түлхэлтийг түр зогсоох", icon: "pause", on: false }); },
    onParam(k) {
      if (DYN.includes(k)) logCh({ k, v: pvS(k, P[k]) }); // явцын дундах өөрчлөлтийг хамтрагчийн replay-д
      if (k === "H") rebuildProfile();
      if (k === "ncut") { ov = {}; resetSim(); run = true; X.act("run", { n: "Түлхэлтийг түр зогсоох", icon: "pause", on: false }); }
      if (k === "cm") X.step(0);
      uiKey = ""; if (k === "cv" || k === "cm") setChart();
    },
    onAction(k) {
      if (k === "run") { if (done) { X.note("Задлалт дууссан — «Шинэ задлах хуудас»"); return; } run = !run; X.act("run", run ? { n: "Түлхэлтийг түр зогсоох", icon: "pause", on: false } : { n: "Түлхэлтийг үргэлжлүүлэх", icon: "play", on: true }); }
      else if (k === "hchk") heightCheck();
      else if (k === "opt") { const nd = optDir(); if (nd.join() !== dir.join() && !logCh({ k: "dir", v: nd.slice() })) return; dir = nd; remap(); uiKey = ""; setChart(); X.step(0); X.note(`Оновчтой төлөвлөгөө: ${FL.filter((f, i) => !f.loc && dir[i]).map((f) => f.n).join(", ") || "шууд галт тэрэггүй"} — шууд; ${grp(planCost(dir))} вагон-цаг/хоног`); }
      else if (k === "chk") { summary(done); setChart(); }
      else if (k === "new") { seed = newSeed(); ov = {}; run = true; resetSim(); setChart(); X.act("run", { n: "Түлхэлтийг түр зогсоох", icon: "pause", on: false }); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && !done) { acc += dt * clamp(+P.sp || 3, 1, 8); let n = 0; while (acc >= H && n < 200) { acc -= H; stepSim(); n++; } if (n >= 200) acc = 0; }
      draw3D();
      if (g4(dt)) drawBoard();
      if (g2(dt)) drawUI();
      if (g1(dt) && P.cv !== "plan") setChart();
    },
    read() {
      const r = cuts.filter((c) => c.st === "r"), d = cuts.filter((c) => c.st === "d"), last = d[d.length - 1];
      return [["Задлагдсан / нийт", `${d.length} / ${cuts.length}`], ["Өнхөрч буй отцеп", r.length ? r.map((c) => `${c.id + 1}: ${nf(c.v * 3.6, 1)}`).join(", ") : "—", "км/ц"],
        ["Сүүлийн холболт", last ? `${nf(last.vc * 3.6, 1)} (${last.ev})` : "—", "км/ц"], ["Хурдны хэсгийн налуу i", nf(iaOf(hH()), 1), "‰"],
        ["w₀ хүйтний коэф.", nf(tf(), 2)], ["Бүрдүүлэх төлөвлөгөө", grp(planCost(dir)), "ваг-ц/хоног"], ["Сумын дор нийлэлт / нагон", `${misr} / ${catches}`]];
    },
    busy: () => run && !done,
    // dir0, p0 — эхний төлөвлөгөө/параметр; ch — явцын дундах өөрчлөлт {t, k, v} (≤ MAXCH); ov — отцепийн ТП-2 хурд (ТП-2-д орох мөчид л уншигдана)
    snap: () => ({ seed, t: +t.toFixed(2), ov: Object.fromEntries(Object.entries(ov).slice(0, 40)), dir: dir.slice(), dir0: dir0.slice(), p0, ch, run }),
    load(s) {
      if (!s) return;
      const sd = (+s.seed >>> 0) || seed, end = clamp(+s.t || 0, 0, 3000), ovi = {};
      if (s.ov && typeof s.ov === "object") for (const [k, v] of Object.entries(s.ov).slice(0, 40)) { const i = +k | 0; if (i >= 0 && i < 20 && Number.isFinite(+v)) ovi[i] = clamp(+v, 5, 25); }
      const dv = (a) => (Array.isArray(a) && a.length === FL.length ? a.map((b, i) => (FL[i].loc ? true : !!b)) : null), dirF = dv(s.dir), dir0i = dv(s.dir0) || dirF || dir0.slice();
      const p0i = {}; for (const k of DYN) p0i[k] = pvS(k, s.p0 && typeof s.p0 === "object" && Object.hasOwn(s.p0, k) ? s.p0[k] : P[k]);
      const chi = (Array.isArray(s.ch) ? s.ch.slice(0, MAXCH) : []).filter((e) => e && typeof e.k === "string" && (e.k === "dir" ? !!dv(e.v) : DYN.includes(e.k)) && Number.isFinite(+e.t))
        .map((e) => (e.k === "dir" ? { k: "dir", v: dv(e.v), t: clamp(+e.t, 0, 3000) } : { k: e.k, v: pvS(e.k, e.v), t: clamp(+e.t, 0, 3000) }));
      const eq = (a, b) => a.t === b.t && a.k === b.k && (a.k === "dir" ? a.v.join() === b.v.join() : a.v === b.v);
      // ижил seed, эхний нөхцөл, өөрийн өөрчлөлтүүд ирсэн жагсаалтын угтвар, шинэ өөрчлөлт одоогоос хойш бол одоогийн төлвөөс үргэлжлүүлнэ
      let cont = sd === seed && dir0i.join() === dir0.join() && DYN.every((k) => p0i[k] === p0[k]) && ch.length <= chi.length && t - end <= Math.max(3, 3 * clamp(+P.sp || 3, 1, 8)) && !(s.run === false && t > end + 1e-6);
      for (let i = 0; cont && i < ch.length; i++) if (!eq(ch[i], chi[i])) cont = false;
      for (let i = ch.length; cont && i < chi.length; i++) if (chi[i].t < t - 1e-9) cont = false;
      let ci = ch.length;
      if (!cont) { seed = sd; dir = dir0i.slice(); resetSim(); p0 = p0i; ci = 0; }
      ov = ovi; ch = chi;
      // параметрийг тухайн мөчийн утгаар (p0 + хэрэглэсэн өөрчлөлт) тавьж алхам хийнэ, эцэст нь одоогийн утгыг сэргээнэ
      const cur = {}; for (const k of DYN) { cur[k] = P[k]; P[k] = p0[k]; } for (let i = 0; i < ci; i++) if (ch[i].k !== "dir") P[ch[i].k] = ch[i].v;
      const apply = () => { while (ci < ch.length && ch[ci].t <= t + 1e-9) { const e = ch[ci++]; if (e.k === "dir") { dir = e.v.slice(); remap(); } else P[e.k] = e.v; } };
      try { apply(); while (t < end - 1e-6 && !done) { stepSim(); apply(); } } finally { for (const k of DYN) P[k] = cur[k]; }
      if (dirF && dirF.join() !== dir.join()) { dir = dirF; remap(); }
      if (typeof s.run === "boolean" && !done && s.run !== run) { run = s.run; X.act("run", run ? { n: "Түлхэлтийг түр зогсоох", icon: "pause", on: false } : { n: "Түлхэлтийг үргэлжлүүлэх", icon: "play", on: true }); }
      uiKey = ""; if (!cont) setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= safety — муруй (өндөрлөлт, Надал), гарам, хамгаалах хэсэг ======================= */
M.safety = (X) => {
  const P = X.p, S16 = 1.6, KEX = 3, NS = 36;
  const CAR = { pas: { n: "зорчигчийн вагон", qa: 15, hc: 1.75, b: 0.8, tp: 3, c: "#166534" }, hop: { n: "ачаатай хоппер", qa: 23.5, hc: 2.1, b: 0.45, tp: 8, c: "#57534e" }, emp: { n: "хоосон полувагон", qa: 6, hc: 1.45, b: 0.5, tp: 7, c: "#9a3412" } };
  const VEH = { car: { n: "суудлын", l: 6 }, bus: { n: "автобус", l: 12 }, trk: { n: "чиргүүлтэй ачааны", l: 24 } };
  const PROT = ["зөвхөн тэмдэг", "автомат гэрлэн дохио (АПС)", "автомат хагас хаалт (АШ)", "хаалт + замын хөндлөн хаалт (УЗП)"];
  const carOf = () => CAR[P.car] || CAR.pas, vehOf = () => VEH[P.veh] || VEH.trk;

  /* ---- тооцоо ---- */
  function calc(vk = +P.v) {
    const C = carOf(), v = vk / 3.6, R = Math.max(50, +P.R), hm_ = +P.h, h = hm_ / 1000;
    const heq = 12.5 * vk * vk / R, dh = heq - hm_, anp = v * v / R - GR * h / S16, vmax = Math.sqrt((hm_ + 114.2) * R / 12.5);
    const ta = Math.tan(+P.alpha * D2R), mu = +P.mu, lim = (ta - mu) / (1 + mu * ta);
    const Pw = C.qa * GR / 2, dQ = 2 * Pw * anp * C.hc / (GR * S16), Qo = Pw + dQ, Qi = Pw - dQ, Qe = Math.max(0.5, Qo * (1 - +P.unl / 100));
    const psi = 1.85 / R + 0.0015, fpsi = Math.min(1, psi / 0.006), Hx = 2 * Pw * anp / GR, Y = Math.max(0.05 * Pw, Hx + mu * Math.max(0, Qi) * fpsi);
    const yq = Y / Qe, K = lim / Math.max(1e-6, yq), kov = anp > 0.01 ? (S16 / 2) / (C.hc * anp / GR) : Infinity;
    // гарам
    const xn = clamp(Math.round(+P.xn), 1, 3), lp = 7.5 + 4.1 * (xn - 1), lm = vehOf().l, lo = 5, vm = Math.max(1, +P.vv) / 3.6;
    const tcl = (lp + lm + lo) / vm, pr = clamp(+P.prot | 0, 0, 3), tbar = pr >= 2 ? 8 + 10 + (pr === 3 ? 4 : 0) : 0, treq = Math.max(tcl + 10, pr >= 2 ? tbar + 10 : 0), tact = +P.Lapp / Math.max(0.5, v);
    const prReq = vk > 140 ? 4 : vk > 120 ? 3 : vk > 60 ? 2 : 1;
    // хамгаалах хэсэг (SPAD)
    const dr = 250, tr_ = 2, sstop = v * (tr_ + C.tp) + v * v / (2 * C.b), ovr = P.atp ? 10 : Math.max(0, sstop - dr), Lo = +P.ovl;
    const vcp = ovr > Lo ? (P.atp ? 0 : Math.sqrt(Math.max(0, v * v - 2 * C.b * Math.max(0, dr + Lo - v * (tr_ + C.tp))))) : 0;
    return { C, v, vk, R, hm: hm_, heq, dh, anp, vmax, lim, Pw, Qo, Qi, Qe, Y, Hx, yq, K, kov, psi, xn, lp, lm, lo, vm, tcl, tbar, treq, tact, pr, prReq, sstop, ovr, Lo, vcp, dr };
  }
  let r = calc();

  /* ---- 3D: муруй (өндөрлөлттэй) ---- */
  const CX = -4.0, CZ = 1.35, RV = 3.3, A0 = -160 * D2R, A1 = -20 * D2R, GA = 0.16;
  const arcP = (th, off = 0) => [CX + (RV - off) * Math.cos(th), CZ + (RV - off) * Math.sin(th)];
  { const gs = []; for (let i = 0; i < NS; i++) { const a = lerp(A0, A1, i / NS), b = lerp(A0, A1, (i + 1) / NS), pa = arcP(a), pb = arcP(b); const g = beamG([pa[0], 0, pa[1]], [pb[0], 0, pb[1]], GA * 2.6, 0.03, 0, 0.0); if (g) gs.push(g); }
    const bm = new T.Mesh(mergeG(gs), own(X, "#8b857a", { r: 0.95 })); X.g.add(bm); X.tag(bm, "Муруй (диорам): гадна зам төмрийн өндөрлөлтийг 3 дахин томруулж харуулав"); }
  const rail = imesh(X, boxG(1, 1, 1, 0, -0.5), own(X, "#a1a1aa", { m: 0.8, r: 0.35 }), NS * 2), slp = imesh(X, boxG(1, 1, 1, 0, -0.5), own(X, "#5b4636", { r: 0.9 }), NS);
  function placeCurve() {
    const phi = Math.asin(clamp(+P.h / 1600, 0, 0.2)) * KEX;
    for (let i = 0; i < NS; i++) {
      const a = lerp(A0, A1, i / NS), b = lerp(A0, A1, (i + 1) / NS), m = (a + b) / 2, ln = RV * (b - a) * 1.02, yaw = Math.atan2(-Math.cos(m), -Math.sin(m));
      for (let s = 0; s < 2; s++) { const off = (s ? 1 : -1) * GA / 2, p = arcP(m, off), y = 0.05 + (s ? 0 : Math.sin(phi) * GA); put3(rail, i * 2 + s, p[0], y + 0.016, p[1], ln, 0.016, 0.012, phi, yaw, 0); }
      const p = arcP(m); put3(slp, i, p[0], 0.05 + Math.sin(phi) * GA / 2, p[1], 0.03, 0.012, GA * 1.8, phi, yaw, 0);
    }
    U(rail); U(slp);
  }
  // вагон: carG (байрлал + чиглэл) → rollG (хазайлт) → их бие
  const carG = new T.Group(), rollG = new T.Group(); carG.add(rollG); X.g.add(carG);
  const bodyM = own(X, "#166534", { r: 0.5, m: 0.15 }), body = new T.Mesh(boxG(0.9, 0.3, 0.26, 0, 0.12), bodyM); rollG.add(body);
  [-0.3, 0.3].forEach((x) => { const bg = X.box(0.22, 0.07, 0.2, "#1f2937", { r: 0.5 }); bg.position.set(x, 0.03, 0); rollG.add(bg); });
  X.tag(body, "Вагон муруйд: их биеийн хазайлт = өндөрлөлт + пүршний хазайлт (a_нп-ээс)");
  const arQ = arrow(X, "#2563eb", 0.018), arY = arrow(X, "#dc2626", 0.018); rollG.add(arQ.g, arY.g);
  // дугуй–зам төмрийн огтлол (дэлгэц)
  const sec = stand(X, 5.6, 2.5, 0.25, { px: 1024, bg: "#f8fafc" }); X.add(sec.g, 4.4, 0, -2.85); X.tag(sec.scr.mesh, "Дугуй–зам төмрийн харьцлын томруулсан огтлол: Y, Q, хярын өнцөг α, Надалын шалгуур");
  // шулуун зам: зүүн — дохио ба хамгаалах хэсэг, баруун — гарам
  const ZL = 2.45, XSIG = -5.0, MO = 80, XCR = 4.0, MC = 60, RS = 8.5;
  trackMesh(X, [[[-8, 0, ZL], [8, 0, ZL]]]);
  const mast = X.cyl(0.02, 0.025, 0.55, "#9ca3af", { m: 0.5 }); X.add(mast, XSIG, 0, ZL - 0.3);
  const head = X.box(0.08, 0.16, 0.06, "#111827"); X.add(head, XSIG, 0.5, ZL - 0.3);
  const redM = new T.MeshBasicMaterial({ color: X.col("#ef4444"), toneMapped: false }), lampR = new T.Mesh(new T.SphereGeometry(0.03, 12, 8), redM); X.add(lampR, XSIG + 0.035, 0.58, ZL - 0.3);
  X.tag(head, "Гарах дохио «Зогс» (улаан) — цаана нь хамгаалах хэсэг (overlap), дараа нь уулзварын аюултай цэг");
  const ovlM = own(X, "#22c55e", { op: 0.45 }), ovlB = new T.Mesh(boxG(1, 0.012, 0.32), ovlM); X.g.add(ovlB); X.tag(ovlB, "Хамгаалах хэсэг (дохионы цаадах аюулгүй зай)");
  const cp = X.cyl(0.04, 0.04, 0.35, "#dc2626"); X.g.add(cp); const cpCar = X.box(0.55, 0.14, 0.14, "#7c2d12", { r: 0.6 }); cpCar.rotation.y = 0.7; X.g.add(cpCar);
  X.tag(cp, "Уулзварын аюултай цэг (габаритын багана): өөр маршрутын галт тэрэгтэй мөргөлдөх цэг");
  // гарам: зам, хаалт, гэрлэн дохио, УЗП, автомашин
  const road = X.box(0.95, 0.02, 3.4, "#3f3f46", { r: 0.95 }); X.add(road, XCR, 0, ZL - 0.2);
  const deck = X.box(0.95, 0.035, 0.5, "#52525b", { r: 0.8 }); X.add(deck, XCR, 0, ZL); X.tag(deck, "Төмөр замын гарам (резин-бетон хучилт)");
  const zA = ZL - 0.62, zB = ZL + 0.62, bars = [], lampM = [own(X, "#450a0a", { e: "#ef4444", ei: 0 }), own(X, "#450a0a", { e: "#ef4444", ei: 0 })];
  [[XCR - 0.55, zA, 1], [XCR + 0.55, zB, -1]].forEach(([x, z, sd]) => {
    const pv = new T.Group(); pv.position.set(x, 0.18, z); X.g.add(pv); const arm = X.box(0.6, 0.03, 0.03, "#f8fafc"); arm.position.x = sd * 0.3; pv.add(arm); pv.userData.sd = sd; bars.push(pv);
    const pm = X.cyl(0.025, 0.03, 0.42, "#e5e7eb"); X.add(pm, x, 0, z - sd * 0.08);
    [-1, 1].forEach((k, j) => { const l = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), lampM[j]); X.add(l, x + k * 0.05, 0.4, z - sd * 0.08 - sd * 0.02); });
  });
  X.tag(bars[0].children[0], "Автомат хаалтын мод (АШ): анхааруулга эхэлснээс 8 с-ийн дараа 10 с-д буулгана (сургалтын)");
  const uzp = [zA - 0.25, zB + 0.25].map((z) => { const m = X.box(0.8, 0.02, 0.08, "#facc15"); X.add(m, XCR, 0, z); return m; }); X.tag(uzp[0], "Замын хөндлөн хаалт (УЗП): автомашин нэвтрэхээс хамгаалах өргөгддөг хавтан");
  const truck = new T.Group(); const cab = X.box(0.32, 0.22, 0.28, "#1d4ed8", { r: 0.5 }); const trl = X.box(0.32, 0.24, 1, "#e5e7eb", { r: 0.6 }); truck.add(cab, trl); X.g.add(truck); X.tag(trl, "Хамгийн муу тохиолдол: анхааруулга эхлэх мөчид зогсох шугамыг давсан автомашин");
  const NCT = 8, tcar = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.55, m: 0.15 }), NCT, null, "#166534"); X.tag(tcar, "Галт тэрэг (сценари)");
  X.label("Муруй R, өндөрлөлт h", [CX, 0.6, CZ - RV]); X.label("Хориглосон дохио → хамгаалах хэсэг", [XSIG + 1.5, 0.75, ZL - 0.4]); X.label("Гарам", [XCR, 0.7, ZL - 1.2]);

  /* ---- дүрслэл ---- */
  let th = A0, scen = null, secKey = "", dirty = true, blink = 0, scN = 0; // scN — сценари эхлүүлэх бүрийн дугаар (хамтрагч ижил тоглуулалтыг үргэлжлүүлэхэд)
  function placeStatic() {
    placeCurve(); bodyM.color.copy(X.col(carOf().c));
    const lo = Math.min(7.6, Math.max(0.02, +P.ovl / MO)); ovlB.scale.set(lo, 1, 1); ovlB.position.set(XSIG + lo / 2, 0.03, ZL);
    cp.position.set(XSIG + lo, 0, ZL - 0.25); cpCar.position.set(XSIG + lo + 0.15, 0.03, ZL - 0.55);
    const pr = r.pr; bars.forEach((b) => { b.visible = pr >= 2; b.rotation.z = b.userData.sd * Math.PI * 0.45; }); uzp.forEach((u) => (u.visible = pr === 3)); lampM.forEach((m) => (m.emissiveIntensity = 0));
    const vl = vehOf().l; trl.scale.set(1, 1, Math.max(0.1, (vl - 2.5) / RS)); trl.position.set(0, 0, -(vl - 2.5) / RS / 2 - 0.15); cab.position.set(0, 0, 0);
    truck.position.set(XCR, 0.02, zA - 0.7); dirty = true;
  }
  function drawCurveCar(dt) {
    const stop = scen && scen.k === "curve" && scen.der;
    if (!stop) { th += dt * clamp(r.v / 25, 0.15, 2) * 0.22; if (th > A1) { th = A0; if (scen && scen.k === "curve") { scen = null; X.note(r.K >= 1.2 ? "Муруйгаар аюулгүй өнгөрөв" : "Өнгөрөв, гэхдээ нөөц K < 1.2", r.K < 1.2); } } }
    if (scen && scen.k === "curve" && r.K < 1 && !scen.der && th > (A0 + A1) / 2) { scen.der = true; scen.td = 0; X.note(`Замаас гарлаа: Y/Q = ${nf(r.yq, 2)} > (Y/Q)_lim = ${nf(r.lim, 2)} — гадна дугуйн хяр зам төмөр дээр авирав`, true); }
    let off = 0, extra = 0; if (stop) { scen.td = Math.min(1.5, scen.td + dt); off = -0.25 * scen.td; extra = -0.35 * Math.min(1, scen.td); if (scen.td >= 1.5) { scen.t2 = (scen.t2 || 0) + dt; if (scen.t2 > 2.5) { scen = null; th = A0; off = 0; extra = 0; } } }
    const p = arcP(th, off), phi = Math.asin(clamp(+P.h / 1600, 0, 0.2)) * KEX, lean = clamp(-r.anp / GR * 0.6, -0.25, 0.25);
    carG.position.set(p[0], 0.06 + Math.sin(phi) * GA / 2, p[1]); carG.rotation.set(0, Math.atan2(-Math.cos(th), -Math.sin(th)), 0); rollG.rotation.set(phi + lean + extra, 0, 0);
    const kq = 0.004, ky = 0.012; arQ.set(0.3, 0.03 + r.Qe * kq, -GA / 2, 0, -1, 0, r.Qe * kq); arY.set(0.3, 0.04, -GA / 2, 0, 0, -1, Math.max(0.02, r.Y * ky));
  }
  const _tp = { x: 0 };
  function trainAt(i0, xFront, dirx, zc, n, sc, col) { let k = i0; for (let c = 0; c < n && k < NCT; c++, k++) { const len = (c ? 24 : 34) / sc, xc = xFront - dirx * (c * 25 / sc + len / 2); if (xc < -8.1 || xc > 8.1) hide(tcar, k); else { put(tcar, k, xc, 0.05, zc, len * 0.94, 0.16, 0.18); tcar.setColorAt(k, col); } } return k; }
  const cLoc = X.col("#1d4ed8"), cRed1 = X.col("#ef4444"), cRed0 = X.col("#7f1d1d"), cCarC = {}; for (const k in CAR) cCarC[k] = X.col(CAR[k].c);
  function drawScen(dt) {
    blink = (blink + dt) % 1; let n = 0;
    if (scen && scen.k === "cross") {
      scen.t += dt * 4; const tt = scen.t, dist = r.tact * r.v - r.v * tt;
      const warn = tt >= 0, on = warn && r.pr >= 1 && dist > -60; lampM[0].emissiveIntensity = on && blink < 0.5 ? 2.2 : 0; lampM[1].emissiveIntensity = on && blink >= 0.5 ? 2.2 : 0;
      const bd = r.pr >= 2 && dist > -60 ? clamp((tt - 8) / 10, 0, 1) : 0; bars.forEach((b) => (b.rotation.z = b.userData.sd * (1 - bd) * Math.PI * 0.45));
      uzp.forEach((u) => u.scale.set(1, r.pr === 3 ? 1 + 8 * clamp((tt - 18) / 4, 0, 1) : 1, 1));
      const zf = zA - 0.25 + r.vm * tt / RS; truck.position.set(XCR, 0.02, Math.min(zf, 5)); truck.visible = zf - (r.lm / RS) < 4.2;
      n = trainAt(0, XCR + dist / MC, -1, ZL, 6, MC, cCarC[P.car] || cCarC.pas);
      const tailZ = zf - r.lm / RS - 0.15, foul = dist <= 0 && dist > -20 && tailZ < ZL + 0.25 && zf > ZL - 0.25;
      if (foul && !scen.hit) { scen.hit = true; X.note(`МӨРГӨЛДӨӨН: автомашин гарамаас ${nf(r.tcl - r.tact, 1)} с хоцорч гарна (анхааруулга ${nf(r.tact, 0)} с < ${nf(r.tcl, 0)} с)`, true); }
      if (dist < -400) { scen = null; X.note(r.tact >= r.treq ? `Гарам: ${nf(r.tact, 0)} с ≥ шаардлагатай ${nf(r.treq, 0)} с` : `Анхааруулах хугацаа хүрэлцэхгүй: ${nf(r.tact, 0)} < ${nf(r.treq, 0)} с`, r.tact < r.treq); placeStatic(); }
    } else if (scen && scen.k === "ovl") {
      const C = r.C, v = Math.max(1, r.v); scen.t += dt * 3; const tt = scen.t, x0 = -(Math.max(r.dr, v * v / (2 * C.b) + v * C.tp) + 200);
      const tb = P.atp ? Math.max(0, (-x0 + r.ovr - v * v / (2 * C.b)) / v) : (-x0 - r.dr) / v + 2 + C.tp;
      let x, vv; if (tt < tb) { x = x0 + v * tt; vv = v; } else { const tb2 = tt - tb, ts = v / C.b, tq = Math.min(tb2, ts); x = x0 + v * tb + v * tq - C.b * tq * tq / 2; vv = Math.max(0, v - C.b * tq); }
      redM.color.copy(blink < 0.5 || vv > 0 ? cRed1 : cRed0);
      n = trainAt(0, XSIG + x / MO, 1, ZL, 6, MO, cCarC[P.car] || cCarC.pas);
      if (x > r.Lo && !scen.hit) { scen.hit = true; X.note(`Аюултай цэгийг ${nf(vv * 3.6, 0)} км/ц-аар давлаа — хажуугийн мөргөлдөөний эрсдэл (гүйлт ${nf(r.ovr, 0)} м > ${nf(r.Lo, 0)} м)`, true); }
      if (vv <= 0 && !scen.end) { scen.end = tt; } if (scen.end && tt - scen.end > 3) { X.note(`Галт тэрэг дохионоос ${nf(Math.max(0, x), 0)} м-т зогсов${P.atp ? " (ATP албадан тоормослов)" : ""}`); scen = null; }
    }
    for (let k = n; k < NCT; k++) hide(tcar, k); if (n) tcar.setColorAt(0, cLoc); U(tcar);
  }
  function drawSec() {
    const key = [P.alpha, P.mu, P.v, P.R, P.h, P.unl, P.car].join("|"); if (key === secKey) return; secKey = key;
    sec.scr.set((c, W, Hh) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, Hh);
      txt(c, "Дугуй–зам төмрийн харьцаа (гадна зам төмөр, тэргүүлэх дугуй)", 20, 30, { f: F(24, 800), c: "#0f172a" });
      const ox = 260, oy = 250, a = +P.alpha * D2R, ct = 1 / Math.tan(a), fx = ox - 40;
      // зам төмрийн толгой (баруун — талбайн тал, зүүн — царигийн тал)
      c.fillStyle = "#94a3b8"; rr(c, fx, oy, 150, 56, 16); c.fill(); c.fillRect(fx + 50, oy + 50, 50, 110); c.fillRect(fx, oy + 150, 150, 22);
      // дугуй: дугуйн гадаргуу зам төмөр дээр, хяр царигийн талд доош
      c.fillStyle = "#334155"; c.beginPath(); c.moveTo(fx - 90, oy - 120); c.lineTo(fx + 190, oy - 120); c.lineTo(fx + 190, oy - 2); c.lineTo(fx, oy - 2);
      c.lineTo(fx - 62 * ct, oy + 60); c.quadraticCurveTo(fx - 62 * ct - 24, oy + 74, fx - 62 * ct - 40, oy + 52); c.lineTo(fx - 90, oy + 10); c.closePath(); c.fill();
      txt(c, "хяр", fx - 62 * ct - 30, oy + 20, { f: F(18, 800), c: "#f8fafc", a: "center" }); txt(c, "дугуй", fx + 60, oy - 60, { f: F(20, 800), c: "#f8fafc", a: "center" });
      const px = fx - 14 * ct, py = oy + 14; c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(px, py, 7, 0, TAU); c.fill();
      line(c, px - 130, py, px + 40, py, "#16a34a", 2, [6, 5]); line(c, fx + 30 * ct, oy - 30, fx - 90 * ct, oy + 90, "#16a34a", 3);
      txt(c, `α = ${+P.alpha}°`, px - 150, py + 34, { f: F(22, 800), c: "#16a34a" });
      const arr = (x1, y1, x2, y2, col) => { line(c, x1, y1, x2, y2, col, 6); const an = Math.atan2(y2 - y1, x2 - x1); c.fillStyle = col; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 18 * Math.cos(an - 0.4), y2 - 18 * Math.sin(an - 0.4)); c.lineTo(x2 - 18 * Math.cos(an + 0.4), y2 - 18 * Math.sin(an + 0.4)); c.closePath(); c.fill(); };
      const L1 = clamp(r.Qe * 1.6, 12, 150), L2 = clamp(r.Y * 3, 12, 150);
      arr(px, py - 18 - L1, px, py - 18, "#2563eb"); txt(c, `Q = ${nf(r.Qe, 1)} кН`, px + 10, py - 30 - L1 / 2, { f: F(22, 800), c: "#2563eb" });
      arr(px - 20 - L2, py + 70, px - 20, py + 70, "#dc2626"); txt(c, `Y = ${nf(r.Y, 1)} кН`, px - 20 - L2, py + 100, { f: F(22, 800), c: "#dc2626" });
      const x2 = 560; let y = 76; const kv = (a1, b1, col) => { txt(c, a1, x2, y, { f: F(21, 700), c: "#334155" }); txt(c, b1, W - 20, y, { f: F(22, 800), c: col || "#0f172a", a: "right" }); y += 33; };
      kv("h_тэнцвэр = 12.5v²/R", `${nf(r.heq, 0)} мм`); kv(r.dh >= 0 ? "Дутагдал Δh" : "Илүүдэл Δh", `${nf(Math.abs(r.dh), 0)} мм`);
      kv("a_нп = v²/R − g·h/s", `${nf(r.anp, 2)} м/с²`, r.anp > 0.7 || r.anp < -0.3 ? "#dc2626" : "#15803d");
      kv("Q гадна (мушгиралттай)", `${nf(r.Qe, 1)} кН`); kv("Y = H + μ·Q_дотор·f(ψ)", `${nf(r.Y, 1)} кН`);
      kv("Y/Q", nf(r.yq, 2), r.yq > r.lim ? "#dc2626" : "#0f172a"); kv("Надал (Y/Q)_lim", nf(r.lim, 2));
      kv("Нөөц K = lim/(Y/Q)", nf(r.K, 2), r.K < 1 ? "#dc2626" : r.K < 1.2 ? "#d97706" : "#15803d");
      txt(c, r.K < 1 ? "ХЯР АВИРНА — ЗАМААС ГАРАХ" : r.K < 1.2 ? "Нөөц хангалтгүй (K < 1.2)" : "Замаас гарах нөөц хангалттай", 20, Hh - 26, { f: F(24, 800), c: r.K < 1 ? "#dc2626" : r.K < 1.2 ? "#d97706" : "#15803d" });
    });
  }
  function row() {
    X.row([+P.v, +P.R, +P.h, Math.round(r.heq), Math.round(r.dh), +nf(r.anp, 2), +nf(r.yq, 2), +nf(r.lim, 2), +nf(r.K, 2), Math.round(r.treq), Math.round(r.tact), Math.round(r.ovr), +P.ovl, verdict().join(", ") || "аюулгүй"]);
  }
  function verdict() {
    const v = [];
    if (r.anp > 0.7) v.push("a_нп > 0.7"); if (r.anp < -0.3) v.push("илүүдэл их");
    if (r.K < 1.2) v.push(r.K < 1 ? "замаас гарна" : "K < 1.2");
    if (r.tact < r.treq) v.push("анхааруулга богино"); else if (r.tact > 2 * r.treq) v.push("анхааруулга хэт урт");
    if (r.prReq === 4) v.push("v > 140: гарамыг огтлолцолгүй болгох"); else if (r.pr < r.prReq) v.push("гарамын хамгаалалт сул");
    if (r.ovr > r.Lo) v.push("гүйлт > хамгаалах хэсэг");
    return v;
  }
  function summary() {
    let sc = 0; const ok = (b) => b ? "✓" : "✗";
    const c1 = r.anp <= 0.7 && r.anp >= -0.3, c2 = r.K >= 1.2, c3 = r.tact >= r.treq, c4 = r.tact <= 2 * r.treq, c5 = r.pr >= r.prReq && r.prReq < 4, c6 = r.ovr <= r.Lo, c7 = !!P.atp || r.vk <= 60;
    sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 5 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0) + (c7 ? 10 : 0); X.step(4);
    X.result(`<b>Аюулгүй байдлын дүгнэлт — ${sc}/100</b> (v = ${+P.v} км/ц, ${esc(carOf().n)})<br>` +
      `${ok(c1)} Муруй R = ${+P.R} м: h = ${+P.h} мм, h<sub>тэнц</sub> = ${nf(r.heq, 0)} мм, ${r.dh >= 0 ? "дутагдал" : "илүүдэл"} ${nf(Math.abs(r.dh), 0)} мм, a<sub>нп</sub> = ${nf(r.anp, 2)} м/с² (−0.3 … 0.7); v<sub>max</sub> = ${nf(r.vmax, 0)} км/ц.<br>` +
      `${ok(c2)} Надал: Y/Q = ${nf(r.yq, 2)}, (Y/Q)<sub>lim</sub> = ${nf(r.lim, 2)} (α = ${+P.alpha}°, μ = ${+P.mu}), K = ${nf(r.K, 2)} (≥ 1.2).<br>` +
      `${ok(c3 && c4)} Гарам: t<sub>шаард</sub> = ${nf(r.treq, 0)} с (цэвэрлэх ${nf(r.tcl, 0)} с + 10 с), бодит ${nf(r.tact, 0)} с = L/v; L<sub>шаард</sub> = ${nf(r.treq * r.v, 0)} м.<br>` +
      `${ok(c5)} Хамгаалалт: «${PROT[r.pr]}», шаардлага: ${r.prReq === 4 ? "огтлолцолгүй гарц (v > 140)" : "«" + PROT[r.prReq] + "» ба түүнээс дээш"}.<br>` +
      `${ok(c6)} SPAD: ${P.atp ? "ATP албадан тоормосолно (гүйлт ≈ 10 м)" : `машинч ${r.dr} м-ээс анзаарч, зогсох зам ${nf(r.sstop, 0)} м → гүйлт ${nf(r.ovr, 0)} м`}; хамгаалах хэсэг ${nf(r.Lo, 0)} м${r.vcp > 0 ? `, аюултай цэгт ${nf(r.vcp * 3.6, 0)} км/ц` : ""}. ${ok(c7)} ATP: ${P.atp ? "суурилуулсан" : "байхгүй"}.`);
    return sc;
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "anp") { X.chartCfg({ x: "Хурд v, км/ц", y: "a_нп, м/с²", type: "line", series: [{ n: "a_нп", c: "#2563eb" }], lines: [{ y: 0.7, n: "0.7", c: "#dc2626" }, { y: -0.3, n: "−0.3", c: "#f59e0b" }, { x: +P.v, n: "v", c: "#64748b" }], xr: [20, 160], yr: null });
      const pts = []; for (let v = 20; v <= 160; v += 5) pts.push([v, +calc(v).anp.toFixed(3)]); X.plotSet(0, pts); return; }
    if (cv === "cross") { X.chartCfg({ x: "Гарам", y: "Хугацаа, с", type: "line", series: [{ n: "с" }], lines: [], xr: null, yr: null });
      X.bars([["Цэвэрлэх t", +nf(r.tcl, 0), "#64748b"], ["Шаардлагатай", +nf(r.treq, 0), "#f59e0b"], ["Бодит L/v", +nf(r.tact, 0), r.tact >= r.treq ? "#16a34a" : "#dc2626"], ["Хаалт буух", +nf(r.tbar, 0), "#2563eb"]]); return; }
    if (cv === "ovl") { X.chartCfg({ x: "Хурд v, км/ц", y: "SPAD-ын гүйлт, м", type: "line", series: [{ n: "ATP-гүй", c: "#dc2626" }, { n: "ATP-тэй", c: "#16a34a" }], lines: [{ y: +P.ovl, n: "Хамгаалах хэсэг", c: "#2563eb" }], xr: [20, 160], yr: null });
      const a = [], b = []; const C = carOf(); for (let v = 20; v <= 160; v += 5) { const vs = v / 3.6, s = vs * (2 + C.tp) + vs * vs / (2 * C.b); a.push([v, Math.round(Math.max(0, s - 250))]); b.push([v, 10]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    X.chartCfg({ x: "Хурд v, км/ц", y: "Y/Q", type: "line", series: [{ n: "Y/Q (гадна дугуй)", c: "#2563eb" }], lines: [{ y: +r.lim.toFixed(3), n: "Надал", c: "#dc2626" }, { y: +(r.lim / 1.2).toFixed(3), n: "K = 1.2", c: "#f59e0b" }, { x: +P.v, n: "v", c: "#64748b" }], xr: [20, 160], yr: null });
    const pts = []; for (let v = 20; v <= 160; v += 5) pts.push([v, +calc(v).yq.toFixed(3)]); X.plotSet(0, pts);
  }
  const VIEWS = { curve: [[-3.6, 4.2, 5.2], [-3.6, 0.3, -0.4]], cross: [[5.2, 3.2, 6.6], [3.6, 0.2, 2.2]], ovl: [[-3.4, 3.4, 6.8], [-3.4, 0.2, 2.2]] };

  const g4 = gate(4);
  const I = {
    title: "Аюулгүй байдал: муруйн өндөрлөлт, Надалын шалгуур, гарамын анхааруулга, хамгаалах хэсэг",
    goal: "Осол, саатлын гурван сценарийг тоон шалгуураар шинжлэх: <b>(1)</b> муруйд хурд хэтрэх/хэт удаан явах үеийн өндөрлөлтийн <b>дутагдал, илүүдэл</b>, тэнцвэржээгүй хурдатгал a<sub>нп</sub>, хярын өнцөг ба үрэлтээс хамаарах <b>Надалын Y/Q</b> замаас гарах нөөц; <b>(2)</b> гарамын <b>анхааруулах хугацаа</b> ба мэдэгдэх хэсгийн урт, хамгаалалтын төрөл; <b>(3)</b> хориглосон дохио давах (SPAD) үеийн гүйлт ↔ <b>хамгаалах хэсэг</b>, ATP-ийн үүрэг. Бүх шалгуурыг хангасан хамгаалалтын хослол сонгох.",
    kit: ["Муруйн загвар (R, h — өндөрлөлтийг 3× томруулав)", "Вагоны төрөл: зорчигчийн, ачаатай хоппер, хоосон полувагон", "Дугуй–зам төмрийн огтлол (хярын өнцөг α, үрэлт μ)", "Гарам: АПС, автомат хагас хаалт, УЗП, мэдэгдэх хэсэг", "Гарах дохио, хамгаалах хэсэг, уулзварын аюултай цэг", "ATP (АЛСН + КЛУБ/САУТ төрлийн, сургалтын)"],
    theory: "<p><b>Өндөрлөлт:</b> 1520 мм-т (зам төмрийн тэнхлэг хоорондын зай s ≈ 1600 мм) тэнцвэрийн өндөрлөлт h<sub>тэнц</sub> = s·v²/(g·R) ≈ 12.5·v²/R (мм; v км/ц, R м). Дутагдал Δh = h<sub>тэнц</sub> − h &gt; 0 нь тэнцвэржээгүй хажуугийн хурдатгал a<sub>нп</sub> = v²/R − g·h/s үүсгэнэ; зорчигчийн тав тух, аюулгүй байдлаар a<sub>нп</sub> ≤ 0.7 м/с² ⇒ v<sub>max</sub> = √((h + 115)·R/12.5); удаан галт тэрэгт илүүдэл (a<sub>нп</sub> &lt; −0.3 м/с²) дотор зам төмрийг элэгдүүлж, гадна дугуйг ачааллаас чөлөөлнө. h ≤ 150 мм (сургалтын норм).</p>" +
      "<p><b>Надалын шалгуур</b> (дугуйн хяр авирах эхлэл): (Y/Q)<sub>lim</sub> = (tanα − μ)/(1 + μ·tanα), α — хярын өнцөг, μ — хяр–зам төмрийн үрэлт. Бэлдмэл-статик загвар (сургалтын): Q<sub>гадна, дотор</sub> = P ± 2P·a<sub>нп</sub>·H<sub>c</sub>/(g·s), замын мушгиралтаар гадна дугуй ΔQ%-иар нэмж буурна; Y = H + μ·Q<sub>дотор</sub>·f(ψ), H = 2P·a<sub>нп</sub>/g, ψ ≈ a/R + 0.0015 — довтлох өнцөг, f(ψ) = min(1, ψ/0.006) (хөндлөн гулсалтын ханалт). Нөөцийн коэффициент K = (Y/Q)<sub>lim</sub>/(Y/Q) ≥ 1.2 (сургалтын). Хоосон вагон, бага хурд, их өндөрлөлт, хуурай (μ их) зам төмөр, мушгиралт — хамгийн аюултай хослол.</p>" +
      "<p><b>Гарам:</b> анхааруулах хугацаа t = (l<sub>п</sub> + l<sub>м</sub> + l<sub>о</sub>)/v<sub>м</sub> + t<sub>г</sub> — l<sub>п</sub> гарамын урт (7.5 м + 4.1 м нэмэлт зам бүрд), l<sub>м</sub> автомашины урт, l<sub>о</sub> = 5 м зогсох шугамын зай, v<sub>м</sub> автомашины хурд, t<sub>г</sub> = 10 с баталгаат нөөц; хаалттай үед 8 с саатал + 10 с буулгалт (+4 с УЗП) дээр 10 с нөөц. Мэдэгдэх хэсэг L ≥ v<sub>max</sub>·t; хэт урт анхааруулга (&gt; 2t) жолооч нарыг тэвчээргүй болгож зөрчил нэмэгдүүлнэ. Хамгаалалт (сургалтын): v ≤ 60 — АПС, ≤ 120 — АШ, ≤ 140 — АШ + УЗП, &gt; 140 — огтлолцолгүй гарц.</p>" +
      "<p><b>Хамгаалах хэсэг:</b> ATP-гүй үед машинч дохиог d = 250 м-ээс анзаарч, 2 с хариу + t<sub>п</sub> тоормос бэлтгэх хугацааны дараа яаралтай тоормослоно: S = v(2 + t<sub>п</sub>) + v²/(2b); гүйлт = S − d. ATP (хурдны хяналтын муруй) нь албадан тоормослож гүйлтийг ≈ 10 м болгоно. Гүйлт ≤ хамгаалах хэсэг байх ёстой, эс бөгөөс уулзварын аюултай цэгт мөргөлдөөн. b, t<sub>п</sub> — вагоны төрлөөс (сургалтын).</p>",
    safety: "Муруйн хурдны хязгаарыг тэмдгээр зааж, өндөрлөлт, мушгиралт, царигийг замын хэмжилтийн вагоноор тогтмол хянана; хяр нимгэрсэн, эгц болсон дугуйтай вагоныг ашиглалтаас гаргана; гарамыг жижүүртэй эсвэл автомат хамгаалалттай болгож, хаалтын модыг өдөр бүр шалгана; гарамд автомашин гацвал «Зогс» дохиог шууд өгч, машинчтай радиогоор холбогдоно; SPAD бүрийг мөрдөн шалгаж, ATP-г унтраах нь зөвхөн тушаалаар, журналд бүртгэж; хамгаалах хэсгийг дохио шилжүүлэх, замын тохиргоо өөрчлөхөд дахин тооцно.",
    steps: ["Муруй: v, R-ээс h_тэнц, a_нп-г тооцож өндөрлөлт h-г сонго (v ≤ v_max)", "Надал: хярын өнцөг, үрэлт, мушгиралт, вагоны төрлийг өөрчилж Y/Q-ийн нөөцийг шалга, «Сценари»-гаар муруйгаар явуул", "Гарам: замын тоо, автомашин, мэдэгдэх хэсгийн урт, хамгаалалтыг сонгож сценари тоглуул", "SPAD: хамгаалах хэсэг, ATP-г тохируулж сценари тоглуул", "Хэмжилтийг бүртгэж аюулгүй байдлын нийт дүгнэлт гарга (≥ 85 оноо)"],
    params: [
      { k: "sc", n: "Сценари (камер, тоглуулах)", opts: [["curve", "Муруй: өндөрлөлт, Надал"], ["cross", "Гарам: анхааруулах хугацаа"], ["ovl", "Хориглосон дохио: хамгаалах хэсэг"]], v: "curve" },
      { k: "v", n: "Галт тэрэгний хурд v", u: "км/ц", min: 20, max: 160, step: 5, v: 90 },
      { k: "R", n: "Муруйн радиус R", u: "м", min: 250, max: 2000, step: 50, v: 600 },
      { k: "h", n: "Гадна зам төмрийн өндөрлөлт h", u: "мм", min: 0, max: 150, step: 5, v: 90 },
      { k: "car", n: "Вагон", opts: [["pas", "Зорчигчийн (15 т/тэнх., H_c 1.75 м)"], ["hop", "Ачаатай хоппер (23.5 т, 2.1 м)"], ["emp", "Хоосон полувагон (6 т, 1.45 м)"]], v: "pas" },
      { k: "alpha", n: "Хярын өнцөг α", u: "°", min: 55, max: 75, step: 1, v: 65 },
      { k: "mu", n: "Хяр–зам төмрийн үрэлт μ", min: 0.1, max: 0.6, step: 0.05, v: 0.3 },
      { k: "unl", n: "Мушгиралтаас гадна дугуйн ачаалал буурах ΔQ", u: "%", min: 0, max: 60, step: 5, v: 15 },
      { k: "xn", n: "Гарамаар дайрах замын тоо", min: 1, max: 3, step: 1, v: 1 },
      { k: "veh", n: "Тооцооны автомашин", opts: [["car", "Суудлын (6 м)"], ["bus", "Автобус (12 м)"], ["trk", "Чиргүүлтэй ачааны (24 м)"]], v: "trk" },
      { k: "vv", n: "Автомашины гарамаар өнгөрөх хурд", u: "км/ц", min: 5, max: 20, step: 1, v: 8 },
      { k: "Lapp", n: "Мэдэгдэх хэсгийн урт L", u: "м", min: 300, max: 2500, step: 50, v: 1000 },
      { k: "prot", n: "Гарамын хамгаалалт", opts: [[0, "Зөвхөн тэмдэг"], [1, "Автомат гэрлэн дохио (АПС)"], [2, "Автомат хагас хаалт (АШ)"], [3, "Хаалт + УЗП"]], v: 1 },
      { k: "ovl", n: "Хамгаалах хэсгийн урт", u: "м", min: 0, max: 400, step: 10, v: 100 },
      { k: "atp", n: "ATP (автомат хурдны хяналт, албадан тоормос)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["yq", "Y/Q ↔ хурд (Надал)"], ["anp", "a_нп ↔ хурд"], ["cross", "Гарамын хугацаа"], ["ovl", "SPAD-ын гүйлт ↔ хурд"]], v: "yq" },
    ],
    actions: [{ k: "run", n: "Сценари тоглуулах", icon: "play", pri: true }, { k: "heq", n: "h = h_тэнцвэр (≤ 150 мм)", icon: "zap" }, { k: "vmax", n: "v = v_max (a_нп = 0.7)", icon: "timer" }, { k: "rec", n: "Хэмжилтийг бүртгэх", icon: "rec" }, { k: "chk", n: "Аюулгүй байдлын дүгнэлт", icon: "check" }],
    chart: { x: "Хурд v, км/ц", y: "Y/Q", type: "line", series: [{ n: "Y/Q (гадна дугуй)" }] },
    cols: ["v, км/ц", "R, м", "h, мм", "h_тэнц, мм", "Δh, мм", "a_нп, м/с²", "Y/Q", "(Y/Q)_lim", "K", "t_шаард, с", "t_бодит, с", "SPAD гүйлт, м", "Хамгаалах, м", "Дүгнэлт"],
    view: { pos: [-0.5, 7.6, 9.4], target: [0, 0.2, 0] },
    reset() { r = calc(); scen = null; th = A0; secKey = ""; placeStatic(); setChart(); X.clearRows(); X.result(null); },
    onParam(k) {
      r = calc(); if (k !== "sc" && k !== "cv") scen = null; placeStatic(); setChart();
      if (k === "sc") { const vw = VIEWS[P.sc] || VIEWS.curve; X.view(vw[0], vw[1]); }
      if (k === "h" || k === "v" || k === "R") X.step(0); if (k === "alpha" || k === "mu" || k === "unl" || k === "car") X.step(1); if (k === "Lapp" || k === "prot" || k === "veh") X.step(2); if (k === "ovl" || k === "atp") X.step(3);
    },
    onAction(k) {
      if (k === "run") { const s = P.sc; placeStatic(); scen = { k: s === "cross" ? "cross" : s === "ovl" ? "ovl" : "curve", t: s === "cross" ? -3 : 0, n: (scN = (scN + 1) % 1e6) }; if (scen.k === "curve") th = A0; const vw = VIEWS[scen.k]; X.view(vw[0], vw[1]); X.step(scen.k === "curve" ? 1 : scen.k === "cross" ? 2 : 3); }
      else if (k === "heq") { const h = clamp(Math.round(r.heq / 5) * 5, 0, 150); X.setParam("h", h); r = calc(); placeStatic(); setChart(); X.note(`h = ${h} мм (h_тэнц = ${nf(r.heq, 0)} мм${r.heq > 150 ? " — 150 мм-ээр хязгаарлав, хурдыг бууруул" : ""})`); }
      else if (k === "vmax") { const v = clamp(Math.floor(r.vmax / 5) * 5, 20, 160); X.setParam("v", v); r = calc(); placeStatic(); setChart(); X.note(`v_max = √((${+P.h} + 115)·${+P.R}/12.5) = ${nf(r.vmax, 0)} км/ц → ${v} км/ц`); }
      else if (k === "rec") { row(); X.step(4); }
      else if (k === "chk") { row(); summary(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      drawCurveCar(dt); drawScen(dt);
      if (g4(dt)) drawSec();
      if (!scen || scen.k !== "ovl") redM.color.copy(cRed1);
    },
    read() {
      return [["h_тэнцвэр = 12.5v²/R", nf(r.heq, 0), "мм"], [r.dh >= 0 ? "Дутагдал Δh" : "Илүүдэл Δh", nf(Math.abs(r.dh), 0), "мм"], ["a_нп", nf(r.anp, 2), "м/с²"], ["v_max (a_нп ≤ 0.7)", nf(r.vmax, 0), "км/ц"],
        ["Y/Q ба (Y/Q)_lim", `${nf(r.yq, 2)} / ${nf(r.lim, 2)}`], ["Нөөц K", nf(r.K, 2)], ["Гарам t шаард / бодит", `${nf(r.treq, 0)} / ${nf(r.tact, 0)}`, "с"], ["SPAD гүйлт / хамгаалах", `${nf(r.ovr, 0)} / ${nf(r.Lo, 0)}`, "м"]];
    },
    busy: () => !!scen,
    // сценарийн явц (t, муруйд th) ба дугаар n — дагагч 1.2 с тутам эхнээс нь эхлүүлэхгүй, ижил тоглуулалтыг үргэлжлүүлнэ
    snap: () => ({ sc: scen ? scen.k : "", n: scen ? scen.n : 0, t: scen ? +scen.t.toFixed(3) : 0, th: +th.toFixed(4) }),
    load(s) {
      r = calc();
      const k = s && typeof s.sc === "string" && ["curve", "cross", "ovl"].includes(s.sc) ? s.sc : "", n = s ? clamp(+s.n | 0, 0, 1e6) : 0;
      if (k && scen && scen.k === k && scen.n === n) return; // ижил сценари явж байна — одоогийн явцаас үргэлжлүүлнэ
      placeStatic(); setChart(); scen = null;
      if (k) {
        const tt = s && Number.isFinite(+s.t) ? +s.t : k === "cross" ? -3 : 0;
        scen = { k, n, t: clamp(tt, k === "cross" ? -3 : 0, 2000) }; scN = n;
        if (k === "curve") th = clamp(s && Number.isFinite(+s.th) ? +s.th : A0, A0, A1);
      }
    },
    dispose() {},
  };
  return I;
};

/* ======================= econ — тээвэрлэлтийн өөрийн өртөг, тэнцэх цэг, хос зам/цахилгаанжуулалтын NPV, IRR ======================= */
M.econ = (X) => {
  const P = X.p, NY = 25;
  // сургалтын техникийн ба эдийн засгийн үзүүлэлт (₮)
  const KN = 0.73, QV = 94, QT = 24, AE = 0.9, TERM_L = 4, TERM_W = 14, CREW_P = 1.5, CREW_L = 250;
  const VU = { single: 32, double: 46 }, CAP = { single: 24, double: 120 };
  const EU = { ns: 1500, pl: 2.6, mh: { diesel: 210000, electric: 150000 }, nh: 2600, bh: 95000, dsl: 48, el: 120, ep: 350 };
  const FIX = { single: 150e6, double: 240e6, cat: 60e6 }, CPX = { dbl: 11e9, el: 4.5e9 };
  const ITEMS = [["Галт тэрэг-км", "#2563eb"], ["Брутто т-км", "#0891b2"], ["Зүтгүүр-цаг", "#7c3aed"], ["Вагон-цаг", "#db2777"], ["Бригад-цаг", "#f59e0b"], ["Түлш / цахилгаан", "#dc2626"], ["Тогтмол зардал", "#64748b"]];
  const NAME = (trk, trac) => `${trk === "double" ? "Хос зам" : "Нэг зам"} · ${trac === "electric" ? "цахилгаан" : "дизель"}`;

  function model(G, trk, trac, tar = +P.tar) {
    const L = +P.L, Q = +P.Q, el = trac === "electric";
    const cap = CAP[trk] * (el && trk === "single" ? 1.1 : 1), need = G * 1e6 / (Q * KN) / 365, u = need / cap, Gs = u > 1 ? G / u : G;
    const vu = VU[trk] * (el ? 1.12 : 1) * (1 - 0.35 * Math.min(1, u) ** 3);
    const Nl = Gs * 1e6 / (Q * KN), Ne = AE * Nl, Qe = Q / QV * QT, Nt = Nl + Ne, trh = L / vu, ncar = Q / QV;
    const NS = Nt * L, PL = (Nl * Q + Ne * Qe) * L, Mh = Nt * (trh + TERM_L), Nh = Nt * ncar * (trh + TERM_W / 2), Bh = Nt * (trh + CREW_P * Math.ceil(L / CREW_L));
    const fuel = el ? PL / 1e4 * EU.el * EU.ep : PL / 1e4 * EU.dsl * +P.fp, F = L * (FIX[trk] + (el ? FIX.cat : 0));
    const c = [NS * EU.ns, PL * EU.pl, Mh * EU.mh[trac], Nh * EU.nh, Bh * EU.bh, fuel, F];
    const E = c.reduce((a, b) => a + b, 0), ntk = Gs * 1e6 * L, rev = tar * ntk, cv = (E - F) / Math.max(1, ntk);
    const Gbe = tar > cv ? F / ((tar - cv) * L * 1e6) : Infinity, locoFleet = Mh / (8760 * 0.8), carFleet = Nh / (8760 * 0.9);
    return { G, Gs, u, vu, Nl, Ne, NS, PL, Mh, Nh, Bh, c, E, F, ntk, rev, prof: rev - E, OR: E / Math.max(1, rev), S: E / Math.max(1, ntk) * 10, cv, Gbe, need, cap,
      wLoco: PL / Math.max(1, locoFleet) / 365, wCar: ntk / Math.max(1, carFleet) / 365, fuelT: el ? 0 : PL / 1e4 * EU.dsl / 1000, kwh: el ? PL / 1e4 * EU.el : 0 };
  }
  // хөрөнгө оруулалт: суурь (нэг зам, дизель) ↔ төсөл (сонгосон); CAPEX 2 жилд 50/50, үр ашиг 2-р жилээс
  function invest(trk = P.trk, trac = P.trac) {
    const capex = +P.L * ((trk === "double" ? CPX.dbl : 0) + (trac === "electric" ? CPX.el : 0)), g = +P.gr / 100, cf = [];
    for (let y = 0; y <= NY; y++) {
      const G = +P.G * (1 + g) ** y; let v = y <= 1 ? -capex / 2 : 0;
      if (y >= 2 && capex > 0) { const b = model(G, "single", "diesel"), p = model(G, trk, trac); v += p.prof - b.prof; }
      cf.push(v);
    }
    const npvAt = (r) => cf.reduce((a, v, y) => a + v / (1 + r) ** y, 0), r = +P.rate / 100, npv = npvAt(r);
    let irr = NaN; if (capex > 0) { let lo = -0.5, hi = 1.0; if (npvAt(lo) * npvAt(hi) < 0) { for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (npvAt(lo) * npvAt(m) <= 0) hi = m; else lo = m; } irr = (lo + hi) / 2; } }
    let cum = 0, pb = NaN; for (let y = 0; y <= NY; y++) { cum += cf[y] / (1 + r) ** y; if (cum >= 0 && capex > 0 && y > 0 && !Number.isFinite(pb)) pb = y; }
    let uMax = 0; for (let y = 0; y <= 10; y++) uMax = Math.max(uMax, model(+P.G * (1 + g) ** y, trk, trac).u);
    return { capex, cf, npv, irr, pb, npvAt, uMax };
  }
  const bn = (v) => v / 1e9;
  let m = model(+P.G, P.trk, P.trac), inv = invest(), cmpDone = false, best = null;

  /* ---- 3D: шугам (1–2 зам, контактын сүлжээ), галт тэрэг, зардлын багана, самбар ---- */
  X.add(X.box(16, 0.03, 2.2, "#c8b98f", { r: 1 }), 0, 0, -2.25);
  const ZT1 = -1.95, ZT2 = -2.55;
  trackMesh(X, [[[-8, 0.03, ZT1], [8, 0.03, ZT1]]]);
  const t2 = trackMesh(X, [[[-8, 0.03, ZT2], [8, 0.03, ZT2]]]); X.tag(t2.bm, "Хоёр дахь зам (хос замын хувилбар)");
  const NM = 15, mastIM = imesh(X, boxG(1, 1, 1), own(X, "#9ca3af", { m: 0.6, r: 0.4 }), NM * 2), armIM = imesh(X, boxG(1, 1, 1), own(X, "#9ca3af", { m: 0.6, r: 0.4 }), NM * 2);
  const wires = [ZT1, ZT2].map((z) => { const w = X.box(16, 0.008, 0.008, "#78350f", { m: 0.7 }); X.add(w, 0, 0.66, z); return w; });
  X.tag(mastIM, "Контактын сүлжээний тулгуур (25 кВ, 50 Гц — сургалтын)"); X.tag(wires[0], "Контактын утас");
  const NCE = 24, car = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.55, m: 0.15 }), NCE, null, "#44403c"); X.tag(car, "Ачааны галт тэрэг (брутто жин Q)");
  const panto = X.box(0.18, 0.06, 0.06, "#111827"); X.g.add(panto); X.tag(panto, "Токоприёмник (пантограф)");
  const NB = ITEMS.length + 1, bar = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.45, m: 0.1 }), NB, null, "#64748b");
  X.tag(bar, "Зардлын бүтэц: багана бүр — зардлын хэмжигч × нэгж үнэ (жилийн, тэрбум ₮); ногоон — орлого");
  const BX = (i) => -6.1 + i * 1.0, BZ = 1.2;
  X.add(X.box(9.4, 0.04, 1.3, "#e2e8f0", { r: 0.9 }), -2.1, 0, BZ);
  const bcol = ITEMS.map((it) => X.col(it[1])).concat([X.col("#16a34a")]);
  for (let i = 0; i < NB; i++) bar.setColorAt(i, bcol[i]);
  const bpos = [], blab = Array.from({ length: NB }, (_, i) => X.label("", (bpos[i] = [BX(i), 0.3, BZ])));
  for (let i = 0; i < NB; i++) { const tl = X.text(i < ITEMS.length ? ITEMS[i][0] : "Орлого", { w: 0.96, size: 44, color: "#0f172a", bg: "#f8fafc" }); tl.rotation.x = -Math.PI / 2; X.add(tl, BX(i), 0.05, BZ + 0.58); tl.rotation.x = -Math.PI / 2; }
  const hb = new Float32Array(NB), ht = new Float32Array(NB);
  const scr = stand(X, 4.0, 2.5, 0.25, { px: 1024, bg: "#0b1220" }); X.add(scr.g, 4.5, 0, 0.6, -0.22); X.tag(scr.scr.mesh, "Эдийн засгийн үзүүлэлтийн самбар");
  X.label("Одоо байгаа шугам (сайжруулах хувилбар)", [-4.8, 0.9, -3.0]);
  let tx = 0, dirtyS = true;

  function place() {
    const el = P.trac === "electric", dbl = P.trk === "double";
    t2.rm.visible = t2.bm.visible = dbl; wires[0].visible = el; wires[1].visible = el && dbl; panto.visible = el;
    for (let i = 0; i < NM; i++) { const x = -7.5 + i * (15 / (NM - 1));
      if (el) { put(mastIM, i, x, 0, ZT1 + 0.32, 0.04, 0.72, 0.04); put(armIM, i, x, 0.68, ZT1 + 0.16, 0.025, 0.02, 0.34); } else { hide(mastIM, i); hide(armIM, i); }
      if (el && dbl) { put(mastIM, NM + i, x, 0, ZT2 - 0.32, 0.04, 0.72, 0.04); put(armIM, NM + i, x, 0.68, ZT2 - 0.16, 0.025, 0.02, 0.34); } else { hide(mastIM, NM + i); hide(armIM, NM + i); } }
    U(mastIM); U(armIM);
    const mx = Math.max(m.rev, m.E * 0.5, 1); for (let i = 0; i < ITEMS.length; i++) ht[i] = 2.6 * m.c[i] / mx; ht[NB - 1] = 2.6 * m.rev / mx;
    for (let i = 0; i < NB; i++) { const v = i < ITEMS.length ? m.c[i] : m.rev; blab[i].set(`${nf(bn(v), v < 1e10 ? 1 : 0)}${i < ITEMS.length ? ` · ${nf(100 * v / m.E, 0)}%` : " тэрбум ₮"}`); }
    dirtyS = true;
  }
  const cLocD = X.col("#15803d"), cLocE = X.col("#b91c1c"), cW = X.col("#57534e"), cWe = X.col("#a8a29e");
  function drawTrain(dt) {
    tx += dt * (P.trac === "electric" ? 1.0 : 0.85); if (tx > 26) tx = 0; let n = 0;
    const lanes = P.trk === "double" ? 2 : 1;
    for (let ln = 0; ln < lanes; ln++) {
      const dirx = ln ? -1 : 1, xf = ln ? 8 + 6 - tx : -14 + tx, z = ln ? ZT2 : ZT1;
      for (let c = 0; c < 12 && n < NCE; c++, n++) {
        const len = c ? 0.42 : 0.6, xc = xf - dirx * (c ? 0.62 + (c - 1) * 0.46 + 0.21 : 0.3);
        if (xc < -8.1 || xc > 8.1) { hide(car, n); continue; }
        put(car, n, xc, 0.07, z, len, c ? 0.15 : 0.19, 0.17); car.setColorAt(n, c ? (ln ? cWe : cW) : (P.trac === "electric" ? cLocE : cLocD));
        if (!c && !ln) { panto.position.set(xc, 0.27, z); }
      }
    }
    for (; n < NCE; n++) hide(car, n); U(car);
    for (let i = 0; i < NB; i++) { hb[i] += (ht[i] - hb[i]) * Math.min(1, dt * 4); put(bar, i, BX(i), 0.04, BZ, 0.62, Math.max(0.005, hb[i]), 0.62); bpos[i][1] = 0.12 + hb[i]; }
    U(bar);
  }
  function drawScreen() {
    if (!dirtyS) return; dirtyS = false;
    scr.scr.set((c, W, Hh) => {
      txt(c, NAME(P.trk, P.trac), 24, 36, { f: F(32, 800), c: "#93c5fd" }); txt(c, `L = ${+P.L} км · G = ${nf(+P.G, 1)} сая т`, W - 24, 36, { f: F(22, 700), c: "#fde68a", a: "right" });
      let y = 92; const kv = (a, b, col) => { txt(c, a, 24, y, { f: F(24, 700), c: "#cbd5e1" }); txt(c, b, W - 24, y, { f: F(26, 800), c: col || "#f8fafc", a: "right" }); y += 40; };
      kv("Өөрийн өртөг", `${nf(m.S, 0)} ₮/10 т·км`); kv("Үйл ажиллагааны харьцаа OR", `${nf(m.OR * 100, 1)} %`, m.OR > 1 ? "#f87171" : m.OR > 0.85 ? "#fbbf24" : "#4ade80");
      kv("Тэнцэх ачаа эргэлт", Number.isFinite(m.Gbe) ? `${nf(m.Gbe, 1)} сая т/жил` : "∞ (тариф < хувьсах өртөг)");
      kv("Нэвтрүүлэх чадварын ачаалал u", `${nf(m.u * 100, 0)} %${m.u > 1 ? " — ХҮРЭЛЦЭХГҮЙ" : ""}`, m.u > 1 ? "#f87171" : m.u > 0.85 ? "#fbbf24" : "#4ade80");
      kv("Ашиг (1-р жил)", `${nf(bn(m.prof), 1)} тэрбум ₮`, m.prof < 0 ? "#f87171" : "#4ade80");
      if (inv.capex > 0) { kv("CAPEX", `${nf(bn(inv.capex), 0)} тэрбум ₮`); kv(`NPV (r = ${+P.rate}%)`, `${nf(bn(inv.npv), 0)} тэрбум ₮`, inv.npv < 0 ? "#f87171" : "#4ade80"); kv("IRR · хорогдуулсан нөхөх", `${Number.isFinite(inv.irr) ? nf(inv.irr * 100, 1) + " %" : "—"} · ${Number.isFinite(inv.pb) ? inv.pb + " жил" : "> 25 жил"}`); }
      else kv("Хөрөнгө оруулалт", "суурь хувилбар — сайжруулалт сонго", "#fbbf24");
    });
  }
  function recalc() { m = model(+P.G, P.trk, P.trac); inv = invest(); place(); setChart(); }
  function rowFor(trk, trac) { const mm = model(+P.G, trk, trac), ii = invest(trk, trac);
    X.row([NAME(trk, trac), +nf(+P.G, 1), +P.Q, +nf(mm.u, 2), Math.round(mm.S), +nf(mm.OR * 100, 1), Number.isFinite(mm.Gbe) ? +nf(mm.Gbe, 1) : "∞", Math.round(bn(ii.capex)), ii.capex > 0 ? Math.round(bn(ii.npv)) : 0, Number.isFinite(ii.irr) ? +nf(ii.irr * 100, 1) : "—"]); return { mm, ii }; }
  function compare() {
    X.clearRows(); let b = null;
    for (const trk of ["single", "double"]) for (const trac of ["diesel", "electric"]) { const { ii } = rowFor(trk, trac); const v = ii.capex > 0 ? ii.npv : 0; if (!b || v > b.v) b = { trk, trac, v }; }
    best = b; cmpDone = true; X.step(3);
    X.note(`Хамгийн их NPV: ${NAME(b.trk, b.trac)} (${nf(bn(b.v), 0)} тэрбум ₮)`);
  }
  function summary() {
    if (!cmpDone) compare();
    const chosen = best && best.trk === P.trk && best.trac === P.trac, big = m.c.indexOf(Math.max(...m.c));
    const sc = 40 * (cmpDone ? 1 : 0) + (chosen ? 20 : 0) + (m.OR <= 0.85 ? 20 : m.OR <= 1 ? 10 : 0) + (inv.uMax <= 0.85 ? 20 : inv.uMax <= 1 ? 10 : 0); X.step(4);
    X.result(`<b>Эдийн засгийн дүгнэлт — ${sc}/100</b> (${esc(NAME(P.trk, P.trac))}, G = ${nf(+P.G, 1)} сая т/жил, тариф ${+P.tar} ₮/т·км)<br>` +
      `Өөрийн өртөг <b>${nf(m.S, 0)} ₮/10 т·км</b>; хамгийн том зардал — «${ITEMS[big][0]}» (${nf(100 * m.c[big] / m.E, 0)}%); тогтмол зардлын хувь ${nf(100 * m.F / m.E, 0)}%. OR = ${nf(m.OR * 100, 1)}% ${m.OR <= 0.85 ? "✓" : "✗ (> 85%)"}. ` +
      `Тэнцэх ачаа эргэлт ${Number.isFinite(m.Gbe) ? nf(m.Gbe, 1) + " сая т/жил" : "∞"}. Нэвтрүүлэх чадварын ачаалал 10 жилд хамгийн ихдээ ${nf(inv.uMax * 100, 0)}% ${inv.uMax <= 0.85 ? "✓" : "✗"}.<br>` +
      `Хувилбарын харьцуулалт: хамгийн их NPV — <b>${esc(NAME(best.trk, best.trac))}</b> ${chosen ? "✓ сонгосон" : "✗ (сонгосон хувилбар өөр)"}. ${inv.capex > 0 ? `Сонгосон: CAPEX ${nf(bn(inv.capex), 0)}, NPV ${nf(bn(inv.npv), 0)} тэрбум ₮, IRR ${Number.isFinite(inv.irr) ? nf(inv.irr * 100, 1) + "%" : "—"}.` : "Суурь хувилбар (хөрөнгө оруулалтгүй)."}`);
    return sc;
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "be") { X.chartCfg({ x: "Ачаа эргэлт G, сая т/жил", y: "Тэрбум ₮/жил", type: "line", series: [{ n: "Орлого", c: "#16a34a" }, { n: "Зардал", c: "#dc2626" }], lines: Number.isFinite(m.Gbe) ? [{ x: +m.Gbe.toFixed(2), n: "Тэнцэх цэг", c: "#7c3aed" }, { x: +P.G, n: "G", c: "#64748b" }] : [{ x: +P.G, n: "G", c: "#64748b" }], xr: [0, 45], yr: null });
      const a = [], b = []; for (let G = 0.5; G <= 45; G += 1.5) { const mm = model(G, P.trk, P.trac); a.push([G, +bn(mm.rev).toFixed(1)]); b.push([G, +bn(mm.E).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    if (cv === "npv") { X.chartCfg({ x: "Жил", y: "Хуримтлагдсан DCF, тэрбум ₮", type: "line", series: [{ n: "Хорогдуулсан", c: "#2563eb" }, { n: "Хорогдуулаагүй", c: "#94a3b8" }], lines: [{ y: 0, n: "0", c: "#64748b" }], xr: [0, NY], yr: null });
      const a = [], b = []; let c1 = 0, c2 = 0; const r = +P.rate / 100; inv.cf.forEach((v, y) => { c1 += v / (1 + r) ** y; c2 += v; a.push([y, +bn(c1).toFixed(1)]); b.push([y, +bn(c2).toFixed(1)]); }); X.plotSet(0, a); X.plotSet(1, b); return; }
    if (cv === "rate") { X.chartCfg({ x: "Хорогдуулгын хувь r, %", y: "NPV, тэрбум ₮", type: "line", series: [{ n: "NPV(r)", c: "#7c3aed" }], lines: [{ y: 0, n: "0", c: "#64748b" }].concat(Number.isFinite(inv.irr) ? [{ x: +(inv.irr * 100).toFixed(2), n: "IRR", c: "#dc2626" }] : []), xr: [0, 20], yr: null });
      const a = []; for (let r = 0; r <= 20; r += 1) a.push([r, +bn(inv.npvAt(r / 100)).toFixed(1)]); X.plotSet(0, a); return; }
    X.chartCfg({ x: "Зардлын зүйл", y: "Тэрбум ₮/жил", type: "line", series: [{ n: "тэрбум ₮" }], lines: [], xr: null, yr: null });
    X.bars(ITEMS.map((it, i) => [it[0], +bn(m.c[i]).toFixed(1), it[1]]).concat([["Орлого", +bn(m.rev).toFixed(1), "#16a34a"]]));
  }

  const g2 = gate(2);
  const I = {
    title: "Тээвэрлэлтийн өөрийн өртөг, тэнцэх цэг, хос зам ба цахилгаанжуулалтын үр ашиг",
    goal: "Одоо ашиглаж буй нэг замт, дизель зүтгэлттэй ачааны шугамын <b>тээвэрлэлтийн өөрийн өртгийг зардлын хэмжигчийн аргаар</b> (галт тэрэг-км, брутто т-км, зүтгүүр-цаг, вагон-цаг, бригад-цаг × нэгж үнэ + тогтмол) тооцож бүтцийг шинжлэх; тариф ба <b>тэнцэх ачаа эргэлт</b>, <b>үйл ажиллагааны харьцаа (OR)</b>, нэвтрүүлэх чадварын ачааллыг тодорхойлох; ачаа эргэлтийн өсөлттэй үед <b>хос зам, цахилгаанжуулалтын</b> хөрөнгө оруулалтыг NPV, IRR, нөхөх хугацаагаар үнэлж зөвлөмж гаргах.",
    kit: ["Шугамын загвар: 1520 мм, нэг/хос зам, дизель/цахилгаан (25 кВ)", "Зардлын хэмжигчийн нэгж үнийн хүснэгт (сургалтын ₮)", "Түлш 48 кг/10⁴ т·км брутто, цахилгаан 120 кВт·ц/10⁴ т·км (сургалтын норм)", "Нэвтрүүлэх чадвар: нэг зам 24, хос зам 120 хос/хоног (сургалтын)", "Хөрөнгө оруулалт: хоёр дахь зам 11, цахилгаанжуулалт 4.5 тэрбум ₮/км (сургалтын)", "Мөнгөн урсгалын 25 жилийн загвар"],
    theory: "<p><b>Зардлын хэмжигчийн арга:</b> E = Σ e<sub>i</sub>·M<sub>i</sub> + F. Ачаатай галт тэрэгний тоо N<sub>ач</sub> = G/(Q·k<sub>н</sub>) (k<sub>н</sub> = 0.73 — нетто/брутто), хоосон буцах N<sub>хоос</sub> = α·N<sub>ач</sub> (α = 0.9), хоосон бүрэлдэхүүний брутто Q<sub>хоос</sub> = Q·q<sub>т</sub>/q<sub>бр</sub>. Хэмжигч: ΣNS = (N<sub>ач</sub> + N<sub>хоос</sub>)·L галт тэрэг-км; ΣPl<sub>бр</sub> = (N<sub>ач</sub>Q + N<sub>хоос</sub>Q<sub>хоос</sub>)·L; зүтгүүр-цаг ΣMh = N·(L/v<sub>уч</sub> + t<sub>терм</sub>); вагон-цаг ΣNh = N·m·(L/v<sub>уч</sub> + t<sub>ачилт</sub>/2); бригад-цаг ΣBh = N·(L/v<sub>уч</sub> + 1.5·⌈L/250⌉). Түлш, цахилгааныг зөвхөн хувийн зарцуулалтын норм × үнээр авна (аяллын энергийн балансыг энд тооцохгүй).</p>" +
      "<p><b>Өөрийн өртөг</b> S = E/ΣPl<sub>нетто</sub>·10 (₮/10 т·км); <b>OR</b> = E/орлого (≤ 85% — эрүүл); хувьсах өртөг c<sub>v</sub> = (E − F)/ΣPl<sub>нетто</sub>; <b>тэнцэх ачаа эргэлт</b> G* = F/((d − c<sub>v</sub>)·L), d — тариф (₮/т·км). Ачаалал u = шаардлагатай хос/хоног ÷ нэвтрүүлэх чадвар; u → 1 үед хэсгийн хурд буурч (v<sub>уч</sub>·(1 − 0.35u³), сургалтын), u &gt; 1 үед эрэлтийн зарим нь тээвэрлэгдэхгүй (алдагдсан орлого).</p>" +
      "<p><b>Хөрөнгө оруулалт:</b> суурь (нэг зам, дизель) ба төслийн хувилбарын өсөлттэй ачаа эргэлт дээрх ашгийн зөрүү — нэмэлт мөнгөн урсгал; CAPEX 0, 1-р жилд тэнцүү, үр ашиг 2-р жилээс. NPV = Σ CF<sub>t</sub>/(1 + r)<sup>t</sup>, IRR: NPV(IRR) = 0 (хуваах аргаар), хорогдуулсан нөхөх хугацаа. Цахилгаанжуулалт эрчим хүчний зардлыг ~4 дахин бууруулж хурдыг нэмэх боловч тогтмол зардал (контактын сүлжээ, дэд станц) нэмэгдэнэ; хос зам нэвтрүүлэх чадварын хомсдол үүсэх үед л үр ашигтай. Бүх тоо — сургалтын.</p>",
    safety: "Эдийн засгийн тооцоонд аюулгүй байдлын зардлыг (замын засвар, дохиолол, бригадын амралтын горим) «хэмнэлтийн» хувьсагч болгохгүй; бригадын ажлын цагийг хуулийн хязгаараас (ээлж ≤ 12 ц) хэтрүүлэхгүй; цахилгаанжуулсан шугамд контактын сүлжээний хүчдэлийн (25 кВ) аюулгүйн бүс, ачилт буулгалтын хязгаарлалтыг тооцно; хос замын барилгын үед хөдөлгөөнийг «цонх»-оор хааж, ажилчдыг хамгаалах дохиологчтой ажиллуулна.",
    steps: ["Одоогийн хувилбарын (нэг зам, дизель) зардлын бүтцийг үзэж хамгийн том хэмжигчийг тодорхойл", "Тариф ба G-г өөрчилж өөрийн өртөг, OR, тэнцэх ачаа эргэлтийг тооцоол", "Өсөлтийн хурдыг тохируулж нэвтрүүлэх чадварын ачаалал хэзээ 85%-иас давахыг үз", "Цахилгаанжуулалт, хос замын хувилбарыг сонгож NPV, IRR-ийг тооцоол", "4 хувилбарыг харьцуулж хамгийн их NPV-тэйг сонгоод дүгнэ"],
    params: [
      { k: "G", n: "Ачаа эргэлт (эрэлт) G", u: "сая т/жил", min: 2, max: 40, step: 0.5, v: 15 },
      { k: "L", n: "Шугамын урт L", u: "км", min: 200, max: 1100, step: 10, v: 650 },
      { k: "Q", n: "Галт тэрэгний брутто жин Q", u: "т", min: 3000, max: 7000, step: 100, v: 5600 },
      { k: "trac", n: "Зүтгэлт", opts: [["diesel", "Дизель (2ТЭ116 төрлийн)"], ["electric", "Цахилгаан 25 кВ"]], v: "diesel" },
      { k: "trk", n: "Замын тоо", opts: [["single", "Нэг зам"], ["double", "Хос зам"]], v: "single" },
      { k: "tar", n: "Тариф d", u: "₮/т·км", min: 30, max: 150, step: 1, v: 75 },
      { k: "gr", n: "Ачаа эргэлтийн өсөлт g", u: "%/жил", min: 0, max: 10, step: 0.5, v: 5 },
      { k: "rate", n: "Хорогдуулгын хувь r", u: "%", min: 4, max: 16, step: 0.5, v: 10 },
      { k: "fp", n: "Дизель түлшний үнэ", u: "₮/кг", min: 2000, max: 6000, step: 100, v: 3600 },
      { k: "cv", n: "График", opts: [["cost", "Зардлын бүтэц"], ["be", "Тэнцэх цэг: орлого ↔ зардал"], ["npv", "Хуримтлагдсан DCF"], ["rate", "NPV ↔ r (IRR)"]], v: "cost" },
    ],
    actions: [{ k: "calc", n: "Тооцоог хүснэгтэд бүртгэх", icon: "rec" }, { k: "cmp", n: "4 хувилбарыг харьцуулах", icon: "board", pri: true }, { k: "be", n: "Тэнцэх цэгийг харуулах", icon: "zap" }, { k: "chk", n: "Дүгнэлт, зөвлөмж", icon: "check" }],
    chart: { x: "Зардлын зүйл", y: "Тэрбум ₮/жил", type: "line", series: [{ n: "тэрбум ₮" }] },
    cols: ["Хувилбар", "G, сая т", "Q, т", "u (ачаалал)", "Өөрийн өртөг, ₮/10 т·км", "OR, %", "Тэнцэх G, сая т", "CAPEX, тэрбум ₮", "NPV, тэрбум ₮", "IRR, %"],
    view: { pos: [0, 7.6, 13.6], target: [0, 0.6, -0.4] },
    reset() { cmpDone = false; best = null; recalc(); X.clearRows(); X.result(null); X.step(0); },
    onParam(k) { recalc(); if (k === "tar" || k === "G") X.step(1); if (k === "gr") X.step(2); if (k === "trk" || k === "trac") X.step(3); if (k !== "cv") cmpDone = cmpDone && !["G", "L", "Q", "gr", "rate", "fp", "tar"].includes(k); },
    onAction(k) {
      if (k === "calc") { rowFor(P.trk, P.trac); X.step(1); }
      else if (k === "cmp") { compare(); }
      else if (k === "be") { X.setParam("cv", "be"); setChart(); X.step(1); X.note(Number.isFinite(m.Gbe) ? `Тэнцэх цэг G* = ${nf(m.Gbe, 1)} сая т/жил (тариф ${+P.tar} ₮/т·км, хувьсах өртөг ${nf(m.cv, 1)} ₮/т·км)` : "Тариф хувьсах өртгөөс бага — тэнцэх цэг байхгүй", !Number.isFinite(m.Gbe)); }
      else if (k === "chk") summary();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); drawTrain(dt); if (g2(dt)) drawScreen(); },
    read() {
      return [["Өөрийн өртөг", nf(m.S, 0), "₮/10 т·км"], ["OR", nf(m.OR * 100, 1), "%"], ["Тэнцэх G*", Number.isFinite(m.Gbe) ? nf(m.Gbe, 1) : "∞", "сая т/жил"], ["Ачаалал u", nf(m.u * 100, 0), "%"],
        ["Ачаатай галт тэрэг", nf(m.Nl / 365, 1), "/хоног"], ["Зүтгүүрийн бүтээмж", grp(m.wLoco / 1000), "мянган т·км брутто/хоног"], ["Вагоны бүтээмж", grp(m.wCar), "т·км нетто/хоног"],
        ["NPV / IRR", inv.capex > 0 ? `${nf(bn(inv.npv), 0)} тэрбум ₮ / ${Number.isFinite(inv.irr) ? nf(inv.irr * 100, 1) + "%" : "—"}` : "суурь хувилбар"]];
    },
    busy: () => false,
    snap: () => ({ cmp: cmpDone }),
    load(s) { recalc(); if (s && s.cmp === true && !cmpDone) { cmpDone = true; let b = null; for (const trk of ["single", "double"]) for (const trac of ["diesel", "electric"]) { const ii = invest(trk, trac), v = ii.capex > 0 ? ii.npv : 0; if (!b || v > b.v) b = { trk, trac, v }; } best = b; } },
    dispose() {},
  };
  return I;
};

/* ======================= risk — уулзварын тоон эрсдэл: үйл явдлын мод, F–N, ALARP, THR → SIL, Монте-Карло ======================= */
M.risk = (X) => {
  const P = X.p, low = LOW(), NMC = low ? 4000 : 10000, TAU_H = 720, VPF = 6e9, GDF = 3, CREWS = 40, ONB = 400, TRIPS = 500, PPAS = 0.3;
  const NFWI = [[0.1, 1.2], [1.5, 12]]; // [ачаа, зорчигч][бага, өндөр хурд] — FWI (1 үхэл = 10 хүнд = 200 хөнгөн гэмтэл)
  const PCD = [0.05, 0.5]; // бригадын үхэх магадлал (бага, өндөр хурд)
  const MEAS = [["atp", "ATP (албадан тоормос)", 1.4e9], ["ovl", "Хамгаалах хэсэг / хажуугийн хамгаалалт", 0.6e9], ["crm", "Бригадын сургалт (CRM)", 0.15e9], ["spd", "Уулзварт 40 км/ц хязгаар", 0.5e9]];
  const pc = () => clamp(+P.trn / 24 * 2.5 / 60, 0, 1);
  // аюулын бүртгэл: f₀ — эхлэх үйл явдлын давтамж (1/жил), зангилаа: pf — «бүтэлгүйтэх» (осол руу үргэлжлэх) магадлал
  function hazards(o) {
    const trn = +P.trn, atp = o.atp, ovl = o.ovl, crm = o.crm, spd = o.spd, phs = spd ? 0.05 : 0.35;
    return [
      { k: "spad", n: "H1 Хориглосон дохиог давах (SPAD) → хажуугийн мөргөлдөөн", f0: trn * 365 * 0.3 * 10 ** +P.psp * (crm ? 0.5 : 1), phs,
        nodes: [{ n: "ATP зогсоох", pf: atp ? 10 ** +P.pfd : 1, s: "ATP зогсоов" }, { n: "Хамгаалах хэсэгт багтах", pf: ovl ? 0.08 : 0.6, s: "Хамгаалах хэсэгт зогсов" }, { n: "Зөрчилтэй галт тэрэг", pf: pc(), s: "Уулзвар чөлөөтэй (ноцтой бус)", inv: true }] },
      { k: "route", n: "H2 Дайсагнагч маршрут бэлтгэх (жижүүрийн алдаа)", f0: trn * 365 * 1e-3 * (crm ? 0.5 : 1), phs,
        nodes: [{ n: "Төвлөрсөн түгжээ (МПЦ) хаах", pf: 1e-4, s: "Түгжээ татгалзав" }, { n: "Машинч харж зогсох", pf: 0.5, s: "Машинч зогсов" }, { n: "Зөрчилтэй галт тэрэг", pf: 0.5, s: "Мөргөлдөөнгүй", inv: true }] },
      { k: "derail", n: "H3 Сумын хэсэгт замаас гарч хөрш замын габаритыг хаах", f0: trn * 365 * 2e-6 * (spd ? 0.5 : 1), phs,
        nodes: [{ n: "Хөрш замын габаритад орох", pf: 0.3, s: "Габаритад ороогүй", inv: true }, { n: "Хажуугийн хамгаалалт", pf: ovl ? 0.3 : 1, s: "Хамгаалалт саатуулав" }, { n: "Ойртож буй галт тэрэг зогсож чадахгүй", pf: 0.25, s: "Зогсож амжив", inv: true }] },
    ];
  }
  const opts = () => ({ atp: !!P.atp, ovl: !!P.ovl, crm: !!P.crm, spd: !!P.spd });
  // үр дагавар: зангилаа бүрийн амжилт (N = 0) + 4 эцсийн (ачаа/зорчигч × бага/өндөр хурд)
  function outcomes(h) {
    const out = []; let f = h.f0;
    h.nodes.forEach((nd, j) => { out.push({ path: j, ok: true, f: f * (1 - nd.pf), N: 0, n: nd.s, pas: 0, hs: 0 }); f *= nd.pf; });
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const pa = a ? PPAS : 1 - PPAS, pb = b ? h.phs : 1 - h.phs; out.push({ path: h.nodes.length, ok: false, f: f * pa * pb, N: NFWI[a][b], n: `${a ? "Зорчигчийн" : "Ачааны"} галт тэрэг, ${b ? "өндөр" : "бага"} хурд`, pas: a, hs: b }); }
    return out;
  }
  function assess(o = opts()) {
    const H = hazards(o); let pll = 0, irw = 0, irp = 0; const per = [], pts = [];
    const ptr = +P.trn * PPAS * 365;
    for (const h of H) {
      const out = outcomes(h); let ph = 0, fc = 0;
      for (const q of out) { if (q.ok) continue; ph += q.f * q.N; fc += q.f; pts.push([q.N, q.f]); irw += q.f * PCD[q.hs] * 2 / CREWS; if (q.pas) irp += q.f * (q.N / ONB) * TRIPS / Math.max(1, ptr); }
      pll += ph; per.push({ h, out, pll: ph, fc });
    }
    return { H, per, pll, irw, irp, pts };
  }
  const FN = (pts, N) => { let s = 0; for (const [n, f] of pts) if (n >= N - 1e-12) s += f; return s; };
  const FU = (N) => 1e-2 / N, FL = (N) => 1e-4 / N;
  function fnRegion(pts) { let worst = 0; for (const N of [0.1, 1.2, 1.5, 12]) { const F = FN(pts, N); if (F > FU(N)) worst = 2; else if (F > FL(N) && worst < 1) worst = 1; } return worst; }
  const REG = ["Өргөн хүлээн зөвшөөрөгдөх", "ALARP бүс", "Тэвчихийн аргагүй"];
  const silOf = (thr) => thr < 1e-9 ? "SIL4+ (архитектур өөрчил)" : thr < 1e-8 ? "SIL4" : thr < 1e-7 ? "SIL3" : thr < 1e-6 ? "SIL2" : thr < 1e-5 ? "SIL1" : "SIL шаардлагагүй";
  const silN = (thr) => thr < 1e-8 ? 4 : thr < 1e-7 ? 3 : thr < 1e-6 ? 2 : thr < 1e-5 ? 1 : 0;
  function thr() {
    const o = opts(), h = hazards(Object.assign({}, o, { atp: false }))[0], out = outcomes(h); let W = 0; for (const q of out) if (!q.ok) W += q.f * q.N;
    const TF = 10 ** +P.tgt, req = 0.5 * TF / Math.max(1e-30, W * TAU_H), ach = 2 * 10 ** +P.pfd / TAU_H; return { W, TF, req, ach, sReq: silOf(req), sAch: silOf(ach), ok: ach <= req };
  }
  function alarp() {
    const base = assess(); return MEAS.map(([k, n, cost]) => { const on = Object.assign(opts(), { [k]: true }), off = Object.assign(opts(), { [k]: false }), d = assess(off).pll - assess(on).pll, ben = d * VPF; return { k, n, cost, d, ben, ratio: ben > 0 ? cost / ben : Infinity, impl: !!P[k] }; });
  }
  let A = assess(), TH = thr(), AL = alarp();

  /* ---- 3D: уулзвар, галт тэрэг, үйл явдлын мод (Tube), бүртгэл, F–N ---- */
  const ZM = 1.45, J = [1.6, ZM], B0 = [-7.6, 3.25], SIG = [-1.6, 0], ln3 = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  SIG[0] = lerp(B0[0], J[0], 0.62); SIG[1] = lerp(B0[1], J[1], 0.62);
  trackMesh(X, [[[-8, 0, ZM], [8, 0, ZM]], [[B0[0], 0, B0[1]], [J[0], 0, J[1]], [J[0] + 0.8, 0, ZM]]]);
  const sm = X.cyl(0.02, 0.025, 0.55, "#9ca3af", { m: 0.5 }); X.add(sm, SIG[0], 0, SIG[1] + 0.3);
  const sh = X.box(0.08, 0.16, 0.06, "#111827"); X.add(sh, SIG[0], 0.5, SIG[1] + 0.3); X.tag(sh, "Уулзварыг хамгаалах дохио (улаан)");
  const sl = new T.Mesh(new T.SphereGeometry(0.035, 12, 8), new T.MeshBasicMaterial({ color: X.col("#ef4444"), toneMapped: false })); X.add(sl, SIG[0] + 0.04, 0.58, SIG[1] + 0.3);
  const ovM = own(X, "#22c55e", { op: 0.4 }), ovB = new T.Mesh(new T.BoxGeometry(1, 0.012, 0.3), ovM); X.g.add(ovB); X.tag(ovB, "Хамгаалах хэсэг (дохионы цаана)");
  const boom = new T.Mesh(new T.SphereGeometry(0.4, 18, 12), new T.MeshBasicMaterial({ color: X.col("#f97316"), transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false })); boom.position.set(J[0], 0.25, J[1]); boom.visible = false; X.g.add(boom);
  const NCR = 14, car = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.55, m: 0.15 }), NCR, null, "#57534e"); X.tag(car, "Ачааны (салаа) ба зорчигчийн (гол зам) галт тэрэг");
  const cFr = X.col("#57534e"), cPs = X.col("#166534"), cLo = X.col("#1d4ed8"), BRY = Math.atan2(-(J[1] - B0[1]), J[0] - B0[0]);
  X.label("Уулзвар (аюултай цэг)", [J[0], 0.55, J[1]]); X.label("Салаа шугам (ачааны)", [B0[0] + 1.2, 0.4, B0[1] - 0.1]); X.label("Гол шугам (зорчигч, ачаа)", [4.6, 0.4, ZM - 0.3]);
  // үйл явдлын мод
  const TW = 8.2, THh = 3.4, TX0 = -7.8, TY0 = 0.3, TZ = -2.85, CW = 1024, CH = 425;
  const treeB = X.screen(TW, THh, { px: CW, bg: "#f8fafc" }); treeB.mesh.position.set(TX0 + TW / 2, TY0 + THh / 2, TZ - 0.05); X.g.add(treeB.mesh); X.tag(treeB.mesh, "Үйл явдлын мод: дээш — хамгаалалт амжилттай, доош — бүтэлгүйтэв");
  const back = X.box(TW + 0.2, 0.2, 0.2, "#334155"); X.add(back, TX0 + TW / 2, 0, TZ - 0.1);
  const tMat = own(X, "#64748b", { r: 0.5 }), tHi = own(X, "#f59e0b", { e: "#f59e0b", ei: 0.9, r: 0.4 }), tBad = own(X, "#dc2626", { e: "#dc2626", ei: 0.9, r: 0.4 });
  const nodeIM = imesh(X, new T.SphereGeometry(0.07, 14, 10), own(X, "#ffffff", { r: 0.4 }), 12, null, "#1e3a8a");
  let segs = [], hiOut = -1;
  const c2w = (x, y) => [TX0 + x / CW * TW, TY0 + (1 - y / CH) * THh];
  const colX = (j) => 200 + j * 150, XP = 650, XH = 760, XE = 830, rowY = (k) => 92 + k * 44;
  function buildTree() {
    for (const s of segs) { X.g.remove(s.m); s.m.geometry.dispose(); } segs = [];
    const h = A.H[hz()], nN = h.nodes.length, add = (x1, y1, x2, y2, outs) => { const a = c2w(x1, y1), b = c2w(x2, y2); const g = new T.TubeGeometry(new T.LineCurve3(new T.Vector3(a[0], a[1], TZ), new T.Vector3(b[0], b[1], TZ)), 1, 0.025, 6, false); const m = new T.Mesh(g, tMat); X.g.add(m); segs.push({ m, outs }); };
    const all = []; for (let k = 0; k < nN + 4; k++) all.push(k);
    add(60, rowY(0), colX(0), rowY(0), all); let ni = 0;
    for (let j = 0; j < nN; j++) {
      put(nodeIM, ni++, ...(() => { const w = c2w(colX(j), rowY(j)); return [w[0], w[1], TZ]; })());
      add(colX(j), rowY(j), XE, rowY(j), [j]); // амжилт → үр дагавар j
      const rest = all.filter((k) => k > j); add(colX(j), rowY(j), colX(j), rowY(j + 1), rest);
      add(colX(j), rowY(j + 1), j + 1 < nN ? colX(j + 1) : XP, rowY(j + 1), rest);
    }
    const r0 = nN; const w = c2w(XP, rowY(r0)); put(nodeIM, ni++, w[0], w[1], TZ);
    add(XP, rowY(r0), XP, rowY(r0 + 2), [r0 + 2, r0 + 3]); add(XP, rowY(r0), XH, rowY(r0), [r0, r0 + 1]); add(XP, rowY(r0 + 2), XH, rowY(r0 + 2), [r0 + 2, r0 + 3]);
    for (const rr2 of [r0, r0 + 2]) { const ww = c2w(XH, rowY(rr2)); put(nodeIM, ni++, ww[0], ww[1], TZ); add(XH, rowY(rr2), XE, rowY(rr2), [rr2]); add(XH, rowY(rr2), XH, rowY(rr2 + 1), [rr2 + 1]); add(XH, rowY(rr2 + 1), XE, rowY(rr2 + 1), [rr2 + 1]); }
    for (; ni < 12; ni++) hide(nodeIM, ni); U(nodeIM); paintTree(); hilite(hiOut);
  }
  function hilite(k) { hiOut = k; const out = A.per[hz()].out, bad = k >= 0 && out[k] && !out[k].ok; for (const s of segs) s.m.material = k >= 0 && s.outs.includes(k) ? (bad ? tBad : tHi) : tMat; }
  const hz = () => P.hz === "route" ? 1 : P.hz === "derail" ? 2 : 0;
  function paintTree() {
    const pr = A.per[hz()], h = pr.h, nN = h.nodes.length;
    treeB.set((c, W, Hh) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, Hh); txt(c, h.n, 16, 26, { f: F(21, 800), c: "#0f172a" });
      txt(c, `f₀ = ${sci(h.f0, 2)}`, 14, rowY(0) + 24, { f: F(18, 800), c: "#1e3a8a" }); txt(c, "1/жил", 14, rowY(0) + 44, { f: F(16, 700), c: "#1e3a8a" });
      // баганын толгой (үйл явдлын модны стандарт хэлбэр): 2 мөрөнд хуваана
      const head = (t, x) => { const w = t.split(" "); let l1 = "", l2 = ""; for (const p of w) { if (!l2 && (l1 + " " + p).trim().length <= 15) l1 = (l1 + " " + p).trim(); else l2 = (l2 + " " + p).trim(); } txt(c, l1, x, 46, { f: F(16, 700), c: "#334155", a: "center" }); if (l2) txt(c, l2.length > 17 ? l2.slice(0, 16) + "…" : l2, x, 64, { f: F(16, 700), c: "#334155", a: "center" }); };
      h.nodes.forEach((nd, j) => { head(nd.n, colX(j)); txt(c, `${nd.inv ? "тийм" : "бүтэлгүй"} ${sci(nd.pf, 1)}`, colX(j) + 6, rowY(j) + 26, { f: F(16, 700), c: "#b91c1c" }); });
      head("Зорчигч?", XP); head("Хурд > 40?", XH);
      pr.out.forEach((q, k) => { const y = rowY(k); txt(c, `${sci(q.f, 1)}/ж`, XE + 8, y - 8, { f: F(17, 800), c: q.ok ? "#15803d" : "#b91c1c" }); txt(c, q.ok ? q.n.slice(0, 22) : `N = ${q.N} FWI`, XE + 8, y + 12, { f: F(16, 700), c: "#475569" }); });
      txt(c, `Мөргөлдөх давтамж ${sci(pr.fc, 2)}/жил · PLL ${sci(pr.pll, 2)} FWI/жил`, 16, Hh - 16, { f: F(19, 800), c: "#0f172a" });
    });
  }
  const reg = stand(X, 3.6, 2.5, 0.25, { px: 1024, bg: "#0b1220" }); X.add(reg.g, 2.3, 0, -2.9); X.tag(reg.scr.mesh, "Аюулын бүртгэл, хувь хүний эрсдэл, THR → SIL");
  const fnS = stand(X, 3.2, 2.5, 0.25, { px: 1024, bg: "#ffffff" }); X.add(fnS.g, 6.0, 0, -2.9); X.tag(fnS.scr.mesh, "F–N диаграмм: тэвчихийн аргагүй (улаан), ALARP, өргөн хүлээн зөвшөөрөгдөх (ногоон)");
  function paintReg() {
    reg.scr.set((c, W, Hh) => {
      txt(c, "АЮУЛЫН БҮРТГЭЛ · уулзвар", 20, 32, { f: F(30, 800), c: "#93c5fd" });
      let y = 80; A.per.forEach((p, i) => { txt(c, `H${i + 1}`, 20, y, { f: F(24, 800), c: i === hz() ? "#fde047" : "#e2e8f0" }); txt(c, `f₀ ${sci(p.h.f0, 1)}  мөргөлдөөн ${sci(p.fc, 1)}  PLL ${sci(p.pll, 1)}`, 80, y, { f: F(22, 700), c: "#e2e8f0" }); txt(c, `${nf(100 * p.pll / Math.max(1e-30, A.pll), 0)}%`, W - 20, y, { f: F(22, 800), c: "#fbbf24", a: "right" }); y += 40; });
      y += 8; const kv = (a, b, col) => { txt(c, a, 20, y, { f: F(22, 700), c: "#cbd5e1" }); txt(c, b, W - 20, y, { f: F(23, 800), c: col || "#f8fafc", a: "right" }); y += 38; };
      kv("Хамтын эрсдэл PLL", `${sci(A.pll, 2)} FWI/жил`, A.pll > 10 ** +P.tgt ? "#f87171" : "#4ade80");
      kv("IR машинч (тэвчихгүй 10⁻³)", sci(A.irw, 1), A.irw > 1e-3 ? "#f87171" : A.irw > 1e-6 ? "#fbbf24" : "#4ade80");
      kv("IR байнгын зорчигч (10⁻⁴)", sci(A.irp, 1), A.irp > 1e-4 ? "#f87171" : A.irp > 1e-6 ? "#fbbf24" : "#4ade80");
      kv("ATP: THR шаард. → SIL", `${sci(TH.req, 1)}/ц → ${TH.sReq}`, "#fde68a");
      kv("ATP: бодит (PFD) → SIL", `${sci(TH.ach, 1)}/ц → ${TH.sAch}`, TH.ok ? "#4ade80" : "#f87171");
      if (mc && mc.done) kv("Монте-Карло P5 / P50 / P95", `${sci(mc.p5, 1)} / ${sci(mc.p50, 1)} / ${sci(mc.p95, 1)}`, "#c4b5fd");
    });
  }
  function paintFN() {
    fnS.scr.set((c, W, Hh) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh); txt(c, "F–N: F(≥N), 1/жил", 20, 30, { f: F(26, 800) });
      const L0 = 110, R0 = W - 30, T0 = 60, B0_ = Hh - 70, x = (N) => L0 + (Math.log10(N) + 1) / 3 * (R0 - L0), y = (F) => T0 + (-2 - Math.log10(F)) / 6 * (B0_ - T0);
      c.fillStyle = "#fee2e2"; c.beginPath(); c.moveTo(x(0.1), y(FU(0.1))); c.lineTo(x(100), y(FU(100))); c.lineTo(x(100), T0); c.lineTo(x(0.1), T0); c.closePath(); c.fill();
      c.fillStyle = "#dcfce7"; c.beginPath(); c.moveTo(x(0.1), y(FL(0.1))); c.lineTo(x(100), y(FL(100))); c.lineTo(x(100), B0_); c.lineTo(x(0.1), B0_); c.closePath(); c.fill();
      for (let e = -1; e <= 2; e++) { line(c, x(10 ** e), T0, x(10 ** e), B0_, "#e2e8f0", 1); txt(c, String(10 ** e), x(10 ** e), B0_ + 22, { f: F(18, 700), c: "#475569", a: "center" }); }
      for (let e = -8; e <= -2; e++) { line(c, L0, y(10 ** e), R0, y(10 ** e), "#e2e8f0", 1); txt(c, `10${String(e).split("").map((ch) => SUPC[ch] || ch).join("")}`, L0 - 8, y(10 ** e), { f: F(18, 700), c: "#475569", a: "right" }); }
      line(c, x(0.1), y(FU(0.1)), x(100), y(FU(100)), "#dc2626", 3); line(c, x(0.1), y(FL(0.1)), x(100), y(FL(100)), "#16a34a", 3);
      c.strokeStyle = "#1d4ed8"; c.lineWidth = 4; c.beginPath(); let first = true;
      for (let k = 0; k <= 60; k++) { const N = 10 ** (-1 + k / 20), F = Math.max(1e-8, FN(A.pts, N)); const px = x(N), py = clamp(y(F), T0, B0_); if (first) { c.moveTo(px, py); first = false; } else c.lineTo(px, py); }
      c.stroke(); txt(c, "N (FWI)", (L0 + R0) / 2, Hh - 18, { f: F(20, 700), c: "#334155", a: "center" });
      txt(c, REG[fnRegion(A.pts)], R0, T0 + 20, { f: F(22, 800), c: ["#15803d", "#b45309", "#b91c1c"][fnRegion(A.pts)], a: "right" });
    });
  }

  /* ---- Монте-Карло (seed-тэй, кадр бүрд хэсэглэн) ---- */
  let seed = 1, mc = null, scen = null, rs = null;
  const mcBuf = new Float64Array(NMC);
  function mcStart() { mc = { r: rng(seed ^ 0x5bd1e995), i: 0, done: false, p5: 0, p50: 0, p95: 0, mean: 0, pex: 0 }; X.note(`Монте-Карло: ${NMC} түүвэр, EF = ${+P.ef}`); }
  function mcChunk() {
    if (!mc || mc.done) return; const r = mc.r, sg = Math.log(Math.max(1.01, +P.ef)) / 1.645, H = A.H, end = Math.min(NMC, mc.i + 600);
    for (; mc.i < end; mc.i++) {
      let pll = 0;
      for (const h of H) { let f = h.f0 * Math.exp(sg * r.g()); for (const nd of h.nodes) f *= Math.min(1, nd.pf * Math.exp(sg * r.g()));
        const ph = Math.min(1, PPAS * Math.exp(0.3 * r.g())), hs = Math.min(1, h.phs * Math.exp(sg * r.g())), en = (1 - ph) * ((1 - hs) * NFWI[0][0] + hs * NFWI[0][1]) + ph * ((1 - hs) * NFWI[1][0] + hs * NFWI[1][1]);
        pll += f * en * Math.exp(0.4 * r.g()); }
      mcBuf[mc.i] = pll;
    }
    if (mc.i >= NMC) {
      const s = Float64Array.from(mcBuf).sort(), q = (p) => s[Math.min(NMC - 1, Math.floor(p * NMC))]; let m = 0, ex = 0; const tf = 10 ** +P.tgt; for (let i = 0; i < NMC; i++) { m += s[i]; if (s[i] > tf) ex++; }
      Object.assign(mc, { done: true, p5: q(0.05), p50: q(0.5), p95: q(0.95), mean: m / NMC, pex: ex / NMC }); X.step(4); paintReg(); setChart();
      X.note(`Монте-Карло: PLL P5 ${sci(mc.p5, 1)}, P50 ${sci(mc.p50, 1)}, P95 ${sci(mc.p95, 1)}; P(PLL > зорилт) = ${nf(mc.pex * 100, 1)}%`);
    }
  }
  function playScen() {
    if (!rs) rs = rng(seed ^ 0x2545f491); const out = A.per[hz()].out; let tot = 0; for (const q of out) tot += q.f; let u = rs() * tot, k = 0; while (k < out.length - 1 && u > out[k].f) { u -= out[k].f; k++; }
    if (+P.scn >= 0 && +P.scn < out.length) k = +P.scn | 0;
    hilite(k); scen = { k, t: 0, q: out[k] }; boom.visible = false; X.note(`Сценари: ${out[k].ok ? out[k].n : out[k].n + ` — ${out[k].N} FWI`} (харьцангуй магадлал ${nf(100 * out[k].f / tot, 2)}%)`, !out[k].ok);
  }
  function drawScen(dt) {
    let n = 0;
    if (scen) {
      scen.t += dt; const q = scen.q, tt = scen.t;
      // салаа замын ачааны галт тэрэг: зогсох байрлал (дохионы өмнө 0, хамгаалах хэсэгт 0.5, уулзвар 1+)
      const stopF = q.ok ? (q.path === 0 ? 0.55 : q.path === 1 ? 0.8 : 1.25) : 1.02, f = Math.min(stopF, tt * 0.22);
      for (let c = 0; c < 6; c++) { const fc = f - c * 0.055; if (fc < 0) { hide(car, n++); continue; } put(car, n, lerp(B0[0], J[0], fc), 0.05, lerp(B0[1], J[1], fc), 0.4, 0.15, 0.17, BRY); car.setColorAt(n++, c ? cFr : cLo); }
      const conflict = !q.ok;
      const pasX = !q.ok ? lerp(9, J[0] - 0.2, Math.min(1, tt * 0.22 / 1.02)) : 9 - tt * 1.2;
      for (let c = 0; c < 6; c++) { const x = pasX + c * 0.5; if (x > 8.1 || x < -8.1) { hide(car, n++); continue; } put(car, n, x, 0.05, ZM, 0.46, 0.17, 0.18); car.setColorAt(n++, c ? (!q.ok && q.pas ? cPs : cFr) : cLo); }
      if (conflict && f >= 1.02 && !boom.visible) { boom.visible = true; scen.bs = 0.2; }
      if (boom.visible) { scen.bs = Math.min(1.4, (scen.bs || 0.2) + dt * 1.5); boom.scale.setScalar(q.hs ? scen.bs : scen.bs * 0.6); }
      if (tt > 9) { scen = null; boom.visible = false; }
    }
    for (; n < NCR; n++) hide(car, n); U(car);
  }
  function placeOvl() { const len = P.ovl ? 0.18 : 0.06, a = ln3(B0, J, 0.62), b = ln3(B0, J, 0.62 + len); ovB.position.set((a[0] + b[0]) / 2, 0.03, (a[1] + b[1]) / 2); ovB.scale.set(Math.hypot(b[0] - a[0], b[1] - a[1]), 1, 1); ovB.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); ovM.color.copy(X.col(P.ovl ? "#22c55e" : "#f59e0b")); }
  function recalc() { A = assess(); TH = thr(); AL = alarp(); buildTree(); paintReg(); paintFN(); placeOvl(); setChart(); }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "mc") { X.chartCfg({ x: "log₁₀ PLL (FWI/жил)", y: "Түүврийн тоо", type: "line", series: [{ n: "тоо" }], lines: [], xr: null, yr: null, logy: false });
      if (!mc || !mc.done) { X.bars([["Монте-Карло ажиллуул", 0, "#94a3b8"]]); return; }
      const lo = Math.floor(Math.log10(Math.max(1e-12, mc.p5)) - 1), bins = new Array(16).fill(0), w = 0.25;
      for (let i = 0; i < NMC; i++) { const b = Math.floor((Math.log10(Math.max(1e-15, mcBuf[i])) - lo) / w); if (b >= 0 && b < 16) bins[b]++; }
      X.bars(bins.map((v, i) => [(lo + i * w).toFixed(2), v, lo + (i + 0.5) * w > +P.tgt ? "#dc2626" : "#7c3aed"])); return; }
    if (cv === "alarp") { X.chartCfg({ x: "Арга хэмжээ", y: "Зардал / үр ашиг (VPF)", type: "line", series: [{ n: "харьцаа" }], lines: [{ y: GDF, n: "GDF = 3", c: "#dc2626" }], xr: null, yr: null, logy: false });
      X.bars(AL.map((a) => [a.n.split(" (")[0].slice(0, 18), Number.isFinite(a.ratio) ? +Math.min(50, a.ratio).toFixed(2) : 50, a.ratio < GDF ? (a.impl ? "#16a34a" : "#dc2626") : "#94a3b8"])); return; }
    X.chartCfg({ x: "log₁₀ N (FWI)", y: "F(≥N), 1/жил", type: "line", logy: true, series: [{ n: "F–N", c: "#1d4ed8" }, { n: "Тэвчихгүй", c: "#dc2626" }, { n: "Хүлээн зөвшөөрөх", c: "#16a34a" }], lines: [], xr: [-1, 2], yr: null });
    const a = [], b = [], d = []; for (let k = 0; k <= 30; k++) { const lg = -1 + k * 0.1, N = 10 ** lg; a.push([+lg.toFixed(2), Math.max(1e-9, FN(A.pts, N))]); b.push([+lg.toFixed(2), FU(N)]); d.push([+lg.toFixed(2), FL(N)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, d);
  }
  function register() {
    X.clearRows(); const rg = fnRegion(A.pts);
    A.per.forEach((p, i) => X.row([`H${i + 1} ${p.h.n.split(" ").slice(1, 5).join(" ")}`, sci(p.h.f0, 2), sci(p.fc, 2), sci(p.pll, 2), +nf(100 * p.pll / Math.max(1e-30, A.pll), 1), i === 0 ? sci(TH.req, 1) : "—", i === 0 ? `${TH.sReq} / ${P.atp ? TH.sAch : "ATP алга"}` : "—", REG[rg]]));
    X.row(["Нийт", "—", sci(A.per.reduce((s, p) => s + p.fc, 0), 2), sci(A.pll, 2), 100, `IR_ажилтан ${sci(A.irw, 1)}`, `IR_зорчигч ${sci(A.irp, 1)}`, REG[rg]]);
    X.step(0);
  }
  function summary() {
    const rg = fnRegion(A.pts), c1 = rg < 2, c2 = A.irw < 1e-3 && A.irp < 1e-4, need = AL.filter((a) => a.ratio < GDF), c3 = need.every((a) => a.impl), c4 = P.atp && silN(TH.ach) >= silN(TH.req), c5 = !!(mc && mc.done), c6 = A.pll <= 10 ** +P.tgt;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0); const ok = (b) => b ? "✓" : "✗"; X.step(5);
    X.result(`<b>Эрсдэлийн дүгнэлт — ${sc}/100</b><br>${ok(c1)} F–N: «${REG[rg]}». ${ok(c6)} PLL = ${sci(A.pll, 2)} FWI/жил (зорилт ${sci(10 ** +P.tgt, 1)}).<br>` +
      `${ok(c2)} Хувь хүний эрсдэл: машинч ${sci(A.irw, 1)}/жил (тэвчихгүй ≥ 10⁻³, хүлээн зөвшөөрөх ≤ 10⁻⁶), байнгын зорчигч ${sci(A.irp, 1)}/жил (≥ 10⁻⁴ / ≤ 10⁻⁶).<br>` +
      `${ok(c3)} ALARP (VPF ${nf(VPF / 1e9, 0)} тэрбум ₮, GDF ${GDF}): ${AL.map((a) => `${a.n.split(" (")[0]} — ${Number.isFinite(a.ratio) ? nf(a.ratio, 2) : "∞"}${a.ratio < GDF ? (a.impl ? " ✓" : " ✗ хэрэгжүүлэх ёстой") : " (үндэслэлгүй)"}`).join("; ")}.<br>` +
      `${ok(c4)} ATP: шаардлагатай THR ${sci(TH.req, 1)}/ц → ${TH.sReq}; бодит PFD ${sci(10 ** +P.pfd, 1)} → λ ≈ ${sci(TH.ach, 1)}/ц → ${TH.sAch}${P.atp ? "" : " (суурилуулаагүй)"}. ${ok(c5)} Монте-Карло${mc && mc.done ? `: P95 = ${sci(mc.p95, 1)}, P(PLL > зорилт) = ${nf(mc.pex * 100, 1)}%` : " хийгээгүй"}.`);
    return sc;
  }

  const lf = (v) => sci(10 ** v, 1);
  const I = {
    title: "Уулзварын хөдөлгөөний эрсдэлийн тоон үнэлгээ: үйл явдлын мод, F–N, ALARP, THR → SIL",
    goal: "Нэг замт гол шугамд салаа шугам нийлэх <b>уулзварын</b> хөдөлгөөний эрсдэлийг тоогоор үнэлэх: <b>аюулын бүртгэл</b> (SPAD, дайсагнагч маршрут, замаас гарч габарит хаах), аюул бүрийн <b>үйл явдлын мод</b> (эхлэх давтамж × хамгаалалтын давхаргын бүтэлгүйтлийн магадлал), FWI-ээр илэрхийлсэн <b>хамтын (PLL) ба хувь хүний эрсдэл</b>, <b>F–N муруй ба ALARP</b> бүс, арга хэмжээний зардал–үр ашиг (VPF, GDF), ATP-ийн <b>THR → SIL</b> (EN 50126/50129), тодорхойгүй байдлын <b>Монте-Карло</b>. Хамгаалалтын хослолыг сонгож эрсдэлийг ALARP түвшинд буулгах.",
    kit: ["Уулзварын загвар: гол шугам, салаа, хамгаалах дохио, хамгаалах хэсэг", "Аюулын бүртгэл (3 аюул)", "Үйл явдлын мод (3D Tube)", "F–N диаграмм, ALARP шалгуур (сургалтын: F = 10⁻²/N ба 10⁻⁴/N)", "EN 50129-ийн THR → SIL хүснэгт", "Монте-Карло (seed-тэй, лог-хэвийн)"],
    theory: "<p><b>Үйл явдлын мод:</b> үр дагавар бүрийн давтамж f = f<sub>0</sub>·Π p<sub>i</sub>, f<sub>0</sub> — эхлэх үйл явдлын давтамж (H1: улаан дохионд ойртох тоо × p<sub>SPAD</sub>; улаан дохионы хувь 0.3), p<sub>i</sub> — хамгаалалтын давхарга бүтэлгүйтэх (эсвэл нөхцөл бүрдэх) магадлал. Зөрчилтэй галт тэрэг уулзварт байх магадлал = n<sub>г.т</sub>/24 · 2.5/60 (эзлэх хугацаа 2.5 мин). Үр дагаврыг <b>FWI</b>-ээр (1 үхэл = 10 хүнд = 200 хөнгөн гэмтэл, RSSB-ийн зарчим) — ачааны/зорчигчийн, бага/өндөр хурд. Бүх магадлал, давтамж — сургалтын.</p>" +
      "<p><b>Эрсдэлийн хэмжүүр:</b> хамтын эрсдэл PLL = Σ f·N (FWI/жил); хувь хүний эрсдэл IR — хамгийн их өртдөг хүн (машинч: 40 бригадын нэг; байнгын зорчигч: жилд 500 аялал). Шалгуур (HSE R2P2-ийн зарчим, сургалтын): ажилтан 10⁻³ — тэвчихийн аргагүй, нийтэд 10⁻⁴; 10⁻⁶ — өргөн хүлээн зөвшөөрөгдөх. <b>F–N:</b> F(N) = Σ<sub>N<sub>k</sub> ≥ N</sub> f<sub>k</sub>; дээд шугам F = 10⁻²/N, доод 10⁻⁴/N; хооронд нь <b>ALARP</b> — арга хэмжээг зардал нь үр ашгаас (ΔPLL·VPF) <b>GDF</b> = 3 дахин их болтол хэрэгжүүлнэ.</p>" +
      "<p><b>THR → SIL</b> (EN 50126-2, EN 50129): ATP-ийн аюултай бүтэлгүйтэл илрэхгүй τ = 720 ц үргэлжилбэл эрсдэлийн хувь нэмэр W·λ·τ (W — ATP-гүй үеийн H1-ийн PLL); зорилтын 50%-иас хэтрүүлэхгүй: THR = 0.5·PLL*/(W·τ). SIL4: 10⁻⁹ ≤ THR &lt; 10⁻⁸ /ц; SIL3: 10⁻⁸–10⁻⁷; SIL2: 10⁻⁷–10⁻⁶; SIL1: 10⁻⁶–10⁻⁵. Бодит: PFD ≈ λτ/2 ⇒ λ = 2·PFD/τ.</p>" +
      "<p><b>Монте-Карло:</b> давтамж, магадлал бүрийг медиан × exp(σ·z), σ = ln(EF)/1.645 (лог-хэвийн, EF — 95%/50% харьцаа) — PLL-ийн тархалт, P5/P50/P95, зорилтоос хэтрэх магадлал. Санамсаргүй тоо — seed-тэй (хамтрагчтай давтагдана).</p>",
    safety: "Эрсдэлийн үнэлгээ нь аюулыг илрүүлэх (HAZID), шинжлэх, хянах арга хэмжээ, баталгаажуулах (V&V), бие даасан үнэлгээ (ISA) — EN 50126-ийн амьдралын мөчлөгийн нэг хэсэг; тоон дүн нь сургалтын бөгөөд бодит шийдвэрт тухайн сүлжээний статистик, баталгаажсан өгөгдөл шаардлагатай; ALARP нь «тэвчихийн аргагүй» эрсдэлийг зөвтгөхгүй — дээд шугамаас дээш бол үйл ажиллагааг зогсоож шууд арга хэмжээ авна; SPAD, маршрутын алдаа бүрийг ослын бус тохиолдол (near miss) гэж бүртгэж шинжилнэ.",
    steps: ["Аюулын бүртгэлээс аюул сонгож үйл явдлын модны салаа, давтамжийг уншина", "Хамгаалалтын давхаргыг (ATP, хамгаалах хэсэг, сургалт, хурдны хязгаар) нэмж PLL, IR-ийн өөрчлөлтийг ажигла", "F–N муруйг шалгуурын шугамтай тулгаж ALARP бүсийг тодорхойл", "ATP-ийн THR → SIL-ийг тооцож бодит PFD-тэй харьцуул", "Монте-Карлогоор тодорхойгүй байдлыг үнэл", "ALARP-ын зардал–үр ашгаар хамгаалалтын хослолыг сонгоод дүгнэ"],
    params: [
      { k: "hz", n: "Аюул (бүртгэлээс)", opts: [["spad", "H1 SPAD → хажуугийн мөргөлдөөн"], ["route", "H2 Дайсагнагч маршрут"], ["derail", "H3 Замаас гарч габарит хаах"]], v: "spad" },
      { k: "trn", n: "Уулзвараар өнгөрөх галт тэрэг", u: "/хоног", min: 20, max: 160, step: 5, v: 80 },
      { k: "psp", n: "SPAD-ын магадлал (улаан дохионд ойртох бүрт)", min: -5, max: -3, step: 0.1, v: -4, fmt: lf },
      { k: "pfd", n: "ATP-ийн PFD (дуудлагад бүтэлгүйтэх)", min: -5, max: -1, step: 0.1, v: -2, fmt: lf },
      { k: "atp", n: "ATP (автомат хурдны хяналт, албадан тоормос)", bool: true, v: false },
      { k: "ovl", n: "Хамгаалах хэсэг ≥ 200 м + хажуугийн хамгаалалтын сум", bool: true, v: false },
      { k: "crm", n: "Бригад, жижүүрийн сургалт (CRM, SPAD-ын сэрэмжлүүлэг)", bool: true, v: false },
      { k: "spd", n: "Уулзварт 40 км/ц хурдны хязгаар", bool: true, v: false },
      { k: "tgt", n: "Уулзварын зорилтот PLL*", u: "FWI/жил", min: -6, max: -2, step: 0.5, v: -3, fmt: lf },
      { k: "ef", n: "Тодорхойгүй байдлын коэф. EF", min: 2, max: 10, step: 0.5, v: 3 },
      { k: "scn", n: "Тоглуулах үр дагавар (−1 — санамсаргүй)", min: -1, max: 6, step: 1, v: -1 },
      { k: "cv", n: "График", opts: [["fn", "F–N муруй"], ["mc", "Монте-Карло: log PLL-ийн тархалт"], ["alarp", "ALARP: зардал / үр ашиг"]], v: "fn" },
    ],
    actions: [{ k: "play", n: "Сценари тоглуулах (модны зам)", icon: "play" }, { k: "reg", n: "Аюулын бүртгэлд бүртгэх", icon: "rec" }, { k: "mc", n: `Монте-Карло (${NMC})`, icon: "shuffle", pri: true }, { k: "best", n: "ALARP-ын дагуу хамгаалалт сонгох", icon: "zap" }, { k: "chk", n: "Эрсдэлийн дүгнэлт", icon: "check" }],
    chart: { x: "log₁₀ N (FWI)", y: "F(≥N), 1/жил", type: "line", logy: true, series: [{ n: "F–N" }, { n: "Тэвчихгүй" }, { n: "Хүлээн зөвшөөрөх" }] },
    cols: ["Аюул", "f₀, 1/жил", "Мөргөлдөөн, 1/жил", "PLL, FWI/жил", "Хувь, %", "THR шаард, 1/ц", "SIL шаард / бодит", "F–N бүс"],
    view: { pos: [0, 7.8, 13.8], target: [0, 0.9, -0.6] },
    reset() { seed = newSeed(); mc = null; rs = null; scen = null; hiOut = -1; recalc(); X.clearRows(); X.result(null); },
    onParam(k) { if (k === "scn") return; if (k !== "cv") { mc = mc && mc.done && (k === "hz") ? mc : null; hiOut = -1; } recalc(); if (["atp", "ovl", "crm", "spd"].includes(k)) X.step(1); if (k === "pfd" || k === "tgt") X.step(3); },
    onAction(k) {
      if (k === "play") playScen();
      else if (k === "reg") register();
      else if (k === "mc") { mcStart(); }
      else if (k === "best") { for (const a of AL) if (a.ratio < GDF && !a.impl) X.setParam(a.k, true); recalc(); X.step(5); X.note(`Хэрэгжүүлсэн: ${MEAS.filter(([k2]) => P[k2]).map((m) => m[1]).join(", ") || "—"}; PLL = ${sci(A.pll, 2)}`); }
      else if (k === "chk") { register(); summary(); }
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); mcChunk(); drawScen(dt); },
    read() {
      const p = A.per[hz()];
      return [["Сонгосон аюулын f₀", sci(p.h.f0, 2), "1/жил"], ["Мөргөлдөх давтамж", sci(p.fc, 2), "1/жил"], ["PLL (бүх аюул)", sci(A.pll, 2), "FWI/жил"], ["IR машинч / зорчигч", `${sci(A.irw, 1)} / ${sci(A.irp, 1)}`, "1/жил"],
        ["F–N бүс", REG[fnRegion(A.pts)]], ["ATP THR шаард → SIL", `${sci(TH.req, 1)} → ${TH.sReq}`], ["Монте-Карло", mc ? (mc.done ? `P95 ${sci(mc.p95, 1)}` : `${Math.round(100 * mc.i / NMC)}%`) : "—"]];
    },
    busy: () => !!(mc && !mc.done) || !!scen,
    snap: () => ({ seed, mc: !!(mc && mc.done) }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; rs = null; recalc(); if (s.mc === true) { mcStart(); while (mc && !mc.done) mcChunk(); } },
    dispose() { for (const s of segs) s.m.geometry.dispose(); segs = []; },
  };
  return I;
};

L.sim("railm", (X, mode, sub) => (M[mode] || M.station)(X, sub));
})();
