/* surgalt.mn — лабораторийн хөдөлгүүр «fqa»: хүнсний чанар, аюулгүй байдал (ангилал «Хүнсний чанар, аюулгүй байдал») — 10 горим.
   phys  — багцын физик-химийн тохирол: pH (2 цэгийн калибровк, Нернстийн налалт, ATC), потенциометр титр pH 8.1/8.3 (AOAC 942.15),
           aw — шүүдрийн цэгийн толь (ISO 18787), рефрактометр (ICUMSA, зөгийн балны чийг Chataway), U хоолойн нягт ρ = A·τ² − B
           (агаар/усаар тохируулга), эргэлтийн вискозиметр (шпиндел, моментын 10–100 %, чадлын хууль) → хамгаалалтын бүстэй шийдвэр (ILAC-G8)
   micro — ICMSF 2/3 ангиллын түүвэрлэлтийн төлөвлөгөө (n, c, m, M) заагч бичил биетэнд: лог-хэвийн лот, хүлээн авах магадлал Pa,
           OC муруй, 95 % татгалзах лотын дундаж, лотын симуляц, үйлдвэрлэгч/хэрэглэгчийн эрсдэлийн зорилт (тоолох арга биш)
   metal — GF-AAS (Pb, Cd) ба хүйтэн уурын AAS (Hg): богино долгионы задлал, пиролизийн муруй ба модификатор, арын фоны засвар,
           шалгалтын муруй, LOD/LOQ (3s, 10s), нөхөн гаргалт, CRM, ЕХ 333/2007 тохирох шалгуур Uf, ЕХ 2023/915 дээд хэмжээ
   add   — HPLC-DAD бензойн/сорбины хүчил (ISO 22855): ионжилтоос хамаарах хадгалалт k(pH, φ), Rs, Tf, N, системийн тохирох байдал,
           Каррезийн цэвэршүүлэлт, дээжийн агууламж, өдрийн хэрэглээ EDI ба ADI-ийн хувь
   fraud — хуурамчлал: сүүний криоскоп (ISO 5764, хэт хөргөлт → тавцан, гадны ус %), зөгийн балны спектрийн PCA (нэг ангиллын загвар,
           SNV/уламжлал, Hotelling T² ба Q үлдэгдлийн хязгаар) — сироп хольцыг илрүүлэх
   sens  — ялгах мэдрэхүйн тест: гурвалжин (ISO 4120), дуо-трио (ISO 10399), хос 2-AFC (ISO 5495) — биномиал p, шүүрийн тоо,
           pd ба итгэлийн дээд хязгаар, Терстоны d′, хүч чадал, ижил төстэй байдлын тест
   shelf — хурдасгасан хадгалалт (ASLT): 3 температурын камер, 0/1-р эрэмбийн кинетик, Аррениусын график, Ea, Q₁₀, хадгалах хугацааны
           таамаг ба таамаглалын интервал, бодит хадгалалттай тулгах
   risk  — химийн аюулын тоон эрсдэлийн үнэлгээ: Монте-Карло өртөлт E = C·хэрэглээ·PF/жин, ADI/TWI-ийн хувь, MOE (BMDL₁₀),
           Спирменийн мэдрэг чанар (торнадо), 5×5 эрсдэлийн матриц
   haccp — Codex HACCP (CXC 1-1969): чанасан хиамны урсгал, аюулын шинжилгээ, шийдвэрийн мод Q1–Q4, CCP, эгзэгтэй хязгаар,
           ээлжийн мониторинг, хазайлт ба засах арга хэмжээ, баталгаажуулалт
   std   — савлалтын шугамын тохирол: X̄–R хяналтын карт (A₂, D₃, D₄), Western Electric дүрэм, Cp/Cpk, OIML R 87 цэвэр жингийн
           багцын шалгалт (TNE, T1/T2), илүү дүүргэлтийн зардал
   Хүнсний микробиологид зөвхөн заагч бичил биетэн, статистик/арга зүйн түвшин. Тоон хязгаар, коэффициентүүд — сургалтын утга.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална);
   tick дотор геометр, материал үүсгэхгүй; канвасыг өгөгдөл өөрчлөгдөхөд л, ≤ 10 Гц шинэчилнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const sup = (n) => String(n).split("").map((c) => c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c] ?? c).join("");
const sci = (v, d = 1) => { if (!(v > 0) || !Number.isFinite(v)) return "0"; const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(d)}·10${sup(e)}`; };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.u = (a, b) => a + f() * (b - a);
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += fin(dt, 0)) >= 1 / hz ? ((a = 0), true) : false); };
const has = (o, k) => typeof k === "string" && Object.hasOwn(o, k);
const pickKey = (o, k, d) => has(o, k) ? k : d;
const iclamp = (v, n) => clamp(Math.floor(fin(+v, 0)), 0, Math.max(0, n - 1));
const sseed = (v, d) => ((+v >>> 0) || d);
// статистик: хэвийн Φ, урвуу Φ⁻¹ (Acklam), лог-гамма (Ланцош), биномиал, t-квантиль
const erf = (x) => { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(TAU);
function zInv(p) {
  p = clamp(p, 1e-9, 1 - 1e-9);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155211781];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
function lnG(x) { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const c of g) s += c / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
const lnC = (n, k) => lnG(n + 1) - lnG(k + 1) - lnG(n - k + 1);
const bpmf = (n, k, p) => k < 0 || k > n ? 0 : p <= 0 ? (k === 0 ? 1 : 0) : p >= 1 ? (k === n ? 1 : 0) : Math.exp(lnC(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
const bUp = (n, x, p) => { let s = 0; for (let k = Math.max(0, x); k <= n; k++) s += bpmf(n, k, p); return clamp(s, 0, 1); }; // P(X ≥ x)
const T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131];
const tq = (df) => df < 1 ? 12.706 : df <= 15 ? T95[df - 1] : 1.96 + 2.5 / df;
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
// шугаман регресс y = a·x + b: налалт, огтлол, R², s(y/x), s(a), s(b)
function ols(pts) {
  const n = pts.length; if (n < 2) return null;
  let sx = 0, sy = 0; for (const p of pts) { sx += p[0]; sy += p[1]; } const xm = sx / n, ym = sy / n;
  let sxx = 0, sxy = 0, syy = 0; for (const p of pts) { sxx += (p[0] - xm) ** 2; sxy += (p[0] - xm) * (p[1] - ym); syy += (p[1] - ym) ** 2; }
  if (sxx <= 0) return null;
  const a = sxy / sxx, b = ym - a * xm, sse = Math.max(0, syy - a * sxy), syx = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;
  return { a, b, r2: syy > 0 ? 1 - sse / syy : 1, syx, sa: syx / Math.sqrt(sxx), sb: syx * Math.sqrt(1 / n + xm * xm / sxx), n, xm, sxx };
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function fitTxt(c, s, x, y, maxW, o = {}) {
  let px = o.px || 18; const w = o.w || 700; c.font = F(px, w);
  while (px > 12 && c.measureText(String(s)).width > maxW) { px -= 1; c.font = F(px, w); }
  let str = String(s); while (str.length > 2 && c.measureText(str).width > maxW) str = str.slice(0, -2) + "…";
  txt(c, str, x, y, Object.assign({}, o, { f: F(px, w) }));
}
// тоон самбар: {t: гарчиг, s: баруун дээд, rows: [[нэр, утга, өнгө?, нэрийн өнгө?]], msg, mc, draw(c,W,H)}
function board(scr, o) {
  scr.set((c, W, H) => {
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    fitTxt(c, o.t || "", 20, 28, W * (o.s ? 0.6 : 0.95), { px: 22, w: 800, c: o.tc || "#fbbf24" });
    if (o.s) fitTxt(c, o.s, W - 20, 28, W * 0.36, { px: 17, w: 700, c: "#94a3b8", a: "right" });
    const rows = o.rows || [], top = 56, bot = (o.msg ? H - 60 : H - 10) - (o.drawH || 0), lh = Math.min(34, (bot - top) / Math.max(1, rows.length));
    const kw = o.kw || 0.56;
    rows.forEach((r, i) => { const y = top + lh * (i + 0.5);
      fitTxt(c, r[0], 20, y, W * kw - 26, { px: clamp(lh * 0.6, 16, 19), w: 600, c: r[3] || "#94a3b8" });
      fitTxt(c, r[1], W - 20, y, W * (1 - kw) - 20, { px: clamp(lh * 0.64, 16, 21), w: 700, c: r[2] || "#e2e8f0", a: "right" }); });
    if (o.draw) o.draw(c, W, H, bot);
    if (o.msg) { const cc = o.mc || "#4ade80"; c.fillStyle = cc; rr(c, 18, H - 52, W - 36, 40, 8); c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 1; c.strokeStyle = cc; c.lineWidth = 2; c.stroke(); fitTxt(c, o.msg, W / 2, H - 32, W - 60, { px: 19, w: 700, c: cc, a: "center" }); }
  });
}
// график: шугаман (өмнөх xr/yr/lines-ийг цэвэрлэнэ) ба баганат
const lc = (X, c) => { X.plotClear(); X.chartCfg(Object.assign({ xr: undefined, yr: undefined, lines: [], logy: false, fit: false, type: "line" }, c)); };
const bc = (X, c, list) => { X.plotClear(); X.chartCfg(Object.assign({ xr: undefined, yr: undefined, lines: [], logy: false, fit: false, series: [] }, c)); X.bars(list); };
const lim = (lo, hi, d = 2) => lo != null && hi != null ? `${nf(lo, d)}–${nf(hi, d)}` : lo != null ? `≥ ${nf(lo, d)}` : hi != null ? `≤ ${nf(hi, d)}` : "—";

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s3 = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0) { _q.setFromEuler(_e.set(rx, ry, 0)); _m4.compose(_v.set(x, y, z), _q, _s3.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function tintAll(X, im, n, hex) { const c = X.col(hex); for (let i = 0; i < n; i++) im.setColorAt(i, c); if (im.instanceColor) im.instanceColor.needsUpdate = true; }
// шинэ (кэшгүй) материал — өнгө/гэрлийг өөрчилж болно; dispose-д өөрөө чөлөөлнө
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
}
function panel(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 900, bg: "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.09, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.07, y0, "#475569", { m: 0.5 }); leg.position.z = -0.07; g.add(leg); const ft = X.box(Math.min(1.3, w * 0.5), 0.05, 0.5, "#334155"); ft.position.z = -0.07; g.add(ft); }
  return { g, scr };
}
// тодруулах цагираг
function halo(X, r = 1, hex = "#f59e0b") { const m = own(X, hex, { e: hex, ei: 1.3 }), o = new T.Mesh(new T.TorusGeometry(r, 0.045, 8, 44), m); o.rotation.x = -Math.PI / 2; o.position.y = 0.03; o.visible = false; X.g.add(o); return { o, m }; }
const disp = (...a) => { for (const x of a) { if (!x) continue; if (Array.isArray(x)) disp(...x); else x.dispose?.(); } };

const M = {};

/* ======================= phys — физик-химийн үзүүлэлт → стандарттай тулгах ======================= */
M.phys = (X) => {
  const P = X.p;
  const PR = {
    ketch: { n: "Томатын кетчуп", c: "#b91c1c", ph: 3.85, ta: 1.3, aw: 0.945, bx: 30.5, rho: 1.128, K: 14, nn: 0.3, Ea: 22, meq: 0.06, ac: "цууны хүчлээр", pKa: 4.76, mg: 10, sp: "s4",
      L: { ph: [null, 4.2], ta: [1.0, null], aw: [null, 0.96], bx: [28, null], rho: [1.1, 1.16], eta: [1.5, 6] },
      F: [["Шингэлсэн — хуурай бодис дутуу", (t) => { t.bx -= 3.6; t.rho -= 0.015; t.K *= 0.55; t.aw += 0.012; }], ["Цуу дутуу — pH өндөр", (t) => { t.ph += 0.5; t.ta *= 0.72; }]] },
    juice: { n: "Чацарганы нектар", c: "#f59e0b", ph: 3.05, ta: 0.95, aw: 0.985, bx: 13.2, rho: 1.053, K: 0.012, nn: 0.85, Ea: 16, meq: 0.064, ac: "нимбэгний хүчлээр", pKa: 3.9, mg: 25, sp: "s1",
      L: { ph: [2.8, 3.6], ta: [0.6, 1.4], aw: [null, null], bx: [12, null], rho: [1.045, 1.065], eta: [null, 0.05] },
      F: [["Ус нэмсэн", (t) => { t.bx -= 2.3; t.rho -= 0.0095; t.ta *= 0.82; t.ph += 0.12; }], ["Хүчилжүүлэгч хэтэрсэн", (t) => { t.ta *= 1.65; t.ph -= 0.4; }]] },
    jam: { n: "Үхрийн нүдний джем", c: "#7f1d1d", ph: 3.2, ta: 0.65, aw: 0.82, bx: 62.5, rho: 1.31, K: 42, nn: 0.28, Ea: 30, meq: 0.064, ac: "нимбэгний хүчлээр", pKa: 3.9, mg: 10, sp: "s4",
      L: { ph: [2.8, 3.5], ta: [0.3, 1.0], aw: [null, 0.85], bx: [60, null], rho: [1.28, 1.34], eta: [4, 16] },
      F: [["Сахар дутуу", (t) => { t.bx -= 4.6; t.aw += 0.045; t.rho -= 0.021; t.K *= 0.6; }], ["Пектин дутуу — сул гель", (t) => { t.K *= 0.33; }]] },
    honey: { n: "Зөгийн бал", c: "#d97706", ph: 3.9, ta: 28, aw: 0.575, bx: 17.4, rho: 1.418, K: 9.5, nn: 1, Ea: 88, meq: 0, ac: "мэкв/кг", pKa: 3.7, mg: 10, sp: "s4", honey: true,
      L: { ph: [3.4, 6.1], ta: [null, 50], aw: [null, 0.6], bx: [null, 20], rho: [1.4, null], eta: [null, null] },
      F: [["Боловсроогүй — чийг их", (t) => { t.bx += 3.1; t.aw += 0.05; t.rho -= 0.013; t.K *= 0.35; }], ["Исэлт эхэлсэн — хүчил их", (t) => { t.ta += 32; t.ph -= 0.3; }]] },
  };
  const KEYS = ["ph", "ta", "aw", "bx", "rho", "eta"];
  const SPN = { s1: ["S1 (бага зуурамтгай, адаптер)", 0.6, 1.32], s3: ["S3", 25, 0.34], s4: ["S4", 100, 0.27], s6: ["S6", 400, 0.2] };
  const RPM = [5, 10, 20, 50, 100], DIG = { ph: 2, ta: 2, aw: 3, bx: 1, rho: 4, eta: 3 }, DUR = { ph: 2.2, ta: 4, aw: 3.4, bx: 1.8, rho: 2.4, eta: 4 };
  const RLIM = { ph: 0.05, ta: 0.03, aw: 0.005, bx: 0.2, rho: 0.0002, eta: 0.08 };
  const pr = () => PR[pickKey(PR, P.prod, "ketch")];
  const unit = (k) => ({ ph: "", ta: pr().honey ? "мэкв/кг" : "%", aw: "", bx: pr().honey ? "%" : "°Bx", rho: "г/см³", eta: "Па·с" })[k];
  const nm = (k) => ({ ph: "pH", ta: pr().honey ? "Чөлөөт хүчил" : "Титрлэгдэх хүчил", aw: "Усны идэвх aw", bx: pr().honey ? "Чийг (рефрактометр)" : "Хуурай бодис", rho: "Нягт ρ₂₀", eta: "η (10 с⁻¹, 20 °C)" })[k];
  const Uof = (k, m) => ({ ph: 0.04, ta: pr().honey ? 1.5 : 0.03 * m, aw: 0.006, bx: pr().honey ? 0.3 : 0.2, rho: 0.0005, eta: 0.06 * m })[k];
  const Tc = () => num(P.T, 15, 35, 20);
  const nernst = (Tm) => 0.19842 * (Tm + 273.15);                   // мВ/pH
  const nBx = (b) => 1.33299 + 1.42675e-3 * b + 5.45e-6 * b * b + 1.6875e-8 * b * b * b;
  const bxN = (n) => { let b = 30; for (let i = 0; i < 30; i++) { const f = nBx(b) - n, d = 1.42675e-3 + 1.09e-5 * b + 5.0625e-8 * b * b; b = clamp(b - f / d, 0, 95); } return b; };
  const nHon = (w) => 1.5044 - 0.0026 * (w - 13), wHon = (n) => 13 + (1.5044 - n) / 0.0026;
  const UA = 0.32, UB = 1.845, AIR = 0.0012, WAT = 0.9982;          // U хоолой: ρ = A·τ² − B (τ, мс)
  let seed = 1, lotK = "", tru = null, fault = "", el = { s: 1, E0: 0 }, cal = null, adj = false, dA = 0, dB = 0, meas = {}, job = null, curve = null, nrun = 0, score = null, dirty = true;
  const g10 = gate(8);

  function genLot() {
    const r = rng(seed), p = pr();
    tru = { ph: p.ph + 0.05 * r.g(), ta: p.ta * (1 + 0.04 * r.g()), aw: p.aw + 0.004 * r.g(), bx: p.bx + 0.35 * r.g(), rho: p.rho + 0.0025 * r.g(), K: p.K * (1 + 0.07 * r.g()), n: p.nn };
    fault = ""; if (r() < 0.6) { const f = p.F[(r() * p.F.length) | 0]; f[1](tru); fault = f[0]; }
    tru.aw = clamp(tru.aw, 0.3, 0.995);
    el = { s: 0.93 + 0.065 * r(), E0: 14 * r.g() }; dA = 5e-4 * r.g(); dB = 7e-4 * r.g();
    lotK = pickKey(PR, P.prod, "ketch") + ":" + seed;
  }
  const trueVal = (k) => k === "eta" ? tru.K * 10 ** (tru.n - 1) : tru[k];
  function phRead(pH, Tm) { const E = el.E0 - el.s * nernst(Tm) * (pH - 7), Ta = P.atc === false ? 25 : Tm; return 7 - (E - (cal ? cal.E0 : 0)) / ((cal ? cal.s : 1) * nernst(Ta)); }
  // потенциометр титр: нэг суурьт сул хүчил + NaOH, цэнэгийн тэнцвэрээр [H⁺]-ийг хуваах аргаар; төгсгөлийн цэг pH 8.1 (бал — 8.3)
  function titr(r) {
    const p = pr(), c = 0.1, m = p.mg, V0 = m + 50, Ka = 10 ** -p.pKa, tg = p.honey ? 8.3 : 8.1, Tm = Tc();
    const Vep = (p.honey ? tru.ta * m / (c * 1000) : tru.ta * m / (100 * c * p.meq)) * (1 + 0.004 * r.g());
    const pHat = (V) => { const Vt = V0 + V, Ca = Vep * c / Vt, Cb = V * c / Vt; let lo = -14, hi = 0;
      for (let j = 0; j < 40; j++) { const md = (lo + hi) / 2, h = 10 ** md; if (h + Cb - Ka * Ca / (Ka + h) - 1e-14 / h > 0) hi = md; else lo = md; }
      return phRead(-(lo + hi) / 2, Tm); };
    const Vmax = Vep * 1.3 + 0.6, pts = []; for (let i = 0; i <= 70; i++) { const V = Vmax * i / 70; pts.push([V, pHat(V)]); }
    let a = 0, b = Vmax; for (let j = 0; j < 34; j++) { const mV = (a + b) / 2; if (pHat(mV) < tg) a = mV; else b = mV; }
    const Ve = (a + b) / 2 + 0.02 * r.g();
    return { pts, V: Ve, v: p.honey ? Ve * c * 1000 / m : Ve * c * p.meq * 100 / m, tg };
  }
  function measure(k) {
    const r = rng(seed ^ Math.imul(KEYS.indexOf(k) + 1, 0x9e3779b1) ^ Math.imul(++nrun, 7919)), p = pr(), Tm = Tc(); let a, b, info = "";
    if (k === "ph") { a = phRead(tru.ph, Tm) + 0.008 * r.g(); b = phRead(tru.ph, Tm) + 0.008 * r.g(); info = `${nf(Tm, 1)} °C, ATC ${P.atc === false ? "унтраалттай" : "асаалттай"}${cal ? "" : ", калибровкгүй"}`; }
    else if (k === "ta") { const t1 = titr(r), t2 = titr(r); a = t1.v; b = t2.v; curve = { k, pts: t1.pts, x: t1.V, tg: t1.tg }; info = `V = ${nf(t1.V, 2)} / ${nf(t2.V, 2)} мл 0.1 М NaOH, ${p.ac}`; }
    else if (k === "aw") { const tau = p.honey ? 9 : 4, pts = []; for (let t = 0; t <= 4.5 * tau; t += tau / 8) pts.push([t, tru.aw + (0.4 - tru.aw) * Math.exp(-t / tau)]);
      a = tru.aw + 0.0018 * r.g(); b = tru.aw + 0.0018 * r.g(); curve = { k, pts };
      const gm = Math.log(clamp(a, 0.05, 1)) + 17.62 * 25 / (243.12 + 25), Td = 243.12 * gm / (17.62 - gm); info = `шүүдрийн цэг ${nf(Td, 2)} °C (дээж 25.0 °C)`; }
    else if (k === "bx") { const n0 = p.honey ? nHon(tru.bx) : nBx(tru.bx), f = () => { const n = n0 + 2e-5 * r.g(); return Math.round((p.honey ? wHon(n) : bxN(n)) * 10) / 10; }; a = f(); b = f(); info = `n_D²⁰ = ${n0.toFixed(4)}`; }
    else if (k === "rho") { const tau = Math.sqrt((tru.rho + UB) / UA), As = UA * (1 + (adj ? 0 : dA)), Bs = UB * (1 + (adj ? 0 : dB)), f = () => { const tt = tau * (1 + 3e-7 * r.g()); return As * tt * tt - Bs; };
      a = f(); b = f(); info = `τ = ${(tau * 1000).toFixed(2)} мкс${adj ? "" : ", тохируулгагүй"}`; }
    else if (k === "eta") {
      const S = SPN[pickKey(SPN, P.sp, p.sp)], KT = tru.K * Math.exp(p.Ea * 1000 / 8.314 * (1 / (Tm + 273.15) - 1 / 293.15));
      const run = () => { const pts = [], ok = []; for (const n of RPM) { const gd = S[2] * n, tq = 100 * KT * gd ** tru.n / S[1] + 1.0 * r.g(); pts.push([gd, tq]); if (tq >= 10 && tq <= 100) ok.push([Math.log10(gd), Math.log10(tq * S[1] / 100)]); } return { pts, ok }; };
      const r1 = run(), r2 = run();
      curve = { k, pts: r1.pts, ok: r1.ok, S };
      if (r1.ok.length < 3 || r2.ok.length < 3) { X.note(`Моментын 10–100 % мужид ${r1.ok.length} цэг л байна — шпинделийг солиорой`, true); X.row([nm(k), "—", "—", "—", "—", lim(...p.L.eta, 3), `хүрээнээс гадуур (${S[0]})`]); return null; }
      const f1 = ols(r1.ok), f2 = ols(r2.ok); a = 10 ** (f1.b + f1.a - 1); b = 10 ** (f2.b + f2.a - 1); curve.fit = f1;
      info = `${S[0]}: n = ${nf(f1.a, 2)}, K = ${nf(10 ** f1.b, 3)} Па·сⁿ, ${nf(Tm, 1)} °C`;
    }
    const m = (a + b) / 2, U = Uof(k, m), rep = Math.abs(a - b) <= (k === "ta" || k === "eta" ? RLIM[k] * m : RLIM[k]);
    meas[k] = { a, b, m, U, rep, T: Tm, info };
    const d = decide(k); X.row([nm(k), +a.toFixed(DIG[k]), +b.toFixed(DIG[k]), +m.toFixed(DIG[k]), "± " + nf(U, DIG[k]), lim(...p.L[k], DIG[k]), d[1] + (rep ? "" : " · давталт ≠")]);
    return meas[k];
  }
  // ILAC-G8 хамгаалалтын бүс w = U: тохирно / тохирохгүй / тодорхойгүй
  function decide(k) {
    const q = meas[k], [lo, hi] = pr().L[k]; if (!q) return ["none", "хэмжээгүй", "#64748b"];
    if (k === "eta" && Math.abs(q.T - 20) > 0.5) return ["gray", "20 °C-д биш", "#fbbf24"];
    if (lo == null && hi == null) return ["info", "мэдээллийн", "#94a3b8"];
    const m = q.m, U = q.U;
    if ((lo == null || m - U >= lo) && (hi == null || m + U <= hi)) return ["ok", "тохирно", "#4ade80"];
    if ((lo != null && m + U < lo) || (hi != null && m - U > hi)) return ["bad", "тохирохгүй", "#f87171"];
    return ["gray", "тодорхойгүй", "#fbbf24"];
  }

  /* ---- 3D: 6 багажийн байр ---- */
  const SX = [-5.4, -3.25, -1.1, 1.1, 3.25, 5.4], SZ = 0.4, scr = [];
  const hl = halo(X, 1.05);
  const sDev = (i, w, h, d, o = {}) => { const dv = X.device({ w, h, d, color: o.c || "#e5e7eb", screen: { w: w * 0.72, h: o.sh || Math.min(0.42, h * 0.4), y: o.sy ?? h * 0.66, px: 360 } }); X.add(dv.g, SX[i] + (o.dx || 0), 0, SZ - 0.35); scr[i] = dv.scr; return dv; };
  sDev(0, 1.15, 0.7, 0.9, { dx: -0.4 });
  const bk0 = X.vessel("beaker", { r: 0.28, h: 0.6, level: 0.55 }); X.add(bk0.g, SX[0] + 0.45, 0, SZ + 0.55);
  const rod0 = X.cyl(0.03, 0.03, 1.7, "#94a3b8", { m: 0.8 }); X.add(rod0, SX[0] + 0.9, 0, SZ + 0.2);
  const elec = new T.Group(); elec.add(X.cyl(0.045, 0.045, 0.95, "#1e293b")); elec.add(X.sphere(0.055, "#cbd5e1", { op: 0.75 })); X.add(elec, SX[0] + 0.45, 1.1, SZ + 0.55);
  const arm0 = X.box(0.5, 0.05, 0.06, "#64748b"); X.add(arm0, SX[0] + 0.68, 1.95, SZ + 0.4); arm0.rotation.y = 0.5;
  sDev(1, 1.2, 0.85, 0.9, { dx: -0.45 });
  const bur = X.vessel("burette", { r: 0.06, h: 1.9, level: 1, color: "#dbeafe", op: 0.45, marks: 50, every: 10 }); X.add(bur.g, SX[1] + 0.45, 0.85, SZ + 0.3);
  const rod1 = X.cyl(0.03, 0.03, 2.9, "#94a3b8", { m: 0.8 }); X.add(rod1, SX[1] + 0.9, 0, SZ + 0.25);
  const bk1 = X.vessel("beaker", { r: 0.26, h: 0.55, level: 0.5 }); X.add(bk1.g, SX[1] + 0.5, 0, SZ + 0.6);
  const dev2 = sDev(2, 1.4, 0.6, 1.0, { sy: 0.36, sh: 0.3 });
  const lid2 = new T.Group(); lid2.position.set(SX[2], 0.6, SZ - 0.85); const lb2 = X.rbox(1.25, 0.14, 0.9, 0.04, "#cbd5e1"); lb2.position.z = 0.45; lid2.add(lb2); X.g.add(lid2); lid2.rotation.x = -1.0;
  const cup2 = X.cyl(0.2, 0.2, 0.08, "#475569", { m: 0.6 }); X.add(cup2, SX[2], 0.6, SZ - 0.35); void dev2;
  sDev(3, 1.3, 0.5, 1.0, { sy: 0.3, sh: 0.26 });
  const prism = X.cyl(0.18, 0.18, 0.03, "#1e293b", { m: 0.4, r: 0.15 }); X.add(prism, SX[3], 0.5, SZ - 0.45);
  const lid3 = new T.Group(); lid3.position.set(SX[3], 0.52, SZ - 0.75); const lb3 = X.rbox(0.5, 0.08, 0.5, 0.03, "#334155"); lb3.position.z = 0.27; lid3.add(lb3); X.g.add(lid3); lid3.rotation.x = -1.2;
  sDev(4, 1.4, 1.1, 1.0, { sy: 0.92, sh: 0.26 });
  const win4 = X.box(0.9, 0.55, 0.02, "#0f172a", { op: 0.35 }); X.add(win4, SX[4], 0.15, SZ + 0.16);
  const ut = X.tube([[-0.22, 0.62, 0], [-0.22, 0.3, 0], [0, 0.2, 0], [0.22, 0.3, 0], [0.22, 0.62, 0]], 0.03, X.glass(), { seg: 40 }); X.add(ut, SX[4], 0, SZ + 0.19);
  const utl = X.tube([[-0.22, 0.6, 0], [-0.22, 0.3, 0], [0, 0.21, 0], [0.22, 0.3, 0], [0.22, 0.6, 0]], 0.018, "#fbbf24"); X.add(utl, SX[4], 0, SZ + 0.19); utl.visible = false;
  const vb = X.box(1.0, 0.1, 0.9, "#334155"); X.add(vb, SX[5], 0, SZ);
  const vr = X.cyl(0.04, 0.04, 2.5, "#94a3b8", { m: 0.8 }); X.add(vr, SX[5] - 0.35, 0.1, SZ - 0.3);
  const vh = X.rbox(0.55, 0.5, 0.5, 0.06, "#e5e7eb"); X.add(vh, SX[5], 1.75, SZ);
  const vs = X.screen(0.4, 0.22, { px: 240 }); vs.mesh.position.set(SX[5], 2.02, SZ + 0.26); X.g.add(vs.mesh); scr[5] = vs;
  const spin = new T.Group(); spin.add(X.cyl(0.02, 0.02, 1.25, "#cbd5e1", { m: 0.9, r: 0.2 })); const disk = X.cyl(0.14, 0.14, 0.05, "#cbd5e1", { m: 0.9, r: 0.2 }); disk.position.y = 0.1; spin.add(disk); X.add(spin, SX[5], 0.5, SZ);
  const bk5 = X.vessel("beaker", { r: 0.32, h: 0.75, level: 0.7 }); X.add(bk5.g, SX[5], 0.1, SZ);
  const jar = X.vessel("beaker", { r: 0.45, h: 0.8, level: 0.78 }); X.add(jar.g, 0, 0, 2.35);
  const NAMES = ["pH-метр", "Автотитратор", "aw хэмжигч", "Рефрактометр", "Нягт хэмжигч", "Вискозиметр"];
  NAMES.forEach((s, i) => X.label(s, [SX[i], i === 5 ? 2.8 : 1.9, SZ]));
  const jl = X.label("", [0, 1.3, 2.35]);
  const pnl = panel(X, 6.0, 2.5, 1.5); X.add(pnl.g, 0, 0, -2.4);
  const vess = [bk0, bk1, bk5, jar];

  function drawPanel() {
    const p = pr(), rows = KEYS.map((k) => { const q = meas[k], d = decide(k); return [nm(k) + (unit(k) ? `, ${unit(k)}` : ""), q ? `${nf(q.m, DIG[k])} ± ${nf(q.U, DIG[k])}  [${lim(...p.L[k], DIG[k])}]  ${d[1]}` : `—  [${lim(...p.L[k], DIG[k])}]`, d[2]]; });
    rows.push(["pH калибровк / нягтын тохируулга", `${cal ? "налалт " + nf(cal.s * 100, 1) + " %" : "хийгээгүй"} · ${adj ? "тохируулсан" : "хийгээгүй"}`, cal && adj ? "#4ade80" : "#fbbf24"]);
    const bad = KEYS.some((k) => decide(k)[0] === "bad"), gray = KEYS.some((k) => decide(k)[0] === "gray"), all = KEYS.every((k) => meas[k]);
    board(pnl.scr, { t: `ФИЗИК-ХИМИЙН ТОХИРОЛ — ${p.n}`, s: `багц ${lotK.split(":")[1] % 10000 | 0}`, rows, kw: 0.42,
      msg: job ? `Хэмжиж байна: ${nm(job.k)}…` : bad ? "Шаардлага хангахгүй үзүүлэлт бий" : !all ? "Бүх үзүүлэлтийг хэмжинэ үү" : gray ? "Хамгаалалтын бүсэд — давтан шинжил" : "Бүх үзүүлэлт тохирно",
      mc: job ? "#38bdf8" : bad ? "#f87171" : !all || gray ? "#fbbf24" : "#4ade80" });
    KEYS.forEach((k, i) => { const q = meas[k]; scr[i].set(q ? [`${nf(q.m, DIG[k])} ${unit(k)}`.trim(), decide(k)[1]] : ["—", nm(k)]); });
  }
  function setChart() {
    const c = curve;
    if (c && c.k === "ta") { lc(X, { x: "NaOH 0.1 М, мл", y: "pH (уншилт)", series: [{ n: "Титрийн муруй", c: "#2563eb" }], yr: [2, 12], lines: [{ y: c.tg, n: `төгсгөл pH ${c.tg}`, c: "#e11d48" }, { x: c.x, n: `V = ${nf(c.x, 2)} мл`, c: "#16a34a" }] }); X.plotSet(0, c.pts); return; }
    if (c && c.k === "aw") { lc(X, { x: "Хугацаа, мин", y: "aw (тольны уншилт)", series: [{ n: "Тэнцвэржилт", c: "#0891b2" }], yr: [0.3, 1] }); X.plotSet(0, c.pts); return; }
    if (c && c.k === "eta") { lc(X, { x: "lg γ̇, с⁻¹", y: "lg τ, Па", type: "scatter", fit: true, series: [{ n: "10–100 % моментын цэг", c: "#7c3aed" }] }); X.plotSet(0, c.ok); return; }
    const p = pr(), list = [];
    for (const k of KEYS) { const q = meas[k], [lo, hi] = p.L[k]; if (!q || (lo == null && hi == null)) continue;
      const v = Math.max(hi != null ? q.m / hi * 100 : 0, lo != null ? lo / Math.max(1e-9, q.m) * 100 : 0); list.push([nm(k).split(" ")[0], +v.toFixed(1), v > 100 ? "#dc2626" : v > 97 ? "#f59e0b" : "#16a34a"]); }
    bc(X, { x: "Үзүүлэлт", y: "Хязгаарт ойртолт, %", yr: [0, 130], lines: [{ y: 100, n: "хязгаар", c: "#dc2626" }] }, list);
  }
  function start(k) {
    if (job) { X.note("Өмнөх хэмжилт дуусаагүй байна", true); return; }
    if (k === "rho" && !adj) X.note("Нягт хэмжигчийг агаар ба усаар шалгаагүй — хазайлт байж болно", true);
    if ((k === "ph" || k === "ta") && !cal) X.note("pH-метр калибровкгүй — уншилт хазайж болно", true);
    const i = KEYS.indexOf(k); job = { k, t: 0, dur: DUR[k] }; hl.o.visible = true; hl.o.position.x = SX[i]; hl.o.position.z = SZ; dirty = true;
  }
  function finish(k) {
    const q = measure(k); job = null; hl.o.visible = false;
    if (q) { X.step(k === "ph" || k === "ta" ? 1 : k === "aw" || k === "bx" ? 2 : k === "rho" ? 3 : 4);
      X.result(`<b>${nm(k)}:</b> ${nf(q.a, DIG[k])} ба ${nf(q.b, DIG[k])} → <b>${nf(q.m, DIG[k])} ± ${nf(q.U, DIG[k])}</b> ${unit(k)} (k = 2). ${q.info}. Давталтын зөрүү ${q.rep ? "r-ээс бага — хүлээн авна" : "<b>r-ээс их — дахин хэмжинэ</b>"}. Шийдвэр: <b>${decide(k)[1]}</b>.`); }
    setChart(); dirty = true;
  }
  function conclude() {
    const miss = KEYS.filter((k) => !meas[k]); if (miss.length) { X.note("Хэмжээгүй: " + miss.map(nm).join(", "), true); return; }
    const p = pr(); let ok = 0, tot = 0, bad = 0, gray = 0; const det = [];
    for (const k of KEYS) { const [lo, hi] = p.L[k], d = decide(k); if (lo == null && hi == null) continue; tot++;
      const tv = trueVal(k), tOk = (lo == null || tv >= lo) && (hi == null || tv <= hi);
      if (d[0] === "bad") bad++; if (d[0] === "gray") gray++; if (d[0] !== "gray" && (d[0] === "ok") === tOk) ok++;
      det.push(`${nm(k)} ${nf(tv, DIG[k])}${tOk ? "" : " ✗"}`); }
    score = clamp(Math.round(100 * ok / Math.max(1, tot)) - (cal ? 0 : 15) - (adj ? 0 : 10), 0, 100); X.step(5);
    const v = bad ? "ТОХИРОХГҮЙ — багцыг хориглоно" : gray ? "ТОДОРХОЙГҮЙ — давтан/баталгаажуулах шинжилгээ" : "ТОХИРНО — гаргахыг зөвшөөрнө";
    X.result(`<b>Дүгнэлт: ${v}.</b> Хамгаалалтын бүс (w = U) ашигласан ${tot} шаардлагатай үзүүлэлтээс ${tot - bad - gray} тохирно, ${bad} тохирохгүй, ${gray} тодорхойгүй.<br>Бодит утга (нуугдмал): ${det.join("; ")}. ${fault ? "Багцын гажиг: <b>" + fault + "</b>." : "Багц хэвийн үйлдвэрлэгдсэн."}<br>Зөв шийдвэр: ${ok}/${tot}${cal ? "" : ", pH калибровкгүй −15"}${adj ? "" : ", нягтын тохируулгагүй −10"} → <b>оноо ${score}/100</b>.`);
    dirty = true;
  }
  function recolor() { const c = pr().c; for (const v of vess) v.setColor(c, pr().honey || P.prod === "jam" ? 0.92 : 0.8); jl.set(`${pr().n} — дээж`); }

  return {
    title: "Хүнсний физик-химийн шинжилгээ: pH, титрлэгдэх хүчил, aw, Brix, нягт, зуурамтгай чанар → стандарттай тулгах",
    goal: "Бүтээгдэхүүний багцаас авсан дээжинд 6 үзүүлэлтийг тус тусын багажаар (pH-метр, автотитратор, шүүдрийн цэгийн aw хэмжигч, рефрактометр, U хоолойт нягт хэмжигч, эргэлтийн вискозиметр) давтан хэмжиж, <b>өргөтгөсөн тодорхойгүй байдал U (k = 2)</b>-тай үр дүнг стандартын шаардлагатай <b>хамгаалалтын бүстэй шийдвэрийн дүрмээр</b> (ILAC-G8) тулгах; багажийн калибровк/тохируулга алгасахын үр дагаврыг харах.",
    kit: ["pH-метр, хосолсон шилэн электрод, буфер pH 4.01 ба 7.00 (ATC мэдрэгчтэй)", "Автотитратор, 0.1 М NaOH (стандартчилсан)", "Шүүдрийн цэгийн тольт aw хэмжигч, 25 °C", "Дижитал рефрактометр (ICUMSA шкал, ATC)", "U хоолойт хэлбэлзлийн нягт хэмжигч, 20.00 °C", "Эргэлтийн вискозиметр, шпиндел S1–S6, 20 °C ус дамжуулагч", "Нэрмэл ус, этанол (угаалга)"],
    theory: "<p><b>pH:</b> E = E° − s·(2.303RT/F)·(pH − 7), 2.303RT/F = 59.16 мВ (25 °C). Хоёр буфераар калибровклож налалт s (95–105 % хүлээн авна) ба офсетыг олно; ATC нь Нернстийн налалтыг дээжийн T-д тохируулна (дээжийн өөрийн pH-ийн T хамаарлыг засахгүй).</p>" +
      "<p><b>Титрлэгдэх хүчил</b> (AOAC 942.15): TA, % = V·c·meq·100/m; meq: нимбэгний 0.064, цууны 0.060 г/ммоль. Төгсгөлийн цэгийг pH 8.1-д потенциометрээр (өнгөт дээжинд индикатор хэрэглэхгүй); зөгийн балны чөлөөт хүчил — pH 8.3 хүртэл, мэкв/кг = V·c·1000/m.</p>" +
      "<p><b>aw</b> (ISO 18787, AOAC 978.18): толины шүүдрийн цэг T<sub>d</sub>, aw = p<sub>s</sub>(T<sub>d</sub>)/p<sub>s</sub>(T<sub>дээж</sub>), Магнусын томьёо p<sub>s</sub> = 6.112·exp(17.62T/(243.12+T)).</p>" +
      "<p><b>Рефрактометр:</b> n<sub>D</sub>²⁰ → °Brix (ICUMSA, сахарозын хүснэгт); зөгийн балны чийг — Chataway хүснэгт (n<sub>D</sub> 1.4935 ≈ 17 %).</p>" +
      "<p><b>Нягт</b> (ISO 15212-1): хэлбэлзлийн U хоолой ρ = A·τ² − B; A, B-г агаар (0.0012) ба ус (0.99820 г/см³) -аар тогтооно.</p>" +
      "<p><b>Зуурамтгай чанар:</b> γ̇ = k<sub>s</sub>·N, τ = M%·τ<sub>FS</sub>; чадлын хууль τ = K·γ̇ⁿ, η(10 с⁻¹) = K·10ⁿ⁻¹. Хүчинтэй цэг — моментын 10–100 % (нарийвчлал ±1 % FS). T-ийн нөлөө: η ∝ exp(E<sub>a</sub>/RT).</p>" +
      "<p><b>Шийдвэрийн дүрэм</b> (ISO/IEC 17025 7.8.6, ILAC-G8:2019): хамгаалалтын бүс w = U; x ± U бүхэлдээ хязгаарт — тохирно, бүхэлдээ гадна — тохирохгүй, бусад — тодорхойгүй. Шаардлагын тоон утга — MNS/Codex-д суурилсан сургалтын утга.</p>",
    safety: "NaOH уусмал арьс, нүдийг түлнэ — нүдний шил, бээлий. Электродыг хуурай байлгахгүй, 3 М KCl-д хадгална. Рефрактометрын призм, U хоолойг зүлгэх бодисоор бүү цэвэрлэ — ус, этанол. Халуун дээжийг (джем) 20 °C хүртэл хөргөж хэмжинэ. Шилэн сав хагарвал хурц хаягдлын саванд.",
    steps: ["pH-метрийг 4.01 ба 7.00 буферээр калибровклох (налалт 95–105 %)", "pH ба титрлэгдэх хүчлийг (0.1 М NaOH, pH 8.1) хэмжих", "aw (шүүдрийн цэг) ба Brix/чийгийг (рефрактометр) хэмжих", "Нягт хэмжигчийг агаар/усаар шалгаад ρ₂₀-г хэмжих", "Шпиндел сонгож урсгалын муруйгаас η-г тооцох", "Хамгаалалтын бүстэй шийдвэрийн дүрмээр багцыг дүгнэх"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.entries(PR).map(([k, v]) => [k, v.n]), v: "ketch" },
      { k: "T", n: "Дээжийн температур", u: "°C", min: 15, max: 35, step: 0.5, v: 20 },
      { k: "atc", n: "Температурын автомат нөхөлт (ATC)", bool: true, v: true },
      { k: "sp", n: "Вискозиметрийн шпиндел", opts: Object.entries(SPN).map(([k, v]) => [k, `${v[0]} — FS ${v[1]} Па`]), v: "s4" },
    ],
    actions: [{ k: "cal", n: "pH калибровк (4.01 / 7.00)", icon: "check" }, { k: "ph", n: "pH хэмжих", pri: true, icon: "play" }, { k: "ta", n: "Титрлэх (pH 8.1)", icon: "drop" },
      { k: "aw", n: "aw хэмжих", icon: "drop" }, { k: "bx", n: "Рефрактометр", icon: "eye" }, { k: "adj", n: "Нягт хэмжигч: агаар/ус шалгах", icon: "check" },
      { k: "rho", n: "Нягт хэмжих", icon: "play" }, { k: "eta", n: "Урсгалын муруй (5 хурд)", icon: "play" }, { k: "conc", n: "Дүгнэлт гаргах", icon: "check" }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Үзүүлэлт", y: "Хязгаарт ойртолт, %", series: [] },
    cols: ["Үзүүлэлт", "1-р", "2-р", "Дундаж", "U (k=2)", "Шаардлага", "Шийдвэр"],
    view: { pos: [0, 7.2, 12.2], target: [0, 1.2, 0] },
    reset() { seed = newSeed(); genLot(); cal = null; adj = false; meas = {}; job = null; curve = null; nrun = 0; score = null; hl.o.visible = false; bur.setLevel(1); elec.position.y = 1.1; X.clearRows(); X.result(null); recolor(); setChart(); dirty = true; },
    onParam(k) { if (k === "prod") { genLot(); meas = {}; curve = null; score = null; X.clearRows(); X.setParam("sp", pr().sp); recolor(); setChart(); X.result(null); } dirty = true; },
    onAction(k) {
      if (k === "cal") { const r = rng(seed ^ 0x77), N25 = nernst(25), E7 = el.E0 + 0.2 * r.g(), E4 = el.E0 - el.s * N25 * (4.01 - 7) + 0.2 * r.g(); cal = { E0: E7, s: (E4 - E7) / (N25 * 2.99) }; X.step(0);
        X.result(`<b>Калибровк:</b> E(7.00) = ${nf(E7, 1)} мВ (офсет), E(4.01) = ${nf(E4, 1)} мВ → налалт <b>${nf(cal.s * 100, 1)} %</b> (${nf(cal.s * N25, 2)} мВ/pH). ${cal.s < 0.95 ? "95 %-иас бага — электродыг 0.1 М HCl-д идэвхжүүлж/цэвэрлэх шаардлагатай (хэмжилтийг үргэлжлүүлж болох ч U өснө)." : "95–105 % мужид — хүлээн авна."}`); }
      else if (k === "adj") { const r = rng(seed ^ 0x5a), ta = Math.sqrt((AIR + UB) / UA), tw = Math.sqrt((WAT + UB) / UA), As = UA * (1 + dA), Bs = UB * (1 + dB);
        const ra = As * ta * ta - Bs + 2e-5 * r.g(), rw = As * tw * tw - Bs + 2e-5 * r.g(); adj = true; X.step(3);
        X.row(["Нягт: агаар / ус шалгалт", +ra.toFixed(5), +rw.toFixed(5), "лавлах 0.0012 / 0.9982", "—", "±0.0001", Math.abs(rw - WAT) > 1e-4 ? "тохируулав" : "хэвийн"]);
        X.result(`<b>Нягт хэмжигчийн шалгалт:</b> агаар ${nf(ra, 5)}, ус ${nf(rw, 5)} г/см³ (лавлах 0.00120 / 0.99820). Хазайлт ${nf((rw - WAT) * 1e4, 1)}·10⁻⁴ — A, B тогтмолыг дахин тогтоов.`); }
      else if (KEYS.includes(k)) start(k);
      else if (k === "conc") conclude();
      else if (k === "new") { seed = newSeed(); genLot(); cal = null; adj = false; meas = {}; curve = null; score = null; X.clearRows(); X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) { job.t += dt; const u = clamp(job.t / job.dur, 0, 1), dip = Math.min(1, u * 4, (1 - u) * 4);
        if (job.k === "ph") elec.position.y = 1.1 - 0.62 * dip;
        else if (job.k === "ta") bur.setLevel(1 - 0.55 * u);
        else if (job.k === "aw") lid2.rotation.x = -1.0 * (1 - dip);
        else if (job.k === "bx") lid3.rotation.x = -1.2 * (1 - dip);
        else if (job.k === "rho") { utl.visible = true; ut.position.x = SX[4] + 0.006 * Math.sin(job.t * 90); }
        else if (job.k === "eta") spin.rotation.y += dt * (2 + 10 * u);
        if (job.t >= job.dur) { utl.visible = job.k === "rho"; finish(job.k); } }
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const r = [["Бүтээгдэхүүн", pr().n], ["pH калибровк", cal ? nf(cal.s * 100, 1) + " %" : "хийгээгүй"], ["Нягтын тохируулга", adj ? "хийсэн" : "хийгээгүй"]];
      for (const k of KEYS) if (meas[k]) r.push([nm(k), `${nf(meas[k].m, DIG[k])} ± ${nf(meas[k].U, DIG[k])}`, unit(k)]);
      if (score != null) r.push(["Оноо", score, "/100"]); return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, prod: pickKey(PR, P.prod, "ketch"), cal, adj, nrun, score, meas: Object.fromEntries(KEYS.filter((k) => meas[k]).map((k) => [k, { a: meas[k].a, b: meas[k].b, T: meas[k].T }])) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = sseed(s.seed, seed), key = pickKey(PR, s.prod, pickKey(PR, P.prod, "ketch")) + ":" + ns;
      if (key !== lotK) { seed = ns; genLot(); recolor(); }
      cal = s.cal && typeof s.cal === "object" ? { E0: num(s.cal.E0, -200, 200, 0), s: num(s.cal.s, 0.5, 1.2, 1) } : null; adj = !!s.adj; nrun = iclamp(s.nrun, 1e6);
      score = s.score == null ? null : num(s.score, 0, 100, 0);
      meas = {}; if (s.meas && typeof s.meas === "object") for (const k of KEYS) { const q = s.meas[k]; if (!q || typeof q !== "object") continue; const a = num(q.a, -1e4, 1e4, NaN), b = num(q.b, -1e4, 1e4, NaN); if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        const m = (a + b) / 2; meas[k] = { a, b, m, U: Uof(k, m), T: num(q.T, 15, 35, 20), rep: true, info: "" }; }
      dirty = true;
    },
    dispose() { disp(hl.m, hl.o.geometry); },
  };
};

/* ======================= micro — ICMSF түүвэрлэлтийн төлөвлөгөө, OC муруй ======================= */
M.micro = (X) => {
  const P = X.p;
  // [нэр, ангилал, n, c, lg m, lg M] — ICMSF / ЕХ 2073/2005-д суурилсан сургалтын утга (заагч бичил биетэн)
  const PRE = { apc: ["Нийт аэроб тоо — хөлдөөсөн хагас боловсруулсан хүнс", "3", 5, 2, 5, 6], ent: ["Enterobacteriaceae — пастержуулсан сүү (процессын гигиен)", "2", 5, 0, 1, 1],
    ym: ["Мөөгөнцөр, хөгц — тараг", "3", 5, 2, 2, 3], eco: ["E. coli (гигиений заагч) — зүссэн хүнсний ногоо", "3", 5, 2, 2, 3] };
  const NC = 72, NB = 30;
  let seed = 1, nsamp = 0, last = null, sim = null, emp = [], score = null, dirty = true, job = null;
  const g10 = gate(8);
  const cls = () => P.cls === "2" ? 2 : 3, nn = () => iclamp(num(P.n, 1, 30, 5), 31) || 1, cc = () => Math.min(iclamp(P.c, 11), nn());
  const lm = () => num(P.lm, -1, 8, 4), lM = () => Math.max(lm(), num(P.lM, -1, 9, 5)), sd = () => num(P.sd, 0.1, 2, 0.8), mu = () => num(P.mu, -2, 9, 3);
  // Pa: лог-хэвийн лотоос n нэгж — p1 = P(x ≤ m), p2 = P(m < x ≤ M); 3 ангилал: Σ_{i≤c} C(n,i) p2^i p1^(n−i); 2 ангилал: x > m-ийн тоо ≤ c
  function Pa(u, n = nn(), c = cc(), k = cls()) {
    const p1 = Phi((lm() - u) / sd()), p3 = k === 2 ? 1 - p1 : 1 - Phi((lM() - u) / sd()), p2 = Math.max(0, 1 - p1 - p3);
    let s = 0; for (let i = 0; i <= c; i++) s += Math.exp(lnC(n, i)) * p2 ** i * p1 ** (n - i); return clamp(s, 0, 1);
  }
  const muAt = (pa) => { let a = lm() - 8, b = lM() + 8; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (Pa(m) > pa) a = m; else b = m; } return (a + b) / 2; };
  const goodMu = () => lm() - 1, badMu = () => cls() === 3 ? lM() - 0.3 : lm() + 0.7;

  /* ---- 3D: тавиур дээрх 72 хайрцаг, түүврийн ширээ, самбар ---- */
  const pal = X.box(3.6, 0.22, 2.6, "#a16207", { r: 0.8 }); X.add(pal, -3.6, 0, -0.4);
  const cm = own(X, "#d6b98c", { r: 0.75 }), cartons = imesh(X, new T.BoxGeometry(0.52, 0.42, 0.58), cm, NC);
  const cpos = []; for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) cpos.push([-3.6 - 1.4 + i * 0.56, 0.22 + 0.21 + k * 0.44, -0.4 - 0.93 + j * 0.62]);
  cpos.forEach((p, i) => put(cartons, i, p[0], p[1], p[2])); cartons.instanceMatrix.needsUpdate = true; tintAll(X, cartons, NC, "#d6b98c");
  X.label("Багц (лот) — 72 хайрцаг", [-3.6, 2.0, -0.4]);
  const tbl = X.box(4.2, 0.08, 1.6, "#e2e8f0"); X.add(tbl, 2.6, 0.9, 1.4); [[-1.95, -0.65], [1.95, -0.65], [-1.95, 0.65], [1.95, 0.65]].forEach(([x, z]) => X.add(X.cyl(0.05, 0.05, 0.9, "#94a3b8", { m: 0.7 }), 2.6 + x, 0, 1.4 + z));
  const bm = own(X, "#ffffff", { r: 0.4, op: 0.92 }), bags = imesh(X, new T.BoxGeometry(0.22, 0.32, 0.06), bm, NB); for (let i = 0; i < NB; i++) hide(bags, i); tintAll(X, bags, NB, "#e5e7eb");
  const stom = X.device({ w: 1.2, h: 0.9, d: 1.0, color: "#cbd5e1", label: "Стомахер", screen: { w: 0.7, h: 0.3, y: 0.66, px: 240 } }); X.add(stom.g, 5.0, 0, 1.3);
  X.label("Түүврийн нэгжүүд (25 г)", [2.6, 1.8, 1.4]);
  const pnl = panel(X, 4.4, 2.4, 1.3); X.add(pnl.g, 2.8, 0, -2.3);
  const C_OK = "#22c55e", C_MID = "#facc15", C_BAD = "#ef4444";

  function drawPanel() {
    const n = nn(), c = cc(), a = Pa(mu()), m95 = muAt(0.95), m05 = muAt(0.05);
    const rows = [["Төлөвлөгөө", `${cls()}-ангилал · n = ${n}, c = ${c}`], ["m / M (КОЕ/г)", cls() === 3 ? `${sci(10 ** lm())} / ${sci(10 ** lM())}` : `m = ${sci(10 ** lm())}`],
      ["Лот: lg μ, σ", `${nf(mu(), 2)}, ${nf(sd(), 2)}`], ["Pa (онол)", nf(a * 100, 1) + " %", a >= 0.95 ? "#4ade80" : a <= 0.1 ? "#f87171" : "#fbbf24"],
      ["Pa = 95 % лотын lg μ", nf(m95, 2)], ["95 % татгалзах лотын lg μ", nf(m05, 2)]];
    if (last) rows.push(["Сүүлийн түүвэр", `${last.nm}/${last.nM} (m–M / > M) → ${last.acc ? "ХҮЛЭЭН АВАХ" : "ТАТГАЛЗАХ"}`, last.acc ? "#4ade80" : "#f87171"]);
    board(pnl.scr, { t: "ТҮҮВЭРЛЭЛТИЙН ТӨЛӨВЛӨГӨӨ (ICMSF)", s: PRE[pickKey(PRE, P.pre, "apc")][0].split(" — ")[0], rows, kw: 0.5, drawH: last ? 0 : 0,
      msg: sim ? `Лот симуляц: ${sim.k}/${sim.N}` : `OC: μ₉₅ = ${nf(m95, 2)}, μ₀₅ = ${nf(m05, 2)} (lg КОЕ/г)`, mc: sim ? "#38bdf8" : "#93c5fd" });
  }
  function setChart() {
    const lo = Math.min(lm(), mu()) - 3, hi = Math.max(lM(), mu()) + 2;
    if (P.view === "dist") {
      lc(X, { x: "lg КОЕ/г (нэгж бүрийн)", y: "Магадлалын нягт", series: [{ n: "Лотын тархалт", c: "#2563eb" }, { n: "Сүүлийн түүвэр", c: "#e11d48" }], xr: [lo, hi],
        lines: [{ x: lm(), n: "m", c: "#f59e0b" }].concat(cls() === 3 ? [{ x: lM(), n: "M", c: "#dc2626" }] : []) });
      const pts = []; for (let i = 0; i <= 120; i++) { const x = lo + (hi - lo) * i / 120; pts.push([x, phi((x - mu()) / sd()) / sd()]); } X.plotSet(0, pts);
      if (last) X.plotSet(1, last.x.map((v) => [v, 0.02])); return;
    }
    lc(X, { x: "Лотын дундаж lg μ, КОЕ/г", y: "Хүлээн авах магадлал Pa", type: "line", xr: [lo, hi], yr: [0, 1.02],
      series: [{ n: `n=${nn()}, c=${cc()}`, c: "#2563eb" }, { n: "Харьцуулах: n=10", c: "#94a3b8" }, { n: "Одоогийн лот", c: "#e11d48" }, { n: "Симуляц", c: "#16a34a" }],
      lines: [{ y: 0.95, n: "0.95", c: "#16a34a" }, { y: 0.05, n: "0.05", c: "#dc2626" }, { x: lm(), n: "lg m", c: "#f59e0b" }] });
    const A = [], B = []; for (let i = 0; i <= 120; i++) { const x = lo + (hi - lo) * i / 120; A.push([x, Pa(x)]); B.push([x, Pa(x, 10, Math.min(cc(), 10))]); }
    X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, [[mu(), Pa(mu())]]); X.plotSet(3, emp);
  }
  function sample() {
    if (job || sim) { X.note("Түр хүлээнэ үү", true); return; }
    const r = rng(seed ^ Math.imul(++nsamp, 0x85ebca6b)), n = nn(), c = cc(), x = [];
    for (let i = 0; i < n; i++) x.push(+(mu() + sd() * r.g()).toFixed(2));
    const nm = x.filter((v) => v > lm() && (cls() === 2 || v <= lM())).length, nM = cls() === 3 ? x.filter((v) => v > lM()).length : 0;
    const acc = cls() === 3 ? nM === 0 && nm <= c : nm <= c;
    const idx = []; const used = new Set(); while (idx.length < n) { const j = (r() * NC) | 0; if (!used.has(j)) { used.add(j); idx.push(j); } }
    last = { x, nm, nM, acc, idx }; tintAll(X, cartons, NC, "#d6b98c"); for (let i = 0; i < NB; i++) hide(bags, i); bags.instanceMatrix.needsUpdate = true;
    job = { t: 0, k: 0 }; X.step(1);
    X.row([`Түүвэр #${nsamp}`, `${cls()}-анг.`, n, c, nm, nM, acc ? "хүлээн авах" : "татгалзах", nf(Pa(mu()) * 100, 1)]);
    X.result(`<b>Түүвэр #${nsamp}:</b> ${n} нэгжийн lg КОЕ/г: ${x.map((v) => nf(v, 2)).join(", ")}. ${cls() === 3 ? `m–M мужид ${nm} (≤ c = ${c} зөвшөөрнө), M-ээс дээш ${nM} (0 байх ёстой)` : `m-ээс дээш ${nm} (≤ c = ${c})`} → <b>${acc ? "лотыг хүлээн авна" : "лотыг татгалзана"}</b>. Онолын Pa = ${nf(Pa(mu()) * 100, 1)} % — нэг түүврийн шийдвэр санамсаргүй; олон лотоор шалгавал давтамж Pa-д ойртоно.`);
  }
  function planCheck() {
    const pg = Pa(goodMu()), pb = Pa(badMu()), ok = pg >= 0.95 && pb <= 0.1;
    score = ok ? clamp(100 - Math.max(0, nn() - 5) * 3, 40, 100) : Math.round(40 * Math.min(1, pg / 0.95) + 20 * Math.min(1, 0.1 / Math.max(pb, 1e-3)));
    X.step(4);
    X.row(["Зорилт шалгах", `${cls()}-анг.`, nn(), cc(), "—", "—", ok ? "хангана" : "хангахгүй", `${nf(pg * 100, 1)} / ${nf(pb * 100, 1)}`]);
    X.result(`<b>Төлөвлөгөөний зорилт</b> (σ = ${nf(sd(), 2)}): «сайн» лот lg μ = ${nf(goodMu(), 2)} → Pa = <b>${nf(pg * 100, 1)} %</b> (≥ 95 % — үйлдвэрлэгчийн эрсдэл α ≤ 5 %); «муу» лот lg μ = ${nf(badMu(), 2)} → Pa = <b>${nf(pb * 100, 1)} %</b> (≤ 10 % — хэрэглэгчийн эрсдэл β ≤ 10 %). ${ok ? "Хоёулаа хангагдсан." : pg < 0.95 ? "Сайн лотыг хэт их татгалзаж байна — c-г нэмэх эсвэл m-ийг шалга." : "Муу лотыг хэт их хүлээн авч байна — n-ийг нэмэх эсвэл c-г багасга."} Түүврийн тоо n = ${nn()} (шинжилгээний зардал). <b>Оноо ${score}/100</b>.`);
  }
  function applyPre() { const p = PRE[pickKey(PRE, P.pre, "apc")]; X.setParam("cls", p[1]); X.setParam("n", p[2]); X.setParam("c", p[3]); X.setParam("lm", p[4]); X.setParam("lM", p[5]); }

  return {
    title: "Хүнсний микробиологийн шалгуур: ICMSF түүвэрлэлтийн төлөвлөгөө ба OC муруй",
    goal: "Заагч бичил биетний шалгуурт 2 ба 3 ангиллын түүвэрлэлтийн төлөвлөгөөг (n, c, m, M) сонгож, лог-хэвийн тархалттай лотыг <b>хүлээн авах магадлал Pa</b>-г тооцоолох; <b>OC муруй</b>, 95 %-иар татгалзах лотын дундаж, нэг түүврийн шийдвэрийн санамсаргүй байдлыг лотын симуляцаар харуулах; үйлдвэрлэгч/хэрэглэгчийн эрсдэлийн зорилтыг хангах төлөвлөгөө зохиох.",
    kit: ["Лотын түүвэрлэлтийн хуудас ба санамсаргүй тооны хүснэгт", "Ариутгасан түүврийн уут, хутга, халбага", "Стомахер (гомогенизатор), шингэлэгч уусмал", "ICMSF-ийн «Microorganisms in Foods 7» хүснэгт", "Лабораторийн тайлангийн маягт"],
    theory: "<p><b>2 ангилал:</b> n нэгжийн m-ээс дээш нь ≤ c бол хүлээн авна: Pa = Σ<sub>i≤c</sub> C(n,i)·(1−p₁)ⁱ·p₁ⁿ⁻ⁱ. <b>3 ангилал:</b> M-ээс дээш нэг ч байхгүй, m–M мужид ≤ c: Pa = Σ<sub>i≤c</sub> C(n,i)·p₂ⁱ·p₁ⁿ⁻ⁱ, p₁ = P(x ≤ m), p₂ = P(m < x ≤ M).</p>" +
      "<p><b>Лотын загвар</b> (ICMSF): нэгж бүрийн lg КОЕ/г ~ N(μ, σ), σ ≈ 0.8 нь ердийн. p₁ = Φ((lg m − μ)/σ).</p>" +
      "<p><b>OC муруй:</b> Pa(μ). Pa = 0.95 үеийн μ — үйлдвэрлэгчийн чанарын түвшин, Pa = 0.05 — «95 %-ийн магадлалтай татгалзах лотын дундаж». n өсөхөд муруй эгц болж ялгах чадвар сайжирна; c өсөхөд баруун тийш шилжинэ (зөөлөрнө).</p>" +
      "<p><b>Эрсдэл:</b> α — сайн лотыг татгалзах (үйлдвэрлэгчийн), β — муу лотыг хүлээн авах (хэрэглэгчийн). Микробиологийн шалгуур нь хүнсний аюулгүй байдлыг <i>баталгаажуулдаггүй</i> — зөвхөн GHP/HACCP-ийн баталгаажуулалтын хэрэгсэл (CXG 21-1997).</p>" +
      "<p>Энэ лаб нь түүвэрлэлтийн статистикийг судална; тоолох арга (ISO 4833-1 г.м.) нь тусдаа микробиологийн лабд.</p>",
    safety: "Түүвэрлэлтийг асептик нөхцөлд: ариутгасан багаж, бээлий, түүврийн уутыг шууд битүүмжилж шошголно. Хөргөлттэй хүнсийг 0–4 °C-д, 24 цагийн дотор лабд хүргэнэ. Ажлын дараа гар, гадаргууг ариутгана.",
    steps: ["Бүтээгдэхүүн/заагч бичил биетний урьдчилсан шалгуурыг сонгох", "Лотоос n нэгжийг санамсаргүй түүвэрлэж шийдвэр гаргах", "OC муруй ба μ₉₅, μ₀₅-ийг унших", "200 лотоор симуляцлаж давтамжийг Pa-тай тулгах", "Эрсдэлийн зорилт (α ≤ 5 %, β ≤ 10 %) хангах төлөвлөгөө зохиох"],
    params: [
      { k: "pre", n: "Шалгуур (урьдчилсан)", opts: Object.entries(PRE).map(([k, v]) => [k, v[0]]), v: "apc" },
      { k: "cls", n: "Төлөвлөгөөний ангилал", opts: [["3", "3 ангилал (m, M)"], ["2", "2 ангилал (m)"]], v: "3" },
      { k: "n", n: "Түүврийн тоо n", min: 1, max: 30, step: 1, v: 5 }, { k: "c", n: "Зөвшөөрөх тоо c", min: 0, max: 10, step: 1, v: 2 },
      { k: "lm", n: "lg m", u: "lg КОЕ/г", min: 0, max: 7, step: 0.1, v: 5 }, { k: "lM", n: "lg M", u: "lg КОЕ/г", min: 0, max: 8, step: 0.1, v: 6 },
      { k: "mu", n: "Лотын бодит дундаж lg μ", u: "lg КОЕ/г", min: 0, max: 8, step: 0.1, v: 4 }, { k: "sd", n: "Лот доторх σ", min: 0.2, max: 1.5, step: 0.05, v: 0.8 },
      { k: "view", n: "График", opts: [["oc", "OC муруй"], ["dist", "Лотын тархалт ба түүвэр"]], v: "oc" },
    ],
    actions: [{ k: "samp", n: "Лотоос түүвэр авах", pri: true, icon: "play" }, { k: "sim", n: "200 лот симуляцлах", icon: "repeat" }, { k: "check", n: "Эрсдэлийн зорилт шалгах", icon: "check" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "Лотын дундаж lg μ", y: "Pa", series: [{ n: "OC", c: "#2563eb" }] },
    cols: ["Үйлдэл", "Ангилал", "n", "c", "m–M (эсвэл > m)", "> M", "Шийдвэр", "Pa, %"],
    view: { pos: [0.4, 7.4, 12.4], target: [0.4, 1.0, 0.2] },
    reset() { seed = newSeed(); nsamp = 0; last = null; sim = null; emp = []; score = null; job = null; tintAll(X, cartons, NC, "#d6b98c"); for (let i = 0; i < NB; i++) hide(bags, i); bags.instanceMatrix.needsUpdate = true; X.clearRows(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "pre") { applyPre(); X.step(0); } if (k !== "view" && k !== "mu") emp = []; setChart(); dirty = true; },
    onAction(k) {
      if (k === "samp") sample();
      else if (k === "sim") { if (sim || job) return; sim = { N: 200, k: 0, acc: 0, r: rng(seed ^ Math.imul(++nsamp, 0x27d4eb2f)) }; X.step(3); }
      else if (k === "check") planCheck();
      else if (k === "new") { seed = newSeed(); emp = []; }
      setChart(); dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job && last) { job.t += dt; const per = 0.18, k = Math.min(last.idx.length, Math.floor(job.t / per));
        while (job.k < k) { const i = job.k, ci = last.idx[i], p = cpos[ci], v = last.x[i], c = v > lM() && cls() === 3 ? C_BAD : v > lm() ? (cls() === 2 ? C_BAD : C_MID) : C_OK;
          cartons.setColorAt(ci, X.col(c)); bags.setColorAt(i, X.col(c)); put(bags, i, 0.8 + (i % 15) * 0.26, 1.14, 1.0 + Math.floor(i / 15) * 0.5); void p; job.k++; }
        cartons.instanceColor.needsUpdate = true; if (bags.instanceColor) bags.instanceColor.needsUpdate = true; bags.instanceMatrix.needsUpdate = true;
        if (job.k >= last.idx.length) { job = null; setChart(); dirty = true; } }
      if (sim) { const n = nn(), c = cc(), k3 = cls() === 3;
        for (let j = 0; j < 8 && sim.k < sim.N; j++, sim.k++) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = mu() + sd() * sim.r.g(); if (v > lm() && (!k3 || v <= lM())) a++; else if (k3 && v > lM()) b++; } if (b === 0 && a <= c) sim.acc++; }
        dirty = true;
        if (sim.k >= sim.N) { const f = sim.acc / sim.N, se = Math.sqrt(f * (1 - f) / sim.N); emp.push([mu(), f]); if (emp.length > 40) emp.shift();
          X.row([`Симуляц ${sim.N} лот`, `${cls()}-анг.`, n, c, "—", "—", `${sim.acc} хүлээн авсан`, nf(f * 100, 1)]);
          X.result(`<b>${sim.N} лотын симуляц</b> (lg μ = ${nf(mu(), 2)}): хүлээн авсан давтамж <b>${nf(f * 100, 1)} %</b> ± ${nf(1.96 * se * 100, 1)} % (95 %), онолын Pa = ${nf(Pa(mu()) * 100, 1)} %. Лотын μ-г өөрчилж дахин симуляцлан OC муруйн цэгүүдийг нэм.`);
          sim = null; setChart(); } }
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() { return [["Pa (онол)", nf(Pa(mu()) * 100, 1), "%"], ["μ₉₅ / μ₀₅", `${nf(muAt(0.95), 2)} / ${nf(muAt(0.05), 2)}`, "lg КОЕ/г"], ["Түүврийн тоо", nsamp], ["Оноо", score == null ? "—" : score]]; },
    busy: () => !!(job || sim),
    snap: () => ({ seed, nsamp, emp: emp.slice(-40), score, last: last ? { x: last.x.slice(0, 30), idx: last.idx.slice(0, 30) } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = sseed(s.seed, seed); nsamp = iclamp(s.nsamp, 1e6); score = s.score == null ? null : num(s.score, 0, 100, 0);
      emp = Array.isArray(s.emp) ? s.emp.slice(-40).filter((p) => Array.isArray(p)).map((p) => [num(p[0], -5, 12, 0), num(p[1], 0, 1, 0)]) : [];
      if (s.last && typeof s.last === "object" && Array.isArray(s.last.x) && Array.isArray(s.last.idx)) {
        const x = s.last.x.slice(0, 30).map((v) => num(v, -5, 12, 0)), idx = s.last.idx.slice(0, x.length).map((v) => iclamp(v, NC));
        if (idx.length === x.length && (!last || last.x.join() !== x.join())) { const nm = x.filter((v) => v > lm() && (cls() === 2 || v <= lM())).length, nM = cls() === 3 ? x.filter((v) => v > lM()).length : 0;
          last = { x, idx, nm, nM, acc: cls() === 3 ? nM === 0 && nm <= cc() : nm <= cc() }; tintAll(X, cartons, NC, "#d6b98c"); for (let i = 0; i < NB; i++) hide(bags, i); job = { t: 0, k: 0 }; } }
      setChart(); dirty = true;
    },
    dispose() { disp(cm, bm, cartons.geometry, bags.geometry); },
  };
};

/* ======================= metal — GF-AAS / CVAAS: хүнд металл, LOD, нөхөн гаргалт ======================= */
M.metal = (X) => {
  const P = X.p;
  // [нэр, {элемент: бодит мг/кг}, хуурай бодис, матрицын нөлөө]
  const SMP = { fish: ["Загасны мах (ширхэглэсэн)", { Pb: 0.085, Cd: 0.021, Hg: 0.38 }, 0.22, 1.0], rice: ["Цагаан будаа (нунтагласан)", { Pb: 0.042, Cd: 0.168, Hg: 0.004 }, 0.88, 0.75],
    choc: ["Шоколад (какао 70 %)", { Pb: 0.112, Cd: 0.41, Hg: 0.006 }, 0.98, 1.6], juice: ["Жимсний шүүс", { Pb: 0.031, Cd: 0.009, Hg: 0.002 }, 0.12, 0.45] };
  // [нэр, долгион нм, хар. масс пг, ML — ЕХ 2023/915 сургалтын утга мг/кг (дээжээр), стандартууд мкг/л]
  const EL = { Pb: ["Pb", 283.3, 15, { fish: 0.30, rice: 0.15, choc: 0.80, juice: 0.05 }, [0, 5, 10, 20, 40, 60], 600, 1.0],
    Cd: ["Cd", 228.8, 0.9, { fish: 0.05, rice: 0.15, choc: 0.80, juice: 0.02 }, [0, 0.5, 1, 2, 4, 6], 300, 0.35],
    Hg: ["Hg", 253.7, 0, { fish: 0.50, rice: 0.02, choc: 0.10, juice: 0.01 }, [0, 0.5, 1, 2, 5, 10], 0, 0.6] };
  const MOD = { none: ["Модификаторгүй", 0], pd: ["Pd(NO₃)₂ + Mg(NO₃)₂", 1], nh: ["NH₄H₂PO₄ + Mg(NO₃)₂", 2] };
  const BG = { zee: ["Зееманы (сэрээлт)", 0.02], d2: ["Дейтерийн лампан", 0.12], off: ["Фоны засваргүй", 1] };
  // пиролизийн алдагдлын босго, °C: [модификаторгүй, Pd, NH₄H₂PO₄]
  const TLOSS = { Pb: [600, 1100, 950], Cd: [350, 850, 700] }, TATOM = { Pb: 1800, Cd: 1500 };
  const el = () => EL[pickKey(EL, P.el, "Pb")], sm = () => SMP[pickKey(SMP, P.smp, "fish")], md = () => MOD[pickKey(MOD, P.mod, "pd")], bg = () => BG[pickKey(BG, P.bg, "zee")];
  const isHg = () => pickKey(EL, P.el, "Pb") === "Hg";
  const MASS = 0.5, VOL = 25;                                       // дээж, г ба задлалын эзлэхүүн, мл
  let seed = 1, tru = 0, dig = false, pyro = null, cal = null, res = null, spike = null, crm = null, job = null, blk = [], dirty = true, msg = "";
  const g10 = gate(8);

  function genLot() { const r = rng(seed), k = pickKey(EL, P.el, "Pb"); tru = sm()[1][k] * (1 + 0.12 * r.g()); if (r() < 0.3) tru *= 1.9 + 0.5 * r(); tru = Math.max(0.0005, tru); }
  const loss = (Tp) => { const k = pickKey(EL, P.el, "Pb"); if (isHg()) return 1; const t0 = TLOSS[k][md()[1]]; return Tp <= t0 ? 1 : clamp(1 - (Tp - t0) / 420, 0, 1); };
  const bgSig = (Tp) => { const m = sm()[3] * bg()[1]; return isHg() ? 0.004 * m : m * clamp(1.4 - (Tp - 300) / 700, 0.05, 1.4) * 0.35; };
  const atomEff = (Ta) => isHg() ? 1 : clamp((Ta - TATOM[pickKey(EL, P.el, "Pb")] + 350) / 350, 0, 1) * (Ta > TATOM[pickKey(EL, P.el, "Pb")] + 500 ? 0.96 : 1);
  // интегралчилсан шингээлт: A = 0.0044·m(пг)/m₀ · алдагдал · атомжилт + фон; Hg — хүйтэн уурын, өөр мэдрэг чанар
  function absOf(cUg, r, Tp, Ta) {
    const inj = 20, mpg = cUg * inj / 1000 * 1000;                  // мкг/л × 20 мкл → пг
    let A = isHg() ? cUg * 0.085 : 0.0044 * mpg / el()[2] * loss(Tp) * atomEff(Ta);
    A += bgSig(Tp) * (isHg() ? 0.2 : 1) * (0.9 + 0.2 * r());
    return Math.max(0, A + (0.0025 + 0.012 * A) * r.g());
  }
  function pyroScan() {
    if (isHg()) { X.note("Хүйтэн уурын AAS-д графитын зуух ашиглахгүй — Pb эсвэл Cd сонго", true); return; }
    const r = rng(seed ^ 0x1f), c = 20, A = [], B = [];
    for (let Tp = 300; Tp <= 1500; Tp += 100) { A.push([Tp, absOf(c, r, Tp, +P.Ta) - bgSig(Tp)]); B.push([Tp, bgSig(Tp)]); }
    const best = A.filter((p) => p[1] > 0.92 * A[0][1]).map((p) => p[0]); pyro = { A, B, Topt: best.length ? best[best.length - 1] : 300 };
    X.step(1); X.row(["Пиролизийн муруй", el()[0], md()[0], `оптимум ${pyro.Topt} °C`, "—", "—", "—"]);
    X.result(`<b>Пиролизийн муруй (${el()[0]}, ${md()[0]}):</b> аналит ${pyro.Topt} °C хүртэл тогтвортой, түүнээс дээш алдагдана. Матрицын фон пиролизийн T өсөхөд буурна — <b>T<sub>пир</sub> = ${pyro.Topt} °C</b>-д тавих нь фоныг хамгийн ихээр зайлуулж, аналитыг хадгална. Модификатор нь аналитыг термин тогтворжуулж илүү өндөр T-д ажиллах боломж өгнө.`);
    setChart(); dirty = true;
  }
  function calib() {
    const r = rng(seed ^ 0x2d), std = el()[4], pts = [], bl = [];
    for (const c of std) pts.push([c, absOf(c, r, +P.Tp, +P.Ta)]);
    for (let i = 0; i < 10; i++) bl.push(absOf(0, r, +P.Tp, +P.Ta));
    const f = ols(pts); blk = bl; cal = { pts, f, sb: Math.max(1e-5, sdev(bl)), lod: 0, loq: 0 };
    cal.lod = 3 * cal.sb / Math.max(1e-6, f.a); cal.loq = 10 * cal.sb / Math.max(1e-6, f.a);
    X.step(2); X.row(["Шалгалтын муруй", el()[0], `a = ${nf(f.a, 4)}`, `R² = ${nf(f.r2, 5)}`, `LOD ${nf(cal.lod, 3)} мкг/л`, `LOQ ${nf(cal.loq, 3)} мкг/л`, f.r2 > 0.995 ? "тохирно" : "шугаман биш"]);
    X.result(`<b>Шалгалтын муруй:</b> A = ${nf(f.a, 4)}·C ${f.b < 0 ? "−" : "+"} ${nf(Math.abs(f.b), 4)}, R² = ${nf(f.r2, 5)}, s<sub>y/x</sub> = ${nf(f.syx, 4)}. Хоосон дээжийн 10 уншилтын SD = ${nf(cal.sb, 5)} → <b>LOD = 3s/a = ${nf(cal.lod, 3)} мкг/л</b>, LOQ = 10s/a = ${nf(cal.loq, 3)} мкг/л. Дээжинд шилжүүлбэл LOD = ${nf(cal.lod * VOL / MASS / 1000, 4)} мг/кг. ${f.r2 > 0.995 ? "Шугаман байдал хангалттай (R² > 0.995)." : "R² бага — стандартуудыг дахин бэлтгэ."}`);
    setChart(); dirty = true;
  }
  function run(kind) {
    if (!dig) { X.note("Эхлээд дээжийг задлаарай (микро долгионы задлал)", true); return; }
    if (!cal) { X.note("Шалгалтын муруй байхгүй", true); return; }
    job = { kind, t: 0, dur: isHg() ? 3.2 : 4.0 };
  }
  function finish(kind) {
    const r = rng(seed ^ Math.imul(kind === "spike" ? 97 : kind === "crm" ? 131 : 53, 0x9e3779b1) ^ (+P.Tp | 0));
    const cSol = (mg) => mg * MASS / VOL * 1000;                     // мг/кг → мкг/л
    const add = kind === "spike" ? el()[4][3] : 0, crmT = kind === "crm" ? el()[1] === 283.3 ? 0 : 0 : 0; void crmT;
    const cTrue = kind === "crm" ? cSol(el()[3][pickKey(SMP, P.smp, "fish")] * 0.6) : cSol(tru) + add;
    const n = iclamp(num(P.rep, 2, 6, 3), 7) || 3, A = [], C = [];
    for (let i = 0; i < n; i++) { const a = absOf(cTrue, r, +P.Tp, +P.Ta); A.push(a); C.push((a - cal.f.b) / cal.f.a); }
    const m = mean(C), s = sdev(C), rsd = s / Math.max(1e-9, m) * 100, cmg = m * VOL / MASS / 1000;
    const row = (lbl, v, u) => X.row([lbl, el()[0], nf(m, 3) + " мкг/л", nf(cmg, 4) + " мг/кг", `RSD ${nf(rsd, 1)} %`, v, u]);
    if (kind === "spike") { const base = res ? res.c : cSol(tru), rec = (m - base) / add * 100; spike = { rec, add };
      row("Нэмэлтийн сорил", `${nf(rec, 1)} %`, rec >= 80 && rec <= 110 ? "хүлээн авна" : "гадуур");
      X.result(`<b>Нэмэлт (spike) ${nf(add, 2)} мкг/л:</b> нэмэлттэй дээж ${nf(m, 3)} мкг/л, суурь ${nf(base, 3)} мкг/л → <b>нөхөн гаргалт ${nf(rec, 1)} %</b>. ЕХ 333/2007-д Pb, Cd, Hg-д 80–120 % (≥ 0.1 мг/кг) шаардана. ${rec < 80 ? "Бага — матрицын дарангуйлал эсвэл задлал бүрэн бус." : rec > 110 ? "Их — бохирдол эсвэл фоны засвар дутуу." : "Хүлээн авна."}`); }
    else if (kind === "crm") { const ref = el()[3][pickKey(SMP, P.smp, "fish")] * 0.6, z = (cmg - ref) / Math.max(1e-9, 0.1 * ref); crm = { cmg, ref, z };
      row("Лавлагаа материал", `z = ${nf(z, 2)}`, Math.abs(z) <= 2 ? "хангалттай" : "шалгах");
      X.result(`<b>Баталгаажсан лавлагаа материал (CRM):</b> хэмжсэн ${nf(cmg, 4)} мг/кг, гэрчилгээний ${nf(ref, 4)} ± ${nf(0.1 * ref, 4)} мг/кг → <b>z = ${nf(z, 2)}</b>. |z| ≤ 2 — хангалттай, 2 < |z| < 3 — эргэлзээтэй, ≥ 3 — хангалтгүй (ISO 13528).`); }
    else { res = { c: m, cmg, rsd, s }; X.step(3);
      const ML = el()[3][pickKey(SMP, P.smp, "fish")], U = 2 * Math.sqrt((cal.lod * VOL / MASS / 1000 / 2) ** 2 + (0.2 * cmg) ** 2) / 2;
      const lodMg = cal.lod * VOL / MASS / 1000, loqMg = cal.loq * VOL / MASS / 1000;
      const st = cmg < lodMg ? "LOD-оос бага" : cmg < loqMg ? "LOQ-оос бага" : cmg - U > ML ? "хэтэрсэн" : cmg + U < ML ? "хангана" : "хязгаарын ойролцоо";
      row("Дээж", `${nf(cmg, 4)} ± ${nf(U, 4)}`, st);
      X.result(`<b>Дээжийн үр дүн (n = ${n}):</b> ${nf(m, 3)} ± ${nf(s, 3)} мкг/л (RSD ${nf(rsd, 1)} %) → <b>${nf(cmg, 4)} мг/кг</b> (0.5 г → 25 мл). U = ${nf(U, 4)} мг/кг (ЕХ 333/2007: U<sub>f</sub> = √[(LOD/2)² + (0.2C)²], k = 2). Дээд хэмжээ ML = ${nf(ML, 3)} мг/кг (${sm()[0]}, ${el()[0]}, сургалтын утга). <b>${st === "хэтэрсэн" ? "ML-ээс хэтэрсэн — татгалзана" : st === "хангана" ? "ML-д нийцнэ" : st === "хязгаарын ойролцоо" ? "ML ± U дотор — давтан шинжилнэ" : "Тоологдохоос бага: &lt; " + nf(st === "LOD-оос бага" ? lodMg : loqMg, 4) + " мг/кг"}</b>. ${bg()[1] > 0.1 ? "Фоны засвар сул — үр дүн өндөр гарч болзошгүй." : ""}`);
      msg = st; }
    setChart(); dirty = true;
  }
  function setChart() {
    if (P.cv === "pyro" && pyro) { lc(X, { x: "Пиролизийн температур, °C", y: "Интегралчилсан шингээлт A·с", series: [{ n: "Аналит", c: "#2563eb" }, { n: "Фон (матриц)", c: "#dc2626" }], lines: [{ x: +P.Tp, n: "сонгосон", c: "#16a34a" }] }); X.plotSet(0, pyro.A); X.plotSet(1, pyro.B); return; }
    if (cal) { lc(X, { x: "Концентраци, мкг/л", y: "Интегралчилсан шингээлт A·с", type: "scatter", fit: true, series: [{ n: "Стандарт", c: "#2563eb" }, { n: "Дээж", c: "#e11d48" }] });
      X.plotSet(0, cal.pts); if (res) X.plotSet(1, [[res.c, cal.f.a * res.c + cal.f.b]]); return; }
    lc(X, { x: "Концентраци, мкг/л", y: "A·с", series: [{ n: "Стандарт", c: "#2563eb" }] });
  }

  /* ---- 3D ---- */
  const mw = X.device({ w: 2.0, h: 1.5, d: 1.4, color: "#e5e7eb", label: "Микро долгионы задлагч", screen: { w: 1.1, h: 0.4, y: 1.05, px: 300 } }); X.add(mw.g, -4.4, 0, 0.2);
  const door = X.rbox(0.9, 0.9, 0.06, 0.04, "#334155", { op: 0.5 }); X.add(door, -4.4, 0.18, 0.92);
  const vesM = own(X, "#f8fafc", { r: 0.3, op: 0.85 }), ves = imesh(X, new T.CylinderGeometry(0.11, 0.11, 0.42, 14), vesM, 8);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; put(ves, i, -4.4 + Math.cos(a) * 0.45, 0.42, 0.2 + Math.sin(a) * 0.45); } ves.instanceMatrix.needsUpdate = true;
  const aas = X.device({ w: 3.0, h: 1.7, d: 1.6, color: "#eef2f7", label: "Атом шингээлтийн спектрометр", screen: { w: 1.4, h: 0.5, y: 1.2, px: 400 } }); X.add(aas.g, 0.4, 0, -0.4);
  const fm = own(X, "#1f2937", { e: "#ff5722", ei: 0 }), furn = X.cyl(0.14, 0.14, 0.62, fm, { seg: 18 }); furn.rotation.z = Math.PI / 2; X.add(furn, 0.1, 0.72, 0.52);
  const lampM = own(X, "#0f172a", { e: "#a855f7", ei: 0.25 }); const lamp = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.5, 16), lampM); lamp.rotation.z = Math.PI / 2; X.add(lamp, -0.95, 0.72, 0.52);
  const beamM = new T.MeshBasicMaterial({ color: X.col("#fca5a5"), transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const beam = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 2.1, 8), beamM); beam.rotation.z = Math.PI / 2; X.add(beam, 0.1, 0.72, 0.52);
  const arm = X.box(0.9, 0.06, 0.07, "#475569"); X.add(arm, 0.95, 1.2, 0.95); const tip = X.cyl(0.02, 0.035, 0.26, "#e2e8f0"); X.add(tip, 0.55, 0.95, 0.95); tip.rotation.x = Math.PI;
  const cup = X.cyl(0.08, 0.08, 0.16, "#cbd5e1", { op: 0.6 }); X.add(cup, 1.6, 0.52, 0.95);
  const turn = X.cyl(0.55, 0.58, 0.1, "#94a3b8", { m: 0.4 }); X.add(turn, 1.9, 0.42, 0.95);
  const vialM = own(X, "#bae6fd", { op: 0.8 }), vials = imesh(X, new T.CylinderGeometry(0.055, 0.055, 0.2, 10), vialM, 12);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; put(vials, i, 1.9 + Math.cos(a) * 0.42, 0.62, 0.95 + Math.sin(a) * 0.42); } vials.instanceMatrix.needsUpdate = true;
  const cv = X.vessel("tube", { r: 0.1, h: 1.0, level: 0.4, color: "#fef9c3" }); X.add(cv.g, 3.6, 0.4, 0.7);
  X.add(X.box(0.6, 0.4, 0.6, "#334155"), 3.6, 0, 0.7); X.label("Хүйтэн уурын систем (Hg)", [3.6, 2.0, 0.7]);
  const pnl = panel(X, 4.6, 2.3, 1.4); X.add(pnl.g, -1.0, 0, -2.6);
  X.label("Автотүүвэрлэгч", [1.9, 1.4, 0.95]);

  function drawPanel() {
    const ML = el()[3][pickKey(SMP, P.smp, "fish")];
    const rows = [["Дээж / аналит", `${sm()[0].split(" ")[0]} · ${el()[0]} ${el()[1]} нм`], ["Задлал", dig ? "HNO₃ + H₂O₂, 190 °C — дууссан" : "хийгээгүй", dig ? "#4ade80" : "#fbbf24"],
      ["Хөтөлбөр", isHg() ? "Хүйтэн уур, SnCl₂" : `T пир ${+P.Tp} / атом ${+P.Ta} °C`], ["Модификатор / фон", `${md()[0].split(" ")[0]} · ${bg()[0].split(" ")[0]}`],
      ["Шалгалтын муруй", cal ? `a = ${nf(cal.f.a, 4)}, R² = ${nf(cal.f.r2, 4)}` : "хийгээгүй", cal ? "#e2e8f0" : "#fbbf24"],
      ["LOD / LOQ (дээжээр)", cal ? `${nf(cal.lod * VOL / MASS / 1000, 4)} / ${nf(cal.loq * VOL / MASS / 1000, 4)} мг/кг` : "—"],
      ["Үр дүн", res ? `${nf(res.cmg, 4)} мг/кг (RSD ${nf(res.rsd, 1)} %)` : "—", res ? (res.cmg > ML ? "#f87171" : "#4ade80") : "#64748b"],
      ["ML (ЕХ 2023/915, сургалтын)", nf(ML, 3) + " мг/кг"], ["Нөхөн гаргалт / CRM z", `${spike ? nf(spike.rec, 1) + " %" : "—"} · ${crm ? nf(crm.z, 2) : "—"}`]];
    board(pnl.scr, { t: "ХҮНД МЕТАЛЛЫН ШИНЖИЛГЭЭ", s: isHg() ? "CV-AAS" : "GF-AAS", rows, kw: 0.5,
      msg: job ? (job.kind === "spike" ? "Нэмэлттэй дээж" : job.kind === "crm" ? "CRM" : "Дээж") + " хэмжиж байна…" : msg ? `Дүгнэлт: ${msg}` : "Задлал → муруй → дээж → нөхөн гаргалт", mc: job ? "#38bdf8" : msg === "хэтэрсэн" ? "#f87171" : msg ? "#4ade80" : "#93c5fd" });
    aas.scr.set(res ? [`${nf(res.cmg, 4)} мг/кг`, el()[0]] : [el()[0], el()[1] + " нм"]);
    mw.scr.set(dig ? ["190 °C", "дууссан"] : ["HNO₃ 7 мл", "бэлэн"]);
  }

  return {
    title: "Хүнсний хүнд металл: GF-AAS ба хүйтэн уурын AAS — шалгалтын муруй, LOD/LOQ, нөхөн гаргалт",
    goal: "Хүнсний дээжийг микро долгионы хаалттай задлалаар бэлтгэж, Pb ба Cd-г графит зуухт (GF-AAS), Hg-г хүйтэн уурын аргаар тодорхойлох: <b>пиролизийн муруй</b>-гаар температур ба модификаторыг сонгох, фоны засварын нөлөөг харах, <b>шалгалтын муруй</b>, <b>LOD/LOQ (3s, 10s)</b>, <b>нөхөн гаргалт</b> ба CRM-ээр аргыг баталгаажуулж, үр дүнг U-тай хамт дээд хэмжээтэй тулгах.",
    kit: ["Микро долгионы задлагч, PTFE сав (HNO₃ 65 % + H₂O₂)", "GF-AAS: поперечно халаалттай графит зуух, автотүүвэрлэгч", "Зееманы ба дейтерийн фоны засвар", "Хөндий катодын лампууд (Pb 283.3, Cd 228.8, Hg 253.7 нм)", "Модификатор: Pd(NO₃)₂+Mg(NO₃)₂, NH₄H₂PO₄", "Хүйтэн уурын систем, SnCl₂ 2 %", "Стандарт уусмал 1000 мг/л, CRM (загасны мах)"],
    theory: "<p><b>Шингээлт:</b> A = ε·b·c (Бугер–Ламберт–Бээр). Графит зуухт интегралчилсан шингээлт A<sub>инт</sub> = 0.0044·m/m₀, m₀ — характер масс (0.0044 A·с өгөх масс, пг).</p>" +
      "<p><b>Температурын хөтөлбөр:</b> хатаах (110–130 °C) → пиролиз (матрицыг зайлуулах) → атомжуулалт → цэвэрлэх. <b>Пиролизийн муруй</b> — аналитын алдагдал эхлэх T-ийг тогтооно; модификатор аналитыг дулаанд тогтворжуулж (Pd: Pb-г ~1100 °C хүртэл) матрицыг илүү бүрэн зайлуулах боломж өгнө.</p>" +
      "<p><b>Фоны засвар:</b> Зееманы (соронзон талбарт шугам сэрээгдэх) нь бүтэцтэй фоныг D₂-оос сайн засна; засваргүй үед матрицын сарнил эерэг алдаа өгнө.</p>" +
      "<p><b>Hg:</b> хүйтэн уурын AAS — Hg²⁺-ийг SnCl₂-оор Hg⁰ болгож, хийн урсгалаар 253.7 нм-ийн кюветэд (амальгам баяжуулалттай эсвэл шууд).</p>" +
      "<p><b>Илрүүлэх хязгаар:</b> LOD = 3s<sub>хоосон</sub>/a, LOQ = 10s<sub>хоосон</sub>/a (IUPAC); дээжид шилжүүлэхдээ V/m-ээр үржүүлнэ.</p>" +
      "<p><b>Тохирлын шалгуур</b> (ЕХ 333/2007): U<sub>f</sub> = √[(LOD/2)² + (α·C)²], α = 0.2; үр дүн > ML + U бол тохирохгүй. Нөхөн гаргалт 80–120 %, CRM-ийн |z| ≤ 2. Дээд хэмжээ — ЕХ 2023/915-д суурилсан сургалтын утга.</p>",
    safety: "Төвлөрсөн HNO₃ ба H₂O₂-той зөвхөн сорох шүүгээнд, хүчилд тэсвэртэй бээлий, нүдний хамгаалалттай ажиллана. Задлалын савыг зөвхөн хөргөсний дараа нээнэ (даралт). Графит зуух 2500 °C — халуун эд ангид бүү хүр, аргон хангалттай эсэхийг шалга. Hg-ийн уур хортой: хаягдлыг тусад нь, KMnO₄-ийн урхитай. Хөндий катодын лампны УФ-д нүд хамгаална.",
    steps: ["Дээжийг микро долгионы задлалаар бэлтгэх (0.5 г → 25 мл)", "Пиролизийн муруйгаар T ба модификаторыг сонгох", "Стандартуудаар шалгалтын муруй, LOD/LOQ тогтоох", "Дээжийг n давталтаар хэмжих", "Нэмэлтийн сорил ба CRM-ээр аргыг баталгаажуулах", "U-тай хамт ML-тэй тулган дүгнэх"],
    params: [
      { k: "smp", n: "Дээж", opts: Object.entries(SMP).map(([k, v]) => [k, v[0]]), v: "fish" },
      { k: "el", n: "Аналит", opts: Object.entries(EL).map(([k, v]) => [k, `${v[0]} (${v[1]} нм)`]), v: "Pb" },
      { k: "Tp", n: "Пиролизийн температур", u: "°C", min: 300, max: 1500, step: 50, v: 800 },
      { k: "Ta", n: "Атомжуулалтын температур", u: "°C", min: 1200, max: 2500, step: 50, v: 2000 },
      { k: "mod", n: "Матрицын модификатор", opts: Object.entries(MOD).map(([k, v]) => [k, v[0]]), v: "pd" },
      { k: "bg", n: "Фоны засвар", opts: Object.entries(BG).map(([k, v]) => [k, v[0]]), v: "zee" },
      { k: "rep", n: "Давталтын тоо", min: 2, max: 6, step: 1, v: 3 },
      { k: "cv", n: "График", opts: [["cal", "Шалгалтын муруй"], ["pyro", "Пиролизийн муруй"]], v: "cal" },
    ],
    actions: [{ k: "dig", n: "Микро долгионы задлал", pri: true, icon: "fire" }, { k: "pyro", n: "Пиролизийн муруй (300–1500 °C)", icon: "chart" },
      { k: "cal", n: "Шалгалтын муруй + LOD", icon: "rec" }, { k: "samp", n: "Дээж хэмжих", icon: "play" },
      { k: "spike", n: "Нэмэлтийн сорил (recovery)", icon: "plus" }, { k: "crm", n: "CRM шалгах", icon: "check" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Концентраци, мкг/л", y: "A·с", type: "scatter", series: [{ n: "Стандарт", c: "#2563eb" }] },
    cols: ["Алхам", "Аналит", "Уншилт", "Үр дүн", "Нарийвчлал", "Шалгуур", "Дүгнэлт"],
    view: { pos: [0.2, 6.6, 10.4], target: [-0.2, 1.1, 0.2] },
    reset() { seed = newSeed(); genLot(); dig = false; pyro = null; cal = null; res = null; spike = null; crm = null; job = null; blk = []; msg = ""; fm.emissiveIntensity = 0; beamM.opacity = 0; X.clearRows(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "smp" || k === "el") { genLot(); res = null; spike = null; crm = null; cal = null; pyro = null; msg = ""; X.result(null); } setChart(); dirty = true; },
    onAction(k) {
      if (k === "dig") { if (job) return; dig = true; X.step(0); X.note("Задлал: 190 °C, 20 мин — дууслаа"); X.result(`<b>Микро долгионы задлал:</b> ${nf(MASS, 2)} г дээж + 7 мл HNO₃ + 1 мл H₂O₂, 190 °C, 20 мин → ${VOL} мл болгож шингэлэв. Задлалын хүчин зүйл V/m = ${nf(VOL / MASS, 0)} — уусмал дахь концентрацийг энэ коэффициентээр дээжийн мг/кг болгоно.`); }
      else if (k === "pyro") pyroScan();
      else if (k === "cal") calib();
      else if (k === "samp") run("samp");
      else if (k === "spike") { if (!res) { X.note("Эхлээд дээжийг хэмжинэ үү", true); return; } run("spike"); }
      else if (k === "crm") run("crm");
      else if (k === "new") { seed = newSeed(); genLot(); res = null; spike = null; crm = null; msg = ""; X.result(null); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) { job.t += dt; const u = clamp(job.t / job.dur, 0, 1);
        arm.position.x = 0.95 - 0.5 * Math.sin(Math.PI * Math.min(1, u * 3)); tip.position.x = 0.55 - 0.5 * Math.sin(Math.PI * Math.min(1, u * 3));
        turn.rotation.y += dt * 1.2; vials.rotation.y = turn.rotation.y;
        fm.emissiveIntensity = isHg() ? 0 : u > 0.45 ? clamp((u - 0.45) * 8, 0, 3) * (u > 0.75 ? clamp((1 - u) * 4, 0, 1) : 1) : 0;
        beamM.opacity = 0.25 + 0.35 * Math.abs(Math.sin(job.t * 6));
        cv.setLevel(isHg() ? 0.4 + 0.25 * Math.sin(job.t * 4) : 0.4);
        if (job.t >= job.dur) { const kk = job.kind; job = null; fm.emissiveIntensity = 0; beamM.opacity = 0; finish(kk); } }
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const r = [["Аналит", `${el()[0]} ${el()[1]} нм`], ["Задлал", dig ? "дууссан" : "хийгээгүй"]];
      if (cal) r.push(["Налалт a", nf(cal.f.a, 4)], ["LOD (дээжээр)", nf(cal.lod * VOL / MASS / 1000, 4), "мг/кг"]);
      if (res) r.push(["Үр дүн", nf(res.cmg, 4), "мг/кг"], ["RSD", nf(res.rsd, 1), "%"]);
      if (spike) r.push(["Нөхөн гаргалт", nf(spike.rec, 1), "%"]); if (crm) r.push(["CRM z", nf(crm.z, 2)]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, dig, cal: cal ? { a: cal.f.a, b: cal.f.b, r2: cal.f.r2, sb: cal.sb, lod: cal.lod, loq: cal.loq, pts: cal.pts } : null, res, spike, crm, msg }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = sseed(s.seed, seed); if (ns !== seed) { seed = ns; genLot(); }
      dig = !!s.dig; msg = typeof s.msg === "string" ? s.msg.slice(0, 40) : "";
      cal = s.cal && typeof s.cal === "object" && Number.isFinite(+s.cal.a) ? { f: { a: num(s.cal.a, -1e4, 1e4, 1), b: num(s.cal.b, -10, 10, 0), r2: num(s.cal.r2, 0, 1, 0), syx: 0 }, sb: num(s.cal.sb, 1e-6, 1, 1e-4), lod: num(s.cal.lod, 0, 1e4, 0), loq: num(s.cal.loq, 0, 1e4, 0),
        pts: Array.isArray(s.cal.pts) ? s.cal.pts.slice(0, 12).filter(Array.isArray).map((p) => [num(p[0], 0, 1e4, 0), num(p[1], -1, 10, 0)]) : [] } : null;
      res = s.res && typeof s.res === "object" ? { c: num(s.res.c, 0, 1e5, 0), cmg: num(s.res.cmg, 0, 1e4, 0), rsd: num(s.res.rsd, 0, 200, 0), s: num(s.res.s, 0, 1e4, 0) } : null;
      spike = s.spike && typeof s.spike === "object" ? { rec: num(s.spike.rec, -500, 500, 0), add: num(s.spike.add, 0, 1e4, 0) } : null;
      crm = s.crm && typeof s.crm === "object" ? { cmg: num(s.crm.cmg, 0, 1e4, 0), ref: num(s.crm.ref, 0, 1e4, 0), z: num(s.crm.z, -50, 50, 0) } : null;
      setChart(); dirty = true;
    },
    dispose() { disp(vesM, vialM, fm, lampM, beamM, ves.geometry, vials.geometry, beam.geometry); },
  };
};

/* ======================= add — HPLC-DAD: хадгалуулагч бодис, ADI ======================= */
M.add = (X) => {
  const P = X.p;
  // аналит: [нэр, lg kw, S, pKa, ε (mAU·мл/мг) 230 нм, 254 нм]
  const AN = [["Бензойн хүчил (E210)", 2.45, 5.6, 4.20, 62, 36], ["Сорбины хүчил (E200)", 2.15, 5.0, 4.76, 118, 74], ["Кофеин (дотоод хольц)", 1.55, 4.1, 14, 44, 51]];
  // дээж: [нэр, мг/кг бензоат, сорбат, кофеин, хэрэглээ г/хоног, хязгаар мг/кг (ЕХ 1333/2008 сургалтын утга)]
  const SM = { std: ["Стандарт хольц 50 мг/л", [50, 50, 20], 0, [null, null], true], soda: ["Хийжүүлсэн ундаа", [142, 188, 95], 500, [150, 300]],
    sauce: ["Соёогийн соус", [0, 712, 0], 20, [null, 1000]], jam: ["Жимсний джем", [0, 486, 0], 40, [null, 1000]], marin: ["Маринадласан хүнсний ногоо", [1180, 420, 0], 60, [2000, 2000]] };
  const ADI = [5, 25], BW = 60, COL = { L: 150, dp: 5, dc: 4.6 }, T0 = () => COL.L * 0.65 * Math.PI * COL.dc ** 2 / 4 / 1000 / Math.max(0.05, num(P.F, 0.2, 2, 1));
  const sm = () => SM[pickKey(SM, P.smp, "soda")];
  let seed = 1, tru = [0, 0, 0], prep = false, chrom = null, cal = null, sst = null, res = null, job = null, dirty = true, inj = 0;
  const g10 = gate(8);
  function genLot() { const r = rng(seed), b = sm()[1]; tru = b.map((v) => v * (1 + 0.08 * r.g())); if (!sm()[5] && r() < 0.35) tru[1] *= 1.8 + 0.6 * r(); }
  // хадгалалт: lg k' = lg kw − S·φ; ионжилт — зөвхөн молекул хэлбэр барина: k = k_HA/(1 + Ka/[H⁺])
  function kOf(i, pH, phi2) { const a = AN[i]; const k0 = 10 ** (a[1] - a[2] * phi2); return k0 / (1 + 10 ** (pH - a[3])); }
  function sysOf() {
    const pH = num(P.pH, 2.2, 6, 2.8), phi2 = num(P.acn, 10, 60, 25) / 100, F = num(P.F, 0.2, 2, 1), t0 = T0();
    const u = F * 1000 / (Math.PI * COL.dc ** 2 / 4 * 0.65) / 60;    // мм/с
    const H = 2 * COL.dp * 0.001 + 0.0003 / Math.max(0.01, u) + 0.05 * u * COL.dp * 0.001; // мм (Ван Деемтер, ойролцоо)
    const N = Math.max(200, COL.L / Math.max(1e-4, H));
    const pk = AN.map((a, i) => { const k = kOf(i, pH, phi2), tR = t0 * (1 + k), w = 4 * tR / Math.sqrt(N);
      const tf = 1 + clamp(0.55 * (pH - a[3] + 1.2), 0, 1.6) + (num(P.vinj, 5, 50, 20) > 25 ? (num(P.vinj, 5, 50, 20) - 25) / 55 : 0);
      return { i, k, tR, w, tf: a[3] > 10 ? 1.05 : tf }; });
    const srt = pk.slice().sort((p, q) => p.tR - q.tR);
    const Rs = []; for (let i = 1; i < srt.length; i++) Rs.push({ a: srt[i - 1].i, b: srt[i].i, v: 2 * (srt[i].tR - srt[i - 1].tR) / (srt[i - 1].w + srt[i].w) });
    const P250 = 0.9 * F * COL.L / (COL.dp ** 2) * (1 + 1.6 * phi2);   // бар, ойролцоо
    return { pH, phi2, F, t0, N, pk, Rs, srt, bar: P250, lam: P.lam === "254" ? 1 : 0, tmax: Math.max(6, srt[srt.length - 1].tR * 1.25) };
  }
  function runInj(conc, label) {
    const s = sysOf(), r = rng(seed ^ Math.imul(++inj, 0x45d9f3b)), pts = [], nP = isLow() ? 300 : 520, area = [0, 0, 0];
    const resp = (i) => AN[i][4 + s.lam] * (num(P.vinj, 5, 50, 20) / 20);
    for (let j = 0; j <= nP; j++) {
      const t = s.tmax * j / nP; let y = 2.5 + 0.6 * Math.sin(t * 1.7) + 0.5 * r.g();
      if (t < s.t0 * 1.05) y += 85 * Math.exp(-(((t - s.t0 * 0.9) / 0.07) ** 2));          // уусгагчийн оргил
      for (const p of s.pk) { const c = conc[p.i]; if (c <= 0) continue; const sg = p.w / 4, tfk = p.tf;
        const dtt = t - p.tR, sg2 = dtt > 0 ? sg * tfk : sg; y += resp(p.i) * c / 50 * 120 * Math.exp(-0.5 * (dtt / sg2) ** 2); }
      pts.push([+t.toFixed(3), +y.toFixed(2)]);
    }
    s.pk.forEach((p) => { const c = conc[p.i]; area[p.i] = c <= 0 ? 0 : resp(p.i) * c * 60 * (1 + 0.008 * r.g()); });
    chrom = { pts, s, label, area };
    return { s, area };
  }
  function doCal() {
    const levels = [5, 10, 25, 50, 100], pts = [[], []];
    for (const c of levels) { const q = runInj([c, c, 20], `Стандарт ${c} мг/л`); pts[0].push([c, q.area[0]]); pts[1].push([c, q.area[1]]); }
    cal = { f: [ols(pts[0]), ols(pts[1])], pts };
    X.step(1); X.row(["Шалгалтын муруй", "5–100 мг/л", nf(cal.f[0].a, 2), nf(cal.f[0].r2, 5), nf(cal.f[1].a, 2), nf(cal.f[1].r2, 5), "—"]);
    X.result(`<b>Шалгалтын муруй (5–100 мг/л, 5 цэг):</b> бензойн хүчил A = ${nf(cal.f[0].a, 2)}·C ${cal.f[0].b < 0 ? "−" : "+"} ${nf(Math.abs(cal.f[0].b), 1)}, R² = ${nf(cal.f[0].r2, 5)}; сорбины хүчил A = ${nf(cal.f[1].a, 2)}·C, R² = ${nf(cal.f[1].r2, 5)}. Хариу нь сонгосон долгионы урт (${P.lam === "254" ? "254" : "230"} нм) ба тарилтын эзлэхүүнээс хамаарна — дээжийг ижил нөхцөлд хэмжинэ.`);
    setChart(); dirty = true;
  }
  function doSST() {
    const n = 6, a = [], tr = []; let s = null;
    for (let i = 0; i < n; i++) { const q = runInj([50, 50, 20], `SST ${i + 1}`); s = q.s; a.push(q.area[1]); tr.push(s.pk[1].tR); }
    const rsdA = sdev(a) / mean(a) * 100, rsdT = sdev(tr) / mean(tr) * 100, Rs = Math.min(...s.Rs.map((x) => x.v)), tf = Math.max(...s.pk.map((p) => p.tf)), N = s.N;
    const ok = rsdA <= 2 && Rs >= 1.5 && tf <= 2 && N >= 2000;
    sst = { rsdA, rsdT, Rs, tf, N, ok }; X.step(0);
    X.row(["Системийн тохирол", `n = ${n}`, `RSD(S) ${nf(rsdA, 2)} %`, `Rs ${nf(Rs, 2)}`, `Tf ${nf(tf, 2)}`, `N ${nf(N, 0)}`, ok ? "тохирно" : "тохирохгүй"]);
    X.result(`<b>Системийн тохирох байдал (6 тарилт):</b> талбайн RSD = ${nf(rsdA, 2)} % (≤ 2 %), хадгалалтын RSD = ${nf(rsdT, 2)} %, хамгийн бага салалт <b>Rs = ${nf(Rs, 2)}</b> (≥ 1.5), сүүлжилт T<sub>f</sub> = ${nf(tf, 2)} (≤ 2), онолын таваг N = ${nf(N, 0)} (≥ 2000), даралт ${nf(s.bar, 0)} бар. ${ok ? "Систем шинжилгээнд бэлэн." : Rs < 1.5 ? "Салалт хүрэлцэхгүй — ацетонитрилийн хувийг бууруул." : tf > 2 ? "Оргил сүүлжиж байна — буферийн pH-г pKa-аас 1.5–2 нэгж доош (pH ≈ 2.5–3.0) болго." : "Үзүүлэлт хангахгүй — урсгал, багана, тарилтыг шалга."}`);
    setChart(); dirty = true;
  }
  function doSample(sp) {
    if (!prep) { X.note("Дээж бэлтгээгүй — Каррезийн цэвэршүүлэлт хийнэ", true); return; }
    if (!cal) { X.note("Шалгалтын муруй байхгүй", true); return; }
    const dil = sm()[5] ? 1 : 10, cInj = [tru[0] / dil, tru[1] / dil, tru[2] / dil].map((v, i) => v + (sp ? (i < 2 ? 50 / dil * 0 + 25 : 0) : 0));
    if (sp) { cInj[0] += 25; cInj[1] += 25; }
    const q = runInj(cInj, sp ? "Дээж + нэмэлт" : "Дээж");
    const c = [0, 1].map((i) => (q.area[i] - cal.f[i].b) / cal.f[i].a * dil);
    if (sp) { const rec = [0, 1].map((i) => (c[i] - (res ? res.c[i] : tru[i])) / (25 * dil) * 100);
      X.row(["Нэмэлтийн сорил", "+25 мг/л", nf(c[0], 1), nf(c[1], 1), `${nf(rec[0], 1)} %`, `${nf(rec[1], 1)} %`, rec.every((v) => v > 85 && v < 115) ? "тохирно" : "шалгах"]);
      X.result(`<b>Нэмэлтийн сорил (+25 мг/л тарилтын уусмалд):</b> бензоат ${nf(rec[0], 1)} %, сорбат ${nf(rec[1], 1)} % нөхөн гаргалт. 85–115 % мужид байвал Каррезийн цэвэршүүлэлт ба матриц нь хэмжилтэд нөлөөлөөгүй гэж үзнэ.`); setChart(); dirty = true; return; }
    const lim2 = sm()[4] || [null, null], edi = [0, 1].map((i) => c[i] * sm()[3] / 1000 / BW), pct = [0, 1].map((i) => edi[i] / ADI[i] * 100);
    res = { c, edi, pct }; X.step(3);
    const over = [0, 1].map((i) => lim2[i] != null && c[i] > lim2[i]);
    X.row(["Дээж", sm()[0], nf(c[0], 1), nf(c[1], 1), lim2[0] == null ? "—" : lim2[0], lim2[1] == null ? "—" : lim2[1], over.some(Boolean) ? "хязгаар хэтэрсэн" : "нийцнэ"]);
    X.result(`<b>${sm()[0]}:</b> бензойн хүчил <b>${nf(c[0], 1)} мг/кг</b>${lim2[0] != null ? ` (хязгаар ${lim2[0]})` : " (зөвшөөрөгдөөгүй — илэрвэл зөрчил)"}, сорбины хүчил <b>${nf(c[1], 1)} мг/кг</b>${lim2[1] != null ? ` (хязгаар ${lim2[1]})` : ""}. ` +
      `Өдрийн хэрэглээ ${sm()[3]} г/хоног, биеийн жин ${BW} кг → EDI: бензоат ${nf(edi[0], 3)} мг/кг·м.ж/хоног (<b>ADI-ийн ${nf(pct[0], 1)} %</b>, ADI 5), сорбат ${nf(edi[1], 3)} (<b>${nf(pct[1], 1)} %</b>, ADI 25). ` +
      `${over.some(Boolean) ? "<b>Зөвшөөрөгдөх хэмжээ хэтэрсэн.</b>" : "Хэмжээ нийцнэ."} ${pct[0] + pct[1] > 80 ? "Нийлбэр өртөлт ADI-д ойртсон — хэрэглээг нягтал." : ""} Хоёр нэмэлтийг хамт хэрэглэхэд нийлбэр дүрэм (Σ C/ML ≤ 1) үйлчилнэ: Σ = ${nf((lim2[0] ? c[0] / lim2[0] : 0) + (lim2[1] ? c[1] / lim2[1] : 0), 2)}.`);
    setChart(); dirty = true;
  }
  function setChart() {
    if (P.cv === "cal" && cal) { lc(X, { x: "Концентраци, мг/л", y: "Оргилын талбай, mAU·с", type: "scatter", fit: true, series: [{ n: "Бензойн", c: "#2563eb" }, { n: "Сорбины", c: "#16a34a" }] }); X.plotSet(0, cal.pts[0]); X.plotSet(1, cal.pts[1]); return; }
    const s = chrom ? chrom.s : sysOf();
    lc(X, { x: "Хугацаа, мин", y: "Хариу, mAU", xr: [0, s.tmax], series: [{ n: chrom ? chrom.label : "Хроматограмм", c: "#7c3aed" }],
      lines: s.pk.map((p, i) => ({ x: +p.tR.toFixed(2), n: ["Бенз", "Сорб", "Коф"][i], c: ["#2563eb", "#16a34a", "#f59e0b"][i] })) });
    X.plotSet(0, chrom ? chrom.pts : []);
  }

  /* ---- 3D: HPLC систем ---- */
  const pump = X.device({ w: 1.6, h: 0.5, d: 1.2, color: "#e5e7eb", label: "Хоёр сувгийн насос", screen: { w: 0.8, h: 0.24, y: 0.34, px: 260 } }); X.add(pump.g, -1.8, 1.1, -0.6);
  const auto = X.device({ w: 1.5, h: 0.95, d: 1.2, color: "#eef2f7", screen: { w: 0.7, h: 0.3, y: 0.68, px: 240 } }); X.add(auto.g, -1.8, 0, -0.6);
  const colOv = X.device({ w: 1.7, h: 0.55, d: 1.2, color: "#e5e7eb", label: "Баганын термостат 30 °C", screen: false }); X.add(colOv.g, 0.1, 1.1, -0.6);
  const colm = own(X, "#cbd5e1", { m: 0.8, r: 0.25 }); const column = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1.1, 16), colm); column.rotation.z = Math.PI / 2; X.add(column, 0.1, 1.38, 0.05);
  const det = X.device({ w: 1.7, h: 0.55, d: 1.2, color: "#eef2f7", label: "DAD детектор", screen: { w: 0.7, h: 0.22, y: 0.36, px: 240 } }); X.add(det.g, 2.0, 1.1, -0.6);
  const base = X.device({ w: 1.7, h: 0.95, d: 1.2, color: "#e5e7eb", screen: false }); X.add(base.g, 2.0, 0, -0.6); void base;
  const flowM = new T.MeshBasicMaterial({ color: X.col("#38bdf8"), transparent: true, opacity: 0.0, toneMapped: false });
  const tubeF = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-1.8, 1.45, 0.0), new T.Vector3(-0.9, 1.6, 0.3), new T.Vector3(0.1, 1.5, 0.12), new T.Vector3(1.1, 1.6, 0.3), new T.Vector3(2.0, 1.45, 0.0)]), 50, 0.028, 8, false), flowM); X.g.add(tubeF);
  const sol = [0, 1].map((i) => { const b = X.bottle({ r: 0.3, h: 0.9, color: i ? "#93c5fd" : "#fef3c7", amber: false, label: i ? "ACN" : "Буфер" }); X.add(b, -3.4 + i * 0.75, 1.65, -0.6); return b; });
  X.add(X.box(2.2, 0.1, 1.2, "#cbd5e1"), -2.8, 1.6, -0.6); void sol;
  const trayM = own(X, "#bae6fd", { op: 0.8 }), vials = imesh(X, new T.CylinderGeometry(0.05, 0.05, 0.18, 10), trayM, 15);
  for (let i = 0; i < 15; i++) put(vials, i, -2.35 + (i % 5) * 0.22, 0.52, -1.0 + Math.floor(i / 5) * 0.24); vials.instanceMatrix.needsUpdate = true;
  const mon = X.monitor({ w: 3.0, h: 1.9 }); X.add(mon.g, 4.6, 0, -0.4, -0.55);
  X.label("HPLC-DAD систем", [0.1, 2.4, -0.3]); X.label("Автотүүвэрлэгч", [-1.8, 1.0, 0.2]);
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, s = chrom ? chrom.s : sysOf();
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "ХРОМАТОГРАММ — " + (chrom ? chrom.label : "тарилт хүлээж байна"), 24, 34, { f: F(24, 800), c: "#93c5fd" });
    txt(c, `${P.lam === "254" ? "254" : "230"} нм · ${nf(s.phi2 * 100, 0)} % ACN · pH ${nf(s.pH, 1)} · ${nf(s.F, 2)} мл/мин · ${nf(s.bar, 0)} бар`, W - 24, 34, { f: F(19, 700), c: "#94a3b8", a: "right" });
    const L0 = 70, R0 = W - 30, T0b = 60, B0 = H - 50, pts = chrom ? chrom.pts : [];
    const ymax = Math.max(60, ...pts.map((p) => p[1])) * 1.1;
    c.strokeStyle = "#1e293b"; c.lineWidth = 1; for (let i = 0; i <= 5; i++) { const y = T0b + (B0 - T0b) * i / 5; c.beginPath(); c.moveTo(L0, y); c.lineTo(R0, y); c.stroke(); }
    c.strokeStyle = "#475569"; c.strokeRect(L0, T0b, R0 - L0, B0 - T0b);
    if (pts.length) { c.strokeStyle = "#a78bfa"; c.lineWidth = 2.4; c.beginPath();
      pts.forEach((p, i) => { const x = L0 + (R0 - L0) * p[0] / s.tmax, y = B0 - (B0 - T0b) * p[1] / ymax; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      s.pk.forEach((p, i) => { if (chrom && chrom.area[i] <= 0) return; const x = L0 + (R0 - L0) * p.tR / s.tmax;
        txt(c, `${["Бензойн", "Сорбины", "Кофеин"][i]} ${nf(p.tR, 2)}`, x, T0b + 18 + i * 22, { f: F(17, 700), a: "center", c: ["#60a5fa", "#4ade80", "#fbbf24"][i] }); }); }
    else txt(c, "Тарилт хийгээгүй", (L0 + R0) / 2, (T0b + B0) / 2, { f: F(22, 700), a: "center", c: "#475569" });
    for (let i = 0; i <= 6; i++) { const x = L0 + (R0 - L0) * i / 6; txt(c, nf(s.tmax * i / 6, 1), x, B0 + 16, { f: F(16, 700), a: "center", c: "#94a3b8" }); }
    txt(c, "мин", R0, H - 16, { f: F(16, 700), a: "right", c: "#94a3b8" });
    mon.refresh();
  }
  function drawPanel() {
    const s = sysOf();
    det.scr.set(chrom ? [nf(s.bar, 0) + " бар"] : ["бэлэн"]); pump.scr.set([`${nf(s.F, 2)} мл/мин`, `${nf(s.phi2 * 100, 0)} % ACN`]);
    auto.scr.set(prep ? ["дээж", "бэлэн"] : ["дээж", "бэлтгээгүй"]);
    drawMon();
  }

  return {
    title: "Хүнсний хадгалуулагч: HPLC-DAD-ээр бензойн ба сорбины хүчил, ADI-тай тулгах",
    goal: "Урвуу фазын HPLC-DAD-ээр (ISO 22855 зарчим) бензойн ба сорбины хүчлийг тодорхойлох: буферийн pH, ацетонитрилийн хувь, урсгал, тарилтын эзлэхүүнээр <b>хадгалалт k, салалт Rs, сүүлжилт T<sub>f</sub>, онолын таваг N</b>-ийг удирдан системийн тохирох байдлыг хангах; шалгалтын муруйгаар дээжийн агууламжийг олж, зөвшөөрөгдөх дээд хэмжээ ба <b>өдрийн хэрэглээ EDI</b>-г ADI-тай тулгах.",
    kit: ["HPLC: хоёр сувгийн насос, автотүүвэрлэгч, баганын термостат, DAD детектор", "C18 багана 150 × 4.6 мм, 5 мкм", "Хөдөлгөөнт фаз: ацетат/фосфатын буфер — ацетонитрил", "Бензойн, сорбины хүчлийн стандарт (99.5 %)", "Каррезийн I ба II уусмал, мембран шүүлтүүр 0.45 мкм", "Хэт авианы ванн (дегаслах)"],
    theory: "<p><b>Хадгалалт:</b> k = (t<sub>R</sub> − t₀)/t₀; урвуу фазад lg k = lg k<sub>w</sub> − S·φ (LSS загвар, φ — органик фазын эзлэхүүний хувь).</p>" +
      "<p><b>Ионжилт:</b> зөвхөн диссоциацлаагүй хэлбэр нь хадгалагдана — k = k<sub>HA</sub>/(1 + K<sub>a</sub>/[H⁺]). Бензойн pK<sub>a</sub> 4.20, сорбины 4.76 тул pH-г pK<sub>a</sub>-аас 1.5–2 нэгж доош (2.5–3.0) барина; эс бөгөөс оргил сүүлжиж, хадгалалт тогтворгүй болно.</p>" +
      "<p><b>Үр ашиг:</b> N = 16(t<sub>R</sub>/w)² = L/H; H — Ван Деемтер H = A + B/u + C·u. <b>Салалт:</b> R<sub>s</sub> = 2Δt<sub>R</sub>/(w₁+w₂) ≥ 1.5 (суурь хүртэл).</p>" +
      "<p><b>Системийн тохирол</b> (Ph. Eur. 2.2.46): 6 тарилтын талбайн RSD ≤ 2 %, R<sub>s</sub> ≥ 1.5, T<sub>f</sub> ≤ 2, N ≥ 2000.</p>" +
      "<p><b>Дээж бэлтгэх:</b> Каррезийн I/II-оор уураг тунадасжуулж, шүүж, шингэлнэ (эс бөгөөс багана бохирдож, хариу буурна).</p>" +
      "<p><b>Өртөлт:</b> EDI = C(мг/кг) × хэрэглээ(кг/хоног)/биеийн жин(кг); ADI: бензойн хүчил 5, сорбины хүчил 25 мг/кг·м.ж/хоног (JECFA). Хоёр хадгалуулагчийг хамт хэрэглэхэд Σ(C<sub>i</sub>/ML<sub>i</sub>) ≤ 1 дүрэм. Хязгаар — ЕХ 1333/2008-д суурилсан сургалтын утга.</p>",
    safety: "Ацетонитрил шатамхай, хортой — сорох шүүгээнд, бээлийтэй. Хаягдал уусгагчийг органик хаягдлын саванд, усны урсгалд асгахгүй. Багана ба насосыг даралтын дээд хязгаараас (400 бар) хэтрүүлэхгүй. Дээжийг заавал 0.45 мкм-ээр шүүх — шүүгээгүй дээж баганыг бөглөнө. Хэт авианы ваннд гараа бүү хий.",
    steps: ["6 тарилтаар системийн тохирох байдлыг шалгах", "5 түвшинт шалгалтын муруй татах", "Дээжийг Каррезийн аргаар цэвэршүүлж шүүх", "Дээжийг тарьж агууламжийг тооцох", "Нэмэлтийн сорилоор матрицын нөлөөг шалгах", "Хязгаар ба ADI-тай тулгаж дүгнэх"],
    params: [
      { k: "smp", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "soda" },
      { k: "pH", n: "Буферийн pH", min: 2.2, max: 6, step: 0.1, v: 2.8 },
      { k: "acn", n: "Ацетонитрилийн хувь", u: "%", min: 10, max: 60, step: 1, v: 25 },
      { k: "F", n: "Урсгалын хурд", u: "мл/мин", min: 0.2, max: 2, step: 0.05, v: 1 },
      { k: "vinj", n: "Тарилтын эзлэхүүн", u: "мкл", min: 5, max: 50, step: 5, v: 20 },
      { k: "lam", n: "Илрүүлэх долгионы урт", opts: [["230", "230 нм"], ["254", "254 нм"]], v: "230" },
      { k: "cv", n: "График", opts: [["chr", "Хроматограмм"], ["cal", "Шалгалтын муруй"]], v: "chr" },
    ],
    actions: [{ k: "sst", n: "Системийн тохирол (6 тарилт)", pri: true, icon: "check" }, { k: "cal", n: "Шалгалтын муруй", icon: "rec" },
      { k: "prep", n: "Каррезийн цэвэршүүлэлт", icon: "flask" }, { k: "inj", n: "Дээж тарих", icon: "play" },
      { k: "spike", n: "Нэмэлтийн сорил", icon: "plus" }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Хугацаа, мин", y: "Хариу, mAU", series: [{ n: "Хроматограмм", c: "#7c3aed" }] },
    cols: ["Алхам", "Нөхцөл", "Бензойн", "Сорбины", "Шалгуур 1", "Шалгуур 2", "Дүгнэлт"],
    view: { pos: [0.6, 5.6, 9.0], target: [0.4, 1.3, -0.2] },
    reset() { seed = newSeed(); genLot(); prep = false; chrom = null; cal = null; sst = null; res = null; job = null; inj = 0; flowM.opacity = 0; X.clearRows(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "smp") { genLot(); res = null; prep = false; X.result(null); } if (k === "cv") setChart(); else { chrom = null; setChart(); } dirty = true; },
    onAction(k) {
      if (job) { X.note("Тарилт явж байна", true); return; }
      if (k === "prep") { prep = true; X.step(2); X.note("Каррезийн I/II — тунадас шүүгдэв"); X.result(`<b>Дээж бэлтгэх:</b> ${sm()[0]} — 10 г дээж + Каррез I (K₄[Fe(CN)₆]) ба II (ZnSO₄) → уураг тунадасжиж, 100 мл болгож 0.45 мкм-ээр шүүв. Шингэлэлт ${sm()[5] ? "1:1" : "1:10"}.`); }
      else if (k === "sst") job = { k: "sst", t: 0, dur: 3.2 };
      else if (k === "cal") job = { k: "cal", t: 0, dur: 3.4 };
      else if (k === "inj") { if (!prep) { X.note("Дээж бэлтгээгүй", true); return; } if (!cal) { X.note("Шалгалтын муруй байхгүй", true); return; } job = { k: "samp", t: 0, dur: 3.0 }; }
      else if (k === "spike") { if (!res) { X.note("Эхлээд дээжийг тарина уу", true); return; } job = { k: "spike", t: 0, dur: 3.0 }; }
      else if (k === "new") { seed = newSeed(); genLot(); res = null; chrom = null; X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      flowM.opacity = job ? 0.35 + 0.25 * Math.sin(performance.now() / 150) : 0.12;
      vials.rotation.y = 0;
      if (job) { job.t += dt; column.scale.y = 1; if (job.t >= job.dur) { const kk = job.k; job = null;
          if (kk === "sst") doSST(); else if (kk === "cal") doCal(); else doSample(kk === "spike"); } }
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const s = sysOf(), r = [["Даралт", nf(s.bar, 0), "бар"], ["t₀", nf(s.t0, 2), "мин"], ["k (бензойн/сорбины)", `${nf(s.pk[0].k, 2)} / ${nf(s.pk[1].k, 2)}`],
        ["Rs (хамгийн бага)", nf(Math.min(...s.Rs.map((x) => x.v)), 2)], ["N", nf(s.N, 0)]];
      if (sst) r.push(["SST RSD", nf(sst.rsdA, 2), "%"]);
      if (res) r.push(["Бензойн", nf(res.c[0], 1), "мг/кг"], ["Сорбины", nf(res.c[1], 1), "мг/кг"], ["ADI-ийн хувь", `${nf(res.pct[0], 1)} / ${nf(res.pct[1], 1)}`, "%"]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, prep, inj, smp: pickKey(SM, P.smp, "soda"), cal: cal ? { a: cal.f.map((f) => f.a), b: cal.f.map((f) => f.b), r2: cal.f.map((f) => f.r2), pts: cal.pts } : null, sst, res }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = sseed(s.seed, seed); if (ns !== seed) { seed = ns; genLot(); }
      prep = !!s.prep; inj = iclamp(s.inj, 1e6);
      cal = s.cal && Array.isArray(s.cal.a) && s.cal.a.length === 2 ? { f: [0, 1].map((i) => ({ a: num(s.cal.a[i], 1e-6, 1e6, 1), b: num(s.cal.b?.[i], -1e5, 1e5, 0), r2: num(s.cal.r2?.[i], 0, 1, 0) })),
        pts: Array.isArray(s.cal.pts) ? s.cal.pts.slice(0, 2).map((a) => Array.isArray(a) ? a.slice(0, 10).filter(Array.isArray).map((p) => [num(p[0], 0, 1e4, 0), num(p[1], 0, 1e7, 0)]) : []) : [[], []] } : null;
      sst = s.sst && typeof s.sst === "object" ? { rsdA: num(s.sst.rsdA, 0, 100, 0), rsdT: num(s.sst.rsdT, 0, 100, 0), Rs: num(s.sst.Rs, 0, 50, 0), tf: num(s.sst.tf, 0, 10, 1), N: num(s.sst.N, 0, 1e6, 0), ok: !!s.sst.ok } : null;
      res = s.res && Array.isArray(s.res.c) ? { c: s.res.c.slice(0, 2).map((v) => num(v, 0, 1e5, 0)), edi: Array.isArray(s.res.edi) ? s.res.edi.slice(0, 2).map((v) => num(v, 0, 1e3, 0)) : [0, 0], pct: Array.isArray(s.res.pct) ? s.res.pct.slice(0, 2).map((v) => num(v, 0, 1e4, 0)) : [0, 0] } : null;
      setChart(); dirty = true;
    },
    dispose() { disp(trayM, colm, flowM, vials.geometry, tubeF.geometry, column.geometry); },
  };
};

/* ======================= fraud — хуурамчлал: сүүний криоскоп, балны спектрийн PCA ======================= */
M.fraud = (X) => {
  const P = X.p;
  const MILK = { raw: ["Түүхий хариулсан сүү", -0.523, 0], past: ["Пастержуулсан сүү (сав)", -0.519, 0], ewe: ["Хонины сүү", -0.570, 0], camel: ["Тэмээний сүү", -0.565, 0] };
  const HON = { aca: ["Хуайс (акаци)", 0], hea: ["Хээрийн олон ургамал", 1], hon: ["Гуляа (хялгана)", 2] };
  const SYR = { none: ["Хольцгүй", 0], rice: ["Цагаан будааны сироп", 1], hfcs: ["Фруктозын сироп (HFCS)", 2], inv: ["Урвуулсан сахар", 3] };
  const WL = []; for (let i = 0; i < 16; i++) WL.push(1100 + i * 100);                 // NIR долгион, нм
  // цэвэр балны суурь спектр ба хольцын онцлог ачаалал (сургалтын загвар)
  const basis = (t, k) => 0.42 + 0.26 * Math.exp(-(((t - 4.5) / 3.2) ** 2)) + 0.18 * Math.exp(-(((t - 11) / 2.1) ** 2)) + k * 0.03 * Math.sin(t * 0.7);
  const synL = [[0.012, 0.03, -0.02, 2.5], [0.02, -0.025, 0.035, 8.5], [-0.018, 0.028, 0.012, 12.5]];
  let seed = 1, mode = "milk", tru = {}, cry = null, meas = [], pca = null, spec = null, cls2 = null, job = null, dirty = true, nrun = 0;
  const g10 = gate(8);
  const isMilk = () => pickKey({ milk: 1, honey: 1 }, P.mode, "milk") === "milk";

  function genLot() {
    const r = rng(seed);
    const wat = num(P.wat, 0, 12, 0), base = MILK[pickKey(MILK, P.milk, "raw")][1];
    tru.fp = base * (1 - wat / 100) + 0.0008 * r.g();
    tru.wat = wat; tru.acid = num(P.acid, 14, 24, 17);
    tru.fp += (tru.acid - 17) * 0.0022;                                  // хүчиллэг өсөхөд хөлдөх цэг буурна
    tru.syr = num(P.syr2, 0, 40, 0); tru.hk = HON[pickKey(HON, P.hon, "aca")][1]; tru.sk = SYR[pickKey(SYR, P.syrk, "none")][0] === "Хольцгүй" ? 0 : SYR[pickKey(SYR, P.syrk, "none")][1];
    tru.seedN = seed;
  }
  /* ---- криоскоп: хэт хөргөлт → талсжилт → тавцан ---- */
  function cryoRun() {
    const r = rng(seed ^ Math.imul(++nrun, 0x9e3779b1)), fp = tru.fp, sup = -3.0 + 0.08 * r.g(), pts = [];
    const tSeed = 2.4 + 0.3 * r(), dt2 = 0.02; let T2 = 0, ph = 0, t = 0;
    for (let i = 0; i < 600; i++) {
      t = i * dt2;
      if (ph === 0) { T2 = -3.0 * (1 - Math.exp(-t / 0.75)); if (t >= tSeed) { ph = 1; } }
      else if (ph === 1) { T2 += (fp + 0.06 - T2) * 6.5 * dt2; if (T2 > fp - 0.02) ph = 2; }
      else { T2 += (fp - T2) * 1.6 * dt2 - 0.00018; }
      pts.push([+t.toFixed(2), +(T2 + 0.004 * r.g()).toFixed(4)]);
      if (ph === 2 && t > tSeed + 2.2) break;
    }
    const plat = pts.slice(-50).map((p) => p[1]), read = mean(plat) + 0.0012 * r.g();
    cry = { pts, read, sup, tSeed }; meas.push(read); if (meas.length > 12) meas.shift();
    const refFp = MILK[pickKey(MILK, P.milk, "raw")][1], w = clamp((refFp - read) / refFp * 100, -5, 60);
    const m2 = mean(meas), s2 = sdev(meas);
    X.step(1); X.row([`Хэмжилт ${meas.length}`, nf(read, 4), nf(refFp, 3), nf(w, 2), meas.length > 1 ? nf(s2, 4) : "—", w > 3 ? "ус нэмсэн" : w > 1 ? "эргэлзээтэй" : "хэвийн"]);
    X.result(`<b>Криоскопын уншилт:</b> хэт хөргөлт ${nf(sup, 2)} °C → талсжилт → <b>тавцан ${nf(read, 4) } °C</b>. Лавлах утга (${MILK[pickKey(MILK, P.milk, "raw")][0]}) ${nf(refFp, 3)} °C. Гадны ус W = (FP<sub>лав</sub> − FP<sub>дээж</sub>)/FP<sub>лав</sub> × 100 = <b>${nf(w, 2)} %</b>${meas.length > 1 ? ` (${meas.length} хэмжилтийн дундаж ${nf(m2, 4)} °C, SD ${nf(s2, 4)})` : ""}. ` +
      `${w > 3 ? "<b>Ус нэмсэн шинжтэй</b> — хоёр дахин давтаж, хүчиллэгийг шалгаж баталгаажуулна." : w > 1 ? "Эргэлзээтэй — хүчиллэг өндөр, хоол тэжээл, саалийн үе нөлөөлж болно." : "Гадны ус илрээгүй."} Хүчиллэг ${nf(tru.acid, 1)} °T — ${tru.acid > 19 ? "өндөр: исэлт хөлдөх цэгийг доошлуулж усны хувийг бага харуулна" : "хэвийн"}.`);
    setChart(); dirty = true;
  }
  /* ---- NIR спектр ба PCA ---- */
  function genSpec() {
    const r = rng(seed ^ 0x3f), tr = [], lab = [];
    for (let i = 0; i < 24; i++) { const hk = i % 3, sv = []; const sc = 0.9 + 0.12 * r.g();
      for (let j = 0; j < 16; j++) sv.push(basis(j, hk) * sc + 0.012 * r.g() + 0.004 * j * (r() - 0.5)); tr.push(sv); lab.push(hk); }
    const sv = []; const sc = 0.9 + 0.12 * r.g(), f = tru.syr / 100, L2 = synL[clamp(tru.sk - 1, 0, 2)];
    for (let j = 0; j < 16; j++) { let v = basis(j, tru.hk) * sc + 0.012 * r.g();
      if (f > 0) v += f * (L2[0] * 6 + L2[1] * 4 * Math.exp(-(((j - L2[3]) / 2.2) ** 2)) + L2[2] * 3 * Math.exp(-(((j - 3) / 2.6) ** 2))); sv.push(v); }
    spec = { tr, lab, s: sv };
  }
  const snv = (v) => { const m = mean(v), s = Math.max(1e-6, sdev(v)); return v.map((x) => (x - m) / s); };
  function runPCA() {
    if (!spec) genSpec();
    const Xr = spec.tr.map(snv), xs = snv(spec.s), n = Xr.length, p = 16;
    const mu = []; for (let j = 0; j < p; j++) mu.push(mean(Xr.map((v) => v[j])));
    const C = Xr.map((v) => v.map((x, j) => x - mu[j])), cs = xs.map((x, j) => x - mu[j]);
    const cov = []; for (let a = 0; a < p; a++) { cov.push(new Float64Array(p)); for (let b = 0; b < p; b++) { let s2 = 0; for (const row of C) s2 += row[a] * row[b]; cov[a][b] = s2 / (n - 1); } }
    const pcs = [], ev = []; const work = cov.map((r2) => Float64Array.from(r2));
    for (let k = 0; k < 2; k++) {
      let v = new Float64Array(p).fill(1 / Math.sqrt(p)), l = 0;
      for (let it = 0; it < 220; it++) { const u = new Float64Array(p);
        for (let a = 0; a < p; a++) { let s2 = 0; for (let b = 0; b < p; b++) s2 += work[a][b] * v[b]; u[a] = s2; }
        l = Math.sqrt(u.reduce((s2, x) => s2 + x * x, 0)); if (!(l > 1e-12)) break; for (let a = 0; a < p; a++) v[a] = u[a] / l; }
      pcs.push(v); ev.push(l);
      for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) work[a][b] -= l * v[a] * v[b];
    }
    const sc0 = C.map((row) => pcs.map((v) => row.reduce((s2, x, j) => s2 + x * v[j], 0)));
    const ss = pcs.map((v) => cs.reduce((s2, x, j) => s2 + x * v[j], 0));
    const t2 = (t) => t.reduce((s2, x, k) => s2 + x * x / Math.max(1e-9, ev[k]), 0);
    const qOf = (row, t) => { let q = 0; for (let j = 0; j < p; j++) { let rec = 0; for (let k = 0; k < 2; k++) rec += t[k] * pcs[k][j]; q += (row[j] - rec) ** 2; } return q; };
    const T2tr = sc0.map(t2), Qtr = C.map((row, i) => qOf(row, sc0[i]));
    const T2lim = mean(T2tr) + 3 * sdev(T2tr), Qlim = mean(Qtr) + 3 * sdev(Qtr);
    const T2s = t2(ss), Qs = qOf(cs, ss), tot = ev[0] + ev[1], totVar = cov.reduce((s2, r2, i) => s2 + r2[i], 0);
    pca = { sc0, ss, lab: spec.lab, T2s, Qs, T2lim, Qlim, ev, expl: [ev[0] / totVar * 100, ev[1] / totVar * 100], tot };
    const out = T2s > T2lim || Qs > Qlim; cls2 = { out, T2s, Qs };
    X.step(3); X.row(["PCA нэг ангиллын загвар", nf(ss[0], 3), nf(ss[1], 3), nf(T2s, 2) + ` / ${nf(T2lim, 2)}`, nf(Qs, 3) + ` / ${nf(Qlim, 3)}`, out ? "хольцтой сэжигтэй" : "жинхэнэ"]);
    X.result(`<b>NIR спектрийн PCA (SNV, 24 жинхэнэ дээжийн загвар):</b> PC1 ${nf(pca.expl[0], 1)} %, PC2 ${nf(pca.expl[1], 1)} % хэлбэлзэл. Дээжийн оноо (${nf(ss[0], 3)}, ${nf(ss[1], 3)}), <b>Hotelling T² = ${nf(T2s, 2)}</b> (хязгаар ${nf(T2lim, 2)}), <b>Q үлдэгдэл = ${nf(Qs, 3)}</b> (хязгаар ${nf(Qlim, 3)}). ` +
      `${out ? "<b>Загварын хязгаараас гарсан — хольцтой гэж сэжиглэнэ.</b> Q өндөр нь загварт байхгүй шинэ шингээлт (сиропын онцлог бүс) үүссэнийг заана." : "Загварын дотор — жинхэнэ балны популяцтай нийцнэ."} ` +
      `Нуугдмал үнэн: ${tru.syr > 0 ? `<b>${SYR[pickKey(SYR, P.syrk, "none")][0]} ${nf(tru.syr, 0)} %</b>` : "хольцгүй"}. Энэ нь скрининг арга — баталгаажуулалтыг тогтвортой изотопын (EA-IRMS, δ¹³C, AOAC 998.12) эсвэл LC-IRMS-ээр хийнэ.`);
    setChart(); dirty = true;
  }
  function setChart() {
    if (isMilk()) { lc(X, { x: "Хугацаа, с", y: "Температур, °C", series: [{ n: "Криоскопын муруй", c: "#0ea5e9" }], yr: [-3.4, 0.2],
        lines: cry ? [{ y: +cry.read.toFixed(4), n: `тавцан ${nf(cry.read, 3)} °C`, c: "#16a34a" }, { y: MILK[pickKey(MILK, P.milk, "raw")][1], n: "лавлах", c: "#dc2626" }] : [] });
      X.plotSet(0, cry ? cry.pts : []); return; }
    if (P.cv2 === "spec" && spec) { lc(X, { x: "Долгионы урт, нм", y: "lg(1/R) — SNV", series: [{ n: "Жинхэнэ дундаж", c: "#2563eb" }, { n: "Дээж", c: "#e11d48" }] });
      const tr = spec.tr.map(snv), mu = WL.map((w, j) => [w, mean(tr.map((v) => v[j]))]); X.plotSet(0, mu); X.plotSet(1, snv(spec.s).map((v, j) => [WL[j], v])); return; }
    lc(X, { x: `PC1${pca ? ` (${nf(pca.expl[0], 1)} %)` : ""}`, y: `PC2${pca ? ` (${nf(pca.expl[1], 1)} %)` : ""}`, type: "scatter",
      series: [{ n: "Жинхэнэ (сургалтын)", c: "#2563eb" }, { n: "Шалгах дээж", c: "#e11d48" }] });
    if (pca) { X.plotSet(0, pca.sc0.map((t) => [+t[0].toFixed(4), +t[1].toFixed(4)])); X.plotSet(1, [[+pca.ss[0].toFixed(4), +pca.ss[1].toFixed(4)]]); }
  }

  /* ---- 3D ---- */
  const cryo = X.device({ w: 2.0, h: 1.3, d: 1.4, color: "#eef2f7", label: "Криоскоп (ISO 5764)", screen: { w: 1.0, h: 0.36, y: 0.95, px: 320 } }); X.add(cryo.g, -3.0, 0, 0);
  const well = X.cyl(0.16, 0.16, 0.5, "#1e293b"); X.add(well, -3.0, 0.8, 0.75);
  const mtube = X.vessel("tube", { r: 0.13, h: 0.9, level: 0.55, color: "#f8fafc", op: 0.95 }); X.add(mtube.g, -3.0, 0.85, 0.75);
  const probeG = new T.Group(); probeG.add(X.cyl(0.02, 0.02, 0.8, "#94a3b8", { m: 0.85 })); X.add(probeG, -3.0, 1.35, 0.75);
  const stir = X.cyl(0.012, 0.012, 0.5, "#cbd5e1", { m: 0.9 }); X.add(stir, -2.88, 1.35, 0.75);
  const iceM = new T.MeshBasicMaterial({ color: X.col("#bfdbfe"), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const ice = new T.Mesh(new T.SphereGeometry(0.11, 12, 8), iceM); X.add(ice, -3.0, 1.1, 0.75);
  const nir = X.device({ w: 1.8, h: 1.0, d: 1.3, color: "#e2e8f0", label: "NIR спектрометр", screen: { w: 0.8, h: 0.3, y: 0.72, px: 280 } }); X.add(nir.g, 2.6, 0, 0);
  const cupM = own(X, "#fbbf24", { r: 0.35, op: 0.9 }), cups = imesh(X, new T.CylinderGeometry(0.17, 0.17, 0.22, 14), cupM, 9);
  for (let i = 0; i < 9; i++) put(cups, i, 2.6 - 0.8 + (i % 3) * 0.52, 0.11, 1.3 + Math.floor(i / 3) * 0.46); cups.instanceMatrix.needsUpdate = true;
  const sampCup = X.cyl(0.2, 0.2, 0.26, "#f59e0b", { r: 0.3 }); X.add(sampCup, 2.6, 1.02, 0.62);
  const beamM2 = new T.MeshBasicMaterial({ color: X.col("#fca5a5"), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const nbeam = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.4, 10), beamM2); X.add(nbeam, 2.6, 1.15, 0.62);
  const bottles = [0, 1, 2].map((i) => { const b = X.bottle({ r: 0.26, h: 0.7, color: ["#f59e0b", "#d97706", "#b45309"][i], amber: true, label: ["Хуайс", "Хээрийн", "Гуляа"][i] }); X.add(b, 4.6, 0, -0.4 + i * 0.6); return b; }); void bottles;
  const pnl = panel(X, 4.4, 2.2, 1.5); X.add(pnl.g, 0.0, 0, -2.4);
  X.label("Сүүний дээж", [-3.0, 2.2, 0.75]); X.label("Балны дээжүүд", [2.6, 1.9, 1.3]);

  function drawPanel() {
    const rows = isMilk()
      ? [["Дээж", MILK[pickKey(MILK, P.milk, "raw")][0]], ["Лавлах хөлдөх цэг", nf(MILK[pickKey(MILK, P.milk, "raw")][1], 3) + " °C"],
        ["Уншилт", cry ? nf(cry.read, 4) + " °C" : "—", cry ? "#e2e8f0" : "#64748b"], ["Хэт хөргөлт", cry ? nf(cry.sup, 2) + " °C" : "—"],
        ["Гадны ус", cry ? nf(clamp((MILK[pickKey(MILK, P.milk, "raw")][1] - cry.read) / MILK[pickKey(MILK, P.milk, "raw")][1] * 100, -5, 60), 2) + " %" : "—", cry ? (Math.abs(cry.read) < Math.abs(MILK[pickKey(MILK, P.milk, "raw")][1]) - 0.015 ? "#f87171" : "#4ade80") : "#64748b"],
        ["Давталт (n, SD)", meas.length ? `${meas.length}, ${nf(sdev(meas), 4)} °C` : "—"], ["Хүчиллэг", nf(tru.acid || 17, 1) + " °T"]]
      : [["Балны төрөл", HON[pickKey(HON, P.hon, "aca")][0]], ["Загвар", pca ? `PC1 ${nf(pca.expl[0], 1)} %, PC2 ${nf(pca.expl[1], 1)} %` : "тооцоогүй"],
        ["Hotelling T²", pca ? `${nf(pca.T2s, 2)} / ${nf(pca.T2lim, 2)}` : "—", pca && pca.T2s > pca.T2lim ? "#f87171" : "#4ade80"],
        ["Q үлдэгдэл", pca ? `${nf(pca.Qs, 3)} / ${nf(pca.Qlim, 3)}` : "—", pca && pca.Qs > pca.Qlim ? "#f87171" : "#4ade80"],
        ["Шийдвэр", cls2 ? (cls2.out ? "хольцтой сэжигтэй" : "жинхэнэ") : "—", cls2 ? (cls2.out ? "#f87171" : "#4ade80") : "#64748b"]];
    board(pnl.scr, { t: isMilk() ? "СҮҮНИЙ КРИОСКОПИ" : "БАЛНЫ NIR + PCA", s: isMilk() ? "ISO 5764" : "нэг ангиллын загвар", rows, kw: 0.52,
      msg: job ? (isMilk() ? "Хөргөж байна…" : "Спектр авч байна…") : isMilk() ? "Гурван давталтаар баталгаажуулна" : "T² ба Q хоёуланг шалгана", mc: job ? "#38bdf8" : "#93c5fd" });
    cryo.scr.set(cry ? [nf(cry.read, 3) + " °C"] : ["бэлэн"]);
    nir.scr.set(pca ? [cls2 && cls2.out ? "сэжигтэй" : "жинхэнэ"] : ["NIR 1100–2600"]);
  }

  return {
    title: "Хүнсний хуурамчлал илрүүлэх: сүүний криоскопи ба балны NIR спектрийн PCA",
    goal: "Сүүнд гадны ус нэмсэн эсэхийг <b>криоскопоор</b> (хэт хөргөлт → талсжилт → тавцангийн хөлдөх цэг, ISO 5764) илрүүлж, лавлах утгатай тулган усны хувийг тооцох; зөгийн балны <b>NIR спектрийг SNV-ээр боловсруулж PCA</b>-ийн нэг ангиллын загвар байгуулж, <b>Hotelling T²</b> ба <b>Q үлдэгдэл</b>-ийн хязгаараар сироп хольсон дээжийг скрининг хийх.",
    kit: ["Термисторт криоскоп, 2.5 мл дээжийн хуруу шил, талсжуулагч", "Лавлах стандарт уусмал (−0.400 ба −0.600 °C)", "NIR спектрометр 1100–2600 нм, сарнисан тусгал", "Жинхэнэ балны лавлагааны багц (24 дээж, 3 төрөл)", "Сироп: цагаан будаа, HFCS, урвуулсан сахар", "Температур тогтворжуулагч (20 °C)"],
    theory: "<p><b>Криоскопи:</b> хөлдөх цэгийн бууралт ΔT<sub>f</sub> = K<sub>f</sub>·b·i — уусмалын коллигатив шинж; сүүний хөлдөх цэг лактоз, давсаар тогтдог тул маш тогтвортой (−0.512 … −0.530 °C). Гадны ус: W % = (FP<sub>лавлах</sub> − FP<sub>дээж</sub>)/FP<sub>лавлах</sub> × 100 (ISO 5764 / IDF 108).</p>" +
      "<p><b>Хэмжилтийн зарчим:</b> дээжийг −3 °C хүртэл хэт хөргөж, чичиргээгээр талсжуулахад далд дулаан ялгарч температур огцом өсөөд <i>тавцан</i> үүснэ — тэр тавцан нь хөлдөх цэг. Хэт хөргөлт хангалтгүй эсвэл эрт талсжвал уншилт буруу гарна.</p>" +
      "<p><b>Нөлөөлөх хүчин зүйл:</b> исэлт (хүчиллэг ↑) хөлдөх цэгийг доошлуулж усны хувийг бага харуулна; саалийн үе, тэжээл ±0.005 °C өөрчилнө. Тиймээс 2–3 давталт ба хүчиллэгийн хяналт шаардана.</p>" +
      "<p><b>NIR + PCA:</b> SNV (x − x̄)/s нь бөөмийн хэмжээний сарнилыг арилгана. PCA: X = TPᵀ + E. Нэг ангиллын загварт <b>T² = Σ t<sub>k</sub>²/λ<sub>k</sub></b> (загварын дотор зай) ба <b>Q = ‖x − x̂‖²</b> (загвараас гадуурх үлдэгдэл); аль нэг нь хязгаараас хэтэрвэл «энэ ангилалд хамаарахгүй». Хязгаарыг сургалтын багцын тархалтаас (дундаж + 3σ) авав.</p>" +
      "<p>Скрининг эерэг гарвал баталгаажуулалт: δ¹³C (EA-IRMS, AOAC 998.12), LC-IRMS, гадны ферментийн шалгалт. Энд хэрэглэсэн спектр, хязгаар — сургалтын загвар.</p>",
    safety: "Криоскопын хөргөлтийн ваннд этилен гликоль агуулагддаг — хүрэхээс зайлсхийж, асгарвал шууд цэвэрлэнэ. Дээжийн хуруу шилийг хүчээр бүү шахаж суулга (хагарна). NIR-ийн эх үүсвэр рүү шууд бүү хар. Сүүний дээжийг 0–6 °C-д хадгалж, хэмжихийн өмнө 20 °C болгоно. Шинжилгээний дараа багажийн судлыг нэрмэл усаар угаана.",
    steps: ["Криоскопыг хоёр лавлах уусмалаар шалгах", "Сүүний дээжийг 3 удаа хэмжиж гадны усыг тооцох", "Балны лавлагааны багцаас NIR спектр цуглуулах", "SNV + PCA-гаар загвар байгуулж T², Q хязгаарыг тогтоох", "Шалгах дээжийг загварт тулган шийдвэр гаргах"],
    params: [
      { k: "mode", n: "Объект", opts: [["milk", "Сүү — криоскоп"], ["honey", "Зөгийн бал — NIR/PCA"]], v: "milk" },
      { k: "milk", n: "Сүүний төрөл", opts: Object.entries(MILK).map(([k, v]) => [k, v[0]]), v: "raw" },
      { k: "wat", n: "Нэмсэн ус (нуугдмал)", u: "%", min: 0, max: 12, step: 0.5, v: 0 },
      { k: "acid", n: "Титрлэгдэх хүчиллэг", u: "°T", min: 14, max: 24, step: 0.5, v: 17 },
      { k: "hon", n: "Балны төрөл", opts: Object.entries(HON).map(([k, v]) => [k, v[0]]), v: "aca" },
      { k: "syrk", n: "Хольсон сироп", opts: Object.entries(SYR).map(([k, v]) => [k, v[0]]), v: "none" },
      { k: "syr2", n: "Сиропын хувь (нуугдмал)", u: "%", min: 0, max: 40, step: 1, v: 0 },
      { k: "cv2", n: "График (бал)", opts: [["pca", "PCA онооны зураг"], ["spec", "NIR спектр"]], v: "pca" },
    ],
    actions: [{ k: "cryo", n: "Криоскопоор хэмжих", pri: true, icon: "play" }, { k: "scan", n: "NIR спектр авах", icon: "eye" },
      { k: "pca", n: "PCA загвар байгуулах", icon: "chart" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Хугацаа, с", y: "Температур, °C", series: [{ n: "Криоскоп", c: "#0ea5e9" }] },
    cols: ["Алхам", "Уншилт / PC1", "Лавлах / PC2", "Ус % / T²", "SD / Q", "Дүгнэлт"],
    view: { pos: [0, 5.8, 9.2], target: [-0.2, 1.1, 0.3] },
    reset() { seed = newSeed(); genLot(); cry = null; meas = []; pca = null; spec = null; cls2 = null; job = null; nrun = 0; iceM.opacity = 0; beamM2.opacity = 0; X.clearRows(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "mode") { X.view(isMilk() ? [-2.2, 5.0, 7.6] : [2.4, 4.6, 7.0], isMilk() ? [-3.0, 1.1, 0.4] : [2.6, 1.0, 0.4]); }
      if (k === "wat" || k === "acid" || k === "milk") { genLot(); cry = null; meas = []; }
      if (k === "syr2" || k === "syrk" || k === "hon") { genLot(); spec = null; pca = null; cls2 = null; }
      setChart(); dirty = true; },
    onAction(k) {
      if (job) { X.note("Хэмжилт явж байна", true); return; }
      if (k === "cryo") { if (!isMilk()) { X.note("Объектыг «Сүү» болгоно уу", true); return; } genLot(); job = { k: "cryo", t: 0, dur: 4.2 }; X.step(0); }
      else if (k === "scan") { if (isMilk()) { X.note("Объектыг «Зөгийн бал» болгоно уу", true); return; } genLot(); job = { k: "scan", t: 0, dur: 2.6 }; X.step(2); }
      else if (k === "pca") { if (isMilk()) { X.note("Объектыг «Зөгийн бал» болгоно уу", true); return; } runPCA(); }
      else if (k === "new") { seed = newSeed(); genLot(); cry = null; meas = []; spec = null; pca = null; cls2 = null; X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) { job.t += dt; const u = clamp(job.t / job.dur, 0, 1);
        if (job.k === "cryo") { probeG.position.y = 1.35 - 0.45 * Math.min(1, u * 5); stir.rotation.y += dt * 25 * (u > 0.5 ? 1 : 0.2); iceM.opacity = u > 0.55 ? clamp((u - 0.55) * 3, 0, 0.75) : 0; mtube.setColor("#f8fafc", 0.95); }
        else { beamM2.opacity = 0.3 + 0.3 * Math.sin(job.t * 9); sampCup.rotation.y += dt * 1.5; }
        if (job.t >= job.dur) { const kk = job.k; job = null; probeG.position.y = 1.35; beamM2.opacity = 0;
          if (kk === "cryo") cryoRun(); else { genSpec(); X.note("16 долгионы NIR спектр авлаа"); X.result(`<b>NIR спектр:</b> ${HON[pickKey(HON, P.hon, "aca")][0]} бал, 1100–2600 нм, 16 цэг. SNV-ээр сарнилын нөлөөг арилгасан спектрийг жинхэнэ дээжүүдийн дунджтай харьцуул — хольцын онцлог нь 1700–1900 нм орчмын шингээлтийн өөрчлөлтөөр илэрнэ. PCA загвар байгуулж T², Q-гаар шийдвэрлэнэ.`); setChart(); } dirty = true; } }
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      if (isMilk()) { const ref = MILK[pickKey(MILK, P.milk, "raw")][1];
        return [["Лавлах FP", nf(ref, 3), "°C"], ["Уншилт", cry ? nf(cry.read, 4) : "—", "°C"], ["Гадны ус", cry ? nf(clamp((ref - cry.read) / ref * 100, -5, 60), 2) : "—", "%"], ["Давталт", meas.length]]; }
      return [["PC1 / PC2", pca ? `${nf(pca.ss[0], 3)} / ${nf(pca.ss[1], 3)}` : "—"], ["T² (хязгаар)", pca ? `${nf(pca.T2s, 2)} (${nf(pca.T2lim, 2)})` : "—"], ["Q (хязгаар)", pca ? `${nf(pca.Qs, 3)} (${nf(pca.Qlim, 3)})` : "—"], ["Шийдвэр", cls2 ? (cls2.out ? "сэжигтэй" : "жинхэнэ") : "—"]];
    },
    busy: () => !!job,
    snap: () => ({ seed, nrun, meas: meas.slice(-12), read: cry ? cry.read : null, cls2, pcaS: pca ? { ss: pca.ss, T2s: pca.T2s, Qs: pca.Qs, T2lim: pca.T2lim, Qlim: pca.Qlim, expl: pca.expl } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const ns = sseed(s.seed, seed); if (ns !== seed) { seed = ns; genLot(); spec = null; }
      nrun = iclamp(s.nrun, 1e6);
      meas = Array.isArray(s.meas) ? s.meas.slice(-12).map((v) => num(v, -2, 0.5, -0.52)) : [];
      if (s.read != null && Number.isFinite(+s.read)) { const rd = num(s.read, -2, 0.5, -0.52); if (!cry || Math.abs(cry.read - rd) > 1e-6) cry = { pts: cry ? cry.pts : [], read: rd, sup: -3, tSeed: 2.4 }; }
      cls2 = s.cls2 && typeof s.cls2 === "object" ? { out: !!s.cls2.out, T2s: num(s.cls2.T2s, 0, 1e4, 0), Qs: num(s.cls2.Qs, 0, 1e4, 0) } : null;
      if (s.pcaS && typeof s.pcaS === "object" && Array.isArray(s.pcaS.ss)) {
        if (!pca) { genSpec(); runPCA(); }
        if (pca) { pca.ss = s.pcaS.ss.slice(0, 2).map((v) => num(v, -1e3, 1e3, 0)); pca.T2s = num(s.pcaS.T2s, 0, 1e4, 0); pca.Qs = num(s.pcaS.Qs, 0, 1e4, 0);
          pca.T2lim = num(s.pcaS.T2lim, 0, 1e4, 1); pca.Qlim = num(s.pcaS.Qlim, 0, 1e4, 1); if (Array.isArray(s.pcaS.expl)) pca.expl = s.pcaS.expl.slice(0, 2).map((v) => num(v, 0, 100, 0)); } }
      setChart(); dirty = true;
    },
    dispose() { disp(cupM, iceM, beamM2, cups.geometry, ice.geometry, nbeam.geometry); },
  };
};

/* ======================= sens — ялгах мэдрэхүйн тест: гурвалжин, дуо-трио, 2-AFC ======================= */
M.sens = (X) => {
  const P = X.p;
  const TST = { tri: ["Гурвалжин (ISO 4120)", 1 / 3, 3], dt: ["Дуо-трио (ISO 10399)", 0.5, 3], afc: ["Хос харьцуулалт 2-AFC (ISO 5495)", 0.5, 2] };
  const CASE = { salt: ["Давс 1.2 % → 1.0 % (шөл)", 1.1], sug: ["Сахар 9 % → 8.2 % (ундаа)", 0.75], fat: ["Өөх 3.2 % → 2.5 % (сүү)", 0.55], pres: ["Хадгалуулагч нэмсэн (соус)", 1.6], sup: ["Нийлүүлэгч солих (гурил)", 0.4] };
  const tk = () => pickKey(TST, P.tst, "tri"), pg = () => TST[tk()][1];
  const dT = () => num(P.d, 0, 3, CASE[pickKey(CASE, P.cs, "salt")][1]);
  function pcTri(d) { const n = 200, h = 7 / n, k1 = Math.sqrt(3), k2 = Math.sqrt(2 / 3); let s = 0;
    for (let i = 0; i <= n; i++) { const z = i * h, f = phi(z) * (Phi(-z * k1 + d * k2) + Phi(-z * k1 - d * k2)); s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * f; }
    return clamp(2 * s * h / 3, 1 / 3, 1); }
  const pcDT = (d) => { const a = Phi(d / Math.SQRT2), b = Phi(d / Math.sqrt(6)); return clamp(1 - a - b + 2 * a * b, 0.5, 1); };
  const pcAFC = (d) => clamp(Phi(d / Math.SQRT2), 0.5, 1);
  const pcOf = (d) => tk() === "tri" ? pcTri(d) : tk() === "dt" ? pcDT(d) : pcAFC(d);
  const dOf = (pc) => { let a = 0, b = 8; for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if (pcOf(m) < pc) a = m; else b = m; } return (a + b) / 2; };
  const crit = (n, al) => { for (let x = 0; x <= n; x++) if (bUp(n, x, pg()) <= al) return x; return n + 1; };
  const nn = () => iclamp(num(P.n, 12, 120, 36), 121) || 12, al = () => num(P.al, 0.01, 0.2, 0.05), pdm = () => num(P.pdm, 5, 50, 20) / 100;
  let seed = 1, sess = null, panel2 = [], score = null, job = null, dirty = true, hist = [], nses = 0;
  const g10 = gate(8);

  /* ---- 3D: мэдрэхүйн кабинууд ---- */
  const NB = 6, BX = [];
  const wallM = own(X, "#f1f5f9", { r: 0.8 });
  for (let i = 0; i < NB; i++) { const x = -4.6 + i * 1.85; BX.push(x);
    const b = new T.Mesh(new T.BoxGeometry(0.1, 1.5, 1.5), wallM); b.position.set(x - 0.9, 0.95, -0.6); X.g.add(b);
    const d2 = X.box(1.7, 0.08, 1.4, "#e2e8f0"); X.add(d2, x, 0.9, -0.6);
    for (const dx of [-0.75, 0.75]) X.add(X.cyl(0.05, 0.05, 0.9, "#94a3b8", { m: 0.6 }), x + dx, 0, -0.1); }
  const last = new T.Mesh(new T.BoxGeometry(0.1, 1.5, 1.5), wallM); last.position.set(BX[NB - 1] + 0.9, 0.95, -0.6); X.g.add(last);
  const cupM = own(X, "#f8fafc", { r: 0.5, op: 0.95 }), NCU = NB * 3;
  const cups = imesh(X, new T.CylinderGeometry(0.13, 0.1, 0.26, 16), cupM, NCU);
  const cpos = []; for (let i = 0; i < NB; i++) for (let j = 0; j < 3; j++) cpos.push([BX[i] + (j - 1) * 0.42, 1.0, -0.55]);
  cpos.forEach((p, i) => put(cups, i, p[0], p[1], p[2])); cups.instanceMatrix.needsUpdate = true; tintAll(X, cups, NCU, "#fef3c7");
  const judgeM = own(X, "#64748b", { r: 0.7 }), jm = imesh(X, new T.CylinderGeometry(0.16, 0.2, 0.75, 10), judgeM, NB);
  for (let i = 0; i < NB; i++) put(jm, i, BX[i], 0.4, 0.75); jm.instanceMatrix.needsUpdate = true; tintAll(X, jm, NB, "#94a3b8");
  const pnl = panel(X, 5.2, 2.6, 1.5); X.add(pnl.g, 0, 0, -3.1);
  X.label("Мэдрэхүйн кабинууд (улаан гэрэл)", [0, 2.7, -0.6]);
  const codeScr = X.screen(1.6, 0.5, { px: 420 }); codeScr.mesh.position.set(-4.0, 1.9, 0.9); codeScr.mesh.rotation.x = -0.5; X.g.add(codeScr.mesh);

  function runSession() {
    const r = rng(seed ^ Math.imul(++nses, 0x9e3779b1)), n = nn(), pc = pcOf(dT());
    let x = 0; panel2 = [];
    for (let i = 0; i < n; i++) { const okAns = r() < pc, code = 100 + ((r() * 900) | 0); if (okAns) x++; panel2.push({ ok: okAns, code }); }
    const p = bUp(n, x, pg()), pc2 = x / n, pd = clamp((pc2 - pg()) / (1 - pg()), 0, 1);
    const se = Math.sqrt(Math.max(1e-9, pc2 * (1 - pc2) / n)), pcU = clamp(pc2 + 1.645 * se, 0, 1), pdU = clamp((pcU - pg()) / (1 - pg()), 0, 1);
    const dHat = dOf(Math.max(pg() + 1e-4, pc2)), c = crit(n, al()), sig = x >= c;
    const bet = (() => { let s = 0; for (let k2 = 0; k2 < c; k2++) s += bpmf(n, k2, pcOf(dT())); return clamp(s, 0, 1); })();
    sess = { n, x, p, pc2, pd, pdU, dHat, c, sig, pow: 1 - bet };
    hist.push([dT(), pc2]); if (hist.length > 30) hist.shift();
    X.step(1); X.row([TST[tk()][0].split(" ")[0], n, x, nf(pc2 * 100, 1), p < 0.0001 ? "< 0.0001" : nf(p, 4), nf(dHat, 2), sig ? "ялгаа бий" : "ялгаа батлагдаагүй"]);
    X.result(`<b>${TST[tk()][0]}:</b> ${n} шүүгчээс <b>${x}</b> зөв хариулав (${nf(pc2 * 100, 1)} %, санамсаргүй таамаглалын түвшин ${nf(pg() * 100, 1)} %). ` +
      `Нэг талт биномиал: p = ${p < 0.0001 ? "< 0.0001" : nf(p, 4)}; α = ${nf(al(), 2)}-д эгзэгтэй тоо x<sub>крит</sub> = ${sess.c}. <b>${sig ? "Хоёр дээжийн хооронд мэдэгдэхүйц ялгаа бий" : "Ялгаа статистикийн хувьд батлагдсангүй"}</b>. ` +
      `Ялгаж чадсан хувь p<sub>d</sub> = ${nf(pd * 100, 1)} % (95 % дээд хязгаар ${nf(pdU * 100, 1)} %), Терстоны d′ = <b>${nf(dHat, 2)}</b> (бодит ${nf(dT(), 2)}). ` +
      `Энэ n-д тестийн хүч (1 − β) = ${nf(sess.pow * 100, 1)} % — ${sess.pow < 0.8 ? "80 %-иас бага: шүүгчийн тоог нэмэх эсвэл илүү мэдрэг тест (2-AFC) сонгох" : "хангалттай"}.`);
    codeScr.set([panel2.slice(0, 3).map((q) => q.code).join("  "), "кодлосон дээж"]);
    setChart(); dirty = true;
  }
  function powerCurve() {
    const n = nn(), c = crit(n, al()), A = [], B = [], C = [];
    for (let d = 0; d <= 2.6; d += 0.05) { const pc = pcOf(d); let b2 = 0; for (let k2 = 0; k2 < c; k2++) b2 += bpmf(n, k2, pc);
      A.push([d, clamp(1 - b2, 0, 1)]);
      const n2 = Math.min(120, n * 2), c2 = crit(n2, al()); let b3 = 0; for (let k2 = 0; k2 < c2; k2++) b3 += bpmf(n2, k2, pc); B.push([d, clamp(1 - b3, 0, 1)]);
      const n3 = Math.max(12, Math.round(n / 2)), c3 = crit(n3, al()); let b4 = 0; for (let k2 = 0; k2 < c3; k2++) b4 += bpmf(n3, k2, pc); C.push([d, clamp(1 - b4, 0, 1)]); }
    let need = 0; for (let m = 12; m <= 200; m += 2) { const cm = crit(m, al()); let b2 = 0; for (let k2 = 0; k2 < cm; k2++) b2 += bpmf(m, k2, pcOf(dT())); if (1 - b2 >= 0.8) { need = m; break; } }
    X.step(2); X.row(["Хүчний шинжилгээ", n, "—", nf(pcOf(dT()) * 100, 1), nf(al(), 2), nf(dT(), 2), need ? `80 % хүчинд n = ${need}` : "n > 200 шаардана"]);
    X.result(`<b>Хүч чадлын шинжилгээ (${TST[tk()][0]}):</b> d′ = ${nf(dT(), 2)} үед p<sub>c</sub> = ${nf(pcOf(dT()) * 100, 1)} %. n = ${n}, α = ${nf(al(), 2)}-д эгзэгтэй тоо ${c}, хүч ${nf((() => { let b2 = 0; for (let k2 = 0; k2 < c; k2++) b2 += bpmf(n, k2, pcOf(dT())); return (1 - b2) * 100; })(), 1)} %. ` +
      `<b>80 % хүчинд ${need ? "n = " + need : "200-аас олон"} шүүгч</b> шаардагдана. Гурвалжин тест нь таамаглалын түвшин бага (1/3) ч нэг шүүгчийн мэдээлэл 2-AFC-ээс бага — ижил d′-д 2-AFC илүү цөөн шүүгчээр хүрнэ.`);
    lc(X, { x: "Бодит ялгаа d′", y: "Тестийн хүч (1 − β)", xr: [0, 2.6], yr: [0, 1.02],
      series: [{ n: `n = ${n}`, c: "#2563eb" }, { n: `n = ${Math.min(120, n * 2)}`, c: "#16a34a" }, { n: `n = ${Math.max(12, Math.round(n / 2))}`, c: "#94a3b8" }],
      lines: [{ y: 0.8, n: "0.80", c: "#dc2626" }, { x: +dT().toFixed(2), n: "бодит d′", c: "#f59e0b" }] });
    X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, C); dirty = true;
  }
  function simTest() {
    if (!sess) { X.note("Эхлээд панелийн сессийг ажиллуулна уу", true); return; }
    const n = sess.n, x = sess.x, pdMax = pdm(), pcMax = pg() + pdMax * (1 - pg());
    let cSim = -1; for (let k2 = 0; k2 <= n; k2++) { let s = 0; for (let j = 0; j <= k2; j++) s += bpmf(n, j, pcMax); if (s > 0.2) { cSim = k2 - 1; break; } }
    const ok = x <= cSim;
    score = clamp(Math.round((ok ? 70 : 40) + (sess.pow >= 0.8 ? 30 : sess.pow * 30)), 0, 100); X.step(3);
    X.row(["Ижил төстэй байдал", n, x, nf(pdMax * 100, 0) + " %", "β = 0.20", cSim < 0 ? "—" : cSim, ok ? "ижил гэж үзнэ" : "ижил гэж батлагдаагүй"]);
    X.result(`<b>Ижил төстэй байдлын тест (similarity):</b> «ялгаж чадах хувь p<sub>d</sub> нь ${nf(pdMax * 100, 0)} %-иас бага» гэдгийг батлах зорилт, β = 0.20. Энэ тохиолдолд зөв хариултын тоо ≤ ${cSim < 0 ? "боломжгүй" : cSim} байх ёстой; ажиглагдсан x = ${x} → <b>${ok ? "дээжүүд ижил төстэй гэж дүгнэнэ" : "ижил төстэй гэж дүгнэх үндэслэлгүй"}</b>. ` +
      `Анхаар: «ялгаа батлагдаагүй» гэдэг нь «ижил» гэсэн үг биш — ижил төстэй байдлыг тусад нь, хангалттай хүчтэй (ихэвчлэн n ≥ 60) тестээр батална. <b>Оноо ${score}/100</b>.`);
    dirty = true;
  }
  function setChart() {
    if (P.cv === "pow") { powerCurveQuiet(); return; }
    lc(X, { x: "Бодит ялгаа d′", y: "Зөв хариултын хувь p_c", xr: [0, 2.6], yr: [0, 1.02], type: "both",
      series: [{ n: "Психометрийн функц", c: "#2563eb" }, { n: "Ажиглалт", c: "#e11d48" }],
      lines: [{ y: pg(), n: "таамаглал p_g", c: "#94a3b8" }].concat(sess ? [{ y: +sess.pc2.toFixed(3), n: "энэ панель", c: "#16a34a" }] : []) });
    const A = []; for (let d = 0; d <= 2.6; d += 0.05) A.push([d, pcOf(d)]);
    X.plotSet(0, A); X.plotSet(1, hist);
  }
  function powerCurveQuiet() {
    const n = nn(), c = crit(n, al()), A = [];
    for (let d = 0; d <= 2.6; d += 0.05) { const pc = pcOf(d); let b2 = 0; for (let k2 = 0; k2 < c; k2++) b2 += bpmf(n, k2, pc); A.push([d, clamp(1 - b2, 0, 1)]); }
    lc(X, { x: "Бодит ялгаа d′", y: "Тестийн хүч", xr: [0, 2.6], yr: [0, 1.02], series: [{ n: `n = ${n}`, c: "#2563eb" }], lines: [{ y: 0.8, n: "0.80", c: "#dc2626" }, { x: +dT().toFixed(2), n: "d′", c: "#f59e0b" }] });
    X.plotSet(0, A);
  }
  function drawPanel() {
    const n = nn(), c = crit(n, al());
    const rows = [["Тест", TST[tk()][0]], ["Тохиолдол", CASE[pickKey(CASE, P.cs, "salt")][0]],
      ["Шүүгч n · α", `${n} · ${nf(al(), 2)}`], ["Таамаглал p_g · x крит", `${nf(pg(), 3)} · ${c}`],
      ["Бодит d′ (нуугдмал)", nf(dT(), 2)], ["Хүлээгдэх p_c", nf(pcOf(dT()) * 100, 1) + " %"],
      ["Сессийн үр дүн", sess ? `${sess.x}/${sess.n} → p = ${sess.p < 1e-4 ? "<0.0001" : nf(sess.p, 4)}` : "—", sess ? (sess.sig ? "#4ade80" : "#fbbf24") : "#64748b"],
      ["d′ (тооцсон) · хүч", sess ? `${nf(sess.dHat, 2)} · ${nf(sess.pow * 100, 0)} %` : "—"]];
    board(pnl.scr, { t: "ЯЛГАХ МЭДРЭХҮЙН ТЕСТ", s: `${NB} кабин`, rows, kw: 0.5,
      msg: job ? `Панель ажиллаж байна: ${job.i}/${job.n}` : sess ? (sess.sig ? "Ялгаа мэдэгдэхүйц" : "Ялгаа батлагдаагүй") : "Панелийн сессийг эхлүүл",
      mc: job ? "#38bdf8" : sess ? (sess.sig ? "#4ade80" : "#fbbf24") : "#93c5fd" });
  }

  return {
    title: "Хүнсний мэдрэхүйн ялгах тест: гурвалжин, дуо-трио, 2-AFC ба панелийн статистик",
    goal: "Жор, нийлүүлэгч, технологи өөрчлөхөд хэрэглэгч ялгааг мэдрэх эсэхийг <b>ялгах тестээр</b> шалгах: тестийн төрөл, шүүгчийн тоо, α-г сонгож панелийн сессийг ажиллуулж, <b>нэг талт биномиал</b> шинжилгээ, <b>p<sub>d</sub></b> ба түүний дээд хязгаар, <b>Терстоны d′</b>, тестийн <b>хүч (1 − β)</b>-ийг тооцох; шаардагдах шүүгчийн тоог хүчний муруйгаар тогтоож, ижил төстэй байдлын тестийг зөв хэрэглэх.",
    kit: ["Мэдрэхүйн 6 кабин, улаан гэрэлтүүлэг, цагаан шуугиан", "3 оронтой санамсаргүй кодтой аяга, таваг", "Амны амт саармагжуулах ус, давсгүй жигнэмэг", "Үнэлгээний маягт, санамсаргүй дараалал (балансласан)", "Шүүгчийн сургалт ба сонголтын бүртгэл"],
    theory: "<p><b>Ялгах тестүүд:</b> гурвалжин — 3 дээжээс ялгаатайг нь (p<sub>g</sub> = 1/3); дуо-трио — лавлахтай ижлийг нь (1/2); 2-AFC — заасан шинжээр илүүг нь (1/2).</p>" +
      "<p><b>Статистик:</b> нэг талт биномиал p = P(X ≥ x | p<sub>g</sub>). Эгзэгтэй тоо — p ≤ α болох хамгийн бага x. Ялгаж чадсан хувь p<sub>d</sub> = (p<sub>c</sub> − p<sub>g</sub>)/(1 − p<sub>g</sub>).</p>" +
      "<p><b>Терстоны загвар:</b> d′ — хоёр дээжийн мэдрэхүйн тархалтын зайг стандарт хазайлтаар илэрхийлнэ. 2-AFC: p<sub>c</sub> = Φ(d′/√2); дуо-трио: p<sub>c</sub> = 1 − Φ(d′/√2) − Φ(d′/√6) + 2Φ(d′/√2)Φ(d′/√6); гурвалжин: p<sub>c</sub> = 2∫φ(z)[Φ(−z√3 + d′√(2/3)) + Φ(−z√3 − d′√(2/3))]dz. d′ нь тестийн аргаас үл хамаарах хэмжүүр тул аргуудыг харьцуулж болно.</p>" +
      "<p><b>Хүч:</b> 1 − β = P(X ≥ x<sub>крит</sub> | p<sub>c</sub>(d′)). ISO 4120-ийн хавсралтад n-ийг α, β, p<sub>d</sub>-ээр сонгоно. <b>Ижил төстэй байдлын тест</b> нь «p<sub>d</sub> ≤ p<sub>d,макс</sub>» гэдгийг батлах эсрэг зорилттой — «ялгаа олдсонгүй» нь ижил гэсэн утгагүй.</p>",
    safety: "Шүүгчдийн хүнсний харшлыг урьдчилан бүртгэж, харшлын мэдээллийг дээж тус бүрд шалгана. Дээж нь хүний хэрэглээнд тэнцэх (ХАБЭА, GMP) нөхцөлд бэлтгэгдсэн байх ёстой; эргэлзээтэй, хугацаа дууссан, микробиологийн эрсдэлтэй дээжийг амтлуулахгүй. Шүүгч бүрийн оролцоо сайн дурын, бичгээр зөвшөөрсөн байна. Кабинд хоол идэх, утас хэрэглэхийг хориглоно.",
    steps: ["Тестийн төрөл, шүүгчийн тоо, α-г сонгох", "Панелийн сессийг ажиллуулж зөв хариултыг тоолох", "Хүчний муруйгаар шаардагдах n-ийг тогтоох", "Шаардлагатай бол ижил төстэй байдлын тестээр дүгнэх"],
    params: [
      { k: "tst", n: "Тестийн төрөл", opts: Object.entries(TST).map(([k, v]) => [k, v[0]]), v: "tri" },
      { k: "cs", n: "Судлах өөрчлөлт", opts: Object.entries(CASE).map(([k, v]) => [k, v[0]]), v: "salt" },
      { k: "d", n: "Бодит ялгаа d′ (нуугдмал)", min: 0, max: 3, step: 0.05, v: 1.1 },
      { k: "n", n: "Шүүгчийн тоо n", min: 12, max: 120, step: 2, v: 36 },
      { k: "al", n: "Ач холбогдлын түвшин α", min: 0.01, max: 0.2, step: 0.01, v: 0.05 },
      { k: "pdm", n: "Ижил төстэй байдлын p_d дээд", u: "%", min: 5, max: 50, step: 5, v: 20 },
      { k: "cv", n: "График", opts: [["psy", "Психометрийн функц"], ["pow", "Хүчний муруй"]], v: "psy" },
    ],
    actions: [{ k: "run", n: "Панелийн сесс явуулах", pri: true, icon: "play" }, { k: "pow", n: "Хүчний шинжилгээ (n сонгох)", icon: "chart" },
      { k: "sim", n: "Ижил төстэй байдлын тест", icon: "check" }, { k: "new", n: "Шинэ панель", icon: "shuffle" }],
    chart: { x: "d′", y: "p_c", series: [{ n: "Психометр", c: "#2563eb" }] },
    cols: ["Үйлдэл", "n", "Зөв x", "p_c, %", "p утга / α", "d′", "Дүгнэлт"],
    view: { pos: [0, 6.0, 9.6], target: [0, 1.2, -0.3] },
    reset() { seed = newSeed(); sess = null; panel2 = []; hist = []; score = null; job = null; tintAll(X, cups, NCU, "#fef3c7"); codeScr.set("ялгах тест"); X.clearRows(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "cs") X.setParam("d", CASE[pickKey(CASE, P.cs, "salt")][1]); if (k === "tst" || k === "cs") { hist = []; sess = null; } setChart(); dirty = true; X.step(0); },
    onAction(k) {
      if (k === "run") { if (job) return; job = { i: 0, n: NB, t: 0 }; }
      else if (k === "pow") powerCurve();
      else if (k === "sim") simTest();
      else if (k === "new") { seed = newSeed(); sess = null; hist = []; score = null; tintAll(X, cups, NCU, "#fef3c7"); X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) { job.t += dt;
        const k = Math.min(NB, Math.floor(job.t / 0.35));
        while (job.i < k) { const i = job.i, r = rng(seed ^ Math.imul(i + 1, 0x2545f491)), odd = (r() * 3) | 0;
          for (let j = 0; j < 3; j++) cups.setColorAt(i * 3 + j, X.col(tk() === "afc" && j === 2 ? "#e2e8f0" : j === odd ? "#fde68a" : "#fef3c7"));
          jm.setColorAt(i, X.col("#60a5fa")); job.i++; }
        if (cups.instanceColor) cups.instanceColor.needsUpdate = true; if (jm.instanceColor) jm.instanceColor.needsUpdate = true;
        if (job.t > 0.35 * NB + 0.5) { job = null; runSession(); } }
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const r = [["Тест", TST[tk()][0].split(" ")[0]], ["p_g", nf(pg(), 3)], ["Эгзэгтэй x", crit(nn(), al())], ["Хүлээгдэх p_c", nf(pcOf(dT()) * 100, 1), "%"]];
      if (sess) r.push(["Зөв хариулт", `${sess.x}/${sess.n}`], ["p утга", sess.p < 1e-4 ? "< 0.0001" : nf(sess.p, 4)], ["d′ (тооцсон)", nf(sess.dHat, 2)], ["Хүч", nf(sess.pow * 100, 0), "%"]);
      if (score != null) r.push(["Оноо", score, "/100"]); return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, sess: sess ? { n: sess.n, x: sess.x } : null, hist: hist.slice(-30), score }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = sseed(s.seed, seed); score = s.score == null ? null : num(s.score, 0, 100, 0);
      hist = Array.isArray(s.hist) ? s.hist.slice(-30).filter(Array.isArray).map((p) => [num(p[0], 0, 6, 0), num(p[1], 0, 1, 0)]) : [];
      if (s.sess && typeof s.sess === "object") { const n = iclamp(num(s.sess.n, 1, 300, 36), 301) || 1, x = iclamp(num(s.sess.x, 0, n, 0), n + 1);
        const pc2 = x / n, p = bUp(n, x, pg()), c = crit(n, al()); let b2 = 0; for (let k2 = 0; k2 < c; k2++) b2 += bpmf(n, k2, pcOf(dT()));
        sess = { n, x, p, pc2, pd: clamp((pc2 - pg()) / (1 - pg()), 0, 1), pdU: 0, dHat: dOf(Math.max(pg() + 1e-4, pc2)), c, sig: x >= c, pow: 1 - b2 }; }
      setChart(); dirty = true;
    },
    dispose() { disp(cupM, judgeM, wallM, cups.geometry, jm.geometry); },
  };
};

/* ======================= shelf — хурдасгасан хадгалалт, Аррениус, хугацааны таамаг ======================= */
M.shelf = (X) => {
  const P = X.p;
  // [нэр, үзүүлэлт, нэгж, эрэмбэ (0/1), C0, төгсгөл, k₆₀ (лавлах 60 °C), Ea кЖ/моль, буурах эсэх]
  const PRD = { juice: ["Жимсний шүүс (асептик)", "С аминдэм", "мг/100 мл", 1, 42, 21, 0.085, 62, 1],
    oil: ["Наранцэцгийн тос", "Хэт исэлдлийн тоо", "мэкв O₂/кг", 0, 1.2, 10, 1.55, 48, 0],
    milk: ["Хуурай сүү", "Шилжсэн лизин (өнгө ΔE)", "ΔE", 0, 0.4, 3.0, 0.62, 108, 0],
    snack: ["Шарсан самар", "Гексанал", "мг/кг", 0, 0.3, 5.0, 1.1, 85, 0] };
  const R = 8.314, pr = () => PRD[pickKey(PRD, P.prd, "juice")];
  const TS = () => [num(P.T1, 20, 45, 30), num(P.T2, 30, 55, 40), num(P.T3, 40, 65, 50)];
  const kOf = (Tc) => pr()[6] * Math.exp(-pr()[7] * 1000 / R * (1 / (Tc + 273.15) - 1 / 333.15));
  const valAt = (Tc, t) => { const p = pr(), k = kOf(Tc); return p[3] === 1 ? (p[8] ? p[4] * Math.exp(-k * t) : p[4] * Math.exp(k * t)) : (p[8] ? p[4] - k * t : p[4] + k * t); };
  const lifeAt = (Tc) => { const p = pr(), k = Math.max(1e-9, kOf(Tc)); return p[3] === 1 ? Math.abs(Math.log(p[5] / p[4]) / k) : Math.abs((p[5] - p[4]) / k); };
  let seed = 1, data = [[], [], []], fits = null, arr = null, pred = null, job = null, real = null, dirty = true, order = 1;
  const g10 = gate(8);
  const tStore = () => num(P.Ts, 0, 30, 20), dMax = () => num(P.days, 10, 120, 60), ival = () => num(P.iv, 2, 20, 7);

  /* ---- 3D: 3 инкубацийн камер ---- */
  const CX = [-3.4, 0, 3.4], chm = [], chSc = [], chM = [];
  for (let i = 0; i < 3; i++) {
    const g = new T.Group(); g.position.set(CX[i], 0, 0);
    const body = X.rbox(2.3, 2.6, 1.7, 0.08, "#e2e8f0", { r: 0.6 }); body.position.y = 0; g.add(body);
    const m = own(X, "#60a5fa", { op: 0.25, e: "#60a5fa", ei: 0.2 }); chM.push(m);
    const door = new T.Mesh(new T.BoxGeometry(1.7, 1.9, 0.05), m); door.position.set(0, 1.3, 0.87); g.add(door);
    const sc = X.screen(0.9, 0.3, { px: 280 }); sc.mesh.position.set(0, 2.45, 0.86); g.add(sc.mesh); chSc.push(sc);
    for (let s = 0; s < 3; s++) { const sh = X.box(1.5, 0.04, 1.2, "#cbd5e1"); sh.position.set(0, 0.55 + s * 0.6, 0); g.add(sh); }
    X.g.add(g); chm.push(g);
  }
  const bm = own(X, "#fbbf24", { r: 0.5 }), NBT = 27, bots = imesh(X, new T.CylinderGeometry(0.09, 0.09, 0.3, 10), bm, NBT);
  for (let i = 0; i < NBT; i++) { const c = (i / 9) | 0, s = ((i / 3) | 0) % 3, j = i % 3; put(bots, i, CX[c] + (j - 1) * 0.4, 0.59 + s * 0.6, 0); } bots.instanceMatrix.needsUpdate = true; tintAll(X, bots, NBT, "#fbbf24");
  const bench = X.box(3.0, 0.1, 1.2, "#e2e8f0"); X.add(bench, 0, 0, 2.6);
  const spec = X.device({ w: 1.4, h: 0.7, d: 0.9, color: "#eef2f7", label: "Спектрофотометр", screen: { w: 0.7, h: 0.26, y: 0.48, px: 240 } }); X.add(spec.g, -0.9, 0.1, 2.6);
  const colr = X.device({ w: 1.0, h: 0.6, d: 0.8, color: "#f1f5f9", label: "Өнгө хэмжигч", screen: { w: 0.5, h: 0.2, y: 0.4, px: 200 } }); X.add(colr.g, 1.1, 0.1, 2.6);
  const pnl = panel(X, 5.0, 2.3, 1.6); X.add(pnl.g, 0, 0, -2.6);
  X.label("Хурдасгасан хадгалалтын камерууд", [0, 3.4, 0]);

  function runStudy() { data = [[], [], []]; fits = null; arr = null; pred = null; real = null; job = { t: 0, d: 0 }; X.clearRows(); X.step(0); }
  function sampleDay(d) {
    const r = rng(seed ^ Math.imul(Math.round(d * 10) + 1, 0x9e3779b1)), Tz = TS();
    for (let i = 0; i < 3; i++) { const v = valAt(Tz[i], d) * (1 + 0.025 * r.g()) + 0.02 * r.g();
      data[i].push([d, +Math.max(0, v).toFixed(3)]); }
    X.row([`${d} хоног`, nf(data[0][data[0].length - 1][1], 2), nf(data[1][data[1].length - 1][1], 2), nf(data[2][data[2].length - 1][1], 2), nf(Tz[0], 0) + "/" + nf(Tz[1], 0) + "/" + nf(Tz[2], 0) + " °C", "—", "—"]);
  }
  function fitK() {
    if (data[0].length < 3) { X.note("Өгөгдөл хүрэлцэхгүй — судалгааг ажиллуулна уу", true); return; }
    const o = P.ord === "0" ? 0 : P.ord === "1" ? 1 : pr()[3]; order = o;
    const F = data.map((d) => ols(d.map(([t, v]) => [t, o === 1 ? Math.log(Math.max(1e-6, v)) : v])));
    fits = F.map((f) => ({ k: Math.abs(f.a), r2: f.r2, sa: f.sa, c0: o === 1 ? Math.exp(f.b) : f.b }));
    const Tz = TS();
    fits.forEach((f, i) => X.row([`${o}-р эрэмбэ, ${nf(Tz[i], 0)} °C`, nf(f.k, 5), nf(f.r2, 4), nf(f.c0, 2), "—", "k, 1/хоног", f.r2 > 0.95 ? "тохирно" : "эрэмбэ зөрүүтэй"]));
    X.step(1);
    X.result(`<b>${o}-р эрэмбийн тохируулга:</b> ${fits.map((f, i) => `${nf(Tz[i], 0)} °C: k = ${nf(f.k, 5)} ${o === 1 ? "1/хоног" : pr()[2] + "/хоног"} (R² = ${nf(f.r2, 4)})`).join("; ")}. ` +
      `${Math.min(...fits.map((f) => f.r2)) > 0.95 ? "Шугаман байдал сайн — сонгосон эрэмбэ тохирно." : "R² бага — нөгөө эрэмбийг туршиж үз (0-р: утга шугаман буурна; 1-р: лог нь шугаман)."} ` +
      `Бодит загвар: ${pr()[3]}-р эрэмбэ.`);
    setChart(); dirty = true;
  }
  function fitArr() {
    if (!fits) { X.note("Эхлээд k-г тохируулна уу", true); return; }
    const Tz = TS(), pts = fits.map((f, i) => [1 / (Tz[i] + 273.15), Math.log(Math.max(1e-12, f.k))]), f = ols(pts);
    const Ea = -f.a * R / 1000, A = Math.exp(f.b), sEa = f.sa * R / 1000;
    const Ts = tStore(), kS = A * Math.exp(-Ea * 1000 / (R * (Ts + 273.15))), life = order === 1 ? Math.abs(Math.log(pr()[5] / pr()[4]) / kS) : Math.abs((pr()[5] - pr()[4]) / kS);
    const q10 = Math.exp(Ea * 1000 / R * (1 / (Ts + 273.15) - 1 / (Ts + 283.15)));
    const tLo = order === 1 ? Math.abs(Math.log(pr()[5] / pr()[4]) / (A * Math.exp(-(Ea - 2 * sEa) * 1000 / (R * (Ts + 273.15))))) : Math.abs((pr()[5] - pr()[4]) / (A * Math.exp(-(Ea - 2 * sEa) * 1000 / (R * (Ts + 273.15)))));
    const tHi = order === 1 ? Math.abs(Math.log(pr()[5] / pr()[4]) / (A * Math.exp(-(Ea + 2 * sEa) * 1000 / (R * (Ts + 273.15))))) : Math.abs((pr()[5] - pr()[4]) / (A * Math.exp(-(Ea + 2 * sEa) * 1000 / (R * (Ts + 273.15)))));
    arr = { Ea, A, r2: f.r2, sEa, q10 }; pred = { Ts, kS, life, lo: Math.min(tLo, tHi), hi: Math.max(tLo, tHi), tru: lifeAt(Ts) };
    X.step(2); X.row(["Аррениус", nf(Ea, 1) + " кЖ/моль", nf(f.r2, 4), nf(q10, 2), nf(Ts, 0) + " °C", nf(life, 0) + " хоног", `${nf(pred.lo, 0)}–${nf(pred.hi, 0)}`]);
    X.result(`<b>Аррениусын шинжилгээ:</b> ln k = ${nf(f.b, 2)} − ${nf(Ea * 1000 / R, 0)}/T, R² = ${nf(f.r2, 4)} → <b>E<sub>a</sub> = ${nf(Ea, 1)} ± ${nf(2 * sEa, 1)} кЖ/моль</b>, Q₁₀ = ${nf(q10, 2)} (${nf(Ts, 0)} °C орчимд). ` +
      `${nf(Ts, 0)} °C-д k = ${nf(kS, 5)} → <b>хадгалах хугацаа ≈ ${nf(life, 0)} хоног</b> (≈ ${nf(life / 30.4, 1)} сар), E<sub>a</sub>-гийн тодорхойгүй байдлаар ${nf(pred.lo, 0)}–${nf(pred.hi, 0)} хоног. ` +
      `Анхаар: ASLT нь механизм (фазын шилжилт, чийгийн нүүдэл, микробын өсөлт) температураас хамаарч өөрчлөгдвөл алдаатай — таамаглалыг бодит хадгалалтаар баталгаажуулна.`);
    setChart(); dirty = true;
  }
  function validate() {
    if (!pred) { X.note("Эхлээд таамаглал гаргана уу", true); return; }
    const err = (pred.life - pred.tru) / pred.tru * 100, ok = Math.abs(err) <= 20;
    X.step(3); X.row(["Бодит хадгалалт", nf(pred.tru, 0) + " хоног", nf(pred.life, 0) + " хоног", nf(err, 1) + " %", nf(pred.Ts, 0) + " °C", ok ? "±20 % дотор" : "гадуур", ok ? "баталгаажлаа" : "дахин судлах"]);
    X.result(`<b>Бодит хугацааны хадгалалттай тулгалт (${nf(pred.Ts, 0)} °C):</b> бодит хугацаа ${nf(pred.tru, 0)} хоног, ASLT-ийн таамаг ${nf(pred.life, 0)} хоног → хазайлт <b>${nf(err, 1)} %</b>. ` +
      `${ok ? "±20 % дотор — ASLT загвар хүчинтэй." : "Хазайлт их: хурдасгасан температурт механизм өөрчлөгдсөн эсвэл эрэмбэ буруу сонгосон байж болно."} ` +
      `Шошгын хугацааг аюулгүйн нөөцтэй (ихэвчлэн таамгийн 70–80 %) тогтоодог — энэ тохиолдолд ${nf(pred.life * 0.75, 0)} хоног санал болгоно.`);
    dirty = true;
  }
  function setChart() {
    if (P.cv === "arr") { const Tz = TS();
      lc(X, { x: "1000/T, 1/K", y: "ln k", type: "both", fit: true, series: [{ n: "ASLT цэгүүд", c: "#2563eb" }, { n: "Хадгалах T", c: "#e11d48" }] });
      if (fits) X.plotSet(0, fits.map((f, i) => [1000 / (Tz[i] + 273.15), Math.log(Math.max(1e-12, f.k))]));
      if (pred) X.plotSet(1, [[1000 / (pred.Ts + 273.15), Math.log(Math.max(1e-12, pred.kS))]]); return; }
    const Tz = TS();
    lc(X, { x: "Хугацаа, хоног", y: `${pr()[1]}, ${pr()[2]}`, type: "both", logy: false,
      series: [{ n: `${nf(Tz[0], 0)} °C`, c: "#16a34a" }, { n: `${nf(Tz[1], 0)} °C`, c: "#f59e0b" }, { n: `${nf(Tz[2], 0)} °C`, c: "#dc2626" }],
      lines: [{ y: pr()[5], n: "төгсгөлийн шалгуур", c: "#0f172a" }] });
    data.forEach((d, i) => X.plotSet(i, d));
  }
  function drawPanel() {
    const Tz = TS(), p = pr();
    const rows = [["Бүтээгдэхүүн", p[0]], ["Үзүүлэлт", `${p[1]} (${p[2]}), ${p[3]}-р эрэмбэ`],
      ["Камерууд", `${nf(Tz[0], 0)} / ${nf(Tz[1], 0)} / ${nf(Tz[2], 0)} °C`], ["Эхлэл → төгсгөл", `${nf(p[4], 2)} → ${nf(p[5], 2)} ${p[2]}`],
      ["Цуглуулсан цэг", `${data[0].length} × 3`], ["k (тохируулсан)", fits ? fits.map((f) => nf(f.k, 4)).join(" / ") : "—"],
      ["Eₐ (Аррениус)", arr ? `${nf(arr.Ea, 1)} кЖ/моль (R² ${nf(arr.r2, 4)})` : "—"], ["Q₁₀", arr ? nf(arr.q10, 2) : "—"],
      ["Таамаглал", pred ? `${nf(pred.life, 0)} хоног @ ${nf(pred.Ts, 0)} °C` : "—", pred ? "#4ade80" : "#64748b"]];
    board(pnl.scr, { t: "ХУРДАСГАСАН ХАДГАЛАЛТЫН СУДАЛГАА (ASLT)", s: `${dMax()} хоног, ${ival()} хоног тутам`, rows, kw: 0.48,
      msg: job ? `Инкубаци: ${Math.round(job.d)} / ${dMax()} хоног` : pred ? `Хадгалах хугацаа ≈ ${nf(pred.life, 0)} хоног` : "Судалгааг эхлүүл", mc: job ? "#38bdf8" : pred ? "#4ade80" : "#93c5fd" });
    chSc.forEach((s, i) => s.set([`${nf(TS()[i], 0)} °C`, job ? `${Math.round(job.d)} хон.` : "бэлэн"]));
  }

  return {
    title: "Хурдасгасан хадгалалтын судалгаа: кинетик эрэмбэ, Аррениус, хадгалах хугацааны таамаг",
    goal: "Гурван өндөр температурын камерт дээжийг хадгалж чанарын үзүүлэлтийн өөрчлөлтийг хэмжин, <b>0 ба 1-р эрэмбийн кинетик</b>-ээр хурдын тогтмол k-г олох; k(T)-г <b>Аррениусын тэгшитгэлээр</b> шинжилж E<sub>a</sub> ба Q₁₀-г тогтоож, хадгалах температурт <b>хугацааны таамаг ба түүний интервал</b> гаргах; таамгийг бодит хугацааны хадгалалттай тулгаж ASLT-ийн хязгаарлалтыг үнэлэх.",
    kit: ["Тогтмол температурын 3 камер (±0.5 °C), чийг хянах", "Спектрофотометр (С аминдэм, DCPIP/2,6-ДХФИФ)", "Өнгө хэмжигч (CIELAB, ΔE)", "Хэт исэлдлийн тоо тодорхойлох иж бүрдэл (ISO 3960)", "Дээжийн ижил савлагаа, хяналтын дээж (−18 °C)"],
    theory: "<p><b>Кинетик:</b> 0-р эрэмбэ dC/dt = ±k → C = C₀ ± kt (өнгө, хэт исэлдэл); 1-р эрэмбэ dC/dt = −kC → ln C = ln C₀ − kt (аминдэм, бичил биетний үхэл).</p>" +
      "<p><b>Аррениус:</b> k = A·exp(−E<sub>a</sub>/RT); ln k = ln A − E<sub>a</sub>/(R·T). Гурван (илүү сайн нь 4) температурын k-г 1/T-ийн эсрэг зурж налалтаас E<sub>a</sub>-г олно.</p>" +
      "<p><b>Q₁₀</b> = k(T+10)/k(T) = exp[E<sub>a</sub>/R·(1/T − 1/(T+10))]. Хүнсний ихэнх химийн урвалд Q₁₀ ≈ 2–3, Майярын бор өнгөнд 3–5.</p>" +
      "<p><b>Хугацаа:</b> t<sub>s</sub> = (C₀ − C<sub>төгс</sub>)/k (0-р) эсвэл ln(C₀/C<sub>төгс</sub>)/k (1-р). Таамаглалын интервалыг E<sub>a</sub>-гийн алдаагаар (±2s) тооцно.</p>" +
      "<p><b>ASLT-ийн хязгаар:</b> өндөр T-д фазын шилжилт (өөх хайлах, шилэн шилжилт), чийгийн нүүдэл, савлагааны нэвчилт өөрчлөгдвөл Аррениусын шугаман байдал алдагдана. Иймд таамаглалыг бодит хугацааны судалгаагаар баталгаажуулж, шошгын хугацааг аюулгүйн нөөцтэй тогтооно. Энэ лаб нь хадгалах нөхцөл (агуулах, амьсгал)-ыг биш, чанарын химийн кинетикийг судална.</p>",
    safety: "Инкубацийн камер халуун — бээлийтэй, дээжийг хямсаагаар авна. Хэт исэлдлийн тоонд хлороформ/цууны хүчлийн холимог хэрэглэдэг — сорох шүүгээнд. Хадгалалтын судалгааны дээжийг амтлахгүй. Камерын температурыг өдөр бүр баталгаажсан термометрээр хянаж бүртгэнэ.",
    steps: ["3 температурын камерт дээжийг байршуулах", "Тогтсон интервалаар дээж авч үзүүлэлтийг хэмжих", "0 эсвэл 1-р эрэмбээр k-г тохируулах", "Аррениусаар Eₐ, Q₁₀-г олж хугацааг таамаглах", "Бодит хугацааны хадгалалттай тулгаж дүгнэх"],
    params: [
      { k: "prd", n: "Бүтээгдэхүүн", opts: Object.entries(PRD).map(([k, v]) => [k, `${v[0]} — ${v[1]}`]), v: "juice" },
      { k: "T1", n: "1-р камер", u: "°C", min: 20, max: 45, step: 1, v: 30 }, { k: "T2", n: "2-р камер", u: "°C", min: 30, max: 55, step: 1, v: 40 },
      { k: "T3", n: "3-р камер", u: "°C", min: 40, max: 65, step: 1, v: 50 },
      { k: "Ts", n: "Хадгалах температур", u: "°C", min: 0, max: 30, step: 1, v: 20 },
      { k: "days", n: "Судалгааны үргэлжлэл", u: "хоног", min: 10, max: 120, step: 5, v: 60 },
      { k: "iv", n: "Дээж авах интервал", u: "хоног", min: 2, max: 20, step: 1, v: 7 },
      { k: "ord", n: "Кинетикийн эрэмбэ", opts: [["auto", "Автомат (загвараар)"], ["0", "0-р эрэмбэ"], ["1", "1-р эрэмбэ"]], v: "auto" },
      { k: "cv", n: "График", opts: [["kin", "Кинетикийн муруй"], ["arr", "Аррениусын график"]], v: "kin" },
    ],
    actions: [{ k: "run", n: "Судалгааг ажиллуулах", pri: true, icon: "play" }, { k: "fit", n: "k-г тохируулах", icon: "chart" },
      { k: "arr", n: "Аррениус + таамаглал", icon: "calc" }, { k: "val", n: "Бодит хадгалалттай тулгах", icon: "check" }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Хугацаа, хоног", y: "Үзүүлэлт", type: "both", series: [{ n: "30 °C", c: "#16a34a" }, { n: "40 °C", c: "#f59e0b" }, { n: "50 °C", c: "#dc2626" }] },
    cols: ["Алхам", "1-р камер", "2-р камер", "3-р камер", "Нөхцөл", "Үр дүн", "Тэмдэглэл"],
    view: { pos: [0, 6.6, 10.6], target: [0, 1.4, 0.2] },
    reset() { seed = newSeed(); data = [[], [], []]; fits = null; arr = null; pred = null; job = null; real = null; chM.forEach((m) => (m.emissiveIntensity = 0.2)); X.clearRows(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k !== "cv") { if (k === "prd") { data = [[], [], []]; fits = null; arr = null; pred = null; X.clearRows(); X.result(null); } } setChart(); dirty = true; },
    onAction(k) {
      if (k === "run") { if (job) return; runStudy(); }
      else if (k === "fit") fitK();
      else if (k === "arr") fitArr();
      else if (k === "val") validate();
      else if (k === "new") { seed = newSeed(); data = [[], [], []]; fits = null; arr = null; pred = null; X.clearRows(); X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) { job.t += dt; const speed = dMax() / 6; const nd = Math.min(dMax(), job.t * speed);
        const nextD = data[0].length * ival();
        if (nd >= nextD && nextD <= dMax()) { sampleDay(nextD); dirty = true; }
        job.d = nd;
        chM.forEach((m, i) => (m.emissiveIntensity = 0.2 + 0.25 * Math.abs(Math.sin(job.t * 2 + i))));
        const fr = clamp(nd / Math.max(1, dMax()), 0, 1);
        for (let i = 0; i < NBT; i++) { const c = (i / 9) | 0, v = valAt(TS()[c], nd), p = pr(), t = clamp(p[8] ? 1 - v / p[4] : (v - p[4]) / Math.max(1e-6, p[5] - p[4]), 0, 1);
          bots.setColorAt(i, X.col(t < 0.33 ? "#fbbf24" : t < 0.66 ? "#d97706" : "#92400e")); }
        if (bots.instanceColor) bots.instanceColor.needsUpdate = true; void fr;
        if (nd >= dMax()) { job = null; chM.forEach((m) => (m.emissiveIntensity = 0.2)); X.note(`${dMax()} хоногийн судалгаа дууслаа — k-г тохируул`); setChart(); dirty = true; } }
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const r = [["Үзүүлэлт", pr()[1]], ["Цуглуулсан цэг", data[0].length]];
      if (fits) r.push(["k (1/2/3)", fits.map((f) => nf(f.k, 4)).join(" / ")]);
      if (arr) r.push(["Eₐ", nf(arr.Ea, 1), "кЖ/моль"], ["Q₁₀", nf(arr.q10, 2)]);
      if (pred) r.push(["Хадгалах хугацаа", nf(pred.life, 0), "хоног"]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, data: data.map((d) => d.slice(-40)), fits, arr, pred, order }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = sseed(s.seed, seed); order = s.order === 0 ? 0 : 1;
      if (Array.isArray(s.data) && s.data.length === 3) data = s.data.map((d) => Array.isArray(d) ? d.slice(-40).filter(Array.isArray).map((p) => [num(p[0], 0, 1e4, 0), num(p[1], 0, 1e5, 0)]) : []);
      fits = Array.isArray(s.fits) && s.fits.length === 3 ? s.fits.map((f) => ({ k: num(f?.k, 0, 1e4, 0), r2: num(f?.r2, 0, 1, 0), sa: 0, c0: num(f?.c0, 0, 1e5, 0) })) : null;
      arr = s.arr && typeof s.arr === "object" ? { Ea: num(s.arr.Ea, 0, 500, 0), A: num(s.arr.A, 0, 1e30, 1), r2: num(s.arr.r2, 0, 1, 0), sEa: num(s.arr.sEa, 0, 500, 0), q10: num(s.arr.q10, 0, 100, 1) } : null;
      pred = s.pred && typeof s.pred === "object" ? { Ts: num(s.pred.Ts, -40, 60, 20), kS: num(s.pred.kS, 0, 1e4, 0), life: num(s.pred.life, 0, 1e5, 0), lo: num(s.pred.lo, 0, 1e5, 0), hi: num(s.pred.hi, 0, 1e5, 0), tru: num(s.pred.tru, 0, 1e5, 0) } : null;
      setChart(); dirty = true;
    },
    dispose() { disp(bm, chM, bots.geometry); },
  };
};

/* ======================= risk — тоон эрсдэлийн үнэлгээ: Монте-Карло өртөлт, MOE, матриц ======================= */
M.risk = (X) => {
  const P = X.p;
  // [нэр, аналит, нэгж(хүнсэнд), GM, GSD, PF, HBGV (мг/кг м.ж/хоног) | null, BMDL (мг/кг м.ж/хоног) | null, ноцтой байдал 1–5, тайлбар]
  const HZ = { pb: ["Хар тугалга — навчит ногоо", "Pb", "мг/кг", 0.035, 2.2, 0.75, null, 0.00063, 4, "BMDL₀₁ бөөрний нөлөө (EFSA 2010)"],
    cd: ["Кадми — улаан буудайн гурил", "Cd", "мг/кг", 0.048, 1.9, 0.95, 0.000357, null, 4, "TWI 2.5 мкг/кг·м.ж/долоо хоног → хоногт"],
    acr: ["Акриламид — шарсан төмс", "AA", "мг/кг", 0.33, 2.0, 1.0, null, 0.17, 3, "BMDL₁₀ хавдрын нөлөө, MOE ≥ 10000"],
    afm: ["Афлатоксин M₁ — шингэн сүү", "AFM₁", "мкг/кг", 0.018, 2.6, 1.0, null, 0.00025, 5, "BMDL₁₀ (мкг/кг·м.ж/хоног нэгжээр)"] };
  const POP = { ad: ["Насанд хүрэгч", 70, 1], ch: ["Хүүхэд 3–9 нас", 25, 1], hi: ["Их хэрэглэгч (P95)", 70, 1.9] };
  const IR = { pb: 85, cd: 190, acr: 60, afm: 230 };                 // г/хоног дундаж хэрэглээ (сургалтын утга)
  const hz = () => HZ[pickKey(HZ, P.hz, "pb")], pop = () => POP[pickKey(POP, P.pop, "ad")];
  const NIT = () => iclamp(num(P.n, 1000, 20000, 5000), 20001) || 1000;
  let seed = 1, mc = null, job = null, sens = null, dirty = true, scen = [];
  const g10 = gate(8);
  const pctl = (a, q) => { if (!a.length) return NaN; const s = Float64Array.from(a).sort(), i = clamp(q * (s.length - 1), 0, s.length - 1), lo = Math.floor(i); return lerp(s[lo], s[Math.min(s.length - 1, lo + 1)], i - lo); };
  function rank(a) { const idx = Array.from(a.keys()).sort((p, q) => a[p] - a[q]), r = new Float64Array(a.length); let i = 0;
    while (i < idx.length) { let j = i; while (j + 1 < idx.length && a[idx[j + 1]] === a[idx[i]]) j++; const rr2 = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k]] = rr2; i = j + 1; } return r; }
  function spearman(a, b) { const ra = rank(a), rb = rank(b), n = a.length, m = (n + 1) / 2; let sa = 0, sb = 0, sab = 0;
    for (let i = 0; i < n; i++) { const da = ra[i] - m, db = rb[i] - m; sa += da * da; sb += db * db; sab += da * db; } return sab / Math.max(1e-9, Math.sqrt(sa * sb)); }

  /* ---- 3D: дээжийн ширээ ба үнэлгээний станц ---- */
  const tbl = X.box(4.6, 0.1, 1.8, "#e2e8f0"); X.add(tbl, -2.4, 0.9, 0.6);
  [[-2.1, -0.75], [2.1, -0.75], [-2.1, 0.75], [2.1, 0.75]].forEach(([x, z]) => X.add(X.cyl(0.055, 0.055, 0.9, "#94a3b8", { m: 0.6 }), -2.4 + x, 0, 0.6 + z));
  const sm = own(X, "#86efac", { r: 0.6 }), NS = 24, items = imesh(X, new T.SphereGeometry(0.13, 10, 8), sm, NS);
  for (let i = 0; i < NS; i++) put(items, i, -4.3 + (i % 8) * 0.52, 1.1, 0.15 + Math.floor(i / 8) * 0.45, 1, 0.8, 1); items.instanceMatrix.needsUpdate = true;
  const scale2 = X.device({ w: 1.1, h: 0.4, d: 0.9, color: "#f1f5f9", screen: { w: 0.6, h: 0.18, y: 0.3, px: 200 } }); X.add(scale2.g, -0.6, 1.0, 0.6);
  const mon = X.monitor({ w: 4.4, h: 2.6 }); X.add(mon.g, 2.6, 0, -0.6, -0.35);
  const pnl = panel(X, 4.2, 2.2, 1.4); X.add(pnl.g, -2.8, 0, -2.4, 0.25);
  X.label("Хэрэглээний судалгааны дээж", [-2.4, 2.0, 0.6]); X.label("Эрсдэлийн үнэлгээний станц", [2.6, 3.6, -0.6]);
  const MAT = ["Маш бага", "Бага", "Дунд", "Өндөр", "Маш өндөр"];

  function runMC() { mc = null; sens = null; job = { i: 0, n: NIT(), E: null, C: null, I: null, B: null, r: rng(seed ^ 0x51a9) }; dirty = true; X.step(1); }
  function finishMC() {
    const E = job.E, n = job.n, h = hz();
    const arr2 = Array.from(E), p50 = pctl(arr2, 0.5), p95 = pctl(arr2, 0.95), p99 = pctl(arr2, 0.99), mn = mean(arr2);
    const hb = h[6], bm2 = h[7];
    const exc = hb ? arr2.filter((v) => v > hb).length / n * 100 : 0;
    const moe50 = bm2 ? bm2 / Math.max(1e-12, p50) : null, moe95 = bm2 ? bm2 / Math.max(1e-12, p95) : null;
    mc = { n, mn, p50, p95, p99, exc, moe50, moe95, E, C: job.C, I: job.I, B: job.B };
    scen.push({ pop: pop()[0], p95, moe95, exc }); if (scen.length > 6) scen.shift();
    X.step(2);
    X.row([`Монте-Карло ${n}`, pop()[0], sci(mn, 2), sci(p50, 2), sci(p95, 2), hb ? nf(exc, 1) + " %" : "—", moe95 ? nf(moe95, 0) : "—"]);
    const lim = h[1] === "AA" ? 10000 : h[1] === "AFM₁" ? 10000 : 10;
    X.result(`<b>${h[0]} — ${pop()[0]} (${n} давталт):</b> өртөлтийн дундаж ${sci(mn, 2)}, P50 ${sci(p50, 2)}, <b>P95 ${sci(p95, 2)}</b>, P99 ${sci(p99, 2)} ${h[2] === "мкг/кг" ? "мкг" : "мг"}/кг·м.ж/хоног. ` +
      (hb ? `Эрүүл мэндийн зааварчилсан утга (HBGV) ${sci(hb, 2)} — P95 нь түүний <b>${nf(p95 / hb * 100, 0)} %</b>, хүн амын <b>${nf(exc, 1)} %</b> хэтэрч байна. ` : "") +
      (bm2 ? `BMDL = ${sci(bm2, 2)} → <b>MOE(P95) = ${nf(moe95, 0)}</b> (шалгуур ≥ ${grpN(lim)}). ${moe95 >= lim ? "Нийтийн эрүүл мэндийн бага ач холбогдолтой." : "<b>Эрүүл мэндийн санаа зовоосон түвшин</b> — эрсдэлийг бууруулах арга хэмжээ шаардана."} ` : "") +
      `${h[9]}. Энэ нь цэгэн биш <b>магадлалын</b> үнэлгээ: концентраци (лог-хэвийн), хэрэглээ, биеийн жин тус бүрийн хэлбэлзлийг нэгтгэв.`);
    setChart(); dirty = true;
  }
  const grpN = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  function doSens() {
    if (!mc) { X.note("Эхлээд Монте-Карло ажиллуулна уу", true); return; }
    const rc = spearman(mc.C, mc.E), ri = spearman(mc.I, mc.E), rb = spearman(mc.B, mc.E);
    const tot = Math.abs(rc) + Math.abs(ri) + Math.abs(rb);
    sens = { rc, ri, rb, cc: rc * rc / Math.max(1e-9, rc * rc + ri * ri + rb * rb) * 100 };
    X.step(3); X.row(["Мэдрэг чанар", "Спирмен", nf(rc, 3), nf(ri, 3), nf(rb, 3), nf(tot, 2), Math.abs(rc) > Math.abs(ri) ? "концентраци тодорхойлогч" : "хэрэглээ тодорхойлогч"]);
    X.result(`<b>Мэдрэг чанарын шинжилгээ (Спирменийн эрэмбийн корреляц):</b> концентраци ρ = ${nf(rc, 3)}, хэрэглээ ρ = ${nf(ri, 3)}, биеийн жин ρ = ${nf(rb, 3)}. ` +
      `Хувьсах байдлын <b>${nf(sens.cc, 0)} %</b> нь концентрацийн хэлбэлзлээс. ${Math.abs(rc) > Math.abs(ri) ? "Эрсдэлийг бууруулахад хамгийн үр дүнтэй нь <b>бохирдлын түвшинг бууруулах</b> (түүхий эдийн хяналт, боловсруулалтын коэффициент)." : "Хэрэглээний хэлбэлзэл давамгайлж байна — их хэрэглэгчийн бүлэгт чиглэсэн зөвлөмж илүү үр дүнтэй."} Биеийн жингийн сөрөг ρ нь жин бага хүнд өртөлт өндөр гэсэн үг (хүүхдийн бүлэг эмзэг).`);
    setChart(); dirty = true;
  }
  function matrix() {
    if (!mc) { X.note("Эхлээд Монте-Карло ажиллуулна уу", true); return; }
    const h = hz(), sev = h[8];
    const lk = mc.exc > 10 ? 5 : mc.exc > 1 ? 4 : mc.exc > 0.1 ? 3 : mc.moe95 != null ? (mc.moe95 < 100 ? 4 : mc.moe95 < 1000 ? 3 : mc.moe95 < 10000 ? 2 : 1) : 2;
    const sc = sev * lk, lvl = sc >= 16 ? "Маш өндөр" : sc >= 10 ? "Өндөр" : sc >= 5 ? "Дунд" : "Бага";
    X.step(4); X.row(["Эрсдэлийн матриц", h[1], `ноцтой ${sev}`, `магадлал ${lk}`, sc, lvl, sc >= 10 ? "арга хэмжээ шаардана" : "хяналтад"]);
    X.result(`<b>Эрсдэлийн матриц (5 × 5):</b> ноцтой байдал <b>${sev}</b> (${MAT[sev - 1]}) × магадлал <b>${lk}</b> (${MAT[lk - 1]}) = <b>${sc} — ${lvl}</b>. ` +
      `${sc >= 10 ? "Эрсдэлийн менежментийн арга хэмжээ (дээд хэмжээ тогтоох, түүхий эдийн сонголт, боловсруулалтын өөрчлөлт, хэрэглэгчийн зөвлөмж) шаардлагатай." : "Одоогийн хяналтын арга хэмжээ хангалттай — тогтмол мониторинг үргэлжилнэ."} ` +
      `Матриц нь тоон үнэлгээг эрэмбэлэх хэрэгсэл; шийдвэр нь MOE, HBGV-ийн хэтрэлт ба тодорхойгүй байдлын шинжилгээнд тулгуурлана.`);
    dirty = true;
  }
  function setChart() {
    if (!mc) { lc(X, { x: "Өртөлт", y: "Магадлал", series: [{ n: "Тархалт", c: "#2563eb" }] }); return; }
    if (P.cv === "sens" && sens) { bc(X, { x: "Хувьсагч", y: "Спирменийн ρ", yr: [-1, 1], lines: [{ y: 0, n: "", c: "#94a3b8" }] },
      [["Концентраци", +sens.rc.toFixed(3), "#dc2626"], ["Хэрэглээ", +sens.ri.toFixed(3), "#f59e0b"], ["Биеийн жин", +sens.rb.toFixed(3), "#2563eb"]]); return; }
    const a = Float64Array.from(mc.E).sort(), n = a.length, pts = [];
    for (let i = 0; i < 120; i++) { const q = (i + 0.5) / 120, v = a[clamp(Math.round(q * (n - 1)), 0, n - 1)]; pts.push([v, q]); }
    const h = hz(), lines = [{ y: 0.95, n: "P95", c: "#16a34a" }]; if (h[6]) lines.push({ x: +h[6].toPrecision(3), n: "HBGV", c: "#dc2626" });
    lc(X, { x: `Өртөлт, ${h[2] === "мкг/кг" ? "мкг" : "мг"}/кг·м.ж/хоног`, y: "Хуримтлагдсан магадлал", yr: [0, 1.02], series: [{ n: "Өртөлтийн тархалт", c: "#2563eb" }], lines });
    X.plotSet(0, pts);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, h = hz();
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "ӨРТӨЛТИЙН ТАРХАЛТ (МОНТЕ-КАРЛО)", 24, 34, { f: F(24, 800), c: "#93c5fd" });
    txt(c, `${hz()[0]} · ${pop()[0]}`, W - 24, 34, { f: F(18, 700), c: "#94a3b8", a: "right" });
    const L0 = 70, R0 = W - 24, T0 = 62, B0 = H - 150;
    if (mc) {
      const a = Float64Array.from(mc.E).sort(), n = a.length, hi = a[Math.min(n - 1, Math.round(0.995 * (n - 1)))] * 1.05, NBh = 36, hist2 = new Array(NBh).fill(0);
      for (const v of mc.E) hist2[clamp(Math.floor(v / Math.max(1e-12, hi) * NBh), 0, NBh - 1)]++;
      const mx = Math.max(...hist2);
      for (let i = 0; i < NBh; i++) { const bw = (R0 - L0) / NBh, x = L0 + i * bw, hh = (B0 - T0) * hist2[i] / Math.max(1, mx);
        c.fillStyle = h[6] && (i + 0.5) / NBh * hi > h[6] ? "#ef4444" : "#3b82f6"; c.fillRect(x + 1, B0 - hh, bw - 2, hh); }
      c.strokeStyle = "#475569"; c.strokeRect(L0, T0, R0 - L0, B0 - T0);
      const xo = (v) => L0 + clamp(v / hi, 0, 1) * (R0 - L0);
      [[mc.p50, "P50", "#22c55e"], [mc.p95, "P95", "#fbbf24"], [mc.p99, "P99", "#f97316"]].forEach(([v, nm2, cc], i) => { c.strokeStyle = cc; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(xo(v), T0); c.lineTo(xo(v), B0); c.stroke(); c.setLineDash([]); txt(c, nm2, xo(v) + 4, T0 + 16 + i * 20, { f: F(16, 700), c: cc }); });
      if (h[6]) { c.strokeStyle = "#ef4444"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(xo(h[6]), T0); c.lineTo(xo(h[6]), B0); c.stroke(); txt(c, "HBGV", xo(h[6]) + 6, B0 - 14, { f: F(17, 800), c: "#fca5a5" }); c.lineWidth = 1; }
      txt(c, `0`, L0, B0 + 18, { f: F(15, 700), c: "#94a3b8", a: "center" }); txt(c, sci(hi, 2), R0, B0 + 18, { f: F(15, 700), c: "#94a3b8", a: "right" });
      const rows = [[`P95 өртөлт`, sci(mc.p95, 2)], [h[6] ? "HBGV-ийн хувь (P95)" : "MOE (P95)", h[6] ? nf(mc.p95 / h[6] * 100, 0) + " %" : nf(mc.moe95, 0)], ["Хэтэрсэн хүн ам", h[6] ? nf(mc.exc, 2) + " %" : "—"], ["Давталт", grpN(mc.n)]];
      rows.forEach((r2, i) => { const y = H - 120 + i * 28; txt(c, r2[0], 30, y, { f: F(18, 600), c: "#94a3b8" }); txt(c, String(r2[1]), W - 30, y, { f: F(20, 700), c: "#e2e8f0", a: "right" }); });
    } else txt(c, "Монте-Карло ажиллуулаагүй", W / 2, (T0 + B0) / 2, { f: F(22, 700), a: "center", c: "#475569" });
    mon.refresh();
  }
  function drawPanel() {
    const h = hz();
    const rows = [["Аюул", h[0]], ["Бохирдол GM / GSD", `${sci(h[3], 2)} / ${nf(h[4], 2)} ${h[2]}`],
      ["Боловсруулалтын коэф. PF", nf(num(P.pf, 0.2, 1.5, h[5]), 2)], ["Хэрэглээ (дундаж)", `${nf(IR[pickKey(HZ, P.hz, "pb")] * pop()[2], 0)} г/хоног`],
      ["Хүн ам / биеийн жин", `${pop()[0]} · ${pop()[1]} кг`], ["Шалгуур", h[6] ? `HBGV ${sci(h[6], 2)}` : `BMDL ${sci(h[7], 2)}, MOE`],
      ["P95 өртөлт", mc ? sci(mc.p95, 2) : "—", mc && h[6] && mc.p95 > h[6] ? "#f87171" : "#e2e8f0"],
      ["MOE / хэтрэлт", mc ? (h[6] ? nf(mc.exc, 2) + " %" : nf(mc.moe95, 0)) : "—"]];
    board(pnl.scr, { t: "ТООН ЭРСДЭЛИЙН ҮНЭЛГЭЭ", s: `${grpN(NIT())} давталт`, rows, kw: 0.52,
      msg: job ? `Симуляц: ${Math.round(job.i / job.n * 100)} %` : mc ? "Мэдрэг чанар ба матрицаар дүгнэ" : "Монте-Карлог ажиллуул", mc: job ? "#38bdf8" : mc ? "#4ade80" : "#93c5fd" });
    drawMon();
  }

  return {
    title: "Хүнсний бохирдлын тоон эрсдэлийн үнэлгээ: Монте-Карло өртөлт, MOE, эрсдэлийн матриц",
    goal: "Химийн аюулын <b>магадлалын өртөлтийн үнэлгээ</b> хийх: бохирдлын лог-хэвийн тархалт, хэрэглээний хэлбэлзэл, биеийн жин, боловсруулалтын коэффициентийг Монте-Карлогоор нэгтгэж P50/P95/P99-ийг гаргах; үр дүнг <b>HBGV (ADI/TWI)</b>-тай харьцуулах эсвэл босгогүй аюулд <b>MOE = BMDL/өртөлт</b>-ийг тооцох; <b>Спирменийн мэдрэг чанар</b>-аар гол хүчин зүйлийг олж, 5 × 5 эрсдэлийн матрицаар эрэмбэлэх.",
    kit: ["Хэрэглээний судалгааны өгөгдөл (24 цагийн тэмдэглэл)", "Бохирдлын мониторингийн мэдээллийн сан", "Боловсруулалтын коэффициентийн хүснэгт (угаах, хальслах, чанах)", "EFSA/JECFA-ийн эрүүл мэндийн зааварчилсан утгууд", "Статистик боловсруулалтын ажлын станц"],
    theory: "<p><b>Өртөлт:</b> E = C · PF · IR / BW (мг/кг·м.ж/хоног); C — концентраци, PF — боловсруулалтын коэффициент, IR — хэрэглээ (кг/хоног), BW — биеийн жин.</p>" +
      "<p><b>Магадлалын загвар:</b> C ~ лог-хэвийн (GM, GSD — мониторингийн өгөгдлөөс), IR ~ лог-хэвийн (хэрэглээний судалгаа), BW ~ хэвийн. n давталтаар түүвэрлэж өртөлтийн тархалтыг байгуулна.</p>" +
      "<p><b>Шалгуур:</b> босготой бодист (Cd) HBGV — TWI/ADI-тай харьцуулж хэтрэлтийн хувийг гаргана; <b>босгогүй генотоксик хорт хавдар үүсгэгчид</b> (Pb, акриламид, афлатоксин) ADI тогтоодоггүй — <b>MOE = BMDL/өртөлт</b>; MOE ≥ 10 000 бол нийтийн эрүүл мэндийн ач холбогдол бага (EFSA 2005).</p>" +
      "<p><b>LB/UB:</b> илрүүлэх хязгаараас доош утгыг 0 (lower bound) эсвэл LOD (upper bound)-оор орлуулах нь дүгнэлтэд ихээхэн нөлөөлдөг.</p>" +
      "<p><b>Мэдрэг чанар:</b> Спирменийн эрэмбийн корреляц ρ нь шугаман бус хамаарлыг ч хамарна; |ρ| их хувьсагч нь эрсдэлийг бууруулах хамгийн үр дүнтэй цэг.</p>" +
      "<p>Тоон утгууд (GM, GSD, хэрэглээ, BMDL) — сургалтын зорилгоор бодит эх сурвалжид ойртуулсан утга.</p>",
    safety: "Энэ бол тооцооллын лаб — хүнсний дээжтэй ажиллахгүй. Бодит дээжийн мэдээлэл ашиглах тохиолдолд хувийн мэдээлэл, үйлдвэрийн нууцыг хамгаалж, үр дүнг эрсдэлийн менежерт зориулсан тодорхойгүй байдлын тайлбартай хамт танилцуулна. Шинжилгээний үр дүнг зөвлөмж болгохоос өмнө мэргэжлийн хяналтын баталгаажуулалт шаардлагатай.",
    steps: ["Аюул, хүн амын бүлэг, боловсруулалтын коэффициентийг сонгох", "Монте-Карлогоор өртөлтийн тархалтыг гаргах", "P95-ийг HBGV/MOE-тэй харьцуулах", "Мэдрэг чанарын шинжилгээгээр гол хүчин зүйлийг тогтоох", "Эрсдэлийн матрицаар эрэмбэлж арга хэмжээ санал болгох"],
    params: [
      { k: "hz", n: "Аюул", opts: Object.entries(HZ).map(([k, v]) => [k, v[0]]), v: "pb" },
      { k: "pop", n: "Хүн амын бүлэг", opts: Object.entries(POP).map(([k, v]) => [k, `${v[0]} (${v[1]} кг)`]), v: "ad" },
      { k: "pf", n: "Боловсруулалтын коэффициент PF", min: 0.2, max: 1.5, step: 0.05, v: 0.75 },
      { k: "gsd", n: "Бохирдлын GSD", min: 1.2, max: 4, step: 0.1, v: 2.2 },
      { k: "cv", n: "График", opts: [["dist", "Хуримтлагдсан тархалт"], ["sens", "Мэдрэг чанар (торнадо)"]], v: "dist" },
      { k: "n", n: "Давталтын тоо", min: 1000, max: 20000, step: 1000, v: 5000 },
      { k: "lod", n: "LOD-оос доош утга = LOD (upper bound)", bool: true, v: false },
    ],
    actions: [{ k: "run", n: "Монте-Карло ажиллуулах", pri: true, icon: "play" }, { k: "sens", n: "Мэдрэг чанарын шинжилгээ", icon: "chart" },
      { k: "mat", n: "Эрсдэлийн матриц", icon: "board" }, { k: "new", n: "Шинэ seed", icon: "shuffle" }],
    chart: { x: "Өртөлт", y: "Хуримтлагдсан магадлал", series: [{ n: "Тархалт", c: "#2563eb" }] },
    cols: ["Алхам", "Бүлэг / хувьсагч", "Дундаж / ρC", "P50 / ρIR", "P95 / ρBW", "HBGV %", "MOE / дүгнэлт"],
    view: { pos: [0.4, 6.0, 9.4], target: [0, 1.4, -0.2] },
    reset() { seed = newSeed(); mc = null; sens = null; job = null; scen = []; X.setParam("gsd", hz()[4]); X.setParam("pf", hz()[5]); X.clearRows(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "hz") { X.setParam("gsd", hz()[4]); X.setParam("pf", hz()[5]); mc = null; sens = null; X.result(null); X.step(0); } if (k !== "cv") { mc = null; sens = null; } setChart(); dirty = true; },
    onAction(k) {
      if (k === "run") { if (job) return; runMC(); }
      else if (k === "sens") doSens();
      else if (k === "mat") matrix();
      else if (k === "new") { seed = newSeed(); mc = null; sens = null; X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) {
        if (!job.E) { job.E = new Float64Array(job.n); job.C = new Float64Array(job.n); job.I = new Float64Array(job.n); job.B = new Float64Array(job.n); }
        const h = hz(), gsd = num(P.gsd, 1.2, 4, h[4]), pf = num(P.pf, 0.2, 1.5, h[5]), bw0 = pop()[1], irm = IR[pickKey(HZ, P.hz, "pb")] * pop()[2] / 1000;
        const lod = h[3] * 0.25, ub = !!P.lod, sg = Math.log(gsd), mu = Math.log(h[3]);
        const batch = Math.min(job.n - job.i, 1500);
        for (let k2 = 0; k2 < batch; k2++, job.i++) {
          let C = Math.exp(mu + sg * job.r.g()); if (C < lod) C = ub ? lod : 0;
          const I = Math.exp(Math.log(irm) - 0.18 + 0.6 * job.r.g()), B = Math.max(12, bw0 * (1 + 0.14 * job.r.g()));
          job.C[job.i] = C; job.I[job.i] = I; job.B[job.i] = B; job.E[job.i] = C * pf * I / B;
        }
        dirty = true;
        if (job.i >= job.n) { finishMC(); job = null; }
      }
      items.rotation.y = 0;
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const h = hz(), r = [["Аюул", h[1]], ["Бүлэг", pop()[0]]];
      if (mc) { r.push(["P50", sci(mc.p50, 2)], ["P95", sci(mc.p95, 2)]);
        if (h[6]) r.push(["HBGV-ийн хувь", nf(mc.p95 / h[6] * 100, 0), "%"], ["Хэтэрсэн", nf(mc.exc, 2), "%"]); else r.push(["MOE (P95)", nf(mc.moe95, 0)]); }
      if (sens) r.push(["ρ концентраци", nf(sens.rc, 3)], ["ρ хэрэглээ", nf(sens.ri, 3)]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, mc: mc ? { n: mc.n, mn: mc.mn, p50: mc.p50, p95: mc.p95, p99: mc.p99, exc: mc.exc, moe95: mc.moe95 } : null, sens }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = sseed(s.seed, seed);
      if (s.mc && typeof s.mc === "object" && !mc) { const n = iclamp(num(s.mc.n, 10, 20000, 1000), 20001) || 10;
        mc = { n, mn: num(s.mc.mn, 0, 1e6, 0), p50: num(s.mc.p50, 0, 1e6, 0), p95: num(s.mc.p95, 0, 1e6, 0), p99: num(s.mc.p99, 0, 1e6, 0),
          exc: num(s.mc.exc, 0, 100, 0), moe95: s.mc.moe95 == null ? null : num(s.mc.moe95, 0, 1e12, 0), E: new Float64Array(0), C: new Float64Array(0), I: new Float64Array(0), B: new Float64Array(0) };
        const a = new Float64Array(200); for (let i = 0; i < 200; i++) a[i] = mc.p50 * Math.exp((i / 199 - 0.5) * 2.2); mc.E = a; }
      else if (s.mc && mc) { mc.p50 = num(s.mc.p50, 0, 1e6, mc.p50); mc.p95 = num(s.mc.p95, 0, 1e6, mc.p95); mc.exc = num(s.mc.exc, 0, 100, mc.exc); }
      sens = s.sens && typeof s.sens === "object" ? { rc: num(s.sens.rc, -1, 1, 0), ri: num(s.sens.ri, -1, 1, 0), rb: num(s.sens.rb, -1, 1, 0), cc: num(s.sens.cc, 0, 100, 0) } : null;
      setChart(); dirty = true;
    },
    dispose() { disp(sm, items.geometry); },
  };
};

/* ======================= haccp — шийдвэрийн мод, CCP, мониторинг, засах арга хэмжээ ======================= */
M.haccp = (X) => {
  const P = X.p;
  // алхам: [нэр, гол аюул, төрөл, зөв CCP эсэх, тайлбар]
  const ST = [["Түүхий эд хүлээн авах", "Эмгэг төрүүлэгчийн бохирдол, нян (B)", "B", false, "Нийлүүлэгчийн баталгаа ба GHP-ээр хянана (оператив урьдчилсан хөтөлбөр)"],
    ["Хөргөж хадгалах", "Нянгийн өсөлт (B)", "B", false, "Урьдчилсан хөтөлбөр: хөргөлтийн тасралтгүй хяналт"],
    ["Жижиглэх, хольц бэлтгэх", "Металлын үлдэгдэл (P), нитрит хэтрэх (C)", "C", false, "Жорын хяналт ба тоног төхөөрөмжийн арчилгаа"],
    ["Дүүргэх, бүрхүүлдэх", "Хөндлөнгийн бохирдол (B)", "B", false, "Ариун цэврийн горим"],
    ["Дулааны боловсруулалт (чанах)", "Listeria monocytogenes, Salmonella амьд үлдэх (B)", "B", true, "Эцсийн алхам нь аюулыг арилгана — CCP 1"],
    ["Хөргөх", "Спор үүсгэгчийн соёололт ба өсөлт (B)", "B", true, "Хугацаа/температурын хяналт — CCP 2"],
    ["Зүсэх, савлах", "Дахин бохирдол (B)", "B", false, "Ариун цэврийн горим, орчны мониторинг"],
    ["Металл илрүүлэгч", "Металлын хэлтэрхий (P)", "P", true, "Сүүлчийн хяналтын цэг — CCP 3"]];
  const Q = { y: "Тийм", n: "Үгүй" };
  const step = () => iclamp(num(P.st, 0, 7, 4), 8);
  const Tc = () => num(P.Tc, 65, 85, 72), tc = () => num(P.tc, 0.5, 30, 10), ch = () => num(P.ch, 1, 10, 4);
  const zL = 7.5, F70 = () => Math.pow(10, (Tc() - 70) / zL) * tc();
  // хөргөлт: 50 → 12 °C шугаман; C. perfringens-ийн өсөлтийг кардинал загвараар ойролцоолно (log10 өсөлт)
  function chillLog(hours) {
    let lg = 0; const n = 120, dt2 = hours / n;
    for (let i = 0; i < n; i++) { const T2 = 50 - (50 - 12) * (i + 0.5) / n;
      const mu = T2 > 15 && T2 < 51 ? 0.6 * ((T2 - 15) / 28) ** 2 * (1 - Math.exp(0.35 * (T2 - 51))) : 0;   // µ, 1/ц — сургалтын кардинал загвар
      lg += mu * dt2 * 0.4343; }                                                                           // ln → lg
    return lg * 2.2;
  }
  let seed = 1, decided = new Array(8).fill(null), shift = null, job = null, score = null, dirty = true, fixed = false;
  const g10 = gate(8);

  /* ---- 3D: үйлдвэрлэлийн шугам ---- */
  const SX2 = [-6.3, -4.5, -2.7, -0.9, 0.9, 2.7, 4.5, 6.3];
  const convM = own(X, "#475569", { r: 0.6, m: 0.3 });
  const conv = new T.Mesh(new T.BoxGeometry(14.4, 0.12, 0.9), convM); conv.position.set(0, 1.0, 0); X.g.add(conv);
  const stG = [], flagM = [];
  for (let i = 0; i < 8; i++) {
    const g = new T.Group(); g.position.set(SX2[i], 0, 0);
    const b = X.rbox(1.4, 1.5, 1.3, 0.1, i === 4 ? "#94a3b8" : i === 5 ? "#bfdbfe" : "#e2e8f0", { r: 0.5 }); b.position.y = 0; g.add(b);
    const fm2 = own(X, "#64748b", { e: "#f59e0b", ei: 0 }); flagM.push(fm2);
    const fl = new T.Mesh(new T.ConeGeometry(0.2, 0.45, 4), fm2); fl.position.y = 2.1; g.add(fl);
    X.g.add(g); stG.push(g);
  }
  const prodM = own(X, "#fda4af", { r: 0.6 }), NPR = 16, prods = imesh(X, new T.CylinderGeometry(0.11, 0.11, 0.5, 10), prodM, NPR);
  for (let i = 0; i < NPR; i++) put(prods, i, -7 + i * 0.9, 1.06, 0, 1, 1, 1, 0, Math.PI / 2); prods.instanceMatrix.needsUpdate = true;
  const pnl = panel(X, 5.4, 2.6, 1.5); X.add(pnl.g, 0, 0, -2.8);
  const labels2 = ST.map((s, i) => X.label(s[0].split(",")[0], [SX2[i], 1.75, 0.8]));
  X.label("Чанасан хиамны үйлдвэрлэлийн шугам", [0, 3.2, 0]);

  function decide() {
    const i = step(), q1 = P.q1 === "n" ? "n" : "y", q2 = P.q2 === "y" ? "y" : "n", q3 = P.q3 === "n" ? "n" : "y", q4 = P.q4 === "y" ? "y" : "n";
    let r2, why;
    if (q1 === "n") { r2 = "mod"; why = "Q1 Үгүй → энэ алхамд хяналтын арга хэмжээ байхгүй: аюулыг хянах шаардлагатай эсэхийг тодорхойлж, процесс/бүтээгдэхүүнийг <b>өөрчлөх</b> хэрэгтэй."; }
    else if (q2 === "y") { r2 = "ccp"; why = "Q2 Тийм → алхам нь аюулыг арилгах, хүлээн зөвшөөрөгдөх түвшинд бууруулах зориулалттай — <b>CCP</b>."; }
    else if (q3 === "n") { r2 = "no"; why = "Q3 Үгүй → бохирдол хүлээн зөвшөөрөгдөхгүй хэмжээнд хүрэхгүй — <b>CCP биш</b> (урьдчилсан хөтөлбөрөөр хянана)."; }
    else if (q4 === "y") { r2 = "no"; why = "Q4 Тийм → дараагийн алхам аюулыг арилгана — <b>CCP биш</b>."; }
    else { r2 = "ccp"; why = "Q4 Үгүй → дараа нь арилгах алхам байхгүй — <b>CCP</b>."; }
    decided[i] = r2; const right = (r2 === "ccp") === !!ST[i][3];
    flagM[i].emissiveIntensity = r2 === "ccp" ? 1.4 : 0;
    X.step(1); X.row([ST[i][0], Q[q1], Q[q2], Q[q3], Q[q4], r2 === "ccp" ? "CCP" : r2 === "mod" ? "өөрчлөх" : "CCP биш", right ? "зөв" : "эргэн хар"]);
    X.result(`<b>${ST[i][0]} — ${ST[i][1]}</b><br>${why}<br>Лавлагаа: энэ алхам нь ${ST[i][3] ? "<b>CCP мөн</b>" : "<b>CCP биш</b>"} — ${ST[i][4]}. ${right ? "Таны шийдвэр зөв." : "Шийдвэрийн модны асуултуудыг дахин нягтлана уу (ялангуяа Q2, Q4)."}`);
    dirty = true;
  }
  function limits() {
    const f = F70(), need = 2.0, lgRed = f / need * 6, cl = chillLog(ch());
    const okCook = f >= need, okChill = cl <= 1.0;
    X.step(2); X.row(["Эгзэгтэй хязгаар", `${nf(Tc(), 1)} °C`, `${nf(tc(), 1)} мин`, `F₇₀ = ${nf(f, 2)} мин`, `${nf(lgRed, 1)} lg`, `${nf(ch(), 1)} ц хөргөлт`, okCook && okChill ? "хангана" : "хангахгүй"]);
    X.result(`<b>CCP 1 — дулааны боловсруулалт:</b> голын ${nf(Tc(), 1)} °C-д ${nf(tc(), 1)} мин → F₇₀ = ∫10<sup>(T−70)/7.5</sup>dt = <b>${nf(f, 2)} мин</b> (6 lg бууралтад ≈ 2.0 мин шаардана) → ${nf(lgRed, 1)} lg бууралт. ${okCook ? "Хангана." : "<b>Хангахгүй</b> — T эсвэл хугацааг нэм."}<br>` +
      `<b>CCP 2 — хөргөлт:</b> 50 → 12 °C хүртэл ${nf(ch(), 1)} цаг → спор үүсгэгчийн тооцоолсон өсөлт <b>${nf(cl, 2)} lg</b> (шалгуур ≤ 1.0 lg). ${okChill ? "Хангана." : "<b>Хангахгүй</b> — хөргөлтийг хурдасга (хүйтэн шүршүүр, агаарын хурд)."}<br>` +
      `<b>CCP 3 — металл илрүүлэгч:</b> Fe 2.0, не-Fe 2.5, зэвэрдэггүй ган 3.0 мм-ийн тест биет; ээлж бүрийн эхэн, дунд, төгсгөлд шалгана.`);
    fixed = okCook && okChill; dirty = true;
  }
  function runShift() {
    const r = rng(seed ^ 0x7c), N = 12, recs = [], f0 = F70(), cl0 = chillLog(ch());
    for (let i = 0; i < N; i++) { const dT2 = 1.6 * r.g() - (i === 7 ? 3.5 : 0), dt3 = 1.2 * r.g() - (i === 7 ? 3 : 0), dch = 0.8 * r.g() + (i === 10 ? 2.6 : 0);
      const T2 = Tc() + dT2, t2 = Math.max(0.2, tc() + dt3), chh = Math.max(0.5, ch() + dch);
      const f = Math.pow(10, (T2 - 70) / zL) * t2, cl = chillLog(chh), md = r() < 0.06;
      recs.push({ i: i + 1, T: T2, t: t2, f, ch: chh, cl, md, dev: f < 2 || cl > 1 || md }); }
    shift = { recs, dev: recs.filter((x) => x.dev).length, f0, cl0 }; X.step(3);
    for (const x of shift.recs) if (x.dev) X.row([`Багц ${x.i}`, nf(x.T, 1) + " °C", nf(x.t, 1) + " мин", nf(x.f, 2), nf(x.ch, 1) + " ц", nf(x.cl, 2) + " lg", x.md ? "металл илэрсэн" : x.f < 2 ? "дутуу чанасан" : "удаан хөргөсөн"]);
    X.result(`<b>Ээлжийн мониторинг (12 багц):</b> хазайлт <b>${shift.dev}</b> удаа илрэв. ` +
      shift.recs.filter((x) => x.dev).map((x) => `Багц ${x.i}: ${x.md ? "металл илрүүлэгч татгалзсан" : x.f < 2 ? `F₇₀ = ${nf(x.f, 2)} мин (< 2.0)` : `хөргөлтийн өсөлт ${nf(x.cl, 2)} lg (> 1.0)`}`).join("; ") +
      `${shift.dev ? ". <b>Засах арга хэмжээ</b> шаардлагатай — хазайлттай багцыг тусгаарла." : "Бүх багц эгзэгтэй хязгаарт нийцэв."}`);
    dirty = true;
  }
  function correct() {
    if (!shift) { X.note("Эхлээд ээлжийн мониторинг хийнэ үү", true); return; }
    const d = shift.recs.filter((x) => x.dev);
    if (!d.length) { X.note("Хазайлт илрээгүй — засах арга хэмжээ шаардлагагүй"); return; }
    const acts = d.map((x) => `Багц ${x.i}: ${x.md ? "бүтээгдэхүүнийг тусгаарлаж задлан шинжилгээ хийх, илрүүлэгчийн тохиргоог шалгах" : x.f < 2 ? "багцыг дахин дулаанд оруулах эсвэл устгах, зуухны датчик ба хуваарийг шалгах" : "багцыг хорионд авч микробиологийн шинжилгээ хийх, хөргөх камерын ачааллыг бууруулах"}`);
    X.step(4);
    X.row(["Засах арга хэмжээ", d.length + " багц", "тусгаарлав", "шалтгаан шинжилгээ", "бүртгэл", "дахин баталгаажуулалт", "хаагдсан"]);
    X.result(`<b>Засах арга хэмжээ (Codex зарчим 5):</b><br>${acts.map((a) => "• " + a).join("<br>")}<br>• Үндсэн шалтгааны шинжилгээ (5 яагаад) ба урьдчилан сэргийлэх арга хэмжээ; бүртгэлийг ээлжийн ахлагч гарын үсгээр баталгаажуулна.`);
    dirty = true;
  }
  function verify() {
    const dec = decided.map((v, i) => v == null ? 0 : ((v === "ccp") === !!ST[i][3] ? 1 : 0));
    const nDec = decided.filter((v) => v != null).length, right = dec.reduce((a, b) => a + b, 0);
    const lim2 = fixed ? 1 : 0, mon2 = shift ? 1 : 0, cor = shift && shift.dev ? 1 : shift ? 1 : 0;
    score = clamp(Math.round(right / 8 * 55 + lim2 * 20 + mon2 * 15 + cor * 10), 0, 100); X.step(5);
    X.row(["Баталгаажуулалт", `${nDec}/8 шийдвэрлэсэн`, `${right} зөв`, fixed ? "хязгаар хангана" : "хязгаар дутуу", shift ? "мониторинг хийсэн" : "мониторинггүй", score, score >= 80 ? "систем бүрэн" : "сайжруулах"]);
    X.result(`<b>HACCP системийн баталгаажуулалт:</b> шийдвэрийн модоор ${nDec}/8 алхмыг үнэлж <b>${right}</b> нь лавлагаатай нийцэв (жинхэнэ CCP: 5, 6, 8-р алхам). Эгзэгтэй хязгаар ${fixed ? "шинжлэх ухааны үндэслэлтэй (F₇₀ ≥ 2 мин, хөргөлтийн өсөлт ≤ 1 lg)" : "хангалтгүй"}; мониторинг ${shift ? "хийгдсэн" : "хийгдээгүй"}. ` +
      `Баталгаажуулалтад бүртгэлийн хяналт, багажийн калибровк, эцсийн бүтээгдэхүүний шинжилгээ, дотоод аудит, жилд нэгээс доошгүй удаа системийн дахин хянан үзэлт орно. <b>Оноо ${score}/100</b>.`);
    dirty = true;
  }
  function hazards() {
    X.step(0);
    const rows = ST.map((s, i) => `${i + 1}. <b>${s[0]}</b> — ${s[1]}`).join("<br>");
    X.result(`<b>Аюулын шинжилгээ (Codex зарчим 1):</b><br>${rows}<br><br>Аюул бүрийг <i>ноцтой байдал</i> × <i>үүсэх магадлал</i>-аар үнэлж, мэдэгдэхүйц аюулыг шийдвэрийн модоор CCP эсэхийг тогтооно. Урьдчилсан хөтөлбөр (GHP, цэвэрлэгээ, хортон шавж, усны чанар, ажилтны эрүүл ахуй) нь аюулын ерөнхий дарамтыг бууруулна.`);
    dirty = true;
  }
  function setChart() {
    if (P.cv === "cook") {
      lc(X, { x: "Голын температур, °C", y: "Шаардагдах хугацаа, мин (6 lg)", xr: [65, 85], logy: true, series: [{ n: "F₇₀ = 2 мин муруй", c: "#dc2626" }, { n: "Одоогийн горим", c: "#2563eb" }] });
      const A = []; for (let T2 = 65; T2 <= 85; T2 += 0.5) A.push([T2, 2 / Math.pow(10, (T2 - 70) / zL)]);
      X.plotSet(0, A); X.plotSet(1, [[Tc(), tc()]]); return;
    }
    if (shift) { bc(X, { x: "Багц", y: "F₇₀, мин", lines: [{ y: 2, n: "эгзэгтэй хязгаар", c: "#dc2626" }] }, shift.recs.map((x) => [String(x.i), +x.f.toFixed(2), x.dev ? "#dc2626" : "#16a34a"])); return; }
    bc(X, { x: "Багц", y: "F₇₀, мин", lines: [{ y: 2, n: "эгзэгтэй хязгаар", c: "#dc2626" }] }, [["—", +F70().toFixed(2), "#2563eb"]]);
  }
  function drawPanel() {
    const i = step(), f = F70(), cl = chillLog(ch());
    const rows = [["Алхам", `${i + 1}. ${ST[i][0]}`], ["Аюул", ST[i][1]],
      ["Шийдвэр", decided[i] == null ? "гаргаагүй" : decided[i] === "ccp" ? "CCP" : decided[i] === "mod" ? "процесс өөрчлөх" : "CCP биш", decided[i] === "ccp" ? "#4ade80" : "#e2e8f0"],
      ["CCP 1: F₇₀", `${nf(f, 2)} мин (≥ 2.0)`, f >= 2 ? "#4ade80" : "#f87171"],
      ["CCP 2: хөргөлтийн өсөлт", `${nf(cl, 2)} lg (≤ 1.0)`, cl <= 1 ? "#4ade80" : "#f87171"],
      ["Ээлжийн хазайлт", shift ? `${shift.dev} / 12 багц` : "—", shift && shift.dev ? "#fbbf24" : "#e2e8f0"],
      ["Оноо", score == null ? "—" : `${score}/100`]];
    board(pnl.scr, { t: "HACCP СИСТЕМ — ЧАНАСАН ХИАМ", s: "CXC 1-1969", rows, kw: 0.46,
      msg: job ? "Шугам ажиллаж байна…" : decided.filter((v) => v === "ccp").length ? `Тодорхойлсон CCP: ${decided.map((v, k) => v === "ccp" ? k + 1 : 0).filter(Boolean).join(", ")}` : "Алхам бүрийг шийдвэрийн модоор үнэл",
      mc: job ? "#38bdf8" : "#93c5fd" });
  }

  return {
    title: "HACCP системийн симуляц: аюулын шинжилгээ, шийдвэрийн мод, CCP, мониторинг",
    goal: "Чанасан хиамны үйлдвэрлэлийн 8 алхамд <b>аюулын шинжилгээ</b> хийж, Codex-ийн <b>шийдвэрийн модоор (Q1–Q4)</b> эгзэгтэй хяналтын цэгийг тодорхойлох; CCP бүрд <b>шинжлэх ухааны үндэслэлтэй эгзэгтэй хязгаар</b> (F₇₀ ≥ 2 мин, хөргөлтийн өсөлт ≤ 1 lg, металл илрүүлэгч)-ийг тогтоож, ээлжийн мониторингийн бүртгэлээс хазайлтыг илрүүлэн засах арга хэмжээ, баталгаажуулалтыг гүйцэтгэх.",
    kit: ["Урсгалын диаграм ба байршлын зураг", "Голын температурын бичигч термопар", "Хөргөлтийн камерын бүртгэгч", "Металл илрүүлэгч ба тест биет (Fe 2.0, не-Fe 2.5, SS 3.0 мм)", "Мониторингийн маягт, засах арга хэмжээний бүртгэл", "Codex CXC 1-1969 ба ЕХ 852/2004 заавар"],
    theory: "<p><b>Codex-ийн 7 зарчим:</b> 1 аюулын шинжилгээ, 2 CCP тодорхойлох, 3 эгзэгтэй хязгаар, 4 мониторинг, 5 засах арга хэмжээ, 6 баталгаажуулалт, 7 баримтжуулалт.</p>" +
      "<p><b>Шийдвэрийн мод:</b> Q1 — энэ алхамд хяналтын арга хэмжээ байгаа юу? (Үгүй → аюулыг хянах шаардлагатай эсэхийг асууж, шаардлагатай бол процессыг өөрчлөх). Q2 — алхам нь аюулыг арилгах/бууруулах зориулалттай юу? (Тийм → CCP). Q3 — бохирдол хүлээн зөвшөөрөгдөхгүй хэмжээнд хүрч болох уу? (Үгүй → CCP биш). Q4 — дараагийн алхам арилгах уу? (Тийм → CCP биш, Үгүй → CCP).</p>" +
      "<p><b>Дулааны үхэлт:</b> F<sub>T</sub><sup>z</sup> = ∫10<sup>(T−T<sub>лавлах</sub>)/z</sup>dt. Listeria-д z ≈ 7.5 °C, лавлах 70 °C; 70 °C-д 2 мин ≈ 6 log<sub>10</sub> бууралт (ЕХ-ийн зөвлөмж).</p>" +
      "<p><b>Хөргөлт:</b> спор үүсгэгч (C. perfringens) 15–50 °C-д хурдан өснө; 50 → 12 °C-ийн хугацааг хязгаарлаж өсөлтийг ≤ 1 lg байлгана (FSIS-ийн тогтвортой байдлын шалгуур).</p>" +
      "<p><b>Эгзэгтэй хязгаар vs үйлдлийн хязгаар:</b> эгзэгтэй хязгаар нь аюулгүй/аюултайг тусгаарлана; үйлдлийн хязгаар нь түүнд хүрэхээс өмнө тохируулга хийх дохио. Хазайлт бүрд бүтээгдэхүүний хувь заяа ба үндсэн шалтгаан хоёуланг шийднэ.</p>",
    safety: "Үйлдвэрийн шугам дээр халуун гадаргуу (зуух 80 °C+), хурц ир (зүсэгч), хөдөлж буй конвейер — тоноглолыг зогсоож, түгжээ/шошго (LOTO) тавилгүйгээр гар оруулахгүй. Хөргөлтийн камерт аммиак/CO₂-ийн алдагдлын дохиолол, хувийн хамгаалах хэрэгсэл заавал. Түүхий ба бэлэн бүтээгдэхүүний урсгалыг хооронд нь огтлолцуулахгүй (хөндлөнгийн бохирдол).",
    steps: ["Аюулын шинжилгээ хийх", "Алхам бүрийг шийдвэрийн модоор үнэлж CCP-г тодорхойлох", "CCP-ийн эгзэгтэй хязгаарыг тооцоолж батлах", "Ээлжийн мониторингийн бүртгэлээс хазайлтыг илрүүлэх", "Засах арга хэмжээг тодорхойлох", "Системийг баталгаажуулж дүгнэх"],
    params: [
      { k: "st", n: "Процессын алхам", opts: ST.map((s, i) => [String(i), `${i + 1}. ${s[0]}`]), v: "4" },
      { k: "q1", n: "Q1 — хяналтын арга хэмжээ байгаа юу", opts: [["y", "Тийм"], ["n", "Үгүй"]], v: "y" },
      { k: "q2", n: "Q2 — аюулыг арилгах зориулалттай юу", opts: [["y", "Тийм"], ["n", "Үгүй"]], v: "n" },
      { k: "q3", n: "Q3 — хүлээн зөвшөөрөхгүй хэмжээнд хүрч болох уу", opts: [["y", "Тийм"], ["n", "Үгүй"]], v: "y" },
      { k: "q4", n: "Q4 — дараагийн алхам арилгах уу", opts: [["y", "Тийм"], ["n", "Үгүй"]], v: "n" },
      { k: "Tc", n: "Голын температур (чанах)", u: "°C", min: 65, max: 85, step: 0.5, v: 72 },
      { k: "tc", n: "Барих хугацаа", u: "мин", min: 0.5, max: 30, step: 0.5, v: 10 },
      { k: "ch", n: "Хөргөлт 50 → 12 °C", u: "цаг", min: 1, max: 10, step: 0.5, v: 4 },
      { k: "cv", n: "График", opts: [["shift", "Ээлжийн F₇₀"], ["cook", "T–хугацааны шалгуур"]], v: "shift" },
    ],
    actions: [{ k: "haz", n: "Аюулын шинжилгээ", icon: "list" }, { k: "tree", n: "Шийдвэрийн модоор үнэлэх", pri: true, icon: "check" },
      { k: "lim", n: "Эгзэгтэй хязгаар тооцох", icon: "calc" }, { k: "shift", n: "Ээлжийн мониторинг (12 багц)", icon: "play" },
      { k: "corr", n: "Засах арга хэмжээ", icon: "wrench" }, { k: "ver", n: "Баталгаажуулалт ба оноо", icon: "flag" }],
    chart: { x: "Багц", y: "F₇₀, мин", series: [] },
    cols: ["Алхам / багц", "Q1 / T", "Q2 / хугацаа", "Q3 / F₇₀", "Q4 / lg", "Шийдвэр", "Тэмдэглэл"],
    view: { pos: [0, 7.0, 11.4], target: [0, 1.3, 0] },
    reset() { seed = newSeed(); decided = new Array(8).fill(null); shift = null; job = null; score = null; fixed = false; flagM.forEach((m) => (m.emissiveIntensity = 0)); X.clearRows(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "cv" || k === "Tc" || k === "tc" || k === "ch") setChart(); dirty = true; },
    onAction(k) {
      if (k === "haz") hazards();
      else if (k === "tree") decide();
      else if (k === "lim") { limits(); setChart(); }
      else if (k === "shift") { if (job) return; job = { t: 0 }; }
      else if (k === "corr") correct();
      else if (k === "ver") verify();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      const sp = job ? 1.6 : 0.5;
      for (let i = 0; i < NPR; i++) { const x = ((performance.now() / 1000 * sp + i * 0.9) % 14.4) - 7.2;
        put(prods, i, x, 1.06, 0, 1, 1, 1, 0, Math.PI / 2); }
      prods.instanceMatrix.needsUpdate = true;
      if (job) { job.t += dt; if (job.t > 2.6) { job = null; runShift(); setChart(); } }
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const i = step();
      const r = [["Алхам", `${i + 1}. ${ST[i][0].split(",")[0]}`], ["Шийдвэр", decided[i] == null ? "—" : decided[i] === "ccp" ? "CCP" : decided[i] === "mod" ? "өөрчлөх" : "CCP биш"],
        ["F₇₀", nf(F70(), 2), "мин"], ["Хөргөлтийн өсөлт", nf(chillLog(ch()), 2), "lg"]];
      if (shift) r.push(["Хазайлт", `${shift.dev}/12`]); if (score != null) r.push(["Оноо", score, "/100"]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, decided, score, fixed, shift: shift ? { dev: shift.dev, recs: shift.recs.map((x) => [+x.T.toFixed(2), +x.t.toFixed(2), +x.f.toFixed(3), +x.cl.toFixed(3), x.md ? 1 : 0]) } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = sseed(s.seed, seed); score = s.score == null ? null : num(s.score, 0, 100, 0); fixed = !!s.fixed;
      if (Array.isArray(s.decided)) { decided = s.decided.slice(0, 8).map((v) => v === "ccp" || v === "no" || v === "mod" ? v : null); while (decided.length < 8) decided.push(null);
        flagM.forEach((m, i) => (m.emissiveIntensity = decided[i] === "ccp" ? 1.4 : 0)); }
      if (s.shift && Array.isArray(s.shift.recs)) { const recs = s.shift.recs.slice(0, 12).filter(Array.isArray).map((a, i) => ({ i: i + 1, T: num(a[0], 0, 200, 72), t: num(a[1], 0, 300, 10), f: num(a[2], 0, 1e4, 0), ch: 4, cl: num(a[3], 0, 20, 0), md: !!a[4], dev: num(a[2], 0, 1e4, 0) < 2 || num(a[3], 0, 20, 0) > 1 || !!a[4] }));
        shift = { recs, dev: recs.filter((x) => x.dev).length, f0: F70(), cl0: 0 }; } else if (s.shift === null) shift = null;
      setChart(); dirty = true;
    },
    dispose() { disp(convM, prodM, flagM, prods.geometry, conv.geometry); },
  };
};

/* ======================= std — X̄–R хяналтын карт, Cpk, OIML R 87 ======================= */
M.std = (X) => {
  const P = X.p;
  const A2 = { 2: 1.880, 3: 1.023, 4: 0.729, 5: 0.577, 6: 0.483, 7: 0.419, 8: 0.373 };
  const D3 = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0.076, 8: 0.136 }, D4 = { 2: 3.267, 3: 2.574, 4: 2.282, 5: 2.114, 6: 2.004, 7: 1.924, 8: 1.864 };
  const d2 = { 2: 1.128, 3: 1.693, 4: 2.059, 5: 2.326, 6: 2.534, 7: 2.704, 8: 2.847 };
  // OIML R 87 TNE: [Qn дээд, TNE (г эсвэл %)] — 50 г хүртэл % -иар
  const TNE_T = [[50, 9, 1], [100, 4.5, 0], [200, 9, 0], [300, 4.5, 1], [500, 15, 0], [1000, 3, 1], [10000, 15, 0]];
  const PRD2 = { jam: ["Джемний шил", 450, 2.4, 1800], sauce: ["Соусны сав", 250, 1.6, 1400], juice: ["Шүүсний сав", 1000, 4.5, 2600], spice: ["Амтлагчийн уут", 100, 0.9, 900] };
  const pr = () => PRD2[pickKey(PRD2, P.prd, "jam")];
  const Qn = () => pr()[1], sg = () => num(P.sd, 0.3, 8, pr()[2]), tgt = () => Qn() + num(P.off, -5, 15, 6);
  const nn = () => iclamp(num(P.n, 2, 8, 5), 9) || 2, LSL = () => Qn() - tneOf(), USL = () => Qn() + 3 * tneOf();
  function tneOf() { const q = Qn(); for (const [hi, v, isPct] of TNE_T) if (q <= hi) return isPct ? q * v / 100 : v; return q * 0.015; }
  let seed = 1, subs = [], job = null, lim2 = null, rules = null, cpk = null, oiml = null, dirty = true, drift = 0;
  const g10 = gate(8);

  /* ---- 3D: дүүргэх шугам ---- */
  const convM = own(X, "#64748b", { r: 0.6, m: 0.3 });
  const conv = new T.Mesh(new T.BoxGeometry(11, 0.14, 1.0), convM); conv.position.set(0, 1.0, 0.6); X.g.add(conv);
  const filler = X.device({ w: 2.0, h: 2.2, d: 1.4, color: "#cbd5e1", label: "Дүүргэгч (8 толгой)", screen: { w: 0.9, h: 0.3, y: 1.7, px: 260 } }); X.add(filler.g, -3.4, 0, -0.5);
  for (let i = 0; i < 4; i++) { const nz = X.cyl(0.06, 0.06, 0.5, "#94a3b8", { m: 0.7 }); X.add(nz, -4.0 + i * 0.4, 1.45, 0.6); }
  const chk = X.device({ w: 1.3, h: 1.6, d: 1.2, color: "#e2e8f0", label: "Хяналтын жин", screen: { w: 0.7, h: 0.26, y: 1.2, px: 240 } }); X.add(chk.g, 1.4, 0, -0.5);
  const gate2 = X.box(0.1, 0.5, 0.9, "#ef4444"); X.add(gate2, 2.6, 1.1, 0.6); gate2.visible = false;
  const jarM = own(X, "#f59e0b", { r: 0.4, op: 0.95 }), NJ = 14, jars = imesh(X, new T.CylinderGeometry(0.17, 0.17, 0.42, 14), jarM, NJ);
  for (let i = 0; i < NJ; i++) put(jars, i, -5.2 + i * 0.8, 1.14, 0.6); jars.instanceMatrix.needsUpdate = true;
  const rej = X.box(0.9, 0.5, 0.9, "#7f1d1d"); X.add(rej, 2.6, 0, 1.9);
  const mon = X.monitor({ w: 4.6, h: 2.8 }); X.add(mon.g, 4.3, 0, -1.9, -0.42);
  const pnl = panel(X, 4.2, 2.0, 1.4); X.add(pnl.g, -3.0, 0, -2.6, 0.2);
  X.label("Савлалтын шугам", [-1.0, 2.6, 0.6]);

  function runLine() { subs = []; lim2 = null; rules = null; cpk = null; oiml = null; drift = 0; job = { t: 0, k: 0, n: iclamp(num(P.ns, 10, 30, 20), 31) || 10 }; X.clearRows(); X.step(0); dirty = true; }
  function takeSub(k) {
    const r = rng(seed ^ Math.imul(k + 1, 0x9e3779b1)), n = nn(), dr = num(P.dr, -0.3, 0.3, 0.05) * k;
    const shift2 = k >= iclamp(num(P.sp, 5, 30, 14), 31) ? num(P.ss, 0, 6, 2.5) : 0;
    const v = []; for (let i = 0; i < n; i++) v.push(tgt() + dr - shift2 + sg() * r.g());
    const m = mean(v), rg = Math.max(...v) - Math.min(...v);
    subs.push({ k: k + 1, v, m, r: rg });
    X.row([`Дэд бүлэг ${k + 1}`, nf(m, 2), nf(rg, 2), v.map((x) => nf(x, 1)).join(" "), "—", "—", "—"]);
  }
  function limits() {
    if (subs.length < 10) { X.note("Дор хаяж 10 дэд бүлэг цуглуул", true); return; }
    const n = nn(), use = subs.slice(0, Math.min(subs.length, 20));
    const xbb = mean(use.map((s) => s.m)), rb = mean(use.map((s) => s.r)), a2 = A2[n] || 0.577;
    lim2 = { xbb, rb, ucl: xbb + a2 * rb, lcl: xbb - a2 * rb, rucl: (D4[n] || 2.114) * rb, rlcl: (D3[n] || 0) * rb, sHat: rb / (d2[n] || 2.326) };
    X.step(1); X.row(["Хяналтын хязгаар", nf(xbb, 2), nf(rb, 2), `UCL ${nf(lim2.ucl, 2)}`, `LCL ${nf(lim2.lcl, 2)}`, `R UCL ${nf(lim2.rucl, 2)}`, `σ̂ = ${nf(lim2.sHat, 2)}`]);
    X.result(`<b>X̄–R картын хязгаар (n = ${n}, ${use.length} дэд бүлэг):</b> X̿ = ${nf(xbb, 2)} г, R̄ = ${nf(rb, 2)} г. X̄ карт: UCL = X̿ + A₂R̄ = <b>${nf(lim2.ucl, 2)}</b>, LCL = <b>${nf(lim2.lcl, 2)}</b> (A₂ = ${nf(a2, 3)}). R карт: UCL = D₄R̄ = ${nf(lim2.rucl, 2)}, LCL = D₃R̄ = ${nf(lim2.rlcl, 2)}. Процессын хазайлт σ̂ = R̄/d₂ = <b>${nf(lim2.sHat, 2)} г</b> (d₂ = ${nf(d2[n] || 2.326, 3)}).`);
    setChart(); dirty = true;
  }
  function checkRules() {
    if (!lim2) { X.note("Эхлээд хяналтын хязгаарыг тооцоорой", true); return; }
    const s1 = lim2.sHat / Math.sqrt(nn()), out = [], warn = [];
    subs.forEach((s, i) => { const z = (s.m - lim2.xbb) / Math.max(1e-9, s1);
      if (Math.abs(z) > 3) out.push([i + 1, "1-р дүрэм: 3σ давсан"]);
      if (i >= 1 && Math.abs(z) > 2 && Math.abs((subs[i - 1].m - lim2.xbb) / s1) > 2 && Math.sign(z) === Math.sign(subs[i - 1].m - lim2.xbb)) warn.push([i + 1, "2-р дүрэм: 3-аас 2 цэг 2σ-ээс гадна"]);
      if (i >= 7) { let up = true, dn = true; for (let j = i - 7; j <= i; j++) { if (subs[j].m <= lim2.xbb) up = false; if (subs[j].m >= lim2.xbb) dn = false; }
        if (up || dn) warn.push([i + 1, "4-р дүрэм: 8 цэг нэг талд"]); }
      if (s.r > lim2.rucl) out.push([i + 1, "R карт: хэлбэлзэл хэт их"]); });
    rules = { out, warn }; X.step(2);
    X.row(["Картын дүрэм", `${out.length} дохио`, `${warn.length} анхааруулга`, out.length ? `№ ${out.map((o) => o[0]).join(", ")}` : "—", "Western Electric", "—", out.length ? "тусгай шалтгаан" : "хяналтад"]);
    X.result(`<b>Western Electric-ийн дүрмийн шалгалт:</b> ${out.length ? `<b>${out.length} дохио</b> — ${out.map((o) => `№${o[0]} (${o[1]})`).join("; ")}` : "3σ-ийн дохио илрээгүй"}. ${warn.length ? `Анхааруулга: ${warn.slice(0, 4).map((o) => `№${o[0]} ${o[1]}`).join("; ")}.` : "Дүрмийн анхааруулга байхгүй."} ` +
      `${out.length || warn.length ? "Тусгай шалтгаан (нозлын элэгдэл, температур, түүхий эдийн өөрчлөлт)-ыг тогтоож арилгасны дараа хязгаарыг дахин тооцно." : "Процесс статистикийн хяналтад байна — чадамжийн үнэлгээ хийж болно."}`);
    dirty = true;
  }
  function doCpk() {
    if (!lim2) { X.note("Эхлээд хяналтын хязгаарыг тооцоорой", true); return; }
    const s = lim2.sHat, m = lim2.xbb, lsl = LSL(), usl = USL();
    const cp = (usl - lsl) / (6 * s), cpu = (usl - m) / (3 * s), cpl = (m - lsl) / (3 * s), ck = Math.min(cpu, cpl);
    const ppm = (1 - Phi(cpu * 3)) * 1e6 + Phi(-cpl * 3) * 1e6;
    cpk = { cp, cpk: ck, ppm, lsl, usl }; X.step(3);
    X.row(["Чадамж", nf(cp, 3), nf(ck, 3), nf(lsl, 1), nf(usl, 1), nf(ppm, 0) + " ppm", ck >= 1.33 ? "чадамжтай" : ck >= 1 ? "хязгаарлагдмал" : "чадамжгүй"]);
    X.result(`<b>Процессын чадамж:</b> хүлцэл ${nf(lsl, 1)} … ${nf(usl, 1)} г (доод хязгаар = Q<sub>n</sub> − TNE = ${nf(lsl, 1)} г). C<sub>p</sub> = (USL−LSL)/6σ̂ = <b>${nf(cp, 3)}</b>, C<sub>pk</sub> = min(C<sub>pu</sub>, C<sub>pl</sub>) = <b>${nf(ck, 3)}</b> (C<sub>pu</sub> ${nf(cpu, 2)}, C<sub>pl</sub> ${nf(cpl, 2)}). ` +
      `Тооцоолсон гологдол ≈ ${nf(ppm, 0)} ppm. ${ck >= 1.33 ? "C<sub>pk</sub> ≥ 1.33 — чадамжтай процесс." : ck >= 1 ? "1.0 ≤ C<sub>pk</sub> < 1.33 — хязгаарлагдмал: хэлбэлзлийг бууруулах эсвэл зорилтыг төвлүүлэх." : "<b>C<sub>pk</sub> < 1.0 — чадамжгүй</b>: дүүргэгчийн хэлбэлзэл хэт их."} ` +
      `C<sub>p</sub> ба C<sub>pk</sub>-ийн зөрүү нь төвлөрлийн алдаа: зорилтыг ${nf(tgt() - Qn(), 1)} г илүү тавьсан.`);
    setChart(); dirty = true;
  }
  function doOIML() {
    if (!subs.length) { X.note("Эхлээд шугамыг ажиллуулна уу", true); return; }
    const all = subs.flatMap((s) => s.v), N = Math.min(50, all.length), smp = all.slice(-N), tne = tneOf();
    const m = mean(smp), s2 = sdev(smp), t1 = smp.filter((v) => v < Qn() - tne).length, t2 = smp.filter((v) => v < Qn() - 2 * tne).length;
    const cTab = N >= 50 ? 5 : N >= 32 ? 3 : N >= 20 ? 2 : 1, kTab = N >= 50 ? 0.379 : N >= 32 ? 0.485 : 0.64;
    const okMean = m - kTab * s2 >= Qn(), ok1 = t1 <= cTab, ok2 = t2 === 0, ok = okMean && ok1 && ok2;
    oiml = { N, m, s2, t1, t2, cTab, ok, tne, cost: (m - Qn()) * pr()[3] / 1000 * 50000 / 1000 };
    X.step(4);
    X.row(["OIML R 87 багц", `n = ${N}`, nf(m, 2), `T1: ${t1} (≤ ${cTab})`, `T2: ${t2} (0)`, `TNE ${nf(tne, 2)} г`, ok ? "нийцнэ" : "нийцэхгүй"]);
    X.result(`<b>Урьдчилан савласан бүтээгдэхүүний багцын шалгалт (OIML R 87 / MNS):</b> нэрлэсэн хэмжээ Q<sub>n</sub> = ${Qn()} г, зөвшөөрөгдөх сөрөг хазайлт <b>TNE = ${nf(tne, 2)} г</b>. ` +
      `${N} савны дундаж ${nf(m, 2)} г (s = ${nf(s2, 2)}), статистик шалгуур x̄ − k·s = ${nf(m - kTab * s2, 2)} ${okMean ? "≥" : "<"} ${Qn()} г — ${okMean ? "хангана" : "<b>хангахгүй</b>"}. ` +
      `TNE-ээс их дутуу (T1) сав: <b>${t1}</b> (зөвшөөрөх ${cTab}); 2·TNE-ээс их дутуу (T2): <b>${t2}</b> (зөвшөөрөхгүй). <b>${ok ? "Багц нийцнэ." : "Багц нийцэхгүй — татгалзана."}</b><br>` +
      `Илүү дүүргэлт: дундаж − Q<sub>n</sub> = ${nf(m - Qn(), 2)} г/сав → 50 000 савны багцад ≈ ${grp2((m - Qn()) * 50)} г бүтээгдэхүүн, өртгөөр ≈ ${grp2((m - Qn()) / 1000 * 50000 * pr()[3])} ₮. ` +
      `${(m - Qn()) > 2 * sg() ? "Хэлбэлзлийг бууруулж зорилтыг Q<sub>n</sub> + k·σ руу ойртуулбал томоохон хэмнэлт гарна." : "Зорилт боломжийн — цаашид бууруулахад T1-ийн эрсдэл өснө."}`);
    dirty = true;
  }
  const grp2 = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
  function setChart() {
    if (P.cv === "hist") {
      const all = subs.flatMap((s) => s.v); if (!all.length) { bc(X, { x: "Жин, г", y: "Тоо" }, []); return; }
      const lo = Math.min(...all), hi = Math.max(...all), NBh = 12, h2 = new Array(NBh).fill(0);
      for (const v of all) h2[clamp(Math.floor((v - lo) / Math.max(1e-9, hi - lo) * NBh), 0, NBh - 1)]++;
      bc(X, { x: "Цэвэр жин, г", y: "Тоо", lines: [] }, h2.map((c, i) => [nf(lo + (hi - lo) * (i + 0.5) / NBh, 0), c, lo + (hi - lo) * (i + 0.5) / NBh < LSL() ? "#dc2626" : "#2563eb"]));
      return;
    }
    const lines = []; if (lim2) lines.push({ y: +lim2.ucl.toFixed(2), n: "UCL", c: "#dc2626" }, { y: +lim2.lcl.toFixed(2), n: "LCL", c: "#dc2626" }, { y: +lim2.xbb.toFixed(2), n: "X̿", c: "#16a34a" });
    lines.push({ y: Qn(), n: "Qn", c: "#0f172a" });
    lc(X, { x: "Дэд бүлгийн дугаар", y: "Дэд бүлгийн дундаж X̄, г", type: "both", series: [{ n: "X̄", c: "#2563eb" }, { n: "R (баруун хэмжээс)", c: "#94a3b8" }], lines });
    X.plotSet(0, subs.map((s) => [s.k, +s.m.toFixed(2)])); X.plotSet(1, subs.map((s) => [s.k, +(Qn() + s.r).toFixed(2)]));
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "X̄ – R ХЯНАЛТЫН КАРТ", 24, 32, { f: F(24, 800), c: "#93c5fd" });
    txt(c, `${pr()[0]} · Qn = ${Qn()} г · n = ${nn()}`, W - 24, 32, { f: F(18, 700), c: "#94a3b8", a: "right" });
    const draw = (y0, y1, vals, lo, hi, ucl, lcl, cl, ttl) => {
      const L0 = 64, R0 = W - 24; c.strokeStyle = "#475569"; c.strokeRect(L0, y0, R0 - L0, y1 - y0);
      txt(c, ttl, L0 + 6, y0 + 14, { f: F(16, 700), c: "#64748b" });
      const Y = (v) => y1 - clamp((v - lo) / Math.max(1e-9, hi - lo), 0, 1) * (y1 - y0);
      [[ucl, "#ef4444"], [lcl, "#ef4444"], [cl, "#22c55e"]].forEach(([v, cc]) => { if (v == null) return; c.strokeStyle = cc; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(L0, Y(v)); c.lineTo(R0, Y(v)); c.stroke(); c.setLineDash([]); txt(c, nf(v, 1), R0 - 4, Y(v) - 9, { f: F(15, 700), c: cc, a: "right" }); });
      if (vals.length > 1) { c.strokeStyle = "#60a5fa"; c.lineWidth = 2; c.beginPath(); vals.forEach((v, i) => { const x = L0 + (R0 - L0) * (i + 0.5) / Math.max(8, vals.length); i ? c.lineTo(x, Y(v)) : c.moveTo(x, Y(v)); }); c.stroke(); }
      vals.forEach((v, i) => { const x = L0 + (R0 - L0) * (i + 0.5) / Math.max(8, vals.length), bad = ucl != null && (v > ucl || v < lcl);
        c.fillStyle = bad ? "#ef4444" : "#bfdbfe"; c.beginPath(); c.arc(x, Y(v), bad ? 6 : 4, 0, TAU); c.fill(); });
    };
    const ms = subs.map((s) => s.m), rs = subs.map((s) => s.r);
    if (ms.length) {
      const lo = Math.min(...ms, lim2 ? lim2.lcl : Infinity) - 1, hi = Math.max(...ms, lim2 ? lim2.ucl : -Infinity) + 1;
      draw(50, H / 2 - 10, ms, lo, hi, lim2 ? lim2.ucl : null, lim2 ? lim2.lcl : null, lim2 ? lim2.xbb : null, "X̄ карт, г");
      const rlo = 0, rhi = Math.max(...rs, lim2 ? lim2.rucl : 1) * 1.15;
      draw(H / 2 + 10, H - 90, rs, rlo, rhi, lim2 ? lim2.rucl : null, lim2 ? lim2.rlcl : null, lim2 ? lim2.rb : null, "R карт, г");
    } else txt(c, "Шугамыг ажиллуулж өгөгдөл цуглуул", W / 2, H / 2, { f: F(22, 700), a: "center", c: "#475569" });
    const r2 = [["Cp / Cpk", cpk ? `${nf(cpk.cp, 2)} / ${nf(cpk.cpk, 2)}` : "—"], ["OIML багц", oiml ? (oiml.ok ? "нийцнэ" : "нийцэхгүй") : "—"], ["Дэд бүлэг", String(subs.length)]];
    r2.forEach((row, i) => { const x = 30 + i * (W / 3); txt(c, row[0], x, H - 56, { f: F(17, 600), c: "#94a3b8" }); txt(c, row[1], x, H - 28, { f: F(22, 800), c: "#e2e8f0" }); });
    mon.refresh();
  }
  function drawPanel() {
    const rows = [["Бүтээгдэхүүн", `${pr()[0]} (Qn ${Qn()} г)`], ["Зорилт / σ", `${nf(tgt(), 1)} г · ${nf(sg(), 2)} г`],
      ["TNE (OIML R 87)", nf(tneOf(), 2) + " г"], ["Дэд бүлэг", `${subs.length} × n = ${nn()}`],
      ["X̿ / R̄", lim2 ? `${nf(lim2.xbb, 2)} / ${nf(lim2.rb, 2)}` : "—"],
      ["Cpk", cpk ? nf(cpk.cpk, 3) : "—", cpk ? (cpk.cpk >= 1.33 ? "#4ade80" : cpk.cpk >= 1 ? "#fbbf24" : "#f87171") : "#64748b"],
      ["Дохио (Western Electric)", rules ? `${rules.out.length} / анхаар ${rules.warn.length}` : "—", rules && rules.out.length ? "#f87171" : "#e2e8f0"]];
    board(pnl.scr, { t: "СТАНДАРТЫН ТОХИРЛЫН ҮНЭЛГЭЭ", s: "X̄–R · Cpk · OIML", rows, kw: 0.5,
      msg: job ? `Дээж авч байна: ${subs.length}/${job.n}` : oiml ? (oiml.ok ? "Багц нийцнэ" : "Багц нийцэхгүй") : "Шугамыг ажиллуул", mc: job ? "#38bdf8" : oiml ? (oiml.ok ? "#4ade80" : "#f87171") : "#93c5fd" });
    chk.scr.set(subs.length ? [nf(subs[subs.length - 1].m, 1) + " г"] : ["бэлэн"]);
    filler.scr.set([`зорилт ${nf(tgt(), 1)} г`]);
    drawMon();
  }

  return {
    title: "Хүнсний чанарын стандартын үнэлгээ: X̄–R хяналтын карт, Cp/Cpk, OIML R 87 багцын шалгалт",
    goal: "Савлалтын шугамаас дэд бүлгээр дээж авч <b>X̄–R хяналтын карт</b> байгуулж (A₂, D₃, D₄, d₂), Western Electric-ийн дүрмээр тусгай шалтгааныг илрүүлэх; <b>C<sub>p</sub>, C<sub>pk</sub></b>-аар процессын чадамжийг үнэлэх; <b>OIML R 87</b>-ийн дүрмээр (дундаж, T1, T2, TNE) урьдчилан савласан багцыг шалгаж, илүү дүүргэлтийн зардлыг тооцох.",
    kit: ["Дүүргэгч машин (8 толгой, эзлэхүүн/жингээр)", "Хяналтын жин (checkweigher), гологдол гаргах хаалга", "Баталгаажсан II ангиллын жин, эталон жин", "X̄–R картын маягт ба хүчин зүйлийн хүснэгт", "OIML R 87 / MNS-ийн багцын шалгалтын заавар"],
    theory: "<p><b>X̄–R карт</b> (ISO 7870-2): X̿ ± A₂R̄ — дэд бүлгийн дунджийн хязгаар; R картын D₄R̄, D₃R̄. Процессын хазайлт σ̂ = R̄/d₂. Дэд бүлгийг богино хугацаанд (дотоод хэлбэлзэл) авна.</p>" +
      "<p><b>Western Electric-ийн дүрэм:</b> 1) нэг цэг 3σ-ээс гадна; 2) дараалсан 3-аас 2 нь нэг талд 2σ-ээс гадна; 3) 5-аас 4 нь 1σ-ээс гадна; 4) 8 цэг төв шугамын нэг талд. Эдгээр нь тусгай шалтгааныг эрт илрүүлнэ.</p>" +
      "<p><b>Чадамж:</b> C<sub>p</sub> = (USL − LSL)/6σ̂ — боломж; C<sub>pk</sub> = min[(USL − μ)/3σ̂, (μ − LSL)/3σ̂] — бодит байдал. C<sub>pk</sub> ≥ 1.33 (4σ) — хүлээн авна. Процесс хяналтад байж байж чадамжийг үнэлнэ.</p>" +
      "<p><b>OIML R 87 (3 дүрэм):</b> 1) багцын дундаж ≥ Q<sub>n</sub> (статистик шалгуур x̄ − k·s ≥ Q<sub>n</sub>); 2) TNE-ээс их дутуу сав (T1) нь зөвшөөрөгдөх тооноос ихгүй; 3) 2·TNE-ээс их дутуу (T2) сав байхгүй. TNE нь Q<sub>n</sub>-ээс хамаарна (100–200 г: 4.5 г; 200–300 г: 9 г; 300–500 г: 3 %; 500–1000 г: 15 г).</p>" +
      "<p><b>Эдийн засаг:</b> зорилтыг Q<sub>n</sub> + k·σ-д тавих нь T1-ийн эрсдэл ба илүү дүүргэлтийн зардлын тэнцвэр; σ-г бууруулах нь зорилтыг доошлуулах боломжийг өгнө.</p>",
    safety: "Шугам ажиллаж байхад хамгаалалтын хаалтыг нээхгүй; тохируулга хийхдээ LOTO. Дүүргэх толгойн доор гар оруулахгүй. Шилэн сав хагарвал тухайн бүсийн бүх бүтээгдэхүүнийг шилний бодлогын дагуу устгана. Хяналтын жинг ээлж бүр эталон жингээр шалгаж, бүртгэнэ.",
    steps: ["Шугамыг ажиллуулж дэд бүлгийн дээж цуглуулах", "X̄–R картын хязгаарыг тооцоолох", "Western Electric-ийн дүрмээр дохиог шалгах", "Cp/Cpk-аар чадамжийг үнэлэх", "OIML R 87-оор багцыг шалгаж зардлыг тооцох"],
    params: [
      { k: "prd", n: "Бүтээгдэхүүн", opts: Object.entries(PRD2).map(([k, v]) => [k, `${v[0]} — Qn ${v[1]} г`]), v: "jam" },
      { k: "off", n: "Зорилтын илүүдэл (Qn-ээс)", u: "г", min: -5, max: 15, step: 0.5, v: 6 },
      { k: "sd", n: "Дүүргэгчийн σ", u: "г", min: 0.3, max: 8, step: 0.1, v: 2.4 },
      { k: "n", n: "Дэд бүлгийн хэмжээ n", min: 2, max: 8, step: 1, v: 5 },
      { k: "ns", n: "Дэд бүлгийн тоо", min: 10, max: 30, step: 1, v: 20 },
      { k: "dr", n: "Шилжилт (дэд бүлэг тутамд)", u: "г", min: -0.3, max: 0.3, step: 0.05, v: 0.05 },
      { k: "sp", n: "Тусгай шалтгаан эхлэх дэд бүлэг", min: 5, max: 30, step: 1, v: 14 },
      { k: "ss", n: "Тусгай шалтгааны хэмжээ", u: "г", min: 0, max: 6, step: 0.5, v: 2.5 },
      { k: "cv", n: "График", opts: [["chart", "X̄ ба R"], ["hist", "Жингийн гистограм"]], v: "chart" },
    ],
    actions: [{ k: "run", n: "Шугамыг ажиллуулах", pri: true, icon: "play" }, { k: "lim", n: "Хяналтын хязгаар тооцох", icon: "calc" },
      { k: "rule", n: "Картын дүрэм шалгах", icon: "search" }, { k: "cpk", n: "Cp / Cpk", icon: "chart" },
      { k: "oiml", n: "OIML R 87 багцын шалгалт", icon: "check" }, { k: "new", n: "Шинэ ээлж", icon: "shuffle" }],
    chart: { x: "Дэд бүлэг", y: "X̄, г", type: "both", series: [{ n: "X̄", c: "#2563eb" }] },
    cols: ["Алхам", "X̄ / утга", "R / утга", "Дэлгэрэнгүй", "Шалгуур", "Нэмэлт", "Дүгнэлт"],
    view: { pos: [0.2, 7.6, 13.0], target: [0.2, 1.2, 0] },
    reset() { seed = newSeed(); subs = []; lim2 = null; rules = null; cpk = null; oiml = null; job = null; gate2.visible = false; X.setParam("sd", pr()[2]); X.clearRows(); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "prd") { X.setParam("sd", pr()[2]); subs = []; lim2 = null; cpk = null; oiml = null; rules = null; X.clearRows(); X.result(null); } setChart(); dirty = true; },
    onAction(k) {
      if (k === "run") { if (job) return; runLine(); }
      else if (k === "lim") limits();
      else if (k === "rule") checkRules();
      else if (k === "cpk") doCpk();
      else if (k === "oiml") doOIML();
      else if (k === "new") { seed = newSeed(); subs = []; lim2 = null; rules = null; cpk = null; oiml = null; X.clearRows(); X.result(null); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      const sp = job ? 2.2 : 0.7;
      for (let i = 0; i < NJ; i++) { const x = ((performance.now() / 1000 * sp + i * 0.8) % 11.2) - 5.6; put(jars, i, x, 1.14, 0.6); }
      jars.instanceMatrix.needsUpdate = true;
      gate2.visible = !!(job && subs.length && subs[subs.length - 1].m < Qn() - tneOf());
      if (job) { job.t += dt; const want = Math.min(job.n, Math.floor(job.t / 0.28));
        while (subs.length < want) { takeSub(subs.length); dirty = true; }
        if (subs.length >= job.n) { job = null; X.note(`${subs.length} дэд бүлэг цуглуулав`); setChart(); dirty = true; } }
      if (dirty && g10(dt)) { dirty = false; drawPanel(); }
    },
    read() {
      const r = [["Qn / TNE", `${Qn()} / ${nf(tneOf(), 2)}`, "г"], ["Дэд бүлэг", subs.length]];
      if (lim2) r.push(["X̿", nf(lim2.xbb, 2), "г"], ["σ̂ = R̄/d₂", nf(lim2.sHat, 2), "г"]);
      if (cpk) r.push(["Cp / Cpk", `${nf(cpk.cp, 2)} / ${nf(cpk.cpk, 2)}`]);
      if (oiml) r.push(["OIML T1 / T2", `${oiml.t1} / ${oiml.t2}`], ["Багц", oiml.ok ? "нийцнэ" : "нийцэхгүй"]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, subs: subs.slice(-30).map((s) => [s.k, +s.m.toFixed(3), +s.r.toFixed(3)]), lim: lim2, cpk, oiml: oiml ? { N: oiml.N, m: oiml.m, s2: oiml.s2, t1: oiml.t1, t2: oiml.t2, ok: oiml.ok, tne: oiml.tne } : null, rules: rules ? { out: rules.out.length, warn: rules.warn.length } : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = sseed(s.seed, seed);
      if (Array.isArray(s.subs)) subs = s.subs.slice(-30).filter(Array.isArray).map((a, i) => ({ k: iclamp(num(a[0], 1, 999, i + 1), 1000) || i + 1, m: num(a[1], 0, 1e5, Qn()), r: num(a[2], 0, 1e4, 0), v: [] }));
      lim2 = s.lim && typeof s.lim === "object" ? { xbb: num(s.lim.xbb, 0, 1e5, Qn()), rb: num(s.lim.rb, 0, 1e4, 1), ucl: num(s.lim.ucl, 0, 1e5, Qn() + 1), lcl: num(s.lim.lcl, 0, 1e5, Qn() - 1), rucl: num(s.lim.rucl, 0, 1e4, 1), rlcl: num(s.lim.rlcl, 0, 1e4, 0), sHat: num(s.lim.sHat, 0.01, 1e3, 1) } : null;
      cpk = s.cpk && typeof s.cpk === "object" ? { cp: num(s.cpk.cp, 0, 100, 0), cpk: num(s.cpk.cpk, -10, 100, 0), ppm: num(s.cpk.ppm, 0, 1e6, 0), lsl: num(s.cpk.lsl, 0, 1e5, 0), usl: num(s.cpk.usl, 0, 1e5, 0) } : null;
      oiml = s.oiml && typeof s.oiml === "object" ? { N: iclamp(num(s.oiml.N, 1, 300, 50), 301) || 1, m: num(s.oiml.m, 0, 1e5, Qn()), s2: num(s.oiml.s2, 0, 1e4, 0), t1: iclamp(num(s.oiml.t1, 0, 300, 0), 301), t2: iclamp(num(s.oiml.t2, 0, 300, 0), 301), ok: !!s.oiml.ok, tne: num(s.oiml.tne, 0, 1e3, tneOf()), cTab: 5, cost: 0 } : null;
      rules = s.rules && typeof s.rules === "object" ? { out: new Array(iclamp(num(s.rules.out, 0, 50, 0), 51)).fill([0, ""]), warn: new Array(iclamp(num(s.rules.warn, 0, 50, 0), 51)).fill([0, ""]) } : null;
      setChart(); dirty = true;
    },
    dispose() { disp(convM, jarM, jars.geometry, conv.geometry); },
  };
};

/* ==TAIL== */

L.sim("fqa", (X, mode, sub) => (M[mode] || M.phys)(X, sub));
})();
