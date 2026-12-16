/* surgalt.mn — лабораторийн хөдөлгүүр «expl»: ашигт малтмалын эрэл, хайгуул (их сургуулийн геологи, уул уурхайн хөтөлбөр).
   prep    — дээж бэлтгэл: бутлах → хуваах → нунтаглах схем, Ричардс–Чечоттын Q = k·d², Гийн үндсэн дээжлэлтийн алдаа (номограм),
             ширхэгийн Монте-Карло давхар шинжилгээ (бөөмийн нөлөө), шигшүүрийн хяналт, бохирдол / тоосны алдагдал;
   fire    — алт, мөнгөний галын шинжилгээ: флюсийн тооцоо (PbO, Na₂CO₃, бура, SiO₂, гурил, KNO₃), ангижруулах чадвар → верклей,
             шаарын силикатын зэрэг, штейн, купеляци (Pb–t), ялгалт (Ag:Au), микрожин / AAS төгсгөл, CRM ба хоосон дээж;
   geochem — хөрсний литогеохимийн зураглал: далд биетийн анхдагч хүрээ, хучаас, налуугийн шилжилт, лог-нормал дэвсгэр,
             босго (x̄+2σ, медиан+2MAD, магадлалын график), изоконцентрацийн зураг, бүсчлэл, өрөмдлөгийн цэг;
   core    — керний баримтжуулалт: TCR, SCR, RQD (өрөмдлөгийн хугарлыг тоолохгүй), FF, α → жинхэнэ зузаан, дээжийн интервал,
             захын агуулга / хамгийн бага өргөн / дотоод хаягдлын дүрмээр композит, Архимедийн эзлэхүүн жин;
   block   — блок загвар: нөхцөлгүй симуляц («үнэн»), цооногийн композит, хүрээ, полигон / IDW² / IDW³ / энгийн кригинг,
             агуулга–тоннын муруй, зэрэглэл (баттай/бодитой/боломжтой), swath шалгалт, нягтруулах өрөмдлөг, үнэнтэй харьцуулалт;
   vario   — туршилтын семивариограмм (лаг, чиглэл, хүлцэл), загвар (бөмбөрцөг/экспоненциал/Гаусс), анизотроп,
             энгийн кригингийн систем (жин λ, μ, σ²_OK), 40×40 кригингийн зураг ба дисперс, leave-one-out хөндлөн шалгалт, IDW;
   qaqc    — шинжилгээний чанарын хяналт: CRM-ийн Шухартын карт (±2SD/±3SD), хоосон дээж, давхар дээжийн HARD / RMA,
             лабораторийн хувилбарууд (хазайлт, дрейф, бохирдол, сэлгэлт), багцын шийдвэр, өгөгдлийн сангийн логик шалгалт.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (талбай / ордыг масштабтай диорамаар үзүүлнэ, масштабыг шошгонд заана).
   Хэмжилтийн шуугиан seed-тэй (давтагдах), кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : v > 0 && +t !== 0 ? "+" : "") + t; };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending, vertexColors: !!o.vc }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _p = T ? new T.Vector3() : null, _c = T ? new T.Color() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// өнгөний шатлал (агуулгын легенд): 0 → цэнхэр, 0.25 → цайвар ногоон, 0.5 → шар, 0.75 → улбар шар, 1 → хар улаан
const RAMP = ["#1e40af", "#0ea5e9", "#22c55e", "#facc15", "#f97316", "#dc2626", "#7f1d1d"];
const ramp = (t) => { t = clamp(fin(t), 0, 1) * (RAMP.length - 1); const i = Math.min(RAMP.length - 2, Math.floor(t)); return mix(RAMP[i], RAMP[i + 1], t - i); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { if (!m.geometry?.userData?.keep) m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// нэгж геометр (дахин ашиглах; kill-ээр устгагдахгүй, mode.dispose-д чөлөөлнө)
function keepGeo(g) { g.userData.keep = true; return g; }

/* ---------- seed-тэй санамсаргүй тоо, статистик ---------- */
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const hashS = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// Пуассоны тоо (λ < 40 — Кнут, их үед хэвийн ойролцоолол)
function poisson(r, lam) { if (!(lam > 0)) return 0; if (lam < 40) { const Lm = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > Lm); return k - 1; } return Math.max(0, Math.round(lam + Math.sqrt(lam) * gss(r))); }
// Гамма(k, 1) (Марсаглия–Цан) — бөөмийн нөлөөтэй хазгай тархалтад
function gammaR(r, k) { if (k < 1) { const u = r(); return gammaR(r, k + 1) * Math.pow(u || 1e-9, 1 / k); } const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { x = gss(r); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r(); if (u < 1 - 0.0331 * x * x * x * x || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; } }
// хэвийн тархалтын урвуу функц (Acklam), Φ(x)
function invN(p) {
  p = clamp(p, 1e-10, 1 - 1e-10);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - 0.02425) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
const sdv = (a) => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
const quant = (a, q) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), i = clamp(q, 0, 1) * (s.length - 1), k = Math.floor(i); return k + 1 < s.length ? lerp(s[k], s[k + 1], i - k) : s[k]; };
const median = (a) => quant(a, 0.5);
const corr = (a, b) => { const n = Math.min(a.length, b.length); if (n < 3) return NaN; const ma = mean(a), mb = mean(b); let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; } return sab / Math.sqrt(saa * sbb || 1e-30); };
// Гауссын арилгалт (тэргүүлэх элемент сонгож) — A: n×n Float64Array (эвдэрнэ), b: n → x эсвэл null
function gsolve(A, b, n) {
  let sc = 0; for (let i = 0; i < n * n; i++) sc = Math.max(sc, Math.abs(A[i])); if (!(sc > 0)) return null;
  for (let k = 0; k < n; k++) {
    let p = k, mx = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > mx) { mx = v; p = i; } }
    if (!(mx > sc * 1e-13)) return null;
    if (p !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
    const akk = A[k * n + k];
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / akk; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; }
  }
  const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; }
  for (let i = 0; i < n; i++) if (!Number.isFinite(x[i])) return null;
  return x;
}
// вариограммын загвар: γ(h) (C0 — бөөмийн нөлөө, C — бүтцийн хэсэг, a — нөлөөний зай; h > 0 үед C0 нэмэгдэнэ)
function vgm(type, h, C0, C, a) {
  if (h <= 1e-9) return 0; const r = h / Math.max(a, 1e-9);
  const s = type === "exp" ? 1 - Math.exp(-3 * r) : type === "gau" ? 1 - Math.exp(-3 * r * r) : r >= 1 ? 1 : 1.5 * r - 0.5 * r * r * r;
  return C0 + C * s;
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
const ltk = (a, b) => { const out = []; for (let e = Math.floor(lg(a)); e <= Math.ceil(lg(b)); e++) for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (v >= a * 0.999 && v <= b * 1.001) out.push(+v.toPrecision(6)); } return out.length > 9 ? out.filter((v) => Math.abs(lg(v) - Math.round(lg(v))) < 1e-6) : out; };
const tkf = (v) => { const a = Math.abs(v); return a >= 1e4 || (a > 0 && a < 1e-3) ? v.toExponential(0).replace("e+", "e") : String(+v.toPrecision(4)); };
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, under, over}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.4, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? ltk(xa, xb) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? ltk(ya, yb) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(o.yf ? o.yf(v) : tkf(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(o.xf ? o.xf(v) : tkf(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || !Number.isFinite(p[0])) { pen = false; continue; } if (pen) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), p[2] ? s.dots * p[2] : s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash(ln.dash || [8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.85, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: o.bg || "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
function legend(c, items, x, y, o = {}) { const fs = o.fs || 18; let cx = x; for (const [n, col, dash] of items) { c.strokeStyle = c.fillStyle = col; c.lineWidth = 4; c.setLineDash(dash || []); c.beginPath(); c.moveTo(cx, y); c.lineTo(cx + 26, y); c.stroke(); c.setLineDash([]); txt(c, n, cx + 32, y, { f: F(fs, 700), c: o.c || "#334155" }); c.font = F(fs, 700); cx += 50 + c.measureText(n).width; } }

/* ---------- 3D туслах ---------- */
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// жижиг тэмдэглэлийн хуудас (суурьтай)
function plate(X, str, o = {}) {
  const g = new T.Group(), t = X.text(str, { w: o.w || 1.6, size: o.size || 54, color: o.color || "#0f172a", bg: o.bg || "#fef3c7" });
  const h = t.geometry.parameters.height, w = t.geometry.parameters.width;
  const bk = X.box(w + 0.08, h + 0.08, 0.04, o.frame || "#475569"); bk.position.set(0, 0.25, -0.03); g.add(bk);
  t.position.set(0, 0.25 + (h + 0.08) / 2, 0.0); g.add(t);
  const st = X.box(0.06, 0.25, 0.06, "#64748b"); st.position.set(0, 0, -0.03); g.add(st);
  const ft = X.box(0.5, 0.03, 0.3, "#475569"); ft.position.set(0, 0, -0.03); g.add(ft);
  return g;
}
// электрон жин: {g, scr, panY, set(str)}
function balance(X, o = {}) {
  const w = o.w || 1.5, d = o.d || 1.6, dev = X.device({ w, h: 0.42, d, color: o.color || "#e9edf3", screen: { w: w * 0.62, h: 0.2, y: 0.25, bg: "#0b1a12" } });
  const pan = X.cyl(o.pr || 0.5, o.pr || 0.5, 0.035, "#d0d6dd", { m: 0.85, r: 0.25 }); pan.position.set(0, 0.47, -0.12); dev.g.add(pan);
  const st = X.cyl(0.07, 0.07, 0.06, "#9aa3ad", { m: 0.6 }); st.position.set(0, 0.42, -0.12); dev.g.add(st);
  if (o.shield) { const sh = X.box(w * 0.9, 0.9, d * 0.7, X.glass()); sh.position.set(0, 0.42, -0.12); sh.renderOrder = 2; dev.g.add(sh); }
  return { g: dev.g, scr: dev.scr, panY: 0.5, panZ: -0.12, set(s) { setS(dev.scr, s); } };
}
// дээжийн даавуун / полиэтилен уут (шошготой): Group, суурь y=0
function bagMesh(X, o = {}) {
  const g = new T.Group(), h = o.h || 0.7, r = o.r || 0.26, m = typeof o.c === "object" ? o.c : X.mat(o.c || "#e8dcc2", { r: 0.9 });
  const prof = [[0.001, 0], [r * 0.9, 0], [r, 0.08], [r * 1.02, h * 0.55], [r * 0.82, h * 0.86], [r * 0.34, h], [r * 0.26, h * 1.04], [0.001, h * 1.04]];
  const body = X.lathe(prof, m, { seg: 18 }); body.scale.z = 0.72; g.add(body);
  const tie = X.cyl(r * 0.28, r * 0.3, 0.05, "#7c5a2e"); tie.position.y = h * 0.93; g.add(tie);
  if (o.tag) { const t = X.text(o.tag, { w: r * 1.5, size: 44, color: "#111827", bg: o.tagBg || "#fde68a" }); t.position.set(0, h * 0.45, r * 0.74); g.add(t); }
  return g;
}
// сорох шүүгээ / яндан (дээвэр, хоолой) — {g}
function hood(X, w, d, y, o = {}) {
  const g = new T.Group(), c = o.c || "#cbd5e1";
  const cn = X.lathe([[w * 0.5, 0], [w * 0.18, 0.55], [w * 0.1, 0.62]], X.mat(c, { m: 0.55, r: 0.4, side: 2 }), { seg: 4 }); cn.rotation.y = Math.PI / 4; cn.scale.z = d / w; cn.position.y = y; g.add(cn);
  const duct = X.cyl(w * 0.1, w * 0.1, 3, c, { m: 0.55, r: 0.4 }); duct.position.y = y + 0.6; g.add(duct);
  return g;
}
// хүний дүрс (хээрийн баг): {g, legL, legR, armL, armR}
function person(X, o = {}) {
  const g = new T.Group(), s = o.s || 1, cm = X.mat(o.c || "#f97316", { r: 0.7 }), pm = X.mat("#334155", { r: 0.8 });
  const legL = new T.Group(), legR = new T.Group(); legL.position.set(-0.05 * s, 0.36 * s, 0); legR.position.set(0.05 * s, 0.36 * s, 0); g.add(legL, legR);
  [legL, legR].forEach((lg2) => { const m = X.cyl(0.035 * s, 0.03 * s, 0.36 * s, pm); m.position.y = -0.36 * s; lg2.add(m); });
  const body = X.cyl(0.07 * s, 0.08 * s, 0.32 * s, cm); body.position.y = 0.36 * s; g.add(body);
  const head = X.sphere(0.055 * s, "#e0b48a", { seg: 12 }); head.position.y = 0.76 * s; g.add(head);
  const hat = X.cyl(0.06 * s, 0.065 * s, 0.035 * s, o.hat || "#fbbf24"); hat.position.y = 0.79 * s; g.add(hat);
  const armL = new T.Group(), armR = new T.Group(); armL.position.set(-0.09 * s, 0.66 * s, 0); armR.position.set(0.09 * s, 0.66 * s, 0); g.add(armL, armR);
  [armL, armR].forEach((a) => { const m = X.cyl(0.025 * s, 0.022 * s, 0.3 * s, cm); m.position.y = -0.3 * s; a.add(m); });
  return { g, legL, legR, armL, armR };
}
// эрдэс / чулуулгийн толботой бүтэц (канвас) — материалын map
function speckTex(base, dots, seed, n = 900, o = {}) {
  const [cv, c] = canvas(o.w || 256, o.h || 256), r = rng(seed);
  c.fillStyle = base; c.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < n; i++) { c.fillStyle = dots[(r() * dots.length) | 0]; const s = (o.s || 2.2) * (0.5 + r()); c.fillRect(r() * cv.width, r() * cv.height, s, s * (0.6 + r() * 0.8)); }
  if (o.veins) for (let i = 0; i < o.veins; i++) { c.strokeStyle = o.vc || "rgba(255,255,255,.75)"; c.lineWidth = 1 + r() * 2.5; c.beginPath(); const y0 = r() * cv.height; c.moveTo(0, y0); c.bezierCurveTo(cv.width * 0.3, y0 + (r() - 0.5) * 80, cv.width * 0.6, y0 + (r() - 0.5) * 80, cv.width, y0 + (r() - 0.5) * 60); c.stroke(); }
  return cv;
}
// канвас дэлгэцийг (X.screen) зурах — зөвхөн өөрчлөгдсөн үед
const redraw = (scr, key, fn) => { if (scr._k === key) return; scr._k = key; scr.set(fn); };

const EX = {};

/* ======================= prep — Дээж бэлтгэл, Гийн дээжлэлтийн алдаа ======================= */
EX.prep = (X) => {
  // Хүдрийн шинж: g — агуулга; Гийн тогтмол: a_L = g / (эрдэс дэх элемент), ρ_m, ρ_g, d_ℓ (см), f, g;
  // алтанд — Франсуа-Бонгарсоны туршилтаар тохируулсан σ² = K·d^α / M (d см, M г), d_Au — алтны ширхэгийн хэмжээ (нунтаглахад багасдаггүй)
  const ORE = {
    auc: { n: "Алтны кварцын судал (2 г/т, бүдүүн алт)", g: 2.0, u: "г/т", el: "Au", au: true, K: 1200, al: 1.5, dAu: 0.02, sa: 0.05, prev: 28, smear: -0.025, rock: "#d8d2c4", dots: ["#f5f5f4", "#a8a29e", "#c9a227", "#78716c", "#b45309"] },
    auf: { n: "Нарийн ширхэгт алт (1.2 г/т, сульфидтэй)", g: 1.2, u: "г/т", el: "Au", au: true, K: 150, al: 1.5, dAu: 0.003, sa: 0.04, prev: 15, smear: -0.006, rock: "#9ca3af", dots: ["#d1d5db", "#4b5563", "#ca8a04", "#6b7280"] },
    cu: { n: "Зэсийн порфир 0.5 % Cu (халькопирит)", g: 0.5, u: "%", el: "Cu", mc: 34.6, rm: 4.2, rg: 2.7, dl: 0.015, f: 0.5, gg: 0.25, sa: 0.02, prev: 2.6, smear: 0, rock: "#8b8f86", dots: ["#c8b560", "#4b5563", "#a3a3a3", "#3f6212"] },
    fe: { n: "Төмрийн хүдэр 45 % Fe (магнетит)", g: 45, u: "%", el: "Fe", mc: 72.4, rm: 5.18, rg: 2.8, dl: 0.02, f: 0.5, gg: 0.25, sa: 0.005, prev: 64, smear: 0, rock: "#3f3f46", dots: ["#18181b", "#52525b", "#7f1d1d", "#a1a1aa"] },
    coal: { n: "Нүүрс (үнслэг 18 %)", g: 18, u: "% үнс", el: "Үнс", mc: 100, rm: 2.6, rg: 1.4, dl: 0.1, f: 0.5, gg: 0.25, sa: 0.01, prev: 35, smear: 0, rock: "#1f2023", dots: ["#0a0a0a", "#3f3f46", "#71717a", "#a8a29e"] },
  };
  const ore = () => ORE[X.p.ore] || ORE.auc;
  const D0 = 25, CHUTE = 15, MILLMAX = 3.0; // анхны дээжийн том ширхэг, мм; Жонсын хуваагчийн ховил, мм; LM5 тосгуурын багтаамж, кг
  // Kd(d) — σ² = Kd·(1/M_S − 1/M_L), M грамм
  function Kd(dmm, o = ore()) {
    const d = dmm / 10;
    if (o.au) return o.K * Math.pow(Math.max(d, o.dAu), o.al);
    const a = clamp(o.g / o.mc, 1e-9, 0.999), c = (1 - a) / a * ((1 - a) * o.rm + a * o.rg), l = Math.min(1, Math.sqrt(o.dl / d));
    return o.f * o.gg * c * l * d * d * d;
  }
  const s2 = (dmm, Ms, Ml) => Math.max(0, Kd(dmm) * (1 / Math.max(Ms, 1e-6) - (Ml ? 1 / Ml : 0)));

  /* ---- 3D: дээж бэлтгэлийн шугам ---- */
  const steel = "#c3c9d1", green = "#2f6f55", rockTex = ctex(speckTex(ore().rock, ore().dots, 7, 1400));
  const rockM = own(X, "#ffffff", { r: 0.95, map: rockTex }), rockM2 = own(X, ore().rock, { r: 0.9, flat: true });
  // хатаах шүүгээ
  const OV = [-6.55, -1.55];
  const oven = new T.Group(); X.add(oven, OV[0], 0, OV[1], 0.25);
  oven.add(X.rbox(2.0, 2.4, 1.8, 0.08, "#e7ebf0", { r: 0.5 }));
  const ovIn = X.box(1.7, 1.55, 0.05, "#1f2937", { r: 0.7 }); ovIn.position.set(0, 0.42, 0.88); oven.add(ovIn);
  [0.75, 1.3].forEach((y) => { const tr = X.box(1.5, 0.04, 0.05, "#9ca3af", { m: 0.6 }); tr.position.set(0, y, 0.92); oven.add(tr); });
  const ovWin = X.box(1.75, 1.6, 0.03, own(X, "#334155", { op: 0.45, r: 0.1 })); ovWin.position.set(0, 0.4, 0.95); ovWin.renderOrder = 2; oven.add(ovWin);
  const ovGlow = X.box(1.6, 1.4, 0.02, basic(X, { c: "#f97316", op: 0.0 })); ovGlow.position.set(0, 0.5, 0.9); oven.add(ovGlow);
  const ovs = X.screen(0.7, 0.24, { px: 200, bg: "#111827", fg: "#fca5a5", init: "105 °C" }); ovs.mesh.position.set(-0.5, 2.18, 0.91); oven.add(ovs.mesh);
  X.tag(oven, "Хатаах шүүгээ 105 °C — дээжийг тогтмол масс хүртэл хатаана (чийгтэй дээж бутлуур, хуваагчийг бөглөнө)");
  // хацарт бутлуур
  const JX = -3.85, JZ = -0.75, jaw = new T.Group(); X.add(jaw, JX, 0, JZ);
  jaw.add(X.box(1.5, 0.28, 1.6, "#374151", { m: 0.4, r: 0.5 }));
  [-0.58, 0.58].forEach((x) => { const p = X.box(0.12, 1.45, 1.3, green, { m: 0.35, r: 0.45 }); p.position.set(x, 0.28, 0); jaw.add(p); });
  const fixJ = X.box(1.0, 1.05, 0.14, "#6b7280", { m: 0.7, r: 0.35 }); fixJ.position.set(0, 0.52, -0.42); fixJ.rotation.x = 0.18; jaw.add(fixJ);
  const pit = new T.Group(); pit.position.set(0, 1.62, 0.38); jaw.add(pit);
  const movJ = X.box(1.0, 1.1, 0.14, "#6b7280", { m: 0.7, r: 0.35 }); movJ.position.set(0, -1.1, 0); movJ.rotation.x = -0.2; pit.add(movJ);
  const hop = X.lathe([[0.5, 0], [0.95, 0.6], [0.97, 0.62]], X.mat("#4b6b5b", { m: 0.4, r: 0.45, side: 2 }), { seg: 4 }); hop.rotation.y = Math.PI / 4; hop.scale.z = 0.85; hop.position.y = 1.7; jaw.add(hop);
  const fly = []; [-0.72, 0.72].forEach((x) => { const fw = new T.Group(); fw.position.set(x, 1.25, 0.38); jaw.add(fw);
    const d = X.cyl(0.55, 0.55, 0.1, "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); d.rotation.z = Math.PI / 2; d.position.x = -0.05; fw.add(d);
    const sp = X.box(0.12, 1.0, 0.1, "#9ca3af", { m: 0.7 }); sp.position.set(x > 0 ? 0.06 : -0.06, -0.5, 0); fw.add(sp); fly.push(fw); });
  const drawer = X.box(0.95, 0.3, 0.75, "#64748b", { m: 0.5, r: 0.4 }); drawer.position.set(0, 0.29, 0.55); jaw.add(drawer);
  const hdl = X.box(0.4, 0.06, 0.06, "#111827"); hdl.position.set(0, 0.45, 0.95); jaw.add(hdl);
  const guard = X.box(1.36, 0.06, 0.9, own(X, "#fde047", { op: 0.55 })); guard.position.set(0, 2.32, 0); jaw.add(guard);
  X.tag(jaw, "Хацарт бутлуур (−2 мм хүртэл, хаалтын ангархай тохируулна) — хамгаалалтын таг, түгжээтэй");
  const motor = X.cyl(0.28, 0.28, 0.7, "#1e3a8a", { m: 0.4, r: 0.4 }); motor.rotation.z = Math.PI / 2; motor.position.set(JX + 1.25, 0.6, JZ - 0.35); X.add(motor, JX + 1.15, 0.6, JZ - 0.45);
  X.add(hood(X, 2.0, 1.6, 2.75), JX, 0, JZ);
  // шигшүүр (чичиргээт сэгсрэгч + 2 мм, 75 мкм)
  const SX = -1.75, SZ = 1.25, shk = new T.Group(); X.add(shk, SX, 0, SZ);
  shk.add(X.rbox(1.25, 0.35, 1.25, 0.08, "#475569", { r: 0.5 }));
  const sieves = new T.Group(); sieves.position.y = 0.35; shk.add(sieves);
  const [mcv, mc] = canvas(128, 128); mc.fillStyle = "#b8955a"; mc.fillRect(0, 0, 128, 128); mc.strokeStyle = "rgba(60,40,10,.6)"; for (let i = 0; i < 128; i += 4) { mc.beginPath(); mc.moveTo(i, 0); mc.lineTo(i, 128); mc.moveTo(0, i); mc.lineTo(128, i); mc.stroke(); }
  const meshM = own(X, "#ffffff", { r: 0.55, m: 0.4, map: ctex(mcv) });
  [0, 0.34].forEach((y, i) => { const s = X.cyl(0.52, 0.52, 0.3, "#c9a44c", { m: 0.85, r: 0.3, open: true, side: 2 }); s.position.y = y; sieves.add(s);
    const m = new T.Mesh(new T.CircleGeometry(0.5, 28), meshM); m.rotation.x = -Math.PI / 2; m.position.y = y + 0.06; sieves.add(m);
    const t = X.text(i ? "2 мм" : "75 мкм", { w: 0.42, size: 46, color: "#111827", bg: "#fef3c7" }); t.position.set(0, y + 0.15, 0.53); sieves.add(t); });
  const sPile = new T.Mesh(new T.ConeGeometry(0.32, 0.12, 18), rockM); sPile.position.y = 0.76; sPile.visible = false; sieves.add(sPile);
  X.tag(shk, "Чичиргээт сэгсрэгч, шигшүүр 2 мм ба 75 мкм — бутлалт ≥ 90 %, нунтаглалт ≥ 85 % нэвтрэх ёстой");
  // Жонсын ховилт хуваагч
  const RX = 0.15, RZ = -0.55, rif = new T.Group(); X.add(rif, RX, 0, RZ);
  const legM = X.mat("#94a3b8", { m: 0.7, r: 0.3 });
  [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]].forEach(([x, z]) => { const l = X.box(0.06, 0.85, 0.06, legM); l.position.set(x, 0, z); rif.add(l); });
  const rbody = new T.Group(); rbody.position.y = 0.85; rif.add(rbody);
  [-0.6, 0.6].forEach((x) => { const s = X.box(0.04, 0.55, 0.62, "#cbd5e1", { m: 0.75, r: 0.3 }); s.position.set(x, 0, 0); rbody.add(s); });
  for (let i = 0; i < 12; i++) { const x = -0.55 + (i + 0.5) * (1.1 / 12), ch = X.box(1.1 / 12 - 0.012, 0.02, 0.6, i % 2 ? "#b6bec9" : "#d5dbe2", { m: 0.75, r: 0.3 }); ch.position.set(x, 0.2, 0); ch.rotation.x = (i % 2 ? 1 : -1) * 0.55; rbody.add(ch); }
  const rpans = [-1, 1].map((s) => { const p = X.box(1.05, 0.22, 0.5, "#d0d6dd", { m: 0.75, r: 0.3 }); p.position.set(RX, 0, RZ + s * 0.62); X.add(p, RX, 0, RZ + s * 0.62); return p; });
  const panPile = rpans.map((p) => { const c = new T.Mesh(new T.ConeGeometry(0.3, 0.14, 16), rockM); c.scale.x = 1.4; c.visible = false; X.add(c, p.position.x, 0.22, p.position.z); return c; });
  X.tag(rif, `Жонсын ховилт хуваагч (12 ховил, өргөн ${CHUTE} мм ≥ 2.5–3 × том ширхэг) — дээжийг тэнцүү 2 хувааж, нэгийг нь хаягдал болгоно`);
  // цагираган нунтаглагч
  const MX = 2.75, MZ = -0.85, mill = new T.Group(); X.add(mill, MX, 0, MZ);
  const mcab = X.rbox(1.45, 1.25, 1.45, 0.08, "#dfe3e8", { r: 0.45 }); mill.add(mcab);
  const lidP = new T.Group(); lidP.position.set(0, 1.25, -0.7); mill.add(lidP);
  const lid = X.rbox(1.45, 0.12, 1.45, 0.05, "#9aa5b1", { r: 0.4 }); lid.position.set(0, 0, 0.72); lidP.add(lid);
  const bowlG = new T.Group(); bowlG.position.set(0, 1.0, 0); mill.add(bowlG);
  bowlG.add(X.cyl(0.46, 0.46, 0.3, "#4b5563", { m: 0.85, r: 0.3, seg: 32 }));
  const ring = new T.Mesh(new T.TorusGeometry(0.3, 0.05, 10, 32), X.mat("#9ca3af", { m: 0.9, r: 0.25 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; bowlG.add(ring);
  const puck = X.cyl(0.17, 0.17, 0.12, "#9ca3af", { m: 0.9, r: 0.25 }); puck.position.y = 0.26; bowlG.add(puck);
  const pulp = X.cyl(0.43, 0.43, 0.04, "#bfb8a8", { r: 0.95 }); pulp.position.y = 0.27; pulp.visible = false; bowlG.add(pulp);
  const mscr = X.screen(0.62, 0.22, { px: 220, bg: "#0b1a12", init: "LM2 · 0 с" }); mscr.mesh.position.set(0, 0.85, 0.735); mill.add(mscr.mesh);
  X.tag(mill, `Цагираган/дискэн нунтаглагч (тосгуур ≤ ${MILLMAX} кг) — −75 мкм хүртэл; дээж хооронд кварцаар цэвэрлэнэ`);
  X.add(hood(X, 1.9, 1.6, 2.75), MX, 0, MZ);
  // жин
  const bal = balance(X, { w: 1.4, d: 1.5 }); X.add(bal.g, 4.85, 0, 0.75); X.tag(bal.g, "Электрон жин (0.01 г / 0.1 г)");
  // дээжийн уутнууд
  const BAGS = [["ДЭЭЖ EX-0417", "#e8dcc2", "#fde68a"], ["Хаягдал R", "#d6d3d1", "#e5e7eb"], ["Нунтаг P", "#f1f5f9", "#bfdbfe"], ["Давхар D", "#f1f5f9", "#fecaca"]];
  const bags = BAGS.map(([t, c, bg], i) => { const b = bagMesh(X, { c, tag: t, tagBg: bg, h: 0.62 - i * 0.04, r: 0.24 }); X.add(b, 6.1 + (i % 2) * 0.75, 0, -1.6 + i * 0.75, -0.4); X.tag(b, "Дээжийн уут: " + t); return b; });
  // цэвэрлэгээ: кварц, шахсан агаар
  const qtz = X.add(X.bottle({ color: "#e5e7eb", label: "Кварц", h: 0.8, r: 0.24 }), 4.2, 0, -1.7); X.tag(qtz, "Цэвэрлэгээний цэвэр кварц (хоосон дээж) — бутлуур, нунтаглагчийг дээж хооронд угаана");
  const air = X.add(X.tube([[4.7, 0.05, -1.9], [4.9, 0.6, -2.1], [5.0, 1.0, -2.0]], 0.03, "#ef4444"), 0, 0, 0); X.tag(air, "Шахсан агаар — тоосыг сорох шүүгээ рүү үлээнэ");
  // самбар
  const bd = board(X, 6.3, 2.55, { px: 1280, y: 1.35 }); X.add(bd.g, 0.55, 0, -2.95);
  X.tag(bd.g, "Самбар: дээжлэлтийн номограм (lg σ² – lg M) ба давхар шинжилгээний гистограмм");
  // дээжийн тавиур (ачааг станцуудаар зөөнө)
  const tray = new T.Group(); X.add(tray, -5.3, 0, 1.4);
  tray.add(X.box(0.9, 0.06, 0.62, "#cfd5dc", { m: 0.8, r: 0.3 }));
  const pile = new T.Mesh(new T.ConeGeometry(0.36, 0.3, 20), rockM); pile.position.y = 0.06; pile.geometry.translate(0, 0.15, 0); tray.add(pile);
  X.tag(tray, "Дээжийн тавиур");
  // бутлагдах ширхэгүүд (InstancedMesh)
  const NP = 90, pg = new T.DodecahedronGeometry(1, 0), parts = new T.InstancedMesh(pg, rockM2, NP); parts.frustumCulled = false; X.g.add(parts);
  const P = Array.from({ length: NP }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.03, ry: 0, fl: 0 }));
  const hideAll = () => { for (let i = 0; i < NP; i++) { P[i].on = false; _m4.makeScale(0, 0, 0); parts.setMatrixAt(i, _m4); } parts.instanceMatrix.needsUpdate = true; };
  const lbls = [["Хатаах шүүгээ", [OV[0], 2.7, OV[1]]], ["Хацарт бутлуур", [JX, 2.55, JZ + 0.5]], ["Шигшүүр", [SX, 1.35, SZ]], ["Жонсын хуваагч", [RX, 1.55, RZ]], ["Нунтаглагч", [MX, 1.65, MZ + 0.5]], ["Жин", [4.85, 0.9, 0.75]]].map(([t, p]) => X.label(t, p));
  const lblA = new T.Object3D(); lblA.position.y = 0.85; tray.add(lblA); const lblM = X.label("", lblA, { cls: "big" });
  void lbls;

  /* ---- төлөв ---- */
  let R = rng(1), seedN = 0, st = "idle", job = null, cur = null, stages = [], reps = [], prevC = null, passPct = null, emitT = 0, emitK = "", clock = 0;
  const STN = { start: [-5.3, 0, 1.4], oven: [OV[0] + 0.1, 0.75, OV[1] + 0.45], hop: [JX, 2.1, JZ], drawer: [JX, 0.6, JZ + 0.85], sieve: [SX, 1.1, SZ], rif: [RX, 1.5, RZ], mill: [MX, 1.3, MZ + 0.2], bal: [4.85, 0.5, 0.63], bag: [5.6, 0, -0.3] };
  function fresh() {
    seedN++; R = rng(hashS("prep|" + X.p.ore + "|" + seedN));
    cur = { M: 0, Mw: 0, d: D0, dried: false, crushed: false, pulv: false, split: false, charge: 0, bias: 0, loss: 0, done: false, wet: 0.03 + R() * 0.05, Ml: 0 };
    stages = []; reps = []; passPct = null;
  }
  const relS = () => Math.sqrt(stages.reduce((s, g) => s + (g.s2 || 0), 0));
  const totS = () => Math.sqrt(stages.reduce((s, g) => s + (g.s2 || 0), 0) + (cur.charge ? ore().sa ** 2 : 0));
  function addStage(name, d, M, s2v, qmin, kind) {
    const g = { name, d, M, s2: s2v, qmin, kind }; stages.push(g);
    const cum = relS() * 100;
    X.row([name, d >= 1 ? +d.toFixed(1) : +d.toFixed(3), +M.toFixed(M < 0.1 ? 4 : 3), qmin != null ? +qmin.toPrecision(3) : "—", s2v != null ? +(Math.sqrt(s2v) * 100).toFixed(2) : "—", +cum.toFixed(2)]);
    plotNomo(); drawBoard();
  }
  function bump(kind) { // бохирдол (цэвэрлээгүй) ба тоос/түрхэц
    const o = ore();
    if (!X.p.clean) { const f = 0.005 + 0.015 * R(); const add = f * (o.prev - o.g) / o.g; cur.bias += add; X.note(`⚠️ ${kind}: цэвэрлээгүй — өмнөх баян дээжээс ${(f * 100).toFixed(1)} % дамжив (${nfs(add * 100, 1)} %)`, true); }
    if (kind === "Нунтаглалт" && o.smear) { cur.bias += o.smear * (0.6 + 0.8 * R()); }
  }
  // Монте-Карло: шат бүрийн эрдсийн ширхэгийн тоо ~ Пуассон(λ = 1/σ²)
  function replicate() {
    const o = ore(); let v = o.g * (1 + cur.bias);
    for (const g of stages) { if (!(g.s2 > 0)) continue; const lam = 1 / g.s2; v *= lam > 1e5 ? 1 + Math.sqrt(g.s2) * gss(R) : poisson(R, lam) / lam; }
    v *= 1 + o.sa * gss(R);
    return Math.max(0, v);
  }

  /* ---- график (хажуугийн самбар) ба 3D самбар ---- */
  const MR = [1, 1e5];
  function isoLine(dmm) { const out = []; for (let e = 0; e <= 5.001; e += 0.25) out.push([+e.toFixed(2), Kd(dmm) / 10 ** e]); return out; }
  function plotNomo() {
    const dc = +X.p.d, dp = +X.p.p / 1000;
    X.bars(null);
    X.chartCfg({ x: "lg M  (M — дээжийн масс, г)", y: "Харьцангуй дисперс σ²", type: "line", logy: true, yr: [1e-7, 10], xr: [0, 5], series: [{ n: "Протокол", c: "#e11d48" }, { n: `d₀ ${D0} мм`, c: "#94a3b8" }, { n: `d ${dc} мм`, c: "#2563eb" }, { n: `${+X.p.p} мкм`, c: "#16a34a" }], lines: [{ y: 0.01, n: "σ = 10 % (σ² = 0.01)", c: "#f59e0b" }, { y: 0.0025, n: "5 %", c: "#fbbf24" }] });
    X.plotSet(1, isoLine(D0)); X.plotSet(2, isoLine(dc)); X.plotSet(3, isoLine(dp)); X.plotSet(0, stagePath());
  }
  // номограмын зам: бутлах/нунтаглах — босоо (M тогтмол), хуваах/жинлүүр — изо-шугамын дагуу
  function stagePath() {
    if (!cur.M) return [];
    let M = cur.Ml * 1000, d = D0; const pts = [[lg(M), Kd(d) / M]];
    for (const g of stages) {
      if (g.kind === "crush" || g.kind === "pulv") { d = g.d; pts.push([lg(M), Kd(d) / M]); }
      else if (g.kind === "split" || g.kind === "aliq") { M = g.M * 1000; pts.push([lg(M), Kd(d) / M]); }
    }
    return pts.map(([x, y]) => [+x.toFixed(3), +y.toPrecision(4)]);
  }
  // гистограммын муж: үнэн агуулга ба бүх давхар утгыг багтаана
  function hrange() { const o = ore(), a = Math.min(o.g, ...reps), b = Math.max(o.g, ...reps), sp = (b - a) || o.g * 0.1, lo = Math.max(0, a - 0.15 * sp); return [lo, b + 0.15 * sp]; }
  function hcount(nb) { const [lo, hi] = hrange(), cnt = new Array(nb).fill(0); reps.forEach((v) => cnt[clamp(Math.floor((v - lo) / (hi - lo) * nb), 0, nb - 1)]++); return { lo, hi, cnt }; }
  function histo() {
    if (!reps.length) return;
    const o = ore(), nb = 10, { lo, hi, cnt } = hcount(nb), w = (hi - lo) / nb;
    X.chartCfg({ x: `Давхар шинжилгээ, ${o.u} (10 ангилал)`, y: "Давтамж", lines: [], yr: [0, Math.max(...cnt) + 1] });
    X.bars(cnt.map((c, i) => [nf(lo + (i + 0.5) * w, w < 0.1 ? 3 : w < 1 ? 2 : 1), c, lo + (i + 0.5) * w < o.g ? "#60a5fa" : "#f59e0b"]));
  }
  function drawBoard() {
    const o = ore();
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, "Номограм: σ² = K·d^α·(1/M_S − 1/M_L)", 24, 30, { f: F(32, 800) });
      const S = [{ pts: isoLine(D0).map(([e, v]) => [10 ** e, v]), c: "#94a3b8", w: 2 }, { pts: isoLine(+X.p.d).map(([e, v]) => [10 ** e, v]), c: "#2563eb", w: 2.5 }, { pts: isoLine(+X.p.p / 1000).map(([e, v]) => [10 ** e, v]), c: "#16a34a", w: 2.5 },
        { pts: stagePath().map(([e, v]) => [10 ** e, v]), c: "#e11d48", w: 5, dots: 7 }];
      gplot(c, 8, 56, 760, H - 62, S, { xr: MR, yr: [1e-7, 10], logx: true, logy: true, xt: [1, 10, 100, 1000, 1e4, 1e5], yt: [1e-7, 1e-6, 1e-5, 1e-4, 1e-3, 0.01, 0.1, 1, 10], xl: "Дээжийн масс M, г (лог)", yl: "σ² (лог)", fs: 24, lines: [{ y: 0.01, n: "аюулгүйн шугам σ = 10 %", c: "#f59e0b" }],
        over: (sx, sy) => { [[D0, "#64748b"], [+X.p.d, "#2563eb"], [+X.p.p / 1000, "#16a34a"]].forEach(([d, col], i) => { const M = 10 ** (0.4 + i * 0.25); txt(c, d >= 1 ? d + " мм" : Math.round(d * 1000) + " мкм", sx(M) + 6, sy(Kd(d) / M), { f: F(19, 800), c: col, halo: "#fff" }); }); } });
      // баруун: давхар шинжилгээ эсвэл схемийн хураангуй
      const x0 = 800, w = W - x0 - 14;
      if (reps.length) {
        txt(c, `Давхар шинжилгээ ×${reps.length} (${o.el}, ${o.u})`, x0, 30, { f: F(26, 800) });
        const nb = 10, { lo, hi, cnt } = hcount(nb), bw = (hi - lo) / nb;
        const top = Math.max(...cnt), gx = x0 + 40, gy = 70, gw = w - 50, gh = H - 150;
        c.strokeStyle = "#94a3b8"; c.strokeRect(gx, gy, gw, gh);
        cnt.forEach((n, i) => { const bh = n / top * (gh - 10); c.fillStyle = lo + (i + 0.5) * bw < o.g ? "#60a5fa" : "#f59e0b"; c.fillRect(gx + i * gw / nb + 3, gy + gh - bh, gw / nb - 6, bh); });
        const xg = gx + (o.g - lo) / (hi - lo) * gw; c.strokeStyle = "#e11d48"; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(xg, gy); c.lineTo(xg, gy + gh); c.stroke(); c.setLineDash([]);
        txt(c, `үнэн ${nf(o.g)}`, xg + 6, gy + 16, { f: F(18, 800), c: "#e11d48" });
        for (let i = 0; i <= 5; i++) txt(c, nf(lo + (hi - lo) * i / 5, hi - lo < 1 ? 3 : hi - lo < 10 ? 2 : 1), gx + gw * i / 5, gy + gh + 18, { f: F(20, 600), c: "#475569", a: "center" });
        const m = mean(reps), cv = sdv(reps) / m * 100;
        txt(c, `x̄ = ${nf(m)}  CV = ${nf(cv, 1)} %  (Ги: ${nf(totS() * 100, 1)} %)`, x0, H - 40, { f: F(22, 800), c: "#0f172a" });
      } else {
        txt(c, "Схемийн шатууд", x0, 30, { f: F(26, 800) });
        const rows = stages.length ? stages : [{ name: "— дээж хатааж жигнээгүй —" }];
        rows.slice(-8).forEach((g, i) => { const y = 78 + i * 46; rr(c, x0, y - 20, w, 40, 8); c.fillStyle = i % 2 ? "#f1f5f9" : "#e2e8f0"; c.fill();
          txt(c, g.name, x0 + 12, y, { f: F(19, 800) }); if (g.d != null) txt(c, `${g.d >= 1 ? g.d + " мм" : Math.round(g.d * 1000) + " мкм"} · ${g.M >= 0.1 ? nf(g.M, 2) + " кг" : nf(g.M * 1000, 1) + " г"}${g.s2 != null ? " · σ " + nf(Math.sqrt(g.s2) * 100, 1) + " %" : ""}`, x0 + w - 10, y, { f: F(18, 700), c: g.s2 > 0.01 ? "#dc2626" : "#334155", a: "right" }); });
        if (cur.charge) txt(c, `Нийт σ = ${nf(totS() * 100, 1)} % (шинжилгээний ${nf(o.sa * 100, 1)} %-ийг оруулаад)`, x0, H - 40, { f: F(21, 800), c: totS() > 0.1 ? "#dc2626" : "#15803d" });
      }
    });
  }

  /* ---- үйлдлүүд ---- */
  const busyNote = () => { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return true; };
  function go(kind, dur, path, onDone) { if (path) path = [[tray.position.x, tray.position.y, tray.position.z], ...path.slice(1)]; job = { kind, t: 0, dur, path, onDone }; st = "anim"; }
  function pileScale() { const m = Math.max(cur.M, 0.0005); const s = clamp(Math.cbrt(m / 6), 0.12, 1.35); pile.scale.set(s, s, s); pile.visible = cur.M > 0; }
  function doDry() {
    if (cur.dried) { X.note("Дээж аль хэдийн хатаасан — дараагийн шат: бутлах"); return; }
    cur.M = +X.p.m0; cur.Ml = cur.M; cur.Mw = cur.M * (1 + cur.wet); pileScale();
    go("dry", 3.2, [STN.start, STN.oven, STN.bal], () => {
      cur.dried = true; bal.set([`${nf(cur.M * 1000, 0)} г`]); X.step(0);
      X.note(`Нойтон ${nf(cur.Mw, 2)} кг → хуурай ${nf(cur.M, 2)} кг (чийг ${nf(cur.wet * 100, 1)} %)`);
      addStage("Хатаалт, жигнэлт", D0, cur.M, 0, +X.p.k * D0 * D0, "dry");
    });
  }
  function doCrush() {
    if (!cur.dried) { X.note("Эхлээд дээжийг хатааж жигнэнэ — чийгтэй дээж бутлуурыг бөглөнө", true); return; }
    if (cur.pulv) { X.note("Нунтагласан дээжийг дахин бутлахгүй", true); return; }
    const d = +X.p.d; if (d >= cur.d) { X.note(`Одоогийн том ширхэг ${cur.d} мм ≤ ${d} мм — бутлах шаардлагагүй`, true); return; }
    go("crush", 3.4, [STN.bal, STN.hop, STN.drawer], () => {
      cur.d = d; cur.crushed = true; cur.loss += 0.002; cur.M *= 0.998; bump("Бутлалт"); X.step(1);
      addStage(d <= 1 ? "Бутлалт (хацарт + булт)" : "Бутлалт (хацарт)", d, cur.M, 0, +X.p.k * d * d, "crush");
      passPct = null; X.note(`−${d} мм хүртэл бутлав${d <= 1 ? " (2 дахь шат — булт бутлуур)" : ""}`);
    });
  }
  function doSieve() {
    if (!cur.dried) { X.note("Шигших дээж алга", true); return; }
    const pulp = cur.pulv, x = pulp ? 0.075 : Math.min(2, cur.d), tgt = pulp ? 85 : 90;
    // Розин–Раммлер: P(x) = 1 − exp(−(x/x′)^n), тохируулгаар P(d) ≈ 92 % (бутлалт), P(p) ≈ 88 % (нунтаг; тосгуур дүүрэх тусам буурна)
    const n = pulp ? 1.15 : 1.05, Pd = pulp ? clamp(0.9 - Math.max(0, cur.M - 1.2) * 0.07 + 0.02 * gss(R), 0.6, 0.97) : clamp(0.925 + 0.015 * gss(R), 0.85, 0.97);
    const dref = pulp ? cur.d : cur.d, xp = dref / Math.pow(-Math.log(1 - Pd), 1 / n), P = (1 - Math.exp(-Math.pow(x / xp, n))) * 100;
    go("sieve", 2.2, null, () => {
      passPct = { x, P, tgt }; X.step(pulp ? 3 : 1);
      X.note(`${x >= 1 ? x + " мм" : Math.round(x * 1000) + " мкм"} шигшүүрээр ${nf(P, 1)} % нэвтэрлээ (шаардлага ≥ ${tgt} %)`, P < tgt);
    });
  }
  function doSplit() {
    if (!cur.dried) { X.note("Эхлээд хатааж жигнэнэ", true); return; }
    if (cur.pulv) { X.note("Нунтагласан дээжээс шинжилгээний жинлүүр авна (хуваах биш)", true); return; }
    const Ms = +X.p.ms; if (Ms >= cur.M * 0.9) { X.note(`Хуваах масс ${Ms} кг ≥ одоогийн ${nf(cur.M, 2)} кг — хуваах шаардлагагүй`, true); return; }
    const n = Math.max(1, Math.floor(Math.log2(cur.M / Ms) + 1e-9)), Mn = cur.M / 2 ** n * (1 + 0.03 * gss(R));
    const Ml = cur.M, d = cur.d, q = +X.p.k * d * d; let s = s2(d, Mn * 1000, Ml * 1000);
    if (3 * d > CHUTE) { s *= 1.6; cur.bias += (R() - 0.5) * 0.04; }
    go("split", 1.2 + n * 0.8, [STN.bal, STN.rif, STN.rif], () => {
      cur.M = Mn; cur.split = true; X.step(2); pileScale();
      addStage(`Хуваалт ×${n} (Жонс)`, d, Mn, s, q, "split");
      const bad = Mn < q; X.note(bad ? `⚠️ M = ${nf(Mn, 2)} кг < Q_min = k·d² = ${nf(q, 2)} кг — бутлалт хангалтгүй, хуваахаас өмнө нарийн бутлах ёстой!` : `${n} удаа хувааж ${nf(Mn, 2)} кг үлдээв (Q_min = ${nf(q, 2)} кг ✓)`, bad);
      if (3 * d > CHUTE) X.note(`⚠️ Ховилын өргөн ${CHUTE} мм < 3 × ${d} мм — ширхэг гацаж, хуваалт хазайна`, true);
      bags[1].visible = true;
    });
  }
  function doPulv() {
    if (!cur.dried) { X.note("Эхлээд хатааж жигнэнэ", true); return; }
    if (cur.pulv) { X.note("Аль хэдийн нунтагласан", true); return; }
    if (cur.M > MILLMAX) { X.note(`${nf(cur.M, 2)} кг > тосгуурын багтаамж ${MILLMAX} кг — эхлээд хуваана`, true); return; }
    if (cur.d > 5) X.note("⚠️ " + cur.d + " мм-ийн ширхэгийг шууд нунтаглавал тосгуур элэгдэж, нунтаглалт жигд бус болно", true);
    const p = +X.p.p / 1000;
    go("pulv", 3.6, [STN.rif, STN.mill, STN.mill], () => {
      cur.d = p; cur.pulv = true; cur.M *= 0.99; cur.loss += 0.01; bump("Нунтаглалт"); X.step(3);
      addStage("Нунтаглалт", p, cur.M, 0, +X.p.k * p * p, "pulv"); passPct = null; bags[2].visible = true;
    });
  }
  function doAliq() {
    if (!cur.pulv) { X.note("Шинжилгээний жинлүүрийг зөвхөн нунтагласан (≤ 106 мкм) дээжээс авна", true); return; }
    if (cur.charge) { X.note("Жинлүүр авсан — «Шинжилгээ ×10» эсвэл «Схем бүртгэх»"); return; }
    const mc = +X.p.mc / 1000, d = cur.d, q = +X.p.k * d * d, s = s2(d, mc * 1000, cur.M * 1000);
    go("aliq", 2.0, [STN.mill, STN.bal, STN.bal], () => {
      cur.charge = mc; X.step(4);
      addStage(`Жинлүүр ${+X.p.mc} г`, d, mc, s, q, "aliq");
      const ss = Math.sqrt(s) * 100; X.note(`Жинлүүр ${+X.p.mc} г: σ_FSE = ${nf(ss, 1)} %${ss > 10 ? " — «сугалааны тасалбар»: том жинлүүр эсвэл шигшүүрийн галын шинжилгээ хэрэгтэй" : ""}`, ss > 10);
      bal.set([`${nf(mc * 1000, 2)} г`]); bags[3].visible = true;
    });
  }
  function doAssay() {
    if (!cur.charge) { X.note("Эхлээд схемийг дуусгаж (нунтаглах → жинлүүр) шинжилгээний дээж авна", true); return; }
    reps = []; for (let i = 0; i < 10; i++) reps.push(replicate());
    histo(); drawBoard(); X.step(5);
    const o = ore(), m = mean(reps), cv = sdv(reps) / m * 100;
    X.note(`10 давхар: x̄ = ${nf(m)} ${o.u}, CV = ${nf(cv, 1)} %`);
  }
  function doRecord() {
    if (!stages.length) { X.note("Бүртгэх схем алга", true); return; }
    const o = ore(), tot = totS() * 100, worst = stages.reduce((a, g) => (g.s2 || 0) > (a.s2 || 0) ? g : a, stages[0]);
    const viol = stages.filter((g) => g.qmin != null && g.kind === "split" && g.M < g.qmin);
    X.row(["Нийт (+ шинжилгээ)", "—", cur.charge ? +(cur.charge).toFixed(4) : "—", "—", +(o.sa * 100).toFixed(2), +tot.toFixed(2)]);
    const m = reps.length ? mean(reps) : null;
    X.result(`<b>${o.n}</b>: нийт харьцангуй алдаа σ = <b>${nf(tot, 1)} %</b> (95 %-ийн итгэх завсар ±${nf(2 * tot, 0)} %). Хамгийн их алдаатай шат — <b>${worst.name}</b> (σ = ${nf(Math.sqrt(worst.s2 || 0) * 100, 1)} %).` +
      (viol.length ? ` ⚠️ Ричардс–Чечоттын нөхцөл зөрчигдсөн: ${viol.map((g) => `${nf(g.M, 2)} кг < ${nf(g.qmin, 2)} кг`).join("; ")} — <i>хуваахаас өмнө нарийн бутлах нь хамгийн түгээмэл, үнэтэй алдаа</i>.` : " Q = k·d² нөхцөл хангагдсан.") +
      (cur.bias ? ` Системт хазайлт (бохирдол/түрхэц): <b>${nfs(cur.bias * 100, 1)} %</b>.` : "") +
      (m != null ? ` Давхар 10 шинжилгээ: x̄ = ${nf(m)} ${o.u}, CV = ${nf(sdv(reps) / m * 100, 1)} %.` : "") +
      (o.au && tot > 15 ? " Бүдүүн алттай хүдэрт 30 г жинлүүр — сугалааны тасалбар: 50 г, шигшүүрийн галын шинжилгээ (+106/−106 мкм) эсвэл их масстай цианжуулалт (LeachWELL)." : ""));
    X.step(5); X.sync();
  }

  /* ---- хөдөлгөөн ---- */
  function emit(kind, dt) {
    emitT += dt; const rate = kind === "crush" ? 40 : kind === "split" ? 55 : 0; if (!rate) return;
    while (emitT > 1 / rate) {
      emitT -= 1 / rate; let p = null; for (let i = 0; i < NP; i++) if (!P[i].on) { p = P[i]; break; } if (!p) break;
      p.on = true; p.fl = 0;
      if (kind === "crush") { p.x = JX + (R() - 0.5) * 0.5; p.y = 0.75; p.z = JZ + 0.05; p.vx = (R() - 0.5) * 0.3; p.vy = -0.2; p.vz = 0.4 + R() * 0.3; p.s = 0.015 + R() * 0.03 * (+X.p.d / 5 + 0.3); p.floor = 0.42; }
      else { const lane = (R() * 12) | 0; p.x = RX - 0.55 + (lane + 0.5) * 1.1 / 12; p.y = 1.45; p.z = RZ; p.vx = 0; p.vy = 0; p.vz = (lane % 2 ? 1 : -1) * 1.2; p.s = 0.012 + R() * 0.02; p.floor = 0.25; }
      p.ry = R() * 6;
    }
  }
  function stepParts(dt) {
    let any = false;
    for (let i = 0; i < NP; i++) { const p = P[i]; if (!p.on) continue; any = true;
      p.vy -= 9.0 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.ry += dt * 5;
      if (p.y < p.floor) { p.y = p.floor; p.vx = p.vy = p.vz = 0; p.fl += dt; if (p.fl > 0.7) { p.on = false; _m4.makeScale(0, 0, 0); parts.setMatrixAt(i, _m4); continue; } }
      _q.setFromAxisAngle(UP, p.ry); _s.set(p.s, p.s, p.s); _p.set(p.x, p.y, p.z); _m4.compose(_p, _q, _s); parts.setMatrixAt(i, _m4); }
    if (any) parts.instanceMatrix.needsUpdate = true;
  }
  function movePath(path, u) { // u 0..1 → тавиурын байрлал (2 хэсэгтэй нум)
    if (!path) return; const k = path.length - 1, f = clamp(u, 0, 1) * k, i = Math.min(k - 1, Math.floor(f)), a = ease(f - i), A = path[i], B = path[i + 1];
    tray.position.set(lerp(A[0], B[0], a), lerp(A[1], B[1], a) + Math.sin(a * Math.PI) * 0.6, lerp(A[2], B[2], a));
  }

  const I = {
    title: "Ашигт малтмалын дээж бэлтгэл: бутлах, хуваах, нунтаглах схем, Гийн дээжлэлтийн алдаа, Ричардс–Чечоттын томьёо",
    goal: "Хайгуулын дээжийг <b>бутлах → хуваах → нунтаглах</b> схемээр шинжилгээний жинлүүр хүртэл багасгаж, шат бүрийн <b>хамгийн бага найдвартай масс</b> (Q = k·d²) ба Гийн <b>үндсэн дээжлэлтийн алдаа</b>-г тооцоолох; давхар дээжээр шат бүрийн дисперсийг үнэлж, бохирдол, алдагдлыг хянах; алт (бөөмийн нөлөө) ба зэсийн порфирын хүдэрт тохирох схемийг харьцуулах.",
    kit: ["Хацарт бутлуур (−2 мм), булт бутлуур", "Жонсын ховилт хуваагч, эргэлтэт хуваагч", "Цагираг/дискэн нунтаглагч (−75 мкм)", "Шигшүүр 2 мм, 75 мкм", "Жин", "Хатаах шүүгээ 105 °C", "Цэвэрлэгээний кварц, шахсан агаар", "Дээжийн уут, шошго"],
    theory: "<p><b>Ричардс–Чечоттын томьёо:</b> Q<sub>min</sub> = k·d² (Q — кг, d — хамгийн том ширхэг, мм). k ≈ 0.05–0.1 — жигд тархсан хүдэр, 0.2–0.4 — жигд бус, 0.8–1.0 — бүдүүн алт. Дээжийг хуваахын өмнө үлдэх масс Q<sub>min</sub>-ээс бага болохгүй хэмжээнд хүртэл бутлах ёстой.</p>" +
      "<p><b>Гийн үндсэн дээжлэлтийн алдаа:</b> σ²<sub>FSE</sub> = f·g·c·ℓ·d³·(1/M<sub>S</sub> − 1/M<sub>L</sub>); f ≈ 0.5 — ширхэгийн хэлбэр, g ≈ 0.25 — хэмжээний мужийн коэффициент, эрдэс бүрдүүлэгч c = ((1 − a<sub>L</sub>)/a<sub>L</sub>)·[(1 − a<sub>L</sub>)·ρ<sub>m</sub> + a<sub>L</sub>·ρ<sub>g</sub>] ≈ ρ<sub>m</sub>/a<sub>L</sub> (бага агуулгад), чөлөөлөлт ℓ = √(d<sub>ℓ</sub>/d) ≤ 1 (d — см, M — г). Алтанд туршилтаар тохируулсан σ² = K·d<sup>α</sup>/M (α ≈ 1.5, Франсуа-Бонгарсон) ба алтны ширхэг нунтаглахад багасдаггүй (d ≥ d<sub>Au</sub>).</p>" +
      "<p><b>Дисперс шатаар нэмэгдэнэ:</b> σ²<sub>нийт</sub> = Σσ²<sub>i</sub> + σ²<sub>шинжилгээ</sub>; шат бүрт ≤ 5–10 % харьцангуй (номограмын lg σ² – lg M аюулгүйн шугам). Номограмд бутлах/нунтаглах нь босоо (M тогтмол) шилжилт, хуваах нь d-ийн изо-шугамын дагуу (налуу −1) шилжилт.</p>" +
      "<p><b>Хуваагч:</b> ховилын өргөн ≥ 2.5–3 × том ширхэг. Чанарын шалгалт: бутлалт — 90 % нь 2 мм-ээр, нунтаг — 85 % нь 75 мкм-ээр нэвтэрнэ. <b>Давхар дээж:</b> хээрийн, бүдүүн хаягдлын, нунтгийн → шаталсан дисперс. <b>Бохирдол:</b> дээж хооронд цэвэр кварцаар угааж, хоосон дээж оруулна; тоосны алдагдал зөөлөн эрдсийг (молибденит), алт тосгуурт түрхэгдэж бага гаргана.</p>",
    safety: "Бутлуур, нунтаглагчийн хамгаалалтын таг, түгжээ; цахиурын тоос — сорох агааржуулалт, P2/P3 маск; дуу чимээ — чихэвч; хүнд дээжийг зөв өргөх.",
    steps: ["Дээжийг хатааж жигнэнэ", "−2 мм хүртэл бутлаад шигшүүрээр шалгана", "Q = k·d²-аар хуваах боломжтой массыг тооцож ховилт хуваагчаар хуваана", "Хуваасан хэсгийг −75 мкм хүртэл нунтаглана", "Шинжилгээний жинлүүр ба давхар дээж авна", "Шат бүрийн алдааг тооцож схемийг үнэлнэ"],
    params: [
      { k: "ore", n: "Хүдэр", opts: Object.entries(ORE).map(([k, v]) => [k, v.n]), v: "cu" },
      { k: "m0", n: "Анхны масс", u: "кг", min: 1, max: 30, step: 0.5, v: 6 },
      { k: "d", n: "Бутлах хэмжээ d", opts: [[10, "10 мм"], [5, "5 мм"], [2, "2 мм"], [1, "1 мм"]], v: 2 },
      { k: "ms", n: "Хуваах масс", u: "кг", min: 0.1, max: 3, step: 0.05, v: 1 },
      { k: "p", n: "Нунтаглах хэмжээ", opts: [[150, "150 мкм"], [106, "106 мкм"], [75, "75 мкм"]], v: 75 },
      { k: "mc", n: "Шинжилгээний жинлүүр", opts: [[1, "1 г"], [30, "30 г"], [50, "50 г"]], v: 30 },
      { k: "k", n: "Ричардсын k", min: 0.05, max: 1, step: 0.05, v: 0.2 },
      { k: "clean", n: "Дээж хооронд кварцаар цэвэрлэх", bool: true, v: true },
    ],
    actions: [{ k: "dry", n: "Хатааж жигнэх", icon: "fire", pri: true }, { k: "crush", n: "Бутлах", icon: "zap" }, { k: "sieve", n: "Шигшүүрээр шалгах", icon: "search" }, { k: "split", n: "Хуваах (ховилт)", icon: "shuffle" }, { k: "pulv", n: "Нунтаглах", icon: "timer" }, { k: "aliq", n: "Жинлүүр авах", icon: "drop" }, { k: "assay", n: "Шинжилгээ ×10", icon: "flask" }, { k: "rec", n: "Схем бүртгэх", icon: "rec" }],
    chart: { x: "lg M  (M — дээжийн масс, г)", y: "Харьцангуй дисперс σ²", type: "line", logy: true, yr: [1e-7, 10], xr: [0, 5], series: [{ n: "Протокол", c: "#e11d48" }, { n: "d₀", c: "#94a3b8" }, { n: "d", c: "#2563eb" }, { n: "p", c: "#16a34a" }], lines: [{ y: 0.01, n: "σ = 10 %", c: "#f59e0b" }] },
    cols: ["Шат", "d, мм", "Масс, кг", "Q_min, кг", "σ_FSE, %", "Хуримтлагдсан σ, %"],
    view: { pos: [-0.2, 7.4, 14.6], target: [-0.2, 1.0, -0.5] },
    reset() {
      st = "idle"; job = null; fresh(); hideAll(); tray.position.set(...STN.start); pile.visible = false; panPile.forEach((p) => (p.visible = false)); sPile.visible = false; pulp.visible = false;
      bags.forEach((b, i) => (b.visible = i === 0)); lidP.rotation.x = 0; ovGlow.material.opacity = 0; bal.set(["0.00 г"]); setS(mscr, ["LM2 · 0 с"]);
      X.clearRows(); X.result(null); plotNomo(); drawBoard();
    },
    onParam(k) {
      if (k === "ore") { const o = ore(); const [cv] = [speckTex(o.rock, o.dots, 7, 1400)]; rockM.map.dispose(); rockM.map = ctex(cv); rockM.needsUpdate = true; rockM2.color.copy(X.col(o.rock)); X.setParam("k", o.au ? (o === ORE.auc ? 0.8 : 0.4) : o.el === "Fe" ? 0.1 : 0.2); I.reset(); }
      else if (k === "m0" && !cur.dried) { drawBoard(); }
      else if (k === "d" || k === "p") { plotNomo(); drawBoard(); }
    },
    onAction(k) {
      if (st !== "idle" && k !== "rec") { busyNote(); return; }
      ({ dry: doDry, crush: doCrush, sieve: doSieve, split: doSplit, pulv: doPulv, aliq: doAliq, assay: doAssay, rec: doRecord })[k]?.();
    },
    tick(dt, t) {
      clock = t;
      if (st === "anim" && job) {
        job.t += dt; const u = clamp(job.t / job.dur, 0, 1), k = job.kind;
        if (job.path) movePath(job.path, k === "dry" ? (u < 0.3 ? u / 0.3 * 0.5 : u < 0.7 ? 0.5 : 0.5 + (u - 0.7) / 0.3 * 0.5) : u < 0.35 ? u / 0.35 * 0.5 : u < 0.75 ? 0.5 : 0.5 + (u - 0.75) / 0.25 * 0.5);
        if (k === "dry") { ovGlow.material.opacity = u > 0.3 && u < 0.7 ? 0.25 + 0.08 * Math.sin(t * 8) : 0; setS(ovs, [u > 0.3 && u < 0.7 ? `105 °C · ${Math.round((u - 0.3) / 0.4 * 12)} ц` : "105 °C"]); }
        if (k === "crush") { if (u > 0.35 && u < 0.8) { emit("crush", dt); const s = clamp(cur.M / 6, 0.15, 1); pile.scale.setScalar(Math.max(0.05, s * (1 - (u - 0.35) / 0.45))); } movJ.rotation.x = -0.2 + (u > 0.3 && u < 0.85 ? 0.06 * Math.sin(t * 30) : 0); fly.forEach((f) => (f.rotation.x -= dt * (u > 0.2 && u < 0.9 ? 18 : 2))); if (u > 0.8) pileScale(); }
        if (k === "sieve") { sieves.position.x = Math.sin(t * 40) * 0.025; sieves.position.z = Math.cos(t * 33) * 0.02; sPile.visible = u < 0.95; sPile.rotation.y += dt * 3; tray.position.set(SX + 0.8, 0.35, SZ - 0.3); }
        if (k === "split") { if (u > 0.3 && u < 0.85) { emit("split", dt); panPile.forEach((p) => { p.visible = true; p.scale.setScalar(0.4 + 0.6 * (u - 0.3) / 0.55); }); } rbody.position.y = 0.85 + Math.sin(t * 50) * 0.004; if (u > 0.85) pileScale(); }
        if (k === "pulv") { lidP.rotation.x = u < 0.3 ? -1.2 * (1 - u / 0.3) * (u > 0.15 ? 1 : u / 0.15) : u > 0.85 ? -1.2 * (u - 0.85) / 0.15 : 0; pulp.visible = u > 0.25; const on = u > 0.32 && u < 0.85; mill.position.x = MX + (on ? Math.sin(t * 70) * 0.012 : 0); ring.position.x = on ? Math.cos(t * 25) * 0.09 : 0; ring.position.z = on ? Math.sin(t * 25) * 0.09 : 0; puck.position.x = on ? Math.cos(t * 25 + 3) * 0.05 : 0; setS(mscr, [on ? `LM2 · ${Math.round((u - 0.32) / 0.53 * 120)} с` : "LM2 · 0 с"]); }
        if (k === "aliq") { const s = u < 0.5 ? 0.3 : clamp(cur.charge || 0.03, 0.001, 1); pile.scale.setScalar(u < 0.5 ? clamp(Math.cbrt(cur.M / 6), 0.12, 1.3) : Math.max(0.1, Math.cbrt(s / 6) * 1.6)); }
        if (u >= 1) { const cb = job.onDone; job = null; st = "idle"; mill.position.x = MX; lidP.rotation.x = 0; sieves.position.set(0, 0.35, 0); ovGlow.material.opacity = 0; cb?.(); if (k !== "sieve") pileScale(); X.sync(); }
      }
      stepParts(dt);
      setL(lblM, cur.M ? (cur.M >= 0.1 ? `${nf(cur.M, 2)} кг` : `${nf(cur.M * 1000, 1)} г`) + ` · −${cur.d >= 1 ? cur.d + " мм" : Math.round(cur.d * 1000) + " мкм"}` : "Дээж (хатаагаагүй)");
    },
    read() {
      const o = ore(), last = stages.filter((g) => g.s2 != null).slice(-1)[0], q = cur.M ? +X.p.k * cur.d * cur.d : null;
      const m = reps.length ? mean(reps) : null;
      return [["Одоогийн масс", cur.M ? (cur.M >= 0.1 ? nf(cur.M, 3) : nf(cur.M * 1000, 1)) : "—", cur.M ? (cur.M >= 0.1 ? "кг" : "г") : ""], ["Том ширхэг d", cur.dried ? (cur.d >= 1 ? String(cur.d) : String(Math.round(cur.d * 1000))) : "—", cur.d >= 1 ? "мм" : "мкм"],
        ["Q_min = k·d²", q != null ? nf(q, q < 0.01 ? 4 : 2) : "—", "кг"], ["Q_min шалгалт", q != null ? (cur.M >= q ? "✓ хангана" : "✗ хангахгүй") : "—"],
        ["σ_FSE (сүүлийн шат)", last ? nf(Math.sqrt(last.s2) * 100, 2) : "—", "%"], ["Нийт харьцангуй алдаа", stages.length ? nf(totS() * 100, 2) : "—", "%"],
        ["Шигшүүр нэвтрэлт", passPct ? `${nf(passPct.P, 1)} (≥ ${passPct.tgt})` : "—", "%"], ["Хазайлт (бохирдол/алдагдал)", nfs(cur.bias * 100, 2), "%"],
        ["Давхар x̄ / CV", m != null ? `${nf(m)} / ${nf(sdv(reps) / m * 100, 1)} %` : "—", m != null ? o.u : ""]];
    },
    busy: () => st !== "idle",
    snap: () => ({ seedN, cur, stages, reps }),
    load(s) {
      if (!s || !s.cur) return; seedN = +s.seedN || 1; R = rng(hashS("prep|" + X.p.ore + "|" + seedN) + 77);
      cur = Object.assign({}, s.cur); stages = (s.stages || []).map((g) => Object.assign({}, g)); reps = (s.reps || []).map(Number);
      pileScale(); st = "idle"; job = null; plotNomo(); if (reps.length) histo(); drawBoard();
    },
    dispose() { pg.dispose(); rockTex.dispose?.(); },
  };
  bd.scr.set(""); shadow(oven); shadow(jaw); shadow(mill); shadow(rif); shadow(shk);
  void clock;
  return I;
};

/* ======================= fire — Алт, мөнгөний галын шинжилгээ ======================= */
EX.fire = (X) => {
  // Au, Ag — г/т; RP — ангижруулах чадвар (г Pb / г хүдэр); sio2, feo — хүдрийн SiO₂, FeO хувь; sulf — сульфидын хувь; asp — арсенопирит; cu — зэс
  const ORE = {
    qz: { n: "Кварцын судлын (исэлдсэн)", au: 5.8, ag: 4, RP: -0.1, sio2: 0.7, feo: 0.05, sulf: 0, asp: 0, cu: 0, c: "#d6c7a1" },
    py: { n: "Сульфидлаг (пирит 15 %)", au: 3.2, ag: 12, RP: 1.65, sio2: 0.6, feo: 0.03, sulf: 0.15, asp: 0, cu: 0, pn: 14, c: "#a39a76" },
    asp: { n: "Арсенопириттэй (FeAsS 8 % + пирит 5 %)", au: 4.5, ag: 6, RP: 1.11, sio2: 0.65, feo: 0.04, sulf: 0.13, asp: 0.08, cu: 0, pn: 11, c: "#8e9196" },
    cu: { n: "Зэсийн баяжмал (25 % Cu)", au: 12, ag: 180, RP: 5.76, sio2: 0.08, feo: 0.02, sulf: 0.72, asp: 0, cu: 0.25, pn: 7.9, c: "#7a6a3a" },
    crm: { n: "Стандарт дээж (CRM 2.05 г/т)", au: 2.05, ag: 1.2, RP: 0.1, sio2: 0.7, feo: 0.06, sulf: 0.01, asp: 0, cu: 0, c: "#b8b2a6", sd: 0.07, crm: true },
    blank: { n: "Хоосон (цэвэр кварц)", au: 0.002, ag: 0.1, RP: 0, sio2: 0.98, feo: 0, sulf: 0, asp: 0, cu: 0, c: "#ece7dc", blank: true },
  };
  const ore = () => ORE[X.p.ore] || ORE.qz;
  const AT = 29.167; // 1 assay ton, г

  /* ---- 3D: галын шинжилгээний лаборатори ---- */
  const brick = "#b4532a", iron = "#2b2f36";
  const hotM = own(X, "#ff8a2a", { e: "#ff6a00", ei: 1.6, r: 0.5 }), meltM = own(X, "#ffb347", { e: "#ff7b00", ei: 2.2, r: 0.4 });
  const leadM = X.mat("#8d939b", { m: 0.85, r: 0.35 }), slagM = own(X, "#1f3b34", { r: 0.15, m: 0.1, e: "#ff5a00", ei: 0, op: 0.82 }), HOTC = X.col("#ff6a00"), clayM = X.mat("#d9b98a", { r: 0.85 }), goldM = X.mat("#f2c14e", { m: 1, r: 0.2 });
  // тигелийн зуух (хайлуулах)
  const FX = -5.55, FZ = -1.15, furn = new T.Group(); X.add(furn, FX, 0, FZ);
  furn.add(X.rbox(2.7, 2.5, 2.2, 0.08, "#3f4651", { m: 0.5, r: 0.45 }));
  const fIn = X.box(1.9, 1.15, 1.4, own(X, "#ff7a1a", { e: "#ff5a00", ei: 0.0, r: 0.8 })); fIn.position.set(0, 0.55, 0.15); furn.add(fIn);
  const fBr = X.box(2.1, 1.35, 0.06, brick, { r: 0.95 }); fBr.position.set(0, 0.45, 1.06); furn.add(fBr);
  const doorP = new T.Group(); doorP.position.set(0, 1.85, 1.12); furn.add(doorP);
  const door = X.rbox(2.05, 1.35, 0.14, 0.05, "#525b67", { m: 0.5, r: 0.4 }); door.position.set(0, -1.38, 0); doorP.add(door);
  const dh = X.box(0.9, 0.08, 0.1, "#111827"); dh.position.set(0, -0.3, 0.1); doorP.add(dh);
  const fscr = X.screen(0.85, 0.28, { px: 220, bg: "#111827", fg: "#fca5a5", init: "1060 °C" }); fscr.mesh.position.set(0.55, 2.2, 1.11); furn.add(fscr.mesh);
  const crucG = keepGeo(new T.LatheGeometry([[0.001, 0], [0.16, 0], [0.2, 0.06], [0.26, 0.48], [0.24, 0.5], [0.2, 0.08], [0.001, 0.06]].map(([x, y]) => new T.Vector2(x, y)), 24));
  const crucs = []; for (let i = 0; i < 6; i++) { const cm = new T.Mesh(crucG, clayM); cm.position.set(-0.65 + (i % 3) * 0.65, 0.0, -0.25 + Math.floor(i / 3) * 0.55); furn.add(cm); crucs.push(cm); }
  X.tag(furn, "Тигелийн зуух 1050–1100 °C — шамот тигельд 45–60 мин хайлуулна");
  X.add(hood(X, 2.6, 2.0, 2.9), FX, 0, FZ);
  // идэвхтэй тигель (зөөгдөнө)
  const cru = new T.Group(); X.add(cru, -3.7, 0, 1.85);
  const cruB = new T.Mesh(crucG, clayM); cru.add(cruB);
  const charge = X.cyl(0.21, 0.17, 0.3, own(X, "#e7d39a", { r: 0.9 })); charge.position.y = 0.06; cru.add(charge);
  X.tag(cru, "Шамот тигель (40 г-ийн цэнэг + флюс)");
  // хавчуур
  const tong = new T.Group(); X.add(tong, -3.0, 0.05, 2.4, 0.3);
  [-0.05, 0.05].forEach((z) => { const a = X.box(1.6, 0.04, 0.04, "#6b7280", { m: 0.85, r: 0.3 }); a.position.set(0, 0, z); tong.add(a); });
  X.tag(tong, "Тигелийн хавчуур");
  // конус хэв (изложниц)
  const MX = -2.75, MZ = 0.85, mould = new T.Group(); X.add(mould, MX, 0, MZ);
  mould.add(X.box(1.9, 0.5, 0.7, iron, { m: 0.75, r: 0.45 }));
  const cavG = keepGeo(new T.ConeGeometry(0.2, 0.4, 20, 1, true)); cavG.rotateX(Math.PI); cavG.translate(0, 0.32, 0);
  for (let i = 0; i < 4; i++) { const cv = new T.Mesh(cavG, X.mat("#111317", { m: 0.6, r: 0.6, side: 2 })); cv.position.set(-0.68 + i * 0.45, -0.02, 0); mould.add(cv); }
  const coneG = keepGeo(new T.ConeGeometry(1, 1, 20)); coneG.rotateX(Math.PI); coneG.translate(0, 0.5, 0);
  const mSlag = new T.Mesh(coneG, slagM), mLead = new T.Mesh(coneG, leadM); mSlag.position.set(-0.68, 0.1, 0); mLead.position.set(-0.68, 0.1, 0); mould.add(mSlag, mLead); mSlag.visible = mLead.visible = false;
  X.tag(mould, "Ширмэн конус хэв (изложниц) — хайлмагийг цутгахад хар тугалга ёроолд, шаар дээр тогтоно; хэв хуурай, халуун байх ёстой");
  const stream = X.cyl(0.03, 0.03, 1, meltM); stream.visible = false; X.add(stream, 0, 0, 0);
  // дөш, алх
  const AX = -1.35, AZ = 1.85, anv = new T.Group(); X.add(anv, AX, 0, AZ);
  anv.add(X.box(0.8, 0.45, 0.55, "#4b5563", { m: 0.8, r: 0.35 }));
  const hamP = new T.Group(); hamP.position.set(0.55, 0.7, 0); anv.add(hamP);
  const hh = X.box(0.12, 0.12, 0.3, "#374151", { m: 0.8 }); hh.position.set(-0.55, 0, 0); hamP.add(hh);
  const hs = X.box(0.6, 0.05, 0.05, "#92400e", { r: 0.7 }); hs.position.set(-0.25, 0, 0); hamP.add(hs);
  const button = new T.Mesh(coneG, leadM); button.visible = false; X.add(button, AX, 0.45, AZ); X.tag(button, "Верклей (хар тугалганы бөөрөнхий) — алт, мөнгийг цуглуулна");
  X.tag(anv, "Дөш, алх — шаарыг салгаж верклейг куб хэлбэртэй болгоно");
  // купеляцийн муфель
  const UX = 0.85, UZ = -1.3, muf = new T.Group(); X.add(muf, UX, 0, UZ);
  // нээлттэй камертай муфель: суурь, шал, хана (дотор тал улайссан), дээд удирдлагын хайрцаг
  muf.add(X.box(2.5, 0.22, 2.0, "#d1d5db", { r: 0.5 }));
  const hotW = own(X, "#ff8a3a", { e: "#ff6000", ei: 0.9, r: 0.8 });
  const mFl = X.box(1.9, 0.04, 1.75, "#e9d8c4", { r: 0.95 }); mFl.position.y = 0.22; muf.add(mFl);
  [-1.1, 1.1].forEach((x) => { const w = X.box(0.3, 1.05, 2.0, "#e5e7eb", { r: 0.5 }); w.position.set(x, 0.22, 0); muf.add(w); const iw = X.box(0.02, 0.95, 1.7, hotW); iw.position.set(x * 0.86, 0.26, -0.05); muf.add(iw); });
  const mBk = X.box(1.9, 1.05, 0.12, hotW); mBk.position.set(0, 0.22, -0.92); muf.add(mBk);
  const mTop = X.rbox(2.5, 0.75, 2.0, 0.06, "#e5e7eb", { r: 0.5 }); mTop.position.y = 1.27; muf.add(mTop);
  const mDoor = X.box(1.95, 0.12, 0.9, "#9ca3af", { m: 0.4 }); mDoor.position.set(0, 2.02, 0.45); muf.add(mDoor);
  const mIn = mBk;
  const mscr = X.screen(0.8, 0.26, { px: 220, bg: "#111827", fg: "#fca5a5", init: "940 °C" }); mscr.mesh.position.set(-0.6, 1.66, 1.01); muf.add(mscr.mesh);
  const cupG = keepGeo(new T.LatheGeometry([[0.001, 0.12], [0.07, 0.115], [0.1, 0.13], [0.13, 0.14], [0.14, 0], [0.001, 0]].map(([x, y]) => new T.Vector2(x, y)), 20));
  const cupM = X.mat("#f5f5f0", { r: 0.95 }), beadGeo = keepGeo(new T.SphereGeometry(1, 16, 12)), beadM = own(X, "#d1d5db", { m: 0.9, r: 0.2, e: "#ff9b3d", ei: 0.6 });
  const cupels = [], beads = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const cp = new T.Mesh(cupG, cupM); cp.position.set(-0.6 + i * 0.4, 0.24, -0.35 + j * 0.42); muf.add(cp); cupels.push(cp); const b = new T.Mesh(beadGeo, i === 0 && j === 2 ? beadM : leadM); b.position.set(cp.position.x, 0.4, cp.position.z); b.scale.setScalar(0.06); muf.add(b); beads.push(b); }
  const beadA = beads[8]; beadA.visible = false;
  X.tag(muf, "Купеляцийн муфель 900–960 °C — магнезит капель хар тугалганы исэлийг (PbO) шингээнэ");
  // хүчлийн шүүгээ, халаагуур, ялгалтын аяга
  const HX = 3.85, HZ = -1.35, fh = new T.Group(); X.add(fh, HX, 0, HZ);
  fh.add(X.box(2.6, 0.12, 1.8, "#cbd5e1", { r: 0.5 }));
  [-1.27, 1.27].forEach((x) => { const s = X.box(0.08, 2.6, 1.8, "#e2e8f0", { r: 0.5 }); s.position.set(x, 0, 0); fh.add(s); });
  const bk = X.box(2.6, 2.6, 0.08, "#e2e8f0", { r: 0.5 }); bk.position.set(0, 0, -0.86); fh.add(bk);
  const tp = X.box(2.6, 0.12, 1.8, "#94a3b8", { r: 0.5 }); tp.position.set(0, 2.6, 0); fh.add(tp);
  const sash = X.box(2.45, 1.3, 0.03, X.glass()); sash.position.set(0, 1.3, 0.88); sash.renderOrder = 2; fh.add(sash);
  const hp = X.hotplate({ color: "#f8fafc" }); hp.g.scale.setScalar(0.55); hp.g.position.set(0, 0.12, 0.05); fh.add(hp.g);
  const pcupG = keepGeo(new T.LatheGeometry([[0.001, 0], [0.12, 0], [0.18, 0.08], [0.2, 0.18], [0.19, 0.19], [0.17, 0.09], [0.11, 0.02], [0.001, 0.02]].map(([x, y]) => new T.Vector2(x, y)), 24));
  const pcups = [-0.3, 0.3].map((x) => { const p = new T.Mesh(pcupG, X.mat("#f8fafc", { r: 0.3 })); p.position.set(x, 0.12 + 0.37, 0.05); fh.add(p); return p; });
  const acid = X.cyl(0.165, 0.165, 0.06, own(X, "#fde68a", { op: 0.55, r: 0.1 })); acid.position.set(-0.3, 0.5, 0.05); acid.visible = false; fh.add(acid);
  X.add(X.bottle({ color: "#fef3c7", label: "HNO₃ 1:3", h: 0.75, r: 0.2, amber: false }), HX + 0.85, 0.12, HZ + 0.25);
  X.tag(fh, "Хүчлийн шүүгээ: HNO₃ (1:3)-д бөмбөлгийг ялгана — NO₂ хүрэн уур");
  // NO₂ уур (InstancedMesh)
  const NF = 40, fumeM = own(X, "#9a3412", { op: 0.32, r: 1 }), fumes = new T.InstancedMesh(beadGeo, fumeM, NF); fumes.frustumCulled = false; X.g.add(fumes);
  const FU = Array.from({ length: NF }, (_, i) => ({ y: -1, x: 0, z: 0, s: 0, ph: i }));
  // микрожин
  const BX = 6.15, BZ = 0.55, mb = balance(X, { w: 1.5, d: 1.6, shield: true, pr: 0.25 }); X.add(mb.g, BX, 0, BZ);
  X.tag(mb.g, "Микрожин 0.001 мг (шилэн хамгаалалттай)");
  const corn = X.sphere(0.035, goldM, { seg: 12 }); corn.scale.set(1.3, 0.55, 1); corn.visible = false; X.add(corn, BX, 0.53, BZ - 0.12);
  // флюсийн лонхнууд
  const FL = [["PbO (глет)", "#facc15"], ["Na₂CO₃", "#f8fafc"], ["Бура", "#e0f2fe"], ["SiO₂", "#e5e7eb"], ["Гурил", "#fef3c7"], ["KNO₃", "#dcfce7"], ["AgNO₃", "#78350f"]];
  FL.forEach(([n, c], i) => { const b = X.bottle({ color: c, label: n, h: 0.85, r: 0.22, amber: false }); X.add(b, -7.35 + (i % 4) * 0.62, 0, 1.55 + Math.floor(i / 4) * 0.7); X.tag(b, "Флюс: " + n); });
  const bal2 = balance(X, { w: 1.1, d: 1.1, pr: 0.34 }); X.add(bal2.g, -4.75, 0, 2.2); X.tag(bal2.g, "Техникийн жин 0.01 г — цэнэг жигнэх");
  // самбар
  const bd = board(X, 5.3, 2.35, { px: 1200, y: 1.85 }); X.add(bd.g, -2.35, 0, -2.95);
  X.tag(bd.g, "Самбар: цэнэгийн тооцоо, шаар, верклей, купеляци");
  const lbl = X.label("", [MX, 1.2, MZ], { cls: "big" });
  [["Тигелийн зуух", [FX, 2.95, FZ + 0.6]], ["Хэв", [MX, 0.8, MZ + 0.2]], ["Муфель (купеляци)", [UX, 2.55, UZ + 0.6]], ["Ялгалт (HNO₃)", [HX, 2.95, HZ + 0.5]], ["Микрожин", [BX, 1.45, BZ]], ["Флюс", [-6.4, 1.3, 1.9]]].forEach(([t, p]) => X.label(t, p));

  /* ---- загвар ---- */
  let R = rng(3), nA = 0, stage = 0, st = "idle", job = null, res = null, hist = [], cupT = 0, cupCurve = [];
  function model() {
    const o = ore(), m = +X.p.m, PbO = +X.p.pbo, fl = +X.p.flour, ni = +X.p.nitre, si = +X.p.si, bo = +X.p.borax, so = +X.p.soda, Tf = +X.p.tf, Tc = +X.p.tc, inq = +X.p.inq;
    const r = rng(hashS("fire|" + X.p.ore + "|" + nA));
    const cap = PbO * 0.928, sulf = m * o.sulf;
    const Pbred = 11 * fl + o.RP * m - 4 * ni;               // ангижруулах тэнцэл, г Pb
    let B = clamp(Pbred, 0, cap);
    // сульфид исэлдүүлэхэд PbO зарцуулагдана (≈ 14 г PbO / г FeS₂); KNO₃ үүнийг орлоно
    const pn = o.pn || 14, need = pn * sulf - 4.3 * ni, matte = need > 0 ? clamp((need - (PbO - B / 0.928) * 0.9) / Math.max(need, 1), 0, 1) * (sulf > 0.3 ? 1 : 0) : 0;
    const over = Math.max(0, Pbred - cap);
    // силикатын зэрэг: хүчиллэг исэлийн хүчилтөрөгч / суурилаг исэлийн хүчилтөрөгч
    const PbOslag = Math.max(0, PbO - B / 0.928 - Math.max(0, pn * sulf - 4.3 * ni) * (1 - matte));
    const Oa = (si + m * o.sio2) * 0.533 + bo * 0.365 * 0.69;
    const Ob = so * 0.585 * 0.258 + bo * 0.163 * 0.258 + PbOslag * 0.0717 + m * o.feo * 0.222 + sulf * 0.6 * 0.222 * (1 - matte) + 0.4;
    const K = Oa / Ob;
    let visc = clamp((K - 2.3) / 0.9, 0, 1) + clamp((1020 - Tf) / 80, 0, 1) + clamp((7 - bo) / 6, 0, 1) * 0.4 + (over > 3 ? 0.4 : 0);
    visc = clamp(visc, 0, 1);
    const basicS = clamp((0.85 - K) / 0.4, 0, 1);
    // хар тугалга шаарт дусал болж үлдэх, температурын нөлөө
    B = B * (1 - 0.22 * visc) - Math.max(0, Tf - 1110) * 0.04; B = Math.max(0.3, B * (1 + 0.015 * gss(r)));
    let E = 0.996;
    if (B < 25) E *= 1 - 0.3 * Math.pow(clamp((25 - B) / 20, 0, 1), 1.1);
    E *= 1 - 0.12 * visc; E *= 1 - (0.05 + 0.15 * matte) * (matte > 0.02 ? 1 : 0); E *= 1 - 0.02 * basicS;
    const speiss = o.asp > 0 && ni < m * o.asp * 0.8; if (speiss) E *= 0.93 - 0.02 * r();
    const cuB = o.cu > 0 ? m * o.cu * 1000 * clamp(0.06 - PbO / 2500, 0.004, 0.06) : 0; // мг Cu верклейд
    // купеляци
    const big = Math.max(0, B - 35), freeze = Tc < 895, hot = Math.max(0, (Tc - 940) / 20);
    const lAu = 0.002 + 0.001 * hot + 0.001 * big / 10 + (cuB > 30 ? 0.02 : 0) + (freeze ? 0.03 : 0);
    const lAg = 0.015 + 0.01 * hot + 0.004 * big / 10 + (cuB > 30 ? 0.03 : 0);
    const k = 0.373 * Math.exp((Tc - 940) / 120), tCup = freeze ? NaN : 3 * Math.cbrt(B) / k;
    const auT = o.au * m / 1000 * (o.crm ? 1 + (o.sd / o.au) * gss(r) * 0.3 : 1);   // мг (CRM — савлагааны дотоод хэлбэлзэл)
    const agT = o.ag * m / 1000, agLith = PbO * 0.0003, auLith = PbO * 0.000004;    // глетийн Ag, Au (хоосны залруулга)
    const auC = (auT * E + auLith) * (1 - lAu), agC = (agT * E + agLith + inq) * (1 - lAg);
    const pbRes = freeze ? 0.4 + 0.6 * r() : 0, cuRes = cuB > 30 ? 0.002 * cuB : 0;
    const prill = auC + agC + pbRes + cuRes;
    const ratio = agC / Math.max(auC, 1e-6);
    const ret = ratio < 2.5 ? agC * clamp((2.5 - ratio) / 2.5, 0, 1) * 0.75 + (ratio < 1 ? agC * 0.2 : 0) : 0;
    const frag = ratio > 40 ? 0.005 + 0.01 * r() : 0;          // хэт их Ag — корнет бутарч алдагдана
    const auW = Math.max(0, auC * (1 - frag) + ret + 0.0015 * gss(r)), prillW = prill + 0.0015 * gss(r);
    const grade = auW * 1000 / m, agG = Math.max(0, (prillW - auW - inq - agLith - pbRes - cuRes) * 1000 / m);
    const aas = Math.max(0, auC * (1 + 0.02 * gss(r)) * 1000 / m + 0.002 * gss(r));
    const slag = matte > 0.02 ? "штейн үүссэн (сульфид исэлдээгүй)" : visc > 0.45 ? "зуурамтгай — Pb-ийн дусал шаарт үлдсэн" : basicS > 0.4 ? "хэт суурилаг — тигелийг идэж байна" : visc > 0.15 ? "бага зэрэг зуурамтгай" : "шингэн, шилэн (хэвийн)";
    return { o, m, Pbred, B, cap, over, K, visc, basicS, matte, speiss, E, cuB, freeze, lAu, lAg, tCup, k, auT, agT, auC, agC, prill: prillW, ratio, ret, frag, auW, grade, agG, aas, slag, Tc, inq, agLith, recov: grade / Math.max(o.au, 1e-9) * 100 };
  }
  const chargeTxt = () => `Дээж ${+X.p.m} г + PbO ${+X.p.pbo} + Na₂CO₃ ${+X.p.soda} + бура ${+X.p.borax} + SiO₂ ${+X.p.si} + гурил ${+X.p.flour} + KNO₃ ${+X.p.nitre} г, Ag ${+X.p.inq} мг`;
  function drawBoard() {
    const q = res || model();
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, `Цэнэг: ${q.o.n}`, 24, 34, { f: F(32, 800) });
      txt(c, chargeTxt(), 24, 76, { f: F(22, 600), c: "#334155" });
      // верклейн цонх
      const y0 = 130; txt(c, "Верклей (г)", 24, y0, { f: F(24, 800) });
      const gx = 24, gw = 560, sx = (v) => gx + clamp(v / 70, 0, 1) * gw;
      c.fillStyle = "#e2e8f0"; c.fillRect(gx, y0 + 22, gw, 34); c.fillStyle = "rgba(22,163,74,.35)"; c.fillRect(sx(25), y0 + 22, sx(35) - sx(25), 34);
      const showB = stage >= 2 ? q.B : Math.max(0, Math.min(q.Pbred, q.cap));
      c.fillStyle = showB >= 25 && showB <= 35 ? "#15803d" : "#dc2626"; c.fillRect(gx, y0 + 30, sx(showB) - gx, 18);
      [0, 10, 20, 25, 35, 50, 70].forEach((v) => txt(c, String(v), sx(v), y0 + 72, { f: F(18, 600), c: "#475569", a: "center" }));
      txt(c, `${stage >= 2 ? "жигнэсэн" : "тооцоот"} ${nf(showB, 1)} г (зорилт 25–35 г)${q.over > 0 ? " · ⚠️ PbO хүрэлцэхгүй" : ""}`, gx + gw + 18, y0 + 39, { f: F(22, 800), c: showB >= 25 && showB <= 35 ? "#15803d" : "#dc2626" });
      // силикатын зэрэг
      const y1 = 240; txt(c, "Шаарын силикатын зэрэг K = O(хүчил)/O(суурь)", 24, y1, { f: F(24, 800) });
      const kx = (v) => gx + clamp(v / 3.5, 0, 1) * gw;
      c.fillStyle = "#fee2e2"; c.fillRect(gx, y1 + 22, gw, 34); c.fillStyle = "rgba(22,163,74,.35)"; c.fillRect(kx(1), y1 + 22, kx(2) - kx(1), 34);
      c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(kx(q.K), y1 + 39, 12, 0, TAU); c.fill();
      [[0.5, "суб"], [1, "моно"], [1.5, "сескви"], [2, "би"], [3, "три"]].forEach(([v, n]) => txt(c, `${v} ${n}`, kx(v), y1 + 72, { f: F(17, 600), c: "#475569", a: "center" }));
      txt(c, `K = ${nf(q.K, 2)} · ${stage >= 2 ? q.slag : "тооцоолсон"}`, gx + gw + 18, y1 + 39, { f: F(22, 800), c: q.visc > 0.45 || q.matte > 0.02 ? "#dc2626" : "#0f172a" });
      // купеляцийн муруй
      const S = [{ pts: cupCurve.map(([t, b]) => [t, b]), c: "#475569", w: 4 }];
      gplot(c, 8, 330, W - 16, H - 336, S, { xr: [0, Math.max(30, ...(cupCurve.length ? [cupCurve[cupCurve.length - 1][0] * 1.1] : [30]))], yr: [0, Math.max(40, q.B * 1.1)], xl: "Купеляцийн хугацаа t, мин", yl: "Pb, г", fs: 22,
        over: (sx2, sy2) => { if (cupCurve.length && stage >= 4) txt(c, q.freeze ? "капель хөлдлөө!" : "«блик» ✓", sx2(cupCurve[cupCurve.length - 1][0]), sy2(2) - 16, { f: F(22, 800), c: q.freeze ? "#dc2626" : "#ca8a04", a: "right", halo: "#fff" }); } });
    });
  }
  function cfgCup() { X.bars(null); X.chartCfg({ x: "Купеляцийн хугацаа t, мин", y: "Верклей дэх Pb, г", type: "line", series: [{ n: "Pb(t)", c: "#475569" }], lines: [{ y: 0, n: "" }], yr: null, xr: null }); }
  function plotCup() { X.plotSet(0, cupCurve.map(([t, b]) => [+t.toFixed(2), +b.toFixed(3)])); }
  function plotBars() {
    if (!hist.length) return;
    const o = ore(), list = hist.slice(-10).map((h, i) => [`#${hist.length - Math.min(hist.length, 10) + i + 1} ${h.tag}`, +h.g.toFixed(3), h.ok ? "#16a34a" : "#dc2626"]);
    const lines = [{ y: o.au, n: o.crm ? `сертификат ${o.au}` : "үнэн агуулга", c: "#0f172a" }]; if (o.crm) lines.push({ y: o.au + 2 * o.sd, n: "+2SD", c: "#f59e0b" }, { y: o.au - 2 * o.sd, n: "−2SD", c: "#f59e0b" });
    X.chartCfg({ x: "Шинжилгээ (сүүлийн 10)", y: "Au, г/т", lines, yr: [0, Math.max(o.au * 1.6, ...hist.map((h) => h.g)) * 1.05] }); X.bars(list);
  }

  /* ---- үйлдлүүд ---- */
  const need = (s, msg) => { if (stage < s) { X.note(msg, true); return false; } return true; };
  function go(kind, dur, onDone) { job = { kind, t: 0, dur, onDone }; st = "anim"; }
  function doMix() {
    nA++; res = null; stage = 0; cupCurve = []; const q = model(); res = null;
    go("mix", 1.6, () => {
      stage = 1; X.step(0); X.step(1); charge.visible = true; charge.material.color.copy(X.col(mix("#e7d39a", ore().c, 0.35)));
      X.note(`Цэнэг: тооцоот верклей ${nf(clamp(q.Pbred, 0, q.cap), 1)} г, K = ${nf(q.K, 2)}${q.over > 0 ? " — ⚠️ хэт ангижрал (PbO бүгд ангижирна)" : ""}`, q.over > 0 || q.Pbred < 15);
      bal2.set([`${nf(+X.p.m + +X.p.pbo + +X.p.soda + +X.p.borax + +X.p.si + +X.p.flour + +X.p.nitre, 2)} г`]); drawBoard();
    });
  }
  function doFuse() { if (!need(1, "Эхлээд цэнэгийг хольж тигельд хийнэ")) return; if (stage >= 2) { X.note("Аль хэдийн хайлуулсан"); return; } res = model(); go("fuse", 4.2, () => { stage = 2; X.note(`50 мин хайлуулав — шаар: ${res.slag}`, res.visc > 0.45 || res.matte > 0.02); }); }
  function doPour() { if (!need(2, "Эхлээд хайлуулна")) return; if (stage >= 3) { X.note("Аль хэдийн цутгасан"); return; } go("pour", 3.0, () => { stage = 3; X.step(2); }); }
  function doHammer() { if (!need(3, "Эхлээд хэвэнд цутгана")) return; if (stage >= 3.5) { X.note("Верклейг аль хэдийн цэвэрлэсэн"); return; } go("ham", 2.2, () => { stage = 3.5; X.note(`Верклей ${nf(res.B, 1)} г${res.B < 25 ? " — хэт бага: алт бүрэн цуглараагүй байж болно" : res.B > 35 ? " — хэт их: купеляци удаан, алдагдал ихсэнэ" : " ✓"}${res.matte > 0.02 ? " · штейний давхарга харагдана" : ""}${res.speiss ? " · шпейс (As) үүсчээ" : ""}`, res.B < 25 || res.B > 35 || res.matte > 0.02); drawBoard(); }); }
  function doCupel() {
    if (!need(3.5, "Верклейг шаараас салгаж куб болгоно")) return; if (stage >= 4) { X.note("Купеляци хийсэн"); return; }
    cupCurve = []; cupT = 0; cfgCup(); const q = res; const tEnd = q.freeze ? 18 : q.tCup;
    go("cup", 5.0, () => { stage = 4; X.step(3); X.note(q.freeze ? `⚠️ ${q.Tc} °C — капель «хөлдлөө» (PbO 888 °C-т хатуурна): бөмбөлөгт Pb үлдсэн, дахин хийнэ` : `Купеляци ${nf(tEnd, 0)} мин, «блик» гялбав — бөмбөлөг ${nf(q.prill, 3)} мг`, q.freeze); drawBoard(); });
    job.tEnd = tEnd;
  }
  function doPart() { if (!need(4, "Эхлээд купеляци хийнэ")) return; if (stage >= 5) { X.note("Ялгасан"); return; } go("part", 3.2, () => { stage = 5; X.step(4); X.note(res.ratio < 2.5 ? `⚠️ Ag:Au = ${nf(res.ratio, 1)} < 2.5 — ялгалт бүрэн биш, корнетод Ag үлдэнэ (Au өндөр гарна)` : `Ag:Au = ${nf(res.ratio, 1)} — HNO₃-т мөнгө уусаж, алтны корнет үлдэв${res.frag ? " (хэт их Ag — корнет бутарсан)" : ""}`, res.ratio < 2.5); }); }
  function doWeigh() { if (!need(5, "Эхлээд HNO₃-т ялгана")) return; if (stage >= 6) { X.note("Жигнэсэн"); return; } go("weigh", 2.0, () => { stage = 6; mb.set([`${nf(res.auW, 4)} мг`]); X.note(`Корнетыг шатааж жигнэв: Au = ${nf(res.auW, 4)} мг`); }); }
  function record(aas) {
    const q = res, o = q.o, g = aas ? q.aas : q.grade, lod = aas ? 0.005 : 0.005 * 1000 / q.m;
    const tag = o.crm ? "CRM" : o.blank ? "Хоосон" : o === ORE.cu ? "Cu-баяж" : o === ORE.py ? "Сульфид" : o === ORE.asp ? "Аспир" : "Кварц";
    const ok = o.crm ? Math.abs(g - o.au) <= 2 * o.sd : o.blank ? g < Math.max(0.02, 2 * lod) : Math.abs(g / o.au - 1) < 0.05;
    hist.push({ tag: tag + (aas ? "·AAS" : ""), g, ok });
    X.row([tag + (aas ? " (AAS)" : ""), q.m, +q.B.toFixed(2), +q.prill.toFixed(4), +(aas ? q.aas * q.m / 1000 : q.auW).toFixed(4), g < lod ? `< ${nf(lod, 2)}` : +g.toFixed(3), aas ? "—" : +q.agG.toFixed(2)]);
    plotBars(); X.step(5);
    const bias = (g / o.au - 1) * 100;
    X.result(`<b>${o.n}</b>: Au = <b>${g < lod ? "< " + nf(lod, 2) : nf(g, 3)} г/т</b>${aas ? " (AAS төгсгөл)" : ` (гравиметр), Ag = <b>${nf(q.agG, 1)} г/т</b>`}; ` +
      (o.blank ? `хоосон дээж — ${g < 0.02 ? "бохирдолгүй ✓" : "⚠️ бохирдол илэрлээ"}.` : o.crm ? `сертификат ${o.au} ± ${o.sd} (1SD): хазайлт <b>${nfs(bias, 1)} %</b> → ${ok ? "±2SD дотор ✓" : "⚠️ ±2SD-ээс гадуур — багцыг дахин шинжилнэ"}.` : `үнэн агуулгын <b>${nf(q.recov, 1)} %</b> гарган авав (${nfs(bias, 1)} %).`) +
      ` Верклей ${nf(q.B, 1)} г, K = ${nf(q.K, 2)} (${q.slag}), цуглуулах үр ашиг ${nf(q.E * 100, 1)} %, купеляцийн алдагдал Au ${nf(q.lAu * 100, 1)} % / Ag ${nf(q.lAg * 100, 1)} %` +
      (q.ratio < 2.5 && !aas ? `; ⚠️ Ag:Au = ${nf(q.ratio, 1)} — инкварт нэмнэ` : "") + (q.speiss ? "; ⚠️ шпейс — KNO₃ нэмж As-ийг исэлдүүлнэ" : "") + (q.cuB > 30 ? "; ⚠️ зэс верклейд — PbO-г нэмж, дээжийг багасгана" : "") + ".");
    X.sync();
  }
  function doCompute() { if (!need(6, "Эхлээд корнетыг жигнэнэ")) return; record(false); }
  function doAAS() { if (!need(4, "AAS төгсгөлд купеляцийн бөмбөлгийг царсны хүчилд уусгана — эхлээд купеляци хийнэ")) return; record(true); }

  /* ---- хөдөлгөөн ---- */
  const CR0 = [-3.7, 0, 1.85], CRF = [FX, 0.12, FZ + 0.4];
  const place = (o3, a, b, u, hgt = 0.8) => o3.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * hgt, lerp(a[2], b[2], u));
  function resetVis() {
    cru.position.set(...CR0); cru.rotation.set(0, 0, 0); charge.visible = false; charge.material.emissive?.setRGB(0, 0, 0);
    doorP.rotation.x = 0; fIn.material.emissiveIntensity = 0.25; mSlag.visible = mLead.visible = false; stream.visible = false; button.visible = false; beadA.visible = false;
    acid.visible = false; corn.visible = false; hamP.rotation.z = 0; for (let i = 0; i < NF; i++) { FU[i].y = -1; _m4.makeScale(0, 0, 0); fumes.setMatrixAt(i, _m4); } fumes.instanceMatrix.needsUpdate = true;
    mb.set(["0.0000 мг"]); bal2.set(["0.00 г"]); setS(fscr, [`${+X.p.tf} °C`]); setS(mscr, [`${+X.p.tc} °C`]);
  }
  const I = {
    title: "Элементийн шинжилгээ: алт, мөнгөний галын шинжилгээ (fire assay) — хайлуулалт, купеляци, ялгалт",
    goal: "Хүдрийн дээжийг <b>хар тугалгын цуглуулагчтай хайлуулж</b> (флюсийн найрлагыг хүдрийн төрөлд тохируулан) верклей гаргах, <b>купеляци</b>-аар хар тугалгыг зайлуулж Au+Ag-ийн бөмбөлөг авах, азотын хүчлээр <b>ялгаж</b> алтыг микрожингээр жигнэн <b>агуулга (г/т)</b>-ыг тооцоолох; хоосон ба стандарт дээжээр чанарыг хянаж, AAS төгсгөлтэй харьцуулах.",
    kit: ["Хайлуулах зуух 1100 °C, купеляцийн муфель 950 °C", "Шамот тигель, магнезит капель, хэв (изложниц), хавчуур", "Флюс: PbO (глет), Na₂CO₃, бура, SiO₂, гурил (ангижруулагч), KNO₃ (исэлдүүлэгч), AgNO₃ (инкварт)", "HNO₃ 1:3", "Шаазан аяга", "Микрожин 0.001 мг", "Хамгаалах хэрэгсэл"],
    theory: "<p><b>Цэнэг:</b> 30 г (1 assay ton = 29.167 г) эсвэл 50 г дээж + PbO 50–70 г + Na₂CO₃ 25–35 г + бура 10–20 г + SiO₂ 0–15 г (моно-/бисиликат шаар) + ангижруулагч. Силикатын зэрэг K = O<sub>хүчил</sub>/O<sub>суурь</sub>: 1 — моносиликат, 2 — бисиликат; хайлалт 1–2 мужид шингэн байна.</p>" +
      "<p><b>Верклей 25–35 г Pb:</b> 2PbO + C → 2Pb + CO₂ (1 г гурил ≈ 10–12 г Pb). Сульфидлаг хүдэр өөрөө ангижруулна (1 г пирит ≈ 11 г Pb) → KNO₃ нэмнэ (1 г KNO₃ ≈ 4 г Pb исэлдүүлнэ). Ангижруулах тэнцэл: m<sub>Pb</sub> = 11·m<sub>гурил</sub> + RP·m<sub>дээж</sub> − 4·m<sub>KNO₃</sub> ≤ 0.928·m<sub>PbO</sub>. Сульфид исэлдээгүй бол <b>штейн</b>, As-аас <b>шпейс</b> үүсч алт алдагдана.</p>" +
      "<p><b>Хайлуулалт</b> 1050–1100 °C, 45–60 мин. <b>Купеляци</b> 900–960 °C: Pb → PbO (98.5 % нь капельд шингэж, 1.5 % ууршина); төгсгөлд «блик» гялбана; Ag-ийн алдагдал 1–2 % (халуун бол их), Au &lt; 0.5 %. 888 °C-аас доош капель «хөлдөнө».</p>" +
      "<p><b>Ялгалт:</b> Ag:Au ≥ 2.5–3:1 (инкварт) байх ёстой, HNO₃ мөнгийг уусгана; корнетыг шатааж Au-г жигнэнэ. <b>Агуулга</b> (г/т) = m<sub>Au</sub>(мг)·1000/m<sub>дээж</sub>(г); Ag — зөрүүгээр (инкварт, глетийн Ag-ийг хасна). Илрүүлэх хязгаар ≈ 0.01–0.05 г/т (гравиметр 0.2 г/т; AAS/ICP төгсгөл бага). Бүдүүн алтанд — шигшүүрийн галын шинжилгээ: +106 мкм ба −106 мкм хэсгийн жигнэсэн дундаж.</p>",
    safety: "Хар тугалганы уур, тоос маш хортой — сорох шүүгээ, P3 маск, ажлын дараа гар угаах, хоол идэхгүй; 1100 °C хайлмаг — нүүрний хамгаалалт, дулаанаас хамгаалах бээлий, хормогч; азотын хүчлийн уур (NO₂); чийгтэй хэв рүү хайлмаг цутгахгүй (тэсрэлт).",
    steps: ["Хүдрийн төрлийг (кварцлаг/сульфидлаг/исэлдсэн) тодорхойлж флюсийн орцыг тооцоолно", "Дээж, флюс, инквартыг тигельд хольж 1050 °C-т хайлуулна", "Хэвэнд цутгаж хөрсний дараа шаарыг салган верклейг куб болгоно", "Халаасан капельд купеляци хийж бөмбөлөг авна", "Бөмбөлгийг хавтгайлж HNO₃-т ялган алтыг шатааж жигнэнэ", "Агуулгыг тооцож хоосон, стандарт дээжтэй тулгана"],
    params: [
      { k: "ore", n: "Хүдэр / дээж", opts: Object.entries(ORE).map(([k, v]) => [k, v.n]), v: "qz" },
      { k: "m", n: "Дээжийн масс", opts: [[15, "15 г (½ AT)"], [30, "30 г (1 AT)"], [50, "50 г"]], v: 30 },
      { k: "pbo", n: "PbO (глет)", u: "г", min: 40, max: 90, step: 1, v: 60 },
      { k: "soda", n: "Na₂CO₃", u: "г", min: 15, max: 45, step: 1, v: 30 },
      { k: "flour", n: "Гурил (ангижруулагч)", u: "г", min: 0, max: 6, step: 0.1, v: 2.5 },
      { k: "nitre", n: "KNO₃ (исэлдүүлэгч)", u: "г", min: 0, max: 15, step: 0.5, v: 0 },
      { k: "si", n: "SiO₂", u: "г", min: 0, max: 20, step: 1, v: 8 },
      { k: "borax", n: "Бура", u: "г", min: 5, max: 25, step: 1, v: 12 },
      { k: "inq", n: "Ag инкварт", u: "мг", min: 0, max: 10, step: 0.5, v: 3 },
      { k: "tf", n: "Хайлуулах T", u: "°C", min: 950, max: 1150, step: 5, v: 1060 },
      { k: "tc", n: "Купеляцийн T", u: "°C", min: 880, max: 1020, step: 5, v: 940 },
    ],
    actions: [{ k: "mix", n: "Цэнэг холих", icon: "flask", pri: true }, { k: "fuse", n: "Хайлуулах (хурдасгасан)", icon: "fire" }, { k: "pour", n: "Цутгах", icon: "drop" }, { k: "ham", n: "Верклей цэвэрлэх", icon: "zap" }, { k: "cup", n: "Купеляци", icon: "fire" }, { k: "part", n: "HNO₃-т ялгах", icon: "drop" }, { k: "weigh", n: "Шатааж жигнэх", icon: "timer" }, { k: "calc", n: "Тооцоолох", icon: "check" }, { k: "aas", n: "AAS төгсгөл (хувилбар)", icon: "eye" }],
    chart: { x: "Купеляцийн хугацаа t, мин", y: "Верклей дэх Pb, г", type: "line", series: [{ n: "Pb(t)", c: "#475569" }] },
    cols: ["Дээж", "Жин, г", "Верклей, г", "Бөмбөлөг, мг", "Au, мг", "Au, г/т", "Ag, г/т"],
    view: { pos: [-0.3, 8.2, 16.2], target: [-0.3, 1.0, -0.3] },
    reset() { st = "idle"; job = null; stage = 0; res = null; cupCurve = []; resetVis(); X.bars(null); X.plotClear(); X.result(null); drawBoard(); },
    onParam(k) {
      if (k === "tf") setS(fscr, [`${+X.p.tf} °C`]); if (k === "tc") setS(mscr, [`${+X.p.tc} °C`]);
      if (k === "ore") { const o = ore(); if (o.cu) { X.setParam("m", 15); X.note("Зэсийн баяжмал: дээж 15 г, PbO их, KNO₃ шаардлагатай"); } }
      if (stage > 0 && st === "idle") { stage = 0; res = null; resetVis(); X.note("Цэнэг өөрчлөгдлөө — дахин холино"); }
      drawBoard();
    },
    onAction(k) {
      if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
      ({ mix: doMix, fuse: doFuse, pour: doPour, ham: doHammer, cup: doCupel, part: doPart, weigh: doWeigh, calc: doCompute, aas: doAAS })[k]?.();
    },
    tick(dt, t) {
      if (st === "anim" && job) {
        job.t += dt; const u = clamp(job.t / job.dur, 0, 1), k = job.kind;
        if (k === "mix") { place(cru, [-4.75, 0.45, 2.2], CR0, ease(u), 0.4); charge.visible = u > 0.5; charge.scale.y = clamp((u - 0.5) * 2, 0.05, 1); }
        if (k === "fuse") {
          doorP.rotation.x = u < 0.2 ? -1.1 * ease(u / 0.2) : u < 0.35 ? -1.1 * (1 - ease((u - 0.2) / 0.15)) : u > 0.85 ? -1.1 * ease((u - 0.85) / 0.15) : 0;
          if (u < 0.3) place(cru, CR0, CRF, ease(u / 0.3), 0.6); else cru.position.set(...CRF);
          fIn.material.emissiveIntensity = u > 0.35 && u < 0.9 ? 1.2 + 0.2 * Math.sin(t * 9) : 0.4;
          setS(fscr, [u > 0.35 && u < 0.9 ? `${+X.p.tf} °C · ${Math.round((u - 0.35) / 0.55 * 50)} мин` : `${+X.p.tf} °C`]);
          charge.material.emissive.copy(HOTC); charge.material.emissiveIntensity = u > 0.4 ? 1.2 : 0; charge.scale.y = u > 0.45 ? 0.75 : 1;
        }
        if (k === "pour") {
          const top = [MX - 0.68 - 0.25, 1.15, MZ];
          if (u < 0.35) { doorP.rotation.x = -1.1 * (1 - u / 0.35); place(cru, CRF, top, ease(u / 0.35), 0.7); }
          else if (u < 0.75) { cru.position.set(...top); cru.rotation.z = -1.9 * ease((u - 0.35) / 0.2); const a = clamp((u - 0.45) / 0.3, 0, 1); stream.visible = u > 0.45 && u < 0.72; seg(stream, MX - 0.68, 0.32 + 0.5 * a, MZ, MX - 0.68, 1.12, MZ); stream.scale.x = stream.scale.z = 1;
            mSlag.visible = mLead.visible = u > 0.5; const f = clamp((u - 0.5) / 0.25, 0, 1); const rb = 0.05 + 0.05 * clamp(res.B / 35, 0.2, 1.4); mLead.scale.set(rb, rb * 2, rb); mSlag.scale.set(0.18 * f + 0.02, 0.37 * f + 0.04, 0.18 * f + 0.02); }
          else { cru.rotation.z = -1.9 * (1 - ease((u - 0.75) / 0.25)); stream.visible = false; place(cru, top, CR0, ease((u - 0.75) / 0.25), 0.5); }
          meltM.emissiveIntensity = 2.2; slagM.emissiveIntensity = u > 0.5 ? 1.4 * (1 - clamp((u - 0.75) / 0.25, 0, 1)) : 0;
        }
        if (k === "ham") {
          if (u < 0.3) { mSlag.visible = u < 0.15; place(button, [MX - 0.68, 0.2, MZ], [AX, 0.45, AZ], ease(u / 0.3), 0.5); button.visible = true; const rb = 0.06 + 0.06 * clamp(res.B / 35, 0.2, 1.4); button.scale.set(rb, rb * 2, rb); mLead.visible = false; }
          else { const h = (u - 0.3) / 0.7, ph = (h * 3) % 1; hamP.rotation.z = ph < 0.5 ? 1.2 * ease(ph / 0.5) : 1.2 * (1 - ease((ph - 0.5) / 0.5)); const rb = 0.06 + 0.06 * clamp(res.B / 35, 0.2, 1.4); button.scale.set(rb * (1 + 0.4 * h), rb * 2 * (1 - 0.45 * h), rb * (1 + 0.4 * h)); }
        }
        if (k === "cup") {
          const q = res, tEnd = job.tEnd, tm = u * tEnd, B0 = q.B, s3 = Math.max(0, Math.cbrt(B0) - q.k * tm / 3), Bt = q.freeze ? B0 * Math.max(0.3, 1 - tm / 40) : s3 * s3 * s3;
          if (u < 0.25) { place(button, [AX, 0.45, AZ], [UX - 0.6, 0.38, UZ + 0.49], ease(u / 0.25), 0.8); }
          else { button.visible = false; beadA.visible = true; const sc = 0.025 + 0.06 * Math.cbrt(Bt / 30); beadA.scale.setScalar(sc); beadM.emissiveIntensity = u > 0.96 && !q.freeze ? 4 : 0.7 + 0.2 * Math.sin(t * 12); }
          if (!cupCurve.length || tm - cupCurve[cupCurve.length - 1][0] > tEnd / 40 || u >= 1) { cupCurve.push([tm, Math.max(0, Bt)]); plotCup(); }
          setS(mscr, [`${+X.p.tc} °C · ${Math.round(tm)} мин`]);
        }
        if (k === "part") {
          if (u < 0.3) { beadA.visible = false; corn.visible = true; place(corn, [UX - 0.6, 0.4, UZ + 0.49], [HX - 0.3, 0.6, HZ + 0.05], ease(u / 0.3), 0.8); acid.visible = true; }
          else { hp.set(0.7); corn.position.set(HX - 0.3, 0.55, HZ + 0.05); }
          for (let i = 0; i < NF; i++) { const f = FU[i]; if (u > 0.3 && u < 0.95) { if (f.y < 0 || f.y > 1.8) { f.y = 0.6 + R() * 0.1; f.x = HX - 0.3 + (R() - 0.5) * 0.2; f.z = HZ + 0.05 + (R() - 0.5) * 0.2; f.s = 0.04 + R() * 0.05; } f.y += dt * (0.5 + (i % 5) * 0.08); f.x += Math.sin(t * 2 + i) * dt * 0.05; f.s += dt * 0.05; }
            else f.y = -1; if (f.y < 0) _m4.makeScale(0, 0, 0); else { _p.set(f.x, f.y, f.z); _s.set(f.s, f.s, f.s); _q.identity(); _m4.compose(_p, _q, _s); } fumes.setMatrixAt(i, _m4); }
          fumes.instanceMatrix.needsUpdate = true;
        }
        if (k === "weigh") { hp.set(0); acid.visible = false; place(corn, [HX - 0.3, 0.55, HZ + 0.05], [BX, 0.53, BZ - 0.12], ease(u), 0.9); mb.set([`${nf(res.auW * clamp(u * 1.4, 0, 1), 4)} мг`]); }
        if (u >= 1) { const cb = job.onDone; job = null; st = "idle"; if (k === "part") { for (let i = 0; i < NF; i++) { FU[i].y = -1; _m4.makeScale(0, 0, 0); fumes.setMatrixAt(i, _m4); } fumes.instanceMatrix.needsUpdate = true; } cb?.(); X.sync(); }
      }
      if (st === "idle" && stage >= 3 && stage < 3.5) slagM.emissiveIntensity = Math.max(0, slagM.emissiveIntensity - dt * 0.5);
      for (let i = 0; i < beads.length; i++) if (beads[i] !== beadA) beads[i].scale.setScalar(0.05 + 0.006 * Math.sin(t * 2 + i));
      const q = res; setL(lbl, stage >= 3.5 && q ? `Верклей ${nf(q.B, 1)} г` : stage >= 1 ? `K ≈ ${nf((q || model()).K, 2)}` : "Хэв");
    },
    read() {
      const q = res || model(), o = ore();
      return [["Верклей", stage >= 2 ? nf(q.B, 1) + (q.B >= 25 && q.B <= 35 ? " ✓" : " ✗") : `≈ ${nf(clamp(q.Pbred, 0, q.cap), 1)}`, "г"], ["Силикатын зэрэг K", nf(q.K, 2)], ["Шаар", stage >= 2 ? q.slag : "—"],
        ["Бөмбөлөг", stage >= 4 ? nf(q.prill, 4) : "—", "мг"], ["Ag:Au", stage >= 4 ? nf(q.ratio, 1) : "—"], ["Au", stage >= 6 ? nf(q.auW, 4) : "—", "мг"],
        ["Агуулга Au", stage >= 6 ? nf(q.grade, 3) : "—", "г/т"], ["Гарц (үнэнтэй)", stage >= 6 ? nf(q.recov, 1) : "—", "%"],
        [o.crm ? "CRM хазайлт" : o.blank ? "Хоосон утга" : "1 AT", o.crm ? (stage >= 6 ? nfs((q.grade / o.au - 1) * 100, 1) + " %" : "—") : o.blank ? (stage >= 6 ? nf(q.grade, 3) + " г/т" : "—") : `${AT} г`]];
    },
    busy: () => st !== "idle",
    snap: () => ({ nA, stage: Math.min(stage, 1), hist }),
    load(s) { if (!s) return; nA = +s.nA || 0; hist = Array.isArray(s.hist) ? s.hist.map((h) => ({ tag: String(h.tag || ""), g: +h.g || 0, ok: !!h.ok })) : []; stage = 0; res = null; resetVis(); plotBars(); drawBoard(); },
  };
  bd.scr.set(""); shadow(furn); shadow(muf); shadow(mould); shadow(anv);
  return I;
};

/* ======================= geochem — Хөрсний литогеохимийн хайгуул, аномали ======================= */
EX.geochem = (X) => {
  // Хөрсний дэвсгэр (геометр дундаж, lg-ийн стандарт хазайлт), pXRF ба ICP-MS-ийн илрүүлэх хязгаар; Кларк (ppm)
  const EL = {
    Cu: { bg: 25, s: 0.18, u: "ppm", lod: { pxrf: 10, icp: 0.5 }, clarke: 55, mob: true },
    Mo: { bg: 1.2, s: 0.2, u: "ppm", lod: { pxrf: 3, icp: 0.05 }, clarke: 1.5, mob: true },
    Pb: { bg: 18, s: 0.15, u: "ppm", lod: { pxrf: 5, icp: 0.5 }, clarke: 13 },
    Zn: { bg: 60, s: 0.15, u: "ppm", lod: { pxrf: 5, icp: 1 }, clarke: 70, mob: true },
    As: { bg: 8, s: 0.22, u: "ppm", lod: { pxrf: 5, icp: 0.2 }, clarke: 1.8 },
    Au: { bg: 2, s: 0.3, u: "ppb", lod: { icp: 0.5, fa: 1 }, clarke: 4 },
  };
  const KEYS = ["Cu", "Mo", "Pb", "Zn", "As", "Au"];
  const TG = {
    por: { n: "Зэс-молибдений порфир (далд, 30 м хучаастай)", top: 30 },
    vein: { n: "Алтны кварцын судлын бүс", top: 5 },
    skarn: { n: "Полиметаллын скарн", top: 15 },
    none: { n: "Хоосон талбай (зөвхөн литологийн хэлбэлзэл)", top: 0 },
  };
  const AN = { pxrf: { n: "pXRF (зөөврийн)", cost: 6, rsd: 0.1 }, icp: { n: "ICP-MS (хааны усны задлал)", cost: 32, rsd: 0.05 }, fa: { n: "Au галын шинжилгээ", cost: 18, rsd: 0.08 } };
  const W = 2000, H = 1000, SAMPLE_COST = 15;
  // диорама: 12 × 6 дм (1 дм ≈ 166.7 м), баруун тал x = −7.8
  const DX0 = -7.8, DW = 12, DD = 6, SC = DW / W, YG = 2.0, VZ = 150;
  const sxm = (x) => DX0 + x * SC, szm = (y) => DD / 2 - y * SC; // Y — хойд зүг рүү (−z)
  const tg = () => TG[X.p.tg] || TG.por;

  /* ---- талбайн геометр (seed) ---- */
  let G = null;
  function genField() {
    const r = rng(hashS("geo|" + X.p.tg + "|field"));
    const F = []; for (let i = 0; i < 7; i++) { const a = r() * TAU, k = (1 + r() * 2.5) * TAU / 1400; F.push([Math.cos(a) * k, Math.sin(a) * k, r() * TAU]); }
    const hills = []; for (let i = 0; i < 4; i++) hills.push([r() * W, 300 + r() * 600, 120 + r() * 220, 15 + r() * 25]);
    G = { cx: 650 + r() * 700, cy: 380 + r() * 260, phi: (r() - 0.5) * 0.9, F, hills, ph: KEYS.map(() => r() * 100), vdip: 70, dykeX: 400 + r() * 1200 };
  }
  const fld = (x, y, k) => { let s = 0; for (let i = 0; i < G.F.length; i++) { const f = G.F[i]; s += Math.cos(f[0] * x + f[1] * y + f[2] + k * (i + 1) * 0.7); } return s / Math.sqrt(G.F.length / 2); };
  const elev = (x, y) => { let e = 1450 + Math.tan(+X.p.slope * D2R) * (y - 500); for (const [hx, hy, hr, ha] of G.hills) e += ha * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (2 * hr * hr)); return e; };
  const ysc = (x, y) => YG + (elev(x, y) - 1450) / VZ;
  // анхдагч хүрээ H(x, y) элемент бүрт (тодосгол)
  function halo(e, x, y) {
    const t = X.p.tg, c = Math.cos(G.phi), s = Math.sin(G.phi), dx = x - G.cx, dy = y - G.cy, u = dx * c + dy * s, v = -dx * s + dy * c;
    if (t === "por") { const r = Math.sqrt((u / 420) ** 2 + (v / 280) ** 2), core = Math.exp(-r * r / 0.35), ring = Math.exp(-((r - 1.1) ** 2) / 0.12), dist = Math.exp(-((r - 1.6) ** 2) / 0.2);
      return { Cu: 11 * core + 1.5 * ring, Mo: 14 * core, Pb: 6 * ring + dist, Zn: 4.5 * ring + 2 * dist, As: ring + 3 * dist, Au: 4 * core + 2 * ring }[e]; }
    if (t === "vein") { const fs = Math.exp(-((u / 700) ** 6)), line = Math.exp(-v * v / (2 * 45 * 45)) * fs, wide = Math.exp(-v * v / (2 * 130 * 130)) * fs;
      return { Au: 35 * line, As: 10 * line + 4 * wide, Pb: 1.5 * wide, Cu: 0.8 * wide, Zn: 0.3 * wide, Mo: 0 }[e]; }
    if (t === "skarn") { const r = Math.sqrt((u / 280) ** 2 + (v / 200) ** 2), blob = Math.exp(-r * r / 0.5), ring = Math.exp(-((r - 1.25) ** 2) / 0.15);
      return { Pb: 12 * blob, Zn: 10 * blob + 2 * ring, Cu: 4 * blob, As: 3 * ring, Au: 2 * blob, Mo: 1.5 * blob }[e]; }
    const band = Math.exp(-((x - G.dykeX) ** 2) / (2 * 40 * 40)); return { Cu: 1.2 * band, Zn: 1.0 * band, Pb: 0, Mo: 0, As: 0, Au: 0 }[e];
  }
  // налуугийн дагуух шилжилт (м): механик ≈ 12·θ, хөдөлгөөнт элемент (Cu, Zn, Mo) гидроморф нэмэлт
  const disp = (e) => +X.p.slope * (EL[e].mob ? 18 : 12);
  function soilTrue(e, x, y, r) {
    const E = EL[e], hz = X.p.hz, fr = X.p.fr, cov = +X.p.cover;
    const lam = (EL[e].mob ? 8 : 3) * (hz === "C" ? 3 : 1);
    const att = Math.exp(-cov / lam) * Math.exp(-tg().top / 80) * (hz === "A" ? (e === "Zn" || e === "Pb" ? 0.8 : 0.55) : hz === "C" ? 1.15 : 1) * (fr === "bulk" ? 0.6 : 1);
    const lgb = lg(E.bg) + E.s * (0.6 * fld(x, y, G.ph[KEYS.indexOf(e)]) + 0.8 * gss(r)) - (fr === "bulk" ? 0.08 : 0);
    return 10 ** lgb * (1 + halo(e, x, y + disp(e)) * att);
  }

  /* ---- 3D: диорама ---- */
  const NXs = 96, NZs = 48;
  const tgeo = new T.PlaneGeometry(DW, DD, NXs, NZs); tgeo.rotateX(-Math.PI / 2);
  const [mcv, mctx] = canvas(1024, 512), mtex = ctex(mcv);
  const terrM = own(X, "#ffffff", { r: 0.92, map: mtex }); terrM.transparent = true; terrM.opacity = 1;
  const terr = new T.Mesh(tgeo, terrM); X.add(terr, DX0 + DW / 2, 0, 0); terr.receiveShadow = true;
  X.tag(terr, "Хайгуулын тусгай зөвшөөрлийн талбай 2 × 1 км (1 дм ≈ 167 м; рельеф хялбарчилсан)");
  const skirtM = own(X, "#7c6a55", { r: 0.95, side: true }); skirtM.transparent = true; skirtM.opacity = 1;
  const skirts = [0, 1, 2, 3].map(() => { const g = new T.BufferGeometry(); const n = (Math.max(NXs, NZs) + 1) * 2; g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3)); const m = new T.Mesh(g, skirtM); X.g.add(m); return m; });
  const baseB = X.box(DW + 0.1, 0.06, DD + 0.1, "#3f3a33", { r: 0.8 }); X.add(baseB, DX0 + DW / 2, 0, 0);
  function buildTerrain() {
    const pos = tgeo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = (pos.getX(i) + DW / 2) / SC, y = (DD / 2 - pos.getZ(i)) / SC; pos.setY(i, ysc(x, y)); }
    pos.needsUpdate = true; tgeo.computeVertexNormals(); tgeo.computeBoundingSphere();
    // хажуугийн хана (4 тал)
    const edges = [[0, NXs, (i) => [i / NXs * W, 0]], [1, NXs, (i) => [i / NXs * W, H]], [2, NZs, (i) => [0, i / NZs * H]], [3, NZs, (i) => [W, i / NZs * H]]];
    for (const [k, n, f] of edges) { const g = skirts[k].geometry, P = g.attributes.position.array, I = [];
      for (let i = 0; i <= n; i++) { const [x, y] = f(i), X3 = sxm(x), Z3 = szm(y); P.set([X3, ysc(x, y), Z3, X3, 0.06, Z3], i * 6); if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
      g.setIndex(I); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.setDrawRange(0, n * 6); g.computeBoundingSphere(); }
    for (const t of tiles) { const x = t.userData.mx, y = t.userData.my; t.position.y = ysc(x, y) + 0.03; }
  }
  // сонгох хавтангууд (өрөмдлөгийн цэг товших)
  const tileM = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), tileG = new T.PlaneGeometry(DW / 24, DD / 12); tileG.rotateX(-Math.PI / 2);
  const tiles = []; for (let j = 0; j < 12; j++) for (let i = 0; i < 24; i++) { const t = new T.Mesh(tileG, tileM); const mx = (i + 0.5) / 24 * W, my = (j + 0.5) / 12 * H; t.userData.mx = mx; t.userData.my = my; t.position.set(sxm(mx), 0, szm(my)); t.renderOrder = -1; X.g.add(t); tiles.push(t); }
  // дээжийн цэгүүд (InstancedMesh)
  const NMAX = 900, pegG = new T.CylinderGeometry(0.028, 0.028, 1, 6); pegG.translate(0, 0.5, 0);
  const pegs = new T.InstancedMesh(pegG, new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.5 }), NMAX); pegs.frustumCulled = false; X.g.add(pegs);
  const CW = X.col("#f8fafc"), CL = [X.col("#2563eb"), X.col("#22c55e"), X.col("#facc15"), X.col("#f97316"), X.col("#dc2626")];
  for (let i = 0; i < NMAX; i++) { _m4.makeScale(0, 0, 0); pegs.setMatrixAt(i, _m4); pegs.setColorAt(i, CW); }
  X.tag(pegs, "Хөрсний дээжийн цэг (өндөр, өнгө — агуулгын ангилал)");
  // хээрийн баг
  const crew = [0, 1, 2].map((i) => { const p = person(X, { c: ["#f97316", "#0ea5e9", "#84cc16"][i], s: 0.75 }); X.g.add(p.g); p.g.visible = false; return p; });
  const shovel = X.box(0.02, 0.4, 0.02, "#78350f"); crew[0].armR.add(shovel); shovel.position.set(0, -0.45, 0.05);
  const sieveC = X.cyl(0.1, 0.1, 0.04, "#c9a44c", { m: 0.8, open: true, side: 2 }); crew[1].armL.add(sieveC); sieveC.position.set(0, -0.32, 0.08);
  // өрмийн машин
  const rig = new T.Group(); X.g.add(rig); rig.visible = false;
  rig.add(X.box(0.5, 0.18, 0.28, "#facc15", { m: 0.3, r: 0.5 }));
  const mast = X.box(0.07, 1.25, 0.07, "#dc2626", { m: 0.4 }); mast.position.set(0.12, 0.18, 0); rig.add(mast);
  const cab = X.box(0.16, 0.16, 0.26, "#1f2937"); cab.position.set(-0.17, 0.18, 0); rig.add(cab);
  const holeM = own(X, "#111827", { r: 0.5 }), hole = X.cyl(0.018, 0.018, 1, holeM); hole.visible = false; X.g.add(hole);
  const hitM = own(X, "#f97316", { e: "#f97316", ei: 0.8 }), hitSeg = X.cyl(0.03, 0.03, 1, hitM); hitSeg.visible = false; X.g.add(hitSeg);
  X.tag(rig, "Өрмийн машин — санал болгосон цэг");
  // далд биет (нээхэд)
  const oreM = own(X, "#ea580c", { op: 0.55, r: 0.4, e: "#7c2d12", ei: 0.3 }), oreHalo = own(X, "#fbbf24", { op: 0.18, r: 0.6 });
  let body = null;
  function buildBody() {
    kill(body); body = new T.Group(); X.g.add(body); body.visible = revealed;
    const t = X.p.tg, gx = sxm(G.cx), gz = szm(G.cy), top = ysc(G.cx, G.cy) - tg().top / VZ, rot = -G.phi;
    if (t === "por") { const h = Math.max(0.2, top - 0.1), c = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 36), oreM); c.scale.set(420 * SC * 0.8, h, 280 * SC * 0.8); c.position.set(gx, top - h / 2, gz); c.rotation.y = rot; body.add(c);
      const hl = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 36), oreHalo); hl.scale.set(420 * SC * 1.6, h * 0.9, 280 * SC * 1.6); hl.position.set(gx, top - h * 0.45, gz); hl.rotation.y = rot; body.add(hl); }
    else if (t === "vein") { const L = 1400 * SC, dep = Math.max(0.2, top - 0.1), slab = new T.Mesh(new T.BoxGeometry(L, dep / Math.sin(G.vdip * D2R), 0.04), oreM); const sh = dep / 2 / Math.tan(G.vdip * D2R); slab.position.set(gx - Math.sin(G.phi) * sh * 0, top - dep / 2, gz - Math.cos(G.phi) * sh); slab.rotation.set(-(90 - G.vdip) * D2R, rot, 0, "YXZ"); body.add(slab); }
    else if (t === "skarn") { const b = new T.Mesh(new T.SphereGeometry(1, 24, 16), oreM); const h = Math.max(0.2, (top - 0.1) * 0.6); b.scale.set(280 * SC, h / 2, 200 * SC); b.position.set(gx, top - h / 2, gz); b.rotation.y = rot; body.add(b); }
    else { const d = new T.Mesh(new T.BoxGeometry(80 * SC, 1, DD * 0.98), own(X, "#475569", { op: 0.5 })); d.scale.y = YG - 0.2; d.position.set(sxm(G.dykeX), (YG - 0.2) / 2 + 0.06, 0); body.add(d); }
  }
  // pXRF суурь, дэлгэц
  const px = new T.Group(); X.add(px, 6.0, 0, 2.0, -0.5);
  px.add(X.rbox(0.9, 0.5, 0.7, 0.05, "#334155", { r: 0.5 }));
  const gun = new T.Group(); gun.position.set(0, 0.85, 0); px.add(gun);
  gun.add(X.rbox(0.22, 0.28, 0.6, 0.05, "#fbbf24", { r: 0.45 })); const grip = X.box(0.14, 0.38, 0.14, "#1f2937"); grip.position.set(0, -0.36, 0.15); gun.add(grip);
  const win = X.cyl(0.05, 0.05, 0.04, "#94a3b8", { m: 0.7 }); win.rotation.x = Math.PI / 2; win.position.set(0, 0.12, -0.31); gun.add(win);
  const pole = X.box(0.05, 0.55, 0.05, "#64748b", { m: 0.6 }); pole.position.set(0, 0.48, 0.25); px.add(pole);
  const bag = bagMesh(X, { c: "#f5f0e1", tag: "B-24", h: 0.35, r: 0.14 }); bag.position.set(0, 0.5, -0.05); px.add(bag);
  const xray = X.cyl(0.04, 0.004, 0.32, basic(X, { c: "#a78bfa", op: 0.0, add: true })); xray.position.set(0, 0.7, -0.05); px.add(xray);
  X.tag(px, "pXRF анализатор тавиур дээр — рентген цонхыг хүн рүү чиглүүлэхгүй, гарт барьж хэмжихгүй");
  const mon = X.monitor({ w: 3.3, h: 2.05 }); X.add(mon.g, 6.05, 0, -1.25, -0.42); X.tag(mon.g, "Дэлгэц: lg C-ийн гистограмм, босго, статистик");
  const nArrow = new T.Group(); X.add(nArrow, DX0 + 0.45, YG + 0.75, -DD / 2 + 0.45);
  const na = new T.Mesh(new T.ConeGeometry(0.12, 0.35, 3), X.mat("#dc2626")); na.rotation.x = -Math.PI / 2; nArrow.add(na);
  const nT = X.text("Х", { w: 0.3, size: 64, color: "#dc2626", bg: "#ffffff" }); nT.position.set(0, 0.25, 0); nArrow.add(nT);
  const lblS = X.label("", [sxm(1000), YG + 2.1, 0], { cls: "big" });
  X.label("pXRF", [6.0, 1.6, 2.0]);

  /* ---- төлөв, тооцоо ---- */
  let S = [], nGrid = 0, st = "idle", job = null, analysed = false, stats = null, grid = null, drill = null, revealed = false, arm = false, prop = null, cost = 0;
  const gridSp = () => String(X.p.grid).split("x").map(Number);
  function makeGrid() {
    nGrid++; const r = rng(hashS("geo|grid|" + X.p.grid + "|" + nGrid)), [ls, ss] = gridSp(), ox = 50 + r() * Math.min(ls, 300), oy = 50 + r() * Math.min(ss, 100);
    S = []; let id = 0; const rs = rng(hashS("geo|soil|" + X.p.tg + "|" + nGrid));
    for (let x = ox; x <= W - 50; x += ls) for (let y = oy; y <= H - 50; y += ss) { if (S.length >= NMAX) break; const s = { id: ++id, x, y, T: {}, M: {} }; for (const e of KEYS) s.T[e] = soilTrue(e, x, y, rs); S.push(s); }
    analysed = false; stats = null; grid = null; drill = null;
  }
  function analyse() {
    const an = X.p.an, r = rng(hashS("geo|an|" + an + "|" + nGrid));
    for (const s of S) for (const e of KEYS) { const lod = EL[e].lod[an]; if (lod == null) { s.M[e] = NaN; continue; }
      const rsd = AN[an].rsd + 0.5 * lod / Math.max(s.T[e], lod * 0.2), v = s.T[e] * (1 + rsd * gss(r)); s.M[e] = v < lod ? lod / 2 : v; s.lt = s.lt || {}; s.lt[e] = v < lod; }
    analysed = true; cost = S.length * (SAMPLE_COST + AN[an].cost);
  }
  const elNow = () => X.p.el;
  function doStats() {
    const e = elNow(), vals = S.map((s) => s.M[e]).filter((v) => Number.isFinite(v));
    if (vals.length < 8) { stats = null; return null; }
    const L = vals.map(lg), m = mean(L), sd = sdv(L), md = median(L), mad = median(L.map((v) => Math.abs(v - md))) * 1.4826;
    const srt = L.slice().sort((a, b) => a - b), n = srt.length, qq = srt.map((v, i) => [invN((i + 0.5) / n), v]);
    // магадлалын график: хоёр популяцын завсар (Синклер) — доод хэсгийн шулуунаас хэлбийх цэг
    let best = null;
    for (let k = Math.floor(n * 0.6); k <= n - 3; k++) { const f = X.linfit(qq.slice(0, k)); if (!f) continue; let dev = 0; for (let i = k; i < n; i++) dev += Math.max(0, qq[i][1] - (f.a * qq[i][0] + f.b)); const rss = qq.slice(0, k).reduce((s2, [x, y]) => s2 + (y - f.a * x - f.b) ** 2, 0) / k; const sc = rss + 0.002 * (n - k) - 0.0005 * dev / (n - k); if (!best || sc < best.sc) best = { k, f, sc, dev: dev / (n - k) }; }
    let Tpp, bgF = X.linfit(qq);
    if (best && best.dev > 0.08) { bgF = best.f; Tpp = 10 ** (qq[best.k - 1][1]); } else { Tpp = 10 ** (bgF.b + 2 * bgF.a); }
    const meth = X.p.th, T2 = meth === "mad" ? 10 ** (md + 2 * mad) : meth === "pp" ? Tpp : 10 ** (m + 2 * sd);
    const bg = meth === "pp" ? 10 ** bgF.b : meth === "mad" ? 10 ** md : 10 ** m;
    const Cu = S.map((s) => s.M.Cu), Mo = S.map((s) => s.M.Mo), ok = Cu.map((v, i) => Number.isFinite(v) && Number.isFinite(Mo[i]));
    const rCM = corr(Cu.filter((_, i) => ok[i]).map(lg), Mo.filter((_, i) => ok[i]).map(lg));
    const nAn = vals.filter((v) => v >= T2).length;
    stats = { e, n: vals.length, m, sd, md, mad, T: T2, bg, Tmean: 10 ** (m + 2 * sd), Tmad: 10 ** (md + 2 * mad), Tpp, qq, bgF, brk: best && best.dev > 0.08 ? best.k : null, max: Math.max(...vals), rCM, nAn, contrast: Math.max(...vals) / bg };
    return stats;
  }
  function plotQQ() {
    if (!stats) { X.plotClear(); return; }
    const lt = lg(stats.T), qq = stats.qq;
    X.chartCfg({ lines: [{ y: +lt.toFixed(3), n: `босго ${nf(stats.T)} ${EL[stats.e].u}`, c: "#e11d48" }] });
    X.plotSet(0, qq.filter((p) => p[1] < lt).map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]));
    X.plotSet(2, qq.filter((p) => p[1] >= lt).map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]));
    const f = stats.bgF; X.plotSet(1, [[-3, +(f.b - 3 * f.a).toFixed(3)], [3, +(f.b + 3 * f.a).toFixed(3)]]);
  }
  // IDW тор (80 × 40, 25 м), lg C-ээр
  const GX = 80, GY = 40;
  function doGrid() {
    const e = elNow(), pts = S.filter((s) => Number.isFinite(s.M[e])).map((s) => [s.x, s.y, lg(s.M[e])]); if (pts.length < 4) { grid = null; return; }
    const [ls] = gridSp(), R2 = (1.2 * ls) ** 2, g = new Float32Array(GX * GY);
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const x = (i + 0.5) / GX * W, y = (j + 0.5) / GY * H; let sw = 0, sv = 0, nn = 0;
      for (const p of pts) { const d2 = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d2 > R2) continue; const w = 1 / Math.pow(Math.max(d2, 100), 1.25); sw += w; sv += w * p[2]; nn++; }
      g[j * GX + i] = nn >= 2 ? sv / sw : NaN; }
    let area = 0; const lt = stats ? lg(stats.T) : Infinity; for (let k = 0; k < g.length; k++) if (g[k] >= lt) area += (W / GX) * (H / GY);
    let mx = -Infinity, mi = 0; for (let k = 0; k < g.length; k++) if (g[k] > mx) { mx = g[k]; mi = k; }
    grid = { e, g, area: area / 1e4, peak: [((mi % GX) + 0.5) / GX * W, (Math.floor(mi / GX) + 0.5) / GY * H] };
  }
  const cls = (v) => { if (!stats || !Number.isFinite(v)) return -1; return v < stats.bg ? 0 : v < stats.T ? 1 : v < 2 * stats.T ? 3 : 4; };
  // газрын зураг (канвас): налуу сүүдэр + изоконцентрац + цэгүүд
  let baseImg = null;
  function shade() {
    const c = mctx, Wc = 1024, Hc = 512, img = c.createImageData(Wc, Hc), d = img.data, step = 4;
    for (let py = 0; py < Hc; py += step) for (let pxl = 0; pxl < Wc; pxl += step) {
      const x = pxl / Wc * W, y = (1 - py / Hc) * H, e0 = elev(x, y), ex = elev(x + 10, y) - e0, ey = elev(x, y + 10) - e0;
      const hs = clamp(0.75 + (ex * 0.6 - ey * 0.8) / 12, 0.35, 1.15), t = clamp((e0 - 1300) / 300, 0, 1);
      const base = [lerp(150, 120, t), lerp(160, 135, t), lerp(105, 95, t)];
      for (let yy = 0; yy < step; yy++) for (let xx = 0; xx < step; xx++) { const k = ((py + yy) * Wc + pxl + xx) * 4; d[k] = base[0] * hs; d[k + 1] = base[1] * hs; d[k + 2] = base[2] * hs; d[k + 3] = 255; }
    }
    baseImg = img;
  }
  function drawMap() {
    const c = mctx, Wc = 1024, Hc = 512, mx = (x) => x / W * Wc, my = (y) => (1 - y / H) * Hc;
    if (baseImg) c.putImageData(baseImg, 0, 0);
    // изо-өндрийн шугам (25 м)
    c.strokeStyle = "rgba(60,45,30,.25)"; c.lineWidth = 1;
    if (grid && stats) {
      const cw = Wc / GX, ch = Hc / GY, lt = lg(stats.T), lb = lg(stats.bg);
      for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const v = grid.g[j * GX + i]; if (!Number.isFinite(v)) continue; const k = cls(10 ** v); if (k < 1) continue;
        c.fillStyle = k === 1 ? "rgba(34,197,94,.22)" : k === 3 ? "rgba(249,115,22,.45)" : "rgba(220,38,38,.55)"; c.fillRect(i * cw, Hc - (j + 1) * ch, cw + 0.5, ch + 0.5); }
      // marching squares: босго ба 2×босго
      [[lt, "#b91c1c", 3], [lg(2 * stats.T), "#7f1d1d", 2.5], [lb, "rgba(22,101,52,.7)", 1.5]].forEach(([lev, colr, lw]) => {
        c.strokeStyle = colr; c.lineWidth = lw; c.beginPath();
        for (let j = 0; j < GY - 1; j++) for (let i = 0; i < GX - 1; i++) {
          const a = grid.g[j * GX + i], b = grid.g[j * GX + i + 1], d2 = grid.g[(j + 1) * GX + i], e2 = grid.g[(j + 1) * GX + i + 1];
          if (![a, b, d2, e2].every(Number.isFinite)) continue;
          const P = [], ed = (v1, v2, x1, y1, x2, y2) => { if ((v1 < lev) !== (v2 < lev)) { const t = (lev - v1) / (v2 - v1); P.push([lerp(x1, x2, t), lerp(y1, y2, t)]); } };
          const X0 = (i + 0.5) * cw, X1 = (i + 1.5) * cw, Y0 = Hc - (j + 0.5) * ch, Y1 = Hc - (j + 1.5) * ch;
          ed(a, b, X0, Y0, X1, Y0); ed(b, e2, X1, Y0, X1, Y1); ed(e2, d2, X1, Y1, X0, Y1); ed(d2, a, X0, Y1, X0, Y0);
          if (P.length >= 2) { c.moveTo(P[0][0], P[0][1]); c.lineTo(P[1][0], P[1][1]); } if (P.length === 4) { c.moveTo(P[2][0], P[2][1]); c.lineTo(P[3][0], P[3][1]); } }
        c.stroke(); });
    }
    // шугам, цэгүүд
    const [ls] = gridSp(); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.2; c.setLineDash([6, 6]);
    const xs = [...new Set(S.map((s) => Math.round(s.x)))]; c.beginPath(); xs.forEach((x) => { c.moveTo(mx(x), 0); c.lineTo(mx(x), Hc); }); c.stroke(); c.setLineDash([]);
    const shown = job && job.kind === "samp" ? Math.floor(clamp(job.t / job.dur, 0, 1) * S.length) : S.length;
    for (let i = 0; i < shown; i++) { const s = S[i], k = analysed && stats ? cls(s.M[elNow()]) : -1, rad = k < 0 ? 3 : [3, 4, 0, 6, 8][k];
      c.fillStyle = k < 0 ? "#f8fafc" : ["#2563eb", "#22c55e", "", "#f97316", "#dc2626"][k]; c.beginPath(); c.arc(mx(s.x), my(s.y), rad, 0, TAU); c.fill(); c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 1; c.stroke(); }
    if (prop) { c.strokeStyle = "#fde047"; c.lineWidth = 3; c.beginPath(); c.arc(mx(prop[0]), my(prop[1]), 12, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(mx(prop[0]) - 16, my(prop[1])); c.lineTo(mx(prop[0]) + 16, my(prop[1])); c.moveTo(mx(prop[0]), my(prop[1]) - 16); c.lineTo(mx(prop[0]), my(prop[1]) + 16); c.stroke(); }
    // масштаб
    c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(Wc - 230, Hc - 42, 214, 30); c.fillStyle = "#111827"; c.fillRect(Wc - 220, Hc - 22, mx(500), 5); txt(c, "500 м", Wc - 220 + mx(500) + 10, Hc - 20, { f: F(18, 800) });
    void ls; mtex.needsUpdate = true;
  }
  function pegsUpdate() {
    const shown = job && job.kind === "samp" ? Math.floor(clamp(job.t / job.dur, 0, 1) * S.length) : S.length;
    for (let i = 0; i < NMAX; i++) {
      if (i >= S.length || i >= shown) { _m4.makeScale(0, 0, 0); pegs.setMatrixAt(i, _m4); continue; }
      const s = S[i], k = analysed && stats ? cls(s.M[elNow()]) : -1, h = k < 0 ? 0.1 : [0.08, 0.13, 0, 0.24, 0.36][k];
      _p.set(sxm(s.x), ysc(s.x, s.y), szm(s.y)); _s.set(1, h, 1); _q.identity(); _m4.compose(_p, _q, _s); pegs.setMatrixAt(i, _m4); pegs.setColorAt(i, k < 0 ? CW : CL[k]);
    }
    pegs.instanceMatrix.needsUpdate = true; if (pegs.instanceColor) pegs.instanceColor.needsUpdate = true;
  }
  function drawMon() {
    const c = mon.ctx, Wm = mon.W, Hm = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wm, Hm);
    const e = elNow();
    txt(c, `${e} — ${tg().n}`, 24, 34, { f: F(30, 800), c: "#e2e8f0" });
    if (!stats) { txt(c, analysed ? "«Статистик» дарж дэвсгэр, босгыг тооцно" : S.length ? "Дээжийг шинжилгээнд өгнө" : "Сүлжээгээр дээж авна", Wm / 2, Hm / 2, { f: F(30, 700), c: "#94a3b8", a: "center" }); mon.refresh(); return; }
    const L = S.map((s) => s.M[e]).filter(Number.isFinite).map(lg), lo = Math.floor(Math.min(...L) * 4) / 4, hi = Math.ceil(Math.max(...L) * 4) / 4, nb = Math.max(6, Math.round((hi - lo) / 0.1)), cnt = new Array(nb).fill(0);
    L.forEach((v) => cnt[clamp(Math.floor((v - lo) / (hi - lo) * nb), 0, nb - 1)]++);
    const top = Math.max(...cnt), gx = 70, gy = 70, gw = Wm - 100, gh = Hm - 230;
    c.strokeStyle = "#475569"; c.strokeRect(gx, gy, gw, gh);
    cnt.forEach((n2, i) => { const v = lo + (i + 0.5) * (hi - lo) / nb, bh = n2 / top * (gh - 8); c.fillStyle = v >= lg(stats.T) ? "#ef4444" : v >= lg(stats.bg) ? "#22c55e" : "#3b82f6"; c.fillRect(gx + i * gw / nb + 1, gy + gh - bh, gw / nb - 2, bh); });
    const X1 = (v) => gx + (v - lo) / (hi - lo) * gw;
    [[stats.bg, "#22c55e", "дэвсгэр"], [stats.T, "#f43f5e", "босго"]].forEach(([v, colr, n2]) => { c.strokeStyle = colr; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(X1(lg(v)), gy); c.lineTo(X1(lg(v)), gy + gh); c.stroke(); c.setLineDash([]); txt(c, `${n2} ${nf(v)}`, X1(lg(v)) + 6, gy + 18, { f: F(22, 800), c: colr }); });
    for (let v = Math.ceil(lo); v <= hi; v++) txt(c, String(10 ** v), X1(v), gy + gh + 18, { f: F(20, 600), c: "#94a3b8", a: "center" });
    txt(c, `lg C гистограмм (${EL[e].u}), n = ${stats.n}`, gx, gy + gh + 50, { f: F(22, 700), c: "#cbd5e1" });
    txt(c, `x̄+2σ ${nf(stats.Tmean)} · медиан+2MAD ${nf(stats.Tmad)} · магадлалын график ${nf(stats.Tpp)}`, gx, gy + gh + 88, { f: F(22, 700), c: "#fde68a" });
    txt(c, `Тодосгол ${nf(stats.contrast, 1)} · r(Cu–Mo) ${nf(stats.rCM, 2)} · талбай ${grid ? nf(grid.area, 1) + " га" : "—"}`, gx, gy + gh + 124, { f: F(22, 700), c: "#a5f3fc" });
    mon.refresh();
  }
  function placeRig(x, y) {
    prop = [x, y]; rig.visible = true; rig.position.set(sxm(x), ysc(x, y), szm(y)); drawMap();
  }
  // өрөмдлөг: 300 м босоо цооног
  function doDrill() {
    if (!prop) return;
    const [x, y] = prop, t = X.p.tg, top = tg().top, c = Math.cos(G.phi), s = Math.sin(G.phi), dx = x - G.cx, dy = y - G.cy, u = dx * c + dy * s, v = -dx * s + dy * c;
    let res = { hit: false, txt: "Хоосон — хүдэржилт огтлоогүй", from: 0, to: 0 };
    if (t === "por") { const r = Math.sqrt((u / 420) ** 2 + (v / 280) ** 2); if (r < 0.95) { const g = 0.18 + 0.55 * (1 - r * r), len = 300 - top - 20 * r; res = { hit: true, from: top, to: top + len, txt: `${Math.round(len)} м @ ${nf(g, 2)} % Cu, ${Math.round(80 * (1 - r))} ppm Mo (${top} м-ээс)` }; } else if (r < 1.4) res.txt = `Пиритийн хүрээ — ${Math.round(40 + 60 * (1.4 - r))} м @ 0.0${Math.round(4 + 5 * (1.4 - r))} % Cu (захын бүс)`; }
    else if (t === "vein") { const off = v, d = off * Math.tan(G.vdip * D2R); if (Math.abs(u) < 700 && off > -20 && d < 290 && d > -10) { const dep = Math.max(top, d), w = 3 / Math.cos((90 - G.vdip) * D2R), g = 4 + 6 * Math.exp(-((u / 400) ** 2)); res = { hit: true, from: dep, to: dep + w, txt: `${nf(w, 1)} м @ ${nf(g, 1)} г/т Au (${Math.round(dep)} м гүнд; жинхэнэ зузаан 3 м)` }; } else res.txt = off <= -20 ? "Судлын уналтын эсрэг талд — огтлоогүй (уналт хойд зүг рүү 70°)" : "Судал огтлоогүй"; }
    else if (t === "skarn") { const r = Math.sqrt((u / 280) ** 2 + (v / 200) ** 2); if (r < 0.9) { const len = 70 * (1 - r * r) + 8; res = { hit: true, from: top, to: top + len, txt: `${Math.round(len)} м @ ${nf(5.5 * (1 - r * 0.6), 1)} % Zn + ${nf(2.6 * (1 - r * 0.6), 1)} % Pb, ${Math.round(40 * (1 - r))} г/т Ag` }; } }
    else if (Math.abs(x - G.dykeX) < 50) res.txt = "Диабазын дайк — Cu, Zn өндөр дэвсгэр (литологийн хуурамч аномали), хүдэржилтгүй";
    drill = { x, y, ...res };
    const X3 = sxm(x), Z3 = szm(y), yt = ysc(x, y), yb = Math.max(0.08, yt - 300 / VZ);
    seg(hole, X3, yb, Z3, X3, yt, Z3); hole.visible = true;
    if (res.hit) { seg(hitSeg, X3, yt - res.to / VZ, Z3, X3, yt - res.from / VZ, Z3); hitSeg.visible = true; } else hitSeg.visible = false;
    X.step(5); X.note((res.hit ? "✓ Огтлол: " : "✗ ") + res.txt, !res.hit);
  }
  function setReveal(b) { revealed = b; terrM.opacity = b ? 0.42 : 1; terrM.depthWrite = !b; skirtM.opacity = b ? 0.3 : 1; skirtM.depthWrite = !b; if (body) body.visible = b; }
  const armPick = (b) => { arm = b; for (const t of tiles) t.userData.pick = b ? pickTile : null; X.act("prop", { on: b }); };
  function pickTile(o) { if (!arm) return; armPick(false); placeRig(o.userData.mx, o.userData.my); st = "anim"; job = { kind: "drill", t: 0, dur: 2.2 }; }

  const I = {
    title: "Геохимийн хайгуул: хөрсний литогеохимийн зураглал, дэвсгэр ба босго агуулга, аномалийн зураг",
    goal: "Хайгуулын талбайд сүлжээгээр <b>хөрсний дээж</b> авч (B давхарга, −80 меш) Cu, Mo, Au, As, Pb, Zn-ийн агуулгыг тодорхойлон, логнормал тархалтын <b>дэвсгэр ба босго агуулга</b>-ыг (дундаж + 2σ, магадлалын график, медиан + 2MAD) тогтоож <b>аномалийн зураг</b> зохиох; дагалдагч элемент, бүсчлэл, налуугийн дагуух шилжилтийг тайлж өрөмдлөгийн цэг санал болгох; сүлжээний нягт ба зардлыг оновчлох.",
    kit: ["Хүрз, хөрсний өрөм, шигшүүр 180 мкм (−80 меш), цаасан уут, GPS", "Зөөврийн XRF (pXRF) анализатор", "Лабораторийн ICP-MS/AAS-ийн үр дүн", "Магадлалын цаас", "GIS программ"],
    theory: "<p><b>Ул мөрийн элемент ~ логнормал</b> → lg C-ээр ажиллана. Дэвсгэр = геометр дундаж; босго <b>T = antilog(x̄<sub>lg</sub> + 2·s<sub>lg</sub>)</b> (≈ дээд 2.5 %); бат бөх хувилбар: медиан + 2·MAD (MAD×1.4826). Магадлалын (Q–Q) график: шулуун — нэг популяц; хугарал нь дэвсгэр ба аномалийн популяцыг ялгана (Синклер).</p>" +
      "<p><b>Тодосгол</b> = C<sub>max</sub>/дэвсгэр; нэмэгдлийн индекс, жишээ нь (Cu·Mo)/(Pb·Zn) — порфирын бүсчлэл: Cu–Mo цөм, Pb–Zn–Ag зах, As–Sb алтны алс хүрээ. Кларк (ppm): Cu 55, Mo 1.5, Pb 13, Zn 70, As 1.8, Au 0.004.</p>" +
      "<p><b>Хоёрдогч тархалт:</b> үлдэц (байрандаа), гидроморф (шүлтлэг орчинд Cu, Zn, Mo хөдөлгөөнтэй; налуугийн хугарал дээр шүүрлийн аномали), механик гулсалт налуугийн дагуу шилжилт Δ ≈ f(налуу) (энд Δ ≈ 12·θ м, хөдөлгөөнт элементэд ≈ 18·θ м). Зөөгдсөн хучаас (эолын элс, говийн хайрга) аномалийг дарна → гүн (C давхарга) дээжлэлт, хэсэгчилсэн уусгалт.</p>" +
      "<p><b>Сүлжээ:</b> эллипс хэлбэрийн биетийг илрүүлэх магадлал — шугам хоорондын зай ≤ биетийн уртын ½; шугамыг бүтцэд хөндлөн татна. pXRF-ийн илрүүлэх хязгаар: Cu ~10 ppm, Mo ~3, As ~5; Au-г ppb түвшинд илрүүлэхгүй.</p>",
    safety: "Хээрийн ажлын аюулгүй байдал (ус, холбоо, хоёроороо явах); pXRF нь рентген цацраг үүсгэдэг — цацрагийн цонхыг хүн рүү чиглүүлэхгүй, гарт барьж хэмжихгүй; дээжийн тоос.",
    steps: ["Сүлжээний чиглэл (бүтцэд хөндлөн), алхмыг сонгоно", "Цэг бүрт B давхаргаас дээж авч шигшинэ", "pXRF/лабораторид шинжилж өгөгдлийн сан үүсгэнэ", "Гистограмм, магадлалын графикаар дэвсгэр, босгыг тогтооно", "Изоконцентрацийн зураг гаргаж аномалийг контурлана", "Элементийн бүсчлэл, шилжилтийг тайлж өрөмдлөгийн цэг сонгоно"],
    params: [
      { k: "tg", n: "Талбай (далд объект)", opts: Object.entries(TG).map(([k, v]) => [k, v.n]), v: "por" },
      { k: "grid", n: "Сүлжээ (шугам × цэг)", opts: [["400x100", "400 × 100 м"], ["200x50", "200 × 50 м"], ["100x25", "100 × 25 м"]], v: "200x50" },
      { k: "hz", n: "Хөрсний давхарга", opts: [["A", "A (ялзмаг)"], ["B", "B"], ["C", "C"]], v: "B" },
      { k: "fr", n: "Фракц", opts: [["m80", "−80 меш (−180 мкм)"], ["bulk", "Бүх ширхэг (bulk)"]], v: "m80" },
      { k: "an", n: "Шинжилгээ", opts: Object.entries(AN).map(([k, v]) => [k, v.n]), v: "pxrf" },
      { k: "th", n: "Босгын арга", opts: [["mean", "x̄ + 2σ (lg)"], ["mad", "медиан + 2MAD"], ["pp", "магадлалын график"]], v: "mean" },
      { k: "el", n: "Элемент", opts: KEYS.map((k) => [k, k + (k === "Au" ? " (ppb)" : " (ppm)")]), v: "Cu" },
      { k: "cover", n: "Зөөгдсөн хучаас", u: "м", min: 0, max: 20, step: 0.5, v: 2 },
      { k: "slope", n: "Налуу", u: "°", min: 0, max: 25, step: 1, v: 8 },
    ],
    actions: [{ k: "samp", n: "Сүлжээгээр дээжлэх", icon: "play", pri: true }, { k: "an", n: "Шинжлэх", icon: "flask" }, { k: "stat", n: "Статистик", icon: "search" }, { k: "map", n: "Изоконцентрацийн зураг", icon: "eye" }, { k: "prop", n: "Өрөмдлөгийн цэг (товших)", icon: "plus" }, { k: "reveal", n: "Далд биетийг харах", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хэвийн квантиль z", y: "lg C", type: "both", series: [{ n: "Дэвсгэр", c: "#2563eb" }, { n: "Шулуун (дэвсгэр)", c: "#0f172a" }, { n: "Аномали", c: "#e11d48" }] },
    cols: ["Цэг", "X", "Y", "Cu", "Mo", "Pb", "Zn", "As", "Au, ppb"],
    view: { pos: [-0.6, 10.6, 15.2], target: [-0.6, 1.5, -0.3] },
    reset() {
      st = "idle"; job = null; S = []; analysed = false; stats = null; grid = null; drill = null; prop = null; cost = 0; armPick(false);
      genField(); buildTerrain(); shade(); buildBody(); setReveal(false); rig.visible = false; hole.visible = hitSeg.visible = false; crew.forEach((p) => (p.g.visible = false));
      drawMap(); pegsUpdate(); drawMon(); X.plotClear(); X.result(null);
    },
    onParam(k) {
      if (k === "tg" || k === "slope") { const keep = S.length; I.reset(); if (keep) X.note("Талбайн нөхцөл өөрчлөгдлөө — дахин дээжилнэ"); return; }
      if (k === "grid" || k === "hz" || k === "fr" || k === "cover") { if (S.length) { S = []; analysed = false; stats = null; grid = null; drawMap(); pegsUpdate(); drawMon(); X.plotClear(); X.note("Дээжлэлтийн нөхцөл өөрчлөгдлөө — дахин дээжилнэ"); } return; }
      if (k === "an") { if (analysed) { analyse(); if (stats) { doStats(); doGrid(); plotQQ(); } drawMap(); pegsUpdate(); drawMon(); } return; }
      if (k === "el" || k === "th") { if (analysed) { doStats(); if (grid) doGrid(); plotQQ(); drawMap(); pegsUpdate(); drawMon(); } }
    },
    onAction(k) {
      if (st !== "idle" && k !== "reveal") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
      if (k === "samp") { makeGrid(); job = { kind: "samp", t: 0, dur: 3.5 + S.length / 250 }; st = "anim"; crew.forEach((p) => (p.g.visible = true)); X.step(0); }
      else if (k === "an") { if (!S.length) { X.note("Эхлээд сүлжээгээр дээж авна", true); return; } job = { kind: "an", t: 0, dur: 2.0 }; st = "anim"; }
      else if (k === "stat") { if (!analysed) { X.note("Эхлээд дээжийг шинжилнэ", true); return; } if (!doStats()) { X.note(`${elNow()}: шинжилгээний арга энэ элементийг тодорхойлохгүй (${AN[X.p.an].n})`, true); return; } plotQQ(); drawMon(); drawMap(); pegsUpdate(); X.step(3);
        X.note(`${elNow()}: дэвсгэр ${nf(stats.bg)} ${EL[elNow()].u}, босго ${nf(stats.T)} ${EL[elNow()].u}, аномаль ${stats.nAn} цэг`); }
      else if (k === "map") { if (!stats) { X.note("Эхлээд статистик (босго) тооцоолно", true); return; } doGrid(); drawMap(); pegsUpdate(); drawMon(); X.step(4); X.note(`Аномалийн талбай ${nf(grid.area, 1)} га (C ≥ ${nf(stats.T)} ${EL[elNow()].u})`); }
      else if (k === "prop") { if (!grid) { X.note("Эхлээд изоконцентрацийн зураг гаргана", true); return; }
        if (arm) { armPick(false); placeRig(...grid.peak); st = "anim"; job = { kind: "drill", t: 0, dur: 2.2 }; X.note("Аномалийн оргил дээр өрөмдөнө"); }
        else { armPick(true); X.note("Газрын зураг дээр товшиж өрөмдлөгийн цэгээ сонгоно уу (дахин дарвал — аномалийн оргилд)"); } }
      else if (k === "reveal") { setReveal(!revealed); X.act("reveal", { on: revealed }); }
      else if (k === "rec") { if (!analysed) { X.note("Бүртгэх шинжилгээ алга", true); return; } const e = elNow(); const top = S.slice().filter((s) => Number.isFinite(s.M[e])).sort((a, b) => b.M[e] - a.M[e]).slice(0, 12);
        const f = (s, k2) => Number.isFinite(s.M[k2]) ? +s.M[k2].toPrecision(3) : "—";
        top.forEach((s) => X.row([s.id, Math.round(s.x), Math.round(s.y), f(s, "Cu"), f(s, "Mo"), f(s, "Pb"), f(s, "Zn"), f(s, "As"), f(s, "Au")]));
        const dsp = disp(e), hot = top[0];
        X.result(`<b>${tg().n}</b> · сүлжээ ${X.p.grid.replace("x", " × ")} м, ${S.length} дээж, зардал ≈ <b>$${cost.toLocaleString("en-US")}</b>. ${e}: дэвсгэр <b>${nf(stats?.bg)}</b>, босго <b>${nf(stats?.T)}</b> ${EL[e].u} (${{ mean: "x̄+2σ", mad: "медиан+2MAD", pp: "магадлалын график" }[X.p.th]}), тодосгол ${nf(stats?.contrast, 1)}, аномалийн талбай ${grid ? nf(grid.area, 1) + " га" : "—"}; r(Cu–Mo) = ${nf(stats?.rCM, 2)}. ` +
          `Налуу ${+X.p.slope}° → аномали эх үүсвэрээсээ ≈ <b>${Math.round(dsp)} м</b> доош (урагш) шилжсэн байх магадлалтай${+X.p.cover > 6 ? `; ${+X.p.cover} м хучаас тодосголыг ${nf(1 / Math.exp(-+X.p.cover / (EL[e].mob ? 8 : 3)), 0)} дахин бууруулна — C давхарга/хэсэгчилсэн уусгалт` : ""}.` +
          (drill ? ` Өрөмдлөг (${Math.round(drill.x)}, ${Math.round(drill.y)}): <b>${drill.hit ? "✓ " : "✗ "}${drill.txt}</b>.` : hot ? ` Хамгийн өндөр цэг №${hot.id} (${Math.round(hot.x)}, ${Math.round(hot.y)}).` : ""));
        X.step(5); X.sync(); }
    },
    tick(dt, t) {
      if (st === "anim" && job) {
        job.t += dt; const u = clamp(job.t / job.dur, 0, 1);
        if (job.kind === "samp") {
          const n = Math.floor(u * S.length);
          crew.forEach((p, i) => { const s = S[clamp(n - i * 3, 0, S.length - 1)]; if (!s) return; const X3 = sxm(s.x) + 0.08 * (i - 1), Z3 = szm(s.y) + 0.06; p.g.position.set(X3, ysc(s.x, s.y), Z3); const sw = Math.sin(t * 10 + i); p.legL.rotation.x = 0.5 * sw; p.legR.rotation.x = -0.5 * sw; p.armR.rotation.x = i === 0 ? -0.8 + 0.6 * Math.sin(t * 7) : 0.3 * sw; p.armL.rotation.x = i === 1 ? -1.0 + 0.2 * Math.sin(t * 18) : -0.3 * sw; });
          if (Math.floor(job.t * 8) !== Math.floor((job.t - dt) * 8)) { drawMap(); pegsUpdate(); }
          setL(lblS, `Дээж ${n} / ${S.length}`);
        } else if (job.kind === "an") {
          gun.rotation.x = -0.3 * Math.sin(u * Math.PI); xray.material.opacity = X.p.an === "pxrf" ? 0.5 + 0.3 * Math.sin(t * 30) : 0; setL(lblS, X.p.an === "pxrf" ? `pXRF: ${Math.floor(u * S.length)} / ${S.length}` : `Лаборатори: ${Math.round(u * 100)} %`);
        } else if (job.kind === "drill") {
          const X3 = rig.position.x, Z3 = rig.position.z, yt = rig.position.y, yb = yt - u * 300 / VZ;
          seg(hole, X3, Math.max(0.08, yb), Z3, X3, yt, Z3); hole.visible = true; mast.rotation.y = t * 4;
        }
        if (u >= 1) {
          const k = job.kind; job = null; st = "idle";
          if (k === "samp") { crew.forEach((p) => (p.g.visible = false)); drawMap(); pegsUpdate(); drawMon(); X.step(1); X.note(`${S.length} цэгээс B давхаргын дээж авав (сүлжээ ${X.p.grid.replace("x", " × ")} м)`); }
          if (k === "an") { analyse(); xray.material.opacity = 0; gun.rotation.x = 0; drawMon(); X.step(2); X.note(`${AN[X.p.an].n}: ${S.length} дээж — зардал $${cost.toLocaleString("en-US")}${X.p.an === "pxrf" ? " (Au илрэхгүй)" : X.p.an === "fa" ? " (зөвхөн Au)" : ""}`); }
          if (k === "drill") { doDrill(); }
          X.sync();
        }
      }
      if (st === "idle") setL(lblS, S.length ? `${S.length} дээж${stats ? ` · босго ${nf(stats.T)} ${EL[elNow()].u}` : ""}` : "Хайгуулын талбай 2 × 1 км");
      if (arm) rig.visible = Math.sin(t * 8) > 0 || !!prop;
    },
    read() {
      const e = elNow();
      return [["Дээжийн тоо", String(S.length)], ["Зардал", analysed ? "$" + cost.toLocaleString("en-US") : S.length ? "$" + (S.length * SAMPLE_COST).toLocaleString("en-US") : "—"],
        [`Дэвсгэр ${e}`, stats ? nf(stats.bg) : "—", EL[e].u], [`Босго ${e}`, stats ? nf(stats.T) : "—", EL[e].u], ["Тодосгол C_max/дэвсгэр", stats ? nf(stats.contrast, 1) : "—"],
        ["Аномалийн талбай", grid ? nf(grid.area, 1) : "—", "га"], ["r(Cu–Mo), lg", stats ? nf(stats.rCM, 2) : "—"], ["Налуугийн шилжилт (тооцоо)", String(Math.round(disp(e))), "м"],
        ["Өрөмдлөг", drill ? (drill.hit ? "✓ " : "✗ ") + drill.txt : "—"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ nGrid, analysed, stats: !!stats, grid: !!grid, prop, drill: !!drill, revealed }),
    load(s) {
      if (!s) return; genField(); buildTerrain(); shade(); buildBody();
      if (s.nGrid > 0) { nGrid = s.nGrid - 1; makeGrid(); if (s.analysed) analyse(); if (s.stats) doStats(); if (s.grid && stats) doGrid(); plotQQ(); }
      if (Array.isArray(s.prop)) { placeRig(+s.prop[0], +s.prop[1]); if (s.drill) doDrill(); }
      setReveal(!!s.revealed); drawMap(); pegsUpdate(); drawMon(); st = "idle"; job = null;
    },
    dispose() { tileG.dispose(); tileM.dispose(); pegG.dispose(); kill(body); },
  };
  return I;
};

/* ======================= core — Керний баримтжуулалт, RQD, композит ======================= */
EX.core = (X) => {
  // Цооногийн төрөл: sd — гол бүтцийн (судал/давхарга/контакт) уналт, °; dir: +1 — g ≥ c хүдэр, −1 — g ≤ c (нүүрсний үнслэг)
  const HT = {
    por: { n: "Зэсийн порфирын цооног (штокверк)", u: "% Cu", el: "Cu", sd: 80, dir: 1, cuts: [0.2, 0.3, 0.5], d: 2, sn: "Контактын" },
    vein: { n: "Алтны кварцын судал (нимгэн, налуу)", u: "г/т Au", el: "Au", sd: 70, dir: 1, cuts: [0.5, 1, 2], d: 2, sn: "Судлын" },
    coal: { n: "Нүүрсний цооног", u: "% үнс", el: "Үнс", sd: 8, dir: -1, cuts: [45, 35, 25], d: 1, sn: "Давхаргын" },
    flt: { n: "Бутралын бүстэй цооног", u: "% Cu", el: "Cu", sd: 55, dir: 1, cuts: [0.2, 0.3, 0.5], d: 2, sn: "Хагарлын" },
  };
  const CS = { PQ: { D: 85, rows: 3 }, HQ: { D: 63.5, rows: 4 }, NQ: { D: 47.6, rows: 5 } };
  const LH = 90, S = 0.55, NTR = 4; // цооногийн урт (м), керний масштаб (1 м керн = 5.5 дм), хайрцгийн тоо
  const ht = () => HT[X.p.hole] || HT.por, cs = () => CS[X.p.size] || CS.HQ;
  const cutv = () => ht().cuts[clamp(+X.p.cut | 0, 0, 2)];
  const isOre = (g) => ht().dir > 0 ? g >= cutv() : g <= cutv();
  // α — кернийн тэнхлэг ба бүтцийн хавтгайн хоорондох өнцөг: sin α = |sin(β + δ)| (цооногийг уналтын эсрэг өрөмдсөн)
  const alphaT = () => { const s = Math.abs(Math.sin((+X.p.dip + ht().sd) * D2R)); return Math.asin(clamp(s, 0.05, 1)) * R2D; };

  /* ---- цооногийн загвар (seed) ---- */
  let Z = [], GR = null, RUNS = [], PCS = [], BRK = [], alpha = 60;
  function zones(r, sa) {
    const z = [], add = (a, b, lith, c, lam, rec, g0, sg, rho, o = {}) => { if (b > a + 0.05) z.push(Object.assign({ a, b, lith, c, lam, rec, g0, sg, rho }, o)); };
    const t = X.p.hole, j = (v) => v + (r() - 0.5) * 3;
    if (t === "por") {
      const a1 = j(8), a2 = j(20), a3 = j(40), f1 = j(53), f2 = f1 + 3.2 / Math.max(sa, 0.3), a5 = j(77);
      add(0, a1, "Исэлдсэн бүс (лимонит, шавар)", "#a16207", 9, 0.78, 0.05, 0.4, 2.2);
      add(a1, a2, "Уусгагдсан малгай (гематит, ярозит)", "#c2a37a", 6, 0.9, 0.08, 0.4, 2.35);
      add(a2, a3, "Кварц-монцонит порфир, филлизийн хувирал (кварц-серицит-пирит)", "#d6d3c4", 4, 0.96, 0.34, 0.35, 2.6, { ore: 1 });
      add(a3, f1, "Кварц-монцонит порфир, калийн хувирал (биотит-КШ), штокверк", "#c9a99a", 3, 0.97, 0.68, 0.3, 2.65, { ore: 1 });
      add(f1, f2, "Хагарлын бүс (бутарсан, шаварлаг)", "#6b7280", 30, 0.7, 0.45, 0.5, 2.4, { rub: 1, ore: 1 });
      add(f2, a5, "Кварц-монцонит порфир, калийн хувирал, штокверк", "#c9a99a", 3.5, 0.96, 0.55, 0.3, 2.65, { ore: 1 });
      add(a5, LH, "Диорит (хүдэржилтгүй)", "#64748b", 2, 0.98, 0.05, 0.4, 2.8);
    } else if (t === "vein") {
      const v1 = j(36), w1 = 1.2 / sa, v2 = j(62), w2 = 0.6 / sa, hz = 1.0 / sa;
      add(0, 6, "Исэлдсэн алевролит", "#b08850", 8, 0.82, 0.03, 0.6, 2.3);
      add(6, v1 - hz, "Алевролит, элсэн чулуу (давхрага)", "#57534e", 3.5, 0.97, 0.02, 0.6, 2.65);
      add(v1 - hz, v1, "Серицитжсэн хүрээ (пирит, арсенопирит)", "#a8a29e", 7, 0.93, 0.5, 0.7, 2.7, { ore: 1 });
      add(v1, v1 + w1, "Кварцын судал (сульфид, үзэгдэх алт)", "#f1f5f9", 9, 0.84, 7.5, 0.95, 2.62, { ore: 1, vein: 1 });
      add(v1 + w1, v1 + w1 + hz, "Серицитжсэн хүрээ", "#a8a29e", 7, 0.93, 0.6, 0.7, 2.7, { ore: 1 });
      add(v1 + w1 + hz, v2, "Алевролит, элсэн чулуу (давхрага)", "#57534e", 3.5, 0.97, 0.02, 0.6, 2.65);
      add(v2, v2 + w2, "Кварцын судал (нимгэн)", "#e2e8f0", 9, 0.88, 4.0, 0.95, 2.62, { ore: 1, vein: 1 });
      add(v2 + w2, LH, "Алевролит, элсэн чулуу (давхрага)", "#57534e", 3.5, 0.97, 0.02, 0.6, 2.65);
    } else if (t === "coal") {
      const sA = j(24), tA = 4.2 / sa, pA = sA + tA * 0.55, sB = j(48), tB = 2.4 / sa, sC = j(70), tC = 0.8 / sa;
      add(0, 5, "Хөрс, хучаас (элс, хайрга)", "#c4a46b", 12, 0.75, 85, 0.03, 1.9);
      add(5, sA, "Элсэн чулуу, алевролит", "#a8a29e", 3, 0.97, 88, 0.03, 2.45);
      add(sA, pA, "Нүүрс (А давхарга, гялгар)", "#111214", 12, 0.92, 14, 0.25, 1.38, { ore: 1, coal: 1 });
      add(pA, pA + 0.35 / sa, "Аргиллитын үе (завсрын хаягдал)", "#4b5563", 6, 0.95, 78, 0.05, 2.3);
      add(pA + 0.35 / sa, sA + tA + 0.35 / sa, "Нүүрс (А давхарга, бүдэг)", "#1c1d20", 12, 0.92, 22, 0.25, 1.45, { ore: 1, coal: 1 });
      add(sA + tA + 0.35 / sa, sB, "Аргиллит, алевролит", "#6b7280", 4, 0.96, 82, 0.04, 2.4);
      add(sB, sB + tB, "Нүүрс (B давхарга)", "#15161a", 13, 0.9, 19, 0.25, 1.42, { ore: 1, coal: 1 });
      add(sB + tB, sC, "Элсэн чулуу", "#a8a29e", 3, 0.97, 88, 0.03, 2.45);
      add(sC, sC + tC, "Нүүрс (C давхарга, нимгэн)", "#18181b", 13, 0.9, 26, 0.25, 1.45, { ore: 1, coal: 1 });
      add(sC + tC, LH, "Аргиллит", "#6b7280", 4, 0.96, 82, 0.04, 2.4);
    } else {
      const f = [j(22), j(47), j(70)], w = [2.2, 4.5, 1.6].map((v) => v / Math.max(sa, 0.3));
      let d = 0; add(0, 4, "Өгөршсөн гранодиорит", "#b8a48a", 7, 0.85, 0.03, 0.4, 2.45); d = 4;
      f.forEach((a, i) => {
        add(d, a, "Гранодиорит (шинэ)", "#d4c8bc", 1.4, 0.99, 0.03, 0.4, 2.68);
        if (i === 1) { add(a, a + w[i] * 0.3, "Хагарлын бүс, бутарсан (катаклазит)", "#57534e", 28, 0.74, 0.5, 0.5, 2.5, { rub: 1, ore: 1 });
          add(a + w[i] * 0.3, a + w[i], "Хагарлын брекчи, кварц-сульфид", "#8b8378", 12, 0.86, 1.05, 0.45, 2.75, { ore: 1 }); }
        else add(a, a + w[i], "Хагарлын бүс, шавар (гоуж)", "#475569", 40, 0.62, 0.06, 0.5, 2.3, { rub: 1 });
        d = a + w[i];
      });
      add(d, LH, "Гранодиорит (шинэ)", "#d4c8bc", 1.4, 0.99, 0.03, 0.4, 2.68);
    }
    return z;
  }
  const zoneAt = (d) => { for (const z of Z) if (d < z.b) return z; return Z[Z.length - 1]; };
  let R = rng(1);
  function genHole() {
    R = rng(hashS("core|" + X.p.hole + "|" + X.p.dip + "|" + X.p.size));
    alpha = alphaT(); Z = zones(R, Math.sin(alpha * D2R));
    // агуулга 0.1 м-ийн нүдээр (судал/штокверкийн нягттай хамааралтай, лог-нормал)
    const NC = LH * 10; GR = new Float32Array(NC); let vd = 0;
    for (let i = 0; i < NC; i++) { const z = zoneAt((i + 0.5) / 10); vd = 0.85 * vd + 0.53 * gss(R); GR[i] = z.g0 * Math.exp(z.sg * (0.6 * vd + 0.8 * gss(R)) - 0.5 * z.sg * z.sg); }
    // явалт: 3 м (бутарсан бүсэд 1.5 м)
    RUNS = []; let d = 0;
    while (d < LH - 1e-6) {
      const z = zoneAt(d + 0.01), len = Math.min(z.rub ? 1.5 : 3, LH - d), b = d + len;
      let rec = 1; for (const q of Z) if (q.a < b && q.b > d) rec = Math.min(rec, q.rec + (1 - q.rec) * 0.3 * (1 - Math.min(1, (Math.min(q.b, b) - Math.max(q.a, d)) / len)));
      rec = clamp(rec + (R() - 0.5) * 0.04, 0.45, 1); if (rec > 0.985) rec = 1;
      RUNS.push({ a: d, b, rec, rcv: len * rec, m: null }); d = b;
    }
    // хугарал: n — байгалийн (хагарал, судал), m — өрөмдлөгийн/механик (шинэ гадаргуу, мөрийн төгсгөл)
    BRK = []; PCS = [];
    RUNS.forEach((rn, ri) => {
      const end = rn.a + rn.rcv, bs = [];
      for (let p = rn.a; ;) { const lam = zoneAt(p).lam; p += -Math.log(1 - R()) / lam; if (p >= end) break; bs.push([p, "n"]); }
      for (let p = rn.a; ;) { p += -Math.log(1 - R()) / 0.9; if (p >= end) break; bs.push([p, "m"]); }
      for (let m = Math.ceil(rn.a + 1e-6); m < end; m++) bs.push([m, "m"]);
      bs.sort((u, v) => u[0] - v[0]);
      const bb = bs.filter((q, i) => !i || q[0] - bs[i - 1][0] > 0.012);
      let p0 = rn.a;
      for (const [p, k] of bb) { PCS.push({ a: p0, b: p, ri }); BRK.push({ p, k, ri }); p0 = p; }
      PCS.push({ a: p0, b: end, ri });
    });
  }
  // явалтын үзүүлэлт: mech=true — механик хугарлыг ч тоолсон (буруу)
  function runStats(ri, mech) {
    const rn = RUNS[ri], len = rn.b - rn.a, br = BRK.filter((q) => q.ri === ri && (mech || q.k === "n")).map((q) => q.p);
    const cuts = [rn.a, ...br, rn.a + rn.rcv]; let rqd = 0, scr = 0; const D = cs().D / 1000;
    for (let i = 1; i < cuts.length; i++) { const l = cuts[i] - cuts[i - 1]; if (l >= 0.1 - 1e-9) rqd += l; if (l >= D) scr += l; }
    const nNat = BRK.filter((q) => q.ri === ri && q.k === "n").length;
    return { tcr: rn.rec * 100, rqd: rqd / len * 100, scr: scr / len * 100, ff: nNat / Math.max(rn.rcv, 0.05) };
  }
  const rqdClass = (v) => v < 25 ? "маш муу" : v < 50 ? "муу" : v < 75 ? "дунд" : v < 90 ? "сайн" : "маш сайн";
  const grAt = (a, b) => { let s = 0, n = 0; for (let i = Math.floor(a * 10); i < Math.ceil(b * 10) && i < GR.length; i++) { s += GR[i]; n++; } return n ? s / n : 0; };

  /* ---- 3D: керний агуулах ---- */
  const TX = [-7.25, -1.35], TZ = [-1.95, 0.75], TL = 10 * S; // хайрцагны зүүн ирмэг (x), арын ирмэг (z), мөрийн урт (дм)
  let trays = null;
  const trayM = X.mat("#2f6f55", { r: 0.65 }), divM = X.mat("#245a45", { r: 0.7 });
  let pitch = 0.47, rows = 4, Wn = 16;
  function buildTrays() {
    kill(trays); trays = new T.Group(); X.g.add(trays);
    const c = cs(); rows = c.rows; pitch = c.D / 1000 * 1.35 * 10 * S; Wn = rows * NTR;
    const r0 = c.D / 2000 * 10 * S, w = rows * pitch;
    for (let ti = 0; ti < NTR; ti++) {
      const x0 = TX[ti % 2], z0 = TZ[ti >> 1];
      const base = X.box(TL + 0.3, 0.04, w + 0.12, trayM); base.position.set(x0 + TL / 2, 0, z0 + w / 2); trays.add(base);
      [-1, 1].forEach((s) => { const e = X.box(0.06, r0 * 1.7, w + 0.12, trayM); e.position.set(x0 + TL / 2 + s * (TL / 2 + 0.12), 0, z0 + w / 2); trays.add(e); });
      for (let k = 0; k <= rows; k++) { const dv = X.box(TL + 0.3, r0 * (k === 0 || k === rows ? 1.7 : 1.1), 0.025, divM); dv.position.set(x0 + TL / 2, 0, z0 + k * pitch); trays.add(dv); }
    }
    trays.userData.tag = `Керний хайрцаг (${X.p.size}, ${rows} мөр × 1 м; масштаб 1 м керн = ${(10 * S).toFixed(1)} дм) — гүн мөр бүрт зүүнээс баруун тийш нэмэгдэнэ`;
    shadow(trays);
  }
  const tPos = (p) => { const ti = clamp(Math.floor(p / rows), 0, NTR - 1), q = p - ti * rows, r = clamp(Math.floor(q), 0, rows - 1), f = q - r; return [TX[ti % 2] + f * TL, TZ[ti >> 1] + (r + 0.5) * pitch]; };
  // керний ширхэгүүд (Instanced), хугарлын гадаргуу, явалтын блок, дээжийн тэмдэг
  const NPM = 900, cylG = keepGeo(new T.CylinderGeometry(1, 1, 1, 18, 1)); cylG.rotateZ(Math.PI / 2);
  const halfG = keepGeo(new T.CylinderGeometry(1, 1, 1, 18, 1, false, 0, Math.PI)); halfG.rotateZ(Math.PI / 2); halfG.rotateX(Math.PI / 2);
  const pieceM = own(X, "#ffffff", { r: 0.75 }), pieces = new T.InstancedMesh(cylG, pieceM, NPM); pieces.castShadow = true; pieces.receiveShadow = true; pieces.frustumCulled = false; X.g.add(pieces);
  const discG = keepGeo(new T.CylinderGeometry(1, 1, 1, 16, 1)); discG.rotateZ(Math.PI / 2);
  const discs = new T.InstancedMesh(discG, own(X, "#ffffff", { r: 0.9 }), NPM); discs.frustumCulled = false; X.g.add(discs);
  const NB = 40, blk = new T.InstancedMesh(keepGeo(new T.BoxGeometry(1, 1, 1)), X.mat("#f59e0b", { r: 0.6 }), NB); blk.frustumCulled = false; X.g.add(blk);
  const lostM = own(X, "#ef4444", { op: 0.4 }), lost = new T.InstancedMesh(keepGeo(new T.BoxGeometry(1, 1, 1)), lostM, NB); lost.frustumCulled = false; lost.renderOrder = 2; X.g.add(lost);
  const NSM = 120, smk = new T.InstancedMesh(keepGeo(new T.BoxGeometry(1, 1, 1)), X.mat("#dc2626", { r: 0.5 }), NSM); smk.frustumCulled = false; X.g.add(smk);
  X.tag(pieces, "Керний ширхэгүүд: харласан/исэлдсэн гадаргуутай хугарал — байгалийн; цайвар, шинэ, барзгар хугарал — өрөмдлөг/хайрцаглалтаас үүссэн механик хугарал (RQD-д тоолохгүй)");
  X.tag(lost, "Алдагдсан керн (TCR < 100 %) — явалтын төгсгөлд тэмдэглэнэ");
  X.tag(blk, "Явалтын блок (өрөмчин бичсэн гүн, м)");
  const CMECH = X.col("#f5f5f4"), CNAT = X.col("#7c2d12"), CMHI = X.col("#f97316"), CGRN = X.col("#22c55e");
  let pcCol = [], dlbl = [], llbl = [];
  for (let i = 0; i < 12; i++) dlbl.push(X.label("", [0, 0, 0], {}));
  for (let i = 0; i < 6; i++) llbl.push(X.label("", [0, 0, 0], { cls: "big" }));
  // хэрэгслүүд: туузан метр, гониометр, томруулагч, HCl
  const tape = new T.Group(); X.g.add(tape);
  const tcase = X.rbox(0.42, 0.42, 0.18, 0.06, "#facc15", { r: 0.5 }); tcase.position.set(0, 0, 0); tape.add(tcase);
  const tband = X.box(1, 0.006, 0.06, "#fde047", { r: 0.5 }); tband.position.set(0, 0.06, 0); tape.add(tband);
  tape.visible = false; X.tag(tape, "Туузан метр — кернийн төв шугамаар хэмжинэ");
  const gon = new T.Group(); X.g.add(gon);
  const arc = new T.Mesh(new T.TorusGeometry(0.42, 0.018, 6, 40, Math.PI), X.mat("#e2e8f0", { m: 0.6, r: 0.3 })); gon.add(arc);
  const needle = X.box(0.9, 0.02, 0.02, "#dc2626"); needle.geometry.translate(0, -0.01, 0); gon.add(needle);
  gon.visible = false; X.tag(gon, "Гониометр — судал/давхаргын кернийн тэнхлэгтэй үүсгэх α өнцгийг хэмжинэ");
  const lens = X.cyl(0.14, 0.14, 0.03, X.glass ? X.glass() : "#bfdbfe"); X.add(lens, -7.7, 0.02, 2.95); X.tag(lens, "Гар томруулагч ×10");
  const hcl = X.add(X.bottle({ color: "#fef3c7", label: "HCl 10%", h: 0.55, r: 0.14 }), -7.65, 0, 2.4); X.tag(hcl, "HCl 10 % — карбонат шалгах (хөөсрөх)");
  const magn = X.box(0.25, 0.1, 0.12, "#dc2626", { m: 0.5 }); X.add(magn, -7.2, 0, 2.95); X.tag(magn, "Соронз (магнетит, пирротин)");
  // керн хөрөө
  const SWX = 5.75, SWZ = -1.4, saw = new T.Group(); X.add(saw, SWX, 0, SWZ);
  saw.add(X.rbox(2.0, 0.9, 1.3, 0.06, "#334155", { r: 0.5 }));
  const sawTab = X.box(2.0, 0.06, 0.8, "#94a3b8", { m: 0.7, r: 0.3 }); sawTab.position.set(0, 0.9, 0.05); saw.add(sawTab);
  const blade = X.cyl(0.55, 0.55, 0.02, "#cbd5e1", { m: 0.9, r: 0.2, seg: 40 }); blade.rotation.x = Math.PI / 2; blade.position.set(0, 1.25, 0.05); saw.add(blade);
  const bladeHub = X.cyl(0.12, 0.12, 0.08, "#475569", { m: 0.7 }); bladeHub.rotation.x = Math.PI / 2; bladeHub.position.set(0, 1.25, 0.01); saw.add(bladeHub);
  const sawGuard = X.box(1.3, 0.6, 0.5, own(X, "#fbbf24", { op: 0.45 })); sawGuard.position.set(0, 1.2, 0.05); sawGuard.renderOrder = 2; saw.add(sawGuard);
  const billet = new T.Mesh(cylG, pieceM.clone()); billet.scale.set(0.45, 0.18, 0.18); billet.position.set(-0.8, 1.12, 0.05); saw.add(billet);
  const NSP = 60, spray = new T.InstancedMesh(keepGeo(new T.SphereGeometry(1, 6, 4)), basic(X, { c: "#93c5fd", op: 0.6 }), NSP); spray.frustumCulled = false; saw.add(spray);
  const SP = Array.from({ length: NSP }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0 }));
  X.tag(saw, "Алмазан хөрөө (усан хөргөлттэй) — кернийг чиглэлийн шугамын дагуу тэнцүү хагаслана; хамгаалалтын таг, нүдний шил");
  // гидростатик жин + усны хувин
  const bal = balance(X, { w: 1.3, d: 1.3 }); X.add(bal.g, 5.3, 0, 1.25); X.tag(bal.g, "Гидростатик жин: m_агаар, m_ус → ρ = m_агаар/(m_агаар − m_ус)");
  const buck = X.cyl(0.42, 0.36, 0.7, "#60a5fa", { r: 0.4, open: true, side: 2 }); X.add(buck, 6.75, 0, 1.25); const water = X.cyl(0.39, 0.35, 0.55, own(X, "#38bdf8", { op: 0.5 })); X.add(water, 6.75, 0.02, 1.25); water.renderOrder = 2;
  X.tag(buck, "Усны хувин (нүх сүвтэй дээжийг лаваар бүрнэ)");
  const hook = X.box(0.02, 0.8, 0.02, "#94a3b8"); X.add(hook, 6.75, 0.9, 1.25);
  const dbil = new T.Mesh(cylG, pieceM.clone()); dbil.scale.set(0.3, 0.16, 0.16); X.add(dbil, 6.75, 0.55, 1.25); dbil.visible = false;
  // дээжийн уут
  const bags = []; for (let i = 0; i < 4; i++) { const b = bagMesh(X, { c: "#e8dcc2", tag: "C-" + (101 + i), h: 0.55, r: 0.2 }); X.add(b, 7.35, 0, -0.4 + i * 0.6, -0.5); b.visible = false; bags.push(b); }
  // жижиг өрмийн машин ба цооногийн ул мөр (арын хэсэгт)
  const rigG = new T.Group(); X.add(rigG, 7.0, 0, -2.75);
  const slab = X.box(1.6, 0.9, 1.0, own(X, "#a8a29e", { op: 0.35 })); slab.renderOrder = 2; rigG.add(slab);
  const truck = X.rbox(0.9, 0.22, 0.45, 0.04, "#1d4ed8", { r: 0.5 }); truck.position.set(0.25, 0.9, 0.0); rigG.add(truck);
  const mastP = new T.Group(); mastP.position.set(-0.1, 1.12, 0); rigG.add(mastP);
  const mast = X.box(0.08, 1.6, 0.08, "#f59e0b", { m: 0.4 }); mastP.add(mast);
  const trace = rod(X, 0.022, "#dc2626"); rigG.add(trace);
  X.tag(rigG, "Өрмийн машин ба цооногийн ул мөр (уналт β, уналтын эсрэг өрөмдсөн; масштабгүй)");
  // самбар — гүнийн бүдүүвч (strip log)
  const bd = board(X, 7.0, 2.2, { px: 1400, y: 0.9 }); X.add(bd.g, -1.25, 0, -2.95);
  X.tag(bd.g, "Самбар: литологи, TCR/RQD, агуулга, хүдрийн огтлолын бүдүүвч (strip log)");

  /* ---- төлөв ---- */
  let st = "idle", job = null, measured = false, logged = false, alphaM = null, marked = false, sawn = false, assayed = false, comp = null, mechTrap = false, SMP = [], w0 = 0;
  const runInWin = (rn) => rn.b > w0 && rn.a < w0 + Wn;
  function placeTrace() {
    const b = +X.p.dip * D2R, L = 1.1; seg(trace, -0.1, 0.9, 0, -0.1 - Math.cos(b) * L * 0.6, 0.9 - Math.sin(b) * L * 0.8, 0); mastP.rotation.z = (90 - +X.p.dip) * D2R;
  }
  function render() {
    const r0 = cs().D / 2000 * 10 * S; let n = 0, nd = 0, nb = 0, nl = 0, ns = 0;
    pieces.geometry = sawn ? halfG : cylG;
    for (let pi = 0; pi < PCS.length; pi++) {
      const pc = PCS[pi]; if (pc.b <= w0 || pc.a >= w0 + Wn || n >= NPM) continue;
      const a = Math.max(pc.a, w0) - w0, b = Math.min(pc.b, w0 + Wn) - w0;
      // мөрийн хилээр таслах
      for (let q = a; q < b - 1e-6 && n < NPM;) { const rowEnd = Math.min(b, Math.floor(q + 1e-9) + 1), [x, z] = tPos(q), l = (rowEnd - q) * TL, zz = zoneAt(pc.a + 0.001), rub = zz.rub && (pc.b - pc.a) < 0.05;
        const sc = rub ? 0.78 : 1; _p.set(x + l / 2, r0 * sc + 0.04, z); _q.identity(); if (rub) _q.setFromAxisAngle(UP, (pc.a * 977) % 1.5); _s.set(Math.max(0.004, l - 0.012), r0 * sc, r0 * sc); _m4.compose(_p, _q, _s);
        pieces.setMatrixAt(n, _m4); pieces.setColorAt(n, pcCol[pi] || CMECH); n++; q = rowEnd; }
    }
    for (let i = n; i < NPM; i++) { _m4.makeScale(0, 0, 0); pieces.setMatrixAt(i, _m4); }
    pieces.instanceMatrix.needsUpdate = true; if (pieces.instanceColor) pieces.instanceColor.needsUpdate = true;
    for (const q of BRK) { if (q.p <= w0 || q.p >= w0 + Wn || nd >= NPM) continue; const [x, z] = tPos(q.p - w0); _p.set(x, r0 + 0.04, z); _q.identity(); _s.set(0.012, r0 * 1.01, r0 * 1.01); _m4.compose(_p, _q, _s); discs.setMatrixAt(nd, _m4); discs.setColorAt(nd, q.k === "n" ? CNAT : measured ? CMHI : CMECH); nd++; }
    for (let i = nd; i < NPM; i++) { _m4.makeScale(0, 0, 0); discs.setMatrixAt(i, _m4); }
    discs.instanceMatrix.needsUpdate = true; if (discs.instanceColor) discs.instanceColor.needsUpdate = true;
    let li = 0;
    RUNS.forEach((rn) => {
      if (!runInWin(rn)) return;
      if (rn.rec < 0.999 && nl < NB) { const a = Math.max(rn.a + rn.rcv, w0) - w0, b = Math.min(rn.b, w0 + Wn) - w0; if (b > a) { const [x, z] = tPos(a), l = Math.min(b - a, Math.floor(a + 1e-9) + 1 - a) * TL; _p.set(x + l / 2, r0, z); _q.identity(); _s.set(Math.max(0.01, l - 0.02), r0 * 1.6, r0 * 1.6); _m4.compose(_p, _q, _s); lost.setMatrixAt(nl++, _m4); } }
      if (rn.b > w0 && rn.b <= w0 + Wn && nb < NB) { const [x, z] = tPos(Math.min(rn.b - w0, Wn - 0.001)); _p.set(x, r0 * 1.2, z); _q.identity(); _s.set(0.06, r0 * 2.4, pitch * 0.85); _m4.compose(_p, _q, _s); blk.setMatrixAt(nb++, _m4);
        if (li < dlbl.length) { dlbl[li].set(nf(rn.b, 1)); dlbl[li].pos = [x, r0 * 2.6 + 0.05, z]; dlbl[li].show(true); li++; } }
    });
    for (let i = li; i < dlbl.length; i++) dlbl[i].show(false);
    for (let i = nl; i < NB; i++) { _m4.makeScale(0, 0, 0); lost.setMatrixAt(i, _m4); } for (let i = nb; i < NB; i++) { _m4.makeScale(0, 0, 0); blk.setMatrixAt(i, _m4); }
    lost.instanceMatrix.needsUpdate = blk.instanceMatrix.needsUpdate = true;
    if (marked) for (const s of SMP) { if (s.a < w0 || s.a >= w0 + Wn || ns >= NSM) continue; const [x, z] = tPos(s.a - w0); _p.set(x, r0 * 2 + 0.05, z); _q.identity(); _s.set(0.025, 0.03, pitch * 0.9); _m4.compose(_p, _q, _s); smk.setMatrixAt(ns++, _m4); }
    for (let i = ns; i < NSM; i++) { _m4.makeScale(0, 0, 0); smk.setMatrixAt(i, _m4); } smk.instanceMatrix.needsUpdate = true;
    let k = 0;
    if (logged) for (const z of Z) { if (k >= llbl.length) break; const a = Math.max(z.a, w0), b = Math.min(z.b, w0 + Wn); if (b - a < 0.4) continue; const [x, zz] = tPos((a + b) / 2 - w0); llbl[k].set(z.lith.split(" (")[0].split(",")[0]); llbl[k].pos = [x, 0.35, zz]; llbl[k].show(true); k++; }
    for (let i = k; i < llbl.length; i++) llbl[i].show(false);
  }
  function colorPieces() {
    pcCol = PCS.map((pc) => { const z = zoneAt(pc.a + 0.001), j = ((pc.a * 7919) % 1) * 0.16 - 0.08; return X.col(mix(z.c, j > 0 ? "#ffffff" : "#000000", Math.abs(j))); });
    if (!measured) return;
    // ≥ 10 см байгалийн ширхэг (механик хугарлыг нэгтгэнэ) — ногоон туяа
    RUNS.forEach((rn, ri) => {
      const ps = PCS.map((p, i) => [p, i]).filter(([p]) => p.ri === ri), nat = new Set(BRK.filter((q) => q.ri === ri && (mechTrap || q.k === "n")).map((q) => q.p.toFixed(5)));
      let grp = [];
      const flush = () => { if (!grp.length) return; const L = grp.reduce((s, [p]) => s + p.b - p.a, 0); if (L >= 0.1) for (const [p, i] of grp) pcCol[i] = X.col(mix(zoneAt(p.a + 0.001).c, "#22c55e", 0.32)); grp = []; };
      ps.forEach(([p, i]) => { grp.push([p, i]); if (nat.has(p.b.toFixed(5))) flush(); }); flush();
    });
  }
  // дээжийн интервал (контактыг хүндэтгэнэ)
  function markSamples() {
    const sl = +X.p.sl; SMP = [];
    for (const z of Z) { const L = z.b - z.a; let n = Math.max(1, Math.round(L / sl)); const st2 = L / n; for (let i = 0; i < n; i++) SMP.push({ a: z.a + i * st2, b: z.a + (i + 1) * st2, z }); }
    SMP.forEach((s, i) => { s.id = "C-" + (1001 + i); });
  }
  function assay() {
    const r = rng(hashS("assay|" + X.p.hole + "|" + X.p.sl + "|" + X.p.dip)), h = ht();
    for (const s of SMP) {
      // зөвхөн олдсон кернийг шинжилнэ; хүдэрт гарц < 90 % — нунтаг/сульфид алдагдал (хазайлт)
      let rs = 0; for (const rn of RUNS) { const o = Math.min(s.b, rn.b) - Math.max(s.a, rn.a); if (o > 0) rs += o * rn.rec; }
      const recS = rs / (s.b - s.a), gt = grAt(s.a, s.b), wash = s.z.ore && recS < 0.9 && h.dir > 0 ? 0.78 + 0.2 * recS / 0.9 : 1;
      const rsd = h.el === "Au" ? 0.12 : h.dir < 0 ? 0.02 : 0.05;
      s.rec = recS; s.gt = gt; s.g = Math.max(h.dir < 0 ? 3 : 0.005, gt * wash * Math.exp(rsd * gss(r) - rsd * rsd / 2)); s.flag = s.z.ore && recS < 0.9;
      const ma = 350 + r() * 250, rho = s.z.rho * (1 + 0.012 * gss(r)); s.ma = ma; s.mw = ma - ma / rho; s.rho = ma / (ma - s.mw);
    }
  }
  const sinA = () => Math.sin((alphaM ?? alpha) * D2R);
  function compose(i, j) { let gl = 0, l = 0; const w = X.p.wt === "rho"; for (let k = i; k <= j; k++) { const s = SMP[k], ll = (s.b - s.a) * (w ? s.rho : 1); gl += s.g * ll; l += ll; } return { a: SMP[i].a, b: SMP[j].b, g: gl / l, L: SMP[j].b - SMP[i].a }; }
  function doComposite() {
    const mw = +X.p.mw, mx = +X.p.mxw, out = [], sa = sinA(); let i = 0;
    while (i < SMP.length) {
      if (!isOre(SMP[i].g)) { i++; continue; }
      let j = i;
      for (;;) { let m = j + 1, w = 0; while (m < SMP.length && !isOre(SMP[m].g)) { w += (SMP[m].b - SMP[m].a) * sa; m++; } if (m >= SMP.length || w > mx + 1e-9) break; if (!isOre(compose(i, m).g)) break; j = m; }
      let a = i, b = j, dil = false;
      while ((SMP[b].b - SMP[a].a) * sa < mw - 1e-9 && (a > 0 || b < SMP.length - 1)) { dil = true; const ga = a > 0 ? SMP[a - 1].g : -1e9, gb = b < SMP.length - 1 ? SMP[b + 1].g : -1e9; const okA = a > 0, okB = b < SMP.length - 1, prefA = okA && (!okB || (ht().dir > 0 ? ga >= gb : ga <= gb)); if (prefA) a--; else b++; }
      const c = compose(a, b);
      if (isOre(c.g) && (SMP[b].b - SMP[a].a) * sa >= mw - 1e-9) out.push(Object.assign(c, { t: c.L * sa, dil, flag: SMP.slice(a, b + 1).some((s) => s.flag) }));
      i = j + 1;
    }
    comp = out; return out;
  }
  const score = (c) => ht().dir > 0 ? c.g * c.t : c.t, best = () => comp && comp.length ? comp.slice().sort((p, q) => score(q) - score(p))[0] : null;
  const icTxt = (c) => `${nf(c.L, 1)} м @ ${nf(c.g, ht().d)} ${ht().u} (${nf(c.a, 1)}–${nf(c.b, 1)} м; жинхэнэ ${nf(c.t, 1)} м)`;
  function chartStrip() {
    X.chartCfg({ x: "Цооногийн гүн, м", y: "TCR, RQD, % · агуулга (масштаб)", type: "line", xr: [0, LH], yr: [0, 105], lines: [{ y: 75, n: "RQD 75 %", c: "#94a3b8" }], series: [{ n: "TCR", c: "#2563eb" }, { n: "RQD", c: "#16a34a" }, { n: "Агуулга", c: "#e11d48" }] });
    plotStrip();
  }
  function plotStrip() {
    if (!measured && !assayed) { X.plotClear(); return; }
    const t = [], q = [], g = [];
    if (measured) RUNS.forEach((rn) => { if (!rn.m) return; t.push([rn.a, rn.m.tcr], [rn.b, rn.m.tcr]); q.push([rn.a, rn.m.rqd], [rn.b, rn.m.rqd]); });
    if (assayed) { const gm = Math.max(...SMP.map((s) => ht().dir > 0 ? s.g : 100 - s.g), 1e-6); SMP.forEach((s) => { const v = (ht().dir > 0 ? s.g : 100 - s.g) / gm * 100; g.push([s.a, v], [s.b, v]); }); }
    X.plotSet(0, t); X.plotSet(1, q); X.plotSet(2, g);
  }
  function chartComp() {
    const h = ht(); X.chartCfg({ x: "Цооногийн гүн, м", y: `${h.el}, ${h.u}`, type: "line", xr: [0, LH], yr: null, lines: [{ y: cutv(), n: `Захын агуулга ${cutv()} ${h.u}`, c: "#f59e0b" }], series: [{ n: "Дээж", c: "#64748b" }, { n: "Композит (огтлол)", c: "#e11d48" }] });
    const s = []; SMP.forEach((q) => s.push([q.a, q.g], [q.b, q.g])); X.plotSet(0, s);
    const c = [], b0 = cutv(); (comp || []).forEach((q) => c.push([q.a, b0], [q.a, q.g], [q.b, q.g], [q.b, b0])); X.plotSet(1, c);
  }
  function drawBoard() {
    const key = [X.p.hole, X.p.dip, X.p.size, measured, mechTrap, logged, alphaM, marked, assayed, comp ? comp.length : -1, X.p.cut, X.p.mw, X.p.mxw, X.p.wt, w0].join("|");
    redraw(bd.scr, key, (c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const h = ht();
      txt(c, `Цооног DH-${X.p.hole.toUpperCase()}-07 · ${h.n} · ${X.p.size} · β = ${+X.p.dip}° · 0–${LH} м`, 18, 24, { f: F(24, 800) });
      const x0 = 70, x1 = W - 20, y0 = 52, sx = (d) => x0 + d / LH * (x1 - x0);
      const lanes = [["Литологи", 40], ["TCR/RQD", 105], [h.el, 105], ["Огтлол", 32]]; let y = y0;
      lanes.forEach(([n, hh], li) => {
        c.save(); c.translate(26, y + hh / 2); c.rotate(-Math.PI / 2); txt(c, n, 0, 0, { f: F(13, 800), c: "#334155", a: "center" }); c.restore();
        c.strokeStyle = "#cbd5e1"; c.strokeRect(x0, y, x1 - x0, hh);
        if (li === 0) Z.forEach((z) => { c.fillStyle = logged ? z.c : "#e5e7eb"; c.fillRect(sx(z.a), y + 1, sx(z.b) - sx(z.a), hh - 2); if (logged && sx(z.b) - sx(z.a) > 70) txt(c, z.lith.split(" (")[0].split(",")[0], (sx(z.a) + sx(z.b)) / 2, y + hh / 2, { f: F(13, 700), a: "center", c: "#0f172a", halo: "#ffffff" }); });
        if (li === 1 && measured) { const Y = (v) => y + hh - v / 100 * (hh - 6) - 3;
          RUNS.forEach((rn) => { if (!rn.m) return; c.fillStyle = "rgba(37,99,235,.25)"; c.fillRect(sx(rn.a), Y(rn.m.tcr), sx(rn.b) - sx(rn.a) - 1, y + hh - 3 - Y(rn.m.tcr)); c.fillStyle = rn.m.rqd < 25 ? "#dc2626" : rn.m.rqd < 50 ? "#f97316" : rn.m.rqd < 75 ? "#eab308" : "#16a34a"; c.fillRect(sx(rn.a) + 2, Y(rn.m.rqd), sx(rn.b) - sx(rn.a) - 5, y + hh - 3 - Y(rn.m.rqd)); });
          [25, 50, 75].forEach((v) => { c.strokeStyle = "#94a3b8"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x0, Y(v)); c.lineTo(x1, Y(v)); c.stroke(); c.setLineDash([]); txt(c, v + "", x0 - 4, Y(v), { f: F(12, 600), a: "right", c: "#64748b" }); }); }
        if (li === 2 && assayed) { const gm = Math.max(...SMP.map((s) => s.g)) * 1.05, Y = (v) => y + hh - v / gm * (hh - 6) - 3;
          SMP.forEach((s) => { c.fillStyle = isOre(s.g) ? "#e11d48" : "#94a3b8"; c.fillRect(sx(s.a), Y(s.g), Math.max(1, sx(s.b) - sx(s.a) - 1), y + hh - 3 - Y(s.g)); if (s.flag) { c.fillStyle = "#f59e0b"; c.fillRect(sx(s.a), y + 2, Math.max(2, sx(s.b) - sx(s.a)), 5); } });
          c.strokeStyle = "#f59e0b"; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(x0, Y(cutv())); c.lineTo(x1, Y(cutv())); c.stroke(); c.setLineDash([]); txt(c, `c = ${cutv()}`, x1 - 4, Y(cutv()) - 9, { f: F(12, 700), a: "right", c: "#b45309" }); }
        if (li === 3 && comp) comp.forEach((q) => { c.fillStyle = q.dil ? "#fb7185" : "#be123c"; c.fillRect(sx(q.a), y + 4, sx(q.b) - sx(q.a), hh - 8); if (sx(q.b) - sx(q.a) > 120) txt(c, `${nf(q.L, 1)} м @ ${nf(q.g, h.d)}`, (sx(q.a) + sx(q.b)) / 2, y + hh / 2, { f: F(14, 800), a: "center", c: "#ffffff" }); });
        y += hh + 8;
      });
      ticks(0, LH, 9).forEach((d) => txt(c, d + " м", sx(d), y + 4, { f: F(13, 600), a: "center", b: "top", c: "#475569" }));
      c.fillStyle = "rgba(14,165,233,.15)"; c.fillRect(sx(w0), y0, sx(Math.min(LH, w0 + Wn)) - sx(w0), y - y0 - 8);
      txt(c, `α = ${alphaM != null ? nf(alphaM, 0) + "°" : "—"} · sin α = ${alphaM != null ? nf(Math.sin(alphaM * D2R), 2) : "—"}${mechTrap ? "  ⚠ механик хугарлыг тоолсон" : ""}`, x0, H - 14, { f: F(15, 700), c: mechTrap ? "#b91c1c" : "#334155" });
    });
  }
  function refresh() { colorPieces(); render(); drawBoard(); }
  function setWin(v) { w0 = clamp(+v || 0, 0, LH - 1); render(); drawBoard(); }

  /* ---- үйлдлүүд ---- */
  function doMeasure() {
    if (sawn) { X.note("Керн аль хэдийн хөрөөдөгдсөн — RQD, хугарлын давтамжийг хэмжих боломжгүй (геотехникийн бичлэг алдагдлаа). Дараагийн цооногт хөрөөдөхөөс өмнө хэмжинэ!", true); return; }
    mechTrap = !X.p.mech; RUNS.forEach((rn, i) => { rn.m = runStats(i, mechTrap); });
    measured = true; refresh(); chartStrip(); X.step(0); X.step(1);
    const ws = winStats(); X.note(`Цонхны (${nf(w0, 0)}–${nf(w0 + Wn, 0)} м) TCR ${nf(ws.tcr, 0)} %, RQD ${nf(ws.rqd, 0)} % — ${rqdClass(ws.rqd)}${mechTrap ? " ⚠ механик (шинэ) хугарлыг тоолсон тул RQD бууруулж гарлаа" : ""}`, mechTrap);
  }
  function winStats() {
    let L = 0, rc = 0, rq = 0, sc = 0, nN = 0;
    RUNS.forEach((rn, i) => { if (!runInWin(rn)) return; const m = rn.m || runStats(i, mechTrap), l = rn.b - rn.a; L += l; rc += m.tcr * l; rq += m.rqd * l; sc += m.scr * l; nN += m.ff * rn.rcv; });
    return L ? { tcr: rc / L, rqd: rq / L, scr: sc / L, ff: nN / L } : { tcr: NaN, rqd: NaN, scr: NaN, ff: NaN };
  }
  function doAlpha() {
    const r = rng(hashS("alpha|" + X.p.hole + "|" + X.p.dip)); alphaM = clamp(alpha + 2 * gss(r), 3, 90); refresh(); X.step(3);
    X.note(`${ht().sn} α = ${nf(alphaM, 0)}° → жинхэнэ зузаан t = L·sin α = ${nf(Math.sin(alphaM * D2R), 2)}·L`);
  }
  function startSaw() { if (!marked) { X.note("Эхлээд дээжийн интервалыг тэмдэглэнэ", true); return; } if (sawn) { X.note("Керн аль хэдийн хагаслагдсан"); return; } if (!measured) X.note("⚠ RQD хэмжилгүй хөрөөдөж байна — геотехникийн бичлэг үүрд алдагдана!", true); st = "anim"; job = { k: "saw", t: 0, dur: 3.2 }; }
  function startAssay() { if (!sawn) { X.note("Эхлээд кернийг хагаслаж дээжийг уутлана", true); return; } st = "anim"; job = { k: "assay", t: 0, dur: 2.6 }; }

  const I = {
    title: "Өрөмдлөгийн дээжийн судалгаа: керний гарц, RQD, литологийн бичиглэл, дээжлэлт, композит агуулга",
    goal: "Керний хайрцаг дахь явалт бүрийн <b>керний гарц (TCR), RQD</b>-г хэмжиж, литологи, хувирал, хүдэржилтийг бичиглэн, судлын кернтэй үүсгэх өнцгөөс <b>жинхэнэ зузаан</b>-ыг бодох; контактыг харгалзан дээжийн интервал тогтоож кернийг хагаслан дээжлэх; шинжилгээний үр дүнгээр <b>уртаар жигнэсэн композит</b>, захын агуулгаар хүдрийн огтлол ялгах; керний эзлэхүүн жинг тодорхойлох.",
    kit: ["Керний хайрцгууд (HQ 63.5 мм, NQ 47.6 мм), явалтын блок", "Туузан метр, гониометр (керний өнцөг), гар томруулагч, зураас татагч, соронз, HCl 10 %", "Керн хөрөө (алмазан)", "Дээжийн уут, шошго", "Гидростатик жин", "Бичиглэлийн маягт/таблет, гэрэл зургийн тавиур"],
    theory: "<p><b>Керний гарц</b> TCR = Σ(керний урт) / явалтын урт · 100 %; <b>SCR</b> — бүтэн диаметртэй (цул) кернийн хувь. <b>RQD</b> = Σ(≥ 10 см хэсгүүд, төв шугамаар, <b>зөвхөн байгалийн хугарлаар</b>) / явалтын урт · 100 % (Deere): &lt; 25 маш муу, 25–50 муу, 50–75 дунд, 75–90 сайн, 90–100 маш сайн. Өрөмдлөг, хайрцаглалтаас үүссэн шинэ (цайвар, барзгар) хугарлыг нэгтгэж хэмжинэ.</p>" +
      "<p><b>Хугарлын давтамж</b> FF = N/м (λ); Прист–Хадсон: RQD ≈ 100·e<sup>−0.1λ</sup>·(0.1λ + 1). RQD, TCR-ийг керн хөрөөдөхөөс <b>өмнө</b> хэмжинэ — хагалсны дараа геотехникийн бичлэг алдагдана (RMR-ийн оролт).</p>" +
      "<p><b>Жинхэнэ зузаан</b> t = L·sin α (α — кернийн тэнхлэг ба судал/давхаргын хавтгайн өнцөг); α-г хэмжээгүй бол цооногийн уналт β ба бүтцийн уналт δ-аас: sin α = |sin(β + δ)| (уналтын эсрэг өрөмдсөн үед). Чиглүүлсэн кернд α/β өнцгөөр бүтцийн байршлыг сэргээнэ.</p>" +
      "<p><b>Дээжлэлт:</b> 0.5–2 м, литологи/хүдрийн контактаар тасална, кернийг чиглэлийн шугамаар хагаслана. <b>Композит:</b> g = Σg<sub>i</sub>·l<sub>i</sub> / Σl<sub>i</sub> (нягтаар: Σg<sub>i</sub>·l<sub>i</sub>·ρ<sub>i</sub> / Σl<sub>i</sub>·ρ<sub>i</sub>). Огтлолын дүрэм: захын агуулга c, хамгийн бага олборлох өргөн (жишээ 2 м), дотоод хаягдлын дээд хэмжээ (жишээ 2 м) — нимгэн огтлолыг өргөн хүртэл сийрэгжүүлнэ. Металлын хуримтлал = g × t (%·м; г/т·м).</p>" +
      "<p><b>Эзлэхүүн жин</b> (Архимед): ρ = m<sub>агаар</sub> / (m<sub>агаар</sub> − m<sub>ус</sub>), нүх сүвтэйг лаваар бүрнэ. Хүдэрт гарц &lt; 85–90 % бол нунтаг, сульфид, алт угаагдаж дээж төлөөлөх чадваргүй (QA тэмдэг).</p>",
    safety: "Керн хөрөөний хамгаалалтын таг, усан хөргөлт, нүдний шил; хайрцаг 20–30 кг — хоёулаа өргөх; HCl; керний агуулахын тавиурын тогтвортой байдал.",
    steps: ["Явалтын блокоор гүнийг шалгаж кернийг эвлүүлэн метрийн тэмдэг тавина", "Явалт бүрийн керний урт, ≥ 10 см хэсгүүдийг хэмжиж TCR, RQD-г тооцоолно", "Литологи, хувирал, хүдрийн эрдсийг бичиглэнэ", "Судлын өнцгийг хэмжиж жинхэнэ зузааныг бодно", "Дээжийн интервалыг тэмдэглэж хагаслан дээжилнэ", "Шинжилгээний дүнгээр композит, хүдрийн огтлолыг тооцоолно"],
    params: [
      { k: "hole", n: "Цооног", opts: Object.entries(HT).map(([k, v]) => [k, v.n]), v: "por" },
      { k: "size", n: "Керний диаметр", opts: [["PQ", "PQ (85 мм)"], ["HQ", "HQ (63.5 мм)"], ["NQ", "NQ (47.6 мм)"]], v: "HQ" },
      { k: "win", n: "Гүний цонх (хайрцгийн эхлэл)", u: "м", min: 0, max: 80, step: 1, v: 0 },
      { k: "sl", n: "Дээжийн урт", u: "м", min: 0.5, max: 3, step: 0.25, v: 1 },
      { k: "cut", n: "Захын агуулга", opts: [["0", "0.2 % Cu · 0.5 г/т Au · ≤ 45 % үнс"], ["1", "0.3 % Cu · 1 г/т Au · ≤ 35 % үнс"], ["2", "0.5 % Cu · 2 г/т Au · ≤ 25 % үнс"]], v: "1" },
      { k: "mw", n: "Хамгийн бага өргөн (жинхэнэ)", u: "м", min: 1, max: 5, step: 0.5, v: 2 },
      { k: "mxw", n: "Дотоод хаягдлын дээд хэмжээ", u: "м", min: 0, max: 5, step: 0.5, v: 2 },
      { k: "dip", n: "Цооногийн уналт β", u: "°", min: 45, max: 90, step: 1, v: 60 },
      { k: "wt", n: "Композитын жин", opts: [["len", "Уртаар (Σg·l / Σl)"], ["rho", "Урт × нягтаар"]], v: "len" },
      { k: "mech", n: "Механик хугарлыг RQD-д тоолохгүй", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Явалт хэмжих (TCR, RQD)", icon: "play", pri: true }, { k: "log", n: "Интервал бичиглэх", icon: "search" }, { k: "alpha", n: "α өнцөг хэмжих", icon: "eye" }, { k: "mark", n: "Дээж тэмдэглэх", icon: "plus" }, { k: "saw", n: "Керн хөрөөдөх", icon: "flask" }, { k: "assay", n: "Шинжилгээний дүн авах", icon: "flask" }, { k: "comp", n: "Композит", icon: "search" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Цооногийн гүн, м", y: "TCR, RQD, % · агуулга (масштаб)", type: "line", xr: [0, LH], yr: [0, 105], series: [{ n: "TCR", c: "#2563eb" }, { n: "RQD", c: "#16a34a" }, { n: "Агуулга", c: "#e11d48" }] },
    cols: ["Гүнээс", "Гүн хүртэл", "Керн, м", "TCR, %", "RQD, %", "Литологи", "Агуулга", "Нягт"],
    view: { pos: [-0.2, 12.4, 12.6], target: [-0.4, 0, -0.2] },
    reset() {
      st = "idle"; job = null; measured = logged = marked = sawn = assayed = false; alphaM = null; comp = null; mechTrap = false; SMP = [];
      buildTrays(); genHole(); w0 = clamp(+X.p.win, 0, LH - 1); placeTrace(); bags.forEach((b) => (b.visible = false)); tape.visible = gon.visible = dbil.visible = false;
      bal.set(["0.00 г"]); refresh(); chartStrip(); X.result(null);
    },
    onParam(k) {
      if (k === "hole" || k === "size" || k === "dip") { I.reset(); return; }
      if (k === "win") { setWin(X.p.win); return; }
      if (k === "mech") { if (measured && !sawn) { doMeasure(); } return; }
      if (k === "sl") { if (sawn) { X.note("Керн хөрөөдөгдсөн — дээжийн интервалыг өөрчлөх боломжгүй (шинэ цооногт хэрэглэнэ)", true); return; } if (marked) { markSamples(); render(); drawBoard(); } return; }
      if (k === "cut" || k === "mw" || k === "mxw" || k === "wt") { if (comp) { doComposite(); chartComp(); } drawBoard(); }
    },
    onAction(k) {
      if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
      if (k === "meas") { if (sawn) { doMeasure(); return; } st = "anim"; job = { k: "meas", t: 0, dur: 2.4 }; tape.visible = true; }
      else if (k === "log") { logged = true; refresh(); X.step(2); X.note(`${Z.length} интервал бичиглэв: ${Z.filter((z) => z.ore).length} нь хүдэржсэн/хувирсан`); }
      else if (k === "alpha") { st = "anim"; job = { k: "alpha", t: 0, dur: 1.6 }; gon.visible = true; }
      else if (k === "mark") { if (sawn) { X.note("Аль хэдийн хөрөөдсөн", true); return; } markSamples(); marked = true; render(); drawBoard(); X.note(`${SMP.length} дээж (≈ ${X.p.sl} м, контактаар тасалсан)`); }
      else if (k === "saw") startSaw();
      else if (k === "assay") startAssay();
      else if (k === "comp") { if (!assayed) { X.note("Эхлээд шинжилгээний дүн авна", true); return; } if (alphaM == null) X.note("⚠ α хэмжээгүй — жинхэнэ зузааныг тооцоолсон α-аар (β, δ) бодлоо", true); doComposite(); chartComp(); drawBoard(); X.step(5); const b = best(); X.note(comp.length ? `${comp.length} огтлол; шилдэг: ${icTxt(b)}` : "Захын агуулгаас дээш огтлол алга", !comp.length); }
      else if (k === "rec") {
        if (!measured && !assayed) { X.note("Бүртгэх хэмжилт алга", true); return; }
        X.clearRows();
        RUNS.forEach((rn) => { const sm = SMP.filter((s) => s.b > rn.a + 1e-6 && s.a < rn.b - 1e-6); let g = NaN, rho = NaN;
          if (assayed && sm.length) { let gl = 0, l = 0, rl = 0; sm.forEach((s) => { const o = Math.min(s.b, rn.b) - Math.max(s.a, rn.a); gl += s.g * o; rl += s.rho * o; l += o; }); g = gl / l; rho = rl / l; }
          X.row([+rn.a.toFixed(2), +rn.b.toFixed(2), +rn.rcv.toFixed(2), rn.m ? +rn.m.tcr.toFixed(0) : "—", rn.m ? +rn.m.rqd.toFixed(0) : "—", logged ? zoneAt((rn.a + rn.b) / 2).lith.split(" (")[0] : "—", Number.isFinite(g) ? +g.toFixed(ht().d + 1) : "—", Number.isFinite(rho) ? +rho.toFixed(2) : "—"]); });
        const h = ht(), b = best(), all = RUNS.filter((r) => r.m), L = all.reduce((s, r) => s + r.b - r.a, 0), rq = L ? all.reduce((s, r) => s + r.m.rqd * (r.b - r.a), 0) / L : NaN, tc = L ? all.reduce((s, r) => s + r.m.tcr * (r.b - r.a), 0) / L : NaN, nfl = SMP.filter((s) => s.flag).length;
        X.result(`<b>${h.n}</b> (${X.p.size}, β = ${+X.p.dip}°): TCR = <b>${nf(tc, 0)} %</b>, RQD = <b>${nf(rq, 0)} %</b> (${Number.isFinite(rq) ? rqdClass(rq) : "—"})${mechTrap ? " — ⚠ механик хугарлыг тоолсон тул бодитоос бага" : ""}. α = ${alphaM != null ? nf(alphaM, 0) + "°" : "—"} → t = ${nf(sinA(), 2)}·L. ` +
          (comp ? `${comp.length} огтлол (c = ${cutv()} ${h.u}, өргөн ≥ ${X.p.mw} м, дотоод хаягдал ≤ ${X.p.mxw} м)${b ? `; шилдэг <b>${icTxt(b)}</b>, g×t = <b>${nf(b.g * b.t, 1)}</b> ${h.u}·м` : ""}. ` : "Композит тооцоогүй. ") +
          (nfl ? `⚠ Хүдэрт гарц &lt; 90 % дээж: ${nfl} — шинжилгээ төлөөлөх чадвар муу (нунтаг/сульфид угаагдсан).` : "QA: хүдрийн интервалд гарц хангалттай."));
        X.step(5); X.sync();
      }
    },
    tick(dt, t) {
      if (st === "anim" && job) {
        job.t += dt; const u = clamp(job.t / job.dur, 0, 1), r0 = cs().D / 2000 * 10 * S;
        if (job.k === "meas") { const p = Math.min(u * Math.min(Wn, LH - w0), Wn - 0.001), [x, z] = tPos(p), len = Math.max(0.01, (p - Math.floor(p)) * TL);
          tape.position.set(x, r0 * 2 + 0.05, z - pitch * 0.25); tband.scale.x = len; tband.position.x = -len / 2; }
        if (job.k === "alpha") { const z = Z.find((q) => q.vein || q.coal || q.rub || q.ore) || Z[1], d = clamp((z.a + z.b) / 2, w0, w0 + Wn - 0.01), [x, zz] = tPos(d - w0);
          gon.position.set(x, r0 * 2 + 0.06, zz); gon.rotation.x = -Math.PI / 2; needle.rotation.z = ease(u) * alpha * D2R; }
        if (job.k === "saw") { blade.rotation.z -= dt * 40; billet.position.x = lerp(-0.8, 0.8, ease(u)); billet.scale.y = u > 0.5 ? 0.09 : 0.18; billet.position.y = u > 0.5 ? 1.06 : 1.12;
          for (let i = 0; i < NSP; i++) { const q = SP[i]; if (q.y < 0.95 || q.y > 1.9) { q.x = (R() - 0.5) * 0.2; q.y = 1.2; q.z = 0.05 + (R() - 0.5) * 0.1; q.vx = (R() - 0.5) * 1.6; q.vy = 0.5 + R() * 1.2; } q.vy -= 4 * dt; q.x += q.vx * dt; q.y += q.vy * dt; _p.set(q.x, q.y, q.z); _s.setScalar(0.02); _q.identity(); _m4.compose(_p, _q, _s); spray.setMatrixAt(i, _m4); }
          spray.instanceMatrix.needsUpdate = true; bags.forEach((b, i) => (b.visible = u > 0.3 + i * 0.15)); }
        if (job.k === "assay") { const ph = u < 0.5 ? u / 0.5 : (u - 0.5) / 0.5; dbil.visible = true; dbil.position.set(u < 0.5 ? 5.3 : 6.75, u < 0.5 ? 0.62 : 0.55 - 0.3 * ease(ph), u < 0.5 ? 1.13 : 1.25);
          const s = SMP.find((q) => q.z.ore) || SMP[0]; if (!s.ma) assay(); bal.set([u < 0.5 ? `${nf(s.ma * ease(ph), 2)} г` : `${nf(s.mw ?? 0, 2)} г (ус)`]); }
        if (u >= 1) {
          const k = job.k; job = null; st = "idle";
          if (k === "meas") { tape.visible = false; doMeasure(); }
          if (k === "alpha") { doAlpha(); }
          if (k === "saw") { sawn = true; for (let i = 0; i < NSP; i++) { _m4.makeScale(0, 0, 0); spray.setMatrixAt(i, _m4); } spray.instanceMatrix.needsUpdate = true; render(); X.step(4); X.note(`Кернийг хагаслав: ${SMP.length} дээж уутлагдав; нөгөө хагас хайрцагт үлдэнэ`); }
          if (k === "assay") { assay(); assayed = true; dbil.visible = false; const s = SMP.find((q) => q.z.ore) || SMP[0]; bal.set([`ρ = ${nf(s.rho, 2)} г/см³`]); plotStrip(); drawBoard(); const nfl = SMP.filter((q) => q.flag).length; X.note(`Шинжилгээ ${SMP.length} дээж${nfl ? ` · ⚠ хүдэрт гарц < 90 %: ${nfl} дээж` : ""}`, !!nfl); }
          X.sync();
        }
      }
    },
    read() {
      const h = ht(), ws = winStats(), b = best(), lam = ws.ff, pr = 100 * Math.exp(-0.1 * lam) * (0.1 * lam + 1), rr = SMP.filter((s) => s.rho);
      return [[`Цонх ${nf(w0, 0)}–${nf(Math.min(LH, w0 + Wn), 0)} м: TCR`, measured ? nf(ws.tcr, 0) : "—", "%"], ["RQD (цонх)", measured ? `${nf(ws.rqd, 0)} · ${rqdClass(ws.rqd)}` : "—", "%"], ["SCR (цонх)", measured ? nf(ws.scr, 0) : "—", "%"],
        ["Хугарлын давтамж λ", measured ? nf(lam, 1) : "—", "/м"], ["RQD (Прист–Хадсон)", measured ? nf(pr, 0) : "—", "%"],
        ["α → sin α", alphaM != null ? `${nf(alphaM, 0)}° → ${nf(Math.sin(alphaM * D2R), 2)}` : `(β+δ) ${nf(alpha, 0)}°`], ["Огтлолын тоо", comp ? String(comp.length) : "—"],
        ["Шилдэг огтлол", b ? `${nf(b.L, 1)} м @ ${nf(b.g, h.d)} ${h.u}` : "—"], ["g × t (шилдэг)", b ? nf(b.g * b.t, 1) : "—", h.u + "·м"],
        ["Эзлэхүүн жин (дундаж)", assayed && rr.length ? nf(mean(rr.map((s) => s.rho)), 2) : "—", "г/см³"], ["QA: хүдэрт гарц < 90 %", assayed ? String(SMP.filter((s) => s.flag).length) + " дээж" : "—"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ measured, logged, alphaM, marked, sawn, assayed, comp: !!comp, w0 }),
    load(s) {
      if (!s) return; st = "idle"; job = null; buildTrays(); genHole(); placeTrace(); w0 = +s.w0 || 0;
      logged = !!s.logged; alphaM = s.alphaM == null ? null : +s.alphaM; marked = !!s.marked || !!s.sawn; if (marked) markSamples();
      measured = false; sawn = false; if (s.measured) { mechTrap = !X.p.mech; RUNS.forEach((rn, i) => { rn.m = runStats(i, mechTrap); }); measured = true; }
      sawn = !!s.sawn; bags.forEach((b) => (b.visible = sawn)); assayed = false; if (s.assayed && sawn) { assay(); assayed = true; }
      comp = null; if (s.comp && assayed) { doComposite(); chartComp(); } else chartStrip(); refresh();
    },
    dispose() { kill(trays); pieceM.dispose(); },
  };
  shadow(saw); shadow(rigG);
  return I;
};

/* ======================= block — Блок загвар, нөөцийн тооцоо ======================= */
// spectral-field: 3D экспоненциал ковариацтай (практик нөлөөний зай a) N косинусын нийлбэр, N(0,1); an — тэнхлэгийн анизотроп [ax, ay, az]
function specField(seed, a, an = [1, 1, 1], N = 72) {
  const r = rng(seed), K = new Float64Array(N * 3), P = new Float64Array(N), l = a / 3;
  const Fk = (t) => (2 / Math.PI) * (Math.atan(t) - t / (1 + t * t));
  for (let i = 0; i < N; i++) {
    const u = Math.min(0.995, r()); let lo = 0, hi = 400; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (Fk(m) < u) lo = m; else hi = m; }
    const k = lo / l, cz = 2 * r() - 1, ph = TAU * r(), sz = Math.sqrt(1 - cz * cz);
    K[i * 3] = k * sz * Math.cos(ph) / an[0]; K[i * 3 + 1] = k * sz * Math.sin(ph) / an[1]; K[i * 3 + 2] = k * cz / an[2]; P[i] = TAU * r();
  }
  const nrm = Math.sqrt(2 / N);
  return (x, y, z) => { let s = 0; for (let i = 0; i < N; i++) s += Math.cos(K[i * 3] * x + K[i * 3 + 1] * y + K[i * 3 + 2] * z + P[i]); return s * nrm; };
}
EX.block = (X) => {
  const DEP = {
    por: { n: "Зэсийн порфир (их эзлэхүүн, бага агуулга)", u: "% Cu", m: 0.42, sl: 0.5, nug: 0.15, rng: 140, rho: 2.6, low: 0.1, bg: 0.03, gv: [0, 1.0], an: [1, 1, 0.7], vert: true, mu: "мян.т Cu", mf: (T, g) => T * g * 10, d: 2 },
    vein: { n: "Алтны судал (өндөр бөөмийн нөлөө)", u: "г/т Au", m: 2.6, sl: 1.05, nug: 0.5, rng: 60, rho: 2.7, low: 0.3, bg: 0.05, gv: [0, 7], an: [1.6, 0.5, 1], vert: false, mu: "т Au", mf: (T, g) => T * g, d: 2 },
    fe: { n: "Төмрийн хүдрийн линз", u: "% Fe", m: 47, sl: 0.13, nug: 0.06, rng: 170, rho: 3.8, low: 25, bg: 14, gv: [20, 62], an: [1.5, 1, 0.45], vert: true, mu: "сая т Fe", mf: (T, g) => T * g / 100, d: 1 },
  };
  const CUTS = [[0.1, 0.3, 20], [0.2, 0.5, 25], [0.3, 1, 30], [0.4, 2, 35], [0.6, 3, 40], [0.8, 5, 45]];
  const MET = { poly: { n: "Полигон (ойрын хөрш)", s: "Полигон", c: "#7c3aed" }, idw2: { n: "IDW² (p = 2)", s: "IDW²", c: "#0891b2" }, idw3: { n: "IDW³ (p = 3)", s: "IDW³", c: "#f59e0b" }, ok: { n: "Энгийн кригинг (OK)", s: "Кригинг", c: "#2563eb" } };
  const MK = Object.keys(MET), XL = 400, YL = 200, ZL = 160; // талбай 400 × 200 м, гүн 160 м
  const dep = () => DEP[X.p.dep] || DEP.por, cutv = () => CUTS[clamp(+X.p.cut | 0, 0, 5)][X.p.dep === "por" ? 0 : X.p.dep === "vein" ? 1 : 2];
  const Kd = 11 / XL, DX0 = -7.7, YT = ZL * Kd + 0.12;
  const sx = (x) => DX0 + x * Kd, sz = (y) => YL / 2 * Kd - y * Kd, sy = (d) => YT - d * Kd;

  /* ---- нуугдмал «үнэн» (нөхцөлгүй симуляц) ---- */
  let fY = null, fB = null;
  function genTruth() { const D = dep(), s = hashS("blk|" + X.p.dep); fY = specField(s, D.rng, D.an); fB = specField(s + 7, 220, [1, 1, 1], 24); }
  function inside(x, y, d) {
    const t = X.p.dep, b = fB(x, y, d);
    if (t === "por") { const r = Math.sqrt(((x - 200) / 165) ** 2 + ((y - 100) / 80) ** 2 + ((d - 92) / 66) ** 2) + 0.16 * b; return r < 1 ? 1.25 - 0.5 * r : 0; }
    if (t === "vein") { const yv = 60 + d / Math.tan(60 * D2R), dist = (y - yv) * Math.sin(60 * D2R); return Math.abs(dist) < 9 + 3 * b && x > 35 + 15 * b && x < 365 ? 1 : 0; }
    const dc = 62 + (x - 200) * Math.tan(10 * D2R), r = Math.sqrt(((x - 200) / 175) ** 2 + ((y - 100) / 76) ** 2 + ((d - dc) / 26) ** 2) + 0.12 * b; return r < 1 ? 1.06 - 0.12 * r : 0;
  }
  // цэгийн агуулга: ys — бүтцийн хэсэг, w — бөөмийн нөлөө (N(0,1)); блокт w = 0
  function gPt(x, y, d, ys, w) {
    const D = dep(), Y = Math.sqrt(1 - D.nug) * ys + Math.sqrt(D.nug) * w, m = inside(x, y, d);
    if (m <= 0) return D.bg * Math.exp(0.4 * Y - 0.08);
    return D.m * m * Math.exp(D.sl * Y - D.sl * D.sl / 2);
  }

  /* ---- өрөмдлөг, композит ---- */
  let HOLES = [], NC = 0, CX, CY, CD, CG, CGc, CH, cap = Infinity, infill = false;
  function drill() {
    const D = dep(), s = +X.p.sp, r = rng(hashS("cmp|" + X.p.dep + "|" + s + "|" + infill)); HOLES = [];
    const addH = (x, y) => { if (D.vert) HOLES.push({ x0: x, y0: y, dx: 0, dy: 0, L: ZL }); else { const L = ZL / Math.sin(60 * D2R); HOLES.push({ x0: x, y0: y + 50, dx: 0, dy: -Math.cos(60 * D2R), L }); } };
    for (let x = s / 2; x < XL; x += s) for (let y = s / 2; y < YL; y += s) addH(x, y);
    if (infill) { const h = s / 2; for (let x = 100 + h / 2; x < 300; x += h) for (let y = 50 + h / 2; y < 150; y += h) { if (Math.abs(((x - s / 2) / s) % 1) < 1e-6 && Math.abs(((y - s / 2) / s) % 1) < 1e-6) continue; addH(x, y); } }
    const L = []; const dz = (h) => D.vert ? 1 : Math.sin(60 * D2R);
    HOLES.forEach((h, hi) => { h.c0 = L.length; for (let t = 2.5; t < h.L; t += 5) { const x = h.x0, y = h.y0 + h.dy * t, d = t * dz(h); if (y < 0 || y > YL || d > ZL) continue;
      let g = 0; for (const o of [-1.67, 0, 1.67]) { const tt = t + o, yy = h.y0 + h.dy * tt, dd = tt * dz(h); g += gPt(x, yy, dd, fY(x, yy, dd), gss(r)); } L.push([x, y, d, g / 3, hi]); } h.c1 = L.length; });
    NC = L.length; CX = new Float32Array(NC); CY = new Float32Array(NC); CD = new Float32Array(NC); CG = new Float32Array(NC); CGc = new Float32Array(NC); CH = new Int32Array(NC);
    L.forEach((q, i) => { CX[i] = q[0]; CY[i] = q[1]; CD[i] = q[2]; CG[i] = q[3]; CH[i] = q[4]; });
    applyCap();
  }
  function applyCap() { const p = +X.p.tc; cap = p >= 100 ? Infinity : quant(Array.from(CG), p / 100); for (let i = 0; i < NC; i++) CGc[i] = Math.min(CG[i], cap); }

  /* ---- блок загвар ---- */
  let B = null, spc = null, CIN = null, shell = null, EST = {}, truth = null, cls = null, wire = false, revealed = false, valid = null;
  function grid() { const b = +X.p.bs; B = { b, nx: XL / b, ny: YL / b, nz: ZL / b }; B.n = B.nx * B.ny * B.nz; }
  const bc = (i) => { const b = B.b, ix = i % B.nx, iy = ((i / B.nx) | 0) % B.ny, iz = (i / (B.nx * B.ny)) | 0; return [(ix + 0.5) * b, (iy + 0.5) * b, (iz + 0.5) * b]; };
  // 4 ойрын композитын индикатор (≥ хүдэржилтийн доод хязгаар) олонх → биет (зүсэлтийн тайлбарын орлуулга)
  function buildWire() {
    const D = dep(), R2 = (1.2 * +X.p.sp) ** 2 + 400; shell = new Uint8Array(B.n); const bi = new Int32Array(4), bd = new Float64Array(4);
    for (let i = 0; i < B.n; i++) { const [x, y, d] = bc(i); let m = 0;
      for (let j = 0; j < NC; j++) { const d2 = (CX[j] - x) ** 2 + (CY[j] - y) ** 2 + ((CD[j] - d) * 2) ** 2; if (d2 > R2) continue; if (m < 4) { let k = m++; while (k > 0 && bd[k - 1] > d2) { bd[k] = bd[k - 1]; bi[k] = bi[k - 1]; k--; } bd[k] = d2; bi[k] = j; } else if (d2 < bd[3]) { let k = 3; while (k > 0 && bd[k - 1] > d2) { bd[k] = bd[k - 1]; bi[k] = bi[k - 1]; k--; } bd[k] = d2; bi[k] = j; } }
      let s = 0; for (let k = 0; k < m; k++) s += CG[bi[k]] >= D.low ? 1 : 0; shell[i] = m >= 2 && s / m >= 0.5 ? 1 : 0; }
    // домэйн кодлол: зөвхөн биетийн доторх композитыг үнэлгээнд ашиглана (хатуу хил)
    CIN = new Uint8Array(NC); for (let j = 0; j < NC; j++) CIN[j] = shell[blkOf(CX[j], CY[j], CD[j])];
    wire = true;
  }
  let gVV = 0, OFF = [];
  function prepModel() { const b = B.b; OFF = []; for (const ox of [-1, 1]) for (const oy of [-1, 1]) for (const oz of [-1, 1]) OFF.push([ox * b / 4, oy * b / 4, oz * b / 4]); let s = 0; for (const p of OFF) for (const q of OFF) s += gm(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); gVV = s / 64; }
  const gm = (h) => vgm("sph", h, +X.p.nug / 100, 1 - +X.p.nug / 100, +X.p.rg);
  function estimate(mk) {
    const R2 = (+X.p.srch) ** 2, nmax = mk === "poly" ? 1 : +X.p.nmax, est = new Float32Array(B.n).fill(NaN), vk = new Float32Array(B.n).fill(NaN), ad = new Float32Array(B.n).fill(NaN), nu = new Uint8Array(B.n);
    const ix = new Int32Array(nmax), dd = new Float64Array(nmax), A = new Float64Array((nmax + 1) ** 2), rhs = new Float64Array(nmax + 1), gv = new Float64Array(nmax);
    prepModel();
    for (let i = 0; i < B.n; i++) {
      if (!shell[i]) continue; const [x, y, d] = bc(i); let m = 0;
      for (let j = 0; j < NC; j++) { if (!CIN[j]) continue; const d2 = (CX[j] - x) ** 2 + (CY[j] - y) ** 2 + (CD[j] - d) ** 2; if (d2 > R2) continue;
        if (m < nmax) { let k = m++; while (k > 0 && dd[k - 1] > d2) { dd[k] = dd[k - 1]; ix[k] = ix[k - 1]; k--; } dd[k] = d2; ix[k] = j; }
        else if (d2 < dd[nmax - 1]) { let k = nmax - 1; while (k > 0 && dd[k - 1] > d2) { dd[k] = dd[k - 1]; ix[k] = ix[k - 1]; k--; } dd[k] = d2; ix[k] = j; } }
      if (!m || (mk !== "poly" && m < 2)) continue;
      let s = 0; for (let k = 0; k < m; k++) s += Math.sqrt(dd[k]); ad[i] = s / m; nu[i] = m;
      if (mk === "poly") { est[i] = CGc[ix[0]]; continue; }
      if (mk === "idw2" || mk === "idw3") { const p = mk === "idw2" ? 2 : 3; let sw = 0, sg = 0; for (let k = 0; k < m; k++) { const w = 1 / Math.max(Math.sqrt(dd[k]), 0.5) ** p; sw += w; sg += w * CGc[ix[k]]; } est[i] = sg / sw; continue; }
      const n = m + 1;
      for (let a = 0; a < m; a++) { for (let c = 0; c < m; c++) A[a * n + c] = a === c ? 0 : gm(Math.hypot(CX[ix[a]] - CX[ix[c]], CY[ix[a]] - CY[ix[c]], CD[ix[a]] - CD[ix[c]])); A[a * n + m] = 1; A[m * n + a] = 1;
        let g = 0; for (const o of OFF) g += gm(Math.hypot(CX[ix[a]] - x - o[0], CY[ix[a]] - y - o[1], CD[ix[a]] - d - o[2])); gv[a] = g / OFF.length; rhs[a] = gv[a]; }
      A[m * n + m] = 0; rhs[m] = 1;
      const sol = gsolve(A, rhs, n); if (!sol) continue;
      let z = 0, sk = 0; for (let a = 0; a < m; a++) { z += sol[a] * CGc[ix[a]]; sk += sol[a] * gv[a]; } est[i] = Math.max(0, z); vk[i] = Math.max(0, sk + sol[m] - gVV);
    }
    EST[mk] = { est, vk, ad, nu, key: estKey() };
  }
  const estKey = () => [X.p.dep, X.p.sp, X.p.bs, X.p.srch, X.p.nmax, X.p.tc, X.p.nug, X.p.rg, infill].join("|");
  function calcTruth() { truth = new Float32Array(B.n); for (let i = 0; i < B.n; i++) { const [x, y, d] = bc(i); let s = 0; for (const o of OFF) s += gPt(x + o[0], y + o[1], d + o[2], fY(x + o[0], y + o[1], d + o[2]), 0); truth[i] = s / OFF.length; } }
  const tB = () => B.b ** 3 * +X.p.rho / 1e6; // блокийн тонн, сая т
  function gt(arr, c, all) { let T = 0, M = 0, n = 0; for (let i = 0; i < B.n; i++) { if (!all && !shell[i]) continue; const g = arr[i]; if (!(g >= c)) continue; T += tB(); M += tB() * g; n++; } return { T, g: T ? M / T : NaN, n }; }
  const cutList = () => { const D = dep(), hi = D.gv[1] * (X.p.dep === "vein" ? 0.8 : 1), lo = X.p.dep === "fe" ? 15 : 0; return Array.from({ length: 25 }, (_, i) => lo + (hi - lo) * i / 24); };
  function classify() {
    // орон нутгийн торын алхам ≈ √2 · (блокийн гүн дэх хамгийн ойрын 3 цооног хүртэлх хэвтээ зайн дундаж)
    const e = EST.ok || EST[X.p.met] || Object.values(EST)[0]; if (!e) return null; const a = +X.p.rg; cls = new Uint8Array(B.n); spc = new Float32Array(B.n).fill(NaN);
    const dz = X.p.dep === "vein" ? Math.sin(60 * D2R) : 1, nh = HOLES.length, hx = new Float64Array(nh);
    for (let i = 0; i < B.n; i++) { if (!Number.isFinite(e.est[i])) continue; const [x, y, d] = bc(i); let d1 = 1e9, d2 = 1e9, d3 = 1e9;
      for (let k = 0; k < nh; k++) { const h = HOLES[k], t = d / dz, yy = h.y0 + h.dy * t, q = Math.hypot(h.x0 - x, yy - y); hx[k] = q; if (q < d1) { d3 = d2; d2 = d1; d1 = q; } else if (q < d2) { d3 = d2; d2 = q; } else if (q < d3) d3 = q; }
      const sp = Math.SQRT2 * (d1 + d2 + d3) / 3; spc[i] = sp; cls[i] = sp <= a / 3 ? 1 : sp <= 2 * a / 3 ? 2 : 3; }
    return cls;
  }
  function declMean() { const s = +X.p.sp, cell = new Map(); for (let i = 0; i < NC; i++) { if (!(CGc[i] >= 0) || (shell && !shell[blkOf(CX[i], CY[i], CD[i])])) continue; const k = Math.floor(CX[i] / s) + "," + Math.floor(CY[i] / s) + "," + Math.floor(CD[i] / 20); const c = cell.get(k) || [0, 0]; c[0] += CGc[i]; c[1]++; cell.set(k, c); } let t = 0, n = 0; cell.forEach(([a, b]) => { t += a / b; n++; }); return n ? t / n : NaN; }
  const blkOf = (x, y, d) => { const b = B.b; return clamp(Math.floor(x / b), 0, B.nx - 1) + clamp(Math.floor(y / b), 0, B.ny - 1) * B.nx + clamp(Math.floor(d / b), 0, B.nz - 1) * B.nx * B.ny; };
  function shellComp() { const v = []; for (let i = 0; i < NC; i++) if (shell && shell[blkOf(CX[i], CY[i], CD[i])]) v.push(CGc[i]); return v; }

  /* ---- 3D ---- */
  const LUT = Array.from({ length: 64 }, (_, i) => X.col(ramp(i / 63))), CCL = [X.col("#94a3b8"), X.col("#16a34a"), X.col("#eab308"), X.col("#dc2626")];
  const ELUT = Array.from({ length: 33 }, (_, i) => X.col(i < 16 ? mix("#1d4ed8", "#f8fafc", i / 16) : mix("#f8fafc", "#b91c1c", (i - 16) / 16)));
  const lutC = (g) => { const D = dep(), t = (g - D.gv[0]) / (D.gv[1] - D.gv[0]); return LUT[clamp(Math.round(fin(t) * 63), 0, 63)]; };
  const ground = X.box(XL * Kd, YT - 0.06, YL * Kd, own(X, "#a8a29e", { op: 0.13 })); X.add(ground, DX0 + XL * Kd / 2, 0.06, 0); ground.renderOrder = 1;
  X.tag(ground, `Ордын талбай 400 × 200 м, гүн 160 м (1 дм ≈ ${Math.round(1 / Kd)} м)`);
  const base = X.box(XL * Kd + 0.2, 0.06, YL * Kd + 0.2, "#3f3a33", { r: 0.8 }); X.add(base, DX0 + XL * Kd / 2, 0, 0);
  const [tcv, tctx] = canvas(512, 256); tctx.fillStyle = "#6b8e4e"; tctx.fillRect(0, 0, 512, 256); { const r = rng(5); for (let i = 0; i < 2500; i++) { tctx.fillStyle = ["#5d7d43", "#7a9b5a", "#8a7f5a", "#4f6b39"][(r() * 4) | 0]; tctx.fillRect(r() * 512, r() * 256, 3, 2); } }
  const topM = own(X, "#ffffff", { r: 0.95, map: ctex(tcv), op: 0.22 }), top = new T.Mesh(new T.PlaneGeometry(XL * Kd, YL * Kd), topM); top.rotation.x = -Math.PI / 2; X.add(top, DX0 + XL * Kd / 2, YT, 0); top.renderOrder = 2;
  const edgeM = X.mat("#475569", { r: 0.5 }); const corners = [[0, 0], [XL, 0], [XL, YL], [0, YL]];
  corners.forEach(([x, y], i) => { const [x2, y2] = corners[(i + 1) % 4]; X.g.add(seg(rod(X, 0.015, edgeM), sx(x), YT, sz(y), sx(x2), YT, sz(y2))); X.g.add(seg(rod(X, 0.015, edgeM), sx(x), 0.06, sz(y), sx(x), YT, sz(y))); });
  const NHM = 600, holeM = X.mat("#334155", { r: 0.5 }), holes = new T.InstancedMesh(keepGeo(new T.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0)), holeM, NHM); holes.frustumCulled = false; X.g.add(holes);
  const NCM = 14000, cmpG = keepGeo(new T.BoxGeometry(1, 1, 1)), cmps = new T.InstancedMesh(cmpG, own(X, "#ffffff", { r: 0.6 }), NCM); cmps.frustumCulled = false; X.g.add(cmps);
  X.tag(holes, "Өрөмдлөгийн цооногууд (сэнс/тор) — композит 5 м, өнгө = агуулга");
  const NBM = 12800, blocks = new T.InstancedMesh(cmpG, own(X, "#ffffff", { r: 0.55 }), NBM); blocks.frustumCulled = false; blocks.castShadow = true; X.g.add(blocks);
  X.tag(blocks, "Блок загвар: өнгө — агуулга (эсвэл зэрэглэл/алдаа), захын агуулгаас доош блокийг нуусан");
  const shellM = own(X, "#f59e0b", { op: 0.16 }), shellI = new T.InstancedMesh(cmpG, shellM, NBM); shellI.frustumCulled = false; shellI.renderOrder = 3; X.g.add(shellI);
  X.tag(shellI, "Хүдрийн биетийн хүрээ (wireframe) — зүсэлтүүдээр татсан хагас тунгалаг бүрхүүл");
  const pitM = X.mat("#78716c", { r: 0.8, op: 0.18, side: 2 }), pit = X.lathe([[2.6, 0], [1.9, -0.8], [1.1, -1.6], [0.5, -2.1]], pitM, { seg: 40 }); pit.scale.z = 0.55; X.add(pit, sx(200), YT + 0.01, sz(100)); pit.visible = false; pit.renderOrder = 4;
  X.tag(pit, "Ил уурхайн хүрээний санамж (mplan.pit-д оновчилно)");
  const rig = new T.Group(); const rb = X.rbox(0.5, 0.16, 0.28, 0.03, "#1d4ed8", { r: 0.5 }); rig.add(rb); const rmast = X.box(0.05, 0.9, 0.05, "#f59e0b", { m: 0.4 }); rmast.position.set(-0.15, 0.16, 0); rig.add(rmast); X.g.add(rig); rig.visible = false;
  X.tag(rig, "Нягтруулах өрөмдлөг");
  const bd = board(X, 3.6, 2.9, { px: 1024, y: 0.55 }); X.add(bd.g, 6.05, 0, -0.6, -0.42);
  X.tag(bd.g, "Самбар: агуулга–тоннын муруй (бүх арга, үнэн), өнгөний легенд, зэрэглэл");
  const lblT = X.label("", [sx(200), YT + 0.5, sz(0)], { cls: "big" });
  const _o = new T.Object3D(), CW0 = X.col("#ffffff");
  // instanceColor-ыг эхний зурахаас өмнө үүсгэнэ (шейдерт USE_INSTANCING_COLOR орно)
  for (const im of [blocks, cmps]) { im.setColorAt(0, CW0); im.count = 0; }

  function drawHoles() {
    const s = Kd; let n = 0;
    HOLES.forEach((h) => { if (n >= NHM) return; const dz = h.dy ? Math.sin(60 * D2R) : 1; let t0 = 0, t1 = Math.min(h.L, ZL / dz);
      if (h.dy) { if (h.y0 > YL) t0 = (h.y0 - YL) / -h.dy; t1 = Math.min(t1, h.y0 / -h.dy); } if (t1 <= t0) return;
      seg(_o, sx(h.x0), sy(t0 * dz), sz(h.y0 + h.dy * t0), sx(h.x0), sy(t1 * dz), sz(h.y0 + h.dy * t1)); _o.updateMatrix(); holes.setMatrixAt(n++, _o.matrix); });
    holes.count = n; holes.instanceMatrix.needsUpdate = true;
    const show = !Object.keys(EST).length || X.p.vw === "data"; let m = 0;
    if (show) for (let i = 0; i < NC && m < NCM; i++) { if (CY[i] < secY()) continue; _p.set(sx(CX[i]), sy(CD[i]), sz(CY[i])); _q.identity(); _s.set(0.05, 5 * Kd, 0.05); _m4.compose(_p, _q, _s); cmps.setMatrixAt(m, _m4); cmps.setColorAt(m, lutC(CGc[i])); m++; }
    cmps.count = m; cmps.instanceMatrix.needsUpdate = true; if (cmps.instanceColor) cmps.instanceColor.needsUpdate = true;
    void s;
  }
  const secY = () => YL * +X.p.sec / 100;
  let prog = Infinity;
  function drawBlocks() {
    const e = EST[X.p.met], c = cutv(), vw = X.p.vw, sz0 = B.b * Kd * 0.9; let n = 0, ns = 0;
    for (let i = 0; i < B.n; i++) {
      const [x, y, d] = bc(i); if (y < secY()) continue;
      if (wire && shell[i] && vw !== "truth") { let edge = false; const ix = i % B.nx, iy = ((i / B.nx) | 0) % B.ny, iz = (i / (B.nx * B.ny)) | 0;
        for (const [a, b2, c2] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const jx = ix + a, jy = iy + b2, jz = iz + c2; if (jx < 0 || jy < 0 || jz < 0 || jx >= B.nx || jy >= B.ny || jz >= B.nz || !shell[jx + jy * B.nx + jz * B.nx * B.ny]) { edge = true; break; } }
        if (edge && (!e || vw === "data")) { _p.set(sx(x), sy(d), sz(y)); _q.identity(); _s.setScalar(B.b * Kd); _m4.compose(_p, _q, _s); shellI.setMatrixAt(ns++, _m4); } }
      if (vw === "data") continue;
      let g = NaN, col = null;
      if (vw === "truth") { if (!revealed || !truth) continue; g = truth[i]; col = lutC(g); }
      else { if (!e || !Number.isFinite(e.est[i]) || x > prog) continue; g = e.est[i];
        if (vw === "class") col = CCL[cls ? cls[i] : 0]; else if (vw === "err") { if (!revealed || !truth) continue; const r = (g - truth[i]) / Math.max(truth[i], dep().gv[1] * 0.05); col = ELUT[clamp(Math.round(16 + r * 16), 0, 32)]; } else col = lutC(g); }
      if (!(g >= c)) continue;
      _p.set(sx(x), sy(d), sz(y)); _q.identity(); _s.setScalar(sz0); _m4.compose(_p, _q, _s); blocks.setMatrixAt(n, _m4); blocks.setColorAt(n, col); n++;
    }
    blocks.count = n; blocks.instanceMatrix.needsUpdate = true; if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
    shellI.count = ns; shellI.instanceMatrix.needsUpdate = true;
    drawHoles();
  }
  function curves() {
    const cl = cutList(), out = {}; for (const k of MK) if (EST[k]) out[k] = cl.map((c) => [c, gt(EST[k].est, c)]);
    if (revealed && truth) out.truth = cl.map((c) => [c, gt(truth, c, true)]); return out;
  }
  function setChart() {
    const D = dep(), ch = X.p.ch, ser = MK.map((k) => ({ n: MET[k].s, c: MET[k].c })).concat([{ n: "Үнэн", c: "#0f172a" }]);
    if (ch === "sw") { X.chartCfg({ x: "Зүүнээс (X), м", y: `Дундаж агуулга, ${D.u}`, type: "both", xr: [0, XL], yr: null, lines: [], series: [{ n: "Композит", c: "#64748b" }, { n: MET[X.p.met].s, c: MET[X.p.met].c }, { n: "Үнэн", c: "#0f172a" }] }); plotSwath(); return; }
    X.chartCfg({ x: `Захын агуулга, ${D.u}`, y: ch === "t" ? "Тонн, сая т" : `Дундаж агуулга, ${D.u}`, type: "line", xr: null, yr: null, lines: [{ x: cutv(), n: "c", c: "#f59e0b" }], series: ser });
    const cv = curves(); MK.concat(["truth"]).forEach((k, i) => X.plotSet(i, cv[k] ? cv[k].filter(([, q]) => ch === "t" || Number.isFinite(q.g)).map(([c, q]) => [+c.toFixed(3), +(ch === "t" ? q.T : q.g).toFixed(4)]) : []));
  }
  function swath() {
    const e = EST[X.p.met]; if (!e) return null; const w = Math.max(B.b * 2, 40), nb = Math.ceil(XL / w), C = [], E = [], Tt = [];
    for (let k = 0; k < nb; k++) { const a = k * w, b = a + w, cs2 = [], es = [], ts = []; for (let i = 0; i < NC; i++) if (CX[i] >= a && CX[i] < b) { if (shell[blkOf(CX[i], CY[i], CD[i])]) cs2.push(CGc[i]); }
      for (let i = 0; i < B.n; i++) { const x = (i % B.nx + 0.5) * B.b; if (x < a || x >= b || !Number.isFinite(e.est[i])) continue; es.push(e.est[i]); if (truth) ts.push(truth[i]); }
      const xm = (a + b) / 2; if (cs2.length) C.push([xm, mean(cs2)]); if (es.length) E.push([xm, mean(es)]); if (revealed && ts.length) Tt.push([xm, mean(ts)]); }
    return { C, E, Tt };
  }
  function plotSwath() { const s = swath(); if (!s) { X.plotClear(); return; } X.plotSet(0, s.C); X.plotSet(1, s.E); X.plotSet(2, s.Tt); }
  function drawBoard() {
    const D = dep(), key = [X.p.dep, X.p.met, X.p.cut, X.p.rho, X.p.vw, Object.keys(EST).join(","), Object.values(EST).map((e) => e.key).join(";"), revealed, !!cls, infill].join("|");
    redraw(bd.scr, key, (c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, `Агуулга–тоннын муруй · ${D.n}`, 16, 22, { f: F(20, 800) });
      const cv = curves(), S1 = [], S2 = [], it = []; MK.concat(["truth"]).forEach((k) => { if (!cv[k]) return; const cl = k === "truth" ? "#0f172a" : MET[k].c; S1.push({ pts: cv[k].map(([x, q]) => [x, q.T]), c: cl, w: 3, dash: k === "truth" ? [8, 5] : null }); S2.push({ pts: cv[k].map(([x, q]) => [x, q.g]), c: cl, w: 3, dash: k === "truth" ? [8, 5] : null }); it.push([k === "truth" ? "Үнэн" : MET[k].s, cl, k === "truth" ? [8, 5] : null]); });
      if (!S1.length) txt(c, "Үнэлгээ хийсний дараа муруй энд зурагдана", W / 2, 200, { f: F(18, 600), c: "#94a3b8", a: "center" });
      else { const ln = [{ x: cutv(), c: "#f59e0b", n: "c" }];
        const tm = Math.max(...S1.flatMap((q) => q.pts.map((p) => p[1])), 1e-3); gplot(c, 6, 40, W - 12, 250, S1, { fs: 14, yl: "Тонн, сая т", lines: ln, yr: [0, tm * 1.06] });
        gplot(c, 6, 300, W - 12, 250, S2, { fs: 14, yl: `Агуулга, ${D.u}`, xl: `Захын агуулга c, ${D.u}`, lines: ln });
        legend(c, it, 20, 572, { fs: 14 }); }
      const y0 = 610; txt(c, X.p.vw === "class" ? "Зэрэглэл:" : X.p.vw === "err" ? "Алдаа (үнэлгээ − үнэн)/үнэн:" : `Блокийн өнгө, ${D.u}:`, 16, y0, { f: F(16, 800) });
      if (X.p.vw === "class") [["Баттай (Measured)", "#16a34a"], ["Бодитой (Indicated)", "#eab308"], ["Боломжтой (Inferred)", "#dc2626"]].forEach(([n, cl], i) => { c.fillStyle = cl; c.fillRect(20 + i * 330, y0 + 20, 30, 24); txt(c, n, 58 + i * 330, y0 + 32, { f: F(15, 700) }); });
      else if (X.p.vw === "err") { for (let i = 0; i < 200; i++) { c.fillStyle = i < 100 ? mix("#1d4ed8", "#f8fafc", i / 100) : mix("#f8fafc", "#b91c1c", (i - 100) / 100); c.fillRect(30 + i * 4.6, y0 + 20, 5, 24); } txt(c, "−100 %", 30, y0 + 60, { f: F(14, 700) }); txt(c, "0", 490, y0 + 60, { f: F(14, 700), a: "center" }); txt(c, "+100 %", W - 40, y0 + 60, { f: F(14, 700), a: "right" }); }
      else { for (let i = 0; i < 200; i++) { c.fillStyle = ramp(i / 199); c.fillRect(30 + i * 4.6, y0 + 20, 5, 24); } ticks(D.gv[0], D.gv[1], 5).forEach((v) => txt(c, String(v), 30 + (v - D.gv[0]) / (D.gv[1] - D.gv[0]) * 920, y0 + 60, { f: F(14, 700), a: "center" })); }
      const cc = cls ? clsSplit() : null; if (cc) txt(c, `Баттай ${nf(cc[1], 0)} % · Бодитой ${nf(cc[2], 0)} % · Боломжтой ${nf(cc[3], 0)} % (тонноор, c-ээс дээш)`, 16, H - 70, { f: F(16, 700), c: "#334155" });
      txt(c, `ρ = ${X.p.rho} т/м³ · блок ${B.b} м · тор ${X.p.sp} м${infill ? " + нягтруулалт" : ""}`, 16, H - 34, { f: F(15, 600), c: "#64748b" });
    });
  }
  function clsSplit() { const e = EST.ok || EST[X.p.met]; if (!cls || !e) return null; const c = cutv(), t = [0, 0, 0, 0]; for (let i = 0; i < B.n; i++) if (cls[i] && e.est[i] >= c) t[cls[i]] += tB(); const s = t[1] + t[2] + t[3] || 1; return t.map((v) => v / s * 100); }
  function full() { drawBlocks(); drawBoard(); if (X.p.ch === "sw") plotSwath(); else setChart(); }
  const staleEst = () => { const k = estKey(); for (const m of MK) if (EST[m] && EST[m].key !== k) delete EST[m]; };

  /* ---- үйлдлүүд ---- */
  let st = "idle", job = null;
  function newData(keepWire) { genTruth(); grid(); drill(); EST = {}; cls = null; truth = null; valid = null; if (!keepWire) { wire = false; shell = null; } else buildWire(); }
  function stats() {
    const e = EST[X.p.met], c = cutv(), dc = declMean(), out = { dm: dc };
    if (e) { const v = []; for (let i = 0; i < B.n; i++) if (Number.isFinite(e.est[i])) v.push(e.est[i]); out.n = v.length; out.m = mean(v); out.vr = sdv(v) ** 2; const sc = shellComp(); out.sr = out.vr / (sdv(sc) ** 2); out.q = gt(e.est, c); out.metal = dep().mf(out.q.T, out.q.g); let sv = 0, nv = 0; for (let i = 0; i < B.n; i++) if (Number.isFinite(e.vk[i])) { sv += e.vk[i]; nv++; } out.vk = nv ? sv / nv : NaN; }
    if (e && revealed && truth) { const qt = gt(truth, c, true); out.tq = qt; out.eT = (out.q.T / qt.T - 1) * 100; out.eG = (out.q.g / qt.g - 1) * 100; let se = 0, n = 0; for (let i = 0; i < B.n; i++) if (Number.isFinite(e.est[i])) { se += (e.est[i] - truth[i]) ** 2; n++; } out.rmse = Math.sqrt(se / n); }
    return out;
  }

  const I = {
    title: "Ашигт малтмалын ордын загварчлал: блок загвар, агуулгын үнэлгээ (IDW, кригинг), агуулга–тоннын муруй, нөөцийн зэрэглэл",
    goal: "Цооногийн композитоос хүдрийн биетийн хүрээг зүсэлтээр тогтоож <b>блок загвар</b> үүсгэн, блок бүрийн агуулгыг <b>олон өнцөгт, зайн урвуу жин (IDW), энгийн кригинг</b>-ээр үнэлэх; захын агуулгаас хамаарах <b>агуулга–тоннын муруй</b>, металлын хэмжээг гаргах; өрөмдлөгийн торын нягт, кригингийн дисперсээр нөөцийг <b>баттай/бодитой/боломжтой</b> (A, B, C) зэрэглэлд ангилж, аргуудын хэт гөлгөршүүлэлт, хазайлтыг шалгах.",
    kit: ["Нөөцийн загварчлалын программ (Micromine/Surpac/Datamine төрлийн)", "Цооногийн композитын сан", "Геологийн зүсэлтүүд", "Вариограммын параметр (expl.vario-оос)", "Эзлэхүүн жингийн хэмжилт", "JORC/МУ-ын нөөцийн ангиллын заавар"],
    theory: "<p><b>Блокийн хэмжээ</b> ≈ өрөмдлөгийн торын ¼–½. <b>Олон өнцөгт (ойрын хөрш):</b> блок хамгийн ойрын композитын утгыг авна — нийтдээ хазайлтгүй, гөлгөршүүлэлтгүй → нөхцөлт хазайлт. <b>IDW:</b> g* = Σ(g<sub>i</sub>/d<sub>i</sub><sup>p</sup>) / Σ(1/d<sub>i</sub><sup>p</sup>), p = 2–3; хайлтын эллипсийн радиус ≈ вариограммын нөлөөний зай, дээжийн доод/дээд тоо, октантын хязгаар.</p>" +
      "<p><b>Энгийн кригинг:</b> Σλ<sub>j</sub>·γ(x<sub>i</sub>, x<sub>j</sub>) + μ = γ̄(x<sub>i</sub>, V), Σλ = 1; σ²<sub>K</sub> = Σλ<sub>i</sub>·γ̄(x<sub>i</sub>, V) + μ − γ̄(V, V) (блокийг 2×2×2 цэгээр дискретчилнэ). <b>Тонн</b> T = V·ρ; металл = T·g. <b>Агуулга–тоннын муруй:</b> T(c) = c-ээс дээш блокуудын тонн, ḡ(c) — тэдгээрийн дундаж агуулга.</p>" +
      "<p><b>Хэт өндөр утгыг таслах</b> (top-cut) ≈ 97.5–99-р перцентиль. <b>Домэйн:</b> биетийн доторх композитоор л үнэлнэ (хатуу хил). <b>Баталгаажуулалт:</b> блокийн дундаж ба кластергүйжүүлсэн композитын дундаж (±5 %), swath график, зүсэлт. <b>Эзлэхүүн–дисперсийн (тулгуурын) нөлөө:</b> том блок → бага дисперс → өөр T–g муруй (SMU); гөлгөршүүлэлтийн харьцаа = Var(блок)/Var(композит).</p>" +
      "<p><b>Зэрэглэл</b> (жишээ): баттай — өрөмдлөгийн торын алхам ≤ ⅓ нөлөөний зай, бодитой ≤ ⅔, боломжтой — түүнээс цааш (JORC 2012; МУ-ын ангилалд A+B ≈ баттай, C ≈ бодитой, P₁ ≈ таамаг). Нөөцийн тайланг эрх бүхий мэргэжилтэн (Competent Person) баталгаажуулна.</p>",
    safety: "Тооцооллын ажил; нөөцийн тайланг эрх бүхий мэргэжилтэн (Competent Person) баталгаажуулах, өгөгдлийн сангийн өөрчлөлтийг бүртгэх.",
    steps: ["Композит өгөгдлийг шалгаж хэт өндөр утгыг таслана", "Зүсэлтүүд дээр хүдрийн хүрээг татаж биет үүсгэнэ", "Блокийн хэмжээ, хайлтын эллипсийг тохируулна", "Гурван аргаар агуулгыг үнэлж харьцуулна", "Агуулга–тоннын муруй гаргаж захын агуулгыг сонгоно", "Нөөцийг зэрэглэлд ангилж баталгаажуулалт хийнэ"],
    params: [
      { k: "dep", n: "Орд", opts: Object.entries(DEP).map(([k, v]) => [k, v.n]), v: "por" },
      { k: "sp", n: "Өрөмдлөгийн тор", opts: [["200", "200 × 200 м"], ["100", "100 × 100 м"], ["50", "50 × 50 м"], ["25", "25 × 25 м"]], v: "50" },
      { k: "bs", n: "Блокийн хэмжээ", opts: [["10", "10 м"], ["20", "20 м"], ["40", "40 м"]], v: "20" },
      { k: "met", n: "Үнэлгээний арга", opts: MK.map((k) => [k, MET[k].n]), v: "ok" },
      { k: "srch", n: "Хайлтын радиус", u: "м", min: 50, max: 400, step: 10, v: 150 },
      { k: "nmax", n: "Дээжийн дээд тоо", min: 4, max: 24, step: 1, v: 12 },
      { k: "tc", n: "Top-cut перцентиль", u: "%", min: 95, max: 100, step: 0.5, v: 100 },
      { k: "cut", n: "Захын агуулга", opts: CUTS.map((c, i) => [String(i), `${c[0]} % Cu · ${c[1]} г/т Au · ${c[2]} % Fe`]), v: "1" },
      { k: "rho", n: "Эзлэхүүн жин ρ", u: "т/м³", min: 2.2, max: 4.5, step: 0.05, v: 2.6 },
      { k: "nug", n: "Вариограмм: бөөмийн нөлөө C₀", u: "%", min: 0, max: 80, step: 1, v: 15 },
      { k: "rg", n: "Вариограмм: нөлөөний зай a", u: "м", min: 20, max: 300, step: 5, v: 140 },
      { k: "vw", n: "Харагдац", opts: [["grade", "Агуулга"], ["class", "Зэрэглэл"], ["data", "Композит + хүрээ"], ["truth", "Үнэн (нуугдмал)"], ["err", "Алдаа (үнэнтэй)"]], v: "grade" },
      { k: "sec", n: "Зүсэлт (урдаас тайрах)", u: "%", min: 0, max: 90, step: 5, v: 0 },
      { k: "ch", n: "График", opts: [["t", "Агуулга–тонн: тонн"], ["g", "Агуулга–тонн: дундаж агуулга"], ["sw", "Swath (X-ийн дагуу)"]], v: "t" },
    ],
    actions: [{ k: "wire", n: "Биетийн хүрээ татах", icon: "plus", pri: true }, { k: "est", n: "Үнэлэх", icon: "play" }, { k: "gt", n: "Агуулга–тоннын муруй", icon: "search" }, { k: "cls", n: "Зэрэглэлд ангилах", icon: "eye" }, { k: "val", n: "Баталгаажуулах (swath)", icon: "search" }, { k: "infill", n: "Нягтруулах өрөмдлөг", icon: "plus" }, { k: "reveal", n: "Үнэнийг харах", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Захын агуулга", y: "Тонн, сая т", type: "line", series: [] },
    cols: ["Зэрэглэл", "Тонн, сая т", "Агуулга", "Металл", "Блокийн тоо", "Дундаж σ²_K"],
    view: { pos: [-0.6, 11.0, 15.0], target: [-0.6, 1.6, -0.3] },
    reset() {
      st = "idle"; job = null; infill = false; revealed = false; prog = Infinity; rig.visible = false; pit.visible = false; X.act("reveal", { on: false });
      newData(false); setChart(); drawBlocks(); drawBoard(); X.result(null); X.clearRows();
    },
    onParam(k) {
      if (k === "dep") { const D = dep(); X.setParam("rho", D.rho); X.setParam("nug", Math.round(D.nug * 100)); X.setParam("rg", D.rng); I.reset(); return; }
      if (k === "sp") { infill = false; newData(wire); full(); X.note("Өрөмдлөгийн тор өөрчлөгдлөө — дахин үнэлнэ"); return; }
      if (k === "bs") { const w = wire; grid(); EST = {}; cls = null; truth = null; if (w) buildWire(); else { wire = false; shell = null; } full(); return; }
      if (k === "tc") { applyCap(); staleEst(); cls = null; full(); return; }
      if (k === "srch" || k === "nmax" || k === "nug" || k === "rg") { staleEst(); cls = null; full(); return; }
      if (k === "rho" || k === "cut" || k === "vw" || k === "sec" || k === "met") { if (k === "vw" && (X.p.vw === "truth" || X.p.vw === "err") && !revealed) X.note("Үнэнийг харахын тулд «Үнэнийг харах»-ыг дарна", true); drawBlocks(); drawBoard(); if (X.p.ch === "sw") plotSwath(); else setChart(); return; }
      if (k === "ch") { setChart(); }
    },
    onAction(k) {
      if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
      if (k === "wire") { buildWire(); X.step(0); X.step(1); let n = 0; for (let i = 0; i < B.n; i++) n += shell[i]; drawBlocks(); X.note(`Биетийн хүрээ: ${n} блок (${nf(n * B.b ** 3 / 1e6, 2)} сая м³); ${NC} композит, ${HOLES.length} цооног${+X.p.tc < 100 ? `; top-cut ${nf(cap, dep().d)} ${dep().u}` : ""}`); }
      else if (k === "est") { if (!wire) { X.note("Эхлээд биетийн хүрээг татна", true); return; } const t0 = performance.now(); estimate(X.p.met); const ms = performance.now() - t0; st = "anim"; job = { k: "est", t: 0, dur: 1.8 }; prog = 0; X.step(2); X.step(3); void ms; }
      else if (k === "gt") { if (!Object.keys(EST).length) { X.note("Эхлээд блокуудыг үнэлнэ", true); return; } if (X.p.ch === "sw") X.setParam("ch", "t"); setChart(); drawBoard(); X.step(4); const s = stats(); X.note(`c = ${cutv()} ${dep().u}: ${nf(s.q.T, 2)} сая т @ ${nf(s.q.g, dep().d)} ${dep().u} → ${nf(s.metal, 1)} ${dep().mu}`); }
      else if (k === "cls") { if (!Object.keys(EST).length) { X.note("Эхлээд үнэлнэ (кригинг зөвлөмжтэй)", true); return; } classify(); X.setParam("vw", "class"); drawBlocks(); drawBoard(); X.step(5); const cc = clsSplit(); pit.visible = true; X.note(`Баттай ${nf(cc[1], 0)} % · Бодитой ${nf(cc[2], 0)} % · Боломжтой ${nf(cc[3], 0)} % (торын алхам ≤ a/3 — баттай, ≤ 2a/3 — бодитой; a = ${X.p.rg} м)`); }
      else if (k === "val") { if (!EST[X.p.met]) { X.note("Сонгосон аргаар эхлээд үнэлнэ", true); return; } X.setParam("ch", "sw"); setChart(); const s = stats(), dv = (s.m / s.dm - 1) * 100; valid = dv; X.step(5); X.note(`Блокийн дундаж ${nf(s.m, dep().d)} vs кластергүйжүүлсэн композит ${nf(s.dm, dep().d)} ${dep().u} → ${nfs(dv, 1)} % ${Math.abs(dv) <= 5 ? "✓ (±5 %)" : "✗ хазайлттай"}; гөлгөршүүлэлт ${nf(s.sr, 2)}`, Math.abs(dv) > 5); }
      else if (k === "infill") { if (infill) { X.note("Нягтруулах өрөмдлөг аль хэдийн хийгдсэн", true); return; } st = "anim"; job = { k: "infill", t: 0, dur: 2.6 }; rig.visible = true; }
      else if (k === "reveal") { if (!revealed) { if (!truth) { prepModel(); calcTruth(); } revealed = true; X.act("reveal", { on: true }); if (Object.keys(EST).length) { setChart(); const s = stats(); X.note(s.q ? `Үнэн: ${nf(s.tq.T, 2)} сая т @ ${nf(s.tq.g, dep().d)}; ${MET[X.p.met].s}: тонн ${nfs(s.eT, 1)} %, агуулга ${nfs(s.eG, 1)} %` : "Үнэн нээгдлээ"); } else X.setParam("vw", "truth"); }
        else { revealed = false; X.act("reveal", { on: false }); if (X.p.vw === "truth" || X.p.vw === "err") X.setParam("vw", "grade"); setChart(); } drawBlocks(); drawBoard(); }
      else if (k === "rec") {
        const e = EST.ok || EST[X.p.met]; if (!e) { X.note("Бүртгэх үнэлгээ алга", true); return; } if (!cls) classify();
        const D = dep(), c = cutv(), names = ["", "Баттай (A+B)", "Бодитой (C)", "Боломжтой (P₁)"], agg = [0, 0, 0, 0].map(() => ({ T: 0, M: 0, n: 0, v: 0, nv: 0 }));
        for (let i = 0; i < B.n; i++) { const q = cls[i]; if (!q || !(e.est[i] >= c)) continue; const a = agg[q]; a.T += tB(); a.M += tB() * e.est[i]; a.n++; if (Number.isFinite(e.vk[i])) { a.v += e.vk[i]; a.nv++; } }
        let TT = 0, MM = 0, NN = 0; [1, 2, 3].forEach((q) => { const a = agg[q], g = a.T ? a.M / a.T : NaN; TT += a.T; MM += a.M; NN += a.n; X.row([names[q], +a.T.toFixed(3), Number.isFinite(g) ? +g.toFixed(D.d + 1) : "—", +D.mf(a.T, g || 0).toFixed(2), a.n, a.nv ? +(a.v / a.nv).toFixed(3) : "—"]); });
        X.row(["Нийт", +TT.toFixed(3), TT ? +(MM / TT).toFixed(D.d + 1) : "—", +D.mf(TT, TT ? MM / TT : 0).toFixed(2), NN, "—"]);
        const s = stats(), mused = EST.ok ? "кригинг" : MET[X.p.met].s;
        X.result(`<b>${D.n}</b> · тор ${X.p.sp} м${infill ? " (+нягтруулалт)" : ""}, блок ${B.b} м, ${mused}: c = ${c} ${D.u} → <b>${nf(TT, 2)} сая т @ ${nf(TT ? MM / TT : NaN, D.d)} ${D.u}</b>, металл ${nf(D.mf(TT, TT ? MM / TT : 0), 1)} ${D.mu}. Гөлгөршүүлэлт Var(блок)/Var(композит) = ${nf(s.sr, 2)}; блокийн дундаж vs кластергүйжүүлсэн композит: ${nfs((s.m / s.dm - 1) * 100, 1)} %.` +
          (revealed && s.tq ? ` Үнэнтэй харьцуулбал тонн <b>${nfs(s.eT, 1)} %</b>, агуулга <b>${nfs(s.eG, 1)} %</b> (RMSE ${nf(s.rmse, D.d)}).` : "") + " Тонн, агуулга нь ордын тогтмол шинж биш — захын агуулга, блокийн хэмжээ, үнэлэгчээс хамаарна; сийрэг өрөмдлөгийг математик орлохгүй, зөвхөн зэрэглэл буурна.");
        X.sync();
      }
    },
    tick(dt, t) {
      if (st === "anim" && job) {
        job.t += dt; const u = clamp(job.t / job.dur, 0, 1);
        if (job.k === "est") { const p2 = ease(u) * XL; if (Math.floor(p2 / 25) !== Math.floor(prog / 25) || u >= 1) { prog = u >= 1 ? Infinity : p2; drawBlocks(); } setL(lblT, `${MET[X.p.met].s}: ${Math.round(u * 100)} %`); }
        if (job.k === "infill") { const h = +X.p.sp / 2, xs = 100 + (300 - 100) * u, ys = 100 + 40 * Math.sin(t * 3); rig.position.set(sx(xs), YT, sz(ys)); rmast.rotation.y = t * 6; setL(lblT, `Нягтруулах өрөмдлөг ${h} м: ${Math.round(u * 100)} %`); }
        if (u >= 1) {
          const k = job.k; job = null; st = "idle";
          if (k === "est") { if (X.p.vw === "data" || X.p.vw === "truth") X.setParam("vw", "grade"); cls = null; drawBlocks(); setChart(); drawBoard(); const s = stats(); X.note(`${MET[X.p.met].s}: ${s.n} блок, дундаж ${nf(s.m, dep().d)} ${dep().u} (кластергүйжүүлсэн композит ${nf(s.dm, dep().d)}); гөлгөршүүлэлт ${nf(s.sr, 2)}`); }
          if (k === "infill") { infill = true; rig.visible = false; newData(wire); full(); X.note(`Төв хэсэгт ${+X.p.sp / 2} м торын нягтруулах цооног нэмэгдэв — ${HOLES.length} цооног, ${NC} композит. Дахин үнэлж зэрэглэлийг шалгана`); }
          X.sync();
        }
      }
      if (st === "idle") setL(lblT, Object.keys(EST).length ? `${Object.keys(EST).map((k) => MET[k].s).join(", ")} · c = ${cutv()} ${dep().u}` : wire ? "Биетийн хүрээ бэлэн" : `${HOLES.length} цооног · ${NC} композит`);
    },
    read() {
      const D = dep(), s = Object.keys(EST).length ? stats() : { dm: declMean() }, cc = cls ? clsSplit() : null;
      const gm2 = MK.filter((k) => EST[k]).map((k) => { let a = 0, n = 0; for (const v of EST[k].est) if (Number.isFinite(v)) { a += v; n++; } return `${MET[k].s} ${nf(a / n, D.d)}`; }).join(" · ");
      return [["Үнэлсэн блок", s.n != null ? String(s.n) : "—"], ["Дундаж (аргууд)", gm2 || "—", D.u], ["Кластергүйжүүлсэн композит", nf(s.dm, D.d), D.u],
        [`Тонн (c = ${cutv()})`, s.q ? nf(s.q.T, 2) : "—", "сая т"], ["Дундаж агуулга (c-ээс дээш)", s.q ? nf(s.q.g, D.d) : "—", D.u], ["Металл", s.q ? nf(s.metal, 1) : "—", D.mu],
        ["Зэрэглэл Б/Бд/Бл", cc ? `${nf(cc[1], 0)} / ${nf(cc[2], 0)} / ${nf(cc[3], 0)}` : "—", "%"], ["Гөлгөршүүлэлт Var(блок)/Var(комп.)", s.sr != null ? nf(s.sr, 2) : "—"], ["Дундаж σ²_K/σ²", Number.isFinite(s.vk) ? nf(s.vk, 3) : "—"],
        ["Алдаа (үнэнтэй): тонн / агуулга", s.tq ? `${nfs(s.eT, 1)} / ${nfs(s.eG, 1)}` : revealed ? "—" : "нуугдмал", "%"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ wire, est: Object.keys(EST), cls: !!cls, infill, revealed }),
    load(s) {
      if (!s) return; st = "idle"; job = null; prog = Infinity; infill = !!s.infill; newData(false); if (s.wire) buildWire();
      if (wire && Array.isArray(s.est)) s.est.filter((k) => MET[k]).forEach((k) => estimate(k));
      if (s.cls && Object.keys(EST).length) classify(); revealed = !!s.revealed; if (revealed) { prepModel(); calcTruth(); } X.act("reveal", { on: revealed }); pit.visible = !!cls; full();
    },
    dispose() { },
  };
  shadow(base);
  return I;
};

/* ======================= vario — Вариограмм ба кригинг ======================= */
EX.vario = (X) => {
  // Мэдэгдэх (нуугдмал) загвар: γ/σ² — C0 + (1 − C0)·f(h/a), анизотроп: an = a_max/a_min, az — гол чиглэл (хойдоос цагийн зүүгээр)
  const DS = {
    cu: { n: "Зэсийн агуулга (бага nugget, урт range)", u: "% Cu", t: "sph", c0: 0.1, a: 180, an: 1, az: 0, m: 0.5, sd: 0.16, tr: "n", d: 3 },
    au: { n: "Алт (өндөр nugget)", u: "г/т Au", t: "exp", c0: 0.55, a: 110, an: 1, az: 0, m: 1.4, sl: 0.75, tr: "l", d: 2 },
    coal: { n: "Нүүрсний давхаргын зузаан", u: "м", t: "gau", c0: 0.03, a: 260, an: 1, az: 0, m: 4.2, sd: 0.8, tr: "n", d: 2 },
    vein: { n: "Анизотроп судлын бүс", u: "г/т Au", t: "sph", c0: 0.15, a: 240, an: 4, az: 45, m: 2.2, sl: 0.5, tr: "l", d: 2 },
  };
  const MN = { sph: "Бөмбөрцөг", exp: "Экспоненциал", gau: "Гауссын" };
  const XL = 500, HMAX = 320, BW = 80; // талбай 500 × 500 м, вариограммын хамгийн их зай, өргөний хязгаар (м)
  const ds = () => DS[X.p.ds] || DS.cu;
  // анизотроп зай: (dx, dy) → гол чиглэлийн тэнхлэгт шилжүүлж бага тэнхлэгийг an дахин уртасгана
  const ahd = (dx, dy, az, an) => { const c = Math.cos(az * D2R), s = Math.sin(az * D2R), u = dx * s + dy * c, v = dx * c - dy * s; return Math.sqrt(u * u + (v * an) ** 2); };
  const gM = (dx, dy) => vgm(X.p.mt, ahd(dx, dy, +X.p.maz, +X.p.an), +X.p.c0, +X.p.c, +X.p.a);
  const sill = () => +X.p.c0 + +X.p.c;

  /* ---- өгөгдөл (Холецкийн нөхцөлгүй симуляц, мэдэгдэх загвар) ---- */
  let N = 0, PX, PY, PZ, zm = 0, zv = 1;
  function genData() {
    const D = ds(), n = +X.p.n, r = rng(hashS("vario|" + X.p.ds + "|" + X.p.smp + "|" + n)); N = n; PX = new Float64Array(n); PY = new Float64Array(n); PZ = new Float64Array(n);
    if (X.p.smp === "reg") { const k = Math.ceil(Math.sqrt(n)), st2 = XL / k; for (let i = 0; i < n; i++) { PX[i] = ((i % k) + 0.5) * st2 + (r() - 0.5) * st2 * 0.15; PY[i] = (Math.floor(i / k) + 0.5) * st2 + (r() - 0.5) * st2 * 0.15; } }
    else if (X.p.smp === "clu") { const cs = [0, 1, 2].map(() => [80 + r() * 340, 80 + r() * 340]); for (let i = 0; i < n; i++) { if (i < n * 0.6) { const c = cs[i % 3], a = r() * TAU, d = 45 * Math.sqrt(r()); PX[i] = c[0] + Math.cos(a) * d; PY[i] = c[1] + Math.sin(a) * d; } else { PX[i] = r() * XL; PY[i] = r() * XL; } } }
    else for (let i = 0; i < n; i++) { PX[i] = r() * XL; PY[i] = r() * XL; }
    // C_ij = 1 − γ(h_ij) (σ² = 1), L·Lᵀ = C
    const C = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { const v = i === j ? 1 : 1 - vgm(D.t, ahd(PX[i] - PX[j], PY[i] - PY[j], D.az, D.an), D.c0, 1 - D.c0, D.a); C[i * n + j] = v; }
    for (let j = 0; j < n; j++) { let s = C[j * n + j]; for (let k = 0; k < j; k++) s -= C[j * n + k] ** 2; const ljj = Math.sqrt(Math.max(s, 1e-10)); C[j * n + j] = ljj;
      for (let i = j + 1; i < n; i++) { let t = C[i * n + j]; for (let k = 0; k < j; k++) t -= C[i * n + k] * C[j * n + k]; C[i * n + j] = t / ljj; } }
    const w = Array.from({ length: n }, () => gss(r));
    for (let i = 0; i < n; i++) { let y = 0; for (let k = 0; k <= i; k++) y += C[i * n + k] * w[k]; PZ[i] = D.tr === "l" ? D.m * Math.exp(D.sl * y - D.sl * D.sl / 2) : Math.max(0, D.m + D.sd * y); }
    zm = mean(Array.from(PZ)); zv = sdv(Array.from(PZ)) ** 2;
  }

  /* ---- туршилтын вариограмм ---- */
  let EV = null;
  function expVar() {
    const lag = +X.p.lag, nl = Math.min(40, Math.floor(HMAX / lag)), g = new Float64Array(nl + 1), np = new Int32Array(nl + 1), hs = new Float64Array(nl + 1), omni = !!X.p.omni, th = +X.p.dir * D2R, tol = Math.cos(+X.p.tol * D2R), ux = Math.sin(th), uy = Math.cos(th);
    const pairs = []; // лаг бүрийн жишээ хосууд (3D-д гялбуулах)
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const dx = PX[j] - PX[i], dy = PY[j] - PY[i], h = Math.hypot(dx, dy); if (h < 1e-6) continue;
      const k = Math.round(h / lag); if (k < 1 || k > nl) continue;
      if (!omni) { const ca = Math.abs(dx * ux + dy * uy) / h; if (ca < tol) continue; const perp = Math.abs(dx * uy - dy * ux); if (perp > BW) continue; }
      const d = PZ[i] - PZ[j]; g[k] += d * d; np[k]++; hs[k] += h; if (pairs.length < 4000 && (np[k] < 30)) pairs.push([i, j, k]);
    }
    const out = []; for (let k = 1; k <= nl; k++) if (np[k]) out.push({ h: hs[k] / np[k], g: g[k] / (2 * np[k]) / zv, n: np[k] });
    EV = { pts: out, pairs, lag, omni, dir: +X.p.dir }; return EV;
  }
  // загварын муруй сонгосон чиглэлд (omni — 8 чиглэлийн дундаж)
  function modelCurve(dirDeg) {
    const out = []; for (let h = 0; h <= HMAX; h += 5) { let g = 0; if (dirDeg == null) { for (let k = 0; k < 8; k++) { const t = k * 22.5 * D2R; g += gM(h * Math.sin(t), h * Math.cos(t)); } g /= 8; } else { const t = dirDeg * D2R; g = gM(h * Math.sin(t), h * Math.cos(t)); } out.push([h, g]); } return out;
  }
  function autoFit() {
    if (!EV || EV.pts.length < 3) return false; let best = null;
    for (let a = 10; a <= 400; a += 5) {
      // γ = C0 + C·f(h/a) — жинтэй (N(h)) шугаман МНК, C0, C ≥ 0
      let s1 = 0, sf = 0, sff = 0, sg = 0, sfg = 0; const dd = EV.dir * D2R;
      for (const p of EV.pts) { const hx = EV.omni ? p.h : p.h, f = vgm(X.p.mt, EV.omni ? p.h : ahd(hx * Math.sin(dd), hx * Math.cos(dd), +X.p.maz, +X.p.an), 0, 1, a), w = p.n; s1 += w; sf += w * f; sff += w * f * f; sg += w * p.g; sfg += w * f * p.g; }
      const det = s1 * sff - sf * sf; let c0 = det ? (sg * sff - sf * sfg) / det : 0, c = det ? (s1 * sfg - sf * sg) / det : 0;
      if (c0 < 0) { c0 = 0; c = sff ? sfg / sff : 0; } if (c < 0) { c = 0; c0 = sg / s1; }
      let e = 0; for (const p of EV.pts) { const f = vgm(X.p.mt, EV.omni ? p.h : ahd(p.h * Math.sin(dd), p.h * Math.cos(dd), +X.p.maz, +X.p.an), 0, 1, a); e += p.n * (c0 + c * f - p.g) ** 2; }
      if (!best || e < best.e) best = { a, c0, c, e };
    }
    X.setParam("c0", +clamp(best.c0, 0, 1).toFixed(2)); X.setParam("c", +clamp(best.c, 0, 1.5).toFixed(2)); X.setParam("a", clamp(Math.round(best.a / 5) * 5, 10, 400)); return best;
  }

  /* ---- энгийн кригинг ---- */
  const KM = 17, Abuf = new Float64Array(KM * KM), Bbuf = new Float64Array(KM), nbI = new Int32Array(16), nbD = new Float64Array(16);
  function neigh(x, y, k, skip = -1) {
    let m = 0;
    for (let j = 0; j < N; j++) { if (j === skip) continue; const d2 = (PX[j] - x) ** 2 + (PY[j] - y) ** 2;
      if (m < k) { let q = m++; while (q > 0 && nbD[q - 1] > d2) { nbD[q] = nbD[q - 1]; nbI[q] = nbI[q - 1]; q--; } nbD[q] = d2; nbI[q] = j; }
      else if (d2 < nbD[k - 1]) { let q = k - 1; while (q > 0 && nbD[q - 1] > d2) { nbD[q] = nbD[q - 1]; nbI[q] = nbI[q - 1]; q--; } nbD[q] = d2; nbI[q] = j; } }
    return m;
  }
  function okAt(x, y, skip = -1) {
    const k = +X.p.nk, m = neigh(x, y, k, skip), n = m + 1;
    for (let a = 0; a < m; a++) { const ia = nbI[a]; for (let b = 0; b < m; b++) { const ib = nbI[b]; Abuf[a * n + b] = a === b ? 0 : gM(PX[ia] - PX[ib], PY[ia] - PY[ib]); } Abuf[a * n + m] = 1; Abuf[m * n + a] = 1; Bbuf[a] = gM(PX[ia] - x, PY[ia] - y); }
    Abuf[m * n + m] = 0; Bbuf[m] = 1; const g0 = Array.from(Bbuf.subarray(0, m));
    const sol = gsolve(Abuf, Bbuf, n); if (!sol) return null;
    let z = 0, s2 = 0; const lam = []; for (let a = 0; a < m; a++) { z += sol[a] * PZ[nbI[a]]; s2 += sol[a] * g0[a]; lam.push([nbI[a], sol[a]]); }
    s2 += sol[m]; return { z, s2: Math.max(0, s2), mu: sol[m], lam };
  }
  function idwAt(x, y, skip = -1) { const m = neigh(x, y, +X.p.nk, skip); let sw = 0, sz = 0; for (let a = 0; a < m; a++) { const w = 1 / Math.max(nbD[a], 1); sw += w; sz += w * PZ[nbI[a]]; } return sz / sw; }
  function xval() {
    const e = [], z = [], zs = [], ss = [], ei = []; for (let i = 0; i < N; i++) { const r = okAt(PX[i], PY[i], i); if (!r) continue; e.push(r.z - PZ[i]); z.push(PZ[i]); zs.push(r.z); ss.push(r.s2 * zv); ei.push(idwAt(PX[i], PY[i], i) - PZ[i]); }
    const me = mean(e), msse = mean(e.map((v, i) => v * v / Math.max(ss[i], 1e-12))), mz = mean(zs), slope = zs.reduce((s, v, i) => s + (v - mz) * (z[i] - mean(z)), 0) / zs.reduce((s, v) => s + (v - mz) ** 2, 0);
    return { me, msse, slope, r: corr(zs, z), rmse: Math.sqrt(mean(e.map((v) => v * v))), rmseI: Math.sqrt(mean(ei.map((v) => v * v))), meI: mean(ei), pts: zs.map((v, i) => [z[i], v]) };
  }

  /* ---- 3D: газрын зургийн ширээ, багана, гадаргуу ---- */
  const TW = 6.4, TX0 = -3.75, TZ0 = 0.15, K = TW / XL, K2 = 3.3 / XL, VX0 = 2.35, VZ0 = 0.95;
  const mx = (x) => TX0 - TW / 2 + x * K, mz = (y) => TZ0 + TW / 2 - y * K, vx = (x) => VX0 - 1.65 + x * K2, vz = (y) => VZ0 + 1.65 - y * K2;
  const [gcv, gc] = canvas(512, 512); gc.fillStyle = "#f8fafc"; gc.fillRect(0, 0, 512, 512); gc.strokeStyle = "#cbd5e1"; gc.lineWidth = 1; for (let i = 0; i <= 10; i++) { gc.beginPath(); gc.moveTo(i * 51.2, 0); gc.lineTo(i * 51.2, 512); gc.moveTo(0, i * 51.2); gc.lineTo(512, i * 51.2); gc.stroke(); }
  gc.fillStyle = "#334155"; gc.font = F(18, 800); gc.fillText("N ↑", 470, 26); gc.font = F(13, 600); for (let i = 0; i <= 5; i++) gc.fillText(String(i * 100), i * 102.4 + 2, 506);
  const table = X.rbox(TW + 0.3, 0.08, TW + 0.3, 0.04, "#475569", { r: 0.5 }); X.add(table, TX0, 0, TZ0);
  const sheet = new T.Mesh(new T.PlaneGeometry(TW, TW), own(X, "#ffffff", { r: 0.9, map: ctex(gcv) })); sheet.rotation.x = -Math.PI / 2; X.add(sheet, TX0, 0.085, TZ0);
  X.tag(table, "Дээжийн байршлын ширээ 500 × 500 м (1 дм ≈ 78 м): баганын өндөр/өнгө — агуулга; товшиж үнэлэх цэгээ сонгоно");
  const LUT = Array.from({ length: 64 }, (_, i) => X.col(ramp(i / 63))), lutI = (t) => LUT[clamp(Math.round(fin(t) * 63), 0, 63)];
  const postG = keepGeo(new T.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0)), posts = new T.InstancedMesh(postG, own(X, "#ffffff", { r: 0.5 }), 300); posts.frustumCulled = false; posts.castShadow = true; X.g.add(posts);
  posts.setColorAt(0, LUT[0]); X.tag(posts, "Дээжийн багана: өндөр ∝ агуулга");
  const NPL = 120, pairM = basic(X, { c: "#f43f5e", op: 0.9 }), pairL = new T.InstancedMesh(keepGeo(new T.CylinderGeometry(0.012, 0.012, 1, 5).translate(0, 0.5, 0)), pairM, NPL); pairL.frustumCulled = false; pairL.count = 0; X.g.add(pairL);
  const nbL = new T.InstancedMesh(keepGeo(new T.CylinderGeometry(0.014, 0.014, 1, 5).translate(0, 0.5, 0)), X.mat("#0f172a"), 16); nbL.frustumCulled = false; nbL.count = 0; X.g.add(nbL);
  const wl = Array.from({ length: 16 }, () => { const l = X.label("", [0, 0, 0]); l.show(false); return l; });
  // үнэлэх цэг (курсор)
  const pin = new T.Group(); const pr = X.cyl(0.025, 0.025, 1.5, "#dc2626"); pin.add(pr); const ph = X.sphere(0.09, "#dc2626"); ph.position.y = 1.55; pin.add(ph); const pb = X.cyl(0.12, 0.12, 0.02, "#dc2626"); pin.add(pb); X.g.add(pin);
  X.tag(pin, "Үнэлэх цэг x₀ (ширээн дээр товшиж зөөнө)");
  // хос сонгох луужин: чиглэл, өнцгийн хүлцэл
  const comp = new T.Group(); X.add(comp, TX0, 0.1, TZ0);
  const ringC = new T.Mesh(new T.TorusGeometry(TW * 0.47, 0.02, 6, 64), X.mat("#0f766e", { r: 0.4 })); ringC.rotation.x = -Math.PI / 2; comp.add(ringC);
  const wedgeM = basic(X, { c: "#14b8a6", op: 0.16, side: true }); let wedge = null;
  const arrow = new T.Group(); comp.add(arrow); const shaft = X.box(0.05, 0.02, TW * 0.44, "#0f766e"); shaft.position.z = -TW * 0.22; arrow.add(shaft); const tipA = X.cyl(0, 0.12, 0.25, "#0f766e"); tipA.rotation.x = -Math.PI / 2; tipA.position.z = -TW * 0.44; arrow.add(tipA);
  X.tag(comp, "Лаг-зайн луужин: чиглэл θ, өнцгийн хүлцэл ±Δθ (хосыг сонгох конус)");
  function buildWedge() {
    if (wedge) { comp.remove(wedge); wedge.geometry.dispose(); }
    const R = TW * 0.47, tl = +X.p.tol * D2R, g = new T.BufferGeometry(), pos = []; const omni = !!X.p.omni, th = +X.p.dir * D2R;
    const fan = (c, half) => { const n = 24; for (let i = 0; i < n; i++) { const a0 = c - half + 2 * half * i / n, a1 = c - half + 2 * half * (i + 1) / n; pos.push(0, 0, 0, Math.sin(a1) * R, 0, -Math.cos(a1) * R, Math.sin(a0) * R, 0, -Math.cos(a0) * R); } };
    if (omni) fan(0, Math.PI); else { fan(th, tl); fan(th + Math.PI, tl); }
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); wedge = new T.Mesh(g, wedgeM); wedge.position.y = 0.01; comp.add(wedge); arrow.rotation.y = -th; arrow.visible = !omni;
  }
  // кригингийн гадаргуу (40 × 40) ба дисперсийн гадаргуу
  const NG = 40, sgeo = new T.PlaneGeometry(TW, TW, NG - 1, NG - 1); sgeo.rotateX(-Math.PI / 2); sgeo.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(NG * NG * 3), 3));
  const surfM = own(X, "#ffffff", { r: 0.6, vc: true, op: 0.62, side: true }), surf = new T.Mesh(sgeo, surfM); X.add(surf, TX0, 0, TZ0); surf.visible = false; surf.renderOrder = 3;
  X.tag(surf, "Кригингийн гадаргуу z*(x) — 40 × 40 тор, хөдөлгөөнт хөршлөл");
  const vtab = X.rbox(3.6, 0.08, 3.6, 0.04, "#475569", { r: 0.5 }); X.add(vtab, VX0, 0, VZ0);
  const vgeo = new T.PlaneGeometry(3.3, 3.3, NG - 1, NG - 1); vgeo.rotateX(-Math.PI / 2); vgeo.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(NG * NG * 3).fill(0.9), 3));
  const vsurf = new T.Mesh(vgeo, own(X, "#ffffff", { r: 0.7, vc: true, side: true })); X.add(vsurf, VX0, 0.09, VZ0);
  const vdots = new T.InstancedMesh(keepGeo(new T.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0)), X.mat("#0f172a"), 300); vdots.frustumCulled = false; X.g.add(vdots);
  X.tag(vtab, "Кригингийн дисперсийн зураг σ²_OK — зөвхөн дээжийн байршлаас хамаарна (агуулгаас үл хамаарна): сийрэг хэсэг улаан");
  const vlbl = X.label("σ²_OK зураг", [VX0, 0.5, VZ0 - 1.9]);
  const bd = board(X, 3.6, 2.6, { px: 1024, y: 0.55 }); X.add(bd.g, 6.05, 0, -1.55, -0.38);
  X.tag(bd.g, "Дэлгэц: туршилтын вариограмм (цэгийн хэмжээ ∝ хосын тоо), загвар, босго; кригингийн систем");
  // ширээг товших хавтангууд
  const NT = 16, tileG = new T.PlaneGeometry(TW / NT, TW / NT), tileM = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }); tileG.rotateX(-Math.PI / 2);
  for (let i = 0; i < NT; i++) for (let j = 0; j < NT; j++) { const t = new T.Mesh(tileG, tileM); t.position.set(TX0 - TW / 2 + (i + 0.5) * TW / NT, 0.11, TZ0 - TW / 2 + (j + 0.5) * TW / NT); t.userData.mx = (i + 0.5) * XL / NT; t.userData.my = XL - (j + 0.5) * XL / NT; X.tag(t, "Ширээ — товшиж үнэлэх цэгийг сонгоно", pickTile); X.g.add(t); }

  /* ---- төлөв ---- */
  let st = "idle", job = null, cur = [250, 250], KR = null, MAP = null, XV = null, IDW = null, chartK = "v", lagSel = 1;
  const nz = (z) => { const D = ds(), lo = D.tr === "l" ? 0 : Math.max(0, D.m - 3 * D.sd), hi = D.tr === "l" ? D.m * Math.exp(2.2 * D.sl) : D.m + 3 * D.sd; return clamp((z - lo) / (hi - lo), 0, 1); };
  function drawPosts() {
    for (let i = 0; i < N; i++) { const t = nz(PZ[i]); _p.set(mx(PX[i]), 0.09, mz(PY[i])); _q.identity(); _s.set(0.045, 0.08 + 1.25 * t, 0.045); _m4.compose(_p, _q, _s); posts.setMatrixAt(i, _m4); posts.setColorAt(i, lutI(t));
      _p.set(vx(PX[i]), 0.095, vz(PY[i])); _s.set(0.022, 0.03, 0.022); _m4.compose(_p, _q, _s); vdots.setMatrixAt(i, _m4); }
    posts.count = N; vdots.count = N; posts.instanceMatrix.needsUpdate = vdots.instanceMatrix.needsUpdate = true; if (posts.instanceColor) posts.instanceColor.needsUpdate = true;
  }
  function placePin() { pin.position.set(mx(cur[0]), 0.09, mz(cur[1])); }
  function showKrige() {
    let n = 0; wl.forEach((l) => l.show(false));
    if (KR) KR.lam.forEach(([j, w], a) => { if (n >= 16) return; seg(_o, mx(cur[0]), 0.12, mz(cur[1]), mx(PX[j]), 0.12, mz(PY[j])); _o.updateMatrix(); nbL.setMatrixAt(n, _o.matrix);
      wl[a].set(`λ=${w.toFixed(3)}`); wl[a].pos = [mx(PX[j]), 0.2 + 1.25 * nz(PZ[j]) + 0.15, mz(PY[j])]; wl[a].show(true); n++; });
    nbL.count = n; nbL.instanceMatrix.needsUpdate = true;
  }
  const _o = new T.Object3D();
  function krigeMap() {
    const ze = new Float32Array(NG * NG), sv = new Float32Array(NG * NG); let smax = 0;
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const x = i / (NG - 1) * XL, y = XL - j / (NG - 1) * XL, r = okAt(x, y); ze[j * NG + i] = r ? r.z : zm; sv[j * NG + i] = r ? r.s2 : sill(); smax = Math.max(smax, sv[j * NG + i]); }
    MAP = { ze, sv, smax }; applyMap();
  }
  function applyMap() {
    if (!MAP) { surf.visible = false; return; }
    const p = sgeo.attributes.position, c = sgeo.attributes.color, vc = vgeo.attributes.color, vp = vgeo.attributes.position, smx = Math.max(MAP.smax, 1e-6);
    for (let k = 0; k < NG * NG; k++) { const t = nz(MAP.ze[k]); p.setY(k, 0.1 + 1.25 * t + 0.02); const cc = lutI(t); c.setXYZ(k, cc.r, cc.g, cc.b);
      const tv = MAP.sv[k] / smx, cv = lutI(0.15 + 0.85 * tv); vc.setXYZ(k, cv.r, cv.g, cv.b); vp.setY(k, 0.25 * tv); }
    p.needsUpdate = c.needsUpdate = vc.needsUpdate = vp.needsUpdate = true; sgeo.computeVertexNormals(); vgeo.computeVertexNormals(); surf.visible = true;
  }
  function setChart(k) {
    chartK = k; const D = ds();
    if (k === "v") { X.chartCfg({ x: "Лаг h, м", y: "γ(h) / σ²", type: "line", xr: [0, HMAX], yr: null, lines: [{ y: sill(), n: "Босго C₀ + C", c: "#94a3b8" }, { y: 1, n: "σ² (өгөгдөл)", c: "#e2e8f0" }], series: [{ n: "Туршилтын γ(h)", c: "#e11d48", type: "scatter" }, { n: `Загвар (${MN[X.p.mt]})`, c: "#2563eb" }] }); plotV(); }
    else if (k === "h") { const h = lagSel * +X.p.lag; X.chartCfg({ x: `z(x), ${D.u}`, y: `z(x + h), h ≈ ${h} м`, type: "scatter", xr: null, yr: null, lines: [], series: [{ n: "Хос", c: "#7c3aed", type: "scatter" }, { n: "1 : 1", c: "#94a3b8", type: "line" }] });
      const P = EV ? EV.pairs.filter((q) => q[2] === lagSel).map(([i, j]) => [PZ[i], PZ[j]]) : []; X.plotSet(0, P); const mm = P.length ? Math.max(...P.flat()) : 1; X.plotSet(1, [[0, 0], [mm, mm]]); }
    else { X.chartCfg({ x: `Бодит z, ${D.u}`, y: `Кригинг z* (leave-one-out), ${D.u}`, type: "scatter", xr: null, yr: null, lines: [], series: [{ n: "Хөндлөн шалгалт", c: "#0891b2", type: "scatter" }, { n: "1 : 1", c: "#94a3b8", type: "line" }] });
      if (XV) { X.plotSet(0, XV.pts); const mm = Math.max(...XV.pts.flat()); X.plotSet(1, [[0, 0], [mm, mm]]); } }
  }
  function plotV() { X.plotSet(0, EV ? EV.pts.map((p) => [+p.h.toFixed(1), +p.g.toFixed(4)]) : []); X.plotSet(1, modelCurve(EV && !EV.omni ? EV.dir : null)); }
  function drawBoard() {
    const D = ds(), key = [X.p.ds, X.p.n, X.p.smp, X.p.mt, X.p.c0, X.p.c, X.p.a, X.p.an, X.p.maz, EV ? EV.lag + "/" + EV.omni + "/" + EV.dir + "/" + X.p.tol : "-", KR ? KR.z : "-", XV ? XV.me : "-", cur.join(","), X.p.nk].join("|");
    redraw(bd.scr, key, (c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); txt(c, `Семивариограмм · ${D.n}`, 16, 22, { f: F(19, 800) });
      const S = []; if (EV) S.push({ pts: EV.pts.map((p) => [p.h, p.g, clamp(Math.sqrt(p.n / 60), 0.5, 2.2)]), c: "#e11d48", dots: 5, line: false });
      S.push({ pts: modelCurve(EV && !EV.omni ? EV.dir : null), c: "#2563eb", w: 3 });
      if (+X.p.an > 1) { S.push({ pts: modelCurve(+X.p.maz), c: "#16a34a", w: 2, dash: [6, 4] }); S.push({ pts: modelCurve(+X.p.maz + 90), c: "#f59e0b", w: 2, dash: [6, 4] }); }
      gplot(c, 6, 40, W - 12, 400, S, { fs: 15, xr: [0, HMAX], yr: [0, Math.max(1.3, sill() * 1.15)], xl: "h, м", yl: "γ(h)/σ²", lines: [{ y: sill(), n: `C₀ + C = ${nf(sill(), 2)}`, c: "#64748b" }, { x: +X.p.a, n: `a = ${X.p.a} м`, c: "#2563eb" }] });
      const nr = sill() ? +X.p.c0 / sill() * 100 : 0;
      txt(c, `${MN[X.p.mt]}: C₀ = ${nf(+X.p.c0, 2)}, C = ${nf(+X.p.c, 2)}, a = ${X.p.a} м, a_max/a_min = ${X.p.an} (${X.p.maz}°) · C₀/(C₀+C) = ${nf(nr, 0)} % ${nr < 25 ? "(бага)" : nr > 50 ? "(өндөр)" : "(дунд)"}`, 16, 466, { f: F(15, 700), c: "#334155" });
      txt(c, EV ? `Лаг ${EV.lag} м · ${EV.omni ? "бүх чиглэл" : `θ = ${EV.dir}° ± ${X.p.tol}°, өргөн ≤ ${BW} м`} · хос ${EV.pts.reduce((s, p) => s + p.n, 0)} (лаг бүрт ≥ 30 хэрэгтэй: ${EV.pts.filter((p) => p.n < 30).length} лаг дутуу)` : "«Вариограмм тооцох»-ыг дарна уу", 16, 494, { f: F(15, 600), c: "#475569" });
      if (KR) { const w = KR.lam.map(([, l]) => l), neg = w.filter((v) => v < 0).length;
        txt(c, `Кригинг x₀ = (${Math.round(cur[0])}, ${Math.round(cur[1])}) м: z* = ${nf(KR.z, D.d)} ${D.u}, σ_OK = ${nf(Math.sqrt(KR.s2 * zv), D.d)}, μ = ${nf(KR.mu, 4)}, Σλ = ${nf(w.reduce((s, v) => s + v, 0), 3)}${neg ? `, сөрөг жин ${neg}` : ""}`, 16, 530, { f: F(15, 800), c: "#0f172a" });
        const bw = (W - 40) / w.length; w.forEach((v, i) => { const hh = v * 120; c.fillStyle = v < 0 ? "#dc2626" : "#2563eb"; c.fillRect(20 + i * bw + 3, 680 - Math.max(0, hh), bw - 6, Math.abs(hh)); txt(c, nf(v, 2), 20 + i * bw + bw / 2, 694, { f: F(12, 600), a: "center", b: "top", c: "#475569" }); });
        c.strokeStyle = "#94a3b8"; c.beginPath(); c.moveTo(20, 680); c.lineTo(W - 20, 680); c.stroke(); txt(c, "λᵢ (ойроос алс руу)", 20, 552 + 10, { f: F(13, 600), c: "#64748b" }); }
      if (XV) txt(c, `Хөндлөн шалгалт: ME = ${nfs(XV.me, D.d + 1)}, MSSE = ${nf(XV.msse, 2)}, налалт = ${nf(XV.slope, 2)}, r = ${nf(XV.r, 2)} · RMSE OK ${nf(XV.rmse, D.d)} vs IDW² ${nf(XV.rmseI, D.d)}`, 16, H - 22, { f: F(15, 700), c: Math.abs(XV.msse - 1) < 0.3 ? "#166534" : "#b91c1c" });
    });
  }
  function doKrige() { KR = okAt(cur[0], cur[1]); IDW = idwAt(cur[0], cur[1]); showKrige(); drawBoard(); }
  function pickTile(o) { if (st !== "idle") return; cur = [o.userData.mx, o.userData.my]; placePin(); if (KR) doKrige(); else drawBoard(); X.sync(); }
  function refreshModel() { if (chartK === "v") plotV(); if (KR) doKrige(); if (MAP) krigeMap(); XV = null; drawBoard(); }

  const I = {
    title: "Геостатистик: туршилтын вариограмм, загвар тааруулах (nugget, sill, range), анизотроп, энгийн кригинг, хөндлөн шалгалт",
    goal: "Орон зайн өгөгдлөөс <b>туршилтын семивариограмм</b>-ыг алхам, чиглэл, хүлцлийг сонгон тооцоолж бөмбөрцөг/экспоненциал/Гауссын <b>загвар тааруулах</b> (бөөмийн нөлөө, босго, нөлөөний зай), чиглэлийн анизотропыг тогтоох; <b>энгийн кригинг</b>-ийн системийг бодож жин, үнэлгээ, <b>кригингийн дисперс</b>-ийг гарган IDW-тэй харьцуулах; хөндлөн шалгалтаар (leave-one-out) загварыг баталгаажуулах.",
    kit: ["Геостатистикийн программ (GSLIB/Isatis/SGeMS төрлийн)", "Композит өгөгдлийн сан (X, Y, Z, агуулга)", "Вариограммын цаас", "Матрицын тооцоолуур"],
    theory: "<p><b>Семивариограмм:</b> γ(h) = (1 / 2N(h))·Σ[z(x<sub>i</sub>) − z(x<sub>i</sub> + h)]²; лаг h, зайн хүлцэл ±h/2, өнцгийн хүлцэл ±22.5°, өргөний хязгаар; лаг бүрт N(h) ≥ 30 хос хэрэгтэй. Энд γ-г өгөгдлийн дисперс σ²-д хуваасан (стандартчилсан, босго ≈ 1).</p>" +
      "<p><b>Загварууд:</b> бөмбөрцөг γ = C<sub>0</sub> + C·[1.5(h/a) − 0.5(h/a)³] (h ≤ a), h &gt; a үед C<sub>0</sub> + C; экспоненциал γ = C<sub>0</sub> + C·(1 − e<sup>−3h/a</sup>); Гауссын γ = C<sub>0</sub> + C·(1 − e<sup>−3h²/a²</sup>). Бөөмийн нөлөөний харьцаа C<sub>0</sub>/(C<sub>0</sub> + C): &lt; 25 % бага, &gt; 50–75 % өндөр (алт). Босго ≈ өгөгдлийн дисперс. <b>Геометрийн анизотроп:</b> нөлөөний зайн эллипс a<sub>max</sub>/a<sub>min</sub>, азимут; цооногийн дагуух вариограмм бөөмийн нөлөөг өгнө. Ковариац C(h) = босго − γ(h).</p>" +
      "<p><b>Энгийн кригинг:</b> [Γ 1; 1ᵀ 0]·[λ; μ] = [γ<sub>0</sub>; 1]; z* = Σλ<sub>i</sub>·z<sub>i</sub>; σ²<sub>OK</sub> = Σλ<sub>i</sub>·γ(x<sub>i</sub>, x<sub>0</sub>) + μ. Шинж: яг интерполятор, хаалтын нөлөө (screen effect), кластержсан дээж жингээ хуваана, сөрөг жин байж болно, жин нь агуулгаас үл хамаарна — σ²<sub>OK</sub> зөвхөн байршлаас хамаарна. IDW: λ<sub>i</sub> ∝ 1/d<sub>i</sub><sup>2</sup> — алдааны үнэлгээгүй.</p>" +
      "<p><b>Хөндлөн шалгалт</b> (leave-one-out): дундаж алдаа ME ≈ 0, стандартчилсан квадрат алдааны дундаж MSSE ≈ 1, бодит утгын үнэлгээн дээрх регрессийн налалт ≈ 1. Лог-нормал өгөгдөлд логарифм эсвэл хэвийн оноо (normal score)-ны вариограмм; пропорциональ нөлөө.</p>",
    safety: "Тооцооллын ажил — тусгай аюулгүй ажиллагаагүй; үр дүнг геологийн утгаар шалгах.",
    steps: ["Өгөгдлийн гистограмм, байршлын зургийг үзэж хэт утгыг шалгана", "Алхам, хүлцлийг сонгож бүх чиглэлийн вариограмм тооцоолно", "Чиглэлээр тооцож анизотропыг тодорхойлно", "Загварын төрөл, C0, C, a-г тааруулна", "Сонгосон цэгт кригингийн жин, үнэлгээ, дисперсийг бодож IDW-тэй харьцуулна", "Хөндлөн шалгалтаар загварыг үнэлнэ"],
    params: [
      { k: "ds", n: "Өгөгдөл", opts: Object.entries(DS).map(([k, v]) => [k, v.n]), v: "cu" },
      { k: "n", n: "Дээжийн тоо", min: 30, max: 300, step: 10, v: 120 },
      { k: "smp", n: "Дээжлэлт", opts: [["reg", "Тогтмол тор"], ["rnd", "Санамсаргүй"], ["clu", "Кластержсан"]], v: "rnd" },
      { k: "lag", n: "Лаг (алхам)", u: "м", min: 5, max: 100, step: 5, v: 25 },
      { k: "omni", n: "Бүх чиглэлийн (omni)", bool: true, v: true },
      { k: "dir", n: "Чиглэл θ (хойдоос)", u: "°", min: 0, max: 180, step: 5, v: 0 },
      { k: "tol", n: "Өнцгийн хүлцэл ±Δθ", u: "°", min: 10, max: 90, step: 2.5, v: 22.5 },
      { k: "mt", n: "Загвар", opts: Object.entries(MN).map(([k, v]) => [k, v]), v: "sph" },
      { k: "c0", n: "Бөөмийн нөлөө C₀ (/σ²)", min: 0, max: 1, step: 0.01, v: 0.2 },
      { k: "c", n: "Бүтцийн босго C (/σ²)", min: 0, max: 1.5, step: 0.01, v: 0.8 },
      { k: "a", n: "Нөлөөний зай a", u: "м", min: 10, max: 400, step: 5, v: 150 },
      { k: "an", n: "Анизотроп a_max/a_min", min: 1, max: 5, step: 0.1, v: 1 },
      { k: "maz", n: "Гол чиглэл (загвар)", u: "°", min: 0, max: 180, step: 5, v: 0 },
      { k: "nk", n: "Хөршийн тоо", min: 3, max: 16, step: 1, v: 8 },
    ],
    actions: [{ k: "vario", n: "Вариограмм тооцох", icon: "play", pri: true }, { k: "fit", n: "Автомат тааруулах", icon: "search" }, { k: "pairs", n: "Хос харах (h-scatter)", icon: "eye" }, { k: "krige", n: "Курсорт кригинг", icon: "plus" }, { k: "map", n: "Кригингийн зураг", icon: "eye" }, { k: "xval", n: "Хөндлөн шалгалт", icon: "search" }, { k: "idw", n: "IDW-тэй харьцуулах", icon: "flask" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Лаг h, м", y: "γ(h) / σ²", type: "line", series: [{ n: "Туршилтын γ(h)", c: "#e11d48", type: "scatter" }, { n: "Загвар", c: "#2563eb" }] },
    cols: ["Lag, м", "Хосын тоо", "γ(h)", "Загвар γ"],
    view: { pos: [-1.2, 10.8, 13.4], target: [-1.1, 0.4, 0.2] },
    reset() {
      st = "idle"; job = null; EV = null; KR = null; MAP = null; XV = null; IDW = null; cur = [250, 250]; surf.visible = false; pairL.count = 0; nbL.count = 0;
      genData(); drawPosts(); placePin(); buildWedge(); showKrige(); vgeo.attributes.color.array.fill(0.85); vgeo.attributes.color.needsUpdate = true; setChart("v"); drawBoard(); X.result(null);
    },
    onParam(k) {
      if (k === "ds" || k === "n" || k === "smp") { if (k === "ds") { const D = ds(); X.setParam("an", 1); X.setParam("maz", D.az); } I.reset(); return; }
      if (k === "lag" || k === "omni" || k === "dir" || k === "tol") { buildWedge(); if (EV) { expVar(); setChart("v"); } drawBoard(); return; }
      if (k === "mt" || k === "c0" || k === "c" || k === "a" || k === "an" || k === "maz") { refreshModel(); return; }
      if (k === "nk") { if (KR) doKrige(); if (MAP) krigeMap(); XV = null; drawBoard(); }
    },
    onAction(k) {
      if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
      const D = ds();
      if (k === "vario") { expVar(); st = "anim"; job = { k: "vario", t: 0, dur: 2.6 }; X.step(0); }
      else if (k === "fit") { if (!EV) { X.note("Эхлээд туршилтын вариограмм тооцоолно", true); return; } const b = autoFit(); if (!b) { X.note("Хангалттай лаг алга", true); return; } refreshModel(); setChart("v"); X.step(3); X.note(`Тааруулав (жинтэй МНК, N(h)): C₀ = ${nf(b.c0, 2)}, C = ${nf(b.c, 2)}, a = ${b.a} м`); }
      else if (k === "pairs") { if (!EV) { X.note("Эхлээд вариограмм тооцоолно", true); return; } lagSel = lagSel % Math.min(4, EV.pts.length) + 1; setChart("h"); X.note(`h-scatter: h ≈ ${lagSel * +X.p.lag} м — h өсөх тусам үүл тархана (γ ихэснэ). Дахин дарвал дараагийн лаг`); }
      else if (k === "krige") { doKrige(); X.step(4); if (KR) X.note(`z* = ${nf(KR.z, D.d)} ${D.u}, σ_OK = ${nf(Math.sqrt(KR.s2 * zv), D.d)}; IDW² = ${nf(IDW, D.d)} — жин нь агуулгаас үл хамаарна`); }
      else if (k === "map") { st = "anim"; job = { k: "map", t: 0, dur: 1.4 }; krigeMap(); surf.visible = true; }
      else if (k === "xval") { XV = xval(); setChart("x"); drawBoard(); X.step(5); X.note(`ME = ${nfs(XV.me, D.d + 1)}, MSSE = ${nf(XV.msse, 2)} ${Math.abs(XV.msse - 1) < 0.3 ? "✓ ≈ 1" : XV.msse > 1 ? "✗ > 1 — дисперсийг дутуу үнэлсэн (C₀ эсвэл босго бага?)" : "✗ < 1 — дисперсийг хэт үнэлсэн"}, налалт ${nf(XV.slope, 2)}`, Math.abs(XV.msse - 1) >= 0.3); }
      else if (k === "idw") { if (!XV) XV = xval(); if (!KR) doKrige(); drawBoard(); X.note(`x₀: OK ${nf(KR?.z, D.d)} vs IDW² ${nf(IDW, D.d)} ${D.u}; LOO RMSE: OK ${nf(XV.rmse, D.d)} vs IDW² ${nf(XV.rmseI, D.d)} (ME ${nfs(XV.meI, D.d + 1)})${X.p.smp === "clu" ? " — кластерт IDW хазайлттай" : ""}`); }
      else if (k === "rec") {
        if (!EV) { X.note("Бүртгэх вариограмм алга", true); return; } X.clearRows(); const dd = EV.omni ? null : EV.dir;
        EV.pts.forEach((p) => { const t = dd == null ? modelCurve(null).find((q) => q[0] >= p.h)?.[1] : gM(p.h * Math.sin(dd * D2R), p.h * Math.cos(dd * D2R)); X.row([+p.h.toFixed(1), p.n, +p.g.toFixed(3), t != null ? +t.toFixed(3) : "—"]); });
        X.result(`<b>${D.n}</b>, n = ${N} (${{ reg: "тогтмол тор", rnd: "санамсаргүй", clu: "кластержсан" }[X.p.smp]}), x̄ = ${nf(zm, D.d)} ${D.u}, σ² = ${nf(zv, D.d + 1)}. Загвар: <b>${MN[X.p.mt]}, C₀ = ${nf(+X.p.c0, 2)}σ², C = ${nf(+X.p.c, 2)}σ², a = ${X.p.a} м</b>${+X.p.an > 1 ? `, анизотроп ${X.p.an} (${X.p.maz}°)` : ""}. ` +
          (XV ? `Хөндлөн шалгалт: ME ${nfs(XV.me, D.d + 1)}, MSSE <b>${nf(XV.msse, 2)}</b>, налалт ${nf(XV.slope, 2)}, r ${nf(XV.r, 2)}; RMSE OK ${nf(XV.rmse, D.d)} vs IDW² ${nf(XV.rmseI, D.d)}. ` : "") +
          `Өгөгдлийг үүсгэсэн (нуугдмал) загвар: ${MN[D.t]}, C₀/σ² ≈ ${D.c0}, a = ${D.a} м${D.an > 1 ? `, a_max/a_min = ${D.an} (${D.az}°)` : ""} — тааруулсан загвараа үүнтэй харьцуулна уу.`);
        X.sync();
      }
    },
    tick(dt, t) {
      if (st === "anim" && job) {
        job.t += dt; const u = clamp(job.t / job.dur, 0, 1);
        if (job.k === "vario" && EV) { const nl = Math.max(1, EV.pts.length), kk = Math.min(nl, 1 + Math.floor(u * nl)); comp.rotation.y = EV.omni ? -t * 1.5 : 0;
          if (Math.floor(job.t * 10) !== Math.floor((job.t - dt) * 10)) { let n = 0; const P = EV.pairs.filter((q) => q[2] === kk);
            for (const [i, j] of P) { if (n >= NPL) break; seg(_o, mx(PX[i]), 0.1 + 1.25 * nz(PZ[i]), mz(PY[i]), mx(PX[j]), 0.1 + 1.25 * nz(PZ[j]), mz(PY[j])); _o.updateMatrix(); pairL.setMatrixAt(n++, _o.matrix); }
            pairL.count = n; pairL.instanceMatrix.needsUpdate = true; X.plotSet(0, EV.pts.slice(0, kk).map((p) => [+p.h.toFixed(1), +p.g.toFixed(4)])); }
          pairM.opacity = 0.5 + 0.4 * Math.sin(t * 20); }
        if (job.k === "map") { surfM.opacity = 0.62 * ease(u); }
        if (u >= 1) {
          const k = job.k; job = null; st = "idle";
          if (k === "vario") { pairL.count = 0; comp.rotation.y = 0; setChart("v"); drawBoard(); X.step(EV.omni ? 1 : 2); const lo = EV.pts.filter((p) => p.n < 30).length; X.note(`${EV.pts.length} лаг, ${EV.pts.reduce((s, p) => s + p.n, 0)} хос${lo ? ` — ${lo} лагт N(h) < 30 (найдваргүй)` : ""}${+X.p.lag < 10 ? " · лаг хэт жижиг → шуугиантай" : +X.p.lag > 70 ? " · лаг хэт том → нөлөөний зай алдагдана" : ""}`, lo > EV.pts.length / 2); }
          if (k === "map") { surfM.opacity = 0.62; drawBoard(); X.note(`40 × 40 кригингийн зураг; σ²_OK хамгийн их ${nf(MAP.smax, 2)}σ² — дээж сийрэг хэсэгт`); }
          X.sync();
        }
      }
    },
    read() {
      const D = ds(), sl = sill(), w = KR ? KR.lam.reduce((s, [, v]) => s + v, 0) : NaN;
      return [["Дундаж / дисперс / CV", `${nf(zm, D.d)} / ${nf(zv, D.d + 1)} / ${nf(Math.sqrt(zv) / zm, 2)}`], ["C₀, C, a", `${nf(+X.p.c0, 2)}, ${nf(+X.p.c, 2)}, ${X.p.a} м`], ["Бөөмийн нөлөө C₀/(C₀+C)", sl ? nf(+X.p.c0 / sl * 100, 0) : "—", "%"],
        ["Анизотроп", +X.p.an > 1 ? `${X.p.an} : 1 (${X.p.maz}°)` : "изотроп"], ["Σλ / μ", KR ? `${nf(w, 3)} / ${nf(KR.mu, 4)}` : "—"], ["z* (кригинг)", KR ? nf(KR.z, D.d) : "—", D.u], ["σ_OK", KR ? nf(Math.sqrt(KR.s2 * zv), D.d) : "—", D.u],
        ["IDW² үнэлгээ", IDW != null ? nf(IDW, D.d) : "—", D.u], ["Хөндлөн: ME / MSSE", XV ? `${nfs(XV.me, D.d + 1)} / ${nf(XV.msse, 2)}` : "—"], ["Хөндлөн: налалт / r", XV ? `${nf(XV.slope, 2)} / ${nf(XV.r, 2)}` : "—"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ ev: !!EV, kr: !!KR, map: !!MAP, xv: !!XV, cur, chartK, lagSel }),
    load(s) {
      if (!s) return; st = "idle"; job = null; genData(); drawPosts(); buildWedge(); cur = Array.isArray(s.cur) ? [+s.cur[0] || 250, +s.cur[1] || 250] : [250, 250]; placePin();
      EV = s.ev ? expVar() : null; KR = null; IDW = null; if (s.kr) doKrige(); else showKrige(); MAP = null; if (s.map) krigeMap(); else surf.visible = false; XV = s.xv ? xval() : null; lagSel = +s.lagSel || 1; setChart(s.chartK && EV ? s.chartK : "v"); drawBoard();
    },
    dispose() { tileG.dispose(); tileM.dispose(); if (wedge) wedge.geometry.dispose(); },
  };
  shadow(table); shadow(vtab);
  return I;
};

/* ======================= qaqc — Шинжилгээний чанарын баталгаа ба хяналт ======================= */
EX.qaqc = (X) => {
  // CRM: [баталгаат дундаж, баталгаат SD]; rsd — пульпийн (лабораторийн) харьцангуй алдаа; cs — бутлалт/хуваалтын, fn — геологийн (бөөмийн) хэлбэлзэл
  const COM = {
    au: { n: "Au (г/т)", el: "Au", u: "г/т", lod: 0.005, bl: 0.002, blim: 0.025, crm: { lo: [0.52, 0.025], md: [1.85, 0.06], hi: [5.21, 0.15] }, m: 1.1, sl: 1.1, rsd: 0.045, cs: 0.09, fn: 0.3, d: 3 },
    cu: { n: "Cu (%)", el: "Cu", u: "%", lod: 0.001, bl: 0.0005, blim: 0.005, crm: { lo: [0.21, 0.006], md: [0.78, 0.02], hi: [2.45, 0.05] }, m: 0.45, sl: 0.7, rsd: 0.025, cs: 0.045, fn: 0.12, d: 3 },
    fe: { n: "Fe (%)", el: "Fe", u: "%", lod: 0.01, bl: 0.12, blim: 0.3, crm: { lo: [30.2, 0.25], md: [45.6, 0.3], hi: [62.1, 0.35] }, m: 42, sd: 9, rsd: 0.006, cs: 0.012, fn: 0.04, d: 2 },
  };
  const SCN = { norm: "Хэвийн", bias: "+8 % системт хазайлт", drift: "Дрейф (багц дотор өсөх)", cont: "Бохирдолтой бэлтгэл (carry-over)", swap: "Дээж сэлгэсэн", prec: "Нарийвчлал муу" };
  const DUP = { field: ["Хээрийн давхар (¼ керн)", 30], coarse: ["Бүдүүн бутлагдсан давхар", 20], pulp: ["Пульпийн давхар", 10] };
  const com = () => COM[X.p.com] || COM.au, crm = () => com().crm[X.p.lvl] || com().crm.md;
  const crmName = () => `CRM-${{ lo: "L", md: "M", hi: "H" }[X.p.lvl] || "M"} ${crm()[0]} ${com().u}`;

  /* ---- лабораторийн симулятор ---- */
  let BT = [], affected = [], R = rng(1), dbErr = null, dbFound = null;
  function plan() { const r = rng(hashS("qc|" + X.p.com + "|" + X.p.scn + "|" + X.p.nb)); affected = []; if (X.p.scn !== "norm") { for (let i = 0; i < +X.p.nb; i++) affected.push(r() < 0.45); if (!affected.some(Boolean)) affected[Math.floor(r() * +X.p.nb)] = true; } else affected = Array(+X.p.nb).fill(false); }
  const trueRoutine = (r) => { const C = com(); return C.sd ? Math.max(5, C.m + C.sd * gss(r)) : C.m * Math.exp(C.sl * gss(r) - C.sl * C.sl / 2); };
  function makeBatch(bi, clean) {
    const C = com(), L = +X.p.bs, N = +X.p.ins, r = rng(hashS(`qcb|${X.p.com}|${X.p.scn}|${bi}|${L}|${N}|${X.p.lvl}|${X.p.dt}|${clean ? "re" : ""}`)), bad = affected[bi] && !clean, sc = X.p.scn;
    const S = []; let prevRoutine = null;
    for (let q = 0; q < L; q++) {
      const k = q % N; let s;
      if (k === N - 1) s = { t: "crm", tv: crm()[0] };
      else if (k === Math.floor(N / 2)) s = { t: "blk", tv: C.bl };
      else if (k === Math.floor(N / 4) && prevRoutine) { const dt2 = X.p.dt, f = dt2 === "field" ? Math.exp(C.fn * gss(r) - C.fn * C.fn / 2) * Math.exp(C.cs * gss(r)) : dt2 === "coarse" ? Math.exp(C.cs * gss(r)) : 1; s = { t: "dup", tv: prevRoutine.tv * f, of: prevRoutine }; }
      else { s = { t: "rt", tv: trueRoutine(r) }; prevRoutine = s; }
      s.q = q; S.push(s);
    }
    // лабораторийн хэмжилт: үнэн × (1 + хазайлт) × (1 + дрейф) × e^(rsd·ε) + LOD орчмын тогтмол алдаа + carry-over
    let prevV = 0;
    for (const s of S) {
      const rsd = C.rsd * (bad && sc === "prec" ? 3.5 : 1), bias = bad && sc === "bias" ? 0.08 : 0, drift = bad && sc === "drift" ? 0.14 * s.q / L : 0, carry = bad && sc === "cont" ? 0.02 : 0.0005;
      let v = s.tv * (1 + bias) * (1 + drift) * Math.exp(rsd * gss(r) - rsd * rsd / 2) + C.lod * 0.4 * gss(r) + carry * prevV;
      if (s.t === "crm") v = crm()[0] * (1 + bias) * (1 + drift) + crm()[1] * (bad && sc === "prec" ? 3 : 0.9) * gss(r) + carry * prevV;
      s.v = Math.max(v, C.lod * 0.5); prevV = s.tv; // ½ LOD-оос доош → ½ LOD
    }
    if (bad && sc === "swap") { const ci = S.findIndex((s, i) => s.t === "crm" && i > 0 && S[i - 1].t === "rt"); if (ci > 0) { const t = S[ci].v; S[ci].v = S[ci - 1].v; S[ci - 1].v = t; } }
    for (const s of S) if (s.t === "dup") s.a = s.of.v;
    return { i: bi, S, dec: null, re: !!clean, bad: !!affected[bi], eff: !!bad }; // bad — нуугдмал үнэн (анхны багц), eff — энэ үр дүнд нөлөөтэй эсэх
  }
  // багцын үнэлгээ (Шухартын дүрэм, хоосон, давхар)
  function lims() {
    if (X.p.cl === "lab") { const v = BT.flatMap((b) => b.S.filter((s) => s.t === "crm").map((s) => s.v)); if (v.length >= 3) return [mean(v), sdv(v)]; }
    return crm();
  }
  function evalBatch(b) {
    const C = com(), [mu, sd] = lims(), cs = b.S.filter((s) => s.t === "crm"), z = cs.map((s) => (s.v - mu) / sd), bl = b.S.filter((s) => s.t === "blk").map((s) => s.v), dp = b.S.filter((s) => s.t === "dup");
    let f3 = z.filter((v) => Math.abs(v) > 3).length, f22 = 0; for (let i = 1; i < z.length; i++) if (Math.abs(z[i]) > 2 && Math.abs(z[i - 1]) > 2 && Math.sign(z[i]) === Math.sign(z[i - 1])) f22++;
    const w2 = z.filter((v) => Math.abs(v) > 2).length, bmax = bl.length ? Math.max(...bl) : NaN, bfail = bl.filter((v) => v > C.blim).length;
    const hard = dp.map((s) => Math.abs(s.a - s.v) / (s.a + s.v) * 100), tgt = DUP[X.p.dt][1], within = hard.length ? hard.filter((h) => h < tgt).length / hard.length * 100 : NaN;
    const bias = cs.length ? (mean(cs.map((s) => s.v)) / crm()[0] - 1) * 100 : NaN, zmax = z.length ? z.reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m, 0) : NaN;
    const fail = f3 > 0 || f22 > 0 || bfail > 0, warn = !fail && (w2 > 0 || within < 90 || Math.abs(bias) > 5);
    return { z, f3, f22, w2, bmax, bfail, hard, within, bias, zmax, fail, warn, mcrm: cs.length ? mean(cs.map((s) => s.v)) : NaN };
  }
  function overall() {
    const C = com(), cs = BT.flatMap((b) => b.S.filter((s) => s.t === "crm").map((s) => s.v)), dp = BT.flatMap((b) => b.S.filter((s) => s.t === "dup")), bl = BT.flatMap((b) => b.S.filter((s) => s.t === "blk").map((s) => s.v));
    const hard = dp.map((s) => Math.abs(s.a - s.v) / (s.a + s.v) * 100), cv = dp.length ? Math.sqrt(mean(dp.map((s) => 2 * ((s.a - s.v) / (s.a + s.v)) ** 2))) * 100 : NaN;
    // RMA: налалт = sign(r)·s_b/s_a
    const A = dp.map((s) => s.a), Bv = dp.map((s) => s.v), r = corr(A, Bv), rma = dp.length > 2 ? Math.sign(r || 1) * sdv(Bv) / sdv(A) : NaN, rmaI = dp.length > 2 ? mean(Bv) - rma * mean(A) : NaN;
    const ev = BT.map(evalBatch), tgt = DUP[X.p.dt][1];
    // нөөцийн агуулгын алдаа: хүлээн авсан муу багцын хэвшмэл дээжийн дундаж хазайлт
    let num = 0, den = 0; BT.forEach((b) => { const rt = b.S.filter((s) => s.t === "rt"); den += rt.length; if (b.dec === "acc" && b.eff) num += rt.reduce((s, q) => s + (q.v / q.tv - 1), 0); });
    const dec = BT.filter((b) => b.dec), ok = dec.filter((b) => (b.dec === "acc") === !b.bad).length;
    return { n: cs.length, mean: cs.length ? mean(cs) : NaN, sd: cs.length > 1 ? sdv(cs) : NaN, bias: cs.length ? (mean(cs) / crm()[0] - 1) * 100 : NaN, f3: ev.reduce((s, e) => s + e.f3, 0), f22: ev.reduce((s, e) => s + e.f22, 0), w2: ev.reduce((s, e) => s + e.w2, 0),
      bmax: bl.length ? Math.max(...bl) : NaN, bfail: ev.reduce((s, e) => s + e.bfail, 0), within: hard.length ? hard.filter((h) => h < tgt).length / hard.length * 100 : NaN, cv, rma, rmaI, nd: dp.length,
      pass: ev.filter((e) => !e.fail).length, failN: ev.filter((e) => e.fail).length, dec: dec.length, ok, gerr: den ? num / den * 100 : 0, ev, blim: C.blim };
  }
  function makeDB() {
    if (!X.p.db) { dbErr = []; return; }
    const r = rng(hashS("db|" + X.p.com)), H = ["DH-012", "DH-015", "DH-021", "DH-034"], u = com().u;
    dbErr = [["Интервал: «гүнээс» > «гүн хүртэл»", `${H[0]} 48.0–47.0 м`], ["Давхцсан интервал", `${H[1]} 12.0–14.0 ба 13.5–15.0 м`], ["Завсар (дээжгүй интервал)", `${H[1]} 61.0–63.5 м`], ["Гүн > цооногийн гүн (EOH)", `${H[2]} 152.0 м > EOH 150.0 м`],
      ["Амсар DTM-ээс зөрсөн", `${H[3]} Z = ${1412 + Math.round(r() * 5)} м vs DTM ${1447 + Math.round(r() * 5)} м`], ["Давхардсан дээжийн дугаар", `S-${10233 + Math.round(r() * 50)}`], ["Нэгжийн алдаа (ppm ↔ %)", `${H[0]} ${com().el} = ${X.p.com === "au" ? "2350 (ppb?)" : "4500 (ppm?)"} ${u} баганад`], ["LOD-оос доош «−0.005» гэж хадгалсан", `→ ½ LOD = ${com().lod / 2} ${u}`]];
  }

  /* ---- 3D: геологичийн ажлын ширээ ---- */
  const TC = 10, TR = 8, SP = 0.4, TX0 = -5.6, TZ0 = -1.05;
  const tray = X.rbox(TC * SP + 0.3, 0.1, TR * SP + 0.3, 0.04, "#334155", { r: 0.6 }); X.add(tray, TX0 + TC * SP / 2, 0, TZ0 + TR * SP / 2);
  X.tag(tray, "Багцын тавиур (≤ 80 дээж) — дарааллын дагуу CRM, хоосон, давхар дээжийг оруулна");
  const bagProto = bagMesh(X, { h: 0.34, r: 0.13 }), bagGeo = bagProto.children[0].geometry; kill(bagProto.children[1]);
  const NB = 80, bagsI = new T.InstancedMesh(bagGeo, own(X, "#ffffff", { r: 0.85 }), NB); bagsI.frustumCulled = false; bagsI.castShadow = true; X.g.add(bagsI);
  const tagsI = new T.InstancedMesh(keepGeo(new T.BoxGeometry(1, 1, 1)), own(X, "#ffffff", { r: 0.5 }), NB); tagsI.frustumCulled = false; X.g.add(tagsI);
  const CB = { rt: X.col("#c9b48a"), crm: X.col("#aeb8c6"), blk: X.col("#f8fafc"), dup: X.col("#c9b48a") }, CT = { rt: X.col("#a8a29e"), crm: X.col("#f59e0b"), blk: X.col("#ffffff"), dup: X.col("#2563eb") }, CF = X.col("#dc2626");
  bagsI.setColorAt(0, CB.rt); tagsI.setColorAt(0, CT.rt); bagsI.count = tagsI.count = 0;
  X.tag(bagsI, "Дээжийн уут: шар шошго — CRM, цагаан — хоосон, цэнхэр — давхар, саарал — хэвшмэл (улаан — дүрэм зөрчсөн)");
  // CRM-ийн битүүмжилсэн уутнууд (хайрцагт)
  const crmBox = new T.Group(); X.add(crmBox, -7.2, 0, 2.1); crmBox.add(X.box(1.0, 0.35, 0.7, "#e5e7eb", { r: 0.7 }));
  for (let i = 0; i < 6; i++) { const s = X.box(0.12, 0.42, 0.5, own(X, "#cbd5e1", { m: 0.8, r: 0.25 })); s.position.set(-0.38 + i * 0.15, 0.04, 0); s.rotation.z = 0.08 * (i % 2 ? 1 : -1); crmBox.add(s); }
  const crmT = X.text("CRM", { w: 0.5, size: 50, color: "#92400e", bg: "#fde68a" }); crmT.position.set(0, 0.2, 0.36); crmBox.add(crmT);
  X.tag(crmBox, "Баталгаат стандарт дээж (CRM, 3 түвшин) — битүүмжилсэн 60 г-ын уут; нунтгийг амьсгалахаас сэргийлнэ");
  const blankJar = X.add(X.bottle({ color: "#f8fafc", label: "Хоосон (кварц)", h: 0.7, r: 0.22 }), -5.9, 0, 2.3); X.tag(blankJar, "Хоосон материал — цэвэр кварц/гантиг (Au < LOD)");
  // лабораторийн сертификат (хэвлэмэл)
  const [ccv, cc] = canvas(256, 340); cc.fillStyle = "#ffffff"; cc.fillRect(0, 0, 256, 340); cc.fillStyle = "#1e3a8a"; cc.font = F(20, 800); cc.fillText("ШИНЖИЛГЭЭНИЙ", 18, 34); cc.fillText("СЕРТИФИКАТ", 18, 58); cc.fillStyle = "#94a3b8"; for (let i = 0; i < 16; i++) cc.fillRect(18, 80 + i * 15, 120 + ((i * 37) % 100), 6);
  const certM = own(X, "#ffffff", { r: 0.9, map: ctex(ccv) }); const certs = []; for (let i = 0; i < 3; i++) { const p = new T.Mesh(new T.PlaneGeometry(0.75, 1.0), certM); p.rotation.x = -Math.PI / 2; p.rotation.z = 0.15 * (i - 1); X.add(p, 0.4 + i * 0.25, 0.012 + i * 0.004, 2.1 + i * 0.05); certs.push(p); }
  X.tag(certs[2], "Лабораторийн сертификат (LIMS гаралт) — дээжийн дугаар, үр дүн, LOD");
  // ачааны хайрцаг (лабораторид илгээх)
  const crate = new T.Group(); X.add(crate, 2.9, 0, 0.6); const cw = X.mat("#b45309", { r: 0.85 });
  crate.add(X.box(1.6, 0.9, 1.2, cw)); [[-0.82, 0], [0.82, 0]].forEach(([x]) => { const s = X.box(0.04, 0.95, 1.25, "#78350f", { r: 0.8 }); s.position.x = x; crate.add(s); });
  const lbl = X.text("ЛАБОРАТОРИ →", { w: 1.1, size: 48, color: "#ffffff", bg: "#7c2d12" }); lbl.position.set(0, 0.55, 0.61); crate.add(lbl);
  X.tag(crate, "Лабораторид илгээх хайрцаг (дээжийн хүлээлгэн өгөх акт, битүүмж)");
  const crate2 = X.box(1.3, 0.75, 1.0, cw); X.add(crate2, 3.0, 0, 2.3, 0.2); X.tag(crate2, "Хяналтын лабораторид (umpire, 5 %) илгээх пульп");
  // том дэлгэц
  const bd = board(X, 7.2, 2.5, { px: 1400, y: 0.85 }); X.add(bd.g, -1.3, 0, -2.75);
  X.tag(bd.g, "Том дэлгэц: CRM-ийн Шухартын карт (±2SD, ±3SD), хоосон дээж, давхар дээжийн HARD / RMA");
  const mon = X.monitor({ w: 2.0, h: 1.3 }); X.add(mon.g, 5.9, 0, -0.6, -0.5); X.tag(mon.g, "Өгөгдлийн сангийн програм — логик шалгалт");
  const lblB = X.label("", [TX0 + TC * SP / 2, 0.9, TZ0 - 0.2], { cls: "big" });

  /* ---- төлөв ---- */
  let st = "idle", job = null, chartK = "cc", dupRank = false, nSub = 0, slotN = 0, flagged = null;
  function fillTray(b, upto) {
    let n = 0; if (b) for (const s of b.S) { if (n >= Math.min(upto, NB)) break; const c = n % TC, rr = Math.floor(n / TC);
      _p.set(TX0 + (c + 0.5) * SP, 0.1, TZ0 + (rr + 0.5) * SP); _q.identity(); _s.setScalar(1); _m4.compose(_p, _q, _s); bagsI.setMatrixAt(n, _m4); bagsI.setColorAt(n, CB[s.t]);
      _p.set(TX0 + (c + 0.5) * SP, 0.16, TZ0 + (rr + 0.5) * SP + 0.14); _s.set(0.17, 0.12, 0.012); _m4.compose(_p, _q, _s); tagsI.setMatrixAt(n, _m4); tagsI.setColorAt(n, flagged && flagged.has(s) ? CF : CT[s.t]); n++; }
    bagsI.count = tagsI.count = n; bagsI.instanceMatrix.needsUpdate = tagsI.instanceMatrix.needsUpdate = true; if (bagsI.instanceColor) bagsI.instanceColor.needsUpdate = true; if (tagsI.instanceColor) tagsI.instanceColor.needsUpdate = true;
  }
  const seqAll = () => { let k = 0; const out = []; BT.forEach((b) => b.S.forEach((s) => { out.push([k++, s, b]); })); return out; };
  function setChart(k) {
    chartK = k; const C = com(), [mu, sd] = lims();
    if (k === "cc") { X.chartCfg({ x: "Дарааллын №", y: `${crmName()}, ${C.u}`, type: "both", xr: null, yr: [mu - 4.5 * sd, mu + 4.5 * sd], lines: [{ y: mu, n: X.p.cl === "lab" ? "Лаб. дундаж" : "Баталгаат", c: "#16a34a" }, { y: mu + 2 * sd, n: "+2SD", c: "#f59e0b" }, { y: mu - 2 * sd, n: "−2SD", c: "#f59e0b" }, { y: mu + 3 * sd, n: "+3SD", c: "#dc2626" }, { y: mu - 3 * sd, n: "−3SD", c: "#dc2626" }], series: [{ n: "CRM", c: "#2563eb" }] });
      X.plotSet(0, seqAll().filter(([, s]) => s.t === "crm").map(([i, s]) => [i, +s.v.toPrecision(5)])); }
    else if (k === "blk") { X.chartCfg({ x: "Дарааллын №", y: `Хоосон дээж, ${C.u}`, type: "both", xr: null, yr: [0, Math.max(C.blim * 2.2, ...BT.flatMap((b) => b.S.filter((s) => s.t === "blk").map((s) => s.v * 1.1)))], lines: [{ y: C.blim, n: `Хязгаар ${C.blim} ${C.u}`, c: "#dc2626" }, { y: C.lod, n: "LOD", c: "#94a3b8" }], series: [{ n: "Хоосон", c: "#0f172a" }] });
      X.plotSet(0, seqAll().filter(([, s]) => s.t === "blk").map(([i, s]) => [i, +s.v.toPrecision(4)])); }
    else if (!dupRank) { const D = BT.flatMap((b) => b.S.filter((s) => s.t === "dup")), mx = D.length ? Math.max(...D.map((s) => Math.max(s.a, s.v))) * 1.05 : 1, p = DUP[X.p.dt][1] / 100;
      X.chartCfg({ x: `Анхны дээж a, ${C.u}`, y: `Давхар b, ${C.u}`, type: "scatter", xr: [0, mx], yr: [0, mx], lines: [], series: [{ n: DUP[X.p.dt][0], c: "#7c3aed", type: "scatter" }, { n: "1 : 1", c: "#94a3b8", type: "line" }, { n: `HARD ±${DUP[X.p.dt][1]} %`, c: "#f59e0b", type: "line" }, { n: "", c: "#f59e0b", type: "line" }] });
      X.plotSet(0, D.map((s) => [+s.a.toPrecision(4), +s.v.toPrecision(4)])); X.plotSet(1, [[0, 0], [mx, mx]]); X.plotSet(2, [[0, 0], [mx, Math.min(mx * 3, mx * (1 + p) / (1 - p))]]); X.plotSet(3, [[0, 0], [mx, mx * (1 - p) / (1 + p)]]); }
    else { const H = BT.flatMap((b) => b.S.filter((s) => s.t === "dup").map((s) => Math.abs(s.a - s.v) / (s.a + s.v) * 100)).sort((a, b) => a - b);
      X.chartCfg({ x: "Перцентиль, %", y: "HARD, %", type: "line", xr: [0, 100], yr: [0, Math.max(40, ...H)], lines: [{ y: DUP[X.p.dt][1], n: `Зорилт ${DUP[X.p.dt][1]} %`, c: "#dc2626" }, { x: 90, n: "90 %", c: "#94a3b8" }], series: [{ n: "HARD (эрэмбэлсэн)", c: "#7c3aed" }] });
      X.plotSet(0, H.map((h, i) => [+((i + 0.5) / H.length * 100).toFixed(1), +h.toFixed(2)])); }
  }
  function drawBoard() {
    const key = [X.p.com, X.p.lvl, X.p.cl, X.p.dt, BT.length, BT.map((b) => (b.dec || "-") + (b.re ? "r" : "")).join(""), chartK, dupRank, dbFound ? dbFound.length : -1].join("|");
    redraw(bd.scr, key, (c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const C = com(), [mu, sd] = lims(), sq = seqAll();
      txt(c, `QA/QC · ${C.n} · ${crmName()} · ${X.p.cl === "lab" ? "лабораторийн SD (⚠ хазайлтыг нуух)" : "баталгаат SD"}`, 16, 24, { f: F(22, 800) });
      const crmP = sq.filter(([, s]) => s.t === "crm").map(([i, s]) => [i, s.v]), bnd = []; let k = 0; BT.forEach((b) => { k += b.S.length; bnd.push(k); });
      gplot(c, 6, 44, W * 0.62, H - 54, crmP.length ? [{ pts: crmP, c: "#2563eb", w: 2, dots: 5 }] : [], { fs: 15, yr: [mu - 4.5 * sd, mu + 4.5 * sd], xr: [0, Math.max(10, k)], xl: "Дарааллын №", yl: `CRM, ${C.u}`, lines: [{ y: mu, c: "#16a34a", n: "x̄" }, { y: mu + 2 * sd, c: "#f59e0b", n: "+2SD" }, { y: mu - 2 * sd, c: "#f59e0b", n: "−2SD" }, { y: mu + 3 * sd, c: "#dc2626", n: "+3SD" }, { y: mu - 3 * sd, c: "#dc2626", n: "−3SD" }].concat(bnd.slice(0, -1).map((x) => ({ x, c: "#cbd5e1", dash: [2, 4] }))),
        under: (sx, sy, X0, Y0, pw, ph) => { let a = 0; BT.forEach((b) => { const e = b.dec; if (e) { c.fillStyle = e === "acc" ? "rgba(22,163,74,.08)" : "rgba(220,38,38,.08)"; c.fillRect(sx(a), Y0, sx(a + b.S.length) - sx(a), ph); } a += b.S.length; }); } });
      const D = sq.filter(([, s]) => s.t === "dup").map(([, s]) => [s.a, s.v]), mx = D.length ? Math.max(...D.flat()) * 1.05 : 1, p = DUP[X.p.dt][1] / 100;
      gplot(c, W * 0.63, 44, W * 0.37 - 6, H * 0.62, [{ pts: [[0, 0], [mx, mx]], c: "#94a3b8", w: 2 }, { pts: [[0, 0], [mx, mx * (1 + p) / (1 - p)]], c: "#f59e0b", w: 2, dash: [6, 4] }, { pts: [[0, 0], [mx, mx * (1 - p) / (1 + p)]], c: "#f59e0b", w: 2, dash: [6, 4] }, { pts: D, c: "#7c3aed", dots: 4, line: false }], { fs: 13, xr: [0, mx], yr: [0, mx], xl: "a", yl: "b (давхар)" });
      const o = BT.length ? overall() : null;
      if (o) { const y = H * 0.62 + 70; txt(c, `Давхар: ${nf(o.within, 0)} % < ${DUP[X.p.dt][1]} % HARD (зорилт ≥ 90 %), CV = ${nf(o.cv, 1)} %, RMA b = ${nf(o.rma, 3)}`, W * 0.64, y, { f: F(14, 700), c: o.within >= 90 ? "#166534" : "#b91c1c" });
        txt(c, `Хоосон: max ${nf(o.bmax, C.d)} / хязгаар ${C.blim} ${C.u} · алдаа ${o.bfail}`, W * 0.64, y + 26, { f: F(14, 700), c: o.bfail ? "#b91c1c" : "#166534" });
        txt(c, `CRM хазайлт ${nfs(o.bias, 1)} % · >3SD: ${o.f3}, 2×2SD: ${o.f22}`, W * 0.64, y + 52, { f: F(14, 700), c: Math.abs(o.bias) > 5 || o.f3 ? "#b91c1c" : "#166534" });
        if (dbFound) txt(c, `Өгөгдлийн сан: ${dbFound.length} алдаа илэрсэн`, W * 0.64, y + 78, { f: F(14, 700), c: dbFound.length ? "#b45309" : "#166534" }); }
    });
    mon.ctx.fillStyle = "#0b1020"; mon.ctx.fillRect(0, 0, mon.W, mon.H); const g = mon.ctx; g.fillStyle = "#e2e8f0"; g.font = F(30, 800); g.fillText("Өгөгдлийн сангийн шалгалт", 24, 46);
    g.font = F(22, 600); (dbFound || []).slice(0, 9).forEach(([a, b], i) => { g.fillStyle = "#fbbf24"; g.fillText("✗ " + a, 24, 96 + i * 62); g.fillStyle = "#94a3b8"; g.fillText("   " + b, 24, 124 + i * 62); });
    if (!dbFound) { g.fillStyle = "#94a3b8"; g.fillText("«Өгөгдлийн сан шалгах»-ыг дарна уу", 24, 110); } else if (!dbFound.length) { g.fillStyle = "#86efac"; g.fillText("✓ Логик алдаа илрээгүй", 24, 110); }
    mon.refresh();
  }
  const nextBatch = () => BT.find((b) => !b.dec);
  function decide(acc) {
    const b = nextBatch(); if (!b) { X.note(BT.length ? "Бүх багцад шийдвэр гаргасан" : "Эхлээд багц илгээнэ", true); return; }
    const e = evalBatch(b);
    if (acc) { b.dec = "acc"; X.note(`Багц ${b.i + 1} хүлээн авав${e.fail ? " ⚠ дүрэм зөрчсөн багцыг хүлээн авлаа!" : ""}`, e.fail); }
    else { const nb = makeBatch(b.i, true); nb.dec = "rea"; BT[BT.indexOf(b)] = nb; X.note(`Багц ${b.i + 1} буцааж дахин шинжлүүлэв (асуудалгүй горимоор) — ${e.fail ? "зөв шийдвэр: дүрэм зөрчсөн" : "дүрэм зөрчөөгүй — зардал нэмэгдэв"}`, !e.fail); }
    X.step(4); setChart(chartK); drawBoard(); X.sync();
  }

  const I = {
    title: "Хайгуулын мэдээлэл боловсруулалт: шинжилгээний чанарын баталгаа ба хяналт (стандарт, хоосон, давхар дээж), өгөгдлийн сангийн шалгалт",
    goal: "Шинжилгээний багцад <b>стандарт (CRM), хоосон, давхар дээж</b> оруулах давтамжийг төлөвлөж, CRM-ийн <b>хяналтын карт</b> (±2SD, ±3SD)-аар нарийвчлал/хазайлт, хоосон дээжээр бохирдол, давхар дээжийн <b>HARD/RMA</b> шинжилгээгээр давтагдах чадварыг үнэлэн багцыг хүлээн авах/дахин шинжлүүлэх шийдвэр гаргах; цооногийн мэдээллийн сангийн алдааг (давхцсан интервал, сэлгэсэн дээж, координат) илрүүлж, тайлагналын (JORC) шаардлагад нийцүүлэх.",
    kit: ["Баталгаат стандарт дээж (CRM, 3 түвшин), хоосон материал (цэвэр кварц/гантиг), дээжийн уут, шошго", "Лабораторийн сертификат (LIMS гаралт)", "Өгөгдлийн сангийн программ", "Хяналтын лаборатори (umpire)"],
    theory: "<p><b>Оруулах давтамж:</b> CRM 1/20, хоосон 1/20–1/30 (өндөр агуулгатай дээжийн дараа), хээрийн давхар 1/20–1/30, бүдүүн ба пульпийн давхар 1/20, хяналтын лаборатори 5 %.</p>" +
      "<p><b>Шухартын дүрэм:</b> нэг CRM ±3SD-ээс гарвал, эсвэл дараалсан хоёр CRM нэг талдаа ±2SD-ээс гарвал багц тэнцэхгүй; ганц &gt; 2SD — анхааруулга. Хазайлт % = (x̄<sub>хэмжсэн</sub>/баталгаат − 1)·100 (±5 % зөвшөөрнө); дрейф — дарааллын дагуух хандлага. Лабораторийн өөрийн SD-ээр хязгаар тогтоовол хазайлт нуугдана — баталгаат утгыг ашиглана.</p>" +
      "<p><b>Хоосон дээж:</b> &gt; 5× (10×) илрүүлэх хязгаар (LOD) эсвэл өмнөх дээжийн 1–2 %-иас их бол бохирдол (carry-over). <b>Давхар дээж:</b> HARD = |a − b| / (a + b)·100 (хагас абсолют харьцангуй зөрүү); зорилт: пульпийн давхрын 90 % нь HARD &lt; 10 %, бүдүүн &lt; 20 %, хээрийн &lt; 30 % (геологийн хэлбэлзэл нэмэгдэнэ). Нарийвчлал CV<sub>дундаж</sub> = √(2/n·Σ((a − b)/(a + b))²)·100 (Стэнли–Лоуи); Томпсон–Ховарт: нарийвчлал ~ агуулга. RMA регресс (налалт = sign(r)·s<sub>b</sub>/s<sub>a</sub>) — лаборатори хоорондын хазайлт.</p>" +
      "<p><b>Өгөгдлийн сангийн шалгалт:</b> гүнээс &gt; гүн хүртэл, давхцал/завсар, гүн &gt; EOH, амсар DTM-ээс зөрсөн, давхардсан дугаар, нэгж (ppm ↔ %), LOD-оос доош утгыг ½ LOD. <b>Сэлгэлт:</b> стандарт хөршийн утгыг, хөрш стандартын утгыг авна. Давхар дээж нарийвчлалыг хэмждэг — үнэн зөвийг хэзээ ч биш.</p>",
    safety: "Тооцоолол, өгөгдлийн ажил; CRM-ийн нунтаг (цахиур, хүнд металл) амьсгалахаас сэргийлэх; өгөгдлийн нууцлал, хувилбарын хяналт.",
    steps: ["Багцын дээжийн дараалалд CRM, хоосон, давхар дээжийг төлөвлөн оруулна", "Лабораторийн үр дүнг хүлээн авч сантай нэгтгэнэ", "CRM-ийн хяналтын карт байгуулж дүрмээр шалгана", "Хоосон дээжээр бохирдлыг, давхар дээжээр HARD-ийг үнэлнэ", "Багцыг хүлээн авах/буцаах шийдвэр гаргана", "Мэдээллийн сангийн логик шалгалт хийж алдааг засна"],
    params: [
      { k: "com", n: "Элемент", opts: Object.entries(COM).map(([k, v]) => [k, v.n]), v: "au" },
      { k: "nb", n: "Багцын тоо", min: 3, max: 12, step: 1, v: 6 },
      { k: "bs", n: "Багцын хэмжээ", u: "дээж", min: 40, max: 80, step: 5, v: 60 },
      { k: "scn", n: "Лабораторийн хувилбар", opts: Object.entries(SCN), v: "bias" },
      { k: "lvl", n: "CRM-ийн түвшин", opts: [["lo", "Бага"], ["md", "Дунд"], ["hi", "Өндөр"]], v: "md" },
      { k: "ins", n: "CRM-ийн давтамж (1/N)", min: 10, max: 40, step: 1, v: 20 },
      { k: "dt", n: "Давхар дээжийн төрөл", opts: Object.entries(DUP).map(([k, v]) => [k, v[0]]), v: "field" },
      { k: "cl", n: "Хяналтын хязгаар", opts: [["cert", "Баталгаат SD"], ["lab", "Лабораторийн SD"]], v: "cert" },
      { k: "db", n: "Өгөгдлийн санд алдаа оруулах", bool: true, v: true },
    ],
    actions: [{ k: "sub", n: "Багц илгээх", icon: "play", pri: true }, { k: "cc", n: "Хяналтын карт", icon: "search" }, { k: "blk", n: "Хоосон дээж үнэлэх", icon: "eye" }, { k: "dup", n: "Давхар дээжийн шинжилгээ", icon: "search" }, { k: "acc", n: "Багцыг хүлээн авах", icon: "plus" }, { k: "rea", n: "Дахин шинжлүүлэх", icon: "flask" }, { k: "db", n: "Өгөгдлийн сан шалгах", icon: "search" }, { k: "rep", n: "Тайлан", icon: "rec" }],
    chart: { x: "Дарааллын №", y: "CRM", type: "both", series: [{ n: "CRM", c: "#2563eb" }] },
    cols: ["Багц", "CRM", "Хэмжсэн", "Z оноо", "Хоосон", "Давхар HARD, %", "Шийдвэр"],
    view: { pos: [-0.8, 10.4, 12.6], target: [-0.9, 0.5, -0.3] },
    reset() {
      st = "idle"; job = null; BT = []; nSub = 0; flagged = null; dupRank = false; dbFound = null; crate.position.set(2.9, 0, 0.6); plan(); makeDB(); fillTray(null, 0); setChart("cc"); drawBoard(); X.clearRows(); X.result(null);
    },
    onParam(k) {
      if (k === "cl") { setChart(chartK); drawBoard(); return; }
      if (k === "dt" && !BT.length) return;
      I.reset(); if (k !== "db") X.note("Тохиргоо өөрчлөгдлөө — багцуудыг шинээр илгээнэ");
    },
    onAction(k) {
      if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
      const C = com();
      if (k === "sub") { if (nSub >= +X.p.nb) { X.note(`Бүх ${X.p.nb} багцыг илгээсэн — «Тайлан»`, true); return; } const b = makeBatch(nSub, false); BT.push(b); nSub++; flagged = null; st = "anim"; job = { k: "sub", t: 0, dur: 2.6, b }; X.step(0); }
      else if (k === "cc") { if (!BT.length) { X.note("Эхлээд багц илгээнэ", true); return; } setChart("cc"); const o = overall(); flagged = new Set(BT[BT.length - 1].S.filter((s, i, a) => s.t === "crm" && Math.abs((s.v - lims()[0]) / lims()[1]) > 2)); fillTray(BT[BT.length - 1], NB); drawBoard(); X.step(2);
        X.note(`CRM ${o.n}: x̄ = ${nf(o.mean, C.d)} (баталгаат ${crm()[0]}), хазайлт ${nfs(o.bias, 1)} %; >3SD: ${o.f3}, дараалсан 2×2SD: ${o.f22}, анхааруулга: ${o.w2}${X.p.cl === "lab" ? " ⚠ лабораторийн SD-ээр хязгаар өргөссөн" : ""}`, o.f3 + o.f22 > 0 || Math.abs(o.bias) > 5); }
      else if (k === "blk") { if (!BT.length) { X.note("Эхлээд багц илгээнэ", true); return; } setChart("blk"); const o = overall(); X.step(3); X.note(`Хоосон: max ${nf(o.bmax, C.d)} ${C.u} (хязгаар ${C.blim} = 5×LOD) — алдаа ${o.bfail}${o.bfail ? " → бэлтгэлийн бохирдол/carry-over" : " ✓"}`, o.bfail > 0); }
      else if (k === "dup") { if (!BT.length) { X.note("Эхлээд багц илгээнэ", true); return; } if (chartK === "dup") dupRank = !dupRank; setChart("dup"); drawBoard(); const o = overall(); X.step(3);
        X.note(`${DUP[X.p.dt][0]}: ${o.nd} хос, ${nf(o.within, 0)} % нь HARD < ${DUP[X.p.dt][1]} % ${o.within >= 90 ? "✓" : "✗ (≥ 90 % байх ёстой)"}; CV = ${nf(o.cv, 1)} %; RMA налалт ${nf(o.rma, 3)}${dupRank ? " · эрэмбэлсэн HARD график" : " · дахин дарвал эрэмбэлсэн HARD"}`, o.within < 90); }
      else if (k === "acc") decide(true);
      else if (k === "rea") decide(false);
      else if (k === "db") { dbFound = dbErr.slice(); drawBoard(); X.step(5); X.note(dbErr.length ? `${dbErr.length} логик алдаа илэрч засагдлаа${X.p.scn === "swap" ? "; дээжийн сэлгэлтийг логик шалгалт илрүүлэхгүй — зөвхөн QC (CRM-ийн Z)" : ""}` : "Логик алдаа илрээгүй"); }
      else if (k === "rep") {
        if (!BT.length) { X.note("Тайлагнах багц алга", true); return; } X.clearRows(); const [mu, sd] = lims();
        BT.forEach((b) => { const e = evalBatch(b); X.row([`${b.i + 1}${b.re ? " (дахин)" : ""}`, crmName(), Number.isFinite(e.mcrm) ? +e.mcrm.toFixed(C.d) : "—", Number.isFinite(e.zmax) ? +e.zmax.toFixed(2) : "—", Number.isFinite(e.bmax) ? +e.bmax.toFixed(C.d) : "—", e.hard.length ? +median(e.hard).toFixed(1) : "—", b.dec === "acc" ? "Хүлээн авсан" : b.dec === "rea" ? "Дахин шинжилсэн" : e.fail ? "Тэнцээгүй (шийдээгүй)" : "Шийдээгүй"]); });
        const o = overall(), bad = affected.filter(Boolean).length; void mu; void sd;
        X.result(`<b>${C.n}</b>, лабораторийн хувилбар: <b>${SCN[X.p.scn]}</b> (нуугдмал; ${bad} багц нөлөөлөгдсөн). CRM: хазайлт <b>${nfs(o.bias, 1)} %</b>, SD ${nf(o.sd, C.d + 1)} (баталгаат ${crm()[1]}), &gt;3SD ${o.f3}, 2×2SD ${o.f22}. Хоосон: max ${nf(o.bmax, C.d)} / ${C.blim} ${C.u}. Давхар (${DUP[X.p.dt][0]}): ${nf(o.within, 0)} % &lt; ${DUP[X.p.dt][1]} %, CV ${nf(o.cv, 1)} %, RMA ${nf(o.rma, 3)}. ` +
          `Багц: ${o.pass} тэнцсэн / ${o.failN} тэнцээгүй; шийдвэр ${o.dec}/${BT.length}, зөв <b>${o.ok}</b>. Хүлээн авсан муу багцаас нөөцийн агуулгад шилжих алдаа ≈ <b>${nfs(o.gerr, 1)} %</b>.` +
          (dbFound ? ` Өгөгдлийн сан: ${dbFound.length} алдаа засагдсан.` : X.p.db ? " ⚠ Өгөгдлийн сангийн шалгалт хийгээгүй." : "") + " Стандартгүйгээр 8 %-ийн хазайлт харагдахгүй, нөөцөд шууд орно; давхар дээж нарийвчлалыг л хэмжинэ.");
        X.step(5); X.sync();
      }
    },
    tick(dt, t) {
      if (st === "anim" && job) {
        job.t += dt; const u = clamp(job.t / job.dur, 0, 1);
        if (job.k === "sub") { const n = Math.floor(clamp(u / 0.55, 0, 1) * job.b.S.length); if (n !== slotN) { slotN = n; fillTray(job.b, n); }
          const v = u < 0.55 ? 0 : u < 0.78 ? ease((u - 0.55) / 0.23) : 1 - ease((u - 0.78) / 0.22); crate.position.x = 2.9 + 5.5 * v; setL(lblB, u < 0.55 ? `Багц ${job.b.i + 1}: ${n} / ${job.b.S.length} уут` : "Лабораторид → сертификат"); }
        if (u >= 1) { const b = job.b; job = null; st = "idle"; slotN = 0; fillTray(b, NB); crate.position.x = 2.9; setChart(chartK); drawBoard(); X.step(1);
          const e = evalBatch(b); X.note(`Багц ${b.i + 1}: ${b.S.length} дээж (CRM ${b.S.filter((s) => s.t === "crm").length}, хоосон ${b.S.filter((s) => s.t === "blk").length}, давхар ${b.S.filter((s) => s.t === "dup").length}) — сертификат ирлээ`); void e; X.sync(); }
      }
      if (st === "idle") { const nb = nextBatch(); setL(lblB, BT.length ? (nb ? `Шийдвэр хүлээж буй: багц ${nb.i + 1}` : `${BT.length} багц шийдэгдсэн`) : "Багцын тавиур"); }
    },
    read() {
      const C = com(), o = BT.length ? overall() : null, nb = nextBatch(), e = nb ? evalBatch(nb) : null;
      return [["CRM x̄ / баталгаат", o && o.n ? `${nf(o.mean, C.d)} / ${crm()[0]}` : "—", C.u], ["CRM хазайлт", o && o.n ? nfs(o.bias, 1) : "—", "%"], ["CRM SD", o && o.n > 1 ? nf(o.sd, C.d + 1) : "—", C.u],
        ["Дүрэм: >3SD / 2×2SD / >2SD", o ? `${o.f3} / ${o.f22} / ${o.w2}` : "—"], ["Хоосон max / хязгаар", o ? `${nf(o.bmax, C.d)} / ${C.blim}` : "—", C.u], [`Давхар HARD < ${DUP[X.p.dt][1]} %`, o ? nf(o.within, 0) : "—", "%"],
        ["Нарийвчлал CV", o ? nf(o.cv, 1) : "—", "%"], ["RMA налалт", o ? nf(o.rma, 3) : "—"], ["Багц тэнцсэн / тэнцээгүй", o ? `${o.pass} / ${o.failN}` : "—"],
        ["Хүлээж буй багц", nb ? `№${nb.i + 1}${e.fail ? " ✗ дүрэм зөрчсөн" : e.warn ? " ⚠ анхааруулга" : " ✓"}` : "—"], ["Өгөгдлийн сан: илэрсэн / үлдсэн", dbFound ? `${dbFound.length} / 0` : `0 / ${dbErr ? dbErr.length : 0}`],
        ["Шийдвэрийн оноо (үнэнтэй)", o && o.dec ? `${o.ok} / ${o.dec}` : "—"], ["Нөөцийн агуулгын алдаа", o ? nfs(o.gerr, 1) : "—", "%"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ nSub, dec: BT.map((b) => b.dec), chartK, dupRank, db: !!dbFound }),
    load(s) {
      if (!s) return; st = "idle"; job = null; plan(); makeDB(); BT = []; nSub = 0;
      for (let i = 0; i < Math.min(+s.nSub || 0, +X.p.nb); i++) { const d = Array.isArray(s.dec) ? s.dec[i] : null; const b = makeBatch(i, d === "rea"); b.dec = d === "acc" || d === "rea" ? d : null; BT.push(b); nSub++; }
      dupRank = !!s.dupRank; dbFound = s.db ? dbErr.slice() : null; fillTray(BT[BT.length - 1] || null, NB); setChart(["cc", "blk", "dup"].includes(s.chartK) ? s.chartK : "cc"); drawBoard();
    },
    dispose() { },
  };
  shadow(crate); shadow(crmBox);
  return I;
};

L.sim("expl", (X, mode, sub) => (EX[mode] || EX.prep)(X, sub));
})();
