/* surgalt.mn — лабораторийн хөдөлгүүр «geol»: геологи (их сургуулийн геологи, хайгуулын хөтөлбөр).
   crystal — талстын симметр, сингони, анги, Миллерийн индекс, хавьтах гониометр (Стеногийн хууль), Вульфын тор дээр стереограмм;
             талстыг тал бүрийн хавтгайн хагас огторгуйн огтлолцлоор (half-space) барьдаг тул жигд бус ургасан талст ч өнцгөө хадгална
   ore     — хүдрийн (ойсон гэрлийн) микроскоп: R %, хоёр ойлт, анизотроп, дотоод рефлекс, Виккерсийн бичил хатуулаг, цэг тоолох,
             эзлэхүүн/жингийн %, Cu–Mo–Pb–Zn–Fe агуулга, ширхгийн хэмжээ, чөлөөлөлт (Вороной бүтэц + судал + задрал + орлолтын хүрээ)
   qapf    — механик тавцангаар цэг тоолох модал шинжилгээ (±2σ, Ван дер Плас – Тоби), Q′A′P′, IUGS/Штрекайзены QAPF, өнгөний индекс M,
             плагиоклазын An (Мишель-Левийн тэгш хэмт унтралт); интерференцийн өнгийг CIE 1931-ээр спектр интегралчилж гаргана
   thin    — шлиф бэлтгэл: зүсэх → зүлгэх (Престон dh/dt = k·p·v, гэмтлийн гүн ≈ ⅓ ширхэг) → эпоксиор наах → нимгэлэх (6×4 зузааны тор,
             шаантаг) → кварцын интерференцийн өнгөөр 30 мкм хянах → бүрхүүл шил / алмазан өнгөлгөө; гажиг (бөмбөлөг, урагдалт, ховил)
   strat   — био-стратиграф: чиглүүлэгч олдвор таних, тархалтын хүрээний давхцал (Оппелийн бүс), зүсэлт харьцуулах, үл нийцэл, хагарлын
             давталт, дахин хуримтлагдсан олдвор, нас–гүний график (хуримтлалын хурд)
   map     — геологийн зураглал: рельефийн блок дээр давхаргын гарш (V-ийн дүрэм), уулын луужин, гурван цэгийн бодлого, стратоизогипс,
             харагдах уналт tan δ′ = tan δ·sin β, жинхэнэ зузаан, A–B зүсэлт; атираа, хагарал, үл нийцэл
   model3d — цооногийн өгөгдлөөс 3D загвар: өгөгдөл шалгах, контакт сонгох, nearest / IDW / RBF интерполяц (40×40), хагарлын блок,
             изопахит, эзлэхүүн, тоннаж, хөрс хуулалтын харьцаа, нэг нэгээр нь орхих (LOO) алдаа, шалгах цооног, торын нягтын нөлөө
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (талбайн загварыг масштабтай макетаар), тавцангийн гадаргуу y = 0.
   Хэмжилтийн шуугиан — сценарийн үрээр (seed) тодорхойлогдох детерминист RNG. Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна. */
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
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const az360 = (a) => ((a % 360) + 360) % 360;
const pad3 = (a) => String(Math.round(az360(a)) % 360).padStart(3, "0");
// детерминист RNG (mulberry32) ба Гауссын шуугиан
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const strSeed = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// бүхэл координатын хэш → [0,1) (процедур бүтэц)
function h2(ix, iy, s = 0) { let h = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(s | 0, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
// утгын шуугиан (2D, гөлгөр) ба fbm
function vnoise(x, y, s = 0) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h2(ix, iy, s), h2(ix + 1, iy, s), u), lerp(h2(ix, iy + 1, s), h2(ix + 1, iy + 1, s), u), v); }
function fbm(x, y, s = 0, o = 4) { let a = 0, w = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { a += w * vnoise(x * f, y * f, s + i * 17); n += w; w *= 0.5; f *= 2.03; } return a / n; }
// Вороной (жигдрүүлсэн тор): {id, f1, f2, px, py} — ширхэгт бүтцийн үндэс; cell — нүдний хэмжээ
const _vr = { id: 0, f1: 0, f2: 0, px: 0, py: 0, ix: 0, iy: 0 };
function vor(x, y, cell, s = 0, jit = 0.9) {
  const gx = x / cell, gy = y / cell, ix = Math.floor(gx), iy = Math.floor(gy);
  let f1 = 1e9, f2 = 1e9, bx = 0, by = 0, bpx = 0, bpy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i, cy = iy + j, px = cx + 0.5 + (h2(cx, cy, s) - 0.5) * jit, py = cy + 0.5 + (h2(cx, cy, s + 911) - 0.5) * jit, dx = px - gx, dy = py - gy, d = dx * dx + dy * dy;
    if (d < f1) { f2 = f1; f1 = d; bx = cx; by = cy; bpx = px; bpy = py; } else if (d < f2) f2 = d;
  }
  _vr.f1 = Math.sqrt(f1) * cell; _vr.f2 = Math.sqrt(f2) * cell; _vr.ix = bx; _vr.iy = by; _vr.px = bpx * cell; _vr.py = bpy * cell; _vr.id = h2(bx, by, s + 3); return _vr;
}
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _m4 = T ? new T.Matrix4() : null, _c = T ? new T.Color() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = lines.join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// бодит цагаар (performance.now) хязгаарлах — удаан кадртай үед ч тогтмол давтамжтай
const gateT = (hz = 4) => { let t0 = -1e9; return () => { const t = performance.now(); if (t - t0 >= 1000 / hz) { t0 = t; return true; } return false; }; };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb2hex = (r, g, b) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { if (!m.geometry?.userData?.keep) m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
function emptyG(g) { while (g.children.length) kill(g.children[g.children.length - 1]); }
// тэгш өнцөгт хавтан (суурь y=0) — бие даасан материалтай текстуртай нүүр
function texPlane(X, w, h, cv, o = {}) { const m = new T.Mesh(new T.PlaneGeometry(w, h), o.basic ? basic(X, { map: ctex(cv), op: o.op, side: o.side }) : own(X, "#ffffff", { map: ctex(cv), r: o.r ?? 0.7, side: o.side, op: o.op })); return m; }
// Гауссын арилгалт — A: n×n Float64Array (эвдэрнэ), b: n → x эсвэл null
function gsolve(A, b, n) {
  let sc = 0; for (let i = 0; i < n * n; i++) sc = Math.max(sc, Math.abs(A[i])); if (!(sc > 0)) return null;
  for (let k = 0; k < n; k++) {
    let p = k, mx = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > mx) { mx = v; p = i; } }
    if (!(mx > sc * 1e-14)) return null;
    if (p !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
    const akk = A[k * n + k];
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / akk; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; }
  }
  const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; }
  for (let i = 0; i < n; i++) if (!isFinite(x[i])) return null;
  return x;
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line, fill}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, under, over}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || xb === xa) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4].filter((v) => v >= Math.min(xa, xb) - 1e-9 && v <= Math.max(xa, xb) + 1e-9) : ticks(Math.min(xa, xb), Math.max(xa, xb), o.nx || 5));
  const yt = o.yt || (o.logy ? [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.fill && s.pts.length > 1) { c.globalAlpha = s.fa ?? 0.85; c.fillStyle = s.fill; c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.closePath(); c.fill(); c.globalAlpha = 1; c.fillStyle = s.c || "#2563eb"; }
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}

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
// модон тавиур (тавиурын ёроол y=0)
function tray(X, w, d, c = "#a8743f") {
  const g = new T.Group(), m = X.mat(c, { r: 0.75 });
  const b = X.box(w, 0.06, d, m); g.add(b);
  [[0, d / 2 - 0.03, w, 0.06], [0, -d / 2 + 0.03, w, 0.06]].forEach(([x, z, ww, dd]) => { const s = X.box(ww, 0.16, dd, m); s.position.set(x, 0, z); g.add(s); });
  [[w / 2 - 0.03, 0], [-w / 2 + 0.03, 0]].forEach(([x, z]) => { const s = X.box(0.06, 0.16, d, m); s.position.set(x, 0, z); g.add(s); });
  return g;
}

/* ---------- Мишель-Левийн интерференцийн өнгө (CIE 1931, Wyman–Sloan–Shirley 2013 ойролцоолол) ---------- */
const gpw = (l, m, s1, s2) => { const t = (l - m) / (l < m ? s1 : s2); return Math.exp(-0.5 * t * t); };
const CMF = (l) => [1.056 * gpw(l, 599.8, 37.9, 31.0) + 0.362 * gpw(l, 442.0, 16.0, 26.7) - 0.065 * gpw(l, 501.1, 20.4, 26.2),
  0.821 * gpw(l, 568.8, 46.9, 40.5) + 0.286 * gpw(l, 530.9, 16.3, 31.1), 1.217 * gpw(l, 437.0, 11.8, 36.0) + 0.681 * gpw(l, 459.0, 26.0, 13.8)];
let MLUT = null; // Γ = 0…3000 нм, 5 нм алхамтай → sRGB 0..255 (хөндлөн николь, φ = 45°)
function mlInit() {
  if (MLUT) return MLUT;
  const L = []; for (let l = 380; l <= 760; l += 5) L.push([l, ...CMF(l)]);
  const toLin = (X3, Y3, Z3) => [3.2406 * X3 - 1.5372 * Y3 - 0.4986 * Z3, -0.9689 * X3 + 1.8758 * Y3 + 0.0415 * Z3, 0.0557 * X3 - 0.2040 * Y3 + 1.0570 * Z3];
  let W = [0, 0, 0]; for (const [, x, y, z] of L) { W[0] += x; W[1] += y; W[2] += z; }
  const Wl = toLin(W[0] / W[1], 1, W[2] / W[1]);
  const enc = (v) => { v = clamp(v, 0, 1); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); };
  MLUT = new Uint8ClampedArray(601 * 3);
  for (let i = 0; i <= 600; i++) {
    const G = i * 5; let x = 0, y = 0, z = 0;
    for (const [l, cx, cy, cz] of L) { const s = Math.sin(Math.PI * G / l), tr = s * s; x += tr * cx; y += tr * cy; z += tr * cz; }
    const lin = toLin(x / W[1], y / W[1], z / W[1]);
    for (let k = 0; k < 3; k++) MLUT[i * 3 + k] = enc(lin[k] / Wl[k] * 1.05);
  }
  return MLUT;
}
// mlRGB(Γ нм, I 0..1) → [r,g,b] — sin²(2φ) эрчмээр үржүүлсэн өнгө
function mlRGB(G, I = 1, out = [0, 0, 0]) { const M = mlInit(), f = clamp(G, 0, 2999) / 5, i = Math.floor(f), u = f - i;
  for (let k = 0; k < 3; k++) out[k] = lerp(M[i * 3 + k], M[Math.min(600, i + 1) * 3 + k], u) * I; return out; }
const mlHex = (G) => { const c = mlRGB(G); return rgb2hex(c[0], c[1], c[2]); };
function mlName(G) {
  if (G < 60) return "хар (унтралт)"; if (G < 150) return "төмөрлөг саарал (I)"; if (G < 230) return "саарал-цагаан (I)"; if (G < 300) return "цагаан / цайвар сүрэл (I)";
  if (G < 410) return "шар (I)"; if (G < 500) return "улбар шар (I)"; if (G < 565) return "улаан (I эрэмбийн төгсгөл)"; if (G < 600) return "ягаан-нил (II)"; if (G < 700) return "хөх (II)";
  if (G < 800) return "ногоон (II)"; if (G < 920) return "шар (II)"; if (G < 1130) return "улаан-ягаан (II)"; if (G < 1400) return "ногоон-хөх (III)"; if (G < 1700) return "ягаан-ногоон (III)"; return "өндөр эрэмбийн сувдан цагаан";
}

/* ---------- поляризацын (туйлширсан гэрлийн) микроскоп ---------- */
// polMicro(X, {refl, mech}) → {g, stage (эргэх тавцан), slide (тавцан дээрх зөөгдөх бүлэг), setObj(i), setRot(°), analyser(on), light(on), mechKnobs[]}
function polMicro(X, o = {}) {
  const g = new T.Group(), body = o.body || "#eef2f6", dark = "#1f2937", chrome = { m: 0.85, r: 0.25 };
  const base = X.rbox(2.3, 0.36, 2.9, 0.12, body, { r: 0.4 }); g.add(base);
  const foot = X.rbox(2.36, 0.06, 2.96, 0.03, dark, { r: 0.6 }); g.add(foot);
  // гэрэл (доод) — ойсон гэрэлд унтраастай
  const lampM = own(X, "#fff7d6", { e: "#fff3b0", ei: o.refl ? 0.15 : 1.2, r: 0.3 });
  const lamp = X.cyl(0.2, 0.2, 0.05, lampM, { seg: 24 }); lamp.position.set(0, 0.36, 0.25); g.add(lamp);
  const fd = new T.Mesh(new T.TorusGeometry(0.26, 0.035, 8, 28), X.mat("#475569", { m: 0.6 })); fd.rotation.x = Math.PI / 2; fd.position.set(0, 0.4, 0.25); g.add(fd);
  // шон (тохой)
  g.add(X.tube([[0, 0.3, -1.05], [0, 1.6, -1.18], [0, 3.2, -1.0], [0, 3.85, -0.45]], 0.27, body, { r: 0.4 }));
  const pillar = X.rbox(0.62, 3.1, 0.5, 0.1, body, { r: 0.4 }); pillar.position.set(0, 0.3, -1.12); g.add(pillar);
  // фокусын бариулууд
  [-1, 1].forEach((s) => { const k = X.cyl(0.32, 0.32, 0.16, dark, { r: 0.5 }); k.rotation.z = Math.PI / 2; k.position.set(s * 0.4, 1.15, -1.05); g.add(k); const f = X.cyl(0.18, 0.18, 0.12, "#64748b", chrome); f.rotation.z = Math.PI / 2; f.position.set(s * 0.54, 1.15, -1.05); g.add(f); });
  // конденсор, поляризатор
  const cond = X.cyl(0.24, 0.2, 0.36, dark, { r: 0.45 }); cond.position.set(0, 1.08, 0.25); g.add(cond);
  const pol = X.cyl(0.3, 0.3, 0.06, "#374151", { r: 0.4 }); pol.position.set(0, 0.98, 0.25); g.add(pol);
  const polTab = X.box(0.24, 0.04, 0.1, "#9ca3af", chrome); polTab.position.set(0.36, 1.0, 0.25); g.add(polTab);
  X.tag(pol, "Поляризатор (доод николь, З–Б чиглэл)");
  // тавцангийн тулгуур
  const arm = X.box(0.5, 0.16, 1.2, dark, { r: 0.5 }); arm.position.set(0, 1.34, -0.52); g.add(arm);
  // эргэдэг дугуй тавцан (хуваарьтай)
  const stage = new T.Group(); stage.position.set(0, 1.5, 0.25); g.add(stage);
  stage.add(X.cyl(0.98, 0.98, 0.1, dark, { r: 0.5, seg: 48 }));
  const [scv, sc] = canvas(512, 512); sc.fillStyle = "#111827"; sc.fillRect(0, 0, 512, 512); sc.translate(256, 256);
  for (let i = 0; i < 360; i += 2) { const a = i * D2R, l = i % 10 === 0 ? 22 : 11; sc.strokeStyle = "#e5e7eb"; sc.lineWidth = i % 10 === 0 ? 2.4 : 1.2; sc.beginPath(); sc.moveTo(Math.sin(a) * 250, -Math.cos(a) * 250); sc.lineTo(Math.sin(a) * (250 - l), -Math.cos(a) * (250 - l)); sc.stroke(); }
  sc.font = F(15, 700); sc.fillStyle = "#e5e7eb"; sc.textAlign = "center"; sc.textBaseline = "middle";
  for (let i = 0; i < 360; i += 30) { const a = i * D2R; sc.fillText(String(i), Math.sin(a) * 210, -Math.cos(a) * 210); }
  sc.fillStyle = "#0b0f17"; sc.beginPath(); sc.arc(0, 0, 60, 0, TAU); sc.fill();
  const top = new T.Mesh(new T.CircleGeometry(0.97, 48), own(X, "#ffffff", { map: ctex(scv), r: 0.55 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.101; stage.add(top);
  const vern = X.box(0.06, 0.03, 0.14, "#f59e0b"); vern.position.set(0, 1.6, 0.25 + 1.0); g.add(vern);
  X.tag(stage, "Эргэдэг тавцан (0–360°, верньер 0.1°)");
  const slide = new T.Group(); slide.position.y = 0.11; stage.add(slide);
  // механик (цэг тоолох) тавцан
  const mechKnobs = [];
  if (o.mech) {
    const mg = new T.Group(); mg.position.y = 0.1; stage.add(mg);
    const rail = X.box(1.6, 0.06, 0.12, "#9ca3af", chrome); rail.position.set(0, 0, -0.62); mg.add(rail);
    const rail2 = X.box(0.12, 0.06, 1.1, "#9ca3af", chrome); rail2.position.set(0.82, 0, -0.1); mg.add(rail2);
    const cl = X.box(0.08, 0.1, 0.5, "#64748b", chrome); cl.position.set(-0.55, 0.02, -0.12); mg.add(cl);
    [0, 1].forEach((i) => { const k = X.cyl(0.11, 0.11, 0.12, "#111827", { r: 0.4 }); k.position.set(0.88, -0.32 - i * 0.16, 0.55); mg.add(k); const sh = X.cyl(0.025, 0.025, 0.36, "#9ca3af", chrome); sh.position.set(0.88, -0.36, 0.55); mg.add(sh); mechKnobs.push(k); });
    const ctr = X.rbox(0.5, 0.12, 0.3, 0.03, "#334155"); ctr.position.set(0.9, 0.0, 0.62); mg.add(ctr);
    X.tag(mg, "Механик (цэг тоолох) тавцан — алхам бүрд шлифийг тогтмол зайгаар шилжүүлнэ");
  }
  // объективын эргүүлэг
  const tur = new T.Group(); tur.position.set(0, 2.75, 0.25); g.add(tur);
  tur.add(X.cyl(0.44, 0.38, 0.22, "#d7dde4", chrome));
  const OBC = ["#e11d48", "#facc15", "#22c55e", "#38bdf8"], objs = [0, 1, 2, 3].map((i) => {
    const a = i * Math.PI / 2, og = new T.Group(); og.position.set(Math.sin(a) * 0.24, 0.0, Math.cos(a) * 0.24); og.rotation.x = Math.sin(a) * 0.0; tur.add(og);
    const b1 = X.cyl(0.11, 0.1, 0.34 + i * 0.06, "#cfd6de", chrome); b1.rotation.x = Math.PI; og.add(b1);
    const ring = X.cyl(0.112, 0.112, 0.04, OBC[i]); ring.position.y = -0.2 - i * 0.03; og.add(ring);
    const tip = X.cyl(0.06, 0.08, 0.1, "#9ca3af", chrome); tip.rotation.x = Math.PI; tip.position.y = -0.34 - i * 0.06; og.add(tip); return og; });
  // их бие, анализатор, Бертраны линз
  const tube = X.cyl(0.24, 0.24, 0.75, body, { r: 0.4 }); tube.position.set(0, 2.86, 0.18); g.add(tube);
  const anG = new T.Group(); anG.position.set(0, 3.2, 0.18); g.add(anG);
  const anS = X.box(0.9, 0.08, 0.2, "#475569", chrome); anS.position.x = 0.15; anG.add(anS);
  const anK = X.box(0.08, 0.14, 0.22, "#111827"); anK.position.x = 0.62; anG.add(anK);
  X.tag(anG, "Анализатор (дээд николь, Х–Ө) — гулсуулж оруулна");
  const bert = X.cyl(0.07, 0.07, 0.12, "#111827"); bert.rotation.z = Math.PI / 2; bert.position.set(-0.3, 3.38, 0.18); g.add(bert);
  // ойсон гэрлийн босоо гэрэлтүүлэгч
  let vlampM = null;
  if (o.refl) {
    const vi = X.rbox(0.62, 0.34, 0.56, 0.05, "#cbd5e1", { r: 0.4 }); vi.position.set(0, 3.0, 0.18); g.add(vi);
    const arm2 = X.cyl(0.13, 0.13, 0.9, "#cbd5e1", { r: 0.4 }); arm2.rotation.x = Math.PI / 2; arm2.position.set(0, 3.17, -0.2); g.add(arm2);
    const lh = X.rbox(0.56, 0.5, 0.6, 0.08, "#475569", { r: 0.5 }); lh.position.set(0, 2.92, -0.82); g.add(lh);
    vlampM = own(X, "#fff7d6", { e: "#ffe9a8", ei: 1.4 });
    const vl = X.cyl(0.12, 0.12, 0.04, vlampM); vl.rotation.x = Math.PI / 2; vl.position.set(0, 3.17, -1.13); g.add(vl);
    X.tag(vi, "Босоо гэрэлтүүлэгч (призм/хагас тунгалаг толь) — гэрлийг объективоор дамжуулан гадаргуу руу тусгана");
  }
  // бинокуляр толгой
  const head = X.rbox(0.62, 0.42, 0.8, 0.1, body, { r: 0.4 }); head.position.set(0, 3.36, 0.05); g.add(head);
  [-0.17, 0.17].forEach((x) => { const ep = X.cyl(0.1, 0.11, 0.6, dark, { r: 0.4 }); ep.position.set(x, 3.6, -0.32); ep.rotation.x = -0.6; g.add(ep); const cup = X.cyl(0.12, 0.12, 0.08, "#0b0f17"); cup.position.set(x, 4.08, -0.65); cup.rotation.x = -0.6; g.add(cup); });
  X.tag(head, "Бинокуляр толгой, окуляр 10× (загалмай, микрометр)");
  let lamOn = true;
  return { g, stage, slide, objs, mechKnobs, turret: tur, analyser: anG, stageY: 1.61, stageZ: 0.25,
    setObj(i) { tur.rotation.y = -i * Math.PI / 2; },
    setRot(deg) { stage.rotation.y = -deg * D2R; },
    setAnalyser(on) { anS.position.x = on ? 0.15 : 0.62; anK.position.x = on ? 0.62 : 1.08; },
    light(on) { lamOn = on; if (vlampM) vlampM.emissiveIntensity = on ? 1.4 : 0; else lampM.emissiveIntensity = on ? 1.2 : 0; } };
}
// дугуй харах талбайн суурь (окуляр): эргэн тойрон бараан, загалмай, масштабын шугам
function fieldFrame(c, W, H, o = {}) {
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 2;
  c.save(); c.globalCompositeOperation = "destination-in"; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.restore();
  const vg = c.createRadialGradient(cx, cy, R * 0.72, cx, cy, R); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); c.fillStyle = vg; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
  if (o.cross !== false) { c.strokeStyle = o.cc || "rgba(10,10,10,.85)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.stroke();
    if (o.cc2) { c.strokeStyle = o.cc2; c.lineWidth = 0.6; c.stroke(); } }
  if (o.bar) { const [px, lab] = o.bar; c.fillStyle = "rgba(0,0,0,.55)"; rr(c, cx + R * 0.18, cy + R * 0.62, px + 16, 26, 6); c.fill(); c.fillStyle = "#fff"; c.fillRect(cx + R * 0.18 + 8, cy + R * 0.62 + 6, px, 4); txt(c, lab, cx + R * 0.18 + 8 + px / 2, cy + R * 0.62 + 18, { f: F(10.5, 800), c: "#fff", a: "center" }); }
  if (o.tag) { c.fillStyle = "rgba(0,0,0,.55)"; rr(c, cx - R * 0.66, cy - R * 0.78, 92, 22, 6); c.fill(); txt(c, o.tag, cx - R * 0.66 + 46, cy - R * 0.78 + 11, { f: F(11, 800), c: "#fde68a", a: "center" }); }
}

/* ---------- литологийн хээ (стратиграфийн багана, зүсэлт, керн) ---------- */
const LITH = {
  ls: { n: "Шохойн чулуу", c: "#c9d6e3" }, dol: { n: "Доломит", c: "#b9c7d8" }, sh: { n: "Аргиллит/занар", c: "#8f9aa6" }, slt: { n: "Алевролит", c: "#b5ad9a" },
  ss: { n: "Элсэн чулуу", c: "#e3cf96" }, cg: { n: "Конгломерат", c: "#d2b483" }, red: { n: "Улаан өнгөт хурдас", c: "#c8714f" }, coal: { n: "Нүүрс", c: "#22252b" },
  tuff: { n: "Туф (тэмдэгт давхарга)", c: "#d9c9e8" }, reef: { n: "Шүрэн шохойн чулуу", c: "#dfe6c8" }, mrl: { n: "Мергель", c: "#c3c7b0" }, gr: { n: "Боржин", c: "#e4b9b0" },
  bas: { n: "Базальт", c: "#4b5563" }, cly: { n: "Шавар", c: "#9c8a74" },
};
function lithoPat(c, kind, x, y, w, h, s = 1) {
  const L = LITH[kind] || LITH.sh; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = L.c; c.fillRect(x, y, w, h);
  c.strokeStyle = "rgba(15,23,42,.55)"; c.fillStyle = "rgba(15,23,42,.55)"; c.lineWidth = 1.2 * s;
  const st = 14 * s;
  if (kind === "ls" || kind === "dol" || kind === "reef") { for (let j = 0, yy = y; yy < y + h; yy += st, j++) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); for (let xx = x + (j % 2) * st; xx < x + w; xx += st * 2) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + st); c.stroke(); if (kind === "dol") { c.beginPath(); c.moveTo(xx + st * 0.3, yy + st); c.lineTo(xx + st * 0.7, yy); c.stroke(); } } }
    if (kind === "reef") for (let i = 0; i < w * h / (st * st * 6); i++) { c.beginPath(); c.arc(x + h2(i, 1, 9) * w, y + h2(i, 2, 9) * h, 3 * s, 0, TAU); c.stroke(); } }
  else if (kind === "sh" || kind === "cly") { for (let yy = y + st * 0.4; yy < y + h; yy += st * 0.55) for (let xx = x + (h2(yy | 0, 1, 3) * st); xx < x + w; xx += st * 1.3) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + st * 0.75, yy); c.stroke(); } }
  else if (kind === "slt") { for (let yy = y + st * 0.4; yy < y + h; yy += st * 0.6) for (let xx = x + (h2(yy | 0, 2, 3) * st); xx < x + w; xx += st * 1.2) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + st * 0.5, yy); c.stroke(); c.fillRect(xx + st * 0.7, yy - s, 2 * s, 2 * s); } }
  else if (kind === "ss" || kind === "red") { const n = w * h / (st * st) * 4; for (let i = 0; i < n; i++) c.fillRect(x + h2(i, 3, kind.length) * w, y + h2(i, 4, 7) * h, 1.8 * s, 1.8 * s); }
  else if (kind === "cg") { const n = w * h / (st * st) * 0.9; for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(x + h2(i, 5, 1) * w, y + h2(i, 6, 1) * h, (3 + h2(i, 7, 1) * 4) * s, (2 + h2(i, 8, 1) * 3) * s, h2(i, 9, 1) * 3, 0, TAU); c.stroke(); } }
  else if (kind === "coal") { c.strokeStyle = "rgba(255,255,255,.18)"; for (let yy = y + 3; yy < y + h; yy += 5 * s) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); } }
  else if (kind === "tuff") { c.font = F(10 * s, 800); c.textAlign = "center"; c.textBaseline = "middle"; for (let yy = y + st * 0.5, j = 0; yy < y + h; yy += st, j++) for (let xx = x + st * 0.5 + (j % 2) * st * 0.5; xx < x + w; xx += st) c.fillText("v", xx, yy); }
  else if (kind === "mrl") { for (let j = 0, yy = y; yy < y + h; yy += st, j++) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); for (let xx = x + (j % 2) * st; xx < x + w; xx += st * 2) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + st); c.stroke(); } for (let xx = x + st * 0.5; xx < x + w; xx += st * 1.5) { c.beginPath(); c.moveTo(xx, yy + st * 0.5); c.lineTo(xx + st * 0.4, yy + st * 0.5); c.stroke(); } } }
  else if (kind === "gr") { for (let i = 0; i < w * h / (st * st) * 1.2; i++) { const px = x + h2(i, 10, 2) * w, py = y + h2(i, 11, 2) * h; c.beginPath(); c.moveTo(px - 3 * s, py); c.lineTo(px + 3 * s, py); c.moveTo(px, py - 3 * s); c.lineTo(px, py + 3 * s); c.stroke(); } }
  else if (kind === "bas") { c.strokeStyle = "rgba(255,255,255,.35)"; for (let i = 0; i < w * h / (st * st) * 0.8; i++) { const px = x + h2(i, 12, 2) * w, py = y + h2(i, 13, 2) * h; c.beginPath(); c.moveTo(px - 3 * s, py + 3 * s); c.lineTo(px, py - 3 * s); c.lineTo(px + 3 * s, py + 3 * s); c.stroke(); } }
  c.restore();
}

// Мишель-Левийн хүснэгт: x — Γ (нм), y — зузаан d (мкм), Δn-ийн цацраг шугамууд
function drawML(c, x, y, w, h, o = {}) {
  const Gm = o.G || 1800, dm = o.d || 50, M = mlInit();
  for (let i = 0; i < w; i++) { const G = i / w * Gm, f = clamp(G, 0, 2999) / 5, k = Math.floor(f) * 3; c.fillStyle = `rgb(${M[k]},${M[k + 1]},${M[k + 2]})`; c.fillRect(x + i, y, 1.5, h); }
  c.strokeStyle = "rgba(15,23,42,.65)"; c.lineWidth = 1.2; c.font = F(o.fs || 13, 700); c.fillStyle = "#0f172a";
  [0.002, 0.005, 0.009, 0.012, 0.018, 0.025, 0.035, 0.05].forEach((dn) => { const Gt = dn * dm * 1000, xe = x + Math.min(1, Gt / Gm) * w, ye = Gt > Gm ? y + h - (Gm / (dn * 1000)) / dm * h : y; c.beginPath(); c.moveTo(x, y + h); c.lineTo(xe, ye); c.stroke(); txt(c, dn.toFixed(3), xe + (Gt > Gm ? -4 : 2), ye + (Gt > Gm ? 0 : 9), { f: F(o.fs ? o.fs * 0.85 : 11, 800), a: Gt > Gm ? "right" : "left", c: "#0f172a", halo: "rgba(255,255,255,.7)", hw: 3 }); });
  const y30 = y + h - 30 / dm * h; c.strokeStyle = "#0f172a"; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(x, y30); c.lineTo(x + w, y30); c.stroke(); c.setLineDash([]);
  txt(c, "30 мкм", x + 4, y30 - 9, { f: F(o.fs || 13, 800), halo: "rgba(255,255,255,.8)", hw: 3 });
  for (let G = 0; G <= Gm; G += 550) txt(c, G + "", x + G / Gm * w, y + h + 11, { f: F(o.fs ? o.fs * 0.85 : 11, 700), a: "center", c: o.tc || "#334155" });
}

const GL = {};

/* ======================= crystal — талстын симметр, гониометр ======================= */
// 3×3 матриц (мөрөөр), вектор
const M3 = {
  I: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  mul: (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; },
  app: (a, v) => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]],
  det: (a) => a[0] * (a[4] * a[8] - a[5] * a[7]) - a[1] * (a[3] * a[8] - a[5] * a[6]) + a[2] * (a[3] * a[7] - a[4] * a[6]),
  tr: (a) => a[0] + a[4] + a[8],
  key: (a) => a.map((v) => Math.round(v * 1e4) + 0).join(","),
};
const v3 = {
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]), nrm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sc: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
};
function rotM(ax, ang) { const [x, y, z] = v3.nrm(ax), c = Math.cos(ang), s = Math.sin(ang), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; }
const INV = [-1, 0, 0, 0, -1, 0, 0, 0, -1];
function closeGroup(gens) {
  const L = [M3.I], K = new Set([M3.key(M3.I)]); let grow = true;
  while (grow && L.length < 100) { grow = false; for (const a of L.slice()) for (const g of gens) { const m = M3.mul(a, g), k = M3.key(m); if (!K.has(k)) { K.add(k); L.push(m); grow = true; } } }
  return L;
}
// бүлгийн үйлдлүүдээс симметрийн элемент: тэнхлэг (Lₙ), толин хавтгай (P), төв (C)
function symElems(ops) {
  const axes = [], planes = []; let centre = false;
  const canon = (d) => { d = v3.nrm(d); if (d[1] < -1e-6 || (Math.abs(d[1]) < 1e-6 && (d[0] < -1e-6 || (Math.abs(d[0]) < 1e-6 && d[2] < 0)))) d = v3.sc(d, -1); return d; };
  const axisOf = (m) => { const c = clamp((M3.tr(m) - 1) / 2, -1, 1), th = Math.acos(c); if (th < 1e-4) return null;
    if (Math.PI - th > 1e-3) return { d: [m[7] - m[5], m[2] - m[6], m[3] - m[1]], th };
    const dg = [m[0], m[4], m[8]], i = dg.indexOf(Math.max(...dg)); return { d: [0, 1, 2].map((r) => (m[r * 3 + i] + (r === i ? 1 : 0)) / 2), th }; };
  for (const m of ops) {
    if (M3.det(m) > 0) { const a = axisOf(m); if (!a) continue; const d = canon(a.d), n = Math.round(TAU / a.th); const f = axes.find((x) => Math.abs(v3.dot(x.d, d)) > 0.9999); if (f) f.n = Math.max(f.n, n); else axes.push({ d, n }); }
    else { const p = m.map((v) => -v); if (M3.key(p) === M3.key(M3.I)) { centre = true; continue; }
      if (Math.abs(M3.tr(m) - 1) < 1e-6) { const a = axisOf(p); if (a) { const d = canon(a.d); if (!planes.some((q) => Math.abs(v3.dot(q, d)) > 0.9999)) planes.push(d); } } }
  }
  axes.sort((a, b) => b.n - a.n);
  return { axes, planes, centre };
}
function lattice(a, b, c, al = 90, be = 90, ga = 90) {
  const ca = Math.cos(al * D2R), cb = Math.cos(be * D2R), cg = Math.cos(ga * D2R), sg = Math.sin(ga * D2R);
  const A = [a, 0, 0], B = [b * cg, b * sg, 0], cy = c * (ca - cb * cg) / sg, C = [c * cb, cy, Math.sqrt(Math.max(0, c * c - (c * cb) ** 2 - cy * cy))];
  const map = (v) => [v[1], v[2], v[0]], As = map(A), Bs = map(B), Cs = map(C), V = v3.dot(As, v3.cross(Bs, Cs)); // c → дэлгэцийн y (дээш)
  return { A: As, B: Bs, C: Cs, as: v3.sc(v3.cross(Bs, Cs), 1 / V), bs: v3.sc(v3.cross(Cs, As), 1 / V), cs: v3.sc(v3.cross(As, Bs), 1 / V) };
}
const hklN = (L, h, k, l) => v3.nrm(v3.add(v3.add(v3.sc(L.as, h), v3.sc(L.bs, k)), v3.sc(L.cs, l)));
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
function hklOf(L, n, hex) {
  let v = [v3.dot(n, L.A), v3.dot(n, L.B), v3.dot(n, L.C)].map((x) => Math.abs(x) < 1e-4 ? 0 : x);
  const mn = Math.min(...v.filter((x) => x).map(Math.abs)); v = v.map((x) => x / mn);
  for (const m of [1, 2, 3, 4, 5, 6, 8, 10, 12]) { const w = v.map((x) => x * m); if (w.every((x) => Math.abs(x - Math.round(x)) < 0.03)) { v = w.map(Math.round); break; } }
  const g = v.reduce((a, b) => gcd(a, b)); v = v.map((x) => Math.round(x / g) + 0);
  return hex ? [v[0], v[1], -(v[0] + v[1]) + 0, v[2]] : v;
}
const idxS = (v) => "(" + v.map((x) => x < 0 ? Math.abs(x) + "̄" : String(x)).join(v.some((x) => Math.abs(x) >= 10) ? " " : "") + ")";
// G: цэгэн бүлгийн үүсгэгчид (дэлгэцийн координат: y — c тэнхлэг, z — a₁, x — b / a₂-тэй ойр)
const PGRP = {
  m3m: { gens: () => [rotM([0, 1, 0], Math.PI / 2), rotM([1, 1, 1], TAU / 3), INV], hm: "m3̄m", cls: "гексоктаэдр (4/m 3̄ 2/m)", sys: "кубын" },
  m3: { gens: () => [rotM([0, 1, 0], Math.PI), rotM([1, 0, 0], Math.PI), rotM([1, 1, 1], TAU / 3), INV], hm: "m3̄", cls: "дидодекаэдр (2/m 3̄)", sys: "кубын" },
  p32: { gens: () => [rotM([0, 1, 0], TAU / 3), rotM([0, 0, 1], Math.PI)], hm: "32", cls: "тригон трапецоэдр (32)", sys: "тригон" },
  p3m: { gens: () => [rotM([0, 1, 0], TAU / 3), rotM([0, 0, 1], Math.PI), INV], hm: "3̄m", cls: "дитригон скаленоэдр (3̄ 2/m)", sys: "тригон" },
  p6m: { gens: () => [rotM([0, 1, 0], TAU / 6), rotM([0, 0, 1], Math.PI), INV], hm: "6/mmm", cls: "дигексагон дипирамид (6/m 2/m 2/m)", sys: "гексагон" },
  p4m: { gens: () => [rotM([0, 1, 0], Math.PI / 2), rotM([1, 0, 0], Math.PI), INV], hm: "4/mmm", cls: "дитетрагон дипирамид (4/m 2/m 2/m)", sys: "тетрагон" },
  mmm: { gens: () => [rotM([0, 1, 0], Math.PI), rotM([1, 0, 0], Math.PI), INV], hm: "mmm", cls: "ромб дипирамид (2/m 2/m 2/m)", sys: "ромб" },
  p2m: { gens: () => [rotM([1, 0, 0], Math.PI), INV], hm: "2/m", cls: "призм (2/m)", sys: "моноклин" },
};
const CUB = [1, 1, 1, 90, 90, 90];
const XTAL = {
  cube: { n: "Куб {100}", pg: "m3m", lat: CUB, forms: [{ hkl: [1, 0, 0], d: 1, c: "#d9b98c" }], min: "куб: галенит, флюорит, пирит, галит" },
  oct: { n: "Октаэдр {111}", pg: "m3m", lat: CUB, forms: [{ hkl: [1, 1, 1], d: 1, c: "#d2b48a" }], min: "октаэдр: магнетит, шпинель, флюорит (цөмрөлт)" },
  dod: { n: "Ромбододекаэдр {110}", pg: "m3m", lat: CUB, forms: [{ hkl: [1, 1, 0], d: 1, c: "#caa77c" }], min: "ромбододекаэдр: анар (гранат)" },
  pyr: { n: "Пиритоэдр {210}", pg: "m3", lat: CUB, forms: [{ hkl: [2, 1, 0], d: 1, c: "#d8bf7a" }], min: "пиритоэдр: пирит" },
  gal: { n: "Куб + октаэдр (галенит)", pg: "m3m", lat: CUB, forms: [{ hkl: [1, 0, 0], d: 1, c: "#d9b98c" }, { hkl: [1, 1, 1], d: 1.3, c: "#b98f5f" }], min: "галенит (куб + октаэдр)" },
  qtz: { n: "Кварц (призм + ромбоэдр)", pg: "p32", lat: [4.913, 4.913, 5.405, 90, 90, 120], hex: true, forms: [{ hkl: [1, 0, 0], d: 1, c: "#dcc497", sym: "m" }, { hkl: [1, 0, 1], d: 2.0, c: "#c7a173", sym: "r" }, { hkl: [0, 1, 1], d: 2.12, c: "#b38b5e", sym: "z" }], min: "кварц" },
  cal: { n: "Кальцитын ромбоэдр {101̄4}", pg: "p3m", lat: [4.99, 4.99, 17.061, 90, 90, 120], hex: true, forms: [{ hkl: [1, 0, 4], d: 1, c: "#d4b88d" }], min: "кальцит (цөмрөлтийн ромбоэдр)" },
  sca: { n: "Скаленоэдр {213̄1}", pg: "p3m", lat: [4.99, 4.99, 17.061, 90, 90, 120], hex: true, forms: [{ hkl: [2, 1, 1], d: 1, c: "#d0ae80" }], min: "кальцит («нохойн шүд» скаленоэдр)" },
  zrc: { n: "Циркон (тетрагон)", pg: "p4m", lat: [6.607, 6.607, 5.982], forms: [{ hkl: [1, 1, 0], d: 1, c: "#d7b78a", sym: "m" }, { hkl: [1, 0, 1], d: 1.42, c: "#b88f60", sym: "p" }], min: "циркон" },
  tpz: { n: "Топаз (ромб)", pg: "mmm", lat: [4.65, 8.8, 8.39], forms: [{ hkl: [1, 1, 0], d: 1, c: "#dcc092", sym: "M" }, { hkl: [1, 2, 0], d: 1.03, c: "#cfae80", sym: "l" }, { hkl: [1, 1, 1], d: 1.5, c: "#b88f60", sym: "o" }, { hkl: [0, 2, 1], d: 1.42, c: "#a98153", sym: "y" }, { hkl: [0, 0, 1], d: 1.75, c: "#c49a6c", sym: "c" }], min: "топаз" },
  ort: { n: "Ортоклаз (моноклин)", pg: "p2m", lat: [8.56, 12.96, 7.21, 90, 116.1, 90], forms: [{ hkl: [0, 1, 0], d: 0.72, c: "#e0c497", sym: "b" }, { hkl: [0, 0, 1], d: 0.95, c: "#c9a676", sym: "c" }, { hkl: [1, 1, 0], d: 1.0, c: "#d5b384", sym: "m" }, { hkl: [-2, 0, 1], d: 1.02, c: "#b58b5d", sym: "y" }], min: "ортоклаз (калийн хээрийн жонш)" },
  unk: { n: "Үл мэдэгдэх байгалийн талст" },
};
// үл мэдэгдэх байгалийн талстууд (өнгө, гялбаа өөр)
const NAT = [
  { k: "grt", n: "Анар (альмандин)", pg: "m3m", lat: CUB, forms: [{ hkl: [1, 1, 0], d: 1, c: "#7f1d1d" }, { hkl: [2, 1, 1], d: 1.07, c: "#991b1b" }], gl: { r: 0.25, m: 0.1 }, min: "анар" },
  { k: "flu", n: "Флюорит", pg: "m3m", lat: CUB, forms: [{ hkl: [1, 1, 1], d: 1, c: "#8b5cf6" }], gl: { r: 0.15, op: 0.82 }, min: "флюорит (октаэдр)" },
  { k: "pyt", n: "Пирит", pg: "m3", lat: CUB, forms: [{ hkl: [1, 0, 0], d: 1, c: "#c8a94a" }, { hkl: [2, 1, 0], d: 1.03, c: "#bf9f3f" }], gl: { r: 0.25, m: 0.85 }, min: "пирит" },
  { k: "ber", n: "Берилл (изумруд)", pg: "p6m", lat: [9.21, 9.21, 9.19, 90, 90, 120], hex: true, forms: [{ hkl: [1, 0, 0], d: 1, c: "#10b981" }, { hkl: [0, 0, 1], d: 2.0, c: "#059669" }, { hkl: [1, 0, 1], d: 1.95, c: "#047857" }], gl: { r: 0.2, op: 0.85 }, min: "берилл" },
  { k: "qtn", n: "Кварц (уулын болор)", pg: "p32", lat: [4.913, 4.913, 5.405, 90, 90, 120], hex: true, forms: [{ hkl: [1, 0, 0], d: 1, c: "#e2e8f0" }, { hkl: [1, 0, 1], d: 2.3, c: "#f1f5f9" }, { hkl: [0, 1, 1], d: 2.45, c: "#e5e7eb" }], gl: { r: 0.08, op: 0.7 }, min: "кварц" },
  { k: "cln", n: "Кальцит (исланд шпат)", pg: "p3m", lat: [4.99, 4.99, 17.061, 90, 90, 120], hex: true, forms: [{ hkl: [1, 0, 4], d: 1, c: "#fef3c7" }], gl: { r: 0.1, op: 0.75 }, min: "кальцит" },
];
// талстын бүтээгдэхүүн: хагас огторгуйн огтлолцлоор талын олон өнцөгт
function xtalBuild(def, distort = 0, seed = 1) {
  const L = lattice(...def.lat), G = PGRP[def.pg], ops = closeGroup(G.gens()), r = rng(seed);
  const faces = [];
  def.forms.forEach((f, fi) => { const n0 = hklN(L, ...f.hkl); for (const m of ops) { const n = v3.nrm(M3.app(m, n0)); if (faces.some((o) => o.form === fi && v3.dot(o.n, n) > 0.99999)) continue; faces.push({ n, d0: f.d, d: f.d, form: fi }); } });
  faces.forEach((f) => { f.d = f.d0 * (1 + distort * (r() * 2 - 1) * 0.55); f.hkl = hklOf(L, f.n, def.hex); });
  const polys = faces.map((f, i) => {
    const n = f.n, u = v3.nrm(Math.abs(n[1]) < 0.9 ? v3.cross(n, [0, 1, 0]) : v3.cross(n, [1, 0, 0])), w = v3.cross(n, u), c0 = v3.sc(n, f.d), S = 12;
    let P = [[-S, -S], [S, -S], [S, S], [-S, S]].map(([a, b]) => v3.add(c0, v3.add(v3.sc(u, a), v3.sc(w, b))));
    for (let j = 0; j < faces.length && P.length; j++) { if (j === i) continue; const g = faces[j], Q = [];
      for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], dp = v3.dot(g.n, p) - g.d, dq = v3.dot(g.n, q) - g.d; if (dp <= 1e-9) Q.push(p); if ((dp <= 1e-9) !== (dq <= 1e-9)) Q.push(v3.add(p, v3.sc(v3.sub(q, p), dp / (dp - dq)))); }
      P = Q; }
    const R = []; for (const p of P) if (!R.length || v3.len(v3.sub(p, R[R.length - 1])) > 1e-6) R.push(p);
    while (R.length > 1 && v3.len(v3.sub(R[0], R[R.length - 1])) < 1e-6) R.pop();
    let ar = 0; for (let k = 1; k + 1 < R.length; k++) ar += v3.len(v3.cross(v3.sub(R[k], R[0]), v3.sub(R[k + 1], R[0]))) / 2;
    return R.length >= 3 && ar > 1e-5 ? R : null;
  });
  // V, E, F (Эйлер), хөрш талууд
  const V = [], vk = (p) => { for (let i = 0; i < V.length; i++) if (v3.len(v3.sub(V[i], p)) < 1e-5) return i; V.push(p); return V.length - 1; };
  let E2 = 0; const fv = polys.map((P) => P ? P.map(vk) : null); fv.forEach((a) => { if (a) E2 += a.length; });
  const adj = []; for (let i = 0; i < fv.length; i++) for (let j = i + 1; j < fv.length; j++) { if (!fv[i] || !fv[j]) continue; const sh = fv[i].filter((v) => fv[j].includes(v)); if (sh.length >= 2) adj.push([i, j, sh]); }
  let maxR = 0; V.forEach((p) => (maxR = Math.max(maxR, v3.len(p))));
  const el = symElems(ops);
  return { def, L, ops, faces, polys, V, F: polys.filter(Boolean).length, E: E2 / 2, adj, maxR, el, G };
}
const fAng = (a, b) => Math.acos(clamp(v3.dot(a.n, b.n), -1, 1)) * R2D;
// симметрийн томьёо: 3L₄4L₃6L₂9PC
const SUBN = ["₀", "₁", "₂", "₃", "₄", "₅", "₆"];
function symFormula(el) { const cnt = {}; el.axes.forEach((a) => (cnt[a.n] = (cnt[a.n] || 0) + 1)); const s = [6, 4, 3, 2].filter((n) => cnt[n]).map((n) => (cnt[n] > 1 ? cnt[n] : "") + "L" + SUBN[n]).join(" ");
  return s + (el.planes.length ? " " + (el.planes.length > 1 ? el.planes.length : "") + "P" : "") + (el.centre ? " C" : ""); }
// өнгө/хэлбэрийн дагуу геометр (тал тус бүр тусдаа меш — дарж сонгоно)
function faceGeo(P, n) {
  const pos = [], nor = []; for (let k = 1; k + 1 < P.length; k++) for (const p of [P[0], P[k], P[k + 1]]) { pos.push(...p); nor.push(...n); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); return g;
}
function xtalMergedGeo(B) {
  const pos = [], nor = [], col = [];
  B.polys.forEach((P, i) => { if (!P) return; const n = B.faces[i].n; for (let k = 1; k + 1 < P.length; k++) for (const p of [P[0], P[k], P[k + 1]]) { pos.push(...p.map((v) => v / B.maxR)); nor.push(...n); } });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); return g;
}
function stereoNet(c, S, o = {}) {
  const cx = S / 2, cy = S / 2, R = S / 2 - (o.m ?? 14);
  c.fillStyle = o.bg || "#fffdf5"; c.fillRect(0, 0, S, S);
  const pj = (p) => [cx + R * p[0] / (1 + p[2]), cy - R * p[1] / (1 + p[2])];
  c.strokeStyle = "rgba(100,116,139,.35)"; c.lineWidth = 0.8;
  for (let a = -80; a <= 80; a += 10) { const ca = Math.cos(a * D2R), sa = Math.sin(a * D2R); c.beginPath(); for (let t = 0; t <= 180; t += 3) { const T_ = t * D2R, p = [-sa * Math.sin(T_), Math.cos(T_), ca * Math.sin(T_)], q = pj(p); t ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke(); }
  for (let b = 10; b < 180; b += 10) { const cb = Math.cos(b * D2R), sb = Math.sin(b * D2R); c.beginPath(); for (let t = 0; t <= 180; t += 3) { const T_ = t * D2R, p = [sb * Math.cos(T_), cb, sb * Math.sin(T_)], q = pj(p); t ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke(); }
  c.strokeStyle = "rgba(71,85,105,.7)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.stroke();
  c.strokeStyle = "#334155"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
  return { cx, cy, R };
}

GL.crystal = (X) => {
  const TTX = 0.2, TTZ = 0.35, CY = 1.42;
  /* ---- 3D: эргэдэг тавцан ---- */
  const tt = new T.Group(); X.add(tt, TTX, 0, TTZ);
  tt.add(X.cyl(1.3, 1.36, 0.2, "#263241", { m: 0.4, r: 0.45, seg: 48 }));
  const [ttcv, ttc] = canvas(512, 512); ttc.fillStyle = "#e5e7eb"; ttc.fillRect(0, 0, 512, 512); ttc.translate(256, 256);
  for (let i = 0; i < 360; i += 5) { const a = i * D2R, l = i % 30 === 0 ? 26 : i % 10 === 0 ? 16 : 9; ttc.strokeStyle = "#1f2937"; ttc.lineWidth = i % 30 === 0 ? 3 : 1.4; ttc.beginPath(); ttc.moveTo(Math.sin(a) * 252, -Math.cos(a) * 252); ttc.lineTo(Math.sin(a) * (252 - l), -Math.cos(a) * (252 - l)); ttc.stroke(); }
  ttc.font = F(20, 800); ttc.fillStyle = "#1f2937"; ttc.textAlign = "center"; ttc.textBaseline = "middle"; for (let i = 0; i < 360; i += 30) { const a = i * D2R; ttc.fillText(String(i), Math.sin(a) * 206, -Math.cos(a) * 206); }
  const spin = new T.Group(); spin.position.y = 0.2; tt.add(spin);
  const ttTop = new T.Mesh(new T.CylinderGeometry(1.22, 1.22, 0.06, 48), [own(X, "#e5e7eb", { r: 0.5 }), own(X, "#ffffff", { map: ctex(ttcv), r: 0.5 }), own(X, "#e5e7eb")]); ttTop.position.y = 0.03; spin.add(ttTop);
  const pin = X.cyl(0.03, 0.03, CY - 0.26, "#9ca3af", { m: 0.85, r: 0.25 }); pin.position.y = 0.06; spin.add(pin);
  X.tag(tt, "Эргэдэг тавцан (хуваарьтай) — талстыг симметрийн тэнхлэгийг тойруулан эргүүлнэ");
  const cg = new T.Group(); cg.position.y = CY - 0.2; spin.add(cg); // талстын төв (эргэх цэг)
  const body = new T.Group(); cg.add(body);
  const elG = new T.Group(); cg.add(elG); // тэнхлэг, хавтгай
  const selMark = new T.Object3D(); cg.add(selMark);

  /* ---- 3D: загварын тавиур, байгалийн талстууд ---- */
  const trayG = tray(X, 3.6, 2.1); X.add(trayG, -4.7, 0, 0.8); X.tag(trayG, "Талстын модон загварын иж бүрдэл — загвар дээр дарж сонгоно");
  const keys = Object.keys(XTAL), miniM = X.mat("#cfa978", { r: 0.7, flat: true });
  keys.forEach((k, i) => {
    const x = -4.7 - 1.35 + (i % 4) * 0.9, z = 0.8 - 0.62 + Math.floor(i / 4) * 0.62;
    let m;
    if (k === "unk") { m = new T.Mesh(new T.IcosahedronGeometry(0.2, 0), X.mat("#6b7280", { r: 0.35, flat: true })); m.position.set(x, 0.27, z); }
    else { const B = xtalBuild(XTAL[k]), s = 0.23; m = new T.Mesh(xtalMergedGeo(B), miniM); m.scale.setScalar(s); m.position.set(x, 0.06 + s * 1.0, z); }
    X.add(m, m.position.x, m.position.y, m.position.z);
    X.tag(m, XTAL[k].n, () => { if (X.p.model !== k) { X.setParam("model", k); I.onParam("model", k); } });
  });
  // байгалийн талстын бүлэг (чимэглэл): кварцын друз, кальцит, пирит
  const nat = new T.Group(); X.add(nat, 4.6, 0, 1.55);
  const druse = X.rbox(1.3, 0.18, 0.9, 0.08, "#8b8a83", { r: 0.95 }); nat.add(druse);
  const qB = xtalBuild(NAT[4]), qG = xtalMergedGeo(qB), qM = own(X, "#eef2f7", { r: 0.08, op: 0.78 });
  [[-0.35, 0.1, 0.32, 0.1, 0.25], [-0.05, -0.15, 0.42, -0.25, 0.1], [0.3, 0.12, 0.28, 0.3, -0.2], [0.12, 0.2, 0.22, -0.1, 0.35], [-0.25, -0.2, 0.25, 0.4, 0.4]].forEach(([x, z, s, rx, rz]) => { const m = new T.Mesh(qG, qM); m.scale.setScalar(s); m.position.set(x, 0.18 + s * 0.6, z); m.rotation.set(rx, 0, rz); nat.add(m); });
  X.tag(nat, "Байгалийн талст: кварцын друз (уулын болор)");
  const cB = xtalBuild(NAT[5]), cm = new T.Mesh(xtalMergedGeo(cB), own(X, "#fef9c3", { r: 0.1, op: 0.8 })); cm.scale.setScalar(0.3); X.add(cm, 3.55, 0.3, 1.95); cm.rotation.set(0.3, 0.5, 0.1); X.tag(cm, "Исланд шпат (кальцит) — давхар хугарал");
  const pB = xtalBuild(NAT[2]), pyM = X.mat("#c8a94a", { m: 0.85, r: 0.28 }), pg = xtalMergedGeo(pB);
  [[5.55, 0.2, 0.6, 0.18], [5.8, 0.15, 0.95, 0.13], [5.35, 0.13, 1.0, 0.11]].forEach(([x, y, z, s]) => { const m = new T.Mesh(pg, pyM); m.scale.setScalar(s); m.rotation.set(0.2, x, 0.1); X.add(m, x, y, z); X.tag(m, "Пирит — куб + пиритоэдр, зураас нь хар"); });

  /* ---- 3D: хавьтах гониометр ---- */
  const gonio = new T.Group(); const brass = X.mat("#c9a44c", { m: 0.85, r: 0.3, side: 2 });
  const [gcv, gcx] = canvas(512, 256); gcx.fillStyle = "#d9b65a"; gcx.fillRect(0, 0, 512, 256); gcx.translate(256, 250);
  for (let i = 0; i <= 180; i++) { const a = Math.PI - i * D2R, l = i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11; gcx.strokeStyle = "#3b2a0a"; gcx.lineWidth = i % 10 === 0 ? 2.6 : 1.1; gcx.beginPath(); gcx.moveTo(Math.cos(a) * 240, -Math.sin(a) * 240); gcx.lineTo(Math.cos(a) * (240 - l), -Math.sin(a) * (240 - l)); gcx.stroke(); }
  gcx.font = F(17, 800); gcx.fillStyle = "#3b2a0a"; gcx.textAlign = "center"; gcx.textBaseline = "middle"; for (let i = 0; i <= 180; i += 20) { const a = Math.PI - i * D2R; gcx.fillText(String(i), Math.cos(a) * 192, -Math.sin(a) * 192); }
  const gdisc = new T.Mesh(new T.CircleGeometry(0.62, 40, 0, Math.PI), own(X, "#ffffff", { map: ctex(gcv), m: 0.6, r: 0.35, side: true }));
  const uv = gdisc.geometry.attributes.uv, ps = gdisc.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + ps.getX(i) / 0.62 * 0.47, ps.getY(i) / 0.62 * 0.94 + 0.02);
  gonio.add(gdisc);
  const gbar = new T.Mesh(new T.BoxGeometry(1.5, 0.05, 0.016), brass); gbar.position.x = 0.15; gonio.add(gbar);
  const garm = new T.Group(); gonio.add(garm);
  const ab = new T.Mesh(new T.BoxGeometry(1.55, 0.04, 0.016), X.mat("#a88a3c", { m: 0.85, r: 0.3 })); ab.position.set(0.18, 0, 0.018); garm.add(ab);
  const ptr = new T.Mesh(new T.ConeGeometry(0.03, 0.1, 8), X.mat("#7f1d1d")); ptr.rotation.z = Math.PI / 2; ptr.position.set(-0.62, 0, 0.018); garm.add(ptr);
  const gpv = X.cyl(0.035, 0.035, 0.07, "#6b4f1d", { m: 0.8 }); gpv.rotation.x = Math.PI / 2; gpv.position.z = -0.03; gonio.add(gpv);
  const G_REST = { p: new T.Vector3(2.55, 0.03, 1.95), q: new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0.5)) };
  gonio.position.copy(G_REST.p); gonio.quaternion.copy(G_REST.q); X.g.add(gonio); garm.rotation.z = -Math.PI / 2;
  X.tag(gonio, "Хавьтах гониометр (±0.5°) — хоёр иртэй, хуваарьтай хагас дугуй");
  // Вульфын торын хуудас, ном, самбар
  const [scv, scx] = canvas(600, 600); const sheetM = own(X, "#ffffff", { map: ctex(scv), r: 0.85 });
  const sheet = new T.Mesh(new T.PlaneGeometry(1.75, 1.75), sheetM); sheet.rotation.x = -Math.PI / 2; X.add(sheet, -4.45, 0.012, -1.6); sheet.rotation.z = 0.1;
  X.add(X.box(1.95, 0.01, 1.95, "#475569"), -4.45, 0, -1.6).rotation.y = -0.1; X.tag(sheet, "Вульфын тор (2° тор), калька — туйлуудыг энд тэмдэглэнэ");
  const book = X.rbox(1.0, 0.18, 1.35, 0.03, "#1e3a8a", { r: 0.6 }); X.add(book, -2.45, 0, -1.7, -0.2); X.tag(book, "Эрдэс тодорхойлох лавлах (талын өнцгийн хүснэгт)");
  const bd = board(X, 5.0, 2.7, { px: 1200, y: 1.05 }); X.add(bd.g, 3.4, 0, -2.75, -0.1); X.tag(bd.g, "Самбар: Стеногийн хууль — талын хоорондох өнцгийн лавлах хүснэгт");
  const ov = X.overlay({ title: "Стереограмм (Вульфын тор)", w: 250, h: 250 });
  const lblC = X.label("", [TTX, 3.05, TTZ], { cls: "big" });
  X.label("Эргэдэг тавцан", [TTX - 1.0, 0.45, TTZ + 1.2]); X.label("Загварын иж бүрдэл", [-4.7, 0.55, 1.9]); X.label("Хавьтах гониометр", [2.6, 0.35, 2.3]); X.label("Байгалийн талст", [4.7, 0.9, 2.1]);

  /* ---- төлөв ---- */
  let B = null, def = null, faceMs = [], faceMats = [], edges = null, sel = [null, null], pairs = [], cand = [], axSel = 0, found = new Set(), meas = [], poles = [], checked = false, nModel = 0, rngM = rng(1), unk = null;
  let rot = null, gT = null, lastAng = null, spinA = 0, curMs = null, flash = 0;
  const elMats = { 2: X.mat("#16a34a", { r: 0.4 }), 3: X.mat("#2563eb", { r: 0.4 }), 4: X.mat("#dc2626", { r: 0.4 }), 6: X.mat("#9333ea", { r: 0.4 }), 1: X.mat("#f59e0b", { r: 0.4, e: "#f59e0b", ei: 0.35 }) };
  const planeM = own(X, "#7dd3fc", { op: 0.2, side: true, r: 0.2 }); planeM.userData.keep = true;
  const ALAB = { 1: "L₁ (тэнхлэг биш)", 2: "L₂", 3: "L₃", 4: "L₄", 6: "L₆" };
  function curDef() { if (X.p.model !== "unk") return XTAL[X.p.model] || XTAL.cube; if (!unk) unk = NAT[Math.floor(rng(strSeed("unk" + nModel))() * NAT.length)]; return unk; }
  const S = () => 0.95 / B.maxR;
  const toW = (p) => new T.Vector3(p[0] * S(), p[1] * S(), p[2] * S());
  function centroid(i) { const P = B.polys[i]; let c = [0, 0, 0]; P.forEach((p) => (c = v3.add(c, p))); return v3.sc(c, 1 / P.length); }
  function build() {
    emptyG(body); emptyG(elG); faceMs = []; faceMats = [];
    def = curDef(); const dist = (+X.p.dist || 0) / 100;
    B = xtalBuild(def, dist, strSeed(def.n + ":" + X.p.dist + ":" + nModel));
    body.scale.setScalar(S());
    const nat = def.gl || null, showIn = !!X.p.planes || X.p.axes !== "none";
    B.polys.forEach((P, i) => {
      if (!P) { faceMs.push(null); faceMats.push(null); return; }
      const f = B.faces[i], fc = def.forms[f.form].c, m = own(X, fc, nat ? { r: nat.r, m: nat.m || 0, op: nat.op != null ? nat.op : (showIn ? 0.86 : null) } : { r: 0.62, op: showIn ? 0.86 : null });
      m.emissive = X.col("#000000"); const mesh = new T.Mesh(faceGeo(P, f.n), m); body.add(mesh); faceMs.push(mesh); faceMats.push(m);
      X.tag(mesh, `Тал ${idxS(f.hkl)} — дарж сонгоно`, () => pickFace(i));
    });
    const lp = []; B.polys.forEach((P) => { if (!P) return; for (let k = 0; k < P.length; k++) { lp.push(...P[k], ...P[(k + 1) % P.length]); } });
    const lg2 = new T.BufferGeometry(); lg2.setAttribute("position", new T.Float32BufferAttribute(lp, 3));
    edges = new T.LineSegments(lg2, new T.LineBasicMaterial({ color: X.col(nat ? "#0f172a" : "#5b3a1a"), transparent: true, opacity: 0.55 })); body.add(edges);
    // тэнхлэг (бодит + шалгах «хуурамч» чиглэл)
    cand = B.el.axes.map((a) => ({ d: a.d, n: a.n, real: true }));
    [[0.31, 0.83, 0.47], [0.62, 0.35, -0.7]].forEach((d) => cand.push({ d: v3.nrm(d), n: 1, real: false }));
    cand.forEach((a, i) => {
      const g = new T.Group(); elG.add(g); a.g = g; const Lr = 1.42;
      const r_ = rod(X, 0.022, elMats[a.n]); seg(r_, ...v3.sc(a.d, -Lr), ...v3.sc(a.d, Lr)); g.add(r_);
      [-1, 1].forEach((s) => { const cap = a.n === 2 ? X.sphere(0.07, elMats[2], { seg: 12 }) : X.cyl(0.09, 0.09, 0.05, elMats[a.n], { seg: a.n === 1 ? 16 : a.n }); if (a.n === 2) cap.scale.set(1, 0.55, 1.6); else cap.position.y = -0.025;
        const cg2 = new T.Group(); cg2.add(cap); const p = v3.sc(a.d, s * Lr); cg2.position.set(...p); cg2.quaternion.setFromUnitVectors(UP, new T.Vector3(...a.d)); g.add(cg2); });
      X.tag(r_, a.real ? `Тэнхлэг ${i + 1} — дарж сонгоно` : "Шалгах чиглэл", () => { axSel = i; showEls(); X.note(`Тэнхлэг №${axSel + 1} сонгогдлоо — «Тэнхлэгийг тойруулан эргүүлэх»`); });
    });
    B.el.planes.forEach((n) => { const pm = new T.Mesh(new T.CircleGeometry(1.3, 48), planeM); pm.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...n)); pm.userData.plane = true; pm.renderOrder = 5; elG.add(pm); });
    if (B.el.centre) { const c = X.sphere(0.06, "#111827", { seg: 14 }); c.userData.centre = true; elG.add(c); }
    // хос талууд (хөрш, ялгаатай өнцгөөр)
    pairs = []; const seen = new Set();
    for (const [i, j] of B.adj) { const fi = B.faces[i], fj = B.faces[j], ang = fAng(fi, fj), k = Math.min(fi.form, fj.form) + "-" + Math.max(fi.form, fj.form) + ":" + ang.toFixed(1); if (seen.has(k)) continue; seen.add(k); pairs.push([i, j]); }
    pairs.sort((a, b) => fAng(B.faces[a[0]], B.faces[a[1]]) - fAng(B.faces[b[0]], B.faces[b[1]]));
    axSel = 0; found = new Set(); checked = false; sel = [null, null]; setPair(); showEls(); drawNet(); drawBoard();
  }
  function setPair() { if (!pairs.length) return; const p = pairs[((+X.p.pair || 1) - 1) % pairs.length]; sel = [p[0], p[1]]; hilite(); }
  function pickFace(i) { if (sel[0] == null || (sel[0] != null && sel[1] != null)) sel = [i, null]; else if (i !== sel[0]) sel[1] = i; hilite(); X.note(sel[1] == null ? `1-р тал ${idxS(B.faces[i].hkl)} — 2-р талыг сонгоно уу` : `Хос: ${idxS(B.faces[sel[0]].hkl)} ∧ ${idxS(B.faces[sel[1]].hkl)} — «Өнцөг хэмжих»`); }
  function hilite() { faceMats.forEach((m, i) => { if (!m) return; const s = i === sel[0] ? "#f59e0b" : i === sel[1] ? "#0ea5e9" : "#000000"; m.emissive.copy(X.col(s)); m.emissiveIntensity = s === "#000000" ? 0 : 0.45; }); }
  function showEls() {
    const f = X.p.axes; cand.forEach((a, i) => { a.g.visible = i === axSel || (a.real && (f === "all" || f === "L" + a.n)); a.g.children.forEach((m) => m.traverse((o) => { if (o.isMesh) o.material = i === axSel ? elMats[1] : elMats[a.n]; })); });
    elG.children.forEach((o) => { if (o.userData.plane) o.visible = !!X.p.planes; if (o.userData.centre) o.visible = !!X.p.planes; });
  }
  // эргүүлэхэд давхцах өнцгүүд (тасралтгүй биш, 30°-ийн алхмаар шалгана — талст зүйн тэнхлэг зөвхөн 1,2,3,4,6)
  function coincid(d) { const out = []; for (let k = 1; k <= 12; k++) { const R = rotM(d, k * TAU / 12); if (B.faces.every((f) => B.faces.some((g) => g.form === f.form && v3.dot(M3.app(R, f.n), g.n) > 0.9999))) out.push(k * 30); } return out; }
  function idMineral() {
    if (!meas.length) return "—";
    const refs = REFS.map((r) => ({ r, s: meas.filter((m) => r.angs.some((a) => Math.abs(a - m.v) <= 1.0)).length }));
    const best = Math.max(...refs.map((x) => x.s)); if (!best) return "тохирох эрдэс алга";
    const top = refs.filter((x) => x.s === best).map((x) => x.r.min);
    return (top.length > 2 ? top.slice(0, 2).join(" / ") + "…" : top.join(" / ")) + (best < meas.length ? ` (${best}/${meas.length})` : "");
  }
  function drawNet() {
    const c = scx, Sz = 600, N = stereoNet(c, Sz, { m: 26 }), { cx, cy, R } = N;
    const pj = (n) => { const up = n[1] >= 0, m = up ? n : v3.sc(n, -1), r = R * Math.tan(Math.acos(clamp(m[1], -1, 1)) / 2), h = Math.hypot(m[0], m[2]) || 1; return [cx + r * m[0] / h, cy + r * m[2] / h, up]; };
    txt(c, "N", cx, 13, { f: F(20, 800), a: "center", c: "#334155" });
    const showAll = checked;
    // симметрийн элемент
    if (showAll || X.p.planes) B.el.planes.forEach((n) => { const u = v3.nrm(Math.abs(n[1]) < 0.99 ? v3.cross(n, [0, 1, 0]) : [1, 0, 0]), w = v3.cross(n, u); c.strokeStyle = "rgba(14,116,144,.85)"; c.lineWidth = 2.4; c.beginPath(); let on = false;
      for (let t = 0; t <= 360; t += 2) { const p = v3.add(v3.sc(u, Math.cos(t * D2R)), v3.sc(w, Math.sin(t * D2R))); if (p[1] < -1e-9) { on = false; continue; } const q = pj(p); on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; } c.stroke(); });
    const sym = (n, ord, col) => { const q = pj(n), s = 10; c.fillStyle = col; c.strokeStyle = "#0f172a"; c.lineWidth = 1.2; c.beginPath();
      if (ord === 2) c.ellipse(q[0], q[1], s * 0.55, s, Math.atan2(q[1] - cy, q[0] - cx), 0, TAU); else for (let k = 0; k < ord; k++) { const a = -Math.PI / 2 + k * TAU / ord; k ? c.lineTo(q[0] + Math.cos(a) * s, q[1] + Math.sin(a) * s) : c.moveTo(q[0] + Math.cos(a) * s, q[1] + Math.sin(a) * s); }
      c.closePath(); c.fill(); c.stroke(); };
    B.el.axes.forEach((a, i) => { if (!(showAll || found.has(i) || (X.p.axes !== "none" && (X.p.axes === "all" || X.p.axes === "L" + a.n)))) return; const col = { 2: "#22c55e", 3: "#3b82f6", 4: "#ef4444", 6: "#a855f7" }[a.n]; sym(a.d, a.n, col); if (Math.abs(a.d[1]) < 1e-6) sym(v3.sc(a.d, -1), a.n, col); });
    // туйлууд
    const drawPole = (f, col, lab) => { const q = pj(f.n); c.beginPath(); c.arc(q[0], q[1], 6, 0, TAU); if (q[2]) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.lineWidth = 2.2; c.stroke(); } if (lab) txt(c, lab, q[0] + 8, q[1] - 9, { f: F(13, 800), c: "#0f172a", halo: "#fffdf5", hw: 3 }); };
    if (showAll) B.faces.forEach((f, i) => { if (B.polys[i] && !poles.includes(i)) drawPole(f, "rgba(100,116,139,.8)", ""); });
    poles.forEach((i) => drawPole(B.faces[i], "#b91c1c", idxS(B.faces[i].hkl)));
    if (sel[0] != null) { const q = pj(B.faces[sel[0]].n); c.strokeStyle = "#f59e0b"; c.lineWidth = 2.5; c.beginPath(); c.arc(q[0], q[1], 11, 0, TAU); c.stroke(); }
    if (sel[1] != null) { const q = pj(B.faces[sel[1]].n); c.strokeStyle = "#0ea5e9"; c.lineWidth = 2.5; c.beginPath(); c.arc(q[0], q[1], 11, 0, TAU); c.stroke(); }
    txt(c, "● дээд  ○ доод хагас · r = R·tan(ρ/2)", 10, Sz - 12, { f: F(14, 700), c: "#475569" });
    sheetM.map.needsUpdate = true;
    const o = ov.ctx; o.clearRect(0, 0, ov.W, ov.H); o.drawImage(scv, 0, 0, ov.W, ov.H);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Стеногийн хууль: талын хоорондох өнцөг (нормалийн хоорондох) тогтмол", 24, 34, { f: F(30, 800) });
      let y = 86; c.font = F(23, 600);
      REFS.forEach((r) => { txt(c, r.min, 30, y, { f: F(23, 800), c: "#1e3a8a" }); txt(c, r.angs.map((a) => a.toFixed(2) + "°").join("  ·  "), 520, y, { f: FM(22, 700), c: "#0f172a" }); y += 40; });
      c.fillStyle = "#f1f5f9"; c.fillRect(20, y + 4, W - 40, H - y - 14);
      txt(c, `Одоогийн загвар: ${def.k ? "?" : def.n}  ·  F = ${B.F}, V = ${B.V.length}, E = ${B.E}  →  F + V = E + 2: ${B.F + B.V.length === B.E + 2 ? "✓" : "✗"}`, 36, y + 34, { f: F(24, 800), c: "#0f172a" });
      txt(c, meas.length ? "Хэмжсэн: " + meas.slice(-6).map((m) => m.v.toFixed(1) + "°").join(", ") + "  →  " + idMineral() : "Гониометрээр 3–4 хос талын өнцгийг хэмжинэ үү", 36, y + 74, { f: F(22, 700), c: "#334155" });
    });
  }
  // гониометрийн байрлал (талстын локал координатад)
  function gPose(i, j) {
    const s = S(), f1 = B.faces[i], f2 = B.faces[j], n1 = f1.n, n2 = f2.n, cc = v3.dot(n1, n2);
    if (Math.abs(cc) > 0.9999) return null;
    const a = (f1.d - f2.d * cc) / (1 - cc * cc), b = (f2.d - f1.d * cc) / (1 - cc * cc), p0 = v3.add(v3.sc(n1, a), v3.sc(n2, b)), e = v3.nrm(v3.cross(n1, n2));
    const sh = B.adj.find((q) => (q[0] === i && q[1] === j) || (q[0] === j && q[1] === i));
    let piv = p0; if (sh) { const pa = B.V[sh[2][0]], pb = B.V[sh[2][sh[2].length - 1]]; piv = v3.sc(v3.add(pa, pb), 0.5); }
    else { const c1 = centroid(i); piv = v3.add(p0, v3.sc(e, v3.dot(v3.sub(c1, p0), e))); }
    const c1 = centroid(i), c2 = centroid(j);
    let t1 = v3.sub(c1, piv); t1 = v3.nrm(v3.sub(t1, v3.sc(e, v3.dot(t1, e))));
    let t2 = v3.sub(c2, piv); t2 = v3.nrm(v3.sub(t2, v3.sc(e, v3.dot(t2, e))));
    const Z = v3.cross(t1, n1), Yv = n1;
    const th2 = Math.atan2(v3.dot(t2, Yv), v3.dot(t2, t1));
    const m = new T.Matrix4().makeBasis(new T.Vector3(...t1), new T.Vector3(...Yv), new T.Vector3(...Z));
    return { p: new T.Vector3(piv[0] * s, piv[1] * s, piv[2] * s).addScaledVector(new T.Vector3(...n1), 0.012), q: new T.Quaternion().setFromRotationMatrix(m), arm: th2 };
  }
  function startMeasure() {
    if (rot) { X.note("Эргэлт дуусахыг хүлээнэ үү", true); return; }
    if (sel[0] == null || sel[1] == null) { X.note("Хоёр талыг сонгоно уу (тал дээр дарах эсвэл «Талын хос» гулсуур)", true); return; }
    const P = gPose(sel[0], sel[1]); if (!P) { X.note("Параллель талууд — өнцөг 0°/180°, хэмжих шаардлагагүй", true); return; }
    cg.attach(gonio); gT = { t: 0, p0: gonio.position.clone(), q0: gonio.quaternion.clone(), a0: garm.rotation.z, P, rest: false };
    curMs = null; X.step(3);
  }
  function finishMeasure() {
    const i = sel[0], j = sel[1], ref = fAng(B.faces[i], B.faces[j]), r = rngM;
    const v = Math.round((ref + gss(r) * 0.28) * 2) / 2;
    meas.push({ v, ref, i, j }); curMs = { v, ref, dih: 180 - v };
    X.row([`${idxS(B.faces[i].hkl)} ∧ ${idxS(B.faces[j].hkl)}`, v, +ref.toFixed(2), idxS(B.faces[i].hkl), idxS(B.faces[j].hkl)]);
    X.plotSet(0, meas.map((m) => [+m.ref.toFixed(2), m.v]));
    if (meas.length >= 3) X.step(4);
    const id = idMineral(); drawBoard(); drawNet();
    X.note(`Гониометр: ${(180 - v).toFixed(1)}° (хоёр талын хоорондох өнцөг) → нормалийн өнцөг φ = ${v.toFixed(1)}°`);
    if (meas.length >= 3 && id !== "—") X.result(`Хэмжсэн ${meas.length} өнцгөөр: <b>${id}</b>. Хамгийн их зөрүү |φ − φ<sub>лавлах</sub>| = ${Math.max(...meas.map((m) => Math.abs(m.v - m.ref))).toFixed(2)}° (гониометрийн нарийвчлал ±0.5°).`);
  }
  function startRot() {
    if (rot || gT) { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    if (gonio.parent === cg) { X.g.attach(gonio); gT = { t: 0, p0: gonio.position.clone(), q0: gonio.quaternion.clone(), a0: garm.rotation.z, P: { p: G_REST.p, q: G_REST.q, arm: -Math.PI / 2 }, rest: true }; }
    const a = cand[axSel]; rot = { a, th: 0, co: coincid(a.d), k: 0, hold: 0, q0: body.quaternion.clone() };
    X.step(0); X.step(1);
  }
  function endRot() {
    const a = rot.a, n = rot.co.length; rot = null; body.quaternion.identity(); elG.quaternion.identity();
    if (a.real && n >= 2) { found.add(B.el.axes.indexOf(B.el.axes.find((x) => Math.abs(v3.dot(x.d, a.d)) > 0.9999))); X.note(`360° эргэлтэд ${n} удаа давхцав → L${SUBN[n]} тэнхлэг`); }
    else X.note("Зөвхөн 360°-д давхцав — энэ чиглэл симметрийн тэнхлэг биш (L₁)");
    drawNet(); X.sync();
  }
  function check() {
    checked = true; X.step(2); drawNet();
    const tot = B.el.axes.length, fN = found.size;
    X.result(`<b>${def.k ? def.n + " — " : ""}${symFormula(B.el)}</b> → сингони: <b>${B.G.sys}</b>, анги: <b>${B.G.cls}</b> (Герман–Могэн: ${B.G.hm}). ` +
      `Та ${fN}/${tot} тэнхлэгийг эргүүлэлтээр баталсан${fN < tot ? " — үлдсэнийг стереограммд саарал тэмдгээр харуулав" : " ✓"}. Эйлер: F + V = ${B.F} + ${B.V.length} = E + 2 = ${B.E + 2}. ` +
      (meas.length ? `Өнцгөөр таньсан: ${idMineral()}; бодит: <b>${def.min}</b>.` : "Гониометрийн хэмжилт хийгээгүй байна."));
    X.sync();
  }
  // лавлах хүснэгт (загваруудаас бодож гаргана — Стено)
  const REFS = [];
  [["cube", "Куб (галенит, флюорит, галит)"], ["oct", "Октаэдр (магнетит, флюорит)"], ["dod", "Ромбододекаэдр (анар)"], ["pyr", "Пиритоэдр (пирит)"], ["qtz", "Кварц"], ["cal", "Кальцит"], ["zrc", "Циркон"], ["tpz", "Топаз"], ["ort", "Ортоклаз"], ["ber", "Берилл"]].forEach(([k, min]) => {
    const d = XTAL[k] || NAT.find((x) => x.k === k), Bx = xtalBuild(d), A = [];
    Bx.adj.forEach(([i, j]) => { const a = +fAng(Bx.faces[i], Bx.faces[j]).toFixed(2); if (!A.some((x) => Math.abs(x - a) < 0.05)) A.push(a); });
    REFS.push({ min, angs: A.sort((a, b) => a - b).slice(0, 4) });
  });

  const I = {
    title: "Эрдэс судлал: талстын хэлбэр, симметрийн элемент, сингони, Миллерийн индекс, гониометрийн хэмжилт",
    goal: "Талстын загвар дээр <b>симметрийн тэнхлэг, хавтгай, төв</b>-ийг олж сингони, ангийг тогтоох; хавьтах гониометрээр талын хоорондох өнцгийг хэмжиж <b>өнцгийн тогтмол байдлын хууль (Стено)</b>-ийг шалган эрдсийг таних; талуудын <b>Миллерийн индекс</b>-ийг тодорхойлж стереограф проекц дээр туйлуудыг байрлуулах.",
    kit: ["Талстын модон/шилэн загварын иж бүрдэл (куб, октаэдр, ромбододекаэдр, пиритоэдр, гексагон призм, ромбоэдр, скаленоэдр, тетрагон бипирамид, моноклин призм)", "Хавьтах гониометр (±0.5°)", "Вульфын тор", "Байгалийн талст (кварц, кальцит, пирит, флюорит, галенит, анар, хээрийн жонш)"],
    theory: "<p><b>Симметрийн элемент:</b> тэнхлэг L<sub>2</sub>, L<sub>3</sub>, L<sub>4</sub>, L<sub>6</sub> (360°/n эргүүлэхэд талст өөртэйгөө давхцана; талст зүйд n = 1, 2, 3, 4, 6 л байна), толин хавтгай P, төв C. Жишээ: куб <b>3L<sub>4</sub>4L<sub>3</sub>6L<sub>2</sub>9PC</b> (m3̄m); кварц L<sub>3</sub>3L<sub>2</sub> (32); кальцит L<sub>3</sub>3L<sub>2</sub>3PC (3̄m); пирит 3L<sub>2</sub>4L<sub>3</sub>3PC (m3̄).</p>" +
      "<p><b>Долоон сингони</b> (тэнхлэгийн харьцаагаар): кубын a = b = c, α = β = γ = 90°; тетрагон a = b ≠ c; ромб a ≠ b ≠ c, 90°; гексагон ба тригон a₁ = a₂ = a₃ ≠ c, 120°; моноклин β ≠ 90°; триклин α ≠ β ≠ γ ≠ 90°.</p>" +
      "<p><b>Стеногийн хууль</b> (өнцгийн тогтмол байдал): нэг эрдсийн харгалзах талуудын хоорондох өнцөг тогтмол. Нормалийн хоорондох өнцөг: куб 90°; октаэдр 70.53° (хоёр талын хоорондох 109.47°); ромбододекаэдр 60°; кальцитын цөмрөлтийн ромбоэдр 74.92° (105.08°); кварц m∧r 38.22°, m∧m 60°; флюоритын октаэдр цөмрөлт 70.53°; галенитын куб 90°. Хавьтах гониометр хоёр талын <i>хоорондох</i> өнцөг α-г заана: φ = 180° − α.</p>" +
      "<p><b>Миллерийн индекс</b> (hkl) — тэнхлэгүүдийг огтлох хэрчмүүдийн урвуу утгыг бутархайгүй болгосон тоо; гексагонд (hkil), i = −(h + k). Кубын сингонид талын хоорондох өнцөг: <b>cos φ = (h₁h₂ + k₁k₂ + l₁l₂)/(|n₁|·|n₂|)</b>. Бүсийн хууль: hu + kv + lw = 0. Эйлерийн томьёо: <b>F + V = E + 2</b>.</p>" +
      "<p><b>Стереограф проекц:</b> талын нормаль бөмбөрцгийг огтлох цэгийг (туйл) экваторын хавтгайд буулгана — ρ өнцөгт туйл r = R·tan(ρ/2) зайд; дээд хагасынх ●, доод хагасынх ○.</p>",
    safety: "Шилэн загвар, байгалийн талстыг унагахгүй болгоомжтой барих; гониометрийн үзүүр хурц; зарим эрдэс (галенит, киноварь) хортой — гараа угаах.",
    steps: ["Загварын талуудыг тоолж энгийн хэлбэрүүдийг ялгана", "Симметрийн тэнхлэг, хавтгай, төвийг олж томьёог бичнэ", "Сингони, ангийг тогтооно", "Гониометрээр 3–4 хос талын хоорондох өнцгийг хэмжинэ", "Хэмжсэн өнцгөөр эрдсийг лавлах хүснэгтээс танина", "Талуудын индексийг тодорхойлж стереограмм байгуулна"],
    params: [
      { k: "model", n: "Загвар", opts: Object.entries(XTAL).map(([k, v]) => [k, v.n]), v: "cube" },
      { k: "axes", n: "Тэнхлэг харуулах", opts: [["none", "харуулахгүй"], ["L2", "L₂"], ["L3", "L₃"], ["L4", "L₄"], ["L6", "L₆"], ["all", "бүгд"]], v: "none" },
      { k: "planes", n: "Толин хавтгай P ба төв C харуулах", bool: true, v: false },
      { k: "dist", n: "Жигд бус ургалт (гажилт)", u: "%", min: 0, max: 60, step: 5, v: 0 },
      { k: "pair", n: "Талын хос (хөрш талууд)", min: 1, max: 8, step: 1, v: 1 },
      { k: "spin", n: "Тавцан аажим эргэх", bool: true, v: true },
    ],
    actions: [{ k: "axis", n: "Тэнхлэг сонгох (дараагийн)", icon: "play" }, { k: "rot", n: "Тэнхлэгийг тойруулан эргүүлэх", pri: true, icon: "reset" }, { k: "meas", n: "Өнцөг хэмжих (гониометр)", icon: "play" }, { k: "pole", n: "Туйл тэмдэглэх", icon: "play" }, { k: "check", n: "Хариу шалгах", icon: "play" }, { k: "next", n: "Дараагийн загвар", icon: "play" }],
    chart: { x: "Лавлах өнцөг φ, °", y: "Хэмжсэн өнцөг φ, °", type: "scatter", xr: [0, 130], yr: [0, 130], series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "1:1", c: "#94a3b8", type: "line" }] },
    cols: ["Талын хос", "Хэмжсэн өнцөг, °", "Лавлах, °", "(hkl)₁", "(hkl)₂"],
    view: { pos: [0.4, 4.4, 9.2], target: [0.0, 1.25, 0.2] },
    reset() {
      meas = []; poles = []; rot = null; curMs = null; rngM = rng(strSeed("gonio" + nModel)); spinA = 0; body.quaternion.identity();
      if (gonio.parent !== X.g) X.g.attach(gonio); gonio.position.copy(G_REST.p); gonio.quaternion.copy(G_REST.q); garm.rotation.z = -Math.PI / 2; gT = null;
      X.plotClear(); X.plotSet(1, [[0, 0], [130, 130]]); X.result(null); build();
    },
    onParam(k) {
      if (k === "model" || k === "dist") { if (k === "model") { unk = null; nModel++; } I.reset(); X.clearRows(); }
      else if (k === "axes" || k === "planes") { const showIn = !!X.p.planes || X.p.axes !== "none"; faceMats.forEach((m) => { if (!m || def.gl?.op != null) return; m.transparent = showIn; m.opacity = showIn ? 0.86 : 1; m.depthWrite = !showIn; m.needsUpdate = true; }); showEls(); drawNet(); }
      else if (k === "pair") { setPair(); drawNet(); }
    },
    onAction(k) {
      if (k === "axis") { if (rot) return; axSel = (axSel + 1) % cand.length; showEls(); X.note(`Тэнхлэг №${axSel + 1}/${cand.length} сонгогдлоо (шар) — «Тэнхлэгийг тойруулан эргүүлэх»`); }
      else if (k === "rot") startRot();
      else if (k === "meas") startMeasure();
      else if (k === "pole") { const ids = [sel[0], sel[1]].filter((x) => x != null && !poles.includes(x)); if (!ids.length) { X.note("Сонгосон талын туйл аль хэдийн тэмдэглэгдсэн — өөр тал сонгоно уу", true); return; } poles.push(...ids); X.step(5); drawNet(); X.note(`Туйл: ${ids.map((i) => idxS(B.faces[i].hkl)).join(", ")} (ρ = ${ids.map((i) => (Math.acos(clamp(Math.abs(B.faces[i].n[1]), 0, 1)) * R2D).toFixed(1) + "°").join(", ")})`); X.sync(); }
      else if (k === "check") check();
      else if (k === "next") { const ks = Object.keys(XTAL), i = ks.indexOf(X.p.model); const nk = ks[(i + 1) % ks.length]; X.setParam("model", nk); I.onParam("model", nk); }
    },
    tick(dt) {
      if (rot) {
        if (rot.hold > 0) rot.hold -= dt;
        else { const prev = rot.th; rot.th = Math.min(360, rot.th + dt * 60);
          const nx = rot.co[rot.k]; if (nx != null && prev < nx && rot.th >= nx) { rot.th = nx; rot.k++; rot.hold = 0.45; flash = 0.45; } }
        _q.setFromAxisAngle(_d.set(...rot.a.d), rot.th * D2R); body.quaternion.copy(_q); elG.quaternion.copy(_q);
        setL(lblC, `${rot.th.toFixed(0)}° · давхцал ${rot.k}`);
        if (rot.th >= 360 && rot.hold <= 0) endRot();
      } else {
        if (X.p.spin && !gT && gonio.parent !== cg) spinA += dt * 0.35;
        setL(lblC, curMs ? `φ = ${curMs.v.toFixed(1)}° (α = ${curMs.dih.toFixed(1)}°)` : def ? (def.k ? "Үл мэдэгдэх талст" : def.n) : "");
      }
      spin.rotation.y = spinA;
      if (flash > 0) { flash -= dt; lblC.el.style.color = flash > 0 ? "#facc15" : ""; }
      if (gT) {
        gT.t = Math.min(1, gT.t + dt / 1.3); const u = ease(gT.t);
        gonio.position.lerpVectors(gT.p0, gT.P.p, u); gonio.quaternion.copy(gT.q0).slerp(gT.P.q, u);
        garm.rotation.z = lerp(gT.a0, gT.P.arm, ease(clamp(gT.t * 1.4 - 0.4, 0, 1)));
        if (gT.t >= 1) { const rest = gT.rest; gT = null; if (!rest) finishMeasure(); }
      }
    },
    read() {
      if (!B) return [];
      const a = cand[axSel];
      return [["F / V / E", `${B.F} / ${B.V.length} / ${B.E}`], ["Олсон тэнхлэг", `${found.size} / ${B.el.axes.length}`], ["Сонгосон тэнхлэг", rot ? `эргэж байна (${rot.k})` : `№${axSel + 1}`],
        ["Сингони, анги", checked ? `${B.G.sys}, ${B.G.hm}` : "— (шалгахад)"], ["Хэмжсэн өнцөг φ", curMs ? `${curMs.v.toFixed(1)} ± 0.5` : "—", curMs ? "°" : ""],
        ["Сонгосон тал", sel[0] != null ? idxS(B.faces[sel[0]].hkl) + (sel[1] != null ? " ∧ " + idxS(B.faces[sel[1]].hkl) : "") : "—"], ["Таньсан эрдэс", idMineral()]];
    },
    busy: () => !!rot || !!gT,
    snap: () => ({ meas: meas.map((m) => [m.v, m.ref, m.i, m.j]), poles, found: [...found], checked, nModel }),
    load(s) {
      if (!s) return; nModel = +s.nModel || 0; unk = null; build();
      meas = (s.meas || []).map((m) => ({ v: +m[0], ref: +m[1], i: +m[2], j: +m[3] })).filter((m) => B.faces[m.i] && B.faces[m.j]);
      poles = (s.poles || []).map(Number).filter((i) => B.faces[i]); found = new Set((s.found || []).map(Number)); checked = !!s.checked;
      X.plotSet(0, meas.map((m) => [+m.ref.toFixed(2), m.v])); drawNet(); drawBoard();
    },
    dispose() { planeM.dispose(); },
  };
  shadow(tt);
  return I;
};

/* ======================= ore — хүдрийн микроскоп (ойсон гэрэл) ======================= */
// R — ойлтын чадвар (агаарт, 546 нм, %); R2 — хоёр ойлтын 2-р утга; c/c2 — нэг николын өнгө; an — анизотропын хүч (0..1), at — XPL өнгө;
// ir — дотоод рефлексийн өнгө; vhn — Виккерсийн бичил хатуулаг; rho — нягт, г/см³; met — металлын агуулга, жин %
const ORM = {
  gng: { n: "Нүдгүй эрдэс (кварц, силикат, карбонат)", R: 4.5, c: "#3a3d42", an: 0.04, at: "#9ca3af", ir: "#cbd5e1", irp: 0.012, vhn: [700, 1100], rho: 2.7, met: {} },
  py: { n: "Пирит", R: 54, c: "#f1e8b8", an: 0.02, at: "#c7c2a2", vhn: [1000, 1800], rho: 5.01, met: { Fe: 46.5 } },
  cpy: { n: "Халькопирит", R: 46, c: "#e6cd55", an: 0.1, at: "#9a8a3a", vhn: [190, 220], rho: 4.19, met: { Cu: 34.6, Fe: 30.4 } },
  bn: { n: "Борнит", R: 22, c: "#c99172", c2: "#9b72a8", an: 0.02, at: "#5b4a5a", vhn: [85, 105], rho: 5.09, met: { Cu: 63.3, Fe: 11.1 } },
  cc: { n: "Халькозин", R: 32, c: "#a9bacb", an: 0.08, at: "#7c8fa8", vhn: [65, 100], rho: 5.65, met: { Cu: 79.9 } },
  cv: { n: "Ковеллин", R: 7, R2: 22, c: "#3c4fc0", c2: "#b9c4ea", an: 0.95, at: "#ff6a1a", vhn: [70, 80], rho: 4.68, met: { Cu: 66.5 } },
  mol: { n: "Молибденит", R: 20, R2: 40, c: "#9fa3ac", c2: "#e2e4ea", an: 1.0, at: "#f5e9ff", vhn: [16, 30], rho: 4.73, met: { Mo: 59.9 }, soft: true },
  gn: { n: "Галенит", R: 43, c: "#f4f4f2", an: 0, vhn: [70, 85], rho: 7.58, met: { Pb: 86.6 }, pits: true },
  sp: { n: "Сфалерит", R: 17, c: "#8e9095", an: 0, ir: "#e0a43a", irp: 0.5, vhn: [190, 230], rho: 4.05, met: { Zn: 64.0, Fe: 2.5 } },
  mt: { n: "Магнетит", R: 21, c: "#a8998f", an: 0, vhn: [530, 600], rho: 5.18, met: { Fe: 72.4 } },
  hem: { n: "Гематит", R: 26, R2: 30, c: "#c3c8d6", c2: "#d4d8e3", an: 0.55, at: "#8aa0c8", ir: "#b91c1c", irp: 0.06, vhn: [920, 1060], rho: 5.26, met: { Fe: 69.9 } },
  au: { n: "Алт (электрум)", R: 72, c: "#ffd034", an: 0, vhn: [40, 90], rho: 17.5, met: { Au: 85 }, soft: true },
  asp: { n: "Арсенопирит", R: 52, c: "#f4f1ec", an: 0.45, at: "#8db3a8", vhn: [1050, 1130], rho: 6.07, met: { As: 46.0, Fe: 34.3 } },
  po: { n: "Пирротин", R: 40, c: "#e3c7a6", an: 0.8, at: "#c8b27a", vhn: [230, 320], rho: 4.61, met: { Fe: 61.5 } },
  gth: { n: "Гётит (лимонит)", R: 17, c: "#8e8a84", an: 0.2, at: "#6b5a3a", ir: "#b7791f", irp: 0.35, vhn: [500, 700], rho: 4.0, met: { Fe: 62.9 } },
  mal: { n: "Малахит", R: 8, c: "#545d58", an: 0.1, at: "#3f6b4f", ir: "#22c55e", irp: 0.6, vhn: [170, 250], rho: 4.0, met: { Cu: 57.5 } },
};
const ORK = Object.keys(ORM);
const ORE_S = {
  erd: { n: "Зэс-молибдений порфир (Эрдэнэт маягийн)", cs: 105, w: { gng: 70, py: 13, cpy: 11, mol: 4.5, bn: 0.8, cc: 0.9, cv: 0.6 }, vein: { a: 35, sp: 1100, wd: 380 }, rim: { on: ["cpy", "bn"], to: ["cc", "cv"], w: 9 }, lath: "mol" },
  ot: { n: "Зэс-алтны порфир (Оюу Толгой маягийн, борнит-халькозин)", cs: 135, w: { gng: 67, bn: 12, cpy: 7, cc: 4, py: 3, mt: 6, cv: 1 }, au: 0.06, vein: { a: -22, sp: 1300, wd: 480 }, rim: { on: ["bn", "cpy"], to: ["cc"], w: 7 } },
  skn: { n: "Хар тугалга-цайрын скарн", cs: 240, w: { gng: 45, sp: 24, gn: 17, cpy: 2, py: 6, po: 6 }, exs: { in: "sp", m: "cpy", p: 0.16 } },
  fe: { n: "Төмрийн хүдэр (магнетит-гематит)", cs: 170, w: { gng: 30, mt: 52, hem: 16, py: 2 }, martite: true },
  auq: { n: "Алтны кварцын судал (арсенопирит-пирит)", cs: 150, w: { gng: 76, py: 11, asp: 9.5, cpy: 1.2, gn: 0.8, sp: 1.5 }, au: 0.25 },
  ox: { n: "Исэлдсэн бүс (лимонит, малахит, ковеллин)", cs: 120, w: { gng: 55, gth: 26, mal: 7, cc: 5, cv: 4, cpy: 3 }, rim: { on: ["cpy"], to: ["cv", "cc"], w: 14 } },
};
const SECT = 12000; // шлифийн хэмжилтийн талбай, мкм (12 × 12 мм)
function oreField(S, seed) {
  const keys = Object.keys(S.w), sulf = keys.filter((k) => k !== "gng");
  const cum = (wm) => { let t = 0; const a = keys.map((k) => (t += S.w[k] * (k === "gng" ? wm[0] : wm[1]))); return a.map((v) => v / t); };
  const cIn = cum(S.vein ? [0.45, 2.6] : [1, 1]), cOut = cum(S.vein ? [1.12, 0.55] : [1, 1]);
  const ca = S.vein ? Math.cos(S.vein.a * D2R) : 0, sa = S.vein ? Math.sin(S.vein.a * D2R) : 0;
  const R = { k: "gng", gid: 0, ori: 0, edge: 0, ir: 0 };
  // at(x, y) → R (эрдэс, ширхгийн дугаар, чиглэл, хилээс зай)
  R.at = (x, y) => {
    const v = vor(x, y, S.cs, seed); const e = (v.f2 - v.f1) / 2, id = v.id, gid = v.ix * 7919 + v.iy;
    let inV = true; if (S.vein) { const d = x * ca + y * sa + vnoise(x / 700, y / 700, seed) * 300, m = ((d % S.vein.sp) + S.vein.sp) % S.vein.sp; inV = Math.abs(m - S.vein.sp / 2) < S.vein.wd / 2; }
    const C = inV ? cIn : cOut; let i = 0; while (i < C.length - 1 && id > C[i]) i++;
    let k = keys[i]; const ori = h2(v.ix, v.iy, seed + 77) * Math.PI;
    if (k === S.lath) { const dx = x - v.px, dy = y - v.py, c = Math.cos(ori), s = Math.sin(ori); if (Math.abs(-dx * s + dy * c) > S.cs * 0.16) k = "gng"; }
    if (S.rim && S.rim.on.includes(k) && e < S.rim.w * (0.6 + 0.8 * h2(v.ix, v.iy, seed + 5))) k = S.rim.to[(h2(v.ix, v.iy, seed + 9) * S.rim.to.length) | 0];
    if (S.exs && k === S.exs.in) { const c2 = 14, gx = Math.floor(x / c2), gy = Math.floor(y / c2); if (h2(gx, gy, seed + 31) < S.exs.p) { const px = (gx + 0.5) * c2, py = (gy + 0.5) * c2; if ((x - px) ** 2 + (y - py) ** 2 < 9 + 12 * h2(gx, gy, seed + 32)) k = S.exs.m; } }
    if (S.martite && k === "mt") { const l = Math.abs(Math.sin((x * 0.7 + y * 0.7) / 9 + ori * 6)) < 0.18 || Math.abs(Math.sin((x * 0.95 - y * 0.3) / 9 + ori * 3)) < 0.14; if (l || e < 10) k = "hem"; }
    if (S.au) { const c3 = 70, gx = Math.floor(x / c3), gy = Math.floor(y / c3); if (h2(gx, gy, seed + 41) < S.au / 2.8 * (k === "gng" ? 0.5 : 1.6)) { const px = (gx + 0.2 + 0.6 * h2(gx, gy, seed + 42)) * c3, py = (gy + 0.2 + 0.6 * h2(gx, gy, seed + 43)) * c3; if ((x - px) ** 2 + (y - py) ** 2 < 25 + 40 * h2(gx, gy, seed + 44)) k = "au"; } }
    R.k = k; R.gid = gid; R.ori = ori; R.edge = e; return R;
  };
  // далд үнэн: нягт торон дээжлэлт (эзлэхүүний %)
  const cnt = {}; let n = 0; for (let j = 0; j < 150; j++) for (let i = 0; i < 150; i++) { const k = R.at((i + 0.5) / 150 * SECT, (j + 0.5) / 150 * SECT).k; cnt[k] = (cnt[k] || 0) + 1; n++; }
  R.truth = {}; for (const k in cnt) R.truth[k] = cnt[k] / n * 100;
  return R;
}

GL.ore = (X) => {
  const MX = -0.2, MZ = 0.1, MS = 1.12;
  /* ---- 3D: ойсон гэрлийн поляризацын микроскоп ---- */
  const mic = polMicro(X, { refl: true, body: "#e8edf3" }); mic.g.scale.setScalar(MS); X.add(mic.g, MX, 0, MZ);
  X.tag(mic.g, "Хүдрийн (ойсон гэрлийн) поляризацын микроскоп — объектив 5×–50×, тосон иммерс");
  // өнгөлсөн шлиф (эпокси шайба) тавцан дээр
  const [pcv, pcx] = canvas(256, 256), pTex = ctex(pcv);
  const puck = new T.Group(); mic.slide.add(puck);
  puck.add(X.cyl(0.34, 0.34, 0.2, "#1b1d22", { r: 0.35, seg: 36 }));
  const pface = new T.Mesh(new T.CircleGeometry(0.3, 40), own(X, "#ffffff", { map: pTex, r: 0.18, m: 0.55 })); pface.rotation.x = -Math.PI / 2; pface.position.y = 0.201; puck.add(pface);
  X.tag(puck, "Өнгөлсөн шлиф (Ø25 мм эпокси шайба, 1 мкм алмазаар өнгөлсөн)");
  // тавиур: бусад шлиф, ойлтын эталон
  const tr = tray(X, 2.6, 1.6, "#475569"); X.add(tr, -4.6, 0, 1.25); X.tag(tr, "Өнгөлсөн шлифүүдийн хайрцаг (дугаартай)");
  for (let i = 0; i < 6; i++) { const p = X.cyl(0.24, 0.24, 0.16, "#22252b", { r: 0.35 }); X.add(p, -5.5 + (i % 3) * 0.85, 0.06, 0.85 + Math.floor(i / 3) * 0.75); const t = X.cyl(0.2, 0.2, 0.005, ["#c7b35a", "#c48b6a", "#d8d8d4", "#a89f97", "#ece6c4", "#8e8a84"][i], { m: 0.7, r: 0.25 }); X.add(t, -5.5 + (i % 3) * 0.85, 0.221, 0.85 + Math.floor(i / 3) * 0.75); }
  const std = new T.Group(); X.add(std, -3.0, 0, 2.3);
  [["SiC", "#6b7280", -0.32], ["WTiC", "#d1d5db", 0.32]].forEach(([n, c, x]) => { const p = X.cyl(0.2, 0.2, 0.15, "#111827"); p.position.x = x; std.add(p); const f = X.cyl(0.14, 0.14, 0.005, c, { m: 0.8, r: 0.15 }); f.position.set(x, 0.15, 0); std.add(f); const t = X.text(n, { w: 0.42, size: 54, color: "#0f172a", bg: "#f8fafc" }); t.position.set(x, 0.1, 0.205); std.add(t); });
  X.tag(std, "Ойлтын эталон: SiC (R ≈ 20 %), WTiC (R ≈ 47 %) — фотометрийг тохируулна");
  // Виккерсийн бичил хатуулаг хэмжигч
  const ht = new T.Group(); X.add(ht, 3.1, 0, -0.75, -0.35);
  ht.add(X.rbox(1.6, 0.4, 1.6, 0.1, "#cbd5e1", { r: 0.45 }));
  const col = X.rbox(0.45, 2.6, 0.5, 0.08, "#94a3b8", { r: 0.45 }); col.position.set(0, 0.4, -0.55); ht.add(col);
  const hd = X.rbox(0.8, 0.5, 1.0, 0.08, "#cbd5e1", { r: 0.45 }); hd.position.set(0, 2.55, -0.25); ht.add(hd);
  const ind = new T.Group(); ind.position.set(0, 2.55, 0.05); ht.add(ind);
  const ish = X.cyl(0.06, 0.06, 0.45, "#9ca3af", { m: 0.85, r: 0.25 }); ish.position.y = -0.45; ind.add(ish);
  const dia = new T.Mesh(new T.ConeGeometry(0.06, 0.1, 4), X.mat("#e0f2fe", { m: 0.3, r: 0.1 })); dia.rotation.x = Math.PI; dia.position.y = -0.5; ind.add(dia);
  const hstage = X.cyl(0.4, 0.4, 0.12, "#334155", { m: 0.5 }); hstage.position.set(0, 0.4, 0.05); ht.add(hstage);
  const hscr = X.screen(0.62, 0.28, { px: 260, bg: "#04130c", fg: "#7dffb2", init: "HV 0.1" }); hscr.mesh.position.set(0, 2.62, 0.255); ht.add(hscr.mesh);
  X.tag(ht, "Виккерсийн бичил хатуулаг хэмжигч (алмазан пирамид 136°, ачаа 25–100 г)");
  // цэг тоологч
  const pc = X.device({ w: 1.7, h: 0.42, d: 1.0, color: "#1f2937", screen: { w: 1.2, h: 0.2, y: 0.28, bg: "#04130c", fg: "#7dffb2", px: 300 } }); X.add(pc.g, 2.2, 0, 1.85, -0.2);
  for (let i = 0; i < 8; i++) { const k = X.rbox(0.16, 0.06, 0.16, 0.03, ["#facc15", "#e11d48", "#94a3b8", "#2563eb", "#16a34a", "#f97316", "#a855f7", "#64748b"][i]); k.position.set(-0.6 + i * 0.17, 0.42, -0.2); pc.g.add(k); }
  X.tag(pc.g, "Цэг тоологч — эрдэс бүрийн тоолуур, механик тавцанг алхамлуулна");
  // монитор: камерын зураг, модаль график
  const mon = X.monitor({ w: 4.4, h: 2.7 }); X.add(mon.g, 5.5, 0, -1.9, -0.5); X.tag(mon.g, "Камерын дэлгэц: харах талбай, модаль найрлага ±2σ, R % – лавлах");
  const ov = X.overlay({ title: "Окуляр (ойсон гэрэл)", w: 270, h: 270, round: true });
  const lblF = X.label("", [MX + 1.4, 4.5, MZ], { cls: "big" });
  X.label("Ойсон гэрлийн микроскоп", [MX - 1.6, 0.6, MZ + 1.6]); X.label("Бичил хатуулаг", [3.1, 3.4, -0.75]); X.label("Цэг тоологч", [2.2, 0.8, 1.85]);

  /* ---- төлөв ---- */
  let S = null, OF = null, seed = 1, stg = [0, 0], cnt = {}, N = 0, pts = [], probe = [], ids = { ok: 0, n: 0 }, inds = [], trav = { L: 0, n: 0, last: null }, holdR = false, holdC = false, ht0 = -1, lastK = null, rngN = rng(1);
  const W = 160, CK = new Uint8Array(W * W), CO = new Float32Array(W * W), CE = new Float32Array(W * W), CG = new Float32Array(W * W);
  const img = new ImageData(W, W), [fcv, fcx] = canvas(W, W);
  const mag = () => +X.p.obj || 10, fov = () => 20000 / mag(), stepUm = () => +X.p.step || 200;
  function gridPos(i) { const s = stepUm(), nx = Math.max(1, Math.floor((SECT - 400) / s)), r = Math.floor(i / nx), c = i % nx, cc = r % 2 ? nx - 1 - c : c; return [200 + cc * s + s / 2, 200 + r * s + s / 2]; }
  const maxPts = () => { const s = stepUm(), nx = Math.max(1, Math.floor((SECT - 400) / s)); return nx * Math.max(1, Math.floor((SECT - 400) / s)); };
  function cacheField() {
    const F = fov(), px = F / W;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = stg[0] + (i - W / 2 + 0.5) * px, y = stg[1] + (j - W / 2 + 0.5) * px, r = OF.at(x, y), q = j * W + i;
      CK[q] = ORK.indexOf(r.k); CO[q] = r.ori; CE[q] = r.edge; CG[q] = h2(Math.round(x / 3), Math.round(y / 3), 5); }
  }
  const _c1 = [0, 0, 0], _c2 = [0, 0, 0];
  function renderField() {
    const xpl = X.p.pol === "xpl", th = (+X.p.rot || 0) * D2R, ct = Math.cos(th), st = Math.sin(th), d = img.data, F = fov(), px = F / W, soft = F <= 1000;
    const col = ORK.map((k) => hex2rgb(ORM[k].c)), col2 = ORK.map((k) => hex2rgb(ORM[k].c2 || ORM[k].c)), at = ORK.map((k) => hex2rgb(ORM[k].at || "#000000")), ir = ORK.map((k) => ORM[k].ir ? hex2rgb(ORM[k].ir) : null);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const u = i - W / 2 + 0.5, v = j - W / 2 + 0.5, o = (j * W + i) * 4;
      if (u * u + v * v > (W / 2) ** 2) { d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = 255; continue; }
      const su = Math.round(u * ct - v * st + W / 2 - 0.5), sv = Math.round(u * st + v * ct + W / 2 - 0.5);
      if (su < 0 || sv < 0 || su >= W || sv >= W) { d[o] = d[o + 1] = d[o + 2] = 10; d[o + 3] = 255; continue; }
      const q = sv * W + su, ki = CK[q], M = ORM[ORK[ki]], a = CO[q] + th, s2 = Math.sin(a) ** 2, nz = CG[q];
      let r, g, b;
      if (!xpl) { const c1 = col[ki], c2 = col2[ki]; r = lerp(c1[0], c2[0], s2); g = lerp(c1[1], c2[1], s2); b = lerp(c1[2], c2[2], s2); const f = 0.93 + nz * 0.12; r *= f; g *= f; b *= f;
        if (ir[ki] && nz > 1 - M.irp * 0.25) { r = lerp(r, ir[ki][0], 0.35); g = lerp(g, ir[ki][1], 0.35); b = lerp(b, ir[ki][2], 0.35); } }
      else { const I = M.an * Math.sin(2 * a) ** 2, c1 = col[ki]; r = c1[0] * 0.05 + at[ki][0] * I * 0.9; g = c1[1] * 0.05 + at[ki][1] * I * 0.9; b = c1[2] * 0.05 + at[ki][2] * I * 0.9;
        if (ir[ki] && nz > 1 - M.irp) { const f = 0.55 + 0.45 * nz; r = Math.max(r, ir[ki][0] * f); g = Math.max(g, ir[ki][1] * f); b = Math.max(b, ir[ki][2] * f); }
        r += 6 * nz; g += 6 * nz; b += 6 * nz; }
      // рельеф (хатуу ширхгийн хил), зураас, нүх
      const e = CE[q]; if (e < px * 1.1) { const f = 0.55 + 0.45 * e / (px * 1.1); r *= f; g *= f; b *= f; }
      if (M.soft || M === ORM.gn || M === ORM.cc || M === ORM.bn) { const sc = Math.abs(((su * 0.83 + sv * 0.55) * (soft ? 0.7 : 0.3)) % 9 - 4.5); if (sc < 0.35 && nz > 0.4) { r *= 0.72; g *= 0.72; b *= 0.72; } }
      if (M.pits) { const gx = Math.floor(su / 9), gy = Math.floor(sv / 9); if (h2(gx, gy, 71) < 0.13) { const lx = su - gx * 9 - 4.5, ly = sv - gy * 9 - 4.5; if (ly > -2.5 && ly < 2.5 && Math.abs(lx) < (2.5 - ly) * 0.6) { r *= 0.15; g *= 0.15; b *= 0.15; } } }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
    fcx.putImageData(img, 0, 0);
    const c = ov.ctx, Wv = ov.W, Hv = ov.H; c.clearRect(0, 0, Wv, Hv); c.imageSmoothingEnabled = true; c.drawImage(fcv, 0, 0, Wv, Hv);
    // хатуулгийн мөр (ромбо), тэмдэглэгдсэн
    const k = Wv / F; inds.forEach((n) => { const dx = n.x - stg[0], dy = n.y - stg[1], rx = (dx * ct + dy * st) * k + Wv / 2, ry = (-dx * st + dy * ct) * k + Hv / 2, h = n.d / 2 * k; if (h < 0.6) return; c.save(); c.translate(rx, ry); c.rotate(-th); c.strokeStyle = "rgba(15,15,15,.9)"; c.fillStyle = "rgba(20,20,20,.55)"; c.beginPath(); c.moveTo(0, -h); c.lineTo(h, 0); c.lineTo(0, h); c.lineTo(-h, 0); c.closePath(); c.fill(); c.stroke(); c.restore(); });
    const sb = F <= 500 ? 50 : F <= 1000 ? 100 : F <= 2000 ? 200 : 500;
    fieldFrame(c, Wv, Hv, { cc: xpl ? "rgba(230,230,230,.7)" : "rgba(10,10,10,.85)", bar: [sb * k, sb + " мкм"], tag: `${mag()}× · ${xpl ? "XPL" : "PPL"} · ${(+X.p.rot || 0).toFixed(0)}°` });
    monDirty = true;
  }
  function drawPuck() {
    const d = pcx.createImageData(256, 256);
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const o = (j * 256 + i) * 4, r = OF.at(i / 256 * SECT * 1.6 - SECT * 0.3, j / 256 * SECT * 1.6 - SECT * 0.3), c = hex2rgb(ORM[r.k].c); d.data[o] = c[0]; d.data[o + 1] = c[1]; d.data[o + 2] = c[2]; d.data[o + 3] = 255; }
    pcx.putImageData(d, 0, 0); pTex.needsUpdate = true;
  }
  function stats() {
    const keys = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]), out = keys.map((k) => { const p = cnt[k] / Math.max(1, N) * 100; return { k, n: cnt[k], p, s2: 2 * Math.sqrt(p * (100 - p) / Math.max(1, N)) }; });
    const sw = out.reduce((a, o) => a + o.p * ORM[o.k].rho, 0) || 1; out.forEach((o) => { o.w = o.p * ORM[o.k].rho / sw * 100; });
    const met = {}; out.forEach((o) => { for (const [e, f] of Object.entries(ORM[o.k].met)) met[e] = (met[e] || 0) + o.w * f / 100; });
    return { out, met };
  }
  function crossK() { return OF.at(stg[0], stg[1]); }
  function moveTo(i) { stg = gridPos(i); cacheField(); renderField(); }
  function countPoint(silent) {
    if (N >= Math.min(+X.p.N || 300, maxPts())) { if (!silent) X.note(`N = ${N} цэг тоологдлоо — «Бүртгэх»`, true); holdC = false; return false; }
    const r = crossK(); let k = r.k; const R0 = rngN();
    const CONF = { py: "asp", asp: "py", cc: "bn", bn: "cc", sp: "mt", mt: "sp", gth: "sp" }; if (CONF[k] && R0 < 0.02) k = CONF[k];
    cnt[k] = (cnt[k] || 0) + 1; N++;
    // шугаман огтлолцол (ширхгийн хэмжээ): өмнөх цэгээс энэ хүртэл 4 мкм алхамтай
    const p = stg.slice(); if (trav.last) { const [ax, ay] = trav.last, L = Math.hypot(p[0] - ax, p[1] - ay); if (L < stepUm() * 1.5) { let prev = OF.at(ax, ay).k !== "gng"; const n = Math.max(2, Math.round(L / 4)); for (let s = 1; s <= n; s++) { const o = OF.at(lerp(ax, p[0], s / n), lerp(ay, p[1], s / n)).k !== "gng"; if (o) trav.L += L / n; if (o !== prev) trav.n++; prev = o; } } }
    trav.last = p; pts.push(k); lastK = k; if (silent) { stg = gridPos(N); dirtyF = true; } else moveTo(N);
    if (N === 50) X.step(4); if (N >= (+X.p.N || 300)) { X.step(4); if (!silent) X.note(`Зорилтот N = ${N} хүрлээ`); }
    upd(); return true;
  }
  function upd() {
    const st = stats(); X.bars(st.out.filter((o) => o.k !== "gng").slice(0, 8).map((o) => [ORM[o.k].n.split(" ")[0], +o.p.toFixed(2), ORM[o.k].c === "#f4f4f2" ? "#94a3b8" : ORM[o.k].c]));
    setS(pc.scr, [`N ${N}  ${lastK ? ORM[lastK].n.split(" ")[0].slice(0, 8) : ""}`]);
  }
  function drawMon() {
    const c = mon.ctx, Wm = mon.W, Hm = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wm, Hm);
    c.save(); c.beginPath(); c.arc(170, Hm / 2, 150, 0, TAU); c.clip(); c.drawImage(fcv, 20, Hm / 2 - 150, 300, 300); c.restore();
    c.strokeStyle = "rgba(255,255,255,.25)"; c.lineWidth = 2; c.beginPath(); c.arc(170, Hm / 2, 150, 0, TAU); c.stroke();
    txt(c, `${S.n.split(" (")[0]}`, 24, 30, { f: F(22, 800), c: "#e2e8f0" }); txt(c, `${mag()}× · ${X.p.pol === "xpl" ? "XPL" : "PPL"} · ${(+X.p.rot || 0).toFixed(0)}°`, 24, Hm - 26, { f: F(19, 700), c: "#94a3b8" });
    const st = stats().out.filter((o) => o.k !== "gng").slice(0, 7);
    txt(c, `Модаль найрлага (N = ${N}), эзл. % ± 2σ`, 350, 32, { f: F(20, 800), c: "#e2e8f0" });
    const x0 = 350, y0 = 60, bw = 620, bh = 270, mx = Math.max(5, ...st.map((o) => o.p + o.s2)) * 1.1;
    c.strokeStyle = "rgba(148,163,184,.35)"; c.lineWidth = 1; for (let i = 0; i <= 4; i++) { const y = y0 + bh - i / 4 * bh; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + bw, y); c.stroke(); txt(c, (mx * i / 4).toFixed(1), x0 - 6, y, { f: F(14, 600), c: "#94a3b8", a: "right" }); }
    st.forEach((o, i) => { const w = bw / Math.max(st.length, 1), x = x0 + i * w + w * 0.18, h = o.p / mx * bh; c.fillStyle = ORM[o.k].c; c.fillRect(x, y0 + bh - h, w * 0.64, h);
      const e1 = (o.p - o.s2) / mx * bh, e2 = (o.p + o.s2) / mx * bh, cx = x + w * 0.32; c.strokeStyle = "#f8fafc"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, y0 + bh - Math.max(0, e1)); c.lineTo(cx, y0 + bh - e2); c.moveTo(cx - 7, y0 + bh - e2); c.lineTo(cx + 7, y0 + bh - e2); c.moveTo(cx - 7, y0 + bh - Math.max(0, e1)); c.lineTo(cx + 7, y0 + bh - Math.max(0, e1)); c.stroke();
      txt(c, ORM[o.k].n.split(" ")[0].slice(0, 10), cx, y0 + bh + 16, { f: F(14, 700), c: "#cbd5e1", a: "center" }); });
    // R %: хэмжсэн – лавлах
    const g = { x: 350, y: 380, w: 620, h: Hm - 420 };
    txt(c, "Ойлтын чадвар: хэмжсэн R % – лавлах (546 нм)", g.x, g.y - 6, { f: F(18, 800), c: "#e2e8f0" });
    c.fillStyle = "#111827"; c.fillRect(g.x, g.y + 8, g.w, g.h - 8); const sx = (v) => g.x + v / 80 * g.w, sy = (v) => g.y + g.h - v / 80 * (g.h - 8);
    c.strokeStyle = "rgba(148,163,184,.5)"; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(sx(0), sy(0)); c.lineTo(sx(80), sy(80)); c.stroke(); c.setLineDash([]);
    for (const v of [20, 40, 60]) { txt(c, String(v), sx(v), g.y + g.h + 12, { f: F(13, 600), c: "#94a3b8", a: "center" }); }
    probe.forEach((p) => { c.fillStyle = ORM[p.k].c; c.beginPath(); c.arc(sx(p.ref), sy(p.m), 6, 0, TAU); c.fill(); c.strokeStyle = "#0b1020"; c.lineWidth = 1.5; c.stroke(); });
    mon.refresh();
  }
  function Rnow(k, xr) { const M = ORM[k], a = (OF.at(stg[0], stg[1]).ori + (+X.p.rot || 0) * D2R); return M.R2 ? lerp(M.R, M.R2, Math.sin(a) ** 2) : M.R; }
  function props() {
    const r = crossK(), M = ORM[r.k], k = r.k;
    const an = M.an >= 0.8 ? "маш хүчтэй" : M.an >= 0.4 ? "дунд" : M.an >= 0.08 ? "сул" : "изотроп";
    return { k, M, R: Rnow(k), an, ir: M.ir ? (M.irp > 0.3 ? "тод" : "ховор") : "үгүй", col: M.c };
  }
  const colName = (k) => ({ gng: "бараан саарал", py: "цайвар шар-цагаан", cpy: "гуулин шар", bn: "ягаан-хүрэн (хөх ягаан будаг)", cc: "хөхөвтөр саарал", cv: "индиго хөх ↔ хөхөвтөр цагаан", mol: "саарал ↔ цагаан (хүчтэй хоёр ойлт)", gn: "цэвэр цагаан", sp: "саарал", mt: "саарал-хүрэн (ягаавтар)", hem: "цагаан-саарал (хөхөвтөр)", au: "тод алтан шар", asp: "цагаан (тосон шар)", po: "цөцгий-ягаан хүрэн", gth: "саарал", mal: "бараан саарал (ногоон рефлекс)" }[k] || "—");

  const I = {
    title: "Хүдрийн эрдсийн микроскопи: өнгөлсөн шлиф, ойлтын чадвар, анизотроп, бүтэц-хээ, парагенезис",
    goal: "Өнгөлсөн шлифийг ойсон гэрлийн микроскопоор судалж <b>өнгө, ойлтын чадвар, хоёр ойлт, анизотроп, дотоод рефлекс, өнгөлгөөний хатуулаг</b>-аар хүдрийн эрдсүүдийг (халькопирит, пирит, борнит, молибденит, галенит, сфалерит, магнетит, гематит, алт) таних; <b>цэг тоолох</b> аргаар эзлэхүүний хувь, агуулгыг тооцоолж, ургалтын хээ, чөлөөлөгдөх ширхгийн хэмжээ, үүслийн дарааллыг тогтоох.",
    kit: ["Хүдрийн (ойсон гэрлийн) поляризацын микроскоп, объектив 5×–50×, тосон иммерс", "Өнгөлсөн шлиф/аншлиф", "Ойлтын эталон (SiC, WTiC)", "Виккерсийн бичил хатуулаг хэмжигч", "Цэг тоологч", "Окулярын микрометр"],
    theory: "<p><b>Ойлтын чадвар R %</b> (агаарт, 546 нм): пирит 54, халькопирит 44–47, галенит 43, арсенопирит 52, борнит 22 (ягаан-хөх будаг суудаг), халькозин 32, ковеллин 7–22 (индиго, хүчтэй хоёр ойлт), молибденит 20–40 (маш хүчтэй анизотроп, уян хавтгай), сфалерит 17 (хүрэн/шар дотоод рефлекс), магнетит 21 (изотроп, саарал-хүрэн), гематит 26–30 (анизотроп, улаан дотоод рефлекс), алт 70+ (тод шар, зөөлөн, зураастай), пирротин 40 (цөцгий-ягаан, анизотроп). Френель: <b>R = ((n − 1)² + k²)/((n + 1)² + k²)</b>.</p>" +
      "<p><b>Өнгөлгөөний хатуулаг</b> — рельеф; хоолойг дээшлүүлэхэд Калбын шугам зөөлөн эрдэс рүү шилжинэ. Виккерс: <b>HV = 1.8544·F/d²</b> (F кгс, d — ромбын диагональ, мм): галенит 70–85, халькопирит 190–220, сфалерит 190–230, пирит 1000–1800.</p>" +
      "<p><b>Модаль шинжилгээ:</b> эзл. % = n<sub>i</sub>/N·100, <b>2σ = 2·√(p(100 − p)/N)</b>; жин % = v<sub>i</sub>·ρ<sub>i</sub>/Σv<sub>j</sub>·ρ<sub>j</sub>; агуулга Cu % = Σ жин<sub>i</sub>·Cu хувь (халькопирит 34.6, борнит 63.3, халькозин 79.9, ковеллин 66.5); Mo — молибденит 59.9, Pb — галенит 86.6, Zn — сфалерит ≈ 64.</p>" +
      "<p><b>Бүтэц-хээ:</b> задралын (exsolution) хээ — сфалерит дэх халькопиритын «өвчин»; орлолтын хүрээ — халькопиритын захаар ковеллин/халькозин (супергений баяжилт); ургалтын ширхгийн хэмжээ → чөлөөлөх нунтаглалтын P80 (шугаман огтлолцлын арга: d̄ = L<sub>эрдэс</sub>/N<sub>огтлолцол</sub>).</p>",
    safety: "Микроскопын гэрлийн эх үүсвэр халуун; иммерсийн тос, өнгөлгөөний алмазан зуурмагаас гар хамгаалах; сульфидын тоос, хүнцэлт эрдэс — гар угаах.",
    steps: ["Шлифийг тавцанд тэгш байрлуулж фокуслана", "Нэг николоор өнгө, ойлтын чадвар, хоёр ойлтыг ажиглана", "Николыг хөндлөн болгож анизотроп, дотоод рефлексийг шалгана", "Харьцангуй хатуулгийг рельеф, зураасаар үнэлнэ", "Эрдсүүдийг таньж 300–500 цэг тоолно", "Агуулга, ургалтын хээ, чөлөөлөгдөх хэмжээ, парагенезисийг дүгнэнэ"],
    params: [
      { k: "smp", n: "Дээж", opts: Object.entries(ORE_S).map(([k, v]) => [k, v.n]), v: "erd" },
      { k: "obj", n: "Объектив", opts: [["5", "5×"], ["10", "10×"], ["20", "20×"], ["50", "50× (тосон)"]], v: "10" },
      { k: "pol", n: "Николь", opts: [["ppl", "PPL — нэг николь"], ["xpl", "XPL — хөндлөн николь"]], v: "ppl" },
      { k: "rot", n: "Тавцангийн эргэлт", u: "°", min: 0, max: 360, step: 1, v: 0 },
      { k: "step", n: "Цэг тоолох алхам", u: "мкм", min: 50, max: 500, step: 10, v: 200 },
      { k: "N", n: "Цэгийн тоо N", min: 100, max: 1000, step: 50, v: 300 },
      { k: "guess", n: "Загалмайн доорх эрдэс (таны таамаг)", opts: ORK.map((k) => [k, ORM[k].n]), v: "cpy" },
    ],
    actions: [{ k: "spin", n: "Тавцан эргүүлэх (дарж байх)", hold: true, icon: "reset" }, { k: "an", n: "Анализатор оруулах/гаргах", icon: "play" }, { k: "id", n: "Ширхгийг таних (шалгах)", icon: "play" }, { k: "count", n: "Цэг тоолох (дарвал үргэлжилнэ)", hold: true, pri: true, icon: "play" }, { k: "hv", n: "Хатуулгийн мөр (Виккерс)", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "play" }],
    chart: { x: "Эрдэс", y: "Эзлэхүүн, %", type: "line", series: [{ n: "Эзл. %" }] },
    cols: ["Эрдэс", "Цэг", "Эзл. %", "±2σ", "Жин %", "Металл, %"],
    view: { pos: [2.6, 5.4, 11.2], target: [1.0, 1.9, 0] },
    reset() {
      S = ORE_S[X.p.smp] || ORE_S.erd; seed = strSeed(X.p.smp + "ore"); OF = oreField(S, seed); rngN = rng(seed + 1);
      cnt = {}; N = 0; pts = []; probe = []; ids = { ok: 0, n: 0 }; inds = []; trav = { L: 0, n: 0, last: null }; lastK = null; holdR = holdC = false; ht0 = -1;
      stg = gridPos(0); mic.setObj(["5", "10", "20", "50"].indexOf(String(X.p.obj))); mic.setAnalyser(X.p.pol === "xpl"); mic.setRot(+X.p.rot || 0);
      X.plotClear(); X.bars([]); X.result(null); cacheField(); drawPuck(); renderField(); upd();
    },
    onParam(k, v) {
      if (k === "smp") { I.reset(); X.clearRows(); }
      else if (k === "obj") { mic.setObj(["5", "10", "20", "50"].indexOf(String(v))); cacheField(); renderField(); X.step(0); }
      else if (k === "pol") { mic.setAnalyser(v === "xpl"); renderField(); X.step(v === "xpl" ? 2 : 1); }
      else if (k === "rot") { mic.setRot(+v); renderField(); }
      else if (k === "step") { if (N) X.note("Алхмыг өөрчилсөн — дараагийн цэгээс шинэ алхмаар", false); }
    },
    onAction(k, down) {
      if (k === "spin") { holdR = !!down; if (down) X.step(X.p.pol === "xpl" ? 2 : 1); }
      else if (k === "count") { holdC = !!down; if (down) { countPoint(); ht0 = 0; } }
      else if (k === "an") { const v = X.p.pol === "xpl" ? "ppl" : "xpl"; X.setParam("pol", v); I.onParam("pol", v); }
      else if (k === "id") {
        const P = props(), ok = P.k === X.p.guess, Rm = P.R + gss(rngN) * 0.6;
        ids.n++; if (ok) ids.ok++; probe.push({ k: P.k, ref: P.R, m: +Rm.toFixed(1) }); if (probe.length > 40) probe.shift();
        monDirty = true; X.note(ok ? `✓ Зөв: ${ORM[P.k].n} (R = ${Rm.toFixed(1)} %)` : `✗ ${ORM[X.p.guess].n} биш — R = ${Rm.toFixed(1)} %, ${colName(P.k)}, анизотроп: ${P.an}`, !ok); X.step(1); X.sync();
      }
      else if (k === "hv") {
        const P = props(), M = P.M, H = lerp(M.vhn[0], M.vhn[1], rngN()), Fk = H < 150 ? 0.025 : 0.1, dmm = Math.sqrt(1.8544 * Fk / H), dum = dmm * 1000 + gss(rngN) * 0.35, Hm = 1.8544 * Fk / (dum / 1000) ** 2;
        inds.push({ x: stg[0], y: stg[1], d: dum }); ind.position.y = 2.55; indA = 0.0001;
        setS(hscr, [`HV${Fk === 0.1 ? "0.1" : "0.025"} ${Hm.toFixed(0)}`, `d=${dum.toFixed(1)} мкм`]);
        X.note(`Виккерс: F = ${(Fk * 1000).toFixed(0)} г, d = ${dum.toFixed(1)} мкм → HV = 1.8544·F/d² = ${Hm.toFixed(0)} (${Hm < 120 ? "зөөлөн" : Hm < 400 ? "дунд" : "хатуу"})`);
        lastHV = { H: Hm, d: dum }; X.step(3); renderField(); X.sync();
      }
      else if (k === "rec") {
        if (N < 20) { X.note("Эхлээд ≥ 100 цэг тоолно уу", true); return; }
        const st = stats(); X.clearRows();
        st.out.forEach((o) => X.row([ORM[o.k].n, o.n, +o.p.toFixed(2), +o.s2.toFixed(2), +o.w.toFixed(2), Object.entries(ORM[o.k].met).map(([e, f]) => `${e} ${(o.w * f / 100).toFixed(2)}`).join(", ") || "—"]));
        const d = trav.n ? trav.L / (trav.n / 2) : null, lib = d ? 1 / (1 + (75 / d) ** 1.5) * 100 : null, m = st.met;
        const g = (e, dd = 2) => m[e] ? `${e} ${m[e].toFixed(dd)} %` : null, au = m.Au ? `Au ${(m.Au * 1e4).toFixed(1)} г/т` : null;
        const tru = OF.truth, cpyT = tru.cpy || 0, cpyM = st.out.find((o) => o.k === "cpy");
        X.result(`N = ${N}: агуулга — <b>${[g("Cu"), g("Mo", 3), g("Pb"), g("Zn"), g("Fe", 1), g("As"), au].filter(Boolean).join(", ") || "—"}</b> (жин %-аар). Хүдрийн эрдсийн дундаж ширхэг d̄ ≈ <b>${d ? d.toFixed(0) : "—"} мкм</b> (шугаман огтлолцол) → чөлөөлөлт P80 ≈ ${d ? Math.round(d * 0.8) : "—"} мкм-ийн нунтаглалтаар; 75 мкм-д ≈ ${lib ? lib.toFixed(0) : "—"} % (ойролцоо).` +
          (cpyM ? ` Халькопирит: ${cpyM.p.toFixed(2)} ± ${cpyM.s2.toFixed(2)} % (дээжийн бодит ${cpyT.toFixed(2)} %).` : "") + (S.rim ? " Халькопирит/борнитын захаар халькозин-ковеллины хүрээ — <b>супергений орлолт</b> (хожуу үе)." : "") + (S.exs ? " Сфалерит дэх халькопиритын дусал — <b>задралын/«өвчин»</b> хээ (нэг үеийн)." : "") + (S.martite ? " Магнетитын октаэдр хавтгайгаар гематит — <b>мартитжилт</b> (исэлдэлт)." : ""));
        X.step(5); X.sync();
      }
    },
    tick(dt) {
      if (holdR) { const v = ((+X.p.rot || 0) + dt * 40) % 360; X.setParam("rot", Math.round(v * 10) / 10); mic.setRot(v); if (gR(dt)) renderField(); }
      if (holdC) { ht0 += dt; if (ht0 > 0.35 && gC(dt)) countPoint(true); }
      if (dirtyF && gF()) { dirtyF = false; cacheField(); renderField(); }
      if (monDirty && gM()) { monDirty = false; drawMon(); }
      if (indA > 0) { indA += dt; const u = indA < 0.5 ? ease(indA / 0.5) : indA < 1 ? 1 : 1 - ease((indA - 1) / 0.5); ind.position.y = 2.55 - u * 0.95; if (indA > 1.5) { indA = 0; ind.position.y = 2.55; } }
      setL(lblF, `${mag()}× · ${X.p.pol === "xpl" ? "XPL" : "PPL"} · N = ${N}`);
    },
    read() {
      const P = props(), st = stats(), m = st.met, d = trav.n ? trav.L / (trav.n / 2) : null;
      const top = st.out.filter((o) => o.k !== "gng").slice(0, 2).map((o) => `${ORM[o.k].n.split(" ")[0]} ${o.p.toFixed(1)}±${o.s2.toFixed(1)}`).join("; ");
      return [["Загалмай: өнгө", colName(P.k)], ["R (фотометр)", P.R.toFixed(1), "%"], ["Анизотроп / дотоод рефл.", `${P.an} / ${P.ir}`], ["HV (сүүлийн)", lastHV ? lastHV.H.toFixed(0) : "—"],
        ["Цэг N", `${N} / ${Math.min(+X.p.N || 300, maxPts())}`], ["Модаль, %", top || "—"], ["Агуулга", ["Cu", "Mo", "Pb", "Zn", "Fe"].filter((e) => m[e]).map((e) => `${e} ${m[e].toFixed(e === "Mo" ? 3 : 2)}`).join(" · ") || "—", "%"],
        ["Ширхэг d̄", d ? d.toFixed(0) : "—", d ? "мкм" : ""], ["Таних оноо", `${ids.ok}/${ids.n}`]];
    },
    busy: () => holdC || holdR,
    snap: () => ({ cnt, N, ids, probe: probe.slice(-20), inds: inds.slice(-10), trav: { L: trav.L, n: trav.n } }),
    load(s) {
      if (!s) return; cnt = s.cnt || {}; N = +s.N || 0; ids = s.ids || { ok: 0, n: 0 }; probe = Array.isArray(s.probe) ? s.probe : []; inds = Array.isArray(s.inds) ? s.inds : [];
      trav = { L: +s.trav?.L || 0, n: +s.trav?.n || 0, last: null }; stg = gridPos(N); cacheField(); renderField(); upd();
    },
  };
  let indA = 0, lastHV = null, dirtyF = false, monDirty = true; const gR = gate(12), gC = gate(14), gF = gateT(3), gM = gateT(2);
  shadow(mic.g); shadow(ht);
  return I;
};

/* ======================= qapf — модаль шинжилгээ, QAPF ангилал ======================= */
// Мишель-Левийн муруй: албит ихэрт ⟂(010) хамгийн их тэгш хэмт унтралт (°) ↔ An % (бага температурын плагиоклаз, ойролцоо)
const AN_TAB = [[0, 19], [5, 16], [10, 12], [15, 7], [20, 2], [25, 7], [30, 13], [35, 16.5], [40, 20], [45, 23.5], [50, 27], [55, 31], [60, 35], [65, 38], [70, 41], [80, 47], [90, 53], [100, 58]];
const eMax = (an) => { for (let i = 1; i < AN_TAB.length; i++) if (an <= AN_TAB[i][0]) { const [a0, e0] = AN_TAB[i - 1], [a1, e1] = AN_TAB[i]; return lerp(e0, e1, (an - a0) / (a1 - a0)); } return 58; };
const anOf = (e) => { if (e <= 2) return 20; for (let i = 5; i < AN_TAB.length; i++) if (e <= AN_TAB[i][1]) { const [a0, e0] = AN_TAB[i - 1], [a1, e1] = AN_TAB[i]; return lerp(a0, a1, (e - e0) / (e1 - e0)); } return 100; };
const QM = {
  Q: { n: "Кварц", s: "Q", c: "#f6f7f4", dn: 0.009, rel: 0.1, key: "#facc15" },
  Kfs: { n: "Шүлтийн хээрийн жонш", s: "A", c: "#ebe3d6", dn: 0.007, rel: 0.1, key: "#e11d48" },
  Pl: { n: "Плагиоклаз", s: "P", c: "#f2f3ef", dn: 0.009, rel: 0.15, key: "#f8fafc" },
  Bt: { n: "Биотит", s: "Bt", c: "#b8894e", c1: "#e2c99a", c2: "#4a2c12", dn: 0.05, rel: 0.4, key: "#92400e" },
  Hbl: { n: "Роговая обманка", s: "Hbl", c: "#5f8a4a", c1: "#cdd59a", c2: "#2f5a2c", dn: 0.022, rel: 0.55, key: "#16a34a" },
  Px: { n: "Пироксен", s: "Px", c: "#d6e0c4", dn: 0.025, rel: 0.7, key: "#65a30d" },
  Opq: { n: "Хүдрийн (тунгалаг бус)", s: "Opq", c: "#0d0d0f", dn: 0, rel: 0.2, key: "#111827" },
  Acc: { n: "Дагалдах (циркон, апатит, титанит)", s: "Acc", c: "#efe8d2", dn: 0.06, rel: 0.9, key: "#a855f7" },
};
const QK = Object.keys(QM);
const QROCK = {
  gr: { n: "Боржин", m: { Q: 30, Kfs: 34, Pl: 26, Bt: 7, Hbl: 1, Px: 0, Opq: 1, Acc: 1 }, An: 22, kfs: "mic" },
  gd: { n: "Гранодиорит", m: { Q: 24, Kfs: 12, Pl: 44, Bt: 10, Hbl: 8, Px: 0, Opq: 1.2, Acc: 0.8 }, An: 33, kfs: "ort" },
  ton: { n: "Тоналит", m: { Q: 24, Kfs: 2, Pl: 52, Bt: 11, Hbl: 9, Px: 0, Opq: 1.2, Acc: 0.8 }, An: 38, kfs: "ort" },
  qmz: { n: "Кварцат монцонит", m: { Q: 11, Kfs: 36, Pl: 36, Bt: 6, Hbl: 8, Px: 1, Opq: 1.3, Acc: 0.7 }, An: 30, kfs: "ort" },
  sy: { n: "Сиенит", m: { Q: 2, Kfs: 70, Pl: 12, Bt: 4, Hbl: 9, Px: 1, Opq: 1.2, Acc: 0.8 }, An: 15, kfs: "ort" },
  dio: { n: "Диорит", m: { Q: 3, Kfs: 3, Pl: 60, Bt: 6, Hbl: 23, Px: 3, Opq: 1.5, Acc: 0.5 }, An: 42, kfs: "ort" },
  gab: { n: "Габбро", m: { Q: 0, Kfs: 0.5, Pl: 56, Bt: 1, Hbl: 3, Px: 35, Opq: 4, Acc: 0.5 }, An: 65, kfs: "ort" },
  unk: { n: "Үл мэдэгдэх (Хангайн батолитын дээж)", m: { Q: 26, Kfs: 21.5, Pl: 40, Bt: 8, Hbl: 3, Px: 0, Opq: 1, Acc: 0.5 }, An: 28, kfs: "mic" },
};
const QGS = { f: { n: "нарийн (≈ 0.4 мм)", cs: 420 }, m: { n: "дунд (≈ 1.5 мм)", cs: 1500 }, c: { n: "бүдүүн (≈ 4 мм)", cs: 3800 } };
// IUGS (Штрекайзен, 1976; Le Maitre 2002) — F = 0 хэсэг
function iugs(Q, Pr, An) {
  const gb = An != null && An > 50;
  if (Q > 90) return "кварцолит (силексит)";
  if (Q > 60) return "кварцаар баялаг гранитоид";
  if (Q >= 20) return Pr < 10 ? "шүлтийн хээрийн жоншит боржин" : Pr < 35 ? "сиеногранит (боржин)" : Pr < 65 ? "монцогранит (боржин)" : Pr < 90 ? "гранодиорит" : "тоналит";
  if (Q >= 5) return Pr < 10 ? "шүлтийн хээрийн жоншит кварцат сиенит" : Pr < 35 ? "кварцат сиенит" : Pr < 65 ? "кварцат монцонит" : Pr < 90 ? (gb ? "кварцат монцогаббро" : "кварцат монцодиорит") : (gb ? "кварцат габбро" : "кварцат диорит");
  return Pr < 10 ? "шүлтийн хээрийн жоншит сиенит" : Pr < 35 ? "сиенит" : Pr < 65 ? "монцонит" : Pr < 90 ? (gb ? "монцогаббро" : "монцодиорит") : (gb ? "габбро" : "диорит");
}
// QAP гурвалжин (Q дээр, A зүүн, P баруун) + F доор (бүдэг)
function drawQAPF(c, x, y, s, pt, poly, o = {}) {
  const h = s * Math.sqrt(3) / 2, X0 = x, Y0 = y + h, P = (q, p) => [X0 + (p + q / 2) / 100 * s, Y0 - q / 100 * h]; // q, p — %; a = 100 − q − p
  c.save(); c.lineJoin = "round";
  c.fillStyle = "rgba(148,163,184,.12)"; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X0 + s, Y0); c.lineTo(X0 + s / 2, Y0 + h); c.closePath(); c.fill();
  c.strokeStyle = "rgba(100,116,139,.5)"; c.lineWidth = 1; c.stroke();
  c.fillStyle = o.bg || "#ffffff"; c.beginPath(); c.moveTo(...P(0, 0)); c.lineTo(...P(0, 100)); c.lineTo(...P(100, 0)); c.closePath(); c.fill();
  c.strokeStyle = "#334155"; c.lineWidth = 2; c.stroke();
  const Ql = (q) => { const a = P(q, 0), b = P(q, 100 - q); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
  const Rl = (r, q0, q1) => { const pa = (100 - q0) * r / 100, pb = (100 - q1) * r / 100, a = P(q0, pa), b = P(q1, pb); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
  c.strokeStyle = "#64748b"; c.lineWidth = 1.2; [90, 60, 20, 5].forEach(Ql);
  Rl(10, 0, 60); Rl(35, 0, 60); Rl(65, 0, 60); Rl(90, 0, 60);
  const fs = o.fs || 12, L = (t, q, r, col) => { const p = (100 - q) * r / 100, a = P(q, p); txt(c, t, a[0], a[1], { f: F(fs, 800), a: "center", c: col || "#334155", halo: o.bg || "#fff", hw: 3 }); };
  if (o.labels !== false) { L("2", 40, 5, "#475569"); L("3a", 40, 22, "#475569"); L("3b", 40, 50, "#475569"); L("4", 34, 77, "#475569"); L("5", 30, 95, "#475569"); L("6*", 12, 22); L("7*", 12, 50); L("8*", 12, 77); L("9*", 12, 95); L("7", 2.3, 50); L("8", 2.3, 77); L("9", 2.3, 95); L("1b", 74, 50); L("1a", 95, 50, "#94a3b8"); }
  txt(c, "Q", P(100, 0)[0], P(100, 0)[1] - fs, { f: F(fs * 1.4, 800), a: "center" }); txt(c, "A", P(0, 0)[0] - fs * 0.9, P(0, 0)[1], { f: F(fs * 1.4, 800), a: "center" }); txt(c, "P", P(0, 100)[0] + fs * 0.9, P(0, 100)[1], { f: F(fs * 1.4, 800), a: "center" }); txt(c, "F", X0 + s / 2, Y0 + h + fs * 0.9, { f: F(fs * 1.2, 800), a: "center", c: "#94a3b8" });
  if (poly && poly.length > 2) { c.fillStyle = "rgba(225,29,72,.18)"; c.strokeStyle = "rgba(225,29,72,.7)"; c.lineWidth = 1.4; c.beginPath(); poly.forEach(([q, p], i) => (i ? c.lineTo(...P(q, p)) : c.moveTo(...P(q, p)))); c.closePath(); c.fill(); c.stroke(); }
  if (pt) { const a = P(pt[0], pt[1]); c.fillStyle = "#e11d48"; c.beginPath(); c.arc(a[0], a[1], fs * 0.45, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); }
  c.restore(); return P;
}
function qField(Rk, seed, cs, alt) {
  const keys = QK.filter((k) => Rk.m[k] > 0), tot = keys.reduce((a, k) => a + Rk.m[k] * (k === "Acc" ? 4 : k === "Opq" ? 1.6 : 1), 0);
  let acc = 0; const cum = keys.map((k) => (acc += Rk.m[k] * (k === "Acc" ? 4 : k === "Opq" ? 1.6 : 1) / tot));
  const R = { k: "Q", th: 0, G: 0, fl: 0, gid: 0, ori: 0 }, eM = eMax(Rk.An);
  R.at = (x, y) => {
    const v = vor(x, y, cs, seed, 0.85); let i = 0; while (i < cum.length - 1 && v.id > cum[i]) i++; let k = keys[i];
    const ori = h2(v.ix, v.iy, seed + 7) * Math.PI, f = h2(v.ix, v.iy, seed + 8), dx = x - v.px, dy = y - v.py, ca = Math.cos(ori), sa = Math.sin(ori), u = dx * ca + dy * sa, w = -dx * sa + dy * ca;
    if (k === "Acc" && v.f1 > cs * 0.2) k = "Pl"; if (k === "Opq" && v.f1 > cs * 0.32) k = keys.includes("Bt") ? "Bt" : "Px";
    let th = ori, G = QM[k].dn * 30000 * (0.12 + 0.88 * f), fl = 0;
    if (k === "Q") th = ori + dx * 0.00022 + dy * 0.00012;
    else if (k === "Kfs") { if (Rk.kfs === "mic") { const p = (Math.floor(u / 40) + Math.floor(w / 40)) & 1; th = ori + (p ? 0.28 : -0.05); } else th = ori + (w > 0 ? 0.22 : -0.22);
      if (Math.abs(Math.sin(w / 16 + vnoise(u / 90, w / 90, seed) * 4)) < 0.15) { fl |= 4; th = ori + 0.6; G = 250; } }
    else if (k === "Pl") { const e = eM * (0.55 + 0.45 * h2(v.ix, v.iy, seed + 9)) * D2R, tw = 28 + 50 * h2(v.ix, v.iy, seed + 10), p = Math.floor(w / tw) & 1; th = ori + (p ? e : -e); R.e = e * R2D;
      if (h2(Math.round(x / 6), Math.round(y / 6), seed + 3) < alt * 0.014) fl |= 2; }
    else if (k === "Bt") { if ((((w % 14) + 14) % 14) < 1.8) fl |= 1; }
    else if (k === "Hbl") { if (Math.abs(Math.sin(w / 11)) < 0.12 || Math.abs(Math.sin((w * 0.559 + u * 0.829) / 11)) < 0.12) fl |= 1; }
    else if (k === "Px") { if (Math.abs(Math.sin(w / 13)) < 0.1 || Math.abs(Math.sin(u / 13)) < 0.1) fl |= 1; }
    if (k !== "Pl") R.e = null;
    R.k = k; R.th = th; R.G = G; R.fl = fl; R.gid = v.ix * 7919 + v.iy; R.ori = ori; R.edge = (v.f2 - v.f1) / 2; return R;
  };
  const cnt = {}; let n = 0; for (let j = 0; j < 120; j++) for (let i = 0; i < 200; i++) { const k = R.at((i + 0.5) / 200 * 32000, (j + 0.5) / 120 * 18000).k; cnt[k] = (cnt[k] || 0) + 1; n++; }
  R.truth = {}; QK.forEach((k) => (R.truth[k] = (cnt[k] || 0) / n * 100));
  return R;
}
const qapOf = (m) => { const s = (m.Q || 0) + (m.Kfs || 0) + (m.Pl || 0); if (!(s > 0)) return null; const Q = m.Q / s * 100, A = m.Kfs / s * 100, P = m.Pl / s * 100; return { Q, A, P, Pr: (A + P) > 0 ? P / (A + P) * 100 : 0 }; };

GL.qapf = (X) => {
  const MX = -0.9, MZ = 0.1, MS = 1.1, SW = 32000, SH = 18000;
  /* ---- 3D: поляризацын микроскоп механик тавцантай ---- */
  const mic = polMicro(X, { mech: true }); mic.g.scale.setScalar(MS); X.add(mic.g, MX, 0, MZ);
  X.tag(mic.g, "Поляризацын микроскоп, механик (цэг тоолох) тавцан");
  const [scv, scx] = canvas(512, 288), sTex = ctex(scv);
  const slideG = new T.Group(); mic.slide.add(slideG);
  const glass = X.box(0.92, 0.02, 0.55, own(X, "#e2e8f0", { op: 0.55, r: 0.1 })); slideG.add(glass);
  const rock = new T.Mesh(new T.PlaneGeometry(0.64, 0.36), own(X, "#ffffff", { map: sTex, r: 0.3, op: 0.92 })); rock.rotation.x = -Math.PI / 2; rock.position.set(-0.06, 0.022, 0); slideG.add(rock);
  const lab = X.text("№ 17", { w: 0.18, size: 40, color: "#0f172a", bg: "#fef3c7" }); lab.rotation.x = -Math.PI / 2; lab.position.set(0.37, 0.023, 0); slideG.add(lab);
  X.tag(slideG, "Нимгэн шлиф (30 мкм, 27 × 46 мм шил)");
  // олон товчтой тоологч
  const tc = new T.Group(); X.add(tc, 1.55, 0, 1.55, -0.18);
  tc.add(X.rbox(2.3, 0.38, 1.15, 0.08, "#1f2937", { r: 0.5 }));
  const tscr = X.screen(1.9, 0.26, { px: 520, bg: "#04130c", fg: "#7dffb2", init: "N 0" }); tscr.mesh.position.set(0, 0.42, -0.35); tscr.mesh.rotation.x = -0.6; tc.add(tscr.mesh);
  const keysM = QK.map((k, i) => { const kb = X.rbox(0.24, 0.1, 0.26, 0.04, QM[k].key, { r: 0.4 }); kb.position.set(-0.94 + i * 0.27, 0.36, 0.18); tc.add(kb); const t = X.text(QM[k].s, { w: 0.2, size: 46, color: k === "Opq" ? "#f8fafc" : "#0f172a" }); t.rotation.x = -Math.PI / 2; t.position.set(-0.94 + i * 0.27, 0.465, 0.18); tc.add(t); return kb; });
  X.tag(tc, "Олон товчтой тоологч (Q, A, P, Bt, Hbl, Px, Opq, Acc) — товч бүр механик тавцанг нэг алхам шилжүүлнэ");
  // QAPF самбар, Мишель-Левийн хүснэгт, шлифийн хайрцаг
  const bd = board(X, 5.2, 2.9, { px: 1200, y: 1.0 }); X.add(bd.g, 3.6, 0, -2.6, -0.12); X.tag(bd.g, "QAPF (Штрекайзен) диаграмм ба модаль найрлага ±2σ");
  const ml = board(X, 3.2, 1.9, { px: 900, y: 1.0, frame: "#475569" }); X.add(ml.g, -4.6, 0, -2.5, 0.2); X.tag(ml.g, "Мишель-Левийн интерференцийн өнгөний хүснэгт");
  ml.scr.set((c, W, H) => { txt(c, "Мишель-Левийн хүснэгт: Γ = d·(n_γ − n_α)", 20, 28, { f: F(28, 800) }); drawML(c, 60, 60, W - 90, H - 110, { fs: 20 }); txt(c, "Γ, нм", W - 30, H - 18, { f: F(20, 700), a: "right" }); });
  const box = X.rbox(1.6, 0.3, 1.1, 0.05, "#7c2d12", { r: 0.6 }); X.add(box, -4.7, 0, 1.45, 0.2); X.tag(box, "Шлифийн хайрцаг: боржин, гранодиорит, тоналит, сиенит, монцонит, диорит, габбро");
  for (let i = 0; i < 6; i++) { const sl = X.box(0.9, 0.012, 0.5, own(X, "#dbeafe", { op: 0.6 })); X.add(sl, -5.6 + i * 0.05, 0.3 + i * 0.013, 2.55 - i * 0.12, 0.1); }
  const ov = X.overlay({ title: "Окуляр (дамжсан гэрэл)", w: 250, h: 250, round: true });
  const ovQ = X.overlay({ title: "QAP гурвалжин (IUGS)", w: 250, h: 200 });
  const lblN = X.label("", [MX + 1.3, 4.6, MZ], { cls: "big" });
  X.label("Механик тавцан", [MX + 1.2, 1.4, MZ + 1.3]); X.label("Тоологч", [1.55, 0.75, 1.55]);

  /* ---- төлөв ---- */
  let Rk = null, QF = null, seed = 1, stg = [0, 0], pi = 0, cnt = {}, N = 0, cls = { ok: 0, n: 0 }, ext = [], rngA = rng(1), keyA = -1, keyT = 0, slideTo = null;
  const W = 160, CK = new Uint8Array(W * W), CT = new Float32Array(W * W), CG = new Float32Array(W * W), CF = new Uint8Array(W * W), CE = new Float32Array(W * W), CO = new Float32Array(W * W), CN = new Float32Array(W * W);
  const img = new ImageData(W, W), [fcv, fcx] = canvas(W, W);
  const fov = () => 20000 / (+X.p.obj || 4), st = () => (+X.p.step || 0.5) * 1000;
  // траверс: x алхам = s; мөр хоорондын зай — зорилтот N шлифийг бүхэлд нь хамрахаар (≥ s)
  const grid = () => { const s = st(), nx = Math.max(1, Math.floor((SW - 1000) / s)), nyMax = Math.max(1, Math.floor((SH - 1000) / s)), rows = clamp(Math.ceil((+X.p.target || 300) / nx), 1, nyMax), dy = (SH - 1000) / rows; return { s, nx, ny: nyMax, rows, dy, n: nx * nyMax }; };
  function gridPos(i) { const g = grid(), r = Math.floor(i / g.nx), c = i % g.nx, cc = r % 2 ? g.nx - 1 - c : c, yy = r < g.rows ? 500 + r * g.dy + g.dy / 2 : 500 + ((r - g.rows) * g.s + g.dy / 2 + g.s / 2) % (SH - 1000); return [500 + cc * g.s + g.s / 2, yy]; }
  function cacheField() {
    const px = fov() / W;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = stg[0] + (i - W / 2 + 0.5) * px, y = stg[1] + (j - W / 2 + 0.5) * px, r = QF.at(x, y), q = j * W + i;
      CK[q] = QK.indexOf(r.k); CT[q] = r.th; CG[q] = r.G; CF[q] = r.fl; CE[q] = r.edge; CO[q] = r.ori; CN[q] = h2(Math.round(x / 4), Math.round(y / 4), 11); }
  }
  const _rgb = [0, 0, 0];
  function renderField() {
    const xpl = X.p.pol === "xpl", th = (+X.p.rot || 0) * D2R, ct = Math.cos(th), sn = Math.sin(th), d = img.data, px = fov() / W;
    const base = QK.map((k) => hex2rgb(QM[k].c)), p1 = QK.map((k) => hex2rgb(QM[k].c1 || QM[k].c)), p2 = QK.map((k) => hex2rgb(QM[k].c2 || QM[k].c));
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const u = i - W / 2 + 0.5, v = j - W / 2 + 0.5, o = (j * W + i) * 4;
      if (u * u + v * v > (W / 2) ** 2) { d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = 255; continue; }
      const su = Math.round(u * ct - v * sn + W / 2 - 0.5), sv = Math.round(u * sn + v * ct + W / 2 - 0.5);
      if (su < 0 || sv < 0 || su >= W || sv >= W) { d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = 255; continue; }
      const q = sv * W + su, ki = CK[q], k = QK[ki], M = QM[k], fl = CF[q], nz = CN[q];
      let r, g, b;
      if (!xpl) {
        if (M.c1) { const t = Math.cos(CO[q] + th) ** 2; r = lerp(p1[ki][0], p2[ki][0], t); g = lerp(p1[ki][1], p2[ki][1], t); b = lerp(p1[ki][2], p2[ki][2], t); }
        else { r = base[ki][0]; g = base[ki][1]; b = base[ki][2]; }
        const f = 0.95 + nz * 0.07; r *= f; g *= f; b *= f;
        if (k === "Kfs" && nz > 0.55) { r -= 14; g -= 16; b -= 20; }
        if (fl & 2) { r = 190; g = 176; b = 150; }
        if (fl & 1) { r *= 0.55; g *= 0.55; b *= 0.55; }
        const e = CE[q], rel = M.rel; if (e < px * (1 + rel * 1.5)) { const f2 = 1 - (0.25 + rel * 0.5) * (1 - e / (px * (1 + rel * 1.5))); r *= f2; g *= f2; b *= f2; }
      } else {
        if (k === "Opq") { r = g = b = 4; }
        else { let G = CG[q], I = Math.sin(2 * (CT[q] + th)) ** 2; if (k === "Bt") G *= 0.75 + 0.5 * nz; if (fl & 2) { G = 1100; I = 0.5 + 0.5 * nz; }
          mlRGB(G, I, _rgb); r = _rgb[0]; g = _rgb[1]; b = _rgb[2]; if (fl & 1) { r *= 0.75; g *= 0.75; b *= 0.75; } }
        const e = CE[q]; if (e < px * 0.8) { r *= 0.7; g *= 0.7; b *= 0.7; }
      }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
    fcx.putImageData(img, 0, 0);
    const c = ov.ctx; c.clearRect(0, 0, ov.W, ov.H); c.drawImage(fcv, 0, 0, ov.W, ov.H);
    const k = ov.W / fov(), sb = fov() <= 2500 ? 500 : 1000;
    fieldFrame(c, ov.W, ov.H, { cc: xpl ? "rgba(240,240,240,.85)" : "rgba(10,10,10,.85)", bar: [sb * k, sb >= 1000 ? sb / 1000 + " мм" : sb + " мкм"], tag: `${X.p.obj}× · ${xpl ? "XPL" : "PPL"} · ${(+X.p.rot || 0).toFixed(0)}°` });
    c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.beginPath(); c.arc(ov.W / 2, ov.H / 2, 4, 0, TAU); c.stroke();
  }
  function drawSlide() {
    const d = scx.createImageData(512, 288);
    for (let j = 0; j < 288; j++) for (let i = 0; i < 512; i++) { const o = (j * 512 + i) * 4, r = QF.at(i / 512 * SW, j / 288 * SH), M = QM[r.k], c = hex2rgb(M.c1 ? mix(M.c1, M.c2, 0.4) : M.c); d.data[o] = c[0]; d.data[o + 1] = c[1]; d.data[o + 2] = c[2]; d.data[o + 3] = 255; }
    scx.putImageData(d, 0, 0); sTex.needsUpdate = true;
  }
  function stats() {
    const out = QK.map((k) => { const n = cnt[k] || 0, p = N ? n / N * 100 : 0; return { k, n, p, s2: N ? 2 * Math.sqrt(p * (100 - p) / N) : 0 }; });
    const m = {}; out.forEach((o) => (m[o.k] = o.p)); const qap = qapOf(m), M = (m.Bt || 0) + (m.Hbl || 0) + (m.Px || 0) + (m.Opq || 0) + (m.Acc || 0);
    let poly = null; if (qap && N) { const s = (m.Q + m.Kfs + m.Pl) || 1, sQ = 2 * Math.sqrt(qap.Q * (100 - qap.Q) / (N * s / 100)), sP = 2 * Math.sqrt(qap.P * (100 - qap.P) / (N * s / 100));
      poly = []; for (let a = 0; a < 360; a += 30) { const q = clamp(qap.Q + sQ * Math.cos(a * D2R), 0, 100), p = clamp(qap.P + sP * Math.sin(a * D2R), 0, 100 - q); poly.push([q, p]); } }
    return { out, m, qap, M, poly };
  }
  const anEst = () => ext.length ? anOf(Math.max(...ext)) : null;
  function drawQ() {
    const S = stats(), c = ovQ.ctx; c.fillStyle = "#ffffff"; c.fillRect(0, 0, ovQ.W, ovQ.H);
    drawQAPF(c, 30, 22, 190, S.qap ? [S.qap.Q, S.qap.P] : null, S.poly, { fs: 10 });
    if (S.qap) txt(c, `${iugs(S.qap.Q, S.qap.Pr, anEst())}`, ovQ.W / 2, ovQ.H - 12, { f: F(12, 800), a: "center", c: "#be123c" });
    bd.scr.set((c2, Wb, Hb) => {
      txt(c2, "QAPF диаграмм (IUGS, Штрекайзен 1976)", 24, 32, { f: F(28, 800) });
      drawQAPF(c2, 60, 70, 520, S.qap ? [S.qap.Q, S.qap.P] : null, S.poly, { fs: 22 });
      if (S.qap) { txt(c2, `Q′ = ${S.qap.Q.toFixed(1)}  A′ = ${S.qap.A.toFixed(1)}  P′ = ${S.qap.P.toFixed(1)}  P/(A+P) = ${S.qap.Pr.toFixed(1)} %`, 24, Hb - 70, { f: F(22, 800), c: "#0f172a" }); txt(c2, `→ ${iugs(S.qap.Q, S.qap.Pr, anEst())}`, 24, Hb - 34, { f: F(26, 800), c: "#be123c" }); }
      txt(c2, `Модаль найрлага, эзл. % ± 2σ (N = ${N})`, 650, 32, { f: F(26, 800) });
      const x0 = 700, y0 = 70, bw = 470, bh = Hb - 170, mx = Math.max(10, ...S.out.map((o) => o.p + o.s2)) * 1.1;
      c2.strokeStyle = "#e2e8f0"; c2.lineWidth = 1; for (let i = 0; i <= 5; i++) { const yy = y0 + bh - i / 5 * bh; c2.beginPath(); c2.moveTo(x0, yy); c2.lineTo(x0 + bw, yy); c2.stroke(); txt(c2, (mx * i / 5).toFixed(0), x0 - 8, yy, { f: F(18, 600), c: "#64748b", a: "right" }); }
      S.out.forEach((o, i) => { const w = bw / QK.length, xx = x0 + i * w + w * 0.15, hh = o.p / mx * bh; c2.fillStyle = QM[o.k].key === "#f8fafc" ? "#cbd5e1" : QM[o.k].key; c2.fillRect(xx, y0 + bh - hh, w * 0.7, hh);
        if (N) { const cx = xx + w * 0.35, e1 = Math.max(0, o.p - o.s2) / mx * bh, e2 = (o.p + o.s2) / mx * bh; c2.strokeStyle = "#0f172a"; c2.lineWidth = 2; c2.beginPath(); c2.moveTo(cx, y0 + bh - e1); c2.lineTo(cx, y0 + bh - e2); c2.moveTo(cx - 8, y0 + bh - e2); c2.lineTo(cx + 8, y0 + bh - e2); c2.moveTo(cx - 8, y0 + bh - e1); c2.lineTo(cx + 8, y0 + bh - e1); c2.stroke(); }
        txt(c2, QM[o.k].s, xx + w * 0.35, y0 + bh + 18, { f: F(20, 800), a: "center", c: "#334155" }); });
      txt(c2, `M (өнгөний индекс) = ${S.M.toFixed(1)}  ·  An ≈ ${anEst() != null ? anEst().toFixed(0) : "—"} %`, 650, Hb - 34, { f: F(22, 800), c: "#0f172a" });
    });
    X.bars(S.out.map((o) => [QM[o.k].s, +o.p.toFixed(2), QM[o.k].key === "#f8fafc" ? "#94a3b8" : QM[o.k].key]));
    setS(tscr, [`N ${N}  Q${cnt.Q || 0} A${cnt.Kfs || 0} P${cnt.Pl || 0} M${(cnt.Bt || 0) + (cnt.Hbl || 0) + (cnt.Px || 0) + (cnt.Opq || 0) + (cnt.Acc || 0)}`]);
  }
  function moveTo(i, fast) { pi = i; stg = gridPos(i); slideTo = [-(stg[0] / SW - 0.5) * 0.5, -(stg[1] / SH - 0.5) * 0.28]; if (!fast) { cacheField(); renderField(); } else dirty = true; }
  const CONF = { Q: ["Pl", "Kfs"], Kfs: ["Pl", "Q"], Pl: ["Q", "Kfs"], Bt: ["Hbl", "Opq"], Hbl: ["Bt", "Px"], Px: ["Hbl", "Acc"], Opq: ["Bt"], Acc: ["Px"] };
  function classify(k, auto) {
    const g = grid(), tgt = +X.p.target || 300;
    if (pi >= g.n) { X.note("Шлифийн бүх торын цэгийг тоолж дууссан — алхмыг багасгана уу", true); return false; }
    const tk = QF.at(stg[0], stg[1]).k; let ck = k;
    if (auto) { const acc = cls.n >= 10 ? clamp(cls.ok / cls.n, 0.5, 0.995) : 0.95; ck = rngA() < acc ? tk : CONF[tk][Math.floor(rngA() * CONF[tk].length)]; }
    else { cls.n++; if (ck === tk) cls.ok++; else X.note(`Энэ цэг ${QM[tk].n} байсан (та: ${QM[ck].s})`, true); keyA = QK.indexOf(ck); keyT = 0; }
    cnt[ck] = (cnt[ck] || 0) + 1; N++; X.step(2);
    if (N === 1) { const gsz = QGS[X.p.gs].cs; if (st() < gsz * 0.5) X.note(`⚠️ Алхам ${X.p.step} мм < ширхгийн хагас (${(gsz / 2000).toFixed(2)} мм) — нэг ширхэг дээр олон цэг (хамааралтай цэг)`, true); }
    if (N >= 300) X.step(3);
    moveTo(pi + 1, auto); if (!auto) drawQ();
    if (N === tgt) X.note(`Зорилтот N = ${tgt} — «QAPF дээр буулгах»`);
    return true;
  }
  function measureExt() {
    let tries = 0; while (QF.at(stg[0], stg[1]).k !== "Pl" && tries < 60) { stg = [stg[0] + 37 * (tries % 2 ? 1 : -1) + 211, stg[1] + 97]; if (stg[0] > SW - 600) stg[0] = 800; if (stg[1] > SH - 600) stg[1] = 800; tries++; }
    const r = QF.at(stg[0], stg[1]); if (r.k !== "Pl") { X.note("Плагиоклаз олдсонгүй", true); return; }
    const e = clamp(r.e + gss(rngA) * 0.7, 0, 60); ext.push(+e.toFixed(1));
    cacheField(); renderField(); X.step(5);
    if (X.p.pol !== "xpl") { X.setParam("pol", "xpl"); mic.setAnalyser(true); renderField(); }
    const emax = Math.max(...ext);
    X.note(`Албит ихрийн тэгш хэмт унтралт: ${e.toFixed(1)}° (хамгийн их ${emax.toFixed(1)}° / ${ext.length} ширхэг) → An ≈ ${anOf(emax).toFixed(0)} %${emax < 18 ? " ⚠️ < 18°: олигоклаз эсвэл албит (хоёрдмол)" : ""}`);
    drawQ(); X.sync();
  }
  const I = {
    title: "Петрограф: шлифийн цэг тоолох модал шинжилгээ, QAPF (Штрекайзен) диаграммаар магмын чулуулгийг нэрлэх",
    goal: "Гүний магмын чулуулгийн шлифийг механик тавцангаар алхам алхмаар шилжүүлэн 300–500 цэг дээрх эрдсийг (кварц, шүлтийн хээрийн жонш, плагиоклаз, бараан өнгөт эрдэс) таньж <b>модал найрлага</b>-ыг ±2σ алдаатай тодорхойлох; Q–A–P-г 100 %-д шилжүүлж <b>QAPF диаграмм</b> дээр байрлуулан чулуулгийг нэрлэх, өнгөний индекс M-ийг тооцох; плагиоклазын дугаарыг унтралын өнцгөөр (Мишель-Леви) тогтоох.",
    kit: ["Поляризацын микроскоп, механик (цэг тоолох) тавцан, тоологч", "Гүний чулуулгийн шлифүүд (боржин, гранодиорит, тоналит, сиенит, монцонит, диорит, габбро)", "QAPF диаграммын хуудас", "Мишель-Левийн өнгөний хүснэгт"],
    theory: "<p><b>Модаль хувь:</b> p<sub>i</sub> = n<sub>i</sub>/N·100; цэг тоолох алдаа (Ван дер Плас ба Тоби, 1965) <b>2σ = 2·√(p·(100 − p)/N)</b> — жишээ нь p = 25 %, N = 300 үед ±5.0 %, N = 1000 үед ±2.7 %.</p>" +
      "<p><b>QAP-д шилжүүлэх:</b> Q′ = Q/(Q + A + P)·100, A′, P′ мөн адил; плагиоклазын харьцаа <b>P/(A + P)·100</b>. IUGS талбарууд (Q′ 20–60 %): шүлтийн хээрийн жоншит боржин (P-харьцаа 0–10), боржин (10–65; сиено- 10–35, монцо- 35–65), гранодиорит (65–90), тоналит (90–100); Q′ 5–20: кварцат сиенит/монцонит/монцодиорит/диорит; Q′ &lt; 5: сиенит, монцонит, монцодиорит/монцогаббро, диорит/габбро (An &lt; 50 — диорит, An &gt; 50 — габбро); Q′ &gt; 60 — кварцаар баялаг гранитоид; Q′ &gt; 90 — кварцолит.</p>" +
      "<p><b>Өнгөний индекс</b> M = бараан өнгөт эрдсийн % (лейко &lt; 35, мезо 35–65, мела &gt; 65).</p>" +
      "<p><b>Оптик таних:</b> кварц — цөмрөлт, ихэргүй, долгионт унтралт, I эрэмбийн саарал-цагаан; микроклин — «тартан» сүлжмэл ихэр; ортоклаз — Карлсбадын ихэр, пертит; плагиоклаз — олон давхар албит ихэр; биотит — хүрэн плеохроизм, «шувууны нүд» унтралт; роговая обманка — 56/124° цөмрөлт, ногоон плеохроизм. Интерференцийн өнгө Γ = d·(n<sub>γ</sub> − n<sub>α</sub>) (Мишель-Леви).</p>" +
      "<p><b>Мишель-Левийн арга:</b> ⟂(010) зүсэлттэй албит ихэр дээр хоёр ихрийн тэгш хэмт унтралын хамгийн их өнцөг → An % (≈ 13° An30, 27° An50, 35° An60); &lt; 18° үед албит/олигоклаз хоёрдмол.</p>",
    safety: "Шлиф хэврэг — тавцангийн хавчаараар зөөлөн бэхлэх; өндөр өсгөлтийн объективыг шлифэд шүргүүлэхгүй; гэрлийн эрчмийг нүдэнд тохируулах.",
    steps: ["Шлифийг бага өсгөлтөөр тоймлон бүтэц, ширхгийн хэмжээг тодорхойлно", "Механик тавцангийн алхмыг ширхгийн дундаж хэмжээтэй ойролцоо тавина", "Загалмайн дор таарсан эрдсийг PPL/XPL-ээр таньж тоолно", "N ≥ 300 болмогц модал хувь, алдааг тооцоолно", "Q, A, P-г дахин тооцож QAPF дээр цэгийг тэмдэглэн нэрлэнэ", "Плагиоклазын унтралын өнцгөөр An-ийг тогтооно"],
    params: [
      { k: "rock", n: "Чулуулаг", opts: Object.entries(QROCK).map(([k, v]) => [k, v.n]), v: "gd" },
      { k: "gs", n: "Ширхгийн хэмжээ", opts: Object.entries(QGS).map(([k, v]) => [k, v.n]), v: "m" },
      { k: "step", n: "Тавцангийн алхам", u: "мм", min: 0.2, max: 2, step: 0.1, v: 0.5 },
      { k: "pol", n: "Николь", opts: [["ppl", "PPL — нэг николь"], ["xpl", "XPL — хөндлөн николь"]], v: "xpl" },
      { k: "rot", n: "Тавцангийн эргэлт", u: "°", min: 0, max: 360, step: 1, v: 0 },
      { k: "obj", n: "Объектив", opts: [["2.5", "2.5×"], ["4", "4×"], ["10", "10×"]], v: "4" },
      { k: "target", n: "Зорилтот N", opts: [[100, "100"], [300, "300"], [500, "500"], [1000, "1000"]], v: 300 },
      { k: "alt", n: "Серицитжилт (плагиоклаз дээр)", u: "%", min: 0, max: 40, step: 1, v: 5 },
    ],
    actions: [{ k: "next", n: "Тавцан шилжүүлэх (дараагийн цэг)", icon: "play" }, ...QK.map((k) => ({ k: "c_" + k, n: QM[k].s + " — " + QM[k].n.split(" (")[0], icon: "play" })), { k: "auto", n: "Автомат ×50 (таны нарийвчлалаар)", icon: "play" }, { k: "ext", n: "Унтралын өнцөг хэмжих (An)", icon: "play" }, { k: "plot", n: "QAPF дээр буулгах", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "play" }],
    chart: { x: "Эрдэс", y: "Эзлэхүүн, %", type: "line", series: [{ n: "Эзл. %" }] },
    cols: ["Эрдэс", "Цэг", "Эзл. %", "±2σ", "QAP-д шилжүүлсэн, %"],
    view: { pos: [1.4, 5.3, 10.8], target: [0.4, 1.9, -0.2] },
    reset() {
      Rk = QROCK[X.p.rock] || QROCK.gd; seed = strSeed(X.p.rock + X.p.gs + "qapf"); QF = qField(Rk, seed, QGS[X.p.gs].cs, +X.p.alt || 0); rngA = rng(seed + 5);
      cnt = {}; N = 0; cls = { ok: 0, n: 0 }; ext = []; dirty = false; mic.setAnalyser(X.p.pol === "xpl"); mic.setRot(+X.p.rot || 0); mic.setObj(["2.5", "4", "10"].indexOf(String(X.p.obj)) + 1);
      moveTo(0); drawSlide(); X.plotClear(); X.result(null); drawQ();
    },
    onParam(k, v) {
      if (k === "rock" || k === "gs" || k === "alt") { I.reset(); X.clearRows(); }
      else if (k === "pol") { mic.setAnalyser(v === "xpl"); renderField(); }
      else if (k === "rot") { mic.setRot(+v); if (gR()) renderField(); else dirtyR = true; }
      else if (k === "obj") { mic.setObj(["2.5", "4", "10"].indexOf(String(v)) + 1); cacheField(); renderField(); X.step(0); }
      else if (k === "target") { if (!N) moveTo(0); }
      else if (k === "step") { X.step(1); if (!N) moveTo(0); const gsz = QGS[X.p.gs].cs / 1000; X.note(`Алхам ${(+v).toFixed(1)} мм, ширхэг ≈ ${gsz} мм — ${+v >= gsz * 0.5 ? "тохиромжтой" : "хэт жижиг: цэгүүд хамааралтай болно"}; торын цэг ${grid().n}`, +v < gsz * 0.5); }
    },
    onAction(k) {
      if (k === "next") { moveTo(pi + 1); X.step(1); }
      else if (k.startsWith("c_")) classify(k.slice(2));
      else if (k === "auto") { let n = 0; for (let i = 0; i < 50; i++) if (classify(null, true)) n++; cacheField(); renderField(); drawQ(); X.note(`Автомат ${n} цэг (нарийвчлал ${cls.n >= 10 ? (cls.ok / cls.n * 100).toFixed(0) : 95} %) — N = ${N}`); X.sync(); }
      else if (k === "ext") measureExt();
      else if (k === "plot") {
        const S = stats(); if (!S.qap || N < 30) { X.note("Эхлээд ≥ 100 цэг тоолно уу", true); return; }
        X.step(4); drawQ();
        const name = iugs(S.qap.Q, S.qap.Pr, anEst()), tq = qapOf(QF.truth), tname = iugs(tq.Q, tq.Pr, Rk.An);
        const sQ = S.out.find((o) => o.k === "Q");
        X.result(`N = ${N}: Q′ = <b>${S.qap.Q.toFixed(1)}</b>, A′ = <b>${S.qap.A.toFixed(1)}</b>, P′ = <b>${S.qap.P.toFixed(1)}</b> %, P/(A+P) = <b>${S.qap.Pr.toFixed(1)} %</b> → <b>${name}</b>; M = ${S.M.toFixed(1)} (${S.M < 35 ? "лейкократ" : S.M < 65 ? "мезократ" : "меланократ"})${anEst() != null ? `, An ≈ ${anEst().toFixed(0)} %` : ""}. Кварц ${sQ.p.toFixed(1)} ± ${sQ.s2.toFixed(1)} %. ` +
          (name !== tname ? `⚠️ Шлифийн бодит найрлагаар «${tname}» — тоолох алдаа (±2σ) хилийн ойролцоо нэрийг өөрчилж байна; N-ийг нэмнэ үү.` : `Шлифийн бодит найрлагатай таарч байна ✓.`) + (cls.n ? ` Таны таних нарийвчлал ${(cls.ok / cls.n * 100).toFixed(0)} % (${cls.ok}/${cls.n}).` : ""));
        X.sync();
      }
      else if (k === "rec") {
        if (!N) { X.note("Цэг тоологдоогүй", true); return; }
        const S = stats(); X.clearRows();
        S.out.forEach((o) => X.row([QM[o.k].n, o.n, +o.p.toFixed(2), +o.s2.toFixed(2), S.qap && ["Q", "Kfs", "Pl"].includes(o.k) ? +(o.k === "Q" ? S.qap.Q : o.k === "Kfs" ? S.qap.A : S.qap.P).toFixed(1) : "—"]));
      }
    },
    tick(dt) {
      if (slideTo) { slideG.position.x = lerp(slideG.position.x, slideTo[0], 1 - Math.exp(-dt * 10)); slideG.position.z = lerp(slideG.position.z, slideTo[1], 1 - Math.exp(-dt * 10)); mic.mechKnobs.forEach((m, i) => (m.rotation.y = (i ? slideG.position.z : slideG.position.x) * 20)); }
      if (keyA >= 0) { keyT += dt; keysM[keyA].position.y = 0.36 - (keyT < 0.25 ? 0.05 * Math.sin(keyT / 0.25 * Math.PI) : 0); if (keyT > 0.25) keyA = -1; }
      if (dirty && gD()) { dirty = false; cacheField(); renderField(); }
      if (dirtyR && gR()) { dirtyR = false; renderField(); }
      setL(lblN, `N = ${N} · ${X.p.pol === "xpl" ? "XPL" : "PPL"}`);
    },
    read() {
      const S = stats(), sQ = S.out.find((o) => o.k === "Q");
      return [["Тоолсон цэг", `${N} / ${X.p.target}`], ["Q / A / P (эзл. %)", `${S.m.Q.toFixed(1)} / ${S.m.Kfs.toFixed(1)} / ${S.m.Pl.toFixed(1)}`], ["Q′ / A′ / P′", S.qap ? `${S.qap.Q.toFixed(1)} / ${S.qap.A.toFixed(1)} / ${S.qap.P.toFixed(1)}` : "—"],
        ["P/(A+P)", S.qap ? S.qap.Pr.toFixed(1) : "—", S.qap ? "%" : ""], ["IUGS нэр", S.qap && N >= 30 ? iugs(S.qap.Q, S.qap.Pr, anEst()) : "—"], ["Өнгөний индекс M", S.M.toFixed(1)], ["An (унтралт)", anEst() != null ? anEst().toFixed(0) : "—", anEst() != null ? "%" : ""],
        ["Кварц 2σ", N ? sQ.s2.toFixed(1) : "—", N ? "%" : ""], ["Таних нарийвчлал", cls.n ? `${(cls.ok / cls.n * 100).toFixed(0)} %` : "—"]];
    },
    busy: () => false,
    snap: () => ({ cnt, N, pi, cls, ext }),
    load(s) { if (!s) return; cnt = s.cnt || {}; N = +s.N || 0; cls = s.cls || { ok: 0, n: 0 }; ext = Array.isArray(s.ext) ? s.ext.map(Number) : []; moveTo(+s.pi || 0); drawQ(); },
  };
  let dirty = false, dirtyR = false; const gD = gateT(3), gR = gateT(10);
  shadow(mic.g); shadow(tc);
  return I;
};


/* ---------- параметрт гадаргуу, торон гадаргуу (thin, strat, map, model3d) ---------- */
// paramGeo(fn(u, v, out[3]), nu, nv) — (u,v) ∈ [0,1]² параметрт гадаргуу → BufferGeometry
function paramGeo(fn, nu, nv) {
  const P = new Float32Array((nu + 1) * (nv + 1) * 3), UV = new Float32Array((nu + 1) * (nv + 1) * 2), idx = [], o = [0, 0, 0];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { fn(i / nu, j / nv, o); const q = j * (nu + 1) + i, k = q * 3; P[k] = o[0]; P[k + 1] = o[1]; P[k + 2] = o[2]; UV[q * 2] = i / nu; UV[q * 2 + 1] = j / nv; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("uv", new T.BufferAttribute(UV, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// hfGeo(nx, nz, w, d) — XZ хавтгай дээрх тор (j = 0 мөр нь хойд (−z) зах; UV-ийн v = 1 нь хойд) — өндрийг position.y-д бичнэ
function hfGeo(nx, nz, w, d) { const g = new T.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); return g; }
// савааны цөөрөм (pool) — урьдчилан үүсгэсэн rod-уудыг seg()-ээр байрлуулна (кадр бүрт шинэ геометргүй)
function rodPool(X, n, r, c, parent) { const a = []; for (let i = 0; i < n; i++) { const m = rod(X, r, c); m.visible = false; parent.add(m); a.push(m); } return a; }
const fmtT = (s) => s < 90 ? `${s.toFixed(0)} с` : s < 5400 ? `${(s / 60).toFixed(1)} мин` : `${(s / 3600).toFixed(2)} ц`;

/* ======================= thin — шлиф бэлтгэл (нимгэн ба өнгөлсөн) ======================= */
const GRIT = { 220: 68, 400: 35, 600: 26, 1000: 18 }; // FEPA P, ширхгийн дундаж хэмжээ, мкм
// эрдэс: [түлхүүр, нэр, Δn (−1 — тунгалаг бус), эзлэх хувь, ойсон гэрлийн өнгө]
const TROCK = {
  gr: { n: "Боржин", cs: 1.3, M: [["Q", "кварц", 0.009, 0.34, "#3d4046"], ["Kfs", "калийн хээрийн жонш", 0.007, 0.30, "#3a3c40"], ["Pl", "плагиоклаз", 0.009, 0.27, "#3b3d42"], ["Bt", "биотит", 0.05, 0.09, "#2f3033"]], c: "#d8c9bb" },
  bas: { n: "Базальт", cs: 0.35, M: [["Pl", "плагиоклаз", 0.009, 0.48, "#3b3d42"], ["Cpx", "авгит", 0.024, 0.30, "#45474c"], ["Ol", "оливин", 0.036, 0.12, "#474a4e"], ["Mag", "магнетит", -1, 0.10, "#9a948a"]], c: "#4b4a48" },
  ss: { n: "Элсэн чулуу (сүвэрхэг, сул барьцалдсан)", cs: 0.45, friable: true, M: [["Q", "кварц", 0.009, 0.60, "#3d4046"], ["Kfs", "хээрийн жонш", 0.007, 0.12, "#3a3c40"], ["Rf", "чулуулгийн хэлтэрхий", 0.012, 0.08, "#404246"], ["Po", "сүв", 0, 0.20, "#111111"]], c: "#d6bf8f" },
  ls: { n: "Шохойн чулуу", cs: 0.5, M: [["Cal", "кальцит", 0.172, 0.86, "#4a4d52"], ["Q", "кварц (алеврит)", 0.009, 0.10, "#3d4046"], ["Py", "пирит", -1, 0.04, "#efe6b4"]], c: "#b9bdbf" },
  ore: { n: "Сульфидын хүдэр (өнгөлсөн шлиф)", cs: 0.6, ore: true, M: [["Py", "пирит", -1, 0.25, "#efe6b4"], ["Cpy", "халькопирит", -1, 0.22, "#e4c95a"], ["Sp", "сфалерит", 0, 0.08, "#8b9096"], ["Q", "кварц", 0.009, 0.45, "#3a3d42"]], c: "#6b6252" },
};
const SLW = 40000, SLH = 25000; // шлифийн хэмжээ (мкм): 40 × 25 мм
GL.thin = (X) => {
  const ST = { saw: [-5.8, -0.6], lap: [-3.2, 0.5], hot: [-0.9, -0.7], pg: [1.6, 0.2], pol: [3.8, 0.6], mic: [6.1, -0.3], bench: [0.2, 1.9] };
  const SCL = 2; // дээжийг ×2 томруулж харуулна (бодит 40 × 25 мм)
  /* ---- 3D: дээж бэлтгэлийн өрөө ---- */
  // 1. алмазан хөрөө (усан хөргөлттэй)
  const saw = new T.Group(); X.add(saw, ST.saw[0], 0, ST.saw[1]);
  saw.add(X.rbox(2.0, 0.9, 1.6, 0.08, "#35597a", { r: 0.5 }));
  const tank = X.box(1.8, 0.04, 1.4, own(X, "#7dd3fc", { op: 0.5, r: 0.1 })); tank.position.y = 0.9; saw.add(tank);
  const sawBlade = new T.Group(); sawBlade.position.set(0, 1.28, -0.1); saw.add(sawBlade);
  const bdisc = X.cyl(0.55, 0.55, 0.02, "#d1d5db", { m: 0.85, r: 0.28, seg: 40 }); bdisc.rotation.x = Math.PI / 2; bdisc.position.z = -0.01; sawBlade.add(bdisc);
  const brim = new T.Mesh(new T.TorusGeometry(0.55, 0.018, 6, 48), X.mat("#4b5563", { m: 0.4, r: 0.6 })); sawBlade.add(brim);
  const hub = X.cyl(0.1, 0.1, 0.08, "#334155", { m: 0.6 }); hub.rotation.x = Math.PI / 2; hub.position.z = -0.04; sawBlade.add(hub);
  const hood = X.box(1.5, 0.75, 0.9, own(X, "#dbeafe", { op: 0.22, r: 0.1 })); hood.position.set(0, 0.92, -0.1); saw.add(hood);
  const carr = new T.Group(); carr.position.set(0.55, 0.94, -0.1); saw.add(carr);
  carr.add(X.box(0.5, 0.06, 0.4, "#64748b", { m: 0.5 })); const vjaw = X.box(0.08, 0.16, 0.36, "#475569", { m: 0.5 }); vjaw.position.set(0.18, 0.06, 0); carr.add(vjaw);
  const spray = new T.Mesh(new T.ConeGeometry(0.12, 0.42, 14, 1, true), basic(X, { c: "#9bdcff", op: 0.45, side: true })); spray.position.set(0, 0.96, -0.1); spray.rotation.x = Math.PI; spray.visible = false; saw.add(spray);
  X.tag(saw, "Алмазан дисктэй зүсэх хөрөө, усан хөргөлттэй — цахиурын тоосыг усаар дарна");
  // 2. зүлгүүрийн тавцан (лаппинг) — SiC нунтаг/цаас
  const mkWheel = (cl, grit) => { const [cv, c] = canvas(256, 256); c.fillStyle = cl; c.fillRect(0, 0, 256, 256); const R = rng(grit);
    for (let i = 0; i < 2600; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 124; c.fillStyle = R() < 0.5 ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.14)"; c.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 1.6, 1.6); }
    c.strokeStyle = "rgba(0,0,0,.18)"; for (let r = 20; r < 128; r += 14) { c.beginPath(); c.arc(128, 128, r, 0, TAU); c.stroke(); } return ctex(cv); };
  const lap = new T.Group(); X.add(lap, ST.lap[0], 0, ST.lap[1]);
  lap.add(X.rbox(1.7, 0.72, 1.7, 0.1, "#e2e8f0", { r: 0.45 }));
  const lapW = new T.Mesh(new T.CylinderGeometry(0.66, 0.66, 0.05, 48), [own(X, "#6b7280", { m: 0.5, r: 0.4 }), own(X, "#ffffff", { map: mkWheel("#5b6068", 7), r: 0.75 }), own(X, "#6b7280")]); lapW.position.y = 0.75; lap.add(lapW);
  const guard = X.cyl(0.76, 0.76, 0.16, own(X, "#94a3b8", { op: 0.55, side: true }), { open: true, seg: 40 }); guard.position.y = 0.7; lap.add(guard);
  const lapCtl = X.device({ w: 0.6, h: 0.3, d: 0.08, color: "#1f2937", screen: { w: 0.42, h: 0.14, y: 0.17, px: 200, init: "200 rpm" } }); lapCtl.g.position.set(0, 0.25, 0.86); lap.add(lapCtl.g);
  X.tag(lap, "Зүлгүүрийн эргэдэг тавцан (лаппинг), SiC нунтаг/цаас P220–400–600–1000, усан зуурмагтай");
  // 3. халуун хавтан — эпокси хатууруулах, эпокси A+B
  const hp = X.hotplate(); hp.g.scale.setScalar(0.72); X.add(hp.g, ST.hot[0], 0, ST.hot[1]);
  for (let i = 0; i < 3; i++) { const s = X.box(0.27 * SCL, 0.012, 0.46 * SCL * 0.5, own(X, "#e0f2fe", { op: 0.55, r: 0.1 })); s.position.set(-0.35 + i * 0.36, 0.7, 0.1); s.rotation.y = 0.1 * i; hp.g.add(s); }
  const epA = X.bottle({ label: "Эпокси A", color: "#d9b46a", h: 0.7, r: 0.18 }); X.add(epA, ST.hot[0] - 1.25, 0, ST.hot[1] + 0.2);
  const epB = X.bottle({ label: "Хатууруулагч B", color: "#8b5e2b", h: 0.7, r: 0.18 }); X.add(epB, ST.hot[0] - 1.25, 0, ST.hot[1] + 0.75);
  const vac = new T.Group(); X.add(vac, ST.hot[0] + 1.25, 0, ST.hot[1] - 0.1);
  vac.add(X.cyl(0.34, 0.34, 0.08, "#334155")); const bell = X.lathe([[0.3, 0], [0.3, 0.42], [0.22, 0.58], [0.04, 0.64], [0.001, 0.64]], X.glass()); bell.position.y = 0.08; vac.add(bell);
  const vg = X.cyl(0.08, 0.08, 0.04, "#e5e7eb"); vg.rotation.x = Math.PI / 2; vg.position.set(0, 0.5, 0.32); vac.add(vg);
  X.tag(hp.g, "Халуун хавтан 60–80 °C — эпокси (n = 1.54) хатууруулна"); X.tag(vac, "Вакуум шингээлтийн бүрхүүл — сүвэрхэг, сул дээжийг (цэнхэр) эпоксиор шингээнэ");
  // 4. нарийн зүсэгч/нимгэлэгч (вакуум патронтой)
  const pg = new T.Group(); X.add(pg, ST.pg[0], 0, ST.pg[1]);
  pg.add(X.rbox(1.9, 0.86, 1.4, 0.1, "#f1f5f9", { r: 0.45 }));
  const col = X.rbox(0.42, 1.25, 0.42, 0.06, "#cbd5e1", { r: 0.4 }); col.position.set(0, 0.86, -0.5); pg.add(col);
  const head = X.rbox(0.5, 0.36, 0.95, 0.06, "#334155", { r: 0.45 }); head.position.set(0, 1.2, -0.2); pg.add(head);
  const cup = new T.Group(); cup.position.set(0, 1.2, 0.05); pg.add(cup);
  const cupM = X.cyl(0.3, 0.3, 0.12, "#9ca3af", { m: 0.7, r: 0.3 }); cupM.position.y = -0.12; cup.add(cupM);
  const cupR = new T.Mesh(new T.TorusGeometry(0.28, 0.025, 6, 40), X.mat("#1f2937", { r: 0.7 })); cupR.rotation.x = Math.PI / 2; cupR.position.y = -0.13; cup.add(cupR);
  const chuck = new T.Group(); chuck.position.set(0, 0.88, 0.05); pg.add(chuck);
  chuck.add(X.rbox(0.8, 0.08, 0.6, 0.02, "#475569", { m: 0.5 }));
  const gauge = X.cyl(0.12, 0.12, 0.04, "#f8fafc"); gauge.rotation.x = Math.PI / 2; gauge.position.set(0.6, 0.55, 0.71); pg.add(gauge);
  const gNeedle = X.box(0.012, 0.1, 0.01, "#dc2626"); gNeedle.position.set(0.6, 0.55, 0.735); pg.add(gNeedle);
  X.add(X.tube([[ST.pg[0] + 0.7, 0.5, ST.pg[1] + 0.6], [ST.pg[0] + 1.1, 0.25, ST.pg[1] + 0.9], [ST.pg[0] + 1.3, 0.05, ST.pg[1] + 0.4]], 0.035, "#111827"));
  X.tag(pg, "Нарийн зүсэгч ба нимгэлэгч: шлифийг вакуум патронд бэхэлж алмазан аяган дугуйгаар ~1 мм хүртэл зүсэж, нимгэлнэ");
  // 5. өнгөлгөөний (даавуун) тавцан
  const pol = new T.Group(); X.add(pol, ST.pol[0], 0, ST.pol[1]);
  pol.add(X.rbox(1.4, 0.7, 1.4, 0.1, "#e2e8f0", { r: 0.45 }));
  const polW = new T.Mesh(new T.CylinderGeometry(0.52, 0.52, 0.05, 44), [own(X, "#334155"), own(X, "#ffffff", { map: mkWheel("#2f6f73", 3), r: 0.95 }), own(X, "#334155")]); polW.position.y = 0.73; pol.add(polW);
  const syr = X.cyl(0.05, 0.05, 0.42, own(X, "#f8fafc", { op: 0.8 })); syr.rotation.z = 1.1; syr.position.set(0.55, 0.85, 0.5); pol.add(syr);
  X.tag(pol, "Өнгөлгөөний даавуун тавцан, алмазан зуурмаг 6–3–1 мкм");
  // 6. поляризацын микроскоп (хяналт)
  const mic = polMicro(X, { refl: false }); mic.g.scale.setScalar(0.72); X.add(mic.g, ST.mic[0], 0, ST.mic[1]);
  X.tag(mic.g, "Поляризацын микроскоп: кварцын интерференцийн өнгөөр зузааныг хянана");
  const micro = new T.Group(); X.add(micro, ST.mic[0] - 1.4, 0, ST.mic[1] + 1.4, 0.4);
  micro.add(X.cyl(0.16, 0.16, 0.06, "#64748b", { m: 0.7 })); const mfr = X.box(0.08, 0.5, 0.36, "#1d4ed8"); mfr.position.set(0, 0.06, 0); micro.add(mfr);
  const mspin = X.cyl(0.03, 0.03, 0.24, "#e5e7eb", { m: 0.85 }); mspin.position.set(0, 0.3, 0); micro.add(mspin);
  X.tag(micro, "Микрометр (±5 мкм): шил + шлифийн нийт зузаанаас шилний зузааныг хасна");
  // самбар: Мишель-Левийн хүснэгт ба явц
  const bd = board(X, 4.6, 2.2, { px: 1150, y: 1.05 }); X.add(bd.g, -1.4, 0, -2.75); X.tag(bd.g, "Мишель-Левийн хүснэгт (кварц Δn = 0.009) ба бэлтгэлийн явц");
  // дээж: чулуу → хавтан → шил дээрх шлиф → бүрхүүл шил / эпоксин шахмал
  const spec = new T.Group(); spec.scale.setScalar(SCL); X.add(spec, ST.bench[0], 0, ST.bench[1]);
  const chunk = new T.Mesh(new T.DodecahedronGeometry(0.16, 0), own(X, "#c8b8a6", { flat: true, r: 0.9 })); chunk.scale.set(1.3, 0.8, 1); chunk.position.y = 0.12; spec.add(chunk);
  const slabM = own(X, "#c8b8a6", { r: 0.85 }), slab = X.box(0.4, 0.1, 0.25, slabM); spec.add(slab);
  const glassS = X.box(0.46, 0.012, 0.27, own(X, "#e0f2fe", { op: 0.45, r: 0.08 })); spec.add(glassS);
  const [secCv, secCx] = canvas(256, 160), secTex = ctex(secCv);
  const secM = own(X, "#ffffff", { map: secTex, r: 0.5, op: 1 }), sec = new T.Mesh(new T.PlaneGeometry(0.4, 0.25), secM); sec.rotation.x = -Math.PI / 2; sec.position.y = 0.014; spec.add(sec);
  const cover = X.box(0.42, 0.004, 0.26, own(X, "#f0f9ff", { op: 0.35, r: 0.05 })); cover.position.y = 0.015; spec.add(cover);
  const puck = X.cyl(0.16, 0.16, 0.12, own(X, "#fde68a", { op: 0.55, r: 0.2 }), { seg: 32 }); spec.add(puck);
  const puckFace = new T.Mesh(new T.CircleGeometry(0.12, 32), own(X, "#ffffff", { map: secTex, r: 0.15, m: 0.3 })); puckFace.rotation.x = -Math.PI / 2; puckFace.position.y = 0.122; spec.add(puckFace);
  const lblSpec = X.label("", spec, { cls: "big" });
  const ov = X.overlay({ title: "Шлиф хөндлөн николь дор (40 × 25 мм)", w: 320, h: 284 });
  const lblSt = {}; [["saw", "Зүсэх хөрөө"], ["lap", "Зүлгүүр"], ["hot", "Халуун хавтан"], ["pg", "Нарийн зүсэгч / нимгэлэгч"], ["pol", "Өнгөлгөө"], ["mic", "Микроскоп"]].forEach(([k, n]) => (lblSt[k] = X.label(n, [ST[k][0], k === "mic" ? 3.4 : 2.3, ST[k][1]])));

  /* ---- төлөв ---- */
  const NX = 6, NY = 4, NC = NX * NY, h = new Float32Array(NC), cx = new Float32Array(NC), cy = new Float32Array(NC);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { cx[j * NX + i] = (i + 0.5) / NX * 2 - 1; cy[j * NX + i] = (j + 0.5) / NY * 2 - 1; }
  let R0 = TROCK.gr, seed = 1, rN = rng(1), stage = 0, tSim = 0, fA = 150, fB = 0, contam = 0, washed = true, bubbles = 0, pluck = 0, pluckF = 0, lost = false, vacDone = false, undercure = false, adhesion = 1;
  let relief = 0, polT = 0, lastGrit = 0, micR = null, lastG = null, wedgeEst = null, wx = 0, wy = 0, hold = null, task = null, taskT = 0, plotG = gate(4), checked = false, covered = false;
  let specTo = [ST.bench[0], 0, ST.bench[1]], carrX = 0.55, spin = { saw: 0, lap: 0, pg: 0, pol: 0 }, done = false, score = null, defects = [];
  const isPol = () => X.p.target === "pol";
  const gd = () => GRIT[X.p.grit] || 68;
  const vlin = () => TAU * 0.1 * (+X.p.rpm || 200) / 60; // м/с (r = 0.1 м)
  // Престоны хууль: dh/dt = k_p·p·v, k_p ≈ 2.24·10⁻¹²·d (м²/Н, d — ширхэг мкм) → мкм/с
  const kp = (d) => 2.24e-12 * d;
  const rate = (d) => kp(d) * (+X.p.p || 25) * 1e3 * vlin() * 1e6;
  const hm = () => { let s = 0; for (let i = 0; i < NC; i++) s += h[i]; return s / NC; };
  const hmin = () => Math.min(...h), hmax = () => Math.max(...h);
  const stName = () => isPol() ? ["Дээж", "Хавтан зүсэгдсэн", "Гадаргуу зүлгэгдсэн", "Эпоксид цутгасан", "Эпоксид цутгасан", "Өнгөлөгдсөн", "Бэлэн"][stage] : ["Дээж", "Хавтан зүсэгдсэн", "Нэг тал зүлгэгдсэн", "Шилэнд наасан", "~1 мм үлдээж зүссэн", "Нимгэлж байна", "Бүрхүүл шилтэй — бэлэн"][stage];
  const qtz = () => R0.M.find((m) => m[0] === "Q");
  function face() { return stage >= 3 && !isPol() ? "B" : "A"; }
  function setSpecLook() {
    chunk.visible = stage === 0; slab.visible = stage >= 1 && (stage <= 3 || isPol()) && !(isPol() && stage >= 3);
    glassS.visible = !isPol() && stage >= 3; sec.visible = !isPol() && stage >= 4; cover.visible = covered; puck.visible = puckFace.visible = isPol() && stage >= 3;
    slab.position.y = glassS.visible ? 0.012 : 0; slab.scale.y = stage === 3 && !isPol() ? 0.9 : 1;
    if (sec.visible) secM.opacity = clamp(0.35 + hm() / 400, 0.35, 1);
    cover.position.y = 0.016;
    setL(lblSpec, stage === 0 ? "" : isPol() ? (stage >= 3 ? "Эпоксин шахмал" : "Хавтан") : stage >= 4 ? `Шлиф (${micR != null ? "≈" + micR.toFixed(0) + " мкм" : "?"})` : stage === 3 ? "Шилэнд наасан хавтан" : "Хавтан 40 × 25 × 10 мм");
  }
  function moveSpec(k) { const s = ST[k]; const Y = { saw: 1.0, lap: 0.8, hot: 0.52, pg: 0.97, pol: 0.78, mic: 1.18, bench: 0 }[k]; specTo = [s[0] + (k === "saw" ? 0.55 : 0), Y, s[1] + (k === "saw" ? -0.1 : k === "pg" ? 0.05 : k === "mic" ? 0.18 : 0)]; spec.rotation.y = k === "mic" ? 0 : 0.3; }
  /* ---- дүрслэл: шлиф хөндлөн николь (эсвэл ойсон гэрэл) ---- */
  const FW = 240, FH = 150, fimg = new ImageData(FW, FH), [fcv, fcx] = canvas(FW, FH), _rgb = [0, 0, 0];
  const hAt = (u, v) => { const x = clamp(u * NX - 0.5, 0, NX - 1), y = clamp(v * NY - 0.5, 0, NY - 1), i = Math.min(NX - 2, Math.floor(x)), j = Math.min(NY - 2, Math.floor(y)), a = x - i, b = y - j;
    return lerp(lerp(h[j * NX + i], h[j * NX + i + 1], a), lerp(h[(j + 1) * NX + i], h[(j + 1) * NX + i + 1], a), b); };
  function minAt(id) { let a = 0; for (const m of R0.M) { a += m[3]; if (id < a) return m; } return R0.M[R0.M.length - 1]; }
  function renderSec() {
    const refl = isPol() || stage < 4, d = fimg.data, cs = R0.cs * 1000, dm = face() === "B" ? fB : fA, rr = rng(seed + 77);
    for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
      const u = i / FW, v = j / FH, x = u * SLW, y = v * SLH, V = vor(x, y, cs, seed), m = minAt(V.id), o = (j * FW + i) * 4, edge = V.f2 - V.f1 < cs * 0.035;
      let r, g, b;
      if (refl) { [r, g, b] = hex2rgb(m[4]); const f = 0.94 + h2(i >> 1, j >> 1, 5) * 0.1; r *= f; g *= f; b *= f; if (edge && relief > 40) { const k = clamp(1 - relief / 260, 0.45, 1); r *= k; g *= k; b *= k; } }
      else {
        const hh = hAt(u, v);
        if (m[2] < 0) r = g = b = 10;
        else if (m[0] === "Po") { if (vacDone) { r = 6; g = 8; b = 20; } else { r = g = b = 4; } }
        else { const th = h2(V.ix, V.iy, seed + 9) * Math.PI, I = 0.12 + 0.88 * Math.sin(2 * th) ** 2; mlRGB(hh * m[2] * 1000, I, _rgb); r = _rgb[0]; g = _rgb[1]; b = _rgb[2]; }
        if (hh < 20 && h2(V.ix, V.iy, seed + 31) < (20 - hh) / 14) { r = g = b = 2; } // урагдсан ширхэг
        if (edge) { r *= 0.6; g *= 0.6; b *= 0.6; }
      }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
    fcx.putImageData(fimg, 0, 0);
    // зураас (гэмтлийн гүн > 6 мкм), урагдалт, бөмбөлөг
    const nS = Math.round(clamp((dm - 6) * 1.6, 0, 50)) + (contam ? 8 : 0);
    fcx.lineCap = "round";
    for (let k = 0; k < nS; k++) { const x0 = rr() * FW, y0 = rr() * FH, a = rr() * Math.PI, L = 30 + rr() * 140; fcx.strokeStyle = refl ? "rgba(20,20,20,.55)" : "rgba(235,235,225,.55)"; fcx.lineWidth = 0.5 + dm / 30; fcx.beginPath(); fcx.moveTo(x0, y0); fcx.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); fcx.stroke(); }
    for (let k = 0; k < Math.min(pluck, 60); k++) { const x0 = rr() * FW, y0 = rr() * FH, s = 2 + rr() * 4; fcx.fillStyle = "#050505"; fcx.beginPath(); for (let q = 0; q < 7; q++) { const a = q / 7 * TAU, rq = s * (0.6 + rr() * 0.6); q ? fcx.lineTo(x0 + Math.cos(a) * rq, y0 + Math.sin(a) * rq) : fcx.moveTo(x0 + Math.cos(a) * rq, y0 + Math.sin(a) * rq); } fcx.fill(); }
    if (!refl || isPol()) for (let k = 0; k < Math.min(bubbles, 40); k++) { const x0 = rr() * FW, y0 = rr() * FH, s = 1.5 + rr() * 5; fcx.strokeStyle = "#0b0b0b"; fcx.lineWidth = 1.6; fcx.fillStyle = refl ? "rgba(20,20,20,.9)" : "rgba(210,210,210,.35)"; fcx.beginPath(); fcx.arc(x0, y0, s, 0, TAU); fcx.fill(); fcx.stroke(); }
    // гадаргуугийн бүтэц (3D дээж)
    secCx.drawImage(fcv, 0, 0, 256, 160); secTex.needsUpdate = true;
    drawOv(refl);
  }
  function drawOv(refl) {
    const c = ov.ctx, W = ov.W; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, ov.H);
    c.drawImage(fcv, 10, 8, W - 20, (W - 20) * FH / FW);
    const y0 = 8 + (W - 20) * FH / FW + 8;
    txt(c, refl ? (isPol() ? "Ойсон гэрэл — өнгөлсөн гадаргуу" : "Ойсон гэрэл — зүлгэсэн гадаргуу (A тал)") : "XPL — кварц Γ = d·Δn", 10, y0 + 6, { f: F(11, 800), c: "#e2e8f0" });
    // Мишель-Левийн I эрэмбийн туузан шугам (Γ 0–600 нм) ба кварцын зузааны тэмдэг
    const sx = 10, sw = W - 20, sy = y0 + 32, sh = 16, M = mlInit();
    for (let i = 0; i < sw; i++) { const G = i / sw * 600, k = Math.floor(G / 5) * 3; c.fillStyle = `rgb(${M[k]},${M[k + 1]},${M[k + 2]})`; c.fillRect(sx + i, sy, 1.5, sh); }
    [[20, "20"], [30, "30"], [40, "40"], [50, "50"], [60, "60 мкм"]].forEach(([d, s]) => { const xx = sx + d * 9 / 600 * sw; c.fillStyle = "#e2e8f0"; c.fillRect(xx, sy + sh, 1, 4); txt(c, s, xx, sy + sh + 11, { f: F(9.5, 700), c: "#cbd5e1", a: "center" }); });
    if (!refl && lastG) lastG.forEach((G, i) => { const xx = sx + clamp(G / 600, 0, 1) * sw; c.strokeStyle = ["#38bdf8", "#f8fafc", "#f472b6"][i]; c.lineWidth = 2; c.beginPath(); c.moveTo(xx, sy - 3); c.lineTo(xx, sy + sh + 3); c.stroke(); });
    if (!refl && lastG) txt(c, `Γ зүүн / төв / баруун: ${lastG.map((G) => G.toFixed(0)).join(" / ")} нм`, 10, y0 + 21, { f: F(10.5, 700), c: "#fde68a" });
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Мишель-Левийн хүснэгт: Γ = d·(n_γ − n_α)", 24, 30, { f: F(28, 800) });
      drawML(c, 50, 64, 640, H - 120, { G: 1100, d: 60, fs: 18 });
      if (lastG) { const G = lastG[1], d = micR ?? G / 9, xx = 50 + clamp(G / 1100, 0, 1) * 640, yy = 64 + (H - 120) - clamp(d / 60, 0, 1) * (H - 120); c.fillStyle = "#e11d48"; c.beginPath(); c.arc(xx, yy, 9, 0, TAU); c.fill(); txt(c, "одоо", xx + 12, yy, { f: F(20, 800), c: "#e11d48", halo: "#fff" }); }
      txt(c, "Γ, нм", 690, H - 22, { f: F(18, 700), a: "right" });
      const x0 = 740; txt(c, isPol() ? "Өнгөлсөн шлиф" : "Нимгэн шлиф 30 мкм", x0, 34, { f: F(26, 800), c: "#0f172a" });
      const L = isPol() ? ["1. Зүсэх", "2. P220→600→1000", "3. Эпоксид цутгах", "4. Алмаз 6→3→1 мкм", "5. Ойсон гэрэлд шалгах"] : ["1. Зүсэх (25×40×10 мм)", "2. P220→600→1000, угаах", "3. Эпоксиор наах", "4. ~1 мм үлдээж зүсэх", "5. 30 мкм хүртэл нимгэлэх", "6. Бүрхүүл шил"];
      const cur = isPol() ? [0, 1, 1, 2, 3, 3, 4][stage] : [0, 1, 1, 2, 3, 4, 5][stage];
      L.forEach((s, i) => txt(c, s, x0, 80 + i * 40, { f: F(21, i === cur ? 800 : 600), c: i < cur ? "#16a34a" : i === cur ? "#be123c" : "#64748b" }));
      txt(c, `Хугацаа ${fmtT(tSim)}`, x0, H - 64, { f: F(21, 700), c: "#334155" });
      if (score != null) txt(c, `Чанар: ${score} / 100`, x0, H - 28, { f: F(24, 800), c: score >= 80 ? "#16a34a" : score >= 50 ? "#d97706" : "#dc2626" });
    });
  }
  /* ---- процессууд ---- */
  function startTask(k, dur, fn) { task = { k, dur, fn }; taskT = 0; }
  function grindStep(dts) {
    const d = gd(), F0 = face(); let r = rate(d);
    if (F0 === "A") { // гадаргуу тэгшлэх: зөвхөн гэмтлийн давхарга
      const rem = r * dts; fA = Math.max(d / 3, fA - rem); if (contam && d < contam) fA = Math.max(fA, contam / 3 * 0.6);
      tSim += dts; if (stage === 1) stage = 2; washed = false; lastGrit = d; return;
    }
    // шлиф нимгэлэх: өндөр цэг рүү илүү даралт (тэгшлэх), гараар өнгөлөхөд шаантаг (P600/1000)
    const m0 = hm(), hand = d <= 26, w = hand ? (0.002 + 0.0004 * ((+X.p.p || 25) - 5)) : 0.0008;
    for (let i = 0; i < NC; i++) { const f = Math.max(0, 1 + (hand ? 0.6 : 4) * (h[i] - m0) / Math.max(m0, 1) + w * (wx * cx[i] + wy * cy[i]) * 10); h[i] = Math.max(0, h[i] - r * f * dts); }
    const m1 = hm(), rem = m0 - m1; fB = Math.max(d / 3, fB - rem); if (contam && d < contam) fB = Math.max(fB, contam / 3 * 0.6);
    // урагдалт: бүдүүн зүлгүүр нимгэн шлиф дээр (h < 3·d), сул элсэн чулуу шингээлтгүй, дутуу хатуурсан эпокси
    let pr = 0.25 * clamp((3 * d - m1) / (3 * d), 0, 1) * ((+X.p.p || 25) / 25) * ((+X.p.rpm || 200) > 300 ? 1.6 : 1);
    if (R0.friable && !vacDone && m1 < 250) pr += 0.6; if (undercure) pr += 0.15; pr += (1 - adhesion) * 0.2; if (m1 < 20) pr += 1.5;
    pluckF += pr * dts; while (pluckF >= 1) { pluckF -= 1; pluck++; }
    tSim += dts; washed = false; lastGrit = d; if (stage === 4) stage = 5;
    if (!lost && m1 < 20) { lost = true; X.note(`⚠️ Дундаж зузаан < 20 мкм — ширхгүүд ховхорч, шлиф үрэгдлээ (хэт нимгэлсэн)`, true); }
    if (R0.friable && !vacDone && m1 < 250 && pluck > 25 && !lost) { lost = true; X.note("⚠️ Сул элсэн чулуу вакуум шингээлтгүй тул задарч бутарлаа", true); }
    if (plotG(dts / (m1 > 150 ? 8 : 2))) X.plot(0, +tSim.toFixed(1), +Math.max(1, m1).toFixed(1));
  }
  function polishStep(dts) {
    const dia = +X.p.dia || 6, r = kp(dia * 0.5) * (+X.p.p || 25) * 1e3 * vlin() * 1e6, rem = r * dts;
    if (face() === "B") { for (let i = 0; i < NC; i++) h[i] = Math.max(0, h[i] - rem); fB = Math.max(dia / 3, fB - rem); } else fA = Math.max(dia / 3, fA - rem);
    if (contam && contam > dia) { const F0 = face(); if (F0 === "A") fA = Math.max(fA, contam / 3 * 0.5); else fB = Math.max(fB, contam / 3 * 0.5); }
    relief += dts * 0.15 * ((+X.p.p || 25) / 25) * (vlin() / 2.09); polT += dts; tSim += dts; washed = false; lastGrit = -dia;
    if (isPol() && stage === 3 || stage === 4) stage = 5;
  }
  function measure() {
    if (stage < 4 || isPol()) { micR = null; lastG = null; wedgeEst = null; return; }
    const q = qtz(); micR = Math.max(0, hm() + gss(rN) * 5);
    if (q) { lastG = [0.08, 0.5, 0.92].map((u) => hAt(u, 0.5) * q[2] * 1000 + gss(rN) * 6); wedgeEst = Math.abs(lastG[2] - lastG[0]) / (q[2] * 1000); }
    else { lastG = null; wedgeEst = null; }
  }
  function evalQ() {
    defects = []; let s = 100;
    if (!isPol()) {
      const m = hm(), wd = hmax() - hmin();
      if (stage < 5) { s -= 60; defects.push("шлиф нимгэлэгдээгүй"); }
      else { const dv = Math.abs(m - 30); if (dv > 3) { s -= Math.min(40, (dv - 3) * 2); defects.push(`зузаан ${m.toFixed(0)} мкм (30-аас ${m > 30 ? "зузаан" : "нимгэн"})`); }
        if (wd > 5) { s -= Math.min(20, (wd - 5) * 2); defects.push(`шаантаг ${wd.toFixed(0)} мкм`); } }
      if (fB > 9) { s -= 15; defects.push(`гүн зураас (≈ ${fB.toFixed(0)} мкм — зүлгүүрийн шат алгассан эсвэл P600/1000-аар дуусгаагүй)`); }
      if (fA > 12) { s -= 8; defects.push("наалтын (A) тал бүдүүн зүлгэгдсэн — завсарт зураас/бөмбөлөг"); }
      if (!covered && stage >= 5) { s -= 5; defects.push("бүрхүүл шилгүй"); }
    } else {
      if (stage < 5) { s -= 60; defects.push("өнгөлөөгүй"); }
      if (fA > 1.2) { s -= Math.min(35, (fA - 1.2) * 6); defects.push(`зураас ${fA.toFixed(1)} мкм (1 мкм алмазаар дуусгаагүй эсвэл өмнөх гэмтэл үлдсэн)`); }
      if (relief > 100) { s -= Math.min(20, (relief - 100) / 5); defects.push(`рельеф ${relief.toFixed(0)} нм (хэт удаан/зөөлөн даавуу)`); }
    }
    if (bubbles) { s -= Math.min(20, bubbles * 2); defects.push(`бөмбөлөг ${bubbles}`); }
    if (pluck) { s -= Math.min(25, pluck * 1.5); defects.push(`урагдсан ширхэг ${pluck}`); }
    if (contam) { s -= 8; defects.push("бохирдол: угаалгүй нарийн зүлгүүрт шилжсэн (тэнэмэл зураас)"); }
    if (undercure) { s -= 10; defects.push("эпокси дутуу хатуурсан"); }
    if (lost) { s = Math.min(s, 8); defects.push("шлиф үрэгдсэн"); }
    return Math.max(0, Math.round(s));
  }
  function addRow(n) { const q = qtz(); X.row([stName(), lastGrit > 0 ? `P${Object.keys(GRIT).find((k) => GRIT[k] === lastGrit)}` : lastGrit < 0 ? `алмаз ${-lastGrit} мкм` : "—", +tSim.toFixed(0), micR != null ? +micR.toFixed(0) : "—", lastG && q ? mlName(lastG[1]) : "—", n]); }
  const I = {
    title: "Чулуулгийн дээж бэлтгэл: нимгэн шлиф, өнгөлсөн шлиф бэлтгэх — зүсэх, наах, 30 мкм хүртэл зүлгэх",
    goal: "Чулуулгийн дээжээс <b>стандарт 30 мкм зузаантай шлиф</b> бэлтгэх бүрэн дарааллыг гүйцэтгэх: алмазан хөрөөгөөр зүсэх, гадаргууг шатлан зүлгэх, шилэн хавтанд эпоксиор наах, нимгэлэх, кварцын <b>интерференцийн өнгөөр зузааныг хянах</b> (Мишель-Левийн хүснэгт), бүрхүүл шил наах; хүдрийн дээжээс алмазан зуурмагаар өнгөлсөн шлиф бэлтгэх; бэлтгэлийн гажгийг (шаантаг, бөмбөлөг, урагдалт) таних.",
    kit: ["Алмазан дисктэй зүсэх хөрөө (усан хөргөлттэй), нарийн зүсэгч (cut-off)", "Зүлгүүрийн машин, SiC нунтаг/цаас 220–400–600–1000", "Халуун хавтан 60–80 °C", "Эпокси давирхай (n = 1.54), шилэн слайд 27 × 46 мм, бүрхүүл шил", "Өнгөлгөөний даавуу, алмазан зуурмаг 6–3–1 мкм", "Поляризацын микроскоп", "Микрометр"],
    theory: "<p><b>Интерференцийн өнгөөр зузаан хянах:</b> Γ = d·(n<sub>γ</sub> − n<sub>α</sub>). Кварц Δn = 0.009 → d = 30 мкм үед Γ = 270 нм (I эрэмбийн саарал-цагаан / цайвар сүрэл); 40 мкм → 360 нм шар; 50 мкм → 450 нм улбар-улаан; 60 мкм → 540 нм I эрэмбийн улаан/нил. Хээрийн жонш Δn ≈ 0.007–0.011 ойролцоо; кальцит Δn = 0.172 → өндөр эрэмбийн сувдан цагаан (зузаан хянахад тохиромжгүй).</p>" +
      "<p><b>Арилгах хурд (Престоны хууль):</b> dh/dt = k<sub>p</sub>·p·v (p — даралт, v = 2πr·n/60 — шугаман хурд). Бүдүүн ширхэг хурдан авдаг ч гүн гэмтэл үлдээнэ: <b>зураасны гүн ≈ ⅓·ширхгийн хэмжээ</b> — P220 (68 мкм) → P600 (26 мкм) → P1000 (18 мкм). Шат бүр өмнөх шатны гэмтлийн давхаргыг бүрэн авах ёстой; алгасвал гүн зураас, урагдсан ширхэг үлдэнэ.</p>" +
      "<p><b>Шаантаг:</b> даралт жигд бус бол зузаан шлифийн дагуу өөрчлөгдөж, интерференцийн өнгө нэг захаас нөгөө зах руу шилжинэ: Δd = ΔΓ/Δn.</p>" +
      "<p><b>Эпокси:</b> 60–80 °C-д 1–2 ц хатуурна (температур 10 °C-аар өсөхөд хугацаа ≈ 2 дахин богиносно); хурдан хутгавал бөмбөлөг; сул, сүвэрхэг дээжийг вакуумд (сүвийг харуулах цэнхэр) эпоксиор шингээнэ. Эпоксины n = 1.54 нь кварцын n-тэй ойролцоо тул ширхгийн хил тод бус.</p>" +
      "<p><b>Өнгөлсөн шлиф:</b> эцсийн шат 1 мкм алмаз; хатуу (пирит) ба зөөлөн (халькопирит) эрдсийн хоорондох рельефийг багасгах — удаан өнгөлвөл рельеф өснө; зураасгүйг ойсон гэрэлд шалгана.</p>",
    safety: "Хөрөөний хамгаалалтын таг, усан хөргөлт (цахиурын тоос — силикоз); нүдний шил, хамгаалалтын бээлий биш — хуруугаа дискээс хол; эпокси арьс цочроодог — бээлий, агааржуулалт; халуун хавтан.",
    steps: ["Дээжийг чиглэлийн дагуу тэмдэглэж 25 × 40 × 10 мм хавтан зүснэ", "Нэг гадаргууг 220 → 600 → 1000 зүлгүүрээр тэгшилж угаана", "Хатааж шилэн слайдад эпоксиор бөмбөлөггүй нааж хатууруулна", "Нарийн зүсэгчээр ~1 мм үлдээж зүснэ", "Кварцын интерференцийн өнгийг шалган 30 мкм хүртэл зүлгэнэ", "Бүрхүүл шил нааж шошголно (эсвэл өнгөлнө)"],
    params: [
      { k: "rock", n: "Чулуулаг", opts: Object.entries(TROCK).map(([k, v]) => [k, v.n]), v: "gr" },
      { k: "target", n: "Зорилго", opts: [["thin", "Нимгэн шлиф 30 мкм"], ["pol", "Өнгөлсөн шлиф"]], v: "thin" },
      { k: "grit", n: "Зүлгүүр (SiC)", opts: [["220", "P220 (68 мкм)"], ["400", "P400 (35 мкм)"], ["600", "P600 (26 мкм)"], ["1000", "P1000 (18 мкм)"]], v: "220" },
      { k: "p", n: "Даралт p", u: "кПа", min: 5, max: 60, step: 1, v: 25 },
      { k: "rpm", n: "Тавцангийн хурд", u: "эрг/мин", min: 50, max: 400, step: 10, v: 200 },
      { k: "T", n: "Хатууруулах температур", u: "°C", min: 20, max: 100, step: 1, v: 70 },
      { k: "mix", n: "Эпокси хутгах", opts: [["slow", "Удаан (бөмбөлөггүй)"], ["fast", "Хурдан"]], v: "slow" },
      { k: "vac", n: "Вакуум шингээлт", bool: true, v: false },
      { k: "dia", n: "Алмазан зуурмаг", opts: [["6", "6 мкм"], ["3", "3 мкм"], ["1", "1 мкм"]], v: "6" },
    ],
    actions: [
      { k: "cut", n: "Зүсэх (алмазан хөрөө)", icon: "play" }, { k: "grind", n: "Зүлгэх (дарж байх)", icon: "play", hold: true, pri: true }, { k: "wash", n: "Угаах", icon: "play" },
      { k: "glue", n: "Наах ба хатууруулах", icon: "play" }, { k: "trim", n: "~1 мм үлдээж зүсэх", icon: "play" }, { k: "check", n: "Микроскопоор шалгах (интерференцийн өнгө)", icon: "play" },
      { k: "mount", n: "Бүрхүүл шил наах", icon: "play" }, { k: "polish", n: "Өнгөлөх (дарж байх)", icon: "play", hold: true }, { k: "inspect", n: "Чанарыг үнэлэх", icon: "play" },
    ],
    chart: { x: "Зүлгэсэн хугацаа, с", y: "Зузаан, мкм (log)", type: "line", logy: true, series: [{ n: "Шлифийн дундаж зузаан" }], lines: [{ y: 30, n: "30 мкм (кварц 270 нм)", c: "#16a34a" }, { y: 20, n: "20 мкм — урагдалт", c: "#dc2626" }] },
    cols: ["Үе шат", "Зүлгүүр", "Хугацаа, с", "Зузаан, мкм", "Кварцын өнгө", "Тайлбар"],
    view: { pos: [0.3, 6.6, 14.2], target: [0.2, 1.0, -0.3] },
    reset() {
      R0 = TROCK[X.p.rock] || TROCK.gr; seed = strSeed(X.p.rock + "thin"); rN = rng(seed + 3); const rw = rng(seed + 11); wx = rw() < 0.5 ? -1 : 1; wy = (rw() - 0.5) * 0.8;
      stage = 0; tSim = 0; fA = 150; fB = 0; contam = 0; washed = true; bubbles = 0; pluck = 0; pluckF = 0; lost = false; vacDone = false; undercure = false; adhesion = 1; relief = 0; polT = 0; lastGrit = 0;
      micR = null; lastG = null; wedgeEst = null; hold = null; task = null; checked = false; covered = false; done = false; score = null; defects = []; h.fill(10000);
      chunk.material.color.copy(X.col(R0.c)); slabM.color.copy(X.col(R0.c)); moveSpec("bench"); spec.position.set(...specTo);
      if (R0.ore && X.p.target !== "pol") X.note("Сульфидын хүдэр тунгалаг бус — өнгөлсөн шлиф бэлтгэх нь зүйтэй (Зорилго → Өнгөлсөн шлиф)");
      if (R0.friable && !X.p.vac) X.note("Сүвэрхэг, сул элсэн чулуу — наахаас өмнө вакуумд эпоксиор шингээх хэрэгтэй", true);
      X.plotClear(); X.result(null); setSpecLook(); renderSec(); drawBoard();
    },
    onParam(k, v) {
      if (k === "rock" || k === "target") { I.reset(); X.clearRows(); return; }
      if (k === "grit") { const d = GRIT[v]; if (!washed && lastGrit > d) { contam = Math.max(contam, lastGrit); X.note(`⚠️ Угаалгүйгээр P${v} рүү шилжлээ — өмнөх бүдүүн ширхэг (${lastGrit} мкм) тэнэмэл зураас үлдээнэ`, true); }
        X.note(`P${v}: ширхэг ${d} мкм, гэмтлийн гүн ≈ ${(d / 3).toFixed(0)} мкм, dh/dt ≈ ${rate(d).toFixed(1)} мкм/с`); }
      if (k === "p" || k === "rpm") setS(lapCtl.scr, [`${X.p.rpm} rpm ${X.p.p} kPa`]);
    },
    onAction(k, down) {
      if ((k === "grind" || k === "polish") && !down) { if (hold !== k) return; hold = null; spin.lap = spin.pg = spin.pol = 0; renderSec(); setSpecLook(); drawBoard(); addRow(k === "grind" ? `P${X.p.grit}-аар зүлгэв` : `алмаз ${X.p.dia} мкм, рельеф ${relief.toFixed(0)} нм`); X.sync(); return; }
      if (task) { X.note("Өмнөх үйлдэл дуусаагүй байна…", true); return; }
      if (k === "grind") {
        if (!down) { hold = null; spin.lap = spin.pg = 0; renderSec(); setSpecLook(); drawBoard(); addRow(`P${X.p.grit}-аар зүлгэв`); X.sync(); return; }
        if (stage === 0) { X.note("Эхлээд дээжийг хавтанцар зүснэ", true); return; }
        if (lost) { X.note("Шлиф үрэгдсэн — шинээр эхэлнэ үү (Чулуулаг сонголт)", true); return; }
        if (covered) { X.note("Бүрхүүл шил наасан — цааш зүлгэх боломжгүй", true); return; }
        hold = "grind"; moveSpec(face() === "A" ? "lap" : "pg"); return;
      }
      if (k === "polish") {
        if (!down) { hold = null; spin.pol = 0; renderSec(); setSpecLook(); drawBoard(); addRow(`алмаз ${X.p.dia} мкм, рельеф ${relief.toFixed(0)} нм`); X.sync(); return; }
        if (isPol() ? stage < 3 : stage < 4) { X.note(isPol() ? "Эхлээд дээжийг эпоксид цутгана (Наах)" : "Өнгөлөхөөс өмнө шлифийг нимгэлнэ", true); return; }
        if (covered) { X.note("Бүрхүүл шилтэй шлифийг өнгөлөхгүй", true); return; }
        hold = "polish"; moveSpec("pol"); return;
      }
      if (down === false) return;
      if (k === "cut") {
        if (stage > 0) { X.note("Дээж аль хэдийн зүсэгдсэн", true); return; }
        moveSpec("saw"); spin.saw = 1; spray.visible = true;
        startTask("cut", 2.4, () => { stage = 1; fA = 150; tSim += 180; spin.saw = 0; spray.visible = false; X.step(0); moveSpec("bench");
          if (R0.friable && !X.p.vac) { pluck += 4; X.note("Сул элсэн чулуу хөрөөнд бутарч эхэллээ — шингээлт хэрэгтэй", true); }
          else X.note("25 × 40 × 10 мм хавтан зүсэгдлээ (хөрөөний гэмтэл ≈ 150 мкм)"); addRow("хөрөөгөөр зүссэн"); setSpecLook(); renderSec(); drawBoard(); });
      } else if (k === "wash") {
        washed = true; contam = 0; tSim += 30; X.note("Дээж ба гараа угааж өмнөх зүлгүүрийн ширхгийг арилгалаа"); if (face() === "A" && fA <= 9 && stage >= 2) X.step(1);
      } else if (k === "glue") {
        if (stage < 1) { X.note("Эхлээд хавтан зүснэ", true); return; }
        if (stage >= 3) { X.note("Аль хэдийн наасан", true); return; }
        moveSpec("hot"); hp.set(clamp((+X.p.T - 20) / 80, 0, 1));
        const Tc = +X.p.T || 70, tc = 90 * 2 ** ((70 - Tc) / 10); // мин
        startTask("glue", 3.0, () => {
          let nb = X.p.mix === "fast" ? 6 + Math.floor(rN() * 9) : Math.floor(rN() * 2); if (fA > 30) nb += 4 + Math.floor(fA / 20); if (Tc > 85) nb += 5; if (X.p.vac) { nb = Math.floor(nb / 2); vacDone = true; tSim += 1800; }
          bubbles += nb; adhesion = fA > 30 ? 0.5 : fA > 12 ? 0.8 : 1; undercure = tc > 240; tSim += Math.min(tc, 240) * 60;
          stage = 3; h.fill(9000); X.step(2); hp.set(0); moveSpec("bench");
          X.note(`${isPol() ? "Эпоксид цутгалаа" : "Шилэнд наалаа"}: ${Tc} °C-д t ≈ ${tc.toFixed(0)} мин${undercure ? " ⚠️ дутуу хатуурсан" : ""}; бөмбөлөг ${nb}${X.p.vac ? ", вакуум шингээлттэй" : ""}${Tc > 85 ? " ⚠️ хэт халалт — хагарал/бөмбөлөг" : ""}`, undercure || nb > 4);
          addRow(`эпокси ${Tc} °C, ${X.p.mix === "fast" ? "хурдан" : "удаан"} хутгасан`); setSpecLook(); renderSec(); drawBoard(); });
      } else if (k === "trim") {
        if (isPol()) { X.note("Өнгөлсөн шлифэд шаардлагагүй — шууд өнгөлнө", true); return; }
        if (stage !== 3) { X.note(stage < 3 ? "Эхлээд шилэнд наана" : "Аль хэдийн зүссэн", true); return; }
        moveSpec("pg"); spin.pg = 1;
        startTask("trim", 2.0, () => { for (let i = 0; i < NC; i++) h[i] = 1000 + 30 * (wx * cx[i] * 0.8 + wy * cy[i]) + gss(rN) * 6; fB = 120; stage = 4; tSim += 240; spin.pg = 0; X.step(3);
          X.note("Нарийн зүсэгчээр ~1 мм үлдээлээ — одоо нимгэлэгч дээр P220/400-аар бүдүүн, дараа нь P600/1000-аар гараар"); addRow("~1 мм үлдээв"); setSpecLook(); renderSec(); drawBoard(); });
      } else if (k === "check") {
        moveSpec("mic"); measure(); checked = true; renderSec(); setSpecLook(); drawBoard();
        if (stage >= 4 && !isPol()) {
          const q = qtz();
          if (q && lastG) { X.note(`Микрометр ≈ ${micR.toFixed(0)} ± 5 мкм · кварц (төв): ${mlName(lastG[1])} ≈ ${lastG[1].toFixed(0)} нм → d ≈ ${(lastG[1] / 9).toFixed(0)} мкм; шаантаг ≈ ${wedgeEst.toFixed(0)} мкм`);
            if (Math.abs(lastG[1] / 9 - 30) <= 3 && wedgeEst < 6) X.step(4); }
          else X.note(`Кварц ховор — зузааныг микрометрээр: ≈ ${micR.toFixed(0)} ± 5 мкм`);
        } else X.note(`Ойсон гэрэл: гадаргын гэмтэл ≈ ${(face() === "A" ? fA : fB).toFixed(1)} мкм${relief ? `, рельеф ${relief.toFixed(0)} нм` : ""}${contam ? " · тэнэмэл зураас" : ""}`);
        addRow("микроскопоор шалгав"); X.sync();
      } else if (k === "mount") {
        if (isPol()) { X.note("Өнгөлсөн шлифийг бүрхүүл шилгүй (ойсон гэрэлд) ашиглана", true); return; }
        if (stage < 5) { X.note("Эхлээд шлифийг 30 мкм хүртэл нимгэлнэ", true); return; }
        if (covered) return;
        moveSpec("hot"); startTask("mount", 1.6, () => { covered = true; stage = 6; if (X.p.mix === "fast") bubbles += 2 + Math.floor(rN() * 3); tSim += 1200; X.step(5); moveSpec("bench"); addRow("бүрхүүл шил наав"); setSpecLook(); renderSec(); drawBoard(); X.note("Бүрхүүл шил наалаа — шошгоно уу"); });
      } else if (k === "inspect") {
        score = evalQ(); done = true; drawBoard(); if (isPol() && stage >= 5 && fA <= 1.2) X.step(5);
        X.result(`<b>Чанарын оноо: ${score} / 100</b> — ${isPol() ? "өнгөлсөн шлиф" : "нимгэн шлиф"}, нийт ${fmtT(tSim)}.` + (isPol() ? ` Гадаргын гэмтэл ${fA.toFixed(1)} мкм, рельеф ${relief.toFixed(0)} нм.` : ` Дундаж зузаан (жинхэнэ) <b>${hm().toFixed(1)} мкм</b>, шаантаг ${(hmax() - hmin()).toFixed(1)} мкм.`) +
          (defects.length ? ` Гажиг: ${defects.join("; ")}.` : " Гажиггүй ✓") + ` <i>Кварц өөрөө «микрометр» — I эрэмбийн саарал-цагаан бол бэлэн, шар бол ~10 мкм зузаан.</i>`);
        addRow(`оноо ${score}`); X.sync();
      }
    },
    tick(dt) {
      // дээжийг станц хооронд шилжүүлэх
      const kk = 1 - Math.exp(-dt * 6); spec.position.x = lerp(spec.position.x, specTo[0], kk); spec.position.y = lerp(spec.position.y, specTo[1], kk); spec.position.z = lerp(spec.position.z, specTo[2], kk);
      const w = (+X.p.rpm || 200) / 60 * TAU;
      if (spin.saw) sawBlade.rotation.z -= dt * 40;
      if (hold === "grind") { if (face() === "A") lapW.rotation.y += dt * w; else { cup.rotation.y += dt * 30; chuck.position.z = 0.05 + Math.sin(performance.now() / 300) * 0.15; spec.position.z = specTo[2] + chuck.position.z - 0.05; } }
      if (hold === "polish") polW.rotation.y += dt * w;
      if (spin.pg) cup.rotation.y += dt * 30;
      gNeedle.rotation.z = face() === "B" && stage >= 3 ? -1.1 : 0;
      if (task) { taskT += dt; if (task.k === "cut") { carr.position.x = lerp(0.55, -0.55, clamp(taskT / task.dur, 0, 1)); spec.position.x = ST.saw[0] + carr.position.x; spray.scale.set(1, 0.8 + 0.2 * Math.sin(taskT * 40), 1); }
        if (taskT >= task.dur) { const f = task.fn; task = null; carr.position.x = 0.55; f(); X.sync(); } }
      if (hold === "grind" && !lost) { const m = face() === "B" ? hm() : 1e4; grindStep(dt * (m > 300 ? 15 : m > 150 ? 8 : 2)); if (lost) { hold = null; renderSec(); } }
      if (hold === "polish") polishStep(dt * 30);
    },
    read() {
      const d = gd(), F0 = face(), dm = F0 === "A" ? fA : fB;
      const grade = dm <= 1.5 ? "өнгөлгөөний (зураасгүй)" : dm <= 6.5 ? "нарийн (P1000)" : dm <= 9 ? "дунд (P600)" : dm <= 12 ? "P400" : "бүдүүн — гүн зураас";
      return [["Үе шат", stName()], ["Микрометр (сүүлийн)", micR != null ? micR.toFixed(0) + " ± 5" : "—", "мкм"], ["Кварцын өнгө (төв)", lastG ? `${mlName(lastG[1])}, ${lastG[1].toFixed(0)} нм` : "—"],
        ["Шаантаг (өнгөөр)", wedgeEst != null ? wedgeEst.toFixed(0) : "—", wedgeEst != null ? "мкм" : ""], ["Арилгах хурд dh/dt", hold === "polish" ? (kp((+X.p.dia || 6) * 0.5) * (+X.p.p || 25) * 1e3 * vlin() * 1e6).toFixed(2) : rate(d).toFixed(1), "мкм/с"],
        ["Гадаргын гэмтэл (" + F0 + " тал)", `${dm.toFixed(1)} мкм · ${grade}`], ["Бөмбөлөг", bubbles], ["Урагдсан ширхэг", pluck], ["Рельеф", relief ? relief.toFixed(0) : "—", relief ? "нм" : ""],
        ["Чанарын оноо", score != null ? score : "—"], ["Нийт хугацаа", fmtT(tSim)]];
    },
    busy: () => !!hold || !!task,
    snap: () => ({ stage, h: Array.from(h, (v) => +v.toFixed(2)), tSim, fA, fB, contam, washed, bubbles, pluck, lost, vacDone, undercure, adhesion, relief, polT, lastGrit, micR, lastG, wedgeEst, covered, score }),
    load(s) {
      if (!s) return; stage = +s.stage || 0; if (Array.isArray(s.h)) s.h.forEach((v, i) => (h[i] = +v)); tSim = +s.tSim || 0; fA = +s.fA; fB = +s.fB; contam = +s.contam || 0; washed = !!s.washed; bubbles = +s.bubbles || 0; pluck = +s.pluck || 0;
      lost = !!s.lost; vacDone = !!s.vacDone; undercure = !!s.undercure; adhesion = +s.adhesion || 1; relief = +s.relief || 0; polT = +s.polT || 0; lastGrit = +s.lastGrit || 0; micR = s.micR ?? null; lastG = s.lastG || null; wedgeEst = s.wedgeEst ?? null; covered = !!s.covered; score = s.score ?? null;
      setSpecLook(); renderSec(); drawBoard();
    },
    dispose() { hp.set(0); },
  };
  setS(lapCtl.scr, ["200 rpm 25 kPa"]);
  shadow(saw); shadow(lap); shadow(pg); shadow(pol); shadow(mic.g);
  return I;
};


/* ======================= strat — био-стратиграф, зүсэлт харьцуулах ======================= */
// ICS 2023 геохронологийн хуваарь (сая жил): [нэр, доод, дээд, өнгө]
const GTS = [["Камбр", 538.8, 485.4, "#7fa056"], ["Ордовик", 485.4, 443.8, "#009270"], ["Силур", 443.8, 419.2, "#b3e1b6"], ["Девон", 419.2, 358.9, "#cb8c37"], ["Карбон", 358.9, 298.9, "#67a599"], ["Перм", 298.9, 251.9, "#f04028"],
  ["Триас", 251.9, 201.4, "#812b92"], ["Юра", 201.4, 145, "#34b2c9"], ["Цэрд", 145, 66, "#7fc64e"], ["Палеоген", 66, 23.03, "#fd9a52"], ["Неоген", 23.03, 2.58, "#ffe619"], ["Дөрөвдөгч", 2.58, 0, "#f9f97f"]];
const GTE = [[0, 66, "Кайнозой"], [66, 72.1, "Маастрихт (дээд Цэрд)"], [72.1, 83.6, "Кампан (дээд Цэрд)"], [83.6, 100.5, "Сеноман–Сантон (дээд Цэрд)"], [100.5, 113, "Альб (доод Цэрд)"], [113, 145, "Неоком–Апт (доод Цэрд)"],
  [145, 163.5, "Дээд Юра"], [163.5, 174.7, "Дунд Юра"], [174.7, 201.4, "Доод Юра"], [201.4, 237, "Дээд Триас"], [237, 247.2, "Дунд Триас"], [247.2, 251.9, "Доод Триас"], [251.9, 259.5, "Лопин (дээд Перм)"], [259.5, 273, "Гуадалуп (дунд Перм)"],
  [273, 298.9, "Цисурал (доод Перм)"], [298.9, 323.2, "Пенсильван (дээд Карбон)"], [323.2, 358.9, "Миссисипи (доод Карбон)"], [358.9, 382.7, "Дээд Девон"], [382.7, 393.3, "Дунд Девон"], [393.3, 419.2, "Доод Девон"], [419.2, 443.8, "Силур"],
  [443.8, 458.4, "Дээд Ордовик"], [458.4, 470, "Дунд Ордовик"], [470, 485.4, "Доод Ордовик"], [485.4, 497, "Фуронг (дээд Камбр)"], [497, 506.5, "Мяолин (дунд Камбр)"], [506.5, 521, "Камбрын 2-р цуврал"], [521, 538.8, "Терренев (доод Камбр)"]];
const epochOf = (t) => (GTE.find((e) => t >= e[0] && t < e[1]) || GTE[GTE.length - 1])[2];
// олдвор: n — төрөл, g — бүлэг, r — [FAD, LAD] сая жил, f — m далайн / c эх газрын, s — 3D хэлбэр, d — тодорхойлох шинж
const FOS = {
  oln: { n: "Olenellus", g: "трилобит", r: [521, 509], f: "m", s: "tri", d: "хагас сар толгой, урт хацрын өргөс, маш жижиг сүүл (пигидий), ≈14 цээжний үе" },
  par: { n: "Paradoxides", g: "трилобит", r: [506, 497], f: "m", s: "tri", d: "том (≤ 40 см), урт хацрын өргөс, ≈20 цээжний үе, жижиг сүүл — дунд Камбрын чиглүүлэгч" },
  asa: { n: "Asaphus", g: "трилобит", r: [470, 458], f: "m", s: "tri", d: "гөлгөр бамбай, толгой ба сүүл ижил хэмжээтэй (изопиги), 8 цээжний үе" },
  pha: { n: "Phacops", g: "трилобит", r: [419, 383], f: "m", s: "tri", d: "шизохроал том нүд (мөхлөгт), бөмбөгөр глабель, 11 цээжний үе" },
  did: { n: "Didymograptus", g: "граптолит", r: [478, 465], f: "m", s: "grap", d: "хоёр мөчиртэй «сэрээ» хэлбэр, хар занар дээр мөнгөлөг хальс" },
  mon: { n: "Monograptus", g: "граптолит", r: [440, 411], f: "m", s: "grap", d: "нэг шулуун/муруй мөчир, нэг талдаа хөрөөн шүд (тека)" },
  fav: { n: "Favosites", g: "табулят шүрэн", r: [445, 383], f: "m", s: "tab", d: "зөгийн сархинаг шиг зургаан өнцөгт нимгэн ханатай хоолойнууд" },
  rug: { n: "Rugosa (эвэрт шүрэн)", g: "ругоз шүрэн", r: [460, 252], f: "m", s: "rug", d: "эвэр хэлбэр, хөндлөн үрчлээ, радиаль таславч — урт тархалттай, чиглүүлэгч биш" },
  spi: { n: "Spirifer", g: "брахиопод", r: [383, 318], f: "m", s: "brach", d: "далавч шиг өргөн нугасны шугам, радиаль хавирга, дунд хонхор (синус)" },
  pro: { n: "Productus", g: "брахиопод", r: [340, 260], f: "m", s: "biv", d: "гүдгэр-хонхор хавтас, өргөсний ул мөр, нугасны «чих»" },
  gon: { n: "Goniatites", g: "гониатит (аммоной)", r: [340, 320], f: "m", s: "gon", d: "бөмбөгөр, бүрхсэн спираль, зигзаг (гониатит) шугам" },
  fsw: { n: "Fusulina", g: "фузулинид", r: [315, 296], f: "m", s: "fus", d: "будаа шиг ээрүүл хэлбэрийн нүх-сүвт бичил олдвор (5–10 мм), спираль ханатай" },
  fus: { n: "Neoschwagerina", g: "фузулинид", r: [275, 260], f: "m", s: "fus", d: "бөмбөгөр-ээрүүл, нягт парахомат — дунд Пермийн чиглүүлэгч" },
  cer: { n: "Ceratites", g: "цератит (аммоной)", r: [243, 237], f: "m", s: "cer", d: "бүдүүн хавирга, зангилаа, цератит (дугуй эмээл, хөрөөн хонхор) шугам" },
  pas: { n: "Passaloteuthis", g: "белемнит", r: [190, 180], f: "m", s: "bel", d: "сум хэлбэрийн кальцитын рострум, үзүүртэй" },
  hil: { n: "Hildoceras", g: "аммонит", r: [183, 180], f: "m", s: "amm", d: "хавтгай, ховилтой хавирга, нуруун кил — Тоар" },
  per: { n: "Perisphinctes", g: "аммонит", r: [163, 152], f: "m", s: "amm", d: "задгай спираль, салаалсан нарийн хавирга — Оксфорд" },
  hop: { n: "Hoplites", g: "аммонит", r: [112, 108], f: "m", s: "amm", d: "хавирга зангилаатай, нуруун ховил — Альб" },
  ino: { n: "Inoceramus", g: "хоёр хавтаст", r: [145, 66], f: "m", s: "biv", d: "том, концентрик үрчлээт хавтас, призмэн давхарга" },
  blt: { n: "Belemnitella", g: "белемнит", r: [86, 66], f: "m", s: "bel", d: "рострумын үзүүр хурц, ховилтой — дээд Цэрд" },
  bac: { n: "Baculites", g: "аммонит (шулуун)", r: [90, 66], f: "m", s: "bac", d: "шулуун (гетероморф) хоолой, аммонит шугам" },
  psi: { n: "Psittacosaurus", g: "үлэг гүрвэл (тоть хошуут цератопс)", r: [125, 100], f: "c", s: "skull", d: "тоть шиг хошуу, хацрын эвэр; доод Цэрдийн нуурын хурдас" },
  seg: { n: "Segnosaurus", g: "үлэг гүрвэл (теризинозавр)", r: [96, 89], f: "c", s: "tooth", d: "урт муруй хумс, навч хэлбэрийн шүд — Баянширээ" },
  prc: { n: "Protoceratops", g: "үлэг гүрвэл (цератопс)", r: [75, 71], f: "c", s: "skull", d: "хүзүүний хүрээ (фрилл), хошуу — Жадохтын формац, Баянзаг" },
  vel: { n: "Velociraptor", g: "үлэг гүрвэл (дромеозавр)", r: [75, 71], f: "c", s: "tooth", d: "жижиг, хойшоо муруй хөрөөн ирмэгтэй шүд" },
  tar: { n: "Tarbosaurus", g: "үлэг гүрвэл (тираннозавр)", r: [70, 68], f: "c", s: "tooth", d: "том (≤ 10 см) банан хэлбэрийн хөрөөн шүд — Нэмэгтийн формац" },
  sau: { n: "Saurolophus", g: "үлэг гүрвэл (гадрозавр)", r: [70, 68], f: "c", s: "bone", d: "урт гуяны яс, тэвшин хошуут — Нэмэгт" },
  pcl: { n: "Paracalamites", g: "ургамал (хвощ)", r: [330, 252], f: "c", s: "plant", d: "үетэй, уртааш ховилтой иш" },
  cor: { n: "Cordaites", g: "ургамал (кордаит)", r: [320, 255], f: "c", s: "plant", d: "урт тууз хэлбэрийн, зэрэгцээ судалтай навч" },
  ruf: { n: "Rufloria", g: "ургамал (Ангарын кордаит)", r: [300, 265], f: "c", s: "plant", d: "нарийн навч, дунд ховил — Ангарын флор, Пермийн нүүрс" },
  pal: { n: "Palaeanodonta", g: "цэнгэг усны хоёр хавтаст", r: [290, 252], f: "c", s: "biv", d: "зууван, нимгэн хавтас, концентрик шугам" },
};
const FOSK = Object.keys(FOS);
// сценари: нэгжүүд доороос дээш — t [доод, дээд нас], th — дундаж зузаан (м), L — [далайн, эх газрын] литологи (давхарга бүрээр), F — олдвор, b — фацийн хил (xs > b → эх газрын)
const SCN = {
  paleo: { n: "Палеозойн далайн зүсэлт (4 зүсэлт)", U: [
    { t: [521, 506], th: 70, L: [["ss", "sh"], ["ss", "sh"]], F: ["oln"], b: 2 }, { t: [506, 485], th: 55, L: [["sh", "ls"], ["sh", "ls"]], F: ["par"], b: 2 },
    { t: [485, 444], th: 60, L: [["sh", "ls"], ["sh", "ls"]], F: ["did", "asa", "rug"], b: 2 }, { t: [444, 419], th: 50, L: [["sh", "sh"], ["ls", "ls"]], F: ["mon", "fav", "rug"], b: 0.55 },
    { t: [419, 359], th: 90, L: [["reef", "reef", "ls"], ["sh", "sh", "slt"]], F: ["fav", "pha", "rug", "spi"], b: 0.6 }, { t: [359, 299], th: 80, L: [["ls", "ls", "sh"], ["ls", "mrl", "sh"]], F: ["spi", "gon", "pro", "fsw", "rug"], b: 2 },
    { t: [299, 252], th: 70, L: [["ls", "ls"], ["ls", "sh"]], F: ["pro", "fus", "rug"], b: 2 }], unc: [470, 425], flt: 3 },
  meso: { n: "Мезозойн тив-далайн (аммонит, белемнит)", U: [
    { t: [252, 237], th: 60, L: [["ls", "sh"], ["red", "red"]], F: ["cer"], b: 0.45 }, { t: [237, 201], th: 70, L: [["sh", "slt"], ["red", "ss"]], F: [], b: 0.5 },
    { t: [201, 174], th: 60, L: [["sh", "sh"], ["ss", "slt"]], F: ["pas", "hil"], b: 0.6 }, { t: [174, 145], th: 55, L: [["ls", "ls"], ["ss", "coal"]], F: ["per"], b: 0.7 },
    { t: [145, 100], th: 65, L: [["ss", "sh"], ["cg", "ss"]], F: ["hop", "ino"], b: 0.5 }, { t: [100, 66], th: 70, L: [["mrl", "ls", "mrl"], ["red", "ss", "red"]], F: ["blt", "bac", "ino", "tar"], b: 0.55 }], unc: [228, 185], flt: 3 },
  gobi: { n: "Говийн дээд Цэрд (үлэг гүрвэлийн давхарга)", U: [
    { t: [125, 100], th: 70, L: [["sh", "cly"], ["sh", "cly"]], F: ["psi"], b: 2 }, { t: [100, 86], th: 55, L: [["ss", "cg"], ["ss", "cg"]], F: ["seg"], b: 2 },
    { t: [86, 72], th: 60, L: [["red", "red"], ["ss", "red"]], F: ["prc", "vel"], b: 0.6 }, { t: [72, 70], th: 30, L: [["red"], ["ss"]], F: ["vel", "prc"], b: 0.6 },
    { t: [70, 66], th: 55, L: [["ss", "cg"], ["ss", "cg"]], F: ["tar", "sau"], b: 2 }], unc: [99, 84], flt: 2 },
  coal: { n: "Нүүрсний сав газар (тэмдэгт давхарга, хагарал)", U: [
    { t: [330, 299], th: 60, L: [["cg", "ss"], ["cg", "ss"]], F: ["pcl"], b: 2 }, { t: [299, 273], th: 60, L: [["ss", "sh"], ["ss", "sh"]], F: ["cor", "ruf", "pal"], b: 2 },
    { t: [273, 262], th: 45, L: [["sh", "coal", "sh"], ["sh", "sh", "slt"]], F: ["cor", "ruf", "pal"], b: 0.65, tuff: 265 }, { t: [262, 252], th: 45, L: [["coal", "ss"], ["slt", "ss"]], F: ["pcl", "pal", "cor"], b: 0.65 },
    { t: [125, 100], th: 50, L: [["sh", "cly"], ["sh", "cly"]], F: ["psi"], b: 2 }], unc: [290, 270], flt: 2 },
};
function stratBuild(key, nS, cx, seed) {
  const S = SCN[key] || SCN.paleo, R = rng(seed), secs = [];
  for (let s = 0; s < nS; s++) {
    const xs = nS > 1 ? s / (nS - 1) : 0.5, beds = [];
    S.U.forEach((u, ui) => {
      const fac = cx.facies && xs > u.b ? 1 : 0, L = u.L[fac], nb = L.length, dur = u.t[0] - u.t[1];
      const thU = u.th * (1 + 0.35 * (xs - 0.5) * (ui % 2 ? 1 : -1)) * (0.9 + 0.2 * R());
      for (let k = 0; k < nb; k++) {
        const tb = u.t[0] - dur * k / nb, tt = u.t[0] - dur * (k + 1) / nb;
        if (u.tuff && u.tuff <= tb && u.tuff > tt) { // тэмдэгт туфийн давхарга — цагийн шугам
          beds.push({ u: ui, lith: L[k], tb, tt: u.tuff + 0.4, th: thU / nb * (tb - u.tuff) / (tb - tt), fac });
          beds.push({ u: ui, lith: "tuff", tb: u.tuff + 0.4, tt: u.tuff, th: 3.5, fac, marker: true });
          beds.push({ u: ui, lith: L[k], tb: u.tuff, tt, th: thU / nb * (u.tuff - tt) / (tb - tt), fac });
        } else beds.push({ u: ui, lith: L[k], tb, tt, th: thU / nb, fac });
      }
    });
    // үл нийцэл: далай-эх газрын захын зүсэлтүүдэд (xs ≥ 0.5) хугацааны интервал элэгдсэн
    let out = beds;
    if (cx.unc && xs >= 0.5) { const [a, b] = S.unc; out = []; beds.forEach((bd) => { if (bd.tt >= a || bd.tb <= b) out.push(bd); else if (bd.tb > a && bd.tt < a) out.push(Object.assign({}, bd, { tt: a, th: bd.th * (bd.tb - a) / (bd.tb - bd.tt) })); else if (bd.tb > b && bd.tt < b) out.push(Object.assign({}, bd, { tb: b, th: bd.th * (b - bd.tt) / (bd.tb - bd.tt) })); });
    }
    // олдвор байршуулах: насны интервал давхцсан, фацид тохирсон (эх газрын хурдсанд аммонитгүй)
    out.forEach((bd, bi) => {
      bd.fos = []; if (bd.marker) return;
      const U = S.U[bd.u], cand = U.F.filter((k) => FOS[k].r[0] > bd.tt && FOS[k].r[1] < bd.tb && (FOS[k].f === "m" ? bd.fac === 0 && bd.lith !== "red" && bd.lith !== "coal" : bd.fac === 1 || key === "gobi" || key === "coal"));
      const n = Math.min(cand.length, 1 + Math.floor(R() * 3)); const pool = cand.slice(); for (let i = 0; i < n; i++) bd.fos.push({ k: pool.splice(Math.floor(R() * pool.length), 1)[0], rew: false });
    });
    secs.push({ xs, beds: out });
  }
  // хагарлын давталт: нэг зүсэлтэд 2 давхарга дахин гарна (урвуу хагарал)
  if (cx.fault && nS >= 3) { const s = secs[1], i0 = Math.max(1, Math.floor(s.beds.length * 0.45)); const rep = s.beds.slice(i0 - 2, i0).map((b) => Object.assign({}, b, { fos: b.fos.map((f) => Object.assign({}, f)), rep: true, hiatus: 0 }));
    rep[0].fault = true; s.beds.splice(i0, 0, ...rep); s.faultAt = i0; }
  // дахин хуримтлагдсан (reworked) олдвор: залуу давхаргад хуучин олдвор — урхи
  if (cx.rew) { const s = secs[nS - 1], cands = s.beds.filter((b) => !b.marker && b.u >= 2); if (cands.length) { const bd = cands[Math.floor(R() * cands.length)], old = S.U.slice(0, Math.max(1, bd.u - 1)).flatMap((u) => u.F).filter((k) => FOS[k].r[1] > bd.tb + 5);
    if (old.length) bd.fos.push({ k: old[Math.floor(R() * old.length)], rew: true }); } }
  secs.forEach((s) => { for (let i = 1; i < s.beds.length; i++) { const gp = s.beds[i - 1].tt - s.beds[i].tb; if (gp > 1 && !s.beds[i].rep) s.beds[i].hiatus = gp; } let z = 0; s.beds.forEach((b) => { b.z0 = z; z += b.th; b.z1 = z; }); s.H = z; });
  return { S, secs };
}
// 3D олдвор: хэлбэр бүрийн параметрт загвар (хугархай бол хэсэгчлэн)
function sutureTex(kind) {
  const [cv, c] = canvas(512, 128); c.fillStyle = "#cdb48c"; c.fillRect(0, 0, 512, 128); c.strokeStyle = "rgba(70,45,20,.85)"; c.lineWidth = 2;
  for (let k = 1; k < 18; k++) { const x0 = k * 512 / 18; c.beginPath();
    for (let y = 0; y <= 128; y += 2) { const t = y / 128 * TAU * 2; const dx = kind === "gon" ? (Math.abs(((y / 16) % 2) - 1) - 0.5) * 12 : kind === "cer" ? (Math.sin(t) > 0 ? 7 * Math.sin(t) : 7 * Math.sin(t) + 2 * Math.sin(t * 9)) : 6 * Math.sin(t) + 3 * Math.sin(t * 5) + 1.6 * Math.sin(t * 13); y ? c.lineTo(x0 + dx, y) : c.moveTo(x0 + dx, y); } c.stroke(); }
  return ctex(cv);
}
function chipTex(kind, n) {
  const [cv, c] = canvas(256, 192); c.fillStyle = kind === "plant" ? "#3b3a37" : "#2b2f36"; c.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${h2(i, 1, 4) * 0.06})`; c.fillRect(h2(i, 2, 4) * 256, h2(i, 3, 4) * 192, 2, 2); }
  c.strokeStyle = "#cfd6dd"; c.fillStyle = "#cfd6dd"; c.lineWidth = 2.4;
  if (kind === "grap") { const two = n === "Didymograptus"; [two ? -1 : 0, two ? 1 : null].forEach((sg) => { if (sg == null) return; c.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30, x = 128 + (two ? sg * t * 105 : -100 + t * 200), y = two ? 40 + t * t * 110 : 96 + Math.sin(t * 3) * 25; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    for (let i = 1; i < 30; i += 2) { const t = i / 30, x = 128 + (two ? sg * t * 105 : -100 + t * 200), y = two ? 40 + t * t * 110 : 96 + Math.sin(t * 3) * 25; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y - 7); c.lineTo(x + 8, y); c.fill(); } }); }
  else if (kind === "plant") { c.strokeStyle = "#8aa070"; c.fillStyle = "rgba(120,140,95,.55)";
    if (n === "Paracalamites") { c.fillRect(30, 70, 200, 46); c.strokeStyle = "rgba(40,50,30,.8)"; for (let y = 74; y < 116; y += 5) { c.beginPath(); c.moveTo(30, y); c.lineTo(230, y); c.stroke(); } for (let x = 60; x < 230; x += 48) { c.lineWidth = 4; c.beginPath(); c.moveTo(x, 68); c.lineTo(x, 118); c.stroke(); c.lineWidth = 2; } }
    else { for (let k = 0; k < (n === "Rufloria" ? 3 : 2); k++) { const y0 = 50 + k * 45; c.beginPath(); c.ellipse(128, y0, 112, n === "Rufloria" ? 10 : 18, -0.08, 0, TAU); c.fill(); c.strokeStyle = "rgba(40,50,30,.7)"; c.lineWidth = 1; for (let d = -14; d <= 14; d += 4) { c.beginPath(); c.moveTo(22, y0 + d * 0.6); c.lineTo(234, y0 + d * 0.6 - 18); c.stroke(); } } } }
  return ctex(cv);
}
function fossilMesh(X, k, broken) {
  const F0 = FOS[k], g = new T.Group(), sh = F0.s, umax = broken ? 0.62 : 1, bone = "#d9c7a3", shell = "#cdb48c";
  if (sh === "amm" || sh === "gon" || sh === "cer") {
    const W = sh === "gon" ? 3.2 : sh === "cer" ? 2.2 : 2.0, b = Math.log(W) / TAU, turns = 3.3, a = 0.3 / Math.exp(b * turns * TAU), ribs = sh === "cer" ? 9 : k === "per" ? 34 : 24, inv = sh === "gon" ? 0.62 : 0.42;
    const geo = paramGeo((u, v, o) => { const th = u * umax * turns * TAU, R = a * Math.exp(b * th), r = R * inv * (1 + (sh === "gon" ? 0 : 0.05 * Math.sin(th * ribs)) + (sh === "cer" ? 0.12 * Math.max(0, Math.sin(th * ribs)) * Math.max(0, Math.cos(v * TAU)) : 0)), ph = v * TAU;
      o[0] = (R + r * Math.cos(ph)) * Math.cos(th); o[2] = (R + r * Math.cos(ph)) * Math.sin(th); o[1] = r * Math.sin(ph) * (sh === "gon" ? 0.95 : 0.65); }, 220, 18);
    const m = new T.Mesh(geo, own(X, "#ffffff", { map: sutureTex(sh), r: 0.6 })); m.position.y = 0.12; g.add(m);
  } else if (sh === "bac") {
    const geo = paramGeo((u, v, o) => { const y = u * umax * 0.7, r = 0.035 + 0.04 * u * umax, ph = v * TAU, rr = r * (1 + 0.06 * Math.sin(y * 90)); o[0] = rr * Math.cos(ph); o[2] = rr * Math.sin(ph) * 0.8; o[1] = y; }, 60, 16);
    const m = new T.Mesh(geo, own(X, "#ffffff", { map: sutureTex("amm"), r: 0.6 })); m.rotation.z = Math.PI / 2; m.position.set(0.35, 0.08, 0); g.add(m);
  } else if (sh === "bel") {
    const m = X.lathe([[0.001, 0], [0.035, 0.05], [0.06, 0.18], [0.065, 0.45], [0.055, 0.55], [0.001, 0.58]].map(([r, y]) => [r, y * (broken ? 0.6 : 1)]), "#a0673a", { r: 0.35 }); m.rotation.z = Math.PI / 2; m.position.set(0.29, 0.07, 0); g.add(m);
  } else if (sh === "tri") {
    const sp = { oln: [14, 0.9, 0.12], par: [19, 1.15, 0.18], asa: [8, 0.8, 0.0], pha: [11, 0.85, 0.0] }[k] || [11, 0.9, 0], L = 0.5 * sp[1], body = own(X, "#6b5a48", { r: 0.7 }), ax = own(X, "#7a6754", { r: 0.6 });
    { const ce = new T.Mesh(new T.SphereGeometry(0.15, 24, 12, 0, Math.PI, 0, Math.PI / 2), body); ce.scale.set(1.25, 0.6, 0.9); ce.rotation.y = Math.PI / 2; ce.position.set(0, 0.03, -L * 0.36); g.add(ce);
      const gl = X.sphere(0.05, ax); gl.scale.set(0.8, 0.8, 1.3); gl.position.set(0, 0.06, -L * 0.42); g.add(gl);
      if (k === "pha") [-1, 1].forEach((s) => { const e = X.sphere(0.035, "#3f342a", { seg: 12 }); e.position.set(s * 0.085, 0.07, -L * 0.4); g.add(e); });
      if (sp[2]) [-1, 1].forEach((s) => { const c = X.cyl(0.001, 0.018, sp[2] + 0.12, body); c.rotation.x = Math.PI / 2 + 0.1; c.rotation.z = s * 0.25; c.position.set(s * 0.16, 0.02, -L * 0.36); g.add(c); }); }
    const nSeg = broken ? Math.ceil(sp[0] * 0.55) : sp[0];
    for (let i = 0; i < nSeg; i++) { const z = -L * 0.3 + (i + 0.5) * (L * 0.55 / sp[0]), w = 0.3 * (1 - i / sp[0] * 0.45); const s = X.rbox(w, 0.04, L * 0.55 / sp[0] * 0.9, 0.012, body); s.position.set(0, 0.0, z); g.add(s); const a = X.rbox(0.07, 0.06, L * 0.55 / sp[0] * 0.9, 0.02, ax); a.position.set(0, 0.0, z); g.add(a); }
    if (!broken) { const py = new T.Mesh(new T.SphereGeometry(k === "asa" ? 0.14 : 0.06, 20, 10, 0, Math.PI, 0, Math.PI / 2), body); py.scale.set(1.2, 0.5, 0.9); py.rotation.y = -Math.PI / 2; py.position.set(0, 0.01, L * 0.26); g.add(py); }
    g.position.y = 0.02;
  } else if (sh === "grap" || sh === "plant") {
    const chip = new T.Mesh(new T.BoxGeometry(0.55, 0.04, 0.4), [own(X, "#30343a"), own(X, "#30343a"), own(X, "#ffffff", { map: chipTex(sh, F0.n), r: 0.8 }), own(X, "#30343a"), own(X, "#30343a"), own(X, "#30343a")]); chip.position.y = 0.02; if (broken) chip.scale.x = 0.6; g.add(chip);
  } else if (sh === "tab") {
    const m = X.mat("#cfc4a6", { r: 0.8 }); let n = 0; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { if (Math.abs(q + r) > 2 || (broken && q > 0)) continue; const c = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.12 + h2(q, r, 3) * 0.06, 6, 1, true), m); c.position.set((q + r / 2) * 0.085, 0.07, r * 0.074); g.add(c); n++; }
    const base = X.cyl(0.2, 0.22, 0.04, "#b8ab8a", { seg: 18 }); if (broken) base.scale.x = 0.6; g.add(base);
  } else if (sh === "rug") {
    const geo = paramGeo((u, v, o) => { const t = u * umax, R = 0.01 + 0.085 * t * (1 + 0.04 * Math.sin(t * 60)), ph = v * TAU, cxv = 0.25 * (1 - Math.cos(t * 1.2)); o[0] = cxv + R * Math.cos(ph); o[2] = R * Math.sin(ph); o[1] = t * 0.45; }, 60, 20);
    const m = new T.Mesh(geo, own(X, "#c8b089", { r: 0.75, side: true })); m.rotation.z = Math.PI / 2; m.position.set(0.22, 0.09, 0); g.add(m);
  } else if (sh === "brach" || sh === "biv") {
    const wing = sh === "brach" ? 1.6 : k === "ino" ? 1.1 : 0.9, rad = sh === "brach";
    [1, -1].forEach((sd) => { if (broken && sd < 0) return; const geo = paramGeo((u, v, o) => { const a = (u - 0.5) * Math.PI * (sh === "brach" ? 0.95 : 0.8), r = v * 0.22, x = Math.sin(a) * r * wing, z = -Math.cos(a) * r + 0.1, rib = rad ? 0.006 * Math.cos(a * 26) * v : 0.006 * Math.sin(v * 55); o[0] = x; o[2] = z; o[1] = sd * ((0.09 * (1 - v * v) * Math.cos(a * 0.9)) * (sd > 0 ? 1 : (k === "pro" ? -0.6 : 0.6)) + rib) * (sd > 0 ? 1 : 1); }, 40, 20);
      const m = new T.Mesh(geo, own(X, k === "pro" ? "#b59a74" : shell, { r: 0.7, side: true })); m.position.y = 0.06; g.add(m); });
    if (k === "pro" && !broken) for (let i = 0; i < 8; i++) { const sp = X.cyl(0.004, 0.004, 0.08, "#9c8664"); sp.position.set(-0.15 + i * 0.04, 0.1, 0.05 + (i % 3) * 0.04); sp.rotation.x = 0.8; g.add(sp); }
  } else if (sh === "fus") {
    const m = X.lathe(Array.from({ length: 13 }, (_, i) => { const y = i / 12; return [Math.max(0.002, 0.06 * Math.sin(Math.PI * y) ** (k === "fus" ? 0.6 : 0.85)), y * 0.3]; }), shell, { r: 0.6 }); m.rotation.z = Math.PI / 2; m.position.set(0.15, 0.06, 0); if (broken) m.scale.y = 0.6; g.add(m);
    for (let i = 1; i < 7; i++) { const r = new T.Mesh(new T.TorusGeometry(0.06 * Math.sin(Math.PI * i / 7) ** 0.7, 0.003, 4, 24), X.mat("#9c8462")); r.rotation.y = Math.PI / 2; r.position.set(0.15 - i * 0.3 / 7, 0.06, 0); if (!broken || i > 3) g.add(r); }
  } else if (sh === "skull") {
    const sn = X.lathe([[0.001, 0], [0.05, 0.05], [0.08, 0.2], [0.1, 0.32], [0.001, 0.36]], bone, { r: 0.7 }); sn.rotation.z = Math.PI / 2; sn.position.set(0.18, 0.1, 0); g.add(sn);
    const cr = X.sphere(0.12, bone); cr.scale.set(1, 0.9, 0.8); cr.position.set(-0.05, 0.12, 0); g.add(cr);
    const beak = X.cyl(0.001, 0.04, 0.12, "#bda988"); beak.rotation.z = Math.PI / 2 + 0.3; beak.position.set(0.3, 0.06, 0); g.add(beak);
    if (k === "prc" && !broken) { const fr = new T.Mesh(new T.CircleGeometry(0.22, 24, -Math.PI / 2, Math.PI), own(X, bone, { side: true, r: 0.8 })); fr.rotation.y = Math.PI / 2; fr.rotation.z = 0.5; fr.position.set(-0.14, 0.2, 0); g.add(fr); }
    [-1, 1].forEach((s) => { const e = X.sphere(0.03, "#3b2f24", { seg: 10 }); e.position.set(0.02, 0.15, s * 0.08); g.add(e); });
  } else if (sh === "tooth") {
    const big = k === "tar" ? 1 : k === "seg" ? 0.9 : 0.45, geo = paramGeo((u, v, o) => { const t = u * umax, R = 0.06 * big * (1 - t) + 0.002, ph = v * TAU, cxv = 0.12 * big * t * t; o[0] = cxv + R * Math.cos(ph) * 0.65; o[2] = R * Math.sin(ph); o[1] = t * 0.4 * big; }, 40, 16);
    const m = new T.Mesh(geo, own(X, k === "seg" ? "#3d3328" : "#6b4f33", { r: 0.4 })); m.rotation.z = Math.PI / 2; m.position.set(0.2 * big, 0.05, 0); g.add(m);
  } else if (sh === "bone") {
    const m = X.lathe([[0.065, 0], [0.04, 0.08], [0.03, 0.3], [0.045, 0.5], [0.06, 0.56], [0.001, 0.6]].map(([r, y]) => [r, y * (broken ? 0.6 : 1)]), bone, { r: 0.8 }); m.rotation.z = Math.PI / 2; m.position.set(0.3, 0.06, 0); g.add(m);
  }
  return g;
}
GL.strat = (X) => {
  const CX = -1.3, CZ = -0.4, CW = 0.9, CHMAX = 3.8;
  /* ---- 3D: тавцан, олдворын тавиур, геохронологийн самбар, томруулагч, HCl ---- */
  const colG = new T.Group(); X.add(colG, 0, 0, 0);
  const plinth = X.rbox(7.4, 0.12, 1.4, 0.04, "#475569", { r: 0.6 }); X.add(plinth, CX, 0, CZ);
  const tr = tray(X, 2.4, 1.3); X.add(tr, 3.4, 0, 1.7); X.tag(tr, "Олдворын тавиур — давхаргаас авсан дээж");
  const specG = new T.Group(); specG.scale.setScalar(1.6); X.add(specG, 3.4, 0.1, 1.7);
  const lens = new T.Group(); X.add(lens, 5.0, 0, 1.0, -0.5);
  const lr = new T.Mesh(new T.TorusGeometry(0.2, 0.025, 8, 32), X.mat("#1f2937", { m: 0.5 })); lr.rotation.x = Math.PI / 2; lr.position.y = 0.32; lens.add(lr);
  const lg_ = X.cyl(0.19, 0.19, 0.02, X.glass()); lg_.position.y = 0.31; lens.add(lg_); const lh = X.cyl(0.03, 0.03, 0.4, "#111827"); lh.rotation.z = Math.PI / 2; lh.position.set(0.4, 0.32, 0); lens.add(lh);
  X.tag(lens, "Гар томруулагч 10×");
  const hcl = X.bottle({ label: "HCl 10 %", amber: false, h: 0.6, r: 0.16, cap: "#dc2626" }); X.add(hcl, 5.4, 0, 2.2); X.tag(hcl, "HCl 10 % — кальцит (шохойн чулуу, олдворын хавтас) исгэлэнгүй хөөсөрнө");
  const cal = new T.Group(); X.add(cal, 1.8, 0, 2.3, 0.3); cal.add(X.box(0.6, 0.02, 0.08, "#cbd5e1", { m: 0.85 })); const cj = X.box(0.03, 0.02, 0.2, "#94a3b8", { m: 0.85 }); cj.position.x = -0.28; cal.add(cj); X.tag(cal, "Штангенциркуль");
  const bd = board(X, 5.4, 2.4, { px: 1300, y: 1.15 }); X.add(bd.g, 4.4, 0, -2.2, -0.45); X.tag(bd.g, "Геохронологийн хуваарь ба тархалтын хүрээний хүснэгт");
  const hl = new T.Mesh(new T.BoxGeometry(1, 1, 1), basic(X, { c: "#f59e0b", op: 0.35 })); hl.renderOrder = 4; colG.add(hl);
  const hlA = new T.Mesh(new T.BoxGeometry(1, 1, 1), basic(X, { c: "#0ea5e9", op: 0.35 })); hlA.renderOrder = 4; hlA.visible = false; colG.add(hlA);
  const tieM = [], ties = []; for (let i = 0; i < 24; i++) { const m = new T.Mesh(rod(X, 0.018, "#f59e0b").geometry, own(X, "#f59e0b", { r: 0.4 })); m.visible = false; colG.add(m); tieM.push(m); }
  const ov = X.overlay({ title: "Давхарга ба олдвор (10× томруулагч)", w: 300, h: 250 });
  const lblSpec = X.label("", [3.4, 1.2, 1.7], { cls: "big" });
  /* ---- төлөв ---- */
  let D = null, seed = 1, cols = [], kz = 1, ids = {}, ages = {}, marks = {}, curF = null, tieA = null, revealed = false, idOk = 0, idN = 0, spin = 0, rngS = rng(1), lastScore = null;
  const nSec = () => clamp(+X.p.n || 4, 3, 5);
  const cxs = () => ({ unc: !!X.p.unc, facies: !!X.p.fac, fault: !!X.p.flt, rew: !!X.p.rew });
  const secX = (s) => CX + (s - (nSec() - 1) / 2) * 1.7;
  const selSB = () => { const s = clamp((+X.p.sec || 1) - 1, 0, D.secs.length - 1), b = clamp((+X.p.bed || 1) - 1, 0, D.secs[s].beds.length - 1); return [s, b]; };
  const key = (s, b) => s + ":" + b;
  function colTex(sec, s) {
    const [cv, c] = canvas(192, 768), k = 768 / sec.H;
    sec.beds.forEach((b, bi) => { const y = 768 - b.z1 * k, h = Math.max(2, b.th * k); lithoPat(c, b.lith, 0, y, 192, h, 0.9); c.strokeStyle = "rgba(15,23,42,.8)"; c.lineWidth = b.hiatus && revealed ? 4 : 1.4; if (b.hiatus && revealed) c.setLineDash([10, 6]);
      c.beginPath(); c.moveTo(0, y + h); c.lineTo(192, y + h); c.stroke(); c.setLineDash([]);
      b.fos.forEach((f, i) => { const fx = 26 + i * 44, fy = y + h / 2; c.fillStyle = "rgba(255,251,235,.95)"; c.beginPath(); c.arc(fx, fy, 12, 0, TAU); c.fill(); c.strokeStyle = f.rew && revealed ? "#dc2626" : "#7c2d12"; c.lineWidth = 2.2; c.stroke();
        txt(c, { tri: "Т", grap: "Г", tab: "Ш", rug: "Ш", brach: "Б", biv: "Х", gon: "@", cer: "@", amm: "@", bac: "@", bel: "▼", fus: "ф", skull: "Ү", tooth: "Ү", bone: "Ү", plant: "У" }[FOS[f.k].s] || "?", fx, fy + 1, { f: F(14, 800), c: "#7c2d12", a: "center" }); });
      if (revealed) { const gt = GTS.find((p) => (b.tb + b.tt) / 2 <= p[1] && (b.tb + b.tt) / 2 > p[2]); c.fillStyle = gt ? gt[3] : "#999"; c.fillRect(176, y, 16, h); }
      const m = marks[key(s, bi)]; if (m) { c.strokeStyle = m === "unc" ? "#dc2626" : "#7c3aed"; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= 192; x += 12) c.lineTo(x, y + h + (x / 12 % 2 ? -4 : 4)); c.stroke(); }
    });
    return ctex(cv);
  }
  function buildCols() {
    cols.forEach((c) => kill(c.g)); cols = [];
    const Hm = Math.max(...D.secs.map((s) => s.H)); kz = CHMAX / Hm;
    D.secs.forEach((sec, s) => {
      const g = new T.Group(); g.position.set(secX(s), 0.12, CZ); colG.add(g);
      sec.beds.forEach((b) => { const m = X.box(CW, Math.max(0.004, b.th * kz), 0.55, X.mat(LITH[b.lith]?.c || "#999", { r: 0.85 })); m.position.y = b.z0 * kz; g.add(m); });
      const face = new T.Mesh(new T.PlaneGeometry(CW, sec.H * kz), own(X, "#ffffff", { map: colTex(sec, s), r: 0.8 })); face.position.set(0, sec.H * kz / 2, 0.276); g.add(face);
      const lb = X.text(`Зүсэлт ${s + 1}`, { w: 0.8, size: 44, color: "#0f172a", bg: "#fef3c7" }); lb.position.set(0, -0.0, 0.42); lb.rotation.x = -0.9; lb.position.y = 0.05; g.add(lb);
      X.tag(face, `Зүсэлт ${s + 1}: ${sec.beds.length} давхарга, ${sec.H.toFixed(0)} м — давхаргыг «Зүсэлт», «Давхарга» гулсуураар сонгоно`); cols.push({ g, face });
    });
    shadow(colG);
  }
  function refreshTex(s) { const c = cols[s]; if (!c) return; c.face.material.map?.dispose(); c.face.material.map = colTex(D.secs[s], s); c.face.material.needsUpdate = true; }
  function placeHL() { const [s, b] = selSB(), bd_ = D.secs[s].beds[b]; hl.scale.set(CW + 0.08, Math.max(0.02, bd_.th * kz) + 0.02, 0.62); hl.position.set(secX(s), bedY(s, b), CZ); }
  const bedY = (s, b) => 0.12 + (D.secs[s].beds[b].z0 + D.secs[s].beds[b].th / 2) * kz;
  function drawTies() {
    tieM.forEach((m) => (m.visible = false));
    const list = ties.slice(); if (revealed) { // жинхэнэ цагийн шугам: зэргэлдээ зүсэлтийн ижил насны давхарга
      for (let s = 0; s + 1 < D.secs.length; s++) D.secs[s].beds.forEach((b, i) => { if (b.marker || b.rep) return; const j = D.secs[s + 1].beds.findIndex((c) => !c.rep && c.u === b.u && Math.abs(c.tb - b.tb) < 0.5); if (j >= 0 && i % 2 === 0) list.push({ a: [s, i], b: [s + 1, j], truth: true }); }); }
    list.slice(0, tieM.length).forEach((t, i) => { const m = tieM[i], [sa, ba] = t.a, [sb, bb] = t.b, xa = secX(sa) + (sb > sa ? CW / 2 : -CW / 2), xb = secX(sb) + (sb > sa ? -CW / 2 : CW / 2);
      seg(m, xa, bedY(sa, ba), CZ + 0.29, xb, bedY(sb, bb), CZ + 0.29); m.visible = true; m.material.color.copy(X.col(t.truth ? "#16a34a" : revealed ? (t.ok ? "#16a34a" : "#dc2626") : "#f59e0b")); m.material.opacity = t.truth ? 0.6 : 1; m.material.transparent = !!t.truth; });
  }
  // насны хязгаар: тархалтын хүрээний огтлолцол (Оппелийн бүс); хоосон бол хамгийн хуучин LAD-тайг «дахин хуримтлагдсан» гэж үзнэ
  function bracket(list) {
    let L = list.slice(), rew = [];
    for (;;) { const hi = Math.min(...L.map((k) => FOS[k].r[0])), lo = Math.max(...L.map((k) => FOS[k].r[1])); if (hi > lo || L.length <= 1) return { hi, lo, rew, ok: hi > lo };
      const o = L.reduce((a, k) => (FOS[k].r[1] > FOS[a].r[1] ? k : a), L[0]); rew.push(o); L = L.filter((k) => k !== o); }
  }
  function bedIds(s, b) { return D.secs[s].beds[b].fos.map((f, i) => ids[key(s, b) + ":" + i]).filter(Boolean); }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, [s, b] = selSB(), bd_ = D.secs[s].beds[b]; c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    lithoPat(c, bd_.lith, 10, 10, 90, 70, 1); c.strokeStyle = "#334155"; c.strokeRect(10, 10, 90, 70);
    txt(c, `Зүсэлт ${s + 1} · давхарга ${b + 1}`, 110, 18, { f: F(13, 800) }); txt(c, LITH[bd_.lith]?.n || bd_.lith, 110, 38, { f: F(12, 700), c: "#334155" });
    txt(c, `Зузаан ${bd_.th.toFixed(1)} м · ${bd_.z0.toFixed(0)}–${bd_.z1.toFixed(0)} м`, 110, 56, { f: F(11.5, 600), c: "#475569" });
    if (["ls", "reef", "mrl", "dol"].includes(bd_.lith)) txt(c, bd_.lith === "dol" ? "HCl: нунтагт л хөөсөрнө" : "HCl: хөөсөрнө (кальцит)", 110, 74, { f: F(11, 700), c: "#0369a1" });
    txt(c, "Олдвор:", 10, 98, { f: F(12.5, 800) });
    if (!bd_.fos.length) txt(c, bd_.marker ? "тэмдэгт туфийн давхарга — олдворгүй, цагийн шугам" : "олдворгүй (хоосон давхарга)", 70, 98, { f: F(11.5, 600), c: "#64748b" });
    bd_.fos.forEach((f, i) => { const id = ids[key(s, b) + ":" + i]; txt(c, `${i + 1}. ${id ? FOS[id].n + (revealed ? (id === f.k ? " ✓" : ` ✗ (${FOS[f.k].n})`) : "") : "тодорхойлоогүй"}${revealed && f.rew ? " — дахин хуримтлагдсан!" : ""}`, 20, 118 + i * 17, { f: F(11.5, 700), c: id ? "#0f172a" : "#94a3b8" }); });
    // тархалтын хүрээ (давхаргын)
    const L = bedIds(s, b), y0 = 178, x0 = 10, w = W - 20; c.fillStyle = "#f8fafc"; c.fillRect(x0, y0 - 8, w, H - y0 + 4);
    if (L.length) { const br = bracket(L), t0 = Math.max(...L.map((k) => FOS[k].r[0])) + 5, t1 = Math.min(...L.map((k) => FOS[k].r[1])) - 5, X_ = (t) => x0 + (t0 - t) / (t0 - t1) * w;
      if (br.ok) { c.fillStyle = "rgba(245,158,11,.3)"; c.fillRect(X_(br.hi), y0 - 8, X_(br.lo) - X_(br.hi), H - y0 + 4); }
      L.forEach((k, i) => { c.fillStyle = br.rew.includes(k) ? "#dc2626" : "#2563eb"; c.fillRect(X_(FOS[k].r[0]), y0 + i * 12, Math.max(2, X_(FOS[k].r[1]) - X_(FOS[k].r[0])), 8); txt(c, FOS[k].n, X_(FOS[k].r[1]) + 3, y0 + i * 12 + 4, { f: F(9.5, 700), c: "#334155" }); });
      txt(c, `${t0.toFixed(0)}`, x0, H - 6, { f: F(9.5, 700), c: "#64748b" }); txt(c, `${t1.toFixed(0)} сая жил`, x0 + w, H - 6, { f: F(9.5, 700), c: "#64748b", a: "right" });
    } else txt(c, "Тархалтын хүрээ: олдвор тодорхойлсны дараа", x0, y0 + 10, { f: F(11, 600), c: "#94a3b8" });
  }
  function drawBoard() {
    const [s, b] = selSB(), aB = ages[key(s, b)];
    bd.scr.set((c, W, H) => {
      txt(c, "Геохронологийн хуваарь (ICS 2023) ба тархалтын хүрээ", 24, 32, { f: F(30, 800) });
      const all = D.S.U, t0 = Math.ceil(all[0].t[0] / 10) * 10 + 10, t1 = Math.max(0, Math.floor(all[all.length - 1].t[1] / 10) * 10 - 10), x0 = 40, w = W - 80, X_ = (t) => x0 + (t0 - t) / (t0 - t1) * w;
      GTS.forEach(([n, a, bb, col]) => { if (bb > t0 || a < t1) return; const xa = X_(Math.min(a, t0)), xb = X_(Math.max(bb, t1)); c.fillStyle = col; c.fillRect(xa, 62, xb - xa, 44); c.strokeStyle = "#fff"; c.strokeRect(xa, 62, xb - xa, 44); if (xb - xa > 60) txt(c, n, (xa + xb) / 2, 84, { f: F(20, 800), a: "center", c: "#0f172a" }); });
      ticks(t1, t0, 8).forEach((t) => { c.fillStyle = "#334155"; c.fillRect(X_(t), 106, 1.5, 8); txt(c, String(t), X_(t), 124, { f: F(16, 700), a: "center", c: "#334155" }); });
      const used = [...new Set(Object.values(ids))].sort((a, b2) => FOS[b2].r[0] - FOS[a].r[0]);
      if (aB) { c.fillStyle = "rgba(245,158,11,.25)"; c.fillRect(X_(aB[0]), 136, X_(aB[1]) - X_(aB[0]), H - 150); }
      used.slice(0, 16).forEach((k, i) => { const y = 146 + i * ((H - 170) / Math.max(8, used.length)), hh = Math.min(16, (H - 170) / Math.max(8, used.length) - 4); c.fillStyle = FOS[k].f === "m" ? "#2563eb" : "#b45309"; c.fillRect(X_(Math.min(FOS[k].r[0], t0)), y, Math.max(3, X_(Math.max(FOS[k].r[1], t1)) - X_(Math.min(FOS[k].r[0], t0))), hh);
        txt(c, `${FOS[k].n} (${FOS[k].r[0]}–${FOS[k].r[1]})`, X_(Math.max(FOS[k].r[1], t1)) + 6, y + hh / 2, { f: F(15, 700), c: "#0f172a" }); });
      if (!used.length) txt(c, "Тодорхойлсон олдворын тархалт энд зурагдана (цэнхэр — далайн, хүрэн — эх газрын)", x0, 170, { f: F(18, 600), c: "#64748b" });
      txt(c, "← эртний                                                 сая жил                                                 залуу →", W / 2, H - 14, { f: F(15, 700), a: "center", c: "#64748b" });
    });
  }
  function showSpec() {
    emptyG(specG); if (!curF) { setL(lblSpec, ""); return; }
    const [s, b, i] = curF, f = D.secs[s].beds[b].fos[i]; const m = fossilMesh(X, f.k, X.p.pres === "brk" || f.rew); specG.add(m); shadow(specG);
    setL(lblSpec, `Олдвор ${i + 1}/${D.secs[s].beds[b].fos.length} (З${s + 1}-Д${b + 1})`);
  }
  function plotAD(s) { const pts = []; D.secs[s].beds.forEach((b, bi) => { const a = ages[key(s, bi)]; if (a) pts.push([(a[0] + a[1]) / 2, (b.z0 + b.z1) / 2]); }); pts.sort((p, q) => p[1] - q[1]); X.plotSet(s, pts.map((p) => [+p[0].toFixed(1), +p[1].toFixed(1)])); }
  function sedRate(s) { const pts = []; D.secs[s].beds.forEach((b, bi) => { const a = ages[key(s, bi)]; if (a && !b.rep) pts.push([(a[0] + a[1]) / 2, (b.z0 + b.z1) / 2]); }); if (pts.length < 2) return null; const f = X.linfit(pts); return f ? -f.a : null; }
  function hiatusAt(s, b) { if (b < 1) return null; const a1 = ages[key(s, b - 1)], a2 = ages[key(s, b)]; if (!a1 || !a2) return null; return a1[1] - a2[0]; }
  const I = {
    title: "Палеонтологи, стратиграф: чиглүүлэгч олдвороор давхаргын нас тогтоох, зүсэлтүүдийг харьцуулах, үл нийцэл таних",
    goal: "Хэд хэдэн зүсэлт/цооногийн давхаргаас олдсон <b>макро олдворуудыг</b> (трилобит, брахиопод, аммонит, белемнит, шүрэн, граптолит, фузулинид, үлэг гүрвэл) таньж тархалтын хүрээний хүснэгтээр <b>давхаргын геологийн насыг</b> тогтоох; литологи, тэмдэгт давхарга, биозоноор зүсэлтүүдийг <b>харьцуулан холбож</b> (корреляц) фацийн өөрчлөлт, <b>үл нийцэл</b>, хагарлын давталтыг илрүүлэх; хуримтлалын хурд, хроностратиграфийн хүснэгт гаргах.",
    kit: ["Олдворын цуглуулга (3D загвар), гар томруулагч 10×, штангенциркуль", "Олдвор тодорхойлох түлхүүр, тархалтын хүрээний хүснэгт", "Стратиграфийн баганын хуудас, геохронологийн шатлал", "HCl 10 %", "Зүсэлтийн зураг, цооногийн керн"],
    theory: "<p><b>Зарчмууд:</b> давхрагын дараалал (superposition — доод нь эртний), анхдагч хэвтээ байдал, огтлолцол (огтолсон нь залуу), агуулагдах (хэлтэрхий нь эх чулуулгаасаа залуу биш), амьтны дараалал (У. Смит) — олдворын бүрдэл цаг хугацаанд давтагдахгүй.</p>" +
      "<p><b>Чиглүүлэгч олдвор:</b> тархалтын хугацаа богино, газар зүйн тархалт өргөн, элбэг, танихад хялбар. Жишээ (сая жил): трилобит Камбр–Перм (521–252; <i>Paradoxides</i> — дунд Камбр), граптолит Ордовик–Силур (<i>Monograptus</i> — Силур), ругоз шүрэн Ордовик–Перм, табулят <i>Favosites</i> Силур–Девон, брахиопод <i>Spirifer</i> Девон–Карбон, <i>Productus</i> Карбон–Перм, фузулинид дээд Карбон–Перм, гониатит Девон–Перм, цератит Триас, аммонит ба белемнит Юра–Цэрд (201–66), <i>Inoceramus</i> Цэрд. Монголд: <i>Protoceratops</i> — Жадохтын формац (Баянзаг, Кампан ~75–71), <i>Tarbosaurus</i> — Нэмэгтийн формац (Маастрихт ~70).</p>" +
      "<p><b>Давхцсан тархалтын бүс (Оппелийн бүс):</b> давхаргын нас = олдвор бүрийн тархалтын хүрээний огтлолцол [max(LAD), min(FAD)]. Огтлолцол хоосон бол нэг олдвор нь <b>дахин хуримтлагдсан</b> (хуучин давхаргаас элэгдэж орсон) — давхарга хамгийн залуу олдвороосоо эртний байж чадахгүй.</p>" +
      "<p><b>Корреляцийн төрөл:</b> лито- (ижил чулуулаг), био- (ижил биозон), хроно- (ижил цаг: туф, нүүрсний давхарга — цагийн шугам). Фацийн хил <b>диахрон</b> (Вальтерийн хууль): ижил чулуулаг өөр өөр насных байж болно.</p>" +
      "<p><b>Үл нийцэл:</b> өнцгийн, параллель (дисконформ — биозон алга), нонконформ (магмын/хувирмал дээр). <b>Хуримтлалын хурд</b> = зузаан/Δt (м/сая жил; нягтралыг тооцоогүй). Нас–гүний графикт налуу = хурд, босоо үсрэлт = тасалдал. Монгол: Таван толгойн Пермийн нүүрс, Девоны хадны шохойн чулуу, Говийн дээд Цэрдийн улаан өнгөт хурдас.</p>",
    safety: "Хээрийн зүсэлтэд хадны нуралт, чулуу унахаас малгай; алх, цүүцээр ажиллахдаа нүдний шил; HCl — бээлий; олдворыг хууль бусаар цуглуулж, гадагш гаргахыг хориглоно (Соёлын өвийг хамгаалах тухай хууль).",
    steps: ["Зүсэлт бүрийн литологийн баганыг уншина", "Давхарга бүрээс олдсон олдворыг түлхүүрээр таньж бүлэг, төрлийг тогтооно", "Тархалтын хүрээний давхцлаар давхаргын насны хязгаарыг тодорхойлно", "Тэмдэгт давхарга, биозоноор зүсэлтүүдийг шугамаар холбоно", "Дутуу биозон, өнцгийн зөрүүгээр үл нийцлийг тэмдэглэнэ", "Хроностратиграфийн хүснэгт байгуулж хуримтлалын хурдыг тооцоолно"],
    params: [
      { k: "scn", n: "Сценари", opts: Object.entries(SCN).map(([k, v]) => [k, v.n]), v: "paleo" },
      { k: "n", n: "Зүсэлтийн тоо", min: 3, max: 5, step: 1, v: 4 },
      { k: "pres", n: "Олдворын хадгалалт", opts: [["good", "Сайн"], ["brk", "Хугархай"]], v: "good" },
      { k: "unc", n: "Нууц: үл нийцэл", bool: true, v: true }, { k: "fac", n: "Нууц: фацийн өөрчлөлт", bool: true, v: true },
      { k: "flt", n: "Нууц: хагарлын давталт", bool: true, v: false }, { k: "rew", n: "Нууц: дахин хуримтлагдсан олдвор", bool: true, v: true },
      { k: "sec", n: "Зүсэлт", min: 1, max: 5, step: 1, v: 1 }, { k: "bed", n: "Давхарга (доороос)", min: 1, max: 20, step: 1, v: 1 },
      { k: "fid", n: "Олдворыг тодорхойлох", opts: [["", "— сонгох —"], ...FOSK.map((k) => [k, `${FOS[k].n} — ${FOS[k].g}`])], v: "" },
      { k: "mt", n: "Тэмдэглэх төрөл", opts: [["unc", "Үл нийцэл (давхаргын ёроолд)"], ["flt", "Хагарал (давталт)"], ["clr", "Арилгах"]], v: "unc" },
    ],
    actions: [{ k: "exam", n: "Олдвор шинжих (дараагийнх)", icon: "play", pri: true }, { k: "age", n: "Давхаргад нас оноох", icon: "play" }, { k: "tie", n: "Корреляцийн шугам (A ↔ B)", icon: "play" },
      { k: "mark", n: "Үл нийцэл/хагарал тэмдэглэх", icon: "play" }, { k: "check", n: "Шалгах", icon: "play" }, { k: "reveal", n: "Үнэнийг харуулах", icon: "play" }],
    chart: { x: "Нас, сая жил", y: "Зүсэлтийн өндөр (ёроолоос), м", type: "both", series: [{ n: "Зүсэлт 1" }, { n: "Зүсэлт 2" }, { n: "Зүсэлт 3" }, { n: "Зүсэлт 4" }, { n: "Зүсэлт 5" }] },
    cols: ["Зүсэлт", "Давхарга", "Литологи", "Олдвор", "Тархалт, сая жил", "Тогтоосон нас"],
    view: { pos: [0.9, 4.9, 12.2], target: [0.9, 1.7, -0.4] },
    reset() {
      seed = strSeed(X.p.scn + "strat" + nSec() + JSON.stringify(cxs())); D = stratBuild(X.p.scn, nSec(), cxs(), seed); rngS = rng(seed + 9);
      ids = {}; ages = {}; marks = {}; ties.length = 0; curF = null; tieA = null; revealed = false; idOk = 0; idN = 0; lastScore = null; hlA.visible = false;
      if (+X.p.sec > nSec()) X.setParam("sec", nSec());
      buildCols(); placeHL(); drawTies(); showSpec(); drawOv(); drawBoard(); X.plotClear(); X.result(null);
    },
    onParam(k, v) {
      if (["scn", "n", "pres", "unc", "fac", "flt", "rew"].includes(k)) { I.reset(); X.clearRows(); return; }
      if (k === "sec" || k === "bed") { const [s, b] = selSB(); if (k === "sec" && +X.p.bed > D.secs[s].beds.length) X.setParam("bed", D.secs[s].beds.length); placeHL(); drawOv(); drawBoard(); X.step(0); return; }
      if (k === "fid") { if (!curF || !v) { if (v) X.note("Эхлээд «Олдвор шинжих» дарж дээж авна уу", true); return; }
        const [s, b, i] = curF, kk = key(s, b) + ":" + i, f = D.secs[s].beds[b].fos[i], first = !ids[kk]; ids[kk] = v; if (first) { idN++; if (v === f.k) idOk++; }
        X.note(`${FOS[v].n} (${FOS[v].g}): ${FOS[v].r[0]}–${FOS[v].r[1]} сая жил`); X.step(1); drawOv(); drawBoard(); }
    },
    onAction(k) {
      const [s, b] = selSB(), bd_ = D.secs[s].beds[b];
      if (k === "exam") {
        if (!bd_.fos.length) { X.note(bd_.marker ? "Туфийн давхарга — олдворгүй, гэхдээ хроностратиграфийн шугам" : "Энэ давхаргаас олдвор олдсонгүй", true); curF = null; showSpec(); return; }
        const i = curF && curF[0] === s && curF[1] === b ? (curF[2] + 1) % bd_.fos.length : 0; curF = [s, b, i]; showSpec(); spin = 0;
        const f = bd_.fos[i]; X.note(`Шинж: ${FOS[f.k].d}${f.rew && X.p.pres !== "brk" ? " · элэгдсэн, өнгөлөгдсөн гадаргуутай" : ""}`); X.setParam("fid", ids[key(s, b) + ":" + i] || ""); X.step(1);
      } else if (k === "age") {
        const L = bedIds(s, b); if (!L.length) { X.note("Энэ давхаргын олдворыг эхлээд тодорхойлно уу", true); return; }
        const br = bracket(L); if (!br.ok && br.rew.length === L.length) { X.note("Нас тогтоох боломжгүй", true); return; }
        ages[key(s, b)] = [br.hi, br.lo]; X.step(2);
        X.row([s + 1, b + 1, LITH[bd_.lith]?.n || bd_.lith, L.map((q) => FOS[q].n).join(", "), L.map((q) => `${FOS[q].r[0]}–${FOS[q].r[1]}`).join("; "), `${br.hi.toFixed(0)}–${br.lo.toFixed(0)} (${epochOf((br.hi + br.lo) / 2)})`]);
        X.note(`Давхаргын нас ${br.hi.toFixed(0)}–${br.lo.toFixed(0)} сая жил — ${epochOf((br.hi + br.lo) / 2)}${br.rew.length ? ` · ⚠️ ${br.rew.map((q) => FOS[q].n).join(", ")}-ийн тархалт давхцахгүй — дахин хуримтлагдсан гэж үзэв` : ""}`, br.rew.length > 0);
        plotAD(s); drawOv(); drawBoard(); if (Object.keys(ages).length >= 6) X.step(5);
      } else if (k === "tie") {
        if (!tieA) { tieA = [s, b]; hlA.visible = true; hlA.scale.copy(hl.scale); hlA.position.copy(hl.position); X.note(`A = зүсэлт ${s + 1}, давхарга ${b + 1} — одоо B давхаргыг (өөр зүсэлтээс) сонгоод дахин дарна уу`); return; }
        if (tieA[0] === s) { X.note("B давхарга өөр зүсэлтэд байх ёстой", true); return; }
        const A = D.secs[tieA[0]].beds[tieA[1]], ov_ = Math.min(A.tb, bd_.tb) - Math.max(A.tt, bd_.tt), ok = ov_ > 0.5 * Math.min(A.tb - A.tt, bd_.tb - bd_.tt) || (A.marker && bd_.marker);
        ties.push({ a: tieA, b: [s, b], ok }); tieA = null; hlA.visible = false; drawTies(); X.step(3);
        X.note(`Корреляцийн шугам №${ties.length}${A.lith === bd_.lith ? " (литологиор ижил)" : ""}${A.marker && bd_.marker ? " — туф: цагийн шугам" : ""}`);
      } else if (k === "mark") {
        const t = X.p.mt, kk = key(s, b); if (t === "clr") delete marks[kk]; else marks[kk] = t; refreshTex(s); X.step(4);
        const hz = hiatusAt(s, b); X.note(t === "clr" ? "Тэмдэглэгээг арилгав" : `${t === "unc" ? "Үл нийцэл" : "Хагарал"}: зүсэлт ${s + 1}, давхарга ${b + 1}-ийн ёроолд${hz != null && hz > 0 ? ` — тасалдал ≥ ${hz.toFixed(0)} сая жил` : ""}`);
      } else if (k === "check") {
        let aOk = 0, aN = 0; Object.entries(ages).forEach(([kk, a]) => { const [s2, b2] = kk.split(":").map(Number), bb = D.secs[s2].beds[b2]; aN++; if (a[0] >= bb.tt - 0.5 && a[1] <= bb.tb + 0.5) aOk++; });
        const tOk = ties.filter((t) => t.ok).length; let mOk = 0, mN = 0, mMiss = 0;
        D.secs.forEach((sec, s2) => sec.beds.forEach((bb, b2) => { const m = marks[key(s2, b2)], tru = bb.fault ? "flt" : bb.hiatus > 3 ? "unc" : null; if (m) { mN++; if (m === tru) mOk++; } else if (tru) mMiss++; }));
        const sc = Math.round(100 * (0.3 * (idN ? idOk / idN : 0) + 0.3 * (aN ? aOk / aN : 0) + 0.25 * (ties.length ? tOk / ties.length : 0) + 0.15 * ((mOk + 0.001) / (mN + mMiss + 0.001)))); lastScore = sc;
        drawTies(); X.result(`<b>Оноо ${sc} / 100.</b> Олдвор таних: ${idOk}/${idN}; нас оноолт: ${aOk}/${aN} зөв; корреляц: ${tOk}/${ties.length} зөв; үл нийцэл/хагарал: ${mOk}/${mN} зөв тэмдэглэсэн, ${mMiss} илрээгүй.` + (ties.some((t) => !t.ok) ? " ⚠️ Зарим шугам ижил чулуулгийг холбосон ч нас нь өөр — фацийн хил диахрон." : "") + " <i>Чулуулгийн төрөл давтагддаг, олдворын бүрдэл давтагддаггүй.</i>");
      } else if (k === "reveal") {
        revealed = true; D.secs.forEach((_, s2) => refreshTex(s2)); drawTies(); drawOv();
        const hz = []; D.secs.forEach((sec, s2) => sec.beds.forEach((bb, b2) => { if (bb.hiatus > 3) hz.push(`З${s2 + 1}-Д${b2 + 1}: ${bb.hiatus.toFixed(0)} сая жил`); if (bb.fault) hz.push(`З${s2 + 1}-Д${b2 + 1}: хагарлын давталт`); }));
        const rw = []; D.secs.forEach((sec, s2) => sec.beds.forEach((bb, b2) => bb.fos.forEach((f) => f.rew && rw.push(`${FOS[f.k].n} (З${s2 + 1}-Д${b2 + 1})`))));
        X.result(`<b>Жинхэнэ хүрээ:</b> ногоон шугам — цагийн корреляц, баганын баруун зурвас — үе (ICS өнгө). Тасалдал/хагарал: ${hz.join("; ") || "байхгүй"}. Дахин хуримтлагдсан олдвор: ${rw.join(", ") || "байхгүй"}.`);
      }
      X.sync();
    },
    tick(dt) { spin += dt; specG.rotation.y = spin * 0.6; },
    read() {
      const [s, b] = selSB(), bd_ = D.secs[s].beds[b], a = ages[key(s, b)], hz = hiatusAt(s, b), r = sedRate(s);
      return [["Олдвор таних зөв", idN ? `${idOk}/${idN} (${(idOk / idN * 100).toFixed(0)} %)` : "—"], ["Сонгосон давхарга", `З${s + 1}-Д${b + 1}: ${LITH[bd_.lith]?.n || bd_.lith}`],
        ["Насны хязгаар", a ? `${a[0].toFixed(0)}–${a[1].toFixed(0)} сая жил` : "—"], ["Үе/шат", a ? epochOf((a[0] + a[1]) / 2) : "—"],
        ["Корреляц (шугам)", ties.length ? `${ties.length}${lastScore != null || revealed ? ` · зөв ${ties.filter((t) => t.ok).length}` : ""}` : "—"],
        ["Илэрсэн тасалдал (ёроолд)", hz != null && hz > 0.5 ? hz.toFixed(0) : "—", hz != null && hz > 0.5 ? "сая жил" : ""], ["Хуримтлалын хурд", r != null && r > 0 ? r.toFixed(1) : "—", r != null && r > 0 ? "м/сая жил" : ""],
        ["Олдвор (тавиур дээр)", curF ? (ids[key(curF[0], curF[1]) + ":" + curF[2]] ? FOS[ids[key(curF[0], curF[1]) + ":" + curF[2]]].n : "тодорхойлоогүй") : "—"]];
    },
    busy: () => false,
    snap: () => ({ ids, ages, marks, ties, curF, revealed, idOk, idN }),
    load(st) { if (!st) return; ids = st.ids || {}; ages = st.ages || {}; marks = st.marks || {}; ties.length = 0; (st.ties || []).forEach((t) => ties.push(t)); curF = st.curF || null; revealed = !!st.revealed; idOk = +st.idOk || 0; idN = +st.idN || 0;
      D.secs.forEach((_, s) => { refreshTex(s); plotAD(s); }); drawTies(); showSpec(); drawOv(); drawBoard(); },
  };
  return I;
};


/* ======================= map — геологийн зураглал, зүсэлт ======================= */
// marching squares: grid (n+1)² утга, (i,j) → газрын (x, y) координат fx(i), fy(j); level бүрээр хэрчмүүд
function msq(G, n, levels, fx, fy) {
  const out = [];
  for (const c of levels) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = G[j * (n + 1) + i], b = G[j * (n + 1) + i + 1], d = G[(j + 1) * (n + 1) + i], e = G[(j + 1) * (n + 1) + i + 1];
    if (!Number.isFinite(a + b + d + e)) continue;
    const P = [], ed = (v1, v2, x1, y1, x2, y2) => { if ((v1 - c) * (v2 - c) < 0) { const t = (c - v1) / (v2 - v1); P.push([lerp(x1, x2, t), lerp(y1, y2, t)]); } };
    ed(a, b, i, j, i + 1, j); ed(b, e, i + 1, j, i + 1, j + 1); ed(e, d, i + 1, j + 1, i, j + 1); ed(d, a, i, j + 1, i, j);
    for (let k = 0; k + 1 < P.length; k += 2) out.push([fx(P[k][0]), fy(P[k][1]), fx(P[k + 1][0]), fy(P[k + 1][1]), c]);
  }
  return out;
}
const MU = [["ls", "Шохойн чулуу (D₃)", "#7fa8c9"], ["sh", "Аргиллит (C₁)", "#9aa58f"], ["ss", "Элсэн чулуу — тэмдэгт давхарга (C₁)", "#f2cf5b"], ["slt", "Алевролит (C₂)", "#c6b38e"],
  ["cg", "Конгломерат (P₁)", "#e39b5b"], ["red", "Улаан өнгөт хурдас (P₂)", "#c8714f"], ["cg", "Суурь конгломерат (K₂, үл нийцлийн дээд)", "#b9a6d6"], ["cly", "Шавар, элс (K₂)", "#e8dfc4"]];
const MAPS = { mono: "Моноклин (нэг чиглэлд уналттай)", hor: "Хэвтээ", vert: "Босоо", anti: "Антиклин", syn: "Синклин", plunge: "Живсэн атираа (антиклин, 15°)", fault: "Хэвийн хагарал", unc: "Үл нийцэл (өнцгийн)", hid: "Нууц (санамсаргүй) бүтэц" };
GL.map = (X) => {
  const BX = 0.4, BZ = 0.1, SC = 0.006, VE = 1.5, ZB = 900, Y0 = 0.14, DECL = 3, CI = 20; // 1000 м → 6 дм, босоо ×1.5; соронзон хазайлт +3° (жишээ)
  const sx = (x) => BX + (x - 500) * SC, sz = (y) => BZ - (y - 500) * SC, sy = (z) => Y0 + (z - ZB) * SC * VE;
  /* ---- 3D: рельефийн блок ---- */
  const ped = X.rbox(6.4, Y0, 6.4, 0.04, "#334155", { r: 0.6 }); X.add(ped, BX, 0, BZ);
  const NT = 96, tGeo = hfGeo(NT, NT, 6, 6), [mcv, mcx] = canvas(512, 512), mTex = ctex(mcv);
  const terr = new T.Mesh(tGeo, own(X, "#ffffff", { map: mTex, r: 0.85 })); X.add(terr, BX, 0, BZ); X.tag(terr, "Рельефийн макет 1:10 000 (1 км × 1 км, босоо ×1.5) — гаршууд өнгөөр");
  const sides = [0, 1, 2, 3].map(() => { const g = new T.PlaneGeometry(1, 1, 64, 1), [cv, c] = canvas(512, 256), m = new T.Mesh(g, own(X, "#ffffff", { map: ctex(cv), r: 0.85, side: true })); X.add(m, 0, 0, 0); return { g, cv, c, m }; });
  const curtG = new T.PlaneGeometry(1, 1), [ccv, ccx] = canvas(384, 160), cTex = ctex(ccv);
  const curt = new T.Mesh(curtG, new T.MeshStandardMaterial({ map: cTex, transparent: true, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.8 })); curt.visible = false; X.add(curt, 0, 0, 0); X.tag(curt, "Геологийн зүсэлт A–B (жинхэнэ бүтэц)");
  const scSurf = new T.Mesh(hfGeo(48, 48, 6, 6), own(X, "#f2cf5b", { op: 0.32, side: true })); scSurf.visible = false; X.add(scSurf, BX, 0, BZ);
  const scLines = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: X.col("#b45309") })); scLines.visible = false; X.add(scLines, 0, 0, 0);
  X.tag(scSurf, "Тэмдэгт давхаргын улны гадаргуу ба стратоизогипс (20 м)");
  // уулын луужин (Брантон)
  const cmp = new T.Group(); X.add(cmp, 0, 0, 0); cmp.visible = false;
  const cBody = X.rbox(0.42, 0.06, 0.34, 0.03, "#5b6b3a", { r: 0.5 }); cmp.add(cBody);
  const [rcv, rc] = canvas(256, 256); rc.fillStyle = "#f8fafc"; rc.fillRect(0, 0, 256, 256); rc.translate(128, 128); rc.strokeStyle = "#0f172a";
  for (let a = 0; a < 360; a += 5) { const r = a % 30 ? 112 : 100; rc.lineWidth = a % 30 ? 1 : 2.2; rc.beginPath(); rc.moveTo(Math.sin(a * D2R) * r, -Math.cos(a * D2R) * r); rc.lineTo(Math.sin(a * D2R) * 122, -Math.cos(a * D2R) * 122); rc.stroke(); }
  rc.font = F(22, 800); rc.fillStyle = "#0f172a"; rc.textAlign = "center"; rc.textBaseline = "middle"; ["N", "E", "S", "W"].forEach((s, i) => rc.fillText(s, Math.sin(i * Math.PI / 2) * 82, -Math.cos(i * Math.PI / 2) * 82));
  const dial = new T.Mesh(new T.CircleGeometry(0.14, 32), own(X, "#ffffff", { map: ctex(rcv), r: 0.4 })); dial.rotation.x = -Math.PI / 2; dial.position.set(-0.02, 0.062, 0); cmp.add(dial);
  const needle = new T.Group(); needle.position.set(-0.02, 0.07, 0); cmp.add(needle);
  const nN = X.box(0.012, 0.006, 0.12, "#dc2626"); nN.position.z = -0.06; needle.add(nN); const nS = X.box(0.012, 0.006, 0.12, "#e5e7eb"); nS.position.z = 0.06; needle.add(nS);
  const clino = X.box(0.2, 0.004, 0.01, "#1d4ed8"); clino.position.set(-0.02, 0.075, 0); cmp.add(clino);
  const lid = X.box(0.4, 0.015, 0.3, "#5b6b3a"); lid.position.set(0, 0.06, -0.17); lid.rotation.x = -1.9; cmp.add(lid);
  const mir = new T.Mesh(new T.PlaneGeometry(0.34, 0.24), own(X, "#cbd5e1", { m: 0.9, r: 0.08 })); mir.position.set(0, 0.076, -0.17); mir.rotation.x = -1.9 + Math.PI / 2; cmp.add(mir);
  X.tag(cmp, "Уулын луужин (Брантон) клинометртэй — давхаргын гадаргуу дээр тавьж хэмжинэ");
  // зүсэлтийн A, B тэмдэг, гарш (станц)
  const pA = X.cyl(0.04, 0.04, 0.5, "#dc2626"), pB = X.cyl(0.04, 0.04, 0.5, "#dc2626"); X.add(pA, 0, 0, 0); X.add(pB, 0, 0, 0);
  const tA = X.text("A", { w: 0.3, size: 60, color: "#dc2626" }), tB = X.text("B", { w: 0.3, size: 60, color: "#dc2626" }); X.add(tA, 0, 0, 0); X.add(tB, 0, 0, 0);
  const stG = new T.Group(); X.add(stG, 0, 0, 0);
  const lg = board(X, 2.6, 2.4, { px: 700, y: 0.9 }); X.add(lg.g, 5.6, 0, -1.4, -0.55); X.tag(lg.g, "Зургийн тайлбар (легенд), насны дараалал");
  const hammer = new T.Group(); X.add(hammer, 4.5, 0, 2.6, 0.6); const hh = X.cyl(0.035, 0.035, 0.9, "#7c4a1e"); hh.rotation.z = Math.PI / 2; hh.position.set(0, 0.05, 0); hammer.add(hh); const hd = X.box(0.12, 0.1, 0.32, "#475569", { m: 0.7 }); hd.position.set(0.45, 0, 0); hammer.add(hd); X.tag(hammer, "Геологийн алх");
  const gps = X.rbox(0.25, 0.08, 0.45, 0.04, "#f59e0b"); X.add(gps, 5.3, 0, 2.9, -0.3); X.tag(gps, "GPS — гаршийн координат (X, Y, H)");
  const ovM = X.overlay({ title: "Геологийн зураг (дээрээс), 1:10 000", w: 270, h: 270 }), ovS = X.overlay({ title: "Геологийн зүсэлт A–B", w: 300, h: 150 });
  /* ---- төлөв ---- */
  let seed = 1, rN = rng(1), st = "mono", phi = 40, dip = 25, th = 60, thr = 0, terrK = "valley", nrm = [0, 0, 1], flt = null, stations = [], meas = [], curSt = -1, mAnim = 0, mTarget = [0, 0];
  let did = { tp: false, sc: false, tr: 0, sec: false, chk: false }, tp = null, trDots = [], dirty = true, rev = false;
  const MN = 256, Zg = new Float32Array(MN * MN), Ug = new Uint8Array(MN * MN), gB = gateT(5);
  const topo = (x, y) => { const n = fbm(x / 230, y / 230, 7, 4) - 0.5;
    if (terrK === "valley") { const xv = 500 + 70 * Math.sin(y / 260), d = x - xv; return 1060 - 0.07 * (y - 500) + 175 * (1 - Math.exp(-((d / 270) ** 2))) + 22 * n; }
    if (terrK === "hills") return 1045 + 140 * Math.exp(-((x - 290) ** 2 + (y - 640) ** 2) / 230 ** 2) + 125 * Math.exp(-((x - 720) ** 2 + (y - 300) ** 2) / 210 ** 2) + 30 * n;
    const u = ((x - 500) - (y - 500)) / Math.SQRT2, v = ((x - 500) + (y - 500)) / Math.SQRT2, e = Math.exp(-((u / 240) ** 2)); return 1040 + 210 * e - 35 * e * (0.5 + 0.5 * Math.cos(v / 70)) + 18 * n; };
  const dEff = () => st === "hor" ? 0 : st === "vert" ? 90 : dip;
  const isFold = () => st === "anti" || st === "syn" || st === "plunge";
  // давхаргын байрлалын функц S(x,y,z) (м, перпендикуляр зай тэмдэгт давхаргын улаас)
  function Sf(x, y, z) {
    if (isFold()) { const a = phi * D2R, u = (x - 500) * Math.cos(a) - (y - 500) * Math.sin(a), v = (x - 500) * Math.sin(a) + (y - 500) * Math.cos(a), L = 120, tg = Math.tan(clamp(dip, 1, 80) * D2R), sg = st === "syn" ? 1 : -1;
      const zs = 1100 + sg * L * tg * Math.log(Math.cosh(u / L)) - (st === "plunge" ? v * Math.tan(15 * D2R) : 0), sl = tg * Math.tanh(u / L); return (z - zs) / Math.sqrt(1 + sl * sl); }
    return nrm[0] * (x - 500) + nrm[1] * (y - 500) + nrm[2] * (z - 1100);
  }
  const fSide = (x, y, z) => flt ? flt.n[0] * (x - flt.p[0]) + flt.n[1] * (y - flt.p[1]) + flt.n[2] * (z - 1100) : -1;
  const zu = (x, y) => 1125 + 10 * (fbm(x / 160, y / 160, 3, 3) - 0.5);
  function unitAt(x, y, z) {
    if (st === "unc" && z > zu(x, y)) return z - zu(x, y) < 16 ? 6 : 7;
    const S = Sf(x, y, fSide(x, y, z) > 0 ? z + thr : z);
    return S < -80 ? 0 : S < 0 ? 1 : S < th ? 2 : S < th + 70 ? 3 : S < th + 130 ? 4 : 5;
  }
  // тэмдэгт давхаргын ул (S = 0) өндөр — босоо шугамын дагуу доороос хайна
  function zContact(x, y, which, zt) { const B = [2, 3, 1][which]; let prev = unitAt(x, y, ZB); for (let z = ZB + 4; z <= zt; z += 4) { const u = unitAt(x, y, z); if (prev < B && u >= B && u <= 5) { let a = z - 4, b = z; for (let k = 0; k < 8; k++) { const m = (a + b) / 2, um = unitAt(x, y, m); if (um >= B && um <= 5) b = m; else a = m; } return (a + b) / 2; } prev = u; } return null; }
  function zsPlane(x, y) { // стратоизогипс: S = 0 гадаргуугийн өндөр (хагарлаар шилжүүлсэн)
    let z; if (isFold()) { const a = phi * D2R, u = (x - 500) * Math.cos(a) - (y - 500) * Math.sin(a), v = (x - 500) * Math.sin(a) + (y - 500) * Math.cos(a), tg = Math.tan(clamp(dip, 1, 80) * D2R); z = 1100 + (st === "syn" ? 1 : -1) * 120 * tg * Math.log(Math.cosh(u / 120)) - (st === "plunge" ? v * Math.tan(15 * D2R) : 0); }
    else { if (nrm[2] < 0.02) return NaN; z = 1100 - (nrm[0] * (x - 500) + nrm[1] * (y - 500)) / nrm[2]; }
    if (flt && fSide(x, y, z) > 0) z -= thr; return z; }
  function localAtt(x, y, z) { // градиентаас уналт, уналтын азимут
    const e = 1, zz = fSide(x, y, z) > 0 ? z + thr : z;
    if (st === "unc" && z > zu(x, y)) return { dip: 0, dd: 0 };
    let gx = (Sf(x + e, y, zz) - Sf(x - e, y, zz)) / 2, gy = (Sf(x, y + e, zz) - Sf(x, y - e, zz)) / 2, gz = (Sf(x, y, zz + e) - Sf(x, y, zz - e)) / 2; if (gz < 0) { gx = -gx; gy = -gy; gz = -gz; }
    const L = Math.hypot(gx, gy, gz) || 1; return { dip: Math.acos(clamp(gz / L, -1, 1)) * R2D, dd: az360(Math.atan2(gx, gy) * R2D), n: [gx / L, gy / L, gz / L] };
  }
  function setup() {
    seed = strSeed("map" + X.p.st + X.p.terr); rN = rng(seed + 1); terrK = X.p.terr; phi = +X.p.strike; dip = +X.p.dip; th = +X.p.th; thr = +X.p.thr;
    st = X.p.st === "hid" ? ["mono", "anti", "syn", "plunge", "fault", "unc"][Math.floor(rng(seed + 99)() * 6)] : X.p.st;
    if (st === "fault" && thr <= 0) { thr = 80; X.setParam("thr", 80); }
    const d = dEff() * D2R, dd = (phi + 90) * D2R; nrm = [Math.sin(d) * Math.sin(dd), Math.sin(d) * Math.cos(dd), Math.cos(d)];
    if (thr > 0) { const pf = phi + 70, ddf = (pf + 90) * D2R, df = 60 * D2R; flt = { n: [Math.sin(df) * Math.sin(ddf), Math.sin(df) * Math.cos(ddf), Math.cos(df)], p: [530, 470], strike: az360(pf), dd: az360(pf + 90) }; } else flt = null;
  }
  function rebuild() {
    setup();
    // торон өндөр ба нэгж
    for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) { const x = (i + 0.5) / MN * 1000, y = 1000 - (j + 0.5) / MN * 1000, z = topo(x, y), q = j * MN + i; Zg[q] = z; Ug[q] = unitAt(x, y, z); }
    // рельефийн тор
    const P = tGeo.attributes.position; for (let j = 0; j <= NT; j++) for (let i = 0; i <= NT; i++) { const k = j * (NT + 1) + i; P.setY(k, sy(topo(i / NT * 1000, 1000 - j / NT * 1000))); }
    P.needsUpdate = true; tGeo.computeVertexNormals(); tGeo.computeBoundingSphere();
    drawMapTex(); buildSides(); pickStations(); meas = []; curSt = -1; cmp.visible = false; tp = null; trDots = []; did = { tp: false, sc: false, tr: 0, sec: false, chk: false }; rev = false;
    scSurf.visible = scLines.visible = false; curt.visible = false; X.clearRows(); X.result(null); placeAB(); cutSection(false); drawLegend(); drawOvM();
  }
  const MC = MU.map((u) => hex2rgb(u[2]));
  function drawMapTex() {
    const img = mcx.createImageData(512, 512), d = img.data;
    for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
      const gi = Math.min(MN - 1, i >> 1), gj = Math.min(MN - 1, j >> 1), q = gj * MN + gi, u = Ug[q], c = MC[u], z = Zg[q], o = (j * 512 + i) * 4;
      const zx = Zg[gj * MN + Math.min(MN - 1, gi + 1)] - Zg[gj * MN + Math.max(0, gi - 1)], zy = Zg[Math.max(0, gj - 1) * MN + gi] - Zg[Math.min(MN - 1, gj + 1) * MN + gi], sh = clamp(1 - (zx * 0.6 - zy * 0.6) / 40, 0.72, 1.18);
      let r = c[0] * sh, g = c[1] * sh, b = c[2] * sh;
      const cz = Math.floor(z / CI), cr = Math.floor(Zg[gj * MN + Math.min(MN - 1, gi + 1)] / CI), cd = Math.floor(Zg[Math.min(MN - 1, gj + 1) * MN + gi] / CI);
      if ((i & 1) === 0 && (cz !== cr || cz !== cd)) { const idx = Math.max(cz, cr, cd) * CI % 100 === 0; r = lerp(r, 90, idx ? 0.75 : 0.45); g = lerp(g, 60, idx ? 0.75 : 0.45); b = lerp(b, 35, idx ? 0.75 : 0.45); }
      if (terrK === "valley") { const y = 1000 - (j + 0.5) / 512 * 1000, x = (i + 0.5) / 512 * 1000; if (Math.abs(x - (500 + 70 * Math.sin(y / 260))) < 7) { r = 56; g = 130; b = 220; } }
      if (flt && rev) { const x = (i + 0.5) / 512 * 1000, y = 1000 - (j + 0.5) / 512 * 1000; if (Math.abs(fSide(x, y, z)) < 4) { r = 220; g = 30; b = 30; } }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
    mcx.putImageData(img, 0, 0);
    if (did.sc) { mcx.save(); mcx.setLineDash([6, 5]); mcx.strokeStyle = "#7c2d12"; mcx.lineWidth = 1.6; scSegs().forEach(([x1, y1, x2, y2]) => { mcx.beginPath(); mcx.moveTo(x1 / 1000 * 512, (1000 - y1) / 1000 * 512); mcx.lineTo(x2 / 1000 * 512, (1000 - y2) / 1000 * 512); mcx.stroke(); }); mcx.restore(); }
    trDots.forEach(([x, y]) => { mcx.fillStyle = "#1d4ed8"; mcx.beginPath(); mcx.arc(x / 1000 * 512, (1000 - y) / 1000 * 512, 3, 0, TAU); mcx.fill(); });
    mTex.needsUpdate = true;
  }
  // хажуугийн хана — жинхэнэ бүтэц (шалгасны дараа), өмнө нь хөрсөн бүрхэвч
  function buildSides() {
    const E = [[0, 0, 1000, 0], [1000, 0, 1000, 1000], [1000, 1000, 0, 1000], [0, 1000, 0, 0]], ZT = 1300;
    sides.forEach((S, k) => { const [x0, y0, x1, y1] = E[k], P = S.g.attributes.position;
      for (let i = 0; i <= 64; i++) { const t = i / 64, x = lerp(x0, x1, t), y = lerp(y0, y1, t), z = topo(x, y); P.setXYZ(i, sx(x), sy(z), sz(y)); P.setXYZ(65 + i, sx(x), Y0, sz(y)); S.g.attributes.uv.setXY(i, t, (z - ZB) / (ZT - ZB)); S.g.attributes.uv.setXY(65 + i, t, 0); }
      P.needsUpdate = true; S.g.attributes.uv.needsUpdate = true; S.g.computeVertexNormals(); S.g.computeBoundingSphere();
      const img = S.c.createImageData(512, 256), d = img.data;
      for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const t = (i + 0.5) / 512, x = lerp(x0, x1, t), y = lerp(y0, y1, t), z = ZT - (j + 0.5) / 256 * (ZT - ZB), o = (j * 512 + i) * 4;
        let c; if (rev) { c = MC[unitAt(x, y, z)]; if (flt && Math.abs(fSide(x, y, z)) < 4) c = [220, 30, 30]; } else { const n = h2(i >> 2, j >> 2, 3) * 18; c = [118 + n, 104 + n, 88 + n]; }
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
      S.c.putImageData(img, 0, 0); S.m.material.map.needsUpdate = true; });
  }
  function pickStations() {
    emptyG(stG); stations = []; const cand = [];
    for (let j = 4; j < MN - 4; j += 3) for (let i = 4; i < MN - 4; i += 3) { const q = j * MN + i; if (Ug[q] === 2 || (Ug[q] === 3 && Ug[q - 3] === 2)) cand.push([(i + 0.5) / MN * 1000, 1000 - (j + 0.5) / MN * 1000]); }
    if (cand.length < 6) for (let k = 0; k < 40; k++) cand.push([100 + rN() * 800, 100 + rN() * 800]);
    const pk = [cand[Math.floor(rN() * cand.length)]];
    while (pk.length < 6) { let best = null, bd = -1; for (const c of cand) { const d = Math.min(...pk.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))); if (d > bd) { bd = d; best = c; } } pk.push(best); }
    pk.forEach(([x, y], i) => { const z = topo(x, y), g = new T.Group(); g.position.set(sx(x), sy(z), sz(y)); stG.add(g);
      const post = X.cyl(0.02, 0.02, 0.42, "#f8fafc"); g.add(post); const fl = X.box(0.16, 0.1, 0.01, "#e11d48"); fl.position.set(0.08, 0.34, 0); g.add(fl);
      const t = X.text(String(i + 1), { w: 0.18, size: 56, color: "#e11d48", bg: "#ffffff" }); t.position.set(0, 0.55, 0); g.add(t);
      X.tag(g, `Гарш ${i + 1} — дарж луужингаар хэмжинэ`, () => measureAt(i)); stations.push({ x, y, z, u: unitAt(x, y, z) }); });
  }
  function measureAt(i) {
    const S = stations[i]; if (!S) return; curSt = i; const A = localAtt(S.x, S.y, S.z), rough = flt && Math.abs(fSide(S.x, S.y, S.z)) < 60 ? 2.5 : 1;
    const ddT = A.dd, dipM = clamp(A.dip + gss(rN) * 1 * rough, 0, 90), ddM = az360(ddT + gss(rN) * 2 * rough - (X.p.decl ? 0 : DECL)), stM = az360(ddM - 90);
    meas.push({ i, x: S.x, y: S.y, z: S.z, st: stM, dd: ddM, dip: dipM, tdd: ddT, tdip: A.dip, decl: !!X.p.decl, u: S.u });
    X.row([`${i + 1}`, MU[S.u][1].split(" (")[0], pad3(stM), pad3(ddM), +dipM.toFixed(0), +S.x.toFixed(0), +S.y.toFixed(0), +S.z.toFixed(0)]);
    // луужинг давхаргын хавтгайд тавина (VE-ээр нормалыг хувиргана)
    const n = A.n || [0, 0, 1], ns = new T.Vector3(n[0], n[2] / VE, -n[1]).normalize();
    cmp.visible = true; cmp.position.set(sx(S.x), sy(S.z) + 0.03, sz(S.y)); cmp.quaternion.setFromUnitVectors(UP, ns); cmp.rotateY(-(ddT) * D2R);
    mAnim = 0; mTarget = [ddM * D2R, dipM * D2R]; X.step(1); if (meas.length >= 3) X.step(0);
    X.note(`Гарш ${i + 1}: уналтын азимут ${pad3(ddM)}°, уналт ${dipM.toFixed(0)}° → суналт ${pad3(stM)}° (баруун гарын дүрэм)${X.p.decl ? "" : ` — соронзон (хазайлт +${DECL}° засаагүй)`}`);
    drawOvM(); X.sync();
  }
  function placeAB() {
    const a = (+X.p.sec || 0) * D2R, ux = Math.sin(a), uy = Math.cos(a); let tm = 1e9; [[ux, 500], [uy, 500]].forEach(([u, c]) => { if (Math.abs(u) > 1e-6) tm = Math.min(tm, c / Math.abs(u)); }); tm = Math.min(tm, 700) - 5;
    const A = [500 - ux * tm, 500 - uy * tm], B = [500 + ux * tm, 500 + uy * tm]; const zA = topo(...A), zB = topo(...B);
    pA.position.set(sx(A[0]), sy(zA), sz(A[1])); pB.position.set(sx(B[0]), sy(zB), sz(B[1])); tA.position.set(sx(A[0]), sy(zA) + 0.7, sz(A[1])); tB.position.set(sx(B[0]), sy(zB) + 0.7, sz(B[1]));
    return { A, B, L: 2 * tm, ux, uy };
  }
  function profile() {
    const AB = placeAB(), n = 120, top = [], base = [], roof = [];
    for (let k = 0; k <= n; k++) { const d = k / n * AB.L, x = AB.A[0] + AB.ux * d, y = AB.A[1] + AB.uy * d, z = topo(x, y); top.push([+d.toFixed(1), +z.toFixed(1)]);
      const zb = zContact(x, y, 0, z), zt = zContact(x, y, 1, z); base.push([+d.toFixed(1), +(zb ?? z).toFixed(1)]); roof.push([+d.toFixed(1), +(zt ?? z).toFixed(1)]); }
    return { AB, top, base, roof };
  }
  function cutSection(show) {
    const P = profile(), AB = P.AB, ZT = 1300;
    X.plotSet(0, P.top); X.plotSet(1, P.base); X.plotSet(2, P.roof);
    // зүсэлтийн хөшиг
    const img = ccx.createImageData(384, 160), d = img.data;
    for (let i = 0; i < 384; i++) { const dd = (i + 0.5) / 384 * AB.L, x = AB.A[0] + AB.ux * dd, y = AB.A[1] + AB.uy * dd, zt = topo(x, y);
      for (let j = 0; j < 160; j++) { const z = ZT - (j + 0.5) / 160 * (ZT - ZB), o = (j * 384 + i) * 4; if (z > zt) { d[o + 3] = 0; continue; } let c = MC[unitAt(x, y, z)]; if (flt && Math.abs(fSide(x, y, z)) < 4) c = [220, 30, 30]; if (zt - z < 3) c = [60, 45, 30]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } }
    ccx.putImageData(img, 0, 0); cTex.needsUpdate = true;
    curt.scale.set(AB.L * SC, (ZT - ZB) * SC * VE, 1); curt.position.set(sx(500), Y0 + (ZT - ZB) * SC * VE / 2, sz(500)); curt.rotation.y = (90 - (+X.p.sec || 0)) * D2R; curt.visible = !!show;
    // 2D зүсэлт
    const c = ovS.ctx, W = ovS.W, H = ovS.H; c.fillStyle = "#e0f2fe"; c.fillRect(0, 0, W, H); c.drawImage(ccv, 0, 0, 384, 160, 26, 6, W - 32, H - 26);
    c.strokeStyle = "#334155"; c.strokeRect(26, 6, W - 32, H - 26); txt(c, "A", 26, H - 10, { f: F(12, 800), c: "#dc2626" }); txt(c, "B", W - 6, H - 10, { f: F(12, 800), c: "#dc2626", a: "right" });
    txt(c, `${ZT}`, 2, 12, { f: F(9, 700), c: "#475569" }); txt(c, `${ZB} м`, 2, H - 24, { f: F(9, 700), c: "#475569" }); txt(c, `L = ${AB.L.toFixed(0)} м · азимут ${pad3(+X.p.sec || 0)}°`, W / 2, H - 9, { f: F(9.5, 700), c: "#334155", a: "center" });
    return P;
  }
  function scSegs() { const n = 48, G = new Float32Array((n + 1) * (n + 1)); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) G[j * (n + 1) + i] = zsPlane(i / n * 1000, j / n * 1000); const lv = []; for (let v = 800; v <= 1400; v += CI) lv.push(v); return msq(G, n, lv, (i) => i / n * 1000, (j) => j / n * 1000); }
  function drawSC() {
    const n = 48, P = scSurf.geometry.attributes.position; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const z = zsPlane(i / n * 1000, 1000 - j / n * 1000); P.setY(j * (n + 1) + i, Number.isFinite(z) ? sy(clamp(z, ZB, 1300)) : Y0); }
    P.needsUpdate = true; scSurf.geometry.computeVertexNormals(); scSurf.geometry.computeBoundingSphere(); scSurf.visible = Number.isFinite(zsPlane(500, 500));
    const segs = scSegs().filter((s) => s[4] > ZB && s[4] < 1300), arr = new Float32Array(segs.length * 6); segs.forEach(([x1, y1, x2, y2, c], k) => arr.set([sx(x1), sy(c) + 0.004, sz(y1), sx(x2), sy(c) + 0.004, sz(y2)], k * 6));
    scLines.geometry.dispose(); scLines.geometry = new T.BufferGeometry(); scLines.geometry.setAttribute("position", new T.BufferAttribute(arr, 3)); scLines.visible = segs.length > 0;
  }
  // гаршийн шугамыг стратоизогипсээр байгуулах: ижил өндрийн стратоизогипс ба горизонталийн огтлолцол
  function traceStep(all) {
    const lv = []; for (let v = Math.ceil(Math.min(...Zg) / CI) * CI; v <= Math.max(...Zg); v += CI) lv.push(v);
    const upto = all ? lv.length : Math.min(lv.length, did.tr + 1); const out = [];
    for (let k = 0; k < upto; k++) { const c = lv[k]; for (let j = 1; j < MN - 1; j += 1) for (let i = 1; i < MN - 1; i += 1) { const q = j * MN + i, z = Zg[q]; if (Math.abs(z - c) > 1.6) continue; const x = (i + 0.5) / MN * 1000, y = 1000 - (j + 0.5) / MN * 1000, zs = zsPlane(x, y); if (Math.abs(zs - c) < 2.2) out.push([x, y]); } }
    did.tr = upto; trDots = out.filter((_, i) => i % 2 === 0); drawMapTex(); drawOvM(); return { n: upto, of: lv.length };
  }
  function drawOvM() {
    const c = ovM.ctx, W = ovM.W, H = ovM.H; c.drawImage(mcv, 0, 0, W, H);
    const m = (x, y) => [x / 1000 * W, (1000 - y) / 1000 * H];
    // зүсэлтийн шугам
    const AB = placeAB(), [ax, ay] = m(...AB.A), [bx, by] = m(...AB.B); c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]);
    txt(c, "A", ax, ay, { f: F(12, 800), c: "#dc2626", halo: "#fff", a: "center" }); txt(c, "B", bx, by, { f: F(12, 800), c: "#dc2626", halo: "#fff", a: "center" });
    // гаршийн станц, суналт-уналтын тэмдэг
    stations.forEach((S, i) => { const [x, y] = m(S.x, S.y); c.fillStyle = "#e11d48"; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill(); txt(c, String(i + 1), x + 5, y - 6, { f: F(10, 800), c: "#e11d48", halo: "#fff" }); });
    meas.forEach((M) => { const [x, y] = m(M.x, M.y), s = M.st * D2R, d = M.dd * D2R; c.strokeStyle = "#0f172a"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - Math.sin(s) * 11, y + Math.cos(s) * 11); c.lineTo(x + Math.sin(s) * 11, y - Math.cos(s) * 11); c.stroke();
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(d) * 6, y - Math.cos(d) * 6); c.stroke(); txt(c, M.dip.toFixed(0), x + Math.sin(d) * 13, y - Math.cos(d) * 13, { f: F(10, 800), c: "#0f172a", halo: "#fff", a: "center" }); });
    // гурван цэгийн бодлого
    if (tp) { const P3 = tp.pts.map((p) => m(p[0], p[1])); c.fillStyle = "#7c3aed"; P3.forEach(([x, y], i) => { c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); txt(c, `${tp.pts[i][2].toFixed(0)}`, x + 5, y + 8, { f: F(9.5, 800), c: "#5b21b6", halo: "#fff" }); });
      c.strokeStyle = "#7c3aed"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(...m(tp.H[0], tp.H[1])); c.lineTo(...m(tp.L[0], tp.L[1])); c.stroke(); c.setLineDash([4, 3]); c.beginPath(); c.moveTo(...m(tp.M[0], tp.M[1])); c.lineTo(...m(tp.P[0], tp.P[1])); c.stroke(); c.setLineDash([]); }
    c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(W - 16, 8); c.lineTo(W - 22, 24); c.lineTo(W - 10, 24); c.fill(); txt(c, "N", W - 16, 32, { f: F(10, 800), a: "center", halo: "#fff" });
    c.fillStyle = "#0f172a"; c.fillRect(8, H - 12, W * 0.2, 3); txt(c, "200 м", 8 + W * 0.1, H - 20, { f: F(9.5, 800), a: "center", halo: "#fff" });
  }
  function drawLegend() {
    lg.scr.set((c, W, H) => { txt(c, "Тайлбар (залуугаас эртний)", 20, 28, { f: F(26, 800) });
      const L = st === "unc" ? [7, 6, 5, 4, 3, 2, 1, 0] : [5, 4, 3, 2, 1, 0]; L.forEach((u, k) => { const y = 60 + k * ((H - 120) / L.length); c.fillStyle = MU[u][2]; c.fillRect(20, y, 56, (H - 120) / L.length - 8); c.strokeStyle = "#334155"; c.strokeRect(20, y, 56, (H - 120) / L.length - 8); txt(c, MU[u][1], 88, y + ((H - 120) / L.length - 8) / 2, { f: F(19, 700) }); });
      txt(c, `Горизонтал ${CI} м · гол — цэнхэр · хагарал — улаан`, 20, H - 40, { f: F(17, 700), c: "#475569" }); txt(c, X.p.st === "hid" && !rev ? "Бүтэц: ?" : `Бүтэц: ${MAPS[st]}`, 20, H - 14, { f: F(18, 800), c: "#be123c" }); });
  }
  const I = {
    title: "Геологийн зураглал: давхаргын байрлалын элемент, гарш ба рельефийн огтлолцол, гурван цэгийн бодлого, геологийн зүсэлт",
    goal: "Уулын луужингаар гаршуудад <b>суналт, уналтын азимут, уналтын өнцөг</b>-ийг хэмжиж зурагт тэмдэглэх; гурван цэг (цооног)-ийн өндрөөр давхаргын байрлалыг бодох; стратоизогипс ба горизонталийн огтлолцлоор <b>давхаргын гаршийн шугам</b>-ыг (V-ийн дүрэм) байгуулж геологийн зураг зохиох; A–B шугамаар <b>геологийн зүсэлт</b> гарган харагдах уналт, жинхэнэ зузааныг тооцоолох; атираа, хагарлын зураг дээрх илрэлийг таних.",
    kit: ["Уулын луужин (Брантон / Freiberg) клинометртэй, хээрийн дэвтэр", "Байр зүйн суурь зураг 1:10 000, транспортир, масштабын шугам, өнгийн харандаа", "GPS", "Геологийн алх, 10 % HCl", "Рельефийн 3D макет гарштай"],
    theory: "<p><b>Байрлалын элемент:</b> суналт ⟂ уналтын азимут; баруун гарын дүрэм — суналтын чиглэлд харахад давхарга баруун тийш уналттай (уналтын азимут = суналт + 90°). Луужингийн заалтад соронзон хазайлтын засвар оруулна (жишээ +3° зүүн — нутаг дэвсгэрээр өөр).</p>" +
      "<p><b>Гурван цэгийн бодлого:</b> хамгийн өндөр ба нам цэгийг холбосон шугам дээр дунд өндрийн цэгийг олно → суналтын шугам; <b>tan δ = Δh/d<sub>⟂</sub></b>.</p>" +
      "<p><b>Стратоизогипс:</b> давхаргын гадаргуугийн ижил өндрийн шугам — хавтгай давхаргад зэрэгцээ, алхам <b>s = Δh/tan δ</b>. Гаршийн шугам = ижил өндрийн стратоизогипс ба горизонталийн огтлолцлын цэгүүд.</p>" +
      "<p><b>V-ийн дүрэм:</b> хэвтээ давхарга горизонталийг дагана; босоо давхарга рельефээс үл хамааран шулуун; голын дээд урсгал руу уналттай давхарга V-ээ дээд урсгал руу; доод урсгал руу хөндийн налуугаас эгц уналттай бол V доод урсгал руу, хөндийгөөс бага уналттай бол дээд урсгал руу (хэтрүүлсэн).</p>" +
      "<p><b>Харагдах уналт:</b> tan δ′ = tan δ·sin β (β — зүсэлт ба суналтын хоорондох өнцөг). <b>Жинхэнэ зузаан:</b> t = w·sin(δ ± σ) (w — налуугийн дагуух гаршийн өргөн, σ — налуу; налуугийн эсрэг уналттай бол +); босоо цооногоор t = h<sub>v</sub>·cos δ; хавтгай газарт гаршийн өргөн w = t/sin δ.</p>" +
      "<p><b>Атираа:</b> давхаргууд тэгш хэмтэй давтагдана; антиклины цөмд хамгийн эртний давхарга; живсэн атираа зураг дээр хаагдана (хамар). <b>Хагарал:</b> контакт шилжинэ; хэвийн хагарал давхаргыг давтах/алдуулах; хэвтээ шилжилт = босоо шилжилт/tan(уналт<sub>х</sub>).</p>",
    safety: "Хээрийн ажилд багаар явах, маршрутаа мэдэгдэх; эгц хад, нурангиас зайтай ажиллах; алхдахад нүдний шил; цаг агаар, ус, холбооны хэрэгсэл.",
    steps: ["Макет дээрх гаршуудыг тойрч литологийг тодорхойлно", "Гарш бүрт луужингаар суналт, уналтыг хэмжиж зурагт тэмдэг тавина", "Гурван цэгийн бодлогоор байрлалыг шалгана", "Стратоизогипс татаж гаршийн шугамыг байгуулна", "A–B шугамаар рельефийн профайл гаргаж давхаргуудыг харагдах уналтаар буулгана", "Жинхэнэ зузаан, бүтцийн төрлийг тодорхойлно"],
    params: [
      { k: "st", n: "Бүтэц", opts: Object.entries(MAPS).map(([k, v]) => [k, v]), v: "mono" },
      { k: "strike", n: "Суналт (атирааны тэнхлэг)", u: "°", min: 0, max: 360, step: 1, v: 40 }, { k: "dip", n: "Уналт δ", u: "°", min: 0, max: 90, step: 1, v: 25 },
      { k: "th", n: "Тэмдэгт давхаргын зузаан t", u: "м", min: 10, max: 200, step: 5, v: 60 },
      { k: "terr", n: "Рельеф", opts: [["valley", "Хөндий (гол)"], ["hills", "Толгод"], ["ridge", "Уулын хяр"]], v: "valley" },
      { k: "thr", n: "Хагарлын босоо шилжилт", u: "м", min: 0, max: 200, step: 5, v: 0 }, { k: "sec", n: "Зүсэлтийн азимут A–B", u: "°", min: 0, max: 180, step: 1, v: 130 },
      { k: "decl", n: "Луужинд соронзон хазайлт тохируулсан", bool: true, v: true },
      { k: "ans", n: "Таны дүгнэлт: бүтэц", opts: [["", "— сонгох —"], ...Object.entries(MAPS).filter(([k]) => k !== "hid")], v: "" },
    ],
    actions: [{ k: "meas", n: "Гаршид хэмжих (луужин)", icon: "play", pri: true }, { k: "tp", n: "Гурван цэгийн бодлого", icon: "play" }, { k: "sc", n: "Стратоизогипс татах", icon: "play" },
      { k: "tr1", n: "Гаршийн шугам (алхмаар)", icon: "play" }, { k: "tra", n: "Гаршийн шугам (бүгд)", icon: "play" }, { k: "cut", n: "A–B зүсэлт хийх", icon: "play" }, { k: "check", n: "Шалгах", icon: "play" }],
    chart: { x: "A–B шугамын дагуух зай, м", y: "Өндөр, м", type: "line", series: [{ n: "Рельеф", c: "#78350f" }, { n: "Тэмдэгт давхаргын ул", c: "#ca8a04" }, { n: "Тэмдэгт давхаргын орой", c: "#2563eb" }] },
    cols: ["Гарш", "Литологи", "Суналт, °", "Уналтын азимут, °", "Уналт, °", "X", "Y", "H"],
    view: { pos: [1.2, 8.6, 11.6], target: [1.0, 1.1, 0.2] },
    reset() { rebuild(); },
    onParam(k) { if (k === "ans" || k === "decl") { if (k === "ans") drawLegend(); return; } if (k === "sec") { placeAB(); drawOvM(); if (did.sec) cutSection(true); return; } dirty = true; },
    onAction(k) {
      if (dirty) { dirty = false; rebuild(); }
      if (k === "meas") { measureAt((curSt + 1) % stations.length); return; }
      if (k === "tp") {
        // гурван «цооног»: тэмдэгт давхаргын улны өндөр (контакт)
        let pts = [], ctc = 0; for (const w of [0, 2]) { const R = rng(seed + 5 + meas.length); pts = []; let tries = 0; while (pts.length < 3 && tries++ < 200) { const x = 100 + R() * 800, y = 100 + R() * 800; if (pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < (tries > 120 ? 150 : 250))) continue; const z = zContact(x, y, w, topo(x, y)); if (z != null) pts.push([x, y, z + gss(R) * 0.5]); } ctc = w; if (pts.length >= 3) break; }
        if (pts.length < 3) { tp = null; X.note("Тэмдэгт давхаргын контакт гурван цооногт олдсонгүй — өөр рельеф/байрлал сонгоно уу", true); drawOvM(); return; }
        const s3 = pts.slice().sort((a, b) => b[2] - a[2]), [H, M, L] = s3, f = (H[2] - M[2]) / (H[2] - L[2] || 1e-9), P = [H[0] + (L[0] - H[0]) * f, H[1] + (L[1] - H[1]) * f];
        const A = [[pts[0][0], pts[0][1], 1], [pts[1][0], pts[1][1], 1], [pts[2][0], pts[2][1], 1]].flat(), sol = gsolve(Float64Array.from(A), Float64Array.from(pts.map((p) => p[2])), 3);
        if (!sol) { X.note("Цэгүүд нэг шулуун дээр байна", true); return; }
        const gx = sol[0], gy = sol[1], tg = Math.hypot(gx, gy), dp = Math.atan(tg) * R2D, dd = az360(Math.atan2(-gx, -gy) * R2D);
        tp = { pts, H, M, L, P, dip: dp, dd, st: az360(dd - 90), ctc }; did.tp = true; X.step(2); drawOvM();
        X.note(`3 цэг: суналтын шугам ${pad3(tp.st)}°, d⊥-ээр tan δ = Δh/d⊥ → δ = ${dp.toFixed(1)}°, уналтын азимут ${pad3(dd)}°`);
        X.row(["3 цэг", ctc ? "аргиллит/шохойн чулууны контакт" : "тэмдэгт давхаргын ул", pad3(tp.st), pad3(dd), +dp.toFixed(1), "—", "—", pts.map((p) => p[2].toFixed(0)).join("/")]); X.sync(); return;
      }
      if (k === "sc") { if (!Number.isFinite(zsPlane(500, 500))) { X.note("Босоо давхаргад стратоизогипс нэг шугамд нийлнэ — гарш нь рельефээс үл хамааран шулуун", true); return; } did.sc = true; drawSC(); drawMapTex(); drawOvM(); X.step(3); X.note(`Стратоизогипс ${CI} м тутамд: алхам s = Δh/tan δ ≈ ${dEff() > 0.5 && dEff() < 89.5 ? (CI / Math.tan(dEff() * D2R)).toFixed(0) + " м" : "—"}`); X.sync(); return; }
      if (k === "tr1" || k === "tra") { if (!did.sc) { X.note("Эхлээд стратоизогипс татна", true); return; } const r = traceStep(k === "tra"); X.note(`Огтлолцлын цэг: ${trDots.length} (горизонтал ${r.n}/${r.of})`); X.step(3); X.sync(); return; }
      if (k === "cut") { did.sec = true; const P = cutSection(true); X.step(4); const b = ((+X.p.sec || 0) - phi) * D2R, ap = Math.atan(Math.tan(dEff() * D2R) * Math.abs(Math.sin(b))) * R2D;
        X.note(`A–B зүсэлт (азимут ${pad3(+X.p.sec)}°): β = ${Math.abs(az360((+X.p.sec || 0) - phi + 180) - 180).toFixed(0)}°, харагдах уналт δ′ = ${dEff() >= 89.5 ? "90" : ap.toFixed(1)}°`); X.sync(); return; }
      if (k === "check") {
        rev = true; did.chk = true; buildSides(); drawMapTex(); drawLegend(); X.step(5);
        let es = 0, ed = 0; meas.forEach((M) => { const t = az360(M.tdd - 90); es += Math.abs(az360(M.st - t + 180) - 180); ed += Math.abs(M.dip - M.tdip); }); const nM = meas.length || 1;
        const sc = Math.round((meas.length >= 3 ? 25 * clamp(1 - (es / nM - 2) / 10, 0, 1) + 10 * clamp(1 - (ed / nM - 1) / 5, 0, 1) : 0) + (did.tp ? 15 : 0) + (did.sc ? 10 : 0) + (did.tr ? 10 : 0) + (did.sec ? 10 : 0) + (X.p.ans === st ? 20 : 0));
        const at = localAtt(500, 500, 1100), zb = zContact(500, 500, 0, 1500), zt = zContact(500, 500, 1, 1500), hv = zb != null && zt != null ? zt - zb : null;
        X.result(`<b>Оноо ${sc} / 100.</b> Бүтэц: <b>${MAPS[st]}</b>${X.p.ans ? (X.p.ans === st ? " — зөв тодорхойлсон ✓" : ` — та «${MAPS[X.p.ans]}» гэсэн ✗`) : ""}. Жинхэнэ байрлал (төвд): уналтын азимут ${pad3(at.dd)}°, уналт ${at.dip.toFixed(0)}°. ` +
          (meas.length ? `Хэмжилтийн дундаж алдаа: суналт ${(es / nM).toFixed(1)}°, уналт ${(ed / nM).toFixed(1)}°${meas.some((m) => !m.decl) ? ` (соронзон хазайлт ${DECL}° засаагүй хэмжилт бий)` : ""}. ` : "") +
          (hv != null ? `Төвийн босоо цооног: h<sub>v</sub> = ${hv.toFixed(0)} м → t = h<sub>v</sub>·cos δ = ${(hv * Math.cos(at.dip * D2R)).toFixed(0)} м (жинхэнэ ${th} м). ` : "") + (flt ? `Хагарал: суналт ${pad3(flt.strike)}°, уналт 60° → ${pad3(flt.dd)}°, босоо шилжилт ${thr} м, хэвтээ шилжилт = ${(thr / Math.tan(60 * D2R)).toFixed(0)} м. ` : "") +
          "<i>Геологийн зураг бол 3D гадаргуу ба рельефийн огтлолцол.</i>");
        X.sync();
      }
    },
    tick(dt) {
      if (dirty && gB()) { dirty = false; rebuild(); }
      if (cmp.visible) { mAnim += dt; const k = Math.exp(-3 * mAnim) * Math.cos(10 * mAnim); needle.rotation.y = mTarget[0] + 0.6 * k; clino.rotation.z = mTarget[1] * (1 - Math.exp(-4 * mAnim)) * 1 + 0.15 * k; lid.rotation.x = -1.9; }
    },
    read() {
      const M = meas[meas.length - 1], de = dEff(), b = ((+X.p.sec || 0) - phi) * D2R, ap = de >= 89.5 ? 90 : Math.atan(Math.tan(de * D2R) * Math.abs(Math.sin(b))) * R2D;
      return [["Луужин (сүүлийн)", M ? `${pad3(M.dd)}° ∠ ${M.dip.toFixed(0)}° (${M.decl ? "жинхэнэ" : "соронзон"})` : "—"], ["Суналт (сүүлийн)", M ? pad3(M.st) + "°" : "—"],
        ["3 цэгээс", tp ? `суналт ${pad3(tp.st)}°, уналт ${tp.dip.toFixed(1)}° → ${pad3(tp.dd)}°` : "—"], ["Стратоизогипсийн алхам s", de > 0.5 && de < 89.5 ? (CI / Math.tan(de * D2R)).toFixed(0) : "—", de > 0.5 && de < 89.5 ? "м" : ""],
        ["Харагдах уналт δ′ (A–B)", isFold() ? "—" : ap.toFixed(1), isFold() ? "" : "°"], ["Гаршийн өргөн (хавтгай газарт)", de > 0.5 ? (th / Math.sin(de * D2R)).toFixed(0) : "∞", de > 0.5 ? "м" : ""],
        ["Жинхэнэ зузаан t", th, "м"], ["Хэмжсэн гарш", `${meas.length} / ${stations.length}`], ["Бүтэц (таны)", X.p.ans ? MAPS[X.p.ans] + (did.chk ? (X.p.ans === st ? " ✓" : " ✗") : "") : "—"]];
    },
    busy: () => false,
    snap: () => ({ meas, tp, did, rev, curSt }),
    load(s) { if (!s) return; meas = s.meas || []; tp = s.tp || null; did = Object.assign({ tp: false, sc: false, tr: 0, sec: false, chk: false }, s.did || {}); rev = !!s.rev; curSt = s.curSt ?? -1;
      X.clearRows(); meas.forEach((M) => X.row([`${M.i + 1}`, MU[M.u][1].split(" (")[0], pad3(M.st), pad3(M.dd), +M.dip.toFixed(0), +M.x.toFixed(0), +M.y.toFixed(0), +M.z.toFixed(0)]));
      if (did.sc) drawSC(); if (did.tr) { const n = did.tr; did.tr = Math.max(0, n - 1); traceStep(false); } buildSides(); drawMapTex(); cutSection(did.sec); drawLegend(); drawOvM(); },
  };
  shadow(ped);
  return I;
};


/* ======================= model3d — цооногийн өгөгдлөөс 3D геологийн загвар ======================= */
// нууц геологи: нэгж бүр top(x,y) — дээвэр, th(x,y) — босоо зузаан (м); хагарал — босоо, side > 0 тал нь thr м-ээр суусан
const D3 = {
  coal: { n: "Нүүрсний хэвтээ давхарга (2 давхарга, хагаралтай — Таван толгой маягийн)", rho: 1.35, zero: true, U: [
    { n: "Нүүрсний I үе", c: "#7c3aed", top: (x, y) => 1432 + 22 * Math.sin(x / 420) - 0.035 * (y - 800) + 8 * (vnoise(x / 300, y / 300, 5) - 0.5),
      th: (x, y) => { const d = Math.abs(x - 300 - 0.55 * y) * 0.876, w = clamp((d - 15) / 70, 0, 1); return (8 + 5 * (vnoise(x / 260, y / 260, 8) - 0.5)) * w; } },
    { n: "Нүүрсний II үе", c: "#0891b2", top: (x, y) => 1432 + 22 * Math.sin(x / 420) - 0.035 * (y - 800) - 34 - 6 * (vnoise(x / 350, y / 350, 9) - 0.5), th: (x, y) => 14 + 5 * (vnoise(x / 300, y / 300, 11) - 0.5) }],
    fault: { p: [880, 800], az: 20, thr: 35 } },
  vein: { n: "Налуу судал (60° зүүн тийш уналттай)", rho: 2.8, zero: false, U: [
    { n: "Хүдрийн судал", c: "#b45309", top: (x, y) => 1460 - Math.tan(60 * D2R) * (x - 560 - 50 * Math.sin(y / 300)), th: (x, y) => (4 + 3 * vnoise(x / 200, y / 200, 4)) / Math.cos(60 * D2R) }], fault: null },
  por: { n: "Порфирын биет (литологийн бүрхүүл)", rho: 2.65, zero: true, U: [
    { n: "Хүдэржсэн порфир", c: "#ea580c", top: (x, y) => 1440 - 240 * (Math.hypot(x - 820, (y - 760) * 1.2) / 620) ** 2 + 10 * (vnoise(x / 250, y / 250, 6) - 0.5), th: (x, y) => Math.max(0, 230 * (1 - (Math.hypot(x - 820, (y - 760) * 1.2) / 560) ** 2)) }], fault: null },
  syn: { n: "Синклин бүтэц (нүүрсний үе)", rho: 1.4, zero: true, U: [
    { n: "Нүүрсний үе", c: "#7c3aed", top: (x, y) => 1300 + 0.00019 * (x - 800) ** 2 + 0.025 * (y - 800) + 6 * (vnoise(x / 280, y / 280, 3) - 0.5), th: (x, y) => 11 + 4 * (vnoise(x / 300, y / 300, 12) - 0.5) }],
    fault: { p: [800, 1150], az: 95, thr: 22 } },
};
const DXY = 1600, ZB3 = 1150, NG = 40, CELL = DXY / NG; // талбай 1.6 × 1.6 км, загварын тор 40 × 40 (40 м)
function mincurv(st) { // хамгийн бага муруйлтын арга: [{md, I, A}] (рад) → [{md, e, n, v}]
  const out = [{ md: st[0].md, e: 0, n: 0, v: 0 }];
  for (let k = 1; k < st.length; k++) { const a = st[k - 1], b = st[k], dm = b.md - a.md, cb = Math.cos(b.I - a.I) - Math.sin(a.I) * Math.sin(b.I) * (1 - Math.cos(b.A - a.A)), be = Math.acos(clamp(cb, -1, 1)), rf = be > 1e-7 ? 2 / be * Math.tan(be / 2) : 1, p = out[k - 1];
    out.push({ md: b.md, e: p.e + dm / 2 * (Math.sin(a.I) * Math.sin(a.A) + Math.sin(b.I) * Math.sin(b.A)) * rf, n: p.n + dm / 2 * (Math.sin(a.I) * Math.cos(a.A) + Math.sin(b.I) * Math.cos(b.A)) * rf, v: p.v + dm / 2 * (Math.cos(a.I) + Math.cos(b.I)) * rf }); }
  return out;
}
// интерполяц: nearest / IDW (p = 2) / RBF (нимгэн хавтангийн сплайн φ = r²·ln r + шугаман олон гишүүнт)
function mkInterp(P, method) {
  const n = P.length; if (!n) return null;
  if (method === "nn" || n < 2) return (x, y) => { let b = 0, bd = 1e18; for (let i = 0; i < n; i++) { const d = (P[i].x - x) ** 2 + (P[i].y - y) ** 2; if (d < bd) { bd = d; b = i; } } return P[b].v; };
  if (method === "idw" || n < 4) return (x, y) => { let s = 0, w = 0; for (let i = 0; i < n; i++) { const d = (P[i].x - x) ** 2 + (P[i].y - y) ** 2; if (d < 1e-6) return P[i].v; s += P[i].v / d; w += 1 / d; } return s / w; };
  const m = n + 3, A = new Float64Array(m * m), b = new Float64Array(m), phi = (r2) => r2 > 1e-12 ? 0.5 * r2 * Math.log(r2) : 0, k = 1e-3;
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i * m + j] = phi(((P[i].x - P[j].x) * k) ** 2 + ((P[i].y - P[j].y) * k) ** 2) + (i === j ? 1e-7 : 0);
    A[i * m + n] = A[n * m + i] = 1; A[i * m + n + 1] = A[(n + 1) * m + i] = P[i].x * k; A[i * m + n + 2] = A[(n + 2) * m + i] = P[i].y * k; b[i] = P[i].v; }
  const L = gsolve(A, b, m); if (!L) return mkInterp(P, "idw");
  return (x, y) => { let s = L[n] + L[n + 1] * x * k + L[n + 2] * y * k; for (let i = 0; i < n; i++) s += L[i] * phi(((P[i].x - x) * k) ** 2 + ((P[i].y - y) * k) ** 2); return s; };
}
GL.model3d = (X) => {
  const BX = 0.2, BZ = 0.1, SC = 6 / DXY, VE = 2.5, Y0 = 0.14, COST = 150; // 1600 м → 6 дм, босоо ×2.5; өрөмдлөг 150 $/м (жишээ)
  const sx = (x) => BX + (x - 800) * SC, sz = (y) => BZ - (y - 800) * SC, sy = (z) => Y0 + (z - ZB3) * SC * VE;
  const topo = (x, y) => 1495 + 32 * (fbm(x / 400, y / 400, 2, 3) - 0.5) + 0.008 * (x - 800);
  /* ---- 3D: тунгалаг блок, DTM, цооног, гадаргуу, хагарал, зүсэлтийн шил, монитор, кернийн хайрцаг ---- */
  X.add(X.rbox(6.3, Y0, 6.3, 0.04, "#334155", { r: 0.6 }), BX, 0, BZ);
  const blkH = (1560 - ZB3) * SC * VE, blk = X.box(6, blkH, 6, own(X, "#cbd5e1", { op: 0.08, r: 0.1 })); X.add(blk, BX, Y0, BZ); X.tag(blk, "Тунгалаг газрын блок 1.6 × 1.6 км (босоо ×2.5)");
  const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(6, blkH, 6)), new T.LineBasicMaterial({ color: X.col("#475569") })); X.add(edges, BX, Y0 + blkH / 2, BZ);
  const dtmG = hfGeo(48, 48, 6, 6), dtm = new T.Mesh(dtmG, own(X, "#9a8f62", { op: 0.3, r: 0.9, side: true })); X.add(dtm, BX, 0, BZ); X.tag(dtm, "Байр зүйн гадаргуу (DTM)");
  { const P = dtmG.attributes.position; for (let j = 0; j <= 48; j++) for (let i = 0; i <= 48; i++) P.setY(j * 49 + i, sy(topo(i / 48 * DXY, DXY - j / 48 * DXY))); P.needsUpdate = true; dtmG.computeVertexNormals(); }
  const LC = ["#9ca3af", "#111827", "#64748b", "#b45309", "#ea580c"], IMN = 2400, imG = new T.CylinderGeometry(1, 1, 1, 6, 1); imG.translate(0, 0.5, 0);
  const IM = LC.map((c) => { const m = new T.InstancedMesh(imG, own(X, c, { r: 0.5 }), IMN); m.count = 0; m.frustumCulled = false; X.add(m, 0, 0, 0); return m; }); imG.userData.keep = true;
  const colM = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 10), own(X, "#f8fafc", { r: 0.4 }), 128); colM.count = 0; colM.frustumCulled = false; X.add(colM, 0, 0, 0);
  const surf = [0, 1].map((u) => [0, 1].map((tb) => { const g = hfGeo(NG - 1, NG - 1, (DXY - CELL) * SC, (DXY - CELL) * SC), m = new T.Mesh(g, own(X, "#888888", { op: tb ? 0.55 : 0.85, side: true, r: 0.45 })); m.visible = false; X.add(m, BX, 0, BZ); return m; }));
  const truth = [0, 1].map(() => { const g = hfGeo(NG - 1, NG - 1, (DXY - CELL) * SC, (DXY - CELL) * SC), m = new T.Mesh(g, new T.MeshBasicMaterial({ color: X.col("#16a34a"), wireframe: true, transparent: true, opacity: 0.28 })); m.visible = false; X.add(m, BX, 0, BZ); return m; });
  const fplane = new T.Mesh(new T.PlaneGeometry(1, 1), own(X, "#dc2626", { op: 0.35, side: true })); fplane.visible = false; X.add(fplane, 0, 0, 0); X.tag(fplane, "Хагарлын хавтгай — дээд жигүүр (hanging wall) суусан");
  const secP = new T.Mesh(new T.PlaneGeometry(1, 1), own(X, "#67e8f9", { op: 0.28, side: true, r: 0.05 })); X.add(secP, 0, 0, 0); X.tag(secP, "Хөдөлгөөнт зүсэлтийн шилэн хавтгай");
  // өрмийн машин (шалгах цооног)
  const rig = new T.Group(); X.add(rig, 0, 0, 0);
  rig.add(X.box(0.34, 0.12, 0.22, "#facc15")); const mast = new T.Group(); mast.position.y = 0.12; rig.add(mast);
  const mst = X.box(0.05, 0.95, 0.05, "#dc2626", { m: 0.3 }); mast.add(mst); const head = X.box(0.1, 0.08, 0.1, "#334155"); head.position.y = 0.8; mast.add(head);
  const rodM = X.cyl(0.012, 0.012, 1, "#9ca3af", { m: 0.8 }); rodM.scale.y = 0.01; rig.add(rodM); X.tag(rig, "Өрмийн машин — шалгах цооног");
  const mon = X.monitor({ w: 4.2, h: 2.6 }); X.add(mon.g, 5.9, 0, -1.2, -0.55); X.tag(mon.g, "Загварчлалын станц (Leapfrog/Micromine төрлийн): зүсэлт, изопахит, өгөгдлийн шалгалт");
  const cb = new T.Group(); X.add(cb, 5.4, 0, 2.3, -0.2); X.tag(cb, "Кернийн хайрцаг — сонгосон цооногийн литологи");
  cb.add(X.box(1.6, 0.06, 0.9, "#a16207")); for (let i = 0; i < 6; i++) { const w = X.box(1.6, 0.1, 0.02, "#854d0e"); w.position.set(0, 0.06, -0.45 + i * 0.18); cb.add(w); }
  const coreM = LC.map((c) => { const m = new T.InstancedMesh(new T.CylinderGeometry(0.05, 0.05, 1, 10), own(X, c, { r: 0.6 }), 60); m.count = 0; m.frustumCulled = false; cb.add(m); return m; });
  const ov = X.overlay({ title: "Таамаг ба бодит контакт (шалгах, LOO)", w: 250, h: 230 });
  const chkMk = X.cyl(0.05, 0.05, 0.3, "#16a34a"); X.add(chkMk, 0, 0, 0);
  /* ---- төлөв ---- */
  let Dp = D3.coal, seed = 1, holes = [], valid = false, picked = false, model = null, hist = [], chks = [], revealed = false, truthV = 0, lastMon = "data", task = null, taskT = 0, nChk = 0, errs = [];
  const tTop = (u, x, y) => { const U = Dp.U[u]; let z = U.top(x, y); if (Dp.fault && fside(x, y) > 0) z -= Dp.fault.thr; return z; };
  function fside(x, y) { const f = Dp.fault; if (!f) return -1; const a = f.az * D2R; return (x - f.p[0]) * Math.cos(a) - (y - f.p[1]) * Math.sin(a); }
  const inside = (u, x, y, z) => { const t = tTop(u, x, y), th = Dp.U[u].th(x, y); return th > 0.05 && z < Math.min(t, topo(x, y)) && z > t - th; };
  function truthVol() { let V = 0; const n = 80, c = DXY / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * c, y = (j + 0.5) * c, tp = topo(x, y); Dp.U.forEach((_, u) => { const t = tTop(u, x, y), th = Dp.U[u].th(x, y); V += Math.max(0, Math.min(t, tp) - Math.max(t - th, ZB3)) * c * c; }); } return V; }
  // цооногийн байрлал: үүрлэсэн тор — эхлээд 800 м, дараа нь 400, 200 … (нягтруулахад өмнөх цооногууд хэвээр)
  function collars() {
    const s = +X.p.grid || 400, n = DXY / s, lv = (v) => { if (v === 0) return 99; let k = 0; while (v % 2 === 0) { v /= 2; k++; } return k; }, L = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) L.push({ x: i * s, y: j * s, l: Math.min(lv(i * s / 50), lv(j * s / 50)), h: h2(i * s, j * s, 77) });
    L.sort((a, b) => b.l - a.l || a.h - b.h); return L.slice(0, clamp(+X.p.n || 16, 6, 60)).map((c) => ({ x: clamp(c.x, 20, DXY - 20), y: clamp(c.y, 20, DXY - 20) }));
  }
  function drill(cx, cy, k, R) {
    const inc = !!X.p.inc, z0 = topo(cx, cy), I0 = (inc ? 30 : 0.5) * D2R, A0 = (inc ? 270 : 45 + R() * 90) * D2R, dr = (inc ? -0.8 : 0.6) * D2R / 100;
    let zmin = 1e9; Dp.U.forEach((_, u) => { const t = tTop(u, cx, cy) - Dp.U[u].th(cx, cy); zmin = Math.min(zmin, t); });
    const Lv = clamp(z0 - (Number.isFinite(zmin) ? zmin : 1200) + 25, 80, 400), Lm = inc ? Lv / Math.cos(I0) + 60 : Lv;
    const st = []; for (let md = 0; md <= Lm + 1e-6; md += 50) st.push({ md, I: Math.max(0, I0 + dr * md), A: A0 }); if (st[st.length - 1].md < Lm) st.push({ md: Lm, I: Math.max(0, I0 + dr * Lm), A: A0 });
    const P = mincurv(st), at = (md) => { let i = 1; while (i < P.length - 1 && P[i].md < md) i++; const a = P[i - 1], b = P[i], t = clamp((md - a.md) / (b.md - a.md || 1), 0, 1); return [cx + lerp(a.e, b.e, t), cy + lerp(a.n, b.n, t), z0 - lerp(a.v, b.v, t)]; };
    const C = Dp.U.map((_, u) => { let mT = null, mB = null; for (let md = 0; md <= Lm; md += 0.5) { const [x, y, z] = at(md), ins = inside(u, x, y, z); if (ins && mT == null) mT = md; if (!ins && mT != null && mB == null) { mB = md; break; } } if (mT != null && mB == null) mB = Lm;
      return mT == null ? null : { mT: mT + gss(R) * 0.3, mB: mB + gss(R) * 0.3 }; });
    return { id: "DH-" + String(k + 1).padStart(2, "0"), x: cx, y: cy, z0, zdb: z0, L: Lm, st, P, at, C, inc, noSurv: false, chk: false };
  }
  function xyzAt(h, md) { if (h.noSurv) return [h.x, h.y, h.zdb - md]; const p = h.at(md); return [p[0], p[1], p[2] + (h.zdb - h.z0)]; }
  function loadData() {
    const R = rng(seed + 3); holes = collars().map((c, k) => drill(c.x, c.y, k, R)); valid = false; picked = false; model = null; errs = [];
    // санаатай өгөгдлийн алдаа: амны өндөр, хазайлтын хэмжилт алга, давхцсан интервал
    if (holes.length > 3) { holes[1].zdb = holes[1].z0 + 12; errs.push(`${holes[1].id}: амны өндөр DTM-ээс +12.0 м зөрсөн`);
      const h2_ = holes.find((h, i) => i >= 2 && h.C[0]) || holes[2]; h2_.noSurv = true; errs.push(`${h2_.id}: хазайлтын (survey) хэмжилт алга — босоо гэж тооцогдож байна`);
      const h3 = holes.find((h, i) => i >= 3 && h !== h2_ && h.C[0]); if (h3) { h3.ovl = h3.C[0].mB; h3.C[0] = { mT: h3.C[0].mT, mB: h3.C[0].mT - 2 }; errs.push(`${h3.id}: ${Dp.U[0].n} интервал давхцсан (${h3.C[0].mT.toFixed(1)}–${h3.C[0].mB.toFixed(1)} м)`); } }
    drawHoles(); drawCore(holes[0]);
  }
  function validate() { holes.forEach((h) => { h.zdb = h.z0; h.noSurv = false; if (h.ovl != null) { h.C[0] = { mT: h.C[0].mT, mB: h.ovl }; h.ovl = null; } }); valid = true; }
  // цооногийн мөр: литологийн өнгөт хэрчмүүд (InstancedMesh)
  const _a = new T.Vector3(), _b = new T.Vector3();
  function putSeg(im, a, b, r) { _a.set(sx(a[0]), sy(a[2]), sz(a[1])); _b.set(sx(b[0]), sy(b[2]), sz(b[1])); _d.subVectors(_b, _a); const L = _d.length() || 1e-6; _q.setFromUnitVectors(UP, _d.divideScalar(L)); _m4.compose(_a, _q, _c3.set(r, L, r)); im.setMatrixAt(im.count++, _m4); }
  const _c3 = new T.Vector3();
  function intervals(h) { const ev = [[0, 0]]; h.C.forEach((c, u) => { if (c) { ev.push([Math.min(c.mT, c.mB), 1 + (Dp === D3.coal ? u : Dp === D3.vein ? 2 : Dp === D3.por ? 3 : 0) ]); ev.push([Math.max(c.mT, c.mB), 0]); } }); ev.push([h.L, 0]); ev.sort((a, b) => a[0] - b[0]); return ev; }
  function drawHoles() {
    IM.forEach((m) => (m.count = 0)); colM.count = 0;
    holes.forEach((h) => { const ev = intervals(h); for (let k = 0; k + 1 < ev.length; k++) { const m0 = ev[k][0], m1 = ev[k + 1][0], cls = ev[k][1], im = IM[cls]; if (m1 - m0 < 0.05) continue; const nP = Math.max(1, Math.ceil((m1 - m0) / 50));
        for (let p = 0; p < nP && im.count < IMN; p++) putSeg(im, xyzAt(h, m0 + (m1 - m0) * p / nP), xyzAt(h, m0 + (m1 - m0) * (p + 1) / nP), cls ? 0.036 : 0.018); }
      _m4.compose(_a.set(sx(h.x), sy(h.zdb) + 0.04, sz(h.y)), _q.identity(), _c3.set(h.chk ? 0.06 : 0.04, 0.08, h.chk ? 0.06 : 0.04)); colM.setMatrixAt(colM.count++, _m4); });
    IM.forEach((m) => (m.instanceMatrix.needsUpdate = true)); colM.instanceMatrix.needsUpdate = true;
  }
  function drawCore(h) { coreM.forEach((m) => (m.count = 0)); if (!h) return; const ev = intervals(h), row = 1.45, tot = Math.min(h.L, row * 5 / 0.004); // 1 дм хайрцагт ≈ 250 м-ийг 5 эгнээнд
    for (let k = 0; k + 1 < ev.length; k++) { let a = ev[k][0] / tot * row * 5, b = ev[k + 1][0] / tot * row * 5; const im = coreM[ev[k][1]];
      while (b - a > 1e-4 && a < row * 5) { const r = Math.floor(a / row), e = Math.min(b, (r + 1) * row), x0 = a - r * row; _m4.compose(_a.set(-0.72 + x0 + (e - a) / 2, 0.11, -0.36 + r * 0.18), _q.setFromAxisAngle(_b.set(0, 0, 1), Math.PI / 2), _c3.set(1, e - a, 1)); if (im.count < 60) im.setMatrixAt(im.count++, _m4); a = e; } }
    coreM.forEach((m) => (m.instanceMatrix.needsUpdate = true)); }
  // өгөгдлийн цэгүүд (дээвэр, босоо зузаан), хагарлаар хуваах
  function dataPts(u, skip) {
    const T_ = [], H_ = [];
    holes.forEach((h, i) => { if (i === skip) return; const c = h.C[u];
      if (c) { const pT = xyzAt(h, c.mT), pB = xyzAt(h, c.mB); T_.push({ x: pT[0], y: pT[1], v: pT[2], s: fside(pT[0], pT[1]) > 0, hi: i }); H_.push({ x: (pT[0] + pB[0]) / 2, y: (pT[1] + pB[1]) / 2, v: pT[2] - pB[2], s: fside(pT[0], pT[1]) > 0, hi: i }); }
      else if (Dp.zero) H_.push({ x: h.x, y: h.y, v: 0, s: fside(h.x, h.y) > 0, hi: i }); });
    return { T: T_, H: H_ };
  }
  function blockInterp(P) { const fm = !!X.p.fm && Dp.fault, me = X.p.meth; if (!fm) { const f = mkInterp(P, me); return f && ((x, y) => f(x, y)); }
    const A = P.filter((p) => p.s), B = P.filter((p) => !p.s), fa = mkInterp(A.length ? A : B, me), fb = mkInterp(B.length ? B : A, me); return fa && fb && ((x, y) => (fside(x, y) > 0 ? fa : fb)(x, y)); }
  function build() {
    const M = { U: [], V: 0, ton: 0, ob: 0, tmin: 1e9, tmax: 0, tsum: 0, tn: 0 };
    Dp.U.forEach((U, u) => { const d = dataPts(u), ft = blockInterp(d.T), fh = blockInterp(d.H); if (!ft || !fh) { M.U.push(null); return; }
      const top = new Float32Array(NG * NG), th = new Float32Array(NG * NG);
      for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const x = (i + 0.5) * CELL, y = DXY - (j + 0.5) * CELL, q = j * NG + i, tp = topo(x, y); top[q] = ft(x, y); th[q] = Math.max(0, fh(x, y));
        const v = Math.max(0, Math.min(top[q], tp) - Math.max(top[q] - th[q], ZB3)); M.V += v * CELL * CELL; if (u === 0 && th[q] > 0.1) { M.ob += Math.max(0, tp - Math.min(top[q], tp)) * CELL * CELL; M.tmin = Math.min(M.tmin, th[q]); M.tmax = Math.max(M.tmax, th[q]); M.tsum += th[q]; M.tn++; } }
      M.U.push({ top, th, ft, fh }); });
    M.ton = M.V * (+X.p.rho || 1.35); M.sr = M.ob / Math.max(1, M.ton);
    // LOO: I нэгжийн дээвэр
    const d0 = dataPts(0).T; let se = 0, nn = 0; d0.forEach((p) => { const f = blockInterp(d0.filter((q) => q !== p)); if (!f) return; const e = f(p.x, p.y) - p.v; if (Number.isFinite(e)) { se += e * e; nn++; } }); M.rmse = nn ? Math.sqrt(se / nn) : null;
    // хагарлын шилжилтийн үнэлгээ
    if (X.p.fm && Dp.fault && M.U[0]) { const f = Dp.fault, a = f.az * D2R, nx = Math.cos(a), ny = -Math.sin(a); let s = 0, c = 0; for (let t = -700; t <= 700; t += 100) { const px = f.p[0] + Math.sin(a) * t, py = f.p[1] + Math.cos(a) * t; if (px < 0 || py < 0 || px > DXY || py > DXY) continue; s += M.U[0].ft(px - nx * 30, py - ny * 30) - M.U[0].ft(px + nx * 30, py + ny * 30); c++; } M.thr = c ? s / c : null; }
    return M;
  }
  function drawSurf() {
    surf.forEach((pr, u) => pr.forEach((m, tb) => { const S = model && model.U[u]; m.visible = !!S; if (!S) return; m.material.color.copy(X.col(tb ? mix(Dp.U[u].c, "#ffffff", 0.25) : Dp.U[u].c));
      const P = m.geometry.attributes.position, idx = []; for (let q = 0; q < NG * NG; q++) { const z = tb ? S.top[q] - S.th[q] : S.top[q]; P.setY(q, sy(clamp(z, ZB3 - 20, 1600))); } P.needsUpdate = true;
      const fm = X.p.fm && Dp.fault; for (let j = 0; j < NG - 1; j++) for (let i = 0; i < NG - 1; i++) { const a = j * NG + i, b = a + 1, c = a + NG, d = c + 1; if (Math.min(S.th[a], S.th[b], S.th[c], S.th[d]) < 0.2) continue;
        if (fm) { const sd = [a, b, c, d].map((q) => fside(((q % NG) + 0.5) * CELL, DXY - (Math.floor(q / NG) + 0.5) * CELL) > 0); if (sd.some((v) => v !== sd[0])) continue; } idx.push(a, c, b, b, c, d); }
      m.geometry.dispose(); m.geometry.setIndex(idx); m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); }));
    const f = Dp.fault; fplane.visible = !!f && (!!X.p.fm || revealed);
    if (f) vPlane(fplane, f.p[0], f.p[1], f.az);
  }
  function drawTruth() { truth.forEach((m, u) => { const U = Dp.U[u]; m.visible = revealed && !!U; if (!U) return; const P = m.geometry.attributes.position; for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const x = (i + 0.5) * CELL, y = DXY - (j + 0.5) * CELL; P.setY(j * NG + i, sy(clamp(Math.min(tTop(u, x, y), topo(x, y)), ZB3 - 20, 1600))); } P.needsUpdate = true; }); }
  // шугам (cx,cy)+t·(ux,uy)-ийг талбайн дөрвөлжинд тайрах → [t0, t1]
  function chord(cx, cy, ux, uy) { let t0 = -1e9, t1 = 1e9; [[cx, ux], [cy, uy]].forEach(([c, u]) => { if (Math.abs(u) < 1e-9) return; const a = (0 - c) / u, b = (DXY - c) / u; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }); return t1 > t0 ? [t0, t1] : [0, 0.01]; }
  function vPlane(m, cx, cy, az) { const a = az * D2R, ux = Math.sin(a), uy = Math.cos(a), [t0, t1] = chord(cx, cy, ux, uy), tm = (t0 + t1) / 2; m.scale.set(Math.max(0.01, (t1 - t0) * SC), blkH, 1); m.position.set(sx(cx + ux * tm), Y0 + blkH / 2, sz(cy + uy * tm)); m.rotation.y = (90 - az) * D2R; }
  function secLine() { const a = (+X.p.saz || 0) * D2R, ux = Math.sin(a), uy = Math.cos(a), o = +X.p.spos || 0, cx = 800 + Math.cos(a) * o, cy = 800 - Math.sin(a) * o; return { a, ux, uy, cx, cy }; }
  function placeSec() { const S = secLine(); vPlane(secP, S.cx, S.cy, +X.p.saz || 0); }
  function drawMon(kind) {
    lastMon = kind; const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (kind === "data") { txt(c, "Өгөгдлийн сан: collar · survey · lithology", 30, 40, { f: F(30, 800), c: "#e2e8f0" }); txt(c, `${holes.length} цооног · ${holes.reduce((s, h) => s + h.L, 0).toFixed(0)} м · ${Dp.n}`, 30, 84, { f: F(22, 700), c: "#94a3b8" });
      (errs.length ? errs : ["Алдаа илрээгүй"]).forEach((e, i) => txt(c, (valid ? "✓ засварласан: " : "⚠ ") + e, 30, 140 + i * 42, { f: F(22, 700), c: valid ? "#86efac" : "#fca5a5" }));
      txt(c, valid ? "Шалгалт хийгдсэн — загварчлахад бэлэн" : "«Өгөгдөл ачаалах/шалгах» дарж алдааг засна уу", 30, H - 40, { f: F(22, 800), c: valid ? "#86efac" : "#fde68a" }); mon.refresh(); return; }
    if (kind === "iso") { const S = model && model.U[0]; if (!S) return; txt(c, `Изопахит (босоо зузаан) — ${Dp.U[0].n}, м`, 24, 36, { f: F(28, 800), c: "#e2e8f0" });
      const s0 = Math.min(W - 260, H - 80), x0 = 40, y0 = 56, k = s0 / NG, mx = Math.max(1, ...S.th);
      for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const t = S.th[j * NG + i] / mx; c.fillStyle = t < 0.01 ? "#1e293b" : `hsl(${(1 - t) * 220},80%,${35 + t * 25}%)`; c.fillRect(x0 + i * k, y0 + j * k, k + 0.5, k + 0.5); }
      const lv = ticks(0, mx, 6).filter((v) => v > 0), segs = msq(S.th, NG - 1, lv, (i) => x0 + (i + 0.5) * k, (j) => y0 + (j + 0.5) * k); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 1.2; segs.forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); });
      holes.forEach((h) => { c.fillStyle = h.chk ? "#22c55e" : "#f8fafc"; c.beginPath(); c.arc(x0 + h.x / DXY * s0, y0 + (DXY - h.y) / DXY * s0, 4, 0, TAU); c.fill(); });
      if (Dp.fault) { const f = Dp.fault, a = f.az * D2R; c.strokeStyle = "#ef4444"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0 + (f.p[0] - Math.sin(a) * 1200) / DXY * s0, y0 + (DXY - f.p[1] + Math.cos(a) * 1200) / DXY * s0); c.lineTo(x0 + (f.p[0] + Math.sin(a) * 1200) / DXY * s0, y0 + (DXY - f.p[1] - Math.cos(a) * 1200) / DXY * s0); c.stroke(); }
      c.strokeStyle = "#475569"; c.strokeRect(x0, y0, s0, s0); lv.forEach((v, i) => { c.fillStyle = `hsl(${(1 - v / mx) * 220},80%,${35 + v / mx * 25}%)`; c.fillRect(x0 + s0 + 30, y0 + i * 34, 30, 24); txt(c, `${nf(v)} м`, x0 + s0 + 70, y0 + i * 34 + 12, { f: F(20, 700), c: "#e2e8f0" }); });
      if (model) txt(c, `дундаж ${(model.tsum / Math.max(1, model.tn)).toFixed(1)} м · ${nf(model.tmin)}–${nf(model.tmax)} м`, x0 + s0 + 30, H - 40, { f: F(19, 700), c: "#cbd5e1" }); mon.refresh(); return; }
    // зүсэлт
    const S = secLine(), Lh = 1130, n = 220, x0 = 60, pw = W - 90, y0 = 50, ph = H - 100, zA = ZB3 - 10, zB_ = 1560, X_ = (d) => x0 + (d + Lh) / (2 * Lh) * pw, Y_ = (z) => y0 + (zB_ - z) / (zB_ - zA) * ph;
    txt(c, `Зүсэлт: азимут ${pad3(+X.p.saz || 0)}°, шилжилт ${(+X.p.spos || 0).toFixed(0)} м`, 24, 32, { f: F(26, 800), c: "#e2e8f0" });
    c.save(); c.beginPath(); c.rect(x0, y0, pw, ph); c.clip(); c.fillStyle = "#111827"; c.fillRect(x0, y0, pw, ph);
    const pt = (d) => [S.cx + S.ux * d, S.cy + S.uy * d], inD = (x, y) => x >= 0 && y >= 0 && x <= DXY && y <= DXY;
    const cellOf = (x, y) => { const i = clamp(Math.floor(x / CELL), 0, NG - 1), j = clamp(Math.floor((DXY - y) / CELL), 0, NG - 1); return j * NG + i; };
    for (let k = 0; k < n; k++) { const d = -Lh + (k + 0.5) / n * 2 * Lh, [x, y] = pt(d); if (!inD(x, y)) continue; const tp = topo(x, y), xx = X_(d - Lh / n), ww = pw / n + 1;
      c.fillStyle = "#57534e"; c.fillRect(xx, Y_(tp), ww, Y_(zA) - Y_(tp));
      if (model) model.U.forEach((U, u) => { if (!U) return; const q = cellOf(x, y), a = Math.min(U.top[q], tp), b = U.top[q] - U.th[q]; if (a > b && U.th[q] > 0.1) { c.fillStyle = Dp.U[u].c; c.fillRect(xx, Y_(a), ww, Math.max(1, Y_(b) - Y_(a))); } });
      if (revealed) Dp.U.forEach((U, u) => { const t = Math.min(tTop(u, x, y), tp), b = tTop(u, x, y) - U.th(x, y); c.fillStyle = "#22c55e"; if (U.th(x, y) > 0.05 && t > b) { c.fillRect(xx, Y_(t) - 1, ww, 2); c.fillRect(xx, Y_(b) - 1, ww, 2); } });
      c.fillStyle = "#a3e635"; c.fillRect(xx, Y_(tp) - 1.5, ww, 3); }
    holes.forEach((h) => { const dx = h.x - S.cx, dy = h.y - S.cy, along = dx * S.ux + dy * S.uy, off = Math.abs(dx * S.uy - dy * S.ux); if (off > 120 || Math.abs(along) > Lh) return;
      c.strokeStyle = h.chk ? "#22c55e" : "#e2e8f0"; c.lineWidth = 2; c.beginPath(); for (let md = 0; md <= h.L; md += 10) { const p = xyzAt(h, md), al = (p[0] - S.cx) * S.ux + (p[1] - S.cy) * S.uy; md ? c.lineTo(X_(al), Y_(p[2])) : c.moveTo(X_(al), Y_(p[2])); } c.stroke();
      h.C.forEach((cc) => { if (!cc) return; [cc.mT, cc.mB].forEach((m) => { const p = xyzAt(h, m), al = (p[0] - S.cx) * S.ux + (p[1] - S.cy) * S.uy; c.fillStyle = "#facc15"; c.fillRect(X_(al) - 6, Y_(p[2]) - 1.5, 12, 3); }); });
      txt(c, h.id, X_(along), Y_(h.zdb) - 12, { f: F(15, 700), c: "#cbd5e1", a: "center" }); });
    if (Dp.fault) { const f = Dp.fault, a = f.az * D2R, ex = Math.sin(a), ey = Math.cos(a), den = S.ux * ey - S.uy * ex; if (Math.abs(den) > 1e-6) { const t = ((f.p[0] - S.cx) * ey - (f.p[1] - S.cy) * ex) / den; if (Math.abs(t) < Lh && (X.p.fm || revealed)) { c.strokeStyle = "#ef4444"; c.lineWidth = 3; c.beginPath(); c.moveTo(X_(t), y0); c.lineTo(X_(t), y0 + ph); c.stroke(); } } }
    c.restore(); c.strokeStyle = "#475569"; c.strokeRect(x0, y0, pw, ph);
    ticks(zA, zB_, 4).forEach((z) => txt(c, String(z), x0 - 6, Y_(z), { f: F(16, 700), c: "#94a3b8", a: "right" }));
    txt(c, revealed ? "ногоон — бодит контакт · шар — цооногийн контакт" : "шар — цооногийн контакт · саарал — DTM-ээс доош", x0, H - 22, { f: F(18, 700), c: "#94a3b8" }); mon.refresh();
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    const pts = []; const d0 = dataPts(0).T; if (model && d0.length > 2) d0.forEach((p) => { const f = blockInterp(d0.filter((q) => q !== p)); if (f) pts.push([p.v, f(p.x, p.y), 0]); });
    chks.forEach((k) => pts.push([k.act, k.pred, 1]));
    if (!pts.length) { txt(c, "Загвар байгуулсны дараа", W / 2, H / 2, { f: F(12, 700), c: "#94a3b8", a: "center" }); return; }
    const lo = Math.min(...pts.flat().filter((v, i) => i % 3 !== 2)) - 5, hi = Math.max(...pts.flat().filter((v, i) => i % 3 !== 2)) + 5;
    gplot(c, 0, 0, W, H, [{ pts: [[lo, lo], [hi, hi]], c: "#94a3b8", w: 1, dash: [4, 3] }, { pts: pts.filter((p) => !p[2]).map((p) => [p[0], p[1]]), c: "#64748b", dots: 2.6, line: false }, { pts: pts.filter((p) => p[2]).map((p) => [p[0], p[1]]), c: "#dc2626", dots: 4, line: false }],
      { xr: [lo, hi], yr: [lo, hi], fs: 10, xl: "бодит дээвэр, м", yl: "таамаг, м" });
  }
  function hist2chart() { X.plotSet(1, hist.filter((h) => h.rmse != null).map((h) => [h.n, +h.rmse.toFixed(2)])); X.plotSet(0, revealed ? hist.map((h) => [h.n, +h.err.toFixed(2)]) : []); }
  function doBuild(quiet) {
    if (!picked) { X.note("Эхлээд контактуудыг сонгоно уу", true); return false; }
    model = build(); drawSurf(); drawTruth(); X.step(2); if (X.p.fm && Dp.fault) X.step(3);
    const err = (model.V - truthV) / truthV * 100; hist = hist.filter((h) => h.n !== holes.length || h.m !== X.p.meth + X.p.fm); hist.push({ n: holes.length, err, rmse: model.rmse, m: X.p.meth + X.p.fm }); hist.sort((a, b) => a.n - b.n); hist2chart();
    if (!quiet) X.note(`Гадаргуу байгуулав (${{ nn: "nearest", idw: "IDW p = 2", rbf: "RBF" }[X.p.meth]}${X.p.fm && Dp.fault ? ", хагарлаар хуваасан" : ""}): V = ${(model.V / 1e6).toFixed(2)} млн м³, LOO RMSE = ${model.rmse != null ? model.rmse.toFixed(1) + " м" : "—"}${valid ? "" : " ⚠️ өгөгдөл шалгаагүй"}`, !valid);
    drawOv(); if (lastMon !== "data") drawMon(lastMon); return true;
  }
  const I = {
    title: "Геологийн мэдээлэл, 3D загварчлал: цооногийн өгөгдлөөс давхаргын гадаргуу, хагарал, эзлэхүүн, изопахит",
    goal: "Цооногийн <b>ам (collar), хазайлт (survey), литологи</b>-ийн хүснэгтээс 3D цооногийн мөрийг байгуулж контактуудыг сонгон, <b>давхаргын дээвэр/улны гадаргуу</b>-г интерполяцаар (IDW, RBF/implicit) загварчлах; хагарлаар блокуудыг шилжүүлэх; дурын <b>зүсэлт, түвшний план</b>, изопахит (зузааны) зураг, нэгжийн <b>эзлэхүүн</b>-ийг гаргах; шалгах цооногоор таамаглалын алдааг үнэлж, өрөмдлөгийн торын нягтын нөлөөг судлах.",
    kit: ["Геологийн загварчлалын программ (Leapfrog/Micromine/Surpac төрлийн) ажлын станц", "Цооногийн мэдээллийн сан (collar, survey, lithology, assay хүснэгт)", "Керний хайрцаг", "Байр зүйн гадаргуу (DTM)", "Хэвлэсэн зүсэлт"],
    theory: "<p><b>Desurvey (хамгийн бага муруйлтын арга):</b> станц хоорондын муруйлт β = arccos[cos(I₂ − I₁) − sin I₁·sin I₂·(1 − cos(A₂ − A₁))], RF = (2/β)·tan(β/2); ΔN = ΔMD/2·(sin I₁ cos A₁ + sin I₂ cos A₂)·RF, ΔE = ΔMD/2·(sin I₁ sin A₁ + sin I₂ sin A₂)·RF, ΔV = ΔMD/2·(cos I₁ + cos I₂)·RF → контактын XYZ.</p>" +
      "<p><b>IDW:</b> z(x) = Σw<sub>i</sub>·z<sub>i</sub>/Σw<sub>i</sub>, w = 1/d<sup>p</sup> (p = 2). <b>RBF (implicit):</b> f(x) = Σλ<sub>i</sub>·φ(|x − x<sub>i</sub>|) + олон гишүүнт (энд нимгэн хавтангийн сплайн φ = r²·ln r) — бүх контактыг яг дайрч, гөлгөр экстраполяц хийнэ; implicit загварт гадаргуу = тэмдэгт зайн функцийн 0 изо-утга. Суналтын дагуу анизотроп/тренд тохируулна.</p>" +
      "<p><b>Хагарал:</b> дээд жигүүрийн блокийг шилжилтийн вектороор хөдөлгөнө; тэмдэгт гадаргуугийн зөрүүгээр босоо шилжилтийг (throw) тооцно. <b>Зузаан:</b> босоо t<sub>v</sub> = z<sub>дээвэр</sub> − z<sub>ул</sub>; жинхэнэ t = t<sub>v</sub>·cos δ.</p>" +
      "<p><b>Эзлэхүүн:</b> V = ΣΣ t<sub>v</sub>(i,j)·Δx·Δy (тор, DTM ба загварын ёроолоор (1150 м) тайрсан); тоннаж T = V·ρ; нүүрс: нөөц = талбай × зузаан × нягт (ρ ≈ 1.3–1.45 т/м³). <b>Хөрс хуулалтын харьцаа</b> = хөрсний эзлэхүүн / нүүрсний тоннаж (м³/т).</p>" +
      "<p><b>Баталгаажуулалт:</b> нэг нэгээр нь орхих (LOO) алдаа e = z<sub>таамаг</sub> − z<sub>бодит</sub>, RMSE = √(Σe²/n); цооногийн тоо нэмэгдэхэд эзлэхүүн нийлэх. Өгөгдлийн шалгалт: давхцсан интервал, хазайлтын хэмжилт дутуу, амны өндөр ба DTM-ийн зөрүү.</p>",
    safety: "Тооцооллын ажил; өгөгдлийн санд өөрчлөлт хийхээс өмнө нөөцлөх, эх өгөгдлийг (керн, анхдагч бүртгэл) баталгаажуулах.",
    steps: ["Цооногийн хүснэгтүүдийг ачаалж алдааг (давхцсан интервал, өндрийн зөрүү) засна", "Цооногийн мөр, литологийг 3D-д харж контактуудыг сонгоно", "Интерполяцийн аргаар давхаргын дээвэр, улны гадаргууг байгуулна", "Хагарлын шилжилтийг тодорхойлж блокуудыг салгана", "Зүсэлт, изопахит, эзлэхүүн/нөөцийг гаргана", "Шалгах цооног өрөмдөж таамаглалын алдааг үнэлэн торыг нягтруулна"],
    params: [
      { k: "dep", n: "Орд", opts: Object.entries(D3).map(([k, v]) => [k, v.n]), v: "coal" },
      { k: "grid", n: "Өрөмдлөгийн тор", opts: [["400", "400 м"], ["200", "200 м"], ["100", "100 м"], ["50", "50 м"]], v: "400" },
      { k: "n", n: "Цооногийн тоо", min: 6, max: 60, step: 1, v: 16 },
      { k: "meth", n: "Интерполяц", opts: [["nn", "Хамгийн ойр (nearest)"], ["idw", "IDW p = 2"], ["rbf", "RBF (implicit)"]], v: "idw" },
      { k: "fm", n: "Хагарлыг загварчлах", bool: true, v: false }, { k: "inc", n: "Налуу цооног (−60°, 270°)", bool: true, v: false },
      { k: "saz", n: "Зүсэлтийн азимут", u: "°", min: 0, max: 180, step: 1, v: 90 }, { k: "spos", n: "Зүсэлтийн байрлал", u: "м", min: -700, max: 700, step: 10, v: 0 },
      { k: "rho", n: "Нягт ρ", u: "т/м³", min: 1.2, max: 3, step: 0.01, v: 1.35 },
      { k: "hx", n: "Шалгах цооног X", u: "м", min: 20, max: 1580, step: 10, v: 640 }, { k: "hy", n: "Шалгах цооног Y", u: "м", min: 20, max: 1580, step: 10, v: 980 },
    ],
    actions: [{ k: "val", n: "Өгөгдөл ачаалах/шалгах", icon: "play", pri: true }, { k: "pick", n: "Контакт сонгох (авто)", icon: "play" }, { k: "build", n: "Гадаргуу байгуулах", icon: "play" },
      { k: "slice", n: "Зүсэлт (хавтгай)", icon: "play" }, { k: "iso", n: "Изопахит", icon: "play" }, { k: "vol", n: "Эзлэхүүн, нөөц", icon: "play" },
      { k: "chk", n: "Шалгах цооног өрөмдөх", icon: "play" }, { k: "dens", n: "Торыг нягтруулах", icon: "play" }, { k: "rev", n: "Бодит геологийг харуулах", icon: "play" }],
    chart: { x: "Цооногийн тоо", y: "Эзлэхүүний алдаа, % · LOO RMSE, м", type: "both", series: [{ n: "Эзлэхүүний алдаа, %", c: "#dc2626" }, { n: "LOO RMSE, м", c: "#2563eb" }] },
    cols: ["Цооног", "X", "Y", "Z ам", "Гүн, м", "Дээврийн контакт, м", "Улны контакт, м", "Зузаан, м"],
    view: { pos: [1.6, 7.4, 12.8], target: [1.4, 1.3, 0.0] },
    reset() {
      Dp = D3[X.p.dep] || D3.coal; seed = strSeed("m3d" + X.p.dep); truthV = truthVol(); revealed = false; hist = []; chks = []; nChk = 0; task = null;
      loadData(); surf.forEach((p) => p.forEach((m) => (m.visible = false))); truth.forEach((m) => (m.visible = false)); fplane.visible = false; rig.visible = false;
      placeSec(); drawMon("data"); drawOv(); X.plotClear(); X.result(null); X.clearRows(); I.onParam("hx");
    },
    onParam(k, v) {
      if (k === "dep") { X.setParam("rho", D3[v]?.rho ?? 1.35); I.reset(); return; }
      if (k === "grid" || k === "n" || k === "inc") { const keep = chks.length; loadData(); chks = []; hist = hist.filter(() => true); X.clearRows(); surf.forEach((p) => p.forEach((m) => (m.visible = false))); drawMon("data"); X.note(`${holes.length} цооног (тор ${X.p.grid} м${X.p.inc ? ", налуу" : ""}) — дахин шалгаж, контакт сонгоно уу${keep ? "; шалгах цооногууд хасагдлаа" : ""}`); return; }
      if ((k === "meth" || k === "fm" || k === "rho") && model) { doBuild(true); if (k === "fm") X.step(3); return; }
      if (k === "saz" || k === "spos") { placeSec(); if (lastMon === "sec") drawMon("sec"); return; }
      if (k === "hx" || k === "hy") { const x = +X.p.hx, y = +X.p.hy; chkMk.position.set(sx(x), sy(topo(x, y)), sz(y)); }
    },
    onAction(k) {
      if (task) { X.note("Өрөмдлөг үргэлжилж байна…", true); return; }
      if (k === "val") { validate(); drawHoles(); drawMon("data"); X.step(0); X.note(errs.length ? `${errs.length} алдаа илэрч засварлагдлаа: ${errs.join("; ")}` : "Өгөгдөл зөв"); }
      else if (k === "pick") {
        picked = true; X.clearRows(); holes.forEach((h) => { const c = h.C[0]; if (!c) { X.row([h.id, +h.x.toFixed(0), +h.y.toFixed(0), +h.zdb.toFixed(1), +h.L.toFixed(0), "—", "—", 0]); return; } const pT = xyzAt(h, c.mT), pB = xyzAt(h, c.mB);
          X.row([h.id, +h.x.toFixed(0), +h.y.toFixed(0), +h.zdb.toFixed(1), +h.L.toFixed(0), +c.mT.toFixed(1), +c.mB.toFixed(1), +(pT[2] - pB[2]).toFixed(1)]); });
        drawCore(holes.find((h) => h.C[0]) || holes[0]); X.step(1); X.note(`${holes.filter((h) => h.C[0]).length}/${holes.length} цооногт «${Dp.U[0].n}»-ийн контакт сонгогдлоо (±0.3 м)${valid ? "" : " ⚠️ өгөгдөл шалгаагүй"}`, !valid);
      }
      else if (k === "build") doBuild();
      else if (k === "slice") { placeSec(); drawMon("sec"); X.step(4); }
      else if (k === "iso") { if (!model && !doBuild(true)) return; drawMon("iso"); X.step(4); }
      else if (k === "vol") { if (!model && !doBuild(true)) return; const M = model; X.step(4);
        X.result(`<b>Загварын эзлэхүүн</b> V = ${(M.V / 1e6).toFixed(2)} млн м³ × ρ ${(+X.p.rho).toFixed(2)} = <b>${(M.ton / 1e6).toFixed(2)} млн т</b>; ${Dp.U[0].n}: дундаж босоо зузаан ${(M.tsum / Math.max(1, M.tn)).toFixed(1)} м (${nf(M.tmin)}–${nf(M.tmax)}); хөрс хуулалтын харьцаа ${M.sr.toFixed(2)} м³/т; LOO RMSE ${M.rmse != null ? M.rmse.toFixed(1) : "—"} м${M.thr != null ? `; хагарлын шилжилт ≈ ${M.thr.toFixed(0)} м` : ""}.` + (revealed ? ` Бодит: ${(truthV / 1e6).toFixed(2)} млн м³ (алдаа ${((M.V - truthV) / truthV * 100).toFixed(1)} %).` : " <i>Бодит хэмжээг «Бодит геологийг харуулах»-аар.</i>")); }
      else if (k === "chk") {
        const x = +X.p.hx, y = +X.p.hy, R = rng(seed + 900 + nChk); rig.visible = true; rig.position.set(sx(x), sy(topo(x, y)), sz(y)); mast.rotation.z = X.p.inc ? -0.52 : 0; rodM.scale.y = 0.01; nChk++;
        task = { t: 0, fn: () => { const h = drill(x, y, holes.length, R); h.id = "CH-" + String(nChk).padStart(2, "0"); h.chk = true; const c = h.C[0];
          let pred = null; if (model && model.U[0] && c) { const pT = xyzAt(h, c.mT); pred = model.U[0].ft(pT[0], pT[1]); chks.push({ act: pT[2], pred, id: h.id }); }
          holes.push(h); drawHoles(); drawCore(h); X.step(5);
          X.row([h.id, +x.toFixed(0), +y.toFixed(0), +h.zdb.toFixed(1), +h.L.toFixed(0), c ? +c.mT.toFixed(1) : "—", c ? +c.mB.toFixed(1) : "—", c ? +(xyzAt(h, c.mT)[2] - xyzAt(h, c.mB)[2]).toFixed(1) : 0]);
          X.note(c ? `${h.id}: бодит дээвэр ${xyzAt(h, c.mT)[2].toFixed(1)} м${pred != null ? `, загвар ${pred.toFixed(1)} м → алдаа e = ${(pred - xyzAt(h, c.mT)[2]).toFixed(1)} м` : ""} (цооног өгөгдөлд нэмэгдлээ — дахин байгуулна уу)` : `${h.id}: ${Dp.U[0].n} тааралдсангүй${model ? " — загвар энд нэгж байгаа гэж таамагласан бол ✗" : ""}`, c && pred != null && Math.abs(pred - xyzAt(h, c.mT)[2]) > 5);
          drawOv(); if (lastMon !== "data") drawMon(lastMon); X.sync(); } };
      }
      else if (k === "dens") { const g = { 400: "200", 200: "100", 100: "50", 50: "50" }[X.p.grid]; X.setParam("grid", g); X.setParam("n", Math.min(60, (+X.p.n || 16) + 12)); I.onParam("grid", g); X.step(5); }
      else if (k === "rev") { revealed = true; drawTruth(); drawSurf(); hist2chart(); drawMon(lastMon === "data" ? "sec" : lastMon); X.note(`Бодит эзлэхүүн ${(truthV / 1e6).toFixed(2)} млн м³${model ? `, загвар ${(model.V / 1e6).toFixed(2)} (${((model.V - truthV) / truthV * 100).toFixed(1)} %)` : ""} — ногоон тор: бодит дээвэр${Dp.fault ? `; хагарал ${Dp.fault.thr} м` : ""}`); }
      X.sync();
    },
    tick(dt) {
      if (task) { task.t += dt; mast.position.x = Math.sin(task.t * 60) * 0.006; rodM.scale.y = clamp(task.t / 1.6, 0.01, 1) * 0.9; rodM.position.y = -rodM.scale.y + 0.12; if (task.t >= 1.6) { const f = task.fn; task = null; mast.position.x = 0; f(); } }
    },
    read() {
      const M = model, cost = holes.reduce((s, h) => s + h.L, 0) * COST, lc = chks[chks.length - 1];
      return [["Цооног", holes.length], ["Өрөмдсөн метр", holes.reduce((s, h) => s + h.L, 0).toFixed(0), "м"], ["Загварын эзлэхүүн", M ? (M.V / 1e6).toFixed(2) : "—", M ? "млн м³" : ""], ["Тоннаж", M ? (M.ton / 1e6).toFixed(2) : "—", M ? "млн т" : ""],
        ["Бодит эзлэхүүн", revealed ? (truthV / 1e6).toFixed(2) + (M ? ` (алдаа ${((M.V - truthV) / truthV * 100).toFixed(1)} %)` : "") : "нууц", revealed ? "млн м³" : ""],
        ["Зузаан дундаж/мин/макс", M && M.tn ? `${(M.tsum / M.tn).toFixed(1)} / ${nf(M.tmin)} / ${nf(M.tmax)}` : "—", M && M.tn ? "м" : ""], ["Хагарлын шилжилт (үнэлгээ)", M && M.thr != null ? M.thr.toFixed(0) : "—", M && M.thr != null ? "м" : ""],
        ["Шалгах цооногийн алдаа", lc ? (lc.pred - lc.act).toFixed(1) : "—", lc ? "м" : ""], ["LOO RMSE", M && M.rmse != null ? M.rmse.toFixed(1) : "—", M && M.rmse != null ? "м" : ""],
        ["Хөрс хуулалтын харьцаа", M ? M.sr.toFixed(2) : "—", M ? "м³/т" : ""], ["Өрөмдлөгийн зардал (150 $/м, жишээ)", (cost / 1e3).toFixed(0), "мянган $"]];
    },
    busy: () => !!task,
    snap: () => ({ valid, picked, built: !!model, revealed, nChk, chkXY: holes.filter((h) => h.chk).map((h) => [h.x, h.y]), lastMon }),
    load(s) { if (!s) return; loadData(); if (s.valid) validate(); picked = !!s.picked; revealed = !!s.revealed; nChk = 0; chks = [];
      (s.chkXY || []).forEach(([x, y]) => { nChk++; const h = drill(x, y, holes.length, rng(seed + 900 + nChk - 1)); h.id = "CH-" + String(nChk).padStart(2, "0"); h.chk = true; holes.push(h); });
      drawHoles(); if (s.built) { model = build(); drawSurf(); } drawTruth(); drawMon(s.lastMon || "data"); drawOv(); },
  };
  return I;
};

SG.sim("geol", (X, mode, sub) => (GL[mode] || GL.crystal)(X, sub));
})();
