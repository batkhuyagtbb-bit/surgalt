/* surgalt.mn — лабораторийн хөдөлгүүр «avnav»: авионикийн навигаци, холбоо, автомат нислэг, FMS, радар (их сургуулийн «Авионик» хөтөлбөр,
   ICAO Annex 10, RTCA DO-208/DO-229, ARINC 702A/739 нэр томьёо). Бүх тоо «сургалтын утга»; маршрутын цэг, давтамж зохиомол — бодит нислэгт ашиглахгүй.
   nav   — INS-ийн алдааны динамик (Шулерийн 84.4 мин, гирокомпасжуулалт, тэгшилгээ), GPS/INS сул холболтын 11 төлөвт Калман (Q, R, NEES,
           2σ эллипс, GPS тасрах үеийн «coast»), RAIM: үлдэгдлийн χ² тест, P_FA/P_MD → T_d, λ, HPL ↔ HAL, гэмтэлтэй дагуулыг хасах (FDE)
   comm  — VHF агаарын холбоо 118–137 МГц: 25/8.33 кГц сувгийн нэр ↔ давтамж, AM s(t) = A(1 + m·cos ω_m t)cos ω_c t, спектр, хүч, хэт модуляц,
           радио хүрээ d = 1.23(√h₁ + √h₂), FSPL, рельефийн хаалт (ITU-R P.526 хутганы ирмэг), холбоосын төсөв, squelch, хөрш сувгийн саад,
           антенны тохирол: Γ, VSWR, буцах алдагдал, кабелийн алдагдлаар VSWR «нуугдах», 50 Ом ачаагаар хэсэгчлэн солих замаар гэмтэл хайх
   ap    — автомат нислэг: дагуу (богино үе, фугоид) ба хажуугийн (Dutch roll, roll, spiral) шугаман загвар, горимын шинж (ω_n, ζ) ба doublet-ээр
           таних, каскад контур (θ/φ дотоод, VS/ALT/HDG/LOC/GS гадаад), armed → captured логик (ALT*, LOC, G/S), yaw damper (washout), Dryden турбулент
   fms   — FMS: CDU (ARINC 739 маягийн хуудас, LSK), их тойргийн зай ба чиглэл (haversine), ISA, туйлын драг → ECON Мах (cost index),
           тогтмол градиентийн авиралт → TOC, 3° буулт → TOD, ETA/EFOB, салхины гурвалжин, direct-to, хүлээлгийн тойрог (PANS-OPS орох арга), RNP/ANP
   radar — импульсийн радар: R_max (радарын тэгшитгэл + Альберсхайм), R_u = c/(2·PRF), v_u = λ·PRF/4, ΔR = cτ/2, LFM chirp-ийн тохирсон шүүлтүүр,
           CA-CFAR (α = N(P_FA^(−1/N) − 1)), хоёр байг ялгах, хоёр дахь эргэлтийн цуурай, цаг уурын dBZ (Probert-Jones, Z = 200R^1.6), tilt
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (үзэгдэл масштабтай макет). Загвар бүр тогтмол дэд алхамтай, санамсаргүй тоо зөвхөн
   seed-тэй mulberry32. Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед, ≤ 10 Гц давтамжтай шинэчилнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, G0 = 9.80665, C0 = 299792458, KB = 1.380649e-23, NM = 1852, FT = 0.3048, KT = 0.514444;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const db = (v) => 10 * Math.log10(Math.max(v, 1e-300)), idb = (v) => 10 ** (v / 10);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const basic = (X, hex, op) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: op != null, opacity: op ?? 1, depthWrite: op == null, side: T.DoubleSide, toneMapped: false });
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const wrapPi = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const wrap360 = (a) => ((a % 360) + 360) % 360;
// seed-тэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
function kill(o) { if (!o) return; o.parent?.remove(o); o.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) if (!mm.userData?.shared) { mm.map?.dispose?.(); mm.dispose?.(); } }); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function axes(c, x0, y0, w, h, xr, yr, o = {}) {
  const fx = (v) => x0 + (v - xr[0]) / (xr[1] - xr[0]) * w, fy = (v) => y0 + h - (v - yr[0]) / (yr[1] - yr[0]) * h, nx = o.nx || 5, ny = o.ny || 4;
  c.lineWidth = 1; c.strokeStyle = o.grid || "rgba(148,163,184,0.28)";
  for (let i = 0; i <= nx; i++) { const X = x0 + w * i / nx; c.beginPath(); c.moveTo(X, y0); c.lineTo(X, y0 + h); c.stroke(); if (o.xl) txt(c, o.xl(xr[0] + (xr[1] - xr[0]) * i / nx), X, y0 + h + 15, { f: F(16, 600), c: o.tc || "#94a3b8", a: "center" }); }
  for (let j = 0; j <= ny; j++) { const Y = y0 + h * j / ny; c.beginPath(); c.moveTo(x0, Y); c.lineTo(x0 + w, Y); c.stroke(); if (o.yl) txt(c, o.yl(yr[1] - (yr[1] - yr[0]) * j / ny), x0 - 6, Y, { f: F(16, 600), c: o.tc || "#94a3b8", a: "right" }); }
  c.strokeStyle = o.ax || "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(x0, y0, w, h);
  return { fx, fy };
}
/* ---------- 3D туслах ---------- */
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.rotation.z = Math.PI / 2; return m; };
function uiMount(X, html, bind, st) { const box = X.ui(html); if (box && st.box !== box) { st.box = box; bind(box); } return box; }
function setHTML(st, q, html) { const el = st.box && st.box.querySelector(q); if (el && st.k[q] !== html) { st.k[q] = html; el.innerHTML = html; } }
// буфертэй шугам: {line, set(i, x, y, z), n(count)}
function bline(X, n, hex, o = {}) {
  const p = new Float32Array(n * 3), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(p, 3)); geo.setDrawRange(0, 0);
  const m = o.dash ? new T.LineDashedMaterial({ color: X.col(hex), dashSize: o.dash, gapSize: o.dash * 0.7, transparent: true, opacity: o.op ?? 1 }) : new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1 });
  const line = new (o.loop ? T.LineLoop : T.Line)(geo, m); line.frustumCulled = false; (o.parent || X.g).add(line);
  return { line, p, geo, set(i, x, y, z) { p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; }, n(k) { geo.setDrawRange(0, k); geo.attributes.position.needsUpdate = true; if (o.dash) line.computeLineDistances(); } };
}
// дугуй тэмдэгт текстур (дагуул, бай г.м.)
function dotTex(hex = "#ffffff") { const [cv, c] = canvas(64, 64); const gr = c.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, hex); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return ctex(cv); }
// хийсвэр хоёр хөдөлгүүрт тийрэлтэт онгоц: хамар +x, баруун далавч +z, дээш +y; o.surf — жолооны гадаргууг pivot-тай
function jet(X, o = {}) {
  const s = o.s || 1, g = new T.Group(), body = X.mat(o.c || "#e8edf3", { r: 0.4, m: 0.25 }), trim = X.mat(o.c2 || "#1d4ed8", { r: 0.45 }), dark = X.mat("#334155", { r: 0.5, m: 0.4 });
  const fus = X.lathe([[0.001, -0.5], [0.018, -0.49], [0.04, -0.44], [0.055, -0.34], [0.056, 0.3], [0.05, 0.39], [0.034, 0.46], [0.012, 0.5], [0.001, 0.505]].map(([r, y]) => [r * s, y * s]), body, { seg: 20 });
  fus.rotation.z = -Math.PI / 2; g.add(fus);
  const flat = (pts, d, m, y = 0) => { const sh = new T.Shape(); pts.forEach(([a, b], i) => (i ? sh.lineTo(a * s, b * s) : sh.moveTo(a * s, b * s))); const geo = new T.ExtrudeGeometry(sh, { depth: d * s, bevelEnabled: false }); geo.rotateX(Math.PI / 2); geo.translate(0, y * s + d * s / 2, 0); return new T.Mesh(geo, m); };
  const wing = (lr, lt, tr, tt, sp, z0) => [[lr, z0], [lt, sp], [tt, sp], [tr, z0], [tr, -z0], [tt, -sp], [lt, -sp], [lr, -z0]];
  g.add(flat(wing(0.12, -0.12, -0.13, -0.21, 0.5, 0.04), 0.014, body, -0.02));
  g.add(flat(wing(-0.33, -0.43, -0.45, -0.48, 0.18, 0.02), 0.01, body, 0.02));
  const finSh = new T.Shape(); [[-0.32, 0.03], [-0.44, 0.23], [-0.5, 0.23], [-0.47, 0.03]].forEach(([a, b], i) => (i ? finSh.lineTo(a * s, b * s) : finSh.moveTo(a * s, b * s)));
  const fg = new T.ExtrudeGeometry(finSh, { depth: 0.01 * s, bevelEnabled: false }); fg.translate(0, 0, -0.005 * s); const fin_ = new T.Mesh(fg, trim); g.add(fin_);
  [-1, 1].forEach((k) => { const e = cylX(X, 0.026 * s, 0.13 * s, dark, { seg: 14 }); e.position.set(0.1 * s, -0.045 * s, k * 0.17 * s); g.add(e); });
  const R = { g, s };
  if (o.surf) {
    const sm = X.mat(o.c3 || "#f59e0b", { r: 0.45 });
    const piv = (x, y, z) => { const p = new T.Group(); p.position.set(x * s, y * s, z * s); g.add(p); return p; };
    R.elev = piv(-0.47, 0.025, 0); R.elev.add(at(X.box(0.05 * s, 0.006 * s, 0.34 * s, sm), -0.025 * s, -0.003 * s, 0));
    R.ail = [-1, 1].map((k) => { const p = piv(-0.19, -0.005, k * 0.4); p.add(at(X.box(0.045 * s, 0.006 * s, 0.16 * s, sm), -0.022 * s, -0.003 * s, 0)); return p; });
    R.rud = piv(-0.485, 0.03, 0); R.rud.add(at(X.box(0.04 * s, 0.17 * s, 0.006 * s, sm), -0.02 * s, 0, 0));
  }
  return R;
}
// онгоцны чиг: ψ (баруун тийш +), θ (дээш +), φ (баруун далавч доош +) — хамар +x загварт
const orient = (o, psi, th, ph) => { o.rotation.order = "YZX"; o.rotation.set(ph, -psi, th); };

/* ---------- жижиг матриц (ap: модын язгуур) ---------- */
const mZ = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
const mI = (n) => { const m = mZ(n, n); for (let i = 0; i < n; i++) m[i][i] = 1; return m; };
const mMul = (A, B) => { const r = A.length, k = B.length, c = B[0].length, M = mZ(r, c); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { let s = 0; for (let q = 0; q < k; q++) s += A[i][q] * B[q][j]; M[i][j] = s; } return M; };
const mAdd = (A, B, s = 1) => A.map((r, i) => r.map((v, j) => v + s * B[i][j]));
const mSc = (A, s) => A.map((r) => r.map((v) => v * s));
function charpoly(A) { const n = A.length; let M = mZ(n, n); const c = [1]; for (let k = 1; k <= n; k++) { M = mAdd(mMul(A, M), mSc(mI(n), c[k - 1])); const AM = mMul(A, M); let tr = 0; for (let i = 0; i < n; i++) tr += AM[i][i]; c.push(-tr / k); } return c; }
function roots(c) {
  const n = c.length - 1; if (n < 1) return [];
  const R = 1 + Math.max(...c.slice(1).map((v) => Math.abs(v))); const z = Array.from({ length: n }, (_, k) => [0.6 * R * Math.cos(TAU * k / n + 0.4), 0.6 * R * Math.sin(TAU * k / n + 0.4)]);
  for (let it = 0; it < 800; it++) {
    let mv = 0;
    for (let i = 0; i < n; i++) {
      let pr = 1, pi = 0; const [zr, zi] = z[i];
      for (let k = 1; k <= n; k++) { const t = pr * zr - pi * zi + c[k]; pi = pr * zi + pi * zr; pr = t; }
      let qr = 1, qi = 0; for (let j = 0; j < n; j++) if (j !== i) { const dr = zr - z[j][0], di = zi - z[j][1], t = qr * dr - qi * di; qi = qr * di + qi * dr; qr = t; }
      const dd = qr * qr + qi * qi || 1e-300, wr = (pr * qr + pi * qi) / dd, wi = (pi * qr - pr * qi) / dd;
      z[i][0] -= wr; z[i][1] -= wi; mv = Math.max(mv, Math.hypot(wr, wi));
    }
    if (mv < 1e-13 * R) break;
  }
  return z;
}
/* ---------- χ² (RAIM): бүрэн бус гамма, урвуу, төвлөрсөн бус χ² ---------- */
function gln(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const v of c) s += v / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
function gammp(a, x) {
  if (x <= 0) return 0;
  if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 400; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-14) break; } return sum * Math.exp(-x + a * Math.log(x) - gln(a)); }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 400; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-14) break; }
  return 1 - Math.exp(-x + a * Math.log(x) - gln(a)) * h;
}
const chi2cdf = (x, k) => gammp(k / 2, x / 2);
function chi2inv(p, k) { let lo = 0, hi = 500; for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if (chi2cdf(m, k) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
function ncx2cdf(x, k, lam) { let s = 0, w = Math.exp(-lam / 2); for (let j = 0; j < 600; j++) { if (j > 0) w *= lam / 2 / j; s += w * chi2cdf(x, k + 2 * j); if (j > lam / 2 + 5 && w < 1e-15) break; } return s; }
function ncLam(Td, k, pmd) { let lo = 0, hi = 800; for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (ncx2cdf(Td, k, m) > pmd) lo = m; else hi = m; } return (lo + hi) / 2; }

const M = {};

/* ======================= nav — INS алдааны динамик, GPS/INS Калман, RAIM ======================= */
const RE = 6.371e6, WIE = 7.292115e-5, LAT0 = 47.65 * D2R, OMN = WIE * Math.cos(LAT0), TSCH = TAU * Math.sqrt(RE / G0);
// ba — асаах бүрийн тогтмол хазайлт (м/с²), bi — ажлын явцын тогтворгүй байдал (Гаусс–Марков, τ = 1 ц); eg, gi — гироскоп (рад/с);
// arw — өнцгийн санамсаргүй тэнүүлэл (рад/√с), vrw — хурдны санамсаргүй тэнүүлэл (м/с/√с). Бүгд сургалтын утга (анги бүрийн ердийн эрэмбэ).
const NV_GR = {
  nav: { n: "Навигацийн анги (RLG, ~1 NM/ц)", sh: "Навиг. (RLG)", ba: 50e-6 * G0, bi: 10e-6 * G0, eg: 0.01 * D2R / 3600, gi: 0.003 * D2R / 3600, arw: 0.002 * D2R / 60, vrw: 20e-6 * G0 },
  tac: { n: "Тактикийн анги (FOG, ~10–30 NM/ц)", sh: "Тактик (FOG)", ba: 1e-3 * G0, bi: 0.1e-3 * G0, eg: 1 * D2R / 3600, gi: 0.3 * D2R / 3600, arw: 0.05 * D2R / 60, vrw: 100e-6 * G0 },
  mem: { n: "Үйлдвэрийн MEMS (AHRS түвшин)", sh: "MEMS", ba: 4e-3 * G0, bi: 0.4e-3 * G0, eg: 10 * D2R / 3600, gi: 3 * D2R / 3600, arw: 0.3 * D2R / 60, vrw: 300e-6 * G0 },
};
const NV_HAL = { enr: [3704, "Маршрут (en-route) 2 NM"], ter: [1852, "Терминал 1 NM"], npa: [556, "Нарийн бус ойртолт (NPA) 0.3 NM"] };
const NV_NS = 11, NV_SMAX = 12, NV_TD = [], NV_LAM = []; // RAIM: T_d (P_FA 10⁻⁵) ба λ (P_MD 10⁻³), k = 1..8 — эхний nav үүсэхэд тооцоолно
M.nav = (X) => {
  const P = X.p, NT = 2000, MX = -1.4, MZ = 0.2, MW = 11.6, MD = 5.6, KM = 1600e3 / MW, OX = MX + MW / 2 - 0.7, OZ = MZ - 0.2, ust = { box: null, k: {} };
  const x = new Float64Array(NV_NS), xh = new Float64Array(NV_NS), Pk = new Float64Array(121), Fk = new Float64Array(121), T1 = new Float64Array(121), Kg = new Float64Array(22), Qd = new Float64Array(NV_NS), tv = new Float64Array(NV_NS);
  const b0 = new Float64Array(4), bgm = new Float64Array(4), buf = new Float32Array(NT * 6), HI = new Float32Array(600 * 12);
  const Hs = Array.from({ length: NV_SMAX }, () => new Float64Array(4)), Aq = new Float64Array(4 * NV_SMAX), Ax = new Float64Array(4 * NV_SMAX), G4 = new Float64Array(16), G8 = new Float64Array(32), Gi = new Float64Array(16);
  const yv = new Float64Array(NV_SMAX), idx = new Int32Array(NV_SMAX), idx2 = new Int32Array(NV_SMAX), res = new Float64Array(NV_SMAX), x4 = new Float64Array(4);
  if (!NV_TD.length) for (let k = 1; k <= 8; k++) { NV_TD[k] = chi2inv(1 - 1e-5, k); NV_LAM[k] = ncLam(NV_TD[k], k, 1e-3); } // бисекц ~0.4–1 с — модульд нэг удаа (T_d 19.51…37.33, λ 56.36…76.06)
  const TD = NV_TD, LAM = NV_LAM;
  let seed = newSeed(), r = rng(seed), S = null, sats = [], Kx = 1, nB = 0, nH = 0, run = 1, used = 0, geo = { n: 0, hpl: Infinity, slope: 0 };
  const gUI = gate(4), gV = gate(10), gS = gate(5);
  const gr = () => NV_GR[P.gr] || NV_GR.nav;
  /* ---- 3D: газрын зураг ---- */
  X.add(X.box(MW + 0.3, 0.12, MD + 0.3, "#1f2937", { r: 0.6 }), MX, 0, MZ);
  const [mcv, mc] = canvas(1024, 494);
  (() => {
    const W = 1024, H = 494, rr = rng(77); mc.fillStyle = "#24331f"; mc.fillRect(0, 0, W, H);
    for (let i = 0; i < 64; i++) for (let j = 0; j < 31; j++) { const v = 0.5 + 0.5 * Math.sin(i * 0.31 + j * 0.17) * Math.cos(i * 0.07 - j * 0.29) + 0.25 * rr(); mc.fillStyle = `rgba(${150 + v * 60},${140 + v * 50},${90 + v * 30},${0.12 + 0.18 * v})`; mc.fillRect(i * 16, j * 16, 16, 16); }
    const pxE = (e) => (OX - MX + MW / 2 + e / KM) / MW * W, pzN = (n) => (OZ - MZ + MD / 2 - n / KM) / MD * H;
    mc.strokeStyle = "rgba(226,232,240,0.28)"; mc.lineWidth = 1.5;
    for (let d = -24; d <= 4; d++) { const X0 = pxE(d * 74.9e3); mc.beginPath(); mc.moveTo(X0, 0); mc.lineTo(X0, H); mc.stroke(); if (d % 2 === 0) txt(mc, `${106.8 + d}°E`, X0 + 4, H - 14, { f: F(16, 700), c: "#cbd5e1" }); }
    for (let d = -3; d <= 3; d++) { const Y0 = pzN(d * 111.2e3); mc.beginPath(); mc.moveTo(0, Y0); mc.lineTo(W, Y0); mc.stroke(); txt(mc, `${nf(47.65 + d, 2)}°N`, 6, Y0 - 11, { f: F(16, 700), c: "#cbd5e1" }); }
    mc.strokeStyle = "#60a5fa"; mc.lineWidth = 3; mc.beginPath(); for (let i = 0; i <= 40; i++) { const e = -i * 12e3, n = -30e3 + 18e3 * Math.sin(i * 0.4); i ? mc.lineTo(pxE(e), pzN(n)) : mc.moveTo(pxE(e), pzN(n)); } mc.stroke();
    mc.fillStyle = "#fde047"; mc.beginPath(); mc.arc(pxE(0), pzN(0), 7, 0, TAU); mc.fill(); txt(mc, "ZMCK", pxE(0) + 10, pzN(0) - 14, { f: F(20, 800), c: "#fde047" });
    mc.fillStyle = "#f8fafc"; mc.beginPath(); mc.arc(pxE(-18e3), pzN(45e3), 6, 0, TAU); mc.fill(); txt(mc, "Улаанбаатар", pxE(-18e3) - 130, pzN(45e3) - 4, { f: F(18, 700), c: "#f8fafc" });
    txt(mc, "Сургалтын зураг: 1 дм ≈ 138 км · маршрут зохиомол", 14, 22, { f: F(18, 700), c: "#e2e8f0" });
  })();
  const mtex = ctex(mcv), mapM = new T.Mesh(new T.PlaneGeometry(MW, MD), new T.MeshBasicMaterial({ map: mtex, toneMapped: false })); mapM.rotation.x = -Math.PI / 2; mapM.position.set(MX, 0.125, MZ); X.g.add(mapM);
  X.tag(mapM, "Газрын зураг (сургалтын): цагаан — жинхэнэ зам, улаан — цэвэр INS, ногоон — GPS/INS нэгтгэл; алдааг томруулж харуулна");
  const lT = bline(X, NT, "#f8fafc"), lF = bline(X, NT, "#ef4444"), lH = bline(X, NT, "#22c55e");
  const ac = jet(X, { s: 0.55, c: "#f8fafc", c2: "#2563eb" }); X.g.add(ac.g); X.tag(ac.g, "Онгоц (жинхэнэ байрлал)");
  const mkF = X.sphere(0.07, own(X, "#ef4444", { e: "#ef4444", ei: 0.6 })), mkH = X.sphere(0.07, own(X, "#22c55e", { e: "#22c55e", ei: 0.6 })); X.g.add(mkF, mkH);
  const ell = bline(X, 49, "#22c55e", { loop: true }); for (let i = 0; i < 49; i++) ell.set(i, Math.cos(i / 48 * TAU), 0, Math.sin(i / 48 * TAU)); ell.n(48);
  const mapLbl = X.label("", [MX - MW / 2 + 1.6, 0.4, MZ + MD / 2 - 0.25]);
  /* ---- дагуулууд: Sprite + харагдах шугам ---- */
  const dtx = dotTex("#e0f2fe"), sprM = [], sprS = [];
  for (let i = 0; i < NV_SMAX; i++) { const m = new T.SpriteMaterial({ map: dtx, color: X.col("#38bdf8"), transparent: true, depthWrite: false }); const sp = new T.Sprite(m); sp.scale.set(0.5, 0.5, 1); X.g.add(sp); sprM.push(m); sprS.push(sp); X.tag(sp, "GPS хиймэл дагуул (L1 C/A)"); }
  const losP = new Float32Array(NV_SMAX * 6), losC = new Float32Array(NV_SMAX * 6), losG = new T.BufferGeometry(); losG.setAttribute("position", new T.BufferAttribute(losP, 3)); losG.setAttribute("color", new T.BufferAttribute(losC, 3));
  const los = new T.LineSegments(losG, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55 })); los.frustumCulled = false; X.g.add(los);
  /* ---- инерциал блок (strapdown IMU): 3 цагираг лазер гироскоп, 3 акселерометр ---- */
  const imu = new T.Group(); X.add(imu, 6.5, 0.12, 1.9);
  imu.add(X.rbox(1.5, 0.14, 1.5, 0.05, "#334155", { m: 0.4 }));
  const core = new T.Group(); core.position.y = 0.75; imu.add(core);
  core.add(X.box(0.5, 0.5, 0.5, "#94a3b8", { m: 0.7, r: 0.3 })); core.children[0].position.y = -0.25;
  const rlgM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0.9, r: 0.4 }), rlgG = new T.TorusGeometry(0.42, 0.035, 6, 3);
  [[0, Math.PI / 2, 0], [Math.PI / 2, 0, 0], [0, 0, 0]].forEach(([a, b, c], i) => { const m = new T.Mesh(rlgG, rlgM); m.rotation.set(a, b, c); m.position.set(i === 0 ? 0.3 : 0, i === 1 ? 0.3 : 0, i === 2 ? 0.3 : 0); core.add(m); X.tag(m, ["Цагираг лазер гироскоп X (RLG, Саньякийн эффект)", "Цагираг лазер гироскоп Y (RLG)", "Цагираг лазер гироскоп Z (RLG)"][i]); });
  [[0.38, 0, -0.18], [0, 0.38, -0.18], [-0.18, 0, 0.38]].forEach((p, i) => { const a = X.cyl(0.07, 0.07, 0.16, "#f59e0b", { m: 0.5 }); a.position.set(p[0], p[1] - 0.08, p[2]); if (i === 0) a.rotation.z = Math.PI / 2; if (i === 2) a.rotation.x = Math.PI / 2; core.add(a); X.tag(a, `Акселерометр ${"XYZ"[i]} (сервотой кварц хавтан)`); });
  const glassC = X.box(1.25, 1.3, 1.25, X.glass()); glassC.position.y = 0.06; imu.add(glassC); X.tag(glassC, "Strapdown инерциал хэмжих блок (IMU) — тэнхлэгүүд онгоцны их биед бэхлэгдсэн");
  // INS/GPS дэлгэц ба «алдааны лупа»
  X.add(X.box(0.16, 4.4, 0.16, "#334155", { m: 0.5 }), 6.5, 0, -1.6);
  const scr = X.screen(2.6, 1.55, { px: 512, bg: "#06140d" }); scr.mesh.position.set(6.5, 4.0, -1.5); X.g.add(scr.mesh); X.tag(scr.mesh, "INS/GPS удирдлагын дэлгэц (CDU-ийн POS хуудас маягтай)");
  const lup = X.screen(2.6, 2.1, { px: 512, bg: "#0b1220" }); lup.mesh.position.set(6.5, 2.05, -1.5); X.g.add(lup.mesh); X.tag(lup.mesh, "Алдааны лупа: жинхэнэ байрлалыг төвд (метрээр) — INS, нэгтгэл, GPS-ийн цэг ба 2σ ковариацын эллипс");
  /* ---- дагуулын геометр ---- */
  function makeSats() {
    const n = clamp(+P.ns || 7, 5, 10), q = rng((seed ^ 0x9e3779b9) + n); sats = [];
    for (let i = 0; i < n; i++) sats.push({ prn: 1 + Math.floor(q() * 32), az0: (i / n) * 360 + 25 * q(), el0: i === 0 ? 70 + 10 * q() : 15 + 55 * q(), w: (q() - 0.5) * 0.008, ph: q() * TAU, ex: 0 });
  }
  function satAzEl(s, t) { s.az = wrap360(s.az0 + s.w * t); s.el = clamp(s.el0 + 6 * Math.sin(t / 2400 + s.ph), 8, 86); }
  function inv4(A, out) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) G8[i * 8 + j] = j < 4 ? A[i * 4 + j] : (j - 4 === i ? 1 : 0);
    for (let c = 0; c < 4; c++) {
      let p = c; for (let q = c + 1; q < 4; q++) if (Math.abs(G8[q * 8 + c]) > Math.abs(G8[p * 8 + c])) p = q;
      if (!(Math.abs(G8[p * 8 + c]) > 1e-12)) return false;
      if (p !== c) for (let j = 0; j < 8; j++) { const t = G8[c * 8 + j]; G8[c * 8 + j] = G8[p * 8 + j]; G8[p * 8 + j] = t; }
      const d = G8[c * 8 + c]; for (let j = 0; j < 8; j++) G8[c * 8 + j] /= d;
      for (let q = 0; q < 4; q++) if (q !== c) { const f = G8[q * 8 + c]; if (f) for (let j = 0; j < 8; j++) G8[q * 8 + j] -= f * G8[c * 8 + j]; }
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) out[i * 4 + j] = G8[i * 8 + 4 + j]; return true;
  }
  // ХБК: A = (HᵀH)⁻¹Hᵀ (4 × n), n — ашиглах дагуулын тоо (ix массивын эхний n)
  function lsq(ix, n, A) {
    G4.fill(0); for (let j = 0; j < n; j++) { const h = Hs[ix[j]]; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) G4[a * 4 + b] += h[a] * h[b]; }
    if (!inv4(G4, Gi)) return false;
    for (let j = 0; j < n; j++) { const h = Hs[ix[j]]; for (let a = 0; a < 4; a++) A[a * NV_SMAX + j] = Gi[a * 4] * h[0] + Gi[a * 4 + 1] * h[1] + Gi[a * 4 + 2] * h[2] + Gi[a * 4 + 3] * h[3]; }
    return true;
  }
  function sse(ix, n, A) { for (let a = 0; a < 4; a++) { let v = 0; for (let j = 0; j < n; j++) v += A[a * NV_SMAX + j] * yv[ix[j]]; x4[a] = v; } let s = 0; for (let j = 0; j < n; j++) { const h = Hs[ix[j]], e = yv[ix[j]] - (h[0] * x4[0] + h[1] * x4[1] + h[2] * x4[2] + h[3] * x4[3]); res[ix[j]] = e; s += e * e; } return s; }
  function geometry() {
    used = 0; sats.forEach((s, i) => { satAzEl(s, S.tn); const az = s.az, el = s.el, ce = Math.cos(el * D2R), h = Hs[i]; h[0] = -ce * Math.sin(az * D2R); h[1] = -ce * Math.cos(az * D2R); h[2] = -Math.sin(el * D2R); h[3] = 1; if (!s.ex) idx[used++] = i; });
    geo.n = used; geo.k = used - 4; geo.ok = used >= 4 && lsq(idx, used, Aq);
    let sl = 0; if (geo.ok && used >= 5) for (let j = 0; j < used; j++) { const h = Hs[idx[j]]; const sjj = 1 - (h[0] * Aq[j] + h[1] * Aq[NV_SMAX + j] + h[2] * Aq[2 * NV_SMAX + j] + h[3] * Aq[3 * NV_SMAX + j]); if (sjj > 1e-9) sl = Math.max(sl, Math.hypot(Aq[j], Aq[NV_SMAX + j]) / Math.sqrt(sjj)); }
    geo.slope = sl; geo.hpl = geo.ok && used >= 5 ? sl * (+P.spr || 5) * Math.sqrt(LAM[Math.min(8, used - 4)]) : Infinity; S.tGeo = S.tn;
  }
  // нэг GPS эпох: псевдо зайн алдаа → ХБК байршлын алдаа (N, E), RAIM тест, FDE; ашиглах боломжгүй бол null
  function gpsEpoch() {
    if (S.tn - S.tGeo >= 30 || S.geoDirty) { S.geoDirty = 0; geometry(); }
    if (!geo.ok) { S.rm = { st: "na", T: NaN, hpl: Infinity }; return null; }
    const sp = +P.spr || 5; for (let i = 0; i < sats.length; i++) yv[i] = sp * r.g() + (S.fault && i === S.fi ? +P.fb : 0);
    const n = geo.n, k = n - 4; let s2 = sse(idx, n, Aq) / (sp * sp), A = Aq, st = "ok";
    const hal = (NV_HAL[P.hal] || NV_HAL.enr)[0];
    if (k < 1) st = "na";
    else if (P.raim && s2 > TD[Math.min(8, k)]) {
      st = "alert"; S.det++; if (S.fault && !Number.isFinite(S.detT)) S.detT = S.tn - S.ft0;
      if (k >= 2) {
        let best = -1, bs = Infinity;
        for (let e = 0; e < n; e++) { let m = 0; for (let j = 0; j < n; j++) if (j !== e) idx2[m++] = idx[j]; if (!lsq(idx2, m, Ax)) continue; const v = sse(idx2, m, Ax); if (v < bs) { bs = v; best = idx[e]; } }
        if (best >= 0 && bs / (sp * sp) < TD[Math.min(8, k - 1)]) {
          sats[best].ex = 1; geometry(); sse(idx, geo.n, Aq); A = Aq; st = "excl";
          if (S.fault && best === S.fi && !S.exT) { S.exT = S.tn - S.ft0; raimDone(true); } else if (!S.exT && !S.wx) { S.wx = 1; raimDone(false, best); }
        }
      } else if (S.fault && !S.aT) { S.aT = 1; raimDone(false, -1); }
    } else if (!P.raim) st = "off";
    if (st === "ok" && geo.hpl > hal) st = "hpl";
    S.rm = { st, T: s2, Td: k >= 1 ? TD[Math.min(8, k)] : NaN, hpl: geo.hpl, hal, k };
    // байршлын алдаа (ХБК): x4 = A·y (E, N, U, цаг)
    let dE = 0, dN = 0; for (let j = 0; j < geo.n; j++) { dE += A[j] * yv[idx[j]]; dN += A[NV_SMAX + j] * yv[idx[j]]; }
    S.gpsE = Math.hypot(dE, dN);
    return st === "alert" ? null : [dN, dE];
  }
  function raimDone(ok, bad) {
    const nm = sats[S.fi] ? `PRN ${sats[S.fi].prn}` : "—";
    if (ok) { X.result(`<b>RAIM/FDE:</b> ${nm}-д ${nf(+P.fb, 0)} м-ийн гэмтэл оруулсанаас <b>${nf(S.exT, 0)} с</b>-ийн дараа илрүүлж, хасав. Тест статистик SSE/σ² = ${nf(S.rm ? S.rm.T : NaN, 1)} > T_d; хассаны дараа ${geo.n} дагуулаар HPL = <b>${nf(geo.hpl, 0)} м</b> ${geo.hpl <= (NV_HAL[P.hal] || NV_HAL.enr)[0] ? "≤ HAL — бүрэн бүтэн байдал хангагдсан" : "> HAL — энэ үе шатанд GPS-ийг ашиглахгүй"}.`); X.step(6); }
    else if (bad >= 0) X.result(`<b>RAIM:</b> буруу дагуул (PRN ${sats[bad].prn}) хасагдав — гэмтэл бага эсвэл геометр муу үед FDE алдаж болно (хасах тестийн дутуу илүүдэл).`);
    else X.result(`<b>RAIM ALERT:</b> ${sats.length} дагуултай (илүүдэл k = 1) үед гэмтлийг <b>илрүүлж</b> чадна, харин аль нь болохыг тогтоож <b>хасах боломжгүй</b> — GPS-ийг нэгтгэлээс хасаж INS-ээр (coast) нисэв. FDE-д ≥ 6 дагуул хэрэгтэй.`);
    X.row([nf(S.tn / 60, 1), `${gr().sh} · RAIM`, P.gps ? "асаалттай" : "тасарсан", `гэмтэл ${nm}, ${nf(+P.fb, 0)} м`, `илрүүлэлт ${nf(S.detT, 0)} с`, ok ? "хасав (FDE)" : bad >= 0 ? `буруу хасав PRN ${sats[bad].prn}` : "ALERT", "—", `HPL ${nf(geo.hpl, 0)} м`]);
  }
  /* ---- Калман: F = I + A·dt (11 төлөв) ---- */
  function buildF(c, s, dt) {
    Fk.fill(0); for (let i = 0; i < NV_NS; i++) Fk[i * 12] = 1;
    const a = (i, j, v) => { Fk[i * NV_NS + j] += v * dt; };
    a(0, 1, 1); a(1, 2, -G0); a(1, 6, S.fE); a(1, 7, c); a(1, 8, -s); a(2, 1, 1 / RE); a(2, 6, OMN); a(2, 9, s); a(2, 10, c);
    a(3, 4, 1); a(4, 5, -G0); a(4, 6, -S.fN); a(4, 7, s); a(4, 8, c); a(5, 4, 1 / RE); a(5, 9, c); a(5, 10, -s);
  }
  function kfPredict() {
    const n = NV_NS;
    for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < n; j++) v += Fk[i * n + j] * xh[j]; tv[i] = v; } xh.set(tv);
    T1.fill(0); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const v = Fk[i * n + k]; if (!v) continue; for (let j = 0; j < n; j++) T1[i * n + j] += v * Pk[k * n + j]; }
    Pk.fill(0); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const v = T1[i * n + k]; if (!v) continue; for (let j = 0; j < n; j++) Pk[i * n + j] += v * Fk[j * n + k]; }
    for (let i = 0; i < n; i++) Pk[i * 12] += Qd[i];
  }
  function kfUpdate(zN, zE) {
    const n = NV_NS, Rm = (+P.rs || 5) ** 2, S00 = Pk[0] + Rm, S01 = Pk[3], S10 = Pk[3 * n], S11 = Pk[3 * n + 3] + Rm, det = S00 * S11 - S01 * S10; if (!(Math.abs(det) > 1e-30)) return;
    const i00 = S11 / det, i01 = -S01 / det, i10 = -S10 / det, i11 = S00 / det, y0 = zN - xh[0], y1 = zE - xh[3];
    // NEES (шинэчлэлийн өмнөх, байршлын хэсэг) — тогтмол шүүлтүүрт ≈ 2
    const e0 = x[0] - xh[0], e1 = x[3] - xh[3], pd = Pk[0] * Pk[3 * n + 3] - Pk[3] * Pk[3 * n]; if (pd > 0) { const ne = (e0 * e0 * Pk[3 * n + 3] - 2 * e0 * e1 * Pk[3] + e1 * e1 * Pk[0]) / pd; S.nees += (clamp(ne, 0, 1e4) - S.nees) / 300; }
    for (let i = 0; i < n; i++) { const a = Pk[i * n], b = Pk[i * n + 3]; Kg[i * 2] = a * i00 + b * i10; Kg[i * 2 + 1] = a * i01 + b * i11; }
    for (let i = 0; i < n; i++) xh[i] += Kg[i * 2] * y0 + Kg[i * 2 + 1] * y1;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) T1[i * n + j] = Pk[i * n + j] - Kg[i * 2] * Pk[j] - Kg[i * 2 + 1] * Pk[3 * n + j];
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { const v = 0.5 * (T1[i * n + j] + T1[j * n + i]); Pk[i * n + j] = Pk[j * n + i] = v; }
  }
  function setQ() {
    const G = gr(), q = 10 ** (+P.qs || 0); Qd.fill(0);
    Qd[1] = Qd[4] = G.vrw * G.vrw * q; Qd[2] = Qd[5] = G.arw * G.arw * q; Qd[7] = Qd[8] = G.bi * G.bi * 2 / 3600 * q; Qd[9] = Qd[10] = G.gi * G.gi * 2 / 3600 * q;
  }
  /* ---- эхлүүлэх, тэгшилгээ ---- */
  function init(fresh) {
    if (fresh) seed = newSeed(); r = rng(seed); const G = gr();
    for (let i = 0; i < 4; i++) { b0[i] = (i < 2 ? G.ba : G.eg) * r.g(); bgm[i] = (i < 2 ? G.bi : G.gi) * r.g(); }
    x.fill(0); xh.fill(0); Pk.fill(0); nB = 0; nH = 0; Kx = 1; makeSats(); sats.forEach((s) => (s.ex = 0));
    S = { ph: "align", t: 0, ta: 0, tn: 0, N: 0, E: 0, H: 290 * D2R, V: 0, fN: 0, fE: 0, nees: 2, lp: [0, 0], lq: [0, 0], dir: [0, 0], mx: [[], []], tLp: 0, Tsch: NaN,
      al: null, tGeo: -1e9, geoDirty: 1, tSamp: -1e9, tPlot: -1e9, fault: 0, fi: -1, ft0: 0, det: 0, detT: NaN, exT: 0, aT: 0, rm: null, gpsE: NaN, out0: -1, outF: 0, outH: 0, lastGps: 1, end: 0 };
    setQ(); X.plotClear(); lT.n(0); lF.n(0); lH.n(0); geometry();
  }
  function finishAlign() {
    const G = gr(), Ta = Math.max(60, S.ta), c = Math.cos(S.H), s = Math.sin(S.H), n = NV_NS;
    for (let i = 0; i < 4; i++) x[7 + i] = b0[i] + bgm[i];
    const bN = x[7] * c - x[8] * s, bE = x[7] * s + x[8] * c, eE = x[9] * s + x[10] * c, sv = G.vrw / G0 / Math.sqrt(Ta), sa = G.arw / OMN / Math.sqrt(Ta);
    x[0] = x[1] = x[3] = x[4] = 0; x[2] = bN / G0 + sv * r.g(); x[5] = bE / G0 + sv * r.g();
    let psi = -eE / OMN + sa * r.g(), mag = false; if (Math.abs(psi) > 3 * D2R) { psi = 1.5 * D2R * r.g(); mag = true; } x[6] = psi;
    // анхны ковариац: тэгшилгээ нь акселерометрийн хазайлтыг хазайлтын өнцөгт, «зүүн» гироскопын хазайлтыг ψ-д шингээдэг тул хамааралтай
    const sb2 = G.ba * G.ba + G.bi * G.bi, se2 = G.eg * G.eg + G.gi * G.gi; xh.fill(0); Pk.fill(0);
    const set = (i, j, v) => { Pk[i * n + j] = v; Pk[j * n + i] = v; };
    set(0, 0, 9); set(3, 3, 9); set(1, 1, 0.01); set(4, 4, 0.01); set(7, 7, sb2); set(8, 8, sb2); set(9, 9, se2); set(10, 10, se2);
    set(2, 2, sb2 / G0 / G0 + sv * sv); set(5, 5, sb2 / G0 / G0 + sv * sv); set(2, 7, c * sb2 / G0); set(2, 8, -s * sb2 / G0); set(5, 7, s * sb2 / G0); set(5, 8, c * sb2 / G0);
    if (mag) set(6, 6, (1.5 * D2R) ** 2); else { set(6, 6, se2 / OMN / OMN + sa * sa); set(6, 9, -s * se2 / OMN); set(6, 10, -c * se2 / OMN); }
    S.al = { th: Math.hypot(x[2], x[5]), psi, mag, Ta }; S.ph = "nav"; S.tn = 0; S.geoDirty = 1; X.step(0);
    X.row(["0", `${G.sh} · тэгшилгээ ${nf(Ta / 60, 1)} мин`, "—", `φ₀ = ${nf(S.al.th / D2R * 3600, 1)}″`, mag ? "ψ₀ соронзон (±2°)" : `ψ₀ = ${nf(psi * R2D, 3)}°`, `ψ σ ${nf(Math.sqrt(Pk[6 * 12]) * R2D, 3)}°`, "—", mag ? "ГИРОКОМПАС БОЛОМЖГҮЙ" : "ALIGN → NAV"]);
    if (mag) X.note("Гироскопын хазайлт Дэлхийн эргэлтийн хурднаас (15°/ц·cos φ) их — гирокомпасжуулалт боломжгүй, курсийг соронзон эх үүсвэрээс авав", true);
  }
  /* ---- нислэгийн замнал (жинхэнэ) ---- */
  function traj(dt) {
    if (P.sc === "gnd" || S.ph !== "nav") { S.V = 0; S.fN = S.fE = 0; return; }
    let al = 0; if (S.tn > 60 && S.V < 225) { al = 2.5; S.V = Math.min(225, S.V + al * dt); }
    const hd = (S.tn < 600 ? 290 : Math.floor((S.tn - 600) / 5400) % 2 === 0 ? 265 : 85) * D2R;
    let dH = wrapPi(hd - S.H); if (Math.abs(dH) > Math.PI - 0.05) dH = Math.abs(dH);
    const w = S.V > 60 ? clamp(dH / dt, -1.5 * D2R, 1.5 * D2R) : 0; S.H = (S.H + w * dt + TAU) % TAU;
    const c = Math.cos(S.H), s = Math.sin(S.H), acn = S.V * w; S.fN = al * c - acn * s; S.fE = al * s + acn * c; S.N += S.V * c * dt; S.E += S.V * s * dt;
  }
  /* ---- 1 с-ийн алхам ---- */
  function step() {
    const dt = 1, G = gr();
    if (S.ph === "align") { S.ta += dt; S.t += dt; if (S.ta >= (+P.ta || 10) * 60) finishAlign(); return; }
    traj(dt); S.t += dt; S.tn += dt;
    const c = Math.cos(S.H), s = Math.sin(S.H), ea = Math.exp(-dt / 3600), sq = Math.sqrt(1 - ea * ea);
    for (let i = 0; i < 4; i++) { bgm[i] = bgm[i] * ea + (i < 2 ? G.bi : G.gi) * sq * r.g(); x[7 + i] = b0[i] + bgm[i]; }
    const bN = x[7] * c - x[8] * s, bE = x[7] * s + x[8] * c, eN = x[9] * c - x[10] * s, eE = x[9] * s + x[10] * c, sv = G.vrw * Math.sqrt(dt), sa = G.arw * Math.sqrt(dt);
    const aN = -G0 * x[2] + x[6] * S.fE + bN, aE = -G0 * x[5] - x[6] * S.fN + bE;
    x[1] += aN * dt + sv * r.g(); x[4] += aE * dt + sv * r.g(); x[0] += x[1] * dt; x[3] += x[4] * dt;
    x[2] += (x[1] / RE + eE + OMN * x[6]) * dt + sa * r.g(); x[5] += (x[4] / RE + eN) * dt + sa * r.g();
    for (let i = 0; i < NV_NS; i++) if (!Number.isFinite(x[i])) x[i] = 0;
    buildF(c, s, dt); kfPredict();
    let used_ = false;
    if (P.gps) { const z = gpsEpoch(); if (z) { kfUpdate(x[0] - z[0], x[3] - z[1]); used_ = true; } } else { S.rm = null; S.gpsE = NaN; }
    for (let i = 0; i < NV_NS; i++) if (!Number.isFinite(xh[i])) { xh.fill(0); break; }
    // GPS тасрах / сэргэх
    if (!used_ && S.lastGps) { S.out0 = S.tn; S.outF = Math.hypot(x[0], x[3]); S.outH = Math.hypot(x[0] - xh[0], x[3] - xh[3]); }
    if (used_ && !S.lastGps && S.out0 >= 0 && S.tn - S.out0 > 60) outageEnd();
    S.lastGps = used_;
    schuler();
    if (S.tn - S.tSamp >= 20) { S.tSamp = S.tn; sample(); }
    if (S.tn - S.tPlot >= 30) { S.tPlot = S.tn; hist(); }
    if (S.tn >= 8 * 3600 && !S.end) { S.end = 1; run = 0; X.note("8 цагийн нислэг дууслаа — «Эхнээс»-ээр дахин эхлүүлнэ"); }
  }
  function outageEnd() {
    const dur = S.tn - S.out0, he = Math.hypot(x[0] - xh[0], x[3] - xh[3]), fe = Math.hypot(x[0], x[3]);
    X.row([nf(S.tn / 60, 1), `${gr().sh} · GPS тасалдал ${nf(dur / 60, 1)} мин`, "сэргэв", nf(fe, 0), `${nf(he, 1)} (эхэнд ${nf(S.outH, 1)})`, nf(2 * Math.sqrt(Pk[0] + Pk[36]), 1), nf(S.nees, 2), S.rm ? S.rm.st : "—"]);
    X.result(`<b>GPS тасралт ${nf(dur / 60, 1)} мин:</b> нэгтгэсэн шийд INS-ээр «coast» хийж, хэвтээ алдаа <b>${nf(he, 0)} м</b> болж өсөв (ижил хугацаанд цэвэр INS ${nf(fe - S.outF, 0)} м-ээр өөрчлөгдсөн). Калман хазайлтыг (b, ε, ψ) өмнө нь тооцоолсон тул «coast» нь цэвэр INS-ээс сайн; сэргэх мөчид нэг алхмаар буцаж нийлнэ.`);
    X.step(4);
  }
  function schuler() {
    S.lp[0] += (x[1] - S.lp[0]) / 90; S.lp[1] += (x[4] - S.lp[1]) / 90;
    if (S.tn - S.tLp < 60) return; S.tLp = S.tn;
    for (let ch = 0; ch < 2; ch++) {
      const d = S.lp[ch] - S.lq[ch]; S.lq[ch] = S.lp[ch]; if (Math.abs(d) < 1e-7) continue;
      const sg = Math.sign(d); if (S.dir[ch] > 0 && sg < 0) { const L = S.mx[ch]; if (!L.length || S.tn - L[L.length - 1] > 50 * 60) L.push(S.tn); } S.dir[ch] = sg;
    }
    const per = []; S.mx.forEach((L) => { for (let i = 1; i < L.length; i++) per.push(L[i] - L[i - 1]); });
    if (per.length && per.length !== S.nPer) {
      S.nPer = per.length; const m = per.reduce((a, b) => a + b, 0) / per.length; S.Tsch = m;
      X.row([nf(S.tn / 60, 1), `${gr().sh} · Шулер`, P.gps ? "асаалттай" : "тасарсан", `δv-ийн оргилуудын хоорондох ${per.length} үе`, `T = ${nf(m / 60, 1)} мин`, `онол ${nf(TSCH / 60, 2)} мин`, "—", `зөрүү ${nf((m - TSCH) / TSCH * 100, 1)} %`]);
      X.result(`<b>Шулерийн үе:</b> цэвэр INS-ийн хурдны алдааны (δv) оргилуудын хооронд <b>${nf(m / 60, 1)} мин</b> (${per.length} үе). Онол: T = 2π√(R/g) = 2π√(6.371·10⁶ / 9.807) = <b>${nf(TSCH / 60, 2)} мин</b> — Дэлхийн радиустай тэнцүү урттай дүүжингийн үе. Хэвтээ сувгийн алдаа энэ давтамжтай хэлбэлзэж, гироскопын хазайлт ε-ийн хэсэг нь R·ε хурдтай шугамаар өснө.`);
      X.step(1);
    }
  }
  function sample() {
    if (nB >= NT) { buf.copyWithin(0, 6); nB = NT - 1; }
    const o = nB * 6; buf[o] = S.N; buf[o + 1] = S.E; buf[o + 2] = x[0]; buf[o + 3] = x[3]; buf[o + 4] = x[0] - xh[0]; buf[o + 5] = x[3] - xh[3]; nB++;
    const want = wantK(); if (want !== Kx) relines(want); else { lineAt(nB - 1); lT.n(nB); lF.n(nB); lH.n(nB); }
  }
  function wantK() {
    if (P.kx !== "auto") return +P.kx || 1;
    let mx = 1; for (let i = 0; i < nB; i++) mx = Math.max(mx, Math.hypot(buf[i * 6 + 2], buf[i * 6 + 3]));
    const raw = 1.6 * KM / mx, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return clamp((m >= 5 ? 5 : m >= 2 ? 2 : 1) * p, 1, 1e5);
  }
  function relines(k) { Kx = k; for (let i = 0; i < nB; i++) lineAt(i); lT.n(nB); lF.n(nB); lH.n(nB); }
  const mX = (e) => OX + e / KM, mZ = (n) => OZ - n / KM;
  function lineAt(i) { const o = i * 6; lT.set(i, mX(buf[o + 1]), 0.16, mZ(buf[o])); lF.set(i, mX(buf[o + 1] + Kx * buf[o + 3]), 0.19, mZ(buf[o] + Kx * buf[o + 2])); lH.set(i, mX(buf[o + 1] + Kx * buf[o + 5]), 0.22, mZ(buf[o] + Kx * buf[o + 4])); }
  function hist() {
    if (nH >= 600) { HI.copyWithin(0, 12); nH = 599; }
    const o = nH * 12, hal = (NV_HAL[P.hal] || NV_HAL.enr)[0], rm = S.rm;
    HI[o] = S.tn / 60; HI[o + 1] = Math.hypot(x[0], x[3]); HI[o + 2] = Math.hypot(x[0] - xh[0], x[3] - xh[3]); HI[o + 3] = 2 * Math.sqrt(Math.max(0, Pk[0] + Pk[36])); HI[o + 4] = fin(S.gpsE, NaN);
    HI[o + 5] = x[0] / 1000; HI[o + 6] = x[3] / 1000; HI[o + 7] = x[1]; HI[o + 8] = rm ? fin(rm.T, NaN) : NaN; HI[o + 9] = rm ? fin(rm.Td, NaN) : NaN; HI[o + 10] = rm && Number.isFinite(rm.hpl) ? rm.hpl / 100 : NaN; HI[o + 11] = hal / 100; nH++;
    plotRow(nH - 1);
  }
  const pl = (s, t, v, lgv) => { if (Number.isFinite(v)) X.plot(s, t, lgv ? +Math.max(v, 0.01).toPrecision(4) : +v.toFixed(4)); };
  function plotRow(i) {
    const o = i * 12, t = +HI[o].toFixed(2), ch = P.ch || "err";
    if (ch === "err") { pl(0, t, HI[o + 1], 1); pl(1, t, HI[o + 2], 1); pl(2, t, HI[o + 3], 1); pl(3, t, HI[o + 4], 1); }
    else if (ch === "sch") { pl(0, t, HI[o + 5]); pl(1, t, HI[o + 6]); pl(2, t, HI[o + 7]); }
    else { pl(0, t, HI[o + 8], 1); pl(1, t, HI[o + 9], 1); pl(2, t, HI[o + 10], 1); pl(3, t, HI[o + 11], 1); }
  }
  function chartFor(k) {
    if (k === "sch") return { x: "t, мин", y: "δp, км · δv, м/с", type: "line", series: [{ n: "δp_N, км (цэвэр INS)", c: "#dc2626" }, { n: "δp_E, км", c: "#7c3aed" }, { n: "δv_N, м/с", c: "#f59e0b" }] };
    if (k === "raim") return { x: "t, мин", y: "SSE/σ², HPL/100 м (лог)", type: "line", logy: true, series: [{ n: "Тест статистик SSE/σ²", c: "#2563eb" }, { n: "Босго T_d (P_FA 10⁻⁵)", c: "#dc2626" }, { n: "HPL ÷ 100, м", c: "#16a34a" }, { n: "HAL ÷ 100, м", c: "#f59e0b" }] };
    return { x: "t, мин", y: "Хэвтээ алдаа, м (лог)", type: "line", logy: true, series: [{ n: "Цэвэр INS", c: "#dc2626" }, { n: "GPS/INS нэгтгэл", c: "#16a34a" }, { n: "Нэгтгэлийн 2σ", c: "#94a3b8" }, { n: "GPS (ХБК) алдаа", c: "#2563eb" }] };
  }
  /* ---- дүрслэл ---- */
  function vis() {
    const ax = mX(S.E), az = mZ(S.N); ac.g.position.set(ax, 0.42, az); orient(ac.g, S.H - Math.PI / 2, 0, 0);
    const hx = mX(S.E + Kx * (x[3] - xh[3])), hz = mZ(S.N + Kx * (x[0] - xh[0])); mkF.position.set(mX(S.E + Kx * x[3]), 0.2, mZ(S.N + Kx * x[0])); mkH.position.set(hx, 0.24, hz);
    // 2σ эллипс: байршлын 2×2 ковариацын хувийн утга
    const a = Pk[0], b = Pk[3], d = Pk[36], tr = (a + d) / 2, q = Math.sqrt(Math.max(0, (a - d) * (a - d) / 4 + b * b)), l1 = Math.max(0, tr + q), l2 = Math.max(0, tr - q), ang = 0.5 * Math.atan2(2 * b, a - d);
    const ke = Math.max(Kx, 0.25 * KM / Math.max(1, 2 * Math.sqrt(l1)));
    ell.line.position.set(hx, 0.26, hz); ell.line.rotation.y = ang; ell.line.scale.set(Math.max(1e-4, 2 * Math.sqrt(l2) * ke / KM), 1, Math.max(1e-4, 2 * Math.sqrt(l1) * ke / KM)); ell.line.visible = S.ph === "nav";
    const lt = `Алдааны томруулалт ×${Kx >= 1000 ? (Kx / 1000) + "k" : Kx} ${S.ph === "nav" ? ` · эллипс ×${nf(ke, 0)}` : ""}`; if (lt !== S.lt) { S.lt = lt; mapLbl.set(lt); }
    core.rotation.y = -(S.H - Math.PI / 2); rlgM.emissiveIntensity = 0.6 + 0.4 * Math.sin(S.t * 0.7);
    const CX = MX, CZ = MZ;
    sats.forEach((s, i) => {
      satAzEl(s, S.tn); const ce = Math.cos(s.el * D2R), R = 6.2, px = CX + R * ce * Math.sin(s.az * D2R), py = 0.6 + R * Math.sin(s.el * D2R), pz = CZ - R * ce * Math.cos(s.az * D2R);
      sprS[i].visible = true; sprS[i].position.set(px, py, pz);
      const bad = S.fault && i === S.fi, cr = s.ex ? 0.45 : bad ? 0.94 : P.gps ? 0.22 : 0.4, cg = s.ex ? 0.47 : bad ? 0.27 : P.gps ? 0.74 : 0.42, cb = s.ex ? 0.5 : bad ? 0.27 : P.gps ? 0.97 : 0.45, o = i * 6;
      sprM[i].color.setRGB(cr, cg, cb);
      losP[o] = ax; losP[o + 1] = 0.45; losP[o + 2] = az; losP[o + 3] = px; losP[o + 4] = py; losP[o + 5] = pz;
      losC[o] = losC[o + 3] = cr; losC[o + 1] = losC[o + 4] = cg; losC[o + 2] = losC[o + 5] = cb;
    });
    for (let i = sats.length; i < NV_SMAX; i++) { sprS[i].visible = false; losP.fill(0, i * 6, i * 6 + 6); }
    losG.attributes.position.needsUpdate = true; losG.attributes.color.needsUpdate = true; los.visible = !!P.gps && S.ph === "nav";
  }
  function screens() {
    const G = gr(), rm = S.rm;
    scr.set((c, W, H) => {
      txt(c, S.ph === "align" ? "ALIGN" : "NAV", 16, 26, { f: FM(24), c: S.ph === "align" ? "#fde047" : "#4ade80" }); txt(c, `${G.sh}`, W - 14, 26, { f: F(18, 700), c: "#a7f3d0", a: "right" });
      if (S.ph === "align") { const p = S.ta / ((+P.ta || 10) * 60); txt(c, `Тэгшилгээ ${nf(S.ta / 60, 1)} / ${+P.ta || 10} мин`, 16, 70, { f: FM(20), c: "#e2e8f0" }); c.fillStyle = "#1e293b"; c.fillRect(16, 96, W - 32, 22); c.fillStyle = "#fde047"; c.fillRect(16, 96, (W - 32) * clamp(p, 0, 1), 22); txt(c, "Онгоц хөдөлгөөнгүй — g ба Ω-г хэмжинэ", 16, 150, { f: F(18, 600), c: "#94a3b8" }); return; }
      const rr = (i, a, b, bad) => { const y = 66 + i * 34; txt(c, a, 16, y, { f: FM(19), c: bad ? "#f87171" : "#e2e8f0" }); txt(c, b, W - 14, y, { f: FM(19), c: "#a7f3d0", a: "right" }); };
      rr(0, `t ${nf(S.tn / 60, 1)} мин`, `HDG ${nf(wrap360(S.H * R2D), 0)}°T  GS ${nf(S.V / KT, 0)} kt`); rr(1, `INS  ${nf(Math.hypot(x[0], x[3]), 0)} м`, `ψ ${nf(x[6] * R2D, 3)}°`);
      rr(2, `HYB  ${nf(Math.hypot(x[0] - xh[0], x[3] - xh[3]), 1)} м`, `2σ ${nf(2 * Math.sqrt(Pk[0] + Pk[36]), 1)} м`);
      rr(3, `GPS ${P.gps ? (rm && rm.st === "alert" ? "RAIM ALERT" : "OK") : "ТАСАРСАН"}`, rm && Number.isFinite(rm.hpl) ? `HPL ${nf(rm.hpl, 0)} м` : "HPL —", !P.gps || (rm && rm.st === "alert"));
      rr(4, `NEES ${nf(S.nees, 2)}`, `Шулер ${Number.isFinite(S.Tsch) ? nf(S.Tsch / 60, 1) + " мин" : "…"}`);
    });
    lup.set((c, W, H) => {
      const s2 = Math.sqrt(Math.max(0, Pk[0] + Pk[36]));
      const span = Math.max(20, 1.25 * Math.max(Math.hypot(x[0] - xh[0], x[3] - xh[3]), 2.2 * s2, P.lz ? Math.hypot(x[0], x[3]) : 0, Number.isFinite(S.gpsE) ? S.gpsE : 0)), sc = (Math.min(W, H) / 2 - 30) / span, cx = W / 2, cy = H / 2 + 8;
      c.strokeStyle = "rgba(148,163,184,0.35)"; c.lineWidth = 1; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(cx + k * span / 2 * sc, 34); c.lineTo(cx + k * span / 2 * sc, H - 6); c.stroke(); c.beginPath(); c.moveTo(6, cy + k * span / 2 * sc); c.lineTo(W - 6, cy + k * span / 2 * sc); c.stroke(); }
      const a = Pk[0], b = Pk[3], d = Pk[36], tr = (a + d) / 2, q = Math.sqrt(Math.max(0, (a - d) * (a - d) / 4 + b * b)), ang = 0.5 * Math.atan2(2 * b, a - d);
      const hx = cx + (x[3] - xh[3]) * sc, hy = cy - (x[0] - xh[0]) * sc;
      c.save(); c.translate(hx, hy); c.rotate(-ang); c.strokeStyle = "#4ade80"; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, Math.max(1, 2 * Math.sqrt(Math.max(0, tr + q)) * sc), Math.max(1, 2 * Math.sqrt(Math.max(0, tr - q)) * sc), Math.PI / 2, 0, TAU); c.stroke(); c.restore();
      c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(cx, cy, 6, 0, TAU); c.fill();
      const dot = (n, ee, col) => { const px = cx + ee * sc, py = cy - n * sc; if (Math.abs(px - cx) > W || Math.abs(py - cy) > H) return; c.fillStyle = col; c.beginPath(); c.arc(px, py, 6, 0, TAU); c.fill(); };
      dot(x[0], x[3], "#ef4444"); dot(x[0] - xh[0], x[3] - xh[3], "#22c55e");
      txt(c, `Лупа: тал ±${nf(span, 0)} м · хойд дээш`, 12, 18, { f: F(17, 700), c: "#e2e8f0" }); txt(c, "● жинхэнэ  ● INS  ● нэгтгэл  ○ 2σ", 12, H - 16, { f: F(16, 600), c: "#94a3b8" });
    });
  }
  /* ---- хажуугийн самбар: тэгшилгээ, RAIM-ийн дагуулын хүснэгт ---- */
  function renderUI() { uiMount(X, `<div style="display:grid;gap:6px;font-size:12.5px;line-height:1.45"><b>Тэгшилгээ ба RAIM</b><div data-al></div><div data-rm style="overflow-x:auto"></div></div>`, () => {}, ust); ust.k = {}; liveUI(); }
  function liveUI() {
    if (!ust.box || !S) return; const G = gr();
    setHTML(ust, "[data-al]", S.al ? `Хазайлтын өнцгийн алдаа φ₀ = <b>${nf(S.al.th * 1e6, 1)} мкрад</b> (≈ b/g = ${nf(G.ba / G0 * 1e6, 0)} мкрад-ын эрэмбэ); азимут ψ₀ = <b>${S.al.mag ? "соронзон, ±1.5°" : nf(S.al.psi * R2D, 3) + "°"}</b> (≈ ε/(Ω·cos φ) = ${nf(G.eg / OMN * R2D, 3)}°), тэгшилгээ ${nf(S.al.Ta / 60, 1)} мин` : `Тэгшилгээ явагдаж байна: ${nf(S.ta / 60, 1)} мин…`);
    const rm = S.rm, sp = +P.spr || 5;
    const rows = sats.map((s, i) => `<tr style="${s.ex ? "color:#94a3b8;text-decoration:line-through" : S.fault && i === S.fi ? "color:#b91c1c" : ""}"><td>${s.prn}</td><td>${nf(s.az ?? 0, 0)}°</td><td>${nf(s.el ?? 0, 0)}°</td><td>${s.ex ? "—" : nf(res[i] / sp, 2)}</td></tr>`).join("");
    setHTML(ust, "[data-rm]", `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr><th>PRN</th><th>Az</th><th>El</th><th>r/σ</th></tr>${rows}</table>` +
      (rm ? `SSE/σ² = <b>${nf(rm.T, 1)}</b>, T_d(k=${rm.k}) = ${nf(rm.Td, 1)}; HPL = <b>${Number.isFinite(rm.hpl) ? nf(rm.hpl, 0) + " м" : "—"}</b>, HAL = ${nf(rm.hal, 0)} м — <b>${({ ok: "бүрэн бүтэн", alert: "ALERT", excl: "гэмтэлтэй дагуул хасагдсан", hpl: "HPL > HAL: RAIM ашиглах боломжгүй", na: "илүүдэлгүй", off: "RAIM унтраалттай" })[rm.st] || rm.st}</b>` : "GPS тасарсан"));
  }
  const I = {
    title: "Инерциал навигаци: INS-ийн алдааны динамик (Шулер), тэгшилгээ, GPS/INS Калманы нэгтгэл ба RAIM",
    goal: "Strapdown <b>INS</b>-ийн мэдрэгчийн алдаа (хазайлт, санамсаргүй тэнүүлэл) байршлын алдаа болж хэрхэн өсөхийг — <b>Шулерийн 84.4 минутын</b> хэлбэлзэл, гироскопын дрифтийн шугаман өсөлтийг — хэмжинэ; <b>тэгшилгээ</b>ний (leveling, гирокомпасжуулалт) хязгаарыг үнэлнэ; <b>GPS/INS сул холболтын Калманы шүүлтүүр</b>ийн Q, R-ыг тааруулж 2σ хүрээ ба NEES-ээр тууштай эсэхийг шалгана; GPS тасрахад «coast» нарийвчлалыг, <b>RAIM</b>-ийн илрүүлэлт, хасалт (FDE), HPL ↔ HAL-ыг туршина.",
    kit: ["Strapdown IMU: 3 цагираг лазер гироскоп (RLG), 3 акселерометр (сургалтын 3 анги)", "GPS L1 C/A хүлээн авагч (5–10 дагуул, псевдо зайн σ 5 эсвэл 33 м)", "Навигацийн компьютер: 11 төлөвт алдааны Калман (δp, δv, φ ×2, ψ, b_x, b_y, ε_x, ε_y)", "Газрын зураг: ZMCK орчим (маршрут зохиомол), алдааны лупа"],
    theory: "<p><b>INS-ийн хэвтээ сувгийн алдаа</b> (орон нутгийн хэвтээ систем, удаан хөдөлгөөн): δṗ = δv; δv̇ = −g·φ + ψ·f_⊥ + b; φ̇ = δv/R + ε (+ Ω·cos L·ψ). Хоёр дахь эрэмбийн систем ω_s = √(g/R) ⇒ <b>T_s = 2π√(R/g) = 84.4 мин</b>. Акселерометрийн хазайлт b: δp = (b/ω_s²)(1 − cos ω_s t), оргил 2bR/g (50 мкg → ≈ 0.64 км); гироскопын хазайлт ε: δv → −R·ε, δp ≈ R·ε·t (0.01°/ц ≈ 1.1 км/ц).</p>" +
      "<p><b>Тэгшилгээ:</b> хөдөлгөөнгүй үед хэвтээ акселерометрээр φ₀ ≈ b/g (хазайлт нь хазайлтын өнцөгт «шингэнэ»), гирокомпасжуулалтаар Дэлхийн эргэлтийн хэвтээ бүрэлдэхүүн Ω·cos L-ээс азимут: ψ₀ ≈ ε_E/(Ω·cos L) + ARW/(Ω·cos L·√T). Ω·cos L = 15.04°/ц·cos 47.65° ≈ 10.1°/ц — үүнээс их хазайлттай MEMS гироскоп гирокомпасжуулж чадахгүй. Эргэлт, хурдатгалын дараа биеийн тэнхлэгийн хазайлт навигацийн тэнхлэгт эргэж, нуугдсан алдаа илэрнэ.</p>" +
      "<p><b>Сул холболтын Калман</b> (алдааны төлөвийн, урагш тэжээлтэй): x̂⁻ = F·x̂, P⁻ = F·P·Fᵀ + Q; z = p_INS − p_GPS, K = P⁻Hᵀ(HP⁻Hᵀ + R)⁻¹, x̂ = x̂⁻ + K(z − Hx̂⁻), P = (I − KH)P⁻. <b>NEES</b> ε = eᵀP⁻¹e-ийн дундаж нь 2 (хэвтээ 2 хэмжээс) байвал шүүлтүүр тууштай; Q, R хэт бага → ε ≫ 2 (хэт итгэлтэй, задрах), хэт их → ε ≪ 2.</p>" +
      "<p><b>RAIM</b> (RTCA DO-208, DO-229): ХБК-ийн үлдэгдэл r = (I − H(HᵀH)⁻¹Hᵀ)·y, тест SSE/σ² ~ χ²(k = N − 4). T_d нь P_FA = 10⁻⁵-аар, P_MD = 10⁻³-аас төвлөрсөн бус параметр λ; slope_i = √(A²_E,i + A²_N,i)/√S_ii, <b>HPL = max slope·σ·√λ</b>. HPL ≤ HAL (маршрут 2 NM, терминал 1 NM, NPA 0.3 NM) үед бүрэн бүтэн байдал баталгаатай. N = 5 — зөвхөн илрүүлэх, N ≥ 6 — хасах (FDE).</p>" +
      "<p class='lab-muted'>Хялбарчлал: Фукогийн хос (−Ω_D) ба босоо суваг, тойрог замын бодит загвар, тропосфер/ионосферийн алдааг тусгаагүй; бүх мэдрэгчийн тоо сургалтын утга.</p>",
    safety: "Бодит онгоцонд INS-ийг тэгшилгээ дуусахаас өмнө хөдөлгөвөл (түлш авах, ачаа ачих үеийн савлалт) курсийн алдаа их болно — ALIGN үед онгоцыг хөдөлгөхгүй, түлхэх тэрэг холбохгүй. IRS-ийг NAV-д шилжүүлэхийн өмнө байршлын (lat/long) оруулгыг хоёр хүн тулгаж шалгана. RAIM ALERT гарвал GPS-ийг тухайн үе шатанд навигацийн үндсэн эх үүсвэр болгохгүй, NOTAM ба RAIM-ийн урьдчилсан таамгийг нислэгээс өмнө шалгана. Энэ загвар бодит нислэгт ашиглагдахгүй.",
    steps: ["Тэгшилгээ хийж φ₀, ψ₀-ыг мэдрэгчийн хазайлттай харьцуулна", "GPS-гүй цэвэр INS-ээр Шулерийн үеийг хэмжинэ (газрын туршилт)", "Мэдрэгчийн гурван ангийн нэг цагийн дрифтийг харьцуулна", "GPS/INS нэгтгэлд 2σ хүрээ, ковариацын эллипсийг ажиглана", "GPS-ийг тасалж «coast» нарийвчлалыг хэмжинэ", "Q, R-ыг өөрчилж NEES ≈ 2 эсэхийг шалгана", "RAIM: дагуулд гэмтэл оруулж илрүүлэх, хасах, HPL ↔ HAL"],
    params: [
      { k: "gr", n: "Мэдрэгчийн анги", opts: Object.entries(NV_GR).map(([k, v]) => [k, v.n]), v: "nav" },
      { k: "sc", n: "Хувилбар", opts: [["fly", "Нислэг: ZMCK → баруун → буцах"], ["gnd", "Газрын туршилт: зогсоол дээр NAV"]], v: "fly" },
      { k: "ta", n: "Тэгшилгээний хугацаа", u: "мин", min: 1, max: 15, step: 1, v: 10 },
      { k: "tx", n: "Хугацааны хурдасгал", opts: [[60, "×60"], [300, "×300"], [600, "×600"], [1200, "×1200"]], v: 300 },
      { k: "gps", n: "GPS хэмжилт (нэгтгэл)", bool: true, v: true },
      { k: "rs", n: "Калманы R: GPS байршлын σ", u: "м", min: 1, max: 60, step: 1, v: 5 },
      { k: "qs", n: "Калманы Q-ийн масштаб (10^x)", min: -3, max: 3, step: 0.5, v: 0, fmt: (v) => "×" + (10 ** v >= 1 ? (10 ** v).toFixed(0) : (10 ** v).toPrecision(1)) },
      { k: "ns", n: "Харагдах дагуулын тоо", min: 5, max: 10, step: 1, v: 7 },
      { k: "spr", n: "Псевдо зайн σ (UERE)", opts: [[5, "5 м (SA-гүй, сургалтын)"], [33, "33 м (DO-208, SA-тэй үе)"]], v: 5 },
      { k: "raim", n: "RAIM / FDE идэвхтэй", bool: true, v: true },
      { k: "fb", n: "Дагуулын гэмтлийн хэмжээ", u: "м", min: 10, max: 400, step: 10, v: 150 },
      { k: "hal", n: "Нислэгийн үе шат (HAL)", opts: Object.entries(NV_HAL).map(([k, v]) => [k, v[1]]), v: "ter" },
      { k: "kx", n: "Зураг дээрх алдааны томруулалт", opts: [["auto", "Автомат"], [1, "×1"], [10, "×10"], [100, "×100"], [1000, "×1000"]], v: "auto" },
      { k: "lz", n: "Лупад цэвэр INS-ийг багтаах", bool: true, v: false },
      { k: "ch", n: "График", opts: [["err", "Хэвтээ алдаа (лог)"], ["sch", "Шулер: δp_N, δp_E, δv_N"], ["raim", "RAIM: SSE/σ², T_d, HPL"]], v: "err" },
    ],
    actions: [{ k: "align", n: "Шинээр тэгшилгээ (ALIGN → NAV)", icon: "reset", pri: true }, { k: "run", n: "Түр зогсоох / үргэлжлүүлэх", icon: "pause" }, { k: "gpsT", n: "GPS таслах / залгах", icon: "zap" },
      { k: "fault", n: "Дагуулын гэмтэл оруулах / арилгах", icon: "bolt" }, { k: "rec", n: "Төлөв бүртгэх", icon: "rec" }],
    chart: chartFor("err"),
    cols: ["t, мин", "Анги · үйлдэл", "GPS", "|δp| INS, м", "|δp| нэгтгэл, м", "2σ, м", "NEES", "RAIM / дүгнэлт"],
    view: { pos: [0.4, 10.5, 12.5], target: [0.2, 1.4, 0] },
    reset() { init(false); run = 1; renderUI(); X.result(null); vis(); screens(); },
    onParam(k) {
      if (!S) return;
      if (k === "gr" || k === "sc") { init(false); renderUI(); X.note("Анги/хувилбар солигдов — шинээр тэгшилгээ эхэллээ"); return; }
      if (k === "qs") setQ();
      if (k === "ns") { makeSats(); S.geoDirty = 1; S.fi = -1; S.fault = 0; }
      if (k === "spr" || k === "hal") S.geoDirty = 1;
      if (k === "kx") relines(wantK());
      if (k === "ch") { X.chartCfg(chartFor(P.ch)); for (let i = 0; i < nH; i++) plotRow(i); }
      if (k === "gps") X.act("gpsT", { on: !P.gps });
    },
    onAction(k) {
      if (!S) return;
      if (k === "align") { init(true); run = 1; renderUI(); X.result(null); }
      else if (k === "run") { run = run ? 0 : 1; X.act("run", { on: !run }); }
      else if (k === "gpsT") { X.setParam("gps", !P.gps); X.act("gpsT", { on: !P.gps }); X.note(P.gps ? "GPS залгагдав" : "GPS тасарлаа — нэгтгэл INS-ээр «coast» хийнэ", !P.gps); }
      else if (k === "fault") {
        if (S.fault) { S.fault = 0; sats.forEach((s) => (s.ex = 0)); S.geoDirty = 1; X.note("Гэмтэл арилгав, бүх дагуул ашиглагдана"); return; }
        if (S.ph !== "nav") { X.note("Эхлээд тэгшилгээ дуусах ёстой", true); return; }
        S.fault = 1; S.fi = sats.length > 1 ? 1 + Math.floor(r() * (sats.length - 1)) : 0; S.ft0 = S.tn; S.detT = NaN; S.exT = 0; S.aT = 0; S.wx = 0; S.det = 0;
        X.note(`PRN ${sats[S.fi].prn}: псевдо зайд ${+P.fb} м-ийн алхам гэмтэл (цагийн алдаа гэх мэт)`, true);
      }
      else if (k === "rec") {
        const rm = S.rm, G = gr();
        X.row([nf(S.tn / 60, 1), `${G.sh} · ${P.sc === "gnd" ? "газар" : "нислэг"}, Q×${nf(10 ** (+P.qs || 0), 2)}, R ${+P.rs} м`, P.gps ? "асаалттай" : "тасарсан", nf(Math.hypot(x[0], x[3]), 0), nf(Math.hypot(x[0] - xh[0], x[3] - xh[3]), 1), nf(2 * Math.sqrt(Pk[0] + Pk[36]), 1), nf(S.nees, 2), rm ? `${rm.st}${Number.isFinite(rm.hpl) ? `, HPL ${nf(rm.hpl, 0)} м` : ""}` : "—"]);
        const kinds = new Set(X.rows.map((rw) => String(rw[1]).split(" · ")[0])); if (kinds.size >= 3) X.step(2);
        if (P.gps && S.ph === "nav" && S.tn > 600) X.step(3);
        if (Math.abs(+P.qs || 0) >= 1 || +P.rs !== 5) { X.step(5); X.result(`<b>NEES = ${nf(S.nees, 2)}</b> (тууштай шүүлтүүрт ≈ 2). ${S.nees > 6 ? "Шүүлтүүр <b>хэт итгэлтэй</b>: P бодит алдаанаас бага — Q эсвэл R-ыг өсгө." : S.nees < 0.7 ? "Шүүлтүүр <b>хэт болгоомжтой</b>: P хэт их — нэгтгэлийн 2σ хүрээ бодит алдаанаас өргөн." : "Тууштай мужид байна."}`); }
      }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (run) { S.acc = (S.acc || 0) + dt * (+P.tx || 300); let n = 0; while (S.acc >= 1 && n < 80) { S.acc -= 1; step(); n++; } if (S.acc > 2) S.acc = 0; }
      if (gV(dt)) vis(); if (gS(dt)) screens(); if (gUI(dt)) liveUI();
    },
    read() {
      if (!S) return [];
      const rm = S.rm;
      return [["Горим", S.ph === "align" ? `ALIGN ${nf(S.ta / 60, 1)} мин` : `NAV ${nf(S.tn / 60, 1)} мин`], ["Цэвэр INS |δp|", nf(Math.hypot(x[0], x[3]), 0), "м"], ["Нэгтгэл |δp|", nf(Math.hypot(x[0] - xh[0], x[3] - xh[3]), 1), "м"], ["Нэгтгэлийн 2σ", nf(2 * Math.sqrt(Math.max(0, Pk[0] + Pk[36])), 1), "м"],
        ["Азимутын алдаа ψ / ψ̂", `${nf(x[6] * R2D, 3)} / ${nf(xh[6] * R2D, 3)}`, "°"], ["NEES (≈ 2)", nf(S.nees, 2)], ["Шулерийн үе (хэмжсэн)", Number.isFinite(S.Tsch) ? nf(S.Tsch / 60, 1) : "…", "мин"],
        ["GPS / RAIM", !P.gps ? "тасарсан" : rm ? `${rm.st}${Number.isFinite(rm.hpl) ? ` · HPL ${nf(rm.hpl, 0)} м` : ""}` : "—"]];
    },
    busy: () => !!(S && run),
    snap: () => ({ seed }),
    load(s) { if (!s || !S) return; if (Number.isFinite(+s.seed) && (+s.seed >>> 0) !== seed) { seed = +s.seed >>> 0; init(false); renderUI(); } },
    dispose() { mtex.dispose(); dtx.dispose(); sprM.forEach((m) => m.dispose()); rlgG.dispose(); },
  };
  return I;
};

/* ======================= comm — VHF агаарын холбоо, холбоосын төсөв, антенны тохирол ======================= */
const CM_KR = 4 / 3 * 6.371e6, CM_DMAX = 450e3, CM_CAB = { a: 0.16, vf: 0.695 }, CM_LJ = 1.2, CM_LM = 9.0, CM_NF = 10;
const CM_FLT = [["jw", "Jumper кабель (P0–P1)", "Jumper кабельд ус орсон: Z₀ ≈ 40 Ом, алдагдал 2.5 дБ/м"], ["ca", "Холбогч A (тавиурын TNC, P1)", "Холбогч A исэлдсэн: цуваа 22 Ом"], ["cr", "Үндсэн кабель (P1–P2)", "Үндсэн кабель дарагдсан: 0.35 м хэсэг Z₀ ≈ 28 Ом"],
  ["cb", "Холбогч B (антенны суурь, P2)", "Холбогч B-ийн төв зүү тасархай: цуваа −j260 Ом"], ["gb", "Антенны газардуулга (bonding)", "Антенны суурийн газардуулга муу: +18 + j35 Ом"], ["ae", "Антенны элемент", "Антенны элемент гэмтсэн: резонанс 127.5 → 146 МГц"]];
const cx = (re, im = 0) => ({ re, im }), cadd = (a, b) => cx(a.re + b.re, a.im + b.im), csub = (a, b) => cx(a.re - b.re, a.im - b.im), cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im || 1e-300; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); }, cabs = (a) => Math.hypot(a.re, a.im);
const ctanh = (a, b) => { const d = Math.cosh(2 * a) + Math.cos(2 * b) || 1e-300; return cx(Math.sinh(2 * a) / d, Math.sin(2 * b) / d); };
// алдагдалтай шугамын оролтын эсэргүүцэл: Z_in = Z₀(Z_L + Z₀·tanh γl)/(Z₀ + Z_L·tanh γl)
function zline(Z0, dbm, len, vf, fMHz, ZL) { const t = ctanh(dbm / 8.686 * len, TAU * fMHz * 1e6 / (vf * C0) * len), z0 = cx(Z0); return cmul(z0, cdiv(cadd(ZL, cmul(z0, t)), cadd(z0, cmul(ZL, t)))); }
const gam = (Z, Z0 = 50) => cabs(cdiv(csub(Z, cx(Z0)), cadd(Z, cx(Z0))));
const vswr = (g) => g >= 0.999 ? 999 : (1 + g) / (1 - g);
// сувгийн индекс (8.33 кГц-ийн тор, 0…2279) → давтамж ба ICAO сувгийн нэр
function chInfo(i, s833) { i = clamp(Math.round(i), 0, 2279); if (!s833) i -= i % 3; const b = Math.floor(i / 3), k = i % 3, f = 118 + 0.025 * b + k * 0.025 / 3; return { i, f, name: (118 + 0.025 * b + (s833 ? (k + 1) * 0.005 : 0)).toFixed(3) }; }
// хүлээн авагчийн сонгомол чанар (Баттервортын 6-р эрэмбэ, сургалтын): A(Δf) дБ
const rxSel = (df, w833) => Math.min(80, 10 * Math.log10(1 + (Math.abs(df) / (w833 ? 3.0 : 8.0)) ** 12));
M.comm = (X) => {
  const P = X.p, X0 = -7, HS = 14 / CM_DMAX, VS = 1 / 2000, BY = 0.15, ZP = -1.8, ust = { box: null, k: {} };
  let seed = newSeed(), r = rng(seed), C = null, flt = "", nMeas = 0, dirty = 1, prof = null, profKey = "", rings = [], tR = 0, used = new Set();
  const gA = gate(8), gUI = gate(4);
  /* ---- рельеф: өмнө зүгт уул (Богд хан уулын маягийн, сургалтын), зүүн зүгт тал ---- */
  const terr = (dkm, dir) => dir === "s" ? 950 * Math.exp(-(((dkm - 28) / 9) ** 2)) + 420 * Math.exp(-(((dkm - 140) / 30) ** 2)) + 60 * Math.sin(dkm / 7) + 40 * Math.sin(dkm / 3.1)
    : 80 + 70 * Math.sin(dkm / 23) + 35 * Math.sin(dkm / 6.7) + 120 * Math.exp(-(((dkm - 260) / 40) ** 2));
  const bul = (d) => d * (CM_DMAX - d) / (2 * CM_KR);
  const gnd = (d) => Math.max(0, terr(d / 1000, P.dir)) + bul(d);
  function buildProfile() {
    const key = P.dir; if (key === profKey && prof) return; profKey = key; kill(prof);
    const sh = new T.Shape(); sh.moveTo(X0, 0);
    for (let i = 0; i <= 160; i++) { const d = i / 160 * CM_DMAX; sh.lineTo(X0 + d * HS, BY + gnd(d) * VS); }
    sh.lineTo(X0 + CM_DMAX * HS, 0); sh.lineTo(X0, 0);
    const geo = new T.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: false, curveSegments: 1 }); geo.translate(0, 0, ZP - 0.55);
    prof = new T.Mesh(geo, own(X, P.dir === "s" ? "#6b7a4a" : "#9a8f5c", { r: 0.9 })); prof.receiveShadow = true; X.g.add(prof);
    X.tag(prof, "Замын профиль: газрын гадарга + Дэлхийн товгор d₁d₂/(2kR), k = 4/3 (радио туяа шулуун). Босоо масштаб 1 дм = 2 км, хэвтээ 1 дм ≈ 32 км");
  }
  /* ---- 3D: газрын станц, онгоц, LOS, Френелийн бүс, долгион ---- */
  X.add(X.box(14.4, 0.15, 1.4, "#334155", { r: 0.7 }), 0, 0, ZP);
  const st = new T.Group(); X.add(st, X0 + 0.05, BY, ZP); st.add(X.box(0.5, 0.35, 0.5, "#e5e7eb")); st.add(at(X.box(0.07, 1.1, 0.07, "#94a3b8", { m: 0.6 }), 0.2, 0.35, 0)); st.add(at(X.cyl(0.015, 0.015, 0.36, "#f8fafc", { m: 0.8 }), 0.2, 1.45, 0));
  X.tag(st.children[0], "Газрын VHF станц (сургалтын, давтамж зохиомол): дамжуулагч–хүлээн авагч, дипол антен 2.15 dBi, тэжээгчийн алдагдал 2 дБ");
  const ANT = [X0 + 0.25, BY + 1.63, ZP];
  const ac = jet(X, { s: 1.7, c: "#f1f5f9", c2: "#7c3aed" }); X.g.add(ac.g); ac.g.rotation.y = Math.PI; X.tag(ac.g, "Онгоц: VHF COM 1 (ARINC 716 маягийн дамжуулагч–хүлээн авагч), сэлүүр антен 0 dBi");
  const los = bline(X, 2, "#22c55e"), hz = bline(X, 2, "#f59e0b", { dash: 0.12 });
  const fres = new T.Mesh(new T.SphereGeometry(1, 28, 14), own(X, "#38bdf8", { op: 0.18 })); X.g.add(fres); X.tag(fres, "Френелийн 1-р бүс: r₁ = 17.32·√(d₁d₂/(f·d)) м (d — км, f — ГГц); 60 %-ийг чөлөөтэй байлгах нь зохимжтой");
  const ringG = new T.RingGeometry(0.92, 1, 48);
  for (let i = 0; i < 6; i++) { const m = new T.Mesh(ringG, basic(X, "#a5f3fc", 0.5)); m.position.set(...ANT); X.g.add(m); rings.push(m); }
  const lblAc = X.label("", ac.g), lblHz = X.label("Радио хүрээ", [0, 2.4, ZP]);
  /* ---- урд вандан: VHF радио → jumper → холбогч A → үндсэн кабель → холбогч B → антен ---- */
  const ZB = 1.6, PTS = [[-5.55, 0.42, ZB], [-3.9, 0.55, ZB], [-1.35, 1.05, ZB]];
  X.add(X.rbox(7.0, 0.12, 2.0, 0.05, "#475569", { r: 0.6 }), -3.7, 0, ZB);
  const radio = X.device({ w: 1.5, h: 0.8, d: 1.1, color: "#1f2937", screen: { w: 1.1, h: 0.34, y: 0.55, px: 256, bg: "#041008", fg: "#4ade80" } }); X.add(radio.g, -6.45, 0.12, ZB); X.tag(radio.g, "VHF COM дамжуулагч–хүлээн авагч (LRU), 25 / 8.33 кГц, тээгч 25 Вт (сургалтын)");
  X.add(X.box(0.1, 0.9, 0.9, "#64748b", { m: 0.5 }), -3.9, 0.12, ZB); X.tag(X.g.children[X.g.children.length - 1], "Тавиурын хананы TNC холбогч A (bulkhead)");
  const skin = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 2.4, 32, 1, true, Math.PI / 2 - 0.55, 1.1), own(X, "#cbd5e1", { m: 0.6, r: 0.35, side: 1 })); skin.rotation.z = Math.PI / 2; skin.position.set(-1.35, -0.45, ZB); X.g.add(skin);
  X.tag(skin, "Их биеийн бүрээсний хэсэг (газардуулгын хавтгай)");
  const bsh = new T.Shape(); [[0, 0], [0.55, 0], [0.32, 0.75], [0.12, 0.75]].forEach(([a, b], i) => (i ? bsh.lineTo(a, b) : bsh.moveTo(a, b)));
  const bg = new T.ExtrudeGeometry(bsh, { depth: 0.05, bevelEnabled: false }); bg.translate(-0.3, 0, -0.025); const blade = new T.Mesh(bg, own(X, "#f8fafc", { r: 0.4 })); blade.position.set(-1.35, 0.95, ZB); X.g.add(blade);
  X.tag(blade, "VHF сэлүүр антен (монопол, 118–137 МГц, резонанс 127.5 МГц, Q ≈ 2.5 — сургалтын)");
  const coax = X.mat("#111827", { r: 0.5 });
  X.g.add(X.tube([[-5.7, 0.45, ZB], [-5.0, 0.3, ZB + 0.4], [-4.3, 0.5, ZB + 0.2], [-3.95, 0.55, ZB]], 0.035, coax));
  X.g.add(X.tube([[-3.85, 0.55, ZB], [-3.2, 0.25, ZB - 0.3], [-2.2, 0.3, ZB - 0.2], [-1.6, 0.7, ZB], [-1.4, 0.95, ZB]], 0.04, coax));
  X.tag(X.g.children[X.g.children.length - 1], "Үндсэн коакс кабель RG-400, 9 м (0.16 дБ/м @ 130 МГц, v_f = 0.695 — сургалтын)");
  const wm = new T.Group(); X.g.add(wm); wm.add(X.rbox(0.8, 0.55, 0.5, 0.05, "#fbbf24", { r: 0.5 })); const wms = X.screen(0.66, 0.36, { px: 256, bg: "#0b1220", fg: "#fde68a" }); wms.mesh.position.set(0, 0.32, 0.26); wm.add(wms.mesh);
  X.tag(wm.children[0], "Чиглэлт ваттметр (шулуун ба ойсон хүч, VSWR) — хэмжих цэгт цуваа залгана");
  const dl = new T.Group(); X.g.add(dl); dl.add(X.cyl(0.12, 0.12, 0.5, "#9ca3af", { m: 0.7, r: 0.3 })); for (let i = 0; i < 5; i++) dl.add(at(X.cyl(0.2, 0.2, 0.02, "#d1d5db", { m: 0.8 }), 0, 0.08 + i * 0.09, 0));
  X.tag(dl.children[0], "50 Ом-ын хиймэл ачаа (dummy load) — тухайн цэгээс цаашхи хэсгийг орлуулна");
  // спектр анализатор
  const sa = X.device({ w: 4.4, h: 2.9, d: 1.3, color: "#e2e8f0", screen: { w: 3.9, h: 2.25, y: 1.62, px: 720, bg: "#05080f" }, label: "Спектр анализатор · осциллограф" }); X.add(sa.g, 4.6, 0, 1.3, -0.28);
  X.tag(sa.g, "Спектр анализатор (RBW 300 Гц) ба огцом дохионы осциллограф — хүлээн авагчийн оролт");
  /* ---- тооцоо ---- */
  const antZ = (f, F) => { const f0 = F === "ae" ? 146 : 127.5, Q = F === "ae" ? 4 : 2.5; let z = cx(50, 50 * Q * (f / f0 - f0 / f)); if (F === "gb") z = cadd(z, cx(18, 35)); return z; };
  const lj = () => (flt === "jw" ? 2.5 : CM_CAB.a) * CM_LJ;
  // k — хэмжих цэг (0, 1, 2), term — "ant" | "l1" | "l2"; null — хүчингүй холболт
  function zAt(f, k, term) {
    if (term === "l1" && k === 2) return null;
    let z = term === "l2" ? cx(50) : cadd(antZ(f, flt), flt === "cb" ? cx(5, -260) : cx(0)); if (k === 2) return z;
    if (term === "l1") z = cx(50);
    else { if (flt === "cr") { z = zline(50, CM_CAB.a, 4.3, CM_CAB.vf, f, z); z = zline(28, CM_CAB.a, 0.35, CM_CAB.vf, f, z); z = zline(50, CM_CAB.a, 4.35, CM_CAB.vf, f, z); } else z = zline(50, CM_CAB.a, CM_LM, CM_CAB.vf, f, z); if (flt === "ca") z = cadd(z, cx(22)); }
    if (k === 1) return z;
    return zline(flt === "jw" ? 40 : 50, flt === "jw" ? 2.5 : CM_CAB.a, CM_LJ, CM_CAB.vf, f, z);
  }
  const lossTo = (k) => k === 0 ? 0 : k === 1 ? lj() : lj() + CM_CAB.a * CM_LM;
  // AM огцом дохионы Фурье (тасалдаг дамжуулагч: e = max(0, 1 + m·cos θ))
  function amHarm(m) { const c = new Float64Array(7); let ms = 0; const N = 256; for (let i = 0; i < N; i++) { const th = TAU * i / N, e = Math.max(0, 1 + m * Math.cos(th)); ms += e * e / N; for (let k = 0; k < 7; k++) c[k] += (k ? 2 : 1) * e * Math.cos(k * th) / N; } return { c, ms }; }
  function compute() {
    const ch = chInfo(+P.ch, P.sp === "833"), f = ch.f, lam = C0 / (f * 1e6), d = clamp(+P.d, 5, 445) * 1000, h1 = +P.h1, h2 = +P.alt * FT;
    // LOS ба дифракц (нэг хутганы ирмэг, ITU-R P.526)
    const y0 = gnd(0) + h1, y1 = h2 + bul(d); let nu = -9, dob = 0, clr = Infinity;
    for (let i = 1; i < 200; i++) { const xx = d * i / 200, yl = y0 + (y1 - y0) * xx / d, ob = gnd(xx) - yl, v = ob * Math.sqrt(2 * d / (lam * xx * (d - xx))); if (v > nu) { nu = v; dob = xx; } const rf = Math.sqrt(lam * xx * (d - xx) / d); clr = Math.min(clr, (yl - gnd(xx)) / rf); }
    const Jd = nu > -0.78 ? 6.9 + 20 * Math.log10(Math.sqrt((nu - 0.1) ** 2 + 1) + nu - 0.1) : 0;
    const fspl = 32.45 + 20 * Math.log10(f) + 20 * Math.log10(d / 1000);
    const g0 = gam(zAt(f, 0, "ant")), ml = -10 * Math.log10(Math.max(1e-6, 1 - g0 * g0)), feedA = lj() + CM_CAB.a * CM_LM + ml;
    const pt = 10 * Math.log10(+P.pt * 1000), pr = pt + 2.15 - 2 - fspl - Jd + 0 - feedA;
    const w833 = P.rx === "833", B = w833 ? 5600 : 16000, Nn = -174 + 10 * Math.log10(B) + CM_NF;
    const m = +P.m, H = amHarm(m), dfk = +P.adj * (P.sp === "833" ? 25 / 3 : 25), pi = +P.pi, Ia = P.ion ? pi - rxSel(dfk, w833) : -200;
    const NI = 10 * Math.log10(10 ** (Nn / 10) + 10 ** (Ia / 10)), cnr = pr - NI, snr = cnr + 20 * Math.log10(Math.max(0.02, Math.min(1, m))) + 3 - (m > 1 ? 10 * Math.log10(1 + 8 * (m - 1)) : 0);
    const rd = snr >= 18 ? 5 : snr >= 13 ? 4 : snr >= 8 ? 3 : snr >= 3 ? 2 : 1, sqOpen = 10 * Math.log10(10 ** (pr / 10) + (P.ion ? 10 ** (Ia / 10) : 0)) >= +P.sq;
    const dh = 4.12 * (Math.sqrt(h1) + Math.sqrt(Math.max(0, h2 - Math.max(0, terr(d / 1000, P.dir))))) * 1000, dNM = 1.23 * (Math.sqrt(h1 / FT) + Math.sqrt(h2 / FT));
    const mx = +P.mp, term = P.term, zm = zAt(f, mx, term), gm = zm ? gam(zm) : NaN, pf = +P.pt * 10 ** (-lossTo(mx) / 10);
    C = { ch, f, lam, d, h1, h2, nu, dob, clr, Jd, fspl, g0, ml, feedA, pt, pr, B, Nn, Ia, NI, cnr, snr, rd, sqOpen, dh, dNM, H, m, dfk, mx, term, zm, gm, pf, w833, los: nu < 0 };
    dirty = 1;
  }
  /* ---- дүрслэл ---- */
  function place() {
    buildProfile();
    const ax = X0 + C.d * HS, ay = BY + (C.h2 + bul(C.d)) * VS; ac.g.position.set(ax, ay, ZP); lblAc.set(`${nf(C.d / 1000, 0)} км · ${nf(C.h2 / FT, 0)} ft`);
    los.set(0, ANT[0], BY + (gnd(0) + C.h1) * VS + 1.48, ZP + 0.6); los.set(1, ax, ay, ZP + 0.6); los.n(2); los.line.material.color.copy(X.col(C.los ? "#22c55e" : "#ef4444"));
    const hx = X0 + Math.min(C.dh, CM_DMAX) * HS; hz.set(0, hx, BY, ZP + 0.6); hz.set(1, hx, 3.2, ZP + 0.6); hz.n(2); lblHz.show(C.dh < CM_DMAX); lblHz.set(`Радио хүрээ ${nf(C.dh / 1000, 0)} км`); lblHz.pos = [hx, 3.3, ZP + 0.6];
    const sx = ANT[0], sy = BY + (gnd(0) + C.h1) * VS + 1.48, dx = ax - sx, dy = ay - sy, len = Math.hypot(dx, dy), rf = 17.32 * Math.sqrt((C.d / 2000) * (C.d / 2000) / (C.f / 1000 * C.d / 1000));
    fres.position.set((sx + ax) / 2, (sy + ay) / 2, ZP + 0.6); fres.rotation.set(0, 0, Math.atan2(dy, dx)); fres.scale.set(len / 2, Math.max(0.03, rf * VS), 0.25);
    const p = PTS[C.mx]; wm.position.set(p[0], p[1] + 0.25, p[2] + 0.55); dl.visible = C.term !== "ant"; const q = PTS[C.term === "l1" ? 1 : 2]; dl.position.set(q[0] + 0.2, q[1] + 0.2, q[2] - 0.55);
    radio.scr.set([C.ch.name, `${C.w833 ? "8.33" : "25"} кГц · ${P.sq} дБм`]);
    wms.set(C.zm ? [`F ${nf(C.pf, 1)} Вт`, `R ${nf(C.pf * C.gm * C.gm, 2)} Вт`, `VSWR ${C.gm > 0.99 ? "∞" : nf(vswr(C.gm), 2)}`] : ["ХҮЧИНГҮЙ", "ачаа өмнө", "байна"]);
  }
  function drawSA() {
    const c = C; sa.scr.set((g, W, H) => {
      // дээд: дамжуулагчийн огцом дохио (2 аудио үе), доод: спектр ±30 кГц
      const th = 150; g.strokeStyle = "rgba(148,163,184,0.3)"; g.strokeRect(50, 12, W - 64, th);
      txt(g, `s(t) = A·max(0, 1 + m·cos ω_m t)·cos ω_c t,  m = ${nf(c.m, 2)}${c.m > 1 ? "  ХЭТ МОДУЛЯЦ" : ""}`, 56, 26, { f: F(16, 700), c: c.m > 1 ? "#f87171" : "#e2e8f0" });
      g.strokeStyle = "#38bdf8"; g.lineWidth = 1.4; g.beginPath();
      for (let i = 0; i <= 900; i++) { const t = i / 900 * 2, e = Math.max(0, 1 + c.m * Math.cos(TAU * t)), y = 12 + th / 2 + 8 - e * Math.cos(TAU * 22 * t) * th / 2 / 2.4; const xx = 50 + (W - 64) * i / 900; i ? g.lineTo(xx, y) : g.moveTo(xx, y); }
      g.stroke(); g.strokeStyle = "#fbbf24"; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 200; i++) { const t = i / 200 * 2, e = Math.max(0, 1 + c.m * Math.cos(TAU * t)), y = 12 + th / 2 + 8 - e * th / 2 / 2.4; const xx = 50 + (W - 64) * i / 200; i ? g.lineTo(xx, y) : g.moveTo(xx, y); } g.stroke();
      const y0 = th + 40, h = H - y0 - 36, A = axes(g, 50, y0, W - 64, h, [-30, 30], [-140, -20], { nx: 6, ny: 4, xl: (v) => v.toFixed(0), yl: (v) => v.toFixed(0), tc: "#94a3b8" });
      const sp = (fk, dbm, col) => { if (fk < -30 || fk > 30) return; const X1 = A.fx(fk), Y1 = A.fy(clamp(dbm, -140, -20)); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(X1, A.fy(-140)); g.lineTo(X1, Y1); g.stroke(); };
      const nfl = -174 + 10 * Math.log10(300) + 18; g.fillStyle = "rgba(148,163,184,0.25)"; g.fillRect(50, A.fy(nfl + 3), W - 64, A.fy(-140) - A.fy(nfl + 3));
      // хүлээн авагчийн шүүлтүүрийн маск
      g.strokeStyle = "rgba(250,204,21,0.8)"; g.setLineDash([6, 5]); g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= 120; i++) { const fk = -30 + i / 2, yy = A.fy(-25 - rxSel(fk, c.w833)); i ? g.lineTo(A.fx(fk), yy) : g.moveTo(A.fx(fk), yy); } g.stroke(); g.setLineDash([]);
      const fmk = +P.fm / 1000;
      for (let k = 0; k < 7; k++) { const a = k ? c.H.c[k] / 2 : c.H.c[0]; if (a < 1e-4) continue; const lv = c.pr + 20 * Math.log10(a); sp(k * fmk, lv, "#4ade80"); if (k) sp(-k * fmk, lv, "#4ade80"); }
      if (P.ion) { const il = +P.pi; sp(c.dfk, il, "#f472b6"); sp(c.dfk - 1, il + 20 * Math.log10(0.4), "#f472b6"); sp(c.dfk + 1, il + 20 * Math.log10(0.4), "#f472b6"); }
      const gs = c.w833 ? 25 / 3 : 25; g.strokeStyle = "rgba(255,255,255,0.18)"; for (let k = -3; k <= 3; k++) { const xx = A.fx(k * gs); if (xx < 50 || xx > W - 14) continue; g.beginPath(); g.moveTo(xx, y0); g.lineTo(xx, y0 + h); g.stroke(); }
      txt(g, `${c.ch.name} (f = ${nf(c.f, 4)} МГц)  · дБм ↕ · кГц ↔`, 56, y0 + 14, { f: F(16, 700), c: "#e2e8f0" });
      txt(g, `P_r = ${nf(c.pr, 1)} дБм   C/(N+I) = ${nf(c.cnr, 1)} дБ   R${c.rd}`, 56, H - 12, { f: FM(17), c: c.rd >= 4 ? "#4ade80" : c.rd >= 3 ? "#fde047" : "#f87171" });
    });
  }
  function chartFor() {
    const k = P.ch2 || "bud";
    if (k === "vswr") return { x: "f, МГц", y: "VSWR", type: "line", series: [{ n: `VSWR, хэмжих цэг P${P.mp}`, c: "#7c3aed" }], lines: [{ y: 2, n: "2.0 : 1 (зөвшөөрөх, сургалтын)", c: "#e11d48" }] };
    if (k === "am") return { x: "m (модуляцын гүн)", y: "η, % · P/P_c ×10", type: "line", series: [{ n: "η = P_сб/P, %", c: "#16a34a" }, { n: "P_нийт/P_c × 10", c: "#2563eb" }], lines: [{ x: +P.m, n: "одоогийн m", c: "#f59e0b" }] };
    return { x: "Зай d, км", y: "P_r, дБм", type: "line", series: [{ n: "Хүлээн авах түвшин P_r", c: "#2563eb" }, { n: "Чөлөөт орон зай (дифракцгүй)", c: "#94a3b8" }], lines: [{ y: -101, n: "мэдрэг чанар −101 дБм (2 мкВ)", c: "#e11d48" }, { y: +P.sq, n: "squelch", c: "#f59e0b" }] };
  }
  function curves() {
    const k = P.ch2 || "bud"; X.chartCfg(chartFor());
    if (k === "vswr") { const pts = []; for (let f = 118; f <= 137.001; f += 0.5) { const z = zAt(f, +P.mp, P.term); if (z) pts.push([f, +Math.min(10, vswr(gam(z))).toFixed(3)]); } X.plotSet(0, pts); }
    else if (k === "am") { const a = [], b = []; for (let m = 0; m <= 1.6001; m += 0.05) { const H = amHarm(m); a.push([+m.toFixed(2), +((H.ms - H.c[0] ** 2) / H.ms * 100).toFixed(2)]); b.push([+m.toFixed(2), +(H.ms * 10).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else {
      const a = [], b = [], save = +P.d;
      for (let dk = 10; dk <= 445; dk += 7.5) { P.d = dk; compute(); a.push([dk, +Math.max(-160, C.pr).toFixed(1)]); b.push([dk, +(C.pr + C.Jd).toFixed(1)]); }
      P.d = save; compute(); X.plotSet(0, a); X.plotSet(1, b);
    }
  }
  function renderUI() { uiMount(X, `<div style="display:grid;gap:6px;font-size:12.5px;line-height:1.45"><b>Холбоосын төсөв ба антенны систем</b><div data-b></div></div>`, () => {}, ust); ust.k = {}; liveUI(); }
  function liveUI() {
    if (!ust.box || !C) return; const c = C;
    setHTML(ust, "[data-b]", `<table style="width:100%;border-collapse:collapse;font-size:12px">` +
      [["Дамжуулагч P_t", `${nf(c.pt, 1)} дБм (${+P.pt} Вт)`], ["+ G_t − L_t (газар)", "+2.15 − 2.0 дБ"], ["− FSPL = 32.45 + 20lg f + 20lg d", `−${nf(c.fspl, 1)} дБ`], ["− Дифракц J(ν)", `−${nf(c.Jd, 1)} дБ (ν = ${nf(c.nu, 2)})`],
        ["− Онгоцны тэжээгч + тохиролгүй", `−${nf(c.feedA, 2)} дБ (VSWR ${c.g0 > 0.99 ? "∞" : nf(vswr(c.g0), 2)})`], ["= P_r", `<b>${nf(c.pr, 1)} дБм</b>`], ["Шуугиан + саад N+I", `${nf(c.NI, 1)} дБм (B ${nf(c.B / 1000, 1)} кГц, NF ${CM_NF} дБ)`], ["Нөөц (−101 дБм-ээс)", `<b style="color:${c.pr + 101 >= 0 ? "#15803d" : "#b91c1c"}">${nf(c.pr + 101, 1)} дБ</b>`]]
        .map(([a, b]) => `<tr><td>${a}</td><td style="text-align:right">${b}</td></tr>`).join("") + `</table>`);
  }
  function rowLink() {
    const c = C; X.row(["Холбоос", `${c.ch.name} · ${P.dir === "s" ? "өмнө (уул)" : "зүүн (тал)"} · h₂ ${nf(c.h2 / FT, 0)} ft`, `d ${nf(c.d / 1000, 0)} км (хүрээ ${nf(c.dh / 1000, 0)} км)`, `FSPL ${nf(c.fspl, 1)} дБ`, `J(ν) ${nf(c.Jd, 1)} дБ`, `P_r ${nf(c.pr, 1)} дБм`, `SNR ${nf(c.snr, 1)} дБ · R${c.rd}`, c.los ? (c.pr >= -101 ? "LOS, холбоо бий" : "LOS, сул") : c.rd >= 3 ? "хаалттай, ойлгогдоно" : "ХААЛТТАЙ — холбоогүй"]);
  }
  const I = {
    title: "VHF агаарын холбоо: AM модуляц ба спектр, сувгийн алхам, радио хүрээ, холбоосын төсөв, squelch, антенны VSWR",
    goal: "Нисэх онгоцны <b>VHF COM</b> системийг (118–137 МГц, AM) бүхэлд нь шалгана: <b>25 / 8.33 кГц</b> сувгийн нэр ба давтамжийг тогтоож, <b>модуляцын гүн</b>ийн спектр, хүч, хэт модуляцыг хэмжинэ; өндөр ба зайгаар <b>радио хүрээ d = 1.23(√h₁ + √h₂)</b>, рельефийн хаалт, <b>холбоосын төсөв</b>ийг тооцож хүлээн авах чанарыг (R1–R5) үнэлнэ; <b>squelch</b> ба <b>хөрш сувгийн саад</b>ыг тааруулна; чиглэлт ваттметр ба 50 Ом ачаагаар <b>антенны тохирол (VSWR)</b>-ыг хэмжиж далд гэмтлийн байрлалыг олно.",
    kit: ["VHF COM дамжуулагч–хүлээн авагч (25 Вт тээгч, 25/8.33 кГц), сэлүүр антен", "Чиглэлт ваттметр (FWD/REF), 50 Ом хиймэл ачаа", "Коакс RG-400: jumper 1.2 м, үндсэн 9 м; TNC/BNC холбогч", "Спектр анализатор (RBW 300 Гц), газрын станц (зохиомол давтамж)"],
    theory: "<p><b>AM:</b> s(t) = A(1 + m·cos ω_m t)·cos ω_c t = A·cos ω_c t + (Am/2)[cos(ω_c + ω_m)t + cos(ω_c − ω_m)t]. Хүч P = P_c(1 + m²/2), хажуу зурвасын хувь η = m²/(2 + m²) (m = 1 үед 33 %). m &gt; 1 үед огцом дохио тасарч (max(0, …)) гармоник хажуу зурвас ±k·f_m-д гарч, хөрш суваг руу «цацна».</p>" +
      "<p><b>Сувгийн алхам</b> (ICAO Annex 10, Vol. III/V): 25 кГц-ийн суваг 118.000, 118.025…; 8.33 кГц-д 25 кГц-ийн блок бүр 3 суваг — нэр 118.005, 118.010, 118.015 (давтамж 118.0000, 118.0083, 118.0167 МГц). 8.33 сувагт нийцсэн хүлээн авагчийн зурвас ≈ ±2.8 кГц.</p>" +
      "<p><b>Радио хүрээ</b> (k = 4/3): d[NM] = 1.23(√h₁[ft] + √h₂[ft]), d[км] = 4.12(√h₁[м] + √h₂[м]). <b>FSPL</b> = 32.45 + 20lg f[МГц] + 20lg d[км]. Хаалтад хутганы ирмэгийн дифракц (ITU-R P.526): ν = h√(2d/(λd₁d₂)), J(ν) = 6.9 + 20lg(√((ν − 0.1)² + 1) + ν − 0.1). <b>Төсөв:</b> P_r = P_t + G_t − L_t − FSPL − J + G_r − L_r.</p>" +
      "<p><b>Тохирол:</b> Γ = (Z − Z₀)/(Z + Z₀), ρ = |Γ|, VSWR = (1 + ρ)/(1 − ρ), буцах алдагдал RL = −20lg ρ, тохиролгүйн алдагдал ML = −10lg(1 − ρ²). Алдагдалтай кабельд ρ_оролт = ρ_ачаа·10^(−2L/20) — урт кабель муу антенны VSWR-ыг «нууна». Шугам: Z_in = Z₀(Z_L + Z₀ tanh γl)/(Z₀ + Z_L tanh γl). 50 Ом ачааг цэг бүрт сольж залгаснаар гэмтэлтэй хэсгийг хагаслан олно (TDR-гүй арга).</p>" +
      "<p class='lab-muted'>Тоо (NF 10 дБ, сонгомол чанар, R1–R5 босго, кабелийн алдагдал) сургалтын утга; давтамж ба станц зохиомол.</p>",
    safety: "Дамжуулагчийг антен эсвэл 50 Ом ачаагүй (задгай гаралттай) асаахгүй — ойсон хүч гаралтын шатыг гэмтээнэ. Антенны ойролцоо 25 Вт-ын VHF цацрагийн дэргэд ажиллахгүй (RF хамгаалалтын зай), газар дээр дамжуулахдаа нислэгийн хөдөлгөөнд саад болохгүй давтамжийг (зөвшөөрөгдсөн туршилтын суваг) ашиглана. Холбогчийг салгахын өмнө тэжээлийг таслана; коакс кабелийг дарах, хурц нугалахгүй (хамгийн бага радиус). Энэ загвар бодит нислэгт ашиглагдахгүй.",
    steps: ["Сувгийн алхам (25 / 8.33 кГц) ба давтамж ↔ сувгийн нэрийг тогтооно", "Модуляцын гүнийг өөрчилж спектр, хүч, хэт модуляцыг ажиглана", "Өндөр, зай, чиглэлийг өөрчилж радио хүрээ ба холбоосын төсвийг хэмжинэ", "Squelch-ийн босгыг шуугиан ба дохионы хооронд тааруулна", "Хөрш сувгийн саадыг 25 кГц ба 8.33 кГц хүлээн авагчаар харьцуулна", "Ваттметр, 50 Ом ачаагаар VSWR хэмжиж гэмтэлтэй хэсгийг хагаслан хайна", "Гэмтлийн байрлалын дүгнэлт гаргаж шалгана"],
    params: [
      { k: "sp", n: "Сувгийн алхам", opts: [["833", "8.33 кГц"], ["25", "25 кГц"]], v: "833" },
      { k: "ch", n: "Суваг (нэр)", min: 0, max: 2279, step: 1, v: 1414, fmt: (v) => { const c = chInfo(v, X.p.sp === "833"); return `${c.name} (${c.f.toFixed(4)} МГц)`; } },
      { k: "m", n: "Модуляцын гүн m", min: 0, max: 1.5, step: 0.05, v: 0.8 },
      { k: "fm", n: "Аудио тон f_m", u: "Гц", min: 300, max: 3000, step: 100, v: 1000 },
      { k: "pt", n: "Тээгчийн хүч P_c", u: "Вт", min: 5, max: 50, step: 5, v: 25 },
      { k: "dir", n: "Чиглэл (профиль)", opts: [["s", "Өмнө зүг — уулын хаалттай"], ["e", "Зүүн зүг — тал"]], v: "s" },
      { k: "h1", n: "Газрын антенны өндөр h₁", u: "м", min: 5, max: 60, step: 5, v: 20 },
      { k: "alt", n: "Онгоцны өндөр h₂", u: "ft", min: 1000, max: 41000, step: 500, v: 10000 },
      { k: "d", n: "Зай d", u: "км", min: 10, max: 440, step: 5, v: 120 },
      { k: "sq", n: "Squelch-ийн босго", u: "дБм", min: -125, max: -80, step: 1, v: -105 },
      { k: "rx", n: "Хүлээн авагч", opts: [["833", "8.33 кГц-д нийцсэн (±2.8 кГц)"], ["25", "Хуучин 25 кГц (±8 кГц)"]], v: "833" },
      { k: "ion", n: "Хөрш сувгийн станц ажиллаж байна", bool: true, v: false },
      { k: "adj", n: "Хөрш суваг (алхам)", opts: [[1, "±1 суваг"], [2, "±2 суваг"], [3, "±3 суваг"]], v: 1 },
      { k: "pi", n: "Хөрш сувгийн түвшин", u: "дБм", min: -110, max: -30, step: 2, v: -60 },
      { k: "mp", n: "Ваттметрийн цэг", opts: [[0, "P0 — радиогийн гаралт"], [1, "P1 — jumper-ийн төгсгөл (A-ийн өмнө)"], [2, "P2 — үндсэн кабелийн төгсгөл (B-ийн өмнө)"]], v: 0 },
      { k: "term", n: "Төгсгөл", opts: [["ant", "Антен (хэвийн холболт)"], ["l1", "50 Ом ачаа P1-д (A-аас цааш салгасан)"], ["l2", "50 Ом ачаа P2-д (B-аас цааш салгасан)"]], v: "ant" },
      { k: "ans", n: "Дүгнэлт: гэмтлийн байрлал", opts: [["none", "Гэмтэлгүй"], ...CM_FLT.map((q) => [q[0], q[1]])], v: "none" },
      { k: "ch2", n: "График", opts: [["bud", "Холбоосын төсөв P_r(d)"], ["vswr", "VSWR(f) шүүрдэлт"], ["am", "AM: η(m), P/P_c"]], v: "bud" },
    ],
    actions: [{ k: "link", n: "Холбоос хэмжих (бүртгэх)", icon: "wifi", pri: true }, { k: "vs", n: "VSWR хэмжих (бүртгэх)", icon: "gauge" }, { k: "am", n: "Спектр бүртгэх", icon: "chart" },
      { k: "flt", n: "Далд гэмтэл оруулах", icon: "bolt" }, { k: "chk", n: "Дүгнэлт шалгах", icon: "check" }],
    chart: chartFor(),
    cols: ["Хэмжилт", "Нөхцөл", "Утга 1", "Утга 2", "Утга 3", "Утга 4", "Утга 5", "Дүгнэлт"],
    view: { pos: [-1.6, 7.6, 15.2], target: [-1.2, 1.4, 0] },
    reset() { flt = ""; nMeas = 0; used = new Set(); r = rng(seed); compute(); place(); renderUI(); curves(); drawSA(); X.result(null); },
    onParam(k) {
      if (!C) return;
      if (k === "sp") { const c = chInfo(+P.ch, P.sp === "833"); X.setParam("ch", c.i); X.step(0); }
      if (k === "ch") X.step(0);
      compute(); place(); liveUI(); if (k !== "ans") curves();
      if (k === "m" && +P.m > 1) X.step(1);
      if (k === "sq") { if (!C.sqOpen && C.pr < +P.sq) X.note("Squelch хаалттай — дохио босгоос сул", true); X.step(3); }
      if ((k === "rx" || k === "ion" || k === "pi" || k === "adj") && P.ion) used.add("rx" + P.rx);
      if (used.has("rx833") && used.has("rx25")) X.step(4);
    },
    onAction(k) {
      if (!C) return;
      if (k === "link") { rowLink(); const n = X.rows.filter((rw) => rw[0] === "Холбоос"); if (n.some((rw) => /LOS/.test(rw[7])) && n.some((rw) => /хаалт/i.test(rw[7]))) X.step(2);
        X.result(`<b>${C.ch.name}</b>, d = ${nf(C.d / 1000, 0)} км, h₂ = ${nf(C.h2 / FT, 0)} ft: радио хүрээ (гөлгөр Дэлхий) <b>${nf(C.dh / 1000, 0)} км</b> = ${nf(C.dNM, 0)} NM. ${C.los ? "Шууд харагдац бий" : `Профиль <b>${nf(C.dob / 1000, 0)} км</b>-т туяаг хааж, дифракцын алдагдал J(ν = ${nf(C.nu, 2)}) = <b>${nf(C.Jd, 1)} дБ</b>`}; Френелийн 1-р бүсийн хамгийн бага чөлөө ${nf(C.clr, 2)}·r₁. P_r = <b>${nf(C.pr, 1)} дБм</b>, нөөц ${nf(C.pr + 101, 1)} дБ, ойлгогдох чанар <b>R${C.rd}</b>.`); }
      else if (k === "vs") {
        nMeas++; if (!C.zm) { X.note("Хүчингүй: 50 Ом ачаа ваттметрээс өмнө байна", true); return; }
        const rl = -20 * Math.log10(Math.max(1e-6, C.gm));
        X.row(["VSWR", `P${C.mx} → ${({ ant: "антен", l1: "ачаа P1", l2: "ачаа P2" })[C.term]}`, `${nf(C.f, 3)} МГц`, `F ${nf(C.pf, 1)} Вт / R ${nf(C.pf * C.gm * C.gm, 2)} Вт`, `ρ = ${nf(C.gm, 3)}`, `VSWR ${C.gm > 0.99 ? "∞" : nf(vswr(C.gm), 2)}`, `RL ${nf(rl, 1)} дБ`, vswr(C.gm) <= 1.5 ? "сайн" : vswr(C.gm) <= 2 ? "зөвшөөрөгдөх" : "ГЭМТЭЛТЭЙ"]);
        if (C.term !== "ant") X.step(5);
      }
      else if (k === "am") { const H = C.H, eta = (H.ms - H.c[0] ** 2) / H.ms; X.row(["AM спектр", `m = ${nf(C.m, 2)}, f_m ${+P.fm} Гц`, `тээгч ${nf(C.pr, 1)} дБм`, `хажуу ${nf(C.pr + 20 * Math.log10(Math.max(1e-6, H.c[1] / 2)), 1)} дБм`, `P/P_c ${nf(H.ms, 3)}`, `η ${nf(eta * 100, 1)} %`, `2-р гарм. ${H.c[2] > 1e-3 ? nf(20 * Math.log10(H.c[2] / 2), 1) + " дБc" : "—"}`, C.m > 1 ? "ХЭТ МОДУЛЯЦ — гармоник" : "хэвийн"]); if (C.m > 1) X.step(1); }
      else if (k === "flt") { r = rng(seed + X.rows.length + 1); flt = CM_FLT[Math.floor(r() * CM_FLT.length)][0]; nMeas = 0; compute(); place(); curves(); X.note("Антенны системд далд гэмтэл оруулав — VSWR-ыг цэг бүрт хэмжиж, 50 Ом ачаагаар хайна"); }
      else if (k === "chk") {
        const ok = (P.ans === "none" && !flt) || P.ans === flt, nm = flt ? CM_FLT.find((q) => q[0] === flt) : null;
        X.row(["Дүгнэлт", `хариу: ${P.ans === "none" ? "гэмтэлгүй" : CM_FLT.find((q) => q[0] === P.ans)[1]}`, `${nMeas} хэмжилт`, "—", "—", "—", "—", ok ? "ЗӨВ" : "БУРУУ (NFF эрсдэл)"]);
        X.result(ok ? `<b>Зөв.</b> ${nm ? nm[2] : "Систем хэвийн"}. ${nMeas} VSWR хэмжилтээр олов${nMeas <= 4 ? " — хагаслах арга үр ашигтай." : "."}` : `<b>Буруу.</b> Бодит гэмтэл: ${nm ? nm[2] : "гэмтэлгүй"}. Буруу LRU/кабель солих нь «гэмтэл олдсонгүй» (NFF) зардал гаргана — ачааг P2, дараа нь P1-д залгаж хэсгүүдийг ялгана.`);
        if (ok && flt) X.step(6);
      }
    },
    tick(dt) {
      if (!C) return; dt = Math.min(0.05, dt); tR += dt;
      for (let i = 0; i < rings.length; i++) { const ph = ((tR * 0.45 + i / rings.length) % 1), m = rings[i]; m.scale.setScalar(0.1 + ph * 3.6); m.material.opacity = 0.55 * (1 - ph) * (C.sqOpen ? 1 : 0.5); }
      if (dirty && gA(dt)) { dirty = 0; drawSA(); }
      if (gUI(dt)) liveUI();
    },
    read() {
      if (!C) return []; const c = C;
      return [["Суваг", `${c.ch.name} · ${nf(c.f, 4)} МГц`], ["P_r", nf(c.pr, 1), "дБм"], ["C/(N+I)", nf(c.cnr, 1), "дБ"], ["Аудио SNR", nf(c.snr, 1), "дБ"], ["Ойлгогдох чанар", `R${c.rd}`], ["Squelch", c.sqOpen ? "нээлттэй" : "хаалттай"],
        ["Радио хүрээ", `${nf(c.dh / 1000, 0)} км / ${nf(c.dNM, 0)} NM`], ["VSWR (радио)", c.g0 > 0.99 ? "∞" : nf(vswr(c.g0), 2)], ["Ваттметр P" + c.mx, c.zm ? `VSWR ${c.gm > 0.99 ? "∞" : nf(vswr(c.gm), 2)}` : "хүчингүй"]];
    },
    busy: () => false,
    snap: () => ({ seed, flt }),
    load(s) { if (!s || !C) return; if (Number.isFinite(+s.seed)) seed = +s.seed >>> 0; flt = CM_FLT.some((q) => q[0] === s.flt) ? s.flt : ""; compute(); place(); curves(); },
    dispose() { kill(prof); prof = null; ringG.dispose(); },
  };
  return I;
};

/* ======================= ap — автомат нислэгийн удирдлага: горимууд, каскад контур, ILS ======================= */
// Ойртолтын тохиргоо (flaps, V = 72 м/с ≈ 140 kt) дахь хэмжээст тогтворжилтын дериватив — дунд оврын хоёр хөдөлгүүрт онгоцны маягийн СУРГАЛТЫН утга
const AP_V = 72, AP_A = { Xu: -0.03, Xa: 4.0, Zu: -2 * G0 / 72, ZaV: -0.85, Ma: -2.1, Mad: -0.35, Mq: -1.25, Mde: -3.0, ZdeV: -0.08, Xdt: 3.0,
  Yb: -0.12, Lb: -2.6, Lp: -1.4, Lr: 0.45, Nb: 1.05, Np: -0.06, Nr: -0.16, Lda: 2.2, Nda: -0.08, Ndr: -0.9, Ldr: 0.15, YdrV: 0.03 };
const AP_GS = 3 * D2R, AP_RW = 3600, AP_LOCD = AP_RW + 300, AP_GPI = 300, AP_DOTG = 0.35 * D2R, AP_DOTL = Math.atan(105 / AP_LOCD) / 2;
const AP_TURB = { 0: [0, "Тайван"], 1: [1.0, "Сул (σ_w ≈ 1 м/с)"], 2: [2.0, "Дунд (σ_w ≈ 2 м/с)"], 3: [4.0, "Хүчтэй (σ_w ≈ 4 м/с)"] };
function apModes(yd, Kr) {
  const A = AP_A, V = AP_V, g = G0, Zu = A.Zu / V;
  const lon = [[A.Xu, A.Xa, 0, -g], [Zu, A.ZaV, 1, 0], [A.Mad * Zu, A.Ma + A.Mad * A.ZaV, A.Mq + A.Mad, 0], [0, 0, 1, 0]];
  const lat = [[A.Yb, 0, -1, g / V], [A.Lb, A.Lp, A.Lr, 0], [A.Nb, A.Np, A.Nr, 0], [0, 1, 0, 0]];
  let L5 = lat;
  if (yd) { const k = Kr, tw = 2; L5 = [[A.Yb, 0, -1 + A.YdrV * k, g / V, -A.YdrV * k], [A.Lb, A.Lp, A.Lr + A.Ldr * k, 0, -A.Ldr * k], [A.Nb, A.Np, A.Nr + A.Ndr * k, 0, -A.Ndr * k], [0, 1, 0, 0, 0], [0, 0, 1 / tw, 0, -1 / tw]]; }
  const ev = (M) => roots(charpoly(M)).map(([a, b]) => ({ re: a, im: Math.abs(b) < 1e-9 ? 0 : b, w: Math.hypot(a, b), z: -a / Math.max(1e-12, Math.hypot(a, b)) }));
  const lo = ev(lon), la = ev(L5), osc = (L) => L.filter((e) => e.im > 0).sort((a, b) => b.w - a.w), real = (L) => L.filter((e) => e.im === 0).sort((a, b) => a.re - b.re);
  const lc = osc(lo), dc = osc(la), rr = real(la);
  return { sp: lc[0], ph: lc[1], dr: dc[0], roll: rr[0], spiral: rr[rr.length - 1] };
}
M.ap = (X) => {
  const P = X.p, XR = 4.0, HSc = 11.5 / 23000, VSc = 1 / 250, LSc = 1 / 500, ZC = -0.9, NT = 900, ust = { box: null, k: {} };
  const sx = (xm) => XR + xm * HSc, sy = (h) => 0.14 + h * VSc, sz = (y) => ZC + y * LSc;
  let S = null, seed = newSeed(), r = rng(seed), MD = apModes(false, 1), MDy = apModes(true, 1), trN = 0, idf = null;
  const gV = gate(20), gP = gate(10), gMcp = gate(6), gUI = gate(3), gPl = gate(4);
  /* ---- 3D: ХЗБ, ILS конус, онгоц ---- */
  X.add(X.box(15.6, 0.12, 4.0, "#3f4d36", { r: 0.95 }), -0.2, 0, ZC);
  const rwy = X.box(AP_RW * HSc, 0.02, 0.36, "#1f2937", { r: 0.8 }); X.add(rwy, XR + AP_RW * HSc / 2, 0.12, ZC); X.tag(rwy, "ХЗБ 29 (сургалтын): 3600 × 45 м, босго x = 0; хэвтээ 1 дм = 2 км, босоо ×8, хажуу ×4 томруулсан");
  X.add(X.box(AP_RW * HSc, 0.022, 0.03, "#f8fafc"), XR + AP_RW * HSc / 2, 0.12, ZC);
  X.tag(X.add(X.box(0.12, 0.18, 0.5, "#ef4444"), sx(AP_LOCD), 0.12, ZC), "Курсийн радиомаяк LOC (108–112 МГц, 90/150 Гц), хагас сектор 1.54° (±105 м босгон дээр)");
  X.tag(X.add(X.box(0.08, 0.5, 0.08, "#f97316"), sx(AP_GPI), 0.12, ZC - 0.3), "Глиссадын радиомаяк G/S (329–335 МГц), θ = 3°, 1 цэг ≈ 0.35° (сургалтын)");
  // ILS-ийн хагас тунгалаг конус (±2 цэг): цэг бүрт эллипс огтлол
  const NA = 22, NR = 24, cp = new Float32Array((NA + 1) * NR * 3), ci = [];
  for (let i = 0; i <= NA; i++) { const d = 200 + i / NA * 23000, hc = d * Math.tan(AP_GS), hv = d * (Math.tan(AP_GS + 2 * AP_DOTG) - Math.tan(AP_GS)), lw = (d - AP_GPI + AP_LOCD) * Math.tan(2 * AP_DOTL);
    for (let j = 0; j < NR; j++) { const a = j / NR * TAU, o = (i * NR + j) * 3; cp[o] = sx(AP_GPI - d); cp[o + 1] = sy(hc + hv * Math.sin(a)); cp[o + 2] = sz(lw * Math.cos(a)); if (i < NA) { const q = i * NR + j, q2 = i * NR + (j + 1) % NR; ci.push(q, q + NR, q2, q2, q + NR, q2 + NR); } } }
  const coneG = new T.BufferGeometry(); coneG.setAttribute("position", new T.BufferAttribute(cp, 3)); coneG.setIndex(ci); coneG.computeVertexNormals();
  const cone = new T.Mesh(coneG, own(X, "#a78bfa", { op: 0.16, side: 1 })); cone.renderOrder = 2; X.g.add(cone); X.tag(cone, "ILS-ийн ойртох эзэлхүүн: LOC ±2 цэг (хажуу), G/S ±2 цэг (босоо)");
  const gp = bline(X, 2, "#facc15", { dash: 0.15 }); gp.set(0, sx(AP_GPI), sy(0), sz(0)); gp.set(1, sx(AP_GPI - 23500), sy(23500 * Math.tan(AP_GS)), sz(0)); gp.n(2);
  const ac = jet(X, { s: 1.5, c: "#f8fafc", c2: "#0f766e", surf: true }); X.g.add(ac.g); X.tag(ac.g, "Онгоц (ойртолтын тохиргоо, 140 kt)");
  const tr = bline(X, NT, "#22d3ee");
  /* ---- урд: MCP самбар, PFD, хажуу ба ар талын загвар ---- */
  const ZF = 2.3;
  X.add(X.rbox(5.4, 0.85, 0.7, 0.06, "#27303b", { r: 0.5 }), -4.6, 0, ZF);
  const [mcv, mc] = canvas(1024, 150), mtex = ctex(mcv), mcp = new T.Mesh(new T.PlaneGeometry(5.2, 0.76), new T.MeshBasicMaterial({ map: mtex, toneMapped: false })); mcp.position.set(-4.6, 0.86, ZF + 0.03); mcp.rotation.x = -0.55; X.g.add(mcp);
  X.tag(mcp, "Горимын удирдлагын самбар (MCP / FCU): товчлуурыг дарж горим сонгоно");
  const BTN = [["ap", "AP CMD", 0.08], ["hdg", "HDG SEL", 0.24], ["vs", "V/S", 0.43], ["alt", "ALT HOLD", 0.6], ["app", "APP", 0.76], ["yd", "Y/D", 0.92]];
  const bm = basic(X, "#000000", 0.001); bm.colorWrite = false;
  BTN.forEach(([k, n, u]) => { const b = new T.Mesh(new T.BoxGeometry(0.62, 0.1, 0.42), bm); b.position.set(-4.6 - 2.6 + u * 5.2, 0.86 + 0.07, ZF + 0.03); b.rotation.x = -0.55; X.g.add(b); X.tag(b, `MCP: ${n}`, () => press(k)); });
  X.add(X.box(0.14, 1.3, 0.14, "#334155", { m: 0.5 }), 0.6, 0, ZF);
  const pfd = X.screen(2.7, 2.2, { px: 512, bg: "#000000" }); pfd.mesh.position.set(0.6, 2.35, ZF + 0.1); X.g.add(pfd.mesh); X.tag(pfd.mesh, "Нислэгийн үндсэн дэлгэц (PFD, хялбаршуулсан): FMA, ADI, хурд ба өндрийн тууз, LOC/G/S хазайлт");
  const side = jet(X, { s: 1.9, c: "#e2e8f0", c2: "#0f766e", surf: true }), rear = jet(X, { s: 1.9, c: "#e2e8f0", c2: "#0f766e", surf: true });
  X.add(X.cyl(0.05, 0.05, 0.8, "#475569"), 3.6, 0, ZF); X.add(X.cyl(0.05, 0.05, 0.8, "#475569"), 6.3, 0, ZF); side.g.position.set(3.6, 1.0, ZF); rear.g.position.set(6.3, 1.0, ZF); X.g.add(side.g, rear.g);
  X.tag(side.g, "Хажуугаас: тонгойлт θ ба өндрийн жолоо δe"); X.tag(rear.g, "Ар талаас: хазайлт φ, элерон δa, чиглэлийн жолоо δr");
  const lblSide = X.label("θ, δe", [3.6, 1.75, ZF]), lblRear = X.label("φ, δa, δr", [6.3, 1.75, ZF]);
  /* ---- загвар ---- */
  function init() {
    r = rng(seed);
    S = { t: 0, acc: 0, u: 0, a: 0, q: 0, th: 0, b: 0, p: 0, r: 0, ph: 0, ps: 30 * D2R, x: -22224, y: -1800, h: 914, wg: 0, vg: 0, Ivs: 0, Iv: 0, Iy: 0, rw: 0, de: 0, da: 0, dr: 0, dt: 0, hd: 0,
      ap: 1, vm: "ALT", lm: "HDG", gsArm: 0, locArm: 0, dbl: null, end: 0, altCap: null, dh: null, dg: 0, dl: 0 };
    trN = 0; tr.n(0); idf = null; X.plotClear();
  }
  const dots = () => { S.dg = (Math.atan2(S.h, AP_GPI - S.x) - AP_GS) / AP_DOTG; S.dl = Math.atan2(S.y, AP_LOCD - S.x) / AP_DOTL; };
  function ev(txt_) { dots(); const g_ = S.dg, l_ = S.dl; X.row([nf(S.t, 1), txt_, `${nf(S.h / FT, 0)} ft`, `${nf(-S.x / NM, 2)} NM`, `${nf(l_, 2)} / ${nf(g_, 2)}`, `${nf(S.hd / FT * 60, 0)} fpm`, `${nf((AP_V + S.u) / KT, 0)} kt`, `${S.lm} | ${S.vm}`]); }
  function press(k) {
    if (!S) return;
    if (k === "ap") { S.ap = S.ap ? 0 : 1; if (S.ap) { S.Ivs = 0; S.Iy = 0; S.vm = "VS"; X.setParam("vs", clamp(Math.round(S.hd / FT * 60 / 100) * 100, -2000, 2000)); S.lm = "HDG"; X.setParam("hdg", clamp(Math.round(wrap360(290 + S.ps * R2D)), 0, 360)); } ev(S.ap ? "AP CMD асав" : "AP салгав (A/THR салгав)"); }
    else if (k === "hdg") { S.lm = "HDG"; S.locArm = 0; ev("HDG SEL"); }
    else if (k === "vs") { S.vm = "VS"; S.gsArm = 0; S.Ivs = 0; ev(`V/S ${+P.vs} fpm`); }
    else if (k === "alt") { S.vm = "ALT"; S.gsArm = 0; X.setParam("alt", clamp(Math.round(S.h / FT / 100) * 100, 0, 6000)); ev("ALT HOLD"); }
    else if (k === "app") { if (S.lm === "LOC" && S.vm === "GS") return; S.locArm = S.lm !== "LOC" ? 1 : 0; S.gsArm = S.vm !== "GS" ? 1 : 0; ev("APP: LOC, G/S armed"); }
    else if (k === "yd") X.setParam("yd", !P.yd);
    drawMCP();
  }
  function step(h) {
    dots(); const A = AP_A, V0 = AP_V, V = V0 + S.u, kO = +P.ko || 1, dg = S.dg, dl = S.dl;
    const gam_ = S.th - S.a; S.hd = V * Math.sin(gam_);
    // турбулент (Dryden-ийн 1-р эрэмбийн хялбаршуулалт): L_w = 300 м, L_v = 600 м
    const sg = (AP_TURB[P.tb] || AP_TURB[0])[0]; if (sg) { const ew = Math.exp(-V * h / 300), evv = Math.exp(-V * h / 600); S.wg = S.wg * ew + sg * Math.sqrt(1 - ew * ew) * r.g(); S.vg = S.vg * evv + sg * Math.sqrt(1 - evv * evv) * r.g(); } else { S.wg *= 0.99; S.vg *= 0.99; }
    // горимын шилжилт (armed → captured)
    if (S.ap) {
      if (S.locArm && Math.abs(dl) < 1.0) { S.lm = "LOC*"; S.locArm = 0; S.Iy = 0; ev("LOC capture (LOC*)"); }
      if (S.lm === "LOC*" && Math.abs(dl) < 0.1 && Math.abs(S.ps) < 3 * D2R) { S.lm = "LOC"; ev("LOC track"); }
      if (S.gsArm && (S.lm === "LOC" || S.lm === "LOC*") && Math.abs(dg) < 0.3) { S.vm = "GS*"; S.gsArm = 0; ev("G/S capture (G/S*)"); X.step(5); }
      if (S.vm === "GS*" && Math.abs(dg) < 0.1) { S.vm = "GS"; ev("G/S track"); }
      const hs = +P.alt * FT, eh = hs - S.h;
      if (S.vm === "VS" && eh * (+P.vs) > 0 && Math.abs(eh) < Math.max(15, Math.abs(S.hd) * 12)) { S.vm = "ALT*"; S.altCap = { vs: +P.vs, hs, ex: 0 }; ev("ALT capture (ALT*)"); }
      if (S.vm === "ALT*" && Math.abs(eh) < 8 && Math.abs(S.hd) < 1) { S.vm = "ALT"; ev("ALT hold"); }
      if (S.altCap) { S.altCap.ex = Math.max(S.altCap.ex, Math.sign(S.altCap.vs) * (S.h - S.altCap.hs)); if (S.vm === "ALT" && !S.altCap.done && Math.abs(S.hd) < 0.3) { S.altCap.done = 1; X.result(`<b>ALT capture:</b> V/S ${S.altCap.vs} fpm-ээс сонгосон ${nf(S.altCap.hs / FT, 0)} ft-д барьсан; хэтрэлт <b>${nf(Math.max(0, S.altCap.ex) / FT, 0)} ft</b>. ALT* үед VS_cmd = Δh/τ (τ = 12 с) — экспоненциал ойртолт; гадаад контурын өсгөлт их бол хэтрэлт ба хэлбэлзэл нэмэгдэнэ.`); X.step(4); S.altCap = null; } }
    }
    // гадаад контур → θ_cmd, φ_cmd
    let de = 0, da = 0, dtt = S.dt;
    if (S.ap) {
      const hs = +P.alt * FT; let vsc;
      if (S.vm === "ALT") vsc = kO * (hs - S.h) / 5; else if (S.vm === "ALT*") vsc = (hs - S.h) / 12; else if (S.vm === "GS" || S.vm === "GS*") vsc = -V * Math.sin(AP_GS) - kO * (S.h - (AP_GPI - S.x) * Math.tan(AP_GS)) / 6; else vsc = (+P.vs) * FT / 60;
      vsc = clamp(vsc, -15, 15); S.Ivs = clamp(S.Ivs + (vsc - S.hd) * h, -300, 300);
      const thc = clamp(kO * (0.014 * (vsc - S.hd) + 0.004 * S.Ivs), -10 * D2R, 15 * D2R);
      de = clamp(-(+P.kt) * (thc - S.th) + (+P.kq) * S.q, -20 * D2R, 20 * D2R);
      S.Iv = clamp(S.Iv - S.u * h, -60, 60); dtt = clamp(0.25 * -S.u + 0.03 * S.Iv, -0.6, 0.6);
      let phc; const yd_ = V * Math.sin(S.ps) + (+P.xw) * KT;
      if (S.lm === "HDG") phc = kO * 2 * wrapPi((+P.hdg - 290) * D2R - S.ps);
      else { S.Iy = clamp(S.Iy + S.y * h, -4e4, 4e4); phc = -kO * (0.00102 * S.y + 0.0163 * yd_ + 0.000025 * S.Iy); }
      phc = clamp(phc, -25 * D2R, 25 * D2R);
      da = clamp((+P.kp) * (phc - S.ph) - 0.6 * S.p, -20 * D2R, 20 * D2R);
    }
    S.rw += (S.r - S.rw) * h / 2; let dr = P.yd ? clamp((+P.kr) * (S.r - S.rw), -15 * D2R, 15 * D2R) : 0;
    if (S.dbl) { const e = S.t - S.dbl.t0, sgn = e < 1 ? 1 : e < 2 ? -1 : 0; if (S.dbl.k === "e") de += sgn * 3 * D2R; else dr += sgn * 6 * D2R; if (e >= 2) { S.dbl = null; } }
    S.de = de; S.da = da; S.dr = dr; S.dt = dtt;
    // шугаман загвар (агаартай харьцангуй α, β-д салхины уналтыг нэмнэ)
    const ae = S.a + S.wg / V0, be = S.b + S.vg / V0;
    const ad = A.Zu / V0 * S.u + A.ZaV * ae + S.q + A.ZdeV * de;
    const du = A.Xu * S.u + A.Xa * ae - G0 * S.th + A.Xdt * dtt;
    const dq = A.Ma * ae + A.Mad * ad + A.Mq * S.q + A.Mde * de;
    const db_ = A.Yb * be - S.r + G0 / V0 * S.ph + A.YdrV * dr;
    const dp = A.Lb * be + A.Lp * S.p + A.Lr * S.r + A.Lda * da + A.Ldr * dr;
    const drr = A.Nb * be + A.Np * S.p + A.Nr * S.r + A.Nda * da + A.Ndr * dr;
    S.u += du * h; S.a += ad * h; S.q += dq * h; S.th += S.q * h; S.b += db_ * h; S.p += dp * h; S.r += drr * h; S.ph += S.p * h; S.ps = wrapPi(S.ps + S.r * h);
    S.h += S.hd * h; S.x += V * Math.cos(gam_) * Math.cos(S.ps) * h; S.y += (V * Math.cos(gam_) * Math.sin(S.ps) + (+P.xw) * KT) * h; S.t += h;
    if (!Number.isFinite(S.u + S.a + S.q + S.th + S.b + S.p + S.r + S.ph + S.h + S.x + S.y)) { init(); X.note("Тогтворгүй болж задарлаа — өсгөлтийг багасга", true); return; }
    if (Math.abs(S.ph) > 1.2 || Math.abs(S.th) > 0.6) { S.ph = clamp(S.ph, -1.2, 1.2); S.th = clamp(S.th, -0.6, 0.6); }
    ident();
    // шийдвэрийн өндөр 200 ft ба AP салгах 50 ft
    if (!S.dh && S.vm === "GS" && S.h < 200 * FT) { S.dh = 1; dots(); const g2 = S.dg, l2 = S.dl, dv = S.u / KT, ok = Math.abs(l2) <= 0.5 && Math.abs(g2) <= 1 && dv > -5 && dv < 10;
      ev("DA/DH 200 ft"); X.result(`<b>200 ft (DH) дээрх тогтворжилт:</b> LOC ${nf(l2, 2)} цэг, G/S ${nf(g2, 2)} цэг, хурдны зөрүү ${nf(dv, 1)} kt, ${(AP_TURB[P.tb] || AP_TURB[0])[1]} турбулент. <b>${ok ? "Тогтворжсон ойртолт ✓" : "Тогтворжоогүй — go-around"}</b> (шалгуур: LOC ≤ ½ цэг, G/S ≤ 1 цэг, −5…+10 kt — сургалтын).`); if (ok) X.step(6); }
    if (S.h < 50 * FT || S.x > AP_GPI + 400) { S.end = 1; S.ap = 0; ev("AP салгав — 50 ft (autoland загварчлаагүй)"); }
  }
  // doublet-ийн дараах хэлбэлзлээс ω, ζ-г тодорхойлох (оргилын хоорондох хугацаа, логарифм декремент)
  function ident() {
    if (!idf) return; const sig = idf.k === "e" ? S.u : S.r, t = S.t; if (t - idf.t0 < 2.2) { idf.s1 = sig; idf.s0 = sig; return; }
    if (t - idf.tl < idf.dt) return; idf.tl = t;
    if ((idf.s1 - idf.s0) * (sig - idf.s1) < 0 && Math.abs(idf.s1) > 1e-4 && idf.n < 8) { idf.pt[idf.n] = t - idf.dt; idf.pv[idf.n] = idf.s1; idf.n++; }
    idf.s0 = idf.s1; idf.s1 = sig;
    if (idf.n >= 6 || t - idf.t0 > (idf.k === "e" ? 200 : 40)) finishIdent();
  }
  function finishIdent() {
    const f = idf; idf = null; const n_ = f.n; if (n_ < 3) { X.note("Хэлбэлзэл хэт хурдан унтарсан — ω, ζ-г тодорхойлж чадсангүй"); return; }
    let hp = 0; for (let i = 1; i < n_; i++) hp += f.pt[i] - f.pt[i - 1]; hp /= n_ - 1; const Td = 2 * hp;
    let dsum = 0, n = 0; for (let i = 2; i < n_; i++) if (Math.abs(f.pv[i]) > 0 && Math.abs(f.pv[i - 2]) > 0) { dsum += Math.log(Math.abs(f.pv[i - 2] / f.pv[i])); n++; }
    const dl = n ? dsum / n : NaN, z = dl / Math.sqrt(4 * Math.PI * Math.PI + dl * dl), wn = TAU / Td / Math.sqrt(Math.max(1e-6, 1 - z * z));
    const th = f.k === "e" ? MD.ph : (P.yd ? MDy.dr : MD.dr), nm = f.k === "e" ? "Фугоид (u)" : `Dutch roll (r)${P.yd ? ", Y/D асаалттай" : ""}`;
    X.row([nf(S.t, 1), `Таних: ${nm}`, `T_d = ${nf(Td, 2)} с`, `ω_n = ${nf(wn, 3)} рад/с`, `ζ = ${nf(z, 3)}`, `онол ω_n ${nf(th.w, 3)}`, `ζ ${nf(th.z, 3)}`, S.ap ? "AP асаалттай (нөлөөтэй)" : "AP салгасан"]);
    X.result(`<b>${nm}:</b> оргилуудаас T_d = ${nf(Td, 2)} с, логарифм декремент δ = ${nf(dl, 3)} ⇒ ζ = δ/√(4π² + δ²) = <b>${nf(z, 3)}</b>, ω_n = 2π/(T_d√(1 − ζ²)) = <b>${nf(wn, 3)} рад/с</b>. Матрицын хувийн утгаас: ω_n = ${nf(th.w, 3)}, ζ = ${nf(th.z, 3)}.${f.k === "r" && !P.yd ? " ζ бага — Y/D (yaw damper) асааж давтаж харьцуул." : ""}`);
    if (f.k === "e") X.step(3); else X.step(P.yd ? 2 : 1);
  }
  /* ---- дүрслэл ---- */
  function vis() {
    ac.g.position.set(sx(S.x), sy(S.h), sz(S.y)); orient(ac.g, Math.atan2(Math.sin(S.ps) * LSc, Math.cos(S.ps) * HSc), Math.atan(Math.tan(S.th) * VSc / HSc * 0.25), S.ph);
    const surf = (J) => { J.elev.rotation.z = S.de; J.ail[0].rotation.z = S.da; J.ail[1].rotation.z = -S.da; J.rud.rotation.y = -S.dr; };
    surf(ac); surf(side); surf(rear); orient(side.g, 0, S.th, 0); orient(rear.g, -Math.PI / 2, 0, S.ph);
  }
  function trail() { if (trN >= NT) { tr.p.copyWithin(0, 3); trN = NT - 1; } tr.set(trN++, sx(S.x), sy(S.h), sz(S.y)); tr.n(trN); }
  function drawMCP() {
    const W = 1024, H = 150, c = mc; c.fillStyle = "#1e2630"; c.fillRect(0, 0, W, H);
    const on = { ap: S.ap, hdg: S.lm === "HDG", vs: S.vm === "VS", alt: S.vm === "ALT" || S.vm === "ALT*", app: S.locArm || S.gsArm || S.lm.startsWith("LOC") || S.vm.startsWith("GS"), yd: P.yd };
    BTN.forEach(([k, n, u]) => { const x = u * W; c.fillStyle = "#0f172a"; c.fillRect(x - 70, 78, 140, 56); c.fillStyle = on[k] ? "#22c55e" : "#334155"; c.fillRect(x - 40, 84, 80, 8); txt(c, n, x, 113, { f: F(19, 800), c: "#e2e8f0", a: "center" }); });
    const win = (x, lbl, v) => { c.fillStyle = "#000"; c.fillRect(x - 70, 26, 140, 40); txt(c, lbl, x, 14, { f: F(16, 700), c: "#94a3b8", a: "center" }); txt(c, v, x, 47, { f: FM(26), c: "#fbbf24", a: "center" }); };
    win(0.08 * W, "SPD kt", "140"); win(0.24 * W, "HDG °T", String(+P.hdg).padStart(3, "0")); win(0.43 * W, "V/S fpm", (+P.vs > 0 ? "+" : "") + P.vs); win(0.6 * W, "ALT ft AAL", String(+P.alt)); win(0.76 * W, "ILS", "ХЗБ 29"); win(0.92 * W, "Y/D", P.yd ? "ON" : "OFF");
    mtex.needsUpdate = true;
  }
  function drawPFD() {
    dots(); const dg = S.dg, dl = S.dl, V = AP_V + S.u;
    pfd.set((c, W, H) => {
      const cx = W / 2 - 10, cy = 232, pp = 7;
      c.save(); c.beginPath(); c.rect(cx - 125, cy - 135, 250, 270); c.clip(); c.translate(cx, cy); c.rotate(-S.ph); const off = S.th * R2D * pp;
      c.fillStyle = "#1d4ed8"; c.fillRect(-400, -800 + off, 800, 800); c.fillStyle = "#92400e"; c.fillRect(-400, off, 800, 800); c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.moveTo(-400, off); c.lineTo(400, off); c.stroke();
      for (let d = -20; d <= 20; d += 5) { if (!d) continue; const y = off - d * pp, w = d % 10 ? 22 : 45; c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y); c.stroke(); if (!(d % 10)) txt(c, String(Math.abs(d)), w + 6, y, { f: F(16, 700), c: "#fff" }); }
      c.restore();
      c.strokeStyle = "#facc15"; c.lineWidth = 5; c.beginPath(); c.moveTo(cx - 70, cy); c.lineTo(cx - 22, cy); c.lineTo(cx - 22, cy + 10); c.moveTo(cx + 70, cy); c.lineTo(cx + 22, cy); c.lineTo(cx + 22, cy + 10); c.stroke(); c.fillStyle = "#facc15"; c.fillRect(cx - 4, cy - 4, 8, 8);
      // хурд ба өндрийн тууз
      c.fillStyle = "#334155"; c.fillRect(6, cy - 135, 74, 270); c.fillRect(W - 92, cy - 135, 86, 270);
      for (let k = -6; k <= 6; k++) { const v = Math.round(V / KT / 10) * 10 + k * 10, y = cy - (v - V / KT) * 4; if (y < cy - 130 || y > cy + 130) continue; txt(c, String(v), 70, y, { f: F(16, 700), c: "#e2e8f0", a: "right" }); }
      const hf = S.h / FT; for (let k = -6; k <= 6; k++) { const v = Math.round(hf / 100) * 100 + k * 100, y = cy - (v - hf) * 0.45; if (y < cy - 130 || y > cy + 130) continue; txt(c, String(v), W - 12, y, { f: F(16, 700), c: "#e2e8f0", a: "right" }); }
      c.fillStyle = "#000"; c.fillRect(4, cy - 16, 80, 32); c.fillRect(W - 96, cy - 16, 92, 32); txt(c, nf(V / KT, 0), 44, cy, { f: FM(22), c: "#fff", a: "center" }); txt(c, nf(hf, 0), W - 50, cy, { f: FM(20), c: "#fff", a: "center" });
      txt(c, `${S.hd >= 0 ? "+" : ""}${nf(S.hd / FT * 60, 0)}`, W - 50, cy + 150, { f: FM(18), c: "#e2e8f0", a: "center" }); txt(c, `${nf(wrap360(290 + S.ps * R2D), 0)}°T`, cx, H - 18, { f: FM(22), c: "#e2e8f0", a: "center" });
      // LOC (доор) ба G/S (баруун) хазайлт
      c.fillStyle = "#e2e8f0"; for (const k of [-2, -1, 1, 2]) { c.beginPath(); c.arc(cx + k * 45, cy + 150, 5, 0, TAU); c.fill(); c.beginPath(); c.arc(cx + 145, cy + k * 45, 5, 0, TAU); c.fill(); }
      const dia = (x, y) => { c.fillStyle = "#e879f9"; c.beginPath(); c.moveTo(x, y - 10); c.lineTo(x + 10, y); c.lineTo(x, y + 10); c.lineTo(x - 10, y); c.closePath(); c.fill(); };
      dia(cx - clamp(dl, -2.4, 2.4) * 45, cy + 150); dia(cx + 145, cy + clamp(dg, -2.4, 2.4) * 45);
      // FMA
      c.fillStyle = "#111827"; c.fillRect(0, 0, W, 62); c.strokeStyle = "#475569"; for (const xx of [W * 0.25, W * 0.55, W * 0.82]) { c.beginPath(); c.moveTo(xx, 4); c.lineTo(xx, 58); c.stroke(); }
      txt(c, S.ap ? "SPEED" : "", W * 0.125, 22, { f: F(18, 800), c: "#4ade80", a: "center" });
      txt(c, S.ap ? S.lm : "", W * 0.4, 22, { f: F(20, 800), c: "#4ade80", a: "center" }); txt(c, S.locArm ? "LOC" : "", W * 0.4, 46, { f: F(16, 700), c: "#f8fafc", a: "center" });
      txt(c, S.ap ? S.vm.replace("GS", "G/S") : "", W * 0.685, 22, { f: F(20, 800), c: "#4ade80", a: "center" }); txt(c, S.gsArm ? "G/S" : "", W * 0.685, 46, { f: F(16, 700), c: "#f8fafc", a: "center" });
      txt(c, S.ap ? "CMD" : "AP OFF", W * 0.91, 22, { f: F(18, 800), c: S.ap ? "#4ade80" : "#f87171", a: "center" }); txt(c, P.yd ? "Y/D" : "", W * 0.91, 46, { f: F(16, 700), c: "#f8fafc", a: "center" });
    });
  }
  function chartFor() {
    const k = P.ch || "ils";
    if (k === "lon") return { x: "t, с", y: "θ, ° · Δu, kt · VS, ×100 fpm", type: "line", series: [{ n: "θ, °", c: "#dc2626" }, { n: "Δu, kt", c: "#2563eb" }, { n: "VS, ×100 fpm", c: "#16a34a" }] };
    if (k === "lat") return { x: "t, с", y: "φ, ° · β, ° · r, °/с", type: "line", series: [{ n: "φ, °", c: "#7c3aed" }, { n: "β, °", c: "#f59e0b" }, { n: "r, °/с", c: "#0891b2" }] };
    return { x: "t, с", y: "Хазайлт, цэг", type: "line", series: [{ n: "LOC, цэг", c: "#e11d48" }, { n: "G/S, цэг", c: "#2563eb" }], lines: [{ y: 1, c: "#94a3b8" }, { y: -1, c: "#94a3b8" }] };
  }
  function plotNow() {
    const t = +S.t.toFixed(2), k = P.ch || "ils";
    if (k === "lon") { X.plot(0, t, +(S.th * R2D).toFixed(3)); X.plot(1, t, +(S.u / KT).toFixed(3)); X.plot(2, t, +(S.hd / FT * 60 / 100).toFixed(3)); }
    else if (k === "lat") { X.plot(0, t, +(S.ph * R2D).toFixed(3)); X.plot(1, t, +(S.b * R2D).toFixed(3)); X.plot(2, t, +(S.r * R2D).toFixed(3)); }
    else { dots(); X.plot(0, t, +clamp(S.dl, -5, 5).toFixed(3)); X.plot(1, t, +clamp(S.dg, -5, 5).toFixed(3)); }
  }
  const mrow = (e, nm) => e ? (e.im ? `ω_n ${nf(e.w, 3)} рад/с, ζ ${nf(e.z, 3)}, T ${nf(TAU / e.im, 1)} с` : e.re < 0 ? `τ = ${nf(-1 / e.re, 2)} с` : `тогтворгүй, T₂ = ${nf(Math.LN2 / e.re, 0)} с`) : "—";
  function renderUI() { uiMount(X, `<div style="display:grid;gap:4px;font-size:12.5px;line-height:1.45"><b>Онгоцны хөдөлгөөний горимууд (хувийн утга)</b><div data-m></div></div>`, () => {}, ust); ust.k = {}; liveUI(); }
  function liveUI() {
    if (!ust.box) return; const Mm = P.yd ? MDy : MD;
    setHTML(ust, "[data-m]", `Богино үе: ${mrow(MD.sp)}<br>Фугоид: ${mrow(MD.ph)}<br>Dutch roll${P.yd ? " (Y/D)" : ""}: <b>${mrow(Mm.dr)}</b><br>Хазайлтын (roll) горим: ${mrow(MD.roll)}<br>Спираль: ${mrow(MD.spiral)}`);
  }
  function startDbl(k) { S.dbl = { k, t0: S.t }; idf = { k, t0: S.t, tl: S.t, dt: k === "e" ? 0.5 : 0.05, pt: new Float64Array(8), pv: new Float64Array(8), n: 0, s0: 0, s1: 0 }; X.setParam("ch", k === "e" ? "lon" : "lat"); X.chartCfg(chartFor()); X.note(k === "e" ? "Өндрийн жолооны doublet ±3° — фугоидыг (u) ажиглана" : "Чиглэлийн жолооны doublet ±6° — Dutch roll-ыг (r) ажиглана"); }
  const I = {
    title: "Автомат нислэгийн удирдлага: онгоцны горимууд, каскад контур, ALT/VS/HDG, LOC/G/S барих, yaw damper",
    goal: "Онгоцны <b>дагуу</b> (богино үе, фугоид) ба <b>хажуугийн</b> (Dutch roll, roll, спираль) хөдөлгөөний горимуудыг хувийн утгаар тооцож, <b>doublet</b> өдөөлтөөр ω_n, ζ-г туршилтаар тодорхойлно; автопилотын <b>каскад контур</b> (θ, φ дотоод → VS, ALT, HDG, LOC, G/S гадаад)-ын өсгөлтийг тааруулна; MCP-ээр горим сонгож <b>armed → captured</b> шилжилтийг (ALT*, LOC*, G/S*) ажиглана; <b>yaw damper</b>-ийн нөлөө, турбулент ба хажуугийн салхитай <b>ILS ойртолт</b>ыг 200 ft-ийн тогтворжилтын шалгуураар үнэлнэ.",
    kit: ["Онгоцны шугаман загвар (ойртолтын тохиргоо, 140 kt — сургалтын дериватив)", "Автопилот: MCP/FCU, PFD, FMA, A/THR (хурд барих)", "ILS: LOC (θ_½ = 1.54°), G/S 3° (зохиомол ХЗБ 29)", "Dryden турбулент (1-р эрэмбийн хялбаршуулалт), хажуугийн салхи"],
    theory: "<p><b>Дагуу:</b> [u̇ α̇ q̇ θ̇]ᵀ = A·[u α q θ]ᵀ + B·[δe δT]ᵀ. Богино үе ω²_sp ≈ Z_α·M_q/V − M_α, 2ζω ≈ −(M_q + M_α̇ + Z_α/V); фугоид (Ланчестер) ω_p ≈ √2·g/V, ζ_p ≈ −X_u/(2ω_p). <b>Хажуу:</b> [β̇ ṗ ṙ φ̇]: Dutch roll ω²_DR ≈ N_β + (Y_β/V)N_r, roll τ ≈ −1/L_p, спираль L_β·N_r &gt; N_β·L_r үед тогтвортой. Doublet-ийн хариунаас: δ = ln(A_i/A_(i+1)), ζ = δ/√(4π² + δ²), ω_n = 2π/(T_d√(1 − ζ²)).</p>" +
      "<p><b>Каскад:</b> дотоод контур δe = −K_θ(θ_c − θ) + K_q·q, δa = K_φ(φ_c − φ) − K_p·p; гадаад: VS → θ_c = K(VS_c − ḣ) + K_I∫; ALT: VS_c = Δh/τ; HDG: φ_c = K_ψ·Δψ (≤ 25°); LOC: φ_c = −(K_y·y + K_ẏ·ẏ + K_I∫y); G/S: VS_c = −V·sin 3° − Δh_GS/τ. Гадаад контурын зурвас дотоодоос 3–5 дахин бага байх ёстой. <b>Yaw damper:</b> δr = K_r·(r − r_wo), washout τ = 2 с — тогтмол эргэлтийг эсэргүүцэхгүй, Dutch roll-ыг сааруулна.</p>" +
      "<p><b>Горимын логик:</b> APP дарахад LOC ба G/S <i>armed</i>; |ε_LOC| &lt; 1 цэг үед LOC* (capture), тогтвортой үед LOC; G/S нь LOC барьсны дараа |ε_GS| &lt; 0.3 цэгт G/S*. V/S-ээс сонгосон өндөрт ойртоход |Δh| &lt; |ḣ|·12 с үед ALT*, дараа нь ALT. ILS: LOC DDM 0.155 = 2 цэг (±105 м босгон дээр), G/S 1 цэг ≈ 0.35°.</p>" +
      "<p class='lab-muted'>Дериватив, өсгөлт, шалгуур — сургалтын утга; autoland, flare, хөдөлгүүрийн динамик, Пито-статик багажийн алдааг тусгаагүй. Бодит нислэгт ашиглахгүй.</p>",
    safety: "Нислэгийн туршилт (doublet, yaw damper унтраах) зөвхөн батлагдсан хөтөлбөр, аюулгүй өндөрт (≥ 3000 ft AGL) хийгдэнэ. Автопилотыг ашиглахдаа FMA-г үргэлж уншиж (armed/active горим), горим солигдсоныг дуудаж баталгаажуулна. Ойртолт DA/DH-д тогтворжоогүй бол заавал go-around. Газар дээр автопилотын туршилт хийхдээ жолооны гадаргуугийн ойр хүн байхгүйг шалгаж, гидравлик асаах тухай анхааруулна.",
    steps: ["Хөдөлгөөний горимуудын хувийн утга (ω_n, ζ, τ)-ыг уншина", "AP салгаж чиглэлийн жолооны doublet-ээр Dutch roll-ыг таньна (Y/D унтраалттай)", "Y/D асааж Dutch roll-ын сааралтыг харьцуулна", "Өндрийн жолооны doublet-ээр фугоидыг таньна", "V/S-ээс сонгосон өндөрт ALT* → ALT шилжилт, хэтрэлтийг хэмжинэ", "APP: LOC ба G/S-ийг armed → captured болгоно", "Турбулент/салхитай ойртолтыг 200 ft-ийн тогтворжилтоор үнэлнэ"],
    params: [
      { k: "alt", n: "MCP: ALT (буудлын түвшнээс)", u: "ft", min: 0, max: 6000, step: 100, v: 3000 },
      { k: "vs", n: "MCP: V/S", u: "fpm", min: -2000, max: 2000, step: 100, v: 0 },
      { k: "hdg", n: "MCP: HDG", u: "°T", min: 0, max: 360, step: 1, v: 320 },
      { k: "kt", n: "Дотоод контур K_θ", u: "рад/рад", min: 0.5, max: 8, step: 0.1, v: 2 },
      { k: "kq", n: "Тонгойлтын хурдны эргэх холбоо K_q", u: "с", min: 0, max: 3, step: 0.1, v: 1 },
      { k: "kp", n: "Хазайлтын контур K_φ", u: "рад/рад", min: 0.3, max: 5, step: 0.1, v: 1.5 },
      { k: "ko", n: "Гадаад контурын өсгөлтийн үржүүлэгч", min: 0.25, max: 4, step: 0.05, v: 1 },
      { k: "yd", n: "Yaw damper (Y/D)", bool: true, v: false },
      { k: "kr", n: "Y/D өсгөлт K_r", u: "с", min: 0.2, max: 3, step: 0.1, v: 1.0 },
      { k: "tb", n: "Турбулент", opts: Object.entries(AP_TURB).map(([k, v]) => [k, v[1]]), v: "0" },
      { k: "xw", n: "Хажуугийн салхи (+ зүүнээс)", u: "kt", min: -25, max: 25, step: 1, v: 0 },
      { k: "tx", n: "Хугацааны хурдасгал", opts: [[1, "×1"], [2, "×2"], [4, "×4"]], v: 2 },
      { k: "ch", n: "График", opts: [["ils", "ILS хазайлт (цэг)"], ["lon", "Дагуу: θ, Δu, VS"], ["lat", "Хажуу: φ, β, r"]], v: "ils" },
    ],
    actions: [{ k: "app", n: "APP (LOC + G/S arm)", icon: "play", pri: true }, { k: "ap", n: "AP CMD асаах / салгах", icon: "zap" }, { k: "hdg", n: "HDG SEL", icon: "shuffle" }, { k: "vsb", n: "V/S", icon: "plus" }, { k: "alt", n: "ALT HOLD", icon: "minus" },
      { k: "dr", n: "Чиглэлийн жолооны doublet", icon: "timer" }, { k: "de", n: "Өндрийн жолооны doublet", icon: "timer" }, { k: "rec", n: "Горимын шинж бүртгэх", icon: "rec" }],
    chart: chartFor(),
    cols: ["t, с", "Үйл явдал", "Өндөр", "Босго хүртэл", "LOC / G/S, цэг", "VS", "IAS", "Горим (хажуу | босоо)"],
    view: { pos: [-0.2, 8.6, 17.0], target: [-0.2, 1.7, 0.2] },
    reset() { init(); MD = apModes(false, +P.kr); MDy = apModes(true, +P.kr); renderUI(); vis(); drawMCP(); drawPFD(); X.result(null); },
    onParam(k) {
      if (!S) return;
      if (k === "kr" || k === "yd") { MDy = apModes(true, +P.kr); liveUI(); drawMCP(); }
      if (k === "ch") X.chartCfg(chartFor());
      if (k === "alt" || k === "vs" || k === "hdg") drawMCP();
    },
    onAction(k) {
      if (!S) return;
      if (S.end && k !== "rec") { init(); X.note("Шинэ ойртолт эхэллээ"); }
      if (k === "app" || k === "ap" || k === "hdg" || k === "alt") press(k);
      else if (k === "vsb") press("vs");
      else if (k === "dr" || k === "de") startDbl(k === "dr" ? "r" : "e");
      else if (k === "rec") { const Mm = P.yd ? MDy : MD; X.row([nf(S.t, 1), "Горимын шинж (хувийн утга)", `SP ${mrow(MD.sp)}`, `PH ${mrow(MD.ph)}`, `DR ${mrow(Mm.dr)}`, `roll ${mrow(MD.roll)}`, `спираль ${mrow(MD.spiral)}`, P.yd ? `Y/D K_r ${+P.kr}` : "Y/D унтраалттай"]); X.step(0); }
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      if (!S.end) { S.acc += dt * (+P.tx || 1); let n = 0; while (S.acc >= 0.01 && n < 30) { S.acc -= 0.01; step(0.01); n++; if (!S || S.end) break; } if (S.acc > 0.05) S.acc = 0; }
      if (gV(dt)) vis(); if (gP(dt)) drawPFD(); if (gMcp(dt)) drawMCP(); if (gUI(dt)) liveUI();
      if (gPl(dt) && !S.end) { plotNow(); trail(); }
    },
    read() {
      if (!S) return []; dots(); const g2 = S.dg, l2 = S.dl;
      return [["Горим", S.ap ? `${S.lm}${S.locArm ? " (LOC arm)" : ""} | ${S.vm}${S.gsArm ? " (G/S arm)" : ""}` : "AP салгасан"], ["Өндөр (AAL)", nf(S.h / FT, 0), "ft"], ["VS", nf(S.hd / FT * 60, 0), "fpm"], ["IAS", nf((AP_V + S.u) / KT, 1), "kt"],
        ["θ / φ", `${nf(S.th * R2D, 1)} / ${nf(S.ph * R2D, 1)}`, "°"], ["LOC / G/S", `${nf(l2, 2)} / ${nf(g2, 2)}`, "цэг"], ["δe / δa / δr", `${nf(S.de * R2D, 1)} / ${nf(S.da * R2D, 1)} / ${nf(S.dr * R2D, 1)}`, "°"], ["Босго хүртэл", nf(-S.x / NM, 2), "NM"]];
    },
    busy: () => !!(S && !S.end),
    snap: () => ({ seed, t: S ? S.t : 0 }),
    load(s) { if (!s || !S) return; const sd = +s.seed; if (Number.isFinite(sd) && (sd >>> 0) !== seed) { seed = sd >>> 0; init(); } },
    dispose() { mtex.dispose(); coneG.dispose(); },
  };
  return I;
};

/* ======================= fms — нислэгийн удирдлагын систем (CDU, LNAV/VNAV, ETA, түлш) ======================= */
// замын цэгүүд ЗОХИОМОЛ (нэр, координат), нисэх буудлын координат ба өндөр ойролцоо — бодит нислэгт ашиглахгүй
const FM_WP = { ZMCK: [47.646, 106.819, 1330], TUULA: [47.95, 105.55], ORKHN: [48.3, 104.2], BULGN: [48.75, 102.85], SELEN: [49.25, 101.4], ZMMN: [49.663, 100.099, 1290],
  KHERL: [47.75, 108.7], TSENK: [47.95, 110.55], MATAD: [48.05, 112.4], ZMCD: [48.135, 114.646, 760] };
const FM_RT = { w: ["ZMCK", "TUULA", "ORKHN", "BULGN", "SELEN", "ZMMN"], e: ["ZMCK", "KHERL", "TSENK", "MATAD", "ZMCD"] };
// хоёр хөдөлгүүрт нарийн их биет онгоцны маягийн туйлын драг ба хөдөлгүүр — СУРГАЛТЫН утга
const FM_AC = { S: 122.6, cd0: 0.022, k: 0.045, mcr: 0.67, mmo: 0.82, c: 1.65e-5, T0: 2 * 117e3, kcl: 0.52, ffIdle: 0.3, taxi: 200, mtow: 79000, mlw: 66000, alt: 1500 };
const FM_NAV = { gnss: [0.05, "GNSS (ANP ≈ 0.05 NM)"], dme: [0.3, "DME/DME (ANP ≈ 0.3 NM)"], irs: [0.2, "Зөвхөн IRS (ANP 2 NM/ц өснө)"] };
const RNM = 6371e3 / NM;
function isa(h) { const T = h < 11000 ? 288.15 - 0.0065 * h : 216.65, p = h < 11000 ? 101325 * (T / 288.15) ** 5.2559 : 22632 * Math.exp(-(h - 11000) / 6341.6); return { T, p, rho: p / (287.05 * T), a: Math.sqrt(1.4 * 287.05 * T) }; }
function fmDrag(W, V, h) { const A = isa(h), q = 0.5 * A.rho * V * V, M = V / A.a, CL = W * G0 / (q * FM_AC.S), wv = M > FM_AC.mcr ? 20 * (M - FM_AC.mcr) ** 4 : 0; return q * FM_AC.S * (FM_AC.cd0 + FM_AC.k * CL * CL + wv); }
// их тойрог: зай (NM) ба эхлэх чиглэл (°T) — haversine
function gcd(a, b) { const p1 = a[0] * D2R, p2 = b[0] * D2R, dp = p2 - p1, dl = (b[1] - a[1]) * D2R, h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * RNM * Math.asin(Math.min(1, Math.sqrt(h))); }
function gcc(a, b) { const p1 = a[0] * D2R, p2 = b[0] * D2R, dl = (b[1] - a[1]) * D2R; return wrap360(Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) * R2D); }
function gci(a, b, f, out) { const d = gcd(a, b) / RNM, o = out || [0, 0]; if (d < 1e-9) { o[0] = a[0]; o[1] = a[1]; return o; } const p1 = a[0] * D2R, l1 = a[1] * D2R, p2 = b[0] * D2R, l2 = b[1] * D2R, A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
  const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2), y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2), z = A * Math.sin(p1) + B * Math.sin(p2); o[0] = Math.atan2(z, Math.hypot(x, y)) * R2D; o[1] = Math.atan2(y, x) * R2D; return o; }
const fmGS = (tas, crs, wdir, wspd) => { const to = (wdir + 180) * D2R, we = wspd * Math.sin(to), wn = wspd * Math.cos(to), c = crs * D2R, al = we * Math.sin(c) + wn * Math.cos(c), cr = we * Math.cos(c) - wn * Math.sin(c); return Math.sqrt(Math.max(1, tas * tas - cr * cr)) + al; };
function econM(W, h, ci) { const A = isa(h); let bm = 0.7, bc = Infinity; for (let M = 0.6; M <= FM_AC.mmo + 1e-9; M += 0.002) { const V = M * A.a, c = (FM_AC.c * fmDrag(W, V, h) * 3600 + ci * 60) / (V / KT); if (c < bc) { bc = c; bm = M; } } return bm; }
// VNAV/LNAV-ийн давталтын тооцоо: o = {pts, h0, W, fuel, t, hcr, ci, wd, ws, hd, hold:{i, min, inb}} → цэг бүрийн ETA, EFOB, TOC, TOD, дээжүүд
function fmFly(o) {
  const pts = o.pts.slice(0, 14), legs = []; let D = 0;
  for (let i = 1; i < pts.length; i++) { const d = gcd(pts[i - 1].p, pts[i].p); legs.push({ d, crs: gcc(pts[i - 1].p, pts[i].p), s0: D }); D += d; }
  const R = { D, wp: [{ n: pts[0].n, s: 0, t: o.t, fuel: o.fuel, h: o.h0 }], samp: [], toc: null, tod: null, unable: 0, hcr: o.hcr, M: econM(o.W, o.hcr, o.ci), hold: null, legs, gAvg: 0 };
  let s = 0, t = o.t, f = o.fuel, W = o.W, h = o.h0, leg = 0, sl = 0, ph = h < o.hcr - 1 ? "clb" : "crz", it = 0, gs_ = 0, gN = 0;
  const tan3 = Math.tan(3 * D2R), hPath = (x) => o.hd + (D - x) * NM * tan3, wAt = (hh) => o.ws * clamp(hh / Math.max(3000, o.hcr), 0.25, 1);
  R.samp.push([0, t, h, f]);
  while (leg < legs.length && it++ < 4000) {
    const L = legs[leg];
    if (L.d - sl <= 1e-6) {
      leg++; sl = 0; R.wp.push({ n: pts[leg].n, s, t, fuel: f, h, gs: gs_ });
      if (o.hold && o.hold.i === leg && leg < legs.length) {
        const A = isa(h), vi = (h < 14000 * FT ? 230 : h < 20000 * FT ? 240 : 265) * KT, tas = Math.min(vi * Math.sqrt(1.225 / A.rho), 0.83 * A.a), ff = FM_AC.c * fmDrag(W, tas, h), T_ = o.hold.min * 60;
        const lt = h <= 14000 * FT ? 1 : 1.5, tb = Math.atan(tas * 3 * D2R / G0) > 25 * D2R ? 25 * D2R : Math.atan(tas * 3 * D2R / G0), rad = tas * tas / (G0 * Math.tan(tb)) / NM;
        const rel = wrap360(L.crs - o.hold.inb), entry = rel <= 110 || rel >= 290 ? "DIRECT" : rel <= 180 ? "TEARDROP" : "PARALLEL";
        R.hold = { fix: pts[leg].n, p: pts[leg].p, t0: t, fuel: ff * T_, ff, tas, lt, rad, leg: tas * lt * 60 / NM, entry, inb: o.hold.inb, rel, bank: tb * R2D, h };
        t += T_; f -= ff * T_; W -= ff * T_; R.wp[R.wp.length - 1].hold = 1;
      }
      continue;
    }
    const A = isa(h), ds = Math.min(ph === "clb" ? 2 : 4, L.d - sl), hp = hPath(s + ds), wsp = wAt(h);
    let tas, ff, gs, dt;
    if (h > hp + 1 || ph === "des") {
      if (ph !== "des") { ph = "des"; R.tod = { s, t, fuel: f, h }; }
      tas = Math.min(280 * KT * Math.sqrt(1.225 / A.rho), 0.76 * A.a); ff = FM_AC.ffIdle; gs = fmGS(tas / KT, L.crs, o.wd, wsp) * KT; dt = ds * NM / gs; h = Math.max(o.hd, Math.min(h, hp));
    } else if (ph === "clb") {
      tas = Math.min((h < 10000 * FT ? 250 : 280) * KT * Math.sqrt(1.225 / A.rho), 0.76 * A.a); const Th = FM_AC.T0 * FM_AC.kcl * (A.rho / 1.225) ** 0.75, Dg = fmDrag(W, tas, h), gm = (Th - Dg) / (W * G0);
      ff = FM_AC.c * 0.95 * Th; gs = fmGS(tas / KT, L.crs, o.wd, wsp) * KT; dt = ds * NM / gs;
      if (gm * tas < 300 * FT / 60) { R.unable = 1; R.hcr = h; ph = "crz"; R.toc = { s, t, fuel: f, h }; }
      else { h = Math.min(o.hcr, hp, h + tas * dt * gm); R.gAvg += gm; gN++; if (h >= o.hcr - 1) { ph = "crz"; R.toc = { s: s + ds, t: t + dt, fuel: f - ff * dt, h }; } }
    } else { tas = Math.min(R.M, FM_AC.mmo) * A.a; ff = FM_AC.c * fmDrag(W, tas, h); gs = fmGS(tas / KT, L.crs, o.wd, wsp) * KT; dt = ds * NM / gs; }
    gs_ = gs / KT; t += dt; f -= ff * dt; W -= ff * dt; s += ds; sl += ds; if (R.samp.length < 1500) R.samp.push([s, t, h, f]);
  }
  R.gAvg = gN ? R.gAvg / gN : 0; R.trip = o.fuel - f; R.time = t - o.t; R.efob = f; R.lw = W; return R;
}
M.fms = (X) => {
  const P = X.p, MX = -1.6, MZ = -1.25, MW = 11.0, MD = 4.6, LAT0 = 48.25, LON0 = 107, KX = MW / (16 * Math.cos(LAT0 * D2R)), ust = { box: null, k: {} };
  const mp = (lat, lon) => [MX + (lon - LON0) * Math.cos(LAT0 * D2R) * KX, MZ - (lat - LAT0) * KX];
  let S = null, seed = newSeed(), r = rng(seed), page = "INIT", pend = "", rLine = null, hLine = null, markers = [], lbls = [], route = [];
  const gV = gate(10), gC = gate(4), gN = gate(6), gUI = gate(3);
  /* ---- 3D: газрын зургийн ширээ ---- */
  X.add(X.box(MW + 0.3, 0.12, MD + 0.3, "#1e293b", { r: 0.6 }), MX, 0, MZ);
  const [mcv, mc] = canvas(1024, 428);
  (() => { const W = 1024, H = 428, q = rng(31); mc.fillStyle = "#2c3a2a"; mc.fillRect(0, 0, W, H);
    for (let i = 0; i < 64; i++) for (let j = 0; j < 27; j++) { const v = 0.5 + 0.5 * Math.sin(i * 0.23 + j * 0.41) * Math.cos(i * 0.11 - j * 0.19) + 0.3 * q(); mc.fillStyle = `rgba(${170 + 50 * v},${150 + 40 * v},${100 + 20 * v},${0.1 + 0.2 * v})`; mc.fillRect(i * 16, j * 16, 16, 16); }
    const px = (lat, lon) => { const [x, z] = mp(lat, lon); return [(x - MX + MW / 2) / MW * W, (z - MZ + MD / 2) / MD * H]; };
    mc.strokeStyle = "rgba(226,232,240,0.3)"; mc.lineWidth = 1.5;
    for (let lo = 99; lo <= 115; lo++) { const [a] = px(48, lo); mc.beginPath(); mc.moveTo(a, 0); mc.lineTo(a, H); mc.stroke(); if (lo % 2 === 1) txt(mc, lo + "°E", a + 3, H - 12, { f: F(16, 700), c: "#cbd5e1" }); }
    for (let la = 46; la <= 50; la++) { const [, b] = px(la, 107); mc.beginPath(); mc.moveTo(0, b); mc.lineTo(W, b); mc.stroke(); txt(mc, la + "°N", 4, b - 10, { f: F(16, 700), c: "#cbd5e1" }); }
    txt(mc, "Сургалтын зураг · замын цэгүүд зохиомол", 14, 20, { f: F(18, 700), c: "#e2e8f0" }); })();
  const mtex = ctex(mcv), map = new T.Mesh(new T.PlaneGeometry(MW, MD), new T.MeshBasicMaterial({ map: mtex, toneMapped: false })); map.rotation.x = -Math.PI / 2; map.position.set(MX, 0.125, MZ); X.g.add(map);
  X.tag(map, "Маршрутын газрын зураг (их тойргийн шугамаар), TOC/TOD, хүлээлгийн тойрог");
  const ac = jet(X, { s: 0.75, c: "#f8fafc", c2: "#2563eb" }); X.g.add(ac.g); X.tag(ac.g, "Онгоц (бодит салхиар нисч буй)");
  const tocM = X.sphere(0.09, own(X, "#22c55e", { e: "#22c55e", ei: 0.6 })), todM = X.sphere(0.09, own(X, "#38bdf8", { e: "#38bdf8", ei: 0.6 })); X.g.add(tocM, todM); X.tag(tocM, "T/C — авиралтын төгсгөл (TOC)"); X.tag(todM, "T/D — буултын эхлэл (TOD)");
  const lTOC = X.label("T/C", tocM), lTOD = X.label("T/D", todM);
  const hold = bline(X, 65, "#f472b6", { loop: true });
  /* ---- CDU (ARINC 739 маягийн 14 мөр × 24 тэмдэгт) ---- */
  const cdu = new T.Group(); X.add(cdu, -6.0, 0, 2.2); cdu.rotation.y = 0.25;
  cdu.add(X.rbox(2.7, 3.4, 0.5, 0.08, "#2a2f36", { r: 0.5 })); cdu.children[0].rotation.x = -0.12;
  const scr = X.screen(1.9, 1.58, { px: 480, bg: "#05070a" }); scr.mesh.position.set(0, 2.45, 0.27); cdu.add(scr.mesh); X.tag(scr.mesh, "CDU-ийн дэлгэц (MCDU): мөр бүрийн хажуугийн LSK товчоор сонгоно");
  const keyM = X.mat("#475569", { r: 0.5 }), lsk = [];
  for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { const b = X.box(0.2, 0.12, 0.1, keyM); b.position.set(sd * 1.14, 3.06 - i * 0.215, 0.24); cdu.add(b); lsk.push(b); X.tag(b, `LSK ${sd < 0 ? "L" : "R"}${i + 1}`, () => lskPress(sd < 0 ? "L" : "R", i)); }
  const [kcv, kc] = canvas(512, 256), ktex = ctex(kcv), kplate = new T.Mesh(new T.PlaneGeometry(2.3, 1.15), new T.MeshBasicMaterial({ map: ktex, toneMapped: false })); kplate.position.set(0, 0.95, 0.27); cdu.add(kplate);
  const KEYS = ["INIT", "RTE", "LEGS", "HOLD", "PERF", "PROG", "DIR", "EXEC"];
  (() => { kc.fillStyle = "#2a2f36"; kc.fillRect(0, 0, 512, 256); KEYS.forEach((k, i) => { const x = 14 + (i % 4) * 124, y = 20 + Math.floor(i / 4) * 116; kc.fillStyle = k === "EXEC" ? "#14532d" : "#475569"; kc.fillRect(x, y, 112, 92); txt(kc, k, x + 56, y + 46, { f: F(26, 800), c: "#f8fafc", a: "center" }); }); ktex.needsUpdate = true; })();
  const kbm = basic(X, "#000000", 0.001); kbm.colorWrite = false;
  KEYS.forEach((k, i) => { const b = new T.Mesh(new T.BoxGeometry(0.5, 0.42, 0.08), kbm); b.position.set(-1.15 + (14 + (i % 4) * 124 + 56) / 512 * 2.3, 0.95 + 1.15 / 2 - (20 + Math.floor(i / 4) * 116 + 46) / 256 * 1.15, 0.3); cdu.add(b); X.tag(b, `CDU: ${k}`, () => keyPress(k)); });
  X.tag(cdu.children[0], "Control Display Unit (CDU) — FMS-ийн оруулга, хуудас: INIT, RTE, LEGS, HOLD, PERF, PROG, DIR, EXEC");
  // ND ба босоо профиль
  X.add(X.box(0.14, 1.2, 0.14, "#334155", { m: 0.5 }), -1.3, 0, 2.3);
  const nd = X.screen(2.6, 2.6, { px: 512, bg: "#000000" }); nd.mesh.position.set(-1.3, 2.25, 2.4); nd.mesh.rotation.x = -0.3; X.g.add(nd.mesh); X.tag(nd.mesh, "Навигацийн дэлгэц (ND, MAP горим, курс дээш): маршрут, RNP коридор, TOC/TOD, хүлээлэг");
  X.add(X.box(0.14, 1.0, 0.14, "#334155", { m: 0.5 }), 3.9, 0, 2.3);
  const vp = X.screen(4.6, 2.2, { px: 720, bg: "#0b1220" }); vp.mesh.position.set(3.9, 1.95, 2.4); vp.mesh.rotation.x = -0.3; X.g.add(vp.mesh); X.tag(vp.mesh, "Босоо профилийн харагдац (VSD): төлөвлөсөн ба бодит өндөр, TOC, TOD, замын цэг");
  /* ---- маршрут ба төлөвлөлт ---- */
  const wpP = (n) => ({ n, p: [FM_WP[n][0], FM_WP[n][1]] });
  const fcst = () => ({ wd: +P.wd, ws: +P.ws }), actW = () => ({ wd: +P.wd, ws: Math.max(0, +P.ws + (+P.wdx)) });
  function startState() { const rt = FM_RT[P.rt] || FM_RT.w, o = FM_WP[rt[0]]; const fuel = +P.fuel * 1000 - FM_AC.taxi; return { h: o[2], W: +P.zfw * 1000 + fuel, fuel, t: (+P.dep) * 3600 }; }
  function holdOpt(pts) { const i = pts.findIndex((q) => q.n === P.hfix); return S && S.holdOn && i > 0 && i < pts.length - 1 ? { i, min: +P.hmin, inb: +P.hin } : null; }
  function plan() {
    const st = S.st0, dest = FM_WP[route[route.length - 1].n], base = { pts: route, h0: st.h, W: st.W, fuel: st.fuel, t: st.t, hcr: +P.fl * 100 * FT, ci: +P.ci, hd: dest[2] || 1000, hold: holdOpt(route) };
    S.pl = fmFly(Object.assign({}, base, fcst())); S.ac = fmFly(Object.assign({}, base, actW())); S.dirty = 1; draw3D();
  }
  function newFlight() {
    const rt = FM_RT[P.rt] || FM_RT.w; route = rt.map(wpP); r = rng(seed);
    S = { st0: null, pl: null, ac: null, fly: 0, tt: 0, k: 0, wpi: 1, xtk: 0, anp: 0, tIrs: 0, holdOn: S ? S.holdOn : 0, dirty: 1, done: 0, sOff: 0 }; S.st0 = startState(); plan(); X.plotClear(); X.result(null);
  }
  // онгоцны одоогийн төлөв (бодит дээжээс хугацаагаар)
  const CU = { s: 0, h: 0, fuel: 0, t: 0 }, PA = { p: [0, 0], crs: 0, i: 0 }, XY = [0, 0], GQ = [0, 0];
  function cur() {
    const A = S.ac.samp, t = S.ac.wp[0].t + S.tt; let k = clamp(S.k, 0, A.length - 1); while (k < A.length - 1 && A[k + 1][1] <= t) k++; S.k = k;
    const a = A[k], b = A[Math.min(k + 1, A.length - 1)], f = b[1] > a[1] ? clamp((t - a[1]) / (b[1] - a[1]), 0, 1) : 0;
    CU.s = lerp(a[0], b[0], f); CU.h = lerp(a[2], b[2], f); CU.fuel = lerp(a[3], b[3], f); CU.t = t; return CU;
  }
  function posAt(R, s) { for (let i = 0; i < R.legs.length; i++) { const L = R.legs[i]; if (s <= L.s0 + L.d + 1e-6 || i === R.legs.length - 1) { const f = L.d > 0 ? clamp((s - L.s0) / L.d, 0, 1) : 0; gci(route[i].p, route[i + 1].p, f, PA.p); PA.crs = L.crs; PA.i = i; return PA; } } PA.p[0] = route[0].p[0]; PA.p[1] = route[0].p[1]; PA.crs = 0; PA.i = 0; return PA; }
  function draw3D() {
    kill(rLine); markers.forEach(kill); markers = []; lbls.forEach((l) => l.show(false));
    const pts = []; for (let i = 1; i < route.length; i++) for (let k = 0; k <= 24; k++) { const q = gci(route[i - 1].p, route[i].p, k / 24), [x, z] = mp(q[0], q[1]); pts.push(new T.Vector3(x, 0.2, z)); }
    const g = new T.BufferGeometry().setFromPoints(pts); rLine = new T.Line(g, new T.LineBasicMaterial({ color: X.col("#e879f9") })); X.g.add(rLine);
    route.forEach((w, i) => { const [x, z] = mp(w.p[0], w.p[1]), m = X.cyl(0, 0.09, 0.26, i === 0 || i === route.length - 1 ? "#facc15" : "#e879f9"); m.position.set(x, 0.13, z); X.g.add(m); markers.push(m);
      if (!lbls[i]) lbls[i] = X.label("", [0, 0, 0]); lbls[i].set(w.n); lbls[i].pos = [x, 0.55, z]; lbls[i].show(true); });
    const R = S.pl; if (R.toc) { const q = posAt(R, R.toc.s).p, [x, z] = mp(q[0], q[1]); tocM.position.set(x, 0.3, z); tocM.visible = true; } else tocM.visible = false;
    if (R.tod) { const q = posAt(R, R.tod.s).p, [x, z] = mp(q[0], q[1]); todM.position.set(x, 0.3, z); todM.visible = true; } else todM.visible = false;
    lTOC.show(tocM.visible); lTOD.show(todM.visible);
    if (R.hold) { const H = R.hold, pr = holdPts(H); pr.forEach(([e, n], i) => { const lat = H.p[0] + n / 60, lon = H.p[1] + e / (60 * Math.cos(H.p[0] * D2R)), [x, z] = mp(lat, lon); hold.set(i, x, 0.22, z); }); hold.n(pr.length); hold.line.visible = true; } else hold.line.visible = false;
  }
  // хүлээлгийн тойргийн цэгүүд (NM, зүүн/хойд): баруун эргэлттэй стандарт, inbound нь цэг рүү
  function holdPts(H) {
    const ib = H.inb * D2R, u = [Math.sin(ib), Math.cos(ib)], rt = [Math.cos(ib), -Math.sin(ib)], R_ = Math.max(0.3, H.rad), Lg = H.leg, out = [];
    for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; out.push([rt[0] * R_ + (-rt[0] * Math.cos(a) + u[0] * Math.sin(a)) * R_, rt[1] * R_ + (-rt[1] * Math.cos(a) + u[1] * Math.sin(a)) * R_]); }
    for (let k = 1; k <= 15; k++) { const f = k / 16; out.push([2 * rt[0] * R_ - u[0] * Lg * f, 2 * rt[1] * R_ - u[1] * Lg * f]); }
    for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16, cx_ = rt[0] * R_ - u[0] * Lg, cy_ = rt[1] * R_ - u[1] * Lg; out.push([cx_ + (rt[0] * Math.cos(a) - u[0] * Math.sin(a)) * R_, cy_ + (rt[1] * Math.cos(a) - u[1] * Math.sin(a)) * R_]); }
    for (let k = 1; k <= 15; k++) { const f = k / 16; out.push([-u[0] * Lg * (1 - f), -u[1] * Lg * (1 - f)]); }
    return out;
  }
  /* ---- CDU хуудсууд ---- */
  const hhmm = (t) => { t = ((t % 86400) + 86400) % 86400; return `${String(Math.floor(t / 3600)).padStart(2, "0")}${String(Math.floor(t / 60) % 60).padStart(2, "0")}Z`; };
  const t1 = (v) => nf(v / 1000, 1);
  function pageRows() {
    const R = S.pl, st = S.st0, gw = st.W, res = FM_AC.c * fmDrag(gw * 0.85, 210 * KT * Math.sqrt(1.225 / isa(FM_AC.alt).rho), FM_AC.alt) * 1800, alt = 1500;
    if (page === "INIT") return ["PERF INIT", [["GW/CRZ CG", `${t1(gw)}/28.0%`, "TRIP/WIND", `${t1(R.trip)}/${P.wd}°${P.ws}`], ["FUEL", t1(st.fuel + FM_AC.taxi), "CRZ ALT", `FL${P.fl}`], ["ZFW", nf(+P.zfw, 1), "OPT/MAX", `FL${S.opt}/FL${S.max}`], ["RESERVES", t1(res + alt), "COST INDEX", String(P.ci)], ["TAXI", "0.2", "ECON M", `.${Math.round(R.M * 1000)}`], ["", "", "EFOB DEST", t1(R.efob)]], "т"];
    if (page === "RTE") return ["RTE 1", [["ORIGIN", route[0].n, "DEST", route[route.length - 1].n], ["CO RTE", P.rt === "w" ? "ZMCKZMMN1" : "ZMCKZMCD1", "FLT NO", "SGT101"], ["VIA", "DIRECT", "TO", route[1] ? route[1].n : ""], ["", "", "", ""], ["", "", "DIST", nf(R.D, 0) + "NM"], ["", "", "", "ACTIVATE>"]]];
    if (page === "LEGS" || page === "DIR") { const rows = []; for (let i = 1; i <= 5; i++) { const w = route[i]; if (!w) { rows.push(["", "", "", ""]); continue; } const L = R.legs[i - 1], p = R.wp[i] || {}; rows.push([`${nf(L.crs, 0).padStart(3, "0")}°  ${nf(L.d, 0)}NM`, (page === "DIR" ? "<" : "") + w.n, hhmm(p.t || 0), p.h != null ? (p.h > 3000 ? `FL${Math.round(p.h / FT / 100)}` : nf(p.h / FT, 0)) : ""]); } rows.push(["", pend ? pend : "", "", pend ? "EXEC*" : ""]); return [page === "DIR" ? "DIR TO" : "ACT RTE 1 LEGS", rows]; }
    if (page === "PERF") return ["VNAV", [["ECON CLB", "280/.76", "T/C", R.toc ? `${nf(R.toc.s, 0)}NM ${hhmm(R.toc.t)}` : "----"], ["AVG CLB GRAD", `${nf(R.gAvg * 100, 1)}%`, "T/C FUEL", R.toc ? t1(st.fuel - R.toc.fuel) : "--"], ["ECON CRZ", `M.${Math.round(R.M * 1000)}`, "T/D", R.tod ? `${nf(R.D - R.tod.s, 0)}NM TO GO` : "----"], ["DES PATH", "3.0°", "3:1 RULE", `${nf(((R.tod ? R.tod.h : R.hcr) - (FM_WP[route[route.length - 1].n][2] || 0)) / FT / 1000 * 3, 0)}NM`], ["", R.unable ? "UNABLE CRZ ALT" : "", "", ""], ["", "", "", ""]]];
    if (page === "HOLD") { const H = R.hold; return ["HOLD", [["FIX", S.holdOn ? P.hfix : "-----", "SPD/TGT", H ? `${nf(H.tas / KT, 0)}KT TAS` : "---"], ["INBD CRS/DIR", `${String(P.hin).padStart(3, "0")}°/R TURN`, "LEG TIME", H ? `${H.lt} MIN` : "---"], ["ENTRY", H ? H.entry : "----", "BANK", H ? `${nf(H.bank, 0)}°` : "--"], ["HOLD TIME", `${P.hmin} MIN`, "FUEL", H ? t1(H.fuel) : "--"], ["RADIUS", H ? `${nf(H.rad, 1)}NM` : "--", "LEG DIST", H ? `${nf(H.leg, 1)}NM` : "--"], ["", "", "", S.holdOn ? "EXIT HOLD>" : "ACTIVATE>"]]]; }
    const c = S.fly ? cur() : { s: 0, fuel: st.fuel, t: st.t, h: st.h }, nx = R.wp.find((w) => w.s > c.s + 0.01) || R.wp[R.wp.length - 1];
    return ["PROGRESS", [["TO", nx.n, "DTG", `${nf(Math.max(0, nx.s - c.s), 0)}NM`], ["ETA", hhmm(nx.t), "FUEL", t1(nx.fuel)], ["DEST", route[route.length - 1].n, "ETA/EFOB", `${hhmm(R.wp[R.wp.length - 1].t)}/${t1(R.efob)}`], ["XTK", `${S.xtk >= 0 ? "R" : "L"}${nf(Math.abs(S.xtk), 2)}`, "RNP/ANP", `${P.rnp}/${nf(S.anp, 2)}`], ["WIND", `${P.wd}°/${P.ws}KT`, "GS", nf(S.gsNow || 0, 0)], ["", S.anp > +P.rnp ? "UNABLE RNP" : "", "", ""]]];
  }
  function drawCDU() {
    const [ttl, rows] = pageRows();
    scr.set((c, W, H) => { txt(c, ttl, W / 2, 24, { f: FM(24), c: "#f8fafc", a: "center" });
      rows.forEach(([lL, dL, lR, dR], i) => { const y = 64 + i * 50; txt(c, lL, 14, y, { f: FM(16), c: "#94a3b8" }); txt(c, lR, W - 14, y, { f: FM(16), c: "#94a3b8", a: "right" }); txt(c, dL, 14, y + 22, { f: FM(22), c: /UNABLE|INSUFF/.test(dL) ? "#fbbf24" : "#4ade80" }); txt(c, dR, W - 14, y + 22, { f: FM(22), c: /EXEC|ACTIV|EXIT/.test(dR) ? "#f8fafc" : "#4ade80", a: "right" }); });
      txt(c, pend || S.msg || "", 14, H - 14, { f: FM(20), c: "#fbbf24" }); });
  }
  function keyPress(k) {
    if (k === "EXEC") { if (pend) { execDir(); } return; }
    page = k === "RTE" ? "RTE" : k; X.setParam("pg", page); drawCDU(); if (page === "LEGS") X.step(1); if (page === "PERF") X.step(2);
  }
  function lskPress(sd, i) {
    if ((page === "LEGS" || page === "DIR") && sd === "L" && i < 5 && route[i + 1]) { pend = "DIR TO " + route[i + 1].n; X.setParam("dto", route[i + 1].n); drawCDU(); return; }
    if (page === "LEGS" && sd === "R" && i === 5 && pend) { execDir(); return; }
    if (page === "HOLD" && sd === "R" && i === 5) { toggleHold(); return; }
    if (page === "RTE" && sd === "R" && i === 5) { X.note("Маршрут идэвхжив"); X.step(0); }
  }
  function execDir() {
    const tgt = route.findIndex((w, i) => i > 0 && w.n === P.dto); if (tgt < 1) { X.note("Direct-to цэг идэвхтэй маршрутад алга", true); pend = ""; drawCDU(); return; }
    const before = S.pl.D;
    if (S.fly) { const c = cur(), ps = posAt(S.ac, c.s); S.sOff += c.s; S.st0 = { h: c.h, W: S.st0.W - (S.st0.fuel - c.fuel), fuel: c.fuel, t: c.t }; route = [{ n: "PPOS", p: [ps.p[0], ps.p[1]] }].concat(route.slice(tgt)); S.tt = 0; S.k = 0; S.wpi = 1; }
    else route = [route[0]].concat(route.slice(tgt));
    pend = ""; plan(); X.step(5);
    X.row(["DIR TO " + P.dto, S.fly ? "нислэгийн явцад (PPOS-оос)" : "газар дээр", `${nf(S.pl.D, 0)} NM (өмнө ${nf(before, 0)})`, hhmm(S.pl.wp[S.pl.wp.length - 1].t), t1(S.pl.efob), "—", "—", "LNAV шинэчлэв"]);
  }
  function toggleHold() {
    S.holdOn = S.holdOn ? 0 : 1; plan();
    if (S.holdOn && !S.pl.hold) { X.note("Хүлээлгийн цэг идэвхтэй маршрутын дунд байх ёстой (эхний/сүүлийн биш)", true); S.holdOn = 0; plan(); return; }
    if (S.pl.hold) { const H = S.pl.hold; X.step(6); X.row([`HOLD ${H.fix}`, `inbound ${P.hin}°, ирэх чиглэл ${nf(wrap360(H.inb + H.rel), 0)}°`, `${H.entry}`, `${nf(H.tas / KT, 0)} kt TAS, R ${nf(H.rad, 1)} NM`, `${P.hmin} мин · ${t1(H.fuel)} т`, `EFOB ${t1(S.pl.efob)}`, "—", "PANS-OPS"]);
      X.result(`<b>Хүлээлэг ${H.fix}:</b> inbound ${P.hin}°, баруун эргэлт; ирэх чиглэл inbound-оос ${nf(H.rel, 0)}° ⇒ <b>${({ DIRECT: "шууд (direct)", TEARDROP: "дусал (teardrop/offset)", PARALLEL: "зэрэгцээ (parallel)" })[H.entry]}</b> орох арга (70°-ын шугамаар 110°/70°/180° секторууд). Хурд ${nf(H.tas / KT, 0)} kt TAS, эргэлтийн хазайлт ${nf(H.bank, 0)}°, радиус ${nf(H.rad, 1)} NM, гарах мөр ${H.lt} мин; ${P.hmin} минутад ${t1(H.fuel)} т түлш.`); }
    drawCDU();
  }
  /* ---- ND ба профиль ---- */
  function drawND() {
    const R = S.pl, s0 = S.fly ? cur().s : 0, pa = posAt(S.ac, s0), trk = pa.crs, la0 = pa.p[0], lo0 = pa.p[1], rng_ = +P.ndr || 40;
    nd.set((c, W, H) => {
      const cx = W / 2, cy = H - 70, sc = (H - 110) / rng_, rot = trk * D2R, xy = (p) => { const dn = (p[0] - la0) * 60, de = (p[1] - lo0) * 60 * Math.cos(la0 * D2R), x = de * Math.cos(rot) - dn * Math.sin(rot), y = de * Math.sin(rot) + dn * Math.cos(rot); XY[0] = cx + x * sc; XY[1] = cy - y * sc; return XY; };
      c.strokeStyle = "rgba(226,232,240,0.5)"; c.lineWidth = 1.5; for (const f of [0.5, 1]) { c.beginPath(); c.arc(cx, cy, (H - 110) * f, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); txt(c, String(rng_ * f), cx + (H - 110) * f * Math.cos(Math.PI * 1.15) - 4, cy + (H - 110) * f * Math.sin(Math.PI * 1.15), { f: F(16, 700), c: "#94a3b8", a: "right" }); }
      const path = () => { c.beginPath(); for (let i = 1; i < route.length; i++) for (let k = 0; k <= 12; k++) { xy(gci(route[i - 1].p, route[i].p, k / 12, GQ)); i === 1 && k === 0 ? c.moveTo(XY[0], XY[1]) : c.lineTo(XY[0], XY[1]); } };
      c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "rgba(56,189,248,0.16)"; c.lineWidth = Math.max(2, 4 * (+P.rnp) * sc); path(); c.stroke();
      c.strokeStyle = "rgba(34,197,94,0.28)"; c.lineWidth = Math.max(2, 2 * (+P.rnp) * sc); path(); c.stroke(); c.strokeStyle = "#e879f9"; c.lineWidth = 3; path(); c.stroke();
      route.forEach((w) => { xy(w.p); const x = XY[0], y = XY[1]; if (x < -20 || x > W + 20 || y < -20 || y > H) return; c.strokeStyle = "#f8fafc"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 8, y); c.lineTo(x, y + 8); c.lineTo(x - 8, y); c.closePath(); c.stroke(); txt(c, w.n, x + 12, y, { f: F(17, 700), c: "#f8fafc" }); });
      const vmk = (q, nm, col) => { if (!q) return; xy(posAt(R, q.s).p); const x = XY[0], y = XY[1]; c.strokeStyle = col; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.stroke(); txt(c, nm, x + 10, y + 14, { f: F(16, 700), c: col }); };
      vmk(R.toc, "T/C", "#4ade80"); vmk(R.tod, "T/D", "#38bdf8");
      if (R.hold) { const H_ = R.hold; c.strokeStyle = "#f472b6"; c.lineWidth = 2; c.beginPath(); (H_.pts || (H_.pts = holdPts(H_))).forEach((q, i) => { GQ[0] = H_.p[0] + q[1] / 60; GQ[1] = H_.p[1] + q[0] / (60 * Math.cos(H_.p[0] * D2R)); xy(GQ); i ? c.lineTo(XY[0], XY[1]) : c.moveTo(XY[0], XY[1]); }); c.closePath(); c.stroke(); }
      c.fillStyle = "#fbbf24"; c.beginPath(); c.moveTo(cx, cy - 16); c.lineTo(cx + 11, cy + 12); c.lineTo(cx - 11, cy + 12); c.closePath(); c.fill();
      txt(c, `TRK ${nf(trk, 0).padStart(3, "0")}°`, cx, 20, { f: FM(20), c: "#f8fafc", a: "center" }); txt(c, `GS ${nf(S.gsNow || 0, 0)}`, 10, 20, { f: FM(17), c: "#f8fafc" }); txt(c, `${P.wd}°/${P.ws}`, 10, 44, { f: FM(17), c: "#38bdf8" });
      txt(c, `RNP ${P.rnp} ANP ${nf(S.anp, 2)}`, W - 10, 20, { f: FM(17), c: S.anp > +P.rnp ? "#f87171" : "#4ade80", a: "right" }); txt(c, `XTK ${nf(S.xtk, 2)} NM`, W - 10, 44, { f: FM(17), c: "#e2e8f0", a: "right" });
      if (S.anp > +P.rnp) txt(c, "UNABLE RNP", cx, H - 22, { f: FM(22), c: "#fbbf24", a: "center" });
    });
  }
  function drawVP() {
    const R = S.pl, A = S.ac, c0 = S.fly ? cur() : null;
    vp.set((c, W, H) => {
      const hm = Math.max(R.hcr, 4000) * 1.12, ax = axes(c, 70, 30, W - 90, H - 80, [0, R.D], [0, hm / FT / 1000], { nx: 6, ny: 4, xl: (v) => nf(v, 0), yl: (v) => "FL" + nf(v * 10, 0), tc: "#94a3b8" });
      const ln = (smp, col, dash) => { c.strokeStyle = col; c.lineWidth = 3; c.setLineDash(dash ? [8, 6] : []); c.beginPath(); smp.forEach((q, i) => { const x = ax.fx(q[0]), y = ax.fy(q[2] / FT / 1000); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.setLineDash([]); };
      ln(R.samp, "#e879f9", 0); ln(A.samp, "#38bdf8", 1);
      R.wp.forEach((w) => { const x = ax.fx(w.s); c.strokeStyle = "rgba(255,255,255,0.25)"; c.beginPath(); c.moveTo(x, 30); c.lineTo(x, H - 50); c.stroke(); txt(c, w.n, x + 3, 44, { f: F(16, 700), c: "#e2e8f0" }); });
      if (R.toc) { const x = ax.fx(R.toc.s), y = ax.fy(R.toc.h / FT / 1000); c.fillStyle = "#4ade80"; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); txt(c, "T/C", x + 8, y - 14, { f: F(16, 800), c: "#4ade80" }); }
      if (R.tod) { const x = ax.fx(R.tod.s), y = ax.fy(R.tod.h / FT / 1000); c.fillStyle = "#38bdf8"; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); txt(c, "T/D", x + 8, y - 14, { f: F(16, 800), c: "#38bdf8" }); }
      if (c0) { const x = ax.fx(c0.s), y = ax.fy(c0.h / FT / 1000); c.fillStyle = "#fbbf24"; c.beginPath(); c.moveTo(x + 12, y); c.lineTo(x - 8, y - 7); c.lineTo(x - 8, y + 7); c.closePath(); c.fill(); }
      txt(c, "NM →  ягаан — төлөвлөгөө (таамаг салхи), цэнхэр тасархай — бодит салхиар", 70, H - 16, { f: F(16, 600), c: "#94a3b8" });
    });
  }
  function chartFor() {
    const k = P.ch || "prof";
    if (k === "fuel") return { x: "Зай, NM", y: "FOB, т", type: "line", series: [{ n: "Төлөвлөсөн EFOB", c: "#c026d3" }, { n: "Бодит салхиар", c: "#0284c7" }] };
    if (k === "ci") return { x: "Cost index, кг/мин", y: "ECON M ×100 · түлш, ×100 кг · хугацаа, мин", type: "line", series: [{ n: "ECON M × 100", c: "#2563eb" }, { n: "Аяллын түлш, ×100 кг", c: "#dc2626" }, { n: "Аяллын хугацаа, мин", c: "#16a34a" }], lines: [{ x: +P.ci, n: "CI", c: "#f59e0b" }] };
    return { x: "Зай, NM", y: "Өндөр, ×1000 ft", type: "line", series: [{ n: "Төлөвлөгөө", c: "#c026d3" }, { n: "Бодит салхиар", c: "#0284c7" }] };
  }
  function curves() {
    const k = P.ch || "prof"; X.chartCfg(chartFor());
    if (k === "ci") { const a = [], b = [], d = []; const st = S.st0, dest = FM_WP[route[route.length - 1].n]; for (let ci = 0; ci <= 200; ci += 20) { const R = fmFly(Object.assign({ pts: route, h0: st.h, W: st.W, fuel: st.fuel, t: st.t, hcr: +P.fl * 100 * FT, ci, hd: dest[2] || 1000, hold: null }, fcst())); a.push([ci, +(R.M * 100).toFixed(2)]); b.push([ci, +(R.trip / 100).toFixed(2)]); d.push([ci, +(R.time / 60).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, d); }
    else { const i = k === "fuel" ? 3 : 2, m = k === "fuel" ? 1000 : 1000 * FT; X.plotSet(0, S.pl.samp.map((q) => [+q[0].toFixed(1), +(q[i] / m).toFixed(3)])); X.plotSet(1, S.ac.samp.map((q) => [+q[0].toFixed(1), +(q[i] / m).toFixed(3)])); }
  }
  function optFL() { const st = S.st0; let best = 250, bc = Infinity, mx = 250; for (let fl = 250; fl <= 410; fl += 20) { const h = fl * 100 * FT, A = isa(h), Wm = st.W - 0.3 * 3000, M = econM(Wm, h, +P.ci), V = M * A.a, ff = FM_AC.c * fmDrag(Wm, V, h), Th = FM_AC.T0 * FM_AC.kcl * (A.rho / 1.225) ** 0.75; if ((Th - fmDrag(st.W, 0.76 * A.a, h)) / (st.W * G0) * 0.76 * A.a > 300 * FT / 60) mx = fl; const cpn = ff / V; if (cpn < bc && fl <= mx) { bc = cpn; best = fl; } } S.opt = best; S.max = mx; }
  function summaryRow() {
    const R = S.pl, st = S.st0, gw = st.W + FM_AC.taxi; X.row([`PLAN ${route[0].n}→${route[route.length - 1].n}`, `CI ${P.ci}, FL${P.fl}, салхи ${P.wd}°/${P.ws} kt`, `${nf(R.D, 0)} NM · ECON M.${Math.round(R.M * 1000)}`, R.toc ? `T/C ${nf(R.toc.s, 0)} NM` : "T/C —", R.tod ? `T/D ${nf(R.D - R.tod.s, 0)} NM to go` : "—", `түлш ${t1(R.trip)} т · ${nf(R.time / 60, 0)} мин`, `EFOB ${t1(R.efob)} т`, gw > FM_AC.mtow ? "MTOW ХЭТЭРСЭН" : R.lw > FM_AC.mlw ? "MLW ХЭТЭРСЭН" : R.efob < 2900 ? "ТҮЛШ ДУТУУ" : R.unable ? "UNABLE CRZ ALT" : "OK"]);
  }
  function renderUI() { uiMount(X, `<div style="display:grid;gap:4px;font-size:12.5px;line-height:1.45"><b>Нислэгийн төлөвлөгөө (FMS)</b><div data-p style="overflow-x:auto"></div></div>`, () => {}, ust); ust.k = {}; liveUI(); }
  function liveUI() {
    if (!ust.box || !S) return; const R = S.pl;
    setHTML(ust, "[data-p]", `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr><th>Цэг</th><th>Чиг °T</th><th>NM</th><th>ETA</th><th>EFOB т</th></tr>` + R.wp.map((w, i) => `<tr><td>${esc(w.n)}${w.hold ? " ⟳" : ""}</td><td>${i ? nf(R.legs[i - 1].crs, 0) : ""}</td><td>${i ? nf(R.legs[i - 1].d, 0) : ""}</td><td>${hhmm(w.t)}</td><td>${t1(w.fuel)}</td></tr>`).join("") + `</table>`);
  }
  function refresh() { optFL(); drawCDU(); drawND(); drawVP(); curves(); liveUI(); }
  const I = {
    title: "Flight Management System: CDU, их тойргийн маршрут, VNAV (TOC/TOD), ETA ба түлшний таамаг, direct-to, хүлээлэг, RNP",
    goal: "FMS-ийн <b>CDU</b>-д маршрут (зохиомол цэгүүд), <b>ZFW, түлш, cost index, аяллын өндөр, салхи</b> оруулж <b>их тойргийн зай, чиглэл</b>, <b>ECON Мах</b>, <b>TOC</b> (тогтмол градиентийн давхаргат авиралт), <b>TOD</b> (3° зам), цэг бүрийн <b>ETA, EFOB</b>-ийг тооцно; бодит салхи таамгаас зөрөхөд таамаг ба бодит гүйцэтгэлийг харьцуулна; <b>direct-to</b>, <b>хүлээлгийн тойрог</b> (PANS-OPS орох арга) хийж, <b>RNP/ANP</b>-ийн шаардлагыг шалгана.",
    kit: ["MCDU (ARINC 739 маягийн, LSK + хуудасны товч)", "ND (MAP горим, RNP коридор), VSD (босоо профиль)", "Онгоцны гүйцэтгэлийн загвар: туйлын драг, Локын давалгааны драг, TSFC (сургалтын)", "Маршрут: ZMCK → ZMMN / ZMCD (замын цэг зохиомол, координат ойролцоо)"],
    theory: "<p><b>Их тойрог (haversine):</b> a = sin²(Δφ/2) + cos φ₁cos φ₂ sin²(Δλ/2), d = 2R·asin√a (R = 3440 NM); эхлэх чиглэл θ = atan2(sin Δλ cos φ₂, cos φ₁ sin φ₂ − sin φ₁ cos φ₂ cos Δλ). Салхины гурвалжин: GS = √(TAS² − W⊥²) + W∥.</p>" +
      "<p><b>Гүйцэтгэл:</b> ISA (T = 288.15 − 0.0065h, тропопауз 11 км); C_L = W/(qS), C_D = C_D0 + kC_L² + 20(M − M_cr)⁴ (Лок); FF = TSFC·D. <b>Cost index</b> CI = C_T/C_F (кг/мин): ECON M нь (FF + 60·CI)/GS-ийг хамгийн бага болгоно — CI = 0 ⇒ MRC (хамгийн их тусгай зай), CI их ⇒ M_MO руу.</p>" +
      "<p><b>VNAV:</b> авиралтын давхарга бүрт γ = (T − D)/W, T = T₀·k·σ^0.75; ROC &lt; 300 fpm болбол UNABLE (дээд хязгаар). Буулт 3° геометр зам: TOD = Δh/tan 3° ≈ 3 NM/1000 ft («3:1» дүрэм). ETA = Σ Δs/GS, EFOB = FOB − Σ FF·Δt.</p>" +
      "<p><b>Хүлээлэг</b> (ICAO PANS-OPS, Doc 8168): стандарт баруун эргэлт, гарах мөр ≤ FL140 — 1 мин, дээш — 1.5 мин; хурдны хязгаар 230/240/265 kt IAS; эргэлт 3°/с эсвэл 25°-ын аль бага хазайлттай. Орох арга — inbound-оос ирэх чиглэлийн зөрүү: 0–110° ба 290–360° шууд, 110–180° дусал, 180–290° зэрэгцээ. <b>RNP</b>: нийт системийн алдаа TSE = √(ANP² + FTE²) ≤ RNP нислэгийн хугацааны 95 %-д; ANP &gt; RNP ⇒ «UNABLE RNP».</p>" +
      "<p class='lab-muted'>Бүх тоо сургалтын; замын цэг, давтамж, нислэгийн дугаар зохиомол — бодит нислэгт ашиглахгүй.</p>",
    safety: "FMS-ийн оруулгыг (ZFW, түлш, маршрут) нэг нисгэгч оруулж, нөгөө нь баримттай (load sheet, OFP) тулгаж баталгаажуулна; EXEC дарахын өмнө өөрчлөлтийг (MOD) хоёулаа шалгана. Түлшний таамаг ба бодит түлшний зөрүүг замын цэг бүрт бүртгэж, хоёр нөөцөөс доош орох төлөвтэй бол шийдвэр (alternate) гаргана. ANP &gt; RNP үед RNP журам үргэлжлүүлэхгүй. Энэ загвар бодит нислэгт ашиглагдахгүй.",
    steps: ["INIT: ZFW, түлш, CI, FL оруулж GW, OPT/MAX FL-ийг шалгана (төлөвлөгөө бүртгэх)", "LEGS: их тойргийн зай ба чиглэлийг шалгана", "PERF/VNAV: TOC, TOD-ыг «3:1» дүрэмтэй харьцуулна", "Cost index-ийг өөрчилж ECON M, түлш, хугацааны солилцоог харна", "Нислэг: бодит салхиар ETA/EFOB-ийн зөрүүг замын цэг бүрт бүртгэнэ", "Direct-to хийж маршрут, таамгийг шинэчилнэ", "Хүлээлэг оруулж орох арга, түлшийг тооцно", "RNP-ийг багасгаж/навигацийн эх үүсвэрийг сольж UNABLE RNP-ийг ажиглана"],
    params: [
      { k: "rt", n: "Маршрут", opts: [["w", "ZMCK → ZMMN (баруун, 5 хэсэг)"], ["e", "ZMCK → ZMCD (зүүн, 4 хэсэг)"]], v: "w" },
      { k: "zfw", n: "ZFW (хоосон + ачаа)", u: "т", min: 42, max: 62, step: 0.5, v: 54 },
      { k: "fuel", n: "Түлш (блок)", u: "т", min: 4, max: 18, step: 0.1, v: 7.5 },
      { k: "ci", n: "Cost index", u: "кг/мин", min: 0, max: 200, step: 5, v: 30 },
      { k: "fl", n: "Аяллын өндөр (FL)", min: 210, max: 410, step: 10, v: 350, fmt: (v) => "FL" + v },
      { k: "wd", n: "Салхи (хаанаас), таамаг", u: "°", min: 0, max: 350, step: 10, v: 270 },
      { k: "ws", n: "Салхины хурд (аяллын түвшинд), таамаг", u: "kt", min: 0, max: 150, step: 5, v: 60 },
      { k: "wdx", n: "Бодит салхины зөрүү", u: "kt", min: -50, max: 50, step: 5, v: 20 },
      { k: "dep", n: "Хөөрөх цаг (UTC)", min: 0, max: 23.5, step: 0.5, v: 2, fmt: (v) => `${String(Math.floor(v)).padStart(2, "0")}:${v % 1 ? "30" : "00"}Z` },
      { k: "pg", n: "CDU хуудас", opts: ["INIT", "RTE", "LEGS", "PERF", "PROG", "HOLD", "DIR"].map((k) => [k, k]), v: "INIT" },
      { k: "dto", n: "Direct-to цэг", opts: Object.keys(FM_WP).filter((k) => k !== "ZMCK").map((k) => [k, k]), v: "ORKHN" },
      { k: "hfix", n: "Хүлээлгийн цэг", opts: Object.keys(FM_WP).filter((k) => FM_WP[k].length === 2).map((k) => [k, k]), v: "BULGN" },
      { k: "hin", n: "Хүлээлгийн inbound чиглэл", u: "°T", min: 0, max: 355, step: 5, v: 120 },
      { k: "hmin", n: "Хүлээлгийн хугацаа", u: "мин", min: 4, max: 40, step: 2, v: 10 },
      { k: "rnp", n: "RNP шаардлага", opts: [[2, "RNP 2 (маршрут)"], [1, "RNP 1 (терминал)"], [0.3, "RNP APCH 0.3"]], v: 1 },
      { k: "nav", n: "Навигацийн эх үүсвэр", opts: Object.entries(FM_NAV).map(([k, v]) => [k, v[1]]), v: "gnss" },
      { k: "ndr", n: "ND-ийн хүрээ", opts: [[20, "20 NM"], [40, "40 NM"], [80, "80 NM"], [160, "160 NM"]], v: 80 },
      { k: "tx", n: "Нислэгийн хугацааны хурдасгал", opts: [[60, "×60"], [120, "×120"], [240, "×240"], [480, "×480"]], v: 120 },
      { k: "ch", n: "График", opts: [["prof", "Босоо профиль"], ["fuel", "Түлш (FOB)"], ["ci", "Cost index-ийн нөлөө"]], v: "prof" },
    ],
    actions: [{ k: "rec", n: "EXEC / төлөвлөгөө бүртгэх", icon: "check", pri: true }, { k: "fly", n: "Нислэг эхлүүлэх / түр зогсоох", icon: "play" }, { k: "dir", n: "DIR TO гүйцэтгэх", icon: "shuffle" }, { k: "hold", n: "HOLD оруулах / гарах", icon: "repeat" }, { k: "new", n: "Шинэ нислэг (газар)", icon: "reset" }],
    chart: chartFor(),
    cols: ["Үйл явдал", "Нөхцөл", "Зай / цэг", "Таамаг ETA / T/C", "Бодит / T/D", "Түлш", "EFOB / зөрүү", "Дүгнэлт"],
    view: { pos: [-0.8, 12.0, 13.6], target: [-0.8, 0.9, -0.3] },
    reset() { page = "INIT"; pend = ""; S = null; newFlight(); renderUI(); refresh(); },
    onParam(k) {
      if (!S) return;
      if (k === "pg") { page = P.pg; drawCDU(); if (page === "LEGS") X.step(1); if (page === "PERF") X.step(2); return; }
      if (k === "ndr" || k === "nav" || k === "rnp") { drawND(); drawCDU(); return; }
      if (k === "tx" || k === "dto" || k === "hin" && !S.holdOn) return;
      if (k === "ch") { curves(); return; }
      if (k === "rt") { S.holdOn = 0; newFlight(); refresh(); return; }
      if (S.fly) { X.note("Нислэгийн явцад зөвхөн DIR, HOLD, RNP өөрчилнө — «Шинэ нислэг»-ээр дахин төлөвлө", true); return; }
      S.st0 = startState(); plan(); refresh(); if (k === "ci") S.ciSet = (S.ciSet || new Set()).add(+P.ci);
    },
    onAction(k) {
      if (!S) return;
      if (k === "rec") { summaryRow(); X.step(0); if (S.ciSet && S.ciSet.size >= 2) X.step(3); X.result(`<b>${route[0].n} → ${route[route.length - 1].n}:</b> ${nf(S.pl.D, 0)} NM, ECON M = <b>.${Math.round(S.pl.M * 1000)}</b> (CI ${P.ci}); T/C ${S.pl.toc ? nf(S.pl.toc.s, 0) + " NM" : "—"}, T/D нь буух буудлаас ${S.pl.tod ? nf(S.pl.D - S.pl.tod.s, 0) : "—"} NM («3:1» дүрмээр ≈ ${nf(((S.pl.tod ? S.pl.tod.h : S.pl.hcr) - (FM_WP[route[route.length - 1].n][2] || 0)) / FT / 1000 * 3, 0)} NM); аяллын түлш <b>${t1(S.pl.trip)} т</b>, хугацаа ${nf(S.pl.time / 60, 0)} мин, EFOB ${t1(S.pl.efob)} т. OPT FL${S.opt}, MAX FL${S.max}.`); }
      else if (k === "fly") { if (S.done) newFlight(); S.fly = S.fly === 1 ? 2 : 1; X.act("fly", { on: S.fly === 1 }); if (S.fly === 1 && !S.tt) X.note("Хөөрөв — бодит салхи таамгаас " + (+P.wdx >= 0 ? "+" : "") + P.wdx + " kt"); }
      else if (k === "dir") { pend = "DIR TO " + P.dto; execDir(); }
      else if (k === "hold") toggleHold();
      else if (k === "new") { S.holdOn = 0; newFlight(); X.act("fly", { on: false }); }
      refresh();
    },
    tick(dt) {
      if (!S) return; dt = Math.min(0.05, dt);
      const fly = S.fly === 1;
      if (fly) {
        S.tt += dt * (+P.tx || 120); const A = S.ac, tEnd = A.samp[A.samp.length - 1][1] - A.wp[0].t;
        // замын цэг дайрах: таамаг ба бодит
        while (S.wpi < A.wp.length && A.wp[S.wpi].t - A.wp[0].t <= S.tt) { const w = A.wp[S.wpi], p = S.pl.wp.find((q) => q.n === w.n) || w;
          X.row([`${w.n} дайрав`, `${nf(w.h / FT / 100, 0)} FL · GS ${nf(w.gs || 0, 0)} kt`, `${nf(w.s + S.sOff, 0)} NM`, hhmm(p.t), hhmm(w.t), `${t1(p.fuel)} → ${t1(w.fuel)} т`, `Δt ${nf((w.t - p.t) / 60, 1)} мин · Δf ${nf(w.fuel - p.fuel, 0)} кг`, Math.abs(w.t - p.t) < 120 ? "таамаг таарсан" : "ЗӨРҮҮТЭЙ"]); S.wpi++; X.step(4); }
        // ANP (эх үүсвэрээр) ба FTE (seed-тэй Гаусс–Марков)
        const h = dt * (+P.tx || 120); S.tIrs = P.nav === "irs" ? S.tIrs + h : 0; S.anp = FM_NAV[P.nav] ? FM_NAV[P.nav][0] + (P.nav === "irs" ? 2 * S.tIrs / 3600 : 0) : 0.05;
        const e = Math.exp(-h / 300); S.xtk = S.xtk * e + 0.12 * Math.sqrt(1 - e * e) * r.g();
        if (S.anp > +P.rnp && !S.unr) { S.unr = 1; X.note("UNABLE RNP — ANP > RNP", true); X.step(7); X.row(["UNABLE RNP", FM_NAV[P.nav][1], `ANP ${nf(S.anp, 2)} NM`, `RNP ${P.rnp}`, `TSE ${nf(Math.hypot(S.anp, S.xtk), 2)} NM`, "—", "—", "RNP журмыг зогсооно"]); }
        if (S.anp <= +P.rnp) S.unr = 0;
        if (S.tt >= tEnd) { S.fly = 0; S.done = 1; X.act("fly", { on: false }); const R = S.pl, B = S.ac; X.result(`<b>Газардав:</b> бодит аяллын түлш <b>${t1(B.trip)} т</b> (таамаг ${t1(R.trip)} т, зөрүү ${nf(B.trip - R.trip, 0)} кг), хугацаа ${nf(B.time / 60, 1)} мин (таамаг ${nf(R.time / 60, 1)}). Салхины ${+P.wdx >= 0 ? "+" : ""}${P.wdx} kt зөрүү GS-ийг өөрчилж, хугацаа ба түлшийг ${B.time > R.time ? "өсгөв" : "бууруулав"} — FMS нь замын цэг бүрт бодит салхиар таамгаа шинэчилдэг.`); }
      } else { S.anp = FM_NAV[P.nav] ? FM_NAV[P.nav][0] : 0.05; }
      if (gV(dt)) { const cs = S.fly ? cur().s : 0, chh = S.fly ? CU.h : S.st0.h, pa = posAt(S.ac, cs), x = MX + (pa.p[1] - LON0) * Math.cos(LAT0 * D2R) * KX, z = MZ - (pa.p[0] - LAT0) * KX; ac.g.position.set(x, 0.3 + chh / 12000 * 1.2, z); orient(ac.g, pa.crs * D2R - Math.PI / 2, 0, 0);
        if (S.fly) { const sp = S.ac.samp[Math.min(S.k + 1, S.ac.samp.length - 1)], sp0 = S.ac.samp[S.k]; S.gsNow = sp[1] > sp0[1] ? (sp[0] - sp0[0]) / ((sp[1] - sp0[1]) / 3600) : 0; } }
      if (gN(dt) && (fly || S.dirty)) { drawND(); drawVP(); S.dirty = 0; }
      if (gC(dt) && (fly || page === "PROG")) drawCDU();
      if (gUI(dt)) liveUI();
    },
    read() {
      if (!S) return []; const R = S.pl, c = S.fly ? cur() : { s: 0, h: S.st0.h, fuel: S.st0.fuel };
      return [["Маршрут", `${route[0].n} → ${route[route.length - 1].n}`], ["Зай", nf(R.D, 0), "NM"], ["ECON M", "." + Math.round(R.M * 1000)], ["T/C · T/D", `${R.toc ? nf(R.toc.s, 0) : "—"} · ${R.tod ? nf(R.tod.s, 0) : "—"}`, "NM"], ["Аяллын түлш / хугацаа", `${t1(R.trip)} т / ${nf(R.time / 60, 0)} мин`],
        ["EFOB (буух)", t1(R.efob), "т"], ["Одоо: өндөр / FOB", `FL${nf(c.h / FT / 100, 0)} / ${t1(c.fuel)} т`], ["RNP / ANP", `${P.rnp} / ${nf(S.anp, 2)}`, "NM"]];
    },
    busy: () => !!(S && S.fly === 1),
    snap: () => ({ seed, holdOn: S ? S.holdOn : 0, wp: route.map((w) => w.n) }),
    load(s) {
      if (!s || !S) return; const sd = +s.seed, ns = Number.isFinite(sd) ? sd >>> 0 : seed, chg = ns !== seed; seed = ns;
      if (S.fly) return;
      if (chg) newFlight();
      // маршрут: газар дээрх DIR-TO нь [эхлэх] + идэвхтэй маршрутын сүүл — зөвхөн ийм хэлбэрийн мэдэгдэх цэгүүдийг сэргээнэ (PPOS гэх мэтийг үл тооно)
      const rt = FM_RT[P.rt] || FM_RT.w, wp = s.wp, n = Array.isArray(wp) ? wp.length : 0;
      if (n >= 2 && n <= rt.length && wp[0] === rt[0] && wp.every((v, i) => !i || v === rt[rt.length - n + i])) { if (wp.some((v, i) => !route[i] || route[i].n !== v) || route.length !== n) route = wp.map(wpP); }
      S.holdOn = s.holdOn ? 1 : 0; S.st0 = startState(); plan(); refresh();
    },
    dispose() { kill(rLine); markers.forEach(kill); mtex.dispose(); ktex.dispose(); },
  };
  return I;
};

/* ======================= radar — импульсийн радар: тэгшитгэл, PRF, chirp, CA-CFAR, цаг уурын dBZ ======================= */
// f — давтамж, G — антенны өсгөлт (дБ), baz/bel — цацрагийн өргөн (°), F — шуугианы тоо, Ls — системийн алдагдал (дБ), w — эргэлт °/с — СУРГАЛТЫН утга
const RD_B = { asr: { n: "Нисэх буудлын хяналтын радар (ASR, S 2.8 ГГц)", f: 2.8e9, G: 33.5, baz: 1.4, bel: 4.8, F: 3, Ls: 4, w: 75, sec: 360, P: 1000, kk: 0.0003, kb: 1.0 },
  wx: { n: "Онгоцны цаг уурын радар (X 9.33 ГГц, ARINC 708)", f: 9.33e9, G: 34, baz: 3.4, bel: 3.4, F: 4, Ls: 3, w: 45, sec: 120, P: 5, kk: 0.0101, kb: 1.21 } };
const RD_NB = 512, RD_NZ = 256, RD_NC = 128, RD_T0 = 290, RD_COL = ["#000000", "#16a34a", "#22c55e", "#facc15", "#f59e0b", "#ef4444", "#dc2626", "#d946ef", "#e2e8f0"];
const RD_D0 = [], RD_D1 = [4, 4], RD_D2 = [6, 4], RD_D3 = [5, 5];
const sinc = (x) => Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
M.radar = (X) => {
  const P = X.p, R0x = 0, R0z = 2.5, RS = 4.6, ust = { box: null, k: {} }, low = isLow();
  const pw = new Float32Array(RD_NB), thr = new Float32Array(RD_NB), det = new Uint8Array(RD_NB), msk = new Uint8Array(RD_NB), wxz = new Float32Array(RD_NB), cs = new Float64Array(RD_NB + 1), vI = new Float32Array(RD_NB), vQ = new Float32Array(RD_NB);
  const Z = { ok: 0, p: new Float32Array(RD_NZ), x0: 0, x1: 1, p1: 1, p2: 1, pm: 1, res: false, dip: 0 }, PT0 = [], PT1 = [];
  for (let i = 0; i < RD_NC; i++) { PT0.push([0, 0]); PT1.push([0, 0]); }
  let seed = newSeed(), r = rng(seed), C = null, tg = [], S = { az: 0, dir: 1, fa: 0, nfa: 0, lastAz: 0, scans: 0 }, cloud = null, tgM = [];
  const gD = gate(10), gUI = gate(3);
  /* ---- 3D: антен (параболын толь), цацраг, байнууд, үүл ---- */
  X.add(X.box(11.0, 0.1, 6.6, "#334155", { r: 0.8 }), 0, 0, -0.3);
  const mast = X.cyl(0.12, 0.16, 1, "#64748b", { m: 0.6 }); X.add(mast, R0x, 0.1, R0z);
  const head = new T.Group(); X.g.add(head); const tilt = new T.Group(); head.add(tilt);
  const dish = X.lathe([[0.001, 0], [0.25, 0.02], [0.5, 0.08], [0.72, 0.17], [0.8, 0.21]], own(X, "#cbd5e1", { m: 0.55, r: 0.35, side: 1 }), { seg: 36 }); dish.rotation.x = -Math.PI / 2; dish.scale.set(0.75, 1, 0.38); dish.position.z = 0.1; tilt.add(dish);
  const strut = X.cyl(0.025, 0.025, 0.45, "#94a3b8", { m: 0.7 }); strut.rotation.x = -Math.PI / 2; tilt.add(at(strut, 0, -0.12, 0)); tilt.add(at(X.box(0.1, 0.1, 0.12, "#475569"), 0, -0.17, -0.42));
  X.tag(dish, "Параболын толь антен ба эвэр тэжээгч: G, θ_az, θ_el — сонгосон радарын утгаар");
  const bL = 5.8, beamG = new T.ConeGeometry(1, bL, 28, 1, true); beamG.translate(0, -bL / 2, 0); beamG.rotateX(Math.PI / 2);
  const beam = new T.Mesh(beamG, own(X, "#fde047", { op: 0.13, side: 1 })); beam.renderOrder = 3; tilt.add(beam); X.tag(beam, "Цацрагийн дэлбэ (харагдахаар өргөсгөсөн)");
  const tgtG = new T.Group(); X.g.add(tgtG);
  // экранууд: PPI (хуримтлалтай өөрийн канвас), A-scope
  X.add(X.box(0.14, 0.9, 0.14, "#334155", { m: 0.5 }), -3.4, 0, -3.45);
  const [pcv, pc] = canvas(512, 512), ptex = ctex(pcv), ppi = new T.Mesh(new T.PlaneGeometry(3.0, 3.0), new T.MeshBasicMaterial({ map: ptex, toneMapped: false })); ppi.position.set(-3.4, 2.4, -3.4); X.g.add(ppi);
  X.tag(ppi, "PPI (дугуй тойм) дэлгэц: хуримтлалтай видео эсвэл CFAR илрүүлэлт, цаг уурын горимд dBZ-ийн өнгө (ногоон/шар/улаан/ягаан)");
  X.add(X.box(0.14, 0.9, 0.14, "#334155", { m: 0.5 }), 2.5, 0, -3.45);
  const asc = X.screen(4.6, 2.6, { px: 720, bg: "#020a05" }); asc.mesh.position.set(2.5, 2.2, -3.4); X.g.add(asc.mesh);
  X.tag(asc.mesh, "A-scope: тохирсон шүүлтүүрийн гаралтын хүч (дБ, шуугианаас дээш) ба CA-CFAR босго");
  /* ---- тооцоо ---- */
  function compute() {
    const B = RD_B[P.band] || RD_B.asr, lam = C0 / B.f, Pt = 10 ** (+P.pw) * 1000, tau = +P.tau * 1e-6, prf = +P.prf, Bc = P.chirp ? Math.max(+P.bw * 1e6, 1 / tau) : 1 / tau, G = idb(B.G);
    const Ru = C0 / (2 * prf), vu = lam * prf / 4, dR = C0 / (2 * Bc), Rd = +P.rd * 1000, N0 = KB * RD_T0 * idb(B.F) * idb(B.Ls);
    // тохирсон шүүлтүүрийн гаралтын SNR = E/N₀: цэгэн бай SNR = K·σ/R⁴; бороо (Probert-Jones) SNR = Kw·Z/R², Z мм⁶/м³
    const K = Pt * G * G * lam * lam * tau / ((4 * Math.PI) ** 3 * N0), Kw = Math.PI ** 3 * Pt * G * G * (B.baz * D2R) * (B.bel * D2R) * C0 * tau * 0.93 * 1e-18 / (1024 * Math.LN2 * lam * lam) * tau / N0;
    const nP = Math.max(1, Math.round(prf * B.baz / B.w)), pfa = 10 ** (+P.pfa), pd = 0.9, Aa = Math.log(0.62 / pfa), Bb = Math.log(pd / (1 - pd)), lg = Math.log10(Aa + 0.12 * Aa * Bb + 1.7 * Bb);
    const snr1 = -5 * Math.log10(nP) + (6.2 + 4.54 / Math.sqrt(nP + 0.44)) * lg, snr1s = (6.2 + 4.54 / Math.sqrt(1.44)) * lg;
    const Rmax = (K / idb(snr1)) ** 0.25, Rmax1 = (K / idb(snr1s)) ** 0.25, hA = P.band === "wx" ? +P.alt * FT : 15;
    C = { B, lam, Pt, tau, prf, Bc, G, Ru, vu, dR, Rd, K, Kw, nP, pfa, snr1, snr1s, Rmax, Rmax1, hA, Pavg: Pt * tau * prf, duty: tau * prf, Rmin: C0 * tau / 2, zR: 200 * (+P.rain) ** 1.6 };
    C.alpha = (+P.nref) * (pfa ** (-1 / (+P.nref)) - 1);
  }
  function scen() {
    const Rd = +P.rd * 1000, sc = P.sc; tg = [];
    if (sc === "sep") { const R1 = 0.4 * Rd; tg.push({ R: R1, az: 20, s: 10, v: +P.vr, n: "Бай 1" }, { R: R1 + +P.sep, az: 20, s: 10, v: +P.vr * 0.8, n: "Бай 2" }, { R: 0.7 * Rd, az: -30, s: 1, v: -60, n: "Жижиг бай" }); }
    else if (sc === "amb") tg.push({ R: 0.35 * Rd, az: -20, s: 5, v: +P.vr, n: "Ойрын бай" }, { R: 1.75 * Rd, az: 35, s: 300, v: 120, n: "Хол том бай" });
    else if (sc === "det") tg.push({ R: 0.35 * Rd, az: -40, s: 1, v: 100, n: "σ = 1 м²" }, { R: 0.6 * Rd, az: 0, s: 10, v: -150, n: "σ = 10 м²" }, { R: 0.85 * Rd, az: 40, s: 100, v: +P.vr, n: "σ = 100 м²" });
    else tg.push({ R: 0.7 * Rd, az: -35, s: 20, v: +P.vr, n: "Онгоц" });
    tgM.forEach(kill); tgM = [];
    tg.forEach((t) => { const j = jet(X, { s: 0.55, c: "#f1f5f9", c2: "#dc2626" }), rs = 0.8 + RS * Math.min(t.R, Rd * 1.02) / Rd; j.g.position.set(R0x + rs * Math.sin(t.az * D2R), 1.0, R0z - rs * Math.cos(t.az * D2R)); orient(j.g, (t.az + 90) * D2R, 0, 0); tgtG.add(j.g); tgM.push(j.g); X.tag(j.g, `${t.n}: R = ${nf(t.R / 1000, 1)} км, σ = ${t.s} м², v_r = ${t.v} м/с${t.R > Rd ? " (дэлгэцийн хүрээнээс хол)" : ""}`); });
    buildCloud();
  }
  const CC = { R: 0, az: 10, rad: 1 }, cellC = () => { CC.R = 0.45 * C.Rd; CC.rad = 0.09 * C.Rd; return CC; };
  function buildCloud() {
    kill(cloud); cloud = null; if (P.sc !== "wx") return;
    const n = low ? 1200 : 3000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), q = rng(seed ^ 0x77), c = cellC(), top = +P.top * 1000, VSs = 3 / 14000;
    for (let i = 0; i < n; i++) { const a = q() * TAU, rr = Math.sqrt(q()) * c.rad, x = c.R * Math.sin(c.az * D2R) + rr * Math.cos(a), y = c.R * Math.cos(c.az * D2R) + rr * Math.sin(a), h = q() * top * (1 - 0.6 * rr / c.rad);
      const RR = Math.hypot(x, y), az = Math.atan2(x, y), rs = 0.8 + RS * RR / C.Rd; pos[i * 3] = R0x + rs * Math.sin(az); pos[i * 3 + 1] = 0.12 + h * VSs; pos[i * 3 + 2] = R0z - rs * Math.cos(az);
      const z = 10 * Math.log10(C.zR) * (1 - 0.7 * (rr / c.rad) ** 2), k = z >= 50 ? 7 : z >= 40 ? 5 : z >= 30 ? 3 : 1, cc = X.col(RD_COL[k]); col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3));
    cloud = new T.Points(g, new T.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false })); X.g.add(cloud); X.tag(cloud, `Бороотой үүл: ${+P.rain} мм/ц ⇒ Z = 200·R^1.6 = ${nf(10 * Math.log10(C.zR), 1)} dBZ, орой ${+P.top} км`);
  }
  // цацрагийн өндөр (4/3 Дэлхий) ба борооны эзлэх хувь (beam filling)
  const beamH = (R) => C.hA + R * Math.sin(+P.tilt * D2R) + R * R / (2 * CM_KR);
  function fillFrac(R) { const hc = beamH(R), hw = R * C.B.bel * D2R / 2, lo = hc - hw, hi = hc + hw, top = +P.top * 1000; return clamp((Math.min(hi, top) - Math.max(lo, 0)) / (hi - lo), 0, 1); }
  // тохирсон шүүлтүүрийн далайцын хариу, d — байнаас зай (м). Chirp: |(1 − |t|/τ)·sinc(B·t·(1 − |t|/τ))|, env — хажуугийн дэлбэнгийн бүрхүүл
  function resp(d, env) {
    const tt = 2 * Math.abs(d) / C0; if (tt >= C.tau) return 0; const e = 1 - tt / C.tau; if (!P.chirp) return e;
    const x = C.Bc * tt * e; return e * (env && x > 1 ? 1 / (Math.PI * x) : Math.abs(sinc(x)));
  }
  // хоёр ойр бай: шуугиангүй (олон импульсээр дунджилсан) гаралтыг нарийн торон дээр, −3 дБ хонхорын шалгуураар
  function sepCalc() {
    const t1 = tg[0], t2 = tg[1]; Z.ok = 0; if (P.sc !== "sep" || !t1 || !t2) return;
    const a1 = C.K * t1.s / t1.R ** 4, a2 = C.K * t2.s / t2.R ** 4, W = Math.max(2.5 * C.dR, 60), x0 = t1.R - W, x1 = t2.R + W;
    let pm = Infinity; Z.x0 = x0; Z.x1 = x1; Z.ok = 1;
    for (let i = 0; i < RD_NZ; i++) { const x = x0 + (x1 - x0) * i / (RD_NZ - 1), h1 = resp(x - t1.R), h2 = resp(x - t2.R), p = a1 * h1 * h1 + a2 * h2 * h2; Z.p[i] = p; if (x > t1.R && x < t2.R && p < pm) pm = p; }
    Z.p1 = a1 + a2 * resp(t2.R - t1.R) ** 2; Z.p2 = a2 + a1 * resp(t2.R - t1.R) ** 2; Z.pm = Number.isFinite(pm) ? pm : Math.min(Z.p1, Z.p2);
    Z.res = Z.pm <= 0.5 * Math.min(Z.p1, Z.p2); Z.dip = db(Z.pm / Math.min(Z.p1, Z.p2));
  }
  const sepVerdict = () => !Z.ok ? "—" : Z.res ? `ЯЛГАГДАВ (хонхор ${nf(Z.dip, 1)} дБ)` : `НЭГ бай мэт (хонхор ${nf(Z.dip, 1)} дБ)`;
  // нэг импульсийн давталт (sweep): az чиглэлд, тохирсон шүүлтүүрийн гаралтын хүч (шуугиан = 1)
  function sweep(az) {
    const Rd = C.Rd, dr = Rd / RD_NB, half = C0 * C.tau / 2, bw = C.B.baz, wx = P.sc === "wx", cc = wx ? cellC() : null;
    for (let k = 0; k < RD_NB; k++) { pw[k] = 0; wxz[k] = 0; msk[k] = 1; vI[k] = 0; vQ[k] = 0; }
    // цэгэн байнууд (Swerling 0): санамсаргүй фазтай комплекс далайц; нүд бүрт хамгийн их хариу (нүдний дотор бол оргил)
    for (let i = 0; i < tg.length; i++) {
      const t = tg[i], da = wrapPi((t.az - az) * D2R) * R2D, ga = Math.exp(-8 * Math.LN2 * (da / bw) ** 2); if (ga < 1e-4) continue;
      const Ra = t.R % C.Ru; if (Ra > Rd + half || t.R < C.Rmin) continue;
      const amp = Math.sqrt(C.K * t.s / t.R ** 4 * ga), ph = r() * TAU, k0 = Math.floor((Ra - half) / dr), k1 = Math.ceil((Ra + half) / dr);
      for (let k = Math.max(0, k0); k <= Math.min(RD_NB - 1, k1); k++) {
        const e0 = k * dr, e1 = e0 + dr, d = Ra < e0 ? e0 - Ra : Ra > e1 ? Ra - e1 : 0, sh = resp(d, true);
        if (sh > 0.003) { vI[k] += amp * sh * Math.cos(ph); vQ[k] += amp * sh * Math.sin(ph); if (amp * sh > 0.1) msk[k] = 0; }
      }
    }
    for (let k = 0; k < RD_NB; k++) {
      const R = (k + 0.5) * dr; let sw = 0;
      if (wx) { const x = R * Math.sin(az * D2R) - cc.R * Math.sin(cc.az * D2R), y = R * Math.cos(az * D2R) - cc.R * Math.cos(cc.az * D2R), d2 = (x * x + y * y) / (cc.rad * cc.rad);
        if (d2 < 1.6) { let at_ = 0; const kk = C.B.kk * (+P.rain) ** C.B.kb; for (let j = 0; j < k; j += 4) { const Rj = (j + 0.5) * dr, xj = Rj * Math.sin(az * D2R) - cc.R * Math.sin(cc.az * D2R), yj = Rj * Math.cos(az * D2R) - cc.R * Math.cos(cc.az * D2R); if ((xj * xj + yj * yj) / (cc.rad * cc.rad) < 1) at_ += 2 * kk * 4 * dr / 1000; }
          const zz = C.zR * Math.max(0, 1 - 0.7 * d2) * (d2 < 1 ? 1 : Math.max(0, (1.6 - d2) / 0.6)) * fillFrac(R); sw = C.Kw * zz / (R * R) * 10 ** (-at_ / 10); }
        const lo = beamH(R) - R * C.B.bel * D2R / 2; if (lo < 0 && R > 2000) sw += 3e5 * clamp(-lo / (R * C.B.bel * D2R), 0, 1) * (20e3 / R) ** 3; }
      const s = Math.sqrt(0.5 + sw / 2), nI = s * r.g() + vI[k], nQ = s * r.g() + vQ[k]; pw[k] = R < C.Rmin ? 0 : nI * nI + nQ * nQ; if (sw > 0.05) { msk[k] = 0; wxz[k] = sw; }
    }
    // CA-CFAR
    cs[0] = 0; for (let k = 0; k < RD_NB; k++) cs[k + 1] = cs[k] + pw[k];
    const N = +P.nref, h = N / 2, gc = +P.guard, al = C.alpha;
    for (let k = 0; k < RD_NB; k++) {
      const a0 = Math.max(0, k - gc - h), a1 = Math.max(0, k - gc), b0 = Math.min(RD_NB, k + gc + 1), b1 = Math.min(RD_NB, k + gc + 1 + h), n = (a1 - a0) + (b1 - b0);
      const zm = n ? ((cs[a1] - cs[a0]) + (cs[b1] - cs[b0])) / n : 1, n_ = Math.max(1, n), al_ = n_ === N ? al : n_ * (C.pfa ** (-1 / n_) - 1); thr[k] = al_ * zm; det[k] = pw[k] > thr[k] && (k + 0.5) * dr >= C.Rmin ? 1 : 0;
      if (msk[k] && (k + 0.5) * dr >= C.Rmin && n === N) { S.nfa++; if (det[k]) S.fa++; }
    }
  }
  /* ---- дүрслэл ---- */
  const PX = 256, PY = 262, PRr = 236;
  // PPI-г цэвэрлээд нэг бүтэн тойм/секторыг урьдчилан зурна (дэлгэцийн хуримтлал), дараа нь цацраг шинэчилнэ
  function ppiInit() {
    pc.fillStyle = "#010a04"; pc.fillRect(0, 0, 512, 512); if (!C) return;
    const B = C.B, a0 = B.sec >= 360 ? 0 : -B.sec / 2, a1 = B.sec >= 360 ? 358 : B.sec / 2;
    for (let a = a0; a <= a1; a += 2) { sweep(a); ppiRay(a); }
    ppiFrame(); sweep(S.az); ptex.needsUpdate = true;
  }
  function ppiRay(az) {
    const dr = PRr / RD_NB, sa = Math.sin(az * D2R), ca = Math.cos(az * D2R), wxm = P.sc === "wx", cfm = P.vid === "cfar";
    for (let k = 0; k < RD_NB; k += 2) {
      const p = Math.max(pw[k], pw[k + 1]), d = det[k] || det[k + 1]; let ci = 0;
      if (wxm && (wxz[k] > 0 || wxz[k + 1] > 0)) { const R = (k + 1) * C.Rd / RD_NB, sw = Math.max(wxz[k], wxz[k + 1]), z = 10 * Math.log10(Math.max(1e-9, sw * R * R / C.Kw)); ci = sw < 1 ? 0 : z >= 50 ? 7 : z >= 40 ? 5 : z >= 30 ? 3 : z >= 20 ? 1 : 0; }
      else if (cfm) ci = d ? 3 : 0; else { const L = 10 * Math.log10(p + 1e-9); ci = wxm ? (L > 15 ? 8 : 0) : L > 25 ? 6 : L > 18 ? 4 : L > 12 ? 2 : L > 8 ? 1 : 0; }
      if (!ci) continue; const w = ci >= 4 ? 5 : 3; pc.fillStyle = RD_COL[ci]; pc.fillRect(PX + sa * k * dr - w / 2, PY - ca * k * dr - w / 2, w, w);
    }
  }
  function ppiFrame() {
    pc.fillStyle = "rgba(1,10,4,0.035)"; pc.fillRect(0, 0, 512, 512);
    pc.strokeStyle = "rgba(74,222,128,0.25)"; pc.lineWidth = 1; for (let i = 1; i <= 4; i++) { pc.beginPath(); pc.arc(PX, PY, PRr * i / 4, 0, TAU); pc.stroke(); }
    pc.fillStyle = "#010a04"; pc.fillRect(0, 0, 512, 30); txt(pc, `${P.sc === "wx" ? "WX" : "PPI"} ${+P.rd} км · ${nf(C.Rd / 4000, 0)} км/цагираг`, 10, 16, { f: F(17, 700), c: "#4ade80" });
    txt(pc, `R_u ${nf(C.Ru / 1000, 0)} км`, 502, 16, { f: F(17, 700), c: C.Ru < C.Rd ? "#fbbf24" : "#4ade80", a: "right" });
    if (C.Ru < C.Rd) { pc.strokeStyle = "rgba(251,191,36,0.6)"; pc.setLineDash(RD_D3); pc.beginPath(); pc.arc(PX, PY, PRr * C.Ru / C.Rd, 0, TAU); pc.stroke(); pc.setLineDash(RD_D0); }
    ptex.needsUpdate = true;
  }
  function drawZ(c, W, H) {
    const t1 = tg[0], t2 = tg[1], top = db(Math.max(Z.p1, Z.p2)) + 3, x0 = Z.x0 / 1000, x1 = Z.x1 / 1000;
    const ax = axes(c, 60, 34, W - 80, H - 90, [x0, x1], [top - 40, top], { nx: 6, ny: 4, xl: (v) => nf(v, 2), yl: (v) => nf(v, 0), tc: "#86efac", grid: "rgba(74,222,128,0.18)" });
    c.strokeStyle = "#4ade80"; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < RD_NZ; i++) { const x = ax.fx(x0 + (x1 - x0) * i / (RD_NZ - 1)), y = ax.fy(clamp(db(Z.p[i] + 1), top - 40, top)); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.strokeStyle = "#f43f5e"; c.lineWidth = 1.2; c.setLineDash(RD_D1); const y3 = ax.fy(db(0.5 * Math.min(Z.p1, Z.p2))); c.beginPath(); c.moveTo(60, y3); c.lineTo(W - 20, y3); c.stroke(); c.setLineDash(RD_D0);
    c.fillStyle = "#fde047"; for (let i = 0; i < 2; i++) { const x = ax.fx((i ? t2 : t1).R / 1000); c.beginPath(); c.moveTo(x, 36); c.lineTo(x - 6, 26); c.lineTo(x + 6, 26); c.fill(); }
    txt(c, `Томруулсан A-scope (шуугиангүй дундаж): хоёр байн зай ${+P.sep} м, ΔR = ${nf(C.dR, 0)} м`, 64, 18, { f: F(17, 700), c: "#bbf7d0" });
    txt(c, `−3 дБ хонхор → ${Z.res ? "ЯЛГАГДАНА" : "ялгагдахгүй"}`, W - 24, y3 - 12, { f: F(16, 700), c: Z.res ? "#4ade80" : "#fb7185", a: "right" });
    txt(c, `τ ${+P.tau} мкс${P.chirp ? ` · chirp B ${+P.bw} МГц (Bτ ${nf(C.Bc * C.tau, 0)})` : ""} · км`, 64, H - 18, { f: F(16, 700), c: "#a7f3d0" });
  }
  function drawA(az) {
    asc.set((c, W, H) => {
      if (Z.ok) return drawZ(c, W, H);
      const ax = axes(c, 60, 34, W - 80, H - 90, [0, C.Rd / 1000], [-5, 45], { nx: 8, ny: 5, xl: (v) => nf(v, 0), yl: (v) => nf(v, 0), tc: "#86efac", grid: "rgba(74,222,128,0.18)" });
      c.strokeStyle = "#4ade80"; c.lineWidth = 1.6; c.beginPath(); for (let k = 0; k < RD_NB; k++) { const x = ax.fx((k + 0.5) * C.Rd / RD_NB / 1000), y = ax.fy(clamp(10 * Math.log10(pw[k] + 1e-3), -5, 45)); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      c.strokeStyle = "#f97316"; c.setLineDash(RD_D2); c.beginPath(); for (let k = 0; k < RD_NB; k++) { const x = ax.fx((k + 0.5) * C.Rd / RD_NB / 1000), y = ax.fy(clamp(10 * Math.log10(thr[k] + 1e-3), -5, 45)); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.setLineDash(RD_D0);
      c.fillStyle = "#f43f5e"; for (let k = 0; k < RD_NB; k++) if (det[k]) c.fillRect(ax.fx((k + 0.5) * C.Rd / RD_NB / 1000) - 2, ax.fy(43) - 2, 4, 8);
      if (C.Rmin > 0) { c.fillStyle = "rgba(148,163,184,0.25)"; c.fillRect(60, 34, ax.fx(C.Rmin / 1000) - 60, H - 90); }
      txt(c, `A-scope az ${nf(az, 0)}° · дБ (шуугианаас) · км`, 64, 18, { f: F(17, 700), c: "#bbf7d0" }); txt(c, `CA-CFAR N=${P.nref}, G=${P.guard}, α=${nf(C.alpha, 2)} (${nf(10 * Math.log10(C.alpha), 1)} дБ)`, W - 12, 18, { f: F(16, 700), c: "#fdba74", a: "right" });
      txt(c, `τ ${+P.tau} мкс${P.chirp ? ` · chirp B ${+P.bw} МГц (BT ${nf(C.Bc * C.tau, 0)})` : ""} · ΔR ${nf(C.dR, 0)} м · PRF ${P.prf} Гц`, 64, H - 18, { f: F(16, 700), c: "#a7f3d0" });
    });
  }
  function vis() {
    head.position.set(R0x, 0.1 + mast.scale.y, R0z); head.rotation.y = -S.az * D2R;
    const ex = P.sc === "wx" ? (3 / 14000) / (RS / C.Rd) : 1; tilt.rotation.x = Math.atan(Math.tan(+P.tilt * D2R) * ex);
    beam.scale.set(Math.tan(C.B.baz * D2R / 2) * bL * 2.5, Math.tan(C.B.bel * D2R / 2) * bL * (ex > 1 ? ex : 2.5), 1);
  }
  function place() { mast.scale.y = P.band === "wx" && P.sc === "wx" ? Math.max(0.3, C.hA * 3 / 14000) : 0.5; mast.position.y = 0.1; }
  function rowM() {
    const nd = tg.filter((t) => t.R % C.Ru <= C.Rd && C.K * t.s / t.R ** 4 >= idb(C.snr1s)).length, pfm = S.nfa ? S.fa / S.nfa : NaN;
    X.row([({ sep: "Хоёр ойр бай", amb: "Тодорхойгүй зай", det: "Илрүүлэх зай", wx: "Цаг уур" })[P.sc], `PRF ${P.prf} · τ ${+P.tau} мкс${P.chirp ? ` · B ${+P.bw} МГц` : ""}`, `${nf(C.Ru / 1000, 0)} км / ±${nf(C.vu, 1)} м/с`, `${nf(C.dR, 0)} м`, `${nf(C.Rmax1 / 1000, 0)} км (1 м², 1 имп.) · ${nf(C.Rmax / 1000, 0)} км (${C.nP} имп.)`, `${nd}/${tg.length} SNR ≥ ${nf(C.snr1s, 1)} дБ`, `${nf(pfm, 6)} (${S.nfa} нүд)`, P.sc === "sep" ? sepVerdict() : P.sc === "amb" ? (C.Ru < 1.75 * C.Rd ? "2-р эргэлтийн цуурай" : "нэг утгат") : P.sc === "wx" ? `${nf(10 * Math.log10(C.zR), 0)} dBZ, tilt ${P.tilt}°` : "—"]);
  }
  function renderUI() { uiMount(X, `<div style="display:grid;gap:4px;font-size:12.5px;line-height:1.45"><b>Радарын үндсэн үзүүлэлт</b><div data-r></div></div>`, () => {}, ust); ust.k = {}; liveUI(); }
  function liveUI() {
    if (!ust.box || !C) return; const pfm = S.nfa ? S.fa / S.nfa : NaN;
    setHTML(ust, "[data-r]", `λ = ${nf(C.lam * 100, 2)} см, G = ${C.B.G} дБ, P_t = ${nf(C.Pt / 1000, 1)} кВт, P_дундаж = ${nf(C.Pavg, 1)} Вт (дүүргэлт ${nf(C.duty * 100, 2)} %)<br>R_u = c/(2·PRF) = <b>${nf(C.Ru / 1000, 1)} км</b>; v_u = λ·PRF/4 = <b>±${nf(C.vu, 1)} м/с</b>; ΔR = ${P.chirp ? "c/(2B)" : "cτ/2"} = <b>${nf(C.dR, 1)} м</b>; сохор бүс cτ/2 = ${nf(C.Rmin / 1000, 2)} км<br>` +
      `R_max (σ = 1 м², P_d 0.9, P_FA ${P.pfa === undefined ? "" : "10^" + P.pfa}): 1 импульс <b>${nf(C.Rmax1 / 1000, 1)} км</b> (SNR ${nf(C.snr1s, 1)} дБ), ${C.nP} импульс (n = PRF·θ/ω) <b>${nf(C.Rmax / 1000, 1)} км</b> (SNR₁ ${nf(C.snr1, 1)} дБ)<br>` +
      `CA-CFAR α = N(P_FA^(−1/N) − 1) = ${nf(C.alpha, 2)}; хэмжсэн P_FA = <b>${nf(pfm, 6)}</b> (${S.fa}/${S.nfa})` + tgTxt());
  }
  const ZCFG = { x: "Зай, км (томруулсан)", y: "Хүч, дБ (шуугианаас)", type: "line", series: [{ n: "Тохирсон шүүлтүүрийн гаралт (олон импульсийн дундаж)", c: "#16a34a" }, { n: "−3 дБ хонхорын түвшин", c: "#e11d48" }] };
  function cfgNow() { X.chartCfg(Z.ok ? ZCFG : I.chart); }
  const r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4;
  // график: давталтын гаралт ба CFAR босго (128 цэг), «хоёр ойр бай»-д томруулсан шуугиангүй гаралт. Хос массивууд урьдчилан үүссэн
  function chartNow() {
    if (Z.ok) { const y3 = r2(db(0.5 * Math.min(Z.p1, Z.p2)));
      for (let i = 0; i < RD_NC; i++) { const j = Math.min(RD_NZ - 1, i * 2), x = r4((Z.x0 + (Z.x1 - Z.x0) * j / (RD_NZ - 1)) / 1000); PT0[i][0] = x; PT0[i][1] = r2(db(Z.p[j] + 1)); PT1[i][0] = x; PT1[i][1] = y3; } }
    else for (let i = 0; i < RD_NC; i++) { const k = i * 4, x = r2((k + 0.5) * C.Rd / RD_NB / 1000); PT0[i][0] = x; PT0[i][1] = r2(db(pw[k] + 1e-3)); PT1[i][0] = x; PT1[i][1] = r2(db(thr[k] + 1e-3)); }
    X.plotSet(0, PT0); X.plotSet(1, PT1);
  }
  // байн мөрүүд: жинхэнэ ба харагдах зай (R mod R_u), Доплерийн нугалалт, SNR
  const vFold = (v) => ((v + C.vu) % (2 * C.vu) + 2 * C.vu) % (2 * C.vu) - C.vu;
  function tgTxt() {
    let s = ""; for (let i = 0; i < tg.length; i++) { const t = tg[i];
      s += `<br>${esc(t.n)}: R ${nf(t.R / 1000, 1)} км → харагдах ${nf((t.R % C.Ru) / 1000, 1)} км; v_r ${t.v} → хэмжих ${nf(vFold(t.v), 1)} м/с; SNR ${nf(db(C.K * t.s / t.R ** 4), 1)} дБ`; }
    return s;
  }
  function wxTxt() {
    const c = cellC(), h = beamH(c.R), ff = fillFrac(c.R), hw = c.R * C.B.bel * D2R / 2, top = +P.top * 1000, z0 = db(C.zR), kk = C.B.kk * (+P.rain) ** C.B.kb, att = 2 * kk * c.rad / 1000;
    const zd = z0 + db(Math.max(ff, 1e-6)) - att, st = h - hw > top ? "цацраг үүлний оройгоос <b>ДЭЭГҮҮР</b> өнгөрнө (overshoot) — tilt-ийг бууруул" : h + hw < 0 ? "цацраг газар тусна (clutter) — tilt-ийг өсгө" : ff < 0.5 ? "цацраг үүлийг хэсэгчлэн дүүргэнэ" : "цацраг үүлийг бүрэн хамарна";
    return `Үүл ${nf(c.R / 1000, 0)} км-т: Z = 200·${+P.rain}^1.6 ⇒ <b>${nf(z0, 1)} dBZ</b>; цацрагийн төв ${nf(h / 1000, 2)} км (± ${nf(hw / 1000, 2)} км), орой ${+P.top} км ⇒ дүүргэлт ${nf(ff * 100, 0)} %, хоёр талын сулралт ${nf(att, 1)} дБ ⇒ дэлгэцэд ≈ <b>${nf(zd, 1)} dBZ</b>; ${st}.`;
  }
  const I = {
    title: "Импульсийн радар: радарын тэгшитгэл, PRF ба тодорхойгүй байдал, импульсийн өргөн, chirp шахалт, CA-CFAR, цаг уурын dBZ",
    goal: "Нисэх буудлын <b>хяналтын радар</b> (S зурвас) ба онгоцны <b>цаг уурын радар</b>ын (X зурвас) дохио боловсруулалтыг туршина: <b>радарын тэгшитгэл</b> ба Альберсхаймын томьёогоор R_max-ыг тооцож байн илрэлттэй тулгана; <b>PRF</b>-ээс нэг утгат зай R_u ба Доплерийн хурд v_u-ийн солилцоо, хоёр дахь эргэлтийн цуурайг; <b>импульсийн өргөн</b> τ ба <b>LFM chirp</b>-ийн тохирсон шүүлтүүрээр зайн ялгах чадвар ΔR-ыг; <b>CA-CFAR</b>-ын босго, хуурамч дохиоллын магадлалыг; бороотой үүлний <b>dBZ</b>, <b>tilt</b>, цацрагийн дүүргэлт, X зурвасын сулралтыг судална.",
    kit: ["Импульсийн радар: магнетрон/хатуу биет дамжуулагч, параболын антен (сургалтын 2 тохиргоо)", "Тохирсон шүүлтүүр (тэгш өнцөгт импульс эсвэл LFM chirp)", "CA-CFAR илрүүлэгч (квадрат детектор), PPI ба A-scope дэлгэц", "Байнууд (σ = 1…300 м²), бороотой үүл (Маршалл–Палмер)"],
    theory: "<p><b>Радарын тэгшитгэл:</b> SNR = P_t·G²·λ²·σ·τ/((4π)³·R⁴·kT₀·F·L) ⇒ R_max = [P_t·G²·λ²·σ/((4π)³·S_min)]^¼, S_min = kT₀·B·F·SNR_min, B ≈ 1/τ. Альберсхайм: SNR₁ = −5lg n + (6.2 + 4.54/√(n + 0.44))·lg(A + 0.12AB + 1.7B), A = ln(0.62/P_FA), B = ln(P_d/(1 − P_d)).</p>" +
      "<p><b>Тодорхойгүй байдал:</b> R_u = c/(2·PRF) — R &gt; R_u бай R − R_u зайд (хоёр дахь эргэлт) харагдана; v_u = λ·PRF/4 (±), сохор хурд v_b = n·λ·PRF/2. Бага PRF — хол зай, өндөр PRF — Доплер: хоёулаа зэрэг хангагдахгүй. <b>Ялгах чадвар:</b> ΔR = cτ/2; LFM chirp-д тохирсон шүүлтүүрийн гаралт |(1 − |t|/τ)·sinc(B·t(1 − |t|/τ))| ⇒ ΔR = c/(2B), шахалтын харьцаа Bτ, энерги (τ) хадгалагдана; сохор бүс cτ/2.</p>" +
      "<p><b>CA-CFAR:</b> шалгах нүдний хоёр талын N лавлах нүдний (хамгаалах G нүдийг хассан) дундажаар Z, босго T = α·Z, α = N(P_FA^(−1/N) − 1) (экспоненциал шуугиан). Ойр том бай лавлах цонхонд орвол босгыг өсгөж жижиг байг «далдална».</p>" +
      "<p><b>Цаг уур</b> (Probert-Jones): P_r = π³P_tG²θφcτ|K|²Z/(1024 ln2·λ²R²), |K|² = 0.93; Z = 200R^1.6 (мм⁶/м³, R мм/ц); dBZ = 10lg Z. ARINC 708 өнгө: 20–30 ногоон, 30–40 шар, 40–50 улаан, ≥ 50 ягаан. Цацрагийн өндөр h = h_a + R sin θ_t + R²/(2kR_E); үүлний оройгоос дээгүүр гарвал (overshoot) эсвэл газар тусвал (clutter) зөв тохируулна. X зурвасын сулралт k ≈ 0.01R^1.21 дБ/км (сургалтын).</p>" +
      "<p class='lab-muted'>Бүх тоо сургалтын; Swerling 0 бай, цэвэр квадрат детектор, интеграцгүй нэг давталтаар CFAR.</p>",
    safety: "Радарын цацраг (өндөр давтамжийн цахилгаан соронзон орон) хүний биед аюултай — ажиллаж буй антенны хамгаалалтын бүсэд (MPE) орохгүй; онгоцны цаг уурын радарыг газар дээр зөвхөн хүн, түлш цэнэглэлт, бусад онгоцноос зохих зайтай, ангарт биш үед асаана (ихэвчлэн ≥ 15 м сектор чөлөөтэй). Магнетроны өндөр хүчдэлийн хэсэгт (кВ) тэжээлийг таслаж, конденсаторыг цэнэггүйжүүлсний дараа ажиллана. Энэ загвар бодит радарын тохиргоонд ашиглагдахгүй.",
    steps: ["Радарын тэгшитгэлээр R_max тооцож, «Илрүүлэх зай» тохиолдолд байнуудын илрэлтийг тулгана", "PRF-ийг өөрчилж R_u ба хоёр дахь эргэлтийн цуурайг ажиглана", "v_u-ийн тодорхойгүй байдлыг (Доплерийн нугалалт) тооцно", "τ-аар ΔR-ыг өөрчилж хоёр ойр байг ялгана", "Chirp-ээр урт импульсийн энерги ба өндөр ялгах чадварыг хослуулна", "CA-CFAR-ын N, G, P_FA-г өөрчилж хуурамч дохиоллын хэмжсэн магадлалыг тулгана", "Цаг уурын горимд tilt, борооны эрчим, орой — dBZ ба overshoot-ыг судална"],
    params: [
      { k: "band", n: "Радар", opts: Object.entries(RD_B).map(([k, v]) => [k, v.n]), v: "asr" },
      { k: "sc", n: "Тохиолдол", opts: [["det", "Илрүүлэх зай (σ = 1, 10, 100 м²)"], ["sep", "Хоёр ойр бай (ялгах чадвар)"], ["amb", "Тодорхойгүй зай (хол бай)"], ["wx", "Цаг уур: бороотой үүл"]], v: "det" },
      { k: "rd", n: "Дэлгэцийн хүрээ", opts: [[25, "25 км"], [50, "50 км"], [100, "100 км"], [200, "200 км"]], v: 100 },
      { k: "pw", n: "Оргил хүч P_t (lg кВт)", min: -1, max: 3, step: 0.1, v: 3, fmt: (v) => { const k = 10 ** v; return k >= 1 ? nf(k, k >= 100 ? 0 : 1) + " кВт" : nf(k * 1000, 0) + " Вт"; } },
      { k: "prf", n: "PRF", opts: [300, 500, 1000, 2000, 4000, 8000].map((v) => [v, v + " Гц"]), v: 1000 },
      { k: "tau", n: "Импульсийн өргөн τ", opts: [0.5, 1, 2, 5, 10, 20].map((v) => [v, v + " мкс"]), v: 1 },
      { k: "chirp", n: "LFM chirp (импульсийн шахалт)", bool: true, v: false },
      { k: "bw", n: "Chirp-ийн зурвас B", opts: [1, 2, 5, 10].map((v) => [v, v + " МГц"]), v: 5 },
      { k: "sep", n: "Хоёр байн зай ΔR_бай", u: "м", min: 30, max: 1500, step: 10, v: 200 },
      { k: "vr", n: "Байн радиаль хурд v_r", u: "м/с", min: -300, max: 300, step: 5, v: 120 },
      { k: "nref", n: "CFAR лавлах нүд N", opts: [8, 16, 32].map((v) => [v, String(v)]), v: 16 },
      { k: "guard", n: "CFAR хамгаалах нүд (тал бүрт)", opts: [1, 2, 4].map((v) => [v, String(v)]), v: 2 },
      { k: "pfa", n: "P_FA (lg)", min: -8, max: -2, step: 1, v: -4, fmt: (v) => "10^" + v },
      { k: "tilt", n: "Антенны tilt", u: "°", min: -6, max: 10, step: 0.5, v: 1 },
      { k: "alt", n: "Онгоцны өндөр (WX)", u: "ft", min: 1000, max: 39000, step: 1000, v: 15000 },
      { k: "rain", n: "Борооны эрчим R", u: "мм/ц", min: 1, max: 120, step: 1, v: 25 },
      { k: "top", n: "Үүлний орой", u: "км", min: 3, max: 14, step: 0.5, v: 9 },
      { k: "ant", n: "Антен", opts: [["scan", "Эргэлдэх / сектор (PPI)"], ["stare", "Зогсоох (1-р бай руу)"]], v: "scan" },
      { k: "vid", n: "PPI видео", opts: [["raw", "Түүхий (лог)"], ["cfar", "CFAR илрүүлэлт"]], v: "raw" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "stare", n: "Антен зогсоох / эргүүлэх", icon: "pause" }, { k: "zfa", n: "P_FA тоолуур тэглэх", icon: "reset" }, { k: "seed", n: "Шинэ шуугиан (seed)", icon: "shuffle" }],
    chart: { x: "Зай, км", y: "Хүч, дБ (шуугианаас)", type: "line", series: [{ n: "Тохирсон шүүлтүүрийн гаралт", c: "#16a34a" }, { n: "CA-CFAR босго", c: "#f97316" }] },
    cols: ["Тохиолдол", "PRF · τ · B", "R_u / v_u", "ΔR", "R_max", "Илрэх байнууд", "Хэмжсэн P_FA", "Дүгнэлт"],
    view: { pos: [-0.4, 7.4, 12.6], target: [-0.4, 1.5, -0.8] },
    reset() { r = rng(seed); compute(); scen(); place(); sepCalc(); S = { az: P.band === "wx" ? -60 : 0, dir: 1, fa: 0, nfa: 0, acc: 0, pl: 0 }; ppiInit(); ppiFrame(); sweep(0); drawA(0); if (Z.ok) cfgNow(); chartNow(); vis(); renderUI(); X.result(null); },
    onParam(k) {
      if (!C) return;
      if (k === "band") X.setParam("pw", P.band === "wx" ? 0.7 : 3);
      compute(); if (["band", "sc", "rd", "sep", "vr", "top", "rain", "alt"].includes(k)) { scen(); place(); }
      if (["nref", "guard", "pfa", "band", "tau", "chirp", "bw", "sc", "rd"].includes(k)) { S.fa = 0; S.nfa = 0; }
      if (["band", "sc", "rd", "prf", "tau", "chirp", "bw", "pw", "tilt", "rain", "top", "alt", "vid", "sep"].includes(k)) ppiInit();
      const z0 = Z.ok; sepCalc(); if (k === "sc" || z0 !== Z.ok) cfgNow();
      if (k === "prf") X.step(1); if (k === "vr") X.step(2); if (k === "chirp" && P.chirp) X.step(4); if ((k === "tilt" || k === "rain" || k === "top") && P.sc === "wx") X.step(6);
      if (k === "sep" || k === "tau" || k === "chirp" || k === "bw") { if (Z.ok && Z.res) X.step(3); }
      chartNow(); vis(); liveUI();
    },
    onAction(k) {
      if (!C) return;
      if (k === "rec") { rowM(); const pfm = S.nfa ? S.fa / S.nfa : NaN;
        if (P.sc === "det") { X.step(0); X.result(`<b>R_max</b> (σ = 1 м², P_d = 0.9, P_FA = 10^${P.pfa}): нэг импульс ${nf(C.Rmax1 / 1000, 1)} км, ${C.nP} импульсийн интеграцтай ${nf(C.Rmax / 1000, 1)} км. σ-ийг 10 дахин өсгөхөд R_max нь 10^¼ = 1.78 дахин өснө. Байнуудын SNR: ${tg.map((t) => `${esc(t.n)} ${nf(db(C.K * t.s / t.R ** 4), 1)} дБ`).join(", ")}.`); }
        if (P.sc === "sep") { if (Z.res) X.step(3); X.result(`<b>Ялгах чадвар:</b> ΔR = ${P.chirp ? `c/(2B) = ${nf(C.dR, 0)} м (chirp, Bτ = ${nf(C.Bc * C.tau, 0)}; −3 дБ шалгуураар ≈ 1.2·c/(2B), хажуугийн дэлбэ −13 дБ)` : `cτ/2 = ${nf(C.dR, 0)} м`}, байн зай ${+P.sep} м ⇒ <b>${sepVerdict()}</b>.`); }
        if (P.sc === "wx") { X.step(6); X.result(wxTxt()); }
        if (P.sc === "amb") { X.step(1); X.result(`<b>R_u = ${nf(C.Ru / 1000, 1)} км:</b> хол бай (R = ${nf(1.75 * C.Rd / 1000, 0)} км) ${C.Ru < 1.75 * C.Rd ? `<b>${nf((1.75 * C.Rd % C.Ru) / 1000, 1)} км</b>-т хуурамч ойр бай мэт харагдана (хоёр дахь эргэлтийн цуурай) — PRF-ийг бууруулах эсвэл PRF-ийг ээлжлүүлэх (stagger)` : "зөв зайд харагдана"}. Доплер: v_u = ±${nf(C.vu, 1)} м/с.`); }
        if (Number.isFinite(pfm) && S.nfa > 20000) { X.step(5); }
      }
      else if (k === "stare") X.setParam("ant", P.ant === "stare" ? "scan" : "stare");
      else if (k === "zfa") { S.fa = 0; S.nfa = 0; }
      else if (k === "seed") { seed = newSeed(); r = rng(seed); buildCloud(); }
      liveUI();
    },
    tick(dt) {
      if (!C) return; dt = Math.min(0.05, dt);
      const B = C.B, stare = P.ant === "stare", a0 = S.az;
      if (stare) S.az = tg[0] ? tg[0].az : 0;
      else if (B.sec >= 360) S.az = (S.az + B.w * dt) % 360;
      else { S.az += S.dir * B.w * dt; if (S.az > B.sec / 2) { S.az = B.sec / 2; S.dir = -1; } if (S.az < -B.sec / 2) { S.az = -B.sec / 2; S.dir = 1; } }
      S.acc = (S.acc || 0) + Math.abs(wrapPi((S.az - a0) * D2R) * R2D);
      if (gD(dt)) {
        ppiFrame(); const n = stare ? 1 : clamp(Math.ceil(S.acc), 1, 10), st = stare ? 0 : S.acc / n;
        for (let i = n - 1; i >= 0; i--) { const az = S.az - S.dir * i * st; sweep(az); ppiRay(az); }
        S.acc = 0; ptex.needsUpdate = true; drawA(S.az);
        if (gUI(0.1)) liveUI();
        if (++S.pl % 5 === 1) chartNow();
      }
      vis();
    },
    read() {
      if (!C) return []; const pfm = S.nfa ? S.fa / S.nfa : NaN;
      return [["Азимут", nf(S.az, 0), "°"], ["R_u / v_u", `${nf(C.Ru / 1000, 1)} км / ±${nf(C.vu, 1)} м/с`], ["ΔR", nf(C.dR, 1), "м"], ["R_max (1 м²)", `${nf(C.Rmax1 / 1000, 1)} / ${nf(C.Rmax / 1000, 1)} (n=${C.nP})`, "км"], ["P_дундаж", nf(C.Pavg, 1), "Вт"], ["CFAR α", `${nf(C.alpha, 2)} (${nf(db(C.alpha), 1)} дБ)`], ["Хэмжсэн P_FA", `${nf(pfm, 6)} (${S.nfa})`],
        P.sc === "wx" ? ["Цацрагийн төв үүлэнд", `${nf(beamH(0.45 * C.Rd) / 1000, 2)} км · дүүргэлт ${nf(fillFrac(0.45 * C.Rd) * 100, 0)} %`] : P.sc === "sep" ? ["Хоёр байн хонхор", `${nf(Z.dip, 1)} дБ (${Z.res ? "ялгагдана" : "нийлнэ"})`] : ["Сохор бүс cτ/2", nf(C.Rmin, 0), "м"]];
    },
    busy: () => false,
    snap: () => ({ seed }),
    load(s) { if (!s || !C) return; const sd = +s.seed; if (Number.isFinite(sd)) { seed = sd >>> 0; r = rng(seed); buildCloud(); } },
    dispose() { tgM.forEach(kill); kill(cloud); ptex.dispose(); beamG.dispose(); },
  };
  return I;
};

L.sim("avnav", (X, mode, sub) => (M[mode] || M.nav)(X, sub));
})();
