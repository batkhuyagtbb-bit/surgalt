/* surgalt.mn — лабораторийн хөдөлгүүр «bmat»: барилгын материалын технологи (их сургуулийн барилгын материал, бүтээгдэхүүний хөтөлбөр).
   mix    — бетоны хольцын зохиомж (ACI 211.1 / EN 206): f′cr, Абрамсын хууль, ус, цемент, дүүргэгч, нэмэлт, чийгийн засвар;
            бөмбөрт холигч, конусын суулт (жинхэнэ / зүсэгдсэн / нурсан), 150 мм шоо 3/7/28 хоногт, f_c(t) = f₂₈·t/(a + b·t), 1 м³-ийн өртөг
   perm   — ус нэвчилт (EN 12390-8: 500 кПа, 72 ц, хагалж нэвчилтийн гүнийг хэмжинэ), ус шингээлт (ASTM C642), капилляр шингээлт (ASTM C1585)
   vicat  — Викагийн багаж: хэвийн өтгөрөл (10 мм пестик), барьцалдалтын эхлэл (1.13 мм зүү), төгсгөл (цагирагт зүү) — EN 196-3 / ГОСТ 30744
   blaine — Блейний агаар нэвтрүүлэх багаж (EN 196-6 / ASTM C204): эталоноор K, хувийн гадаргуу S, 45 мкм үлдэгдэл, нарийн ширхэг ба эрт бат бэх
   gypsum — гипс: У/Г харьцаа, дулаан ялгаралт, барьцалдалт (Вика), тэлэлт, 40×40×160 призм (ГОСТ 125 / EN 13279-2), хавтангийн цавуу EN 1348
   ft     — хөлдөлт-гэсэлт (ASTM C666 A, −40 °C хатуу горим): агаарын бөмбөлгийн зай L̄ (Пауэрс), хэт авианы RDM, массын алдагдал, DF
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _w = T ? new T.Vector3() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (саваа) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
// төвлөрсөн цилиндр (X.cyl-ээс ялгаатай нь суурь нь y=0 биш, төв нь эх) — хэвтээ тэнхлэг, дугуй г.м-д
const ccyl = (X, r, h, c, o = {}) => new T.Mesh(new T.CylinderGeometry(r, o.rb ?? r, h, o.seg || 24, 1, !!o.open), typeof c === "string" ? X.mat(c, { m: o.m, r: o.r }) : c);
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
const srand = (seed) => { let s = (seed | 0) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
// полилайн дагуу хөдөлгөөн (u 0..1, хэрчим бүрийн уртаар жинлэсэн; o-ийн эцэг координатаар)
function follow(o, P, u) {
  let tot = 0; const Ls = []; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); Ls.push(l); tot += l; }
  let d = ease(u) * tot; for (let i = 0; i < Ls.length; i++) { if (d <= Ls[i] || i === Ls.length - 1) { const f = Ls[i] > 0 ? clamp(d / Ls[i], 0, 1) : 1; o.position.set(lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f), lerp(P[i][2], P[i + 1][2], f)); return; } d -= Ls[i]; }
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logy, xt, yt, xl, yl, lines, fs, under, over}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = xa, B = xb, C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (v - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5);
  const yt = o.yt || (o.logy ? [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((v) => v >= ya - 1e-9 && v <= yb + 1e-9) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = "#475569"; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = "#475569"; c.fillText(String(v), xx, Y0 + ph + 4); }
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
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// хоёр баганат утгын жагсаалт (самбарт)
function kv(c, rows, x, y, w, o = {}) {
  const fs = o.fs || 26, lh = o.lh || fs * 1.32;
  rows.forEach((r, i) => { const yy = y + i * lh; if (i % 2 === 0) { c.fillStyle = "#f1f5f9"; c.fillRect(x - 6, yy - lh / 2, w + 12, lh); }
    txt(c, r[0], x, yy, { f: F(fs * 0.88, 600), c: "#475569" }); txt(c, r[1], x + w, yy, { f: F(fs, 800), c: r[2] || "#0f172a", a: "right" }); });
  return y + rows.length * lh;
}

/* ---------- бетоны гадаргуугийн бүтэц ---------- */
function concTex(o = {}) {
  const S = o.px || 256, [cv, c] = canvas(S, S), rnd = srand(o.seed || 11);
  c.fillStyle = o.base || "#a3a6aa"; c.fillRect(0, 0, S, S);
  for (let i = 0; i < (o.n || 1100); i++) { const x = rnd() * S, y = rnd() * S, r = 0.5 + rnd() * (o.agg || 2.0) * S / 256, v = rnd();
    c.fillStyle = v < 0.42 ? `rgba(55,55,60,${o.a || 0.28})` : v < 0.82 ? (o.wet ? `rgba(150,146,138,${o.a || 0.28})` : `rgba(245,245,240,${o.a || 0.28})`) : `rgba(125,104,82,${o.a || 0.3})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  if (o.pores) for (let i = 0; i < o.pores; i++) { c.fillStyle = "rgba(30,30,34,.55)"; c.beginPath(); c.arc(rnd() * S, rnd() * S, 0.6 + rnd() * 1.4, 0, TAU); c.fill(); }
  return [cv, c];
}
// хэвтээ тэвш (ган): {g, fill} — fill-ийн scale.y = дүүргэлт
function tray(X, w, h, d, fillMat, o = {}) {
  const g = new T.Group(), t = o.t || 0.04, m = X.mat(o.c || "#9aa3ad", { m: 0.75, r: 0.35 });
  g.add(X.box(w, t, d, m));
  const wall = (ww, dd, x, z) => { const b = X.box(ww, h, dd, m); b.position.set(x, 0, z); g.add(b); };
  wall(w, t, 0, d / 2 - t / 2); wall(w, t, 0, -d / 2 + t / 2); wall(t, d, w / 2 - t / 2, 0); wall(t, d, -w / 2 + t / 2, 0);
  let fill = null; if (fillMat) { fill = X.box(w - 2 * t - 0.01, h * (o.fh || 0.82), d - 2 * t - 0.01, fillMat); fill.position.y = t; g.add(fill); }
  return { g, fill };
}
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1000, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// электрон жин: {g, scr, top} — тавгийн дээд гадаргуу top
function balance(X, o = {}) {
  const g = new T.Group(), w = o.w || 1.5, d = o.d || 1.6, h = o.h || 0.42;
  const dv = X.device({ w, h, d, color: o.color || "#e9edf3", screen: { w: w * 0.62, h: h * 0.46, y: h * 0.55, bg: "#0b1a12", px: 240 } }); g.add(dv.g);
  const pan = o.square ? X.box(w * 0.78, 0.04, d * 0.7, "#d0d6dd", { m: 0.85, r: 0.25 }) : X.cyl(Math.min(w, d) * 0.36, Math.min(w, d) * 0.36, 0.035, "#d0d6dd", { m: 0.85, r: 0.25 });
  pan.position.set(0, h + 0.05, -0.1); g.add(pan); const st = X.cyl(0.07, 0.07, 0.06, "#9aa3ad", { m: 0.6 }); st.position.set(0, h, -0.1); g.add(st);
  return { g, scr: dv.scr, top: h + 0.05 + (o.square ? 0.04 : 0.035), pz: -0.1 };
}
// дижитал секундомер / хэмжүүр (жижиг төхөөрөмж)
function meter(X, w, h, o = {}) { const dv = X.device({ w, h, d: o.d || 0.7, color: o.color || "#334155", screen: { w: w * 0.84, h: h * 0.5, y: h * 0.6, bg: "#06120c", fg: o.fg || "#7dffb2", px: o.px || 320 }, label: o.label, labelColor: "#e2e8f0", labelY: h * 0.17 }); return dv; }

const BM = {};

/* ======================= mix — бетоны хольцын зохиомж ======================= */
// Абрамсын хууль f = A/B^(w/c): CEM I 42.5, цилиндр, 28 хоног — ACI 211.1 хүснэгт 6.3.4(a)-д тааруулсан (0.42→40, 0.54→30, 0.69→20 МПа)
const ABR_A = 117.6, ABR_B = 13.0;
const DMN = ["10", "12.5", "20", "25", "40"];
// ACI 211.1 хүснэгт 6.3.3: ус, кг/м³ (суулт 25–50 / 75–100 / 150–175 мм; Dmax 9.5 … 37.5 мм)
const W_NA = [[207, 199, 190, 179, 166], [228, 216, 205, 193, 181], [243, 228, 216, 202, 190]];
const W_AE = [[181, 175, 168, 160, 150], [202, 193, 184, 175, 165], [216, 205, 197, 184, 174]];
const AIR_E = [3, 2.5, 2, 1.5, 1], AIR_M = [6, 5.5, 5, 4.5, 4.5], AIR_S = [7.5, 7, 6, 6, 5.5];
const VCA = [0.50, 0.59, 0.66, 0.71, 0.75];   // ACI 211.1 хүснэгт 6.3.6: нягтруулсан бутлагийн эзлэхүүн (FM = 2.40)
const DRUW = 1600, SG_CA = 2.68, SG_FA = 2.64, ABS_CA = 0.008, ABS_FA = 0.012, MC_CA = 0.005, CUBE = 1.22, BV = 0.04;
const PRC = { fa: 30, ca: 45, w: 2.5, ae: 9000 };   // ₮/кг (УБ, ойролцоо)
const sClass = (s) => s < 45 ? "S1" : s < 95 ? "S2" : s < 155 ? "S3" : s < 215 ? "S4" : "S5";
const slumpWater = (s, di, ae) => { const Tb = ae ? W_AE : W_NA, xs = [37.5, 87.5, 162.5], i = s < 87.5 ? 0 : 1, t = (s - xs[i]) / (xs[i + 1] - xs[i]); return Math.max(Tb[0][di] - 14, lerp(Tb[i][di], Tb[i + 1][di], t)); };
// конусын бетоны лате-геометр: дүүргэлт ба суултын хэлбэрийн морф (оройн байрлалыг шинэчилнэ, шинэ геометр үүсгэхгүй)
function slumpBody(mat) {
  const NC = 5, NS = 14, SEG = 36, P = [];
  for (let i = 0; i <= NC; i++) P.push([0, i / NC]);
  for (let i = 1; i <= NS; i++) P.push([1, i / NS]);
  for (let i = NC - 1; i >= 0; i--) P.push([2, i / NC]);
  const pts = P.map(([k, f]) => k === 0 ? new T.Vector2(Math.max(0.001, f), 0) : k === 1 ? new T.Vector2(lerp(1, 0.5, f), 3 * f) : new T.Vector2(Math.max(0.001, 0.5 * f), 3));
  const geo = new T.LatheGeometry(pts, SEG), pos = geo.attributes.position, n = pos.count, np = pts.length;
  const K = new Uint8Array(n), U = new Float32Array(n), Q = new Float32Array(n), SN = new Float32Array(n), CS = new Float32Array(n);
  for (let v = 0; v < n; v++) { const i = Math.floor(v / np), j = v % np, ph = i / SEG * TAU, [k, f] = P[j]; SN[v] = Math.sin(ph); CS[v] = Math.cos(ph); K[v] = k; U[v] = k === 0 ? 0 : k === 1 ? f : 1; Q[v] = k === 1 ? 1 : f; }
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false;
  return { mesh, set(hf, mm, sh) {
    for (let v = 0; v < n; v++) {
      const u = U[v], q = Q[v], yc = u * 300 * hf, rc = q * lerp(100, 50, u * hf);
      const rd = 1 - 0.32 * Math.max(0, (u - 0.78) / 0.22) ** 2;
      let ys = u * sh.H, rs = q * lerp(sh.rb, sh.rt, u) * rd * (1 + 0.07 * Math.sin(Math.PI * u));
      if (K[v] === 2) ys = sh.H * (1 - 0.05 * q * q);
      const r = lerp(rc, rs, mm); let y = lerp(yc, ys, mm), x = r * SN[v]; const z = r * CS[v];
      if (sh.shear && mm > 0) { const y0 = 0.42 * sh.H; if (y > y0 + 0.7 * x) { const dd = 90 * mm * sh.shear; x -= dd * 0.82; y -= dd * 0.57; } }
      pos.setXYZ(v, x / 100, Math.max(0, y) / 100, z / 100);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
  } };
}
function slumpShape(S, type) { const H = Math.max(22, 300 - S), s = S / 300, ro = clamp(0.5 * (1 + 1.25 * s), 0.5, 0.92), rb = Math.sqrt(300 * 17500 / (H * (1 + ro + ro * ro))); return { H, rb, rt: rb * ro, shear: type === "shear" ? 1 : 0 }; }

BM.mix = (X) => {
  const CLS = { C20: { n: "C20/25", fck: 20, fcu: 25 }, C25: { n: "C25/30", fck: 25, fcu: 30 }, C30: { n: "C30/37", fck: 30, fcu: 37 }, C35: { n: "C35/45", fck: 35, fcu: 45 }, C40: { n: "C40/50", fck: 40, fcu: 50 } };
  const EXPO = {
    XC1: { n: "XC1 — дотор, хуурай", wc: 0.65, cmin: 260, fmin: 20, air: 0 },
    XC3: { n: "XC3 — дунд чийг (саравчтай гадна)", wc: 0.55, cmin: 280, fmin: 30, air: 0 },
    XF1: { n: "XF1 — хөлдөлт, давсгүй, усанд ханаагүй", wc: 0.55, cmin: 300, fmin: 30, air: 0 },
    XF3: { n: "XF3 — усанд ханасан + хөлдөлт", wc: 0.50, cmin: 320, fmin: 30, air: 1 },
    XF4: { n: "XF4 — хөлдөлт + мөс хайлуулах давс", wc: 0.45, cmin: 340, fmin: 30, air: 2 },
    XA2: { n: "XA2 — сульфатын дунд түрэмгий орчин", wc: 0.50, cmin: 320, fmin: 30, air: 0, sr: 1 },
  };
  const CEM = {
    c425: { n: "CEM I 42.5 N (Хөтөл)", k: 1.0, rho: 3.15, a: 4.0, pr: 390 },
    c525: { n: "CEM I 52.5 R", k: 1.15, rho: 3.15, a: 2.3, pr: 470 },
    c2p: { n: "CEM II/A-P 42.5 (пуццолантай)", k: 0.94, rho: 3.0, a: 6.0, pr: 360 },
    sr: { n: "CEM I 42.5 SR (сульфатад тэсвэртэй)", k: 0.97, rho: 3.2, a: 4.6, pr: 450, sr: 1 },
  };
  const ADM = { none: { n: "Нэмэлтгүй", r: 0, d: 0, pr: 0 }, pl: { n: "Пластификатор (ус −8 %)", r: 0.08, d: 0.006, pr: 5500 }, sp: { n: "Суперпластификатор PCE (ус −20 %)", r: 0.20, d: 0.010, pr: 11000 } };
  const AGES = [3, 7, 28];
  const cls = () => CLS[X.p.cls] || CLS.C30, expo = () => EXPO[X.p.expo] || EXPO.XC3, cem = () => CEM[X.p.cem] || CEM.c425, adm = () => ADM[X.p.adm] || ADM.none;
  const gain = (t, a) => t / (a + (28 - a) / 28 * t);
  const MX = -5.8, MZ = -0.9, RY = -0.6, PIV = 2.6, CX = 0.6, CZ = 1.5, PT = 0.03, KX = 3.9, KZ = 0.4, PX = 6.2, PZ = -1.3, TX = 5.5, TZ = 2.6, SX = -2.7, SZ = 2.6, PLAT = 2.3;
  const steel = "#c3c9d1", orange = "#e8742a", dark = "#3f4652";
  const UPA = -(Math.PI / 2 - 0.35), DNA = -(Math.PI / 2 + 0.62);

  function design() {
    const p = X.p, k = cls(), ex = expo(), ce = cem(), ad = adm(), di = clamp(+p.dmax | 0, 0, 4), s = +p.sd || 0, fck = k.fck;
    const fcr = s > 0 ? (fck <= 35 ? Math.max(fck + 1.34 * s, fck + 2.33 * s - 3.5) : Math.max(fck + 1.34 * s, 0.9 * fck + 2.33 * s)) : fck < 21 ? fck + 7 : fck <= 35 ? fck + 8.3 : 1.1 * fck + 5;
    const ae = ex.air > 0, airE = AIR_E[di], air = ae ? Math.max(4, (ex.air === 2 ? AIR_S : AIR_M)[di]) : airE, af = 1 - 0.045 * (air - airE);
    const wcS = Math.log(ABR_A * ce.k * af / fcr) / Math.log(ABR_B), wcT = clamp(Math.min(wcS, ex.wc), 0.28, 0.8);
    const W0 = slumpWater(+p.slump || 75, di, ae), W = W0 * (1 - ad.r);
    let C = W / wcT; const cmin = C < ex.cmin; C = Math.max(C, ex.cmin); const wc = W / C;
    const vca = clamp(VCA[di] - ((+p.fm || 2.7) - 2.4) * 0.1, 0.3, 0.85), CA = vca * DRUW * (1 + ABS_CA);
    const aeKg = ae ? C * 0.0005 : 0, adKg = C * ad.d;
    const Vfa = 1 - (W / 1000 + C / (ce.rho * 1000) + CA / (SG_CA * 1000) + air / 100 + (aeKg + adKg) / 1100), FA = Math.max(0, Vfa) * SG_FA * 1000;
    const ws = (+p.ws || 0) / 100, fw = FA * (ws - ABS_FA) + CA * (MC_CA - ABS_CA);
    const bat = { CA: CA * (1 + MC_CA - ABS_CA) * BV, FA: FA * (1 + ws - ABS_FA) * BV, C: C * BV, W: Math.max(0, W - fw) * BV, ad: (adKg + aeKg) * BV };
    const rho = W + C + CA + FA + aeKg + adKg;
    const cost = [["Цемент", C * ce.pr, "#64748b"], ["Элс", FA * PRC.fa, "#d6b77a"], ["Бутлаг", CA * PRC.ca, "#8b8178"], ["Ус", W * PRC.w, "#38bdf8"], ["Нэмэлт", adKg * ad.pr + aeKg * PRC.ae, "#a855f7"]];
    return { k, ex, ce, ad, di, fck, fcu: k.fcu, fcr, ae, air, airE, af, wcS, wcT, wc, W0, W, C, cmin, vca, CA, FA, adKg, aeKg, fw, bat, rho, cost, tot: cost.reduce((a, c) => a + c[1], 0), sandR: FA / (FA + CA), Vfa };
  }

  /* ---- материал, бүтэц ---- */
  const [fcv] = concTex({ base: "#62666b", seed: 5, n: 2600, agg: 1.3, a: 0.16, wet: 1 }), freshM = own(X, "#ffffff", { r: 0.45, map: ctex(fcv) });
  const [hcv] = concTex({ base: "#9da1a5", seed: 9, n: 900, agg: 1.6, pores: 60 }), cubeM = own(X, "#ffffff", { r: 0.92, map: ctex(hcv) });
  const [kcv, kc] = concTex({ base: "#9da1a5", seed: 9, n: 900, agg: 1.6, pores: 60 });
  (() => { const rnd = srand(31); kc.strokeStyle = "#2b2b30"; kc.lineCap = "round"; // элсэн цагны хэлбэрийн эвдрэл (EN 12390-3, хангалттай хэлбэр)
    const crack = (x0, y0, x1, y1, w) => { kc.lineWidth = w; kc.beginPath(); kc.moveTo(x0, y0); for (let i = 1; i <= 8; i++) { const t = i / 8; kc.lineTo(lerp(x0, x1, t) + (rnd() - 0.5) * 14, lerp(y0, y1, t) + (rnd() - 0.5) * 6); } kc.stroke(); };
    crack(8, 4, 104, 128, 3.2); crack(248, 4, 152, 128, 3.2); crack(104, 128, 10, 252, 3.2); crack(152, 128, 246, 252, 3.2); crack(60, 20, 120, 110, 1.6); crack(196, 30, 140, 112, 1.6); crack(70, 236, 118, 150, 1.6); crack(190, 232, 138, 150, 1.6);
    kc.fillStyle = "rgba(70,70,74,.5)"; [[0, 0, 40, 0, 0, 60], [256, 0, 210, 0, 256, 70], [0, 256, 46, 256, 0, 190], [256, 256, 200, 256, 256, 196]].forEach((q) => { kc.beginPath(); kc.moveTo(q[0], q[1]); kc.lineTo(q[2], q[3]); kc.lineTo(q[4], q[5]); kc.closePath(); kc.fill(); }); })();
  const crackM = own(X, "#ffffff", { r: 0.95, map: ctex(kcv) });
  const stripe = (() => { const [cv, c] = canvas(256, 64); c.fillStyle = orange; c.fillRect(0, 0, 256, 64); c.fillStyle = "#b4531b"; for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 7, 64); return ctex(cv); })();
  const drumM = own(X, "#ffffff", { r: 0.5, m: 0.25, map: stripe, side: true });
  const sandM = own(X, "#ffffff", { r: 0.95, map: ctex(concTex({ base: "#cfae73", seed: 3, n: 1600, agg: 0.8, a: 0.35 })[0]) });
  const gravM = own(X, "#ffffff", { r: 0.9, map: ctex(concTex({ base: "#7c7f84", seed: 4, n: 700, agg: 5.5, a: 0.5 })[0]) });
  const cemM = own(X, "#a7abb0", { r: 0.98 }), waterM = own(X, "#7cc4f5", { r: 0.1, op: 0.75 });

  /* ---- 3D: бөмбөрт холигч ---- */
  const mixer = new T.Group(); X.add(mixer, MX, 0, MZ, RY);
  [-1.9, 1.9].forEach((z) => {
    const ft = X.box(2.1, 0.14, 0.36, dark, { m: 0.5, r: 0.5 }); ft.position.set(-0.5, 0, z); mixer.add(ft);
    const post = X.box(0.26, PIV - 0.14, 0.22, orange, { r: 0.5 }); post.position.set(0, 0.14, z); mixer.add(post);
    const brg = ccyl(X, 0.19, 0.3, dark, { m: 0.6 }); brg.rotation.x = Math.PI / 2; brg.position.set(0, PIV, z); mixer.add(brg);
  });
  const cross = X.box(0.3, 0.22, 4.1, dark, { m: 0.5 }); cross.position.set(-1.35, 0, 0); mixer.add(cross);
  const tilt = new T.Group(); tilt.position.set(0, PIV, 0); tilt.rotation.z = UPA; mixer.add(tilt);
  [-1, 1].forEach((s) => { const ax = ccyl(X, 0.075, 0.34, steel, { m: 0.85, r: 0.3 }); ax.rotation.x = Math.PI / 2; ax.position.z = s * 1.86; tilt.add(ax); });
  [-1.75, 1.75].forEach((z) => { const a = X.box(0.2, 2.0, 0.16, orange, { r: 0.5 }); a.position.set(0, -2.0, z); tilt.add(a); });
  const yb = X.box(0.32, 0.3, 3.66, orange, { r: 0.5 }); yb.position.set(0, -2.3, 0); tilt.add(yb);
  const gbx = X.rbox(0.8, 0.5, 1.0, 0.06, dark, { m: 0.4, r: 0.5 }); gbx.position.set(0, -2.8, 0); tilt.add(gbx);
  const mot = ccyl(X, 0.27, 0.9, "#1e3a8a", { m: 0.3, r: 0.5 }); mot.rotation.x = Math.PI / 2; mot.position.set(0, -2.58, 0.98); tilt.add(mot);
  const shaft = ccyl(X, 0.12, 0.5, steel, { m: 0.85 }); shaft.position.y = -1.75; tilt.add(shaft);
  const spin = new T.Group(); tilt.add(spin);
  const drum = X.lathe([[0.001, -1.5], [1.05, -1.5], [1.45, -1.0], [1.55, -0.3], [1.47, 0.35], [1.05, 1.12], [0.72, 1.5], [0.72, 1.62]], drumM, { seg: 40 }); spin.add(drum);
  const ring = new T.Mesh(new T.TorusGeometry(1.2, 0.07, 8, 40), X.mat("#4b5563", { m: 0.7, r: 0.35 })); ring.rotation.x = Math.PI / 2; ring.position.y = -1.25; spin.add(ring);
  const lip = new T.Mesh(new T.TorusGeometry(0.73, 0.04, 8, 36), X.mat("#b4531b", { r: 0.5 })); lip.rotation.x = Math.PI / 2; lip.position.y = 1.62; spin.add(lip);
  const mass = new T.Mesh(new T.SphereGeometry(1.0, 20, 14), freshM); mass.position.y = -0.55; mass.visible = false; tilt.add(mass);
  const mouth = new T.Object3D(); mouth.position.y = 1.62; tilt.add(mouth);
  const hw = new T.Group(); hw.position.set(0, PIV, 2.28); mixer.add(hw);
  hw.add(new T.Mesh(new T.TorusGeometry(0.46, 0.04, 8, 32), X.mat("#1f2937", { r: 0.5 })));
  for (let i = 0; i < 3; i++) { const sp = X.box(0.04, 0.9, 0.04, "#6b7280", { m: 0.6 }); sp.position.y = -0.45; sp.rotation.z = i * Math.PI / 3; hw.add(sp); }
  const tr0 = tray(X, 1.7, 0.42, 1.9, freshM, { fh: 0.7 }); tr0.g.position.set(1.55, 0, 0); mixer.add(tr0.g); tr0.fill.scale.y = 0.001; tr0.fill.visible = false;
  const stream = rod(X, 0.2, freshM); stream.visible = false; X.add(stream);
  X.tag(drum, "Бөмбөрт холигч 60 л (хазайдаг, 28 эрг/мин) — ASTM C192: 3 мин холих, 3 мин завсар, 2 мин холих");
  X.tag(tr0.g, "Ган тэвш — холигчоос бетоныг буулгана");

  /* ---- 3D: жин, материал ---- */
  const sc = new T.Group(); X.add(sc, SX, 0, SZ);
  sc.add(X.rbox(1.5, 0.28, 1.5, 0.05, "#d8dde3", { r: 0.5 })); const plat = X.box(1.4, 0.05, 1.4, "#9ca3af", { m: 0.8, r: 0.3 }); plat.position.y = 0.28; sc.add(plat);
  const pole = X.cyl(0.04, 0.04, 1.3, "#64748b", { m: 0.6 }); pole.position.set(0, 0.28, -0.72); sc.add(pole);
  const sdisp = X.device({ w: 0.9, h: 0.5, d: 0.2, color: "#334155", screen: { w: 0.72, h: 0.26, y: 0.3, bg: "#06120c", px: 240 } }); sdisp.g.position.set(0, 1.55, -0.72); sc.add(sdisp.g);
  X.tag(sc, "Платформын жин 150 кг / 10 г — материал бүрийг жигнэнэ");
  const SCTOP = [SX, 0.33, SZ];
  const mats = [];
  [["CA", "Бутлаг 5–20 мм", gravM, -7.2], ["FA", "Элс (FM)", sandM, -6.15], ["C", "Цемент", cemM, -5.1]].forEach(([k, n, m, x]) => {
    const t = tray(X, 0.95, 0.3, 0.8, m, { fh: 0.9 }); X.add(t.g, x, 0, SZ); X.tag(t.g, n); mats.push({ k, g: t.g, fill: t.fill, home: [x, 0, SZ] }); });
  (() => { const g = new T.Group(); X.add(g, -4.15, 0, SZ); const bk = X.lathe([[0.001, 0], [0.36, 0], [0.43, 0.95], [0.45, 0.97], [0.42, 0.97], [0.34, 0.03], [0.001, 0.03]], own(X, "#e2e8f0", { op: 0.45, r: 0.2, side: true }), { seg: 28 }); bk.renderOrder = 2; g.add(bk);
    const wf = X.cyl(0.38, 0.33, 0.82, waterM, { seg: 24 }); wf.position.y = 0.03; g.add(wf); X.tag(g, "Хэмжих сав (ус) — чийгийн засвартай"); mats.push({ k: "W", g, fill: wf, home: [-4.15, 0, SZ] }); })();

  /* ---- 3D: конусын сорил ---- */
  X.add(X.box(4.2, PT, 4.2, "#a3aab3", { m: 0.7, r: 0.4 }), CX, 0, CZ);
  const body = slumpBody(freshM); X.add(body.mesh, CX, PT, CZ); body.mesh.visible = false;
  const cone = new T.Group(); X.add(cone, CX, PT, CZ);
  const coneM = X.mat("#b9c0c8", { m: 0.8, r: 0.3, side: 2 });
  cone.add(X.lathe([[1.0, 0], [0.5, 3.0], [0.52, 3.0], [1.02, 0], [1.0, 0]], coneM, { seg: 40 }));
  [-1, 1].forEach((s) => { const ft = X.box(0.4, 0.03, 0.28, "#9aa3ad", { m: 0.8 }); ft.position.set(s * 1.18, 0, 0); cone.add(ft);
    const hd = new T.Mesh(new T.TorusGeometry(0.16, 0.025, 6, 16, Math.PI), X.mat("#9aa3ad", { m: 0.8, r: 0.3 })); hd.rotation.z = -s * Math.PI / 2; hd.position.set(s * 0.68, 2.0, 0); cone.add(hd); });
  X.tag(cone, "Абрамсын конус 100/200 × 300 мм (EN 12350-2, ASTM C143)");
  const trod = rod(X, 0.08, X.mat("#cbd2d9", { m: 0.85, r: 0.25 })); X.add(trod);
  const RODR = [-1.8, 0.08, -2.4, -1.8, 0.08, 3.6]; seg(trod, ...RODR); X.tag(trod, "Нягтруулах саваа Ø16 × 600 мм (бөмбөрцөг үзүүртэй)");
  const ruler = X.box(0.03, 1, 0.24, "#facc15", { r: 0.5 }); ruler.visible = false; X.add(ruler);
  const DIRX = (CX - KX) / Math.hypot(CX - KX, CZ - KZ), DIRZ = (CZ - KZ) / Math.hypot(CX - KX, CZ - KZ);

  /* ---- 3D: шахалтын пресс ---- */
  const press = new T.Group(); X.add(press, PX, 0, PZ);
  press.add(X.rbox(2.4, 2.0, 2.0, 0.08, "#1e3a8a", { m: 0.3, r: 0.5 }));
  const pscr = X.screen(1.5, 0.62, { px: 360, bg: "#06120c", fg: "#7dffb2" }); pscr.mesh.position.set(0, 1.35, 1.012); press.add(pscr.mesh);
  [[-0.6, 0.55, "#16a34a"], [0.6, 0.55, "#dc2626"]].forEach(([x, y, c]) => { const b = ccyl(X, 0.12, 0.08, c); b.rotation.x = Math.PI / 2; b.position.set(x, y, 1.03); press.add(b); });
  [[-0.95, -0.75], [0.95, -0.75], [-0.95, 0.75], [0.95, 0.75]].forEach(([x, z]) => { const c = X.cyl(0.13, 0.13, 3.4, steel, { m: 0.9, r: 0.2 }); c.position.set(x, 2.0, z); press.add(c);
    const nut = ccyl(X, 0.2, 0.16, "#4b5563", { m: 0.7, seg: 6 }); nut.position.set(x, 6.25, z); press.add(nut); });
  const ch = X.rbox(2.4, 0.8, 2.0, 0.06, "#1e3a8a", { m: 0.3, r: 0.5 }); ch.position.y = 5.4; press.add(ch);
  const sp1 = X.cyl(0.35, 0.35, 0.95, "#9ca3af", { m: 0.85, r: 0.3 }); sp1.position.y = 4.45; press.add(sp1);
  const seat = new T.Mesh(new T.SphereGeometry(0.5, 20, 10, 0, TAU, 0, Math.PI / 2), X.mat("#9ca3af", { m: 0.85, r: 0.3 })); seat.rotation.x = Math.PI; seat.position.y = 4.55; press.add(seat);
  const up = X.cyl(1.1, 1.1, 0.25, "#d1d5db", { m: 0.9, r: 0.2 }); up.position.y = 3.9; press.add(up);
  const ram = new T.Group(); press.add(ram);
  const pis = X.cyl(0.8, 0.8, 0.3, "#9ca3af", { m: 0.9, r: 0.25 }); pis.position.y = 2.0; ram.add(pis);
  const lp = X.cyl(1.1, 1.1, 0.2, "#d1d5db", { m: 0.9, r: 0.2 }); lp.position.y = 2.1; ram.add(lp);
  X.tag(press, "Шахалтын пресс 2000 кН (EN 12390-4, I анги): ачааллын хурд 0.6 ± 0.2 МПа/с");
  const ctray = X.box(5.1, 0.08, 1.8, "#64748b", { m: 0.4, r: 0.5 }); X.add(ctray, TX, 0, TZ);
  const cubes = [0, 1, 2].map((i) => { const m = X.box(1.5, 1.5, 1.5, cubeM); m.visible = false; X.add(m, TX + (i - 1) * 1.65, 0.08, TZ); X.tag(m, "Шоо 150 мм — 20 ± 2 °C усанд арчилсан"); return m; });
  const slot = (i) => [TX + (i - 1) * 1.65, 0.08, TZ];

  /* ---- самбар, шошго ---- */
  // самбарыг өндөрт байрлуулж конусын шошго (S) самбарын бичгийг халхлахгүй
  const bd = board(X, 7.6, 3.8, { px: 1100, y: 2.3 }); X.add(bd.g, -0.2, 0, -2.95);
  X.tag(bd.g, "Самбар: зохиомжийн хүснэгт, өртөг, f_c(t)");
  const lblM = X.label("", [MX + 0.4, 4.7, MZ + 0.6]), lblS = X.label("", [CX, 3.25, CZ], { cls: "big" }), lblP = X.label("", [PX, 6.95, PZ], { cls: "big" });
  X.label("Жин", [SX, 2.35, SZ - 0.7]); X.label("Абрамсын конус", [CX - 1.2, 0.5, CZ + 1.6]); X.label("Шоо 150 мм", [TX, 0.12, TZ + 0.95]);

  /* ---- төлөв ---- */
  let D = design(), Q = [], job = null, Bt = null, slumps = [], ages = [], res = null, tiltA = UPA, spinV = 0, drumF = 0, trayF = 0;
  const shape0 = slumpShape(0, "true");
  let bodyKey = "";
  function setBody(hf, mm, sh) { const k = hf.toFixed(3) + "|" + mm.toFixed(3) + "|" + sh.H.toFixed(1) + "|" + sh.shear; if (k === bodyKey) return; bodyKey = k; body.mesh.visible = hf > 0.004; if (body.mesh.visible) body.set(hf, mm, sh); }
  function coneAt(x, y, z, rz) { cone.position.set(x, y, z); cone.rotation.set(0, 0, rz); }
  function rodRest() { seg(trod, ...RODR); }
  function rodAcross() { const ax = KX - DIRX * 1.3, az = KZ - DIRZ * 1.3; seg(trod, ax, 3.08, az, ax + DIRX * 6, 3.08, az + DIRZ * 6); }
  function setDrum() {
    tilt.rotation.z = tiltA; hw.rotation.z = (tiltA - UPA) * 3;
    mass.visible = drumF > 0.02; const s = 0.45 + 0.55 * Math.cbrt(drumF); mass.scale.set(s, s * 0.8, s);
    tr0.fill.visible = trayF > 0.01; tr0.fill.scale.y = Math.max(0.001, trayF);
  }
  function placeCubes(intact) { cubes.forEach((m, i) => { m.position.set(...slot(i)); m.visible = !!Bt; if (intact) m.material = cubeM; }); }

  function analyze() {
    if (ages.length < 3) { res = null; return null; }
    const pts = ages.map((a) => [a.age, a.age / a.mean]), f = X.linfit(pts);
    const m28 = ages[2].mean, fcmT = D.fcr * CUBE, vals = ages[2].vals;
    res = { m28, fcmT, okT: m28 >= fcmT * 0.97, c1: m28 >= D.fcu + 4, c2: Math.min(...vals) >= D.fcu - 4, finf: f && f.a > 0 ? 1 / f.a : NaN, ab: f && f.a > 0 ? f.b / f.a : NaN, r2: f ? f.r2 : NaN, r7: ages[1].mean / m28 };
    return res;
  }
  function finishText() {
    const r = analyze(); if (!r) return;
    X.step(5); X.step(6);
    const sl = slumps.filter((s) => s.type === "true"), sm = sl.length ? sl[sl.length - 1].S : null;
    X.result(`28 хоногийн шооны дундаж <b>f<sub>cm,cube</sub> = ${r.m28.toFixed(1)} МПа</b> (зорилт ${r.fcmT.toFixed(1)} МПа = f′cr·${CUBE}; анги ${D.k.n}: f<sub>ck,cube</sub> = ${D.fcu} МПа). ` +
      `EN 206 (анхны үйлдвэрлэл): f<sub>cm</sub> ≥ f<sub>ck</sub> + 4 → ${r.c1 ? "✓" : "✗"}, f<sub>ci</sub> ≥ f<sub>ck</sub> − 4 → ${r.c2 ? "✓" : "✗"}. f₇/f₂₈ = ${(r.r7 * 100).toFixed(0)} %. ` +
      `t/f – t шулуун (R² = ${nf(r.r2, 3)}): f<sub>∞</sub> ≈ ${nf(r.finf, 1)} МПа, a/b ≈ ${nf(r.ab, 1)} хоног. ` +
      `w/c = ${D.wc.toFixed(2)}, C = ${D.C.toFixed(0)} кг/м³${sm != null ? `, суулт ${sm.toFixed(0)} мм (${sClass(sm)})` : ""}; өртөг ≈ <b>${Math.round(D.tot / 1000)} мян.₮/м³</b>. ` +
      (r.c1 && r.c2 ? "Зохиомж шаардлага хангана." : "⚠️ Шаардлага хангахгүй — w/c-г бууруулж (цемент нэмэх эсвэл суперпластификатор), хяналтыг сайжруулна."));
  }
  function plotAll() {
    const a = D.ce.a, pts = []; for (const t of [1, 2, 3, 5, 7, 10, 14, 21, 28]) pts.push([t, +(D.fcr * CUBE * gain(t, a)).toFixed(2)]);
    X.plotSet(0, pts); X.plotSet(1, ages.map((g) => [g.age, +g.mean.toFixed(2)]));
  }
  function drawBoard() {
    const d = D;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, `${d.k.n} · ${d.ex.n.split(" — ")[0]} · S${X.p.slump} · Dmax ${DMN[d.di]}`, 18, 30, { f: F(34, 800) });
      const y = kv(c, [["f′cr, МПа", d.fcr.toFixed(1)], ["w/c Абрамс / хязгаар", `${d.wcS.toFixed(2)} / ${d.ex.wc.toFixed(2)}`, d.wcS > d.ex.wc ? "#b45309" : "#0f172a"], ["w/c сонгосон", d.wc.toFixed(2), "#1d4ed8"], ["Ус W, кг/м³", d.W.toFixed(0)], ["Цемент C, кг/м³", d.C.toFixed(0) + (d.cmin ? " min" : ""), d.cmin ? "#b45309" : "#0f172a"],
        ["Бутлаг G, кг/м³", d.CA.toFixed(0)], ["Элс S, кг/м³", d.FA.toFixed(0)], ["Агаар, %", d.air.toFixed(1) + (d.ae ? " AE" : "")]], 22, 92, 480, { fs: 32, lh: 43 });
      const y2 = y + 6, tot = d.tot; let xx = 22; const bw = 480;
      d.cost.forEach(([n, v, col]) => { const w = bw * v / tot; c.fillStyle = col; c.fillRect(xx, y2, w, 34); if (w > 70) txt(c, n, xx + w / 2, y2 + 17, { f: F(21, 800), c: "#fff", a: "center" }); xx += w; });
      txt(c, `${Math.round(tot / 1000)} мян.₮/м³`, 22, y2 + 66, { f: F(36, 800), c: "#0f172a" });
      txt(c, `ρ ${d.rho.toFixed(0)} кг/м³`, 502, y2 + 66, { f: F(26, 700), c: "#475569", a: "right" });
      const a = d.ce.a, curve = []; for (let t = 0.5; t <= 30; t += 0.5) curve.push([t, d.fcr * CUBE * gain(t, a)]);
      const S = [{ pts: curve, c: "#94a3b8", w: 3, dash: [10, 6] }], indiv = []; ages.forEach((g) => g.vals.forEach((v) => indiv.push([g.age, v])));
      S.push({ pts: indiv, c: "#93c5fd", dots: 8, line: false }, { pts: ages.map((g) => [g.age, g.mean]), c: "#1d4ed8", w: 5, dots: 10 });
      const ymax = Math.max(d.fcr * CUBE * 1.2, ...indiv.map((p) => p[1] * 1.08), 20);
      gplot(c, 530, 56, 560, H - 60, S, { xr: [0, 30], yr: [0, Math.ceil(ymax / 10) * 10], xt: [0, 3, 7, 14, 28], xl: "Нас t, хоног", yl: "f_c,cube, МПа", fs: 26,
        lines: [{ y: d.fcu, n: `f_ck,cube ${d.fcu}`, c: "#e11d48" }, { y: d.fcr * CUBE, n: `зорилт ${(d.fcr * CUBE).toFixed(1)}`, c: "#16a34a" }] });
      const sl = slumps[slumps.length - 1];
      txt(c, sl ? `Суулт: ${sl.type === "true" ? sl.S.toFixed(0) + " мм (" + sClass(sl.S) + ")" : sl.type === "shear" ? "зүсэгдсэн" : "нурсан"}` : "f_c(t) = f₂₈·t/(a+bt)", 1085, 30, { f: F(30, 800), c: sl && sl.type !== "true" ? "#b45309" : "#1d4ed8", a: "right" });
    });
  }

  /* ---- ажлын дараалал ---- */
  function enqueue(k) {
    if (k === "batch") { if (Bt || job?.k === "batch" || Q.includes("batch")) { X.note("Замес аль хэдийн бэлэн — параметр өөрчилбөл шинэ замес хийнэ", true); return; } Q.push("batch"); return; }
    if (!Bt && job?.k !== "batch" && !Q.includes("batch")) { Q.push("batch"); X.note("Эхлээд туршилтын замесыг бэлтгэнэ"); }
    if (k === "cube") { const n = ages.length + Q.filter((q) => q === "cube").length + (job?.k === "cube" ? 1 : 0); if (n >= 3) { X.note("3, 7, 28 хоногийн шоо бүгд дарагдсан", true); return; } }
    if (k === "slump" && (Q.includes("slump") || job?.k === "slump")) return;
    Q.push(k);
  }
  function startJob() {
    if (job || !Q.length) return;
    const k = Q.shift(); job = { k, t: 0 };
    if (k === "batch") { mats.forEach((m) => { m.fill.scale.y = 1; m.fill.visible = true; m.g.position.set(...m.home); m.g.rotation.set(0, 0, 0); }); drumF = 0; trayF = 0; X.step(1); job.dur = 9.0; }
    else if (k === "slump") {
      const S0 = +X.p.slump || 75, S = clamp(S0 * Math.exp(X.noise(0.08)) + X.noise(5), 5, 280);
      const harsh = D.sandR < 0.35 || D.C < 285 || D.di === 4;
      const type = S >= 200 ? "collapse" : harsh && S > 60 && Math.random() < 0.55 ? "shear" : "true";
      Object.assign(job, { S, type, sh: slumpShape(S, type), inv: cone.rotation.z > 1, dur: 7.6 }); ruler.visible = false;
    } else if (k === "cube") {
      const i = ages.length, age = AGES[i], f = Bt.fcu28 * gain(age, D.ce.a);
      Object.assign(job, { age, i, vals: [0, 1, 2].map(() => f * (1 + X.noise(0.03))), rec: [false, false, false], dur: 7.2 }); placeCubes(true);
    }
  }
  function endJob() {
    const j = job; if (!j) return; job = null;
    if (j.k === "batch") {
      mats.forEach((m) => { m.fill.scale.y = 0.001; m.fill.visible = false; m.g.position.set(...m.home); m.g.rotation.set(0, 0, 0); });
      tiltA = UPA; drumF = 0; trayF = 1; spinV = 0; stream.visible = false; setDrum();
      Bt = { fcu28: ABR_A * D.ce.k * D.af / ABR_B ** D.wc * (1 + X.noise(0.035)) * CUBE, rho: D.rho * (1 + X.noise(0.006)) };
      placeCubes(true); setS(sdisp.scr, "0.00 кг");
      X.row(["Замес 40 л", "—", `ρ = ${Bt.rho.toFixed(0)} кг/м³`, "—", `C ${D.bat.C.toFixed(1)} · ус ${D.bat.W.toFixed(1)} · элс ${D.bat.FA.toFixed(1)} · бут ${D.bat.CA.toFixed(1)} кг`]); X.step(2);
    } else if (j.k === "slump") {
      setBody(1, 1, j.sh); coneAt(KX, 3.0, KZ, Math.PI);
      if (j.type === "true") { rodAcross(); const top = PT + j.sh.H / 100; ruler.position.set(CX + DIRX * 0.25, top, CZ + DIRZ * 0.25); ruler.scale.y = Math.max(0.01, 3.0 - top); ruler.rotation.y = Math.atan2(DIRX, DIRZ); ruler.visible = true; }
      else { rodRest(); ruler.visible = false; }
      slumps.push({ S: j.S, type: j.type });
      const tt = j.type === "true" ? "жинхэнэ" : j.type === "shear" ? "зүсэгдсэн — давтах" : "нурсан (S > 200 мм)";
      X.row([`Конус ${slumps.length}`, "—", j.type === "true" ? `S = ${j.S.toFixed(0)} мм` : tt, "—", j.type === "true" ? `${sClass(j.S)}, жинхэнэ` : j.type === "collapse" ? "дэлгэрэлт хэмжинэ (EN 12350-8)" : "нягт бус хольц — дахин хийнэ"]);
      if (j.type === "shear") X.note("Зүсэгдсэн суулт — EN 12350-2: шинэ дээжээр давтана; дахин зүсэгдвэл хольц наалдамхай биш", true);
      if (j.type === "collapse") X.note("Нурсан суулт — урсамтгай бетонд конусын дэлгэрэлтийн сорил (EN 12350-8) хэрэглэнэ", true);
      X.step(3);
    } else if (j.k === "cube") {
      for (let i = 0; i < 3; i++) recCube(j, i);
      cubes.forEach((m, i) => { m.position.set(...slot(i)); m.material = crackM; }); ram.position.y = 0;
      const g = { age: j.age, vals: j.vals.slice(), mean: mean(j.vals) }; ages.push(g); plotAll();
      if (ages.length >= 2) X.step(4);
      if (ages.length >= 3) finishText();
    }
    drawBoard(); X.sync();
  }
  function recCube(j, i) {
    if (j.rec[i]) return; j.rec[i] = true; const v = j.vals[i], F = v * 22.5;
    X.row([`Шоо ${j.age} хон-${i + 1}`, j.age, `F = ${F.toFixed(0)} кН`, +v.toFixed(1), i === 2 ? `дундаж ${mean(j.vals).toFixed(1)} МПа` : "элсэн цаг ✓"]);
  }
  function fastAll() {
    if (!slumps.length && !Q.includes("slump") && job?.k !== "slump") Q.push("slump");
    if (!Bt && job?.k !== "batch" && !Q.includes("batch")) Q.unshift("batch");
    let n = ages.length + Q.filter((q) => q === "cube").length + (job?.k === "cube" ? 1 : 0); while (n++ < 3) Q.push("cube");
    for (let g = 0; g < 12 && (job || Q.length); g++) { if (!job) startJob(); endJob(); }
  }

  /* ---- анимаци ---- */
  const mouthW = new T.Vector3(), POUR = new T.Vector3(), _t2 = new T.Vector3();
  mixer.updateWorldMatrix(true, true); mouth.getWorldPosition(mouthW); POUR.set(mouthW.x + 0.6, mouthW.y + 0.55, mouthW.z + 0.45);
  function animBatch(t) {
    const tot = D.bat.CA + D.bat.FA + D.bat.C + D.bat.W || 1; let emptied = 0, shown = "0.00 кг";
    mats.forEach((m, i) => {
      const u = (t - i * 1.4) / 1.4, w = D.bat[m.k] / tot; let cont = 1;
      const mv = (a, b, s, h) => m.g.position.set(lerp(a[0], b[0], s), lerp(a[1], b[1], s) + Math.sin(s * Math.PI) * h, lerp(a[2], b[2], s));
      const sTop = [SX, SCTOP[1], SZ], pour = [POUR.x, POUR.y, POUR.z];
      m.g.rotation.set(0, 0, 0);
      if (u <= 0) m.g.position.set(...m.home);
      else if (u >= 1) { m.g.position.set(...m.home); cont = 0; }
      else if (u < 0.25) mv(m.home, sTop, ease(u / 0.25), 0.5);
      else if (u < 0.4) { m.g.position.set(...sTop); shown = D.bat[m.k].toFixed(2) + " кг"; }
      else if (u < 0.62) mv(sTop, pour, ease((u - 0.4) / 0.22), 0.6);
      else if (u < 0.86) { m.g.position.set(...pour); m.g.rotation.set(0, Math.atan2(-0.45, 0.6), ease((u - 0.62) / 0.1) * 1.9); cont = 1 - clamp((u - 0.66) / 0.18, 0, 1); }
      else { mv(pour, m.home, ease((u - 0.86) / 0.14), 0.4); cont = 0; }
      m.fill.visible = cont > 0.01; m.fill.scale.y = Math.max(0.001, cont); emptied += (1 - cont) * w;
    });
    setS(sdisp.scr, shown);
    let lab = "Материал хийж байна";
    if (t < 5.6) { drumF = emptied; spinV = t > 0.9 ? 1 : 0; }
    else if (t < 7.6) { const m = (t - 5.6) / 2 * 8; spinV = m < 3 || m > 6 ? 1 : 0; drumF = 1; lab = `${m < 3 ? "Холих" : m < 6 ? "Завсар" : "Холих"} ${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, "0")} / 8:00`; }
    else { const u = (t - 7.6) / 1.4; spinV = 1; tiltA = u < 0.3 ? lerp(UPA, DNA, ease(u / 0.3)) : u < 0.75 ? DNA : lerp(DNA, UPA, ease((u - 0.75) / 0.25)); trayF = clamp((u - 0.25) / 0.5, 0, 1); drumF = 1 - trayF; lab = "Буулгаж байна";
      stream.visible = u > 0.25 && u < 0.75; if (stream.visible) { mouth.getWorldPosition(_w); const tp = tr0.g.getWorldPosition(_t2); seg(stream, tp.x, 0.1 + 0.3 * trayF, tp.z, _w.x, _w.y, _w.z); } }
    setL(lblM, lab);
  }
  function animSlump(t, j) {
    const sh = j.sh, sh0 = shape0; let hf = 0, mm = 0;
    if (t < 0.6) { const u = ease(t / 0.6); if (j.inv) coneAt(lerp(KX, CX, u), 3.0 + Math.sin(u * Math.PI) * 1.2, lerp(KZ, CZ, u), Math.PI * (1 - u)); else coneAt(CX, PT, CZ, 0); ruler.visible = false; rodRest(); setBody(0, 0, sh0); return; }
    if (t < 3.6) { const f = (t - 0.6) / 3, Lr = Math.min(2, Math.floor(f * 3)), v = f * 3 - Lr; hf = (Lr + ease(Math.min(1, v * 2.2))) / 3; coneAt(CX, PT, CZ, 0);
      const top = PT + 3 * hf, yb = top - 0.25 * Math.abs(Math.sin(t * Math.PI * 12)); seg(trod, CX + 0.25 * Math.sin(t * 7), yb, CZ + 0.25 * Math.cos(t * 5), CX + 0.25 * Math.sin(t * 7), yb + 6, CZ + 0.25 * Math.cos(t * 5)); setBody(hf, 0, sh0); trayF = 1 - 0.18 * hf; setDrum(); return; }
    if (t < 4.0) { const u = (t - 3.6) / 0.4; seg(trod, CX - 3 + u * 0.8, 3.11, CZ + lerp(0.7, -0.7, u), CX + 3 + u * 0.8, 3.11, CZ + lerp(0.7, -0.7, u)); setBody(1, 0, sh0); return; }
    if (t < 5.0) { const u = ease((t - 4) / 1); rodRest(); coneAt(CX, PT + u * 3.4, CZ, 0); setBody(1, u, sh); return; }
    if (t < 6.0) { const u = ease((t - 5) / 1); coneAt(lerp(CX, KX, u), lerp(PT + 3.4, 3.0, u) + Math.sin(u * Math.PI) * 0.8, lerp(CZ, KZ, u), Math.PI * u); setBody(1, 1, sh); return; }
    coneAt(KX, 3.0, KZ, Math.PI); setBody(1, 1, sh);
    if (j.type === "true") { const u = clamp((t - 6) / 0.6, 0, 1); if (u < 1) { const ax = KX - DIRX * 1.3, az = KZ - DIRZ * 1.3; seg(trod, lerp(-1.8, ax, u), lerp(0.08, 3.08, u), lerp(-2.4, az, u), lerp(-1.8, ax + DIRX * 6, u), lerp(0.08, 3.08, u), lerp(3.6, az + DIRZ * 6, u)); } else rodAcross();
      const top = PT + sh.H / 100, g = clamp((t - 6.6) / 0.6, 0, 1); ruler.visible = g > 0; ruler.position.set(CX + DIRX * 0.25, top, CZ + DIRZ * 0.25); ruler.rotation.y = Math.atan2(DIRX, DIRZ); ruler.scale.y = Math.max(0.01, (3.0 - top) * g); }
  }
  function animCube(t, j) {
    const k = Math.min(2, Math.floor(t / 2.4)), u = t - k * 2.4, m = cubes[k], s = slot(k), fv = j.vals[k], Fm = fv * 22.5;
    cubes.forEach((c, i) => { if (i < k) { c.position.set(...slot(i)); c.material = crackM; } else if (i > k) c.position.set(...slot(i)); });
    let F = 0, ry = 0;
    // зам: өргөх → x-ээр прессийн өмнө → урд баганын хоорондуур z-ээр → доод хавтан дээр (багана нэвтлэхгүй)
    if (u < 0.55) follow(m, [s, [s[0], 2.4, s[2]], [PX, 2.4, s[2]], [PX, 2.4, PZ], [PX, PLAT, PZ]], u / 0.55);
    else if (u < 0.75) { ry = 0.1 * ease((u - 0.55) / 0.2); m.position.set(PX, PLAT + ry, PZ); }
    else if (u < 1.85) { ry = 0.1; const a = (u - 0.75) / 1.1; F = Fm * a; m.position.set(PX, PLAT + ry, PZ); }
    else if (u < 2.05) { ry = 0.1 - 0.1 * ease((u - 1.85) / 0.2); F = Fm * lerp(0.55, 0.05, (u - 1.85) / 0.2); m.material = crackM; recCube(j, k); m.position.set(PX, PLAT + ry, PZ); }
    else { m.material = crackM; recCube(j, k); follow(m, [[PX, PLAT, PZ], [PX, 2.4, PZ], [PX, 2.4, s[2]], [s[0], 2.4, s[2]], s], (u - 2.05) / 0.35); }
    ram.position.y = ry; const sig = F / 22.5;
    setS(pscr, [`F = ${F.toFixed(0)} кН`, `σ = ${sig.toFixed(1)} МПа`, `${j.age} хон · шоо ${k + 1}/3`]);
    setL(lblP, u >= 1.85 && u < 2.4 ? `Эвдрэл: ${Fm.toFixed(0)} кН → ${fv.toFixed(1)} МПа` : `F = ${F.toFixed(0)} кН · ${j.age} хоног`);
  }

  const I = {
    title: "Бетоны хольцын зохиомж (ACI 211.1 / EN 206): конусын суулт, шооны бат бэх 3/7/28 хоног",
    goal: "Өгсөн бат бэхийн анги, ил орчны анги (EN 206), суулт, дүүргэгчийн Dmax-аар <b>ACI 211.1</b>-ийн эзлэхүүний аргаар 1 м³ бетоны найрлагыг тооцоолж, туршилтын замес хийж <b>конусын суулт</b> (EN 12350-2) болон <b>150 мм шооны шахалтын бат бэх</b>ийг 3, 7, 28 хоногт (EN 12390-3) тодорхойлж, f<sub>c</sub>(t) муруй, зохиомжийн тохирол ба 1 м³-ийн өртгийг үнэлэх.",
    kit: ["Хазайдаг бөмбөрт холигч 60 л", "Платформын жин 150 кг / 10 г, хэмжих сав", "Абрамсын конус 100/200×300 мм, суурь хавтан, Ø16 мм нягтруулах саваа, шугам", "150 мм-ийн ган шооны хэв (9 ш), арчилгааны усан сав 20 ± 2 °C", "Шахалтын пресс 2000 кН (EN 12390-4)", "Цемент, элс (FM), бутлаг 5–20 мм, ус, нэмэлт бодис"],
    theory: "<p><b>Зорилтот дундаж бат бэх</b> (ACI 318): s мэдэгдэж байвал f′<sub>cr</sub> = max(f′<sub>c</sub> + 1.34s; f′<sub>c</sub> + 2.33s − 3.5) (f′<sub>c</sub> ≤ 35 МПа), их бат бэхэд max(f′<sub>c</sub> + 1.34s; 0.9f′<sub>c</sub> + 2.33s); статистикгүй үед f′<sub>c</sub> + 7 / + 8.3 / 1.1f′<sub>c</sub> + 5.</p>" +
      "<p><b>Абрамсын хууль:</b> f<sub>c</sub> = A / B<sup>w/c</sup> (энд A = 117.6 МПа, B = 13 — CEM I 42.5, цилиндр); агаар 1 %-иар нэмэгдэхэд бат бэх ≈ 4.5 % буурна. w/c = min(бат бэхээр, EN 206-ийн орчны хязгаар: XC1 0.65, XC3/XF1 0.55, XF3/XA2 0.50, XF4 0.45), C = max(W/(w/c), C<sub>min</sub>).</p>" +
      "<p><b>ACI 211.1 алхам:</b> ус W суулт ба Dmax-аас (хүснэгт 6.3.3; агаар оруулсан бетонд бага), пластификатор усыг 8 %, суперпластификатор 20 % бууруулна; бутлагийн эзлэхүүн b/b₀ = 0.66 − 0.1(FM − 2.4) (Dmax 20 мм) × 1600 кг/м³; элсийг <b>үнэмлэхүй эзлэхүүн</b>ээр: V<sub>элс</sub> = 1 − (W/ρ<sub>w</sub> + C/ρ<sub>c</sub> + G/ρ<sub>G</sub> + агаар). Чийгийн засвар: элсний чөлөөт ус = m<sub>элс</sub>(w − абсорбц) нь замесын уснаас хасагдана.</p>" +
      "<p><b>Бат бэхийн өсөлт</b> (ACI 209): f<sub>c</sub>(t) = f<sub>28</sub>·t/(a + b·t), b = (28 − a)/28; CEM I 42.5: a = 4 (f₇ ≈ 0.70 f₂₈), 52.5 R: a = 2.3, пуццолантай: a = 6. t/f<sub>c</sub> = a/f₂₈ + (b/f₂₈)·t — шулуун. Шоо/цилиндр ≈ 1.22. <b>Суултын анги</b> (EN 206): S1 10–40, S2 50–90, S3 100–150, S4 160–210, S5 ≥ 220 мм.</p>",
    safety: "Холигчийг зогсоосны дараа л гараа бөмбөрт хийнэ; хувцасны сул хэсгийг эргэх хэсгээс хол байлгана. Цемент арьс, нүдийг түлдэг (pH ≈ 13) — бээлий, нүдний шил зүүнэ. Прессийн хамгаалалтын хаалтыг хаасны дараа ачаална; эвдэрсэн шооны хэлтэрхий үсэрч болно.",
    steps: ["Бетоны анги, ил орчны анги (EN 206), суулт, Dmax, цементийн төрлийг сонгоно", "ACI 211.1: f′cr → w/c (Абрамс ба орчны хязгаар) → ус → цемент → бутлаг → элс; элсний чийгээр засна", "40 л замесыг жигнэж холигчид хийнэ: бутлаг → элс → цемент → ус; 3 мин холих, 3 мин завсар, 2 мин холих (ASTM C192)",
      "Конусын сорил: 3 үе, үе бүрд 25 цохилт, конусыг 2–5 с-д босоо өргөж суултыг хамгийн өндөр цэгээр хэмжинэ", "150 мм шоог 20 ± 2 °C усанд арчилж 3, 7 хоногт 3-аад шоог 0.6 МПа/с хурдаар дарна", "28 хоногийн шоог дарж f_c(t) муруй байгуулж зорилттой харьцуулна", "t/f – t шулуунаас f∞, a/b-г олж зохиомжийн дүгнэлт, өртгийг гаргана"],
    params: [
      { k: "cls", n: "Бат бэхийн анги", opts: Object.entries(CLS).map(([k, v]) => [k, v.n]), v: "C30" },
      { k: "expo", n: "Ил орчны анги (EN 206)", opts: Object.entries(EXPO).map(([k, v]) => [k, v.n]), v: "XF3" },
      { k: "slump", n: "Зорилтот суулт", u: "мм", min: 20, max: 230, step: 5, v: 90 },
      { k: "dmax", n: "Бутлагийн Dmax", opts: DMN.map((n, i) => [String(i), n + " мм"]), v: "2" },
      { k: "cem", n: "Цемент", opts: Object.entries(CEM).map(([k, v]) => [k, v.n]), v: "c425" },
      { k: "adm", n: "Хуванцаржуулагч нэмэлт", opts: Object.entries(ADM).map(([k, v]) => [k, v.n]), v: "pl" },
      { k: "sd", n: "Үйлдвэрлэлийн стандарт хазайлт", opts: [["3.5", "s = 3.5 МПа (сайн хяналт)"], ["5", "s = 5 МПа (дундаж)"], ["0", "Статистикгүй (ACI 318 хүснэгт)"]], v: "5" },
      { k: "fm", n: "Элсний модуль FM", min: 2.3, max: 3.1, step: 0.05, v: 2.7 },
      { k: "ws", n: "Элсний чийг", u: "%", min: 0, max: 8, step: 0.5, v: 4 },
    ],
    actions: [{ k: "batch", n: "Замес бэлтгэж холих", pri: true, icon: "play" }, { k: "slump", n: "Конусын сорил", icon: "check" }, { k: "cube", n: "Шоо дарах (3 → 7 → 28 хоног)", icon: "bolt" }, { k: "fast", n: "Бүгдийг хурдан гүйцээх", icon: "zap" }],
    chart: { x: "Нас t, хоног", y: "f_c,cube, МПа", type: "both", xr: [0, 30], series: [{ n: "Зохиомж f_cm(t)", c: "#94a3b8" }, { n: "Хэмжсэн (3 шооны дундаж)", c: "#2563eb" }] },
    cols: ["Сорил", "Нас, хон", "Хэмжсэн", "f_c, МПа", "Тайлбар"],
    view: { pos: [0.5, 10.4, 17.6], target: [0.5, 2.6, -0.2] },
    reset() {
      D = design(); Q = []; job = null; Bt = null; slumps = []; ages = []; res = null; tiltA = UPA; spinV = 0; drumF = 0; trayF = 0;
      mats.forEach((m) => { m.fill.scale.y = 1; m.fill.visible = true; m.g.position.set(...m.home); m.g.rotation.set(0, 0, 0); });
      stream.visible = false; setDrum(); coneAt(CX, PT, CZ, 0); rodRest(); ruler.visible = false; bodyKey = ""; setBody(0, 0, shape0); ram.position.y = 0; placeCubes(true);
      X.plotClear(); X.chartCfg({ lines: [{ y: D.fcu, n: "f_ck,cube", c: "#e11d48" }, { y: +(D.fcr * CUBE).toFixed(1), n: "зорилт f_cm", c: "#16a34a" }] }); plotAll();
      X.result(null); X.step(0); setS(pscr, ["F = 0 кН", "σ = 0.0 МПа", "бэлэн"]); setS(sdisp.scr, "0.00 кг"); setL(lblP, "Пресс 2000 кН"); setL(lblS, `S = ${X.p.slump} мм (зорилт)`); setL(lblM, "Холигч 60 л");
      drawBoard();
      if (D.wcS < 0.28) X.note("Шаардлагатай w/c < 0.28 — ийм бат бэхэд цахиурын тоос, суперпластификатор, сайн хяналт хэрэгтэй", true);
      if (D.ex.sr && !D.ce.sr) X.note("XA2 орчинд сульфатад тэсвэртэй цемент (SR) хэрэглэх нь зүйтэй", true);
      if (D.fck < D.ex.fmin) X.note(`${D.ex.n.split(" — ")[0]} орчинд хамгийн бага анги C${D.ex.fmin}/${D.ex.fmin + 7}`, true);
    },
    onParam() { X.clearRows(); I.reset(); },
    onAction(k) { if (k === "fast") fastAll(); else enqueue(k); if (k !== "fast") startJob(); },
    tick(dt) {
      if (!job && Q.length) startJob();
      if (job) {
        job.t += dt; const t = Math.min(job.t, job.dur);
        if (job.k === "batch") animBatch(t); else if (job.k === "slump") { animSlump(t, job); setL(lblS, t < 3.6 ? `Дүүргэж нягтруулж байна (${Math.min(3, Math.floor((t - 0.6) / 1) + 1)}/3 үе)` : t < 5 ? "Конусыг өргөж байна" : job.type === "true" ? `S = ${job.S.toFixed(0)} мм · ${sClass(job.S)}` : job.type === "shear" ? "Зүсэгдсэн суулт!" : "Нурсан суулт!"); }
        else if (job.k === "cube") animCube(t, job);
        if (job.t >= job.dur) endJob();
      } else if (spinV) spinV = 0;
      if (spinV) spin.rotation.y += dt * 2.9;
      if (job?.k === "batch") setDrum();
      if (!job) { const sl = slumps[slumps.length - 1]; setL(lblS, sl ? (sl.type === "true" ? `S = ${sl.S.toFixed(0)} мм · ${sClass(sl.S)}` : sl.type === "shear" ? "Зүсэгдсэн — давтах" : "Нурсан") : `S = ${X.p.slump} мм (зорилт)`);
        setL(lblM, Bt ? "Хольц бэлэн (40 л)" : "Холигч 60 л"); setL(lblP, ages.length ? `${ages[ages.length - 1].age} хоног: ${ages[ages.length - 1].mean.toFixed(1)} МПа` : "Пресс 2000 кН"); }
    },
    read() {
      const sl = slumps[slumps.length - 1], a28 = ages.find((a) => a.age === 28);
      return [["f′cr", D.fcr.toFixed(1), "МПа"], ["w/c", D.wc.toFixed(2)], ["Цемент C", D.C.toFixed(0), "кг/м³"], ["Ус W", D.W.toFixed(0), "кг/м³"], ["Агаар", D.air.toFixed(1), "%"],
        ["Суулт", sl ? (sl.type === "true" ? sl.S.toFixed(0) : sl.type === "shear" ? "зүсэгдсэн" : "нурсан") : "—", sl && sl.type === "true" ? "мм" : ""], ["f_cm,cube 28 хон", a28 ? a28.mean.toFixed(1) : "—", a28 ? "МПа" : ""], ["Өртөг", Math.round(D.tot / 1000), "мян.₮/м³"]];
    },
    busy: () => !!job || Q.length > 0,
    snap: () => ({ Bt, slumps, ages }),
    load(s) {
      if (!s) return; job = null; Q = []; D = design();
      Bt = s.Bt && Number.isFinite(+s.Bt.fcu28) ? { fcu28: +s.Bt.fcu28, rho: +s.Bt.rho || D.rho } : null;
      slumps = (s.slumps || []).map((x) => ({ S: +x.S || 0, type: ["true", "shear", "collapse"].includes(x.type) ? x.type : "true" }));
      ages = (s.ages || []).slice(0, 3).map((a) => ({ age: +a.age || 0, vals: (a.vals || []).map((v) => +v || 0), mean: +a.mean || 0 }));
      mats.forEach((m) => { m.fill.visible = !Bt; m.fill.scale.y = Bt ? 0.001 : 1; m.g.position.set(...m.home); m.g.rotation.set(0, 0, 0); });
      trayF = Bt ? 1 : 0; drumF = 0; tiltA = UPA; setDrum(); placeCubes(true); cubes.forEach((m, i) => { if (ages.length) m.material = crackM; });
      const sl = slumps[slumps.length - 1]; if (sl) { const sh = slumpShape(sl.S, sl.type); bodyKey = ""; setBody(1, 1, sh); coneAt(KX, 3.0, KZ, Math.PI); if (sl.type === "true") rodAcross(); }
      plotAll(); drawBoard(); if (ages.length >= 3) analyze();
    },
  };
  shadow(mixer); shadow(press); shadow(cone); shadow(sc);
  return I;
};

/* ======================= perm — ус нэвчилт, шингээлт ======================= */
// манометр: {g, set(v)} — нүүр +z тийш, 270° хуваарь
function gauge(X, o = {}) {
  const r = o.r || 0.32, g = new T.Group(), max = o.max || 1, [cv, c] = canvas(256, 256), a0 = -Math.PI * 0.75, a1 = Math.PI * 0.75;
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  for (let i = 0; i <= 50; i++) { const a = lerp(a0, a1, i / 50), l = i % 10 === 0 ? 20 : i % 5 === 0 ? 14 : 8; c.strokeStyle = "#111827"; c.lineWidth = i % 10 ? 1.5 : 3; c.beginPath(); c.moveTo(Math.sin(a) * 112, -Math.cos(a) * 112); c.lineTo(Math.sin(a) * (112 - l), -Math.cos(a) * (112 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= 5; i++) { const a = lerp(a0, a1, i / 5); c.fillText(String(+(max * i / 5).toFixed(2)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(19, 700); c.fillStyle = "#475569"; c.fillText(o.unit || "МПа", 0, 46);
  if (o.mark != null) { const a = lerp(a0, a1, o.mark / max); c.strokeStyle = "#dc2626"; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 103, a - Math.PI / 2 - 0.07, a - Math.PI / 2 + 0.07); c.stroke(); }
  const body = ccyl(X, r, 0.14, o.body || "#9aa3ad", { m: 0.8, r: 0.3, seg: 32 }); body.rotation.x = Math.PI / 2; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.022, 8, 36), X.mat("#cbd2d9", { m: 0.85, r: 0.25 })); bez.position.z = 0.07; g.add(bez);
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.071; g.add(face);
  const ng = new T.BoxGeometry(0.016, r * 0.8, 0.006); ng.translate(0, r * 0.32, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.078; g.add(needle);
  const hub = ccyl(X, 0.025, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.08; g.add(hub);
  const set = (v) => { needle.rotation.z = -lerp(a0, a1, clamp(fin(v) / max, 0, 1)); }; set(0);
  return { g, set };
}
// задгай үзүүр (хуваагдсан шооны нүүр): нэвчилтийн фронтыг зурна. d — мм (0..150), seed — жигд бус байдал
function drawSplit(c, S, d, seed, o = {}) {
  const rnd = srand(seed), k = S / 150;
  c.fillStyle = "#a9adb1"; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = rnd() * S, y = rnd() * S, r = (2 + rnd() * 9) * k; c.fillStyle = ["#8b8f95", "#b9b2a6", "#7b7f86", "#c4bfb5"][i % 4]; c.beginPath(); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU, rr2 = r * (0.65 + rnd() * 0.5); j ? c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2) : c.moveTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } c.closePath(); c.fill(); }
  for (let i = 0; i < 260; i++) { c.fillStyle = rnd() < 0.5 ? "rgba(40,40,44,.25)" : "rgba(250,250,245,.25)"; c.fillRect(rnd() * S, rnd() * S, 1.5 * k + 0.5, 1.5 * k + 0.5); }
  if (d > 0.5) {
    const a = Math.min(75, 37.5 + 0.7 * d), N = 48, ph = rnd() * 6;
    c.fillStyle = "rgba(38,52,66,0.55)"; c.beginPath(); c.moveTo((75 - a) * k, S);
    for (let i = 0; i <= N; i++) { const x = -1 + 2 * i / N, h = d * Math.pow(Math.max(0, 1 - x * x), 0.42) * (1 + 0.09 * Math.sin(x * 3.1 + ph) + 0.05 * Math.sin(x * 7.3 + ph * 2) + 0.025 * Math.sin(x * 15 + ph * 3)); c.lineTo((75 + x * a) * k, S - Math.max(0, h) * k); }
    c.lineTo((75 + a) * k, S); c.closePath(); c.fill();
    c.strokeStyle = "rgba(20,30,40,.7)"; c.lineWidth = Math.max(1, 1.2 * k); c.stroke();
  }
  if (o.mark && d > 0.5) { c.strokeStyle = "#facc15"; c.lineWidth = 2.2 * k + 1; c.setLineDash([6 * k, 4 * k]); c.beginPath(); c.moveTo(8 * k, S - d * k); c.lineTo(S - 8 * k, S - d * k); c.stroke(); c.setLineDash([]); }
  c.fillStyle = "rgba(30,64,120,.35)"; c.fillRect((75 - 37.5) * k, S - 3 * k, 75 * k, 3 * k);
}

BM.perm = (X) => {
  const CURE = { "1": { n: "1 хоног хэвэнд, дараа нь агаарт", k: 6.0, A: 0.9, S: 1.9 }, "7": { n: "7 хоног чийгтэй арчилгаа", k: 2.2, A: 0.35, S: 1.3 }, "28": { n: "28 хоног усанд (20 °C)", k: 1, A: 0, S: 1 } };
  const ADM = { none: { n: "Нэмэлтгүй (CEM I 42.5)", k: 1, A: 0, S: 1, cs: 1 }, fa: { n: "Үнс 25 % (ДЦС-ийн F анги)", k: 0.45, A: -0.2, S: 0.8, cs: 1.6 }, sf: { n: "Цахиурын тоос 8 %", k: 0.18, A: -0.5, S: 0.6, cs: 1.15 }, cry: { n: "Кристалл тусгаарлагч нэмэлт", k: 0.3, A: -0.3, S: 0.7, cs: 1.0 } };
  const RZ = -1.35, CELLX = [-6.7, -4.6, -2.5], JX = -5.4, JZ = 1.75, HX = -3.2, HZ = 0.0, BX = 0.9, BZ = 1.7, OX = 0.9, OZ = -2.15, WX = 3.4, WZ = -2.0, SPX = 3.8, SPZ = 1.75, VSX = -0.95;
  const H = 500 / 9.81, TT = 72 * 3600, SCH = [60, 300, 600, 1200, 1800, 3600, 7200, 10800, 14400, 18000, 21600], AREA = Math.PI * 50 * 50;
  const cur = () => CURE[X.p.cure] || CURE["28"], adm = () => ADM[X.p.adm] || ADM.none;
  function model() {
    const wc = clamp(+X.p.wc || 0.5, 0.3, 0.8), cu = cur(), ad = adm(), cs = X.p.cure === "1" ? ad.cs : X.p.cure === "7" ? Math.sqrt(ad.cs) : 1, kf = cu.k * ad.k * cs;
    const d = Math.min(150, 30 * 10 ** (2.33 * (wc - 0.5)) * Math.sqrt(kf));
    const A = clamp(2.2 + 6.5 * (wc - 0.35) + cu.A + ad.A, 1.2, 9), Ab = A * 1.25, rhoD = 2.36 - 0.25 * (wc - 0.35), vpv = Ab * rhoD;
    const S = 0.005 * 10 ** (1.5 * (wc - 0.5)) * cu.S * ad.S * Math.sqrt(cs);
    return { wc, cu, ad, kf, d, A, Ab, rhoD, vpv, S };
  }
  const kOf = (dmm, vpv) => (dmm / 1000) ** 2 * (vpv / 100) / (2 * H * TT);   // Валента: d = √(2kht/ν)
  const wGrade = (k) => { const kc = k * 100, Wt = [[2e-8, "< W2"], [7e-9, "W2"], [2e-9, "W4"], [6e-10, "W6"], [1e-10, "W8"], [6e-11, "W10"], [2e-11, "W12"]]; for (const [b, n] of Wt) if (kc > b) return n; return "≥ W14"; };
  const dCls = (d) => d <= 30 ? "маш бага (≤ 30 мм)" : d <= 50 ? "бага (≤ 50 мм, ус үл нэвтрэх)" : d < 150 ? "их (> 50 мм)" : "нэвт гарсан";
  const aCls = (a) => a < 3 ? "бага (< 3 %, сайн)" : a <= 5 ? "дунд (3–5 %)" : "их (> 5 %, муу)";
  const sCls = (s) => s < 0.003 ? "маш бага" : s < 0.006 ? "бага" : s < 0.01 ? "дунд" : "их";

  /* ---- материал ---- */
  const [ccv] = concTex({ base: "#8c9095", seed: 21, n: 900, agg: 1.6, pores: 40 }), concM = own(X, "#ffffff", { r: 0.9, map: ctex(ccv) });
  const steelM = X.mat("#56606d", { m: 0.7, r: 0.4 }), darkM = X.mat("#3f4652", { m: 0.5, r: 0.45 }), rodM = X.mat("#c3c9d1", { m: 0.9, r: 0.25 });
  const waterM = own(X, "#6fb8ec", { r: 0.08, op: 0.55 });
  const [scv, sctx] = canvas(256, 256), splitTex = ctex(scv), splitM = new T.MeshStandardMaterial({ map: splitTex, roughness: 0.9 });

  /* ---- 3D: EN 12390-8 нэвчилтийн төхөөрөмж (3 үүр) ---- */
  const cells = CELLX.map((x, i) => {
    const g = new T.Group(); X.add(g, x, 0, RZ);
    g.add(X.box(1.9, 0.35, 1.9, steelM)); const seal = new T.Mesh(new T.TorusGeometry(0.4, 0.035, 8, 32), X.mat("#111827", { r: 0.8 })); seal.rotation.x = Math.PI / 2; seal.position.y = 0.36; g.add(seal);
    const cube = X.box(1.5, 1.5, 1.5, concM); cube.position.y = 0.37; g.add(cube);
    const clampG = new T.Group(); g.add(clampG);
    const tp = X.box(1.9, 0.22, 1.9, steelM); tp.position.y = 1.87; clampG.add(tp);
    [[-0.84, -0.84], [0.84, -0.84], [-0.84, 0.84], [0.84, 0.84]].forEach(([a, b]) => { const r0 = X.cyl(0.055, 0.055, 2.05, rodM); r0.position.set(a, 0.33, b); clampG.add(r0); const n = ccyl(X, 0.11, 0.12, darkM, { seg: 6 }); n.position.set(a, 2.15, b); clampG.add(n); });
    const vk = ccyl(X, 0.1, 0.12, "#dc2626"); vk.position.set(0.55, 0.2, -1.05); vk.rotation.x = Math.PI / 2; g.add(vk);
    X.tag(cube, `Сорьц ${i + 1}: 150 мм шоо — доод талд Ø75 мм талбайд 500 кПа ус`);
    return { g, cube, clampG };
  });
  X.add(X.tube([[CELLX[0], 0.25, -2.8], [VSX, 0.25, -2.8]], 0.045, "#64748b", { seg: 8 }), 0, 0, 0);
  CELLX.forEach((x) => X.add(X.tube([[x, 0.25, -2.8], [x, 0.2, -2.35]], 0.035, "#64748b", { seg: 6 }), 0, 0, 0));
  const ves = new T.Group(); X.add(ves, VSX, 0, -2.85); ves.add(X.cyl(0.42, 0.42, 1.9, "#94a3b8", { m: 0.6, r: 0.35 })); const vtop = new T.Mesh(new T.SphereGeometry(0.42, 20, 10, 0, TAU, 0, Math.PI / 2), X.mat("#94a3b8", { m: 0.6, r: 0.35 })); vtop.position.y = 1.9; ves.add(vtop);
  const pg = gauge(X, { max: 1, unit: "МПа", mark: 0.5, r: 0.34 }); pg.g.position.set(0, 2.74, 0.0); ves.add(pg.g); const pst = X.cyl(0.04, 0.04, 0.2, "#64748b", { m: 0.6 }); pst.position.y = 2.28; ves.add(pst);
  X.tag(ves, "Даралтат сав (ус + шахсан агаар) ба манометр — 500 ± 50 кПа");
  const ptm = meter(X, 1.0, 0.6, { label: "ХУГАЦАА" }); X.add(ptm.g, -1.6, 0, 2.6);
  /* ---- хагалах төхөөрөмж ---- */
  const jig = new T.Group(); X.add(jig, JX, 0, JZ);
  jig.add(X.box(2.2, 0.14, 1.4, darkM)); [-0.95, 0.95].forEach((x) => { const p = X.box(0.16, 2.6, 0.3, "#475569", { m: 0.5 }); p.position.set(x, 0.14, 0); jig.add(p); });
  const jb = X.box(2.2, 0.3, 0.5, "#475569", { m: 0.5 }); jb.position.y = 2.74; jig.add(jb);
  const bstrip = X.box(1.7, 0.06, 0.16, rodM); bstrip.position.y = 0.14; jig.add(bstrip);
  const jram = new T.Group(); jig.add(jram); const scw = X.cyl(0.07, 0.07, 1.0, rodM); scw.position.y = 1.78; jram.add(scw); const tstrip = X.box(1.7, 0.06, 0.16, rodM); tstrip.position.y = 1.72; jram.add(tstrip);
  const hwh = new T.Mesh(new T.TorusGeometry(0.3, 0.03, 6, 24), darkM); hwh.rotation.x = Math.PI / 2; hwh.position.y = 3.15; jram.add(hwh);
  X.tag(jig, "Хагалах төхөөрөмж — шооны дээд, доод талд ган туузаар шугаман ачаалал өгч хоёр хувааж хагална");
  const crack = X.box(1.52, 1.5, 0.012, X.mat("#1f2937", { r: 0.9 })); crack.visible = false; jig.add(crack); crack.position.y = 0.2;
  // хоёр хагас: A зогсоо (хагарсан нүүр +z), B урагш хөмөрнө (хагарсан нүүр дээш)
  const half = (face) => { const mats = [concM, concM, concM, concM, face === 4 ? splitM : concM, face === 5 ? splitM : concM]; const geo = new T.BoxGeometry(1.5, 1.5, 0.75); geo.translate(0, 0.75, face === 4 ? -0.375 : -0.375); return new T.Mesh(geo, mats); };
  const hA = half(4); X.add(hA, HX, 0, HZ + 0.7); hA.visible = false;
  const hB = half(5), hBp = new T.Group(); X.add(hBp, HX, 0, HZ + 1.45); hBp.add(hB); hB.visible = false;
  X.tag(hA, "Хагарсан нүүр: бараан хэсэг — нэвчсэн усны фронт; хамгийн их гүн d_max-ыг мм-ээр хэмжинэ");
  const rulerH = X.box(0.04, 1.5, 0.06, "#facc15", { r: 0.5 }); rulerH.visible = false; X.add(rulerH, HX + 0.84, 0, HZ + 0.73);

  /* ---- 3D: хатаах шүүгээ, усан сав, жин (гидростатик) ---- */
  const oven = new T.Group(); X.add(oven, OX, 0, OZ); oven.add(X.rbox(2.2, 2.3, 1.8, 0.08, "#e7ebf0", { r: 0.5 }));
  const owin = X.box(1.3, 1.0, 0.02, own(X, "#1f2937", { op: 0.55, r: 0.2 })); owin.position.set(-0.15, 0.55, 0.91); oven.add(owin);
  const oscr = X.screen(0.7, 0.24, { px: 200, bg: "#111827", fg: "#fca5a5", init: "105 °C" }); oscr.mesh.position.set(-0.4, 1.95, 0.905); oven.add(oscr.mesh);
  const oh = X.box(0.08, 0.7, 0.1, "#475569"); oh.position.set(0.75, 0.7, 0.95); oven.add(oh); const shelf = X.box(1.8, 0.03, 1.4, "#94a3b8", { m: 0.6 }); shelf.position.set(0, 0.62, 0); oven.add(shelf);
  X.tag(oven, "Хатаах шүүгээ 105 ± 5 °C — тогтмол масс хүртэл (ASTM C642)");
  const tank = new T.Group(); X.add(tank, WX, 0, WZ);
  const tk = tray(X, 2.5, 1.1, 1.7, null, { c: "#cbd5e1", t: 0.05 }); tank.add(tk.g);
  const tw = X.box(2.4, 0.9, 1.6, waterM); tw.position.y = 0.05; tw.renderOrder = 2; tank.add(tw);
  const tscr = X.screen(0.8, 0.26, { px: 200, bg: "#111827", fg: "#93c5fd", init: "20 °C" }); tscr.mesh.position.set(0.7, 0.75, 0.88); tank.add(tscr.mesh);
  X.tag(tank, "Усан сав (халаагууртай) — 48 ц дэвтээх, 5 ц буцалгах");
  const stand = new T.Group(); X.add(stand, BX, 0, BZ);
  const st = X.box(1.9, 0.08, 1.6, "#cbd5e1", { m: 0.3 }); st.position.y = 1.9; stand.add(st);
  [[-0.85, -0.7], [0.85, -0.7], [-0.85, 0.7], [0.85, 0.7]].forEach(([x, z]) => { const l = X.box(0.08, 1.9, 0.08, "#94a3b8", { m: 0.5 }); l.position.set(x, 0, z); stand.add(l); });
  const bk = X.lathe([[0.001, 0], [0.5, 0], [0.56, 0.95], [0.58, 0.97], [0.55, 0.97], [0.48, 0.03], [0.001, 0.03]], own(X, "#e2e8f0", { op: 0.4, r: 0.15, side: true }), { seg: 28 }); bk.renderOrder = 2; stand.add(bk);
  const bw2 = X.cyl(0.5, 0.54, 0.88, waterM, { seg: 24 }); bw2.position.y = 0.04; bw2.renderOrder = 1; stand.add(bw2);
  const wire = X.cyl(0.008, 0.008, 1.32, "#334155"); wire.position.y = 0.58; stand.add(wire);
  const basket = X.cyl(0.46, 0.46, 0.5, own(X, "#64748b", { op: 0.5, side: true }), { open: true, seg: 16 }); basket.position.y = 0.06; stand.add(basket);
  const bal = balance(X, { w: 1.4, d: 1.3, square: true }); bal.g.position.y = 1.98; stand.add(bal.g); const BTOP = 1.98 + bal.top;
  X.tag(stand, "Жин 0.01 г, доод дэгээтэй — гидростатик жигнэлт (усан дахь масс D)");
  /* ---- C642 сорьц (100 мм шоо), C1585 диск ---- */
  const spec = X.box(0.75, 0.75, 0.75, concM); X.add(spec, OX - 0.2, 0.65, OZ); X.tag(spec, "ASTM C642 сорьц: 75 мм шоо (≥ 350 см³)");
  const sp = tray(X, 2.0, 0.24, 1.5, null, { c: "#94a3b8", t: 0.04 }); X.add(sp.g, SPX, 0, SPZ);
  const spw = X.box(1.9, 0.11, 1.4, waterM); spw.position.y = 0.04; spw.renderOrder = 2; sp.g.add(spw);
  [-0.3, 0.3].forEach((z) => { const r0 = ccyl(X, 0.04, 1.8, own(X, "#e5f2fb", { op: 0.6 })); r0.rotation.z = Math.PI / 2; r0.position.set(0, 0.09, z); sp.g.add(r0); });
  const [dcv, dctx] = canvas(128, 128), dtex = ctex(dcv);
  const disc = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.5, 32), [X.mat("#111827", { r: 0.6 }), own(X, "#dbe7f0", { r: 0.2, m: 0.05 }), new T.MeshStandardMaterial({ map: dtex, roughness: 0.9 })]);
  const DHOME = [SPX, 0.13 + 0.25, SPZ]; X.add(disc, ...DHOME); X.tag(disc, "ASTM C1585 диск Ø100×50 мм — хажуу битүүмжилсэн, доод нүүр 1–3 мм усанд");
  const stm = meter(X, 1.0, 0.6, { label: "√t, с½" }); X.add(stm.g, 6.0, 0, 2.3);
  /* ---- самбар, overlay ---- */
  const bd = board(X, 3.8, 3.1, { px: 820, y: 1.35 }); X.add(bd.g, 6.35, 0, -2.95); X.tag(bd.g, "Самбар: d_max – w/c, шингээлтийн үр дүн");
  // жижиг overlay (зүүн дээд буланд) — нэвчилтийн үүрнүүд, шошгыг халхлахгүй
  const ov = X.overlay({ title: "Нэвчилтийн фронт", w: 190, h: 190, hidden: true });
  const lblP = X.label("", [-3.6, 2.45, RZ], { cls: "big" }), lblH = X.label("", [HX, 2.0, HZ + 0.8], { cls: "big" }), lblB = X.label("", [BX, 3.0, BZ], { cls: "big" });
  X.label("Хагалах төхөөрөмж", [JX, 3.2, JZ]); X.label("ASTM C1585", [SPX, 1.2, SPZ + 0.7]);

  /* ---- төлөв ---- */
  let M = model(), Q = [], job = null, pen = null, abs = null, sor = null, hist = [], dNow = 0, ovSeed = 7;
  function drawDisc(wet) { const c = dctx; c.fillStyle = "#a6aaae"; c.fillRect(0, 0, 128, 128); const rnd = srand(5); for (let i = 0; i < 160; i++) { c.fillStyle = rnd() < 0.5 ? "rgba(60,60,64,.3)" : "rgba(240,240,236,.3)"; c.fillRect(rnd() * 128, rnd() * 128, 2, 2); } c.fillStyle = `rgba(40,55,70,${0.55 * clamp(wet, 0, 1)})`; c.fillRect(0, 0, 128, 128); dtex.needsUpdate = true; }
  function drawOv(d, tH, p) {
    const o = ov.ctx, W = ov.W, Hh = ov.H; o.fillStyle = "#0b1020"; o.fillRect(0, 0, W, Hh);
    const S = 132, x0 = (W - S) / 2, y0 = 24; o.save(); o.translate(x0, y0); drawSplit(o, S, d, ovSeed, { mark: true }); o.restore();
    o.strokeStyle = "#e2e8f0"; o.lineWidth = 1.5; o.strokeRect(x0, y0, S, S);
    // усны даралт доороос дээш (Ø75 мм талбай)
    o.fillStyle = "#60a5fa"; for (let i = 0; i < 3; i++) { const x = x0 + S / 2 - 18 + i * 18; o.beginPath(); o.moveTo(x, y0 + S + 3); o.lineTo(x - 5, y0 + S + 12); o.lineTo(x + 5, y0 + S + 12); o.closePath(); o.fill(); }
    txt(o, `${(p * 1000).toFixed(0)} кПа · Ø75 мм`, x0 + S / 2, y0 + S + 24, { f: F(11, 700), c: "#93c5fd", a: "center" });
    txt(o, `t = ${tH.toFixed(1)} ц`, 6, 5, { f: F(12, 800), c: "#7dffb2", b: "top" }); txt(o, `d = ${d.toFixed(0)} мм`, W - 6, 5, { f: F(12, 800), c: "#facc15", a: "right", b: "top" });
  }
  function drawBoard() {
    bd.scr.set((c, W, Hh) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
      txt(c, "Нэвчилт d_max – w/c", 16, 26, { f: F(30, 800) });
      const col = { "1": "#dc2626", "7": "#f59e0b", "28": "#2563eb" };
      const S = ["1", "7", "28"].map((k) => ({ pts: hist.filter((h) => h.cure === k).map((h) => [h.wc, Math.min(150, h.d)]).sort((a, b) => a[0] - b[0]), c: col[k], dots: 8, w: 2 }));
      gplot(c, 4, 46, 520, Hh - 52, S, { xr: [0.3, 0.8], yr: [0, 150], xt: [0.3, 0.4, 0.5, 0.6, 0.7, 0.8], yt: [0, 30, 50, 100, 150], xl: "w/c", yl: "d_max, мм", fs: 21, lines: [{ y: 50, n: "50 мм", c: "#16a34a" }, { y: 30, n: "30", c: "#0891b2" }] });
      txt(c, "1 хон", 548, 70, { f: F(22, 800), c: col["1"] }); txt(c, "7 хон", 548, 100, { f: F(22, 800), c: col["7"] }); txt(c, "28 хон", 548, 130, { f: F(22, 800), c: col["28"] });
      let y = 190;
      const line = (a, b, cc) => { txt(c, a, 548, y, { f: F(20, 600), c: "#475569" }); txt(c, b, 548, y + 28, { f: F(25, 800), c: cc || "#0f172a" }); y += 70; };
      line("Нэвчилт d_max", pen ? `${pen.dmax.toFixed(0)} мм · ${pen.W}` : "—", pen && pen.dmax > 50 ? "#dc2626" : "#0f172a");
      line("Шингээлт (C642)", abs ? `${abs.Ai.toFixed(2)} % · ${abs.vpv.toFixed(1)} % сүв` : "—", abs && abs.Ai > 5 ? "#dc2626" : "#0f172a");
      line("S_i (C1585), мм/√с", sor && sor.fit ? (sor.fit.a).toFixed(4) : "—");
    });
  }
  function resultText() {
    const p = [];
    if (pen) p.push(`Нэвчилт (EN 12390-8): d<sub>max</sub> = <b>${pen.dmax.toFixed(0)} мм</b> (дундаж ${pen.dm.toFixed(0)} мм) — ${dCls(pen.dmax)}; Валентагийн томьёогоор k ≈ ${pen.k.toExponential(1)} м/с → ус үл нэвтрэлтийн марк ≈ <b>${pen.W}</b> (ГОСТ 26633-ийн k–W хамаарал).`);
    if (abs) p.push(`Шингээлт (ASTM C642): дэвтээлтээр <b>${abs.Ai.toFixed(2)} %</b> — ${aCls(abs.Ai)}, буцалгасны дараа ${abs.Ab.toFixed(2)} %, хуурай нягт ${abs.g1.toFixed(2)} г/см³, нүх сүвний эзлэхүүн <b>${abs.vpv.toFixed(1)} %</b>.`);
    if (sor && sor.fit) p.push(`Капилляр шингээлт (ASTM C1585): S<sub>i</sub> = <b>${sor.fit.a.toFixed(4)} мм/√с</b> (R² = ${sor.fit.r2.toFixed(3)}${sor.fit.r2 < 0.98 ? " < 0.98 — шулуун биш, анхны хурдыг тодорхойлохгүй" : ""}) — ${sCls(sor.fit.a)}.`);
    if (!p.length) { X.result(null); return; }
    const m = M; p.push(`w/c = ${m.wc.toFixed(2)}, ${m.cu.n.toLowerCase()}, ${m.ad.n.toLowerCase()}: w/c 0.1-ээр буурахад k ≈ ${(10 ** 0.466).toFixed(1)} дахин багасна; муу арчилгаа гадаргын үеийг сүвэрхэг болгоно.`);
    X.result(p.join("<br>"));
  }
  /* ---- ажлууд ---- */
  function enqueue(k) { if (k === job?.k || Q.includes(k)) return; Q.push(k); }
  function startJob() {
    if (job || !Q.length) return; const k = Q.shift(); job = { k, t: 0 };
    if (k === "pen") { job.dur = 10.6; job.ds = [0, 1, 2].map(() => Math.min(150, M.d * Math.exp(X.noise(0.12)))); job.seed = ovSeed = 3 + Math.floor(Math.random() * 90); hA.visible = hB.visible = false; rulerH.visible = false; crack.visible = false;
      cells.forEach((c) => { c.cube.visible = true; c.cube.position.set(0, 0.37, 0); c.clampG.position.y = 0; }); ov.show(true); X.step(1); }
    else if (k === "abs") { job.dur = 6 * 0.55 + 0.5 + 0.9 + 0.5 + 0.9 + 0.5 + 0.8; const mA = 421.9 * M.rhoD * (1 + X.noise(0.008)) /* 75 мм шоо: V = 421.9 см³ */, Ai =M.A * (1 + X.noise(0.04)), Ab = Math.max(Ai * 1.05, M.Ab * (1 + X.noise(0.04))); job.m = { A: mA, B: mA * (1 + Ai / 100), C: mA * (1 + Ab / 100) }; job.m.D = job.m.C - mA / M.rhoD; spec.position.set(OX - 0.2, 0.65, OZ); X.step(3); }
    else if (k === "sorp") { job.dur = 0.8 + SCH.length * 0.85; job.S = M.S * (1 + X.noise(0.05)); job.m0 = 905 * (1 + X.noise(0.01)); job.i = -1; job.pts = []; X.plotClear(); disc.position.set(...DHOME); drawDisc(0); X.step(4); }
  }
  const mv = (o, a, b, u, h) => o.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * h, lerp(a[2], b[2], u));
  function animPen(t, j) {
    const c0 = cells[0];
    if (t < 0.8) { pg.set(0.5 * ease(t / 0.8)); setL(lblP, `Даралт ${(500 * ease(t / 0.8)).toFixed(0)} кПа`); dNow = 0; }
    else if (t < 6.8) { const tH = (t - 0.8) / 6 * 72; pg.set(0.5 + 0.008 * Math.sin(t * 9)); dNow = j.ds[0] * Math.sqrt(tH / 72); setS(ptm.scr, `${tH.toFixed(1)} ц`); setL(lblP, `500 кПа · t = ${tH.toFixed(0)} ц`); if (Math.floor(t * 10) !== Math.floor((t - 1 / 30) * 10)) drawOv(dNow, tH, 0.5); }
    else if (t < 7.3) { pg.set(0.5 * (1 - ease((t - 6.8) / 0.5))); setL(lblP, "Даралтыг буулгав"); }
    else if (t < 8.3) { const u = (t - 7.3) / 1.0; c0.clampG.position.y = 2.1 * ease(Math.min(1, u * 2)); if (u > 0.4) { const jx = JX - CELLX[0], jz = JZ - RZ; // үүрнээс урагш гулсуулж, хагалах төхөөрөмжийн туузуудын хооронд оруулна
        follow(c0.cube, [[0, 0.37, 0], [0, 0.42, 1.25], [jx, 0.22, jz - 1.0], [jx, 0.2, jz]], (u - 0.4) / 0.6); } }
    else if (t < 9.3) { const u = (t - 8.3); c0.clampG.position.y = 0; c0.cube.position.set(JX - CELLX[0], 0.2, JZ - RZ); jram.position.y = -0.04 * ease(Math.min(1, u * 2)); hwh.rotation.z = u * 6; crack.visible = u > 0.55; setL(lblP, "Хагалж байна"); }
    else { const u = (t - 9.3) / 1.3; c0.cube.visible = false; crack.visible = false; jram.position.y = 0; if (!hA.visible) { drawSplit(sctx, 256, j.ds[0], j.seed, { mark: false }); splitTex.needsUpdate = true; }
      hA.visible = hB.visible = true; // хагасуудыг эхлээд z-ээр салгаж (тулгуур багана нэвтлэхгүй), дараа нь үзүүлэх байрлал руу
      follow(hA, [[JX, 0.2, JZ], [JX, 0.2, JZ - 0.9], [HX, 0.2, HZ + 0.7], [HX, 0, HZ + 0.7]], u); follow(hBp, [[JX, 0.2, JZ + 0.75], [JX, 0.2, JZ + 0.95], [HX, 0.2, HZ + 1.45], [HX, 0, HZ + 1.45]], u); hBp.rotation.x = Math.PI / 2 * ease(clamp((t - 9.6) / 0.9, 0, 1)); }
  }
  const ovn = [OX - 0.2, 0.65, OZ], ovo = [OX - 0.2, 0.9, OZ + 1.6], b0 = [BX, 0, BZ - 0.1], tk0 = [WX - 0.5, 0.06, WZ], tk1 = [WX - 0.5, 1.5, WZ], sh = [BX + 1.45, 1.1, BZ], un = [BX, 1.05, BZ], bsk = [BX, 0.08, BZ];
  function animAbs(t, j) {
    b0[1] = BTOP; const top = [BX, BTOP + 0.6, BZ - 0.1], hi = [BX + 1.45, BTOP + 0.6, BZ];
    const PH = [[[ovn, ovo, top, b0], "A", 0.5], [[b0, top, tk1, tk0], "", 0.9, "Усанд дэвтээж байна", 48], [[tk0, tk1, top, b0], "B", 0.5], [[b0, top, tk1, tk0], "", 0.9, "Буцалгаж байна", 5], [[tk0, tk1, top, b0], "C", 0.5], [[b0, top, hi, sh, un, bsk], "D", 0.8]];
    let acc = 0, shown = null, hot = false, lab = "";
    for (let i = 0; i < PH.length; i++) { const [P, sh0, hold, txt0, hrs] = PH[i], mvD = 0.55, d = mvD + hold;
      if (t < acc + d || i === PH.length - 1) { const u = t - acc;
        if (u < mvD) follow(spec, P, u / mvD); else { spec.position.set(...P[P.length - 1]); if (sh0) shown = j.m[sh0]; if (txt0) { hot = hrs === 5; lab = `${txt0}: ${(hrs * clamp((u - mvD) / hold, 0, 1)).toFixed(hrs === 5 ? 1 : 0)}/${hrs} ц`; } }
        break; }
      acc += d; }
    setS(bal.scr, shown != null ? shown.toFixed(1) + " г" : "0.0 г"); setS(tscr, hot ? "100 °C" : "20 °C"); setL(lblB, lab || (shown != null ? `m = ${shown.toFixed(1)} г` : "ASTM C642"));
  }
  function animSorp(t, j) {
    const bp = [BX, BTOP + 0.25, BZ - 0.1];
    if (t < 0.8) { const u = t / 0.8; if (u < 0.5) mv(disc, DHOME, bp, ease(u * 2), 0.6); else mv(disc, bp, DHOME, ease(u * 2 - 1), 0.6); setS(bal.scr, j.m0.toFixed(2) + " г"); setS(stm.scr, "0.0"); return; }
    const k = Math.min(SCH.length - 1, Math.floor((t - 0.8) / 0.85)), u = (t - 0.8 - k * 0.85) / 0.85, ts = SCH[k], tPrev = k ? SCH[k - 1] : 0;
    if (u < 0.35) { disc.position.set(...DHOME); const tt = lerp(tPrev, ts, u / 0.35); setS(stm.scr, Math.sqrt(tt).toFixed(1)); drawWet(j, tt); }
    else if (u < 0.55) mv(disc, DHOME, bp, ease((u - 0.35) / 0.2), 0.6);
    else if (u < 0.8) { disc.position.set(...bp); recSorp(j, k); setS(bal.scr, (j.m0 + j.pts[k][2]).toFixed(2) + " г"); }
    else mv(disc, bp, DHOME, ease((u - 0.8) / 0.2), 0.6);
    setL(lblB, `t = ${ts >= 3600 ? (ts / 3600).toFixed(0) + " ц" : (ts / 60).toFixed(0) + " мин"} · √t = ${Math.sqrt(ts).toFixed(1)} с½`);
  }
  let wetK = -1; function drawWet(j, tt) { const w = Math.min(1, Math.sqrt(tt / 21600) * 1.2), q = Math.round(w * 20); if (q !== wetK) { wetK = q; drawDisc(w); } }
  function recSorp(j, k) {
    if (j.i >= k) return; for (let q = j.i + 1; q <= k; q++) { const ts = SCH[q], I = Math.max(0, (j.S * Math.sqrt(ts) + 0.02) * (1 + X.noise(0.02)) + X.noise(0.008)), dm = I * AREA / 1000; j.pts.push([Math.sqrt(ts), I, dm]);
      X.plot(0, +Math.sqrt(ts).toFixed(2), +I.toFixed(4)); X.row(["C1585", `t = ${ts >= 3600 ? (ts / 3600) + " ц" : (ts / 60) + " мин"} (√t ${Math.sqrt(ts).toFixed(1)})`, `Δm = ${dm.toFixed(2)} г`, `I = ${I.toFixed(3)} мм`, ""]); }
    j.i = k;
  }
  function endJob() {
    const j = job; if (!j) return; job = null;
    if (j.k === "pen") {
      cells.forEach((c) => { c.clampG.position.y = 0; }); cells[0].cube.visible = false; jram.position.y = 0; crack.visible = false; pg.set(0);
      drawSplit(sctx, 256, j.ds[0], j.seed, { mark: true }); splitTex.needsUpdate = true; hA.visible = hB.visible = true; hA.position.set(HX, 0, HZ + 0.7); hBp.position.set(HX, 0, HZ + 1.45); hBp.rotation.x = Math.PI / 2;
      rulerH.visible = j.ds[0] > 0.5; rulerH.scale.y = Math.max(0.01, j.ds[0] / 150);
      const dmax = Math.max(...j.ds), dm = mean(j.ds), k = kOf(dm, M.vpv);
      pen = { ds: j.ds, dmax, dm, k, W: wGrade(k) }; dNow = j.ds[0]; drawOv(j.ds[0], 72, 0);
      j.ds.forEach((d, i) => X.row([`Нэвчилт ${i + 1}`, `w/c ${M.wc.toFixed(2)} · ${X.p.cure} хон`, `d_max = ${d >= 150 ? "≥150" : d.toFixed(0)} мм`, i === 2 ? `k ≈ ${k.toExponential(1)} м/с` : "", i === 2 ? `${dCls(dmax)} · ${pen.W}` : ""]));
      hist.push({ wc: M.wc, cure: X.p.cure, d: dm }); if (hist.length > 60) hist.shift();
      setL(lblH, `d_max = ${j.ds[0] >= 150 ? "≥150" : j.ds[0].toFixed(0)} мм`); setL(lblP, `3 сорьц: d_max ${dmax.toFixed(0)} мм`); setS(ptm.scr, "72.0 ц"); X.step(2);
    } else if (j.k === "abs") {
      const m = j.m, Ai = (m.B - m.A) / m.A * 100, Ab = (m.C - m.A) / m.A * 100, g1 = m.A / (m.C - m.D), vpv = (m.C - m.A) / (m.C - m.D) * 100;
      abs = { ...m, Ai, Ab, g1, vpv }; spec.position.set(...bsk);
      X.row(["C642", `w/c ${M.wc.toFixed(2)} · ${X.p.cure} хон`, `A ${m.A.toFixed(1)} · B ${m.B.toFixed(1)} · C ${m.C.toFixed(1)} · D ${m.D.toFixed(1)} г`, `${Ai.toFixed(2)} %`, `${aCls(Ai)} · сүв ${vpv.toFixed(1)} %`]);
      setS(bal.scr, m.D.toFixed(1) + " г"); setS(tscr, "20 °C"); setL(lblB, `Шингээлт ${Ai.toFixed(2)} %`);
    } else if (j.k === "sorp") {
      recSorp(j, SCH.length - 1); disc.position.set(...DHOME); drawDisc(1);
      const fit = X.linfit(j.pts.map((p) => [p[0], p[1]])); sor = { pts: j.pts, fit };
      if (fit) X.row(["C1585", "1 мин – 6 ц", `${j.pts.length} уншилт`, `S_i = ${fit.a.toFixed(4)} мм/√с`, `R² = ${fit.r2.toFixed(3)} · ${sCls(fit.a)}`]);
      setL(lblB, fit ? `S_i = ${fit.a.toFixed(4)} мм/√с` : "C1585"); setS(stm.scr, "147.0"); X.step(5);
    }
    if (pen && abs && sor) X.step(6);
    resultText(); drawBoard(); X.sync();
  }
  function fastAll() { if (!pen && !Q.includes("pen") && job?.k !== "pen") Q.push("pen"); if (!abs && !Q.includes("abs") && job?.k !== "abs") Q.push("abs"); if (!sor && !Q.includes("sorp") && job?.k !== "sorp") Q.push("sorp"); for (let g = 0; g < 8 && (job || Q.length); g++) { if (!job) startJob(); endJob(); } }

  const I = {
    title: "Бетоны ус нэвчилт (EN 12390-8), ус шингээлт (ASTM C642), капилляр шингээлт (ASTM C1585)",
    goal: "Бетоны <b>ус нэвтрүүлэх чанар</b>ыг 500 кПа даралтад 72 ц байлгаж хагалан нэвчилтийн гүнээр (EN 12390-8), <b>нүх сүвэрхэг</b>ийг дэвтээх, буцалгах аргаар (ASTM C642), <b>капилляр шингээлтийн хурд</b>ыг I – √t шулуунаар (ASTM C1585) тодорхойлж, w/c, арчилгаа, эрдэс нэмэлтийн нөлөөг үнэлэх.",
    kit: ["Ус нэвчилтийн төхөөрөмж (3 үүр, Ø75 мм битүүмжлэлтэй), даралтат сав, манометр 0–1 МПа", "150 мм шоо (3 ш), 75 мм шоо (C642), Ø100×50 мм диск (хажууг эпоксиор битүүмжилсэн)", "Хагалах төхөөрөмж (ган тууз), шугам 1 мм", "Хатаах шүүгээ 105 °C, усан сав (халаагууртай), доод дэгээтэй жин 0.01 г", "Шингээлтийн тавиур (тулгуур саваа), секундомер"],
    theory: "<p><b>EN 12390-8:</b> 28 хоногтой сорьцын нэг нүүрэнд (Ø75 мм) 500 ± 50 кПа ус 72 ± 2 ц өгч, даралтын нүүрт перпендикуляр хагалан фронтын хамгийн их гүн d<sub>max</sub>-ыг хэмжинэ. Ус үл нэвтрэх бетонд ихэвчлэн d<sub>max</sub> ≤ 50 мм, түрэмгий орчинд ≤ 30 мм шаардана.</p>" +
      "<p><b>Валентагийн томьёо:</b> d = √(2·k·h·t/ν) → k = d²ν/(2ht), h = 500 кПа/γ<sub>w</sub> ≈ 51 м, t = 259 200 с, ν — нүх сүвний эзлэхүүн. Пауэрсийн дагуу k нь w/c-ээс экспоненциалаар хамаарна (w/c 0.4 → 0.7: ~25 дахин).</p>" +
      "<p><b>ASTM C642:</b> A — хуурай масс, B — 48 ц дэвтээсний дараа (SSD), C — 5 ц буцалгасны дараа, D — усан дахь масс. Шингээлт = (B − A)/A·100 %, хуурай нягт g₁ = A/(C − D)·ρ<sub>w</sub>, нүх сүвний эзлэхүүн = (C − A)/(C − D)·100 %. Ангилал (CEB): &lt; 3 % бага, 3–5 % дунд, &gt; 5 % их.</p>" +
      "<p><b>ASTM C1585:</b> I = Δm/(a·ρ<sub>w</sub>), мм (a = π·50² мм²); 1 мин – 6 ц-ийн I – √t шулууны налалт = анхны шингээлтийн хурд S<sub>i</sub>, мм/с<sup>½</sup> (R² ≥ 0.98 шаардлагатай).</p>",
    safety: "Даралтат савыг 1 МПа-аас хэтрүүлэхгүй, хаалтыг шалгаж холбоно; даралтыг бүрэн буулгасны дараа л хавчаарыг суллана. Хагалахад хэлтэрхий үсэрнэ — нүдний шил. Буцалж буй ус, 105 °C шүүгээ — халуунаас хамгаалах бээлий.",
    steps: ["w/c, арчилгаа, нэмэлтийг сонгож 150 мм шоо, 75 мм шоо, Ø100×50 мм дискийг бэлтгэнэ", "Шоог үүрэнд хавчиж доод талд 500 ± 50 кПа ус 72 ± 2 ц өгнө (EN 12390-8)", "Шоог хагалж нэвчилтийн фронтын хамгийн их гүн d_max-ыг мм-ээр хэмжинэ", "C642: A (хуурай) → B (48 ц дэвтээсэн) → C (5 ц буцалгасан) → D (усан дахь масс)",
      "C1585: хажууг битүүмжилсэн дискийг 1–3 мм усанд тавьж 1 мин – 6 ц-т жигнэнэ", "I – √t шулууны налалтаас S_i-г олно (R² ≥ 0.98)", "w/c, арчилгааг өөрчилж үр дүнг харьцуулан бетоны чанарыг ангилна"],
    params: [
      { k: "wc", n: "Ус/цементийн харьцаа w/c", min: 0.35, max: 0.75, step: 0.01, v: 0.5 },
      { k: "cure", n: "Арчилгаа", opts: Object.entries(CURE).map(([k, v]) => [k, v.n]), v: "28" },
      { k: "adm", n: "Эрдэс / тусгаарлагч нэмэлт", opts: Object.entries(ADM).map(([k, v]) => [k, v.n]), v: "none" },
    ],
    actions: [{ k: "pen", n: "Нэвчилт: 500 кПа · 72 ц", pri: true, icon: "drop" }, { k: "abs", n: "Ус шингээлт (C642)", icon: "fire" }, { k: "sorp", n: "Капилляр шингээлт (C1585)", icon: "timer" }, { k: "fast", n: "Бүгдийг хурдан гүйцээх", icon: "zap" }],
    chart: { x: "√t, с½", y: "I, мм", type: "scatter", fit: true, xr: [0, 150], series: [{ n: "I = Δm/(a·ρw)", c: "#2563eb" }] },
    cols: ["Сорил", "Нөхцөл", "Хэмжсэн", "Үр дүн", "Ангилал"],
    view: { pos: [0.3, 8.9, 15.2], target: [0.3, 1.5, -0.3] },
    reset() {
      M = model(); Q = []; job = null; pen = abs = sor = null; dNow = 0; ov.show(false);
      cells.forEach((c) => { c.cube.visible = true; c.cube.position.set(0, 0.37, 0); c.clampG.position.y = 0; }); hA.visible = hB.visible = false; hBp.rotation.x = 0; rulerH.visible = false; crack.visible = false; jram.position.y = 0;
      pg.set(0); spec.position.set(OX - 0.2, 0.65, OZ); disc.position.set(...DHOME); wetK = -1; drawDisc(0);
      setS(ptm.scr, "0.0 ц"); setS(bal.scr, "0.0 г"); setS(tscr, "20 °C"); setS(stm.scr, "0.0");
      setL(lblP, "EN 12390-8: 500 кПа · 72 ц"); setL(lblH, ""); lblH.show(false); setL(lblB, "Жин 0.01 г");
      X.plotClear(); X.result(null); X.step(0); drawOv(0, 0, 0); drawBoard();
    },
    onParam() { I.reset(); },
    onAction(k) { if (k === "fast") fastAll(); else { enqueue(k); startJob(); } },
    tick(dt) {
      if (!job && Q.length) startJob();
      if (job) { job.t += dt; const t = Math.min(job.t, job.dur); if (job.k === "pen") animPen(t, job); else if (job.k === "abs") animAbs(t, job); else animSorp(t, job); if (job.t >= job.dur) endJob(); }
      lblH.show(!!(hA.visible));
    },
    read() {
      return [["w/c", M.wc.toFixed(2)], ["Нэвчилтийн гүн", job?.k === "pen" ? dNow.toFixed(0) : pen ? pen.dmax.toFixed(0) : "—", "мм"], ["k (Валента)", pen ? pen.k.toExponential(1) : "—", pen ? "м/с" : ""], ["Ус үл нэвтрэлт", pen ? pen.W : "—"],
        ["Шингээлт (48 ц)", abs ? abs.Ai.toFixed(2) : "—", abs ? "%" : ""], ["Нүх сүв", abs ? abs.vpv.toFixed(1) : "—", abs ? "%" : ""], ["S_i", sor && sor.fit ? sor.fit.a.toFixed(4) : "—", sor ? "мм/√с" : ""]];
    },
    busy: () => !!job || Q.length > 0,
    snap: () => ({ pen, abs, sor: sor ? { pts: sor.pts } : null, hist }),
    load(s) {
      if (!s) return; job = null; Q = []; M = model();
      hist = Array.isArray(s.hist) ? s.hist.slice(-60).map((h) => ({ wc: +h.wc || 0.5, cure: String(h.cure || "28"), d: +h.d || 0 })) : [];
      pen = s.pen && Array.isArray(s.pen.ds) ? { ds: s.pen.ds.map((v) => +v || 0), dmax: +s.pen.dmax || 0, dm: +s.pen.dm || 0, k: +s.pen.k || 0, W: String(s.pen.W || "—") } : null;
      abs = s.abs && Number.isFinite(+s.abs.Ai) ? { A: +s.abs.A, B: +s.abs.B, C: +s.abs.C, D: +s.abs.D, Ai: +s.abs.Ai, Ab: +s.abs.Ab, g1: +s.abs.g1, vpv: +s.abs.vpv } : null;
      sor = s.sor && Array.isArray(s.sor.pts) ? { pts: s.sor.pts.map((p) => [+p[0] || 0, +p[1] || 0, +p[2] || 0]) } : null; if (sor) sor.fit = X.linfit(sor.pts.map((p) => [p[0], p[1]]));
      if (pen) { ov.show(true); ovSeed = 7; cells[0].cube.visible = false; cells[0].clampG.position.y = 0; drawSplit(sctx, 256, pen.ds[0], 7, { mark: true }); splitTex.needsUpdate = true; hA.visible = hB.visible = true; hA.position.set(HX, 0, HZ + 0.7); hBp.position.set(HX, 0, HZ + 1.45); hBp.rotation.x = Math.PI / 2; rulerH.visible = true; rulerH.scale.y = Math.max(0.01, pen.ds[0] / 150); setL(lblH, `d_max = ${pen.ds[0].toFixed(0)} мм`); drawOv(pen.ds[0], 72, 0); }
      if (sor) drawDisc(1);
      resultText(); drawBoard();
    },
  };
  shadow(jig); shadow(oven); shadow(stand); cells.forEach((c) => shadow(c.g));
  return I;
};

/* ======================= vicat — Викагийн туршилт ======================= */
// Викагийн багаж: суурь, багана, 300 г хөдөлгөөнт саваа (пестик 10 мм / зүү 1.13 мм / цагирагт зүү), 0–40 мм шкал, хатуу резинэн цагираг (40 мм) шилэн хавтан дээр.
// Шилэн хавтангийн дээд тал y = GL; үзүүрийн өндөр yTip → суурь хүртэлх зай d = (yTip − GL)·100 мм.
const VGL = 0.29;
function vicatApp(X, pasteMat, o = {}) {
  const g = new T.Group(), body = o.color || "#3f5f4a", steel = "#c3c9d1";
  g.add(X.rbox(2.0, 0.25, 1.6, 0.05, body, { r: 0.5 }));
  const pil = X.box(0.24, 2.5, 0.24, body, { r: 0.5 }); pil.position.set(0, 0.25, -0.65); g.add(pil);
  const arm = X.box(0.3, 0.2, 0.8, body, { r: 0.5 }); arm.position.set(0, 2.3, -0.42); g.add(arm);
  const slv = ccyl(X, 0.1, 0.5, "#9ca3af", { m: 0.8, r: 0.3 }); slv.position.set(0, 2.4, 0); g.add(slv);
  const scw = ccyl(X, 0.04, 0.3, "#111827"); scw.rotation.x = Math.PI / 2; scw.position.set(0, 2.45, 0.22); g.add(scw);
  const knob = ccyl(X, 0.08, 0.06, "#111827"); knob.rotation.x = Math.PI / 2; knob.position.set(0, 2.45, 0.38); g.add(knob);
  const [scv, sc] = canvas(96, 512); sc.fillStyle = "#f8fafc"; sc.fillRect(0, 0, 96, 512); sc.strokeStyle = "#111827"; sc.fillStyle = "#111827"; sc.font = F(17, 800); sc.textBaseline = "middle";
  for (let m = 0; m <= 40; m++) { const y = 512 - (51.2 + m * 10.24); sc.lineWidth = m % 5 ? 1.2 : 2.4; sc.beginPath(); sc.moveTo(0, y); sc.lineTo(m % 10 === 0 ? 46 : m % 5 === 0 ? 34 : 22, y); sc.stroke(); if (m % 10 === 0) sc.fillText(String(m), 52, y); }
  const spb = X.box(0.22, 0.62, 0.04, "#e5e7eb", { r: 0.5 }); spb.position.set(0.32, 1.83, -0.03); g.add(spb);
  const spl = new T.Mesh(new T.PlaneGeometry(0.18, 0.5), basic(X, { map: ctex(scv) })); spl.position.set(0.32, 2.14, 0.0); g.add(spl);
  const sbr = X.box(0.24, 0.06, 0.08, body); sbr.position.set(0.25, 2.3, -0.06); g.add(sbr);
  const glass = X.box(1.0, 0.04, 1.0, own(X, "#d7e7ef", { op: 0.7, r: 0.1 })); glass.position.y = 0.25; glass.renderOrder = 2; g.add(glass);
  // цагираг (хатуу резин) ба зуурмаг — mould бүлгийн эх нь цагирагийн төв (өндрийн дунд)
  const mould = new T.Group(); mould.position.set(0, VGL + 0.2, 0); g.add(mould);
  const ring = X.lathe([[0.40, -0.2], [0.43, -0.2], [0.38, 0.2], [0.35, 0.2], [0.40, -0.2]], X.mat("#1f2937", { r: 0.85, side: 2 }), { seg: 36 }); mould.add(ring);
  const paste = X.lathe([[0.001, -0.2], [0.40, -0.2], [0.35, 0.2], [0.001, 0.2]], pasteMat, { seg: 36 }); mould.add(paste);
  const [tcv, tc] = canvas(256, 256), ttex = ctex(tcv), topM = new T.MeshStandardMaterial({ map: ttex, roughness: 0.7 });
  const [bcv, bc] = canvas(256, 256), btex = ctex(bcv), botM = new T.MeshStandardMaterial({ map: btex, roughness: 0.5 });
  const top = new T.Mesh(new T.CircleGeometry(0.352, 36), topM); top.rotation.x = -Math.PI / 2; top.position.y = 0.201; mould.add(top);
  const bot = new T.Mesh(new T.CircleGeometry(0.402, 36), botM); bot.rotation.x = Math.PI / 2; bot.position.y = -0.201; mould.add(bot);
  const fill = new T.Group(); fill.add(paste, top, bot); mould.add(fill);
  // хөдөлгөөнт саваа
  const rodG = new T.Group(); g.add(rodG);
  const rd = X.cyl(0.05, 0.05, 2.3, steel, { m: 0.85, r: 0.25 }); rd.position.y = 0.5; rodG.add(rd);
  const cap = X.cyl(0.17, 0.17, 0.14, "#9ca3af", { m: 0.8, r: 0.3 }); cap.position.y = 2.8; rodG.add(cap);
  const ptr = X.box(0.3, 0.012, 0.03, "#dc2626"); ptr.position.set(0.15, 1.65, 0.03); rodG.add(ptr);
  const plunger = X.cyl(0.05, 0.05, 0.5, steel, { m: 0.9, r: 0.2 }); rodG.add(plunger);
  const needle = new T.Group(); rodG.add(needle); const nd = X.cyl(0.014, 0.014, 0.45, "#e5e7eb", { m: 0.9 }); needle.add(nd); const nh = X.cyl(0.05, 0.05, 0.08, steel, { m: 0.9 }); nh.position.y = 0.42; needle.add(nh);
  const annular = new T.Group(); rodG.add(annular); const nd2 = nd.clone(); annular.add(nd2); const nh2 = nh.clone(); annular.add(nh2);
  const ar = X.cyl(0.06, 0.06, 0.09, "#d1d5db", { m: 0.9, r: 0.25, open: true }); ar.position.y = 0.005; annular.add(ar); const ar2 = X.cyl(0.06, 0.016, 0.03, "#d1d5db", { m: 0.9 }); ar2.position.y = 0.09; annular.add(ar2);
  const tools = { plunger, needle, annular };
  const setTool = (k) => { S.tool = k; for (const [n, m] of Object.entries(tools)) m.visible = n === k; };
  const holes = []; let inv = false;
  const S = { tool: "plunger",
    g, mould, fill, rodG, setTool, holes, glass,
    setTip(y) { rodG.position.y = y; },
    setFill(f) { fill.visible = f > 0.01; fill.scale.set(1, Math.max(0.01, f), 1); fill.position.y = -0.2 * (1 - Math.max(0.01, f)); },
    // гадаргуу дээрх цооногууд (дахин зурна — зөвхөн өөрчлөгдөхөд)
    drawTop(base, age) {
      const c = inv ? bc : tc; c.fillStyle = base; c.fillRect(0, 0, 256, 256);
      const rnd = srand(17); for (let i = 0; i < 220; i++) { c.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.07)"; c.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
      if (age > 0) { c.fillStyle = `rgba(255,255,255,${0.12 * clamp(age, 0, 1)})`; c.fillRect(0, 0, 256, 256); }
      for (const h of holes) { const x = 128 + h.x * 128, y = 128 + h.y * 128, dep = clamp(h.p / 40, 0, 1);
        if (h.ring) { c.strokeStyle = `rgba(20,20,24,${h.p > 0.5 ? 0.75 : 0.15})`; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.stroke(); }
        c.fillStyle = `rgba(15,15,18,${0.25 + 0.65 * dep})`; c.beginPath(); c.arc(x, y, h.big ? 8 : 2.2 + 2.5 * dep, 0, TAU); c.fill(); }
      (inv ? btex : ttex).needsUpdate = true;
    },
    invert(b) { inv = b; mould.rotation.x = b ? Math.PI : 0; },
    get inv() { return inv; },
  };
  setTool(o.tool || "plunger");
  return S;
}
// EN 196-1 автомат холигч (5 л ган сав, планетар хутгуур): {g, setFill(f), spin(dt, on)}
function mortarMixer(X, pasteMat) {
  const g = new T.Group(), body = "#e2e8f0";
  g.add(X.rbox(1.7, 0.35, 1.9, 0.08, body, { r: 0.5 }));
  const col = X.rbox(0.75, 3.7, 0.6, 0.08, body, { r: 0.5 }); col.position.set(0, 0.35, -0.65); g.add(col);
  const head = X.rbox(1.25, 0.75, 1.45, 0.1, body, { r: 0.5 }); head.position.set(0, 3.55, -0.2); g.add(head);
  const pan = X.screen(0.6, 0.3, { px: 200, bg: "#0b1a12", fg: "#7dffb2", init: "0 с" }); pan.mesh.position.set(0, 3.95, 0.531); g.add(pan.mesh);
  [-1, 1].forEach((s) => { const a = X.box(0.1, 0.1, 0.9, "#94a3b8", { m: 0.6 }); a.position.set(s * 1.02, 1.0, -0.25); g.add(a); });
  const bowl = X.lathe([[0.001, 0], [0.7, 0], [0.95, 0.25], [1.0, 1.4], [1.04, 1.45], [0.98, 1.45], [0.93, 0.27], [0.68, 0.04], [0.001, 0.04]], X.mat("#cbd2d9", { m: 0.85, r: 0.25, side: 2 }), { seg: 36 }); bowl.position.set(0, 0.62, 0.25); g.add(bowl);
  const ears = new T.Mesh(new T.TorusGeometry(1.03, 0.04, 6, 36), X.mat("#94a3b8", { m: 0.7 })); ears.rotation.x = Math.PI / 2; ears.position.set(0, 1.1, 0.25); g.add(ears);
  const pg = X.lathe([[0.001, 0], [0.88, 0], [0.93, 0.25], [0.001, 0.25]], pasteMat, { seg: 32 }); pg.position.set(0, 0.66, 0.25); g.add(pg);
  const orb = new T.Group(); orb.position.set(0, 3.55, 0.25); g.add(orb);
  const sh = X.cyl(0.05, 0.05, 2.2, "#9ca3af", { m: 0.85 }); sh.position.set(0.3, -2.2, 0); orb.add(sh);
  const pad = new T.Group(); pad.position.set(0.3, -2.75, 0); orb.add(pad);
  const pl = X.box(0.7, 0.85, 0.05, "#cbd2d9", { m: 0.85, r: 0.25 }); pad.add(pl);
  X.tag(g, "Автомат холигч (EN 196-1): 5 л ган сав, планетар хутгуур — 140/285 эрг/мин");
  return { g, scr: pan, setFill(f) { pg.visible = f > 0.01; pg.scale.set(1, Math.max(0.01, f), 1); }, spin(dt, v) { orb.rotation.y += dt * v * 3.2; pad.rotation.y += dt * v * 7.5; } };
}

BM.vicat = (X) => {
  const CEM = {
    c425: { n: "CEM I 42.5 N (Хөтөл)", wnc: 27.5, ti: 165, tf: 225, emin: 60, cls: "42.5" },
    c525: { n: "CEM I 52.5 R", wnc: 30.0, ti: 125, tf: 175, emin: 45, cls: "52.5" },
    c2p: { n: "CEM II/B-P 32.5 R (пуццолантай)", wnc: 29.5, ti: 195, tf: 270, emin: 75, cls: "32.5" },
    c3: { n: "CEM III/A 42.5 N (шаартай)", wnc: 28.5, ti: 215, tf: 300, emin: 60, cls: "42.5" },
  };
  const ADM = { none: { n: "Нэмэлтгүй", fi: 1, ff: 1 }, ret: { n: "Удаашруулагч (лигносульфонат 0.3 %)", fi: 1.75, ff: 1.55 }, acc: { n: "Хурдасгагч (CaCl₂ 2 %)", fi: 0.55, ff: 0.65 } };
  const cem = () => CEM[X.p.cem] || CEM.c425, adm = () => ADM[X.p.adm] || ADM.none;
  const VX = 0, MXX = -3.4, MXZ = -0.3;
  function model(w) {
    const c = cem(), a = adm(), T0 = +X.p.T || 20, fT = Math.exp(4200 * (1 / (T0 + 273.15) - 1 / 293.15)), fw = Math.max(0.7, 1 + 0.07 * (w - c.wnc));
    const ti = c.ti * fT * a.fi * fw, tf = ti + (c.tf - c.ti) * fT * a.ff * fw, tau = (tf - ti) / (Math.log(9) + Math.log(79)), tm = ti + tau * Math.log(9);
    return { c, a, T0, fT, ti, tf, tau, tm, d: (t) => 40 / (1 + Math.exp(-(t - tm) / tau)) };
  }
  const dPl = (w) => clamp(6 + 4 * (cem().wnc - w), 0, 40);
  const pasteM = own(X, "#9aa0a6", { r: 0.75 });
  const V = vicatApp(X, pasteM); X.add(V.g, VX, 0, 0);
  X.tag(V.g, "Викагийн багаж (EN 196-3): хөдөлгөөнт хэсгийн масс 300 ± 1 г, шкал 0–40 мм");
  X.tag(V.rodG, "Хөдөлгөөнт саваа: 10 мм пестик (хэвийн өтгөрөл), 1.13 мм зүү (эхлэл), цагирагт зүү (төгсгөл)");
  X.tag(V.mould, "Хатуу резинэн цагираг Ø70/80 × 40 мм шилэн хавтан дээр");
  const MM = mortarMixer(X, pasteM); X.add(MM.g, MXX, 0, MXZ);
  const bal = balance(X, { w: 1.3, d: 1.3 }); X.add(bal.g, 2.2, 0, 1.0); X.tag(bal.g, "Жин 0.1 г: 500 г цемент");
  const cyl = X.vessel("cyl", { r: 0.16, h: 1.8, color: "#bfe3ff", level: 0.7, marks: 250, every: 50 }); X.add(cyl.g, 3.2, 0, 1.25); X.tag(cyl.g, "Хэмжих цилиндр 250 мл — нэрмэл ус");
  const cab = new T.Group(); X.add(cab, 3.65, 0, -1.35); cab.add(X.rbox(1.6, 2.3, 1.5, 0.08, "#e7ebf0", { r: 0.5 }));
  const cw = X.box(1.2, 1.4, 0.02, own(X, "#bfdbfe", { op: 0.45, r: 0.1 })); cw.position.set(0, 0.35, 0.76); cab.add(cw);
  const csh = X.box(1.3, 0.03, 1.2, "#94a3b8", { m: 0.5 }); csh.position.set(0, 0.95, 0); cab.add(csh);
  const cscr = X.screen(0.9, 0.3, { px: 220, bg: "#0b1a12", fg: "#7dffb2" }); cscr.mesh.position.set(0, 1.96, 0.76); cab.add(cscr.mesh);
  X.tag(cab, "Чийгийн шүүгээ: 20 ± 1 °C, RH ≥ 90 % — уншилтын хооронд сорьцыг энд хадгална");
  const tm = meter(X, 1.1, 0.62, { label: "ЦАГ" }); X.add(tm.g, 1.75, 0, -0.9); X.tag(tm.g, "Секундомер — усыг нэмсэн мөчөөс (тэг цаг)");
  const bd = board(X, 4.6, 2.5, { px: 920, y: 1.55 }); X.add(bd.g, 0.2, 0, -2.6); X.tag(bd.g, "Самбар: хэвийн өтгөрөл ба барьцалдалтын муруй");
  const ov = X.overlay({ title: "Вика (зүсэлт, томруулсан)", w: 230, h: 200 });
  const lbl = X.label("", [VX, 0.05, 0.95], { cls: "big" }), lblM = X.label("", [MXX, 0.4, MXZ + 1.05]);   // самбар, overlay-г халхлахгүй — суурийн өмнө
  X.label("Чийгийн шүүгээ", [3.65, 2.65, -1.35]);

  /* ---- төлөв ---- */
  let Q = [], job = null, nc = [], wnc = null, set = null, prev = null, tip = 1.05, dShow = null, clock = 0, ageC = 0;
  const GL = VGL;
  function pasteCol(age) { return mix("#9aa0a6", "#b7bcc1", clamp(age, 0, 1)); }
  function drawOv() {
    const o = ov.ctx, W = ov.W, Hh = ov.H; o.fillStyle = "#0b1020"; o.fillRect(0, 0, W, Hh);
    const k = 3.2, cx = 92, by = 168, mx = 40, mh = 40 * k, tp = by - mh;
    o.fillStyle = "#94a3b8"; o.fillRect(cx - 70, by, 140, 6);
    if (V.fill.visible) { o.fillStyle = pasteCol(ageC); o.beginPath(); o.moveTo(cx - 37 * k / 2.2, tp); o.lineTo(cx + 37 * k / 2.2, tp); o.lineTo(cx + 40 * k / 2.2, by); o.lineTo(cx - 40 * k / 2.2, by); o.closePath(); o.fill(); }
    o.fillStyle = "#1f2937"; o.fillRect(cx - 40 * k / 2.2 - 6, tp, 6, mh); o.fillRect(cx + 40 * k / 2.2, tp, 6, mh);
    const d = (tip - GL) * 100, ty = by - d * k, wTool = V.tool === "plunger" ? 16 : 3;
    if (V.tool === "annular") { o.fillStyle = "#94a3b8"; o.fillRect(cx - 10, ty - 12, 20, 10); }
    o.fillStyle = "#e5e7eb"; o.fillRect(cx - wTool / 2, ty - 70, wTool, 70); o.fillStyle = "#cbd5e1"; o.fillRect(cx - 8, ty - 96, 16, 26);
    o.strokeStyle = "#facc15"; o.lineWidth = 1.5; o.setLineDash([4, 3]); o.beginPath(); o.moveTo(cx + 46, ty); o.lineTo(cx + 46, by); o.stroke(); o.setLineDash([]);
    txt(o, `d = ${clamp(d, 0, 99).toFixed(1)} мм`, cx + 52, (ty + by) / 2, { f: F(12, 800), c: "#facc15" });
    for (let m = 0; m <= 40; m += 10) { const y = by - m * k; o.strokeStyle = "#475569"; o.beginPath(); o.moveTo(214, y); o.lineTo(224, y); o.stroke(); txt(o, String(m), 210, y, { f: F(9, 700), c: "#94a3b8", a: "right" }); }
    txt(o, clock > 0 ? `t = ${clock.toFixed(0)} мин` : `w = ${(+X.p.w).toFixed(2)} %`, 8, 12, { f: F(12, 800), c: "#7dffb2", b: "top" });
  }
  function drawBoard() {
    bd.scr.set((c, W, Hh) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
      txt(c, "Хэвийн өтгөрөл", 14, 24, { f: F(28, 800) });
      const pts = nc.map((r) => [r.w, r.d]).sort((a, b) => a[0] - b[0]), c0 = cem();
      const xa = Math.floor(Math.min(c0.wnc - 3, ...pts.map((p) => p[0] - 0.5))), xb = Math.ceil(Math.max(c0.wnc + 3, ...pts.map((p) => p[0] + 0.5)));
      gplot(c, 2, 42, 420, Hh - 46, [{ pts, c: "#2563eb", dots: 8, w: 2 }], { xr: [xa, xb], yr: [0, 40], yt: [0, 6, 10, 20, 30, 40], xl: "Ус w, %", yl: "Пестикийн зай, мм", fs: 20,
        under: (sx, sy) => { c.fillStyle = "rgba(22,163,74,.15)"; c.fillRect(sx(xa), sy(7), sx(xb) - sx(xa), sy(5) - sy(7)); },
        lines: wnc != null ? [{ x: wnc, n: `w_НӨ ${wnc.toFixed(2)} %`, c: "#16a34a" }] : [] });
      txt(c, "Барьцалдалт d(t)", 452, 24, { f: F(28, 800) });
      const S = []; if (prev) S.push({ pts: prev.pts, c: "#cbd5e1", w: 2, dots: 4 }); if (set) S.push({ pts: set.pts.map((p) => [p[0], p[1]]), c: "#e11d48", w: 3, dots: 6 });
      const tmax = Math.max(120, ...(set ? set.pts.map((p) => p[0]) : [0]), ...(prev ? prev.pts.map((p) => p[0]) : [0])) * 1.05;
      const g2 = gplot(c, 440, 42, 470, Hh - 46, S, { xr: [0, Math.ceil(tmax / 60) * 60], yr: [0, 40], yt: [0, 4, 10, 20, 30, 39.5], xl: "t, мин", yl: "Зай, мм", fs: 20, lines: [{ y: 4, n: "эхлэл 4 мм", c: "#f59e0b" }, { y: 39.5, n: "төгсгөл", c: "#7c3aed" }, { x: c0.emin, n: `EN 197-1 ≥ ${c0.emin}`, c: "#64748b" }] });
      if (set && set.ti) txt(c, `t_эх ${set.ti.toFixed(0)} · t_тө ${set.tf ? set.tf.toFixed(0) : "…"} мин`, 905, 24, { f: F(22, 800), c: "#e11d48", a: "right" });
    });
  }
  function holePos(i) { const a = i * 2.4, r = 0.18 + 0.5 * ((i * 0.37) % 1); return { x: Math.cos(a) * r, y: Math.sin(a) * r }; }
  /* ---- ажлууд ---- */
  function enqueue(k) { if (k === "set" && (Q.includes("set") || job?.k === "set")) return; Q.push(k); }
  function startJob() {
    if (job || !Q.length) return; const k = Q.shift(); job = { k, t: 0 }; const w = +X.p.w;
    V.holes.length = 0; V.invert(false); ageC = 0; V.drawTop(pasteCol(0), 0); clock = 0;
    if (k === "nc") { job.dur = 5.2; job.w = w; job.d = clamp(dPl(w) + X.noise(0.35), 0, 40); V.setTool("plunger"); X.step(1); }
    else {
      const m = model(w); job.m = m; job.w = w; if (set) prev = { pts: set.pts.map((p) => [p[0], p[1]]) }; set = { w, pts: [], ti: null, tf: null, m };
      // уншилтын хуваарь: эхлэлээс өмнө 15 мин, ойртоход 5 мин; хөмөрсний дараа 15 мин
      const sch = []; let t = Math.max(30, Math.floor(m.ti * 0.5 / 15) * 15); while (t < 1500 && sch.length < 60) { const d = m.d(t); sch.push({ t, ph: 1 }); if (d >= 4.6) break; t += d > 1.2 || m.d(t + 15) > 3 ? 5 : 15; }
      let t2 = Math.ceil((t + 10) / 5) * 5; while (t2 < 2000 && sch.length < 90) { sch.push({ t: t2, ph: 2 }); if (40 - m.d(t2) <= 0.5) break; t2 += 40 - m.d(t2 + 15) < 0.6 ? 5 : 15; }
      job.sch = sch; job.i = -1; job.dur = 2.6 + sch.filter((s) => s.ph === 1).length * 0.62 + 1.2 + sch.filter((s) => s.ph === 2).length * 0.62; job.p1 = sch.filter((s) => s.ph === 1).length;
      V.setTool("needle"); X.plotClear(); if (prev) X.plotSet(1, prev.pts); X.step(4);
      if (wnc == null) X.note("Хэвийн өтгөрөл тодорхойлогдоогүй — EN 196-3-д барьцалдалтыг w_НӨ-тэй зуурмагт хийнэ", true);
      else if (Math.abs(w - wnc) > 0.3) X.note(`w = ${w.toFixed(2)} % нь w_НӨ = ${wnc.toFixed(2)} %-иас ялгаатай — хугацаа хазайна`, true);
    }
  }
  function prep(t) { // 0..2.6 холих, дүүргэх
    if (t < 1.6) { MM.setFill(1); V.setFill(0); setS(MM.scr, `${Math.round(t / 1.6 * 210)} с`); setL(lblM, t < 0.72 ? "Удаан холих 90 с" : t < 0.88 ? "Зогсоож хусах 30 с" : "Удаан холих 90 с"); tip = 1.05; }
    else { const u = clamp((t - 1.6) / 1.0, 0, 1); MM.setFill(1 - 0.6 * u); V.setFill(ease(u)); setL(lblM, "Цагиргийг дүүргэж тэгшилнэ"); }
  }
  function recNC(j) { if (j.rec) return; j.rec = true; nc.push({ w: j.w, d: j.d });
    const ok = j.d >= 5 && j.d <= 7; if (ok) wnc = j.w;
    X.row([`НӨ-${nc.length}`, j.w.toFixed(2), "—", `${j.d.toFixed(1)} (пестик)`, ok ? "6 ± 1 мм ✓ хэвийн өтгөрөл" : j.d > 7 ? "хэт өтгөн — ус нэмнэ" : "хэт шингэн — ус хасна"]);
    X.step(2); if (ok) X.step(3); drawBoard(); }
  function recSet(j, s, d) {
    const p = s.ph === 1 ? d : 40 - d; set.pts.push([s.t, +d.toFixed(2)]); X.plot(0, s.t, +d.toFixed(2));
    if (s.ph === 1 && set.ti == null && d >= 4) { const pv = set.pts.length > 1 ? set.pts[set.pts.length - 2] : [0, 0]; set.ti = pv[1] < 4 ? lerp(pv[0], s.t, (4 - pv[1]) / Math.max(1e-6, d - pv[1])) : s.t; X.step(5); }
    if (s.ph === 2 && set.tf == null && p <= 0.5) { set.tf = s.t; X.step(6); }
    X.row([s.ph === 1 ? "Зүү" : "Цагирагт зүү", j.w.toFixed(2), s.t, s.ph === 1 ? `${d.toFixed(1)} (зай)` : `${p.toFixed(1)} (нэвтрэлт)`, s.ph === 1 ? (set.ti != null && set.pts.filter((q) => q[1] >= 4).length === 1 ? `эхлэл ≈ ${set.ti.toFixed(0)} мин` : "") : p <= 0.5 ? "цагираг ул мөргүй — төгсгөл" : ""]);
  }
  function animSet(t, j) {
    if (t < 2.6) { prep(t); clock = 0; return; }
    MM.setFill(0.4); setL(lblM, "Холигч");
    const n1 = j.p1, t1 = 2.6 + n1 * 0.62;
    let k, u, inPh2 = t >= t1 + 1.2;
    if (t < t1) { k = Math.floor((t - 2.6) / 0.62); u = (t - 2.6 - k * 0.62) / 0.62; }
    else if (!inPh2) { // хөмрөх
      const u2 = (t - t1) / 1.2; tip = lerp(tip, 1.05, 0.25); if (u2 > 0.25 && !V.inv) { V.invert(true); V.holes.length = 0; V.drawTop(pasteCol(ageC), ageC); V.setTool("annular"); }
      V.mould.position.y = VGL + 0.2 + Math.sin(clamp(u2, 0, 1) * Math.PI) * 0.4; setL(lbl, "Хэвийг хөмрөөд цагирагт зүү"); return; }
    else { k = n1 + Math.floor((t - t1 - 1.2) / 0.62); u = (t - t1 - 1.2 - (k - n1) * 0.62) / 0.62; }
    V.mould.position.y = VGL + 0.2;
    k = Math.min(k, j.sch.length - 1); const s = j.sch[k], tPrev = k ? j.sch[k - 1].t : 0;
    if (s.d === undefined) s.d = clamp(j.m.d(s.t) + X.noise(0.35), 0, 40);
    const yTip = GL + s.d / 100;
    if (u < 0.35) { clock = lerp(tPrev, s.t, u / 0.35); tip = lerp(tip, 1.0, 0.3); }
    else if (u < 0.6) { clock = s.t; const f = ease((u - 0.35) / 0.25); tip = lerp(1.0, Math.max(yTip, GL), f * f); }
    else { tip = yTip; if (j.i < k) { for (let q = j.i + 1; q <= k; q++) { const sq = j.sch[q]; if (sq.d === undefined) sq.d = clamp(j.m.d(sq.t) + X.noise(0.35), 0, 40); recSet(j, sq, sq.d); V.holes.push({ ...holePos(V.holes.length), p: sq.ph === 1 ? 40 - sq.d : 40 - sq.d, ring: sq.ph === 2 }); } j.i = k; ageC = clamp(s.t / (j.m.tf * 1.1), 0, 1); V.drawTop(pasteCol(ageC), ageC); drawBoard(); } }
    dShow = (tip - GL) * 100;
    setL(lbl, s.ph === 1 ? `t = ${clock.toFixed(0)} мин · зай ${clamp(dShow, 0, 40).toFixed(1)} мм` : `t = ${clock.toFixed(0)} мин · нэвтрэлт ${clamp(40 - dShow, 0, 40).toFixed(1)} мм`);
  }
  function animNC(t, j) {
    if (t < 2.6) { prep(t); return; }
    const yT = GL + j.d / 100, surf = GL + 0.4;
    if (t < 3.0) tip = lerp(1.05, surf, ease((t - 2.6) / 0.4));
    else if (t < 3.6) { const f = ease((t - 3.0) / 0.6); tip = lerp(surf, yT, 1 - (1 - f) * (1 - f)); }
    else { tip = yT; recNC(j); }
    dShow = (tip - GL) * 100; setL(lbl, t < 3.6 ? `Пестик: ${dShow.toFixed(1)} мм` : `d = ${j.d.toFixed(1)} мм ${j.d >= 5 && j.d <= 7 ? "✓" : j.d > 7 ? "(өтгөн)" : "(шингэн)"}`); setL(lblM, "Холигч");
  }
  function endJob() {
    const j = job; if (!j) return; job = null;
    if (j.k === "nc") { tip = GL + j.d / 100; V.setFill(1); recNC(j); }
    else {
      for (let q = j.i + 1; q < j.sch.length; q++) { const s = j.sch[q]; if (s.d === undefined) s.d = clamp(j.m.d(s.t) + X.noise(0.35), 0, 40); recSet(j, s, s.d); V.holes.push({ ...holePos(V.holes.length), p: 40 - s.d, ring: s.ph === 2 }); }
      j.i = j.sch.length - 1; V.setFill(1); if (!V.inv) { V.invert(true); V.holes.length = 0; V.setTool("annular"); for (const s of j.sch.filter((q) => q.ph === 2)) V.holes.push({ ...holePos(V.holes.length), p: 40 - s.d, ring: true }); }
      V.mould.position.y = VGL + 0.2; const last = j.sch[j.sch.length - 1]; tip = GL + last.d / 100; clock = last.t; ageC = 1; V.drawTop(pasteCol(1), 1);
      if (set.tf == null) set.tf = last.t; if (set.ti == null) set.ti = j.m.ti;
      const c = j.m.c, ok = set.ti >= c.emin;
      X.result(`${c.n}, w = ${j.w.toFixed(2)} %${wnc != null ? ` (w_НӨ = ${wnc.toFixed(2)} %)` : ""}, ${j.m.a.n.toLowerCase()}, ${j.m.T0} °C: барьцалдалтын <b>эхлэл t<sub>эх</sub> ≈ ${set.ti.toFixed(0)} мин</b>, <b>төгсгөл t<sub>тө</sub> ≈ ${set.tf.toFixed(0)} мин</b> (${(set.tf / 60).toFixed(1)} ц). ` +
        `EN 197-1 (${c.cls} анги): t<sub>эх</sub> ≥ ${c.emin} мин → ${ok ? "✓ хангана" : "✗ хангахгүй"}; ASTM C150: эхлэл ≥ 45, төгсгөл ≤ 375 мин → ${set.ti >= 45 && set.tf <= 375 ? "✓" : "✗"}. ` +
        `Температурын коэффициент ${j.m.fT.toFixed(2)} (Аррениус, E ≈ 35 кЖ/моль): ${j.m.T0 < 15 ? "хүйтэнд барьцалдалт удааширна — өвлийн бетонд дулаалга, халаалт, хурдасгагч хэрэглэнэ." : j.m.T0 > 25 ? "халуунд барьцалдалт хурдасна — тээвэрлэх, цутгах хугацаа богиносно, удаашруулагч хэрэглэнэ." : "стандарт нөхцөл (20 ± 2 °C)."}`);
    }
    setS(tm.scr, `${clock.toFixed(0)} мин`); drawBoard(); drawOv(); X.sync();
  }
  function fastAll() { if (!nc.length && !Q.includes("nc") && job?.k !== "nc") Q.push("nc"); if (!set && !Q.includes("set") && job?.k !== "set") Q.push("set"); for (let g = 0; g < 10 && (job || Q.length); g++) { if (!job) startJob(); endJob(); } }

  const I = {
    title: "Викагийн туршилт: цементийн хэвийн өтгөрөл, барьцалдалтын эхлэл ба төгсгөл (EN 196-3)",
    goal: "Викагийн багажаар цементийн зуурмагийн <b>хэвийн өтгөрөл</b>ийг (10 мм пестик суурь хавтангаас 6 ± 1 мм-т зогсох усны хэмжээ) олж, тэр зуурмагт 1.13 мм зүүгээр <b>барьцалдалтын эхлэл</b> (зүү суурийн хавтангаас 4 ± 1 мм-т), цагирагт зүүгээр <b>төгсгөл</b> (0.5 мм-ээс илүү нэвтрэхгүй) хугацааг тодорхойлж, цементийн төрөл, нэмэлт, температурын нөлөөг судлах.",
    kit: ["Викагийн багаж (300 г хөдөлгөөнт хэсэг, 0–40 мм шкал)", "10 мм пестик, 1.13 мм зүү, цагирагт зүү", "Хатуу резинэн цагираг Ø70/80 × 40 мм, шилэн хавтан", "Автомат холигч (EN 196-1), жин 0.1 г, хэмжих цилиндр", "Чийгийн шүүгээ 20 ± 1 °C, RH ≥ 90 %, секундомер"],
    theory: "<p><b>Хэвийн өтгөрөл</b> (EN 196-3, ГОСТ 30744): 500 г цементийг w % устай бага хурдаар 90 с холиод, 30 с зогсоож савны ханыг хусаад, дахин бага хурдаар 90 с холиод цагиргийг дүүргэж, пестикийг гадаргууд хүргэн суллана; 30 с-ийн дараа суурь хавтан хүртэлх зай <b>6 ± 1 мм</b> байвал зуурмаг хэвийн өтгөрөлтэй. Ердийн утга: CEM I 26–30 %, нунтаг ба пуццолантай цементэд их.</p>" +
      "<p><b>Барьцалдалтын эхлэл</b> — 1.13 мм зүү суурь хавтангаас <b>4 ± 1 мм</b>-т зогсох мөч, <b>төгсгөл</b> — хөмөрсөн сорьцонд цагирагт зүү 0.5 мм-ээс илүү нэвтрэхгүй болох мөч; хугацааг ус нэмсэн мөчөөс (тэг цаг) тоолно. Цооногууд хоорондоо ≥ 10 мм, ирмэгээс ≥ 8 мм зайтай.</p>" +
      "<p>Зүүний зай ойролцоогоор логистик муруй: d(t) = 40/(1 + e<sup>−(t − t<sub>m</sub>)/τ</sup>). Температурын нөлөө — Аррениус: t ∝ exp[E/R·(1/T − 1/293)], E ≈ 35 кЖ/моль (5 °C-д ~2.1 дахин удаан). Удаашруулагч (лигносульфонат, сахар) C₃A ба C₃S-ийн усжилтыг хаана, CaCl₂ хурдасгана (арматурт зэв үүсгэх тул төмөр бетонд хязгаарлана).</p>" +
      "<p><b>Шаардлага:</b> EN 197-1 — эхлэл ≥ 75 мин (32.5), ≥ 60 мин (42.5), ≥ 45 мин (52.5); ASTM C150 (Вика) — эхлэл ≥ 45 мин, төгсгөл ≤ 375 мин.</p>",
    safety: "Цементийн тоос, нойтон зуурмаг арьс, нүдийг түлнэ (pH ≈ 13) — бээлий, нүдний шил. Зүүг гараар барьж суллахгүй, 300 г саваа чөлөөтэй унана — хуруугаа доор нь оруулахгүй. Ажлын дараа зүүг тэр дор нь цэвэрлэнэ.",
    steps: ["Цементийн төрөл, нэмэлт, температурыг сонгоно (стандарт 20 ± 2 °C, RH ≥ 90 %)", "500 г цементийг w %-ийн устай холигчид бага хурдаар 90 с + 30 с зогсолт + 90 с холино", "Цагиргийг дүүргэж тэгшилж 10 мм пестикийг суллан 30 с-ийн дараа зайг уншина", "Пестик суурь хавтангаас 6 ± 1 мм-т зогстол усыг өөрчилнө — хэвийн өтгөрөл w_НӨ",
      "w_НӨ-тэй зуурмагт 1.13 мм зүүг ≥ 10 мм зайтай цэгүүдэд тогтмол хугацаанд суллана", "Зүү суурь хавтангаас 4 ± 1 мм-т зогсох мөч — барьцалдалтын эхлэл", "Хөмөрсөн сорьцонд цагирагт зүү 0.5 мм-ээс илүү нэвтрэхгүй — төгсгөл; EN 197-1-тэй харьцуулна"],
    params: [
      { k: "cem", n: "Цемент", opts: Object.entries(CEM).map(([k, v]) => [k, v.n]), v: "c425" },
      { k: "w", n: "Ус (цементийн массаас)", u: "%", min: 22, max: 34, step: 0.25, v: 26 },
      { k: "adm", n: "Нэмэлт", opts: Object.entries(ADM).map(([k, v]) => [k, v.n]), v: "none" },
      { k: "T", n: "Температур", u: "°C", min: 5, max: 35, step: 1, v: 20 },
    ],
    actions: [{ k: "nc", n: "Хэвийн өтгөрөл: пестик суллах", pri: true, icon: "play" }, { k: "set", n: "Барьцалдалтын хугацаа", icon: "timer" }, { k: "fast", n: "Бүгдийг хурдан гүйцээх", icon: "zap" }],
    chart: { x: "t, мин", y: "Зүү — суурь хавтан хүртэлх зай, мм", type: "both", yr: [0, 40], series: [{ n: "Одоогийн туршилт", c: "#e11d48" }, { n: "Өмнөх туршилт", c: "#94a3b8" }], lines: [{ y: 4, n: "эхлэл 4 мм", c: "#f59e0b" }, { y: 39.5, n: "төгсгөл (0.5 мм)", c: "#7c3aed" }] },
    cols: ["Сорил", "w, %", "t, мин", "Хэмжсэн, мм", "Тайлбар"],
    view: { pos: [-1.2, 6.8, 12.0], target: [-1.2, 1.6, -0.3] },
    reset() {
      Q = []; job = null; clock = 0; ageC = 0; tip = 1.05; dShow = null;
      V.setTool("plunger"); V.setFill(0); V.invert(false); V.holes.length = 0; V.drawTop(pasteCol(0), 0); V.mould.position.y = VGL + 0.2; MM.setFill(0);
      setS(cscr, [`${(+X.p.T).toFixed(0)} °C`, "RH 95 %"]); setS(tm.scr, "0 мин"); setS(bal.scr, "500.0 г"); setS(MM.scr, "0 с"); setL(lbl, `w = ${(+X.p.w).toFixed(2)} %`); setL(lblM, "Холигч");
      drawBoard(); drawOv(); X.step(0);
    },
    onParam(k) {
      if (job) { Q = []; job = null; }
      if (k === "cem") { nc = []; wnc = null; set = null; prev = null; X.clearRows(); X.plotClear(); X.result(null); }
      I.reset();
    },
    onAction(k) { if (k === "fast") fastAll(); else { enqueue(k); startJob(); } },
    tick(dt) {
      if (!job && Q.length) startJob();
      if (job) { job.t += dt; const t = Math.min(job.t, job.dur); if (job.k === "nc") animNC(t, job); else animSet(t, job); if (job.t >= job.dur) endJob(); }
      V.setTip(tip);
      if (job && job.t < 1.6) MM.spin(dt, 1);
      if (job) { setS(tm.scr, `${clock.toFixed(0)} мин`); if (Math.floor(job.t * 12) !== Math.floor((job.t - dt) * 12)) drawOv(); }
      else setL(lbl, set && set.tf ? `t_эх ${set.ti.toFixed(0)} · t_тө ${set.tf.toFixed(0)} мин` : nc.length ? `d = ${nc[nc.length - 1].d.toFixed(1)} мм (w ${nc[nc.length - 1].w.toFixed(2)} %)` : `w = ${(+X.p.w).toFixed(2)} %`);
    },
    read() {
      const m = model(+X.p.w);
      return [["Ус w", (+X.p.w).toFixed(2), "%"], ["Хэвийн өтгөрөл w_НӨ", wnc != null ? wnc.toFixed(2) : "—", wnc != null ? "%" : ""], ["Зай (одоо)", dShow != null ? clamp(dShow, 0, 40).toFixed(1) : "—", dShow != null ? "мм" : ""], ["Цаг", clock.toFixed(0), "мин"],
        ["Эхлэл t_эх", set && set.ti ? set.ti.toFixed(0) : "—", set && set.ti ? "мин" : ""], ["Төгсгөл t_тө", set && set.tf ? set.tf.toFixed(0) : "—", set && set.tf ? "мин" : ""], ["T-ийн коэфф.", m.fT.toFixed(2)]];
    },
    busy: () => !!job || Q.length > 0,
    snap: () => ({ nc, wnc, set: set ? { w: set.w, pts: set.pts, ti: set.ti, tf: set.tf } : null, prev }),
    load(s) {
      if (!s) return; Q = []; job = null;
      nc = (s.nc || []).map((r) => ({ w: +r.w || 0, d: +r.d || 0 })); wnc = s.wnc != null && Number.isFinite(+s.wnc) ? +s.wnc : null;
      set = s.set && Array.isArray(s.set.pts) ? { w: +s.set.w || 0, pts: s.set.pts.map((p) => [+p[0] || 0, +p[1] || 0]), ti: s.set.ti != null ? +s.set.ti : null, tf: s.set.tf != null ? +s.set.tf : null } : null;
      prev = s.prev && Array.isArray(s.prev.pts) ? { pts: s.prev.pts.map((p) => [+p[0] || 0, +p[1] || 0]) } : null;
      if (set || nc.length) { V.setFill(1); if (set && set.tf) { V.invert(true); V.setTool("annular"); ageC = 1; V.drawTop(pasteCol(1), 1); } }
      drawBoard(); drawOv();
    },
  };
  shadow(V.g); shadow(MM.g); shadow(cab);
  return I;
};

/* ======================= blaine — Блейний нарийн ширхэг ======================= */
const BV_BED = 1.876, SREF = 3810, RHOREF = 3.16, KTRUE = 2.214;   // давхаргын эзлэхүүн (см³, мөнгөн усаар), NIST SRM 114q эталон
const etaAir = (T) => { const Tk = T + 273.15; return 1.458e-6 * Tk ** 1.5 / (Tk + 110.4); };     // Сазерланд, Па·с
BM.blaine = (X) => {
  const CEM = {
    c325: { n: "CEM I 32.5 N (бүдүүн нунтаг)", rho: 3.15, S0: 2900, k2: 2.6, k28: 27, e: 0.5 },
    c425: { n: "CEM I 42.5 N (Хөтөл)", rho: 3.15, S0: 3400, k2: 4.3, k28: 31.5, e: 0.5 },
    c525: { n: "CEM I 52.5 R", rho: 3.15, S0: 4600, k2: 4.6, k28: 31.5, e: 0.5 },
    c2p: { n: "CEM II/B-P 32.5 R (пуццолантай)", rho: 2.95, S0: 4100, k2: 2.9, k28: 23, e: 0.53 },
    c3: { n: "CEM III/A 42.5 N (шаартай)", rho: 2.95, S0: 4300, k2: 2.2, k28: 27, e: 0.53 },
  };
  const cem = () => CEM[X.p.cem] || CEM.c425;
  const MSX = -0.5, Y0 = 1.3, M1 = Y0 + 0.9, M2 = Y0 + 0.75, M3 = Y0 + 0.35, AX = 0.22, PX = 0.95, PZ = 0.75, BX = 2.45, BZ = 0.55;
  const LN23 = Math.log(0.75 / 0.35);
  function model() {
    const c = cem(), gmin = +X.p.grind || 0, S = c.S0 + 1600 * (1 - Math.exp(-gmin / 40)), e = clamp(+X.p.e || 0.5, 0.4, 0.6), T0 = +X.p.T || 20, eta = etaAir(T0);
    const t = (S * c.rho * (1 - e) * Math.sqrt(0.1 * eta) / (KTRUE * Math.sqrt(e ** 3))) ** 2, m = c.rho * BV_BED * (1 - e);
    const f2 = c.k2 * (S / 1000) ** 1.3, f28 = c.k28 * (S / 1000) ** 0.4, R45 = 120 * Math.exp(-S / 1250);
    return { c, S, e, T0, eta, t, m, f2, f28, R45 };
  }
  const tRef = (T0) => (SREF * RHOREF * 0.5 * Math.sqrt(0.1 * etaAir(T0)) / (KTRUE * Math.sqrt(0.125))) ** 2;
  /* ---- 3D: U-манометр ---- */
  const glassM = own(X, "#e6f2f8", { op: 0.32, r: 0.05, side: true }), liqM = X.mat("#c81e1e", { r: 0.25 }), steel = "#c3c9d1";
  const st = new T.Group(); X.add(st, MSX, 0, 0);
  st.add(X.box(1.6, 0.15, 1.0, "#5b4636", { r: 0.7 }));
  const pnl = X.box(1.3, 3.5, 0.06, "#7c5a3c", { r: 0.8 }); pnl.position.set(0, 0.15, -0.3); st.add(pnl);
  [-AX, AX].forEach((x) => { const gt = X.cyl(0.05, 0.05, x > 0 ? 2.1 : 2.4, glassM, { open: true, seg: 16 }); gt.position.set(x, 0.5, 0); gt.renderOrder = 2; st.add(gt);
    [1.0, 2.4].forEach((y) => { const cl = X.box(0.16, 0.06, 0.3, "#9ca3af", { m: 0.6 }); cl.position.set(x, y, -0.15); st.add(cl); }); });
  const bendG = new T.Mesh(new T.TorusGeometry(AX, 0.05, 10, 24, Math.PI), glassM); bendG.rotation.z = Math.PI; bendG.position.set(0, 0.5, 0); bendG.renderOrder = 2; st.add(bendG);
  const bendL = new T.Mesh(new T.TorusGeometry(AX, 0.03, 8, 24, Math.PI), liqM); bendL.rotation.z = Math.PI; bendL.position.set(0, 0.5, 0); st.add(bendL);
  const colL = X.cyl(0.031, 0.031, 1, liqM, { seg: 12 }), colR = X.cyl(0.031, 0.031, 1, liqM, { seg: 12 }); colL.position.set(-AX, 0.5, 0); colR.position.set(AX, 0.5, 0); st.add(colL, colR);
  [[M1, "1"], [M2, "2"], [M3, "3"], [Y0, "4"]].forEach(([y, n]) => { const mk = new T.Mesh(new T.TorusGeometry(0.052, 0.006, 4, 20), X.mat("#111827")); mk.rotation.x = Math.PI / 2; mk.position.set(AX, y, 0); st.add(mk); const tx = X.text(n, { w: 0.12, size: 64, color: "#111827" }); tx.position.set(AX + 0.14, y, 0.01); st.add(tx); });
  const sock = X.cyl(0.05, 0.09, 0.15, glassM, { open: true }); sock.position.set(AX, 2.6, 0); st.add(sock);
  const sbr = ccyl(X, 0.03, 0.42, glassM); sbr.rotation.z = Math.PI / 2; sbr.position.set(AX + 0.25, 2.35, 0); st.add(sbr);
  const cock = new T.Group(); cock.position.set(AX + 0.32, 2.35, 0); st.add(cock); cock.add(ccyl(X, 0.06, 0.16, own(X, "#e6f2f8", { op: 0.6 }))); const key = X.box(0.04, 0.03, 0.24, "#e6f2f8"); key.position.y = 0.08; cock.add(key);
  X.add(X.tube([[MSX + AX + 0.46, 2.35, 0], [MSX + AX + 0.75, 2.2, 0.1], [MSX + 1.15, 1.0, 0.35], [MSX + 1.15, 0.45, 0.4]], 0.035, "#7f1d1d", { seg: 24 }), 0, 0, 0);
  const bulb = new T.Mesh(new T.SphereGeometry(0.22, 20, 14), X.mat("#991b1b", { r: 0.6 })); bulb.scale.set(1, 0.85, 1); X.add(bulb, MSX + 1.15, 0.2, 0.4);
  X.tag(st, "Блейний U-манометр (EN 196-6, ASTM C204): дибутилфталат, 4 тэмдэг; хугацааг 2 → 3-р тэмдгийн хооронд хэмжинэ");
  X.tag(bulb, "Резинэн аспиратор — шингэнийг 1-р тэмдэг хүртэл сорно");
  // нэвчүүлэх үүр ба плунжер
  const cell = new T.Group(); X.add(cell, PX, 0, PZ);
  const cellB = X.cyl(0.125, 0.125, 0.5, steel, { m: 0.85, r: 0.25, seg: 24 }); cell.add(cellB); const cl2 = X.cyl(0.14, 0.14, 0.04, steel, { m: 0.85 }); cl2.position.y = 0.46; cell.add(cl2);
  const bedM = X.cyl(0.1, 0.1, 0.15, "#9ca3af", { r: 0.9 }); bedM.position.y = 0.2; bedM.visible = false; cell.add(bedM);
  X.tag(cell, "Нэвчүүлэх үүр Ø12.7 мм: цоолсон диск, 2 шүүлтүүр цаас, цементийн давхарга (V = 1.876 см³)");
  const plg = new T.Group(); X.add(plg, PX + 0.45, 0, PZ); const pr = X.cyl(0.098, 0.098, 0.5, steel, { m: 0.9, r: 0.2 }); plg.add(pr); const pc = X.cyl(0.16, 0.16, 0.06, steel, { m: 0.9 }); pc.position.y = 0.5; plg.add(pc); const ph = X.cyl(0.05, 0.05, 0.2, "#111827"); ph.position.y = 0.56; plg.add(ph);
  X.tag(plg, "Плунжер — цагираг нь үүрийн ирмэгт тултал шахаж давхаргын өндрийг тогтооно");
  const fp = X.cyl(0.12, 0.12, 0.08, "#f8fafc", { r: 0.9 }); X.add(fp, PX - 0.1, 0, PZ + 0.5); X.tag(fp, "Шүүлтүүр цаас (Ø12.7 мм)");
  const bal = balance(X, { w: 1.3, d: 1.3 }); X.add(bal.g, BX, 0, BZ);
  const shield = X.box(1.15, 0.9, 1.0, own(X, "#e6f2f8", { op: 0.2, r: 0.05, side: true })); shield.renderOrder = 2; X.add(shield, BX, 0.42, BZ - 0.1);
  X.tag(bal.g, "Аналитик жин 0.001 г (салхивчтай): m = ρ·V·(1 − e)");
  const boat = X.box(0.3, 0.04, 0.22, "#e5e7eb"); X.add(boat, BX, bal.top, BZ + bal.pz); const pile = X.sphere(0.07, "#9ca3af"); pile.scale.y = 0.6; X.add(pile, BX, bal.top + 0.05, BZ + bal.pz);
  const sw = meter(X, 1.1, 0.62, { label: "СЕКУНДОМЕР" }); X.add(sw.g, 2.4, 0, -0.9);
  const ref = X.bottle({ label: "SRM 114q", color: "#475569", h: 0.8, r: 0.26 }); X.add(ref, 3.6, 0, -0.5); X.tag(ref, "Эталон цемент NIST SRM 114q: S = 3810 см²/г, ρ = 3.16 г/см³");
  // 45 мкм агаарын урсгалт шигшүүр
  const sv = new T.Group(); X.add(sv, -2.75, 0, 0.35);
  sv.add(X.rbox(1.5, 0.75, 1.5, 0.08, "#e2e8f0", { r: 0.5 })); const svr = X.cyl(0.6, 0.6, 0.18, "#c9a44c", { m: 0.8, r: 0.3 }); svr.position.y = 0.75; sv.add(svr);
  const svm = X.cyl(0.57, 0.57, 0.01, own(X, "#d6c08a", { r: 0.5, m: 0.5 })); svm.position.y = 0.86; sv.add(svm);
  const lid = new T.Mesh(new T.SphereGeometry(0.6, 24, 10, 0, TAU, 0, Math.PI / 2), own(X, "#dbeafe", { op: 0.35, side: true })); lid.scale.y = 0.45; lid.position.y = 0.93; lid.renderOrder = 2; sv.add(lid);
  const svs = X.screen(0.7, 0.22, { px: 200, bg: "#0b1a12", fg: "#7dffb2", init: "0 с" }); svs.mesh.position.set(0, 0.45, 0.755); sv.add(svs.mesh);
  const svp = X.sphere(0.05, "#9ca3af"); svp.position.y = 0.9; sv.add(svp); const pts = []; for (let i = 0; i < 10; i++) { const p = X.sphere(0.025, "#a1a1aa"); p.visible = false; sv.add(p); pts.push(p); }
  X.add(X.tube([[-2.75 - 0.75, 0.3, 0.35], [-3.8, 0.4, 0.0], [-4.05, 0.9, -0.55]], 0.06, "#334155", { seg: 16 }), 0, 0, 0);
  const vac = X.cyl(0.5, 0.5, 1.3, "#475569", { m: 0.4, r: 0.5 }); X.add(vac, -4.1, 0, -0.75);
  X.tag(sv, "Агаарын урсгалт шигшүүр 45 мкм (вакуум 2–2.5 кПа, 10 г, 3–5 мин)");
  const lc = X.vessel("flask", { r: 0.32, h: 1.5, color: "#e0f2fe", level: 0.35, op: 0.4 }); X.add(lc.g, -1.95, 0, -1.4); X.tag(lc.g, "Ле Шателье колб — цементийн нягт ρ (керосинд)");
  const bd = board(X, 3.7, 2.5, { px: 800, y: 1.55 }); X.add(bd.g, 2.3, 0, -2.55); X.tag(bd.g, "Самбар: нарийн ширхэг ба эрт бат бэх (EN 196-1)");
  const ov = X.overlay({ title: "Манометр ба давхарга (томруулсан)", w: 230, h: 210 });
  const lbl = X.label("", [MSX, 3.95, 0], { cls: "big" }), lblS = X.label("", [-2.75, 1.75, 0.35]);
  /* ---- төлөв ---- */
  let Q = [], job = null, Kcal = null, tR = null, test = null, siv = null, yR = Y0, tDisp = 0, hist = [];
  function setLiq() { const yL = 2 * Y0 - yR; colR.scale.y = Math.max(0.01, yR - 0.5); colL.scale.y = Math.max(0.01, yL - 0.5); }
  function drawOv(bedH) {
    const o = ov.ctx, W = ov.W, H = ov.H; o.fillStyle = "#0b1020"; o.fillRect(0, 0, W, H);
    const top = 20, k = 150 / 1.0, ys = (y) => top + (M1 + 0.1 - y) * k;
    o.fillStyle = "#1e293b"; o.fillRect(60, top, 26, 165); o.fillStyle = "#c81e1e"; const yy = ys(yR); o.fillRect(64, yy, 18, top + 165 - yy);
    [[M1, "1"], [M2, "2"], [M3, "3"], [Y0, "4"]].forEach(([y, n]) => { o.strokeStyle = "#e2e8f0"; o.lineWidth = 1.5; o.beginPath(); o.moveTo(54, ys(y)); o.lineTo(92, ys(y)); o.stroke(); txt(o, n, 46, ys(y), { f: F(11, 800), c: "#e2e8f0", a: "right" }); });
    o.strokeStyle = "#facc15"; o.setLineDash([3, 3]); o.beginPath(); o.moveTo(96, ys(M2)); o.lineTo(110, ys(M2)); o.lineTo(110, ys(M3)); o.lineTo(96, ys(M3)); o.stroke(); o.setLineDash([]);
    txt(o, "t", 116, (ys(M2) + ys(M3)) / 2, { f: F(12, 800), c: "#facc15" });
    // давхарга
    o.fillStyle = "#64748b"; o.fillRect(150, 60, 50, 110); o.fillStyle = "#0b1020"; o.fillRect(158, 60, 34, 102);
    const h = 30 * (bedH ?? 0); if (h > 0) { o.fillStyle = "#f8fafc"; o.fillRect(158, 158 - h - 3, 34, 3); o.fillRect(158, 158, 34, 3); o.fillStyle = "#9ca3af"; o.fillRect(158, 158 - h, 34, h); }
    o.fillStyle = "#94a3b8"; o.fillRect(158, 161, 34, 3); for (let i = 0; i < 5; i++) { o.fillStyle = "#0b1020"; o.fillRect(161 + i * 6, 161, 2, 3); }
    txt(o, "давхарга", 175, 182, { f: F(10, 700), c: "#94a3b8", a: "center" }); txt(o, `e = ${(+X.p.e).toFixed(3)}`, 175, 50, { f: F(11, 800), c: "#7dffb2", a: "center" });
    txt(o, `t = ${tDisp.toFixed(1)} с`, 8, H - 12, { f: F(13, 800), c: "#7dffb2" });
  }
  function drawBoard() {
    const m = model(), c = m.c;
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
      txt(g, `Эрт бат бэх – нарийн ширхэг: ${c.n.split(" (")[0]}`, 14, 24, { f: F(26, 800) });
      const c2 = [], c28 = []; for (let S = 2500; S <= 6000; S += 100) { c2.push([S, c.k2 * (S / 1000) ** 1.3]); c28.push([S, c.k28 * (S / 1000) ** 0.4]); }
      const P = hist.filter((h) => h.cem === X.p.cem);
      gplot(g, 2, 40, 560, H - 44, [{ pts: c28, c: "#94a3b8", w: 3 }, { pts: c2, c: "#2563eb", w: 3 }, { pts: P.map((h) => [h.S, h.f28]), c: "#475569", dots: 8, line: false }, { pts: P.map((h) => [h.S, h.f2]), c: "#e11d48", dots: 9, line: false }],
        { xr: [2500, 6000], yr: [0, 80], xt: [2500, 3500, 4500, 5500], xl: "S (Блейн), см²/г", yl: "f_c, МПа", fs: 20, lines: [{ y: 10, n: "2 хон ≥ 10 (N)", c: "#f59e0b" }] });
      txt(g, "28 хон", 470, 70, { f: F(20, 800), c: "#64748b" }); txt(g, "2 хон", 470, 230, { f: F(20, 800), c: "#2563eb" });
      let y = 70; const line = (a, b, cc) => { txt(g, a, 580, y, { f: F(19, 600), c: "#475569" }); txt(g, b, 580, y + 27, { f: F(25, 800), c: cc || "#0f172a" }); y += 66; };
      line("K (эталон)", Kcal ? Kcal.toFixed(3) : "—"); line("S, см²/г", test ? test.S.toFixed(0) : "—", "#1d4ed8"); line("R₄₅, %", siv ? siv.R.toFixed(1) : "—"); line("f₂ / f₂₈, МПа", test ? `${test.f2.toFixed(0)} / ${test.f28.toFixed(0)}` : "—");
    });
  }
  /* ---- ажлууд ---- */
  function enqueue(k) {
    if (k === "test" && Kcal == null && !Q.includes("cal") && job?.k !== "cal") { Q.push("cal"); X.note("Эхлээд эталон цементээр K тогтмолыг тодорхойлно"); }
    if (Q.includes(k) || job?.k === k) return; Q.push(k);
  }
  const RUN = 6.0;
  function startJob() {
    if (job || !Q.length) return; const k = Q.shift(); job = { k, t: 0 }; const m = model();
    if (k === "cal") { const t0 = tRef(m.T0); job.ts = [0, 1].map(() => t0 * (1 + X.noise(0.006))); job.m = RHOREF * BV_BED * 0.5; job.dur = 2 * RUN; job.rec = [false, false]; job.e = 0.5; X.plotClear(); X.step(1); }
    else if (k === "test") { job.ts = [0, 1].map(() => m.t * (1 + X.noise(0.007))); job.m = m.m; job.dur = 2 * RUN; job.rec = [false, false]; job.e = m.e; job.M = m; X.plotClear(); X.step(2); }
    else { job.dur = 4.0; job.R = Math.max(0.05, m.R45 * (1 + X.noise(0.06))); X.step(5); }
  }
  // нэг тодорхойлолт: 0–0.5 жигнэх, 0.5–1.3 давхарга бэлтгэх, 1.3–1.7 манометрт суулгах, 1.7–2.2 сорох, 2.2–2.4 хаах, 2.4–5.6 урсах, 5.6–6.0 бичих
  function animRun(t, j, r) {
    const tr = j.ts[r], tauR = tr / LN23, d1 = M1 - Y0, aFall = 3.2, tauA = aFall / Math.log(d1 / 0.35);
    if (t < 0.5) { setS(bal.scr, (j.m * clamp(t / 0.4, 0, 1)).toFixed(3) + " г"); pile.visible = true; cell.position.set(PX, 0, PZ); bedM.visible = false; plg.position.set(PX + 0.45, 0, PZ); yR = Y0; tDisp = 0; setS(sw.scr, "0.0 с"); }
    else if (t < 1.3) { const u = (t - 0.5) / 0.8; pile.visible = u < 0.3; bedM.visible = u > 0.3; bedM.scale.y = clamp((u - 0.3) / 0.3, 0.05, 1); if (u > 0.55) { const v = ease((u - 0.55) / 0.45); plg.position.set(PX, 0.95 - 0.43 * Math.sin(v * Math.PI) * (v < 0.5 ? 1 : 1), PZ); } }
    else if (t < 1.7) { plg.position.set(PX + 0.45, 0, PZ); const u = ease((t - 1.3) / 0.4); cell.position.set(lerp(PX, MSX + AX, u), lerp(0, 2.68, u) + Math.sin(u * Math.PI) * 0.4, lerp(PZ, 0, u)); }
    else if (t < 2.2) { cell.position.set(MSX + AX, 2.68, 0); const u = (t - 1.7) / 0.5; bulb.scale.set(1 - 0.25 * Math.sin(u * Math.PI * 3) ** 2, 0.85, 1); yR = lerp(Y0, M1, ease(u)); key.rotation.y = 0; }
    else if (t < 2.4) { key.rotation.y = Math.PI / 2 * ease((t - 2.2) / 0.2); yR = M1; }
    else if (t < 5.6) { const ta = t - 2.4; yR = Y0 + d1 * Math.exp(-ta / tauA); const realT = ta * tauR / tauA, t2 = tauR * Math.log(d1 / 0.75);
      tDisp = yR > M2 ? 0 : yR > M3 ? realT - t2 : tr; setS(sw.scr, `${tDisp.toFixed(1)} с`);
      if (Math.floor(ta * 4) !== Math.floor((ta - 1 / 30) * 4)) X.plot(r === 0 ? 0 : 1, +realT.toFixed(1), +Math.log(d1 / (yR - Y0)).toFixed(4)); }
    else { yR = Y0 + 0.35 * Math.exp(-(t - 5.6)); tDisp = tr; setS(sw.scr, `${tr.toFixed(1)} с`); recRun(j, r); }
    setLiq(); setL(lbl, t < 2.4 ? (j.k === "cal" ? `Эталон: ${r + 1}-р давхарга` : `Сорьц: ${r + 1}-р давхарга`) : `t = ${tDisp.toFixed(1)} с`);
  }
  function recRun(j, r) {
    if (j.rec[r]) return; j.rec[r] = true; const t = j.ts[r];
    X.row([j.k === "cal" ? `Эталон-${r + 1}` : `Сорьц-${r + 1}`, +j.m.toFixed(3), +t.toFixed(1), "—", `e = ${j.e.toFixed(3)} · ${(+X.p.T).toFixed(0)} °C`]);
  }
  function finish(j) {
    if (j.k === "cal") {
      recRun(j, 0); recRun(j, 1); tR = mean(j.ts); const eta = etaAir(+X.p.T || 20);
      Kcal = SREF * RHOREF * 0.5 * Math.sqrt(0.1 * eta) / (Math.sqrt(0.125) * Math.sqrt(tR));
      X.row(["K тогтмол", "—", +tR.toFixed(1), SREF, `K = ${Kcal.toFixed(3)} (S·ρ(1−e)√(0.1η)/(√e³·√t))`]);
    } else if (j.k === "test") {
      recRun(j, 0); recRun(j, 1); const t = mean(j.ts), m = j.M, c = m.c, corr = !!X.p.corr;
      const S = corr ? Kcal * Math.sqrt(m.e ** 3) * Math.sqrt(t) / (c.rho * (1 - m.e) * Math.sqrt(0.1 * m.eta)) : SREF * Math.sqrt(t / tR);
      const f2 = c.k2 * (m.S / 1000) ** 1.3, f28 = c.k28 * (m.S / 1000) ** 0.4;
      const spread = Math.abs(j.ts[0] - j.ts[1]) / t * 100;
      test = { S, St: m.S, t, f2, f28, corr, spread }; hist.push({ cem: X.p.cem, S: m.S, f2, f28 }); if (hist.length > 40) hist.shift();
      X.row(["Хувийн гадаргуу", +m.m.toFixed(3), +t.toFixed(1), Math.round(S), corr ? `${(S / 10).toFixed(0)} м²/кг · зөрүү ${spread.toFixed(1)} %` : "засваргүй (S_ref·√(t/t_ref))"]);
      X.step(3); X.step(4);
    } else {
      const R = j.R; siv = { R, m: 10 * R / 100 }; X.row(["45 мкм шигшүүр", "10.000", "—", "—", `үлдэгдэл ${siv.m.toFixed(3)} г → R₄₅ = ${R.toFixed(1)} %`]);
    }
    resultText();
  }
  function resultText() {
    const p = [], m = model();
    if (Kcal) p.push(`Эталоноор (SRM 114q, t<sub>ref</sub> = ${tR.toFixed(1)} с) багажийн тогтмол <b>K = ${Kcal.toFixed(3)}</b>.`);
    if (test) { const err = (test.S - test.St) / test.St * 100;
      p.push(`${m.c.n}: t = ${test.t.toFixed(1)} с → <b>S = ${test.S.toFixed(0)} см²/г (${(test.S / 10).toFixed(0)} м²/кг)</b>${test.corr ? "" : ` — нягт, сүвэрхэг, агаарын зуурамтгайн засваргүй тул ${err >= 0 ? "+" : ""}${err.toFixed(1)} % алдаатай (жинхэнэ ≈ ${test.St.toFixed(0)})`}. ` +
        `ASTM C150 (I төрөл): ≥ 2600 см²/г → ${test.St >= 2600 ? "✓" : "✗"}. Хоёр тодорхойлолтын зөрүү ${test.spread.toFixed(1)} % (≤ 1 % байх ёстой). ` +
        `Тооцоот бат бэх (EN 196-1 зуурмаг): f₂ ≈ <b>${test.f2.toFixed(1)} МПа</b>, f₂₈ ≈ ${test.f28.toFixed(1)} МПа — нарийн нунтаглах тусам эрт бат бэх хурдан өснө (f₂ ∝ S<sup>1.3</sup>), 28 хоногийнх бага өснө (∝ S<sup>0.4</sup>), харин ус хэрэгцээ, агшилт, тээрмийн эрчим хүч нэмэгдэнэ.`); }
    if (siv) p.push(`45 мкм-ийн үлдэгдэл <b>R₄₅ = ${siv.R.toFixed(1)} %</b> (${siv.R < 5 ? "нарийн" : siv.R < 12 ? "ердийн" : "бүдүүн"} нунтаг).`);
    if (p.length) X.result(p.join("<br>")); else X.result(null);
    if (Kcal && test && siv) X.step(6);
  }
  function animSieve(t, j) {
    lid.visible = true; const on = t > 0.4 && t < 3.4; svm.rotation.y += on ? 0.4 : 0;
    pts.forEach((p, i) => { p.visible = on; if (on) { const a = t * 9 + i * 0.63, r = 0.25 + 0.25 * Math.sin(t * 3 + i); p.position.set(Math.cos(a) * r, 0.92 + 0.12 * Math.abs(Math.sin(t * 7 + i)), Math.sin(a) * r); } });
    svp.scale.setScalar(on ? Math.max(0.3, 1 - (t - 0.4) / 3) : t >= 3.4 ? Math.max(0.3, Math.sqrt(j.R / 15)) : 1);
    setS(svs, `${Math.round(clamp((t - 0.4) / 3, 0, 1) * 300)} с`); setL(lblS, t < 3.4 ? "Шигшиж байна (вакуум 2 кПа)" : `R₄₅ = ${j.R.toFixed(1)} %`);
  }
  function endJob() { const j = job; if (!j) return; job = null; if (j.k === "sieve") { animSieve(3.9, j); pts.forEach((p) => (p.visible = false)); } else { yR = Y0; setLiq(); key.rotation.y = 0; cell.position.set(PX, 0, PZ); bedM.visible = true; bedM.scale.y = 1; plg.position.set(PX + 0.45, 0, PZ); tDisp = mean(j.ts); setS(sw.scr, `${tDisp.toFixed(1)} с`); setS(bal.scr, j.m.toFixed(3) + " г");
      j.ts.forEach((tr, r) => { const tauR = tr / LN23, tEnd = tauR * Math.log((M1 - Y0) / 0.35), pts = []; for (let q = 0; q <= 14; q++) { const rt = tEnd * q / 14; pts.push([+rt.toFixed(1), +(rt / tauR * (1 + X.noise(0.004))).toFixed(4)]); } X.plotSet(r, pts); }); }
    finish(j); drawBoard(); drawOv(1); setL(lbl, test ? `S = ${test.S.toFixed(0)} см²/г` : Kcal ? `K = ${Kcal.toFixed(3)}` : "Блейн"); X.sync(); }
  function fastAll() { if (Kcal == null && !Q.includes("cal") && job?.k !== "cal") Q.unshift("cal"); if (!test && !Q.includes("test") && job?.k !== "test") Q.push("test"); if (!siv && !Q.includes("sieve") && job?.k !== "sieve") Q.push("sieve"); for (let g = 0; g < 8 && (job || Q.length); g++) { if (!job) startJob(); endJob(); } }

  const I = {
    title: "Блейний аргаар цементийн хувийн гадаргуу (EN 196-6 / ASTM C204), 45 мкм үлдэгдэл, эрт бат бэх",
    goal: "Блейний агаар нэвтрүүлэх багажийг эталон цементээр (NIST SRM 114q) тохируулж <b>K</b> тогтмолыг олох, тодорхой сүвэрхэгтэй (e) нягтруулсан цементийн давхаргаар тогтмол эзлэхүүн агаар нэвтрэх <b>хугацаа t</b>-гээр <b>хувийн гадаргуу S</b>-ийг тооцоолох, 45 мкм-ийн шигшүүрийн үлдэгдэл ба нарийн ширхгийн <b>эрт бат бэх</b>эд үзүүлэх нөлөөг үнэлэх.",
    kit: ["Блейний багаж: U-манометр (дибутилфталат), нэвчүүлэх үүр Ø12.7 мм, цоолсон диск, плунжер", "Шүүлтүүр цаас, резинэн аспиратор, секундомер 0.1 с", "Аналитик жин 0.001 г, Ле Шателье колб (нягт)", "Эталон цемент NIST SRM 114q (S = 3810 см²/г)", "45 мкм агаарын урсгалт шигшүүр, тоос сорогч", "Лабораторийн бөмбөлөгт тээрэм (нэмэлт нунтаглалт)"],
    theory: "<p><b>Козени–Карманы хамаарал</b>: давхаргаар ламинар урсах агаарын хувьд S = (K/ρ)·√(e³)/(1 − e)·√t/√(0.1η) (EN 196-6), S — см²/г, ρ — цементийн нягт г/см³, e — давхаргын сүвэрхэг, t — шингэн 2 → 3-р тэмдгийг өнгөрөх хугацаа с, η — агаарын динамик зуурамтгай Па·с (20 °C-д 1.81·10⁻⁵).</p>" +
      "<p><b>Тохируулга:</b> K = S<sub>ref</sub>·ρ<sub>ref</sub>(1 − e)√(0.1η)/(√e³·√t<sub>ref</sub>). Давхаргын масс m = ρ·V·(1 − e), V = 1.876 см³ (мөнгөн ус шилжүүлэх аргаар). EN 196-6: CEM I-д e = 0.500, бусад цементэд ихэвчлэн 0.530. Хялбаршуулсан хэлбэр: S = S<sub>ref</sub>·(ρ<sub>ref</sub>/ρ)·√(t/t<sub>ref</sub>)·[(1 − e<sub>ref</sub>)/(1 − e)]·√(e³/e<sub>ref</sub>³)·√(η<sub>ref</sub>/η).</p>" +
      "<p>Манометрийн шингэний түвшний зөрүү экспоненциалаар буурна: Δh = Δh₁·e<sup>−t/τ</sup> → ln(Δh₁/Δh) – t нь шулуун (график). <b>45 мкм үлдэгдэл</b> — бүдүүн хэсгийн хэмжүүр; Блейний S ба R₄₅ хоёулаа ширхгийн тархалтыг тодорхойлно.</p>" +
      "<p><b>Эрт бат бэх:</b> хувийн гадаргуу их байх тусам усжилт хурдан — 2 хоногийн бат бэх ойролцоогоор S<sup>1.3</sup>, 28 хоногийнх S<sup>0.4</sup>-тэй пропорциональ. Ердийн S: CEM I 42.5 N 3000–3800, 52.5 R 4200–5500 см²/г.</p>",
    safety: "Дибутилфталат хортой — манометрийг хэт хүчтэй сорж шингэнийг үүр рүү оруулахгүй. Цементийн тоос — тоосны маск. Мөнгөн ус (эзлэхүүн тохируулга) зөвхөн татах шүүгээнд. Шигшүүрийн вакуумыг асаахаас өмнө тагийг сайтар таглана.",
    steps: ["Цементийн нягтыг (Ле Шателье) мэдэж, давхаргын масс m = ρV(1 − e)-г жигнэнэ", "Эталон цементээр 2 давхарга бэлтгэж t_ref-ийг хэмжин K тогтмолыг олно", "Сорьц цементийн давхаргыг шүүлтүүр цаасны хооронд плунжероор нягтруулна", "Шингэнийг 1-р тэмдэг хүртэл сорж хааж, 2 → 3-р тэмдгийн хугацааг 2 удаа хэмжинэ",
      "S-ийг тооцоолж (нягт, e, температурын засвартай) м²/кг-аар илэрхийлнэ", "10 г дээжийг 45 мкм шигшүүрээр шигшиж үлдэгдэл R₄₅-ыг олно", "Нунтаглалтыг өөрчилж S, R₄₅ ба эрт бат бэхийн хамаарлыг дүгнэнэ"],
    params: [
      { k: "cem", n: "Цементийн дээж", opts: Object.entries(CEM).map(([k, v]) => [k, v.n]), v: "c425" },
      { k: "grind", n: "Нэмэлт нунтаглалт (тээрэм)", u: "мин", min: 0, max: 60, step: 5, v: 0 },
      { k: "e", n: "Давхаргын сүвэрхэг e", min: 0.47, max: 0.55, step: 0.005, v: 0.5 },
      { k: "T", n: "Лабораторийн температур", u: "°C", min: 16, max: 28, step: 1, v: 20 },
      { k: "corr", n: "Нягт, e, η-ийн засвар хийх", bool: true, v: true },
    ],
    actions: [{ k: "cal", n: "Эталоноор K тогтоох", icon: "check" }, { k: "test", n: "Сорьцын t хэмжих → S", pri: true, icon: "timer" }, { k: "sieve", n: "45 мкм шигших", icon: "play" }, { k: "fast", n: "Бүгдийг хурдан гүйцээх", icon: "zap" }],
    chart: { x: "t, с", y: "ln(Δh₁/Δh)", type: "scatter", fit: true, series: [{ n: "1-р давхарга", c: "#2563eb" }, { n: "2-р давхарга", c: "#e11d48" }] },
    cols: ["Сорил", "m, г", "t, с", "S, см²/г", "Тайлбар"],
    view: { pos: [0.1, 4.7, 9.2], target: [0.1, 1.55, -0.3] },
    reset() {
      Q = []; job = null; yR = Y0; tDisp = 0; setLiq(); key.rotation.y = 0; bulb.scale.set(1, 0.85, 1); cell.position.set(PX, 0, PZ); plg.position.set(PX + 0.45, 0, PZ); bedM.visible = false; pile.visible = true; pts.forEach((p) => (p.visible = false)); svp.scale.setScalar(1);
      const m = model(); setS(bal.scr, m.m.toFixed(3) + " г"); setS(sw.scr, "0.0 с"); setS(svs, "0 с"); setL(lbl, `m = ${m.m.toFixed(3)} г`); setL(lblS, "45 мкм шигшүүр");
      drawBoard(); drawOv(0); X.step(0);
    },
    onParam(k) { if (job) { job = null; Q = []; } if (k === "T") { Kcal = null; tR = null; } test = null; siv = null; X.plotClear(); resultText(); I.reset(); },
    onAction(k) { if (k === "fast") fastAll(); else { enqueue(k); startJob(); } },
    tick(dt) {
      if (!job && Q.length) startJob();
      if (job) { job.t += dt; const t = Math.min(job.t, job.dur);
        if (job.k === "sieve") animSieve(t, job); else { const r = t < RUN ? 0 : 1; animRun(t - r * RUN, job, r); if (r === 1 && !job.rec[0]) recRun(job, 0); }
        if (Math.floor(job.t * 10) !== Math.floor((job.t - dt) * 10)) drawOv(bedM.visible ? 1 : 0);
        if (job.t >= job.dur) endJob(); }
    },
    read() {
      const m = model();
      return [["Нягт ρ", m.c.rho.toFixed(2), "г/см³"], ["Давхаргын масс m", m.m.toFixed(3), "г"], ["Хугацаа t", tDisp.toFixed(1), "с"], ["η агаар", (m.eta * 1e5).toFixed(3), "·10⁻⁵ Па·с"], ["K", Kcal ? Kcal.toFixed(3) : "—"],
        ["S", test ? test.S.toFixed(0) : "—", test ? "см²/г" : ""], ["R₄₅", siv ? siv.R.toFixed(1) : "—", siv ? "%" : ""], ["f₂ (тооц.)", test ? test.f2.toFixed(1) : "—", test ? "МПа" : ""]];
    },
    busy: () => !!job || Q.length > 0,
    snap: () => ({ Kcal, tR, test, siv, hist }),
    load(s) {
      if (!s) return; job = null; Q = [];
      Kcal = Number.isFinite(+s.Kcal) && s.Kcal != null ? +s.Kcal : null; tR = Number.isFinite(+s.tR) && s.tR != null ? +s.tR : null;
      test = s.test && Number.isFinite(+s.test.S) ? { S: +s.test.S, St: +s.test.St || +s.test.S, t: +s.test.t || 0, f2: +s.test.f2 || 0, f28: +s.test.f28 || 0, corr: !!s.test.corr, spread: +s.test.spread || 0 } : null;
      siv = s.siv && Number.isFinite(+s.siv.R) ? { R: +s.siv.R, m: +s.siv.m || 0 } : null;
      hist = Array.isArray(s.hist) ? s.hist.slice(-40).map((h) => ({ cem: String(h.cem), S: +h.S || 0, f2: +h.f2 || 0, f28: +h.f28 || 0 })) : [];
      if (test) bedM.visible = true; resultText(); drawBoard(); drawOv(test ? 1 : 0);
    },
  };
  shadow(st); shadow(sv); shadow(cell);
  return I;
};

/* ======================= gypsum — гипсийн барьцалдалт, бат бэх, хавтангийн цавуу ======================= */
// цагны төрлийн индикатор (0.01 мм): {g, set(мм)} — нүүр +z, иш доош
function dialInd(X, r = 0.26) {
  const g = new T.Group(), [cv, c] = canvas(256, 256);
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  for (let i = 0; i < 100; i++) { const a = i / 100 * TAU, l = i % 10 === 0 ? 22 : i % 5 === 0 ? 15 : 9; c.strokeStyle = "#111827"; c.lineWidth = i % 10 === 0 ? 3 : 1.6; c.beginPath(); c.moveTo(Math.sin(a) * 118, -Math.cos(a) * 118); c.lineTo(Math.sin(a) * (118 - l), -Math.cos(a) * (118 - l)); c.stroke(); }
  c.font = F(19, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle"; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.fillText(String(i * 10), Math.sin(a) * 82, -Math.cos(a) * 82); }
  c.font = F(14, 700); c.fillStyle = "#475569"; c.fillText("0.01 мм", 0, 40);
  const body = ccyl(X, r, 0.12, "#dfe3e8", { m: 0.65, r: 0.3, seg: 32 }); body.rotation.x = Math.PI / 2; g.add(body);
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.062; g.add(face);
  const ng = new T.BoxGeometry(0.012, r * 0.84, 0.005); ng.translate(0, r * 0.84 / 2 - r * 0.14, 0); const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.068; g.add(needle);
  const stem = X.cyl(0.03, 0.03, 0.3, "#c7ccd4", { m: 0.85 }); stem.rotation.z = Math.PI / 2; stem.position.set(-r - 0.28, 0, 0); g.add(stem);
  return { g, set(mm) { needle.rotation.z = -(fin(mm) / 1) * TAU; } };
}
BM.gypsum = (X) => {
  const TYP = { b: { n: "β-гипс (барилгын, Г-5 Б II)", wnc: 0.60, A: 41, B: 3.27, ti: 7, tf: 14, eps: 0.20, Q: 110 }, a: { n: "α-гипс (өндөр бат бэхтэй, Г-16…Г-25)", wnc: 0.38, A: 86.7, B: 3.27, ti: 9, tf: 20, eps: 0.25, Q: 105 } };
  const ADM = { none: { n: "Нэмэлтгүй", fi: 1, ff: 1, fs: 1, fe: 1 }, ret: { n: "Удаашруулагч (нимбэгийн хүчил 0.05 %)", fi: 2.6, ff: 2.3, fs: 0.85, fe: 0.9 }, acc: { n: "Хурдасгагч (K₂SO₄ 0.5 %)", fi: 0.45, ff: 0.5, fs: 1.0, fe: 0.65 } };
  const ADH = { g: { n: "Гипсэн цавуу (дотор, хуурай)", v: { dry: 0.95, water: 0.18, heat: 0.75, ft: 0.12 } }, c1: { n: "Цементэн C1 (EN 12004)", v: { dry: 0.85, water: 0.62, heat: 0.58, ft: 0.55 } }, c2: { n: "Цементэн C2TE (полимертэй)", v: { dry: 1.55, water: 1.12, heat: 1.2, ft: 1.1 } } };
  const AGE = { dry: "Хуурай (28 хоног, 23 °C / 50 %)", water: "Усанд (7 хон + 20 хон усанд)", heat: "Дулаан (14 хон + 14 хон 70 °C)", ft: "Хөлдөлт-гэсэлт (25 мөчлөг)" };
  const GR = [[2, 1.2], [3, 1.8], [4, 2.0], [5, 2.5], [6, 3.0], [7, 3.5], [10, 4.5], [13, 5.5], [16, 6.0], [19, 6.5], [22, 7.0], [25, 8.0]];
  const typ = () => TYP[X.p.typ] || TYP.b, adm = () => ADM[X.p.adm] || ADM.none;
  function model() {
    const t = typ(), a = adm(), wp = clamp(+X.p.wp || 0.6, 0.3, 1), fw = (wp / t.wnc) ** 1.5;
    const ti = t.ti * fw * a.fi, tf = Math.max(ti + 2, t.tf * fw * a.ff), tau = (tf - ti) / (Math.log(79) + Math.log(39)), tm = ti + tau * Math.log(79);
    const fc = t.A * Math.exp(-t.B * wp) * a.fs * (wp < 0.85 * t.wnc ? 0.8 : 1), ff = 0.62 * fc ** 0.88, eps = t.eps * (1 - 0.6 * (wp - t.wnc)) * a.fe;
    // хагас адиабат температур: dT/dt = ΔT_ad·dα/dt − (T − 20)/τc, α = 1 − exp(−((t − t0)/τh)^n)
    const dTad = t.Q / (1.05 + wp * 4.18), t0 = 0.45 * ti, th = Math.max(1.5, (tf - t0) * 0.95), Tc = [];
    const WN = clamp(Math.ceil((tf + 12) / 10) * 10, 60, 150), NT = WN * 10;
    let T0 = 20, aPrev = 0; for (let i = 0; i <= NT; i++) { const tt = i * 0.1, al = tt > t0 ? 1 - Math.exp(-(((tt - t0) / th) ** 2.2)) : 0; T0 += dTad * (al - aPrev) - (T0 - 20) / 28 * 0.1; aPrev = al; Tc.push(T0); }
    const al = (tt) => tt > t0 ? 1 - Math.exp(-(((tt - t0) / th) ** 2.2)) : 0;
    let Tmax = 0, tmx = 0; Tc.forEach((v, i) => { if (v > Tmax) { Tmax = v; tmx = i * 0.1; } });
    return { t, a, wp, ti, tf, tau, tm, fc, ff, eps, Tc, Tmax, tmx, al, WN, NT, d: (tt) => 40 / (1 + Math.exp(-(tt - tm) / tau)) };
  }
  const grade = (fc, ff) => { let g = null; for (const [n, f] of GR) if (fc >= n && ff >= f) g = n; return g ? "Г-" + g : "< Г-2"; };
  const setCls = (ti, tf) => ti >= 2 && tf <= 15 ? "А (хурдан)" : ti >= 6 && tf <= 30 ? "Б (хэвийн)" : ti >= 20 ? "В (удаан)" : "ангилалд ороогүй";
  /* ---- материал ---- */
  const gypM = own(X, "#f3f1ea", { r: 0.85 }), wetM = own(X, "#e7e3d8", { r: 0.6 }), steel = "#c3c9d1";
  /* ---- 3D: холих аяга, температурын аяга, хутга ---- */
  const bowl = X.lathe([[0.001, 0], [0.35, 0], [0.55, 0.12], [0.65, 0.55], [0.68, 0.58], [0.63, 0.58], [0.6, 0.55], [0.5, 0.15], [0.32, 0.04], [0.001, 0.04]], X.mat("#d97706", { r: 0.7, side: 2 }), { seg: 32 }); X.add(bowl, -6.6, 0, 1.5);
  const bpaste = X.lathe([[0.001, 0], [0.5, 0], [0.58, 0.3], [0.001, 0.3]], wetM, { seg: 28 }); X.add(bpaste, -6.6, 0.05, 1.5);
  const spat = new T.Group(); X.add(spat, -6.6, 0.75, 1.5); const sb = X.box(0.12, 0.02, 0.5, "#cbd2d9", { m: 0.8 }); sb.position.z = 0.1; spat.add(sb); const sh2 = ccyl(X, 0.04, 0.6, "#78350f"); sh2.rotation.x = Math.PI / 2; sh2.position.z = -0.4; spat.add(sh2); spat.rotation.x = -0.9;
  X.tag(bowl, "Резинэн аяга — гипсийг усанд 30 с цацаж, 60 с холино");
  const cup = X.lathe([[0.001, 0], [0.42, 0], [0.5, 0.9], [0.46, 0.9], [0.38, 0.05], [0.001, 0.05]], own(X, "#fafafa", { r: 0.9, side: true }), { seg: 28 }); X.add(cup, -5.2, 0, 1.3);
  const cpaste = X.lathe([[0.001, 0.05], [0.38, 0.05], [0.45, 0.75], [0.001, 0.75]], wetM, { seg: 28 }); X.add(cpaste, -5.2, 0, 1.3);
  X.tag(cup, "Дулаан тусгаарласан (пенопласт) аяга — термопартай: хагас адиабат температур");
  const tc = X.cyl(0.012, 0.012, 0.9, "#b45309"); X.add(tc, -5.2, 0.35, 1.3);
  X.add(X.tube([[-5.2, 1.25, 1.3], [-5.3, 1.5, 0.9], [-5.8, 0.9, 0.25], [-6.05, 0.35, -0.03]], 0.018, "#b45309", { seg: 16 }), 0, 0, 0);
  const lg = X.device({ w: 1.3, h: 0.8, d: 0.6, color: "#334155", screen: { w: 1.0, h: 0.4, y: 0.5, bg: "#06120c", px: 260 }, label: "LOGGER", labelColor: "#cbd5e1", labelY: 0.12 }); X.add(lg.g, -6.55, 0, -0.35);   // аяганы ард биш — дэлгэц нь харагдана
  const glassP = X.box(1.2, 0.03, 1.0, own(X, "#d7e7ef", { op: 0.6, r: 0.1 })); X.add(glassP, -3.7, 0, 1.6); glassP.renderOrder = 2;
  const [kcv, kc] = canvas(256, 256), ktex = ctex(kcv); const patty = new T.Mesh(new T.CylinderGeometry(0.42, 0.45, 0.06, 32), [own(X, "#ece8de", { r: 0.7 }), new T.MeshStandardMaterial({ map: ktex, roughness: 0.75 }), own(X, "#ece8de")]); X.add(patty, -3.7, 0.06, 1.6);
  const knife = new T.Group(); X.add(knife, -3.7, 0.3, 1.6); const kb = X.box(0.04, 0.12, 0.7, "#e5e7eb", { m: 0.9, r: 0.2 }); kb.position.y = -0.06; knife.add(kb); const kh = X.box(0.08, 0.12, 0.45, "#1f2937"); kh.position.set(0, -0.06, -0.55); knife.add(kh); knife.rotation.x = 0.35;
  X.tag(patty, "Хутганы арга (EN 13279-2): зүсэлтийн ирмэг дахин нийлэхээ больсон мөч — барьцалдалтын эхлэл");
  /* ---- Вика, тэлэлтийн хэв ---- */
  const V = vicatApp(X, gypM, { tool: "needle", color: "#475569" }); X.add(V.g, -0.6, 0, 0.4);
  X.tag(V.g, "Викагийн багаж (ГОСТ 23789): эхлэл — зүү хавтанд хүрэхгүй, төгсгөл — ≤ 1 мм нэвтрэлт");
  const mould = new T.Group(); X.add(mould, -3.6, 0, -0.6);
  mould.add(X.box(1.9, 0.06, 0.62, "#64748b", { m: 0.6 }));
  for (let i = 0; i < 4; i++) { const w = X.box(1.9, 0.45, 0.04, "#64748b", { m: 0.6 }); w.position.set(0, 0.06, -0.29 + i * 0.193); mould.add(w); }
  [-0.95, 0.95].forEach((x) => { const e = X.box(0.04, 0.45, 0.62, "#64748b", { m: 0.6 }); e.position.set(x, 0.06, 0); mould.add(e); });
  const mf = X.box(1.86, 0.42, 0.55, wetM); mf.position.y = 0.06; mould.add(mf);
  const di = dialInd(X, 0.24); di.g.position.set(1.5, 0.35, 0); mould.add(di.g); const dpost = X.box(0.1, 0.32, 0.1, "#475569"); dpost.position.set(1.5, 0, 0); mould.add(dpost);
  X.tag(mould, "Хэв 40×40×160 мм — нэг үүрэнд чөлөөт үзүүр, индикатороор шугаман тэлэлтийг хэмжинэ");
  /* ---- 3D: нугалах / шахах машин ---- */
  const MCX = 2.0, MCZ = -0.9, mach = new T.Group(); X.add(mach, MCX, 0, MCZ);
  mach.add(X.rbox(2.2, 1.2, 1.6, 0.08, "#0f766e", { r: 0.5 }));
  const mscr = X.screen(1.2, 0.5, { px: 300, bg: "#06120c", fg: "#7dffb2" }); mscr.mesh.position.set(0, 0.68, 0.81); mach.add(mscr.mesh);
  [-0.85, 0.85].forEach((x) => { const c = X.cyl(0.09, 0.09, 3.3, steel, { m: 0.9, r: 0.2 }); c.position.set(x, 1.2, 0); mach.add(c); });
  const ch = X.rbox(2.2, 0.5, 0.9, 0.06, "#0f766e", { r: 0.5 }); ch.position.y = 4.5; mach.add(ch);
  const lcell = X.cyl(0.18, 0.18, 0.35, "#9ca3af", { m: 0.8 }); lcell.position.y = 4.15; mach.add(lcell);
  const upl = X.box(0.6, 0.15, 0.6, "#d1d5db", { m: 0.85, r: 0.25 }); upl.position.y = 2.2; mach.add(upl); const ust = X.cyl(0.08, 0.08, 1.8, steel, { m: 0.9 }); ust.position.y = 2.35; mach.add(ust);
  const lroll = ccyl(X, 0.05, 0.5, "#e5e7eb", { m: 0.9 }); lroll.rotation.z = Math.PI / 2; lroll.position.y = 2.15; mach.add(lroll);
  const ram = new T.Group(); mach.add(ram);
  const pis = X.cyl(0.25, 0.25, 0.2, "#9ca3af", { m: 0.9 }); pis.position.y = 1.2; ram.add(pis); const lpl = X.box(0.9, 0.12, 0.6, "#d1d5db", { m: 0.85 }); lpl.position.y = 1.38; ram.add(lpl);
  const fj = new T.Group(); ram.add(fj); const fjb = X.box(0.5, 0.1, 1.4, "#94a3b8", { m: 0.7 }); fjb.position.y = 1.5; fj.add(fjb);
  [-0.5, 0.5].forEach((z) => { const r0 = ccyl(X, 0.05, 0.5, "#e5e7eb", { m: 0.9 }); r0.rotation.z = Math.PI / 2; r0.position.set(0, 1.65, z); fj.add(r0); });
  const cj = new T.Group(); ram.add(cj); const cjb = X.box(0.5, 0.3, 0.5, "#94a3b8", { m: 0.7 }); cjb.position.y = 1.5; cj.add(cjb); cj.visible = false;
  X.tag(mach, "Нугалах ба шахах машин: тулгуурын зай 100 мм (R_f = 1.5Fl/b³), шахалт 40×40 мм хавтгай (R_c = F/1600)");
  // призмүүд: тус бүр 2 хагас
  const PT = [[MCX - 0.6, 2.05], [MCX, 2.05], [MCX + 0.6, 2.05]].map(([x, z]) => [x, 0.06, z]);
  X.add(X.box(2.0, 0.06, 1.9, "#64748b", { m: 0.4 }), MCX, 0, 2.05);
  const prisms = PT.map((p, i) => { const L1 = X.box(0.4, 0.4, 0.8, gypM), L2 = X.box(0.4, 0.4, 0.8, gypM); X.add(L1); X.add(L2); X.tag(L1, `Призм ${i + 1}: 40×40×160 мм, 2 цагийн настай`); return { L1, L2, p }; });
  const setPrism = (pr, x, y, z, gap, rot) => { pr.L1.position.set(x, y, z - 0.4 - gap); pr.L2.position.set(x, y, z + 0.4 + gap); pr.L1.rotation.set(0, 0, 0); pr.L2.rotation.set(0, 0, 0); if (rot) { pr.L1.rotation.x = rot; pr.L2.rotation.x = -rot; } };
  /* ---- 3D: хавтангийн цавууны татах сорил ---- */
  const SLX = 5.6, SLZ = 0.9; const slab = X.box(4.2, 0.4, 2.0, own(X, "#ffffff", { r: 0.9, map: ctex(concTex({ base: "#a3a7ab", seed: 41, n: 700 })[0]) })); X.add(slab, SLX, 0, SLZ);
  X.tag(slab, "Бетон суурь хавтан (EN 1323): 50×50 мм хавтанг 10 ш наасан, ган татах толгойтой");
  const TP = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) TP.push([SLX - 1.6 + c * 0.8, SLZ - 0.45 + r * 0.9]);
  const adhM = X.mat("#cbd5e1", { r: 0.9 });
  const tiles = TP.map(([x, z]) => { const g = new T.Group(); X.add(g, x, 0.4, z); const a = X.box(0.52, 0.03, 0.52, adhM); g.add(a); const tl = new T.Group(); g.add(tl); const t = X.box(0.5, 0.08, 0.5, "#e0f2fe", { r: 0.3 }); t.position.y = 0.03; tl.add(t); const hd = X.box(0.5, 0.06, 0.5, "#9ca3af", { m: 0.85 }); hd.position.y = 0.11; tl.add(hd); const bo = ccyl(X, 0.05, 0.14, "#4b5563", { m: 0.8 }); bo.position.y = 0.24; tl.add(bo);
    const scar = X.box(0.5, 0.012, 0.5, "#94a3b8"); scar.position.y = 0.03; scar.visible = false; g.add(scar); return { g, tl, scar }; });
  const tester = new T.Group(); X.add(tester, SLX, 0.4, SLZ - 0.45);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, lgm = rod(X, 0.03, X.mat("#374151", { m: 0.6 })); seg(lgm, Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55, Math.cos(a) * 0.2, 0.85, Math.sin(a) * 0.2); tester.add(lgm); }
  const tcyl = X.cyl(0.2, 0.2, 0.55, "#b91c1c", { m: 0.3, r: 0.5 }); tcyl.position.y = 0.85; tester.add(tcyl); const trod = X.cyl(0.03, 0.03, 0.55, steel, { m: 0.9 }); trod.position.y = 0.3; tester.add(trod);
  const pgg = gauge(X, { max: 2.5, unit: "Н/мм²", r: 0.2 }); pgg.g.position.set(0, 1.62, 0.05); tester.add(pgg.g);
  X.tag(tester, "Гидравлик татах сорилын төхөөрөмж: 250 ± 50 Н/с хурдаар ачаална (EN 1348)");
  /* ---- самбар, шошго ---- */
  const bd = board(X, 5.0, 2.8, { px: 1100, y: 1.6 }); X.add(bd.g, -4.3, 0, -2.75); X.tag(bd.g, "Самбар: Вика ба тэлэлт, бат бэх – У/Г, татах бат бэх");
  const lblT = X.label("", [-5.2, 2.0, 1.3], { cls: "big" }), lblV = X.label("", [-0.6, 3.75, 0.4], { cls: "big" }), lblM = X.label("", [MCX, 5.4, MCZ], { cls: "big" }), lblP = X.label("", [SLX, 2.6, SLZ], { cls: "big" });
  X.label("Тэлэлт", [-2.1, 0.95, -0.6]);
  /* ---- төлөв ---- */
  let M = model(), Q = [], job = null, cast = null, prs = [], pulls = {}, tmin = 0, tipV = 1.05;
  function drawKnife(tt) {
    kc.fillStyle = "#ece8de"; kc.fillRect(0, 0, 256, 256); const rnd = srand(9); for (let i = 0; i < 200; i++) { kc.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.12)"; kc.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
    if (!cast) { ktex.needsUpdate = true; return; }
    const m = cast.m; for (let k = 0; k < 8; k++) { const tk = 2 + k * Math.max(1, m.tf / 8); if (tk > tt) break; const x = 40 + k * 25, open = clamp((tk - m.ti * 0.85) / (m.ti * 0.3), 0, 1);
      kc.strokeStyle = `rgba(60,55,45,${0.15 + 0.6 * open})`; kc.lineWidth = 1 + 3 * open; kc.beginPath(); kc.moveTo(x, 30); kc.lineTo(x, 226); kc.stroke(); }
    ktex.needsUpdate = true;
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
      txt(c, "Вика d(t), тэлэлт ε(t)", 12, 22, { f: F(24, 800) }); txt(c, "Бат бэх – У/Г (2 ц)", 382, 22, { f: F(24, 800) }); txt(c, "Татах бат бэх, Н/мм²", 752, 22, { f: F(24, 800) });
      const S1 = []; if (cast) { const m = cast.m, d = [], e = []; for (let t = 0; t <= Math.min(cast.m.WN, tmin); t += cast.m.WN / 120) { d.push([t, m.d(t)]); e.push([t, m.eps * 100 * m.al(t) ** 1.5]); } S1.push({ pts: d, c: "#e11d48", w: 3 }, { pts: e, c: "#7c3aed", w: 3, dash: [8, 5] }); }
      const WN = cast ? cast.m.WN : 60; gplot(c, 0, 36, 370, H - 40, S1, { xr: [0, WN], yr: [0, 40], xt: ticks(0, WN, 3), yt: [0, 10, 20, 30, 40], xl: "t, мин", fs: 18, lines: cast ? [{ x: cast.m.ti, n: "эх", c: "#f59e0b" }, { x: cast.m.tf, n: "тө", c: "#16a34a" }] : [] });
      txt(c, "d, мм", 60, 58, { f: F(16, 800), c: "#e11d48" }); txt(c, "ε, 0.01 %", 60, 78, { f: F(16, 800), c: "#7c3aed" });
      const t = typ(), cc = [], cf = []; for (let w = 0.3; w <= 1.0001; w += 0.02) { const f = t.A * Math.exp(-t.B * w); cc.push([w, f]); cf.push([w, 0.62 * f ** 0.88]); }
      const ymax = t.A * Math.exp(-t.B * 0.35) > 30 ? 40 : 20;
      gplot(c, 370, 36, 375, H - 40, [{ pts: cc, c: "#94a3b8", w: 2 }, { pts: cf, c: "#cbd5e1", w: 2 }, { pts: prs.map((p) => [p.wp, p.fc]), c: "#1d4ed8", dots: 7, line: false }, { pts: prs.map((p) => [p.wp, p.ff]), c: "#e11d48", dots: 7, line: false }],
        { xr: [0.3, 1.0], yr: [0, ymax], xt: [0.3, 0.5, 0.7, 0.9], xl: "У/Г", fs: 18, lines: [{ y: 5, n: "Г-5", c: "#16a34a" }, { y: 16, n: "Г-16", c: "#0891b2" }] });
      const keys = ["dry", "water", "heat", "ft"], ab = ["хуурай", "ус", "70°C", "F-T"], cols2 = { g: "#d97706", c1: "#64748b", c2: "#2563eb" };
      gplot(c, 745, 36, 355, H - 40, [], { xr: [0, 4], yr: [0, 2], xt: [], yt: [0, 0.5, 1, 1.5, 2], fs: 18, lines: [{ y: 0.5, n: "C1 ≥ 0.5", c: "#f59e0b" }, { y: 1.0, n: "C2 ≥ 1.0", c: "#16a34a" }],
        under: (sx, sy) => { const types = Object.keys(pulls); keys.forEach((k, i) => { txt(c, ab[i], sx(i + 0.5), sy(0) + 14, { f: F(16, 700), c: "#475569", a: "center" });
          types.forEach((ty, j) => { const v = pulls[ty]?.[k]; if (v == null) return; const bw = 0.8 / Math.max(1, types.length), x0 = i + 0.1 + j * bw; c.fillStyle = cols2[ty]; c.fillRect(sx(x0), sy(v.m), sx(x0 + bw * 0.9) - sx(x0), sy(0) - sy(v.m)); }); }); } });
      let lx = 760; Object.keys(pulls).forEach((ty) => { c.fillStyle = cols2[ty]; c.fillRect(lx, 48, 14, 14); txt(c, ty === "g" ? "гипс" : ty.toUpperCase(), lx + 18, 55, { f: F(16, 800) }); lx += 80; });
    });
  }
  /* ---- ажлууд ---- */
  function enqueue(k) { if (k === "prism" && !cast && !Q.includes("cast") && job?.k !== "cast") Q.push("cast"); if (Q.includes(k) || job?.k === k) return; Q.push(k); }
  function startJob() {
    if (job || !Q.length) return; const k = Q.shift(); job = { k, t: 0 };
    if (k === "cast") { M = model(); cast = { m: M, wp: M.wp }; job.dur = 9.0; X.chartCfg({ xr: [0, M.WN] }); tmin = 0; V.holes.length = 0; V.setFill(0); V.invert(false); V.setTool("needle"); X.plotClear(); X.step(1); job.recI = -1; }
    else if (k === "prism") { const m = cast.m; job.vals = [0, 1, 2].map(() => ({ ff: m.ff * (1 + X.noise(0.06)), fc: [m.fc * (1 + X.noise(0.05)), m.fc * (1 + X.noise(0.05))] })); job.dur = 3 * 3.0; job.rec = []; X.step(4); }
    else { const ad = ADH[X.p.adh] || ADH.c1, ag = X.p.age in AGE ? X.p.age : "dry", mu = ad.v[ag]; job.vals = TP.map(() => Math.max(0.03, mu * (1 + X.noise(0.11)))); job.modes = job.vals.map(() => fmode(X.p.adh, ag)); job.dur = TP.length * 0.62 + 0.3; job.ad = X.p.adh; job.ag = ag; job.rec = [];
      tiles.forEach((t) => { t.tl.visible = true; t.tl.position.set(0, 0, 0); t.tl.rotation.set(0, 0, 0); t.scar.visible = false; }); X.step(5); }
  }
  function fmode(ad, ag) { const r = Math.random(); if (ad === "g" && (ag === "water" || ag === "ft")) return "CF-A"; if (ad === "c1" && ag === "heat") return r < 0.7 ? "AF-T" : "CF-A"; if (ad === "c1" && ag === "ft") return r < 0.6 ? "AF-S" : "CF-A"; if (ad === "c2" && ag === "dry") return r < 0.5 ? "CF-S" : r < 0.8 ? "CF-A" : "BT"; return r < 0.6 ? "CF-A" : "AF-T"; }
  function animCast(t, j) {
    const m = cast.m;
    if (t < 1.0) { spat.rotation.y = Math.sin(t * 18) * 0.6; spat.position.set(-6.6 + Math.sin(t * 9) * 0.15, 0.75, 1.5 + Math.cos(t * 9) * 0.15); bpaste.visible = true; bpaste.scale.y = 1; cpaste.scale.y = 0.01; mf.scale.y = 0.01; patty.scale.y = 0.01; setL(lblT, "Холих 30 + 60 с"); tmin = t * 1.5; return; }
    if (t < 1.8) { const u = ease((t - 1.0) / 0.8); bpaste.scale.y = Math.max(0.02, 1 - u); cpaste.scale.y = Math.max(0.01, u); mf.scale.y = Math.max(0.01, u); patty.scale.y = Math.max(0.01, u); V.setFill(u); tmin = 1.5 + u * 0.5; return; }
    tmin = 2 + (t - 1.8) / 7.2 * (m.WN - 2); const Tn = m.Tc[Math.min(m.NT, Math.round(tmin * 10))];
    if (Math.floor(t * 8) !== Math.floor((t - 1 / 30) * 8)) X.plot(0, +tmin.toFixed(1), +Tn.toFixed(2));
    // Вика: 0.25 с тутам зүү унагаана
    const ph = ((t - 1.8) % 0.3) / 0.3, dd = m.d(tmin), yT = VGL + clamp(dd, 0, 40) / 100;
    tipV = ph < 0.4 ? lerp(tipV, VGL + 0.55, 0.35) : ph < 0.6 ? lerp(VGL + 0.4, yT, ease((ph - 0.4) / 0.2)) : yT;
    const k = Math.floor((t - 1.8) / 0.3); if (k > j.recI && ph >= 0.6) { j.recI = k; if (V.holes.length < 26) V.holes.push({ x: Math.cos(k * 2.4) * (0.2 + 0.45 * ((k * 0.37) % 1)), y: Math.sin(k * 2.4) * (0.2 + 0.45 * ((k * 0.37) % 1)), p: 40 - dd, ring: false }); V.drawTop("#f1eee6", clamp(tmin / m.tf, 0, 1) * 0.5); }
    di.set(m.eps / 100 * 160 * m.al(tmin) ** 1.5); knife.position.x = -3.7 - 0.45 + ((tmin * 0.35) % 1) * 0.9; knife.position.y = 0.16 + 0.1 * Math.abs(Math.sin(t * 6));
    if (Math.floor(t * 4) !== Math.floor((t - 1 / 30) * 4)) drawKnife(tmin); if (Math.floor(t * 2) !== Math.floor((t - 1 / 30) * 2)) drawBoard();
    setS(lg.scr, [`T = ${Tn.toFixed(1)} °C`, `t = ${tmin.toFixed(1)} мин`]); setL(lblT, `T = ${Tn.toFixed(1)} °C`); setL(lblV, `t = ${tmin.toFixed(0)} мин · d = ${clamp(dd, 0, 40).toFixed(1)} мм`);
  }
  function finCast() {
    const m = cast.m; tmin = m.WN; bpaste.visible = false; cpaste.scale.y = 1; mf.scale.y = 1; patty.scale.y = 1; V.setFill(1); tipV = VGL + 40 / 100 - 0.002;
    const pts = []; for (let i = 0; i <= m.NT; i += 8) pts.push([+(i * 0.1).toFixed(1), +m.Tc[i].toFixed(2)]); X.plotSet(0, pts);
    const dL = m.eps / 100 * 160; di.set(dL); drawKnife(m.WN); V.drawTop("#f1eee6", 0.5);
    cast.done = true;
    X.row(["Барьцалдалт", m.wp.toFixed(2), `эхлэл ${m.ti.toFixed(1)} мин`, `төгсгөл ${m.tf.toFixed(1)} мин`, `ГОСТ 125: ${setCls(m.ti, m.tf)}`]);
    X.row(["Температур", m.wp.toFixed(2), `T_max = ${m.Tmax.toFixed(1)} °C`, `${m.tmx.toFixed(0)} мин-д`, `ΔT = ${(m.Tmax - 20).toFixed(1)} K`]);
    X.row(["Тэлэлт", m.wp.toFixed(2), `Δl = ${dL.toFixed(3)} мм / 160`, `ε = ${m.eps.toFixed(3)} %`, "индикатор 0.01 мм"]);
    X.step(2); X.step(3); setL(lblT, `T_max ${m.Tmax.toFixed(1)} °C`); setL(lblV, `эхлэл ${m.ti.toFixed(1)} · төгсгөл ${m.tf.toFixed(1)} мин`); setS(lg.scr, [`T = ${m.Tc[m.NT].toFixed(1)} °C`, `t = ${m.WN} мин`]);
  }
  function animPrism(t, j) {
    const k = Math.min(2, Math.floor(t / 3.0)), u = t - k * 3.0, pr = prisms[k], v = j.vals[k], cx = MCX, cz = MCZ;
    prisms.forEach((p, i) => { if (i > k) { p.L1.visible = p.L2.visible = true; setPrism(p, ...PT[i], 0, 0); } else if (i < k) p.L1.visible = p.L2.visible = false; });
    let F = 0, R = 0, lab = "", kn = false;
    const flex = u < 1.3; fj.visible = flex; lroll.visible = flex; cj.visible = !flex;
    if (u < 0.5) { ram.position.y = -0.15; const a = u / 0.5, p0 = PT[k];
      if (a < 0.3) setPrism(pr, p0[0], lerp(p0[1], 1.62, ease(a / 0.3)), p0[2], 0, 0);
      else if (a < 0.85) { const b = ease((a - 0.3) / 0.55); setPrism(pr, lerp(p0[0], cx, b), 1.62, lerp(p0[2], cz, b), 0, 0); }
      else setPrism(pr, cx, lerp(1.62, 1.55, (a - 0.85) / 0.15), cz, 0, 0); }
    else if (u < 1.0) { ram.position.y = lerp(-0.15, 0, clamp((u - 0.5) / 0.12, 0, 1)); const a = clamp((u - 0.62) / 0.38, 0, 1); F = v.ff * 426.7 * a; R = v.ff * a; setPrism(pr, cx, 1.7 + ram.position.y, cz, 0, 0); lab = `Нугалалт: ${F.toFixed(0)} Н`; }
    else if (u < 1.3) { const a = (u - 1.0) / 0.3; ram.position.y = -0.04 * a; setPrism(pr, cx, 1.7 + ram.position.y - 0.03 * a, cz, 0.02 * a, 0.12 * a); recP(j, k, 0); R = v.ff; lab = `R_f = ${v.ff.toFixed(2)} МПа`; }
    else { kn = true; const h = u < 2.15 ? 0 : 1, uu = (u - 1.3 - h * 0.85) / 0.85, piece = h ? pr.L2 : pr.L1, other = h ? pr.L1 : pr.L2, park = [cx + 1.6, 0.06, cz];
      if (h) pr.L1.visible = false; else { other.visible = true; other.rotation.set(0, 0, 0); other.position.set(...park); }
      piece.visible = true; piece.rotation.set(0, 0, 0); const st = h ? park : [cx, 1.66, cz - 0.42];
      if (uu < 0.35) { ram.position.y = -0.15; const a = ease(uu / 0.35); piece.scale.set(1, 1, 1); piece.position.set(lerp(st[0], cx, a), lerp(st[1], 1.65, a) + Math.sin(a * Math.PI) * 0.25, lerp(st[2], cz, a)); }
      else if (uu < 0.8) { ram.position.y = lerp(-0.15, 0, clamp((uu - 0.35) / 0.1, 0, 1)); piece.position.set(cx, 1.8 + ram.position.y, cz); const a = clamp((uu - 0.45) / 0.35, 0, 1); F = v.fc[h] * 1.6 * a; R = v.fc[h] * a; lab = `Шахалт: ${F.toFixed(1)} кН`; }
      else { recP(j, k, 1 + h); ram.position.y = 0; piece.position.set(cx, 1.8, cz); piece.scale.set(1.06, 0.92, 1); R = v.fc[h]; lab = `R_c = ${v.fc[h].toFixed(2)} МПа`; } }
    setS(mscr, [kn ? `F = ${F.toFixed(2)} кН` : `F = ${F.toFixed(0)} Н`, `R = ${R.toFixed(2)} МПа`]); setL(lblM, lab || `Призм ${k + 1}/3`);
  }
  function recP(j, k, q) { const key = k * 3 + q; if (j.rec[key]) return; j.rec[key] = true; const v = j.vals[k];
    if (q === 0) X.row([`Призм ${k + 1}`, cast.m.wp.toFixed(2), `F_f = ${(v.ff * 426.7).toFixed(0)} Н`, `R_f = ${v.ff.toFixed(2)} МПа`, "3 цэгийн нугалалт, l = 100 мм"]);
    else X.row([`Призм ${k + 1}/${q}`, cast.m.wp.toFixed(2), `F_c = ${(v.fc[q - 1] * 1.6).toFixed(2)} кН`, `R_c = ${v.fc[q - 1].toFixed(2)} МПа`, "40×40 мм"]); }
  function finPrism(j) {
    for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) recP(j, k, q);
    const ffm = mean(j.vals.map((v) => v.ff)), fcm = mean(j.vals.flatMap((v) => v.fc)), gr = grade(fcm, ffm);
    prs.push({ wp: cast.m.wp, ff: ffm, fc: fcm, typ: X.p.typ }); if (prs.length > 30) prs.shift();
    X.row(["Дундаж", cast.m.wp.toFixed(2), `R_f ${ffm.toFixed(2)} МПа`, `R_c ${fcm.toFixed(2)} МПа`, `марк ${gr} (ГОСТ 125)`]);
    prisms.forEach((p, i) => { p.L1.visible = p.L2.visible = true; p.L1.scale.set(1, 1, 1); p.L2.scale.set(1, 1, 1); setPrism(p, ...PT[i], 0.03, 0); p.L1.position.x += 0.0; }); ram.position.y = 0; fj.visible = true; cj.visible = false; lroll.visible = true;
    cast.res = { ffm, fcm, gr }; setL(lblM, `${gr}: R_c ${fcm.toFixed(1)} / R_f ${ffm.toFixed(1)} МПа`);
  }
  function animPull(t, j) {
    const k = Math.min(TP.length - 1, Math.floor(t / 0.62)), u = (t - k * 0.62) / 0.62, [x, z] = TP[k], v = j.vals[k];
    tester.position.set(x, 0.4, z); let p = 0;
    if (u < 0.25) p = 0; else if (u < 0.75) p = v * (u - 0.25) / 0.5; else { recPull(j, k); p = 0; const tl = tiles[k]; tl.tl.position.y = 0.25; tl.tl.rotation.z = 0.15; tl.scar.visible = true; }
    for (let i = 0; i < k; i++) { tiles[i].tl.visible = false; tiles[i].scar.visible = true; }
    pgg.set(p); setL(lblP, `Хавтан ${k + 1}/10: ${p > 0 ? p.toFixed(2) : v.toFixed(2)} Н/мм²`);
  }
  function recPull(j, k) { if (j.rec[k]) return; j.rec[k] = true; const v = j.vals[k], col = { "CF-A": "#cbd5e1", "AF-T": "#94a3b8", "AF-S": "#a3a7ab", "CF-S": "#8b8f94", BT: "#e0f2fe" }[j.modes[k]] || "#cbd5e1"; tiles[k].scar.material = X.mat(col, { r: 0.9 });
    X.row([`Хавтан ${k + 1}`, ADH[j.ad].n.split(" (")[0], `F = ${(v * 2500).toFixed(0)} Н`, `${v.toFixed(2)} Н/мм²`, j.modes[k]]); }
  function finPull(j) {
    for (let k = 0; k < TP.length; k++) recPull(j, k);
    tiles.forEach((t) => { t.tl.visible = false; t.scar.visible = true; }); tester.position.set(SLX, 0.4, SLZ - 0.45); pgg.set(0);
    const m0 = mean(j.vals), keep = j.vals.filter((v) => Math.abs(v - m0) <= 0.2 * m0), mu = keep.length >= 5 ? mean(keep) : m0;
    (pulls[j.ad] ||= {})[j.ag] = { m: mu, n: keep.length };
    const req = mu >= 1.0 ? "C2 (≥ 1.0)" : mu >= 0.5 ? "C1 (≥ 0.5)" : "< 0.5 — EN 12004 шаардлага хангахгүй";
    X.row(["Дундаж (±20 %)", ADH[j.ad].n.split(" (")[0], AGE[j.ag].split(" (")[0], `${mu.toFixed(2)} Н/мм²`, `${keep.length}/10 утга · ${req}`]); setL(lblP, `${AGE[j.ag].split(" (")[0]}: ${mu.toFixed(2)} Н/мм²`); X.step(6);
  }
  function endJob() { const j = job; if (!j) return; job = null; if (j.k === "cast") finCast(); else if (j.k === "prism") finPrism(j); else finPull(j); resultText(); drawBoard(); X.sync(); }
  function resultText() {
    const p = [];
    if (cast && cast.done) { const m = cast.m; p.push(`${m.t.n}, У/Г = ${m.wp.toFixed(2)} (хэвийн өтгөрөл ≈ ${m.t.wnc}), ${m.a.n.toLowerCase()}: барьцалдалтын эхлэл <b>${m.ti.toFixed(1)} мин</b>, төгсгөл <b>${m.tf.toFixed(1)} мин</b> → ГОСТ 125-ийн индекс <b>${setCls(m.ti, m.tf)}</b>; хамгийн их температур ${m.Tmax.toFixed(1)} °C (${m.tmx.toFixed(0)} мин, CaSO₄·½H₂O + 1½H₂O → CaSO₄·2H₂O + Q), шугаман тэлэлт ${m.eps.toFixed(3)} %.`); }
    if (cast && cast.res) p.push(`2 цагийн бат бэх: R<sub>c</sub> = <b>${cast.res.fcm.toFixed(2)} МПа</b>, R<sub>f</sub> = <b>${cast.res.ffm.toFixed(2)} МПа</b> → марк <b>${cast.res.gr}</b>. У/Г ихсэхэд илүүдэл ус ууршиж сүв үлдээх тул бат бэх экспоненциалаар буурна (хуурай гипсийн бат бэх 2–2.5 дахин их).`);
    const tys = Object.keys(pulls); if (tys.length) p.push("Татах бат бэх (EN 1348): " + tys.map((ty) => `${ADH[ty].n.split(" (")[0]} — ` + Object.entries(pulls[ty]).map(([k, v]) => `${AGE[k].split(" (")[0].toLowerCase()} ${v.m.toFixed(2)}`).join(", ")).join("; ") + " Н/мм². Гипсэн цавуу усанд зөөлөрч (зөөлрөлтийн коэфф. ~0.3–0.45) хүчгүй болох тул зөвхөн хуурай дотор орчинд; ус, хөлдөлттэй орчинд C2 ангийн цементэн цавуу.");
    X.result(p.length ? p.join("<br>") : null); if (p.length >= 3) X.step(6);
  }
  function fastAll() { if (!cast || !cast.done) { if (!Q.includes("cast") && job?.k !== "cast") Q.unshift("cast"); } if (!(cast && cast.res) && !Q.includes("prism") && job?.k !== "prism") Q.push("prism"); if (!Object.keys(pulls).length && !Q.includes("pull") && job?.k !== "pull") Q.push("pull"); for (let g = 0; g < 8 && (job || Q.length); g++) { if (!job) startJob(); endJob(); } }

  const I = {
    title: "Гипс: У/Г харьцаа, дулаан ялгаралт, барьцалдалт, тэлэлт, призмийн бат бэх; хавтангийн цавууны татах сорил (EN 1348)",
    goal: "Барилгын гипсийн <b>ус/гипсийн харьцаа</b> (У/Г)-ны нөлөөг судлах: Викагийн багаж ба хутганы аргаар <b>барьцалдалтын хугацаа</b>, термопараар <b>экзотерм температурын муруй</b>, индикатороор <b>шугаман тэлэлт</b>, 40×40×160 мм призмийн <b>нугалах, шахах бат бэх</b>ийг (ГОСТ 125, ГОСТ 23789, EN 13279-2) тодорхойлж марк, индексийг олох; хуурай хольц — хавтангийн цавууны <b>татах бат бэх</b>ийг хуучруулалтын дараа (EN 1348) үнэлэх.",
    kit: ["Резинэн аяга, хусуур, жин 0.1 г", "Пенопласт аяга + термопар, өгөгдөл бүртгэгч", "Викагийн багаж (ГОСТ 23789), хутга, шилэн хавтан", "40×40×160 мм гурван үүртэй хэв, индикатор 0.01 мм", "Нугалах (l = 100 мм) ба шахах (40×40 мм) машин", "Бетон хавтан, 50×50 мм хавтан, ган толгой, гидравлик татах төхөөрөмж"],
    theory: "<p><b>Усжилт:</b> CaSO₄·½H₂O + 1½H₂O → CaSO₄·2H₂O + ~110 Ж/г. Онолын ус ≈ 18.6 %, харин ажиллахад β-гипсэд У/Г ≈ 0.55–0.70 (α-гипсэд 0.35–0.45) — илүүдэл ус ууршиж сүв үлдээнэ: R<sub>c</sub> ≈ A·e<sup>−B·У/Г</sup>. Хагас адиабат аяганд dT/dt = ΔT<sub>ad</sub>·dα/dt − (T − T₀)/τ, ΔT<sub>ad</sub> = Q/(c<sub>г</sub> + (У/Г)·c<sub>w</sub>).</p>" +
      "<p><b>Барьцалдалт</b> (ГОСТ 23789): эхлэл — Викагийн зүү хавтанд хүрэхээ болих, төгсгөл — ≤ 1 мм нэвтрэх мөч; хутганы арга (EN 13279-2) — зүсэлтийн ирмэг нийлэхээ болих мөч. ГОСТ 125-ийн индекс: <b>А</b> (эхлэл ≥ 2, төгсгөл ≤ 15 мин), <b>Б</b> (≥ 6, ≤ 30), <b>В</b> (≥ 20 мин). Удаашруулагч (нимбэгийн хүчил, кератин) хугацааг уртасгана, K₂SO₄ ба гипсийн үр хурдасгаж тэлэлтийг багасгана.</p>" +
      "<p><b>Бат бэх</b> (2 цагт): R<sub>f</sub> = 1.5·F·l/b³ (l = 100 мм, b = 40 мм), R<sub>c</sub> = F/1600 мм² — 6 хагасын дундаж. Марк (ГОСТ 125): Г-2 … Г-25 (Г-5: R<sub>c</sub> ≥ 5, R<sub>f</sub> ≥ 2.5 МПа; Г-16: ≥ 16 / 6.0 МПа).</p>" +
      "<p><b>EN 1348 / EN 12004:</b> 10 хавтангийн татах бат бэх f = F/2500 мм²; дундажаас ±20 %-иас хэтэрсэн утгыг хасна. C1 ≥ 0.5, C2 ≥ 1.0 Н/мм² (хуурай, усанд, 70 °C, хөлдөлт-гэсэлтийн дараа). Эвдрэлийн хэлбэр: AF-S, AF-T (наалдалт), CF-A, CF-S, CF-T (дотоод), BT (толгой).</p>",
    safety: "Гипсийн тоосыг амьсгалахгүй (маск). Гипсийг угаалтуур руу асгахгүй — бөглөрнө. Машины хамгаалалтын хаалтыг хаасан үед ачаална; хавтан тасрахад татах төхөөрөмжийг гараар барихгүй.",
    steps: ["Гипсийн төрөл, У/Г, нэмэлтийг сонгож гипсийг усанд 30 с цацаж 60 с холино", "Аяга (термопар), Викагийн цагираг, хутганы хавтан, тэлэлтийн хэвийг дүүргэнэ", "Вика ба хутгаар барьцалдалтын эхлэл, төгсгөлийг тогтооно", "Температурын муруй, шугаман тэлэлтийг 60 мин бүртгэнэ",
      "2 цагийн дараа 3 призмийг нугалж, 6 хагасыг шахаж маркийг тогтооно", "Цавууны төрөл, хуучруулалтыг сонгож 10 хавтанг 250 Н/с хурдаар татна", "У/Г-ийг өөрчилж бат бэх – У/Г муруй байгуулж, цавууны хэрэглээний хүрээг дүгнэнэ"],
    params: [
      { k: "typ", n: "Гипсийн төрөл", opts: Object.entries(TYP).map(([k, v]) => [k, v.n]), v: "b" },
      { k: "wp", n: "Ус/гипсийн харьцаа У/Г", min: 0.35, max: 0.9, step: 0.01, v: 0.6 },
      { k: "adm", n: "Нэмэлт", opts: Object.entries(ADM).map(([k, v]) => [k, v.n]), v: "none" },
      { k: "adh", n: "Хавтангийн цавуу", opts: Object.entries(ADH).map(([k, v]) => [k, v.n]), v: "c1" },
      { k: "age", n: "Хуучруулалт (EN 1348)", opts: Object.entries(AGE), v: "water" },
    ],
    actions: [{ k: "cast", n: "Зуурмаг цутгах (T°, Вика, тэлэлт)", pri: true, icon: "play" }, { k: "prism", n: "Призм: нугалах, шахах", icon: "bolt" }, { k: "pull", n: "Хавтан татах сорил (EN 1348)", icon: "check" }, { k: "fast", n: "Бүгдийг хурдан гүйцээх", icon: "zap" }],
    chart: { x: "t, мин", y: "T, °C", type: "line", xr: [0, 60], series: [{ n: "Аяган дахь температур", c: "#e11d48" }] },
    cols: ["Сорил", "У/Г / цавуу", "Хэмжсэн", "Үр дүн", "Тайлбар"],
    view: { pos: [-0.2, 9.0, 15.8], target: [-0.2, 1.8, -0.2] },
    reset() {
      M = model(); Q = []; job = null; cast = null; tmin = 0; tipV = 1.05;
      bpaste.visible = true; bpaste.scale.y = 1; cpaste.scale.y = 0.01; mf.scale.y = 0.01; patty.scale.y = 0.01; V.setFill(0); V.holes.length = 0; V.invert(false); V.drawTop("#f1eee6", 0); di.set(0); drawKnife(0);
      prisms.forEach((p, i) => { p.L1.visible = p.L2.visible = true; p.L1.scale.set(1, 1, 1); p.L2.scale.set(1, 1, 1); setPrism(p, ...PT[i], 0, 0); }); ram.position.y = 0; fj.visible = true; cj.visible = false; lroll.visible = true;
      tiles.forEach((t) => { t.tl.visible = true; t.tl.position.set(0, 0, 0); t.tl.rotation.set(0, 0, 0); t.scar.visible = false; }); tester.position.set(SLX, 0.4, SLZ - 0.45); pgg.set(0);
      setS(lg.scr, ["T = 20.0 °C", "t = 0 мин"]); setS(mscr, ["F = 0 Н", "R = 0.00 МПа"]); setL(lblT, "T = 20 °C"); setL(lblV, `У/Г = ${M.wp.toFixed(2)}`); setL(lblM, "Нугалах / шахах"); setL(lblP, "EN 1348");
      X.plotClear(); X.result(null); X.step(0); resultText(); drawBoard();
    },
    onParam(k) { if (k === "adh" || k === "age") { if (job?.k === "pull") { job = null; } Q = Q.filter((q) => q !== "pull"); tiles.forEach((t) => { t.tl.visible = true; t.tl.position.set(0, 0, 0); t.tl.rotation.set(0, 0, 0); t.scar.visible = false; }); setL(lblP, `${ADH[X.p.adh]?.n.split(" (")[0]} · ${(AGE[X.p.age] || "").split(" (")[0]}`); return; }
      if (k === "typ") prs = []; I.reset(); },
    onAction(k) { if (k === "fast") fastAll(); else { enqueue(k); startJob(); } },
    tick(dt) {
      if (!job && Q.length) startJob();
      if (job) { job.t += dt; const t = Math.min(job.t, job.dur); if (job.k === "cast") animCast(t, job); else if (job.k === "prism") animPrism(t, job); else animPull(t, job); if (job.t >= job.dur) endJob(); }
      V.setTip(tipV);
    },
    read() {
      const m = cast ? cast.m : M, Tn = cast ? m.Tc[Math.min(m.NT, Math.round(tmin * 10))] : 20;
      return [["У/Г", (+X.p.wp).toFixed(2)], ["t", tmin.toFixed(1), "мин"], ["T аяганд", Tn.toFixed(1), "°C"], ["Эхлэл / төгсгөл", cast ? `${m.ti.toFixed(1)} / ${m.tf.toFixed(1)}` : "—", cast ? "мин" : ""], ["Тэлэлт", cast ? (m.eps * Math.min(1, m.al(tmin) ** 1.5)).toFixed(3) : "—", cast ? "%" : ""],
        ["R_c (2 ц)", cast && cast.res ? cast.res.fcm.toFixed(2) : "—", cast && cast.res ? "МПа" : ""], ["Марк", cast && cast.res ? cast.res.gr : "—"]];
    },
    busy: () => !!job || Q.length > 0,
    snap: () => ({ cast: cast ? { wp: cast.wp, done: !!cast.done, res: cast.res || null } : null, prs, pulls }),
    load(s) {
      if (!s) return; Q = []; job = null; M = model();
      prs = Array.isArray(s.prs) ? s.prs.slice(-30).map((p) => ({ wp: +p.wp || 0, ff: +p.ff || 0, fc: +p.fc || 0, typ: String(p.typ || "b") })) : [];
      pulls = {}; if (s.pulls && typeof s.pulls === "object") for (const [ty, o] of Object.entries(s.pulls)) if (ADH[ty] && o) for (const [k, v] of Object.entries(o)) if (AGE[k] && v) (pulls[ty] ||= {})[k] = { m: +v.m || 0, n: +v.n || 0 };
      if (s.cast && s.cast.done) { cast = { m: M, wp: M.wp, done: true, res: s.cast.res ? { ffm: +s.cast.res.ffm || 0, fcm: +s.cast.res.fcm || 0, gr: String(s.cast.res.gr || "") } : null }; finCastVis(); }
      resultText(); drawBoard();
    },
  };
  function finCastVis() { bpaste.visible = false; cpaste.scale.y = 1; mf.scale.y = 1; patty.scale.y = 1; V.setFill(1); tmin = cast.m.WN; di.set(cast.m.eps / 100 * 160); drawKnife(60); V.drawTop("#f1eee6", 0.5); }
  shadow(mach); shadow(V.g); shadow(mould);
  return I;
};

/* ======================= ft — хөлдөлт-гэсэлт ======================= */
BM.ft = (X) => {
  const CKX = -4.4, CKZ = -0.75, UX = 2.6, UZ = 0.55, NS = [0, 36, 72, 108, 144, 180, 216, 252, 288, 300], CONTZ = [1.15, 0, -1.15];
  const C672 = [[0.05, "0 — хайрслалтгүй"], [0.2, "1 — маш бага"], [0.5, "2 — бага"], [1.0, "3 — дунд"], [2.0, "4 — их"], [1e9, "5 — маш их"]];
  const rate = (s) => { for (let i = 0; i < C672.length; i++) if (s < C672[i][0]) return i; return 5; };
  function model() {
    const wc = clamp(+X.p.wc || 0.5, 0.3, 0.8), A = Math.max(1.0, +X.p.air || 0), harsh = X.p.reg === "harsh", salt = !!X.p.salt;
    const p = (175 / (3.15 * wc) + 175) / 10, al = A <= 1.5 ? 12 : (30 * (A - 1.5) + 12 * 1.5) / A, pa = p / A;
    const Lb = pa > 4.342 ? 3 / al * (1.4 * Math.cbrt(pa + 1) - 1) : p / (al * A);
    const N60 = 300 * (0.24 / Lb) ** (Lb < 0.24 ? 4.5 : 2.2) * (0.45 / wc) ** 2.5 * (harsh ? 0.45 : 1) * (salt ? 0.75 : 1);
    const ks = 0.05 * (Lb / 0.2) ** 1.5 * (wc / 0.45) ** 2 * (salt ? 10 : 1) * (harsh ? 1.6 : 1);
    const V0 = 4.9 - 2.0 * (wc - 0.35) - 0.04 * A, t0 = 406 / V0, fc = 117.6 / 13 ** wc * (1 - 0.045 * Math.max(0, A - 1.5));
    return { wc, A, harsh, salt, p, al, Lb, N60, ks, V0, t0, fc, Tmin: harsh ? -40 : -17.8, Tmax: 4.4 };
  }
  const rdm = (N, n60) => Math.max(12, 100 - 40 * (N / Math.max(1, n60)) ** 2);
  const scaleKg = (N, m, rd) => m.ks * (N / 50) ** 1.1 + (rd < 60 ? 0.025 * (60 - rd) : 0);
  /* ---- материал ---- */
  const [pcv, pc] = canvas(512, 128), ptex = ctex(pcv), prismM = new T.MeshStandardMaterial({ map: ptex, roughness: 0.9 });
  const cW = X.col("#7cc4f5"), cI = X.col("#eef6fb"), cS = X.col("#a8d8c8"), waterMats = [];
  /* ---- 3D: хөлдөөх камер (дээд таг онгорхой) ---- */
  const cab = new T.Group(); X.add(cab, CKX, 0, CKZ);
  const wM = X.mat("#eef1f4", { r: 0.6 }), t2 = 0.2, CW = 5.4, CD = 3.8, CH = 1.75;
  cab.add(X.box(CW, t2, CD, wM)); [[0, CD / 2 - t2 / 2, CW, t2], [0, -CD / 2 + t2 / 2, CW, t2]].forEach(([x, z, w, d]) => { const b = X.box(w, CH, d, wM); b.position.set(x, 0, z); cab.add(b); });
  [CW / 2 - t2 / 2, -CW / 2 + t2 / 2].forEach((x) => { const b = X.box(t2, CH, CD, wM); b.position.set(x, 0, 0); cab.add(b); });
  const inner = X.box(CW - 2 * t2, 0.02, CD - 2 * t2, X.mat("#cbd5e1", { m: 0.5 })); inner.position.y = t2; cab.add(inner);
  const lidG = new T.Group(); lidG.position.set(0, CH, -CD / 2); lidG.rotation.x = -1.75; cab.add(lidG);
  const lid = X.box(CW, 0.08, CD, own(X, "#bcd7f5", { op: 0.3, r: 0.1 })); lid.position.z = CD / 2; lid.renderOrder = 2; lidG.add(lid); [-1, 1].forEach((sd) => { const rl = X.box(0.12, 0.12, CD, "#64748b", { m: 0.5 }); rl.position.set(sd * (CW / 2 - 0.06), 0, CD / 2); lidG.add(rl); }); const lf = X.box(CW, 0.12, 0.12, "#64748b", { m: 0.5 }); lf.position.z = CD - 0.06; lidG.add(lf);
  const cscr = X.screen(1.6, 0.55, { px: 320, bg: "#06120c", fg: "#7dd3fc" }); cscr.mesh.position.set(-1.4, 0.95, CD / 2 + 0.005); cab.add(cscr.mesh);
  const cnt = X.screen(1.2, 0.4, { px: 260, bg: "#111827", fg: "#fde68a" }); cnt.mesh.position.set(0.3, 0.95, CD / 2 + 0.005); cab.add(cnt.mesh);
  [[1.5, "#16a34a"], [1.9, "#dc2626"]].forEach(([x, c]) => { const b = ccyl(X, 0.12, 0.08, c); b.rotation.x = Math.PI / 2; b.position.set(x, 0.95, CD / 2 + 0.04); cab.add(b); });
  X.tag(cab, "Хөлдөлт-гэсэлтийн камер (ASTM C666 A): сорьц бүр усаар хүрээлэгдсэн ган саванд, мөчлөг 2–5 ц");
  const conts = CONTZ.map((z, i) => {
    const t = tray(X, 4.4, 1.25, 1.0, null, { c: "#9aa3ad", t: 0.03 }); t.g.position.set(0, t2 + 0.02, z); cab.add(t.g);
    const wm = own(X, "#7cc4f5", { r: 0.1, op: 0.5 }); waterMats.push(wm); const w = X.box(4.32, 1.12, 0.92, wm); w.position.set(0, t2 + 0.05, z); w.renderOrder = 2; cab.add(w);
    const pr = X.box(4.06, 1.02, 0.76, prismM); pr.position.set(0, t2 + 0.06, z); cab.add(pr); X.tag(pr, `Призм ${i + 1}: 76×102×406 мм (ASTM C666)`);
    return { pr, home: [0, t2 + 0.06, z] };
  });
  /* ---- 3D: хэт авианы багаж + платформын жин ---- */
  const sc = new T.Group(); X.add(sc, UX, 0, UZ); sc.add(X.rbox(3.2, 0.3, 1.3, 0.05, "#d8dde3", { r: 0.5 })); const sp = X.box(3.0, 0.05, 1.1, "#9ca3af", { m: 0.8 }); sp.position.y = 0.3; sc.add(sp);
  [-1.2, 1.2].forEach((x) => { const v = X.box(0.25, 0.12, 0.9, "#64748b", { m: 0.5 }); v.position.set(x, 0.35, 0); sc.add(v); });
  const STOP = 0.47, sdsp = X.screen(0.9, 0.24, { px: 220, bg: "#06120c", fg: "#7dffb2" }); sdsp.mesh.position.set(0, 0.16, 0.656); sc.add(sdsp.mesh); X.tag(sc, "Платформын жин 0.1 г (массын алдагдал) ба V хэлбэрийн тулгуур");
  const trans = [-1, 1].map((s) => { const g = new T.Group(); X.add(g, UX + s * 2.35, 0, UZ); const st = X.box(0.3, 0.98, 0.5, "#475569", { m: 0.4 }); g.add(st);
    const tr = ccyl(X, 0.25, 0.3, "#111827", { m: 0.4 }); tr.rotation.z = Math.PI / 2; tr.position.set(-s * 0.2, STOP + 0.51, 0); g.add(tr); const fc = ccyl(X, 0.22, 0.03, "#fbbf24", { m: 0.6 }); fc.rotation.z = Math.PI / 2; fc.position.set(-s * 0.36, STOP + 0.51, 0); g.add(fc); return { g, tr }; });
  const pun = X.device({ w: 2.0, h: 1.1, d: 0.9, color: "#1f2937", screen: { w: 1.6, h: 0.62, y: 0.68, bg: "#04140c", px: 400 }, label: "UPV 54 кГц", labelColor: "#cbd5e1", labelY: 0.16 }); X.add(pun.g, UX + 0.2, 0, 2.55);
  X.add(X.tube([[UX - 2.35, 1.0, UZ + 0.2], [UX - 1.6, 0.4, 1.6], [UX - 0.4, 0.3, 2.2]], 0.03, "#111827", { seg: 16 }), 0, 0, 0); X.add(X.tube([[UX + 2.35, 1.0, UZ + 0.2], [UX + 1.9, 0.4, 1.6], [UX + 0.9, 0.3, 2.2]], 0.03, "#111827", { seg: 16 }), 0, 0, 0);
  X.tag(pun.g, "Хэт авианы импульсийн багаж (ASTM C597): дамжих хугацаа t, V = L/t, RDM = (t₀/tₙ)²·100 %");
  const bd = board(X, 5.4, 2.9, { px: 1000, y: 1.5 }); X.add(bd.g, 4.7, 0, -2.85); X.tag(bd.g, "Самбар: камерын температурын мөчлөг, массын алдагдал, DF");
  const lblC = X.label("", [CKX, 2.6, CKZ + 1.0], { cls: "big" }), lblU = X.label("", [UX, 2.3, UZ], { cls: "big" });
  /* ---- төлөв ---- */
  let M = model(), job = null, run = null, prev = null, Tnow = 20, Nnow = 0, iceF = 0, sevKey = "";
  function drawPrism(sev, crack, seed) {
    const key = sev.toFixed(2) + "|" + crack.toFixed(2); if (key === sevKey) return; sevKey = key;
    const c = pc, rnd = srand(seed || 13); c.fillStyle = "#a4a8ac"; c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 900; i++) { c.fillStyle = rnd() < 0.5 ? "rgba(60,60,64,.22)" : "rgba(240,240,236,.22)"; c.fillRect(rnd() * 512, rnd() * 128, 2, 2); }
    const n = Math.round(sev * sev * 60); for (let i = 0; i < n; i++) { const x = rnd() * 512, y = rnd() * 128, r = 1 + rnd() * (1.5 + sev * 1.6); c.fillStyle = rnd() < 0.55 ? "rgba(70,66,62,.55)" : "rgba(150,128,100,.6)"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    if (sev > 0.5) { c.fillStyle = `rgba(80,78,74,${0.12 * sev})`; c.fillRect(0, 0, 512, 6 + sev * 4); c.fillRect(0, 122 - sev * 4, 512, 6 + sev * 4); c.fillRect(0, 0, 6 + sev * 4, 128); c.fillRect(506 - sev * 4, 0, 6 + sev * 4, 128); }
    if (crack > 0) { c.strokeStyle = `rgba(30,30,34,${0.35 + 0.5 * crack})`; c.lineWidth = 0.8 + crack * 1.6; for (let i = 0; i < 4 + crack * 10; i++) { let x = rnd() * 512, y = rnd() * 128; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 60; y += (rnd() - 0.5) * 34; c.lineTo(x, y); } c.stroke(); } }
    ptex.needsUpdate = true;
  }
  function drawWave(t) {
    pun.scr.set((c, W, H) => {
      c.strokeStyle = "#134e2f"; c.lineWidth = 1; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * W / 8, 0); c.lineTo(i * W / 8, H); c.stroke(); }
      c.strokeStyle = "#4ade80"; c.lineWidth = 2; c.beginPath(); const rnd = srand(Math.round(t * 10));
      for (let x = 0; x <= W; x += 2) { const tt = x / W * 250, a = tt > t ? Math.exp(-(tt - t) / 22) * Math.sin((tt - t) * 0.34 * Math.PI) * 0.42 : 0, y = H * 0.55 - (a + (rnd() - 0.5) * 0.03) * H; x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke(); const xa = t / 250 * W; c.strokeStyle = "#facc15"; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(xa, 0); c.lineTo(xa, H); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#86efac"; c.font = "800 26px ui-monospace, monospace"; c.fillText(`t = ${t.toFixed(1)} мкс`, 12, 30); c.fillText(`V = ${(406 / t).toFixed(2)} км/с`, 12, H - 12);
    });
  }
  function Tcyc(ph, m) { const mid = (m.Tmax + m.Tmin) / 2, amp = (m.Tmax - m.Tmin) / 2, f = ph % 1; return mid + amp * (f < 0.55 ? Math.cos(f / 0.55 * Math.PI) : -Math.cos((f - 0.55) / 0.45 * Math.PI)); }
  function setIce(f) { iceF = f; waterMats.forEach((wm) => { const b = M.salt ? cS : cW; wm.color.setRGB(lerp(b.r, cI.r, f), lerp(b.g, cI.g, f), lerp(b.b, cI.b, f)); wm.opacity = 0.5 + 0.35 * f; }); }
  function drawBoard() {
    const m = run ? run.m : M;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
      txt(c, "Камерын T(t), 3 мөчлөг", 12, 24, { f: F(26, 800) }); txt(c, "Массын алдагдал, %", 512, 24, { f: F(26, 800) });
      const T1 = []; for (let i = 0; i <= 120; i++) T1.push([i / 40 * (m.harsh ? 4 : 3), Tcyc(i / 40, m)]);
      gplot(c, 0, 40, 500, H - 150, [{ pts: T1, c: "#0284c7", w: 3 }], { xr: [0, m.harsh ? 12 : 9], yr: [-45, 10], yt: [-40, -20, 0], xl: "t, ц", fs: 20, lines: [{ y: 0, n: "0 °C", c: "#64748b" }, { y: m.Tmin, n: `${m.Tmin} °C`, c: "#7c3aed" }] });
      const S = []; if (prev) S.push({ pts: prev.meas.map((q) => [q.N, q.ml]), c: "#cbd5e1", w: 2, dots: 5 }); if (run) S.push({ pts: run.meas.slice(0, run.i + 1).map((q) => [q.N, q.ml]), c: "#dc2626", w: 3, dots: 7 });
      const ymx = Math.max(1, ...(run ? run.meas.slice(0, run.i + 1).map((q) => q.ml) : [0]), ...(prev ? prev.meas.map((q) => q.ml) : [0]));
      gplot(c, 500, 40, 495, H - 150, S, { xr: [0, 300], yr: [0, Math.ceil(ymx)], xt: [0, 100, 200, 300], xl: "N, мөчлөг", fs: 20 });
      const y0 = H - 92; c.fillStyle = "#f1f5f9"; c.fillRect(0, y0, W, 92);
      txt(c, `w/c ${m.wc.toFixed(2)} · агаар ${m.A.toFixed(1)} % · L̄ = ${m.Lb.toFixed(3)} мм ${m.Lb <= 0.2 ? "≤ 0.20 ✓" : "> 0.20 ✗"}${m.salt ? " · 3 % NaCl" : ""}`, 14, y0 + 26, { f: F(26, 800), c: m.Lb <= 0.2 ? "#166534" : "#b91c1c" });
      txt(c, run && run.res ? `DF = ${run.res.DF.toFixed(0)}  ·  N = ${run.res.N.toFixed(0)}  ·  P = ${run.res.P.toFixed(0)} %  ·  Δm = ${run.res.ml.toFixed(2)} %  ·  хайрслалт ${run.res.rt}` : `ASTM C666 A: ${m.Tmax} ↔ ${m.Tmin} °C · хэмжилт 36 мөчлөг тутам`, 14, y0 + 66, { f: F(26, 800), c: "#0f172a" });
    });
  }
  /* ---- туршилт ---- */
  function startRun() {
    if (job) return; M = model(); const m = M; if (run && run.res) prev = { meas: run.meas.map((q) => ({ N: q.N, rm: q.rm, ml: q.ml })) };
    const n60s = [0, 1, 2].map(() => m.N60 * Math.exp(X.noise(0.12))), meas = [];
    for (const N of NS) { const r = n60s.map((n) => N ? clamp(rdm(N, n) + X.noise(1.0), 5, 101) : 100), rm = mean(r), s = Math.max(0, scaleKg(N, m, rm) * (1 + X.noise(0.08))), ml = s * 2.16, t = m.t0 / Math.sqrt(rm / 100) * (1 + X.noise(0.002));
      meas.push({ N, r, rm, s, ml, t, rt: rate(s) }); if (rm < 60) break; }
    run = { m, meas, i: -1, res: null }; job = { t: 0, dur: 1.0 + (meas.length - 1) * 2.4 };
    X.plotClear(); if (prev) X.plotSet(1, prev.meas.map((q) => [q.N, +q.rm.toFixed(1)])); X.step(1); sevKey = ""; drawPrism(0, 0); drawBoard();
  }
  function recMeas(i) {
    if (!run || run.i >= i) return;
    for (let k = run.i + 1; k <= i; k++) { const q = run.meas[k];
      X.plot(0, q.N, +q.rm.toFixed(1)); X.row([q.N, +q.t.toFixed(1), +q.rm.toFixed(1), +q.ml.toFixed(2), C672[q.rt][1] + (q.rm < 60 ? " · RDM < 60 % — зогсоно" : "")]); }
    run.i = i; const q = run.meas[i]; drawPrism(Math.min(5, q.rt + Math.min(1, q.s * 0.6)), q.rm < 85 ? clamp((85 - q.rm) / 45, 0, 1) : 0); drawWave(q.t); setS(cnt, [`N = ${q.N}`]);
    if (i >= 1) X.step(2); if (i >= 2) X.step(3); drawBoard();
  }
  function finish() {
    const ms = run.meas, last = ms[ms.length - 1]; let N = 300, P = last.rm;
    if (last.rm < 60 && ms.length > 1) { const a = ms[ms.length - 2]; N = lerp(a.N, last.N, (a.rm - 60) / Math.max(1e-6, a.rm - last.rm)); P = 60; } else if (last.rm < 60) { N = last.N; P = 60; }
    const DF = P * N / 300; run.res = { DF, N, P, ml: last.ml, rt: C672[last.rt][1] };
    X.step(4); X.step(5); X.step(6); resultText(); drawBoard();
  }
  function resultText() {
    if (!run || !run.res) { X.result(null); return; } const m = run.m, r = run.res;
    const cls = r.DF >= 80 ? "өндөр тэсвэртэй" : r.DF >= 60 ? "тэсвэртэй (DF ≥ 60)" : r.DF >= 40 ? "дунд зэрэг" : "тэсвэргүй";
    X.result(`<b>DF = P·N/M = ${r.P.toFixed(0)}·${r.N.toFixed(0)}/300 = ${r.DF.toFixed(0)}</b> — ${cls}. ` +
      `Пауэрсийн бөмбөлгийн зай L̄ = <b>${m.Lb.toFixed(3)} мм</b> (агаар ${m.A.toFixed(1)} %, α ≈ ${m.al.toFixed(0)} мм⁻¹, зуурмаг ${m.p.toFixed(0)} %): ${m.Lb <= 0.2 ? "≤ 0.20 мм — хөлдөх усны даралтыг бөмбөлөг сааруулна" : "> 0.20 мм — гидравлик даралт ба мөсний линз бүтцийг эвдэнэ"}. ` +
      `Массын алдагдал ${r.ml.toFixed(2)} %, гадаргуу: ${r.rt}${m.salt ? " (давс хайрслалтыг огцом нэмэгдүүлнэ)" : ""}. ${m.harsh ? "−40 °C горимд нүх сүвний ус бүрэн хөлдөж эвдрэл ~2 дахин хурдасна (Улаанбаатарын тооцооны −39 °C). " : ""}` +
      `Зөвлөмж: XF3/XF4 орчинд агаар 4–7 %, L̄ ≤ 0.20 мм, w/c ≤ 0.45–0.50; агаар 1 %-иар нэмэгдэхэд бат бэх ≈ 4.5 % буурна (тооцоот f<sub>c</sub> ≈ ${m.fc.toFixed(0)} МПа).`);
  }
  function animRun(t) {
    const segI = t < 1.0 ? 0 : 1 + Math.floor((t - 1.0) / 2.4), i = Math.min(run.meas.length - 1, segI), loc = t < 1.0 ? t : (t - 1.0) - (i - 1) * 2.4;
    let mu = -1;
    if (i === 0) mu = t / 1.0;
    else if (loc < 1.4) { const u = loc / 1.4, a = run.meas[i - 1].N, b = run.meas[i].N; Nnow = lerp(a, b, u); Tnow = Tcyc(u * 3, run.m); setIce(clamp((2 - Tnow) / 10, 0, 1)); conts[0].pr.position.set(...conts[0].home); }
    else mu = (loc - 1.4) / 1.0;
    if (mu >= 0) { const P0 = conts[0].home, home = [CKX + P0[0], P0[1], CKZ + P0[2]], upA = [home[0], 3.0, home[2]], upB = [UX, 3.0, UZ], at = [UX, STOP, UZ];
      Tnow = lerp(Tnow, run.m.Tmax, 0.2); setIce(Math.max(0, iceF - 0.08)); Nnow = run.meas[i].N;
      let w; if (mu < 0.3) { const a = mu / 0.3; w = a < 0.3 ? [home[0], lerp(home[1], 3.0, ease(a / 0.3)), home[2]] : a < 0.8 ? [lerp(upA[0], upB[0], ease((a - 0.3) / 0.5)), 3.0, lerp(upA[2], upB[2], ease((a - 0.3) / 0.5))] : [UX, lerp(3.0, STOP, ease((a - 0.8) / 0.2)), UZ]; }
      else if (mu < 0.75) { w = at; recMeas(i); setS(sdsp, `${(7400 * (1 - run.meas[i].ml / 100)).toFixed(1)} г`); }
      else { const a = (mu - 0.75) / 0.25; w = a < 0.25 ? [UX, lerp(STOP, 3.0, ease(a / 0.25)), UZ] : a < 0.75 ? [lerp(upB[0], upA[0], ease((a - 0.25) / 0.5)), 3.0, lerp(upB[2], upA[2], ease((a - 0.25) / 0.5))] : [home[0], lerp(3.0, home[1], ease((a - 0.75) / 0.25)), home[2]]; }
      conts[0].pr.position.set(w[0] - CKX, w[1], w[2] - CKZ);
    }
    setS(cscr, [`T = ${Tnow.toFixed(1)} °C`, mu >= 0 ? "хэмжилт (гэссэн)" : Tnow < 0 ? "хөлдөөж байна" : "гэсгээж байна"]); setS(cnt, [`N = ${Math.round(Nnow)}`]);
    setL(lblC, `N = ${Math.round(Nnow)} · ${Tnow.toFixed(1)} °C`); const q = run.meas[Math.max(0, run.i)]; setL(lblU, run.i >= 0 ? `RDM ${q.rm.toFixed(1)} % · Δm ${q.ml.toFixed(2)} %` : "UPV · жин");
  }
  function endRun() { if (!job) return; job = null; recMeas(run.meas.length - 1); conts[0].pr.position.set(...conts[0].home); setIce(0); Tnow = run.m.Tmax; Nnow = run.meas[run.meas.length - 1].N; finish();
    const ql = run.meas[run.meas.length - 1]; setL(lblU, `RDM ${ql.rm.toFixed(1)} % · Δm ${ql.ml.toFixed(2)} %`); setS(sdsp, `${(7400 * (1 - ql.ml / 100)).toFixed(1)} г`);
    setS(cscr, [`T = ${Tnow.toFixed(1)} °C`, "дууссан"]); setL(lblC, `N = ${Math.round(Nnow)} · DF ${run.res.DF.toFixed(0)}`); X.sync(); }

  const I = {
    title: "Бетоны хөлдөлт-гэсэлтийн тэсвэр (ASTM C666 A, −40 °C горим): RDM, массын алдагдал, DF",
    goal: "Призмүүдийг усанд хөлдөөж гэсгээх мөчлөгт оруулж 36 мөчлөг тутам <b>хэт авианы импульсийн хурд</b>аар харьцангуй динамик модуль <b>RDM</b>, <b>массын алдагдал</b>, гадаргуугийн хайрслалтыг хэмжиж <b>тэсвэрийн коэффициент DF = P·N/M</b>-ийг тодорхойлох; агаар оруулалт (Пауэрсийн бөмбөлгийн зай L̄), w/c, мөс хайлуулах давс, −40 °C хатуу горимын нөлөөг үнэлэх.",
    kit: ["Хөлдөлт-гэсэлтийн камер (+4.4 ↔ −17.8 °C, хатуу горим −40 °C), ган сав", "Призм 76×102×406 мм — 3 ш (14 хоног усанд арчилсан)", "Хэт авианы импульсийн багаж 54 кГц, 2 хувиргагч, холбох тос", "Платформын жин 0.1 г", "Агаарын агууламж хэмжигч (даралтын арга, ASTM C231)"],
    theory: "<p><b>Эвдрэлийн механизм</b> (Пауэрс): ус мөс болоход эзлэхүүн 9 % тэлж, хөлдөөгүй усыг капилляраар шахна; үүссэн <b>гидравлик даралт</b> нь хамгийн ойрын агаарын бөмбөлөг хүртэлх зайн квадраттай пропорциональ. Бөмбөлгийн зайн хүчин зүйл L̄ = (3/α)·[1.4(p/A + 1)<sup>1/3</sup> − 1] (p/A &gt; 4.342), эсвэл p/(αA); <b>L̄ ≤ 0.20 мм</b> бол бетон тэсвэртэй (α — бөмбөлгийн хувийн гадаргуу: агаар оруулагчтай ~30 мм⁻¹ (ACI 201: ≥ 24), баригдсан агаар ~12 мм⁻¹).</p>" +
      "<p><b>ASTM C666 A:</b> усанд хөлдөөж, усанд гэсгээх; ≤ 36 мөчлөг тутам гэссэн төлөвт хэмжинэ; 300 мөчлөг эсвэл RDM &lt; 60 % хүртэл. <b>RDM</b> P<sub>c</sub> = (n<sub>c</sub>/n₀)²·100 % (резонансын давтамж) ≈ (V<sub>c</sub>/V₀)² = (t₀/t<sub>c</sub>)²·100 % (хэт авиа). <b>DF = P·N/M</b>, M = 300.</p>" +
      "<p><b>Мөс хайлуулах давс</b> (NaCl 2–4 %) гадаргын үеийн давсны градиент, осмосын даралтаар хайрслалтыг огцом ихэсгэнэ (ASTM C672: 0–5 зэрэг). EN 206: XF3 — w/c ≤ 0.50, XF4 — ≤ 0.45, агаар ≥ 4 %. Улаанбаатарын өвлийн тооцооны температур −39 °C, хавар намрын олон удаагийн хөлдөлт-гэсэлт тул гадна бетонд агаар оруулагч заавал.</p>",
    safety: "−40 °C-ийн гадаргууд нүцгэн гараар хүрэхгүй (хүйтэн түлэгдэлт) — дулаан бээлий. Хувиргагчийг холбох тосоор хэрэглэж, кабелийг усанд оруулахгүй. Хүнд призмийг хоёр гараар барьж, тавиураас унагаахгүй.",
    steps: ["w/c, агаарын агууламж, горим, давсыг сонгож призмийг 14 хоног арчилна", "Анхны дамжих хугацаа t₀ (UPV) ба массыг хэмжиж мөчлөгийг эхлүүлнэ", "36 мөчлөг тутам гэссэн төлөвт t, массыг хэмжиж RDM = (t₀/t)²·100 % тооцно", "Гадаргуугийн хайрслалтыг ASTM C672-ийн 0–5 зэргээр үнэлнэ",
      "300 мөчлөг эсвэл RDM < 60 % хүрэхэд зогсооно", "DF = P·N/300-г тооцож L̄-тэй харьцуулна", "Агаар, w/c, давсыг өөрчилж өмнөх туршилттай харьцуулна"],
    params: [
      { k: "reg", n: "Мөчлөгийн горим", opts: [["c666", "ASTM C666 A: +4.4 ↔ −17.8 °C"], ["harsh", "Хатуу: +4.4 ↔ −40 °C (УБ)"]], v: "c666" },
      { k: "air", n: "Агаарын агууламж (нийт)", u: "%", min: 0, max: 8, step: 0.5, v: 6 },
      { k: "wc", n: "w/c", min: 0.35, max: 0.7, step: 0.01, v: 0.5 },
      { k: "salt", n: "3 % NaCl уусмалд (мөс хайлуулах давс)", bool: true, v: false },
    ],
    actions: [{ k: "run", n: "Мөчлөг эхлүүлэх (300 хүртэл)", pri: true, icon: "play" }, { k: "fast", n: "Хурдан гүйцээх", icon: "zap" }],
    chart: { x: "Мөчлөг N", y: "RDM, %", type: "both", xr: [0, 300], yr: [0, 105], series: [{ n: "Одоогийн хольц (3 призмийн дундаж)", c: "#2563eb" }, { n: "Өмнөх туршилт", c: "#94a3b8" }], lines: [{ y: 60, n: "60 % — зогсоох", c: "#e11d48" }] },
    cols: ["Мөчлөг N", "UPV t, мкс", "RDM, %", "Масс алдагдал, %", "Гадаргуу (C672)"],
    view: { pos: [0.0, 11.6, 14.6], target: [0.0, 1.1, -0.5] },
    reset() {
      M = model(); job = null; run = null; Tnow = 20; Nnow = 0; setIce(0); sevKey = ""; drawPrism(0, 0); conts.forEach((c) => c.pr.position.set(...c.home));
      setS(cscr, ["T = 20.0 °C", "бэлэн"]); setS(cnt, ["N = 0"]); setS(sdsp, "7400.0 г"); drawWave(M.t0); setL(lblC, `L̄ = ${M.Lb.toFixed(3)} мм · ${M.Lb <= 0.2 ? "хангалттай" : "эрсдэлтэй"}`); setL(lblU, `t₀ ≈ ${M.t0.toFixed(1)} мкс`);
      X.plotClear(); if (prev) X.plotSet(1, prev.meas.map((q) => [q.N, +q.rm.toFixed(1)])); X.result(null); X.step(0); drawBoard();
    },
    onParam() { I.reset(); },
    onAction(k) { if (k === "run") { if (job) { X.note("Туршилт явагдаж байна", true); return; } startRun(); } else if (k === "fast") { if (!job) startRun(); endRun(); } },
    tick(dt) { if (job) { job.t += dt; animRun(Math.min(job.t, job.dur - 1e-6)); if (job.t >= job.dur) endRun(); } },
    read() {
      const q = run && run.i >= 0 ? run.meas[run.i] : null, m = run ? run.m : M;
      return [["Мөчлөг N", Math.round(Nnow)], ["Камер T", Tnow.toFixed(1), "°C"], ["L̄ (Пауэрс)", m.Lb.toFixed(3), "мм"], ["t₀", m.t0.toFixed(1), "мкс"], ["RDM", q ? q.rm.toFixed(1) : "—", q ? "%" : ""], ["Масс алдагдал", q ? q.ml.toFixed(2) : "—", q ? "%" : ""], ["DF", run && run.res ? run.res.DF.toFixed(0) : "—"]];
    },
    busy: () => !!job,
    snap: () => ({ run: run && run.res ? { meas: run.meas.map((q) => ({ N: q.N, rm: q.rm, ml: q.ml, t: q.t, s: q.s, rt: q.rt })) } : null, prev }),
    load(s) {
      if (!s) return; job = null; M = model();
      prev = s.prev && Array.isArray(s.prev.meas) ? { meas: s.prev.meas.map((q) => ({ N: +q.N || 0, rm: +q.rm || 0, ml: +q.ml || 0 })) } : null;
      if (s.run && Array.isArray(s.run.meas) && s.run.meas.length) { run = { m: M, meas: s.run.meas.map((q) => ({ N: +q.N || 0, rm: +q.rm || 0, ml: +q.ml || 0, t: +q.t || M.t0, s: +q.s || 0, rt: clamp(+q.rt | 0, 0, 5), r: [] })), i: -1, res: null };
        run.i = run.meas.length - 1; const q = run.meas[run.i]; drawPrism(Math.min(5, q.rt + Math.min(1, q.s * 0.6)), q.rm < 85 ? clamp((85 - q.rm) / 45, 0, 1) : 0); drawWave(q.t); Nnow = q.N; finish(); }
      drawBoard();
    },
  };
  shadow(cab); shadow(sc);
  return I;
};

/* @@MODES@@ */

L.sim("bmat", (X, mode) => (BM[mode] || BM.mix)(X));
})();
