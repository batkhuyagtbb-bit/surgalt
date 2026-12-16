/* surgalt.mn — лабораторийн хөдөлгүүр «ohs»: хөдөлмөрийн аюулгүй байдал, эрүүл ахуй (их сургуулийн ХАБЭА-н хөтөлбөр).
   climate — бичил цаг уур (WBGT ISO 7243, бөмбөлөг термометр → T_r, психрометр, салхины хүйтрэл JAG/TI), гэрэлтүүлгийн торон хэмжилт (EN 12464-1)
   dust    — амьсгалын бүсийн тоосны хувийн дээж (циклон/IOM, насосны калибровк, микрожин, хоосон шүүлтүүр), TWA, Brief–Scala, кварц, EN 689
   noise   — дуу чимээ (октавын Lw → шууд + сарнисан талбар, A/C/Z жин, Fast/Slow, L_Aeq, L_EX,8h, тун, SNR/HML/октавын арга, дуу чимээний зураг)
   vib     — доргио (ISO 5349 гар-бугуй a_hv, A(8), HAVS; ISO 2631 бүх бие W_d/W_k, VDV, SEAT, суудлын резонанс)
   ergo    — эргономик (NIOSH 1991 өргөлтийн тэгшитгэл, FM хүснэгт, RULA A/B/C хүснэгт, урвуу кинематиктай манекен)
   fire    — гал унтраах дадлага (анги × бодисын тохироо, PASS, t² өсөлт) ба тасалгааны гал (хоёр бүсийн утааны загвар, Alpert, RTI, ASET/RSET)
   explo   — тэсрэх хязгаар (20 л бөмбөлөг, Ле Шательe, LOC, шатах чадварын гурвалжин, P_max, K_G/K_St, гибрид хольц, чулуун тоос)
   ppe     — ХХХ туршилт (EN 149 нэвтрүүлэлт/MPPS, тохирлын тест, EN 397 малгай, EN ISO 20345 гутлын хамар, EN 355 уналтын бүс)
   risk    — эрсдэлийн үнэлгээ (аюул илрүүлэх, 5 × 5 матриц, хяналтын шатлал, эрвээхэй диаграм, PFD, Монте-Карло, LTIFR)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; талбайн орчныг масштабтай диорамаар (K нэгж/м) үзүүлнэ.
   Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр, материал үүсгэхгүй; хэмжилтийн шуугиан — үртэй (seeded) RNG. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GR = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const sci = (v, d = 1) => { if (!Number.isFinite(v) || v <= 0) return v === 0 ? "0" : "—"; const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return e >= -2 && e <= 3 ? nf(v, Math.max(0, d + 1 - e)) : `${m.toFixed(d)}·10${sup(e)}`; };
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (n) => String(n).split("").map((c) => SUP[c] ?? c).join("");
const lg = (v) => Math.log10(Math.max(v, 1e-300));
const dbs = (arr) => 10 * lg(arr.reduce((s, l) => s + (Number.isFinite(l) ? 10 ** (l / 10) : 0), 0));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; const m = new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); if (o.add) m.blending = T.AdditiveBlending; return m; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 10 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// ногоон → шар → улаан (0..1)
const heat = (t) => t < 0.5 ? mix("#16a34a", "#facc15", t * 2) : mix("#facc15", "#dc2626", (t - 0.5) * 2);
// үртэй RNG (mulberry32 + Box–Muller)
function rng(seed) {
  let s = seed >>> 0 || 1, sp = null;
  const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g = () => { if (sp != null) { const v = sp; sp = null; return v; } let a, b, r; do { a = u() * 2 - 1; b = u() * 2 - 1; r = a * a + b * b; } while (r >= 1 || r === 0); const f = Math.sqrt(-2 * Math.log(r) / r); sp = b * f; return a * f; };
  return { u, g, seed(v) { s = v >>> 0 || 1; sp = null; } };
}
// Пуассоны санамсаргүй тоо (жижиг λ — үржвэрийн арга, их λ — хэвийн ойролцоо)
const poisson = (R, lam) => { if (lam > 40) return Math.max(0, Math.round(lam + Math.sqrt(lam) * R.g())); const Lm = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= R.u(); } while (p > Lm); return k - 1; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, under, over})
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
  c.lineWidth = 1; c.strokeStyle = "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [1e-7, 1e-6, 1e-5, 1e-4, 1e-3, 0.01, 0.1, 1, 10, 100, 1000, 1e4].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = "#475569"; c.fillText(o.ylab ? o.ylab(v) : String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = "#475569"; c.fillText(o.xlab ? o.xlab(v) : String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let mv = true; for (const p of s.pts) { if (!Number.isFinite(p[1])) { mv = true; continue; } if (mv) { c.moveTo(sx(p[0]), sy(p[1])); mv = false; } else c.lineTo(sx(p[0]), sy(p[1])); } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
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
// cbars(ctx, x, y, w, h, [{n, v, c}], {yr, lines:[{y,n,c}], fs, yl, lab}) — канвас дээрх баганан график
function cbars(c, x, y, w, h, B, o = {}) {
  const fs = o.fs || 18, l = fs * 3.2, b = fs * 2.4, t = 12, pw = w - l - 10, ph = h - t - b;
  const vals = B.map((q) => q.v).filter(Number.isFinite), ya = o.yr ? o.yr[0] : Math.min(0, ...vals), yb = o.yr ? o.yr[1] : Math.max(1e-9, ...vals, ...(o.lines || []).map((q) => q.y)) * 1.12;
  const sy = (v) => y + t + ph - (clamp(v, ya, yb) - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = "#ffffff"; c.fillRect(x + l, y + t, pw, ph); c.strokeStyle = "#e2e8f0"; c.lineWidth = 1;
  for (const v of ticks(ya, yb, 4)) { c.beginPath(); c.moveTo(x + l, sy(v)); c.lineTo(x + l + pw, sy(v)); c.stroke(); txt(c, o.ylab ? o.ylab(v) : String(v), x + l - 6, sy(v), { f: F(fs * 0.85, 600), c: "#475569", a: "right" }); }
  const bw = pw / Math.max(1, B.length);
  B.forEach((q, i) => { if (!Number.isFinite(q.v)) return; const y0 = sy(Math.max(0, ya)), y1 = sy(q.v); c.fillStyle = q.c || "#2563eb"; c.fillRect(x + l + bw * (i + 0.15), Math.min(y0, y1), bw * 0.7, Math.abs(y0 - y1));
    if (o.lab !== false) txt(c, o.fmt ? o.fmt(q.v) : nf(q.v), x + l + bw * (i + 0.5), Math.min(y0, y1) - 4, { f: F(fs * 0.8, 800), c: "#0f172a", a: "center", b: "bottom", halo: "#fff", hw: 3 });
    txt(c, q.n, x + l + bw * (i + 0.5), y + t + ph + 6, { f: F(fs * 0.78, 700), c: "#334155", a: "center", b: "top" }); });
  for (const ln of o.lines || []) { c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(x + l, sy(ln.y)); c.lineTo(x + l + pw, sy(ln.y)); c.stroke(); c.setLineDash([]); if (ln.n) txt(c, ln.n, x + l + pw - 4, sy(ln.y) - 4, { f: F(fs * 0.8, 800), c: ln.c || "#e11d48", a: "right", b: "bottom", halo: "#fff" }); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(x + l, y + t, pw, ph);
  if (o.yl) { c.translate(x + fs * 0.7, y + t + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs * 0.9, 700), c: "#334155", a: "center" }); }
  c.restore();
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
function arrow(X, len, c = "#dc2626", r = 0.05) {
  const g = new T.Group(), m = X.mat(c, { r: 0.4 });
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, len, 10), m); sh.position.y = len / 2; g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, r * 6, 14), m); hd.position.y = len + r * 3; g.add(hd);
  return g;
}
// man(X, {H, k, shirt, pants, helmet, vest}) — үетэй хүний дүрс (нүүр +z, хөлийн ул y=0). set(pose) — өнцөг (рад):
//   tr — их биеийн урагш нугалалт, tw — мушгилт, sb — хажуу, nk — хүзүү, sh[L,R] — мөрний урагш өргөлт, ab[L,R] — холдуулалт,
//   el[L,R] — тохойн нугалалт, hp[L,R] — гуяны урагш нугалалт, kn[L,R] — өвдөгний нугалалт
function man(X, o = {}) {
  const H = (o.H || 1.75) * (o.k || 2.6), g = new T.Group();
  const skin = o.skin || "#d9a07a", shirt = o.shirt || "#f97316", pants = o.pants || "#1e3a5f", boot = "#1f2937";
  const thigh = 0.245 * H, shin = 0.246 * H, ank = 0.039 * H, trunk = 0.288 * H, ua = 0.186 * H, fa = 0.146 * H, shW = 0.2 * H, hpW = 0.095 * H;
  const limb = (rNear, rFar, len, c) => { const m = X.cyl(rFar, rNear, len, c, { seg: 12, r: 0.75 }); m.rotation.x = Math.PI; return m; };
  const pelvis = new T.Group(); pelvis.position.y = ank + thigh + shin; g.add(pelvis);
  const pb = X.rbox(0.17 * H, 0.09 * H, 0.1 * H, 0.03 * H, pants, { r: 0.8 }); pb.position.y = -0.06 * H; pelvis.add(pb);
  const spine = new T.Group(); pelvis.add(spine);
  const tor = X.rbox(0.19 * H, trunk * 0.92, 0.105 * H, 0.035 * H, shirt, { r: 0.75 }); tor.position.y = 0.0; spine.add(tor);
  if (o.vest !== false) [0.35, 0.6].forEach((f) => { const st = X.box(0.193 * H, 0.012 * H, 0.108 * H, "#e5e7eb", { r: 0.3, m: 0.3 }); st.position.y = trunk * f; spine.add(st); });
  const neck = new T.Group(); neck.position.y = trunk * 0.93; spine.add(neck);
  const nm = X.cyl(0.024 * H, 0.026 * H, 0.05 * H, skin, { seg: 10 }); neck.add(nm);
  const head = X.sphere(0.058 * H, skin, { seg: 18 }); head.scale.set(0.9, 1.08, 0.98); head.position.y = 0.1 * H; neck.add(head);
  let helmet = null;
  if (o.helmet !== false) { helmet = new T.Mesh(new T.SphereGeometry(0.064 * H, 18, 10, 0, TAU, 0, Math.PI / 2), X.mat(o.helmetC || "#facc15", { r: 0.35 })); helmet.position.y = 0.115 * H; neck.add(helmet); const brim = X.cyl(0.075 * H, 0.075 * H, 0.006 * H, o.helmetC || "#facc15", { seg: 20 }); brim.position.y = 0.112 * H; neck.add(brim); }
  const sh = [], el = [], hand = [], hp = [], kn = [], ft = [];
  [-1, 1].forEach((s, i) => {
    const S = new T.Group(); S.position.set(s * shW / 2, trunk * 0.86, 0); spine.add(S); S.add(limb(0.032 * H, 0.026 * H, ua, shirt));
    const E = new T.Group(); E.position.y = -ua; S.add(E); E.add(limb(0.025 * H, 0.02 * H, fa, o.sleeve || skin));
    const Hd = new T.Group(); Hd.position.y = -fa; E.add(Hd); const hm = X.sphere(0.024 * H, o.glove || skin, { seg: 10 }); hm.scale.set(0.8, 1.3, 0.7); hm.position.y = -0.03 * H; Hd.add(hm);
    const P = new T.Group(); P.position.set(s * hpW / 2, -0.04 * H, 0); pelvis.add(P); P.add(limb(0.045 * H, 0.034 * H, thigh, pants));
    const K = new T.Group(); K.position.y = -thigh; P.add(K); K.add(limb(0.033 * H, 0.025 * H, shin, pants));
    const Fo = new T.Group(); Fo.position.y = -shin; K.add(Fo); const fm = X.rbox(0.05 * H, ank, 0.14 * H, 0.012 * H, boot, { r: 0.6 }); fm.position.set(0, -ank, 0.035 * H); Fo.add(fm);
    sh[i] = S; el[i] = E; hand[i] = Hd; hp[i] = P; kn[i] = K; ft[i] = Fo; void hm;
  });
  const M = { g, H, pelvis, spine, neck, head, helmet, sh, el, hand, hp, kn, ft, trunk, ua, fa, thigh, shin, ank, shW, hpW,
    set(p = {}) {
      spine.rotation.set(p.tr || 0, p.tw || 0, p.sb || 0); neck.rotation.x = p.nk || 0;
      for (let i = 0; i < 2; i++) {
        sh[i].rotation.set(-(p.sh?.[i] || 0), 0, (i ? 1 : -1) * (p.ab?.[i] || 0));
        el[i].rotation.x = -(p.el?.[i] || 0);
        hp[i].rotation.x = -(p.hp?.[i] || 0); kn[i].rotation.x = p.kn?.[i] || 0; ft[i].rotation.x = (p.hp?.[i] || 0) - (p.kn?.[i] || 0);
      }
      // хөлийн ул шалан дээр үлдэхээр аарцгийг буулгана
      const a = p.hp?.[0] || 0, b = a - (p.kn?.[0] || 0);
      pelvis.position.y = ank + thigh * Math.cos(a) + shin * Math.cos(b) + (p.dy || 0);
      pelvis.position.z = -(thigh * Math.sin(a) + shin * Math.sin(b)) + (p.dz || 0);
    } };
  M.set({});
  return M;
}
// flame(X) → {g, set(өндөр, радиус), tick(t), light} — анивчих дөл (нэмэгдэх холимог, гэрэлтэй)
function flame(X, o = {}) {
  const g = new T.Group(), geo = new T.ConeGeometry(1, 1, 14, 1, true); geo.translate(0, 0.5, 0);
  const mo = basic(X, { c: o.c1 || "#ff7a1a", op: 0.55, add: true, side: true }), mi = basic(X, { c: o.c2 || "#ffd56b", op: 0.75, add: true, side: true });
  const parts = [[0, 0, 1, 1, mo], [0.35, 0.2, 0.75, 0.8, mo], [-0.3, -0.25, 0.7, 0.75, mo], [0, 0, 0.55, 0.6, mi]].map(([x, z, s, hh, m]) => { const c = new T.Mesh(geo, m); c.userData.b = [x, z, s, hh]; g.add(c); return c; });
  const light = new T.PointLight(X.col(o.lc || "#ff9a3c"), 0, 18, 2); light.position.y = 0.6; g.add(light);
  let H = 0, R = 0; g.visible = false;
  return { g, light, mo, mi, set(h, r) { H = Math.max(0, h); R = Math.max(0, r); g.visible = H > 0.02; light.intensity = clamp(H, 0, 6) * (o.li ?? 0.9); },
    tick(t) { if (!g.visible) return; parts.forEach((c, i) => { const [x, z, s, hh] = c.userData.b, f = 1 + 0.12 * Math.sin(t * (11 + i * 3.7) + i) + 0.07 * Math.sin(t * (23 + i * 5) + i * 2); c.position.set(x * R, 0, z * R); c.scale.set(R * s, Math.max(0.01, H * hh * f), R * s); c.rotation.y = t * (0.7 + i * 0.3); }); light.position.y = H * 0.4; } };
}
// puffs(X, parent, n, {c, op, add, size, life, grow, rate}) — частицын үүл (тоос, утаа, цас, манан): src, vel, spread, wind, buoy-г шууд өөрчилнө
function puffs(X, parent, n, o = {}) {
  const geo = new T.IcosahedronGeometry(1, 1);
  const m = o.add ? basic(X, { c: o.c || "#ffffff", op: o.op ?? 0.5, add: true }) : new T.MeshStandardMaterial({ color: X.col(o.c || "#cbd5e1"), transparent: true, opacity: o.op ?? 0.45, roughness: 1, depthWrite: false });
  const im = new T.InstancedMesh(geo, m, n); im.frustumCulled = false; im.renderOrder = 5; parent.add(im);
  const P = new Float32Array(n * 8), m4 = new T.Matrix4(); for (let i = 0; i < n; i++) P[i * 8 + 7] = 0;
  let acc = 0, idx = 0;
  const S = { im, mat: m, rate: 0, max: o.max || 40, src: o.src || [0, 0, 0], box: o.box || [0.1, 0.1, 0.1], vel: o.vel || [0, 1, 0], spread: o.spread ?? 0.3, wind: o.wind || [0, 0, 0], drag: o.drag ?? 1.2, buoy: o.buoy ?? 0, size: o.size || 0.15, grow: o.grow ?? 2, life: o.life || 2, floor: o.floor ?? -1e9,
    set(r) { S.rate = clamp(r, 0, 1); }, clear() { for (let i = 0; i < n; i++) P[i * 8 + 7] = 0; },
    upd(dt) {
      acc += S.rate * S.max * dt;
      while (acc >= 1) { acc -= 1; const k = idx * 8; idx = (idx + 1) % n;
        P[k] = S.src[0] + (Math.random() - 0.5) * S.box[0]; P[k + 1] = S.src[1] + (Math.random() - 0.5) * S.box[1]; P[k + 2] = S.src[2] + (Math.random() - 0.5) * S.box[2];
        P[k + 3] = S.vel[0] + (Math.random() - 0.5) * S.spread * 2; P[k + 4] = S.vel[1] + (Math.random() - 0.5) * S.spread * 2; P[k + 5] = S.vel[2] + (Math.random() - 0.5) * S.spread * 2; P[k + 6] = 0; P[k + 7] = S.life * (0.6 + Math.random() * 0.6); }
      for (let i = 0; i < n; i++) { const k = i * 8; if (P[k + 7] <= 0 || P[k + 6] >= P[k + 7]) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); continue; }
        P[k + 6] += dt; const a = Math.min(1, S.drag * dt);
        P[k + 3] += (S.wind[0] - P[k + 3]) * a; P[k + 4] += (S.wind[1] - P[k + 4]) * a + S.buoy * dt; P[k + 5] += (S.wind[2] - P[k + 5]) * a;
        P[k] += P[k + 3] * dt; P[k + 1] = Math.max(S.floor, P[k + 1] + P[k + 4] * dt); P[k + 2] += P[k + 5] * dt;
        const u = P[k + 6] / P[k + 7], sc = S.size * (1 + S.grow * u) * Math.min(1, (1 - u) * 3) * Math.min(1, u * 8 + 0.2);
        m4.makeScale(sc, sc, sc); m4.setPosition(P[k], P[k + 1], P[k + 2]); im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true;
    } };
  S.upd(0); return S;
}
// жижиг дэлгэцтэй хэмжих багаж (гар багаж): {g, scr}
function meter(X, w, h, d, c, sc) {
  const g = new T.Group(); g.add(X.rbox(w, h, d, Math.min(w, h, d) * 0.25, c || "#1f2937", { r: 0.5 }));
  const s = X.screen(w * 0.78, h * 0.42, { px: sc?.px || 256, bg: sc?.bg || "#0b1f17", fg: sc?.fg || "#86efac" }); s.mesh.position.set(0, h * 0.68, d / 2 + 0.006); g.add(s.mesh);
  return { g, scr: s };
}
const setS = (s, v) => { const k = JSON.stringify(v); if (s._k !== k) { s._k = k; s.set(v); } };

const OH = {};

/* ======================= climate — Бичил цаг уур, гэрэлтүүлэг ======================= */
OH.climate = (X) => {
  const K = 2.6, RN = rng(7331), PB = 870; // нэгж/м; Улаанбаатарын агаарын даралт ≈ 870 гПа
  const WP = {
    smelt: { n: "Хайлуулах/дулааны цех", Ta: 34, RH: 35, rad: 650, v: 0.4, sun: false, work: "heavy", cloth: "cover", out: false, hm: 9, fac: 1.05, Er: 200, Uo: 0.4, occ: [0.15, 0.85, 0.05, 0.75, 2.2], ctl: "Дулааны дэлгэц + агаар үлээгч сэнс" },
    sumpit: { n: "Зуны ил уурхайн талбай (нарны цацраг)", Ta: 32, RH: 25, rad: 0, v: 2.5, sun: true, work: "mod", cloth: "normal", out: true, hm: 12, fac: 1.0, Er: 20, Uo: 0.25, occ: null, ctl: "Сүүдрэвч (нарны цацрагийг хаах), ундны ус" },
    winpit: { n: "Өвлийн ил уурхай (−35 °C, салхитай)", Ta: -35, RH: 70, rad: 0, v: 7, sun: false, work: "mod", cloth: "winter", out: true, hm: 12, fac: 0.7, Er: 20, Uo: 0.25, occ: null, ctl: "Салхины хаалт + халаалттай дулаацах байр" },
    shop: { n: "Механик засварын цех", Ta: 22, RH: 40, rad: 80, v: 0.3, sun: false, work: "mod", cloth: "cover", out: false, hm: 6, fac: 0.82, Er: 300, Uo: 0.6, occ: [1.5, 2.7, 0.08, 0.5, 1.3], ctl: "Нэмэлт 2 гэрэлтүүлэгч" },
    conv: { n: "Конвейерийн галерей", Ta: 8, RH: 55, rad: 0, v: 1.5, sun: false, work: "mod", cloth: "normal", out: false, hm: 3, fac: 1.3, Er: 50, Uo: 0.4, occ: [0, 3, 0.08, 0.42, 1.1], ctl: "Нэмэлт 2 гэрэлтүүлэгч" },
    office: { n: "Оффис", Ta: 23, RH: 40, rad: 0, v: 0.1, sun: false, work: "light", cloth: "normal", out: false, hm: 2.8, fac: 1.12, Er: 500, Uo: 0.6, occ: [2.3, 2.9, 0.05, 0.45, 1.9], ctl: "Ажлын байрны гэрэл нэмэх" },
  };
  const WL = { light: { n: "Хөнгөн (≤ 235 Вт)", L: 30, L0: 30, d: 2 }, mod: { n: "Дунд (≤ 360 Вт)", L: 28, L0: 28, d: 2 }, heavy: { n: "Хүнд (≤ 465 Вт)", L: 26, L0: 25, d: 3 }, vheavy: { n: "Маш хүнд (> 465 Вт)", L: 25, L0: 23, d: 3 } };
  const CL = { normal: ["Энгийн ажлын хувцас", 0], cover: ["Комбинзон", 0], imperm: ["Уур нэвтрүүлдэггүй (химийн хамгаалалтын)", 11], winter: ["Өвлийн давхар хувцас", 3] };
  const GRIDS = { g33: [3, 3], g44: [4, 4], g56: [6, 5] };
  const AW = 3, AD = 2, AX0 = -0.6, AZ0 = -2.6, ux = (x) => AX0 + x * K, uz = (z) => AZ0 + z * K;
  const LAMPS = [[0.5, 0.5], [1.5, 0.5], [2.5, 0.5], [0.5, 1.5], [1.5, 1.5], [2.5, 1.5]], EXTRA = [[1.0, 1.0], [2.0, 1.0]];
  const wp = () => WP[X.p.wp] || WP.shop;
  const es = (t) => 6.112 * Math.exp(17.62 * t / (243.12 + t));
  function wetBulb(Ta, RH) { const e = es(Ta) * RH / 100; let a = Ta - 45, b = Ta; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (es(m) - 0.000662 * PB * (Ta - m) - e > 0) b = m; else a = m; } return (a + b) / 2; }
  function globeT(Ta, Tr, v) { const vv = Math.max(0.1, v), f = (tg) => Math.pow(Math.max(1, Math.pow(tg + 273, 4) + 2.5e8 * Math.pow(vv, 0.6) * (tg - Ta)), 0.25) - 273 - Tr; let a = Math.min(Ta, Tr) - 2, b = Math.max(Ta, Tr) + 2; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return (a + b) / 2; }
  // ээлжийн tm (мин) үеийн тэнцвэрийн нөхцөл
  let ctl = false;
  function env(tm) {
    const w = wp(), u = clamp(tm / 480, 0, 1);
    let Ta = +X.p.Ta, rad = +X.p.rad, v = +X.p.v, sunF = 0;
    if (w.out) { Ta += 2.5 * (Math.sin(Math.PI * u) - 0.5); sunF = X.p.sun ? 0.45 + 0.55 * Math.sin(Math.PI * u) : 0; }
    if (X.p.wp === "smelt") rad *= 1 + 0.55 * Math.exp(-(((tm % 120) - 60) ** 2) / 260); // ваннаас цутгах үе
    if (ctl) { if (X.p.wp === "smelt") { rad *= 0.25; v = Math.max(v, 2.0); } if (X.p.wp === "sumpit") sunF *= 0.15; if (X.p.wp === "winpit") v *= 0.35; }
    const radE = rad + sunF * 650, Tr = Math.pow(Math.pow(Ta + 273, 4) + 0.25 * radE / 5.67e-8, 0.25) - 273;
    const Tw = wetBulb(Ta, +X.p.RH), Tg = globeT(Ta, Tr, v);
    const Tnw = Tw + 0.08 * (Tg - Ta) + 0.1 * Math.max(0, 1 - v) * (Ta - Tw);
    const wb = sunF > 0 ? 0.7 * Tnw + 0.2 * Tg + 0.1 * Ta : 0.7 * Tnw + 0.3 * Tg;
    return { Ta, Tw, Tnw, Tg, Tr, v, RH: +X.p.RH, wb, sunF, rad: radE };
  }
  const wct = (Ta, v) => { const V = v * 3.6 * 1.5; return V > 4.8 && Ta <= 10 ? 13.12 + 0.6215 * Ta - 11.37 * V ** 0.16 + 0.3965 * Ta * V ** 0.16 : Ta; };
  const frost = (w) => w >= -27 ? ["бага эрсдэл", "> 30 мин", "#16a34a"] : w >= -40 ? ["хөлдөх эрсдэл", "10–30 мин", "#f59e0b"] : w >= -55 ? ["өндөр эрсдэл", "5–10 мин", "#ea580c"] : ["маш өндөр", "< 2 мин", "#dc2626"];
  const warm = (w) => w > -24 ? "Хэвийн завсарлага (4 ц-т 1)" : w > -32 ? "75 мин ажил / 10 мин дулаацах" : w > -39 ? "55 мин / 10 мин" : w > -43 ? "40 мин / 10 мин" : "Зөвхөн яаралтай ажил";
  function limit() { const W = WL[X.p.work] || WL.mod, v = +X.p.v, base = v < 0.5 ? W.L0 : W.L; return X.p.accl ? base : base - W.d; }
  const cav = () => (CL[X.p.cloth] || CL.normal)[1];
  const regime = (d) => d <= 0 ? ["Тасралтгүй ажил (100 %)", "#16a34a"] : d <= 1 ? ["75 % ажил / 25 % амралт (45/15 мин)", "#ca8a04"] : d <= 2 ? ["50 % / 50 % (30/30 мин)", "#ea580c"] : d <= 3 ? ["25 % / 75 % (15/45 мин)", "#dc2626"] : ["Ажлыг зогсоох — инженерийн арга хэмжээ", "#991b1b"];

  /* ---- гэрэлтүүлэг: цэг-цэгийн арга (I·cos³θ/h²) + сүүдэр + ойлт ---- */
  function blocked(o, px, py, pz, lx, ly, lz) {
    let t0 = 0, t1 = 1; const P = [px, py, pz], D = [lx - px, ly - py, lz - pz], lo = [o[0], 0, o[2]], hi = [o[1], o[4], o[3]];
    for (let a = 0; a < 3; a++) { if (Math.abs(D[a]) < 1e-9) { if (P[a] < lo[a] || P[a] > hi[a]) return false; continue; } let ta = (lo[a] - P[a]) / D[a], tb = (hi[a] - P[a]) / D[a]; if (ta > tb) { const q = ta; ta = tb; tb = q; } t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return false; }
    return true;
  }
  function luxRaw(key, nx, nz, hw, extra) {
    const w = WP[key], lamps = w.out ? [[-6, 1]] : LAMPS.concat(extra ? EXTRA : []), E = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * AW / nx, z = (j + 0.5) * AD / nz; let s = 0;
      for (const [lx, lz] of lamps) { const h = w.hm - hw, dx = lx - x, dz = lz - z, d2 = dx * dx + dz * dz + h * h, ct = h / Math.sqrt(d2); let e = (w.out ? 1 : Math.pow(ct, 1.5)) * ct / d2; if (w.occ && blocked(w.occ, x, hw, z, lx, w.hm, lz)) e *= 0.12; s += e; }
      E.push(s);
    }
    return E;
  }
  const I0c = {};
  const I0 = (key) => I0c[key] ??= (() => { const E = luxRaw(key, 10, 8, 0.8, false), a = E.reduce((s, v) => s + v, 0) / E.length; return WP[key].fac * WP[key].Er / a; })();
  let LX = null;
  function luxCalc() {
    const w = wp(), [nx, nz] = GRIDS[X.p.grid] || GRIDS.g44, raw = luxRaw(X.p.wp, nx, nz, +X.p.hgt, ctl && !w.out), f = +X.p.lum / 100, i0 = I0(X.p.wp);
    const day = w.out && X.p.sun ? (X.p.wp === "sumpit" ? 60000 : 12000) : 0, avgD = raw.reduce((s, v) => s + v, 0) / raw.length;
    const E = raw.map((e) => i0 * f * (e + 0.1 * avgD) + day);
    const avg = E.reduce((s, v) => s + v, 0) / E.length, mn = Math.min(...E);
    const p = 0.2 * 5 ** lg(AW); LX = { nx, nz, E, avg, mn, mx: Math.max(...E), Uo: mn / Math.max(avg, 1e-9), p, rx: Math.ceil(AW / p), rz: Math.ceil(AD / p) };
  }
  let meas = []; // торын хэмжилт: {i, E}

  /* ---- 3D: цех / ил уурхайн талбай ---- */
  const indoor = new T.Group(), outdoor = new T.Group(); X.add(indoor); X.add(outdoor);
  const floor = X.box(15.6, 0.06, 6.8, "#9ca3af", { r: 0.9 }); X.add(floor, 0, 0, 0);
  const wall = X.box(15.6, 7.4, 0.2, "#cbd5e1", { r: 0.85 }); wall.position.set(0, 0, -3.35); indoor.add(wall);
  const win = X.box(3.2, 1.6, 0.05, "#93c5fd", { r: 0.1, m: 0.2 }); win.position.set(-3.6, 4.6, -3.23); indoor.add(win);
  for (let i = 0; i < 4; i++) { const tr = X.box(15.4, 0.14, 0.14, "#64748b", { m: 0.6 }); tr.position.set(0, 7.0, -2.6 + i * 1.75); indoor.add(tr); }
  // зуух (дулааны эх үүсвэр)
  const furn = new T.Group(); furn.position.set(-6.3, 0, -1.6); indoor.add(furn);
  furn.add(X.rbox(2.4, 3.6, 2.4, 0.12, "#57534e", { r: 0.8 }));
  const glowM = own(X, "#3f1d0b", { e: "#ff5a1f", ei: 1.5, r: 0.6 }); const mouth = new T.Mesh(new T.PlaneGeometry(1.1, 0.9), glowM); mouth.position.set(1.21, 1.4, 0); mouth.rotation.y = Math.PI / 2; furn.add(mouth);
  const chim = X.cyl(0.35, 0.4, 3.4, "#44403c", { m: 0.3 }); chim.position.set(-0.4, 3.6, -0.4); furn.add(chim);
  const fl = new T.PointLight(X.col("#ff7a2e"), 1.5, 10, 2); fl.position.set(-5.0, 1.5, -1.6); indoor.add(fl);
  X.tag(furn, "Дулааны эх үүсвэр (хайлуулах зуух) — цацрагийн урсгал → бөмбөлөг термометр");
  const shield = X.box(0.08, 3.2, 2.6, "#cbd5e1", { m: 0.85, r: 0.25 }); shield.position.set(-4.6, 0, -1.4); indoor.add(shield); shield.visible = false;
  const fan = new T.Group(); fan.position.set(-3.6, 0, -2.6); indoor.add(fan); fan.visible = false;
  { const p = X.cyl(0.06, 0.06, 2.6, "#334155", { m: 0.6 }); fan.add(p); const hub = new T.Group(); hub.position.set(0, 2.7, 0.15); fan.add(hub); const ring = new T.Mesh(new T.TorusGeometry(0.75, 0.04, 6, 28), X.mat("#475569", { m: 0.6 })); ring.position.copy(hub.position); fan.add(ring);
    for (let i = 0; i < 4; i++) { const b = X.box(0.22, 0.65, 0.03, "#94a3b8", { m: 0.5 }); b.geometry.translate(0, 0.0, 0); b.rotation.z = i * Math.PI / 2; b.position.set(0, 0, 0); const q = new T.Group(); q.rotation.z = i * Math.PI / 2; q.add(b); hub.add(q); }
    fan.userData.hub = hub; }
  // ажлын талбай: машин (сүүдэр үүсгэгч)
  const occG = {}, mkOcc = (key, f) => { const [x0, x1, z0, z1, h] = WP[key].occ, g = new T.Group(); g.position.set(ux((x0 + x1) / 2), 0, uz((z0 + z1) / 2)); indoor.add(g); f(g, (x1 - x0) * K, h * K, (z1 - z0) * K); occG[key] = g; };
  mkOcc("smelt", (g, w, h) => { const r = w / 2; const lad = X.cyl(r * 0.95, r * 0.8, h * 0.8, "#3f3f46", { m: 0.6, r: 0.5 }); g.add(lad); const top = new T.Mesh(new T.CircleGeometry(r * 0.85, 24), own(X, "#7c2d12", { e: "#ff7a1a", ei: 1.6 })); top.rotation.x = -Math.PI / 2; top.position.y = h * 0.8 + 0.01; g.add(top); [-1, 1].forEach((s) => { const tr = X.cyl(0.12, 0.12, 0.5, "#52525b", { m: 0.6 }); tr.rotation.z = Math.PI / 2; tr.position.set(s * (r + 0.1), h * 0.6, 0); g.add(tr); }); const bail = new T.Mesh(new T.TorusGeometry(r + 0.2, 0.07, 6, 24, Math.PI), X.mat("#52525b", { m: 0.6 })); bail.position.y = h * 0.6; g.add(bail); X.tag(g, "Хайлмалын шанага (сүүдэр үүсгэнэ, цацраг ялгаруулна)"); });
  mkOcc("shop", (g, w, h, d) => { const bed = X.box(w, h * 0.6, d * 0.7, "#2563eb", { r: 0.5, m: 0.2 }); g.add(bed); const hs = X.box(w * 0.25, h * 0.4, d, "#1d4ed8", { r: 0.5 }); hs.position.set(-w * 0.37, h * 0.6, 0); g.add(hs); const ch = X.cyl(0.3, 0.3, 0.3, "#cbd5e1", { m: 0.8 }); ch.rotation.z = Math.PI / 2; ch.position.set(-w * 0.2, h * 0.78, 0); g.add(ch); const ts = X.box(w * 0.15, h * 0.3, d * 0.6, "#1e40af"); ts.position.set(w * 0.38, h * 0.6, 0); g.add(ts); X.tag(g, "Токарийн машин (сүүдэр үүсгэгч)"); });
  mkOcc("conv", (g, w, h, d) => { const fr = X.box(w, 0.12, d, "#475569", { m: 0.5 }); fr.position.y = h * 0.85; g.add(fr); const belt = X.box(w, 0.06, d * 0.8, "#111827", { r: 0.9 }); belt.position.y = h * 0.85 + 0.12; g.add(belt); for (let i = 0; i < 6; i++) { const lg2 = X.box(0.1, h * 0.85, d * 0.9, "#64748b", { m: 0.5 }); lg2.position.x = -w / 2 + 0.3 + i * (w - 0.6) / 5; g.add(lg2); } const ore = X.box(w * 0.95, 0.18, d * 0.5, "#57534e", { r: 1 }); ore.position.y = h * 0.85 + 0.18; g.add(ore); X.tag(g, "Туузан конвейер (сүүдэр үүсгэгч)"); });
  mkOcc("office", (g, w, h, d) => { g.add(X.box(w, h, d, "#94a3b8", { r: 0.6 })); for (let i = 0; i < 4; i++) { const dr = X.box(w * 0.9, 0.04, 0.02, "#475569"); dr.position.set(0, h * (0.2 + i * 0.22), d / 2 + 0.01); g.add(dr); } X.tag(g, "Баримтын шүүгээ (сүүдэр үүсгэгч)"); });
  // гэрэлтүүлэгчид
  const lampM = own(X, "#f8fafc", { e: "#fff7d6", ei: 1.0, r: 0.4 }), lamps = [];
  LAMPS.concat(EXTRA).forEach(([x, z], i) => { const lg2 = new T.Group(); lg2.position.set(ux(x), 6.4, uz(z)); indoor.add(lg2); const hs = X.cyl(0.42, 0.18, 0.32, "#475569", { m: 0.6, r: 0.35 }); hs.rotation.x = Math.PI; hs.position.y = 0.32; lg2.add(hs); const pnl = new T.Mesh(new T.CircleGeometry(0.4, 24), lampM); pnl.rotation.x = Math.PI / 2; pnl.position.y = 0.0; lg2.add(pnl); const ch = X.cyl(0.015, 0.015, 0.6, "#64748b"); ch.position.y = 0.32; lg2.add(ch); lamps.push(lg2); if (i >= 6) lg2.visible = false; });
  const tower = new T.Group(); tower.position.set(-7.0, 0, -2.6); outdoor.add(tower);
  { const m = X.cyl(0.09, 0.14, 7.6, "#9ca3af", { m: 0.6 }); tower.add(m); const hd = X.box(1.4, 0.5, 0.3, "#334155"); hd.position.y = 7.6; tower.add(hd); const ln = new T.Mesh(new T.PlaneGeometry(1.2, 0.35), lampM); ln.position.set(0, 7.85, 0.16); tower.add(ln); }
  const roomL = new T.PointLight(X.col("#fff4dc"), 0.6, 22, 2); roomL.position.set(3.2, 6.0, 0); X.g.add(roomL);
  // ил уурхайн тавцан, салхины уут, нар
  [[-4.2, 1.4, -3.0, 15.6, 2.0], [-1.0, 2.8, -3.25, 15.6, 1.0]].forEach(([, h, z, w, d], i) => { const b = X.box(w, h, d, i ? "#a8865f" : "#b08d63", { r: 0.95 }); b.position.set(0, 0, z); outdoor.add(b); });
  const sock = new T.Group(); sock.position.set(5.8, 0, -2.2); outdoor.add(sock);
  { sock.add(X.cyl(0.05, 0.06, 4.2, "#e5e7eb", { m: 0.4 })); const piv = new T.Group(); piv.position.y = 4.1; sock.add(piv); const cg = new T.ConeGeometry(0.28, 1.6, 16, 1, true); cg.rotateZ(Math.PI / 2); cg.translate(0.8, 0, 0); const cone = new T.Mesh(cg, X.mat("#f97316", { side: 2, r: 0.7 })); piv.add(cone); sock.userData.piv = piv; }
  const sun = X.sphere(0.9, "#fde68a", { e: "#fbbf24", ei: 2.2 }); sun.position.set(-6.5, 9.5, -6); outdoor.add(sun);
  const snow = puffs(X, outdoor, 220, { c: "#ffffff", op: 0.9, size: 0.05, grow: 0.2, life: 3.0, max: 90, src: [-2, 6, 0], box: [16, 1, 6.5], vel: [0, -1.4, 0], spread: 0.3, drag: 1.5, floor: 0.05 });
  const wk = man(X, { k: K, shirt: "#ea580c", pants: "#1e293b" }); wk.g.position.set(4.6, 0, 1.6); wk.g.rotation.y = -0.5; outdoor.add(wk.g); wk.set({ sh: [0.3, 0.5], el: [0.6, 0.9] });
  const wkL = X.label("", wk.head); X.tag(wk.g, "Ажилтан: ил арьс (нүүр) — хөлдөх эрсдэл WCT-ээр");
  // ажлын ширээ (дотор)
  const desk = X.rbox(2.6, 2.0, 1.2, 0.05, "#a16207", { r: 0.7 }); desk.position.set(-2.0, 0, -2.5); indoor.add(desk);

  /* ---- багажууд: WBGT, психрометр, анемометр, люксметр ---- */
  const trip = new T.Group(); trip.position.set(-3.4, 0, 1.0); X.g.add(trip);
  const hh = 1.1 * K;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; trip.add(seg(rod(X, 0.035, "#374151", { m: 0.6 }), Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75, 0, hh - 0.6, 0)); }
  const mast = X.cyl(0.045, 0.045, 0.8, "#4b5563", { m: 0.6 }); mast.position.y = hh - 0.6; trip.add(mast);
  const head = new T.Group(); head.position.y = hh + 0.2; trip.add(head);
  const arm = X.box(1.7, 0.08, 0.1, "#334155", { m: 0.5 }); arm.position.y = -0.04; head.add(arm);
  const globe = X.sphere(0.195, "#0b0b0b", { r: 0.9, seg: 24 }); globe.position.set(-0.68, 0.3, 0); head.add(globe); X.tag(globe, "Хар бөмбөлөг термометр Ø150 мм (T_g) — τ ≈ 6–8 мин");
  const gst = X.cyl(0.02, 0.02, 0.12, "#9ca3af"); gst.position.set(-0.68, 0, 0); head.add(gst);
  const wick = X.cyl(0.035, 0.035, 0.42, "#f8fafc", { r: 0.95 }); wick.position.set(0, 0.06, 0); head.add(wick); X.tag(wick, "Байгалийн нойтон термометр (нэрмэл устай хөвөн уут) — T_nw");
  const resv = X.cyl(0.09, 0.09, 0.16, X.glass(), {}); resv.position.set(0, 0.0, 0.12); head.add(resv);
  const shd = new T.Group(); shd.position.set(0.66, 0.06, 0); head.add(shd);
  for (let i = 0; i < 5; i++) { const d = X.cyl(0.17 - i * 0.012, 0.17 - i * 0.012, 0.03, "#f1f5f9", { r: 0.4 }); d.position.y = i * 0.075; shd.add(d); }
  X.tag(shd, "Хуурай термометр (цацрагийн хамгаалалттай) — T_a");
  const unit = meter(X, 0.9, 0.62, 0.22, "#1f2937", { px: 320 }); unit.g.position.set(0, 0.9 * K * 0.2 + 1.2, 0.0); unit.g.position.set(0.0, hh - 1.1, 0.12); trip.add(unit.g);
  const anem = new T.Group(); anem.position.set(-1.6, 0, 2.2); X.g.add(anem);
  anem.add(seg(rod(X, 0.03, "#374151"), 0, 0, 0, 0, 3.0, 0));
  const vane = new T.Group(); vane.position.set(0, 3.1, 0.1); anem.add(vane);
  const ring = new T.Mesh(new T.TorusGeometry(0.28, 0.035, 8, 28), X.mat("#334155", { m: 0.5 })); vane.add(ring);
  const rot = new T.Group(); vane.add(rot); for (let i = 0; i < 6; i++) { const b = X.box(0.08, 0.24, 0.015, "#cbd5e1", { m: 0.6 }); const q = new T.Group(); q.rotation.z = i / 6 * TAU; b.position.y = 0.02; b.rotation.y = 0.5; q.add(b); rot.add(q); }
  const anS = meter(X, 0.5, 0.75, 0.16, "#0f766e", { px: 200 }); anS.g.position.set(0.45, 2.3, 0); anem.add(anS.g);
  X.tag(anem, "Далбаат анемометр (v, м/с)");
  const psy = new T.Group(); psy.position.set(-2.1, 2.1, -2.5); indoor.add(psy);
  [-0.12, 0.12].forEach((x, i) => { const t = X.cyl(0.05, 0.05, 0.9, i ? "#e2e8f0" : "#f8fafc", { m: 0.5 }); t.position.set(x, 0, 0); psy.add(t); });
  const pfan = X.cyl(0.16, 0.16, 0.3, "#475569", { m: 0.4 }); pfan.position.y = 0.9; psy.add(pfan);
  X.tag(psy, "Аспирацийн психрометр (Ассман): T_a ба T_w → RH");
  const lux = new T.Group(); X.add(lux);
  const lst = X.cyl(0.025, 0.025, 1, "#64748b", { m: 0.6 }); lux.add(lst);
  const lhead = X.cyl(0.14, 0.16, 0.08, "#111827"); lux.add(lhead); const dome = new T.Mesh(new T.SphereGeometry(0.11, 18, 8, 0, TAU, 0, Math.PI / 2), X.mat("#f8fafc", { r: 0.2 })); lux.add(dome);
  X.tag(lux, "Люксметрийн мэдрэгч (косинусын засвартай) — торын цэгээр шилжүүлнэ");
  const luxU = meter(X, 0.55, 0.85, 0.16, "#facc15", { px: 200, bg: "#111827", fg: "#fde68a" }); luxU.g.position.set(-0.9, 0, 3.0); luxU.g.rotation.x = -0.5; X.g.add(luxU.g);
  // шалан дээрх торын зураг (гэрэлтүүлгийн heat-map)
  const [gcv, gc] = canvas(384, 256), gtex = ctex(gcv);
  const gridP = new T.Mesh(new T.PlaneGeometry(AW * K, AD * K), new T.MeshBasicMaterial({ map: gtex, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }));
  gridP.rotation.x = -Math.PI / 2; gridP.position.set(AX0 + AW * K / 2, 0.075, AZ0 + AD * K / 2); gridP.renderOrder = 2; X.g.add(gridP);
  // самбар
  const bd = board(X, 6.0, 3.1, { y: 2.55, px: 1024 }); X.add(bd.g, 3.6, 0, -3.05);

  /* ---- төлөв ---- */
  let placed = false, tm = 0, ffw = 0, S = { ta: 20, tnw: 20, tg: 20 }, li = 0, plotT = 0, res = null, dirty = true;
  const ga = gate(6);
  const stab = () => { const e = env(tm); return Math.abs(e.Tg - S.tg) < 0.3 && Math.abs(e.Tnw - S.tnw) < 0.3 && Math.abs(e.Ta - S.ta) < 0.3; };
  const wbS = () => { const e = env(tm); return e.sunF > 0 ? 0.7 * S.tnw + 0.2 * S.tg + 0.1 * S.ta : 0.7 * S.tnw + 0.3 * S.tg; };
  const cold = () => +X.p.Ta < 10;
  function chartSet() {
    const lim = limit() - cav();
    if (cold()) X.chartCfg({ x: "Цаг (ээлжийн эхнээс), ц", y: "WCT, °C", type: "line", xr: [0, 8], yr: null, series: [{ n: "WCT (хэмжилт)", c: "#2563eb" }, { n: "T_a", c: "#94a3b8" }], lines: [{ y: -27, n: "−27 °C: 10–30 мин", c: "#f59e0b" }, { y: -40, n: "−40 °C: 5–10 мин", c: "#dc2626" }] });
    else X.chartCfg({ x: "Цаг (ээлжийн эхнээс), ц", y: "WBGT, °C", type: "line", xr: [0, 8], yr: null, series: [{ n: "WBGT (мэдрэгч, хоцрогдолтой)", c: "#2563eb" }, { n: "WBGT (тогтворжсон)", c: "#94a3b8" }], lines: [{ y: +lim.toFixed(1), n: `Хязгаар ${lim.toFixed(1)} °C`, c: "#dc2626" }, { y: +(lim + 3).toFixed(1), n: "+3 °C — зогсоох", c: "#7f1d1d" }] });
  }
  function drawGrid() {
    const c = gc, W = 384, H = 256; c.clearRect(0, 0, W, H); if (!LX) return;
    const { nx, nz, E } = LX, cw = W / nx, ch = H / nz, ref = wp().Er;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, m = meas.find((q) => q.i === k), v = m ? m.E : E[k];
      c.fillStyle = heat(1 - clamp(v / (ref * 1.5), 0, 1)); c.globalAlpha = m ? 0.85 : 0.35; c.fillRect(i * cw + 1, j * ch + 1, cw - 2, ch - 2); c.globalAlpha = 1;
      txt(c, m ? nf(v, v < 100 ? 1 : 0) : "·", i * cw + cw / 2, j * ch + ch / 2, { f: F(m ? 22 : 30, 800), c: "#0f172a", a: "center", halo: "#fff", hw: 3 }); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.strokeRect(1, 1, W - 2, H - 2); gtex.needsUpdate = true;
  }
  function drawBoard() {
    const e = env(tm), w = wp();
    bd.scr.set((c, W, H) => {
      txt(c, "Салхины хүйтрэлийн температур WCT (JAG/TI)", 20, 28, { f: F(24, 800) });
      const Ts = [0, -10, -20, -30, -40], cols = ["#0ea5e9", "#2563eb", "#7c3aed", "#db2777", "#dc2626"], S2 = Ts.map((t, i) => ({ pts: Array.from({ length: 23 }, (_, k) => { const V = 5 + k * 2.5; return [V, 13.12 + 0.6215 * t - 11.37 * V ** 0.16 + 0.3965 * t * V ** 0.16]; }), c: cols[i], w: 2.5 }));
      const V0 = e.v * 3.6 * 1.5, W0 = wct(e.Ta, e.v);
      gplot(c, 4, 44, 500, H - 48, S2, { xr: [5, 60], yr: [-75, 5], xl: "Салхи V (10 м), км/ц", yl: "WCT, °C", fs: 17,
        under: (sx, sy, X0, Y0, pw) => { [[-27, -40, "#fde68a"], [-40, -55, "#fdba74"], [-55, -75, "#fca5a5"]].forEach(([a, b, cc]) => { c.fillStyle = cc; c.globalAlpha = 0.45; c.fillRect(X0, sy(a), pw, sy(b) - sy(a)); c.globalAlpha = 1; }); },
        over: (sx, sy) => { Ts.forEach((t, i) => txt(c, `${t} °C`, sx(58), sy(13.12 + 0.6215 * t - 11.37 * 58 ** 0.16 + 0.3965 * t * 58 ** 0.16) - 10, { f: F(15, 800), c: cols[i], a: "right", halo: "#fff" }));
          if (e.Ta <= 10 && V0 > 4.8) { c.fillStyle = "#0f172a"; c.beginPath(); c.arc(sx(clamp(V0, 5, 60)), sy(clamp(W0, -75, 5)), 8, 0, TAU); c.fill(); txt(c, `${W0.toFixed(0)} °C`, sx(clamp(V0, 5, 60)) + 10, sy(clamp(W0, -75, 5)) - 14, { f: F(18, 800), halo: "#fff" }); }
          txt(c, "10–30 мин", sx(7), sy(-33), { f: F(14, 700), c: "#92400e" }); txt(c, "5–10 мин", sx(7), sy(-47), { f: F(14, 700), c: "#9a3412" }); txt(c, "< 2 мин", sx(7), sy(-63), { f: F(14, 700), c: "#991b1b" }); } });
      const x0 = 520; txt(c, `Гэрэлтүүлэг: E_норм = ${w.Er} лк, U₀ ≥ ${w.Uo}`, x0, 28, { f: F(22, 800) });
      if (LX) { const { nx, nz, E } = LX, gw = 300, gh = 200, cw = gw / nx, chh = gh / nz;
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, m = meas.find((q) => q.i === k), v = m ? m.E : E[k]; c.fillStyle = heat(1 - clamp(v / (w.Er * 1.5), 0, 1)); c.globalAlpha = m ? 1 : 0.4; c.fillRect(x0 + i * cw, 50 + j * chh, cw - 2, chh - 2); c.globalAlpha = 1; if (m) txt(c, nf(v, v < 100 ? 1 : 0), x0 + i * cw + cw / 2, 50 + j * chh + chh / 2, { f: F(15, 800), a: "center", halo: "#fff", hw: 3 }); }
        const ms = meas.map((q) => q.E), ea = ms.length ? ms.reduce((s, v) => s + v, 0) / ms.length : null, em = ms.length ? Math.min(...ms) : null;
        cbars(c, x0 + 300, 44, 200, 216, [{ n: "E_avg", v: ea ?? NaN, c: ea != null && ea >= w.Er ? "#16a34a" : "#dc2626" }, { n: "E_min", v: em ?? NaN, c: "#64748b" }], { fs: 15, lines: [{ y: w.Er, n: "норм", c: "#0f172a" }], yr: [0, Math.max(w.Er * 1.6, ea || 0, LX.mx) * 1.05] });
        txt(c, `Тор ${nx}×${nz} (EN 12464-1: p = 0.2·5^lg d = ${LX.p.toFixed(2)} м → ≥ ${LX.rx}×${LX.rz})`, x0, 274, { f: F(15, 700), c: "#475569" });
        txt(c, `Хэмжсэн ${meas.length}/${nx * nz}: E_avg ${ea != null ? ea.toFixed(0) : "—"} лк · U₀ ${ea ? (em / ea).toFixed(2) : "—"}`, x0, 300, { f: F(17, 800), c: "#0f172a" }); }
    });
  }
  function place3D() {
    const w = wp(), out = w.out; indoor.visible = !out; outdoor.visible = out;
    floor.material = X.mat(out ? (X.p.wp === "winpit" ? "#e2e8f0" : "#b08d63") : "#9ca3af", { r: 0.9 });
    for (const [k2, g] of Object.entries(occG)) g.visible = !out && k2 === X.p.wp;
    const f = +X.p.lum / 100; lampM.emissiveIntensity = 0.15 + 1.4 * f; roomL.intensity = 0.15 + 0.7 * f;
    lamps.forEach((l, i) => { if (i >= 6) l.visible = ctl && !out; l.position.y = 6.25; });
    glowM.emissiveIntensity = 0.2 + +X.p.rad / 300; fl.intensity = +X.p.rad / 350;
    shield.visible = ctl && X.p.wp === "smelt"; fan.visible = ctl && X.p.wp === "smelt";
    sun.visible = !!X.p.sun; snow.set(X.p.wp === "winpit" ? 1 : 0);
    const lh = +X.p.hgt * K; lst.scale.y = Math.max(0.02, lh); lhead.position.y = lh; dome.position.y = lh + 0.08;
    const [nx, nz] = GRIDS[X.p.grid] || GRIDS.g44, k = li % (nx * nz), i = k % nx, j = (k / nx) | 0; lux.position.set(ux((i + 0.5) * AW / nx), 0.06, uz((j + 0.5) * AD / nz));
    trip.visible = anem.visible = placed;
  }
  function record() {
    const e = env(tm), n = (sd) => RN.g() * sd, ta = S.ta + n(0.15), tnw = S.tnw + n(0.15), tg = S.tg + n(0.2), v = Math.max(0, e.v * (1 + n(0.05)));
    const tw = e.Tw + n(0.1), RH = clamp(100 * (es(tw) - 0.000662 * PB * (e.Ta - tw)) / es(e.Ta), 1, 100), w = e.sunF > 0 ? 0.7 * tnw + 0.2 * tg + 0.1 * ta : 0.7 * tnw + 0.3 * tg;
    const st = stab(); X.row([`Т-${X.rows.filter((r) => String(r[0]).startsWith("Т")).length + 1} (${(tm / 60).toFixed(1)} ц)${st ? "" : " *"}`, +ta.toFixed(1), +tnw.toFixed(1), +tg.toFixed(1), +v.toFixed(2), +RH.toFixed(0), +w.toFixed(1), "—"]);
    res = { ta, tnw, tg, v, RH, w, st, Tr: Math.pow(Math.pow(tg + 273, 4) + 2.5e8 * Math.pow(Math.max(0.1, v), 0.6) * (tg - ta), 0.25) - 273 };
    if (!st) X.note("Мэдрэгч тогтворжоогүй байна (*) — WBGT дутуу үнэлэгдэнэ. «Хүлээх» дарж 15–20 мин тогтворжуул.", true);
    X.step(1); drawBoard();
  }
  function conclude() {
    const e = env(tm), lim = limit(), r = res || { w: e.wb, ta: e.Ta, v: e.v, st: true }, eff = r.w + cav(), d = eff - lim, [rg] = regime(d), W0 = wct(r.ta, r.v), [fz, ft] = frost(W0);
    luxCalc(); const ms = meas.map((q) => q.E), full = LX && ms.length >= LX.nx * LX.nz, ea = ms.length ? ms.reduce((s, v) => s + v, 0) / ms.length : LX.avg, em = ms.length ? Math.min(...ms) : LX.mn, U = em / Math.max(1e-9, ea), w = wp();
    X.step(2); if (cold()) X.step(3); if (full) X.step(4); X.step(5);
    X.result((cold() ? `Салхины хүйтрэл: T<sub>a</sub> = ${r.ta.toFixed(1)} °C, v = ${r.v.toFixed(1)} м/с (10 м-т ${(r.v * 5.4).toFixed(0)} км/ц) → <b>WCT = ${W0.toFixed(0)} °C</b> — ${fz}, ил арьс <b>${ft}</b>-д хөлдөнө. Дулаацах горим: ${warm(W0)}. ` :
      `WBGT = ${r.w.toFixed(1)} °C${cav() ? ` + хувцасны засвар ${cav()} = ${eff.toFixed(1)}` : ""} (${e.sunF > 0 ? "0.7·T_nw + 0.2·T_g + 0.1·T_a" : "0.7·T_nw + 0.3·T_g"}); хязгаар ${lim} °C (${(WL[X.p.work] || WL.mod).n}${X.p.accl ? ", дасан зохицсон" : ", дасаагүй"}) → <b>${d > 0 ? "+" + d.toFixed(1) + " °C хэтэрсэн" : "хязгаарт багтсан"}</b>: ${rg}. `) +
      `${r.st === false ? "<b>Анхаар:</b> тогтворжоогүй уншилт. " : ""}Гэрэлтүүлэг${full ? "" : " (тооцоот, тор бүрэн хэмжигдээгүй)"}: E<sub>avg</sub> = <b>${ea.toFixed(0)} лк</b> (норм ${w.Er}), U<sub>o</sub> = ${U.toFixed(2)} (≥ ${w.Uo}) → ${ea >= w.Er && U >= w.Uo ? "нийцнэ" : "<b>нийцэхгүй</b> — " + w.ctl}.`);
    X.sync();
  }
  function startCtl() { ctl = !ctl; X.act("ctl", { on: ctl }); luxCalc(); place3D(); dirty = true; X.note(ctl ? "Арга хэмжээ: " + wp().ctl : "Арга хэмжээг цуцаллаа"); }

  const I = {
    title: "Хөдөлмөрийн орчны хэмжилт: бичил цаг уур (WBGT, салхины хүйтрэл), гэрэлтүүлэг",
    goal: "Ажлын байранд <b>хуурай, нойтон, бөмбөлөг термометр</b>, анемометрээр хэмжилт хийж <b>WBGT индекс</b>-ийг тооцоолон ажлын хүндийн зэргээр зөвшөөрөгдөх хязгаар, ажил–амралтын горимыг тогтоох; өвлийн ил уурхайн нөхцөлд <b>салхины хүйтрэлийн температур</b>, хөлдөх эрсдэлийн хугацааг үнэлэх; люксметрээр ажлын гадаргуугийн <b>гэрэлтүүлгийг торлон хэмжиж</b> дундаж, жигд байдлыг нормтой харьцуулах.",
    kit: ["WBGT хэмжигч (хуурай, байгалийн нойтон, бөмбөлөг термометр Ø150 мм) штативтай", "Аспирацийн психрометр", "Далбаат/дулааны анемометр", "Люксметр (косинусын засвартай)", "Барометр", "Хэмжилтийн цэгийн торын зураг, протоколын маягт"],
    theory: "<p><b>WBGT (ISO 7243):</b> нарны цацрагтай гадна — WBGT = 0.7·T<sub>nw</sub> + 0.2·T<sub>g</sub> + 0.1·T<sub>a</sub>; дотор/наргүй — WBGT = 0.7·T<sub>nw</sub> + 0.3·T<sub>g</sub>. Чийгшил ба цацраг жингийн ≈ 90 %-ийг эзэлнэ.</p>" +
      "<p><b>Хязгаар (дасан зохицсон):</b> 0 — тайван 33 °C; 1 — хөнгөн (≤ 235 Вт) 30; 2 — дунд (≤ 360 Вт) 28; 3 — хүнд (≤ 465 Вт) 26 (агаарын хөдөлгөөнгүй 25); 4 — маш хүнд 25 (23). Дасаагүй ажилтанд −2…−3 °C. Хувцасны засвар: комбинзон +0, уур нэвтрүүлдэггүй +11 °C. Ажил–амралт (ACGIH): хязгаараас ≈ 1, 2, 3 °C хэтэрвэл 75/25, 50/50, 25/75.</p>" +
      "<p><b>Цацрагийн дундаж температур</b> (150 мм бөмбөлөг): T<sub>r</sub> = [(T<sub>g</sub> + 273)<sup>4</sup> + 2.5·10<sup>8</sup>·v<sup>0.6</sup>·(T<sub>g</sub> − T<sub>a</sub>)]<sup>0.25</sup> − 273. <b>Психрометр:</b> e = e<sub>s</sub>(T<sub>w</sub>) − 0.000662·p·(T<sub>a</sub> − T<sub>w</sub>), RH = e/e<sub>s</sub>(T<sub>a</sub>); Улаанбаатарт p ≈ 870 гПа.</p>" +
      "<p><b>Салхины хүйтрэл (JAG/TI):</b> WCT = 13.12 + 0.6215·T − 11.37·V<sup>0.16</sup> + 0.3965·T·V<sup>0.16</sup> (T °C, V км/ц 10 м-т, V &gt; 4.8). Ил арьс хөлдөх: WCT &lt; −27 °C → 10–30 мин; &lt; −40 → 5–10 мин; &lt; −55 → &lt; 2 мин. Хүйтэнд шаардлагатай хувцасны дулаалга IREQ (ISO 11079), дулаацах завсарлагын хуваарь.</p>" +
      "<p><b>Гэрэлтүүлэг (EN 12464-1):</b> торын алхам p = 0.2·5<sup>lg d</sup>; E<sub>avg</sub> = ΣE<sub>i</sub>/n; жигд байдал U<sub>o</sub> = E<sub>min</sub>/E<sub>avg</sub> (≥ 0.4–0.7). Цэг-цэгийн арга: E = Σ I(θ)·cos³θ / h². Ердийн шаардлага (лк): оффис 500, механик цех 300, агуулах 100–150, конвейерийн галерей 50, уурхайн зам 3–5, ачих мөргөцөг 10–20, далд малталт 5–15 (холбогдох MNS/БНбД-ээр шалгах). Люксметрийн нарийвчлалын анги, чийдэнг халаах хугацааг анхаар.</p>",
    safety: "Халуун орчинд хэмжилт хийхдээ өөрөө дулаанд цохиулахаас сэргийлж ус уух, хугацааг хязгаарлах; хүйтэнд ил арьсыг хамгаалах; ажиллаж буй тоног төхөөрөмжийн аюулын бүсэд багаж тавихгүй; бөмбөлөг термометрийг тогтворжтол (15–20 мин) хүлээх.",
    steps: ["Хэмжилтийн цэг, өндрийг (хэвлий/толгойн түвшин) сонгож багажийг байрлуулна", "Тогтворжсоны дараа T_a, T_nw, T_g, салхины хурдыг бүртгэнэ", "WBGT-г тооцоолж ажлын хүндийн зэргийн хязгаартай харьцуулна", "Өвлийн нөхцөлд салхины хүйтрэл, хөлдөх эрсдэлийг үнэлнэ", "Люксметрээр ажлын хавтгайг торлон хэмжиж E_avg, U_o-г тооцоолно", "Нормтой харьцуулж арга хэмжээ (сүүдрэвч, агааржуулалт, дулаан байр, гэрэлтүүлэг нэмэх) санал болгоно"],
    params: [
      { k: "wp", n: "Ажлын байр", opts: Object.entries(WP).map(([k, v]) => [k, v.n]), v: "smelt" },
      { k: "Ta", n: "Агаарын температур T_a", u: "°C", min: -45, max: 45, step: 1, v: 28 },
      { k: "RH", n: "Харьцангуй чийгшил RH", u: "%", min: 10, max: 95, step: 1, v: 40 },
      { k: "rad", n: "Цацрагийн эх үүсвэр", u: "Вт/м²", min: 0, max: 1000, step: 10, v: 300 },
      { k: "v", n: "Агаарын хурд v", u: "м/с", min: 0, max: 15, step: 0.1, v: 0.5 },
      { k: "sun", n: "Нарны цацраг (гадна)", bool: true, v: false },
      { k: "work", n: "Ажлын хүндийн зэрэг", opts: Object.entries(WL).map(([k, v]) => [k, v.n]), v: "mod" },
      { k: "accl", n: "Дулаанд дасан зохицсон", bool: true, v: true },
      { k: "cloth", n: "Хувцас", opts: Object.entries(CL).map(([k, v]) => [k, v[0]]), v: "normal" },
      { k: "lum", n: "Гэрэлтүүлэгч асаалттай", u: "%", min: 0, max: 100, step: 5, v: 100 },
      { k: "grid", n: "Хэмжилтийн тор", opts: [["g33", "3 × 3"], ["g44", "4 × 4"], ["g56", "5 × 6"]], v: "g44" },
      { k: "hgt", n: "Хэмжилтийн өндөр (ажлын хавтгай)", u: "м", min: 0, max: 1.5, step: 0.05, v: 0.8 },
      { k: "wait", n: "Уншихын өмнө тогтворжихыг хүлээх", bool: true, v: false },
    ],
    actions: [{ k: "place", n: "Багажийг байрлуулах", pri: true, icon: "play" }, { k: "wait", n: "Хүлээх / тогтворжуулах (+15 мин)", icon: "timer" }, { k: "read", n: "Уншиж бүртгэх", icon: "rec" }, { k: "next", n: "Люкс: дараагийн торын цэг", icon: "plus" }, { k: "calc", n: "Тооцоолох, дүгнэх", icon: "check" }, { k: "ctl", n: "Арга хэмжээ авах", icon: "zap" }],
    chart: { x: "Цаг (ээлжийн эхнээс), ц", y: "WBGT, °C", type: "line", xr: [0, 8], series: [{ n: "WBGT (мэдрэгч)", c: "#2563eb" }, { n: "WBGT (тогтворжсон)", c: "#94a3b8" }] },
    cols: ["Цэг", "T_a, °C", "T_nw, °C", "T_g, °C", "v, м/с", "RH, %", "WBGT, °C", "E, лк"],
    view: { pos: [0.4, 8.4, 18.4], target: [0.4, 2.8, -0.6] },
    reset() {
      placed = false; tm = 0; ffw = 0; li = 0; meas = []; res = null; plotT = 0; ctl = false; X.act("ctl", { on: false });
      S = { ta: 20, tnw: 18, tg: 20 }; snow.clear(); luxCalc(); place3D(); chartSet(); X.plotClear(); X.result(null); drawGrid(); dirty = true;
    },
    onParam(k) {
      if (k === "wp") { const w = wp(); ["Ta", "RH", "rad", "v", "sun", "work", "cloth"].forEach((q) => X.setParam(q, w[q])); meas = []; li = 0; ctl = false; X.act("ctl", { on: false }); X.plotClear(); }
      if (k === "grid") { meas = []; li = 0; }
      luxCalc(); place3D(); chartSet(); drawGrid(); dirty = true;
    },
    onAction(k) {
      if (k === "place") { if (placed) { X.note("Багаж байрлуулсан — «Хүлээх» эсвэл «Уншиж бүртгэх»"); return; } placed = true; S = { ta: 20, tnw: 17, tg: 20 }; place3D(); X.step(0); X.note("Багажийг ажилтны хэвлийн түвшинд (≈ 1.1 м) байрлууллаа — бөмбөлөг термометр 15–20 мин тогтворжино"); }
      else if (k === "wait") { if (!placed) { X.note("Эхлээд багажийг байрлуул", true); return; } ffw += 15; }
      else if (k === "read") { if (!placed) { X.note("Эхлээд багажийг байрлуул", true); return; } if (X.p.wait && !stab()) { ffw += 20; X.note("Тогтворжихыг хүлээж байна…"); I._pend = true; return; } record(); }
      else if (k === "next") {
        luxCalc(); const n = LX.nx * LX.nz; if (meas.length >= n) { X.note("Тор бүрэн хэмжигдсэн — «Тооцоолох»"); return; }
        const i = li % n, E = Math.max(0, LX.E[i] * (1 + RN.g() * 0.03)); meas.push({ i, E }); li = i + 1; place3D();
        X.row([`Л-${meas.length} (${((i % LX.nx) + 0.5).toFixed(1)}; ${(((i / LX.nx) | 0) + 0.5).toFixed(1)})`, "—", "—", "—", "—", "—", "—", +E.toFixed(E < 100 ? 1 : 0)]);
        if (meas.length >= n) { X.step(4); X.note(`Тор бүрэн: E_avg = ${(meas.reduce((s, q) => s + q.E, 0) / n).toFixed(0)} лк`); }
        drawGrid(); dirty = true;
      }
      else if (k === "calc") conclude();
      else if (k === "ctl") startCtl();
    },
    tick(dt, t) {
      if (placed) {
        const rate = ffw > 0 ? 10 : 1, dm = dt * rate; if (ffw > 0) ffw = Math.max(0, ffw - dm);
        if (tm < 480) tm = Math.min(480, tm + dm);
        const e = env(tm), tg = 7 / Math.sqrt(1 + 0.4 * e.v);
        S.ta += (e.Ta - S.ta) * (1 - Math.exp(-dm / 1.5)); S.tnw += (e.Tnw - S.tnw) * (1 - Math.exp(-dm / 5)); S.tg += (e.Tg - S.tg) * (1 - Math.exp(-dm / tg));
        if (tm - plotT >= 3 && tm < 480) { plotT = tm; if (cold()) { X.plot(0, tm / 60, +wct(S.ta, e.v).toFixed(1)); X.plot(1, tm / 60, +S.ta.toFixed(1)); } else { X.plot(0, tm / 60, +wbS().toFixed(2)); X.plot(1, tm / 60, +e.wb.toFixed(2)); } }
        if (I._pend && (stab() || ffw <= 0)) { I._pend = false; record(); }
      }
      const e = env(tm);
      rot.rotation.z -= dt * (placed ? e.v * 6 : 0);
      if (fan.visible) fan.userData.hub.rotation.z += dt * 14;
      const piv = sock.userData.piv; piv.rotation.z = -lerp(1.35, 0.0, clamp(e.v / 8, 0, 1)) + Math.sin(t * 5) * 0.04 * clamp(e.v / 5, 0, 1); piv.rotation.y = 0.4 + Math.sin(t * 1.7) * 0.08;
      snow.wind[0] = e.v * 1.6; snow.wind[1] = -1.2; snow.upd(dt);
      if (X.p.wp === "winpit") { const W0 = wct(e.Ta, e.v), [fz, ft] = frost(W0); setL(wkL, `WCT ${W0.toFixed(0)} °C · ${fz} (${ft})`); wkL.show(true); } else wkL.show(false);
      if (ga(dt)) {
        setS(unit.scr, placed ? [`Ta ${S.ta.toFixed(1)}  Tg ${S.tg.toFixed(1)}`, `Tnw ${S.tnw.toFixed(1)}  ${stab() ? "✓" : "…"}`, `WBGT ${wbS().toFixed(1)} °C`] : ["WBGT", "—"]);
        setS(anS.scr, [placed ? e.v.toFixed(1) : "—", "м/с"]);
        const ixi = li > 0 ? (li - 1) : 0, lv = meas.length ? meas[meas.length - 1].E : (LX ? LX.E[ixi] : 0); setS(luxU.scr, [nf(lv, lv < 100 ? 1 : 0), "лк"]);
        if (dirty) { dirty = false; drawBoard(); drawGrid(); }
      }
    },
    read() {
      const e = env(tm), lim = limit(), wS = placed ? wbS() : null, d = wS != null ? wS + cav() - lim : null, W0 = wct(e.Ta, e.v), [fz, ft] = frost(W0), st = placed && stab();
      const ms = meas.map((q) => q.E), ea = ms.length ? ms.reduce((s, v) => s + v, 0) / ms.length : null, em = ms.length ? Math.min(...ms) : null, w = wp();
      return [["Цаг", (tm / 60).toFixed(2), "ц"], ["T_a", placed ? S.ta.toFixed(1) : "—", "°C"], ["T_nw", placed ? S.tnw.toFixed(1) : "—", "°C"], ["T_g", placed ? S.tg.toFixed(1) + (st ? " ✓" : " (тогтворжиж буй)") : "—", "°C"],
        ["v", e.v.toFixed(1), "м/с"], ["RH", e.RH.toFixed(0), "%"], ["T_r", placed ? e.Tr.toFixed(1) : "—", "°C"], ["WBGT (+CAV) / хязгаар", wS != null ? `${(wS + cav()).toFixed(1)} / ${lim}` : `— / ${lim}`, "°C"],
        ["Горим", d != null ? regime(d)[0] : "—"], ["WCT", W0.toFixed(0), "°C"], ["Хөлдөх", e.Ta <= 10 ? `${fz}, ${ft}` : "—"],
        ["E_avg", ea != null ? ea.toFixed(ea < 100 ? 1 : 0) : (LX ? "≈ " + LX.avg.toFixed(0) : "—"), "лк"], ["E_min", em != null ? em.toFixed(em < 100 ? 1 : 0) : "—", "лк"], ["U_o", ea ? (em / ea).toFixed(2) + ` (≥ ${w.Uo})` : "—"],
        ["Дүгнэлт", (d != null ? (d > 0 ? "дулаан ✗" : "дулаан ✓") : "") + (ea != null ? (ea >= w.Er && em / ea >= w.Uo ? " · гэрэл ✓" : " · гэрэл ✗") : "")]];
    },
    busy: () => placed && (ffw > 0 || tm < 480),
    snap: () => ({ placed, tm, S, meas, li, ctl, res }),
    load(s) { if (!s) return; placed = !!s.placed; tm = +s.tm || 0; S = s.S && typeof s.S === "object" ? { ta: +s.S.ta || 20, tnw: +s.S.tnw || 20, tg: +s.S.tg || 20 } : S; meas = Array.isArray(s.meas) ? s.meas.map((q) => ({ i: +q.i || 0, E: +q.E || 0 })) : []; li = +s.li || 0; ctl = !!s.ctl; res = s.res || null; ffw = 0; X.act("ctl", { on: ctl }); luxCalc(); place3D(); drawGrid(); dirty = true; },
    dispose() { placed = false; },
  };
  return I;
};

/* ======================= dust — Тоосны хувийн дээж, жингийн арга ======================= */
OH.dust = (X) => {
  const RN = rng(4242), K = 2.2;
  // ажлын үе шат: [нэр, хугацааны хувь, амьсгалын гүнд нэвтрэх тоосны GM мг/м³, диорам дахь байрлал x]
  const SG = {
    drill: { n: "Өрмийн машинч", t: [["Өрөмдлөг", 0.55, 1.6, -4.6], ["Цооног шилжих", 0.15, 0.5, -3.2], ["Засвар, үйлчилгээ", 0.15, 0.7, -5.8], ["Амралт (кабинд)", 0.15, 0.15, -6.6]], gsd: 2.2, kph: 2.1, src: "drill" },
    crush: { n: "Бутлуурын оператор", t: [["Бутлуурын тавцан", 0.5, 1.2, -4.4], ["Самосвал буулгах үе", 0.2, 2.8, -5.6], ["Цэвэрлэгээ (шүүрдэх)", 0.1, 3.5, -3.0], ["Удирдлагын өрөө", 0.2, 0.2, -6.8]], gsd: 2.4, kph: 1.8, src: "crush" },
    truck: { n: "Автосамосвалын жолооч (битүү кабин)", t: [["Тээвэрлэлт (кабин)", 0.75, 0.12, -4.4], ["Ачилт хүлээх", 0.15, 0.25, -4.4], ["Гадна үзлэг", 0.1, 0.9, -2.8]], gsd: 1.9, kph: 2.4, src: "truck" },
    blast: { n: "Далд уурхайн тэсэлгээчин", t: [["Цэнэглэлт", 0.45, 0.9, -5.4], ["Тэсэлгээний дараах үзлэг", 0.15, 4.0, -6.2], ["Агааржуулсан малталт", 0.4, 0.4, -3.2]], gsd: 2.6, kph: 1.6, src: "ug" },
    mill: { n: "Баяжуулах үйлдвэрийн тээрмийн оператор", t: [["Тээрмийн хэсэг", 0.6, 0.35, -4.8], ["Ангилагч, шигшүүр", 0.25, 0.6, -2.9], ["Хяналтын өрөө", 0.15, 0.08, -6.8]], gsd: 1.8, kph: 2.0, src: "mill" },
    office: { n: "Оффисын ажилтан", t: [["Оффис", 1.0, 0.03, -4.0]], gsd: 1.5, kph: 1.2, src: "office" },
  };
  const CT = { none: "Хяналтгүй", spray: "Ус шүрших / нойтон өрөмдлөг", cab: "Битүү, шүүлтүүртэй, даралттай кабин", lev: "Орон нутгийн сорох агааржуулалт (LEV)" };
  const ctlF = (sg, c, ti) => { if (c === "none" || sg === "office") return 1; if (c === "spray") return sg === "truck" ? 0.7 : sg === "mill" ? 0.6 : 0.3; if (c === "cab") return sg === "drill" ? (ti === 0 || ti === 3 ? 0.12 : 1) : sg === "truck" ? 0.5 : sg === "crush" ? (ti === 3 ? 0.5 : 0.85) : 0.8; return sg === "crush" ? 0.25 : sg === "mill" ? 0.3 : sg === "drill" ? 0.55 : 0.85; };
  const APF = { none: 1, ffp2: 10, ffp3: 20 };
  const seg0 = () => SG[X.p.seg] || SG.drill;
  const inh = () => X.p.samp === "iom";
  const OEL = () => inh() ? 10 : 3, OELq = 0.05, bs = (h) => (8 / h) * ((24 - h) / 16);
  const pdk = (q) => q > 70 ? 1 : q >= 10 ? 2 : q >= 2 ? 4 : 6;
  // дээж авагчийн огтлолын засвар: циклон 2.2 л/мин, IOM 2.0 л/мин-д тохируулагдсан
  const fcut = () => { const Q = +X.p.Q; return inh() ? 1 - 0.15 * Math.abs(Q - 2) / 2 : clamp(1 - 0.42 * (Q - 2.2) / 2.2, 0.75, 1.25); };
  const meanC = (sg, c) => sg.t.reduce((s, [, f, gm], i) => s + f * gm * ctlF(X.p.seg, c, i) * Math.exp(0.5 * 0.6 ** 2), 0) * (inh() ? 3.5 : 1);

  /* ---- 3D: уурхайн ажлын байр (диорама) ---- */
  const site = new T.Group(); X.add(site);
  const gnd = X.box(7.6, 0.08, 6.6, "#a8865f", { r: 0.95 }); gnd.position.set(-4.1, 0, 0); site.add(gnd);
  const SRC = {};
  const mk = (k, f) => { const g = new T.Group(); site.add(g); f(g); SRC[k] = g; g.visible = false; };
  mk("drill", (g) => { g.position.set(-4.8, 0.08, -1.2); [-0.9, 0.9].forEach((z) => { const tr = X.rbox(3.0, 0.55, 0.55, 0.2, "#1f2937", { r: 0.8 }); tr.position.z = z; g.add(tr); });
    const bd2 = X.rbox(2.6, 1.0, 1.9, 0.1, "#eab308", { r: 0.55 }); bd2.position.y = 0.55; g.add(bd2); const cab = X.rbox(1.0, 1.1, 1.1, 0.08, "#facc15", { r: 0.5 }); cab.position.set(-0.7, 1.55, 0.3); g.add(cab);
    const gl = X.box(0.9, 0.6, 0.02, X.glass()); gl.position.set(-0.7, 1.95, 0.86); g.add(gl);
    const mst = X.box(0.32, 5.2, 0.32, "#ca8a04", { m: 0.3 }); mst.position.set(1.1, 0.8, 0); g.add(mst); const rd = X.cyl(0.07, 0.07, 4.6, "#9ca3af", { m: 0.8 }); rd.position.set(1.42, 0.0, 0); g.add(rd);
    X.tag(g, "Шарошкан өрмийн машин — цооногийн амсараас тоос (хуурай өрөмдлөг)"); g.userData.src = [-3.4, 0.3, -1.2]; });
  mk("crush", (g) => { g.position.set(-4.6, 0.08, -1.4); const hp = new T.Mesh(new T.CylinderGeometry(1.5, 0.6, 1.4, 4, 1, true), X.mat("#57534e", { side: 2, m: 0.4 })); hp.rotation.y = Math.PI / 4; hp.position.y = 2.6; g.add(hp);
    const jaw = X.rbox(1.6, 1.9, 1.4, 0.1, "#2563eb", { r: 0.5 }); g.add(jaw); [-1, 1].forEach((s) => { const fw = X.cyl(0.75, 0.75, 0.18, "#334155", { m: 0.6 }); fw.rotation.x = Math.PI / 2; fw.position.set(0, 1.2, s * 0.82); g.add(fw); });
    const cv = X.box(3.4, 0.12, 0.7, "#111827"); cv.position.set(2.2, 0.5, 0); cv.rotation.z = 0.25; g.add(cv); X.tag(g, "Хацарт бутлуурын тэжээлийн бункер — самосвал буулгах үед тоосны үүл"); g.userData.src = [-4.6, 3.4, -1.4]; });
  mk("truck", (g) => { g.position.set(-4.4, 0.08, -0.6); const fr = X.rbox(4.2, 0.6, 1.9, 0.08, "#334155"); fr.position.y = 0.75; g.add(fr); const tray = X.rbox(3.0, 1.1, 2.2, 0.1, "#eab308", { r: 0.55 }); tray.position.set(0.55, 1.35, 0); g.add(tray);
    const cab = X.rbox(1.1, 1.0, 1.0, 0.08, "#facc15"); cab.position.set(-1.5, 1.35, -0.5); g.add(cab); const gl = X.box(0.02, 0.5, 0.8, X.glass()); gl.position.set(-2.06, 1.85, -0.5); g.add(gl);
    [[-1.4, 1], [-1.4, -1], [1.2, 1], [1.2, -1]].forEach(([x, z]) => { const w = X.cyl(0.62, 0.62, 0.5, "#111827", { r: 0.9 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.62, z * 0.75); g.add(w); });
    X.tag(g, "Автосамосвал — шүүлтүүртэй, даралттай кабин (PF 10–50)"); g.userData.src = [-2.4, 0.3, 0.6]; });
  mk("ug", (g) => { g.position.set(-4.4, 0.08, -2.4); const sh = new T.Shape(); sh.moveTo(-3.4, 0); sh.lineTo(-3.4, 2.6); sh.absarc(0, 2.6, 3.4, Math.PI, 0, true); sh.lineTo(3.4, 0); sh.lineTo(3.0, 0); sh.lineTo(3.0, 2.6); sh.absarc(0, 2.6, 3.0, 0, Math.PI, false); sh.lineTo(-3.0, 0);
    const arch = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 4.6, bevelEnabled: false }), X.mat("#57534e", { r: 0.95, flat: true })); arch.position.z = -0.2; g.add(arch);
    const face = X.box(6.0, 5.6, 0.2, "#44403c", { r: 1, flat: true }); face.position.set(0, 0, -0.1); g.add(face); for (let i = 0; i < 14; i++) { const h2 = X.cyl(0.05, 0.05, 0.05, "#111827"); h2.rotation.x = Math.PI / 2; h2.position.set(-2 + (i % 5), 0.8 + ((i / 5) | 0) * 1.0, 0.03); g.add(h2); }
    const vd = X.cyl(0.4, 0.4, 4.0, "#fbbf24", { r: 0.8 }); vd.rotation.x = Math.PI / 2; vd.position.set(2.4, 4.3, 2.0); g.add(vd); X.tag(g, "Далд уурхайн мөргөцөг — тэсэлгээний дараах тоос, агааржуулалтын хоолой"); g.userData.src = [-4.4, 1.5, -1.8]; });
  mk("mill", (g) => { g.position.set(-4.8, 0.08, -1.3); const sh = X.cyl(1.25, 1.25, 3.6, "#64748b", { m: 0.5, r: 0.45 }); sh.rotation.z = Math.PI / 2; sh.position.set(1.8, 1.6, 0); g.add(sh); [-1, 1].forEach((s) => { const pd = X.box(0.8, 1.0, 1.4, "#94a3b8"); pd.position.set(s * 2.1, 0, 0); g.add(pd); });
    const gr = new T.Mesh(new T.TorusGeometry(1.32, 0.12, 8, 40), X.mat("#334155", { m: 0.7 })); gr.rotation.y = Math.PI / 2; gr.position.set(0.8, 1.6, 0); g.add(gr); X.tag(g, "Бөмбөлөгт тээрэм — нойтон процесс (тоос бага), хуурай шилжүүлгийн цэгүүд"); g.userData.src = [-3.4, 1.2, -0.6]; });
  mk("office", (g) => { g.position.set(-4.4, 0.08, -0.8); const ds = X.box(2.6, 0.06, 1.3, "#a16207"); ds.position.y = 1.6; g.add(ds); [-1.2, 1.2].forEach((x) => { const lg2 = X.box(0.08, 1.6, 1.2, "#78350f"); lg2.position.x = x; g.add(lg2); }); const mon = X.box(1.1, 0.7, 0.06, "#111827"); mon.position.set(0, 1.7, -0.3); g.add(mon); g.userData.src = [-4.4, 1.8, -0.8]; });
  const dust = puffs(X, site, 160, { c: "#c4a77d", op: 0.42, size: 0.25, grow: 3, life: 3.5, max: 45, box: [0.6, 0.2, 0.6], vel: [0.3, 1.2, 0.2], spread: 0.5, drag: 0.8, wind: [0.7, 0.4, 0.3] });
  const spray = puffs(X, site, 90, { c: "#93c5fd", op: 0.5, size: 0.05, grow: 0.5, life: 0.9, max: 80, box: [0.2, 0.1, 0.2], vel: [0, 0.8, 1.2], spread: 0.8, drag: 0.4, buoy: -6 });
  const wk = man(X, { k: K, shirt: "#f97316" }); site.add(wk.g); wk.g.position.set(-3.2, 0.08, 1.4);
  const pump = X.rbox(0.28, 0.36, 0.14, 0.03, "#111827"); pump.position.set(0.17, -0.06 * wk.H, -0.02); wk.pelvis.add(pump); X.tag(pump, "Хувийн дээж авах насос (бүсэнд)");
  const cyc = X.cyl(0.035, 0.05, 0.16, "#cbd5e1", { m: 0.8 }); cyc.position.set(0.05 * wk.H, wk.trunk * 0.78, 0.06 * wk.H); wk.spine.add(cyc); X.tag(cyc, "Амьсгалын бүсэд (захнаас ≤ 30 см) бэхэлсэн циклон + кассет");
  const wkL = X.label("", wk.head);
  /* ---- жигнэлтийн өрөө ---- */
  const room = new T.Group(); room.position.set(4.6, 0, 0); X.g.add(room);
  const mat0 = X.rbox(6.6, 0.05, 4.2, 0.02, "#e2e8f0", { r: 0.6 }); mat0.position.set(0, 0, -0.5); room.add(mat0);
  const bal = new T.Group(); bal.position.set(-1.9, 0.05, -1.4); room.add(bal);
  bal.add(X.rbox(1.9, 0.5, 2.0, 0.08, "#f8fafc", { r: 0.4 })); const shield = X.box(1.6, 1.4, 1.5, X.glass()); shield.position.set(0, 0.5, -0.1); bal.add(shield);
  const pan = X.cyl(0.32, 0.32, 0.03, "#cbd5e1", { m: 0.9 }); pan.position.set(0, 0.62, -0.1); bal.add(pan);
  const filt = X.cyl(0.19, 0.19, 0.01, "#f1f5f9", { r: 0.95 }); filt.position.set(0, 0.66, -0.1); bal.add(filt);
  const balS = X.screen(1.1, 0.26, { px: 320, bg: "#0b1f17", fg: "#86efac" }); balS.mesh.position.set(0, 0.3, 1.02); balS.mesh.rotation.x = -0.3; bal.add(balS.mesh);
  X.tag(bal, "Микрожин 0.001 мг (агаарын урсгалын хамгаалалттай), статик саармагжуулагчтай");
  const des = X.lathe([[0.0, 0], [0.75, 0], [0.8, 0.5], [0.8, 0.9], [0.7, 1.15], [0.4, 1.3], [0.12, 1.35], [0.12, 1.5], [0, 1.5]], X.glass()); des.position.set(0.3, 0.05, -1.6); room.add(des);
  const sil = X.cyl(0.7, 0.7, 0.15, "#60a5fa", { r: 0.9 }); sil.position.set(0.3, 0.07, -1.6); room.add(sil); X.tag(des, "Эксикатор — шүүлтүүрийг 24 ц тогтворжуулах (чийг)");
  const fm = [], fg2 = new T.Group(); fg2.position.set(-0.6, 0.05, 0.9); room.add(fg2);
  for (let i = 0; i < 9; i++) { const pd = X.cyl(0.24, 0.24, 0.05, X.glass()); pd.position.set((i % 5) * 0.55, 0, ((i / 5) | 0) * 0.55); fg2.add(pd); const m = own(X, "#f8fafc", { r: 0.95 }); const fd = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.012, 20), m); fd.position.set((i % 5) * 0.55, 0.04, ((i / 5) | 0) * 0.55); fg2.add(fd); fm.push(m); }
  X.tag(fg2, "Шүүлтүүрүүд (PVC 37 мм, 5 мкм): дээд эгнээ — дээж, доод — хоосон (blank)");
  const cal = new T.Group(); cal.position.set(2.4, 0.05, -1.5); room.add(cal);
  cal.add(X.rbox(0.9, 0.3, 0.7, 0.05, "#334155")); const bur = X.cyl(0.13, 0.13, 2.0, X.glass(), { open: true }); bur.position.y = 0.3; cal.add(bur);
  const film = new T.Mesh(new T.CircleGeometry(0.125, 20), basic(X, { c: "#a5f3fc", op: 0.6, side: true })); film.rotation.x = -Math.PI / 2; cal.add(film);
  X.tag(cal, "Зарцуулалтын калибратор (хөөсөн хальс) — Q = V/t");
  const pho = meter(X, 1.0, 0.7, 0.6, "#ea580c", { px: 256 }); pho.g.position.set(2.3, 0.05, 0.8); room.add(pho.g); X.tag(pho.g, "Шууд уншдаг фотометр (DustTrak) — жингийн аргаар тохируулна (k = C_grav/C_photo)");
  const ov = X.overlay({ title: "Дээж авах шугам (ойроос)", w: 230, h: 150 });

  /* ---- төлөв ---- */
  let st = "idle", tq = 0, simH = 0, trace = [], mass = 0, m1 = null, m2 = null, Qpre = null, Qpost = null, blanks = [], R = null, xq = null, cmp = false, curC = 0, cs = null, b0 = [], ti = 0, calT = 0;
  const ga = gate(5);
  function drawOv() { const c = ov.ctx; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 230, 150);
    c.fillStyle = "#cbd5e1"; c.beginPath(); c.moveTo(30, 22); c.lineTo(60, 22); c.lineTo(50, 82); c.lineTo(40, 82); c.closePath(); c.fill(); txt(c, inh() ? "IOM толгой" : "Циклон", 18, 98, { f: F(12, 800) });
    const load = clamp(mass / 1.2, 0, 1); c.fillStyle = mix("#f8fafc", "#78716c", load); c.beginPath(); c.arc(45, 14, 10, 0, TAU); c.fill(); c.strokeStyle = "#334155"; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = "#0ea5e9"; c.lineWidth = 4; c.beginPath(); c.moveTo(60, 32); c.bezierCurveTo(120, 32, 120, 110, 160, 110); c.stroke();
    c.fillStyle = "#111827"; c.fillRect(160, 90, 56, 40); txt(c, (+X.p.Q).toFixed(2), 188, 105, { f: F(13, 800), c: "#86efac", a: "center" }); txt(c, "л/мин", 188, 121, { f: F(10, 700), c: "#86efac", a: "center" });
    txt(c, `d₅₀ ≈ ${inh() ? "100" : (4 * Math.pow(2.2 / Math.max(0.5, +X.p.Q), 1.5)).toFixed(1)} мкм`, 70, 140, { f: F(12, 700), c: "#334155" }); }
  function filtCols() { const n = +X.p.ns, nb = +X.p.nb, V = +X.p.Q * +X.p.ts * 0.06; fm.forEach((m, i) => { const isS = i < Math.min(5, n), isB = i >= 5 && i < 5 + nb; const ld = i === 0 ? mass : cs && cs[i] ? cs[i] * V : 0; m.color.copy(X.col(isS ? mix("#f8fafc", "#78716c", clamp(ld / 1.2, 0, 1)) : isB ? "#e0f2fe" : "#e5e7eb")); }); }
  function show() { Object.entries(SRC).forEach(([k, g]) => (g.visible = k === seg0().src)); filtCols(); drawOv(); }
  function chartLine() { const oa = OEL() * bs(+X.p.sh); X.chartCfg({ x: "Цаг, ц", y: "Концентраци, мг/м³", type: "line", xr: [0, Math.max(1, +X.p.ts)], yr: null, series: [{ n: "Фотометр (шууд)", c: "#f97316" }, { n: "Жингийн C", c: "#16a34a" }], lines: [{ y: +oa.toFixed(3), n: `OEL засвар (${+X.p.sh} ц) ${oa.toFixed(2)}`, c: "#dc2626" }] }); }
  function sampleC() { const sg = seg0(), l = Math.log(sg.gsd); return sg.t.reduce((s, [, f, gm], k) => s + f * gm * ctlF(X.p.seg, X.p.ctl, k), 0) * (inh() ? 3.5 : 1) * Math.exp(l * RN.g() + 0.5 * 0.36); }
  function analyse() {
    if (m1 == null || m2 == null || Qpre == null || Qpost == null) return null;
    const Q = (Qpre + Qpost) / 2, dQ = Math.abs(Qpre - Qpost) / Qpre * 100, t = +X.p.ts * 60, V = Q * t / 1000, nb = blanks.length, mb = nb ? blanks.reduce((s, v) => s + v, 0) / nb : 0;
    const dm = m2 - m1 - mb, C = dm / V, sdB = X.p.cond ? 0.005 : 0.02, LOD = 3 * sdB, Cq = xq != null ? xq / V : null, sh = +X.p.sh, oa = OEL() * bs(sh), oq = OELq * bs(sh);
    const sg = seg0(), n = +X.p.ns, Cs = [C]; for (let i = 1; i < n; i++) Cs.push(cs?.[i] ?? C);
    const ln = Cs.map((c) => Math.log(Math.max(c, 0.001))), mu = ln.reduce((s, v) => s + v, 0) / n, sd = n > 1 ? Math.sqrt(ln.reduce((s, v) => s + (v - mu) ** 2, 0) / (n - 1)) : Math.log(sg.gsd);
    const GM = Math.exp(mu), GSD = Math.exp(sd), P95 = GM * GSD ** 1.645, thr = n >= 5 ? 0.2 : n === 4 ? 0.15 : 0.1;
    const en = Cs.some((c) => c > oa) ? "нийцэхгүй (дээж > OEL)" : n >= 3 && Cs.every((c) => c < thr * oa) ? `нийцнэ (бүгд < ${thr}·OEL)` : n >= 6 ? (P95 < oa ? "нийцнэ (P95 < OEL)" : "нийцэхгүй (P95 ≥ OEL)") : "шийдвэргүй — дээжийн тоог нэмэх";
    const photo = trace.length ? trace.reduce((s, p) => s + p[1], 0) / trace.length : null;
    return { Q, dQ, valid: dQ <= 5, t, V, mb, dm, C, LOD, below: dm < LOD, Cq, sh, oa, oq, TWA8: C * sh / 8, EI: C / oa + (Cq != null ? Cq / oq : 0), GM, GSD, P95, en, Cs, kf: photo ? C / photo : null, prot: C / APF[X.p.resp] };
  }
  function conclude() {
    R = analyse(); if (!R) { X.note("Өмнө/хойно жигнэлт, калибровк бүрэн хийгдээгүй", true); return; }
    X.step(5); const r = R, ve = r.C <= r.oa ? "нийцнэ" : "<b>хэтэрсэн</b>", vq = r.Cq != null ? (r.Cq <= r.oq ? "нийцнэ" : "<b>хэтэрсэн</b>") : "—";
    X.result(`Q̄ = ${r.Q.toFixed(3)} л/мин (өмнө/хойно зөрүү ${r.dQ.toFixed(1)} %${r.valid ? "" : " — <b>5 %-иас их: дээж хүчингүй</b>"}), V = ${r.V.toFixed(3)} м³; Δm = ${r.dm.toFixed(3)} мг${r.below ? ` (<b>LOD ${r.LOD.toFixed(3)} мг-аас бага</b>)` : ""} → <b>C = ${r.C.toFixed(3)} мг/м³</b> (${inh() ? "амьсгалагдах" : "амьсгалын гүнд нэвтрэх"}). ` +
      `${r.sh} ц ээлжийн засварласан OEL = ${OEL()}·${bs(r.sh).toFixed(2)} = ${r.oa.toFixed(2)} мг/м³ → ${ve}; TWA₈ = ${r.TWA8.toFixed(3)} мг/м³. ` + (r.Cq != null ? `Кварц ${r.Cq.toFixed(4)} мг/м³ (OEL ${r.oq.toFixed(3)}) → ${vq}. EI = ${r.EI.toFixed(2)}. ` : "Кварцын шинжилгээ хийгээгүй. ") +
      `SEG (n = ${+X.p.ns}): GM ${r.GM.toFixed(3)}, GSD ${r.GSD.toFixed(2)}, P95 ${r.P95.toFixed(3)} мг/м³ — EN 689: <b>${r.en}</b>.` + (X.p.resp !== "none" ? ` Амьсгалын хамгаалал (APF ${APF[X.p.resp]}) — маскны доорх ≈ ${r.prot.toFixed(3)} мг/м³ (дээж авагч маскны гадна талд тул хэмжилт өөрчлөгдөхгүй).` : "") + (r.kf ? ` Фотометрийн засварын коэф. k = ${r.kf.toFixed(2)}.` : ""));
    X.sync();
  }
  function compare() {
    const sg = seg0(), oa = OEL() * bs(+X.p.sh), oq = OELq * bs(+X.p.sh), q = +X.p.qz / 100, B = [], nm = { none: "Хяналтгүй", spray: "Шүршилт", cab: "Кабин", lev: "LEV" };
    Object.keys(CT).forEach((c) => { const C = meanC(sg, c) * fcut(); B.push([`${nm[c]}: тоос`, +(C / oa).toFixed(3), "#64748b"]); B.push(["кварц", +(C * (inh() ? 0.3 : 1) * q / oq).toFixed(3), "#b45309"]); });
    X.chartCfg({ x: "Хяналтын арга (тоос / кварц)", y: "C / OEL_засвар", lines: [{ y: 1, n: "OEL", c: "#dc2626" }, { y: 0.1, n: "0.1·OEL", c: "#16a34a" }] }); X.bars(B); cmp = true;
  }
  function startRun() {
    if (m1 == null) { X.note("Эхлээд шүүлтүүрийг жигнэ (m₁)", true); return; } if (Qpre == null) { X.note("Насосны зарцуулалтыг калибрла", true); return; }
    if (m2 != null || trace.length) { X.note("Энэ шүүлтүүр ашиглагдсан — «Өмнөх жигнэлт»-ээр шинэ дээж эхлүүл", true); return; }
    if (cmp) { cmp = false; X.bars(null); chartLine(); }
    st = "run"; tq = 0; simH = 0; trace = []; mass = 0; X.plotClear(); X.step(2);
    cs = [0]; for (let i = 1; i < +X.p.ns; i++) cs.push(sampleC() * fcut());
  }

  const I = {
    title: "Агаарын чанар, тоосжилт: амьсгалын бүсийн тоосны хувийн дээж авалт, жингийн шинжилгээ, ээлжийн дундаж концентраци (TWA)",
    goal: "Ажилтны амьсгалын бүсэд <b>циклон толгойтой дээж авах насос</b> зүүж ээлжийн турш амьсгалах (respirable) тоосыг шүүлтүүрт цуглуулан <b>жингийн аргаар концентраци</b>-ийг тодорхойлох; насосны зарцуулалтыг өмнө/хойно шалган, хоосон шүүлтүүрээр засвар хийх; 8 цагийн <b>TWA</b>-г 12 цагийн ээлжид шилжүүлэн зөвшөөрөгдөх хэмжээ (кварцын агуулгаар)-тэй харьцуулах; шууд уншдаг тоос хэмжигчийг жингийн аргаар тохируулж, ус шүрших, битүү кабины үр дүнг үнэлэх.",
    kit: ["Хувийн дээж авах насос (1–5 л/мин)", "Амьсгалах тоосны циклон (Higgins–Dewell 2.2 л/мин; SKC хөнгөн цагаан 2.5 л/мин)", "IOM толгой (амьсгалагдах, 2 л/мин)", "PVC шүүлтүүр 25/37 мм (5 мкм), кассет", "Зарцуулалтын калибратор (хөөсөн/хуурай)", "Микрожин 0.001 мг, тогтворжуулах эксикатор, статик саармагжуулагч", "Шууд уншдаг фотометр (DustTrak)", "XRD/FTIR (кварц)"],
    theory: "<p><b>Ширхэгийн фракц (ISO 7708):</b> амьсгалагдах (50 % огтлол 100 мкм), цээжинд 10 мкм, амьсгалын гүнд нэвтрэх (respirable) 4 мкм. Циклоны огтлол зарцуулалтаас хамаарна (Higgins–Dewell 2.2 л/мин ± 5 %): Q их → d<sub>50</sub> бага → дутуу авна. &gt; 10 мкм хамар-хоолойд, 1–5 мкм цулцанд тогтож силикоз, пневмокониоз үүсгэнэ.</p>" +
      "<p><b>Жингийн арга:</b> C = (m<sub>2</sub> − m<sub>1</sub> − Δm<sub>blank</sub>)/(Q·t) мг/м³, V = Q·t/1000 м³; Q — өмнө/хойно калибровкийн дундаж (зөрүү &gt; 5 % бол хүчингүй). LOD ≈ 3·SD<sub>blank</sub> (≈ 0.01–0.02 мг) → хамгийн бага дээжийн эзлэхүүн. Тогтворжуулаагүй шүүлтүүр 0.02–0.05 мг чийг авч/алдана.</p>" +
      "<p><b>Ээлжийн дундаж:</b> TWA<sub>8</sub> = ΣC<sub>i</sub>·t<sub>i</sub>/8 ц. Урт ээлж (Brief &amp; Scala): OEL<sub>засвар</sub> = OEL·(8/h)·((24 − h)/16) → 12 ц-т ×0.5. Хольц: EI = Σ(C<sub>i</sub>/OEL<sub>i</sub>) ≤ 1. Кварцын масс = тоосны масс × SiO₂ % (XRD/FTIR).</p>" +
      "<p><b>Жишиг OEL (мг/м³; MNS/үндэсний жагсаалтаар шалгах):</b> амьсгалын гүнд нэвтрэх талст цахиур 0.05–0.1 (ACGIH TLV 0.025); нүүрсний тоос 0.9–2; бусад амьсгалын гүнд нэвтрэх тоос 3; амьсгалагдах 10; кварцтай тоосны ПДК: SiO₂ &gt; 70 % — 1, 10–70 % — 2, 2–10 % — 4.</p>" +
      "<p><b>SEG статистик:</b> лог-хэвийн тархалт; GM, GSD; P95 = GM·GSD<sup>1.645</sup>. EN 689: n = 3/4/5 дээж бүгд &lt; 0.1/0.15/0.2·OEL бол нийцнэ. Фотометрийн засвар k = C<sub>grav</sub>/C<sub>photo</sub> (талбай бүрт). <b>Хяналтын шатлал:</b> нойтон өрөмдлөг/шүршилт (−60…90 %), шүүлтүүртэй даралттай кабин (PF 10–50), LEV, амьсгалын хамгаалал APF 10 (FFP2), 20 (FFP3).</p>",
    safety: "Дээж авах хэрэгсэл ажилтны хөдөлгөөнд саад болохгүй байх, шугамыг хувцасны доогуур бэхлэх; тэсрэх аюултай бүсэд зөвхөн Ex гэрчилгээтэй насос; шүүлтүүрийг хямсаагаар барих; кварцын тоос — P3 маск.",
    steps: ["Шүүлтүүрийг тогтворжуулж 3 удаа жигнэн кассетанд хийнэ", "Насосыг циклонтой холбож зарцуулалтыг 2.2 л/мин-д калибрлана", "Ажилтны амьсгалын бүсэд (захнаас 30 см дотор) зүүж ээлжийн турш ажиллуулна", "Төгсгөлд зарцуулалтыг дахин шалгаж хугацааг бүртгэнэ", "Шүүлтүүрийг тогтворжуулж жигнэн хоосон шүүлтүүрийн засвар хийнэ", "C, TWA, кварцын концентрацийг тооцож зөвшөөрөгдөх хэмжээтэй харьцуулна"],
    params: [
      { k: "seg", n: "Ажилтан (SEG)", opts: Object.entries(SG).map(([k, v]) => [k, v.n]), v: "drill" },
      { k: "samp", n: "Дээж авагч", opts: [["cyc", "Амьсгалын гүнд нэвтрэх — циклон"], ["iom", "Амьсгалагдах — IOM"]], v: "cyc" },
      { k: "Q", n: "Зарцуулалт Q", u: "л/мин", min: 1.5, max: 3, step: 0.05, v: 2.2 },
      { k: "ts", n: "Дээж авах хугацаа", u: "ц", min: 1, max: 12, step: 0.5, v: 8 },
      { k: "sh", n: "Ээлжийн урт", u: "ц", min: 8, max: 12, step: 1, v: 12 },
      { k: "qz", n: "Кварцын агуулга", u: "%", min: 0, max: 80, step: 1, v: 25 },
      { k: "ctl", n: "Хяналтын арга", opts: Object.entries(CT), v: "none" },
      { k: "resp", n: "Амьсгалын хамгаалал", opts: [["none", "Байхгүй"], ["ffp2", "FFP2 (APF 10)"], ["ffp3", "FFP3 (APF 20)"]], v: "none" },
      { k: "nb", n: "Хоосон (blank) шүүлтүүр", u: "ш", min: 0, max: 3, step: 1, v: 2 },
      { k: "ns", n: "SEG-ийн дээжийн тоо n", u: "", min: 1, max: 6, step: 1, v: 3 },
      { k: "cond", n: "Шүүлтүүрийг тогтворжуулсан (24 ц)", bool: true, v: true },
    ],
    actions: [{ k: "pre", n: "Өмнөх жигнэлт (m₁)", pri: true, icon: "flask" }, { k: "cal", n: "Насосыг калибрлах", icon: "timer" }, { k: "run", n: "Ажилтанд зүүж ээлж ажиллуулах", icon: "play" }, { k: "post", n: "Хойно калибровк", icon: "check" }, { k: "postw", n: "Дараах жигнэлт (m₂)", icon: "flask" }, { k: "xrd", n: "Кварцын шинжилгээ (XRD)", icon: "search" }, { k: "calc", n: "Тооцоолох", icon: "check" }, { k: "cmp", n: "Хяналтыг харьцуулах", icon: "chart" }],
    chart: { x: "Цаг, ц", y: "Концентраци, мг/м³", type: "line", series: [{ n: "Фотометр (шууд)", c: "#f97316" }, { n: "Жингийн C", c: "#16a34a" }] },
    cols: ["Дээж", "m₁, мг", "m₂, мг", "Δm хоосон", "Q, л/мин", "t, мин", "V, м³", "C, мг/м³", "SiO₂, мг/м³"],
    view: { pos: [-0.6, 8.6, 17.8], target: [-0.6, 1.6, -0.4] },
    reset() { st = "idle"; tq = 0; simH = 0; trace = []; mass = 0; m1 = m2 = Qpre = Qpost = null; blanks = []; R = null; xq = null; cmp = false; curC = 0; cs = null; b0 = []; ti = 0; dust.clear(); spray.clear(); show(); chartLine(); X.plotClear(); X.result(null); },
    onParam(k) {
      if (st === "run") X.note("Ээлж явагдаж байна — параметр дараагийн дээжид үйлчилнэ", true);
      else if (["seg", "samp", "ts", "ctl", "ns", "nb", "cond", "Q"].includes(k) && (m2 != null || trace.length)) { I.reset(); X.clearRows(); }
      show(); if (cmp) compare(); else chartLine();
    },
    onAction(k) {
      if (st === "run" && k !== "cmp") { X.note("Ээлж явагдаж байна", true); return; }
      if (k === "pre") { if (m2 != null || trace.length) { I.reset(); X.clearRows(); } const base = 14.2 + RN.u() * 0.8, w3 = [0, 1, 2].map(() => base + RN.g() * 0.003); m1 = w3.reduce((s, v) => s + v, 0) / 3; b0 = Array.from({ length: +X.p.nb }, () => 14.2 + RN.u() * 0.8); X.step(0); X.note(`m₁ = ${w3.map((v) => v.toFixed(3)).join(" / ")} → ${m1.toFixed(3)} мг`); }
      else if (k === "cal") { Qpre = +X.p.Q * (1 + RN.g() * 0.008); X.step(1); calT = 1.6; X.note(`Калибровк: Q = ${Qpre.toFixed(3)} л/мин (хөөсөн хальсны 3 уншилтын дундаж)`); if (Math.abs(+X.p.Q - (inh() ? 2.0 : 2.2)) > 0.11) X.note(`Анхаар: ${inh() ? "IOM 2.0" : "циклон 2.2"} л/мин-ээс зөрсөн — огтлол өөрчлөгдөнө`, true); }
      else if (k === "run") startRun();
      else if (k === "post") { if (!trace.length) { X.note("Ээлжийн дээж хараахан аваагүй", true); return; } Qpost = Qpre * (1 - (0.01 + RN.u() * 0.06)); X.step(3); calT = 1.6; X.note(`Хойно: Q = ${Qpost.toFixed(3)} л/мин (зөрүү ${(Math.abs(Qpre - Qpost) / Qpre * 100).toFixed(1)} %)`); }
      else if (k === "postw") {
        if (Qpost == null) { X.note("Эхлээд хойно калибровк хий", true); return; } if (m2 != null) { X.note(`m₂ = ${m2.toFixed(3)} мг (жигнэсэн)`); return; }
        const art = X.p.cond ? RN.g() * 0.004 : (RN.u() < 0.5 ? -1 : 1) * (0.02 + RN.u() * 0.03);
        m2 = m1 + mass + art + RN.g() * 0.003; blanks = b0.map(() => art * 0.8 + RN.g() * (X.p.cond ? 0.004 : 0.012)); X.step(4);
        const Q = (Qpre + Qpost) / 2, t = +X.p.ts * 60, V = Q * t / 1000, mb = blanks.length ? blanks.reduce((s, v) => s + v, 0) / blanks.length : 0, C = (m2 - m1 - mb) / V;
        X.row(["Дээж-1", +m1.toFixed(3), +m2.toFixed(3), +mb.toFixed(3), +Q.toFixed(3), +t.toFixed(0), +V.toFixed(3), +C.toFixed(3), "—"]);
        (cs || []).slice(1).forEach((c, i) => X.row([`Дээж-${i + 2} (SEG)`, "—", "—", "—", "—", "—", "—", +c.toFixed(3), "—"]));
        X.plot(1, 0, +C.toFixed(3)); X.plot(1, +X.p.ts, +C.toFixed(3)); X.note(`m₂ = ${m2.toFixed(3)} мг; хоосон шүүлтүүрийн өөрчлөлт ${mb >= 0 ? "+" : ""}${mb.toFixed(3)} мг`);
      }
      else if (k === "xrd") { if (m2 == null) { X.note("Эхлээд дараах жигнэлт", true); return; } xq = Math.max(0, (m2 - m1) * (+X.p.qz / 100) * (inh() ? 0.3 : 1) * (1 + RN.g() * 0.08)); const V = (Qpre + Qpost) / 2 * +X.p.ts * 60 / 1000; X.row(["Кварц (XRD)", "—", "—", "—", "—", "—", +V.toFixed(3), "—", +(xq / V).toFixed(4)]); X.note(`XRD: SiO₂ = ${xq.toFixed(4)} мг шүүлтүүрт${xq < 0.005 ? " (LOD 0.005 мг-аас бага)" : ""}`); }
      else if (k === "calc") conclude();
      else if (k === "cmp") { if (cmp) { cmp = false; X.bars(null); chartLine(); if (trace.length) X.plotSet(0, trace); } else compare(); }
    },
    tick(dt, t) {
      const sg = seg0();
      if (st === "run") {
        const ts = +X.p.ts; tq += dt; const h = Math.min(ts, tq / 9 * ts), dh = h - simH;
        if (dh > 0) { simH = h; const u = h / ts; let acc = 0; ti = sg.t.length - 1; for (let i = 0; i < sg.t.length; i++) { acc += sg.t[i][1]; if (u <= acc + 1e-9) { ti = i; break; } }
          const burst = 1 + (RN.u() < 0.08 ? 2 + RN.u() * 4 : 0), c = sg.t[ti][2] * ctlF(X.p.seg, X.p.ctl, ti) * Math.exp(0.6 * RN.g()) * burst * (inh() ? 3.5 : 1);
          curC = c; mass += c * fcut() * +X.p.Q * dh * 60 / 1000;
          if (!trace.length || h - trace[trace.length - 1][0] >= ts / 120) { const ph = c * sg.kph * (inh() ? 0.4 : 1); trace.push([+h.toFixed(3), +ph.toFixed(3)]); X.plot(0, +h.toFixed(3), +ph.toFixed(3)); } }
        if (h >= ts) { st = "idle"; curC = 0; cs[0] = mass / (+X.p.Q * ts * 0.06); X.note(`Ээлж дууслаа: ${ts} ц, ${(+X.p.Q * ts * 0.06).toFixed(2)} м³ агаар шүүгдсэн`); X.sync(); }
      }
      const tx = (st === "run" ? sg.t[ti]?.[3] : sg.t[0][3]) ?? -3.2;
      wk.g.position.x += (tx + 1.4 - wk.g.position.x) * Math.min(1, dt * 1.5); const walk = st === "run" && Math.abs(tx + 1.4 - wk.g.position.x) > 0.05, ph = t * 6;
      wk.set({ hp: walk ? [Math.sin(ph) * 0.35, -Math.sin(ph) * 0.35] : [0, 0], kn: walk ? [Math.max(0, -Math.sin(ph)) * 0.5, Math.max(0, Math.sin(ph)) * 0.5] : [0, 0], sh: walk ? [-Math.sin(ph) * 0.3, Math.sin(ph) * 0.3] : [0.2, 0.2], el: [0.4, 0.4] });
      const sv = SRC[sg.src]?.userData.src; if (sv) { dust.src[0] = sv[0]; dust.src[1] = sv[1]; dust.src[2] = sv[2]; spray.src[0] = sv[0] + 0.4; spray.src[1] = sv[1] + 0.6; spray.src[2] = sv[2] + 0.4; }
      dust.set(st === "run" ? clamp(curC / (inh() ? 6 : 2), 0.05, 1) : (sg.src === "office" ? 0 : 0.12 * ctlF(X.p.seg, X.p.ctl, 0))); spray.set(X.p.ctl === "spray" && sg.src !== "office" ? 0.8 : 0);
      dust.upd(dt); spray.upd(dt);
      if (calT > 0) { calT -= dt; film.position.y = 0.35 + (1 - calT / 1.6) * 1.9; film.visible = true; } else film.visible = false;
      if (ga(dt)) {
        setS(balS, [m2 != null ? `${m2.toFixed(3)} mg` : m1 != null ? `${m1.toFixed(3)} mg` : "0.000 mg"]);
        setS(pho.scr, [st === "run" ? (curC * sg.kph * (inh() ? 0.4 : 1)).toFixed(3) : "—", "мг/м³"]);
        setL(wkL, st === "run" ? `${sg.t[ti][0]} · ${curC.toFixed(2)} мг/м³` : sg.n); filtCols(); drawOv();
      }
    },
    read() {
      const r = analyse(), oa = OEL() * bs(+X.p.sh);
      return [["m₁ / m₂", `${m1 != null ? m1.toFixed(3) : "—"} / ${m2 != null ? m2.toFixed(3) : "—"}`, "мг"], ["Q өмнө / хойно", `${Qpre != null ? Qpre.toFixed(3) : "—"} / ${Qpost != null ? Qpost.toFixed(3) : "—"}` + (r ? (r.valid ? " ✓" : " ✗ > 5 %") : ""), "л/мин"],
        ["V", r ? r.V.toFixed(3) : (+X.p.Q * +X.p.ts * 0.06).toFixed(3), "м³"], ["Шууд концентраци", st === "run" ? curC.toFixed(3) : "—", "мг/м³"], ["C (жингийн)", r ? r.C.toFixed(3) + (r.below ? " < LOD" : "") : "—", "мг/м³"],
        ["TWA₈ / OEL_засвар", `${r ? r.TWA8.toFixed(3) : "—"} / ${oa.toFixed(2)}`, "мг/м³"], ["Кварц", r && r.Cq != null ? r.Cq.toFixed(4) : "—", "мг/м³"], ["EI", r ? r.EI.toFixed(2) : "—"],
        ["GM / GSD / P95", r ? `${r.GM.toFixed(3)} / ${r.GSD.toFixed(2)} / ${r.P95.toFixed(3)}` : "—"], ["Фотометрийн k", r?.kf ? r.kf.toFixed(2) : "—"], ["Маскны доор", r ? r.prot.toFixed(3) : "—", "мг/м³"],
        ["ПДК (кварц %-иар)", `${pdk(+X.p.qz)}`, "мг/м³"], ["Дүгнэлт", r ? (r.valid ? (r.C <= r.oa && (r.Cq == null || r.Cq <= r.oq) ? "нийцнэ" : "хэтэрсэн") + " · EN 689: " + r.en : "дээж хүчингүй") : "—"]];
    },
    busy: () => st === "run",
    snap: () => ({ trace, mass, m1, m2, Qpre, Qpost, blanks, xq, cs, b0, cmp }),
    load(s) { if (!s) return; st = "idle"; trace = Array.isArray(s.trace) ? s.trace.map((p) => [+p[0], +p[1]]) : []; mass = +s.mass || 0; m1 = s.m1 ?? null; m2 = s.m2 ?? null; Qpre = s.Qpre ?? null; Qpost = s.Qpost ?? null; blanks = Array.isArray(s.blanks) ? s.blanks.map(Number) : []; b0 = Array.isArray(s.b0) ? s.b0.map(Number) : []; xq = s.xq ?? null; cs = Array.isArray(s.cs) ? s.cs.map(Number) : null; cmp = !!s.cmp; show(); if (cmp) compare(); else chartLine(); },
    dispose() { st = "idle"; },
  };
  return I;
};

/* ======================= noise — Дуу чимээний хэмжилт, тун ======================= */
const OCT = [63, 125, 250, 500, 1000, 2000, 4000, 8000], AW = [-26.2, -16.1, -8.6, -3.2, 0, 1.2, 1.0, -1.1], CW = [-0.8, -0.2, 0, 0, 0, -0.2, -0.8, -3.0];
OH.noise = (X) => {
  const RN = rng(9157), K = 0.7, RW = 20, RD = 10, RH = 6; // өрөө 20 × 10 × 6 м
  const SH = { crusher: [-4, -2, 0, -1, -3, -6, -10, -16], mill: [0, -1, -2, -4, -7, -11, -15, -21], screen: [-10, -6, -3, 0, -1, -3, -6, -11], comp: [-6, -3, -1, 0, -2, -4, -8, -14], drill: [-8, -6, -3, -1, 0, -1, -4, -9], grinder: [-16, -12, -8, -4, -1, 0, -2, -6], weld: [-14, -10, -6, -3, -1, 0, -2, -5], conv: [-6, -4, -2, -2, -4, -7, -11, -16], fan: [-2, -1, -1, -3, -6, -9, -13, -18] };
  const SETS = {
    crush: { n: "Бутлах цех", out: false, a: 0.08, src: [["Хацарт бутлуур", 113, "crusher", 5, 3, 0], ["Конусан бутлуур", 110, "crusher", 12, 3, 0], ["Чичиргээт шигшүүр", 106, "screen", 9, 7.5, 0], ["Туузан конвейер", 95, "conv", 16, 6, 0]], ws: [["Бутлуурын тавцан", 6.5, 4.6], ["Шигшүүрийн хажуу", 10.6, 8.6], ["Удирдлагын өрөөний үүд", 17.5, 2.0]] },
    mill: { n: "Баяжуулах үйлдвэрийн тээрмийн хэсэг", out: false, a: 0.07, src: [["Бөмбөлөгт тээрэм №1", 108, "mill", 5, 2.8, 0], ["Бөмбөлөгт тээрэм №2", 108, "mill", 5, 7.2, 0], ["Гидроциклоны насос", 100, "fan", 12, 2.5, 0], ["Шигшүүр", 104, "screen", 15.5, 6.5, 0]], ws: [["Тээрмийн хоорондох зам", 7.5, 5], ["Насосны хажуу", 12.5, 4.0], ["Хяналтын самбар", 17.5, 8.5]] },
    shop: { n: "Механик засварын цех", out: false, a: 0.12, src: [["Өнцгийн зүлгүүр", 102, "grinder", 4, 3, 0], ["Цахилгаан гагнуур", 95, "weld", 9, 7, 0], ["Компрессор", 98, "comp", 16, 2, 0], ["Цохилтот түлхүүр", 104, "drill", 12, 4.5, 1]], ws: [["Зүлгүүрийн ширээ", 4.9, 3.8], ["Гагнуурын пост", 9.6, 6.1], ["Засварын нүх", 12.9, 5.4]] },
    drill: { n: "Өрмийн талбай (ил)", out: true, a: 1, src: [["Өрмийн машин (цохилтот)", 118, "drill", 6, 4, 1], ["Компрессор", 106, "comp", 10, 7, 0], ["Цэнэглэгч машин", 100, "fan", 15, 3, 0], ["Бульдозер", 108, "mill", 17, 8, 0]], ws: [["Өрмийн машины хажуу", 7.8, 5.0], ["Цэнэглэгч машин", 14.0, 4.2], ["Чиглүүлэгч (бульдозер)", 15.5, 7.0]] },
    comp: { n: "Компрессорын байр", out: false, a: 0.06, src: [["Компрессор №1", 103, "comp", 5, 3, 0], ["Компрессор №2", 103, "comp", 5, 7, 0], ["Агаар хатаагч", 92, "fan", 12, 5, 0], ["Хөргөлтийн сэнс", 98, "fan", 17, 5, 0]], ws: [["Компрессорын хооронд", 6.5, 5], ["Хатаагчийн хажуу", 11, 6.4], ["Операторын өрөө", 17.5, 1.6]] },
  };
  const PROT = { none: { n: "Байхгүй" }, plug: { n: "Хөөсөн бөглөө SNR 34", SNR: 34, H: 34, M: 31, L: 29, m: [30, 32, 34, 36, 36, 37, 43, 44], s: [5, 5, 5, 4, 4, 4, 4, 4] }, muff: { n: "Чихэвч SNR 27 (H 32, M 24, L 16)", SNR: 27, H: 32, M: 24, L: 16, m: [11, 15, 21, 29, 34, 34, 37, 36], s: [3, 3, 3, 3, 3, 3, 3, 3] }, cust: { n: "Тусгай хийцийн бөглөө SNR 25 (H 27, M 22, L 19)", SNR: 25, H: 27, M: 22, L: 19, m: [20, 21, 22, 23, 26, 30, 33, 33], s: [3, 3, 3, 3, 3, 3, 3, 3] } };
  const ENC = [8, 10, 13, 15, 18, 20, 22, 22], BAR = [4, 5, 7, 10, 13, 16, 19, 20];
  const set0 = () => SETS[X.p.set] || SETS.crush;
  const lwOct = (shape, LwA) => { const s = SH[shape], c = LwA - dbs(s.map((v, i) => v + AW[i])); return s.map((v) => v + c); };
  const alpha = () => { const s = set0(); return s.out ? 1 : X.p.ctl === "abs" ? 0.3 : s.a; };
  const Rroom = () => { const a = alpha(); return a >= 1 ? Infinity : 2 * (RW * RD + RW * RH + RD * RH) * a / (1 - a); };
  const on = (i) => !!X.p["s" + (i + 1)];
  // цэг дээрх октавын түвшин (шууд + сарнисан талбар), эх үүсвэр тус бүр
  function field(x, z, only) {
    const S = set0(), R = Rroom(), out = Array(8).fill(-Infinity);
    S.src.forEach(([, LwA, sh, sx, sz], si) => { if (!on(si) || (only != null && only !== si)) return; const Lw = lwOct(sh, LwA), r = Math.max(0.5, Math.hypot(x - sx, z - sz)), shield = si === 0 && X.p.ctl === "bar" && r > 2;
      for (let b = 0; b < 8; b++) { const lw = Lw[b] - (si === 0 && X.p.ctl === "encl" ? ENC[b] : 0), dir = 2 / (4 * Math.PI * r * r) * 10 ** (-(shield ? BAR[b] : 0) / 10), rev = Number.isFinite(R) ? 4 / R : 0; out[b] = 10 * lg(10 ** (out[b] / 10) + 10 ** (lw / 10) * (dir + rev)); } });
    return out;
  }
  const wsum = (L, W) => dbs(L.map((v, i) => v + W[i]));
  const lvl = (L) => ({ A: wsum(L, AW), C: wsum(L, CW), Z: dbs(L) });
  const impulsive = () => set0().src.some(([, , , , , imp], i) => imp && on(i));
  function protect(L, p) { const P = PROT[p]; if (!P.SNR) return null; const { A: LA, C: LC } = lvl(L), d = LC - LA, PNR = d <= 2 ? P.M - (P.H - P.M) / 4 * (d - 2) : P.M - (P.M - P.L) / 8 * (d - 2);
    const oct = dbs(L.map((v, i) => v + AW[i] - (P.m[i] - P.s[i]))), snr = LC - P.SNR, hml = LA - PNR, w = +X.p.wear / 100, eff = (l) => 10 * lg(w * 10 ** (l / 10) + (1 - w) * 10 ** (LA / 10));
    return { snr, hml, oct, eff: eff(oct), effSnr: eff(snr), PNR, LA, LC }; }

  /* ---- 3D: үйлдвэрийн байр ---- */
  const ox = -7.0, oz = -3.5, wx = (x) => ox + x * K, wz = (z) => oz + z * K;
  const site = new T.Group(); X.add(site);
  const flr = X.box(RW * K, 0.05, RD * K, "#9ca3af", { r: 0.9 }); flr.position.set(0, 0, 0); site.add(flr);
  const walls = new T.Group(); site.add(walls);
  { const bw = X.box(RW * K, RH * K, 0.12, "#cbd5e1", { r: 0.85 }); bw.position.set(0, 0, oz - 0.06); walls.add(bw); [-1, 1].forEach((s) => { const sw = X.box(0.12, RH * K, RD * K, "#d1d5db", { r: 0.85 }); sw.position.set(s * (RW * K / 2 + 0.06), 0, 0); walls.add(sw); }); }
  const baff = new T.Group(); site.add(baff); for (let i = 0; i < 9; i++) { const p = X.box(0.08, 0.6, RD * K * 0.9, "#e0e7ff", { r: 1 }); p.position.set(-6 + i * 1.5, RH * K - 0.7, 0); baff.add(p); }
  const [mcv, mc] = canvas(400, 200), mtex = ctex(mcv);
  const mapP = new T.Mesh(new T.PlaneGeometry(RW * K, RD * K), new T.MeshBasicMaterial({ map: mtex, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); mapP.rotation.x = -Math.PI / 2; mapP.position.y = 0.06; mapP.renderOrder = 2; mapP.visible = false; site.add(mapP);
  const ringGeo = new T.TorusGeometry(1, 0.025, 6, 48); ringGeo.rotateX(Math.PI / 2);
  const mach = [], rings = [];
  function build(kind) {
    const g = new T.Group();
    if (kind === "crusher") { g.add(X.rbox(2.0, 1.6, 1.6, 0.08, "#2563eb", { r: 0.5 })); const hp = new T.Mesh(new T.CylinderGeometry(1.2, 0.6, 0.9, 4, 1, true), X.mat("#475569", { side: 2, m: 0.4 })); hp.rotation.y = Math.PI / 4; hp.position.y = 2.0; g.add(hp); [-1, 1].forEach((s) => { const f = X.cyl(0.65, 0.65, 0.14, "#334155", { m: 0.6 }); f.rotation.x = Math.PI / 2; f.position.set(0, 1.0, s * 0.88); g.add(f); g.userData.spin = (g.userData.spin || []).concat(f); }); }
    else if (kind === "mill") { const sh = X.cyl(1.0, 1.0, 3.2, "#64748b", { m: 0.5, r: 0.45 }); sh.rotation.z = Math.PI / 2; sh.position.set(1.6, 1.2, 0); const piv = new T.Group(); piv.position.set(0, 1.2, 0); g.add(piv); sh.position.set(0, 0, 0); piv.add(sh); g.userData.spin = [piv]; g.userData.ax = "x"; [-1, 1].forEach((s) => { const b = X.box(0.6, 0.8, 1.2, "#94a3b8"); b.position.x = s * 1.7; g.add(b); }); }
    else if (kind === "screen") { const d = X.box(2.4, 0.12, 1.4, "#16a34a", { m: 0.3 }); d.position.y = 1.1; d.rotation.z = 0.2; g.add(d); g.userData.shake = d; [-1, 1].forEach((s) => [-1, 1].forEach((t) => { const l = X.box(0.12, 1.1, 0.12, "#334155"); l.position.set(s * 1.0, 0, t * 0.6); g.add(l); })); }
    else if (kind === "comp") { g.add(X.rbox(1.8, 1.3, 1.1, 0.08, "#0ea5e9", { r: 0.5 })); const tk = X.cyl(0.4, 0.4, 1.5, "#cbd5e1", { m: 0.6 }); tk.rotation.z = Math.PI / 2; tk.position.set(0, 1.6, 0); g.add(tk); }
    else if (kind === "drill") { g.add(X.rbox(1.6, 0.6, 1.1, 0.08, "#eab308")); const m = X.box(0.18, 3.2, 0.18, "#ca8a04"); m.position.set(0.6, 0.6, 0); g.add(m); const rod2 = X.cyl(0.05, 0.05, 2.8, "#9ca3af", { m: 0.8 }); rod2.position.set(0.75, 0.2, 0); g.add(rod2); g.userData.shake = rod2; }
    else if (kind === "grinder") { const t = X.box(1.4, 0.9, 0.8, "#a16207"); g.add(t); const gr = X.cyl(0.15, 0.15, 0.06, "#cbd5e1", { m: 0.8 }); gr.rotation.x = Math.PI / 2; gr.position.set(0.2, 1.05, 0); g.add(gr); g.userData.spin = [gr]; g.userData.ax = "z"; }
    else if (kind === "weld") { g.add(X.box(1.2, 0.8, 0.8, "#475569")); const sp = X.sphere(0.12, "#bfdbfe", { e: "#93c5fd", ei: 3 }); sp.position.set(0, 0.95, 0); g.add(sp); g.userData.flash = sp; }
    else if (kind === "conv") { const b = X.box(3.6, 0.1, 0.8, "#111827"); b.position.y = 0.8; g.add(b); for (let i = 0; i < 4; i++) { const l = X.box(0.1, 0.8, 0.8, "#64748b"); l.position.x = -1.6 + i * 1.07; g.add(l); } }
    else { const h2 = X.cyl(0.7, 0.7, 0.9, "#64748b", { m: 0.4 }); g.add(h2); const bl = X.box(1.2, 0.05, 0.16, "#cbd5e1"); bl.position.y = 0.95; g.add(bl); g.userData.spin = [bl]; g.userData.ax = "y"; }
    return g;
  }
  const encl = X.box(2.8, 2.6, 2.4, X.glass()); site.add(encl); encl.visible = false; X.tag(encl, "Дуу тусгаарлах бүрээс (−15 дБ(A), нам давтамжид бага)");
  const bar = X.box(0.12, 2.2, 3.0, "#94a3b8", { r: 0.8 }); site.add(bar); bar.visible = false; X.tag(bar, "Дуу хаалт (шууд долгионыг хаана, сарнисан талбарт нөлөөгүй)");
  const workers = [0, 1, 2].map((i) => { const m = man(X, { k: K * 1.0, shirt: ["#f97316", "#0ea5e9", "#22c55e"][i] }); site.add(m.g);
    const muffs = new T.Group(); [-1, 1].forEach((s) => { const c = X.cyl(0.05 * m.H, 0.05 * m.H, 0.035 * m.H, "#dc2626", { r: 0.4 }); c.rotation.z = Math.PI / 2; c.position.set(s * 0.062 * m.H, 0.1 * m.H, 0); muffs.add(c); }); const band = new T.Mesh(new T.TorusGeometry(0.066 * m.H, 0.008 * m.H, 6, 20, Math.PI), X.mat("#111827")); band.position.y = 0.1 * m.H; muffs.add(band); m.neck.add(muffs);
    return { m, muffs }; });
  // дууны түвшин хэмжигч (штатив, салхины хамгаалалт), калибратор
  const slm = new T.Group(); site.add(slm);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; slm.add(seg(rod(X, 0.018, "#374151"), Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, 0, 0.75, 0)); }
  const body = X.rbox(0.16, 0.5, 0.08, 0.03, "#1f2937"); body.position.y = 0.75; slm.add(body);
  const mic = X.cyl(0.018, 0.02, 0.18, "#9ca3af", { m: 0.8 }); mic.position.y = 1.25; slm.add(mic);
  const ws = X.sphere(0.075, "#475569", { r: 1 }); ws.position.y = 1.43; slm.add(ws);
  const calib = X.cyl(0.045, 0.045, 0.22, "#facc15", { r: 0.4 }); slm.add(calib); calib.visible = false;
  X.tag(slm, "Дууны түвшин хэмжигч (1-р анги) — салхины хамгаалалттай, штатив дээр");
  const ov = X.overlay({ title: "Дууны түвшин хэмжигч", w: 230, h: 150 });
  const bd = board(X, 5.2, 2.5, { y: 2.3, px: 1024 }); X.add(bd.g, 3.4, 0, -3.3);
  const lbls = [0, 1, 2, 3].map(() => X.label("", [0, 0, 0]));

  /* ---- төлөв ---- */
  let Lc = null, offs = 0, calOk = false, st = "idle", tq = 0, E = 0, Ec = 0, cE = 0, cEc = 0, cT = 0, Leq = null, LCeq = null, Lpk = null, octM = null, decay = [], map = null, dose = null, fit = null, calT = 0, ph = 0, wsMeas = {};
  const ga = gate(6);
  const mpos = () => [clamp(+X.p.mx, 0.5, RW - 0.5), clamp(+X.p.mz, 0.5, RD - 0.5)];
  function recalc() { const [x, z] = mpos(); Lc = field(x, z); }
  function wsL(i) { const w = set0().ws[i]; return lvl(field(w[1], w[2])); }
  function place3D() {
    const S = set0(); walls.visible = !S.out; baff.visible = !S.out && X.p.ctl === "abs"; flr.material = X.mat(S.out ? "#b08d63" : "#9ca3af", { r: 0.9 });
    mach.forEach((g) => { site.remove(g); }); mach.length = 0;
    S.src.forEach(([n, LwA, , sx, sz], i) => { const g = SRCG[S.src[i][2]][i]; g.position.set(wx(sx), 0.03, wz(sz)); g.visible = true; site.add(g); mach.push(g); X.tag(g, `${i + 1}. ${n}: L_WA = ${LwA} дБ(A)${on(i) ? "" : " (унтраасан)"}`); lbls[i].obj = null; lbls[i].pos = [wx(sx), 2.6, wz(sz)]; setL(lbls[i], `${i + 1}. ${n}${on(i) ? "" : " ✕"}`); });
    Object.values(SRCG).forEach((arr) => arr.forEach((g) => { if (!mach.includes(g)) g.visible = false; }));
    const s0 = S.src[0]; encl.visible = X.p.ctl === "encl"; encl.position.set(wx(s0[3]), 0.03, wz(s0[4])); bar.visible = X.p.ctl === "bar"; bar.position.set(wx(s0[3] + 2.2), 0.03, wz(s0[4]));
    S.ws.forEach(([, x, z], i) => { const w = workers[i]; w.m.g.position.set(wx(x), 0.03, wz(z)); w.m.g.rotation.y = Math.atan2(wx(s0[3]) - wx(x), wz(s0[4]) - wz(z)); w.muffs.visible = X.p.prot === "muff"; });
    const [x, z] = mpos(); slm.position.set(wx(x), 0.03, wz(z));
    rings.forEach((r, i) => { const si = (i / 3) | 0, src = S.src[si]; r.visible = on(si); r.position.set(wx(src[3]), 1.0, wz(src[4])); r.material.color.copy(X.col(heat(clamp((src[1] - (si === 0 && X.p.ctl === "encl" ? 15 : 0) - 90) / 30, 0, 1)))); });
  }
  const SRCG = {}; Object.keys(SH).forEach((k) => { SRCG[k] = [0, 1, 2, 3].map(() => { const g = build(k); g.visible = false; site.add(g); return g; }); });
  for (let i = 0; i < 12; i++) { const r = new T.Mesh(ringGeo, basic(X, { c: "#f59e0b", op: 0.5 })); r.userData.ph = (i % 3) / 3; site.add(r); rings.push(r); }
  function chartDecay() { X.chartCfg({ x: "Зай r, м (1-р эх үүсвэрээс)", y: "L_A, дБ(A)", type: "both", xr: [0, 17], yr: null, series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Чөлөөт талбар (−6 дБ/2r)", c: "#94a3b8" }, { n: "Өрөөний загвар (шууд + сарнисан)", c: "#16a34a" }], lines: [{ y: 85, n: "85 дБ(A)", c: "#dc2626" }, { y: 80, n: "80", c: "#f59e0b" }] }); }
  function drawMap() { const c = mc; c.clearRect(0, 0, 400, 200); if (!map) { mtex.needsUpdate = true; return; } const nx = map.nx, nz = map.nz, cw = 400 / nx, ch = 200 / nz;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = map.L[j * nx + i]; c.fillStyle = heat(clamp((v - 70) / 40, 0, 1)); c.fillRect(i * cw, j * ch, cw + 1, ch + 1); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; [80, 85, 90, 100].forEach((lv) => { for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = map.L[j * nx + i], b = map.L[j * nx + i + 1], d = map.L[(j + 1) * nx + i]; if ((a - lv) * (b - lv) < 0 || (a - lv) * (d - lv) < 0) c.fillRect(i * cw + cw / 2 - 1, j * ch + ch / 2 - 1, 2.5, 2.5); } });
    txt(c, "85 дБ(A)-ийн бүс — улаан/улбар", 8, 14, { f: F(13, 800), c: "#0f172a", halo: "#fff" }); mtex.needsUpdate = true; }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Октавын спектр (Lp, дБ)", 16, 26, { f: F(24, 800) });
      const L = octM || Lc, P = PROT[X.p.prot], S2 = [{ pts: OCT.map((f, i) => [f, L[i]]), c: "#334155", w: 3, dots: 5 }, { pts: OCT.map((f, i) => [f, L[i] + AW[i]]), c: "#2563eb", w: 3, dots: 5 }];
      if (P.SNR) S2.push({ pts: OCT.map((f, i) => [f, L[i] + AW[i] - (P.m[i] - P.s[i])]), c: "#16a34a", w: 3, dots: 5, dash: [8, 5] });
      gplot(c, 4, 40, 500, H - 44, S2, { logx: true, xr: [50, 10000], xt: OCT, xlab: (v) => v >= 1000 ? v / 1000 + "k" : String(v), yr: [20, 125], xl: "f, Гц", yl: "L, дБ", fs: 16, lines: [{ y: 85, c: "#dc2626" }],
        over: (sx, sy) => { txt(c, "Z (жингүй)", sx(70), sy(122), { f: F(14, 800), c: "#334155", b: "top" }); txt(c, "A-жин", sx(400), sy(122), { f: F(14, 800), c: "#2563eb", b: "top" }); if (P.SNR) txt(c, "хамгаалалттай", sx(1600), sy(122), { f: F(14, 800), c: "#16a34a", b: "top" }); } });
      const x0 = 520; txt(c, "Ээлжийн тун (L_c 85 дБ(A), q = 3 дБ)", x0, 26, { f: F(22, 800) });
      if (dose) { const pts = [[0, 0]]; let t = 0, d = 0; dose.ws.forEach((w) => { const n = 12; for (let k = 1; k <= n; k++) pts.push([t + w.t * k / n, d + w.d * k / n]); t += w.t; d += w.d; });
        gplot(c, x0, 40, W - x0 - 8, H - 44, [{ pts, c: "#7c3aed", w: 3 }], { xr: [0, Math.max(8, t)], yr: [0, Math.max(120, d * 1.1)], xl: "t, ц", yl: "Тун, %", fs: 16, lines: [{ y: 100, n: "100 %", c: "#dc2626" }],
          over: (sx, sy) => txt(c, `L_EX,8h = ${dose.LEX.toFixed(1)} дБ(A) · тун ${dose.D.toFixed(0)} %`, sx(0.2), sy(Math.max(120, d * 1.1)) + 16, { f: F(17, 800), c: "#0f172a", halo: "#fff" }) });
      } else txt(c, "«Тун тооцоолох» — 3 ажлын байрны L_Aeq × хугацаа", x0, 140, { f: F(18, 700), c: "#64748b" });
    });
  }
  function drawOv(LAF) {
    const c = ov.ctx; c.fillStyle = "#0b1220"; c.fillRect(0, 0, 230, 150);
    txt(c, `L${X.p.wt}${X.p.resp}`, 12, 18, { f: F(13, 800), c: "#93c5fd" }); txt(c, calOk ? "CAL ✓" : `CAL ? (${offs >= 0 ? "+" : ""}${offs.toFixed(1)})`, 218, 18, { f: F(12, 800), c: calOk ? "#86efac" : "#fca5a5", a: "right" });
    txt(c, Number.isFinite(LAF) ? LAF.toFixed(1) : "—", 115, 62, { f: F(44, 800), c: "#e2e8f0", a: "center" }); txt(c, X.p.wt === "A" ? "дБ(A)" : X.p.wt === "C" ? "дБ(C)" : "дБ(Z)", 200, 76, { f: F(13, 700), c: "#94a3b8", a: "right" });
    const u = st === "leq" ? clamp(cT / 30, 0, 1) : Leq != null ? 1 : 0; c.fillStyle = "#1e293b"; c.fillRect(12, 98, 206, 10); c.fillStyle = "#38bdf8"; c.fillRect(12, 98, 206 * u, 10);
    txt(c, `Leq ${st === "leq" ? (10 * lg(cE / Math.max(cT, 1e-6)) + (calOk ? 0 : offs)).toFixed(1) : Leq != null ? Leq.toFixed(1) : "—"}  LCpk ${Lpk != null ? Lpk.toFixed(0) : "—"}`, 12, 126, { f: F(14, 800), c: "#e2e8f0" });
    txt(c, st === "leq" ? `${cT.toFixed(0)}/30 с` : st === "cal" ? "94.0 дБ @ 1 кГц" : "", 218, 140, { f: F(11, 700), c: "#94a3b8", a: "right" });
  }
  function doDecay() {
    const S = set0(), s0 = S.src[0], dirx = s0[3] < RW / 2 ? 1 : -1, pts = [], th = [], rm = [];
    if (!on(0)) { X.note("1-р эх үүсвэр унтраалттай", true); return; }
    const Lw = lwOct(s0[2], s0[1]), LwA = wsum(Lw, AW), L1 = lvl(field(s0[3] + dirx * 1, s0[4], 0)).A;
    [1, 2, 4, 8, 16].forEach((r) => { const x = s0[3] + dirx * r; if (x < 0.3 || x > RW - 0.3) return; const LA = lvl(field(x, s0[4])).A + RN.g() * 0.4 + (calOk ? 0 : offs); pts.push([r, +LA.toFixed(1)]); X.row([`r = ${r} м`, +LA.toFixed(1), "—", "—", "—", "—", "—"]); });
    for (let r = 1; r <= 16; r += 0.5) { th.push([r, +(L1 - 20 * lg(r)).toFixed(2)]); const R = Rroom(); rm.push([r, +(LwA + 10 * lg(2 / (4 * Math.PI * r * r) + (Number.isFinite(R) ? 4 / R : 0))).toFixed(2)]); }
    decay = pts; chartDecay(); X.plotSet(0, pts); X.plotSet(1, th); X.plotSet(2, rm); X.step(2);
    const d12 = pts.length > 1 ? pts[0][1] - pts[1][1] : 0, d48 = pts.length > 3 ? pts[2][1] - pts[3][1] : 0;
    X.note(`1→2 м: −${d12.toFixed(1)} дБ, 4→8 м: −${d48.toFixed(1)} дБ${S.out ? " (чөлөөт талбар ≈ −6)" : " — сарнисан талбар бууралтыг зогсооно"}`);
  }
  function doDose() {
    const t = [+X.p.t1, +X.p.t2, +X.p.t3], Te = t.reduce((s, v) => s + v, 0); if (Te <= 0) { X.note("Хугацаа 0", true); return; }
    const ws = set0().ws.map(([n], i) => { const L = wsMeas[i] ?? wsL(i).A, Tp = 8 / 2 ** ((L - 85) / 3), pa = t[i] * 4e-10 * 10 ** (L / 10); return { n, L, t: t[i], Tp, d: 100 * t[i] / Tp, pa, m: wsMeas[i] != null }; });
    const LEX = 10 * lg(ws.reduce((s, w) => s + w.t * 10 ** (w.L / 10), 0) / 8), D = ws.reduce((s, w) => s + w.d, 0), LAeqTe = 10 * lg(ws.reduce((s, w) => s + w.t * 10 ** (w.L / 10), 0) / Te);
    dose = { ws, LEX, D, Te, LAeqTe, T100: Te * 100 / D }; const P = PROT[X.p.prot];
    ws.forEach((w, i) => { const pr = P.SNR ? protect(field(set0().ws[i][1], set0().ws[i][2]), X.p.prot) : null; X.row([w.n + (w.m ? "" : " (загвар)"), +w.L.toFixed(1), "—", +w.t.toFixed(2), +w.pa.toFixed(3), +w.d.toFixed(1), pr ? +pr.eff.toFixed(1) : "—"]); });
    X.step(4); drawBoard();
    X.result(`L<sub>EX,8h</sub> = 10·lg((1/8)·Σt<sub>i</sub>·10<sup>L<sub>i</sub>/10</sup>) = <b>${LEX.toFixed(1)} дБ(A)</b> (T<sub>e</sub> = ${Te.toFixed(1)} ц, L<sub>Aeq,Te</sub> = ${LAeqTe.toFixed(1)}); тун = <b>${D.toFixed(0)} %</b> → 100 % хүрэх хугацаа ${dose.T100.toFixed(1)} ц. ` +
      `${LEX >= 87 ? "<b>Хязгаарын утга 87 дБ(A)-аас хэтэрсэн</b> (чихэнд, хамгаалалтыг тооцоод шалгана)" : LEX >= 85 ? "Дээд үйлчлэх утга 85 дБ(A)-аас дээш — сонсгол хамгаалах хэрэгсэл заавал, дуу чимээний бүс тэмдэглэх" : LEX >= 80 ? "Доод үйлчлэх утга 80 дБ(A)-аас дээш — хэрэгсэл олгох, сургалт" : "Үйлчлэх утгаас доош"}. Хугацааг хоёр дахин багасгавал ердөө 3 дБ-ээр буурна.`);
  }
  function doFit() {
    const P = PROT[X.p.prot]; if (!P.SNR) { X.note("Сонсгол хамгаалах хэрэгсэл сонго", true); return; }
    const L = octM || Lc, pr = protect(L, X.p.prot), Lex = dose ? dose.LEX : pr.LA; fit = pr; X.step(5);
    const tgt = pr.eff < 65 ? "хэт хамгаалалт (< 65) — дохио, яриа сонсогдохгүй" : pr.eff <= 80 ? "зорилтот 70–80 дБ(A)-д" : "хангалтгүй (> 80)";
    X.result(`${P.n}: L<sub>A</sub> = ${pr.LA.toFixed(1)}, L<sub>C</sub> = ${pr.LC.toFixed(1)} дБ (L<sub>C</sub> − L<sub>A</sub> = ${(pr.LC - pr.LA).toFixed(1)}). SNR арга: L′<sub>A</sub> = L<sub>C</sub> − SNR = <b>${pr.snr.toFixed(1)}</b>; HML: PNR = ${pr.PNR.toFixed(1)} → <b>${pr.hml.toFixed(1)}</b>; октавын арга (APV = m − s): <b>${pr.oct.toFixed(1)} дБ(A)</b>. ` +
      `Зүүх хугацаа ${(+X.p.wear).toFixed(0)} % → бодит L′<sub>A</sub> = <b>${pr.eff.toFixed(1)} дБ(A)</b> (бууралт ${(pr.LA - pr.eff).toFixed(1)} дБ) — ${tgt}.${+X.p.wear < 100 ? " Хэрэгслийг богино хугацаанд тайлах нь хамгаалалтын ихэнхийг үгүй хийдэг." : ""}${X.p.set === "mill" ? " Тээрмийн нам давтамжийн дуунд SNR арга ба октавын арга ялгаатай." : ""} (L<sub>EX,8h</sub> ≈ ${Lex.toFixed(1)})`);
  }
  function doMap() { const nx = 40, nz = 20, Lm = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) Lm.push(lvl(field((i + 0.5) * RW / nx, (j + 0.5) * RD / nz)).A); map = { nx, nz, L: Lm }; mapP.visible = true; drawMap(); X.note(`Дуу чимээний зураг: ${Lm.filter((v) => v >= 85).length * 100 / Lm.length | 0} % талбай ≥ 85 дБ(A)`); }

  const I = {
    title: "Дуу чимээний хэмжилт: эквивалент түвшин, ээлжийн өртөлт ба тун, октавын шинжилгээ, сонсгол хамгаалах хэрэгсэл",
    goal: "Дууны түвшин хэмжигчийг калибрлаж ажлын байруудад <b>L<sub>Aeq</sub>, L<sub>Cpeak</sub></b>, октавын зурвасын түвшинг хэмжих; эх үүсвэрүүдийн нийлбэр, зайнаас хамаарах бууралтыг шалгах; ажлын үе шатуудын хугацаагаар <b>ээлжийн өртөлт L<sub>EX,8h</sub>, тун (%)</b>-г тооцоолж хязгаартай харьцуулах; чихэвч/бөглөөний <b>SNR, HML, октавын аргаар</b> хамгаалалттай түвшинг тооцож тохирох хэрэгслийг сонгох; дуу чимээний зураг гаргаж инженерийн арга хэмжээг үнэлэх.",
    kit: ["Дууны түвшин хэмжигч (1/2-р анги, A/C жин, Fast/Slow, 1/1 октавын шүүлтүүр)", "Акустик калибратор 94 дБ/1 кГц", "Салхины хамгаалалт, штатив", "Хувийн дуу чимээний дозиметр", "Чихэвч, бөглөөний дээж (SNR-ийн шошготой)", "Туузан метр", "Цехийн дуу чимээний эх үүсвэрүүд"],
    theory: "<p>L<sub>p</sub> = 20·lg(p/p<sub>0</sub>), p<sub>0</sub> = 20 мкПа. <b>Нийлбэр:</b> L = 10·lg(Σ10<sup>L<sub>i</sub>/10</sup>) — хоёр ижил эх үүсвэр +3 дБ; 10 дБ-ээр бага эх үүсвэр +0.4 дБ.</p>" +
      "<p><b>Зай:</b> цэгэн эх үүсвэр, чөлөөт талбар L<sub>2</sub> = L<sub>1</sub> − 20·lg(r<sub>2</sub>/r<sub>1</sub>) (2 дахин холдоход −6 дБ; шугаман −3); L<sub>p</sub> = L<sub>W</sub> − 20·lg r − 11 (бөмбөрцөг) / −8 (хагас бөмбөрцөг). Битүү өрөөнд сарнисан талбар бууралтыг зогсооно: L<sub>p</sub> = L<sub>W</sub> + 10·lg(Q/(4πr²) + 4/R), R = S·ᾱ/(1 − ᾱ).</p>" +
      "<p><b>A-жин (дБ):</b> 63 Гц −26.2, 125 −16.1, 250 −8.6, 500 −3.2, 1к 0, 2к +1.2, 4к +1.0, 8к −1.1; L<sub>A</sub> = 10·lg(Σ10<sup>(L<sub>oct</sub> + A)/10</sup>). L<sub>Aeq,T</sub> = 10·lg((1/T)·∫10<sup>L/10</sup>dt).</p>" +
      "<p><b>Өдрийн өртөлт:</b> L<sub>EX,8h</sub> = L<sub>Aeq,Te</sub> + 10·lg(T<sub>e</sub>/8) = 10·lg((1/8)·Σt<sub>i</sub>·10<sup>L<sub>i</sub>/10</sup>). Тун % = 100·Σ(t<sub>i</sub>/T<sub>perm,i</sub>), T<sub>perm</sub> = 8/2<sup>(L − L<sub>c</sub>)/q</sup> (L<sub>c</sub> 85 дБ(A), q = 3 дБ; OSHA 90/5). Хязгаар (ЕХ): доод/дээд үйлчлэх 80/85 дБ(A) ба 135/137 дБ(C) оргил, хязгаар 87 дБ(A) чихэнд; Монгол (MNS) 80–85 дБ(A) — шалгах.</p>" +
      "<p><b>Сонсгол хамгаалах хэрэгсэл (ISO 4869-2):</b> SNR: L′<sub>A</sub> = L<sub>C</sub> − SNR; HML: (L<sub>C</sub> − L<sub>A</sub>)-аас PNR; октав: L′<sub>A</sub> = 10·lg(Σ10<sup>(L<sub>oct</sub> + A − (m<sub>f</sub> − s<sub>f</sub>))/10</sup>). Зүүх хугацааны нөлөө: 30 дБ-ийн хэрэгслийг 8 ц-ээс 30 мин тайлбал үр дүн ≈ 12 дБ. Зорилт L′<sub>A</sub> 70–80 дБ (&lt; 65 хэт хамгаалалт). Ердийн эх үүсвэр дБ(A): хацарт бутлуур 100–105, өрмийн машин 100–110, бөмбөлөгт тээрэм 98–105, компрессор 90–95, самосвалын кабин 78–85, гагнуур 85–95. Дуу чимээнээс үүдэлтэй сонсгол бууралт — 4 кГц-ийн «ховил».</p>",
    safety: "85 дБ(A)-аас дээш бүсэд хэмжилт хийхдээ өөрөө сонсгол хамгаалах хэрэгсэл зүүх; хэмжигчийг биеэс хол (ойлт) барих; эргэх тоног төхөөрөмжид ойртохгүй; импульсийн дуу чимээ (тэсэлгээ, цохилт)-нд онцгой анхаарах.",
    steps: ["Хэмжигчийг калибратороор 94 дБ-д шалгана", "Ажлын байр бүрт ажилтны чихний түвшинд L_Aeq, L_Cpeak-ийг хэмжинэ", "Нэг эх үүсвэрээс 1, 2, 4, 8 м зайд хэмжиж бууралтыг шалгана", "Гол эх үүсвэрт октавын шинжилгээ хийнэ", "Ажлын үе шатуудын хугацаагаар L_EX,8h, тунг тооцоолно", "Сонсгол хамгаалах хэрэгслийн хамгаалалттай түвшинг тооцож сонгон, арга хэмжээ санал болгоно"],
    params: [
      { k: "set", n: "Эх үүсвэрийн бүрдэл", opts: Object.entries(SETS).map(([k, v]) => [k, v.n]), v: "crush" },
      { k: "s1", n: "Эх үүсвэр №1 (гол) асаалттай", bool: true, v: true }, { k: "s2", n: "Эх үүсвэр №2", bool: true, v: true }, { k: "s3", n: "Эх үүсвэр №3", bool: true, v: true }, { k: "s4", n: "Эх үүсвэр №4", bool: true, v: true },
      { k: "mx", n: "Хэмжих цэг x", u: "м", min: 0.5, max: 19.5, step: 0.1, v: 6.5 }, { k: "mz", n: "Хэмжих цэг z", u: "м", min: 0.5, max: 9.5, step: 0.1, v: 4.6 },
      { k: "wt", n: "Давтамжийн жин", opts: [["A", "A"], ["C", "C"], ["Z", "Z (жингүй)"]], v: "A" },
      { k: "resp", n: "Хугацааны хариу", opts: [["F", "Fast (125 мс)"], ["S", "Slow (1 с)"]], v: "F" },
      { k: "t1", n: "Хугацаа: ажлын байр 1", u: "ц", min: 0, max: 12, step: 0.25, v: 4 }, { k: "t2", n: "Хугацаа: ажлын байр 2", u: "ц", min: 0, max: 12, step: 0.25, v: 3 }, { k: "t3", n: "Хугацаа: ажлын байр 3", u: "ц", min: 0, max: 12, step: 0.25, v: 1 },
      { k: "prot", n: "Сонсгол хамгаалах хэрэгсэл", opts: Object.entries(PROT).map(([k, v]) => [k, v.n]), v: "none" },
      { k: "wear", n: "Зүүх хугацаа (өртөлтийн)", u: "%", min: 50, max: 100, step: 1, v: 100 },
      { k: "ctl", n: "Инженерийн арга хэмжээ", opts: [["none", "Байхгүй"], ["encl", "1-р эх үүсвэрийг бүрхэх (−15 дБ)"], ["bar", "Дуу хаалт"], ["abs", "Шингээлт (өрөөний тогтмол ↑)"]], v: "none" },
      { k: "drift", n: "Хэмжигчийн шилжилт (калибровкын өмнө)", u: "дБ", min: -1, max: 1, step: 0.1, v: 0.6 },
    ],
    actions: [{ k: "cal", n: "Калибрлах (94 дБ)", pri: true, icon: "check" }, { k: "meas", n: "Хэмжих (30 с L_eq)", icon: "play" }, { k: "decay", n: "Зайн бууралт 1–2–4–8–16 м", icon: "chart" }, { k: "oct", n: "Октавын шинжилгээ", icon: "search" }, { k: "walk", n: "Тороор алхах (дуу чимээний зураг)", icon: "eye" }, { k: "dose", n: "Тун тооцоолох", icon: "timer" }, { k: "fit", n: "Хамгаалах хэрэгслийг үнэлэх", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Зай r, м (1-р эх үүсвэрээс)", y: "L_A, дБ(A)", type: "both", series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Чөлөөт талбар", c: "#94a3b8" }, { n: "Өрөөний загвар", c: "#16a34a" }] },
    cols: ["Ажлын байр", "L_Aeq, дБ(A)", "L_Cpeak, дБ(C)", "t, ц", "Хувь нэмэр, Pa²·ц", "Тун, %", "Хамгаалалттай L′_A"],
    view: { pos: [0, 9.2, 13.6], target: [0, 1.0, -0.3] },
    reset() { offs = +X.p.drift; calOk = false; st = "idle"; Leq = LCeq = Lpk = null; octM = null; decay = []; map = null; dose = null; fit = null; wsMeas = {}; E = Ec = 0; mapP.visible = false; recalc(); place3D(); chartDecay(); X.plotClear(); X.result(null); drawBoard(); drawMap(); },
    onParam(k) {
      if (k === "drift" && !calOk) offs = +X.p.drift;
      if (k === "set") { wsMeas = {}; dose = null; map = null; mapP.visible = false; octM = null; drawMap(); }
      if (["s1", "s2", "s3", "s4", "ctl", "set"].includes(k)) { wsMeas = {}; if (map) doMap(); }
      if (["mx", "mz", "s1", "s2", "s3", "s4", "ctl", "set"].includes(k)) { octM = null; Leq = null; }
      recalc(); place3D(); drawBoard();
    },
    onAction(k) {
      if (st !== "idle" && k !== "rec") { X.note("Хэмжилт явагдаж байна", true); return; }
      if (k === "cal") { st = "cal"; tq = 0; calT = 0; }
      else if (k === "meas") { if (!calOk) X.note("Хэмжигчийг калибрлаагүй — уншилт шилжилттэй байж болно", true); st = "leq"; cE = cEc = cT = 0; Lpk = -Infinity; }
      else if (k === "decay") doDecay();
      else if (k === "oct") { octM = Lc.map((v) => v + RN.g() * 0.3 + (calOk ? 0 : offs)); X.step(3); drawBoard(); const l = lvl(octM); X.note(`Октав: L_A ${l.A.toFixed(1)}, L_C ${l.C.toFixed(1)}, L_Z ${l.Z.toFixed(1)} дБ; L_C − L_A = ${(l.C - l.A).toFixed(1)} дБ${l.C - l.A > 5 ? " (нам давтамж давамгай)" : ""}`); }
      else if (k === "walk") doMap();
      else if (k === "dose") doDose();
      else if (k === "fit") doFit();
      else if (k === "rec") { if (Leq == null) { X.note("Эхлээд «Хэмжих (30 с)»", true); return; } const [x, z] = mpos(), wsI = set0().ws.findIndex(([, a, b]) => Math.hypot(a - x, b - z) < 1.2), pr = PROT[X.p.prot].SNR ? protect(Lc, X.p.prot) : null; X.row([wsI >= 0 ? set0().ws[wsI][0] : `(${x.toFixed(1)}; ${z.toFixed(1)}) м`, +Leq.toFixed(1), +Lpk.toFixed(1), "—", "—", "—", pr ? +pr.eff.toFixed(1) : "—"]); }
    },
    tick(dt, t) {
      const lv = lvl(Lc), Lw = X.p.wt === "A" ? lv.A : X.p.wt === "C" ? lv.C : lv.Z, imp = impulsive();
      ph += dt; const burst = imp && (ph % 0.28) < 0.04 ? 10 ** 1.1 : 1, ein = 10 ** (Lw / 10) * Math.exp(0.35 * RN.g()) * burst, tau = X.p.resp === "S" ? 1 : 0.125;
      E += (ein - E) * Math.min(1, dt / tau); const LAF = 10 * lg(E) + (calOk ? 0 : offs);
      if (st === "cal") { tq += dt; calib.visible = true; calib.position.set(0, 1.25 + 0.4 * (1 - clamp(tq / 0.8, 0, 1)), 0);
        if (tq > 2.2) { const rd = 94 + offs; calOk = true; offs = 0; st = "idle"; calib.visible = false; X.step(0); X.note(`Калибратор 94.0 дБ → уншилт ${rd.toFixed(1)} дБ; ${Math.abs(rd - 94) > 0.05 ? `${(94 - rd).toFixed(1)} дБ засвар оруулав` : "засвар шаардлагагүй"}`); } }
      else if (st === "leq") { const sp = 3, d = dt * sp; cT += d; cE += 10 ** (lv.A / 10) * Math.exp(0.35 * RN.g()) * burst * d; cEc += 10 ** (lv.C / 10) * Math.exp(0.3 * RN.g()) * d;
        const pk = lv.C + (imp ? 22 : 9) + RN.g() * 1.5 + (calOk ? 0 : offs); if (pk > Lpk) Lpk = pk;
        if (cT >= 30) { st = "idle"; Leq = 10 * lg(cE / cT) + (calOk ? 0 : offs); LCeq = 10 * lg(cEc / cT) + (calOk ? 0 : offs); const [x, z] = mpos(), wsI = set0().ws.findIndex(([, a, b]) => Math.hypot(a - x, b - z) < 1.2); if (wsI >= 0) wsMeas[wsI] = Leq; X.step(1);
          X.note(`L_Aeq,30с = ${Leq.toFixed(1)} дБ(A), L_Ceq = ${LCeq.toFixed(1)}, L_Cpeak = ${Lpk.toFixed(1)} дБ(C)${Lpk > 137 ? " — оргил хязгаар 137 дБ(C)-ээс хэтэрсэн!" : Lpk > 135 ? " — дээд үйлчлэх оргил 135-аас дээш" : ""}${wsI >= 0 ? " (" + set0().ws[wsI][0] + ")" : ""}`); X.sync(); } }
      rings.forEach((r) => { if (!r.visible) return; const u = (t * 0.8 + r.userData.ph) % 1, s = 0.3 + u * 2.6; r.scale.set(s, s, s); r.material.opacity = 0.55 * (1 - u); });
      mach.forEach((g, i) => { if (!on(i)) return; for (const s of g.userData.spin || []) { const ax = g.userData.ax || "x"; s.rotation[ax === "y" ? "y" : ax === "z" ? "z" : "x"] += dt * 4; } if (g.userData.shake) g.userData.shake.position.x = (g.userData.shake.userData.x0 ??= g.userData.shake.position.x) + Math.sin(t * 60) * 0.02; if (g.userData.flash) g.userData.flash.visible = Math.sin(t * 37) > 0; });
      if (ga(dt)) drawOv(LAF);
    },
    read() {
      const lv = lvl(Lc), d = (calOk ? 0 : offs), P = PROT[X.p.prot], pr = P.SNR ? protect(Lc, X.p.prot) : null, S = set0();
      const combo = S.src.map(([n], i) => on(i) ? `${(i + 1)}: ${lvl(field(...mpos(), i)).A.toFixed(0)}` : null).filter(Boolean).join(", ");
      return [["L_AF (агшин)", (10 * lg(E) + d).toFixed(1), "дБ"], ["L_Aeq (30 с)", Leq != null ? Leq.toFixed(1) : st === "leq" ? `… ${cT.toFixed(0)} с` : "—", "дБ(A)"], ["L_Ceq / L_Cpeak", `${LCeq != null ? LCeq.toFixed(1) : (lv.C + d).toFixed(1)} / ${Lpk != null && Number.isFinite(Lpk) ? Lpk.toFixed(0) : "—"}`, "дБ(C)"],
        ["Октав 63…8к", (octM || Lc).map((v) => v.toFixed(0)).join(" "), "дБ"], ["Эх үүсвэр тус бүр (L_A)", combo || "—"], ["Нийлбэр L_A", (lv.A + d).toFixed(1), "дБ(A)"],
        ["L_EX,8h", dose ? dose.LEX.toFixed(1) : "—", "дБ(A)"], ["Тун", dose ? dose.D.toFixed(0) : "—", "%"], ["100 % хүрэх хугацаа", dose ? dose.T100.toFixed(1) : "—", "ц"], ["Шаардлагатай бууралт", dose ? Math.max(0, dose.LEX - 75).toFixed(1) : "—", "дБ"],
        ["L′_A: SNR / HML / октав", pr ? `${pr.snr.toFixed(1)} / ${pr.hml.toFixed(1)} / ${pr.oct.toFixed(1)}` : "—", "дБ(A)"], ["Бодит (зүүх хугацаатай)", pr ? pr.eff.toFixed(1) : "—", "дБ(A)"],
        ["Дүгнэлт", dose ? (dose.LEX >= 87 ? "хязгаараас хэтэрсэн" : dose.LEX >= 85 ? "дээд үйлчлэх утгаас дээш" : dose.LEX >= 80 ? "доод үйлчлэх утгаас дээш" : "үйлчлэх утгаас доош") : (lv.A >= 85 ? "≥ 85 дБ(A) бүс" : "—")]];
    },
    busy: () => st !== "idle",
    snap: () => ({ calOk, offs, Leq, LCeq, Lpk: Number.isFinite(Lpk) ? Lpk : null, octM, decay, wsMeas, dose: dose ? 1 : 0, map: map ? 1 : 0, fit: fit ? 1 : 0 }),
    load(s) { if (!s) return; st = "idle"; calOk = !!s.calOk; offs = +s.offs || 0; Leq = s.Leq ?? null; LCeq = s.LCeq ?? null; Lpk = s.Lpk ?? null; octM = Array.isArray(s.octM) ? s.octM.map(Number) : null; decay = Array.isArray(s.decay) ? s.decay : []; wsMeas = s.wsMeas && typeof s.wsMeas === "object" ? s.wsMeas : {}; recalc(); place3D(); if (s.map) doMap(); if (s.dose) { const rows = X.rows.slice(); doDose(); X.clearRows(); rows.forEach((r) => X.row(r)); } drawBoard(); },
    dispose() { st = "idle"; },
  };
  return I;
};

/* ======================= vib — Гар-бугуйн ба бүх биеийн доргио ======================= */
// 1/3 октавын төв давтамж ба давтамжийн жин (ISO 5349-1 W_h; ISO 2631-1 W_k, W_d)
const FH = [6.3, 8, 10, 12.5, 16, 20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250];
const WH = [0.727, 0.873, 0.951, 0.958, 0.896, 0.782, 0.647, 0.519, 0.411, 0.324, 0.256, 0.202, 0.16, 0.127, 0.101, 0.0799, 0.0634, 0.0503, 0.0398, 0.0314, 0.0245, 0.0186, 0.0135, 0.00894];
const FW = [0.5, 0.63, 0.8, 1, 1.25, 1.6, 2, 2.5, 3.15, 4, 5, 6.3, 8, 10, 12.5, 16, 20, 25, 31.5, 40, 50, 63, 80];
const WK = [418, 459, 477, 482, 484, 494, 531, 631, 804, 967, 1039, 1054, 1036, 988, 902, 768, 636, 513, 405, 314, 246, 186, 132].map((v) => v / 1000);
const WD = [853, 944, 992, 1011, 1008, 968, 890, 776, 642, 512, 409, 323, 253, 212, 161, 125, 100, 80, 63.5, 49.4, 38.8, 29.5, 21.1].map((v) => v / 1000);
OH.vib = (X) => {
  const RN = rng(5349), K = 1.15;
  const TOOLS = { jack: { n: "Гар перфоратор (jackleg)", a: 18, fb: 40, ax: [0.45, 0.35, 0.8] }, breaker: { n: "Цохилтот алх (breaker)", a: 14, fb: 25, ax: [0.4, 0.35, 0.85] }, grinder: { n: "Өнцгийн зүлгүүр", a: 5.5, fb: 100, ax: [0.6, 0.6, 0.5] }, saw: { n: "Гинжит хөрөө", a: 5.5, fb: 150, ax: [0.55, 0.5, 0.65] }, drill: { n: "Цахилгаан цохилтот өрөм", a: 9, fb: 50, ax: [0.5, 0.4, 0.75] } };
  const MACH = { truck: { n: "Автосамосвал 130 т", a: 0.5, f0: 2.2, ax: [0.45, 0.4, 1] }, dozer: { n: "Бульдозер", a: 0.95, f0: 3.4, ax: [1.05, 0.6, 1] }, lhd: { n: "LHD (далд ачигч)", a: 1.1, f0: 2.6, ax: [0.8, 0.7, 1] }, grader: { n: "Грейдер", a: 0.75, f0: 2.0, ax: [0.6, 0.6, 1] }, exc: { n: "Экскаватор", a: 0.42, f0: 4.0, ax: [0.6, 0.5, 1] } };
  const SEAT = { rigid: { n: "Хатуу суудал", fn: 8, z: 0.3, xy: 1.0 }, mech: { n: "Механик пүрштэй", fn: 1.6, z: 0.3, xy: 1.0 }, airT: { n: "Агаарын (жинд тохируулсан)", fn: 1.3, z: 0.3, xy: 0.9 }, airM: { n: "Агаарын (буруу тохируулсан)", fn: 2.4, z: 0.12, xy: 1.0 } };
  const hav = () => X.p.md !== "wbv";
  const trans = (f, s) => { const r = f / s.fn, z2 = (2 * s.z * r) ** 2; return Math.sqrt((1 + z2) / ((1 - r * r) ** 2 + z2)); };
  // HAV: тэнхлэг бүрийн жингүй 1/3 октав спектр (ачааллын давтамж + гармоник + өргөн зурвас), жигнэсэн нийлбэр нь нэрлэсэн утгатай тэнцүү
  function havSpec(key, extra = 1) {
    const t = TOOLS[key], u = FH.map((f) => { let a = 0.25 * (f / 100) ** 0.35; [1, 2, 3, 4].forEach((h, i) => { a += [1, 0.55, 0.3, 0.15][i] * Math.exp(-((Math.log(f / (t.fb * h))) ** 2) / 0.02); }); return a * (X.p.avh && f >= 25 ? 0.6 : 1); });
    const w = Math.sqrt(u.reduce((s, a, i) => s + (a * WH[i]) ** 2, 0)), n0 = Math.sqrt(t.ax.reduce((s, v) => s + v * v, 0)), sc = t.a * (X.p.cond === "worn" ? 1.4 : 1) * extra / (w * n0);
    const axes = t.ax.map((k) => u.map((a) => a * sc * k)), aw = axes.map((A) => Math.sqrt(A.reduce((s, a, i) => s + (a * WH[i]) ** 2, 0)));
    return { f: FH, W: WH, axes, aw, tot: Math.hypot(...aw), un: axes.map((A) => Math.sqrt(A.reduce((s, a) => s + a * a, 0))) };
  }
  // WBV: шалны спектр → суудлын шилжүүлэлт → W_d/W_k жин
  function wbvSpec() {
    const m = MACH[X.p.mach] || MACH.truck, s = SEAT[X.p.seat] || SEAT.mech, sp = (+X.p.spd / 30) ** 0.8 * (X.p.road === "rough" ? 1.6 : 1);
    const shape = FW.map((f) => 1 / (1 + ((f - m.f0) / 1.1) ** 2) + 0.18 * (f / 2) ** -0.3 + (X.p.mach === "dozer" ? 0.35 * Math.exp(-((Math.log(f / 10)) ** 2) / 0.05) : 0));
    const wz0 = Math.sqrt(shape.reduce((s2, a, i) => s2 + (a * WK[i] * trans(FW[i], SEAT.mech)) ** 2, 0)), sc = m.a * sp / wz0;
    const floor = [0, 1, 2].map((k) => shape.map((a) => a * sc * m.ax[k] * (k < 2 ? 0.9 : 1)));
    const seat = floor.map((A, k) => A.map((a, i) => a * (k === 2 ? trans(FW[i], s) : s.xy)));
    const Wt = [WD, WD, WK], aw = seat.map((A, k) => Math.sqrt(A.reduce((s2, a, i) => s2 + (a * Wt[k][i]) ** 2, 0))), awF = floor.map((A, k) => Math.sqrt(A.reduce((s2, a, i) => s2 + (a * Wt[k][i]) ** 2, 0)));
    return { f: FW, Wt, floor, seat, aw, awF, SEAT: aw[2] / awF[2], max: Math.max(1.4 * aw[0], 1.4 * aw[1], aw[2]) };
  }
  // WBV хугацааны дохио (60 с, 100 Гц) — цохилт, CF, VDV
  function wbvSignal(sp) {
    const fs = 100, n = 6000, k = sp.aw[2] >= Math.max(1.4 * sp.aw[0], 1.4 * sp.aw[1]) ? 2 : sp.aw[0] >= sp.aw[1] ? 0 : 1, fac = k === 2 ? 1 : 1.4, sig = new Float32Array(n), ph = FW.map(() => RN.u() * TAU);
    for (let i = 0; i < n; i++) { const t = i / fs; let a = 0; for (let b = 0; b < FW.length; b++) { if (FW[b] > 40) break; a += Math.SQRT2 * sp.seat[k][b] * sp.Wt[k][b] * Math.sin(TAU * FW[b] * t + ph[b]); } sig[i] = a * fac; }
    if (X.p.road === "rough") { let t0 = 2 + RN.u() * 4; while (t0 < 58) { const A = sp.aw[2] * (3 + RN.u() * 4) * (X.p.seat === "airM" ? 1.5 : X.p.seat === "airT" ? 0.7 : 1); for (let i = (t0 * fs) | 0; i < Math.min(n, (t0 + 1.5) * fs); i++) { const tt = i / fs - t0; sig[i] += A * fac * Math.exp(-tt * 3) * Math.sin(TAU * 2.5 * tt); } t0 += 3 + RN.u() * 7; } }
    let s2 = 0, s4 = 0, pk = 0; for (let i = 0; i < n; i++) { const a = sig[i]; s2 += a * a; s4 += a ** 4 / fs; pk = Math.max(pk, Math.abs(a)); }
    const rms = Math.sqrt(s2 / n); return { sig, rms, CF: pk / rms, VDV: Math.pow(s4, 0.25), k };
  }

  /* ---- 3D ---- */
  const left = new T.Group(); left.position.set(-4.2, 0, 0); X.g.add(left);
  const rock = X.box(1.4, 5.0, 6.0, "#78716c", { r: 1, flat: true }); rock.position.set(-3.4, 0, -0.6); left.add(rock);
  const flL = X.box(7.0, 0.05, 6.4, "#a8a29e", { r: 0.95 }); flL.position.set(0, 0, 0); left.add(flL);
  const wk = man(X, { k: K, shirt: "#f97316" }); left.add(wk.g); wk.g.position.set(0.3, 0.03, 0.3); wk.g.rotation.y = -Math.PI / 2;
  const handM = X.mat("#d9a07a", { r: 0.75 }), handW = X.mat("#f1f5f9", { e: "#e2e8f0", ei: 0.4 });
  const hands = []; wk.hand.forEach((h) => h.traverse((m) => { if (m.isMesh) hands.push(m); }));
  const toolG = new T.Group(); left.add(toolG); const TG = {};
  const mkT = (k, f) => { const g = new T.Group(); f(g); g.visible = false; toolG.add(g); TG[k] = g; };
  mkT("jack", (g) => { const b = X.cyl(0.12, 0.12, 1.2, "#334155", { m: 0.6 }); b.rotation.z = Math.PI / 2; b.position.set(-0.6, 0, 0); g.add(b); const st = X.cyl(0.03, 0.03, 1.6, "#d1d5db", { m: 0.9 }); st.rotation.z = Math.PI / 2; st.position.set(-2.0, 0, 0); g.add(st); g.add(seg(rod(X, 0.05, "#64748b", { m: 0.6 }), -0.7, -0.05, 0, -0.1, -2.05, 0.4)); const hd = X.box(0.12, 0.35, 0.12, "#111827"); hd.position.set(0.05, -0.17, 0); g.add(hd); });
  mkT("breaker", (g) => { const b = X.cyl(0.14, 0.14, 1.1, "#475569", { m: 0.6 }); b.position.set(-0.4, -1.75, 0); g.add(b); const ch = X.cyl(0.04, 0.02, 0.5, "#9ca3af", { m: 0.9 }); ch.position.set(-0.4, -2.2, 0); g.add(ch); const h = X.cyl(0.03, 0.03, 0.8, "#111827"); h.rotation.x = Math.PI / 2; h.position.set(-0.4, -0.62, 0); g.add(h); });
  mkT("grinder", (g) => { const b = X.cyl(0.07, 0.07, 0.6, "#16a34a"); b.rotation.z = Math.PI / 2; b.position.set(-0.3, 0, 0); g.add(b); const d = X.cyl(0.2, 0.2, 0.03, "#cbd5e1", { m: 0.8 }); d.position.set(-0.6, -0.08, 0); g.add(d); });
  mkT("saw", (g) => { g.add(X.rbox(0.5, 0.3, 0.25, 0.05, "#ea580c")); const bar2 = X.box(1.1, 0.12, 0.03, "#9ca3af", { m: 0.8 }); bar2.position.set(-0.75, 0.08, 0); g.add(bar2); });
  mkT("drill", (g) => { const b = X.rbox(0.6, 0.22, 0.16, 0.04, "#1d4ed8"); b.position.set(-0.3, -0.05, 0); g.add(b); const bt = X.cyl(0.02, 0.02, 0.5, "#9ca3af", { m: 0.9 }); bt.rotation.z = Math.PI / 2; bt.position.set(-0.85, 0.05, 0); g.add(bt); });
  const acc = new T.Group(); toolG.add(acc); acc.add(X.box(0.1, 0.1, 0.1, "#0f172a", { m: 0.4 }));
  [["#dc2626", [0, 0, -Math.PI / 2]], ["#16a34a", [0, 0, 0]], ["#2563eb", [Math.PI / 2, 0, 0]]].forEach(([c, r]) => { const a = arrow(X, 0.28, c, 0.015); a.rotation.set(...r); a.position.y = 0.05; acc.add(a); });
  X.tag(acc, "Гурван тэнхлэгт акселерометр (бариулын адаптертай): x — улаан, y — ногоон, z — цэнхэр");
  const bm = X.rbox(0.22, 0.3, 0.1, 0.03, "#111827"); bm.position.set(0.0, -0.02 * wk.H, 0.06 * wk.H); wk.pelvis.add(bm); X.tag(bm, "Хүний доргио хэмжигч (ISO 8041) — бүсэнд");
  // баруун: машины кабин (огтлол), суудал, жолооч
  const right = new T.Group(); right.position.set(3.6, 0, 0); X.g.add(right);
  const road = X.box(8.4, 0.05, 3.2, "#57534e", { r: 0.95 }); road.position.set(0, 0, 0.6); right.add(road);
  const holes = []; for (let i = 0; i < 6; i++) { const h = X.cyl(0.25, 0.25, 0.02, "#292524"); h.scale.set(1, 1, 0.6); h.position.set(-3.6 + i * 1.5, 0.04, 0.2 + (i % 2) * 0.6); right.add(h); holes.push(h); }
  const veh = new T.Group(); right.add(veh);
  const chas = X.rbox(5.4, 1.0, 2.6, 0.1, "#eab308", { r: 0.5 }); chas.position.set(0, 1.25, 0); veh.add(chas);
  const wheels = [[-1.8, 1.45], [-1.8, -1.45], [1.8, 1.45], [1.8, -1.45]].map(([x, z]) => { const w = X.cyl(0.95, 0.95, 0.6, "#111827", { r: 0.9 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.95, z); right.add(w); return w; });
  const cab = new T.Group(); cab.position.set(-1.2, 2.25, 0.2); veh.add(cab);
  cab.add(X.box(2.2, 0.1, 2.0, "#334155")); const cb = X.box(2.2, 2.2, 0.08, "#facc15", { r: 0.5 }); cb.position.set(0, 0.1, -1.0); cab.add(cb); const cr = X.box(2.2, 0.08, 2.0, "#facc15"); cr.position.y = 2.3; cab.add(cr);
  const cw = X.box(0.05, 1.0, 1.8, X.glass()); cw.position.set(-1.1, 1.1, 0); cab.add(cw);
  const blade = X.box(0.3, 1.2, 3.0, "#ca8a04", { m: 0.5 }); blade.position.set(-3.1, 0.3, 0); veh.add(blade); const bucket = X.box(0.9, 0.7, 2.6, "#a16207", { m: 0.4 }); bucket.position.set(-3.1, 0.6, 0); veh.add(bucket);
  const seatG = new T.Group(); seatG.position.set(0.2, 0.1, 0.1); cab.add(seatG);
  const spring = []; for (let i = 0; i < 5; i++) { const r = new T.Mesh(new T.TorusGeometry(0.16, 0.025, 6, 18), X.mat("#9ca3af", { m: 0.8 })); r.rotation.x = Math.PI / 2; seatG.add(r); spring.push(r); }
  const cush = new T.Group(); seatG.add(cush); cush.add(X.rbox(0.8, 0.18, 0.75, 0.06, "#1f2937", { r: 0.8 })); const back = X.rbox(0.8, 0.95, 0.15, 0.06, "#1f2937", { r: 0.8 }); back.position.set(0, 0.1, -0.38); cush.add(back);
  const pad = X.cyl(0.13, 0.13, 0.03, "#dc2626"); pad.position.y = 0.19; cush.add(pad); X.tag(pad, "Суудлын дэвсгэр мэдрэгч (SAE pad, гурван тэнхлэг)");
  const drv = man(X, { k: K * 0.95, shirt: "#0ea5e9", helmet: false }); drv.g.position.set(0, 0.2, 0.05); cush.add(drv.g); drv.set({ hp: [1.45, 1.45], kn: [1.45, 1.45], sh: [0.9, 0.9], el: [0.6, 0.6], dy: -0.0 });
  X.tag(cab, "Кабины огтлол: жолооч суспензитэй суудал дээр");
  const ov = X.overlay({ title: "Доргио хэмжигч", w: 230, h: 150 });
  const bd = board(X, 5.6, 2.4, { y: 3.6, px: 1024 }); X.add(bd.g, 0.2, 0, -3.2);
  const lblV = X.label("", [3.6, 5.6, 0.2]);

  /* ---- төлөв ---- */
  let calOk = false, mounted = false, st = "idle", tq = 0, runs = [], sig = null, res = null, list = [], pulse = 0;
  const ga = gate(6);
  const spec = () => hav() ? havSpec(X.p.tool) : wbvSpec();
  const EAV = () => hav() ? 2.5 : 0.5, ELV = () => hav() ? 5 : 1.15;
  const mean = () => { if (!runs.length) return null; const m = [0, 1, 2].map((k) => runs.reduce((s, r) => s + r[k], 0) / runs.length); return { ax: m, tot: hav() ? Math.hypot(...m) : Math.max(1.4 * m[0], 1.4 * m[1], m[2]) }; };
  function A8(a, T) { return a * Math.sqrt(T / 8); }
  function chartA8() { const m = mean(), a = m ? m.tot : null; X.chartCfg({ x: "Өдрийн өртөлтийн хугацаа T, ц", y: hav() ? "A(8), м/с²" : "A(8), м/с² (бүх бие)", type: "line", xr: [0, hav() ? 8 : 12], yr: null, series: [{ n: a ? "Хэмжсэн a → A(8)" : "Хэмжээгүй", c: "#2563eb" }, { n: "Одоогийн T", c: "#e11d48" }], lines: [{ y: EAV(), n: `EAV ${EAV()}`, c: "#f59e0b" }, { y: ELV(), n: `ELV ${ELV()}`, c: "#dc2626" }] });
    if (a) { const pts = []; for (let t = 0.1; t <= (hav() ? 8 : 12) + 1e-9; t += 0.1) pts.push([+t.toFixed(2), +A8(a, t).toFixed(3)]); X.plotSet(0, pts); X.plotSet(1, [[+X.p.T, +A8(a, +X.p.T).toFixed(3)]]); } }
  function drawBoard() {
    const sp = spec();
    bd.scr.set((c, W, H) => {
      if (hav()) { txt(c, `${TOOLS[X.p.tool].n}: 1/3 октав (z тэнхлэг), W_h жин`, 16, 24, { f: F(22, 800) });
        const z = sp.axes[2], S = [{ pts: sp.f.map((f, i) => [f, z[i]]), c: "#94a3b8", w: 3, dots: 4 }, { pts: sp.f.map((f, i) => [f, z[i] * WH[i]]), c: "#2563eb", w: 3, dots: 4 }, { pts: sp.f.map((f, i) => [f, WH[i] * Math.max(...z)]), c: "#16a34a", w: 2, dash: [8, 6] }];
        gplot(c, 4, 36, 560, H - 40, S, { logx: true, xr: [5, 1600], xt: [6.3, 16, 40, 100, 250, 630, 1250], yr: [0, Math.max(...z) * 1.1], xl: "f, Гц", yl: "a, м/с²", fs: 16, over: (sx, sy) => { txt(c, "жингүй", sx(400), sy(Math.max(...z) * 1.05), { f: F(15, 800), c: "#64748b" }); txt(c, "W_h-жигнэсэн", sx(400), sy(Math.max(...z) * 0.9), { f: F(15, 800), c: "#2563eb" }); txt(c, "W_h (харьц.)", sx(400), sy(Math.max(...z) * 0.75), { f: F(15, 800), c: "#16a34a" }); } });
        const T0 = 0.25, pts = []; const tb = TOOLS[X.p.tool]; for (let i = 0; i < 400; i++) { const t = i / 400 * T0, ph = (t * tb.fb) % 1; pts.push([t * 1000, sp.aw[2] * (Math.exp(-ph * 8) * Math.sin(TAU * 220 * t) * 3 + 0.4 * Math.sin(TAU * tb.fb * t))]); }
        gplot(c, 570, 36, W - 576, H - 40, [{ pts, c: "#7c3aed", w: 2 }], { xr: [0, 250], xl: "t, мс", yl: "a_z, м/с²", fs: 16 });
      } else { txt(c, `${(MACH[X.p.mach] || MACH.truck).n}: z тэнхлэг — шал ба суудал (W_k)`, 16, 24, { f: F(22, 800) });
        const S = [{ pts: sp.f.map((f, i) => [f, sp.floor[2][i]]), c: "#94a3b8", w: 3, dots: 4 }, { pts: sp.f.map((f, i) => [f, sp.seat[2][i]]), c: "#2563eb", w: 3, dots: 4 }, { pts: sp.f.map((f, i) => [f, sp.seat[2][i] * WK[i]]), c: "#16a34a", w: 3, dash: [8, 5] }];
        const ym = Math.max(...sp.seat[2], ...sp.floor[2]) * 1.1;
        gplot(c, 4, 36, 560, H - 40, S, { logx: true, xr: [0.5, 80], xt: [0.5, 1, 2, 4, 8, 16, 31.5, 63], yr: [0, ym], xl: "f, Гц", yl: "a, м/с²", fs: 16, over: (sx, sy) => { txt(c, "шал", sx(20), sy(ym * 0.92), { f: F(15, 800), c: "#64748b" }); txt(c, `суудал (SEAT ${sp.SEAT.toFixed(2)})`, sx(20), sy(ym * 0.8), { f: F(15, 800), c: "#2563eb" }); txt(c, "W_k-жигнэсэн", sx(20), sy(ym * 0.68), { f: F(15, 800), c: "#16a34a" }); } });
        if (sig) { const pts = []; for (let i = 0; i < 3000; i += 3) pts.push([i / 100, sig.sig[i]]); gplot(c, 570, 36, W - 576, H - 40, [{ pts, c: "#7c3aed", w: 1.5 }], { xr: [0, 30], xl: "t, с", yl: "a_w, м/с²", fs: 16, over: (sx, sy, X0, Y0) => txt(c, `CF ${sig.CF.toFixed(1)} · VDV₆₀ ${sig.VDV.toFixed(2)}`, X0 + 8, Y0 + 14, { f: F(16, 800), c: sig.CF > 9 ? "#dc2626" : "#0f172a", halo: "#fff" }) }); }
        else txt(c, "«Хэмжих» → 60 с-ийн дохио, цохилт, VDV", 600, 140, { f: F(18, 700), c: "#64748b" });
      }
    });
  }
  function drawOv() { const c = ov.ctx, m = mean(), sp = spec(); c.fillStyle = "#0b1220"; c.fillRect(0, 0, 230, 150);
    txt(c, hav() ? "HAV · W_h" : "WBV · W_d/W_k", 10, 16, { f: F(12, 800), c: "#93c5fd" }); txt(c, calOk ? "CAL ✓" : "CAL ?", 220, 16, { f: F(12, 800), c: calOk ? "#86efac" : "#fca5a5", a: "right" });
    const live = st === "meas" ? sp.aw.map((v) => v * (1 + 0.15 * Math.sin(pulse * 7 + v))) : m ? m.ax : null;
    ["x", "y", "z"].forEach((a, i) => txt(c, `a_w${a} ${live ? live[i].toFixed(2) : "—"}`, 12, 42 + i * 20, { f: F(14, 800), c: ["#fca5a5", "#86efac", "#93c5fd"][i] }));
    txt(c, live ? (hav() ? Math.hypot(...live) : Math.max(1.4 * live[0], 1.4 * live[1], live[2])).toFixed(2) : "—", 210, 66, { f: F(32, 800), c: "#e2e8f0", a: "right" }); txt(c, hav() ? "a_hv м/с²" : "a_w,max м/с²", 210, 92, { f: F(11, 700), c: "#94a3b8", a: "right" });
    txt(c, st === "meas" ? `хэмжилт ${(runs.length + 1)}/3 · ${(tq / 2 * 60).toFixed(0)} с` : `${runs.length} хэмжилт`, 12, 130, { f: F(12, 700), c: "#94a3b8" }); }
  function a8calc() {
    const m = mean(); if (!m) { X.note("Эхлээд хэмжилт хий", true); return; }
    const T = +X.p.T, a = m.tot; let A = A8(a, T), extra = "";
    if (hav() && X.p.tool2 !== "none" && +X.p.T2 > 0) { const a2 = havSpec(X.p.tool2).tot; A = Math.sqrt((a * a * T + a2 * a2 * +X.p.T2) / 8); extra = ` + ${TOOLS[X.p.tool2].n} (a_hv ${a2.toFixed(1)}, ${(+X.p.T2).toFixed(2)} ц)`; }
    const P = (A / EAV()) ** 2 * 100, tE = 8 * (EAV() / a) ** 2, tL = 8 * (ELV() / a) ** 2, Dy = 31.8 * A ** -1.06, sp = hav() ? null : wbvSpec();
    let vdv = null; if (!hav() && sig) vdv = sig.VDV * Math.pow(T * 3600 / 60, 0.25);
    res = { A, P, tE, tL, Dy, a, vdv, SEAT: sp?.SEAT };
    const nm = hav() ? TOOLS[X.p.tool].n : (MACH[X.p.mach] || MACH.truck).n;
    X.row([nm, +m.ax[0].toFixed(2), +m.ax[1].toFixed(2), +m.ax[2].toFixed(2), +a.toFixed(2), +T.toFixed(2), +A.toFixed(2), +P.toFixed(0), +tE.toFixed(2), +tL.toFixed(2)]); list.push([nm.slice(0, 14), +A.toFixed(2)]);
    X.step(4); X.step(5); const v = A >= ELV() ? "<b>хязгаарын утгаас (ELV) хэтэрсэн</b> — ажлыг зогсоож нэн даруй бууруулах" : A >= EAV() ? "<b>үйлчлэх (EAV) ба хязгаарын утгын хооронд</b> — техникийн/зохион байгуулалтын хөтөлбөр, эрүүл мэндийн хяналт" : "үйлчлэх утгаас доош";
    X.result(hav() ? `a<sub>hv</sub> = √(a<sub>hwx</sub>² + a<sub>hwy</sub>² + a<sub>hwz</sub>²) = <b>${a.toFixed(2)} м/с²</b>; A(8) = a<sub>hv</sub>·√(T/8)${extra} = <b>${A.toFixed(2)} м/с²</b> (оноо ${P.toFixed(0)}; 100 = EAV, 400 = ELV) → ${v}. EAV-д ${tE < 1 ? (tE * 60).toFixed(0) + " мин" : tE.toFixed(1) + " ц"}, ELV-д ${tL < 1 ? (tL * 60).toFixed(0) + " мин" : tL.toFixed(1) + " ц"}-д хүрнэ. Цагаан хурууны (HAVS, 10 %) далд үе D<sub>y</sub> = 31.8·A(8)<sup>−1.06</sup> ≈ <b>${Dy.toFixed(1)} жил</b>.${+X.p.amb < 0 ? ` ${X.p.amb} °C хүйтэнд судас агшиж эрсдэл нэмэгдэнэ — дулаан бээлий, бариул халаах.` : ""} Чичиргээг хоёр дахин бууруулах нь хугацааг 4 дахин богиносгохтой тэнцүү.` :
      `a<sub>w</sub>: x ${m.ax[0].toFixed(2)}, y ${m.ax[1].toFixed(2)}, z ${m.ax[2].toFixed(2)} м/с² → A(8) = max(1.4·a<sub>wx</sub>, 1.4·a<sub>wy</sub>, a<sub>wz</sub>)·√(T/8) = <b>${A.toFixed(2)} м/с²</b> → ${v}. SEAT = ${sp.SEAT.toFixed(2)} (${sp.SEAT > 1 ? "суудал резонанст өсгөж байна" : "суудал тусгаарлаж байна"}).${vdv != null ? ` CF = ${sig.CF.toFixed(1)}${sig.CF > 9 ? " (> 9 → VDV-ээр үнэлнэ)" : ""}; өдрийн VDV = ${vdv.toFixed(1)} м/с<sup>1.75</sup> (үйлчлэх 9.1, хязгаар 21).` : ""} EAV-д ${tE.toFixed(1)} ц, ELV-д ${tL.toFixed(1)} ц.`);
    chartA8(); X.sync();
  }
  function control() {
    if (hav()) { X.setParam("avh", true); X.setParam("cond", "new"); X.note("Арга хэмжээ: доргио багатай/шинэ багаж + доргио шингээгч бариул (бээлий 150 Гц-ээс доош бараг нөлөөгүй)"); }
    else { X.setParam("seat", "airT"); X.setParam("road", "smooth"); X.setParam("spd", Math.min(+X.p.spd, 25)); X.note("Арга хэмжээ: замын засвар, хурдыг 25 км/ц хүртэл хязгаарлах, жинд тохируулсан агаарын суудал"); }
    runs = []; sig = null; place(); drawBoard(); chartA8();
  }
  function place() {
    const h = hav(); left.visible = true; Object.entries(TG).forEach(([k, g]) => (g.visible = h && k === X.p.tool));
    const tk = X.p.tool, low = tk === "breaker";
    wk.set(low ? { tr: 0.35, sh: [0.9, 0.9], el: [0.6, 0.6], hp: [0.3, 0.3], kn: [0.4, 0.4] } : tk === "jack" ? { tr: 0.1, sh: [1.3, 1.1], el: [0.5, 0.3], hp: [0.15, -0.1], kn: [0.2, 0] } : { tr: 0.15, sh: [1.0, 1.0], el: [0.9, 0.9] });
    left.updateMatrixWorld(true); const hp = new T.Vector3(); wk.hand[1].getWorldPosition(hp); left.worldToLocal(hp);
    toolG.position.copy(hp); acc.position.set(0.05, 0.1, 0.0);
    const mc = X.p.mach; blade.visible = mc === "dozer" || mc === "grader"; bucket.visible = mc === "lhd" || mc === "exc"; chas.material = X.mat(mc === "lhd" ? "#ca8a04" : mc === "dozer" ? "#f59e0b" : "#eab308", { r: 0.5 });
    const s = SEAT[X.p.seat] || SEAT.mech; spring.forEach((r, i) => { r.visible = X.p.seat !== "rigid"; r.position.y = i * 0.08; }); cush.position.y = X.p.seat === "rigid" ? 0.05 : 0.42; void s;
    const A = res ? res.A : null, white = h && A != null && A >= ELV(); hands.forEach((m) => (m.material = white ? handW : handM));
  }

  const I = {
    title: "Доргионы хэмжилт: гар-бугуйн (ISO 5349) ба бүх биеийн (ISO 2631) доргионы өдрийн өртөлт A(8), үйлчлэх ба хязгаарын утга",
    goal: "Гар багажны бариул дээр гурван тэнхлэгт акселерометрээр давтамжийн жинлэлттэй хурдатгалыг хэмжиж <b>нийлбэр утга a<sub>hv</sub></b>, ашиглах хугацаагаар <b>өдрийн өртөлт A(8)</b>-г тооцоолох; жолоочийн суудлын дэвсгэр мэдрэгчээр бүх биеийн доргионы тэнхлэг бүрийн a<sub>w</sub>, VDV-г тодорхойлох; үйлчлэх (EAV) ба хязгаарын (ELV) утгатай харьцуулж зөвшөөрөгдөх ажиллах хугацаа, цагаан хурууны өвчний эрсдэлийг үнэлэн доргио бууруулах арга хэмжээг сонгох.",
    kit: ["Хүний доргио хэмжигч (ISO 8041)", "Гурван тэнхлэгт акселерометр (бариулын адаптертай)", "Суудлын дэвсгэр мэдрэгч", "Калибратор 10 м/с² @ 159.2 Гц", "Гар багаж: перфоратор өрөм, цохилтот алх, өнцгийн зүлгүүр, гинжит хөрөө", "Автосамосвал, бульдозер, LHD-ийн суудал", "Секундомер"],
    theory: "<p><b>Гар-бугуй (ISO 5349-1):</b> W<sub>h</sub> жин (мэдрэмж 8–16 Гц-т хамгийн их, муж 6.3–1250 Гц); a<sub>hv</sub> = √(a<sub>hwx</sub>² + a<sub>hwy</sub>² + a<sub>hwz</sub>²); A(8) = a<sub>hv</sub>·√(T/8 ц); хэд хэдэн багаж: A(8) = √(Σa<sub>hv,i</sub>²·T<sub>i</sub>/8). ЕХ 2002/44/EC: EAV 2.5 м/с², ELV 5.0 м/с². Хүрэх хугацаа: T<sub>EAV</sub> = 8·(2.5/a<sub>hv</sub>)², T<sub>ELV</sub> = 8·(5/a<sub>hv</sub>)² ц. Оноо: P = (a<sub>hv</sub>/2.5)²·(T/8)·100 (100 = EAV, 400 = ELV). Цагаан хурууны далд үе (10 % тархалт): D<sub>y</sub> = 31.8·A(8)<sup>−1.06</sup> жил.</p>" +
      "<p><b>Бүх бие (ISO 2631-1):</b> W<sub>d</sub> (x, y; k = 1.4), W<sub>k</sub> (z; k = 1.0), 0.5–80 Гц; A(8) = max(1.4·a<sub>wx</sub>, 1.4·a<sub>wy</sub>, a<sub>wz</sub>)·√(T/8); EAV 0.5 м/с², ELV 1.15 м/с². Цохилт/оргилын коэф. &gt; 9 бол VDV = (∫a<sub>w</sub><sup>4</sup>dt)<sup>1/4</sup>, өдрийн VDV үйлчлэх 9.1, хязгаар 21 м/с<sup>1.75</sup>. SEAT = a<sub>суудал</sub>/a<sub>шал</sub> (&lt; 1 сайн суспенз; &gt; 1 суудал 2–4 Гц-ийн резонанст өсгөнө).</p>" +
      "<p><b>Ердийн утга (м/с²):</b> гар перфоратор 15–25, цохилтот алх 10–20, зүлгүүр 4–8, гинжит хөрөө 4–7, чулуу өрөмдөгч 8–15; бүх бие a<sub>w</sub>: автосамосвал 0.4–0.8, бульдозер 0.8–1.3, LHD 0.9–1.5, грейдер 0.6–1.0, экскаватор 0.3–0.6. Нэмэгдүүлэгч: хүйтэн (Монголын өвөл), атгах хүч, тамхи. Арга хэмжээ: доргио багатай багаж, доргио шингээгч бариул (бээлий 150 Гц-ээс доош бага нөлөөтэй), засвар, ажил сэлгэх, зам засвар, хурдны хязгаар, жолоочийн жинд тохируулсан суудал.</p>",
    safety: "Мэдрэгчийн кабель эргэх хэсэгт орооцолдохоос сэргийлэх; хэмжилтийн үед багажийг хэвийн горимоор аюулгүй ажиллуулах, хамгаалах хэрэгсэл зүүх; хөдөлж буй машинд хэмжигчийг бэхлэх.",
    steps: ["Хэмжигчийг калибратороор шалгана", "Акселерометрийг багажны бариулд (гар барих цэгт) адаптераар бэхэлнэ", "Хэвийн ажлын үед ≥ 3 × 1 мин хэмжиж тэнхлэг бүрийн a_hw-г бүртгэнэ", "Суудлын дэвсгэр мэдрэгчээр машины ажлын мөчлөгийн турш a_w, VDV-г хэмжинэ", "Өдрийн ашиглах хугацаагаар A(8)-г тооцоолно", "EAV/ELV-тэй харьцуулж зөвшөөрөгдөх хугацаа, арга хэмжээг тогтооно"],
    params: [
      { k: "md", n: "Хэмжилтийн төрөл", opts: [["hav", "Гар-бугуйн (HAV)"], ["wbv", "Бүх биеийн (WBV)"]], v: "hav" },
      { k: "tool", n: "Гар багаж", opts: Object.entries(TOOLS).map(([k, v]) => [k, v.n]), v: "jack" },
      { k: "mach", n: "Машин", opts: Object.entries(MACH).map(([k, v]) => [k, v.n]), v: "truck" },
      { k: "cond", n: "Багажийн байдал", opts: [["new", "Шинэ"], ["worn", "Элэгдсэн (+40 %)"]], v: "new" },
      { k: "road", n: "Зам", opts: [["smooth", "Тэгш"], ["rough", "Хонхортой"]], v: "rough" },
      { k: "spd", n: "Хурд", u: "км/ц", min: 10, max: 50, step: 1, v: 30 },
      { k: "seat", n: "Суудал", opts: Object.entries(SEAT).map(([k, v]) => [k, v.n]), v: "mech" },
      { k: "T", n: "Өдрийн ашиглах хугацаа T", u: "ц", min: 0.25, max: 10, step: 0.25, v: 2 },
      { k: "tool2", n: "Хоёр дахь багаж", opts: [["none", "Байхгүй"]].concat(Object.entries(TOOLS).map(([k, v]) => [k, v.n])), v: "none" },
      { k: "T2", n: "Хоёр дахь багажийн хугацаа", u: "ц", min: 0, max: 8, step: 0.25, v: 0 },
      { k: "amb", n: "Орчны температур", u: "°C", min: -30, max: 25, step: 1, v: -10 },
      { k: "avh", n: "Доргио шингээгч бариул", bool: true, v: false },
    ],
    actions: [{ k: "cal", n: "Калибрлах (10 м/с² @ 159.2 Гц)", pri: true, icon: "check" }, { k: "mount", n: "Мэдрэгч бэхлэх", icon: "plus" }, { k: "meas", n: "Хэмжих (1 мин ажиллуулах)", icon: "play" }, { k: "a8", n: "A(8) тооцоолох, бүртгэх", icon: "rec" }, { k: "ctl", n: "Арга хэмжээ авах", icon: "zap" }, { k: "cmp", n: "Харьцуулах", icon: "chart" }],
    chart: { x: "Өдрийн өртөлтийн хугацаа T, ц", y: "A(8), м/с²", type: "line", series: [{ n: "A(8)", c: "#2563eb" }, { n: "Одоогийн T", c: "#e11d48" }] },
    cols: ["Багаж/машин", "a_wx", "a_wy", "a_wz", "a_hv / a_w,max, м/с²", "T, ц", "A(8)", "Оноо", "T_EAV, ц", "T_ELV, ц"],
    view: { pos: [0, 7.6, 15.4], target: [0, 2.2, -0.2] },
    reset() { st = "idle"; tq = 0; runs = []; sig = null; res = null; calOk = false; mounted = false; list = []; acc.visible = false; pad.visible = false; place(); chartA8(); X.plotClear(); chartA8(); X.result(null); drawBoard(); },
    onParam(k) {
      if (k === "md") { X.setParam("T", hav() ? 2 : 10); mounted = false; }
      if (["md", "tool", "mach", "cond", "road", "spd", "seat", "avh"].includes(k)) { runs = []; sig = null; res = null; }
      acc.visible = mounted && hav(); pad.visible = mounted && !hav(); place(); chartA8(); drawBoard();
    },
    onAction(k) {
      if (st !== "idle") { X.note("Хэмжилт явагдаж байна", true); return; }
      if (k === "cal") { calOk = true; X.step(0); X.note(`Калибратор 10.00 м/с² @ 159.2 Гц → уншилт ${(10 + RN.g() * 0.05).toFixed(2)} м/с² (±3 % дотор)`); }
      else if (k === "mount") { mounted = true; acc.visible = hav(); pad.visible = !hav(); X.step(hav() ? 1 : 3); X.note(hav() ? "Акселерометрийг бариулын гар барих цэгт адаптераар бэхэллээ (x, y, z — биологийн тэнхлэг)" : "Суудлын дэвсгэр мэдрэгчийг жолоочийн доор байрлууллаа"); }
      else if (k === "meas") { if (!mounted) { X.note("Эхлээд мэдрэгчийг бэхэл", true); return; } if (!calOk) X.note("Калибрлаагүй хэмжилт — үр дүнгийн итгэлцүүр буурна", true); st = "meas"; tq = 0; }
      else if (k === "a8") a8calc();
      else if (k === "ctl") control();
      else if (k === "cmp") { if (!list.length) { X.note("Эхлээд A(8) тооцоолж бүртгэ", true); return; } X.chartCfg({ x: "Багаж/машин", y: "A(8), м/с²", lines: [{ y: EAV(), n: "EAV", c: "#f59e0b" }, { y: ELV(), n: "ELV", c: "#dc2626" }] }); X.bars(list.map(([n, v]) => [n, v, v >= ELV() ? "#dc2626" : v >= EAV() ? "#f59e0b" : "#16a34a"])); }
    },
    tick(dt, t) {
      pulse += dt; const sp = spec();
      if (st === "meas") { tq += dt; if (tq >= 2) { const rep = 1 + RN.g() * (hav() ? 0.12 : 0.08); runs.push(sp.aw.map((v) => v * rep * (1 + RN.g() * 0.03))); tq = 0; X.step(2);
          if (!hav() && runs.length === 1) { sig = wbvSignal(sp); drawBoard(); }
          if (runs.length >= 3) { st = "idle"; const m = mean(); X.note(`3 хэмжилтийн дундаж: ${hav() ? "a_hv" : "a_w,max"} = ${m.tot.toFixed(2)} м/с² (хэлбэлзэл ${(Math.max(...runs.map((r) => hav() ? Math.hypot(...r) : Math.max(1.4 * r[0], 1.4 * r[1], r[2]))) / Math.min(...runs.map((r) => hav() ? Math.hypot(...r) : Math.max(1.4 * r[0], 1.4 * r[1], r[2]))) * 100 - 100).toFixed(0)} %)`); chartA8(); X.sync(); } } }
      const run = st === "meas", amp = hav() ? clamp(sp.tot / 25, 0.05, 1) : 0;
      toolG.position.x += run && hav() ? Math.sin(t * 90) * 0.012 * amp * 3 : 0; toolG.rotation.z = run && hav() ? Math.sin(t * 70) * 0.02 * amp : 0;
      const sw = wbvSpec(), A = run && !hav() ? 1 : 0.35, s = SEAT[X.p.seat] || SEAT.mech, f0 = (MACH[X.p.mach] || MACH.truck).f0;
      const bump = (X.p.road === "rough" ? Math.max(0, Math.sin(t * 1.3) ** 30) * 0.18 : 0), zf = (Math.sin(TAU * f0 * t * 0.35) * 0.04 * sw.awF[2] + bump) * A;
      veh.position.y = zf; veh.rotation.z = Math.sin(t * 2.1) * 0.01 * A; seatG.position.y = 0.1 + zf * (trans(f0, s) - 1) * 0.8;
      wheels.forEach((w) => (w.rotation.y += 0)); holes.forEach((h) => { h.position.x -= dt * (+X.p.spd / 30) * 1.6 * A; if (h.position.x < -4.2) h.position.x += 9; });
      setL(lblV, hav() ? "" : `SEAT ${sw.SEAT.toFixed(2)} · a_w,max ${sw.max.toFixed(2)} м/с²`);
      if (ga(dt)) { drawOv(); }
    },
    read() {
      const m = mean(), sp = spec(), T = +X.p.T, a = m ? m.tot : null, A = a != null ? A8(a, T) : null;
      const out = [["Тэнхлэг x / y / z", m ? m.ax.map((v) => v.toFixed(2)).join(" / ") : "—", "м/с²"], [hav() ? "a_hv" : "a_w,max (1.4·x, 1.4·y, z)", a != null ? a.toFixed(2) : "—", "м/с²"], ["Хэмжилтийн тоо", String(runs.length)],
        ["A(8)", A != null ? A.toFixed(2) : "—", "м/с²"], ["Оноо", A != null ? ((A / EAV()) ** 2 * 100).toFixed(0) : "—"], ["T_EAV / T_ELV", a ? `${(8 * (EAV() / a) ** 2).toFixed(2)} / ${(8 * (ELV() / a) ** 2).toFixed(2)}` : "—", "ц"]];
      if (hav()) out.push(["HAVS далд үе D_y", A ? (31.8 * A ** -1.06).toFixed(1) : "—", "жил"]);
      else out.push(["Оргилын коэф. CF", sig ? sig.CF.toFixed(1) : "—"], ["VDV (өдрийн)", sig ? (sig.VDV * Math.pow(T * 60, 0.25)).toFixed(1) : "—", "м/с^1.75"], ["SEAT", sp.SEAT.toFixed(2)]);
      out.push(["Дүгнэлт", A == null ? "—" : A >= ELV() ? "ELV-ээс дээш" : A >= EAV() ? "EAV ба ELV-ийн хооронд" : "EAV-аас доош"]);
      if (hav()) out.push(["Арга хэмжээний нөлөө", X.p.avh ? "бариул: өндөр давтамж −40 %" : X.p.cond === "worn" ? "элэгдэл +40 %" : "—"]);
      return out;
    },
    busy: () => st !== "idle",
    snap: () => ({ calOk, mounted, runs, list, res }),
    load(s) { if (!s) return; st = "idle"; calOk = !!s.calOk; mounted = !!s.mounted; runs = Array.isArray(s.runs) ? s.runs.map((r) => r.map(Number)) : []; list = Array.isArray(s.list) ? s.list : []; res = s.res || null; acc.visible = mounted && hav(); pad.visible = mounted && !hav(); if (!hav() && runs.length) sig = wbvSignal(wbvSpec()); place(); chartA8(); drawBoard(); },
    dispose() { st = "idle"; },
  };
  return I;
};

/* ======================= ergo — NIOSH өргөлтийн тэгшитгэл, RULA ======================= */
// RULA хүснэгтүүд (McAtamney & Corlett 1993)
const RULA_A = [ // [UA 1..6][LA 1..3] → [W1T1, W1T2, W2T1, W2T2, W3T1, W3T2, W4T1, W4T2]
  [[1, 2, 2, 2, 2, 3, 3, 3], [2, 2, 2, 2, 3, 3, 3, 3], [2, 3, 2, 3, 3, 3, 4, 4]],
  [[2, 3, 3, 3, 3, 4, 4, 4], [3, 3, 3, 3, 3, 4, 4, 4], [3, 4, 4, 4, 4, 4, 5, 5]],
  [[3, 3, 4, 4, 4, 4, 5, 5], [3, 4, 4, 4, 4, 4, 5, 5], [4, 4, 4, 4, 4, 5, 5, 5]],
  [[4, 4, 4, 4, 4, 5, 5, 5], [4, 4, 4, 4, 4, 5, 5, 5], [4, 4, 4, 5, 5, 5, 6, 6]],
  [[5, 5, 5, 5, 5, 6, 6, 7], [5, 6, 6, 6, 6, 7, 7, 7], [6, 6, 6, 7, 7, 7, 7, 8]],
  [[7, 7, 7, 7, 7, 8, 8, 9], [8, 8, 8, 8, 8, 9, 9, 9], [9, 9, 9, 9, 9, 9, 9, 9]]];
const RULA_B = [[1, 3, 2, 3, 3, 4, 5, 5, 6, 6, 7, 7], [2, 3, 2, 3, 4, 5, 5, 5, 6, 7, 7, 7], [3, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 7], [5, 5, 5, 6, 6, 7, 7, 7, 7, 7, 8, 8], [7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8], [8, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9]];
const RULA_C = [[1, 2, 3, 3, 4, 5, 5], [2, 2, 3, 4, 4, 5, 5], [3, 3, 3, 4, 4, 5, 6], [3, 3, 3, 4, 5, 6, 6], [4, 4, 4, 5, 6, 7, 7], [4, 4, 5, 6, 6, 7, 7], [5, 5, 6, 6, 7, 7, 7], [5, 5, 6, 7, 7, 7, 7]];
// NIOSH давтамжийн үржүүлэгч FM: давтамж (өргөлт/мин) × [≤1ц V<75, ≤1ц V≥75, ≤2ц V<75, ≤2ц V≥75, ≤8ц V<75, ≤8ц V≥75]
const FMF = [0.2, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const FMT = [[1, 1, 0.95, 0.95, 0.85, 0.85], [0.97, 0.97, 0.92, 0.92, 0.81, 0.81], [0.94, 0.94, 0.88, 0.88, 0.75, 0.75], [0.91, 0.91, 0.84, 0.84, 0.65, 0.65], [0.88, 0.88, 0.79, 0.79, 0.55, 0.55], [0.84, 0.84, 0.72, 0.72, 0.45, 0.45], [0.8, 0.8, 0.6, 0.6, 0.35, 0.35], [0.75, 0.75, 0.5, 0.5, 0.27, 0.27], [0.7, 0.7, 0.42, 0.42, 0.22, 0.22], [0.6, 0.6, 0.35, 0.35, 0.18, 0.18], [0.52, 0.52, 0.3, 0.3, 0, 0.15], [0.45, 0.45, 0.26, 0.26, 0, 0.13], [0.41, 0.41, 0, 0.23, 0, 0], [0.37, 0.37, 0, 0.21, 0, 0], [0, 0.34, 0, 0, 0, 0], [0, 0.31, 0, 0, 0, 0], [0, 0.28, 0, 0, 0, 0]];
OH.ergo = (X) => {
  const K = 2.2;
  const TASK = {
    anfo: { n: "ANFO-ийн 25 кг уут тавцангаас машинд", L: 25, Ho: 45, Hd: 50, Vo: 10, Vd: 110, A: 30, F: 2, dur: "d2", cpl: "fair", load: "bag" },
    core: { n: "Керний хайрцгийг шалнаас тавиурт", L: 22, Ho: 40, Hd: 55, Vo: 5, Vd: 150, A: 45, F: 1, dur: "d8", cpl: "good", load: "box" },
    ball: { n: "Тээрмийн бөмбөлөг цэнэглэх (хувин)", L: 20, Ho: 35, Hd: 60, Vo: 30, Vd: 120, A: 60, F: 3, dur: "d1", cpl: "poor", load: "pail" },
    roller: { n: "Конвейерийн бул солих", L: 30, Ho: 50, Hd: 55, Vo: 60, Vd: 100, A: 15, F: 0.2, dur: "d1", cpl: "poor", load: "roll" },
    sample: { n: "Дээжийн уут зөөх", L: 12, Ho: 35, Hd: 40, Vo: 20, Vd: 80, A: 30, F: 4, dur: "d8", cpl: "fair", load: "bag" },
    office: { n: "Оффисын компьютерын ажил (RULA)", L: 1, Ho: 30, Hd: 30, Vo: 72, Vd: 72, A: 0, F: 0.2, dur: "d8", cpl: "good", load: "none" },
  };
  const PCT = { p5: 1.63, p50: 1.755, p95: 1.87 };
  const off = () => X.p.task === "office";
  const fmLookup = (F, V, dur) => { const c = (dur === "d1" ? 0 : dur === "d2" ? 2 : 4) + (V >= 75 ? 1 : 0); if (F > 15) return 0; if (F <= 0.2) return FMT[0][c]; for (let i = 1; i < FMF.length; i++) if (F <= FMF[i]) { const u = (F - FMF[i - 1]) / (FMF[i] - FMF[i - 1]); return lerp(FMT[i - 1][c], FMT[i][c], u); } return 0; };
  function geo() { // аид-ыг тооцсон бодит геометр
    let Ho = +X.p.Ho, Hd = +X.p.Hd, Vo = +X.p.Vo, Vd = +X.p.Vd, L = +X.p.L;
    if (X.p.aid === "table") { Vo = Math.max(Vo, 75); Ho = Math.min(Ho, 35); }
    if (X.p.aid === "vac") L = Math.max(1, L * 0.1);
    return { Ho, Hd, Vo, Vd, L, A: +X.p.A, F: +X.p.F };
  }
  function niosh(H, V, D, A, F) {
    const HM = H < 25 ? 1 : H > 63 ? 0 : 25 / H, VM = V > 175 ? 0 : 1 - 0.003 * Math.abs(V - 75), DM = D > 175 ? 0 : D < 25 ? 1 : 0.82 + 4.5 / D, AM = A > 135 ? 0 : 1 - 0.0032 * A;
    const FM = fmLookup(F, V, X.p.dur), CM = X.p.cpl === "good" ? 1 : X.p.cpl === "fair" ? (V < 75 ? 0.95 : 1) : 0.9;
    const M = { HM, VM, DM, AM, FM, CM }; return { M, RWL: 23 * HM * VM * DM * AM * FM * CM };
  }
  function nio() {
    const g = geo(), D = Math.abs(g.Vd - g.Vo), o = niosh(g.Ho, g.Vo, D, g.A, g.F), d = niosh(g.Hd, g.Vd, D, g.A, g.F), two = X.p.aid === "two", f = two ? 4 / 3 : 1;
    const RWLo = o.RWL * f, RWLd = d.RWL * f, LIo = RWLo > 0 ? g.L / RWLo : Infinity, LId = RWLd > 0 ? g.L / RWLd : Infinity;
    const all = Object.keys(o.M).flatMap((k) => [[k, o.M[k], "эхлэл"], [k, d.M[k], "төгсгөл"]]), worst = all.reduce((a, b) => (b[1] < a[1] ? b : a));
    return { g, D, o, d, RWLo, RWLd, LIo, LId, LI: Math.max(LIo, LId), worst };
  }
  const liCls = (li) => li <= 1 ? ["хүлээн зөвшөөрөгдөхүйц", "#16a34a"] : li <= 3 ? ["эрсдэл нэмэгдсэн — дахин зохион байгуулах", "#f59e0b"] : ["өндөр эрсдэл", "#dc2626"];
  /* ---- урвуу кинематик (сагиттал хавтгай, м) ---- */
  let Hm = PCT.p50;
  function ik(Hcm, Vcm) {
    const S = Hm, ank = 0.039 * S, th = 0.245 * S, sn = 0.246 * S, tr = 0.288 * S * 0.86, ua = 0.186 * S, lf = 0.146 * S + 0.035 * S, Px = Hcm / 100, Py = Vcm / 100;
    let best = null;
    for (let qi = 0; qi <= 10; qi++) { const q = qi / 10, a = q * 1.5, k = q * 2.2, hx = -(th * Math.sin(a) + sn * Math.sin(a - k)), hy = ank + th * Math.cos(a) + sn * Math.cos(a - k);
      for (let bi = 0; bi <= 32; bi++) { const b = bi * 0.05, sx = hx + tr * Math.sin(b), sy = hy + tr * Math.cos(b), d = Math.hypot(Px - sx, Py - sy), reach = (ua + lf) * 0.985;
        const cost = b * 1.0 + q * 0.75 + (d > reach ? (d - reach) * 30 : 0) + (d < 0.35 * (ua + lf) ? 2 : 0); if (!best || cost < best.cost) best = { cost, q, a, k, b, sx, sy, d }; } }
    const d = clamp(best.d, Math.abs(ua - lf) + 1e-3, (ua + lf) * 0.999), phi = Math.atan2(Px - best.sx, -(Py - best.sy)), al = Math.acos(clamp((ua * ua + d * d - lf * lf) / (2 * ua * d), -1, 1));
    const thU = phi - al, el = Math.PI - Math.acos(clamp((ua * ua + lf * lf - d * d) / (2 * ua * lf), -1, 1));
    const gaze = Math.atan2(Math.max(0.05, best.sy + 0.1 * S - Py), Math.max(0.05, Px - best.sx)), nk = clamp(gaze - best.b, -0.4, 0.9);
    return { b: best.b, q: best.q, hp: best.a, kn: best.k, sh: thU + best.b, el, nk, reach: best.d <= (ua + lf) * 0.985 };
  }
  function rulaFrom(P, critV) {
    const deg = (r) => r * R2D, g = geo(), A = g.A, o = off(), F = g.F;
    const ua0 = deg(P.sh), la0 = deg(P.el), tr0 = deg(P.b), nk0 = deg(P.nk), wr0 = P.wr ?? (o ? 15 : X.p.cpl === "poor" ? 20 : 10);
    let UA = ua0 < -20 ? 2 : ua0 <= 20 ? 1 : ua0 <= 45 ? 2 : ua0 <= 90 ? 3 : 4; if (critV > Hm * 100 * 0.78) UA += 1; if (A > 45 && !o) UA += 1; if (o && P.sup) UA -= 1; if (o && P.raised) UA += 1; UA = clamp(UA, 1, 6);
    let LA = la0 >= 60 && la0 <= 100 ? 1 : 2; if (A > 30) LA += 1; LA = clamp(LA, 1, 3);
    let W = wr0 < 1 ? 1 : wr0 <= 15 ? 2 : 3; if (A > 60 || X.p.task === "ball") W += 1; W = clamp(W, 1, 4); const Tw = X.p.task === "ball" || X.p.task === "roller" ? 2 : 1;
    let N = nk0 < -5 ? 4 : nk0 <= 10 ? 1 : nk0 <= 20 ? 2 : 3; if (A > 45) N += 1; N = clamp(N, 1, 6);
    let Tr = o ? (tr0 < 8 ? 1 : 2) : tr0 < 5 ? 1 : tr0 <= 20 ? 2 : tr0 <= 60 ? 3 : 4; if (A > 20) Tr += 1; Tr = clamp(Tr, 1, 6);
    const Lg = o ? 1 : P.q >= 0.3 || A > 60 ? 2 : 1, mus = o || F > 4 ? 1 : 0, Lk = g.L, frc = Lk < 2 ? 0 : Lk <= 10 ? (F >= 4 ? 2 : 1) : 3;
    const a = RULA_A[UA - 1][LA - 1][(W - 1) * 2 + (Tw - 1)], b = RULA_B[N - 1][(Tr - 1) * 2 + (Lg - 1)], C = a + mus + frc, Dd = b + mus + frc, G = RULA_C[Math.min(C, 8) - 1][Math.min(Dd, 7) - 1];
    return { UA, LA, W, Tw, N, Tr, Lg, mus, frc, a, b, C, D: Dd, G, ang: { ua: ua0, la: la0, wr: wr0, nk: nk0, tr: tr0 } };
  }
  const lvlR = (G) => G <= 2 ? ["1: хүлээн зөвшөөрөгдөхүйц", "#16a34a"] : G <= 4 ? ["2: судлах, өөрчлөх шаардлагатай байж болно", "#ca8a04"] : G <= 6 ? ["3: удахгүй өөрчлөх", "#ea580c"] : ["4: нэн даруй өөрчлөх", "#dc2626"];
  function officePose() { const S = Hm, elbow = 0.45 + 0.245 * S * 0.62, tbl = +X.p.tbl / 100, dh = tbl - elbow; return { b: dh < -0.08 ? 0.25 : 0.05, q: 0, hp: 1.5, kn: 1.5, sh: dh > 0.03 ? 0.55 : 0.25, el: dh > 0.03 ? 1.9 : dh < -0.08 ? 1.2 : 1.55, nk: dh < -0.08 ? 0.45 : 0.3, sup: true, raised: dh > 0.05, wr: 15 }; }
  function poseAt(u) { // u: 0 эхлэл → 1 төгсгөл
    if (off()) return officePose();
    const g = geo(), H = lerp(g.Ho, g.Hd, u), V = lerp(g.Vo, g.Vd, u); return ik(H, V);
  }
  function rulaCrit() {
    if (!X.p.auto) { const d = (v) => (+v) * D2R; return rulaFrom({ sh: d(X.p.jua), el: d(X.p.jla), wr: +X.p.jwr, nk: d(X.p.jnk), b: d(X.p.jtr), q: 0 }, 100); }
    if (off()) return rulaFrom(officePose(), 72);
    const g = geo(), Po = poseAt(0), Pd = poseAt(1), ro = rulaFrom(Po, g.Vo), rd = rulaFrom(Pd, g.Vd); return ro.G >= rd.G ? Object.assign(ro, { at: "эхлэл" }) : Object.assign(rd, { at: "төгсгөл" });
  }

  /* ---- 3D: агуулах / цех ---- */
  const flr = X.box(15.6, 0.04, 6.8, "#d6d3d1", { r: 0.9 }); X.add(flr);
  const mq = man(X, { k: K, shirt: "#0ea5e9", pants: "#334155", helmet: true }); X.add(mq.g, -1.8, 0.02, 0.6); mq.g.rotation.y = Math.PI / 2;
  const jm = {}; [["UA", mq.sh[1], 0.035], ["LA", mq.el[1], 0.03], ["W", mq.hand[1], 0.026], ["N", mq.neck, 0.032], ["Tr", mq.spine, 0.04], ["Lg", mq.kn[1], 0.035]].forEach(([k, o, r]) => { const s = X.sphere(r * mq.H, "#16a34a", { seg: 12 }); o.add(s); jm[k] = s; });
  const props = new T.Group(); X.add(props);
  const pallet = new T.Group(); props.add(pallet); pallet.add(X.box(2.2, 0.3, 2.2, "#a16207", { r: 0.9 }));
  for (let i = 0; i < 6; i++) { const b = X.rbox(1.0, 0.32, 0.65, 0.1, "#e5e7eb", { r: 0.9 }); b.position.set((i % 2 - 0.5) * 1.05, 0.3 + ((i / 2) | 0) * 0.33, 0.35); pallet.add(b); }
  const lt = new T.Group(); props.add(lt); const ltTop = X.box(2.0, 0.12, 1.6, "#f59e0b", { m: 0.3 }); lt.add(ltTop); const ltX = [-1, 1].map((s) => { const r = X.box(0.08, 1, 1.5, "#334155", { m: 0.5 }); r.rotation.z = s * 0.6; lt.add(r); return r; }); X.tag(lt, "Өргөх ширээ (өндөр тохируулдаг) — эхлэлийн V-г 75 см болгоно");
  const dest = new T.Group(); props.add(dest); const destTop = X.box(3.0, 0.12, 2.6, "#475569", { m: 0.3 }); dest.add(destTop); const destLegs = [-1, 1].flatMap((s) => [-1, 1].map((t) => { const l = X.box(0.14, 1, 0.14, "#64748b", { m: 0.4 }); l.position.set(s * 1.35, 0, t * 1.1); dest.add(l); return l; }));
  const truckW = X.cyl(0.9, 0.9, 0.6, "#111827"); truckW.rotation.x = Math.PI / 2; dest.add(truckW); truckW.position.set(0.6, 0.9, 1.3);
  const office = new T.Group(); props.add(office); const desk = X.box(3.4, 0.08, 1.8, "#a16207"); office.add(desk); const dLegs = [-1, 1].map((s) => { const l = X.box(0.1, 1, 1.6, "#78350f"); l.position.x = s * 1.6; office.add(l); return l; });
  const mon = X.box(1.3, 0.8, 0.06, "#111827"); office.add(mon); const kb = X.box(1.0, 0.04, 0.35, "#334155"); office.add(kb);
  const chair = new T.Group(); office.add(chair); chair.add(X.cyl(0.08, 0.08, 1.0, "#334155", { m: 0.5 })); const seat = X.rbox(1.0, 0.12, 1.0, 0.04, "#1f2937"); seat.position.y = 1.0; chair.add(seat); const cbk = X.rbox(1.0, 1.1, 0.1, 0.04, "#1f2937"); cbk.position.set(-0.5, 1.1, 0); cbk.rotation.y = Math.PI / 2; chair.add(cbk);
  const loadG = new T.Group(); X.add(loadG); const LD = { bag: X.rbox(0.9, 0.3, 0.6, 0.1, "#f8fafc", { r: 0.9 }), box: X.rbox(0.9, 0.35, 0.55, 0.04, "#92400e", { r: 0.7 }), pail: X.cyl(0.32, 0.26, 0.6, "#475569", { m: 0.5 }), roll: X.cyl(0.25, 0.25, 1.6, "#9ca3af", { m: 0.7 }) };
  LD.roll.rotation.x = Math.PI / 2; Object.values(LD).forEach((m) => loadG.add(m));
  // хэмжээсийн шугам: H (шалан дээр), V, D
  const mkBar = (c) => { const m = X.box(1, 1, 1, c, { r: 0.4 }); m.geometry.translate(0, -0.5, 0); X.add(m); return m; };
  const hBar = mkBar("#dc2626"), vBar = mkBar("#2563eb"), dBar = mkBar("#7c3aed");
  const lH = X.label("H", [0, 0, 0]), lV = X.label("V", [0, 0, 0]), lD = X.label("D", [0, 0, 0]), lA = X.label("", [0, 0, 0]);
  const arcG = new T.Group(); X.add(arcG); const arcM = X.mat("#f59e0b", { side: 2 }); let arcMesh = null;
  const tape = X.rbox(0.35, 0.35, 0.18, 0.05, "#facc15"); X.add(tape, -2.8, 0.02, 2.2); X.tag(tape, "Туузан метр — H, V, D хэмжих");
  const gon = X.cyl(0.18, 0.18, 0.03, "#94a3b8", { m: 0.7 }); X.add(gon, -2.2, 0.02, 2.4); X.tag(gon, "Гониометр — үений өнцөг (RULA)");
  const bd = board(X, 5.6, 2.6, { y: 2.6, px: 1024 }); X.add(bd.g, 3.6, 0, -2.9);

  /* ---- төлөв ---- */
  let cyc = 0, playing = true, base = null, last = null, rr = null, rows = 0;
  const ga = gate(5);
  const ux = (Hcm) => -1.8 + Hcm / 100 * K, uy = (Vcm) => Vcm / 100 * K;
  function setArc(A) { if (arcMesh) { arcG.remove(arcMesh); arcMesh.geometry.dispose(); arcMesh = null; } if (A < 1) return; const gg = new T.RingGeometry(0.55, 0.62, 32, 1, 0, A * D2R); gg.rotateX(-Math.PI / 2); arcMesh = new T.Mesh(gg, arcM); arcMesh.position.set(-1.8, 0.05, 0.6); arcMesh.rotation.y = 0; arcG.add(arcMesh); }
  function layout() {
    const g = geo(), o = off(); Hm = PCT[X.p.pct] || PCT.p50;
    const s = Hm / 1.755; mq.g.scale.set(s, s, s);
    pallet.visible = !o && g.Vo < 60 && X.p.aid !== "table"; lt.visible = !o && X.p.aid === "table"; dest.visible = !o; office.visible = o;
    pallet.position.set(ux(g.Ho) + 0.55, 0, 0.6); pallet.scale.y = Math.max(0.15, uy(g.Vo) / 1.29);
    const lth = uy(g.Vo) - 0.15; lt.position.set(ux(g.Ho) + 0.5, 0, 0.6); ltTop.position.y = Math.max(0.2, lth); ltX.forEach((r) => { r.scale.y = Math.max(0.2, lth); r.position.y = 0; });
    const dh = uy(g.Vd) - 0.2, dist = uy(g.Hd) + 1.5; dest.position.set(-1.8 + dist * Math.cos(g.A * D2R), 0, 0.6 - dist * Math.sin(g.A * D2R)); dest.rotation.y = g.A * D2R; destTop.position.y = Math.max(0.15, dh); destLegs.forEach((l) => (l.scale.y = Math.max(0.15, dh))); truckW.visible = X.p.task === "anfo";
    const th = +X.p.tbl / 100 * K; office.position.set(-0.2, 0, 0.6); desk.position.y = th; dLegs.forEach((l) => (l.scale.y = th)); mon.position.set(0.5, th + 0.55, 0); mon.rotation.y = -Math.PI / 2; kb.position.set(-0.3, th + 0.06, 0); chair.position.set(-2.35, 0, 0);
    Object.entries(LD).forEach(([k, m]) => (m.visible = k === TASK[X.p.task]?.load));
    setArc(o ? 0 : g.A); setL(lA, o ? "" : `A = ${g.A}°`); lA.pos = [-1.8 + 0.7, 0.1, 0.6]; lA.obj = null;
  }
  function placeFig(u) {
    const o = off(), P = X.p.auto ? poseAt(u) : { b: +X.p.jtr * D2R, q: 0, hp: 0, kn: 0, sh: +X.p.jua * D2R, el: +X.p.jla * D2R, nk: +X.p.jnk * D2R };
    const g = geo(), tw = o ? 0 : g.A * D2R * u;
    mq.set({ tr: P.b, tw: tw * 0.5, nk: P.nk, sh: [P.sh, P.sh], el: [P.el, P.el], hp: o ? [1.5, 1.5] : [P.hp, P.hp], kn: o ? [1.5, 1.5] : [P.kn, P.kn] });
    mq.g.rotation.y = Math.PI / 2 + tw * 0.5; mq.g.position.set(o ? -1.6 : -1.8, 0.02, 0.6);
    mq.g.updateMatrixWorld(true); const hp = new T.Vector3(); mq.hand[0].getWorldPosition(hp); const hq = new T.Vector3(); mq.hand[1].getWorldPosition(hq); hp.add(hq).multiplyScalar(0.5);
    loadG.position.set(hp.x, hp.y - 0.12, hp.z); loadG.rotation.y = tw;
    const H = o ? 30 : lerp(g.Ho, g.Hd, u), V = o ? +X.p.tbl : lerp(g.Vo, g.Vd, u);
    hBar.scale.set(0.03, Math.max(0.01, H / 100 * K), 0.03); hBar.rotation.set(0, 0, Math.PI / 2); hBar.position.set(-1.8, 0.06, 1.25);
    vBar.scale.set(0.03, Math.max(0.01, V / 100 * K), 0.03); vBar.position.set(hp.x, V / 100 * K, 1.25);
    const g2 = geo(); dBar.scale.set(0.03, Math.max(0.01, Math.abs(g2.Vd - g2.Vo) / 100 * K), 0.03); dBar.position.set(2.4, Math.max(g2.Vd, g2.Vo) / 100 * K, -1.0); dBar.visible = !o;
    lH.pos = [-1.8 + H / 100 * K / 2, 0.15, 1.25]; lV.pos = [hp.x + 0.15, V / 100 * K * 0.5, 1.25]; lD.pos = [2.6, (g2.Vd + g2.Vo) / 200 * K, -1.0];
    setL(lH, `H ${H.toFixed(0)} см`); setL(lV, `V ${V.toFixed(0)} см`); setL(lD, o ? "" : `D ${Math.abs(g2.Vd - g2.Vo).toFixed(0)} см`);
    const r = rr || rulaCrit(); const c = (s, mx) => heat(clamp((s - 1) / (mx - 1), 0, 1));
    jm.UA.material = X.mat(c(r.UA, 6)); jm.LA.material = X.mat(c(r.LA, 3)); jm.W.material = X.mat(c(r.W, 4)); jm.N.material = X.mat(c(r.N, 6)); jm.Tr.material = X.mat(c(r.Tr, 6)); jm.Lg.material = X.mat(c(r.Lg, 2));
  }
  function chartRWL() {
    const n = nio(), g = n.g, D = n.D, po = [], pd = []; for (let H = 25; H <= 63; H += 1) { po.push([H, +niosh(H, g.Vo, D, g.A, g.F).RWL.toFixed(2)]); pd.push([H, +niosh(H, g.Vd, D, g.A, g.F).RWL.toFixed(2)]); }
    X.chartCfg({ x: "Хэвтээ зай H, см", y: "RWL, кг", type: "line", xr: [25, 63], yr: [0, 24], series: [{ n: `RWL эхлэл (V ${g.Vo})`, c: "#2563eb" }, { n: `RWL төгсгөл (V ${g.Vd})`, c: "#f59e0b" }], lines: [{ y: g.L, n: `Ачаа L = ${g.L} кг`, c: "#dc2626" }, { x: g.Ho, n: "H₀", c: "#2563eb" }, { x: g.Hd, n: "H₁", c: "#f59e0b" }] });
    X.plotSet(0, po); X.plotSet(1, pd);
  }
  function drawBoard() {
    const n = nio(), r = rr || rulaCrit();
    bd.scr.set((c, W, H) => {
      txt(c, "NIOSH үржүүлэгчид (эхлэл / төгсгөл)", 14, 24, { f: F(22, 800) });
      const B = []; ["HM", "VM", "DM", "AM", "FM", "CM"].forEach((k) => { B.push({ n: k + "₀", v: n.o.M[k], c: n.worst[0] === k && n.worst[2] === "эхлэл" ? "#dc2626" : "#2563eb" }); B.push({ n: k + "₁", v: n.d.M[k], c: n.worst[0] === k && n.worst[2] === "төгсгөл" ? "#dc2626" : "#f59e0b" }); });
      cbars(c, 4, 36, 560, H - 40, B, { yr: [0, 1.05], fs: 15, fmt: (v) => v.toFixed(2) });
      const x0 = 580; txt(c, `RULA (${X.p.auto ? r.at || "ажлын байрлал" : "гараар"})`, x0, 24, { f: F(22, 800) });
      cbars(c, x0, 36, 300, H - 40, [{ n: "Дээд гар", v: r.UA, c: heat((r.UA - 1) / 5) }, { n: "Шуу", v: r.LA, c: heat((r.LA - 1) / 2) }, { n: "Бугуй", v: r.W, c: heat((r.W - 1) / 3) }, { n: "Хүзүү", v: r.N, c: heat((r.N - 1) / 5) }, { n: "Их бие", v: r.Tr, c: heat((r.Tr - 1) / 5) }, { n: "Хөл", v: r.Lg, c: heat(r.Lg - 1) }], { yr: [0, 6], fs: 14, fmt: (v) => v.toFixed(0) });
      const cx = x0 + 380, cy = 170, R0 = 80, [lt2, col] = lvlR(r.G);
      for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(cx, cy, R0, Math.PI + i / 7 * Math.PI, Math.PI + (i + 1) / 7 * Math.PI); c.strokeStyle = heat(i / 6); c.lineWidth = 22; c.stroke(); }
      const a = Math.PI + (r.G - 0.5) / 7 * Math.PI; c.strokeStyle = "#0f172a"; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * (R0 - 6), cy + Math.sin(a) * (R0 - 6)); c.stroke();
      txt(c, String(r.G), cx, cy + 30, { f: F(44, 800), a: "center", c: col }); txt(c, "RULA оноо", cx, cy + 62, { f: F(16, 700), a: "center", c: "#475569" });
      txt(c, `A ${r.a}+${r.mus}+${r.frc}=${r.C} · B ${r.b}+${r.mus}+${r.frc}=${r.D}`, cx, 40, { f: F(15, 700), a: "center", c: "#334155" });
      txt(c, `LI = ${Number.isFinite(n.LI) ? n.LI.toFixed(2) : "∞"}`, cx, H - 26, { f: F(24, 800), a: "center", c: liCls(n.LI)[1] });
    });
  }
  function report() {
    const n = nio(), g = n.g; rows++;
    const f = (v) => Number.isFinite(v) ? +v.toFixed(3) : "∞";
    [["H, см", g.Ho, g.Hd, `HM ${f(n.o.M.HM)} / ${f(n.d.M.HM)}`, "25/H; >63 см → 0"], ["V, см", g.Vo, g.Vd, `VM ${f(n.o.M.VM)} / ${f(n.d.M.VM)}`, "1 − 0.003·|V − 75|"], ["D, см", n.D, n.D, `DM ${f(n.o.M.DM)}`, "0.82 + 4.5/D"], ["A, °", g.A, g.A, `AM ${f(n.o.M.AM)}`, "1 − 0.0032·A"], ["F, өргөлт/мин", g.F, g.F, `FM ${f(n.o.M.FM)} / ${f(n.d.M.FM)}`, `хүснэгт (${X.p.dur === "d1" ? "≤ 1 ц" : X.p.dur === "d2" ? "≤ 2 ц" : "≤ 8 ц"})`], ["Атгалт", X.p.cpl, X.p.cpl, `CM ${f(n.o.M.CM)} / ${f(n.d.M.CM)}`, "сайн 1.0; дунд 0.95; муу 0.90"], ["RWL, кг", f(n.RWLo), f(n.RWLd), "LC = 23 кг", X.p.aid === "two" ? "2 хүн: ⅔ × нийлбэр" : ""], ["LI = L/RWL", f(n.LIo), f(n.LId), `L = ${g.L} кг`, liCls(n.LI)[0]]].forEach((r) => X.row(r));
  }
  function compare() {
    if (!base) { X.note("Эхлээд «NIOSH тооцоолох» (өмнөх төлөв)", true); return; } const n = nio(), r = rulaCrit();
    X.chartCfg({ x: "Өмнө / дараа", y: "LI ба RULA/7", lines: [{ y: 1, n: "LI = 1", c: "#16a34a" }, { y: 3, n: "LI = 3", c: "#dc2626" }] });
    X.bars([["LI өмнө", +base.LI.toFixed(2), liCls(base.LI)[1]], ["LI дараа", +n.LI.toFixed(2), liCls(n.LI)[1]], ["RULA өмнө", +(base.G).toFixed(0), lvlR(base.G)[1]], ["RULA дараа", r.G, lvlR(r.G)[1]]]);
    X.step(5); X.result(`Өмнө: LI = ${base.LI.toFixed(2)}, RULA ${base.G} → дараа: <b>LI = ${n.LI.toFixed(2)}</b> (${liCls(n.LI)[0]}), <b>RULA ${r.G}</b> (${lvlR(r.G)[0]}). Эрсдэл ${base.LI > 0 ? ((1 - n.LI / base.LI) * 100).toFixed(0) : 0} %-иар буурав — ачааг ойртуулж (H), эхлэх өндрийг 75 см орчим болгох нь «зөв өргө» гэж сургахаас илүү үр дүнтэй.`);
  }

  const I = {
    title: "Хөдөлмөрийн эргономик: NIOSH өргөлтийн тэгшитгэл, RULA үнэлгээ, ажлын байрны тохируулга",
    goal: "Ачаа өргөх ажлын <b>хэвтээ зай, босоо өндөр, шилжих зай, эргэлтийн өнцөг, давтамж, атгалт</b>-ыг хэмжиж NIOSH-ийн тэгшитгэлээр <b>зөвлөмжит жин (RWL), өргөлтийн индекс (LI)</b>-ийг тооцоолон эрсдэлийг үнэлэх; 3D хүний загварын үе мөчний өнцгөөр <b>RULA оноо</b> гаргаж арга хэмжээний түвшинг тогтоох; ширээ, тавцангийн өндөр, хүрэх бүс, ачааны байрлалыг өөрчилж эрсдэлийг бууруулах, антропометрийн хувь (5–95)-д нийцүүлэх.",
    kit: ["Туузан метр", "Гониометр (үений өнцөг)", "Динамометр (түлхэх-татах хүч)", "Жин", "Видео бичлэгийн камер, RULA/REBA-ийн үнэлгээний хуудас", "Өндөр тохируулдаг ширээ, тавцан, өргөх туслах хэрэгсэл", "Ачааны дээж (25 кг ANFO-ийн уут, керний хайрцаг 20–30 кг, тээрмийн бөмбөлөг, конвейерийн бул)"],
    theory: "<p><b>NIOSH (1991):</b> RWL = LC·HM·VM·DM·AM·FM·CM; LC = 23 кг; HM = 25/H (H 25–63 см); VM = 1 − 0.003·|V − 75| (V 0–175 см); DM = 0.82 + 4.5/D (D 25–175 см); AM = 1 − 0.0032·A (A 0–135°); FM — хүснэгт (давтамж × үргэлжлэх хугацаа ≤ 1/≤ 2/≤ 8 ц × V &lt; 75 эсвэл ≥ 75: жишээ нь 1/мин: 0.94/0.88/0.75; 4/мин: 0.84/0.72/0.45; 8/мин: 0.60/0.35/0.18); CM атгалт (сайн 1.0; дунд 0.95; муу 0.90). Хязгаараас гарвал (H &gt; 63 см, V &gt; 175 см) RWL = 0 — «өргөж болохгүй».</p>" +
      "<p><b>LI = L/RWL:</b> ≤ 1 хүлээн зөвшөөрөгдөхүйц, 1–3 эрсдэл нэмэгдсэн (дахин зохион байгуулах), &gt; 3 өндөр эрсдэл. Олон даалгаврын нийлмэл LI. Хоёр хүний өргөлт — нийлбэр чадварын ⅔. Монгол/ОХУ-ын норм: эрэгтэй 30–50 кг (тогтмол 15–30), эмэгтэй 7–10 кг-аас хэтрэхгүй (хүчин төгөлдөр журмаар шалгах).</p>" +
      "<p><b>RULA:</b> A бүлэг (дээд гар 1–6, шуу 1–3, бугуй 1–4, бугуй мушгилт 1–2) → A хүснэгт; B бүлэг (хүзүү 1–6, их бие 1–6, хөл 1–2) → B хүснэгт; + булчингийн ачаалал (статик &gt; 1 мин эсвэл &gt; 4/мин: +1) + хүч/ачаа (2–10 кг үе үе +1; 2–10 кг статик/давтагдах +2; &gt; 10 кг +3) → C хүснэгт, нийт оноо 1–7: 1–2 хүлээн зөвшөөрөгдөхүйц; 3–4 судлах; 5–6 удахгүй өөрчлөх; 7 нэн даруй өөрчлөх.</p>" +
      "<p><b>Ажлын өндөр:</b> нарийн ажил тохойноос +5–10 см; хөнгөн −5–10; хүнд −15–40 см. Хүрэх бүс: хэвийн 35–45 см, дээд 55–65 см; түлхэх-татах эхлэлийн хүч (Snook) ≈ 200–250 Н (эрэгтэй). Антропометр: чөлөөт зайг 95-р хувиар, хүрэх зайг 5-р хувиар. Амралтын хувь RA = (E − 5)/(E − 1.5) (Murrell, ккал/мин).</p>",
    safety: "Туршилтын өргөлтийг хөнгөн жингээр, нурууг шулуун, өвдгөө нугалж хийх; өвдөлттэй бол зогсоох; түлхэх-татах хэмжилтэд гулсахаас сэргийлэх.",
    steps: ["Ажлын даалгаврыг ажиглаж өргөлтийн эхлэл/төгсгөлийн байрлалыг тодорхойлно", "H, V, D, A, давтамж, үргэлжлэх хугацаа, атгалтыг хэмжинэ", "Үржүүлэгчдийг тооцож RWL, LI-ийг гаргана", "Хамгийн эгзэгтэй байрлалд хүний загварын үений өнцгөөр RULA оноо өгнө", "Ажлын байрыг өөрчилж (өндөр, зай, туслах хэрэгсэл) дахин үнэлнэ", "Өмнөх/дараах эрсдэлийг харьцуулж зөвлөмж бичнэ"],
    params: [
      { k: "task", n: "Даалгавар", opts: Object.entries(TASK).map(([k, v]) => [k, v.n]), v: "anfo" },
      { k: "L", n: "Ачааны жин L", u: "кг", min: 1, max: 50, step: 0.5, v: 25 },
      { k: "Ho", n: "H эхлэл", u: "см", min: 25, max: 80, step: 1, v: 45 }, { k: "Hd", n: "H төгсгөл", u: "см", min: 25, max: 80, step: 1, v: 50 },
      { k: "Vo", n: "V эхлэл", u: "см", min: 0, max: 175, step: 1, v: 10 }, { k: "Vd", n: "V төгсгөл", u: "см", min: 0, max: 175, step: 1, v: 110 },
      { k: "A", n: "Тэгш бус байдлын өнцөг A", u: "°", min: 0, max: 135, step: 5, v: 30 },
      { k: "F", n: "Давтамж F", u: "өргөлт/мин", min: 0.2, max: 12, step: 0.1, v: 2 },
      { k: "dur", n: "Үргэлжлэх хугацаа", opts: [["d1", "≤ 1 ц"], ["d2", "≤ 2 ц"], ["d8", "≤ 8 ц"]], v: "d2" },
      { k: "cpl", n: "Атгалт", opts: [["good", "Сайн (бариултай)"], ["fair", "Дунд"], ["poor", "Муу"]], v: "fair" },
      { k: "auto", n: "Үений өнцгийг даалгавраас (IK)", bool: true, v: true },
      { k: "jua", n: "Дээд гарын өнцөг", u: "°", min: -30, max: 150, step: 5, v: 30 }, { k: "jla", n: "Тохойн нугалалт", u: "°", min: 0, max: 150, step: 5, v: 80 }, { k: "jwr", n: "Бугуйн нугалалт", u: "°", min: 0, max: 45, step: 5, v: 10 }, { k: "jnk", n: "Хүзүүний нугалалт", u: "°", min: -20, max: 60, step: 5, v: 15 }, { k: "jtr", n: "Их биеийн нугалалт", u: "°", min: 0, max: 90, step: 5, v: 20 },
      { k: "tbl", n: "Ширээ/тавцангийн өндөр", u: "см", min: 60, max: 120, step: 1, v: 75 },
      { k: "pct", n: "Антропометрийн хувь", opts: [["p5", "5-р хувь (1.63 м)"], ["p50", "50-р хувь (1.755 м)"], ["p95", "95-р хувь (1.87 м)"]], v: "p50" },
      { k: "aid", n: "Туслах хэрэгсэл", opts: [["none", "Байхгүй"], ["table", "Өргөх ширээ"], ["vac", "Вакуум өргөгч"], ["two", "Хоёр хүн"]], v: "none" },
    ],
    actions: [{ k: "meas", n: "Даалгаврыг хэмжих (метр, гониометр)", pri: true, icon: "search" }, { k: "niosh", n: "NIOSH тооцоолох", icon: "check" }, { k: "rula", n: "RULA үнэлэх", icon: "eye" }, { k: "adj", n: "Ажлын байрыг тохируулах", icon: "zap" }, { k: "aid", n: "Туслах хэрэгсэл хэрэглэх", icon: "plus" }, { k: "cmp", n: "Өмнө/дараа харьцуулах", icon: "chart" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хэвтээ зай H, см", y: "RWL, кг", type: "line", series: [{ n: "RWL эхлэл", c: "#2563eb" }, { n: "RWL төгсгөл", c: "#f59e0b" }] },
    cols: ["Үзүүлэлт", "Эхлэл", "Төгсгөл", "Үржүүлэгч", "Тайлбар"],
    view: { pos: [0.4, 6.4, 14.6], target: [0.2, 2.2, -0.2] },
    reset() { cyc = 0; playing = true; base = null; last = null; rr = null; rows = 0; layout(); placeFig(0); chartRWL(); X.result(null); drawBoard(); },
    onParam(k) {
      if (k === "task") { const t = TASK[X.p.task]; ["L", "Ho", "Hd", "Vo", "Vd", "A", "F", "dur", "cpl"].forEach((q) => X.setParam(q, t[q])); base = null; }
      rr = null; layout(); chartRWL(); drawBoard();
    },
    onAction(k) {
      if (k === "meas") { X.step(0); X.step(1); const g = geo(); X.note(`Хэмжилт: H₀ ${g.Ho} / H₁ ${g.Hd} см, V₀ ${g.Vo} / V₁ ${g.Vd} см, D ${Math.abs(g.Vd - g.Vo)} см, A ${g.A}°, F ${g.F}/мин`); }
      else if (k === "niosh") { const n = nio(); X.step(2); report(); if (!base) base = { LI: n.LI, G: rulaCrit().G }; const w = n.worst;
        X.result(`RWL<sub>эхлэл</sub> = 23·${["HM", "VM", "DM", "AM", "FM", "CM"].map((q) => n.o.M[q].toFixed(2)).join("·")} = <b>${n.RWLo.toFixed(1)} кг</b>, RWL<sub>төгсгөл</sub> = <b>${n.RWLd.toFixed(1)} кг</b>${X.p.aid === "two" ? " (хоёр хүн: ×4/3)" : ""}. L = ${n.g.L} кг → <b>LI = ${Number.isFinite(n.LI) ? n.LI.toFixed(2) : "∞"}</b> — ${liCls(n.LI)[0]}. Хамгийн хязгаарлагч үржүүлэгч: <b>${w[0]} = ${w[1].toFixed(2)}</b> (${w[2]}).${n.g.Ho > 50 || n.g.Hd > 50 ? " Хэвтээ зай их — ачааг биед ойртуулбал RWL огцом өснө." : ""}`); X.sync(); }
      else if (k === "rula") { rr = rulaCrit(); X.step(3); const r = rr, [lt2] = lvlR(r.G);
        X.row(["RULA A бүлэг", `UA ${r.UA}, LA ${r.LA}`, `W ${r.W}, Tw ${r.Tw}`, `A ${r.a} + ${r.mus} + ${r.frc} = ${r.C}`, `өнцөг: гар ${r.ang.ua.toFixed(0)}°, тохой ${r.ang.la.toFixed(0)}°`]); X.row(["RULA B бүлэг", `N ${r.N}, Tr ${r.Tr}`, `Хөл ${r.Lg}`, `B ${r.b} + ${r.mus} + ${r.frc} = ${r.D}`, `их бие ${r.ang.tr.toFixed(0)}°, хүзүү ${r.ang.nk.toFixed(0)}°`]); X.row(["RULA нийт", String(r.G), r.at || "", "C хүснэгт", lt2]);
        X.result(`RULA (${r.at || "ажлын байрлал"}): дээд гар ${r.UA}, шуу ${r.LA}, бугуй ${r.W}, мушгилт ${r.Tw} → A = ${r.a}; хүзүү ${r.N}, их бие ${r.Tr}, хөл ${r.Lg} → B = ${r.b}; булчин +${r.mus}, хүч +${r.frc} → <b>нийт оноо ${r.G}</b> — түвшин ${lt2}.`); drawBoard(); X.sync(); }
      else if (k === "adj") { if (!base) { const n = nio(); base = { LI: n.LI, G: rulaCrit().G }; }
        if (off()) { const S = PCT[X.p.pct] || PCT.p50, el = Math.round((0.45 + 0.245 * S * 0.62) * 100); X.setParam("tbl", el); X.note(`Ширээг тохойн түвшинд (${el} см) тохируулав — мөр сулраад, хүзүүний нугалалт багасна`); }
        else { X.setParam("Ho", Math.min(+X.p.Ho, 30)); X.setParam("Hd", Math.min(+X.p.Hd, 35)); X.setParam("Vo", Math.max(+X.p.Vo, 70)); X.setParam("Vd", clamp(+X.p.Vd, 75, 110)); X.setParam("A", Math.min(+X.p.A, 15)); X.note("Ачааг ойртуулж (H ≤ 30–35 см), эхлэлийг 70 см, төгсгөлийг тохой–мөрний хооронд, эргэлтийг ≤ 15° болгов"); }
        X.step(4); rr = null; layout(); chartRWL(); drawBoard(); }
      else if (k === "aid") { const seq = ["none", "table", "vac", "two"], nx = seq[(seq.indexOf(X.p.aid) + 1) % 4]; if (!base) { const n = nio(); base = { LI: n.LI, G: rulaCrit().G }; } X.setParam("aid", nx); X.step(4); rr = null; layout(); chartRWL(); drawBoard(); X.note(`Туслах хэрэгсэл: ${{ none: "байхгүй", table: "өргөх ширээ (V₀ → 75 см)", vac: "вакуум өргөгч (оператор ≈ 10 % хүч)", two: "хоёр хүн (⅔ × нийлбэр чадвар)" }[nx]}`); }
      else if (k === "cmp") compare();
      else if (k === "rec") report();
    },
    tick(dt, t) {
      if (playing && !off()) { cyc = (cyc + dt / 4) % 1; } const u = off() ? 0 : cyc < 0.15 ? 0 : cyc < 0.55 ? ease((cyc - 0.15) / 0.4) : cyc < 0.7 ? 1 : 1 - ease((cyc - 0.7) / 0.3);
      if (ga(dt)) { placeFig(u); }
      void t;
    },
    read() {
      const n = nio(), r = rr || rulaCrit(), g = n.g, S = PCT[X.p.pct] || PCT.p50, reach5 = (0.362 * 1.63) * 100 + 10, sh5 = 0.778 * 1.63 * 100, f = (v) => Number.isFinite(v) ? v.toFixed(2) : "∞";
      return [["H₀ / H₁", `${g.Ho} / ${g.Hd}`, "см"], ["V₀ / V₁", `${g.Vo} / ${g.Vd}`, "см"], ["D, A, F", `${n.D} см, ${g.A}°, ${g.F}/мин`],
        ["HM VM DM AM FM CM (₀)", ["HM", "VM", "DM", "AM", "FM", "CM"].map((q) => n.o.M[q].toFixed(2)).join(" ")], ["HM VM DM AM FM CM (₁)", ["HM", "VM", "DM", "AM", "FM", "CM"].map((q) => n.d.M[q].toFixed(2)).join(" ")],
        ["RWL₀ / RWL₁", `${f(n.RWLo)} / ${f(n.RWLd)}`, "кг"], ["LI₀ / LI₁", `${f(n.LIo)} / ${f(n.LId)}`], ["Хязгаарлагч", `${n.worst[0]} ${n.worst[1].toFixed(2)} (${n.worst[2]})`],
        ["RULA хэсгүүд", `UA ${r.UA} LA ${r.LA} W ${r.W}/${r.Tw} · N ${r.N} Tr ${r.Tr} L ${r.Lg}`], ["Хүснэгт A / B / C", `${r.a} / ${r.b} / ${r.G}`], ["RULA түвшин", lvlR(r.G)[0]],
        ["Хувийн нийцэл", `${(S * 100).toFixed(0)} см: ${Math.max(g.Ho, g.Hd) > reach5 ? "5-р хувьд хүрэхгүй" : "хүрнэ"}${Math.max(g.Vo, g.Vd) > sh5 ? ", мөрнөөс дээш" : ""}`], ["Өмнө → дараа", base ? `LI ${f(base.LI)} → ${f(n.LI)}` : "—"]];
    },
    busy: () => false,
    snap: () => ({ base, rr: !!rr }),
    load(s) { if (!s) return; base = s.base || null; rr = s.rr ? rulaCrit() : null; layout(); chartRWL(); drawBoard(); },
    dispose() { if (arcMesh) { arcMesh.geometry.dispose(); arcMesh = null; } },
  };
  return I;
};

/* ======================= fire — Гал унтраах дадлага, тасалгааны гал ======================= */
// Хувилбар: анги, эхний HRR Q0 (кВт), өсөлт α (кВт/с²), дээд Q (кВт), гадаа эсэх, голомтын диаметр D (м), дөлний суурь (нэгж)
const FSC = {
  bin: { n: "Хогийн сав (A)", c: "A", Q0: 15, a: 0.01172, Qm: 400, out: false, D: 0.45, fy: 0.72 },
  pan: { n: "Бензиний тавиур (B)", c: "B", Q0: 180, a: 0.0469, Qm: 650, out: true, D: 0.8, fy: 0.15 },
  gas: { n: "Хийн баллоны хошуу (C)", c: "C", Q0: 90, a: 0, Qm: 90, out: true, D: 0.12, fy: 0.62 },
  mg: { n: "Магнийн үртэс (D)", c: "D", Q0: 25, a: 0.00293, Qm: 200, out: true, D: 0.35, fy: 0.16 },
  elec: { n: "Цахилгааны самбар", c: "E", Q0: 10, a: 0.01172, Qm: 450, out: false, D: 0.5, fy: 0.55 },
  fry: { n: "Хайруулын тос (F)", c: "F", Q0: 35, a: 0.01172, Qm: 300, out: false, D: 0.35, fy: 0.97 },
  belt: { n: "Конвейерийн тууз", c: "A", Q0: 30, a: 0.0469, Qm: 2000, out: true, D: 1.0, fy: 0.95 },
  truck: { n: "Автосамосвалын хөдөлгүүрийн тасалгаа", c: "B", Q0: 60, a: 0.1876, Qm: 4000, out: true, D: 1.2, fy: 1.25 },
};
// Унтраагуур: тэмдэглэгээ, цацах хугацаа t (с), үйлчлэх зай r (м), унтраах чадал cap (кВт-тай дүйцэх), цацлагын өнгө
const FAG = {
  water: { n: "Ус 9 л", band: "#f8fafc", rate: "13A", t: 60, r: [2, 6], cap: 260, sp: "#bae6fd" },
  foam: { n: "Хөөс 9 л (AFFF)", band: "#fde68a", rate: "21A 144B", t: 45, r: [2, 5], cap: 380, sp: "#fefce8" },
  abc: { n: "ABC нунтаг 6 кг", band: "#2563eb", rate: "27A 183B C", t: 16, r: [2, 6], cap: 520, sp: "#e0e7ff" },
  co2: { n: "CO₂ 5 кг", band: "#111827", rate: "89B", t: 12, r: [1, 3], cap: 240, sp: "#f1f5f9" },
  wet: { n: "Нойтон химийн 6 л", band: "#facc15", rate: "25A 75F", t: 40, r: [1.5, 3], cap: 240, sp: "#fef9c3" },
  blanket: { n: "Галын хөнжил", band: "#dc2626", rate: "EN 1869", t: 4, r: [0.5, 1.5], cap: 60, sp: null },
  dpow: { n: "D ангийн нунтаг 9 кг", band: "#1e3a8a", rate: "D (Mg, Al, Li)", t: 25, r: [1, 3], cap: 200, sp: "#e2e8f0" },
};
//            A     B     C     D     цахилгаан F   (сөрөг = аюултай үр дагавар)
const FSU = { water: [1, -1, 0, -1, -1, -1], foam: [0.9, 1, 0, -1, -0.5, 0.25], abc: [0.9, 0.9, 0.8, 0.05, 0.9, 0.2], co2: [0.3, 0.8, 0.3, -1, 1, 0.2],
  wet: [0.8, 0.2, 0, -1, -0.5, 1], blanket: [0.35, 0.5, 0, 0.3, 0.1, 1], dpow: [0.2, 0.2, 0.2, 1, 0.3, 0] };
const FCI = { A: 0, B: 1, C: 2, D: 3, E: 4, F: 5 };
const FCLS = { A: "A — хатуу материал", B: "B — шатамхай шингэн", C: "C — шатамхай хий", D: "D — металл", E: "Цахилгаан тоноглол (хуучнаар E)", F: "F — хоолны тос, өөх" };
const FGR = { slow: [0.00293, "Удаан (α 0.00293)"], medium: [0.01172, "Дунд (α 0.01172)"], fast: [0.0469, "Хурдан (α 0.0469)"], ultra: [0.1876, "Хэт хурдан (α 0.1876)"] };
const FDET = { smoke: { n: "Утаа мэдрэгч (ΔT ≈ 13 K)", RTI: 1, sm: true }, heat: { n: "Дулаан мэдрэгч RTI 100, 57 °C", RTI: 100, Ta: 57 }, spr: { n: "Шүршигч RTI 50, 68 °C", RTI: 50, Ta: 68 } };
const FVENT = { closed: { n: "Хаалттай (завсар 0.02 м²)", av: 0.02 * Math.SQRT2, Av: 0, W: 0 }, door: { n: "Хаалга 0.9 × 2.0 м", av: 1.8 * Math.SQRT2, Av: 1.8, W: 0.9 }, dw: { n: "Хаалга + цонх 1.5 × 1.0 м", av: 1.8 * Math.SQRT2 + 1.5, Av: 3.3, W: 2.4 } };

OH.fire = (X) => {
  const RN = rng(834), K = 1.15, T0 = 293, FZ = -3.4, HD = 2.0;
  const s3 = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; };
  let gR = null; const geo = () => gR || (gR = geomR());
  let dr = null, rm = null, fb = 0, last = "drill", qPts = [], fPts = [], zPts = [], sum = null, blink = 0, occ = [];
  const sc = () => FSC[X.p.sc] || FSC.bin, ags = () => (dr && dr.sel) || X.p.ag, AG = () => FAG[ags()] || FAG.abc;
  const cls = () => (X.p.sc === "elec" && dr && dr.iso) ? "A" : sc().c;
  const suit = (k) => FSU[k][FCI[cls()]];
  const good = () => Object.keys(FAG).filter((k) => FSU[k][FCI[cls()]] >= 0.8).map((k) => FAG[k].n);
  const flameL = (Q, D) => Math.max(0.1, 0.235 * Math.pow(Math.max(Q, 0), 0.4) - 1.02 * D);
  function effParts(k) {
    const A = FAG[k], s = sc(), d = +X.p.d, su = suit(k);
    const aim = k === "blanket" ? 1 : ({ base: 1, flames: 0.45, top: 0.2 }[X.p.aim] ?? 1);
    const dist = k === "blanket" ? (d <= 1.5 ? 1 : 0) : d < A.r[0] ? 0.75 : d <= A.r[1] ? 1 : Math.exp(-(d - A.r[1]));
    let wind = 1; if (s.out) { wind = { behind: 1, side: 0.7, against: 0.4 }[X.p.wind] ?? 1; if (k === "co2") wind *= X.p.wind === "behind" ? 0.6 : 0.3; }
    return { su, aim, dist, wind, e: su > 0 ? su * aim * dist * wind : su };
  }
  const windV = () => !sc().out ? [0, 0, 0] : X.p.wind === "behind" ? [0, 0.25, -1.3] : X.p.wind === "side" ? [1.3, 0.25, 0] : [0, 0.25, 1.3];

  /* ---- 3D: сургалтын талбай ---- */
  const yard = new T.Group(); yard.position.set(-5.4, 0, 0); X.g.add(yard);
  const gnd = X.box(10.6, 0.04, 12.6, "#a8a29e", { r: 0.95 }); gnd.position.set(0, -0.04, 0.3); yard.add(gnd);
  const padF = X.cyl(1.1, 1.1, 0.03, "#57534e", { r: 0.95 }); padF.position.set(0, 0.0, FZ); yard.add(padF);
  const PR = {}, SHELF = {};
  const mkP = (k, f) => { const g = new T.Group(); f(g); yard.add(g); PR[k] = g; X.tag(g, `${FSC[k].n} — ${FCLS[FSC[k].c]} (дарж сонгох)`, () => { X.setParam("sc", k); I.onParam("sc"); }); };
  mkP("bin", (g) => { g.add(X.cyl(0.3, 0.25, 0.7, "#6b7280", { m: 0.5, r: 0.4 })); const p = X.sphere(0.24, "#e7e5e4", { r: 0.9 }); p.scale.y = 0.4; p.position.y = 0.66; g.add(p); });
  mkP("pan", (g) => { g.add(X.box(1.0, 0.14, 1.0, "#44403c", { m: 0.6, r: 0.5 })); const l = X.box(0.9, 0.02, 0.9, "#78350f", { r: 0.2 }); l.position.y = 0.12; g.add(l); });
  mkP("gas", (g) => { const b = X.cyl(0.17, 0.17, 0.75, "#e5e7eb", { m: 0.3, r: 0.4 }); b.position.x = -0.4; g.add(b); const c = X.cyl(0.07, 0.07, 0.12, "#475569", { m: 0.6 }); c.position.set(-0.4, 0.78, 0); g.add(c);
    const p = rod(X, 0.025, "#64748b", { m: 0.7 }); seg(p, -0.4, 0.86, 0, 0, 0.6, 0); g.add(p); const f = X.cyl(0.06, 0.06, 0.04, "#334155", { m: 0.7 }); f.position.set(0, 0.56, 0); g.add(f);
    const v = new T.Mesh(new T.TorusGeometry(0.07, 0.012, 6, 16), X.mat("#dc2626")); v.position.set(-0.4, 0.96, 0); v.rotation.x = Math.PI / 2; g.add(v); });
  mkP("mg", (g) => { g.add(X.box(0.8, 0.05, 0.8, "#64748b", { m: 0.7 })); const h = X.cyl(0.03, 0.34, 0.16, "#d1d5db", { m: 0.8, r: 0.5 }); h.position.y = 0.05; g.add(h); });
  mkP("elec", (g) => { const c = X.rbox(0.8, 1.7, 0.45, 0.03, "#9ca3af", { m: 0.4 }); g.add(c); const dd = X.box(0.36, 1.5, 0.03, "#cbd5e1", { m: 0.4 }); dd.position.set(-0.36, 0.1, 0.36); dd.rotation.y = -0.6; g.add(dd);
    const w = X.cyl(0.11, 0.11, 0.01, "#facc15", { seg: 3 }); w.rotation.x = Math.PI / 2; w.position.set(0.15, 1.35, 0.235); g.add(w); [0.4, 0.8].forEach((y) => { const b = X.box(0.6, 0.06, 0.05, "#1f2937"); b.position.set(0, y, 0.2); g.add(b); }); });
  mkP("fry", (g) => { g.add(X.rbox(0.6, 0.95, 0.55, 0.03, "#cbd5e1", { m: 0.8, r: 0.3 })); const o = X.box(0.48, 0.02, 0.4, "#a16207", { r: 0.2 }); o.position.y = 0.94; g.add(o); });
  mkP("belt", (g) => { const d = X.cyl(0.3, 0.3, 1.0, "#374151", { m: 0.5 }); d.rotation.x = Math.PI / 2; d.position.set(0, 0.65, 0.5); g.add(d); const b = X.box(2.0, 0.04, 0.85, "#111827", { r: 0.9 }); b.position.set(-1.0, 0.93, 0); g.add(b);
    [[-0.1, 0.4], [-0.1, -0.4], [-1.9, 0.4], [-1.9, -0.4]].forEach(([x, z]) => { const l = X.box(0.08, 0.9, 0.08, "#9ca3af", { m: 0.6 }); l.position.set(x, 0, z); g.add(l); }); });
  mkP("truck", (g) => { const b = X.box(1.8, 0.12, 1.3, "#eab308", { r: 0.5 }); b.position.y = 0.55; g.add(b); const t = X.box(1.8, 0.1, 1.3, "#eab308", { r: 0.5 }); t.position.y = 1.75; g.add(t);
    const bk = X.box(1.8, 1.2, 0.08, "#ca8a04"); bk.position.set(0, 0.6, -0.65); g.add(bk); const en = X.rbox(1.0, 0.6, 0.7, 0.05, "#374151", { m: 0.5 }); en.position.set(0, 0.67, -0.1); g.add(en);
    const ty = X.cyl(0.55, 0.55, 0.45, "#111827", { r: 0.9 }); ty.rotation.z = Math.PI / 2; ty.position.set(1.15, 0.55, -0.2); g.add(ty); const h = X.tube([[-0.4, 1.0, 0.1], [0, 1.25, 0.3], [0.4, 1.0, 0.2]], 0.025, "#0f172a"); g.add(h); });
  Object.keys(FSC).forEach((k, i) => (SHELF[k] = [-3.9 + i * 1.1, -5.3]));
  // унтраагуурын тавиур
  const mkExt = (k) => { const A = FAG[k], g = new T.Group();
    if (k === "blanket") { g.add(X.rbox(0.34, 0.42, 0.1, 0.03, "#dc2626", { r: 0.6 })); [-0.09, 0.09].forEach((x) => { const t = X.box(0.05, 0.08, 0.02, "#111827"); t.position.set(x, 0.42, 0); g.add(t); }); return g; }
    const h = k === "co2" ? 0.72 : 0.6, r = k === "co2" ? 0.075 : 0.09;
    g.add(X.cyl(r, r, h, "#dc2626", { m: 0.3, r: 0.35 })); const bd = X.cyl(r * 1.04, r * 1.04, h * 0.2, A.band, { r: 0.5 }); bd.position.y = h * 0.55; g.add(bd);
    const dm = X.sphere(r, "#dc2626", { m: 0.3, r: 0.35 }); dm.scale.y = 0.45; dm.position.y = h; g.add(dm); const hd = X.cyl(0.024, 0.03, 0.1, "#111827"); hd.position.y = h + r * 0.35; g.add(hd);
    const lv = X.box(0.17, 0.02, 0.035, "#111827", { m: 0.5 }); lv.position.set(0.05, h + r * 0.35 + 0.1, 0); g.add(lv);
    if (k !== "co2") { const ga = X.cyl(0.026, 0.026, 0.012, "#f8fafc"); ga.rotation.x = Math.PI / 2; ga.position.set(0, h + 0.04, 0.03); g.add(ga); }
    else { const hn = X.cyl(0.05, 0.016, 0.2, "#111827"); hn.position.set(-0.12, h * 0.55, 0.06); g.add(hn); }
    if (k === "dpow") { const dl = X.box(0.05, 0.08, 0.01, "#f8fafc"); dl.position.set(0, h * 0.3, r); g.add(dl); }
    return g; };
  const rack = X.box(0.4, 0.06, 5.6, "#475569", { m: 0.5 }); rack.position.set(-4.65, 0.02, 0.9); yard.add(rack);
  const RK = {}; Object.keys(FAG).forEach((k, i) => { const e = mkExt(k); e.position.set(-4.65, 0.06, -1.6 + i * 0.8); yard.add(e); RK[k] = e; X.tag(e, `${FAG[k].n} · ${FAG[k].rate} · ${FAG[k].t} с · ${FAG[k].r[0]}–${FAG[k].r[1]} м (дарж сонгох)`, () => { X.setParam("ag", k); I.onParam("ag"); }); });
  const selL = X.label("", [0, 0, 0]);
  // дадлагажигч, гарт барих унтраагуур, хошуу, заагч
  const tr = man(X, { k: K, shirt: "#1d4ed8" }); yard.add(tr.g); tr.g.rotation.y = Math.PI;
  tr.set({ tr: 0.15, sh: [1.0, 0.35], el: [0.5, 0.2], hp: [0.15, -0.05], kn: [0.25, 0.05] });
  const HX = {}; Object.keys(FAG).forEach((k) => { const e = mkExt(k); e.visible = false; yard.add(e); HX[k] = e; });
  const hose = rod(X, 0.022, "#111827"); yard.add(hose); const nzl = X.cyl(0.03, 0.02, 0.14, "#111827"); yard.add(nzl);
  const ptr = rod(X, 0.01, "#ef4444"); ptr.material = basic(X, { c: "#ef4444", op: 0.85 }); yard.add(ptr);
  const blk = X.box(1.25, 0.03, 1.25, "#b91c1c", { r: 0.9 }); blk.visible = false; yard.add(blk);
  // дөл, утаа, бодисын цацлага, оч
  const fl = flame(X); yard.add(fl.g);
  const smk = puffs(X, yard, 140, { c: "#3f3f46", op: 0.38, size: 0.22, life: 3.2, grow: 3, buoy: 0.5, vel: [0, 1.1, 0], spread: 0.3, drag: 0.8 });
  const spr = puffs(X, yard, 180, { c: "#e0e7ff", op: 0.55, size: 0.06, life: 0.9, grow: 4, drag: 0.35, spread: 0.2, max: 120 });
  const spk = puffs(X, yard, 80, { add: true, c: "#fde68a", op: 0.9, size: 0.04, life: 0.7, grow: 0, buoy: -5, spread: 1.6, vel: [0, 2.6, 0], max: 90 });
  // салхины уут
  const ws = new T.Group(); ws.position.set(3.9, 0, 1.2); yard.add(ws); const wp = X.cyl(0.04, 0.04, 2.6, "#64748b", { m: 0.6 }); ws.add(wp);
  const sock = X.cyl(0.07, 0.18, 0.9, "#f97316", { open: true, r: 0.7 }); sock.material = own(X, "#f97316", { side: true, r: 0.7 }); const sk = new T.Group(); sk.position.y = 2.55; ws.add(sk); sock.rotation.z = -Math.PI / 2; sk.add(sock);
  X.tag(ws, "Салхины уут — салхины дээд талаас (салхи нуруу руу) ойртоно");
  const callY = X.box(0.18, 0.18, 0.06, "#dc2626"); callY.position.set(-4.65, 1.3, 3.6); yard.add(callY); const cyL = own(X, "#fecaca", { e: "#ef4444", ei: 0 }); const cyb = X.sphere(0.05, "#fecaca"); cyb.material = cyL; cyb.position.set(-4.65, 1.5, 3.6); yard.add(cyb);
  X.tag(callY, "Гар мэдээлэгч (дохиолол) — эхлээд дохио өгч 101-д мэдээлнэ");
  const bd = board(X, 5.0, 2.5, { y: 2.3, px: 1024 }); bd.g.position.set(0, 0, -6.9); yard.add(bd.g);
  const lblF = X.label("", [0, 0, 0]);

  /* ---- 3D: огтлолтой өрөө (метрээр, масштабтай) ---- */
  const room = new T.Group(); X.g.add(room); const rS = new T.Group(); room.add(rS);
  const unit = (c, o) => X.box(1, 1, 1, c, o);
  const rFloor = unit("#d6d3d1", { r: 0.9 }), rBack = unit("#e7e5e4", { r: 0.9 }), rLeft = unit("#f5f5f4", { r: 0.9 }); [rFloor, rBack, rLeft].forEach((m) => rS.add(m));
  const rCeil = X.box(1, 1, 1, X.glass()); rS.add(rCeil);
  const door = X.box(0.06, 2.0, 0.9, "#7c2d12", { r: 0.6 }); const doorP = new T.Group(); doorP.add(door); door.position.z = 0.45; rS.add(doorP);
  const win = X.box(1.5, 1.0, 0.04, X.glass()); rS.add(win);
  const exitS = X.box(0.05, 0.2, 0.45, "#16a34a"); exitS.material = own(X, "#16a34a", { e: "#22c55e", ei: 0.6 }); rS.add(exitS); X.tag(exitS, "Гарцын тэмдэг (гэрэлтдэг)");
  const cp = X.box(0.05, 0.12, 0.12, "#dc2626"); rS.add(cp); X.tag(cp, "Гар мэдээлэгч");
  const sofa = X.rbox(1.6, 0.45, 0.8, 0.08, "#9a3412", { r: 0.9 }); rS.add(sofa); const sofB = X.rbox(1.6, 0.5, 0.18, 0.06, "#9a3412", { r: 0.9 }); rS.add(sofB);
  const rfl = flame(X, { li: 0.6 }); rS.add(rfl.g);
  const rsm = puffs(X, rS, 100, { c: "#52525b", op: 0.35, size: 0.18, life: 2.0, grow: 2.5, buoy: 1.2, vel: [0, 1.4, 0], spread: 0.25 });
  const smM = own(X, "#3f3f46", { op: 0.25 }); const smoke = new T.Mesh(rFloor.geometry, smM); rS.add(smoke);
  const det = X.cyl(0.08, 0.08, 0.05, "#f8fafc"); rS.add(det); const dLed = own(X, "#7f1d1d", { e: "#ef4444", ei: 0 }); const led = X.sphere(0.025, "#7f1d1d"); led.material = dLed; rS.add(led);
  X.tag(det, "Таазны мэдрэгч (утаа/дулаан) — Alpert-ийн таазны урсгалд хариу үйлдэл");
  const sph = X.cyl(0.03, 0.05, 0.08, "#b45309", { m: 0.7 }); rS.add(sph); X.tag(sph, "Шүршигч толгой (шилэн колба 68 °C)");
  const wsp = puffs(X, rS, 120, { c: "#93c5fd", op: 0.5, size: 0.04, life: 1.0, grow: 1, buoy: -8, spread: 1.2, vel: [0, -1, 0], max: 110 });
  occ = [["#0ea5e9", 0.3, 0.35], ["#16a34a", 0.8, 0.75], ["#a855f7", 0.55, 0.85]].map(([c, fx, fz]) => { const m = man(X, { k: 1, shirt: c, helmet: false }); rS.add(m.g); return { m, fx, fz, x: 0, z: 0, out: false, c }; });
  const lblR = X.label("", [0, 0, 0]);
  const ov = X.overlay({ title: "Гал унтраагуур · өрөөний загвар", w: 240, h: 150 });
  function geomR() {
    const A = +X.p.A, H = +X.p.H, w = Math.sqrt(1.5 * A), dp = A / w, V = FVENT[X.p.vent] || FVENT.door, P = 2 * (w + dp), AT = 2 * A + P * H - V.Av;
    return { A, H, w, dp, V, P, AT, r: clamp(0.3 * w, 1.5, 5), Qfo: 7.8 * AT + 378 * V.av, Qv: 1500 * V.av, QF: Math.min(250 * 0.4 * A, 8000), fx: 0.62 * w, fz: 0.45 * dp, dz: 0.72 * dp };
  }
  function layoutRoom() {
    const g = gR = geomR(), s = Math.min(8.2 / g.w, 5.6 / g.dp, 1.15);
    room.position.set(5.9 - g.w * s / 2, 0, -1.2 - g.dp * s / 2); rS.scale.setScalar(s); room.userData.s = s;
    rFloor.scale.set(g.w, 0.05, g.dp); rFloor.position.set(g.w / 2, -0.05, g.dp / 2);
    rBack.scale.set(g.w, g.H, 0.12); rBack.position.set(g.w / 2, 0, -0.06); rLeft.scale.set(0.12, g.H, g.dp); rLeft.position.set(-0.06, 0, g.dp / 2);
    rCeil.scale.set(g.w, 0.04, g.dp * 0.55); rCeil.position.set(g.w / 2, g.H, g.dp * 0.275);
    doorP.position.set(0.02, 0, g.dz - 0.45); doorP.rotation.y = X.p.vent === "closed" ? 0 : -1.3; win.visible = X.p.vent === "dw"; win.position.set(g.w * 0.35, 1.2, 0.02);
    exitS.position.set(0.05, 2.25, g.dz); cp.position.set(0.05, 1.4, g.dz + 0.8);
    sofa.position.set(g.fx, 0, g.fz); sofB.position.set(g.fx, 0.3, g.fz - 0.35); rfl.g.position.set(g.fx, 0.45, g.fz); rsm.src = [g.fx, 0.8, g.fz]; rsm.box = [0.4, 0.2, 0.3];
    det.position.set(g.fx - g.r, g.H - 0.05, g.fz); led.position.set(g.fx - g.r, g.H - 0.06, g.fz + 0.06);
    sph.position.set(g.fx - g.r * 0.7, g.H - 0.08, g.fz + 0.3); wsp.src = [g.fx - g.r * 0.7, g.H - 0.12, g.fz + 0.3]; wsp.floor = 0;
    occ.forEach((o) => { o.red = false; o.m.g.traverse((m) => { if (m.userData.om) { m.material = m.userData.om; m.userData.om = null; } }); o.m.set({}); o.x = o.fx * g.w; o.z = o.fz * g.dp; o.out = false; o.m.g.visible = true; o.m.g.position.set(o.x, 0, o.z); o.m.g.rotation.y = Math.atan2(-o.x, g.dz - o.z); });
    smoke.visible = false; lblR.pos = [5.9, g.H * s + 0.6, -1.2];
  }

  /* ---- дадлагын загвар ---- */
  function qFree(t) { const s = sc(); let q = Math.min(s.Qm, s.Q0 + s.a * t * t); if (X.p.sc === "gas" && dr && dr.iso) q *= Math.exp(-(t - dr.tIso) / 3); return q * (dr ? dr.boost : 1); }
  function newDrill() {
    const td = +X.p.td; dr = { t: td, Qf: 0, Q: 0, x: 0, m: 1, alarm: false, tAlarm: null, sel: null, pin: false, aimed: false, on: false, iso: false, tIso: 0, ext: false, tExt: null, rg: false, reign: 0, boost: 1, cons: false,
      tFirst: null, dFirst: null, aimFirst: null, windFirst: null, sup: 0, done: false, tEmpty: null, warn: false, hot: 0, qr: 0, qd: 0, errs: [] };
    qPts = []; fPts = []; last = "drill"; X.chartCfg({ x: "t, с (гал гарснаас)", y: "Q, кВт", type: "line", xr: null, yr: null, series: [{ n: "Q — унтраалттай", c: "#ea580c" }, { n: "Q = Q₀ + α·t² (үйлдэлгүй)", c: "#94a3b8" }], lines: [{ y: AG().cap, n: `Унтраагуурын чадал ≈ ${AG().cap} кВт`, c: "#2563eb" }] });
  }
  const need = () => !dr || dr.done ? (newDrill(), dr) : dr;
  function consequence(k) {
    const c = cls(); dr.cons = true;
    if (c === "E") { dr.errs.push("гүйдэлтэй тоноглолд дамжуулагч бодис"); finish("Цахилгаанд цохиулах аюул! (дуураймал) — тэжээлийг таслаагүй", false); X.note("⚡ Ус/хөөсний цацраг гүйдэл дамжуулж цохиулах аюултай — эхлээд таслуурыг таслах, CO₂/нунтаг хэрэглэх", true); return; }
    if (c === "F") { dr.boost = 3; fb = 2.5; X.note("ГАЛТ БӨМБӨЛӨГ! 300 °C тосонд орсон ус шууд уур болж (1 л → ~1700 л) шатаж буй тосыг цацав", true); dr.errs.push("тосонд ус — галт бөмбөлөг"); }
    else if (c === "B") { dr.boost = 2.2; fb = 1.2; X.note("Усны цацраг шатаж буй шингэнийг цацаж, гал тархлаа (ус шингэний доор орж буцалж түлшийг шиднэ)", true); dr.errs.push("шингэнд усны цацраг — тархсан"); }
    else if (c === "D") { dr.boost = 2.5; fb = 1.5; spk.set(1); X.note(k === "co2" ? "2Mg + CO₂ → 2MgO + C: магни CO₂-д үргэлжлэн шатаж дүрэлзлээ" : "Mg + 2H₂O → Mg(OH)₂ + H₂↑: устөрөгч ялгарч гал дүрэлзлээ (дэлбэрэх аюул)", true); dr.errs.push("металлд ус/CO₂ — дүрэлзсэн"); }
  }
  function reignWhy() {
    const c = cls(), k = dr.sel, s = X.p.sc;
    if (s === "gas" && !dr.iso) return "хийн урсгалыг хаагаагүй — хий цацагдсаар халуун гадаргаас дахин асав (хий хуримтлагдвал дэлбэрнэ)";
    if (c === "F" && k !== "wet" && k !== "blanket") return "тос өөрөө авалцах температураас (~ 300 °C) дээш хэвээр — хөргөөгүй, саван үе үүсээгүй";
    if (c === "A" && k === "co2") return "CO₂ хөргөхгүй — улайссан нүүрс дахин дүрэлзэв";
    if (s === "belt" && !dr.iso) return "туузны хөтлөгчийг зогсоогоогүй — үрэлтийн халалт үргэлжилж байна";
    if (s === "truck" && !dr.iso) return "хөдөлгүүр ажилласаар — гидравлик тос халуун гадарга руу цацагдсаар";
    if (s === "elec" && !dr.iso) return "тэжээл таслаагүй — богино холболт дахин асаав";
    return null;
  }
  function score() {
    const d = dr, s = sc(), it = []; let p = 0;
    if (d.alarm && (d.tFirst == null || d.tAlarm <= d.tFirst)) p += 2; else it.push("дохио өгөөгүй/хожуу");
    if (d.sel && suit(d.sel) >= 0.8) p += 2; else it.push("бодис тохироогүй");
    if (d.dFirst != null && d.dFirst >= 2 && d.dFirst <= 3.5) p++; else it.push("зай 2–3 м биш");
    if (d.sel === "blanket" || d.aimFirst === "base") p++; else it.push("суурь руу чиглүүлээгүй");
    if (!s.out || d.windFirst === "behind") p++; else it.push("салхины доод талаас");
    if (!["gas", "elec", "belt", "truck"].includes(X.p.sc) || d.iso) p++; else it.push("тэжээл/урсгал таслаагүй");
    if (d.tFirst != null && d.tFirst <= 60) p++; else it.push("хариу үйлдэл > 60 с");
    if (!d.cons) p++;
    return [p, it];
  }
  function finish(res, ok) {
    const d = dr; if (!d || d.done) return; d.done = true; d.on = false; X.act("sq", { on: false });
    const [p, it] = score(); d.score = p; it.forEach((e) => { if (!d.errs.includes(e)) d.errs.push(e); });
    X.row([sc().n, cls() === "E" ? "Цахилгаан" : cls(), d.sel ? FAG[d.sel].n : "—", d.tFirst != null ? +d.tFirst.toFixed(0) : "—", res, d.tExt != null && d.tFirst != null ? +(d.tExt - d.tFirst).toFixed(1) : "—", d.errs.join("; ") || "—"]);
    sum = `<b>${sc().n}</b> — ${FCLS[cls()]}. Тохирох бодис: ${good().join(", ") || "зөвхөн тусгай арга"}. Үр дүн: <b>${res}</b>; гал гарснаас ${d.tFirst != null ? d.tFirst.toFixed(0) + " с" : "—"}-т шүршиж эхэлсэн, Q<sub>max</sub> ≈ ${(d.Qmax || 0).toFixed(0)} кВт, унтраагуурын чадал ≈ ${AG().cap} кВт (${AG().rate}, ${AG().t} с). Үйлдлийн оноо <b>${p}/10</b>${d.errs.length ? " — алдаа: " + d.errs.join(", ") : ""}. ${ok ? "Зөв анги, эрт, суурь руу — 15 орчим секундын бодис хангалттай." : "Q = α·t² хурдан өсдөг тул хожимдсон, буруу бодис эсвэл буруу чиглэл унтраагуурыг хүчингүй болгоно."}`;
    X.result(sum); X.step(3); drawBoard();
  }
  function stepDrill(h) {
    const d = dr, s = sc(), A = AG(); d.t += h; if (fb > 0) fb -= h;
    d.Qf = qFree(d.t); if (!d.ext && X.p.sc === "gas" && d.iso && d.Qf < 1) d.x = 1;
    if (d.on && d.m > 0) {
      d.m = Math.max(0, d.m - h / A.t); const P = effParts(ags());
      if (P.e < 0) { if (!d.cons) consequence(ags()); if (d.done) return; } else d.x += P.e * A.cap / (A.t * Math.max(d.Qf, 1)) * h;
      if (d.m <= 0) { d.on = false; d.tEmpty = d.t; X.act("sq", { on: false }); if (!d.ext) X.note(`${A.n} хоосорлоо (${A.t} с)`, true); }
    } else if (!d.ext) d.x = Math.max(0, d.x - h * 0.03);
    if (d.sup > 0) { d.sup -= h; if (s.c === "B" || s.c === "A") d.x += 0.07 * h; }
    if (!d.ext && d.x >= 1) { d.ext = true; d.tExt = d.t; d.x = 1; d.rg = false; d.on = false; X.act("sq", { on: false }); X.note("Гал унтарлаа — 2–3 м зайд ажиглаж, дахин авалцахыг шалга"); X.step(3); }
    if (d.ext) { const since = d.t - d.tExt;
      if (since > 5 && !d.rg) { d.rg = true; const why = reignWhy(); if (why) { d.ext = false; d.x = 0.55; d.reign++; d.tExt = null; fb = 0.6; X.note("Дахин авалцлаа: " + why, true); if (!d.errs.includes("дахин авалцсан")) d.errs.push("дахин авалцсан"); } }
      if (since > 10 && d.rg && d.ext) finish(d.reign ? `Унтарсан (${d.reign} удаа дахин авалцсан)` : "Унтарсан, дахин авалцаагүй", true); }
    d.Q = d.ext ? 0 : d.Qf * (1 - clamp(d.x, 0, 1));
    d.Qmax = Math.max(d.Qmax || 0, d.Q);
    d.qr = 0.3 * d.Q / (4 * Math.PI * Math.max(0.5, +X.p.d) ** 2);
    d.hot = d.qr > 5 ? d.hot + h : 0;
    if (d.qr > 12.5 || d.hot > 10) { d.errs.push(`цацраг ${d.qr.toFixed(1)} кВт/м²`); finish("Түлэгдэх аюул — хэт ойр / хэт том гал, ухраагүй", false); return; }
    if (!d.ext && d.Q > 3 * A.cap && !d.warn) { d.warn = true; X.note("Гал унтраагуурын чадлаас 3 дахин томорлоо — ухарч, хаалгыг хааж, нүүлгэ!", true); }
    if (d.tEmpty != null && !d.ext && d.t - d.tEmpty > 3) finish("Бодис дууссан — гал унтраагүй", false);
    if (d.t > 600 && !d.done) finish("Хугацаа хэтэрсэн", false);
    d.qd += h; if (d.qd >= 0.5) { d.qd = 0; qPts.push([+d.t.toFixed(1), +d.Q.toFixed(1)]); fPts.push([+d.t.toFixed(1), +(qFree(d.t) / d.boost).toFixed(1)]); X.plot(0, +d.t.toFixed(1), +d.Q.toFixed(1)); X.plot(1, +d.t.toFixed(1), +(qFree(d.t) / d.boost).toFixed(1)); }
  }

  /* ---- тасалгааны хоёр бүсийн загвар ---- */
  function newRoom() {
    layoutRoom(); const g = geo(); last = "room"; zPts = [];
    rm = { t: 0, Q: 0, mL: 0, E: 0, z: g.H, TL: T0, Td: T0, Tg: T0, u: 0, tDet: null, tSpr: null, Qa: 0, fed: 0, ms: 0, mco: 0, ox: 3000 * 1.2 * g.A * g.H * 0.6, aset: null, why: "", tFo: null, Qfo0: 0, run: true, done: false, evac: false, tAlarm: null, vis: 99, ppm: 0, pd: 0, Qmax: 0 };
    X.chartCfg({ x: "t, с", y: "Q, МВт · z, м", type: "line", xr: null, yr: null, series: [{ n: "Q, МВт", c: "#ea580c" }, { n: "Утааны давхарга z, м", c: "#475569" }, { n: "Мэдрэгч / шүршигч ажилласан", c: "#dc2626" }],
      lines: [{ y: 2, n: "Тэсвэрлэх хил z = 2 м", c: "#16a34a" }, { y: +(g.Qfo / 1000).toFixed(2), n: `Q_fo (Thomas) ${(g.Qfo / 1000).toFixed(2)} МВт`, c: "#dc2626" }] });
  }
  function stepRoom(h) {
    const g = geo(), r = rm, a = (FGR[X.p.gr] || FGR.medium)[0]; r.t += h;
    let Q = a * r.t * r.t;
    if (r.tFo != null) Q = Math.max(Q, lerp(r.Qfo0, Math.min(g.Qv, g.QF), clamp((r.t - r.tFo) / 30, 0, 1)));
    Q = Math.min(Q, g.QF); if (r.tSpr != null) Q = Math.min(Q, r.Qa * Math.exp(-(r.t - r.tSpr) / 120));
    if (r.ox <= 0) Q = Math.min(Q, g.Qv); else r.ox -= Math.max(0, Q - g.Qv) * h;
    r.Q = Q; r.Qmax = Math.max(r.Qmax, Q);
    const Qc = 0.7 * Q, ze = Math.max(0.1, r.z - 0.45), mp = Qc > 0 ? 0.071 * Math.cbrt(Qc) * ze ** (5 / 3) + 0.0018 * Qc : 0;
    const rho = 353 / r.TL, dT = r.TL - T0; let mo = 0;
    if (g.V.W > 0 && r.z < HD && dT > 0) mo = Math.min(0.7 * (2 / 3) * g.V.W * rho * Math.sqrt(2 * GR * dT / T0) * (HD - r.z) ** 1.5, r.mL / h * 0.5);
    const fo = r.mL > 1e-6 ? mo / r.mL : 0, Aw = g.A + g.P * (g.H - r.z);
    r.mL = Math.max(0, r.mL + (mp - mo) * h); r.E = Math.max(0, r.E + (Qc - 0.015 * Aw * dT - mo * dT) * h);
    const mf = Q / 20000 * h; r.ms = Math.max(0, r.ms + 0.03 * mf - fo * r.ms * h); r.mco = Math.max(0, r.mco + (r.ox <= 0 ? 0.2 : 0.02) * mf - fo * r.mco * h);
    r.TL = r.mL > 1e-4 ? Math.min(1400, T0 + r.E / r.mL) : T0;
    const rL = 353 / r.TL, Vmax = g.A * (g.H - 0.1); if (r.mL / rL > Vmax) r.mL = Vmax * rL; const VL = r.mL / rL; r.z = g.H - VL / g.A;
    const kap = VL > 1e-3 ? 8700 * r.ms / VL : 0; r.vis = kap > 0.03 ? 3 / kap : 99;
    r.ppm = VL > 1e-3 ? r.mco / VL / rL * (29 / 28) * 1e6 : 0; if (r.z < 2) r.fed += r.ppm / 35000 * h / 60;
    const Hc = Math.max(0.5, g.H - 0.45), rr = g.r; let dTj, u;
    if (rr / Hc <= 0.18) { dTj = 16.9 * Q ** (2 / 3) / Hc ** (5 / 3); u = 0.96 * Math.cbrt(Q / Hc); } else { dTj = 5.38 * (Q / rr) ** (2 / 3) / Hc; u = 0.195 * Math.cbrt(Q) * Math.sqrt(Hc) / rr ** (5 / 6); }
    r.Tg = r.TL + dTj; r.u = u; const D = FDET[X.p.det] || FDET.smoke;
    r.Td += Math.min(1, Math.sqrt(Math.max(u, 0.01)) / D.RTI * h) * (r.Tg - r.Td);
    if (r.tDet == null && (D.sm ? r.Td - T0 >= 13 : r.Td - 273 >= D.Ta)) { r.tDet = r.t; if (X.p.det === "spr") { r.tSpr = r.t; r.Qa = Q; } X.note(`${D.n} ${r.t.toFixed(0)} с-т ажиллав (Q ${Q.toFixed(0)} кВт, таазны урсгал ΔT ${dTj.toFixed(0)} K, u ${u.toFixed(2)} м/с)`); X.plot(2, +r.t.toFixed(0), +g.H.toFixed(2)); X.step(4); }
    if (r.tFo == null && r.TL - 273 >= 500) { r.tFo = r.t; r.Qfo0 = Q; X.note(`FLASHOVER ${r.t.toFixed(0)} с: дээд давхарга ${(r.TL - 273).toFixed(0)} °C (≥ 500–600 °C), шалан дээр ~20 кВт/м²`, true); }
    if (r.aset == null) { const Tc = r.TL - 273, why = Tc >= 200 ? "давхаргын T ≥ 200 °C (цацраг ≥ 2.5 кВт/м²)" : r.z < 2 ? (r.vis < 10 ? "давхарга < 2 м, харагдац < 10 м" : Tc > 60 ? "давхарга < 2 м, T > 60 °C" : r.fed >= 0.3 ? "CO FED ≥ 0.3" : null) : null;
      if (why) { r.aset = r.t; r.why = why; X.note(`ASET = ${r.t.toFixed(0)} с: ${why}`, true); } }
    const R = rset(); if (R && !r.evac && r.t >= R.det) r.evac = true;
    r.pd += h; if (r.pd >= 5) { r.pd = 0; zPts.push([+r.t.toFixed(0), +r.z.toFixed(2), +(Q / 1000).toFixed(3)]); X.plot(0, +r.t.toFixed(0), +(Q / 1000).toFixed(3)); X.plot(1, +r.t.toFixed(0), +r.z.toFixed(2)); }
    if (r.t >= 900 || (r.aset != null && r.t >= r.aset + 120 && (!R || r.t > R.tot + 10))) endRoom();
  }
  function rset() { if (!rm) return null; const g = geo(), det = rm.tAlarm != null ? Math.min(rm.tDet ?? 1e9, rm.tAlarm) : rm.tDet; if (det == null) return null;
    const N = Math.max(2, Math.round(g.A / 10)), L = 0.9 * (g.w + g.dp), tt = Math.max(L / 1.2, N / (1.3 * 0.9)); return { det, al: 15, pm: +X.p.pm, tt, N, L, tot: det + 15 + +X.p.pm + tt }; }
  function endRoom() {
    const r = rm; if (!r || r.done) return; r.done = true; r.run = false; X.act("room", { on: false }); const R = rset(), g = geo();
    const ok = R && (r.aset == null || r.aset >= 1.5 * R.tot);
    X.row([`Тасалгаа ${g.A} м² × ${g.H} м, ${(FGR[X.p.gr] || FGR.medium)[1].split(" ")[0]}`, "A", (FDET[X.p.det] || FDET.smoke).n, +X.p.pm, `ASET ${r.aset != null ? r.aset.toFixed(0) : "> " + r.t.toFixed(0)} с / RSET ${R ? R.tot.toFixed(0) : "—"} с`, r.tSpr != null ? +r.tSpr.toFixed(0) : "—", ok ? "—" : R ? "ASET < 1.5·RSET" : "илрүүлээгүй"]);
    sum = `Хоёр бүсийн загвар: ṁ = 0.071·Q<sub>c</sub><sup>1/3</sup>·z<sup>5/3</sup> + 0.0018·Q<sub>c</sub>. Илрүүлэлт ${r.tDet != null ? r.tDet.toFixed(0) + " с" : "болоогүй"}${r.tSpr != null ? ", шүршигч Q-г " + r.Qa.toFixed(0) + " кВт-д барьсан" : ""}; Q<sub>max</sub> ${r.Qmax.toFixed(0)} кВт; flashover ${r.tFo != null ? r.tFo.toFixed(0) + " с" : "болоогүй"} (Q<sub>fo</sub> = 7.8·A<sub>T</sub> + 378·A<sub>v</sub>√H<sub>v</sub> = ${g.Qfo.toFixed(0)} кВт). <b>ASET ${r.aset != null ? r.aset.toFixed(0) + " с (" + r.why + ")" : "&gt; " + r.t.toFixed(0) + " с"}</b>, <b>RSET ${R ? R.tot.toFixed(0) : "—"} с</b>${R ? ` (илрүүлэлт ${R.det.toFixed(0)} + дохио ${R.al} + хөдлөхийн өмнөх ${R.pm} + явах ${R.tt.toFixed(0)})` : ""} → ${ok ? "ASET ≥ 1.5·RSET — нүүлгэлт аюулгүй" : "<b>нөөц хүрэлцэхгүй</b>: эрт илрүүлэлт, шүршигч, хөдлөхийн өмнөх хугацааг богиносгох"}.`;
    X.result(sum); X.step(5); bars(); drawBoard();
  }
  function bars() { const R = rset(), r = rm; if (!r) return; X.chartCfg({ x: "", y: "Хугацаа, с", lines: [] }); X.bars([["Илрүүлэлт", R ? +R.det.toFixed(0) : 0, "#64748b"], ["RSET", R ? +R.tot.toFixed(0) : 0, "#2563eb"], ["1.5·RSET", R ? +(1.5 * R.tot).toFixed(0) : 0, "#93c5fd"], ["ASET", +(r.aset ?? r.t).toFixed(0), r.aset != null && R && r.aset < 1.5 * R.tot ? "#dc2626" : "#16a34a"]]); }

  /* ---- дүрслэл ---- */
  function placeYard() {
    const s = sc(), k = X.p.ag;
    Object.entries(PR).forEach(([n, g]) => { if (n === X.p.sc) { g.position.set(0, 0.02, FZ); g.scale.setScalar(1); } else { const [x, z] = SHELF[n]; g.position.set(x, 0.02, z); g.scale.setScalar(0.5); } });
    Object.entries(RK).forEach(([n, e]) => (e.visible = !(dr && dr.sel === n)));
    Object.entries(HX).forEach(([n, e]) => (e.visible = !!(dr && dr.sel === n)));
    const d = +X.p.d, z = FZ + 0.4 + d * K; tr.g.position.set(0.25, 0, z);
    ws.visible = s.out; const w = windV(); sk.rotation.y = Math.atan2(-w[2], w[0]); smk.wind = [w[0] * 0.8, 0.3, w[2] * 0.8]; spr.wind = [w[0] * 0.6, 0, w[2] * 0.6];
    if (dr && dr.sel) { const e = HX[dr.sel]; e.position.set(0.55, 0.35, z - 0.1); }
    const R = RK[k]; selL.pos = [yard.position.x + R.position.x, 1.25, R.position.z]; setL(selL, `▶ ${FAG[k].n}`);
    spr.mat.color.copy(X.col(FAG[ags()].sp || "#e2e8f0"));
  }
  const tgt = new T.Vector3(), nz = new T.Vector3();
  function visYard(t, dt) {
    const s = sc(), Q = dr ? dr.Q : s.Q0, D = s.D, L = flameL(Q, D) * (fb > 0 ? 2.6 : 1);
    const fy = s.fy * (X.p.sc === "elec" ? 1 : 1), fz = FZ + (X.p.sc === "elec" ? 0.3 : 0), fx = X.p.sc === "truck" ? 0 : 0;
    fl.g.position.set(fx, fy, fz); fl.set(Q > 0.5 ? L * K : 0, Math.max(0.12, D / 2) * K * (fb > 0 ? 2 : 1)); fl.tick(t);
    fl.mo.color.copy(X.col(X.p.sc === "mg" ? "#f8fafc" : "#ff7a1a"));
    s3(smk.src, fx, fy + L * K * 0.9, fz); smk.set(Q > 1 ? clamp(Q / 300, 0.15, 1) : 0); smk.upd(dt);
    if (spk.rate > 0) { s3(spk.src, fx, fy, fz); spk.set(fb > 0 ? 1 : 0); } spk.upd(dt);
    const d = +X.p.d, z = FZ + 0.4 + d * K, on = !!(dr && dr.on && !dr.done && dr.sel !== "blanket");
    nz.set(0.05, 1.12, z - 0.55); const aimY = X.p.aim === "base" ? fy + 0.05 : X.p.aim === "flames" ? fy + L * K * 0.45 : fy + L * K * 0.95;
    tgt.set(fx + (on ? Math.sin(t * 3.2) * D * K * 0.55 : 0), aimY, fz);
    const hv = dr && dr.sel && dr.sel !== "blanket"; hose.visible = nzl.visible = !!hv;
    if (hv) { const e = HX[dr.sel]; seg(hose, e.position.x, e.position.y + 0.6, e.position.z, nz.x, nz.y, nz.z); nzl.position.copy(nz); nzl.lookAt(tgt); nzl.rotateX(Math.PI / 2); }
    ptr.visible = !!(dr && dr.aimed && hv && !dr.done); if (ptr.visible) seg(ptr, nz.x, nz.y, nz.z, tgt.x, tgt.y, tgt.z);
    s3(spr.src, nz.x, nz.y, nz.z); s3(spr.vel, (tgt.x - nz.x) / 0.55, (tgt.y - nz.y) / 0.55 + 1.2, (tgt.z - nz.z) / 0.55); spr.set(on ? 1 : 0); spr.upd(dt);
    blk.visible = !!(dr && dr.sel === "blanket" && dr.x > 0.2); if (blk.visible) blk.position.set(fx, fy + 0.02, fz);
    cyL.emissiveIntensity = dr && dr.alarm ? (Math.sin(t * 10) > 0 ? 1.5 : 0) : 0;
    const lp = fl.g.position; s3(lblF.pos, yard.position.x + lp.x, lp.y + Math.max(L * K, 0.4) + 0.5, lp.z);
    setL(lblF, `${cls() === "E" ? "Цахилгаан" : cls() + " анги"} · Q ${Q.toFixed(0)} кВт${dr && dr.ext ? " · унтарсан" : ""}`);
  }
  function visRoom(t, dt) {
    const g = geo(), r = rm;
    if (!r) { rfl.set(0, 0); rsm.set(0); rsm.upd(dt); wsp.set(0); wsp.upd(dt); setL(lblR, `${g.A} м² × ${g.H} м · ${(FVENT[X.p.vent] || FVENT.door).n}`); return; }
    const Df = Math.max(0.3, Math.sqrt(4 * (r.Q / 250) / Math.PI)); rfl.set(r.Q > 1 ? Math.min(g.H - 0.45, flameL(r.Q, Df)) : 0, Df / 2); rfl.tick(t);
    rsm.set(r.Q > 1 ? clamp(r.Q / 400, 0.2, 1) : 0); rsm.upd(dt);
    const th = g.H - r.z; smoke.visible = th > 0.03; smoke.scale.set(g.w, Math.max(0.01, th), g.dp); smoke.position.set(g.w / 2, r.z, g.dp / 2);
    smM.opacity = clamp(0.12 + (r.vis < 99 ? 3 / r.vis / 3 : 0), 0.12, 0.62); smM.color.copy(X.col(mix("#a1a1aa", "#18181b", clamp(3 / r.vis / 0.6, 0, 1))));
    dLed.emissiveIntensity = r.tDet != null ? (Math.sin(t * 8) > 0 ? 2 : 0.2) : 0; wsp.set(r.tSpr != null && r.Q > 1 ? 1 : 0); wsp.upd(dt);
    const R = rset(); exitS.material.emissiveIntensity = R ? (Math.sin(t * 6) > 0 ? 1.4 : 0.4) : 0.6;
    if (R && r.evac) { occ.forEach((o) => { if (o.out) return; if (r.t < R.det + R.al + R.pm) return; const dx = 0 - o.x, dz = g.dz - o.z, L = Math.hypot(dx, dz); if (L < 0.2) { o.out = true; o.m.g.visible = false; return; }
      const st = Math.min(L, 1.2 * dt * (+X.p.tx)); o.x += dx / L * st; o.z += dz / L * st; o.m.g.position.set(o.x, 0, o.z); o.m.g.rotation.y = Math.atan2(dx, dz); o.m.set({ hp: [Math.sin(t * 8) * 0.4, -Math.sin(t * 8) * 0.4], kn: [0.3, 0.3] }); }); }
    occ.forEach((o) => { if (!o.out && r.aset != null && !o.red) { o.red = true; o.m.g.traverse((m) => { if (m.isMesh && m.material && m.material.color && m.material.color.getHexString() === X.col(o.c).getHexString()) m.userData.om = m.material; m.material = X.mat("#dc2626"); }); } });
    setL(lblR, `t ${r.t.toFixed(0)} с · z ${r.z.toFixed(2)} м · ${(r.TL - 273).toFixed(0)} °C · Q ${r.Q.toFixed(0)} кВт`);
  }
  function drawOv() { const c = ov.ctx, d = dr, A = AG(); c.fillStyle = "#0b1220"; c.fillRect(0, 0, 240, 150);
    if (last === "drill") {
      txt(c, A.n, 10, 14, { f: F(12, 800), c: "#93c5fd" }); txt(c, A.rate, 230, 14, { f: F(11, 700), c: "#cbd5e1", a: "right" });
      const m = d ? d.m : 1; c.strokeStyle = "#334155"; c.lineWidth = 8; c.beginPath(); c.arc(42, 64, 26, Math.PI * 0.8, Math.PI * 2.2); c.stroke();
      c.strokeStyle = m > 0.05 ? "#22c55e" : "#ef4444"; c.beginPath(); c.arc(42, 64, 26, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * m)); c.stroke(); txt(c, `${(m * 100).toFixed(0)} %`, 42, 66, { f: F(12, 800), c: "#e2e8f0", a: "center" });
      txt(c, d && d.pin ? "хадаас ✓" : "хадаас ●", 42, 104, { f: F(11, 700), c: d && d.pin ? "#86efac" : "#fca5a5", a: "center" });
      const Q = d ? d.Q : sc().Q0; txt(c, `Q ${Q.toFixed(0)} кВт`, 86, 40, { f: F(16, 800), c: "#fdba74" }); txt(c, `чадал ${A.cap} кВт`, 86, 60, { f: F(12, 700), c: "#94a3b8" });
      c.fillStyle = "#1e293b"; c.fillRect(86, 70, 144, 10); c.fillStyle = Q > A.cap ? "#ef4444" : "#f97316"; c.fillRect(86, 70, 144 * clamp(Q / (A.cap * 2), 0, 1), 10); c.fillStyle = "#e2e8f0"; c.fillRect(86 + 72, 67, 2, 16);
      txt(c, `цацраг ${d ? d.qr.toFixed(1) : "—"} кВт/м²`, 86, 96, { f: F(12, 700), c: d && d.qr > 5 ? "#fca5a5" : "#cbd5e1" }); txt(c, `t ${d ? d.t.toFixed(0) : "—"} с`, 86, 114, { f: F(12, 700), c: "#cbd5e1" });
      txt(c, d ? (d.done ? `дууссан · оноо ${d.score}/10` : d.ext ? "унтарсан — ажигла" : d.on ? "ШҮРШИЖ БАЙНА" : "бэлэн") : "«Дохио» эсвэл «Сонгох»-оос эхэл", 10, 138, { f: F(12, 800), c: "#e2e8f0" });
    } else { const r = rm; if (!r) return; const R = rset();
      [["t", r.t.toFixed(0) + " с"], ["Q", r.Q.toFixed(0) + " кВт"], ["z давхарга", r.z.toFixed(2) + " м"], ["T давхарга", (r.TL - 273).toFixed(0) + " °C"], ["харагдац", r.vis >= 99 ? "> 30 м" : r.vis.toFixed(1) + " м"], ["CO / FED", `${r.ppm.toFixed(0)} ppm / ${r.fed.toFixed(2)}`], ["мэдрэгч", r.tDet != null ? r.tDet.toFixed(0) + " с" : "—"], ["ASET / RSET", `${r.aset != null ? r.aset.toFixed(0) : "—"} / ${R ? R.tot.toFixed(0) : "—"} с`]]
        .forEach(([k, v], i) => { txt(c, k, 10, 12 + i * 17.5, { f: F(12, 700), c: "#94a3b8" }); txt(c, v, 230, 12 + i * 17.5, { f: F(13, 800), c: "#e2e8f0", a: "right" }); }); } }
  function drawBoard() {
    const ci = FCI[cls()], k0 = X.p.ag;
    bd.scr.set((c, W, H) => {
      txt(c, "Анги × бодисын тохироо (EN 2 / EN 3)", 16, 24, { f: F(24, 800) });
      const ks = Object.keys(FAG), x0 = 150, cw = 50, y0 = 70, rh = 52, cl = ["A", "B", "C", "D", "⚡", "F"];
      ks.forEach((k, j) => { c.save(); c.translate(x0 + j * cw + cw / 2, y0 - 6); c.rotate(-0.6); txt(c, FAG[k].n.split(" ")[0], 0, 0, { f: F(15, k === k0 ? 900 : 600), c: k === k0 ? "#1d4ed8" : "#334155", a: "left" }); c.restore(); });
      cl.forEach((n, i) => { const y = y0 + 30 + i * rh; if (i === ci) { c.fillStyle = "#fef3c7"; c.fillRect(8, y - rh / 2 + 2, x0 + ks.length * cw - 4, rh - 4); } txt(c, n === "⚡" ? "Цахилг." : n + " анги", 16, y, { f: F(18, 800), c: "#0f172a" });
        ks.forEach((k, j) => { const v = FSU[k][i], x = x0 + j * cw + cw / 2; c.fillStyle = v >= 0.8 ? "#16a34a" : v > 0.15 ? "#f59e0b" : v < 0 ? "#dc2626" : "#cbd5e1"; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill(); if (k === k0) { c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.stroke(); }
          txt(c, v >= 0.8 ? "✓" : v > 0.15 ? "~" : v < 0 ? "✗" : "–", x, y + 1, { f: F(18, 900), c: "#ffffff", a: "center" }); }); });
      txt(c, "✓ тохирно  ~ хязгаартай  ✗ аюултай  – үр дүнгүй", 16, H - 18, { f: F(15, 700), c: "#475569" });
      const gx = 530, gw = W - gx - 8;
      if (last === "room" && zPts.length > 1) { const g = geo(); gplot(c, gx, 40, gw, H - 50, [{ pts: zPts.map((p) => [p[0], p[2]]), c: "#ea580c", w: 3 }, { pts: zPts.map((p) => [p[0], p[1]]), c: "#475569", w: 3 }], { yr: [0, Math.max(g.H, ...zPts.map((p) => p[2])) * 1.05], xl: "t, с", yl: "Q МВт · z м", fs: 16, lines: [{ y: 2, c: "#16a34a" }] }); txt(c, "Тасалгаа: Q(t) ба утааны давхарга z(t)", gx + 10, 24, { f: F(20, 800) }); }
      else if (qPts.length > 1) { gplot(c, gx, 40, gw, H - 50, [{ pts: fPts, c: "#94a3b8", w: 2, dash: [8, 6] }, { pts: qPts, c: "#ea580c", w: 3 }], { xl: "t, с", yl: "Q, кВт", fs: 16, lines: [{ y: AG().cap, c: "#2563eb" }] }); txt(c, "Q = Q₀ + α·t² ба унтраалт", gx + 10, 24, { f: F(20, 800) }); }
      else { txt(c, "PASS: Татах — Чиглүүлэх — Дарах — Шүүрдэх", gx + 10, 70, { f: F(22, 800), c: "#b91c1c" }); ["1. Дохио өгч 101-д мэдээлэх", "2. Ангийг тодорхойлж бодис сонгох", "3. Салхины дээд талаас 2–3 м", "4. Голомтын суурь руу шүүрдэх", "5. Гарц ардаа — том бол ухрах"].forEach((s, i) => txt(c, s, gx + 10, 120 + i * 40, { f: F(19, 700), c: "#334155" })); }
    });
  }

  const I = {
    title: "Галын аюулгүй байдлын сургалт: галын ангилал, гал унтраагуурын сонголт ба хэрэглэх арга (PASS), тасалгааны галын өсөлт, утааны давхарга",
    goal: "Шатаж буй материалын төрлөөр <b>галын ангилал</b>-ыг тодорхойлж тохирох <b>гал унтраагуур</b> (ус, хөөс, нунтаг, CO₂, нойтон химийн)-ыг сонгон PASS аргаар (татах, чиглүүлэх, дарах, шүүрдэх) унтраах дадлага хийх; буруу бодис хэрэглэхийн үр дагаврыг харах; тасалгааны галын <b>дулаан ялгаруулалтын t² өсөлт</b>, утааны давхаргын буулт, мэдрэгч/шүршигч ажиллах хугацаа, <b>нүүлгэх боломжит хугацаа (ASET)</b>-г тооцоолж гал гарсан үеийн зөв үйлдлийн дарааллыг эзэмших.",
    kit: ["Гал унтраагуурууд: ус 9 л, хөөс 9 л (AFFF), ABC нунтаг 6 кг, CO₂ 5 кг, нойтон химийн 6 л", "Галын хөнжил, D ангийн тусгай нунтаг", "Сургалтын галын тавиур (хийн симулятор)", "Түлшний дээж: мод, бензин, пропан, цахилгаан самбар, хоолны тос, магнийн үртэс", "Утаа мэдрэгч, дулаан мэдрэгч, шүршигч толгой", "Гар мэдээлэгч", "Дулааны камер", "Өөрийгөө аврагч (далд уурхай)"],
    theory: "<p><b>Галын тетраэдр:</b> түлш, хүчилтөрөгч (&gt; 15–16 %), дулаан, гинжин урвал → хөргөх, бүрхэж амьсгалуулахгүй болгох, түлш таслах, урвал саатуулах.</p>" +
      "<p><b>Ангилал (EN 2):</b> A хатуу (мод, цаас, нүүрс, тууз) — ус, хөөс, ABC нунтаг; B шингэн (бензин, дизель, тос) — хөөс, нунтаг, CO₂ (усны цацраг хэзээ ч үгүй: тархалт, буцлан цацагдах); C хий — нунтаг + урсгалыг хаах; D металл (Mg, Al, Li) — тусгай хуурай нунтаг/элс (ус → H₂ дэлбэрэлт); цахилгаан (хуучнаар E) — тэжээлийг тасалсны дараа CO₂, нунтаг; F хоолны тос — нойтон химийн бодис/хөнжил (ус → галт бөмбөлөг).</p>" +
      "<p><b>Үнэлгээ, хугацаа:</b> жишээ нь 27A 183B; 6 кг нунтаг ≈ 15–18 с, 5 кг CO₂ ≈ 10–15 с, 9 л ус ≈ 60 с; зай: нунтаг 4–6 м, CO₂ 2–3 м. Салхины дээд талаас 2–3 м хүртэл ойртож, голомтын суурь руу чиглүүлж шүүрдэнэ; гарц ардаа байна; хогийн савнаас том, утаа дүүрсэн өрөөнд унтраахгүй.</p>" +
      "<p><b>Өсөлт:</b> Q = α·t² (α кВт/с²: удаан 0.00293, дунд 0.01172, хурдан 0.0469, хэт хурдан 0.1876) → 1 МВт-д 600/300/150/75 с. Дөлний өндөр (Heskestad) L = 0.235·Q<sup>2/5</sup> − 1.02·D. Flashover: дээд давхарга 500–600 °C / шалан дээр 20 кВт/м²; Thomas: Q<sub>fo</sub> = 7.8·A<sub>T</sub> + 378·A<sub>v</sub>·√H<sub>v</sub> (кВт).</p>" +
      "<p><b>Утаа дүүрэлт (бүсийн загвар):</b> ṁ = 0.071·Q<sub>c</sub><sup>1/3</sup>·z<sup>5/3</sup> + 0.0018·Q<sub>c</sub> → давхаргын өндөр z(t); тэсвэрлэх нөхцөл: давхарга 2 м-ээс дээш, харагдац ≥ 10 м, CO FED &lt; 0.3, T &lt; 60 °C. Мэдрэгч/шүршигч: dT<sub>d</sub>/dt = √u·(T<sub>g</sub> − T<sub>d</sub>)/RTI (RTI 50 — хурдан, 100–200 — стандарт; 68 °C). <b>ASET</b> (тэсвэрлэх хугацаа) &gt; <b>RSET</b> (илрүүлэлт + дохио + хөдлөхийн өмнөх + явах) × аюулгүйн коэффициент.</p>" +
      "<p><b>Уурхайн гал:</b> конвейерийн тууз (үрэлт, роликууд), машин (халуун гадарга руу гидравлик тос цацагдах, дугуй — пиролиз/дэлбэрэх аюул), цахилгаан; машин дээрх AFFF систем; далд уурхайд утаа агааржуулалтын урсгалаар тархана — өөрийгөө аврагч, аврах камер, урсгалын эсрэг гарах.</p>",
    safety: "Зөвхөн эхний шатны жижиг галыг унтраах, гарах замыг ардаа байлгах; утаатай өрөөнд доогуур мөлхөж гарах; CO₂-ын хошууг гараар барихгүй (хөлдөлт), битүү өрөөнд амьсгал боогдох; цахилгааныг эхлээд таслах; 101 (онцгой байдал)-д мэдээлэх; сургалтыг зааварлагчтай хийх.",
    steps: ["Галын голомтын материалыг тодорхойлж ангиллыг нэрлэнэ", "Тохирох гал унтраагуурыг сонгож даралт, лацыг шалгана", "Салхины дээд талаас 2–3 м зайд ойртож PASS аргаар голомтын суурь руу шүршинэ", "Унтарсан эсэх, дахин авалцахыг шалгана", "Тасалгааны галын өсөлтийн хувилбарыг ажиллуулж мэдрэгч, шүршигч ажиллах хугацаа, утааны давхаргыг ажиглана", "ASET/RSET-ийг харьцуулж үйлдлийн дарааллыг (дохио өгөх, нүүлгэх, унтраах) давтана"],
    params: [
      { k: "sc", n: "Галын хувилбар", opts: Object.entries(FSC).map(([k, v]) => [k, v.n]), v: "bin" },
      { k: "ag", n: "Гал унтраагуур", opts: Object.entries(FAG).map(([k, v]) => [k, v.n]), v: "abc" },
      { k: "d", n: "Зай", u: "м", min: 1, max: 8, step: 0.5, v: 3 },
      { k: "aim", n: "Чиглүүлэх цэг", opts: [["base", "Голомтын суурь"], ["flames", "Дөл"], ["top", "Дөлний орой"]], v: "base" },
      { k: "wind", n: "Салхины чиглэл", opts: [["behind", "Нуруу руу (дээд талаас)"], ["side", "Хажуугаас"], ["against", "Нүүр рүү (доод талаас)"]], v: "behind" },
      { k: "td", n: "Хариу үйлдлийн хоцрол", u: "с", min: 0, max: 120, step: 5, v: 10 },
      { k: "A", n: "Өрөөний талбай", u: "м²", min: 12, max: 200, step: 2, v: 30 },
      { k: "H", n: "Өрөөний өндөр", u: "м", min: 2.4, max: 6, step: 0.1, v: 3 },
      { k: "vent", n: "Агааржуулалтын нүх", opts: Object.entries(FVENT).map(([k, v]) => [k, v.n]), v: "door" },
      { k: "gr", n: "Галын өсөлт", opts: Object.entries(FGR).map(([k, v]) => [k, v[1]]), v: "medium" },
      { k: "det", n: "Илрүүлэгч", opts: Object.entries(FDET).map(([k, v]) => [k, v.n]), v: "smoke" },
      { k: "pm", n: "Хөдлөхийн өмнөх хугацаа", u: "с", min: 0, max: 180, step: 10, v: 60 },
      { k: "tx", n: "Хугацааны хурдасгал (өрөө)", u: "×", min: 1, max: 30, step: 1, v: 10 },
    ],
    actions: [{ k: "alarm", n: "Дохио өгөх (101)", icon: "bolt" }, { k: "sel", n: "Унтраагуур сонгох, шалгах", pri: true, icon: "check" }, { k: "pin", n: "Хадаас татах (P)", icon: "minus" },
      { k: "aim", n: "Чиглүүлэх (A)", icon: "eye" }, { k: "sq", n: "Дарах ба шүүрдэх (S, S)", icon: "drop" }, { k: "iso", n: "Хий/цахилгаан/хөтлөгч таслах", icon: "stop" }, { k: "ret", n: "Ухрах", icon: "reset" },
      { k: "room", n: "Тасалгааны гал (хурдасгасан)", icon: "fire" }, { k: "evac", n: "Нүүлгэх: ASET / RSET", icon: "chart" }, { k: "again", n: "Шинээр эхлэх", icon: "shuffle" }],
    chart: { x: "t, с", y: "Q, кВт", type: "line", series: [{ n: "Q — унтраалттай", c: "#ea580c" }, { n: "Q = Q₀ + α·t²", c: "#94a3b8" }] },
    cols: ["Хувилбар", "Анги", "Унтраагуур", "Хариу үйлдлийн хугацаа, с", "Үр дүн", "Унтраах хугацаа, с", "Алдаа"],
    view: { pos: [-0.4, 13.5, 23.5], target: [-0.4, 0.8, -1.4] },
    reset() { gR = null; dr = null; rm = null; fb = 0; last = "drill"; qPts = []; fPts = []; zPts = []; sum = null; spr.clear(); smk.clear(); spk.set(0); spk.clear(); wsp.clear();
      X.act("sq", { on: false }); X.act("room", { on: false }); layoutRoom(); placeYard(); X.plotClear();
      X.chartCfg({ x: "t, с (гал гарснаас)", y: "Q, кВт", type: "line", xr: null, yr: null, series: [{ n: "Q — унтраалттай", c: "#ea580c" }, { n: "Q = Q₀ + α·t² (үйлдэлгүй)", c: "#94a3b8" }], lines: [{ y: AG().cap, n: `Унтраагуурын чадал ≈ ${AG().cap} кВт`, c: "#2563eb" }] });
      X.result(null); drawBoard(); drawOv(); },
    onParam(k) {
      if (["A", "H", "vent"].includes(k)) gR = null;
      if (k === "sc" && dr && !dr.done) { dr = null; X.note("Хувилбар солигдлоо — дадлага шинээр эхэлнэ"); }
      if (k === "ag" && dr && dr.sel && dr.sel !== X.p.ag && !dr.done) X.note("Шинэ унтраагуурыг «Сонгох»-оор авч шалга (одоо гарт: " + FAG[dr.sel].n + ")");
      if (["A", "H", "vent", "gr", "det"].includes(k)) { if (rm && !rm.done) X.note("Өрөөний нөхцөл өөрчлөгдлөө — загварыг шинээр эхлүүлнэ"); rm = null; X.act("room", { on: false }); layoutRoom(); }
      placeYard(); drawBoard(); drawOv();
    },
    onAction(k) {
      if (k === "again") { I.reset(); X.note("Шинээр эхэллээ"); return; }
      if (k === "room") { if (!rm || rm.done) { newRoom(); X.note(`Тасалгааны гал: ${(FGR[X.p.gr] || FGR.medium)[1]}, ×${X.p.tx} хурдасгал`); X.act("room", { on: true }); } else { rm.run = !rm.run; X.act("room", { on: rm.run }); } drawOv(); return; }
      if (k === "evac") { if (!rm) { X.note("Эхлээд «Тасалгааны гал»-ыг ажиллуул", true); return; } const R = rset(); if (!R) { rm.tAlarm = rm.t; X.note(`Гар мэдээлэгчээр дохио өглөө (t = ${rm.t.toFixed(0)} с)`); } rm.evac = true; last = "room"; bars(); X.step(5); const R2 = rset();
        X.note(`RSET = ${R2.det.toFixed(0)} + ${R2.al} + ${R2.pm} + ${R2.tt.toFixed(0)} = ${R2.tot.toFixed(0)} с (${R2.N} хүн, ${R2.L.toFixed(0)} м, 1.2 м/с, хаалга 1.3 хүн/(м·с)); ASET ${rm.aset != null ? rm.aset.toFixed(0) + " с" : "одоогоор хүрээгүй"}`); drawBoard(); return; }
      if (k === "alarm" && rm && rm.run && !rm.done) { if (rm.tAlarm == null) { rm.tAlarm = rm.t; X.note(`Гар мэдээлэгчээр дохио өглөө (t = ${rm.t.toFixed(0)} с)`); } return; }
      const d = need(); last = "drill";
      if (d.done) return;
      if (k === "alarm") { if (!d.alarm) { d.alarm = true; d.tAlarm = d.t; d.t += 8; if (X.p.sc === "truck") { d.sup = 10; X.note("Дохио өгч, машин дээрх AFFF системийг идэвхжүүллээ (+8 с)"); } else X.note("Гар мэдээлэгчээр дохио өгч 101-д мэдээллээ (+8 с) — хүмүүс гарч эхэлнэ"); } }
      else if (k === "sel") { if (d.sel && d.pin) { X.note("Унтраагуур гарт байна — солихын тулд «Шинээр эхлэх»", true); return; } d.sel = X.p.ag; d.t += 10; const A = FAG[d.sel], su = suit(d.sel); X.step(0); X.step(1);
        X.note(`${A.n} (${A.rate}): даралт хэмжигч ногоон, лац бүтэн ✓ (+10 с). ${FCLS[cls()]} → ${su >= 0.8 ? "тохирно" : su < 0 ? "АЮУЛТАЙ" : "тохиромж муу"}`, su < 0.8); }
      else if (k === "pin") { if (!d.sel) { X.note("Эхлээд унтраагуураа сонго", true); return; } if (!d.pin) { d.pin = true; d.t += 2; X.note(d.sel === "blanket" ? "Хөнжлийн уутны туузыг татлаа" : "Хадаасыг татаж лацыг таслав (P)"); } }
      else if (k === "aim") { if (!d.sel) { X.note("Эхлээд унтраагуураа сонго", true); return; } d.aimed = true; d.t += 1; X.note(`Хошууг ${X.p.aim === "base" ? "голомтын суурь" : X.p.aim === "flames" ? "дөл" : "дөлний орой"} руу чиглүүллээ (A)`, X.p.aim !== "base"); }
      else if (k === "sq") { if (!d.sel) { X.note("Эхлээд унтраагуураа сонго", true); return; } if (!d.pin) { X.note("Хадаасаа татаагүй — бариул дарагдахгүй", true); return; } if (d.m <= 0) { X.note("Бодис дууссан", true); return; }
        if (d.sel === "blanket" && +X.p.d > 1.5) { X.note("Хөнжлийг 1.5 м-ээс ойртож, гараа хамгаалан өөрөөсөө холдуулан хучна", true); return; }
        d.on = !d.on; X.act("sq", { on: d.on }); if (d.on && d.tFirst == null) { d.tFirst = d.t; d.dFirst = +X.p.d; d.aimFirst = X.p.aim; d.windFirst = X.p.wind; X.step(2); if (!d.aimed) X.note("Чиглүүлэлгүй дарлаа — суурь руу чиглүүл", true); } }
      else if (k === "iso") { if (!d.iso) { d.iso = true; d.tIso = d.t; d.t += 5; X.note({ gas: "Баллоны хавхлагыг хаалаа — түлш тасарч гал унтарна (+5 с)", elec: "Таслуурыг таслав — одоо A ангийн гал (+5 с)", belt: "Туузны хөтлөгчийг зогсоож, түгжиж тэмдэглэлээ (+5 с)", truck: "Хөдөлгүүрийг зогсоож, гол таслуурыг таслав (+5 с)", fry: "Халаагчийг унтраалаа (+5 с) — тос халуун хэвээр", }[X.p.sc] || "Тэжээлийг таслав (+5 с)"); } }
      else if (k === "ret") { d.on = false; X.act("sq", { on: false }); X.setParam("d", Math.min(8, +X.p.d + 3)); placeYard();
        finish(d.ext ? "Унтарсан, ухарч ажигласан" : d.Q > AG().cap ? "Зөв шийдвэр: гал чадлаас том — ухарч нүүлгэсэн" : "Ухарсан — гал унтраагүй", d.ext || d.Q > AG().cap); }
      placeYard(); drawOv();
    },
    tick(dt, t) {
      blink += dt;
      if (dr && !dr.done) { let n = Math.min(40, Math.ceil(dt / 0.05)); const h = dt / n; while (n-- > 0 && dr && !dr.done) stepDrill(h); }
      if (rm && rm.run && !rm.done) { const tot = dt * +X.p.tx; let n = Math.min(600, Math.ceil(tot / 0.5)); const h = tot / n; while (n-- > 0 && !rm.done) stepRoom(h); }
      visYard(t, dt); visRoom(t, dt);
      if (blink > 0.25) { blink = 0; drawOv(); if ((dr && !dr.done) || (rm && rm.run)) drawBoard(); }
    },
    read() {
      const d = dr, A = AG(), s = sc(), P = effParts(ags()), out = [["Галын анги", FCLS[cls()]], ["Тохирох бодис", good().join(", ") || "тусгай арга"],
        ["Унтраагуур / үлдэгдэл", `${A.n} · ${d ? (d.m * 100).toFixed(0) : 100} % (${(d ? d.m : 1) * A.t | 0} с)`], ["HRR Q", d ? d.Q.toFixed(0) : s.Q0.toFixed(0), "кВт"],
        ["Гал / унтраагуурын чадал", ((d ? d.Q : s.Q0) / A.cap).toFixed(2)], ["Үр нөлөө (тохироо × чиглэл × зай × салхи)", P.e < 0 ? "аюултай" : `${P.su} × ${P.aim} × ${P.dist.toFixed(2)} × ${P.wind.toFixed(2)} = ${P.e.toFixed(2)}`],
        ["Цацрагийн урсгал (q = 0.3·Q/4πd²)", d ? d.qr.toFixed(1) : "—", "кВт/м²"], ["Унтарсан? Дахин авалцсан?", d ? `${d.ext ? "тийм" : "үгүй"} / ${d.reign}` : "—"],
        ["Хариу үйлдлийн хугацаа", d && d.tFirst != null ? d.tFirst.toFixed(0) : "—", "с"], ["Үйлдлийн дарааллын оноо", d && d.done ? `${d.score}/10` : "—"]];
      const g = geo(), r = rm, R = rset(), a = (FGR[X.p.gr] || FGR.medium)[0];
      out.push(["Мэдрэгч / шүршигч ажилласан", r ? `${r.tDet != null ? r.tDet.toFixed(0) : "—"} / ${r.tSpr != null ? r.tSpr.toFixed(0) : "—"}` : "—", "с"],
        ["Давхаргын өндөр / температур", r ? `${r.z.toFixed(2)} м / ${(r.TL - 273).toFixed(0)} °C` : "—"], ["Харагдац", r ? (r.vis >= 99 ? "> 30" : r.vis.toFixed(1)) : "—", "м"],
        ["Flashover хүртэл (√(Q_fo/α))", `${Math.sqrt(g.Qfo / a).toFixed(0)} с${r && r.tFo != null ? " · болсон " + r.tFo.toFixed(0) + " с" : ""}`],
        ["ASET", r ? (r.aset != null ? r.aset.toFixed(0) : "> " + r.t.toFixed(0)) : "—", "с"], ["RSET", R ? R.tot.toFixed(0) : "—", "с"], ["Нөөц ASET − RSET", r && R ? ((r.aset ?? r.t) - R.tot).toFixed(0) : "—", "с"]);
      return out;
    },
    busy: () => !!(dr && !dr.done && dr.on) || !!(rm && rm.run && !rm.done),
    snap: () => ({ sum }),
    load(s) { if (s && typeof s.sum === "string") { sum = s.sum; X.result(sum); } },
    dispose() { dr = null; rm = null; },
  };
  return I;
};

/* ======================= explo — Тэсрэх хязгаар, дэлбэрэлтийн даралт ======================= */
// L/U — агаар дахь хязгаар (эзл. %), st — стехиометр, Pm — P_max (бар), KG (бар·м/с), LOC (N₂, эзл. % O₂), MIE (мЖ), AIT (°C), Uo — цэвэр O₂ дахь UEL
const XG = {
  ch4: { n: "Метан CH₄", L: 5.0, U: 15.0, st: 9.5, Pm: 7.1, KG: 55, LOC: 12, MIE: 0.28, AIT: 537, Uo: 61, grp: "I (уурхай) / IIA" },
  c3h8: { n: "Пропан C₃H₈", L: 2.1, U: 9.5, st: 4.0, Pm: 7.9, KG: 100, LOC: 11.5, MIE: 0.25, AIT: 470, Uo: 55, grp: "IIA" },
  c4h10: { n: "Бутан C₄H₁₀", L: 1.8, U: 8.4, st: 3.1, Pm: 8.0, KG: 92, LOC: 12, MIE: 0.25, AIT: 365, Uo: 49, grp: "IIA" },
  h2: { n: "Устөрөгч H₂", L: 4.0, U: 75, st: 29.5, Pm: 7.1, KG: 550, LOC: 5, MIE: 0.017, AIT: 560, Uo: 94, grp: "IIC" },
  co: { n: "CO", L: 12.5, U: 74, st: 29.5, Pm: 7.3, KG: 120, LOC: 5.5, MIE: 0.3, AIT: 605, Uo: 94, grp: "IIA" },
  pet: { n: "Бензиний уур", L: 1.4, U: 7.6, st: 2.0, Pm: 8.0, KG: 105, LOC: 12, MIE: 0.24, AIT: 280, Uo: 40, grp: "IIA" },
  mix: { n: "Метан 70 % + пропан 30 %", L: 3.6, U: 12.4, st: 6.7, Pm: 7.4, KG: 70, LOC: 11.8, MIE: 0.26, AIT: 470, Uo: 58, grp: "IIA", lc: [[70, "ch4"], [30, "c3h8"]] },
};
const XFU = Object.assign({}, Object.fromEntries(Object.entries(XG).map(([k, v]) => [k, v.n])), { coal: "Нүүрсний тоос", hyb: "Метан + нүүрсний тоос" });
const XIG = { spark: [0.001, "Оч 1 мЖ"], e10: [10, "10 Ж"], chem: [10000, "Химийн 2 × 5 кЖ"] };
const XVES = { sph: [0.02, "20 л бөмбөлөг"], m1: [1, "1 м³ сав"], tube: [0.003, "Шатах хязгаарын хоолой Ø50 мм × 1.5 м"] };
const tcls = (t) => t > 450 ? "T1" : t > 300 ? "T2" : t > 200 ? "T3" : t > 135 ? "T4" : t > 100 ? "T5" : "T6";

OH.explo = (X) => {
  const RN = rng(1495);
  const dust = () => X.p.fu === "coal" || X.p.fu === "hyb";
  const ves = () => X.p.ves || "sph", V = () => (XVES[ves()] || XVES.sph)[0];
  const E = () => (XIG[X.p.ig] || XIG.e10)[0];
  const key = () => [X.p.fu, X.p.in, X.p.in === "none" ? 0 : X.p.ip, X.p.T, X.p.P, X.p.ig, ves(), dust() ? [X.p.vm, X.p.dp, X.p.sd, X.p.fu === "hyb" ? X.p.c : 0].join("/") : ""].join("|");
  const sig = (m) => 1 / (1 + Math.exp(-m));
  // хийн загвар (c — түлшний эзл. %)
  function gasM(G, c, ip, inert) {
    const T = +X.p.T, P0 = +X.p.P, o = 0.2095 * Math.max(0, 100 - c - ip), LOC = G.LOC + (inert === "co2" ? 2.5 : 0);
    const LEL = G.L * (1 - 0.00078 * (T - 25)), UEL = Math.min(95, G.U * (1 + 0.00072 * (T - 25)) * (1 + 0.4 * lg(P0 / 1.013)));
    const oL = 0.2095 * (100 - LEL), oU = 0.2095 * (100 - UEL), Ln = LEL * 1.1;
    let Lc = Ln + (LEL - Ln) * clamp((o - LOC) / Math.max(1e-6, oL - LOC), 0, 1), Uc = Math.min(95, Ln + (UEL - Ln) * clamp((o - LOC) / Math.max(1e-6, oU - LOC), 0, 4));
    const big = X.p.ig === "chem" && ves() === "sph"; if (big) { Lc -= 0.3; Uc += 0.5; }
    const rs = G.st / (0.2095 * (100 - G.st)), cs = clamp(1.1 * rs * o, Lc, Uc);
    const s = Uc <= Lc ? 0 : clamp(c <= cs ? (c - Lc) / Math.max(1e-6, cs - Lc) : (Uc - c) / Math.max(1e-6, Uc - cs), 0, 1);
    const sN = (G.MIE / 1000) / E(), mE = (s - sN) * Math.max(0.5, Uc - Lc) / 2;
    const m = Math.min(c - Lc, Uc - c, (o - LOC) * 2, mE), p = Uc <= Lc ? 0 : sig(m / 0.09);
    const fi = o >= 19 ? 1 : 0.5 + 0.5 * clamp((o - LOC) / (19 - LOC), 0, 1), f = 0.3 + 0.7 * (1 - (1 - s) ** 2);
    const Pm = G.Pm * (P0 / 1.013) * Math.sqrt(298 / (T + 273)) * f * fi, K = G.KG * (P0 / 1.013) * (0.05 + 0.95 * s ** 1.5) * fi * fi;
    return { p, o, Lc, Uc, LEL, UEL, LOC, s, phi: o > 0 ? (c / o) / rs : 0, Pm, K, ip, c };
  }
  // тоосны загвар (cd — г/м³, нүүрс + чулуун тоос)
  function dustM(cd) {
    const vm = +X.p.vm, dp = +X.p.dp, sd = +X.p.sd, ch4 = X.p.fu === "hyb" ? +X.p.c : 0, ip = X.p.in === "none" ? 0 : +X.p.ip, P0 = +X.p.P;
    const o = 0.2095 * Math.max(0, 100 - ip - ch4), LOCd = 12.5 + (X.p.in === "co2" ? 2.5 : 0), ce = cd * (1 - sd / 100);
    const MEC0 = vm < 12 ? 2000 : clamp(50 * Math.pow(35 / vm, 0.8) * Math.sqrt(dp / 60), 25, 2000);
    const MEC = MEC0 * Math.max(0.03, 1 - ch4 / 4) / clamp((o - LOCd) / (20.95 - LOCd), 0.05, 1);
    const TIC = sd + (100 - sd) * 0.08, TICr = clamp(65 + 4 * ch4 + 0.3 * (vm - 35), 50, 90);
    const s = clamp((ce - MEC) / (2 * MEC), 0, 1), MIEd = 60 * (dp / 60) ** 2 * (35 / vm) ** 1.5, sN = Math.sqrt(MIEd * 0.1 / E());
    const m = Math.min((ce - MEC) / (0.15 * MEC), (TICr - TIC) / 3, (o - LOCd) / 0.4, (s - sN) / 0.05), p = sig(m);
    const fs = clamp((1 - Math.exp(-Math.max(0, ce - MEC) / (1.2 * MEC))) * (ce > 750 ? 1 - 0.15 * (ce - 750) / 750 : 1), 0.15, 1) * clamp(1 - (TIC / TICr) ** 3 * 0.7, 0.2, 1);
    const Pm = (6 + 3 * (vm - 10) / 35) * (P0 / 1.013) * fs, K = (40 + 3.2 * (vm - 10)) * (60 / dp) ** 0.7 * fs ** 1.3 * (1 + 1.5 * ch4 / 5);
    let r = { p, o, MEC, MEC0, TIC, TICr, s, phi: ce / 120, Pm, K, ip, c: ch4, cd, ce, MIEd };
    if (ch4 > 0) { const g = gasM(XG.ch4, ch4, ip, X.p.in); if (g.p > r.p) r = Object.assign(r, { p: g.p, Pm: Math.max(r.Pm, g.Pm), K: Math.max(r.K, g.K) }); }
    return r;
  }
  const model = (v) => dust() ? dustM(v ?? +X.p.cd) : gasM(XG[X.p.fu] || XG.ch4, v ?? +X.p.c, X.p.in === "none" ? 0 : +X.p.ip, X.p.in);

  /* ---- 3D ---- */
  const stand = new T.Group(); stand.position.set(-1.4, 0, -0.6); X.g.add(stand);
  [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(([x, z]) => { const l = X.cyl(0.08, 0.08, 1.2, "#475569", { m: 0.6 }); l.position.set(x, 0, z); stand.add(l); });
  const ring = X.cyl(1.25, 1.25, 0.12, "#334155", { m: 0.6 }); ring.position.y = 1.1; stand.add(ring);
  const sphM = own(X, "#9ca3af", { m: 0.85, r: 0.3, e: "#f97316", ei: 0 });
  const sph = X.sphere(1.7, "#9ca3af", { seg: 40 }); sph.material = sphM; sph.position.y = 2.75; stand.add(sph); X.tag(sph, "20 л бөмбөлөг дэлбэрэлтийн камер (нерж ган, хөргөлтийн хүрэмтэй, 20 бар хүртэл)");
  const pt = X.cyl(0.12, 0.12, 0.4, "#1f2937", { m: 0.5 }); pt.position.set(0.6, 4.25, 0); stand.add(pt); X.tag(pt, "Даралтын пьезо мэдрэгч (2 ширхэг)");
  const cup = X.cyl(0.35, 0.25, 0.5, "#64748b", { m: 0.7 }); cup.position.set(1.3, 1.55, 0.6); stand.add(cup); X.tag(cup, "Тоос цацах сав + 0.6 л агаарын сав (20 бар) — хурдан хавхлага");
  const lead1 = X.tube([[-1.4, 3.0, 0.4], [-2.4, 2.4, 0.9], [-1.0, 0.2, 2.6], [3.5, 0.15, 2.8]], 0.035, "#dc2626"); stand.add(lead1); const lead2 = X.tube([[-1.4, 2.8, 0.2], [-2.3, 2.1, 0.8], [-0.8, 0.12, 2.4], [3.5, 0.1, 2.6]], 0.035, "#111827"); stand.add(lead2);
  X.tag(lead1, "Асаагчийн утас (оч / химийн асаагч)");
  const glow = new T.PointLight(X.col("#ffb347"), 0, 14, 2); glow.position.set(-1.4, 2.75, 0.8); X.g.add(glow);
  // хамгаалалтын хаалт
  const shield = X.box(6.4, 4.6, 0.08, X.glass()); shield.position.set(-1.2, 0, 2.0); X.g.add(shield); X.tag(shield, "Хамгаалалтын хаалт (поликарбонат) — асаалтыг цаанаас алсаас хийнэ");
  // хийн коллектор, баллонууд
  const GC = [["ch4", "#dc2626", "CH₄"], ["c3h8", "#ea580c", "C₃H₈"], ["h2", "#b91c1c", "H₂"], ["n2", "#111827", "N₂"], ["co2", "#9ca3af", "CO₂"]];
  const cyl = {}; GC.forEach(([k, c, n], i) => { const g = new T.Group(); g.position.set(3.0 + i * 0.9, 0, -2.8); X.g.add(g); g.add(X.cyl(0.32, 0.32, 3.2, c, { r: 0.4, m: 0.3 }));
    const sh = X.sphere(0.32, k === "n2" ? "#16a34a" : c, { r: 0.4 }); sh.scale.y = 0.5; sh.position.y = 3.2; g.add(sh); const v = X.cyl(0.08, 0.08, 0.35, "#a3a3a3", { m: 0.8 }); v.position.y = 3.3; g.add(v); X.tag(g, `${n} баллон (зохицуулагчтай)`); cyl[k] = g; });
  const man1 = rod(X, 0.05, "#a3a3a3", { m: 0.8 }); seg(man1, 3.0, 3.75, -2.8, 6.6, 3.75, -2.8); X.g.add(man1); const man2 = X.tube([[3.0, 3.75, -2.8], [1.2, 3.75, -2.0], [-0.6, 4.3, -1.0], [-1.0, 4.3, -0.6]], 0.04, "#a3a3a3", { m: 0.8 }); X.g.add(man2);
  const gauge = new T.Group(); gauge.position.set(1.6, 3.75, -2.25); X.g.add(gauge); const gb = X.cyl(0.42, 0.42, 0.12, "#e5e7eb", { m: 0.5 }); gb.rotation.x = Math.PI / 2; gauge.add(gb);
  const [gcv, gctx] = canvas(256, 256), gtex = ctex(gcv), gface = new T.Mesh(new T.CircleGeometry(0.38, 32), basic(X, { map: gtex })); gface.position.z = 0.065; gauge.add(gface); X.tag(gauge, "Нарийвчлалтай манометр (0–2 бар абс.) — хэсэгчилсэн даралт");
  const pump = new T.Group(); pump.position.set(-5.4, 0, -1.8); X.g.add(pump); pump.add(X.rbox(1.6, 0.9, 1.0, 0.08, "#1e3a8a", { r: 0.5 })); const mot = X.cyl(0.35, 0.35, 1.0, "#334155", { m: 0.5 }); mot.rotation.z = Math.PI / 2; mot.position.set(0.3, 1.25, 0); pump.add(mot);
  const ph = X.tube([[-4.8, 1.0, -1.8], [-3.6, 1.6, -1.2], [-2.6, 2.2, -0.9]], 0.05, "#111827"); X.g.add(ph); X.tag(pump, "Вакуум насос");
  const fbx = new T.Group(); fbx.position.set(3.6, 0, 2.7); X.g.add(fbx); fbx.add(X.rbox(1.2, 0.5, 0.8, 0.06, "#facc15", { r: 0.5 })); const btn = X.cyl(0.14, 0.14, 0.1, "#dc2626"); btn.position.set(0.25, 0.5, 0); fbx.add(btn);
  const key2 = X.box(0.1, 0.1, 0.18, "#111827"); key2.position.set(-0.25, 0.5, 0); fbx.add(key2); X.tag(fbx, "Алсын асаах хайрцаг (түлхүүр + товч)", () => I.onAction("ign"));
  // осциллограф
  const scope = new T.Group(); scope.position.set(1.4, 0, 2.6); X.g.add(scope); scope.add(X.rbox(2.4, 1.6, 1.0, 0.08, "#1f2937", { r: 0.5 }));
  const scr = X.screen(2.0, 1.15, { px: 512, bg: "#04130c", fg: "#86efac" }); scr.mesh.position.set(0, 0.85, 0.51); scope.add(scr.mesh); X.tag(scope, "Осциллограф — даралтын импульс P(t)");
  // шатах хязгаарын хоолой
  const tub = new T.Group(); tub.position.set(-4.3, 0, 0.6); X.g.add(tub); const tb = X.cyl(0.32, 0.32, 0.3, "#334155", { m: 0.5 }); tub.add(tb);
  const glass = X.cyl(0.25, 0.25, 7.0, X.glass(), { open: true }); glass.position.y = 0.3; tub.add(glass); X.tag(glass, "Шатах хязгаарын шилэн хоолой Ø50 мм × 1.5 м (дүрслэл масштабтай)");
  const front = X.cyl(0.24, 0.24, 0.35, "#60a5fa"); front.material = basic(X, { c: "#60a5fa", op: 0.85, add: true }); tub.add(front); front.visible = false;
  const burnt = X.cyl(0.235, 0.235, 1, "#bfdbfe"); burnt.material = basic(X, { c: "#93c5fd", op: 0.22, add: true }); burnt.position.y = 0.3; tub.add(burnt); burnt.visible = false;
  // тоосны лонх
  [["#111827", "Нүүрсний тоос (−75 мкм)", 0.3], ["#d6d3d1", "Чулуун тоос (шохойн чулуу)", 1.1]].forEach(([c, n, x]) => { const g = new T.Group(); g.position.set(x - 0.4, 0, 1.6); X.g.add(g); g.add(X.cyl(0.3, 0.3, 0.7, X.glass())); const f = X.cyl(0.27, 0.27, 0.45, c, { r: 0.95 }); f.position.y = 0.02; g.add(f); const l = X.cyl(0.31, 0.31, 0.1, "#334155"); l.position.y = 0.7; g.add(l); X.tag(g, n); });
  const bd = board(X, 6.0, 3.0, { y: 4.7, px: 1024 }); bd.g.position.set(-1.6, 0, -4.4); X.g.add(bd.g);
  const lbl = X.label("", [1.0, 4.7, 0.6]);

  /* ---- төлөв ---- */
  let vac = false, fill = false, disp = false, used = false, shot = null, tests = [], anim = 0, pA = 0, n = 0, steps = new Set();
  const cur = () => dust() ? +X.p.cd : +X.p.c;
  function drawGauge() { const c = gctx, P = vac && !fill ? 0.02 : +X.p.P; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#0f172a"; c.lineWidth = 4;
    for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5; c.beginPath(); c.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); c.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116); c.stroke(); if (i % 2 === 0) txt(c, String(i / 5), 128 + Math.cos(a) * 80, 128 + Math.sin(a) * 80, { f: F(20, 800), a: "center" }); }
    const a = Math.PI * 0.75 + clamp(P / 2, 0, 1) * Math.PI * 1.5; c.strokeStyle = "#dc2626"; c.lineWidth = 6; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); c.stroke(); txt(c, "бар абс.", 128, 200, { f: F(18, 700), a: "center" }); gtex.needsUpdate = true; }
  function drawScope(frac = 1) {
    scr.set((c, W, H) => { c.fillStyle = "#04130c"; c.fillRect(0, 0, W, H); c.strokeStyle = "#14532d"; c.lineWidth = 1; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(i * W / 10, 0); c.lineTo(i * W / 10, H); c.stroke(); } for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(0, i * H / 8); c.lineTo(W, i * H / 8); c.stroke(); }
      if (!shot || !shot.tr) { txt(c, "P(t) — асаалт хүлээж байна", 16, 30, { f: F(22, 700), c: "#86efac" }); return; }
      const tr = shot.tr, pm = Math.max(10, ...tr.map((p) => p[1])) * 1.05, tm = tr[tr.length - 1][0], k = Math.max(2, Math.floor(tr.length * frac));
      c.strokeStyle = "#4ade80"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < k; i++) { const x = tr[i][0] / tm * W, y = H - tr[i][1] / pm * (H - 20) - 6; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      txt(c, `P_ex ${shot.Pm.toFixed(2)} бар · (dP/dt) ${shot.dP.toFixed(0)} бар/с`, 12, 22, { f: F(20, 800), c: "#bbf7d0" }); txt(c, `${(tm * 1000).toFixed(0)} мс`, W - 10, H - 14, { f: F(16, 700), c: "#86efac", a: "right" }); });
  }
  function tri(c, x0, y0, S) {
    const G = XG[X.p.fu] || XG.ch4, gas = !dust(), LOC = G.LOC + (X.p.in === "co2" ? 2.5 : 0);
    const P = (f, o) => [x0 + (o + f / 2) / 100 * S, y0 - f / 100 * S * 0.866];
    c.strokeStyle = "#334155"; c.lineWidth = 2; c.beginPath(); [[0, 0], [0, 100], [100, 0]].forEach(([f, o], i) => { const [x, y] = P(f, o); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.stroke();
    txt(c, "Түлш", ...P(100, 0).map((v, i) => v - (i ? 14 : 0)), { f: F(18, 800), a: "center" }); txt(c, "Инерт", x0 - 6, y0 + 16, { f: F(16, 800) }); txt(c, "O₂", x0 + S - 6, y0 + 16, { f: F(16, 800) });
    const line = (a, b, col, w = 2, d) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(d || []); c.beginPath(); c.moveTo(...P(...a)); c.lineTo(...P(...b)); c.stroke(); c.setLineDash([]); };
    line([0, 20.95], [100, 0], "#2563eb", 2); txt(c, "агаарын шугам", ...P(40, 12.6), { f: F(14, 700), c: "#2563eb" });
    if (gas) { const r = G.st / (0.2095 * (100 - G.st)), fs = 100 * r / (1 + r); line([0, 0], [fs, 100 - fs], "#a855f7", 1.5, [6, 5]); line([0, LOC], [100 - LOC, LOC], "#dc2626", 1.5, [4, 4]); txt(c, `LOC ${LOC}`, ...P(2, LOC + 1), { f: F(14, 800), c: "#dc2626" });
      const reg = [[G.L, 0.2095 * (100 - G.L)], [G.L, 100 - G.L], [G.Uo, 100 - G.Uo], [G.U, 0.2095 * (100 - G.U)], [G.L * 1.1, LOC]]; c.fillStyle = "rgba(249,115,22,0.28)"; c.beginPath(); reg.forEach((q, i) => { const [x, y] = P(...q); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); }
    tests.filter((t) => t.fu === X.p.fu && !t.dust).forEach((t) => { const [x, y] = P(t.c, t.o); c.beginPath(); c.arc(x, y, 6, 0, TAU); if (t.ign) { c.fillStyle = "#dc2626"; c.fill(); } else { c.strokeStyle = "#2563eb"; c.lineWidth = 2.5; c.stroke(); } });
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => { txt(c, dust() ? "Тоос: MEC, чулуун тоосоор инертжүүлэх" : "Шатах чадварын гурвалжин (түлш–O₂–инерт)", 16, 26, { f: F(24, 800) });
      if (!dust()) tri(c, 40, H - 40, 440);
      else { const M = dustM(+X.p.cd), ch = [0, 1, 2, 3, 4].map((g) => [g, clamp(65 + 4 * g + 0.3 * (+X.p.vm - 35), 50, 90)]);
        gplot(c, 10, 50, 480, H - 70, [{ pts: ch, c: "#16a34a", w: 3 }, { pts: [[X.p.fu === "hyb" ? +X.p.c : 0, M.TIC]], c: "#dc2626", w: 0, dots: true }], { xr: [0, 4], yr: [40, 100], xl: "CH₄ агаарт, %", yl: "TIC шаардлага, %", fs: 16 }); }
      const B = bracket(), M = model(), G = XG[X.p.fu];
      const L = [["Хязгаар (хэмжсэн)", B ? `${B.lo ? "LEL ∈ [" + B.lo.map((v) => nf(v, dust() ? 0 : 2)).join("; ") + "]" : "LEL ?"} · ${B.hi ? "UEL ∈ [" + B.hi.map((v) => nf(v, dust() ? 0 : 2)).join("; ") + "]" : "UEL ?"}` : "—"],
        dust() ? ["MEC (загвар)", `${M.MEC.toFixed(0)} г/м³ · MIE ≈ ${M.MIEd.toFixed(0)} мЖ`] : ["LEL / UEL (лавлах)", `${G.L} / ${G.U} % · стех. ${G.st} %`],
        ["Ле Шательe", G && G.lc ? lcText() : X.p.fu === "hyb" ? `MEC_гибрид = MEC·(1 − CH₄/4) = ${M.MEC.toFixed(0)} г/м³` : "—"],
        ["Сүүлийн туршилт", shot ? `${shot.ign ? "АВАЛЦСАН" : "авалцаагүй"} · P ${shot.Pm.toFixed(2)} бар · K ${shot.K.toFixed(0)}` : "—"]];
      L.forEach(([k, v], i) => { txt(c, k, 520, 90 + i * 70, { f: F(18, 700), c: "#475569" }); txt(c, v, 520, 116 + i * 70, { f: F(20, 800), c: "#0f172a" }); });
    });
  }
  function lcText() { const G = XG.mix, L = 100 / G.lc.reduce((s, [y, k]) => s + y / XG[k].L, 0), U = 100 / G.lc.reduce((s, [y, k]) => s + y / XG[k].U, 0); return `LEL = 100/Σ(yᵢ/LELᵢ) = ${L.toFixed(2)} % · UEL ≈ ${U.toFixed(2)} %`; }
  function bracket() {
    const ts = tests.filter((t) => t.key === key()); if (!ts.length) return null;
    const yes = ts.filter((t) => t.ign).map((t) => t.v), no = ts.filter((t) => !t.ign).map((t) => t.v); if (!yes.length) return { lo: null, hi: null, yes, no };
    const y0 = Math.min(...yes), y1 = Math.max(...yes), nl = no.filter((v) => v < y0), nh = no.filter((v) => v > y1);
    return { lo: nl.length ? [Math.max(...nl), y0] : null, hi: nh.length ? [y1, Math.min(...nh)] : null, yes, no };
  }
  function curves() {
    const pts = [], kp = [], vmax = dust() ? 1500 : Math.min(80, (XG[X.p.fu]?.U || 15) * 1.3 + 2), V13 = Math.cbrt(V()), N = 90;
    for (let i = 0; i <= N; i++) { const v = vmax * i / N, M = model(v), on = M.p > 0.5; pts.push([+v.toFixed(2), on ? +M.Pm.toFixed(2) : 0]); kp.push([+v.toFixed(2), on && ves() !== "tube" ? +(M.K / V13 / 100).toFixed(2) : 0]); }
    X.plotSet(2, pts); X.plotSet(3, kp);
    const ts = tests.filter((t) => t.key === key()).sort((a, b) => a.v - b.v); X.plotSet(0, ts.map((t) => [t.v, t.ign ? +t.Pm.toFixed(2) : 0])); X.plotSet(1, ts.map((t) => [t.v, t.ign && ves() !== "tube" ? +(t.dP / 100).toFixed(2) : 0]));
  }
  function chartSet() { X.chartCfg({ x: dust() ? "Тоосны концентраци, г/м³" : "Түлшний концентраци, эзл. %", y: "P_max, бар · (dP/dt)_max / 100, бар/с", type: "both", xr: null, yr: null,
    series: [{ n: "P_max (хэмжсэн)", c: "#dc2626" }, { n: "(dP/dt)_max/100 (хэмжсэн)", c: "#2563eb" }, { n: "P_max (загвар)", c: "#fca5a5" }, { n: "(dP/dt)/100 (загвар)", c: "#93c5fd" }], lines: [] }); curves(); }
  function trace(Pm, dP, Pig) { const tr = Math.max(0.004, Pm * Math.PI / (2 * Math.max(dP, 1))), tm = Math.max(0.12, tr * 3.2), out = [];
    for (let i = 0; i <= 200; i++) { const t = tm * i / 200, ig = Pig * (1 - Math.exp(-t / 0.012)), b = t < tr ? 0.5 * (1 - Math.cos(Math.PI * t / tr)) : Math.exp(-(t - tr) / (tr * 4 + 0.05)); out.push([t, Math.max(0, ig + Pm * b + 0.03 * RN.g())]); } return out; }
  function fire() {
    if (used) { X.note("Камерт шаталтын бүтээгдэхүүн байна — дахин вакуумдаж дүүргэ", true); return; }
    if (!vac || !fill) { X.note("Эхлээд вакуумдаж, хэсэгчилсэн даралтаар дүүргэ", true); return; }
    if (dust() && !disp) { X.note("Тоосыг цацаагүй байна", true); return; }
    const M = model(), u = RN.u(), Vv = V(), V13 = Math.cbrt(Vv), Pig = X.p.ig === "chem" ? (ves() === "sph" ? 1.0 : 0.02) : 0;
    let ign = u < M.p, Pm = ign ? M.Pm * (1 + 0.03 * RN.g()) : 0, K = ign ? M.K * (1 + 0.08 * RN.g()) : 0; if (ign && Pm < 0.5) { ign = false; Pm = 0; K = 0; }
    if (ves() === "tube") { Pm = 0; K = 0; }
    const dP = K / V13; n++;
    const prop = ves() === "tube" ? (ign ? 1.5 : M.p > 0.03 ? +(1.5 * M.p * RN.u()).toFixed(2) : 0.05) : null;
    shot = { n, ign, Pm: ign ? Pm : Pig * 0.9, K, dP, tr: ves() === "tube" ? null : trace(ign ? Pm : 0, Math.max(dP, 1), Pig), v: cur(), o: M.o, c: M.c, ip: M.ip, prop, p: M.p, rec: false };
    used = true; anim = 0; pA = 0; disp = false; X.step(1); steps.add(1);
    X.note(ves() === "tube" ? (ign ? "Цэнхэр дөлний фронт хоолойгоор бүтэн дээш тархлаа — хязгаар дотор" : prop > 0.1 ? `Дөл ${prop} м-т унтарлаа — хязгаарын ойролцоо` : "Дөл тархсангүй") : ign ? `Авалцлаа: P_ex ${Pm.toFixed(2)} бар, (dP/dt)_max ${dP.toFixed(0)} бар/с → K = (dP/dt)·V^(1/3) = ${K.toFixed(0)} бар·м/с` : `Авалцсангүй (ΔP < 0.5 бар${Pig ? "; асаагчийн даралт " + Pig.toFixed(1) + " бар" : ""})`, !ign);
    drawScope(0); drawBoard();
  }
  function record() {
    if (!shot) { X.note("Эхлээд асаа", true); return; } if (shot.rec) { X.note("Энэ туршилт бүртгэгдсэн"); return; } shot.rec = true;
    const t = { key: key(), fu: X.p.fu, dust: dust(), v: shot.v, c: shot.c, o: shot.o, ip: shot.ip, ign: shot.ign, Pm: shot.Pm, dP: shot.dP, K: shot.K }; tests.push(t);
    const St = shot.ign ? (shot.K <= 200 ? "St1" : shot.K <= 300 ? "St2" : "St3") : "St0";
    X.row([shot.n, dust() ? `${shot.v} г/м³${X.p.fu === "hyb" ? " + CH₄ " + shot.c + " %" : ""}` : +shot.c.toFixed(2), +shot.o.toFixed(1), X.p.in === "none" ? 0 : `${shot.ip} (${X.p.in === "co2" ? "CO₂" : "N₂"})${dust() && +X.p.sd ? " · чулуун " + X.p.sd + " %" : ""}`, ves() === "tube" ? (shot.ign ? "тийм (1.5 м)" : `үгүй (${shot.prop} м)`) : shot.ign ? "тийм" : "үгүй",
      ves() === "tube" ? "—" : +shot.Pm.toFixed(2), ves() === "tube" ? "—" : +shot.dP.toFixed(0), shot.ign && ves() !== "tube" ? `${shot.K.toFixed(0)}${dust() ? " · " + St : ""}` : "—"]);
    if (+X.p.ip > 0 && X.p.in !== "none") steps.add(4); if (dust() && shot.ign) steps.add(5);
    const B = bracket(); if (B && B.lo && B.lo[1] - B.lo[0] <= (dust() ? 10 : 0.2)) steps.add(2); if (X.p.fu === "mix" && B && B.lo) steps.add(3);
    steps.forEach((i) => X.step(i)); curves(); drawBoard(); conclude();
  }
  function conclude() {
    const B = bracket(), M = model(); if (!B) return; const G = XG[X.p.fu];
    const lo = B.lo ? (B.lo[0] + B.lo[1]) / 2 : null, hi = B.hi ? (B.hi[0] + B.hi[1]) / 2 : null, ts = tests.filter((t) => t.key === key() && t.ign), best = ts.length ? ts.reduce((a, b) => (b.Pm > a.Pm ? b : a)) : null, kb = ts.length ? Math.max(...ts.map((t) => t.K)) : 0;
    X.result(dust() ? `${XFU[X.p.fu]}: MEC ${lo != null ? "≈ " + lo.toFixed(0) + " г/м³ (хэмжсэн)" : "тогтоогоогүй"}, загвар ${M.MEC.toFixed(0)} г/м³ (VM ${X.p.vm} %, ${X.p.dp} мкм${X.p.fu === "hyb" ? ", CH₄ " + X.p.c + " % → MEC·(1 − CH₄/4)" : ""}). P<sub>max</sub> ${best ? best.Pm.toFixed(1) : "—"} бар, K<sub>St</sub> ${kb.toFixed(0)} бар·м/с → <b>${kb <= 0 ? "St0" : kb <= 200 ? "St1" : kb <= 300 ? "St2" : "St3"}</b>. Нийт шатдаггүй агуулга TIC ${M.TIC.toFixed(0)} % / шаардлага ${M.TICr.toFixed(0)} % → ${M.TIC >= M.TICr ? "<b>тархалт зогсоно</b>" : "<b>чулуун тоос нэмэх шаардлагатай</b>"}.`
      : `${G.n}: <b>LEL ${lo != null ? "≈ " + lo.toFixed(2) + " %" : "?"}</b>, <b>UEL ${hi != null ? "≈ " + hi.toFixed(2) + " %" : "?"}</b> (лавлах ${G.L}–${G.U} %; ${XIG[X.p.ig][1]}, ${X.p.T} °C, ${X.p.P} бар). ${G.lc ? "Ле Шательe: " + lcText() + ". " : ""}${ves() === "tube" ? "Хоолойд даралт хэмжихгүй — зөвхөн дөлний тархалт (дээш тархах хязгаар нь доош тархахаас өргөн)." : `P<sub>max</sub> ${best ? best.Pm.toFixed(2) + " бар (" + best.v + " %)" : "—"}, K<sub>G</sub> = (dP/dt)<sub>max</sub>·V<sup>1/3</sup> ≈ ${kb.toFixed(0)} бар·м/с.`} LOC ${(G.LOC + (X.p.in === "co2" ? 2.5 : 0)).toFixed(1)} % O₂ → ажиллах ≤ ${(G.LOC + (X.p.in === "co2" ? 2.5 : 0) - 2).toFixed(1)} %.`);
  }
  function bisect() {
    const B = bracket(), d = dust(), G = XG[X.p.fu] || XG.ch4, w = d ? 10 : 0.2, rd = (v) => d ? Math.round(v / 5) * 5 : Math.round(v * 20) / 20; let nx, why;
    if (!B || !B.yes.length) { const no = B ? B.no : []; nx = d ? (no.length ? Math.min(1500, Math.max(...no) * 1.6 + 20) : 300) : no.length ? clamp((no.length % 2 ? 1.1 * G.st : 0.8 * G.st) + no.length * 0.3, 0.5, 80) : 1.1 * G.st; why = "авалцсан цэг хайх"; }
    else if (!B.lo) { nx = Math.min(...B.yes) / 2; why = "LEL-ийн доод хилийг хайх"; }
    else if (B.lo[1] - B.lo[0] > w) { nx = (B.lo[0] + B.lo[1]) / 2; why = `LEL [${nf(B.lo[0], 2)}; ${nf(B.lo[1], 2)}] хуваах`; }
    else if (d) { X.note(`MEC ≈ ${((B.lo[0] + B.lo[1]) / 2).toFixed(0)} г/м³ (±${w / 2}) тогтлоо`); return; }
    else if (!B.hi) { nx = Math.min(80, Math.max(...B.yes) * 1.5); why = "UEL-ийн дээд хилийг хайх"; }
    else if (B.hi[1] - B.hi[0] > w) { nx = (B.hi[0] + B.hi[1]) / 2; why = `UEL [${nf(B.hi[0], 2)}; ${nf(B.hi[1], 2)}] хуваах`; }
    else { X.note(`LEL ≈ ${((B.lo[0] + B.lo[1]) / 2).toFixed(2)} %, UEL ≈ ${((B.hi[0] + B.hi[1]) / 2).toFixed(2)} % (±0.1) тогтлоо`); X.step(2); return; }
    nx = rd(nx); X.setParam(d ? "cd" : "c", nx); vac = true; fill = true; used = false; disp = false; drawGauge(); X.note(`Дараагийн концентраци: ${nx}${d ? " г/м³" : " %"} (${why}) — камерыг вакуумдаж, дүүргэлээ${d ? "; тоосыг цацна уу" : ""}`); X.step(0);
  }
  const I = {
    title: "Галын аюулгүй байдал: шатамхай хий, уур, тоосны тэсрэх хязгаар (LEL/UEL), Ле Шательегийн дүрэм, инертжүүлэлт, дэлбэрэлтийн даралт (20 л бөмбөлөг)",
    goal: "Дэлбэрэлтийн камерт хий–агаарын хольцын концентрацийг шатлан өөрчилж очоор асаан <b>тэсрэх доод/дээд хязгаар</b>-ыг тогтоох; хольц хийн хязгаарыг <b>Ле Шательегийн дүрэм</b>-ээр тооцож шалгах; инерт хий (N₂, CO₂) нэмж <b>хүчилтөрөгчийн хязгаарын концентраци</b>, шатах чадварын гурвалжин диаграмм байгуулах; дэлбэрэлтийн <b>хамгийн их даралт P<sub>max</sub>, даралт өсөх хурд, K<sub>G</sub>/K<sub>St</sub></b>-ийг хэмжиж нүүрсний тоос, метан–тоосны холимог хольцын аюул, чулуун тоосоор инертжүүлэх, тэсрэлтийн бүсийн ангиллыг үнэлэх.",
    kit: ["20 литрийн бөмбөлөг дэлбэрэлтийн камер (даралтын пьезомэдрэгч, химийн/очийн асаагч, тоос цацах сав)", "Вакуум насос", "Хэсэгчилсэн даралтаар хольц бэлтгэх манометр", "Шилэн шатах хязгаарын хоолой (Ø50 мм × 1.5 м)", "Хий: метан, пропан, устөрөгч, азот, CO₂", "Нүүрсний тоос (−75 мкм), чулуун тоос (шохойн чулуу)", "Хий мэдрэгч (%LEL)", "MIE аппарат (Хартманы хоолой)"],
    theory: "<p><b>Агаар дахь хязгаар (эзл. %):</b> CH₄ 5.0–15.0 (стех. 9.5), C₃H₈ 2.1–9.5 (4.0), C₄H₁₀ 1.8–8.4, H₂ 4.0–75, CO 12.5–74, H₂S 4.0–44, NH₃ 15–28, бензиний уур 1.4–7.6, ацетилен 2.5–81.</p>" +
      "<p><b>Ле Шательe:</b> LEL<sub>хольц</sub> = 100/Σ(y<sub>i</sub>/LEL<sub>i</sub>) (y<sub>i</sub> — түлшний хольц дахь i-р түлшний эзл. %, Σ = 100); UEL-д мөн адил (нарийвчлал бага). Температур: LEL<sub>T</sub> ≈ LEL<sub>25</sub>·[1 − 0.00078·(T − 25)] (Zabetakis, 100 °C тутамд ≈ −8 %); даралт UEL-ийг өргөсгөнө. %LEL = C/LEL·100; дохиоллын тохируулга 10–20 %, 40 % LEL.</p>" +
      "<p><b>LOC (N₂-ээр инертжүүлэх, эзл. % O₂):</b> CH₄ 12, C₃H₈ 11.5, H₂ 5, CO 5.5; CO₂-оор ≈ +2.5 %; аюулгүй нөөц: LOC − 2…4 %-иас доош ажиллах. Шатах чадварын гурвалжин (түлш–O₂–инерт): агаарын шугам, стехиометрын шугам, LOC орой; битүүмжилсэн талбайн хийд Коуардын диаграм.</p>" +
      "<p><b>Дэлбэрэлтийн хүч:</b> битүү саванд P<sub>max</sub> ≈ 7–8.5 бар (хий, стехиометрээс ≈ 1.1 дахин баян), H₂ 6.8–7.4; шоо язгуурын хууль K = (dP/dt)<sub>max</sub>·V<sup>1/3</sup>: K<sub>G</sub> CH₄ ≈ 55, C₃H₈ ≈ 100, H₂ ≈ 550 бар·м/с; тоос K<sub>St</sub>: St1 0–200 (нүүрс 60–150; хүрэн нүүрс 150–180 хүртэл), St2 200–300, St3 &gt; 300 (Al); нүүрсний тоосны MEC ≈ 40–60 г/м³ (дэгдэмхий бодис ихсэх тусам буурна), P<sub>max</sub> 6–9 бар; MIE: CH₄ 0.28 мЖ, H₂ 0.017 мЖ, нүүрсний тоос 30–100 мЖ.</p>" +
      "<p><b>Гибрид хольц:</b> LEL-ээс доош метан тоосны MEC-ийг бараг шугамаар бууруулна (Bartknecht) — 2 % CH₄ нүүрсний тоосны MEC-ийг хоёр дахин бууруулна. <b>Чулуун тоос:</b> нийт шатдаггүй агуулга ≥ 65–80 % (агаар дахь CH₄ ихсэх тусам өснө) тархалтыг зогсооно.</p>" +
      "<p><b>Бүс:</b> хий 0/1/2, тоос 20/21/22; тоноглолын ангилал ба температурын анги (T1 450 °C … T6 85 °C; CH₄ AIT 537 °C → T1). Даралт сулруулах нүх A<sub>v</sub> — K, P<sub>red</sub>-ээс (EN 14491/14994).</p>",
    safety: "Дэлбэрэлтийн туршилтыг зөвхөн зориулалтын даралтат камерт, хамгаалалтын хаалтны цаанаас алсаас асааж хийх; хольц бэлтгэхдээ алдагдал шалгах; устөрөгч, ацетилентэй онцгой болгоомжтой; тоосыг цэвэрлэхдээ шүүрдэхгүй, сорох; статик цахилгааны газардуулга.",
    steps: ["Камерыг вакуумдаж хэсэгчилсэн даралтаар шатамхай хий, агаарыг хольж концентрацийг тогтооно", "Очоор асааж авалцсан эсэх, P(t) муруйг бүртгэнэ", "Концентрацийг шатлан өөрчилж LEL, UEL-ийг ±0.2 %-иар тогтооно", "Хольц хийд Ле Шательегийн тооцоог шалгана", "Инерт хий нэмж LOC-ийг олон шатах чадварын гурвалжинг байгуулна", "Нүүрсний тоос, метан–тоос, чулуун тоостой хольцыг туршиж K_St, инертжүүлэх хувийг тодорхойлно"],
    params: [
      { k: "fu", n: "Түлш", opts: Object.entries(XFU), v: "ch4" },
      { k: "c", n: "Түлшний (метаны) концентраци", u: "эзл. %", min: 0, max: 80, step: 0.05, v: 9.5 },
      { k: "cd", n: "Тоосны концентраци", u: "г/м³", min: 0, max: 1500, step: 5, v: 500 },
      { k: "in", n: "Инерт хий", opts: [["none", "Байхгүй"], ["n2", "N₂"], ["co2", "CO₂"]], v: "none" },
      { k: "ip", n: "Инерт хийн хэмжээ", u: "эзл. %", min: 0, max: 70, step: 0.5, v: 0 },
      { k: "sd", n: "Чулуун тоосны хувь", u: "%", min: 0, max: 90, step: 1, v: 0 },
      { k: "T", n: "Анхны температур", u: "°C", min: 0, max: 200, step: 5, v: 25 },
      { k: "P", n: "Анхны даралт (УБ ≈ 0.87)", u: "бар", min: 0.8, max: 2, step: 0.01, v: 1 },
      { k: "ig", n: "Асаах энерги", opts: Object.entries(XIG).map(([k, v]) => [k, v[1]]), v: "e10" },
      { k: "vm", n: "Нүүрсний дэгдэмхий бодис", u: "%", min: 10, max: 45, step: 1, v: 35 },
      { k: "dp", n: "Ширхгийн хэмжээ", u: "мкм", min: 20, max: 200, step: 5, v: 60 },
      { k: "ves", n: "Сав", opts: Object.entries(XVES).map(([k, v]) => [k, v[1]]), v: "sph" },
    ],
    actions: [{ k: "vac", n: "Камерыг вакуумдах", icon: "minus" }, { k: "fill", n: "Хэсэгчилсэн даралтаар дүүргэх", icon: "plus" }, { k: "disp", n: "Тоос цацах", icon: "shuffle" }, { k: "ign", n: "Асаах", pri: true, icon: "zap" },
      { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "bis", n: "Хязгаарыг хуваах (дараагийн концентраци)", icon: "search" }, { k: "tri", n: "Гурвалжин байгуулах", icon: "chart" }],
    chart: { x: "Концентраци, эзл. %", y: "P_max, бар", type: "both", series: [{ n: "P_max (хэмжсэн)", c: "#dc2626" }, { n: "(dP/dt)/100", c: "#2563eb" }] },
    cols: ["Туршилт", "Түлш, %", "O₂, %", "Инерт, %", "Авалцсан", "P_max, бар", "(dP/dt)_max, бар/с", "K, бар·м/с"],
    view: { pos: [-0.3, 9.2, 19.5], target: [-0.3, 3.0, -0.6] },
    reset() { vac = false; fill = false; disp = false; used = false; shot = null; tests = []; n = 0; anim = 0; steps = new Set(); front.visible = false; burnt.visible = false; sphM.emissiveIntensity = 0; glow.intensity = 0;
      if (X.p.fu === "coal" && X.p.ig === "e10") X.setParam("ig", "chem"); chartSet(); X.result(null); drawGauge(); drawScope(); drawBoard(); },
    onParam(k) {
      if (k === "fu") { X.setParam("ig", dust() ? "chem" : "e10"); if (X.p.fu === "hyb" && +X.p.c > 4) X.setParam("c", 2); if (!dust() && +X.p.c < 0.5) X.setParam("c", XG[X.p.fu].st); }
      if (["c", "cd", "in", "ip", "fu", "T", "P", "sd"].includes(k)) fill = false;
      if (k === "ves") { front.visible = false; burnt.visible = false; }
      chartSet(); drawGauge(); drawBoard();
    },
    onAction(k) {
      if (anim > 0 && anim < 1.6) { X.note("Туршилт явагдаж байна", true); return; }
      if (k === "vac") { vac = true; fill = false; used = false; disp = false; X.note(`Камерыг ${V() >= 1 ? "1 м³" : "20 л"} — 0.02 бар абс. хүртэл вакуумдлаа`); X.step(0); drawGauge(); }
      else if (k === "fill") { if (!vac || used) { X.note("Эхлээд вакуумда", true); return; } fill = true; const P0 = +X.p.P, ip = X.p.in === "none" ? 0 : +X.p.ip, c = dust() ? (X.p.fu === "hyb" ? +X.p.c : 0) : +X.p.c;
        X.note(`Хэсэгчилсэн даралт (P₀ = ${P0} бар): түлш ${(c / 100 * P0 * 1000).toFixed(1)} мбар${ip ? ", " + (X.p.in === "co2" ? "CO₂" : "N₂") + " " + (ip / 100 * P0 * 1000).toFixed(0) + " мбар" : ""}, агаар ${((100 - c - ip) / 100 * P0 * 1000).toFixed(0)} мбар → O₂ ${(0.2095 * (100 - c - ip)).toFixed(1)} %`); X.step(0); drawGauge(); }
      else if (k === "disp") { if (!dust()) { X.note("Хийн туршилтад тоос цацахгүй", true); return; } if (!fill) { X.note("Эхлээд вакуумдаж, агаараар дүүргэ", true); return; } disp = true; X.note(`${(+X.p.cd * V() * (1 - +X.p.sd / 100)).toFixed(1)} г нүүрс${+X.p.sd ? " + " + (+X.p.cd * V() * +X.p.sd / 100).toFixed(1) + " г чулуун тоос" : ""}-г 20 бар агаараар цацлаа; 60 мс хоцролтын дараа асаана`); }
      else if (k === "ign") fire();
      else if (k === "rec") record();
      else if (k === "bis") bisect();
      else if (k === "tri") { if (dust()) { X.note("Гурвалжин хийн түлшинд — тоосонд TIC муруйг самбарт харуулав"); drawBoard(); return; } const G = XG[X.p.fu]; X.step(4); drawBoard(); const LOC = G.LOC + (X.p.in === "co2" ? 2.5 : 0);
        X.note(`Гурвалжин: агаарын шугам, стехиометрын шугам, LOC ${LOC} % O₂ орой; ${tests.filter((t) => t.fu === X.p.fu && !t.dust).length} туршилтын цэг. Аюулгүй: O₂ ≤ ${(LOC - 2).toFixed(1)} % → N₂ ≥ ${(100 - (LOC - 2) / 0.2095).toFixed(0)} % (түлшгүй үед)`); }
      drawBoard();
    },
    tick(dt, t) {
      if (shot && anim < 2.6) { anim += dt; const ig = shot.ign && ves() !== "tube";
        sphM.emissiveIntensity = ig ? Math.max(0, 1.4 - anim * 2.2) : Math.max(0, 0.3 - anim); glow.intensity = ig ? Math.max(0, 6 - anim * 10) : 0;
        stand.position.x = -1.4 + (ig && anim < 0.4 ? Math.sin(t * 90) * 0.02 : 0);
        if (shot.tr) { const f = clamp(anim / 1.2, 0, 1); if (f - pA > 0.08 || (f === 1 && pA < 1)) { pA = f; drawScope(f); } }
        if (ves() === "tube") { const H = 7.0 * shot.prop / 1.5, y = Math.min(H, anim / 2.2 * 7.0); front.visible = anim < 2.4 && y < H + 0.01 && shot.prop > 0.06; front.position.y = 0.3 + y; burnt.visible = shot.prop > 0.06; burnt.scale.y = Math.max(0.01, y); } }
      setL(lbl, `${dust() ? `${X.p.cd} г/м³` : `${(+X.p.c).toFixed(2)} % · ${(+X.p.c / (XG[X.p.fu]?.L || 5) * 100).toFixed(0)} % LEL`} · ${vac ? (fill ? (used ? "шатсан" : "дүүргэсэн") : "вакуум") : "агаар"}`);
    },
    read() {
      const M = model(), d = dust(), G = XG[X.p.fu], B = bracket(), LOC = d ? 12.5 + (X.p.in === "co2" ? 2.5 : 0) : G.LOC + (X.p.in === "co2" ? 2.5 : 0), ip = X.p.in === "none" ? 0 : +X.p.ip;
      const out = [["Хольц: түлш / O₂ / инерт", d ? `${X.p.cd} г/м³${X.p.fu === "hyb" ? " + CH₄ " + X.p.c + " %" : ""} / ${M.o.toFixed(1)} % / ${ip} %` : `${(+X.p.c).toFixed(2)} / ${M.o.toFixed(1)} / ${ip} %`]];
      if (!d) out.push(["%LEL", (+X.p.c / M.LEL * 100).toFixed(0), "%"]);
      out.push(["Эквивалент харьцаа φ", M.phi.toFixed(2)], ["Авалцах магадлал (загвар)", (M.p * 100).toFixed(0), "%"], ["Авалцсан (сүүлийн)", shot ? (shot.ign ? "тийм" : "үгүй") : "—"],
        ["P_max / (dP/dt)_max", shot && shot.ign && ves() !== "tube" ? `${shot.Pm.toFixed(2)} бар / ${shot.dP.toFixed(0)} бар/с` : "—"],
        [d ? "K_St · анги" : "K_G", shot && shot.ign && ves() !== "tube" ? `${shot.K.toFixed(0)} бар·м/с${d ? " · " + (shot.K <= 200 ? "St1" : shot.K <= 300 ? "St2" : "St3") : ""}` : "—"],
        ["Хязгаар (хэмжсэн)", B ? `${B.lo ? "[" + B.lo.map((v) => nf(v, d ? 0 : 2)).join("; ") + "]" : "?"} · ${B.hi ? "[" + B.hi.map((v) => nf(v, d ? 0 : 2)).join("; ") + "]" : "?"}` : "—"],
        [d ? "MEC (загвар)" : "LEL / UEL (T, P-д засварласан)", d ? `${M.MEC.toFixed(0)} г/м³` : `${M.LEL.toFixed(2)} / ${M.UEL.toFixed(1)} %`],
        ["Ле Шательe / Барткнехт", G && G.lc ? lcText() : X.p.fu === "hyb" ? `MEC·(1 − CH₄/4) = ${M.MEC.toFixed(0)} г/м³` : "—"],
        ["LOC", LOC.toFixed(1), "% O₂"],
        ["Шаардлагатай инертжүүлэлт", d ? `TIC ≥ ${M.TICr.toFixed(0)} % (одоо ${M.TIC.toFixed(0)} %)` : `N₂ ≥ ${(100 - +X.p.c - (G.LOC - 2) / 0.2095).toFixed(0)} % · CO₂ ≥ ${(100 - +X.p.c - (G.LOC + 0.5) / 0.2095).toFixed(0)} %`],
        ["Бүс · тоноглол", d ? "Бүс 20/21/22 · давхаргын MIT ≈ 170–200 °C (нүүрс)" : `Бүс 0/1/2 · бүлэг ${G.grp} · AIT ${G.AIT} °C → ${tcls(G.AIT)}`]);
      return out;
    },
    busy: () => !!(shot && anim < 1.4),
    snap: () => ({ tests, n }),
    load(s) { if (!s) return; tests = Array.isArray(s.tests) ? s.tests.filter((t) => t && typeof t.v === "number") : []; n = +s.n || tests.length; curves(); drawBoard(); },
    dispose() { gtex.dispose(); },
  };
  return I;
};

/* ======================= ppe — Хувийн хамгаалах хэрэгслийн туршилт ======================= */
// маск: MPPS дээрх нэвтрүүлэлт P (95 л/мин), амьсгалын эсэргүүцэл R (мбар), ирмэгийн нэвчилт
const PPS = { ffp1: { n: "FFP1", P: 0.12, R: 1.4, leak: 0.02, apf: 4, v: "#facc15" }, ffp2: { n: "FFP2", P: 0.03, R: 1.9, leak: 0.005, apf: 10, v: "#2563eb" }, ffp3: { n: "FFP3", P: 0.003, R: 2.6, leak: 0.002, apf: 20, v: "#dc2626" },
  cloth: { n: "Ноосон-даавуун маск (хуурамч)", P: 0.45, R: 0.6, leak: 0.35, apf: 1, v: "#a3a3a3" }, used: { n: "Ашигласан (бохирдсон) FFP2", P: 0.075, R: 3.4, leak: 0.008, apf: 10, v: "#2563eb" } };
const PCL = [["FFP3", 1, 3.0], ["FFP2", 6, 2.4], ["FFP1", 20, 2.1]];
// малгай: бүрээс+дотоожийн хатуулаг k (Н/м), унтралт c, дотоожийн зай xb (м), хагарах хүч Fc (Н), цоолох энерги Ep (Ж)
const PHL = { new: { n: "Шинэ ABS", k: 1.25e5, c: 120, xb: 0.034, Fc: 9000, Ep: 40 }, uv: { n: "5 жил ашигласан (UV)", k: 2.3e5, c: 150, xb: 0.03, Fc: 4200, Ep: 22 },
  cold: { n: "−30 °C-т хөргөсөн", k: 1.25e5, c: 120, xb: 0.034, Fc: 9000, Ep: 40 }, nonstd: { n: "Стандартын бус", k: 2.8e5, c: 80, xb: 0.012, Fc: 6000, Ep: 12 } };
const PSH = { s3: { n: "S3 ган хамар", Fy: 14000, kh: 6e5, ke: 4e6 }, comp: { n: "Композит хамар", Fy: 11000, kh: 5e5, ke: 2.5e6 }, plain: { n: "Энгийн гутал", Fy: 1500, kh: 2e5, ke: 4e5 } };
const PLN = { abs: "Энерги шингээгчтэй", none: "Шингээгчгүй", srl: "Өөрөө татагддаг (SRL)" };
const PEX = [["Хэвийн амьсгал", 1], ["Гүн амьсгал", 1.3], ["Толгой хажуу тийш", 1.8], ["Толгой дээш, доош", 1.6], ["Ярих", 1.5], ["Бөхийх", 2.2], ["Хэвийн амьсгал", 1]];
const PTS = { filt: "Шүүлтүүрийн нэвтрүүлэлт", fit: "Тохирлын тест", helm: "Малгайн цохилт", pen: "Малгайн цоолтот", toe: "Гутлын хамрын цохилт", fall: "Уналтын бүс" };

OH.ppe = (X) => {
  const RN = rng(397), KT = 3, KF = 1;
  let st = "idle", ta = 0, condT = 20, cur = null, fitR = null, aer = null, drop = null, fall = null, clay = null, list = [], ex = 0, rec = false;
  const tst = () => X.p.tst || "filt", S = () => PPS[X.p.smp] || PPS.ffp2;
  /* ---- загварууд ---- */
  const fdf = (d, Q) => 0.5 * Math.pow(0.3 / d, 2 / 3) * Math.pow(95 / Q, 1 / 3) + 0.5 * Math.pow(d / 0.3, 1.5);
  const fmin = (() => { let m = 1e9; for (let d = 0.02; d < 3; d *= 1.02) m = Math.min(m, fdf(d, 95)); return m; })();
  const pen = (d, Q, s = S()) => Math.exp(Math.log(s.P) * fdf(d, Q) / fmin * Math.sqrt(95 / Q));
  const mpps = (Q) => { let b = 0.3, m = 1e9; for (let d = 0.02; d < 3; d *= 1.01) { const f = fdf(d, Q); if (f < m) { m = f; b = d; } } return b; };
  const resist = (Q, s = S()) => s.R * Q / 95;
  function klass(P, R) { for (const [n, p, r] of PCL) if (P * 100 <= p && R <= r) return n; return "ангилалд хүрэхгүй"; }
  function impact(m, h, k0, c, xb, Fc, kb) {
    let v = Math.sqrt(2 * GR * h), x = 0, t = 0, k = k0, cr = false, Fm = 0, xm = 0; const dt = 2e-5, tr = [[0, 0]];
    for (let i = 0; i < 6000; i++) { let F = k * x + c * v + (x > xb ? kb * (x - xb) : 0); F = Math.max(0, F); if (!cr && F > Fc) { cr = true; k *= 0.35; }
      v += (GR - F / m) * dt; x += v * dt; t += dt; Fm = Math.max(Fm, F); xm = Math.max(xm, x); if (i % 10 === 0) tr.push([+(t * 1000).toFixed(3), +(F / 1000).toFixed(3)]); if (x <= 0 && v < 0) break; }
    tr.push([+(t * 1000 + 1).toFixed(2), 0]); return { tr, Fm: Fm / 1000, xm, cr };
  }
  function toeImp(sh, T) {
    const m = 20, h = 1.02, H0 = 0.03, Fy = sh.Fy * (X.p.shoe === "comp" ? 1 + 0.004 * (20 - T) : 1); let v = Math.sqrt(2 * GR * h), x = 0, xp = 0, t = 0, Fm = 0, xm = 0; const dt = 1e-5, tr = [[0, 0]];
    for (let i = 0; i < 20000; i++) { let F = sh.ke * Math.max(0, x - xp); const Fyc = Fy + sh.kh * xp; if (F > Fyc) { xp = x - Fyc / sh.ke; F = Fyc; } if (x > H0 - 0.002) F += 5e7 * (x - (H0 - 0.002));
      v += (GR - F / m) * dt; x += v * dt; t += dt; Fm = Math.max(Fm, F); xm = Math.max(xm, x); if (i % 20 === 0) tr.push([+(t * 1000).toFixed(3), +(F / 1000).toFixed(3)]); if (v < 0 && F <= 0) break; }
    return { tr, Fm: Fm / 1000, xm, clay: Math.max(1.5, (H0 - xm) * 1000 * (1 + 0.02 * RN.g())) };
  }
  const anchA = () => ({ above: 2.5, dring: 1.5, feet: 0 }[X.p.anc] ?? 1.5);
  function arrest() {
    const m = +X.p.m, L = +X.p.L, ty = X.p.lan; let h = +X.p.h; if (ty === "srl") h = Math.min(h, 0.6);
    const kr = ty === "srl" ? 3e5 : 8e4 / L, Fa = ty === "abs" ? 4000 * (1 + 0.04 * RN.g()) : ty === "srl" ? 3500 : Infinity, xmx = ty === "abs" ? 1.75 : ty === "srl" ? 1.4 : 0, c = 0.1 * 2 * Math.sqrt(kr * m);
    let v = Math.sqrt(2 * GR * h), y = 0, xa = 0, t = 0, Fm = 0, ym = 0; const dt = 1e-4, tr = [[0, 0]], yt = [];
    for (let i = 0; i < 15000; i++) { const e = y - xa; let F = e > 0 ? kr * e + c * v : 0; F = Math.max(0, F);
      if (F > Fa && xa < xmx) { xa = Math.min(xmx, y - Fa / kr); F = Math.max(0, kr * (y - xa)); }
      v += (GR - F / m) * dt; y += v * dt; t += dt; Fm = Math.max(Fm, F); ym = Math.max(ym, y); if (i % 20 === 0) { tr.push([+(t * 1000).toFixed(1), +(F / 1000).toFixed(3)]); yt.push([t, y, xa]); } if (t > 1.5) break; }
    const off = +X.p.off, R = L + xa, dsw = off > 0 ? (off < R ? R - Math.sqrt(R * R - off * off) : R) : 0;
    return { tr, yt, Fm: Fm / 1000, xa, ym, h, FF: h / L, C: h + ym + 1.0 + dsw, dsw, vsw: Math.sqrt(2 * GR * dsw), xmx };
  }
  /* ---- 3D ---- */
  const hall = X.box(19, 0.03, 8, "#cbd5e1", { r: 0.9 }); hall.position.set(0, -0.03, -0.6); X.g.add(hall);
  const ring = new T.Mesh(new T.RingGeometry(1.4, 1.6, 40), basic(X, { c: "#22c55e", op: 0.7, side: true })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; X.g.add(ring);
  // 1. аэрозолийн стенд + тохирлын бүхээг
  const A1 = new T.Group(); A1.position.set(-7.4, 0, -0.6); X.g.add(A1);
  const ch = X.box(2.0, 1.7, 1.6, X.glass()); ch.position.set(0, 0.0, -0.6); A1.add(ch); const chB = X.box(2.1, 0.12, 1.7, "#334155"); chB.position.set(0, 0, -0.6); A1.add(chB);
  const nk = X.cyl(0.12, 0.14, 0.6, "#d6d3d1"); nk.position.set(0, 0.12, -0.6); A1.add(nk); const hd = X.sphere(0.34, "#e7e5e4", { r: 0.7 }); hd.scale.set(0.85, 1.1, 0.95); hd.position.set(0, 0.95, -0.6); A1.add(hd);
  X.tag(hd, "Шеффилдийн толгойн хэв — маск лацдаж бэхэлсэн");
  const mk = X.sphere(0.24, "#f1f5f9", { r: 0.9 }); mk.scale.set(1, 0.9, 0.6); mk.position.set(0, 0.82, -0.32); A1.add(mk); const vlv = X.cyl(0.07, 0.07, 0.05, "#2563eb"); vlv.rotation.x = Math.PI / 2; vlv.position.set(0, 0.78, -0.2); A1.add(vlv);
  const pm1 = meter(X, 0.7, 0.55, 0.45, "#1f2937"), pm2 = meter(X, 0.7, 0.55, 0.45, "#1f2937"); pm1.g.position.set(-0.75, 0.12, 0.6); pm2.g.position.set(0.75, 0.12, 0.6); A1.add(pm1.g); A1.add(pm2.g);
  X.tag(pm1.g, "Фотометр — шүүлтүүрийн өмнөх C_up"); X.tag(pm2.g, "Фотометр — шүүлтүүрийн хойдох C_down");
  const tb1 = X.tube([[-0.75, 0.6, 0.6], [-0.7, 0.9, 0.0], [-0.4, 0.9, -0.5]], 0.03, "#0f172a"); A1.add(tb1); const tb2 = X.tube([[0.75, 0.6, 0.6], [0.4, 0.95, 0.2], [0.05, 0.85, -0.25]], 0.03, "#0f172a"); A1.add(tb2);
  const mist = puffs(X, A1, 80, { c: "#f8fafc", op: 0.35, size: 0.07, life: 1.6, grow: 2, drag: 0.6, spread: 0.35, vel: [0, 0.15, 0], max: 60 }); mist.src = [0, 0.8, -0.6]; mist.box = [1.6, 1.2, 1.2];
  const fitM = man(X, { k: 1.0, shirt: "#0ea5e9", helmet: false }); fitM.g.position.set(2.1, 0, -0.9); A1.add(fitM.g);
  const fmk = X.sphere(0.06, "#f1f5f9", { r: 0.9 }); fmk.scale.set(1.2, 1, 0.8); fitM.head.add(fmk); fmk.position.set(0, -0.02 * fitM.H, 0.055 * fitM.H);
  const pc = X.rbox(0.5, 0.35, 0.4, 0.05, "#f97316"); pc.position.set(2.9, 0.12, -0.3); A1.add(pc); X.tag(pc, "Тохирлын тоон хэмжигч (PortaCount, бөөмс тоологч)");
  const beard = X.sphere(0.05, "#3f2a1d", { r: 1 }); beard.scale.set(1.3, 0.8, 0.6); fitM.head.add(beard); beard.position.set(0, -0.045 * fitM.H, 0.05 * fitM.H);
  // 2. малгайн цохилтын цамхаг
  const B2 = new T.Group(); B2.position.set(-2.2, 0, -0.6); X.g.add(B2); B2.add(X.box(1.6, 0.15, 1.2, "#334155", { m: 0.5 }));
  [-0.5, 0.5].forEach((x) => { const r = rod(X, 0.04, "#94a3b8", { m: 0.8 }); seg(r, x, 0.15, -0.3, x, 5.6, -0.3); B2.add(r); }); const top2 = X.box(1.3, 0.12, 0.2, "#475569"); top2.position.set(0, 5.6, -0.3); B2.add(top2);
  const col2 = X.cyl(0.12, 0.12, 0.9, "#64748b", { m: 0.6 }); col2.position.set(0, 0.15, -0.3); B2.add(col2); const lc2 = X.cyl(0.16, 0.16, 0.12, "#111827"); lc2.position.set(0, 1.05, -0.3); B2.add(lc2);
  const hf = X.sphere(0.3, "#e7e5e4", { r: 0.7 }); hf.position.set(0, 1.4, -0.3); B2.add(hf); X.tag(hf, "Хүч мэдрэгчтэй толгойн хэв (EN 960)");
  const helM = own(X, "#facc15", { r: 0.45 }), helm = new T.Group(); helm.position.set(0, 1.42, -0.3); B2.add(helm);
  const shl = new T.Mesh(new T.SphereGeometry(0.38, 28, 14, 0, TAU, 0, Math.PI / 2), helM); helm.add(shl); const brim = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 0.03, 28), helM); brim.position.y = 0.01; helm.add(brim);
  const crack = X.box(0.02, 0.3, 0.02, "#111827"); crack.position.set(0.1, 0.22, 0.28); crack.rotation.z = 0.6; helm.add(crack); crack.visible = false; X.tag(helm, "Хамгаалалтын малгай (EN 397)");
  const strk = new T.Group(); B2.add(strk); const sb = X.cyl(0.2, 0.2, 0.35, "#475569", { m: 0.7 }); strk.add(sb); const sh5 = X.sphere(0.2, "#64748b", { m: 0.7 }); sh5.scale.y = 0.6; strk.add(sh5);
  const sp3 = X.cyl(0.0, 0.12, 0.35, "#475569", { m: 0.7 }); sp3.rotation.x = Math.PI; sp3.position.y = 0.0; strk.add(sp3); X.tag(strk, "Цохиур: 5 кг хагас бөмбөлөг / 3 кг шовх");
  // 3. гутлын хамрын цохилт
  const C3 = new T.Group(); C3.position.set(1.8, 0, -0.6); X.g.add(C3); C3.add(X.box(1.4, 0.2, 1.2, "#334155", { m: 0.5 }));
  [-0.45, 0.45].forEach((x) => { const r = rod(X, 0.04, "#94a3b8", { m: 0.8 }); seg(r, x, 0.2, -0.35, x, 4.4, -0.35); C3.add(r); });
  const boot = new T.Group(); boot.position.set(0, 0.2, 0); C3.add(boot); boot.add(X.rbox(0.9, 0.35, 0.42, 0.1, "#1f2937", { r: 0.8 })); const toe = X.sphere(0.22, "#1f2937", { r: 0.8 }); toe.scale.set(1.2, 0.8, 1); toe.position.set(0.35, 0.08, 0); boot.add(toe);
  const shaft = X.rbox(0.4, 0.55, 0.4, 0.08, "#1f2937", { r: 0.8 }); shaft.position.set(-0.25, 0.3, 0); boot.add(shaft); X.tag(boot, "Хамгаалалтын гутал (EN ISO 20345) — хамарт шаврын цилиндр");
  const clayM = X.cyl(0.12, 0.12, 0.9, "#b45309", { r: 0.95 }); clayM.position.set(-0.3, 0.2, 0.45); C3.add(clayM); X.tag(clayM, "Шаврын цилиндр (хамрын доорх үлдэх зай, 30 мм)");
  const wedge = X.box(0.7, 0.35, 0.5, "#475569", { m: 0.7 }); C3.add(wedge); X.tag(wedge, "20 кг цохиур (1.02 м → 200 Ж)");
  // 4. уналтын цамхаг
  const D4 = new T.Group(); D4.position.set(6.6, 0, -1.0); X.g.add(D4); const AY = 7.5;
  [-1.1, 1.1].forEach((x) => { const c = X.box(0.25, 10.6, 0.25, "#475569", { m: 0.5 }); c.position.set(x, 0, -0.4); D4.add(c); }); const beam = X.box(2.6, 0.3, 0.4, "#334155", { m: 0.5 }); beam.position.set(0, 10.45, -0.4); D4.add(beam);
  const anc = X.cyl(0.12, 0.12, 0.3, "#111827"); D4.add(anc); X.tag(anc, "Анкер + хүч мэдрэгч (ачааллын үүр)");
  const plat = X.box(1.2, 0.08, 1.0, "#a8a29e"); D4.add(plat);
  const dum = man(X, { k: 1.0, shirt: "#ea580c", vest: true }); D4.add(dum.g); X.tag(dum.g, "100 кг манекен (бүтэн биеийн бүс, нуруун D-цагираг)");
  const lny = rod(X, 0.03, "#f59e0b"); D4.add(lny); const absb = X.rbox(0.18, 0.3, 0.12, 0.03, "#2563eb"); D4.add(absb); X.tag(absb, "Энерги шингээгч (EN 355) — урагдаж сунана ≤ 1.75 м");
  const tear = X.box(0.05, 1, 0.05, "#f8fafc"); tear.visible = false; D4.add(tear);
  const gndL = X.box(2.6, 0.04, 0.05, "#dc2626"); D4.add(gndL); X.tag(gndL, "Шаардлагатай чөлөөт зайн хил");
  const bd = board(X, 6.0, 3.0, { y: 4.4, px: 1024 }); bd.g.position.set(-0.2, 0, -4.4); X.g.add(bd.g);
  const lbl = X.label("", [0, 0, 0]);
  const STN = { filt: [-7.4, 0.7], fit: [-5.3, 0.7], helm: [-2.2, 0.7], pen: [-2.2, 0.7], toe: [1.8, 0.7], fall: [6.6, 0.3] };
  /* ---- дүрслэл ---- */
  function place() {
    const k = tst(), p = STN[k]; ring.position.set(p[0], 0.02, p[1] - 1.2); s3l(lbl.pos, p[0], k === "fall" ? 11.2 : 3.6, p[1] - 1.0);
    const s = S(); vlv.material = X.mat(s.v); beard.visible = !!X.p.beard; mk.material = X.mat(X.p.smp === "cloth" ? "#a3a3a3" : X.p.smp === "used" ? "#d6d3d1" : "#f1f5f9", { r: 0.9 });
    helM.color.copy(X.col(X.p.hel === "uv" ? "#d6c88a" : X.p.hel === "nonstd" ? "#fb923c" : X.p.hel === "cold" ? "#fde68a" : "#facc15")); crack.visible = !!(drop && drop.cr && (k === "helm" || k === "pen"));
    sp3.visible = k === "pen"; sh5.visible = k !== "pen"; if (st !== "drop") { strk.position.set(0, 1.42 + 0.4 + 1.0 * KT, -0.3); wedge.position.set(0, 0.55 + 1.02 * KT, 0); }
    toe.material = X.mat(X.p.shoe === "plain" ? "#57534e" : "#1f2937", { r: 0.8 }); clayM.scale.y = clay ? clay / 30 : 1;
    const a = anchA(), Lm = +X.p.L; anc.position.set(0, AY, 0); plat.position.set(0, AY - a - 0.08 + 0.0, 0.7); plat.visible = true;
    if (st !== "fall") setDummy(AY - Lm + +X.p.h, 0);
    const C = fall ? fall.C : +X.p.h + 1.75 + 1.0; gndL.position.set(0, Math.max(0.02, AY - a - C * KF), 0.3);
  }
  const s3l = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; };
  function setDummy(yD, xa) { const H = dum.H; dum.g.position.set(0, yD - 0.83 * H, 0.15); dum.set({ sh: [2.6, 2.6], el: [0.2, 0.2], hp: [0.2, 0.1], kn: [0.3, 0.2] });
    absb.position.set(0, AY - 0.45, 0.1); absb.scale.y = 1 + (xa / 0.3) * 0.6; tear.visible = xa > 0.02; tear.scale.y = xa; tear.position.set(0.12, AY - 0.3 - xa, 0.1);
    seg(lny, 0, AY - 0.45 - 0.3 * absb.scale.y, 0.1, 0, yD, 0.1); }
  function drawM() { pm1.scr.set([aer ? (aer.up * (aer.f || 1)).toFixed(2) : "—", "мг/м³ C_up"]); pm2.scr.set([aer ? (aer.dn * (aer.f || 1)).toFixed(4) : "—", "мг/м³ C_down"]); }
  function chartFor() {
    const k = tst(); X.plotClear();
    if (k === "filt") { X.chartCfg({ x: "Бөөмсийн хэмжээ d, мкм", y: "Нэвтрүүлэлт P, %", type: "line", xr: [0.02, 1.0], yr: null, series: [{ n: S().n, c: "#2563eb" }, { n: "Хэмжилт", c: "#dc2626" }], lines: PCL.map(([n, p]) => ({ y: p, n: `${n} ≤ ${p} %`, c: "#f59e0b" })) });
      const pts = []; for (let d = 0.02; d <= 1.0; d *= 1.06) pts.push([+d.toFixed(3), +(pen(d, +X.p.Q) * 100).toFixed(3)]); X.plotSet(0, pts); if (aer) X.plotSet(1, [[+X.p.dp > 1 ? 1 : +X.p.dp, +(aer.P * 100).toFixed(3)]]); }
    else if (k === "fit") { X.chartCfg({ x: "Дасгал", y: "Тохирлын коэф. FF", lines: [{ y: 100, n: "Тэнцэх ≥ 100", c: "#16a34a" }] }); X.bars(fitR ? fitR.ff.map((v, i) => [String(i + 1), +v.toFixed(0), v >= 100 ? "#16a34a" : "#dc2626"]) : []); }
    else { const lim = k === "helm" ? 5 : k === "fall" ? 6 : k === "toe" ? 15 : null; X.chartCfg({ x: "t, мс", y: "F, кН", type: "line", xr: null, yr: null, series: [{ n: "Хүч F(t)", c: "#dc2626" }], lines: lim ? [{ y: lim, n: `${lim} кН`, c: "#f59e0b" }] : [] });
      const d = k === "fall" ? fall : drop; if (d && d.tr) X.plotSet(0, d.tr); }
  }
  function drawBoard() {
    const k = tst(); bd.scr.set((c, W, H) => {
      txt(c, PTS[k], 16, 26, { f: F(26, 800) });
      if (k === "filt") { const S0 = Object.entries(PPS).map(([kk, s], i) => { const pts = []; for (let d = 0.02; d <= 3; d *= 1.08) pts.push([d, Math.max(1e-3, pen(d, +X.p.Q, s) * 100)]); return { pts, c: ["#facc15", "#2563eb", "#dc2626", "#a3a3a3", "#64748b"][i], w: kk === X.p.smp ? 4 : 1.5 }; });
        gplot(c, 10, 46, W - 20, H - 56, S0, { logx: true, logy: true, xr: [0.02, 3], yr: [1e-3, 100], xl: "d, мкм", yl: "P, %", fs: 16, lines: PCL.map(([, p]) => ({ y: p, c: "#f59e0b" })),
          over: (sx, sy) => txt(c, `MPPS ≈ ${mpps(+X.p.Q).toFixed(2)} мкм`, sx(mpps(+X.p.Q)), sy(60), { f: F(18, 800), c: "#0f172a", a: "center", halo: "#fff" }) }); }
      else if (k === "fit") { PEX.forEach(([n], i) => { const v = fitR ? fitR.ff[i] : null; txt(c, `${i + 1}. ${n}`, 24, 80 + i * 44, { f: F(20, i === ex && st === "fit" ? 900 : 700), c: i === ex && st === "fit" ? "#2563eb" : "#334155" }); txt(c, v != null ? v.toFixed(0) : "—", 460, 80 + i * 44, { f: F(22, 800), c: v == null ? "#94a3b8" : v >= 100 ? "#16a34a" : "#dc2626", a: "right" }); });
        txt(c, fitR && fitR.done ? `Нийт FF = n/Σ(1/FFᵢ) = ${fitR.FF.toFixed(0)} → ${fitR.FF >= 100 ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ"}` : "FF = C_гадна / C_дотор", 520, 90, { f: F(24, 800), c: "#0f172a" });
        txt(c, `Сахал: ${X.p.beard ? "тийм — лац алдагдана (×10–50)" : "үгүй"}`, 520, 140, { f: F(20, 700), c: X.p.beard ? "#dc2626" : "#334155" }); txt(c, `APF ${S().apf} → MUC = APF·OEL`, 520, 190, { f: F(20, 700) }); }
      else if (k === "fall") { const f = fall, a = anchA(), L = +X.p.L, h = +X.p.h, xa = f ? f.xa : (X.p.lan === "none" ? 0 : 1.75), C = f ? f.C : h + xa + 1.0, avail = +X.p.clr;
        const s = (H - 80) / Math.max(C + 1, avail + 0.5), x0 = 120, y0 = 60, seg2 = [["Чөлөөт уналт h", h, "#f59e0b"], ["Шингээгчийн сунал", f ? f.xa : xa, "#2563eb"], ["Олсны сунал", f ? Math.max(0, f.ym - f.xa) : 0.1, "#a855f7"], ["Нөөц зай", 1.0, "#16a34a"]];
        let y = y0; seg2.forEach(([n, v, col]) => { c.fillStyle = col; c.fillRect(x0, y, 60, v * s); txt(c, `${n}: ${v.toFixed(2)} м`, x0 + 76, y + v * s / 2, { f: F(18, 700) }); y += v * s; });
        c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(20, y0 + avail * s); c.lineTo(500, y0 + avail * s); c.stroke(); c.setLineDash([]); txt(c, `Байгаа зай ${avail} м`, 24, y0 + avail * s - 12, { f: F(18, 800), c: "#dc2626" });
        txt(c, `Шаардлагатай C = h + сунал + 1.0 = ${C.toFixed(2)} м`, 540, 90, { f: F(22, 800) }); txt(c, `Уналтын коэф. FF = h/L = ${(h / L).toFixed(2)} (анкер: ${a} м хөлөөс дээш)`, 540, 140, { f: F(20, 700) });
        txt(c, f ? `F_max = ${f.Fm.toFixed(2)} кН ${f.Fm <= 6 ? "≤ 6 кН ✓" : "> 6 кН ✗"}` : "Манекенийг суллаж хэмжинэ", 540, 190, { f: F(22, 800), c: f ? (f.Fm <= 6 ? "#16a34a" : "#dc2626") : "#64748b" });
        if (f && f.dsw > 0) txt(c, `Савлалт: Δh ${f.dsw.toFixed(2)} м, v = √(2gΔh) = ${f.vsw.toFixed(1)} м/с`, 540, 240, { f: F(20, 700), c: "#b91c1c" }); }
      else { const d = drop; if (d && d.tr) gplot(c, 10, 46, W - 20, H - 56, [{ pts: d.tr, c: "#dc2626", w: 3 }], { xl: "t, мс", yl: "F, кН", fs: 16, lines: [{ y: k === "toe" ? 15 : 5, c: "#f59e0b" }] });
        else txt(c, k === "toe" ? "20 кг × 1.02 м = 200 Ж → шаврын үлдэх өндөр ≥ 14 мм" : k === "pen" ? "3 кг шовх цохиур × 1 м → толгойн хэвд хүрэхгүй" : "5 кг × 1 м = 49 Ж → дамжих хүч ≤ 5.0 кН", 30, 120, { f: F(24, 700), c: "#334155" }); }
    });
  }
  function verdict() {
    if (!list.length) { X.note("Эхлээд туршилтын үр дүнг бүртгэ", true); return; }
    X.chartCfg({ x: "Дээж · туршилт", y: "Хэмжсэн / хязгаар, %", lines: [{ y: 100, n: "Стандартын хязгаар", c: "#dc2626" }] }); X.bars(list.map((r) => [r.sh, +r.ratio.toFixed(0), r.ok ? "#16a34a" : "#dc2626"]));
    const bad = list.filter((r) => !r.ok); X.step(5);
    X.result(`${list.length} туршилт: <b>${list.length - bad.length} тэнцсэн</b>, <b>${bad.length} тэнцээгүй</b>${bad.length ? " (" + bad.map((r) => r.sh).join(", ") + ")" : ""}. ХХХ нь хамгийн сүүлийн хамгаалалт: маск лацдахгүй бол шошгоноосоо ~10 дахин бага хамгаална; уналтын бүс шингээгчгүй эсвэл доор зайгүй бол ашиггүй — бүр үхлийн аюултай.`);
  }
  function addRow(smp, val, lim, ok, sh, ratio) { X.row([smp, PTS[tst()], val, lim, ok ? "Тэнцсэн" : "Тэнцээгүй"]); list.push({ sh, ok, ratio }); X.step(5); }
  function record() {
    const k = tst();
    if (k === "filt") { if (!aer) return X.note("Эхлээд аэрозоль хэмж", true); const cl = { ffp1: 0, ffp2: 1, ffp3: 2, cloth: 0, used: 1 }[X.p.smp] ?? 1, CL = PCL[2 - cl], rk = { FFP3: 2, FFP2: 1, FFP1: 0 }[aer.cls] ?? -1; addRow(S().n, `P ${(aer.P * 100).toFixed(2)} % (d ${X.p.dp} мкм) · MPPS-д ${(aer.Pm * 100).toFixed(2)} % · R ${aer.R.toFixed(2)} мбар`, `${CL[0]}: ≤ ${CL[1]} % · ≤ ${CL[2]} мбар`, rk >= cl, S().n.slice(0, 10) + " P", Math.max(aer.Pm * 100 / CL[1], aer.R / CL[2]) * 100); }
    else if (k === "fit") { if (!fitR || !fitR.done) return X.note("Эхлээд тохирлын тестийн дасгалуудыг гүйцэтгэ", true); addRow(S().n + (X.p.beard ? " (сахалтай)" : ""), `FF ${fitR.FF.toFixed(0)}`, "≥ 100", fitR.FF >= 100, "FF " + (X.p.beard ? "сахал" : S().n.slice(0, 6)), 100 / Math.max(1, fitR.FF) * 100); }
    else if (k === "helm") { if (!drop || drop.k !== "helm") return X.note("Эхлээд цохиурыг унага", true); addRow(PHL[X.p.hel].n + ` (${condT} °C)`, `${drop.Fm.toFixed(2)} кН${drop.cr ? " · бүрээс хагарсан" : ""}`, "≤ 5.0 кН", drop.Fm <= 5 && !drop.cr, "Малгай " + X.p.hel, drop.Fm / 5 * 100); }
    else if (k === "pen") { if (!drop || drop.k !== "pen") return X.note("Эхлээд шовх цохиурыг унага", true); addRow(PHL[X.p.hel].n + ` (${condT} °C)`, `${drop.depth.toFixed(0)} мм · ${drop.contact ? "хүрсэн" : "хүрээгүй"}`, "Толгойн хэвд хүрэхгүй (< 40 мм)", !drop.contact, "Цоолт " + X.p.hel, drop.depth / 40 * 100); }
    else if (k === "toe") { if (!clay) return X.note("Эхлээд шаврын цилиндрийг хэмж", true); addRow(PSH[X.p.shoe].n, `${clay.toFixed(1)} мм`, "≥ 14 мм (42 хэмжээ)", clay >= 14, "Хамар " + X.p.shoe, 14 / Math.max(0.5, clay) * 100); }
    else if (k === "fall") { if (!fall) return X.note("Эхлээд манекенийг сулла", true); const ok = fall.Fm <= 6 && (X.p.lan !== "abs" || fall.xa < 1.75) && fall.C <= +X.p.clr; addRow(`${PLN[X.p.lan]}, ${X.p.m} кг`, `F ${fall.Fm.toFixed(2)} кН · сунал ${fall.xa.toFixed(2)} м · C ${fall.C.toFixed(2)} м`, `≤ 6 кН · ≤ 1.75 м · C ≤ ${X.p.clr} м`, ok, "Бүс " + X.p.lan, Math.max(fall.Fm / 6, fall.C / +X.p.clr) * 100); }
  }
  function runDrop() {
    const k = tst(), hl = PHL[X.p.hel] || PHL.new, T0 = condT, kT = 1 + 0.012 * Math.max(0, 20 - T0), Fc = hl.Fc * (T0 < 0 ? 1 - 0.012 * -T0 : 1), Ep = hl.Ep * (T0 < 0 ? 1 - 0.01 * -T0 : 1) * (1 + 0.05 * RN.g());
    if (k === "helm") { const r = impact(5, 1.0, hl.k * kT * (1 + 0.05 * RN.g()), hl.c, hl.xb, Fc, 3e6); drop = Object.assign(r, { k }); }
    else if (k === "pen") { const E = 3 * GR * 1.0, depth = 45 * Math.pow(E / Ep, 1.2); drop = { k, depth, contact: depth >= 40, tr: null, cr: depth >= 40 && hl.Ep < 30, E }; }
    else { const r = toeImp(PSH[X.p.shoe] || PSH.s3, T0); drop = Object.assign(r, { k }); clay = null; }
    st = "drop"; ta = 0;
  }
  function measFit() { const s = S(), Pf = pen(0.08, 30, s) * 0.2; const bm = X.p.beard ? 10 + 40 * RN.u() : 1; fitR = { ff: [], done: false, bm, Pf }; ex = 0; st = "fit"; ta = 0; X.step(1); }
  const I = {
    title: "Хувийн хамгаалах хэрэгслийн туршилт: амьсгал хамгаалах маскны нэвтрүүлэлт ба тохирол, хамгаалалтын малгайн цохилт, гутлын хамар, уналтаас хамгаалах бүсний динамик туршилт",
    goal: "Шүүлтүүрт хагас маскны <b>аэрозоль нэвтрүүлэлт, амьсгалын эсэргүүцэл</b>-ийг хэмжиж FFP ангиллыг (EN 149) шалгах, тоон <b>тохирлын туршилт (fit factor)</b> хийх; хамгаалалтын малгайд 5 кг ачааг 1 м-ээс унагаж <b>дамжих хүч</b>-ийг (EN 397, ≤ 5 кН), гутлын хамарт 200 Ж цохилтын дараах <b>үлдэх зай</b>-г (EN ISO 20345) хэмжих; уналтаас хамгаалах системийг 100 кг ачаагаар унагаж <b>зогсоох хүч</b> (≤ 6 кН), шаардлагатай чөлөөт зайг тодорхойлох; хүйтэн (−30 °C) ба хуучирсан хэрэгслийн нөлөөг харьцуулах.",
    kit: ["Шүүлтүүрийн туршилтын стенд (NaCl/парафины аэрозоль үүсгүүр, фотометр, 95 л/мин зарцуулалт, дифманометр)", "Тохирлын тоон хэмжигч (PortaCount) + туршилтын толгой/хүн", "Малгайн цохилтын төхөөрөмж (5 кг хагас бөмбөлөг цохиур, 3 кг шовх цохиур, хүч мэдрэгчтэй толгойн хэв)", "Гутлын хамрын цохилтын төхөөрөмж (20 кг), шавар цилиндр", "Уналтын туршилтын цамхаг (100 кг манекен, хүч мэдрэгч, хурдан суллагч)", "Хөргөх камер −30 °C", "Дээжүүд"],
    theory: "<p><b>Амьсгал хамгаалах (EN 149):</b> нэвтрүүлэлт P = C<sub>доор</sub>/C<sub>дээр</sub>·100 % (95 л/мин): FFP1 ≤ 20 %, FFP2 ≤ 6 %, FFP3 ≤ 1 % (нийт дотогш нэвчилт 22/8/2 %); амьсгал авах эсэргүүцэл (95 л/мин) ≤ 2.1/2.4/3.0 мбар, гаргах ≤ 3.0 мбар; хамгийн их нэвтрэх бөөмсийн хэмжээ (MPPS) ≈ 0.1–0.3 мкм (электрет шүүлтүүр); бохирдол эсэргүүцлийг өсгөнө.</p>" +
      "<p><b>Тохирол:</b> FF = C<sub>орчин</sub>/C<sub>дотор</sub>; хагас маск ≥ 100, бүтэн нүүр ≥ 500–2000; сахал/муу лац → FF 5–30. Олгосон хамгаалалтын коэф. APF: FFP1 4, FFP2 10, FFP3 20 (UK); хамгийн их хэрэглэх концентраци MUC = APF·OEL; өмсөх хугацаатай бодит хамгаалалт: PF<sub>eff</sub> = 1/((t<sub>өмссөн</sub>/T)/APF + (1 − t<sub>өмссөн</sub>/T)).</p>" +
      "<p><b>Малгай (EN 397):</b> цохилт шингээлт — 5 кг цохиур 1.0 м (49 Ж): дамжих хүч ≤ 5.0 кН; цоолт — 3 кг шовх цохиур 1.0 м-ээс толгойн хэвд хүрэхгүй; нэмэлт −20/−30 °C, +150 °C, хажуугийн хэв гажилт, 440 В; ашиглах хугацаа ≈ 3–5 жил (хэт ягаан туяаны хэврэгшил).</p>" +
      "<p><b>Гутал (EN ISO 20345):</b> хамар 200 Ж цохилт (20 кг, 1.02 м) ба 15 кН шахалт — үлдэх зай ≥ 14 мм (42 хэмжээ); цоолтоос хамгаалах ул 1100 Н; гулсалт (SRC), антистатик.</p>" +
      "<p><b>Уналтаас хамгаалах (EN 355/363/364):</b> 100 кг хатуу ачаа, чөлөөт уналт 4 м хүртэл (2 м олс, уналтын коэф. 2): F<sub>max</sub> ≤ 6 кН; шингээгчийн сунал ≤ 1.75 м. Шингээгчгүй: F ≈ m·g·(1 + √(1 + 2·k·h/(m·g))) → 12–20 кН. Чөлөөт зай C = L<sub>олс</sub> + сунал (1.75) + D-цагирагаас хөл (1.5) + нөөц (1.0) ≈ 6.25 м (2 м олс, хөлийн түвшний анкер); FF = h<sub>уналт</sub>/L; савлах уналт v = √(2·g·Δh); энерги E = m·g·h.</p>",
    safety: "Цохилт, уналтын туршилтын бүсэд хүн орохгүй — хаалт, дохио; хурдан суллагчийг алсаас ажиллуулах; аэрозолийн стендийг сорох шүүгээнд; хөргөх камерын хүйтэн гадаргуу; туршсан (гэмтсэн) хэрэгслийг дахин ашиглахгүй, устгах.",
    steps: ["Туршилтын төрөл, дээжийг сонгож урьдчилсан нөхцөл (температур, хуучрал)-д барина", "Маск: аэрозолийн концентрацийг шүүлтүүрийн өмнө/хойно хэмжиж нэвтрүүлэлт, эсэргүүцлийг тодорхойлон тохирлын туршилт хийнэ", "Малгай: цохиурыг 1 м-ээс унагаж дамжих хүчийг бүртгэнэ", "Гутал: 200 Ж цохилтын дараах шаврын цилиндрийн өндрийг хэмжинэ", "Бүс: манекенийг унагаж зогсоох хүч, сунгалтыг хэмжинэ", "Стандартын шаардлагатай харьцуулж дүгнэлт гаргана"],
    params: [
      { k: "tst", n: "Туршилт", opts: Object.entries(PTS), v: "filt" },
      { k: "smp", n: "Маскны дээж", opts: Object.entries(PPS).map(([k, v]) => [k, v.n]), v: "ffp2" },
      { k: "hel", n: "Малгай", opts: Object.entries(PHL).map(([k, v]) => [k, v.n]), v: "new" },
      { k: "shoe", n: "Гутал", opts: Object.entries(PSH).map(([k, v]) => [k, v.n]), v: "s3" },
      { k: "lan", n: "Холбох олс", opts: Object.entries(PLN), v: "abs" },
      { k: "m", n: "Масс", u: "кг", min: 60, max: 140, step: 5, v: 100 },
      { k: "h", n: "Чөлөөт уналтын өндөр", u: "м", min: 0.5, max: 4, step: 0.1, v: 2 },
      { k: "L", n: "Олсны урт", u: "м", min: 1, max: 2, step: 0.1, v: 2 },
      { k: "anc", n: "Анкерын байрлал", opts: [["above", "Толгойноос дээш"], ["dring", "D-цагирагийн түвшинд"], ["feet", "Хөлийн түвшинд"]], v: "dring" },
      { k: "off", n: "Анкерын хажуугийн зөрүү (савлалт)", u: "м", min: 0, max: 3, step: 0.1, v: 0 },
      { k: "clr", n: "Доорх чөлөөт зай", u: "м", min: 2, max: 12, step: 0.25, v: 6 },
      { k: "beard", n: "Сахал (нүүрний үс)", bool: true, v: false },
      { k: "dp", n: "Аэрозолийн бөөмсийн хэмжээ", u: "мкм", min: 0.05, max: 3, step: 0.01, v: 0.3 },
      { k: "Q", n: "Агаарын зарцуулалт", u: "л/мин", min: 30, max: 95, step: 1, v: 95 },
      { k: "Tc", n: "Урьдчилсан нөхцөлийн температур", u: "°C", min: -30, max: 50, step: 1, v: 20 },
    ],
    actions: [{ k: "cond", n: "Дээжийг нөхцөлд барих", icon: "timer" }, { k: "aer", n: "Аэрозоль асааж хэмжих", pri: true, icon: "play" }, { k: "fit", n: "Тохирлын тестийн дасгалууд", icon: "eye" },
      { k: "drop", n: "Цохиур унагах", icon: "zap" }, { k: "clay", n: "Шаврын цилиндр хэмжих", icon: "search" }, { k: "rel", n: "Манекенийг суллах", icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "ver", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, мс", y: "F, кН", type: "line", series: [{ n: "F(t)", c: "#dc2626" }] },
    cols: ["Дээж", "Туршилт", "Хэмжсэн утга", "Стандартын хязгаар", "Дүн"],
    view: { pos: [-0.2, 8.8, 20.5], target: [-0.2, 3.0, -1.2] },
    reset() { st = "idle"; ta = 0; condT = 20; aer = null; drop = null; fall = null; clay = null; fitR = null; list = []; ex = 0; mist.clear(); mist.set(0); fitM.set({}); place(); chartFor(); drawM(); drawBoard(); X.result(null); },
    onParam(k) {
      if (k === "hel") X.setParam("Tc", X.p.hel === "cold" ? -30 : 20);
      if (k === "anc" || k === "L") X.setParam("h", +clamp(+X.p.L + 1.5 - anchA(), 0.5, 4).toFixed(1));
      if (["smp", "dp", "Q"].includes(k)) aer = null; if (["smp", "beard"].includes(k)) fitR = null; if (["hel", "shoe", "tst"].includes(k)) { drop = null; clay = null; }
      if (["lan", "m", "h", "L", "anc", "off"].includes(k)) fall = null;
      if (k === "tst") { st = "idle"; mist.set(0); }
      place(); chartFor(); drawM(); drawBoard();
    },
    onAction(k) {
      if (st !== "idle") { X.note("Туршилт явагдаж байна", true); return; }
      const t = tst();
      if (k === "cond") { condT = +X.p.Tc; X.step(0); X.note(`Дээжийг ${condT} °C-т 4 цаг барьлаа${X.p.hel === "uv" ? " (UV-ээр хуучирсан)" : ""}`); }
      else if (k === "aer") { if (t !== "filt") { X.setParam("tst", "filt"); I.onParam("tst"); } const s = S(), P = pen(+X.p.dp, +X.p.Q, s) * (1 + 0.05 * RN.g()), up = 8 * (1 + 0.03 * RN.g()), n5 = 1 + 0.05 * RN.g();
        aer = { P, R: resist(+X.p.Q, s) * (1 + 0.03 * RN.g()), up, dn: up * P, f: 0.1, Pm: pen(mpps(95), 95, s) * n5, cls: klass(pen(mpps(95), 95, s) * n5, resist(95, s)) }; st = "aer"; ta = 0; mist.set(1); X.step(1); }
      else if (k === "fit") { if (t !== "fit") { X.setParam("tst", "fit"); I.onParam("tst"); } measFit(); }
      else if (k === "drop") { if (!["helm", "pen", "toe"].includes(t)) { X.note("Малгай/цоолт/гутлын туршилтыг сонго", true); return; } if (condT !== +X.p.Tc) X.note(`Анхаар: дээж ${condT} °C-т нөхцөлдсөн (сонгосон ${X.p.Tc} °C) — «Нөхцөлд барих»`, true); runDrop(); }
      else if (k === "clay") { if (t !== "toe" || !drop || drop.k !== "toe") { X.note("Эхлээд гутлын хамарт цохилт өг", true); return; } clay = drop.clay; X.step(3); place(); X.note(`Шаврын цилиндрийн хамгийн бага өндөр ${clay.toFixed(1)} мм — ${clay >= 14 ? "≥ 14 мм ✓" : "< 14 мм ✗"}`, clay < 14); drawBoard(); }
      else if (k === "rel") { if (t !== "fall") { X.setParam("tst", "fall"); I.onParam("tst"); } if (X.p.lan === "srl" && X.p.anc === "feet") X.note("SRL-ийг хөлийн түвшнээс доош анкерлахгүй — зөвхөн толгойноос дээш", true); fall = arrest(); st = "fall"; ta = 0; }
      else if (k === "rec") record();
      else if (k === "ver") verdict();
    },
    tick(dt, t) {
      mist.upd(dt);
      if (st === "aer") { ta += dt; aer.f = clamp(ta / 3, 0.1, 1); if (ta > 4) { st = "idle"; mist.set(0.3); aer.f = 1; chartFor(); drawBoard(); X.note(`P = ${(aer.P * 100).toFixed(2)} % (d = ${X.p.dp} мкм), R = ${aer.R.toFixed(2)} мбар → ${aer.cls}`); } drawM(); }
      if (st === "fit") { ta += dt; const [, mul] = PEX[ex], ph = ta * 3; fitM.set(ex === 2 ? { nk: 0, tw: Math.sin(ph) * 0.5 } : ex === 3 ? { nk: Math.sin(ph) * 0.4 } : ex === 5 ? { tr: 0.9 * Math.abs(Math.sin(ph * 0.5)), hp: [0.3, 0.3] } : { nk: 0.02 * Math.sin(ph * 4) });
        if (ta > 1.5) { const s = S(), lk = s.leak * mul * fitR.bm * (1 + 0.15 * RN.g()); fitR.ff.push(1 / (fitR.Pf + Math.max(1e-4, lk))); ex++; ta = 0; chartFor(); drawBoard();
          if (ex >= PEX.length) { st = "idle"; fitM.set({}); fitR.done = true; fitR.FF = fitR.ff.length / fitR.ff.reduce((a, b) => a + 1 / b, 0); X.note(`Нийт FF = ${fitR.FF.toFixed(0)} → ${fitR.FF >= 100 ? "тэнцсэн" : "тэнцээгүй"}; бодит хамгаалалт ≤ min(FF, APF ${S().apf})`, fitR.FF < 100); drawBoard(); } } }
      if (st === "drop") { ta += dt; const tf = 0.45, f = Math.min(1, ta / tf) ** 2, k = tst();
        if (k === "toe") wedge.position.y = 0.55 + 1.02 * KT * (1 - f) + 0.05; else strk.position.y = 1.42 + 0.4 + KT * (1 - f);
        if (ta > tf && !drop.shown) { drop.shown = true; crack.visible = !!drop.cr && k !== "toe"; X.step(k === "toe" ? 3 : 2); chartFor(); drawBoard();
          X.note(k === "helm" ? `Дамжих хүч F_max = ${drop.Fm.toFixed(2)} кН ${drop.Fm <= 5 ? "≤ 5 кН ✓" : "> 5 кН ✗"}${drop.cr ? "; бүрээс хагарлаа!" : ""}` : k === "pen" ? `Шовх цохиур ${drop.E.toFixed(0)} Ж: нэвтрэлт ${drop.depth.toFixed(0)} мм — толгойн хэвд ${drop.contact ? "ХҮРСЭН ✗" : "хүрээгүй ✓"}` : `F_max ${drop.Fm.toFixed(1)} кН, хамрын хэв гажилт ${(drop.xm * 1000).toFixed(1)} мм — шаврыг хэмж`, k === "helm" ? drop.Fm > 5 || drop.cr : k === "pen" ? drop.contact : false); }
        if (ta > tf + 0.6) { st = "idle"; place(); } }
      if (st === "fall") { ta += dt; const f = fall, Lm = +X.p.L, y0 = AY - Lm + f.h, tf = Math.sqrt(2 * f.h / GR), sl = 0.35, tt = ta * sl;
        let yD, xa = 0; if (tt < tf) yD = y0 - 0.5 * GR * tt * tt; else { const tq = tt - tf, row = f.yt.find((r) => r[0] >= tq) || f.yt[f.yt.length - 1]; yD = AY - Lm - row[1]; xa = row[2]; }
        setDummy(yD, xa); if (tt > tf + 1.2) { st = "idle"; X.step(4); chartFor(); drawBoard(); place();
          X.note(`F_max = ${f.Fm.toFixed(2)} кН (${f.Fm <= 6 ? "≤ 6 ✓" : "> 6 ✗"}), шингээгчийн сунал ${f.xa.toFixed(2)} м${f.xmx && f.xa >= f.xmx - 1e-3 ? " — БҮРЭН ДУУССАН" : ""}, FF ${f.FF.toFixed(2)}, шаардлагатай зай ${f.C.toFixed(2)} м ${f.C <= +X.p.clr ? "≤" : ">"} ${X.p.clr} м`, f.Fm > 6 || f.C > +X.p.clr); } }
      setL(lbl, { filt: aer ? `P ${(aer.P * 100).toFixed(2)} % · R ${aer.R.toFixed(2)} мбар` : "Аэрозолийн стенд", fit: fitR ? `FF ${fitR.ff.length ? fitR.ff[fitR.ff.length - 1].toFixed(0) : "—"} · ${PEX[Math.min(ex, PEX.length - 1)][0]}` : "Тохирлын тест",
        helm: drop && drop.k === "helm" ? `F_max ${drop.Fm.toFixed(2)} кН` : "Малгайн цохилт 49 Ж", pen: drop && drop.k === "pen" ? `${drop.depth.toFixed(0)} мм` : "Цоолт 29 Ж", toe: clay ? `шавар ${clay.toFixed(1)} мм` : "Гутлын хамар 200 Ж", fall: fall ? `F_max ${fall.Fm.toFixed(2)} кН` : "Уналтын цамхаг" }[tst()]);
    },
    read() {
      const s = S(), a = aer, out = [["Дээр / доорх концентраци", a ? `${a.up.toFixed(2)} / ${a.dn.toFixed(4)}` : "—", "мг/м³"], ["Нэвтрүүлэлт P", a ? (a.P * 100).toFixed(2) : "—", "%"], ["Хүрсэн анги", a ? a.cls : "—"],
        ["Амьсгалын эсэргүүцэл", a ? a.R.toFixed(2) : resist(+X.p.Q, s).toFixed(2), "мбар"], ["Тохирлын коэф. (дасгал / нийт)", fitR ? `${fitR.ff.map((v) => v.toFixed(0)).join(", ") || "—"} / ${fitR.done ? fitR.FF.toFixed(0) : "—"}` : "—"],
        ["APF · MUC (кварц, OEL 0.1)", `${s.apf} · ${(s.apf * 0.1).toFixed(1)} мг/м³`], ["PF_eff (90 % өмсөлт)", (1 / (0.9 / s.apf + 0.1)).toFixed(1)],
        ["Дамжих хүч (малгай)", drop && drop.k === "helm" ? drop.Fm.toFixed(2) : "—", "кН"], ["Цоолтод хүрсэн эсэх", drop && drop.k === "pen" ? (drop.contact ? "тийм" : "үгүй") : "—"], ["Хамрын үлдэх зай", clay ? clay.toFixed(1) : "—", "мм"],
        ["Зогсоох хүч", fall ? fall.Fm.toFixed(2) : "—", "кН"], ["Шингээгчийн сунал", fall ? fall.xa.toFixed(2) : "—", "м"], ["Шаардлагатай зай", fall ? fall.C.toFixed(2) : "—", "м"], ["Уналтын коэф. FF", (+X.p.h / +X.p.L).toFixed(2)]];
      const pf = { filt: a ? (a.cls !== "ангилалд хүрэхгүй" ? "EN 149 " + a.cls : "тэнцээгүй") : "—", fit: fitR && fitR.done ? (fitR.FF >= 100 ? "тэнцсэн" : "тэнцээгүй") : "—", helm: drop && drop.k === "helm" ? (drop.Fm <= 5 && !drop.cr ? "EN 397 тэнцсэн" : "тэнцээгүй") : "—",
        pen: drop && drop.k === "pen" ? (drop.contact ? "тэнцээгүй" : "тэнцсэн") : "—", toe: clay ? (clay >= 14 ? "EN ISO 20345 тэнцсэн" : "тэнцээгүй") : "—", fall: fall ? (fall.Fm <= 6 && fall.C <= +X.p.clr ? "EN 355 тэнцсэн" : "тэнцээгүй") : "—" }[tst()];
      out.push(["Дүн (EN)", pf]); return out;
    },
    busy: () => st !== "idle",
    snap: () => ({ list, condT }),
    load(s) { if (!s) return; list = Array.isArray(s.list) ? s.list.filter((r) => r && typeof r.sh === "string") : []; condT = Number.isFinite(+s.condT) ? +s.condT : 20; },
    dispose() { st = "idle"; },
  };
  return I;
};

/* ======================= risk — Эрсдэлийн үнэлгээ, ослын симуляци ======================= */
// Аюул: id, нэр, үр дагавар, шинжээчийн L, C, зохистой шатлал (0 устгах … 4 ХХХ), арга хэмжээ, байрлал, нууцлаг байдал s (0 илэрхий → 1 нарийн), халуун цэгийн радиус
const RK_LVL = ["Устгах", "Орлуулах", "Инженерийн", "Захиргааны", "ХХХ"];
const RK_SC = {
  pit: { n: "Ил уурхайн ачилтын мөргөцөг (экскаватор, самосвал, хөнгөн тэрэг)", hz: [
    ["lv", "Хөнгөн тэрэг самосвалын сохор бүсэд зогссон", "Самосвал дайрч бутлах — амь нас", 4, 5, 2, "Ойртолт мэдрэгч + автомат тоормос; хөнгөн тэрэг 50 м-ээс ойртохгүй", [-2.6, 0.4, 0.2], 0.2, 0.9],
    ["berm", "Ирмэгийн далан намхан (дугуйн өндрийн ½-аас бага)", "Машин ирмэгээс унах", 3, 5, 2, "Даланг дугуйн өндрийн ½-аас багагүй болгож сэргээх", [4.2, 0.1, 3.0], 0.5, 0.8],
    ["rock", "Уулын хананд сул чулуу", "Чулуу унаж хүн, техник цохих", 3, 4, 2, "Хана цэвэрлэх (scaling), барьцааны тор, хаалтын бүс", [2.2, 2.4, -2.9], 0.4, 0.8],
    ["cable", "Экскаваторын кабель замыг хамгаалалтгүй хөндлөн гарсан", "Кабель дайрагдаж цахилгаанд цохиулах", 3, 5, 2, "Кабелийн гүүр/хоолой, тэмдэг; дайрах хориг", [3.2, 0.1, 0.4], 0.5, 0.6],
    ["tray", "Өргөгдсөн тэвшний доор тулгуургүй засварчин", "Тэвш унаж бутлах", 3, 5, 2, "Механик тулгуур (prop) + LOTO", [5.4, 0.6, -1.7], 0.3, 0.8],
    ["chock", "Дугуйн шаантаг урвуу тавигдсан", "Машин өөрөө гулсаж хөдлөх", 2, 4, 3, "Шаантгийн зөв байрлал, шалгах хуудас", [6.55, 0.15, -1.0], 0.85, 0.35],
    ["tag", "Галын хорны шалгалтын хаягийн хугацаа дууссан", "Гал гарахад унтраагч ажиллахгүй", 2, 3, 3, "Сар бүрийн шалгалтын хуваарь, хаяг шинэчлэх", [4.3, 0.5, -0.9], 0.9, 0.35],
    ["edge", "Задгай цооног, хашаагүй ирмэг", "Хүн унах", 2, 5, 2, "Цооногийг таглах, хашлага, тэмдэг", [6.6, 0.1, 2.3], 0.5, 0.5],
    ["ice", "Налуу замд мөс", "Машин гулсаж мөргөлдөх", 3, 4, 2, "Элс цацах, замын засвар, хурдны хязгаар", [-0.2, 0.05, 2.2], 0.6, 0.7],
    ["blast", "Тэсэлгээний хориотой бүсэд хүн", "Тэсэлгээний чулуу цохих", 2, 5, 3, "Харуул, хаалтын цэг, хүн тоолох журам", [-1.2, 0.4, -2.4], 0.6, 0.6],
    ["dust", "Ус цацаагүй, тоостой зам", "Харагдац муудах, уушгины өвчин", 4, 3, 2, "Ус цацах машин, тоос дарагч бодис", [0.8, 0.5, 1.3], 0.5, 0.7],
    ["noise", "Экскаваторын дэргэд чихэвчгүй ажилчин", "Сонсгол алдагдах", 4, 2, 4, "Чихэвч, бүсийн тэмдэг; хүнийг бүсээс гаргах", [-4.3, 0.3, -2.3], 0.55, 0.45],
    ["fat", "Шөнийн 12 цагийн ээлжийн ядарсан жолооч", "Унтаж мөргөлдөх", 3, 5, 3, "Ядаргааны мониторинг, ээлжийн хуваарь", [2.05, 1.25, 0.55], 0.8, 0.35],
    ["bolt", "Эргэлдэх хэсгийн хамгаалалтын боолт дутуу", "Хамгаалалт мулталж орооцолдох", 2, 4, 2, "Хамгаалалтыг бүрэн бэхлэх, үзлэгийн хуудас", [-5.3, 0.9, -0.85], 0.9, 0.35],
  ], decoy: [[-6.6, 0.3, 2.3], [0.6, 0.3, -2.2], [7.0, 0.4, 0.6]] },
  shop: { n: "Засварын цех", hz: [
    ["tray", "Өргөгдсөн тэвшний доор тулгуургүй засварчин", "Тэвш унаж бутлах", 3, 5, 2, "Механик тулгуур (prop) + LOTO", [-0.2, 0.6, -0.9], 0.3, 0.8],
    ["panel", "Засвартай самбарт тусгаарлах цоож (LOTO) байхгүй", "Цахилгаанд цохиулах", 3, 5, 2, "LOTO цоож, хаяг, тэг энерги шалгах", [3.2, 1.5, -3.0], 0.5, 0.5],
    ["grind", "Хамгаалалтгүй зүлгүүрийн диск", "Диск хагарч шархдах", 3, 3, 2, "Хамгаалалтын бүрхүүл суурилуулах", [-5.0, 1.1, -2.0], 0.4, 0.45],
    ["gas", "Хийн баллон гинжээр бэхлээгүй", "Баллон унаж хавхлага тасрах", 2, 4, 2, "Гинж, тавиур; баллоныг тусгай байранд", [-6.8, 0.6, 1.5], 0.5, 0.55],
    ["ladder", "Хашлагагүй өндөрт, гэмтэлтэй шат", "Өндрөөс унах", 3, 4, 2, "Ажлын тавцан, хашлага; уналт зогсоох бүс", [5.6, 1.2, -2.3], 0.4, 0.7],
    ["fork", "Ачигч ба явган хүний зам тусгаарлаагүй", "Ачигч дайрах", 3, 5, 2, "Хашлагатай явган зам, хурд хязгаарлах", [4.6, 0.6, 1.6], 0.5, 0.7],
    ["weld", "Гагнуурын хаалт, агааржуулалтгүй", "Нүд түлэгдэх, утаа", 3, 2, 2, "Гагнуурын хаалт, утаа сорогч", [-2.6, 0.6, 2.0], 0.5, 0.6],
    ["oil", "Шалан дээр асгарсан тос", "Хальтирч унах", 4, 2, 3, "Шингээгчээр цэвэрлэх, гоожилтыг засах", [1.4, 0.05, 1.9], 0.6, 0.55],
    ["ext", "Галын хорны хугацаа дууссан", "Гал гарахад унтраагч ажиллахгүй", 2, 3, 3, "Сар бүрийн шалгалтын хуваарь", [-7.2, 0.5, -2.6], 0.85, 0.35],
    ["chock", "Дугуйн шаантаг урвуу тавигдсан", "Машин өөрөө гулсаж хөдлөх", 2, 4, 3, "Шаантгийн зөв байрлал, шалгах хуудас", [1.0, 0.15, -0.15], 0.85, 0.3],
  ], decoy: [[-4.0, 0.4, 0.3], [6.8, 0.4, -0.3], [-0.4, 0.5, 2.8]] },
  conv: { n: "Конвейерийн дамжуулах цэг", hz: [
    ["nip", "Сүүлний бөмбөрийн хавчих цэг хамгаалалтгүй", "Гар, хувцас орооцолдох", 3, 5, 2, "Бүрэн хаалт (guard), блокировк", [-6.9, 1.1, 0.0], 0.4, 0.6],
    ["pull", "Яаралтай зогсоох олс тасарсан", "Осолд туузыг зогсоож чадахгүй", 2, 5, 2, "Олсыг сэргээж долоо хоног бүр турших", [1.2, 1.5, 0.75], 0.7, 0.45],
    ["clean", "Ажиллаж буй туузны доор асгаралт цэвэрлэж байна", "Тууз, бул руу татагдах", 4, 5, 2, "Туузыг зогсоож LOTO хийсний дараа цэвэрлэх; асгаралтын хаалт", [-2.0, 0.4, -0.4], 0.3, 0.8],
    ["dust", "Шилжүүлэх цэгийн тоос", "Цахиурын тоосжилт", 4, 3, 2, "Битүүмжлэл, тоос сорогч", [5.6, 1.8, 0.0], 0.4, 0.8],
    ["noise", "Дуу чимээ 92 дБ(A), чихэвчгүй", "Сонсгол алдагдах", 4, 2, 4, "Дуу намсгах, чихэвч", [4.2, 0.6, 1.6], 0.6, 0.45],
    ["rail", "Явган замын хашлага дутуу", "Унах", 2, 4, 2, "Хашлага суурилуулах", [-4.4, 0.8, 1.5], 0.6, 0.55],
    ["cross", "Туузыг гүүргүй давж гарч байна", "Тууз руу унах, орооцолдох", 3, 5, 2, "Гүүр, гарцын хориг", [2.6, 1.3, 0.0], 0.4, 0.6],
    ["cable", "Шалан дээрх кабель гэмтсэн", "Цахилгаанд цохиулах", 2, 5, 2, "Кабелийг өлгүүрт гаргах, солих", [-0.4, 0.05, 2.4], 0.7, 0.5],
    ["loto", "Шилжүүлэгч дээр цоожгүй засвар", "Гэнэт асаж орооцолдох", 3, 5, 2, "LOTO цоож, тэг энерги шалгах", [-7.4, 0.9, 1.8], 0.5, 0.5],
    ["fire", "Туузны доор тос, хог хуримтлагдсан", "Туузны гал", 2, 4, 3, "Цэвэрлэгээний хуваарь, галын мэдрэгч", [4.0, 0.1, -0.2], 0.7, 0.5],
  ], decoy: [[-5.6, 0.4, -2.4], [0.0, 0.4, -2.6], [6.8, 0.4, 2.2]] },
  ug: { n: "Далд уурхайн мөргөцөг", hz: [
    ["roof", "Бэхэлгээгүй таазны сул чулуу", "Чулуу нурж дарагдах", 4, 5, 2, "Анкер, тор; бэхлэгдээгүй таазны доор орохгүй", [-5.6, 2.9, 0.0], 0.4, 0.8],
    ["scale", "Тэсэлгээний дараа цэвэрлэгээ хийгдээгүй мөргөцөг", "Сул чулуу унах", 3, 5, 3, "Цэвэрлэгээний журам, механик цэвэрлэгч", [-7.3, 1.6, 0.8], 0.5, 0.6],
    ["vent", "Агааржуулалтын хоолой мөргөцгөөс хол", "Хий, тоос хуримтлагдах", 3, 4, 2, "Хоолойг мөргөцгөөс ≤ 10 м болгох", [-2.6, 2.3, -2.0], 0.6, 0.5],
    ["lhd", "Ачигч (LHD) ба явган хүн нэг замд", "Дайрагдах", 3, 5, 2, "Ойртолт мэдрэгч, явган хүний хоргодох зай", [1.0, 0.6, -1.0], 0.3, 0.8],
    ["cable", "Гэмтсэн кабель усанд хэвтэж байна", "Цахилгаанд цохиулах", 2, 5, 2, "Кабелийг өлгүүрт гаргах, солих", [3.6, 0.05, 2.2], 0.6, 0.55],
    ["gas", "Хийн мэдрэгчийн калибровкийн хугацаа хэтэрсэн", "Хий илрэхгүй — хордох, тэсрэх", 2, 5, 3, "Калибровкийн хуваарь, «bump» тест", [-1.4, 1.4, 2.6], 0.85, 0.4],
    ["refuge", "Аврах өрөөний чиглэлийн тэмдэг байхгүй", "Ослын үед зугтаж чадахгүй", 2, 4, 3, "Гэрэлтдэг тэмдэг, сургалт", [5.4, 1.6, -2.6], 0.8, 0.5],
    ["water", "Шалан дээр ус, шавар", "Хальтирч унах", 3, 2, 3, "Ус шавхах, замын засвар", [2.8, 0.05, 1.2], 0.5, 0.6],
    ["mesh", "Хамгаалалтын тор урагдсан", "Жижиг чулуу унах", 3, 4, 2, "Торыг солих, нэмэлт анкер", [-3.8, 2.9, 1.2], 0.7, 0.5],
    ["expl", "Тэсрэх бодисыг кабельд ойр хадгалсан", "Санамсаргүй тэсрэлт", 2, 5, 3, "Тусгай агуулах, хамгаалалтын зай", [-5.2, 0.5, 2.2], 0.6, 0.5],
  ], decoy: [[6.6, 0.5, 1.4], [-0.2, 0.5, -2.6], [4.2, 2.2, 0.0]] },
};
// Оройн үйл явдал: аюулууд (хувь, хамаарах саад), 7 саадын нэр, хор хөнгөрүүлэх саад, P(амь|оройн), P(хөдөлмөрийн чадвар алдах|оройн), өртөх хүн
const RK_TOP = {
  truck: { n: "Самосвал хөнгөн тэрэгтэй мөргөлдөх", th: [["Хөнгөн тэрэг сохор бүсэд орох", 0.6, [1, 2, 3, 4, 5]], ["Жолоочийн анхаарал сарних, ядаргаа", 0.25, [1, 4, 5, 7]], ["Харагдац муу (тоос, шөнө)", 0.15, [2, 3, 4, 5]]],
    b: ["Хөдөлгөөний удирдлагын төлөвлөгөө", "Радиогоор баталгаажуулах холбоо", "Далан, тусгаарласан зам", "Ойртолт мэдрэгч", "Автомат тоормос", "Туг, гэрэлт хантааз", "Ядаргааны менежмент"], mit: [6], pF: 0.15, pL: 0.35, exp: 25 },
  conv: { n: "Конвейерт орооцолдох", th: [["Ажиллаж буй туузны дор цэвэрлэх", 0.5, [1, 2, 3, 5]], ["Хамгаалалтгүй хавчих цэгт хүрэх", 0.3, [1, 3, 4, 5]], ["Туузыг давж гарах", 0.2, [1, 2, 3, 7]]],
    b: ["Ажлын зөвшөөрөл, журам", "Харилцаа, асаахын өмнөх дохио", "Хаалт (guard)", "Хамгаалалтын мэдрэгч", "Блокировк, яаралтай олс", "Нягт хувцас, ХХХ", "Ядаргааны менежмент"], mit: [5, 6], pF: 0.2, pL: 0.6, exp: 12 },
  fall: { n: "Мөрнөөс / өндрөөс унах", th: [["Ирмэг рүү ухрах", 0.4, [1, 2, 3, 4]], ["Гэмтэлтэй шат, тавцан", 0.35, [1, 3, 7]], ["Мөс, гулгаа", 0.25, [1, 3, 4]]],
    b: ["Өндрийн ажлын зөвшөөрөл", "Ажиглагч, харилцаа", "Хашлага, тавцан", "Ирмэгийн дохиолол", "Уналт зогсоох бүс (анкер)", "Аврах төлөвлөгөө, тор", "Ядаргааны менежмент"], mit: [5, 6], pF: 0.25, pL: 0.6, exp: 30 },
  elec: { n: "Цахилгаанд цохиулах", th: [["Тусгаарлаагүй тоноглолд засвар", 0.5, [1, 2, 3, 4]], ["Гэмтсэн кабель", 0.35, [1, 3, 4]], ["Буруу шилжүүлэлт", 0.15, [1, 2, 7]]],
    b: ["LOTO журам", "Баталгаажуулах холбоо", "Тусгаарлагч, хашаа", "Хүчдэл илрүүлэгч", "RCD / газардуулгын хамгаалалт", "Диэлектрик ХХХ", "Ядаргааны менежмент"], mit: [5, 6], pF: 0.3, pL: 0.5, exp: 15 },
};
const RK_B0 = [[true, 0.3], [true, 0.2], [false, 0.005], [false, 0.05], [false, 0.02], [true, 0.3], [false, 0.3]];
const RK_SHY = 730; // ээлж / жил (өдөрт 2 ээлж)

OH.risk = (X) => {
  /* ---- эрсдэлийн ангилал ---- */
  const m4 = () => X.p.mat === "4";
  const sc4 = (v) => Math.ceil(v * 4 / 5);
  const rv = (L, C) => m4() ? sc4(L) * sc4(C) : L * C;
  const rcls = (L, C) => { const R = rv(L, C); if (m4()) return R <= 3 ? 0 : R <= 6 ? 1 : R <= 9 ? 2 : 3; return R <= 4 ? 0 : R <= 9 ? 1 : R <= 16 ? 2 : 3; };
  const RCN = ["Бага", "Дунд", "Өндөр", "Онц өндөр"], RCC = ["#16a34a", "#facc15", "#f97316", "#dc2626"];
  const SC = () => RK_SC[X.p.scene] || RK_SC.pit, TOP = () => RK_TOP[X.p.top] || RK_TOP.truck;

  /* ---- 3D: орчин бүрийг нэг удаа барьж, харагдацыг сэлгэнэ ---- */
  const S = {};
  const put = (g, m, x, y, z, ry) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; g.add(m); return m; };
  function truck(c = "#f59e0b") {
    const g = new T.Group();
    put(g, X.box(3.0, 0.35, 1.2, "#374151", { m: 0.4 }), 0, 0.5, 0);
    [-1.05, 1.0].forEach((x) => [-0.66, 0.66].forEach((z) => { const w = X.cyl(0.42, 0.42, 0.36, "#111827", { r: 0.9, seg: 18 }); w.rotation.x = Math.PI / 2; put(g, w, x, 0.42, z); }));
    put(g, X.box(0.32, 0.62, 1.3, "#1f2937", { m: 0.5 }), 1.42, 0.5, 0);
    const cab = put(g, X.rbox(0.62, 0.5, 0.62, 0.06, c, { r: 0.5 }), 1.1, 0.95, 0.38);
    put(g, X.box(0.5, 0.25, 0.02, "#7dd3fc", { r: 0.1, m: 0.3 }), 1.12, 1.15, 0.7);
    const tp = new T.Group(); tp.position.set(-1.45, 0.88, 0); g.add(tp);
    const tray = X.box(2.55, 0.62, 1.55, c, { r: 0.55 }); tray.position.set(1.28, 0, 0); tp.add(tray);
    put(tp, X.box(0.3, 0.12, 1.6, c), 2.55, 0.62, 0);
    return { g, tp, cab };
  }
  function lv() { const g = new T.Group(); put(g, X.rbox(1.4, 0.32, 0.55, 0.06, "#f8fafc"), 0, 0.14, 0); put(g, X.rbox(0.7, 0.26, 0.52, 0.06, "#e2e8f0"), 0.18, 0.46, 0); [-0.45, 0.45].forEach((x) => [-0.28, 0.28].forEach((z) => { const w = X.cyl(0.14, 0.14, 0.1, "#111827", { seg: 14 }); w.rotation.x = Math.PI / 2; put(g, w, x, 0.14, z); }));
    put(g, X.cyl(0.012, 0.012, 1.5, "#94a3b8"), -0.6, 0.45, 0.2); const fl = X.box(0.26, 0.16, 0.01, "#ef4444", { e: "#ef4444", ei: 0.3 }); put(g, fl, -0.47, 1.8, 0.2); return g; }
  function person(c, o = {}) { const M = man(X, Object.assign({ k: 0.26, shirt: c || "#f97316", pants: "#1e3a5f" }, o)); return M; }
  function ext(g, x, y, z) { const e = X.cyl(0.07, 0.07, 0.34, "#dc2626", { r: 0.4 }); put(g, e, x, y, z); put(g, X.cyl(0.025, 0.025, 0.06, "#111827"), x, y + 0.34, z); return e; }
  function rocks(g, n, cx, cy, cz, sp, c = "#78716c", seed = 7) { const R = rng(seed); for (let i = 0; i < n; i++) { const r = X.sphere(0.08 + R.u() * 0.12, c, { seg: 7 }); r.scale.set(1, 0.7 + R.u() * 0.5, 1.1); put(g, r, cx + (R.u() - 0.5) * sp, cy + (R.u() - 0.5) * sp * 0.4, cz + (R.u() - 0.5) * 0.2); } }

  // --- ил уурхай ---
  S.pit = (() => {
    const g = new T.Group(), o = { g };
    put(g, X.box(15.6, 0.04, 6.8, "#a8a29e", { r: 1 }), 0, 0, 0);
    const wall = X.box(15.6, 3.2, 1.2, "#8b6b4a", { r: 1 }); wall.rotation.x = -0.25; put(g, wall, 0, 0, -3.5);
    rocks(g, 9, 2.2, 2.3, -2.95, 1.6, "#6b5b4b", 11);
    [-7.8, -3.9, 0, 3.9].forEach((x, i) => { const h = i === 2 ? 0.1 : 0.26; const b = X.box(i === 2 ? 3.9 : 3.9, h, 0.5, "#9a8b7a", { r: 1 }); put(g, b, x + 1.95, 0, 3.05); });
    // экскаватор
    const sh = new T.Group(); put(g, sh, -5.8, 0, -1.2, 0.5);
    [-0.6, 0.6].forEach((z) => put(sh, X.rbox(2.4, 0.4, 0.45, 0.12, "#1f2937"), 0, 0, z));
    put(sh, X.box(1.8, 1.1, 1.6, "#facc15", { r: 0.5 }), -0.1, 0.42, 0); put(sh, X.box(0.6, 0.55, 0.7, "#facc15"), 0.55, 1.5, 0.45);
    const boom = X.box(2.6, 0.22, 0.3, "#eab308"); boom.rotation.z = 0.75; put(sh, boom, 1.5, 1.9, 0);
    put(sh, X.rbox(0.8, 0.7, 0.9, 0.1, "#a16207"), 2.5, 2.4, 0); put(sh, X.box(0.5, 0.4, 0.04, "#64748b", { m: 0.6 }), 0.3, 0.7, 0.82);
    // самосвал (замын дагуу ухарч ачилтад орно), хөнгөн тэрэг сохор бүсэд
    o.tr = truck(); put(g, o.tr.g, 1.0, 0, 0.2);
    o.lv = lv(); put(g, o.lv, -2.6, 0, 0.2);
    const bz = new T.Mesh(new T.PlaneGeometry(2.6, 1.9), basic(X, { c: "#ef4444", op: 0.22 })); bz.rotation.x = -Math.PI / 2; put(g, bz, -1.8, 0.03, 0.2); o.bz = bz;
    X.tag(bz, "Самосвалын сохор бүс (жолоочид харагдахгүй)");
    // засварын самосвал — тэвш өргөгдсөн, доор нь засварчин
    o.mt = truck("#fbbf24"); put(g, o.mt.g, 5.4, 0, -1.7, Math.PI); o.mt.tp.rotation.z = 0.55;
    const fit = person("#0ea5e9"); fit.set({ tr: 0.5, hp: [0.9, 0.9], kn: [1.5, 1.5], sh: [1.2, 1.2], el: [0.6, 0.6] }); put(g, fit.g, 5.2, 0, -1.2, 0.4);
    const ck = X.box(0.18, 0.16, 0.3, "#facc15"); ck.rotation.z = 0.6; put(g, ck, 6.55, 0, -1.05); ext(g, 4.3, 0.3, -0.9);
    // кабель зам хөндлөн
    put(g, X.tube([[-5.6, 0.05, -1.6], [-2, 0.05, -1.8], [2.4, 0.05, -1.5], [3.2, 0.05, 0.4], [3.5, 0.05, 2.7]], 0.05, "#111827"), 0, 0, 0);
    const hole = X.cyl(0.25, 0.25, 0.02, "#0c0a09", { r: 1 }); put(g, hole, 6.6, 0.01, 2.3);
    const ice = new T.Mesh(new T.CircleGeometry(0.9, 24), own(X, "#bae6fd", { r: 0.05, m: 0.2 })); ice.rotation.x = -Math.PI / 2; ice.scale.set(1.6, 1, 1); put(g, ice, -0.2, 0.025, 2.2);
    [[-2.2, -2.0], [-0.3, -2.0], [-2.2, -2.9], [-0.3, -2.9]].forEach(([x, z]) => put(g, X.cyl(0.0, 0.09, 0.35, "#dc2626"), x, 0, z));
    for (let i = 0; i < 6; i++) put(g, X.cyl(0.05, 0.05, 0.02, "#44403c"), -1.9 + (i % 3) * 0.6, 0.01, -2.2 - (i >> 1 & 1) * 0.5);
    const bp = person("#f97316"); put(g, bp.g, -1.2, 0, -2.4, 0.3);
    const np = person("#22c55e", { helmetC: "#ffffff" }); put(g, np.g, -4.3, 0, -2.3, 1.2);
    o.dust = puffs(X, g, 90, { c: "#d6c7a8", op: 0.35, size: 0.18, life: 3, src: [0.8, 0.3, 1.3], box: [3, 0.2, 0.8], vel: [0.2, 0.25, 0], spread: 0.15, max: 25 }); o.dust.set(0.8);
    o.view = { pos: [0.6, 7.6, 12.6], target: [0, 0.8, -0.2] };
    return o;
  })();
  // --- засварын цех ---
  S.shop = (() => {
    const g = new T.Group(), o = { g };
    put(g, X.box(15.6, 0.04, 6.8, "#cbd5e1", { r: 0.9 }), 0, 0, 0); put(g, X.box(15.6, 3.6, 0.2, "#e2e8f0"), 0, 0, -3.4);
    [-2, 2].forEach((x) => put(g, X.box(0.08, 0.01, 6.6, "#facc15"), x * 1.7, 0.03, 0));
    const t = truck("#f59e0b"); put(g, t.g, 0.6, 0, -0.9); t.tp.rotation.z = 0.55; const ft = person("#0ea5e9"); ft.set({ tr: 0.5, hp: [0.9, 0.9], kn: [1.5, 1.5], sh: [1.2, 1.2] }); put(g, ft.g, -0.2, 0, -0.5, 0.3);
    const ck = X.box(0.18, 0.16, 0.3, "#facc15"); ck.rotation.z = 0.6; put(g, ck, 1.0, 0, -0.15);
    const pnl = X.box(0.9, 1.2, 0.2, "#64748b", { m: 0.4 }); put(g, pnl, 3.2, 0.9, -3.2); const dr = X.box(0.9, 1.2, 0.03, "#94a3b8"); dr.rotation.y = -1.2; put(g, dr, 3.75, 0.9, -2.95);
    put(g, X.box(1.4, 0.9, 0.7, "#475569"), -5.0, 0, -2.0); const disc = X.cyl(0.22, 0.22, 0.04, "#9ca3af", { m: 0.7 }); disc.rotation.x = Math.PI / 2; put(g, disc, -5.0, 1.15, -1.85);
    [-0.25, 0, 0.25].forEach((dx, i) => { const c = X.cyl(0.11, 0.11, 1.1, ["#16a34a", "#2563eb", "#111827"][i]); c.rotation.z = i === 2 ? 0.25 : 0; put(g, c, -6.8 + dx, 0, 1.5); });
    const lad = new T.Group(); put(g, lad, 5.6, 0, -2.4); [-0.25, 0.25].forEach((x) => { const r = X.box(0.05, 2.6, 0.05, "#a3a3a3"); r.rotation.x = 0.2; put(lad, r, x, 0, 0); }); for (let i = 1; i < 6; i++) if (i !== 3) put(lad, X.box(0.5, 0.04, 0.05, "#a3a3a3"), 0, i * 0.42, i * 0.08);
    const lp = person("#f97316"); put(g, lp.g, 5.6, 1.6, -2.1);
    const fk = new T.Group(); put(g, fk, 4.6, 0, 1.6, Math.PI); put(fk, X.rbox(1.2, 0.6, 0.8, 0.08, "#f59e0b"), 0, 0.2, 0); put(fk, X.box(0.1, 1.8, 0.7, "#334155"), -0.7, 0, 0); put(fk, X.box(0.7, 0.05, 0.1, "#334155"), -1.05, 0.1, 0.22); put(fk, X.box(0.7, 0.05, 0.1, "#334155"), -1.05, 0.1, -0.22);
    const wp = person("#64748b"); wp.set({ tr: 0.4, kn: [0.9, 0.9], hp: [0.6, 0.6] }); put(g, wp.g, -2.6, 0, 2.0, 2.5);
    o.spark = puffs(X, g, 50, { c: "#fde047", op: 0.9, add: true, size: 0.03, life: 0.5, src: [-2.4, 0.6, 1.8], box: [0.05, 0.05, 0.05], vel: [0, 0.6, 0], spread: 1.2, max: 60, buoy: -2 }); o.spark.set(1);
    const oil = new T.Mesh(new T.CircleGeometry(0.55, 20), own(X, "#1c1917", { r: 0.05 })); oil.rotation.x = -Math.PI / 2; put(g, oil, 1.4, 0.025, 1.9);
    ext(g, -7.2, 0, -2.6); put(g, X.box(1.2, 0.8, 0.6, "#0f766e"), -4.0, 0, 0.3); put(g, X.box(0.8, 0.8, 0.8, "#475569"), 6.8, 0, -0.3);
    o.view = { pos: [0.4, 7.2, 12.4], target: [0, 1.0, -0.4] };
    return o;
  })();
  // --- конвейер ---
  S.conv = (() => {
    const g = new T.Group(), o = { g };
    put(g, X.box(15.6, 0.04, 6.8, "#a1a1aa", { r: 1 }), 0, 0, 0);
    for (let x = -6.5; x <= 5.5; x += 1.5) [-0.55, 0.55].forEach((z) => put(g, X.box(0.08, 1.0, 0.08, "#475569", { m: 0.5 }), x, 0, z));
    put(g, X.box(13, 0.08, 1.0, "#1f2937", { r: 0.9 }), -0.5, 1.02, 0); o.belt = put(g, X.box(13, 0.04, 0.9, "#111827"), -0.5, 1.1, 0);
    [-7.0, 6.0].forEach((x) => { const p = X.cyl(0.25, 0.25, 1.0, "#9ca3af", { m: 0.6 }); p.rotation.x = Math.PI / 2; put(g, p, x, 1.05, 0); });
    put(g, X.box(1.4, 2.4, 1.4, "#64748b", { m: 0.3 }), 6.4, 0, 0); put(g, X.box(1.0, 0.6, 1.0, "#94a3b8"), 6.4, 2.4, 0);
    for (let x = -6; x <= 5; x += 0.8) { const a = X.sphere(0.12, "#78716c", { seg: 6 }); put(g, a, x + 0.3, 1.18, (x * 7 % 3 - 1) * 0.12); }
    put(g, X.box(13, 0.05, 0.9, "#71717a"), -0.5, 0.0, 1.55); for (let x = -1; x <= 6; x += 1.4) put(g, X.box(0.05, 1.0, 0.05, "#facc15"), x, 0, 2.0); put(g, X.box(7, 0.05, 0.05, "#facc15"), 2.5, 1.0, 2.0);
    put(g, X.tube([[-7, 1.5, 0.7], [-2, 1.5, 0.72], [0.9, 1.45, 0.74]], 0.012, "#ef4444"), 0, 0, 0); put(g, X.tube([[1.5, 1.45, 0.74], [5.5, 1.5, 0.7]], 0.012, "#ef4444"), 0, 0, 0);
    const pile = X.sphere(0.5, "#78716c", { seg: 10 }); pile.scale.set(1.4, 0.4, 0.8); put(g, pile, -2.0, 0.05, -0.2);
    const cp = person("#f97316"); cp.set({ tr: 0.9, hp: [1.2, 1.2], kn: [1.8, 1.8], sh: [1.4, 1.4] }); put(g, cp.g, -2.0, 0, -1.0, 0);
    const xp = person("#22c55e"); xp.set({ hp: [0.9, 0], kn: [0.6, 0] }); put(g, xp.g, 2.6, 1.12, 0.0, Math.PI / 2);
    put(g, X.box(0.5, 0.8, 0.3, "#334155"), -7.4, 0.5, 1.8); const np = person("#64748b"); put(g, np.g, 4.2, 0, 1.6, 2.8);
    put(g, X.tube([[-3, 0.04, 2.6], [-0.4, 0.04, 2.4], [2, 0.04, 2.8]], 0.04, "#111827"), 0, 0, 0);
    rocks(g, 6, 4.0, 0.1, -0.2, 1.2, "#3f3f46", 5);
    o.dust = puffs(X, g, 90, { c: "#d6d3d1", op: 0.4, size: 0.2, life: 2.5, src: [5.6, 1.8, 0], box: [0.6, 0.4, 0.8], vel: [-0.3, 0.3, 0], spread: 0.2, max: 30 }); o.dust.set(1);
    o.view = { pos: [0.0, 6.4, 11.8], target: [0, 1.1, 0] };
    return o;
  })();
  // --- далд уурхай ---
  S.ug = (() => {
    const g = new T.Group(), o = { g };
    put(g, X.box(15.6, 0.04, 6.4, "#57534e", { r: 1 }), 0, 0, 0);
    const shell = new T.Mesh(new T.CylinderGeometry(3.2, 3.2, 15.6, 28, 1, true, 0, Math.PI), own(X, "#6b5b4b", { r: 1, op: 0.42, side: true })); shell.rotation.z = Math.PI / 2; put(g, shell, 0, 0, 0);
    put(g, X.box(0.3, 3.2, 6.2, "#5b4a3a", { r: 1 }), -7.7, 0, 0);
    rocks(g, 7, -5.6, 2.9, 0, 1.4, "#57534e", 3); rocks(g, 6, -7.3, 1.6, 0.8, 1.0, "#57534e", 9);
    const duct = X.cyl(0.28, 0.28, 8, "#f59e0b", { r: 0.8 }); duct.rotation.z = Math.PI / 2; put(g, duct, 1.4, 2.3, -2.0);
    const lhd = new T.Group(); put(g, lhd, 2.0, 0, 0.8, Math.PI); put(lhd, X.rbox(2.6, 0.7, 1.2, 0.1, "#facc15"), 0, 0.3, 0); put(lhd, X.box(1.0, 0.6, 1.4, "#a16207"), -1.6, 0.25, 0); [-0.8, 0.8].forEach((x) => [-0.62, 0.62].forEach((z) => { const w = X.cyl(0.32, 0.32, 0.26, "#111827", { seg: 16 }); w.rotation.x = Math.PI / 2; put(lhd, w, x, 0.32, z); }));
    const pp = person("#f97316"); put(g, pp.g, 1.0, 0, -1.0, 0.4);
    const pw = new T.Mesh(new T.CircleGeometry(0.9, 22), own(X, "#334155", { r: 0.05, m: 0.3 })); pw.rotation.x = -Math.PI / 2; pw.scale.set(1.5, 1, 1); put(g, pw, 2.9, 0.025, 1.4);
    put(g, X.tube([[0, 0.04, 2.4], [3.6, 0.04, 2.1], [7.5, 0.04, 2.4]], 0.04, "#111827"), 0, 0, 0);
    put(g, X.box(0.3, 0.4, 0.12, "#e2e8f0"), -1.4, 1.2, 2.65); put(g, X.box(0.6, 0.5, 0.5, "#b91c1c"), -5.2, 0, 2.2);
    const mesh = new T.Mesh(new T.PlaneGeometry(3, 1.5, 12, 6), new T.MeshBasicMaterial({ color: X.col("#d4d4d8"), wireframe: true })); mesh.rotation.x = Math.PI / 2; put(g, mesh, -3.8, 3.1, 0.6);
    for (let i = 0; i < 5; i++) put(g, X.cyl(0.03, 0.03, 0.3, "#9ca3af"), -6.5 + i * 1.5, 2.9, -0.6 + (i % 2) * 1.2);
    const lamp = new T.PointLight(X.col("#fde68a"), 1.0, 14, 2); lamp.position.set(-2, 2.6, 0); g.add(lamp);
    o.view = { pos: [1.0, 5.6, 12.6], target: [-0.8, 1.2, 0] };
    return o;
  })();
  Object.values(S).forEach((s) => X.add(s.g));

  // халуун цэгүүд (товшиж аюулыг бүртгэнэ); аюул бус «хуурмаг» цэгүүд
  const hsM = basic(X, { c: "#ffffff", op: 0.01 }), ringM = basic(X, { c: "#dc2626", op: 0.9, side: true }), missM = basic(X, { c: "#f59e0b", op: 0.9, side: true }), okM = basic(X, { c: "#16a34a", op: 0.9, side: true });
  const HS = {};
  Object.entries(RK_SC).forEach(([sk, sd]) => {
    HS[sk] = [];
    sd.hz.forEach((h, i) => { const m = new T.Mesh(new T.SphereGeometry(h[9], 12, 8), hsM); m.position.set(...h[7]); S[sk].g.add(m); X.tag(m, "Шалгах цэг", () => pick(sk, i));
      const r = new T.Mesh(new T.RingGeometry(0.28, 0.36, 28), ringM); r.rotation.x = -Math.PI / 2; r.position.set(h[7][0], Math.max(0.06, h[7][1] - h[9] * 0.6), h[7][2]); r.visible = false; S[sk].g.add(r);
      const lb = X.label(String(i + 1), [h[7][0], h[7][1] + 0.5, h[7][2]]); lb.show(false); HS[sk].push({ m, r, lb }); });
    sd.decoy.forEach((p) => { const m = new T.Mesh(new T.SphereGeometry(0.4, 10, 8), hsM); m.position.set(...p); S[sk].g.add(m); X.tag(m, "Шалгах цэг", () => decoy(sk)); });
  });
  // самбарууд: 5 × 5 матриц (тавиур дээр), эрвээхэй диаграм (ханан дэлгэц)
  const mb = board(X, 2.4, 2.4, { y: 0.5, px: 640 }); X.add(mb.g, -6.4, 0, 2.6, 0.5);
  const bb = board(X, 5.2, 2.4, { y: 3.4, px: 1024 }); X.add(bb.g, 1.2, 0, -3.9);
  const ov = X.overlay({ title: "Эрсдэлийн матриц", w: 320, h: 320, hidden: true });

  /* ---- төлөв ---- */
  let found = new Set(), rate = {}, ctl = {}, cur = -1, fp = 0, revealed = false, mc = null, mcRes = null, rp = null, why = null, bt0 = null, active = [];
  const R = rng(4242);
  function pickActive() { const sd = SC(), n = Math.min(+X.p.nh, sd.hz.length), Rr = rng(97 + Object.keys(RK_SC).indexOf(X.p.scene) * 13 + n), idx = sd.hz.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Rr.u() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } active = idx.slice(0, n).sort((a, b) => a - b); }
  const H = (i) => SC().hz[i];
  function layout() {
    Object.entries(S).forEach(([k, s]) => (s.g.visible = k === X.p.scene));
    Object.entries(HS).forEach(([sk, arr]) => arr.forEach((o, i) => { const on = sk === X.p.scene; const f = on && found.has(i), miss = on && revealed && active.includes(i) && !found.has(i);
      o.r.visible = f || miss; o.r.material = miss ? missM : ctl[i] ? okM : ringM; o.lb.show(f || miss); o.m.visible = on; }));
  }
  function pick(sk, i) {
    if (sk !== X.p.scene) return;
    if (!active.includes(i)) return decoy(sk);
    if (found.has(i)) { cur = i; X.note(`№${i + 1}: ${H(i)[1]} — сонгогдлоо`); X.setParam("L", rate[i]?.L ?? 3); X.setParam("C", rate[i]?.C ?? 3); drawAll(); return; }
    found.add(i); cur = i; X.step(0); X.note(`⚠️ Аюул №${i + 1}: ${H(i)[1]}`); layout(); drawAll(); X.sync();
  }
  function decoy() { fp++; X.note("Энэ цэгт аюул илрээгүй — хэвийн (хуурамч дохиолол +1)", true); }
  function inspect() { // шалгалтын алхалт: илэрхий аюулыг илүү магадлалтай илрүүлнэ
    const left = active.filter((i) => !found.has(i)); if (!left.length) return X.note("Бүх аюулыг илрүүлсэн байна");
    let got = null; for (const i of left) { if (R.u() < 1 - 0.75 * H(i)[8]) { got = i; break; } }
    if (got == null) { X.note("Энэ тойрогт шинэ аюул анзаарсангүй — нарийн цэгүүдийг товшиж шалгана уу"); return; }
    const h = H(got); X.look([h[7][0], h[7][1], h[7][2]], 9); pick(X.p.scene, got);
  }
  function reveal() { revealed = true; layout(); const miss = active.filter((i) => !found.has(i)); X.result(`Илрүүлсэн <b>${found.size}/${active.length}</b>, хуурамч дохиолол ${fp}. Алдсан: ${miss.length ? miss.map((i) => `№${i + 1} ${H(i)[1]}`).join("; ") : "байхгүй"}. Нарийн аюулууд (урвуу шаантаг, хугацаа дууссан хаяг, дутуу боолт) ихэвчлэн алдагддаг — шалгах хуудас ашиглана.`); drawAll(); }
  function rateCur() {
    if (cur < 0 || !found.has(cur)) return X.note("Эхлээд илрүүлсэн аюулаа товшиж сонгоно уу", true);
    const h = H(cur), L = +X.p.L, C = +X.p.C, ok = Math.abs(L - h[3]) <= 1 && Math.abs(C - h[4]) <= 1; rate[cur] = { L, C, ok }; X.step(1);
    X.note(`№${cur + 1}: L ${L} × C ${C} = ${rv(L, C)} (${RCN[rcls(L, C)]}) · шинжээч ${h[3]} × ${h[4]} — ${ok ? "±1 ангилалд нийцэв ✓" : "зөрүү их ✗"}`, !ok); ov.show(true); drawAll(); X.sync();
  }
  function applyCtl() {
    if (cur < 0 || !found.has(cur)) return X.note("Эхлээд аюулаа сонгоно уу", true);
    const h = H(cur), r = rate[cur] || { L: h[3], C: h[4] }, lv = +X.p.ctl; let L = r.L, C = r.C;
    if (lv === 0) { L = 1; C = 1; } else if (lv === 1) { L = Math.max(1, L - 1); C = Math.max(1, C - 1); } else if (lv === 2) L = Math.max(1, L - 2); else if (lv === 3) L = Math.max(1, L - 1); else C = Math.max(1, C - 1);
    ctl[cur] = { lv, L, C }; X.step(2);
    X.row([h[1], h[2], String(r.L), String(r.C), `${rv(r.L, r.C)} ${RCN[rcls(r.L, r.C)]}`, `${RK_LVL[lv]}: ${lv === h[5] ? h[6] : lv < h[5] ? "илүү үр дүнтэй шийдэл" : h[6] + " (зөвлөмж: " + RK_LVL[h[5]] + ")"}`, lv === 0 ? "—" : String(L), lv === 0 ? "—" : String(C), lv === 0 ? "арилсан" : `${rv(L, C)} ${RCN[rcls(L, C)]}`]);
    X.note(lv === 4 ? "ХХХ нь зөвхөн үр дагаврыг бууруулна — шатлалын хамгийн сул арга" : `${RK_LVL[lv]} арга хэмжээ: үлдэгдэл эрсдэл ${lv === 0 ? "0" : rv(L, C)}`, lv === 4); layout(); drawAll(); X.sync();
  }
  /* ---- эрвээхэй: аналитик тооцоо ---- */
  const bOn = (k, ov2) => ov2 && ov2[k] != null ? ov2[k] !== false : !!X.p["b" + k];
  const bP = (k, ov2) => ov2 && typeof ov2[k] === "number" ? ov2[k] : clamp(+X.p["p" + k], 1e-4, 1);
  function bt(ov2) {
    const tp = TOP(), f0 = +X.p.fth; let fTop = 0; const per = [];
    tp.th.forEach(([n, sh, bs]) => { let q = 1; bs.forEach((k) => { if (!tp.mit.includes(k) && bOn(k, ov2)) q *= bP(k, ov2); }); per.push([n, f0 * sh, q, f0 * sh * q]); fTop += f0 * sh * q; });
    let qm = 1; tp.mit.forEach((k) => { if (bOn(k, ov2)) qm *= bP(k, ov2); });
    const fF = fTop * tp.pF * qm, fL = fTop * (tp.pL + tp.pF * (1 - qm)), IR = fF / tp.exp;
    return { fTop, fF, fL, IR, per, qm };
  }
  function ranking() { const b = bt(); return [1, 2, 3, 4, 5, 6, 7].map((k) => { const on = bOn(k), raw = on ? bt({ [k]: false }).fF / Math.max(b.fF, 1e-30) : b.fF / Math.max(fOn(k), 1e-30); return { k, on, raw }; }); }
  function fOn(k) { const ov2 = {}; ov2[k] = bP(k); const tp = TOP(), f0 = +X.p.fth; let fTop = 0; tp.th.forEach(([, sh, bs]) => { let q = 1; bs.forEach((j) => { if (tp.mit.includes(j)) return; if (j === k || bOn(j)) q *= bP(j); }); fTop += f0 * sh * q; }); let qm = 1; tp.mit.forEach((j) => { if (j === k || bOn(j)) qm *= bP(j); }); return fTop * tp.pF * qm; }
  const tol = (IR) => IR > 1e-3 ? ["тэвчишгүй", "#dc2626"] : IR > 1e-6 ? ["ALARP — бууруулах шаардлагатай", "#f59e0b"] : ["өргөн хүрээнд хүлээн зөвшөөрөгдөх", "#16a34a"];
  function quant() {
    const b = bt(), tp = TOP(); bt0 = bt0 || b; X.step(3);
    const cfg = [["Саадгүй", { 1: false, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false }], ["Журам + радио", { 1: true, 2: true, 3: false, 4: false, 5: false, 6: false, 7: false }], ["Одоогийн", null], ["+ Тусгаарлалт", { 3: true }], ["+ Мэдрэгч, тоормос", { 4: true, 5: true }], ["Бүгд", { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true }]];
    const pts = cfg.map(([n, o], i) => { const ov2 = o ? Object.assign({}, o) : null; if (ov2 && (n.startsWith("+"))) { [1, 2, 3, 4, 5, 6, 7].forEach((k) => { if (ov2[k] == null) ov2[k] = !!X.p["b" + k]; }); } return [i + 1, bt(ov2), n]; });
    X.chartCfg({ x: "Саадын тохиргоо (1 саадгүй · 2 журам+радио · 3 одоогийн · 4 +тусгаарлалт · 5 +мэдрэгч · 6 бүгд)", y: "Давтамж, 1/жил (лог)", type: "both", logy: true, fit: false, xr: [0.5, 6.5], yr: null, series: [{ n: "Оройн үйл явдал f_top", c: "#2563eb" }, { n: "Амь эрсдэх f_F", c: "#dc2626" }, { n: "Хувь хүний эрсдэл IR", c: "#7c3aed" }], lines: [{ y: 1e-3, n: "IR тэвчишгүй 10⁻³", c: "#dc2626" }, { y: 1e-6, n: "IR хүлээн зөвшөөрөгдөх 10⁻⁶", c: "#16a34a" }] });
    X.plotSet(0, pts.map(([x, r]) => [x, Math.max(r.fTop, 1e-9)])); X.plotSet(1, pts.map(([x, r]) => [x, Math.max(r.fF, 1e-9)])); X.plotSet(2, pts.map(([x, r]) => [x, Math.max(r.IR, 1e-9)]));
    const rk = ranking().filter((r) => r.on).sort((a, b2) => b2.raw - a.raw);
    X.result(`«${tp.n}»: f<sub>top</sub> = Σ f<sub>аюул</sub>·Π PFD = <b>${sci(b.fTop, 2)}/жил</b>; амь эрсдэх <b>${sci(b.fF, 2)}/жил</b>, ХЧА-тай гэмтэл ${sci(b.fL, 2)}/жил. Хувь хүний эрсдэл IR = ${sci(b.IR, 2)}/жил (${tp.exp} хүн) — <b>${tol(b.IR)[0]}</b>. Эгзэгтэй саад (арилгавал эрсдэл хэд дахин өсөх): ${rk.slice(0, 3).map((r) => `${tp.b[r.k - 1]} ×${nf(r.raw, 1)}`).join(", ") || "идэвхтэй саад алга"}.`);
    drawAll(); X.sync();
  }
  /* ---- Монте-Карло (ээлжээр, хэсэгчлэн) ---- */
  function mcStart() { const N = Math.round(+X.p.nsim); const b = bt(); mc = { N, i: 0, top: 0, fat: 0, inj: 0, yr: [], cy: 0, R: rng(1000 + N % 977), b }; mcRes = null; X.step(4); X.note(`Монте-Карло: ${N.toLocaleString("en-US")} ээлж (${(N / RK_SHY).toFixed(0)} жил)…`); }
  function mcRun(nmax) {
    const tp = TOP(), lam = +X.p.fth / RK_SHY, Rr = mc.R, thr = tp.th.map(([, sh, bs]) => [sh, bs.filter((k) => !tp.mit.includes(k) && bOn(k)).map(bP)]), mit = tp.mit.filter((k) => bOn(k)).map(bP);
    const end = Math.min(mc.N, mc.i + nmax);
    for (; mc.i < end; mc.i++) {
      const d = poisson(Rr, lam);
      for (let j = 0; j < d; j++) { let u = Rr.u(), t = 0; while (t < thr.length - 1 && u > thr[t][0]) { u -= thr[t][0]; t++; }
        let fail = true; for (const p of thr[t][1]) if (Rr.u() >= p) { fail = false; break; }
        if (!fail) continue; mc.top++; mc.cy++; let mf = true; for (const p of mit) if (Rr.u() >= p) { mf = false; break; }
        if (mf && Rr.u() < tp.pF) mc.fat++; else if (Rr.u() < tp.pL + tp.pF) mc.inj++; }
      if ((mc.i + 1) % RK_SHY === 0) { mc.yr.push(mc.cy); mc.cy = 0; }
    }
    if (mc.i >= mc.N) mcDone();
  }
  function mcDone() {
    const yrs = mc.N / RK_SHY, b = mc.b, fT = mc.top / yrs, sd = Math.sqrt(Math.max(mc.top, 1)) / yrs; mcRes = { yrs, fT, sd, top: mc.top, fat: mc.fat, inj: mc.inj, aT: b.fTop, aF: b.fF };
    const lamY = b.fTop, hist = {}; mc.yr.forEach((k) => (hist[k] = (hist[k] || 0) + 1)); const kmax = Math.max(4, ...mc.yr, Math.ceil(lamY + 4 * Math.sqrt(lamY + 1)));
    { X.chartCfg({ x: "Жилд гарсан оройн үйл явдлын тоо k", y: "Жилийн тоо", type: "both", logy: false, fit: false, xr: [-0.5, Math.min(kmax, 60) + 0.5], yr: null, series: [{ n: "Симуляц", c: "#2563eb" }, { n: "Пуассон e^(−λ)λᵏ/k!", c: "#dc2626" }], lines: [] });
      const ny = mc.yr.length, pts = [], pp = []; let lp = -lamY; for (let k = 0; k <= Math.min(kmax, 60); k++) { if (k > 0) lp += Math.log(lamY) - Math.log(k); pts.push([k, hist[k] || 0]); pp.push([k, +(ny * Math.exp(lp)).toFixed(2)]); }
      X.plotSet(0, pts); X.plotSet(1, pp); }
    const z0 = Math.exp(-lamY);
    X.result(`Монте-Карло ${Math.round(yrs).toLocaleString("en-US")} жил: оройн үйл явдал ${mc.top} → <b>${sci(fT, 2)} ± ${sci(sd, 1)}/жил</b> (аналитик ${sci(b.fTop, 2)}); амь эрсдэх ${mc.fat} (аналитик ${sci(b.fF * yrs, 2)}), гэмтэл ${mc.inj}. Ослын жилгүй байх магадлал P(0) = e<sup>−λ</sup> = <b>${(z0 * 100).toFixed(1)} %</b> — «осолгүй жил» нь саад найдвартай гэсэн баталгаа биш.${mc.top < 10 ? " Цөөн тохиолдол — ховор үйл явдлын санамсаргүй хэлбэлзэл их, N-г өсгөнө үү." : ""}`);
    X.row(["Монте-Карло", TOP().n, "—", "—", `f ${sci(fT, 2)}/жил`, `${Math.round(yrs)} жил`, "—", "—", `аналитик ${sci(b.fTop, 2)}`]);
    mc = null; drawAll(); X.sync();
  }
  /* ---- ослын дахин тоглуулалт ---- */
  function replay() {
    if (X.p.scene !== "pit") { X.setParam("scene", "pit"); layout(); }
    X.setParam("top", "truck"); const sep = !!X.p.b3, det = !!X.p.b4 && !!X.p.b5;
    rp = { t: 0, sep, det, stopX: det ? 1.0 - 0.9 : null, done: false };
    S.pit.lv.visible = !sep; S.pit.lv.scale.set(1, 1, 1); S.pit.lv.rotation.z = 0; S.pit.tr.g.position.x = 1.0; X.view([-0.8, 5.2, 7.6], [-1.6, 0.6, 0.2]);
    X.note(sep ? "Тусгаарласан зам: хөнгөн тэрэг тусгай зогсоолд — сохор бүс хоосон" : det ? "Радио холбоо алгасагдсан, гэвч ойртолт мэдрэгч + автомат тоормос идэвхтэй" : "Радио холбоо алгасагдсан, ойртолт мэдрэгч унтраалттай — самосвал ухарч байна…", !sep && !det);
    X.step(5);
  }
  function rpTick(dt) {
    const tr = S.pit.tr.g, L = S.pit.lv; rp.t += dt; const x0 = 1.0, v = 0.45;
    let x = x0 - Math.max(0, rp.t - 0.6) * v;
    if (rp.det && x <= x0 - 0.75) { x = x0 - 0.75; if (!rp.done) { rp.done = "stop"; } }
    if (!rp.det && !rp.sep && x <= x0 - 1.4) { const pen = (x0 - 1.4) - x; L.scale.y = Math.max(0.35, 1 - pen * 1.2); L.position.x = -2.6 - pen * 0.5; if (pen > 0.6) { x = x0 - 2.0; if (!rp.done) rp.done = "crash"; } }
    if (rp.sep && x <= x0 - 2.0) { x = x0 - 2.0; if (!rp.done) rp.done = "safe"; }
    tr.position.x = x; S.pit.bz.position.x = x - 2.8; S.pit.bz.material.opacity = 0.22 + 0.15 * Math.sin(rp.t * 8);
    if (rp.done && !rp.fin) { rp.fin = true; const m = { stop: "Мэдрэгч хөнгөн тэргийг 4 м-т илрүүлж автомат тоормос самосвалыг зогсоов — осол зайлсхийгдэв (ойртолт — бүртгэнэ).", crash: "Самосвал хөнгөн тэргийг дайрч бутлав. Оройн үйл явдал → үр дагавар: амь эрсдэх магадлалтай.", safe: "Сохор бүсэд хүн, тэрэг байхгүй — ухралт аюулгүй дуусав." }[rp.done];
      X.result(`<b>Дахин тоглуулалт:</b> ${m} «5 яагаад» шинжилгээг ажиллуулна уу.`); X.note(m, rp.done === "crash"); X.sync(); }
  }
  function fiveWhy() {
    const out = rp?.done || (X.p.b4 && X.p.b5 ? "stop" : "crash"), tp = RK_TOP.truck;
    const W = out === "crash" ? ["Яагаад хөнгөн тэрэг бутарсан бэ? — Самосвал ухрахдаа түүнийг хараагүй.", "Яагаад хараагүй вэ? — Тэрэг жолоочийн сохор бүсэд (≈ 50 м) зогссон.", "Яагаад тэнд зогссон бэ? — Радиогоор «орж байна» гэж баталгаажуулалгүй, ачилтын цэгт ойртсон.", "Яагаад баталгаажуулаагүй вэ? — Журам байгаа ч хяналтгүй, ээлжийн шилжилтэд хурдалсан.", "Яагаад инженерийн саад байгаагүй вэ? — Ойртолт мэдрэгч унтраалттай, автомат тоормосгүй — <b>үндсэн шалтгаан: эгзэгтэй саадын гүйцэтгэлийн стандарт, баталгаажуулалт байхгүй</b>."]
      : ["Яагаад ойртолт гарсан бэ? — Тэрэг сохор бүсэд орсон.", "Яагаад орсон бэ? — Радио холбоо алгасагдсан.", "Яагаад осол болоогүй вэ? — Ойртолт мэдрэгч + автомат тоормос ажилласан.", "Юуг сайжруулах вэ? — Ойртолтыг бүртгэж журмын сахилгыг сайжруулах.", "Үндсэн шалтгаан — захиргааны саад сул; инженерийн саадаар нөхөгдсөн."];
    why = W; W.forEach((w, i) => X.row([`Яагаад ${i + 1}`, w.replace(/<[^>]+>/g, ""), "—", "—", "—", "—", "—", "—", "—"]));
    const icam = [["Саад (байхгүй/алдагдсан)", [3, 4, 5].filter((k) => !X.p["b" + k]).map((k) => tp.b[k - 1]).join(", ") || "—"], ["Хувь хүн/багийн үйлдэл", "Радио баталгаажуулалт алгассан"], ["Ажил/орчны нөхцөл", "Тоос, шөнийн ээлж, сохор бүс"], ["Байгууллагын хүчин зүйл", X.p.b7 ? "Ядаргааны менежменттэй" : "Ядаргааны менежментгүй, эгзэгтэй саадын баталгаажуулалт хийгддэггүй"]];
    X.result(`<b>5 яагаад:</b><br>${W.map((w, i) => `${i + 1}. ${w}`).join("<br>")}<br><b>ICAM:</b> ${icam.map(([a, b]) => `${a}: ${b}`).join("; ")}.`); X.step(5); X.sync();
  }
  function wh(k) { const a = k + 1, b = 1 - 1 / (9 * a) + 1.96 / (3 * Math.sqrt(a)); const lo = k === 0 ? 0 : k * (1 - 1 / (9 * k) - 1.96 / (3 * Math.sqrt(k))) ** 3; return [Math.max(0, lo), a * b ** 3]; }
  function stats() {
    const hrs = +X.p.N * +X.p.hrs, lti = +X.p.lti, tri = lti + +X.p.mti, ltifr = lti * 1e6 / hrs, trifr = tri * 1e6 / hrs, sr = +X.p.days * 1e6 / hrs, [lo, hi] = wh(lti), b = bt();
    X.step(5);
    X.row(["Статистик", `${(hrs / 1e6).toFixed(2)} сая хүн-цаг`, String(lti), String(tri), `LTIFR ${ltifr.toFixed(2)}`, `TRIFR ${trifr.toFixed(2)}`, `SR ${sr.toFixed(0)}`, "—", `95 % LTIFR ${(lo * 1e6 / hrs).toFixed(2)}–${(hi * 1e6 / hrs).toFixed(2)}`]);
    X.result(`Ажилласан ${(hrs / 1e6).toFixed(2)} сая хүн-цаг: <b>LTIFR = ${lti}·10⁶/${hrs.toLocaleString("en-US")} = ${ltifr.toFixed(2)}</b> (Пуассоны 95 %: ${(lo * 1e6 / hrs).toFixed(2)}–${(hi * 1e6 / hrs).toFixed(2)}), <b>TRIFR = ${trifr.toFixed(2)}</b>, хүнд байдлын түвшин SR = ${sr.toFixed(0)} алдсан өдөр/сая цаг. Загварын амь эрсдэх давтамж ${sci(b.fF, 2)}/жил → ${(b.fF / +X.p.N * 1e5).toFixed(2)} / 100 000 ажилтан. Бёрдийн пирамид 1 : 10 : 30 : 600 — ${lti} ХЧА-д ≈ ${lti * 60} ойртолт байх ёстой; бүртгэл цөөн бол мэдээлэх соёлыг шалгана (тэргүүлэх үзүүлэлт).`); X.sync();
  }
  /* ---- зураг: матриц, эрвээхэй ---- */
  function drawMat(c, W, H2) {
    const n = m4() ? 4 : 5, pad = 34, cs = (Math.min(W, H2) - pad - 10) / n;
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H2);
    for (let l = 1; l <= n; l++) for (let k = 1; k <= n; k++) { const Lr = m4() ? l * 5 / 4 : l, Cr = m4() ? k * 5 / 4 : k, cl = rcls(Math.round(Lr), Math.round(Cr)); c.fillStyle = RCC[cl]; c.globalAlpha = 0.55; c.fillRect(pad + (k - 1) * cs, 6 + (n - l) * cs, cs - 2, cs - 2); c.globalAlpha = 1; txt(c, String(l * k), pad + (k - 0.5) * cs, 6 + (n - l + 0.5) * cs, { f: F(cs * 0.22, 700), a: "center", c: "#334155" }); }
    for (let i = 1; i <= n; i++) { txt(c, String(i), pad - 12, 6 + (n - i + 0.5) * cs, { f: F(14, 700), a: "center", c: "#475569" }); txt(c, String(i), pad + (i - 0.5) * cs, 6 + n * cs + 12, { f: F(14, 700), a: "center", c: "#475569" }); }
    txt(c, "L", 8, 14, { f: F(15, 800) }); txt(c, "C →", W - 34, H2 - 10, { f: F(15, 800) });
    const P = (L, C, j) => { const l = m4() ? sc4(L) : L, k = m4() ? sc4(C) : C, o = ((j * 37) % 7 - 3) * cs * 0.07; return [pad + (k - 0.5) * cs + o, 6 + (n - l + 0.5) * cs - o]; };
    Object.entries(rate).forEach(([i, r]) => { i = +i; const [x, y] = P(r.L, r.C, i), q = ctl[i];
      if (q && q.lv > 0) { const [x2, y2] = P(q.L, q.C, i); c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); const a = Math.atan2(y2 - y, x2 - x); c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 9 * Math.cos(a - 0.4), y2 - 9 * Math.sin(a - 0.4)); c.lineTo(x2 - 9 * Math.cos(a + 0.4), y2 - 9 * Math.sin(a + 0.4)); c.fill(); c.beginPath(); c.arc(x2, y2, 9, 0, TAU); c.fillStyle = "#16a34a"; c.fill(); txt(c, String(i + 1), x2, y2, { f: F(11, 800), a: "center", c: "#fff" }); }
      c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fillStyle = i === cur ? "#1d4ed8" : "#0f172a"; c.fill(); txt(c, String(i + 1), x, y, { f: F(12, 800), a: "center", c: "#fff" }); });
  }
  function drawBow(c, W, H2) {
    const tp = TOP(), b = bt(); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H2);
    txt(c, `Эрвээхэй диаграм — ${tp.n}`, 20, 30, { f: F(30, 800), c: "#f8fafc" }); txt(c, `f_top ${sci(b.fTop, 2)}/жил · амь ${sci(b.fF, 2)}/жил · IR ${sci(b.IR, 2)}`, W - 20, 30, { f: F(24, 700), c: tol(b.IR)[1], a: "right" });
    const cx = W / 2, cy = H2 / 2 + 20;
    c.beginPath(); c.arc(cx, cy, 70, 0, TAU); c.fillStyle = "#b91c1c"; c.fill(); txt(c, "Оройн", cx, cy - 14, { f: F(22, 800), c: "#fff", a: "center" }); txt(c, "үйл явдал", cx, cy + 14, { f: F(22, 800), c: "#fff", a: "center" });
    tp.th.forEach(([n, sh, bs], i) => { const y = 120 + i * ((H2 - 160) / Math.max(1, tp.th.length - 1)); c.strokeStyle = "#64748b"; c.lineWidth = 3; c.beginPath(); c.moveTo(190, y); c.lineTo(cx - 70, cy); c.stroke();
      c.fillStyle = "#1e293b"; rr(c, 10, y - 26, 180, 52, 8); c.fill(); txt(c, n.length > 18 ? n.slice(0, 18) + "…" : n, 18, y - 8, { f: F(16, 700), c: "#e2e8f0" }); txt(c, `${(sh * 100).toFixed(0)} % · ${sci(+X.p.fth * sh, 1)}/жил`, 18, y + 12, { f: F(14, 600), c: "#94a3b8" });
      bs.filter((k) => !tp.mit.includes(k)).forEach((k, j, arr) => { const t2 = (j + 1) / (arr.length + 1), x = lerp(190, cx - 70, t2), yy = lerp(y, cy, t2), on = bOn(k); c.fillStyle = on ? (bP(k) <= 0.01 ? "#16a34a" : bP(k) <= 0.1 ? "#65a30d" : "#ca8a04") : "#475569"; c.fillRect(x - 8, yy - 26, 16, 52); if (!on) { c.strokeStyle = "#ef4444"; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 10, yy - 26); c.lineTo(x + 10, yy + 26); c.stroke(); } txt(c, String(k), x, yy - 34, { f: F(15, 800), c: "#f8fafc", a: "center" }); }); });
    const cons = [["Амь эрсдэх", tp.pF, "#dc2626"], ["ХЧА-тай гэмтэл", tp.pL, "#f97316"], ["Эд хөрөнгө, ойртолт", 1 - tp.pF - tp.pL, "#facc15"]];
    cons.forEach(([n, p, col], i) => { const y = 120 + i * ((H2 - 160) / 2); c.strokeStyle = "#64748b"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 70, cy); c.lineTo(W - 190, y); c.stroke(); c.fillStyle = col; rr(c, W - 190, y - 24, 180, 48, 8); c.fill(); txt(c, n, W - 182, y - 6, { f: F(16, 800), c: "#0f172a" }); txt(c, `p ${p.toFixed(2)}`, W - 182, y + 13, { f: F(14, 700), c: "#1f2937" });
      if (i === 0) tp.mit.forEach((k, j) => { const t2 = (j + 1) / (tp.mit.length + 1), x = lerp(cx + 70, W - 190, t2), yy = lerp(cy, y, t2), on = bOn(k); c.fillStyle = on ? "#2563eb" : "#475569"; c.fillRect(x - 8, yy - 24, 16, 48); txt(c, String(k), x, yy - 32, { f: F(15, 800), c: "#f8fafc", a: "center" }); }); });
    tp.b.forEach((n, i) => txt(c, `${i + 1} ${n}${bOn(i + 1) ? ` (PFD ${sci(bP(i + 1), 1)})` : " — байхгүй"}`, 20 + (i % 4) * (W - 40) / 4, H2 - 44 + (i >> 2) * 22, { f: F(14, 600), c: bOn(i + 1) ? "#cbd5e1" : "#64748b" }));
  }
  function drawAll() { mb.scr.set((c, W, H2) => drawMat(c, W, H2)); bb.scr.set((c, W, H2) => drawBow(c, W, H2)); const c = ov.ctx; c.clearRect(0, 0, ov.W, ov.H); drawMat(c, ov.W, ov.H); }

  const bpar = []; RK_B0.forEach(([on, p], i) => { bpar.push({ k: "b" + (i + 1), n: `Саад ${i + 1}: ${RK_TOP.truck.b[i]}`, bool: true, v: on }); bpar.push({ k: "p" + (i + 1), n: `PFD ${i + 1}`, min: 0.001, max: 1, step: 0.001, v: p }); });
  const I = {
    title: "Эрсдэлийн үнэлгээ, ослын симуляци: аюулыг илрүүлэх, 5 × 5 матриц, хяналтын шатлал, эрвээхэй (bow-tie) ба алдааны мод, ослын магадлалын загварчлал",
    goal: "Уурхайн ажлын байрны 3D орчинд нуугдсан <b>аюулуудыг илрүүлж</b> магадлал × үр дагаврын <b>5 × 5 матриц</b>-аар эрсдэлийн түвшинг тогтоон <b>хяналтын арга хэмжээний шатлал</b>-аар (устгах → орлуулах → инженерийн → захиргааны → ХХХ) үлдэгдэл эрсдэлийг бууруулах; «автосамосвал хөнгөн тэрэгтэй мөргөлдөх» оройн үйл явдалд <b>эрвээхэй диаграмм, алдааны/үйл явдлын мод</b> байгуулж саадуудын найдваргүйн магадлалаар давтамжийг тоон үнэлэх; Монте-Карло симуляциар саад арилгахын нөлөөг харж, ослыг дахин тоглуулан үндсэн шалтгааныг (5 яагаад, ICAM) шинжлэх; LTIFR зэрэг үзүүлэлтийг тооцоолох.",
    kit: ["Эрсдэлийн үнэлгээний маягт (JSA/JHA), 5 × 5 матрицын хүснэгт, аюулын бүртгэл", "Эрвээхэй диаграммын программ", "Ослын бүртгэл, ажилласан хүн-цагийн мэдээ", "Ойртолт мэдрэх систем, радио холбоо, хамгаалалтын далан, тэмдэг, тусгаарлах цоож (LOTO)-ны загвар", "Ослын судалгааны иж бүрдэл (гэрэл зураг, хэмжих тууз, ярилцлагын хуудас)"],
    theory: "<p><b>Эрсдэл R = L × C</b> (тус бүр 1–5): 1–4 бага, 5–9 дунд, 10–16 өндөр, 17–25 онц өндөр (дунд хэсэг — ALARP бүс, дээд — тэвчишгүй). Магадлал (жилд): 5 бараг тодорхой (&gt; 1), 4 магадлалтай (10⁻¹–1), 3 боломжтой (10⁻²–10⁻¹), 2 магадлал багатай (10⁻³–10⁻²), 1 ховор (&lt; 10⁻³). Үр дагавар: 1 анхны тусламж … 3 хөдөлмөрийн чадвар алдсан гэмтэл (ХЧА) … 5 амь эрсдэх / олон хүн.</p>" +
      "<p><b>Хяналтын шатлал</b> (эрсдэл бууруулах жишиг үр нөлөө): устгах 100 %, орлуулах ~90 %, инженерийн 70–90 %, захиргааны 10–50 %, ХХХ 5–20 % (зөвхөн үр дагаврыг бууруулна).</p>" +
      "<p><b>Эрвээхэй (bow-tie):</b> аюулын эх үүсвэр → урьдчилан сэргийлэх саад → оройн үйл явдал (хяналт алдагдах) → хор хөнгөрүүлэх саад → үр дагавар; саадыг сулруулах хүчин зүйл; эгзэгтэй хяналт — гүйцэтгэлийн стандарт ба баталгаажуулалттай. Тоон үнэлгээ: f = f<sub>аюул</sub>·Π PFD<sub>i</sub> (шаардлагаар ажиллахгүй байх магадлал: журам 0.1–0.5, дохиолол + оператор 0.1, ойртолт мэдрэгч + автомат тоормос 0.01–0.05, физик тусгаарлалт 0.001–0.01); LOPA. Алдааны мод: P<sub>AND</sub> = Π p<sub>i</sub>, P<sub>OR</sub> = 1 − Π(1 − p<sub>i</sub>) (ховор үйл явдалд ≈ Σp), хамгийн бага огтлолын олонлог; үйл явдлын модны салаа.</p>" +
      "<p><b>Хувь хүний эрсдэлийн шалгуур:</b> тэвчишгүй &gt; 10⁻³/жил (ажилтан), өргөн хүрээнд хүлээн зөвшөөрөгдөх &lt; 10⁻⁶. <b>Статистик:</b> LTIFR = ХЧА·10⁶/ажилласан цаг; TRIFR; хүнд байдлын түвшин = алдсан өдөр·10⁶/цаг; 100 000 ажилтанд ногдох нас баралт; Хайнрих/Бёрдийн пирамид 1 : 10 : 30 : 600; тэргүүлэх ба хоцрогдсон үзүүлэлт. Пуассон: P(k) = e<sup>−λ</sup>·λ<sup>k</sup>/k! (тухайн жил осолгүй байсан нь аюулгүй гэсэн үг биш). Тоон утгууд (PFD, шалгуур) нь жишээ — тухайн улсын журмаар шалгана.</p>",
    safety: "Сургалтын симуляци; бодит ажлын байранд аюул илрүүлбэл ажлыг зогсоож мэдээлэх эрх, үүрэгтэй (Stop Work Authority); ослын газрыг судалгаа дуустал хөндөхгүй хадгалах; хохирогчид анхны тусламж нэн тэргүүнд.",
    steps: ["3D ажлын байрыг тойрч аюулуудыг илрүүлэн бүртгэнэ", "Аюул бүрийн магадлал, үр дагаврыг үнэлж матрицад байрлуулна", "Хяналтын арга хэмжээг шатлалын дагуу сонгож үлдэгдэл эрсдэлийг дахин үнэлнэ", "Оройн үйл явдлын эрвээхэй диаграмм байгуулж саадуудын PFD-ээр давтамжийг тооцоолно", "Монте-Карло симуляци ажиллуулж саад нэмэх/хасахын нөлөөг харьцуулна", "Ослыг дахин тоглуулж үндсэн шалтгааныг тогтоон LTIFR-ийг тооцоолно"],
    params: [
      { k: "scene", n: "Ажлын байр", opts: Object.entries(RK_SC).map(([k, v]) => [k, v.n]), v: "pit" },
      { k: "nh", n: "Байршуулсан аюулын тоо", min: 8, max: 14, step: 1, v: 12 },
      { k: "mat", n: "Матриц", opts: [["5", "5 × 5"], ["4", "4 × 4"]], v: "5" },
      { k: "L", n: "Магадлал L (сонгосон аюул)", min: 1, max: 5, step: 1, v: 3 },
      { k: "C", n: "Үр дагавар C (сонгосон аюул)", min: 1, max: 5, step: 1, v: 3 },
      { k: "ctl", n: "Хяналтын арга (шатлал)", opts: RK_LVL.map((n, i) => [String(i), `${i + 1}. ${n}`]), v: "2" },
      { k: "top", n: "Оройн үйл явдал", opts: Object.entries(RK_TOP).map(([k, v]) => [k, v.n]), v: "truck" },
      ...bpar,
      { k: "fth", n: "Аюулын давтамж (харилцан үйлчлэл)", u: "1/жил", min: 0.1, max: 1000, step: 0.1, v: 200 },
      { k: "nsim", n: "Симуляцийн ээлж", min: 1000, max: 1000000, step: 1000, v: 100000 },
      { k: "N", n: "Ажилчдын тоо", min: 100, max: 5000, step: 10, v: 800 },
      { k: "hrs", n: "Нэг хүний жилийн цаг", u: "ц", min: 1800, max: 2600, step: 10, v: 2200 },
      { k: "lti", n: "Бүртгэгдсэн ХЧА-тай осол", min: 0, max: 30, step: 1, v: 4 },
      { k: "mti", n: "Эмчилгээ шаардсан гэмтэл (MTI)", min: 0, max: 60, step: 1, v: 9 },
      { k: "days", n: "Алдсан ажлын өдөр", min: 0, max: 2000, step: 1, v: 160 },
    ],
    actions: [{ k: "insp", n: "Ажлын байрыг шалгах (алхалт)", pri: true, icon: "search" }, { k: "next", n: "Дараагийн аюул сонгох", icon: "shuffle" }, { k: "rate", n: "L, C үнэлэх", icon: "check" }, { k: "ctl", n: "Хяналт хэрэгжүүлэх", icon: "plus" }, { k: "rev", n: "Алдсан аюулыг харуулах", icon: "eye" },
      { k: "quant", n: "Эрвээхэй — тоон үнэлгээ", icon: "chart" }, { k: "mc", n: "Монте-Карло ажиллуулах", icon: "play" }, { k: "replay", n: "Ослыг дахин тоглуулах", icon: "timer" }, { k: "why", n: "5 яагаад / ICAM", icon: "zap" }, { k: "stats", n: "Статистик тооцоолох", icon: "rec" }],
    chart: { x: "Саадын тохиргоо", y: "Давтамж, 1/жил (лог)", type: "both", logy: true, series: [{ n: "Оройн үйл явдал f_top", c: "#2563eb" }, { n: "Амь эрсдэх f_F", c: "#dc2626" }, { n: "Хувь хүний эрсдэл IR", c: "#7c3aed" }] },
    cols: ["Аюул", "Үр дагавар", "L", "C", "Эрсдэл", "Арга хэмжээ (шатлал)", "Үлдэгдэл L", "C", "Үлдэгдэл эрсдэл"],
    view: S.pit.view,
    reset() { found = new Set(); rate = {}; ctl = {}; cur = -1; fp = 0; revealed = false; mc = null; mcRes = null; rp = null; why = null; bt0 = null;
      S.pit.lv.visible = true; S.pit.lv.scale.set(1, 1, 1); S.pit.lv.position.x = -2.6; S.pit.tr.g.position.x = 1.0; S.pit.bz.position.x = -1.8;
      pickActive(); layout(); ov.show(false); X.plotClear(); X.result(null); drawAll(); },
    onParam(k) {
      if (k === "scene" || k === "nh") { found = new Set(); rate = {}; ctl = {}; cur = -1; revealed = false; pickActive(); const v = (S[X.p.scene] || S.pit).view; X.view(v.pos, v.target); }
      if (k === "top" || /^[bp]\d$/.test(k) || k === "fth") bt0 = null;
      layout(); drawAll();
    },
    onAction(k) {
      if (mc && k !== "mc") return X.note("Монте-Карло ажиллаж байна…", true);
      if (k === "insp") inspect();
      else if (k === "next") { const f = [...found]; if (!f.length) return X.note("Илрүүлсэн аюул алга", true); cur = f[(f.indexOf(cur) + 1) % f.length]; const h = H(cur); X.setParam("L", rate[cur]?.L ?? 3); X.setParam("C", rate[cur]?.C ?? 3); X.look(h[7], 9); X.note(`№${cur + 1}: ${h[1]}`); drawAll(); }
      else if (k === "rate") rateCur();
      else if (k === "ctl") applyCtl();
      else if (k === "rev") reveal();
      else if (k === "quant") quant();
      else if (k === "mc") { if (!mc) mcStart(); }
      else if (k === "replay") replay();
      else if (k === "why") fiveWhy();
      else if (k === "stats") stats();
    },
    tick(dt, t) {
      const s = S[X.p.scene]; if (s?.dust) s.dust.upd(dt); if (s?.spark) s.spark.upd(dt);
      if (X.p.scene === "conv") S.conv.belt.position.x = -0.5 + Math.sin(t * 6) * 0.004;
      if (mc) mcRun(Math.max(2000, Math.ceil(mc.N / 40)));
      if (rp && !rp.fin) rpTick(dt);
      HS[X.p.scene]?.forEach((o) => { if (o.r.visible) o.r.scale.setScalar(1 + 0.12 * Math.sin(t * 4)); });
    },
    read() {
      const b = bt(), tp = TOP(), nr = Object.keys(rate).length, ok = Object.values(rate).filter((r) => r.ok).length, cs = Object.values(ctl), lvc = [0, 0, 0, 0, 0]; cs.forEach((q) => lvc[q.lv]++);
      const score = cs.length ? Math.round(100 * cs.reduce((s, q) => s + [1, 0.95, 0.85, 0.5, 0.2][q.lv], 0) / cs.length) : null;
      const prof = [0, 0, 0, 0]; Object.entries(rate).forEach(([i, r]) => { const q = ctl[i]; if (q && q.lv === 0) return; prof[rcls(q ? q.L : r.L, q ? q.C : r.C)]++; });
      const top3 = Object.entries(rate).sort((a, c) => rv(c[1].L, c[1].C) - rv(a[1].L, a[1].C)).slice(0, 3).map(([i, r]) => `№${+i + 1}(${rv(r.L, r.C)})`).join(" ");
      const rk = ranking().filter((r) => r.on).sort((a, c) => c.raw - a.raw)[0];
      const hrs = +X.p.N * +X.p.hrs;
      return [["Илрүүлсэн аюул", `${found.size}/${active.length}${revealed ? " (илчилсэн)" : ""} · хуурамч ${fp}`], ["Сонгосон", cur >= 0 ? `№${cur + 1} ${H(cur)[1]}` : "—"], ["Үнэлгээ (шинжээчтэй ±1)", nr ? `${ok}/${nr}` : "—"],
        ["Эрсдэлийн эрэмбэ", top3 || "—"], ["Шатлал (У/О/И/З/Х)", lvc.join("/") + (score != null ? ` · оноо ${score}` : "")], ["Үлдэгдэл: бага/дунд/өндөр/онц", prof.join("/")],
        ["f_top (" + tp.n + ")", sci(b.fTop, 2), "1/жил"], ["Амь эрсдэх / ХЧА", `${sci(b.fF, 2)} / ${sci(b.fL, 2)}`, "1/жил"], ["Хувь хүний эрсдэл IR", `${sci(b.IR, 2)} — ${tol(b.IR)[0]}`, "1/жил"],
        ["Эгзэгтэй саад", rk ? `${tp.b[rk.k - 1]} (×${nf(rk.raw, 1)})` : "—"],
        ["Монте-Карло", mc ? `${((mc.i / mc.N) * 100).toFixed(0)} %…` : mcRes ? `${mcRes.top} үйл явдал · ${sci(mcRes.fT, 2)} ± ${sci(mcRes.sd, 1)}/жил` : "—"],
        ["LTIFR / TRIFR", `${(+X.p.lti * 1e6 / hrs).toFixed(2)} / ${((+X.p.lti + +X.p.mti) * 1e6 / hrs).toFixed(2)}`], ["Хүнд байдлын түвшин", (+X.p.days * 1e6 / hrs).toFixed(0), "өдөр/сая ц"]];
    },
    busy: () => !!mc || !!(rp && !rp.fin),
    snap: () => ({ found: [...found], rate, ctl, cur, fp, revealed }),
    load(s) { if (!s) return; found = new Set(Array.isArray(s.found) ? s.found.filter(Number.isInteger) : []); rate = s.rate && typeof s.rate === "object" ? s.rate : {}; ctl = s.ctl && typeof s.ctl === "object" ? s.ctl : {}; cur = Number.isInteger(s.cur) ? s.cur : -1; fp = +s.fp || 0; revealed = !!s.revealed; pickActive(); layout(); drawAll(); },
    dispose() { mc = null; rp = null; },
  };
  return I;
};

/* @@MODES@@ */

L.sim("ohs", (X, mode, sub) => (OH[mode] || OH.climate)(X, sub));
})();
