/* surgalt.mn — лабораторийн хөдөлгүүр «refn»: газрын тос боловсруулалт, химийн технологи (их сургуулийн түвшин).
   crude  — түүхий тосны үндсэн шинжилгээ (ареометр ASTM D1298/D1250, BS&W центрифуг D4007, урсахаа болих цэг D97,
            EDXRF хүхэр D4294, потенциометрийн TAN D664, Ватсоны K, ангилал ба үнийн зөрүү)
   cdu    — атмосферийн нэрэх багана: TBP → зүсэлт, EFV ба Максвелл–Боннелл, overflash, erf-сүүлтэй бүтээгдэхүүний тархалт,
            D86 5/95 %, зөрүү/давхцал, керосины гал авалцах цэг (Риази–Даубер), цетаны индекс (D4737), зуухны ачаалал
   cat    — катализатор: N₂-ийн изотерм (BET + Кельвин/BJH, гистерезис), HDS бичил реактор (n = 1.6, Аррениус, Тиле η),
            коксжилтын идэвхгүйжилт ба WABT-ийн нөхөлт, EOR хүртэлх хугацаа
   mccabe — тавагт ректификац: VLE (α эсвэл хүснэгт, азеотроп), тавгаар тооцоо (Мерфри), Фенске, R_min, Гиллиланд, үерлэлт
   absorb — насадкат абсорбер (агаар–CO₂ / ус, NaOH: Хаттагийн өсгөлт), HTU–NTU, GPDC үерлэлт, Δp;
            :amine — байгалийн хийг MEA/DEA/MDEA-аар цэвэршүүлэх (баялаг ачаалал, сонгомол чанар, регенераци, дулааны товгор)
   rtd    — байх хугацааны тархалт: тасалгаат загвар (үхмэл бүс, шууд гарц), E(t), F(t), tₘ, σ², N, Pe, хувирал (2-р эрэмбэ)
   ctrl   — зуухны гаралтын температурын контур: FOPDT таних, Z–N / IMC, каскад, feedforward, хавхлагын шинж, стикшн, SIS 2oo3
   qc     — түлшний чанар: D86 (Сидней Янгийн засвар), RVP, CFR октан (хашилт), цетаны индекс D976, CFPP, зэсийн ялтас, нийцэл
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тавцангийн гадаргуу y = 0.
   Хэмжилтийн шуугиан — тохиргооноос хамаарсан үрээр (seed) тогтмол; кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RG = 8.314, GRAV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s3 = T ? new T.Vector3() : null, _p3 = T ? new T.Vector3() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// үрээр тогтсон санамсаргүй тоо (mulberry32) ба Гауссын шуугиан
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const hashS = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// алдааны функц (Абрамовиц–Стеган 7.1.26) ба стандарт хэвийн тархалтын функц
function erf(x) { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
// монотон кубик Эрмитийн интерполяц (PCHIP)
function pchip(xs, ys) {
  const n = xs.length, h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i] || 1e-9; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) m[i] = 0; else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); } }
  return (x) => { if (x <= xs[0]) return ys[0] + m[0] * (x - xs[0]); if (x >= xs[n - 1]) return ys[n - 1] + m[n - 1] * (x - xs[n - 1]);
    let i = 0; while (i < n - 2 && x > xs[i + 1]) i++; const t = clamp((x - xs[i]) / h[i], 0, 1), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1]; };
}
// монотон функцын урвуу (хоёр хуваах арга)
function inv(f, y, a, b, it = 60) { let fa = f(a) - y; const fb = f(b) - y; if (fa * fb > 0) return Math.abs(fa) < Math.abs(fb) ? a : b; for (let i = 0; i < it; i++) { const m = (a + b) / 2, fm = f(m) - y; if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
function trapz(P) { let s = 0; for (let i = 1; i < P.length; i++) s += (P[i][0] - P[i - 1][0]) * (P[i][1] + P[i - 1][1]) / 2; return s; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line, fill}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, under, over, dark}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v, dk = !!o.dark;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || (dk ? "#0b1220" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1e293b" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.01, 0.1, 1, 10, 100, 1000, 1e4].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.1, 1, 10, 100, 1000, 1e4, 1e5].filter((v) => v >= ya * 0.999 && v <= yb * 1.001) : ticks(ya, yb, o.ny || 4));
  const lc = dk ? "#94a3b8" : "#475569";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lc; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lc; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.fill && s.pts.length > 1) { c.globalAlpha = 0.18; c.beginPath(); c.moveTo(sx(s.pts[0][0]), Y0 + ph); s.pts.forEach((p) => c.lineTo(sx(p[0]), sy(p[1]))); c.lineTo(sx(s.pts[s.pts.length - 1][0]), Y0 + ph); c.closePath(); c.fill(); c.globalAlpha = 1; }
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: dk ? "#0b1220" : "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}

/* ======================= 3D туслах (тоног төхөөрөмж) ======================= */
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// дугуй манометр / хэмжүүр: нүүр +z, {g, set(v)} — o: {r, min, max, unit, label, red: [a, b]}
function gauge(X, o = {}) {
  const r = o.r || 0.3, g = new T.Group(), mn = o.min ?? 0, mx = o.max ?? 100, A0 = -0.75 * Math.PI, A1 = 0.75 * Math.PI;
  const body = X.cyl(r, r, 0.12, o.body || "#cfd5dc", { m: 0.8, r: 0.3, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256);
  c.fillStyle = "#fbfbf7"; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.translate(128, 128);
  if (o.red) { const a = A0 + (o.red[0] - mn) / (mx - mn) * (A1 - A0), b = A0 + (o.red[1] - mn) / (mx - mn) * (A1 - A0); c.strokeStyle = "#dc2626"; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 104, a - Math.PI / 2, b - Math.PI / 2); c.stroke(); }
  const tk = ticks(mn, mx, 5);
  for (let i = 0; i <= 50; i++) { const a = A0 + i / 50 * (A1 - A0), L2 = i % 10 === 0 ? 18 : i % 5 === 0 ? 12 : 7; c.strokeStyle = "#111827"; c.lineWidth = i % 10 === 0 ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 112, -Math.cos(a) * 112); c.lineTo(Math.sin(a) * (112 - L2), -Math.cos(a) * (112 - L2)); c.stroke(); }
  c.font = F(20, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (const v of tk) { const a = A0 + (v - mn) / (mx - mn) * (A1 - A0); c.fillText(String(v), Math.sin(a) * 76, -Math.cos(a) * 76); }
  c.font = F(17, 700); c.fillStyle = "#475569"; c.fillText(o.unit || "", 0, 46); if (o.label) { c.font = F(14, 700); c.fillText(o.label, 0, 70); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.94, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.062; g.add(face);
  const ng = new T.BoxGeometry(0.02, r * 0.78, 0.006); ng.translate(0, r * 0.39 - r * 0.08, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  const hub = X.cyl(0.025, 0.025, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.072; g.add(hub);
  const rim = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.02, 8, 36), X.mat("#9aa3ad", { m: 0.85, r: 0.25 })); rim.position.z = 0.06; g.add(rim);
  let cur = mn; const set = (v) => { cur = fin(v, mn); needle.rotation.z = -(A0 + clamp((cur - mn) / (mx - mn), -0.02, 1.04) * (A1 - A0)); }; set(mn);
  return { g, needle, set, get v() { return cur; } };
}
// хоолойн шугам: цэгүүдийн дагуу шулуун хэсэг + тохой (бөмбөлөг); {g}
function pipeRun(X, pts, r, c, o = {}) {
  const g = new T.Group(), m = typeof c === "string" ? X.mat(c, o.mo || { m: 0.5, r: 0.4 }) : c;
  const geo = new T.CylinderGeometry(r, r, 1, o.seg || 12, 1, true); geo.translate(0, 0.5, 0);
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; g.add(seg(new T.Mesh(i === 1 ? geo : geo.clone(), m), a[0], a[1], a[2], b[0], b[1], b[2])); }
  for (let i = 1; i < pts.length - 1; i++) { const s = new T.Mesh(new T.SphereGeometry(r * 1.02, 10, 8), m); s.position.set(...pts[i]); g.add(s); }
  if (o.flanges) for (const i of o.flanges) { const p = pts[i]; const f = new T.Mesh(new T.CylinderGeometry(r * 1.7, r * 1.7, r * 0.6, 14), m); f.position.set(...p); g.add(f); }
  X.add(g); return g;
}
// босоо аппарат (багана): {g, shell, h, r} — бүрхүүл, дээд бөмбөгөр, юбка, тавцан, шат
function tower(X, o = {}) {
  const r = o.r || 0.4, h = o.h || 6, sk = o.skirt ?? 0.6, g = new T.Group(), c = o.c || "#cbd5e1";
  const sm = typeof c === "string" ? X.mat(c, { m: 0.55, r: 0.4, side: 2 }) : c;
  const skirt = X.cyl(r * 1.02, r * 1.08, sk, "#64748b", { m: 0.4, r: 0.6 }); g.add(skirt);
  const shell = new T.Mesh(new T.CylinderGeometry(r, r, h, 36, 1, true), sm); shell.position.y = sk + h / 2; g.add(shell);
  const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push([Math.cos(a) * r + 0.0001, Math.sin(a) * r * 0.5]); }
  const top = X.lathe(pts, sm); top.position.y = sk + h; g.add(top);
  const bot = X.lathe(pts.map(([x, y]) => [x, -y]), sm); bot.position.y = sk; g.add(bot);
  for (const y of o.rings || []) { const ring = new T.Mesh(new T.TorusGeometry(r * 1.01, 0.018, 6, 36), X.mat("#94a3b8", { m: 0.6 })); ring.rotation.x = Math.PI / 2; ring.position.y = sk + y; g.add(ring); }
  for (const y of o.platforms || []) {
    const pf = new T.Mesh(new T.RingGeometry(r * 1.02, r * 1.55, 32, 1, 0, Math.PI * 1.2), X.mat("#475569", { m: 0.5, r: 0.5, side: 2 })); pf.rotation.x = -Math.PI / 2; pf.rotation.z = -Math.PI * 0.1; pf.position.y = sk + y; g.add(pf);
    const rail = new T.Mesh(new T.TorusGeometry(r * 1.55, 0.012, 5, 32, Math.PI * 1.2), X.mat("#f59e0b", { r: 0.5 })); rail.rotation.x = Math.PI / 2; rail.rotation.z = -Math.PI * 0.1; rail.position.y = sk + y + 0.22; g.add(rail);
  }
  if (o.ladder) { const lx = -r * 1.08; [-0.07, 0.07].forEach((dz) => { const s = X.cyl(0.012, 0.012, sk + h, "#f59e0b", { seg: 6 }); s.position.set(lx, 0, dz); g.add(s); }); }
  return { g, shell, h, r, sk, topY: sk + h + r * 0.5 };
}
// хэвтээ сав (дрем): {g} — o: {r, len, c, saddle}
function hdrum(X, o = {}) {
  const r = o.r || 0.35, len = o.len || 1.6, g = new T.Group(), m = X.mat(o.c || "#cbd5e1", { m: 0.55, r: 0.4 }), y = o.y ?? r + 0.18;
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, len, 32, 1, true), m); sh.rotation.z = Math.PI / 2; sh.position.y = y; g.add(sh);
  [-1, 1].forEach((s) => { const cap = new T.Mesh(new T.SphereGeometry(r, 24, 12, 0, TAU, 0, Math.PI / 2), m); cap.scale.set(1, 0.5, 1); cap.rotation.z = -s * Math.PI / 2; cap.position.set(s * len / 2, y, 0); g.add(cap);
    if (o.saddle !== false) { const sd = X.box(0.12, y - r * 0.55, r * 1.5, "#475569", { m: 0.4 }); sd.position.set(s * len * 0.32, 0, 0); g.add(sd); } });
  return { g, y, r, len };
}
// төвөөс зугтаах насос + цахилгаан хөдөлгүүр (тэнхлэг x): {g, rotor}
function pump(X, o = {}) {
  const g = new T.Group(), s = o.s || 1, c = o.c || "#2563eb";
  g.add(X.box(1.2 * s, 0.08 * s, 0.5 * s, "#334155", { m: 0.4 }));
  const mot = X.cyl(0.17 * s, 0.17 * s, 0.6 * s, "#475569", { m: 0.5, r: 0.45 }); mot.rotation.z = Math.PI / 2; mot.position.set(-0.25 * s, 0.26 * s, 0); g.add(mot);
  for (let i = 0; i < 6; i++) { const fin2 = X.box(0.56 * s, 0.02 * s, 0.02 * s, "#334155"); const a = i / 6 * TAU; fin2.position.set(-0.25 * s, 0.26 * s + Math.sin(a) * 0.17 * s, Math.cos(a) * 0.17 * s); g.add(fin2); }
  const vol = X.cyl(0.2 * s, 0.2 * s, 0.14 * s, c, { m: 0.5, r: 0.4 }); vol.rotation.z = Math.PI / 2; vol.position.set(0.36 * s, 0.26 * s, 0); g.add(vol);
  const suc = X.cyl(0.06 * s, 0.06 * s, 0.2 * s, c, { m: 0.5 }); suc.rotation.z = Math.PI / 2; suc.position.set(0.43 * s, 0.26 * s, 0); g.add(suc);
  const dis = X.cyl(0.05 * s, 0.05 * s, 0.22 * s, c, { m: 0.5 }); dis.position.set(0.36 * s, 0.42 * s, 0); g.add(dis);
  const rotor = new T.Group(); rotor.position.set(0.05 * s, 0.26 * s, 0); g.add(rotor);
  const cp = X.cyl(0.07 * s, 0.07 * s, 0.14 * s, "#f59e0b", { m: 0.4 }); cp.rotation.z = Math.PI / 2; cp.position.x = -0.07 * s; rotor.add(cp);
  const key = X.box(0.14 * s, 0.03 * s, 0.15 * s, "#111827"); key.position.y = 0; rotor.add(key);
  return { g, rotor, inlet: [0.53 * s, 0.26 * s, 0], outlet: [0.36 * s, 0.53 * s, 0] };
}
// хийн баллон: {g} — o: {h, r, c, label}
function gasCyl(X, o = {}) {
  const g = new T.Group(), r = o.r || 0.32, h = o.h || 3.2, c = o.c || "#64748b";
  g.add(X.cyl(r, r, h, c, { m: 0.4, r: 0.4, seg: 24 }));
  const sh = X.sphere(r, c, { m: 0.4, r: 0.4 }); sh.scale.y = 0.7; sh.position.y = h; g.add(sh);
  const nk = X.cyl(0.07, 0.09, 0.25, "#9ca3af", { m: 0.8, r: 0.3 }); nk.position.y = h + r * 0.6; g.add(nk);
  const vl = X.cyl(0.06, 0.06, 0.18, "#c9a44c", { m: 0.85, r: 0.3 }); vl.rotation.z = Math.PI / 2; vl.position.set(0.08, h + r * 0.75, 0); g.add(vl);
  const hw = X.cyl(0.11, 0.11, 0.04, "#111827"); hw.position.y = h + r * 0.6 + 0.24; g.add(hw);
  if (o.label) { const t = X.text(o.label, { w: r * 1.7, size: 50, color: "#ffffff", bg: o.lbg || "#111827" }); t.position.set(0, h * 0.62, r + 0.01); g.add(t); }
  const chain = new T.Mesh(new T.TorusGeometry(r * 1.03, 0.012, 5, 28), X.mat("#9ca3af", { m: 0.8 })); chain.rotation.x = Math.PI / 2; chain.position.y = h * 0.7; g.add(chain);
  return { g, top: [0.2, h + r * 0.75, 0] };
}
// удирдах хавхлага (диафрагмын хөтлөгчтэй, иш хөдөлнө): тэнхлэг x-ийн дагуух хоолойд, {g, stem, set(0..1)}
function cvalve(X, o = {}) {
  const g = new T.Group(), s = o.s || 1, body = o.c || "#475569", act = o.act || "#1d4ed8";
  const bd = X.sphere(0.13 * s, body, { m: 0.5, r: 0.4 }); bd.scale.set(1.2, 1, 1); g.add(bd);
  [-1, 1].forEach((k) => { const f = X.cyl(0.11 * s, 0.11 * s, 0.05 * s, body, { m: 0.5 }); f.rotation.z = Math.PI / 2; f.position.x = k * 0.2 * s; g.add(f); });
  const bon = X.cyl(0.06 * s, 0.08 * s, 0.18 * s, body, { m: 0.5 }); bon.position.y = 0.1 * s; g.add(bon);
  [-1, 1].forEach((k) => { const y = X.box(0.025 * s, 0.34 * s, 0.03 * s, "#64748b", { m: 0.6 }); y.position.set(k * 0.07 * s, 0.26 * s, 0); g.add(y); });
  const stem = X.cyl(0.012 * s, 0.012 * s, 0.32 * s, "#e5e7eb", { m: 0.9, r: 0.2 }); stem.position.y = 0.22 * s; g.add(stem);
  const ind = X.box(0.08 * s, 0.015 * s, 0.03 * s, "#f59e0b"); ind.position.y = 0.4 * s; g.add(ind);
  const dome = X.lathe([[0.001, 0], [0.2 * s, 0], [0.22 * s, 0.04 * s], [0.2 * s, 0.1 * s], [0.12 * s, 0.15 * s], [0.001, 0.16 * s]], act, { r: 0.4, m: 0.3, side: 2 }); dome.position.y = 0.6 * s; g.add(dome);
  const lower = X.lathe([[0.001, 0], [0.12 * s, -0.04 * s], [0.2 * s, -0.08 * s], [0.22 * s, -0.11 * s], [0.001, -0.11 * s]].reverse(), act, { r: 0.4, m: 0.3, side: 2 }); lower.position.y = 0.71 * s; g.add(lower);
  const pos = X.rbox(0.14 * s, 0.16 * s, 0.1 * s, 0.02, "#e5e7eb", { r: 0.5 }); pos.position.set(0.18 * s, 0.32 * s, 0.05 * s); g.add(pos);
  return { g, stem, set(v) { const k = clamp(v, 0, 1); stem.position.y = 0.22 * s + 0.08 * s * k; ind.position.y = 0.4 * s + 0.08 * s * k; } };
}
// дөл (нэмэлт холилттой конусууд): {g, set(0..1)} — anim-аар анивчина
function flame(X, o = {}) {
  const g = new T.Group(), s = o.s || 1;
  const outer = new T.Mesh(new T.ConeGeometry(0.16 * s, 0.9 * s, 16, 1, true), basic(X, { c: o.c1 || "#ff9d3d", op: 0.55, add: true, side: true }));
  const inner = new T.Mesh(new T.ConeGeometry(0.08 * s, 0.42 * s, 16, 1, true), basic(X, { c: o.c2 || "#5fb3ff", op: 0.8, add: true, side: true }));
  outer.position.y = 0.45 * s; inner.position.y = 0.21 * s; g.add(outer, inner);
  let lv = 0, ph = Math.random() * 10;
  X.anim((dt, t) => { const f = lv * (0.9 + 0.1 * Math.sin(t * 21 + ph) + 0.05 * Math.sin(t * 37 + ph)); g.scale.set(Math.max(0.001, 0.6 + 0.4 * lv), Math.max(0.001, f), Math.max(0.001, 0.6 + 0.4 * lv)); g.visible = lv > 0.01; });
  return { g, set(v) { lv = clamp(v, 0, 1.6); }, get v() { return lv; } };
}
// ротаметр (шилэн конус хоолой, хөвүүр): {g, set(0..1)}
function rotameter(X, o = {}) {
  const g = new T.Group(), h = o.h || 1.2;
  const fr = X.box(0.26, h + 0.2, 0.08, "#334155", { m: 0.4 }); fr.position.z = -0.08; g.add(fr);
  [0, h + 0.1].forEach((y) => { const cap = X.cyl(0.07, 0.07, 0.1, "#9ca3af", { m: 0.8 }); cap.position.y = y; g.add(cap); });
  const tb = X.cyl(0.055, 0.04, h, X.glass(), { seg: 20 }); tb.position.y = 0.1; tb.renderOrder = 2; g.add(tb);
  const [cv, c] = canvas(64, 512); c.clearRect(0, 0, 64, 512); c.strokeStyle = "#e2e8f0"; c.fillStyle = "#e2e8f0"; c.font = F(18, 700);
  for (let i = 0; i <= 10; i++) { const y = 500 - i * 48; c.lineWidth = i % 5 ? 2 : 3; c.beginPath(); c.moveTo(0, y); c.lineTo(i % 5 ? 18 : 30, y); c.stroke(); if (i % 2 === 0) c.fillText(String(i * 10), 34, y + 6); }
  const sc = new T.Mesh(new T.PlaneGeometry(0.12, h), new T.MeshBasicMaterial({ map: ctex(cv), transparent: true, toneMapped: false })); sc.position.set(0.11, 0.1 + h / 2, -0.03); g.add(sc);
  const fl = X.cyl(0.035, 0.01, 0.06, o.fc || "#dc2626", { m: 0.6, r: 0.3 }); g.add(fl);
  let v = 0; const set = (f) => { v = clamp(f, 0, 1.05); fl.position.y = 0.12 + v * (h - 0.1) * 0.96; }; set(0);
  return { g, set, float: fl };
}
// дээжийн жижиг лонх (өнгөт шингэнтэй): {g, liq, setColor}
function vial(X, o = {}) {
  const g = new T.Group(), r = o.r || 0.16, h = o.h || 0.5;
  const gl = X.cyl(r, r, h, X.glass(), { seg: 20 }); gl.renderOrder = 2; g.add(gl);
  const lm = own(X, o.color || "#facc15", { r: 0.2, op: 0.85 });
  const liq = new T.Mesh(new T.CylinderGeometry(r * 0.9, r * 0.9, 1, 18), lm); liq.geometry.translate(0, 0.5, 0); liq.scale.y = h * (o.fill ?? 0.7); liq.position.y = 0.01; liq.renderOrder = 1; g.add(liq);
  const cap = X.cyl(r * 0.75, r * 0.75, 0.1, o.cap || "#111827", { r: 0.5 }); cap.position.y = h; g.add(cap);
  if (o.label) { const t = X.text(o.label, { w: Math.max(r * 2.4, 0.08 * o.label.length + 0.12), size: 44, color: "#111827", bg: "#fffbeb" }); t.position.set(0, h * 0.4, r + 0.02); g.add(t); }
  return { g, liq, mat: lm, setColor(hex, op) { lm.color.copy(X.col(hex)); if (op != null) lm.opacity = op; }, setFill(f) { liq.scale.y = Math.max(0.001, h * clamp(f, 0, 1)); liq.visible = f > 0.002; } };
}
// гэрэлт дохио (LED): {m, set(on, hex)}
function lamp(X, r = 0.05, hex = "#22c55e") {
  const m = new T.Mesh(new T.SphereGeometry(r, 14, 10), own(X, "#1f2937", { r: 0.3 }));
  return { m, set(on, h2) { const c = h2 || hex; m.material.color.copy(X.col(on ? c : "#1f2937")); m.material.emissive = X.col(on ? c : "#000000"); m.material.emissiveIntensity = on ? 1.6 : 0; } };
}
// сорох шүүгээ (хоосон бүрхүүл): {g}
function hood(X, w, h, d) {
  const g = new T.Group(), m = X.mat("#e5e7eb", { r: 0.55 });
  const back = new T.Mesh(new T.BoxGeometry(w, h, 0.08), m); back.position.set(0, h / 2, -d / 2); g.add(back);
  [-1, 1].forEach((s) => { const sd = new T.Mesh(new T.BoxGeometry(0.08, h, d), m); sd.position.set(s * w / 2, h / 2, 0); g.add(sd); });
  const top = new T.Mesh(new T.BoxGeometry(w + 0.08, 0.3, d), m); top.position.set(0, h + 0.15, 0); g.add(top);
  const sash = new T.Mesh(new T.BoxGeometry(w - 0.1, h * 0.45, 0.03), own(X, "#dbeafe", { op: 0.22, r: 0.05 })); sash.position.set(0, h * 0.78, d / 2 - 0.05); sash.renderOrder = 2; g.add(sash);
  const lip = X.box(w - 0.1, 0.06, 0.06, "#94a3b8", { m: 0.6 }); lip.position.set(0, h * 0.555, d / 2 - 0.05); g.add(lip);
  return g;
}

const MODES = {};

/* ======================= crude — Түүхий тосны үндсэн шинжилгээ ======================= */
const CRUDES = {
  tamsag: { n: "Тамсаг (Тосон-Уул XIX)", api: 39.0, S: 0.10, pp: 21, tan: 0.07, kw: 12.7, sed: 0.03, wax: true, c: "#3d2b16", tb: 0 },
  zuun: { n: "Зүүнбаян", api: 29.0, S: 0.20, pp: 18, tan: 0.32, kw: 12.25, sed: 0.05, wax: true, c: "#2a1d10" },
  brent: { n: "Brent (жишиг)", api: 38.3, S: 0.37, pp: -3, tan: 0.08, kw: 12.0, sed: 0.02, wax: false, c: "#2f2416" },
  urals: { n: "Urals", api: 31.0, S: 1.40, pp: -12, tan: 0.12, kw: 11.8, sed: 0.04, wax: false, c: "#1f1710" },
  espo: { n: "ESPO", api: 35.0, S: 0.60, pp: -20, tan: 0.05, kw: 12.05, sed: 0.02, wax: false, c: "#3a2d18" },
  arabh: { n: "Arab Heavy", api: 27.0, S: 2.90, pp: -30, tan: 0.20, kw: 11.75, sed: 0.06, wax: false, c: "#140e09" },
  unk: { n: "Үл мэдэгдэх дээж №7", api: 33.6, S: 0.95, pp: -9, tan: 0.92, kw: 11.45, sed: 0.08, wax: false, c: "#24190f" },
};
const sgApi = (api) => 141.5 / (api + 131.5), apiSg = (sg) => 141.5 / sg - 131.5;
// ASTM D1250-ийн ойролцоолол: тэлэлтийн коэффициент α (г/см³/°C) нягтаас
const alphaRho = (r15) => clamp(lerp(0.00072, 0.00063, (r15 - 0.78) / 0.17), 0.0006, 0.00074);
const apiClass = (a) => a > 31.1 ? "хөнгөн" : a >= 22.3 ? "дунд" : a >= 10 ? "хүнд" : "хэт хүнд";
const sClass = (s) => s < 0.5 ? "амтлаг (sweet)" : s <= 1.5 ? "хүхэрлэг (sour)" : "өндөр хүхэрлэг";
const kwClass = (k) => k >= 12.5 ? "парафинлаг" : k >= 11.5 ? "завсрын (холимог)" : k > 11 ? "нафтенлаг" : "нафтен-ароматлаг";

MODES.crude = (X) => {
  const crude = () => CRUDES[X.p.crude] || CRUDES.tamsag;
  // дээжийн «жинхэнэ» шинж: лавлах утгаас ±1 % (үр — тосны нэр)
  function truth() {
    const c = crude(), r = rng(hashS("crude:" + X.p.crude));
    const api = c.api * (1 + 0.01 * (r() * 2 - 1)), S = c.S * (1 + 0.01 * (r() * 2 - 1)), tan = c.tan * (1 + 0.01 * (r() * 2 - 1));
    const sg = sgApi(api), r15 = sg * 0.99904, tbK = (c.kw * sg) ** 3 / 1.8;
    return { api, S, tan, sg, r15, tbK, pp: c.pp, sed: c.sed, kw: c.kw, wax: c.wax, histErr: c.wax ? 3 * (1 + Math.floor(r() * 3)) : 0 };
  }
  let TR = truth(), R = rng(7), nAct = 0;
  const reseed = () => { R = rng(hashS(X.p.crude + "|" + (++nAct))); };
  const nz = (sd) => gss(R) * sd;

  /* ---- 3D: ареометрийн цилиндр ---- */
  const HX0 = -5.6, HZ0 = 0.6;
  const cylV = X.vessel("cyl", { r: 0.34, h: 3.5, color: crude().c, level: 0.84, op: 0.96, marks: 0 }); X.add(cylV.g, HX0, 0, HZ0);
  X.tag(cylV.glass, "Шилэн цилиндр (ASTM D1298) — ареометр чөлөөтэй хөвөх (хананаас ≥ 25 мм)");
  const hyd = new T.Group(); cylV.g.add(hyd);
  const bulb = X.sphere(0.12, "#e2e8f0", { m: 0.1, r: 0.1, seg: 20 }); bulb.scale.y = 2.4; bulb.position.y = 0.3; hyd.add(bulb);
  const ball = X.sphere(0.07, "#64748b", { m: 0.6, seg: 14 }); ball.position.y = 0.05; hyd.add(ball);
  const [scv, sc] = canvas(64, 512), stex = ctex(scv);
  const stem = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1.6, 14), new T.MeshStandardMaterial({ map: stex, roughness: 0.3 })); stem.geometry.translate(0, 0.8, 0); stem.position.y = 0.55; hyd.add(stem);
  X.tag(stem, "Ареометр (шкал 0.0005 г/см³) — тунгалаг бус тосонд менискийн дээд ирмэгээр уншина");
  const thermo = new T.Group(); cylV.g.add(thermo); thermo.position.set(0.17, 0.6, 0.08);
  thermo.add(X.cyl(0.018, 0.018, 3.2, X.glass(), { seg: 10 })); const thLiq = X.cyl(0.008, 0.008, 1, "#dc2626", { seg: 8 }); thermo.add(thLiq);
  X.tag(thermo, "Термометр (ASTM 12C) — дээжийн температур");
  let hRange = 0.8;
  function drawStem() {
    const c = sc; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 64, 512); c.fillStyle = "#0f172a"; c.font = F(16, 800); c.textAlign = "left";
    // доод хэсэг (≈ 0–0.31 стемийн урт) — шкал: дээрээс доош нягт өснө
    for (let i = 0; i <= 50; i++) { const y = 20 + i * 8.6, L2 = i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11; c.fillRect(0, y, L2, i % 10 === 0 ? 3 : 1.5); if (i % 10 === 0) c.fillText((hRange + i * 0.001).toFixed(2).slice(1), 33, y + 6); }
    stex.needsUpdate = true;
  }
  const hydLbl = X.label("", [HX0, 3.9, HZ0]);

  /* ---- 3D: центрифуг ---- */
  const CX = -2.7, CZ = 0.2;
  const cen = new T.Group(); X.add(cen, CX, 0, CZ);
  cen.add(X.rbox(2.1, 0.62, 1.9, 0.12, "#e8ecf1", { r: 0.45 }));
  const bowlW = new T.Mesh(new T.CylinderGeometry(0.86, 0.86, 0.75, 36, 1, true), own(X, "#94a3b8", { op: 0.3, r: 0.2, side: true })); bowlW.position.y = 0.6 + 0.375; bowlW.renderOrder = 2; cen.add(bowlW);
  const bowlF = X.cyl(0.86, 0.86, 0.03, "#1f2937", { r: 0.6 }); bowlF.position.y = 0.6; cen.add(bowlF);
  const brim = new T.Mesh(new T.TorusGeometry(0.87, 0.035, 8, 40), X.mat("#cbd5e1", { m: 0.5, r: 0.4 })); brim.rotation.x = Math.PI / 2; brim.position.y = 1.35; cen.add(brim);
  const cscr = X.screen(0.9, 0.28, { px: 300, bg: "#0b1a12", fg: "#7dffb2", init: "0 rpm" }); cscr.mesh.position.set(-0.35, 0.33, 0.957); cen.add(cscr.mesh);
  const ckn = X.cyl(0.1, 0.1, 0.08, "#111827"); ckn.rotation.x = Math.PI / 2; ckn.position.set(0.55, 0.32, 0.96); cen.add(ckn);
  const lidP = new T.Group(); lidP.position.set(0, 1.37, -0.88); cen.add(lidP);
  const lid = X.cyl(0.9, 0.9, 0.07, "#cbd5e1", { r: 0.45, seg: 36 }); lid.position.z = 0.88; lidP.add(lid);
  const lwin = X.cyl(0.45, 0.45, 0.02, own(X, "#1e293b", { op: 0.5, r: 0.1 })); lwin.position.set(0, 0.07, 0.88); lidP.add(lwin);
  X.tag(cen, "Халаадаг центрифуг (ASTM D4007: 60 °C, 600 rcf, 10 мин), r = 20 см");
  const rotor = new T.Group(); rotor.position.set(0, 0.62, 0); cen.add(rotor);
  rotor.add(X.cyl(0.12, 0.12, 0.62, "#9ca3af", { m: 0.85, r: 0.25 }));
  const tubeG = [], tubeLay = [];
  const coneGeo = new T.LatheGeometry([[0.001, 0], [0.02, 0.02], [0.06, 0.22], [0.075, 0.6], [0.085, 0.62]].map(([x, y]) => new T.Vector2(x, y)), 18);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU, arm = X.box(0.08, 0.05, 0.62, "#9ca3af", { m: 0.85, r: 0.25 }); arm.position.set(Math.sin(a) * 0.3, 0.58, Math.cos(a) * 0.3); arm.rotation.y = a; rotor.add(arm);
    const piv = new T.Group(); piv.position.set(Math.sin(a) * 0.6, 0.62, Math.cos(a) * 0.6); piv.rotation.y = a; rotor.add(piv);
    const tb = new T.Group(); piv.add(tb); tb.position.y = -0.6;
    const gl = new T.Mesh(i ? coneGeo.clone() : coneGeo, X.glass()); gl.renderOrder = 2; tb.add(gl);
    const oil = new T.Mesh(new T.CylinderGeometry(0.068, 0.045, 0.34, 14), own(X, crude().c, { r: 0.3, op: 0.92 })); oil.position.y = 0.36; tb.add(oil);
    const wat = new T.Mesh(new T.CylinderGeometry(0.03, 0.006, 0.1, 12), own(X, "#93c5fd", { r: 0.2, op: 0.9 })); wat.geometry.translate(0, 0.05, 0); wat.position.y = 0.01; tb.add(wat);
    const cup = X.cyl(0.1, 0.1, 0.48, X.mat("#64748b", { m: 0.7, r: 0.3, side: 2 }), { open: true }); cup.position.y = 0.16; tb.add(cup);
    tubeG.push({ piv, tb }); tubeLay.push({ oil, wat });
  }

  /* ---- 3D: урсахаа болих цэгийн банн ---- */
  const BX = 0.75, BZ = 0.35;
  const bath = new T.Group(); X.add(bath, BX, 0, BZ);
  bath.add(X.rbox(1.8, 1.25, 1.5, 0.1, "#f1f5f9", { r: 0.5 }));
  const bliq = X.cyl(0.62, 0.62, 0.02, own(X, "#7dd3fc", { op: 0.7, r: 0.1 })); bliq.position.y = 1.2; bath.add(bliq);
  const bscr = X.screen(0.7, 0.26, { px: 240, bg: "#0b1220", fg: "#93c5fd", init: "−33 °C" }); bscr.mesh.position.set(-0.4, 0.75, 0.757); bath.add(bscr.mesh);
  const frost = X.cyl(0.66, 0.66, 0.06, own(X, "#e0f2fe", { op: 0.55, r: 0.9 })); frost.position.y = 1.21; bath.add(frost);
  X.tag(bath, "Хөргөх банн (−18 / −33 / −51 °C), D97 цилиндр хүрэм");
  const jar = new T.Group(); X.add(jar, BX, 0.55, BZ);
  const jarGl = X.cyl(0.16, 0.16, 1.0, X.glass(), { seg: 22 }); jarGl.renderOrder = 2; jar.add(jarGl);
  const jarOil = new T.Mesh(new T.CylinderGeometry(0.145, 0.145, 0.5, 20), own(X, crude().c, { r: 0.25, op: 0.95 })); jarOil.position.y = 0.27; jar.add(jarOil);
  const surfP = new T.Group(); surfP.position.y = 0.52; jar.add(surfP);
  const jarSurf = new T.Mesh(new T.CircleGeometry(0.15, 20), own(X, mix(crude().c, "#7c5a2b", 0.4), { r: 0.1, side: true })); jarSurf.rotation.x = -Math.PI / 2; surfP.add(jarSurf);
  const cork = X.cyl(0.17, 0.15, 0.14, "#a16207", { r: 0.9 }); cork.position.y = 1.0; jar.add(cork);
  const jth = X.cyl(0.015, 0.015, 1.1, X.glass(), { seg: 8 }); jth.position.y = 0.32; jar.add(jth);
  X.tag(jar, "Туршилтын хуруу шил (D97) — 3 °C тутам гаргаж хазайлгана (≤ 3 с)");
  const jarLbl = X.label("", [BX, 2.25, BZ]);

  /* ---- 3D: EDXRF ---- */
  const RX = 3.5, RZ = -0.6;
  const xrf = X.device({ w: 1.9, h: 0.95, d: 1.6, color: "#dfe6ee", screen: { w: 1.3, h: 0.5, y: 0.62, bg: "#06121f", px: 420 }, label: "EDXRF · S", labelY: 0.16 }); X.add(xrf.g, RX, 0, RZ);
  const xlid = new T.Group(); xlid.position.set(0.35, 0.95, -0.69); xrf.g.add(xlid);
  const xl0 = X.cyl(0.32, 0.32, 0.1, "#475569", { m: 0.5, r: 0.4 }); xl0.position.z = 0.34; xlid.add(xl0);
  const xcup = new T.Group(); X.add(xcup, RX + 0.35, 0.95, RZ - 0.35); xcup.add(X.cyl(0.14, 0.14, 0.22, "#f8fafc", { r: 0.4 })); const cupOil = X.cyl(0.12, 0.12, 0.02, crude().c); cupOil.position.y = 0.2; xcup.add(cupOil);
  const rad = X.text("☢ X-ray", { w: 0.5, size: 40, color: "#111827", bg: "#facc15" }); rad.position.set(0.62, 0.35, 0.805); xrf.g.add(rad);
  X.tag(xrf.g, "EDXRF хүхэр анализатор (ASTM D4294): S-Kα 2.31 кэВ, шугаман тохируулга");

  /* ---- 3D: автомат титратор ---- */
  const AX = 6.1, AZ = 0.3;
  const tit = X.device({ w: 1.8, h: 0.6, d: 1.5, color: "#e5e7eb", screen: { w: 1.1, h: 0.36, y: 0.38, bg: "#0b1a12", px: 360 }, label: "", labelY: 0.1 }); X.add(tit.g, AX, 0, AZ);
  const st = X.stand(4.2); X.add(st.g, AX + 0.1, 0.6, AZ - 0.2);
  const bur = X.vessel("burette", { r: 0.06, h: 3.0, color: "#e0f2fe", level: 0.9, op: 0.4 }); st.clamp(3.3, 1.1).add(bur.g); bur.g.position.y = -2.95;
  X.tag(bur.g, "Бюретка — 0.1 М KOH изопропанолд");
  const tb2 = X.vessel("beaker", { r: 0.32, h: 0.7, color: "#3b2a17", level: 0.45, op: 0.9 }); X.add(tb2.g, AX + 0.15, 0.72, AZ + 0.25);
  const elec = X.cyl(0.035, 0.035, 1.4, "#1e3a8a", { r: 0.3 }); X.add(elec, AX + 0.32, 0.86, AZ + 0.22); elec.rotation.z = 0.12;
  X.tag(elec, "Хосолсон шилэн pH электрод (D664) — мВ");
  const stir = X.cyl(0.32, 0.32, 0.12, "#e5e7eb", { r: 0.5 }); X.add(stir, AX + 0.15, 0.6, AZ + 0.25);
  X.tag(tb2.g, "Титрлэх аяга: 20 г дээж + 125 мл толуол/изопропанол/ус");

  /* ---- 3D: тавиур дээрх дээж, самбар ---- */
  const bottles = Object.entries(CRUDES).map(([k, c], i) => { const b = X.bottle({ color: c.c, label: c.n.split(" ")[0], h: 0.85, r: 0.2 }); X.add(b, -7.3 + (i % 4) * 0.48, 0, -1.7 + Math.floor(i / 4) * 0.55); b.userData.k = k; return b; });
  bottles.forEach((b) => X.tag(b, "Түүхий тосны дээж: " + CRUDES[b.userData.k].n, () => { X.setParam("crude", b.userData.k); I.onParam("crude", b.userData.k); }));
  const bd = board(X, 6.4, 2.7, { px: 1200, y: 2.0 }); X.add(bd.g, 0.6, 0, -3.05);
  X.tag(bd.g, "Дээжийн паспорт: API–S ангиллын диаграм");
  X.label("Ареометр", [HX0, 4.3, HZ0]); X.label("Центрифуг", [CX, 2.2, CZ]); X.label("D97 банн", [BX, 1.6, BZ + 0.8]); X.label("EDXRF", [RX, 1.5, RZ + 0.4]); X.label("Титратор", [AX, 4.0, AZ]);
  const ov = X.overlay({ title: "Ареометрийн шкал", w: 230, h: 230, hidden: true });

  /* ---- төлөв ---- */
  let mode = "idle", tq = 0, spin = 0, rotA = 0, lastTest = "bars";
  let M = {}; // хэмжсэн утгууд
  let pour = null, titr = null, xrfRun = null, cool = [];
  const BATHR = { "-18": -6, "-33": -24, "-51": -42 };
  const bathT = () => +X.p.bath;
  const rcf = () => 1.118e-5 * 20 * (+X.p.rpm) ** 2;
  function chartFor(kind) {
    lastTest = kind;
    if (kind === "titr") X.chartCfg({ x: "KOH 0.1 М, мл", y: "E, мВ", type: "line", fit: false, logy: false, xr: null, yr: null, series: [{ n: "E(V)", c: "#2563eb" }, { n: "dE/dV (×0.1)", c: "#e11d48" }], lines: [] });
    else if (kind === "xrf") X.chartCfg({ x: "S, % (жишиг)", y: "Тоолол, имп/с", type: "scatter", fit: true, xr: null, yr: null, series: [{ n: "Тохируулгын жишиг", c: "#2563eb" }, { n: "Дээж", c: "#e11d48" }], lines: [] });
    else if (kind === "pour") X.chartCfg({ x: "t, мин", y: "T, °C", type: "line", fit: false, xr: null, yr: null, series: [{ n: "Дээжийн T", c: "#2563eb" }, { n: "Шалгалтын цэг", c: "#e11d48" }], lines: [{ y: bathT(), n: "Банн " + bathT() + " °C", c: "#0891b2" }] });
    else X.chartCfg({ x: "Түүхий тос", y: "API° (улаан — хүхэрлэг)", type: "line", fit: false, xr: null, yr: [0, 50], series: [{ n: "" }], lines: [{ y: 31.1, n: "хөнгөн > 31.1°", c: "#16a34a" }, { y: 22.3, n: "хүнд < 22.3°", c: "#b45309" }] });
    X.plotClear(); if (kind === "bars") drawBars();
  }
  function drawBars() {
    const L2 = [["Brent", 38.3, 0.37], ["Urals", 31, 1.4], ["ESPO", 35, 0.6], ["A.Heavy", 27, 2.9], ["Тамсаг", 39, 0.1]].map(([n, a, s]) => [n, a, s < 0.5 ? "#16a34a" : "#dc2626"]);
    if (M.api != null) L2.push(["Дээж", +M.api.toFixed(1), M.S == null ? "#2563eb" : M.S < 0.5 ? "#15803d" : "#b91c1c"]);
    X.bars(L2);
  }

  function results() {
    const r = {};
    if (M.read != null) { r.a = alphaRho(M.read); r.r15 = M.read + r.a * (M.T - 15); r.sg = r.r15 / 0.99904; r.api = apiSg(r.sg); }
    if (M.bsw != null && r.r15 != null) { const w = M.bsw / 100; r.r15d = (r.r15 - w * 0.999) / (1 - w); r.apid = apiSg(r.r15d / 0.99904); }
    if (M.S != null) r.Sd = M.bsw != null ? M.S / (1 - M.bsw / 100) : null;
    if (r.sg) r.kw = Math.cbrt(1.8 * TR.tbK) / (r.r15d ? r.r15d / 0.99904 : r.sg);
    return r;
  }
  function priceHint(r) {
    const api = r.apid ?? r.api, S = r.Sd ?? M.S; if (api == null || S == null) return null;
    return 0.35 * (api - 38.3) - 2.8 * (S - 0.37) - (M.tan > 0.5 ? 1.5 * (M.tan - 0.5) : 0) - (M.pp > 15 ? 0.8 : 0);
  }
  function drawBoard() {
    const r = results();
    bd.scr.set((c, W, H) => {
      txt(c, "Дээжийн паспорт — " + crude().n, 24, 34, { f: F(34, 800) });
      const g1 = gplot(c, 10, 64, 620, H - 70, [], { xr: [15, 45], yr: [0, 3.2], xt: [15, 20, 22.3, 25, 30, 31.1, 35, 40, 45], yt: [0, 0.5, 1, 1.5, 2, 2.5, 3], xl: "API°", yl: "S, %", fs: 22,
        under: (sx, sy) => { c.fillStyle = "rgba(22,163,74,.10)"; c.fillRect(sx(31.1), sy(0.5), sx(45) - sx(31.1), sy(0) - sy(0.5)); c.fillStyle = "rgba(220,38,38,.07)"; c.fillRect(sx(15), sy(3.2), sx(22.3) - sx(15), sy(0) - sy(3.2));
          txt(c, "хөнгөн · амтлаг", sx(38), sy(0.25), { f: F(20, 700), c: "#15803d", a: "center" }); txt(c, "хүнд", sx(18.6), sy(2.9), { f: F(20, 700), c: "#b91c1c", a: "center" });
          c.strokeStyle = "#94a3b8"; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(sx(31.1), sy(0)); c.lineTo(sx(31.1), sy(3.2)); c.moveTo(sx(22.3), sy(0)); c.lineTo(sx(22.3), sy(3.2)); c.moveTo(sx(15), sy(0.5)); c.lineTo(sx(45), sy(0.5)); c.stroke(); c.setLineDash([]); },
        over: (sx, sy) => {
          for (const [k, cc] of Object.entries(CRUDES)) { if (k === "unk") continue; c.fillStyle = "#475569"; c.beginPath(); c.arc(sx(cc.api), sy(cc.S), 7, 0, TAU); c.fill(); txt(c, cc.n.split(" ")[0], sx(cc.api) + 10, sy(cc.S) - 12, { f: F(18, 700), c: "#334155", halo: "#fff" }); }
          const api = r.apid ?? r.api, S = M.S; if (api != null && S != null) { c.fillStyle = "#e11d48"; c.beginPath(); c.arc(sx(api), sy(S), 11, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 3; c.stroke(); txt(c, "ДЭЭЖ", sx(api) + 14, sy(S) + 16, { f: F(22, 800), c: "#e11d48", halo: "#fff" }); }
        } });
      const x0 = 660; let y = 90; const L3 = (a, b, col) => { txt(c, a, x0, y, { f: F(23, 700), c: "#334155" }); txt(c, b, W - 24, y, { f: F(24, 800), c: col || "#0f172a", a: "right" }); y += 38; };
      L3("ρ₁₅ (засвартай)", r.r15 != null ? r.r15.toFixed(4) + " г/см³" : "—"); L3("API° (хуурай)", r.api != null ? nf(r.apid ?? r.api, 1) + " — " + apiClass(r.apid ?? r.api) : "—");
      L3("BS&W", M.bsw != null ? M.bsw.toFixed(2) + " %" : "—", M.bsw > 0.5 ? "#dc2626" : null); L3("Урсахаа болих цэг", M.pp != null ? nfs(M.pp, 0) + " °C" : "—");
      L3("Хүхэр S", M.S != null ? M.S.toFixed(3) + " % — " + sClass(M.S).split(" ")[0] : "—"); L3("TAN", M.tan != null ? M.tan.toFixed(2) + " мг KOH/г" : "—", M.tan > 0.5 ? "#dc2626" : null);
      L3("Ватсон K", r.kw != null ? r.kw.toFixed(2) + " — " + kwClass(r.kw) : "—");
      const ph = priceHint(r); L3("Brent-тэй харьц. (жишээ)", ph != null ? (ph >= 0 ? "+" : "−") + Math.abs(ph).toFixed(1) + " $/бар" : "—", ph != null ? (ph >= 0 ? "#15803d" : "#b91c1c") : null);
    });
  }
  function drawOv() {
    const o = ov.ctx, W = ov.W, H = ov.H; o.fillStyle = "#0b1020"; o.fillRect(0, 0, W, H);
    if (lastTest === "spin" || (mode === "spin")) {
      ov.title("Конус хуруу шил (100 мл)");
      const rd = M.tubes || [0, 0], cx = [70, 160];
      cx.forEach((x, i) => { o.strokeStyle = "#cbd5e1"; o.lineWidth = 2; o.beginPath(); o.moveTo(x - 30, 20); o.lineTo(x - 22, 140); o.lineTo(x - 4, 205); o.lineTo(x + 4, 205); o.lineTo(x + 22, 140); o.lineTo(x + 30, 20); o.stroke();
        o.fillStyle = crude().c; o.beginPath(); o.moveTo(x - 29, 40); o.lineTo(x - 22, 140); o.lineTo(x - 4, 204); o.lineTo(x + 4, 204); o.lineTo(x + 22, 140); o.lineTo(x + 29, 40); o.fill();
        const wv = rd[i] || 0, hh = clamp(wv / 0.2, 0, 1) * 55; o.fillStyle = "#93c5fd"; o.beginPath(); o.moveTo(x - 4 - hh * 0.3, 204 - hh); o.lineTo(x + 4 + hh * 0.3, 204 - hh); o.lineTo(x + 4, 204); o.lineTo(x - 4, 204); o.fill();
        o.fillStyle = "#e2e8f0"; o.font = F(10, 700); for (let k = 0; k <= 4; k++) { const yy = 204 - k * 13.75; o.fillRect(x + 6 + k * 0.8, yy, 8, 1); if (k % 2 === 0) o.fillText((k * 0.05).toFixed(2), x + 16, yy + 3); }
        txt(o, (wv).toFixed(3) + " мл", x, 222, { f: F(12, 800), c: "#7dffb2", a: "center" }); });
      return;
    }
    ov.title("Ареометрийн шкал (томруулсан)");
    const rd = M.read ?? (TR.r15 - alphaRho(TR.r15) * (+X.p.T - 15)), k = 6000, yS = H * 0.52, Y = (v) => yS + (v - rd) * k, sx0 = W / 2 - 22;
    o.fillStyle = "#f8fafc"; o.fillRect(sx0, 0, 44, H);
    o.fillStyle = crude().c; o.globalAlpha = 0.72; o.fillRect(0, yS, W, H - yS); o.globalAlpha = 1;
    for (let i = Math.floor((rd - 0.025) / 0.0005); i <= Math.ceil((rd + 0.025) / 0.0005); i++) { const v = i * 0.0005, y = Y(v); if (y < 0 || y > H) continue;
      const big = i % 10 === 0, mid = i % 2 === 0; o.fillStyle = y > yS ? "#cbd5e1" : "#0f172a"; o.fillRect(sx0, y, big ? 30 : mid ? 19 : 10, big ? 2.2 : 1);
      if (big) txt(o, v.toFixed(3), sx0 + 50, y, { f: F(12, 800), c: "#e2e8f0", halo: "#0b1020", hw: 3 }); }
    o.strokeStyle = "#a16207"; o.lineWidth = 3; o.beginPath(); o.moveTo(0, yS); o.lineTo(sx0 - 9, yS); o.quadraticCurveTo(sx0 - 1, yS - 1, sx0, yS - 9); o.moveTo(W, yS); o.lineTo(sx0 + 53, yS); o.quadraticCurveTo(sx0 + 45, yS - 1, sx0 + 44, yS - 9); o.stroke();
    o.strokeStyle = "#fde047"; o.lineWidth = 1.5; o.setLineDash([4, 3]); o.beginPath(); o.moveTo(0, yS - 9); o.lineTo(W, yS - 9); o.stroke(); o.setLineDash([]);
    txt(o, "менискийн дээд ирмэг", 6, yS - 20, { f: F(11, 700), c: "#fde047", halo: "#0b1020", hw: 3 });
    txt(o, M.read != null ? `ρ(T) = ${M.read.toFixed(4)}  T = ${M.T.toFixed(1)} °C` : "Ареометрийг хөвүүлнэ үү", W / 2, H - 14, { f: F(12, 800), c: "#7dffb2", a: "center", halo: "#0b1020", hw: 3 });
  }
  function drawXrf(peak) {
    xrf.scr.set((c, W, H) => {
      c.fillStyle = "#06121f"; c.fillRect(0, 0, W, H);
      const S = TR.S * (1 - (+X.p.water + TR.sed) / 100), pk = peak ?? 0;
      c.strokeStyle = "#334155"; c.lineWidth = 1; c.beginPath(); c.moveTo(20, H - 22); c.lineTo(W - 10, H - 22); c.stroke();
      c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.beginPath();
      for (let i = 0; i <= 200; i++) { const e = 1.5 + i / 200 * 2.5, y = 0.08 + 0.05 * Math.exp(-(e - 1.5) * 0.6) + pk * (0.85 * S / 3 * Math.exp(-((e - 2.31) ** 2) / 0.004) + 0.12 * Math.exp(-((e - 2.96) ** 2) / 0.004) + 0.5 * Math.exp(-((e - 2.7) ** 2) / 0.006));
        const x = 20 + i / 200 * (W - 30), yy = H - 22 - clamp(y, 0, 1) * (H - 40); i ? c.lineTo(x, yy) : c.moveTo(x, yy); }
      c.stroke(); txt(c, "S Kα 2.31", 20 + (2.31 - 1.5) / 2.5 * (W - 30), 14, { f: MONO(12), c: "#fde047", a: "center" }); txt(c, "Rh L", 20 + (2.7 - 1.5) / 2.5 * (W - 30), 14, { f: MONO(11), c: "#94a3b8", a: "center" });
      txt(c, M.S != null ? `S = ${M.S.toFixed(3)} %` : "кэВ →", W - 12, H - 10, { f: MONO(14), c: "#7dffb2", a: "right" });
    });
  }

  /* ---- үйлдлүүд ---- */
  function startHydro() {
    if (mode !== "idle") return X.note("Өмнөх туршилт дуусахыг хүлээнэ үү", true);
    reseed(); const T0 = +X.p.T, w = (+X.p.water + TR.sed) / 100;
    const rT = (1 - w) * (TR.r15 - alphaRho(TR.r15) * (T0 - 15)) + w * 0.998;
    let err = nz(0.00025); if (T0 < TR.pp + 3) { err += 0.003 + R() * 0.004; X.note(`T = ${T0} °C нь урсахаа болих цэгт (${TR.pp} °C) ойр — парафин талсжиж ареометр гацна. ≥ ${TR.pp + 9} °C хүртэл халаана`, true); }
    M.read = Math.round((rT + err) / 0.0005) * 0.0005; M.T = T0 + nz(0.1); M.rTrue = rT;
    hRange = Math.floor(M.read * 20) / 20; drawStem();
    mode = "hydro"; tq = 0; chartFor("bars"); X.step(0);
  }
  function startSpin() {
    if (mode !== "idle") return X.note("Өмнөх туршилт дуусахыг хүлээнэ үү", true);
    reseed(); const bsw = +X.p.water + TR.sed, g = rcf();
    let eff = g >= 500 ? 1 : (g / 500) ** 1.3; if (!X.p.heat) eff *= +X.p.water > 0.3 ? 0.55 : 0.8;
    const per = 50 * bsw / 100 * eff;
    M.tubes = [0, 1].map(() => Math.max(0, Math.round((per + nz(0.008)) / 0.025) * 0.025));
    M.bsw = (M.tubes[0] + M.tubes[1]); M.rcf = g; M.eff = eff;
    if (g < 500) X.note(`rcf = ${g.toFixed(0)} < 500 — усны дусал бүрэн тунахгүй, BS&W бага гарна`, true);
    if (!X.p.heat) X.note("60 °C-т халаагаагүй — эмульс задрахгүй, ус бүрэн ялгарахгүй", true);
    mode = "spin"; tq = 0; ov.show(true); X.step(2);
  }
  function startPour() {
    if (mode !== "idle") return X.note("Өмнөх туршилт дуусахыг хүлээнэ үү", true);
    if (!pour) {
      reseed(); const ppE = TR.pp - (TR.wax && !X.p.preheat ? TR.histErr : 0);
      const start = 3 * Math.ceil((ppE + 12) / 3);
      pour = { ppE, Tcheck: start, Tj: X.p.preheat ? 45 : Math.max(start + 6, 24), t: 0, done: false, last: null }; cool = [];
      if (TR.wax && !X.p.preheat) X.note("Дээжийг 45 °C хүртэл урьдчилан халаагаагүй — парафины дулааны түүх арилаагүй, цэг доогуур гарна", true);
      chartFor("pour");
    }
    if (pour.done) return X.note("Туршилт дууссан — «Эхнээс» эсвэл тосыг солино уу");
    if (pour.Tcheck < BATHR[X.p.bath]) { X.note(`Банн ${X.p.bath} °C — дээж ${BATHR[X.p.bath]} °C-ээс доош хөрөхгүй. Илүү хүйтэн банн сонгоно уу`, true); return; }
    mode = "pour"; tq = 0; pour.target = pour.Tcheck; X.step(3);
  }
  function startXrf() {
    if (mode !== "idle") return X.note("Өмнөх туршилт дуусахыг хүлээнэ үү", true);
    reseed(); const w = (+X.p.water + TR.sed) / 100, Sw = TR.S * (1 - w), rate = 120 + 5200 * Sw, N = rate * 60, Nm = N + nz(Math.sqrt(N));
    xrfRun = { N: Nm, Sw }; M.S = (Nm / 60 - 120) / 5200; M.Scounts = Nm / 60;
    mode = "xrf"; tq = 0; chartFor("xrf");
    const stds = [0, 0.25, 0.5, 1, 2, 3, 4]; X.plotSet(0, stds.map((s) => { const n2 = (120 + 5200 * s) * 60; return [s, +((n2 + nz(Math.sqrt(n2))) / 60).toFixed(1)]; })); X.step(4);
  }
  function startTitr() {
    if (mode !== "idle") return X.note("Өмнөх туршилт дуусахыг хүлээнэ үү", true);
    reseed(); const m = 20, Mk = 0.1, Vb = 0.06, Vep = TR.tan * m / (Mk * 56.1) + Vb;
    titr = { m, Mk, Vb, Vep, V: 0, pts: [], end: Vep + 0.5 + 0.15 * Vep }; mode = "titr"; tq = 0; chartFor("titr"); tb2.setColor(crude().c, 0.9); X.step(4);
  }
  const Ecurve = (V, t) => -20 - 25 * V - 160 / (1 + Math.exp(-(V - t.Vep) / 0.022)) + nz(2);
  function finishTitr() {
    const p = titr.pts; let best = 0, iB = 1;
    for (let i = 2; i < p.length - 2; i++) { const d = -(p[i + 2][1] - p[i - 2][1]) / (p[i + 2][0] - p[i - 2][0]); if (d > best) { best = d; iB = i; } }
    const Vx = p[iB][0]; M.tan = Math.max(0, (Vx - titr.Vb) * titr.Mk * 56.1 / titr.m); M.Vep = Vx;
    X.plotSet(1, p.slice(2, -2).map((q, i) => [q[0], -0.1 * (p[i + 4][1] - p[i][1]) / Math.max(1e-6, p[i + 4][0] - p[i][0]) - 80]));
    X.chartCfg({ lines: [{ x: +Vx.toFixed(3), n: `V = ${Vx.toFixed(3)} мл`, c: "#16a34a" }] });
    X.note(`Эквивалент цэг ${Vx.toFixed(3)} мл → TAN = ${M.tan.toFixed(2)} мг KOH/г`); drawBoard();
  }
  function record() {
    const r = results(); let n = 0;
    if (M.read != null) { X.row(["Нягт (ареометр)", `${M.read.toFixed(4)} г/см³ @ ${M.T.toFixed(1)} °C`, `ρ₁₅ = ${r.r15.toFixed(4)}; API = ${r.api.toFixed(1)}°` + (r.apid != null ? ` (хуурай ${r.apid.toFixed(1)}°)` : ""), apiClass(r.apid ?? r.api)]); n++; }
    if (M.bsw != null) { X.row(["BS&W (D4007)", `${M.tubes[0].toFixed(3)} + ${M.tubes[1].toFixed(3)} мл`, `${M.bsw.toFixed(2)} % (rcf ${M.rcf.toFixed(0)})`, M.bsw <= 0.5 ? "≤ 0.5 % — хэвийн" : "> 0.5 % — эзлэхүүнээс хасна"]); n++; }
    if (M.pp != null) { X.row(["Урсахаа болих цэг (D97)", `урсахгүй ${nfs(M.pp - 3, 0)} °C`, `${nfs(M.pp, 0)} °C`, M.pp > 10 ? "парафинлаг — халаалт/депрессатор" : M.pp > -6 ? "дунд" : "бага хөлддөг"]); n++; }
    if (M.S != null) { X.row(["Хүхэр (EDXRF D4294)", `${M.Scounts.toFixed(0)} имп/с → ${M.S.toFixed(3)} %`, r.Sd != null ? `хуурай: ${r.Sd.toFixed(3)} %` : "—", sClass(r.Sd ?? M.S)]); n++; }
    if (M.tan != null) { X.row(["Хүчлийн тоо TAN (D664)", `V = ${M.Vep.toFixed(3)} мл, Vb = 0.060`, `${M.tan.toFixed(2)} мг KOH/г`, M.tan > 0.5 ? "> 0.5 — нафтены хүчил, зэврэлтийн эрсдэл" : "хэвийн"]); n++; }
    if (r.kw != null) { X.row(["Ватсоны K", `T_b = ${(TR.tbK - 273.15).toFixed(0)} °C (ИБЦ)`, r.kw.toFixed(2), kwClass(r.kw)]); n++; }
    if (!n) return X.note("Хэмжилт хийгээгүй байна", true);
    X.step(5); summary();
  }
  function summary() {
    const r = results(), api = r.apid ?? r.api, ph = priceHint(r);
    if (api == null) return;
    X.result(`<b>${crude().n}</b>: API = <b>${api.toFixed(1)}°</b> (${apiClass(api)})` + (M.S != null ? `, S = <b>${(r.Sd ?? M.S).toFixed(2)} %</b> (${sClass(r.Sd ?? M.S)})` : "") + (M.pp != null ? `, урсахаа болих цэг <b>${nfs(M.pp, 0)} °C</b>` : "") + (M.tan != null ? `, TAN = ${M.tan.toFixed(2)}` : "") + (r.kw != null ? `, K<sub>w</sub> = ${r.kw.toFixed(2)} → ${kwClass(r.kw)}` : "") + "." +
      (M.bsw != null ? ` Цэвэр стандарт эзлэхүүн NSV = GSV·(1 − ${(M.bsw / 100).toFixed(4)}).` : "") + (ph != null ? ` Үнийн зөрүү (жишээ томьёо): ${(ph >= 0 ? "+" : "−") + Math.abs(ph).toFixed(1)} $/баррель Brent-тэй харьцуулахад.` : "") +
      (M.pp != null && M.pp > 15 ? " ⚠️ Өндөр хөлдөх цэг — дамжуулах хоолой, савыг халаах эсвэл депрессатор нэмнэ." : ""));
  }

  const I = {
    title: "Түүхий газрын тосны шинжилгээ: API нягт, ус-механик хольц (BS&W), хөлдөх цэг, хүхэр, хүчлийн тоо",
    goal: "Түүхий тосны дээжийн <b>нягт / API градус</b> (ареометр, ASTM D1298), <b>ус ба тунадас</b> (центрифуг, ASTM D4007), <b>урсахаа болих цэг</b> (ASTM D97), <b>хүхрийн агууламж</b> (EDXRF, ASTM D4294), <b>хүчлийн тоо TAN</b> (потенциометрийн титрлэлт, ASTM D664)-г тодорхойлж тосыг ангилан (хөнгөн/хүнд, амтлаг/хүхэрлэг, парафинлаг), худалдааны чанарын үнэлгээ өгөх.",
    kit: ["Ареометрийн иж бүрдэл, шилэн цилиндр, термометр", "Халаадаг центрифуг, 100 мл конус хуруу шил, толуол, деэмульгатор", "Хөлдөх цэгийн аппарат (хөргөх банн −51 °C хүртэл)", "EDXRF хүхэр анализатор", "Автомат титратор, 0.1 М KOH (изопропанолд)", "Жин"],
    theory: "<p><b>Нягт ба API.</b> API = 141.5/SG(15.6 °C) − 131.5. Ареометрийн заалтыг 15 °C-д шилжүүлнэ: ρ<sub>15</sub> ≈ ρ<sub>T</sub> + α·(T − 15), α ≈ 0.00065–0.00072 г/см³/°C (ASTM D1250-ийн хүснэгт). Ангилал: хөнгөн &gt; 31.1°API, дунд 22.3–31.1, хүнд &lt; 22.3; амтлаг — S &lt; 0.5 %.</p>" +
      "<p><b>BS&W.</b> 50 мл дээж + 50 мл толуол, 60 °C, 10 мин, 600 rcf: BS&W % = 2 × (100 мл хуруу шил бүрийн заалт) — хоёр хуруу шилийн нийлбэр. rcf = 1.118·10<sup>−5</sup>·r(см)·n². 500 rcf-ээс бага эсвэл халаалтгүй үед эмульс задрахгүй, ус дутуу уншигдана. Цэвэр стандарт эзлэхүүн NSV = GSV·(1 − BS&W).</p>" +
      "<p><b>Урсахаа болих цэг (D97).</b> Дээжийг 45 °C хүртэл халааж (парафины дулааны түүхийг арилгана) хөргөж, 3 °C тутам хуруу шилийг хэвтээ хазайлгана; 5 с хөдлөхгүй болсон температур + 3 °C = урсахаа болих цэг. Банн: 0 → −18 (дээж −6 хүртэл) → −33 (−24) → −51 °C (−42).</p>" +
      "<p><b>Хүхэр (EDXRF).</b> S-Kα (2.31 кэВ) тоолол жишиг стандартаар шугаман тохируулна: N = N<sub>0</sub> + k·S; статистик алдаа √N. Ус хүхрийг шингэлдэг тул хуурай суурьт: S<sub>хуурай</sub> = S/(1 − BS&W).</p>" +
      "<p><b>TAN (D664).</b> TAN = (V − V<sub>b</sub>)·M·56.1/m, мг KOH/г; эквивалент цэг — потенциометрийн муруйн хазайлтын цэг (max |dE/dV|). TAN &gt; 0.5 — нафтены хүчлийн зэврэлтийн эрсдэл.</p>" +
      "<p><b>Ватсоны K</b> = (1.8·T<sub>b</sub>[K])<sup>1/3</sup>/SG: ≥ 12.5 парафинлаг, 11.5–12.5 завсрын, ≤ 11 нафтен/ароматлаг.</p>",
    safety: "Толуол, тосны уур шатамхай, хортой — сорох шүүгээнд ажиллах; центрифугийн хуруу шилийг тэнцвэржүүлэх; хөргөх банн −50 °C — хүйтэнд түлэгдэхээс бээлий; H₂S ялгарч болзошгүй.",
    steps: ["Дээжийг хольж цилиндрт хийн ареометр, термометрийн заалтыг уншиж 15 °C-д шилжүүлнэ", "API-г тооцож ангилна", "Толуолтой 1:1 хольж 60 °C-т центрифугдэж BS&W-г уншина", "Дээжийг халаагаад хөргөх баннд 3 °C тутам хазайлган урсах эсэхийг шалгана", "EDXRF-ээр хүхрийг, титрлэлтээр TAN-г тодорхойлно", "Үр дүнг жишиг тостой харьцуулж үнэлнэ"],
    params: [
      { k: "crude", n: "Түүхий тос", opts: Object.entries(CRUDES).map(([k, v]) => [k, v.n]), v: "tamsag" },
      { k: "T", n: "Туршилтын температур", u: "°C", min: 10, max: 40, step: 0.5, v: 22 },
      { k: "water", n: "Усаар бохирдолт", u: "%", min: 0, max: 10, step: 0.1, v: 0.5 },
      { k: "rpm", n: "Центрифугийн хурд", u: "эрг/мин", min: 1000, max: 2500, step: 50, v: 1800 },
      { k: "heat", n: "Центрифугийг 60 °C-т халаах", bool: true, v: true },
      { k: "bath", n: "Хамгийн хүйтэн банн", opts: [["-18", "−18 °C"], ["-33", "−33 °C"], ["-51", "−51 °C"]], v: "-33" },
      { k: "preheat", n: "D97: дээжийг 45 °C хүртэл урьдчилан халаах", bool: true, v: true },
    ],
    actions: [{ k: "hydro", n: "Ареометр хөвүүлэх", pri: true, icon: "drop" }, { k: "spin", n: "Центрифугдэх", icon: "play" }, { k: "pour", n: "Хөргөж хазайлгах (−3 °C)", icon: "timer" }, { k: "xrf", n: "XRF хэмжих", icon: "zap" }, { k: "titr", n: "Титрлэх (авто муруй)", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Түүхий тос", y: "API° (улаан — хүхэрлэг)", type: "line", yr: [0, 50], series: [{ n: "" }], lines: [{ y: 31.1, n: "хөнгөн > 31.1°", c: "#16a34a" }, { y: 22.3, n: "хүнд < 22.3°", c: "#b45309" }] },
    cols: ["Үзүүлэлт", "Хэмжсэн", "Засварласан", "Ангилал"],
    view: { pos: [0.2, 7.0, 15.4], target: [0.2, 1.8, -0.6] },
    reset() {
      TR = truth(); M = {}; pour = titr = xrfRun = null; cool = []; mode = "idle"; tq = 0; spin = 0;
      const cc = crude().c; cylV.setColor(cc, 0.96); tb2.setColor(cc, 0.9); tubeLay.forEach((l) => { l.oil.material.color.copy(X.col(cc)); l.wat.scale.set(1, 0.001, 1); }); jarOil.material.color.copy(X.col(cc)); jarSurf.material.color.copy(X.col(mix(cc, "#7c5a2b", 0.4))); cupOil.material = X.mat(cc);
      hRange = Math.floor((TR.r15 - alphaRho(TR.r15) * (+X.p.T - 15)) * 20) / 20; drawStem();
      jar.position.set(BX, 0.55, BZ); jar.rotation.set(0, 0, 0); surfP.rotation.set(0, 0, 0); lidP.rotation.x = -1.15; xlid.rotation.x = 0; xcup.visible = false; bur.setLevel(0.9);
      bscr.set(nfs(bathT(), 0) + " °C"); cscr.set("0 rpm"); tit.scr.set(["TAN · D664", "0.000 мл"]); drawXrf(0); ov.show(false);
      X.result(null); chartFor("bars"); drawBoard(); drawOv();
    },
    onParam(k) {
      if (k === "crude") { I.reset(); X.clearRows(); X.note("Шинэ дээж: " + crude().n); }
      if (k === "bath") { bscr.set(nfs(bathT(), 0) + " °C"); if (lastTest === "pour") X.chartCfg({ lines: [{ y: bathT(), n: "Банн " + bathT() + " °C", c: "#0891b2" }] }); }
      if (k === "T" && mode === "idle") { hRange = Math.floor((TR.r15 - alphaRho(TR.r15) * (+X.p.T - 15)) * 20) / 20; drawStem(); }
    },
    onAction(k) {
      if (k === "hydro") startHydro(); else if (k === "spin") startSpin(); else if (k === "pour") startPour(); else if (k === "xrf") startXrf(); else if (k === "titr") startTitr(); else if (k === "rec") record();
    },
    tick(dt, t) {
      const w = (+X.p.water + TR.sed) / 100;
      // ареометр хөвөх байрлал
      const T0 = M.T ?? +X.p.T, rd = M.read ?? ((1 - w) * (TR.r15 - alphaRho(TR.r15) * (T0 - 15)) + w * 0.998);
      const surfY = lerp(0.17, 3.5 * 0.97, cylV.level), stemPos = 1.5 - 1.31 * clamp((rd - hRange) / 0.05, 0, 1);
      let yH = surfY - (0.55 + stemPos);
      if (mode === "hydro") { tq += dt; const u = clamp(tq / 1.8, 0, 1); yH = lerp(surfY + 0.7, yH, ease(u)) + 0.03 * Math.sin(tq * 8) * (1 - u); if (tq > 2.2) { mode = "idle"; X.step(1); const r = results(); X.note(`ρ(${M.T.toFixed(1)} °C) = ${M.read.toFixed(4)} → ρ₁₅ = ${r.r15.toFixed(4)} г/см³, API = ${r.api.toFixed(1)}°`); drawBoard(); drawBars(); drawOv(); ov.show(true); summary(); } }
      hyd.position.set(-0.08, yH + 0.005 * Math.sin(t * 1.7), -0.06);
      thLiq.scale.y = clamp((T0 + 10) / 60, 0.05, 1) * 2.2; thLiq.position.y = 0.3;
      setL(hydLbl, M.read != null ? `ρ = ${M.read.toFixed(4)} · ${M.T.toFixed(1)} °C` : `${(+X.p.T).toFixed(1)} °C`);
      // центрифуг
      if (mode === "spin") {
        tq += dt; const up = tq < 1 ? ease(tq) : tq < 4 ? 1 : 1 - ease((tq - 4) / 1.2); spin = up;
        const cl = tq < 0.6 ? ease(tq / 0.6) : tq < 4.6 ? 1 : 1 - ease((tq - 4.6) / 0.6); lidP.rotation.x = -1.15 * (1 - cl);
        const f = clamp((tq - 1) / 3, 0, 1); tubeLay.forEach((l, i) => { const wv = (M.tubes[i % 2] || 0) * f; l.wat.scale.set(1, Math.max(0.001, clamp(wv / 0.2, 0, 1) * 1.6), 1); });
        setS(cscr, tq < 4.4 ? [`${Math.round(+X.p.rpm * up)} rpm`, `${(60 * (tq < 1 ? tq : 1)).toFixed(0)} °C · ${Math.round(M.rcf * up)} g`] : ["10:00 ✓", "дууссан"]);
        if (Math.floor(tq * 5) !== Math.floor((tq - dt) * 5)) drawOv();
        if (tq > 5.3) { mode = "idle"; spin = 0; lidP.rotation.x = -1.15; X.note(`Хуруу шил: ${M.tubes[0].toFixed(3)} ба ${M.tubes[1].toFixed(3)} мл → BS&W = ${M.bsw.toFixed(2)} %`); drawOv(); drawBoard(); summary(); }
      }
      rotA += dt * spin * 40; rotor.rotation.y = rotA; tubeG.forEach((g2) => { g2.piv.rotation.x = -spin * 1.45; });
      // D97: хөргөж хазайлгах
      if (mode === "pour") {
        tq += dt; const p = pour, Tb = bathT(), tau = 0.9;
        if (tq < 2.2) { const k = 1 - Math.exp(-dt / tau * 1.4); const tgt = p.target; p.Tj = p.Tj + (Math.max(Tb, tgt - 0.2) - p.Tj) * k; if (p.Tj < tgt + 0.25) p.Tj = tgt; p.t += dt * 2.5; cool.push([+p.t.toFixed(2), +p.Tj.toFixed(2)]); X.plotSet(0, cool); }
        const u = tq < 2.2 ? 0 : tq < 2.7 ? ease((tq - 2.2) / 0.5) : tq < 3.7 ? 1 : 1 - ease((tq - 3.7) / 0.5);
        const lift = tq < 2.2 ? 0 : tq < 2.5 ? ease((tq - 2.2) / 0.3) : tq < 3.9 ? 1 : 1 - ease((tq - 3.9) / 0.3);
        jar.position.set(BX, 0.55 + 1.0 * lift, BZ + 0.6 * lift); jar.rotation.z = u * Math.PI / 2 * 0.98;
        const flows = p.Tcheck > p.ppE - 3 + 1e-6; surfP.rotation.z = flows ? -jar.rotation.z : 0;
        setL(jarLbl, `${nfs(p.Tj, 1)} °C` + (tq > 2.6 && tq < 3.9 ? (flows ? " — урсаж байна" : " — хөдөлгөөнгүй ✗") : ""));
        if (tq > 4.3) {
          mode = "idle"; jar.position.set(BX, 0.55, BZ); jar.rotation.z = 0; surfP.rotation.z = 0;
          X.plot(1, +p.t.toFixed(2), p.Tcheck);
          if (flows) { X.note(`${nfs(p.Tcheck, 0)} °C — тос урсаж байна. Дараагийн шалгалт ${nfs(p.Tcheck - 3, 0)} °C`); p.Tcheck -= 3; }
          else { p.done = true; M.pp = p.Tcheck + 3; X.note(`${nfs(p.Tcheck, 0)} °C-т 5 с хөдлөхгүй → урсахаа болих цэг = ${nfs(M.pp, 0)} °C`); drawBoard(); summary(); }
        }
      } else if (pour) setL(jarLbl, `${nfs(pour.Tj, 1)} °C`); else setL(jarLbl, "");
      // XRF
      if (mode === "xrf") {
        tq += dt; xcup.visible = true; const u = clamp(tq / 0.8, 0, 1); xcup.position.set(RX + 0.35, 0.95 + 0.6 * (1 - u), RZ - 0.35 + 0.8 * (1 - u));
        if (tq > 0.9 && Math.floor(tq * 6) !== Math.floor((tq - dt) * 6)) drawXrf(clamp((tq - 0.9) / 2, 0, 1));
        if (tq > 3.2) { mode = "idle"; X.plotSet(1, [[+M.S.toFixed(4), +M.Scounts.toFixed(1)]]); drawXrf(1); X.note(`${M.Scounts.toFixed(0)} имп/с → S = ${M.S.toFixed(3)} % (нойтон суурь)`); drawBoard(); drawBars(); summary(); }
      }
      // титрлэлт
      if (mode === "titr") {
        tq += dt; const t2 = titr; const dV = Math.abs(t2.V - t2.Vep) < 0.12 ? 0.006 : 0.03;
        for (let k = 0; k < 3 && t2.V < t2.end; k++) { t2.V += dV; t2.pts.push([+t2.V.toFixed(4), +Ecurve(t2.V, t2).toFixed(1)]); }
        X.plotSet(0, t2.pts); bur.setLevel(0.9 - 0.25 * t2.V / Math.max(1, t2.end));
        setS(tit.scr, [`V = ${t2.V.toFixed(3)} мл`, `E = ${t2.pts.length ? t2.pts[t2.pts.length - 1][1].toFixed(0) : "—"} мВ`]);
        if (t2.V >= t2.end) { mode = "idle"; finishTitr(); setS(tit.scr, [`ЭЦ ${M.Vep.toFixed(3)} мл`, `TAN ${M.tan.toFixed(2)}`]); summary(); }
      }
      xlid.rotation.x = mode === "xrf" && tq < 0.85 ? -1.1 : 0;
    },
    read() {
      const r = results(), ph = priceHint(r);
      return [["Ареометр", M.read != null ? M.read.toFixed(4) : "—", M.read != null ? `г/см³ @ ${M.T.toFixed(1)} °C` : ""], ["ρ₁₅", r.r15 != null ? r.r15.toFixed(4) : "—", "г/см³"], ["API", nf(r.apid ?? r.api, 1), "°"],
        ["BS&W", M.bsw != null ? M.bsw.toFixed(2) : "—", "%"], ["Урсахаа болих", M.pp != null ? nfs(M.pp, 0) : pour ? `≤ ${nfs(pour.Tcheck + 3, 0)}?` : "—", "°C"], ["Хүхэр S", M.S != null ? M.S.toFixed(3) : "—", "%"],
        ["TAN", M.tan != null ? M.tan.toFixed(2) : "—", "мг KOH/г"], ["Ватсон K", r.kw != null ? r.kw.toFixed(2) : "—"], ["Ангилал", (r.api != null ? apiClass(r.apid ?? r.api) : "—") + (M.S != null ? ", " + sClass(M.S).split(" ")[0] : "")],
        ["Brent-ээс (жишээ)", ph != null ? (ph >= 0 ? "+" : "−") + Math.abs(ph).toFixed(1) : "—", "$/бар"], ["rcf", rcf().toFixed(0), "g"]];
    },
    busy: () => mode !== "idle",
    snap: () => ({ M, pour: pour ? { ppE: pour.ppE, Tcheck: pour.Tcheck, Tj: pour.Tj, t: pour.t, done: pour.done } : null }),
    load(s) { if (!s) return; M = s.M || {}; pour = s.pour || null; drawBoard(); drawOv(); drawBars(); summary(); },
  };
  drawStem(); drawBoard();
  return I;
};

/* ======================= cdu — Атмосферийн нэрэх багана ======================= */
const ASSAY = {
  tamsag: { n: "Тамсаг (хөнгөн, парафинлаг)", api: 39.0, kw: 12.7, tbp: [[0, -8], [5, 60], [10, 98], [20, 150], [30, 198], [40, 245], [50, 290], [60, 335], [70, 388], [80, 455], [90, 545], [100, 700]] },
  urals: { n: "Urals (дунд, хүхэрлэг)", api: 31.0, kw: 11.8, tbp: [[0, -10], [5, 55], [10, 95], [20, 160], [30, 222], [40, 278], [50, 332], [60, 392], [70, 458], [80, 530], [90, 625], [100, 760]] },
  espo: { n: "ESPO (хөнгөн)", api: 35.0, kw: 12.05, tbp: [[0, -15], [5, 45], [10, 80], [20, 138], [30, 188], [40, 238], [50, 288], [60, 342], [70, 402], [80, 472], [90, 570], [100, 720]] },
  arabh: { n: "Arab Heavy (хүнд)", api: 27.0, kw: 11.75, tbp: [[0, -10], [5, 68], [10, 112], [20, 182], [30, 252], [40, 318], [50, 385], [60, 452], [70, 522], [80, 600], [90, 700], [100, 820]] },
};
const TG0 = -20, TGS = 5, TGN = 175; // ИБЦ-ийн температурын тор −20…850 °C
function assayArr(k) { const a = ASSAY[k], f = pchip(a.tbp.map((p) => p[0]), a.tbp.map((p) => p[1])), out = new Float64Array(TGN); for (let i = 0; i < TGN; i++) out[i] = clamp(inv(f, TG0 + i * TGS, 0, 100, 40), 0, 100); return out; }
const arrV = (A, T) => { const x = (T - TG0) / TGS, i = clamp(Math.floor(x), 0, TGN - 2), u = clamp(x - i, 0, 1); return lerp(A[i], A[i + 1], u); };
function arrT(A, v) { if (v <= A[0]) return TG0; if (v >= A[TGN - 1]) return TG0 + (TGN - 1) * TGS; let lo = 0, hi = TGN - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] < v) lo = m; else hi = m; } return TG0 + (lo + (v - A[lo]) / Math.max(1e-9, A[hi] - A[lo])) * TGS; }
// Риази–Даубер (API 1987): TBP = a·D86^b (K) → D86
const D86C = { 0: [0.9177, 1.0019], 5: [0.5564, 1.09], 10: [0.5564, 1.09], 30: [0.7617, 1.0425], 50: [0.9013, 1.0176], 70: [0.8821, 1.0226], 90: [0.9552, 1.011], 95: [0.8177, 1.0355], 100: [0.8177, 1.0355] };
const tbp2d86 = (tC, p) => { const [a, b] = D86C[p]; return ((tC + 273.15) / a) ** (1 / b) - 273.15; };
const flashRD = (t10) => { const T = t10 + 273.15; return 1 / (-0.024209 + 2.84947 / T + 3.4254e-3 * Math.log(T)) - 273.15; };
// Клаузиус–Клапейрон + Трутон (ΔH/T_b ≈ 88 Ж/моль·K): даралтад шилжүүлэх (Максвелл–Боннеллийн ойролцоолол)
const tAtP = (tAtm, pk) => (tAtm + 273.15) / (1 - 0.0945 * Math.log(pk / 101.325)) - 273.15;
const tToAtm = (tP, pk) => (tP + 273.15) * (1 - 0.0945 * Math.log(pk / 101.325)) - 273.15;
function cci4737(D, t10, t50, t90) { const B = Math.exp(-3.5 * (D - 0.85)) - 1, a = t10 - 215, b = t50 - 260, c = t90 - 310; return 45.2 + 0.0892 * a + (0.131 + 0.901 * B) * b + (0.0523 - 0.42 * B) * c + 0.00049 * (a * a - c * c) + 107 * B + 60 * B * B; }
const PRODS = [{ k: "gas", n: "Хий (C₁–C₄)", c: "#a5b4fc" }, { k: "nap", n: "Нафта (бензин)", c: "#fde047" }, { k: "ker", n: "Керосин", c: "#f59e0b" }, { k: "dsl", n: "Дизель", c: "#ea580c" }, { k: "res", n: "Мазут (>360 °C)", c: "#57391c" }];
const PRODC = ["#e0e7ff", "#fefce8", "#fef08a", "#fbbf24", "#2b1a0b"];
function cduModel(A, kw, api, I, NV = 401) {
  const vAt = (T) => arrV(A, T), tAt = (v) => arrT(A, v);
  const se = 1 - Math.exp(-I.steam / 15), pa = I.pa / 100;
  // хийн бүс: ууршилт (EFV ≈ ИБЦ-ийн налуугийн 0.65, 50 %-д −8 °C), уураар хэсэгчилсэн даралт буурна
  const Pfz = I.P + 35, nst = 0.35 + 0.012 * I.steam, PHC = Pfz / (1 + nst), t50 = tAt(50);
  const T0 = tToAtm(I.cot - 6, PHC), Teq = t50 + (T0 - (t50 - 8)) / 0.65, vf = clamp(vAt(Teq), 0, 98);
  const vg = vAt(30), vN = vAt(175), vK = vN + I.ker, vD0 = vK + I.dsl;
  let OF = vf - vD0, vD = vD0, short = 0; if (OF < 0.8) { vD = Math.max(vK + 1, vf - 0.8); short = vD0 - vD; OF = vf - vD; }
  const sNK = 3.6 / Math.sqrt(Math.max(0.15, I.R * (1.25 - 0.5 * pa))) * (1 - 0.45 * se), sKD = 4.2 / Math.sqrt(0.5 + 2.5 * pa) * (1 - 0.3 * se);
  const sDR = 3.6 * (OF >= 3 ? 1 : 1 + (3 - OF) * 0.45) * (1 - 0.2 * se), cuts = [vg, vN, vK, vD], sig = [0.8, sNK, sKD, sDR];
  const W = PRODS.map(() => new Float64Array(NV)), Y = [0, 0, 0, 0, 0], dv = 100 / (NV - 1);
  for (let j = 0; j < NV; j++) { const v = j * dv, B = cuts.map((c, i) => Phi((v - c) / sig[i])); const w = [1 - B[0], B[0] - B[1], B[1] - B[2], B[2] - B[3], B[3]].map((x) => Math.max(0, x)); const s = w.reduce((a, b) => a + b, 0) || 1; w.forEach((x, i) => { W[i][j] = x / s; Y[i] += x / s * dv; }); }
  const sgC = sgApi(api), P = PRODS.map((p, i) => {
    const cum = new Float64Array(NV); for (let j = 1; j < NV; j++) cum[j] = cum[j - 1] + (W[i][j] + W[i][j - 1]) / 2 * dv;
    const tot = cum[NV - 1] || 1e-9, vAtF = (f) => { const tg = f * tot; let lo = 0, hi = NV - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < tg) lo = m; else hi = m; } return (lo + (tg - cum[lo]) / Math.max(1e-12, cum[hi] - cum[lo])) * dv; };
    const tb = (f) => tAt(vAtF(clamp(f, 0.002, 0.998)));
    const d = {}; [5, 10, 30, 50, 70, 90, 95].forEach((q) => (d[q] = tbp2d86(tb(q / 100), q)));
    const tb50 = tb(0.5), sg = clamp(Math.cbrt(1.8 * (tb50 + 273.15)) / (kw - (i === 2 || i === 3 ? 0.3 : 0)), 0.5, 1.05);
    const curve = []; for (let f = 0.02; f <= 0.981; f += 0.04) curve.push([vAtF(f), tbp2d86(tb(f), f < 0.2 ? 10 : f < 0.4 ? 30 : f < 0.6 ? 50 : f < 0.8 ? 70 : 90)]);
    return { ...p, Y: Y[i], d86: d, tb50, tb95: tb(0.95), tb10: tb(0.1), sg, curve, flash: flashRD(d[10]) - (i === 2 ? 18 : i === 3 ? 24 : 0) * (1 - se), start: vAtF(0.02) };
  });
  const mass = P.map((p) => p.Y * p.sg), ms = mass.reduce((a, b) => a + b, 0); P.forEach((p, i) => { p.tph = I.F * mass[i] / ms; p.wt = 100 * mass[i] / ms; });
  const dl = P[3]; dl.ci = cci4737(dl.sg * 0.999, dl.d86[10], dl.d86[50], dl.d86[90]);
  const gapNK = P[2].d86[5] - P[1].d86[95], gapKD = P[3].d86[5] - P[2].d86[95];
  const Tin = 222 + 0.9 * (I.pa - 20) + 0.1 * (I.F < 150 ? 10 : 0), cp = 2.7, lam = 280, m = I.F / 3.6, xv = clamp(vf / 100 * 0.88, 0, 0.95);
  const Q = m * (cp * (I.cot - Tin) + xv * lam) / 1000, eta = 0.88, LHV = 46.0, fuel = Q / (eta * LHV) * 3.6;
  const Ttop = tAtP(P[1].tb50 + 0.65 * (P[1].tb95 - P[1].tb50), I.P * 0.6) - 6 * (I.R - 1.2);
  const Tk = tAtP(P[2].tb10 + 0.2 * (P[2].tb50 - P[2].tb10), (I.P + 15) * 0.55), Td = tAtP(P[3].tb10 + 0.2 * (P[3].tb50 - P[3].tb10), (I.P + 25) * 0.6), Tfz = I.cot - 8, Tbot = Tfz - 10 - 0.25 * I.steam;
  return { vf, OF, short, vg, vN, vK, vD, cuts, sig, P, gapNK, gapKD, Q, fuel, E: Q * 3.6 / I.F, Tin, Ttop, Tk, Td, Tfz, Tbot, skin: I.cot + 28 + 0.06 * Q, t50 };
}

MODES.cdu = (X) => {
  const CK = Object.keys(ASSAY);
  let A0 = assayArr(X.p.crude || "tamsag"), Aact = Float64Array.from(A0), Anew = A0, phi = 1, kwA = ASSAY.tamsag.kw, apiA = ASSAY.tamsag.api;
  const R = rng(hashS("cdu")), nz = (sd) => gss(R) * sd;
  const sp = () => ({ F: +X.p.F, cot: +X.p.cot, P: +X.p.P, ker: +X.p.ker, dsl: +X.p.dsl, steam: +X.p.steam, pa: +X.p.pa, R: +X.p.R });
  let act = sp(), run = false, mdl = null, tq = 0, simT = 0, cases = [], samp = null, upset = null;

  /* ---- 3D ---- */
  const pipeM = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), hotM = own(X, "#9ca3af", { m: 0.6, r: 0.35, e: "#ff4d1a", ei: 0 });
  // давсгүйжүүлэгч
  const des = hdrum(X, { r: 0.32, len: 1.7, c: "#cbd5e1" }); X.add(des.g, -6.6, 0, 1.0); X.tag(des.g, "Цахилгаан давсгүйжүүлэгч (давс < 3 мг/л, ус + деэмульгатор)");
  const tf = X.box(0.5, 0.35, 0.35, "#fbbf24", { r: 0.5 }); tf.position.set(-6.6, 0.85, 1.0); X.add(tf, -6.6, 0.85, 1.0); X.tag(tf, "Трансформатор — 15–35 кВ электрод");
  // дулаан солилцуурын цуваа
  const hxg = new T.Group(); X.add(hxg, -4.75, 0, 1.25);
  for (let i = 0; i < 3; i++) { const h = hdrum(X, { r: 0.18, len: 1.3, c: i === 2 ? "#a5b4c8" : "#cbd5e1", y: 0.3 + i * 0.42, saddle: i === 0 }); hxg.add(h.g); for (const s of [-1, 1]) { const ch = X.cyl(0.2, 0.2, 0.08, "#64748b", { m: 0.5 }); ch.rotation.z = Math.PI / 2; ch.position.set(s * 0.68, 0.3 + i * 0.42, 0); hxg.add(ch); } }
  const hxst = X.box(0.08, 1.2, 0.08, "#475569"); hxst.position.set(-0.55, 0, 0); hxg.add(hxst); const hxst2 = hxst.clone(); hxst2.position.x = 0.55; hxg.add(hxst2);
  X.tag(hxg, "Түүхий тосны урьдчилан халаах солилцуурын цуваа (pump-around, бүтээгдэхүүний дулаанаар)");
  // галлагаат зуух
  const HX = -2.6, HZ = 0.9, hz = new T.Group(); X.add(hz, HX, 0, HZ);
  const fb = X.box(1.7, 0.1, 1.3, "#334155", { m: 0.4 }); hz.add(fb);
  const back = X.box(1.7, 2.1, 0.08, "#7c2d12", { r: 0.9 }); back.position.set(0, 0.1, -0.61); hz.add(back);
  [-1, 1].forEach((s) => { const w = X.box(0.08, 2.1, 1.3, "#94a3b8", { m: 0.5, r: 0.5 }); w.position.set(s * 0.81, 0.1, 0); hz.add(w); const ref = X.box(0.04, 2.0, 1.2, "#b45309", { r: 0.95 }); ref.position.set(s * 0.75, 0.12, 0); hz.add(ref); });
  const roof = X.box(1.75, 0.12, 1.35, "#64748b", { m: 0.5 }); roof.position.y = 2.2; hz.add(roof);
  const conv = X.box(1.0, 0.8, 0.8, "#64748b", { m: 0.5 }); conv.position.y = 2.32; hz.add(conv);
  const stack = X.cyl(0.16, 0.2, 2.6, "#6b7280", { m: 0.5, r: 0.5 }); stack.position.y = 3.1; hz.add(stack);
  const glassF = X.box(1.56, 1.96, 0.02, own(X, "#fed7aa", { op: 0.12, r: 0.05 })); glassF.position.set(0, 0.16, 0.64); glassF.renderOrder = 2; hz.add(glassF);
  const coils = []; [-1, 1].forEach((s) => { for (let i = 0; i < 6; i++) { const c = X.cyl(0.045, 0.045, 1.9, hotM, { seg: 10 }); c.position.set(s * 0.62, 0.18, -0.42 + i * 0.17); hz.add(c); coils.push(c); } });
  const flames = [-0.35, 0, 0.35].map((x) => { const f = flame(X, { s: 1.1 }); f.g.position.set(x, 0.12, 0.1); hz.add(f.g); const b2 = X.cyl(0.09, 0.11, 0.1, "#1f2937", { m: 0.5 }); b2.position.set(x, 0.08, 0.1); hz.add(b2); return f; });
  const fireLight = new T.PointLight(0xff8a3d, 0, 4.5, 2); fireLight.position.set(0, 1.0, 0.2); hz.add(fireLight);
  X.tag(hz, "Галлагаат зуух (радиац + конвекц): COT, хоолойн хананы T, дулааны ачаалал");
  const hzLbl = X.label("", [HX, 3.1, HZ + 0.8]);
  // нэрэх багана
  const CX0 = 0.6, CZ0 = -0.5, CH = 6.6, tw = tower(X, { r: 0.42, h: CH, c: "#d1d9e2", skirt: 0.7, platforms: [2.0, 4.2, 6.2], ladder: true, rings: [0.9, 2.0, 3.1, 4.2, 5.3] });
  X.add(tw.g, CX0, 0, CZ0); X.tag(tw.shell, "Атмосферийн нэрэх багана (34 таваг, Ø 4.2 м бодит; загвар 1:100)");
  const shellOp = own(X, "#d1d9e2", { m: 0.5, r: 0.4, op: 0.22, side: true }), shellSolid = tw.shell.material;
  const trays = new T.Group(); tw.g.add(trays); trays.visible = false;
  const NTR = 24, trayLiq = [];
  for (let i = 0; i < NTR; i++) { const y = tw.sk + 0.35 + i * (CH - 0.7) / (NTR - 1); const tr = X.cyl(0.4, 0.4, 0.02, "#64748b", { m: 0.6, seg: 24 }); tr.position.y = y; trays.add(tr);
    const dc = X.box(0.06, 0.2, 0.5, "#475569", { m: 0.5 }); dc.position.set((i % 2 ? 1 : -1) * 0.33, y - 0.2, 0); trays.add(dc);
    const lq = new T.Mesh(new T.CylinderGeometry(0.39, 0.39, 1, 24), own(X, PRODC[0], { op: 0.75, r: 0.2 })); lq.geometry.translate(0, 0.5, 0); lq.position.y = y + 0.02; lq.scale.y = 0.04; trays.add(lq); trayLiq.push(lq); }
  const vap = X.bubbles({ parent: trays, r: 0.33, y0: tw.sk + 0.2, y1: tw.sk + CH - 0.2, size: 0.03, n: 90, speed: 1.6, color: "#fff7ed" });
  // хажуугийн стрипперүүд
  const strip = [{ y: 4.5, n: "Керосины стриппер (уураар)", c: PRODC[2] }, { y: 2.5, n: "Дизелийн стриппер (уураар)", c: PRODC[3] }].map((o, i) => { const s = tower(X, { r: 0.15, h: 1.3, c: "#cbd5e1", skirt: 0.05 }); X.add(s.g, CX0 + 1.25, o.y - 0.7, CZ0 + 0.2); X.tag(s.g, o.n);
    const sup = X.box(0.5, o.y - 0.7, 0.4, "#475569", { m: 0.4 }); X.add(sup, CX0 + 1.25, 0, CZ0 + 0.2); return s; });
  // дээд конденсатор, рефлюксийн сав
  const ac = new T.Group(); X.add(ac, 3.0, 5.7, -0.6);
  ac.add(X.box(1.6, 0.25, 1.0, "#94a3b8", { m: 0.5, r: 0.4 })); const fans = [-0.4, 0.4].map((x) => { const f = new T.Group(); f.position.set(x, 0.27, 0); ac.add(f); for (let k = 0; k < 4; k++) { const bl = X.box(0.42, 0.015, 0.08, "#334155"); bl.rotation.y = k * Math.PI / 4; f.add(bl); } const ring = new T.Mesh(new T.TorusGeometry(0.24, 0.02, 6, 24), X.mat("#475569")); ring.rotation.x = Math.PI / 2; f.add(ring); return f; });
  [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]].forEach(([x, z]) => { const l = X.box(0.06, 5.7, 0.06, "#475569", { m: 0.4 }); l.position.set(3.0 + x, 0, -0.6 + z); X.add(l, 3.0 + x, 0, -0.6 + z); });
  X.tag(ac, "Дээд конденсатор (агаарын хөргөгч) — Q_c, оройн T");
  const rd = hdrum(X, { r: 0.26, len: 1.2, c: "#cbd5e1", y: 0.26 }); X.add(rd.g, 3.0, 3.9, -0.6); X.tag(rd.g, "Рефлюксийн сав: нафта + ус (ус тунгаагч), хий");
  const rdPl = X.box(1.6, 0.06, 1.0, "#475569", { m: 0.4 }); X.add(rdPl, 3.0, 3.86, -0.6);
  // хоолойнууд
  pipeRun(X, [[-7.45, 0.5, 1.0], [-7.6, 0.5, 1.0], [-7.6, 0.5, 2.0], [-5.45, 0.5, 2.0], [-5.45, 0.3, 1.25]], 0.05, pipeM);
  pipeRun(X, [[-5.75, 0.5, 1.0], [-5.75, 1.1, 1.0], [-5.4, 1.14, 1.25]], 0.045, pipeM);
  pipeRun(X, [[-4.1, 1.14, 1.25], [-3.9, 1.14, 1.25], [-3.9, 2.45, 0.9], [-3.2, 2.45, 0.9]], 0.05, pipeM);
  pipeRun(X, [[-2.6, 2.6, 0.5], [-1.4, 2.6, 0.5], [-1.4, tw.sk + 1.0, -0.2], [CX0 - 0.42, tw.sk + 1.0, CZ0]], 0.07, hotM);
  pipeRun(X, [[CX0, tw.topY, CZ0], [CX0, tw.topY + 0.35, CZ0], [3.0, tw.topY + 0.35, CZ0 - 0.1], [3.0, 6.0, -0.6]], 0.07, pipeM);
  pipeRun(X, [[3.0, 5.7, -0.6], [3.0, 4.42, -0.6]], 0.04, pipeM);
  pipeRun(X, [[2.5, 3.95, -0.6], [2.2, 3.95, -0.6], [2.2, tw.sk + CH - 0.2, -0.5], [CX0 + 0.42, tw.sk + CH - 0.2, CZ0]], 0.035, pipeM);
  [4.5, 2.5].forEach((y) => { pipeRun(X, [[CX0 + 0.42, y + 0.4, CZ0], [CX0 + 1.1, y + 0.4, CZ0 + 0.2]], 0.035, pipeM); });
  // бүтээгдэхүүний дээжийн лонхнууд
  const bots = PRODS.map((p, i) => { const v = vial(X, { r: 0.2, h: 0.75, color: PRODC[i], fill: 0.1, label: ["Хий", "Нафта", "Керосин", "Дизель", "Мазут"][i] }); X.add(v.g, 4.4 + i * 0.62, 0, 1.9); X.tag(v.g, p.n + " — дээж"); if (i === 0) v.setColor("#e0e7ff", 0.25); return v; });
  pipeRun(X, [[3.5, 3.95, -0.6], [4.4 + 0.62, 3.95, -0.6], [4.4 + 0.62, 1.2, 1.9], [4.4 + 0.62, 0.85, 1.9]], 0.03, pipeM);
  pipeRun(X, [[CX0 + 1.25, 3.85, CZ0 + 0.2], [CX0 + 1.65, 3.85, 0.4], [4.4 + 1.24, 1.2, 1.9], [4.4 + 1.24, 0.85, 1.9]], 0.03, pipeM);
  pipeRun(X, [[CX0 + 1.25, 1.85, CZ0 + 0.2], [CX0 + 1.85, 1.85, 0.6], [4.4 + 1.86, 1.2, 1.9], [4.4 + 1.86, 0.85, 1.9]], 0.03, pipeM);
  pipeRun(X, [[CX0, 0.5, CZ0 + 0.3], [CX0, 0.5, 1.2], [4.4 + 2.48, 0.5, 1.2], [4.4 + 2.48, 0.85, 1.9]], 0.035, pipeM);
  // DCS
  const mon = X.monitor({ w: 4.2, h: 2.5 }); X.add(mon.g, 5.6, 0, -2.0, -0.35); X.tag(mon.g, "DCS операторын дэлгэц: тавгийн T, зарцуулалт, гарц");
  const lblTop = X.label("", [CX0, tw.topY + 0.6, CZ0]), lblFz = X.label("", [CX0 - 0.9, tw.sk + 1.0, CZ0 + 0.4]);
  const lblK = X.label("", [CX0 + 1.75, 5.0, CZ0 + 0.3]), lblD = X.label("", [CX0 + 1.75, 3.0, CZ0 + 0.3]);

  /* ---- тооцоо ---- */
  function recompute() { mdl = cduModel(Aact, kwA, apiA, act); return mdl; }
  function blendArr() { for (let i = 0; i < TGN; i++) Aact[i] = lerp(A0[i], Anew[i], phi); }
  function setCrude(k, smooth) { const a = ASSAY[k] || ASSAY.tamsag; if (smooth) { A0 = Float64Array.from(Aact); Anew = assayArr(k); phi = 0; upset = { t: 0, k }; } else { A0 = assayArr(k); Anew = A0; phi = 1; Aact = Float64Array.from(A0); } kwT = a.kw; apiT = a.api; if (!smooth) { kwA = a.kw; apiA = a.api; } }
  let kwT = kwA, apiT = apiA;
  const specOK = (m) => ({ d95: m.P[3].d86[95] <= 360, dfl: m.P[3].flash >= 55, kfl: m.P[2].flash >= 38, of: m.OF >= 3 && m.OF <= 6, skin: m.skin < 400 });
  function chartView() {
    if (X.p.view === "bars") { X.chartCfg({ x: "Бүтээгдэхүүн", y: "Гарц, эзл. %", type: "line", xr: null, yr: [0, 60], series: [{ n: "" }], lines: [] }); X.plotClear(); drawBars(); }
    else { X.chartCfg({ x: "Нэрэгдсэн, эзлэхүүний % (түүхий тосонд)", y: "T, °C", type: "line", xr: [0, 100], yr: [-20, 650], series: [{ n: "ИБЦ (TBP)", c: "#0f172a" }].concat(PRODS.slice(1).map((p) => ({ n: p.n.split(" ")[0] + " D86", c: p.c }))), lines: [] }); X.plotClear(); plotMain(); }
  }
  function plotMain() {
    if (X.p.view === "bars") return drawBars();
    const m = mdl || recompute(), pts = []; for (let v = 0; v <= 100; v += 2) pts.push([v, +arrT(Aact, v).toFixed(1)]); X.plotSet(0, pts);
    m.P.slice(1).forEach((p, i) => X.plotSet(i + 1, p.curve.map(([x, y]) => [+x.toFixed(2), +y.toFixed(1)])));
    X.chartCfg({ lines: [{ x: +m.vN.toFixed(1), n: "180 °C", c: "#ca8a04" }, { x: +m.vK.toFixed(1), n: "К/Д", c: "#ea580c" }, { x: +m.vD.toFixed(1), n: "Д/М", c: "#7c2d12" }, { y: 360, n: "360 °C", c: "#94a3b8" }] });
  }
  const TARGET = [10, 9, 30];
  function drawBars() { const m = mdl || recompute(); X.bars([["Нафта", +m.P[1].Y.toFixed(1), "#ca8a04"], ["зорилт", 18, "#cbd5e1"], ["Керосин", +m.P[2].Y.toFixed(1), "#f59e0b"], ["зорилт", 10, "#cbd5e1"], ["Дизель", +m.P[3].Y.toFixed(1), "#ea580c"], ["зорилт", 30, "#cbd5e1"], ["Мазут", +m.P[4].Y.toFixed(1), "#57391c"], ["зорилт", 38, "#cbd5e1"]]); void TARGET; }
  function drawDCS() {
    const m = mdl || recompute(), c = mon.ctx, W = mon.W, H = mon.H, ok = specOK(m);
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "CDU-1 · DCS", 20, 28, { f: F(26, 800), c: "#e2e8f0" }); txt(c, run ? (Math.abs(act.cot - +X.p.cot) > 1 || phi < 0.98 ? "ШИЛЖИЛТИЙН ГОРИМ" : "ТОГТВОРЖСОН") : "ЗОГСОЛТ", W - 20, 28, { f: F(22, 800), c: run ? "#4ade80" : "#f87171", a: "right" });
    // баганын схем
    const bx = 70, by = 70, bw = 70, bh = H - 130; c.strokeStyle = "#94a3b8"; c.lineWidth = 3; rr(c, bx, by, bw, bh, 30); c.stroke();
    const tv = (y, s, col) => { txt(c, s, bx + bw + 14, y, { f: MONO(20), c: col || "#7dd3fc" }); c.strokeStyle = "#334155"; c.lineWidth = 1; c.beginPath(); c.moveTo(bx + bw, y); c.lineTo(bx + bw + 10, y); c.stroke(); };
    tv(by + 20, `TI-101 ${nf(m.Ttop, 0)} °C  P ${nf(act.P, 0)} кПа`); tv(by + bh * 0.3, `TI-112 ${nf(m.Tk, 0)} °C  керосин ${nf(m.P[2].tph, 1)} т/ц`, "#fbbf24"); tv(by + bh * 0.55, `TI-120 ${nf(m.Td, 0)} °C  дизель ${nf(m.P[3].tph, 1)} т/ц`, "#fb923c");
    tv(by + bh * 0.78, `TI-130 ${nf(m.Tfz, 0)} °C  overflash ${nf(m.OF, 1)} %`, m.OF < 2 ? "#f87171" : "#7dd3fc"); tv(by + bh - 8, `TI-140 ${nf(m.Tbot, 0)} °C  мазут ${nf(m.P[4].tph, 1)} т/ц`, "#d6a46b");
    const gx = 520; txt(c, "ЗУУХ F-101", gx, 90, { f: F(22, 800), c: "#fca5a5" });
    [["Оролт T", nf(m.Tin, 0) + " °C"], ["COT", nf(act.cot, 1) + " °C"], ["Хананы T", nf(m.skin, 0) + " °C"], ["Ачаалал Q", nf(m.Q, 1) + " МВт"], ["Түлш", nf(m.fuel, 2) + " т/ц"], ["Энерги", nf(m.E, 3) + " ГЖ/т"]].forEach(([a, b], i) => { txt(c, a, gx, 126 + i * 32, { f: F(19, 600), c: "#94a3b8" }); txt(c, b, W - 30, 126 + i * 32, { f: MONO(20), c: "#e2e8f0", a: "right" }); });
    txt(c, "ЧАНАРЫН ХЯНАЛТ", gx, 340, { f: F(22, 800), c: "#a5b4fc" });
    [["Дизель T95 ≤ 360", nf(m.P[3].d86[95], 0) + " °C", ok.d95], ["Дизель гал ≥ 55", nf(m.P[3].flash, 0) + " °C", ok.dfl], ["Керосин гал ≥ 38", nf(m.P[2].flash, 0) + " °C", ok.kfl], ["Overflash 3–5 %", nf(m.OF, 1) + " %", ok.of], ["Цетаны индекс", nf(m.P[3].ci, 1), m.P[3].ci >= 46]].forEach(([a, b, g], i) => { txt(c, a, gx, 374 + i * 30, { f: F(18, 600), c: "#94a3b8" }); txt(c, b + (g ? "  ✓" : "  ✗"), W - 30, 374 + i * 30, { f: MONO(19), c: g ? "#4ade80" : "#f87171", a: "right" }); });
    mon.refresh();
  }
  function optimise() {
    let best = null; const base = sp();
    for (let cot = 340; cot <= 370; cot += 3) for (let d = 15; d <= 35; d += 1) {
      const I2 = { ...base, cot, dsl: d }, m = cduModel(Aact, kwA, apiA, I2, 121), ok = specOK(m);
      if (!(ok.d95 && ok.dfl && ok.of && m.short < 0.01)) continue;
      const score = m.P[3].Y - 0.02 * (cot - 340); if (!best || score > best.s) best = { s: score, cot, d, Y: m.P[3].Y };
    }
    if (!best) return X.note("Өгөгдсөн нөхцөлд стандартад нийцэх горим олдсонгүй — керосины татлага, уурыг өөрчилнө үү", true);
    X.setParam("cot", best.cot); X.setParam("dsl", best.d); X.note(`Оновчлол: COT = ${best.cot} °C, дизелийн татлага ${best.d} % → дизель ${best.Y.toFixed(1)} % (T95 ≤ 360, overflash ≥ 3 %)`); X.step(4);
  }
  function sample() {
    if (!run) return X.note("Эхлээд баганыг ажиллуулна уу", true);
    const m = recompute(); samp = m.P.map((p) => ({ d5: p.d86[5] + nz(1), d95: p.d86[95] + nz(1), fl: p.flash + nz(1) }));
    const std = ["—", m.P[1].d86[95] + samp[1].d95 - m.P[1].d86[95] <= 200 ? "FBP < 200 ✓" : "хүнд сүүл ✗", samp[2].fl >= 38 ? "гал ≥ 38 ✓" : "гал < 38 ✗", samp[3].d95 <= 360 && samp[3].fl >= 55 ? "T95 ≤ 360, гал ≥ 55 ✓" : (samp[3].d95 > 360 ? "T95 > 360 ✗" : "гал < 55 ✗"), "—"];
    m.P.forEach((p, i) => { if (i === 0) return; X.row([p.n, +p.Y.toFixed(1), +p.tph.toFixed(1), i === 4 ? "—" : +samp[i].d5.toFixed(0), i === 4 ? "—" : +samp[i].d95.toFixed(0), i === 2 || i === 3 ? +samp[i].fl.toFixed(0) : "—", std[i]]); });
    X.step(4); report();
  }
  function report() {
    const m = mdl; if (!m) return; const ok = specOK(m);
    X.result(`${ASSAY[X.p.crude].n}: нафта <b>${m.P[1].Y.toFixed(1)} %</b>, керосин <b>${m.P[2].Y.toFixed(1)} %</b>, дизель <b>${m.P[3].Y.toFixed(1)} %</b>, мазут <b>${m.P[4].Y.toFixed(1)} %</b> (эзл.). Хийн бүсийн ууршилт ${m.vf.toFixed(1)} %, overflash ${m.OF.toFixed(1)} %` + (m.short > 0.05 ? ` — <b>дизелийн татлага ${m.short.toFixed(1)} %-иар хангагдсангүй</b> (COT-г өсгө эсвэл уур нэм)` : "") + `. Керосин–дизель ${m.gapKD >= 0 ? "зөрүү" : "давхцал"} ${m.gapKD.toFixed(0)} °C. Зуух Q = ${m.Q.toFixed(1)} МВт, түлш ${m.fuel.toFixed(2)} т/ц (${m.E.toFixed(3)} ГЖ/т). ` +
      (ok.d95 && ok.dfl && ok.kfl ? "Бүтээгдэхүүн стандартад нийцэж байна ✓" : "⚠️ " + [!ok.d95 && "дизелийн T95 > 360 °C", !ok.dfl && "дизелийн гал < 55 °C", !ok.kfl && "керосины гал < 38 °C"].filter(Boolean).join(", ")) + (m.skin > 400 ? " ⚠️ Хоолойн хананы T > 400 °C — коксжилтын эрсдэл." : ""));
  }

  const I = {
    title: "Түүхий тосны анхдагч нэрэлт: атмосферийн багана, зүсэлтийн цэг, бүтээгдэхүүний гарц ба чанар",
    goal: "Түүхий тосны ИБЦ (TBP) муруйд тулгуурлан зуухны гаралтын температур, зүсэлтийн цэг, хажуугийн татлагын хэмжээ, ууршуулах уурыг тохируулж <b>бензин (нафта), керосин, дизель, мазут</b>-ын гарц, ASTM D86-ийн үзүүлэлт (95 % цэг, зөрүү/давхцал), керосины гал авалцах цэгийг стандартад нийцүүлэх; зуухны дулааны ачаалал, эрчим хүчний зарцуулалтыг үнэлэх.",
    kit: ["Туршилтын атмосферийн нэрэх баганын загвар (30–40 тавагтай, 3 хажуугийн татлага, стриппер)", "Галлагаат зуух, давсгүйжүүлэгч, дулаан солилцуурын цуваа", "Конденсатор-рефлюксийн сав", "Температур, зарцуулалтын хэмжүүр", "DCS удирдлагын дэлгэц", "ASTM D86 аппарат"],
    theory: "<p><b>Гарц ИБЦ-ээс:</b> гарц<sub>i</sub> = V%(T<sub>зүс,i</sub>) − V%(T<sub>зүс,i−1</sub>); ердийн зүсэлт: хий &lt; 30 °C, нафта 30–180, керосин 180–240, дизель 240–360, мазут &gt; 360 °C. Хажуугийн татлагууд хуримтлагдсан эзлэхүүнээр зүсэлтийн цэгийг тогтооно.</p>" +
      "<p><b>Хийн бүсийн ууршилт</b> — тэнцвэрт нэг удаагийн ууршилтын (EFV) муруйгаар: налуу<sub>EFV</sub> ≈ 0.6–0.7·налуу<sub>TBP</sub>, 50 % орчим огтлолцоно; даралтын засвар — Максвелл–Боннелл (энд Клаузиус–Клапейрон + Трутон: T<sub>P</sub> = T<sub>атм</sub>/[1 − 0.0945·ln(P/101.3)], K). Уур хэсэгчилсэн даралтыг бууруулна: p<sub>HC</sub> = P·n<sub>HC</sub>/(n<sub>HC</sub> + n<sub>уур</sub>). Угаах бүсийн тавгийг нойтон байлгахад overflash 3–5 эзл. % хэрэгтэй.</p>" +
      "<p><b>Ялгаралтын хурц байдал:</b> зэргэлдээ фракцын ASTM зөрүү/давхцал (хүнд фракцын 5 % − хөнгөний 95 %, D86) дотоод рефлюкс (pump-around, оройн рефлюкс) ба тавгийн тоогоор (Пакки) сайжирна. Загварт бүтээгдэхүүний тархалт = ИБЦ-ийн хэсэг × erf-сүүл, σ нь рефлюкс, PA, уураар багасна. D86 ↔ TBP: Риази–Даубер (TBP = a·D86<sup>b</sup>, K).</p>" +
      "<p><b>Зуух:</b> Q = m·[c<sub>p</sub>·(T<sub>гар</sub> − T<sub>ор</sub>) + x<sub>ур</sub>·λ], c<sub>p</sub> ≈ 2.1–2.9 кЖ/кг·K, λ ≈ 250–300 кЖ/кг; түлш = Q/(η·LHV). Керосины гал авалцах цэг уураар хөнгөн бүрэлдэхүүн зайлуулахад өснө (Риази–Даубер: 1/T<sub>f</sub> = −0.024209 + 2.84947/T<sub>10</sub> + 3.4254·10<sup>−3</sup>·ln T<sub>10</sub>). Дизелийн цетаны индекс — ASTM D4737 (D86 10/50/90 %, ρ<sub>15</sub>).</p>",
    safety: "Зуухны хоолойн ханын температур (коксжилт > 370–380 °C гаралт), баганын даралтын аюулгүйн хавхлага; халуун тос, уурын шугам; H₂S; галын аюул — хий мэдрэгч, яаралтай зогсоох (ESD) систем.",
    steps: ["Түүхий тосоо сонгож TBP муруйг харна", "Зуухны гаралтын температур, баганын дээд даралтыг тохируулна", "Хажуугийн татлагын хэмжээг өөрчилж зүсэлтийн цэгийг тогтооно", "Стриппингийн уур, pump-around-ыг тохируулна", "Бүтээгдэхүүн бүрийн гарц, D86 95 %, гал авалцах цэгийг стандарттай тулгана", "Зуухны ачаалал, түлшний зарцуулалтыг бүртгэж хувилбаруудыг харьцуулна"],
    params: [
      { k: "crude", n: "Түүхий тос", opts: CK.map((k) => [k, ASSAY[k].n]), v: "tamsag" },
      { k: "F", n: "Тэжээл (187 т/ц ≈ 1.5 сая т/жил)", u: "т/ц", min: 100, max: 250, step: 1, v: 187 },
      { k: "cot", n: "Зуухны гаралтын T (COT)", u: "°C", min: 330, max: 380, step: 0.5, v: 355 },
      { k: "P", n: "Баганын оройн даралт", u: "кПа", min: 120, max: 250, step: 1, v: 160 },
      { k: "ker", n: "Керосины татлага", u: "% тэжээл", min: 5, max: 20, step: 0.5, v: 11 },
      { k: "dsl", n: "Дизелийн татлага", u: "% тэжээл", min: 15, max: 35, step: 0.5, v: 26 },
      { k: "steam", n: "Стриппингийн уур", u: "кг/м³", min: 5, max: 40, step: 1, v: 20 },
      { k: "pa", n: "Pump-around-ын ачаалал", u: "%", min: 20, max: 60, step: 1, v: 40 },
      { k: "R", n: "Оройн рефлюксийн харьцаа", min: 0.5, max: 3, step: 0.05, v: 1.2 },
      { k: "view", n: "График", opts: [["tbp", "ИБЦ + бүтээгдэхүүний D86"], ["bars", "Гарц ба зорилтот хуваарилалт"]], v: "tbp" },
      { k: "cut", n: "Баганын зүсэлт (тавгууд)", bool: true, v: false },
    ],
    actions: [{ k: "run", n: "Асаах / тогтворжуулах", pri: true, icon: "fire" }, { k: "samp", n: "Дээж авах (D86)", icon: "drop" }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }, { k: "opt", n: "Дизельд оновчлох", icon: "bolt" }, { k: "upset", n: "Эвдрэл: тэжээл солих", icon: "shuffle" }],
    chart: { x: "Нэрэгдсэн, эзлэхүүний % (түүхий тосонд)", y: "T, °C", type: "line", xr: [0, 100], yr: [-20, 650], series: [{ n: "ИБЦ (TBP)", c: "#0f172a" }].concat(PRODS.slice(1).map((p) => ({ n: p.n.split(" ")[0] + " D86", c: p.c }))) },
    cols: ["Бүтээгдэхүүн", "Гарц, %", "т/ц", "D86 5 %", "D86 95 %", "Гал авалцах, °C", "Стандарт"],
    view: { pos: [0.3, 6.9, 19.2], target: [0, 3.2, -0.3] },
    reset() {
      setCrude(X.p.crude, false); act = sp(); run = false; simT = 0; tq = 0; upset = null; samp = null; cases = [];
      bots.forEach((b, i) => b.setFill(i === 0 ? 0.6 : 0.08)); recompute(); chartView(); drawDCS(); X.result(null); X.step(0);
    },
    onParam(k, v) {
      if (k === "crude") { setCrude(v, run); if (!run) { recompute(); plotMain(); drawDCS(); } X.step(0); }
      if (k === "view") chartView();
      if (k === "cut") { tw.shell.material = v ? shellOp : shellSolid; trays.visible = !!v; }
      if (k === "cot" || k === "P") X.step(1); if (k === "ker" || k === "dsl") X.step(2); if (k === "steam" || k === "pa") X.step(3);
      if (!run && k !== "view" && k !== "cut") { act = sp(); recompute(); plotMain(); drawDCS(); }
    },
    onAction(k) {
      if (k === "run") { if (!run) { run = true; act = sp(); act.cot = 250; act.F = +X.p.F * 0.6; simT = 0; X.note("Зуухыг асаалаа — COT өсч, багана тогтворжино (τ ≈ 20 с)"); } else X.note("Багана ажиллаж байна — тохируулгыг өөрчилж тогтворжилтыг ажиглана уу"); }
      else if (k === "samp") sample();
      else if (k === "rec") { const m = recompute(); cases.push({ cot: act.cot, ker: act.ker, dsl: act.dsl, Y: m.P.map((p) => p.Y) }); X.row([`Хувилбар ${cases.length}: COT ${act.cot.toFixed(0)}, К ${act.ker}, Д ${act.dsl}`, +m.P[3].Y.toFixed(1), +m.P[3].tph.toFixed(1), +m.P[3].d86[5].toFixed(0), +m.P[3].d86[95].toFixed(0), +m.P[3].flash.toFixed(0), `Q ${m.Q.toFixed(1)} МВт, ${m.E.toFixed(3)} ГЖ/т`]); X.step(5); report(); if (X.p.view === "bars") drawBars(); }
      else if (k === "opt") optimise();
      else if (k === "upset") { const nx = CK[(CK.indexOf(X.p.crude) + 1) % CK.length]; X.setParam("crude", nx); setCrude(nx, true); if (!run) { run = true; act = sp(); } X.note("Тэжээлийн сав солигдлоо: " + ASSAY[nx].n + " — ИБЦ өөрчлөгдөж, зүсэлтийн цэг шилжинэ"); }
    },
    tick(dt, t) {
      if (run) {
        simT += dt; const k = 1 - Math.exp(-dt / 20 * 3), s = sp();
        for (const key of Object.keys(act)) act[key] += (s[key] - act[key]) * (key === "cot" || key === "F" ? k * 0.6 : k);
        if (phi < 1) { phi = Math.min(1, phi + dt / 25); blendArr(); kwA = lerp(kwA, kwT, k); apiA = lerp(apiA, apiT, k); }
        tq += dt; if (tq > 0.25) { tq = 0; recompute(); plotMain(); drawDCS(); if (simT > 8 && Math.abs(act.cot - s.cot) < 0.5) { X.step(1); report(); } }
        bots.forEach((b, i) => { if (i) b.setFill(clamp(0.08 + simT * 0.004 * (mdl ? mdl.P[i].Y / 20 : 0), 0.08, 0.85)); });
      }
      const m = mdl;
      const cot = run ? act.cot : 20, hot = clamp((cot - 250) / 130, 0, 1);
      flames.forEach((f) => f.set(run ? clamp(m.Q / 22, 0.2, 1.5) : 0)); fireLight.intensity = run ? 1.2 * clamp(m.Q / 22, 0.2, 1.5) : 0;
      hotM.emissiveIntensity = run ? 0.15 + 0.85 * hot * hot : 0;
      fans.forEach((f, i) => (f.rotation.y += dt * (run ? 9 + i : 0)));
      if (trays.visible) { const iv = run ? clamp(act.R / 1.2, 0.3, 2) : 0; trayLiq.forEach((lq, i) => { const f = i / (NTR - 1); const pr = f > 0.75 ? 1 : f > 0.55 ? 2 : f > 0.3 ? 3 : 4; lq.material.color.copy(X.col(PRODC[pr])); lq.scale.y = run ? 0.03 + 0.03 * iv * (1 + 0.15 * Math.sin(t * 6 + i)) * (i < 4 && m.OF < 2 ? 0.2 : 1) : 0.005; }); vap.set(run ? clamp(m.vf / 70, 0.2, 1) : 0); }
      if (m) { setL(lblTop, run ? `${nf(m.Ttop, 0)} °C · ${nf(act.P, 0)} кПа` : "Оройн T —"); setL(lblFz, run ? `Хийн бүс ${nf(m.Tfz, 0)} °C · OF ${nf(m.OF, 1)} %` : "Хийн бүс"); setL(lblK, run ? `Керосин ${nf(m.Tk, 0)} °C` : "Керосин"); setL(lblD, run ? `Дизель ${nf(m.Td, 0)} °C` : "Дизель"); setL(hzLbl, run ? `COT ${nf(act.cot, 1)} °C · ${nf(m.Q, 1)} МВт` : "Зуух унтраастай"); }
    },
    read() {
      const m = mdl; if (!m) return [];
      return [["COT", nf(run ? act.cot : +X.p.cot, 1), "°C"], ["Оройн T", nf(m.Ttop, 0), "°C"], ["Керосины татлага T", nf(m.Tk, 0), "°C"], ["Дизелийн татлага T", nf(m.Td, 0), "°C"], ["Хийн бүс T", nf(m.Tfz, 0), "°C"], ["Ууршилт / overflash", `${nf(m.vf, 1)} / ${nf(m.OF, 1)}`, "%"],
        ["Нафта / кер / диз / мазут", m.P.slice(1).map((p) => p.Y.toFixed(1)).join(" / "), "%"], ["Керосин–дизель", (m.gapKD >= 0 ? "зөрүү " : "давхцал ") + nf(Math.abs(m.gapKD), 0), "°C"], ["Керосины гал", nf(m.P[2].flash, 0) + (m.P[2].flash >= 38 ? " ✓" : " ✗"), "°C"],
        ["Дизель T95", nf(m.P[3].d86[95], 0) + (m.P[3].d86[95] <= 360 ? " ✓" : " ✗"), "°C"], ["Дизелийн гал", nf(m.P[3].flash, 0) + (m.P[3].flash >= 55 ? " ✓" : " ✗"), "°C"], ["Цетаны индекс", nf(m.P[3].ci, 1)], ["Зуух Q", nf(m.Q, 1), "МВт"], ["Түлш", nf(m.fuel, 2), "т/ц"], ["Эрчим хүч", nf(m.E, 3), "ГЖ/т"]];
    },
    busy: () => run,
    snap: () => ({ run, act, phi: 1 }),
    load(s) { if (!s) return; run = !!s.run; if (s.act) act = { ...act, ...s.act }; recompute(); plotMain(); drawDCS(); },
  };
  recompute(); drawDCS();
  return I;
};

/* ======================= cat — Катализатор: BET, HDS идэвх, идэвхгүйжилт ======================= */
const CATS = {
  como: { n: "Шинэ CoMo/γ-Al₂O₃ (220 м²/г)", S: 220, Vp: 0.50, c: 100, act: 1.0, beta: 0.8, De: 1, col: "#60a5fa" },
  nimo: { n: "NiMo/γ-Al₂O₃ (180 м²/г)", S: 180, Vp: 0.42, c: 95, act: 0.85, beta: 1.0, De: 1, col: "#4ade80" },
  spent: { n: "Ашигласан, коксжсон CoMo (90 м²/г)", S: 90, Vp: 0.22, c: 60, act: 0.35, beta: 0.8, De: 0.6, col: "#1f2937" },
  supp: { n: "Зөөгч γ-Al₂O₃ (280 м²/г)", S: 280, Vp: 0.65, c: 110, act: 0.03, beta: 0.6, De: 1, col: "#f8fafc" },
};
const PART = { c02: { n: "Буталсан 0.2 мм", R: 0.1 }, e15: { n: "Экструдат 1.5 мм", R: 0.75 }, e30: { n: "Экструдат 3 мм", R: 1.5 } };
const XADS = [0.05, 0.08, 0.11, 0.14, 0.17, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.95, 0.99], XDES = [0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4];
const rKel = (x) => 0.955 / Math.max(1e-6, -Math.log(x)), tHal = (x) => 0.354 * Math.cbrt(5 / Math.max(1e-6, -Math.log(x)));
// N₂-ийн изотерм (77 K): BET (олон давхарга) + лог-хэвийн нүхний тархалтад Кельвины капилляр конденсац (адсорбц — цилиндр, десорбц — хагас бөмбөрцөг менискус)
function isoV(cat, x, des, S = cat.S, Vp = cat.Vp) {
  const vm = S / 4.353, c = cat.c, bet = vm * c * x / ((1 - x) * (1 - x + c * x)), hal = vm * tHal(x) / 0.354;
  const vml = x <= 0.3 ? bet : x >= 0.45 ? hal : lerp(bet, hal, ease((x - 0.3) / 0.15));
  const dm = 4000 * Vp / S, rm = dm / 2, sg = 0.33, rr2 = (des ? rKel(x) : 0.5 * rKel(x)) + tHal(x), Fp = Phi(Math.log(rr2 / rm) / sg);
  return vml * (1 - Fp) + (Vp / 0.001547) * Fp;
}
function hdsK(o) { // k_int (wt%^-0.6/h), η, Thiele
  const cat = CATS[o.cat] || CATS.como, Tk = o.T + 273.15, Ea = 110000;
  const kint = 120 * cat.act * Math.exp(-Ea / RG * (1 / Tk - 1 / 623.15)) * (o.P / 5) ** cat.beta * clamp((o.h2 / 300) ** 0.15, 0.6, 1.3);
  const a = o.a ?? 1, R = (PART[o.part] || PART.e15).R, phi = 3.2 * (R / 0.75) * Math.sqrt(Math.max(1e-9, kint * a / 120) / cat.De);
  const eta = phi < 0.05 ? 1 : 3 / (phi * phi) * (phi / Math.tanh(phi) - 1);
  return { kint, a, phi, eta, kapp: eta * a * kint, wp: eta * phi * phi };
}
const NORD = 1.6;
const sOut = (S0ppm, kapp, lhsv) => { const S0 = S0ppm / 1e4; return 1e4 * (S0 ** (1 - NORD) + (NORD - 1) * kapp / lhsv) ** (1 / (1 - NORD)); };
const kFromS = (S0ppm, Sppm, lhsv) => lhsv * ((Sppm / 1e4) ** (1 - NORD) - (S0ppm / 1e4) ** (1 - NORD)) / (NORD - 1);
const kdRate = (T, h2) => 2e-4 * Math.exp(0.03 * (T - 350)) * (300 / h2);

MODES.cat = (X) => {
  const cat = () => CATS[X.p.cat] || CATS.como;
  let R = rng(hashS("cat|" + X.p.cat)); const nz = (sd) => gss(R) * sd;
  let degassed = false, iso = { ads: [], des: [] }, bet = null, idx = 0, mode = "idle", tq = 0, hold = false, holdT = 0;
  let rx = { on: false, t: 0, S: null, Sss: null, Sprev: null, tau: 1 }, act = [], aged = [], dose = 0;

  /* ---- 3D: сорбцын анализатор ---- */
  const AX = -4.3, AZ = -0.2;
  const an = X.device({ w: 2.6, h: 2.6, d: 1.5, color: "#e8edf3", screen: { w: 1.7, h: 1.0, y: 2.0, bg: "#06121f", px: 520 }, label: "N₂ сорбц · 77 K", labelY: 1.32 }); X.add(an.g, AX, 0, AZ);
  X.tag(an.g, "Хийн адсорбцын анализатор (волюметр): p/p₀, v_адс, BET, BJH");
  const man = X.box(2.0, 0.22, 0.3, "#94a3b8", { m: 0.6, r: 0.35 }); X.add(man, AX, 1.12, AZ + 0.92);
  const tubes = [-0.55, 0, 0.55].map((dx, i) => { const g = new T.Group(); X.add(g, AX + dx, 0.1, AZ + 1.0);
    const neck = X.cyl(0.035, 0.035, 0.75, X.glass(), { seg: 12 }); neck.position.y = 0.35; neck.renderOrder = 2; g.add(neck);
    const bulb = X.sphere(0.1, X.glass(), { seg: 16 }); bulb.position.y = 0.28; bulb.renderOrder = 2; g.add(bulb);
    const smp = X.sphere(0.07, cat().col, { seg: 12, r: 0.8 }); smp.scale.y = 0.55; smp.position.y = 0.24; g.add(smp);
    const nut = X.cyl(0.06, 0.06, 0.1, "#9ca3af", { m: 0.8 }); nut.position.y = 1.0; g.add(nut); return { g, smp, i }; });
  const dw = new T.Group(); X.add(dw, AX, 0, AZ + 1.0);
  const dwB = X.cyl(0.95, 0.95, 0.05, "#475569", { m: 0.5 }); dw.add(dwB);
  const dew = X.cyl(0.42, 0.42, 0.7, "#cbd5e1", { m: 0.85, r: 0.2, seg: 32 }); dew.scale.set(1.75, 1, 0.7); dew.position.y = 0.05; dw.add(dew);
  const ln2 = X.cyl(0.4, 0.4, 0.02, own(X, "#e0f2fe", { op: 0.7, r: 0.05 })); ln2.scale.set(1.75, 1, 0.7); ln2.position.y = 0.72; dw.add(ln2);
  X.tag(dw, "Шингэн азотын Дьюар (77 K) — лифтээр өргөгдөнө");
  const fogM = own(X, "#f1f5f9", { op: 0.25, r: 1 }); const fog = []; for (let i = 0; i < 9; i++) { const f = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), fogM); f.userData.ph = i * 0.7; dw.add(f); fog.push(f); }
  const lift = X.box(0.3, 0.06, 0.3, "#64748b"); X.add(lift, AX, 0.0, AZ + 0.98);
  const degas = X.device({ w: 1.2, h: 0.7, d: 1.0, color: "#dfe6ee", screen: { w: 0.7, h: 0.22, y: 0.5, bg: "#1f0b0b", fg: "#fca5a5", px: 240 } }); X.add(degas.g, -6.7, 0, 0.9);
  const mantleM = own(X, "#7f1d1d", { r: 0.6, e: "#ff3b1f", ei: 0 }); const mant = [-0.25, 0.25].map((dx) => { const m2 = X.cyl(0.13, 0.13, 0.25, mantleM, { seg: 16 }); m2.position.set(dx, 0.7, 0.1); degas.g.add(m2); return m2; });
  X.tag(degas.g, "Хийгүйжүүлэх станц: 300 °C, вакуум (чийг, хий зайлуулна)");
  const bigD = X.cyl(0.45, 0.45, 1.6, "#cbd5e1", { m: 0.8, r: 0.25 }); X.add(bigD, -7.2, 0, -1.6); X.tag(bigD, "Шингэн азотын хадгалах Дьюар (50 л)");

  /* ---- 3D: бичил реактор ---- */
  const FX = 2.6, FZ = -0.3;
  const frame = new T.Group(); X.add(frame, FX, 0, FZ);
  frame.add(X.box(1.5, 0.1, 1.0, "#334155", { m: 0.4 }));
  [[-0.65, -0.4], [0.65, -0.4]].forEach(([x, z]) => { const p = X.box(0.08, 3.4, 0.08, "#475569", { m: 0.5 }); p.position.set(x, 0, z); frame.add(p); });
  const furn = new T.Group(); furn.position.set(0, 0.7, 0); frame.add(furn);
  const halfGeo = new T.CylinderGeometry(0.42, 0.42, 1.8, 28, 1, true, -Math.PI / 2, Math.PI); halfGeo.translate(0, 0.9, 0);
  const fm = X.mat("#cbd5e1", { m: 0.4, r: 0.5, side: 2 }), insM = own(X, "#fef3c7", { r: 0.95, side: true, e: "#ff6a00", ei: 0 });
  const backH = new T.Mesh(halfGeo, fm); backH.rotation.y = Math.PI; furn.add(backH);
  const insB = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 1.78, 24, 1, true, -Math.PI / 2, Math.PI), insM); insB.geometry.translate(0, 0.9, 0); insB.rotation.y = Math.PI; furn.add(insB);
  const doorP = new T.Group(); doorP.position.set(0.42, 0, 0); furn.add(doorP);
  const frontH = new T.Mesh(halfGeo.clone(), fm); frontH.position.x = -0.42; doorP.add(frontH); doorP.rotation.y = -1.25;
  [0.45, 0.9, 1.35].forEach((y) => { const b = new T.Mesh(new T.TorusGeometry(0.43, 0.02, 6, 28, Math.PI), X.mat("#64748b", { m: 0.6 })); b.rotation.x = -Math.PI / 2; b.position.y = y; furn.add(b); });
  X.tag(furn, "Гурван бүст хуваагддаг хоолойн зуух (зүсэлт) — изотерм бүс");
  const rtube = X.cyl(0.06, 0.06, 3.0, "#d1d5db", { m: 0.9, r: 0.2, seg: 16 }); X.add(rtube, FX, 0.25, FZ);
  const bedM = own(X, "#57534e", { r: 0.8, e: "#ff5a1f", ei: 0 }); const bed = X.cyl(0.062, 0.062, 0.5, bedM, { seg: 16 }); X.add(bed, FX, 1.35, FZ); X.tag(bed, "Катализаторын давхарга (SiC-ээр шингэлсэн) — WABT");
  const tcs = [1.4, 1.6, 1.8].map((y, i) => { const w = X.cyl(0.008, 0.008, 1, "#facc15", { seg: 6 }); X.add(w); seg(w, FX + 0.06, y, FZ, FX + 0.55 + i * 0.08, y + 0.9, FZ + 0.5); return w; });
  X.tag(tcs[1], "Термопарууд (оролт / дунд / гаралт)");
  // насос, H₂, MFC, BPR, ялгагч, скруббер
  const hp = X.device({ w: 1.2, h: 0.7, d: 1.0, color: "#e5e7eb", screen: { w: 0.8, h: 0.26, y: 0.48, bg: "#0b1a12", px: 260 } }); X.add(hp.g, 0.6, 0, 1.1); X.tag(hp.g, "HPLC өндөр даралтын насос — дизелийн тэжээл (LHSV)");
  const feedB = X.bottle({ color: "#d9a441", label: "Дизель\nS 8000", h: 0.8, r: 0.22 }); X.add(feedB, -0.25, 0, 1.3);
  const h2 = gasCyl(X, { h: 3.0, r: 0.3, c: "#b91c1c", label: "H₂" }); X.add(h2.g, 0.0, 0, -1.9);
  const mfc = X.rbox(0.5, 0.35, 0.25, 0.04, "#1e3a8a", { r: 0.4 }); X.add(mfc, 0.9, 2.2, -1.5); X.tag(mfc, "H₂-ийн масс зарцуулалт хянагч (MFC), H₂/тос");
  const gP = gauge(X, { r: 0.28, min: 0, max: 10, unit: "МПа", label: "PI-201", red: [8.5, 10] }); X.add(gP.g, FX - 0.95, 2.55, FZ + 0.1);
  const bpr = X.cyl(0.12, 0.12, 0.3, "#9ca3af", { m: 0.85, r: 0.25 }); X.add(bpr, FX + 0.9, 0.35, FZ + 0.3); X.tag(bpr, "Эргэх даралтын тохируулагч (BPR)");
  const sep = X.vessel("cyl", { r: 0.16, h: 0.9, color: "#f5d78e", level: 0.2, op: 0.85 }); X.add(sep.g, FX + 1.5, 0, FZ + 0.6); X.tag(sep.g, "Хий–шингэн ялгагч: шингэн бүтээгдэхүүн, хий → скруббер");
  const scrub = X.vessel("beaker", { r: 0.24, h: 0.7, color: "#bae6fd", level: 0.7, op: 0.6 }); X.add(scrub.g, FX + 2.4, 0, FZ - 0.2); X.tag(scrub.g, "H₂S шингээх шүлтийн скруббер (NaOH)");
  const sBub = X.bubbles({ parent: scrub.g, r: 0.1, y0: 0.08, y1: 0.48, size: 0.025, n: 28, speed: 0.9 });
  const pv = vial(X, { r: 0.12, h: 0.36, color: "#fde68a", fill: 0.05, label: "S" }); X.add(pv.g, FX + 1.9, 0, FZ + 1.2);
  const pipeM = X.mat("#cbd5e1", { m: 0.85, r: 0.25 });
  pipeRun(X, [[0.2, 3.25, -1.9], [0.2, 3.45, -1.9], [0.9, 3.45, -1.5], [0.9, 2.37, -1.5]], 0.025, pipeM);
  pipeRun(X, [[0.9, 2.2, -1.5], [0.9, 3.4, -0.9], [FX, 3.4, FZ], [FX, 3.25, FZ]], 0.025, pipeM);
  pipeRun(X, [[1.2, 0.35, 1.1], [1.6, 0.35, 0.6], [1.6, 3.35, 0.0], [FX - 0.02, 3.35, FZ]], 0.02, pipeM);
  pipeRun(X, [[FX, 0.25, FZ], [FX, 0.35, FZ], [FX + 0.8, 0.35, FZ + 0.3]], 0.025, pipeM);
  pipeRun(X, [[FX + 1.0, 0.35, FZ + 0.3], [FX + 1.5, 0.35, FZ + 0.4], [FX + 1.5, 1.0, FZ + 0.6]], 0.02, pipeM);
  pipeRun(X, [[FX + 1.5, 1.0, FZ + 0.6], [FX + 1.5, 1.25, FZ + 0.6], [FX + 2.4, 1.25, FZ - 0.2], [FX + 2.4, 0.15, FZ - 0.2]], 0.018, pipeM);
  const mon = X.monitor({ w: 3.0, h: 1.9 }); X.add(mon.g, 5.9, 0, -1.6, -0.45); X.tag(mon.g, "Реакторын удирдлагын дэлгэц: T, P, S гар., тренд");
  const lblR = X.label("", [FX, 3.7, FZ]), lblA = X.label("", [AX, 2.95, AZ + 0.6]);

  /* ---- тооцоо ---- */
  const cond = () => ({ cat: X.p.cat, T: +X.p.T, P: +X.p.P, h2: +X.p.h2, part: X.p.part, a: actNow() });
  const actNow = () => Math.exp(-kdRate(+X.p.T, +X.p.h2) * (+X.p.tos));
  const Sbet = () => cat().S * (0.3 + 0.7 * actNow());
  function fitBET() {
    const pts = iso.ads.filter(([x]) => x >= 0.05 && x <= 0.301).map(([x, v]) => [x, x / (v * (1 - x))]);
    if (pts.length < 3) return (bet = null);
    const f = X.linfit(pts); if (!f || f.a <= 0) return (bet = null);
    const vm = 1 / (f.a + f.b), c = f.a / f.b + 1, S = 4.353 * vm, p99 = iso.ads.find(([x]) => x >= 0.985), Vp = p99 ? p99[1] * 0.001547 : null;
    let dPk = null; if (iso.des.length > 3) { let mx = 0; for (let i = 1; i < iso.des.length; i++) { const [x1, v1] = iso.des[i - 1], [x2, v2] = iso.des[i], d = (v1 - v2) / Math.max(1e-6, x1 - x2); if (d > mx) { mx = d; const xm = (x1 + x2) / 2; dPk = 2 * (rKel(xm) + tHal(xm)); } } }
    bet = { vm, c, S, Vp, d: Vp ? 4000 * Vp / S : null, dPk, r2: f.r2, slope: f.a, icpt: f.b, n: pts.length };
    return bet;
  }
  function measureIso(x, des) { const fac = degassed ? 1 : 0.86, S = X.p.cat === "spent" ? cat().S : Sbet(), Vp = cat().Vp * (S / cat().S) ** 0.8; return isoV(cat(), x, des, S, Vp) * fac * (1 + nz(0.005)); }
  function doseNext() {
    if (X.p.test !== "bet") { X.setParam("test", "bet"); I.onParam("test", "bet"); }
    if (!degassed && idx === 0) X.note("⚠️ Дээжийг хийгүйжүүлээгүй — нүхэнд ус, хий үлдэж гадаргуу бага гарна", true);
    if (idx >= XADS.length + XDES.length) return X.note("Изотерм бүрэн — «Эхнээс» дарж дахин эхэлнэ");
    const des = idx >= XADS.length, x = des ? XDES[idx - XADS.length] : XADS[idx], v = measureIso(x, des);
    (des ? iso.des : iso.ads).push([x, +v.toFixed(2)]); idx++; dose = 1; mode = "dose"; tq = 0;
    fitBET(); plotBET(); drawAn(); X.step(1); if (bet) X.step(1);
    if (idx === XADS.length) X.note("Адсорбцын салаа дууслаа — десорбц (гистерезис)");
  }
  function plotBET() {
    if (X.p.test !== "bet") return;
    if (X.p.plot === "lin") { X.plotSet(0, iso.ads.filter(([x]) => x >= 0.05 && x <= 0.301).map(([x, v]) => [x, +(x / (v * (1 - x))).toFixed(6)])); X.plotSet(1, []); }
    else { X.plotSet(0, iso.ads.slice()); X.plotSet(1, iso.des.slice()); }
  }
  function steady() { const o = cond(), k = hdsK(o); return { ...k, S: sOut(+X.p.S0, k.kapp, +X.p.lhsv) }; }
  function runRx() { if (X.p.test === "bet") { X.setParam("test", "act"); I.onParam("test", "act"); } const s = steady(); rx.Sprev = rx.on ? rx.S : +X.p.S0; rx.Sss = s.S; rx.S = rx.Sprev; rx.t = 0; rx.tau = 2.0 / +X.p.lhsv; rx.on = true; X.step(2); X.step(3); X.note(`Шилжилт: τ = 1/LHSV = ${(1 / +X.p.lhsv).toFixed(2)} ц — 3τ хүлээнэ`); }
  function sampleS() {
    if (!rx.on) return X.note("Эхлээд реакторыг ажиллуулна уу", true);
    const tr = rx.t / rx.tau, Sm = Math.max(0.1, rx.S * (1 + nz(0.02)) + nz(0.5)), k = kFromS(+X.p.S0, Sm, +X.p.lhsv), Xc = 100 * (1 - Sm / +X.p.S0);
    if (tr < 3) X.note(`⚠️ Зөвхөн ${tr.toFixed(1)}τ өнгөрсөн — тогтвортой горимд ороогүй`, true);
    act.push({ T: +X.p.T, lhsv: +X.p.lhsv, P: +X.p.P, S: Sm, X: Xc, k, inv: 1000 / (+X.p.T + 273.15) });
    X.row([+X.p.T, +X.p.lhsv, +X.p.P, +Sm.toFixed(1), +Xc.toFixed(2), +k.toFixed(2)]); X.step(4); plotAct(); drawMon(); report();
  }
  function plotAct() {
    if (X.p.test !== "act") return;
    if (X.p.plot === "lhsv") X.plotSet(0, act.map((a) => [+(1 / a.lhsv).toFixed(3), +a.S.toFixed(2)]));
    else X.plotSet(0, act.map((a) => [+a.inv.toFixed(4), +Math.log(Math.max(1e-6, a.k)).toFixed(4)]));
  }
  function EaFit() { const pts = act.filter((a) => Math.abs(a.lhsv - act[0].lhsv) < 1e-9 && a.k > 0).map((a) => [a.inv, Math.log(a.k)]); if (pts.length < 2) return null; const xs = new Set(pts.map((p) => p[0].toFixed(4))); if (xs.size < 2) return null; const f = X.linfit(pts); return f ? { Ea: -f.a * RG * 1000, r2: f.r2 } : null; }
  function Treq(a, target = 10) { const o = cond(); let lo = 280, hi = 440; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, k = hdsK({ ...o, T: m, a }); if (sOut(+X.p.S0, k.kapp, +X.p.lhsv) > target) lo = m; else hi = m; } return (lo + hi) / 2; }
  function eorDays(t0) { let t = t0, a = actNow(), T = Treq(a); for (let d = 0; d < 1500; d++) { if (T >= 400) return (t - t0) / 24; a *= Math.exp(-kdRate(T, +X.p.h2) * 24); t += 24; T = Treq(a); } return null; }
  function age() {
    if (X.p.test !== "deact") { X.setParam("test", "deact"); I.onParam("test", "deact"); }
    if (!aged.length && +X.p.lhsv > 1.2) { X.setParam("lhsv", 1.0); X.note("Урт хугацааны туршилт: LHSV = 1.0 ц⁻¹ (ULSD горим), зорилт S ≤ 10 ppm"); }
    if (!aged.length) aged.push([+X.p.tos, +Treq(actNow()).toFixed(1)]);
    X.setParam("tos", Math.min(2000, +X.p.tos + 200)); const Tq = Treq(actNow()); aged.push([+X.p.tos, +Tq.toFixed(1)]); X.plotSet(0, aged.slice());
    X.row([+Tq.toFixed(1), +X.p.lhsv, +X.p.P, 10, +(100 * (1 - 10 / +X.p.S0)).toFixed(2), +hdsK({ ...cond(), T: Tq }).kapp.toFixed(2)]);
    X.note(`TOS = ${X.p.tos} ц: идэвх a = ${actNow().toFixed(3)}, 10 ppm-д WABT = ${Tq.toFixed(1)} °C`); X.step(5); drawMon(); report();
  }
  function chartView() {
    const t = X.p.test, p = X.p.plot;
    if (t === "bet") {
      if (p === "lin") X.chartCfg({ x: "p/p₀", y: "(p/p₀)/[v(1 − p/p₀)], г/см³", type: "scatter", fit: true, logy: false, xr: [0, 0.32], yr: null, series: [{ n: "BET цэгүүд", c: "#2563eb" }], lines: [] });
      else X.chartCfg({ x: "p/p₀", y: "v_адс, см³ STP/г", type: "both", fit: false, logy: false, xr: [0, 1], yr: null, series: [{ n: "Адсорбц", c: "#2563eb" }, { n: "Десорбц", c: "#e11d48" }], lines: [] });
      X.plotClear(); plotBET();
    } else if (t === "act") {
      if (p === "lhsv") X.chartCfg({ x: "1/LHSV, ц", y: "S гар., ppm (лог)", type: "scatter", fit: false, logy: true, xr: null, yr: null, series: [{ n: "Хэмжилт", c: "#7c3aed" }], lines: [{ y: 10, n: "Евро-5: 10 ppm", c: "#16a34a" }] });
      else X.chartCfg({ x: "1000/T, K⁻¹", y: "ln k", type: "scatter", fit: true, logy: false, xr: null, yr: null, series: [{ n: "ln k (LHSV тогтмол)", c: "#7c3aed" }], lines: [] });
      X.plotClear(); plotAct();
    } else { X.chartCfg({ x: "Ажилласан хугацаа, ц", y: "Шаардлагатай WABT, °C", type: "both", fit: false, logy: false, xr: [0, 2100], yr: null, series: [{ n: "WABT (10 ppm)", c: "#ea580c" }], lines: [{ y: 400, n: "EOR 400 °C", c: "#dc2626" }] }); X.plotClear(); X.plotSet(0, aged.slice()); }
  }
  function drawAn() {
    an.scr.set((c, W, H) => {
      c.fillStyle = "#06121f"; c.fillRect(0, 0, W, H);
      gplot(c, 4, 4, W - 8, H - 8, [{ pts: iso.ads, c: "#38bdf8", w: 2.5, dots: 3.5 }, { pts: iso.des, c: "#f472b6", w: 2.5, dots: 3.5 }], { xr: [0, 1], yr: [0, Math.max(50, ...iso.ads.map((p) => p[1]), ...iso.des.map((p) => p[1])) * 1.08], fs: 15, dark: true, xl: "p/p₀", yl: "v, см³/г", nx: 5, ny: 4 });
      txt(c, bet ? `S_BET ${bet.S.toFixed(0)} м²/г` : "BET: ≥3 цэг", W - 14, 22, { f: MONO(17), c: "#7dffb2", a: "right" });
    });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, s = steady(); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "HDS бичил реактор R-1", 24, 34, { f: F(30, 800), c: "#e2e8f0" }); txt(c, rx.on ? "АЖИЛЛАЖ БАЙНА" : "ЗОГСОЛТ", W - 24, 34, { f: F(24, 800), c: rx.on ? "#4ade80" : "#f87171", a: "right" });
    const L2 = [["WABT", `${(+X.p.T).toFixed(0)} °C`], ["P (H₂)", `${(+X.p.P).toFixed(1)} МПа`], ["LHSV", `${(+X.p.lhsv).toFixed(2)} ц⁻¹`], ["H₂/тос", `${X.p.h2} нм³/м³`], ["S орох", `${X.p.S0} ppm`], ["S гарах", rx.on ? `${rx.S.toFixed(1)} ppm` : "—"], ["η (Тиле)", s.eta.toFixed(2)], ["Идэвх a", actNow().toFixed(3)]];
    L2.forEach(([a, b], i) => { txt(c, a, 30, 90 + i * 46, { f: F(24, 600), c: "#94a3b8" }); txt(c, b, 430, 90 + i * 46, { f: MONO(26), c: i === 5 ? (rx.on && rx.S <= 10 ? "#4ade80" : "#fbbf24") : "#e2e8f0", a: "right" }); });
    const pts = act.map((a) => [a.inv, Math.log(Math.max(1e-6, a.k))]);
    gplot(c, 470, 60, W - 490, H - 80, [{ pts, c: "#a78bfa", dots: 6, line: false }], { fs: 18, dark: true, xl: "1000/T", yl: "ln k" });
    mon.refresh();
  }
  function report() {
    const parts = [];
    if (bet) parts.push(`BET: v<sub>m</sub> = ${bet.vm.toFixed(1)} см³/г, c = ${bet.c.toFixed(0)}, <b>S = ${bet.S.toFixed(0)} м²/г</b>` + (bet.Vp ? `, V<sub>p</sub> = ${bet.Vp.toFixed(3)} см³/г, d = 4V/S = ${bet.d.toFixed(1)} нм` : "") + (bet.dPk ? `, BJH оргил ≈ ${bet.dPk.toFixed(1)} нм` : ""));
    const e = EaFit(); if (e) parts.push(`Аррениус: <b>E<sub>a,хар</sub> = ${(e.Ea / 1000).toFixed(0)} кЖ/моль</b> (R² = ${e.r2.toFixed(3)})` + (hdsK(cond()).eta < 0.8 ? " — диффузын хязгаарлалтад E<sub>a</sub> бодитоос бага (≈ E/2) гарна" : ""));
    if (act.length) { const a = act[act.length - 1]; parts.push(`сүүлийн цэг: ${a.T} °C, LHSV ${a.lhsv} → S = <b>${a.S.toFixed(1)} ppm</b> (${a.S <= 10 ? "Евро-5 ✓" : "> 10 ppm ✗"}), X = ${a.X.toFixed(2)} %`); }
    if (aged.length > 1) { const d = eorDays(+X.p.tos); parts.push(`идэвхгүйжилт: a = ${actNow().toFixed(3)}, EOR (400 °C) хүртэл ≈ ${d != null ? d.toFixed(0) + " хоног" : "> 4 жил"}`); }
    X.result(parts.length ? parts.join("; ") + "." : null);
  }

  const I = {
    title: "Катализаторын судалгаа: BET хувийн гадаргуу, бичил реакторт гидроцэвэршүүлэлтийн идэвх, идэвхгүйжилт",
    goal: "CoMo/Al₂O₃ катализаторын <b>хувийн гадаргууг</b> азотын адсорбцын изотермээс BET аргаар тодорхойлох; суурин давхаргат бичил реакторт дизелийн <b>гидрохүхэргүйжүүлэлт (HDS)</b>-ийн хувирлыг температур, LHSV, H₂-ийн даралтаас хамааруулан хэмжиж урвалын эрэмбэ, <b>идэвхжлийн энерги</b>, үр ашгийн фактор (Тиле)-ыг олох; коксжилтоор идэвх буурахыг ажиглаж ажиллах хугацааг үнэлэх.",
    kit: ["Адсорбцын анализатор (N₂, 77 K шингэн азотын Дьюар), хийгүйжүүлэх станц", "Суурин давхаргат бичил реактор (Ø10 мм, 3 бүст зуух)", "Өндөр даралтын насос, H₂-ийн масс зарцуулалт хянагч", "Эргэх даралтын тохируулагч, хий-шингэн ялгагч", "Хүхрийн анализатор (UVF, ASTM D5453)", "Катализатор CoMo/γ-Al₂O₃ (экструдат 1.5 мм, буталсан)", "Сульфиджуулах DMDS"],
    theory: "<p><b>BET:</b> (p/p₀)/[v·(1 − p/p₀)] = 1/(v<sub>m</sub>·c) + ((c − 1)/(v<sub>m</sub>·c))·(p/p₀) — 0.05–0.30 мужид шугаман; v<sub>m</sub> = 1/(налуу + огтлол), c = налуу/огтлол + 1. S<sub>BET</sub> = v<sub>m</sub>·N<sub>A</sub>·σ/22414 = 4.353·v<sub>m</sub> (м²/г, v<sub>m</sub> см³ STP/г, σ(N₂) = 0.162 нм²).</p>" +
      "<p><b>Нүх:</b> нүхний эзлэхүүн V<sub>p</sub> = v(0.99)·0.001547 см³/г; дундаж диаметр d = 4V/S. BJH — Кельвины тэгшитгэл: ln(p/p₀) = −2γV<sub>m</sub>/(r·R·T) (N₂, 77 K: r<sub>K</sub> = 0.955/ln(p₀/p) нм) + адсорбцын давхаргын зузаан t (Халси). IV төрлийн изотерм, H1 гистерезис: адсорбцад цилиндр, десорбцод хагас бөмбөрцөг менискус.</p>" +
      "<p><b>HDS (поршен урсгал), n эрэмбэ:</b> n = 1: ln(S₀/S) = k/LHSV; n ≠ 1: S<sup>1−n</sup> − S₀<sup>1−n</sup> = (n − 1)·k/LHSV (бодит дизельд n ≈ 1.5–1.7; энд 1.6). k = A·exp(−E<sub>a</sub>/RT)·p<sub>H₂</sub><sup>β</sup> (E<sub>a</sub> ≈ 100–125 кЖ/моль, β ≈ 0.6–1). Хувирал X = (S₀ − S)/S₀.</p>" +
      "<p><b>Тиле модуль (бөмбөрцөг):</b> φ = R·√(k<sub>v</sub>/D<sub>e</sub>); η = (3/φ²)·(φ·coth φ − 1); Вайс–Пратерын шалгуур C<sub>WP</sub> = η·φ² &gt; 1 бол дотоод диффуз хязгаарлана, харагдах E<sub>a</sub> ≈ E/2.</p>" +
      "<p><b>Идэвхгүйжилт:</b> a(t) = exp(−k<sub>d</sub>·t), k<sub>d</sub> = 2·10<sup>−4</sup> ц⁻¹·exp(0.03·(T − 350))·(300/(H₂/тос)); идэвх буурахыг WABT-ийг сард ≈ 1–3 °C өсгөж нөхнө, EOR хязгаар 400 °C. Коксоор алдсан гадаргуу ≈ алдсан идэвх.</p>",
    safety: "Устөрөгч өндөр даралтад (3–8 МПа) — алдагдал шалгах, тэсрэлтээс хамгаалсан тасалгаа; H₂S маш хортой (шүлтийн скруббер, мэдрэгч); шингэн азот — хүйтний түлэгдэл; халуун зуух.",
    steps: ["Катализаторын дээжийг 300 °C-т вакуумд хийгүйжүүлнэ", "77 K-д N₂-ийн адсорбцын изотермийг бичиж BET шулуунаас vm, S-ийг олно", "Реакторт катализатор ачаалж сульфиджуулна", "T, LHSV, P-ийн шат бүрт тогтворжуулан бүтээгдэхүүний хүхрийг хэмжинэ", "ln k – 1/T-ээс Ea, янз бүрийн ширхгээр η-г тодорхойлно", "Урт хугацааны туршилтаар идэвхгүйжилтийн хурдыг үнэлнэ"],
    params: [
      { k: "cat", n: "Катализатор", opts: Object.entries(CATS).map(([k, v]) => [k, v.n]), v: "como" },
      { k: "test", n: "Туршилт", opts: [["bet", "BET (N₂ адсорбц)"], ["act", "Идэвх (HDS реактор)"], ["deact", "Идэвхгүйжилт (WABT)"]], v: "bet" },
      { k: "plot", n: "График", opts: [["main", "Изотерм / ln k – 1/T"], ["lin", "BET шулуун"], ["lhsv", "S гар. – 1/LHSV"]], v: "main" },
      { k: "T", n: "Температур (WABT)", u: "°C", min: 300, max: 400, step: 1, v: 350 },
      { k: "lhsv", n: "LHSV", u: "ц⁻¹", min: 0.5, max: 6, step: 0.1, v: 2 },
      { k: "P", n: "Даралт P", u: "МПа", min: 2, max: 9, step: 0.1, v: 5 },
      { k: "h2", n: "H₂/тос", u: "нм³/м³", min: 100, max: 600, step: 10, v: 300 },
      { k: "S0", n: "Тэжээлийн S", u: "ppm", min: 2000, max: 15000, step: 100, v: 8000 },
      { k: "part", n: "Ширхэг", opts: Object.entries(PART).map(([k, v]) => [k, v.n]), v: "e15" },
      { k: "tos", n: "Ажилласан хугацаа", u: "ц", min: 0, max: 2000, step: 10, v: 0 },
    ],
    actions: [{ k: "degas", n: "Хийгүйжүүлэх", icon: "fire" }, { k: "dose", n: "N₂ тун (дараагийн p/p₀)", pri: true, icon: "plus", hold: true }, { k: "run", n: "Реактор: тогтворжуулах", icon: "play" }, { k: "samp", n: "Дээж: S шинжлэх", icon: "drop" }, { k: "age", n: "Хөгшрүүлэх (+200 ц)", icon: "timer" }],
    chart: { x: "p/p₀", y: "v_адс, см³ STP/г", type: "both", xr: [0, 1], series: [{ n: "Адсорбц", c: "#2563eb" }, { n: "Десорбц", c: "#e11d48" }] },
    cols: ["T, °C", "LHSV, ц⁻¹", "P, МПа", "S гар., ppm", "X, %", "k"],
    view: { pos: [-0.3, 6.6, 16.8], target: [-0.3, 1.6, -0.3] },
    reset() {
      R = rng(hashS("cat|" + X.p.cat)); degassed = false; iso = { ads: [], des: [] }; bet = null; idx = 0; mode = "idle"; tq = 0; rx = { on: false, t: 0, S: null, Sss: null, Sprev: null, tau: 1 }; act = []; aged = [];
      tubes.forEach((t) => (t.smp.material = X.mat(cat().col, { r: 0.8 }))); dw.position.y = 0; doorP.rotation.y = -1.25; pv.setFill(0.05); sep.setLevel(0.2);
      chartView(); drawAn(); drawMon(); X.result(null); setS(degas.scr, "20 °C"); setS(hp.scr, "0.00 мл/ц");
    },
    onParam(k) {
      if (k === "cat") { I.reset(); X.clearRows(); }
      else if (k === "test" || k === "plot") chartView();
      else if (rx.on && ["T", "lhsv", "P", "h2", "S0", "part", "tos"].includes(k)) { const s = steady(); rx.Sprev = rx.S; rx.Sss = s.S; rx.t = 0; rx.tau = 2.0 / +X.p.lhsv; }
      if (k === "tos" && X.p.test === "deact") drawMon();
    },
    onAction(k, down) {
      if (k === "dose") { hold = !!down; holdT = 0; if (down) doseNext(); return; }
      if (k === "degas") { if (mode !== "idle") return; mode = "degas"; tq = 0; X.step(0); }
      else if (k === "run") runRx(); else if (k === "samp") sampleS(); else if (k === "age") age();
    },
    tick(dt, t) {
      if (hold) { holdT += dt; if (holdT > 0.45) { holdT = 0; doseNext(); } }
      if (mode === "degas") { tq += dt; mantleM.emissiveIntensity = 1.4 * clamp(tq / 0.6, 0, 1) * (tq < 3 ? 1 : 0); setS(degas.scr, tq < 3 ? `${Math.round(lerp(20, 300, clamp(tq / 1.2, 0, 1)))} °C · 10⁻² мбар` : "✓ 300 °C, 3 ц"); if (tq > 3.2) { mode = "idle"; degassed = true; mantleM.emissiveIntensity = 0; X.note("Хийгүйжүүлэлт дууслаа (300 °C, вакуум, 3 ц — хурдасгав)"); } }
      if (mode === "dose") { tq += dt; if (tq > 0.6) mode = "idle"; }
      // Дьюар өргөх (изотерм эхэлсэн бол)
      const dUp = idx > 0 ? 1 : 0; dw.position.y += (dUp * 0.42 - dw.position.y) * Math.min(1, dt * 3); lift.scale.y = 1 + dw.position.y * 14;
      fog.forEach((f, i) => { const ph = (t * 0.35 + f.userData.ph) % 1; f.position.set(Math.sin(i * 2.1) * 0.5, 0.75 + ph * 0.5, Math.cos(i * 1.7) * 0.2); f.scale.setScalar(0.6 + ph * 1.3); f.visible = idx > 0; });
      fogM.opacity = 0.22;
      const lastX = idx === 0 ? 0 : idx <= XADS.length ? XADS[idx - 1] : XDES[idx - XADS.length - 1]; setL(lblA, idx ? `p/p₀ = ${lastX.toFixed(2)} · ${idx}/${XADS.length + XDES.length}` : "Изотерм — N₂ 77 K");
      // реактор
      if (rx.on) { rx.t += dt; rx.S = rx.Sss + (rx.Sprev - rx.Sss) * Math.exp(-rx.t / rx.tau); pv.setFill(clamp(0.05 + rx.t * 0.01, 0.05, 0.8)); sep.setLevel(0.2 + 0.08 * Math.sin(t * 0.7)); }
      const hot = rx.on ? clamp((+X.p.T - 250) / 150, 0, 1) : 0; insM.emissiveIntensity = 0.15 + 0.7 * hot; bedM.emissiveIntensity = 0.3 + 1.2 * hot; doorP.rotation.y = -1.25;
      gP.set(rx.on ? +X.p.P + 0.03 * Math.sin(t * 3) : 0.1); sBub.set(rx.on ? 0.6 : 0);
      setS(hp.scr, rx.on ? `${(+X.p.lhsv * 2.0).toFixed(2)} мл/ц` : "0.00 мл/ц");
      setL(lblR, rx.on ? `${(+X.p.T).toFixed(0)} °C · ${(+X.p.P).toFixed(1)} МПа · S ${rx.S.toFixed(1)} ppm` : "Реактор зогссон");
      if (rx.on && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) drawMon();
    },
    read() {
      const s = steady(), e = EaFit(), lastX = idx === 0 ? null : idx <= XADS.length ? XADS[idx - 1] : XDES[idx - XADS.length - 1];
      const lastV = idx === 0 ? null : idx <= XADS.length ? iso.ads[iso.ads.length - 1][1] : iso.des[iso.des.length - 1][1];
      const out = [["p/p₀", lastX != null ? lastX.toFixed(2) : "—"], ["v_адс", lastV != null ? lastV.toFixed(1) : "—", "см³/г"], ["v_m", bet ? bet.vm.toFixed(1) : "—", "см³/г"], ["S_BET", bet ? bet.S.toFixed(0) : "—", "м²/г"], ["V_p", bet?.Vp ? bet.Vp.toFixed(3) : "—", "см³/г"], ["d (4V/S)", bet?.d ? bet.d.toFixed(1) : "—", "нм"]];
      out.push(["S гарах", rx.on ? rx.S.toFixed(1) + (rx.S <= 10 ? " ✓" : "") : "—", "ppm"], ["Хувирал X", rx.on ? (100 * (1 - rx.S / +X.p.S0)).toFixed(2) : "—", "%"], ["k_хар", s.kapp.toFixed(1)], ["η / φ", `${s.eta.toFixed(2)} / ${s.phi.toFixed(2)}`], ["E_a", e ? (e.Ea / 1000).toFixed(0) : "—", "кЖ/моль"], ["Идэвх a", actNow().toFixed(3)], ["S_BET (кокс)", Sbet().toFixed(0), "м²/г"]);
      if (X.p.test === "deact") { const d = eorDays(+X.p.tos); out.push(["EOR хүртэл", d != null ? d.toFixed(0) : "> 1500", "хоног"]); }
      return out;
    },
    busy: () => mode !== "idle" || rx.on,
    snap: () => ({ iso, idx, degassed, act, aged }),
    load(s) { if (!s) return; iso = s.iso || iso; idx = s.idx || 0; degassed = !!s.degassed; act = s.act || []; aged = s.aged || []; fitBET(); chartView(); drawAn(); drawMon(); report(); },
  };
  drawAn(); drawMon(); shadow(frame);
  return I;
};

/* ======================= mccabe — Тавагт ректификац: McCabe–Thiele ======================= */
const ANT = { b: [6.90565, 1211.033, 220.79], t: [6.95464, 1344.8, 219.482] };
const pAnt = (c, T) => 10 ** (c[0] - c[1] / (T + c[2])) * 0.133322; // кПа (Антуаны тэгшитгэл, мм МУБ → кПа)
const MCS = {
  ew: { n: "Этанол–ус", a: "этанол", b: "ус", M: [46.07, 18.015], rho: [789.3, 998.2], lam: [38.6, 40.7], cp: [0.112, 0.0753], ex: 0.035, E0: 0.62, rhoL: 870, az: 0.894, cA: "#f59e0b", cB: "#93c5fd",
    x: [0, 0.019, 0.0721, 0.0966, 0.1238, 0.1661, 0.2337, 0.2608, 0.3273, 0.3965, 0.5079, 0.5198, 0.5732, 0.6763, 0.7472, 0.8943, 0.95, 1],
    y: [0, 0.17, 0.3891, 0.4375, 0.4704, 0.5089, 0.5445, 0.558, 0.5826, 0.6122, 0.6564, 0.6599, 0.6841, 0.7385, 0.7815, 0.8943, 0.942, 1],
    T: [100, 95.5, 89.0, 86.7, 85.3, 84.1, 82.7, 82.3, 81.5, 80.7, 79.8, 79.7, 79.3, 78.74, 78.41, 78.15, 78.2, 78.3] },
  bt: { n: "Бензол–толуол", a: "бензол", b: "толуол", alpha: 2.4, M: [78.11, 92.14], rho: [876.5, 866.9], lam: [30.8, 33.2], cp: [0.136, 0.157], nD: [1.5011, 1.4961], E0: 0.70, rhoL: 815, cA: "#facc15", cB: "#fb923c" },
  mw: { n: "Метанол–ус", a: "метанол", b: "ус", M: [32.04, 18.015], rho: [791.8, 998.2], lam: [35.3, 40.7], cp: [0.081, 0.0753], ex: 0.038, E0: 0.66, rhoL: 880, cA: "#a78bfa", cB: "#93c5fd",
    x: [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1],
    y: [0, 0.134, 0.23, 0.304, 0.365, 0.418, 0.517, 0.579, 0.665, 0.729, 0.779, 0.825, 0.87, 0.915, 0.958, 0.979, 1],
    T: [100, 96.4, 93.5, 91.2, 89.3, 87.7, 84.4, 81.7, 78.0, 75.3, 73.1, 71.2, 69.3, 67.6, 66.0, 65.0, 64.5] },
};
const mcCache = {};
function mcVLE(k) {
  if (mcCache[k]) return mcCache[k];
  const s = MCS[k] || MCS.ew, o = Object.assign({ k }, s);
  if (s.alpha) {
    o.yeq = (x) => { x = clamp(x, 0, 1); return s.alpha * x / (1 + (s.alpha - 1) * x); };
    o.xeq = (y) => { y = clamp(y, 0, 1); return y / (s.alpha - (s.alpha - 1) * y); };
    o.Tb = (x) => inv((T) => x * pAnt(ANT.b, T) + (1 - x) * pAnt(ANT.t, T), 101.325, 60, 130, 40);
  } else {
    const fy = pchip(s.x, s.y), fT = pchip(s.x, s.T);
    o.yeq = (x) => clamp(fy(clamp(x, 0, 1)), 0, 1);
    o.xeq = (y) => inv(o.yeq, clamp(y, 0, 1), 0, 1, 40);
    o.Tb = (x) => fT(clamp(x, 0, 1));
  }
  o.Td = (z) => o.Tb(o.xeq(z));
  o.lam = (x) => lerp(s.lam[1], s.lam[0], clamp(x, 0, 1)); o.cp = (x) => lerp(s.cp[1], s.cp[0], clamp(x, 0, 1)); o.Mx = (x) => lerp(s.M[1], s.M[0], clamp(x, 0, 1));
  o.vm = (x) => x * s.M[0] / s.rho[0] + (1 - x) * s.M[1] / s.rho[1]; // л/моль
  o.alp = (x) => { x = clamp(x, 1e-4, 1 - 1e-4); const y = clamp(o.yeq(x), 1e-6, 1 - 1e-6); return y * (1 - x) / (x * (1 - y)); };
  if (s.nD) { o.mName = "nD²⁰ (Аббе)"; o.mU = ""; o.mD = 4; o.meas = (x) => lerp(s.nD[1], s.nD[0], clamp(x, 0, 1)); }
  else { o.mName = "ρ²⁰ (нягт хэмжигч)"; o.mU = "кг/м³"; o.mD = 1; o.meas = (x) => { x = clamp(x, 0, 1); const w = x * s.M[0] / (x * s.M[0] + (1 - x) * s.M[1]); return (1 + s.ex * 4 * w * (1 - w)) / (w / s.rho[0] + (1 - w) / s.rho[1]); }; }
  return (mcCache[k] = o);
}
// тавгаар тооцоо (Мерфри E_MV), тавгийг доороос дугаарлана: 0 — куб (тэнцвэрийн шат), 1..N — тавгууд; xD = y_N (бүрэн конденсатор)
function mcSolve(S, o) {
  const N = o.N, E = o.E, jf = N - o.nf + 1, x = new Array(N + 1).fill(0), y = new Array(N + 1).fill(0), Vb = o.Vb;
  let D = 0, B = 0, L, V, Lb, ok = true;
  if (o.tot) { V = L = Lb = Vb; } else { V = Vb + (1 - o.q) * o.F; D = V / (o.R + 1); L = o.R * D; if (D > 0.985 * o.F) { D = 0.985 * o.F; L = V - D; ok = false; } B = o.F - D; Lb = L + o.q * o.F; }
  const step = (xB, xD) => { x[0] = xB; y[0] = S.yeq(xB);
    for (let j = 1; j <= N; j++) { const xx = clamp(o.tot ? y[j - 1] : j <= jf ? (Vb * y[j - 1] + B * xB) / Lb : (V * y[j - 1] - D * xD) / L, 0, 1); x[j] = xx; y[j] = clamp(y[j - 1] + E * (S.yeq(xx) - y[j - 1]), 0, 1); }
    return y[N]; };
  let xB;
  if (o.tot) { // бүрэн рефлюкс: кубын, тавгийн, конденсатын эзлэхүүний (hold-up) тэнцэл
    const Hp = 0.84, Ht = 0.011, Hd = 0.04, tot = Hp + N * Ht + Hd;
    const f = (xb) => { const yN = step(xb, 0); let s = 0; for (let j = 1; j <= N; j++) s += x[j]; return (Hp * xb + Ht * s + Hd * yN) / tot; };
    xB = inv(f, o.zF, 0, o.zF, 50);
  } else {
    const xDf = (xb) => (o.F * o.zF - B * xb) / Math.max(1e-12, D), lo = Math.max(1e-9, (o.F * o.zF - D) / B), hi = Math.min(1, o.F * o.zF / B);
    xB = inv((xb) => step(xb, xDf(xb)) - xDf(xb), 0, lo, hi, 50);
  }
  const xD = o.tot ? step(xB, 0) : (step(xB, (o.F * o.zF - B * xB) / Math.max(1e-12, D)), clamp((o.F * o.zF - B * xB) / Math.max(1e-12, D), 0, 1));
  return { xD, xB, D, B, L, V, Lb, Vb, x: x.slice(), y: y.slice(), ok };
}
// McCabe–Thiele-ийн шатлал (E = 1) — дээрээс доош
function mcStairs(S, xD, xB, R, q, zF, tot) {
  let xi, yi;
  if (tot) { xi = yi = zF; } else { const a = R / (R + 1), b = xD / (R + 1); xi = Math.abs(q - 1) < 1e-6 ? zF : (zF / (q - 1) + b) / (q / (q - 1) - a); xi = clamp(xi, xB, xD); yi = a * xi + b; }
  const op = (x) => tot ? x : x >= xi ? R / (R + 1) * x + xD / (R + 1) : xB + (yi - xB) / Math.max(1e-9, xi - xB) * (x - xB);
  const pts = [[xD, xD]]; let y = xD, n = 0, xp = xD;
  while (n < 60) {
    const x = S.xeq(y); n++; pts.push([x, y]);
    if (x <= xB + 1e-9) { n = n - 1 + (xp - xB) / Math.max(1e-9, xp - x); pts.push([x, x]); break; }
    const y2 = op(x); if (y2 >= y - 1e-6) { n = Infinity; break; } pts.push([x, y2]); xp = x; y = y2;
  }
  return { n: n >= 60 ? Infinity : n, pts: pts.map(([a, b]) => [+a.toFixed(4), +b.toFixed(4)]), xi, yi };
}
// R_min: q-шугам ба тэнцвэрийн огтлолцол (x*, y*), шүргэлтийн (tangent) pinch-ийг мөн шалгана
function mcRmin(S, xD, zF, q) {
  const nr = Math.hypot(q - 1, q) || 1, ux = (q - 1) / nr, uy = q / nr, h = (s) => S.yeq(clamp(zF + ux * s, 0, 1)) - (zF + uy * s);
  let a = 0, b = 1.5; for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if (h(m) > 0) a = m; else b = m; }
  const xs = clamp(zF + ux * a, 0, 1), ys = clamp(zF + uy * a, 0, 1);
  if (xD <= ys + 1e-6) return { Rmin: Infinity, xs, ys };
  let s = (xD - ys) / Math.max(1e-9, xD - xs);
  for (let i = 0; i <= 200; i++) { const x = lerp(xs, xD, i / 200); if (xD - x < 2e-3) break; s = Math.max(s, (xD - S.yeq(x)) / (xD - x)); }
  return { Rmin: s >= 0.9999 ? Infinity : s / (1 - s), xs, ys };
}

MODES.mccabe = (X) => {
  const RN = rng(hashS("mccabe")), nz = (sd) => gss(RN) * sd;
  const AREA = Math.PI * 0.025 * 0.025, LOSS = 0.07, COLH = 5.2, Y0 = 2.72, CZ = -0.4, g4 = gate(4);
  let run = false, heat = 0, tot = true, M = null, cur = null, sD = null, sB = null, showSt = false, Dvol = 0, swT = 0, recN = 0;
  const sys = () => mcVLE(X.p.sys);

  /* ---- 3D ---- */
  const S0 = sys();
  // тавиурын хүрээ
  [-1.05, 1.05].forEach((x) => { const r = rod(X, 0.045, "#9ca3af", { m: 0.8, r: 0.3 }); seg(r, x, 0, CZ - 0.75, x, 12.2, CZ - 0.75); X.g.add(r); });
  X.add(X.rbox(3.0, 0.12, 2.0, 0.05, "#334155", { r: 0.5 }), 0, 0, CZ - 0.2);
  [3.1, 5.3, 7.6, 9.6, 11.6].forEach((y) => { const b = rod(X, 0.03, "#9ca3af", { m: 0.8 }); seg(b, -1.05, y, CZ - 0.75, 1.05, y, CZ - 0.75); X.g.add(b); const cl = rod(X, 0.025, "#64748b", { m: 0.6 }); seg(cl, 0, y, CZ - 0.75, 0, y, CZ - 0.3); X.g.add(cl); });
  // халаах мантель + куб (5 л)
  const heatM = own(X, "#3f3f46", { r: 0.8, e: "#ff4d1a", ei: 0 });
  const mant = X.lathe([[0.001, 0.12], [0.75, 0.14], [1.15, 0.5], [1.28, 1.05], [1.3, 1.1]], heatM, { side: 2 }); X.add(mant, 0, 0, CZ); X.tag(mant, "Цахилгаан халаах мантель (0.5–3 кВт) — Q_r");
  const ctl = X.rbox(0.9, 0.5, 0.7, 0.06, "#1f2937", { r: 0.5 }); X.add(ctl, -1.9, 0, CZ + 0.5); X.tag(ctl, "Халаагуурын чадлын тохируулагч");
  const pot = X.vessel("rbf", { r: 1.02, h: 2.55, color: S0.cB, level: 0.42, op: 0.6 }); X.add(pot.g, 0, 0.16, CZ); X.tag(pot.g, "Куб (ребойлер) — 5 л: кубын үлдэгдэл xB");
  const potB = X.bubbles({ parent: pot.g, r: 0.55, y0: 0.2, y1: 0.95, size: 0.05, n: 40, speed: 1.3 });
  // багана (Ø50 мм шил, шигшүүр тавгууд)
  const col = X.cyl(0.27, 0.27, COLH, X.glass(), { open: true, seg: 28 }); col.renderOrder = 2; X.add(col, 0, Y0, CZ); X.tag(col, "Шилэн шигшүүр тавагт багана Ø50 мм");
  [Y0, Y0 + COLH].forEach((y) => { const f = X.cyl(0.33, 0.33, 0.08, "#94a3b8", { m: 0.7, r: 0.3 }); X.add(f, 0, y - 0.04, CZ); });
  const frothM = [], trays = [];
  for (let i = 0; i < 12; i++) {
    const tg = new T.Group(); X.add(tg, 0, 0, CZ);
    tg.add(X.cyl(0.255, 0.255, 0.015, "#cbd5e1", { m: 0.55, r: 0.3, seg: 24 }));
    const fm = own(X, S0.cB, { op: 0.62, r: 0.2 }); frothM.push(fm);
    const fr = new T.Mesh(new T.CylinderGeometry(0.245, 0.245, 1, 22), fm); fr.geometry.translate(0, 0.5, 0); fr.position.y = 0.016; fr.scale.y = 0.02; fr.renderOrder = 1; tg.add(fr);
    const dc = X.cyl(0.035, 0.035, 0.3, X.glass(), { seg: 10 }); dc.position.set(i % 2 ? 0.17 : -0.17, -0.3, 0); tg.add(dc);
    const tc = rod(X, 0.012, "#9ca3af", { m: 0.8 }); seg(tc, 0.27, 0.08, 0.05, 0.62, 0.08, 0.2); tg.add(tc);
    const hd = X.box(0.07, 0.07, 0.07, "#facc15"); hd.position.set(0.64, 0.05, 0.2); tg.add(hd);
    X.tag(tg, `Таваг · термопар TI-${i + 1}`); trays.push({ g: tg, fr });
  }
  const colB = X.bubbles({ parent: X.g, x: 0, z: CZ, r: 0.2, y0: Y0 + 0.05, y1: Y0 + COLH - 0.1, size: 0.025, n: 90, speed: 1.6 });
  // рефлюкс хуваагч (цаг реле, савлах юүлүүр) ба конденсатор
  const HY = Y0 + COLH;
  const head = X.cyl(0.3, 0.3, 0.75, X.glass(), { open: true, seg: 24 }); head.renderOrder = 2; X.add(head, 0, HY, CZ);
  const arm = rod(X, 0.06, X.glass()); seg(arm, 0.25, HY + 0.3, CZ, 0.95, HY + 0.05, CZ); X.g.add(arm);
  const piv = new T.Group(); X.add(piv, 0, HY + 0.62, CZ);
  const fun = X.lathe([[0.02, -0.4], [0.03, -0.18], [0.14, 0], [0.15, 0.02]], own(X, "#e2e8f0", { op: 0.75, r: 0.1, side: true })); piv.add(fun);
  const mag = X.box(0.22, 0.2, 0.2, "#1f2937", { m: 0.4 }); X.add(mag, 0.55, HY + 0.18, CZ); X.tag(mag, "Цахилгаан соронзон — юүлүүрийг дистиллятын салаа руу татна");
  const relay = X.rbox(0.6, 0.45, 0.35, 0.04, "#e5e7eb", { r: 0.5 }); X.add(relay, 1.7, HY - 0.2, CZ - 0.55); X.tag(relay, "Рефлюксийн цаг реле: t_рефл : t_авалт = R : 1");
  const lmpR = lamp(X, 0.05, "#22c55e"); lmpR.m.position.set(1.55, HY + 0.08, CZ - 0.37); X.g.add(lmpR.m); const lmpD = lamp(X, 0.05, "#f59e0b"); lmpD.m.position.set(1.85, HY + 0.08, CZ - 0.37); X.g.add(lmpD.m);
  const CY = HY + 0.75, cond = X.cyl(0.34, 0.34, 2.3, X.glass(), { open: true, seg: 24 }); cond.renderOrder = 2; X.add(cond, 0, CY, CZ); X.tag(cond, "Ороомог конденсатор (хөргөх ус) — Q_c");
  const hel = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU * 9; hel.push([Math.cos(a) * 0.22, CY + 0.2 + i / 120 * 1.9, CZ + Math.sin(a) * 0.22]); }
  const coilM = own(X, "#7dd3fc", { op: 0.7, r: 0.1 }); X.g.add(X.tube(hel, 0.035, coilM, { seg: 360 }));
  const hoseM = X.mat("#1d4ed8", { r: 0.6 });
  X.g.add(X.tube([[0.22, CY + 0.2, CZ], [0.6, CY + 0.15, CZ + 0.2], [1.6, CY - 1.5, CZ + 0.5], [2.4, 1.2, CZ + 0.4], [2.4, 0.4, CZ + 0.4]], 0.05, hoseM));
  X.g.add(X.tube([[0.22, CY + 2.1, CZ], [0.7, CY + 2.25, CZ + 0.2], [1.9, CY, CZ + 0.6], [2.7, 1.4, CZ + 0.5], [2.7, 0.4, CZ + 0.5]], 0.05, hoseM));
  const tap = X.box(0.6, 0.4, 0.4, "#64748b", { m: 0.5 }); X.add(tap, 2.55, 0, CZ + 0.45); X.tag(tap, "Хөргөх усны кран (тасрахад халаалтыг унтраа)");
  // дистиллятын хүлээн авагч
  const recv = X.vessel("cyl", { r: 0.24, h: 1.9, color: S0.cA, level: 0, op: 0.7, marks: 25 }); X.add(recv.g, 1.3, 0, CZ + 0.3); X.tag(recv.g, "Дистиллятын хэмжих цилиндр — D");
  X.g.add(X.tube([[0.95, HY + 0.05, CZ], [1.2, HY - 0.6, CZ + 0.1], [1.3, 2.3, CZ + 0.3], [1.3, 2.0, CZ + 0.3]], 0.03, X.glass()));
  // тэжээл: сав, насос, урьдчилан халаагч
  const fbot = X.vessel("beaker", { r: 0.45, h: 1.2, color: S0.cB, level: 0.7, op: 0.6 }); X.add(fbot.g, -3.3, 0, CZ + 0.6); X.tag(fbot.g, "Тэжээлийн сав (z_F)");
  const fp = pump(X, { s: 0.55, c: "#0ea5e9" }); X.add(fp.g, -2.45, 0, CZ + 0.6); X.tag(fp.g, "Тэжээлийн насос (1–10 л/ц)");
  const phM = own(X, "#9ca3af", { m: 0.6, r: 0.35, e: "#ff4d1a", ei: 0 }), ph = X.cyl(0.13, 0.13, 1.1, phM); X.add(ph, -1.45, 0.4, CZ + 0.45); X.tag(ph, "Тэжээлийн урьдчилан халаагч — T_F");
  pipeRun(X, [[-3.3, 1.1, CZ + 0.6], [-3.3, 1.35, CZ + 0.6], [-2.6, 1.35, CZ + 0.6], [-2.25, 0.3, CZ + 0.6]], 0.03, "#94a3b8");
  pipeRun(X, [[-2.25, 0.3, CZ + 0.6], [-1.75, 0.3, CZ + 0.5], [-1.45, 0.45, CZ + 0.45]], 0.03, "#94a3b8");
  const fpv = rod(X, 0.03, "#94a3b8", { m: 0.5 }), fph = rod(X, 0.03, "#94a3b8", { m: 0.5 }); X.g.add(fpv, fph);
  // термопарын дэлгэц, дифманометр, рефрактометр
  const tbd = board(X, 2.2, 1.7, { y: 0.4, bg: "#0b1220" }); X.add(tbd.g, 3.3, 0, CZ - 0.9, -0.25); X.tag(tbd.g, "Тавгийн термопаруудын бүртгэгч (TI-1…N, куб, орой)");
  const dpg = gauge(X, { r: 0.3, min: 0, max: 5, unit: "кПа", label: "Δp багана", red: [4, 5] }); X.add(dpg.g, -0.85, Y0 + 0.5, CZ + 0.15); X.tag(dpg.g, "Дифманометр — баганын даралтын уналт (үерлэлтийн дохио)");
  const refr = X.device({ w: 1.3, h: 0.75, d: 0.95, color: "#e5e7eb", screen: { w: 0.95, h: 0.32, y: 0.5, bg: "#0b1220", fg: "#7dffb2", px: 360 } }); X.add(refr.g, 3.6, 0, CZ + 1.6, -0.35);
  const eye = X.cyl(0.07, 0.09, 0.55, "#111827", { m: 0.4 }); eye.rotation.z = 0.6; eye.position.set(-0.35, 0.72, 0); refr.g.add(eye);
  const prism = X.box(0.4, 0.12, 0.3, "#475569", { m: 0.6 }); prism.position.set(0.3, 0.75, -0.1); refr.g.add(prism); X.tag(refr.g, "Аббегийн рефрактометр / нягт хэмжигч — дээжийн найрлага x");
  const lblTop = X.label("", [0, CY + 2.6, CZ]), lblPot = X.label("", [-1.4, 1.8, CZ + 0.4]), lblF = X.label("", [-1.6, 3, CZ + 0.5]);

  function layout() {
    const N = +X.p.N, sp = COLH / (N + 1), nf = Math.min(+X.p.nf, N - 1);
    trays.forEach((t, i) => { t.g.visible = i < N; t.g.position.y = Y0 + COLH - (i + 1) * sp; });
    const yf = Y0 + COLH - nf * sp + 0.12; seg(fpv, -1.45, 1.5, CZ + 0.45, -1.45, yf, CZ + 0.45); seg(fph, -1.45, yf, CZ + 0.45, -0.25, yf, CZ + 0.05); lblF.el.style.display = ""; lblF.pos = [-1.6, yf + 0.3, CZ + 0.5];
  }

  /* ---- тооцоо ---- */
  function model() {
    const S = sys(), N = +X.p.N, nf = Math.min(+X.p.nf, N - 1), zF = +X.p.zF, TF = +X.p.TF, Qr = +X.p.Qr, R = +X.p.R;
    const Tb = S.Tb(zF), Td = S.Td(zF), lam = S.lam(zF);
    const q = TF <= Tb ? 1 + S.cp(zF) * (Tb - TF) / lam : TF < Td ? (Td - TF) / Math.max(0.1, Td - Tb) : -0.0012 * (TF - Td);
    const F = tot ? 0 : +X.p.F / 3600 / S.vm(zF), Vb = Qr * (1 - LOSS) / S.lam(0.3 * zF), Vr = tot ? Vb : Vb + (1 - q) * F;
    const My = S.Mx(0.6), Tv = S.Tb(0.5) + 273.15, rv = 101325 * My / 1000 / (RG * Tv), Vm = Math.max(Vb, Vr, 0);
    const u = Vm * My / 1000 / rv / AREA, uf = 0.04 * Math.sqrt((S.rhoL - rv) / rv), ff = u / uf;
    let E = S.E0 * (1 - 0.55 * clamp((0.35 - ff) / 0.35, 0, 1)); if (ff > 0.8) E *= Math.max(0.15, 1 - 1.5 * (ff - 0.8));
    const sol = Vr > 1e-5 ? mcSolve(S, { zF, F, q, Vb, R, tot, N, nf, E }) : null;
    const dp = N * (0.5 * rv * (u / 0.1) ** 2 / 0.5625 + S.rhoL * GRAV * 0.02) * (1 + 4 * Math.max(0, ff - 0.85)) / 1000;
    const Qc = sol ? Math.max(0, Vr) * S.lam(sol.xD) : 0, Qs = F * S.cp(zF) * Math.max(0, Tb - TF);
    return (M = { S, N, nf, zF, q, F, Vb, Vr, u, ff, E, dp, sol, Qr, Qc, Qs, R, Tb, TF });
  }
  const blank = () => { const N = +X.p.N, z = +X.p.zF; return { xD: z, xB: z, x: new Array(N + 1).fill(z), D: 0, B: 0 }; };
  function anal() {
    const m = M || model(), S = m.S; if (!cur || heat < 1) return null;
    const xD = clamp(sD ? sD.x : cur.xD, 1e-4, 0.9999), xB = clamp(sB ? sB.x : cur.xB, 1e-4, 0.9999), aav = Math.sqrt(S.alp(xD) * S.alp(xB));
    const Nmin = aav > 1.0005 && xD > xB ? Math.log(xD / (1 - xD) * ((1 - xB) / xB)) / Math.log(aav) : Infinity;
    const rm = tot ? { Rmin: NaN } : mcRmin(S, xD, m.zF, m.q), st = mcStairs(S, xD, xB, m.R, m.q, m.zF, tot);
    const Eo = Number.isFinite(st.n) ? (st.n - 1) / m.N : NaN;
    let Ngil = NaN; if (!tot && Number.isFinite(rm.Rmin) && m.R > rm.Rmin && Number.isFinite(Nmin)) { const Xg = (m.R - rm.Rmin) / (m.R + 1), Yg = 1 - Math.exp((1 + 54.4 * Xg) / (11 + 117.2 * Xg) * (Xg - 1) / Math.sqrt(Xg)); Ngil = (Yg + Nmin) / (1 - Yg); }
    return { xD, xB, Nmin, Rmin: rm.Rmin, st, Eo, Ngil, aav };
  }
  const Tray = (j) => { const S = M.S, c = cur || blank(), Tb = S.Tb(c.x[j] ?? c.xB); if (!run) return 20; const N = M.N, h = clamp(heat * 1.6 - j / (N + 1) * 0.6, 0, 1); return lerp(20, Tb, h); };
  const lph = (mol, x) => mol * M.S.vm(x) * 3600;

  function chartView() {
    if (X.p.view === "tp") X.chartCfg({ x: "Тавгийн дугаар (0 — конденсат, N+1 — куб)", y: "T, °C", type: "both", xr: null, yr: null, series: [{ n: "Тавгийн T", c: "#e11d48" }], lines: [] });
    else X.chartCfg({ x: "x — шингэн дэх хөнгөн бүрдлийн моль хувь", y: "y — уур дахь моль хувь", type: "line", xr: [0, 1], yr: [0, 1], series: [{ n: "Тэнцвэр", c: "#2563eb" }, { n: "45°", c: "#94a3b8" }, { n: "Дээд ажлын", c: "#16a34a" }, { n: "Доод ажлын", c: "#e11d48" }, { n: "q", c: "#f59e0b" }, { n: "Шатлал", c: "#0f172a" }], lines: [] });
    X.plotClear(); plotMain();
  }
  function plotMain() {
    const m = M || model(), S = m.S;
    if (X.p.view === "tp") { const c = cur || blank(), pts = [[0, +Tray(m.N).toFixed(2)]]; for (let i = 1; i <= m.N; i++) pts.push([i, +Tray(m.N - i + 1).toFixed(2)]); pts.push([m.N + 1, +Tray(0).toFixed(2)]); void c; X.plotSet(0, pts); return; }
    const eq = []; for (let i = 0; i <= 50; i++) { const x = i / 50; eq.push([x, +S.yeq(x).toFixed(4)]); } X.plotSet(0, eq); X.plotSet(1, [[0, 0], [1, 1]]);
    const a = anal(), z = m.zF;
    if (a && !tot) { const st = a.st; X.plotSet(2, [[+st.xi.toFixed(4), +st.yi.toFixed(4)], [a.xD, a.xD]]); X.plotSet(3, [[a.xB, a.xB], [+st.xi.toFixed(4), +st.yi.toFixed(4)]]); X.plotSet(4, [[z, z], [+st.xi.toFixed(4), +st.yi.toFixed(4)]]); }
    else { X.plotSet(2, []); X.plotSet(3, []); const nr = Math.hypot(m.q - 1, m.q) || 1; X.plotSet(4, tot ? [] : [[z, z], [clamp(z + 0.25 * (m.q - 1) / nr, 0, 1), clamp(z + 0.25 * m.q / nr, 0, 1)]]); }
    X.plotSet(5, a && showSt ? a.st.pts : []);
    X.chartCfg({ lines: a ? [{ x: +a.xD.toFixed(3), n: "x_D", c: "#16a34a" }, { x: +a.xB.toFixed(3), n: "x_B", c: "#e11d48" }].concat(S.az ? [{ x: S.az, n: "азеотроп", c: "#7c3aed" }] : []) : [{ x: z, n: "z_F", c: "#f59e0b" }] });
  }
  function drawBoard() {
    const m = M, N = m.N;
    tbd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, `TI · ${m.S.n} · ${tot ? "БҮРЭН РЕФЛЮКС" : "R = " + m.R}`, 24, 34, { f: F(30, 800), c: "#e2e8f0" });
      const rows = [["Конденсат", Tray(N)]]; for (let i = 1; i <= N; i++) rows.push([`Таваг ${i}${i === m.nf ? " ◂ тэжээл" : ""}`, Tray(N - i + 1)]); rows.push(["Куб", Tray(0)]);
      const lh = (H - 80) / rows.length; rows.forEach(([n, v], i) => { const y = 76 + lh * (i + 0.5); txt(c, n, 30, y, { f: F(Math.min(26, lh * 0.8), 600), c: i === m.nf ? "#fbbf24" : "#94a3b8" }); txt(c, v.toFixed(1) + " °C", W - 30, y, { f: MONO(Math.min(28, lh * 0.85)), c: "#7dffb2", a: "right" }); });
    });
  }
  function report() {
    const a = anal(); if (!a) return; const m = M, c = cur;
    X.result(`${m.S.n}: x<sub>D</sub> = <b>${a.xD.toFixed(3)}</b>, x<sub>B</sub> = <b>${a.xB.toFixed(3)}</b>` + (tot ? " (бүрэн рефлюкс, D = 0)" : `, D = ${lph(c.D, a.xD).toFixed(2)} л/ц, R = ${m.R}, R<sub>min</sub> = ${Number.isFinite(a.Rmin) ? a.Rmin.toFixed(2) : "∞"}`) +
      `. Фенске: N<sub>min</sub> = ${Number.isFinite(a.Nmin) ? a.Nmin.toFixed(1) : "∞"} (ᾱ = ${a.aav.toFixed(2)}); McCabe–Thiele: N<sub>онол</sub> = ${Number.isFinite(a.st.n) ? a.st.n.toFixed(1) : "∞"} (куб орно), E<sub>o</sub> = ${Number.isFinite(a.Eo) ? (100 * a.Eo).toFixed(0) + " %" : "—"}, E<sub>MV</sub> ≈ ${m.E.toFixed(2)}.` +
      (m.S.az && a.xD > m.S.az - 0.03 ? " <b>Азеотроп (x = 0.894)</b> — хэдий рефлюкс, таваг нэмсэн ч давж гарахгүй." : "") + (m.ff > 0.95 ? " ⚠️ Багана үерлэж байна — Δp огцом өсч, E унана." : m.ff < 0.3 ? " ⚠️ Уурын хурд бага — тавгаас шингэн гоожиж (weeping), E буурна." : ""));
  }
  function sample(w) {
    if (!run || heat < 1) return X.note("Эхлээд кубыг халааж баганыг тогтворжуулна уу", true);
    const S = M.S, xt = w === "D" ? cur.xD : cur.xB, x = clamp(xt + nz(0.005), 0.0005, 0.9995), r = S.meas(x) + nz(S.nD ? 0.00003 : 0.15);
    const smp = { x, r }; if (w === "D") sD = smp; else sB = smp; X.step(1);
    setS(refr.scr, [`${w === "D" ? "Дистиллят" : "Кубын үлдэгдэл"}`, `${S.nD ? "nD " + r.toFixed(4) : "ρ " + r.toFixed(1)}`, `x = ${x.toFixed(3)}`]);
    X.note(`${w === "D" ? "Дистиллят" : "Кубын үлдэгдэл"}: ${S.mName} = ${r.toFixed(S.mD)} ${S.mU} → x = ${x.toFixed(3)} (±0.005)`); plotMain(); report();
  }
  function record() {
    const a = anal(); if (!a) return X.note("Тогтворжсон горимд бичнэ үү", true); const m = M;
    X.row([tot ? "∞" : m.R, +a.xD.toFixed(3), +a.xB.toFixed(3), tot ? 0 : +lph(cur.D, a.xD).toFixed(2), Number.isFinite(a.st.n) ? +a.st.n.toFixed(1) : "∞", Number.isFinite(a.Eo) ? +(100 * a.Eo).toFixed(0) : "—", +m.Qr.toFixed(2)]);
    recN++; if (!tot) X.step(3); report();
  }
  function relax(dt) {
    const m = M, s = m.sol, N = m.N; if (!cur || cur.x.length !== N + 1) cur = blank();
    if (!s) return; const k = 1 - Math.exp(-dt / clamp(0.2 / Math.max(1e-4, m.Vb), 3, 20));
    for (let j = 0; j <= N; j++) cur.x[j] += (s.x[j] - cur.x[j]) * k; cur.xD += (s.xD - cur.xD) * k; cur.xB += (s.xB - cur.xB) * k; cur.D += (s.D - cur.D) * k; cur.B += (s.B - cur.B) * k;
  }
  const upd = () => { model(); layout(); plotMain(); drawBoard(); };

  const I = {
    title: "Ректификац: хоёр бүрдэлт хольцын тавагт багана, McCabe–Thiele-ийн арга, рефлюксийн тоо",
    goal: "Лабораторийн шигшүүр тавагт баганаар этанол–ус (эсвэл бензол–толуол) хольцыг ялгаж, <b>бүрэн рефлюкс</b> ба янз бүрийн <b>рефлюксийн тоо R</b>-д дистиллят, кубийн найрлагыг хэмжих; McCabe–Thiele-ийн диаграмм дээр ажлын шугам, q-шугамыг байгуулан <b>онолын тавгийн тоо, баганын ерөнхий ашигт үйл, R<sub>min</sub></b>-ийг тодорхойлж, ребойлерийн дулааны ачааллыг тооцоолох.",
    kit: ["Шилэн шигшүүр тавагт багана (8 тавагтай, Ø50 мм)", "Цахилгаан халаагуурт куб 5 л", "Конденсатор", "Рефлюкс хуваагч (цаг релетэй)", "Тэжээлийн насос ба урьдчилан халаагч", "Тавгийн термопарууд", "Рефрактометр / нягт хэмжигч", "Дифманометр"],
    theory: "<p><b>Фазын тэнцвэр (VLE):</b> y = α·x/(1 + (α − 1)·x) — бензол–толуол α ≈ 2.4; этанол–ус, метанол–ус — туршилтын хүснэгт (этанол–ус азеотроп x = 0.894, 78.15 °C).</p>" +
      "<p><b>Материалын баланс:</b> F = D + B; F·z<sub>F</sub> = D·x<sub>D</sub> + B·x<sub>B</sub>. <b>Дээд хэсгийн ажлын шугам:</b> y = (R/(R + 1))·x + x<sub>D</sub>/(R + 1). <b>q-шугам:</b> y = (q/(q − 1))·x − z<sub>F</sub>/(q − 1), q = 1 + c<sub>p</sub>·(T<sub>b</sub> − T<sub>F</sub>)/λ (хүйтэн тэжээл q &gt; 1). Доод хэсгийн шугам (x<sub>B</sub>, x<sub>B</sub>) цэг ба q-шугамтай огтлолцлыг холбоно.</p>" +
      "<p><b>Фенске:</b> N<sub>min</sub> = ln[(x<sub>D</sub>/(1 − x<sub>D</sub>))·((1 − x<sub>B</sub>)/x<sub>B</sub>)]/ln α (бүрэн рефлюкс). <b>R<sub>min</sub></b> — хавчлагын (pinch) цэгээр: R<sub>min</sub> = (x<sub>D</sub> − y*)/(y* − x*); этанол–усанд шүргэлтийн хавчлага ч шалгана. <b>Гиллиланд</b> (Молоканов): Y = 1 − exp[(1 + 54.4X)/(11 + 117.2X)·(X − 1)/√X], X = (R − R<sub>min</sub>)/(R + 1), Y = (N − N<sub>min</sub>)/(N + 1).</p>" +
      "<p><b>Ашигт үйл:</b> E<sub>o</sub> = (N<sub>онол</sub> − 1)/N<sub>бодит</sub> (куб — нэг онолын шат); Мерфри E<sub>MV</sub> = (y<sub>n</sub> − y<sub>n+1</sub>)/(y*<sub>n</sub> − y<sub>n+1</sub>). <b>Дулаан:</b> Q<sub>c</sub> = (R + 1)·D·λ; Q<sub>r</sub> ≈ Q<sub>c</sub> + мэдрэгдэх дулаан + алдагдал (5–10 % — дотоод рефлюкс гаднахаас их болгоно). <b>Гидравлик:</b> F-хүчин зүйл F = u·√ρ<sub>V</sub>; бага үед гоожилт (weeping), их үед үерлэлт (Сондерс–Браун: u<sub>f</sub> = C·√((ρ<sub>L</sub> − ρ<sub>V</sub>)/ρ<sub>V</sub>)).</p>",
    safety: "Этанол, бензол-толуолын уур шатамхай (бензол хорт хавдар үүсгэгч — виртуалаар л ашиглана); шилэн багана халуун; кубыг хуурай халаахгүй; конденсаторын хөргөлтийн ус тасрахад халаалтыг унтраах.",
    steps: ["Кубт хольц цэнэглэж халаан бүрэн рефлюксээр тогтворжуулна", "Дээд, доод бүтээгдэхүүний дээж авч рефрактометрээр найрлагыг тодорхойлно", "Fenske ба диаграммаар онолын тавгийн тоог олж ашигт үйлийг тооцоолно", "Тэжээл өгч R-ийг 3–4 утгаар сольж тогтворжсон xD, xB-г хэмжинэ", "Ажлын шугамуудыг байгуулж шатлан тоолно", "Халаалтын чадлыг өсгөж үерлэлтийн хязгаарыг ажиглана"],
    params: [
      { k: "sys", n: "Хольц", opts: [["ew", "Этанол–ус"], ["bt", "Бензол–толуол"], ["mw", "Метанол–ус"]], v: "ew" },
      { k: "zF", n: "Тэжээлийн найрлага z_F", min: 0.1, max: 0.6, step: 0.01, v: 0.3 },
      { k: "F", n: "Тэжээлийн зарцуулалт", u: "л/ц", min: 1, max: 10, step: 0.1, v: 4 },
      { k: "TF", n: "Тэжээлийн температур", u: "°C", min: 20, max: 95, step: 1, v: 25 },
      { k: "R", n: "Рефлюксийн тоо R (∞ — товчоор)", min: 0.5, max: 10, step: 0.1, v: 3 },
      { k: "Qr", n: "Кубын халаалтын чадал", u: "кВт", min: 0.5, max: 3, step: 0.05, v: 1.5 },
      { k: "nf", n: "Тэжээлийн таваг (дээрээс)", opts: [["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"]], v: "6" },
      { k: "N", n: "Тавгийн тоо", opts: [["8", "8"], ["12", "12"]], v: "8" },
      { k: "view", n: "График", opts: [["mt", "McCabe–Thiele (x–y)"], ["tp", "Тавгийн температурын профиль"]], v: "mt" },
    ],
    actions: [{ k: "heat", n: "Кубыг халаах", pri: true, icon: "fire" }, { k: "tot", n: "Бүрэн рефлюкс ↔ R", icon: "shuffle" }, { k: "sD", n: "Дээж D (рефрактометр)", icon: "drop" }, { k: "sB", n: "Дээж B (рефрактометр)", icon: "drop" },
      { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "st", n: "Шатлан тоолох", icon: "pen" }, { k: "boil", n: "Буцалгалт нэмэх (+0.25 кВт)", icon: "plus" }],
    chart: { x: "x — шингэн дэх хөнгөн бүрдлийн моль хувь", y: "y — уур дахь моль хувь", type: "line", xr: [0, 1], yr: [0, 1], series: [{ n: "Тэнцвэр", c: "#2563eb" }, { n: "45°", c: "#94a3b8" }, { n: "Дээд ажлын", c: "#16a34a" }, { n: "Доод ажлын", c: "#e11d48" }, { n: "q", c: "#f59e0b" }, { n: "Шатлал", c: "#0f172a" }] },
    cols: ["R", "xD", "xB", "D, л/ц", "N онол", "Eo, %", "Qr, кВт"],
    view: { pos: [4.6, 7.4, 13.5], target: [0.4, 5.6, -0.3] },
    reset() {
      run = false; heat = 0; tot = true; sD = sB = null; showSt = false; Dvol = 0; recN = 0; cur = blank(); const S = sys();
      pot.setColor(S.cB, 0.6); recv.setColor(S.cA, 0.7); fbot.setColor(S.cB, 0.6); recv.setLevel(0); setS(refr.scr, ["Аббе", "дээж хүлээж байна"]);
      upd(); chartView(); X.result(null);
    },
    onParam(k) {
      if (k === "view") return chartView();
      if (k === "sys") { const S = sys(); pot.setColor(S.cB, 0.6); recv.setColor(S.cA, 0.7); fbot.setColor(S.cB, 0.6); sD = sB = null; cur = blank(); }
      if (k === "N") cur = blank();
      if (k === "R" || k === "F" || k === "zF" || k === "TF") { sD = sB = null; }
      if (k === "Qr") { sD = sB = null; if (M && model().ff > 0.95) X.step(5); }
      upd(); if (k === "N" || k === "sys") chartView();
    },
    onAction(k) {
      if (k === "heat") { if (run) return X.note("Куб аль хэдийн халж байна"); run = true; heat = 0; X.note(`Халаалт ${(+X.p.Qr).toFixed(2)} кВт — куб буцалж, уур дээш гарна (бүрэн рефлюкс)`); }
      else if (k === "tot") { tot = !tot; sD = sB = null; X.act("tot", { on: !tot }); X.note(tot ? "Бүрэн рефлюкс: тэжээл, дистиллят зогсов (D = 0)" : `Тэжээл ${X.p.F} л/ц, R = ${X.p.R} — дистиллят авч эхэлнэ`); if (!tot) X.step(3); upd(); }
      else if (k === "sD") sample("D"); else if (k === "sB") sample("B");
      else if (k === "rec") record();
      else if (k === "st") { const a = anal(); if (!a) return X.note("Эхлээд баганыг тогтворжуулна уу", true); showSt = true; if (X.p.view !== "mt") { X.setParam("view", "mt"); chartView(); } plotMain(); X.step(tot ? 2 : 4); report(); X.note(`Шатлал: N_онол = ${Number.isFinite(a.st.n) ? a.st.n.toFixed(1) : "∞ (хавчлага)"} · N_min (Фенске) = ${Number.isFinite(a.Nmin) ? a.Nmin.toFixed(1) : "∞"}`); }
      else if (k === "boil") { const v = Math.min(3, +X.p.Qr + 0.25); X.setParam("Qr", +v.toFixed(2)); I.onParam("Qr", v); X.note(`Q_r = ${v.toFixed(2)} кВт — уурын хурд ${(100 * M.ff).toFixed(0)} % үерлэлтээс`); }
    },
    tick(dt, t) {
      const m = M || model();
      if (run) {
        if (heat < 1) { heat = Math.min(1, heat + dt * m.Qr / 1.5 / 6); if (heat >= 1) { X.step(0); X.note("Куб буцалж, багана бүрэн рефлюксээр ажиллаж байна — тогтворжилтыг хүлээнэ үү"); } }
        else { relax(dt); if (!tot && cur.D > 0) { Dvol += lph(cur.D, cur.xD) / 3600 * dt * 60; if (Dvol > 0.5) Dvol = 0; recv.setLevel(Dvol / 0.5 * 0.95); } }
        if (g4(dt)) { plotMain(); drawBoard(); }
      }
      const on = run && heat >= 1, ff = m.ff;
      heatM.emissiveIntensity = run ? 0.25 + 0.6 * m.Qr / 3 : 0; phM.emissiveIntensity = run && !tot && m.TF > 30 ? 0.3 + 0.8 * (m.TF - 30) / 65 : 0;
      potB.set(run ? (heat < 1 ? heat * 0.4 : clamp(m.Qr / 2.2, 0.3, 1)) : 0); colB.set(on && m.sol ? clamp(0.25 + ff * 0.6, 0.15, 1) : 0);
      const c = cur || blank(), S = m.S, N = m.N;
      for (let i = 0; i < N; i++) { const tr = trays[i], j = N - i, fl = ff > 1 ? 1 : 0, hgt = on ? (0.03 + 0.09 * clamp(ff, 0.1, 1.1)) * (1 + 0.12 * Math.sin(t * 9 + i * 1.7)) + fl * 0.25 : 0.012; tr.fr.scale.y = hgt; }
      if (g4.last !== Math.floor(t * 3)) { g4.last = Math.floor(t * 3); for (let i = 0; i < N; i++) frothM[i].color.copy(X.col(mix(S.cB, S.cA, c.x[N - i] ?? c.xB))); pot.setColor(mix(S.cB, S.cA, c.xB), 0.6); }
      // рефлюкс хуваагч: R/(R+1) хугацаанд баганад, 1/(R+1) хугацаанд дистиллят
      swT = (swT + dt) % 2.4; const take = on && !tot && swT > 2.4 * m.R / (m.R + 1); piv.rotation.z += ((take ? -0.5 : 0) - piv.rotation.z) * Math.min(1, dt * 12);
      lmpR.set(on && !take); lmpD.set(take);
      dpg.set(on ? m.dp * (1 + (ff > 0.95 ? 0.08 * Math.sin(t * 11) : 0)) : 0); fp.rotor.rotation.x += on && !tot ? dt * 30 : 0; coilM.opacity = on ? 0.8 : 0.5;
      setL(lblTop, on ? `Орой ${Tray(N).toFixed(1)} °C · x_D ${c.xD.toFixed(3)}` : "Орой"); setL(lblPot, run ? `Куб ${Tray(0).toFixed(1)} °C · ${m.Qr.toFixed(2)} кВт` : "Куб — хүйтэн"); setL(lblF, tot ? "Тэжээл хаалттай" : `Тэжээл · таваг ${m.nf} · q = ${m.q.toFixed(2)}`);
    },
    read() {
      const m = M || model(), c = cur || blank(), a = anal(), N = m.N, on = run && heat >= 1;
      const Ts = [Tray(N)].concat(Array.from({ length: N }, (_, i) => Tray(N - i))).concat([Tray(0)]).map((v) => v.toFixed(0)).join(" · ");
      return [["T: конд · тавгууд · куб", Ts, "°C"], ["Δp багана", on ? m.dp.toFixed(2) : "0.00", "кПа"], ["Сүүлийн дээж", sD || sB ? `${(sD || sB).r.toFixed(m.S.mD)} ${m.S.mU} → x ${(sD || sB).x.toFixed(3)}` : "—"], ["x_D / x_B", on ? `${c.xD.toFixed(3)} / ${c.xB.toFixed(3)}` : "—"],
        ["D / B", on && !tot ? `${lph(c.D, c.xD).toFixed(2)} / ${lph(c.B, c.xB).toFixed(2)}` : "0 / 0", "л/ц"], ["R бодит (дотоод)", tot ? "∞" : `${m.R.toFixed(1)} (${(m.R + LOSS * (m.R + 1)).toFixed(2)})`], ["q (тэжээл)", m.q.toFixed(2)],
        ["N_min (Фенске)", a && Number.isFinite(a.Nmin) ? a.Nmin.toFixed(1) : "—"], ["R_min", a && !tot ? (Number.isFinite(a.Rmin) ? a.Rmin.toFixed(2) : "∞") : "—"], ["N онол / Гиллиланд", a ? `${Number.isFinite(a.st.n) ? a.st.n.toFixed(1) : "∞"} / ${Number.isFinite(a.Ngil) ? a.Ngil.toFixed(1) : "—"}` : "—"],
        ["E_o / E_MV", a && Number.isFinite(a.Eo) ? `${(100 * a.Eo).toFixed(0)} % / ${m.E.toFixed(2)}` : `— / ${m.E.toFixed(2)}`], ["Q_r / Q_c", `${run ? m.Qr.toFixed(2) : "0"} / ${on ? m.Qc.toFixed(2) : "0"}`, "кВт"], ["Үерлэлт", on ? (100 * m.ff).toFixed(0) + (m.ff > 0.95 ? " ⚠ үерлэлт" : m.ff < 0.3 ? " ⚠ гоожилт" : "") : "—", "%"]];
    },
    busy: () => run && heat >= 1,
    snap: () => ({ run, heat, tot, cur, sD, sB, showSt, Dvol }),
    load(s) { if (!s) return; run = !!s.run; heat = s.heat || 0; tot = s.tot !== false; cur = s.cur || blank(); sD = s.sD || null; sB = s.sB || null; showSt = !!s.showSt; Dvol = s.Dvol || 0; upd(); chartView(); report(); },
  };
  return I;
};

/* ======================= absorb — Насадкат абсорбер (CO₂), :amine — аминаар цэвэршүүлэх ======================= */
const PACK = {
  rr: { n: "Рашигийн цагираг 10 мм (F_p 3200 м⁻¹)", Fp: 3200, uf0: 0.95, cd: 1100, a: 1.0, c: "#d6b38a", s: 0.1 },
  pall: { n: "Палл цагираг 16 мм (F_p 310 м⁻¹)", Fp: 310, uf0: 2.15, cd: 260, a: 1.12, c: "#60a5fa", s: 0.16 },
  str: { n: "Бүтэцтэй дүүргэлт (F_p ≈ 70 м⁻¹)", Fp: 70, uf0: 3.1, cd: 120, a: 1.45, c: "#cbd5e1", s: 0 },
};
const ABS = { w: { n: "Ус", C: 0 }, n05: { n: "0.5 M NaOH", C: 0.5 }, n1: { n: "1 M NaOH", C: 1.0 } };
const AB_A = Math.PI * 0.0375 * 0.0375, AB_Z = 1.4;
// насадкат баганын загвар: гидравлик (Δp, үерлэлт) + масс дамжуулалт (K_ya, HTU–NTU)
function absModel(o) {
  const pk = PACK[o.pk] || PACK.rr, ab = ABS[o.ab] || ABS.w, Tk = o.T + 273.15, Pa = o.P / 101.325;
  const rG = o.P * 28.96 / (RG * Tk), u = o.G / 3600 / AB_A, Lm = o.liq ? o.L / 3600 / AB_A : 0;
  const uf = pk.uf0 / (1 + 0.075 * Lm) * Math.sqrt(1.205 / rG), ff = o.gas ? u / uf : 0;
  const dry = pk.cd * u ** 1.85 * rG / 1.205, hold = ff <= 0.65 ? 1 : ff <= 1 ? 1 + 3.5 * ((ff - 0.65) / 0.35) ** 2 : 4.5 * (1 + 6 * (ff - 1));
  const dpZ = o.gas ? dry * (Lm > 0 ? (1 + 0.05 * Lm) * hold : 1) : 0;
  const H = 1650 * Math.exp(2400 * (1 / 298.15 - 1 / Tk)), m = H / Pa;
  const Gm = o.G * o.P / (RG * Tk), Gs = Gm * (1 - o.y1), Lmol = o.L / 18.02, Gf = Gm / 3600 / AB_A;
  const out = { pk, ab, u, uf, ff, dpZ, dry, H, m, Gm, Gs, Lmol, Lm, rG, y1: o.y1, y2: o.y1, Y1: o.y1 / (1 - o.y1), Y2: o.y1 / (1 - o.y1), abs: 0, E: 1, NOG: 0, HOG: Infinity, Kya: 0, A: 0, X1: 0, cL: 0, OH: ab.C, nAbs: 0, hL: 0 };
  if (!o.gas || !o.liq || Lm <= 0) return out;
  const fl = ff > 1 ? Math.max(0.35, 1 - 1.2 * (ff - 1)) : 1; // үерлэхэд контакт муудна
  const kya = 0.087 * (Gf / 0.0131) ** 0.7 * (Lm / 7.54) ** 0.3 * pk.a * fl, kxa = 1.2 * (Lm / 7.54) ** 0.7 * pk.a * fl, Y1 = out.Y1;
  let Y2 = Y1, E = 1, nAbs = 0, OH = ab.C, Kya = 0, HOG = 0, NOG = 0, A = Lmol / (m * Gm);
  if (ab.C > 0) {
    for (let it = 0; it < 8; it++) {
      const Ha = 33 * Math.sqrt(Math.max(1e-4, OH) / 0.5) * Math.exp(-55000 / (2 * RG) * (1 / Tk - 1 / 293.15)) * (7.54 / Lm) ** 0.7;
      const ci = Math.max(1e-6, (o.y1 * 0.5) * Pa / H * 55.5), Einf = 1 + Math.max(1e-4, OH) / (2 * ci) * 1.7;
      E = Math.min(Math.sqrt(1 + Ha * Ha), Einf); Kya = 1 / (1 / kya + m / (E * kxa)); HOG = Gf / Kya; NOG = AB_Z / HOG;
      Y2 = Y1 * Math.exp(-NOG); nAbs = Gs * (Y1 - Y2);
      const nMax = 0.5 * ab.C * o.L / 1000 * 0.985; if (nAbs > nMax) { nAbs = nMax + (nAbs - nMax) * 0.04; Y2 = Y1 - nAbs / Gs; }
      OH = Math.max(0, ab.C - nAbs / (o.L / 1000)); // дундаж [OH⁻] = C − 2n/L ÷ 2
    }
  } else {
    Kya = 1 / (1 / kya + m / kxa); HOG = Gf / Kya; NOG = AB_Z / HOG; const s = 1 - 1 / A;
    const r = Math.abs(s) < 1e-6 ? 1 + NOG : (Math.exp(NOG * s) - 1 / A) / s; Y2 = Y1 / Math.max(1, r); nAbs = Gs * (Y1 - Y2);
  }
  Object.assign(out, { Y2, y2: Y2 / (1 + Y2), abs: 100 * (Y1 - Y2) / Y1, E, NOG, HOG, Kya, KGa: Kya / o.P, A, X1: nAbs / Lmol, cL: nAbs / (o.L / 1000), OH: ab.C > 0 ? Math.max(0, ab.C - 2 * nAbs / (o.L / 1000)) : 0, nAbs, kya, kxa });
  out.hL = 0.03 * (Lm / 7.54) ** 0.6 * (1 + 2.5 * Math.max(0, ff - 0.65));
  return out;
}

MODES.absorb = (X, sub) => sub === "amine" ? absorbAmine(X) : absorbCO2(X);

function absorbCO2(X) {
  const RN = rng(hashS("absorb")), nz = (sd) => gss(RN) * sd, g4 = gate(5);
  let gas = false, liq = false, mdl = null, ramp = null, anaY = null, titr = null, man = [], flood = 0, dpShow = 0;
  const inp = () => ({ G: +X.p.G, L: +X.p.L, y1: +X.p.y1 / 100, ab: X.p.ab, pk: X.p.pk, T: +X.p.T, P: +X.p.P, gas, liq });
  const calc = () => (mdl = absModel(inp()));

  /* ---- 3D ---- */
  const CX = 0, CZ = -0.6, R = 0.4, YB = 1.6, ZH = AB_Z * 10, YT = YB + ZH;
  const fr = new T.Group(); X.add(fr);
  [[-0.75, -0.6], [0.75, -0.6]].forEach(([dx, dz]) => { const r2 = rod(X, 0.05, "#64748b", { m: 0.6 }); seg(r2, CX + dx, 0, CZ + dz, CX + dx, YT + 1.6, CZ + dz); fr.add(r2); });
  [1.2, 6, 10.5, YT + 0.8].forEach((y) => { const b = rod(X, 0.035, "#64748b", { m: 0.6 }); seg(b, CX - 0.75, y, CZ - 0.6, CX + 0.75, y, CZ - 0.6); fr.add(b); });
  const base = X.cyl(R, R, YB, X.glass(), { open: true }); base.renderOrder = 2; X.add(base, CX, 0.1, CZ);
  const sump = X.cyl(R * 0.95, R * 0.95, 0.5, own(X, "#bfdbfe", { op: 0.5 })); X.add(sump, CX, 0.12, CZ);
  const colG = X.cyl(R, R, ZH, X.glass(), { open: true, seg: 32 }); colG.renderOrder = 2; X.add(colG, CX, YB, CZ); X.tag(colG, "Шилэн насадкат багана Ø75 мм, дүүргэлтийн өндөр Z = 1.4 м");
  const topS = X.cyl(R, R, 1.2, X.glass(), { open: true }); topS.renderOrder = 2; X.add(topS, CX, YT, CZ);
  [0.1, YB, YT, YT + 1.2].forEach((y) => { const f = X.cyl(R + 0.08, R + 0.08, 0.1, "#94a3b8", { m: 0.7 }); X.add(f, CX, y - 0.05, CZ); });
  let packG = null;
  function buildPack() {
    kill(packG); packG = new T.Group(); X.add(packG, CX, 0, CZ); const pk = PACK[X.p.pk] || PACK.rr, rr2 = rng(7);
    if (pk.s) { const n = pk.s < 0.12 ? 2600 : 1300, geo = new T.CylinderGeometry(pk.s * 0.5, pk.s * 0.5, pk.s, 8, 1, true), im = new T.InstancedMesh(geo, X.mat(pk.c, { r: 0.7, side: 2 }), n);
      for (let i = 0; i < n; i++) { const a = rr2() * TAU, rad = Math.sqrt(rr2()) * (R - pk.s * 0.6); _p3.set(Math.cos(a) * rad, YB + 0.05 + rr2() * (ZH - 0.1), Math.sin(a) * rad); _q.setFromEuler(new T.Euler(rr2() * 3, rr2() * 3, rr2() * 3)); _s3.set(1, 1, 1); _m4.compose(_p3, _q, _s3); im.setMatrixAt(i, _m4); }
      packG.add(im); }
    else { const [cv, c] = canvas(128, 128); c.fillStyle = "#cbd5e1"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "#64748b"; c.lineWidth = 3; for (let i = -128; i < 256; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.stroke(); c.beginPath(); c.moveTo(i + 128, 0); c.lineTo(i, 128); c.stroke(); }
      const tx = ctex(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(3, 2); const mm = new T.MeshStandardMaterial({ map: tx, metalness: 0.6, roughness: 0.35 });
      for (let y = YB + 0.05; y < YT - 0.1; y += 2.0) { const el = new T.Mesh(new T.CylinderGeometry(R - 0.03, R - 0.03, 1.9, 24), mm); el.position.y = y + 0.95; el.rotation.y = (y * 1.3) % 3; packG.add(el); } }
    X.tag(packG, pk.n);
  }
  // шингэний хальс (урсах бүтэц), хуримтлал ба үерлэлтийн давхарга
  const [fcv, fc] = canvas(64, 256); fc.clearRect(0, 0, 64, 256); for (let i = 0; i < 40; i++) { fc.fillStyle = `rgba(147,197,253,${0.3 + Math.random() * 0.5})`; fc.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 3, 20 + Math.random() * 60); }
  const ftx = ctex(fcv); ftx.wrapS = ftx.wrapT = T.RepeatWrapping; ftx.repeat.set(6, 8);
  const filmM = new T.MeshBasicMaterial({ map: ftx, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  const film = new T.Mesh(new T.CylinderGeometry(R - 0.02, R - 0.02, ZH, 28, 1, true), filmM); film.position.set(CX, YB + ZH / 2, CZ); film.renderOrder = 3; X.g.add(film);
  const poolM = own(X, "#93c5fd", { op: 0.55, r: 0.1 }), pool = new T.Mesh(new T.CylinderGeometry(R - 0.02, R - 0.02, 1, 24), poolM); pool.geometry.translate(0, 0.5, 0); pool.position.set(CX, YT - 0.05, CZ); pool.scale.y = 0.001; X.g.add(pool);
  const foam = X.bubbles({ parent: X.g, x: CX, z: CZ, r: R - 0.08, y0: YT - 0.6, y1: YT + 0.9, size: 0.04, n: 60, speed: 0.8 });
  const dist = X.cyl(R - 0.04, R - 0.04, 0.08, "#475569", { m: 0.6 }); X.add(dist, CX, YT + 0.35, CZ); X.tag(dist, "Шингэн тараагч (distributor)");
  const drips = X.bubbles({ parent: X.g, x: CX, z: CZ, r: R - 0.08, y0: YT + 0.05, y1: YT + 0.3, size: 0.025, n: 30, speed: -0.6, color: "#93c5fd" });
  // хий: үлээгч, CO₂ баллон, ротаметрүүд
  const blw = new T.Group(); X.add(blw, -3.4, 0, 0.6); blw.add(X.rbox(1.0, 0.9, 0.8, 0.06, "#2563eb", { r: 0.5 })); const fan = new T.Group(); fan.position.set(0, 0.45, 0.42); blw.add(fan);
  for (let i = 0; i < 5; i++) { const b = X.box(0.08, 0.36, 0.02, "#e5e7eb"); b.geometry.translate(0, 0, 0); b.rotation.z = i / 5 * TAU; fan.add(b); } X.tag(blw, "Агаарын компрессор (үлээгч)");
  const co2 = gasCyl(X, { h: 3.4, r: 0.32, c: "#334155", label: "CO₂" }); X.add(co2.g, -4.7, 0, -0.8); X.tag(co2.g, "CO₂ баллон (тохируулагчтай, гинжээр бэхэлсэн)");
  const panel = X.box(1.7, 2.2, 0.1, "#e5e7eb", { r: 0.6 }); X.add(panel, -2.2, 0.4, -1.3);
  const rmA = rotameter(X, { h: 1.3 }), rmC = rotameter(X, { h: 1.3, fc: "#16a34a" }), rmL = rotameter(X, { h: 1.3, fc: "#2563eb" });
  [[rmA, -2.75, "Агаарын ротаметр (G)"], [rmC, -2.2, "CO₂-ийн ротаметр"], [rmL, -1.65, "Шингэний ротаметр (L)"]].forEach(([r2, x, n]) => { X.add(r2.g, x, 0.75, -1.2); X.tag(r2.g, n); });
  pipeRun(X, [[-3.4, 0.9, 0.6], [-3.4, 1.2, -0.6], [-2.75, 0.75, -1.15]], 0.04, "#94a3b8");
  pipeRun(X, [[-4.5, 3.6, -0.8], [-3.6, 3.6, -1.1], [-2.2, 2.2, -1.15]], 0.025, "#94a3b8");
  pipeRun(X, [[-2.75, 2.2, -1.15], [-2.75, 2.45, -1.0], [-1.0, 2.45, -0.8], [-1.0, 0.8, CZ], [CX - R, 0.8, CZ]], 0.045, "#94a3b8", { flanges: [3] });
  // шингэн: сав, насос, буцах шугам
  const tank = X.vessel("beaker", { r: 0.8, h: 1.3, color: "#bfdbfe", level: 0.7, op: 0.5 }); X.add(tank.g, 2.4, 0, 0.9); X.tag(tank.g, "Шингээгчийн сав");
  const lp = pump(X, { s: 0.6 }); X.add(lp.g, 1.2, 0, 1.4, Math.PI); X.tag(lp.g, "Шингэний насос");
  pipeRun(X, [[2.0, 0.3, 0.9], [1.6, 0.16, 1.4]], 0.035, "#94a3b8");
  pipeRun(X, [[0.85, 0.32, 1.4], [-1.65, 0.32, 1.4], [-1.65, 0.75, -1.15]], 0.035, "#94a3b8");
  pipeRun(X, [[-1.65, 2.2, -1.15], [-1.5, YT + 0.8, -1.15], [CX, YT + 0.8, CZ], [CX, YT + 0.45, CZ]], 0.035, "#94a3b8");
  pipeRun(X, [[CX + 0.2, 0.12, CZ], [CX + 0.2, 0.05, 0.4], [2.4, 0.05, 0.4], [2.4, 1.3, 0.9]], 0.03, "#94a3b8");
  pipeRun(X, [[CX, YT + 1.2, CZ], [CX, YT + 1.6, CZ], [1.2, YT + 1.6, CZ], [3.7, 1.1, -0.6]], 0.03, "#cbd5e1");
  // U-манометр
  const MX = 1.6, MY = 5.0, manM = own(X, "#2563eb", { r: 0.2, op: 0.85 }), legs = [-0.12, 0.12].map((dx) => { const tb = X.cyl(0.05, 0.05, 5.0, X.glass(), { open: true, seg: 12 }); tb.renderOrder = 2; X.add(tb, MX + dx, MY, -0.1); const w = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1, 10), manM); w.geometry.translate(0, 0.5, 0); w.position.set(MX + dx, MY, -0.1); X.g.add(w); return w; });
  const ub = new T.Mesh(new T.TorusGeometry(0.12, 0.05, 8, 16, Math.PI), X.glass()); ub.rotation.z = Math.PI; ub.position.set(MX, MY, -0.1); X.g.add(ub);
  const scl = X.box(0.12, 5.0, 0.03, "#fef3c7"); X.add(scl, MX, MY, -0.2); X.tag(scl, "U-хэлбэрийн манометр (өнгөт ус): Δp = ρ·g·Δh");
  pipeRun(X, [[CX + R, YB + 0.1, CZ], [MX - 0.12, YB + 0.1, -0.1], [MX - 0.12, MY - 0.05, -0.1]], 0.015, "#334155");
  pipeRun(X, [[CX + R, YT - 0.1, CZ], [MX + 0.12, YT - 0.1, -0.1], [MX + 0.12, MY + 5.0, -0.1]], 0.015, "#334155");
  // IR анализатор, титрлэлт
  const ir = X.device({ w: 1.8, h: 0.9, d: 1.1, color: "#f1f5f9", screen: { w: 1.4, h: 0.42, y: 0.56, bg: "#03140c", fg: "#7dffb2", px: 420 }, label: "IR CO₂" }); X.add(ir.g, 3.9, 0, -0.6); X.tag(ir.g, "CO₂-ийн IR анализатор (оролт/гаралт, ±0.1 % абс.)");
  const st = X.stand(5.5); X.add(st.g, 5.8, 0, 0.9); const bur = X.vessel("burette", { h: 4.0, color: "#fecaca", level: 0.9, op: 0.5 }); st.clamp(4.9, 1.1).add(bur.g); bur.g.position.y = -3.6;
  const fl = X.vessel("flask", { r: 0.45, h: 1.0, color: "#fbcfe8", level: 0.3 }); X.add(fl.g, 5.85, 0.22, 0.35); X.tag(st.g, "Титрлэлт: HCl 0.1 М, фенолфталеин / метилоранж");
  const lblTop = X.label("", [CX, YT + 2.0, CZ]), lblBot = X.label("", [CX - 1.3, 1.2, CZ + 0.5]), lblMan = X.label("", [MX, MY + 5.4, -0.1]);

  /* ---- график ---- */
  function chartView() {
    if (X.p.view === "xy") X.chartCfg({ x: "X·10⁴ — шингэн дэх CO₂ (моль/моль H₂O)", y: "Y — хий дэх CO₂ (моль/моль агаар)", type: "line", logy: false, xr: null, yr: null, series: [{ n: "Тэнцвэр Y*", c: "#2563eb" }, { n: "Ажлын шугам", c: "#e11d48" }, { n: "(L/G)_min", c: "#94a3b8" }], lines: [] });
    else X.chartCfg({ x: "lg G (G — м³/ц)", y: "Δp/Z, Па/м", type: "both", logy: true, xr: [0, 1.1], yr: [10, 10000], series: [{ n: "Хуурай (загвар)", c: "#94a3b8" }, { n: `L = ${X.p.L} л/ц (загвар)`, c: "#60a5fa" }, { n: "Манометр (хэмжсэн)", c: "#e11d48" }], lines: [{ y: 2000, n: "≈ үерлэлт 2 кПа/м", c: "#dc2626" }] });
    X.plotClear(); plotMain();
  }
  function plotMain() {
    const m = mdl || calc();
    if (X.p.view === "xy") {
      if (!m.nAbs) { X.plotSet(0, []); X.plotSet(1, []); X.plotSet(2, []); return; }
      const X1 = m.X1 * 1e4, eq = []; for (let i = 0; i <= 10; i++) { const xx = X1 * 1.2 * i / 10, x = xx / 1e4, ys = m.ab.C > 0 ? 0 : Math.min(0.9, m.m * x / (1 + x)); eq.push([+xx.toFixed(4), +(ys / (1 - ys)).toFixed(5)]); }
      X.plotSet(0, eq); X.plotSet(1, [[0, +m.Y2.toFixed(5)], [+X1.toFixed(4), +m.Y1.toFixed(5)]]);
      X.plotSet(2, m.ab.C > 0 ? [] : [[0, +m.Y2.toFixed(5)], [+(m.y1 / m.m * 1e4).toFixed(4), +m.Y1.toFixed(5)]]); return;
    }
    const base = inp(), dry = [], wet = [];
    for (let G = 1; G <= 12.01; G += 1) { const a = absModel({ ...base, G, gas: true, liq: false }), b = absModel({ ...base, G, gas: true, liq: true }); dry.push([+Math.log10(G).toFixed(3), +a.dpZ.toFixed(1)]); wet.push([+Math.log10(G).toFixed(3), +b.dpZ.toFixed(1)]); }
    X.plotSet(0, dry); X.plotSet(1, wet); X.plotSet(2, man.slice().sort((a, b) => a[0] - b[0]));
  }
  function drawIR() { const m = mdl; setS(ir.scr, gas ? [`ОР ${(anaY ? anaY.y1 : m.y1 * 100).toFixed(1)} % CO₂`, `ГАР ${anaY ? anaY.y2.toFixed(2) + " %" : "—"}`] : ["IR CO₂", "хий алга"]); }
  function readMan() {
    if (!gas) return X.note("Эхлээд хий өгнө үү", true); const m = mdl, dp = m.dpZ * (1 + nz(0.02)) * (m.ff > 1 ? 1 + 0.15 * Math.sin(performance.now() / 300) : 1);
    man.push([+Math.log10(+X.p.G).toFixed(3), +Math.max(1, dp).toFixed(1)]); if (man.length > 60) man.shift(); dpShow = dp;
    if (X.p.view !== "dp") { X.setParam("view", "dp"); chartView(); } else plotMain();
    X.step(liq ? 1 : 0); return dp;
  }
  function report() {
    const m = mdl; if (!m || !m.nAbs) return;
    X.result(`${m.ab.n}, ${m.pk.n}: шингээлт <b>${m.abs.toFixed(1)} %</b> (y₁ = ${(m.y1 * 100).toFixed(1)} → y₂ = ${(m.y2 * 100).toFixed(2)} %), N<sub>OG</sub> = <b>${m.NOG.toFixed(2)}</b>, H<sub>OG</sub> = <b>${m.HOG.toFixed(2)} м</b>, K<sub>G</sub>a = ${(m.KGa * 1000).toFixed(3)} моль/(м³·с·кПа)` +
      (m.ab.C > 0 ? `, өсгөлтийн хүчин зүйл E ≈ ${m.E.toFixed(0)} — урвал шингэний хальсны эсэргүүцлийг арилгана.` : `. A = L/(mG) = ${m.A.toFixed(3)} ≪ 1: CO₂ усанд муу уусдаг (H = ${m.H.toFixed(0)} атм) — шингээлтийг шингэний багтаамж, хальс хязгаарлана.`) +
      ` Үерлэлтийн ${(100 * m.ff).toFixed(0)} %${m.ff > 1 ? " ⚠️ ҮЕРЛЭЛТ — шингэн дээр хуримтлагдаж байна" : m.ff > 0.8 ? " (зөвлөмж 60–80 %-аас их)" : ""}.`);
  }

  const I = {
    title: "Масс солилцоо: насадкат баганад CO₂-ийг шингээх, HTU–NTU, үерлэлтийн цэг",
    goal: "Рашигийн цагирган дүүргэлттэй баганад агаар–CO₂ хольцоос CO₂-ийг ус / NaOH-ийн уусмалаар шингээж, <b>шингээлтийн зэрэг</b>, ажлын ба тэнцвэрийн шугам, <b>шилжүүлэх нэгжийн тоо N<sub>OG</sub>, өндөр H<sub>OG</sub></b>, масс дамжуулалтын эзлэхүүний коэффициент K<sub>G</sub>a-г тодорхойлох; хий, шингэний зарцуулалтаас хамаарах <b>даралтын уналтын муруйгаар</b> ачаалал ба үерлэлтийн цэгийг олох.",
    kit: ["Шилэн насадкат багана (Ø75 мм, дүүргэлт 1.4 м, Рашигийн цагираг 10 мм), шингэн тараагч", "Агаарын компрессор, CO₂ баллон, ротаметрүүд", "Шингэний насос, сав", "U-хэлбэрийн манометр", "CO₂-ийн IR анализатор (оролт/гаралт)", "Титрлэлтийн хэрэгсэл (HCl, фенолфталеин/метилоранж)"],
    theory: "<p><b>Моль харьцаа:</b> Y = y/(1 − y), X = x/(1 − x). <b>Баланс:</b> G<sub>s</sub>·(Y<sub>1</sub> − Y<sub>2</sub>) = L<sub>s</sub>·(X<sub>1</sub> − X<sub>2</sub>). <b>Тэнцвэр (Генри):</b> y* = m·x, m = H/P (CO₂–ус H ≈ 1650 атм, 25 °C; T өсөхөд H өснө). (L/G)<sub>min</sub> — баян төгсгөлийн хавчлагаар.</p>" +
      "<p><b>Шингээлтийн хүчин зүйл</b> A = L/(m·G). <b>N<sub>OG</sub></b> = ln[(1 − 1/A)·(y<sub>1</sub> − m·x<sub>2</sub>)/(y<sub>2</sub> − m·x<sub>2</sub>) + 1/A]/(1 − 1/A); NaOH илүүдэлтэй хурдан урвалд y* ≈ 0 → N<sub>OG</sub> = ln(y<sub>1</sub>/y<sub>2</sub>). Z = H<sub>OG</sub>·N<sub>OG</sub>; H<sub>OG</sub> = G/(K<sub>G</sub>·a·P); 1/K<sub>G</sub> = 1/k<sub>G</sub> + m′/(E·k<sub>L</sub>). Хатта: Ha = √(k<sub>2</sub>·C<sub>OH</sub>·D)/k<sub>L</sub>, E ≈ √(1 + Ha²) ≤ E<sub>∞</sub> — E·k<sub>L</sub>a нь L-ээс бараг хамаарахгүй.</p>" +
      "<p><b>Онда маягийн хамаарал:</b> k<sub>L</sub>a ∝ L<sup>0.7</sup>, k<sub>G</sub>a ∝ G<sup>0.7</sup>·L<sup>0.3</sup>. <b>Даралтын уналт:</b> хуурай Δp ∝ G<sup>1.8–2.0</sup>; норгосон дүүргэлтэд ачааллын цэг (налуу өөрчлөгдөнө) ба үерлэлт (Δp/Z ≈ 1.5–2.5 кПа/м; GPDC / Шервуд–Лева–Экерт, дүүргэлтийн хүчин зүйл F<sub>p</sub>). Ажлын горим — үерлэлтийн 60–80 %.</p>",
    safety: "CO₂ баллоныг бэхэлж тохируулагчаар ажиллуулах; NaOH идэмхий — нүдний шил, бээлий; үерлэх үед шингэн хийн шугам руу орохоос сэргийлэх; өрөөний агааржуулалт.",
    steps: ["Хуурай дүүргэлтээр хийн зарцуулалтыг өсгөж Δp-г бүртгэнэ", "Шингэний тогтмол зарцуулалтад давтаж ачаалал, үерлэлтийн цэгийг олно", "Хийн хольцын CO₂-ийн агууламжийг тохируулж ажлын горимд оруулна", "Оролт, гаралтын хийн найрлага, шингэний концентрацийг (титрлэлт) хэмжинэ", "Материалын балансыг шалгаж N_OG, H_OG, K_Ga-г тооцоолно", "L/G харьцаа, шингээгчийн төрлийг сольж харьцуулна"],
    params: [
      { k: "G", n: "Хийн зарцуулалт G", u: "м³/ц", min: 1, max: 12, step: 0.1, v: 5 },
      { k: "L", n: "Шингэний зарцуулалт L", u: "л/ц", min: 20, max: 300, step: 5, v: 120 },
      { k: "y1", n: "Оролтын CO₂ y₁", u: "%", min: 2, max: 20, step: 0.5, v: 10 },
      { k: "ab", n: "Шингээгч", opts: Object.keys(ABS).map((k) => [k, ABS[k].n]), v: "w" },
      { k: "pk", n: "Дүүргэлт", opts: Object.keys(PACK).map((k) => [k, PACK[k].n]), v: "rr" },
      { k: "T", n: "Температур", u: "°C", min: 10, max: 40, step: 1, v: 20 },
      { k: "P", n: "Даралт", u: "кПа", min: 101, max: 300, step: 1, v: 101 },
      { k: "view", n: "График", opts: [["dp", "lg Δp/Z – lg G (гидравлик)"], ["xy", "X–Y диаграмм"]], v: "dp" },
    ],
    actions: [{ k: "gas", n: "Хий өгөх", pri: true, icon: "play" }, { k: "liq", n: "Шингэн өгөх", icon: "drop" }, { k: "man", n: "Манометр унших", icon: "eye" }, { k: "ana", n: "Хийн шинжилгээ (IR)", icon: "search" },
      { k: "tit", n: "Шингэний дээж титрлэх", icon: "flask" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "ramp", n: "Хийг үерлэлт хүртэл өсгөх", icon: "zap" }],
    chart: { x: "lg G (G — м³/ц)", y: "Δp/Z, Па/м", type: "both", logy: true, xr: [0, 1.1], yr: [10, 10000], series: [{ n: "Хуурай (загвар)", c: "#94a3b8" }, { n: "Норгосон (загвар)", c: "#60a5fa" }, { n: "Манометр (хэмжсэн)", c: "#e11d48" }] },
    cols: ["G, м³/ц", "L, л/ц", "Δp, Па/м", "y1, %", "y2, %", "Шингээлт, %", "N_OG", "H_OG, м"],
    view: { pos: [7.5, 9.5, 21], target: [0.3, 7.2, -0.3] },
    reset() { gas = liq = false; ramp = anaY = titr = null; man = []; flood = 0; dpShow = 0; buildPack(); calc(); chartView(); drawIR(); X.result(null); X.act("gas", { on: false }); X.act("liq", { on: false }); },
    onParam(k, v) {
      if (k === "pk") { buildPack(); man = []; }
      if (k === "L" || k === "ab") { man = []; titr = null; } if (k === "y1") X.step(2); if (k === "L" || k === "ab") X.step(5);
      anaY = null; calc(); if (k === "view" || k === "L") chartView(); else plotMain(); drawIR(); void v;
    },
    onAction(k) {
      if (k === "gas") { gas = !gas; X.act("gas", { on: gas }); calc(); X.note(gas ? `Хий: ${X.p.G} м³/ц, CO₂ ${X.p.y1} %` : "Хий зогсов"); }
      else if (k === "liq") { liq = !liq; X.act("liq", { on: liq }); man = []; calc(); chartView(); X.note(liq ? `Шингэн: ${ABS[X.p.ab].n}, ${X.p.L} л/ц — дүүргэлт норгогдоно` : "Шингэн зогсов — хуурай дүүргэлт"); }
      else if (k === "man") { const dp = readMan(); if (dp != null) X.note(`Δh = ${(dp * AB_Z / GRAV).toFixed(0)} мм ус → Δp/Z = ${dp.toFixed(0)} Па/м (G = ${X.p.G} м³/ц)`); }
      else if (k === "ana") { if (!gas) return X.note("Хий урсахгүй байна", true); const m = mdl; anaY = { y1: m.y1 * 100 + nz(0.1), y2: Math.max(0, m.y2 * 100 + nz(0.1)) }; drawIR(); X.step(3); X.note(`IR: оролт ${anaY.y1.toFixed(1)} %, гаралт ${anaY.y2.toFixed(2)} % CO₂`); report(); }
      else if (k === "tit") {
        if (!gas || !liq) return X.note("Хий, шингэн хоёулаа урсаж байх ёстой", true); const m = mdl;
        if (m.ab.C > 0) { const oh = m.OH, co3 = m.cL, V1 = 2 * (oh + co3) / 0.1 + nz(0.05), V2 = 2 * co3 / 0.1 + nz(0.05); titr = { V1, V2, c: (V2 * 0.1) / 2 }; X.note(`2 мл дээж, HCl 0.1 М: фенолфталеин V₁ = ${V1.toFixed(2)} мл, метилоранж нэмэлт V₂ = ${V2.toFixed(2)} мл → [CO₃²⁻] = ${titr.c.toFixed(4)} М, [OH⁻] = ${((V1 - V2) * 0.1 / 2).toFixed(3)} М`); }
        else { const V = 25 * m.cL / 0.01 + nz(0.05); titr = { V1: V, V2: 0, c: V * 0.01 / 25 }; X.note(`25 мл дээж, NaOH 0.01 М (фенолфталеин): V = ${V.toFixed(2)} мл → [CO₂] = ${(titr.c * 1000).toFixed(2)} ммоль/л`); }
        bur.setLevel(0.9 - clamp(titr.V1 / 50, 0, 0.8)); fl.setColor(m.ab.C > 0 ? "#fdba74" : "#fbcfe8"); X.step(3); report();
      }
      else if (k === "rec") { if (!gas || !liq) return X.note("Ажлын горимд (хий + шингэн) бүртгэнэ", true); const m = mdl, y2 = anaY ? anaY.y2 : m.y2 * 100;
        X.row([+X.p.G, +X.p.L, +m.dpZ.toFixed(0), +(m.y1 * 100).toFixed(1), +y2.toFixed(2), +m.abs.toFixed(1), +m.NOG.toFixed(2), +m.HOG.toFixed(2)]); X.step(4); report(); }
      else if (k === "ramp") { if (!gas) { gas = true; X.act("gas", { on: true }); } ramp = { t: 0 }; X.note("Хийн зарцуулалтыг алхмаар өсгөж, алхам бүрд манометр уншина…"); }
    },
    tick(dt, t) {
      if (ramp) { ramp.t += dt; if (ramp.t > 0.55) { ramp.t = 0; readMan(); const m = mdl; if (m.ff > 1.12 || +X.p.G >= 12) { ramp = null; X.note(m.ff > 1 ? `Үерлэлт: G ≈ ${X.p.G} м³/ц, Δp/Z ≈ ${m.dpZ.toFixed(0)} Па/м — шингэн дээд хэсэгт хуримтлагдав` : "G = 12 м³/ц — энэ дүүргэлтэд үерлэлт хүрсэнгүй"); report(); }
        else { X.setParam("G", +Math.min(12, +X.p.G + 0.5).toFixed(1)); calc(); } } }
      const m = mdl || calc(), wet = liq ? clamp(+X.p.L / 150, 0.15, 1) : 0;
      ftx.offset.y += dt * (liq ? 0.6 + wet : 0); filmM.opacity = liq ? 0.25 + 0.4 * wet + (m.ff > 0.65 ? 0.2 : 0) : 0; filmM.color.setScalar(m.ab.C > 0 ? 0.95 : 1);
      flood += ((liq && gas && m.ff > 1 ? clamp((m.ff - 1) * 4 + 0.3, 0.3, 1.2) : 0) - flood) * Math.min(1, dt * 1.5); pool.scale.y = Math.max(0.001, flood); foam.set(flood > 0.05 ? 0.8 : 0); drips.set(liq ? 0.6 : 0);
      fan.rotation.z += gas ? dt * 25 : 0; lp.rotor.rotation.x += liq ? dt * 30 : 0;
      rmA.set(gas ? +X.p.G / 12 : 0); rmC.set(gas ? +X.p.G * +X.p.y1 / 100 / 1.5 : 0); rmL.set(liq ? +X.p.L / 300 : 0);
      const osc = m.ff > 1 ? 1 + 0.15 * Math.sin(t * 7) : 1, hmm = gas ? m.dpZ * AB_Z * osc / GRAV / 100 : 0; // дм ус
      legs[0].scale.y = Math.max(0.01, 2.5 + hmm / 2); legs[1].scale.y = Math.max(0.01, 2.5 - hmm / 2);
      if (g4(dt)) { drawIR(); setL(lblMan, gas ? `Δh ${(hmm * 100).toFixed(0)} мм` : "Δh 0"); setL(lblTop, gas ? `Гаралт: y₂ ≈ ${(m.y2 * 100).toFixed(2)} % · ${(100 * m.ff).toFixed(0)} % үерлэлт` : "Гаралт"); setL(lblBot, gas ? `Оролт: G ${X.p.G} м³/ц · y₁ ${X.p.y1} %` : "Хийн оролт"); }
    },
    read() {
      const m = mdl || calc();
      return [["G / L", `${X.p.G} / ${X.p.L}`, "м³/ц · л/ц"], ["Δp/Z", gas ? m.dpZ.toFixed(0) : "0", "Па/м"], ["y₁ / y₂", gas && liq ? `${(m.y1 * 100).toFixed(1)} / ${(m.y2 * 100).toFixed(2)}` : "—", "%"], ["Шингэн дэх CO₂", liq && gas ? (m.ab.C > 0 ? `CO₃²⁻ ${m.cL.toFixed(3)} М · OH⁻ ${m.OH.toFixed(3)} М` : `${(m.cL * 1000).toFixed(2)} ммоль/л`) : "—"],
        ["Шингээлт", m.nAbs ? m.abs.toFixed(1) : "—", "%"], ["A = L/(mG)", m.nAbs ? m.A.toFixed(3) : "—"], ["N_OG / H_OG", m.nAbs ? `${m.NOG.toFixed(2)} / ${m.HOG.toFixed(2)}` : "—", "— / м"], ["K_G·a", m.nAbs ? (m.KGa * 1000).toFixed(3) : "—", "моль/(м³·с·кПа)"],
        ["E (Хатта)", m.nAbs ? m.E.toFixed(1) : "—"], ["Үерлэлтээс", gas ? (100 * m.ff).toFixed(0) + (m.ff > 1 ? " ⚠" : "") : "—", "%"], ["Баланс (хий/шингэн)", titr && m.nAbs ? (100 * titr.c / Math.max(1e-9, m.cL)).toFixed(1) : "—", "%"]];
    },
    busy: () => gas || liq,
    snap: () => ({ gas, liq, man, anaY, titr }),
    load(s) { if (!s) return; gas = !!s.gas; liq = !!s.liq; man = s.man || []; anaY = s.anaY || null; titr = s.titr || null; calc(); chartView(); drawIR(); report(); },
  };
  return I;
}

/* ---- :amine — байгалийн хийг аминаар цэвэршүүлэх ---- */
const AMN = {
  mea: { n: "MEA 18 мас.%", w: 0.18, Mw: 61.08, rho: 1010, amax: 0.52, lim: [0.35, 0.45], dH: [1280, 1920], cEq: 100, sel: false, steam: 135, aref: 0.12, sCO2: 6.0 },
  dea: { n: "DEA 28 мас.%", w: 0.28, Mw: 105.14, rho: 1030, amax: 0.62, lim: [0.40, 0.50], dH: [1190, 1510], cEq: 200, sel: false, steam: 115, aref: 0.06, sCO2: 4.5 },
  mdea: { n: "MDEA 45 мас.%", w: 0.45, Mw: 119.16, rho: 1040, amax: 0.75, lim: [0.45, 0.55], dH: [1050, 1340], cEq: 1200, sel: true, steam: 95, aref: 0.02, sCO2: 0.9 },
};
function amModel(o) {
  const a = AMN[o.am] || AMN.mea, nG = o.Gg * 1000 / 22.414, nH = nG * o.yH / 100, nC = nG * o.yC / 100, Fam = o.Q * a.rho * a.w / a.Mw;
  const sReq = a.steam * (a.aref / o.al) ** 0.35, Qreq = o.Q * sReq * 2.1 / 3600, sAct = o.Qr * 3600 / (2.1 * o.Q);
  const al = o.Qr >= Qreq ? o.al : a.aref * (a.steam / sAct) ** (1 / 0.35), foam = o.Tl < o.Tg + 5;
  const pp = o.P * (o.yH + o.yC) / 100, aeq = a.amax * (1 - Math.exp(-pp / 0.05)), cap = Math.max(1e-6, Fam * (aeq - al));
  let sC = 1 - Math.exp(-a.sCO2 * Math.sqrt(o.Q / 150) * (a.sel ? Math.exp(0.03 * (o.Tl - 40)) : 1)); if (foam) sC *= 0.85;
  let aH = nH, aC = nC * sC; const req = aH + aC, d = req - cap, ex = d > 0 ? d + 0.002 * cap : 0.002 * cap * Math.exp(d / (0.02 * cap));
  if (ex > 0) { if (a.sel) { const fromC = Math.min(aC, ex); aC -= fromC; aH -= Math.min(aH, ex - fromC); } else { aH -= ex * aH / req; aC -= ex * aC / req; } }
  const ppmEq = a.cEq * al * al * Math.exp(0.045 * (o.Tl - 40)) * (5 / o.P) * Math.sqrt(o.yH / 0.5) * (foam ? 6 : 1);
  const nOut = nG - aH - aC, H2S = ppmEq + 1e6 * (nH - aH) / nOut, CO2 = 100 * (nC - aC) / nOut, ar = al + (aH + aC) / Fam;
  const QrxkW = (aH * 34 * a.dH[0] + aC * 44 * a.dH[1]) / 3600, Cl = o.Q * a.rho * 3.8 / 3600, Cg = nG * 45 / 3600, NT = 20, Tl = new Array(NT).fill(o.Tl);
  // тавгийн энергийн тэнцэл: шингээлт доод тавгуудад төвлөрнө → дулааны товгор
  const w = Array.from({ length: NT }, (_, i) => Math.exp(-0.32 * (NT - 1 - i))), sw = w.reduce((s, v) => s + v, 0);
  for (let it = 0; it < 300; it++) for (let i = 0; i < NT; i++) { const Tup = i === 0 ? o.Tl : Tl[i - 1], Tdn = i === NT - 1 ? o.Tg : Tl[i + 1]; Tl[i] = (Cl * Tup + Cg * Tdn + QrxkW * w[i] / sw) / (Cl + Cg); }
  const dp = 28 * (o.Gg / 50) ** 1.8 * (5 / o.P) ** 0.8 * (foam ? 3 : 1);
  return { a, nG, nH, nC, Fam, al, ar, aeq, H2S, CO2, aH, aC, sC, Qreq, sAct, foam, QrxkW, Tl, Tmax: Math.max(...Tl), dp, acid: (aH + aC) * 22.414, acidH: 100 * aH / Math.max(1e-9, aH + aC), duty: o.Qr * 3.6, ok: H2S <= 4 && CO2 <= 2, corr: ar > a.lim[1] };
}
function absorbAmine(X) {
  const RN = rng(hashS("amine")), nz = (sd) => gss(RN) * sd, g4 = gate(4);
  let run = false, M = null, samp = null, lab = null, scanned = false, tq = 0;
  const inp = () => ({ am: X.p.am, Q: +X.p.Q, al: +X.p.al, P: +X.p.P, Gg: +X.p.Gg, yH: +X.p.yH, yC: +X.p.yC, Qr: +X.p.Qr, Tg: +X.p.Tg, Tl: +X.p.Tl });
  const calc = () => (M = amModel(inp()));
  /* ---- 3D ---- */
  const AX = -3.2, RX = 3.0, steel = "#9ca3af";
  const con = tower(X, { r: 0.55, h: 8.2, c: steel, skirt: 0.8, platforms: [3.0, 6.0], ladder: true, rings: [1, 2, 3, 4, 5, 6, 7] }); X.add(con.g, AX, 0, -0.6); X.tag(con.shell, "Абсорбер (контактор) — 20 таваг, 3–7 МПа");
  const ringG = new T.TorusGeometry(0.565, 0.03, 6, 32), heatM = [];
  for (let i = 0; i < 20; i++) { const mm = own(X, "#60a5fa", { e: "#60a5fa", ei: 0.0, r: 0.5 }); heatM.push(mm); const rg = new T.Mesh(ringG, mm); rg.rotation.x = Math.PI / 2; rg.position.set(AX, con.sk + 8.0 - i * 0.39, -0.6); X.g.add(rg); }
  const reg = tower(X, { r: 0.45, h: 7.0, c: "#a8b0ba", skirt: 1.2, platforms: [4.0], ladder: true, rings: [1.5, 3, 4.5, 6] }); X.add(reg.g, RX, 0, -0.8); X.tag(reg.shell, "Регенератор (стриппер) — ребойлерийн уураар амин сэргээнэ");
  const reb = hdrum(X, { r: 0.4, len: 1.8, c: "#94a3b8" }); X.add(reb.g, RX + 1.7, 0, -0.2); X.tag(reb.g, "Ребойлер (kettle) — Q_реб, уур 100–150 кг/м³ уусмал");
  const rebM = own(X, "#7f1d1d", { e: "#ff5a1f", ei: 0 }), rebGlow = X.box(1.2, 0.08, 0.5, rebM); X.add(rebGlow, RX + 1.7, 0.2, 0.25);
  const lrx = hdrum(X, { r: 0.3, len: 1.8, c: "#cbd5e1", y: 0.9 }); X.add(lrx.g, 0, 0, 0.9); X.tag(lrx.g, "Ядуу/баян аминын дулаан солилцуур");
  const fd = hdrum(X, { r: 0.32, len: 1.4, c: "#cbd5e1" }); X.add(fd.g, -0.6, 0, -1.6); X.tag(fd.g, "Флэш сав — уусмалаас нүүрсустөрөгч ялгана");
  const acc = hdrum(X, { r: 0.28, len: 1.2, c: "#cbd5e1", y: 0.3 }); X.add(acc.g, RX + 1.4, 6.6, -0.8); const accPl = X.box(1.4, 0.06, 0.8, "#475569"); X.add(accPl, RX + 1.4, 6.55, -0.8); X.tag(acc.g, "Рефлюксийн сав → хүчил хий Клаусын үйлдвэр (SRU) рүү");
  const lpm = pump(X, { s: 0.8, c: "#16a34a" }); X.add(lpm.g, 1.6, 0, 1.6); X.tag(lpm.g, "Ядуу аминын эргэлтийн насос");
  const sight = X.cyl(0.06, 0.06, 1.0, X.glass(), { seg: 10 }); sight.renderOrder = 2; X.add(sight, AX + 0.62, 1.0, -0.3); const sLiq = X.cyl(0.045, 0.045, 1, own(X, "#fde68a", { op: 0.85 })); X.add(sLiq, AX + 0.62, 1.0, -0.3); X.tag(sight, "Түвшний шил — хөөсжилтийн шинж (Δp хэлбэлзэл)");
  const pm = "#94a3b8";
  pipeRun(X, [[AX - 2.5, 1.2, -0.6], [AX - 0.55, 1.2, -0.6]], 0.09, "#ca8a04"); X.label("Исгэлэн хий", [AX - 2.3, 1.7, -0.6]);
  pipeRun(X, [[AX, con.topY, -0.6], [AX, con.topY + 0.5, -0.6], [AX - 2.0, con.topY + 0.5, -0.6]], 0.08, "#16a34a"); X.label("Цэвэр хий", [AX - 1.8, con.topY + 1.0, -0.6]);
  pipeRun(X, [[AX + 0.2, 0.9, -0.1], [-0.6, 0.6, -1.0], [-0.6, 0.5, -1.6]], 0.05, "#b45309");
  pipeRun(X, [[0.1, 0.5, -1.6], [0.9, 0.9, 0.9]], 0.05, "#b45309");
  pipeRun(X, [[0.9, 1.0, 0.6], [RX - 0.6, 1.0, 0.3], [RX - 0.6, 6.4, -0.8], [RX - 0.45, 6.4, -0.8]], 0.05, "#b45309");
  pipeRun(X, [[RX, 0.6, -0.4], [RX + 1.0, 0.6, -0.2]], 0.07, pm);
  pipeRun(X, [[RX + 0.9, 0.4, 0.2], [2.6, 0.4, 1.6], [2.2, 0.4, 1.6]], 0.05, "#16a34a");
  pipeRun(X, [[1.0, 0.6, 1.6], [-0.9, 0.9, 0.9]], 0.05, "#16a34a");
  pipeRun(X, [[-0.9, 0.9, 0.9], [-1.5, 0.9, 0.9], [-1.5, con.sk + 7.8, -0.6], [AX + 0.55, con.sk + 7.8, -0.6]], 0.05, "#16a34a");
  pipeRun(X, [[RX, reg.topY, -0.8], [RX, reg.topY + 0.4, -0.8], [RX + 1.4, reg.topY + 0.4, -0.8], [RX + 1.4, 7.2, -0.8]], 0.06, pm);
  pipeRun(X, [[RX + 2.0, 6.9, -0.8], [RX + 2.8, 6.9, -0.8], [RX + 2.8, 9.2, -0.8]], 0.04, "#dc2626"); X.label("Хүчил хий → SRU", [RX + 2.8, 9.6, -0.8]);
  const mon = X.monitor({ w: 3.6, h: 2.2 }); X.add(mon.g, 0.6, 0, -2.6); X.tag(mon.g, "DCS: цэвэр хий H₂S/CO₂, ачаалал, ребойлер");
  const lblC = X.label("", [AX, con.topY + 1.6, -0.6]), lblR = X.label("", [RX, reg.topY + 1.1, -0.8]);
  function chartView() {
    if (X.p.view === "tp") X.chartCfg({ x: "Тавгийн дугаар (1 — орой, 20 — ёроол)", y: "T шингэн, °C", type: "both", logy: false, xr: [1, 20], yr: null, series: [{ n: "Шингэний T", c: "#e11d48" }], lines: [] });
    else X.chartCfg({ x: "Аминын эргэлт, м³/ц", y: "Цэвэр хий дэх H₂S, ppmv (lg)", type: "line", logy: true, xr: [20, 300], yr: [0.1, 100000], series: [{ n: "Загвар (эргэлтээр)", c: "#2563eb" }, { n: "Ажлын цэг / хэмжсэн", c: "#e11d48" }], lines: [{ y: 4, n: "≤ 4 ppmv (5.7 мг/м³)", c: "#16a34a" }] });
    X.plotClear(); plotMain();
  }
  function plotMain() {
    const m = M || calc();
    if (X.p.view === "tp") { X.plotSet(0, m.Tl.map((T2, i) => [i + 1, +T2.toFixed(1)])); return; }
    const base = inp(), pts = []; if (scanned) for (let Q = 20; Q <= 300; Q += 10) pts.push([Q, +Math.max(0.1, amModel({ ...base, Q }).H2S).toPrecision(4)]);
    X.plotSet(0, pts); X.plotSet(1, run ? [[+X.p.Q, +Math.max(0.1, samp ? samp.H2S : m.H2S).toPrecision(4)]] : []);
  }
  function drawDCS() {
    const m = M, c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `АМИН · ${m.a.n}`, 24, 34, { f: F(28, 800), c: "#e2e8f0" }); txt(c, run ? (m.ok ? "СПЕЦ ✓" : "СПЕЦ ✗") : "ЗОГСОЛТ", W - 24, 34, { f: F(26, 800), c: run ? (m.ok ? "#4ade80" : "#f87171") : "#94a3b8", a: "right" });
    const L2 = [["Цэвэр хий H₂S", run ? nf(m.H2S, m.H2S < 10 ? 2 : 0) + " ppmv" : "—", !run || m.H2S <= 4], ["Цэвэр хий CO₂", run ? nf(m.CO2, 2) + " %" : "—", !run || m.CO2 <= 2], ["α ядуу / баян", `${m.al.toFixed(3)} / ${m.ar.toFixed(3)}`, !m.corr], ["Ребойлер", `${(+X.p.Qr).toFixed(1)} МВт = ${m.duty.toFixed(1)} ГЖ/ц (шаардлага ${m.Qreq.toFixed(1)})`, +X.p.Qr >= m.Qreq * 0.98],
      ["Хүчил хий → SRU", `${nf(m.acid, 0)} Нм³/ц · H₂S ${m.acidH.toFixed(0)} %`, true], ["CO₂ шингээлт", `${(100 * m.aC / Math.max(1e-9, m.nC)).toFixed(0)} %`, true], ["Дулааны товгор", `${m.Tmax.toFixed(1)} °C`, m.Tmax < 85], ["Контактор Δp", `${m.dp.toFixed(0)} кПа${m.foam ? " — ХӨӨСЖИЛТ!" : ""}`, !m.foam]];
    L2.forEach(([a, b, ok], i) => { const y = 92 + i * 52; txt(c, a, 30, y, { f: F(24, 600), c: "#94a3b8" }); txt(c, b, W - 30, y, { f: MONO(24), c: ok ? "#7dd3fc" : "#f87171", a: "right" }); });
    mon.refresh();
  }
  function report() {
    const m = M; if (!run) return;
    X.result(`${m.a.n}, ${X.p.Q} м³/ц: цэвэр хий H₂S <b>${nf(m.H2S, m.H2S < 10 ? 2 : 0)} ppmv</b>${m.H2S <= 4 ? " ✓" : " ✗ (≤ 4)"}, CO₂ <b>${m.CO2.toFixed(2)} %</b>${m.CO2 <= 2 ? " ✓" : " ✗ (≤ 2)"}; α<sub>ядуу</sub> = ${m.al.toFixed(3)}, α<sub>баян</sub> = ${m.ar.toFixed(3)}${m.corr ? ` ⚠️ зэврэлтийн хязгаар ${m.a.lim[1]}-аас их` : ""}. Ребойлер ${m.duty.toFixed(1)} ГЖ/ц` +
      (+X.p.Qr < m.Qreq * 0.98 ? ` — <b>хүрэлцэхгүй</b> (шаардлага ${m.Qreq.toFixed(1)} МВт), ядуу ачаалал өсөв.` : ".") + (m.a.sel ? ` MDEA сонгомол: CO₂-ийн ${(100 * (1 - m.aC / Math.max(1e-9, m.nC))).toFixed(0)} % нь нэвтэрч, хүчил хийд H₂S ${m.acidH.toFixed(0)} % — Клаусд ашигтай.` : "") + (m.foam ? " ⚠️ Ядуу амин хийнээс ≥ 5 °C халуун биш — нүүрсустөрөгч конденсацлан хөөсжиж байна." : ""));
  }
  const I = {
    title: "Байгалийн хийг аминаар цэвэршүүлэх (H₂S, CO₂ зайлуулах)",
    goal: "Исгэлэн байгалийн хийг (H₂S 0.1–3 %, CO₂ 1–10 %, 3–7 МПа) <b>MEA / DEA / MDEA</b>-ийн уусмалаар контакторт угааж, регенератор–ребойлероор хаалттай эргэлтэд <b>цэвэр хийн H₂S ≤ 4 ppmv, CO₂ ≤ 2 %</b> шаардлагыг хангах; <b>баян/ядуу ачаалал</b>, аминын эргэлт, ребойлерийн дулааны ачааллын хамаарал, MDEA-ийн H₂S-д <b>сонгомол чанар</b>, урвалын дулааны товгор, хөөсжилтийн шалтгааныг судлах.",
    kit: ["Абсорбер (контактор) — тавагт/насадкат ган багана", "Регенератор (стриппер), ребойлер, конденсатор, рефлюксийн сав", "Ядуу/баян аминын дулаан солилцуур, флэш сав", "Эргэлтийн насос, шүүлтүүр", "H₂S/CO₂-ийн онлайн анализатор, ачааллын титрлэлт", "DCS удирдлагын дэлгэц"],
    theory: "<p><b>Баян ачаалал:</b> α<sub>баян</sub> = α<sub>ядуу</sub> + n<sub>хүчил</sub>/F<sub>амин</sub> (моль хүчил хий/моль амин). Зэврэлтийн хязгаар: MEA 0.35–0.45, DEA 0.40–0.50, MDEA 0.45–0.55. Шингээх боломжит хэмжээ F<sub>амин</sub>·(α<sub>тэнц</sub> − α<sub>ядуу</sub>) хүрэлцэхгүй бол H₂S нэвтэрнэ.</p>" +
      "<p><b>Урвалын дулаан:</b> MEA: H₂S 1280, CO₂ 1920 кЖ/кг (DEA 1190/1510, MDEA 1050/1340) → баганын <b>температурын товгор</b> (L/G их бол доор, бага бол дээр). <b>MDEA</b> гуравдагч амин — CO₂-той карбамат үүсгэхгүй, удаан (кинетик) урвалдана → H₂S-д сонгомол, CO₂ нэвтэрнэ.</p>" +
      "<p><b>Регенераци:</b> уур 100–150 кг/м³ уусмал; уур бага → ядуу ачаалал өсч, цэвэр хийн H₂S тэнцвэрээр өснө (p*<sub>H₂S</sub> ∝ α<sub>ядуу</sub>²). Шаардлага: H₂S ≤ 4 ppmv (5.7 мг/м³), CO₂ ≤ 2 %. Ядуу амин хийнээс ≥ 5 °C халуун байх ёстой — эс бөгөөс нүүрсустөрөгч конденсацлан хөөсжинө (Δp огцом өсөлт).</p>",
    safety: "H₂S маш хортой (IDLH 100 ppm; 500 ppm-ээс дээш хэдхэн амьсгаагаар ухаан алдуулна) — хувийн H₂S мэдрэгч, амьсгалын аппарат, хоёр хүний журам; амин идэмхий, арьс, нүд түлэнхийлнэ; өндөр даралтын шугам, халуун ребойлер.",
    steps: ["Амины төрөл, хийн найрлага, даралтыг сонгоно", "Эргэлтийг эхлүүлж тогтворжуулна", "Цэвэр хийн H₂S, CO₂-ийг шинжилж шаардлагатай тулгана", "Ядуу, баян уусмалын ачааллыг титрлэж тодорхойлно", "Эргэлт, ребойлерийн ачааллыг өөрчилж хамгийн бага эрчим хүчээр шаардлага хангана", "MDEA-ийг MEA-тэй харьцуулж сонгомол чанар, хүчил хийн найрлагыг дүгнэнэ"],
    params: [
      { k: "am", n: "Амин", opts: Object.keys(AMN).map((k) => [k, AMN[k].n]), v: "mea" },
      { k: "Q", n: "Аминын эргэлт", u: "м³/ц", min: 20, max: 300, step: 5, v: 150 },
      { k: "al", n: "Ядуу ачааллын зорилт α", u: "моль/моль", min: 0.01, max: 0.2, step: 0.005, v: 0.1 },
      { k: "P", n: "Контакторын даралт", u: "МПа", min: 3, max: 7, step: 0.1, v: 5 },
      { k: "Gg", n: "Хийн зарцуулалт", u: "10³ Нм³/ц", min: 20, max: 200, step: 5, v: 50 },
      { k: "yH", n: "H₂S оролтод", u: "%", min: 0.1, max: 3, step: 0.05, v: 0.5 },
      { k: "yC", n: "CO₂ оролтод", u: "%", min: 1, max: 10, step: 0.1, v: 3 },
      { k: "Qr", n: "Ребойлерийн ачаалал", u: "МВт", min: 2, max: 40, step: 0.5, v: 13 },
      { k: "Tg", n: "Хийн температур", u: "°C", min: 20, max: 45, step: 1, v: 30 },
      { k: "Tl", n: "Ядуу аминын температур", u: "°C", min: 25, max: 60, step: 1, v: 40 },
      { k: "view", n: "График", opts: [["h2s", "H₂S – эргэлт (lg)"], ["tp", "Баганын температурын профиль"]], v: "h2s" },
    ],
    actions: [{ k: "run", n: "Эргэлт эхлүүлэх", pri: true, icon: "play" }, { k: "samp", n: "Цэвэр хийн шинжилгээ", icon: "search" }, { k: "lab", n: "Ачааллын титрлэлт", icon: "flask" }, { k: "scan", n: "Эргэлтээр муруй байгуулах", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Аминын эргэлт, м³/ц", y: "Цэвэр хий дэх H₂S, ppmv (lg)", type: "line", logy: true, xr: [20, 300], yr: [0.1, 100000], series: [{ n: "Загвар (эргэлтээр)", c: "#2563eb" }, { n: "Ажлын цэг / хэмжсэн", c: "#e11d48" }], lines: [{ y: 4, n: "≤ 4 ppmv", c: "#16a34a" }] },
    cols: ["Амин", "Эргэлт, м³/ц", "α ядуу", "α баян", "H₂S, ppmv", "CO₂, %", "Q реб, ГЖ/ц"],
    view: { pos: [1.5, 8.5, 19], target: [0, 4.2, -0.6] },
    reset() { run = false; samp = lab = null; scanned = false; calc(); chartView(); drawDCS(); X.result(null); X.act("run", { on: false }); },
    onParam(k) { samp = lab = null; calc(); if (k === "view") chartView(); else plotMain(); drawDCS(); if (run) { report(); if (k === "Q" || k === "Qr") X.step(4); if (k === "am") X.step(5); } else if (k !== "view") X.step(0); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { on: run }); if (run) { X.step(1); X.note(`Эргэлт ${X.p.Q} м³/ц ${M.a.n} — контактор ${X.p.P} МПа`); } plotMain(); drawDCS(); report(); }
      else if (k === "samp") { if (!run) return X.note("Эргэлт ажиллахгүй байна", true); const m = M; samp = { H2S: Math.max(0.05, m.H2S * (1 + nz(0.05))), CO2: Math.max(0, m.CO2 + nz(0.05)) }; plotMain(); X.step(2); X.note(`Цэвэр хий: H₂S ${nf(samp.H2S, samp.H2S < 10 ? 2 : 0)} ppmv (${(samp.H2S * 1.42).toFixed(1)} мг/м³), CO₂ ${samp.CO2.toFixed(2)} % → ${samp.H2S <= 4 && samp.CO2 <= 2 ? "шаардлага хангана ✓" : "шаардлага хангахгүй ✗"}`); }
      else if (k === "lab") { if (!run) return X.note("Эргэлт ажиллахгүй байна", true); lab = { al: M.al + nz(0.005), ar: M.ar + nz(0.005) }; X.step(3); X.note(`Титрлэлт: α_ядуу = ${lab.al.toFixed(3)}, α_баян = ${lab.ar.toFixed(3)} моль/моль${lab.ar > M.a.lim[1] ? " ⚠️ зэврэлтийн хязгаараас их" : ""}`); }
      else if (k === "scan") { scanned = true; if (X.p.view !== "h2s") { X.setParam("view", "h2s"); chartView(); } else plotMain(); X.step(4); X.note("Эргэлтээс хамаарах H₂S-ийн муруй — шаардлага хангах хамгийн бага эргэлтийг олно уу"); }
      else if (k === "rec") { if (!run) return X.note("Эргэлт ажиллаж байхад бүртгэнэ", true); const m = M, s = samp || m; X.row([m.a.n, +X.p.Q, +(lab ? lab.al : m.al).toFixed(3), +(lab ? lab.ar : m.ar).toFixed(3), +(+s.H2S).toPrecision(3), +s.CO2.toFixed(2), +m.duty.toFixed(1)]); report(); }
    },
    tick(dt, t) {
      const m = M || calc(); tq += dt;
      lpm.rotor.rotation.x += run ? dt * 25 : 0; rebM.emissiveIntensity = run ? 0.4 + 1.2 * clamp(+X.p.Qr / 30, 0, 1) : 0;
      sLiq.scale.y = run ? clamp(0.5 + (m.foam ? 0.35 * Math.sin(t * 5) + 0.25 * Math.sin(t * 13) : 0.03 * Math.sin(t * 2)), 0.05, 1) : 0.3;
      if (g4(dt)) { const Tl = m.Tl; for (let i = 0; i < 20; i++) { const f = run ? clamp((Tl[i] - 25) / 50, 0, 1) : 0; heatM[i].color.copy(X.col(mix("#60a5fa", "#ef4444", f))); heatM[i].emissive.copy(X.col(mix("#1e3a8a", "#ef4444", f))); heatM[i].emissiveIntensity = run ? 0.5 : 0; }
        drawDCS(); setL(lblC, run ? `Контактор · H₂S ${nf(m.H2S, m.H2S < 10 ? 1 : 0)} ppmv · Δp ${(m.dp * (m.foam ? 1 + 0.3 * Math.sin(t * 5) : 1)).toFixed(0)} кПа` : "Контактор"); setL(lblR, run ? `Регенератор · α_ядуу ${m.al.toFixed(3)} · ${m.duty.toFixed(1)} ГЖ/ц` : "Регенератор"); }
    },
    read() {
      const m = M || calc();
      return [["H₂S цэвэр хийд", run ? nf(samp ? samp.H2S : m.H2S, 2) : "—", "ppmv"], ["CO₂ цэвэр хийд", run ? (samp ? samp.CO2 : m.CO2).toFixed(2) : "—", "%"], ["α ядуу / баян", `${m.al.toFixed(3)} / ${m.ar.toFixed(3)}`, "моль/моль"], ["Аминын урсгал", nf(m.Fam, 0), "кмоль/ц"],
        ["Ребойлер", `${m.duty.toFixed(1)} (шаард. ${(m.Qreq * 3.6).toFixed(1)})`, "ГЖ/ц"], ["Уур", `${m.sAct.toFixed(0)}`, "кг/м³"], ["CO₂ шингээлт", (100 * m.aC / Math.max(1e-9, m.nC)).toFixed(0), "%"], ["Хүчил хий → SRU", `${nf(m.acid, 0)} · H₂S ${m.acidH.toFixed(0)} %`, "Нм³/ц"],
        ["Урвалын дулаан", m.QrxkW.toFixed(0), "кВт"], ["Т товгор (max)", m.Tmax.toFixed(1), "°C"], ["Δp контактор", m.dp.toFixed(0), "кПа"], ["Хөөсжилт", m.foam ? "⚠ T_амин < T_хий + 5 °C" : "үгүй"]];
    },
    busy: () => run,
    snap: () => ({ run, samp, lab, scanned }),
    load(s) { if (!s) return; run = !!s.run; samp = s.samp || null; lab = s.lab || null; scanned = !!s.scanned; calc(); chartView(); drawDCS(); report(); },
  };
  return I;
}

/* ======================= rtd — Байх хугацааны тархалт (RTD), реакторын хувирал ======================= */
const RTDR = {
  cstr: { n: "Хутгуурт реактор (CSTR) 2 л", V: 2000, u: 0 }, cas3: { n: "Цуваа 3 × 0.7 л CSTR", V: 2100, u: 1 }, pfr: { n: "Хоолойн реактор (спираль 2 л)", V: 2000, u: 2 },
  pack: { n: "Насадкат реактор (чөлөөт эзлэхүүн 0.8 л)", V: 800, u: 3 }, dead: { n: "Гэмтэлтэй CSTR (25 % үхмэл бүс)", V: 2000, u: 0 }, byp: { n: "Шууд гарцтай CSTR (15 %)", V: 2000, u: 0 },
};
const lgam = (z) => { const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; z -= 1; let x = c[0]; for (let i = 1; i < g + 2; i++) x += c[i] / (z + i); const t = z + g + 0.5; return 0.5 * Math.log(TAU) + (z + 0.5) * Math.log(t) - t + Math.log(x); };
const Etis = (th, N) => th <= 0 ? 0 : Math.exp(Math.log(N) + (N - 1) * Math.log(N * th) - N * th - lgam(N));
// хаалттай дисперсийн загвар: σθ² = 2/Pe − 2(1 − e^−Pe)/Pe²
const peFrom = (s2) => s2 >= 0.999 ? 0 : inv((pe) => -(2 / pe - 2 * (1 - Math.exp(-pe)) / (pe * pe)), -s2, 1e-3, 5000, 60);
// тасалгаат загвар: b — шууд гарц, n цуваа сав, d — үхмэл бүс (эхний савтай q_e-ээр солилцоно)
function rtdNet(key, Q, rpm) {
  const r = RTDR[key] || RTDR.cstr, mixq = key === "cstr" || key === "dead" || key === "byp" || key === "cas3" ? clamp(1 - rpm / 200, 0, 1) : 0;
  let n = 1, b = 0.2 * mixq * mixq, d = 0.3 * mixq, qe = 0.06;
  if (key === "cas3") { n = 3; b *= 0.3; d *= 0.5; } else if (key === "pfr") { n = Math.round(clamp(30 * (Q / 100) ** 0.3, 12, 45)); b = d = 0; } else if (key === "pack") { n = 60; b = d = 0; }
  else if (key === "dead") { d = Math.max(d, 0.25); qe = 0.05; } else if (key === "byp") b = Math.max(b, 0.15);
  return { n, b, d, qe: qe * Q / 60, Vt: r.V * (1 - d) / n, Vd: r.V * d, V: r.V, Q: Q / 60 }; // мл, мл/с
}
// хоёрдугаар эрэмбийн (эквимоляр) тогтвортой хувирал — бодит сүлжээгээр
function rtdConv(net, k, C0) {
  const Qm = net.Q * (1 - net.b), kk = k; /* k·V[мл]·C² ба Q[мл/с]·C — ижил нэгж */ let Cd = C0 * 0.5, C = new Array(net.n).fill(C0 * 0.5);
  for (let it = 0; it < 200; it++) {
    let cin = C0;
    for (let i = 0; i < net.n; i++) { const qe = i === 0 && net.Vd > 0 ? net.qe : 0, A = kk * net.Vt, B = Qm + qe, Cc = -(Qm * cin + qe * Cd); C[i] = (-B + Math.sqrt(B * B - 4 * A * Cc)) / (2 * A); cin = C[i]; }
    if (net.Vd > 0) { const A = kk * net.Vd, B = net.qe, Cc = -net.qe * C[0]; Cd = (-B + Math.sqrt(B * B - 4 * A * Cc)) / (2 * A); }
  }
  const Cout = net.b * C0 + (1 - net.b) * C[net.n - 1]; return 1 - Cout / C0;
}

MODES.rtd = (X) => {
  const RN = rng(hashS("rtd")), nz = (sd) => gss(RN) * sd, g5 = gate(6);
  let net = null, C = [], Cd = 0, Cb = 0, logT0 = 0, tp = 0, inj = null, logOn = false, log = [], base = null, res = null, feed = null, conv = null, plume = 0, recN = 0;
  const kOf = () => 0.11 * Math.exp(-47000 / RG * (1 / (+X.p.T + 273.15) - 1 / 298.15));
  const tau = () => net.V / net.Q; // с
  const KAP = 129, N0 = 0.01; // мСм/см на 1 М KCl; импульс 5 мл × 2 М
  function build() { net = rtdNet(X.p.reactor, +X.p.Q, +X.p.rpm); C = new Array(net.n).fill(0); Cd = Cb = 0; tp = 0; inj = null; plume = 0; }
  const kappa = () => { const c = net.b * Cb + (1 - net.b) * C[net.n - 1]; return 0.25 + KAP * c; };
  function cinAt(t) { if (!inj) return 0; if (inj.kind === "step") return t >= inj.t0 ? 0.01 : 0; const dp = 0.01 * tau(); return t >= inj.t0 && t < inj.t0 + dp ? N0 / (net.Q / 1000 * dp) : 0; }
  function integrate(dT) {
    const tb = 0.03 * tau(); let hmax = Math.max(0.05, Math.min(net.Vt / net.Q, net.Vd > 0 ? net.Vd / net.qe : 1e9, tb) / 4); if (inj && inj.kind === "pulse" && tp < inj.t0 + 0.02 * tau()) hmax = Math.min(hmax, 0.0025 * tau()); const ns = Math.min(400, Math.ceil(dT / hmax)), h = dT / ns, Qm = net.Q * (1 - net.b);
    for (let s = 0; s < ns; s++) { tp += h; let cin = cinAt(tp); if (net.b > 0) Cb += h * (cin - Cb) / tb;
      for (let i = 0; i < net.n; i++) { const ex = i === 0 && net.Vd > 0 ? net.qe * (Cd - C[0]) : 0; const old = C[i]; C[i] += h * (Qm * (cin - old) + ex) / net.Vt; cin = old; }
      if (net.Vd > 0) Cd += h * net.qe * (C[0] - Cd) / net.Vd; }
  }
  function analyse() {
    if (log.length < 8 || !inj) return null; const tt = tau(), b0 = base ?? log[0][1], L0 = log.filter((p) => p[0] >= inj.t0), tE = L0.length ? L0[L0.length - 1][0] - inj.t0 : 0, tl = L0.slice(-6), bE = inj.kind === "pulse" && tE >= 5 * tt && tl.length ? tl.reduce((s, p) => s + p[1], 0) / tl.length : b0, pts = L0.map(([t, k]) => [t - inj.t0, k - (b0 + (bE - b0) * (t - inj.t0) / Math.max(1, tE))]);
    if (pts.length < 6) return null; let tm, s2, E, Fp, ret = false;
    if (inj.kind === "pulse") { const sm = pts.map((p, i) => { let a = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(pts.length - 1, i + 2); j++) { a += pts[j][1]; n++; } return a / n; }); let ip = 0; sm.forEach((v, i) => { if (v > sm[ip]) ip = i; }); const ie = sm.findIndex((v, i) => i > ip && v < 0.002 * sm[ip]); if (ie > 0) { pts.length = ie + 1; ret = true; } /* интегралыг суурь шугамд буцсан цэг хүртэл */ const A = trapz(pts); if (!(A > 0)) return null; E = pts.map(([t, c]) => [t, c / A]); /* сөрөг шуугианыг таслахгүй — эс бөгөөс сүүлд эерэг алдаа хуримтлагдана */ tm = trapz(E.map(([t, e]) => [t, t * e])); s2 = trapz(E.map(([t, e]) => [t, (t - tm) ** 2 * e])); let acc = 0; Fp = [[0, 0]]; for (let i = 1; i < E.length; i++) { acc += (E[i][0] - E[i - 1][0]) * (E[i][1] + E[i - 1][1]) / 2; Fp.push([E[i][0], acc]); } }
    else { const tail = pts.slice(-5), inf = tail.reduce((s, p) => s + p[1], 0) / tail.length; if (!(inf > 0)) return null; Fp = pts.map(([t, c]) => [t, clamp(c / inf, 0, 1.05)]); tm = trapz(Fp.map(([t, f]) => [t, 1 - f])); s2 = 2 * trapz(Fp.map(([t, f]) => [t, t * (1 - f)])) - tm * tm;
      E = []; for (let i = 2; i < Fp.length - 2; i++) E.push([Fp[i][0], Math.max(0, (Fp[i + 2][1] - Fp[i - 2][1]) / (Fp[i + 2][0] - Fp[i - 2][0]))]); }
    s2 = Math.max(s2, 1e-6 * tm * tm); const N = Math.min(1e4, tm * tm / s2), s2t = s2 / (tm * tm), Pe = peFrom(s2t), tEnd = pts[pts.length - 1][0];
    const F04 = Fp.filter((p) => p[0] <= 0.08 * tt).pop()?.[1] ?? 0, byp = Math.max(0, (F04 - (1 - Math.exp(-0.08 * tt / Math.max(1, tm)))) / Math.exp(-0.08 * tt / Math.max(1, tm)));
    const dead = Math.max(0, 1 - tm / tt), k = kOf(), C0 = +X.p.C0, seg = 1 - trapz(E.map(([t, e]) => [t, e / (1 + k * C0 * t)]));
    return { tm, s2, N, Pe, s2t, dead, byp, E, Fp, tEnd, trunc: inj.kind === "pulse" && !ret && tE < 4 * tt, seg };
  }
  function preds() {
    const tt = tau(), Da = kOf() * +X.p.C0 * tt, Ncs = res ? clamp(res.N, 1, 400) : null;
    const tis = (N) => { let c = 1; const Dn = Da / N; for (let i = 0; i < Math.round(N); i++) c = (-1 + Math.sqrt(1 + 4 * Dn * c)) / (2 * Dn); return 1 - c; };
    return { Da, cstr: ((2 * Da + 1) - Math.sqrt(4 * Da + 1)) / (2 * Da), pfr: Da / (1 + Da), tis: Ncs ? tis(Ncs) : null, seg: res ? res.seg : null };
  }

  /* ---- 3D ---- */
  const dyeA = "#e0f2fe", dyeB = "#7c3aed", units = [], baseM = own(X, "#334155", { r: 0.6 }), hiM = own(X, "#1e293b", { e: "#22c55e", ei: 0.9, r: 0.5 });
  const plate = (x, w) => { const p = X.box(w, 0.06, 1.6, baseM); X.add(p, x, 0, 0); return p; };
  // 0: CSTR (шилэн сав + турбин хутгуур + үхмэл бүс + шууд гарц)
  const U0 = { x: -3.4, plate: plate(-3.4, 2.2) }, vs = X.vessel("beaker", { r: 0.75, h: 1.6, color: dyeA, level: 0.85, op: 0.55 }); X.add(vs.g, U0.x, 0.06, 0); X.tag(vs.g, "Хутгуурт сав (CSTR) 2 л — будгийн «утаа» холилдоно");
  const imp = new T.Group(); X.add(imp, U0.x, 0.45, 0); const shaft = rod(X, 0.025, "#9ca3af", { m: 0.8 }); seg(shaft, 0, 0, 0, 0, 1.75, 0); imp.add(shaft);
  for (let i = 0; i < 6; i++) { const bl = X.box(0.2, 0.14, 0.02, "#cbd5e1", { m: 0.7 }); bl.position.set(Math.cos(i / 6 * TAU) * 0.18, -0.07, Math.sin(i / 6 * TAU) * 0.18); bl.rotation.y = -i / 6 * TAU; imp.add(bl); }
  const disc = X.cyl(0.12, 0.12, 0.015, "#cbd5e1", { m: 0.7 }); imp.add(disc);
  const motor = X.rbox(0.4, 0.5, 0.4, 0.05, "#1f2937", { r: 0.5 }); X.add(motor, U0.x, 2.2, 0); X.tag(motor, "Хутгуурын мотор (0–600 эрг/мин)");
  const deadM = own(X, dyeA, { op: 0.65, r: 0.3 }), deadZ = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 0.55, 20, 1, false, 0, Math.PI / 2), deadM); deadZ.position.set(U0.x, 0.38, 0); deadZ.rotation.y = 0.6; X.g.add(deadZ); X.tag(deadZ, "Үхмэл (зогсонги) бүс — удаан солилцоно");
  const bypM = own(X, "#f59e0b", { e: "#f59e0b", ei: 0.4, r: 0.4 }), bypT = X.tube([[U0.x - 0.6, 1.35, 0.2], [U0.x - 0.3, 1.0, 0.45], [U0.x + 0.3, 1.0, 0.45], [U0.x + 0.6, 1.3, 0.2]], 0.04, bypM); X.g.add(bypT); X.tag(bypT, "Шууд гарц (short-circuit) — оролтоос гаралт руу");
  const plM = own(X, dyeB, { op: 0.0, r: 0.3 }), plu = new T.Mesh(new T.SphereGeometry(1, 16, 12), plM); plu.position.set(U0.x - 0.45, 1.2, 0.15); X.g.add(plu);
  units.push(U0);
  // 1: цуваа 3 сав
  const U1 = { x: -0.8, plate: plate(-0.8, 2.6) }, cas = [0, 1, 2].map((i) => { const v = X.vessel("beaker", { r: 0.42, h: 1.0, color: dyeA, level: 0.85, op: 0.55 }); X.add(v.g, U1.x - 0.85 + i * 0.85, 0.06 + (2 - i) * 0.3, 0); const pd = X.box(0.6, (2 - i) * 0.3, 0.6, "#475569"); X.add(pd, U1.x - 0.85 + i * 0.85, 0.06, 0); const sh = new T.Group(); X.add(sh, U1.x - 0.85 + i * 0.85, 0.3 + (2 - i) * 0.3, 0); const s2 = rod(X, 0.015, "#9ca3af"); seg(s2, 0, 0, 0, 0, 1.1, 0); sh.add(s2); const bb = X.box(0.18, 0.06, 0.02, "#cbd5e1"); sh.add(bb); X.tag(v.g, `Цуваа сав ${i + 1} (0.7 л)`); return { v, sh }; });
  for (let i = 0; i < 2; i++) X.g.add(X.tube([[U1.x - 0.85 + i * 0.85 + 0.35, 0.95 + (2 - i) * 0.3, 0], [U1.x - 0.85 + i * 0.85 + 0.55, 1.0 + (2 - i) * 0.3, 0], [U1.x + i * 0.85 - 0.3, 0.9 + (1 - i) * 0.3, 0]], 0.025, X.glass()));
  units.push(U1);
  // 2: хоолойн спираль (30 хэсэг — хэсэг бүр өнгөө авна)
  const U2 = { x: 1.6, plate: plate(1.6, 1.9) }, coilM = [], NS = 30, hp = (a) => [U2.x + Math.cos(a) * 0.6, 0.3 + a / (TAU * 7) * 1.8, Math.sin(a) * 0.6];
  for (let i = 0; i < NS; i++) { const a0 = i / NS * TAU * 7, a1 = (i + 1) / NS * TAU * 7, pts = []; for (let j = 0; j <= 6; j++) pts.push(hp(lerp(a0, a1, j / 6))); const mm = own(X, dyeA, { op: 0.8, r: 0.15 }); coilM.push(mm); X.g.add(X.tube(pts, 0.06, mm, { seg: 12 })); }
  const core = X.cyl(0.08, 0.08, 2.3, "#64748b", { m: 0.5 }); X.add(core, U2.x, 0.06, 0); X.tag(core, "Спираль хоолойн реактор 2 л (тэнхлэгийн дисперс ≈ 30 сав)");
  units.push(U2);
  // 3: насадкат багана (12 хэсэг)
  const U3 = { x: 3.7, plate: plate(3.7, 1.6) }, pkM = [], pcol = X.cyl(0.35, 0.35, 2.4, X.glass(), { open: true }); pcol.renderOrder = 2; X.add(pcol, U3.x, 0.1, 0); X.tag(pcol, "Насадкат реактор (шилэн бөмбөлөг, сүвшил 0.4)");
  for (let i = 0; i < 12; i++) { const mm = own(X, dyeA, { op: 0.6, r: 0.4 }); pkM.push(mm); const sl = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.19, 18), mm); sl.position.set(U3.x, 0.25 + i * 0.19, 0); X.g.add(sl); }
  units.push(U3);
  // насос, тариур, кондуктометр, бүртгэгч, термостат
  const pp = new T.Group(); X.add(pp, -6.0, 0, 0.6); pp.add(X.rbox(1.0, 0.8, 0.8, 0.06, "#e2e8f0", { r: 0.5 })); const rot = new T.Group(); rot.position.set(0, 0.45, 0.42); pp.add(rot);
  rot.add(X.cyl(0.22, 0.22, 0.05, "#94a3b8", { m: 0.6 })); [0, 1, 2].forEach((i) => { const rl = X.cyl(0.05, 0.05, 0.08, "#475569"); rl.position.set(Math.cos(i / 3 * TAU) * 0.15, 0, Math.sin(i / 3 * TAU) * 0.15); rot.add(rl); }); rot.rotation.x = Math.PI / 2; X.tag(pp, "Перистальтик насос (Q, мл/мин)");
  const res0 = X.vessel("beaker", { r: 0.55, h: 1.4, color: "#dbeafe", level: 0.8, op: 0.45 }); X.add(res0.g, -7.3, 0, 0.6); X.tag(res0.g, "Усны сав (тогтвортой урсгал)");
  const rb1 = X.bottle({ color: "#1e3a8a", label: "NaOH", h: 1.0, r: 0.3 }), rb2 = X.bottle({ color: "#065f46", label: "EtOAc", h: 1.0, r: 0.3 }); X.add(rb1, -7.0, 0, -0.9); X.add(rb2, -6.3, 0, -0.9); X.tag(rb1, "NaOH 0.1 М"); X.tag(rb2, "Этилацетат 0.1 М");
  const syr = new T.Group(); X.add(syr, -5.0, 1.0, 0.6); const barrel = X.cyl(0.08, 0.08, 0.7, X.glass(), { seg: 14 }); barrel.rotation.z = Math.PI / 2; barrel.position.x = -0.35; barrel.renderOrder = 2; syr.add(barrel);
  const plg = new T.Group(); syr.add(plg); const prod = rod(X, 0.02, "#e5e7eb"); seg(prod, -0.35, 0, 0, -0.95, 0, 0); plg.add(prod); const pkn = X.cyl(0.1, 0.1, 0.03, "#e5e7eb"); pkn.rotation.z = Math.PI / 2; pkn.position.x = -0.95; plg.add(pkn);
  const syrL = X.cyl(0.07, 0.07, 0.6, own(X, dyeB, { op: 0.8 })); syrL.rotation.z = Math.PI / 2; syrL.position.x = -0.05; syr.add(syrL); X.tag(syr, "Тариур — KCl 2 М (5 мл импульс) / алхам");
  pipeRun(X, [[-7.3, 1.3, 0.6], [-6.5, 1.3, 0.6], [-6.0, 0.9, 0.6]], 0.03, "#94a3b8");
  pipeRun(X, [[-5.5, 0.45, 0.6], [-5.0, 1.0, 0.6], [-4.8, 1.0, 0.6], [-4.8, 1.0, 1.1], [4.6, 1.0, 1.1]], 0.035, "#94a3b8");
  pipeRun(X, [[-4.8, 0.2, -1.1], [5.2, 0.2, -1.1], [5.2, 0.5, -1.1]], 0.035, "#94a3b8");
  const brM = X.mat("#94a3b8", { m: 0.5 }), brs = units.map((u) => { const g2 = new T.Group(); X.add(g2); const a = rod(X, 0.03, brM); seg(a, u.x - 0.3, 1.0, 1.1, u.x - 0.5, 1.55, 0.2); g2.add(a); const b = rod(X, 0.03, brM); seg(b, u.x + 0.5, 0.35, 0.1, u.x + 0.3, 0.2, -1.1); g2.add(b); return g2; });
  const probe = X.cyl(0.05, 0.05, 0.9, "#111827"); X.add(probe, 5.2, 0.5, -1.1); X.tag(probe, "Кондуктометрийн мэдрэгч (гаралтад)");
  const lg = X.device({ w: 2.0, h: 1.3, d: 0.9, color: "#e5e7eb", screen: { w: 1.7, h: 0.9, y: 0.75, bg: "#03140c", px: 512 } }); X.add(lg.g, 6.5, 0, -0.5, -0.4); X.tag(lg.g, "Кондуктометр-бүртгэгч κ(t)");
  pipeRun(X, [[5.2, 1.0, -1.1], [6.0, 1.1, -0.8]], 0.015, "#111827");
  const th = X.device({ w: 1.0, h: 0.8, d: 0.8, color: "#f1f5f9", screen: { w: 0.7, h: 0.25, y: 0.55, bg: "#111827", fg: "#fca5a5", px: 200 } }); X.add(th.g, -2.1, 0, -1.6); X.tag(th.g, "Термостат (T)");
  const lblU = X.label("", [0, 3.2, 0]), lblK = X.label("", [6.5, 1.9, -0.5]);

  function selectUnit() { const u = (RTDR[X.p.reactor] || RTDR.cstr).u; units.forEach((un, i) => { un.plate.material = i === u ? hiM : baseM; brs[i].children.forEach((c2) => (c2.material = i === u ? hiM : brM)); }); const k = X.p.reactor; deadZ.visible = k === "dead" || (k === "cstr" && +X.p.rpm < 200); bypT.visible = k === "byp" || (k === "cstr" && +X.p.rpm < 100); lblU.pos = [units[u].x, 3.0, 0.3]; }
  function paint() {
    const u = (RTDR[X.p.reactor] || RTDR.cstr).u, ref = N0 / (net.V / 1000) * 1.2, col = (c) => mix(dyeA, dyeB, clamp(c / ref, 0, 1));
    const c0 = C[0] ?? 0; vs.setColor(u === 0 ? col(c0) : dyeA, 0.55); deadM.color.copy(X.col(u === 0 ? col(Cd) : dyeA));
    cas.forEach((o, i) => o.v.setColor(u === 1 ? col(C[i] ?? 0) : dyeA, 0.55));
    coilM.forEach((m2, i) => m2.color.copy(X.col(u === 2 ? col(C[Math.min(net.n - 1, Math.floor(i / NS * net.n))] ?? 0) : dyeA)));
    pkM.forEach((m2, i) => { if (u !== 3) { m2.color.copy(X.col(dyeA)); return; } let s = 0; for (let j = 0; j < 5; j++) s += C[i * 5 + j] ?? 0; m2.color.copy(X.col(col(s / 5))); });
  }
  function drawLog() {
    const k = kappa();
    lg.scr.set((c, W, H) => { c.fillStyle = "#03140c"; c.fillRect(0, 0, W, H); txt(c, `κ = ${k.toFixed(3)} мСм/см`, 20, 36, { f: MONO(34), c: "#7dffb2" }); txt(c, logOn ? "● REC" : "■", W - 20, 36, { f: F(26, 800), c: logOn ? "#f87171" : "#64748b", a: "right" });
      if (log.length > 1) { const t0 = log[0][0], t1 = Math.max(t0 + 1, log[log.length - 1][0]); let mn = Infinity, mx = -Infinity; for (const p of log) { mn = Math.min(mn, p[1]); mx = Math.max(mx, p[1]); } if (mx - mn < 0.01) mx = mn + 0.01;
        c.strokeStyle = "#7dffb2"; c.lineWidth = 3; c.beginPath(); log.forEach(([t, v], i) => { const x = 20 + (t - t0) / (t1 - t0) * (W - 40), y = H - 20 - (v - mn) / (mx - mn) * (H - 90); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
        txt(c, `t = ${(tp - (inj ? inj.t0 : 0)).toFixed(0)} с · ${(tp / tau()).toFixed(2)} τ`, 20, H - 12, { f: F(20, 600), c: "#86efac", b: "bottom" }); } });
  }
  function chartView() {
    const v = X.p.view, nm = (RTDR[X.p.reactor] || RTDR.cstr).n;
    if (v === "c") X.chartCfg({ x: "t, с", y: "κ, мСм/см", type: "line", xr: null, yr: null, series: [{ n: "Кондуктометр", c: "#2563eb" }], lines: [] });
    else X.chartCfg({ x: "θ = t/τ", y: v === "f" ? "F(θ)" : "E(θ) = τ·E(t)", type: "line", xr: [0, 3], yr: v === "f" ? [0, 1.05] : null, series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Идеал: " + nm.split(" (")[0].split(" 2")[0], c: "#94a3b8" }, { n: "N-цуваа (моментоор)", c: "#e11d48" }], lines: [{ x: 1, n: "θ = 1", c: "#cbd5e1" }] });
    X.plotClear(); plotMain();
  }
  function plotMain() {
    const v = X.p.view, tt = tau();
    if (v === "c") { X.plotSet(0, log.map(([t, k]) => [+t.toFixed(1), +k.toFixed(4)])); return; }
    const key = X.p.reactor, Nid = key === "cas3" ? 3 : key === "pfr" || key === "pack" ? 150 : 1, idl = [], fit = [];
    const Fi = (th, N) => { let s = 0, e0 = 0; const n = 60; for (let i = 1; i <= n; i++) { const a = th * i / n, e = Etis(a, N); s += (e + e0) / 2 * th / n; e0 = e; } return s; };
    for (let i = 1; i <= 90; i++) { const th = i / 30; idl.push([+th.toFixed(3), +(v === "f" ? (Nid === 1 ? 1 - Math.exp(-th) : Fi(th, Nid)) : Etis(th, Nid)).toFixed(4)]); if (res) fit.push([+th.toFixed(3), +(v === "f" ? Fi(th, Math.max(1, res.N)) : Etis(th, Math.max(1, res.N))).toFixed(4)]); }
    X.plotSet(1, idl); X.plotSet(2, fit);
    const r = res || analyse(); if (!r) { X.plotSet(0, []); return; }
    X.plotSet(0, (v === "f" ? r.Fp.map(([t, f]) => [t / tt, f]) : r.E.map(([t, e]) => [t / tt, e * tt])).filter((p, i) => i % 2 === 0 && p[0] <= 3).map(([a, b]) => [+a.toFixed(3), +b.toFixed(4)]));
  }
  function finish() {
    logOn = false; X.act("log", { on: false }); res = analyse(); if (!res) return X.note("Хангалттай өгөгдөл алга — импульс өгч бүртгэнэ үү", true);
    X.step(2); X.step(3); chartView(); report();
    X.note(`t_m = ${res.tm.toFixed(0)} с (τ = ${tau().toFixed(0)} с), σ² = ${res.s2.toFixed(0)} с², N = ${res.N.toFixed(2)}, Pe = ${res.Pe.toFixed(1)}` + (res.trunc ? " ⚠️ Сүүл тасарсан (< 4τ) — t_m, σ² дутуу гарна" : ""));
  }
  function report() {
    const r = res, p = preds(), tt = tau(); if (!r) return;
    const diag = r.dead > 0.08 ? `t<sub>m</sub> &lt; τ → <b>үхмэл эзлэхүүн ≈ ${(100 * r.dead).toFixed(0)} %</b> (V<sub>d</sub> = V·(1 − t<sub>m</sub>/τ))` : r.byp > 0.05 ? `эрт хурц оргил → <b>шууд гарц ≈ ${(100 * r.byp).toFixed(0)} %</b>` : "урсгалын бүтэц идеалд ойр";
    X.result(`${(RTDR[X.p.reactor] || RTDR.cstr).n}: τ = V/Q = ${tt.toFixed(0)} с, t<sub>m</sub> = <b>${r.tm.toFixed(0)} с</b>, σ² = ${r.s2.toFixed(0)} с², σ<sub>θ</sub>² = ${r.s2t.toFixed(3)} → <b>N = ${r.N.toFixed(2)}</b>, Pe = ${r.Pe.toFixed(1)}; ${diag}.` +
      ` Хувирал (2-р эрэмбэ, Da = kC₀τ = ${p.Da.toFixed(2)}): CSTR ${(100 * p.cstr).toFixed(1)} %, PFR ${(100 * p.pfr).toFixed(1)} %, N-цуваа ${p.tis != null ? (100 * p.tis).toFixed(1) : "—"} %, сегрегац ${p.seg != null ? (100 * p.seg).toFixed(1) : "—"} %` + (conv != null ? `; <b>хэмжсэн ${(100 * conv).toFixed(1)} %</b>.` : "."));
  }

  const I = {
    title: "Химийн реактор: байх хугацааны тархалт (RTD), цуваа савны загвар, CSTR ба PFR-ийн хувирал",
    goal: "Хутгуурт сав, цуваа 3 сав, хоолойн реакторт индикатор (давс/будаг)-ыг импульсээр оруулж гаралтын концентрацийг бичин <b>E(t), F(t) муруй, дундаж байх хугацаа, дисперс</b>-ийг тооцоолох; <b>цуваа савны тоо N</b> / дисперсийн тоогоор урсгалын бүтцийг (үхмэл бүс, шууд гарц) оношлох; 1-р эрэмбийн урвалын хувирлыг идеал загвар ба RTD-ээр таамаглаж хэмжилттэй харьцуулах.",
    kit: ["Хутгуурт реактор 2 л (CSTR), цуваа 3 × 0.7 л CSTR", "Хоолойн реактор (спираль 2 л, эсвэл насадкат)", "Перистальтик насос", "Кондуктометр бүртгэгчтэй", "Тариур (KCl 2 М)", "Термостат", "Этилацетат + NaOH (саванжих урвал) хувирал хэмжихэд"],
    theory: "<p><b>RTD:</b> E(t) = C(t)/∫C dt; F(t) = ∫E dt; дундаж t<sub>m</sub> = ∫t·E dt; дисперс σ² = ∫(t − t<sub>m</sub>)²·E dt; τ = V/Q. Алхмын хариунаас: t<sub>m</sub> = ∫(1 − F)dt.</p>" +
      "<p><b>Идеал:</b> CSTR — E = (1/τ)·e<sup>−t/τ</sup>; PFR — δ(t − τ). <b>Цуваа сав:</b> E(θ) = N·(Nθ)<sup>N−1</sup>·e<sup>−Nθ</sup>/(N − 1)!, N = t<sub>m</sub>²/σ². <b>Дисперсийн загвар (хаалттай):</b> σ²/t<sub>m</sub>² = 2/Pe − 2·(1 − e<sup>−Pe</sup>)/Pe².</p>" +
      "<p><b>Оношлогоо:</b> t<sub>m</sub> &lt; τ → үхмэл эзлэхүүн V<sub>d</sub> = V·(1 − t<sub>m</sub>/τ); эрт хурц оргил → шууд гарц; урт сүүл → зогсонги бүсийн удаан солилцоо. Импульсийг ≥ 4τ хүртэл бүртгэхгүй бол сүүл тасарч t<sub>m</sub>, σ² дутуу гарна.</p>" +
      "<p><b>1-р эрэмбийн хувирал:</b> CSTR X = kτ/(1 + kτ); PFR X = 1 − e<sup>−kτ</sup>; N сав X = 1 − (1 + kτ/N)<sup>−N</sup>; сегрегац X̄ = 1 − ∫e<sup>−kt</sup>·E(t)dt. <b>Саванжих урвал</b> (CH₃COOC₂H₅ + NaOH): k(25 °C) ≈ 0.11 л/(моль·с), E<sub>a</sub> ≈ 47 кЖ/моль — хоёрдугаар эрэмбэ; эквимолярт PFR X = k·C₀·τ/(1 + k·C₀·τ), CSTR: k·C₀·τ·(1 − X)² = X, сегрегац: X̄ = 1 − ∫E(t)/(1 + kC₀t)dt. Хувирлыг цахилгаан дамжуулалтаар (OH⁻ → CH₃COO⁻) хэмжинэ.</p>",
    safety: "NaOH идэмхий, этилацетат шатамхай — нүдний шил, бээлий, агааржуулалт; хутгуурын эргэх хэсэг; цахилгаан багажийг шингэнээс хол байлгах.",
    steps: ["Реакторын төрөл, зарцуулалтыг сонгож усны тогтвортой урсгал тогтооно", "Оролтод KCl-ийн импульс тарьж гаралтын цахилгаан дамжуулалтыг бичнэ", "C(t)-ээс E(t), tm, σ²-ийг тооцоолно", "N-ийг олж идеал загвартай харьцуулан үхмэл бүс/шууд гарцыг оношилно", "Урвалжуудыг өгч тогтвортой горимын хувирлыг хэмжинэ", "RTD-ээр таамагласан хувиралтай тулгана"],
    params: [
      { k: "reactor", n: "Реактор", opts: Object.keys(RTDR).map((k) => [k, RTDR[k].n]), v: "cstr" },
      { k: "Q", n: "Зарцуулалт Q", u: "мл/мин", min: 20, max: 400, step: 5, v: 100 },
      { k: "rpm", n: "Хутгуур", u: "эрг/мин", min: 0, max: 600, step: 10, v: 300 },
      { k: "tracer", n: "Индикатор", opts: [["pulse", "Импульс (5 мл KCl 2 М)"], ["step", "Алхам (KCl 0.01 М)"]], v: "pulse" },
      { k: "T", n: "Температур", u: "°C", min: 15, max: 50, step: 1, v: 25 },
      { k: "C0", n: "Урвалжийн C₀", u: "моль/л", min: 0.02, max: 0.1, step: 0.005, v: 0.05 },
      { k: "view", n: "График", opts: [["e", "E(θ) + загвар"], ["f", "F(θ)"], ["c", "κ(t) — түүхий өгөгдөл"]], v: "e" },
    ],
    actions: [{ k: "inj", n: "Индикатор тарих", pri: true, icon: "drop" }, { k: "log", n: "Бүртгэл эхлүүлэх / зогсоох", icon: "timer" }, { k: "feed", n: "Урвалж өгөх (хувирал)", icon: "flask" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "clr", n: "Цэвэрлэх", icon: "reset" }],
    chart: { x: "θ = t/τ", y: "E(θ) = τ·E(t)", type: "line", xr: [0, 3], series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Идеал", c: "#94a3b8" }, { n: "N-цуваа (моментоор)", c: "#e11d48" }] },
    cols: ["Реактор", "Q, мл/мин", "τ, с", "tm, с", "σ², с²", "N", "X хэмж., %", "X загвар, %"],
    view: { pos: [0, 5.2, 11.5], target: [0, 1.1, 0] },
    reset() { build(); log = []; base = null; res = null; feed = null; conv = null; logOn = false; selectUnit(); paint(); drawLog(); chartView(); X.result(null); X.act("log", { on: false }); setS(th.scr, `${X.p.T} °C`); },
    onParam(k) {
      if (k === "view") return chartView();
      if (k === "T") { setS(th.scr, `${X.p.T} °C`); conv = null; return; } if (k === "C0") { conv = null; return; }
      build(); log = []; base = null; res = null; conv = null; logOn = false; X.act("log", { on: false }); selectUnit(); paint(); chartView(); X.result(null); if (k === "Q" || k === "reactor") X.step(0);
    },
    onAction(k) {
      if (k === "inj") { if (inj) return X.note("Индикатор аль хэдийн өгсөн — «Цэвэрлэх»-ээр шинэчилнэ үү", true); if (!logOn) { logOn = true; logT0 = tp; X.act("log", { on: true }); base = kappa(); log = [[tp, base]]; } inj = { kind: X.p.tracer, t0: tp }; plume = 0.01; X.step(1); X.note(X.p.tracer === "pulse" ? `KCl 2 М, 5 мл импульс (t = 0). τ = ${tau().toFixed(0)} с — ≥ 4τ бүртгэнэ үү` : "Оролтыг KCl 0.01 М руу шилжүүлэв (алхам)"); }
      else if (k === "log") { if (logOn) finish(); else { logOn = true; X.act("log", { on: true }); if (!log.length) { logT0 = tp; base = kappa(); log = [[tp, base]]; } } }
      else if (k === "feed") { const kk = kOf(), C0 = +X.p.C0, x = clamp(rtdConv(net, kk, C0) + nz(0.005), 0, 1); feed = { t: 0, x, k0: 0.248 * C0 * 1000 / 2 }; X.step(4); X.note(`NaOH + этилацетат (C₀ = ${C0} М, ${X.p.T} °C, k = ${kk.toFixed(3)} л/(моль·с)) — тогтвортой горимыг хүлээнэ…`); }
      else if (k === "rec") { const p = preds(); if (!res) return X.note("Эхлээд RTD-г бүртгэж дуусгана уу", true); X.row([(RTDR[X.p.reactor] || RTDR.cstr).n.split(" (")[0], +X.p.Q, +tau().toFixed(0), +res.tm.toFixed(0), +res.s2.toFixed(0), +res.N.toFixed(2), conv != null ? +(100 * conv).toFixed(1) : "—", p.seg != null ? +(100 * p.seg).toFixed(1) : "—"]); recN++; X.step(5); report(); }
      else if (k === "clr") { build(); log = []; base = null; res = null; logOn = false; X.act("log", { on: false }); paint(); chartView(); X.result(null); }
    },
    tick(dt, t) {
      const tt = tau(), sp = 5 * tt / 30, dT = dt * sp; integrate(dT);
      if (logOn) { const iv = tt / 80, k = kappa() * (1 + nz(0.005)) + 0.001 * ((tp - logT0) / tt); if (!log.length || tp - log[log.length - 1][0] >= iv) { log.push([tp, k]); if (log.length > 700) log.shift(); } if (inj && tp - inj.t0 > 6 * tt) { finish(); X.note("6τ хүрэв — бүртгэл автоматаар зогсов"); } }
      if (feed) { feed.t += dt; if (feed.t > 3) { conv = feed.x; feed = null; X.note(`Тогтвортой хувирал (кондуктометрээр): X = ${(100 * conv).toFixed(1)} %`); report(); } }
      imp.rotation.y += dt * +X.p.rpm / 60 * TAU * 0.25; cas.forEach((o) => (o.sh.rotation.y += dt * +X.p.rpm / 60 * TAU * 0.25)); rot.rotation.y += dt * +X.p.Q / 60;
      if (plume > 0) { plume += dt * (0.4 + +X.p.rpm / 300); const s = 0.1 + plume * 0.5; plu.scale.setScalar(Math.min(0.7, s)); plM.opacity = (X.p.reactor === "cstr" || X.p.reactor === "dead" || X.p.reactor === "byp") ? Math.max(0, 0.7 - plume * 0.35) : 0; if (plume > 2.2) { plume = 0; plM.opacity = 0; } }
      plg.position.x = inj && inj.kind === "pulse" ? Math.min(0.5, (tp - inj.t0) / tt * 20) : 0; syrL.scale.y = inj && inj.kind === "pulse" ? Math.max(0.05, 1 - Math.min(1, (tp - inj.t0) / tt * 40)) : 1;
      if (g5(dt)) { paint(); drawLog(); if (logOn && X.p.view === "c") plotMain(); setL(lblU, `${(RTDR[X.p.reactor] || RTDR.cstr).n} · τ = ${tt.toFixed(0)} с`); setL(lblK, `κ ${kappa().toFixed(3)} мСм/см`); }
    },
    read() {
      const tt = tau(), p = preds(), r = res;
      return [["κ (одоо)", kappa().toFixed(3), "мСм/см"], ["τ = V/Q", tt.toFixed(0), "с"], ["t (импульсээс)", inj ? (tp - inj.t0).toFixed(0) + ` (${((tp - inj.t0) / tt).toFixed(2)} τ)` : "—", "с"], ["t_m", r ? r.tm.toFixed(0) : "—", "с"], ["σ²", r ? r.s2.toFixed(0) : "—", "с²"], ["N / Pe", r ? `${r.N.toFixed(2)} / ${r.Pe.toFixed(1)}` : "—"],
        ["Үхмэл эзлэхүүн", r ? (100 * r.dead).toFixed(0) : "—", "%"], ["Шууд гарц", r ? (100 * r.byp).toFixed(0) : "—", "%"], ["X хэмжсэн", conv != null ? (100 * conv).toFixed(1) : feed ? "…" : "—", "%"],
        ["X: CSTR / PFR", `${(100 * p.cstr).toFixed(1)} / ${(100 * p.pfr).toFixed(1)}`, "%"], ["X: N-цуваа / сегрегац", `${p.tis != null ? (100 * p.tis).toFixed(1) : "—"} / ${p.seg != null ? (100 * p.seg).toFixed(1) : "—"}`, "%"], ["Da = kC₀τ", p.Da.toFixed(2)]];
    },
    busy: () => logOn || !!feed,
    snap: () => ({ log, inj, base, tp, conv, logOn, C, Cd }),
    load(s) { if (!s) return; build(); log = s.log || []; inj = s.inj || null; base = s.base ?? null; tp = s.tp || 0; conv = s.conv ?? null; logOn = !!s.logOn; if (Array.isArray(s.C) && s.C.length === net.n) C = s.C; Cd = s.Cd || 0; res = !logOn && inj ? analyse() : null; selectUnit(); paint(); chartView(); report(); },
  };
  return I;
};

/* ======================= ctrl — Зуухны гаралтын T-ийн контур: таних, ПИД, каскад, feedforward, SIS ======================= */
MODES.ctrl = (X) => {
  const RN = rng(hashS("ctrl")), nz = (sd) => gss(RN) * sd, g4 = gate(4), H = 0.1, NB = 250, KP = 2.2, TAUP = 90, KD = -1.5, TAUD = 60, HH = 480;
  let S = null, tr = null, prev = [], ident = null, idRun = null, ev = null, tune = "Анхны (гар)";
  const DIST = { fp: "Түлшний даралт −10 %", feed: "Тэжээл +10 %", tin: "Тэжээлийн T −15 °C" };
  function init() {
    S = { t: 0, op: 55, xc: 55, xs: 55, x: 55, Ff: 55, buf: new Array(NB).fill(55), bi: 0, yf: 0, yd: 0, yT: 0, Fd: 100, FdT: 100, Pf: 1, dTin: 0, tcA: 350, sk: [397, 397, 397], drift: 0, I: 55, If: 55, dpv: 0, pvPrev: 350, pv: 350, spA: +X.p.sp, ffz: 0, sis: "run", cause: "", purge: 0, flame: 1, dist: false, Tout: 350, skin: 397, votes: 0, mode: X.p.mode };
    tr = { pv: [], sp: [], op: [], ff: [], xv: [], t0: 0, last: -1 }; prev = []; ev = null; idRun = null;
  }
  const fChar = (x) => { x = clamp(x / 100, 0, 1); return X.p.valve === "eq" ? 50 ** (x - 1) - 0.02 * (1 - x) : x; };
  function trip(cause) { if (S.sis !== "run") return; S.sis = "trip"; S.cause = cause; S.op = 0; S.I = 0; if (X.p.mode !== "man") X.setParam("mode", "man"); X.note("⛔ SIS: " + cause + " → SDV хаагдав (түлш таслагдсан)", true); finishEv(); X.step(5); }
  function stepP() {
    const p = X.p, nzl = +p.noise * 0.3, on = S.sis === "run" && S.flame > 0.5;
    S.Fd += (S.FdT - S.Fd) * (1 - Math.exp(-H / 3));
    // хэмжилт: TT-101A (удирдлагын), шуугиан + гэмтэл
    if (p.fault === "drift") S.drift += 0.03 * H; else S.drift = 0;
    const pv = S.tcA + S.drift + nz(nzl); S.pv = pv;
    const Kc = +p.Kc, Ti = +p.Ti, Td = +p.Td, e = S.spA - pv, dpv = (pv - S.pvPrev) / H; S.pvPrev = pv; S.dpv += (dpv - S.dpv) * 0.08;
    const raw = (1.5 * (S.Fd - 100) - S.dTin) / KP; S.ffz += (raw - S.ffz) * H / 60; const ff = p.ff ? 1.5 * raw - 0.5 * S.ffz : 0;
    let out;
    if (!on) { out = 0; S.op = 0; S.I = 0; }
    else if (p.mode === "man") { out = S.op; S.I = out - Kc * e - ff; }
    else { const u = Kc * e + S.I - Kc * Td * S.dpv + ff, uc = clamp(u, 0, 100); if (u === uc || (u > 100 && e < 0) || (u < 0 && e > 0)) S.I += Kc / Ti * e * H; S.I = clamp(S.I, -60, 160); out = uc; S.op = out; }
    // каскад: дотоод FIC-102 (PI, Kc 0.6, Ti 2.5 с) түлшний зарцуулалтыг барина
    if (on && p.mode === "casc") { const ef = out - (S.Ff + nz(0.15)); S.If = clamp(S.If + 0.6 / 2.5 * ef * H, 0, 100); S.xc = clamp(0.6 * ef + S.If, 0, 100); }
    else { S.xc = on ? out : 0; S.If = S.x; }
    // хавхлага: стикшн (dead band → үсрэлт), позиционер τ 0.8 с
    const st = +p.stic; if (st <= 0 || Math.abs(S.xc - S.xs) > st || !on) S.xs = S.xc; S.x += (S.xs - S.x) * (1 - Math.exp(-H / 0.8));
    const FfSS = on ? 100 * fChar(S.x) * Math.sqrt(S.Pf) : 0; S.Ff += (FfSS - S.Ff) * (1 - Math.exp(-H / 2));
    const del = S.buf[S.bi]; S.buf[S.bi] = S.Ff; S.bi = (S.bi + 1) % NB;
    S.yf += (KP * (del - 55) - S.yf) * (1 - Math.exp(-H / TAUP)); S.yd += (KD * (S.Fd - 100) - S.yd) * (1 - Math.exp(-H / TAUD)); S.yT += (S.dTin - S.yT) * (1 - Math.exp(-H / TAUD));
    S.Tout = 350 + S.yf + S.yd + S.yT; S.tcA += (S.Tout - S.tcA) * (1 - Math.exp(-H / 8));
    S.skin = S.Tout + 0.85 * S.Ff * (100 / Math.max(S.Fd, 5)) ** 0.6;
    for (let i = 0; i < 3; i++) S.sk[i] += (S.skin - S.sk[i]) * (1 - Math.exp(-H / 8));
    const skM = S.sk.map((v, i) => p.fault === "fail" && i === 1 ? 1250 : v + nz(nzl)); S.skM = skM; S.votes = skM.filter((v) => v > HH).length;
    if (S.sis === "run") { if (S.Fd < 40) trip("Тэжээлийн зарцуулалт LL (FT-100, 2oo3)"); else if (S.votes >= 2) trip(`Хоолойн хананы T HH > ${HH} °C (TT-102, 2oo3)`); else if (S.flame < 0.5) trip("Дөл унтарсан (дөл мэдрэгч BS-101)"); else if (S.Pf < 0.7) trip("Түлшний даралт LL (PT-103)"); }
    else if (S.sis === "purge") { S.purge -= H; if (S.purge <= 0 && S.Fd > 80) { S.sis = "run"; S.flame = 1; S.op = 40; S.I = 40; X.note("Үлээлгэлт дууслаа — шатаагч асав (гар горим, OP 40 %). Контурыг автомат руу шилжүүлнэ үү"); } }
    S.t += H;
    // үйл явдлын үзүүлэлт
    if (ev) { const ee = S.spA - pv, band = Math.max(1, 0.02 * Math.abs(ev.dsp || 0)); ev.iae += Math.abs(ee) * H; ev.maxDev = Math.max(ev.maxDev, Math.abs(ee)); if (ev.dsp) ev.over = Math.max(ev.over, (pv - S.spA) * Math.sign(ev.dsp)); if (Math.abs(ee) > band) ev.lastOut = S.t - ev.t0; if (S.t - ev.t0 >= 600) finishEv(); }
    if (idRun) { if (Math.round(S.t * 10) % 5 === 0) idRun.pts.push([S.t - idRun.t0, S.tcA + S.drift]); if (S.t - idRun.t0 >= 600) identify(); }
    if (S.t - tr.last >= 1) { tr.last = S.t; const x = +(S.t - tr.t0).toFixed(1); tr.pv.push([x, +pv.toFixed(2)]); tr.sp.push([x, S.spA]); tr.op.push([x, +S.op.toFixed(2)]); tr.ff.push([x, +S.Ff.toFixed(2)]); tr.xv.push([x, +S.x.toFixed(2)]); for (const k of ["pv", "sp", "op", "ff", "xv"]) if (tr[k].length > 600) tr[k].shift(); }
  }
  function newEv(type, dsp) { finishEv(); prev = tr.pv.slice(); tr = { pv: [], sp: [], op: [], ff: [], xv: [], t0: S.t, last: -1 }; ev = type ? { type, t0: S.t, dsp, iae: 0, maxDev: 0, over: 0, lastOut: 0, tune, Kc: +X.p.Kc, Ti: +X.p.Ti, Td: +X.p.Td, mode: X.p.mode } : null; X.chartCfg({ lines: [] }); }
  function finishEv() {
    if (!ev) return; const e = ev; ev = null; if (e.mode === "man" || S.t - e.t0 < 60) return;
    const ov = e.dsp ? 100 * Math.max(0, e.over) / Math.abs(e.dsp) : null;
    X.row([`${e.tune} · ${e.type === "sp" ? "SP алхам" : "эвдрэл: " + e.type}${e.mode === "casc" ? " (каскад)" : ""}${X.p.ff ? " +FF" : ""}`, +e.Kc.toFixed(2), +e.Ti.toFixed(0), +e.Td.toFixed(1), ov != null ? +ov.toFixed(1) : `Δmax ${e.maxDev.toFixed(1)} °C`, +e.lastOut.toFixed(0), +e.iae.toFixed(0)]);
    X.step(2); if (e.mode === "casc" && e.type === DIST.fp) X.step(3); if (X.p.ff && e.type !== "sp") X.step(4); report(e, ov);
  }
  function identify() {
    const r = idRun; idRun = null; const pts = r.pts, n = pts.length; if (n < 20) return;
    const sm = pts.map((p, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) { s += pts[j][1]; c++; } return [p[0], s / c]; });
    const yEnd = sm.slice(-40).reduce((s, p) => s + p[1], 0) / 40, dy = yEnd - r.pv0, du = r.du; if (Math.abs(dy) < 0.5) return X.note("Хариу хэт бага — таних боломжгүй", true);
    const cross = (f) => { const y = r.pv0 + f * dy; for (let i = 1; i < n; i++) if ((sm[i][1] - y) * Math.sign(dy) >= 0) { const a = sm[i - 1], b = sm[i]; return a[0] + (y - a[1]) / ((b[1] - a[1]) || 1e-9) * (b[0] - a[0]); } return null; };
    const t28 = cross(0.283), t63 = cross(0.632); if (t28 == null || t63 == null) return;
    const tau = 1.5 * (t63 - t28), th = Math.max(1, t63 - tau), K = dy / du;
    ident = { K, tau, th, t28, t63, y28: r.pv0 + 0.283 * dy, y63: r.pv0 + 0.632 * dy };
    X.chartCfg({ lines: [{ x: +t28.toFixed(1), n: "t₂₈", c: "#f59e0b" }, { x: +t63.toFixed(1), n: "t₆₃", c: "#e11d48" }, { y: +ident.y28.toFixed(2), n: "28.3 %", c: "#f59e0b" }, { y: +ident.y63.toFixed(2), n: "63.2 %", c: "#e11d48" }] });
    X.step(1); X.note(`FOPDT: K = ${K.toFixed(2)} °C/%, τ = ${tau.toFixed(0)} с, θ = ${th.toFixed(0)} с (θ/τ = ${(th / tau).toFixed(2)})`);
    X.result(`Шатлалт туршилт (ΔOP = ${du.toFixed(1)} %): t₂₈ = ${t28.toFixed(0)} с, t₆₃ = ${t63.toFixed(0)} с → <b>K = ${K.toFixed(2)} °C/%</b>, <b>τ = 1.5·(t₆₃ − t₂₈) = ${tau.toFixed(0)} с</b>, <b>θ = t₆₃ − τ = ${th.toFixed(0)} с</b>. Жинхэнэ: K = ${X.p.valve === "eq" ? "≈ " + (KP * Math.log(50) * fChar(S.x)).toFixed(1) + " (тэнцүү-% хавхлагын ажлын цэгт)" : KP}, τ = ${TAUP} с, θ = ${25} с — термопарын 8 с хоцрол θ, τ-г бага зэрэг өсгөнө.`);
  }
  function apply(kind) {
    const id = ident || { K: KP, tau: TAUP, th: 25 }; if (!ident) X.note("Таних туршилт хийгээгүй — нэрлэсэн загвараар (K 2.2, τ 90, θ 25)", true);
    let Kc, Ti, Td; if (kind === "zn") { Kc = 1.2 * id.tau / (id.K * id.th); Ti = 2 * id.th; Td = 0.5 * id.th; tune = "Z–N ПИД"; }
    else { const lam = +X.p.lam * id.th; Kc = id.tau / (id.K * (lam + id.th)); Ti = id.tau; Td = 0; tune = `IMC λ = ${X.p.lam}θ`; }
    X.setParam("Kc", +clamp(Kc, 0.1, 10).toFixed(2)); X.setParam("Ti", +clamp(Ti, 5, 600).toFixed(0)); X.setParam("Td", +clamp(Td, 0, 60).toFixed(1));
    X.note(`${tune}: Kc = ${Kc.toFixed(2)} %/°C, Ti = ${Ti.toFixed(0)} с, Td = ${Td.toFixed(1)} с` + (kind === "zn" ? ` (PI: Kc = ${(0.9 * id.tau / (id.K * id.th)).toFixed(2)}, Ti = ${(3.33 * id.th).toFixed(0)} с)` : "")); X.step(2);
  }
  function report(e, ov) {
    X.result(`<b>${e.tune}</b> (${e.mode === "casc" ? "каскад" : "энгийн"}${X.p.ff ? " + feedforward" : ""}): ${e.type === "sp" ? "SP алхам" : "эвдрэл «" + e.type + "»"} — IAE = <b>${e.iae.toFixed(0)} °C·с</b>, ${ov != null ? `хэтрэлт ${ov.toFixed(1)} %` : `хамгийн их хазайлт ${e.maxDev.toFixed(1)} °C`}, тогтворжих хугацаа (±2 % / ±1 °C) ${e.lastOut.toFixed(0)} с. θ/τ ≈ ${(25 / 90).toFixed(2)} — хоцрол хатуу тохируулгыг хязгаарлана.` + (+X.p.stic > 0 ? ` Стикшн ${X.p.stic} % → хязгаарын хэлбэлзэл (limit cycle).` : ""));
  }

  /* ---- 3D ---- */
  const HX = -1.6, HZ = -0.6, hz = new T.Group(); X.add(hz, HX, 0, HZ);
  hz.add(X.box(2.8, 0.12, 2.0, "#334155", { m: 0.4 }));
  const back = X.box(2.8, 3.4, 0.1, "#9ca3af", { m: 0.5, r: 0.45 }); back.position.set(0, 0.1, -0.95); hz.add(back);
  [-1, 1].forEach((s) => { const w = X.box(0.1, 3.4, 2.0, "#9ca3af", { m: 0.5, r: 0.45 }); w.position.set(s * 1.35, 0.1, 0); hz.add(w); const rf = X.box(0.05, 3.3, 1.9, "#b45309", { r: 0.95 }); rf.position.set(s * 1.28, 0.12, 0); hz.add(rf); });
  const roof = X.box(2.9, 0.15, 2.1, "#64748b", { m: 0.5 }); roof.position.y = 3.5; hz.add(roof); const cv = X.box(1.6, 1.0, 1.2, "#64748b", { m: 0.5 }); cv.position.y = 3.65; hz.add(cv);
  const stk = X.cyl(0.22, 0.26, 3.0, "#6b7280", { m: 0.5 }); stk.position.y = 4.65; hz.add(stk);
  const win = X.box(2.6, 3.2, 0.02, own(X, "#fed7aa", { op: 0.1, r: 0.05 })); win.position.set(0, 0.15, 1.0); win.renderOrder = 2; hz.add(win);
  const coilM = own(X, "#9ca3af", { m: 0.6, r: 0.35, e: "#ff4d1a", ei: 0 }); [-1, 1].forEach((s) => { for (let i = 0; i < 7; i++) { const c2 = X.cyl(0.06, 0.06, 3.0, coilM, { seg: 10 }); c2.position.set(s * 1.05, 0.25, -0.75 + i * 0.25); hz.add(c2); } });
  const fl = flame(X, { s: 2.0 }); fl.g.position.set(0, 0.2, 0); hz.add(fl.g); const brn = X.cyl(0.2, 0.25, 0.14, "#1f2937", { m: 0.5 }); brn.position.y = 0.1; hz.add(brn);
  const fireL = new T.PointLight(0xff8a3d, 0, 6, 2); fireL.position.set(0, 1.2, 0.2); hz.add(fireL);
  const scan = X.cyl(0.07, 0.09, 0.35, "#facc15"); scan.rotation.z = Math.PI / 2; scan.position.set(1.55, 0.5, 0.6); hz.add(scan); X.tag(scan, "Дөл мэдрэгч BS-101 (УЯ/ИУ)");
  X.tag(hz, "Галлагаат зуух H-101: змеевик, шатаагч — гаралтын T (TIC-101)");
  const pp = pump(X, { s: 0.9 }); X.add(pp.g, -5.4, 0, 0.6); X.tag(pp.g, "Тэжээлийн насос P-100 (FT-100)");
  pipeRun(X, [[-4.55, 0.75, 0.6], [-3.6, 0.75, 0.6], [-3.6, 3.85, HZ], [HX - 0.8, 3.85, HZ]], 0.08, "#94a3b8");
  pipeRun(X, [[HX + 0.8, 3.85, HZ], [0.6, 3.85, HZ], [0.6, 2.4, HZ], [2.6, 2.4, HZ]], 0.08, "#94a3b8");
  const tts = [0, 1, 2].map((i) => { const b = X.rbox(0.22, 0.26, 0.16, 0.03, "#2563eb", { r: 0.4 }); X.add(b, 1.1 + i * 0.45, 2.55, HZ + 0.12); const t = X.text(`TT-${i ? "102" + "ABC"[i] : "101A"}`, { w: 0.5, size: 40, color: "#111827", bg: "#e0f2fe" }); t.position.set(1.1 + i * 0.45, 2.95, HZ + 0.2); X.g.add(t); X.tag(b, i ? `TT-102${"ABC"[i]} — хананы T (SIS 2oo3)` : "TT-101A — гаралтын T (удирдлагын)"); return b; });
  // түлшний хийн шугам: PT → SDV → удирдах хавхлага → FT → шатаагч
  const FZ = 1.5; pipeRun(X, [[5.2, 0.5, FZ], [-0.6, 0.5, FZ]], 0.06, "#facc15"); pipeRun(X, [[HX + 0.9, 0.5, FZ], [HX, 0.5, FZ], [HX, 0.25, HZ + 0.3]], 0.06, "#facc15"); pipeRun(X, [[-0.6, 0.5, FZ], [HX + 0.9, 0.5, FZ]], 0.06, "#facc15");
  const pt = gauge(X, { r: 0.2, min: 0, max: 400, unit: "кПа", label: "PT-103" }); X.add(pt.g, 4.6, 0.95, FZ); X.tag(pt.g, "PT-103 — түлшний хийн даралт");
  const sdv = new T.Group(); X.add(sdv, 3.6, 0.5, FZ); const sb = X.sphere(0.16, "#475569", { m: 0.5 }); sdv.add(sb); const sact = X.box(0.32, 0.3, 0.3, "#facc15"); sact.position.y = 0.2; sdv.add(sact); const hnd = X.box(0.04, 0.04, 0.42, "#dc2626"); hnd.position.y = 0.52; sdv.add(hnd); X.tag(sdv, "SDV-104 таслах хавхлага (энерги тасрахад хаагдана)");
  const cvv = cvalve(X, { s: 1.1 }); X.add(cvv.g, 1.8, 0.5, FZ); X.tag(cvv.g, "Түлшний удирдах хавхлага FV-102 (позиционертэй) — иш хөдөлнө");
  const ft = X.rbox(0.3, 0.3, 0.2, 0.04, "#16a34a"); X.add(ft, 0.4, 0.62, FZ); X.tag(ft, "FT-102 — түлшний зарцуулалт (каскадын дотоод контур)");
  // удирдлагын ширээ, SIS шкаф
  const desk = X.rbox(3.6, 0.9, 1.2, 0.05, "#475569", { r: 0.5 }); X.add(desk, 3.6, 0, -2.0); const mon = X.monitor({ w: 3.4, h: 2.1 }); X.add(mon.g, 3.6, 0.9, -2.2); X.tag(mon.g, "DCS: TIC-101 / FIC-102 нүүрэн самбар, тренд");
  const cab = X.rbox(1.3, 2.8, 0.7, 0.05, "#e5e7eb", { r: 0.5 }); X.add(cab, 6.4, 0, -1.6); X.tag(cab, "Аюулгүйн PLC (SIS, 2oo3 санал)");
  const vl = [0, 1, 2].map((i) => { const l = lamp(X, 0.08, "#ef4444"); l.m.position.set(6.0 + i * 0.4, 2.3, -1.22); X.g.add(l.m); return l; });
  const runL = lamp(X, 0.08, "#22c55e"); runL.m.position.set(6.2, 1.9, -1.22); X.g.add(runL.m); const purL = lamp(X, 0.08, "#f59e0b"); purL.m.position.set(6.6, 1.9, -1.22); X.g.add(purL.m);
  const esdB = X.cyl(0.18, 0.2, 0.14, own(X, "#dc2626", { r: 0.4 })); esdB.rotation.x = Math.PI / 2; esdB.position.set(6.4, 1.3, -1.2); X.g.add(esdB); const esdR = X.cyl(0.26, 0.26, 0.04, "#facc15"); esdR.rotation.x = Math.PI / 2; esdR.position.set(6.4, 1.3, -1.25); X.g.add(esdR);
  X.tag(esdB, "ESD — яаралтай зогсоох товч (дарж туршина)", () => { trip("Гар ESD товч"); });
  const fo = X.screen(1.0, 0.35, { px: 360, bg: "#111827", fg: "#fca5a5" }); fo.mesh.position.set(6.4, 0.75, -1.24); X.g.add(fo.mesh);
  const lblH = X.label("", [HX, 5.0, HZ + 0.6]);

  function drawMon() {
    const c = mon.ctx, W = mon.W, Hh = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, Hh);
    const fp = (x, y, tag, pv, sp, op, md, u) => { rr(c, x, y, 230, 250, 10); c.fillStyle = "#111827"; c.fill(); c.strokeStyle = "#334155"; c.lineWidth = 2; c.stroke();
      txt(c, tag, x + 115, y + 24, { f: F(22, 800), c: "#e2e8f0", a: "center" }); txt(c, "PV", x + 14, y + 64, { f: F(17, 700), c: "#94a3b8" }); txt(c, pv, x + 216, y + 64, { f: MONO(26), c: "#7dd3fc", a: "right" });
      txt(c, "SP", x + 14, y + 104, { f: F(17, 700), c: "#94a3b8" }); txt(c, sp, x + 216, y + 104, { f: MONO(24), c: "#fbbf24", a: "right" }); txt(c, "OUT", x + 14, y + 144, { f: F(17, 700), c: "#94a3b8" }); txt(c, op, x + 216, y + 144, { f: MONO(24), c: "#86efac", a: "right" });
      c.fillStyle = md === "MAN" ? "#f59e0b" : md === "CAS" ? "#a78bfa" : "#22c55e"; rr(c, x + 70, y + 176, 90, 34, 8); c.fill(); txt(c, md, x + 115, y + 193, { f: F(18, 800), c: "#0b1020", a: "center" }); txt(c, u, x + 115, y + 230, { f: F(15, 600), c: "#64748b", a: "center" }); };
    const md = S.sis !== "run" ? "MAN" : X.p.mode === "man" ? "MAN" : X.p.mode === "casc" ? "CAS" : "AUTO";
    fp(14, 14, "TIC-101", nf(S.pv, 1), nf(S.spA, 1), nf(S.op, 1) + " %", md, "°C · зуухны гаралт"); fp(258, 14, "FIC-102", nf(S.Ff, 1) + " %", X.p.mode === "casc" ? nf(S.op, 1) + " %" : "—", nf(S.xc, 1) + " %", X.p.mode === "casc" && S.sis === "run" ? "AUTO" : "MAN", "түлшний хий");
    const gx = 505, gw = W - gx - 14, gy = 14, gh = 250; c.fillStyle = "#0f172a"; c.fillRect(gx, gy, gw, gh); const P = tr.pv.slice(-300);
    if (P.length > 2) { let a = Infinity, b = -Infinity; for (const p of P) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } a = Math.min(a, S.spA) - 2; b = Math.max(b, S.spA) + 2; const x0 = P[0][0], x1 = P[P.length - 1][0] || x0 + 1, sx = (v) => gx + (v - x0) / Math.max(1, x1 - x0) * gw, sy = (v) => gy + gh - (v - a) / (b - a) * gh;
      c.strokeStyle = "#fbbf24"; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(gx, sy(S.spA)); c.lineTo(gx + gw, sy(S.spA)); c.stroke(); c.setLineDash([]); c.strokeStyle = "#7dd3fc"; c.lineWidth = 2.5; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    txt(c, "Тренд TIC-101", gx + 8, gy + 16, { f: F(16, 700), c: "#94a3b8" });
    const st = S.sis === "run" ? "SIS: ХЭВИЙН" : S.sis === "trip" ? "SIS: TRIP — " + S.cause : `SIS: ҮЛЭЭЛГЭЛТ ${Math.max(0, S.purge).toFixed(0)} с`;
    txt(c, st.slice(0, 64), 20, 300, { f: F(22, 800), c: S.sis === "run" ? "#4ade80" : "#f87171" });
    txt(c, `Тэжээл ${nf(S.Fd, 0)} % · Хананы T ${nf(S.skin, 0)} °C (HH ${HH}) · саналууд ${S.votes}/3 · Pтүлш ${nf(S.Pf * 100, 0)} %`, 20, 340, { f: F(18, 600), c: "#cbd5e1" });
    txt(c, ident ? `FOPDT: K ${ident.K.toFixed(2)} · τ ${ident.tau.toFixed(0)} с · θ ${ident.th.toFixed(0)} с` : "FOPDT: таниагүй", 20, 376, { f: F(18, 600), c: "#a5b4fc" });
    txt(c, ev ? `IAE ${ev.iae.toFixed(0)} °C·с · ${(S.t - ev.t0).toFixed(0)}/600 с` : "", W - 20, 376, { f: MONO(18), c: "#e2e8f0", a: "right" });
    mon.refresh();
  }
  function chartView() {
    if (X.p.view === "op") X.chartCfg({ x: "t (үйл явдлаас), с", y: "%", type: "line", xr: null, yr: [0, 100], series: [{ n: "OP (TIC)", c: "#16a34a" }, { n: "Түлш FT-102", c: "#f59e0b" }, { n: "Хавхлага", c: "#7c3aed" }] });
    else X.chartCfg({ x: "t (үйл явдлаас), с", y: "T, °C", type: "line", xr: null, yr: null, series: [{ n: "PV (TT-101A)", c: "#2563eb" }, { n: "SP", c: "#f59e0b" }, { n: "Өмнөх ажил", c: "#cbd5e1" }] });
    X.plotClear(); plotMain();
  }
  function plotMain() { if (X.p.view === "op") { X.plotSet(0, tr.op); X.plotSet(1, tr.ff); X.plotSet(2, tr.xv); } else { X.plotSet(0, tr.pv); X.plotSet(1, tr.sp); X.plotSet(2, prev); } }

  const I = {
    title: "Үйлдвэрийн автомат удирдлага: зуухны гаралтын температурын контур — таних, тохируулах, каскад, түгжээ (ESD)",
    goal: "Галлагаат зуухны гаралтын температурын контурт <b>шатлалт туршилт</b> хийж процессыг FOPDT загвараар (K, τ, θ) таних; <b>Циглер–Никольс, IMC (лямбда)</b> аргаар ПИД-ийг тохируулж IAE, хэтрэлтийг харьцуулах; түлшний хийн зарцуулалтын <b>каскад</b>, тэжээлийн зарцуулалтаас <b>урьдчилсан (feedforward)</b> нөхөлт нэмж эвдрэлд тэсвэрлэхийг сайжруулах; удирдах хавхлагын шинж ба <b>аюулгүйн түгжээ (SIS)</b>-ний логикийг шалгах.",
    kit: ["Процессын зуухны загвар (шатаагч, змеевик)", "Термопар (TT), зарцуулалт хэмжүүр (FT) тэжээл ба түлшинд, даралт (PT)", "Пневматик удирдах хавхлага (позиционертэй)", "DCS контроллерийн дэлгэц (TIC, FIC нүүрэн самбар, тренд)", "Аюулгүйн PLC (2oo3), гал мэдрэгч, таслах хавхлага", "P&ID зураг"],
    theory: "<p><b>FOPDT:</b> G(s) = K·e<sup>−θs</sup>/(τs + 1). Хоёр цэгийн арга: τ = 1.5·(t<sub>63</sub> − t<sub>28</sub>), θ = t<sub>63</sub> − τ, K = Δy/Δu.</p>" +
      "<p><b>Циглер–Никольс (нээлттэй):</b> PI — K<sub>c</sub> = 0.9τ/(Kθ), T<sub>i</sub> = 3.33θ; ПИД — K<sub>c</sub> = 1.2τ/(Kθ), T<sub>i</sub> = 2θ, T<sub>d</sub> = 0.5θ. <b>IMC/лямбда PI:</b> K<sub>c</sub> = τ/(K·(λ + θ)), T<sub>i</sub> = τ (λ ≈ 1–3θ). <b>ПИД (ISA):</b> u = K<sub>c</sub>·[e + (1/T<sub>i</sub>)∫e dt + T<sub>d</sub>·de/dt]; интегралын ханалтаас хамгаалалт (anti-windup). Үзүүлэлт: IAE = ∫|e|dt, хэтрэлт %, ±2 % тогтворжих хугацаа, унтралтын харьцаа.</p>" +
      "<p><b>Каскад:</b> дотоод FIC (хурдан, τ ≈ 2 с) түлшний даралтын эвдрэлийг TIC мэдрэхээс өмнө залруулна; эхлээд дотоод контурыг тохируулна. <b>Feedforward:</b> Δтүлш = (m<sub>тэжээл</sub>·c<sub>p</sub>·ΔT)/(η·LHV), lead-lag-тай. <b>Хавхлага:</b> Q = C<sub>v</sub>·f(x)·√(Δp/SG); шугаман f = x; тэнцүү-% f = R<sup>x − 1</sup> (R = 50); суурилуулсан шинж; стикшн → хязгаарын хэлбэлзэл.</p>" +
      "<p><b>SIS:</b> тэжээл LL, хоолойн хананы T HH, дөл унтрах, түлшний даралт LL → SDV хаана (энерги тасрахад хаагдах, de-energise-to-trip); 2oo3 санал — PFD ≈ 3·(λ·TI/2)², нэг мэдрэгч гэмтэхэд хуурамч зогсолт гаргахгүй (SIL — чанарын үнэлгээ).</p>",
    safety: "Зуухыг асаахын өмнө үлээлгэх (purge); түгжээг тойрч гарах (bypass) зөвхөн зөвшөөрлөөр; гар горимоос автомат руу цохилтгүй шилжих; дохиоллын хязгаарыг унтраахгүй.",
    steps: ["Контурыг гар горимд оруулж түлшний хавхлагад 5 % шатлал өгч хариуг бичнэ", "t28, t63-аас K, τ, θ-г тодорхойлно", "Z–N ба IMC тохиргоог оруулж тогтоосон утгын өөрчлөлт, эвдрэлийн хариуг харьцуулна", "Каскадыг идэвхжүүлж түлшний даралтын эвдрэлийг давтана", "Тэжээлийн зарцуулалтаас урьдчилсан нөхөлт нэмнэ", "Түгжээний туршилт: тэжээл тасрах, дөл унтрахад ESD ажиллахыг шалгана"],
    params: [
      { k: "mode", n: "Горим", opts: [["man", "Гар (manual)"], ["auto", "Автомат"], ["casc", "Каскад (TIC → FIC)"]], v: "man" },
      { k: "Kc", n: "Kc", u: "%/°C", min: 0.1, max: 10, step: 0.01, v: 1 },
      { k: "Ti", n: "Ti", u: "с", min: 5, max: 600, step: 1, v: 120 },
      { k: "Td", n: "Td", u: "с", min: 0, max: 60, step: 0.5, v: 0 },
      { k: "sp", n: "Тогтоосон утга SP", u: "°C", min: 300, max: 380, step: 1, v: 350 },
      { k: "valve", n: "Хавхлагын шинж", opts: [["lin", "Шугаман"], ["eq", "Тэнцүү-% (R = 50)"]], v: "lin" },
      { k: "stic", n: "Хавхлагын стикшн", u: "%", min: 0, max: 5, step: 0.1, v: 0 },
      { k: "lam", n: "λ хүчин зүйл (λ = k·θ)", min: 1, max: 3, step: 0.1, v: 2 },
      { k: "ff", n: "Feedforward (тэжээлээс)", bool: true, v: false },
      { k: "dist", n: "Эвдрэл", opts: Object.keys(DIST).map((k) => [k, DIST[k]]), v: "fp" },
      { k: "fault", n: "Мэдрэгчийн гэмтэл", opts: [["none", "Байхгүй"], ["drift", "Термопарын шилжилт (TT-101A)"], ["fail", "3-аас 1 дамжуулагч гэмтсэн (TT-102B)"]], v: "none" },
      { k: "tripT", n: "Түгжээний туршилт", opts: [["feed", "Тэжээлийн насос зогсох"], ["flame", "Дөл унтрах"]], v: "feed" },
      { k: "noise", n: "Шуугианы түвшин", u: "×0.3 °C", min: 0, max: 3, step: 0.1, v: 1 },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["1", "×1"], ["5", "×5"], ["10", "×10"]], v: "10" },
      { k: "view", n: "График", opts: [["pv", "PV, SP (°C)"], ["op", "OP, түлш, хавхлага (%)"]], v: "pv" },
    ],
    actions: [{ k: "step", n: "OP шатлал +5 %", pri: true, icon: "plus" }, { k: "spst", n: "SP алхам ±10 °C", icon: "shuffle" }, { k: "dist", n: "Эвдрэл оруулах / арилгах", icon: "zap" }, { k: "zn", n: "Z–N тохируулга", icon: "check" }, { k: "imc", n: "IMC тохируулга", icon: "check" }, { k: "trip", n: "Түгжээний туршилт", icon: "stop" }, { k: "rst", n: "Түгжээ сэргээх (үлээлгэх)", icon: "reset" }],
    chart: { x: "t (үйл явдлаас), с", y: "T, °C", type: "line", series: [{ n: "PV (TT-101A)", c: "#2563eb" }, { n: "SP", c: "#f59e0b" }, { n: "Өмнөх ажил", c: "#cbd5e1" }] },
    cols: ["Тохиргоо", "Kc", "Ti, с", "Td, с", "Хэтрэлт, %", "Тогтворжих, с", "IAE"],
    view: { pos: [1.2, 5.6, 13.5], target: [0.8, 1.9, -0.4] },
    reset() { init(); ident = null; tune = "Анхны (гар)"; chartView(); drawMon(); X.result(null); },
    onParam(k, v) {
      if (k === "view") return chartView();
      if (k === "sp") { const d = +v - S.spA; S.spA = +v; if (X.p.mode !== "man" && Math.abs(d) > 0.01) newEv("sp", d); }
      if (k === "Kc" || k === "Ti" || k === "Td") tune = "Гар тохиргоо";
      if (k === "mode") { if (S.sis !== "run" && v !== "man") { X.setParam("mode", "man"); return X.note("SIS идэвхтэй — эхлээд түгжээг сэргээнэ үү", true); } S.I = S.op - +X.p.Kc * (S.spA - S.pv); S.If = S.x; X.note(v === "man" ? "Гар горим — OP-г шууд өгнө" : v === "casc" ? "Каскад: TIC-ийн гаралт → FIC-102-ын SP (цохилтгүй)" : "Автомат: TIC → хавхлага (цохилтгүй шилжилт)"); }
      if (k === "ff" && v) X.step(4);
      if (k === "valve" && S.sis === "run" && X.p.mode === "man") { S.op = +inv((x) => 100 * fChar(x), S.Ff, 0, 100, 40).toFixed(1); X.note(`Хавхлагын шинж: ${v === "eq" ? "тэнцүү-%" : "шугаман"} — ижил түлш (${S.Ff.toFixed(0)} %) өгөх OP = ${S.op} %; өсгөлт dQ/dx өөрчлөгдөнө`); }
    },
    onAction(k) {
      if (k === "step") { if (X.p.mode !== "man") return X.note("Шатлалт туршилтыг гар горимд хийнэ", true); if (S.sis !== "run") return X.note("Зуух зогссон байна", true); newEv(null); const du = S.op + 5 > 100 ? -5 : 5; idRun = { t0: S.t, pv0: S.tcA + S.drift, du, pts: [] }; S.op += du; X.step(0); X.note(`OP ${(S.op - du).toFixed(0)} → ${S.op.toFixed(0)} % — 600 с (${(600 / +X.p.spd).toFixed(0)} бодит с) хариуг бичнэ`); }
      else if (k === "spst") { const d = S.spA > +X.p.sp + 0.5 ? -10 : 10; S.spA += d; newEv("sp", d); X.note(`SP → ${S.spA.toFixed(0)} °C`); }
      else if (k === "dist") { S.dist = !S.dist; const dk = X.p.dist; S.Pf = 1; S.FdT = 100; S.dTin = 0; if (S.dist) { if (dk === "fp") S.Pf = 0.9; else if (dk === "feed") S.FdT = 110; else S.dTin = -15; } newEv(S.dist ? DIST[dk] : "арилгав", 0); X.note(S.dist ? "Эвдрэл: " + DIST[dk] : "Эвдрэл арилгав"); X.act("dist", { on: S.dist }); }
      else if (k === "zn") apply("zn"); else if (k === "imc") apply("imc");
      else if (k === "trip") { if (S.sis !== "run") return X.note("Аль хэдийн зогссон", true); if (X.p.tripT === "feed") { S.FdT = 0; X.note("Тэжээлийн насос P-100 зогсов…"); } else { S.flame = 0; X.note("Дөл унтарлаа (BS-101)…"); } }
      else if (k === "rst") { if (S.sis !== "trip") return X.note("Түгжээ идэвхгүй байна"); S.FdT = S.dist && X.p.dist === "feed" ? 110 : 100; S.sis = "purge"; S.purge = 30; S.flame = 0; X.note("Үлээлгэлт (purge) 30 с — зуухны хийг агаараар солино; насосыг дахин асаав"); }
    },
    tick(dt, t) {
      S.acc = Math.min(1.5, (S.acc || 0) + dt * +X.p.spd); while (S.acc >= H) { S.acc -= H; stepP(); }
      const on = S.sis === "run" && S.flame > 0.5, fuel = on ? S.Ff : 0;
      fl.set(on ? clamp(fuel / 55, 0.1, 1.6) : 0); fireL.intensity = on ? 1.5 * clamp(fuel / 55, 0.1, 1.6) : 0; coilM.emissiveIntensity = clamp((S.Tout - 250) / 200, 0, 1) * 0.9;
      cvv.set(S.x / 100); hnd.rotation.y += ((S.sis === "run" ? 0 : Math.PI / 2) - hnd.rotation.y) * Math.min(1, dt * 6); pp.rotor.rotation.x += dt * S.Fd * 0.3; pt.set(300 * S.Pf + nz(1));
      const ve = S.skM || S.sk; vl.forEach((l, i) => l.set(ve[i] > HH || (S.sis !== "run" && S.votes >= 2 && ve[i] > HH))); runL.set(S.sis === "run"); purL.set(S.sis === "purge" && Math.sin(t * 8) > 0); esdB.material.emissive = X.col(S.sis === "trip" ? "#dc2626" : "#000000"); esdB.material.emissiveIntensity = S.sis === "trip" ? 0.4 + 0.4 * Math.sin(t * 6) : 0;
      if (g4(dt)) { drawMon(); plotMain(); setS(fo, S.sis === "trip" ? ["FIRST-OUT", S.cause.split(" (")[0].slice(0, 26)] : S.sis === "purge" ? ["ҮЛЭЭЛГЭЛТ", `${Math.max(0, S.purge).toFixed(0)} с`] : ["SIS OK", `${S.votes}/3`]); setL(lblH, `TIC-101 PV ${nf(S.pv, 1)} °C · SP ${nf(S.spA, 0)} · OP ${nf(S.op, 1)} %`); }
    },
    read() {
      const md = { man: "гар", auto: "автомат", casc: "каскад" }[X.p.mode];
      return [["PV / SP", `${nf(S.pv, 1)} / ${nf(S.spA, 1)}`, "°C"], ["OP (TIC)", nf(S.op, 1), "%"], ["Түлш FT-102", nf(S.Ff, 1), "%"], ["Хавхлага", nf(S.x, 1), "%"], ["Тэжээл FT-100", nf(S.Fd, 0), "%"], ["Хоолойн хананы T", nf(S.skin, 0), "°C"],
        ["K / τ / θ (танисан)", ident ? `${ident.K.toFixed(2)} / ${ident.tau.toFixed(0)} / ${ident.th.toFixed(0)}` : idRun ? `бичиж байна ${(S.t - idRun.t0).toFixed(0)}/600 с` : "—", "°C/% · с · с"], ["IAE (одоогийн)", ev ? ev.iae.toFixed(0) : "—", "°C·с"],
        ["Хэтрэлт / Δmax", ev ? (ev.dsp ? (100 * Math.max(0, ev.over) / Math.abs(ev.dsp)).toFixed(1) + " %" : ev.maxDev.toFixed(1) + " °C") : "—"], ["Тогтворжих", ev ? ev.lastOut.toFixed(0) : "—", "с"], ["Горим / тохиргоо", `${md} · ${tune}`],
        ["Түгжээ (SIS)", S.sis === "run" ? `хэвийн · санал ${S.votes}/3` : S.sis === "trip" ? "TRIP — " + S.cause : `үлээлгэлт ${Math.max(0, S.purge).toFixed(0)} с`]];
    },
    busy: () => !!(ev || idRun) || S.sis !== "run",
    snap: () => ({ S: Object.assign({}, S, { buf: S.buf.slice() }), tr: { pv: tr.pv.slice(-200), sp: tr.sp.slice(-200), op: tr.op.slice(-200), ff: tr.ff.slice(-200), xv: tr.xv.slice(-200), t0: tr.t0, last: tr.last }, prev: prev.slice(-200), ident, tune }),
    load(s) { if (!s || !s.S) return; S = Object.assign(S, s.S); if (!Array.isArray(S.buf) || S.buf.length !== NB) S.buf = new Array(NB).fill(S.Ff); tr = s.tr || tr; prev = s.prev || []; ident = s.ident || null; tune = s.tune || tune; ev = null; idRun = null; chartView(); drawMon(); },
  };
  init();
  return I;
};

/* ======================= qc — Түлшний чанар: D86, RVP, CFR октан, цетаны индекс, CFPP, зэсийн ялтас ======================= */
const QV = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100]; // IBP … FBP (FBP-ийг 100 − үлдэгдэл − алдагдал дээр)
const QS = {
  ai92: { n: "АИ-92", t: "g", rho: 735, d: [34, 45, 54, 66, 78, 90, 102, 114, 128, 145, 166, 180, 196], res: 1.0, loss: 1.2, rvp: 62, ron: 92.4, mon: 83.0, S: 8, bz: 0.8, cu: "1a", c: "#fde68a", ronMin: 92 },
  ai95: { n: "АИ-95", t: "g", rho: 745, d: [35, 47, 56, 67, 79, 92, 104, 116, 130, 147, 165, 177, 194], res: 1.0, loss: 1.0, rvp: 58, ron: 95.6, mon: 85.3, S: 7, bz: 0.7, cu: "1a", c: "#fef08a", ronMin: 95 },
  ai92k: { n: "АИ-92 + керосин хольсон", t: "g", rho: 752, d: [37, 50, 60, 73, 87, 101, 115, 131, 152, 181, 214, 233, 252], res: 1.4, loss: 1.0, rvp: 53, ron: 88.3, mon: 80.1, S: 28, bz: 0.7, cu: "1b", c: "#fcd34d", ronMin: 92, adult: "kero" },
  nafta: { n: "АИ-80 нафта", t: "g", rho: 718, d: [31, 40, 47, 56, 65, 73, 82, 92, 104, 118, 136, 149, 168], res: 0.8, loss: 1.8, rvp: 74, ron: 79.5, mon: 74.0, S: 95, bz: 1.6, cu: "1b", c: "#fef9c3", ronMin: 80 },
  dsum: { n: "Зуны дизель", t: "d", rho: 838, d: [178, 198, 212, 232, 249, 263, 276, 289, 303, 320, 342, 356, 364], res: 1.2, loss: 0.4, flash: 62, cfpp: -8, cloud: -2, S: 8, cu: "1a", c: "#fcd34d", cfMax: -5 },
  dwin: { n: "Өвлийн дизель (−35)", t: "d", rho: 826, d: [166, 184, 195, 210, 222, 234, 246, 258, 272, 288, 310, 327, 339], res: 1.0, loss: 0.5, flash: 58, cfpp: -36, cloud: -26, S: 9, cu: "1a", c: "#fde68a", cfMax: -35 },
  darc: { n: "Арктик дизель", t: "d", rho: 815, d: [156, 171, 182, 195, 205, 214, 224, 234, 246, 260, 280, 296, 309], res: 1.0, loss: 0.6, flash: 56, cfpp: -46, cloud: -36, S: 7, cu: "1a", c: "#fef3c7", cfMax: -44, clMax: -34 },
  dmaz: { n: "Дизель + мазут хольсон", t: "d", rho: 852, d: [180, 201, 215, 236, 254, 268, 281, 295, 312, 334, 366, 386, 393], res: 3.6, loss: 0.4, flash: 64, cfpp: -3, cloud: 3, S: 260, cu: "1b", c: "#78350f", cfMax: -5, adult: "resid" },
  unk: { n: "Үл мэдэгдэх (АИ-95 нэрээр)", t: "g", rho: 741, d: [30, 40, 48, 60, 73, 86, 99, 112, 127, 146, 170, 186, 207], res: 1.2, loss: 1.5, rvp: 79, ron: 92.9, mon: 82.6, S: 12, bz: 1.4, cu: "1a", c: "#fde047", ronMin: 95 },
};
const CUC = { "1a": "#f3a36b", "1b": "#e8875a", "2a": "#c76a4a", "2b": "#a34e6b", "3a": "#6b4a7a", "4a": "#2b2b2b" };
const crStd = (on, mon) => mon ? 4.75 + 0.1 * (on - 80) : 5.0 + 0.11 * (on - 80); // стандарт дэлбэрэлтийн шахалтын харьцаа (ойролцоо)
const knock = (on, cr, mon) => clamp(50 + 38 * (cr - crStd(on, mon)), 0, 100);

MODES.qc = (X) => {
  let R = rng(hashS("qc|" + X.p.sample)); const nz = (sd) => gss(R) * sd, g4 = gate(5);
  const smp = () => QS[X.p.sample] || QS.ai92;
  let run = null, Mz = {}, dist = null, cfr = null, cf = null, cu = null, rvpR = null, last = null;
  // D86: ажиглагдсан T (барометр, халаалтын хурд) ба Сидней Янгийн засвар
  const youngDn = (T, P) => T - 0.0009 * (101.3 - P) * (273 + T), youngUp = (T, P) => T + 0.0009 * (101.3 - P) * (273 + T);
  function d86Run() {
    const s = smp(), P = +X.p.baro, rate = +X.p.rate, bias = rate > 5 ? Math.min(5, (rate - 5) * 1.6) : rate < 4 ? -(4 - rate) * 0.8 : 0, rec = 100 - s.res - s.loss - (rate > 6 ? 0.4 : 0);
    const pts = []; for (let i = 0; i < QV.length; i++) { const v = i === 0 ? 0 : i === QV.length - 1 ? rec : QV[i], To = youngDn(s.d[i], P) + bias + nz(1); pts.push({ v, To, Tc: youngUp(To, P) }); }
    return { pts, rec, res: s.res, loss: 100 - rec - s.res, tIBP: 7 * 4.5 / rate, P, rate, bias };
  }
  function d86Metrics(D) {
    const s = smp(), xs = D.pts.map((p) => p.v), Tc = D.pts.map((p) => p.Tc), T = (v) => pchip(xs, Tc)(v), at = (t) => clamp(inv((v) => T(v), t, 0, D.rec, 40), 0, D.rec);
    const o = { IBP: Tc[0], T10: T(10), T50: T(50), T90: T(90), T95: T(95), FBP: Tc[Tc.length - 1], res: D.res, loss: D.loss };
    if (s.t === "g") { o.E70 = at(70); o.E100 = at(100); o.E150 = at(150); o.DI = 1.5 * (1.8 * o.T10 + 32) + 3 * (1.8 * o.T50 + 32) + (1.8 * o.T90 + 32); }
    else { const D15 = s.rho / 1000, B = o.T50; o.CI = 454.74 - 1641.416 * D15 + 774.74 * D15 * D15 - 0.554 * B + 97.803 * lg(B) ** 2; o.CCI = cci4737(D15, o.T10, o.T50, o.T90); }
    return o;
  }

  /* ---- 3D ---- */
  // D86 аппарат
  const DX = -4.6, d86 = new T.Group(); X.add(d86, DX, 0, -0.4);
  d86.add(X.rbox(1.4, 1.1, 1.2, 0.06, "#e5e7eb", { r: 0.5 })); const htM = own(X, "#3f3f46", { e: "#ff4d1a", ei: 0 }), ht = X.cyl(0.32, 0.36, 0.12, htM); ht.position.set(0, 1.1, 0); d86.add(ht);
  const fk = X.vessel("rbf", { r: 0.32, h: 1.1, color: "#fde68a", level: 0.5, op: 0.7 }); fk.g.position.set(0, 1.18, 0); d86.add(fk.g);
  const thm = rod(X, 0.02, "#e5e7eb"); seg(thm, 0, 1.9, 0, 0, 2.8, 0); d86.add(thm); const scrD = X.screen(0.9, 0.4, { px: 300, bg: "#04120a", fg: "#7dffb2" }); scrD.mesh.position.set(0, 0.62, 0.61); d86.add(scrD.mesh);
  const arm = rod(X, 0.035, X.glass()); seg(arm, 0.05, 2.05, 0, 1.6, 1.35, 0); d86.add(arm);
  const bath = X.box(1.3, 0.7, 0.7, own(X, "#bae6fd", { op: 0.35 })); bath.position.set(1.0, 1.25, 0); bath.renderOrder = 2; d86.add(bath);
  for (let i = 0; i < 8; i++) { const ice = X.box(0.18, 0.18, 0.18, own(X, "#f0f9ff", { op: 0.75, r: 0.1 })); ice.position.set(0.5 + (i % 4) * 0.3, 1.75, -0.2 + Math.floor(i / 4) * 0.35); ice.rotation.y = i; d86.add(ice); }
  const bstand = X.box(1.3, 1.25, 0.6, "#94a3b8", { m: 0.4 }); bstand.position.set(1.0, 0, 0); d86.add(bstand);
  const rcv = X.vessel("cyl", { r: 0.18, h: 1.3, color: "#fde68a", level: 0, op: 0.75, marks: 20 }); rcv.g.position.set(1.85, 0, 0.2); d86.add(rcv.g);
  const drop = X.sphere(0.03, own(X, "#fde68a", { op: 0.9 })); drop.position.set(1.75, 1.3, 0.1); d86.add(drop);
  X.tag(d86, "ASTM D86 нэрэх аппарат: 125 мл колбо, мөсөн банн дахь конденсатор, 100 мл хүлээн авагч"); const lblD = X.label("", [DX, 3.2, -0.4]);
  // Рейдийн бомбо
  const RX2 = -1.8, rb = new T.Group(); X.add(rb, RX2, 0, -0.6); const wb = X.box(1.3, 1.2, 1.0, own(X, "#7dd3fc", { op: 0.4 })); wb.renderOrder = 2; rb.add(wb); rb.add(X.box(1.4, 0.08, 1.1, "#475569"));
  const bomb = new T.Group(); rb.add(bomb); const b1 = X.cyl(0.16, 0.16, 0.9, "#cbd5e1", { m: 0.8, r: 0.25 }); bomb.add(b1); const b2 = X.cyl(0.13, 0.13, 0.35, "#94a3b8", { m: 0.8 }); b2.position.y = 0.9; bomb.add(b2);
  const rg = gauge(X, { r: 0.24, min: 0, max: 120, unit: "кПа", label: "RVP" }); rg.g.position.set(0, 1.5, 0); bomb.add(rg.g); bomb.position.y = 1.4; X.tag(rb, "Рейдийн бомбо (D323): 37.8 °C банн, уур/шингэн 4:1");
  // CFR хөдөлгүүр
  const CX2 = 1.4, cfrG = new T.Group(); X.add(cfrG, CX2, 0, -0.8); cfrG.add(X.rbox(1.6, 1.4, 1.1, 0.06, "#1e3a8a", { r: 0.5, m: 0.3 }));
  const cyl = X.cyl(0.28, 0.3, 0.8, "#334155", { m: 0.6 }); cyl.position.set(0, 1.4, 0); cfrG.add(cyl); const headG = new T.Group(); headG.position.set(0, 2.2, 0); cfrG.add(headG); headG.add(X.box(0.7, 0.3, 0.7, "#475569", { m: 0.6 }));
  const crank = new T.Group(); crank.position.set(0.45, 0.15, 0); headG.add(crank); const ch = X.box(0.04, 0.04, 0.4, "#f59e0b"); crank.add(ch); crank.rotation.x = 0;
  const fw = X.cyl(0.55, 0.55, 0.12, "#64748b", { m: 0.7 }); fw.rotation.z = Math.PI / 2; const fwG = new T.Group(); fwG.position.set(-1.0, 0.8, 0); fwG.add(fw); const spk = X.box(0.1, 0.9, 0.06, "#334155"); spk.position.y = -0.45; fwG.add(spk); cfrG.add(fwG);
  const bowls = [0, 1, 2].map((i) => { const b = X.cyl(0.11, 0.11, 0.3, own(X, i ? "#a5b4fc" : "#fde68a", { r: 0.4 })); b.position.set(0.6, 1.5, -0.3 + i * 0.3); cfrG.add(b); return b; });
  const km = gauge(X, { r: 0.3, min: 0, max: 100, unit: "дел", label: "Дэлбэрэлтийн хэмжүүр", red: [70, 100] }); X.add(km.g, CX2 + 1.4, 1.2, -0.6, -0.3); const kmP = X.box(0.8, 1.2, 0.1, "#334155"); X.add(kmP, CX2 + 1.4, 0, -0.68);
  X.tag(cfrG, "CFR нэг цилиндртэй октаны хөдөлгүүр (шахалтын харьцаа 4–10, RON 600 эрг/мин 52 °C / MON 900 эрг/мин 149 °C)");
  // CFPP ба зэсийн ялтас
  const FX = 4.6, cfG = new T.Group(); X.add(cfG, FX, 0, -0.5); cfG.add(X.rbox(1.0, 1.0, 1.0, 0.05, "#e2e8f0", { r: 0.5 }));
  const jar = X.vessel("tube", { r: 0.17, h: 1.2, color: "#fcd34d", level: 0.6, op: 0.75 }); jar.g.position.set(0, 1.0, 0); cfG.add(jar.g); const frostM = own(X, "#f8fafc", { op: 0, r: 0.2 }), frost = X.cyl(0.2, 0.2, 1.0, frostM); frost.position.y = 1.0; frost.renderOrder = 3; cfG.add(frost);
  const pip = X.cyl(0.04, 0.04, 1.4, X.glass()); pip.position.set(0.06, 1.1, 0); cfG.add(pip); const pipL = X.cyl(0.03, 0.03, 1, own(X, "#fcd34d", { op: 0.9 })); pipL.position.set(0.06, 1.1, 0); pipL.scale.y = 0.01; cfG.add(pipL);
  const scrC = X.screen(0.8, 0.32, { px: 260, bg: "#0b1220", fg: "#93c5fd" }); scrC.mesh.position.set(0, 0.6, 0.51); cfG.add(scrC.mesh); X.tag(cfG, "CFPP аппарат (EN 116): 1 °C тутам хөргөж, 2 кПа вакуумаар 20 мл-ийг 45 мкм шүүлтүүрээр 60 с-д сорох");
  const cuG = new T.Group(); X.add(cuG, 6.4, 0, -0.5); const ttb = X.vessel("tube", { r: 0.12, h: 0.9, color: "#fde68a", level: 0.7, op: 0.6 }); ttb.g.position.y = 0.05; cuG.add(ttb.g);
  const stripM = own(X, "#f3a36b", { m: 0.85, r: 0.25 }), strip = X.box(0.08, 0.6, 0.01, stripM); strip.position.set(0, 0.15, 0); cuG.add(strip);
  const chart = X.screen(1.2, 0.5, { px: 480, bg: "#ffffff" }); chart.mesh.position.set(0, 1.25, 0); cuG.add(chart.mesh); X.tag(cuG, "Зэс ялтсын зэврэлт (D130) — өнгөний эталонтой харьцуулна");
  chart.set((c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); Object.keys(CUC).forEach((k, i) => { c.fillStyle = CUC[k]; c.fillRect(10 + i * 77, 10, 70, H - 60); txt(c, k, 45 + i * 77, H - 26, { f: F(24, 800), a: "center" }); }); });
  // дээжийн лонхнууд
  const bottles = Object.keys(QS).map((k, i) => { const v = vial(X, { r: 0.17, h: 0.65, color: QS[k].c, fill: 0.75, label: QS[k].n.split(" ")[0].slice(0, 6) }); X.add(v.g, -4.6 + i * 0.95, 0, 2.0); X.tag(v.g, QS[k].n); return v; });

  /* ---- график ---- */
  function chartView() {
    const s = smp(), tst = X.p.test;
    if (tst === "d86") X.chartCfg({ x: "Нэрэгдсэн эзлэхүүн, %", y: "T, °C", type: "both", xr: [0, 100], yr: s.t === "g" ? [0, 280] : [120, 420], series: [{ n: "Дээж (засварласан)", c: "#e11d48" }, { n: "Ажигласан (засваргүй)", c: "#fda4af" }, { n: s.t === "g" ? "Жишиг АИ-92" : "Жишиг зуны дизель", c: "#94a3b8" }], lines: s.t === "g" ? [{ y: 210, n: "FBP ≤ 210", c: "#dc2626" }] : [{ y: 360, n: "T95 ≤ 360", c: "#dc2626" }, { x: 95, n: "95 %", c: "#cbd5e1" }] });
    else if (tst === "cfpp") X.chartCfg({ x: "T, °C", y: "Шүүгдэх хугацаа, с", type: "both", xr: null, yr: [0, 70], series: [{ n: "20 мл сорох хугацаа", c: "#2563eb" }], lines: [{ y: 60, n: "60 с", c: "#dc2626" }] });
    else X.chartCfg({ x: tst === "ron" ? "Түлш" : tst === "rvp" ? "RVP, кПа" : "Ангилал", y: tst === "ron" ? "Дэлбэрэлтийн эрчим, дел" : tst === "rvp" ? "кПа" : "", type: "line", xr: null, yr: tst === "ron" ? [0, 100] : null, series: [{ n: "" }], lines: [] });
    X.plotClear(); plotMain();
  }
  function plotMain() {
    const s = smp(), tst = X.p.test;
    if (tst === "d86") { const ref = (s.t === "g" ? QS.ai92 : QS.dsum), recR = 100 - ref.res - ref.loss; X.plotSet(2, ref.d.map((T2, i) => [i === QV.length - 1 ? recR : QV[i], T2]));
      if (dist) { const k = dist.shown; X.plotSet(0, dist.D.pts.slice(0, k).map((p) => [+p.v.toFixed(1), +p.Tc.toFixed(1)])); X.plotSet(1, dist.D.pts.slice(0, k).map((p) => [+p.v.toFixed(1), +p.To.toFixed(1)])); } else { X.plotSet(0, []); X.plotSet(1, []); } }
    else if (tst === "cfpp") X.plotSet(0, cf ? cf.pts : []);
    else if (tst === "ron") X.bars(cfr ? [["Дээж", +cfr.KI[0].toFixed(0), "#e11d48"], [`PRF ${X.p.prfL}`, +(cfr.KI[1] ?? 0).toFixed(0), "#94a3b8"], [`PRF ${X.p.prfH}`, +(cfr.KI[2] ?? 0).toFixed(0), "#475569"]] : [["Дээж", 0], [`PRF ${X.p.prfL}`, 0], [`PRF ${X.p.prfH}`, 0]]);
    else if (tst === "rvp") X.bars([["Дээж", rvpR ? +rvpR.v.toFixed(1) : 0, "#e11d48"], ["Зун min 45", 45, "#cbd5e1"], ["Зун max 60", 60, "#94a3b8"], ["Өвөл max 90", 90, "#64748b"]]);
    else X.bars([["Ангилал", cu ? Object.keys(CUC).indexOf(cu.cls) + 1 : 0, cu ? CUC[cu.cls] : "#cbd5e1"], ["Шаардлага (1)", 2, "#16a34a"]]);
  }
  const spec = () => { const s = smp(); return s.t === "g" ? { ron: s.ronMin, fbp: 210, S: 10, bz: 1, rvp: [45, 90] } : { T95: 360, flash: 55, S: 10, rho: [820, 845], ci: 46, cf: s.cfMax, cl: s.clMax }; };
  function rowsFor(key) {
    const s = smp(), sp = spec(), m = Mz, out = [];
    if (key === "d86" && m.d86) { const o = m.d86;
      if (s.t === "g") out.push(["T10 / T50 / T90", "ASTM D86", `${o.T10.toFixed(0)} / ${o.T50.toFixed(0)} / ${o.T90.toFixed(0)} °C`, "T90 ≤ 190 °C (EN 228 E150 ≥ 75 %)", o.T90 <= 190 ? "✓" : "✗"], ["Төгсгөлийн T (FBP)", "ASTM D86", `${o.FBP.toFixed(0)} °C`, "≤ 210 °C", o.FBP <= 210 ? "✓" : "✗"], ["E70 / E100 / E150", "ASTM D86", `${o.E70.toFixed(0)} / ${o.E100.toFixed(0)} / ${o.E150.toFixed(0)} %`, "E100 46–71 %, E150 ≥ 75 %", o.E100 >= 46 && o.E100 <= 71 && o.E150 >= 75 ? "✓" : "✗"], ["Жолоодлогын индекс DI", "1.5T10+3T50+T90 (°F)", o.DI.toFixed(0), "≤ 1250 (°F)", o.DI <= 1250 ? "✓" : "✗"]);
      else out.push(["T95", "ASTM D86", `${o.T95.toFixed(0)} °C`, "≤ 360 °C (EN 590)", o.T95 <= 360 ? "✓" : "✗"], ["Үлдэгдэл", "ASTM D86", `${o.res.toFixed(1)} %`, "≤ 2 %", o.res <= 2 ? "✓" : "✗"], ["Цетаны индекс", "ASTM D976 / D4737", `${o.CI.toFixed(1)} / ${o.CCI.toFixed(1)}`, "≥ 46", o.CI >= 46 ? "✓" : "✗"], ["Нягт ρ₁₅", "ареометр", `${(s.rho + nz(0.3)).toFixed(1)} кг/м³`, "820–845 кг/м³", s.rho >= 820 && s.rho <= 845 ? "✓" : "✗"]); }
    if (key === "rvp" && m.rvp != null) out.push(["Ханасан уурын даралт", "ASTM D323 (Рейд)", `${m.rvp.toFixed(1)} кПа`, "зун 45–60, өвөл 60–90 кПа", m.rvp >= 45 && m.rvp <= 90 ? (m.rvp <= 60 ? "✓ зуны" : "✓ өвлийн") : "✗"]);
    if (key === "ron" && m.on) out.push([m.on.mon ? "Октаны тоо MON" : "Октаны тоо RON", `CFR, жишиг ${X.p.prfL}/${X.p.prfH}`, m.on.v.toFixed(1), m.on.mon ? "≥ 85 (АИ-95)" : `≥ ${sp.ron}`, m.on.mon ? (m.on.v >= 85 ? "✓" : "—") : m.on.v >= sp.ron ? "✓" : "✗"]);
    if (key === "cfpp" && m.cfpp != null) out.push(["CFPP", "EN 116", `${m.cfpp} °C`, `≤ ${sp.cf} °C`, m.cfpp <= sp.cf ? "✓" : "✗"], ["Булингартах цэг", "ASTM D2500", `${s.cloud} °C`, sp.cl != null ? `≤ ${sp.cl} °C` : "—", sp.cl == null || s.cloud <= sp.cl ? "✓" : "✗"]);
    if (key === "cu" && m.cu) out.push(["Зэс ялтсын зэврэлт", `ASTM D130 (3 ц, ${s.t === "g" ? 50 : 100} °C)`, m.cu, "1-р анги", m.cu[0] === "1" ? "✓" : "✗"]);
    return out;
  }
  function verdict() {
    const s = smp(), sp = spec(), fails = [], hint = [], m = Mz; X.clearRows();
    ["d86", "rvp", "ron", "cfpp", "cu"].forEach((k) => rowsFor(k).forEach((r) => { X.row(r); if (r[4] === "✗") fails.push(r[0]); }));
    X.row(["Хүхэр", "EDXRF / UV", `${s.S} мг/кг`, `≤ ${sp.S} мг/кг`, s.S <= 10 ? "✓" : "✗"]); if (s.S > 10) fails.push("хүхэр");
    if (s.t === "g") { X.row(["Бензол", "GC", `${s.bz.toFixed(1)} %`, "≤ 1 %", s.bz <= 1 ? "✓" : "✗"]); if (s.bz > 1) fails.push("бензол"); }
    else { X.row(["Гал авалцах цэг", "Пенский–Мартенс", `${s.flash} °C`, "> 55 °C", s.flash > 55 ? "✓" : "✗"]); if (s.flash <= 55) fails.push("гал авалцах"); }
    if (m.d86 && s.t === "g" && m.d86.FBP > 215 && m.d86.T90 > 190) hint.push("D86-ийн сүүл (T90, FBP) өндөр — <b>керосин хольсон</b> байж болзошгүй");
    if (m.on && !m.on.mon && s.t === "g" && m.on.v < sp.ron) hint.push(`RON ${m.on.v.toFixed(1)} &lt; ${sp.ron} — шошгондоо нийцэхгүй${X.p.sample === "unk" ? " (АИ-92-ыг АИ-95 нэрээр)" : ""}`);
    if (m.d86 && s.t === "d" && m.d86.T95 > 360 && m.d86.res > 2) hint.push("T95 &gt; 360 °C, үлдэгдэл их, бараан өнгө — <b>мазут хольсон</b>");
    const nTest = ["d86", "rvp", "on", "cfpp", "cu"].filter((k) => m[k] != null).length;
    X.result(`<b>${s.n}</b> — ${nTest} туршилт: ${fails.length ? "⚠️ Шаардлага хангахгүй: " + fails.join(", ") : "Хэмжсэн үзүүлэлтүүд стандартад нийцэж байна ✓"}.` + (hint.length ? " " + hint.join("; ") + "." : "") + (s.t === "d" ? " Монголын өвөлд дизелийн CFPP-г улирлын ангилалтай заавал тулгана." : " Бензиний RVP-ийн улирлын ангилал (зун 45–60 / өвөл 60–90 кПа) хүйтэн асалт, уурын бөглөрөлд нөлөөлнө."));
    X.step(5);
  }

  const I = {
    title: "Бүтээгдэхүүний чанар: бензин, дизель түлшний фракцын найрлага (ASTM D86), ханасан уурын даралт, октан/цетаны тоо",
    goal: "Автобензин, дизель түлшний дээжид <b>фракцын найрлага</b> (ASTM D86), <b>ханасан уурын даралт</b> (Рейд, ASTM D323), <b>октаны тоо</b> (CFR хөдөлгүүр, жишиг түлштэй харьцуулах), <b>цетаны индекс</b> (ASTM D4737), <b>шүүгдэх хязгаарын температур</b> (CFPP, EN 116), зэс ялтсын зэврэлт (ASTM D130)-ийг тодорхойлж MNS / Евро-5 стандартад нийцэх эсэх, хуурамчаар хольсон эсэхийг дүгнэх.",
    kit: ["ASTM D86 нэрэх аппарат (125 мл колбо, конденсатор-банн, 100 мл хүлээн авагч)", "Рейдийн бомбо, 37.8 °C усан банн, манометр", "CFR октаны хөдөлгүүр (шахалтын харьцаа өөрчлөгддөг), жишиг түлш изооктан/н-гептан", "Ареометр", "CFPP аппарат", "Зэс ялтас, өнгөний эталон", "Хүхрийн анализатор"],
    theory: "<p><b>D86:</b> IBP, T10, T50, T90, FBP, үлдэгдэл, алдагдал; барометрийн даралтын засвар (Сидней Янг): T<sub>c</sub> = T + 0.0009·(101.3 − P)·(273 + T) (P — кПа). Улаанбаатарт (≈ 87 кПа) засваргүй утга 4–6 °C бага гарна. E70/E100/E150 — тухайн T-д ууршсан %. Жолоодлогын индекс DI = 1.5·T10 + 3·T50 + T90 (°F).</p>" +
      "<p><b>RVP</b> 37.8 °C-д, уур/шингэн 4:1; холих индекс RVPBI = RVP<sup>1.25</sup> (эзлэхүүнээр нэмэгдэнэ). <b>Октан:</b> дээжийн дэлбэрэлтийн эрчмийг хоёр жишиг түлшний (PRF) хооронд хашина: RON = ON<sub>1</sub> + (KI<sub>1</sub> − KI<sub>s</sub>)/(KI<sub>1</sub> − KI<sub>2</sub>)·(ON<sub>2</sub> − ON<sub>1</sub>); RON — 600 эрг/мин, оролт 52 °C; MON — 900 эрг/мин, 149 °C; AKI = (RON + MON)/2.</p>" +
      "<p><b>Цетаны индекс (ASTM D976):</b> CI = 454.74 − 1641.416·D + 774.74·D² − 0.554·B + 97.803·(lg B)² (D — 15 °C-ийн нягт г/мл, B = T50 °C); D4737 — T10, T50, T90, ρ<sub>15</sub>-аар.</p>" +
      "<p><b>Шаардлага:</b> EN 228 (Евро-5): RON ≥ 95 (АИ-92: ≥ 92), S ≤ 10 мг/кг, бензол ≤ 1 %, FBP ≤ 210 °C, RVP зун 45–60, өвөл 60–90 кПа. EN 590: цетан ≥ 51 (индекс ≥ 46), нягт 820–845 кг/м³, T95 ≤ 360 °C, гал авалцах &gt; 55 °C, S ≤ 10 мг/кг; арктик 4-р анги: CFPP ≤ −44 °C, булингартах ≤ −34 °C. Зэс ялтас 1a–4c (шаардлага — 1-р анги).</p>",
    safety: "Бензиний уур тэсрэмтгий — задгай гал, очноос хол, сорох шүүгээ; D86-ийн колбо хэт халж хагарч болзошгүй; CFR хөдөлгүүрийн утааг гадагш зайлуулах; дуу чимээнээс хамгаалах.",
    steps: ["Дээжийн нягтыг хэмжинэ", "100 мл дээжийг нэрж IBP, 10 % тутмын температур, FBP, үлдэгдлийг бүртгэнэ", "Рейдийн бомбонд уурын даралтыг хэмжинэ", "CFR хөдөлгүүрт шахалтын харьцааг тохируулж жишиг хоёр түлшний хооронд дэлбэрэлтийн эрчмийг хашиж октаны тоог олно", "Дизельд цетаны индекс, CFPP-г тодорхойлно", "Бүх үзүүлэлтийг стандарттай тулгаж дүгнэлт бичнэ"],
    params: [
      { k: "sample", n: "Дээж", opts: Object.keys(QS).map((k) => [k, QS[k].n]), v: "ai92" },
      { k: "test", n: "Туршилт", opts: [["d86", "D86 нэрэлт"], ["rvp", "RVP (Рейд)"], ["ron", "Октан (CFR)"], ["cfpp", "Цетан / CFPP"], ["cu", "Зэсийн ялтас"]], v: "d86" },
      { k: "rate", n: "Нэрэлтийн хурд", u: "мл/мин", min: 2, max: 8, step: 0.1, v: 4.5 },
      { k: "baro", n: "Барометрийн даралт", u: "кПа", min: 80, max: 102, step: 0.1, v: 87 },
      { k: "cr", n: "Шахалтын харьцаа (CFR)", min: 4, max: 10, step: 0.05, v: 6.5 },
      { k: "prfL", n: "Жишиг түлш (бага) PRF", opts: [90, 92, 94, 96, 98].map((v) => [String(v), String(v)]), v: "90" },
      { k: "prfH", n: "Жишиг түлш (их) PRF", opts: [90, 92, 94, 96, 98].map((v) => [String(v), String(v)]), v: "94" },
      { k: "meth", n: "CFR арга", opts: [["ron", "RON (600 эрг/мин, 52 °C)"], ["mon", "MON (900 эрг/мин, 149 °C)"]], v: "ron" },
    ],
    actions: [{ k: "d86", n: "Нэрэлт эхлүүлэх (10 % тутам)", pri: true, icon: "fire" }, { k: "rvp", n: "Рейдийн бомбыг банн-д дүрж унших", icon: "timer" }, { k: "cfr", n: "CFR: дээж → PRF₁ → PRF₂", icon: "bolt" }, { k: "cfpp", n: "CFPP: 1 °C тутам хөргөх", icon: "drop" }, { k: "cu", n: "Зэс ялтас шалгах", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "ver", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нэрэгдсэн эзлэхүүн, %", y: "T, °C", type: "both", xr: [0, 100], series: [{ n: "Дээж (засварласан)", c: "#e11d48" }, { n: "Ажигласан", c: "#fda4af" }, { n: "Жишиг", c: "#94a3b8" }] },
    cols: ["Үзүүлэлт", "Арга", "Үр дүн", "Стандартын шаардлага", "Нийцэл"],
    view: { pos: [0.6, 5.4, 12.8], target: [0.6, 1.3, 0] },
    reset() {
      R = rng(hashS("qc|" + X.p.sample)); Mz = {}; dist = cfr = cf = cu = rvpR = null; run = null; last = null; const s = smp();
      bottles.forEach((b, i) => { const k = Object.keys(QS)[i]; b.g.position.y = k === X.p.sample ? 0.25 : 0; }); fk.setColor(s.c, 0.75); rcv.setColor(s.c, 0.8); rcv.setLevel(0); fk.setLevel(0.55); jar.setColor(s.c, 0.8); ttb.setColor(s.c, 0.6); stripM.color.copy(X.col("#f3a36b"));
      setS(scrD, ["D86", `${(+X.p.baro).toFixed(1)} кПа`]); setS(scrC, s.t === "d" ? [`Булингар ${s.cloud} °C`] : ["CFPP: дизель"]); rg.set(0); km.set(0); bomb.position.y = 1.4; frostM.opacity = 0; pipL.scale.y = 0.01; chartView(); X.result(null);
    },
    onParam(k) {
      if (k === "sample") return I.reset();
      if (k === "test") chartView();
      if (k === "cr") { headG.position.y = 2.2 - (+X.p.cr - 4) * 0.04; crank.rotation.x = (+X.p.cr - 4) * 1.2; }
      if (k === "prfL" || k === "prfH") { cfr = null; plotMain(); }
    },
    onAction(k) {
      const s = smp();
      if (run && k !== "rec" && k !== "ver") return X.note("Өмнөх туршилт дуусахыг хүлээнэ үү", true);
      if (k === "d86") { if (X.p.test !== "d86") X.setParam("test", "d86"); const D = d86Run(); dist = { D, t: 0, shown: 0, fo: pchip(D.pts.map((p) => p.v), D.pts.map((p) => p.To)) }; run = "d86"; rcv.setLevel(0); chartView(); X.step(0); X.note(`ρ₁₅ = ${(s.rho + nz(0.3)).toFixed(1)} кг/м³. Нэрэлт ${X.p.rate} мл/мин, P = ${X.p.baro} кПа — эхний дусал ≈ ${D.tIBP.toFixed(1)} мин-д${D.tIBP < 5 || D.tIBP > 10 ? " ⚠️ (5–10 мин-ий дүрмээс гадуур)" : ""}`); }
      else if (k === "rvp") { if (X.p.test !== "rvp") { X.setParam("test", "rvp"); chartView(); } rvpR = { v: (s.t === "g" ? s.rvp : 0.7) + nz(0.7), t: 0 }; run = "rvp"; }
      else if (k === "cfr") { if (s.t !== "g") return X.note("Октаны тоо бензинд л тодорхойлогдоно — дизельд цетаны индекс", true); if (+X.p.prfL >= +X.p.prfH) return X.note("PRF₁ < PRF₂ байх ёстой", true); if (X.p.test !== "ron") { X.setParam("test", "ron"); chartView(); } cfr = { t: 0, KI: [], mon: X.p.meth === "mon" }; run = "cfr"; }
      else if (k === "cfpp") { if (s.t !== "d") return X.note("CFPP дизель түлшинд хийгдэнэ", true); if (X.p.test !== "cfpp") X.setParam("test", "cfpp"); cf = { T: Math.ceil(s.cloud + 3), t: 0, pts: [], off: nz(0.5) }; run = "cfpp"; chartView(); }
      else if (k === "cu") { if (X.p.test !== "cu") { X.setParam("test", "cu"); chartView(); } cu = { t: 0, cls: s.cu }; run = "cu"; }
      else if (k === "rec") { if (!last) return X.note("Бүртгэх үр дүн алга", true); const rows = rowsFor(last); if (!rows.length) return; rows.forEach((r) => X.row(r)); X.note("Хүснэгтэд бүртгэв"); }
      else if (k === "ver") verdict();
    },
    tick(dt, t) {
      const s = smp();
      if (run === "d86") { const D = dist.D; dist.t += dt; const vEnd = D.rec, v = clamp((dist.t - 1.5) / 14 * vEnd, 0, vEnd), Tn = dist.t < 1.5 ? lerp(20, D.pts[0].To, dist.t / 1.5 * 0.8) : dist.fo(v);
        htM.emissiveIntensity = 0.5 + 0.6 * clamp(+X.p.rate / 8, 0, 1); rcv.setLevel(v / 100 * 0.97); fk.setLevel(Math.max(0.05, 0.55 * (1 - v / 100)));
        drop.visible = dist.t > 1.5; drop.position.y = 1.3 - ((t * 2.2) % 1) * 0.25; setS(scrD, [`${Tn.toFixed(1)} °C`, `${v.toFixed(0)} мл`]);
        const nShow = D.pts.filter((p) => p.v <= v + 1e-6 && (dist.t > 1.5 || p.v === 0)).length; if (nShow !== dist.shown) { dist.shown = nShow; plotMain(); }
        if (v >= vEnd) { run = null; htM.emissiveIntensity = 0; drop.visible = false; dist.shown = D.pts.length; plotMain(); Mz.d86 = d86Metrics(D); last = "d86"; const o = Mz.d86; X.step(1); if (s.t === "d") X.step(4);
          X.note(s.t === "g" ? `IBP ${o.IBP.toFixed(0)}, T10 ${o.T10.toFixed(0)}, T50 ${o.T50.toFixed(0)}, T90 ${o.T90.toFixed(0)}, FBP ${o.FBP.toFixed(0)} °C (засварласан); E100 = ${o.E100.toFixed(0)} %, DI = ${o.DI.toFixed(0)}` : `T95 ${o.T95.toFixed(0)} °C, үлдэгдэл ${o.res.toFixed(1)} %, CI (D976) = ${o.CI.toFixed(1)}, CCI (D4737) = ${o.CCI.toFixed(1)}`); } }
      if (run === "rvp") { rvpR.t += dt; bomb.position.y = lerp(1.4, 0.1, clamp(rvpR.t / 1.2, 0, 1)); const k2 = clamp((rvpR.t - 1.2) / 4, 0, 1); rg.set(rvpR.v * ease(k2) + (k2 < 1 ? 1.5 * Math.sin(t * 9) * (1 - k2) : 0)); bomb.rotation.z = k2 < 1 && rvpR.t > 1.2 ? 0.15 * Math.sin(t * 10) : 0;
        if (rvpR.t > 5.6) { run = null; Mz.rvp = rvpR.v; last = "rvp"; plotMain(); X.step(2); X.note(`RVP (37.8 °C) = ${rvpR.v.toFixed(1)} кПа — ${s.t === "d" ? "дизельд бага (ач холбогдол багатай)" : rvpR.v <= 60 ? "зуны ангилал" : rvpR.v <= 90 ? "өвлийн ангилал" : "хэт их"}`); } }
      if (run === "cfr") { cfr.t += dt; fwG.rotation.x += dt * (cfr.mon ? 30 : 20); const i = Math.min(2, Math.floor(cfr.t / 1.6)), on = i === 0 ? (cfr.mon ? s.mon : s.ron) : +(i === 1 ? X.p.prfL : X.p.prfH);
        bowls.forEach((b, j) => (b.position.y = j === i ? 1.6 : 1.5)); const ki = knock(on, +X.p.cr, cfr.mon); km.set(ki + 2 * Math.sin(t * 13)); if (cfr.KI[i] == null && (cfr.t % 1.6) > 1.2) { cfr.KI[i] = clamp(ki + nz(2), 0, 100); plotMain(); }
        if (cfr.t > 4.9) { run = null; const [Ks, K1, K2] = cfr.KI, L1 = +X.p.prfL, L2 = +X.p.prfH, br = Ks <= K1 && Ks >= K2, v = L1 + (K1 - Ks) / Math.max(1e-6, K1 - K2) * (L2 - L1);
          Mz.on = { v, mon: cfr.mon, br }; if (cfr.mon) Mz.mon = v; else Mz.ron = v; last = "ron"; X.step(3); plotMain();
          X.note(`KI: дээж ${Ks.toFixed(0)}, PRF ${L1}: ${K1.toFixed(0)}, PRF ${L2}: ${K2.toFixed(0)} → ${cfr.mon ? "MON" : "RON"} = ${v.toFixed(1)}` + (!br ? " ⚠️ жишиг түлшнүүд дээжийг хашихгүй байна — PRF-ийг сольж давтана уу" : Math.abs(Ks - 50) > 15 ? " (KI ≈ 50 болтол шахалтын харьцааг тохируулбал нарийвчлал сайжирна)" : "") + (Mz.ron != null && Mz.mon != null ? ` · AKI = ${((Mz.ron + Mz.mon) / 2).toFixed(1)}` : "")); } }
      else fwG.rotation.x += dt * 2;
      if (run === "cfpp") { cf.t += dt; frostM.opacity = clamp(0.15 + (s.cloud - cf.T) / 25, 0, 0.7); setS(scrC, [`${cf.T} °C`, `${cf.pts.length ? cf.pts[cf.pts.length - 1][1].toFixed(0) + " с" : "—"}`]); pipL.scale.y = clamp((cf.t % 0.7) / 0.7, 0.01, 1) * 1.2;
        if (cf.t > 0.7) { cf.t = 0; const tf = 60 * Math.exp(0.55 * (s.cfpp + cf.off - cf.T + 0.5)); const tt = Math.min(70, tf); cf.pts.push([cf.T, +tt.toFixed(1)]); plotMain();
          if (tf > 60 || cf.T < -60) { run = null; Mz.cfpp = cf.T; last = "cfpp"; X.step(4); X.note(`${cf.T} °C-д 20 мл 60 с-д шүүгдсэнгүй → CFPP = ${cf.T} °C (давтагдах чанар ±1 °C)`); } else cf.T -= 1; } }
      if (run === "cu") { cu.t += dt; strip.position.y = lerp(0.9, 0.15, clamp(cu.t / 1, 0, 1)); stripM.color.copy(X.col(mix("#f3a36b", CUC[cu.cls], clamp((cu.t - 1) / 2.5, 0, 1))));
        if (cu.t > 4) { run = null; Mz.cu = cu.cls; last = "cu"; plotMain(); X.note(`Зэс ялтас: ${cu.cls} анги (${cu.cls[0] === "1" ? "бага зэрэг бүдгэрсэн — шаардлага хангана" : "зэврэлттэй"})`); } }
      if (g4(dt)) setL(lblD, run === "d86" ? `D86 · ${X.p.baro} кПа · ${X.p.rate} мл/мин` : `D86 · ${s.n}`);
    },
    read() {
      const s = smp(), m = Mz, o = m.d86;
      return [["Нягт ρ₁₅", s.rho.toFixed(1), "кг/м³"], ["IBP / T10 / T50", o ? `${o.IBP.toFixed(0)} / ${o.T10.toFixed(0)} / ${o.T50.toFixed(0)}` : "—", "°C"], ["T90 / FBP (засв.)", o ? `${o.T90.toFixed(0)} / ${o.FBP.toFixed(0)}` : "—", "°C"], ["Үлдэгдэл / алдагдал", o ? `${o.res.toFixed(1)} / ${o.loss.toFixed(1)}` : "—", "%"],
        ["RVP", m.rvp != null ? m.rvp.toFixed(1) : "—", "кПа"], ["Дэлбэрэлтийн эрчим", cfr && cfr.KI.length ? cfr.KI.map((v) => v.toFixed(0)).join(" / ") : "—", "дел"], ["RON / MON", `${m.ron != null ? m.ron.toFixed(1) : "—"} / ${m.mon != null ? m.mon.toFixed(1) : "—"}`],
        ["Цетаны индекс", o && o.CI != null ? `${o.CI.toFixed(1)} (D4737 ${o.CCI.toFixed(1)})` : "—"], ["CFPP", m.cfpp != null ? m.cfpp : "—", "°C"], ["Зэсийн ялтас", m.cu || "—"], ["Хүхэр", s.S, "мг/кг"],
        ["Хольцын сэжиг", o && ((s.t === "g" && o.FBP > 215) || (s.t === "d" && o.T95 > 360)) ? "⚠ сүүл өндөр" : m.on && !m.on.mon && s.t === "g" && m.on.v < s.ronMin ? "⚠ октан бага" : "—"]];
    },
    busy: () => !!run,
    snap: () => ({ Mz, last }),
    load(s) { if (!s) return; Mz = s.Mz || {}; last = s.last || null; chartView(); },
  };
  return I;
};

L.sim("refn", (X, mode, sub) => (MODES[mode] || MODES.crude)(X, sub));
})();
