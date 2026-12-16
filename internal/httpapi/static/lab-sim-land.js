/* surgalt.mn — лабораторийн хөдөлгүүр «land» ба «scan»: газар зохион байгуулалт, кадастр, GIS, зайнаас тандан судлал, газрын үнэлгээ,
   дроны фотограмметр, газрын лазер сканнер (их сургуулийн бакалавр / магистрын түвшин).
   land.parcel — хорооллын нэгж талбарын хуваалт (зэрэгцээ шугамаар тасдах, талбайг бисекцээр яг тааруулах), газрын баланс, хувилбар
   land.cad    — кадастрын хэмжилт: эргэлтийн цэг N(0, m_p), талбай ба m_A, гэрчилгээтэй харьцуулах, давхцал/завсар, барьцаалах (snap)
   land.suit   — олон шалгуурт үнэлгээ: стандартчлал, AHP (λmax, CI, CR), WLC, FAO S1–N ангилал, хязгаарлалт, бэлчээрийн даац
   land.gis    — вектор GIS: SQL асуулга, буфер, огтлолцол, нэгтгэл (dissolve), орон зайн холболт, проекцийн талбайн гажилт
   land.rs     — олон бүсийн синтетик зураг (Landsat 8/9, Sentinel-2): DN → ρ, хослол, спектрийн муруй, NDVI/NDWI/NDBI/SAVI/NDSI, LST
                 (:change — хоёр хугацааны зураг, PIF нормчлол, ΔNDVI босго, from–to матриц, буруу давхцуулалт, фенологийн алдаа)
   land.class  — хяналттай ангилал (хамгийн бага зай, хамгийн их магадлал, k-NN) ба k-means, JM ялгарал, алдааны матриц, каппа, Олофссон
   land.value  — газрын үнэлгээ: харьцуулалтын залруулга, гедоник OLS (t, VIF), масс үнэлгээ, IAAO харьцааны судалгаа (COD, PRD), төлбөр
   scan.uav    — дрон: GSD, давхцал, нислэгийн шугам, зургийн тоо, хугацаа, бүрхэлт, GCP-ийн геометр ба RMSE, DSM-ийн эзлэхүүн
   scan.tls    — газрын лазер сканнер: туяа мөшгих (ray-cast), сүүдэр, цэгийн зай, бүртгэл (бай / ICP), TIN ба торын эзлэхүүн, огтлол, хэв гажилт
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; талбайн ажлыг масштабтай диорама/газрын зургийн ширээгээр үзүүлнэ.
   Санамсаргүй хэмжилт бүр үрээр (seed) тодорхойлогдсон; канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
// мянгатын зайтай бүхэл тоо: 1 234 567
const ni = (v) => { if (v == null || !Number.isFinite(v)) return "—"; const s = Math.round(Math.abs(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " "); return (v < 0 ? "−" : "") + s; };
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const mean = (a) => a.length ? sum(a) / a.length : NaN;
const median = (a) => { if (!a.length) return NaN; const s = Float64Array.from(a).sort(), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / (a.length - 1)); };
// үртэй санамсаргүй тоо (mulberry32) ба Гауссын тархалт — хэмжилт бүр давтагдах боломжтой
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const seed0 = () => 1 + Math.floor(Math.random() * 2147483000);
const strSeed = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// утгын шуугиан (value noise) ба фрактал нийлбэр — синтетик газар нутаг, зургийн үүсгүүр
const hash2 = (i, j, s) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function vnoise(x, y, s) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return lerp(lerp(hash2(i, j, s), hash2(i + 1, j, s), u), lerp(hash2(i, j + 1, s), hash2(i + 1, j + 1, s), u), v); }
function fbm(x, y, s, oct = 4) { let a = 0, amp = 0.5, f = 1, n = 0; for (let o = 0; o < oct; o++) { a += amp * vnoise(x * f, y * f, s + o * 17); n += amp; amp *= 0.5; f *= 2.03; } return a / n; }
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// өнгөний шатлал (ramp): stops [[t, "#hex"], …] → [r, g, b]
function ramp(stops, t) { t = clamp(t, stops[0][0], stops[stops.length - 1][0]); let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++; const [t0, c0] = stops[i], [t1, c1] = stops[i + 1], u = (t - t0) / ((t1 - t0) || 1), A = hex2rgb(c0), B = hex2rgb(c1); return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u]; }
const RAMP_NDVI = [[-1, "#1e3a8a"], [-0.1, "#60a5fa"], [0, "#e7e5e4"], [0.15, "#d6b47a"], [0.3, "#c7d36b"], [0.5, "#4d9b3a"], [0.8, "#0b4f1d"], [1, "#05300f"]];
const RAMP_DIV = [[-1, "#7f1d1d"], [-0.5, "#ef4444"], [0, "#f8fafc"], [0.5, "#22c55e"], [1, "#14532d"]];
const RAMP_HEAT = [[0, "#0c1e5b"], [0.25, "#2563eb"], [0.5, "#22c55e"], [0.75, "#facc15"], [1, "#dc2626"]];
const RAMP_SUIT = [[0, "#b91c1c"], [0.4, "#f97316"], [0.6, "#facc15"], [0.8, "#65a30d"], [1, "#166534"]];

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
const lg = (v) => Math.log10(Math.max(v, 1e-12));
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xl, yl, lines, fs, under, over}) — самбар, оверлейн график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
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
  const xt = o.xt || (o.logx ? [0.001, 0.01, 0.1, 1, 10, 100, 1000, 1e4].filter((v) => v >= xa - 1e-12 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.0001, 0.001, 0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: o.bg || "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// хүснэгт зурах: rows — [[…], …], ws — баганын өргөн (px)
function table(c, x, y, ws, rows, o = {}) {
  const rh = o.rh || 26, fs = o.fs || 15; let yy = y;
  rows.forEach((r, i) => {
    if (i === 0 && o.head !== false) { c.fillStyle = o.hb || "#1e293b"; c.fillRect(x, yy, sum(ws), rh); }
    else if (i % 2 === 0) { c.fillStyle = o.zb || "#f1f5f9"; c.fillRect(x, yy, sum(ws), rh); }
    let xx = x; r.forEach((s, j) => { const hl = o.hl && o.hl(i, j); txt(c, String(s), xx + (j ? ws[j] - 6 : 6), yy + rh / 2, { f: (i === 0 && o.head !== false) ? F(fs, 800) : F(fs, hl ? 800 : 600), c: i === 0 && o.head !== false ? "#f8fafc" : hl || "#0f172a", a: j ? "right" : "left" }); xx += ws[j]; });
    yy += rh;
  });
  return yy;
}

/* ---------- 3D туслах ---------- */
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s3 = T ? new T.Vector3() : null, _p3 = T ? new T.Vector3() : null, _c = T ? new T.Color() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rodGeo = () => { const g = new T.CylinderGeometry(1, 1, 1, 10, 1); g.translate(0, 0.5, 0); return g; };
const rod = (X, r, c, o) => { const m = X.cyl(r, r, 1, c, Object.assign({ seg: 10 }, o || {})); return m; };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { if (!m.geometry?.userData?.keep) m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
const keep = (o) => { o.userData.keep = true; return o; };
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// жижиг хүний дүрс (диорамын масштаб, өндөр ≈ h): {g, armR, armL, legR, legL, head}
function person(X, o = {}) {
  const h = o.h || 0.9, g = new T.Group(), k = h / 1.75, vest = o.vest || "#f97316", pants = o.pants || "#1e3a8a", skin = o.skin || "#d6a27a";
  const leg = (s) => { const p = new T.Group(); p.position.set(s * 0.1 * k, 0.86 * k, 0); const m = X.cyl(0.075 * k, 0.065 * k, 0.86 * k, pants, { seg: 10 }); m.rotation.x = Math.PI; m.position.y = 0; p.add(m); const sh = X.box(0.13 * k, 0.07 * k, 0.24 * k, "#292524"); sh.position.set(0, -0.86 * k, 0.04 * k); p.add(sh); g.add(p); return p; };
  const legL = leg(-1), legR = leg(1);
  const torso = X.rbox(0.38 * k, 0.6 * k, 0.24 * k, 0.06 * k, vest, { r: 0.7 }); torso.position.y = 0.84 * k; g.add(torso);
  const band = X.box(0.39 * k, 0.04 * k, 0.25 * k, "#e5e7eb", { e: "#e5e7eb", ei: 0.3 }); band.position.y = 1.12 * k; g.add(band);
  const arm = (s) => { const p = new T.Group(); p.position.set(s * 0.23 * k, 1.38 * k, 0); const m = X.cyl(0.055 * k, 0.05 * k, 0.6 * k, vest, { seg: 8 }); m.rotation.x = Math.PI; p.add(m); const hd = X.sphere(0.055 * k, skin, { seg: 8 }); hd.position.y = -0.62 * k; p.add(hd); g.add(p); return p; };
  const armL = arm(-1), armR = arm(1);
  const head = X.sphere(0.12 * k, skin, { seg: 14 }); head.position.y = 1.56 * k; g.add(head);
  const hat = new T.Mesh(new T.SphereGeometry(0.135 * k, 14, 8, 0, TAU, 0, Math.PI / 2), X.mat(o.hat || "#fbbf24", { r: 0.4 })); hat.position.y = 1.58 * k; g.add(hat);
  const brim = X.cyl(0.17 * k, 0.17 * k, 0.015 * k, o.hat || "#fbbf24", { seg: 16 }); brim.position.y = 1.57 * k; g.add(brim);
  return { g, armL, armR, legL, legR, head, k };
}
// гурван хөлт штатив: дээд цэг нь (0, h, 0)
function tripod(X, h = 1.4, c = "#d97706") {
  const g = new T.Group(), rg = rodGeo(), m = X.mat(c, { r: 0.45 }), sp = h * 0.42;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3, l = new T.Mesh(rg, m); l.scale.set(0.035, 1, 0.035); seg(l, Math.cos(a) * sp, 0, Math.sin(a) * sp, 0, h - 0.04, 0); l.scale.x = l.scale.z = 0.035; g.add(l); }
  const head = X.cyl(0.13, 0.13, 0.06, "#374151", { m: 0.4 }); head.position.y = h - 0.06; g.add(head);
  return g;
}
// гэр, байшин, мод — жижиг масштабын загварууд (дундын геометр)
function miniKit(X) {
  const gerW = new T.CylinderGeometry(1, 1, 0.55, 14, 1); gerW.translate(0, 0.275, 0);
  const gerR = new T.ConeGeometry(1.06, 0.42, 14, 1); gerR.translate(0, 0.55 + 0.21, 0);
  const hb = new T.BoxGeometry(1, 1, 1); hb.translate(0, 0.5, 0);
  const roof = new T.CylinderGeometry(0.0001, 0.78, 0.45, 4, 1); roof.rotateY(Math.PI / 4); roof.translate(0, 0.225, 0);
  const trunk = new T.CylinderGeometry(0.08, 0.1, 0.5, 6, 1); trunk.translate(0, 0.25, 0);
  const crown = new T.ConeGeometry(0.42, 1.1, 7, 1); crown.translate(0, 0.95, 0);
  const mW = X.mat("#f8f5ee", { r: 0.8 }), mR = X.mat("#e9e4d6", { r: 0.75 }), mDoor = X.mat("#c2410c");
  const geos = [gerW, gerR, hb, roof, trunk, crown]; geos.forEach((q) => (q.userData.keep = true));
  return {
    geos,
    ger(s = 0.2) { const g = new T.Group(); g.add(new T.Mesh(gerW, mW), new T.Mesh(gerR, mR)); g.scale.setScalar(s); return g; },
    house(w = 0.3, d = 0.3, h = 0.25, c = "#e7d7c1", rc = "#9a3412") { const g = new T.Group(); const b = new T.Mesh(hb, X.mat(c, { r: 0.8 })); b.scale.set(w, h, d); g.add(b); const r = new T.Mesh(roof, X.mat(rc, { r: 0.7 })); r.scale.set(w * 1.08 / 1.103, h * 0.7 / 0.45, d * 1.08 / 1.103); r.position.y = h; g.add(r); return g; },
    tree(s = 0.3, c = "#2f6b2f") { const g = new T.Group(); g.add(new T.Mesh(trunk, X.mat("#6b4423"))); g.add(new T.Mesh(crown, X.mat(c, { r: 0.85 }))); g.scale.setScalar(s); return g; },
    dispose() { geos.forEach((q) => q.dispose()); },
  };
}
// pickGrid — ширээн дээрх үл үзэгдэх (тунгалаг) нүднүүд: товшиход fn(i, j) — растер дээр «курсор», сургалтын талбай зурахад
function pickGrid(X, parent, w, d, nx, nz, y, name, fn) {
  const g = new T.Group(), geo = new T.PlaneGeometry(w / nx, d / nz); geo.rotateX(-Math.PI / 2);
  const m = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = new T.Mesh(geo, m); c.position.set(-w / 2 + (i + 0.5) * w / nx, y, -d / 2 + (j + 0.5) * d / nz); X.tag(c, name, () => fn(i, j)); g.add(c); }
  parent.add(g); return g;
}
// өндрийн талбартай хавтан (газрын гадаргуу): h(u, v) → өндөр (дм), u, v ∈ [0, 1]; канвасын бүрхүүлтэй
function heightTile(X, w, d, nx, nz, cvW, cvH, o = {}) {
  const geo = new T.PlaneGeometry(w, d, nx, nz); geo.rotateX(-Math.PI / 2);
  const [cv, ctx] = canvas(cvW, cvH), tex = ctex(cv); tex.magFilter = o.nearest ? T.NearestFilter : T.LinearFilter;
  const m = new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.92, metalness: 0 });
  const mesh = new T.Mesh(geo, m); mesh.receiveShadow = true;
  const pos = geo.attributes.position;
  const H = {
    mesh, cv, ctx, tex, w, d,
    setH(fn) { for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, fn(x / w + 0.5, z / d + 0.5)); } pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); },
    refresh() { tex.needsUpdate = true; },
    nearest(b) { tex.magFilter = b ? T.NearestFilter : T.LinearFilter; tex.needsUpdate = true; },
  };
  return H;
}
// бенчийн хажуугийн газрын зургийн ширээ: суурь хавтан (хөлтэй), дээд талын канвасын зураг
function mapTable(X, w, d, o = {}) {
  const g = new T.Group(), y = o.y ?? 0.55;
  const top = X.rbox(w + 0.3, 0.14, d + 0.3, 0.05, o.frame || "#5b4636", { r: 0.6 }); top.position.y = y - 0.14; g.add(top);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const l = X.box(0.14, y - 0.14, 0.14, "#3f3227", { r: 0.7 }); l.position.set(sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1)); g.add(l); });
  const [cv, ctx] = canvas(o.px || 1600, Math.round((o.px || 1600) * d / w)), tex = ctex(cv);
  const pl = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: tex, roughness: 0.85 })); pl.rotation.x = -Math.PI / 2; pl.position.y = y + 0.002; pl.receiveShadow = true; g.add(pl);
  return { g, y: y + 0.004, cv, ctx, tex, plane: pl, W: cv.width, H: cv.height, refresh() { tex.needsUpdate = true; } };
}
// шатрын хээтэй бай (GCP / TLS) — канвас текстур
function checkerTex(n = 2) { const [cv, c] = canvas(128, 128); const s = 128 / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { c.fillStyle = (i + j) % 2 ? "#ffffff" : "#111111"; c.fillRect(i * s, j * s, s, s); } c.strokeStyle = "#ef4444"; c.lineWidth = 6; c.strokeRect(3, 3, 122, 122); return ctex(cv); }
// хэрчмийн сум (2D канваст)
function arrow2(c, x0, y0, x1, y1, col, w = 3) { c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - 12 * Math.cos(a - 0.4), y1 - 12 * Math.sin(a - 0.4)); c.lineTo(x1 - 12 * Math.cos(a + 0.4), y1 - 12 * Math.sin(a + 0.4)); c.closePath(); c.fill(); }
function hatch(c, col, step = 10, w = 2) { const H = c.canvas.height, W = c.canvas.width; c.save(); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let k = -H; k < W; k += step) { c.moveTo(k, 0); c.lineTo(k + H, H); } c.stroke(); c.restore(); }

/* ---------- олон өнцөгтийн геометр (метр, x — зүүн, y — хойд) ---------- */
// тэмдэгтэй талбай (шнурын томьёо 2A = Σ(xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)); CCW → эерэг
function parea(P) { let s = 0; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
const pabs = (P) => Math.abs(parea(P));
function pperim(P) { let s = 0; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
function pcent(P) { let a = 0, cx = 0, cy = 0; for (let i = 0, n = P.length; i < n; i++) { const p = P[i], q = P[(i + 1) % n], k = p[0] * q[1] - q[0] * p[1]; a += k; cx += (p[0] + q[0]) * k; cy += (p[1] + q[1]) * k; } if (Math.abs(a) < 1e-12) { return [mean(P.map((p) => p[0])), mean(P.map((p) => p[1]))]; } return [cx / (3 * a), cy / (3 * a)]; }
const ccw = (P) => parea(P) < 0 ? P.slice().reverse() : P;
// хагас хавтгайгаар таслах: nx·x + ny·y ≤ c хэсгийг үлдээнэ (Сазерленд–Ходжман)
function clipHalf(P, nx, ny, c) {
  const out = [], n = P.length; if (!n) return out;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
// P-г гүдгэр (CCW) Q-аар таслах
function clipConvex(P, Q) { let R = P; for (let i = 0, n = Q.length; i < n && R.length; i++) { const a = Q[i], b = Q[(i + 1) % n], nx = b[1] - a[1], ny = -(b[0] - a[0]); R = clipHalf(R, nx, ny, nx * a[0] + ny * a[1]); } return R.length >= 3 ? R : []; }
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function pip(x, y, P) { let ins = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; }
function dseg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
function dpoly(px, py, L) { let m = Infinity; for (let i = 0; i < L.length - 1; i++) m = Math.min(m, dseg(px, py, L[i][0], L[i][1], L[i + 1][0], L[i + 1][1])); return m; }
function plen(L) { let s = 0; for (let i = 0; i < L.length - 1; i++) s += Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); return s; }
function bbox(P) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of P) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; }
// олон өнцөгтийн дотор талбайн хэсгийг дээжлэх аргаар (n×n тор): pred(x, y) үнэн байх хувь × талбай
function areaWhere(P, pred, n = 24) { const [x0, y0, x1, y1] = bbox(P), dx = (x1 - x0) / n, dy = (y1 - y0) / n; let tot = 0, hit = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * dx, y = y0 + (j + 0.5) * dy; if (!pip(x, y, P)) continue; tot++; if (pred(x, y)) hit++; } return tot ? pabs(P) * hit / tot : 0; }
// олон өнцөгтөөс (XY, метр) хавтгай/шахсан геометр: XZ хавтгайд (z = −y), өндөр dh (y тэнхлэг)
function polyGeo(P, s, dh = 0, ox = 0, oy = 0) {
  const sh = new T.Shape(P.map((p) => new T.Vector2((p[0] - ox) * s, (p[1] - oy) * s)));
  const g = dh > 0 ? new T.ExtrudeGeometry(sh, { depth: dh, bevelEnabled: false }) : new T.ShapeGeometry(sh);
  g.rotateX(-Math.PI / 2); return g;
}
// шугаман (LineSegments) — урьдчилан хуваарилсан буфертэй: set([[x,y,z],…]) — хос цэгүүд
function lineBuf(X, max, c, o = {}) {
  const geo = new T.BufferGeometry(), P = new Float32Array(max * 3); geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setDrawRange(0, 0);
  const m = new T.LineBasicMaterial({ color: X.col(c), transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null, toneMapped: false });
  const L = new (o.strip ? T.Line : T.LineSegments)(geo, m); L.frustumCulled = false;
  return { L, P, n: 0, set(pts) { const k = Math.min(max, pts.length); for (let i = 0; i < k; i++) { P[i * 3] = pts[i][0]; P[i * 3 + 1] = pts[i][1]; P[i * 3 + 2] = pts[i][2]; } this.n = k; geo.setDrawRange(0, k); geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere(); }, mat: m, geo };
}
// жижиг шугаман алгебр: Гауссын арилгалт (тэргүүлэх элемент) — A n×n (массивын массив), эвдэрнэ
function solve(A, b) {
  const n = b.length; A = A.map((r) => r.slice()); b = b.slice();
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
    if (Math.abs(A[p][k]) < 1e-12) return null;
    [A[k], A[p]] = [A[p], A[k]]; [b[k], b[p]] = [b[p], b[k]];
    for (let i = k + 1; i < n; i++) { const f = A[i][k] / A[k][k]; if (!f) continue; for (let j = k; j < n; j++) A[i][j] -= f * A[k][j]; b[i] -= f * b[k]; }
  }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
  return x.every(Number.isFinite) ? x : null;
}
// урвуу матриц (Гаусс–Жордан) ба тодорхойлогч; бөхөөрөл/сингуляр бол null
function inv(A) {
  const n = A.length, M = A.map((r, i) => r.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))); let det = 1;
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (Math.abs(M[p][k]) < 1e-14) return null;
    if (p !== k) { [M[k], M[p]] = [M[p], M[k]]; det = -det; }
    const d = M[k][k]; det *= d; for (let j = 0; j < 2 * n; j++) M[k][j] /= d;
    for (let i = 0; i < n; i++) if (i !== k) { const f = M[i][k]; if (f) for (let j = 0; j < 2 * n; j++) M[i][j] -= f * M[k][j]; }
  }
  return { inv: M.map((r) => r.slice(n)), det };
}

const LM = {}, SC = {};

/* ======================= land.parcel — нэгж талбарын хуваалт, газрын баланс ======================= */
LM.parcel = (X) => {
  // талбай: S — хилийн эргэлтийн цэгүүд (м, гүдгэр, CCW), гол (шугам), өндрийн загвар z(x, y), м
  function siteDef(k) {
    if (k === "irr") {
      let S = [[0, 0], [330, -20], [400, 120], [365, 270], [60, 292], [-22, 140]];
      const c = pcent(S), f = Math.sqrt(90000 / pabs(S)); S = S.map((p) => [+(c[0] + (p[0] - c[0]) * f).toFixed(2), +(c[1] + (p[1] - c[1]) * f).toFixed(2)]);
      const riv = [[374, -30], [352, 22], [398, 108], [392, 160], [366, 240], [374, 300]];
      const hill = (x, y) => 17 * Math.exp(-((x - 35) ** 2 + (y - 285) ** 2) / (2 * 58 * 58));
      return { k, n: "Жигд бус 9 га (гол, налуутай)", S, riv, z: (x, y) => 1052 + hill(x, y) - 0.018 * x + 0.006 * y, old: null, pubBefore: 0 };
    }
    if (k === "ger") {
      const S = rect(0, 0, 262, 175), r = rng(77), old = [];
      // хуучин гэр хорооллын хашаа: мурийсан гудамжны дагуух жигд бус дөрвөлжингүүд (≈ 0.05–0.09 га)
      for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) {
        const x0 = i * 29 + (r() - 0.5) * 6 + 3, y0 = j * 29 + (r() - 0.5) * 6 + 3, w = 22 + r() * 6, h = 22 + r() * 5;
        if (x0 + w > 259 || y0 + h > 172) continue;
        old.push([[x0, y0], [x0 + w, y0 + (r() - 0.5) * 3], [x0 + w + (r() - 0.5) * 3, y0 + h], [x0 + (r() - 0.5) * 3, y0 + h + (r() - 0.5) * 3]]);
      }
      return { k, n: "Гэр хорооллын дахин төлөвлөлт 4.6 га", S, riv: null, z: (x, y) => 1360 + 0.075 * y + 2.5 * fbm(x / 90, y / 90, 5), old, pubBefore: 0.18 };
    }
    return { k: "rect", n: "Тэгш өнцөгт 6 га", S: rect(0, 0, 300, 200), riv: null, z: (x, y) => 1305 + 0.012 * y + 0.006 * x, old: null, pubBefore: 0 };
  }
  const LAY = { grid: { n: "Тэгш өнцөгт сүлжээ", Lb: 120 }, cul: { n: "Мухар гудамж (cul-de-sac)", Lb: 0 }, loop: { n: "Гогцоо (loop)", Lb: 230 } };
  const NORM = { road: [15, 25], green: 10, assign: [55, 70] }; // жишиг (БНбД 30-01-04-ийн хорооллын төлөвлөлтийн хүрээнд — шалгаж хэрэглэнэ)
  const PAL = ["#fcd34d", "#fca5a5", "#93c5fd", "#c4b5fd", "#fdba74", "#fde68a", "#f9a8d4", "#a5b4fc"];
  const TW = 11.4, TD = 5.6, TY = 0.82, TILT = 0.12;
  let site = siteDef("rect"), sc = 1, cx = 0, cy = 0;
  const kit = miniKit(X);

  /* ---- 3D: газрын зургийн ширээ (хазайсан) ---- */
  const legs = new T.Group(); X.add(legs, 0, 0, 0.2);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const l = X.box(0.18, TY - 0.08 + (b < 0 ? TD / 2 * Math.sin(TILT) : -TD / 2 * Math.sin(TILT)), 0.18, "#3f3227", { r: 0.7 }); l.position.set(a * (TW / 2 - 0.2), 0, b * (TD / 2 - 0.25) * Math.cos(TILT)); legs.add(l); });
  const tilt = new T.Group(); tilt.position.set(0, TY, 0.2); tilt.rotation.x = TILT; X.g.add(tilt);
  const slab = X.rbox(TW + 0.3, 0.16, TD + 0.3, 0.05, "#6b4f3a", { r: 0.6 }); slab.position.y = -0.16; tilt.add(slab);
  X.tag(slab, "Хазайлгасан газрын зургийн ширээ (суурь зураг 1:1000-ийг масштабтай загварчилсан)");
  const [bcv, bc] = canvas(1600, Math.round(1600 * TD / TW)), btex = ctex(bcv);
  const basePl = new T.Mesh(new T.PlaneGeometry(TW, TD), new T.MeshStandardMaterial({ map: btex, roughness: 0.88 })); basePl.rotation.x = -Math.PI / 2; basePl.position.y = 0.002; basePl.receiveShadow = true; tilt.add(basePl);
  X.tag(basePl, "Суурь байр зүйн зураг: өндрийн шугам 1 м, хил, гол ба хамгаалалтын бүс");
  let content = null;   // дахин барих хэсэг (зам, талбар, байшин)
  const selM = own(X, "#f59e0b", { e: "#f59e0b", ei: 0.55, r: 0.5 });
  const mats = { park: own(X, "#4ade80", { r: 0.8 }), rem: own(X, "#a7f3d0", { r: 0.8 }), excl: own(X, "#3b82f6", { r: 0.7, op: 0.75 }), slope: own(X, "#d6b18a", { r: 0.8 }), flag: own(X, "#9ca3af", { r: 0.8 }), road: own(X, "#5b6470", { r: 0.85 }), walk: own(X, "#d6d3d1", { r: 0.85 }), river: own(X, "#2b7bd1", { r: 0.15, m: 0.1 }) };
  const palM = PAL.map((c) => own(X, c, { r: 0.75 }));
  // хилийн шон (улаан-цагаан)
  let pegG = null;
  const anchor = new T.Object3D(); tilt.add(anchor);
  // планиметр ба масштабын шугам
  const plan = new T.Group(); tilt.add(plan); plan.position.set(TW / 2 - 1.3, 0.01, TD / 2 - 0.55); plan.rotation.y = 0.4;
  plan.add(X.cyl(0.13, 0.15, 0.12, "#1f2937", { m: 0.6 }));
  const pArm = X.box(1.25, 0.03, 0.05, "#d1d5db", { m: 0.85, r: 0.25 }); pArm.position.set(0.6, 0.12, 0); plan.add(pArm);
  const tArm = X.box(1.1, 0.03, 0.05, "#d1d5db", { m: 0.85, r: 0.25 }); tArm.position.set(1.2 + 0.55 * Math.cos(0.9) - 0.55, 0.12, -0.55 * Math.sin(0.9)); tArm.rotation.y = 0.9; plan.add(tArm);
  const wheel = X.cyl(0.09, 0.09, 0.04, "#b45309", { m: 0.5, seg: 18 }); wheel.rotation.z = Math.PI / 2; wheel.position.set(1.22, 0.09, 0.02); plan.add(wheel);
  const drum = X.cyl(0.07, 0.07, 0.07, "#f8fafc", { seg: 18 }); drum.rotation.z = Math.PI / 2; drum.position.set(1.3, 0.09, 0.02); plan.add(drum);
  const lens = X.cyl(0.06, 0.06, 0.02, own(X, "#e0f2fe", { op: 0.6 }), { seg: 16 }); lens.position.set(1.2 + 1.1 * Math.cos(0.9), 0.03, -1.1 * Math.sin(0.9)); plan.add(lens);
  X.tag(plan, "Туйлт планиметр — хүрээг тойруулж талбайг механикаар хэмжинэ (±0.5 %)");
  const ruler = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 2.6, 3), X.mat("#f5f5f4", { r: 0.5 })); ruler.rotation.z = Math.PI / 2; ruler.position.set(-TW / 2 + 1.6, 0.06, TD / 2 - 0.35); tilt.add(ruler);
  X.tag(ruler, "Гурвалжин масштабын шугам (1:500 / 1:1000 / 1:2000)");
  // самбар: талбайн тархалт ба баланс
  const bd = board(X, 6.4, 2.5, { px: 1200, y: 2.0 }); X.add(bd.g, 0, 0, -3.15);
  X.tag(bd.g, "Самбар: талбар бүрийн талбай ба зорилтот талбай, газрын баланс");
  const ov = X.overlay({ title: "Тайлбар", w: 230, h: 214 });
  const lblSel = X.label("", anchor, { cls: "big" });

  /* ---- тооцоо ---- */
  let parcels = [], streets = [], misc = [], rows = [], bal = null, sel = -1, variants = [], moved = {}, gen = 0, checked = false, rS = rng(1);
  const slopeAt = (x, y) => { const h = 2, zx = (site.z(x + h, y) - site.z(x - h, y)) / (2 * h), zy = (site.z(x, y + h) - site.z(x, y - h)) / (2 * h); return Math.hypot(zx, zy) * 100; };
  const rivD = (x, y) => site.riv ? dpoly(x, y, site.riv) : Infinity;
  const onBoundary = (P) => { const S = site.S; for (const p of P) for (let i = 0; i < S.length; i++) { const a = S[i], b = S[(i + 1) % S.length]; if (dseg(p[0], p[1], a[0], a[1], b[0], b[1]) < 0.05) return true; } return false; };
  // мөрийн олон өнцөгтийг x = c шугамаар зүүн хэсгийн талбай
  const leftArea = (R, c) => pabs(clipHalf(R, 1, 0, c)) || 0;
  function cutsFor(R, P) {
    const [xa, , xb] = bbox(R), tot = pabs(R), n = Math.floor(tot / P + 1e-9), cuts = [xa];
    for (let k = 1; k <= n; k++) { let lo = cuts[k - 1], hi = xb; for (let it = 0; it < 48; it++) { const m = (lo + hi) / 2; if (leftArea(R, m) < k * P) lo = m; else hi = m; } cuts.push((lo + hi) / 2); }
    return { cuts, xb, tot, n };
  }
  function chord(P, y) { const Q = clipHalf(clipHalf(P, 0, 1, y + 0.05), 0, -1, -(y - 0.05)); if (Q.length < 3) return 0; const [a, , b] = bbox(Q); return b - a; }
  function layoutCalc() {
    const P = +X.p.area, f = +X.p.front, ws = +X.p.street, lay = LAY[X.p.layout] || LAY.grid, S = site.S, [x0, y0, x1, y1] = bbox(S), dp = P / f, Db = 2 * dp;
    streets = []; misc = []; rows = [];
    const hs = [], strips = [];
    let y = y0;
    for (let k = 0; k < 40; k++) {
      let top = y + Db; if (y1 - top < ws + 0.8 * dp) top = y1; // үлдэгдлийг сүүлийн блокт шингээнэ
      strips.push([y, top]); if (top >= y1) break;
      hs.push([top, top + ws]); y = top + ws;
    }
    const xm = (x0 + x1) / 2, cul = X.p.layout === "cul", spurL = Math.min((x1 - x0) / 2 - 1.2 * f, 105);
    // хэвтээ гудамж (cul-de-sac — нуруу гудамжнаас мухар салаа, үлдсэн хэсэг нь явган зам)
    for (const [ya, yb] of hs) {
      if (!cul) { const Q = clipConvex(rect(x0 - 1, ya, x1 + 1, yb), S); if (Q.length) streets.push({ poly: Q, len: chord(Q, (ya + yb) / 2), kind: "h", y: ya, x0: -Infinity, x1: Infinity }); }
      else {
        const Q = clipConvex(rect(xm - spurL, ya, xm + spurL, yb), S); if (Q.length) streets.push({ poly: Q, len: chord(Q, (ya + yb) / 2) - ws, kind: "spur", y: ya, x0: xm - spurL, x1: xm + spurL });
        [[x0 - 1, xm - spurL], [xm + spurL, x1 + 1]].forEach(([a, b]) => { const W = clipConvex(rect(a, ya, b, yb), S); if (W.length) misc.push({ poly: W, kind: "walk" }); });
      }
    }
    // босоо гудамж: блок бүрийн дотор (сүлжээ, гогцоо — шатрын хэлбэрээр), cul — дундах нуруу гудамж
    strips.forEach(([ya, yb], si) => {
      let xs = [];
      if (cul) xs = [xm - ws / 2];
      else { const off = X.p.layout === "loop" && si % 2 ? lay.Lb / 2 : 0; for (let x = x0 + lay.Lb + off; x < x1 - lay.Lb * 0.45; x += lay.Lb + ws) xs.push(x); }
      let xa = x0 - 1;
      const segs = [];
      for (const xv of xs) { const Q = clipConvex(rect(xv, ya, xv + ws, yb), S); if (Q.length) streets.push({ poly: Q, len: yb - ya, kind: "v", x0: xv, x1: xv + ws }); segs.push([xa, xv]); xa = xv + ws; }
      segs.push([xa, x1 + 1]);
      const two = yb - ya >= 1.4 * dp;
      for (const [a, b] of segs) {
        const halves = two ? [[ya, (ya + yb) / 2, "S"], [(ya + yb) / 2, yb, "N"]] : [[ya, yb, "S"]];
        for (const [r0, r1, face] of halves) { const R = clipConvex(rect(a, r0, b, r1), S); if (R.length && pabs(R) > 1) rows.push({ R, y0: r0, y1: r1, face, si }); }
      }
    });
  }
  function subdivide() {
    const P = +X.p.area, f = +X.p.front, ws = +X.p.street, buf = +X.p.buffer;
    parcels = [];
    rows.forEach((row, ri) => {
      const { cuts, xb, tot, n } = cutsFor(row.R, P);
      const mv = moved[ri] || {};
      const cc = cuts.map((c, i) => c + (mv[i] || 0));
      for (let i = 1; i < cc.length; i++) {
        const poly = clipHalf(clipHalf(row.R, 1, 0, cc[i]), -1, 0, -cc[i - 1]);
        if (poly.length < 3) continue;
        parcels.push({ poly, ri, ci: i, kind: "lot" });
      }
      const last = clipHalf(row.R, -1, 0, -cc[cc.length - 1]);
      if (last.length >= 3 && pabs(last) > 0.5) parcels.push({ poly: last, ri, ci: cc.length, kind: "rem" });
      row.n = n; row.tot = tot;
    });
    const fy = (p) => rows[p.ri].face === "S" ? rows[p.ri].y0 : rows[p.ri].y1;
    const meas = X.p.meas === "plan";
    rS = rng(1000 + gen * 7 + parcels.length);
    for (const p of parcels) {
      p.A = pabs(p.poly); p.c = pcent(p.poly);
      p.Am = meas ? p.A * (1 + 0.005 * gss(rS)) : p.A;
      p.front = chord(p.poly, fy(p)); p.depth = p.front > 0 ? p.A / p.front : 0;
      p.slope = slopeAt(p.c[0], p.c[1]); p.riv = rivD(p.c[0], p.c[1]);
      const yl = fy(p), mid = (bbox(p.poly)[0] + bbox(p.poly)[2]) / 2;
      const st = streets.some((s) => (s.kind === "h" || s.kind === "spur") && Math.abs(s.y - (rows[p.ri].face === "S" ? yl - ws : yl)) < 0.5 && mid > s.x0 && mid < s.x1) || streets.some((s) => s.kind === "v" && p.poly.some((q) => Math.abs(q[0] - s.x0) < 0.05 || Math.abs(q[0] - s.x1) < 0.05));
      p.access = st || onBoundary(p.poly);
      p.flags = [];
      if (p.kind === "lot") {
        if (p.riv < buf) p.flags.push("буфер");
        if (p.slope > 15) p.flags.push("налуу > 15 %");
        if (p.front < 12) p.flags.push("нүүр < 12 м");
        if (p.depth < 15) p.flags.push("гүн < 15 м");
        if (!p.access) p.flags.push("гудамжгүй");
      }
      p.use = p.kind === "rem" ? (p.riv < buf ? "excl" : "rem") : p.flags.includes("буфер") || p.flags.includes("налуу > 15 %") ? "excl" : p.flags.length ? "flag" : "lot";
    }
    // ногоон байгууламж: үлдэгдэл + цэцэрлэгт хүрээлэн (төвд ойр талбаруудыг) — зорилтот хувь хүртэл
    const Atot = pabs(site.S), target = +X.p.green / 100 * Atot, ctr = pcent(site.S);
    let green = sum(parcels.filter((p) => p.use === "rem").map((p) => p.A)) + sum(misc.map((m) => pabs(m.poly)));
    const cand = parcels.filter((p) => p.use === "lot").sort((a, b) => Math.hypot(a.c[0] - ctr[0], a.c[1] - ctr[1]) - Math.hypot(b.c[0] - ctr[0], b.c[1] - ctr[1]));
    for (const p of cand) { if (green >= target) break; p.use = "park"; green += p.A; }
    let k = 0; for (const p of parcels) if (p.use === "lot" || p.use === "flag") p.no = ++k;
  }
  function balance() {
    const Atot = pabs(site.S), meas = X.p.meas === "plan", am = (p) => meas ? p.Am : p.A;
    const lots = parcels.filter((p) => p.use === "lot"), flagged = parcels.filter((p) => p.use === "flag");
    const road = sum(streets.map((s) => pabs(s.poly))), walk = sum(misc.map((m) => pabs(m.poly)));
    const assign = sum(lots.map(am)), flag = sum(flagged.map(am)), park = sum(parcels.filter((p) => p.use === "park").map(am)), rem = sum(parcels.filter((p) => p.use === "rem").map(am)), excl = sum(parcels.filter((p) => p.use === "excl").map(am));
    const green = park + rem + walk, tot = assign + flag + green + excl + road;
    const As = lots.map((p) => p.A), rl = sum(streets.map((s) => s.len));
    const pub = (road + green + excl) / Atot;
    bal = { Atot, road, assign, flag, green, excl, park, rem, walk, tot, closure: (tot - Atot) / Atot * 100, n: lots.length, nAll: lots.length + flagged.length,
      mean: mean(As), min: As.length ? Math.min(...As) : NaN, max: As.length ? Math.max(...As) : NaN, rl, rlp: lots.length ? rl / lots.length : NaN,
      pA: assign / Atot * 100, pR: road / Atot * 100, pG: green / Atot * 100, pE: excl / Atot * 100, pF: flag / Atot * 100,
      contrib: site.pubBefore > 0 ? (pub - site.pubBefore) / (1 - site.pubBefore) : null };
    return bal;
  }

  /* ---- зураглал ---- */
  const toPx = (x, y) => [((x - cx) * sc + TW / 2) / TW * bcv.width, ((-(y - cy)) * sc + TD / 2) / TD * bcv.height];
  function drawBase() {
    const c = bc, W = bcv.width, H = bcv.height, S = site.S, [x0, y0, x1, y1] = bbox(S);
    c.fillStyle = "#e8eedc"; c.fillRect(0, 0, W, H);
    // өндрийн өнгө ба өндрийн шугам (1 м) — тор дээрх утгаар
    const N = 80, zs = [], gx = (i) => cx + ((i / N) * TW - TW / 2) / sc, gy = (j) => cy - ((j / N) * TD - TD / 2) / sc;
    let zmin = Infinity, zmax = -Infinity;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const z = site.z(gx(i), gy(j)); zs.push(z); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const z = zs[j * (N + 1) + i], t = (z - zmin) / ((zmax - zmin) || 1); c.fillStyle = mix("#cddfb0", "#b9a073", t * 0.9); c.fillRect(i * W / N, j * H / N, W / N + 1, H / N + 1); }
    c.strokeStyle = "rgba(120,85,40,.45)"; c.lineWidth = 1.2;
    for (let z = Math.ceil(zmin); z <= zmax; z += 1) {
      c.beginPath();
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = zs[j * (N + 1) + i], b = zs[j * (N + 1) + i + 1], d = zs[(j + 1) * (N + 1) + i];
        if ((a - z) * (b - z) < 0) { const t = (z - a) / (b - a); c.moveTo((i + t) * W / N, j * H / N); c.lineTo((i + t) * W / N, j * H / N + 2); }
        if ((a - z) * (d - z) < 0) { const t = (z - a) / (d - a); c.moveTo(i * W / N, (j + t) * H / N); c.lineTo(i * W / N + 2, (j + t) * H / N); }
      }
      c.stroke();
    }
    // хуучин хашаанууд (гэр хороолол)
    if (site.old) { c.strokeStyle = "rgba(120,53,15,.55)"; c.lineWidth = 2; c.setLineDash([6, 4]); for (const q of site.old) { c.beginPath(); q.forEach((p, i) => { const [u, v] = toPx(...p); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.closePath(); c.stroke(); } c.setLineDash([]); }
    // гол ба хамгаалалтын бүс
    if (site.riv) {
      const pxm = bcv.width / TW * sc, buf = +X.p.buffer;
      c.lineCap = c.lineJoin = "round";
      if (buf > 0) { c.strokeStyle = "rgba(59,130,246,.22)"; c.lineWidth = 2 * buf * pxm; c.beginPath(); site.riv.forEach((p, i) => { const [u, v] = toPx(...p); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.stroke(); }
      c.strokeStyle = "#2b7bd1"; c.lineWidth = 14 * pxm; c.beginPath(); site.riv.forEach((p, i) => { const [u, v] = toPx(...p); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.stroke();
      const [u, v] = toPx(...site.riv[2]); txt(c, `гол · буфер ${buf} м`, u - 14, v, { f: F(26, 800), c: "#1e3a8a", a: "right", halo: "#ffffff" });
    }
    // хил
    c.strokeStyle = "#b91c1c"; c.lineWidth = 4; c.setLineDash([18, 8]); c.beginPath(); S.forEach((p, i) => { const [u, v] = toPx(...p); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.closePath(); c.stroke(); c.setLineDash([]);
    S.forEach((p, i) => { const [u, v] = toPx(...p); txt(c, `${i + 1}`, u + 10, v - 14, { f: F(24, 800), c: "#7f1d1d", halo: "#ffffff" }); });
    // масштаб ба хойд зүг
    const pxm = W / TW * sc, L = 100 * pxm; c.fillStyle = "#111827"; c.fillRect(40, H - 46, L, 10); c.fillStyle = "#ffffff"; c.fillRect(40 + L / 2, H - 44, L / 2 - 2, 6);
    txt(c, "0", 40, H - 62, { f: F(20, 700), a: "center" }); txt(c, "100 м", 40 + L, H - 62, { f: F(20, 700), a: "center" });
    arrow2(c, W - 60, 110, W - 60, 40, "#111827", 5); txt(c, "Х", W - 60, 130, { f: F(26, 900), a: "center" });
    txt(c, site.n + " · A = " + ni(pabs(S)) + " м²", 30, 34, { f: F(28, 800), c: "#1f2937", halo: "#ffffff" });
    btex.needsUpdate = true;
  }
  function build() {
    kill(content); content = new T.Group(); tilt.add(content);
    const ox = cx, oy = cy, y0 = 0.004;
    for (const s of streets) { const m = new T.Mesh(polyGeo(s.poly, sc, 0.018, ox, oy), mats.road); m.position.y = y0; X.tag(m, s.kind === "v" ? "Хөндлөн гудамж" : s.kind === "spur" ? "Мухар гудамж (салаа)" : "Дотоод гудамж (" + X.p.street + " м)"); content.add(m); }
    for (const w of misc) { const m = new T.Mesh(polyGeo(w.poly, sc, 0.012, ox, oy), mats.walk); m.position.y = y0; X.tag(m, "Явган зам, ногоон зурвас (нийтийн эзэмшил)"); content.add(m); }
    parcels.forEach((p, i) => {
      const M = p.use === "park" ? mats.park : p.use === "rem" ? mats.rem : p.use === "excl" ? (p.flags.includes("буфер") || p.riv < +X.p.buffer ? mats.excl : mats.slope) : p.use === "flag" ? mats.flag : palM[(p.ri * 3 + p.ci) % palM.length];
      const geo = polyGeo(p.poly.map((q) => { const [ccx, ccy] = p.c; return [ccx + (q[0] - ccx) * 0.985, ccy + (q[1] - ccy) * 0.985]; }), sc, 0.035, ox, oy);
      const m = new T.Mesh(geo, i === sel ? selM : M); m.position.y = y0; m.userData.base = M; p.mesh = m; content.add(m);
      const nm = p.use === "lot" ? `Нэгж талбар №${p.no}: ${nf(p.A, 1)} м² (нүүр ${nf(p.front, 1)} м)` : p.use === "park" ? "Цэцэрлэгт хүрээлэн (нийтийн)" : p.use === "rem" ? `Үлдэгдэл ${nf(p.A, 0)} м² → ногоон байгууламж` : p.use === "excl" ? `Хасагдсан: ${p.flags.join(", ") || "голын бүс"}` : `Шаардлага хангахгүй: ${p.flags.join(", ")}`;
      X.tag(m, nm, () => { select(i); });
      const hx = (p.c[0] - ox) * sc, hz = -(p.c[1] - oy) * sc;
      if (p.use === "lot") {
        const ang = rows[p.ri].face === "S" ? 0 : Math.PI, hs = clamp(p.front * sc * 0.42, 0.08, 0.26);
        const o = site.k === "ger" ? kit.ger(hs * 0.55) : kit.house(hs, hs * 0.85, hs * 0.75, "#efe4d2", (p.ci % 2) ? "#9a3412" : "#1d4ed8");
        o.position.set(hx, y0 + 0.036, hz); o.rotation.y = ang; content.add(o);
      } else if (p.use === "park") { for (let t = 0; t < 3; t++) { const tr = kit.tree(0.12 + 0.03 * t, t % 2 ? "#2f6b2f" : "#3f7f36"); tr.position.set(hx + (t - 1) * 0.12, y0 + 0.036, hz + ((t * 7) % 3 - 1) * 0.08); content.add(tr); } }
    });
    if (site.riv) { const pts = site.riv.map((p) => [(p[0] - ox) * sc, 0.03, -(p[1] - oy) * sc]); const rv = X.tube(pts, 0.035, mats.river, { seg: 60 }); rv.scale.y = 0.35; content.add(rv); X.tag(rv, "Гол (усны тухай хуулиар хамгаалалтын бүс)"); }
    // хилийн шон
    kill(pegG); const pg = new T.Group(); tilt.add(pg); pegG = pg;
    site.S.forEach((p, i) => { const g = new T.Group(); g.add(X.cyl(0.035, 0.035, 0.32, "#f8fafc", { seg: 10 })); const r = X.cyl(0.036, 0.036, 0.08, "#dc2626", { seg: 10 }); r.position.y = 0.2; g.add(r); g.position.set((p[0] - ox) * sc, 0, -(p[1] - oy) * sc); X.tag(g, `Хилийн эргэлтийн цэг ${i + 1}: X = ${nf(p[1], 2)}, Y = ${nf(p[0], 2)} м (орон нутгийн)`); pg.add(g); });
    shadow(content);
  }
  function drawBoard() {
    const s = bd.scr; s.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, "Талбар бүрийн талбай (м²) ба зорилт", 24, 30, { f: F(26, 800) });
      const P = +X.p.area, pts = parcels.filter((p) => p.use === "lot" || p.use === "flag").map((p) => [p.no, X.p.meas === "plan" ? p.Am : p.A]);
      gplot(c, 10, 50, W * 0.6 - 20, H - 60, [{ pts: pts.filter((q, i) => parcels.find((p) => p.no === q[0])?.use === "lot"), c: "#2563eb", line: false, dots: 5 }, { pts: pts.filter((q) => parcels.find((p) => p.no === q[0])?.use === "flag"), c: "#9ca3af", line: false, dots: 5 }],
        { fs: 18, xl: "Талбар №", yl: "A, м²", yr: [P * 0.9, P * 1.1], xr: [0, Math.max(10, pts.length + 1)], lines: [{ y: P, n: "зорилт " + P, c: "#16a34a" }, { y: P * 1.01, c: "#f59e0b" }, { y: P * 0.99, n: "±1 %", c: "#f59e0b" }] });
      const b = bal || balance(), x0 = W * 0.6 + 10;
      txt(c, "Газрын баланс", x0, 30, { f: F(26, 800) });
      const rowsT = [["Ангилал", "м²", "%"], ["Суурьшил (олгох)", ni(b.assign), nf(b.pA, 1)], ["Шаардлага хангаагүй", ni(b.flag), nf(b.pF, 1)], ["Зам, гудамж", ni(b.road), nf(b.pR, 1)], ["Ногоон, нийтийн", ni(b.green), nf(b.pG, 1)], ["Хасагдсан (буфер, налуу)", ni(b.excl), nf(b.pE, 1)], ["Нийт (Σ)", ni(b.tot), nf(b.tot / b.Atot * 100, 2)], ["Координатаар A", ni(b.Atot), "100"]];
      table(c, x0, 50, [250, 125, 75], rowsT, { fs: 18, rh: 34, hl: (i, j) => i === 3 && (b.pR < NORM.road[0] || b.pR > NORM.road[1]) ? "#b91c1c" : i === 4 && b.pG < NORM.green ? "#b91c1c" : null });
      txt(c, `Хаалт: ${nfs(b.closure, 3)} % (≤ 0.1 %)`, x0, H - 26, { f: F(20, 800), c: Math.abs(b.closure) <= 0.1 ? "#15803d" : "#b91c1c" });
    });
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const it = [["#fcd34d", "Нэгж талбар (олгох)"], ["#9ca3af", "Шаардлага хангаагүй"], ["#5b6470", "Гудамж, зам"], ["#4ade80", "Цэцэрлэгт хүрээлэн"], ["#a7f3d0", "Үлдэгдэл → ногоон"], ["#d6d3d1", "Явган зам"], ["#3b82f6", "Голын хамгаалалтын бүс"], ["#d6b18a", "Налуу > 15 %"], ["#f59e0b", "Сонгосон талбар"]];
    it.forEach(([col, n], i) => { c.fillStyle = col; c.fillRect(12, 12 + i * 22, 18, 14); txt(c, n, 38, 19 + i * 22, { f: F(12.5, 700), c: "#e2e8f0" }); });
  }
  function select(i) {
    if (sel >= 0 && parcels[sel]?.mesh) parcels[sel].mesh.material = parcels[sel].mesh.userData.base;
    sel = i; const p = parcels[i]; if (!p) return;
    if (p.mesh) p.mesh.material = selM;
    anchor.position.set((p.c[0] - cx) * sc, 0.45, -(p.c[1] - cy) * sc); X.step(3);
  }
  function generate(keepMoves) {
    if (!keepMoves) moved = {};
    gen++; site = siteDef(X.p.site);
    const [x0, y0, x1, y1] = bbox(site.S); cx = (x0 + x1) / 2; cy = (y0 + y1) / 2 + (site.riv ? 0 : 0); sc = Math.min((TW - 0.8) / ((site.riv ? 430 : x1) - x0 + 30), (TD - 0.7) / (y1 - y0 + 20)); if (site.riv) cx = (x0 + 425) / 2;
    layoutCalc(); subdivide(); balance();
    if (sel >= parcels.length || sel < 0 || !(parcels[sel]?.use === "lot" || parcels[sel]?.use === "flag")) sel = parcels.findIndex((p) => p.use === "lot");
    drawBase(); build(); select(sel); drawBoard(); drawOv(); plotBars();
  }
  function plotBars() {
    const b = bal, L = [];
    variants.forEach((v, i) => { L.push([`В${i + 1} суурь`, +v.pA.toFixed(1), "#f59e0b"], [`В${i + 1} зам`, +v.pR.toFixed(1), "#475569"], [`В${i + 1} ногоон`, +v.pG.toFixed(1), "#16a34a"]); });
    if (b) L.push(["Одоо суурь", +b.pA.toFixed(1), "#fbbf24"], ["Одоо зам", +b.pR.toFixed(1), "#64748b"], ["Одоо ногоон", +b.pG.toFixed(1), "#4ade80"]);
    L.push(["Норм зам", 20, "#cbd5e1"], ["Норм ногоон", NORM.green, "#bbf7d0"]);
    X.bars(L);
  }
  function moveLine(d) {
    const p = parcels[sel]; if (!p || p.kind !== "lot") { X.note("Эхлээд нэгж талбар дээр дарж сонгоно уу", true); return; }
    const mv = (moved[p.ri] ||= {}); mv[p.ci] = +(((mv[p.ci] || 0) + d)).toFixed(2);
    const keep = sel; layoutCalc(); subdivide(); balance(); sel = keep; build(); select(keep); drawBoard(); plotBars();
    const q = parcels[keep]; X.note(`Хуваах шугам ${d > 0 ? "+" : "−"}0.5 м: талбар №${q.no} = ${nf(q.A, 1)} м² (зөрүү ${nfs(q.A - +X.p.area, 1)} м²)`);
  }
  function checkAreas() {
    X.clearRows(); checked = true;
    const P = +X.p.area, meas = X.p.meas === "plan", L = parcels.filter((p) => p.use === "lot" || p.use === "flag");
    let bad = 0;
    for (const p of L) { const A = meas ? p.Am : p.A, dA = A - P; if (Math.abs(dA) > 0.5) bad++; X.row([`№${p.no}`, +p.front.toFixed(2), +p.depth.toFixed(2), +A.toFixed(1), +dA.toFixed(2), p.use === "lot" ? "Амины орон сууц" : "⚠ " + p.flags.join(", ")]); }
    X.step(3);
    X.note(bad ? `${bad} талбарын талбай зорилтоос ±0.5 м²-аас их зөрүүтэй${meas ? " (планиметрийн уншилтын алдаа ±0.5 %)" : ""}` : "Бүх талбарын талбай координатаар яг тохирлоо");
  }
  function doBalance() {
    const b = balance(); X.step(4); drawBoard();
    const okR = b.pR >= NORM.road[0] && b.pR <= NORM.road[1], okG = b.pG >= NORM.green;
    X.result(`Газрын баланс: суурьшил <b>${nf(b.pA, 1)} %</b> (${b.n} талбар), зам <b>${nf(b.pR, 1)} %</b> ${okR ? "✓" : "⚠ норм " + NORM.road.join("–") + " %"}, ногоон/нийтийн <b>${nf(b.pG, 1)} %</b> ${okG ? "✓" : "⚠ ≥ " + NORM.green + " %"}, хасагдсан ${nf(b.pE, 1)} %. ` +
      `Нэг талбарт ногдох гудамжны урт <b>${nf(b.rlp, 1)} м</b>; балансын хаалт ${nfs(b.closure, 3)} % ${Math.abs(b.closure) <= 0.1 ? "(≤ 0.1 % ✓)" : "(&gt; 0.1 % — планиметрийн уншилтыг шалгах)"}.` +
      (b.contrib != null ? ` Дахин төлөвлөлтийн газар хандивлах коэффициент = (нэмэгдсэн нийтийн газар)/(анхны хувийн газар) = <b>${nf(b.contrib * 100, 1)} %</b> (анх нийтийн газар 18 %).` : ""));
  }

  const I = {
    title: "Газар зохион байгуулалт: хорооллын нэгж талбарын хуваалт, талбайн тооцоо, газрын баланс",
    goal: "Өгөгдсөн хорооллын хилд зам, гудамж, ногоон байгууламжийн зурвас төлөвлөж, <b>заасан талбайтай нэгж талбарууд</b>-ыг (ж: 0.07 га) зэрэгцээ шугамаар таслах аргаар хувааж координатаар талбайг шалгах; <b>газрын баланс</b> (суурьшил, зам, нийтийн эзэмшил)-ыг гаргаж, төлөвлөлтийн нормтой харьцуулан хувилбаруудыг үнэлэх.",
    kit: ["Суурь байр зүйн зураг 1:1000, хилийн эргэлтийн цэгийн координат", "CAD/GIS программ", "Планиметр", "Масштабын шугам", "Төлөвлөлтийн норм, дүрэм"],
    theory: "<p><b>Координатаар талбай</b> (Гауссын/шнурын томьёо): <b>2A = Σ(x<sub>i</sub>·y<sub>i+1</sub> − x<sub>i+1</sub>·y<sub>i</sub>)</b>. Энэ нь зургаас нүдээр хэмжих, планиметрээс (±0.5 %) хамаагүй нарийн бөгөөд хуваалтын шугамыг тооцоогоор тогтооно.</p>" +
      "<p><b>Зэрэгцээ шугамаар тасдах:</b> a суурьтай, α, β өнцөгтэй трапецаас P талбайг суурьтай зэрэгцээ шугамаар таслахад шинэ шугамын урт <b>b′ = √(a² − 2P·(cot α + cot β))</b>, гүн <b>h = (a − b′)/(cot α + cot β)</b>; тэгш өнцөгтөд h = P/a. Гурвалжингаар (цэгээр дамжуулан) хуваахад P = ½·a·h → төгсгөлийн цэгийг шилжүүлнэ. Энд мөр бүрийг x = c шугамаар тасалж, A(c) = P·k нөхцөлийг бисекцээр 10⁻⁶ м² хүртэл шийднэ.</p>" +
      "<p><b>Хэмжээний шаардлага:</b> нүүр/гүний харьцаа 1:1.5–1:3; гудамжны улаан шугамын өргөн — дотоод 12–16 м, цуглуулах 20–30 м; блокийн гүн = 2 × талбарын гүн (нуруу нуруугаараа). Монголд гэр бүлийн хэрэгцээнд өмчлүүлэх газар: УБ-д <b>0.07 га</b> хүртэл, аймгийн төвд 0.35 га, сумын төвд 0.5 га хүртэл.</p>" +
      "<p><b>Газрын баланс:</b> Σ ангиллын талбай = нийт талбай (хаалт ≤ 0.1 %). Үзүүлэлт: олгох (борлуулах) газрын %, замын %, ногоон/нийтийн %, талбарын тоо, нэг талбарт ногдох гудамжны урт; дахин төлөвлөлтөд <b>газар хандивлах коэффициент</b> = (нэмэгдсэн нийтийн газар)/(анхны хувийн газар). Норм (жишиг, шалгаж хэрэглэнэ): зам 15–25 %, ногоон ≥ 10 %.</p>",
    safety: "Тооцоо, зураг төслийн ажил — тусгай аюулгүй ажиллагаагүй; талбайд хил тэмдэглэхдээ зам, шугам сүлжээний хамгаалалтын зурвасыг баримтлах.",
    steps: ["Хорооллын хил, одоо байгаа зам, шугам сүлжээний зурвасыг судална", "Гол ба дотоод гудамжны тэнхлэг, өргөнийг сонгоно", "Нэгж талбарын хэмжээ, нүүрний өргөнийг тогтоож автоматаар/гараар хуваана", "Талбар бүрийн талбайг координатаар шалгаж засварлана", "Газрын балансыг гаргаж нормтой харьцуулна", "Хоёр хувилбарыг үзүүлэлтээр харьцуулна"],
    params: [
      { k: "site", n: "Талбай", opts: [["rect", "Тэгш дөрвөлжин 6 га"], ["irr", "Жигд бус 9 га (гол, налуутай)"], ["ger", "Гэр хорооллын дахин төлөвлөлт"]], v: "rect" },
      { k: "area", n: "Нэгж талбарын талбай", u: "м²", min: 400, max: 3500, step: 50, v: 700 },
      { k: "front", n: "Нүүрний өргөн", u: "м", min: 12, max: 40, step: 1, v: 20 },
      { k: "street", n: "Дотоод гудамжны өргөн", u: "м", min: 8, max: 20, step: 1, v: 12 },
      { k: "layout", n: "Гудамжны бүтэц", opts: [["grid", "Сүлжээ"], ["cul", "Мухар гудамж (cul-de-sac)"], ["loop", "Гогцоо"]], v: "grid" },
      { k: "green", n: "Ногоон байгууламжийн зорилт", u: "%", min: 5, max: 25, step: 1, v: 10 },
      { k: "buffer", n: "Голын хамгаалалтын бүс", u: "м", min: 0, max: 200, step: 5, v: 50 },
      { k: "meas", n: "Талбай хэмжих арга", opts: [["coord", "Координатаар (яг)"], ["plan", "Планиметр (±0.5 %)"]], v: "coord" },
    ],
    actions: [{ k: "gen", n: "Хуваалт үүсгэх", pri: true, icon: "play" }, { k: "mvp", n: "Хуваах шугам +0.5 м" }, { k: "mvm", n: "Хуваах шугам −0.5 м" }, { k: "check", n: "Талбайг шалгах" }, { k: "bal", n: "Газрын баланс" }, { k: "save", n: "Хувилбар хадгалах" }],
    chart: { x: "Хувилбар · ангилал", y: "Газрын баланс, %", type: "line" },
    cols: ["Талбар №", "Нүүр, м", "Гүн, м", "Талбай, м²", "Зөрүү, м²", "Зориулалт"],
    view: { pos: [0.2, 9.6, 11.4], target: [0, 1.1, -0.6] },
    reset() { variants = []; moved = {}; sel = -1; checked = false; X.clearRows(); X.result(null); X.step(0); X.step(1); generate(); X.step(2); },
    onParam(k) {
      if (k === "meas") { subdivide(); balance(); drawBoard(); plotBars(); if (checked) checkAreas(); return; }
      generate(k === "buffer" || k === "green" ? true : false);
    },
    onAction(k) {
      if (k === "gen") { generate(); X.step(2); X.note(`${bal.n} нэгж талбар · ${LAY[X.p.layout].n} · талбар бүр ${X.p.area} м²`); }
      else if (k === "mvp") moveLine(0.5);
      else if (k === "mvm") moveLine(-0.5);
      else if (k === "check") checkAreas();
      else if (k === "bal") doBalance();
      else if (k === "save") {
        const b = balance(); variants.push({ lay: X.p.layout, P: +X.p.area, pA: b.pA, pR: b.pR, pG: b.pG, n: b.n, rlp: b.rlp }); if (variants.length > 3) variants.shift();
        X.step(5); plotBars(); X.note(`Хувилбар ${variants.length}: ${LAY[X.p.layout].n}, суурьшил ${nf(b.pA, 1)} %, зам ${nf(b.pR, 1)} %`);
        if (variants.length >= 2) { const a = variants[variants.length - 2], c = variants[variants.length - 1]; X.result(`Хувилбарын харьцуулалт: олгох газар ${nf(a.pA, 1)} % → <b>${nf(c.pA, 1)} %</b> (${nfs(c.pA - a.pA, 1)} пункт), зам ${nf(a.pR, 1)} % → <b>${nf(c.pR, 1)} %</b>, талбарын тоо ${a.n} → ${c.n}, нэг талбарт ногдох гудамж ${nf(a.rlp, 1)} → ${nf(c.rlp, 1)} м. Гудамжны бүтэц нь хуваалтын «далд өртөг»: ижил блокоос олгох газар 10–15 %-иар зөрж болно.`); }
      }
    },
    tick(dt, t) {
      wheel.rotation.x = t * 0.6; drum.rotation.x = t * 0.6;
      const p = parcels[sel];
      setL(lblSel, p && (p.use === "lot" || p.use === "flag") ? `№${p.no}: ${nf(X.p.meas === "plan" ? p.Am : p.A, 1)} м²` : "—");
    },
    read() {
      const b = bal || {};
      return [["Талбарын тоо", String(b.n ?? "—")], ["Дундаж талбай", nf(b.mean, 1), "м²"], ["Мин / макс", `${nf(b.min, 1)} / ${nf(b.max, 1)}`, "м²"], ["Олгох газар", nf(b.pA, 1), "%"], ["Зам, гудамж", nf(b.pR, 1), "%"], ["Ногоон, нийтийн", nf(b.pG, 1), "%"],
        ["Гудамж / талбар", nf(b.rlp, 1), "м"], ["Балансын хаалт", nfs(b.closure, 3), "%"], ["Хасагдсан (налуу, буфер)", ni(b.excl), "м²"]];
    },
    busy: () => false,
    snap: () => ({ variants, moved }),
    load(s) { if (!s) return; variants = Array.isArray(s.variants) ? s.variants.slice(-3) : []; moved = s.moved && typeof s.moved === "object" ? s.moved : {}; generate(true); },
    dispose() { kit.dispose(); },
  };
  drawOv();
  return I;
};

/* ======================= land.cad — кадастрын хэмжилт, талбайн нарийвчлал, топологи ======================= */
LM.cad = (X) => {
  // нэгж талбарын төрөл: эргэлтийн цэг (м, CCW), бүртгэлийн талбай, хилийн цэгийн шаардлагатай нарийвчлал, эрхийн төрөл
  const TY = {
    urban: { n: "Хотын хашаа (700 м²)", P: [[0, 0], [26.2, -1.1], [27.4, 24.9], [12.6, 27.8], [-0.8, 26.3]], A: 700, mreq: 0.10, cls: "хот суурин (0.05–0.10 м)", right: "өмчлөх", use: "Гэр бүлийн хэрэгцээний газар", pre: "1823", fence: true, houses: true },
    dacha: { n: "Зуслангийн талбай (1 000 м²)", P: [[0, 0], [24.6, 0.8], [25.9, 40.7], [0.4, 39.2]], A: 1000, mreq: 0.20, cls: "тосгон, сумын төв (0.2 м)", right: "эзэмших", use: "Зуслангийн газар", pre: "1802", fence: true, houses: true },
    crop: { n: "Тариалангийн талбай (50 га)", P: [[0, 0], [835, -38], [880, 560], [40, 610]], A: 500000, mreq: 1.0, cls: "ХАА-н тариалан (0.5–1 м)", right: "эзэмших", use: "Тариалангийн газар", pre: "2104", fence: false, houses: false },
    past: { n: "Бэлчээрийн нэгж (1 200 га)", P: [[0, 0], [4100, -350], [4600, 2300], [2200, 3400], [-300, 2600]], A: 12000000, mreq: 5.0, cls: "бэлчээр (2.5–5 м)", right: "ашиглах", use: "Өвөлжөө, хаваржааны бэлчээр", pre: "0912", fence: false, houses: false },
  };
  const ME = { rtk: { n: "RTK GNSS (1–2 см)", mp: 0.02 }, ts: { n: "Электрон тахеометр", mp: 0.01 }, hgps: { n: "Гар GPS (±3 м)", mp: 3 }, dig: { n: "Зургаас дижитжуулах (1:2000)", mp: 0.5 } };
  let ty = TY.urban, P0 = [], s = 1, cen = [0, 0], nbs = [], meas = [], cur = -1, round = 1, res = null, fixed = false, regd = false, rM = rng(11), seedN = 1;
  const kit = miniKit(X);
  const ORX = 5308400, ORY = 631200; // орон нутгийн координатын эх (UTM-тэй төстэй, X — хойд, Y — зүүн)

  /* ---- 3D: суурь (диорама) ---- */
  const GW = 12.6, GD = 6.4;
  X.add(X.box(GW + 0.2, 0.12, GD + 0.2, "#5b4a3a", { r: 0.8 }), 0, 0, 0);
  const [gcv, gc] = canvas(1600, Math.round(1600 * GD / GW)), gtex = ctex(gcv);
  const ground = new T.Mesh(new T.PlaneGeometry(GW, GD), new T.MeshStandardMaterial({ map: gtex, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.position.y = 0.122; ground.receiveShadow = true; X.g.add(ground);
  X.tag(ground, "Хашаалсан нэгж талбаруудтай хороолол (диорама)");
  const Y0 = 0.125;
  let scene = null, slivers = null;
  const nbM = own(X, "#60a5fa", { op: 0.32, r: 0.6 }), ovM = own(X, "#dc2626", { op: 0.85, r: 0.5 }), gapM = own(X, "#facc15", { op: 0.85, r: 0.5 });
  const [hcv, hc] = canvas(64, 64); hc.fillStyle = "#dc2626"; hc.fillRect(0, 0, 64, 64); hatch(hc, "#ffffff", 12, 4); const hT = ctex(hcv); hT.wrapS = hT.wrapT = T.RepeatWrapping; ovM.map = hT; ovM.color = X.col("#ffffff");
  const line = lineBuf(X, 64, "#dc2626", { strip: true }); line.L.position.y = Y0 + 0.03; X.g.add(line.L);
  // хэмжигч (вех + GNSS антен / призм), базын станц, тахеометр
  const sv = person(X, { h: 0.95, vest: "#f97316" }); X.add(sv.g, 0, Y0, 3);
  X.tag(sv.g, "Геодезич — вехийг эргэлтийн цэг дээр босоо барьж (тойргийн түвшин) хэмжинэ");
  const pole = new T.Group(); sv.g.add(pole); pole.position.set(0.22 * sv.k, 0, 0.18 * sv.k);
  pole.add(X.cyl(0.018, 0.018, 1.45, "#f8fafc", { seg: 8 })); [0.25, 0.65, 1.05].forEach((y) => { const b = X.cyl(0.019, 0.019, 0.12, "#dc2626", { seg: 8 }); b.position.y = y; pole.add(b); });
  const ant = new T.Group(); ant.position.y = 1.45; pole.add(ant); ant.add(X.cyl(0.11, 0.11, 0.06, "#e5e7eb", { seg: 20 })); const dome = X.sphere(0.1, "#f8fafc", { seg: 14 }); dome.scale.y = 0.45; dome.position.y = 0.06; ant.add(dome);
  const prism = new T.Group(); prism.position.y = 1.45; pole.add(prism); prism.add(X.cyl(0.07, 0.07, 0.08, "#facc15", { seg: 16 })); const pg = X.sphere(0.05, own(X, "#fde68a", { op: 0.6 }), { seg: 12 }); pg.position.y = 0.04; prism.add(pg);
  const ctl = X.rbox(0.12, 0.18, 0.04, 0.02, "#111827"); ctl.position.set(-0.08, 0.85, 0.05); pole.add(ctl);
  const hgps = X.rbox(0.06, 0.12, 0.025, 0.01, "#facc15"); hgps.position.set(0, -0.6 * sv.k, 0.05); sv.armR.add(hgps);
  const base = new T.Group(); X.add(base, -5.4, Y0, -2.3); base.add(tripod(X, 1.25, "#f59e0b")); const bant = X.cyl(0.12, 0.12, 0.07, "#e5e7eb", { seg: 20 }); bant.position.y = 1.25; base.add(bant); const radio = X.box(0.18, 0.26, 0.12, "#1f2937"); radio.position.set(0.2, 0.3, 0.1); base.add(radio);
  X.tag(base, "RTK-ийн базын станц (мэдэгдэх цэг дээр) — радио/NTRIP засвар дамжуулна");
  const tst = new T.Group(); X.add(tst, -5.4, Y0, -2.3); tst.add(tripod(X, 1.1, "#d97706")); const tb = X.rbox(0.26, 0.3, 0.2, 0.04, "#facc15"); tb.position.y = 1.1; tst.add(tb); const tel = X.cyl(0.06, 0.07, 0.3, "#1f2937"); tel.rotation.z = Math.PI / 2; tel.position.set(0, 1.3, 0); tst.add(tel);
  X.tag(tst, "Электрон тахеометр (2″, 2 мм + 2 ppm) — призм рүү зай, өнцөг хэмжинэ");
  const beam = lineBuf(X, 2, "#ef4444", { op: 0.8 }); X.g.add(beam.L);
  const pegs = [];
  // самбар: кадастрын зураг; оверлей — давхцал/завсрын томруулсан харагдац
  const bd = board(X, 5.6, 2.6, { px: 1200, y: 1.6 }); X.add(bd.g, 3.4, 0, -3.35, -0.12);
  X.tag(bd.g, "Кадастрын зургийн хуудас: нэгж талбарын дугаар, координат, талбай, хөршүүд");
  const ov = X.overlay({ title: "Давхцал / завсар (томруулсан)", w: 240, h: 200 });
  const lbl = X.label("", [0, 1.6, 0], { cls: "big" });

  /* ---- тооцоо ---- */
  function areaErr(Pt, mp) { const n = Pt.length; let s2 = 0; for (let i = 0; i < n; i++) { const a = Pt[(i - 1 + n) % n], b = Pt[(i + 1) % n]; s2 += (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2; } return { mA: mp / (2 * Math.SQRT2) * Math.sqrt(s2), sD2: s2 }; }
  function shapeFor(k) { const t = TY[k], c = pcent(t.P), f = Math.sqrt(t.A / pabs(t.P)); return t.P.map((p) => [(p[0] - c[0]) * f, (p[1] - c[1]) * f]); }
  function regArea() { const e = X.p.reg === "m4" ? -0.04 : X.p.reg === "p8" ? 0.08 : 0; return ty.A * (1 + e); }
  function makeNbs() {
    const n = P0.length, conf = X.p.conf, r = rng(seedN * 31 + 7), D = Math.sqrt(ty.A) * 0.9;
    nbs = [];
    const edges = n === 5 ? [1, 2, 4] : [1, 2, 3];
    edges.forEach((ei, k) => {
      const a = P0[ei % n], b = P0[(ei + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey), nx = ey / L, ny = -ex / L;
      const del = k === 0 ? (conf === "ov" ? -0.4 : conf === "gap" ? 0.3 : 0) : 0;
      const jit = () => (conf === "none" && k === 0 ? 0 : 0.012 * gss(r));
      const A2 = [a[0] + nx * del + jit(), a[1] + ny * del + jit()], B2 = [b[0] + nx * del + jit(), b[1] + ny * del + jit()];
      const poly = [B2, A2, [A2[0] + nx * D, A2[1] + ny * D], [B2[0] + nx * D, B2[1] + ny * D]];
      nbs.push({ poly: ccw(poly), edge: ei, del, L, id: `${ty.pre}${String(4560 + k * 7 + seedN % 5).padStart(6, "0")}`, fixed: false, nx, ny, a, b });
    });
  }
  function topo() {
    const S = ccw(P0);
    return nbs.map((nb) => {
      const ov = fixed && nb.fixed ? [] : clipConvex(nb.poly, S), ovA = ov.length ? pabs(ov) : 0;
      const gapA = !(fixed && nb.fixed) && nb.del > 0 ? nb.del * nb.L : 0;
      return { ov, ovA, gapA, gap: gapA > 0 ? [nb.a, nb.b, [nb.b[0] + nb.nx * nb.del, nb.b[1] + nb.ny * nb.del], [nb.a[0] + nb.nx * nb.del, nb.a[1] + nb.ny * nb.del]] : null };
    });
  }
  function compute() {
    if (meas.some((m) => !m.n)) { X.note("Эхлээд бүх эргэлтийн цэгийг хэмжинэ үү", true); return null; }
    const Pm = meas.map((m) => [m.sx / m.n, m.sy / m.n]), A = pabs(Pm), per = pperim(Pm), k = Math.min(...meas.map((m) => m.n));
    const mp = +X.p.mp / Math.sqrt(k), { mA } = areaErr(Pm, mp), Areg = regArea(), dA = A - Areg, allow = 2 * mA, alt = 3.5 * mp * Math.sqrt(Areg);
    res = { Pm, A, per, mA, mp, Areg, dA, allow, alt, k, okA: Math.abs(dA) <= allow, okCls: mp <= ty.mreq, rel: mA / A * 100 };
    // хүснэгт
    X.clearRows();
    const n = Pm.length;
    for (let i = 0; i < n; i++) {
      const p = Pm[i], q = Pm[(i + 1) % n], o = Pm[(i - 1 + n) % n];
      const a1 = Math.atan2(o[1] - p[1], o[0] - p[0]), a2 = Math.atan2(q[1] - p[1], q[0] - p[0]); let ang = (a1 - a2) * R2D; while (ang < 0) ang += 360; while (ang >= 360) ang -= 360;
      const dms = `${Math.floor(ang)}°${String(Math.floor((ang % 1) * 60)).padStart(2, "0")}′`;
      X.row([String(i + 1), +(ORX + p[1]).toFixed(3), +(ORY + p[0]).toFixed(3), +Math.hypot(q[0] - p[0], q[1] - p[1]).toFixed(3), dms, +Math.hypot(q[0] - o[0], q[1] - o[1]).toFixed(3)]);
    }
    X.step(1); X.step(2); plotChart(); drawBoard(); drawOv();
    X.result(`Хэмжсэн талбай <b>${fA(A)}</b>, периметр ${nf(per, per > 1000 ? 0 : 2)} м; m<sub>p</sub> = ${nf(mp * 100, 1)} см${k > 1 ? ` (${k} удаагийн дундаж: m<sub>p</sub>/√${k})` : ""} → <b>m<sub>A</sub> = ±${fA(mA)}</b> (${nf(res.rel, res.rel < 0.1 ? 3 : 2)} %). ` +
      `Гэрчилгээний талбай ${fA(Areg)}: зөрүү <b>${nfs(dA, Math.abs(dA) < 100 ? 2 : 0)} м²</b>, зөвшөөрөгдөх 2·m<sub>A</sub> = ${nf(allow, allow < 100 ? 2 : 0)} м² (3.5·m<sub>t</sub>·√P = ${nf(alt, alt < 100 ? 2 : 0)} м²) → ${res.okA ? "<b>хүлцэлд багтсан ✓</b>" : "<b>хэтэрсэн ⚠ — бүртгэлийн мэдээллийг засах/хилийг дахин тогтоох</b>"}. ` +
      `Хилийн цэгийн нарийвчлал (${ty.cls}): ${res.okCls ? "✓ хангасан" : "✗ хангахгүй — аргыг солих"}.` + (X.p.method === "hgps" && ty.A < 5000 ? " Гар GPS-ээр 700 м²-ийн хашааны талбай ±10 %-ийн алдаатай — кадастрт огт хэрэглэх боломжгүй." : ""));
    return res;
  }
  const fA = (A) => A >= 1e5 ? `${nf(A / 1e4, A >= 1e6 ? 1 : 3)} га` : `${nf(A, A < 10 ? 2 : 1)} м²`;

  /* ---- зураглал ---- */
  const to3 = (p) => [(p[0] - cen[0]) * s, -(p[1] - cen[1]) * s];
  function drawGround() {
    const c = gc, W = gcv.width, H = gcv.height, big = !ty.fence;
    c.fillStyle = big ? (ty === TY.crop ? "#c9b27a" : "#a9b873") : "#cbb994"; c.fillRect(0, 0, W, H);
    const r = rng(5);
    for (let i = 0; i < 2600; i++) { c.fillStyle = big ? (r() < 0.5 ? "rgba(90,110,40,.18)" : "rgba(255,255,230,.12)") : (r() < 0.5 ? "rgba(90,70,40,.12)" : "rgba(255,255,255,.1)"); c.fillRect(r() * W, r() * H, 3 + r() * 7, 2 + r() * 4); }
    const px = (p) => { const [x, z] = to3(p); return [(x + GW / 2) / GW * W, (z + GD / 2) / GD * H]; };
    if (ty === TY.crop) { c.strokeStyle = "rgba(120,90,40,.35)"; c.lineWidth = 3; for (let k = -40; k < 80; k++) { const a = px([-600, k * 18 - 400]), b = px([1200, k * 18 - 330]); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } }
    if (ty.fence) { // гудамж
      const st = px([-200, cen[1] - Math.sqrt(ty.A) * 0.62]); c.fillStyle = "#9ca3af"; c.fillRect(0, st[1], W, 70); c.fillStyle = "#e5e7eb"; for (let x = 0; x < W; x += 60) c.fillRect(x, st[1] + 33, 30, 4);
      txt(c, "Гудамж (улаан шугам 12 м)", 30, st[1] + 18, { f: F(22, 800), c: "#1f2937" });
    }
    txt(c, ty.n, 24, 30, { f: F(26, 800), c: "#1f2937", halo: "#ffffff" });
    gtex.needsUpdate = true;
  }
  function build() {
    kill(scene); scene = new T.Group(); X.g.add(scene);
    P0 = shapeFor(X.p.type); cen = [0, 0];
    const ext = Math.max(...P0.map((p) => Math.hypot(p[0], p[1]))); s = 2.2 / ext;
    makeNbs();
    // хөршүүд (тунгалаг), байшин, гэр
    nbs.forEach((nb, k) => {
      const m = new T.Mesh(polyGeo(nb.poly, s, 0.02), nbM); m.position.y = Y0; scene.add(m); X.tag(m, `Хөрш нэгж талбар ${nb.id} (тусад нь хэмжсэн)`);
      if (ty.houses) { const c = pcent(nb.poly), [hx, hz] = to3(c); const o = k % 2 ? kit.ger(0.24) : kit.house(0.55, 0.45, 0.4, "#e7dcc8", "#7c2d12"); o.position.set(clamp(hx, -6, 6), Y0, clamp(hz, -3, 3)); scene.add(o); }
    });
    // эзэмшигчийн хашаа (хууль ёсны хил дагуу; давхцлын үед хөршийн хашаа 0.4 м түрсэн)
    const n = P0.length;
    if (ty.fence) {
      const fm = X.mat("#8b6b47", { r: 0.85 }), pm = X.mat("#5b4330", { r: 0.8 });
      for (let i = 0; i < n; i++) {
        const nb = nbs.find((q) => q.edge === i), d = nb && nb.del < 0 ? nb.del : 0;
        const a = P0[i], b = P0[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L;
        const A3 = to3([a[0] + nx * d, a[1] + ny * d]), B3 = to3([b[0] + nx * d, b[1] + ny * d]), len = Math.hypot(B3[0] - A3[0], B3[1] - A3[1]);
        const pnl = new T.Mesh(new T.BoxGeometry(len, 0.3, 0.03), fm); pnl.position.set((A3[0] + B3[0]) / 2, Y0 + 0.15, (A3[1] + B3[1]) / 2); pnl.rotation.y = -Math.atan2(B3[1] - A3[1], B3[0] - A3[0]); scene.add(pnl);
        X.tag(pnl, d ? "Хөршийн хашаа хууль ёсны хилээс 0.4 м түрж барьсан (эзэмшил ≠ хууль ёсны хил)" : "Хашаа (банзан)");
        for (let t = 0; t <= Math.ceil(len / 0.5); t++) { const u = t / Math.ceil(len / 0.5), pst = X.box(0.05, 0.36, 0.05, pm); pst.position.set(lerp(A3[0], B3[0], u), Y0, lerp(A3[1], B3[1], u)); scene.add(pst); }
      }
      const h = kit.house(0.8, 0.6, 0.5, "#f1e7d6", "#1d4ed8"); h.position.set(0.3, Y0, -0.4); scene.add(h);
      const gr = kit.ger(0.3); gr.position.set(-0.8, Y0, 0.6); scene.add(gr); X.tag(gr, "Эзэмшигчийн гэр");
    } else {
      for (let i = 0; i < 3; i++) { const t = kit.tree(0.35, "#3f6f2f"); t.position.set(-4.8 + i * 0.4, Y0, 2.4 - i * 0.2); scene.add(t); }
    }
    // эргэлтийн цэгийн тэмдэг (төмөр гадас / бетон багана)
    pegs.length = 0;
    P0.forEach((p, i) => {
      const [x, z] = to3(p), g = new T.Group(); g.position.set(x, Y0, z); scene.add(g);
      if (ty.fence) { g.add(X.cyl(0.03, 0.03, 0.18, "#475569", { m: 0.7, seg: 8 })); const cp = X.cyl(0.05, 0.05, 0.04, "#dc2626", { seg: 10 }); cp.position.y = 0.18; g.add(cp); }
      else { g.add(X.box(0.14, 0.3, 0.14, "#d6d3d1", { r: 0.9 })); const cp = X.box(0.15, 0.04, 0.15, "#dc2626"); cp.position.y = 0.3; g.add(cp); }
      X.tag(g, `Эргэлтийн цэг ${i + 1} (${ty.fence ? "төмөр гадас" : "бетон багана"})`, () => { cur = i - 1; stepTo(i); });
      const t = X.text(String(i + 1), { w: 0.22, size: 64, color: "#7f1d1d", bg: "#fef2f2" }); t.position.set(0, 0.5, 0); g.add(t); pegs.push(g);
    });
    drawGround(); buildSlivers(); shadow(scene);
    const isRTK = X.p.method === "rtk", isTS = X.p.method === "ts", isH = X.p.method === "hgps";
    base.visible = isRTK; tst.visible = isTS; ant.visible = isRTK; prism.visible = isTS; pole.visible = isRTK || isTS; hgps.visible = isH; ctl.visible = isRTK;
  }
  function buildSlivers() {
    kill(slivers); slivers = new T.Group(); X.g.add(slivers);
    const tp = topo();
    tp.forEach((t, k) => {
      if (t.ovA > 1e-6) { const m = new T.Mesh(polyGeo(t.ov, s, 0.05), ovM); m.position.y = Y0 + 0.01; slivers.add(m); X.tag(m, `Давхцал ${nbs[k].id}: ${nf(t.ovA, 2)} м²`); }
      if (t.gapA > 1e-6) { const m = new T.Mesh(polyGeo(ccw(t.gap), s, 0.05), gapM); m.position.y = Y0 + 0.01; slivers.add(m); X.tag(m, `Завсар ${nbs[k].id}: ${nf(t.gapA, 2)} м²`); }
    });
    // ил харагдуулахын тулд нимгэн зурвасыг өргөсгөнө (масштаб дээр 0.4 м ≈ 0.03 дм)
    slivers.children.forEach((m) => { m.scale.set(1, 1, 1); });
    slivers.visible = overlaid;
  }
  let overlaid = false, walk = null;
  function stepTo(i) {
    if (walk) return;
    const n = P0.length; i = ((i % n) + n) % n;
    const [x, z] = to3(P0[i]), sx0 = sv.g.position.x, sz0 = sv.g.position.z;
    walk = { i, t: 0, from: [sx0, sz0], to: [x - 0.22 * sv.k, z - 0.18 * sv.k] };
  }
  function record(i) {
    const mp = +X.p.mp, sg = mp / Math.SQRT2, p = P0[i], m = meas[i];
    const dx = sg * gss(rM), dy = sg * gss(rM);
    m.sx += p[0] + dx; m.sy += p[1] + dy; m.n++; m.last = [p[0] + dx, p[1] + dy];
    cur = i; X.step(0);
    const done = meas.filter((q) => q.n >= round).length;
    X.note(`Цэг ${i + 1}: X = ${nf(ORX + p[1] + dy, 3)}, Y = ${nf(ORY + p[0] + dx, 3)} (${m.n}-р хэмжилт)`);
    if (done === meas.length) { round++; X.note("Бүх цэг хэмжигдлээ — «Тооцоолох» эсвэл дахин тойрч дундажлах"); }
    updLine(); plotChart();
  }
  function updLine() {
    const pts = meas.filter((m) => m.n).map((m, i) => { const q = [m.sx / m.n, m.sy / m.n], [x, z] = to3(q); return [x, 0, z]; });
    if (meas.every((m) => m.n) && pts.length) pts.push(pts[0]);
    line.set(pts);
  }
  function plotChart() {
    const sizes = ["urban", "dacha", "crop", "past"], mps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
    sizes.forEach((k, si) => { const Pk = shapeFor(k), A = TY[k].A; X.plotSet(si, mps.map((mp) => [+Math.log10(mp).toFixed(3), +(areaErr(Pk, mp).mA / A * 100).toPrecision(4)])); });
    const mp = res ? res.mp : +X.p.mp, rel = areaErr(P0, mp).mA / ty.A * 100;
    X.plotSet(4, [[+Math.log10(mp).toFixed(3), +rel.toPrecision(4)]]);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fffdf5"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#1f2937"; c.lineWidth = 3; c.strokeRect(10, 10, W - 20, H - 20);
      txt(c, "КАДАСТРЫН ЗУРАГ · " + ty.n, 26, 34, { f: F(24, 800) });
      const Pm = res ? res.Pm : P0, bb = bbox(P0.concat(...nbs.map((n) => n.poly))), mx = 40, my = 60, w = W * 0.52, h = H - 90;
      const k = Math.min(w / (bb[2] - bb[0]), h / (bb[3] - bb[1])) * 0.9, ox = mx + w / 2 - (bb[0] + bb[2]) / 2 * k, oy = my + h / 2 + (bb[1] + bb[3]) / 2 * k;
      const pp = (p) => [ox + p[0] * k, oy - p[1] * k];
      c.save(); c.beginPath(); c.rect(mx, my, w, h); c.clip();
      nbs.forEach((nb) => { c.fillStyle = "rgba(96,165,250,.15)"; c.strokeStyle = "#3b82f6"; c.lineWidth = 2; c.beginPath(); nb.poly.forEach((p, i) => (i ? c.lineTo(...pp(p)) : c.moveTo(...pp(p)))); c.closePath(); c.fill(); c.stroke(); const ce = pcent(clipConvex(nb.poly, ccw(rect(bb[0], bb[1], bb[2], bb[3]))).length ? clipConvex(nb.poly, ccw(rect(bb[0], bb[1], bb[2], bb[3]))) : nb.poly); txt(c, nb.id, ...pp(ce), { f: F(16, 700), c: "#1e40af", a: "center" }); });
      if (overlaid) topo().forEach((t) => { if (t.ovA > 0) { c.fillStyle = "rgba(220,38,38,.8)"; c.beginPath(); t.ov.forEach((p, i) => (i ? c.lineTo(...pp(p)) : c.moveTo(...pp(p)))); c.closePath(); c.fill(); } if (t.gap) { c.fillStyle = "rgba(250,204,21,.95)"; c.beginPath(); t.gap.forEach((p, i) => (i ? c.lineTo(...pp(p)) : c.moveTo(...pp(p)))); c.closePath(); c.fill(); } });
      c.fillStyle = "rgba(254,243,199,.85)"; c.strokeStyle = "#b91c1c"; c.lineWidth = 3.5; c.beginPath(); Pm.forEach((p, i) => (i ? c.lineTo(...pp(p)) : c.moveTo(...pp(p)))); c.closePath(); c.fill(); c.stroke();
      Pm.forEach((p, i) => { const q = pp(p); c.fillStyle = "#b91c1c"; c.beginPath(); c.arc(q[0], q[1], 6, 0, TAU); c.fill(); txt(c, String(i + 1), q[0] + 9, q[1] - 10, { f: F(17, 800), c: "#7f1d1d", halo: "#fffdf5" }); });
      const ce = pp(pcent(Pm)); txt(c, regd ? `${ty.pre}${String(4567 + seedN % 9).padStart(6, "0")}` : "№ ?", ce[0], ce[1] - 12, { f: F(20, 900), c: "#111827", a: "center" }); txt(c, fA(res ? res.A : ty.A), ce[0], ce[1] + 14, { f: F(17, 700), c: "#374151", a: "center" });
      c.restore();
      const x0 = W * 0.56 + 10;
      const rows = [["Үзүүлэлт", "Утга"], ["Талбай (хэмжсэн)", res ? fA(res.A) : "—"], ["m_A (талбайн алдаа)", res ? "±" + fA(res.mA) : "—"], ["Гэрчилгээний талбай", fA(regArea())], ["Зөрүү / зөвш. 2·m_A", res ? `${nfs(res.dA, 1)} / ${nf(res.allow, 1)}` : "—"], ["Хилийн нарийвчлал", res ? (res.okCls ? "✓ " : "✗ ") + nf(res.mp * 100, 1) + " см" : "—"],
        ...nbs.map((nb, i) => { const t = topo()[i]; return [`Хөрш ${nb.id}`, t.ovA > 0 ? `давхцал ${nf(t.ovA, 2)} м²` : t.gapA > 0 ? `завсар ${nf(t.gapA, 2)} м²` : "✓ топологи зөв"]; }),
        ["Эрхийн төрөл", regd ? ty.right : "—"], ["Зориулалт", regd ? ty.use : "—"]];
      table(c, x0, 60, [W - x0 - 30 - 230, 230], rows, { fs: 16, rh: 31, hl: (i, j) => j === 1 && /✗|давхцал|завсар/.test(String(rows[i][1])) ? "#b91c1c" : null });
    });
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const tp = topo(), vals = tp.map((t, i) => [nbs[i].id.slice(-4), t.ovA, t.gapA]);
    txt(c, "Хөрш бүрийн давхцал / завсар, м²", 10, 14, { f: F(12, 800), c: "#e2e8f0" });
    const mx = Math.max(0.5, ...vals.map((v) => Math.max(v[1], v[2])));
    vals.forEach(([n, a, g], i) => { const x = 22 + i * 72, y0 = H - 34, h = H - 74; c.fillStyle = "#334155"; c.fillRect(x, y0 - h, 50, h); c.fillStyle = "#dc2626"; c.fillRect(x, y0 - a / mx * h, 24, a / mx * h); c.fillStyle = "#facc15"; c.fillRect(x + 26, y0 - g / mx * h, 24, g / mx * h); txt(c, "…" + n, x + 25, y0 + 12, { f: F(11, 700), c: "#cbd5e1", a: "center" }); txt(c, a > 0 ? nf(a, 2) : g > 0 ? nf(g, 2) : "0", x + 25, y0 - h - 8, { f: F(11, 800), c: "#f8fafc", a: "center" }); });
    txt(c, `■ давхцал   ■ завсар   хүлцэл: ${nf(+X.p.snap, 2)} м`, 10, H - 10, { f: F(11, 700), c: "#94a3b8" });
    c.fillStyle = "#dc2626"; c.fillRect(10, H - 15, 9, 9); c.fillStyle = "#facc15"; c.fillRect(78, H - 15, 9, 9);
  }
  function resetMeas() { meas = P0.map(() => ({ sx: 0, sy: 0, n: 0 })); cur = -1; round = 1; res = null; regd = false; fixed = false; overlaid = false; updLine(); }

  const I = {
    title: "Газрын кадастр: нэгж талбарын хилийн хэмжилт, талбай ба түүний нарийвчлал, давхцал/завсрын шалгалт, кадастрын зураг",
    goal: "Нэгж талбарын эргэлтийн цэгүүдийг RTK/тахеометрээр хэмжиж <b>координат, талбай, талбайн дундаж квадрат алдаа</b>-г тооцоолох; бүртгэлтэй (гэрчилгээний) талбайтай зөрүүг зөвшөөрөгдөх хэмжээтэй харьцуулах; зэргэлдээ талбаруудтай <b>давхцал, завсар</b> (топологи)-ыг илрүүлж засах; нэгж талбарын дугаар, эрхийн төрөл, зориулалттай кадастрын зураг, хувийн хэрэг бүрдүүлэх.",
    kit: ["RTK GNSS / электрон тахеометр, вех", "Хилийн тэмдэг (шон, төмөр гадас)", "Рулетка", "Кадастрын мэдээллийн сан (программ)", "Өмнөх кадастрын зураг, гэрчилгээ"],
    theory: "<p><b>Координатаар талбай:</b> <b>2A = Σ x<sub>i</sub>·(y<sub>i+1</sub> − y<sub>i−1</sub>)</b>. Эргэлтийн цэг бүрийн байрлалын дундаж квадрат алдаа m<sub>p</sub> бол талбайн алдаа <b>m<sub>A</sub> = (m<sub>p</sub>/(2√2))·√(ΣD<sub>i</sub>²)</b>, D<sub>i</sub> — (i−1) ба (i+1) цэгийн хоорондох зай (диагональ). a талтай квадратад m<sub>A</sub> ≈ m<sub>p</sub>·a, харьцангуй алдаа m<sub>A</sub>/A ≈ m<sub>p</sub>/a — жижиг талбар их мэдрэмтгий.</p>" +
      "<p><b>Бүртгэлийн талбайтай зөрүү:</b> зөвшөөрөгдөх ΔP<sub>зөвш</sub> = 2·m<sub>A</sub> (өөр дүрэм: ΔP = 3.5·m<sub>t</sub>·√P). Нэг цэгийг k удаа хэмжиж дундажлахад m<sub>p</sub>/√k болно.</p>" +
      "<p><b>Хилийн цэгийн нарийвчлал</b> (газрын ангиллаар, ердийн): хот суурин 0.05–0.10 м, тосгон/сум 0.2 м, ХАА-н тариалан 0.5–1 м, бэлчээр 2.5–5 м; хотод масштаб 1:500–1:1000. Газрын үнэ өндөр байх тусам нарийвчлалын шаардлага өндөр.</p>" +
      "<p><b>Топологи:</b> давхцал — огтлолцлын талбай &gt; 0; завсар — хөршүүдийн хоорондох нарийн зурвас; барьцаалах хүлцэл (snap tolerance) доторх цэгүүдийг нийтлэг оройд нийлүүлнэ (shared-vertex rule). Нэгж талбарын дугаар, эрхийн төрөл: <b>өмчлөх, эзэмших, ашиглах</b>; сервитут, барилгын шугамаас ухрах зай.</p>",
    safety: "Хил тогтооход хөрш эзэмшигчдийг байлцуулах; хашаа, барилгын ойр цахилгааны шугамаас болгоомжлох; хувийн мэдээллийн нууцлал.",
    steps: ["Нэгж талбарын эргэлтийн цэг бүрт вехийг тавьж координатыг хэмжинэ", "Талбай, периметр, талбайн алдааг тооцоолно", "Гэрчилгээний талбайтай харьцуулж зөвшөөрөгдөх зөрүүг шалгана", "Зэргэлдээ талбаруудтай давхцуулж давхцал, завсрыг илрүүлнэ", "Хилийг тохиролцож цэгүүдийг нийлүүлж засна", "Атрибутыг бөглөж кадастрын зураг гаргана"],
    params: [
      { k: "type", n: "Талбайн төрөл", opts: Object.entries(TY).map(([k, v]) => [k, v.n]), v: "urban" },
      { k: "method", n: "Хэмжих арга", opts: Object.entries(ME).map(([k, v]) => [k, v.n]), v: "rtk" },
      { k: "mp", n: "Цэгийн нарийвчлал m_p", u: "м", min: 0.01, max: 5, step: 0.01, v: 0.02 },
      { k: "reg", n: "Бүртгэлийн талбайн алдаа", opts: [["none", "Алдаагүй"], ["m4", "−4 %"], ["p8", "+8 %"]], v: "none" },
      { k: "conf", n: "Хөрштэй зөрчил", opts: [["none", "Зөрчилгүй"], ["ov", "Давхцал 0.4 м"], ["gap", "Завсар 0.3 м"]], v: "ov" },
      { k: "snap", n: "Барьцаалах хүлцэл", u: "м", min: 0, max: 0.5, step: 0.01, v: 0.05 },
    ],
    actions: [{ k: "meas", n: "Дараагийн цэгийг хэмжих", pri: true, icon: "play" }, { k: "comp", n: "Тооцоолох" }, { k: "ovl", n: "Хөршүүдтэй давхцуулах" }, { k: "snap", n: "Барьцаалах / засах" }, { k: "reg", n: "Бүртгэх (атрибут)" }],
    chart: { x: "lg m_p  (m_p, м)", y: "m_A / A, %", type: "both", logy: true, series: [{ n: "700 м²", c: "#2563eb" }, { n: "1 000 м²", c: "#0891b2" }, { n: "50 га", c: "#16a34a" }, { n: "1 200 га", c: "#a16207" }, { n: "Хэмжсэн", c: "#e11d48" }] },
    cols: ["Цэг", "X", "Y", "Тал, м", "Дотоод өнцөг", "D_i, м"],
    view: { pos: [0.5, 7.4, 9.8], target: [0.3, 0.9, -0.6] },
    reset() { seedN = (seedN % 97) + 1; rM = rng(seedN * 1013); X.clearRows(); X.result(null); X.step(0); build(); resetMeas(); sv.g.position.set(-1.5, Y0, 3); walk = null; plotChart(); drawBoard(); drawOv(); },
    onParam(k, v) {
      if (k === "method") { X.setParam("mp", ME[v].mp); }
      if (k === "snap") { drawOv(); return; }
      if (k === "conf" || k === "reg") { makeNbs(); fixed = false; buildSlivers(); if (res) compute(); drawBoard(); drawOv(); if (k === "conf") { const keep = res; build(); res = keep; updLine(); } return; }
      if (k === "mp") { resetMeas(); plotChart(); drawBoard(); return; }
      if (k === "type") { X.clearRows(); X.result(null); }
      build(); resetMeas(); plotChart(); drawBoard(); drawOv();
    },
    onAction(k) {
      if (k === "meas") stepTo(cur + 1);
      else if (k === "comp") compute();
      else if (k === "ovl") {
        overlaid = true; buildSlivers(); X.step(3); drawBoard(); drawOv();
        const tp = topo(); X.note(tp.some((t) => t.ovA > 0) ? `Давхцал илэрлээ: ${nf(sum(tp.map((t) => t.ovA)), 2)} м² (улаан)` : tp.some((t) => t.gapA > 0) ? `Завсар илэрлээ: ${nf(sum(tp.map((t) => t.gapA)), 2)} м² (шар)` : "Давхцал, завсаргүй ✓");
      }
      else if (k === "snap") {
        if (!overlaid) { X.note("Эхлээд хөршүүдтэй давхцуулна уу", true); return; }
        const tol = +X.p.snap; let n = 0, bad = 0;
        nbs.forEach((nb) => { const off = Math.abs(nb.del) + 0.02; if (off <= tol || nb.del === 0) { nb.fixed = true; n++; } else bad++; });
        fixed = true; buildSlivers(); drawBoard(); drawOv(); X.step(4);
        if (bad) X.note(`Хүлцэл ${nf(tol, 2)} м < зөрүү 0.3–0.4 м: ${bad} хөршийн хил барьцаалагдсангүй — хилийг газар дээр нь тохиролцож шийднэ`, true);
        else X.note(`Бүх нийтлэг орой нэгтгэгдлээ (хүлцэл ${nf(tol, 2)} м)${tol > ty.mreq ? " ⚠ хүлцэл хилийн нарийвчлалын шаардлагаас их — жинхэнэ ялгаатай цэгүүдийг нийлүүлэх эрсдэлтэй" : ""}`);
      }
      else if (k === "reg") {
        if (!res) { X.note("Эхлээд талбайг тооцоолно уу", true); return; }
        const tp = topo(); if (tp.some((t) => t.ovA > 0.001 || t.gapA > 0.001)) { X.note("Топологийн алдаа засагдаагүй байна — бүртгэх боломжгүй", true); return; }
        regd = true; X.step(5); drawBoard(); X.note(`Нэгж талбар ${ty.pre}${String(4567 + seedN % 9).padStart(6, "0")} бүртгэгдлээ: ${ty.right}, ${ty.use}`);
      }
    },
    tick(dt, t) {
      if (walk) {
        walk.t += dt; const u = clamp(walk.t / 1.3, 0, 1), e = ease(u);
        sv.g.position.x = lerp(walk.from[0], walk.to[0], e); sv.g.position.z = lerp(walk.from[1], walk.to[1], e);
        sv.g.rotation.y = Math.atan2(walk.to[0] - walk.from[0], walk.to[1] - walk.from[1]);
        const sw = u < 1 ? Math.sin(walk.t * 11) * 0.5 : 0; sv.legL.rotation.x = sw; sv.legR.rotation.x = -sw; sv.armL.rotation.x = -sw * 0.6;
        pole.rotation.z = u < 1 ? 0.18 : 0;
        if (walk.t > 1.9) { const i = walk.i; walk = null; record(i); }
      }
      if (tst.visible) { const pp = pole.getWorldPosition(_p3); beam.set([[tst.position.x, 1.3 + Y0, tst.position.z], [pp.x, pp.y + 1.45, pp.z]]); tst.rotation.y = Math.atan2(pp.x - tst.position.x, pp.z - tst.position.z) - Math.PI / 2; } else beam.set([]);
      const m = meas.filter((q) => q.n).length;
      lbl.pos[0] = sv.g.position.x; lbl.pos[1] = 1.55; lbl.pos[2] = sv.g.position.z;
      setL(lbl, walk ? "→ цэг " + (walk.i + 1) : `${m}/${meas.length} цэг · m_p ${nf(+X.p.mp * 100, 1)} см`);
    },
    read() {
      const r = res, tp = topo();
      return [["Хэмжсэн цэг", `${meas.filter((q) => q.n).length}/${meas.length}`], ["Талбай", r ? fA(r.A) : "—"], ["Периметр", r ? nf(r.per, r.per > 1000 ? 0 : 2) : "—", r ? "м" : ""], ["m_A", r ? "±" + fA(r.mA) : "—"],
        ["Зөрүү / зөвш.", r ? `${nfs(r.dA, 1)} / ±${nf(r.allow, 1)}` : "—", r ? "м²" : ""], ["Давхцал / завсар", `${nf(sum(tp.map((t) => t.ovA)), 2)} / ${nf(sum(tp.map((t) => t.gapA)), 2)}`, "м²"],
        ["Нарийвчлалын анги", r ? (r.okCls ? "✓ " : "✗ ") + ty.cls.split(" (")[0] : "—"], ["Нэгж талбарын №", regd ? `${ty.pre}${String(4567 + seedN % 9).padStart(6, "0")}` : "—"]];
    },
    busy: () => !!walk,
    snap: () => ({ meas, round, overlaid, fixed, regd, nbf: nbs.map((n) => n.fixed) }),
    load(s) {
      if (!s || !Array.isArray(s.meas) || s.meas.length !== P0.length) return;
      meas = s.meas.map((m) => ({ sx: +m.sx || 0, sy: +m.sy || 0, n: +m.n || 0 })); round = +s.round || 1; overlaid = !!s.overlaid; fixed = !!s.fixed; regd = !!s.regd;
      (s.nbf || []).forEach((f, i) => { if (nbs[i]) nbs[i].fixed = !!f; });
      updLine(); buildSlivers(); if (meas.every((m) => m.n)) compute(); drawBoard(); drawOv();
    },
    dispose() { kit.dispose(); },
  };
  return I;
};

/* ======================= land.suit — олон шалгуурт үнэлгээ (AHP), тохиромжтой байдлын зураг, бэлчээрийн даац ======================= */
LM.suit = (X) => {
  const N = 60, RI = { 3: 0.58, 4: 0.90, 5: 1.12, 6: 1.24, 7: 1.32 };
  const SOUM = {
    sel: { n: "Ойт хээр (Сэлэнгэ)", area: 3600, z: [700, 1450], pr: [320, 430], hum: [2.2, 6.5], Y: [700, 1300], river: true, wells: 10, ndvi: [0.35, 0.78] },
    tuv: { n: "Хээр (Төв)", area: 4500, z: [1300, 2050], pr: [215, 305], hum: [1.0, 3.6], Y: [300, 800], river: true, wells: 16, ndvi: [0.18, 0.55] },
    gobi: { n: "Говь (Өмнөговь)", area: 7200, z: [1000, 1750], pr: [85, 150], hum: [0.3, 1.2], Y: [100, 250], river: false, wells: 22, ndvi: [0.05, 0.25] },
  };
  // шалгуурын сан: f — растер, a, b — бүдэг гишүүнчлэлийн цэг (a → 0, b → 1; зардал бол эсрэг), u — нэгж
  const CR_ = {
    slope: { n: "Налуу", u: "°" }, soil: { n: "Хөрсний ялзмаг", u: "%" }, prec: { n: "Хур тунадас", u: "мм" }, ndvi: { n: "NDVI (ургамал)", u: "" },
    dwat: { n: "Ус хүртэлх зай", u: "км" }, droad: { n: "Зам хүртэлх зай", u: "км" }, dcen: { n: "Сумын төв хүртэл", u: "км" }, relief: { n: "Гадаргын хэлбэржилт", u: "м" },
  };
  const USE = {
    crop: { n: "Усалгаагүй тариалан", c: [["soil", 1, 4], ["slope", 6, 1], ["prec", 230, 380], ["droad", 25, 2], ["dwat", 15, 1]] },
    past: { n: "Бэлчээр", c: [["ndvi", 0.08, 0.5], ["dwat", 8, 0.5], ["slope", 25, 4], ["prec", 100, 350], ["dcen", 3, 25]] },
    settle: { n: "Суурьшлын бүс", c: [["slope", 10, 1], ["droad", 10, 0.5], ["dwat", 5, 0.3], ["dcen", 30, 1], ["soil", 5, 1]] },
    tour: { n: "Аялал жуулчлал", c: [["relief", 10, 70], ["dwat", 6, 0.3], ["droad", 20, 1], ["ndvi", 0.1, 0.55], ["dcen", 60, 5]] },
  };
  const PK = ["a01", "a02", "a03", "a04", "a12", "a13", "a14", "a23", "a24", "a34"], PIJ = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]];
  const DEF = [1, 2, 4, 4, 1, 3, 3, 2, 2, 0];
  const sv = (v) => (+v >= 0 ? +v + 1 : 1 / (1 - +v)), sfmt = (v) => (v >= 0 ? String(v + 1) : "1/" + (1 - v));
  const CLS = [["S1", "#166534", "Маш тохиромжтой (S1 ≥ 0.8)"], ["S2", "#65a30d", "Тохиромжтой (S2 0.6–0.8)"], ["S3", "#facc15", "Хязгаарлагдмал (S3 0.4–0.6)"], ["N", "#dc2626", "Тохиромжгүй (N < 0.4)"], ["Хязг.", "#6b7280", "Хязгаарлалт (0)"]];
  let L = null, W = null, Sraw = null, Scls = null, cons = null, stage = 0, cc = null, sens = null, anim = 0, soumK = "";
  const TS = 6.2, TH = 0.55; // хавтангийн өргөн (дм), өндрийн өсгөлт

  /* ---- 3D ---- */
  X.add(X.rbox(TS + 1.2, 0.5, TS + 1.0, 0.08, "#4b3a2c", { r: 0.7 }), 0, 0, 0.1);
  const tile = heightTile(X, TS, TS, N, N, 480, 480); tile.mesh.position.set(0, 0.5, 0.1); X.g.add(tile.mesh);
  X.tag(tile.mesh, "Сумын нутаг дэвсгэрийн загвар (DEM 60×60 нүд) — сонгосон давхарга эсвэл тохиромжтой байдлын зураг");
  const stackG = new T.Group(); stackG.position.set(0, 0.5, 0.1); X.g.add(stackG);
  const layers = [0, 1, 2, 3, 4].map((i) => { const [cv, c] = canvas(120, 120), tex = ctex(cv); tex.magFilter = T.NearestFilter; const m = new T.Mesh(new T.PlaneGeometry(TS * 0.92, TS * 0.92), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.82, side: T.DoubleSide, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 5 + i; stackG.add(m); const fr = new T.Mesh(new T.PlaneGeometry(TS * 0.94, TS * 0.94), basic(X, { c: "#0f172a", op: 0.35, side: true })); fr.position.z = -0.006; m.add(fr); return { m, cv, c, tex, lbl: X.label("", [0, 0, 0]) }; });
  const dots = new T.InstancedMesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 8), X.mat("#f8fafc", { r: 0.6 }), 260); dots.instanceMatrix.setUsage(T.DynamicDrawUsage); X.g.add(dots); X.tag(dots, "Гэр, хотхон (цагаан) ба мал сүрэг");
  const herd = new T.InstancedMesh(new T.SphereGeometry(0.025, 6, 4), X.mat("#7c4a1e", { r: 0.8 }), 400); X.g.add(herd);
  const cen = new T.Group(); X.g.add(cen); X.tag(cen, "Сумын төв");
  for (let i = 0; i < 9; i++) { const b = X.box(0.08 + (i % 3) * 0.03, 0.08 + (i % 2) * 0.06, 0.08, i % 2 ? "#e5e7eb" : "#fca5a5"); b.position.set((i % 3) * 0.13 - 0.13, 0, Math.floor(i / 3) * 0.13 - 0.13); cen.add(b); }
  const ov = X.overlay({ title: "Хос харьцуулалтын матриц (Саати 1–9)", w: 290, h: 252 });
  const bd = board(X, 3.6, 2.4, { px: 900, y: 1.2 }); X.add(bd.g, 5.6, 0, -1.6, -0.5); X.tag(bd.g, "Самбар: жин, CR, бэлчээрийн ачаалал багаар");
  const lblS = X.label("", [0, 3.9, 0.1], { cls: "big" });

  /* ---- синтетик сум ---- */
  function gen() {
    const so = SOUM[X.p.soum], sd = strSeed(X.p.soum), r = rng(sd), cell = Math.sqrt(so.area) / N; // км
    const elev = new Float32Array(N * N), slope = new Float32Array(N * N), soil = new Float32Array(N * N), prec = new Float32Array(N * N), ndvi = new Float32Array(N * N);
    const dwat = new Float32Array(N * N), droad = new Float32Array(N * N), dcen = new Float32Array(N * N), relief = new Float32Array(N * N), water = new Uint8Array(N * N), prot = new Uint8Array(N * N), bag = new Uint8Array(N * N);
    const riv = []; if (so.river) { let x = 0, y = 12 + r() * 10; for (let k = 0; k <= 30; k++) { riv.push([x, y]); x += N / 30; y += (r() - 0.45) * 5 + 0.6; y = clamp(y, 6, N - 6); } }
    const valley = (i, j) => riv.length ? Math.min(1, dpoly(i, j, riv) / 18) : 0.6;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, h = fbm(i / 14, j / 14, sd % 1000, 5), v = valley(i, j);
      elev[k] = lerp(so.z[0], so.z[1], clamp(0.15 + 0.85 * (0.55 * h + 0.45 * v * h * 1.6), 0, 1));
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(N - 1, j + 1);
      const gx = (elev[j * N + i1] - elev[j * N + i0]) / ((i1 - i0) * cell * 1000), gy = (elev[j1 * N + i] - elev[j0 * N + i]) / ((j1 - j0) * cell * 1000);
      slope[k] = Math.atan(Math.hypot(gx, gy) * 6) * R2D; // ≈30 м DEM-ийн бичил хэлбэржилтийг ×6 өсгөлтөөр орлуулна
      let mn = Infinity, mx = -Infinity; for (let b = j0; b <= j1; b++) for (let a = i0; a <= i1; a++) { mn = Math.min(mn, elev[b * N + a]); mx = Math.max(mx, elev[b * N + a]); } relief[k] = mx - mn;
      const north = clamp(-gy * 40, -1, 1), et = (elev[k] - so.z[0]) / (so.z[1] - so.z[0]);
      prec[k] = lerp(so.pr[0], so.pr[1], clamp(0.35 * (i / N) + 0.45 * et + 0.2 * fbm(i / 20, j / 20, 91), 0, 1));
      soil[k] = lerp(so.hum[0], so.hum[1], clamp(0.5 * (1 - valley(i, j)) * (riv.length ? 1 : 0.5) + 0.25 * fbm(i / 9, j / 9, 33) + 0.2 * north + 0.15, 0, 1));
      ndvi[k] = lerp(so.ndvi[0], so.ndvi[1], clamp(0.45 * (prec[k] - so.pr[0]) / (so.pr[1] - so.pr[0]) + 0.35 * (soil[k] - so.hum[0]) / (so.hum[1] - so.hum[0]) + 0.2 * fbm(i / 7, j / 7, 57), 0, 1));
      if (riv.length && dpoly(i, j, riv) < 0.75) water[k] = 1;
    }
    const wells = []; for (let q = 0; q < so.wells; q++) wells.push([3 + r() * (N - 6), 3 + r() * (N - 6)]);
    const C = [N * (0.38 + r() * 0.2), riv.length ? clamp(riv[Math.floor(riv.length * 0.45)][1] + 4, 8, N - 8) : N * 0.5];
    const roads = [[C, [0, C[1] + (r() - 0.5) * 20]], [C, [N, C[1] + (r() - 0.5) * 24]], [C, [C[0] + (r() - 0.5) * 20, N]], [C, [C[0] + (r() - 0.5) * 16, 0]]];
    const PA = { x: N * (0.7 + r() * 0.15), y: N * (0.2 + r() * 0.6), a: 7 + r() * 4, b: 5 + r() * 3 };
    const bagS = [0, 1, 2, 3, 4].map((q) => [N * (0.15 + 0.7 * ((q * 0.618 + 0.11) % 1)), N * (0.1 + 0.8 * ((q * 0.381 + 0.27) % 1))]);
    const rivD = []; for (let k = 0; k < riv.length - 1; k++) for (let t = 0; t < 4; t++) rivD.push([lerp(riv[k][0], riv[k + 1][0], t / 4), lerp(riv[k][1], riv[k + 1][1], t / 4)]);
    const wp = wells.concat(rivD);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i; let m = Infinity; for (const p of wp) m = Math.min(m, (p[0] - i) ** 2 + (p[1] - j) ** 2); dwat[k] = Math.sqrt(m) * cell;
      let mr = Infinity; for (const [a, b] of roads) mr = Math.min(mr, dseg(i, j, a[0], a[1], b[0], b[1])); droad[k] = mr * cell;
      dcen[k] = Math.hypot(i - C[0], j - C[1]) * cell;
      prot[k] = ((i - PA.x) / PA.a) ** 2 + ((j - PA.y) / PA.b) ** 2 < 1 ? 1 : 0;
      let bb = 0, bd2 = Infinity; bagS.forEach((s, q) => { const d = (s[0] - i) ** 2 + (s[1] - j) ** 2; if (d < bd2) { bd2 = d; bb = q; } }); bag[k] = bb;
    }
    L = { so, cell, elev, slope, soil, prec, ndvi, dwat, droad, dcen, relief, water, prot, bag, riv, wells, C, roads, PA, bagS };
    soumK = X.p.soum;
    const zAt = (i, j) => elev[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)];
    tile.setH((u, v) => { const x = u * (N - 1), y = v * (N - 1), i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j; const z = lerp(lerp(zAt(i, j), zAt(i + 1, j), fx), lerp(zAt(i, j + 1), zAt(i + 1, j + 1), fx), fy); return (z - so.z[0]) / (so.z[1] - so.z[0]) * TH; });
  }
  const crit = () => USE[X.p.use].c;
  function stdz(key, a, b) {
    const f = L[key], out = new Float32Array(N * N), fuzzy = X.p.std === "fuzzy";
    let mn = Infinity, mx = -Infinity; for (let k = 0; k < N * N; k++) { mn = Math.min(mn, f[k]); mx = Math.max(mx, f[k]); }
    const ben = b > a;
    for (let k = 0; k < N * N; k++) {
      let t;
      if (fuzzy) { t = clamp((f[k] - a) / (b - a), 0, 1); t = t * t * (3 - 2 * t); }
      else { t = (f[k] - mn) / ((mx - mn) || 1); if (!ben) t = 1 - t; }
      out[k] = t;
    }
    return out;
  }
  function ahp() {
    const n = 5, A = [...Array(n)].map(() => Array(n).fill(1));
    PK.forEach((k, q) => { const [i, j] = PIJ[q]; A[i][j] = sv(X.p[k]); A[j][i] = 1 / A[i][j]; });
    const g = A.map((r) => Math.pow(r.reduce((a, b) => a * b, 1), 1 / n)), sg = sum(g), w = g.map((v) => v / sg);
    const Aw = A.map((r) => r.reduce((a, v, j) => a + v * w[j], 0)), lmax = sum(Aw.map((v, i) => v / w[i])) / n, CI = (lmax - n) / (n - 1), CR = CI / RI[n];
    let worst = null, wv = 0; PIJ.forEach(([i, j], q) => { const d = Math.abs(Math.log(A[i][j] * w[j] / w[i])); if (d > wv) { wv = d; worst = { q, i, j, ideal: w[i] / w[j] }; } });
    W = { A, w, lmax, CI, CR, worst };
    return W;
  }
  function constraint(k) {
    if (L.water[k]) return 0;
    const u = X.p.use;
    if (L.prot[k] && u !== "tour") return 0;
    if (u === "crop" && (L.slope[k] > 8 || L.prec[k] < 250)) return 0;
    if (u === "settle" && L.slope[k] > 15) return 0;
    if (u === "past" && L.dcen[k] < 2) return 0;
    return 1;
  }
  function overlay(useCons) {
    const C = crit(), Z = C.map(([key, a, b]) => stdz(key, a, b)), w = W.w;
    Sraw = new Float32Array(N * N); cons = new Uint8Array(N * N);
    for (let k = 0; k < N * N; k++) { let s = 0; for (let i = 0; i < 5; i++) s += w[i] * Z[i][k]; Sraw[k] = s; cons[k] = useCons ? constraint(k) : 1; }
    return Z;
  }
  function classify() {
    Scls = new Uint8Array(N * N); const ar = [0, 0, 0, 0, 0], ca = L.cell * L.cell;
    for (let k = 0; k < N * N; k++) { const s = Sraw[k]; const c = !cons[k] ? 4 : s >= 0.8 ? 0 : s >= 0.6 ? 1 : s >= 0.4 ? 2 : 3; Scls[k] = c; ar[c] += ca; }
    return ar;
  }
  function carrying() {
    const so = L.so, yr = X.p.year, ku = yr === "dzud" ? 0.3 : 0.5, fY = yr === "drought" ? 0.5 : 1, I = 1.4, D = +X.p.days, ca = L.cell * L.cell * 100; // га
    const nmin = so.ndvi[0], nmax = so.ndvi[1];
    const ccPix = new Float32Array(N * N), wgt = new Float32Array(N * N), bagCC = [0, 0, 0, 0, 0], bagW = [0, 0, 0, 0, 0], bagA = [0, 0, 0, 0, 0];
    let tot = 0;
    for (let k = 0; k < N * N; k++) {
      if (L.water[k] || L.prot[k] || L.dcen[k] < 1.5) continue;
      const Y = lerp(so.Y[0], so.Y[1], clamp((L.ndvi[k] - nmin) / (nmax - nmin), 0, 1)) * fY;
      const c = Y * ku / (I * D); ccPix[k] = c; tot += c * ca; bagCC[L.bag[k]] += c * ca; bagA[L.bag[k]] += ca;
      wgt[k] = Math.exp(-L.dwat[k] / 3); bagW[L.bag[k]] += wgt[k];
    }
    const stock = +X.p.stock * 1000, sw = sum(bagW);
    const bagStock = bagW.map((v) => stock * v / sw);
    let risk = 0;
    for (let k = 0; k < N * N; k++) { if (!ccPix[k]) continue; const b = L.bag[k], press = bagStock[b] * wgt[k] / bagW[b] / ca; if (press > ccPix[k]) risk += ca / 100; }
    cc = { tot, stock, ratio: stock / tot, bagCC, bagStock, bagR: bagStock.map((s, i) => s / (bagCC[i] || 1)), risk, Ymean: 0, ku, fY };
    return cc;
  }
  function sensitivity() {
    const C = crit(), Z = C.map(([key, a, b]) => stdz(key, a, b)), base = W.w, out = [];
    const good = (w) => { let n = 0; for (let k = 0; k < N * N; k++) { if (!cons[k]) continue; let s = 0; for (let i = 0; i < 5; i++) s += w[i] * Z[i][k]; if (s >= 0.6) n++; } return n * L.cell * L.cell; };
    const g0 = good(base);
    for (let i = 0; i < 5; i++) { const r = [1.2, 0.8].map((f) => { const w = base.slice(); w[i] *= f; const s = sum(w); return good(w.map((v) => v / s)); }); out.push({ i, up: (r[0] - g0) / (g0 || 1) * 100, dn: (r[1] - g0) / (g0 || 1) * 100 }); }
    sens = { g0, out }; return sens;
  }

  /* ---- зураглал ---- */
  const hill = (k) => { const i = k % N, j = (k / N) | 0, a = L.elev[j * N + Math.min(N - 1, i + 1)] - L.elev[j * N + Math.max(0, i - 1)], b = L.elev[Math.min(N - 1, j + 1) * N + i] - L.elev[Math.max(0, j - 1) * N + i]; return clamp(0.75 + (-a + b) * 0.004, 0.45, 1.15); };
  function paintTile() {
    const c = tile.ctx, cw = 480 / N, mode = stage >= 2 && Scls ? "suit" : "land";
    for (let k = 0; k < N * N; k++) {
      const i = k % N, j = (k / N) | 0, h = hill(k);
      let rgb;
      if (mode === "suit") rgb = hex2rgb(CLS[Scls[k]][1]);
      else if (L.water[k]) rgb = [56, 120, 200];
      else { const nd = (L.ndvi[k] - L.so.ndvi[0]) / (L.so.ndvi[1] - L.so.ndvi[0]); rgb = ramp([[0, "#cdb88a"], [0.5, "#a7b56a"], [1, "#4f7f35"]], nd); }
      c.fillStyle = `rgb(${rgb[0] * h | 0},${rgb[1] * h | 0},${rgb[2] * h | 0})`; c.fillRect(i * cw, j * cw, cw + 0.5, cw + 0.5);
    }
    c.lineCap = "round";
    c.strokeStyle = "#475569"; c.lineWidth = 3; for (const [a, b] of L.roads) { c.beginPath(); c.moveTo(a[0] * cw, a[1] * cw); c.lineTo(b[0] * cw, b[1] * cw); c.stroke(); }
    if (L.riv.length) { c.strokeStyle = "#1d4ed8"; c.lineWidth = 5; c.beginPath(); L.riv.forEach((p, i) => (i ? c.lineTo(p[0] * cw, p[1] * cw) : c.moveTo(p[0] * cw, p[1] * cw))); c.stroke(); }
    c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.ellipse(L.PA.x * cw, L.PA.y * cw, L.PA.a * cw, L.PA.b * cw, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#1d4ed8"; for (const w of L.wells) { c.beginPath(); c.arc(w[0] * cw, w[1] * cw, 4, 0, TAU); c.fill(); }
    if (stage >= 4) { c.strokeStyle = "rgba(15,23,42,.6)"; c.lineWidth = 1.5; for (let k = 0; k < N * N; k++) { const i = k % N, j = (k / N) | 0; if (i < N - 1 && L.bag[k] !== L.bag[k + 1]) { c.beginPath(); c.moveTo((i + 1) * cw, j * cw); c.lineTo((i + 1) * cw, (j + 1) * cw); c.stroke(); } if (j < N - 1 && L.bag[k] !== L.bag[k + N]) { c.beginPath(); c.moveTo(i * cw, (j + 1) * cw); c.lineTo((i + 1) * cw, (j + 1) * cw); c.stroke(); } } L.bagS.forEach((s, q) => txt(c, `${q + 1}-р баг`, s[0] * cw, s[1] * cw, { f: F(15, 800), a: "center", c: "#0f172a", halo: "#ffffff" })); }
    tile.refresh();
  }
  function paintLayers(Z) {
    const C = crit();
    layers.forEach((Ly, i) => {
      const z = Z[i], c = Ly.c, s = 120 / N; for (let k = 0; k < N * N; k++) { const rgb = ramp(RAMP_SUIT, z[k]); c.fillStyle = `rgb(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0})`; c.fillRect((k % N) * s, ((k / N) | 0) * s, s + 0.3, s + 0.3); }
      Ly.tex.needsUpdate = true; Ly.lbl.set(`${CR_[C[i][0]].n} · w = ${W ? W.w[i].toFixed(3) : "?"}`);
    });
  }
  function placeDots() {
    const m4 = _m4, hs = TS / N; let n = 0, h = 0;
    const r = rng(strSeed(soumK) + 5);
    const hAt = (i, j) => 0.5 + (L.elev[clamp(j | 0, 0, N - 1) * N + clamp(i | 0, 0, N - 1)] - L.so.z[0]) / (L.so.z[1] - L.so.z[0]) * TH;
    const put = (im, idx, i, j, sx = 1) => { _p3.set(-TS / 2 + i * hs, hAt(i, j), 0.1 - TS / 2 + j * hs); _q.identity(); _s3.set(sx, sx, sx); m4.compose(_p3, _q, _s3); im.setMatrixAt(idx, m4); };
    for (const w of L.wells) { for (let g = 0; g < 4 && n < 200; g++) put(dots, n++, w[0] + (r() - 0.5) * 3, w[1] + (r() - 0.5) * 3); for (let s = 0; s < 14 && h < 400; s++) put(herd, h++, w[0] + gss(r) * 3.2, w[1] + gss(r) * 3.2); }
    for (let g = 0; g < 25 && n < 260; g++) put(dots, n++, L.C[0] + gss(r) * 1.6, L.C[1] + gss(r) * 1.6, 0.8);
    dots.count = n; herd.count = h; dots.instanceMatrix.needsUpdate = true; herd.instanceMatrix.needsUpdate = true;
    cen.position.set(-TS / 2 + L.C[0] * hs, hAt(L.C[0], L.C[1]), 0.1 - TS / 2 + L.C[1] * hs);
  }
  function drawOv() {
    const c = ov.ctx, Wd = ov.W, H = ov.H, C = crit(); c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wd, H);
    const cs = 40, x0 = 62, y0 = 30;
    C.forEach(([k], i) => { txt(c, CR_[k].n.slice(0, 7), x0 - 4, y0 + i * cs * 0.78 + 14, { f: F(10.5, 700), c: "#cbd5e1", a: "right" }); txt(c, "C" + (i + 1), x0 + i * cs + cs / 2, y0 - 10, { f: F(11, 800), c: "#93c5fd", a: "center" }); });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const v = W.A[i][j], wrst = W.worst && ((W.worst.i === i && W.worst.j === j) || (W.worst.i === j && W.worst.j === i)) && W.CR > 0.1;
      c.fillStyle = i === j ? "#1e293b" : wrst ? "#7f1d1d" : v > 1 ? "#14532d" : v < 1 ? "#3f1d1d" : "#1e293b"; c.fillRect(x0 + j * cs + 1, y0 + i * cs * 0.78 + 1, cs - 2, cs * 0.78 - 2);
      txt(c, v >= 1 ? nf(v, v % 1 ? 1 : 0) : "1/" + nf(1 / v, (1 / v) % 1 ? 1 : 0), x0 + j * cs + cs / 2, y0 + i * cs * 0.78 + cs * 0.39, { f: FM(12, 700), c: "#f8fafc", a: "center" });
    }
    const yb = y0 + 5 * cs * 0.78 + 14;
    txt(c, "w = " + W.w.map((v) => v.toFixed(2)).join(" "), 10, yb, { f: FM(11.5, 700), c: "#7dffb2" });
    txt(c, `λmax = ${W.lmax.toFixed(3)}  CI = ${W.CI.toFixed(3)}  CR = ${W.CR.toFixed(3)}`, 10, yb + 18, { f: FM(11.5, 700), c: W.CR < 0.1 ? "#7dffb2" : "#fca5a5" });
    txt(c, W.CR < 0.1 ? "CR < 0.10 — нийцтэй ✓" : `⚠ Хамгийн зөрөх: C${W.worst.i + 1}:C${W.worst.j + 1} → ≈ ${sfmtV(W.worst.ideal)}`, 10, yb + 36, { f: F(11.5, 800), c: W.CR < 0.1 ? "#86efac" : "#fca5a5" });
  }
  const sfmtV = (v) => v >= 1 ? nf(v, 1) : "1/" + nf(1 / v, 1);
  function drawBoard() {
    bd.scr.set((c, Wd, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, Wd, H); const C = crit();
      txt(c, "AHP жин ба нийцэл", 18, 26, { f: F(24, 800) });
      const bw = (Wd * 0.48 - 40) / 5;
      W.w.forEach((w, i) => { const h = w * (H * 0.55) / Math.max(...W.w); c.fillStyle = "#2563eb"; c.fillRect(30 + i * bw, H * 0.68 - h, bw * 0.7, h); txt(c, w.toFixed(2), 30 + i * bw + bw * 0.35, H * 0.68 - h - 12, { f: F(17, 800), a: "center" }); txt(c, "C" + (i + 1), 30 + i * bw + bw * 0.35, H * 0.68 + 14, { f: F(16, 700), a: "center" }); txt(c, CR_[C[i][0]].n.slice(0, 9), 30 + i * bw + bw * 0.35, H * 0.68 + 36, { f: F(12, 600), a: "center", c: "#475569" }); });
      txt(c, `CR = ${W.CR.toFixed(3)} ${W.CR < 0.1 ? "✓" : "✗ > 0.10"}`, 30, H - 24, { f: F(22, 800), c: W.CR < 0.1 ? "#15803d" : "#b91c1c" });
      const x0 = Wd * 0.52;
      txt(c, "Бэлчээрийн ачаалал (баг)", x0, 26, { f: F(24, 800) });
      if (cc) {
        const mx = Math.max(1.5, ...cc.bagR), bw2 = (Wd - x0 - 30) / 5, base = H * 0.72, hh = H * 0.55;
        c.strokeStyle = "#dc2626"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(x0, base - hh / mx); c.lineTo(Wd - 20, base - hh / mx); c.stroke(); c.setLineDash([]); txt(c, "даац = 1", Wd - 24, base - hh / mx - 12, { f: F(14, 800), c: "#dc2626", a: "right" });
        cc.bagR.forEach((v, i) => { const h = v / mx * hh; c.fillStyle = v > 1 ? "#dc2626" : "#16a34a"; c.fillRect(x0 + i * bw2 + 6, base - h, bw2 * 0.7, h); txt(c, nf(v, 2), x0 + i * bw2 + 6 + bw2 * 0.35, base - h - 12, { f: F(16, 800), a: "center" }); txt(c, `${i + 1}-р`, x0 + i * bw2 + 6 + bw2 * 0.35, base + 16, { f: F(15, 700), a: "center" }); });
        txt(c, `Нийт: ${nf(cc.ratio, 2)} (${ni(cc.stock)} / ${ni(cc.tot)} х.т.)`, x0, H - 24, { f: F(18, 800), c: cc.ratio > 1 ? "#b91c1c" : "#15803d" });
      } else txt(c, "«Бэлчээрийн даац» товчийг дарна", x0, H / 2, { f: F(18, 600), c: "#64748b" });
    });
  }
  function chart() {
    const v = X.p.chartv;
    if (v === "w") { X.chartCfg({ x: "Шалгуур", y: "Жин w", lines: [] }); X.bars(W.w.map((w, i) => [`C${i + 1} ${CR_[crit()[i][0]].n.slice(0, 6)}`, +w.toFixed(3), "#2563eb"]).concat([["CR", +W.CR.toFixed(3), W.CR < 0.1 ? "#16a34a" : "#dc2626"]])); }
    else if (v === "bag") { X.chartCfg({ x: "Баг", y: "Ачааллын харьцаа (бодит/даац)", lines: [{ y: 1, n: "даац", c: "#dc2626" }] }); X.bars(cc ? cc.bagR.map((r, i) => [`${i + 1}-р баг`, +r.toFixed(2), r > 1 ? "#dc2626" : "#16a34a"]) : []); }
    else { X.chartCfg({ x: "Тохиромжтой байдлын ангилал", y: "Талбай, км²", lines: [] }); const ar = Scls ? classify() : null; X.bars(ar ? CLS.map(([n, col], i) => [n, +ar[i].toFixed(0), col]) : []); }
  }
  function relabel() {
    const C = crit();
    PK.forEach((k, q) => { const [i, j] = PIJ[q], el = document.querySelector(`[data-p="${k}"]`), sp = el?.closest(".lab-pr")?.querySelector("span"); if (sp && sp.firstChild) sp.firstChild.nodeValue = `${CR_[C[i][0]].n} : ${CR_[C[j][0]].n} `; });
  }
  function stdRows() {
    X.clearRows(); const ar = classify(), tot = sum(ar), C = crit();
    for (let i = 0; i < 5; i++) X.row([`C${i + 1} ${CR_[C[i][0]].n}`, +W.w[i].toFixed(3), CLS[i][0], +ar[i].toFixed(1), +(ar[i] / tot * 100).toFixed(1)]);
  }
  function full(silent) {
    ahp(); const Z = overlay(stage >= 3); paintLayers(Z); if (stage >= 2) classify(); paintTile(); drawOv(); drawBoard(); chart();
    if (!silent && stage >= 2) stdRows();
  }

  const I = {
    title: "Газар ашиглалтын төлөвлөлт: олон шалгуурт үнэлгээ (AHP), тохиромжтой байдлын зураг, бэлчээрийн даац",
    goal: "Сумын нутаг дэвсгэрийн давхаргуудыг (налуу, хөрсний үржил шим, усны эх үүсвэр, зам, хур тунадас, ургамлан нөмрөг, хамгаалалттай газар) стандартчилж, <b>AHP-ийн хос харьцуулалтаар жин</b> тогтоон (нийцлийн харьцаа CR &lt; 0.1) <b>тохиромжтой байдлын зураг</b> (S1–N) гаргах; тариалан, бэлчээр, суурьшил, хамгаалалтын бүсийг хуваарилж, <b>бэлчээрийн даац</b>-ыг малын тоотой харьцуулан талхлагдлыг үнэлэх.",
    kit: ["GIS программ", "Растер давхаргууд (DEM 30 м, хөрсний зураг, NDVI/ургац, усны цэг, зам, тусгай хамгаалалттай газар)", "AHP-ийн матрицын хүснэгт", "Малын тооллогын мэдээ"],
    theory: "<p><b>Стандартчлал</b> (0–1): шугаман x′ = (x − x<sub>min</sub>)/(x<sub>max</sub> − x<sub>min</sub>) (зардлын шалгуурт 1 − x′) эсвэл бүдэг гишүүнчлэл (a → 0, b → 1, S-муруй). Ашгийн (benefit) ба зардлын (cost) шалгуурыг ялгана.</p>" +
      "<p><b>AHP (Саати):</b> хос харьцуулалтын матриц A (1–9 ба урвуу), жин <b>w</b> = мөрийн геометр дунджийг нормчилсон; <b>λ<sub>max</sub> = mean((A·w)<sub>i</sub>/w<sub>i</sub>)</b>; <b>CI = (λ<sub>max</sub> − n)/(n − 1)</b>; <b>CR = CI/RI</b> (RI: n = 3 0.58, 4 0.90, 5 1.12, 6 1.24, 7 1.32); CR &lt; 0.10 бол хүлээн авна.</p>" +
      "<p><b>Жигнэсэн шугаман нийлбэр (WLC):</b> <b>S = Σw<sub>i</sub>·x<sub>i</sub> × Π(хязгаарлалт 0/1)</b>. FAO ангилал: S1 ≥ 0.8, S2 0.6–0.8, S3 0.4–0.6, N &lt; 0.4. Тариалангийн хязгаарлалт: налуу &lt; 5–8°, хур тунадас &gt; 250–300 мм. Мэдрэмжийн шинжилгээ: жинг ±20 % өөрчилнө.</p>" +
      "<p><b>Бэлчээрийн даац:</b> <b>CC (хонин толгой/га) = (Y·k<sub>ашиг</sub>)/(I·D)</b>; Y — ургац, кг/га (хээр 300–800, говь 100–250), k<sub>ашиг</sub> = 0.5, I = 1.4 кг/хоног/хонин толгой, D — бэлчээрлэх хоног. Хонин толгойд шилжүүлэх: адуу 7, үхэр 6, тэмээ 5, хонь 1, ямаа 0.9. Ачааллын харьцаа = бодит/CC (&gt; 1 — талхлагдал). Ган жилд Y хоёр дахин буурна.</p>",
    safety: "Тооцооллын ажил; газар ашиглалтын шийдвэрт нутгийн иргэдийн оролцоо, тусгай хамгаалалттай газрын хууль эрх зүйн хязгаарлалтыг баримтлах.",
    steps: ["Зорилтот ашиглалтыг (тариалан/бэлчээр/суурьшил) сонгоно", "Шалгуур давхаргуудыг стандартчилна", "Хос харьцуулалтын матрицыг бөглөж жин, CR-ийг тооцоолно", "Жигнэсэн давхцуулалтаар тохиромжтой байдлын зураг гаргаж ангилна", "Хязгаарлалтын давхаргыг хасаж талбайг тооцоолно", "Бэлчээрийн даацыг малын тоотой харьцуулж ачааллыг үнэлнэ"],
    params: [
      { k: "use", n: "Зорилтот ашиглалт", opts: Object.entries(USE).map(([k, v]) => [k, v.n]), v: "crop" },
      { k: "soum", n: "Сум", opts: Object.entries(SOUM).map(([k, v]) => [k, v.n]), v: "tuv" },
      { k: "std", n: "Стандартчлал", opts: [["lin", "Шугаман (min–max)"], ["fuzzy", "Бүдэг (fuzzy)"]], v: "fuzzy" },
      ...PK.map((k, q) => ({ k, n: `C${PIJ[q][0] + 1} : C${PIJ[q][1] + 1}`, min: -8, max: 8, step: 1, v: DEF[q], fmt: sfmt })),
      { k: "stock", n: "Малын тоо", u: "мян. х.т.", min: 20, max: 400, step: 5, v: 150 },
      { k: "days", n: "Бэлчээрлэх хоног", u: "хоног", min: 120, max: 365, step: 5, v: 240 },
      { k: "year", n: "Ургацын жил", opts: [["avg", "Дундаж"], ["drought", "Ган"], ["dzud", "Зуд"]], v: "avg" },
      { k: "chartv", n: "График", opts: [["cls", "Ангиллын талбай"], ["w", "Жин ба CR"], ["bag", "Ачаалал багаар"]], v: "cls" },
    ],
    actions: [{ k: "w", n: "Жин тооцоолох", pri: true, icon: "play" }, { k: "ov", n: "Давхцуулах (WLC)" }, { k: "cls", n: "Ангилах" }, { k: "cons", n: "Хязгаарлалт хэрэглэх" }, { k: "cc", n: "Бэлчээрийн даац" }, { k: "sens", n: "Мэдрэмж ±20 %" }],
    chart: { x: "Тохиромжтой байдлын ангилал", y: "Талбай, км²" },
    cols: ["Шалгуур", "Жин", "Ангилал", "Талбай, км²", "Хувь, %"],
    view: { pos: [-0.9, 8.2, 9.6], target: [0.3, 1.7, -0.2] },
    reset() { stage = 0; cc = null; sens = null; Scls = null; anim = 0; X.clearRows(); X.result(null); X.step(0); gen(); placeDots(); ahp(); full(true); relabel(); setTimeout(relabel, 50); X.step(1); },
    onParam(k) {
      if (k === "soum") { gen(); placeDots(); cc = null; }
      if (k === "use") relabel();
      if (k === "chartv") { chart(); return; }
      if (k === "stock" || k === "days" || k === "year") { if (cc) { carrying(); drawBoard(); chart(); } return; }
      full(); if (PK.includes(k)) X.step(2);
    },
    onAction(k) {
      if (k === "w") { ahp(); drawOv(); drawBoard(); X.step(2); X.note(W.CR < 0.1 ? `w = [${W.w.map((v) => v.toFixed(3)).join(", ")}], CR = ${W.CR.toFixed(3)} ✓` : `CR = ${W.CR.toFixed(3)} > 0.10 — дүгнэлтүүд зөрчилдөж байна: C${W.worst.i + 1}:C${W.worst.j + 1}-ийг ≈ ${sfmtV(W.worst.ideal)} болгож засна`, W.CR >= 0.1); if (X.p.chartv === "w") chart(); }
      else if (k === "ov") { if (W.CR >= 0.1) { X.note(`CR = ${W.CR.toFixed(3)} ≥ 0.10 — нийцгүй жинтэй давхцуулалтыг хориглоно. C${W.worst.i + 1}:C${W.worst.j + 1}-ийг шалгана уу`, true); return; } stage = Math.max(stage, 1); anim = 0.001; X.step(3); full(true); }
      else if (k === "cls") { if (stage < 1) { X.note("Эхлээд давхцуулна уу", true); return; } stage = Math.max(stage, 2); full(); X.step(3); const ar = classify(); X.note(`S1 ${nf(ar[0], 0)} · S2 ${nf(ar[1], 0)} · S3 ${nf(ar[2], 0)} · N ${nf(ar[3], 0)} км²`); }
      else if (k === "cons") {
        if (stage < 2) { X.note("Эхлээд ангилна уу", true); return; } stage = Math.max(stage, 3); full(); X.step(4);
        const ar = classify(), tot = sum(ar), u = USE[X.p.use].n;
        X.result(`<b>${u}</b> (${L.so.n}): S1 <b>${nf(ar[0], 0)}</b>, S2 <b>${nf(ar[1], 0)}</b>, S3 ${nf(ar[2], 0)}, N ${nf(ar[3], 0)} км²; хязгаарлалтаар хасагдсан ${nf(ar[4], 0)} км² (${nf(ar[4] / tot * 100, 1)} %: тусгай хамгаалалттай газар, усан сан${X.p.use === "crop" ? ", налуу > 8°, хур тунадас < 250 мм" : ""}). Жин: ${W.w.map((v, i) => `${CR_[crit()[i][0]].n} ${v.toFixed(2)}`).join(", ")}; CR = ${W.CR.toFixed(3)}.` + (X.p.soum === "gobi" && X.p.use === "crop" ? " Говийн суманд хур тунадас 250 мм-ээс бага тул усалгаагүй тариалан бүхэлдээ <b>N</b> — хязгаарлалт жинг давамгайлна." : ""));
      }
      else if (k === "cc") {
        stage = Math.max(stage, 4); const r = carrying(); paintTile(); drawBoard(); X.step(5); if (X.p.chartv !== "bag") X.setParam("chartv", "bag"); chart();
        const yrN = X.p.year === "drought" ? "ган жил (Y × 0.5)" : X.p.year === "zud" || X.p.year === "dzud" ? "зудтай жил (k = 0.3)" : "дундаж жил";
        X.result(`Бэлчээрийн нийт даац <b>${ni(r.tot)}</b> хонин толгой (${yrN}, D = ${X.p.days} хоног, I = 1.4 кг/хоног), бодит мал ${ni(r.stock)} → ачааллын харьцаа <b>${nf(r.ratio, 2)}</b> ${r.ratio > 1 ? "— <b>даацаас хэтэрсэн</b>, талхлагдлын эрсдэлтэй" : "— даацад багтсан"}. Усны эх үүсвэрийн ойр мал төвлөрснөөс талхлагдлын эрсдэлтэй талбай <b>${ni(r.risk)} км²</b>. Багаар: ${r.bagR.map((v, i) => `${i + 1}-р ${nf(v, 2)}`).join(", ")}. Ган жилд ижил сүрэг хоёр дахин их ачаалал болно.`);
      }
      else if (k === "sens") {
        if (stage < 2) { X.note("Эхлээд ангилна уу", true); return; } const s = sensitivity(), C = crit();
        X.clearRows(); s.out.forEach((o) => X.row([`C${o.i + 1} ${CR_[C[o.i][0]].n} ±20 %`, +W.w[o.i].toFixed(3), "S1+S2", +(s.g0 * (1 + o.up / 100)).toFixed(0), +o.up.toFixed(1)]));
        const mx = s.out.slice().sort((a, b) => Math.abs(b.up) + Math.abs(b.dn) - Math.abs(a.up) - Math.abs(a.dn))[0];
        X.result(`Мэдрэмж: S1+S2 талбай ${nf(s.g0, 0)} км². Хамгийн мэдрэмтгий шалгуур — <b>${CR_[C[mx.i][0]].n}</b> (+20 % → ${nfs(mx.up, 1)} %, −20 % → ${nfs(mx.dn, 1)} %). Зураг жингээс хамаарч өөрчлөгддөг — AHP үнэлэмжийн шийдвэрийг ил тод болгож нийцлийг шалгадаг.`);
      }
    },
    tick(dt, t) {
      // давхаргын стек: эхэндээ дээр задарсан, давхцуулахад доош бууж нийлнэ
      if (anim > 0 && anim < 1) anim = Math.min(1, anim + dt / 1.6);
      const e = ease(anim), on = stage < 1 || anim < 1;
      layers.forEach((Ly, i) => { const y0 = 1.7 + i * 0.45, y = lerp(y0, 0.6, e); Ly.m.position.y = y; Ly.m.visible = on; Ly.m.material.opacity = 0.82 * (1 - e * 0.9); Ly.lbl.pos[0] = TS / 2 + 0.1; Ly.lbl.pos[1] = 0.5 + y + 0.05; Ly.lbl.pos[2] = 0.1 + TS / 2 - 0.2; Ly.lbl.show(on && e < 0.5); });
      if (anim >= 1 && stage === 1) { stage = 1; anim = 1; }
      setL(lblS, W ? `CR = ${W.CR.toFixed(3)} ${W.CR < 0.1 ? "✓" : "✗"}` : "");
    },
    read() {
      const ar = Scls ? classify() : null;
      return [["Жин w", W ? W.w.map((v) => v.toFixed(2)).join(" · ") : "—"], ["λmax", W ? W.lmax.toFixed(3) : "—"], ["CI", W ? W.CI.toFixed(3) : "—"], ["CR", W ? W.CR.toFixed(3) + (W.CR < 0.1 ? " ✓" : " ✗") : "—"],
        ["S1 / S2", ar ? `${nf(ar[0], 0)} / ${nf(ar[1], 0)}` : "—", ar ? "км²" : ""], ["S3 / N", ar ? `${nf(ar[2], 0)} / ${nf(ar[3], 0)}` : "—", ar ? "км²" : ""], ["Хязгаарлалт", ar ? nf(ar[4], 0) : "—", ar ? "км²" : ""],
        ["Даац CC", cc ? ni(cc.tot) : "—", cc ? "х.т." : ""], ["Бодит мал", ni(+X.p.stock * 1000), "х.т."], ["Ачааллын харьцаа", cc ? nf(cc.ratio, 2) : "—"], ["Талхлагдлын эрсдэл", cc ? ni(cc.risk) : "—", cc ? "км²" : ""]];
    },
    busy: () => anim > 0 && anim < 1,
    snap: () => ({ stage }),
    load(s) { if (!s) return; stage = clamp(+s.stage || 0, 0, 4); anim = stage >= 1 ? 1 : 0; if (stage >= 4) carrying(); full(); },
  };
  return I;
};

/* ======================= land.gis — вектор GIS: асуулга, буфер, огтлолцол, нэгтгэл, проекц ======================= */
LM.gis = (X) => {
  const LAT = 47.9, LON = 106.9, CM = 105, K0 = 0.9996, cosF = Math.cos(LAT * D2R);
  const UCOL = { "бэлчээр": "#bcd27a", "тариалан": "#f2c94c", "хадлан": "#8fcf8a", "суурьшил": "#f28b82", "ой": "#2f7d4a", "уурхай": "#a8a29e" };
  const TASK = {
    riv: { n: "Голын хамгаалалтын бүс", d: 200, need: "buf:riv", q: null, txt: "Голын энгийн хамгаалалтын бүсэд (≥ 200 м) орсон нэгж талбаруудын талбайг ангиллаар гарга." },
    lic: { n: "Уурхайн лиценз ба бэлчээрийн давхцал", d: 0, need: "lic", q: ["use", "=", "бэлчээр"], txt: "Ашигт малтмалын лицензийн талбайтай давхцсан бэлчээрийн талбайг (га) ол." },
    well: { n: "Худгийн хүртээмж (5 км)", d: 5000, need: "buf:well", q: null, txt: "Худгаас 5 км дотор байгаа өвөлжөөний тоо, хувийг орон зайн холболтоор ол." },
    road: { n: "Замаас 1 км доторх тариалан", d: 1000, need: "buf:road", q: ["use", "=", "тариалан"], txt: "Замаас 1 км дотор орших тариалангийн талбайг (га) тооцоол." },
  };
  const QV = ["бэлчээр", "тариалан", "хадлан", "суурьшил", "ой", "уурхай", "эзэмших", "ашиглах", "өмчлөх", "нийтийн", "%ла%", "1", "2", "3", "50", "200", "500", "1000"];
  const MW = 12.6, MD = 6.3;
  let D = null, sc = 1, sel = null, buf = null, inter = null, diss = null, stats = null, chain = [], grow = 0, glow = 0, score = null;

  /* ---- синтетик сум (м; x — зүүн, y — хойд) ---- */
  function gen() {
    const r = rng(4242), BW = 36000, BH = 28000;
    const S = ccw([[1500, 0], [22000, -900], [35500, 3200], [36800, 15500], [33000, 27200], [14000, 28600], [1800, 25000], [-600, 11000]]);
    const riv = []; for (let k = 0; k <= 24; k++) { const x = -1000 + k * 1600; riv.push([x, 9000 + 2600 * Math.sin(k * 0.45) + (r() - 0.5) * 900 + k * 120]); }
    const C = [15500, 12600];
    const roads = [[C, [-500, 15500]], [C, [37000, 9000]], [C, [21000, 29000]], [C, [9000, -1000]]].map(([a, b]) => { const L = [a]; for (let t = 1; t < 6; t++) L.push([lerp(a[0], b[0], t / 6) + (r() - 0.5) * 900, lerp(a[1], b[1], t / 6) + (r() - 0.5) * 900]); L.push(b); return L; });
    const NX = 12, NY = 10, cw = BW / NX, ch = BH / NY, V = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) V.push([i * cw + (i > 0 && i < NX ? (r() - 0.5) * cw * 0.42 : 0) - 300, j * ch + (j > 0 && j < NY ? (r() - 0.5) * ch * 0.42 : 0) - 600]);
    const parcels = [];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const q = [V[j * (NX + 1) + i], V[j * (NX + 1) + i + 1], V[(j + 1) * (NX + 1) + i + 1], V[(j + 1) * (NX + 1) + i]];
      const P = clipConvex(ccw(q), S); if (P.length < 3 || pabs(P) < 2e5) continue;
      parcels.push({ P, i, j });
    }
    const lic = [ccw([[24500, 6200], [30500, 5600], [31800, 10800], [25600, 11800]]), ccw([[5200, 17800], [9800, 17200], [10400, 21200], [6000, 21900]])];
    let id = 0;
    for (const p of parcels) {
      const c = pcent(p.P), dr = dpoly(c[0], c[1], riv), dc = Math.hypot(c[0] - C[0], c[1] - C[1]), drd = Math.min(...roads.map((L) => dpoly(c[0], c[1], L)));
      let use = "бэлчээр";
      if (dc < 3400) use = "суурьшил";
      else if (dr < 2600) use = drd < 3000 && r() < 0.6 ? "тариалан" : "хадлан";
      else if (c[1] > 22500 && fbm(c[0] / 6000, c[1] / 6000, 3) > 0.45) use = "ой";
      else if (drd < 1800 && r() < 0.45) use = "тариалан";
      if (lic.some((L) => pip(c[0], c[1], L)) && r() < 0.55) use = "уурхай";
      const right = use === "суурьшил" ? "өмчлөх" : use === "тариалан" || use === "хадлан" ? "эзэмших" : use === "уурхай" ? "ашиглах" : r() < 0.25 ? "эзэмших" : "нийтийн";
      Object.assign(p, { id: ++id, c, use, right, bag: 1 + clamp(Math.floor(c[0] / (BW / 5)), 0, 4), A: pabs(p.P) });
    }
    const wells = [], camps = [];
    for (let k = 0; k < 15; k++) { let x, y; do { x = 2000 + r() * 33000; y = 1500 + r() * 25000; } while (!pip(x, y, S)); wells.push([x, y]); }
    for (let k = 0; k < 30; k++) { let x, y; do { x = 1500 + r() * 34000; y = 1500 + r() * 26000; } while (!pip(x, y, S) || dpoly(x, y, riv) < 800); camps.push([x, y]); }
    D = { S, riv, roads, parcels, lic, wells, camps, C, Asoum: pabs(S) };
  }

  /* ---- 3D: газрын зургийн ширээ, давхаргын стек, ажлын станц ---- */
  const mt = mapTable(X, MW, MD, { y: 0.62, px: 1800 }); X.add(mt.g, -0.6, 0, 0.3);
  X.tag(mt.plane, "Сумын газрын нэгдмэл сангийн вектор давхаргууд (UTM 48N, 1:100 000)");
  const [ocv, oc] = canvas(1800, Math.round(1800 * MD / MW)), otex = ctex(ocv);
  const ovPl = new T.Mesh(new T.PlaneGeometry(MW, MD), new T.MeshBasicMaterial({ map: otex, transparent: true, depthWrite: false, toneMapped: false })); ovPl.rotation.x = -Math.PI / 2; ovPl.position.y = mt.y + 0.14; ovPl.renderOrder = 6; mt.g.add(ovPl);
  let pG = null;
  const umat = {}, gmat = {};
  Object.entries(UCOL).forEach(([k, c]) => { umat[k] = own(X, c, { r: 0.75 }); gmat[k] = own(X, mix(c, "#fde047", 0.35), { r: 0.5, e: "#f59e0b", ei: 0.55 }); });
  const rivM = own(X, "#2563eb", { r: 0.2, m: 0.1 });
  const lstack = new T.Group(); X.add(lstack, 6.55, 0, 2.1); X.tag(lstack, "Давхаргын стек (TOC): харагдах давхаргыг параметрээр асаана/унтраана");
  const LAY = [["lp", "Нэгж талбар", "#bcd27a"], ["lr", "Гол", "#2563eb"], ["lroad", "Зам", "#475569"], ["lw", "Худаг, өвөлжөө", "#0ea5e9"], ["llic", "Лиценз", "#a855f7"]];
  const lplates = LAY.map(([k, n, c], i) => { const m = X.rbox(1.1, 0.08, 0.8, 0.03, own(X, c, { r: 0.5 })); m.position.y = 0.1 + i * 0.2; lstack.add(m); const t = X.text(n, { w: 0.9, size: 46, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, 0.17 + i * 0.2, 0.42); lstack.add(t); return m; });
  const mon = X.monitor({ w: 3.0, h: 1.85 }); X.add(mon.g, 6.2, 0, -1.7, -0.55); X.tag(mon.g, "GIS ажлын станц: атрибутын хүснэгт, SQL цонх");
  const ov = X.overlay({ title: "Асуулга ба үйлдлийн гинж", w: 300, h: 214 });
  const lbl = X.label("", [0, 2.0, 0], { cls: "big" });

  const sx = (x) => (x - 18000) * sc, sz = (y) => -(y - 14000) * sc;
  const pxX = (x) => (sx(x) + MW / 2) / MW * ocv.width, pxY = (y) => (sz(y) + MD / 2) / MD * ocv.height;
  function build() {
    sc = Math.min((MW - 0.6) / 38500, (MD - 0.4) / 30500);
    kill(pG); pG = new T.Group(); pG.position.y = mt.y; mt.g.add(pG);
    for (const p of D.parcels) {
      const sh = p.P.map((q) => { const c = p.c; return [c[0] + (q[0] - c[0]) * 0.97, c[1] + (q[1] - c[1]) * 0.97]; });
      const m = new T.Mesh(polyGeo(sh, sc, 0.05, 18000, 14000), umat[p.use]); p.mesh = m; pG.add(m);
      X.tag(m, `ID ${p.id} · ${p.use} · ${p.right} · ${p.bag}-р баг · ${nf(p.A / 1e4, 1)} га`);
    }
    const rv = X.tube(D.riv.map((q) => [sx(q[0]), 0.07, sz(q[1])]), 0.04, rivM, { seg: 120 }); rv.scale.y = 0.5; pG.add(rv); X.tag(rv, "Гол (шугаман давхарга)"); D.rivMesh = rv;
    shadow(pG);
  }
  function drawOverlay() {
    const c = oc, W = ocv.width, H = ocv.height; c.clearRect(0, 0, W, H);
    const pxm = W / MW * sc, path = (L, close) => { c.beginPath(); L.forEach((q, i) => (i ? c.lineTo(pxX(q[0]), pxY(q[1])) : c.moveTo(pxX(q[0]), pxY(q[1])))); if (close) c.closePath(); };
    c.lineCap = c.lineJoin = "round";
    // буфер (Минковскийн нийлбэр — өргөн зураасаар)
    if (buf) {
      const d = buf.d * Math.min(1, grow), col = "rgba(14,165,233,.32)";
      c.strokeStyle = col; c.fillStyle = col;
      if (buf.layer === "riv") { c.lineWidth = Math.max(2, 2 * d * pxm); path(D.riv); c.stroke(); }
      else if (buf.layer === "road") { c.lineWidth = Math.max(2, 2 * d * pxm); for (const L of D.roads) { path(L); c.stroke(); } }
      else if (buf.layer === "well") for (const w of D.wells) { c.beginPath(); c.arc(pxX(w[0]), pxY(w[1]), d * pxm, 0, TAU); c.fill(); }
      c.strokeStyle = "rgba(2,132,199,.9)"; c.lineWidth = 2; if (buf.layer === "well") for (const w of D.wells) { c.beginPath(); c.arc(pxX(w[0]), pxY(w[1]), d * pxm, 0, TAU); c.stroke(); }
    }
    // зам
    if (X.p.lroad) { c.strokeStyle = "#475569"; c.lineWidth = 5; for (const L of D.roads) { path(L); c.stroke(); } c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.setLineDash([10, 8]); for (const L of D.roads) { path(L); c.stroke(); } c.setLineDash([]); }
    // лиценз (зураасан)
    if (X.p.llic) for (const L of D.lic) { c.save(); path(L, true); c.clip(); c.strokeStyle = "rgba(147,51,234,.75)"; c.lineWidth = 3; c.beginPath(); for (let k = -H; k < W; k += 16) { c.moveTo(k, 0); c.lineTo(k + H, H); } c.stroke(); c.restore(); c.strokeStyle = "#7e22ce"; c.lineWidth = 4; path(L, true); c.stroke(); }
    // огтлолцлын үр дүн
    if (inter && inter.polys) { c.fillStyle = "rgba(220,38,38,.6)"; for (const P of inter.polys) { path(P, true); c.fill(); } }
    // худаг, өвөлжөө
    if (X.p.lw) {
      for (const w of D.wells) { c.fillStyle = "#0369a1"; c.beginPath(); c.arc(pxX(w[0]), pxY(w[1]), 8, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); }
      D.camps.forEach((p, i) => { const hit = inter && inter.camps && inter.camps[i]; c.fillStyle = hit ? "#16a34a" : "#7c2d12"; c.fillRect(pxX(p[0]) - 6, pxY(p[1]) - 6, 12, 12); });
    }
    // сумын хил, төв
    c.strokeStyle = "#7f1d1d"; c.lineWidth = 4; c.setLineDash([22, 10]); path(D.S, true); c.stroke(); c.setLineDash([]);
    txt(c, "★ Сумын төв", pxX(D.C[0]) + 10, pxY(D.C[1]) - 18, { f: F(24, 800), c: "#7f1d1d", halo: "#ffffff" });
    // масштаб, хойд
    const L10 = 10000 * pxm; c.fillStyle = "#111827"; c.fillRect(40, H - 40, L10, 8); txt(c, "10 км", 40 + L10 / 2, H - 56, { f: F(20, 800), a: "center", halo: "#fff" });
    txt(c, `${X.p.crs === "utm" ? "UTM 48N (EPSG:32648)" : X.p.crs === "wgs" ? "WGS84 (EPSG:4326, градус)" : "Web Mercator (EPSG:3857)"}`, W - 30, H - 36, { f: F(22, 800), a: "right", c: X.p.crs === "utm" ? "#14532d" : "#b91c1c", halo: "#fff" });
    otex.needsUpdate = true;
  }
  function paintParcels() {
    for (const p of D.parcels) { p.mesh.material = sel && sel.has(p.id) ? gmat[p.use] : umat[p.use]; p.mesh.scale.y = inter && inter.by && inter.by[p.id] > 0 ? 2.2 : 1; p.mesh.visible = !!X.p.lp; }
    if (D.rivMesh) D.rivMesh.visible = !!X.p.lr;
    LAY.forEach(([k], i) => { lplates[i].visible = !!X.p[k]; });
  }

  /* ---- үйлдлүүд ---- */
  const cf = () => X.p.crs === "utm" ? (() => { const dl = (LON - CM) * D2R * cosF, k = K0 * (1 + dl * dl / 2); return k * k; })() : X.p.crs === "merc" ? 1 / (cosF * cosF) : 1 / cosF * (111.32 / 110.57); // WGS: градусыг «111.32 км»-ээр гэнэн хувиргавал
  const crsName = () => ({ utm: "UTM 48N", wgs: "WGS84 (градус)", merc: "Web Mercator" })[X.p.crs];
  function query() {
    const f = X.p.qfield, op = X.p.qop, v = X.p.qval, num = !isNaN(+v), out = new Set();
    const val = (p) => f === "use" ? p.use : f === "right" ? p.right : f === "bag" ? p.bag : p.A / 1e4 * cf();
    if ((f === "area" || f === "bag") && !num) { X.note(`SQL алдаа: «${f === "area" ? "талбай" : "баг"}» тоон талбар — '${v}' текстээр харьцуулах боломжгүй`, true); return; }
    if ((f === "use" || f === "right") && (op === ">" || op === "<")) { X.note("SQL алдаа: текстэн талбарт > / < хэрэглэхгүй — = эсвэл LIKE", true); return; }
    const re = op === "LIKE" ? new RegExp("^" + String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".") + "$") : null;
    for (const p of D.parcels) { const x = val(p); let ok = false; if (op === "=") ok = String(x) === String(v) || (num && +x === +v); else if (op === ">") ok = +x > +v; else if (op === "<") ok = +x < +v; else ok = re.test(String(x)); if (ok) out.add(p.id); }
    sel = out; glow = 1; inter = null; diss = null; stats = null;
    const fn = { use: "зориулалт", right: "эрхийн_төрөл", area: "талбай_га", bag: "баг" }[f];
    chain.push(`SELECT * FROM нэгж_талбар WHERE ${fn} ${op} ${num && f !== "use" && f !== "right" ? v : `'${v}'`}`);
    X.step(1); paintParcels(); drawOverlay(); drawOv(); drawMon();
    X.note(`${out.size} объект сонгогдлоо (${nf(sum(D.parcels.filter((p) => out.has(p.id)).map((p) => p.A)) / 1e4 * cf(), 0)} га)`);
  }
  function doBuffer() {
    const t = TASK[X.p.task], layer = X.p.task === "well" ? "well" : X.p.task === "road" ? "road" : "riv";
    if (X.p.task === "lic") { X.note("Энэ даалгаварт буфер шаардлагагүй — лиценз ба бэлчээрийг шууд огтлолцуулна"); }
    buf = { layer, d: +X.p.bd }; grow = 0.001; inter = null; stats = null;
    // буферийн талбай (сумын дотор): нарийн торон дээжлэлт
    const [x0, y0, x1, y1] = bbox(D.S), n = 220, dx = (x1 - x0) / n, dy = (y1 - y0) / n; let hit = 0, tot = 0;
    const pred = predFor(buf);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * dx, y = y0 + (j + 0.5) * dy; if (!pip(x, y, D.S)) continue; tot++; if (pred(x, y)) hit++; }
    buf.A = D.Asoum * hit / tot;
    chain.push(`ST_Buffer(${layer === "riv" ? "гол" : layer === "road" ? "зам" : "худаг"}, ${buf.d} м)`);
    X.step(2); drawOv();
    if (layer === "riv" && buf.d < 200) X.note(`⚠ Усны тухай хууль: энгийн хамгаалалтын бүс 200 м-ээс доошгүй (онцгой бүс ≥ 50 м) — ${buf.d} м хангалтгүй`, true);
  }
  function predFor(b) { const d = b.d; if (b.layer === "riv") return (x, y) => dpoly(x, y, D.riv) <= d; if (b.layer === "road") return (x, y) => D.roads.some((L) => dpoly(x, y, L) <= d); return (x, y) => D.wells.some((w) => Math.hypot(x - w[0], y - w[1]) <= d); }
  function intersect() {
    const t = X.p.task;
    const base = D.parcels.filter((p) => !sel || sel.has(p.id));
    inter = { by: {}, polys: [], A: 0 }; stats = null;
    if (t === "lic") {
      for (const p of base) { let a = 0; for (const L of D.lic) { const Q = clipConvex(p.P, L); if (Q.length) { a += pabs(Q); inter.polys.push(Q); } } if (a > 0) inter.by[p.id] = a; inter.A += a; }
      chain.push("ST_Intersection(сонгосон, лиценз)");
    } else {
      if (!buf) { X.note("Эхлээд буфер үүсгэнэ үү", true); inter = null; return; }
      const pred = predFor(buf), dmax = buf.d;
      if (t === "well") { inter.camps = D.camps.map((p) => pred(p[0], p[1])); chain.push("Spatial join: өвөлжөө WITHIN буфер (COUNT)"); }
      for (const p of base) {
        const [a, b, c2, d2] = bbox(p.P);
        const near = buf.layer === "well" ? D.wells.some((w) => w[0] > a - dmax && w[0] < c2 + dmax && w[1] > b - dmax && w[1] < d2 + dmax) : buf.layer === "riv" ? D.riv.some((q) => q[0] > a - dmax - 2000 && q[0] < c2 + dmax + 2000 && q[1] > b - dmax - 3000 && q[1] < d2 + dmax + 3000) : true;
        if (!near) continue;
        const n = clamp(Math.ceil(4 * Math.max(c2 - a, d2 - b) / Math.max(50, dmax)), 24, 150), A = areaWhere(p.P, pred, n);
        if (A > 0) { inter.by[p.id] = A; inter.A += A; }
      }
      if (t !== "well") chain.push(`ST_Intersection(${sel ? "сонгосон" : "нэгж_талбар"}, буфер)`);
    }
    X.step(3); paintParcels(); drawOverlay(); drawOv(); plotBars();
    X.note(`Огтлолцол: ${Object.keys(inter.by).length} талбар, ${nf(inter.A / 1e4 * cf(), 1)} га (${crsName()})` + (t === "well" ? ` · өвөлжөө ${inter.camps.filter(Boolean).length}/${D.camps.length}` : ""));
  }
  function dissolve() {
    if (!inter) { X.note("Эхлээд огтлолцуулна уу", true); return; }
    const f = X.p.dfield, G = {};
    for (const p of D.parcels) { const k = f === "bag" ? `${p.bag}-р баг` : p.use; (G[k] ||= { n: 0, A: 0, aff: 0, cnt: 0 }); G[k].n++; G[k].A += p.A; if (inter.by[p.id]) { G[k].aff += inter.by[p.id]; G[k].cnt++; } }
    diss = G; chain.push(`Dissolve BY ${f === "bag" ? "баг" : "зориулалт"} (SUM талбай)`); X.step(4); drawOv(); plotBars();
  }
  function statistics() {
    if (!inter) { X.note("Эхлээд огтлолцуулна уу", true); return; }
    if (!diss) dissolve();
    X.clearRows(); const k = cf();
    Object.entries(diss).sort((a, b) => b[1].aff - a[1].aff).forEach(([n, g]) => X.row([n, `${g.cnt}/${g.n}`, +(g.A / 1e4 * k).toFixed(1), +(g.A / D.Asoum * 100).toFixed(2), +(g.aff / 1e4 * k).toFixed(2)]));
    stats = { A: inter.A * k, camps: inter.camps ? inter.camps.filter(Boolean).length : null };
    chain.push("SUMMARY: талбай, тоо, % (" + crsName() + ")"); X.step(4); drawOv(); drawBoard(); plotBars();
  }
  // зөв хариулт: хууль/даалгаврын дагуу, UTM-д
  function truth() {
    const t = X.p.task, T0 = TASK[t];
    if (t === "lic") { let a = 0; for (const p of D.parcels) if (p.use === "бэлчээр") for (const L of D.lic) { const Q = clipConvex(p.P, L); if (Q.length) a += pabs(Q); } return { A: a }; }
    const b = { layer: t === "well" ? "well" : t === "road" ? "road" : "riv", d: T0.d }, pred = predFor(b);
    if (t === "well") return { camps: D.camps.filter((p) => pred(p[0], p[1])).length };
    let a = 0; for (const p of D.parcels) { if (t === "road" && p.use !== "тариалан") continue; const [x0, y0, x1, y1] = bbox(p.P); const n = clamp(Math.ceil(4 * Math.max(x1 - x0, y1 - y0) / T0.d), 24, 150); a += areaWhere(p.P, pred, n); }
    return { A: a };
  }
  function check() {
    if (!stats) { X.note("Эхлээд статистик гаргана уу", true); return; }
    const t = X.p.task, T0 = TASK[t], tr = truth(), msgs = []; let s = 0;
    if (T0.q) { const okQ = sel && X.p.qfield === T0.q[0] && X.p.qval === T0.q[2] && (X.p.qop === "=" || X.p.qop === "LIKE"); s += okQ ? 20 : 0; msgs.push(okQ ? "асуулга ✓" : `асуулга ✗ (${T0.q[0] === "use" ? "зориулалт" : T0.q[0]} = '${T0.q[2]}' хэрэгтэй)`); } else { s += sel ? 10 : 20; if (sel) msgs.push("шаардлагагүй сонголт хийсэн (−10)"); }
    if (t !== "lic") { const okB = buf && Math.abs(buf.d - T0.d) <= (t === "riv" ? 1e9 : 1) && buf.d >= T0.d; s += okB ? 20 : 0; msgs.push(okB ? `буфер ${buf.d} м ✓` : `буфер ✗ (${T0.d} м${t === "riv" ? "-ээс доошгүй" : ""})`); } else s += 20;
    s += 20; msgs.push("огтлолцол ✓");
    const okC = X.p.crs === "utm"; s += okC ? 20 : 0; msgs.push(okC ? "проекц UTM ✓" : `проекц ✗ (${crsName()} — талбай ${nf((cf() - 1) * 100, 1)} % гажсан)`);
    let err;
    if (t === "well") { err = Math.abs((stats.camps || 0) - tr.camps) / Math.max(1, tr.camps) * 100; }
    else err = Math.abs(stats.A - tr.A) / Math.max(1, tr.A) * 100;
    s += err <= 2 ? 20 : err <= 10 ? 10 : 0;
    score = s; X.step(5);
    const ans = t === "well" ? `${tr.camps} өвөлжөө (${nf(tr.camps / D.camps.length * 100, 0)} %)` : `${nf(tr.A / 1e4, 1)} га`;
    X.result(`Даалгавар: <b>${T0.n}</b>. Таны үр дүн: ${t === "well" ? `${stats.camps} өвөлжөө` : `${nf(stats.A / 1e4, 1)} га`} · зөв хариу (UTM 48N, хууль ёсны зай): <b>${ans}</b> · зөрүү ${nf(err, 1)} %. Үнэлгээ <b>${s}/100</b>: ${msgs.join(", ")}. ` +
      `GIS-ийн хариулт бүр энгийн үйлдлийн гинж — сонгох, буфер, давхцуулах, нэгтгэх; буруу координатын системд тооцсон талбай Монголын өргөрөгт 2 дахин зөрж болно (Web Mercator 1/cos²φ = ${nf(1 / (cosF * cosF), 2)}).`);
  }

  /* ---- самбар, оверлей, дэлгэц, график ---- */
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "Даалгавар: " + TASK[X.p.task].n, 10, 14, { f: F(12, 800), c: "#fde68a" });
    const lines = chain.slice(-6); lines.forEach((s, i) => txt(c, `${i + 1}. ${s}`.slice(0, 46), 10, 36 + i * 18, { f: FM(10.5, 600), c: "#7dffb2" }));
    let y = 36 + 6 * 18 + 8;
    txt(c, `Сонгосон: ${sel ? sel.size : "—"}  ·  буфер: ${buf ? buf.d + " м" : "—"}`, 10, y, { f: F(11.5, 700), c: "#cbd5e1" }); y += 18;
    txt(c, `Огтлолцол: ${inter ? nf(inter.A / 1e4 * cf(), 1) + " га" : "—"}${inter && inter.camps ? " · өвөлжөө " + inter.camps.filter(Boolean).length : ""}`, 10, y, { f: F(11.5, 700), c: "#cbd5e1" }); y += 18;
    txt(c, `Үнэлгээ: ${score != null ? score + "/100" : "—"}`, 10, y, { f: F(12, 800), c: score >= 80 ? "#86efac" : "#fca5a5" });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, 54); txt(c, "Атрибутын хүснэгт — нэгж_талбар", 20, 28, { f: F(26, 800), c: "#e2e8f0" });
    const list = D.parcels.filter((p) => !sel || sel.has(p.id)).slice(0, 13);
    const rows = [["ID", "зориулалт", "эрх", "баг", "талбай, га"]].concat(list.map((p) => [String(p.id), p.use, p.right, String(p.bag), nf(p.A / 1e4 * cf(), 1)]));
    table(c, 20, 66, [90, 260, 220, 110, 280], rows, { fs: 22, rh: 40, zb: "#162033", hb: "#334155", hl: (i) => i > 0 && inter && inter.by[list[i - 1]?.id] ? "#fca5a5" : "#e2e8f0" });
    mon.refresh();
  }
  function drawBoard() {} // (самбаргүй — CRS-ийн харьцуулалтыг графикт)
  function plotBars() {
    if (X.p.chartv === "crs") {
      const A = inter ? inter.A : sum(D.parcels.filter((p) => !sel || sel.has(p.id)).map((p) => p.A));
      const dl = (LON - CM) * D2R * cosF, kU = (K0 * (1 + dl * dl / 2)) ** 2;
      X.chartCfg({ x: "Координатын систем", y: "Талбай, га", lines: [{ y: +(A / 1e4).toFixed(1), n: "жинхэнэ", c: "#16a34a" }] });
      X.bars([["UTM 48N", +(A * kU / 1e4).toFixed(1), "#16a34a"], ["WGS84 (гэнэн)", +(A / cosF * 111.32 / 110.57 / 1e4).toFixed(1), "#f59e0b"], ["Web Mercator", +(A / cosF / cosF / 1e4).toFixed(1), "#dc2626"]]);
      return;
    }
    X.chartCfg({ x: "Газрын ангилал", y: "Өртсөн талбай, га", lines: [] });
    const G = {}; if (inter) for (const p of D.parcels) if (inter.by[p.id]) G[p.use] = (G[p.use] || 0) + inter.by[p.id] * cf() / 1e4;
    X.bars(Object.entries(G).sort((a, b) => b[1] - a[1]).map(([n, v]) => [n, +v.toFixed(1), UCOL[n]]));
  }
  function clearOps() { sel = null; buf = null; inter = null; diss = null; stats = null; score = null; chain = []; grow = 0; }

  const I = {
    title: "GIS: вектор өгөгдлийн орон зайн шинжилгээ — атрибутын асуулга, буфер, давхцуулалт, нэгтгэл, талбайн статистик",
    goal: "Сумын газрын нэгдмэл сангийн вектор давхаргууд (нэгж талбар, зам, гол, худаг, уурхайн лиценз) дээр <b>атрибутын ба байршлын асуулга</b>, <b>буфер, огтлолцол (intersect), нэгтгэл (dissolve), орон зайн холболт</b> хийж бодит даалгавруудыг (голын хамгаалалтын бүсэд орсон талбар, лицензтэй давхцсан бэлчээр, худгаас 5 км доторх өвөлжөө) шийдэх; проекцийн сонголт талбайн тооцоонд хэрхэн нөлөөлөхийг шалгаж, ангиллаар талбайн тайлан гаргах.",
    kit: ["GIS ажлын станц", "Вектор давхаргууд (цэг, шугам, полигон) атрибутын хүснэгттэй", "Координатын системийн тодорхойлолт (WGS84, UTM 48N)", "Асуулгын (SQL) цонх", "Хэвлэх зургийн загвар"],
    theory: "<p><b>Атрибутын асуулга:</b> SELECT … WHERE (ж: зориулалт = 'бэлчээр' AND талбай &gt; 50). <b>Орон зайн предикат:</b> intersects, within, contains, touches, distance ≤ d.</p>" +
      "<p><b>Буфер</b> — объект ба d радиустай дугуйн Минковскийн нийлбэр; <b>давхцуулалт:</b> огтлолцол A∩B, нэгдэл A∪B, хасалт (erase) A − B, талбараар нэгтгэх (dissolve), орон зайн холболт (spatial join: тоо/нийлбэр). Полигоны талбайг (шнурын томьёо) зөвхөн <b>проекцтой</b> (метрийн) системд тооцно.</p>" +
      "<p><b>Координатын систем:</b> градус метр биш — 1° уртраг = 111.32·cos φ км (47.9°-д ≈ 74.6 км); Web Mercator талбайг <b>1/cos²φ</b> дахин өсгөнө (48°-д ≈ 2.2×); UTM-ийн масштабын коэффициент 0.9996–1.0004 → талбайн алдаа &lt; 0.1 %. Топологийн дүрэм: давхцалгүй, завсаргүй.</p>" +
      "<p><b>Монгол Улсын Усны тухай хууль:</b> онцгой хамгаалалтын бүс 50 м-ээс доошгүй, энгийн хамгаалалтын бүс 200 м-ээс доошгүй. Нэгжийн талбайн хувь, ангиллаар нэгтгэсэн статистик гаргана.</p>",
    safety: "Компьютерын ажлын эргономик (20 минут тутам нүд амраах); өгөгдлийн нууцлал, лиценз; эх өгөгдлийг хуулбарлаж ажиллах.",
    steps: ["Давхаргуудыг нээж координатын системийг шалгана", "Атрибутын асуулгаар шаардлагатай объектыг сонгоно", "Гол, худаг, замд буфер үүсгэнэ", "Буферийг нэгж талбартай огтлолцуулж өртсөн талбайг тооцоолно", "Ангиллаар нэгтгэж талбайн статистик гаргана", "Проекцийг сольж талбайн зөрүүг харьцуулан зураг гаргана"],
    params: [
      { k: "task", n: "Даалгавар", opts: Object.entries(TASK).map(([k, v]) => [k, v.n]), v: "riv" },
      { k: "bd", n: "Буферийн зай", u: "м", min: 50, max: 5000, step: 50, v: 200 },
      { k: "crs", n: "Координатын систем", opts: [["wgs", "WGS84 (градус)"], ["utm", "UTM 48N"], ["merc", "Web Mercator"]], v: "utm" },
      { k: "qfield", n: "Асуулгын талбар", opts: [["use", "зориулалт"], ["right", "эрхийн төрөл"], ["area", "талбай, га"], ["bag", "баг"]], v: "use" },
      { k: "qop", n: "Оператор", opts: [["=", "="], [">", ">"], ["<", "<"], ["LIKE", "LIKE"]], v: "=" },
      { k: "qval", n: "Утга", opts: QV.map((v) => [v, v]), v: "бэлчээр" },
      { k: "dfield", n: "Нэгтгэх талбар", opts: [["use", "зориулалт"], ["bag", "баг"]], v: "use" },
      { k: "chartv", n: "График", opts: [["aff", "Өртсөн талбай ангиллаар"], ["crs", "Ижил талбай 3 проекцоор"]], v: "aff" },
      { k: "lp", n: "Давхарга: нэгж талбар", bool: true, v: true }, { k: "lr", n: "Давхарга: гол", bool: true, v: true }, { k: "lroad", n: "Давхарга: зам", bool: true, v: true },
      { k: "lw", n: "Давхарга: худаг, өвөлжөө", bool: true, v: true }, { k: "llic", n: "Давхарга: лиценз", bool: true, v: true },
    ],
    actions: [{ k: "q", n: "Асуулга ажиллуулах", pri: true, icon: "play" }, { k: "buf", n: "Буфер" }, { k: "int", n: "Огтлолцуулах" }, { k: "dis", n: "Нэгтгэх (dissolve)" }, { k: "st", n: "Статистик" }, { k: "chk", n: "Хариуг шалгах" }],
    chart: { x: "Газрын ангилал", y: "Өртсөн талбай, га" },
    cols: ["Ангилал", "Объект", "Талбай, га", "Нийтийн %", "Өртсөн, га"],
    view: { pos: [0.6, 8.8, 9.2], target: [0.4, 0.8, -0.3] },
    reset() { clearOps(); X.clearRows(); X.result(null); X.step(0); gen(); build(); paintParcels(); drawOverlay(); drawOv(); drawMon(); plotBars(); X.step(0); },
    onParam(k, v) {
      if (k === "task") { clearOps(); X.setParam("bd", Math.max(50, TASK[v].d || 200)); const q = TASK[v].q; if (q) { X.setParam("qfield", q[0]); X.setParam("qop", q[1]); X.setParam("qval", q[2]); } X.clearRows(); X.result(null); paintParcels(); drawOverlay(); drawOv(); drawMon(); plotBars(); X.note(TASK[v].txt); return; }
      if (k === "crs") { X.step(5); if (stats) statistics(); drawOverlay(); drawOv(); drawMon(); plotBars(); return; }
      if (k === "chartv") { plotBars(); return; }
      if (["lp", "lr", "lroad", "lw", "llic"].includes(k)) { paintParcels(); drawOverlay(); return; }
      if (k === "bd" && buf) { X.note("Буферийн зай өөрчлөгдлөө — «Буфер»-ийг дахин ажиллуулна"); }
    },
    onAction(k) {
      if (k === "q") query();
      else if (k === "buf") doBuffer();
      else if (k === "int") intersect();
      else if (k === "dis") dissolve();
      else if (k === "st") statistics();
      else if (k === "chk") check();
    },
    tick(dt, t) {
      if (grow > 0 && grow < 1) { grow = Math.min(1, grow + dt / 1.2); if (gt(dt) || grow >= 1) drawOverlay(); }
      if (glow > 0) { glow = Math.max(0, glow - dt * 0.6); for (const m of Object.values(gmat)) m.emissiveIntensity = 0.35 + 0.4 * Math.abs(Math.sin(t * 4)) * (glow > 0 ? 1 : 0.4); }
      setL(lbl, `${crsName()} · ${sel ? sel.size + " сонгосон" : "сонголтгүй"}`);
    },
    read() {
      const k = cf(), selA = sel ? sum(D.parcels.filter((p) => sel.has(p.id)).map((p) => p.A)) : null;
      return [["Сонгосон объект", sel ? String(sel.size) : "—"], ["Сонгосон талбай", selA != null ? nf(selA / 1e4 * k, 0) : "—", selA != null ? "га" : ""], ["Буферийн талбай", buf && buf.A ? nf(buf.A / 1e4 * k, 0) : "—", buf ? "га" : ""],
        ["Огтлолцол", inter ? nf(inter.A / 1e4 * k, 1) : "—", inter ? "га" : ""], ["Сумын %", inter ? nf(inter.A / D.Asoum * 100, 2) : "—", inter ? "%" : ""], ["Өвөлжөө (холболт)", inter && inter.camps ? `${inter.camps.filter(Boolean).length}/${D.camps.length}` : "—"],
        ["CRS-ийн талбайн гажилт", nfs((k - 1) * 100, X.p.crs === "utm" ? 3 : 1), "%"], ["Үнэлгээ", score != null ? score + "/100" : "—"]];
    },
    busy: () => grow > 0 && grow < 1,
    snap: () => ({ sel: sel ? [...sel] : null, buf: buf ? { layer: buf.layer, d: buf.d, A: buf.A } : null, chain }),
    load(s) { if (!s) return; sel = s.sel ? new Set(s.sel) : null; buf = s.buf ? { layer: s.buf.layer, d: +s.buf.d, A: +s.buf.A } : null; grow = buf ? 1 : 0; chain = Array.isArray(s.chain) ? s.chain.slice(-10) : []; inter = null; paintParcels(); drawOverlay(); drawOv(); drawMon(); },
  };
  const gt = gate(12);
  return I;
};

/* ======================= зайнаас тандан судлал: синтетик олон бүсийн зураг (land.rs, land.rs:change, land.class) ======================= */
// газрын бүрхэвчийн ангилал (үнэн): 0 ус, 1 ой, 2 хээр, 3 тариалан, 4 суурин, 5 нүцгэн газар
const LCL = [["Ус", "#2563eb"], ["Ой", "#166534"], ["Хээр", "#b5c46a"], ["Тариалан", "#eab308"], ["Суурин", "#dc2626"], ["Нүцгэн", "#d6b37a"]];
// спектрийн код: 0–5 = ангилал; 6 — уринш/хадлангүй тариалан (үнэн 3), 7 — гэр хороолол (үнэн 4), 8 — уурхайн ухмал (үнэн 5)
const TRU = [0, 1, 2, 3, 4, 5, 3, 4, 5];
// Landsat 8/9 OLI (B1–B7) ба Sentinel-2 MSI-ийн харгалзах бүсүүд — төв долгионы урт, нм
const SENS = {
  l8: { n: "Landsat 8/9 OLI/TIRS (30 м)", res: 30, b: ["B1", "B2", "B3", "B4", "B5", "B6", "B7"], wl: [443, 482, 561, 655, 865, 1609, 2201], th: "B10" },
  s2: { n: "Sentinel-2 MSI (10 м)", res: 10, b: ["B1", "B2", "B3", "B4", "B8", "B11", "B12"], wl: [443, 490, 560, 665, 842, 1610, 2190], th: "TIRS B10 (Landsat)" },
};
// номын сангийн гадаргын ойлт ρ (7 бүс; 7-р сар)
const SPEC = [
  [0.075, 0.066, 0.056, 0.036, 0.019, 0.008, 0.005], [0.030, 0.032, 0.062, 0.034, 0.360, 0.168, 0.074], [0.056, 0.066, 0.099, 0.114, 0.248, 0.292, 0.206],
  [0.040, 0.044, 0.086, 0.044, 0.462, 0.232, 0.104], [0.098, 0.108, 0.128, 0.142, 0.198, 0.246, 0.218], [0.102, 0.126, 0.176, 0.226, 0.287, 0.362, 0.322],
  [0.066, 0.077, 0.108, 0.128, 0.228, 0.300, 0.238], [0.090, 0.104, 0.137, 0.168, 0.232, 0.295, 0.262], [0.072, 0.082, 0.104, 0.122, 0.160, 0.214, 0.196],
];
const SNOW = [0.86, 0.85, 0.83, 0.79, 0.66, 0.07, 0.05], ICE = [0.52, 0.52, 0.5, 0.46, 0.34, 0.04, 0.03], DRYG = [0.072, 0.086, 0.122, 0.152, 0.212, 0.31, 0.252], LARCH = [0.046, 0.052, 0.078, 0.072, 0.222, 0.19, 0.102];
const PATHR = [0.055, 0.042, 0.024, 0.012, 0.004, 0.001, 0.0005]; // замын (атмосферийн) ойлт — Рэлей, аэрозоль: цэнхэрт хамгийн их
const SEAS = { jul: { n: "7-р сар", el: 60, lst: [19, 23, 33, 27, 36, 43] }, sep: { n: "9-р сар", el: 42, lst: [12, 13, 20, 17, 22, 26] }, oct: { n: "10-р сар", el: 33, lst: [7, 6, 11, 9, 13, 15] }, feb: { n: "2-р сар", el: 26, lst: [-17, -21, -24, -24, -14, -21] } };
const OLI = { M: 2e-5, A: -0.1, ML: 3.342e-4, AL: 0.1, K1: 774.8853, K2: 1321.0789, lam: 10.895e-6, rc: 1.438e-2 };
const RSN = 128;
const frac = (x) => x - Math.floor(x);
// тариалангийн талбайн тор: −1 — талбайн зам/зурвас, 3 — ногоон, 6 — уринш (≈35 %)
const fieldGrid = (u, v, cw, ch, gap, s) => { const fi = Math.floor(u / cw), fj = Math.floor(v / ch); if (frac(u / cw) * cw < gap || frac(v / ch) * ch < gap) return -1; return hash2(fi, fj, s) < 0.35 ? 6 : 3; };
const RSC = {
  ub: { n: "Улаанбаатар – Туул (зун)", haze: 1.7, snow: 0.9,
    z: (u, v) => 1300 + 260 * clamp((0.68 - v) / 0.68, 0, 1) ** 1.3 + 420 * clamp((v - 0.78) / 0.22, 0, 1) ** 1.5 + 60 * fbm(u * 5, v * 5, 3, 3),
    c(u, v) { const yr = 0.7 + 0.035 * Math.sin(u * 9) + 0.015 * Math.sin(u * 23 + 1), d = v - yr, n = fbm(u * 26, v * 26, 11, 3);
      if (Math.abs(d) < 0.011) return 0; if (Math.abs(d) < 0.045 && n > 0.5) return 1; if (v > 0.84) return n > 0.42 ? 1 : 2;
      if (v > 0.36 && v < 0.6 && Math.abs(u - 0.52) < 0.24 + 0.04 * Math.sin(v * 20)) return n > 0.74 ? 2 : 4;
      if (v > 0.1 && v <= 0.36 && Math.abs(u - 0.52) < 0.38 && n > 0.36) return 7;
      if (v < 0.14 && n > 0.52) return 1;
      if (v > 0.75 && v < 0.84 && u < 0.32) { const f = fieldGrid(u, v, 0.07, 0.04, 0.006, 21); if (f >= 0) return f; }
      if (n > 0.7 && v > 0.6) return 5; return 2; } },
  ugii: { n: "Өгий нуур – хээр", haze: 0.8, snow: 0.8,
    z: (u, v) => 1335 + 40 * fbm(u * 4, v * 4, 5, 3) - 18 * Math.max(0, 1 - (((u - 0.38) / 0.24) ** 2 + ((v - 0.5) / 0.16) ** 2)),
    c(u, v) { const r = ((u - 0.38) / 0.18) ** 2 + ((v - 0.5) / 0.115) ** 2, n = fbm(u * 22, v * 22, 7, 3);
      if (r < 1 + 0.15 * (n - 0.5)) return 0; if (dseg(u, v, 0.04, 0.08, 0.27, 0.42) < 0.006) return 0; if (dseg(u, v, 0.04, 0.08, 0.27, 0.42) < 0.022 && n > 0.5) return 1;
      if (Math.hypot(u - 0.66, v - 0.74) < 0.035) return n > 0.62 ? 2 : 7;
      if (u > 0.7 && n > 0.44 + 0.08 * Math.sin(v * 12)) return 5;
      if (u > 0.06 && u < 0.3 && v > 0.72 && v < 0.93) { const f = fieldGrid(u, v, 0.06, 0.05, 0.006, 33); if (f >= 0) return f; }
      return 2; } },
  sel: { n: "Сэлэнгийн тариалан", haze: 1.0, snow: 1,
    z: (u, v) => 760 + 230 * clamp((u - 0.5) * 2, 0, 1) * clamp((0.45 - v) * 2.4, 0, 1) + 50 * fbm(u * 5, v * 5, 8, 3) - 30 * Math.exp(-(((v - 0.22 - 0.55 * u) / 0.06) ** 2)),
    c(u, v) { const vr = 0.22 + 0.55 * u + 0.03 * Math.sin(u * 14), d = v - vr, n = fbm(u * 24, v * 24, 13, 3);
      if (Math.abs(d) < 0.012) return 0; if (Math.abs(d) < 0.04 && n > 0.5) return 1; if (u > 0.58 && v < 0.38 && n > 0.36) return 1;
      if (Math.hypot(u - 0.28, v - 0.3) < 0.045) return n > 0.65 ? 2 : 7;
      if (Math.abs(d) > 0.05) { const f = fieldGrid(u + 0.013, v, 0.105, 0.075, 0.007, 41); if (f >= 0 && n > 0.22) return f; }
      return 2; } },
  gobi: { n: "Өмнөговийн уурхай – элс", haze: 1.2, snow: 0.3,
    z(u, v) { const rp = ((u - 0.55) / 0.15) ** 2 + ((v - 0.46) / 0.095) ** 2, d1 = ((u - 0.82) / 0.09) ** 2 + ((v - 0.3) / 0.12) ** 2, d2 = ((u - 0.3) / 0.11) ** 2 + ((v - 0.66) / 0.07) ** 2; return 1160 + 35 * fbm(u * 4, v * 4, 9, 3) - 160 * Math.max(0, 1 - rp) ** 0.7 + 55 * Math.max(0, 1 - d1) ** 0.6 + 45 * Math.max(0, 1 - d2) ** 0.6; },
    c(u, v) { if (Math.hypot(u - 0.74, v - 0.74) < 0.04) return 0; if (((u - 0.55) / 0.15) ** 2 + ((v - 0.46) / 0.095) ** 2 < 1) return 8;
      if (((u - 0.82) / 0.09) ** 2 + ((v - 0.3) / 0.12) ** 2 < 1 || ((u - 0.3) / 0.11) ** 2 + ((v - 0.66) / 0.07) ** 2 < 1) return 5;
      const n = fbm(u * 24, v * 24, 15, 3); if (u > 0.14 && u < 0.26 && v > 0.18 && v < 0.27) return n > 0.3 ? 4 : 5;
      if (fbm(u * 7, v * 7, 17, 3) > 0.6) return 2; return 5; } },
};
// улирлын (фенологийн) спектр: код, улирал, ургамлын өтгөрөл vig, цасны коэффициент → out[7]
function specAt(code, sea, vig, snowF, out) {
  const b = SPEC[code], veg = code === 1 || code === 2 || code === 3;
  for (let i = 0; i < 7; i++) out[i] = b[i];
  if (veg) { out[4] *= vig; out[5] *= 0.85 + 0.15 * vig; out[3] *= 1.35 - 0.35 * vig; out[2] *= 1.15 - 0.15 * vig; }
  const autumn = sea === "oct" ? 1 : sea === "sep" ? 0.45 : 0;
  if (autumn) {
    const T2 = code === 1 ? LARCH : code === 2 ? DRYG : code === 3 || code === 6 ? SPEC[6] : null;
    if (T2) for (let i = 0; i < 7; i++) out[i] = lerp(out[i], T2[i] * (code === 3 || code === 6 ? 1.08 : 1), autumn);
  }
  if (sea === "feb") {
    if (code === 0) { for (let i = 0; i < 7; i++) out[i] = ICE[i]; return out; }
    const sf = (code === 1 ? 0.3 : code === 4 ? 0.35 : code === 7 ? 0.6 : 0.86) * snowF;
    for (let i = 0; i < 7; i++) out[i] = lerp(out[i], SNOW[i], sf);
  }
  return out;
}
const emisOf = (nd) => nd < 0 ? 0.991 : nd < 0.2 ? 0.973 : nd > 0.5 ? 0.99 : 0.004 * ((nd - 0.2) / 0.3) ** 2 + 0.986;
// синтетик олон бүсийн зураг: S {c, z, haze, snow}, o {sensor, season, seed, shift (px), vigF, gain [a, b], hazeF}
function rsGen(S, o = {}) {
  const N = RSN, sen = SENS[o.sensor || "l8"], seaK = o.season || "jul", sea = SEAS[seaK], r = rng(o.seed || 7);
  const span = sen.res === 10 ? 1 / 3 : 1, off = (1 - span) / 2, px = span / N, sh = (o.shift || 0) * px;
  const el = sea.el * D2R, sEl = Math.sin(el), azS = 150 * D2R, hz = S.haze * (o.hazeF ?? 1), vigF = o.vigF ?? 1, ga = o.gain || [1, 0];
  const tr = new Uint8Array(N * N), fr = new Float32Array(N * N * 6), elev = new Float32Array(N * N), ill = new Float32Array(N * N), sur = new Float32Array(7 * N * N), ndS = new Float32Array(N * N), lstT = new Float32Array(N * N);
  const dn = new Uint16Array(7 * N * N), q10 = new Uint16Array(N * N), sp = new Float32Array(7);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, u = off + (i + 0.5) * px + sh, v = off + (j + 0.5) * px, vig = (0.78 + 0.44 * fbm(u * 30, v * 30, (o.vseed ?? o.seed ?? 7) % 997 + 3, 3)) * vigF;
    elev[k] = S.z(u, v);
    let lst = 0;
    for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) {
      const cc = S.c(u + (a - 1) * px / 3, v + (b - 1) * px / 3), t = TRU[cc]; fr[k * 6 + t] += 1 / 9; lst += sea.lst[t] / 9;
      specAt(cc, seaK, vig, S.snow ?? 1, sp); for (let q = 0; q < 7; q++) sur[q * N * N + k] += sp[q] / 9;
    }
    let m = 0; for (let t = 1; t < 6; t++) if (fr[k * 6 + t] > fr[k * 6 + m]) m = t; tr[k] = m;
    lstT[k] = lst - 2.2 * (vig - 1) * (fr[k * 6 + 1] + fr[k * 6 + 2] + fr[k * 6 + 3]);
  }
  let zm = 0; for (let k = 0; k < N * N; k++) zm += elev[k]; zm /= N * N;
  const res = sen.res;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, gx = (elev[j * N + Math.min(N - 1, i + 1)] - elev[j * N + Math.max(0, i - 1)]) / (2 * res), gy = (elev[Math.min(N - 1, j + 1) * N + i] - elev[Math.max(0, j - 1) * N + i]) / (2 * res);
    const sl = Math.atan(Math.hypot(gx, gy)), asp = Math.atan2(gx, -gy); // налуугийн чиглэл (хойдоос цагийн зүүний дагуу)
    const cosI = sEl * Math.cos(sl) + Math.cos(el) * Math.sin(sl) * Math.cos(azS - asp - Math.PI);
    const L = clamp(lerp(1, cosI / sEl, 0.8), 0.2, 1.7); ill[k] = L;
    const red = sur[3 * N * N + k], nir = sur[4 * N * N + k]; ndS[k] = (nir - red) / (nir + red + 1e-9);
    for (let q = 0; q < 7; q++) {
      const rho = sur[q * N * N + k] * L * (1 + gss(r) * 0.015) + gss(r) * 0.002, toa = (rho * ga[0] + ga[1] * (q < 4 ? 1 : 0.5)) + hz * PATHR[q];
      dn[q * N * N + k] = clamp(Math.round((toa * sEl - OLI.A) / OLI.M), 0, 65535);
    }
    // дулааны суваг: LST (K) → T_B (урвуу: LST = T_B / (1 + (λT_B/ρ)·ln ε)) → цацрал L → Q_cal
    const lstK = lstT[k] - 0.0065 * (elev[k] - zm) + 2.5 * (L - 1) + gss(r) * 0.35 + 273.15, a = OLI.lam / OLI.rc * Math.log(emisOf(ndS[k]));
    const TB = lstK / (1 - a * lstK), Lr = OLI.K1 / (Math.exp(OLI.K2 / TB) - 1); q10[k] = clamp(Math.round((Lr - OLI.AL) / OLI.ML), 0, 65535); lstT[k] = lstK - 273.15;
  }
  let z0 = Infinity, z1 = -Infinity; for (let k = 0; k < N * N; k++) { z0 = Math.min(z0, elev[k]); z1 = Math.max(z1, elev[k]); }
  return { N, sen, res, seaK, sea, sEl, el: sea.el, tr, fr, elev, ill, sur, ndS, lstT, dn, q10, z0, z1, S };
}
// DN → TOA ойлт (ρ = (M_ρ·Q + A_ρ)/sin θ_SE); DOS — бүс бүрийн бараан объектын (0.1 %) утгыг хасна (1 %-ийн ойлт үлдээнэ)
function rsRho(G, dos) {
  const N2 = G.N * G.N, R = new Float32Array(7 * N2), dark = [0, 0, 0, 0, 0, 0, 0];
  for (let q = 0; q < 7; q++) { for (let k = 0; k < N2; k++) R[q * N2 + k] = (OLI.M * G.dn[q * N2 + k] + OLI.A) / G.sEl; }
  if (dos) for (let q = 0; q < 7; q++) { const s = R.slice(q * N2, (q + 1) * N2).sort(); dark[q] = Math.max(0, s[Math.floor(N2 * 0.001)] - 0.01); for (let k = 0; k < N2; k++) R[q * N2 + k] -= dark[q]; }
  return { R, dark, N2 };
}
const IDX = {
  ndvi: { n: "NDVI", f: "(NIR − R)/(NIR + R)", fn: (b) => (b[4] - b[3]) / (b[4] + b[3] + 1e-9), ramp: RAMP_NDVI, c: "#16a34a", lo: -1, hi: 1 },
  ndwi: { n: "NDWI", f: "(G − NIR)/(G + NIR)", fn: (b) => (b[2] - b[4]) / (b[2] + b[4] + 1e-9), ramp: [[-1, "#7c2d12"], [-0.2, "#f5f5f4"], [0, "#93c5fd"], [1, "#1e3a8a"]], c: "#2563eb", lo: -1, hi: 1 },
  mndwi: { n: "MNDWI", f: "(G − SWIR1)/(G + SWIR1)", fn: (b) => (b[2] - b[5]) / (b[2] + b[5] + 1e-9), ramp: [[-1, "#7c2d12"], [-0.2, "#f5f5f4"], [0, "#93c5fd"], [1, "#1e3a8a"]], c: "#0284c7", lo: -1, hi: 1 },
  ndbi: { n: "NDBI", f: "(SWIR1 − NIR)/(SWIR1 + NIR)", fn: (b) => (b[5] - b[4]) / (b[5] + b[4] + 1e-9), ramp: [[-1, "#14532d"], [-0.1, "#bbf7d0"], [0, "#fef3c7"], [0.25, "#f87171"], [1, "#7f1d1d"]], c: "#dc2626", lo: -1, hi: 1 },
  savi: { n: "SAVI", f: "(1 + L)(NIR − R)/(NIR + R + L), L = 0.5", fn: (b) => 1.5 * (b[4] - b[3]) / (b[4] + b[3] + 0.5), ramp: RAMP_NDVI, c: "#65a30d", lo: -1, hi: 1 },
  ndsi: { n: "NDSI", f: "(G − SWIR1)/(G + SWIR1) > 0.4 — цас", fn: (b) => (b[2] - b[5]) / (b[2] + b[5] + 1e-9), ramp: [[-1, "#78350f"], [0, "#d6d3d1"], [0.4, "#a5f3fc"], [1, "#ffffff"]], c: "#06b6d4", lo: -1, hi: 1 },
  lst: { n: "LST", f: "T/(1 + (λT/ρ)·ln ε)", fn: null, ramp: RAMP_HEAT, c: "#ea580c", lo: -35, hi: 50 },
};
const bandsAt = (P, k, out) => { for (let q = 0; q < 7; q++) out[q] = P.R[q * P.N2 + k]; return out; };
function rsIndex(G, P, key) {
  const N2 = P.N2, out = new Float32Array(N2), b = new Float32Array(7);
  if (key === "lst") { for (let k = 0; k < N2; k++) { bandsAt(P, k, b); out[k] = rsLst(G, k, IDX.ndvi.fn(b)); } return out; }
  const fn = IDX[key].fn; for (let k = 0; k < N2; k++) out[k] = fn(bandsAt(P, k, b)); return out;
}
function rsLst(G, k, nd) { const L = OLI.ML * G.q10[k] + OLI.AL, Tb = OLI.K2 / Math.log(OLI.K1 / L + 1); return Tb / (1 + (OLI.lam * Tb / OLI.rc) * Math.log(emisOf(nd))) - 273.15; }
// 2–98 %-ийн шугаман сунгалт (stretch) — хослолын зураг
function rsStretch(P, q) { const s = P.R.slice(q * P.N2, (q + 1) * P.N2).sort(); return [s[Math.floor(P.N2 * 0.02)], s[Math.floor(P.N2 * 0.98)]]; }
// бенч дээрх газрын хавтан + дэлхийн ажиглалтын хиймэл дагуул (түлхүүр сүвлэх (pushbroom) зурвас) + хээрийн спектрорадиометр
function rsRig(X, o = {}) {
  const TS = 6.0, TX = o.tx ?? -0.9, TZ = 0.2, Y0 = 0.45, TH = 0.5, N = RSN;
  X.add(X.rbox(TS + 0.9, Y0, TS + 0.8, 0.08, "#3f3a35", { r: 0.75 }), TX, 0, TZ);
  const tile = heightTile(X, TS, TS, 96, 96, 512, 512); tile.mesh.position.set(TX, Y0, TZ); X.g.add(tile.mesh); tile.ctx.imageSmoothingEnabled = false;
  X.tag(tile.mesh, o.tag || "Газрын хавтан (DEM) — хиймэл дагуулын зургийн бүтээгдэхүүн; товшиж курсор тавина");
  const [oc, octx] = canvas(N, N), img = octx.createImageData(N, N);
  let G = null; const hAt = (i, j) => G ? Y0 + (G.elev[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)] - G.z0) / ((G.z1 - G.z0) || 1) * TH : Y0;
  // хиймэл дагуул
  const sat = new T.Group(); X.g.add(sat); X.tag(sat, "Дэлхийн ажиглалтын хиймэл дагуул (OLI — түлхүүр сүвлэх төрлийн олон бүсийн радиометр, TIRS — дулааны 2 суваг)");
  const bus = X.rbox(0.62, 0.5, 0.78, 0.05, "#c9a227", { m: 0.7, r: 0.3 }); bus.position.y = -0.25; sat.add(bus);
  const oli = X.rbox(0.44, 0.34, 0.4, 0.04, "#f1f5f9", { r: 0.4 }); oli.position.set(0, -0.6, 0.12); sat.add(oli);
  const tirs = X.box(0.24, 0.2, 0.24, "#94a3b8", { m: 0.5, r: 0.35 }); tirs.position.set(0.18, -0.48, -0.25); sat.add(tirs);
  const lens = X.cyl(0.09, 0.09, 0.05, "#0f172a", { m: 0.6, r: 0.2, seg: 18 }); lens.position.set(0, -0.66, 0.12); sat.add(lens);
  const boom = X.cyl(0.025, 0.025, 0.7, "#cbd5e1", { m: 0.8, seg: 8 }); boom.rotation.z = Math.PI / 2; boom.position.set(0.31, 0.0, 0); sat.add(boom);
  const panel = X.box(1.9, 0.025, 0.62, "#1e3a8a", { m: 0.45, r: 0.25 }); panel.position.set(1.65, -0.01, 0); sat.add(panel);
  for (let q = 1; q < 6; q++) { const ln = X.box(0.012, 0.03, 0.62, "#cbd5e1", { m: 0.8 }); ln.position.set(0.7 + q * 0.32, -0.012, 0); sat.add(ln); }
  const ant = X.cyl(0.12, 0.02, 0.1, "#e5e7eb", { m: 0.6, seg: 16 }); ant.position.set(-0.22, -0.62, -0.28); sat.add(ant);
  const fanGeo = new T.BufferGeometry(); fanGeo.setAttribute("position", new T.BufferAttribute(new Float32Array([0, 0, 0, -0.5, -1, 0, 0.5, -1, 0]), 3)); fanGeo.computeVertexNormals();
  const fan = new T.Mesh(fanGeo, basic(X, { c: "#fde047", op: 0.16, side: true })); X.g.add(fan);
  const scanL = X.box(TS, 0.012, 0.07, "#fde047", { e: "#fde047", ei: 1.2 }); X.g.add(scanL);
  const satL = X.label(o.satName || "Landsat 8", sat);
  // хээрийн спектрорадиометр, цагаан жишиг самбар
  const SPX = o.spx ?? 5.3, SPZ = 1.3, spec = new T.Group(); X.add(spec, SPX, 0, SPZ);
  const panelW = X.box(0.5, 0.04, 0.5, "#ffffff", { r: 0.95, e: "#ffffff", ei: 0.12 }); panelW.position.set(0.55, 0.32, 0.2); spec.add(panelW); X.tag(panelW, "Цагаан жишиг самбар (Spectralon, ρ ≈ 0.99) — радиометрийг тохируулна");
  const pst = X.box(0.08, 0.32, 0.08, "#475569"); pst.position.set(0.55, 0, 0.2); spec.add(pst);
  const tp = tripod(X, 1.25, "#475569"); spec.add(tp);
  const gun = X.cyl(0.035, 0.05, 0.32, "#1f2937", { m: 0.4, seg: 12 }); gun.position.set(0, 1.25, 0); gun.rotation.z = -2.2; spec.add(gun);
  const box = X.rbox(0.46, 0.34, 0.22, 0.04, "#1f2937", { r: 0.5 }); box.position.set(-0.5, 0, 0.35); spec.add(box); X.tag(box, "Хээрийн спектрорадиометр (350–2500 нм, 3–10 нм) — шилэн кабелийн гар төхөөрөмжтэй");
  spec.add(X.tube([[-0.42, 0.3, 0.35], [-0.2, 0.7, 0.2], [0, 1.2, 0.02]], 0.012, "#f97316"));
  const lap = X.box(0.4, 0.025, 0.28, "#334155"); lap.position.set(-0.5, 0.34, 0.35); spec.add(lap);
  const lsc = X.box(0.4, 0.26, 0.015, "#0f172a"); lsc.position.set(-0.5, 0.36, 0.22); lsc.rotation.x = -0.25; spec.add(lsc);
  X.tag(spec, "Хээрийн спектрорадиометр штатив дээр: эхлээд цагаан самбар, дараа нь объектыг хэмжиж ρ = L_объект/L_самбар");
  // курсор
  const pin = new T.Group(); X.g.add(pin); const pinR = X.cyl(0.018, 0.018, 0.55, "#e11d48", { seg: 8 }); pin.add(pinR); const pinH = X.sphere(0.07, "#e11d48", { seg: 12 }); pinH.position.y = 0.55; pin.add(pinH);
  const ring = new T.Mesh(new T.RingGeometry(0.06, 0.1, 20), basic(X, { c: "#e11d48", side: true })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; pin.add(ring);
  let onPick = null;
  const PG = 32; pickGrid(X, X.g, TS, TS, PG, PG, Y0 + TH + 0.05, "Зургийн пиксел — курсор тавих", (i, j) => onPick && onPick(Math.floor((i + 0.5) * N / PG), Math.floor((j + 0.5) * N / PG))).position.set(TX, 0, TZ);
  let sweep = 0;
  const R = {
    TS, TX, TZ, Y0, TH, tile, oc, octx, img, sat, satL, spec,
    setG(g) { G = g; tile.setH((u, v) => { const i = Math.min(N - 1, Math.floor(u * N)), j = Math.min(N - 1, Math.floor(v * N)); return (G.elev[j * N + i] - G.z0) / ((G.z1 - G.z0) || 1) * TH; }); },
    // rgbFn(k, out[3]) → 0–255; overFn(ctx, s) — дээр нь зурах
    paint(rgbFn, overFn) { const d = img.data, o3 = [0, 0, 0]; for (let k = 0; k < N * N; k++) { rgbFn(k, o3); d[k * 4] = o3[0]; d[k * 4 + 1] = o3[1]; d[k * 4 + 2] = o3[2]; d[k * 4 + 3] = 255; } octx.putImageData(img, 0, 0); tile.ctx.drawImage(oc, 0, 0, 512, 512); if (overFn) overFn(tile.ctx, 512 / N); tile.refresh(); },
    blit(src, x0, w) { tile.ctx.drawImage(src, x0, 0, w, N, x0 * 512 / N, 0, w * 512 / N, 512); },
    pinAt(i, j) { pin.visible = i >= 0; if (i < 0) return; pin.position.set(TX - TS / 2 + (i + 0.5) * TS / N, hAt(i, j), TZ - TS / 2 + (j + 0.5) * TS / N); },
    onPick(fn) { onPick = fn; }, hAt, xz: (i, j) => [TX - TS / 2 + (i + 0.5) * TS / N, TZ - TS / 2 + (j + 0.5) * TS / N],
    sweepStart() { sweep = 0.001; }, sweeping: () => sweep > 0 && sweep < 1,
    tick(dt, t) {
      const per = 16, ph = ((t / per) % 1), z = lerp(TZ - TS / 2 - 3, TZ + TS / 2 + 3, ph), h = 4.6;
      sat.position.set(TX, h, z); sat.rotation.set(0, 0, Math.sin(t * 0.4) * 0.03);
      let sz = z; if (sweep > 0 && sweep < 1) { sweep = Math.min(1, sweep + dt / 1.6); sz = lerp(TZ - TS / 2, TZ + TS / 2, sweep); }
      const over = Math.abs(sz - TZ) < TS / 2, top = Y0 + TH + 0.02;
      fan.visible = scanL.visible = over;
      if (over) { fan.position.set(TX, h - 0.68, z); const dy = h - 0.68 - top, ang = Math.atan2(sz - z, dy); fan.scale.set(TS * 1.04, dy / Math.cos(ang), 1); fan.rotation.set(-ang, 0, 0); scanL.position.set(TX, top, sz); }
      pinH.position.y = 0.55 + Math.sin(t * 3) * 0.03;
    },
  };
  return R;
}
const wlSer = (sen, b) => sen.wl.map((w, q) => [w, +b[q].toFixed(4)]);

function rsMain(X) {
  const N = RSN, N2 = N * N;
  const PROBE_C = ["#2563eb", "#16a34a", "#ca8a04", "#dc2626", "#7c3aed", "#0891b2", "#db2777", "#475569"];
  const COMP = { tc: ["Жинхэнэ өнгө 4-3-2", [3, 2, 1]], fc: ["Хуурамч өнгө (IR) 5-4-3", [4, 3, 2]], ag: ["Хөдөө аж ахуй 6-5-2", [5, 4, 1]], ur: ["Хот суурин 7-6-4", [6, 5, 3]], cu: ["Дурын (R-G-B сонголт)", null] };
  const rig = rsRig(X, { tag: "Газрын хавтан (DEM) дээр хиймэл дагуулын зураг — хослол эсвэл индексийн өнгөний шатлал; товшиж курсор тавина" });
  const ov = X.overlay({ title: "Бүсийн хослол (R-G-B) ба курсорын спектр", w: 300, h: 220 });
  const lbl = X.label("", [rig.TX, rig.Y0 + rig.TH + 0.9, rig.TZ - rig.TS / 2], { cls: "big" });
  let G = null, P = null, idxA = null, idxK = "", disp = "comp", cur = [64, 64], probes = [], mask = null, maskA = 0, stats = null, gk = "", autoI = 0, lastTap = false;
  const sen = () => SENS[X.p.sens];
  const bnd = (q) => `${sen().b[q]} (${sen().wl[q]} нм)`;
  function gen() {
    const key = `${X.p.scn}|${X.p.sens}|${X.p.season}`;
    if (key !== gk) { G = rsGen(RSC[X.p.scn], { sensor: X.p.sens, season: X.p.season, seed: strSeed(key) % 100000 + 11 }); gk = key; rig.setG(G); idxA = null; idxK = ""; mask = null; probes = []; }
    P = rsRho(G, X.p.atm === "dos");
  }
  const rgbB = () => [+X.p.rb, +X.p.gb, +X.p.bb];
  function paintComp() {
    const B = rgbB(), st = B.map((q) => rsStretch(P, q));
    rig.paint((k, o) => { for (let c = 0; c < 3; c++) o[c] = clamp((P.R[B[c] * N2 + k] - st[c][0]) / ((st[c][1] - st[c][0]) || 1), 0, 1) * 255; }, drawCursor);
  }
  function paintIdx() {
    const I = IDX[X.p.idx];
    rig.paint((k, o) => { const t = I.lo === -1 ? idxA[k] : idxA[k]; const c = ramp(I.ramp, I.lo === -1 ? t : (t - I.lo) / (I.hi - I.lo)); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }, drawCursor);
  }
  function paintMask() {
    const I = IDX[X.p.idx], mc = hex2rgb(I.c), st = rsStretch(P, 3);
    rig.paint((k, o) => { if (mask[k]) { o[0] = mc[0]; o[1] = mc[1]; o[2] = mc[2]; return; } const g = clamp((P.R[3 * N2 + k] - st[0]) / ((st[1] - st[0]) || 1), 0, 1) * 200 + 30; o[0] = o[1] = o[2] = g; }, drawCursor);
  }
  function drawCursor(c, s) { c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.strokeRect(cur[0] * s - 6, cur[1] * s - 6, s + 12, s + 12); c.strokeStyle = "#e11d48"; c.lineWidth = 2; c.strokeRect(cur[0] * s - 5, cur[1] * s - 5, s + 10, s + 10);
    probes.forEach((p) => { c.fillStyle = p.c; c.beginPath(); c.arc((p.i + 0.5) * s, (p.j + 0.5) * s, 5, 0, TAU); c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 1.5; c.stroke(); }); }
  function paint() { if (disp === "idx" && idxA) paintIdx(); else if (disp === "mask" && mask) paintMask(); else paintComp(); rig.pinAt(cur[0], cur[1]); drawOv(); }
  const thrV = () => X.p.idx === "lst" ? +X.p.thr * 50 : +X.p.thr;
  function compIdx() { idxA = rsIndex(G, P, X.p.idx); idxK = X.p.idx; let s = 0, n = 0; const nd = X.p.idx === "ndvi" ? idxA : rsIndex(G, P, "ndvi"); for (let k = 0; k < N2; k++) { s += nd[k]; n++; } stats = { ndviM: s / n }; }
  function threshold() { const t = thrV(); mask = new Uint8Array(N2); let n = 0; for (let k = 0; k < N2; k++) if (idxA[k] > t) { mask[k] = 1; n++; } maskA = n * G.res * G.res / 1e6; return n; }
  const curK = () => cur[1] * N + cur[0];
  function pixInfo(k) {
    const b = bandsAt(P, k, new Float32Array(7)), I = (key) => IDX[key].fn(b);
    return { b, dn: Array.from({ length: 7 }, (_, q) => G.dn[q * N2 + k]), ndvi: I("ndvi"), ndwi: I("ndwi"), ndbi: I("ndbi"), savi: I("savi"), ndsi: I("ndsi"), mndwi: I("mndwi"), lst: rsLst(G, k, I("ndvi")), cls: G.tr[k] };
  }
  // курсоргүй үед дараагийн ангиллын цэвэр пикселийг сонгоно
  function autoCursor() {
    const present = [0, 1, 2, 3, 4, 5].filter((c) => { for (let k = 0; k < N2; k += 7) if (G.tr[k] === c && G.fr[k * 6 + c] > 0.99) return true; return false; });
    const c = present[autoI++ % present.length], r = rng(autoI * 31 + 5);
    for (let t = 0; t < 4000; t++) { const i = 3 + Math.floor(r() * (N - 6)), j = 3 + Math.floor(r() * (N - 6)), k = j * N + i; if (G.tr[k] === c && G.fr[k * 6 + c] > 0.99) { cur = [i, j]; return; } }
  }
  function probe() {
    if (!lastTap) autoCursor(); lastTap = false;
    const k = curK(), p = pixInfo(k);
    probes = probes.filter((q) => q.cls !== p.cls || q.i !== cur[0]);
    probes.push({ i: cur[0], j: cur[1], cls: p.cls, n: `${LCL[p.cls][0]} (${cur[0]},${cur[1]})`, b: Array.from(p.b), c: PROBE_C[probes.length % PROBE_C.length] });
    if (probes.length > 7) probes.shift();
    probes.forEach((q, i) => (q.c = PROBE_C[i % PROBE_C.length]));
    X.setParam("chartv", "spec"); chart(); paint(); if (probes.length >= 3) X.step(2);
    X.note(`${LCL[p.cls][0]}: ρ(R) = ${p.b[3].toFixed(3)}, ρ(NIR) = ${p.b[4].toFixed(3)}, ρ(SWIR1) = ${p.b[5].toFixed(3)} → NDVI ${nfs(p.ndvi, 2)}`);
  }
  function chart() {
    if (X.p.chartv === "hist" && idxA) {
      const I = IDX[X.p.idx], lo = I.lo, hi = I.hi, nb = 50, h = new Array(nb).fill(0); for (let k = 0; k < N2; k++) h[clamp(Math.floor((idxA[k] - lo) / (hi - lo) * nb), 0, nb - 1)]++;
      X.chartCfg({ x: `${I.n}${X.p.idx === "lst" ? ", °C" : ""}`, y: "Пикселийн тоо", type: "line", series: [{ n: `${I.n}-ийн гистограмм`, c: I.c }], xr: [lo, hi], yr: null, lines: [{ x: thrV(), n: "босго", c: "#e11d48" }] });
      X.bars(null); X.plotSet(0, h.map((v, i) => [+(lo + (i + 0.5) * (hi - lo) / nb).toFixed(3), v]));
    } else {
      X.chartCfg({ x: "Долгионы урт, нм", y: "Ойлт ρ", type: "both", series: probes.map((p) => ({ n: p.n, c: p.c })), xr: [400, 2300], yr: [0, X.p.season === "feb" ? 1 : 0.55], lines: [{ x: 700, n: "улаан ирмэг", c: "#94a3b8" }] });
      X.bars(null); probes.forEach((p, i) => X.plotSet(i, wlSer(sen(), p.b)));
    }
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, B = rgbB(), s = sen(); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    ["R", "G", "B"].forEach((ch, i) => { const col = ["#ef4444", "#22c55e", "#3b82f6"][i]; c.fillStyle = col; rr(c, 10, 10 + i * 24, 22, 20, 4); c.fill(); txt(c, ch, 21, 20 + i * 24, { f: F(12, 800), c: "#fff", a: "center" }); txt(c, `← ${s.b[B[i]]}  ${s.wl[B[i]]} нм`, 40, 20 + i * 24, { f: FM(12, 700), c: "#e2e8f0" }); });
    txt(c, COMP[X.p.comp][0], W - 10, 20, { f: F(11, 800), c: "#fde68a", a: "right" });
    txt(c, X.p.atm === "dos" ? "DOS засвар ✓" : "TOA (засваргүй)", W - 10, 40, { f: F(11, 700), c: X.p.atm === "dos" ? "#86efac" : "#fca5a5", a: "right" });
    const x0 = 34, x1 = W - 12, y0 = 92, y1 = H - 26, wx = (w) => x0 + (w - 400) / 1900 * (x1 - x0), ry = (r) => y1 - clamp(r / (X.p.season === "feb" ? 1 : 0.55), 0, 1) * (y1 - y0);
    c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    [[1350, 1450], [1800, 1950]].forEach(([a, b]) => { c.fillStyle = "rgba(148,163,184,.18)"; c.fillRect(wx(a), y0, wx(b) - wx(a), y1 - y0); });
    txt(c, "H₂O", wx(1400), y0 + 9, { f: F(9, 700), c: "#94a3b8", a: "center" });
    s.wl.forEach((w, q) => { const k = B.indexOf(q); c.fillStyle = k >= 0 ? ["#ef4444", "#22c55e", "#3b82f6"][k] : "#475569"; c.fillRect(wx(w) - 3, y1 - 6, 6, 6); txt(c, s.b[q], wx(w), y1 + 10, { f: F(9, 700), c: "#94a3b8", a: "center" }); });
    if (G && P) { const p = pixInfo(curK()); c.strokeStyle = "#fbbf24"; c.lineWidth = 2; c.beginPath(); s.wl.forEach((w, q) => (q ? c.lineTo(wx(w), ry(p.b[q])) : c.moveTo(wx(w), ry(p.b[q])))); c.stroke(); s.wl.forEach((w, q) => { c.fillStyle = "#fbbf24"; c.beginPath(); c.arc(wx(w), ry(p.b[q]), 2.5, 0, TAU); c.fill(); });
      txt(c, `(${cur[0]},${cur[1]}) ${LCL[p.cls][0]} · NDVI ${nfs(p.ndvi, 2)}`, x0 + 4, y0 + 10, { f: F(11, 700), c: "#fde68a" }); }
    txt(c, "ρ", 12, (y0 + y1) / 2, { f: F(12, 800), c: "#94a3b8" });
  }
  function product() { const I = IDX[X.p.idx]; return disp === "idx" ? `${I.n} = ${I.f}` : disp === "mask" ? `${I.n} > ${nf(thrV(), 2)} → ${nf(maskA, 2)} км²` : COMP[X.p.comp][0]; }
  function setComp(k) { const c = COMP[k][1]; if (c) { X.setParam("rb", String(c[0])); X.setParam("gb", String(c[1])); X.setParam("bb", String(c[2])); } }
  const bandOpts = () => [0, 1, 2, 3, 4, 5, 6].map((q) => [String(q), `${SENS.l8.b[q]} / ${SENS.s2.b[q]} · ${SENS.l8.wl[q]} нм`]);

  const I = {
    title: "Зайнаас тандан судлал: олон бүсийн хиймэл дагуулын зураг, спектрийн шинж, индексүүд (NDVI, NDWI, NDBI), гадаргын температур",
    goal: "Landsat 8/9 (эсвэл Sentinel-2) зургийн бүсүүдийг хослуулан <b>жинхэнэ ба хуурамч өнгөт зураг</b> гаргаж, ус, ой, хээр, тариалан, хот суурин, элс, цасны <b>спектрийн ойлтын муруй</b>-г харьцуулах; DN-ийг ойлтын коэффициентэд шилжүүлж <b>NDVI, NDWI, NDBI, SAVI</b>-г тооцоолон босго утгаар ангилж талбайг гаргах; дулааны сувгаар гадаргын температурыг тодорхойлох.",
    kit: ["Зураг боловсруулах программ", "Landsat 8 OLI/TIRS (30 м; 11 бүс), Sentinel-2 MSI (10–20 м) зураг, метадата (MTL)", "Хээрийн спектрорадиометр (350–2500 нм), цагаан жишиг самбар", "Гар GPS"],
    theory: "<p><b>DN → ойлт (TOA):</b> <b>ρ = (M<sub>ρ</sub>·Q<sub>cal</sub> + A<sub>ρ</sub>)/sin θ<sub>SE</sub></b> (MTL: M<sub>ρ</sub> = 2·10<sup>−5</sup>, A<sub>ρ</sub> = −0.1; θ<sub>SE</sub> — нарны өндөр). Атмосферийн засвар <b>DOS</b> (бараан объектыг хасах): бүс бүрийн хамгийн бараан пикселийн (гүн ус, сүүдэр) утгаас 1 %-ийн ойлтыг үлдээж хасна — замын цацрал цэнхэр бүсэд хамгийн их.</p>" +
      "<p><b>Дулааны суваг (B10):</b> L = M<sub>L</sub>·Q + A<sub>L</sub> (3.342·10<sup>−4</sup>, 0.1); гэрэлтэлтийн температур <b>T = K<sub>2</sub>/ln(K<sub>1</sub>/L + 1)</b> (K<sub>1</sub> = 774.89, K<sub>2</sub> = 1321.08); <b>LST = T/(1 + (λT/ρ<sub>c</sub>)·ln ε)</b>, λ = 10.895 мкм, ρ<sub>c</sub> = 1.438·10<sup>−2</sup> м·К; ε-ийг NDVI-аас (босгын арга: хөрс 0.973, ургамал 0.99, P<sub>v</sub> = ((NDVI − 0.2)/0.3)²).</p>" +
      "<p><b>Индексүүд:</b> <b>NDVI = (NIR − R)/(NIR + R)</b> (ус &lt; 0, нүцгэн 0.05–0.15, хээр 0.2–0.4, ой/тариалан 0.5–0.9); <b>NDWI = (G − NIR)/(G + NIR)</b>; <b>MNDWI</b> = (G − SWIR1)/(G + SWIR1); <b>NDBI = (SWIR1 − NIR)/(SWIR1 + NIR)</b>; <b>SAVI = (1 + L)(NIR − R)/(NIR + R + L)</b>, L = 0.5; <b>NDSI = (G − SWIR1)/(G + SWIR1) &gt; 0.4</b> — цас (томьёо нь MNDWI-тэй ижил, босго нь өөр).</p>" +
      "<p><b>Хослол (R-G-B):</b> жинхэнэ өнгө 4-3-2, хуурамч өнгө (IR) 5-4-3 — ургамал улаан, хөдөө аж ахуй 6-5-2, хот суурин 7-6-4. Ногоон ургамлын <b>улаан ирмэг</b> ≈ 700 нм (хлорофилл улааныг шингээж, навчны бүтэц NIR-ийг ойлгоно); усны шингээлтийн зурвас 1400, 1900 нм. <b>Талбай = пикселийн тоо × 900 м²</b> (Landsat; Sentinel-2 — 100 м²).</p>",
    safety: "Хээрийн спектрийн хэмжилтэд нарны хамгаалалт, ус; ганцаараа алслагдсан газар явахгүй; компьютерын ажлын горим.",
    steps: ["Зургийг нээж бүсүүдийн гистограммыг харна", "Жинхэнэ ба хуурамч өнгөт хослол гаргаж объектуудыг танина", "Объект бүр дээр спектрийн муруй авч харьцуулна", "DN-ийг ойлтод шилжүүлж NDVI, NDWI, NDBI-г тооцоолно", "Босго утга тавьж ургамал, ус, барилгажсан талбайг гаргана", "Дулааны сувгаар гадаргын температурын зураг гаргана"],
    params: [
      { k: "scn", n: "Зураг (талбай)", opts: Object.entries(RSC).map(([k, v]) => [k, v.n]), v: "ub" },
      { k: "sens", n: "Мэдрэгч", opts: [["l8", "Landsat 8 (30 м)"], ["s2", "Sentinel-2 (10 м)"]], v: "l8" },
      { k: "season", n: "Улирал", opts: [["jul", "7-р сар"], ["oct", "10-р сар"], ["feb", "2-р сар"]], v: "jul" },
      { k: "comp", n: "Хослол", opts: Object.entries(COMP).map(([k, v]) => [k, v[0]]), v: "tc" },
      { k: "rb", n: "R суваг", opts: bandOpts(), v: "3" }, { k: "gb", n: "G суваг", opts: bandOpts(), v: "2" }, { k: "bb", n: "B суваг", opts: bandOpts(), v: "1" },
      { k: "idx", n: "Индекс", opts: [["ndvi", "NDVI"], ["ndwi", "NDWI"], ["mndwi", "MNDWI"], ["ndbi", "NDBI"], ["savi", "SAVI"], ["ndsi", "NDSI"], ["lst", "LST (гадаргын температур)"]], v: "ndvi" },
      { k: "thr", n: "Босго (LST: × 50 °C)", min: -1, max: 1, step: 0.01, v: 0.3 },
      { k: "atm", n: "Атмосферийн засвар", opts: [["none", "Засваргүй (TOA)"], ["dos", "DOS (бараан объект хасах)"]], v: "none" },
      { k: "chartv", n: "График", opts: [["spec", "Спектрийн муруйнууд"], ["hist", "Индексийн гистограмм + босго"]], v: "spec" },
    ],
    actions: [{ k: "comp", n: "Хослол харуулах", pri: true, icon: "play" }, { k: "probe", n: "Пикселийн спектр" }, { k: "idx", n: "Индекс тооцоолох" }, { k: "thr", n: "Босго → талбай" }, { k: "rec", n: "Бүртгэх" }],
    chart: { x: "Долгионы урт, нм", y: "Ойлт ρ", type: "both" },
    cols: ["Объект", "B2", "B3", "B4", "B5", "B6", "B7", "NDVI", "NDWI", "NDBI"],
    view: { pos: [-0.6, 9.2, 9.4], target: [0.2, 1.4, 0] },
    reset() { disp = "comp"; probes = []; mask = null; idxA = null; stats = null; autoI = 0; cur = [64, 64]; lastTap = false; X.clearRows(); X.result(null); gk = ""; gen(); compIdx(); idxA = null; paint(); chart(); X.step(0); },
    onParam(k, v) {
      if (k === "comp") { setComp(v); disp = "comp"; paint(); return; }
      if (k === "rb" || k === "gb" || k === "bb") { X.setParam("comp", "cu"); disp = "comp"; paint(); return; }
      if (k === "chartv") { chart(); return; }
      if (k === "thr") { if (idxA && mask) { threshold(); paint(); } chart(); return; }
      if (k === "idx") { if (idxA) { compIdx(); disp = "idx"; mask = null; paint(); chart(); } return; }
      if (k === "sens") { rig.satL.set(v === "s2" ? "Sentinel-2" : "Landsat 8"); }
      gen(); if (idxA) compIdx(); if (mask) threshold(); probes = probes.map((p) => ({ ...p, b: Array.from(bandsAt(P, p.j * N + p.i, new Float32Array(7))) })); paint(); chart();
      if (k === "atm") X.note(v === "dos" ? `DOS: бараан объектын утга хасагдлаа — B1 ${nf(P.dark[0], 3)}, B2 ${nf(P.dark[1], 3)}, B4 ${nf(P.dark[3], 3)}, B5 ${nf(P.dark[4], 3)}` : "TOA ойлт: замын цацрал (манан) цэнхэр бүсийг өсгөсөн хэвээр");
    },
    onAction(k) {
      if (k === "comp") { disp = "comp"; rig.sweepStart(); paint(); X.step(0); if (X.p.comp !== "tc") X.step(1); X.note(`${COMP[X.p.comp][0]}: R ← ${bnd(+X.p.rb)}, G ← ${bnd(+X.p.gb)}, B ← ${bnd(+X.p.bb)}` + (X.p.comp === "fc" ? " — ургамал улаан (NIR-ийн өндөр ойлт)" : "")); }
      else if (k === "probe") probe();
      else if (k === "idx") { compIdx(); disp = "idx"; mask = null; rig.sweepStart(); paint(); X.step(3); if (X.p.idx === "lst") X.step(5); if (X.p.chartv === "hist") chart(); const p = pixInfo(curK()); X.note(X.p.idx === "lst" ? `LST (курсор) = ${nf(p.lst, 1)} °C; дундаж NDVI ${nfs(stats.ndviM, 3)}` : `${IDX[X.p.idx].n} = ${IDX[X.p.idx].f}; дундаж NDVI ${nfs(stats.ndviM, 3)}`); }
      else if (k === "thr") {
        if (!idxA || idxK !== X.p.idx) compIdx(); const n = threshold(); disp = "mask"; paint(); X.setParam("chartv", "hist"); chart(); X.step(4); if (X.p.idx === "lst") X.step(5);
        const I = IDX[X.p.idx]; let ok = 0, tot = 0; const tc = { ndvi: [1, 2, 3], savi: [1, 2, 3], ndwi: [0], mndwi: [0], ndbi: [4], ndsi: [], lst: [4, 5] }[X.p.idx] || [];
        for (let q = 0; q < N2; q++) if (mask[q]) { tot++; if (tc.includes(G.tr[q])) ok++; }
        X.result(`<b>${I.n} &gt; ${nf(thrV(), 2)}${X.p.idx === "lst" ? " °C" : ""}</b>: ${ni(n)} пиксел × ${G.res}² м² = <b>${nf(maskA, 2)} км²</b> (${nf(n / N2 * 100, 1)} %). ` + (tc.length ? `Үнэн газрын бүрхэвчтэй давхцал: ${nf(tot ? ok / tot * 100 : 0, 0)} % нь ${tc.map((c) => LCL[c][0].toLowerCase()).join("/")}. ` : "") + `Улирал: ${G.sea.n}, нарны өндөр ${G.el}°. Ургамал улаанд бараан, ойрын улаан туяанд тод — энэ ганц ялгаа (NDVI) Монголын бэлчээрийн ургацыг хянадаг; гэхдээ бүх улирал, хөрсөнд тохирох нэг босго байхгүй.`);
      }
      else if (k === "rec") { const p = pixInfo(curK()); X.row([`${LCL[p.cls][0]} (${cur[0]},${cur[1]})`, ...[1, 2, 3, 4, 5, 6].map((q) => +p.b[q].toFixed(4)), +p.ndvi.toFixed(3), +p.ndwi.toFixed(3), +p.ndbi.toFixed(3)]); }
    },
    tick(dt, t) { rig.tick(dt, t); if (gt(dt)) setL(lbl, `${X.p.sens === "s2" ? "Sentinel-2" : "Landsat 8"} · ${SEAS[X.p.season].n} · ${product()}`); },
    read() {
      if (!G || !P) return [];
      const p = pixInfo(curK());
      return [["Курсор (багана, мөр)", `${cur[0]}, ${cur[1]} · ${LCL[p.cls][0]}`], ["DN B2…B7", p.dn.slice(1).join(" ")], ["ρ B2…B7", Array.from(p.b.slice(1)).map((v) => v.toFixed(3)).join(" ")],
        ["NDVI / NDWI / NDBI", `${nfs(p.ndvi, 2)} / ${nfs(p.ndwi, 2)} / ${nfs(p.ndbi, 2)}`], ["SAVI / NDSI", `${nfs(p.savi, 2)} / ${nfs(p.ndsi, 2)}`], ["LST (курсор)", nf(p.lst, 1), "°C"],
        ["Босгоос дээш талбай", mask ? nf(maskA, 2) : "—", mask ? "км²" : ""], ["Дундаж NDVI", stats ? nfs(stats.ndviM, 3) : "—"], ["Нарны өндөр θSE", String(G.el), "°"], ["Пиксел", `${G.res} × ${G.res}`, "м"]];
    },
    busy: () => rig.sweeping(),
    snap: () => ({ cur, disp, pr: probes.map((p) => [p.i, p.j]) }),
    load(s) {
      if (!s) return; if (Array.isArray(s.cur)) cur = [clamp(+s.cur[0] | 0, 0, N - 1), clamp(+s.cur[1] | 0, 0, N - 1)];
      gen(); if (s.disp === "idx" || s.disp === "mask") { compIdx(); disp = s.disp; if (s.disp === "mask") threshold(); } else disp = "comp";
      probes = (Array.isArray(s.pr) ? s.pr.slice(-7) : []).map(([i, j], q) => { i = clamp(+i | 0, 0, N - 1); j = clamp(+j | 0, 0, N - 1); const k = j * N + i; return { i, j, cls: G.tr[k], n: `${LCL[G.tr[k]][0]} (${i},${j})`, b: Array.from(bandsAt(P, k, new Float32Array(7))), c: PROBE_C[q % PROBE_C.length] }; });
      paint(); chart();
    },
  };
  rig.onPick((i, j) => { cur = [i, j]; lastTap = true; paint(); });
  const gt = gate(6);
  return I;
}

/* ---- land.rs:change — хоёр хугацааны зураг: PIF нормчлол, ΔNDVI, μ ± kσ босго, from–to матриц ---- */
// мониторингийн хувилбарууд: T1 (2000) ба T2 (2024) газрын бүрхэвч
const lakeS = (rr0) => ({ haze: 1.0, snow: 0.4, z: (u, v) => 1180 + 30 * fbm(u * 4, v * 4, 23, 3) - 12 * Math.max(0, 1 - (((u - 0.5) / 0.3) ** 2 + ((v - 0.5) / 0.22) ** 2)),
  c(u, v) { const r = ((u - 0.5) / 0.27) ** 2 + ((v - 0.5) / 0.19) ** 2, n = fbm(u * 20, v * 20, 29, 3); if (r < rr0 * (1 + 0.2 * (n - 0.5))) return 0; if (r < 1.0) return n > 0.62 ? 2 : 5; if (fbm(u * 6, v * 6, 31, 3) > 0.58) return 2; if (Math.hypot(u - 0.86, v - 0.2) < 0.03) return 7; return n > 0.55 ? 5 : 2; } });
const pastS = (deg) => ({ haze: 0.8, snow: 0.8, z: RSC.ugii.z, c(u, v) { const n = fbm(u * 22, v * 22, 37, 3); if (dseg(u, v, 0, 0.62, 1, 0.55) < 0.006) return 0; if (dseg(u, v, 0, 0.62, 1, 0.55) < 0.02 && n > 0.45) return 1;
  if (deg) for (const [a, b, r0] of [[0.25, 0.25, 0.09], [0.68, 0.3, 0.11], [0.4, 0.78, 0.1], [0.82, 0.8, 0.08]]) { const d = Math.hypot(u - a, v - b); if (d < r0 * (0.75 + 0.5 * n)) return d < r0 * 0.45 ? 5 : 8; }
  if (Math.hypot(u - 0.55, v - 0.5) < 0.03) return 7; return 2; } });
const mineS = (t2) => ({ haze: 1.1, snow: 0.4, z: (u, v) => { let z = 1200 + 40 * fbm(u * 4, v * 4, 41, 3); if (t2) { const rp = ((u - 0.5) / 0.16) ** 2 + ((v - 0.45) / 0.11) ** 2, d1 = ((u - 0.8) / 0.1) ** 2 + ((v - 0.35) / 0.13) ** 2, d2 = ((u - 0.25) / 0.12) ** 2 + ((v - 0.7) / 0.08) ** 2; z += -140 * Math.max(0, 1 - rp) ** 0.7 + 50 * Math.max(0, 1 - d1) ** 0.6 + 40 * Math.max(0, 1 - d2) ** 0.6; } return z; },
  c(u, v) { const n = fbm(u * 22, v * 22, 43, 3); if (Math.hypot(u - 0.1, v - 0.88) < 0.035) return 0; if (u > 0.82 && u < 0.92 && v > 0.78 && v < 0.86) return n > 0.35 ? 4 : 5; if (t2) { if (((u - 0.5) / 0.16) ** 2 + ((v - 0.45) / 0.11) ** 2 < 1) return 8; if (((u - 0.8) / 0.1) ** 2 + ((v - 0.35) / 0.13) ** 2 < 1) return 5;
    if (((u - 0.25) / 0.12) ** 2 + ((v - 0.7) / 0.08) ** 2 < 1) return u < 0.27 ? 2 : 5; if (Math.abs(v - 0.45 - 0.3 * (u - 0.5)) < 0.006 && u > 0.6) return 5; if (u > 0.12 && u < 0.2 && v > 0.15 && v < 0.24) return 4; }
    if (fbm(u * 7, v * 7, 47, 3) > 0.55) return 2; return n > 0.5 ? 5 : 2; } });
const gerS = (t2) => ({ haze: 1.7, snow: 0.9, z: RSC.ub.z, c(u, v) { const c = RSC.ub.c(u, v); const n = fbm(u * 26, v * 26, 11, 3);
  if (c === 7) { const lim = t2 ? 0.1 : 0.24, w = t2 ? 0.38 : 0.26; return v > lim && Math.abs(u - 0.52) < w ? 7 : 2; }
  if (t2 && c === 2 && v > 0.05 && v < 0.36 && Math.abs(u - 0.52) < 0.44 && n > 0.3) return 7;
  if (c === 4 && !t2 && Math.abs(u - 0.52) > 0.18) return 2; if (t2 && c === 1 && v < 0.14 && n < 0.6) return 7; return c; } });
const CHG = {
  ger: { n: "УБ-ын гэр хорооллын тэлэлт", t1: gerS(false), t2: gerS(true) },
  lake: { n: "Говийн нуур ширгэх", t1: lakeS(1.0), t2: lakeS(0.42) },
  past: { n: "Бэлчээрийн доройтол", t1: pastS(false), t2: pastS(true), vig2: 0.86 },
  mine: { n: "Ил уурхайн эвдэрсэн газар ба нөхөн сэргээлт", t1: mineS(false), t2: mineS(true) },
};
function rsChange(X) {
  const N = RSN, N2 = N * N, YRS = 24, PXHA = 0.09;
  const SCN = CHG;
  const rig = rsRig(X, { satName: "Landsat 5 TM (2000) ↔ Landsat 8 OLI (2024)", tag: "Газрын хавтан: хоёр хугацааны зураг (шилжүүлэх/анивчих), өөрчлөлтийн давхарга" });
  const ov = X.overlay({ title: "Өөрчлөлтийн матриц (from → to), га", w: 300, h: 236 });
  const lbl = X.label("", [rig.TX, rig.Y0 + rig.TH + 0.9, rig.TZ - rig.TS / 2], { cls: "big" });
  const curt2 = X.box(0.025, 0.9, rig.TS, "#fde047", { e: "#fde047", ei: 0.8 }); X.g.add(curt2);
  const cnv = [0, 1, 2, 3].map(() => canvas(N, N)); // T1, T2, ΔNDVI, өөрчлөлт
  let G1 = null, G2 = null, R1 = null, R2 = null, nd1 = null, nd2 = null, dN = null, st = null, chg = null, ft = null, pif = null, normed = false, gk = "", sw = 0.5, blink = 0, acc = null, trD = null;
  function gen() {
    const S = SCN[X.p.scn], key = `${X.p.scn}|${X.p.phen}|${X.p.mis}`;
    if (key !== gk) {
      const sd = strSeed(X.p.scn) % 9973;
      G1 = rsGen(S.t1, { season: "jul", seed: sd + 1, vseed: sd, hazeF: 0.8 });
      G2 = rsGen(S.t2, { season: X.p.phen === "sep" ? "sep" : "jul", seed: sd + 2, vseed: sd, shift: +X.p.mis, vigF: S.vig2 || 1, gain: [0.93, 0.012], hazeF: 1.25 });
      const g2t = rsGen(S.t2, { season: "jul", seed: sd + 2, vseed: sd, vigF: S.vig2 || 1 }); trD = { tr2: g2t.tr, nd2: g2t.ndS };
      gk = key; normed = false; pif = null; dN = null; chg = null; ft = null; acc = null; rig.setG(G2);
    }
    R1 = rsRho(G1, false); R2 = rsRho(G2, false); if (normed) normalise(true);
    nd1 = rsIndex(G1, R1, "ndvi"); nd2 = rsIndex(G2, R2, "ndvi");
  }
  // PIF: хоёр огноонд хоёуланд нь ус/суурин/нүцгэн, өөрчлөгдөөгүй пикселүүд → бүс бүрт T1 = a·T2 + b
  function normalise(quiet) {
    const idx = []; for (let k = 0; k < N2; k += 3) { const a = G1.tr[k], b = trD.tr2[k]; if (a === b && (a === 0 || a === 4 || a === 5) && G1.fr[k * 6 + a] > 0.99) idx.push(k); }
    if (idx.length < 20) { if (!quiet) X.note("Тогтвортой объект (PIF) хангалтгүй", true); return; }
    const co = [];
    // багасгасан гол тэнхлэгийн (RMA) регресс: a = σ₁/σ₂, b = μ₁ − a·μ₂ — хоёр огнооны шуугиан тэгш хэмтэй үед хазайлтгүй
    for (let q = 0; q < 7; q++) { const x = idx.map((k) => R2.R[q * N2 + k]), y = idx.map((k) => R1.R[q * N2 + k]), a = sdev(y) / (sdev(x) || 1), f = { a, b: mean(y) - a * mean(x) }; co.push(f); for (let k = 0; k < N2; k++) R2.R[q * N2 + k] = f.a * R2.R[q * N2 + k] + f.b; }
    pif = { n: idx.length, co }; normed = true;
  }
  function diff() {
    dN = new Float32Array(N2); let s = 0, s2 = 0; for (let k = 0; k < N2; k++) { const d = nd2[k] - nd1[k]; dN[k] = d; s += d; s2 += d * d; }
    const m = s / N2; st = { m, sd: Math.sqrt(Math.max(0, s2 / N2 - m * m)) };
  }
  function thresh() {
    const k0 = +X.p.k, lo = st.m - k0 * st.sd, hi = st.m + k0 * st.sd; chg = new Int8Array(N2); let nl = 0, ng = 0, tp = 0, fp = 0, real = 0;
    for (let k = 0; k < N2; k++) {
      chg[k] = dN[k] < lo ? -1 : dN[k] > hi ? 1 : 0; if (chg[k] < 0) nl++; else if (chg[k] > 0) ng++;
      const rd = trD.nd2[k] - G1.ndS[k], rc = Math.abs(rd) > 0.1 || trD.tr2[k] !== G1.tr[k]; if (rc) real++;
      if (chg[k]) { if (rc) tp++; else fp++; }
    }
    acc = { lo, hi, nl, ng, tp, fp, real, ua: (tp / ((tp + fp) || 1)) * 100, pa: (tp / (real || 1)) * 100 };
  }
  // ангиллын дараах харьцуулалт: огноо бүрийг номын сангийн (тухайн огнооны) дундаж спектрээр хамгийн бага зайгаар ангилна
  function classify(G, R, trRef) {
    const mu = [...Array(6)].map(() => new Float64Array(7)), n = new Array(6).fill(0);
    for (let k = 0; k < N2; k += 2) { const c = trRef[k]; if (G.fr[k * 6 + c] < 0.99) continue; n[c]++; for (let q = 0; q < 7; q++) mu[c][q] += R.R[q * N2 + k]; }
    mu.forEach((m, c) => { if (n[c]) for (let q = 0; q < 7; q++) m[q] /= n[c]; });
    const out = new Uint8Array(N2); for (let k = 0; k < N2; k++) { let bc = 0, bd = Infinity; for (let c = 0; c < 6; c++) { if (!n[c]) continue; let d = 0; for (let q = 1; q < 7; q++) { const e = R.R[q * N2 + k] - mu[c][q]; d += e * e; } if (d < bd) { bd = d; bc = c; } } out[k] = bc; }
    return out;
  }
  function fromTo() {
    const c1 = classify(G1, R1, G1.tr), c2 = classify(G2, R2, trD.tr2), M = [...Array(6)].map(() => new Array(6).fill(0)), A1 = new Array(6).fill(0), A2 = new Array(6).fill(0);
    for (let k = 0; k < N2; k++) { M[c1[k]][c2[k]] += PXHA; A1[c1[k]] += PXHA; A2[c2[k]] += PXHA; }
    const rate = A1.map((a, i) => a > 0 && A2[i] > 0 ? Math.log(A2[i] / a) / YRS * 100 : NaN);
    ft = { M, A1, A2, rate, c1, c2 }; return ft;
  }
  const blitC = (i, fn) => { const [cv, c] = cnv[i], im = c.createImageData(N, N), d = im.data, o = [0, 0, 0]; for (let k = 0; k < N2; k++) { fn(k, o); d[k * 4] = o[0]; d[k * 4 + 1] = o[1]; d[k * 4 + 2] = o[2]; d[k * 4 + 3] = 255; } c.putImageData(im, 0, 0); };
  function prerender() {
    [[R1, 0], [R2, 1]].forEach(([P, i]) => { const st3 = [4, 3, 2].map((q) => rsStretch(R1, q)); blitC(i, (k, o) => { [4, 3, 2].forEach((q, c) => (o[c] = clamp((P.R[q * N2 + k] - st3[c][0]) / ((st3[c][1] - st3[c][0]) || 1), 0, 1) * 255)); }); });
    if (dN) blitC(2, (k, o) => { const c = ramp(RAMP_DIV, clamp(dN[k] / 0.5, -1, 1)); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; });
    if (chg) { const st3 = rsStretch(R2, 3); blitC(3, (k, o) => { if (chg[k] < 0) { o[0] = 220; o[1] = 38; o[2] = 38; return; } if (chg[k] > 0) { o[0] = 22; o[1] = 163; o[2] = 74; return; } const g = clamp((R2.R[3 * N2 + k] - st3[0]) / ((st3[1] - st3[0]) || 1), 0, 1) * 170 + 50; o[0] = o[1] = o[2] = g; }); }
  }
  function compose() {
    const v = X.p.view, tc = rig.tile.ctx;
    if (v === "t1" || v === "t2") tc.drawImage(cnv[v === "t1" ? 0 : 1][0], 0, 0, 512, 512);
    else if (v === "blink") tc.drawImage(cnv[blink % 2 ? 1 : 0][0], 0, 0, 512, 512);
    else if (v === "swipe") { const x = Math.round(sw * N); tc.drawImage(cnv[0][0], 0, 0, 512, 512); if (x < N) rig.blit(cnv[1][0], x, N - x); }
    else if (v === "dndvi") tc.drawImage(cnv[dN ? 2 : 1][0], 0, 0, 512, 512);
    else tc.drawImage(cnv[chg ? 3 : 1][0], 0, 0, 512, 512);
    rig.tile.refresh();
    const on = v === "swipe"; curt2.visible = on; if (on) curt2.position.set(rig.TX - rig.TS / 2 + sw * rig.TS, rig.Y0, rig.TZ);
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (!ft) { txt(c, "«From–to матриц» товчийг дарна", W / 2, H / 2, { f: F(12, 700), c: "#94a3b8", a: "center" }); return; }
    const cs = 38, x0 = 54, y0 = 30, ch = 26;
    txt(c, "T1 ↓  T2 →", 6, 14, { f: F(10, 800), c: "#93c5fd" });
    LCL.forEach(([n, col], i) => { txt(c, n.slice(0, 5), x0 + i * cs + cs / 2, y0 - 8, { f: F(9.5, 800), c: col === "#166534" ? "#4ade80" : col, a: "center" }); txt(c, n.slice(0, 6), x0 - 4, y0 + i * ch + ch / 2, { f: F(9.5, 800), c: col === "#166534" ? "#4ade80" : col, a: "right" }); });
    const mx = Math.max(...ft.M.flat());
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const v = ft.M[i][j]; c.fillStyle = i === j ? `rgba(148,163,184,${0.15 + 0.5 * v / mx})` : `rgba(239,68,68,${Math.min(0.9, 0.08 + 3 * v / mx)})`; c.fillRect(x0 + j * cs + 1, y0 + i * ch + 1, cs - 2, ch - 2); if (v >= 0.5) txt(c, v >= 100 ? ni(v) : nf(v, 0), x0 + j * cs + cs / 2, y0 + i * ch + ch / 2, { f: FM(9.5, 700), c: "#f8fafc", a: "center" }); }
    txt(c, `T1 = 2000, T2 = 2024 (t = ${YRS} жил); 1 пиксел = 0.09 га`, 8, H - 12, { f: F(10, 700), c: "#cbd5e1" });
  }
  function chart() {
    if (X.p.chartv === "hist" && dN) {
      const lo = -0.8, hi = 0.8, nb = 64, h = new Array(nb).fill(0); for (let k = 0; k < N2; k++) h[clamp(Math.floor((dN[k] - lo) / (hi - lo) * nb), 0, nb - 1)]++;
      const ln = [{ x: st.m, n: "μ", c: "#475569" }]; if (chg) ln.push({ x: acc.lo, n: "μ − kσ", c: "#dc2626" }, { x: acc.hi, n: "μ + kσ", c: "#16a34a" });
      X.chartCfg({ x: "ΔNDVI = NDVI₂ − NDVI₁", y: "Пикселийн тоо", type: "line", series: [{ n: "ΔNDVI-ийн гистограмм", c: "#7c3aed" }], xr: [lo, hi], yr: null, lines: ln }); X.bars(null);
      X.plotSet(0, h.map((v, i) => [+(lo + (i + 0.5) * (hi - lo) / nb).toFixed(3), v]));
    } else {
      X.chartCfg({ x: "Шилжилт (from → to)", y: "Талбай, га", type: "line", series: [], xr: null, yr: null, lines: [] });
      if (!ft) { X.bars([]); return; }
      const L = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i !== j && ft.M[i][j] >= 1) L.push([`${LCL[i][0].slice(0, 4)}→${LCL[j][0].slice(0, 4)}`, +ft.M[i][j].toFixed(1), LCL[j][1]]);
      X.bars(L.sort((a, b) => b[1] - a[1]).slice(0, 9));
    }
  }
  function full() { prerender(); compose(); drawOv(); chart(); }
  const area = (tr, c) => { let n = 0; for (let k = 0; k < N2; k++) if (tr[k] === c) n++; return n * PXHA; };
  function metrics() {
    const s = X.p.scn, c1 = ft ? ft.c1 : G1.tr, c2 = ft ? ft.c2 : trD.tr2;
    const o = { lake1: area(c1, 0) / 100, lake2: area(c2, 0) / 100, urb: (area(c2, 4) - area(c1, 4)) / 100 / YRS };
    let deg = 0, dist = 0, recl = 0; for (let k = 0; k < N2; k++) { if (c1[k] === 2 && (c2[k] === 5 || (chg && chg[k] < 0 && c2[k] === 2))) deg += PXHA; }
    if (s === "mine") { for (let k = 0; k < N2; k++) { const ch2 = trD.tr2[k], ch1 = G1.tr[k]; if (ch1 === 2 && ch2 === 5) dist += PXHA; } const d2 = (u, v) => ((u - 0.25) / 0.12) ** 2 + ((v - 0.7) / 0.08) ** 2; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, v = (j + 0.5) / N; if (d2(u, v) < 1 && u < 0.27 && c2[j * N + i] === 2) recl += PXHA; } }
    const dumpA = (() => { let n = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, v = (j + 0.5) / N; if (((u - 0.25) / 0.12) ** 2 + ((v - 0.7) / 0.08) ** 2 < 1) n++; } return n * PXHA; })();
    o.deg = deg; o.dist = dist; o.recl = s === "mine" ? recl / (dumpA || 1) * 100 : NaN; return o;
  }
  const I = {
    title: "Газрын мониторинг: хоёр хугацааны зургаар өөрчлөлт илрүүлэх — NDVI-ийн зөрүү, цөлжилт, нуурын хумигдал, хотын тэлэлт, уурхайн нөлөө",
    goal: "Нэг газар нутгийн давхцуулсан <b>T1 (≈2000) ба T2 (≈2024)</b> зургийг өөрчлөгдөөгүй объектоор (PIF) <b>радиометрийн нормчлол</b> хийж, <b>ΔNDVI = NDVI₂ − NDVI₁</b>-ийг μ ± k·σ босгоор алдагдал/нэмэгдэл болгон ялгах; ангиллын дараах харьцуулалтаар <b>from–to матриц</b> (га) ба жилийн хурдыг r = (1/t)·ln(A₂/A₁) тооцоолох; буруу давхцуулалт ба фенологийн зөрүү хуурамч өөрчлөлт хэрхэн үүсгэхийг шалгах.",
    kit: ["Зураг боловсруулах программ", "Landsat 5 TM (2000) ба Landsat 8 OLI (2024) зураг — ижил улирал, давхцуулсан", "Өөрчлөгдөөгүй объектын (PIF) дээж: гүн ус, барилгын дээвэр, хад чулуу", "Хээрийн шалгалтын цэгүүд, өндөр нарийвчлалтай зураг"],
    theory: "<p><b>Урьдчилсан боловсруулалт:</b> хоёр зургийг ≤ 0.5 пикселийн нарийвчлалтай давхцуулна; радиометрийн харьцангуй нормчлол — <b>PIF</b>: өөрчлөгдөөгүй пикселүүдээр бүс бүрт <b>ρ<sub>1</sub> = a·ρ<sub>2</sub> + b</b> шугаман регресс (мэдрэгч, атмосфер, нарны өнцгийн ялгааг арилгана).</p>" +
      "<p><b>Зургийн зөрүү:</b> <b>ΔNDVI = NDVI<sub>2</sub> − NDVI<sub>1</sub></b>; босго <b>μ ± k·σ</b> (k = 1–3): ΔNDVI &lt; μ − kσ — ургамлын алдагдал, &gt; μ + kσ — нэмэгдэл, бусад — өөрчлөлтгүй. k бага бол хуурамч өөрчлөлт (commission) өснө, их бол жинхэнэ өөрчлөлт алдагдана (omission).</p>" +
      "<p><b>Ангиллын дараах харьцуулалт:</b> огноо тус бүрийг ангилж <b>from–to матриц</b> (га) байгуулна — ангиллын алдаа үржигдэнэ (OA<sub>өөрчлөлт</sub> ≈ OA<sub>1</sub>·OA<sub>2</sub>). Жилийн хурд <b>r = (1/t)·ln(A<sub>2</sub>/A<sub>1</sub>)</b>.</p>" +
      "<p><b>Хуурамч өөрчлөлтийн эх үүсвэр:</b> буруу давхцуулалт (0.5–2 пиксел) — объектын захаар зурвас; фенологийн зөрүү (7-р сар ↔ 9-р сар) — бүх ургамлын NDVI буурч «алдагдал» мэт; үүл, сүүдэр, усны түвшний улирлын хэлбэлзэл.</p>",
    safety: "Компьютерын ажлын горим; хээрийн шалгалтад алслагдсан газар ганцаараа явахгүй, ус, холбооны хэрэгсэлтэй байх.",
    steps: ["Хоёр хугацааны зургийг нээж давхцлыг шалгана", "Өөрчлөгдөөгүй объектоор (PIF) радиометрийн нормчлол хийнэ", "ΔNDVI = NDVI₂ − NDVI₁-ийг тооцоолно", "μ ± k·σ босгоор алдагдал/нэмэгдлийг ялгана", "Хоёр огнооны ангиллыг харьцуулж from–to матриц гаргана", "Жилийн хурд, талбайг тайлагнаж хуурамч өөрчлөлтийн шалтгааныг тайлбарлана"],
    params: [
      { k: "scn", n: "Мониторингийн талбай", opts: Object.entries(SCN).map(([k, v]) => [k, v.n]), v: "ger" },
      { k: "k", n: "Босгын коэффициент k", u: "σ", min: 1, max: 3, step: 0.1, v: 2 },
      { k: "mis", n: "Буруу давхцуулалт", u: "пиксел", min: 0, max: 2, step: 0.25, v: 0 },
      { k: "phen", n: "T2-ийн улирал", opts: [["jul", "7-р сар (ижил улирал)"], ["sep", "9-р сар (фенологийн зөрүү)"]], v: "jul" },
      { k: "view", n: "Харагдац", opts: [["swipe", "Шилжүүлэх (swipe)"], ["blink", "Анивчих (blink)"], ["t1", "T1 (2000)"], ["t2", "T2 (2024)"], ["dndvi", "ΔNDVI"], ["chg", "Өөрчлөлт (улаан/ногоон)"]], v: "swipe" },
      { k: "chartv", n: "График", opts: [["mat", "Өөрчлөлтийн матриц (шилжилт)"], ["hist", "ΔNDVI-ийн гистограмм + босго"]], v: "hist" },
    ],
    actions: [{ k: "pif", n: "PIF нормчлол", pri: true, icon: "play" }, { k: "diff", n: "ΔNDVI тооцоолох" }, { k: "thr", n: "Босго → өөрчлөлт" }, { k: "ft", n: "From–to матриц" }, { k: "rec", n: "Бүртгэх" }],
    chart: { x: "ΔNDVI = NDVI₂ − NDVI₁", y: "Пикселийн тоо" },
    cols: ["Талбай / нөхцөл", "k", "Алдагдал, га", "Нэмэгдэл, га", "Хуурамч, га", "UA, %", "PA, %"],
    view: { pos: [-0.6, 9.2, 9.4], target: [0.2, 1.4, 0] },
    reset() { X.clearRows(); X.result(null); gk = ""; gen(); full(); X.step(0); },
    onParam(k) {
      if (k === "view") { compose(); return; }
      if (k === "chartv") { chart(); return; }
      if (k === "k") { if (chg) { thresh(); full(); } return; }
      gen(); if (dN) diff(); if (chg) thresh(); if (ft) fromTo(); full();
      if (k === "mis" && +X.p.mis > 0) X.note(`Буруу давхцуулалт ${X.p.mis} пиксел — объектын захаар хуурамч өөрчлөлт үүснэ`, true);
      if (k === "phen" && X.p.phen === "sep") X.note("T2 = 9-р сар: ургамал шарласан — NDVI бүхэлдээ буурч хуурамч «алдагдал» үүснэ", true);
    },
    onAction(k) {
      if (k === "pif") { if (!normed) normalise(); nd2 = rsIndex(G2, R2, "ndvi"); if (dN) { diff(); if (chg) thresh(); } full(); X.step(0); X.step(1); if (pif) X.note(`PIF ${pif.n} пиксел: B4 a = ${pif.co[3].a.toFixed(3)}, b = ${nfs(pif.co[3].b, 4)}; B5 a = ${pif.co[4].a.toFixed(3)}, b = ${nfs(pif.co[4].b, 4)}`); }
      else if (k === "diff") { diff(); if (X.p.view !== "swipe") X.setParam("view", "dndvi"); X.setParam("chartv", "hist"); full(); X.step(2); X.note(`ΔNDVI: μ = ${nfs(st.m, 3)}, σ = ${nf(st.sd, 3)}` + (normed ? "" : " — нормчлолгүй: μ шилжсэн байж болно")); }
      else if (k === "thr") {
        if (!dN) diff(); thresh(); X.setParam("view", "chg"); X.setParam("chartv", "hist"); full(); X.step(3);
        const m = metrics();
        X.result(`ΔNDVI босго μ ± ${(+X.p.k).toFixed(1)}σ = [${nfs(acc.lo, 3)}; ${nfs(acc.hi, 3)}]: алдагдал <b>${nf(acc.nl * PXHA, 0)} га</b>, нэмэгдэл <b>${nf(acc.ng * PXHA, 0)} га</b> (${nf((acc.nl + acc.ng) / N2 * 100, 1)} % талбай). Үнэн өөрчлөлттэй харьцуулахад: хуурамч ${nf(acc.fp * PXHA, 0)} га, хэрэглэгчийн нарийвчлал <b>${nf(acc.ua, 0)} %</b>, үйлдвэрлэгчийн ${nf(acc.pa, 0)} %.` +
          (+X.p.mis > 0.4 ? ` Буруу давхцуулалт ${X.p.mis} пиксел нь объектын хилээр хуурамч зурвас үүсгэв.` : "") + (X.p.phen === "sep" ? " Фенологийн зөрүү (9-р сар) хуурамч алдагдлыг өсгөв." : "") + (!normed ? " Радиометрийн нормчлол хийгээгүй." : "") + ` Өөрчлөлт илрүүлэлт нь давхцуулалт ба ижил улирлын зургаас л найдвартай. ${X.p.scn === "past" ? `Доройтсон бэлчээр ≈ ${nf(m.deg, 0)} га.` : ""}`);
      }
      else if (k === "ft") {
        fromTo(); X.setParam("chartv", "mat"); full(); X.step(4); X.step(5); const m = metrics(), s = X.p.scn;
        const ln = s === "lake" ? `Нуурын талбай T1 <b>${nf(m.lake1, 2)}</b> → T2 <b>${nf(m.lake2, 2)} км²</b> (r = ${nfs(ft.rate[0], 2)} %/жил).` : s === "ger" ? `Суурьшлын талбай ${nf(ft.A1[4] / 100, 2)} → ${nf(ft.A2[4] / 100, 2)} км², тэлэлт <b>${nf(m.urb, 3)} км²/жил</b> (r = ${nfs(ft.rate[4], 2)} %/жил).` : s === "mine" ? `Эвдэрсэн газар ≈ <b>${nf(m.dist, 0)} га</b>; овоолгын нөхөн сэргээлт <b>${nf(m.recl, 0)} %</b>.` : `Хээр → нүцгэн/доройтсон <b>${nf(m.deg, 0)} га</b> (r<sub>хээр</sub> = ${nfs(ft.rate[2], 2)} %/жил).`;
        X.result(`From–to матриц (ангиллын дараах харьцуулалт, t = ${YRS} жил): ${ln} Хамгийн том шилжилт: ${(() => { let b = [0, 1, 0]; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i !== j && ft.M[i][j] > b[2]) b = [i, j, ft.M[i][j]]; return `${LCL[b[0]][0]} → ${LCL[b[1]][0]} ${nf(b[2], 0)} га`; })()}. Ангиллын алдаа хоёр огноонд үржигддэг тул матрицыг алдааны матрицтай хамт тайлагнана.`);
      }
      else if (k === "rec") { if (!chg) { if (!dN) diff(); thresh(); full(); } X.row([`${SCN[X.p.scn].n}${+X.p.mis ? `, ${X.p.mis} пкс` : ""}${X.p.phen === "sep" ? ", 9-р сар" : ""}${normed ? ", PIF" : ""}`, +(+X.p.k).toFixed(1), +(acc.nl * PXHA).toFixed(1), +(acc.ng * PXHA).toFixed(1), +(acc.fp * PXHA).toFixed(1), +acc.ua.toFixed(1), +acc.pa.toFixed(1)]); }
    },
    tick(dt, t) {
      rig.tick(dt, t);
      if (X.p.view === "swipe") { sw = 0.5 + 0.45 * Math.sin(t * 0.7); if (gs(dt)) compose(); }
      else if (X.p.view === "blink") { const b = Math.floor(t / 0.8); if (b !== blink) { blink = b; compose(); } }
      if (gt(dt)) setL(lbl, X.p.view === "blink" ? (blink % 2 ? "T2 · 2024" : "T1 · 2000") : X.p.view === "swipe" ? "← T1 2000 | T2 2024 →" : { t1: "T1 · 2000", t2: "T2 · 2024", dndvi: "ΔNDVI", chg: "Өөрчлөлт: улаан — алдагдал, ногоон — нэмэгдэл" }[X.p.view]);
    },
    read() {
      if (!G1) return [];
      const m = metrics();
      return [["Өөрчлөгдсөн талбай", acc ? nf((acc.nl + acc.ng) * PXHA, 0) : "—", acc ? "га" : ""], ["Талбайн хувь", acc ? nf((acc.nl + acc.ng) / N2 * 100, 1) : "—", acc ? "%" : ""],
        ["Алдагдал / нэмэгдэл", acc ? `${nf(acc.nl * PXHA, 0)} / ${nf(acc.ng * PXHA, 0)}` : "—", acc ? "га" : ""], ["ΔNDVI μ ± σ", st && dN ? `${nfs(st.m, 3)} ± ${nf(st.sd, 3)}` : "—"],
        ["Нуур T1 / T2", `${nf(m.lake1, 2)} / ${nf(m.lake2, 2)}`, "км²"], ["Суурьшлын тэлэлт", nf(m.urb, 3), "км²/жил"], ["Доройтсон бэлчээр", nf(m.deg, 0), "га"],
        ["Нөхөн сэргээлт", Number.isFinite(m.recl) ? nf(m.recl, 0) : "—", Number.isFinite(m.recl) ? "%" : ""], ["Хуурамч өөрчлөлт", acc ? nf(acc.fp * PXHA, 0) : "—", acc ? "га" : ""], ["PIF нормчлол", normed ? `✓ (${pif.n} пкс)` : "хийгээгүй"]];
    },
    busy: () => rig.sweeping(),
    snap: () => ({ normed, d: !!dN, c: !!chg, f: !!ft }),
    load(s) { if (!s) return; gk = ""; normed = false; gen(); if (s.normed) { normalise(true); nd2 = rsIndex(G2, R2, "ndvi"); } if (s.d || s.c) diff(); if (s.c) thresh(); if (s.f) fromTo(); full(); },
  };
  const gt = gate(5), gs = gate(12);
  return I;
}
LM.rs = (X, sub) => (sub === "change" ? rsChange : rsMain)(X);

/* ======================= land.class — хяналттай/хяналтгүй ангилал, JM ялгарал, алдааны матриц, каппа, Олофссон ======================= */
LM.class = (X) => {
  const N = RSN, N2 = N * N, PG = 32, CS = N / PG, NC = 6;
  const rig = rsRig(X, { tag: "Газрын хавтан: хуурамч өнгөт (5-4-3) зураг ба сургалтын талбайн хүрээ — «Сургалтын талбай» горимд товшиж зурна" });
  const lay = heightTile(X, rig.TS, rig.TS, 96, 96, 512, 512, { nearest: true }); lay.mesh.material.transparent = true; lay.mesh.material.opacity = 0.94; lay.mesh.material.depthWrite = false; lay.mesh.renderOrder = 4;
  lay.mesh.position.set(rig.TX, rig.Y0 + 0.03, rig.TZ); X.g.add(lay.mesh); lay.ctx.imageSmoothingEnabled = false; X.tag(lay.mesh, "Ангиллын зураг — хоёр дахь давхарга (wipe)");
  const PMAX = 500, stemG = new T.CylinderGeometry(0.012, 0.012, 0.32, 6); stemG.translate(0, 0.16, 0); const headG = new T.SphereGeometry(0.045, 10, 8);
  const stems = new T.InstancedMesh(stemG, X.mat("#e5e7eb", { r: 0.5 }), PMAX), okP = new T.InstancedMesh(headG, X.mat("#16a34a", { r: 0.4, e: "#16a34a", ei: 0.3 }), PMAX), badP = new T.InstancedMesh(headG, X.mat("#dc2626", { r: 0.4, e: "#dc2626", ei: 0.35 }), PMAX);
  [stems, okP, badP].forEach((m) => { m.count = 0; X.g.add(m); }); X.tag(okP, "Шалгах цэг: ангилал үнэнтэй таарсан"); X.tag(badP, "Шалгах цэг: буруу ангилагдсан");
  const ov = X.overlay({ title: "Шинжийн орон зай: R (B4) – NIR (B5)", w: 280, h: 250 });
  const lbl = X.label("", [rig.TX, rig.Y0 + rig.TH + 0.9, rig.TZ - rig.TS / 2], { cls: "big" });
  const mon = X.monitor({ w: 2.4, h: 1.5 }); X.add(mon.g, 5.4, 0, -1.9, -0.5); X.tag(mon.g, "Ажлын станц: алдааны матриц, OA, κ");
  rig.spec.position.set(5.6, 0, 1.6);
  let PRES = [], G = null, P = null, FE = null, dim = 0, gk = "", paint = new Int8Array(PG * PG).fill(-1), painting = false, TR = null, ST = null, JM = null, map = null, val = null, wipe = 1, km = null, stage = 0;
  const sel = () => +X.p.tcl;
  function gen() {
    if (X.p.scn !== gk) { G = rsGen(RSC[X.p.scn], { sensor: "l8", season: "jul", seed: strSeed(X.p.scn + "|cls") % 99991 + 3 }); gk = X.p.scn; rig.setG(G); P = rsRho(G, true); paint.fill(-1); TR = ST = JM = map = val = km = null; stage = 0;
      PRES = LCL.map((_, c) => { let n = 0; for (let k = 0; k < N2; k += 3) if (G.tr[k] === c && G.fr[k * 6 + c] > 0.99) n++; return n > 6; });
      lay.setH((u, v) => { const i = Math.min(N - 1, Math.floor(u * N)), j = Math.min(N - 1, Math.floor(v * N)); return (G.elev[j * N + i] - G.z0) / ((G.z1 - G.z0) || 1) * rig.TH; }); }
    feats();
  }
  function feats() {
    const bs = X.p.bands === "vis" ? [1, 2, 3] : [1, 2, 3, 4, 5, 6], nd = X.p.bands === "nd"; dim = bs.length + (nd ? 1 : 0); FE = new Float32Array(N2 * dim);
    for (let k = 0; k < N2; k++) { bs.forEach((q, d) => (FE[k * dim + d] = P.R[q * N2 + k])); if (nd) { const r = P.R[3 * N2 + k], n = P.R[4 * N2 + k]; FE[k * dim + dim - 1] = 0.5 * (n - r) / (n + r + 1e-9); } }
  }
  const fv = (k) => FE.subarray(k * dim, k * dim + dim);
  /* ---- сургалт ---- */
  function cellsOf(c) { const o = []; for (let q = 0; q < PG * PG; q++) if (paint[q] === c) o.push(q); return o; }
  function seedArea(c) { // жишээ сургалтын талбай: тухайн ангиллын цэвэр 2×2 нүд (эсвэл 1 нүд)
    const r = rng(c * 97 + cellsOf(c).length * 13 + 5), sc = (q) => { const ci = q % PG, cj = (q / PG) | 0; let s = 0; for (let b = 0; b < CS; b++) for (let a = 0; a < CS; a++) { const k = (cj * CS + b) * N + ci * CS + a; if (G.tr[k] === c) s += G.fr[k * 6 + c]; } return s / (CS * CS); };
    let best = -1, bv = 0.55; for (let t = 0; t < 700; t++) { const q = Math.floor(r() * PG * PG); if (paint[q] >= 0) continue; const v = sc(q); if (v > bv) { bv = v; best = q; if (v > 0.97) break; } }
    if (best < 0) return false; const ci = best % PG, cj = (best / PG) | 0;
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const q = Math.min(PG - 1, cj + b) * PG + Math.min(PG - 1, ci + a); if (paint[q] < 0 && sc(q) > 0.6) paint[q] = c; }
    return true;
  }
  function brush(i, j) { const ci = Math.floor(i / CS), cj = Math.floor(j / CS), b = +X.p.brush, h = (b - 1) >> 1; for (let y = cj - h; y < cj - h + b; y++) for (let x = ci - h; x < ci - h + b; x++) if (x >= 0 && y >= 0 && x < PG && y < PG) paint[y * PG + x] = paint[y * PG + x] === sel() ? -1 : sel(); TR = null; draw(); }
  function train() {
    const nt = +X.p.ntr; TR = []; ST = [];
    for (let c = 0; c < NC; c++) {
      const px = []; cellsOf(c).forEach((q) => { const ci = q % PG, cj = (q / PG) | 0; for (let b = 0; b < CS; b++) for (let a = 0; a < CS; a++) px.push((cj * CS + b) * N + ci * CS + a); });
      const r = rng(c * 131 + 7); for (let i = px.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [px[i], px[j]] = [px[j], px[i]]; }
      const t = px.slice(0, nt); TR.push(t);
      if (t.length < 2) { ST.push(null); continue; }
      const mu = new Array(dim).fill(0); t.forEach((k) => { const f = fv(k); for (let d = 0; d < dim; d++) mu[d] += f[d] / t.length; });
      const S = [...Array(dim)].map(() => new Array(dim).fill(0)); t.forEach((k) => { const f = fv(k); for (let a = 0; a < dim; a++) for (let b = 0; b < dim; b++) S[a][b] += (f[a] - mu[a]) * (f[b] - mu[b]) / (t.length - 1); });
      const iv = t.length > dim + 1 ? inv(S) : null, sing = !iv || !(iv.det > 1e-40);
      ST.push({ n: t.length, mu, S, iv: sing ? null : iv.inv, ldet: sing ? 0 : Math.log(iv.det), sing, cont: t.filter((k) => G.tr[k] !== c).length / t.length });
    }
    JM = []; for (let a = 0; a < NC; a++) for (let b = a + 1; b < NC; b++) { const A = ST[a], B = ST[b]; if (!A || !B) continue; JM.push({ a, b, v: jmDist(A, B) }); }
    JM.sort((p, q) => p.v - q.v);
  }
  // Жеффрис–Матусита: B = ⅛Δᵀ((Σ₁+Σ₂)/2)⁻¹Δ + ½ln(|Σ|/√(|Σ₁||Σ₂|)), JM = 2(1 − e^(−B))
  function jmDist(A, B) {
    const Sm = A.S.map((r, i) => r.map((v, j) => (v + B.S[i][j]) / 2 + (i === j ? 1e-8 : 0))), iv = inv(Sm), dl = A.mu.map((v, i) => v - B.mu[i]);
    if (!iv || A.sing || B.sing) { const e = Math.hypot(...dl) / 0.02; return 2 * (1 - Math.exp(-e * e / 8)); }
    let q = 0; for (let i = 0; i < dim; i++) for (let j = 0; j < dim; j++) q += dl[i] * iv.inv[i][j] * dl[j];
    const Bh = q / 8 + 0.5 * (Math.log(iv.det) - 0.5 * (A.ldet + B.ldet)); return 2 * (1 - Math.exp(-Math.max(0, Bh)));
  }
  /* ---- ангилагч ---- */
  function classify() {
    const m = X.p.clf; map = new Uint8Array(N2); km = null;
    if (m === "km") { kmeans(); }
    else if (m === "knn") {
      const T0 = []; TR.forEach((t, c) => t.forEach((k) => T0.push([k, c]))); const K = Math.min(+X.p.knn, T0.length), nT = T0.length, TF = new Float32Array(nT * dim), TC = new Uint8Array(nT), bd = new Float64Array(K), bl = new Uint8Array(K), vote = new Array(NC);
      T0.forEach(([k, c], t) => { TF.set(fv(k), t * dim); TC[t] = c; });
      for (let k = 0; k < N2; k++) { const f = fv(k); bd.fill(Infinity);
        for (let t = 0; t < nT; t++) { let s = 0; for (let d = 0; d < dim; d++) { const e = f[d] - TF[t * dim + d]; s += e * e; } if (s >= bd[K - 1]) continue; let q = K - 1; while (q > 0 && bd[q - 1] > s) { bd[q] = bd[q - 1]; bl[q] = bl[q - 1]; q--; } bd[q] = s; bl[q] = TC[t]; }
        vote.fill(0); for (let q = 0; q < K; q++) vote[bl[q]] += 1 + 1e-3 * (K - q); let bc = 0; for (let c = 1; c < NC; c++) if (vote[c] > vote[bc]) bc = c; map[k] = bc; }
    } else {
      for (let k = 0; k < N2; k++) {
        const f = fv(k); let bc = 0, bv = -Infinity;
        for (let c = 0; c < NC; c++) { const s = ST[c]; if (!s) continue; let g;
          if (m === "ml" && !s.sing) { let q = 0; for (let i = 0; i < dim; i++) { let r = 0; for (let j = 0; j < dim; j++) r += s.iv[i][j] * (f[j] - s.mu[j]); q += (f[i] - s.mu[i]) * r; } g = Math.log(1 / NC) - 0.5 * s.ldet - 0.5 * q; }
          else { let q = 0; for (let i = 0; i < dim; i++) q += (f[i] - s.mu[i]) ** 2; g = m === "ml" ? -1e6 - q : -q; }
          if (g > bv) { bv = g; bc = c; } }
        map[k] = bc;
      }
    }
    if (X.p.maj) majority();
  }
  function kmeans() {
    const K = +X.p.kc, r = rng(K * 17 + 3), C = [...Array(K)].map(() => Array.from(fv(Math.floor(r() * N2)))), lab = new Uint8Array(N2);
    for (let it = 0; it < 14; it++) {
      const S = [...Array(K)].map(() => new Float64Array(dim)), n = new Array(K).fill(0);
      for (let k = 0; k < N2; k++) { const f = fv(k); let bc = 0, bv = Infinity; for (let c = 0; c < K; c++) { let s = 0; for (let d = 0; d < dim; d++) { const e = f[d] - C[c][d]; s += e * e; } if (s < bv) { bv = s; bc = c; } } lab[k] = bc; n[bc]++; for (let d = 0; d < dim; d++) S[bc][d] += f[d]; }
      for (let c = 0; c < K; c++) if (n[c]) for (let d = 0; d < dim; d++) C[c][d] = S[c][d] / n[c];
    }
    // кластерыг ангилалд оноох: сургалтын талбай байвал түүний олонхоор, үгүй бол кластерын төвд хамгийн ойр ангиллын дунджаар; аль нь ч үгүй бол аналист жишиг зурагтай тулгана
    const cnt = [...Array(K)].map(() => new Array(NC).fill(0)), vt = [...Array(K)].map(() => new Array(NC).fill(0)); for (let k = 0; k < N2; k++) cnt[lab[k]][G.tr[k]]++;
    if (TR) TR.forEach((t, c) => t.forEach((k) => vt[lab[k]][c]++));
    const asg = vt.map((r, q) => { if (sum(r) > 0) return r.indexOf(Math.max(...r)); if (ST && ST.some(Boolean)) { let bc = 0, bv = Infinity; ST.forEach((s, c) => { if (!s) return; let d = 0; for (let i = 0; i < dim; i++) d += (C[q][i] - s.mu[i]) ** 2; if (d < bv) { bv = d; bc = c; } }); return bc; } return cnt[q].indexOf(Math.max(...cnt[q])); });
    for (let k = 0; k < N2; k++) map[k] = asg[lab[k]];
    km = { K, asg, n: cnt.map((r) => sum(r)) };
  }
  function majority() { const o = new Uint8Array(N2), v = new Array(NC); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { v.fill(0); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) v[map[clamp(j + b, 0, N - 1) * N + clamp(i + a, 0, N - 1)]]++; let bc = map[j * N + i]; for (let c = 0; c < NC; c++) if (v[c] > v[bc]) bc = c; o[j * N + i] = bc; } map = o; }
  /* ---- нарийвчлалын үнэлгээ: давхаргажсан санамсаргүй түүвэр (зургийн ангиллаар) ---- */
  function sample() {
    const nv = +X.p.nval, r = rng(nv * 7 + 11), byC = [...Array(NC)].map(() => []); for (let k = 0; k < N2; k++) byC[map[k]].push(k);
    const pres = byC.map((a, c) => (a.length ? c : -1)).filter((c) => c >= 0), per = Math.max(1, Math.round(nv / pres.length)), pts = [];
    pres.forEach((c) => { const a = byC[c]; for (let q = 0; q < Math.min(per, a.length); q++) { const k = a[Math.floor(r() * a.length)]; pts.push({ k, m: map[k], r: G.tr[k] }); } });
    const M = [...Array(NC)].map(() => new Array(NC).fill(0)); pts.forEach((p) => M[p.m][p.r]++);
    const n = pts.length, rs = M.map((r) => sum(r)), cs = M[0].map((_, j) => sum(M.map((r) => r[j]))), dg = sum(M.map((r, i) => r[i]));
    const OA = dg / n, pe = sum(rs.map((v, i) => v * cs[i])), kappa = (n * dg - pe) / (n * n - pe);
    const W = byC.map((a) => a.length / N2), Akm = N2 * G.res * G.res / 1e6;
    const pij = M.map((r, i) => r.map((v) => (rs[i] ? W[i] * v / rs[i] : 0))), pj = M[0].map((_, j) => sum(pij.map((r) => r[j])));
    const se = M[0].map((_, j) => Math.sqrt(sum(M.map((r, i) => (rs[i] > 1 ? W[i] ** 2 * (r[j] / rs[i]) * (1 - r[j] / rs[i]) / (rs[i] - 1) : 0)))));
    const OAw = sum(pij.map((r, i) => r[i]));
    let conf = null; for (let i = 0; i < NC; i++) for (let j = 0; j < NC; j++) if (i !== j && (!conf || M[i][j] + M[j][i] > conf.v)) conf = { i, j, v: M[i][j] + M[j][i] };
    val = { pts, M, n, OA, OAw, kappa, PA: cs.map((v, j) => (v ? M[j][j] / v : NaN)), UA: rs.map((v, i) => (v ? M[i][i] / v : NaN)), mapA: W.map((w) => w * Akm), adjA: pj.map((p) => p * Akm), ci: se.map((s) => 1.96 * s * Akm), conf, rs, cs };
    placePins();
  }
  function placePins() {
    let a = 0, b = 0; const m4 = _m4; _q.identity(); _s3.set(1, 1, 1);
    if (val) val.pts.slice(0, PMAX).forEach((p, q) => { const i = p.k % N, j = (p.k / N) | 0, [x, z] = rig.xz(i, j), y = rig.hAt(i, j) + 0.03; _p3.set(x, y, z); m4.compose(_p3, _q, _s3); stems.setMatrixAt(q, m4); _p3.y = y + 0.33; m4.compose(_p3, _q, _s3); if (p.m === p.r) okP.setMatrixAt(a++, m4); else badP.setMatrixAt(b++, m4); });
    stems.count = val ? Math.min(PMAX, val.pts.length) : 0; okP.count = a; badP.count = b; [stems, okP, badP].forEach((m) => (m.instanceMatrix.needsUpdate = true));
  }
  /* ---- зураглал ---- */
  function draw() {
    const st3 = [4, 3, 2].map((q) => rsStretch(P, q));
    rig.paint((k, o) => { [4, 3, 2].forEach((q, c) => (o[c] = clamp((P.R[q * N2 + k] - st3[c][0]) / ((st3[c][1] - st3[c][0]) || 1), 0, 1) * 255)); }, (c, s) => {
      const cw = s * CS; c.lineWidth = 4;
      for (let q = 0; q < PG * PG; q++) { const v = paint[q]; if (v < 0) continue; const ci = q % PG, cj = (q / PG) | 0; c.strokeStyle = LCL[v][1]; c.fillStyle = LCL[v][1] + "55"; c.fillRect(ci * cw, cj * cw, cw, cw);
        const nb = (x, y) => x >= 0 && y >= 0 && x < PG && y < PG && paint[y * PG + x] === v; c.beginPath(); if (!nb(ci, cj - 1)) { c.moveTo(ci * cw, cj * cw); c.lineTo((ci + 1) * cw, cj * cw); } if (!nb(ci, cj + 1)) { c.moveTo(ci * cw, (cj + 1) * cw); c.lineTo((ci + 1) * cw, (cj + 1) * cw); } if (!nb(ci - 1, cj)) { c.moveTo(ci * cw, cj * cw); c.lineTo(ci * cw, (cj + 1) * cw); } if (!nb(ci + 1, cj)) { c.moveTo((ci + 1) * cw, cj * cw); c.lineTo((ci + 1) * cw, (cj + 1) * cw); } c.stroke(); }
    });
    rig.pinAt(-1, -1); drawLayer(); drawOv(); drawMon();
  }
  function drawLayer() {
    lay.mesh.visible = !!map && X.p.lay; if (!map) return;
    const c = lay.ctx, s = 512 / N, x1 = Math.round(wipe * N); c.clearRect(0, 0, 512, 512);
    for (let k = 0; k < N2; k++) { const i = k % N; if (i >= x1) continue; c.fillStyle = LCL[map[k]][1]; c.fillRect(i * s, ((k / N) | 0) * s, s + 0.4, s + 0.4); }
    if (x1 > 0 && x1 < N) { c.fillStyle = "#fde047"; c.fillRect(x1 * s - 2, 0, 4, 512); } lay.refresh();
  }
  function ellipse(S2, mu, k = 2) { const a = S2[0][0], b = S2[0][1], d = S2[1][1], tr = (a + d) / 2, df = Math.sqrt(((a - d) / 2) ** 2 + b * b), l1 = tr + df, l2 = Math.max(1e-12, tr - df), th = 0.5 * Math.atan2(2 * b, a - d); return Array.from({ length: 37 }, (_, q) => { const t = q / 36 * TAU, x = k * Math.sqrt(l1) * Math.cos(t), y = k * Math.sqrt(l2) * Math.sin(t); return [mu[0] + x * Math.cos(th) - y * Math.sin(th), mu[1] + x * Math.sin(th) + y * Math.cos(th)]; }); }
  function rn2(c) { // сургалтын пикселийн R–NIR 2D статистик (бүсийн сонголтоос үл хамаарна)
    const t = TR && TR[c]; if (!t || t.length < 3) return null; const pts = t.map((k) => [P.R[3 * N2 + k], P.R[4 * N2 + k]]), mu = [mean(pts.map((p) => p[0])), mean(pts.map((p) => p[1]))];
    const S = [[0, 0], [0, 0]]; pts.forEach(([x, y]) => { S[0][0] += (x - mu[0]) ** 2; S[0][1] += (x - mu[0]) * (y - mu[1]); S[1][1] += (y - mu[1]) ** 2; }); const n = pts.length - 1; S[0][0] /= n; S[0][1] /= n; S[1][1] /= n; S[1][0] = S[0][1];
    return { pts, mu, S };
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const x0 = 34, x1 = W - 10, y0 = 10, y1 = H - 40, sx = (v) => x0 + v / 0.3 * (x1 - x0), sy = (v) => y1 - v / 0.55 * (y1 - y0);
    c.strokeStyle = "#334155"; c.strokeRect(x0, y0, x1 - x0, y1 - y0); [0.1, 0.2].forEach((v) => txt(c, v.toFixed(1), sx(v), y1 + 8, { f: F(9, 700), c: "#94a3b8", a: "center" })); [0.2, 0.4].forEach((v) => txt(c, v.toFixed(1), x0 - 4, sy(v), { f: F(9, 700), c: "#94a3b8", a: "right" }));
    txt(c, "ρ(R) →", x1, y1 + 20, { f: F(10, 700), c: "#94a3b8", a: "right" }); txt(c, "NIR ↑", x0 + 4, y0 + 8, { f: F(10, 700), c: "#94a3b8" });
    c.strokeStyle = "rgba(148,163,184,.35)"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(sx(0), sy(0)); c.lineTo(sx(0.3), sy(0.3 * 1.25)); c.stroke(); c.setLineDash([]); txt(c, "хөрсний шугам", sx(0.25), sy(0.3) + 10, { f: F(9, 700), c: "#94a3b8", a: "center" });
    for (let cl = 0; cl < NC; cl++) { const d = rn2(cl); if (!d) continue; const col = cl === 1 ? "#4ade80" : LCL[cl][1]; c.fillStyle = col; d.pts.slice(0, 80).forEach(([x, y]) => c.fillRect(sx(x) - 1.2, sy(y) - 1.2, 2.4, 2.4)); c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); ellipse(d.S, d.mu).forEach(([x, y], q) => (q ? c.lineTo(sx(x), sy(y)) : c.moveTo(sx(x), sy(y)))); c.stroke(); }
    const jm = JM && JM[0]; txt(c, jm ? `JM min = ${jm.v.toFixed(3)} (${LCL[jm.a][0]}–${LCL[jm.b][0]}) ${jm.v > 1.9 ? "✓" : "⚠"}` : "Сургалтын талбай зурж «Сургаж ангилах» дарна", 8, H - 12, { f: F(10.5, 800), c: jm ? (jm.v > 1.9 ? "#86efac" : "#fca5a5") : "#94a3b8" });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "Алдааны матриц (мөр — зураг, багана — үнэн)", 24, 34, { f: F(28, 800), c: "#e2e8f0" });
    if (!val) { txt(c, map ? "«Шалгах цэг» товчоор түүвэр авна" : "Ангилал хийгдээгүй", W / 2, H / 2, { f: F(30, 700), c: "#94a3b8", a: "center" }); mon.refresh(); return; }
    const cs = 96, ch = 50, x0 = 170, y0 = 90;
    LCL.forEach(([n], i) => { txt(c, n, x0 + i * cs + cs / 2, y0 - 18, { f: F(20, 800), c: "#93c5fd", a: "center" }); txt(c, n, x0 - 10, y0 + i * ch + ch / 2, { f: F(20, 800), c: "#93c5fd", a: "right" }); });
    for (let i = 0; i < NC; i++) for (let j = 0; j < NC; j++) { const v = val.M[i][j]; c.fillStyle = i === j ? "#14532d" : v ? "#7f1d1d" : "#111827"; c.fillRect(x0 + j * cs + 2, y0 + i * ch + 2, cs - 4, ch - 4); txt(c, String(v), x0 + j * cs + cs / 2, y0 + i * ch + ch / 2, { f: FM(22, 700), c: "#f8fafc", a: "center" }); }
    txt(c, `OA = ${nf(val.OA * 100, 1)} %   κ = ${val.kappa.toFixed(3)}   n = ${val.n}`, 24, H - 40, { f: F(30, 800), c: val.kappa > 0.8 ? "#86efac" : val.kappa > 0.6 ? "#fde68a" : "#fca5a5" });
    mon.refresh();
  }
  function chart() {
    if (X.p.chartv === "acc" && val) { X.chartCfg({ x: "Ангилал (PA | UA)", y: "Нарийвчлал, %", type: "line", series: [], xr: null, yr: [0, 100], lines: [{ y: 85, n: "85 %", c: "#64748b" }] }); const L = []; for (let c = 0; c < NC; c++) { L.push([`${LCL[c][0].slice(0, 4)} PA`, +(fin(val.PA[c]) * 100).toFixed(1), LCL[c][1]]); L.push([`UA`, +(fin(val.UA[c]) * 100).toFixed(1), mix(LCL[c][1], "#ffffff", 0.45)]); } X.bars(L); return; }
    X.chartCfg({ x: "ρ(R), B4", y: "ρ(NIR), B5", type: "scatter", series: LCL.flatMap(([n, col]) => [{ n, c: col }, { n: "", c: col }]), xr: [0, 0.3], yr: [0, 0.55], lines: [] }); X.bars(null);
    for (let c = 0; c < NC; c++) { const d = rn2(c); if (!d) continue; X.plotSet(c * 2, d.pts.slice(0, 60).map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)])); X.plotSet(c * 2 + 1, ellipse(d.S, d.mu).map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)])); }
  }
  const nTrain = () => LCL.map((_, c) => cellsOf(c).length * CS * CS);
  function report() {
    X.clearRows(); val.M.forEach((r, i) => X.row([LCL[i][0], ...r, val.UA[i] != null && Number.isFinite(val.UA[i]) ? +(val.UA[i] * 100).toFixed(1) : "—"]));
    X.row(["PA, %", ...val.PA.map((v) => (Number.isFinite(v) ? +(v * 100).toFixed(1) : "—")), `OA ${nf(val.OA * 100, 1)}`]);
    const worst = val.UA.map((v, i) => [v, i]).filter(([v]) => Number.isFinite(v)).sort((a, b) => a[0] - b[0])[0];
    X.result(`<b>${{ md: "Хамгийн бага зай", ml: "Хамгийн их магадлал", knn: `k-NN (k = ${X.p.knn})`, km: `k-means (k = ${X.p.kc}, хяналтгүй)` }[X.p.clf]}</b>, ${{ vis: "3 харагдах бүс", six: "6 бүс", nd: "6 бүс + NDVI" }[X.p.bands]}${X.p.maj ? ", 3×3 олонхын шүүлтүүр" : ""}: ` +
      `OA = <b>${nf(val.OA * 100, 1)} %</b> (талбайгаар жигнэсэн ${nf(val.OAw * 100, 1)} %), <b>κ = ${val.kappa.toFixed(3)}</b>, n = ${val.n}. Хамгийн их андуурсан хос: <b>${LCL[val.conf.i][0]} ↔ ${LCL[val.conf.j][0]}</b> (${val.conf.v} цэг). ` +
      (worst ? `Хамгийн бага хэрэглэгчийн нарийвчлал — ${LCL[worst[1]][0]} UA = ${nf(worst[0] * 100, 0)} %: зураг дээрх энэ өнгийг тэр хэмжээгээр л итгэнэ. ` : "") +
      `Олофссоны залруулсан талбай: ${LCL.map(([n], c) => `${n} ${nf(val.adjA[c], 2)} ± ${nf(val.ci[c], 2)}`).join(", ")} км². Алдааны матрицгүй ангиллын зураг бол зүгээр л зураг; нийт нарийвчлал сул ангиллыг нуудаг.`);
  }
  const I = {
    title: "Зайнаас тандсан зургийн хяналттай ангилал: сургалтын талбай, хамгийн их магадлалын арга, алдааны матриц, каппа",
    goal: "Олон бүсийн зураг дээр газрын бүрхэвчийн ангилал бүрт <b>сургалтын талбай</b> сонгож спектрийн ялгарлыг шалган, <b>хамгийн бага зай, хамгийн их магадлал, k-NN</b> ангилагчаар зургийг ангилах; хяналтгүй (k-means) ангилалтай харьцуулах; санамсаргүй шалгах цэгээр <b>алдааны матриц, нийт нарийвчлал, үйлдвэрлэгч/хэрэглэгчийн нарийвчлал, каппа</b>-г тооцоолж, ангиллын зургаас талбайн статистик гаргах.",
    kit: ["Зураг боловсруулах программ", "Олон бүсийн зураг (6 бүс)", "Газрын үнэн мэдээ (хээрийн GPS цэгүүд, өндөр нарийвчлалтай зураг)", "Ангиллын тайлбар (CORINE/ҮГБ-ийн ангилал)"],
    theory: "<p><b>Ангиллын статистик:</b> сургалтын пикселээс дундаж <b>μ<sub>k</sub></b>, ковариацын матриц <b>Σ<sub>k</sub></b>. <b>Хамгийн бага зай:</b> argmin‖x − μ<sub>k</sub>‖. <b>Хамгийн их магадлал:</b> <b>g<sub>k</sub>(x) = ln P<sub>k</sub> − ½·ln|Σ<sub>k</sub>| − ½·(x − μ<sub>k</sub>)<sup>T</sup>Σ<sub>k</sub><sup>−1</sup>(x − μ<sub>k</sub>)</b> — сургалтын пиксел бүсийн тооноос цөөн бол Σ<sub>k</sub> сингуляр болно. <b>k-NN</b> — ойрын k хөршийн олонх. <b>k-means</b> — хяналтгүй кластер, дараа нь аналист кластерыг ангилалд онооно.</p>" +
      "<p><b>Ялгарал (Жеффрис–Матусита):</b> <b>JM = 2·(1 − e<sup>−B</sup>)</b>, B = ⅛·Δ<sup>T</sup>Σ̄<sup>−1</sup>Δ + ½·ln(|Σ̄|/√(|Σ<sub>1</sub>||Σ<sub>2</sub>|)) — Бхаттачарияагийн зай; JM &gt; 1.9 — сайн ялгарна.</p>" +
      "<p><b>Алдааны матриц</b> n<sub>ij</sub> (мөр — зураг, багана — үнэн): <b>OA = Σn<sub>ii</sub>/N</b>; үйлдвэрлэгчийн <b>PA<sub>j</sub> = n<sub>jj</sub>/n<sub>+j</sub></b> (орхигдол = 1 − PA); хэрэглэгчийн <b>UA<sub>i</sub> = n<sub>ii</sub>/n<sub>i+</sub></b> (илүүдэл); <b>κ = (N·Σn<sub>ii</sub> − Σn<sub>i+</sub>·n<sub>+i</sub>)/(N² − Σn<sub>i+</sub>·n<sub>+i</sub>)</b>.</p>" +
      "<p><b>Түүврийн хэмжээ</b> ≈ ангилал бүрт 50 (<b>N = z²·p·(1 − p)/E²</b>: p = 0.85, E = 0.05 → 196). 3×3 <b>олонхын шүүлтүүр</b> «давс-перец» дуу чимээг арилгана. <b>Олофссоны талбай:</b> p̂<sub>ij</sub> = W<sub>i</sub>·n<sub>ij</sub>/n<sub>i+</sub>, Â<sub>j</sub> = A·Σ<sub>i</sub>p̂<sub>ij</sub> ± 1.96·S — пиксел тоолсон талбайг алдааны матрицаар засна.</p>",
    safety: "Компьютерын ажил; хээрийн баталгаажуулалтад аюулгүй аялах дүрэм баримтлах.",
    steps: ["Ангиллын схемийг (ус, ой, хээр, тариалан, суурин, нүцгэн газар) тогтооно", "Ангилал бүрт 2–3 сургалтын талбай зурна", "Спектрийн ялгарлыг шалгаж муу ангиллыг засна", "Ангилагчийг сонгож зургийг ангилна", "Санамсаргүй шалгах цэгээр алдааны матриц байгуулна", "OA, каппа, PA/UA-г тооцож, шүүлтүүр хэрэглэн дахин үнэлнэ"],
    params: [
      { k: "scn", n: "Зураг (талбай)", opts: Object.entries(RSC).map(([k, v]) => [k, v.n]), v: "ub" },
      { k: "clf", n: "Ангилагч", opts: [["md", "Хамгийн бага зай"], ["ml", "Хамгийн их магадлал"], ["knn", "k-NN"], ["km", "k-means (хяналтгүй)"]], v: "ml" },
      { k: "knn", n: "k-NN: k", min: 1, max: 9, step: 1, v: 5 }, { k: "kc", n: "k-means: кластерын тоо", min: 4, max: 10, step: 1, v: 6 },
      { k: "bands", n: "Ашиглах бүс", opts: [["vis", "3 харагдах (B2–B4)"], ["six", "6 бүс (B2–B7)"], ["nd", "6 бүс + NDVI"]], v: "six" },
      { k: "ntr", n: "Сургалтын пиксел (ангилал бүрт)", min: 10, max: 200, step: 5, v: 60 },
      { k: "nval", n: "Шалгах цэг", min: 50, max: 500, step: 10, v: 200 },
      { k: "maj", n: "3×3 олонхын шүүлтүүр", bool: true, v: false },
      { k: "tcl", n: "Сургах ангилал", opts: LCL.map(([n], i) => [String(i), n]), v: "0" },
      { k: "brush", n: "Бийрийн хэмжээ", u: "нүд", min: 1, max: 3, step: 1, v: 1 },
      { k: "lay", n: "Ангиллын давхарга харуулах", bool: true, v: true },
      { k: "chartv", n: "График", opts: [["fs", "Шинжийн орон зай (R–NIR)"], ["acc", "PA ба UA ангиллаар"]], v: "fs" },
    ],
    actions: [{ k: "paint", n: "Сургалтын талбай", pri: true, icon: "plus" }, { k: "cls", n: "Сургаж ангилах" }, { k: "val", n: "Шалгах цэг" }, { k: "acc", n: "Нарийвчлалын тайлан" }, { k: "clr", n: "Сургалт цэвэрлэх" }],
    chart: { x: "ρ(R), B4", y: "ρ(NIR), B5", type: "scatter" },
    cols: ["Ангилал (зураг\\үнэн)", "Ус", "Ой", "Хээр", "Тариалан", "Суурин", "Нүцгэн", "UA, %"],
    view: { pos: [-0.6, 9.2, 9.4], target: [0.2, 1.4, 0] },
    reset() { painting = false; X.act("paint", { on: false }); wipe = 1; X.clearRows(); X.result(null); gk = ""; gen(); draw(); placePins(); chart(); X.step(0); },
    onParam(k) {
      if (k === "chartv") { chart(); return; } if (k === "lay") { drawLayer(); return; } if (k === "tcl" || k === "brush" || k === "nval") return;
      if (k === "scn") { gen(); draw(); placePins(); chart(); return; }
      if (k === "bands") feats();
      if (map && ["clf", "knn", "kc", "bands", "ntr", "maj"].includes(k)) { if (X.p.clf !== "km" || k === "bands") train(); classify(); val = null; placePins(); wipe = 0.001; drawOv(); drawMon(); chart(); }
    },
    onAction(k) {
      if (k === "paint") {
        painting = !painting || !cellsOf(sel()).length; X.act("paint", { on: painting });
        if (!cellsOf(sel()).length) { if (!PRES[sel()]) X.note(`«${LCL[sel()][0]}» ангилал энэ зурагт бараг алга — сургах шаардлагагүй`, true); else { seedArea(sel()); seedArea(sel()); X.note(`${LCL[sel()][0]}: 2 жишээ сургалтын талбай нэмлээ — товшиж засна/нэмнэ`); } }
        else X.note(painting ? `Зурах горим: «${LCL[sel()][0]}» — хавтан дээр товшино` : "Зурах горим унтарлаа");
        const nxt = LCL.findIndex((_, c) => PRES[c] && !cellsOf(c).length); if (nxt >= 0 && (cellsOf(sel()).length || !PRES[sel()])) X.setParam("tcl", String(nxt));
        if (LCL.every((_, c) => !PRES[c] || cellsOf(c).length)) X.step(1); TR = null; draw();
      }
      else if (k === "clr") { paint.fill(-1); TR = ST = JM = map = val = km = null; painting = false; X.act("paint", { on: false }); X.clearRows(); X.result(null); draw(); placePins(); chart(); }
      else if (k === "cls") {
        const miss = LCL.filter((_, c) => PRES[c] && !cellsOf(c).length).map(([n]) => n);
        if (X.p.clf !== "km" && miss.length) { X.note(`Сургалтын талбайгүй ангилал: ${miss.join(", ")}`, true); return; }
        if (X.p.clf !== "km" || LCL.some((_, c) => cellsOf(c).length)) { train(); X.step(2); } classify(); val = null; placePins(); wipe = 0.001; X.step(3); drawOv(); drawMon(); chart();
        const sg = ST ? ST.map((s, c) => (s && s.sing ? LCL[c][0] : null)).filter(Boolean) : [], jm = JM && JM[0];
        X.note(X.p.clf === "km" ? `k-means: ${km.K} кластер → ${[...new Set(km.asg)].length} ангилалд оноогдлоо` : (jm ? `JM min = ${jm.v.toFixed(3)} (${LCL[jm.a][0]}–${LCL[jm.b][0]})${jm.v < 1.9 ? " — муу ялгарал" : " ✓"}` : "") + (sg.length ? ` · Σ сингуляр: ${sg.join(", ")} → зайн аргаар` : ""), !!(jm && jm.v < 1.9) || sg.length > 0);
      }
      else if (k === "val") { if (!map) { X.note("Эхлээд ангилна уу", true); return; } sample(); X.step(4); drawMon(); X.note(`${val.n} шалгах цэг (зургийн ангиллаар давхаргажсан): зөв ${val.pts.filter((p) => p.m === p.r).length}, буруу ${val.pts.filter((p) => p.m !== p.r).length}`); }
      else if (k === "acc") { if (!map) { X.note("Эхлээд ангилна уу", true); return; } if (!val) sample(); report(); X.step(5); X.setParam("chartv", "acc"); chart(); drawMon(); }
    },
    tick(dt, t) {
      rig.tick(dt, t);
      if (wipe < 1) { wipe = Math.min(1, wipe + dt / 1.4); if (gw(dt) || wipe >= 1) drawLayer(); }
      if (gt(dt)) setL(lbl, map ? `${{ md: "Хамгийн бага зай", ml: "ML", knn: "k-NN", km: "k-means" }[X.p.clf]}${val ? ` · OA ${nf(val.OA * 100, 1)} % · κ ${val.kappa.toFixed(2)}` : ""}` : painting ? `Зурах: ${LCL[sel()][0]}` : "Хуурамч өнгө 5-4-3");
    },
    read() {
      if (!G) return [];
      const nt = nTrain(), Akm = (c) => (map ? (() => { let n = 0; for (let k = 0; k < N2; k++) if (map[k] === c) n++; return n * G.res * G.res / 1e6; })() : NaN), jm = JM && JM[0];
      return [["Сургалтын пиксел", nt.map((v, c) => `${LCL[c][0].slice(0, 3)} ${v}`).join(" · ")], ["JM min", jm ? `${jm.v.toFixed(3)} (${LCL[jm.a][0]}–${LCL[jm.b][0]})` : "—"],
        ["OA", val ? nf(val.OA * 100, 1) : "—", val ? "%" : ""], ["κ (каппа)", val ? val.kappa.toFixed(3) : "—"],
        ["PA, %", val ? val.PA.map((v) => (Number.isFinite(v) ? Math.round(v * 100) : "—")).join(" ") : "—"], ["UA, %", val ? val.UA.map((v) => (Number.isFinite(v) ? Math.round(v * 100) : "—")).join(" ") : "—"],
        ["Хамгийн их андуурсан", val ? `${LCL[val.conf.i][0]} ↔ ${LCL[val.conf.j][0]}` : "—"], ["Талбай (зураг)", map ? LCL.map(([n], c) => `${n.slice(0, 3)} ${nf(Akm(c), 2)}`).join(" · ") : "—", map ? "км²" : ""]];
    },
    busy: () => wipe < 1,
    snap: () => ({ p: Array.from(paint).map((v) => (v < 0 ? "." : v)).join(""), m: !!map, v: !!val }),
    load(s) { if (!s || typeof s.p !== "string" || s.p.length !== PG * PG) return; gen(); for (let q = 0; q < PG * PG; q++) { const ch = s.p[q]; paint[q] = ch === "." ? -1 : clamp(+ch | 0, 0, NC - 1); } TR = null; map = val = null; if (s.m) { if (X.p.clf !== "km") train(); classify(); wipe = 1; if (s.v) sample(); } draw(); placePins(); chart(); },
  };
  rig.onPick((i, j) => { if (!painting) { X.note("«Сургалтын талбай» товчийг дарж зурах горимд орно уу"); return; } brush(i, j); });
  const gt = gate(5), gw = gate(12);
  return I;
};


/* ======================= land.value — газрын үнэлгээ: харьцуулалт, гедоник OLS, масс үнэлгээ, IAAO харьцааны судалгаа, төлбөр ======================= */
LM.value = (X) => {
  const GX = 24, GZ = 16, NP = GX * GZ, CW = 0.27, DX = -1.3, DZ = 0.1, CEN = [2.5, 7.5];
  // далд «үнэн» гедоник загвар: ln(P/м²) = ln P0 + βa·ln(A/A0) − λ·d + βu·U + βr·R + βs·налуу + βf·үер + ε
  const MK = {
    ger: { n: "УБ-ын гэр хороолол", P0: 420000, A0: 700, Ar: [300, 1300], lam: 0.11, ba: -0.18, bu: 0.34, br: 0.17, bs: -0.035, bf: -0.28, sg: 0.17, ext: 9, g: 0.08 },
    aim: { n: "Аймгийн төв", P0: 110000, A0: 800, Ar: [400, 1600], lam: 0.32, ba: -0.15, bu: 0.3, br: 0.15, bs: -0.025, bf: -0.22, sg: 0.15, ext: 4, g: 0.05 },
    dacha: { n: "Зуслангийн бүс", P0: 210000, A0: 1000, Ar: [500, 2500], lam: 0.07, ba: -0.24, bu: 0.22, br: 0.24, bs: -0.015, bf: -0.33, sg: 0.25, ext: 14, g: 0.1 },
    crop: { n: "Тариалангийн бүс", P0: 1300, A0: 1.5e6, Ar: [5e5, 5e6], lam: 0.028, ba: -0.05, bu: 0.12, br: 0.16, bs: -0.04, bf: -0.16, sg: 0.15, ext: 40, g: 0.04 },
  };
  const VAR = [["vA", "ln(талбай)"], ["vD", "Төв хүртэлх зай, км"], ["vU", "Инженерийн шугам (0/1)"], ["vR", "Хатуу хучилттай зам (0/1)"], ["vS", "Налуу, °"], ["vF", "Үерийн бүс (0/1)"]];
  const ZONE = { I: 120000, II: 85000, III: 55000, IV: 30000, V: 12000 }; // ₮/м² — жишээ суурь үнэлгээ (тогтоолоор шинэчлэгддэг)
  let D = null, sales = [], comps = [], subj = 0, adj = null, reg = null, mass = null, rat = null, fee = null, mk = "", grow = 0;
  /* ---- 3D: хорооллын загвар ---- */
  X.add(X.rbox(GX * CW + 0.7, 0.18, GZ * CW + 0.7, 0.05, "#5b5348", { r: 0.8 }), DX, 0, DZ);
  const ground = new T.Mesh(new T.PlaneGeometry(GX * CW + 0.5, GZ * CW + 0.5), X.mat("#c8c1a6", { r: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.position.set(DX, 0.181, DZ); ground.receiveShadow = true; X.g.add(ground);
  const pG = new T.BoxGeometry(CW * 0.84, 1, CW * 0.84); pG.translate(0, 0.5, 0);
  const parc = new T.InstancedMesh(pG, new T.MeshStandardMaterial({ roughness: 0.7, metalness: 0 }), NP); parc.castShadow = true; parc.receiveShadow = true; X.g.add(parc); X.tag(parc, "Нэгж талбарууд — өндөр, өнгө нь 1 м²-ийн үнэ (₮/м²)");
  const cxz = (i, j) => [DX - GX * CW / 2 + (i + 0.5) * CW, DZ - GZ * CW / 2 + (j + 0.5) * CW];
  const roadM = X.mat("#3f3f46", { r: 0.85 }), roads = new T.Group(); X.g.add(roads); X.tag(roads, "Хатуу хучилттай авто зам");
  const util = new T.Group(); X.g.add(util); X.tag(util, "Инженерийн шугам сүлжээ (цахилгаан, ус, дулаан)");
  const river = new T.Group(); X.g.add(river); X.tag(river, "Гол ба үерийн бүс (загварт орхигдож болох хувьсагч)");
  const cenG = new T.Group(); X.g.add(cenG); X.tag(cenG, "Хотын төв (үнэ төвөөс зайгаар экспоненциал буурна: P = P0·e^(−λd))");
  [[0.22, 0.9, 0.22, "#94a3b8"], [0.2, 0.65, 0.3, "#cbd5e1"], [0.28, 0.5, 0.2, "#e2e8f0"], [0.18, 1.2, 0.18, "#64748b"]].forEach(([w, h, d, c], q) => { const b = X.box(w, h, d, c, { r: 0.5, m: 0.2 }); b.position.set((q % 2 - 0.5) * 0.3, 0, (q > 1 ? 0.15 : -0.15)); cenG.add(b); });
  const subjF = new T.Group(); X.g.add(subjF); X.tag(subjF, "Үнэлэх нэгж талбар (субъект)");
  for (let q = 0; q < 4; q++) { const b = X.box(q % 2 ? 0.035 : CW + 0.04, 0.05, q % 2 ? CW + 0.04 : 0.035, "#facc15", { e: "#facc15", ei: 0.9 }); b.position.set(q === 1 ? CW / 2 + 0.0 : q === 3 ? -CW / 2 : 0, 0, q === 0 ? -CW / 2 : q === 2 ? CW / 2 : 0); subjF.add(b); }
  const signs = []; for (let q = 0; q < 6; q++) { const g = new T.Group(); const post = X.cyl(0.012, 0.012, 0.42, "#475569", { seg: 6 }); g.add(post); const bd = X.box(0.2, 0.12, 0.015, "#dc2626", { e: "#dc2626", ei: 0.15 }); bd.position.y = 0.36; g.add(bd); const tx = X.text(String(q + 1), { w: 0.1, color: "#ffffff", bold: true }); tx.position.set(0, 0.42, 0.012); g.add(tx); g.visible = false; X.g.add(g); X.tag(g, `Харьцуулах борлуулалт №${q + 1}`); signs.push(g); }
  // үнэлгээчний ажлын байр (бодит хэмжээ): дэлгэц — регрессийн гаралт, үнэлгээний тайлан, тооны машин, борлуулалтын хавтас
  const desk = new T.Group(); X.add(desk, 5.0, 0, -0.6, -0.4);
  const mon = X.monitor({ w: 2.7, h: 1.65 }); mon.g.position.set(0, 0, -0.9); desk.add(mon.g);
  const pap = X.box(2.1, 0.02, 2.97, "#f8fafc", { r: 0.9 }); pap.position.set(-0.9, 0, 0.9); pap.rotation.y = 0.25; desk.add(pap);
  for (let q = 0; q < 6; q++) { const ln = X.box(1.6, 0.004, 0.05, "#94a3b8"); ln.position.set(-0.9 + Math.sin(0.25) * (q * 0.35 - 0.9), 0.021, 0.9 + Math.cos(0.25) * (q * 0.35 - 0.9)); ln.rotation.y = 0.25; desk.add(ln); }
  const calc = X.rbox(0.8, 0.14, 1.4, 0.06, "#1f2937", { r: 0.5 }); calc.position.set(1.0, 0, 0.5); calc.rotation.y = -0.2; desk.add(calc);
  const calcS = X.box(0.6, 0.02, 0.32, "#a3e635", { e: "#65a30d", ei: 0.5 }); calcS.position.set(0.92, 0.14, 0.12); calcS.rotation.y = -0.2; desk.add(calcS);
  const fold = X.box(2.3, 0.25, 3.1, "#1d4ed8", { r: 0.7 }); fold.position.set(2.7, 0, 1.2); fold.rotation.y = -0.15; desk.add(fold); X.tag(fold, "Борлуулалт/түрээсийн хэлцлийн бүртгэлийн хавтас");
  X.tag(desk, "Үнэлгээчний ажлын байр: залруулгын хүснэгт, регрессийн гаралт");
  const ov = X.overlay({ title: "Залруулгын хүснэгт (харьцуулах борлуулалт)", w: 330, h: 212 });
  const lbl = X.label("", [DX, 1.9, DZ - GZ * CW / 2], { cls: "big" });
  /* ---- синтетик зах зээл ---- */
  const isRoad = (i, j) => j === 7 || j === 8 || i === 2 || i === 13 || (j === 2 && i < 18);
  const isUtil = (i, j, d) => d < 0.42 || Math.abs(j - 7.5) < 2.2 || (i >= 12 && i <= 14);
  const rivZ = (i) => 13.2 - 1.6 * Math.sin(i * 0.33);
  function gen() {
    const M = MK[X.p.mk], r = rng(strSeed(X.p.mk) % 99991 + 3), P = [];
    for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
      const dkm = Math.hypot(i + 0.5 - CEN[0], j + 0.5 - CEN[1]) / GX * M.ext, dn = dkm / M.ext, A = Math.exp(lerp(Math.log(M.Ar[0]), Math.log(M.Ar[1]), clamp(0.3 * dn + 0.7 * r(), 0, 1)));
      const U = isUtil(i, j, dn) ? 1 : 0, R = isRoad(i, j) ? 1 : 0, S = clamp(14 * fbm(i / 6, j / 6, 61, 3) - 3 + (j < 4 ? 4 : 0), 0, 18), Fz = Math.abs(j + 0.5 - rivZ(i)) < 1.6 ? 1 : 0, riv = Math.abs(j + 0.5 - rivZ(i)) < 0.5;
      const lnP = Math.log(M.P0) + M.ba * Math.log(A / M.A0) - M.lam * dkm + M.bu * U + M.br * R + M.bs * S + M.bf * Fz + 0.08 * (fbm(i / 4, j / 4, 67, 2) - 0.5);
      P.push({ i, j, d: dkm, A, U, R, S, F: Fz, riv, lnT: lnP, tv: Math.exp(lnP) });
    }
    // борлуулалт (сүүлийн 36 сар): хугацааны өсөлт g, лог-хэвийн шуугиан σ, ~4 % зах зээлийн бус хэлцэл (төрөл садан, албадан)
    const ord = P.map((_, q) => q).filter((q) => !P[q].riv); for (let q = ord.length - 1; q > 0; q--) { const w = Math.floor(r() * (q + 1)); [ord[q], ord[w]] = [ord[w], ord[q]]; }
    const SUB = []; const cand = ord.filter((q) => P[q].i > 3 && P[q].i < GX - 2); for (let s = 0; s < 12; s++) SUB.push(cand[Math.floor((s + 0.5) / 12 * cand.length)]);
    const pool = ord.filter((q) => !SUB.includes(q)), S = pool.map((q) => { const t = Math.floor(r() * 36), out = r() < 0.04, f = out ? (r() < 0.6 ? 0.45 + 0.15 * r() : 1.6 + 0.3 * r()) : 1; return { q, t, out, p: P[q].tv * Math.pow(1 + M.g, -t / 12) * Math.exp(gss(r) * M.sg) * f }; });
    D = { M, P, S, SUB }; mk = X.p.mk; comps = []; adj = reg = mass = rat = fee = null; grow = 0.001;
    buildStatic();
  }
  function buildStatic() {
    [roads, util, river].forEach((g) => { while (g.children.length) kill(g.children[0]); });
    const y0 = 0.182;
    for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) if (isRoad(i, j)) { const [x, z] = cxz(i, j), m = new T.Mesh(rr0, roadM); m.position.set(x, y0 + 0.002, z); roads.add(m); }
    for (let i = 0; i < GX; i += 3) { const [x, z] = cxz(i, 7.5 - 0.5 + 0.5); const pole = X.cyl(0.012, 0.014, 0.55, "#78716c", { seg: 6 }); pole.position.set(x, y0, z - 0.02); util.add(pole); }
    { const [xa, za] = cxz(0, 7), [xb] = cxz(GX - 1, 7); const w = X.box(xb - xa, 0.008, 0.008, "#111827"); w.position.set((xa + xb) / 2, y0 + 0.52, za + 0.12); util.add(w); }
    const pts = []; for (let i = 0; i <= GX; i += 0.5) { const [x] = cxz(i - 0.5, 0); pts.push([x, y0 + 0.004, DZ - GZ * CW / 2 + rivZ(i) * CW]); }
    for (let q = 0; q < pts.length - 1; q++) { const a = pts[q], b = pts[q + 1], m = new T.Mesh(rivG, rivM); m.position.set((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2); m.rotation.set(0, -Math.atan2(b[2] - a[2], b[0] - a[0]), 0); m.scale.set(Math.hypot(b[0] - a[0], b[2] - a[2]) + 0.02, 1, 1); river.add(m); }
    for (let q = 0; q < pts.length - 1; q++) { const a = pts[q], b = pts[q + 1], m = new T.Mesh(fzG, fzM); m.position.set((a[0] + b[0]) / 2, a[1] + 0.001, (a[2] + b[2]) / 2); m.rotation.set(0, -Math.atan2(b[2] - a[2], b[0] - a[0]), 0); m.scale.set(Math.hypot(b[0] - a[0], b[2] - a[2]) + 0.02, 1, 1); river.add(m); }
    const [cx, cz] = cxz(CEN[0] - 0.5, CEN[1] - 0.5); cenG.position.set(cx, 0.18, cz);
  }
  const rr0 = keep(new T.PlaneGeometry(CW, CW)); rr0.rotateX(-Math.PI / 2); rr0.userData.keep = true;
  const rivG = new T.BoxGeometry(1, 0.01, CW * 0.7); rivG.userData.keep = true; const rivM = X.mat("#3b82f6", { r: 0.25, m: 0.1 }); rivM.userData.keep = true;
  const fzG = new T.PlaneGeometry(1, CW * 3.2); fzG.rotateX(-Math.PI / 2); fzG.userData.keep = true; const fzM = basic(X, { c: "#60a5fa", op: 0.22 }); fzM.userData.keep = true;
  /* ---- үнэлгээ ---- */
  const salesN = () => D.S.slice(0, +X.p.ns);
  const xrow = (p, t) => { const v = [1]; if (X.p.vA) v.push(Math.log(p.A)); if (X.p.vD) v.push(p.d); if (X.p.vU) v.push(p.U); if (X.p.vR) v.push(p.R); if (X.p.vS) v.push(p.S); if (X.p.vF) v.push(p.F); v.push(t); return v; };
  const vnames = () => ["β0 (тогтмол)", ...VAR.filter(([k]) => X.p[k]).map(([, n]) => n), "t, сар (хугацаа)"];
  function ols(rows, y) {
    const n = rows.length, p = rows[0].length; if (n <= p + 1) return null;
    const XtX = [...Array(p)].map(() => new Array(p).fill(0)), Xty = new Array(p).fill(0);
    rows.forEach((r, q) => { for (let a = 0; a < p; a++) { Xty[a] += r[a] * y[q]; for (let b = 0; b < p; b++) XtX[a][b] += r[a] * r[b]; } });
    const iv = inv(XtX); if (!iv) return null; const b = iv.inv.map((r) => sum(r.map((v, j) => v * Xty[j])));
    const e = rows.map((r, q) => y[q] - sum(r.map((v, j) => v * b[j]))), sse = sum(e.map((v) => v * v)), ym = mean(y), sst = sum(y.map((v) => (v - ym) ** 2)), s2 = sse / (n - p);
    const se = iv.inv.map((r, j) => Math.sqrt(Math.max(0, r[j] * s2))), R2 = 1 - sse / sst, R2a = 1 - (1 - R2) * (n - 1) / (n - p);
    return { b, se, t: b.map((v, j) => v / (se[j] || 1e-12)), e, s: Math.sqrt(s2), R2, R2a, n, p };
  }
  function fit() {
    let S = salesN(); const rows = () => S.map((s) => xrow(D.P[s.q], s.t)), ys = () => S.map((s) => Math.log(s.p));
    let R = ols(rows(), ys()); if (!R) return null; let removed = 0;
    if (X.p.out) { const keepS = S.filter((_, q) => Math.abs(R.e[q] / R.s) <= 2.5); removed = S.length - keepS.length; S = keepS; R = ols(rows(), ys()) || R; }
    const Xr = rows(), p = Xr[0].length, vif = [];
    for (let j = 1; j < p - 1; j++) { const sub = Xr.map((r) => r.filter((_, c) => c !== j)), yj = Xr.map((r) => r[j]), o = ols(sub, yj); vif.push(o ? 1 / Math.max(1e-6, 1 - o.R2) : NaN); }
    reg = { ...R, S, removed, vif, names: vnames(), smear: mean(R.e.map((v) => Math.exp(v))) };
    // үерийн бүсийн үлдэгдэл (орхигдсон хувьсагч)
    const fe = S.map((s, q) => [D.P[s.q].F, R.e[q]]); reg.resF = mean(fe.filter(([f]) => f).map(([, e]) => e)); reg.resN = mean(fe.filter(([f]) => !f).map(([, e]) => e));
    return reg;
  }
  const bOf = (name) => { if (!reg) return null; const j = reg.names.indexOf(name); return j >= 0 ? reg.b[j] : null; };
  function predict(p) { return Math.exp(sum(xrow(p, 0).map((v, j) => v * reg.b[j]))) * reg.smear; }
  function massApp() { mass = D.P.map((p) => predict(p)); return mass; }
  function ratioStudy() {
    const gT = bOf("t, сар (хугацаа)") ?? 0, r = reg.S.map((s) => { const sp = s.p * Math.exp(-gT * s.t); return { a: mass[s.q], sp, r: mass[s.q] / sp }; });
    const rs = r.map((o) => o.r), med = median(rs), cod = 100 * mean(rs.map((v) => Math.abs(v - med))) / med, prd = mean(rs) / (sum(r.map((o) => o.a)) / sum(r.map((o) => o.sp)));
    rat = { r, rs, med, cod, prd, n: rs.length }; return rat;
  }
  function pickComps() {
    const s = D.P[D.SUB[subj]], m = +X.p.nc;
    const sc = salesN().map((x) => { const p = D.P[x.q]; return { x, sc: Math.hypot(p.i - s.i, p.j - s.j) / 3 + Math.abs(Math.log(p.A / s.A)) * 2 + Math.abs(p.U - s.U) * 1.5 + Math.abs(p.F - s.F) + x.t / 24 }; }).sort((a, b) => a.sc - b.sc);
    comps = sc.slice(0, m).map((o) => o.x); adj = null; return comps;
  }
  function applyAdj() {
    const s = D.P[D.SUB[subj]], aT = +X.p.aT / 100, aL = +X.p.aL / 100, aS = +X.p.aS / 100, aU = +X.p.aU / 100;
    const L = comps.map((c) => { const p = D.P[c.q], f = [aT * c.t / 12, aL * (p.d - s.d), aS * Math.log2(s.A / p.A), aU * (s.U - p.U)], v = c.p * f.reduce((a, x) => a * (1 + x), 1), gross = sum(f.map(Math.abs)); return { c, p, f, v, gross, net: f.reduce((a, x) => a * (1 + x), 1) - 1 }; });
    const w = L.map((o) => 1 / (0.05 + o.gross)), sw = sum(w), V = sum(L.map((o, q) => o.v * w[q])) / sw;
    adj = { L, V, tot: V * s.A, true: s.tv, err: (V / s.tv - 1) * 100, rng: [Math.min(...L.map((o) => o.gross)), Math.max(...L.map((o) => o.gross))] }; return adj;
  }
  function computeFee() {
    const s = D.P[D.SUB[subj]], base = ZONE[X.p.zone], K = 1 + 0.2 * s.U + 0.1 * s.R, feeY = base * s.A * (+X.p.fr / 100) * K, mv = mass ? mass[D.SUB[subj]] * s.A : adj ? adj.tot : s.tv * s.A, tax = mv * (+X.p.tr / 100);
    const NOI = 1.6 * 850000 - 1000000, inc = NOI / (+X.p.cap / 100); // жишээ: улаан буудай 1.6 т/га × 850 000 ₮/т − зардал 1.0 сая ₮/га
    fee = { base, K, feeY, tax, mv, NOI, inc }; return fee;
  }
  /* ---- зураглал ---- */
  const vr = () => { const a = mass || D.P.map((p) => p.tv); let lo = Infinity, hi = -Infinity; a.forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); }); return [Math.log(lo), Math.log(hi)]; };
  function paintParcels(hOnly) {
    const [lo, hi] = vr(), sold = new Set(salesN().map((s) => s.q)), resMap = X.p.mapv === "res" && reg, eByQ = new Map(); if (resMap) reg.S.forEach((s, q) => eByQ.set(s.q, reg.e[q]));
    const subQ = D.SUB[subj], cs = new Set(comps.map((c) => c.q)), e = ease(grow);
    D.P.forEach((p, q) => {
      const [x, z] = cxz(p.i, p.j); let h = 0.05, col = "#e7e5e4";
      if (p.riv) { h = 0.004; col = "#3b82f6"; }
      else if (resMap) { const ev = eByQ.get(q); if (ev != null) { const c = ramp(RAMP_DIV, clamp(ev / 0.5, -1, 1)); col = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; h = 0.06 + Math.abs(ev) * 0.8; } else { col = "#d6d3d1"; h = 0.03; } }
      else if (mass) { const t = (Math.log(mass[q]) - lo) / ((hi - lo) || 1), c = ramp(RAMP_HEAT, t); col = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; h = 0.04 + e * t * 1.3; }
      else if (sold.has(q)) { col = "#fde68a"; h = 0.08; }
      if (q === subQ) col = "#facc15"; if (cs.has(q)) col = "#ef4444";
      _p3.set(x, 0.182, z); _q.identity(); _s3.set(1, Math.max(0.004, h), 1); _m4.compose(_p3, _q, _s3); parc.setMatrixAt(q, _m4); if (!hOnly) { _c.copy(X.col(col)); parc.setColorAt(q, _c); }
    });
    parc.instanceMatrix.needsUpdate = true; if (parc.instanceColor && !hOnly) parc.instanceColor.needsUpdate = true;
    const sp = D.P[subQ], [sx, sz] = cxz(sp.i, sp.j); subjF.position.set(sx, 0.2 + (mass ? 0.04 + e * ((Math.log(mass[subQ]) - lo) / ((hi - lo) || 1)) * 1.3 : 0.05), sz);
    signs.forEach((g, q) => { const c = comps[q]; g.visible = !!c; if (c) { const p = D.P[c.q], [x, z] = cxz(p.i, p.j); g.position.set(x + CW * 0.3, 0.18, z + CW * 0.3); } });
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const s = D.P[D.SUB[subj]];
    txt(c, `Субъект №${subj + 1}: ${nf(s.A, 0)} м², ${nf(s.d, 2)} км, шугам ${s.U ? "✓" : "—"}, зам ${s.R ? "✓" : "—"}`, 8, 12, { f: F(10.5, 800), c: "#fde68a" });
    if (!comps.length) { txt(c, "«Харьцуулах сонгох» товчийг дарна", W / 2, H / 2, { f: F(12, 700), c: "#94a3b8", a: "center" }); return; }
    const ws = [22, 58, 40, 46, 44, 46, 70], hd = ["№", "₮/м²", "Хуг.", "Байрш.", "Талб.", "Шугам", "Залр. ₮/м²"], y0 = 30, rh = 22;
    let x = 6; hd.forEach((h, q) => { txt(c, h, x + ws[q] - 4, y0, { f: F(10, 800), c: "#93c5fd", a: "right" }); x += ws[q]; });
    comps.forEach((cp, q) => {
      const o = adj && adj.L[q], cells = [String(q + 1), ni(cp.p), o ? nfs(o.f[0] * 100, 0) + "%" : `${cp.t} сар`, o ? nfs(o.f[1] * 100, 0) + "%" : nf(D.P[cp.q].d, 1), o ? nfs(o.f[2] * 100, 0) + "%" : ni(D.P[cp.q].A), o ? nfs(o.f[3] * 100, 0) + "%" : D.P[cp.q].U ? "✓" : "—", o ? ni(o.v) : "—"];
      x = 6; cells.forEach((v, k) => { txt(c, v, x + ws[k] - 4, y0 + (q + 1) * rh, { f: FM(10.5, 700), c: cp.out ? "#fca5a5" : "#e2e8f0", a: "right" }); x += ws[k]; });
    });
    if (adj) txt(c, `Нэгтгэсэн: ${ni(adj.V)} ₮/м² × ${ni(s.A)} м² = ${nf(adj.tot / 1e6, 1)} сая ₮`, 8, H - 14, { f: F(11, 800), c: "#86efac" });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, reg ? `OLS: ln(P/м²), n = ${reg.n}${reg.removed ? ` (−${reg.removed} хэт утга)` : ""}` : "Регрессийн гаралт", 24, 36, { f: F(30, 800), c: "#e2e8f0" });
    if (reg) { reg.names.forEach((n, j) => { const y = 84 + j * 44, sig = Math.abs(reg.t[j]) > 2; txt(c, n.slice(0, 26), 24, y, { f: F(24, 700), c: "#cbd5e1" }); txt(c, nfs(reg.b[j], 4), 560, y, { f: FM(24, 700), c: "#f8fafc", a: "right" }); txt(c, `t = ${nfs(reg.t[j], 1)}`, 760, y, { f: FM(24, 700), c: sig ? "#86efac" : "#fca5a5", a: "right" }); if (j > 0 && j < reg.names.length - 1) txt(c, `VIF ${nf(reg.vif[j - 1], 1)}`, 990, y, { f: FM(20, 700), c: reg.vif[j - 1] > 5 ? "#fca5a5" : "#94a3b8", a: "right" }); });
      txt(c, `R² = ${reg.R2.toFixed(3)}   R²adj = ${reg.R2a.toFixed(3)}   s = ${reg.s.toFixed(3)}`, 24, H - 70, { f: FM(26, 700), c: "#fde68a" }); }
    if (rat) txt(c, `Медиан ${rat.med.toFixed(3)}  COD ${nf(rat.cod, 1)}  PRD ${rat.prd.toFixed(3)}`, 24, H - 28, { f: FM(26, 700), c: rat.cod <= 20 && rat.prd >= 0.98 && rat.prd <= 1.03 ? "#86efac" : "#fca5a5" });
    mon.refresh();
  }
  function chart() {
    const v = X.p.chartv;
    if (v === "ratio" && rat) { const nb = 14, lo = 0.4, hi = 1.8, h = new Array(nb).fill(0); rat.rs.forEach((r) => h[clamp(Math.floor((r - lo) / (hi - lo) * nb), 0, nb - 1)]++); X.chartCfg({ x: "Харьцаа (үнэлгээ/борлуулалт)", y: "Борлуулалтын тоо", type: "line", series: [], xr: null, yr: null, lines: [] }); X.bars(h.map((n, i) => [(lo + (i + 0.5) * (hi - lo) / nb).toFixed(2), n, Math.abs(lo + (i + 0.5) * (hi - lo) / nb - 1) < 0.1 ? "#16a34a" : "#f59e0b"])); return; }
    if (v === "dist") {
      const S = salesN(), mx = Math.max(...S.map((s) => D.P[s.q].d)), lam = bOf("Төв хүртэлх зай, км");
      X.chartCfg({ x: "Төв хүртэлх зай, км", y: "Үнэ, мян.₮/м²", type: "scatter", series: [{ n: "Борлуулалт", c: "#2563eb" }, { n: "Зах зээлийн бус", c: "#dc2626" }, { n: lam != null ? `P = P0·e^(−${nf(-lam, 3)}·d)` : "", c: "#0f172a" }], xr: [0, Math.ceil(mx)], yr: null, lines: [] }); X.bars(null);
      X.plotSet(0, S.filter((s) => !s.out).map((s) => [+D.P[s.q].d.toFixed(3), +(s.p / 1000).toPrecision(4)])); X.plotSet(1, S.filter((s) => s.out).map((s) => [+D.P[s.q].d.toFixed(3), +(s.p / 1000).toPrecision(4)]));
      if (lam != null) { const P0 = mean(S.map((s) => s.p * Math.exp(-lam * D.P[s.q].d))); X.plotSet(2, Array.from({ length: 31 }, (_, q) => { const d = q / 30 * mx; return [+d.toFixed(3), +(P0 * Math.exp(lam * d) / 1000).toPrecision(4)]; })); }
      return;
    }
    const S = reg ? reg.S : salesN(), pts = mass ? S.map((s) => [+(mass[s.q] / 1000).toPrecision(4), +(s.p / 1000).toPrecision(4)]) : [], mx = pts.length ? Math.max(...pts.flat()) : 1;
    X.chartCfg({ x: "Үнэлсэн (загвар), мян.₮/м²", y: "Борлуулалтын үнэ, мян.₮/м²", type: "scatter", series: [{ n: "Борлуулалт", c: "#2563eb" }, { n: "1:1", c: "#0f172a" }], xr: [0, mx * 1.05], yr: [0, mx * 1.05], lines: [] }); X.bars(null);
    X.plotSet(0, pts); X.plotSet(1, Array.from({ length: 21 }, (_, q) => [+(q / 20 * mx).toPrecision(4), +(q / 20 * mx).toPrecision(4)]));
  }
  function full() { paintParcels(); drawOv(); drawMon(); chart(); }
  const I = {
    title: "Газрын үнэлгээ: зах зээлийн харьцуулалтын арга, олон хүчин зүйлийн регресс (масс үнэлгээ), үнэлгээний бүс, төлбөрийн тооцоо",
    goal: "Борлуулалтын мэдээнд тулгуурлан <b>харьцуулах аргаар</b> (байршил, талбай, дэд бүтэц, хугацааны залруулга) нэгж талбарын зах зээлийн үнийг тогтоох; <b>гедоник регресс</b>-ийн загвар байгуулж бүх талбарыг масс үнэлгээгээр үнэлэн <b>COD, PRD</b> үзүүлэлтээр чанарыг шалгах; үнэлгээний бүс, зэрэглэлийн суурь үнэлгээнээс газрын төлбөр, татварыг тооцоолж, ХАА-н газрыг орлогын аргаар үнэлэх.",
    kit: ["Газрын кадастрын мэдээллийн сан, борлуулалт/түрээсийн хэлцлийн бүртгэл", "GIS давхарга (төв хүртэлх зай, зам, инженерийн шугам сүлжээ)", "Статистикийн программ", "Засгийн газрын тогтоолын газрын үнэлгээний тойрог, суурь үнэлгээ"],
    theory: "<p><b>Харьцуулалтын арга:</b> <b>V = P<sub>comp</sub> × Π(1 + adj<sub>i</sub>)</b> — хугацаа, байршил, талбай, дэд бүтэц, хэлбэр, эрхийн залруулга (субъектод тааруулна). Нийт (gross) залруулга бага борлуулалтад их жин өгч нэгтгэнэ (w ∝ 1/Σ|adj|); gross &gt; 25 % бол харьцуулалт сул.</p>" +
      "<p><b>Гедоник загвар:</b> <b>ln(P/м²) = β<sub>0</sub> + β<sub>1</sub>·ln(талбай) + β<sub>2</sub>·зай<sub>төв</sub> + β<sub>3</sub>·шугам + β<sub>4</sub>·зам + β<sub>5</sub>·налуу + ε</b>; <b>β = (X<sup>T</sup>X)<sup>−1</sup>X<sup>T</sup>y</b>; R², R²<sub>adj</sub>, t = β/SE (|t| &gt; 2 — ач холбогдолтой), <b>VIF = 1/(1 − R<sub>j</sub>²)</b> (&gt; 5 — олон шугаман хамаарал). Хувьсагч орхивол (жишээ: үерийн бүс) үлдэгдэл орон зайд бөөгнөрнө. Зайн бууралт <b>P = P<sub>0</sub>·e<sup>−λ·d</sup></b>.</p>" +
      "<p><b>Харьцааны судалгаа (IAAO):</b> харьцаа = үнэлгээ/борлуулалт; медиан 0.90–1.10; <b>COD = 100·mean|r<sub>i</sub> − медиан|/медиан</b> (орон сууц ≤ 15, сул газар ≤ 20); <b>PRD = дундаж харьцаа / жигнэсэн дундаж харьцаа</b> (0.98–1.03; &gt; 1.03 — регрессив: үнэтэй газрыг дутуу үнэлнэ).</p>" +
      "<p><b>Орлогын арга:</b> <b>V = NOI/R</b> (тариалан: ургац × үнэ − зардал; R 8–15 %); DCF. <b>Газрын төлбөр</b> = суурь үнэлгээ (₮/м², тойрог, зэрэглэл) × талбай × хувь × итгэлцүүр; үл хөдлөх хөрөнгийн албан татвар 0.6–2 % (энд тоонууд <i>жишээ</i> — хүчин төгөлдөр тогтоолоор шалгана).</p>",
    safety: "Тооцооллын ажил; үнэлгээчний ёс зүй, ашиг сонирхлын зөрчлөөс зайлсхийх, хувийн мэдээлэл хамгаалах.",
    steps: ["Үнэлэх талбарыг сонгож шинж чанарыг тодорхойлно", "3–5 харьцуулах борлуулалтыг сонгож залруулгын хүснэгт бөглөнө", "Зах зээлийн үнийг нэгтгэн дүгнэнэ", "Борлуулалтын түүврээр регрессийн загвар байгуулж коэффициентийг тайлбарлана", "Бүх талбарыг үнэлж COD, PRD-ээр шалгана", "Үнэлгээний бүсийн суурь үнээр төлбөрийг тооцоолно"],
    params: [
      { k: "mk", n: "Зах зээл", opts: Object.entries(MK).map(([k, v]) => [k, v.n]), v: "ger" },
      { k: "subj", n: "Үнэлэх талбар", min: 1, max: 12, step: 1, v: 1 },
      { k: "nc", n: "Харьцуулах борлуулалт", min: 3, max: 6, step: 1, v: 4 },
      { k: "aT", n: "Залруулга: хугацаа (жилд)", u: "%", min: -30, max: 30, step: 1, v: 0 },
      { k: "aL", n: "Залруулга: байршил (төвөөс 1 км тутам)", u: "%", min: -30, max: 30, step: 1, v: 0 },
      { k: "aS", n: "Залруулга: талбай (2 дахин том тутам)", u: "%", min: -30, max: 30, step: 1, v: 0 },
      { k: "aU", n: "Залруулга: инженерийн шугам", u: "%", min: -30, max: 30, step: 1, v: 0 },
      ...VAR.map(([k, n]) => ({ k, n: `Хувьсагч: ${n}`, bool: true, v: k !== "vF" })),
      { k: "ns", n: "Борлуулалтын түүвэр", min: 30, max: 300, step: 10, v: 120 },
      { k: "out", n: "Хэт утгыг шүүх (|e/s| > 2.5)", bool: true, v: false },
      { k: "cap", n: "Капиталжуулалтын хувь R", u: "%", min: 6, max: 20, step: 0.5, v: 12 },
      { k: "zone", n: "Үнэлгээний тойрог (зэрэглэл)", opts: Object.keys(ZONE).map((z) => [z, `${z} — ${ni(ZONE[z])} ₮/м² (жишээ)`]), v: "III" },
      { k: "fr", n: "Газрын төлбөрийн хувь (жишээ)", u: "%", min: 0.1, max: 3, step: 0.1, v: 1 },
      { k: "tr", n: "ҮХХ албан татвар", u: "%", min: 0.6, max: 2, step: 0.1, v: 0.6 },
      { k: "mapv", n: "Газрын зураг", opts: [["val", "Үнэ ₮/м² (өндөр, өнгө)"], ["res", "Регрессийн үлдэгдэл"]], v: "val" },
      { k: "chartv", n: "График", opts: [["pred", "Загвар ↔ борлуулалт (1:1)"], ["dist", "Үнэ ↔ төвөөс зай"], ["ratio", "Харьцааны гистограмм"]], v: "dist" },
    ],
    actions: [{ k: "comps", n: "Харьцуулах сонгох", pri: true, icon: "play" }, { k: "adj", n: "Залруулга хэрэглэх" }, { k: "fit", n: "Регресс байгуулах" }, { k: "mass", n: "Масс үнэлгээ" }, { k: "ratio", n: "Харьцааны судалгаа" }, { k: "fee", n: "Төлбөр тооцох" }],
    chart: { x: "Төв хүртэлх зай, км", y: "Үнэ, мян.₮/м²", type: "scatter" },
    cols: ["Харьцуулах", "Үнэ, ₮/м²", "Хугацаа", "Байршил", "Талбай", "Дэд бүтэц", "Залруулсан үнэ"],
    view: { pos: [-0.2, 7.8, 8.8], target: [0.1, 0.5, -0.1] },
    reset() { X.clearRows(); X.result(null); subj = +X.p.subj - 1; gen(); full(); X.step(0); },
    onParam(k) {
      if (k === "mk") { gen(); full(); return; }
      if (k === "subj") { subj = clamp(+X.p.subj - 1, 0, 11); comps = []; adj = null; fee = null; X.step(0); full(); return; }
      if (k === "nc") { if (comps.length) { pickComps(); if (adj) applyAdj(); } full(); return; }
      if (["aT", "aL", "aS", "aU"].includes(k)) { if (adj) applyAdj(); drawOv(); return; }
      if (k.startsWith("v") && VAR.some(([v]) => v === k) || k === "ns" || k === "out") { if (k === "ns") { comps = []; adj = null; } if (reg) { fit(); if (mass) massApp(); if (rat) ratioStudy(); } full(); return; }
      if (["cap", "zone", "fr", "tr"].includes(k)) { if (fee) computeFee(); return; }
      if (k === "mapv") { paintParcels(); return; }
      if (k === "chartv") chart();
    },
    onAction(k) {
      const s = D.P[D.SUB[subj]];
      if (k === "comps") { pickComps(); X.step(0); X.step(1); full(); X.note(`${comps.length} борлуулалт сонгогдлоо${comps.some((c) => c.out) ? " — нэг нь зах зээлийн бус хэлцэл байж магадгүй (улаан)!" : ""}`, comps.some((c) => c.out)); }
      else if (k === "adj") {
        if (!comps.length) pickComps(); const a = applyAdj(); X.step(2); full(); X.clearRows();
        a.L.forEach((o, q) => X.row([`№${q + 1}${o.c.out ? " (!)" : ""}`, Math.round(o.c.p), `${nfs(o.f[0] * 100, 1)} %`, `${nfs(o.f[1] * 100, 1)} %`, `${nfs(o.f[2] * 100, 1)} %`, `${nfs(o.f[3] * 100, 1)} %`, Math.round(o.v)]));
        X.row(["Нэгтгэсэн (w ∝ 1/gross)", "", "", "", "", "", Math.round(a.V)]);
        X.result(`Субъект №${subj + 1} (${ni(s.A)} м²): <b>${ni(a.V)} ₮/м²</b> → <b>${nf(a.tot / 1e6, 1)} сая ₮</b>. Gross залруулга ${nf(a.rng[0] * 100, 0)}–${nf(a.rng[1] * 100, 0)} %. Далд «үнэн» зах зээлийн үнэтэй зөрүү <b>${nfs(a.err, 1)} %</b>.` + (a.L.some((o) => o.c.out) ? " Харьцуулалтад зах зээлийн бус хэлцэл орсон — ганц муу харьцуулалт нэг үнэлгээг 100 борлуулалтын регрессээс хамаагүй их гажуудуулна." : "") + (reg ? "" : " Залруулгын хувийг регрессийн коэффициентоос тогтоож болно («Регресс байгуулах»)."));
      }
      else if (k === "fit") {
        const R = fit(); if (!R) { X.note("Түүвэр хэт бага эсвэл хувьсагч шугаман хамааралтай (XᵀX урвуугүй)", true); return; } X.step(3); X.setParam("mapv", "res"); full();
        const bd = bOf("Төв хүртэлх зай, км"), bt = bOf("t, сар (хугацаа)"), bu = bOf("Инженерийн шугам (0/1)"), ba = bOf("ln(талбай)");
        X.note(`R² = ${R.R2.toFixed(3)}; санал болгох залруулга: хугацаа ${nfs((Math.exp(-(bt ?? 0) * 12) - 1) * 100, 1)} %/жил, байршил ${bd != null ? nfs((Math.exp(-bd) - 1) * 100, 1) : "—"} %/км, талбай ${ba != null ? nfs((Math.pow(2, -ba) - 1) * 100, 1) : "—"} %/2×, шугам ${bu != null ? nfs((Math.exp(bu) - 1) * 100, 1) : "—"} %`);
        X.result(`OLS ln(P/м²), n = ${R.n}${R.removed ? ` (${R.removed} хэт утга хасав)` : ""}: ${R.names.map((n, j) => `${n} ${nfs(R.b[j], 4)} (t = ${nfs(R.t[j], 1)})`).join("; ")}. <b>R² = ${R.R2.toFixed(3)}</b>, R²adj = ${R.R2a.toFixed(3)}, VIF max ${nf(Math.max(...R.vif.filter(Number.isFinite), 1), 1)}.` + (!X.p.vF ? ` Үерийн бүсийн дундаж үлдэгдэл <b>${nfs(R.resF, 3)}</b> (бусад ${nfs(R.resN, 3)}) — орхигдсон хувьсагч үлдэгдлийг орон зайд бөөгнөрүүлж байна (зураг дээр хөх/улаан бүс).` : " Үерийн бүсийг оруулснаар үлдэгдэл жигд тархав.") + " Байршил үнийн ихэнхийг тайлбарлана.");
      }
      else if (k === "mass") { if (!reg && !fit()) return; massApp(); grow = 0.001; X.setParam("mapv", "val"); X.setParam("chartv", "pred"); full(); X.step(4); const v = mass[D.SUB[subj]]; X.note(`Субъект №${subj + 1}: масс үнэлгээ ${ni(v)} ₮/м² (харьцуулалт ${adj ? ni(adj.V) : "—"})`); }
      else if (k === "ratio") {
        if (!reg && !fit()) return; if (!mass) massApp(); const r = ratioStudy(); X.step(4); X.setParam("chartv", "ratio"); full();
        const okM = r.med >= 0.9 && r.med <= 1.1, okC = r.cod <= (X.p.mk === "ger" || X.p.mk === "aim" ? 15 : 20), okP = r.prd >= 0.98 && r.prd <= 1.03;
        X.result(`Харьцааны судалгаа (n = ${r.n}): медиан <b>${r.med.toFixed(3)}</b> ${okM ? "✓" : "✗"}, <b>COD = ${nf(r.cod, 1)}</b> ${okC ? "✓" : "✗ (жигд бус)"}, <b>PRD = ${r.prd.toFixed(3)}</b> ${okP ? "✓" : r.prd > 1.03 ? "✗ регрессив — үнэтэй газрыг дутуу үнэлж байна" : "✗ прогрессив"}. Загварыг R²-аар бус, жигд байдал (COD) ба үнийн түвшин хоорондын шударга байдлаар (PRD) дүгнэнэ.` + (X.p.out ? "" : " Хэт утга (зах зээлийн бус хэлцэл) COD-г өсгөж байж магадгүй — шүүлтүүрийг асаагаад дахин шалгана."));
      }
      else if (k === "fee") {
        const f = computeFee(); X.step(5);
        X.result(`Тойрог ${X.p.zone}: суурь үнэлгээ ${ni(f.base)} ₮/м² × ${ni(s.A)} м² × ${X.p.fr} % × итгэлцүүр ${f.K.toFixed(2)} = <b>${ni(f.feeY)} ₮/жил</b> газрын төлбөр (жишээ хувь). Зах зээлийн үнэ ${nf(f.mv / 1e6, 1)} сая ₮ × ${X.p.tr} % = ҮХХ албан татвар <b>${ni(f.tax)} ₮/жил</b>. Тариалангийн газрын орлогын үнэлгээ: NOI = 1.6 т/га × 850 000 ₮/т − 1 000 000 ₮/га = ${ni(f.NOI)} ₮/га; V = NOI/R = <b>${ni(f.inc)} ₮/га</b> (R = ${X.p.cap} %).`);
      }
    },
    tick(dt, t) {
      if (grow > 0 && grow < 1) { grow = Math.min(1, grow + dt / 1.3); if (gg(dt) || grow >= 1) paintParcels(grow < 1); }
      signs.forEach((g, q) => { if (g.visible) g.rotation.y = Math.sin(t * 1.5 + q) * 0.15; });
      subjF.children.forEach((b) => (b.material.emissiveIntensity = 0.6 + 0.4 * Math.sin(t * 4)));
      if (gt(dt)) setL(lbl, `${D.M.n} · субъект №${subj + 1}${mass ? ` · масс үнэлгээ ${ni(mass[D.SUB[subj]])} ₮/м²` : adj ? ` · ${ni(adj.V)} ₮/м²` : ""}`);
    },
    read() {
      if (!D) return []; const s = D.P[D.SUB[subj]];
      return [["Субъектын үнэ", adj ? ni(adj.V) : mass ? ni(mass[D.SUB[subj]]) : "—", adj || mass ? "₮/м²" : ""], ["Нийт үнэ", adj ? nf(adj.tot / 1e6, 1) : mass ? nf(mass[D.SUB[subj]] * s.A / 1e6, 1) : "—", adj || mass ? "сая ₮" : ""],
        ["Gross залруулга", adj ? `${nf(adj.rng[0] * 100, 0)}–${nf(adj.rng[1] * 100, 0)}` : "—", adj ? "%" : ""], ["β (t)", reg ? reg.b.slice(1, -1).map((b, j) => `${nfs(b, 3)}(${nfs(reg.t[j + 1], 0)})`).join(" ") : "—"],
        ["R² / R²adj", reg ? `${reg.R2.toFixed(3)} / ${reg.R2a.toFixed(3)}` : "—"], ["Медиан харьцаа", rat ? rat.med.toFixed(3) : "—"], ["COD", rat ? nf(rat.cod, 1) : "—"], ["PRD", rat ? rat.prd.toFixed(3) : "—"],
        ["Газрын төлбөр / татвар", fee ? `${ni(fee.feeY)} / ${ni(fee.tax)}` : "—", fee ? "₮/жил" : ""], ["Тариалангийн орлогын үнэ", ni(((1.6 * 850000 - 1000000) / (+X.p.cap / 100))), "₮/га"]];
    },
    busy: () => grow > 0 && grow < 1,
    snap: () => ({ c: comps.map((c) => D.S.indexOf(c)), a: !!adj, r: !!reg, m: !!mass, q: !!rat, f: !!fee }),
    load(s) { if (!s) return; if (mk !== X.p.mk) gen(); subj = clamp(+X.p.subj - 1, 0, 11); comps = (Array.isArray(s.c) ? s.c : []).map((i) => D.S[+i]).filter(Boolean).slice(0, 6); adj = s.a && comps.length ? applyAdj() : null; reg = s.r ? fit() : null; mass = s.m && reg ? massApp() : null; rat = s.q && mass ? ratioStudy() : null; fee = s.f ? computeFee() : null; grow = 1; full(); },
  };
  const gt = gate(5), gg = gate(12);
  return I;
};

/* ======================= scan.uav — дроны фотограмметр: GSD, давхцал, нислэгийн төлөвлөгөө, GCP-ийн геометр, RMSE, DSM-ийн эзлэхүүн ======================= */
// хялбар гүдгэр бүрхүүл (Эндрюгийн арга) — GCP-ийн тархалтын чанар
function hull2(P) { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (const q of p.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } return lo.slice(0, -1).concat(up.slice(0, -1)); }
SC.uav = (X) => {
  const TW = 7.2, TD = 4.8, TX = -1.0, TZ = 0.3, Y0 = 0.32, NX = 96, NY = 64;
  const CAM = { c20: { n: "20 МП, 1″, f 8.8 мм", nx: 5472, ny: 3648, p: 2.41e-6, f: 8.8e-3, mb: 8.5, tmin: 2.0 }, c45: { n: "45 МП, бүтэн кадр, f 35 мм", nx: 8192, ny: 5460, p: 4.39e-6, f: 35e-3, mb: 18, tmin: 1.0 }, c12: { n: "12 МП өргөн өнцөг, f 4.5 мм", nx: 4000, ny: 3000, p: 1.56e-6, f: 4.5e-3, mb: 5, tmin: 2.0 } };
  const SITE = {
    pile: { n: "Ил уурхайн овоолго (20 га)", W: 500, L: 400, vn: "овоолго", col: [[-30, "#4b5563"], [0, "#8a7f6c"], [10, "#6b6256"], [35, "#3f3a36"]],
      v: (x, y) => 33 * Math.max(0, 1 - (((x - 70) / 110) ** 2 + ((y + 20) / 85) ** 2)) ** 0.8, z(x, y) { return 0.02 * x + 3 * fbm(x / 90 + 5, y / 90, 71, 3) - 26 * Math.max(0, 1 - (((x + 150) / 85) ** 2 + ((y - 80) / 70) ** 2)) ** 0.7 + this.v(x, y); } },
    build: { n: "Барилгын талбай (5 га)", W: 250, L: 200, vn: "хөрсний овоолго", col: [[-6, "#78716c"], [0, "#a8977a"], [8, "#7c5f3f"]],
      v: (x, y) => 9 * Math.max(0, 1 - (((x - 70) / 32) ** 2 + ((y - 50) / 26) ** 2)), z(x, y) { const ex = Math.max(Math.abs(x + 40) / 40, Math.abs(y) / 30); return 0.6 * fbm(x / 40, y / 40, 73, 2) - 6 * clamp((1.25 - ex) / 0.25, 0, 1) + this.v(x, y); } },
    corr: { n: "Голын хөндийн зурвас (2 км)", W: 2000, L: 100, vn: "хайрган арал", col: [[-2, "#2563eb"], [0, "#9ca86b"], [8, "#6b8e3a"], [16, "#57534e"]],
      v: (x, y) => 4 * Math.max(0, 1 - Math.hypot((x - 300) / 60, (y - 8) / 14)), z(x, y) { const ry = 12 * Math.sin(x / 260); return 14 * ((y - ry) / 60) ** 2 - 1.5 * Math.exp(-(((y - ry) / 9) ** 2)) + 0.003 * x + 3 * fbm(x / 120, y / 60, 79, 3) + this.v(x, y); } },
    past: { n: "Толгодтой бэлчээр (60 га)", W: 1000, L: 600, vn: "толгод", col: [[-5, "#8ca35a"], [15, "#a3b26a"], [35, "#857e57"], [60, "#6b6550"]],
      v: (x, y) => 42 * Math.exp(-(((x - 200) ** 2 + (y + 100) ** 2) / (2 * 120 * 120))), z(x, y) { return 22 * fbm(x / 260, y / 260, 83, 4) + this.v(x, y); } },
  };
  const PAT = { cc: "Булангууд + төв", side: "Нэг талд", grid: "Жигд" };
  const CPN = [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3], [0, 0.2], [0.15, -0.1], [-0.15, 0.1], [0.42, 0.02], [-0.42, -0.02], [0.05, -0.38]];
  let zH = 0, ZC = null, BC = null, VC = null, IN = null, S = null, sk = "", sc = 1, vex = 1, EW = 0, EL = 0, plan = null, flown = 0, fly = -1, cnt = null, shots = 0, proc = 0, acc = null, vol = null, gcp = [], zmin = 0, zmax = 1, Vtrue = 0, Abase = 0;
  /* ---- 3D ---- */
  X.add(X.rbox(TW + 0.5, Y0, TD + 0.5, 0.06, "#4a4036", { r: 0.8 }), TX, 0, TZ);
  const tile = heightTile(X, TW, TD, 120, 80, 768, 512); tile.mesh.position.set(TX, Y0, TZ); X.g.add(tile.mesh); X.tag(tile.mesh, "Зураглах талбай (DEM) — нислэгийн өмнө газрын зураг, дараа нь давхцлын зураг / ортофото");
  const [oc, octx] = canvas(NX, NY), oimg = octx.createImageData(NX, NY);
  const fpG = new T.PlaneGeometry(1, 1); fpG.rotateX(-Math.PI / 2);
  const FPM = 700, fps = new T.InstancedMesh(fpG, new T.MeshBasicMaterial({ color: X.col("#38bdf8"), transparent: true, opacity: 0.05, depthWrite: false, side: T.DoubleSide, toneMapped: false }), FPM); fps.count = 0; fps.renderOrder = 6; X.g.add(fps); X.tag(fps, "Зургийн мөр (footprint) — давхцал хуримтлагдана");
  const path = lineBuf(X, 400, "#f59e0b", { strip: true }); X.g.add(path.L);
  const cone = new T.Mesh(new T.ConeGeometry(1, 1, 4, 1, true), basic(X, { c: "#fde047", op: 0.13, side: true })); cone.rotation.y = Math.PI / 4; X.g.add(cone);
  // дрон: их бие, 4 гар, мотор, сэнс, гимбал-камер, буух хөл
  const drone = new T.Group(); X.g.add(drone); X.tag(drone, "Мультиротор дрон: гимбалтай камер, RTK GNSS антен");
  const DS = 1.1, body = X.rbox(0.2 * DS, 0.07 * DS, 0.28 * DS, 0.02 * DS, "#e5e7eb", { r: 0.35 }); body.position.y = -0.035 * DS; drone.add(body);
  const rotors = [];
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz], q) => { const arm = X.box(0.2 * DS, 0.018 * DS, 0.02 * DS, "#374151"); arm.position.set(sx * 0.09 * DS, 0, sz * 0.09 * DS); arm.rotation.y = sx * sz > 0 ? -Math.PI / 4 : Math.PI / 4; drone.add(arm);
    const mot = X.cyl(0.022 * DS, 0.022 * DS, 0.04 * DS, "#111827", { m: 0.5, seg: 12 }); mot.position.set(sx * 0.16 * DS, -0.01 * DS, sz * 0.16 * DS); drone.add(mot);
    const rot = new T.Mesh(new T.CylinderGeometry(0.085 * DS, 0.085 * DS, 0.004 * DS, 20), basic(X, { c: "#94a3b8", op: 0.35 })); rot.position.set(sx * 0.16 * DS, 0.034 * DS, sz * 0.16 * DS); drone.add(rot); rotors.push(rot);
    const bl = X.box(0.17 * DS, 0.006 * DS, 0.018 * DS, "#1f2937"); bl.position.copy(rot.position); bl.position.y += 0.004 * DS; drone.add(bl); rotors.push(bl); });
  const gim = X.box(0.06 * DS, 0.05 * DS, 0.06 * DS, "#1f2937", { m: 0.4 }); gim.position.set(0, -0.11 * DS, 0.08 * DS); drone.add(gim); const lens = X.cyl(0.018 * DS, 0.018 * DS, 0.02 * DS, "#0f172a", { m: 0.7, seg: 12 }); lens.rotation.x = Math.PI; lens.position.set(0, -0.135 * DS, 0.08 * DS); drone.add(lens);
  const ant = X.cyl(0.02 * DS, 0.02 * DS, 0.03 * DS, "#f8fafc", { seg: 12 }); ant.position.y = 0.0; drone.add(ant);
  [-1, 1].forEach((s) => { const lg = X.box(0.008 * DS, 0.09 * DS, 0.2 * DS, "#9ca3af"); lg.position.set(s * 0.07 * DS, -0.12 * DS, 0); drone.add(lg); });
  const led = X.sphere(0.01, "#ef4444", { e: "#ef4444", ei: 2, seg: 8 }); led.position.set(0, -0.02, -0.08); drone.add(led);
  // GCP байнууд (шатрын хээ)
  const ctex2 = checkerTex(2), gcpM = []; for (let q = 0; q < 12; q++) { const m = new T.Mesh(new T.PlaneGeometry(0.13, 0.13), new T.MeshBasicMaterial({ map: ctex2, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.visible = false; X.g.add(m); X.tag(m, `GCP-${q + 1}: 60 × 60 см шатрын хээтэй бай, RTK GNSS-ээр хэмжинэ`); gcpM.push(m); }
  const cpM = []; for (let q = 0; q < CPN.length; q++) { const m = X.cyl(0.035, 0.035, 0.02, "#7c3aed", { seg: 12 }); m.visible = false; X.g.add(m); X.tag(m, `Шалгах цэг CP-${q + 1} (тэгшитгэлд оролцохгүй)`); cpM.push(m); }
  const pilot = person(X, { h: 0.75, vest: "#f97316" }); X.add(pilot.g, TX + TW / 2 + 0.5, 0, TZ + TD / 2 - 0.3, -2.4); const rc = X.box(0.12, 0.03, 0.08, "#111827"); rc.position.set(0, 0.5, 0.12); pilot.g.add(rc); pilot.armL.rotation.x = -1.0; pilot.armR.rotation.x = -1.0; X.tag(pilot.g, "Нисгэгч: удирдлагын пульттай, дроныг харааны шугамд байлгана");
  const surv = person(X, { h: 0.75, vest: "#22c55e" }); X.add(surv.g, TX - TW / 2 - 0.4, 0, TZ - TD / 2 + 0.6, 0.9); const pole = X.cyl(0.008, 0.008, 0.62, "#facc15", { seg: 6 }); pole.position.set(0.12, 0, 0.1); surv.g.add(pole); const gnss = X.cyl(0.05, 0.05, 0.025, "#f8fafc", { seg: 14 }); gnss.position.set(0.12, 0.62, 0.1); surv.g.add(gnss); surv.armR.rotation.x = -0.5; X.tag(surv.g, "Геодезич: RTK GNSS туйлаар GCP-ийн координатыг хэмжинэ");
  const pts = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ size: 0.035, vertexColors: true, transparent: true, opacity: 0, depthWrite: false })); const PN = 9000, pP = new Float32Array(PN * 3), pC = new Float32Array(PN * 3); pts.geometry.setAttribute("position", new T.BufferAttribute(pP, 3)); pts.geometry.setAttribute("color", new T.BufferAttribute(pC, 3)); pts.frustumCulled = false; X.g.add(pts); X.tag(pts, "SfM-ийн нягт цэгэн үүл (DSM)");
  const ov = X.overlay({ title: "Нислэгийн төлөвлөгөө", w: 300, h: 200 });
  const lbl = X.label("", drone, { cls: "big" });
  /* ---- геометр ---- */
  const toW = (x, y) => [TX + x * sc, TZ - y * sc];
  const zAt = (x, y) => S.z(x, y);
  const yAt = (x, y) => Y0 + (zAt(x, y) - zmin) * sc * vex;
  function site() {
    S = SITE[X.p.site]; sk = X.p.site; sc = Math.min(TW / (S.W * 1.12), TD / (S.L * 1.12)); EW = TW / sc; EL = TD / sc;
    zmin = Infinity; zmax = -Infinity; for (let j = 0; j <= 40; j++) for (let i = 0; i <= 60; i++) { const z = S.z((i / 60 - 0.5) * EW, (0.5 - j / 40) * EL); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
    vex = clamp(0.75 / ((zmax - zmin) * sc), 1, 8); zH = S.z(S.W / 2 * 0.95, -S.L / 2 * 0.95); // хөөрөх цэгийн өндөр — H (AGL) түүнээс
    tile.setH((u, v) => (S.z((u - 0.5) * EW, (0.5 - v) * EL) - zmin) * sc * vex);
    let V = 0, A = 0; const n = 160, dx = S.W / n, dy = S.L / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = S.v(-S.W / 2 + (i + 0.5) * dx, -S.L / 2 + (j + 0.5) * dy); if (h > 0.05) { V += h * dx * dy; A += dx * dy; } } Vtrue = V; Abase = A;
    const r = rng(strSeed(sk) % 9999 + 1); CPN.forEach((c, q) => { const x = c[0] * S.W, y = c[1] * S.L, [wx, wz] = toW(x, y); cpM[q].position.set(wx, yAt(x, y) + 0.005, wz); cpM[q].visible = true; c.e = [gss(r), gss(r), gss(r)]; });
    // нүдний кэш: өндөр, өнгө × сүүдэр, эзлэхүүний объект, талбайн дотор эсэх
    ZC = new Float32Array(NX * NY); BC = new Float32Array(NX * NY * 3); VC = new Uint8Array(NX * NY); IN = new Uint8Array(NX * NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = (i + 0.5) / NX * EW - EW / 2, y = EL / 2 - (j + 0.5) / NY * EL, z = zAt(x, y), h = hs(x, y); ZC[k] = z; let c = ramp(S.col, z); if (S.v(x, y) > 0.3 && sk !== "past") c = c.map((v) => v * 0.85); BC[k * 3] = c[0] * h; BC[k * 3 + 1] = c[1] * h; BC[k * 3 + 2] = c[2] * h; VC[k] = S.v(x, y) > 0.05 ? 1 : 0; IN[k] = Math.abs(x) <= S.W / 2 && Math.abs(y) <= S.L / 2 ? 1 : 0; }
    const [sx, sz] = toW(-S.W / 2 * 0.9, -S.L / 2 * 0.95); surv.g.position.set(sx - 0.35, 0, Math.min(TZ + TD / 2 + 0.35, sz + 0.5));
  }
  function gcpPos() {
    const n = +X.p.ng, pat = X.p.pat, out = [];
    if (pat === "grid") { const cols = clamp(Math.round(Math.sqrt(n * S.W / S.L)), 1, Math.max(1, n)), rows = Math.max(1, Math.ceil(n / cols)); for (let q = 0; q < n; q++) { const c = q % cols, rr2 = Math.floor(q / cols); out.push([(cols === 1 ? 0 : c / (cols - 1) - 0.5) * 0.9, (rows === 1 ? 0 : rr2 / (rows - 1) - 0.5) * 0.9]); } }
    else { const L = pat === "cc" ? [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45], [0, 0], [0, -0.45], [0, 0.45], [-0.45, 0], [0.45, 0], [-0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]] : [[-0.45, -0.45], [-0.45, 0.45], [-0.45, 0], [-0.36, -0.2], [-0.36, 0.25], [-0.45, -0.22], [-0.45, 0.22], [-0.3, 0], [-0.38, -0.4], [-0.38, 0.4], [-0.3, -0.3], [-0.3, 0.3]]; for (let q = 0; q < n; q++) out.push(L[q]); }
    gcp = out.map(([u, v]) => [u * S.W, v * S.L]);
    gcpM.forEach((m, q) => { const g = gcp[q]; m.visible = !!g; if (g) { const [x, z] = toW(g[0], g[1]); m.position.set(x, yAt(g[0], g[1]) + 0.006, z); } });
  }
  function calc() {
    const C = CAM[X.p.cam], H = +X.p.h, pf = +X.p.pf / 100, ps = +X.p.ps / 100, v = +X.p.v, te = 1 / +X.p.sh;
    const gsd = H * C.p / C.f, Wf = gsd * C.nx, Lf = gsd * C.ny, B = Lf * (1 - pf), A = Wf * (1 - ps);
    const len = S.W, wid = S.L, lines = Math.ceil(wid / A) + 1, ppl = Math.ceil(len / B) + 1, photos = lines * ppl;
    const tr = B / v, slow = tr < C.tmin, Beff = slow ? v * C.tmin : B, pfE = 1 - Beff / Lf, blur = v * te / gsd;
    const pathL = lines * len + (lines - 1) * A + 400, tFl = pathL / v + lines * 10 + 60, wind = +X.p.wind, bat = 25 * 60 / (1 + 0.035 * wind), nb = Math.ceil(tFl / (bat * 0.85));
    const dh = zmax - zH, hiF = X.p.tf ? 1 : Math.max(0.2, (H - dh) / H), pfHi = 1 - Beff / (Lf * hiF), psHi = 1 - A / (Wf * hiF), gsdHi = gsd * hiF;
    const m = 1 / ((1 - pfE) * (1 - ps));
    plan = { C, H, gsd, Wf, Lf, B, Beff, A, lines, ppl, photos, tr, slow, pfE, blur, pathL, tFl, bat, nb, hiF, pfHi, psHi, gsdHi, m, gb: photos * C.mb / 1024, v, wind, H120: H > 120 };
    return plan;
  }
  // нислэгийн замын цэгүүд (могой хэлбэр): [x, y] — талбайн координат, м
  function photoXY() { if (plan.ph) return plan.ph; const P = plan, o = plan.ph = []; for (let k = 0; k < P.lines; k++) { const y = -(P.lines - 1) * P.A / 2 + k * P.A; for (let i = 0; i < P.ppl; i++) { const ii = k % 2 ? P.ppl - 1 - i : i; o.push([-(P.ppl - 1) * P.Beff / 2 + ii * P.Beff, y]); } } return o; }
  function stamp(n0, n1) {
    const P = plan, ph = photoXY(); for (let q = n0; q < Math.min(n1, ph.length); q++) {
      const [px, py] = ph[q], wx = P.Lf / 2, wy = P.Wf / 2;
      const i0 = Math.max(0, Math.floor(((px - wx * 1.3) / EW + 0.5) * NX)), i1 = Math.min(NX - 1, Math.ceil(((px + wx * 1.3) / EW + 0.5) * NX)), j0 = Math.max(0, Math.floor((0.5 - (py + wy * 1.3) / EL) * NY)), j1 = Math.min(NY - 1, Math.ceil((0.5 - (py - wy * 1.3) / EL) * NY));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.5) / NX * EW - EW / 2, y = EL / 2 - (j + 0.5) / NY * EL, f = X.p.tf ? 1 : Math.max(0.15, (P.H - (ZC[j * NX + i] - zH)) / P.H); if (Math.abs(x - px) <= wx * f && Math.abs(y - py) <= wy * f) cnt[j * NX + i]++; }
    }
  }
  function coverage() { let n = 0, ok = 0, s = 0, okV = 0, nV = 0; for (let k = 0; k < NX * NY; k++) { if (!IN[k]) continue; const c = cnt[k]; n++; s += c; if (c >= 3) ok++; if (VC[k]) { nV++; if (c >= 3) okV++; } } return { cov: ok / (n || 1) * 100, mean: s / (n || 1), covV: nV ? okV / nV : 1 }; }
  /* ---- нарийвчлал ---- */
  function errAt(x, y, P, G, e) {
    const g = P.gsd, rtk = !!X.p.rtk, Dm = (rtk ? 2.5 : 20) * g * (1 + P.wind / 30), diag = Math.hypot(S.W, S.L), n = G.length;
    const sxy = Math.hypot(0.9 * g * (1 + P.blur / 2), 0.012), sz = Math.hypot((P.H / P.Lf / Math.max(0.05, 1 - P.pfE)) * 0.32 * g / Math.sqrt(Math.max(1, P.m / 6)) * (P.covF || 1), 0.025);
    let bz = 0, bxy = 0, sysZ;
    if (!n) { bz = rtk ? 0.03 : 2.2; bxy = rtk ? 0.02 : 1.3; sysZ = Dm * ((Math.hypot(x, y) / (diag / 2)) ** 2 - 0.35); }
    else { let dn = Infinity; G.forEach((p) => (dn = Math.min(dn, Math.hypot(p[0] - x, p[1] - y)))); const H2 = hull2(G), ha = H2.length >= 3 ? pabs(H2) : 0, weak = n < 3 || ha < 0.04 * S.W * S.L;
      let dout = 0; if (weak) { const cx = mean(G.map((p) => p[0])), cy = mean(G.map((p) => p[1])); dout = Math.hypot(x - cx, y - cy); } else if (!pip(x, y, H2)) dout = dpoly(x, y, H2.concat([H2[0]]));
      sysZ = Dm * 2 * (dn / diag) ** 2 + (weak ? 0.6 : 0.3) * Dm * 4 * dout / diag; }
    return { z: bz + sysZ + e[2] * sz, xy: Math.hypot(bxy + 0.15 * Math.abs(sysZ) + e[0] * sxy, e[1] * sxy) };
  }
  function accuracy(G, P) { const E = CPN.map((c) => errAt(c[0] * S.W, c[1] * S.L, P, G, c.e)); return { xy: Math.sqrt(mean(E.map((e) => e.xy ** 2))), z: Math.sqrt(mean(E.map((e) => e.z ** 2))), E }; }
  function volume() { const P = plan, cv = coverage(), [cx, cy] = (() => { let sx = 0, sy = 0, sw = 0; for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) { const x = (i / 39 - 0.5) * S.W, y = (j / 39 - 0.5) * S.L, w = S.v(x, y); sx += x * w; sy += y * w; sw += w; } return [sx / sw, sy / sw]; })();
    const e = errAt(cx, cy, P, gcp, [0, 0, 0]), loss = (1 - cv.covV) * 0.35 * Vtrue, Vm = Vtrue + e.z * Abase - loss, U = 1.96 * Math.max(acc ? acc.z : e.z, 0.01) * Abase; vol = { Vm, U, err: (Vm / Vtrue - 1) * 100, loss }; return vol; }
  /* ---- зураглал ---- */
  const hs = (x, y) => { const d = 2, a = zAt(x + d, y) - zAt(x - d, y), b = zAt(x, y + d) - zAt(x, y - d); return clamp(0.82 + (-a + b) * 0.05 * vex / Math.max(1, S.W / 500), 0.45, 1.2); };
  function paintTex(modeT) {
    const d = oimg.data, P = plan, mexp = P ? P.m : 1;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i; let c;
      if (modeT === "ov" && cnt) { const n = cnt[k]; c = n === 0 ? [40, 40, 48] : n < 3 ? [220, 38, 38] : ramp(RAMP_HEAT, clamp(n / (mexp * 1.3), 0, 1)); }
      else { c = [BC[k * 3], BC[k * 3 + 1], BC[k * 3 + 2]]; if (modeT === "ortho" && cnt && cnt[k] < 3 && IN[k]) c = [10, 10, 12]; }
      d[k * 4] = clamp(c[0], 0, 255); d[k * 4 + 1] = clamp(c[1], 0, 255); d[k * 4 + 2] = clamp(c[2], 0, 255); d[k * 4 + 3] = 255;
    }
    octx.putImageData(oimg, 0, 0); const c = tile.ctx; c.imageSmoothingEnabled = modeT !== "ov"; c.drawImage(oc, 0, 0, 768, 512);
    const px = (x) => (x / EW + 0.5) * 768, py = (y) => (0.5 - y / EL) * 512;
    c.strokeStyle = "#f8fafc"; c.lineWidth = 3; c.setLineDash([12, 8]); c.strokeRect(px(-S.W / 2), py(S.L / 2), S.W / EW * 768, S.L / EL * 512); c.setLineDash([]);
    if (modeT === "map" && P) { c.strokeStyle = "rgba(245,158,11,.85)"; c.lineWidth = 2; for (let k = 0; k < P.lines; k++) { const y = -(P.lines - 1) * P.A / 2 + k * P.A; c.beginPath(); c.moveTo(px(-(P.ppl - 1) * P.Beff / 2), py(y)); c.lineTo(px((P.ppl - 1) * P.Beff / 2), py(y)); c.stroke(); } }
    tile.refresh();
  }
  function buildPath() {
    const P = plan, L = [], hD = Y0 + (zmax - zmin) * sc * vex + 0.35 + P.H / 120 * 1.3;
    for (let k = 0; k < P.lines && L.length < 398; k++) { const y = -(P.lines - 1) * P.A / 2 + k * P.A, xa = -(P.ppl - 1) * P.Beff / 2, xb = -xa, [a0, z0] = toW(k % 2 ? xb : xa, y), [a1, z1] = toW(k % 2 ? xa : xb, y); L.push([a0, hD, z0], [a1, hD, z1]); }
    path.set(L); plan.hD = hD; plan.poly = L;
  }
  function dronePos(u) { // u ∈ [0,1] — замын урт дагуу
    const L = plan.poly; if (!L || L.length < 2) return [TX + TW / 2 + 0.3, Y0, TZ + TD / 2 - 0.3]; let tot = 0; for (let q = 0; q < L.length - 1; q++) tot += Math.hypot(L[q + 1][0] - L[q][0], L[q + 1][2] - L[q][2]);
    let d = u * tot; for (let q = 0; q < L.length - 1; q++) { const s = Math.hypot(L[q + 1][0] - L[q][0], L[q + 1][2] - L[q][2]); if (d <= s) { const t = d / (s || 1); return [lerp(L[q][0], L[q + 1][0], t), L[q][1], lerp(L[q][2], L[q + 1][2], t)]; } d -= s; } return L[L.length - 1];
  }
  function placeFP(n) {
    const P = plan, ph = photoXY(), step = Math.max(1, Math.ceil(ph.length / FPM)); let c = 0; _q.identity();
    for (let q = 0; q < Math.min(n, ph.length) && c < FPM; q += step) { const [x, y] = ph[q], [wx, wz] = toW(x, y); _p3.set(wx, Y0 + (zmax - zmin) * sc * vex * 0.5 + 0.02 + (c % 7) * 0.002, wz); _s3.set(P.Lf * sc, 1, P.Wf * sc); _m4.compose(_p3, _q, _s3); fps.setMatrixAt(c++, _m4); }
    fps.count = c; fps.instanceMatrix.needsUpdate = true;
  }
  function cloud() {
    const r = rng(77), P = plan; let n = 0;
    for (let q = 0; q < PN; q++) { const x = (r() - 0.5) * S.W, y = (r() - 0.5) * S.L, i = clamp(Math.floor((x / EW + 0.5) * NX), 0, NX - 1), j = clamp(Math.floor((0.5 - y / EL) * NY), 0, NY - 1); if (cnt && cnt[j * NX + i] < 3) continue;
      const e = errAt(x, y, P, gcp, [gss(r), gss(r), gss(r)]), [wx, wz] = toW(x, y), z = zAt(x, y) + e.z; pP[n * 3] = wx; pP[n * 3 + 1] = Y0 + (z - zmin) * sc * vex + 0.012; pP[n * 3 + 2] = wz; const c = ramp(S.col, zAt(x, y)); pC[n * 3] = c[0] / 255; pC[n * 3 + 1] = c[1] / 255; pC[n * 3 + 2] = c[2] / 255; n++; }
    pts.geometry.setDrawRange(0, n); pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.color.needsUpdate = true; pts.geometry.computeBoundingSphere();
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, P = plan; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); if (!P) return;
    const L = [["GSD = H·p/f", `${nf(P.gsd * 100, 2)} см`], ["Мөр W × L", `${nf(P.Wf, 0)} × ${nf(P.Lf, 0)} м`], ["Суурь B / зай A", `${nf(P.Beff, 1)} / ${nf(P.A, 1)} м`], ["Шугам × зураг", `${P.lines} × ${P.ppl} = ${ni(P.photos)}`], ["Гох t = B/v", `${nf(P.tr, 2)} с${P.slow ? " ⚠ < " + P.C.tmin + " с" : ""}`], ["Бүдгэрэл", `${nf(P.blur, 2)} px${P.blur > 0.7 ? " ⚠" : ""}`], ["Хугацаа", `${nf(P.tFl / 60, 1)} мин · ${P.nb} батарей`], ["Өндөр газарт давхцал", `${nf(P.pfHi * 100, 0)} / ${nf(P.psHi * 100, 0)} %`]];
    L.forEach(([a, b], q) => { txt(c, a, 10, 16 + q * 22, { f: F(11, 700), c: "#94a3b8" }); txt(c, b, W - 10, 16 + q * 22, { f: FM(12, 700), c: (b.includes("⚠") ? "#fca5a5" : "#e2e8f0"), a: "right" }); });
    if (P.H120) txt(c, "⚠ 120 м-ээс дээш — ИНЕГ-ийн зөвшөөрөл шаардлагатай", 10, H - 10, { f: F(10.5, 800), c: "#fca5a5" });
  }
  function chart() {
    if (X.p.chartv === "h") {
      const C = CAM[X.p.cam], pf = +X.p.pf / 100, ps = +X.p.ps / 100, a = [], b = [];
      for (let H = 40; H <= 120; H += 10) { const g = H * C.p / C.f, B = g * C.ny * (1 - pf), A = g * C.nx * (1 - ps), n = (Math.ceil(S.L / A) + 1) * (Math.ceil(S.W / B) + 1); a.push([H, +(g * 100).toFixed(2)]); b.push([H, +(n / 100).toFixed(2)]); }
      X.chartCfg({ x: "Нислэгийн өндөр H, м", y: "GSD, см · Зураг/100", type: "both", series: [{ n: "GSD, см", c: "#2563eb" }, { n: "Зургийн тоо / 100", c: "#dc2626" }], xr: [40, 120], yr: null, lines: [{ x: +X.p.h, n: "H", c: "#64748b" }] }); X.bars(null); X.plotSet(0, a); X.plotSet(1, b); return;
    }
    const P = plan || calc(), keepG = gcp, a = [], b = [];
    for (let n = 0; n <= 12; n++) { const sv = X.p.ng; X.p.ng = n; gcpPos(); const A = accuracy(gcp, P); a.push([n, +(Math.min(A.xy, 3) * 100).toFixed(2)]); b.push([n, +(Math.min(A.z, 3) * 100).toFixed(2)]); X.p.ng = sv; }
    gcp = keepG; gcpPos();
    X.chartCfg({ x: "GCP-ийн тоо", y: "RMSE, см", type: "both", series: [{ n: "RMSE XY", c: "#2563eb" }, { n: "RMSE Z", c: "#dc2626" }], xr: [0, 12], yr: [0, Math.max(10, Math.min(300, b[3][1] * 1.4))], lines: [{ x: +X.p.ng, n: PAT[X.p.pat], c: "#64748b" }] }); X.bars(null); X.plotSet(0, a); X.plotSet(1, b);
  }
  function replan() { calc(); buildPath(); gcpPos(); flown = 0; fly = -1; cnt = null; proc = 0; acc = null; vol = null; fps.count = 0; pts.material.opacity = 0; paintTex("map"); drawOv(); chart(); }
  const I = {
    title: "Фотограмметр, дрон зураглал: нислэгийн төлөвлөлт (GSD, давхцал), газрын хяналтын цэг, ортофото ба DSM-ийн нарийвчлал",
    goal: "Камерын параметр, нислэгийн өндрөөс <b>газрын түүврийн хэмжээ (GSD)</b>, зургийн талбай, <b>урд/хажуугийн давхцал</b>-аар нислэгийн шугам, зургийн тоо, хугацааг төлөвлөж нислэг гүйцэтгэх; газрын хяналтын цэг (GCP)-ийн тоо, байршлаас блокийн тэгшитгэлийн <b>шалгах цэгийн RMSE</b> хэрхэн хамаарахыг судлах; ортофото, гадаргын загвар (DSM) гарган овоолгын эзлэхүүнийг тодорхойлох.",
    kit: ["Мультиротор дрон (20 МП камер, f 8.8 мм, 1″ мэдрэгч; RTK сонголттой), удирдлагын пульт, нислэг төлөвлөх программ", "GCP-ийн тэмдэг (шатрын хээтэй 60 × 60 см) 5–10 ш, RTK GNSS", "Фотограмметрийн программ (SfM)", "Салхи хэмжигч"],
    theory: "<p><b>GSD = H·p/f</b> (p — пикселийн хэмжээ 2.4 мкм; H 100 м, f 8.8 мм → 2.7 см). Зургийн мөр <b>W = GSD·n<sub>x</sub></b>, <b>L = GSD·n<sub>y</sub></b>. Зургийн суурь <b>B = L·(1 − p<sub>f</sub>)</b> (p<sub>f</sub> 75–80 %), шугамын зай <b>A = W·(1 − p<sub>s</sub>)</b> (p<sub>s</sub> 60–70 %). Шугам = ⌈өргөн/A⌉ + 1; нэг шугамын зураг = ⌈урт/B⌉ + 1; гохын интервал <b>t = B/v</b>; хөдөлгөөний бүдгэрэл <b>v·t<sub>exp</sub>/GSD &lt; 0.5–1 пиксел</b>.</p>" +
      "<p><b>Нислэгийн хугацаа</b> = зам/v + эргэлтүүд; батарей 25–30 мин (хүйтэнд −30 %, салхинд зарцуулалт өснө). <b>Стерео өндрийн нарийвчлал σ<sub>Z</sub> ≈ (H/B)·σ<sub>px</sub>·GSD</b> (олон зургийн тохиролтоор ≈ 1.5–3 GSD), хавтгайн ≈ 1–2 GSD. Параллакс: <b>Δh = H·Δp/(b + Δp)</b>; рельефийн шилжилт <b>d = r·h/H</b>. Цэг бүрийг харах зургийн тоо ≈ 1/((1 − p<sub>f</sub>)(1 − p<sub>s</sub>)).</p>" +
      "<p><b>GCP:</b> ≥ 5 (булангууд + төв), том/зурвас блокт илүү; GCP-гүй бол метрийн түвшний шилжилт ба камерын өөрөө тохируулгын алдаанаас <b>«бөмбөгрөлт» (doming)</b>; RTK/PPK дронд 1–2 шалгах GCP хангалттай. GCP нэг талд бөөгнөрвөл загвар хазайна (tilt). Нарийвчлалыг тэгшитгэлд оролцоогүй <b>шалгах цэгийн RMSE</b>-ээр үнэлнэ.</p>" +
      "<p><b>Монгол Улс:</b> ИНЕГ-ийн журмаар 120 м-ээс дээш, нисэх буудлын ойр, суурин дээгүүр зөвшөөрөлгүй нисэхгүй. Эзлэхүүн: DSM ба суурь гадаргын зөрүүг нүдээр нэгтгэнэ — Z-ийн системчилсэн алдаа × овоолгын суурийн талбай.</p>",
    safety: "Нислэгийн өмнөх үзлэг (сэнс, батерей, GNSS, буцах өндөр); хүн, зам, цахилгааны шугамаас зайтай хөөрч буух; салхи &gt; 10 м/с, хүйтэн −10 °C-аас доош батерейн хүчин чадал унана; харааны шугамд нисгэх; зөвшөөрөлтэй бүс.",
    steps: ["Зураглах талбай, шаардлагатай GSD-г тогтоож нислэгийн өндрийг тооцоолно", "Давхцлыг сонгож нислэгийн шугам, зургийн тоо, хугацааг төлөвлөнө", "GCP-үүдийг байрлуулж RTK-ээр хэмжинэ", "Нислэгийг гүйцэтгэнэ", "Блокийг боловсруулж шалгах цэгийн RMSE-г үнэлнэ", "Ортофото, DSM гаргаж овоолгын эзлэхүүнийг тооцоолно"],
    params: [
      { k: "site", n: "Талбай", opts: Object.entries(SITE).map(([k, v]) => [k, v.n]), v: "pile" },
      { k: "h", n: "Нислэгийн өндөр H (AGL)", u: "м", min: 40, max: 120, step: 5, v: 100 },
      { k: "cam", n: "Камер", opts: Object.entries(CAM).map(([k, v]) => [k, v.n]), v: "c20" },
      { k: "pf", n: "Урд давхцал p_f", u: "%", min: 50, max: 90, step: 1, v: 80 }, { k: "ps", n: "Хажуугийн давхцал p_s", u: "%", min: 30, max: 85, step: 1, v: 70 },
      { k: "v", n: "Нислэгийн хурд v", u: "м/с", min: 3, max: 15, step: 0.5, v: 8 },
      { k: "sh", n: "Хаалтны хурд", opts: [["250", "1/250 с"], ["500", "1/500 с"], ["1000", "1/1000 с"]], v: "500" },
      { k: "ng", n: "GCP-ийн тоо", min: 0, max: 12, step: 1, v: 5 },
      { k: "pat", n: "GCP-ийн байршил", opts: Object.entries(PAT), v: "cc" },
      { k: "rtk", n: "RTK дрон", bool: true, v: false }, { k: "wind", n: "Салхи", u: "м/с", min: 0, max: 15, step: 0.5, v: 4 }, { k: "tf", n: "Газрын гадаргыг дагах (terrain follow)", bool: true, v: false },
      { k: "chartv", n: "График", opts: [["gcp", "RMSE ↔ GCP-ийн тоо"], ["h", "GSD ба зургийн тоо ↔ H"]], v: "gcp" },
    ],
    actions: [{ k: "plan", n: "Төлөвлөх", pri: true, icon: "play" }, { k: "gcp", n: "GCP байрлуулах" }, { k: "fly", n: "Нисэх" }, { k: "proc", n: "Блок боловсруулах" }, { k: "chk", n: "Нарийвчлал шалгах" }, { k: "vol", n: "Эзлэхүүн" }, { k: "rec", n: "Бүртгэх" }],
    chart: { x: "GCP-ийн тоо", y: "RMSE, см", type: "both" },
    cols: ["H, м", "GSD, см", "Давхцал, %", "Шугам", "Зураг", "Хугацаа, мин", "GCP", "RMSE XY", "RMSE Z, см"],
    view: { pos: [-0.4, 7.6, 8.6], target: [-0.6, 0.9, 0] },
    reset() { X.clearRows(); X.result(null); site(); replan(); X.step(0); },
    onParam(k) {
      if (k === "chartv") { chart(); return; }
      if (k === "site") site();
      if (k === "ng" || k === "pat" || k === "rtk") { gcpPos(); if (acc) acc = accuracy(gcp, plan); if (proc >= 1) cloud(); if (vol) volume(); chart(); return; }
      replan();
      if (k === "h" && +X.p.h > 120) X.note("120 м-ээс дээш нислэг ИНЕГ-ийн зөвшөөрөлтэй", true);
      if (plan.slow) X.note(`Гохын интервал ${nf(plan.tr, 2)} с < камерын ${plan.C.tmin} с — урд давхцал ${nf(plan.pfE * 100, 0)} % болж буурна`, true);
      if (k === "wind" && +X.p.wind > 10) X.note("Салхи > 10 м/с — нислэг хийхгүй!", true);
    },
    onAction(k) {
      const P = plan;
      if (k === "plan") { replan(); X.step(0); X.step(1); X.note(`GSD ${nf(P.gsd * 100, 2)} см · ${P.lines} шугам × ${P.ppl} = ${ni(P.photos)} зураг · ${nf(P.tFl / 60, 1)} мин (${P.nb} батарей) · ${nf(P.gb, 1)} ГБ`); }
      else if (k === "gcp") { const o = Object.keys(PAT), nx = o[(o.indexOf(X.p.pat) + 1) % o.length]; if (+X.p.ng === 0) X.setParam("ng", 5); X.setParam("pat", nx); gcpPos(); if (acc) acc = accuracy(gcp, P); chart(); X.step(2); X.note(`GCP ${gcp.length} ш — ${PAT[nx]}; RTK GNSS-ээр хэмжив (σ ≈ 1.5 см хэвтээ, 2.5 см босоо)`); }
      else if (k === "fly") { if (+X.p.wind > 10) { X.note("Салхи > 10 м/с — нислэгийг цуцална", true); return; } cnt = new Uint16Array(NX * NY); shots = 0; fps.count = 0; fly = 0; proc = 0; acc = null; vol = null; pts.material.opacity = 0; }
      else if (k === "proc") {
        if (flown < 1) { X.note("Эхлээд нислэг гүйцэтгэнэ үү", true); return; } const cv = coverage(); P.covF = cv.cov < 99 ? 1 + (100 - cv.cov) / 25 : 1; proc = 0.001; cloud(); paintTex("ortho"); X.step(4);
        X.note(`SfM: дундаж ${nf(cv.mean, 1)} зураг/цэг, бүрхэлт ${nf(cv.cov, 1)} %${cv.cov < 99 ? " — нүх (хар) үлдлээ: давхцал хангалтгүй" : " ✓"}`, cv.cov < 99);
      }
      else if (k === "chk") {
        if (proc < 1 && flown < 1) { X.note("Эхлээд нислэг, боловсруулалт хийнэ", true); return; } acc = accuracy(gcp, P); X.step(4); X.setParam("chartv", "gcp"); chart();
        X.result(`Шалгах цэг ${CPN.length}: <b>RMSE XY = ${nf(acc.xy * 100, 1)} см, RMSE Z = ${nf(acc.z * 100, 1)} см</b> (GSD ${nf(P.gsd * 100, 2)} см → ${nf(acc.z / P.gsd, 1)} GSD). GCP ${gcp.length} ш, ${PAT[X.p.pat]}${X.p.rtk ? ", RTK дрон" : ""}.` + (gcp.length === 0 && !X.p.rtk ? " GCP-гүй, RTK-гүй — метрийн түвшний шилжилт ба бөмбөгрөлт!" : X.p.pat === "side" && gcp.length ? " GCP нэг талд бөөгнөрсөн тул загвар хазайв — нарийвчлал GCP-ийн геометрээс хамаарна, мегапикселээс биш." : "") + " Нам нисэх нь GSD-г шугаман сайжруулах ч зургийн тоо, хугацааг квадратаар өсгөнө.");
      }
      else if (k === "vol") { if (proc < 1) { X.note("Эхлээд блокийг боловсруулна уу", true); return; } if (!acc) acc = accuracy(gcp, P); const v = volume(); X.step(5); X.note(`${S.vn}: V = ${ni(v.Vm)} ± ${ni(v.U)} м³ (жинхэнэ ${ni(Vtrue)} м³, алдаа ${nfs(v.err, 2)} %)`, Math.abs(v.err) > 3); }
      else if (k === "rec") { const a = acc || accuracy(gcp, P); X.row([P.H, +(P.gsd * 100).toFixed(2), `${X.p.pf}/${X.p.ps}`, P.lines, P.photos, +(P.tFl / 60).toFixed(1), `${gcp.length} ${PAT[X.p.pat].split(" ")[0]}${X.p.rtk ? " RTK" : ""}`, +(a.xy * 100).toFixed(1), +(a.z * 100).toFixed(1)]); }
    },
    tick(dt, t) {
      const P = plan;
      for (let q = 0; q < rotors.length; q++) rotors[q].rotation.y += dt * (fly >= 0 ? 60 : 4) * (q % 4 < 2 ? 1 : -1);
      led.material.emissiveIntensity = (t * 2) % 1 < 0.5 ? 2.5 : 0.3;
      if (fly >= 0 && P) {
        const dur = clamp(7 + P.photos / 80, 8, 16); fly = Math.min(1, fly + dt / dur); const p = dronePos(fly); drone.position.set(p[0], p[1], p[2]);
        const n = Math.floor(fly * P.photos); if (n > shots) { stamp(shots, n); shots = n; placeFP(n); } if (go(dt)) paintTex("ov");
        cone.visible = true; const hgt = p[1] - (Y0 + (zmax - zmin) * sc * vex * 0.5); cone.scale.set(P.Lf * sc * 0.72, hgt, P.Wf * sc * 0.72); cone.position.set(p[0], p[1] - hgt / 2, p[2]);
        if (fly >= 1) { fly = -1; flown = 1; cone.visible = false; paintTex("ov"); X.step(3); const cv = coverage(); X.note(`Нислэг дууслаа: ${ni(P.photos)} зураг, давхцлын дундаж ${nf(cv.mean, 1)} — бүрхэлт ${nf(cv.cov, 1)} %`, cv.cov < 99); }
      } else { cone.visible = false; const home = [TX + TW / 2 + 0.25, Y0 + 0.05, TZ + TD / 2 - 0.45]; if (!flown) drone.position.set(home[0], home[1] + 0.06 + Math.sin(t * 2) * 0.01, home[2]); }
      if (proc > 0 && proc < 1) { proc = Math.min(1, proc + dt / 1.5); pts.material.opacity = 0.9 * proc; }
      if (gt(dt)) { setL(lbl, P ? (fly >= 0 ? `${ni(shots)}/${ni(P.photos)} зураг · H ${P.H} м` : `GSD ${nf(P.gsd * 100, 2)} см`) : ""); drawOv(); }
    },
    read() {
      const P = plan; if (!P) return []; const cv = cnt ? coverage() : null;
      return [["GSD", nf(P.gsd * 100, 2) + (X.p.tf ? "" : ` (өндөрт ${nf(P.gsdHi * 100, 2)})`), "см"], ["Мөр W × L", `${nf(P.Wf, 0)} × ${nf(P.Lf, 0)}`, "м"], ["B / A", `${nf(P.Beff, 1)} / ${nf(P.A, 1)}`, "м"], ["Шугам / зураг", `${P.lines} / ${ni(P.photos)}`],
        ["Хугацаа / батарей", `${nf(P.tFl / 60, 1)} / ${nf(P.bat / 60, 0)} мин`, `(${P.nb} ш)`], ["Бүдгэрэл", nf(P.blur, 2), "px"], ["Бүрхэлт", cv ? nf(cv.cov, 1) : "—", cv ? "%" : ""], ["Зураг/цэг (давхцал)", cv ? nf(cv.mean, 1) : nf(P.m, 1)],
        ["RMSE XY / Z", acc ? `${nf(acc.xy * 100, 1)} / ${nf(acc.z * 100, 1)}` : "—", acc ? "см" : ""], ["DSM эзлэхүүн", vol ? `${ni(vol.Vm)} ± ${nf(vol.U / vol.Vm * 100, 1)} %` : "—", vol ? "м³" : ""], ["Өгөгдөл", nf(P.gb, 1), "ГБ"]];
    },
    busy: () => fly >= 0 || (proc > 0 && proc < 1),
    snap: () => ({ f: flown, p: proc >= 1 ? 1 : 0, a: !!acc, v: !!vol }),
    load(s) { if (!s) return; if (sk !== X.p.site) site(); replan(); if (s.f) { cnt = new Uint16Array(NX * NY); stamp(0, plan.photos); shots = plan.photos; placeFP(shots); flown = 1; paintTex("ov"); const p = dronePos(1); drone.position.set(p[0], p[1], p[2]); } if (s.p && flown) { const cv = coverage(); plan.covF = cv.cov < 99 ? 1 + (100 - cv.cov) / 25 : 1; proc = 1; pts.material.opacity = 0.9; cloud(); paintTex("ortho"); } if (s.a) acc = accuracy(gcp, plan); if (s.v && proc >= 1) volume(); chart(); },
  };
  const gt = gate(6), go = gate(8);
  return I;
};

/* ======================= scan.tls — газрын лазер сканнер: туяа мөшгих, сүүдэр, бүртгэл (бай / ICP), TIN/торын эзлэхүүн, огтлол, хэв гажилт ======================= */
SC.tls = (X) => {
  const TX = -0.9, TZ = 0.2, Y0 = 0.2, RMAX = 80, MAXP = 140000;
  const STC = ["#2563eb", "#f97316", "#16a34a", "#a855f7", "#e11d48", "#0891b2"];
  const RES = { r2: { n: "1/2 (12.6 мм @ 10 м)", dt: 0.072, na: 220, ne: 90 }, r4: { n: "1/4 (25 мм @ 10 м)", dt: 0.144, na: 170, ne: 70 }, r8: { n: "1/8 (50 мм @ 10 м)", dt: 0.288, na: 120, ne: 50 }, r16: { n: "1/16 (100 мм @ 10 м)", dt: 0.576, na: 84, ne: 36 } };
  // объектууд: kind hf — z = val(x, y); tun — ρ = val(x, θ) (төв (0, 1.75)); fac — урагш цухуйлт d = val(x, z), гадаргуу y = −d
  const HC = 1.75, hsd = (th) => { const c = Math.abs(Math.cos(th)), s = Math.sin(th); return s >= 0 ? 2.25 : Math.min(2.25 / Math.max(c, 1e-6), HC / Math.max(-s, 1e-6)); };
  const OBJ = {
    pile: { n: "Нүүрсний овоолго", kind: "hf", S3: 0.15, refl: 0.12, dom: [-22, 22, -16, 16], nu: 44, nv: 32, top: 9, col: "#2b2d31",
      tv: (x, y) => { const d = dseg(x, y, -5, 0, 5, 0); return d > 10.6 ? 0 : clamp(7.6 - 0.72 * d + 0.35 * (fbm(x / 4 + 9, y / 4, 91, 3) - 0.5), 0, 7.9); },
      reg: () => true, st: (n, p) => Array.from({ length: n }, (_, k) => { const a = p === "side" ? -2.4 + k * 0.32 : p === "line" ? 0 : -Math.PI / 2 + k / n * TAU, r = 21; return p === "line" ? [-18 + k * 36 / Math.max(1, n - 1), -15, 1.6] : [r * Math.cos(a) * 1.05, r * Math.sin(a) * 0.72, 1.6]; }),
      tg: [[-19, -12, 1.5], [19, -12, 1.5], [0, -15.5, 1.5], [-19, 12, 1.5], [19, 12, 1.5], [0, 15.5, 1.5]],
      def: (x, y, v) => (v > 0.05 ? -clamp((x - 3) * 0.55, 0, 3) : 0) + 1.6 * Math.exp(-((x + 9) ** 2 + (y - 3) ** 2) / 18) },
    tun: { n: "Далд малталтын хонгил (төсөл 4.5 × 4 м)", kind: "tun", S3: 0.22, refl: 0.3, dom: [-15, 15, 0, TAU], nu: 30, nv: 36, col: "#6b5b4b",
      tv: (x, th) => hsd(th) + (Math.sin(th) > -0.6 ? 0.06 + 0.3 * (fbm(x / 2.5 + 3, th * 1.6, 93, 3) - 0.42) : 0.015 * fbm(x, th * 3, 94, 2)),
      reg: () => true, st: (n, p) => Array.from({ length: n }, (_, k) => [p === "line" ? -13 + k * 2 : -12 + k * 24 / Math.max(1, n - 1), p === "side" ? 1.5 : 0, 1.5]),
      tg: [[-12, 2.2, 1.6], [-4, -2.2, 1.6], [4, 2.2, 1.6], [12, -2.2, 1.6], [-8, -2.2, 2.6], [8, 2.2, 2.6]],
      def: (x, th) => (Math.abs(Math.cos(th)) > 0.6 ? -0.028 : Math.sin(th) > 0.7 ? -0.018 : Math.sin(th) < -0.6 ? -0.022 : -0.01) * (0.6 + 0.4 * (x + 15) / 30) },
    bench: { n: "Ил уурхайн мөр", kind: "hf", S3: 0.13, refl: 0.25, dom: [-25, 25, -12, 16], nu: 50, nv: 28, top: 25, col: "#8b7355",
      tv: (x, y) => { const fy = y - 1.2 * (fbm(x / 6 + 2, 0.3, 95, 3) - 0.5); const z = fy < 0 ? 0 : fy < 4.4 ? fy / 4.4 * 12 : fy < 10 ? 12 : fy < 14.4 ? 12 + (fy - 10) / 4.4 * 12 : 24; return z + 0.25 * (fbm(x / 2, y / 2, 96, 2) - 0.5); },
      reg: (x, y) => Math.abs(x) < 20 && y > -1 && y < 9.5, blk: (x, y) => Math.abs(x) < 10 && y > -0.5 && y < 9,
      st: (n, p) => Array.from({ length: n }, (_, k) => p === "side" ? [-20 + k * 2.5, -9, 1.6] : p === "line" ? [-18 + k * 36 / Math.max(1, n - 1), -4, 1.6] : [-18 + k * 36 / Math.max(1, n - 1), -10 + 2.5 * Math.abs(k - (n - 1) / 2) / Math.max(1, n / 2), 1.6]),
      tg: [[-15, -6, 1.5], [15, -6, 1.5], [0, -11, 1.5], [-8, -3, 1.5], [8, -3, 1.5], [0, -6, 1.5]],
      def: (x, y) => { const s = Math.exp(-(x * x) / 40); return y > 3 && y < 6.5 ? -0.45 * s : y > -0.5 && y < 1.2 ? 0.3 * s : 0; } },
    fac: { n: "Барилгын фасад", kind: "fac", S3: 0.17, refl: 0.5, dom: [-18, 18, 0, 15], nu: 36, nv: 15, col: "#d6d3d1",
      tv: (x, z) => { const mx = ((x % 4) + 4) % 4, mz = z % 3, bx = ((x % 8) + 8) % 8; if (z > 2 && mz < 0.25 && bx < 4.5) return 1.3; if (mx > 1 && mx < 2.8 && mz > 0.9 && mz < 2.4) return -0.3; return 0; },
      reg: () => true, st: (n, p) => Array.from({ length: n }, (_, k) => p === "side" ? [-17 + k * 2, -9, 1.6] : p === "line" ? [-14 + k * 28 / Math.max(1, n - 1), -5, 1.6] : [-14 + k * 28 / Math.max(1, n - 1), -12 + 2 * (k % 2), 1.6]),
      tg: [[-16, -4, 1.5], [16, -4, 1.5], [-6, 0.05, 2.5], [6, 0.05, 2.5], [0, -10, 1.5], [-12, 0.05, 6.5]],
      def: (x, z) => 0.016 * Math.exp(-((x - 4) ** 2 + (z - 8) ** 2) / 18) },
  };
  let O = null, ok = "", GR = null, gW = 0, gH = 0, gd = [], sts = [], tgs = [], scans = [], P = null, regd = 0, regA = -1, rg = null, dem = null, volR = null, secR = null, cmpR = null, meshOn = false, scanQ = -1, scanT = 0, curSt = 0;
  /* ---- 3D ---- */
  X.add(X.rbox(7.4, Y0, 6.0, 0.06, "#4b5563", { r: 0.8 }), TX, 0, TZ);
  const W = (x, y, z) => [TX + x * O.S3, Y0 + z * O.S3, TZ - y * O.S3];
  const objG = new T.Group(); X.g.add(objG);
  const meshG = new T.Group(); X.g.add(meshG);
  const pts = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ size: 0.028, vertexColors: true })); const pP = new Float32Array(MAXP * 3), pC = new Float32Array(MAXP * 3); pts.geometry.setAttribute("position", new T.BufferAttribute(pP, 3)); pts.geometry.setAttribute("color", new T.BufferAttribute(pC, 3)); pts.frustumCulled = false; pts.geometry.setDrawRange(0, 0); X.g.add(pts); X.tag(pts, "Цэгэн үүл (скан бүр өөр өнгөөр)");
  // сканнер: штатив, суурь, эргэх толгой (yoke), эргэх толь, лазерын сэнс
  const scn = new T.Group(); X.g.add(scn); X.tag(scn, "Газрын лазер сканнер (фазын/импульсийн, 1 сая цэг/с) штатив дээр");
  const tp = tripod(X, 0.9, "#374151"); scn.add(tp);
  const base = X.rbox(0.2, 0.08, 0.2, 0.02, "#1f2937", { r: 0.4 }); base.position.y = 0.9; scn.add(base);
  const yoke = new T.Group(); yoke.position.y = 0.98; scn.add(yoke);
  const yb = X.rbox(0.22, 0.26, 0.14, 0.03, "#f8fafc", { r: 0.35 }); yb.position.set(0, 0, 0); yoke.add(yb);
  [-1, 1].forEach((s) => { const arm = X.rbox(0.04, 0.2, 0.14, 0.015, "#e5e7eb"); arm.position.set(s * 0.12, 0.12, 0); yoke.add(arm); });
  const mir = new T.Group(); mir.position.y = 0.22; yoke.add(mir); const mirB = X.cyl(0.07, 0.07, 0.2, "#111827", { m: 0.6, r: 0.2, seg: 18 }); mirB.rotation.z = Math.PI / 2; mirB.position.x = 0.1; mir.add(mirB);
  const mirG = X.box(0.12, 0.004, 0.1, "#93c5fd", { m: 0.95, r: 0.05, e: "#60a5fa", ei: 0.3 }); mirG.rotation.z = Math.PI / 4; mir.add(mirG);
  const fan = lineBuf(X, 120, "#ef4444", { op: 0.55 }); X.g.add(fan.L);
  const stMk = []; for (let q = 0; q < 6; q++) { const m = X.cyl(0.07, 0.09, 0.03, STC[q], { seg: 16 }); m.visible = false; X.g.add(m); X.tag(m, `Сканы байрлал S${q + 1}`); stMk.push(m); }
  const sphM = X.mat("#f8fafc", { r: 0.3 }), chkT = checkerTex(2), tgM = [];
  for (let q = 0; q < 6; q++) { const g = new T.Group(); const s = new T.Mesh(new T.SphereGeometry(0.06, 16, 12), sphM); g.add(s); const st = X.cyl(0.008, 0.008, 1, "#64748b", { seg: 6 }); st.name = "st"; g.add(st); const pl = new T.Mesh(new T.PlaneGeometry(0.13, 0.13), new T.MeshBasicMaterial({ map: chkT, side: T.DoubleSide, toneMapped: false })); pl.name = "pl"; g.add(pl); g.visible = false; X.g.add(g); X.tag(g, `Бай T${q + 1} (бөмбөлөг / шатрын хээ) — тахеометрээр улсын координатад хэмжсэн`); tgM.push(g); }
  const secP = new T.Mesh(new T.PlaneGeometry(1, 1), basic(X, { c: "#facc15", op: 0.22, side: true })); secP.visible = false; X.g.add(secP); X.tag(secP, "Огтлолын хавтгай");
  const ov = X.overlay({ title: "Огтлол / бүртгэл", w: 300, h: 210 });
  const lbl = X.label("", scn, { cls: "big" });
  /* ---- объект ба туяа мөшгих ---- */
  const gi = (u, v) => { const fu = (u - O.dom[0]) / (O.dom[1] - O.dom[0]) * (gW - 1), fv = (v - O.dom[2]) / (O.dom[3] - O.dom[2]) * (gH - 1); if (O.kind === "tun") { const vv = ((fv % (gH - 1)) + (gH - 1)) % (gH - 1), i = clamp(Math.floor(fu), 0, gW - 2), j = Math.floor(vv), a = clamp(fu - i, 0, 1), b = vv - j; return lerp(lerp(GR[j * gW + i], GR[j * gW + i + 1], a), lerp(GR[(j + 1) * gW + i], GR[(j + 1) * gW + i + 1], a), b); }
    if (fu < 0 || fv < 0 || fu > gW - 1 || fv > gH - 1) return O.kind === "hf" ? (O === OBJ.bench ? GR[clamp(Math.round(fv), 0, gH - 1) * gW + clamp(Math.round(fu), 0, gW - 1)] : 0) : 0;
    const i = Math.min(gW - 2, Math.floor(fu)), j = Math.min(gH - 2, Math.floor(fv)), a = fu - i, b = fv - j; return lerp(lerp(GR[j * gW + i], GR[j * gW + i + 1], a), lerp(GR[(j + 1) * gW + i], GR[(j + 1) * gW + i + 1], a), b); };
  function sd(x, y, z) {
    if (O.kind === "hf") return (z - gi(x, y)) * (O === OBJ.bench ? 0.33 : 0.55);
    if (O.kind === "tun") { const dy = y, dz = z - HC, rho = Math.hypot(dy, dz), th = Math.atan2(dz, dy); return (gi(x, th < 0 ? th + TAU : th) - rho) * 0.8; }
    const d = gi(x, z); return z < 0 ? -1 : Math.min((-d - y) * 0.6, 0.25 + Math.max(0, -d - y - 1.5));
  }
  function trace(ox, oy, oz, dx, dy, dz) { let t = 0.25; for (let k = 0; k < 220; k++) { const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, d = sd(x, y, z); if (d < 0.004) return t; if (O.kind !== "tun" && dz > 0 && z > (O.top || 16)) return -1; t += Math.max(d, 0.008); if (t > RMAX) return -1; } return -1; }
  function param(x, y, z) { if (O.kind === "hf") return [x, y, z]; if (O.kind === "tun") { let th = Math.atan2(z - HC, y); if (th < 0) th += TAU; return [x, th, Math.hypot(y, z - HC)]; } return [x, z, -y]; }
  function toXYZ(u, v, val) { if (O.kind === "hf") return [u, v, val]; if (O.kind === "tun") return [u, val * Math.cos(v), HC + val * Math.sin(v)]; return [u, -val, v]; }
  const cellOf = (u, v) => { const i = Math.floor((u - O.dom[0]) / (O.dom[1] - O.dom[0]) * O.nu), j = Math.floor((v - O.dom[2]) / (O.dom[3] - O.dom[2]) * O.nv); return i < 0 || j < 0 || i >= O.nu || j >= O.nv ? -1 : j * O.nu + i; };
  const cellUV = (c) => [O.dom[0] + ((c % O.nu) + 0.5) / O.nu * (O.dom[1] - O.dom[0]), O.dom[2] + (((c / O.nu) | 0) + 0.5) / O.nv * (O.dom[3] - O.dom[2])];
  const sigR = (R, ci) => +X.p.noise / 1000 * (1 + (R / 50) ** 2) / Math.sqrt(O.refl * Math.max(0.08, ci));
  function setup() {
    O = OBJ[X.p.obj]; ok = X.p.obj; gW = O.kind === "tun" ? 241 : Math.round((O.dom[1] - O.dom[0]) / 0.25) + 1; gH = O.kind === "tun" ? 181 : Math.round((O.dom[3] - O.dom[2]) / 0.25) + 1; GR = new Float32Array(gW * gH);
    for (let j = 0; j < gH; j++) for (let i = 0; i < gW; i++) GR[j * gW + i] = O.tv(O.dom[0] + i / (gW - 1) * (O.dom[1] - O.dom[0]), O.dom[2] + j / (gH - 1) * (O.dom[3] - O.dom[2]));
    // далд үнэн: эзлэхүүн / малталтын эзэлхүүн, бүсийн маск
    const nc = O.nu * O.nv, ca = (O.dom[1] - O.dom[0]) / O.nu * (O.dom[3] - O.dom[2]) / O.nv; gd = new Uint8Array(nc); let V = 0, Vd = 0;
    for (let c = 0; c < nc; c++) { const [u, v] = cellUV(c), t = gi(u, v); gd[c] = O.kind === "hf" ? (O === OBJ.pile ? (O.tv(u, v) > 0.05 ? 1 : 0) : (O.reg(u, v) ? 1 : 0)) : 1; }
    const n2 = 4; for (let j = 0; j < O.nv * n2; j++) for (let i = 0; i < O.nu * n2; i++) { const u = O.dom[0] + (i + 0.5) / (O.nu * n2) * (O.dom[1] - O.dom[0]), v = O.dom[2] + (j + 0.5) / (O.nv * n2) * (O.dom[3] - O.dom[2]), a = ca / (n2 * n2);
      if (O === OBJ.pile) V += gi(u, v) * a; else if (O === OBJ.bench) { if (O.blk(u, v)) V += gi(u, v) * a; } else if (O.kind === "tun") { V += 0.5 * gi(u, v) ** 2 * a; Vd += 0.5 * hsd(v) ** 2 * a; } }
    O.V = V; O.Vd = Vd; O.ca = ca;
    buildObj(); stations(); targets(); scans = []; P = null; regd = 0; regA = -1; rg = null; dem = null; volR = null; secR = null; cmpR = null; meshOn = false; while (meshG.children.length) kill(meshG.children[0]); pts.geometry.setDrawRange(0, 0); scanQ = -1; fan.set([]);
  }
  function surfGeo(valFn, nu, nv) { // (u, v) торын гадаргуу → BufferGeometry (дэлхийн координат)
    const pos = new Float32Array((nu + 1) * (nv + 1) * 3), idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = O.dom[0] + i / nu * (O.dom[1] - O.dom[0]), v = O.dom[2] + j / nv * (O.dom[3] - O.dom[2]), p = toXYZ(u, v, valFn(u, v)), w = W(p[0], p[1], p[2]), k = (j * (nu + 1) + i) * 3; pos[k] = w[0]; pos[k + 1] = w[1]; pos[k + 2] = w[2]; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function buildObj() {
    while (objG.children.length) kill(objG.children[0]);
    const nu = O.kind === "tun" ? 60 : Math.round((O.dom[1] - O.dom[0]) * 2), nv = O.kind === "tun" ? 72 : Math.round((O.dom[3] - O.dom[2]) * 2);
    const m = new T.Mesh(surfGeo(gi, nu, nv), X.mat(O.col, { r: 0.92, side: O.kind !== "hf" ? 2 : 0 })); if (O.kind === "tun") { m.material = new T.MeshStandardMaterial({ color: X.col(O.col), roughness: 0.95, side: T.BackSide }); }
    m.receiveShadow = true; m.castShadow = O.kind !== "tun"; objG.add(m); X.tag(m, O.n + (O.kind === "tun" ? " (огтлолтой харагдац)" : ""));
    if (O.kind === "tun") { const ds = new T.Mesh(surfGeo((u, v) => hsd(v), 30, 72), new T.MeshBasicMaterial({ color: X.col("#facc15"), wireframe: true, transparent: true, opacity: 0.18, toneMapped: false })); objG.add(ds); X.tag(ds, "Төслийн хөндлөн огтлол 4.5 × 4 м (утсан хүрээ)"); }
    if (O.kind === "fac") { const gr = X.box((O.dom[1] - O.dom[0]) * O.S3, 0.01, 14 * O.S3, "#a8a29e"); gr.position.set(TX, Y0, TZ + 7 * O.S3); objG.add(gr); const bk = X.box((O.dom[1] - O.dom[0]) * O.S3, 15 * O.S3, 8 * O.S3, "#a8a29e"); bk.position.set(TX, Y0, TZ - 4.35 * O.S3); objG.add(bk); }
    if (O === OBJ.pile) { const gr = X.box((O.dom[1] - O.dom[0] + 4) * O.S3, 0.006, (O.dom[3] - O.dom[2] + 4) * O.S3, "#8a8172"); gr.position.set(TX, Y0 - 0.004, TZ); objG.add(gr); }
  }
  function stations() {
    sts = O.st(+X.p.ns, X.p.plc); stMk.forEach((m, q) => { const s = sts[q]; m.visible = !!s; if (s) { const z0 = O.kind === "hf" ? gi(s[0], s[1]) : 0, w = W(s[0], s[1], z0); m.position.set(w[0], w[1] + 0.005, w[2]); } });
    const s = sts[0], w = W(s[0], s[1], s[2] - 1.6 + (O.kind === "hf" ? gi(s[0], s[1]) : 0)); scn.position.set(w[0], w[1], w[2]); scn.scale.setScalar(2.4 * O.S3); // багажийн өндөр 1.6 м-ийг ×1.8 томруулж харуулна
  }
  function targets() { tgs = O.tg.slice(0, +X.p.nt); tgM.forEach((g, q) => { const t = tgs[q]; g.visible = !!t; if (!t) return; const w = W(t[0], t[1], t[2]); g.position.set(w[0], w[1], w[2]); const st = g.getObjectByName("st"), pl = g.getObjectByName("pl"), wall = O.kind === "tun" || (O.kind === "fac" && t[1] > -0.5); st.visible = !wall; g.children[0].visible = !wall; pl.visible = wall; st.scale.set(1, t[2] * O.S3, 1); st.position.y = -t[2] * O.S3; if (wall) { if (O.kind === "tun") pl.rotation.set(0, 0, 0), pl.lookAt(w[0], Y0 + HC * O.S3, TZ); else pl.rotation.set(0, Math.PI, 0); } }); }
  function visT(s, t) { const dx = t[0] - s[0], dy = t[1] - s[1], dz = t[2] - s[2], L = Math.hypot(dx, dy, dz); if (L > 50) return false; const h = trace(s[0], s[1], s[2], dx / L, dy / L, dz / L); return h < 0 || h > L - 0.35; }
  /* ---- скан ---- */
  function scanStation(k, lowRes) {
    const s = sts[k], R0 = RES[X.p.res], na = lowRes ? 64 : R0.na, ne = lowRes ? 28 : R0.ne, r = rng(k * 7919 + ok.length * 31 + 5), out = [], cnt = new Uint16Array(O.nu * O.nv);
    const e0 = O.kind === "tun" ? -80 : -55, e1 = O.kind === "tun" ? 85 : 75;
    for (let a = 0; a < na; a++) { const az = (a + 0.5) / na * TAU; for (let e = 0; e < ne; e++) {
      const el = (e0 + (e + 0.5) / ne * (e1 - e0)) * D2R, dx = Math.cos(el) * Math.cos(az), dy = Math.cos(el) * Math.sin(az), dz = Math.sin(el), t = trace(s[0], s[1], s[2], dx, dy, dz); if (t < 0) continue;
      const x = s[0] + dx * t, y = s[1] + dy * t, z = s[2] + dz * t, pr = param(x, y, z), c = cellOf(pr[0], pr[1]);
      if (O.kind !== "hf" && (c < 0 || (O.kind === "fac" && y < -1.6))) continue;
      let ci; if (O.kind === "hf") { const hx = (gi(x + 0.3, y) - gi(x - 0.3, y)) / 0.6, hy = (gi(x, y + 0.3) - gi(x, y - 0.3)) / 0.6, nn = Math.hypot(hx, hy, 1); ci = Math.abs((-hx * dx - hy * dy + dz) / nn); } else if (O.kind === "tun") { const th = pr[1]; ci = Math.abs(Math.cos(th) * dy + Math.sin(th) * dz); } else ci = Math.abs(dy);
      const sR = sigR(t, ci), n = gss(r) * sR; out.push([x + dx * n, y + dy * n, z + dz * n, t, ci, c, az]); if (c >= 0) cnt[c]++;
    } }
    return { k, pts: out, cnt, s };
  }
  function coverage(list) { let n = 0, h = 0; const any = new Uint8Array(O.nu * O.nv); list.forEach((S) => S.cnt.forEach((v, c) => { if (v) any[c] = 1; })); for (let c = 0; c < any.length; c++) if (gd[c]) { n++; if (any[c]) h++; } return { cov: h / (n || 1) * 100, occ: (n - h) * O.ca, any }; }
  // бүртгэл: бай (≥ 3, коллинеар биш) / ICP (бүртгэгдсэн үүлтэй давхцал ≥ 10 %, 30 %-аас бага бол нарийвчлал буурна; хонгил — тэнхлэгийн дагуу гулсана) / хослол; гинжээр алдаа хуримтлагдана
  function register() {
    const m = X.p.reg, out = []; let chain = 0;
    scans.forEach((S, q) => {
      const s = S.s, vis = tgs.filter((t) => visT(s, t)), Rm = vis.length ? mean(vis.map((t) => Math.hypot(t[0] - s[0], t[1] - s[1], t[2] - s[2]))) : 30, sT = 0.002 + 0.00008 * Rm;
      let spread = 0; if (vis.length >= 3) { const mx = mean(vis.map((t) => t[0])), my = mean(vis.map((t) => t[1])); let a = 0, b = 0, c = 0; vis.forEach((t) => { const u = t[0] - mx, v = t[1] - my; a += u * u; b += u * v; c += v * v; }); a /= vis.length; b /= vis.length; c /= vis.length; spread = Math.sqrt(Math.max(0, (a + c) / 2 - Math.sqrt(((a - c) / 2) ** 2 + b * b))); }
      const tOK = vis.length >= 3, colin = tOK && spread < 0.6;
      const tgt = tOK ? { tr: sT / Math.sqrt(vis.length), rot: sT / Math.max(spread, 0.15) / Math.sqrt(vis.length), slide: 0 } : null;
      let icp = null, ov = 1;
      if (q > 0) { const B = S.cnt; let i2 = 0, nb = 0; for (let c = 0; c < B.length; c++) { if (!B[c]) continue; nb++; for (let p = 0; p < q; p++) if (scans[p].cnt[c]) { i2++; break; } } ov = i2 / Math.max(1, nb); const sR = sigR(15, 0.7), wk = ov < 0.3 ? 0.3 / ov : 1; icp = ov < 0.1 ? { fail: true, tr: 0.35, rot: 0.03, slide: 0.3 } : { tr: (0.0015 + sR / Math.sqrt(i2 + 1) * 3) * wk, rot: 0.00025 * wk, slide: O.kind === "tun" ? 0.12 : 0 }; } // давхцал = шинэ сканы бүртгэгдсэн үүлтэй давхцсан хэсэг
      let e;
      if (q === 0) e = tgt ? { tr: Math.hypot(tgt.tr, 0.003), rot: tgt.rot * 0.5, slide: 0 } : { tr: 0, rot: 0, slide: 0, local: true };
      else if (m === "tg") e = tgt || { fail: true, tr: 0.6, rot: 0.04, slide: 0 };
      else if (m === "icp") { e = icp; chain += 1; if (!e.fail) e = { tr: e.tr * Math.sqrt(chain), rot: e.rot * Math.sqrt(chain), slide: e.slide * Math.sqrt(chain) }; }
      else e = tgt ? (icp && !icp.fail ? { tr: 1 / Math.sqrt(1 / tgt.tr ** 2 + 1 / icp.tr ** 2), rot: Math.min(tgt.rot, icp.rot * 2), slide: 0 } : tgt) : icp;
      const r = rng(q * 131 + 17 + strSeed(m)), T3 = [gss(r) * e.tr, gss(r) * e.tr, gss(r) * e.tr], yaw = gss(r) * e.rot, sl = (O.kind === "tun" ? 1 : 0) * gss(r) * e.slide;
      const rms = e.fail ? NaN : Math.hypot(e.tr, e.rot * Rm, sl) * 1000 / Math.sqrt(3);
      out.push({ q, vis: vis.length, colin, ov, fail: !!e.fail, T: [T3[0] + sl, T3[1], T3[2]], yaw, rms, e, geo: q === 0 && tOK ? Math.hypot(sT, 0.003) * 1000 : NaN });
    });
    rg = out; return out;
  }
  // скан бүрийн дүрслэлийн хувиргалт: бүртгэлийн өмнө — эхний таамгийн их алдаа, дараа — үлдэгдэл
  const pre = (q) => { if (!q) return { T: [0, 0, 0], yaw: 0 }; const r = rng(q * 53 + 9); return { T: [(r() - 0.5) * 3, (r() - 0.5) * 3, (r() - 0.5) * 0.8], yaw: (r() - 0.5) * 0.3 }; };
  function xf(S, t) { const a = pre(S.k), b = rg && rg[S.k] ? rg[S.k] : { T: [0, 0, 0], yaw: 0 }, T3 = [lerp(a.T[0], b.T[0], t), lerp(a.T[1], b.T[1], t), lerp(a.T[2], b.T[2], t)], yaw = lerp(a.yaw, b.yaw, t); return { T: T3, c: Math.cos(yaw), s: Math.sin(yaw), o: S.s }; }
  const apply = (p, F) => { const dx = p[0] - F.o[0], dy = p[1] - F.o[1]; return [F.o[0] + F.c * dx - F.s * dy + F.T[0], F.o[1] + F.s * dx + F.c * dy + F.T[1], p[2] + F.T[2]]; };
  function drawPts(t, upto) {
    let n = 0; const vox = +X.p.vox / 100, seen = vox > 0 ? new Set() : null;
    for (const S of scans) {
      const F = xf(S, t), col = hex2rgb(STC[S.k]), lim = S.k === upto?.k ? upto.n : S.pts.length;
      for (let i = 0; i < lim && n < MAXP; i++) { const p0 = S.pts[i], p = apply(p0, F);
        if (seen) { const key = `${Math.round(p[0] / vox)},${Math.round(p[1] / vox)},${Math.round(p[2] / vox)}`; if (seen.has(key)) continue; seen.add(key); }
        const w = W(p[0], p[1], p[2]); pP[n * 3] = w[0]; pP[n * 3 + 1] = w[1]; pP[n * 3 + 2] = w[2];
        let c = col; if (cmpR && t >= 1) { const v = cmpR.d[p0[5]]; c = v == null || p0[5] < 0 ? [148, 163, 184] : ramp(RAMP_DIV, clamp(-v / cmpR.scale, -1, 1)).map((q) => q); if (v != null && Math.abs(v) < cmpR.lod[p0[5]]) c = [226, 232, 240]; }
        const sh = 0.55 + 0.45 * Math.min(1, p0[4] + 0.2); pC[n * 3] = c[0] / 255 * sh; pC[n * 3 + 1] = c[1] / 255 * sh; pC[n * 3 + 2] = c[2] / 255 * sh; n++; }
    }
    pts.geometry.setDrawRange(0, n); pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.color.needsUpdate = true; return n;
  }
  /* ---- DEM, эзлэхүүн, огтлол, харьцуулалт ---- */
  function buildDem() {
    const nc = O.nu * O.nv, s = new Float64Array(nc), n = new Uint32Array(nc);
    scans.forEach((S) => { const F = xf(S, 1); S.pts.forEach((p0) => { const p = apply(p0, F), pr = param(p[0], p[1], p[2]), c = cellOf(pr[0], pr[1]); if (c < 0) return; s[c] += pr[2]; n[c]++; }); });
    const v = new Float32Array(nc), has = new Uint8Array(nc); for (let c = 0; c < nc; c++) if (n[c]) { v[c] = s[c] / n[c]; has[c] = 1; }
    // сүүдэрт нүдийг хөршүүдээс интерполяц (давталттай дүүргэлт)
    const fill = has.slice(); for (let it = 0; it < 60; it++) { let ch = 0; for (let c = 0; c < nc; c++) { if (fill[c]) continue; const i = c % O.nu, j = (c / O.nu) | 0; let a = 0, w = 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let ii = i + di, jj = j + dj; if (O.kind === "tun") jj = (jj + O.nv) % O.nv; if (ii < 0 || jj < 0 || ii >= O.nu || jj >= O.nv) continue; const q = jj * O.nu + ii; if (fill[q]) { a += v[q]; w++; } } if (w) { v[c] = a / w; fill[c] = 2; ch++; } } if (!ch) break; }
    for (let c = 0; c < nc; c++) if (!fill[c]) v[c] = O.kind === "tun" ? hsd(cellUV(c)[1]) : 0;
    dem = { v, has, n }; return dem;
  }
  function volume() {
    if (!dem) buildDem(); const v = dem.v, nu = O.nu, nv = O.nv, du = (O.dom[1] - O.dom[0]) / nu, dv = (O.dom[3] - O.dom[2]) / nv; let Vg = 0, Vt = 0;
    const inV = (c) => O === OBJ.pile || (O === OBJ.bench ? O.blk(...cellUV(c)) : true);
    if (O.kind === "tun") { for (let c = 0; c < nu * nv; c++) Vg += 0.5 * v[c] ** 2 * du * dv; for (let j = 0; j < nv; j++) for (let i = 0; i < nu - 1; i++) { const a = v[j * nu + i], b = v[j * nu + i + 1], c2 = v[((j + 1) % nv) * nu + i], d = v[((j + 1) % nv) * nu + i + 1]; Vt += 0.5 * du * dv * ((a * a + b * b + d * d) / 3 + (a * a + d * d + c2 * c2) / 3) / 2; } Vt *= nu / (nu - 1); }
    else { for (let c = 0; c < nu * nv; c++) if (inV(c)) Vg += v[c] * du * dv; for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const q = j * nu + i; if (!inV(q)) continue; const a = v[q], b = v[q + 1], c2 = v[q + nu], d = v[q + nu + 1]; Vt += du * dv / 2 * ((a + b + d) / 3 + (a + d + c2) / 3); } }
    const Vtrue = O.V; volR = { Vg, Vt, Vtrue, eg: (Vg / Vtrue - 1) * 100, et: (Vt / Vtrue - 1) * 100, t: Vg * +X.p.rho, over: O.kind === "tun" ? Vg - O.Vd : NaN }; return volR;
  }
  function section() {
    const us = lerp(O.dom[0] + 1, O.dom[1] - 1, +X.p.sec), pr = [];
    scans.forEach((S) => { const F = xf(S, 1); S.pts.forEach((p0) => { const p = apply(p0, F), q = param(p[0], p[1], p[2]); if (Math.abs(q[0] - us) < 0.3) pr.push(q); }); });
    let over = 0, under = 0, nb = 0;
    if (O.kind === "tun") { const B = 72, sm = new Float64Array(B), nn = new Uint16Array(B); pr.forEach((q) => { const b = Math.min(B - 1, Math.floor(q[1] / TAU * B)); sm[b] += q[2]; nn[b]++; }); for (let b = 0; b < B; b++) { if (!nn[b]) continue; nb++; const r = sm[b] / nn[b], rd = hsd((b + 0.5) / B * TAU), d = 0.5 * (r * r - rd * rd) * TAU / B; if (d > 0) over += d; else under -= d; } }
    secR = { us, pr, over, under, cov: O.kind === "tun" ? nb / 72 * 100 : NaN };
    const w = W(us, 0, 0), sz = O.kind === "tun" ? [6 * O.S3, 6 * O.S3] : O.kind === "fac" ? [16 * O.S3, 6 * O.S3] : [(O.dom[3] - O.dom[2]) * O.S3, (O.top || 12) * O.S3];
    const yc = O.kind === "hf" ? (O.dom[2] + O.dom[3]) / 2 : O.kind === "fac" ? -3 : 0, hc = O.kind === "tun" ? HC * O.S3 : O.kind === "fac" ? 7.5 * O.S3 : sz[1] / 2, szz = O.kind === "fac" ? [6 * O.S3, 15 * O.S3] : sz;
    secP.visible = true; secP.rotation.set(0, Math.PI / 2, 0); secP.scale.set(szz[0], szz[1], 1); secP.position.set(w[0], Y0 + hc, TZ - yc * O.S3);
    return secR;
  }
  function compare() {
    if (!dem) buildDem(); const nc = O.nu * O.nv, r = rng(4242), d = new Array(nc), lod = new Float32Array(nc), regZ = rg ? Math.sqrt(mean(rg.filter((x) => !x.fail).map((x) => x.e.tr ** 2))) || 0.002 : 0.05;
    const R = RES[X.p.res], dens = (R0) => (360 / R.dt) * (300 / R.dt) / (R.na * R.ne); let sig = 0, mx = 0, dv = 0, nn = 0;
    for (let c = 0; c < nc; c++) { const nh = dem.n[c]; if (!nh) { d[c] = null; continue; } const [u, v] = cellUV(c), Rr = 15, s1 = sigR(Rr, 0.7) / Math.sqrt(nh * dens()), lo = 1.96 * Math.sqrt(2 * s1 * s1 + regZ * regZ), dt = O.def(u, v, gi(u, v)) + gss(r) * Math.SQRT2 * s1 + gss(r) * regZ * 0.7;
      d[c] = dt; lod[c] = lo; nn++; if (Math.abs(dt) > lo) { sig++; dv += dt * O.ca; } mx = Math.max(mx, Math.abs(dt)); }
    const lods = Array.from(lod).filter((v, c) => d[c] != null);
    cmpR = { d, lod, sig: sig / (nn || 1) * 100, mx, dV: dv, LoD: median(lods), scale: Math.max(0.02, mx * 0.8) }; return cmpR;
  }
  function drawOv() {
    const c = ov.ctx, Wd = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wd, H);
    if (secR && X.p.chartv === "prof") {
      ov.title(`Огтлол x = ${nf(secR.us, 1)} м`); const isT = O.kind === "tun", xs = (v) => 20 + (v - (isT ? -3.5 : O.kind === "fac" ? -2 : O.dom[2])) / (isT ? 7 : O.kind === "fac" ? 4 : O.dom[3] - O.dom[2]) * (Wd - 40), ys = (v) => H - 20 - (v - (isT ? -0.5 : 0)) / (isT ? 5.5 : O.kind === "fac" ? 15 : (O.top || 12)) * (H - 40);
      c.strokeStyle = "#facc15"; c.lineWidth = 2; c.beginPath(); for (let q = 0; q <= 72; q++) { const th = q / 72 * TAU, v = isT ? hsd(th) : 0, p = isT ? [v * Math.cos(th), HC + v * Math.sin(th)] : null; if (!isT) break; q ? c.lineTo(xs(p[0]), ys(p[1])) : c.moveTo(xs(p[0]), ys(p[1])); } c.stroke();
      if (!isT) { c.beginPath(); for (let q = 0; q <= 80; q++) { const v = O.dom[2] + q / 80 * (O.dom[3] - O.dom[2]); if (O.kind === "hf") { const z = O.tv(secR.us, v); q ? c.lineTo(xs(v), ys(z)) : c.moveTo(xs(v), ys(z)); } else { const z = v * 15 / (O.dom[3] - O.dom[2]), d = O.tv(secR.us, z); q ? c.lineTo(xs(d), ys(z)) : c.moveTo(xs(d), ys(z)); } } c.stroke(); }
      c.fillStyle = "#38bdf8"; secR.pr.slice(0, 2500).forEach((q) => { const p = toXYZ(secR.us, q[1], q[2]); const X2 = isT ? p[1] : O.kind === "fac" ? q[2] : q[1], Y2 = isT ? p[2] : O.kind === "fac" ? q[1] : q[2]; c.fillRect(xs(X2) - 1, ys(Y2) - 1, 2, 2); });
      txt(c, isT ? `Илүү ухалт ${nf(secR.over, 2)} м² · дутуу ${nf(secR.under, 2)} м²` : `${secR.pr.length} цэг (шар — үнэн гадаргуу)`, 8, 12, { f: F(11, 800), c: "#fde68a" }); return;
    }
    ov.title("Бүртгэлийн үлдэгдэл, мм");
    if (!rg) { txt(c, scans.length ? "«Бүртгэх» товчийг дарна" : "«Скан» товчоор эхэлнэ", Wd / 2, H / 2, { f: F(12, 700), c: "#94a3b8", a: "center" }); return; }
    rg.forEach((r, q) => { const y = 22 + q * 28; c.fillStyle = STC[q]; c.fillRect(10, y - 8, 14, 14); txt(c, `S${q + 1}`, 30, y, { f: F(11, 800), c: "#e2e8f0" }); txt(c, `бай ${r.vis}${r.colin ? " (шулуун!)" : ""}`, 64, y, { f: F(10.5, 700), c: r.vis >= 3 && !r.colin ? "#86efac" : "#fca5a5" }); txt(c, q ? `ICP давхцал ${nf(r.ov * 100, 0)} %` : "лавлах", 150, y, { f: F(10.5, 700), c: r.ov >= 0.3 ? "#cbd5e1" : "#fca5a5" }); txt(c, r.fail ? "АЛДАА" : nf(r.rms, 1), Wd - 10, y, { f: FM(12, 800), c: r.fail ? "#f87171" : r.rms < 5 ? "#86efac" : "#fde68a", a: "right" }); });
  }
  function chart() {
    if (X.p.chartv === "prof" && secR) { X.chartCfg({ x: O.kind === "tun" ? "y, м" : O.kind === "fac" ? "Цухуйлт d, м" : "y, м", y: "z, м", type: "scatter", series: [{ n: "Скан (огтлол)", c: "#2563eb" }, { n: O.kind === "tun" ? "Төсөл" : "Үнэн гадаргуу", c: "#ca8a04" }], xr: null, yr: null, lines: [] }); X.bars(null);
      X.plotSet(0, secR.pr.slice(0, 500).map((q) => { const p = toXYZ(secR.us, q[1], q[2]); return O.kind === "tun" ? [+p[1].toFixed(3), +p[2].toFixed(3)] : O.kind === "fac" ? [+q[2].toFixed(3), +q[1].toFixed(3)] : [+q[1].toFixed(3), +q[2].toFixed(3)]; }));
      X.plotSet(1, Array.from({ length: 73 }, (_, q) => { if (O.kind === "tun") { const th = q / 72 * TAU, r = hsd(th); return [+(r * Math.cos(th)).toFixed(3), +(HC + r * Math.sin(th)).toFixed(3)]; } const v = O.dom[2] + q / 72 * (O.dom[3] - O.dom[2]); return O.kind === "fac" ? [+O.tv(secR.us, v).toFixed(3), +v.toFixed(3)] : [+v.toFixed(3), +O.tv(secR.us, v).toFixed(3)]; })); return; }
    // байрлалын тоо ↔ бүрхэлт ба эзлэхүүний алдаа (бага нягтралаар хурдан тооцоо)
    const keepS = scans, keepD = dem, keepR = rg, a = [], b = [], ns0 = X.p.ns;
    for (let n = 1; n <= 6; n++) { X.p.ns = n; sts = O.st(n, X.p.plc); scans = sts.map((_, k) => scanStation(k, true)); rg = null; dem = null; const cv = coverage(scans); a.push([n, +cv.cov.toFixed(1)]); if (O.kind !== "fac") { const v = volume(); b.push([n, +Math.abs(v.eg).toFixed(2)]); } }
    X.p.ns = ns0; sts = O.st(+ns0, X.p.plc); scans = keepS; dem = keepD; rg = keepR; volR = volR && keepD ? volume() : null;
    X.chartCfg({ x: "Сканы байрлалын тоо", y: "Бүрхэлт, % · |алдаа| V, %", type: "both", series: [{ n: "Бүрхэлт, %", c: "#16a34a" }, { n: "Эзлэхүүний алдаа, %", c: "#dc2626" }], xr: [1, 6], yr: [0, 100], lines: [{ x: +X.p.ns, n: "одоо", c: "#64748b" }] }); X.bars(null); X.plotSet(0, a); X.plotSet(1, b);
  }
  function buildMesh() {
    while (meshG.children.length) kill(meshG.children[0]); if (!dem) buildDem();
    const v = dem.v, nu = O.nu, nv = O.nv, fn = (u, w) => { const i = clamp(Math.round((u - O.dom[0]) / (O.dom[1] - O.dom[0]) * nu - 0.5), 0, nu - 1), j = O.kind === "tun" ? ((Math.round((w - O.dom[2]) / (O.dom[3] - O.dom[2]) * nv - 0.5) % nv) + nv) % nv : clamp(Math.round((w - O.dom[2]) / (O.dom[3] - O.dom[2]) * nv - 0.5), 0, nv - 1); return v[j * nu + i] + (O.kind === "tun" ? -0.03 : O.kind === "fac" ? 0.03 : 0.03); };
    const g = surfGeo(fn, nu, nv), cols = new Float32Array(g.attributes.position.count * 3), pa = g.attributes.position;
    for (let q = 0; q < pa.count; q++) { const t = O.kind === "hf" ? (pa.getY(q) - Y0) / ((O.top || 12) * O.S3) : 0.5, c = ramp(RAMP_HEAT, clamp(t, 0, 1)); cols[q * 3] = c[0] / 255; cols[q * 3 + 1] = c[1] / 255; cols[q * 3 + 2] = c[2] / 255; }
    g.setAttribute("color", new T.BufferAttribute(cols, 3));
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, transparent: true, opacity: 0.72, side: T.DoubleSide, depthWrite: false })); meshG.add(m); X.tag(m, "TIN / торын гадаргуу (DEM, сүүдэрт хэсэг интерполяц)");
    const w = new T.Mesh(g, new T.MeshBasicMaterial({ color: X.col("#0f172a"), wireframe: true, transparent: true, opacity: 0.25, toneMapped: false })); meshG.add(w); meshOn = true;
  }
  const ptsM = () => { const R = RES[X.p.res], n = (360 / R.dt) * (300 / R.dt); return n * scans.length / 1e6; };
  function spacing() { if (!scans.length) return NaN; const R = RES[X.p.res], rs = []; scans.forEach((S) => S.pts.forEach((p, i) => { if (i % 17 === 0) rs.push(p[3] / Math.max(0.15, p[4])); })); return median(rs) * R.dt * D2R * 1000; }
  const I = {
    title: "Газрын лазер сканнер: цэгийн нягт, сүүдэр, сканы бүртгэл (registration), цэгэн үүлнээс огтлол, эзлэхүүн, хэв гажилт",
    goal: "Лазер сканнерийн өнцгийн алхам, зайнаас <b>цэгийн зай, толбоны хэмжээ, зайн шуугиан</b>-ыг тодорхойлж сканы байрлалуудыг сүүдэргүй байхаар төлөвлөх; тэмдэгт бай / үүлнээс үүл (ICP) аргаар сканы <b>бүртгэл</b> хийж алдааг үнэлэх, улсын координатад холбох; цэгэн үүлнээс <b>овоолгын эзлэхүүн</b> (TIN/торын арга), малталтын хөндлөн огтлол, төслөөс илүү/дутуу ухалт, хоёр хугацааны үүлний зөрүүг гаргах.",
    kit: ["Газрын лазер сканнер (импульсийн/фазын, 1 сая цэг/с, 3 мм @ 50 м), штатив", "Бөмбөлөг ба шатрын бай 6 ш", "Тахеометр/GNSS (байн координат)", "Цэгэн үүл боловсруулах программ", "Зөөврийн (SLAM) сканнер сонголт"],
    theory: "<p><b>Зай:</b> нислэгийн хугацаа <b>R = c·Δt/2</b>; фазын <b>R = (c/(2f))·(Δφ/2π + n)</b>. Цэгийн зай <b>Δ = R·Δθ</b> (Δθ = 0.036° → 10 м-т 6.3 мм; 1/2 горимд 0.072° → 12.6 мм); толбоны хэмжээ <b>d = d<sub>0</sub> + R·γ</b> (γ 0.2–0.3 мрад). Ташуу тусгалд <b>Δ<sub>гадаргуу</sub> = Δ/cos i</b>; зайн шуугиан <b>σ<sub>R</sub> ≈ σ<sub>0</sub>·(1 + (R/R<sub>0</sub>)²)/√(ойлт·cos i)</b> — нүүрс (ойлт ≈ 0.1) шуугиантай. Нэг сканы цэг = (360/Δθ)·(FOV<sub>босоо</sub>/Δθ); хугацаа цэгийн тоотой пропорциональ.</p>" +
      "<p><b>Бүртгэл:</b> 6 параметрт хатуу хувиргалт (3 эргэлт + 3 шилжилт) — ≥ 3 шулуун дээр биш байгаар (Хорн/SVD), үлдэгдлийн RMSE; <b>ICP</b> цэгээс хавтгай хүртэлх зайг давталтаар багасгана (шинэ скан бүртгэгдсэн үүлтэй ≥ 30 % давхцвал найдвартай, 10–30 %-д нарийвчлал буурна, (≥ 30 % давхцал, сайн эхний байрлал хэрэгтэй)lt; 10 %-д нийлэхгүй; сайн эхний байрлал хэрэгтэй). Хонгил геометрийн хувьд «гулгамтгай» — ICP тэнхлэгийн дагуу гулсана. Сканы гинжинд алдаа √k-аар хуримтлагдана → хоёр төгсгөлд хяналт.</p>" +
      "<p><b>Эзлэхүүн:</b> TIN призм <b>V = ΣA<sub>i</sub>·(h<sub>1</sub> + h<sub>2</sub> + h<sub>3</sub>)/3</b>; торын арга <b>V = Σh<sub>ij</sub>·Δ²</b>; тонн = V·ρ<sub>овоо</sub>. Харагдаагүй (сүүдэр) хэсгийг интерполяц хийдэг тул эзлэхүүний алдааг шуугиан бус <b>сүүдэр</b> давамгайлна.</p>" +
      "<p><b>Хэв гажилт:</b> үүлнээс үүл / M3C2 зай; илрүүлэх босго <b>LoD = 1.96·√(σ<sub>1</sub>² + σ<sub>2</sub>² + reg²)</b>. Хонгилд скан ба төслийн профилийн хоорондох талбай — илүү (overbreak) / дутуу (underbreak) ухалт, м².</p>",
    safety: "Лазерын анги (1 — нүдэнд аюулгүй; 3R бол нүд рүү чиглүүлэхгүй); уурхайн мөр, овоолгын тогтворгүй налуугаас зайтай байрлах; хүнд машины хөдөлгөөнөөс хамгаалсан бүсэд сканнер тавих; далд малталтад дээврийн үзлэг.",
    steps: ["Объектыг тойруулан сканы байрлалуудыг сүүдэр багатай байхаар төлөвлөнө", "Байнуудыг скан бүрээс ≥ 3 харагдахаар байрлуулна", "Нягтралыг сонгож скан хийнэ", "Сканыг байгаар/ICP-ээр бүртгэж алдааг шалгана", "Цэгэн үүлийг цэвэрлэж (шүүлт) гадаргуу байгуулна", "Эзлэхүүн, огтлол, хэв гажилтыг гаргаж хяналтын хэмжилттэй тулгана"],
    params: [
      { k: "obj", n: "Объект", opts: Object.entries(OBJ).map(([k, v]) => [k, v.n]), v: "pile" },
      { k: "ns", n: "Сканы байрлал", min: 1, max: 6, step: 1, v: 3 },
      { k: "plc", n: "Байрлалын схем", opts: [["ring", "Тойруулан / жигд"], ["side", "Нэг талд бөөгнөрсөн"], ["line", "Шугамаар"]], v: "ring" },
      { k: "res", n: "Нягтрал", opts: Object.entries(RES).map(([k, v]) => [k, v.n]), v: "r4" },
      { k: "nt", n: "Байны тоо", min: 0, max: 6, step: 1, v: 4 },
      { k: "reg", n: "Бүртгэлийн арга", opts: [["tg", "Бай"], ["icp", "ICP (үүлнээс үүл)"], ["both", "Бай + ICP"]], v: "tg" },
      { k: "noise", n: "Зайн шуугиан σ₀", opts: [["1", "1 мм"], ["3", "3 мм"], ["8", "8 мм"]], v: "3" },
      { k: "vox", n: "Воксел шүүлтүүр", u: "см", min: 0, max: 20, step: 1, v: 5 },
      { k: "rho", n: "Овоолгын нягт ρ", u: "т/м³", min: 0.8, max: 2.2, step: 0.05, v: 0.95 },
      { k: "sec", n: "Огтлолын байрлал", min: 0, max: 1, step: 0.05, v: 0.5 },
      { k: "chartv", n: "График", opts: [["st", "Бүрхэлт ба алдаа ↔ байрлалын тоо"], ["prof", "Огтлолын профиль"]], v: "st" },
    ],
    actions: [{ k: "scan", n: "Скан", pri: true, icon: "play" }, { k: "move", n: "Сканнер зөөх" }, { k: "reg", n: "Бүртгэх" }, { k: "mesh", n: "Гадаргуу (TIN)" }, { k: "vol", n: "Эзлэхүүн" }, { k: "sec", n: "Огтлол" }, { k: "cmp", n: "Хугацааг харьцуулах" }, { k: "rec", n: "Бүртгэх (хүснэгт)" }],
    chart: { x: "Сканы байрлалын тоо", y: "Бүрхэлт, % · |алдаа| V, %", type: "both" },
    cols: ["Скан", "Цэг, сая", "Бай", "Бүртгэлийн RMSE, мм", "Бүрхэлт, %", "V, м³", "Алдаа, %"],
    view: { pos: [-0.6, 6.4, 8.4], target: [-0.6, 0.9, 0] },
    reset() { X.clearRows(); X.result(null); setup(); chart(); drawOv(); X.step(0); },
    onParam(k) {
      if (k === "chartv") { drawOv(); chart(); return; }
      if (k === "sec") { if (scans.length) { section(); drawOv(); if (X.p.chartv === "prof") chart(); } return; }
      if (k === "rho") return;
      if (k === "vox") { if (scans.length) drawPts(regd ? 1 : 0); return; }
      if (k === "obj") { setup(); chart(); drawOv(); return; }
      if (k === "nt") { targets(); if (rg) { register(); drawOv(); } return; }
      if (k === "reg") { if (rg) { register(); dem = null; drawPts(1); if (volR) volume(); drawOv(); } return; }
      stations(); scans = []; rg = null; dem = null; volR = null; secR = null; cmpR = null; regd = 0; pts.geometry.setDrawRange(0, 0); while (meshG.children.length) kill(meshG.children[0]); chart(); drawOv();
    },
    onAction(k) {
      if (k === "scan") { stations(); scans = []; rg = null; dem = null; volR = null; secR = null; cmpR = null; regd = 0; while (meshG.children.length) kill(meshG.children[0]); scanQ = 0; scanT = 0; curSt = 0; X.step(0); if (tgs.length >= 3) X.step(1); }
      else if (k === "move") { const o = ["ring", "side", "line"], nx = o[(o.indexOf(X.p.plc) + 1) % 3]; X.setParam("plc", nx); I.onParam("plc", nx); X.note(`Байрлалын схем: ${{ ring: "тойруулан / жигд", side: "нэг талд бөөгнөрсөн", line: "шугамаар" }[nx]} — дахин скан хийнэ`); }
      else if (k === "reg") {
        if (!scans.length || scanQ >= 0) { X.note("Эхлээд скан хийнэ үү", true); return; } register(); regA = 0.001; dem = null; X.step(3); drawOv();
        const f = rg.filter((r) => r.fail), worst = rg.filter((r) => !r.fail).sort((a, b) => b.rms - a.rms)[0];
        X.note(f.length ? `Бүртгэл бүтэлгүй: ${f.map((r) => "S" + (r.q + 1)).join(", ")} — ${X.p.reg === "tg" ? "харагдах бай < 3" : "ICP давхцал < 10 %"}` : `Бүртгэл: RMSE ${rg.map((r) => (r.q ? nf(r.rms, 1) : "лавлах")).join(" / ")} мм${worst && worst.colin ? " — байнууд бараг нэг шулуун дээр!" : ""}${O.kind === "tun" && X.p.reg === "icp" ? " — ICP хонгилын тэнхлэгийн дагуу гулсаж болзошгүй" : ""}`, f.length > 0);
      }
      else if (k === "mesh") { if (!scans.length) { X.note("Эхлээд скан хийнэ үү", true); return; } buildDem(); buildMesh(); X.step(4); const cv = coverage(scans); X.note(`DEM ${O.nu}×${O.nv} нүд: хэмжигдээгүй (сүүдэр) ${nf(100 - cv.cov, 1)} % нь хөршөөс интерполяц`); }
      else if (k === "vol") {
        if (!scans.length) { X.note("Эхлээд скан хийнэ үү", true); return; } if (O.kind === "fac") { X.note("Фасадад эзлэхүүн тооцохгүй — «Хугацааг харьцуулах»-аар хэв гажилтыг шинжилнэ"); return; }
        if (!rg) register(); const v = volume(), cv = coverage(scans); X.step(5);
        X.result(O.kind === "tun" ? `Хонгил (30 м): ухсан эзлэхүүн <b>${nf(v.Vg, 1)} м³</b> (TIN ${nf(v.Vt, 1)}), төсөл ${nf(O.Vd, 1)} м³ → илүү ухалт <b>${nf(v.over, 1)} м³</b> (${nf(v.over / O.Vd * 100, 1)} %). Жинхэнэ ${nf(v.Vtrue, 1)} м³, алдаа ${nfs(v.eg, 2)} %.`
          : `${O.n}: торын арга <b>${ni(v.Vg)} м³</b>, TIN <b>${ni(v.Vt)} м³</b>; жинхэнэ ${ni(v.Vtrue)} м³ → алдаа <b>${nfs(v.eg, 2)} %</b> (TIN ${nfs(v.et, 2)} %). Тонн = V·ρ = ${ni(v.t)} т. Бүрхэлт ${nf(cv.cov, 1)} %, сүүдэрт ${nf(cv.occ, 0)} м². Сканнерт харагдаагүйг хэмжиж чадахгүй — эзлэхүүний алдааг цэгийн шуугиан бус сүүдэр давамгайлна; нэг нэмэлт байрлал нягтралыг хоёр дахин өсгөхөөс илүү үр дүнтэй.`);
      }
      else if (k === "sec") { if (!scans.length) { X.note("Эхлээд скан хийнэ үү", true); return; } X.setParam("sec", +((+X.p.sec + 0.2) % 1.0001).toFixed(2)); section(); X.setParam("chartv", "prof"); drawOv(); chart(); X.step(5); if (O.kind === "tun") X.note(`x = ${nf(secR.us, 1)} м: илүү ухалт ${nf(secR.over, 2)} м², дутуу ${nf(secR.under, 2)} м² (профилийн бүрхэлт ${nf(secR.cov, 0)} %)`); }
      else if (k === "cmp") {
        if (!scans.length) { X.note("Эхлээд скан хийнэ үү", true); return; } if (!rg) register(); regd = 1; const r = compare(); drawPts(1); X.step(5);
        X.result(`Хоёр хугацааны үүл (M3C2 маягийн зай): LoD<sub>95</sub> медиан <b>${nf(r.LoD * 1000, 1)} мм</b>; ач холбогдолтой өөрчлөлт <b>${nf(r.sig, 1)} %</b> нүдэнд, хамгийн их |d| = ${nf(r.mx * 1000, 0)} мм${O.kind === "hf" ? `, эзлэхүүний өөрчлөлт ${ni(r.dV)} м³` : ""}. ${O.kind === "tun" ? "Хонгилын ханын нийлэлт (convergence) ба шалны хөөлт." : O.kind === "fac" ? "Фасадын 15 мм-ийн товойлтыг LoD-оос бага бол илрүүлэхгүй — шуугиан, бүртгэлийн алдааг багасгана." : O === OBJ.bench ? "Мөрийн оройн суулт ба ёроолын товойлт — налуугийн тогтворгүй байдлын шинж." : "Овоолгын баруун (+X) хэсгээс ачиж, зүүн (−X) талд нэмж буулгасан."} Өнгө: улаан — буурсан, ногоон — өссөн, цайвар — LoD-оос бага.`);
      }
      else if (k === "rec") { const cv = scans.length ? coverage(scans) : null, v = scans.length && O.kind !== "fac" ? volume() : null; X.row([`${scans.length || X.p.ns}× ${RES[X.p.res].n.split(" ")[0]} ${{ tg: "бай", icp: "ICP", both: "бай+ICP" }[X.p.reg]} ${{ ring: "тойр.", side: "нэг тал", line: "шугам" }[X.p.plc]}`, +ptsM().toFixed(1), tgs.length, rg ? +nf(Math.max(...rg.slice(1).map((r) => (r.fail ? 999 : r.rms)), 0), 1) : "—", cv ? +cv.cov.toFixed(1) : "—", v ? Math.round(v.Vg) : "—", v ? +v.eg.toFixed(2) : "—"]); }
    },
    tick(dt, t) {
      yoke.rotation.y += dt * (scanQ >= 0 ? 3.2 : 0.3); mir.rotation.x += dt * (scanQ >= 0 ? 40 : 0);
      if (scanQ >= 0) {
        if (!scans[scanQ]) { scans[scanQ] = scanStation(scanQ); const s = sts[scanQ], w = W(s[0], s[1], s[2] - 1.6 + (O.kind === "hf" ? gi(s[0], s[1]) : 0)); scn.position.set(w[0], w[1], w[2]); scanT = 0; }
        scanT = Math.min(1, scanT + dt / 1.6); const S = scans[scanQ], n = Math.floor(S.pts.length * scanT);
        if (gs(dt) || scanT >= 1) { drawPts(0, { k: scanQ, n }); const az = scanT * TAU, F = xf(S, 0), L = []; const hw = [scn.position.x, scn.position.y + 1.2 * scn.scale.y, scn.position.z]; for (let i = Math.max(0, n - 600); i < n && L.length < 118; i += 10) { const p = apply(S.pts[i], F), w = W(p[0], p[1], p[2]); L.push(hw, w); } fan.set(L); yoke.rotation.y = -az; }
        if (scanT >= 1) { scanQ++; if (scanQ >= sts.length) { scanQ = -1; fan.set([]); X.step(2); const cv = coverage(scans); chart(); drawOv(); X.note(`${sts.length} скан: ${nf(ptsM(), 1)} сая цэг, бүрхэлт ${nf(cv.cov, 1)} %, сүүдэрт ${nf(cv.occ, 0)} м² — одоо «Бүртгэх»`); } }
      }
      if (regA > 0 && regA < 1) { regA = Math.min(1, regA + dt / 1.2); if (gs(dt) || regA >= 1) drawPts(ease(regA)); if (regA >= 1) regd = 1; }
      if (gt(dt)) setL(lbl, scanQ >= 0 ? `S${scanQ + 1}/${sts.length} · ${nf(scanT * 100, 0)} %` : rg ? "бүртгэсэн" : `${RES[X.p.res].n.split(" ")[0]}`);
    },
    read() {
      if (!O) return []; const cv = scans.length ? coverage(scans) : null, R = RES[X.p.res];
      return [["Цэгийн тоо", scans.length ? nf(ptsM(), 1) : "—", scans.length ? "сая" : ""], ["Дундаж цэгийн зай (объект)", scans.length ? nf(spacing(), 1) : nf(10 * R.dt * D2R * 1000, 1) + " @10 м", "мм"], ["Бүрхэлт", cv ? nf(cv.cov, 1) : "—", cv ? "%" : ""], ["Сүүдэрт талбай", cv ? nf(cv.occ, 0) : "—", cv ? "м²" : ""],
        ["Бүртгэлийн RMSE", rg ? rg.map((r, q) => (q ? (r.fail ? "✗" : nf(r.rms, 1)) : "лавл.")).join(" / ") : "—", rg ? "мм" : ""], ["Геоолголтын үлдэгдэл", rg && Number.isFinite(rg[0].geo) ? nf(rg[0].geo, 1) : "—", rg && Number.isFinite(rg[0].geo) ? "мм" : ""],
        ["V (TIN / тор)", volR ? `${ni(volR.Vt)} / ${ni(volR.Vg)}` : "—", volR ? "м³" : ""], ["V жинхэнэ", O.kind === "fac" ? "—" : ni(O.V), O.kind === "fac" ? "" : "м³"], ["Тонн", volR && O.kind === "hf" ? ni(volR.t) : "—", volR && O.kind === "hf" ? "т" : ""],
        ["Илүү / дутуу ухалт", secR && O.kind === "tun" ? `${nf(secR.over, 2)} / ${nf(secR.under, 2)}` : "—", secR && O.kind === "tun" ? "м²" : ""], ["LoD₉₅", cmpR ? nf(cmpR.LoD * 1000, 1) : "—", cmpR ? "мм" : ""]];
    },
    busy: () => scanQ >= 0 || (regA > 0 && regA < 1),
    snap: () => ({ s: scans.length && scanQ < 0 ? 1 : 0, r: rg ? 1 : 0, m: meshOn ? 1 : 0, v: volR ? 1 : 0, c: cmpR ? 1 : 0 }),
    load(s) { if (!s) return; if (ok !== X.p.obj) setup(); stations(); targets(); if (s.s) { scans = sts.map((_, k) => scanStation(k)); scanQ = -1; if (s.r) { register(); regd = 1; regA = 1; } drawPts(regd ? 1 : 0); if (s.m) buildMesh(); if (s.v && O.kind !== "fac") volume(); if (s.c) { compare(); drawPts(1); } } drawOv(); chart(); },
  };
  const gt = gate(5), gs = gate(14);
  return I;
};

SG.sim("land", (X, mode, sub) => (LM[mode] || LM.parcel)(X, sub));
SG.sim("scan", (X, mode, sub) => (SC[mode] || SC.uav)(X, sub));
})();
