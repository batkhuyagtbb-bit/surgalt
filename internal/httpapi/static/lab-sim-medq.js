/* surgalt.mn — лабораторийн хөдөлгүүр «medq»: эмнэлгийн тоног төхөөрөмжийн ашиглалт (биоанагаахын инженер / техникчийн хөтөлбөр).
   Эмчилгээ биш — тоног төхөөрөмжийн ажиллах зарчим, ашиглалт, хэмжилт, аюулгүй байдал, засвар оношилгоонд төвлөрнө.
   elec — дефибриллятор (E = ½CU², Lown монофаз / хоёр фазын BTE, импедансын нөхөлт, анализатор, синхрон кардиоверс), ESU (P–R муруй, REM), тэжээл
   ecg  — ЭКГ: 10 электрод → 12 холболт (электродын потенциалаас), өсгөгч (CMRR, Z_in), IIR шүүлтүүр, артефакт, тэнхлэг, хэмнэл таних, 1 мВ калибровк
   mon  — өвчтөний монитор: SpO₂ (R = (AC/DC)ᵣ/(AC/DC)ᵢᵣ), осциллометрийн NIBP (харьцааны арга), импеданс амьсгал, термистор, IEC 60601-1-8 дохиолол
   us   — хэт авиа: пьезо, λ – гүн – нарийвчлал, Z = ρc ба ойлт, сулралт, TGC, B-горимын фантом, Доплер (алиасинг), MI / TI
   xray — рентген: Крамерсын спектр + W шугам, шүүлтүүр, HVL, кВ ↔ контраст, мАс ↔ шуугиан, HU, тор, урвуу квадрат, ESD, AEC, кВ хэмжигчээр QA
   lab  — эмнэлгийн лабораторийн төхөөрөмж: центрифуг (RCF, тэнцвэргүй байдал), Култерийн тоолуур, автоклав (F₀, Bowie–Dick), Левей–Женнингс + Вестгард
   safe — IEC 60601-1 / IEC 62353 цахилгаан аюулгүй байдал: PE эсэргүүцэл, алдагдлын гүйдлүүд (NC/SFC), MD хэлхээ, B/BF/CF хязгаар
   svc  — засвар оношилгоо: санамсаргүй гэмтэл, гэмтлийн мод, тестийн цэг, инфузийн анализатор / өвчтөний симулятор, PM, MTBF/MTTR
   Нийтлэг: физиологийн дохионы генератор Physio (зүрхний диполь — P-QRS-T Гауссын долгионууд → электродын потенциал, плетизмограмм, амьсгал),
   мониторын «шүүрдэх» мөр (Trace), хэвтээ манекен. Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. 1 = 1 дм. Шуугиан — сийдтэй rng.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед, gate-ээр хязгаарласан давтамжтай дахин зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const gs = (t, m, s) => Math.exp(-0.5 * ((t - m) / s) ** 2);
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _w = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// сийдтэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }; r.seed = (v) => { s = (v >>> 0) || 1; }; return r; }
const wpos = (o) => { o.updateWorldMatrix(true, false); o.getWorldPosition(_w); return [_w.x, _w.y, _w.z]; };
const toLocal = (X, p) => { X.g.updateWorldMatrix(true, false); _w.set(p[0], p[1], p[2]); X.g.worldToLocal(_w); return [_w.x, _w.y, _w.z]; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xl, yl, lines, fs, dark}) — дэлгэц / самбар дээрх график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, dk = !!o.dark;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), Cc = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - Cc) / (D - Cc) * ph;
  c.save(); c.fillStyle = o.bg || (dk ? "#05080f" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1e293b" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.01, 0.1, 1, 10, 100, 1000, 1e4].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.001, 0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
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
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { pen = false; continue; } if (pen) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: dk ? "#05080f" : "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
function chip(c, s, x, y, bg, fg = "#ffffff", fs = 16) { c.font = F(fs, 800); const w = c.measureText(s).width + fs; rr(c, x, y - fs * 0.75, w, fs * 1.5, fs * 0.4); c.fillStyle = bg; c.fill(); txt(c, s, x + fs / 2, y, { f: F(fs, 800), c: fg }); return w; }
// мониторын «шүүрдэх» мөр: дугуй буфер + бичих заагчийн өмнөх арилгасан завсар
function Trace(n) { const b = new Float32Array(n).fill(NaN); const o = { b, n, i: 0, push(v) { b[o.i] = v; o.i = (o.i + 1) % n; }, clear() { b.fill(NaN); o.i = 0; } }; return o; }
function drawTrace(c, tr, x, y, w, h, lo, hi, col, lw = 2.4) {
  const gap = Math.max(4, (tr.n * 0.025) | 0); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = "round"; c.beginPath(); let pen = false;
  for (let k = 0; k < tr.n; k++) { const v = tr.b[k], d = (k - tr.i + tr.n) % tr.n; if (d < gap || !Number.isFinite(v)) { pen = false; continue; }
    const px = x + k / (tr.n - 1) * w, py = y + h - (clamp(v, lo - (hi - lo) * 0.1, hi + (hi - lo) * 0.1) - lo) / (hi - lo) * h; if (pen) c.lineTo(px, py); else { c.moveTo(px, py); pen = true; } }
  c.stroke(); c.restore();
}
// ЭКГ-ийн цаас (1 мм жижиг, 5 мм том нүд)
function paper(c, x, y, w, h, pm) {
  c.fillStyle = "#fff7f7"; c.fillRect(x, y, w, h); c.lineWidth = 1;
  for (let k = 0; k * pm <= w + 0.1; k++) { c.strokeStyle = k % 5 ? "#fbd5d5" : "#f19999"; c.beginPath(); c.moveTo(x + k * pm, y); c.lineTo(x + k * pm, y + h); c.stroke(); }
  for (let k = 0; k * pm <= h + 0.1; k++) { c.strokeStyle = k % 5 ? "#fbd5d5" : "#f19999"; c.beginPath(); c.moveTo(x, y + k * pm); c.lineTo(x + w, y + k * pm); c.stroke(); }
}

/* ---------- 3D туслахууд ---------- */
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  if (o.legs !== false) [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
function lamp(X, hex = "#22c55e", r = 0.09, o = {}) {
  const m = own(X, hex, { r: 0.3, e: hex, ei: 0 }), g = new T.Group();
  const base = X.cyl(r * 1.25, r * 1.25, 0.06, "#1f2937", { seg: 16 }); base.rotation.x = Math.PI / 2; g.add(base);
  const lens = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), m); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  let st = null, hc = hex;
  return { g, m, set(on, hx) { const c = hx || hex; if (st === on && hc === c) return; st = on; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = on ? (o.ei || 1.6) : 0.02; } };
}
// эмнэлгийн төхөөрөмжийн их бие + хар дэлгэц: {g, scr, body}; screen: {w, h, x, y, px}
function mdev(X, o = {}) {
  const w = o.w || 2.4, h = o.h || 1.6, d = o.d || 1.2, g = new T.Group();
  const body = X.rbox(w, h, d, o.r ?? 0.1, o.c || "#e8edf2", { r: 0.5 }); g.add(body);
  let scr = null;
  if (o.screen !== false) { const s = o.screen || {}, sw = s.w || w * 0.7, sh = s.h || h * 0.55, sy = s.y ?? h * 0.6, sx = s.x || 0;
    const bz = X.rbox(sw + 0.14, sh + 0.14, 0.05, 0.03, "#0b0f14", { r: 0.4 }); bz.position.set(sx, sy - (sh + 0.14) / 2, d / 2 - 0.01); g.add(bz);
    scr = X.screen(sw, sh, { px: s.px || 512, bg: "#000000", fg: s.fg || "#4ade80" }); scr.mesh.position.set(sx, sy, d / 2 + 0.045); g.add(scr.mesh); }
  if (o.label) { const t = X.text(o.label, { w: Math.min(w * 0.5, 0.16 * o.label.length + 0.3), size: 48, color: o.lc || "#334155" }); t.position.set(o.lx ?? -w * 0.22, o.ly ?? h * 0.12, d / 2 + 0.012); g.add(t); }
  return { g, scr, body, w, h, d };
}
// товч (дарагддаг бол X.tag-аар pick өгнө)
function btn(X, hex, r = 0.09) { const b = X.cyl(r, r, 0.06, hex, { seg: 18, r: 0.4 }); b.rotation.x = Math.PI / 2; return b; }
// дугуйтай тэрэг
function trolley(X, w, d, h, hex = "#cbd5e1") {
  const g = new T.Group(), top = X.rbox(w, 0.1, d, 0.03, hex, { r: 0.45 }); top.position.y = h; g.add(top);
  const sh = X.rbox(w * 0.92, 0.06, d * 0.9, 0.02, hex, { r: 0.45 }); sh.position.y = h * 0.35; g.add(sh);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const p = X.cyl(0.05, 0.05, h, "#94a3b8", { m: 0.7, r: 0.3, seg: 10 }); p.position.set(a * (w / 2 - 0.12), 0.12, b * (d / 2 - 0.12)); g.add(p);
    const wh = X.cyl(0.11, 0.11, 0.07, "#1f2937", { seg: 14 }); wh.rotation.x = Math.PI / 2; wh.position.set(a * (w / 2 - 0.12), 0.0, b * (d / 2 - 0.12)); g.add(wh); });
  return g;
}
// хэвтээ сургалтын манекен (толгой −x, нүүр +y, өвчтөний зүүн тал −z). Бодит хэмжээгээр (дм) барьж s-ээр жижигрүүлнэ.
// pts: электрод, мэдрэгчийн байрлал (манекены локал координат) · at(k) → дэлхийн [x,y,z]
function manikin(X, s = 0.5, skin = "#e7c3a1") {
  const g = new T.Group(), sk = X.mat(skin, { r: 0.75 }), cl = X.mat("#7dd3fc", { r: 0.8 });
  const tor = X.rbox(5.2, 2.2, 3.6, 0.7, sk); tor.position.x = -4.0; g.add(tor);
  const pel = X.rbox(2.0, 2.0, 3.3, 0.6, cl); pel.position.x = -0.5; g.add(pel);
  const hd = X.sphere(1.0, sk, { seg: 24 }); hd.scale.set(1.1, 0.95, 0.9); hd.position.set(-7.7, 1.1, 0); g.add(hd);
  const nk = X.cyl(0.55, 0.55, 0.8, sk, { seg: 16 }); nk.rotation.z = Math.PI / 2; nk.position.set(-6.5, 1.1, 0); g.add(nk);
  [-1, 1].forEach((k) => { const leg = X.cyl(0.72, 0.45, 8.0, cl, { seg: 16 }); leg.rotation.z = -Math.PI / 2; leg.position.set(0.4, 0.75, k * 0.9); g.add(leg);
    const ft = X.rbox(0.5, 1.2, 0.8, 0.2, sk); ft.position.set(8.5, 0.3, k * 0.9); g.add(ft);
    const arm = X.cyl(0.5, 0.42, 6.0, sk, { seg: 14 }); arm.rotation.z = -Math.PI / 2; arm.position.set(-6.2, 0.6, k * 2.35); g.add(arm);
    const hand = X.rbox(1.1, 0.4, 0.75, 0.18, sk); hand.position.set(0.4, 0.42, k * 2.35); g.add(hand); });
  g.scale.setScalar(s);
  const pts = { RA: [-0.6, 1.08, 2.35], LA: [-0.6, 1.08, -2.35], RL: [7.6, 1.2, 0.9], LL: [7.6, 1.2, -0.9],
    V1: [-5.1, 2.22, 0.35], V2: [-5.1, 2.22, -0.35], V3: [-4.8, 2.22, -0.8], V4: [-4.5, 2.22, -1.25], V5: [-4.5, 1.95, -1.72], V6: [-4.5, 1.2, -1.84],
    finger: [1.05, 0.62, -2.35], cuff: [-4.6, 0.6, -2.35], chest: [-3.6, 2.22, 0.9], temp: [-3.0, 2.22, -0.2], padR: [-5.7, 2.22, 1.0], padA: [-3.9, 1.6, -1.84] };
  return { g, pts, s, at(k) { const p = pts[k] || [0, 0, 0]; g.updateWorldMatrix(true, false); _w.set(p[0], p[1], p[2]); g.localToWorld(_w); return [_w.x, _w.y, _w.z]; } };
}
// ЭКГ-ийн электрод (IEC өнгө) — манекены дээр (локал координат), дээш харсан диск + товч
const ECOL = { RA: "#dc2626", LA: "#facc15", LL: "#16a34a", RL: "#111827", V1: "#dc2626", V2: "#facc15", V3: "#16a34a", V4: "#92400e", V5: "#111827", V6: "#7c3aed" };
function electrode(X, M, k) {
  const e = new T.Group(), p = M.pts[k]; e.add(X.cyl(0.42, 0.42, 0.06, "#f8fafc", { seg: 18 })); const sn = X.cyl(0.16, 0.16, 0.18, ECOL[k] || "#64748b", { seg: 12, m: 0.5 }); e.add(sn);
  e.position.set(p[0], p[1], p[2]); if (k === "V6") e.rotation.x = -Math.PI / 2; else if (k === "V5") e.rotation.x = -0.7;
  M.g.add(e); return e;
}
// гүйдлийн «импульс» (зам дагуу гэрэлтэх бөмбөлгүүд), нэг InstancedMesh
function pulses(X, pts, n = 24, r = 0.06, hex = "#fde047") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), basic(X, { c: hex, op: 0.95, add: true }), n);
  im.renderOrder = 5; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1) { on = o; sp = s; },
    tick(dt) { if (!on) { if (P._v) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; P._v = false; } return; }
      P._v = true; ph = (ph + dt * sp) % 1;
      for (let i = 0; i < n; i++) { const p = at(((i / n + ph) % 1) * tot); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } return P;
}

/* ======================= физиологийн дохионы генератор ======================= */
// Зүрхний цахилгаан диполь H(t) = Σ a·g(t − t₀, σ)·ê (x — өвчтөний зүүн, y — доош (хөл), z — урагш). Холболт = H·L (вектор кардиографи).
// Электродын потенциал: φ_RA = H·(−½, −1/(2√3), 0), φ_LA = H·(½, −1/(2√3), 0), φ_LL = H·(0, 1/√3, 0) → I = LA−RA = Hₓ, II, III, Вильсоны төв = 0.
const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const EPOT = { RA: [-0.5, -0.28868, 0], LA: [0.5, -0.28868, 0], LL: [0, 0.57735, 0], RL: [0, 0, 0] };
[115, 95, 75, 58, 30, 2].forEach((a, i) => { EPOT["V" + (i + 1)] = [1.6 * Math.cos(a * D2R), 0.25, 1.6 * Math.sin(a * D2R)]; });
const ELS = ["RA", "LA", "LL", "RL", "V1", "V2", "V3", "V4", "V5", "V6"];
const LEADS = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"];
// электродын потенциалаас 12 холболт (o — гаралтын массив)
function leads12(e, o = new Array(12)) {
  const ra = e.RA, la = e.LA, ll = e.LL, w = (ra + la + ll) / 3;
  o[0] = la - ra; o[1] = ll - ra; o[2] = ll - la; o[3] = ra - (la + ll) / 2; o[4] = la - (ra + ll) / 2; o[5] = ll - (ra + la) / 2;
  for (let i = 0; i < 6; i++) o[6 + i] = e["V" + (i + 1)] - w; return o;
}
const RHY = [["sinus", "Синус хэмнэл"], ["af", "Тосгуурын жирвэгнээ (AF)"], ["afl", "Тосгуурын тэлэгнээ (4:1)"], ["avb1", "I зэргийн AV хориг"], ["avb3", "III зэргийн (бүрэн) AV хориг"],
  ["pvc", "Ховдлын дутуу агшилт (бигеминь)"], ["vt", "Ховдлын тахикарди (VT)"], ["vf", "Ховдлын фибрилляц (VF)"], ["asys", "Асистол"]];
function Physio(seed = 7) {
  const R = rng(seed);
  const S = { hr: 72, axis: 60, rhythm: "sinus", qrs: 90, pr: 160, rr: 15, pi: 3, amp: 1 };
  let vb = [], ab = [], tv = 0, ta = 0, nb = 0, tq = 0;
  const reset = (t0 = 0) => { vb = []; ab = []; tv = t0 + 0.3; ta = t0 + 0.1; nb = 0; tq = t0; R.seed(seed); };
  function gen(t) {
    const rh = S.rhythm, RR0 = 60 / clamp(S.hr, 20, 300);
    if (rh === "avb3") { while (ta < t + 2) { ab.push(ta); ta += RR0 * (1 + R.g() * 0.02); } while (tv < t + 2) { vb.push({ t: tv, k: "w" }); tv += 60 / 38; } }
    else if (rh === "vf" || rh === "asys") { tv = t + 2; }
    else while (tv < t + 2) {
      let RR = RR0, k = "n";
      if (rh === "sinus" || rh === "avb1") RR = RR0 * (1 + R.g() * 0.025);
      else if (rh === "af") RR = RR0 * (0.55 + 0.9 * R());
      else if (rh === "afl") { const blk = clamp(Math.round(300 / clamp(S.hr, 60, 160)), 2, 4); RR = blk * 0.2; }
      else if (rh === "vt") { RR = 60 / clamp(S.hr, 130, 230); k = "v"; }
      else if (rh === "pvc") { if (nb % 2 === 1) { RR = RR0 * 0.62; k = "v"; } else RR = nb > 0 ? RR0 * 1.38 : RR0; }
      nb++; const b = { t: tv, k }; vb.push(b);
      if (k === "n" && (rh === "sinus" || rh === "avb1" || rh === "pvc")) ab.push(tv - (rh === "avb1" ? 0.28 : S.pr / 1000));
      tv += RR;
    }
    while (vb.length && vb[0].t < t - 3) vb.shift(); while (ab.length && ab[0] < t - 3) ab.shift();
  }
  // зүрхний вектор (мВ) — h: гаралтын [x,y,z]
  function heart(t, h = [0, 0, 0]) {
    tq = t; gen(t); h[0] = h[1] = h[2] = 0; const ax = S.axis * D2R, sc = S.qrs / 90, A = S.amp;
    const add = (a, d) => { h[0] += a * d[0]; h[1] += a * d[1]; h[2] += a * d[2]; };
    const dR = nrm([Math.cos(ax), Math.sin(ax), -0.15]), dT = nrm([Math.cos(ax - 0.26), Math.sin(ax - 0.26), 0.35]);
    for (const b of vb) { const u = t - b.t; if (u < -0.12 || u > 0.75) continue; const ms = u * 1000;
      if (b.k === "n") { const RR = 60 / S.hr, qt = 400 * Math.sqrt(clamp(RR, 0.3, 2)) * (S.rhythm === "af" ? 0.95 : 1);
        add(0.18 * A * gs(ms, -22 * sc, 9 * sc), DQ); add(1.5 * A * gs(ms, 0, 10 * sc), dR); add(0.5 * A * gs(ms, 26 * sc, 11 * sc), DS); add(0.32 * A * gs(ms, qt - 95, 48), dT); }
      else { add(1.7 * A * gs(ms, 0, 38), DV); add(0.6 * A * gs(ms, 90, 30), DV2); add(-0.55 * A * gs(ms, 330, 60), DV); } }
    for (const a of ab) { const ms = (t - a) * 1000; if (ms > -80 && ms < 80) add(0.16 * A * gs(ms, 0, 22), DP); }
    if (S.rhythm === "af") add(0.06 * A * (Math.sin(TAU * 5.7 * t) + 0.7 * Math.sin(TAU * 7.9 * t + 1.3) + 0.4 * Math.sin(TAU * 4.3 * t + 2)), DF);
    if (S.rhythm === "afl") { const s = (t * 5) % 1; add(-0.22 * A * (s < 0.8 ? s / 0.8 : (1 - s) / 0.2) + 0.1 * A, DFL); }
    if (S.rhythm === "vf") { const m = 0.55 + 0.45 * Math.sin(TAU * 0.27 * t); add(0.55 * A * m * Math.sin(TAU * 5.2 * t + 1.4 * Math.sin(TAU * 0.6 * t)), DV); add(0.3 * A * m * Math.sin(TAU * 6.7 * t + 0.5), DF); }
    return h;
  }
  // R оргилын хугацаанууд (сүүлийн нэг нь t-ээс өмнө) — монитор, синхрон маркерт
  const lastR = (t) => { let r = -1e9, k = ""; for (const b of vb) if (b.t <= t && b.t > r) { r = b.t; k = b.k; } return { t: r, k }; };
  const nextR = (t) => { gen(t); for (const b of vb) if (b.t > t) return b.t; return Infinity; };
  // плетизмограмм (0…≈1): R-ээс 0.22 с хоцорсон, ховдлын дутуу агшилтад бага цохилт
  function pleth(t) {
    if (S.rhythm === "vf" || S.rhythm === "asys") return 0; gen(t); let v = 0;
    for (const b of vb) { const u = t - b.t - 0.22; if (u < -0.05 || u > 1.6) continue; const k = b.k === "n" ? 1 : b.k === "w" ? 0.9 : 0.35, RR = 60 / S.hr;
      v += k * (gs(u, 0.13, 0.055) * 1.0 + gs(u, 0.36, 0.085) * 0.38 + (u > 0.13 ? 0.18 * Math.exp(-(u - 0.13) / (0.45 * clamp(RR, 0.3, 2))) : 0)); }
    return v;
  }
  const resp = (t) => S.rr > 0 ? Math.sin(TAU * S.rr / 60 * t) + 0.12 * Math.sin(TAU * S.rr / 30 * t + 0.6) : 0;
  return { S, R, heart, pleth, resp, lastR, nextR, reset, set(o) { const ch = o.rhythm && o.rhythm !== S.rhythm; Object.assign(S, o); if (ch) { vb = vb.filter((b) => b.t <= tq); ab = ab.filter((a) => a <= tq); tv = tq + 0.35; ta = tq + 0.15; nb = 0; } } };
}
const DQ = nrm([-0.5, 0.25, 0.85]), DS = nrm([-0.3, -0.5, -0.8]), DP = nrm([0.6, 0.75, 0.2]), DV = nrm([-0.45, 0.55, -0.7]), DV2 = nrm([0.3, -0.6, 0.2]), DF = nrm([0.15, 0.4, 0.9]), DFL = nrm([0.05, 1, 0.3]);
// электродын потенциал (мВ) H → e{RA,LA,…}
function epot(H, e = {}) { for (const k of ELS) { const v = EPOT[k]; e[k] = H[0] * v[0] + H[1] * v[1] + H[2] * v[2]; } return e; }

const ME = {};

/* ======================= elec — дефибриллятор, электрохирургийн аппарат, тэжээл ======================= */
ME.elec = (X) => {
  const PH = Physio(311), R = rng(911);
  const ESUM = { cut: { n: "CUT — зүсэх", sh: "CUT", Pmax: 300, Rlo: 100, Rhi: 1000, cf: 1.5, Rn: 300, c: "#facc15" }, blend: { n: "BLEND — холимог", sh: "BLEND", Pmax: 200, Rlo: 100, Rhi: 1200, cf: 2.8, Rn: 300, c: "#fb923c" },
    coag: { n: "COAG — коагуляц", sh: "COAG", Pmax: 120, Rlo: 150, Rhi: 2000, cf: 6.5, Rn: 500, c: "#60a5fa" } };
  let st = "idle", chT = 0, chDur = 1, Uc = 0, Ut = 0, armT = 0, fireAt = -1, last = null, prev = null, pts = [], esuOn = false, esuPts = [], tt = 0, flash = 0, dirty = true, remAlarm = false, nz = 1, rT = -1;
  const ecgTr = Trace(500); let acc = 0; const H = [0, 0, 0], EP = {};
  const isDef = () => X.p.dev !== "esu", mono = () => X.p.dev === "mono";
  const Rp = () => +X.p.R;
  function dcfg() { const m = mono(), f = X.p.fault; return { m, Cn: m ? 32e-6 : 100e-6, C: (m ? 32e-6 : 100e-6) * (f === "cap" ? 0.8 : 1), L: 0.05, Rin: m ? 11 : 3, Ri: (m ? 11 : 3) + (f === "rel" ? 15 : 0), Pch: f === "bat" ? 14 : 45, syn: f === "syn" ? 0.12 : 0.025 }; }
  const Esel = () => clamp(+X.p.set, 2, 360);
  const Estore = (E, c) => c.m ? E * (50 + c.Rin) / 50 : E / 0.85;
  // цохилт: i(t)-г тоогоор интегралчилна (Lown — RLC, BTE — хоёр үе шаттай таслагдсан экспоненциал)
  function discharge(Rpat, E) {
    const c = dcfg(), Es = Estore(E, c), U = Math.sqrt(2 * Es / c.Cn), out = [], Rt = Rpat + c.Ri; let En = 0, Ip = 0, Im = 0, dur = 0;
    if (c.m) { let q = c.C * U, i = 0; const dt = 5e-6;
      for (let k = 0; k < 6000; k++) { const t = k * dt; i += ((q / c.C) - Rt * i) / c.L * dt; q -= i * dt; En += i * i * Rpat * dt; if (Math.abs(i) > Ip) Ip = Math.abs(i); if (i < Im) Im = i; if (Math.abs(i) > 0.02 * Ip) dur = t; if (k % 25 === 0) out.push([t * 1e3, i]); if (t > 0.004 && Math.abs(i) < 0.004 * Ip && q / c.C < 0.004 * U) break; } }
    else { const tn = (Rpat + c.Rin) * c.Cn, x = Math.min(0.995, 0.85 * (Rpat + c.Rin) / Rpat), T = Math.min(0.02, -tn / 2 * Math.log(1 - x)), T1 = 0.6 * T, tau = Rt * c.C, dt = 2e-5;
      for (let t = 0; t <= T + 0.002; t += dt) { let i = 0; if (t <= T1) i = U / Rt * Math.exp(-t / tau); else if (t <= T) i = -U * Math.exp(-T1 / tau) / Rt * Math.exp(-(t - T1) / tau);
        En += i * i * Rpat * dt; Ip = Math.max(Ip, Math.abs(i)); if (i < Im) Im = i; out.push([t * 1e3, i]); } dur = T; out.push([T * 1e3 + 0.01, 0]); }
    return { pts: out, E: En, Ip, Up: Ip * Rpat, dur: dur * 1e3, U, Es: 0.5 * c.C * U * U, rev: Im };
  }
  const tol = (E) => Math.max(3, 0.15 * E), verd = (ok, r) => ok ? "OK" : Math.abs(r - 50) < 1 ? "ТЭНЦЭЭГҮЙ" : "±15 %-аас гадуур (лавлах)";
  // ESU: тогтмол чадлын бүс + гүйдэл / хүчдэлийн хязгаар (зөөлөн min)
  function esu(Rl) {
    const M = ESUM[X.p.esuM] || ESUM.cut, P0 = Math.min(+X.p.set, M.Pmax), Rc = X.p.fault === "rel" ? 30 : 0, Rt = Rl + Rc;
    const Imax2 = P0 / M.Rlo, Vmax2 = P0 * M.Rhi, n = 4, Pt = 1 / Math.pow(Math.pow(P0, -n) + Math.pow(Imax2 * Rt, -n) + Math.pow(Vmax2 / Rt, -n), 1 / n);
    const I = Math.sqrt(Pt / Rt), P = I * I * Rl, V = I * Rl; return { M, P0, P, I, V, Vp: V * M.cf, cf: M.cf };
  }
  const remZ = () => 15 / Math.pow(clamp(+X.p.pad, 5, 100) / 100, 1.3);

  /* ---- 3D ---- */
  const tro = trolley(X, 3.0, 2.0, 2.1, "#cbd5e1"); X.add(tro, -5.0, 0, 0.3);
  const DF = mdev(X, { w: 2.7, h: 1.8, d: 1.5, c: "#dfe4ea", screen: { w: 1.55, h: 1.05, x: -0.45, y: 1.05, px: 560 }, label: "DEFIB", lx: -0.45, ly: 0.22 }); X.add(DF.g, -5.0, 2.2, 0.3);
  const hand = X.box(1.6, 0.12, 0.16, "#374151"); X.add(hand, -5.0, 4.05, -0.2);
  const knob = X.cyl(0.22, 0.24, 0.12, "#111827"); knob.rotation.x = Math.PI / 2; knob.position.set(0.85, 1.32, 0.78); DF.g.add(knob); const kp = X.box(0.05, 0.2, 0.03, "#f8fafc"); kp.position.set(0, 0.06, 0.07); knob.add(kp);
  const bCh = btn(X, "#facc15", 0.14); bCh.position.set(0.85, 0.82, 0.77); DF.g.add(bCh); const chM = own(X, "#f59e0b", { e: "#f59e0b", ei: 0 }); bCh.material = chM;
  const shM = own(X, "#f97316", { e: "#ff5a1f", ei: 0 }), bSh = btn(X, "#f97316", 0.16); bSh.material = shM; bSh.position.set(0.85, 0.38, 0.77); DF.g.add(bSh);
  const lSync = lamp(X, "#22c55e", 0.06); lSync.g.position.set(0.45, 0.3, 0.75); DF.g.add(lSync.g);
  X.tag(DF.g, "Дефибриллятор/монитор: энергийн бариул, ЦЭНЭГЛЭХ (шар), ЦОХИЛТ (улбар шар), SYNC; дотор нь өндөр хүчдэлийн конденсатор (32–150 мкФ, 2–5 кВ)");
  X.tag(bCh, "ЦЭНЭГЛЭХ — конденсаторыг сонгосон энерги хүртэл цэнэглэнэ (≤ 15 с, IEC 60601-2-4)"); X.tag(bSh, "ЦОХИЛТ — гүйдлийг өвчтөн (энд — анализаторын ачаалал) рүү өгнө");
  // анализатор ба сэлүүр (paddle)
  const at2 = trolley(X, 2.6, 1.8, 1.9, "#d1d5db"); X.add(at2, -1.6, 0, 0.9);
  const AN = mdev(X, { w: 2.3, h: 0.8, d: 1.5, c: "#334155", screen: { w: 1.2, h: 0.5, x: -0.4, y: 0.45, px: 460 }, label: "ANALYZER", lc: "#e2e8f0", lx: 0.55, ly: 0.18 }); X.add(AN.g, -1.6, 2.0, 0.9);
  const plM = own(X, "#cbd5e1", { m: 0.85, r: 0.25, e: "#93c5fd", ei: 0 }), plates = [];
  [-0.55, 0.55].forEach((x) => { const p = X.cyl(0.32, 0.32, 0.05, plM, { seg: 24 }); p.position.set(-1.6 + x, 2.82, 0.75); X.g.add(p); plates.push(p); });
  const pads = [-0.55, 0.55].map((x, i) => { const g = new T.Group(); g.add(X.rbox(0.62, 0.12, 0.5, 0.05, "#1f2937")); const h = X.rbox(0.22, 0.45, 0.32, 0.06, i ? "#e5e7eb" : "#e5e7eb"); h.position.y = 0.1; g.add(h);
    const t = X.text(i ? "APEX" : "STERNUM", { w: 0.5, size: 40, color: "#fef3c7" }); t.position.set(0, 0.14, 0.26); g.add(t); X.add(g, -1.6 + x, 2.87, 0.75); return g; });
  [-0.55, 0.55].forEach((x, i) => X.wire([-1.6 + x, 3.3, 0.75], [-4.1, 3.0 - i * 0.2, 1.05], "#374151", { sag: 1.1, r: 0.03 }));
  X.tag(AN.g, "Дефибрилляторын анализатор: дотоод ачаалал 50 Ом (25–175 Ом сонгоно), хүргэсэн энерги, U/I оргил, импульсын өргөн, синхроны саатал; ЭКГ симулятор");
  // ESU ба анализатор
  const et = trolley(X, 2.6, 1.8, 2.1, "#cbd5e1"); X.add(et, 2.9, 0, 0.1);
  const ES = mdev(X, { w: 2.4, h: 1.2, d: 1.5, c: "#e2e8f0", screen: { w: 1.6, h: 0.62, x: 0, y: 0.78, px: 520 }, label: "ESU", lx: -0.85, ly: 0.2 }); X.add(ES.g, 2.9, 2.2, 0.1);
  const lRem = lamp(X, "#22c55e", 0.07); lRem.g.position.set(0.75, 0.22, 0.75); ES.g.add(lRem.g);
  X.tag(ES.g, "Электрохирургийн генератор (ESU) 300 Вт: 400–500 кГц; CUT / BLEND / COAG; REM — буцах электродын хяналт");
  const pen = new T.Group(); pen.add(X.cyl(0.07, 0.09, 0.9, "#f8fafc", { seg: 12 })); const tipM = own(X, "#9ca3af", { m: 0.8, e: "#fde68a", ei: 0 }); const tip = X.cyl(0.015, 0.03, 0.22, tipM, { seg: 8 }); tip.position.y = -0.2; pen.add(tip);
  const bY = X.box(0.05, 0.12, 0.05, "#facc15"); bY.position.set(0, 0.6, 0.07); pen.add(bY); const bB = X.box(0.05, 0.12, 0.05, "#3b82f6"); bB.position.set(0, 0.42, 0.07); pen.add(bB);
  pen.rotation.z = 0.45; X.add(pen, 5.25, 2.95, 1.15); X.tag(pen, "Идэвхтэй электрод (үзэг): шар — CUT, хөх — COAG");
  const ea = trolley(X, 2.2, 1.8, 1.9, "#d1d5db"); X.add(ea, 5.9, 0, 1.0);
  const EA = mdev(X, { w: 2.0, h: 0.9, d: 1.4, c: "#1e3a5f", screen: { w: 1.25, h: 0.55, x: -0.25, y: 0.5, px: 460 }, label: "ESU QA", lc: "#e2e8f0", lx: 0.7, ly: 0.2 }); X.add(EA.g, 5.9, 2.0, 1.0);
  X.tag(EA.g, "ESU анализатор: хувьсах ачаалал 10–2000 Ом (индукцгүй резистор), True-RMS P, U, I, оргилын коэффициент (CF)");
  const padG = X.rbox(0.9, 0.04, 0.55, 0.05, "#9ca3af"); X.add(padG, 6.4, 2.9, 1.25); const padH = X.box(0.02, 0.05, 0.5, "#475569"); X.add(padH, 6.4, 2.92, 1.25);
  X.tag(padG, "Буцах электрод (хоёр хэсэгтэй REM дэвсгэр): хагас хоорондын эсэргүүцэл 5–135 Ом, суурь утгаас 40 %-иар өсвөл гаралтыг хориглоно");
  X.wire([2.9 + 0.8, 2.6, 0.85], [5.0, 3.3, 1.1], "#e5e7eb", { sag: 0.7, r: 0.025 }); X.wire([2.9 + 0.6, 2.5, 0.85], [6.2, 2.95, 1.25], "#94a3b8", { sag: 0.9, r: 0.025 });
  const spark = X.sphere(0.1, basic(X, { c: "#fef9c3", op: 0.9, add: true }), { seg: 10 }); X.add(spark, 5.42, 2.72, 1.15); spark.scale.setScalar(1e-4);
  const PU = pulses(X, [[3.7, 2.6, 0.85], [4.6, 2.4, 1.0], [5.2, 2.9, 1.15], [6.1, 2.95, 1.2], [4.6, 2.4, 0.95], [3.5, 2.5, 0.85]], 22, 0.04, "#fde047"); X.g.add(PU.mesh);
  // тусгаарлах трансформатор, тэжээлийн блок
  const iso = X.rbox(1.5, 1.2, 1.1, 0.06, "#64748b", { r: 0.5 }); X.add(iso, -7.0, 0, -2.4); const isoT = X.text("230/230 В · IT · LIM", { w: 1.3, size: 40, color: "#f8fafc" }); isoT.position.set(-7.0, 0.85, -1.83); X.g.add(isoT);
  X.tag(iso, "Эмнэлгийн тусгаарлах трансформатор (IEC 61558-2-15) + тусгаарлагын хяналтын төхөөрөмж (LIM): газардуулгагүй IT сүлжээ, нэг газардлагын гэмтэлд тэжээл тасрахгүй");
  X.wire([-7.0, 1.0, -1.9], [-5.3, 2.4, -0.4], "#111827", { sag: 1.4, r: 0.03 });
  const bd = board(X, 5.6, 2.7, { px: 1200, y: 2.5 }); X.add(bd.g, 0.6, 0, -2.85); X.tag(bd.g, "Самбар: хүргэсэн энерги ↔ эсэргүүцэл, цохилтын гүйдлийн хэлбэр / ESU-ийн P–R муруй");
  const lbD = X.label("", [-5.0, 4.4, 0.3]), lbE = X.label("", [2.9, 3.7, 0.1]);

  /* ---- дэлгэцүүд ---- */
  const gDraw = gate(12), gB = gate(4);
  function drawDef() {
    DF.scr.set((c, W, H) => {
      const c0 = dcfg(), ready = st === "ready" || st === "waitR";
      txt(c, mono() ? "MONOPHASIC" : "BIPHASIC BTE", 14, 22, { f: F(22, 800), c: "#e2e8f0" });
      txt(c, `${Esel()} J`, W - 14, 24, { f: FM(32), c: "#fbbf24", a: "right" });
      if (X.p.sync) chip(c, "SYNC", W * 0.42, 22, "#16a34a", "#fff", 18);
      const y0 = 50, h = H * 0.5; c.strokeStyle = "#0f2a1a"; c.lineWidth = 1; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(0, y0 + k * h / 5); c.lineTo(W, y0 + k * h / 5); c.stroke(); }
      drawTrace(c, ecgTr, 8, y0, W - 16, h, -0.6, 1.8, "#4ade80");
      if (X.p.sync) { c.fillStyle = "#f8fafc"; const now = ecgTr.i; for (const m of syncMk) { const k = (m.k + ecgTr.n) % ecgTr.n, x = 8 + k / (ecgTr.n - 1) * (W - 16), d = (k - now + ecgTr.n) % ecgTr.n; if (d < 14) continue; c.beginPath(); c.moveTo(x - 7, y0 + 4); c.lineTo(x + 7, y0 + 4); c.lineTo(x, y0 + 16); c.fill(); } }
      txt(c, "II", 12, y0 + 12, { f: F(18, 700), c: "#4ade80" });
      const hr = X.p.rhy === "vf" ? "---" : String(Math.round(X.p.rhy === "vt" ? 180 : X.p.rhy === "af" ? 96 : 75)); txt(c, "HR " + hr, W - 14, y0 + 20, { f: FM(28), c: "#4ade80", a: "right" });
      const yb = H - 70; rr(c, 14, yb, W - 28, 34, 8); c.fillStyle = "#111827"; c.fill(); const fr = st === "charging" ? chT / chDur : ready ? 1 : 0;
      rr(c, 14, yb, (W - 28) * clamp(fr, 0, 1), 34, 8); c.fillStyle = ready ? "#f97316" : "#f59e0b"; c.fill();
      txt(c, st === "charging" ? `ЦЭНЭГЛЭЖ БАЙНА… ${nf(Uc, 0)} В` : ready ? (st === "waitR" ? "R ДОЛГИОН ХҮЛЭЭЖ БАЙНА" : `БЭЛЭН — ЦОХИЛТ ДАР (${nf(armT, 0)} с)`) : last ? `Хүргэсэн: ${nf(last.E, 1)} Ж · ${nf(last.Rm, 0)} Ом` : "ЦЭНЭГГҮЙ", W / 2, yb + 17, { f: F(20, 800), c: "#fff", a: "center" });
      txt(c, `C ${nf(c0.Cn * 1e6, 0)} мкФ · U ${nf(Ut, 0)} В · Z ${Rp() > 250 || Rp() < 15 ? "!!!" : nf(Rp(), 0) + " Ом"}`, 14, H - 18, { f: FM(17), c: "#94a3b8" });
    });
    AN.scr.set((c, W, H) => {
      txt(c, `DEFIB ANALYZER · ${nf(Math.min(Rp(), 2000), 0)} Ω`, 12, 18, { f: F(18, 800), c: "#7dd3fc" });
      if (!last) { txt(c, "Цохилт хүлээж байна", W / 2, H / 2, { f: F(22, 700), c: "#64748b", a: "center" }); return; }
      txt(c, `E ${nf(last.E, 1)} J`, 12, 52, { f: FM(30), c: "#f8fafc" }); txt(c, `Uₘ ${nf(last.Up, 0)} V`, 12, 86, { f: FM(20), c: "#cbd5e1" });
      txt(c, `Iₘ ${nf(last.Ip, 1)} A`, 12, 112, { f: FM(20), c: "#cbd5e1" }); txt(c, `τ ${nf(last.dur, 1)} ms`, 12, 138, { f: FM(20), c: "#cbd5e1" });
      if (last.sd != null) txt(c, `SYNC ${nf(last.sd * 1000, 0)} ms`, 12, 164, { f: FM(20), c: last.sd > 0.06 ? "#f87171" : "#4ade80" });
      gplot(c, W * 0.44, 30, W * 0.56, H - 34, [{ pts: last.pts, c: "#fbbf24", w: 2.4 }], { dark: true, fs: 13, xl: "", yl: "", l: 34, b: 22, yr: [Math.min(-5, last.rev * 1.2), last.Ip * 1.15] });
    });
  }
  function drawEsu() {
    const e = esu(Rp()), on = esuOn && !(remAlarm && X.p.fault !== "rem");
    ES.scr.set((c, W, H) => {
      c.fillStyle = e.M.c; c.fillRect(0, 0, W, 34); txt(c, e.M.n, 12, 17, { f: F(20, 800), c: "#111827" });
      txt(c, nf(e.P0, 0), W * 0.5, H * 0.55, { f: FM(84), c: on ? e.M.c : "#e5e7eb", a: "center" }); txt(c, "W", W * 0.5 + 110, H * 0.62, { f: F(26, 800), c: "#94a3b8" });
      txt(c, remAlarm ? "REM ALARM — дэвсгэрийг шалга" : `REM ${nf(remZ(), 0)} Ω  OK`, 12, H - 18, { f: F(18, 800), c: remAlarm ? "#f87171" : "#4ade80" });
      if (on) chip(c, "ACTIVE", W - 110, H - 18, "#dc2626", "#fff", 16);
    });
    EA.scr.set((c, W, H) => {
      txt(c, `ESU QA · Rₗ ${nf(Rp(), 0)} Ω`, 10, 16, { f: F(17, 800), c: "#7dd3fc" });
      const P = on ? e.P * nz : 0; txt(c, `P ${nf(P, 1)} W`, 10, 50, { f: FM(28), c: "#f8fafc" });
      txt(c, `U ${nf(on ? e.V : 0, 0)} Vrms`, 10, 82, { f: FM(18), c: "#cbd5e1" }); txt(c, `I ${nf(on ? e.I * 1000 : 0, 0)} mA`, 10, 106, { f: FM(18), c: "#cbd5e1" }); txt(c, `CF ${nf(e.cf, 1)}`, 10, 130, { f: FM(18), c: "#cbd5e1" });
      const pts = [], duty = 1 / (e.cf * e.cf / 2.25); for (let k = 0; k <= 400; k++) { const x = k / 400, cyc = (x * 6) % 1, env = cyc < Math.min(1, duty) ? (e.cf > 3 ? Math.exp(-cyc / (duty * 0.5)) : 1) : 0; pts.push([x, on ? Math.sin(x * TAU * 40) * env : 0]); }
      gplot(c, W * 0.42, 24, W * 0.58, H - 28, [{ pts, c: e.M.c, w: 1.6 }], { dark: true, fs: 12, yr: [-1.2, 1.2], xt: [], yt: [], l: 6, b: 6 });
    });
  }
  function drawBoard() { bd.scr.set((c, W, H) => {
    if (isDef()) {
      txt(c, "Хүргэсэн энерги ↔ өвчтөний эсэргүүцэл (тохируулга " + Esel() + " Ж)", 20, 26, { f: F(24, 800) });
      const cm = (m) => { const key = `${m}|${Esel()}|${X.p.fault}`; if (CC[key]) return CC[key]; const o = []; const sv = X.p.dev; X.p.dev = m ? "mono" : "bi"; for (let r = 25; r <= 200; r += 7) o.push([r, discharge(r, Esel()).E]); X.p.dev = sv; return (CC[key] = o); };
      const E = Esel(), band = [[25, E + tol(E)], [200, E + tol(E)]], band2 = [[25, E - tol(E)], [200, E - tol(E)]];
      gplot(c, 10, 50, W * 0.52, H - 58, [{ pts: cm(true), c: "#94a3b8", w: 2, dash: [6, 5] }, { pts: cm(false), c: "#2563eb", w: 2.5 }, { pts: band, c: "#16a34a", w: 1.5, dash: [4, 4] }, { pts: band2, c: "#16a34a", w: 1.5, dash: [4, 4] },
        { pts: pts.filter((p) => p.m).map((p) => [p.R, p.E]), c: "#64748b", dots: 7, line: false }, { pts: pts.filter((p) => !p.m).map((p) => [p.R, p.E]), c: "#e11d48", dots: 7, line: false }],
        { fs: 18, xl: "R, Ом", yl: "E, Ж", xr: [25, 200], yr: [0, Math.max(E * 1.5, 10)] });
      txt(c, "саарал — Lown (монофаз), хөх — BTE (импеданс нөхөлттэй), ногоон — ±15 % / ±3 Ж", 20, H - 10, { f: F(15, 600), c: "#475569", b: "bottom" });
      const x0 = W * 0.55; txt(c, "Цохилтын гүйдэл i(t)", x0, 26, { f: F(24, 800) });
      const S = []; if (prev) S.push({ pts: prev.pts, c: "#cbd5e1", w: 2 }); if (last) S.push({ pts: last.pts, c: "#e11d48", w: 3 });
      gplot(c, x0 - 10, 50, W - x0, H * 0.62, S, { fs: 17, xl: "t, мс", yl: "i, А", xr: [0, mono() ? 14 : 22] });
      if (last) { let y = H * 0.62 + 84; const ln = (a, v, cl) => { txt(c, a, x0, y, { f: F(19, 600), c: "#475569" }); txt(c, v, W - 20, y, { f: FM(19), a: "right", c: cl || "#0f172a" }); y += 28; };
        ln("Хадгалсан / хүргэсэн", `${nf(last.Es, 0)} / ${nf(last.E, 1)} Ж`); ln("Цэнэглэх хүчдэл U₀", `${nf(last.U, 0)} В`); ln("Iₘ · Uₘ", `${nf(last.Ip, 1)} А · ${nf(last.Up, 0)} В`); }
    } else {
      const M = ESUM[X.p.esuM] || ESUM.cut; txt(c, `ESU-ийн ачааллын муруй P(R): ${M.n}, тохируулга ${nf(Math.min(+X.p.set, M.Pmax), 0)} Вт`, 20, 26, { f: F(24, 800) });
      const cur = []; for (let k = 0; k <= 80; k++) { const r = 10 * Math.pow(200, k / 80); cur.push([r, esu(r).P]); } const P0 = Math.min(+X.p.set, M.Pmax);
      gplot(c, 10, 50, W * 0.62, H - 58, [{ pts: cur, c: M.c === "#facc15" ? "#ca8a04" : M.c, w: 3 }, { pts: [[10, P0 * 1.2], [2000, P0 * 1.2]], c: "#16a34a", w: 1.4, dash: [4, 4] }, { pts: [[10, P0 * 0.8], [2000, P0 * 0.8]], c: "#16a34a", w: 1.4, dash: [4, 4] },
        { pts: esuPts.map((p) => [p.R, p.P]), c: "#e11d48", dots: 7, line: false }], { fs: 18, logx: true, xl: "Rₗ, Ом (лог)", yl: "P, Вт", xr: [10, 2000], yr: [0, Math.max(10, P0 * 1.35)], lines: [{ x: M.Rn, n: "нэрлэсэн " + M.Rn + " Ом", c: "#7c3aed" }] });
      const x0 = W * 0.66; let y = 80; const ln = (a, v, cl) => { txt(c, a, x0, y, { f: F(19, 600), c: "#475569" }); txt(c, v, W - 20, y, { f: FM(19), a: "right", c: cl || "#0f172a" }); y += 32; };
      const e = esu(Rp()); ln("Rₗ", `${nf(Rp(), 0)} Ом`); ln("P (Rₗ)", `${nf(e.P, 1)} Вт`); ln("U / I", `${nf(e.V, 0)} В · ${nf(e.I, 2)} А`); ln("Uₒₚ = CF·U", `${nf(e.Vp, 0)} В`);
      ln("REM Z", `${nf(remZ(), 1)} Ом`, remAlarm ? "#dc2626" : null); ln("Дэвсгэрийн гүйдлийн нягт", `${nf(e.I * 1000 / (110 * clamp(+X.p.pad, 5, 100) / 100), 1)} мА/см²`, +X.p.pad < 50 ? "#dc2626" : null);
      txt(c, "Ногоон зураас — ±20 % (IEC 60601-2-2)", x0, H - 20, { f: F(16, 600), c: "#475569" });
    }
  }); }

  /* ---- үйлдлүүд ---- */
  const syncMk = [], CC = {}; let lastMk = -1, ns = 0;
  function relabel() {
    if (isDef()) { X.act("a1", { n: "Цэнэглэх", icon: "bolt" }); X.act("a2", { n: "Цохилт өгөх", icon: "zap" }); X.act("a3", { n: "Цэнэг хаях (disarm)", icon: "x" }); X.act("auto", { n: "Импедансын дараалал 25…175 Ом", icon: "play" }); }
    else { X.act("a1", { n: esuOn ? "Педаль суллах" : "Идэвхжүүлэх (педаль)", icon: "bolt", on: esuOn }); X.act("a2", { n: "Цэг бүртгэх", icon: "rec" }); X.act("a3", { n: "REM шалгах", icon: "check" }); X.act("auto", { n: "P–R муруй (автомат)", icon: "play" }); }
  }
  function charge() {
    if (st === "charging") return; const c = dcfg(), Es = Estore(Esel(), c); Ut = Math.sqrt(2 * Es / c.Cn); chDur = Es / c.Pch * (1 + R.g() * 0.02); chT = 0; st = "charging"; fireAt = -1;
    X.note(`Цэнэглэж байна: ½CU² = ${nf(Es, 0)} Ж → U₀ = ${nf(Ut, 0)} В (цэнэглэгч ≈ ${c.Pch} Вт)`); X.step(1);
  }
  function fire(sd) {
    const Rm = Rp(); if (Rm < 15 || Rm > 250) { X.note(`Эсэргүүцэл ${nf(Rm, 0)} Ом — зөвшөөрөгдөх мужаас гадуур (15–250): электрод салсан/богино. Цохилт цуцлагдав, конденсатор дотооддоо цэнэгээ хаялаа`, true); st = "idle"; Uc = 0; return; }
    const d = discharge(Rm, Esel()); d.E *= 1 + R.g() * 0.008; d.Rm = Rm; d.m = mono(); d.sd = sd; prev = last; last = d; pts.push({ R: Rm, E: d.E, m: d.m }); if (pts.length > 60) pts.shift();
    const E = Esel(), ok = Math.abs(d.E - E) <= tol(E), sok = sd == null || sd <= 0.06;
    X.row([mono() ? "Lown" : "BTE", nf(Rm, 0), `${E} Ж`, `${nf(d.E, 1)} Ж`, nf(d.Up, 0), nf(d.Ip, 1), sd != null ? `sync ${nf(sd * 1000, 0)} мс` : `${nf(d.dur, 1)} мс`, verd(ok && sok, Rm)]);
    if (!ok) X.note(`Хүргэсэн энерги ${nf(d.E, 1)} Ж — хүлцэл ${E}±${nf(tol(E), 1)} Ж-ээс гадуур`, true); if (!sok) X.note(`Синхроны саатал ${nf(sd * 1000, 0)} мс > 60 мс — IEC 60601-2-4 шаардлага хангахгүй`, true);
    X.plotSet(0, d.pts); X.plotSet(1, prev ? prev.pts : []); st = "idle"; Uc = 0; flash = 0.35; X.step(sd != null ? 4 : 2); dirty = true;
  }
  function shock() {
    if (st !== "ready") { X.note(st === "charging" ? "Цэнэглэлт дуусаагүй байна" : "Эхлээд цэнэглэнэ", true); return; }
    if (X.p.sync) { if (X.p.rhy === "vf") { X.note("VF-д R долгион байхгүй — синхрон горимд цохилт гарахгүй. VF-д SYNC-ийг унтраана!", true); st = "waitR"; fireAt = Infinity; return; }
      st = "waitR"; const nr = PH.nextR(tt); fireAt = nr + dcfg().syn; rT = nr; return; }
    const lr = PH.lastR(tt), u = tt - lr.t, qt = 0.4 * Math.sqrt(0.8); if (X.p.rhy !== "vf" && u > qt - 0.17 && u < qt - 0.01) X.note("Анхаар: цохилт T долгионы оргил дээр (R-on-T) — бодит өвчтөнд VF өдөөж болзошгүй. Кардиоверсийг зөвхөн SYNC-ээр!", true);
    fire(null);
  }
  function esuRec() {
    if (Rp() < 10) return; const e = esu(Rp()); if (remAlarm && X.p.fault !== "rem") { X.note("REM дохиолол — гаралт хориглогдсон, хэмжих боломжгүй", true); return; }
    const P = e.P * (1 + R.g() * 0.01), ok = Math.abs(P / e.P0 - 1) <= 0.2; esuPts.push({ R: Rp(), P }); if (esuPts.length > 80) esuPts.shift();
    X.row([e.M.sh, nf(Rp(), 0), `${nf(e.P0, 0)} Вт`, `${nf(P, 1)} Вт`, nf(e.Vp, 0), nf(e.I, 2), `CF ${nf(e.cf, 1)}`, Math.abs(Rp() - e.M.Rn) < 1 ? (ok ? "OK" : "ТЭНЦЭЭГҮЙ") : "муруй"]); X.step(5); dirty = true;
  }
  function auto() {
    if (isDef()) { const sv = +X.p.R; for (const r of [25, 50, 75, 100, 125, 150, 175]) { X.p.R = r; const d = discharge(r, Esel()); d.E *= 1 + R.g() * 0.008; pts.push({ R: r, E: d.E, m: mono() });
        X.row([mono() ? "Lown" : "BTE", r, `${Esel()} Ж`, `${nf(d.E, 1)} Ж`, nf(d.Up, 0), nf(d.Ip, 1), `${nf(d.dur, 1)} мс`, verd(Math.abs(d.E - Esel()) <= tol(Esel()), r)]); }
      X.p.R = sv; X.step(3); X.note("Анализатор 25–175 Ом ачааллаар дараалан хэмжлээ — самбарын графикийг хар"); }
    else { const sv = +X.p.R; for (const r of [10, 25, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000]) { X.p.R = r; esuRec(); } X.p.R = sv; X.step(6); }
    dirty = true;
  }
  function psu() {
    const b = X.p.fault === "bat", c = dcfg(), Ub = b ? 11.6 : 14.6, tch = Estore(360, c) / c.Pch;
    X.row(["Тусгаарлах тр.", "—", "230 В", `${nf(229 + R.g(), 1)} В`, "—", "—", `LIM ${nf(0.4 + R() * 0.3, 2)} мА`, "OK (< 5 мА)"]);
    X.row(["Тэжээлийн блок", "—", "+15 В / +5 В", `${nf(15.02 + R.g() * 0.03, 2)} / ${nf(5.01 + R.g() * 0.01, 2)} В`, "—", "—", "долгион < 50 мВ", "OK"]);
    X.row(["Батерей (Li-ion 4S)", "—", "14.4 В", `${nf(Ub, 2)} В`, "—", "—", `360 Ж цэнэг ${nf(tch, 1)} с`, tch <= 15 && !b ? "OK" : "ТЭНЦЭЭГҮЙ"]);
    X.note(tch > 15 ? `Цэнэглэх хугацаа ${nf(tch, 1)} с > 15 с — батерей солих (IEC 60601-2-4: хамгийн их энерги хүртэл ≤ 15 с)` : "Тэжээл, батерей хэвийн", tch > 15); X.step(0);
  }
  function verdict() {
    const rows = pts.length, bad = pts.filter((p) => Math.abs(p.E - Esel()) > tol(Esel())).length;
    X.result(isDef() ? `<b>Дефибриллятор (${mono() ? "Lown монофаз" : "BTE хоёр фаз"}):</b> ${rows} цохилт хэмжсэн, хүлцлээс гадуур ${bad}. ` + (last ? `Сүүлийн: ${nf(last.E, 1)} Ж / ${nf(last.Rm, 0)} Ом, U₀ = ${nf(last.U, 0)} В, Iₘ = ${nf(last.Ip, 1)} А.` : "") +
      `<br>Lown-ийн хүргэсэн энерги R/(R+Rᵢ)-ээр эсэргүүцлээс хамаарна; BTE нь эсэргүүцлийг цохилтын өмнө хэмжиж үргэлжлэх хугацааг өөрчлөн (≤ 20 мс) энергийг тогтвортой барина. ` +
      (X.p.fault !== "none" ? `Оруулсан гэмтэл: <b>${FL[X.p.fault]}</b> — хэмжилтэд хэрхэн илэрснийг тайлбарла.` : "")
      : `<b>ESU (${(ESUM[X.p.esuM] || ESUM.cut).n}):</b> ${esuPts.length} цэг. Нэрлэсэн ачаалалд P нь тохируулгаас ±20 %-д байх ёстой; бага R-д гүйдлийн, их R-д хүчдэлийн хязгаараар P буурна. REM: Z = ${nf(remZ(), 1)} Ом ${remAlarm ? "— <b>дохиолол</b>" : "— хэвийн"}.`);
    X.step(7);
  }
  const FL = { none: "Гэмтэлгүй", cap: "Өндөр хүчдэлийн конденсатор хуучирсан (C −20 %)", rel: "Гаралтын реле / кабелийн эсэргүүцэл өссөн", bat: "Батерей сул (цэнэглэгчийн чадал бага)", syn: "Синхроны саатал 120 мс", rem: "REM хяналт гэмтсэн (дохиолол өгөхгүй)" };

  const I = {
    title: "Эмнэлгийн цахилгаан тоног төхөөрөмж: дефибриллятор (энерги, импульсын хэлбэр, импеданс, синхрон), электрохирургийн аппарат (P–R, REM), тэжээл",
    goal: "Дефибрилляторын <b>конденсаторын цэнэглэлт</b> (E = ½CU²), <b>монофаз (Lown)</b> ба <b>хоёр фазын таслагдсан экспоненциал (BTE)</b> импульсыг дефибрилляторын анализатороор хэмжиж, <b>хүргэсэн энерги ↔ өвчтөний эсэргүүцэл</b> (25–175 Ом)-ийн хамаарал, импеданс нөхөлт, <b>синхрон кардиоверсийн саатал</b>-ыг шалгах; <b>ESU</b>-ийн гаралтын чадлыг ачааллаас хамааруулан (P–R муруй) хэмжиж, <b>REM</b>-ийн ажиллагааг турших; тэжээлийн блок, батерей, тусгаарлах трансформаторыг шалгах.",
    kit: ["Дефибриллятор/монитор (монофаз ба хоёр фаз)", "Дефибрилляторын анализатор (50 Ом, 25–175 Ом ачаалал, ЭКГ симулятор)", "Электрохирургийн генератор (ESU) 300 Вт, үзэг, REM дэвсгэр", "ESU анализатор (10–2000 Ом индукцгүй ачаалал, True-RMS)", "Эмнэлгийн тусгаарлах трансформатор + LIM", "Мультиметр"],
    theory: "<p><b>Конденсатор:</b> E = ½·C·U² → 360 Ж-д C = 32 мкФ бол U ≈ 5 кВ; 100 мкФ-д 200 Ж ≈ 2 кВ. Цэнэглэх хугацаа t ≈ E/P<sub>цэнэглэгч</sub> (хамгийн их энергид ≤ 15 с, IEC 60601-2-4).</p>" +
      "<p><b>Lown (монофаз, хагас синус):</b> L·di/dt + (R+Rᵢ)·i + q/C = 0, L ≈ 50 мГн. Өвчтөнд хүрэх хэсэг E<sub>R</sub> = E<sub>C</sub>·R/(R+Rᵢ) — эсэргүүцлээс хүчтэй хамаарна; бага R-д гүйдэл их, их R-д импульс уртасна.</p>" +
      "<p><b>BTE (хоёр фаз):</b> i = U/(R+Rᵢ)·e<sup>−t/τ</sup>, τ = (R+Rᵢ)C; 1-р фаз (≈60 %) дараа туйл солигдож 2-р фаз. Аппарат цохилтын өмнө өвчтөний эсэргүүцлийг бага гүйдлээр хэмжиж <b>фазын хугацааг</b> (≤ 20 мс) тохируулна — <i>импеданс нөхөлт</i>. 120–200 Ж хоёр фаз ≈ 200–360 Ж монофазтай адил үр дүнтэй, гүйдлийн оргил бага.</p>" +
      "<p><b>Хүлцэл:</b> 50 Ом-д хүргэсэн энерги тохируулгаас ±3 Ж эсвэл ±15 % (аль их нь). <b>Синхрон кардиоверс:</b> цохилт R оргилоос ≤ 60 мс-д; T долгионы (эмзэг үе) дээр буувал VF өдөөнө.</p>" +
      "<p><b>ESU:</b> 300–500 кГц (мэдрэл-булчинг цочроохгүй), CUT — тасралтгүй синус (CF ≈ 1.4–1.5), COAG — тасалдмал унтрах цуваа (CF 5–7, U<sub>оргил</sub> өндөр). P = U²/R; орчин үеийн ESU 100–1000 Ом-д P-г тогтмол барьж, бага R-д гүйдлийн, их R-д хүчдэлийн хязгаараар бууруулна. Хүлцэл ±20 % (IEC 60601-2-2). <b>REM:</b> хоёр хэсэгтэй дэвсгэрийн хагас хоорондын эсэргүүцлийг хэмжиж, суурь утгаас 40 %-иар өсвөл (дэвсгэр ховхорсон) гаралтыг хаана — гүйдлийн нягт J = I/A өсөж түлэгдэхээс сэргийлнэ.</p>" +
      "<p><b>Тэжээл:</b> эмнэлгийн тусгаарлах трансформатор (IEC 61558-2-15) газардуулгагүй IT сүлжээ үүсгэж, нэг газардлагын гэмтэлд тэжээлийг тасалдуулахгүй; LIM нь аюултай гүйдлийг хянаж ≥ 5 мА-д дохиолно. Төхөөрөмжийн тэжээлийн блок 2×MOPP тусгаарлагатай.</p>",
    safety: "Дефибриллятор 2–5 кВ хүчдэлтэй — сэлүүрийг зөвхөн анализаторын хавтан эсвэл өвчтөн дээр тавьж цэнэглэнэ; «БҮГД ХОЛДООРОЙ» гэж анхааруулна; цэнэглэсэн аппаратыг агаарт цохихгүй, дотооддоо цэнэг хаяна (disarm). Засварын үед их бие нээлттэй бол конденсатор цэнэгтэй байж болно — цэнэг хаягч резистороор шалгана. ESU — шатамхай орчин (спирт, O₂) хориотой; буцах электрод бүрэн наалдсан байх.",
    steps: ["Тэжээлийн блок, батерей, тусгаарлах трансформаторыг шалгана", "Энергийг сонгож конденсаторыг цэнэглэнэ (цэнэглэх хугацааг бүртгэ)", "50 Ом ачаалалд цохилт өгч хүргэсэн энергийг хүлцэлтэй харьцуулна", "25–175 Ом-д дараалан хэмжиж Lown ба BTE-г харьцуулна", "SYNC горимд синхроны саатлыг хэмжинэ (≤ 60 мс)", "ESU-ийн нэрлэсэн ачаалалд чадлыг хэмжинэ", "P–R муруйг 10–2000 Ом-д байгуулж REM-ийг туршина", "Гэмтэл оруулж илрүүлэн дүгнэлт гаргана"],
    params: [
      { k: "dev", n: "Төхөөрөмж", opts: [["bi", "Дефибриллятор — хоёр фаз (BTE)"], ["mono", "Дефибриллятор — монофаз (Lown)"], ["esu", "Электрохирургийн аппарат (ESU)"]], v: "bi" },
      { k: "set", n: "Тохируулга: энерги, Ж (дефиб) / чадал, Вт (ESU)", min: 2, max: 360, step: 1, v: 150 },
      { k: "R", n: "Ачааллын эсэргүүцэл (өвчтөн / анализатор)", u: "Ом", min: 10, max: 2000, step: 5, v: 50 },
      { k: "sync", n: "SYNC (синхрон кардиоверс)", bool: true, v: false },
      { k: "rhy", n: "Анализаторын ЭКГ симулятор", opts: [["sinus", "Синус 75/мин"], ["af", "Тосгуурын жирвэгнээ"], ["vt", "VT 180/мин"], ["vf", "VF"]], v: "sinus" },
      { k: "esuM", n: "ESU горим", opts: [["cut", "CUT (зүсэх)"], ["blend", "BLEND"], ["coag", "COAG (коагуляц)"]], v: "cut" },
      { k: "pad", n: "Буцах электродын наалдац (REM)", u: "%", min: 5, max: 100, step: 1, v: 100 },
      { k: "fault", n: "Гэмтэл оруулах", opts: Object.entries(FL), v: "none" },
    ],
    actions: [{ k: "a1", n: "Цэнэглэх", icon: "bolt", pri: true }, { k: "a2", n: "Цохилт өгөх", icon: "zap" }, { k: "a3", n: "Цэнэг хаях (disarm)", icon: "x" }, { k: "auto", n: "Импедансын дараалал 25…175 Ом", icon: "play" }, { k: "psu", n: "Тэжээл / батерей шалгах", icon: "timer" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, мс", y: "i, А", type: "line", series: [{ n: "сүүлийн цохилт", c: "#e11d48" }, { n: "өмнөх", c: "#94a3b8" }] },
    cols: ["Төхөөрөмж", "R, Ом", "Тохируулга", "Хэмжсэн", "U_оргил, В", "I, А", "Нэмэлт", "Дүгнэлт"],
    view: { pos: [0.6, 9.0, 17.8], target: [0.4, 2.6, -0.4] },
    reset() {
      st = "idle"; Uc = 0; Ut = 0; last = prev = null; pts = []; esuPts = []; esuOn = false; fireAt = -1; flash = 0; remAlarm = false; R.seed(911); PH.reset(tt); PH.set({ rhythm: X.p.rhy, hr: 75 }); ecgTr.clear(); syncMk.length = 0;
      X.plotClear(); X.result(null); I.onParam("dev", X.p.dev); dirty = true;
    },
    onParam(k, v) {
      if (k === "dev") { if (st !== "idle") { st = "idle"; Uc = 0; X.note("Төхөөрөмж солиход цэнэгийг дотооддоо хаялаа"); } esuOn = false; relabel(); X.chartCfg(isDef() ? { x: "t, мс", y: "i, А", type: "line", series: [{ n: "сүүлийн цохилт", c: "#e11d48" }, { n: "өмнөх", c: "#94a3b8" }] } : { x: "Rₗ, Ом", y: "P, Вт", type: "scatter", series: [{ n: "хэмжсэн P", c: "#e11d48" }] });
        if (isDef() && last) { X.plotSet(0, last.pts); X.plotSet(1, prev ? prev.pts : []); } if (!isDef()) X.plotSet(0, esuPts.map((p) => [p.R, p.P])); X.look(isDef() ? [-3.0, 2.6, 0.2] : [3.8, 2.6, 0.3]); }
      if (k === "set" && st !== "idle" && isDef()) { st = "idle"; Uc = 0; X.note("Энерги өөрчлөгдсөн тул цэнэгийг хаялаа — дахин цэнэглэ", true); }
      if (k === "rhy") PH.set({ rhythm: v, hr: v === "vt" ? 180 : v === "af" ? 96 : 75 });
      if (k === "sync" && v && X.p.rhy === "vf") X.note("VF-д синхрон цохилт гарахгүй (R долгион байхгүй)", true);
      dirty = true;
    },
    onAction(k) {
      if (isDef()) { if (k === "a1") charge(); else if (k === "a2") shock(); else if (k === "a3") { if (st !== "idle") X.note("Цэнэгийг дотоод резистороор хаялаа"); st = "idle"; Uc = 0; } }
      else { if (k === "a1") { esuOn = !esuOn; relabel(); if (esuOn && remAlarm && X.p.fault !== "rem") X.note("REM дохиолол — гаралт хориглогдлоо", true); } else if (k === "a2") esuRec(); else if (k === "a3") { const z = remZ(); X.row(["REM", "—", "Z₀ 15 Ом", `${nf(z, 1)} Ом`, "—", "—", `ΔZ ${nf((z / 15 - 1) * 100, 0)} %`, (z > 21) === remAlarm ? "OK" : "ТЭНЦЭЭГҮЙ"]); if (X.p.fault === "rem" && z > 21) X.note("REM дохиолол өгөхгүй байна — хяналтын хэлхээ гэмтэлтэй! Аппаратыг ашиглалтаас гаргана", true); X.step(6); } }
      if (k === "auto") auto(); else if (k === "psu") psu(); else if (k === "chk") verdict();
      dirty = true;
    },
    tick(dt) {
      tt += dt; acc += dt; while (acc >= 0.008) { acc -= 0.008; const ts = tt - acc; PH.heart(ts, H); epot(H, EP); ecgTr.push(EP.LL - EP.RA + R.g() * 0.01); ns++; const lr = PH.lastR(ts); if (lr.t !== lastMk && ts - lr.t < 0.03) { lastMk = lr.t; syncMk.push({ k: ecgTr.i - 1, s: ns }); } }
      while (syncMk.length && ns - syncMk[0].s > ecgTr.n - 12) syncMk.shift();
      if (st === "charging") { chT += dt; Uc = Ut * Math.sqrt(clamp(chT / chDur, 0, 1)); if (chT >= chDur) { st = "ready"; armT = 30; X.note(`Бэлэн: цэнэглэх хугацаа ${nf(chDur, 1)} с${chDur > 15 ? " — 15 с-ээс урт!" : ""}`, chDur > 15); X.row([mono() ? "Lown" : "BTE", "—", `${Esel()} Ж`, `t_цэнэг ${nf(chDur, 1)} с`, nf(Ut, 0), "—", "цэнэглэлт", chDur <= 15 ? "OK" : "ТЭНЦЭЭГҮЙ"]); } }
      if (st === "ready" || st === "waitR") { armT -= dt; if (armT <= 0) { st = "idle"; Uc = 0; X.note("30 с-ийн дотор цохилт өгөөгүй — аюулгүйн үүднээс цэнэгийг автоматаар хаялаа"); } }
      if (st === "waitR" && tt >= fireAt) { const sd = fireAt - rT; fire(sd); }
      chM.emissiveIntensity = st === "charging" ? 0.6 + 0.6 * Math.sin(tt * 12) : 0; shM.emissiveIntensity = st === "ready" || st === "waitR" ? 0.8 + 0.8 * Math.sin(tt * 9) : 0;
      lSync.set(!!X.p.sync && (tt % 0.8 < 0.4)); knob.rotation.z = -Esel() / 360 * 4.5;
      flash = Math.max(0, flash - dt); plM.emissiveIntensity = flash * 6;
      const e = esu(Rp()); remAlarm = remZ() > 21 && X.p.fault !== "rem"; const on = esuOn && !remAlarm && !isDef();
      lRem.set(true, remAlarm ? "#ef4444" : "#22c55e"); spark.scale.setScalar(on && Math.random() < 0.7 ? 0.6 + Math.random() * (e.cf / 3) : 1e-4); tipM.emissiveIntensity = on ? 1.2 : 0; PU.set(on, 0.5 + e.I); PU.tick(dt);
      nz = 1 + R.g() * 0.004;
      setL(lbD, isDef() ? (st === "charging" ? `Цэнэглэж байна ${nf(Uc, 0)} В` : st === "ready" ? `БЭЛЭН ${Esel()} Ж` : last ? `${nf(last.E, 1)} Ж хүргэсэн` : "Дефибриллятор") : "Дефибриллятор");
      setL(lbE, !isDef() ? (on ? `${e.M.sh} ${nf(e.P, 0)} Вт → ${nf(Rp(), 0)} Ом` : remAlarm ? "REM ALARM" : "ESU бэлэн") : "ESU");
      if (gDraw(dt)) { drawDef(); drawEsu(); }
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read() {
      const c = dcfg(), e = esu(Rp());
      if (isDef()) return [["Төлөв", { idle: "цэнэггүй", charging: "цэнэглэж байна", ready: "бэлэн", waitR: "R хүлээж байна" }[st]], ["Конденсатор C", nf(c.C * 1e6, 1), "мкФ"], ["U конденсатор", nf(Uc, 0), "В"], ["Хадгалсан E = ½CU²", nf(0.5 * c.C * Uc * Uc, 1), "Ж"],
        ["Тохируулсан E", Esel(), "Ж"], ["Өвчтөний R", nf(Rp(), 0), "Ом"], ["Дотоод Rᵢ", nf(c.Ri, 0), "Ом"], ["Хүргэсэн E (сүүлийн)", last ? nf(last.E, 1) : "—", "Ж"], ["Iₘ / Uₘ", last ? `${nf(last.Ip, 1)} А / ${nf(last.Up, 0)} В` : "—"],
        ["Импульсын үргэлжлэх", last ? nf(last.dur, 1) : "—", "мс"], ["Хүлцэл", `±${nf(tol(Esel()), 1)}`, "Ж"], ["Синхрон саатал", last?.sd != null ? nf(last.sd * 1000, 0) : "—", "мс"]];
      return [["Горим", e.M.n], ["Тохируулга", nf(e.P0, 0), "Вт"], ["Ачаалал Rₗ", nf(Rp(), 0), "Ом"], ["P (Rₗ)", nf(e.P, 1), "Вт"], ["U_rms / U_оргил", `${nf(e.V, 0)} / ${nf(e.Vp, 0)} В`], ["I_rms", nf(e.I, 3), "А"], ["Оргилын коэф. CF", nf(e.cf, 1)],
        ["REM Z", nf(remZ(), 1), "Ом"], ["REM төлөв", remAlarm ? "ДОХИОЛОЛ" : "хэвийн"], ["Гаралт", esuOn && !remAlarm ? "идэвхтэй" : "унтраалттай"]];
    },
    busy: () => st !== "idle" || esuOn,
    snap: () => ({ pts, esuPts, last, prev, esuOn }),
    load(s) { if (!s) return; pts = Array.isArray(s.pts) ? s.pts : []; esuPts = Array.isArray(s.esuPts) ? s.esuPts : []; last = s.last || null; prev = s.prev || null; esuOn = !!s.esuOn; relabel(); if (last && isDef()) X.plotSet(0, last.pts); dirty = true; },
  };
  shadow(DF.g); shadow(ES.g);
  return I;
};

/* ======================= ecg — 12 холболтын ЭКГ төхөөрөмж ======================= */
ME.ecg = (X) => {
  const PH = Physio(202), R = rng(5021), FS = 500, NB = FS * 10;
  const buf = LEADS.map(() => new Float32Array(NB)); let bi = 0, tt = 0, acc = 0, quiz = null, qn = 0, calT = -1, calRec = null, cal = [], meas = null, frozen = false, dirtyF = true, nrec = 0;
  const lt = Trace(500), Rts = []; let lastRt = -1;
  const ART = { none: "Артефактгүй", muscle: "Булчингийн чичиргээ (EMG)", wander: "Суурь шугам хазайх (амьсгал)", mains: "50 Гц саад (хамгаалалтгүй кабель)", rl: "RL (газардуулгын) электрод салсан",
    dry: "LA электрод хуурай (150 кОм)", cmrr: "Өсгөгч гэмтсэн: CMRR 100 → 54 дБ", loff: "LA электрод салсан", swap: "RA ↔ LA солигдсон", gain: "Өсгөлтийн алдаа (−15 %)" };
  const FLT = { diag: { n: "Оношилгоо 0.05–150 Гц", hp: 0.05, lp: 150 }, st: { n: "ST 0.05–40 Гц", hp: 0.05, lp: 40 }, mon: { n: "Монитор 0.5–40 Гц", hp: 0.5, lp: 40 } };
  // шүүлтүүр: HP (1-р эрэмбэ), LP (Баттерворт биквад), 50 Гц notch (Q = 6) — холболт бүрт төлөвтэй
  let cf = null; const fs = LEADS.map(() => new Float64Array(12)), fsC = new Float64Array(12);
  function design() {
    const f = FLT[X.p.filt] || FLT.diag, dt = 1 / FS, rc = 1 / (TAU * f.hp), a = rc / (rc + dt);
    const bq = (type, f0, Q) => { const w = TAU * f0 / FS, cs = Math.cos(w), al = Math.sin(w) / (2 * Q), a0 = 1 + al;
      return type === "lp" ? [(1 - cs) / 2 / a0, (1 - cs) / a0, (1 - cs) / 2 / a0, -2 * cs / a0, (1 - al) / a0] : [1 / a0, -2 * cs / a0, 1 / a0, -2 * cs / a0, (1 - al) / a0]; };
    cf = { a, lp: bq("lp", f.lp, Math.SQRT1_2), nt: bq("nt", 50, 6), on: !!X.p.notch, f };
  }
  const filt = (i, x) => filtS(fs[i], x);
  function filtS(s, x) { const c = cf; let y = c.a * (s[0] + x - s[1]); s[1] = x; s[0] = y;
    const b = c.lp, z = b[0] * y + b[1] * s[2] + b[2] * s[3] - b[3] * s[4] - b[4] * s[5]; s[3] = s[2]; s[2] = y; s[5] = s[4]; s[4] = z; y = z;
    if (c.on) { const n = c.nt, w = n[0] * y + n[1] * s[6] + n[2] * s[7] - n[3] * s[8] - n[4] * s[9]; s[7] = s[6]; s[6] = y; s[9] = s[8]; s[8] = w; y = w; } return y; }
  // давтамжийн хариу |H(f)|, дБ
  function resp(f) { const w = TAU * f / FS, z1 = [Math.cos(w), -Math.sin(w)], z2 = [Math.cos(2 * w), -Math.sin(2 * w)];
    const bqH = (b) => { const nr = b[0] + b[1] * z1[0] + b[2] * z2[0], ni = b[1] * z1[1] + b[2] * z2[1], dr = 1 + b[3] * z1[0] + b[4] * z2[0], di = b[3] * z1[1] + b[4] * z2[1]; return Math.hypot(nr, ni) / Math.hypot(dr, di); };
    const hp = cf.a * Math.hypot(1 - z1[0], -z1[1]) / Math.hypot(1 - cf.a * z1[0], -cf.a * z1[1]); return 20 * lg(hp * bqH(cf.lp) * (cf.on ? bqH(cf.nt) : 1)); }
  const Ze = { RA: 8, LA: 12, LL: 10, RL: 9, V1: 14, V2: 11, V3: 9, V4: 13, V5: 10, V6: 12 }, ph = {}; ELS.forEach((k, i) => (ph[k] = i * 0.9));
  const H3 = [0, 0, 0], E = {}, Ld = new Array(12);
  function sample(t) {
    PH.heart(t, H3); epot(H3, E); const a = X.p.art, w50 = Math.sin(TAU * 50 * t);
    const Vcm = a === "rl" ? 5000 : a === "mains" ? 1000 : 100, cmrr = a === "cmrr" ? 2e-3 : 1e-5;
    for (const k of ELS) { const z = k === "LA" && a === "dry" ? 150 : Ze[k]; E[k] += Vcm * (z / 1e4) * Math.sin(TAU * 50 * t + ph[k] * 0.02);
      if (a === "wander") E[k] += (k[0] === "V" ? 0.7 : 0.35) * Math.sin(TAU * 0.22 * t + ph[k]) + 0.25 * Math.sin(TAU * 0.07 * t + ph[k] * 2);
      if (a === "muscle" && (k === "RA" || k === "LA" || k === "LL")) E[k] += R.g() * (k === "LL" ? 0.03 : 0.07); }
    if (a === "loff") E.LA = 2 * Math.sin(TAU * 0.6 * t) + Vcm * 0.4 * w50;
    if (a === "swap") { const q = E.RA; E.RA = E.LA; E.LA = q; }
    leads12(E, Ld); const g = a === "gain" ? 0.85 : 1, cv = calT >= 0 && calT < 0.2 ? 1 : 0;
    for (let i = 0; i < 12; i++) { let v = (Ld[i] + cv) * g + Vcm * cmrr * w50 + R.g() * 0.008; v = filt(i, v);
      if (a === "loff" && i !== 1) v = 0; buf[i][bi] = v; }
    bi = (bi + 1) % NB;
  }
  const at = (i, back) => buf[i][(bi - 1 - back + NB * 4) % NB]; // back — хэдэн дээжийн өмнө

  /* ---- 3D ---- */
  const couch = new T.Group(); couch.add(X.rbox(9.0, 0.35, 3.2, 0.12, "#94a3b8", { r: 0.5 })); couch.children[0].position.y = 0.8; const mat = X.rbox(8.8, 0.2, 3.0, 0.1, "#e0f2fe", { r: 0.8 }); mat.position.y = 1.12; couch.add(mat);
  [[-4, -1.3], [4, -1.3], [-4, 1.3], [4, 1.3]].forEach(([x, z]) => { const l = X.cyl(0.08, 0.08, 0.85, "#64748b", { m: 0.6, seg: 10 }); l.position.set(x, 0, z); couch.add(l); });
  X.add(couch, -1.8, 0, 0.6);
  const M = manikin(X, 0.5); X.add(M.g, -1.8, 1.32, 0.6); X.tag(M.g, "ЭКГ симулятортой сургалтын манекен: 10 электрод (IEC өнгө — RA улаан, LA шар, LL ногоон, RL хар; V1–V6)");
  const els = {}; ELS.forEach((k) => { els[k] = electrode(X, M, k); X.tag(els[k], `Электрод ${k}: ${{ RA: "баруун гар", LA: "зүүн гар", LL: "зүүн хөл", RL: "баруун хөл — газардуулга / DRL", V1: "4-р хавирга хоорондын зай, өвчүүний баруун ирмэг", V2: "4-р ХХЗ, өвчүүний зүүн ирмэг", V3: "V2–V4-ийн дунд", V4: "5-р ХХЗ, эгэмний дунд шугам", V5: "урд суганы шугам, V4-ийн түвшин", V6: "дунд суганы шугам, V4-ийн түвшин" }[k]}`); });
  const cart = trolley(X, 2.4, 1.8, 2.3, "#cbd5e1"); X.add(cart, 5.2, 0, 1.0);
  const DV = mdev(X, { w: 2.3, h: 1.0, d: 1.5, c: "#f1f5f9", screen: { w: 1.6, h: 0.72, x: -0.25, y: 0.55, px: 560 }, label: "ECG-12", lx: 0.85, ly: 0.75 }); DV.g.rotation.x = -0.25; X.add(DV.g, 5.2, 2.4, 1.0);
  X.tag(DV.g, "12 холболтын ЭКГ аппарат: дифференциал өсгөгч (Z_in ≥ 10 МОм, CMRR ≥ 100 дБ), DRL, шүүлтүүр, 25/50 мм/с, 10 мм/мВ, дулааны принтер");
  const jb = X.rbox(0.5, 0.3, 0.4, 0.06, "#1f2937"); X.add(jb, 2.9, 1.25, 2.0); X.tag(jb, "Өвчтөний кабелийн салаалагч (10 утас, хамгаалалттай, дефибрилляцид тэсвэртэй резистортой)");
  ELS.forEach((k) => { const p = toLocal(X, M.at(k)); X.wire([p[0], p[1] + 0.05, p[2]], [2.9, 1.4, 2.0], ECOL[k], { sag: 0.35, r: 0.016 }); });
  X.wire([3.1, 1.4, 2.0], [4.4, 2.6, 1.6], "#1f2937", { sag: 0.6, r: 0.045 });
  const bd = board(X, 7.6, 3.8, { px: 1400, y: 1.5 }); X.add(bd.g, 1.2, 0, -2.75); X.tag(bd.g, "Хэвлэсэн 12 холболтын ЭКГ (3×4 + II холболтын хэмнэлийн зурвас)");
  const lb = X.label("", [5.2, 3.9, 1.0]);

  /* ---- зураг ---- */
  const LAY = [["I", "aVR", "V1", "V4"], ["II", "aVL", "V2", "V5"], ["III", "aVF", "V3", "V6"]];
  function header() { const s = meas; return `${+X.p.speed} мм/с · ${+X.p.gain} мм/мВ · ${cf.f.n}${cf.on ? " · 50 Гц ~" : ""}` + (s ? `   |   HR ${s.hr} · PR ${s.pr} · QRS ${s.qrs} · QT/QTc ${s.qt}/${s.qtc} мс · тэнхлэг ${s.ax}°` : ""); }
  function drawPaper() {
    bd.scr.set((c, W, H) => {
      const pm = (W - 24) / 250, gm = +X.p.gain, sp = +X.p.speed, Tw = 250 / sp, top = 52, rh = (H - top - 8) / 4;
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); paper(c, 12, top, W - 24, H - top - 8, pm);
      txt(c, header(), 14, 26, { f: F(24, 800), c: "#7f1d1d" });
      if (quiz) chip(c, "ДААЛГАВАР: хэмнэлийг тодорхойл", W - 360, 26, "#7c3aed", "#fff", 18);
      if (X.p.art === "loff") chip(c, "LEAD OFF: LA", W - 210, 26, "#dc2626", "#fff", 18);
      const ns = Math.round(Tw * FS), seg = ns / 4, sx = (W - 24) / ns;
      c.save(); c.beginPath(); c.rect(12, top, W - 24, H - top - 8); c.clip(); c.strokeStyle = "#111827"; c.lineWidth = 1.6; c.lineJoin = "round";
      const trace = (li, s0, s1, x0, yb) => { c.beginPath(); for (let s = s0; s < s1; s++) { const v = at(li, ns - 1 - s), x = x0 + (s - s0) * sx, y = yb - v * gm * pm; s === s0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); };
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const li = LEADS.indexOf(LAY[r][k]), x0 = 12 + k * seg * sx, yb = top + rh * (r + 0.62);
        trace(li, Math.round(k * seg), Math.round((k + 1) * seg), x0, yb); txt(c, LAY[r][k], x0 + 8, top + rh * r + 18, { f: F(19, 800), c: "#1e3a8a", halo: "#fff7f7" });
        if (k) { c.strokeStyle = "#111827"; c.beginPath(); c.moveTo(x0, yb - 6 * pm); c.lineTo(x0, yb + 6 * pm); c.stroke(); } }
      trace(1, 0, ns, 12, top + rh * 3.62); txt(c, "II", 20, top + rh * 3 + 18, { f: F(19, 800), c: "#1e3a8a", halo: "#fff7f7" });
      c.restore();
      txt(c, `1 жижиг нүд = 1 мм = ${nf(1000 / sp, 0)} мс × ${nf(1 / gm, 2)} мВ`, W - 16, H - 18, { f: F(15, 700), c: "#991b1b", a: "right", halo: "#fff7f7" });
    });
  }
  const gD = gate(3), gS = gate(12);
  function drawDev() {
    DV.scr.set((c, W, H) => {
      txt(c, `II · ${+X.p.speed} мм/с · ${cf.f.n}`, 10, 16, { f: F(16, 700), c: "#86efac" });
      drawTrace(c, lt, 6, 30, W - 12, H * 0.55, -0.8, 1.8, "#4ade80", 2);
      const hr = hrNow(); txt(c, hr ? String(hr) : "---", W - 14, H * 0.83, { f: FM(46), c: "#4ade80", a: "right" }); txt(c, "HR", W - 120, H * 0.75, { f: F(16, 800), c: "#86efac", a: "right" });
      txt(c, quiz ? "Хэмнэл: ?" : (RHY.find((r) => r[0] === X.p.rhythm) || RHY[0])[1], 10, H * 0.78, { f: F(18, 700), c: "#e2e8f0" });
      if (X.p.art === "loff") chip(c, "LA OFF", 10, H - 18, "#dc2626", "#fff", 15); if (calT >= 0) chip(c, "CAL 1 mV", 100, H - 18, "#2563eb", "#fff", 15);
    });
  }
  function hrNow() { if (Rts.length < 3) return 0; const n = Math.min(6, Rts.length - 1), d = (Rts[Rts.length - 1] - Rts[Rts.length - 1 - n]) / n; return tt - Rts[Rts.length - 1] > 3 ? 0 : Math.round(60 / d); }
  function plotResp() { const p = []; for (let x = -2.3; x <= 2.39; x += 0.03) p.push([+x.toFixed(2), Math.max(-60, resp(10 ** x))]); X.plotSet(0, p); }

  /* ---- үйлдлүүд ---- */
  function measure() {
    const S = PH.S, rh = quiz ? quiz.rh : X.p.rhythm, hr = hrNow(); if (rh === "vf" || rh === "asys") { X.row([quiz ? "Хэмжилт (?)" : "Хэмжилт", "—", "—", "—", "—", "—", rh === "vf" ? "QRS илрэхгүй — эмх замбараагүй долгион" : "Шулуун шугам"]); return; }
    // тэнхлэг: I ба aVF-ийн QRS-ийн цэвэр далайц (сүүлийн R-ийн ±80 мс)
    const back = Math.round((tt - (Rts[Rts.length - 1] ?? tt)) * FS); let mxI = -9, mnI = 9, mxF = -9, mnF = 9;
    for (let s = back - 40; s <= back + 40; s++) { if (s < 0) continue; const a = at(0, s), f = at(5, s); mxI = Math.max(mxI, a); mnI = Math.min(mnI, a); mxF = Math.max(mxF, f); mnF = Math.min(mnF, f); }
    const nI = mxI + mnI, nF = (mxF + mnF) / 0.866, ax = Math.round(Math.atan2(nF, nI) / D2R), wide = rh === "vt" || rh === "avb3", RR = hr ? 60 / hr : 1;
    const qrs = Math.round((wide ? 150 : S.qrs * 1.0) + R.g() * 3), qt = Math.round((wide ? 440 : 400 * Math.sqrt(clamp(60 / S.hr, 0.3, 2))) + R.g() * 4), qtc = Math.round(qt / Math.sqrt(RR));
    const pr = rh === "af" || rh === "afl" || rh === "vt" || rh === "avb3" ? "—" : String(Math.round((rh === "avb1" ? 280 : S.pr) + R.g() * 3));
    meas = { hr: hr || "—", pr, qrs, qt, qtc, ax: (ax > 0 ? "+" : "") + ax };
    X.row([quiz ? "Хэмжилт (?)" : "Хэмжилт", hr || "—", pr, qrs, `${qt}/${qtc}`, meas.ax, `I ${nf(nI, 2)} мВ, aVF ${nf(mxF + mnF, 2)} мВ (цэвэр QRS)`]);
    X.step(3); X.note(`Тэнхлэг ≈ ${meas.ax}° (хэвийн −30…+90°) · QTc (Базетт) = QT/√RR = ${qtc} мс`); dirtyF = true;
  }
  function calibrate() { calT = 0; fsC.fill(0); const g = X.p.art === "gain" ? 0.85 : 1; calRec = { mx: -9, end: 0 }; for (let k = 0; k < 100; k++) { const y = filtS(fsC, g); calRec.mx = Math.max(calRec.mx, y); calRec.end = y; } X.note("1 мВ стандарт импульсыг өсгөгчийн оролтод 200 мс өгч байна"); }
  function impCheck() { ELS.forEach((k) => { const z = X.p.art === "loff" && k === "LA" ? Infinity : k === "LA" && X.p.art === "dry" ? 150 : X.p.art === "rl" && k === "RL" ? Infinity : Ze[k] * (1 + R.g() * 0.05);
    if (k === "RA" || k === "LA" || k === "RL" || k === "V1") X.row(["Z электрод " + k, "—", "—", "—", "—", "—", Number.isFinite(z) ? `${nf(z, 1)} кОм ${z > 50 ? "— ӨНДӨР (арьс цэвэрлэ, гель)" : "— хэвийн"}` : "∞ — САЛСАН"]); });
    X.step(0); }
  function newQuiz() {
    const opts = RHY.map((r) => r[0]).filter((k) => k !== "asys"); qn++; const r2 = rng(777 + qn * 31); const rh = opts[Math.floor(r2() * opts.length) % opts.length];
    const hr = rh === "vt" ? 150 + Math.round(r2() * 50) : rh === "afl" ? 75 : rh === "avb3" ? 70 : 55 + Math.round(r2() * 50), axis = Math.round(-30 + r2() * 130);
    quiz = { rh, hr, axis }; PH.set({ rhythm: rh, hr, axis }); meas = null; X.note("Сохор даалгавар: хэмнэлийг таниад «Хэмнэл» сонголтоор хариултаа тэмдэглээд «Хариулт шалгах» дар"); X.step(5); dirtyF = true;
  }
  function answer() {
    if (!quiz) { X.note("Эхлээд «Сохор даалгавар» дарна", true); return; }
    const ok = X.p.rhythm === quiz.rh, nm = (k) => (RHY.find((r) => r[0] === k) || ["", k])[1];
    X.row(["Даалгавар №" + qn, quiz.hr, "—", "—", "—", quiz.axis, `Хариулт: ${nm(X.p.rhythm)} → ${ok ? "ЗӨВ" : "БУРУУ, зөв нь: " + nm(quiz.rh)}`]);
    X.note(ok ? "Зөв!" : "Буруу — зөв нь: " + nm(quiz.rh), !ok); if (ok) X.step(6);
    X.result(`<b>Даалгавар №${qn}:</b> ${nm(quiz.rh)}, HR ≈ ${quiz.hr}/мин, тэнхлэг ≈ ${quiz.axis}°. Шинж тэмдэг: ${HINT[quiz.rh] || ""}`);
    const q = quiz; quiz = null; X.setParam("rhythm", q.rh); X.setParam("hr", q.hr); X.setParam("axis", q.axis); dirtyF = true;
  }
  const HINT = { sinus: "QRS бүрийн өмнө P, PR 120–200 мс, RR тогтмол.", af: "P долгионгүй, жижиг f долгион, RR бүрэн жигд бус.", afl: "«Хөрөөний шүд» F долгион 300/мин (II, III, aVF-д сөрөг), 4:1 дамжуулалт.",
    avb1: "P бүрийн дараа QRS, гэхдээ PR > 200 мс.", avb3: "P ба QRS бие биеэсээ хамааралгүй (AV диссоциаци), өргөн QRS-тэй 35–40/мин орлох хэмнэл.", pvc: "Синус цохилт бүрийн дараа P-гүй өргөн QRS, нөхөх завсар.",
    vt: "Өргөн (> 120 мс) QRS, 120–250/мин, P-гүй, жигд.", vf: "Тодорхой QRS байхгүй, эмх замбараагүй хэлбэлзэл.", asys: "Шулуун шугам." };

  const I = {
    title: "Зүрхний цахилгаан бичлэгийн (ЭКГ) төхөөрөмж: 12 холболт, өсгөгч ба шүүлтүүр, артефакт, тэнхлэг, хэмнэл таних, калибровк",
    goal: "10 электродын потенциалаас <b>12 холболт</b> (Эйнтховен I, II, III; Голдбергер aVR, aVL, aVF; Вильсоны цээжний V1–V6) хэрхэн үүсэхийг ойлгож, <b>дифференциал өсгөгч</b> (CMRR, оролтын импеданс, DRL), <b>шүүлтүүр</b> (0.05–150 Гц оношилгоо, 0.5–40 Гц монитор, 50 Гц notch)-ийн нөлөө, <b>артефакт</b>-ыг таньж арилгах; <b>1 мВ калибровк</b>-оор өсгөлтийг шалгах; цахилгаан тэнхлэг, интервал (PR, QRS, QT/QTc)-ыг хэмжиж <b>хэмнэлийг таних</b>.",
    kit: ["12 холболтын ЭКГ аппарат (тэрэгтэй, дулааны принтер)", "Өвчтөний 10 утастай кабель", "Нэг удаагийн Ag/AgCl электрод, электродын гель", "ЭКГ симулятортой сургалтын манекен (өвчтөний симулятор)", "Миллиметрийн цаас, хэмжих циркуль"],
    theory: "<p><b>Холболтууд:</b> I = φ<sub>LA</sub> − φ<sub>RA</sub>, II = φ<sub>LL</sub> − φ<sub>RA</sub>, III = φ<sub>LL</sub> − φ<sub>LA</sub> (Эйнтховены хууль: II = I + III); aVR = φ<sub>RA</sub> − ½(φ<sub>LA</sub> + φ<sub>LL</sub>) г.м.; aVR + aVL + aVF = 0. Цээжний холболт V<sub>i</sub> = φ<sub>i</sub> − WCT, WCT = (φ<sub>RA</sub> + φ<sub>LA</sub> + φ<sub>LL</sub>)/3. RL — DRL (баруун хөлийн идэвхтэй газардуулга) нийтлэг хүчдэлийг бууруулна.</p>" +
      "<p><b>Өсгөгч:</b> 50 Гц саад нь нийтлэг хүчдэл U<sub>cm</sub>-ээс: U<sub>саад</sub> ≈ U<sub>cm</sub>·(ΔZ<sub>e</sub>/Z<sub>in</sub> + 1/CMRR). Z<sub>in</sub> ≥ 10 МОм, CMRR ≥ 100 дБ (IEC 60601-2-25), электродын эсэргүүцэл &lt; 10–20 кОм байх ёстой.</p>" +
      "<p><b>Шүүлтүүр:</b> HP 0.05 Гц — ST сегментийг гажуудуулахгүй (0.5 Гц HP нь суурийн хазайлтыг арилгах ч ST ба 1 мВ импульсыг «унжуулна»: e<sup>−2π·f·t</sup>); LP 150 Гц — оношилгоо, 40 Гц — булчингийн шуугиан бууруулна, гэхдээ QRS-ийн оргилыг багасгана. Notch 50 Гц.</p>" +
      "<p><b>Бичлэг:</b> 25 мм/с (1 мм = 40 мс, том нүд = 200 мс), 10 мм/мВ. HR = 1500 / (RR, мм). <b>Тэнхлэг</b> = atan2(aVF·2/√3, I) цэвэр QRS далайцаар (хэвийн −30…+90°). QTc = QT/√RR (Базетт), хэвийн &lt; 440–460 мс.</p>",
    safety: "Өвчтөний кабель нь дефибрилляцид тэсвэртэй (CF хэсэг, IEC 60601-2-25) — гэмтэлтэй кабель хэрэглэхгүй; электродыг арьсанд бүрэн наана; ЭКГ аппаратыг эмнэлгийн газардуулгатай розеткад залгана. Энэ лабораторид оношилгоо биш — төхөөрөмжийн ажиллагааг судална.",
    steps: ["Электродын эсэргүүцлийг шалгана (< 50 кОм)", "1 мВ калибровк: 10 мм өндөр, тэгш оройтой эсэхийг шалгана", "Шүүлтүүр, notch, хурд, өсгөлтийг сольж нөлөөг ажиглана", "Автомат хэмжилт: HR, PR, QRS, QT/QTc, тэнхлэг", "Артефакт бүрийг оруулж эх үүсвэрийг тайлбарлана", "Сохор даалгавар: хэмнэлийг тодорхойлно", "Хариултаа шалгана"],
    params: [
      { k: "rhythm", n: "Хэмнэл (симулятор / таны хариулт)", opts: RHY, v: "sinus" },
      { k: "hr", n: "Зүрхний цохилт", u: "/мин", min: 30, max: 220, step: 1, v: 72 },
      { k: "axis", n: "Цахилгаан тэнхлэг", u: "°", min: -90, max: 180, step: 5, v: 60 },
      { k: "filt", n: "Шүүлтүүр", opts: Object.entries(FLT).map(([k, v]) => [k, v.n]), v: "diag" },
      { k: "notch", n: "50 Гц notch шүүлтүүр", bool: true, v: false },
      { k: "speed", n: "Цаасны хурд", opts: [["25", "25 мм/с"], ["50", "50 мм/с"]], v: "25" },
      { k: "gain", n: "Өсгөлт", opts: [["5", "5 мм/мВ"], ["10", "10 мм/мВ"], ["20", "20 мм/мВ"]], v: "10" },
      { k: "art", n: "Артефакт / гэмтэл", opts: Object.entries(ART), v: "none" },
    ],
    actions: [{ k: "imp", n: "Электродын эсэргүүцэл", icon: "check" }, { k: "cal", n: "1 мВ калибровк", icon: "zap", pri: true }, { k: "meas", n: "Автомат хэмжилт", icon: "rec" }, { k: "print", n: "Хэвлэх (зогсоох / үргэлжлүүлэх)", icon: "pause" }, { k: "quiz", n: "Сохор хэмнэл (даалгавар)", icon: "shuffle" }, { k: "ans", n: "Хариулт шалгах", icon: "check" }],
    chart: { x: "lg f (Гц)", y: "|H(f)|, дБ", type: "line", series: [{ n: "шүүлтүүрийн давтамжийн хариу", c: "#2563eb" }], yr: [-45, 3], lines: [{ y: -3, n: "−3 дБ", c: "#e11d48" }, { x: lg(50), n: "50 Гц", c: "#7c3aed" }] },
    cols: ["Үйлдэл", "HR, /мин", "PR, мс", "QRS, мс", "QT/QTc, мс", "Тэнхлэг, °", "Тайлбар"],
    view: { pos: [1.0, 7.0, 12.4], target: [0.8, 2.6, -1.0] },
    reset() { quiz = null; meas = null; cal = []; calT = -1; frozen = false; PH.reset(tt); PH.set({ rhythm: X.p.rhythm, hr: +X.p.hr, axis: +X.p.axis }); design(); fs.forEach((s) => s.fill(0)); buf.forEach((b) => b.fill(0)); lt.clear(); Rts.length = 0; X.result(null); plotResp(); dirtyF = true; X.act("print", { on: false }); },
    onParam(k, v) {
      if (k === "rhythm" || k === "hr" || k === "axis") { if (quiz) { if (k === "rhythm") X.note("Даалгаврын үед энэ сонголт таны хариулт болно — «Хариулт шалгах» дар"); return; } PH.set({ rhythm: X.p.rhythm, hr: +X.p.hr, axis: +X.p.axis }); meas = null; }
      if (k === "filt" || k === "notch") { design(); plotResp(); X.step(2); }
      if (k === "art" && v !== "none") X.step(4);
      if (k === "speed" || k === "gain") X.step(2);
      dirtyF = true;
    },
    onAction(k) {
      if (k === "imp") impCheck(); else if (k === "cal") calibrate(); else if (k === "meas") measure(); else if (k === "quiz") newQuiz(); else if (k === "ans") answer();
      else if (k === "print") { frozen = !frozen; X.act("print", { on: frozen }); if (frozen) { nrec++; drawPaper(); X.note("Цаасан дээр хэвлэлээ — графикийг уншиж RR, PR, QRS-ийг мм-ээр хэмж"); } }
    },
    tick(dt) {
      tt += dt; acc += dt; let n = 0;
      while (acc >= 1 / FS && n < 200) { acc -= 1 / FS; n++; const ts = tt - acc; sample(ts); if (calT >= 0) calT += 1 / FS;
        if (n % 4 === 0) lt.push(at(1, 0)); const lr = PH.lastR(ts); if (lr.t !== lastRt && ts - lr.t < 0.05 && lr.t > 0) { lastRt = lr.t; Rts.push(lr.t); if (Rts.length > 12) Rts.shift(); } }
      if (calT >= 0.45) { const gm = +X.p.gain, hmm = calRec.mx * gm, droop = (1 - calRec.end / Math.max(1e-6, calRec.mx)) * 100; calT = -1; cal.push(hmm);
        X.row(["1 мВ калибровк", "—", "—", "—", "—", "—", `өндөр ${nf(hmm, 1)} мм (хүлээгдэх ${gm} мм, ±5 %), оройн унжилт ${nf(droop, 1)} %`]); X.step(1);
        X.note(Math.abs(hmm / gm - 1) > 0.05 ? `Калибровкийн алдаа ${nf((hmm / gm - 1) * 100, 1)} % — өсгөгчийг тохируулна!` : droop > 10 ? `Орой ${nf(droop, 0)} % унжсан — HP ${cf.f.hp} Гц нь ST-г гажуудуулна` : "Калибровк хэвийн", Math.abs(hmm / gm - 1) > 0.05 || droop > 10); }
      if (frozen && !dirtyF) { /* хэвлэсэн цаас тогтвортой */ } else if (gD(dt) || dirtyF) { dirtyF = false; if (!frozen) drawPaper(); }
      if (gS(dt)) drawDev();
      setL(lb, quiz ? "Хэмнэл: ?" : `${hrNow() || "---"} /мин · ${X.p.art !== "none" ? ART[X.p.art] : "артефактгүй"}`);
    },
    read() {
      const r = [], li = (n) => at(LEADS.indexOf(n), 0);
      r.push(["Хэмнэл", quiz ? "? (даалгавар)" : (RHY.find((x) => x[0] === X.p.rhythm) || RHY[0])[1]], ["HR (аппарат)", hrNow() || "—", "/мин"]);
      r.push(["I / II / III (одоо)", `${nf(li("I"), 2)} / ${nf(li("II"), 2)} / ${nf(li("III"), 2)} мВ`], ["I + III − II (Эйнтховен)", nf(li("I") + li("III") - li("II"), 3), "мВ"], ["aVR + aVL + aVF", nf(li("aVR") + li("aVL") + li("aVF"), 3), "мВ"]);
      r.push(["Шүүлтүүр", cf.f.n + (cf.on ? " + notch" : "")], ["|H| 0.5 Гц / 50 Гц / 100 Гц", `${nf(resp(0.5), 1)} / ${nf(resp(50), 1)} / ${nf(resp(100), 1)} дБ`], ["Хурд / өсгөлт", `${X.p.speed} мм/с · ${X.p.gain} мм/мВ`]);
      r.push(["50 Гц нийтлэг U_cm", X.p.art === "rl" ? "5 В (DRL-гүй)" : X.p.art === "mains" ? "1 В" : "0.1 В", ""], ["Калибровк (сүүлийн)", cal.length ? nf(cal[cal.length - 1], 1) : "—", cal.length ? "мм" : ""]);
      if (meas) r.push(["Хэмжилт", `PR ${meas.pr} · QRS ${meas.qrs} · QTc ${meas.qtc} мс · ${meas.ax}°`]);
      return r;
    },
    busy: () => !!quiz || calT >= 0,
    snap: () => ({ quiz, qn, meas, cal }),
    load(s) { if (!s) return; quiz = s.quiz || null; qn = +s.qn || 0; meas = s.meas || null; cal = Array.isArray(s.cal) ? s.cal : []; if (quiz) PH.set({ rhythm: quiz.rh, hr: quiz.hr, axis: quiz.axis }); dirtyF = true; },
  };
  shadow(couch); shadow(M.g);
  return I;
};

/* ======================= mon — өвчтөний хяналтын монитор ======================= */
ME.mon = (X) => {
  const PH = Physio(404), R = rng(4041);
  const trE = Trace(600), trP = Trace(600), trR = Trace(300); let tt = 0, acc = 0, accR = 0, Rts = [], lastRt = -1;
  // SpO₂: улаан (660 нм) ба ИУ (940 нм) PPG — сүүлийн 3 с-ийн AC/DC
  const W3 = 375, red = new Float32Array(W3), ir = new Float32Array(W3); let wi = 0, spo2 = null, Rrat = NaN, piM = 0, spT = 0;
  // NIBP
  let nb = null, nbRes = null, nbList = [];
  // амьсгал
  let lastBr = -99, brs = [], zPrev = 0, zUp = false, rrM = 0;
  let alarms = [], ack = 0, dirtyB = true, alC = "";
  const ARTS = { none: "Хэвийн", vf: "Симулятор: ховдлын фибрилляц (VF)", asys: "Симулятор: асистол", motion: "Хөдөлгөөн (гар сэгсрэх)", polish: "Хумсны хар будаг", ambient: "Гадны хүчтэй гэрэл", lowperf: "Хүйтэн мөч (перфузи бага)", off: "SpO₂ мэдрэгч унасан", coHb: "CO хордлого (COHb 15 %)", temp: "Температурын мэдрэгч тасарсан", lead: "ЭКГ электрод салсан" };
  const CUFF = { ok: { n: "Зөв (бугуйн тойргийн 40 %)", d: 0 }, small: { n: "Хэт жижиг манж", d: 1 }, large: { n: "Хэт том манж", d: -1 } };
  const LIM = { hr: [50, 120], spo2: [90, 101], rr: [8, 30], sys: [90, 160], temp: [35.5, 38.5] };
  const rhy = () => X.p.art === "vf" || X.p.art === "asys" ? X.p.art : "sinus";
  const sat = () => clamp(+X.p.sao2, 50, 100), Rtrue = () => (110 - Math.min(100, sat() + (X.p.art === "coHb" ? 0.9 * 15 : 0))) / 25;
  const MAPt = () => +X.p.dia + (+X.p.sys - +X.p.dia) / 3;
  function ppg(t) {
    const a = X.p.art, pi = (a === "lowperf" ? 0.08 : 1) * +X.p.pi / 100, pl = PH.pleth(t), Rt = Rtrue() + (a === "polish" ? 0.12 : 0);
    let dcI = 1, dcR = a === "polish" ? 0.55 : 0.8, acI = pi * pl, acR = Rt * acI * dcR / dcI;
    if (a === "motion") { const m = 0.06 * (Math.sin(TAU * 1.3 * t) + 0.6 * Math.sin(TAU * 2.9 * t + 1) + 0.4 * R.g()); acI += m * dcI; acR += m * dcR * 0.97; }
    if (a === "ambient") { const l = 0.25 + 0.05 * Math.sin(TAU * 100 * t + 0.3); dcI += l; dcR += l; }
    const n = (a === "lowperf" ? 0.0012 : 0.0004); return a === "off" ? [0.002 * R.g(), 0.002 * R.g()] : [dcR + acR + R.g() * n, dcI + acI + R.g() * n];
  }
  function spo2Calc() {
    let mr = 0, mi = 0; for (let k = 0; k < W3; k++) { mr += red[k]; mi += ir[k]; } mr /= W3; mi /= W3;
    if (mi < 0.05) return { off: true };
    let ar = 0, ai = 0; for (let k = 0; k < W3; k++) { ar += (red[k] - mr) ** 2; ai += (ir[k] - mi) ** 2; } ar = Math.sqrt(ar / W3); ai = Math.sqrt(ai / W3);
    const Rr = (ar / mr) / Math.max(1e-9, ai / mi), pi = ai / mi * 100 * 2.6; return { R: Rr, spo2: clamp(110 - 25 * Rr, 0, 100), pi };
  }
  // осциллометрийн NIBP: дугтуй A(P) — MAP-д оргил, SYS-д 0.50·A, DIA-д 0.80·A (тэгш бус Гаусс), манжны алдаа нь даралтыг шилжүүлнэ
  function env(P) {
    const d = CUFF[X.p.cuff]?.d || 0, sys = +X.p.sys + d * 18, dia = +X.p.dia + d * 12, map = dia + (sys - dia) / 3;
    const ws = (sys - map) / Math.sqrt(Math.log(2)), wd = (map - dia) / Math.sqrt(Math.log(1 / 0.8)); return 2.2 * Math.exp(-(((P - map) / (P > map ? ws : wd)) ** 2));
  }
  function nibpStart() {
    if (nb) { nb = null; X.note("NIBP цуцлагдлаа — манжийг суллав"); return; }
    nb = { ph: "inf", P: 0, tgt: nbRes ? nbRes.sys + 30 : 165, osc: [], lastB: -1, steps: 0 }; X.chartCfg({ x: "P_манж, мм МУБ", y: "Хэлбэлзлийн далайц, мм МУБ", type: "scatter", series: [{ n: "хэлбэлзэл", c: "#2563eb" }, { n: "дугтуй", c: "#94a3b8" }], lines: [], xr: [30, 220], yr: [0, 3] });
    X.plotClear(); X.note("NIBP: манжийг хийлж байна…"); X.step(3);
  }
  function nibpTick(dt) {
    if (!nb) return; const b = nb;
    if (b.ph === "inf") { b.P += 30 * dt; if (b.P >= b.tgt) { b.P = b.tgt; b.ph = "def"; } return; }
    if (b.ph === "def") { b.P -= 4 * dt; const lr = PH.lastR(tt);
      if (lr.t !== b.lastB && tt - lr.t < 0.4 && lr.t > 0 && rhy() === "sinus") { b.lastB = lr.t; let a = env(b.P) * (lr.k === "n" ? 1 : 0.5); if (X.p.art === "motion") a += Math.abs(R.g()) * 1.2; a *= 1 + R.g() * 0.04; b.osc.push([b.P, a]); X.plot(0, b.P, a); }
      if (b.P <= 40 || (b.osc.length > 6 && b.P < MAPt() - 35)) nibpDone(); }
  }
  function nibpDone() {
    const b = nb; nb = null; const o = b.osc.slice().sort((p, q) => q[0] - p[0]);
    if (o.length < 6) { X.note("NIBP алдаа: хэлбэлзэл хангалтгүй (хэм алдагдал / хөдөлгөөн)", true); X.row(["NIBP", "—", "—", "—", "—", "хэлбэлзэл илрээгүй"]); return; }
    const sm = o.map((p, i) => [p[0], (o[Math.max(0, i - 1)][1] + p[1] + o[Math.min(o.length - 1, i + 1)][1]) / 3]); let im = 0; sm.forEach((p, i) => { if (p[1] > sm[im][1]) im = i; });
    const Am = sm[im][1], MAP = sm[im][0], cross = (lo, hi, k) => { for (let i = lo; i !== hi; i += Math.sign(hi - lo)) { const a = sm[i], c = sm[i + Math.sign(hi - lo)]; if (!c) break; if ((a[1] - k * Am) * (c[1] - k * Am) <= 0) return lerp(a[0], c[0], (k * Am - a[1]) / ((c[1] - a[1]) || 1e-9)); } return NaN; };
    const SYS = cross(im, 0, 0.5), DIA = cross(im, sm.length - 1, 0.8), ok = Number.isFinite(SYS) && Number.isFinite(DIA);
    const motion = X.p.art === "motion"; nbRes = ok ? { sys: Math.round(SYS), dia: Math.round(DIA), map: Math.round(MAP), t: tt } : null;
    X.plotSet(1, sm); X.chartCfg({ lines: ok ? [{ x: SYS, n: "SYS", c: "#e11d48" }, { x: MAP, n: "MAP", c: "#16a34a" }, { x: DIA, n: "DIA", c: "#7c3aed" }] : [] });
    if (!ok) { X.note("NIBP: дугтуйгаас SYS/DIA тодорхойлж чадсангүй", true); return; }
    nbList.push(nbRes); const eS = nbRes.sys - +X.p.sys, eD = nbRes.dia - +X.p.dia;
    X.row(["NIBP", `${nbRes.sys}/${nbRes.dia} (${nbRes.map})`, `${X.p.sys}/${X.p.dia}`, `${eS >= 0 ? "+" : ""}${eS} / ${eD >= 0 ? "+" : ""}${eD}`, CUFF[X.p.cuff].n, Math.abs(eS) <= 5 && Math.abs(eD) <= 5 && !motion ? "≤ ±5 мм МУБ — OK" : "АЛДАА ИХ"]); X.step(4);
    X.note(`NIBP ${nbRes.sys}/${nbRes.dia} (MAP ${nbRes.map}) мм МУБ` + (X.p.cuff !== "ok" ? " — манжны хэмжээ буруу: " + (CUFF[X.p.cuff].d > 0 ? "хэт өндөр" : "хэт бага") + " уншилт" : ""), X.p.cuff !== "ok"); dirtyB = true;
  }
  const tempC = () => X.p.art === "temp" ? NaN : 36.9 + 0.05 * Math.sin(tt * 0.05), thermR = (T) => 2252 * Math.exp(3950 * (1 / (T + 273.15) - 1 / 298.15));
  function evalAlarms() {
    const A = [], a = X.p.art, hr = hrNow(), sp = spo2 && !spo2.off ? spo2.spo2 : null, rh = rhy();
    if (rh === "vf" || rh === "asys") A.push([3, rh === "vf" ? "VFib — ховдлын фибрилляц" : "ASYSTOLE — асистол"]);
    if (a === "lead") A.push([2, "ЭКГ ЭЛЕКТРОД САЛСАН (LA)"]);
    if (sp != null && sp < 85) A.push([3, `SpO₂ ${Math.round(sp)} ≪ ${LIM.spo2[0]}`]); else if (sp != null && sp < LIM.spo2[0]) A.push([2, `SpO₂ ${Math.round(sp)} < ${LIM.spo2[0]}`]);
    if (hr && rh !== "vf" && a !== "lead" && (hr < LIM.hr[0] || hr > LIM.hr[1])) A.push([hr > 150 || hr < 40 ? 3 : 2, `HR ${hr} ${hr < LIM.hr[0] ? "<" : ">"} хязгаар`]);
    if (+X.p.rr === 0 && tt - lastBr > 20) A.push([3, "APNEA — амьсгал 20 с-ээс илүү зогссон"]); else if (rrM && (rrM < LIM.rr[0] || rrM > LIM.rr[1])) A.push([2, `RR ${rrM} хязгаараас гадуур`]);
    if (nbRes && (nbRes.sys < LIM.sys[0] || nbRes.sys > LIM.sys[1])) A.push([2, `NIBP SYS ${nbRes.sys} хязгаараас гадуур`]);
    if (spo2?.off) A.push([2, "SpO₂ мэдрэгч унасан / шалга"]); else if (spo2 && spo2.pi < 0.3) A.push([1, "SpO₂ — перфузи бага, дохио сул"]);
    if (a === "motion" && spo2 && !spo2.off) A.push([1, "SpO₂ — хөдөлгөөний артефакт"]);
    if (a === "temp") A.push([1, "Т° мэдрэгч тасарсан (R → ∞)"]);
    A.sort((p, q) => q[0] - p[0]); return A;
  }
  function hrNow() { if (X.p.art === "lead") return 0; if (Rts.length < 3) return 0; const n = Math.min(5, Rts.length - 1), d = (Rts[Rts.length - 1] - Rts[Rts.length - 1 - n]) / n; return tt - Rts[Rts.length - 1] > 3 ? 0 : Math.round(60 / d); }

  /* ---- 3D ---- */
  const bed = new T.Group(); bed.add(X.rbox(9.4, 0.4, 3.2, 0.1, "#cbd5e1", { r: 0.5 })); bed.children[0].position.y = 0.9; const mt = X.rbox(9.2, 0.25, 3.0, 0.12, "#bae6fd", { r: 0.8 }); mt.position.y = 1.25; bed.add(mt);
  [[-4.3, -1.3], [4.3, -1.3], [-4.3, 1.3], [4.3, 1.3]].forEach(([x, z]) => { const l = X.cyl(0.08, 0.08, 0.95, "#64748b", { m: 0.6, seg: 10 }); l.position.set(x, 0, z); bed.add(l); });
  const hb = X.rbox(0.15, 1.6, 3.2, 0.06, "#94a3b8"); hb.position.set(-4.75, 0.9, 0); bed.add(hb); X.add(bed, -2.6, 0, 0.6);
  const M = manikin(X, 0.5); X.add(M.g, -2.4, 1.5, 0.6); X.tag(M.g, "Өвчтөний симулятортой манекен (ЭКГ, SpO₂ хуруу, NIBP, амьсгал, температур)");
  ["RA", "LA", "LL"].forEach((k) => electrode(X, M, k));
  const probe = new T.Group(); const pM = own(X, "#3b82f6", { r: 0.5 }); probe.add(X.rbox(0.9, 0.5, 0.6, 0.12, pM)); const led = X.sphere(0.12, basic(X, { c: "#ff3030", op: 0.9, add: true }), { seg: 10 }); led.position.y = 0.55; probe.add(led);
  probe.scale.setScalar(1); M.g.add(probe); probe.position.set(...M.pts.finger); probe.position.y += 0.1; X.tag(probe, "SpO₂ хурууны мэдрэгч: 660 нм улаан + 940 нм ИУ LED, фотодиод (дамжуулах арга)");
  const cuffM = own(X, "#1e3a8a", { r: 0.7 }), cuff = X.cyl(0.85, 0.85, 1.6, cuffM, { seg: 20 }); cuff.rotation.z = Math.PI / 2; cuff.position.set(M.pts.cuff[0] + 0.8, M.pts.cuff[1], M.pts.cuff[2]); M.g.add(cuff);
  X.tag(cuff, "NIBP манж: тойрог 40 %, урт 80 % гарын тойргийн; даралтын мэдрэгч + хийлэх насос + хавхлага");
  const tp = X.cyl(0.12, 0.12, 0.3, "#facc15", { seg: 10 }); tp.position.set(...M.pts.temp); M.g.add(tp); X.tag(tp, "Температурын мэдрэгч (YSI-400 NTC термистор: 2252 Ом @ 25 °C)");
  const pole = X.cyl(0.07, 0.07, 4.4, "#94a3b8", { m: 0.7, seg: 12 }); X.add(pole, 3.6, 0, -0.6); const pb = X.cyl(0.6, 0.6, 0.1, "#475569"); X.add(pb, 3.6, 0, -0.6);
  const MON = mdev(X, { w: 4.0, h: 2.8, d: 0.7, c: "#e2e8f0", screen: { w: 3.6, h: 2.3, y: 1.45, px: 1024 } }); X.add(MON.g, 3.6, 3.4, -0.2, -0.2);
  X.tag(MON.g, "Өвчтөний монитор: ЭКГ, SpO₂/плет, NIBP, импеданс амьсгал, температур; IEC 60601-1-8 дохиолол");
  const bar = X.rbox(2.0, 0.18, 0.3, 0.06, "#1f2937"); X.add(bar, 3.6 - 0.07, 6.25, -0.14, -0.2); const alM = own(X, "#ef4444", { e: "#ef4444", ei: 0, r: 0.3 }); const al = X.rbox(1.8, 0.14, 0.12, 0.05, alM); X.add(al, 3.6 - 0.07, 6.3, 0.02, -0.2);
  X.tag(al, "Дохиоллын гэрэл: улаан анивчих 1.4–2.8 Гц — өндөр, шар 0.4–0.8 Гц — дунд, цэнхэр/шар тогтмол — бага тэргүүлэх зэрэг");
  const sim = mdev(X, { w: 2.0, h: 0.8, d: 1.3, c: "#334155", screen: { w: 1.3, h: 0.45, y: 0.45, px: 400 }, label: "SIM", lc: "#e2e8f0", lx: 0.7, ly: 0.2 }); X.add(sim.g, -6.6, 0, 2.4, 0.4);
  X.tag(sim.g, "Өвчтөний симулятор (ЭКГ, SpO₂ R-муруй, NIBP, амьсгал, Т°) — мониторын нарийвчлалыг шалгах эх үүсвэр");
  const lead = (k) => { const p = toLocal(X, M.at(k)); X.wire([p[0], p[1] + 0.05, p[2]], [2.4, 3.7, -0.1], ECOL[k], { sag: 1.2, r: 0.018 }); };
  ["RA", "LA", "LL"].forEach(lead); { const p = toLocal(X, M.at("finger")); X.wire([p[0], p[1] + 0.2, p[2]], [2.6, 3.6, -0.1], "#2563eb", { sag: 1.1, r: 0.02 }); }
  { const p = toLocal(X, M.at("cuff")); X.wire([p[0] + 0.8, p[1] + 0.4, p[2]], [2.8, 3.5, -0.1], "#64748b", { sag: 1.3, r: 0.035 }); }
  const lbl = X.label("", [3.6, 6.8, -0.2]);

  /* ---- мониторын дэлгэц ---- */
  const gS = gate(15);
  function drawMon() {
    const A = alarms, top = A[0], blink = top && (top[0] === 3 ? (tt * 2) % 1 < 0.5 : top[0] === 2 ? (tt * 0.6) % 1 < 0.5 : true);
    MON.scr.set((c, W, H) => {
      const cl = { 3: "#ef4444", 2: "#facc15", 1: "#22d3ee" };
      if (top && tt > ack) { c.fillStyle = blink ? cl[top[0]] : "#111827"; c.fillRect(0, 0, W * 0.7, 44); txt(c, (top[0] === 3 ? "*** " : top[0] === 2 ? "** " : "* ") + top[1], 12, 22, { f: F(24, 800), c: blink ? "#111827" : cl[top[0]] }); }
      else txt(c, tt <= ack ? "Дохиолол түр хаагдсан (2 мин)" : "Дохиоллын хязгаар: насанд хүрэгч", 12, 22, { f: F(20, 700), c: "#64748b" });
      txt(c, `Орон 07 · ${A.length} дохиолол`, W - 12, 22, { f: F(18, 700), c: "#94a3b8", a: "right" });
      const x0 = 10, ww = W * 0.68, rows = [[trE, "#4ade80", "II  x1", -0.6, 1.8], [trP, "#22d3ee", "Pleth", -0.1, 1.4], [trR, "#facc15", "Resp (ΔZ)", -1.4, 1.4]];
      rows.forEach(([tr, col, n, lo, hi], i) => { const y = 56 + i * (H - 70) / 3, h = (H - 70) / 3 - 14; drawTrace(c, tr, x0, y, ww, h, lo, hi, col, 2.6); txt(c, n, x0 + 4, y + 12, { f: F(17, 700), c: col }); });
      if (X.p.art === "lead") txt(c, "LEAD OFF", x0 + ww / 2, 56 + (H - 70) / 6, { f: F(30, 800), c: "#facc15", a: "center" });
      if (spo2?.off) txt(c, "SpO₂ мэдрэгч шалга", x0 + ww / 2, 56 + (H - 70) / 2, { f: F(26, 800), c: "#22d3ee", a: "center" });
      const xn = W * 0.71, bw = W - xn - 8, bh = (H - 56) / 5 - 6, box = (i, lbl, val, col, sub) => { const y = 52 + i * (bh + 6); c.strokeStyle = "#1f2937"; c.lineWidth = 2; c.strokeRect(xn, y, bw, bh);
        txt(c, lbl, xn + 8, y + 16, { f: F(16, 800), c: col }); txt(c, val, xn + bw - 10, y + bh * 0.6, { f: FM(val.length > 6 ? 38 : 56), c: col, a: "right" }); if (sub) txt(c, sub, xn + 8, y + bh - 14, { f: F(14, 600), c: "#94a3b8" }); };
      const hr = hrNow(), sp = spo2 && !spo2.off ? Math.round(spo2.spo2) : null, tc = tempC();
      box(0, "HR /мин", hr ? String(hr) : "---", "#4ade80", `${LIM.hr[0]}–${LIM.hr[1]}`);
      box(1, "SpO₂ %", sp != null && !(X.p.art === "lowperf" && (tt % 4) < 1) ? String(sp) : "---", "#22d3ee", spo2 && !spo2.off ? `PI ${nf(spo2.pi, 1)} · R ${nf(spo2.R, 2)}` : "");
      box(2, "NIBP мм МУБ", nb ? String(Math.round(nb.P)) : nbRes ? `${nbRes.sys}/${nbRes.dia}` : "-?-/-?-", "#f8fafc", nb ? (nb.ph === "inf" ? "хийлж байна" : "буулгаж байна") : nbRes ? `(${nbRes.map})` : "");
      box(3, "RR /мин", rrM ? String(rrM) : +X.p.rr === 0 ? "0" : "---", "#facc15", `${LIM.rr[0]}–${LIM.rr[1]}`);
      box(4, "T °C", Number.isFinite(tc) ? nf(tc, 1) : "---", "#f472b6", Number.isFinite(tc) ? `R ${nf(thermR(tc), 0)} Ом` : "R → ∞");
    });
    sim.scr.set([`HR ${X.p.hr} · SaO₂ ${X.p.sao2}%`, `${X.p.sys}/${X.p.dia} · RR ${X.p.rr}`]);
  }

  const I = {
    title: "Өвчтөний хяналтын монитор: SpO₂ (R харьцаа), осциллометрийн NIBP, амьсгал, температур, дохиоллын тэргүүлэх зэрэг",
    goal: "Пульсоксиметрийн <b>улаан/ИУ шингээлтийн харьцаа R</b> ба калибровкийн муруйг (SpO₂ ≈ 110 − 25R) судалж <b>перфузи, хөдөлгөөн, хумсны будаг, гадны гэрэл, COHb</b>-ийн алдааг тайлбарлах; <b>осциллометрийн NIBP</b>-ийн хэлбэлзлийн дугтуйгаас MAP, SYS, DIA-г харьцааны аргаар олж, <b>манжны хэмжээний алдаа</b>-г хэмжих; импеданс амьсгал, термистор; <b>IEC 60601-1-8</b>-ийн дохиоллын тэргүүлэх зэрэг, мэдрэгчийн гэмтлийн техникийн дохиоллыг шалгах.",
    kit: ["Өвчтөний монитор (ЭКГ, SpO₂, NIBP, RESP, TEMP)", "Өвчтөний симулятор (SpO₂ R-муруй, NIBP, ЭКГ)", "SpO₂ хурууны мэдрэгч", "Насанд хүрэгчийн манж (3 хэмжээ)", "YSI-400 температурын мэдрэгч", "Манометр, T-холбогч (NIBP шалгалт)"],
    theory: "<p><b>SpO₂:</b> артерийн цусны лугшилттай (AC) шингээлтийг тогтмол (DC) хэсэгт нь харьцуулна: R = (AC<sub>660</sub>/DC<sub>660</sub>) / (AC<sub>940</sub>/DC<sub>940</sub>). Эмпирик калибровк SpO₂ ≈ 110 − 25·R (R ≈ 0.4 → 100 %, R ≈ 1 → 85 %, R ≈ 2 → 60 %). Перфузийн индекс PI = AC/DC·100 % (0.02–20 %). Нарийвчлал A<sub>rms</sub> ≤ 3 % (70–100 %, ISO 80601-2-61).</p>" +
      "<p><b>Алдаа:</b> хөдөлгөөн — венийн цус хоёр долгионд адил нөлөөлж R → 1 (SpO₂ ≈ 85 % руу); хар будаг — улаан гэрлийг шингээж R өснө; гадны гэрэл — DC-г өсгөнө; COHb — 660 нм-д HbO₂-той төстэй тул SpO₂ хэт өндөр; PI &lt; 0.3 % — дохио/шуугиан муу.</p>" +
      "<p><b>Осциллометр NIBP:</b> манжийг SYS-ээс дээш хийлж 3–5 мм МУБ/с-ээр буулгахад артерийн лугшилт манжинд хэлбэлзэл үүсгэнэ; далайцын оргил ↔ <b>MAP</b>; SYS — оргилын ≈ 0.50, DIA — ≈ 0.80 хувьтай тэнцэх даралт (харьцааны арга, үйлдвэрлэгчийн коэф.). MAP ≈ DIA + (SYS − DIA)/3. Хэт жижиг манж — хэт өндөр, хэт том — хэт бага уншилт. Шаардлага: дундаж алдаа ≤ ±5, SD ≤ 8 мм МУБ (ISO 81060-2).</p>" +
      "<p><b>Амьсгал:</b> ЭКГ электродоор 20–100 кГц бага гүйдэл гүйлгэж цээжний импеданс (≈ 500 Ом)-ийн 0.1–1 Ом өөрчлөлтийг хэмжинэ; зүрхний «кардиоген» хэлбэлзлийг амьсгал гэж тоолохоос сэргийлж босго тавина. <b>Температур:</b> NTC термистор R = R₂₅·e<sup>B(1/T − 1/298.15)</sup>, B ≈ 3950 К.</p>" +
      "<p><b>Дохиолол (IEC 60601-1-8):</b> өндөр — улаан, 1.4–2.8 Гц анивчих, 10 импульсын дуу (амь насанд аюултай: асистол, VF, апноэ, SpO₂ ≪); дунд — шар, 0.4–0.8 Гц, 3 импульс; бага — цэнхэр/шар тогтмол. Техникийн дохиолол (мэдрэгч унасан, электрод салсан) физиологийнхоос тусдаа.</p>",
    safety: "Мониторын өвчтөнд хүрэх хэсэг BF/CF (дефибрилляцид тэсвэртэй) — гэмтэлтэй кабель, мэдрэгч хэрэглэхгүй. NIBP-г хэт ойр давтамжтай (STAT) удаан хэмжвэл гарын цус харвалт, мэдрэл гэмтэнэ; SpO₂ мэдрэгчийг 2–4 цаг тутам байрыг нь солино (халалт, даралт). Дохиоллыг бүрмөсөн унтраахгүй.",
    steps: ["Симулятороор SaO₂-г 100 → 70 % хүртэл өөрчилж SpO₂, R-ийг бүртгэнэ", "Перфузи бууруулж PI ба уншилтын тогтворыг ажиглана", "Артефакт (хөдөлгөөн, будаг, гэрэл, COHb) оруулж алдааг тайлбарлана", "NIBP: манжийг хийлж хэлбэлзлийн дугтуйг бичнэ", "SYS/DIA/MAP-ийг симуляторын утгатай харьцуулж, манжны хэмжээг сольж алдааг хэмжинэ", "Амьсгалыг 0 болгож апноэ дохиоллыг шалгана", "Хэмнэлийг VF/асистол болгож өндөр зэргийн дохиоллыг шалгана", "Мэдрэгчийн гэмтэл оруулж техникийн дохиоллыг шалгана"],
    params: [
      { k: "sao2", n: "Симулятор: SaO₂", u: "%", min: 60, max: 100, step: 1, v: 97 },
      { k: "pi", n: "Перфузийн индекс", u: "%", min: 0.1, max: 10, step: 0.1, v: 3 },
      { k: "hr", n: "Симулятор: HR", u: "/мин", min: 30, max: 200, step: 1, v: 75 },
      { k: "sys", n: "Симулятор: SYS", u: "мм МУБ", min: 70, max: 220, step: 1, v: 120 },
      { k: "dia", n: "Симулятор: DIA", u: "мм МУБ", min: 40, max: 130, step: 1, v: 80 },
      { k: "rr", n: "Симулятор: амьсгал", u: "/мин", min: 0, max: 40, step: 1, v: 15 },
      { k: "cuff", n: "Манжны хэмжээ", opts: Object.entries(CUFF).map(([k, v]) => [k, v.n]), v: "ok" },
      { k: "art", n: "Артефакт / мэдрэгчийн гэмтэл", opts: Object.entries(ARTS), v: "none" },
    ],
    actions: [{ k: "nibp", n: "NIBP эхлүүлэх / зогсоох", icon: "play", pri: true }, { k: "rec", n: "SpO₂ цэг бүртгэх", icon: "rec" }, { k: "curve", n: "R-муруй (70–100 % автомат)", icon: "chart" }, { k: "ack", n: "Дохиолол түр хаах (2 мин)", icon: "pause" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "R = (AC/DC)₆₆₀ / (AC/DC)₉₄₀", y: "SpO₂, %", type: "both", series: [{ n: "калибровкийн муруй", c: "#94a3b8" }, { n: "хэмжсэн", c: "#e11d48" }], xr: [0.3, 2.2], yr: [50, 102] },
    cols: ["Хэмжилт", "Монитор", "Симулятор", "Алдаа", "Нөхцөл", "Дүгнэлт"],
    view: { pos: [-1.2, 7.6, 14.6], target: [-0.8, 2.6, -0.2] },
    reset() {
      PH.reset(tt); PH.set({ rhythm: rhy(), hr: +X.p.hr, rr: +X.p.rr }); nb = null; nbRes = null; nbList = []; spo2 = null; alarms = []; ack = 0; lastBr = tt; brs = []; rrM = 0; Rts = [];
      [trE, trP, trR].forEach((t) => t.clear()); for (let k = 0; k < W3; k++) { const [r, i] = ppg(tt - 3 + k * 0.008); red[k] = r; ir[k] = i; } wi = 0; I.curveCfg(); X.result(null); dirtyB = true;
    },
    curveCfg() { X.chartCfg({ x: "R = (AC/DC)₆₆₀ / (AC/DC)₉₄₀", y: "SpO₂, %", type: "both", series: [{ n: "калибровкийн муруй", c: "#94a3b8" }, { n: "хэмжсэн", c: "#e11d48" }], xr: [0.3, 2.2], yr: [50, 102], lines: [{ y: 90, n: "дохиоллын хязгаар 90 %", c: "#f59e0b" }] }); const p = []; for (let r = 0.4; r <= 2.21; r += 0.05) p.push([+r.toFixed(2), 110 - 25 * r]); X.plotSet(0, p); },
    onParam(k, v) {
      if (k === "hr" || k === "art" || k === "rr") PH.set({ rhythm: rhy(), hr: +X.p.hr, rr: +X.p.rr });
      if (k === "dia" && +v > +X.p.sys - 15) X.setParam("dia", +X.p.sys - 15); if (k === "sys" && +X.p.dia > +v - 15) X.setParam("dia", +v - 15);
      if (k === "rr" && +v === 0) X.note("Апноэ: 20 с-ийн дараа өндөр зэргийн дохиолол өгөх ёстой"); if (k === "art" && v !== "none") X.step(v === "temp" || v === "off" || v === "lead" ? 7 : v === "vf" || v === "asys" ? 6 : 2);
      if (k === "pi") X.step(1);
    },
    onAction(k) {
      if (k === "nibp") nibpStart();
      else if (k === "rec") { if (!spo2 || spo2.off) { X.note("SpO₂ дохио алга", true); return; } I.curveCfg(); spPts.push([spo2.R, spo2.spo2]); X.plotSet(1, spPts); const e = spo2.spo2 - sat();
        X.row(["SpO₂", `${nf(spo2.spo2, 1)} %`, `${sat()} %`, `${e >= 0 ? "+" : ""}${nf(e, 1)} %`, `R ${nf(spo2.R, 3)}, PI ${nf(spo2.pi, 2)} %, ${ARTS[X.p.art]}`, Math.abs(e) <= 3 ? "OK (±3 %)" : "АЛДАА"]); X.step(0); }
      else if (k === "curve") { I.curveCfg(); spPts = []; const sv = +X.p.sao2, svA = X.p.art; let se = 0, n = 0;
        for (const s of [100, 97, 94, 90, 85, 80, 75, 70]) { X.p.sao2 = s; const Rt = Rtrue() + (svA === "polish" ? 0.12 : 0), Rm = (svA === "motion" ? lerp(Rt, 1, 0.6) : Rt) * (1 + R.g() * 0.01), sp = clamp(110 - 25 * Rm, 0, 100); spPts.push([Rm, sp]); se += (sp - s) ** 2; n++;
          X.row(["SpO₂ (авто)", `${nf(sp, 1)} %`, `${s} %`, `${sp - s >= 0 ? "+" : ""}${nf(sp - s, 1)} %`, `R ${nf(Rm, 3)}`, Math.abs(sp - s) <= 3 ? "OK" : "АЛДАА"]); }
        X.p.sao2 = sv; X.plotSet(1, spPts); const arms = Math.sqrt(se / n); X.note(`A_rms = ${nf(arms, 2)} % ${arms <= 3 ? "≤ 3 % — шаардлага хангана" : "> 3 % — хангахгүй"}`, arms > 3); X.step(0); }
      else if (k === "ack") { ack = tt + 120; X.note("Дуут дохиоллыг 2 минут түр хаалаа (гэрэлт заалт хэвээр)"); }
      else if (k === "chk") { const last = nbList[nbList.length - 1];
        X.result(`<b>SpO₂:</b> ${spo2 && !spo2.off ? `${nf(spo2.spo2, 1)} % (SaO₂ ${sat()} %), R = ${nf(spo2.R, 3)}, PI = ${nf(spo2.pi, 2)} %` : "дохиогүй"}. <b>NIBP:</b> ${last ? `${last.sys}/${last.dia} (MAP ${last.map}) — симулятор ${X.p.sys}/${X.p.dia}, манж: ${CUFF[X.p.cuff].n}` : "хэмжээгүй"}.` +
          `<br><b>Идэвхтэй дохиолол:</b> ${alarms.length ? alarms.map((a) => ["", "бага", "дунд", "ӨНДӨР"][a[0]] + " — " + a[1]).join("; ") : "алга"}. Тэргүүлэх зэргээр эрэмбэлж хамгийн өндрийг дэлгэцийн дээд мөрөнд харуулна.`); }
    },
    tick(dt) {
      tt += dt; acc += dt; const H = [0, 0, 0], E = {};
      while (acc >= 0.008) { acc -= 0.008; const ts = tt - acc; PH.heart(ts, H); epot(H, E); trE.push(X.p.art === "lead" ? NaN : E.LL - E.RA + R.g() * 0.012);
        const [r, i] = ppg(ts); red[wi] = r; ir[wi] = i; wi = (wi + 1) % W3; trP.push(X.p.art === "off" ? NaN : (i - 1) / Math.max(0.002, +X.p.pi / 100 * (X.p.art === "lowperf" ? 0.08 : 1)) * 0.9 - (X.p.art === "ambient" ? 0.3 : 0));
        const lr = PH.lastR(ts); if (lr.t !== lastRt && ts - lr.t < 0.05 && lr.t > 0) { lastRt = lr.t; Rts.push(lr.t); if (Rts.length > 10) Rts.shift(); } }
      accR += dt; while (accR >= 0.04) { accR -= 0.04; const ts = tt - accR, z = 0.8 * PH.resp(ts) + 0.08 * PH.pleth(ts) + R.g() * 0.02; trR.push(z);
        if (!zUp && z > 0.35) { zUp = true; brs.push(ts); lastBr = ts; if (brs.length > 6) brs.shift(); } else if (zUp && z < -0.2) zUp = false; }
      if (brs.length >= 3 && tt - brs[brs.length - 1] < 15) rrM = Math.round(60 * (brs.length - 1) / (brs[brs.length - 1] - brs[0])); else rrM = 0;
      if ((spT += dt) > 1) { spT = 0; const s = spo2Calc(); spo2 = s.off ? { off: true } : { R: s.R, spo2: spo2 && !spo2.off ? lerp(spo2.spo2, s.spo2, 0.4) : s.spo2, pi: s.pi }; alarms = evalAlarms(); }
      nibpTick(dt); cuff.scale.set(1, 1 + (nb ? nb.P / 300 : 0), 1 + (nb ? nb.P / 300 : 0));
      const top = alarms[0], ac = top ? (top[0] === 3 ? "#ef4444" : top[0] === 2 ? "#facc15" : "#22d3ee") : "#334155"; if (ac !== alC) { alC = ac; alM.color.copy(X.col(ac)); alM.emissive.copy(alM.color); }
      alM.emissiveIntensity = top ? (top[0] === 3 ? ((tt * 2) % 1 < 0.5 ? 2 : 0.1) : top[0] === 2 ? ((tt * 0.6) % 1 < 0.5 ? 1.6 : 0.1) : 1.2) : 0;
      led.visible = X.p.art !== "off" && (tt * 7) % 1 < 0.6;
      M.g.children[0].scale.y = 1 + 0.025 * PH.resp(tt);
      if (gS(dt)) drawMon();
      setL(lbl, top ? ["", "БАГА", "ДУНД", "ӨНДӨР"][top[0]] + ": " + top[1] : "Дохиолол алга");
    },
    read() {
      const s = spo2 && !spo2.off ? spo2 : null, tc = tempC();
      return [["SaO₂ (симулятор)", sat(), "%"], ["R харьцаа", s ? nf(s.R, 3) : "—"], ["SpO₂ (монитор)", s ? nf(s.spo2, 1) : "—", "%"], ["PI", s ? nf(s.pi, 2) : "—", "%"], ["HR (ЭКГ)", hrNow() || "—", "/мин"],
        ["Манжны даралт", nb ? nf(nb.P, 0) : "0", "мм МУБ"], ["NIBP (сүүлийн)", nbRes ? `${nbRes.sys}/${nbRes.dia} (${nbRes.map})` : "—", "мм МУБ"], ["MAP (симулятор)", nf(MAPt(), 0), "мм МУБ"],
        ["RR (импеданс)", rrM || (+X.p.rr === 0 ? 0 : "—"), "/мин"], ["Апноэ хугацаа", nf(tt - lastBr, 0), "с"], ["T / R_термистор", Number.isFinite(tc) ? `${nf(tc, 1)} °C / ${nf(thermR(tc), 0)} Ом` : "тасарсан"],
        ["Тэргүүлэх дохиолол", alarms[0] ? ["", "бага", "дунд", "өндөр"][alarms[0][0]] + ": " + alarms[0][1] : "—"]];
    },
    busy: () => !!nb,
    snap: () => ({ nbRes, nbList, spPts }),
    load(s) { if (!s) return; nbRes = s.nbRes || null; nbList = Array.isArray(s.nbList) ? s.nbList : []; spPts = Array.isArray(s.spPts) ? s.spPts : []; },
  };
  let spPts = [];
  shadow(bed); shadow(MON.g);
  return I;
};

/* ======================= us — хэт авиан оношилгооны төхөөрөмж ======================= */
ME.us = (X) => {
  const R = rng(1540), C = 1540, ALF = 0.5, VD = 6.0; // м/с, дБ/см/МГц, судасны гүн (см)
  const Zt = { "PZT пьезокерамик": 30, "Тохируулах давхарга (λ/4)": 7, "Гель": 1.52, "Ус": 1.48, "Өөх": 1.38, "Булчин": 1.70, "Зөөлөн эд": 1.63, "Цус": 1.61, "Яс (кортикал)": 7.8, "Агаар": 0.0004 };
  const Rc = (a, b) => ((b - a) / (b + a)) ** 2;
  const NX = 160, NZ = 320, [icv, ic] = canvas(NX, NZ), img = ic.createImageData(NX, NZ), [scv, sc] = canvas(300, 160), spI = sc.createImageData(300, 160); let spX = 0, spDirty = true;
  let dop = false, frz = false, dirtyI = true, tt = 0, meas = [], refl = false, dopRows = [], aline = [];
  const kOn = () => true;
  // фантом: [төрөл, x см, z см, r см, ...]
  const CY = [[1.0, 3.0, 0.4], [-0.9, 12.0, 0.3], [0.9, 15.5, 0.5]], HY = [[-1.0, 4.5, 0.5]], CA = [-0.2, 3.6, 0.1];
  const WIRES = []; for (let z = 1; z <= 18; z++) WIRES.push([-1.6, z]);
  [0.025, 0.05, 0.1, 0.2].forEach((s, i) => { const x = 0.2 + i * 0.4; WIRES.push([x, 8 - s / 2], [x, 8 + s / 2]); });
  [0.05, 0.1, 0.2, 0.3].forEach((s, i) => { const x = -1.2 + i * 0.75; WIRES.push([x - s / 2, 10], [x + s / 2, 10]); });
  const lam = () => 0.154 / +X.p.f, axR = () => lam(), zf = () => clamp(0.45 * +X.p.D, 1.5, 9), latR = (z) => 1.22 * lam() * (zf() / 2.0) * (1 + 1.2 * ((z - zf()) / zf()) ** 2);
  const couple = () => ({ gel: { T: 1, off: 0 }, water: { T: 0.99, off: 1.0 }, air: { T: 1e-3, off: 0 } }[X.p.cpl] || { T: 1, off: 0 });
  function region(x, z) { // [ойлтын далайц, орон нутгийн сулралт дБ/см/МГц]
    for (const c of CY) if ((x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2]) return [0, 0.002];
    if (Math.abs(z - VD) < 0.4) return [0.01, 0.15];
    for (const h of HY) if ((x - h[0]) ** 2 + (z - h[1]) ** 2 < h[2] * h[2]) return [4, 0.7];
    if ((x - CA[0]) ** 2 + (z - CA[1]) ** 2 < CA[2] * CA[2]) return [30, 25];
    if (z > 17.5) return z < 17.7 ? [60, 15] : [0.6, 15];
    return [1, ALF];
  }
  function render() {
    const f = +X.p.f, D = +X.p.D, ax = axR(), cp = couple(), gain = +X.p.gain, tgc = +X.p.tgc, dz = D / NZ, N0 = Math.pow(10, -60 / 20);
    const lx = Math.ceil(4 / (latR(zf()) * 0.8)) + 2, lz = Math.ceil(D / (ax * 0.8)) + 2, LA = new Float32Array(lx * lz), LB = new Float32Array(lx * lz); const r2 = rng(1234 + Math.round(f * 10));
    const qn = () => (r2() + r2() + r2() + r2() - 2) * 1.732; for (let k = 0; k < LA.length; k++) { LA[k] = qn(); LB[k] = qn(); }
    const lat0 = latR(zf()) * 0.8, ax0 = ax * 0.8, d = img.data, att = new Float32Array(NX), aL = []; aline = aL;
    for (let j = 0; j < NZ; j++) { const z = (j + 0.5) * dz, zt = z - cp.off, latz = latR(Math.max(0.2, zt)), lsc = latz / latR(zf()), WR = WIRES.filter((w) => Math.abs(zt - w[1]) < ax * 1.8);
      for (let i = 0; i < NX; i++) { const x = -2 + (i + 0.5) * 4 / NX;
        let amp = 0, b = 0;
        if (zt > 0) { const [rf, al] = region(x, zt); att[i] += 2 * al * f * dz;
          const gx = (x + 2) / (lat0 * lsc) * 0.999, gz = zt / ax0, ix = Math.min(lx - 2, gx | 0), iz = Math.min(lz - 2, gz | 0), fx = gx - ix, fz = gz - iz, k = iz * lx + ix;
          const na = lerp(lerp(LA[k], LA[k + 1], fx), lerp(LA[k + lx], LA[k + lx + 1], fx), fz), nb = lerp(lerp(LB[k], LB[k + 1], fx), lerp(LB[k + lx], LB[k + lx + 1], fx), fz);
          amp = rf * Math.hypot(na, nb) * 0.9;
          for (const w of WR) { const ddz = (zt - w[1]) / (ax * 0.5); if (ddz * ddz > 12) continue; const ddx = (x - w[0]) / (latz * 0.5); if (ddx * ddx > 12) continue; amp += 25 * Math.exp(-0.5 * (ddx * ddx + ddz * ddz)); }
          amp *= cp.T * Math.pow(10, -att[i] / 20); }
        if (X.p.cpl === "air") { const rv = (z % 0.32) < 0.05 ? Math.exp(-z / 2.5) * 2 : 0; amp += rv; }
        const nz = N0 * Math.hypot(R() - 0.5, R() - 0.5) * 2.4, A = Math.hypot(amp, nz), dB = 20 * lg(A) + tgc * z + gain - 57;
        b = clamp((dB + 60) / 60, 0, 1); const v = Math.round(255 * Math.pow(b, 1.15)), o = (j * NX + i) * 4; d[o] = v; d[o + 1] = v; d[o + 2] = Math.min(255, v + 4); d[o + 3] = 255;
        if (i === NX >> 1 && j % 2 === 0) aL.push([z, 20 * lg(Math.max(1e-6, A)), 20 * lg(Math.max(1e-6, A)) + tgc * z]); } }
    ic.putImageData(img, 0, 0); dirtyI = false;
  }
  // Доплер
  const vNy = () => prf() * 1000 * C / (4 * +X.p.f * 1e6 * Math.max(0.02, Math.cos(+X.p.ang * D2R))) * 100;
  const prfMax = () => C / (2 * VD / 100) / 1000, prf = () => Math.min(+X.p.prf, prfMax());
  const fD = (v) => 2 * +X.p.f * 1e6 * (v / 100) * Math.cos(+X.p.ang * D2R) / C;
  const vInst = (t) => { const ph = (t * 72 / 60) % 1; return +X.p.v * (0.12 + 0.88 * (gs(ph, 0.12, 0.045) + 0.28 * gs(ph, 0.3, 0.05))); };
  function specCol() {
    const H = scv.height, W = scv.width, P = prf() * 1000, vt = vInst(tt), fhi = fD(vt), flo = fD(vt * 0.55), d = spI.data;
    for (let y = 0; y < H; y++) { const fb = (0.5 - (y + 0.5) / H) * P; let on = 0; for (let k = -3; k <= 3; k++) { const fx = fb + k * P; if (fx >= Math.min(flo, fhi) && fx <= Math.max(flo, fhi)) on = 1; }
      const v = (on ? 0.55 + 0.45 * Math.random() : Math.random() * 0.12) * 255, o = (y * W + spX) * 4; d[o] = d[o + 1] = d[o + 2] = y === H >> 1 ? 0 : v; if (y === H >> 1) { d[o + 1] = 189; d[o + 2] = 248; } d[o + 3] = 255; }
    spX = (spX + 1) % W; spDirty = true;
  }
  function specFlush() { if (!spDirty) return; spDirty = false; sc.putImageData(spI, 0, 0); }
  const MI = () => { const p0 = dop ? 2.6 : 3.0, f = +X.p.f; return p0 * Math.pow(10, -0.3 * f * (dop ? VD : zf()) / 20) / Math.sqrt(f); };
  const TI = () => (dop ? 60 : 30) * +X.p.f / 210;

  /* ---- 3D ---- */
  const tb = trolley(X, 3.4, 2.4, 1.6, "#cbd5e1"); X.add(tb, -2.2, 0, 0.6);
  const phM = own(X, "#9fb4c7", { op: 0.5, r: 0.3 }), PH = X.box(2.4, 2.0, 1.6, phM); X.add(PH, -2.2, 1.7, 0.6);
  X.tag(PH, "Эд дүрсэлсэн фантом (c = 1540 м/с, 0.5 дБ/см/МГц): утсан бай (зай, тэнхлэгийн/хажуугийн нарийвчлал), цист, хэт ойлттой бай, шохойжилт, судас");
  const top = 3.7, sx = (x) => -2.2 + x / 10, sy = (z) => top - z / 10;
  CY.forEach((c) => { const s = X.sphere(c[2] / 10 * 2.2, "#0f172a", { seg: 14 }); X.add(s, sx(c[0] * 2.2 / 2), sy(c[1]), 0.6); }); HY.forEach((h) => { const s = X.sphere(h[2] / 10 * 2.2, "#f8fafc", { seg: 14 }); X.add(s, sx(h[0] * 2.2 / 2), sy(h[1]), 0.6); });
  const wg = new T.Group(); WIRES.forEach((w) => { const c = X.cyl(0.006, 0.006, 1.55, "#e2e8f0", { seg: 4 }); c.rotation.x = Math.PI / 2; c.position.set(sx(w[0] * 1.1), sy(w[1]), 0.6 - 0.78); wg.add(c); }); X.g.add(wg);
  const ves = X.cyl(0.045, 0.045, 2.4, own(X, "#b91c1c", { op: 0.55 }), { seg: 14 }); ves.rotation.z = Math.PI / 2; ves.position.set(-2.2 + 1.2, sy(VD), 0.6); X.g.add(ves);
  const NPc = 26, pIM = new T.InstancedMesh(new T.SphereGeometry(0.018, 6, 5), basic(X, { c: "#fca5a5" }), NPc), m4 = new T.Matrix4(), pp = Array.from({ length: NPc }, (_, i) => [i / NPc * 2.4, (R() - 0.5) * 0.06, (R() - 0.5) * 0.06]); X.g.add(pIM);
  const probe = new T.Group(); probe.add(X.rbox(0.5, 0.9, 0.18, 0.05, "#e5e7eb")); const lens = X.box(0.42, 0.03, 0.12, "#334155"); lens.position.y = -0.02; probe.add(lens); X.add(probe, -2.2, top + 0.03, 0.6);
  X.tag(probe, "Шугаман хувиргагч L 4–15 МГц: пьезо элементийн массив, λ/4 тохируулах давхарга, акустик линз, ар талын дарагч");
  const gelM = own(X, "#93c5fd", { op: 0.55, r: 0.05 }), gel = X.sphere(0.3, gelM, { seg: 16 }); gel.scale.set(1, 0.12, 0.6); X.add(gel, -2.2, top, 0.6);
  const beamM = basic(X, { c: "#38bdf8", op: 0.18, add: true, side: true }), beam = new T.Mesh(new T.PlaneGeometry(0.4, 1), beamM); X.add(beam, -2.2, top, 0.62); beam.renderOrder = 4;
  const pulseM = basic(X, { c: "#e0f2fe", op: 0.75, add: true, side: true }), pulse = new T.Mesh(new T.PlaneGeometry(0.42, 0.025), pulseM); X.add(pulse, -2.2, top, 0.63); pulse.renderOrder = 5;
  const dl = X.cyl(0.008, 0.008, 1, basic(X, { c: "#facc15", op: 0.9, add: true }), { seg: 6 }); X.g.add(dl);
  const gateM = X.box(0.06, 0.03, 0.06, basic(X, { c: "#facc15" })); X.g.add(gateM);
  const cart = new T.Group(); cart.add(X.rbox(2.2, 2.6, 1.8, 0.1, "#e2e8f0", { r: 0.5 })); const desk = X.rbox(2.8, 0.18, 1.9, 0.06, "#cbd5e1"); desk.position.y = 2.6; cart.add(desk);
  const kb = X.rbox(1.6, 0.06, 0.7, 0.04, "#1f2937"); kb.position.set(0, 2.78, 0.4); cart.add(kb); const tbk = X.sphere(0.12, "#64748b"); tbk.position.set(0.95, 2.8, 0.4); cart.add(tbk);
  [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7]].forEach(([x, z]) => { const w = X.cyl(0.13, 0.13, 0.1, "#111827"); w.rotation.x = Math.PI / 2; w.position.set(x, 0.0, z); cart.add(w); });
  const arm = X.cyl(0.07, 0.07, 1.3, "#94a3b8", { m: 0.6 }); arm.position.set(0, 2.78, -0.6); cart.add(arm);
  const SCR = mdev(X, { w: 4.4, h: 3.2, d: 0.25, c: "#1f2937", screen: { w: 4.2, h: 3.0, y: 1.6, px: 1024 } }); SCR.g.position.set(0, 3.9, -0.6); cart.add(SCR.g);
  X.add(cart, 3.9, 0, 0.0, -0.25); X.tag(cart, "Хэт авиан аппарат: импульсын генератор, хүлээн авагч (TGC), цацраг хэлбэржүүлэгч, скан хувиргагч, Доплер процессор");
  X.wire([-2.2, top + 0.85, 0.6], [3.2, 2.7, 0.5], "#334155", { sag: 0.9, r: 0.03 });
  const bd = board(X, 4.6, 2.4, { px: 1100, y: 1.0 }); X.add(bd.g, -5.6, 0, -2.9, 0.3); X.tag(bd.g, "Самбар: A-шугам (далайц ↔ гүн), TGC-ийн нөхөлт, акустик импеданс ба ойлтын коэффициент");
  const lb = X.label("", [-2.2, 4.9, 0.6]);

  /* ---- дэлгэц ---- */
  const gS = gate(10), gSp = gate(25), gR = gate(4);
  function drawScreen() {
    SCR.scr.set((c, W, H) => {
      const D = +X.p.D, ih = dop ? H * 0.56 : H - 30, iw = Math.min(W * 0.62, ih * 4 / D), ix = 20 + (W * 0.62 - iw) / 2, iy = 22;
      c.imageSmoothingEnabled = true; c.drawImage(icv, ix, iy, iw, ih);
      c.strokeStyle = "#334155"; c.strokeRect(ix, iy, iw, ih);
      for (let z = 0; z <= D; z++) { const y = iy + z / D * ih; c.fillStyle = "#94a3b8"; c.fillRect(ix + iw + 4, y, z % 5 ? 6 : 12, 2); if (z % 5 === 0) txt(c, String(z), ix + iw + 20, y, { f: F(16, 700), c: "#94a3b8" }); }
      c.fillStyle = "#facc15"; const fy = iy + zf() / D * ih; c.beginPath(); c.moveTo(ix - 4, fy); c.lineTo(ix - 14, fy - 7); c.lineTo(ix - 14, fy + 7); c.fill();
      if (dop) { const gy = iy + VD / D * ih, a = +X.p.ang * D2R, gx = ix + iw / 2; c.strokeStyle = "#facc15"; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(gx + Math.tan(Math.PI / 2 - a) * 0, iy); c.lineTo(gx, gy); c.stroke(); c.setLineDash([]); c.strokeRect(gx - 8, gy - 5, 16, 10);
        const sy0 = iy + ih + 14, sh = H - sy0 - 10, sw = W * 0.62, SW = scv.width, fa = (SW - spX) / SW; specFlush(); c.drawImage(scv, spX, 0, SW - spX, scv.height, 20, sy0, sw * fa, sh); if (spX > 0) c.drawImage(scv, 0, 0, spX, scv.height, 20 + sw * fa, sy0, sw * (1 - fa), sh); c.strokeStyle = "#334155"; c.strokeRect(20, sy0, W * 0.62, sh);
        const vn = vNy(); txt(c, `+${nf(vn, 0)}`, W * 0.62 + 26, sy0 + 10, { f: F(15, 700), c: "#94a3b8" }); txt(c, `−${nf(vn, 0)} см/с`, W * 0.62 + 26, sy0 + sh - 10, { f: F(15, 700), c: "#94a3b8" }); txt(c, "0", W * 0.62 + 26, sy0 + sh / 2, { f: F(15, 700), c: "#38bdf8" }); }
      const xr = W * 0.66, ln = (i, a, v, col) => { txt(c, a, xr, 40 + i * 30, { f: F(18, 600), c: "#94a3b8" }); txt(c, v, W - 14, 40 + i * 30, { f: FM(19), c: col || "#e2e8f0", a: "right" }); };
      ln(0, "Хувиргагч", `L ${nf(+X.p.f, 1)} МГц`); ln(1, "Гүн", `${D} см`); ln(2, "Gain", `${X.p.gain} дБ`); ln(3, "TGC", `${X.p.tgc} дБ/см`); ln(4, "λ", `${nf(lam() * 10, 3)} мм`);
      ln(5, "Тэнхл. нарийвч.", `${nf(axR() * 10, 2)} мм`); ln(6, "Хаж. нарийвч.", `${nf(latR(zf()) * 10, 2)} мм`); ln(7, "MI", nf(MI(), 2), MI() > 1.9 ? "#f87171" : null); ln(8, "TIS", nf(TI(), 2), TI() > 1 ? "#fbbf24" : null);
      if (dop) { ln(9, "PRF", `${nf(prf(), 2)} кГц`, +X.p.prf > prfMax() ? "#fbbf24" : null); ln(10, "θ", `${X.p.ang}°`, +X.p.ang > 60 ? "#fbbf24" : null); ln(11, "V Найквист", `${nf(vNy(), 0)} см/с`); ln(12, "f_D оргил", `${nf(fD(+X.p.v) / 1000, 2)} кГц`, fD(+X.p.v) > prf() * 500 ? "#f87171" : null); }
      if (frz) chip(c, "FREEZE", xr, H - 40, "#2563eb", "#fff", 20); if (X.p.cpl === "air") chip(c, "КОНТАКТ АЛГА — ГЕЛЬ!", 30, 40, "#dc2626", "#fff", 20);
    });
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "A-шугам (төв шугам): хүлээн авсан далайц ба TGC-ийн дараах дохио", 20, 26, { f: F(22, 800) });
      gplot(c, 10, 46, W * 0.58, H - 54, [{ pts: aline.map((p) => [p[0], p[1]]), c: "#94a3b8", w: 1.5 }, { pts: aline.map((p) => [p[0], p[2]]), c: "#2563eb", w: 1.8 }, { pts: [[0, 0], [+X.p.D, -2 * ALF * +X.p.f * +X.p.D]], c: "#e11d48", w: 2.5, dash: [8, 6] }],
        { fs: 17, xl: "z, см", yl: "дБ", xr: [0, +X.p.D], yr: [-100, 40], lines: [{ y: -60, n: "шуугианы түвшин", c: "#7c3aed" }] });
      const x0 = W * 0.62; txt(c, "Ойлт R = ((Z₂−Z₁)/(Z₂+Z₁))²", x0, 26, { f: F(21, 800) });
      const P = [["Зөөлөн эд", "Агаар"], ["Гель", "Зөөлөн эд"], ["PZT пьезокерамик", "Зөөлөн эд"], ["Тохируулах давхарга (λ/4)", "Зөөлөн эд"], ["Өөх", "Булчин"], ["Зөөлөн эд", "Яс (кортикал)"], ["Цус", "Зөөлөн эд"]];
      P.forEach(([a, b], i) => { const r = Rc(Zt[a], Zt[b]), y = 66 + i * 40; txt(c, `${a.split(" ")[0]} → ${b.split(" ")[0]}`, x0, y, { f: F(17, 600), c: "#334155" }); txt(c, r < 0.001 ? r.toExponential(1) : nf(r, 3), W - 20, y, { f: FM(19), a: "right", c: r > 0.3 ? "#dc2626" : "#0f172a" }); });
      txt(c, `Z (МРэйл): эд 1.63, яс 7.8, агаар 0.0004, PZT 30`, x0, H - 44, { f: F(16, 600), c: "#475569" }); txt(c, `PZT зузаан d = c/(2f) = ${nf(4000 / (2 * +X.p.f * 1e6) * 1000, 2)} мм`, x0, H - 16, { f: F(16, 700), c: "#0f172a" });
    });
  }

  /* ---- үйлдлүүд ---- */
  function measure() {
    const f = +X.p.f, a = axR() * 10, l = latR(zf()) * 10, pen = 60 / (2 * ALF * f);
    if (dop) { const v = +X.p.v, fd = fD(v), P = prf() * 1000, wrap = ((fd + P / 2) % P + P) % P - P / 2, vDisp = wrap * C / (2 * f * 1e6 * Math.cos(+X.p.ang * D2R)) * 100, err5 = Math.tan(+X.p.ang * D2R) * 5 * D2R * 100;
      dopRows.push([+X.p.ang, Math.round(vDisp * 10) / 10]); X.row(["Доплер", nf(f, 1), `f_D ${nf(fd / 1000, 2)} кГц`, `V_Ny ${nf(vNy(), 0)} см/с`, `V_дэлгэц ${nf(vDisp, 0)} см/с (жинхэнэ ${v})`, Math.abs(vDisp - v) > 2 ? "АЛИАСИНГ" : `±5° алдаа → ${nf(err5, 0)} %`]);
      X.note(Math.abs(vDisp - v) > 2 ? "Алиасинг: f_D > PRF/2 — PRF-ийг өсгөх, суурь шугамыг шилжүүлэх эсвэл давтамжийг бууруулна" : `θ = ${X.p.ang}°-д 5°-ийн өнцгийн алдаа хурдыг ${nf(err5, 0)} %-иар өөрчилнө (θ ≤ 60° байлгана)`, Math.abs(vDisp - v) > 2); X.step(6); return; }
    const res = (s, r) => s >= r ? "ялгарна" : "нийлнэ", ag = [0.25, 0.5, 1, 2].map((s) => res(s, a)).filter((s) => s === "ялгарна").length, lgp = [0.5, 1, 2, 3].map((s) => res(s, latR(10) * 10)).filter((s) => s === "ялгарна").length;
    meas.push({ f, a, l, pen }); X.row(["B-горим", nf(f, 1), `${nf(a, 2)} мм (${ag}/4 хос)`, `${nf(latR(10) * 10, 2)} мм @10 см (${lgp}/4 хос)`, `${nf(pen, 1)} см`, `λ = ${nf(lam() * 10, 3)} мм`]);
    X.plotSet(0, meas.map((m) => [m.f, m.a])); X.plotSet(1, meas.map((m) => [m.f, m.l])); X.plotSet(2, meas.map((m) => [m.f, m.pen])); X.step(2);
  }
  const I = {
    title: "Хэт авиан оношилгооны төхөөрөмж: пьезо хувиргагч, давтамж – гүн – нарийвчлал, акустик импеданс, TGC, B-горимын фантом, Доплер",
    goal: "<b>Пьезо хувиргагч</b>-ийн резонанс, <b>давтамж ↔ нэвтрэх гүн ↔ нарийвчлал</b>-ын тохироог фантомын утсан бай, цистээр шалгах; <b>акустик импеданс</b>-ын ялгаанаас ойлтын коэффициентыг тооцож гель яагаад хэрэгтэйг тайлбарлах; <b>сулралт</b> (0.5 дБ/см/МГц)-ыг <b>TGC</b>-ээр нөхөх; <b>Доплерын шилжилт</b> f<sub>D</sub> = 2f₀v·cosθ/c, өнцгийн алдаа, <b>алиасинг</b>, PRF-ийн хязгаар; <b>MI, TI</b>-ийг хянах.",
    kit: ["Хэт авиан аппарат (B-горим, PW Доплер)", "Шугаман хувиргагч 2–15 МГц", "Эд дүрсэлсэн QA фантом (утсан бай, цист, судас)", "Акустик гель", "Урсгалын фантом / Доплер симулятор"],
    theory: "<p><b>Пьезо:</b> зузаан d = λ<sub>PZT</sub>/2 = c<sub>PZT</sub>/(2f) (c<sub>PZT</sub> ≈ 4000 м/с → 5 МГц-д 0.4 мм). Эдэд λ = c/f = 1540/f (5 МГц → 0.31 мм).</p>" +
      "<p><b>Нарийвчлал:</b> тэнхлэгийн = SPL/2 = n·λ/2 (n ≈ 2 үе) — давтамж өсөхөд сайжирна; хажуугийн ≈ цацрагийн өргөн ≈ 1.22·λ·F# (фокуст хамгийн нарийн). <b>Сулралт</b> α ≈ 0.5 дБ/см/МГц → ойлтын нийт алдагдал 2·α·f·z; 60 дБ динамик мужид нэвтрэх гүн ≈ 60/(2·0.5·f) см (5 МГц ≈ 12 см, 2.5 МГц ≈ 24 см). <b>TGC</b> нь гүнээр өсгөлтийг 2αf дБ/см-ээр нэмж нөхнө.</p>" +
      "<p><b>Акустик импеданс</b> Z = ρc (МРэйл); ойлт R = ((Z₂ − Z₁)/(Z₂ + Z₁))². Эд–агаар R ≈ 0.999 — бүх энерги ойно, тиймээс <b>гель</b> (Z ≈ 1.5) агаарыг шахаж гаргана; PZT (30) – эд хооронд λ/4 тохируулах давхарга Z<sub>m</sub> = √(Z₁Z₂). Эд–яс R ≈ 0.43 → цаана нь <b>сүүдэр</b>; цистийн цаана <b>гэрэлтэлт</b> (сулралт бага).</p>" +
      "<p><b>Доплер:</b> f<sub>D</sub> = 2f₀·v·cosθ/c; v = f<sub>D</sub>·c/(2f₀·cosθ). θ ≤ 60° байлгана — 60°-д 5°-ийн өнцгийн алдаа ≈ 15 % хурдны алдаа. PW Доплерт Найквист: f<sub>D,max</sub> = PRF/2, PRF<sub>max</sub> = c/(2·гүн). f<sub>D</sub> &gt; PRF/2 бол <b>алиасинг</b> — спектр эсрэг тал руу «эргэнэ».</p>" +
      "<p><b>Аюулгүй байдал:</b> MI = p<sub>r,0.3</sub>(МПа)/√f(МГц) ≤ 1.9 (кавитаци), TI = W/W<sub>deg</sub> (дулаан, 1°C өсөлтөд шаардах чадал). ALARA зарчим.</p>",
    safety: "Хувиргагчийн кабель, линзийг цохиулж, нугалахгүй — элемент тасарвал дүрсэнд босоо хар зурвас гарна; ариутгахдаа үйлдвэрлэгчийн зөвшөөрсөн бодис л хэрэглэнэ (спирт линзийг гэмтээнэ). Өвчтөнд MI/TI-г хамгийн бага байлгана (ALARA); TI &gt; 1 бол хугацааг хязгаарлана.",
    steps: ["Гель тавьж фантомын дүрсийг гаргана", "Gain, TGC-ээр дүрсийг жигдрүүлнэ (A-шугамыг хар)", "2, 5, 10, 15 МГц-д нарийвчлал, нэвтрэх гүнийг хэмжинэ", "Гельгүй (агаар) үед дүрсийг харьцуулж ойлтын коэффициентыг тооцно", "Цист, шохойжилтын цаадах гэрэлтэлт ба сүүдрийг тайлбарлана", "Доплер горимд судасны хурдыг хэмжинэ", "Өнцөг, PRF-ийг өөрчилж алиасинг ба өнцгийн алдааг шалгана", "MI, TI-г бүртгэж дүгнэнэ"],
    params: [
      { k: "f", n: "Давтамж f₀", u: "МГц", min: 1, max: 15, step: 0.5, v: 5 },
      { k: "D", n: "Дүрсний гүн", u: "см", min: 3, max: 20, step: 1, v: 12 },
      { k: "gain", n: "Нийт өсгөлт (Gain)", u: "дБ", min: 0, max: 60, step: 1, v: 30 },
      { k: "tgc", n: "TGC налуу", u: "дБ/см", min: 0, max: 15, step: 0.5, v: 5 },
      { k: "cpl", n: "Хувиргагч–фантомын холбоо", opts: [["gel", "Гель"], ["water", "Усан дэвсгэр 1 см"], ["air", "Агаар (гельгүй)"]], v: "gel" },
      { k: "ang", n: "Доплерын өнцөг θ", u: "°", min: 0, max: 90, step: 1, v: 60 },
      { k: "v", n: "Урсгалын хурд (оргил)", u: "см/с", min: 5, max: 200, step: 1, v: 60 },
      { k: "prf", n: "PRF", u: "кГц", min: 0.5, max: 20, step: 0.5, v: 4 },
    ],
    actions: [{ k: "dop", n: "PW Доплер асаах/унтраах", icon: "chart", pri: true }, { k: "meas", n: "Хэмжих (нарийвчлал / хурд)", icon: "rec" }, { k: "frz", n: "Freeze", icon: "pause" }, { k: "refl", n: "Ойлтын коэффициент", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "f₀, МГц", y: "мм (нарийвчлал) · см (гүн)", type: "both", series: [{ n: "тэнхлэгийн, мм", c: "#2563eb" }, { n: "хажуугийн, мм", c: "#16a34a" }, { n: "нэвтрэх гүн, см", c: "#e11d48" }], xr: [0, 15.5] },
    cols: ["Горим", "f₀, МГц", "Тэнхлэгийн / f_D", "Хажуугийн / V_Ny", "Гүн / хурд", "Тайлбар"],
    view: { pos: [-0.4, 7.2, 13.6], target: [0.0, 3.2, -0.5] },
    reset() { dop = false; frz = false; meas = []; dopRows = []; X.act("dop", { on: false }); X.act("frz", { on: false }); X.plotClear(); X.result(null); spI.data.fill(0); for (let k = 3; k < spI.data.length; k += 4) spI.data[k] = 255; spX = 0; spDirty = true; dirtyI = true; },
    onParam(k, v) {
      if (k === "prf" && +v > prfMax()) X.note(`PRF ≤ c/(2·${VD} см) = ${nf(prfMax(), 1)} кГц — гүнээс хамаарсан хязгаар`, true);
      if (k === "cpl") { X.step(v === "air" ? 3 : 0); if (v === "air") X.note("Агаарын давхарга: R ≈ 0.999 — дохио бараг бүхэлдээ хувиргагчийн гадаргаас ойж, олон дахин ойлт (реверберац) үүснэ", true); }
      if (k === "tgc" || k === "gain") X.step(1); if (k === "f") X.step(2); if (k === "ang" && +v > 60 && dop) X.note("θ > 60° — cos θ-ийн өөрчлөлт хурц, хурдны алдаа их", true);
      if (["f", "D", "gain", "tgc", "cpl"].includes(k)) dirtyI = true;
    },
    onAction(k) {
      if (k === "dop") { dop = !dop; X.act("dop", { on: dop }); X.step(5); if (dop) X.chartCfg({ x: "θ, °", y: "Дэлгэцийн хурд, см/с", type: "both", series: [{ n: "хэмжсэн", c: "#e11d48" }, { n: "жинхэнэ", c: "#94a3b8" }], xr: [0, 90] });
        else X.chartCfg({ x: "f₀, МГц", y: "мм (нарийвчлал) · см (гүн)", type: "both", series: [{ n: "тэнхлэгийн, мм", c: "#2563eb" }, { n: "хажуугийн, мм", c: "#16a34a" }, { n: "нэвтрэх гүн, см", c: "#e11d48" }], xr: [0, 15.5] });
        if (dop) { X.plotSet(0, dopRows.slice()); X.plotSet(1, [[0, +X.p.v], [90, +X.p.v]]); } else { X.plotSet(0, meas.map((m) => [m.f, m.a])); X.plotSet(1, meas.map((m) => [m.f, m.l])); X.plotSet(2, meas.map((m) => [m.f, m.pen])); } }
      else if (k === "meas") { measure(); if (dop) { X.plotSet(0, dopRows.slice()); X.plotSet(1, [[0, +X.p.v], [90, +X.p.v]]); } }
      else if (k === "frz") { frz = !frz; X.act("frz", { on: frz }); }
      else if (k === "refl") { [["Зөөлөн эд", "Агаар"], ["Гель", "Зөөлөн эд"], ["PZT пьезокерамик", "Зөөлөн эд"], ["Зөөлөн эд", "Яс (кортикал)"], ["Өөх", "Булчин"]].forEach(([a, b]) => { const r = Rc(Zt[a], Zt[b]);
          X.row(["Ойлт", "—", `${a} ${Zt[a]}`, `${b} ${Zt[b]}`, `R = ${r < 0.001 ? r.toExponential(2) : nf(r, 4)}`, `нэвтрэх T = ${nf((1 - r) * 100, 2)} %`]); }); X.step(3); }
      else if (k === "chk") { const m = meas.slice().sort((a, b) => a.f - b.f);
        X.result(`<b>B-горим:</b> ${m.length ? m.map((q) => `${nf(q.f, 1)} МГц: тэнхл. ${nf(q.a, 2)} мм, хаж. ${nf(q.l, 2)} мм, гүн ≈ ${nf(q.pen, 0)} см`).join("; ") : "хэмжээгүй"}. Давтамж өсөхөд нарийвчлал сайжирч, нэвтрэх гүн буурна — эрхтнээс хамааран хувиргагч сонгоно.` +
          `<br><b>Доплер:</b> f<sub>D</sub> = ${nf(fD(+X.p.v) / 1000, 2)} кГц, V<sub>Ny</sub> = ${nf(vNy(), 0)} см/с ${fD(+X.p.v) > prf() * 500 ? "— <b>алиасинг</b>" : "— алиасинггүй"}. MI = ${nf(MI(), 2)}, TIS = ${nf(TI(), 2)}.`); X.step(7); }
    },
    tick(dt) {
      tt += dt; const D = +X.p.D;
      if (dirtyI && !frz && gR(dt)) { render(); drawScreen(); drawBoard(); }
      if (dop && !frz && gSp(dt)) specCol();
      if (gS(dt)) drawScreen();
      gel.visible = X.p.cpl !== "air"; gelM.color.copy(X.col(X.p.cpl === "water" ? "#7dd3fc" : "#93c5fd")); probe.position.y = top + 0.03 + (X.p.cpl === "water" ? 0.1 : 0);
      beam.scale.y = D / 10; beam.position.y = top - D / 20; beamM.opacity = X.p.cpl === "air" ? 0.04 : 0.16;
      const ph = (tt * 1.2) % 1; pulse.position.y = top - ph * D / 10; pulse.visible = !frz; pulseM.opacity = 0.75 * Math.exp(-ph * 2 * ALF * +X.p.f * D / 25);
      if (!dop) { dl.scale.set(1e-4, 1e-4, 1e-4); gateM.scale.setScalar(1e-4); } else gateM.scale.setScalar(1); if (dop) { const a = +X.p.ang * D2R, gx = -2.2, gy = sy(VD), L = VD / 10 / Math.max(0.05, Math.sin(a)) * 1, x0 = gx - Math.cos(a) * VD / 10 / Math.max(0.2, Math.tan(a)) * 0; seg(dl, gx - (VD / 10) / Math.tan(Math.max(0.05, a)), top, 0.66, gx, gy, 0.66); gateM.position.set(gx, gy - 0.015, 0.66); void L; void x0; }
      const sp = vInst(tt) / 100 * 0.25; pp.forEach((p, i) => { p[0] = (p[0] + sp * dt) % 2.4; m4.makeTranslation(-2.2 + p[0] - 0.0, sy(VD) + p[1], 0.6 + p[2]); pIM.setMatrixAt(i, m4); }); pIM.instanceMatrix.needsUpdate = true;
      setL(lb, `${nf(+X.p.f, 1)} МГц · λ ${nf(lam() * 10, 2)} мм · гүн ≈ ${nf(60 / (2 * ALF * +X.p.f), 0)} см`);
    },
    read() {
      const f = +X.p.f, fd = fD(+X.p.v);
      return [["λ (эдэд)", nf(lam() * 10, 3), "мм"], ["PZT зузаан (λ/2)", nf(4000 / (2 * f * 1e6) * 1000, 3), "мм"], ["Тэнхлэгийн нарийвчлал", nf(axR() * 10, 2), "мм"], ["Хажуугийн (фокус)", nf(latR(zf()) * 10, 2), "мм"],
        ["Фокус", nf(zf(), 1), "см"], ["Нэвтрэх гүн (60 дБ)", nf(60 / (2 * ALF * f), 1), "см"], ["Сулралт 10 см-т (2 тал)", nf(2 * ALF * f * 10, 0), "дБ"], ["Эд–агаар R", nf(Rc(1.63, 0.0004), 4)],
        ["f_D (оргил)", nf(fd / 1000, 3), "кГц"], ["V Найквист", nf(vNy(), 0), "см/с"], ["PRF / PRF_max", `${nf(prf(), 1)} / ${nf(prfMax(), 1)}`, "кГц"], ["MI", nf(MI(), 2)], ["TIS", nf(TI(), 2)]];
    },
    busy: () => false,
    snap: () => ({ meas, dopRows, dop }),
    load(s) { if (!s) return; meas = Array.isArray(s.meas) ? s.meas : []; dopRows = Array.isArray(s.dopRows) ? s.dopRows : []; dop = !!s.dop; X.act("dop", { on: dop }); dirtyI = true; },
  };
  void kOn; shadow(cart); shadow(tb);
  return I;
};

/* ======================= xray — рентген төхөөрөмжийн ажиллагаа ба QA ======================= */
// массын сулралтын коэф. (см²/г; NIST XCOM/ICRU-ийн ойролцоо утга) — лог-лог интерполяц
const XE = [10, 15, 20, 30, 40, 50, 60, 80, 100, 150];
const MU = { al: [26.2, 7.96, 3.44, 1.13, 0.568, 0.368, 0.278, 0.202, 0.170, 0.138], w: [5.33, 1.67, 0.81, 0.376, 0.268, 0.227, 0.206, 0.184, 0.171, 0.150],
  bone: [28.5, 9.03, 4.0, 1.33, 0.665, 0.424, 0.315, 0.223, 0.186, 0.149], air: [4.74, 1.33, 0.539, 0.154, 0.0683, 0.041, 0.0304, 0.0241, 0.0233, 0.025] };
const RHO = { al: 2.7, w: 1.0, pmma: 1.19, bone: 1.92 };
function muAt(k, E) { const a = MU[k]; let i = 0; while (i < XE.length - 2 && XE[i + 1] < E) i++; const t = (Math.log(E) - Math.log(XE[i])) / (Math.log(XE[i + 1]) - Math.log(XE[i])); return Math.exp(lerp(Math.log(a[i]), Math.log(a[i + 1]), t)); }
const SELF = 1.2; // анодын өөрийн шингээлт + шилэн цонх (Al экв., мм) — Крамерсын загварт нэмнэ
const HVLMIN = [[50, 1.8], [60, 2.2], [70, 2.5], [80, 2.9], [90, 3.2], [100, 3.6], [110, 3.9], [120, 4.3], [130, 4.7], [140, 5.0], [150, 5.4]];
const hvlMin = (kv) => { if (kv <= 50) return 1.8 * kv / 50; for (let i = 1; i < HVLMIN.length; i++) if (kv <= HVLMIN[i][0]) { const a = HVLMIN[i - 1], b = HVLMIN[i]; return lerp(a[1], b[1], (kv - a[0]) / (b[0] - a[0])); } return 5.4; };
ME.xray = (X) => {
  const R = rng(8080), MA = 200, CAP = 300e3;
  const FL = { none: "Гэмтэлгүй", kv: "кВ-ийн тохируулга алдаатай (+8 %)", ma: "Гүйдлийн (мА) алдаа (−15 %)", timer: "Цаг хэмжигчийн алдаа (+20 %)", inh: "Үндсэн шүүлтүүр дутуу (1.0 мм Al)", anode: "Анодын гадаргуу барзгар (ашиглалт)" };
  const kvAct = () => +X.p.kv * (X.p.fault === "kv" ? 1.08 : 1), inh = () => (X.p.fault === "inh" ? 1.0 : 2.5) + (X.p.fault === "anode" ? 1.2 : 0);
  // спектр: Крамерс N(E) ∝ (kVp − E)/E, W-ийн K шугам (> 69.5 кэВ), шүүлтүүр exp(−μρt)
  function spec(kv, alMM, pmmaCM = 0, extraAl = 0) {
    const out = []; const ch = kv > 69.5 ? 0.9 * Math.pow(kv / 69.5 - 1, 1.5) : 0;
    for (let E = 10; E < kv; E += 1) { let n = (kv - E) / E; if (E === 58) n += ch * 0.55 * (kv - 10) / 8; if (E === 59) n += ch * (kv - 10) / 8; if (E === 67) n += ch * 0.35 * (kv - 10) / 8;
      n *= Math.exp(-muAt("al", E) * RHO.al * (alMM + extraAl + SELF) / 10 - muAt("w", E) * 0.93 * RHO.pmma * pmmaCM); out.push([E, n]); }
    return out;
  }
  const kerma = (s) => s.reduce((a, [E, n]) => a + n * E * muAt("air", E), 0);
  const KN = 45 / kerma(spec(80, 2.5)); // 80 кВ, 2.5 мм Al → 45 мкГр/мАс @ 1 м
  const Yof = (kv, al) => KN * kerma(spec(kv, al)) * (X.p.fault === "ma" ? 0.85 : 1) * (X.p.fault === "anode" ? 0.85 : 1);
  const TH = () => +X.p.ph, SID = () => +X.p.sid, SPR = () => 0.25 * TH(), Tp = 0.7, Ts = 0.1;
  let heat = 0, st = "idle", stT = 0, last = null, hvl = [], lin = [], imgOK = false, rot = 0, rpm = 0, dirtyB = true, rep = [];
  const [icv, ic] = canvas(256, 256), img = ic.createImageData(256, 256);
  function expose(mAsSet, o = {}) {
    const kv = kvAct(), al = inh() + +X.p.filt, sid = SID(), t = TH(), spr = SPR(), grid = !!X.p.grid;
    const Y = Yof(kv, al), K1 = Y * (100 / sid) ** 2; // мкГр/мАс детекторын өмнө (фантомгүй)
    const sP = spec(kv, al, t), sA = spec(kv, al), trans = kerma(sP) / kerma(sA), sprE = grid ? spr * Ts / Tp : spr, gT = grid ? Tp : 1;
    const Kdet1 = K1 * trans * (1 + sprE) * gT; // нэг мАс-д детекторын тун (тархалттай)
    let mAs = mAsSet; if (X.p.aec && !o.noAec) mAs = clamp(2.5 / Math.max(1e-9, Kdet1), 0.5, 400);
    const tf = X.p.fault === "timer" ? 1.2 : 1, mAsAct = mAs * tf, Kdet = Kdet1 * mAsAct, ssd = sid - t - 5, esd = Y * mAsAct * (100 / ssd) ** 2 * 1.35 / 1000;
    const kvm = kv * (1 + R.g() * 0.006), tms = mAs / MA * 1000 * tf, J = kv * mAsAct;
    return { kv, kvSet: +X.p.kv, al, mAs, mAsAct, Y, K1: K1 * mAsAct, Kdet, esd, kvm, tms, J, spr: sprE, trans, grid, t, sid, sP, sA, EI: 100 * Kdet, cp: (a) => contrast(kv, al, t, a, sprE) };
  }
  function contrast(kv, al, t, alDisc, spr) { const a = kerma(spec(kv, al, t)), b = kerma(spec(kv, al, t, alDisc)); return (1 - b / a) / (1 + spr); }
  function render(e) {
    const d = img.data, N = 3000 * e.Kdet, cAl = [0.1, 0.2, 0.4, 0.8, 1.6].map((a) => contrast(e.kv, e.al, e.t, a, e.spr)), cB = (() => { const s0 = kerma(spec(e.kv, e.al, e.t)); let s1 = 0; spec(e.kv, e.al, e.t).forEach(([E, n]) => (s1 += n * E * muAt("air", E) * Math.exp(-muAt("bone", E) * RHO.bone * 0.8))); return (1 - s1 / s0) / (1 + e.spr); })();
    const sig = 1 / Math.sqrt(Math.max(1, N)), gN = rng(99 + Math.round(e.mAsAct * 10));
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      let c = 0; for (let k = 0; k < 5; k++) { const cx = 36 + k * 46, cy = 78; if ((x - cx) ** 2 + (y - cy) ** 2 < 16 * 16) c = cAl[k]; }
      if (x > 30 && x < 226 && y > 150 && y < 176) c = cB; if (x > 30 && x < 226 && y > 196 && y < 228) c = cAl[4] * (1 + Math.floor((x - 30) / 39.2)) / 3;
      const s = (1 - c) * (1 + gN.g() * sig), v = clamp(0.42 + (1 - s) * 2.6, 0, 1) * (e.Kdet > 30 ? 0.3 : 1), o = (y * 256 + x) * 4, q = Math.round(255 * v); d[o] = d[o + 1] = d[o + 2] = q; d[o + 3] = 255; }
    ic.putImageData(img, 0, 0); imgOK = true;
  }
  function hvlCalc(pts) { for (let i = 1; i < pts.length; i++) if (pts[i][1] <= 0.5) { const a = pts[i - 1], b = pts[i]; return a[0] + (b[0] - a[0]) * Math.log(a[1] / 0.5) / Math.log(a[1] / b[1]); } return NaN; }

  /* ---- 3D ---- */
  const VS = 0.035, tblY = 1.7, colX = -6.2, txc = -2.2;
  const col = X.box(0.5, 8.0, 0.5, "#cbd5e1", { m: 0.3 }); X.add(col, colX, 0, -0.9); const base = X.box(1.4, 0.15, 1.4, "#94a3b8"); X.add(base, colX, 0, -0.9);
  const carr = new T.Group(); X.g.add(carr); const armB = X.box(4.2, 0.3, 0.35, "#e2e8f0", { m: 0.2 }); armB.position.set(colX + 2.1, 0, -0.9); carr.add(armB);
  const houM = own(X, "#d1d5db", { op: 0.45, m: 0.4, r: 0.35 }), hou = X.cyl(0.5, 0.5, 1.9, houM, { seg: 28 }); hou.rotation.x = Math.PI / 2; hou.position.set(txc, -0.35, -0.9); carr.add(hou);
  const anode = new T.Group(); anode.position.set(txc, -0.35, -0.6); carr.add(anode); const disk = X.cyl(0.3, 0.3, 0.07, "#9ca3af", { m: 0.9, r: 0.25, seg: 24 }); disk.rotation.x = Math.PI / 2; anode.add(disk);
  const stripe = X.box(0.04, 0.5, 0.08, "#475569"); anode.add(stripe); const stem = X.cyl(0.05, 0.05, 0.6, "#64748b", { m: 0.8 }); stem.rotation.x = Math.PI / 2; stem.position.z = -0.3; anode.add(stem);
  const catM = own(X, "#78716c", { m: 0.7, e: "#ff9d3d", ei: 0 }), cath = X.cyl(0.12, 0.16, 0.22, catM, { seg: 14 }); cath.rotation.x = -Math.PI / 2; cath.position.set(txc, -0.35, -1.25); carr.add(cath);
  const coll = X.rbox(0.8, 0.5, 0.8, 0.05, "#f1f5f9"); coll.position.set(txc, -1.35, -0.6); carr.add(coll); const knC = X.cyl(0.08, 0.08, 0.08, "#111827"); knC.rotation.x = Math.PI / 2; knC.position.set(txc + 0.25, -1.1, -0.18); carr.add(knC);
  X.tag(hou, "Рентген хоолой (шилэн бүрхүүл, тос): эргэдэг вольфрам анод (3000/9000 эрг/мин), катод — улайссан утас, фокусын цэг 0.6/1.2 мм; хамгаалалтын хаалт, үндсэн шүүлтүүр ≥ 2.5 мм Al");
  X.tag(coll, "Коллиматор: гэрлэн талбар, хөдлөх хар тугалган хаалт, нэмэлт шүүлтүүрийн суурь (Al, Cu)");
  const beamM = basic(X, { c: "#c4b5fd", op: 0, add: true, side: true }), beam = X.cyl(0.02, 1.0, 1, beamM, { seg: 4, open: true }); beam.rotation.y = Math.PI / 4; X.g.add(beam); beam.renderOrder = 4;
  const lfM = basic(X, { c: "#fef9c3", op: 0.35, add: true }), lf = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), lfM); lf.rotation.x = -Math.PI / 2; X.g.add(lf);
  const table = X.box(6.0, 0.22, 2.8, "#e5e7eb"); X.add(table, txc, tblY - 0.22, -0.6); [[-2.7, -1.1], [2.7, -1.1], [-2.7, 1.1], [2.7, 1.1]].forEach(([x, z]) => { const l = X.box(0.2, tblY - 0.22, 0.2, "#94a3b8"); X.add(l, txc + x, 0, -0.6 + z); });
  const buck = X.box(1.8, 0.3, 1.8, "#334155"); X.add(buck, txc, tblY - 0.55, -0.6); X.tag(buck, "Детектор (DR, CsI) ба сарнилын тор (Bucky, 10:1, 40 шугам/см) + AEC иончлолын камер");
  const gridV = X.box(1.6, 0.04, 1.6, "#64748b"); X.add(gridV, txc, tblY - 0.22, -0.6);
  const phM = own(X, "#bae6fd", { op: 0.45, r: 0.1 }), phantom = X.box(1.5, 1, 1.5, phM); X.add(phantom, txc, tblY, -0.6); X.tag(phantom, "PMMA фантом (өвчтөний биеийн эквивалент: 20 см ≈ насанд хүрэгчийн хэвлий) + Al диск, ясны оруулгатай контраст-дэлгэрэнгүй тест");
  const kvm = X.rbox(0.9, 0.12, 0.5, 0.04, "#f59e0b"); X.add(kvm, txc + 1.15, tblY, -0.2); X.tag(kvm, "кВ ба тунгийн хэмжигч (нэвтрэхгүй, хагас дамжуулагч): kVp, хугацаа, кермa, HVL");
  X.wire([txc + 1.6, tblY + 0.06, -0.2], [3.5, 1.6, 1.0], "#1f2937", { sag: 0.4, r: 0.02 });
  const alG = new T.Group(); X.add(alG, txc, 0, -0.6); const alS = []; for (let i = 0; i < 5; i++) { const s = X.box(0.9, 0.012, 0.9, "#cbd5e1", { m: 0.9, r: 0.3 }); s.position.y = i * 0.03; alG.add(s); alS.push(s); } alG.visible = false;
  // удирдлагын пульт (хар тугалган хамгаалалтын ард)
  const scrn = X.box(0.12, 3.4, 2.6, "#94a3b8", { m: 0.3 }); X.add(scrn, 2.6, 0, 0.6); const win = X.box(0.14, 0.9, 1.2, own(X, "#a7f3d0", { op: 0.35 })); X.add(win, 2.6, 2.2, 0.6);
  X.tag(scrn, "Хар тугалган хамгаалалтын хаалт (2 мм Pb экв.), хар тугалган шилэн цонх — оператор туяа өгөх үед ард нь зогсоно");
  const CON = mdev(X, { w: 2.4, h: 1.3, d: 1.2, c: "#e2e8f0", screen: { w: 1.9, h: 0.85, y: 0.78, px: 560 } }); CON.g.rotation.x = -0.3; X.add(CON.g, 4.4, 1.9, 1.2, -0.25); const ct = trolley(X, 2.6, 1.6, 1.9, "#cbd5e1"); X.add(ct, 4.4, 0, 1.2, -0.25);
  X.tag(CON.g, "Генераторын пульт (өндөр давтамжийн, 50 кВт): кВ, мАс, AEC, анодын дулаан; хоёр шатлалт товч Prep → Expose");
  const xl = lamp(X, "#facc15", 0.12); xl.g.position.set(5.6, 2.8, 1.7); X.g.add(xl.g); X.tag(xl.g, "«ТУЯА» заагч гэрэл");
  const IMG = mdev(X, { w: 2.6, h: 2.4, d: 0.25, c: "#111827", screen: { w: 2.4, h: 2.2, y: 1.2, px: 512 } }); X.add(IMG.g, 5.4, 2.9, -2.4, -0.3); const ip = X.cyl(0.06, 0.06, 2.9, "#64748b"); X.add(ip, 5.4, 0, -2.5);
  X.tag(IMG.g, "Дүрсний дэлгэц: PMMA фантомын рентген зураг (Al диск 0.1–1.6 мм, ясны оруулга)");
  const bd = board(X, 4.4, 2.5, { px: 1100, y: 2.2 }); X.add(bd.g, 1.3, 0, -2.9); X.tag(bd.g, "Самбар: рентген спектр (Крамерс + W-ийн шугамууд), шүүлтүүр, фантомын дараах спектр");
  const lb = X.label("", [txc, 7.2, -0.6]);
  function place() {
    const sidU = SID() * VS, yD = tblY - 0.4, yF = yD + sidU; carr.position.y = yF + 0.35 - 0; armB.position.y = 0; col.scale.y = (yF + 1.0) / 8.0;
    const tU = TH() * VS; phantom.visible = TH() > 0; phantom.scale.y = Math.max(0.01, tU); phantom.position.y = tblY;
    const fld = 0.75; beam.scale.set(fld, sidU, fld); beam.position.set(txc, yD, -0.6); lf.position.set(txc, tblY + tU + 0.012, -0.6); gridV.visible = !!X.p.grid;
    kvm.position.set(TH() > 0 ? txc + 1.15 : txc, tblY, TH() > 0 ? -0.2 : -0.6); alG.position.y = yD + sidU * 0.55;
  }

  /* ---- дэлгэц ---- */
  const gC = gate(10);
  function drawCon() {
    CON.scr.set((c, W, H) => {
      txt(c, `${X.p.kv} кВ`, 16, 34, { f: FM(42), c: "#4ade80" }); txt(c, X.p.aec ? "AEC" : `${X.p.mas} мАс`, W / 2 + 10, 34, { f: FM(42), c: X.p.aec ? "#fbbf24" : "#4ade80" });
      txt(c, `${MA} мА · ${nf(+X.p.mas / MA * 1000, 0)} мс · SID ${SID()} см · ${X.p.grid ? "тор" : "торгүй"}`, 16, 78, { f: F(18, 700), c: "#94a3b8" });
      const hp = heat / CAP; txt(c, "Анодын дулаан", 16, 112, { f: F(17, 700), c: "#94a3b8" }); rr(c, 160, 100, W - 180, 24, 6); c.fillStyle = "#1f2937"; c.fill(); rr(c, 160, 100, (W - 180) * clamp(hp, 0, 1), 24, 6); c.fillStyle = hp > 0.8 ? "#ef4444" : hp > 0.5 ? "#f59e0b" : "#22c55e"; c.fill();
      txt(c, `${nf(heat / 1000, 1)} / ${CAP / 1000} кHU`, W - 24, 112, { f: FM(16), c: "#e2e8f0", a: "right" });
      const s = st === "prep" ? "PREP — анод эргэж байна" : st === "exp" ? "☢ ТУЯА" : last ? `EI ${nf(last.EI, 0)} · DI ${nf(10 * lg(last.EI / 250), 1)} · ESD ${nf(last.esd, 2)} мГр` : "Бэлэн";
      txt(c, s, 16, H - 40, { f: F(24, 800), c: st === "exp" ? "#facc15" : "#e2e8f0" });
    });
    IMG.scr.set((c, W, H) => { if (!imgOK) { txt(c, "Зураг алга — «Туяа өгөх»", W / 2, H / 2, { f: F(22, 700), c: "#64748b", a: "center" }); return; }
      c.imageSmoothingEnabled = true; c.drawImage(icv, 10, 10, W - 20, H - 60); txt(c, last ? `${nf(last.kv, 0)} кВ · ${nf(last.mAsAct, 1)} мАс · ${last.t} см PMMA · ${last.grid ? "тор" : "торгүй"} · EI ${nf(last.EI, 0)}` : "", W / 2, H - 26, { f: F(17, 700), c: "#e2e8f0", a: "center" }); });
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      const kv = kvAct(), al = inh() + +X.p.filt, sA = spec(kv, al), s0 = spec(kv, 0.0001), sP = spec(kv, al, TH()), mx = Math.max(...s0.map((p) => p[1]), 1e-9);
      txt(c, `Рентген спектр: ${nf(kv, 0)} кВ, шүүлтүүр ${nf(al, 1)} мм Al${TH() ? `, ${TH()} см PMMA-ийн дараа (×${nf(1 / Math.max(1e-9, kerma(sP) / kerma(sA)), 0)})` : ""}`, 20, 26, { f: F(22, 800) });
      const S = [{ pts: s0.map(([E, n]) => [E, n / mx]), c: "#cbd5e1", w: 2 }, { pts: sA.map(([E, n]) => [E, n / mx]), c: "#2563eb", w: 3 }];
      if (TH()) { const m2 = Math.max(...sP.map((p) => p[1]), 1e-12); S.push({ pts: sP.map(([E, n]) => [E, n / m2 * 0.6]), c: "#e11d48", w: 2.5, dash: [8, 5] }); }
      const eAvg = (s) => s.reduce((a, [E, n]) => a + E * n, 0) / Math.max(1e-12, s.reduce((a, [, n]) => a + n, 0));
      gplot(c, 10, 46, W * 0.7, H - 54, S, { fs: 17, xl: "E, кэВ", yl: "N(E), харьц.", xr: [10, 150], yr: [0, 1.05], lines: [{ x: eAvg(sA), n: "Ē " + nf(eAvg(sA), 0) + " кэВ", c: "#2563eb" }] });
      const x0 = W * 0.73; let y = 70; const ln = (a, v, cl) => { txt(c, a, x0, y, { f: F(18, 600), c: "#475569" }); y += 26; txt(c, v, x0 + 10, y, { f: FM(20), c: cl || "#0f172a" }); y += 36; };
      ln("саарал — шүүлтүүргүй", "W Kα 58–59, Kβ 67 кэВ"); ln("Y (1 м)", `${nf(Yof(kv, al), 1)} мкГр/мАс`); ln("HVL (хэмжсэн)", hvl.length ? `${nf(hvlCalc(hvl), 2)} мм Al` : "—"); ln("HVL доод хязгаар", `${nf(hvlMin(+X.p.kv), 1)} мм Al`);
    });
  }

  /* ---- үйлдлүүд ---- */
  function start() {
    if (st !== "idle") return; const e = expose(+X.p.mas); if (heat + e.J > CAP) { X.note(`Анод хэт халах эрсдэл: ${nf((heat + e.J) / 1000, 0)} кHU > ${CAP / 1000} кHU — хөргөх хүлээ (түгжээ)`, true); return; }
    st = "prep"; stT = 0; X.note("Prep: катодын утсыг халааж, анодыг эргүүлж байна…");
  }
  function done() {
    const e = expose(+X.p.mas); heat += e.J; last = e; render(e); rep.push(e.K1);
    X.row(["Зураг", `${X.p.kv} / ${nf(e.kvm, 1)}`, nf(e.mAsAct, 1), nf(e.K1, 1), nf(e.K1 / e.mAsAct, 1), `${e.t} см PMMA, ${e.grid ? "тор" : "торгүй"}, ESD ${nf(e.esd, 2)} мГр, EI ${nf(e.EI, 0)}`, Math.abs(10 * lg(e.EI / 250)) <= 1 ? "EI хэвийн" : e.EI > 250 ? "хэт тун" : "дутуу тун"]);
    X.step(TH() ? 4 : 1); if (X.p.aec) X.step(6); dirtyB = true;
    if (Math.abs(10 * lg(e.EI / 250)) > 3) X.note(`Илрүүлэгчийн тун ${nf(e.Kdet, 2)} мкГр (DI ${nf(10 * lg(e.EI / 250), 1)}) — ${e.EI > 250 ? "шаардлагагүй их тун" : "шуугиантай зураг"}`, true);
  }
  function doHVL() {
    const kv = kvAct(), al = inh() + +X.p.filt, K0 = kerma(spec(kv, al)); hvl = [];
    for (let a = 0; a <= 6; a += 1) { const r = kerma(spec(kv, al, 0, a)) / K0 * (1 + R.g() * 0.004); hvl.push([a, r]); X.row(["HVL", `${X.p.kv}`, nf(+X.p.mas, 1), nf(r * Yof(kv, al) * (100 / SID()) ** 2 * +X.p.mas, 1), nf(r, 3), `+${a} мм Al (нарийн цацраг)`, ""]); }
    const h = hvlCalc(hvl), mn = hvlMin(+X.p.kv); X.chartCfg({ x: "Нэмсэн Al, мм", y: "K / K₀", type: "both", series: [{ n: "K/K₀", c: "#2563eb" }], logy: true, fit: false, yr: [0.08, 1.05], xr: [0, 6], lines: [{ y: 0.5, n: "0.5", c: "#e11d48" }, { x: h, n: "HVL", c: "#16a34a" }] }); X.plotSet(0, hvl);
    X.row(["HVL дүн", `${X.p.kv}`, "—", "—", "—", `HVL = ${nf(h, 2)} мм Al (хязгаар ≥ ${nf(mn, 1)})`, h >= mn ? "OK" : "ТЭНЦЭЭГҮЙ"]); X.note(h >= mn ? `HVL ${nf(h, 2)} мм Al ≥ ${nf(mn, 1)} — шүүлтүүр хангалттай` : `HVL ${nf(h, 2)} < ${nf(mn, 1)} мм Al — зөөлөн цацраг арьсны тунг өсгөнө! Шүүлтүүр шалга`, h < mn);
    alG.visible = true; alT = 3; X.step(2); dirtyB = true;
  }
  let alT = 0;
  function doQA() {
    const ks = [], ys = []; for (let i = 0; i < 5; i++) { const e = expose(+X.p.mas, { noAec: true }), k = e.K1 * (1 + R.g() * 0.01); ks.push(e.kvm * (1 + R.g() * 0.004)); ys.push(k); }
    const mk = ks.reduce((a, b) => a + b) / 5, my = ys.reduce((a, b) => a + b) / 5, cv = Math.sqrt(ys.reduce((a, b) => a + (b - my) ** 2, 0) / 4) / my, dk = (mk / +X.p.kv - 1) * 100, e = expose(+X.p.mas, { noAec: true }), tExp = e.tms;
    X.row(["QA кВ", `${X.p.kv} / ${nf(mk, 1)}`, nf(+X.p.mas, 1), nf(my, 1), nf(my / +X.p.mas, 1), `кВ алдаа ${dk >= 0 ? "+" : ""}${nf(dk, 1)} %, t = ${nf(tExp, 0)} мс (тохир. ${nf(+X.p.mas / MA * 1000, 0)}), CV = ${nf(cv, 3)}`,
      Math.abs(dk) <= 5 && cv <= 0.05 && Math.abs(tExp / (+X.p.mas / MA * 1000) - 1) <= 0.1 ? "OK" : "ТЭНЦЭЭГҮЙ"]);
    X.note(Math.abs(dk) > 5 ? `кВ-ийн алдаа ${nf(dk, 1)} % > ±5 % — генераторыг тохируулна` : Math.abs(tExp / (+X.p.mas / MA * 1000) - 1) > 0.1 ? "Туяаны хугацааны алдаа > ±10 %" : "кВ, хугацаа, давтагдал хэвийн", Math.abs(dk) > 5 || Math.abs(tExp / (+X.p.mas / MA * 1000) - 1) > 0.1); X.step(3);
  }
  function doLin() {
    lin = []; for (const m of [5, 10, 20, 40, 80]) { const e = expose(m, { noAec: true }); lin.push([m, e.K1 * (1 + R.g() * 0.008)]); }
    const y = lin.map((p) => p[1] / p[0]); let L = 0; for (let i = 1; i < y.length; i++) L = Math.max(L, Math.abs(y[i] - y[i - 1]) / (y[i] + y[i - 1]));
    X.chartCfg({ x: "мАс", y: "K, мкГр", type: "both", series: [{ n: "K(мАс)", c: "#7c3aed" }], logy: false, xr: [0, 85], yr: undefined, lines: [], fit: true }); X.plotSet(0, lin);
    X.row(["мАс шугаман", `${X.p.kv}`, "5…80", nf(lin[4][1], 1), nf(y[2], 1), `шугаман бус коэф. L = ${nf(L, 3)} (≤ 0.1)`, L <= 0.1 ? "OK" : "ТЭНЦЭЭГҮЙ"]); X.step(3);
  }
  const I = {
    title: "Рентген төхөөрөмжийн ажиллагаа: хоолой, кВ–спектр–контраст, мАс–тун–шуугиан, HVL, сарнилын тор, AEC, анодын дулаан, QA",
    goal: "Рентген хоолойн ажиллагаа (катод, эргэдэг анод, фокус), <b>кВ-ийн</b> спектр ба дүрсний контрастад, <b>мАс-ийн</b> тун ба квантын шуугианд үзүүлэх нөлөө; <b>HVL</b>-ийг Al шүүлтүүрээр хэмжиж IEC 60601-1-3-ийн доод хязгаартай харьцуулах; <b>сарнилын тор</b>, <b>зай</b> (урвуу квадрат), <b>AEC</b>-ийн ажиллагаа, <b>өвчтөний арьсны тун</b> (ESD), <b>анодын дулааны ачаалал</b>; кВ хэмжигчээр <b>чанарын баталгаажуулалт</b> (кВ ±5 %, хугацаа, давтагдал, мАс-ийн шугаман байдал).",
    kit: ["Рентген аппарат (өндөр давтамжийн генератор, эргэдэг анодтой хоолой, коллиматор)", "DR детектор, сарнилын тор (Bucky), AEC камер", "Нэвтрэхгүй кВ / тунгийн хэмжигч", "Al шүүлтүүрийн хавтан 1 мм × 6 (99.9 %)", "PMMA фантом 5–20 см, контраст-дэлгэрэнгүй тест", "Хар тугалган хамгаалалт, дозиметр"],
    theory: "<p><b>Хоолой:</b> катодын утсыг халааж (термоэлектрон ялгарал) электроныг кВ хүчдэлээр вольфрам анод руу хурдасгана; ~99 % нь дулаан болно → эргэдэг анод, дулааны багтаамж (HU = кВ·мАс·k, энд J = кВ·мАс). Тоормослох цацраг — <b>Крамерсын</b> тасралтгүй спектр N(E) ∝ (кВp − E)/E, E<sub>max</sub> = e·кВp; W-ийн K шугамууд (58–59, 67 кэВ) кВp &gt; 69.5 кВ-д.</p>" +
      "<p><b>кВ</b> ↑ → нэвтрэлт ↑, <b>контраст ↓</b>, гаралт ∝ кВ²…кВ<sup>2.5</sup>; <b>мАс</b> ↑ → тун шугамаар ↑, квантын шуугиан σ/S = 1/√N ↓ (SNR ∝ √мАс). <b>Шүүлтүүр</b> бага энергийн (арьсанд шингэх) фотоныг хасаж цацрагийг «хатууруулна».</p>" +
      "<p><b>HVL</b> — кермийг хоёр дахин бууруулах Al зузаан: K(x) = K₀·e<sup>−μx</sup> → HVL = ln2/μ (олон энергитэй цацрагт хэмжилтээр). IEC 60601-1-3: 80 кВ-д ≥ 2.9 мм Al, 100 кВ-д ≥ 3.6 мм Al.</p>" +
      "<p><b>Тархалт:</b> 20 см эдэд тархалт/анхдагч харьцаа SPR ≈ 4–6 → контраст C = C₀/(1 + SPR). <b>Тор</b> (10:1) анхдагчийн ≈ 70 %, тархалтын ≈ 10 %-ийг нэвтрүүлнэ; Bucky коэф. ≈ 3–5 дахин их тун. <b>Зай:</b> K ∝ 1/d². <b>ESD</b> = Y(кВ)·мАс·(100/SSD)²·BSF (BSF ≈ 1.35). <b>AEC</b> нь детекторын өмнөх камераар тунг хэмжиж зорилтот (≈ 2.5 мкГр) хүрмэгц туяаг таслана; EI = 100·K<sub>дет</sub> (IEC 62494-1), DI = 10·lg(EI/EI<sub>T</sub>).</p>" +
      "<p><b>QA хүлцэл:</b> кВ ±5 %, туяаны хугацаа ±10 %, гаралтын давтагдал CV ≤ 0.05, мАс-ийн шугаман байдал L = |Y₁−Y₂|/(Y₁+Y₂) ≤ 0.1.</p>",
    safety: "Туяа өгөхдөө хамгаалалтын хаалтын ард зогсоно; өрөөний хаалга хаалттай, «ТУЯА» гэрэл асна; хувийн дозиметр зүүнэ. Цацраг хамгаалалтын нарийвчилсан туршилт (хар тугалганы зузаан, хамгаалалт) — «Цөмийн физик: цацрагийн сулралт» туршилтад. ALARA: тунг аль болох бага байлгана.",
    steps: ["Хоолой, коллиматорын гэрлэн талбар, анодын дулааны төлвийг шалгана", "Фантомгүйгээр туяа өгч кВ хэмжигчээр кВp, хугацаа, кермийг хэмжинэ", "Al хавтангаар HVL хэмжиж хязгаартай харьцуулна", "кВ ±5 %, давтагдал, мАс-ийн шугаман байдлыг шалгана", "PMMA фантомоор кВ, мАс-ийг өөрчилж контраст ба шуугианыг харьцуулна", "Тортой/торгүй, SID-ийг өөрчилж тархалт ба урвуу квадратыг шалгана", "AEC-ийн ажиллагаа, ESD, EI-г бүртгэнэ", "Гэмтлийг илрүүлж дүгнэлт гаргана"],
    params: [
      { k: "kv", n: "Хоолойн хүчдэл", u: "кВ", min: 40, max: 150, step: 1, v: 80 },
      { k: "mas", n: "Гүйдэл × хугацаа", u: "мАс", min: 0.5, max: 200, step: 0.5, v: 10 },
      { k: "filt", n: "Нэмэлт шүүлтүүр", u: "мм Al", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "sid", n: "Эх үүсвэр–детекторын зай (SID)", u: "см", min: 80, max: 180, step: 5, v: 110 },
      { k: "ph", n: "PMMA фантом", opts: [["0", "Фантомгүй (QA хэмжигч)"], ["5", "5 см"], ["10", "10 см"], ["20", "20 см (хэвлий)"]], v: "0" },
      { k: "grid", n: "Сарнилын тор (Bucky)", bool: true, v: false },
      { k: "aec", n: "AEC (автомат тун)", bool: true, v: false },
      { k: "fault", n: "Гэмтэл оруулах", opts: Object.entries(FL), v: "none" },
    ],
    actions: [{ k: "exp", n: "Туяа өгөх (Prep → Expose)", icon: "zap", pri: true }, { k: "hvl", n: "HVL хэмжих (0–6 мм Al)", icon: "chart" }, { k: "qa", n: "кВ / хугацаа / давтагдал QA", icon: "check" }, { k: "lin", n: "мАс шугаман байдал", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нэмсэн Al, мм", y: "K / K₀", type: "both", series: [{ n: "K/K₀", c: "#2563eb" }], logy: true, yr: [0.08, 1.05], xr: [0, 6], lines: [{ y: 0.5, n: "0.5", c: "#e11d48" }] },
    cols: ["Туршилт", "кВ тохир./хэмж.", "мАс", "K, мкГр", "Y, мкГр/мАс", "Нэмэлт", "Дүгнэлт"],
    view: { pos: [-1.2, 7.8, 16.4], target: [-1.0, 3.2, -0.6] },
    reset() { heat = 0; st = "idle"; last = null; hvl = []; lin = []; rep = []; imgOK = false; alG.visible = false; X.plotClear(); X.result(null); place(); dirtyB = true; },
    onParam(k, v) {
      if (k === "sid" || k === "ph" || k === "grid") place(); if (k === "sid") X.step(5); if (k === "grid") X.step(5); if (k === "ph" && +v > 0) X.note(`${v} см PMMA: SPR ≈ ${nf(0.25 * +v, 1)} — тортой бол ≈ ${nf(0.25 * +v * Ts / Tp, 2)}`);
      if (k === "aec" && v) X.note("AEC: мАс-ийг детекторын тун 2.5 мкГр хүрэхэд автоматаар тасална (нөөц 400 мАс)"); dirtyB = true;
    },
    onAction(k) {
      if (k === "exp") start(); else if (k === "hvl") doHVL(); else if (k === "qa") doQA(); else if (k === "lin") doLin();
      else if (k === "chk") { const h = hvl.length ? hvlCalc(hvl) : NaN, e = last;
        X.result(`<b>Хоолой:</b> ${nf(kvAct(), 0)} кВ (тохир. ${X.p.kv}), Y = ${nf(Yof(kvAct(), inh() + +X.p.filt), 1)} мкГр/мАс @ 1 м, үндсэн+нэмэлт шүүлтүүр ${nf(inh() + +X.p.filt, 1)} мм Al. ` +
          `HVL = ${Number.isFinite(h) ? nf(h, 2) + " мм Al " + (h >= hvlMin(+X.p.kv) ? "(хангана)" : "(<b>хангахгүй</b>)") : "хэмжээгүй"}.<br>` +
          (e ? `<b>Сүүлийн зураг:</b> ${e.t} см PMMA, ${e.grid ? "тортой" : "торгүй"}, ${nf(e.mAsAct, 1)} мАс → ESD ${nf(e.esd, 2)} мГр, детектор ${nf(e.Kdet, 2)} мкГр (EI ${nf(e.EI, 0)}), 1 мм Al-ийн контраст ${nf(e.cp(1) * 100, 1)} %.` : "Зураг аваагүй.") +
          (X.p.fault !== "none" ? `<br>Оруулсан гэмтэл: <b>${FL[X.p.fault]}</b>.` : "")); X.step(7); }
    },
    tick(dt) {
      heat = Math.max(0, heat - heat / 240 * dt - 50 * dt);
      if (st === "prep") { stT += dt; rpm = Math.min(1, rpm + dt); if (stT >= 0.9) { st = "exp"; stT = 0; } }
      else if (st === "exp") { stT += dt; const e = expose(+X.p.mas); if (stT >= Math.max(0.35, e.tms / 1000)) { st = "idle"; done(); } }
      else rpm = Math.max(0, rpm - dt * 0.25);
      rot += rpm * 30 * dt; anode.rotation.z = rot; catM.emissiveIntensity = st !== "idle" ? 1.4 : 0.15;
      beamM.opacity = st === "exp" ? 0.22 + 0.05 * Math.sin(stT * 40) : 0; xl.set(st === "exp"); lfM.opacity = 0.3;
      if (alT > 0) { alT -= dt; if (alT <= 0) alG.visible = false; }
      if (gC(dt)) drawCon(); if (dirtyB) { dirtyB = false; drawBoard(); }
      setL(lb, st === "exp" ? "☢ ТУЯА" : st === "prep" ? "Prep…" : `${X.p.kv} кВ · ${X.p.aec ? "AEC" : X.p.mas + " мАс"}`);
    },
    read() {
      const e = expose(+X.p.mas), h = hvl.length ? hvlCalc(hvl) : NaN;
      return [["кВ тохир. / бодит", `${X.p.kv} / ${nf(kvAct(), 1)}`, "кВ"], ["Нийт шүүлтүүр", nf(inh() + +X.p.filt, 1), "мм Al"], ["Гаралт Y (1 м)", nf(e.Y, 1), "мкГр/мАс"], ["мАс (AEC-тай бол бодит)", nf(e.mAsAct, 1), "мАс"],
        ["Туяаны хугацаа", nf(e.tms, 0), "мс"], ["K детекторын хавтгайд (фантомгүй)", nf(e.K1, 1), "мкГр"], ["Детекторын тун", nf(e.Kdet, 2), "мкГр"], ["SPR (торын дараа)", nf(e.spr, 2)],
        ["ESD", nf(e.esd, 3), "мГр"], ["EI / DI", `${nf(e.EI, 0)} / ${nf(10 * lg(e.EI / 250), 1)}`], ["HVL", Number.isFinite(h) ? nf(h, 2) : "—", "мм Al"], ["Анодын дулаан", nf(heat / 1000, 1), "кHU"], ["1 мм Al контраст", nf(e.cp(1) * 100, 2), "%"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ hvl, lin, heat }),
    load(s) { if (!s) return; hvl = Array.isArray(s.hvl) ? s.hvl : []; lin = Array.isArray(s.lin) ? s.lin : []; heat = +s.heat || 0; if (hvl.length) X.plotSet(0, hvl); dirtyB = true; },
  };
  shadow(carr); return I;
};

/* ======================= lab — эмнэлгийн лабораторийн тоног төхөөрөмж ======================= */
ME.lab = (X) => {
  const R = rng(6060);
  const ROT = { swing: { n: "Хэлбэлзэх сав 4×250 мл (r 17.5 см)", r: 17.5, rmin: 7.5, max: 4500, lim: 150 }, fixed: { n: "Тогтмол өнцөгт 24×2 мл (r 8.4 см)", r: 8.4, rmin: 4.5, max: 15000, lim: 150 }, hct: { n: "Гематокритын 24 капилляр (r 8.0 см)", r: 8.0, rmin: 4.0, max: 13000, lim: 150 } };
  const SMP = { norm: { n: "Хэвийн цус", rbc: 4.8, mcv: 90, rdw: 13, plt: 250, mpv: 9, wbc: 7 }, ida: { n: "Төмөр дутлын цус багадалт", rbc: 4.1, mcv: 68, rdw: 19, plt: 320, mpv: 8.5, wbc: 6.5 },
    thr: { n: "Тромбоцитопени", rbc: 4.6, mcv: 91, rdw: 13.5, plt: 35, mpv: 12, wbc: 6 }, leu: { n: "Лейкоцитоз", rbc: 4.5, mcv: 88, rdw: 14, plt: 280, mpv: 9, wbc: 24 } };
  const CYC = { c121: { n: "121 °C · 15 мин (нэвтрэх ачаа)", T: 121, hold: 15 }, c134: { n: "134 °C · 3.5 мин", T: 134, hold: 3.5 }, bd: { n: "Bowie–Dick тест (134 °C · 3.5 мин)", T: 134, hold: 3.5, bd: true } };
  const FL = { none: "Гэмтэлгүй", air: "Автоклав: вакуум алдагдсан (агаар үлдэнэ)", clog: "Анализатор: апертур хагас бөглөрсөн", spd: "Центрифуг: хурдны алдаа (−8 %)", shift: "QC: систем шилжилт (+2.2 SD)", rand: "QC: санамсаргүй алдаа ↑ (SD × 2.5)", drift: "QC: аажмын хазайлт (тренд)" };
  const inst = () => X.p.inst, rot = () => ROT[X.p.rotor] || ROT.swing, rcf = (n, r = rot().r) => 1.118e-5 * r * n * n;
  // центрифуг
  let cf = { w: 0, st: "stop", t: 0, sep: 0, trip: false, lid: false }, cfRows = [];
  const rpmAct = () => cf.w * (X.p.fault === "spd" ? 0.92 : 1), Fimb = () => (+X.p.imb / 1000) * (rot().r / 100) * (rpmAct() * TAU / 60) ** 2;
  // Култер
  let hist = new Float32Array(120), wbcN = 0, cRun = -1, cRes = null, pulses = [];
  const lognorm = (r, med, cv) => med * Math.exp(Math.sqrt(Math.log(1 + cv * cv)) * r.g());
  // автоклав
  let ac = null, acRes = null, acPts = [];
  const Psat = (T) => Math.pow(10, 8.14019 - 1810.94 / (244.485 + T)) * 0.133322; // кПа (Антуан)
  const Tsat = (P) => 1810.94 / (8.14019 - Math.log10(Math.max(1e-3, P) / 0.133322)) - 244.485;
  // QC
  const QM = 5.50, QS = 0.12; let qc = [], bias = 0, nRun = 0, qcSeed = rng(31);
  let tt = 0, dirty = true, lastInst = "";

  /* ---- 3D ---- */
  const CFX = -5.4, ANX = -1.6, ACX = 2.3, QCX = 5.9;
  const cfg = new T.Group(); X.add(cfg, CFX, 0, 0.4); cfg.add(X.cyl(1.25, 1.3, 1.1, "#e5e7eb", { r: 0.45, seg: 36 }));
  const lidM = own(X, "#93c5fd", { op: 0.35, r: 0.05 }), lid = X.cyl(1.2, 1.2, 0.08, lidM, { seg: 36 }); lid.position.y = 1.1; cfg.add(lid);
  const rotG = new T.Group(); rotG.position.y = 0.75; cfg.add(rotG); rotG.add(X.cyl(0.8, 0.8, 0.12, "#9ca3af", { m: 0.8, r: 0.3 }));
  const tubes = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, g = new T.Group(); g.position.set(Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62); rotG.add(g);
    const pl = X.cyl(0.1, 0.1, 0.24, own(X, "#fde68a", { r: 0.3 }), { seg: 12 }); pl.position.y = 0.2; const rb = X.cyl(0.1, 0.1, 0.2, "#7f1d1d", { seg: 12 }); g.add(rb, pl); tubes.push({ g, pl, rb }); }
  const cpan = mdev(X, { w: 1.4, h: 0.5, d: 0.3, c: "#334155", screen: { w: 1.0, h: 0.3, y: 0.28, px: 320 } }); cpan.g.rotation.x = -0.4; X.add(cpan.g, CFX, 0.5, 1.8);
  const lkL = lamp(X, "#ef4444", 0.06); lkL.g.position.set(CFX + 0.95, 0.8, 1.75); X.g.add(lkL.g);
  X.tag(cfg, "Ширээний центрифуг: ротор (хэлбэлзэх / тогтмол өнцөгт), тэнцвэргүй байдлын мэдрэгч, тагны цахилгаан түгжээ (IEC 61010-2-020)");
  const ang = new T.Group(); X.add(ang, ANX, 0, 0.0); ang.add(X.rbox(2.4, 2.0, 1.8, 0.08, "#f1f5f9", { r: 0.5 }));
  const AN = mdev(X, { w: 2.0, h: 1.0, d: 0.1, c: "#1f2937", screen: { w: 1.9, h: 0.9, y: 0.5, px: 560 } }); AN.g.rotation.x = -0.15; X.add(AN.g, ANX, 1.95, 0.75);
  const probe = X.cyl(0.02, 0.02, 0.6, "#cbd5e1", { m: 0.9, seg: 8 }); X.add(probe, ANX + 0.8, 0.5, 1.0); const stube = X.cyl(0.07, 0.07, 0.5, own(X, "#7f1d1d", { op: 0.8 }), { seg: 12 }); X.add(stube, ANX + 0.8, 0.0, 1.0);
  [["#60a5fa", -0.9], ["#fde047", -0.45], ["#f87171", 0.0]].forEach(([c, dx]) => { const b = X.box(0.35, 0.7, 0.35, own(X, c, { op: 0.75 })); X.add(b, ANX + 1.6 + 0.0, 0, -0.6 + dx); });
  X.tag(ang, "Гематологийн анализатор (Култерийн импедансын зарчим): дээж шингэлэх, 2 апертур (RBC/PLT ба WBC лизийн дараа), гидродинамик фокусчлал");
  const CUX = ANX - 1.85, CUZ = 1.1; const cuv = X.box(0.9, 0.7, 0.5, own(X, "#e0f2fe", { op: 0.35 })); X.add(cuv, CUX, 0, CUZ); const wall = X.box(0.04, 0.7, 0.5, "#64748b"); X.add(wall, CUX, 0, CUZ); const hole = X.cyl(0.05, 0.05, 0.06, "#0ea5e9"); hole.rotation.z = Math.PI / 2; X.add(hole, CUX, 0.35, CUZ);
  const NC = 16, cIM = new T.InstancedMesh(new T.SphereGeometry(0.035, 8, 6), own(X, "#dc2626", { r: 0.4 }), NC), cP = Array.from({ length: NC }, (_, i) => [i / NC, R() * 0.2 - 0.1, R() * 0.2 - 0.1, 0.6 + R() * 0.8]), m4 = new T.Matrix4(); X.g.add(cIM);
  X.tag(cuv, "Апертурын томруулсан загвар (Ø 100 мкм): эс нүхээр өнгөрөхөд электролитын эсэргүүцэл эсийн эзэлхүүнтэй пропорциональ өснө → импульс");
  const acg = new T.Group(); X.add(acg, ACX, 0, -0.2); const ch = X.cyl(0.95, 0.95, 2.4, "#cbd5e1", { m: 0.5, r: 0.3, seg: 32 }); ch.rotation.x = Math.PI / 2; ch.position.set(0, 1.15, 0); acg.add(ch);
  acg.add(X.rbox(2.3, 0.2, 2.6, 0.05, "#94a3b8")); const door = X.cyl(1.0, 1.0, 0.12, "#e2e8f0", { m: 0.4, seg: 32 }); door.rotation.x = Math.PI / 2; door.position.set(0, 1.15, 1.25); acg.add(door);
  const AC = mdev(X, { w: 1.0, h: 0.6, d: 0.1, c: "#1f2937", screen: { w: 0.9, h: 0.5, y: 0.3, px: 360 } }); AC.g.position.set(1.2, 1.8, 1.0); AC.g.rotation.y = -0.3; acg.add(AC.g);
  const acL = lamp(X, "#22c55e", 0.07); acL.g.position.set(0.0, 2.25, 1.28); acg.add(acL.g);
  X.tag(acg, "Ширээний автоклав (B анги, EN 13060): урьдчилсан вакуум, ханасан уур, хаалганы түгжээ, даралтын/температурын мэдрэгч (ус зайлуулах хоолойд)");
  const bdS = X.screen(0.5, 0.5, { px: 256, bg: "#f5f5dc" }); bdS.mesh.position.set(ACX - 1.5, 0.3, 1.2); bdS.mesh.rotation.x = -1.2; X.g.add(bdS.mesh); X.tag(bdS.mesh, "Bowie–Dick тестийн хуудас: жигд бараан — агаар бүрэн зайлсан; төв нь цайвар — агаар үлдсэн / уур нэвтрээгүй");
  const mon = X.monitor({ w: 3.2, h: 2.0 }); X.add(mon.g, QCX, 0, -0.6, -0.35); X.tag(mon.g, "Лабораторийн мэдээллийн систем: Левей–Женнингсийн график, Вестгардын олон дүрэм");
  const bd = board(X, 3.6, 2.0, { px: 900, y: 2.0 }); X.add(bd.g, -3.6, 0, -2.8); X.tag(bd.g, "Самбар: идэвхтэй төхөөрөмжийн тооцоо");
  const lb = X.label("", [CFX, 2.1, 0.4]);

  /* ---- тооцоо ---- */
  function cfStart() {
    if (cf.st !== "stop") { cf.st = "dec"; X.note("Зогсоож байна (тоормос)…"); return; }
    if (+X.p.rpm > rot().max) { X.note(`${rot().n}: хамгийн их ${rot().max} эрг/мин — роторын хязгаараас хэтэрсэн тул эхлэхгүй`, true); return; }
    cf = { w: 0, st: "acc", t: 0, sep: 0, trip: false, lid: false }; X.note(`Эхлүүлэв: ${X.p.rpm} эрг/мин → RCF = 1.118·10⁻⁵·${rot().r}·n² = ${nf(rcf(+X.p.rpm), 0)} g`); X.step(0);
  }
  function cfTick(dt) {
    const set = +X.p.rpm; if (cf.st === "acc") { cf.w = Math.min(set, cf.w + set / 8 * dt); if (cf.w >= set) cf.st = "run"; }
    if (cf.st === "run") { cf.t += dt * 30; cf.sep += rcf(rpmAct()) * dt * 30 / (1300 * 600); if (cf.t >= 600) { cf.st = "dec"; cfRows.push({ rpm: set, rcf: rcf(rpmAct()), sep: cf.sep }); X.row(["Центрифуг", `${set} эрг/мин · ${rot().r} см`, `RCF ${nf(rcf(rpmAct()), 0)} g`, `10 мин · ялгарал ${nf(Math.min(1, cf.sep) * 100, 0)} %`, cf.sep >= 1 ? "Ийлдэс бүрэн ялгарсан" : "ДУТУУ — RCF/хугацааг нэмэх"]); X.step(1); dirty = true; } }
    if (cf.st === "dec") { cf.w = Math.max(0, cf.w - set / 10 * dt); if (cf.w <= 0) cf.st = "stop"; }
    if (cf.st !== "stop" && !cf.trip && Fimb() > rot().lim) { cf.trip = true; cf.st = "dec"; X.note(`ТЭНЦВЭРГҮЙ: F = Δm·r·ω² = ${nf(Fimb(), 0)} Н > ${rot().lim} Н — мэдрэгч хөдөлгүүрийг зогсоолоо. Хоолойнуудыг жинлэж эсрэгээр байрлуул`, true); X.row(["Центрифуг", `${X.p.imb} г тэнцвэргүй`, `F ${nf(Fimb(), 0)} Н`, "чичиргээ", "ЗОГСООСОН (imbalance)"]); X.step(2); }
  }
  function coulRun() {
    const s = SMP[X.p.sample] || SMP.norm, cl = X.p.fault === "clog", r = rng(500 + nRun * 7 + Object.keys(SMP).indexOf(X.p.sample) * 101); nRun++;
    hist = new Float32Array(120); let nR = 0, nP = 0, sV = 0; const th = +X.p.thr, vol = cl ? 0.7 : 1, ampK = cl ? 1.12 : 1, nr = Math.round(6000 * s.rbc / 4.8 * vol), np = Math.round(6000 * s.plt / 250 * 0.05 * vol * 20);
    pulses = [];
    const add = (V) => { const v = V * ampK; if (v < 2) return; const b = Math.min(119, Math.floor(v / 2)); hist[b]++; if (v >= th) { nR++; sV += v; } else nP++; if (pulses.length < 80) pulses.push(v); };
    for (let i = 0; i < nr; i++) add(lognorm(r, s.mcv, s.rdw / 100)); for (let i = 0; i < np; i++) add(lognorm(r, s.mpv, 0.45));
    const kR = 4.8 / 6000, kP = 250 / 6000, rbc = nR * kR * (1 + r.g() * 0.006), plt = nP * kP * (1 + r.g() * 0.02), mcv = sV / Math.max(1, nR), hct = rbc * mcv / 10, wbc = s.wbc * vol * (1 + r.g() * 0.02);
    cRes = { rbc, plt, mcv, hct, wbc, flag: cl ? "CLOG: тоолох хугацаа +43 %" : "", s }; cRun = 0;
    const eP = (plt / s.plt - 1) * 100, eR = (rbc / s.rbc - 1) * 100;
    X.row(["Анализатор", `${s.n} · босго ${th} фл`, `RBC ${nf(rbc, 2)}·10¹²/л, MCV ${nf(mcv, 1)} фл, HCT ${nf(hct, 1)} %`, `PLT ${nf(plt, 0)}·10⁹/л, WBC ${nf(wbc, 1)}·10⁹/л`,
      cl ? "CLOG — апертур цэвэрлэх" : Math.abs(eP) > 15 || Math.abs(eR) > 5 ? `Ангилалын алдаа (PLT ${eP >= 0 ? "+" : ""}${nf(eP, 0)} %) — босгыг хөндийд тавь` : "OK"]);
    X.step(3); X.chartCfg({ x: "Эзэлхүүн, фл", y: "Тоо (харьц.)", type: "line", series: [{ n: "PLT / RBC гистограмм", c: "#dc2626" }], lines: [{ x: th, n: "босго", c: "#2563eb" }], xr: [0, 240], yr: undefined, logy: false, fit: false });
    X.plotSet(0, Array.from(hist, (v, i) => [i * 2 + 1, v])); dirty = true;
  }
  function floatThr() { // гистограммын хөндий (12–40 фл) хайх
    let best = 20, bv = Infinity; for (let b = 6; b <= 20; b++) { const v = hist[b - 1] + hist[b] + hist[b + 1]; if (v < bv) { bv = v; best = b * 2 + 1; } } X.setParam("thr", best); X.note(`Хөвөгч босго: хөндий ${best} фл — PLT ба RBC-г хуваана`); X.step(4); }
  function acStart() {
    if (ac && ac.ph !== "done") { X.note("Цикл явагдаж байна — хаалга түгжээтэй", true); return; }
    const c = CYC[X.p.cycle] || CYC.c121; ac = { c, ph: "vac", k: 0, t: 0, P: 101, Tc: 22, Tl: 22, F0: 0, hold: 0, air: X.p.fault === "air" ? 0.18 : 0.004, n: 0, holdT: 0, minHold: 999 }; acPts = [];
    X.chartCfg({ x: "t, мин", y: "T, °C", type: "line", series: [{ n: "Камер (ус зайлуулах)", c: "#dc2626" }, { n: "Ачаа (тест багц)", c: "#2563eb" }, { n: "P/10, кПа", c: "#94a3b8" }], lines: [{ y: c.T, n: c.T + " °C", c: "#16a34a" }], xr: undefined, yr: [0, 145], logy: false, fit: false });
    X.plotClear(); X.note(`Цикл: ${c.n} — урьдчилсан вакуум 3 импульс`); X.step(5);
  }
  function acTick(dt) {
    if (!ac || ac.ph === "done") return; const a = ac, dm = dt * 40 / 60; a.t += dm; // 40× хурдасгасан, минутаар
    if (a.ph === "vac") { a.k += dm; const cyc = a.k % 3, down = cyc < 1.6; a.P = down ? lerp(a.P, 10, 1 - Math.exp(-dm * 3)) : lerp(a.P, 120, 1 - Math.exp(-dm * 3)); if (a.k >= 9) { a.ph = "heat"; a.res = a.air; } }
    else if (a.ph === "heat") { a.P = Math.min(Psat(a.c.T + 1.0) + a.res * 300, a.P + 60 * dm); if (a.Tc >= a.c.T) a.ph = "hold"; }
    else if (a.ph === "hold") { a.P = Psat(a.c.T + 1.0) + a.res * 300; a.holdT += dm; if (a.holdT >= a.c.hold) a.ph = "exh"; }
    else if (a.ph === "exh") { a.P = lerp(a.P, 101, 1 - Math.exp(-dm * 1.2)); if (a.P < 110) { a.ph = "dry"; a.dt0 = a.t; } }
    else if (a.ph === "dry") { a.P = lerp(a.P, 15, 1 - Math.exp(-dm * 2)); if (a.t - a.dt0 > 8) { a.P = 101; a.ph = "done"; acDone(); } }
    const Pst = a.ph === "heat" || a.ph === "hold" ? Math.max(1, a.P - a.res * 300) : a.P; a.Tc = a.ph === "vac" ? lerp(a.Tc, Math.max(40, Tsat(Math.max(a.P, 8)) * 0.9), 1 - Math.exp(-dm)) : a.ph === "dry" || a.ph === "exh" ? lerp(a.Tc, Tsat(Math.max(a.P, 8)), 1 - Math.exp(-dm)) : Math.min(Tsat(Pst), a.Tc + 8 * dm);
    const tau = a.res > 0.05 ? 5.5 : 1.3; a.Tl += (a.Tc - a.Tl) * (1 - Math.exp(-dm / tau)); if (a.res > 0.05 && a.ph === "hold") a.Tl = Math.min(a.Tl, a.c.T - 4.5);
    a.F0 += Math.pow(10, (a.Tl - 121.1) / 10) * dm; if (a.ph === "hold") a.minHold = Math.min(a.minHold, a.Tl);
    if ((a.n += dt) > 0.15) { a.n = 0; X.plot(0, a.t, a.Tc); X.plot(1, a.t, a.Tl); X.plot(2, a.t, a.P / 10); }
  }
  function acDone() {
    const a = ac, okT = a.minHold >= a.c.T - 1, okF = a.c.T === 121 ? a.F0 >= 15 : a.F0 >= 15, bdOk = a.res < 0.05; acRes = { F0: a.F0, okT, bdOk, minHold: a.minHold, bd: !!a.c.bd };
    X.row(["Автоклав", a.c.n, `Ачааны T_min ${nf(a.minHold, 1)} °C, F₀ = ${nf(a.F0, 1)} мин`, a.c.bd ? `Bowie–Dick: ${bdOk ? "жигд өнгө" : "төв цайвар"}` : `P ${nf(Psat(a.c.T), 0)} кПа абс`, okT && okF && bdOk ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ — ачааг ариутгасанд тооцохгүй"]);
    X.note(bdOk ? `Цикл дууслаа: F₀ = ${nf(a.F0, 1)} мин` : "Агаар зайлаагүй: ачааны температур хоцорч, BD тест бүтэлгүйтэв — вакуум насос, хаалганы жийргэвч шалга", !bdOk); X.step(6); drawBD(); dirty = true;
  }
  function drawBD() { bdS.set((c, W, H) => { c.fillStyle = "#f5f0d8"; c.fillRect(0, 0, W, H); if (!acRes) { txt(c, "BD", W / 2, H / 2, { f: F(40, 800), c: "#a8a29e", a: "center" }); return; }
    for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const r = Math.hypot(x - W / 2, y - H / 2) / (W / 2), k = acRes.bdOk ? 0.85 : clamp((r - 0.25) * 1.6, 0.1, 0.85); c.fillStyle = `rgba(30,30,40,${k * (0.85 + 0.15 * Math.sin(x * 0.3))})`; c.fillRect(x, y, 4, 4); } }); }
  function qcRun(n = 1) {
    for (let i = 0; i < n; i++) { const f = X.p.fault, k = qc.length; if (f === "drift") bias += 0.15 * QS; const sd = f === "rand" ? QS * 2.5 : QS, sh = f === "shift" ? 2.2 * QS : 0;
      const v = QM + bias + sh + qcSeed.g() * sd, z = (v - QM) / QS, rules = west(qc.map((p) => p.z).concat(z)); qc.push({ v, z, r: rules }); if (qc.length > 60) qc.shift();
      if (rules.rej.length) { X.row(["QC (глюкоз L1)", `гүйлт #${k + 1}`, `${nf(v, 2)} ммоль/л (z = ${nf(z, 2)})`, rules.rej.join(", "), "ГҮЙЛТ ТАТГАЛЗАХ — шалтгааныг арилга"]); X.note(`Вестгард: ${rules.rej.join(", ")} — ${rules.sys ? "систем алдаа (калибровк, реагент)" : "санамсаргүй алдаа (дээж, пипетк, бөмбөлөг)"}`, true); }
      else if (rules.warn) X.row(["QC (глюкоз L1)", `гүйлт #${k + 1}`, `${nf(v, 2)} ммоль/л (z = ${nf(z, 2)})`, "1₂ₛ анхааруулга", "бусад дүрмийг шалгах"]); }
    qcPlot(); X.step(7); dirty = true;
  }
  function west(z) { // Вестгардын олон дүрэм (сүүлийн цэг дээр)
    const n = z.length, a = z[n - 1], rej = []; let sys = false; const same = (k, th) => n >= k && z.slice(n - k).every((v) => v > th) || n >= k && z.slice(n - k).every((v) => v < -th);
    if (Math.abs(a) > 3) rej.push("1₃ₛ"); if (same(2, 2)) { rej.push("2₂ₛ"); sys = true; } if (n >= 2 && Math.abs(a - z[n - 2]) > 4 && Math.abs(a) > 2 && Math.abs(z[n - 2]) > 2) rej.push("R₄ₛ");
    if (same(4, 1)) { rej.push("4₁ₛ"); sys = true; } if (same(10, 0)) { rej.push("10ₓ"); sys = true; } return { rej, sys, warn: Math.abs(a) > 2 };
  }
  function qcPlot() {
    X.chartCfg({ x: "Гүйлт №", y: "Глюкоз, ммоль/л", type: "both", series: [{ n: "QC", c: "#2563eb" }, { n: "татгалзсан", c: "#dc2626" }], xr: undefined, yr: [QM - 4 * QS, QM + 4 * QS], logy: false, fit: false,
      lines: [{ y: QM, n: "x̄", c: "#16a34a" }, ...[1, 2, 3].flatMap((k) => [{ y: QM + k * QS, n: "+" + k + "SD", c: k === 3 ? "#dc2626" : k === 2 ? "#f59e0b" : "#94a3b8" }, { y: QM - k * QS, n: "−" + k + "SD", c: k === 3 ? "#dc2626" : k === 2 ? "#f59e0b" : "#94a3b8" }])] });
    X.plotSet(0, qc.map((p, i) => [i + 1, p.v])); X.plotSet(1, qc.map((p, i) => [i + 1, p.r.rej.length ? p.v : NaN]).filter((p) => Number.isFinite(p[1])));
  }
  function relabel() {
    const L = { cfg: ["Эхлүүлэх / зогсоох", "Тахометрээр шалгах", "Таг нээх (түгжээ)"], coul: ["Дээж шинжлэх", "Хөвөгч босго", "Апертур цэвэрлэх / калибровк"], acl: ["Цикл эхлүүлэх", "Bowie–Dick унших", "Хаалга нээх"], qc: ["QC хэмжих (1 гүйлт)", "20 гүйлт", "Калибровк хийх"] }[inst()];
    X.act("run", { n: L[0] }); X.act("aux", { n: L[1] }); X.act("cal", { n: L[2] });
    X.look({ cfg: [CFX, 1.0, 0.4], coul: [ANX, 1.4, 0.3], acl: [ACX, 1.4, 0.0], qc: [QCX, 2.0, -0.6] }[inst()] || [0, 1.5, 0], 13);
    if (inst() === "cfg") { X.chartCfg({ x: "n, эрг/мин", y: "RCF, g", type: "line", series: [{ n: "RCF(n)", c: "#2563eb" }, { n: "ажилласан", c: "#e11d48" }], xr: [0, rot().max], yr: undefined, lines: [{ y: 1300, n: "ийлдэс 1300 g", c: "#16a34a" }], logy: false, fit: false });
      const p = []; for (let n = 0; n <= rot().max; n += rot().max / 40) p.push([n, rcf(n)]); X.plotSet(0, p); X.plotSet(1, cfRows.map((r) => [r.rpm, r.rcf])); }
    else if (inst() === "coul") { X.chartCfg({ x: "Эзэлхүүн, фл", y: "Тоо (харьц.)", type: "line", series: [{ n: "PLT / RBC гистограмм", c: "#dc2626" }], lines: [{ x: +X.p.thr, n: "босго", c: "#2563eb" }], xr: [0, 240], yr: undefined, logy: false, fit: false }); X.plotSet(0, Array.from(hist, (v, i) => [i * 2 + 1, v])); }
    else if (inst() === "acl") { X.chartCfg({ x: "t, мин", y: "T, °C", type: "line", series: [{ n: "Камер (ус зайлуулах)", c: "#dc2626" }, { n: "Ачаа (тест багц)", c: "#2563eb" }, { n: "P/10, кПа", c: "#94a3b8" }], lines: [{ y: (CYC[X.p.cycle] || CYC.c121).T, n: "T_set", c: "#16a34a" }], xr: undefined, yr: [0, 145], logy: false, fit: false });
      if (acPts.length) {} }
    else qcPlot();
  }

  /* ---- дэлгэцүүд ---- */
  const gD = gate(8);
  function drawAll() {
    cpan.scr.set([`${Math.round(rpmAct())} rpm`, `${nf(rcf(rpmAct()), 0)} ×g ${cf.trip ? "IMBAL" : cf.st === "stop" ? "" : "▶"}`]);
    AN.scr.set((c, W, H) => {
      txt(c, "RBC / PLT", 10, 16, { f: F(16, 800), c: "#fca5a5" }); const mx = Math.max(1, ...hist); const pts = Array.from(hist, (v, i) => [i * 2 + 1, v / mx]);
      gplot(c, 0, 26, W * 0.55, H - 30, [{ pts, c: "#f87171", w: 2 }], { dark: true, fs: 12, xr: [0, 240], yr: [0, 1.1], lines: [{ x: +X.p.thr, c: "#60a5fa" }], l: 26, b: 22, yt: [] });
      const x0 = W * 0.58; let y = 24; const ln = (a, v, cl) => { txt(c, a, x0, y, { f: F(16, 700), c: "#94a3b8" }); txt(c, v, W - 10, y, { f: FM(18), c: cl || "#e2e8f0", a: "right" }); y += 27; };
      if (cRes) { ln("RBC", nf(cRes.rbc, 2)); ln("MCV", nf(cRes.mcv, 1)); ln("HCT", nf(cRes.hct, 1)); ln("PLT", nf(cRes.plt, 0), Math.abs(cRes.plt / cRes.s.plt - 1) > 0.15 ? "#fbbf24" : null); ln("WBC", nf(cRes.wbc, 1), cRes.wbc > 11 ? "#fbbf24" : null); if (cRes.flag) ln("FLAG", "CLOG", "#f87171"); }
      else txt(c, "Дээж хүлээж байна", x0, H / 2, { f: F(18, 700), c: "#64748b" });
      if (cRun >= 0) { const yb = H - 6; c.strokeStyle = "#4ade80"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, yb); pulses.slice(0, 26).forEach((v, i) => { const x = x0 + i * (W - x0 - 10) / 26; c.lineTo(x, yb); c.lineTo(x + 3, yb - clamp(v / 120, 0, 1) * 40); c.lineTo(x + 6, yb); }); c.stroke(); }
    });
    AC.scr.set((c, W, H) => { const a = ac; txt(c, a ? { vac: "ВАКУУМ ИМПУЛЬС", heat: "ХАЛААЛТ", hold: "АРИУТГАЛ", exh: "УУР ГАРГАХ", dry: "ХАТААЛТ", done: acRes && acRes.okT && acRes.bdOk ? "ДУУССАН — OK" : "ДУУССАН — АЛДАА" }[a.ph] : "БЭЛЭН", 10, 20, { f: F(20, 800), c: "#4ade80" });
      if (a) { txt(c, `${nf(a.Tc, 1)} °C`, 10, 60, { f: FM(32), c: "#f8fafc" }); txt(c, `${nf(a.P, 0)} кПа`, W - 10, 60, { f: FM(26), c: "#93c5fd", a: "right" }); txt(c, `F₀ ${nf(a.F0, 1)} мин · ${nf(a.holdT, 1)}/${a.c.hold} мин`, 10, 100, { f: FM(18), c: "#cbd5e1" }); } });
    mon.ctx.fillStyle = "#0b1020"; mon.ctx.fillRect(0, 0, mon.W, mon.H); txt(mon.ctx, "Левей–Женнингс · Глюкоз QC L1 (x̄ 5.50, SD 0.12 ммоль/л)", 20, 30, { f: F(26, 800), c: "#e2e8f0" });
    gplot(mon.ctx, 10, 50, mon.W - 20, mon.H - 60, [{ pts: qc.map((p, i) => [i + 1, p.v]), c: "#60a5fa", w: 2.5, dots: 6 }, { pts: qc.map((p, i) => [i + 1, p.r.rej.length ? p.v : NaN]), c: "#f87171", dots: 9, line: false }],
      { dark: true, fs: 18, xr: [0, Math.max(20, qc.length + 1)], yr: [QM - 4 * QS, QM + 4 * QS], lines: [{ y: QM, n: "x̄", c: "#4ade80" }, { y: QM + 2 * QS, n: "+2SD", c: "#fbbf24" }, { y: QM - 2 * QS, n: "−2SD", c: "#fbbf24" }, { y: QM + 3 * QS, n: "+3SD", c: "#f87171" }, { y: QM - 3 * QS, n: "−3SD", c: "#f87171" }] }); mon.refresh();
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      const i = inst(); txt(c, { cfg: "Центрифуг: RCF = 1.118·10⁻⁵·r·n²", coul: "Култер: ΔR ∝ V_эс, босгоор ангилна", acl: "Автоклав: ханасан уур, F₀ = Σ10^((T−121.1)/10)·Δt", qc: "Вестгард: 1₃ₛ, 2₂ₛ, R₄ₛ, 4₁ₛ, 10ₓ (татгалзах), 1₂ₛ (анхааруулга)" }[i], 16, 28, { f: F(22, 800) });
      let y = 70; const ln = (a, v, cl) => { txt(c, a, 20, y, { f: F(20, 600), c: "#475569" }); txt(c, v, W - 20, y, { f: FM(20), c: cl || "#0f172a", a: "right" }); y += 34; };
      if (i === "cfg") { ln("Ротор", rot().n.split(" (")[0]); ln("r_max / r_min", `${rot().r} / ${rot().rmin} см`); ln("n тохир. / бодит", `${X.p.rpm} / ${nf(rpmAct(), 0)}`); ln("RCF", `${nf(rcf(+X.p.rpm), 0)} g`); ln("k-фактор", nf(2.53e11 * Math.log(rot().r / rot().rmin) / Math.max(1, +X.p.rpm) ** 2, 0)); ln("Тэнцвэргүй хүч", `${nf(Fimb(), 0)} Н (хязгаар ${rot().lim})`, Fimb() > rot().lim ? "#dc2626" : null); }
      else if (i === "coul") { const s = SMP[X.p.sample]; ln("Дээж", s.n); ln("Жинхэнэ RBC / PLT", `${s.rbc} / ${s.plt}`); ln("Хэмжсэн RBC / PLT", cRes ? `${nf(cRes.rbc, 2)} / ${nf(cRes.plt, 0)}` : "—"); ln("MCV жинхэнэ / хэмж.", `${s.mcv} / ${cRes ? nf(cRes.mcv, 1) : "—"} фл`); ln("HCT = RBC·MCV", cRes ? `${nf(cRes.hct, 1)} %` : "—"); ln("Босго", `${X.p.thr} фл`); }
      else if (i === "acl") { const cc = CYC[X.p.cycle]; ln("Цикл", cc.n.split(" (")[0]); ln("P_sat(T)", `${nf(Psat(cc.T), 0)} кПа абс (${nf(Psat(cc.T) - 101.3, 0)} илүү)`); ln("Ачааны T_min (ариутгал)", ac ? nf(ac.minHold < 900 ? ac.minHold : ac.Tl, 1) + " °C" : "—"); ln("F₀", ac ? `${nf(ac.F0, 1)} мин` : "—"); ln("Үлдэгдэл агаар", ac ? `${nf(ac.air * 100, 1)} %` : "—", ac && ac.air > 0.05 ? "#dc2626" : null); }
      else { const l = qc[qc.length - 1], n = qc.length, m = n ? qc.reduce((a, p) => a + p.v, 0) / n : 0, sd = n > 1 ? Math.sqrt(qc.reduce((a, p) => a + (p.v - m) ** 2, 0) / (n - 1)) : 0;
        ln("Гүйлт", String(n)); ln("Сүүлийн", l ? `${nf(l.v, 2)} (z ${nf(l.z, 2)})` : "—"); ln("x̄ / SD / CV", n > 1 ? `${nf(m, 3)} / ${nf(sd, 3)} / ${nf(sd / m * 100, 2)} %` : "—"); ln("Хазайлт (bias)", n ? `${nf((m - QM) / QM * 100, 2)} %` : "—"); ln("Дүрэм зөрчсөн", l && l.r.rej.length ? l.r.rej.join(", ") : "—", l && l.r.rej.length ? "#dc2626" : null); }
    });
  }

  const I = {
    title: "Эмнэлгийн лабораторийн тоног төхөөрөмж: центрифуг (RCF), Култерийн анализатор, автоклав (F₀, Bowie–Dick), чанарын хяналт (Левей–Женнингс, Вестгард)",
    goal: "<b>Центрифугийн</b> RCF-ийг роторын радиус, эргэлтээс тооцож тэнцвэргүй байдлын хамгаалалт, тагны түгжээ, хурдыг тахометрээр шалгах; <b>гематологийн анализаторын Култерийн импедансын зарчим</b> — эсийн эзэлхүүний гистограмм, RBC/PLT босгоны нөлөө, апертур бөглөрөх; <b>автоклавын цикл</b> (вакуум, ханасан уур, F₀, Bowie–Dick); <b>чанарын хяналт</b> — Левей–Женнингсийн график, Вестгардын дүрмээр алдааг илрүүлж калибровк хийх.",
    kit: ["Ширээний центрифуг (3 төрлийн ротор), оптик тахометр", "3 ялгалтат гематологийн анализатор, хяналтын цус", "B ангийн ширээний автоклав, Bowie–Dick тест, температурын бүртгэгч", "Глюкозын QC материал (L1), LIS-ийн Левей–Женнингс программ"],
    theory: "<p><b>Центрифуг:</b> RCF = r·ω²/g = 1.118·10⁻⁵·r(см)·n²(эрг/мин). Хурдатгах хугацааг k-фактороор жишнэ: k = 2.53·10¹¹·ln(r<sub>max</sub>/r<sub>min</sub>)/n², t(ц) = k/S. Тэнцвэргүй хүч F = Δm·r·ω² — хэдэн грамм ялгаа өндөр эргэлтэд зуу зуун Н болж холхивчийг эвдэнэ; мэдрэгч хөдөлгүүрийг зогсооно. Таг эргэлт зогсох хүртэл түгжээтэй.</p>" +
      "<p><b>Култерийн зарчим:</b> электролитод эс Ø 100 мкм апертураар өнгөрөхөд эсэргүүцэл ΔR ∝ V<sub>эс</sub> өсөж хүчдэлийн импульс өгнө; импульсын тоо → концентраци, өндөр → эзэлхүүн (гистограмм). PLT 2–20 фл, RBC &gt; 36 фл; хөвөгч босго хоёр бүлгийн хөндийд. HCT = RBC·MCV. Бичил эс (MCV бага) босгоос доош орж PLT-г хэт өндөр харуулна; бөглөрөл тоог бууруулж импульсыг өсгөнө.</p>" +
      "<p><b>Автоклав:</b> ханасан уурын T ↔ P (121 °C ↔ 205 кПа абс, 134 °C ↔ 304 кПа абс). Агаар үлдвэл (Дальтоны хууль) уурын хэсэгчилсэн даралт буурч ачааны температур хоцорно → <b>урьдчилсан вакуум</b> (≥ 3 импульс), өдөр бүр <b>Bowie–Dick</b> тест. F₀ = Σ 10<sup>(T−121.1)/z</sup>·Δt, z = 10 °C; хэвийн 121 °C·15 мин → F₀ ≈ 15.</p>" +
      "<p><b>QC:</b> хяналтын материалыг өдөр бүр хэмжиж z = (x − x̄)/SD-ээр Левей–Женнингсийн график дээр тэмдэглэнэ. Вестгард: <b>1₂ₛ</b> анхааруулга; <b>1₃ₛ</b>, <b>R₄ₛ</b> — санамсаргүй; <b>2₂ₛ</b>, <b>4₁ₛ</b>, <b>10ₓ</b> — систем алдаа → татгалзаж, шалтгааныг (калибровк, реагент, гэрлийн эх үүсвэр) арилгана.</p>",
    safety: "Центрифуг: тэнцвэржүүлж ачаална, роторын хязгаарыг хэтрүүлэхгүй, биоаюултай дээжид аэрозолоос хамгаалах таглаатай сав. Автоклав: даралттай сав — хаалгыг цикл дуусч даралт тэнцсэний дараа л нээнэ, халуун ачааг бээлийтэй авна. Цустай харьцахдаа бээлий, нүдний шил (биоаюулгүй байдлын II түвшин).",
    steps: ["Центрифугийн RCF-ийг ротор, эргэлтээс тооцож эхлүүлнэ", "10 мин-ийн дараа ийлдэс ялгарсныг шалгана, хурдыг тахометрээр хэмжинэ", "Тэнцвэргүй ачаалж хамгаалалт ажиллахыг шалгана", "Анализатороор дээж шинжилж гистограммыг уншина", "Босгыг өөрчилж PLT/RBC ангилалд нөлөөлөхийг шалгана, хөвөгч босгыг хэрэглэнэ", "Автоклавын цикл (121 / 134 °C) эхлүүлнэ", "Bowie–Dick, F₀-ийг үнэлнэ", "QC-ийг хэмжиж Вестгардын дүрмээр шийдвэр гаргана, калибровк хийнэ"],
    params: [
      { k: "inst", n: "Төхөөрөмж", opts: [["cfg", "Центрифуг"], ["coul", "Гематологийн анализатор (Култер)"], ["acl", "Автоклав"], ["qc", "Чанарын хяналт (QC)"]], v: "cfg" },
      { k: "rotor", n: "Ротор", opts: Object.entries(ROT).map(([k, v]) => [k, v.n]), v: "swing" },
      { k: "rpm", n: "Эргэлт n", u: "эрг/мин", min: 500, max: 15000, step: 100, v: 3000 },
      { k: "imb", n: "Тэнцвэргүй жин Δm", u: "г", min: 0, max: 20, step: 0.5, v: 0 },
      { k: "sample", n: "Дээж (анализатор)", opts: Object.entries(SMP).map(([k, v]) => [k, v.n]), v: "norm" },
      { k: "thr", n: "PLT / RBC босго", u: "фл", min: 10, max: 50, step: 1, v: 36 },
      { k: "cycle", n: "Автоклавын цикл", opts: Object.entries(CYC).map(([k, v]) => [k, v.n]), v: "c121" },
      { k: "fault", n: "Гэмтэл / алдаа оруулах", opts: Object.entries(FL), v: "none" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх / хэмжих", icon: "play", pri: true }, { k: "aux", n: "Тахометрээр шалгах", icon: "timer" }, { k: "cal", n: "Таг нээх (түгжээ)", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "n, эрг/мин", y: "RCF, g", type: "line", series: [{ n: "RCF(n)", c: "#2563eb" }, { n: "ажилласан", c: "#e11d48" }] },
    cols: ["Төхөөрөмж", "Тохиргоо", "Хэмжсэн", "Тооцоо", "Дүгнэлт"],
    view: { pos: [0.0, 7.2, 13.5], target: [0.0, 1.4, -0.2] },
    reset() { cf = { w: 0, st: "stop", t: 0, sep: 0, trip: false, lid: false }; cfRows = []; hist = new Float32Array(120); cRes = null; cRun = -1; ac = null; acRes = null; qc = []; bias = 0; nRun = 0; qcSeed.seed(31); X.plotClear(); X.result(null); relabel(); drawBD(); dirty = true; },
    onParam(k, v) {
      if (k === "inst") { relabel(); lastInst = v; }
      if (k === "rotor" || k === "rpm") { if (+X.p.rpm > rot().max) X.note(`Ротор: хамгийн их ${rot().max} эрг/мин`, true); if (inst() === "cfg") relabel(); }
      if (k === "thr" && inst() === "coul") X.chartCfg({ lines: [{ x: +v, n: "босго", c: "#2563eb" }] });
      if (k === "fault" && v === "none") bias = 0; dirty = true;
    },
    onAction(k) {
      const i = inst();
      if (k === "run") { if (i === "cfg") cfStart(); else if (i === "coul") coulRun(); else if (i === "acl") acStart(); else qcRun(1); }
      else if (k === "aux") { if (i === "cfg") { if (cf.st === "stop") { X.note("Тахометрээр хэмжихэд центрифуг эргэж байх ёстой", true); return; } const m = rpmAct() * (1 + R.g() * 0.002), e = (m / +X.p.rpm - 1) * 100;
          X.row(["Тахометр", `${X.p.rpm} эрг/мин`, `${nf(m, 0)} эрг/мин`, `алдаа ${e >= 0 ? "+" : ""}${nf(e, 1)} %, RCF ${nf(rcf(m), 0)} g`, Math.abs(e) <= 5 ? "OK (±5 %)" : "ТЭНЦЭЭГҮЙ — хурдны мэдрэгч/драйвер"]); X.step(1); }
        else if (i === "coul") { if (!cRes) { X.note("Эхлээд дээж шинжилнэ", true); return; } floatThr(); coulRun(); }
        else if (i === "acl") { if (!acRes) { X.note("Цикл дуусаагүй", true); return; } X.row(["Bowie–Dick", "134 °C · 3.5 мин", acRes.bdOk ? "жигд бараан" : "төв цайвар", `F₀ ${nf(acRes.F0, 1)}`, acRes.bdOk ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ — агаар зайлахгүй байна"]); X.step(6); }
        else qcRun(20); }
      else if (k === "cal") { if (i === "cfg") X.note(cf.st !== "stop" ? "Таг түгжээтэй — ротор зогсох хүртэл нээгдэхгүй (IEC 61010-2-020)" : "Таг нээгдлээ", cf.st !== "stop");
        else if (i === "coul") { if (X.p.fault === "clog") X.setParam("fault", "none"); X.note("Апертурыг цэвэрлэж (backflush, «zap»), латекс бөмбөлгөөр (≈ 5 мкм) калибровк хийлээ"); }
        else if (i === "acl") X.note(ac && ac.ph !== "done" ? "Даралттай байна — хаалганы түгжээ нээгдэхгүй" : "Хаалга нээгдлээ: ачааг 10–15 мин хөргөнө", ac && ac.ph !== "done");
        else { bias = 0; if (X.p.fault === "shift" || X.p.fault === "drift") X.setParam("fault", "none"); X.note(X.p.fault === "rand" ? "Калибровк санамсаргүй алдааг засахгүй — пипетк, реагентийн бөмбөлөг, лампыг шалга" : "2 цэгийн калибровк хийлээ — системийн алдаа арилав", X.p.fault === "rand"); X.row(["QC", "Калибровк", "—", "—", "хийсэн"]); } }
      else if (k === "chk") X.result(`<b>Центрифуг:</b> ${cfRows.length ? cfRows.map((r) => `${r.rpm} эрг/мин → ${nf(r.rcf, 0)} g, ялгарал ${nf(Math.min(1, r.sep) * 100, 0)} %`).join("; ") : "ажиллуулаагүй"}${cf.trip ? " — <b>тэнцвэргүй байдлын хамгаалалт ажилласан</b>" : ""}.<br>` +
        `<b>Анализатор:</b> ${cRes ? `RBC ${nf(cRes.rbc, 2)}, MCV ${nf(cRes.mcv, 1)}, PLT ${nf(cRes.plt, 0)} (жинхэнэ ${cRes.s.plt})` : "—"}. <b>Автоклав:</b> ${acRes ? `F₀ ${nf(acRes.F0, 1)} мин, ${acRes.okT && acRes.bdOk ? "тэнцсэн" : "тэнцээгүй"}` : "—"}. <b>QC:</b> ${qc.length} гүйлт, татгалзсан ${qc.filter((p) => p.r.rej.length).length}.`);
      dirty = true;
    },
    tick(dt) {
      tt += dt; cfTick(dt); acTick(dt);
      const w = rpmAct(); rotG.rotation.y += w / 60 * TAU * dt * 0.05; const vib = Fimb() / rot().lim * (cf.st === "stop" ? 0 : 1); cfg.position.x = CFX + Math.sin(tt * 60) * 0.02 * clamp(vib, 0, 1.5); lkL.set(cf.st !== "stop");
      tubes.forEach((t) => { const s = clamp(cf.sep, 0, 1); t.pl.scale.y = 0.4 + 0.6 * s; t.rb.scale.y = 1.4 - 0.4 * s; t.pl.position.y = 0.2 * t.rb.scale.y; t.g.rotation.z = cf.st !== "stop" && X.p.rotor === "swing" ? -1.2 * clamp(w / 1500, 0, 1) : 0; });
      if (cRun >= 0) { cRun += dt; if (cRun > 3) cRun = -1; } probe.position.y = cRun >= 0 ? 0.25 + 0.2 * Math.sin(cRun * 3) : 0.5;
      cP.forEach((p, i) => { p[0] = (p[0] + dt * (cRun >= 0 ? 0.6 : 0.12) * (X.p.fault === "clog" ? 0.6 : 1)) % 1; const x = -0.42 + p[0] * 0.84, conv = 1 - Math.exp(-((x) ** 2) / 0.02); m4.makeScale(p[3], p[3], p[3]); m4.setPosition(CUX + x, 0.35 + p[1] * conv, CUZ + p[2] * conv); cIM.setMatrixAt(i, m4); }); cIM.instanceMatrix.needsUpdate = true;
      acL.set(true, ac && ac.ph !== "done" ? "#ef4444" : "#22c55e"); door.rotation.y = ac && ac.ph !== "done" ? 0 : 0;
      if (gD(dt)) { drawAll(); if (dirty || cf.st !== "stop" || (ac && ac.ph !== "done")) { dirty = false; drawBoard(); } }
      setL(lb, cf.st === "stop" ? (cf.trip ? "ТЭНЦВЭРГҮЙ — зогссон" : "Центрифуг") : `${nf(w, 0)} эрг/мин · ${nf(rcf(w), 0)} g`);
    },
    read() {
      const r = [["RCF (тохир.)", nf(rcf(+X.p.rpm), 0), "g"], ["n бодит", nf(rpmAct(), 0), "эрг/мин"], ["Тэнцвэргүй хүч", nf(Fimb(), 0), "Н"], ["Ийлдэс ялгарал", nf(Math.min(1, cf.sep) * 100, 0), "%"]];
      if (cRes) r.push(["RBC / MCV / HCT", `${nf(cRes.rbc, 2)} / ${nf(cRes.mcv, 1)} / ${nf(cRes.hct, 1)}`], ["PLT / WBC", `${nf(cRes.plt, 0)} / ${nf(cRes.wbc, 1)}`, "·10⁹/л"]);
      if (ac) r.push(["Автоклав: T камер / ачаа", `${nf(ac.Tc, 1)} / ${nf(ac.Tl, 1)}`, "°C"], ["P", nf(ac.P, 0), "кПа абс"], ["F₀", nf(ac.F0, 1), "мин"]); else r.push(["P_sat(121 / 134 °C)", `${nf(Psat(121), 0)} / ${nf(Psat(134), 0)}`, "кПа"]);
      const l = qc[qc.length - 1]; r.push(["QC сүүлийн", l ? `${nf(l.v, 2)} ммоль/л (z ${nf(l.z, 2)})` : "—"], ["Вестгард", l ? (l.r.rej.join(", ") || (l.r.warn ? "1₂ₛ" : "хэвийн")) : "—"]); return r;
    },
    busy: () => cf.st !== "stop" || (!!ac && ac.ph !== "done") || cRun >= 0,
    snap: () => ({ cfRows, qc, bias, nRun, cRes, acRes }),
    load(s) { if (!s) return; cfRows = Array.isArray(s.cfRows) ? s.cfRows : []; qc = Array.isArray(s.qc) ? s.qc : []; bias = +s.bias || 0; nRun = +s.nRun || 0; cRes = s.cRes || null; acRes = s.acRes || null; relabel(); drawBD(); dirty = true; },
  };
  shadow(cfg); shadow(acg); shadow(ang);
  return I;
};

/* ======================= safe — IEC 60601-1 / IEC 62353 цахилгаан аюулгүй байдал ======================= */
ME.safe = (X) => {
  const R = rng(6601), W50 = TAU * 50;
  const DUT = { bed: { n: "I анги · B — Цахилгаан хэвтүүлэх ор", cls: 1, ap: "B", CL: 4.7e-9, CN: 4.0e-9, Cap: 0, Ciso: 0, Rpe: 0.09, aux: 0, hf: 0.02 },
    mon: { n: "I анги · BF — Өвчтөний монитор", cls: 1, ap: "BF", CL: 2.2e-9, CN: 2.0e-9, Cap: 30e-12, Ciso: 1.5e-9, Rpe: 0.11, aux: 4, hf: 0.15 },
    ecg: { n: "I анги · CF — ЭКГ / дефибриллятор", cls: 1, ap: "CF", CL: 1.0e-9, CN: 0.9e-9, Cap: 5e-12, Ciso: 150e-12, Rpe: 0.08, aux: 0.6, hf: 0.08 },
    pump: { n: "II анги · BF — Инфузийн насос", cls: 2, ap: "BF", CL: 120e-12, CN: 100e-12, Cap: 40e-12, Ciso: 800e-12, Rpe: NaN, aux: 0, hf: 0.4 } };
  const TESTS = { pe: "Хамгаалалтын газардуулгын эсэргүүцэл", ins: "Тусгаарлагын эсэргүүцэл (500 В DC)", earth: "Газрын алдагдлын гүйдэл", touch: "Корпусын (touch) гүйдэл", pat: "Өвчтөний алдагдлын гүйдэл",
    map: "Өвчтөний алдагдал — AP дээр тэжээлийн хүчдэл", aux: "Өвчтөний дагалдах гүйдэл", eq: "Төхөөрөмжийн алдагдал (IEC 62353, шууд)" };
  const CONDS = { nc: "Хэвийн нөхцөл (NC)", rev: "NC — туйл солигдсон", oe: "SFC — газардуулга тасарсан", on: "SFC — нейтраль тасарсан" };
  const FL = { none: "Гэмтэлгүй", pehi: "PE утасны судал тасарсан (0.85 Ом)", peo: "PE утас бүрэн тасарсан", ycap: "Y-конденсатор / чийг — тусгаарлага муудсан", ap: "AP-ийн тусгаарлах саад эвдэрсэн", rnd: "Үл мэдэгдэх гэмтэл (санамсаргүй)" };
  let rows = [], bars = [], hid = "none", mdOn = false, flash = 0, dirty = true, pathOn = 0, last = null;
  const d = () => DUT[X.p.dut] || DUT.mon, flt = () => X.p.fault === "rnd" ? hid : X.p.fault, U = () => 230 * (X.p.v110 ? 1.1 : 1);
  const p = () => { const b = d(), f = flt(); return { ...b, Rpe: f === "peo" ? Infinity : f === "pehi" ? 0.85 : b.Rpe, CL: b.CL * (f === "ycap" ? 6 : 1), GL: f === "ycap" ? 1 / 0.8e6 : 0, Ciso: b.Ciso * (f === "ap" ? 8 : 1), Gap: f === "ap" ? 1 / 3e6 : 0, Rins: f === "ycap" ? 0.8 : b.cls === 1 ? 210 : 520, Rap: f === "ap" ? 3 : 450 }; };
  const Y = (C, G = 0) => Math.hypot(G, W50 * C); // |G + jωC|
  // MD (IEC 60601-1 зураг 12): R2 = 1 кОм ‖ (R1 = 10 кОм + C1 = 15 нФ), вольтметр C1 дээр → I_заалт = |U_C1| / 1 кОм
  const mdW = (f) => { const w = TAU * f, R1 = 1e4, R2 = 1e3, C1 = 15e-9, zc = [0, -1 / (w * C1)], br = [R1, zc[1]], par = cdivp([R2 * br[0], R2 * br[1]], [R2 + br[0], br[1]]), vc = cdivp(zc, br), v = cmulp(par, vc); return Math.hypot(v[0], v[1]) / R2; };
  function cmulp(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; } function cdivp(a, b) { const q = b[0] * b[0] + b[1] * b[1] || 1e-30; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; }
  function limit(t, cond) {
    const sfc = cond === "oe" || cond === "on", ap = d().ap, cls = d().cls;
    return { pe: [cls === 1 ? 0.2 : NaN, "Ом"], ins: [cls === 1 ? 2 : 7, "МОм"], earth: [sfc ? 10000 : 5000, "мкА"], touch: [sfc ? 500 : 100, "мкА"], pat: [ap === "CF" ? (sfc ? 50 : 10) : (sfc ? 500 : 100), "мкА"],
      map: [ap === "CF" ? 50 : ap === "BF" ? 5000 : NaN, "мкА"], aux: [ap === "CF" ? (sfc ? 50 : 10) : (sfc ? 500 : 100), "мкА"], eq: [cls === 1 ? 500 : 100, "мкА"] }[t];
  }
  // нэг хэмжилт: {I50 (мкА), Ihf, v (MD-ийн заалт), na (хэрэглэгдэхгүй)}
  function measure(t, cond) {
    const q = p(), u = U(), rev = cond === "rev", oe = cond === "oe", on = cond === "on", YL = Y(rev ? q.CN : q.CL, rev ? 0 : q.GL), YN = Y(rev ? q.CL : q.CN, rev ? q.GL : 0), Yt = on ? YL + YN : YL;
    let I = 0, na = "", hfK = q.hf;
    if (t === "pe") { if (q.cls === 2) return { na: "II анги — PE байхгүй" }; return { v: q.Rpe + 0.02 + R.g() * 0.003, unit: "Ом" }; }
    if (t === "ins") return { v: q.Rins * (1 + R.g() * 0.03), unit: "МОм" };
    if (t === "earth") { if (q.cls === 2) return { na: "II анги — газрын алдагдал байхгүй" }; if (oe) return { na: "PE тасарсан үед газрын гүйдэл хэмжигдэхгүй" }; I = u * Yt; if (!Number.isFinite(q.Rpe)) I = 0; }
    else if (t === "touch" || t === "eq") { const Ie = u * Yt; if (q.cls === 2) I = Ie; else if (oe || !Number.isFinite(q.Rpe)) I = u * YL * (on ? 2 : 1); else I = Ie * q.Rpe / (q.Rpe + 1000);
      if (t === "eq") { if (q.cls === 1 && !oe) I = u * Yt; } }
    else if (t === "pat") { if (q.ap === "B") { I = (oe || !Number.isFinite(q.Rpe)) ? u * YL : u * Yt * (Number.isFinite(q.Rpe) ? q.Rpe / (q.Rpe + 1000) : 1); }
      else { I = u * Y(q.Cap) * (on ? 1.9 : 1); if (oe || !Number.isFinite(q.Rpe) || q.cls === 2) { const ys = 1 / (1 / Math.max(1e-15, YL) + 1 / Math.max(1e-15, Y(q.Ciso, q.Gap))); I += u * ys; } } }
    else if (t === "map") { if (q.ap === "B") return { na: "B хэсэгт хамаарахгүй (зөвхөн F-төрөл)" }; I = 230 * 1.1 * Y(q.Ciso + q.Cap, q.Gap); hfK = 0; }
    else if (t === "aux") { if (!q.aux) return { na: "Нэг хэсэгтэй AP — дагалдах гүйдэлгүй" }; I = q.aux * (oe || on ? 1.6 : 1) * 1e-6 * (flt() === "ap" ? 4 : 1); hfK = 0.6; }
    I *= 1e6; const Ihf = I * hfK, v = I * mdW(50) + Ihf * mdW(25000);
    return { I50: I, Ihf, v: v * (1 + R.g() * 0.01), raw: I + Ihf, unit: "мкА", na };
  }
  function record(t, cond, quiet) {
    const m = measure(t, cond), L = limit(t, cond), nm = TESTS[t] + (t === "pe" || t === "ins" || t === "map" ? "" : " — " + CONDS[cond]);
    if (m.na) { X.row([d().n.split(" — ")[0], TESTS[t], t === "pe" || t === "ins" || t === "map" ? "—" : CONDS[cond], "—", "—", m.na]); return null; }
    const ok = t === "ins" ? m.v >= L[0] : !Number.isFinite(L[0]) ? true : m.v <= L[0], vs = Number.isFinite(m.v) ? (t === "pe" ? nf(m.v, 3) : nf(m.v, m.v < 10 ? 2 : 1)) : "∞ (тасархай)";
    X.row([d().n.split(" — ")[0], TESTS[t], t === "pe" || t === "ins" || t === "map" ? (t === "map" ? "SFC (253 В AP дээр)" : "—") : CONDS[cond], `${vs} ${m.unit}`, `${t === "ins" ? "≥" : "≤"} ${L[0]} ${L[1]}`, ok ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ"]);
    const pct = t === "ins" ? (L[0] / Math.max(1e-6, m.v)) * 100 : (Number.isFinite(m.v) ? m.v : 1e9) / L[0] * 100; bars.push([{ pe: "PE", ins: "Ins", earth: "Газар", touch: "Touch", pat: "Өвч.", map: "MAP", aux: "Aux", eq: "Eq" }[t] + (cond === "nc" || t === "pe" || t === "ins" || t === "map" ? "" : cond === "rev" ? "ʳ" : cond === "oe" ? "ᴱ" : "ᴺ"), Math.min(250, pct), ok ? "#16a34a" : "#dc2626"]);
    if (bars.length > 18) bars.shift(); if (!mdOn) X.bars(bars.slice());
    last = { t, cond, m, L, ok }; flash = 0.8; pathOn = 1.5; dirty = true; if (!quiet) X.note(`${nm}: ${vs} ${m.unit} (хязгаар ${L[0]} ${L[1]}) — ${ok ? "тэнцсэн" : "ТЭНЦЭЭГҮЙ"}`, !ok); return ok;
  }
  function seq(std) {
    const q = d(), res = []; bars = []; X.clearRows(); mdOn = false; X.chartCfg({ x: "Хэмжилт", y: "Хязгаарын %", type: "line", series: [{ n: "" }], lines: [{ y: 100, n: "хязгаар", c: "#dc2626" }], yr: [0, 160], xr: undefined, logy: false });
    const run = (t, c) => res.push(record(t, c, true));
    if (std === 1) { if (q.cls === 1) run("pe", "nc"); run("ins", "nc"); if (q.cls === 1) ["nc", "rev", "on"].forEach((c) => run("earth", c)); ["nc", "rev", ...(q.cls === 1 ? ["oe"] : []), "on"].forEach((c) => run("touch", c));
      if (q.ap !== "B") { ["nc", ...(q.cls === 1 ? ["oe"] : []), "on"].forEach((c) => run("pat", c)); run("map", "nc"); if (q.aux) ["nc", "on"].forEach((c) => run("aux", c)); } else ["nc", "oe"].forEach((c) => run("pat", c)); X.step(6); }
    else { if (q.cls === 1) run("pe", "nc"); run("ins", "nc"); ["nc", "rev"].forEach((c) => run("eq", c)); if (q.ap !== "B") run("map", "nc"); X.step(7); }
    const bad = res.filter((r) => r === false).length; X.result(`<b>${std === 1 ? "IEC 60601-1 (төрлийн / хүлээн авах туршилт)" : "IEC 62353 (тогтмол / засварын дараах шалгалт)"} — ${d().n}:</b> ${res.filter((r) => r != null).length} хэмжилт, ` +
      (bad ? `<b style="color:#dc2626">${bad} нь ТЭНЦЭЭГҮЙ</b> — төхөөрөмжийг ашиглалтаас гаргаж засна (шошго «ХЭРЭГЛЭХГҮЙ»).` : `<b style="color:#16a34a">бүгд тэнцсэн</b> — тэмдэглэл хөтөлж дараагийн шалгалтын огноог наана.`) + (X.p.fault === "rnd" ? `<br>Үл мэдэгдэх гэмтэл: ${bad ? "хэмжилтээс шалтгааныг тодорхойл (аль тест, аль нөхцөлд хэтэрсэн бэ?)" : "илрээгүй"}.` : ""));
  }

  /* ---- 3D ---- */
  const AZ = mdev(X, { w: 3.0, h: 1.0, d: 2.2, c: "#fbbf24", screen: { w: 1.6, h: 0.62, x: -0.55, y: 0.55, px: 520 }, label: "ESA", lc: "#1f2937", lx: 1.0, ly: 0.75 }); AZ.g.rotation.x = 0; X.add(AZ.g, 2.6, 0, 1.0, -0.2);
  X.tag(AZ.g, "Цахилгаан аюулгүй байдлын анализатор: туршилтын розетк (L/N/PE солих, тасалгаа), 25 А PE тест, 500 В тусгаарлага, MD хэмжих хэлхээ, 10 AP оролт");
  const sock = X.cyl(0.32, 0.32, 0.08, "#e5e7eb", { seg: 24 }); X.add(sock, 2.6 + 0.85, 1.0, 0.75); const jk = []; ECOL && ["RA", "LA", "LL", "RL", "V1"].forEach((k, i) => { const j = X.cyl(0.06, 0.06, 0.1, ECOL[k], { seg: 10 }); X.add(j, 2.6 + 0.2 + i * 0.25, 1.0, 1.75); jk.push(j); });
  X.tag(sock, "Туршилтын розетк: DUT-ийн тэжээлийн залгуур — анализатор L/N-ийг сольж, N/PE-г тасалж SFC үүсгэнэ");
  const duts = {}; const mk = (k, g) => { duts[k] = g; X.add(g, -2.6, 0, 0.2); g.visible = false; X.tag(g, DUT[k].n); };
  { const g = new T.Group(); g.add(X.rbox(3.6, 0.3, 1.6, 0.05, "#94a3b8")); g.children[0].position.y = 0.9; [[-1.6, -0.6], [1.6, -0.6], [-1.6, 0.6], [1.6, 0.6]].forEach(([x, z]) => { const l = X.cyl(0.05, 0.05, 0.9, "#64748b"); l.position.set(x, 0, z); g.add(l); }); const mt = X.rbox(3.4, 0.25, 1.5, 0.1, "#bae6fd"); mt.position.y = 1.2; g.add(mt); const mot = X.box(0.6, 0.35, 0.4, "#334155"); mot.position.set(0.5, 0.4, 0); g.add(mot); mk("bed", g); }
  { const m = mdev(X, { w: 2.6, h: 2.0, d: 0.8, c: "#e2e8f0", screen: { w: 2.3, h: 1.4, y: 1.15, px: 400 } }); m.scr.set((c, W, H) => { c.strokeStyle = "#4ade80"; c.lineWidth = 3; c.beginPath(); for (let x = 0; x < W; x++) { const ph = (x / W * 4) % 1; c.lineTo(x, H * 0.3 - (ph > 0.3 && ph < 0.35 ? 60 : 0)); } c.stroke(); txt(c, "80", W - 20, H * 0.3, { f: FM(50), c: "#4ade80", a: "right" }); txt(c, "98", W - 20, H * 0.7, { f: FM(50), c: "#22d3ee", a: "right" }); }); mk("mon", m.g); }
  { const m = mdev(X, { w: 2.4, h: 1.6, d: 1.3, c: "#dfe4ea", screen: { w: 1.2, h: 0.8, x: -0.4, y: 0.95, px: 300 }, label: "DEFIB" }); mk("ecg", m.g); }
  { const g = new T.Group(); g.add(X.rbox(1.6, 2.2, 1.0, 0.12, "#f8fafc")); const dr = X.rbox(1.0, 1.2, 0.05, 0.05, own(X, "#93c5fd", { op: 0.6 })); dr.position.set(0, 0.7, 0.52); g.add(dr); const sc = X.box(0.8, 0.35, 0.03, "#0f172a"); sc.position.set(0, 1.75, 0.52); g.add(sc); const pole = X.cyl(0.05, 0.05, 4.2, "#94a3b8", { m: 0.6 }); pole.position.set(0, 0, -0.6); g.add(pole); mk("pump", g); }
  const cord = X.tube([[-1.4, 0.4, 0.2], [-0.4, 0.15, 0.9], [1.0, 0.2, 1.2], [2.6 + 0.85, 1.05, 0.75]], 0.04, "#111827"); X.g.add(cord); X.tag(cord, "Тэжээлийн кабель (L, N, PE) — PE утасны эсэргүүцэлд кабель орно");
  X.wire([-1.4, 1.5, 0.75], [2.6 - 0.6, 1.05, 1.9], "#dc2626", { sag: 0.6, r: 0.025 }); const clip = X.box(0.12, 0.12, 0.12, "#dc2626"); X.add(clip, -1.4, 1.45, 0.75); X.tag(clip, "PE / корпусын датчик (Кельвин хавчаар) — DUT-ийн газардуулгын шураг эсвэл тугалган цаас (II анги)");
  X.wire([-1.0, 0.6, 1.0], [2.6 + 0.6, 1.05, 1.75], "#16a34a", { sag: 0.4, r: 0.02 });
  const PU = pulses(X, [[2.6 + 0.85, 1.05, 0.75], [1.0, 0.25, 1.2], [-1.4, 0.4, 0.2], [-1.4, 1.45, 0.75], [0.2, 0.9, 1.6], [2.0, 1.05, 1.9]], 20, 0.05, "#f87171"); X.g.add(PU.mesh);
  const bd = board(X, 5.6, 2.8, { px: 1200, y: 2.0 }); X.add(bd.g, 0.6, 0, -2.75); X.tag(bd.g, "Хэмжих схем: тэжээлийн L/N/PE, S₁ (туйл), S₂ (N тасалгаа), S₃ (PE тасалгаа), Y-конденсатор, тусгаарлах саад, MD");
  const lmp = lamp(X, "#22c55e", 0.1); lmp.g.position.set(2.6 + 1.2, 0.6, 2.12); X.g.add(lmp.g);
  const lb = X.label("", [2.6, 2.1, 1.0]);

  /* ---- схем ---- */
  function schem() {
    bd.scr.set((c, W, H) => {
      const t = X.p.test, cond = X.p.cond, q = p(), rev = cond === "rev", on = cond === "on", oe = cond === "oe", red = "#dc2626", k = "#1e293b";
      txt(c, `${TESTS[t]} · ${t === "pe" || t === "ins" || t === "map" ? "" : CONDS[cond]}`, 20, 26, { f: F(24, 800) });
      const yL = 110, yN = 180, yE = 470, x0 = 50, xd = 520, xe = 960, ye = 360;
      const ln = (pts, col = k, w = 3) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
      const cap = (x, y0, y1, lbl, col = k) => { const m = (y0 + y1) / 2; ln([[x, y0], [x, m - 8]], col); ln([[x, m + 8], [x, y1]], col); ln([[x - 22, m - 8], [x + 22, m - 8]], col, 4); ln([[x - 22, m + 8], [x + 22, m + 8]], col, 4); txt(c, lbl, x + 28, m, { f: F(22, 700), c: col }); };
      const sw = (x, y, open, lbl) => { ln([[x - 30, y], [x - 12, y]]); ln([[x + 12, y], [x + 30, y]]); ln([[x - 12, y], open ? [x + 10, y - 22] : [x + 12, y]], open ? red : k); txt(c, lbl, x - 14, y - 30, { f: F(21, 800), c: "#7c3aed" }); };
      txt(c, "L", 22, yL, { f: F(26, 800), c: "#92400e" }); txt(c, "N", 22, yN, { f: F(26, 800), c: "#1d4ed8" }); txt(c, "PE", 14, yE, { f: F(26, 800), c: "#15803d" });
      ln([[x0, yL], [150, yL]]); ln([[x0, yN], [150, yN]]); ln([[150, yL], [210, rev ? yN : yL]]); ln([[150, yN], [210, rev ? yL : yN]]); txt(c, "S₁ туйл", 140, 70, { f: F(21, 800), c: "#7c3aed" });
      ln([[210, yL], [xd, yL]], t !== "pe" && t !== "ins" ? red : k); ln([[210, yN], [290, yN]]); sw(320, yN, on, "S₂ (N)"); ln([[350, yN], [xd, yN]]);
      ln([[x0, yE], [290, yE]]); sw(320, yE, oe || !Number.isFinite(q.Rpe), "S₃ (PE)"); ln([[350, yE], [430, yE]]); c.strokeStyle = k; c.strokeRect(430, yE - 12, 60, 24); txt(c, `R_PE ${Number.isFinite(q.Rpe) ? nf(q.Rpe, 2) : "∞"} Ом`, 400, yE + 34, { f: F(21, 700), c: "#15803d" }); ln([[490, yE], [xd, yE], [xd, ye]]);
      c.setLineDash([10, 6]); c.strokeStyle = "#64748b"; c.lineWidth = 2; c.strokeRect(xd, 70, xe - xd, 330); c.setLineDash([]); txt(c, `DUT: ${d().n}`, xd + 10, 88, { f: F(22, 800), c: "#334155" });
      ln([[xd, ye], [xe - 120, ye]], "#475569", 4); txt(c, d().cls === 1 ? "металл корпус" : "хуванцар корпус (тугалган цаас)", xd + 10, ye + 22, { f: F(20, 700), c: "#475569" });
      const hot = t === "earth" || t === "touch" || t === "eq" || (t === "pat" && (d().ap === "B" || oe));
      cap(600, yL, ye, `C_L ${nf(q.CL * 1e9, 2)} нФ`, hot ? red : k); cap(720, yN, ye, `C_N ${nf(q.CN * 1e9, 2)} нФ`, on && hot ? red : k);
      if (d().ap !== "B") { c.strokeStyle = "#0ea5e9"; c.lineWidth = 3; c.strokeRect(xe - 100, 200, 120, 70); txt(c, `AP (${d().ap})`, xe - 90, 235, { f: F(23, 800), c: "#0369a1" }); cap(xe - 40, 270, ye, `C_iso ${nf(q.Ciso * 1e12, 0)} пФ`, t === "pat" || t === "map" ? red : k); }
      // MD
      const mx = t === "pat" || t === "map" || t === "aux" ? xe - 40 : t === "earth" ? 200 : 820, my = 520; c.fillStyle = "#fef3c7"; rr(c, mx - 80, my - 26, 190, 64, 10); c.fill(); c.strokeStyle = "#b45309"; c.lineWidth = 2.5; c.stroke();
      txt(c, "MD: 1 кОм ‖ (10 кОм + 15 нФ)", mx - 70, my - 6, { f: F(19, 800), c: "#92400e" }); txt(c, last ? `${nf(last.m.v, 1)} ${last.m.unit}` : "— мкА", mx - 70, my + 18, { f: FM(18), c: "#0f172a" });
      if (t === "touch" || t === "eq") ln([[820, ye], [820, my - 26]], red); if (t === "pat" || t === "aux") ln([[xe - 40, 200], [xe - 40, 160], [xe + 60, 160], [xe + 60, my], [mx + 110, my]], red);
      if (t === "map") { ln([[xe + 60, 235], [xe + 20, 235]], red); txt(c, "253 В ~", xe + 64, 300, { f: F(21, 800), c: red }); ln([[xe + 60, 235], [xe + 60, my], [mx + 110, my]], red); }
      if (t === "earth") ln([[200, yE], [200, my - 26]], red);
      txt(c, t === "pe" ? "25 А AC (≥ 0.2 А DC/AC IEC 62353) PE утас + кабелиар" : t === "ins" ? "500 В DC: (L+N) ↔ PE/корпус/AP" : "улаан — гүйдлийн зам; MD нь хүний биеийн давтамжийн жинлэлтийг загварчилна", 20, H - 20, { f: F(22, 700), c: "#475569" });
    });
  }
  const gS = gate(6);
  function drawAZ() {
    AZ.scr.set((c, W, H) => { txt(c, TESTS[X.p.test], 10, 18, { f: F(16, 800), c: "#fbbf24" }); txt(c, X.p.test === "pe" || X.p.test === "ins" ? "" : CONDS[X.p.cond], 10, 42, { f: F(15, 700), c: "#94a3b8" });
      if (last) { txt(c, Number.isFinite(last.m.v) ? `${last.t === "pe" ? nf(last.m.v, 3) : nf(last.m.v, 1)} ${last.m.unit}` : "OPEN", W / 2, H * 0.6, { f: FM(46), c: last.ok ? "#4ade80" : "#f87171", a: "center" }); txt(c, last.ok ? "PASS" : "FAIL", W - 12, H - 18, { f: F(22, 800), c: last.ok ? "#4ade80" : "#f87171", a: "right" }); }
      txt(c, `${nf(U(), 0)} В · ${d().cls === 1 ? "I" : "II"} · ${d().ap}`, 10, H - 18, { f: FM(16), c: "#cbd5e1" }); });
  }

  const I = {
    title: "IEC 60601-1 цахилгаан аюулгүй байдал: хамгаалалтын анги, B/BF/CF хэсэг, PE эсэргүүцэл, алдагдлын гүйдэл (NC/SFC), MD хэлхээ, IEC 62353",
    goal: "Аюулгүйн анализатороор <b>хамгаалалтын газардуулгын эсэргүүцэл</b> (≤ 0.2 Ом), <b>газрын</b>, <b>корпусын (touch)</b>, <b>өвчтөний алдагдлын</b>, <b>өвчтөний дагалдах</b> гүйдлийг <b>хэвийн нөхцөл (NC)</b> ба <b>нэг гэмтлийн нөхцөл (SFC)</b>-д — газардуулга тасрах, нейтраль тасрах, туйл солигдох — хэмжиж <b>IEC 60601-1</b>-ийн хязгаартай (10/50/100/500 мкА…) харьцуулах; <b>MD</b>-ийн давтамжийн жинлэлтийг ойлгох; I/II анги, B/BF/CF хэсгийн ялгаа, <b>микрошок / макрошок</b>; <b>IEC 62353</b>-ийн тогтмол шалгалтыг гүйцэтгэж гэмтлийг илрүүлэх.",
    kit: ["Цахилгаан аюулгүй байдлын анализатор (IEC 60601-1 / 62353, 25 А PE тест)", "Туршилтын төхөөрөмж: цахилгаан ор (I·B), монитор (I·BF), ЭКГ/дефибриллятор (I·CF), инфузийн насос (II·BF)", "Кельвин хавчаар, тугалган цаас (II ангийн корпус)", "AP холбох кабель, туршилтын тэмдэглэлийн маягт"],
    theory: "<p><b>Хамгаалалтын анги:</b> I — үндсэн тусгаарлага + хамгаалалтын газардуулга (PE); II — давхар/бэхжүүлсэн тусгаарлага, PE-гүй. <b>Хэрэглээний хэсэг (AP):</b> B — газардуулгатай байж болно; BF — тусгаарлагдсан (F-төрөл), биеийн гадаргууд; CF — зүрхэнд шууд хүрэх, хамгийн хатуу шаардлага. Дефибрилляцид тэсвэртэй хэсгийн тэмдэг хүрээтэй байна.</p>" +
      "<p><b>Алдагдлын гүйдэл:</b> I = U·|G + jωC| — Y-конденсатор (EMC шүүлтүүр), хий хоорондын багтаамж, тусгаарлагын эсэргүүцлээр урсана; 253 В (110 %)-д хэмжинэ. <b>SFC:</b> PE тасрахад бүх гүйдэл корпус → хүн → газар руу (touch); N тасрахад хоёр Y-конденсатор зэрэгцээ L-д залгагдаж газрын гүйдэл ≈ 2 дахин өснө.</p>" +
      "<p><b>Хязгаар (мкА, AC, IEC 60601-1:2005):</b> газрын 5000 / 10000 (NC/SFC); touch 100 / 500; өвчтөний B, BF 100 / 500, CF 10 / 50; AP дээр тэжээлийн хүчдэл BF 5000, CF 50; дагалдах B, BF 100 / 500, CF 10 / 50. PE эсэргүүцэл ≤ 0.1 Ом (салдаг кабельгүй), ≤ 0.2 Ом (суурин кабельтай); IEC 62353-д ≤ 0.3 Ом, төхөөрөмжийн алдагдал (шууд) I анги ≤ 500, II анги ≤ 100 мкА; тусгаарлага ≥ 2 / 7 / 70 МОм.</p>" +
      "<p><b>MD (хэмжих төхөөрөмж):</b> R₂ = 1 кОм ‖ (R₁ = 10 кОм + C₁ = 15 нФ), I<sub>заалт</sub> = U<sub>C1</sub>/1 кОм — 1 кГц-ээс дээш −20 дБ/декад жинлэнэ (өндөр давтамжийн гүйдэлд хүний мэдрэмж бага). <b>Макрошок</b> (арьсаар): 1 мА мэдрэгдэнэ, 10–20 мА суллах чадваргүй, ≈ 100 мА VF. <b>Микрошок</b> (зүрхэнд шууд катетр/электродоор): ≈ 50–100 мкА VF → CF-ийн 10 мкА хязгаар.</p>",
    safety: "Туршилтын үед DUT-ийн корпус SFC-д 230 В хүртэл хүчдэлтэй болж болно — хэмжилтийн үеэр DUT-д хүрэхгүй; өвчтөнд холбогдсон төхөөрөмжийг шалгахгүй; 25 А PE тестийг зөвхөн тэжээлгүй DUT дээр. Тэнцээгүй төхөөрөмжийг «ХЭРЭГЛЭХГҮЙ» шошготой тусгаарлана.",
    steps: ["DUT-ийн ангилал (I/II, B/BF/CF)-ыг шошгоос тодорхойлно", "PE эсэргүүцэл ба тусгаарлагыг хэмжинэ", "Газрын алдагдлын гүйдлийг NC ба N тасарсан SFC-д хэмжинэ", "Корпусын (touch) гүйдлийг NC, туйл солих, PE тасарсан SFC-д хэмжинэ", "Өвчтөний алдагдал ба AP дээрх тэжээлийн хүчдэлийн туршилтыг хийнэ", "MD-ийн давтамжийн жинлэлтийг судална", "IEC 60601-1-ийн бүрэн дарааллыг гүйцэтгэнэ", "IEC 62353 тогтмол шалгалт хийж үл мэдэгдэх гэмтлийг илрүүлнэ"],
    params: [
      { k: "dut", n: "Туршиж буй төхөөрөмж (DUT)", opts: Object.entries(DUT).map(([k, v]) => [k, v.n]), v: "mon" },
      { k: "test", n: "Хэмжилт", opts: Object.entries(TESTS), v: "pe" },
      { k: "cond", n: "Нөхцөл", opts: Object.entries(CONDS), v: "nc" },
      { k: "v110", n: "Тэжээл 110 % (253 В)", bool: true, v: true },
      { k: "fault", n: "DUT-ийн гэмтэл", opts: Object.entries(FL), v: "none" },
    ],
    actions: [{ k: "meas", n: "Хэмжих", icon: "zap", pri: true }, { k: "seq1", n: "IEC 60601-1 бүрэн дараалал", icon: "play" }, { k: "seq2", n: "IEC 62353 тогтмол шалгалт", icon: "check" }, { k: "md", n: "MD-ийн давтамжийн хариу", icon: "chart" }, { k: "clr", n: "Хүснэгт цэвэрлэх", icon: "x" }],
    chart: { x: "Хэмжилт", y: "Хязгаарын %", type: "line", series: [{ n: "" }], lines: [{ y: 100, n: "хязгаар", c: "#dc2626" }], yr: [0, 160] },
    cols: ["DUT", "Хэмжилт", "Нөхцөл", "Утга", "Хязгаар", "Дүгнэлт"],
    view: { pos: [0.4, 7.2, 13.0], target: [0.2, 1.6, -0.4] },
    reset() { rows = []; bars = []; last = null; mdOn = false; hid = ["pehi", "ycap", "ap", "peo"][Math.floor(R() * 4)]; Object.entries(duts).forEach(([k, g]) => (g.visible = k === X.p.dut)); X.plotClear(); X.result(null); dirty = true; },
    onParam(k, v) {
      if (k === "dut") { Object.entries(duts).forEach(([q, g]) => (g.visible = q === v)); X.step(0); last = null; }
      if (k === "cond" && v === "oe" && d().cls === 2) X.note("II ангийн төхөөрөмжид PE байхгүй — энэ нөхцөл хамаарахгүй", true);
      if (k === "fault" && v === "rnd") X.note("Санамсаргүй гэмтэл нуугдлаа — хэмжилтээр илрүүл");
      if (k === "test") X.step({ pe: 1, ins: 1, earth: 2, touch: 3, pat: 4, map: 4, aux: 4, eq: 7 }[v] ?? 1); dirty = true;
    },
    onAction(k) {
      if (k === "meas") { if (mdOn) { mdOn = false; X.chartCfg({ x: "Хэмжилт", y: "Хязгаарын %", type: "line", series: [{ n: "" }], lines: [{ y: 100, n: "хязгаар", c: "#dc2626" }], yr: [0, 160], xr: undefined, logy: false }); } record(X.p.test, X.p.cond); }
      else if (k === "seq1") seq(1); else if (k === "seq2") seq(2);
      else if (k === "md") { mdOn = true; X.bars(null); X.chartCfg({ x: "lg f (Гц)", y: "MD-ийн жин, дБ", type: "line", series: [{ n: "I_заалт / I", c: "#7c3aed" }], lines: [{ x: lg(1061), n: "1.06 кГц", c: "#dc2626" }, { x: lg(50), n: "50 Гц", c: "#16a34a" }], yr: [-60, 3], xr: [1, 6], logy: false });
        const pts = []; for (let x = 1; x <= 6.001; x += 0.05) pts.push([+x.toFixed(2), 20 * lg(mdW(10 ** x))]); X.plotSet(0, pts); X.step(5);
        X.note(`MD-ийн жин: 50 Гц ${nf(20 * lg(mdW(50)), 2)} дБ, 25 кГц ${nf(20 * lg(mdW(25000)), 1)} дБ — импульсын тэжээлийн өндөр давтамжийн гүйдлийг багасгаж харуулна`); }
      else if (k === "clr") { X.clearRows(); bars = []; X.bars(null); X.result(null); }
    },
    tick(dt) {
      flash = Math.max(0, flash - dt); pathOn = Math.max(0, pathOn - dt); PU.set(pathOn > 0, 0.7); PU.tick(dt); lmp.set(true, flash > 0 ? (last && !last.ok ? "#ef4444" : "#22c55e") : "#334155");
      if (gS(dt)) { drawAZ(); if (dirty) { dirty = false; schem(); } }
      setL(lb, last ? `${TESTS[last.t]}: ${Number.isFinite(last.m.v) ? nf(last.m.v, 2) : "∞"} ${last.m.unit} — ${last.ok ? "PASS" : "FAIL"}` : "Аюулгүйн анализатор");
    },
    read() {
      const m = measure(X.p.test, X.p.cond), L = limit(X.p.test, X.p.cond), q = p();
      return [["DUT", d().n], ["Анги / хэсэг", `${d().cls === 1 ? "I" : "II"} / ${d().ap}`], ["Тэжээл", nf(U(), 0), "В"], ["Хэмжилт", TESTS[X.p.test]],
        ["MD-ийн заалт", m.na ? m.na : Number.isFinite(m.v) ? nf(m.v, 2) : "∞", m.na ? "" : m.unit], ["Жинлээгүй (50 Гц + ӨД)", m.raw != null ? nf(m.raw, 1) : "—", m.raw != null ? "мкА" : ""], ["Хязгаар", Number.isFinite(L[0]) ? `${L[0]}` : "—", L[1]],
        ["C_L / C_N", `${nf(q.CL * 1e9, 2)} / ${nf(q.CN * 1e9, 2)} нФ`], ["C_iso (AP)", q.Ciso ? nf(q.Ciso * 1e12, 0) : "—", "пФ"], ["R_PE", Number.isFinite(q.Rpe) ? nf(q.Rpe, 2) : "∞", "Ом"], ["MD жин 50 Гц / 25 кГц", `${nf(mdW(50), 3)} / ${nf(mdW(25000), 3)}`]];
    },
    busy: () => false,
    snap: () => ({ bars, hid }),
    load(s) { if (!s) return; bars = Array.isArray(s.bars) ? s.bars : []; hid = s.hid || hid; if (bars.length) X.bars(bars.slice()); dirty = true; },
  };
  return I;
};

/* ======================= svc — засвар, оношилгоо, PM, найдвартай байдал ======================= */
ME.svc = (X) => {
  const R = rng(7070);
  const DEV = { pump: { n: "Инфузийн насос (волюметр)", c: "#f8fafc" }, mon: { n: "Өвчтөний монитор", c: "#e2e8f0" }, defib: { n: "Дефибриллятор", c: "#dfe4ea" } };
  const TPN = { TP1: "TP1 Сүлжээний оролт (AC)", TP2: "TP2 Тэжээлийн блокийн гаралт (DC)", TP3: "TP3 Батерей (ачаалалтай)", TP4: "TP4 Цэнэглэх гүйдэл", TP5: "TP5 +5 В логик", TP6: "TP6 Мэдрэгчийн гаралт", TP7: "TP7 Кабелийн эсэргүүцэл (тэжээлгүй)", TP8: "TP8 Хөдөлгүүр / ӨХ блок" };
  const NORM = { pump: { TP1: [230, "В", "230 ±10 %"], TP2: [15.0, "В", "15.0 ±0.5"], TP3: [12.2, "В", "≥ 11.4"], TP4: [0.45, "А", "0.3–0.6"], TP5: [5.02, "В", "5.0 ±0.25"], TP6: [0.50, "В", "0.50 ±0.05 (P = 0)"], TP7: [0.2, "Ом", "< 0.5"], TP8: [0.35, "А", "0.3–0.4"] },
    mon: { TP1: [230, "В", "230 ±10 %"], TP2: [15.0, "В", "15.0 ±0.5"], TP3: [12.2, "В", "≥ 11.4"], TP4: [0.6, "А", "0.4–0.8"], TP5: [5.01, "В", "5.0 ±0.25"], TP6: [0.40, "В", "0.35–0.45 (LED 40 мА)"], TP7: [1.0, "кОм", "1.0 ±0.1 (хамгаалалтын R)"], TP8: [6.0, "В", "5.5–6.5 (NIBP насос)"] },
    defib: { TP1: [230, "В", "230 ±10 %"], TP2: [18.0, "В", "18.0 ±0.5"], TP3: [14.6, "В", "≥ 13.8"], TP4: [1.2, "А", "0.8–1.5"], TP5: [5.0, "В", "5.0 ±0.25"], TP6: [4.0, "В", "4.0 ±0.2 (200 Ж-д)"], TP7: [0.3, "Ом", "< 0.5"], TP8: [2000, "В", "1900–2100 (цэнэглэх)"] } };
  const PARTS = { psu: "Тэжээлийн блок", bat: "Батерей", sensor: "Мэдрэгч (даралт / SpO₂)", cable: "Кабель (тэжээл / өвчтөний)", mech: "Насосны механизм (хөдөлгүүр, араа)", fuse: "Гал хамгаалагч", cap: "ӨХ конденсатор", hv: "Цэнэглэх ӨХ блок" };
  const FAULTS = {
    pump: [{ k: "psu", s: "Сүлжээнд залгасан ч «Батерейгаар ажиллаж байна» гэж харуулна, батерей цэнэглэгдэхгүй", tp: { TP2: 9.6, TP4: 0, TP5: 4.9 }, part: "psu" },
      { k: "bat", s: "Сүлжээнээс салгахад 5–10 минутад «Батерей дууссан» дохиолол өгч унтарна", tp: { TP3: 10.3 }, part: "bat" },
      { k: "occ", s: "Хоолой чөлөөтэй байхад «Окклюзи (бөглөрөл)» дохиолол давтан дуугарна", tp: { TP6: 1.42 }, part: "sensor", fn: "occ" },
      { k: "mech", s: "Эмч: «тун бага орж байна» — тогтоосон хугацаанаас хойш уут дуусдаг", tp: { TP8: 0.52 }, part: "mech", fn: -0.09 },
      { k: "cord", s: "Сүлжээний заагч асахгүй, батерей аажмаар суларна", tp: { TP1: 0, TP2: 0, TP4: 0, TP7: Infinity }, part: "cable" },
      { k: "fuse", s: "Сүлжээний залгуур залгасан, кабель бүтэн ч тэжээлийн заагч асахгүй", tp: { TP2: 0, TP4: 0 }, part: "fuse" }],
    mon: [{ k: "psu", s: "Монитор асаж унтраад байна, дэлгэц анивчина", tp: { TP2: 10.8, TP5: 4.5, TP4: 0 }, part: "psu" },
      { k: "bat", s: "Тээвэрлэх үед (батерейгаар) 3 минутад унтарна", tp: { TP3: 10.1 }, part: "bat" },
      { k: "spo2", s: "SpO₂: «Мэдрэгч шалга» дохиолол, хурууны мэдрэгчийн улаан гэрэл асахгүй", tp: { TP6: 0.0 }, part: "sensor", fn: "spo2" },
      { k: "ecgc", s: "ЭКГ: «LEAD OFF (LA)» үе үе гарна, кабелийг хөдөлгөхөд дохио тасарна", tp: { TP7: Infinity }, part: "cable", fn: "ecg" },
      { k: "cord", s: "Сүлжээний заагч асахгүй", tp: { TP1: 0, TP2: 0, TP4: 0 }, part: "cable" },
      { k: "fuse", s: "Сүлжээнээс ажиллахгүй, кабель бүтэн", tp: { TP2: 0, TP4: 0 }, part: "fuse" }],
    defib: [{ k: "bat", s: "Өглөөний шалгалтад «Цэнэглэх хугацаа удаан» (200 Ж > 15 с)", tp: { TP3: 12.4, TP4: 0.3 }, part: "bat", fn: "slow" },
      { k: "cap", s: "Анализатороор 200 Ж-д ≈ 160 Ж хүргэж байна", tp: { TP6: 3.55 }, part: "cap", fn: -0.2 },
      { k: "pad", s: "«Эсэргүүцэл өндөр — сэлүүр шалга» мессеж, анализатор дээр энерги бага", tp: { TP7: 2.6 }, part: "cable", fn: -0.07 },
      { k: "hv", s: "«Цэнэглэж чадсангүй» алдаа, цэнэглэх дуу гарахгүй", tp: { TP8: 0, TP6: 0 }, part: "hv", fn: "nocharge" },
      { k: "psu", s: "Сүлжээнд залгахад цэнэглэх заагч асахгүй", tp: { TP2: 0, TP4: 0 }, part: "psu" }] };
  let flt = null, fixed = false, tSvc = 0, cost = 0, seen = {}, swaps = [], flowPts = [], pmDone = false, ftOK = null, dirty = true, probeK = "TP1", hist = [], tick0 = 0;
  const dv = () => X.p.dev, norm = () => NORM[dv()];
  function pick() { const L = FAULTS[dv()], r = rng(1000 + +X.p.case * 7919 + Object.keys(DEV).indexOf(dv()) * 131); r(); flt = L[Math.floor(r() * L.length) % L.length]; fixed = false; tSvc = 0; cost = 0; seen = {}; swaps = []; flowPts = []; pmDone = false; ftOK = null; dirty = true; }
  function tpVal(k) { const n = norm()[k]; let v = n[0]; if (!fixed && flt && flt.tp[k] != null) v = flt.tp[k]; if (!Number.isFinite(v)) return v; return v === 0 ? Math.abs(R.g() * 0.002) : v * (1 + R.g() * 0.006); }
  function inTol(k, v) { const n = norm()[k][0]; if (!Number.isFinite(v)) return false; if (k === "TP7") return dv() === "mon" ? Math.abs(v - 1) <= 0.1 : v < 0.5; if (k === "TP3") return v >= n * 0.935; return Math.abs(v / n - 1) <= (k === "TP1" ? 0.1 : k === "TP4" ? 0.35 : k === "TP8" ? 0.15 : 0.05); }
  function meas(k = X.p.tp) {
    probeK = k; const v = tpVal(k), ok = inTol(k, v), n = norm()[k]; seen[k] = ok; tSvc += 5; dirty = true;
    X.row([TPN[k], Number.isFinite(v) ? `${nf(v, v >= 100 ? 0 : 2)} ${n[1]}` : `∞ (тасархай) ${n[1]}`, n[2], ok ? "хэвийн" : "ХЭВИЙН БУС", `${tSvc} мин`]); X.step(1);
    if (!ok) X.note(`${TPN[k]}: хэвийн бус — гэмтлийн модны энэ салааг дагаж нарийвчил`, true);
  }
  function func() {
    tSvc += 20; const f = !fixed && flt ? flt.fn : null; dirty = true;
    if (dv() === "pump") { const rate = +X.p.rate, err = typeof f === "number" ? f : 0, pts = []; let vol = 0;
      for (let t = 2; t <= 60; t += 2) { const fl = rate * (1 + err + 0.012 * Math.sin(t * 0.9) + R.g() * 0.01); vol += fl * 2 / 60; pts.push([t, fl]); }
      flowPts = pts; const mean = vol / 58 * 60, e = (mean / rate - 1) * 100; ftOK = Math.abs(e) <= 5 && f !== "occ";
      X.chartCfg({ x: "t, мин", y: "Урсгал, мл/ц", type: "both", series: [{ n: "Инфузийн анализатор", c: "#2563eb" }], lines: [{ y: rate * 1.05, n: "+5 %", c: "#dc2626" }, { y: rate * 0.95, n: "−5 %", c: "#dc2626" }, { y: rate, n: "тохиргоо", c: "#16a34a" }], yr: [rate * 0.8, rate * 1.15], xr: [0, 60], logy: false }); X.plotSet(0, pts);
      X.row(["Функциональ: урсгал", `${nf(mean, 1)} мл/ц`, `${rate} мл/ц ±5 %`, Math.abs(e) <= 5 ? "хэвийн" : "ХЭВИЙН БУС", `алдаа ${e >= 0 ? "+" : ""}${nf(e, 1)} %`]);
      X.row(["Функциональ: окклюзи", f === "occ" ? "≈ 40 мм МУБ-д дохиолно" : "≈ 450 мм МУБ-д дохиолно", "300–600 мм МУБ (L3)", f === "occ" ? "ХЭВИЙН БУС" : "хэвийн", "даралт хэмжигчээр"]); }
    else if (dv() === "mon") { const sp = f === "spo2" ? "---" : String(97 + Math.round(R.g())), hr = f === "ecg" ? "LEAD OFF" : String(80 + Math.round(R.g())), nb = `${120 + Math.round(R.g() * 2)}/${80 + Math.round(R.g() * 2)}`; ftOK = f !== "spo2" && f !== "ecg";
      X.row(["Симулятор: HR 80", hr, "80 ±1 /мин", f === "ecg" ? "ХЭВИЙН БУС" : "хэвийн", "ЭКГ"]); X.row(["Симулятор: SpO₂ 97 %", sp, "97 ±2 %", f === "spo2" ? "ХЭВИЙН БУС" : "хэвийн", "R-муруй"]); X.row(["Симулятор: NIBP 120/80", nb, "±5 мм МУБ", "хэвийн", "осциллометр"]);
      X.chartCfg({ x: "Параметр", y: "Алдаа, %", type: "line", series: [{ n: "" }], lines: [{ y: 5, n: "+5 %", c: "#dc2626" }, { y: -5, n: "−5 %", c: "#dc2626" }], yr: [-12, 12] }); X.bars([["HR", f === "ecg" ? -10 : 0.5, f === "ecg" ? "#dc2626" : "#16a34a"], ["SpO₂", f === "spo2" ? -10 : 0.6, f === "spo2" ? "#dc2626" : "#16a34a"], ["SYS", 1, "#16a34a"], ["DIA", -1, "#16a34a"]]); }
    else { const E = f === "nocharge" ? 0 : 200 * (1 + (typeof f === "number" ? f : 0) + R.g() * 0.01), tc = f === "slow" ? 24.5 : f === "nocharge" ? NaN : 6.8 + R.g() * 0.2; ftOK = Math.abs(E - 200) <= 30 && tc <= 15;
      X.row(["Анализатор: 200 Ж @ 50 Ом", f === "nocharge" ? "цэнэглэхгүй" : `${nf(E, 1)} Ж`, "200 ±30 Ж (±15 %)", Math.abs(E - 200) <= 30 ? "хэвийн" : "ХЭВИЙН БУС", "BTE"]); X.row(["Цэнэглэх хугацаа 200 Ж", Number.isFinite(tc) ? `${nf(tc, 1)} с` : "—", "≤ 15 с", tc <= 15 ? "хэвийн" : "ХЭВИЙН БУС", "батерейгаар"]);
      X.chartCfg({ x: "Тохируулсан E, Ж", y: "Хүргэсэн E, Ж", type: "both", series: [{ n: "хүргэсэн", c: "#e11d48" }, { n: "тохируулга", c: "#94a3b8" }], lines: [], xr: [0, 210], yr: [0, 240] }); X.plotSet(0, [50, 100, 150, 200].map((e) => [e, f === "nocharge" ? 0 : e * (1 + (typeof f === "number" ? f : 0))])); X.plotSet(1, [[0, 0], [200, 200]]); }
    X.step(2); if (!ftOK) X.note("Функциональ тест тэнцээгүй", true);
  }
  function swap() {
    const pt = X.p.part; tSvc += 30; cost += { psu: 180, bat: 120, sensor: 95, cable: 45, mech: 260, fuse: 2, cap: 340, hv: 420 }[pt] || 50; swaps.push(pt); dirty = true;
    if (fixed) { X.note("Гэмтэл аль хэдийн арилсан — шаардлагагүй солилт (зардал)", true); return; }
    if (flt && pt === flt.part) { fixed = true; X.row(["Солилт", PARTS[pt], "—", "ЗАССАН", `${tSvc} мин · $${cost}`]); X.note(`${PARTS[pt]} солиход гэмтэл арилав. Одоо функциональ тест ба PM-ээр баталгаажуул`); X.step(3); }
    else { X.row(["Солилт", PARTS[pt], "—", "арилаагүй", `${tSvc} мин · $${cost}`]); X.note(`${PARTS[pt]} солиход шинж тэмдэг хэвээр — сайн эд ангийг дэмий солилоо. Тестийн цэгээ дахин шалга`, true); }
  }
  function pm() {
    tSvc += 40; const ok = fixed || !flt; const L = [["Гадна үзлэг, шошго, кабель, залгуур", true], ["Цэвэрлэгээ, шүүр, вентилятор", true], ["Батерейн багтаамжийн тест", ok || flt.part !== "bat"], ["Цахилгаан аюулгүй байдал (IEC 62353)", ok || (flt.part !== "cable" && flt.part !== "psu")],
      ["Гүйцэтгэлийн тест (анализатор / симулятор)", ok], ["Дохиоллын функц", ok || flt.fn !== "occ"], ["Тэмдэглэл, дараагийн PM-ийн шошго (12 сар)", ok]];
    L.forEach(([n, g]) => X.row(["PM", n, "—", g ? "тэнцсэн" : "ТЭНЦЭЭГҮЙ", ""])); pmDone = L.every((x) => x[1]); X.step(pmDone ? 4 : 2); dirty = true;
    X.note(pmDone ? "PM бүрэн тэнцсэн — төхөөрөмжийг ашиглалтад буцаана" : "PM тэнцээгүй — засвар дуусаагүй", !pmDone);
  }
  function rel() {
    const fleet = { pump: [24, 31, 3.2], mon: [18, 14, 4.5], defib: [8, 5, 6.0] }[dv()], hrs = fleet[0] * 8760 * 2, mtbf = hrs / fleet[1], mttrH = (fleet[2] * fleet[1] + tSvc / 60) / (fleet[1] + 1), A = mtbf / (mtbf + mttrH);
    hist = [mtbf, mttrH, A]; X.row(["Найдвартай байдал", `MTBF ${nf(mtbf, 0)} ц`, `MTTR ${nf(mttrH, 2)} ц`, `A = ${nf(A * 100, 3)} %`, `${fleet[0]} ширхэг × 2 жил, ${fleet[1]} гэмтэл`]); X.step(5); dirty = true;
    X.result(`<b>${DEV[dv()].n}, тохиолдол №${X.p.case}:</b> ${fixed ? `гэмтэл — <b>${PARTS[flt.part]}</b>, ${tSvc} минутад зассан, ${swaps.length} солилт, зардал $${cost}` : "засвар дуусаагүй"}.` +
      `<br>Паркийн үзүүлэлт: MTBF = нийт ажилласан цаг / гэмтлийн тоо = ${nf(hrs, 0)}/${fleet[1]} = <b>${nf(mtbf, 0)} ц</b>; MTTR = <b>${nf(mttrH, 2)} ц</b>; бэлэн байдал A = MTBF/(MTBF + MTTR) = <b>${nf(A * 100, 3)} %</b>. Дэмий солилт MTTR ба зардлыг өсгөнө — гэмтлийн модоор системтэй хайна.`);
  }

  /* ---- 3D ---- */
  const bench = X.rbox(7.0, 0.15, 3.2, 0.04, "#a16207", { r: 0.7 }); X.add(bench, -1.0, 1.6, 0.0); [[-4.3, -1.4], [2.3, -1.4], [-4.3, 1.4], [2.3, 1.4]].forEach(([x, z]) => { const l = X.box(0.15, 1.6, 0.15, "#57534e"); X.add(l, x, 0, z); });
  const mat = X.box(4.2, 0.02, 2.4, "#1e3a8a"); X.add(mat, -1.6, 1.75, 0.2); X.tag(mat, "ESD хамгаалалтын дэвсгэр (газардуулгатай бугуйн тууз)");
  const shell = X.rbox(3.0, 1.1, 1.9, 0.06, own(X, "#e2e8f0", { op: 0.35 })); X.add(shell, -1.6, 1.78, 0.0); const lidH = X.rbox(3.0, 0.1, 1.9, 0.05, "#cbd5e1"); lidH.rotation.x = -1.1; X.add(lidH, -1.6, 2.4, -1.45);
  const pcb = X.box(2.6, 0.06, 1.5, "#166534", { r: 0.6 }); X.add(pcb, -1.6, 1.85, 0.0); X.tag(pcb, "Хэвлэмэл хавтан: тэжээлийн блок, батерейн цэнэглэгч, процессор, мэдрэгчийн өсгөгч, хөдөлгүүрийн драйвер / ӨХ блок");
  [[-0.9, -0.4, 0.35, "#0f172a"], [0.2, 0.3, 0.5, "#334155"], [0.8, -0.3, 0.25, "#1f2937"]].forEach(([x, z, s, c]) => { const b = X.box(s, 0.12, s, c); X.add(b, -1.6 + x, 1.91, z); });
  [[-0.2, -0.5], [-0.05, -0.5], [0.1, -0.5]].forEach(([x, z]) => { const cp = X.cyl(0.08, 0.08, 0.28, "#1d4ed8", { seg: 12 }); X.add(cp, -1.6 + x, 1.91, z); });
  const batt = X.box(0.9, 0.3, 0.5, "#16a34a"); X.add(batt, -2.5, 1.91, 0.45); X.tag(batt, "Li-ion батерей (3S/4S), BMS");
  const TPP = { TP1: [-1.15, 0.6], TP2: [-0.7, 0.6], TP3: [-0.9, 0.2], TP4: [-0.45, 0.2], TP5: [0.0, 0.6], TP6: [0.5, 0.55], TP7: [1.05, 0.55], TP8: [0.95, -0.1] }, tpm = {};
  Object.entries(TPP).forEach(([k, [x, z]]) => { const m = own(X, "#fbbf24", { e: "#fbbf24", ei: 0.2, m: 0.6 }), pin = X.cyl(0.04, 0.04, 0.2, m, { seg: 8 }); X.add(pin, -1.6 + x, 1.91, z); tpm[k] = { pin, m };
    const t = X.text(k, { w: 0.32, size: 40, color: "#fef3c7" }); t.rotation.x = -Math.PI / 2; t.position.set(-1.6 + x, 1.93, z + 0.17); X.g.add(t);
    X.tag(pin, TPN[k] + " — дарж хэмжинэ", () => { X.setParam("tp", k); meas(k); }); });
  const fronts = {}; Object.entries(DEV).forEach(([k, v]) => { const t = X.text(v.n, { w: 2.2, size: 44, color: "#1e293b", bg: "#f1f5f9" }); t.position.set(-1.6, 2.15, 0.97); X.g.add(t); fronts[k] = t; });
  const DMM = mdev(X, { w: 0.9, h: 1.4, d: 0.35, c: "#facc15", screen: { w: 0.7, h: 0.35, y: 1.1, px: 240 } }); DMM.g.rotation.x = -0.9; X.add(DMM.g, 1.0, 1.75, 0.9, -0.3);
  X.tag(DMM.g, "Мультиметр (True-RMS, CAT III): В / А / Ом");
  const tipR = X.cyl(0.015, 0.03, 0.35, "#dc2626", { seg: 8 }); X.g.add(tipR); const tipB = X.cyl(0.015, 0.03, 0.35, "#111827", { seg: 8 }); X.add(tipB, -2.9, 1.91, -0.5);
  X.wire([1.0, 2.1, 0.9], [-1.0, 2.4, 0.4], "#dc2626", { sag: 0.4, r: 0.015 }); X.wire([1.1, 2.1, 0.9], [-2.9, 2.2, -0.5], "#111827", { sag: 0.5, r: 0.015 });
  const TA = mdev(X, { w: 1.8, h: 1.0, d: 1.1, c: "#334155", screen: { w: 1.2, h: 0.5, y: 0.6, px: 400 } }); X.add(TA.g, 3.6, 0, 1.0, -0.3); const tst = trolley(X, 2.0, 1.4, 1.6, "#cbd5e1"); X.add(tst, 3.6, 0, 1.0, -0.3); TA.g.position.y = 1.7;
  X.tag(TA.g, "Шалгах багаж: инфузийн анализатор (урсгал ±5 %, окклюзийн даралт) / өвчтөний симулятор / дефибрилляторын анализатор");
  const shelf = X.box(2.4, 2.8, 0.8, "#94a3b8"); X.add(shelf, 5.6, 0, -2.4); Object.keys(PARTS).forEach((k, i) => { const b = X.box(0.5, 0.4, 0.5, ["#f59e0b", "#16a34a", "#0ea5e9", "#111827", "#7c3aed", "#dc2626", "#1d4ed8", "#be123c"][i]); X.add(b, 4.9 + (i % 4) * 0.48, 0.6 + Math.floor(i / 4) * 1.1, -2.0); });
  X.tag(shelf, "Сэлбэгийн тавиур: тэжээлийн блок, батерей, мэдрэгч, кабель, механизм, гал хамгаалагч, ӨХ конденсатор, цэнэглэх блок");
  const bd = board(X, 5.0, 2.8, { px: 1200, y: 2.4 }); X.add(bd.g, -1.4, 0, -2.85); X.tag(bd.g, "Гэмтлийн мод (fault tree): шинж тэмдэг → салаа → тестийн цэг");
  const lb = X.label("", [-1.6, 3.2, 0.0]);

  /* ---- самбар: гэмтлийн мод ---- */
  function tree() {
    bd.scr.set((c, W, H) => {
      txt(c, `${DEV[dv()].n} · тохиолдол №${X.p.case}`, 20, 28, { f: F(24, 800) }); txt(c, fixed ? "ЗАССАН ✓" : `${tSvc} мин · $${cost}`, W - 20, 28, { f: F(22, 800), c: fixed ? "#16a34a" : "#b45309", a: "right" });
      c.fillStyle = "#fef2f2"; rr(c, 20, 50, W - 40, 56, 10); c.fill(); txt(c, "Шинж тэмдэг: " + (flt ? flt.s : ""), 34, 78, { f: F(19, 700), c: "#991b1b" });
      const br = [["Тэжээл", ["TP1", "TP2", "TP5"], "psu/fuse/cable"], ["Батерей", ["TP3", "TP4"], "bat"], ["Мэдрэгч", ["TP6"], "sensor/cap"], ["Кабель", ["TP7"], "cable"], ["Хөдөлгүүр / ӨХ", ["TP8"], "mech/hv"]];
      const bw = (W - 60) / br.length, y1 = 170, y2 = 300;
      br.forEach(([n, tps], i) => { const x = 30 + i * bw + bw / 2, st = tps.map((k) => seen[k]), bad = st.includes(false), all = st.every((s) => s === true);
        c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2, 106); c.lineTo(x, y1 - 26); c.stroke();
        c.fillStyle = bad ? "#fecaca" : all ? "#bbf7d0" : "#e2e8f0"; rr(c, x - bw / 2 + 8, y1 - 26, bw - 16, 52, 10); c.fill(); txt(c, n, x, y1, { f: F(20, 800), a: "center", c: bad ? "#991b1b" : "#0f172a" });
        tps.forEach((k, j) => { const yy = y2 + j * 64, s = seen[k]; c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(x, y1 + 26); c.lineTo(x, yy - 22); c.stroke();
          c.fillStyle = s === false ? "#ef4444" : s === true ? "#22c55e" : "#f1f5f9"; rr(c, x - bw / 2 + 18, yy - 22, bw - 36, 44, 8); c.fill(); txt(c, k, x, yy, { f: F(18, 800), a: "center", c: s == null ? "#475569" : "#fff" }); }); });
      txt(c, "Саарал — хэмжээгүй, ногоон — хэвийн, улаан — хэвийн бус. Хэвийн бус салаанаас эхэлж хамгийн бага зардалтай таамаглалыг шалга.", 20, H - 22, { f: F(17, 600), c: "#475569" });
    });
  }
  const gS = gate(8);
  function screens() {
    const v = tpVal(X.p.tp), n = norm()[X.p.tp]; DMM.scr.set([Number.isFinite(v) ? `${nf(v, v >= 100 ? 0 : 2)}` : "OL", n[1]]);
    TA.scr.set((c, W, H) => { txt(c, dv() === "pump" ? "INFUSION ANALYZER" : dv() === "mon" ? "PATIENT SIMULATOR" : "DEFIB ANALYZER", 10, 18, { f: F(16, 800), c: "#7dd3fc" });
      txt(c, dv() === "pump" ? `${flowPts.length ? nf(flowPts[flowPts.length - 1][1], 1) : "—"} мл/ц (тохир. ${X.p.rate})` : dv() === "mon" ? "HR 80 · SpO₂ 97 · 120/80" : "50 Ω · 200 J", 10, H * 0.6, { f: FM(22), c: "#e2e8f0" });
      txt(c, ftOK == null ? "" : ftOK ? "PASS" : "FAIL", W - 10, H - 16, { f: F(20, 800), c: ftOK ? "#4ade80" : "#f87171", a: "right" }); });
  }

  const I = {
    title: "Эмнэлгийн тоног төхөөрөмжийн засвар, оношилгоо: гэмтлийн мод, тестийн цэг, функциональ тест, PM, MTBF / MTTR",
    goal: "Сонгосон төхөөрөмжид (инфузийн насос, монитор, дефибриллятор) нуугдсан <b>санамсаргүй гэмтэл</b>-ийг шинж тэмдгээс эхлэн <b>гэмтлийн мод</b>-оор, <b>тестийн цэг</b>-үүдийг мультиметрээр хэмжиж олох; <b>инфузийн анализатор</b> (урсгалын нарийвчлал ±5 %), <b>өвчтөний симулятор</b>, <b>дефибрилляторын анализатор</b>-аар функциональ шалгалт хийх; эд анги солиж, <b>урьдчилан сэргийлэх засвар (PM)</b>-ын журмаар баталгаажуулах; <b>MTBF, MTTR, бэлэн байдал</b>-ыг тооцох.",
    kit: ["Засварын ажлын байр (ESD дэвсгэр, бугуйн тууз)", "Мультиметр True-RMS CAT III", "Инфузийн анализатор, өвчтөний симулятор, дефибрилляторын анализатор", "Сэлбэг: тэжээлийн блок, батерей, мэдрэгч, кабель, гал хамгаалагч, ӨХ эд анги", "Үйлдвэрлэгчийн засварын гарын авлага (тестийн цэгийн хүснэгт)", "PM маягт, CMMS бүртгэл"],
    theory: "<p><b>Гэмтлийн мод (FTA):</b> шинж тэмдгийг (дээд үзэгдэл) функциональ блокуудад задлана — тэжээл (сүлжээ → гал хамгаалагч → тэжээлийн блок → DC шугам), батерей/цэнэглэгч, мэдрэгч, кабель, гүйцэтгэх хэсэг. Хэмжилтийг <i>«хагас хуваах»</i> зарчмаар эх үүсвэрээс ачаа руу дараалуулж, хэвийн/хэвийн бус хилийг олно. Эд анги солихоос өмнө хэмжилтээр баталгаажуулна.</p>" +
      "<p><b>Функциональ тест:</b> инфузийн насос — урсгалын нарийвчлал ±5 % (IEC 60601-2-24, гравиметр/хэмжих хоолой, «бүрээн муруй»), окклюзийн даралтын босго; монитор — симулятороор HR ±1 /мин, SpO₂ ±2 %, NIBP ±5 мм МУБ; дефибриллятор — 50 Ом-д энерги ±15 %, цэнэглэх ≤ 15 с.</p>" +
      "<p><b>PM:</b> үйлдвэрлэгчийн давтамжаар (ихэвчлэн 6–12 сар) гадна үзлэг, цэвэрлэгээ, батерей, цахилгаан аюулгүй байдал (IEC 62353), гүйцэтгэл, дохиолол, бүртгэл. <b>Найдвартай байдал:</b> MTBF = нийт ажилласан цаг / гэмтлийн тоо; MTTR = засварын нийт хугацаа / засварын тоо; бэлэн байдал A = MTBF / (MTBF + MTTR).</p>",
    safety: "Засвар эхлэхийн өмнө сүлжээ ба батерейг салгана; дефибрилляторын ӨХ конденсаторыг цэнэг хаягчаар шалгаж хаана (≥ 5 мин хүлээх); ESD бугуйн тууз зүүнэ; засварын дараа заавал цахилгаан аюулгүй байдал ба гүйцэтгэлийн тест хийж, тэмдэглэлгүй төхөөрөмжийг өвчтөнд хэрэглэхгүй.",
    steps: ["Шинж тэмдгийг бүртгэж гэмтлийн модыг уншина", "Тестийн цэгүүдийг хэмжиж хэвийн бус салааг олно", "Функциональ тестээр (анализатор / симулятор) шалгана", "Гэмтэлтэй эд ангийг солино", "PM журмаар баталгаажуулж ашиглалтад буцаана", "MTBF, MTTR, бэлэн байдлыг тооцно"],
    params: [
      { k: "dev", n: "Төхөөрөмж", opts: Object.entries(DEV).map(([k, v]) => [k, v.n]), v: "pump" },
      { k: "case", n: "Тохиолдол №", min: 1, max: 12, step: 1, v: 1 },
      { k: "tp", n: "Тестийн цэг", opts: Object.entries(TPN), v: "TP1" },
      { k: "part", n: "Солих эд анги", opts: Object.entries(PARTS), v: "psu" },
      { k: "rate", n: "Насосны урсгал (тест)", u: "мл/ц", min: 1, max: 999, step: 1, v: 100 },
    ],
    actions: [{ k: "meas", n: "Тестийн цэг хэмжих", icon: "zap", pri: true }, { k: "func", n: "Функциональ тест", icon: "play" }, { k: "swap", n: "Эд анги солих", icon: "shuffle" }, { k: "pm", n: "PM журам", icon: "check" }, { k: "rel", n: "MTBF / MTTR / бэлэн байдал", icon: "chart" }],
    chart: { x: "t, мин", y: "Урсгал, мл/ц", type: "both", series: [{ n: "Инфузийн анализатор", c: "#2563eb" }] },
    cols: ["Хэмжилт / үйлдэл", "Үр дүн", "Хэвийн утга", "Дүгнэлт", "Хугацаа / зардал"],
    view: { pos: [0.2, 7.4, 11.8], target: [-0.4, 2.0, -0.4] },
    reset() { pick(); X.plotClear(); X.result(null); Object.entries(fronts).forEach(([k, t]) => (t.visible = k === dv())); X.note(`Шинэ дуудлага: ${DEV[dv()].n} — «${flt.s}»`); X.step(0); },
    onParam(k, v) {
      if (k === "dev" || k === "case") { X.clearRows(); I.reset(); }
      if (k === "tp") { probeK = v; } dirty = true;
    },
    onAction(k) { if (k === "meas") meas(); else if (k === "func") func(); else if (k === "swap") swap(); else if (k === "pm") pm(); else if (k === "rel") rel(); },
    tick(dt) {
      tick0 += dt; const pp = TPP[probeK] || TPP.TP1; tipR.position.set(-1.6 + pp[0] + 0.1, 1.93, pp[1] + 0.05); tipR.rotation.z = 0.5;
      Object.entries(tpm).forEach(([k, o]) => { o.m.emissiveIntensity = k === probeK ? 1 + 0.6 * Math.sin(tick0 * 6) : seen[k] === false ? 0.9 : 0.15; if (seen[k] === false && !o._r) { o._r = 1; o.m.color.copy(X.col("#ef4444")); o.m.emissive.copy(o.m.color); } else if (seen[k] !== false && o._r) { o._r = 0; o.m.color.copy(X.col("#fbbf24")); o.m.emissive.copy(o.m.color); } });
      if (gS(dt)) { screens(); if (dirty) { dirty = false; tree(); } }
      setL(lb, fixed ? "ЗАССАН — PM хийж баталгаажуул" : `Гэмтэл хайж байна · ${tSvc} мин`);
    },
    read() {
      const v = tpVal(X.p.tp), n = norm()[X.p.tp];
      return [["Төхөөрөмж", DEV[dv()].n], ["Шинж тэмдэг", flt ? flt.s : "—"], ["Сонгосон цэг", TPN[X.p.tp]], ["Мультиметр", Number.isFinite(v) ? nf(v, v >= 100 ? 0 : 2) : "OL (∞)", n[1]], ["Хэвийн", n[2]],
        ["Хэмжсэн цэг", `${Object.keys(seen).length} / 8`], ["Засварын хугацаа", tSvc, "мин"], ["Зардал", "$" + cost], ["Солилт", swaps.length ? swaps.map((s) => PARTS[s]).join(", ") : "—"], ["Төлөв", fixed ? "засагдсан" : "гэмтэлтэй"], ["PM", pmDone ? "тэнцсэн" : "—"],
        ["MTBF / MTTR / A", hist.length ? `${nf(hist[0], 0)} ц / ${nf(hist[1], 2)} ц / ${nf(hist[2] * 100, 2)} %` : "—"]];
    },
    busy: () => false,
    snap: () => ({ fixed, tSvc, cost, seen, swaps, pmDone, flowPts }),
    load(s) { if (!s) return; fixed = !!s.fixed; tSvc = +s.tSvc || 0; cost = +s.cost || 0; seen = s.seen || {}; swaps = Array.isArray(s.swaps) ? s.swaps : []; pmDone = !!s.pmDone; flowPts = Array.isArray(s.flowPts) ? s.flowPts : []; dirty = true; },
  };
  return I;
};

// Графикийн цэгүүдийг 6 оронтой тоо болгон бөөрөнхийлнө: бараг тэнцүү (1e-14 зөрүүтэй) утгууд тэнхлэгийн алхмыг ulp-ээс бага болгож
// lab.js-ийн nice()/drawChart-ийн давталтыг гацаахаас сэргийлнэ.
const r6 = (v) => Number.isFinite(+v) ? +(+v).toPrecision(6) : v;
L.sim("medq", (X, mode, sub) => {
  const ps = X.plotSet, pl = X.plot;
  X.plotSet = (i, pts) => ps(i, pts.map((p) => [r6(p[0]), r6(p[1])]));
  X.plot = (i, x, y) => pl(i, r6(x), r6(y));
  return (ME[mode] || ME.elec)(X, sub);
});
})();
