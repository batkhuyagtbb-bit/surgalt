/* surgalt.mn — лабораторийн хөдөлгүүр «eauto»: цахилгаан системийн автоматжуулалт (их сургуулийн «Цахилгаан системийн автоматжуулалт» хөтөлбөр).
   mctl  — хөдөлгүүрийн удирдлагын схем (QF, KM, KK анги 10/20, өөрийгөө барих контакт; шууд, урвуу + блоклол, од–гурвалжин + KT, зөөлөн асаагч)
   vfd   — давтамж хувиргагч (шулуутгагч – DC холбоос – IGBT инвертер, U/f ба мэдрэгчгүй вектор, налуу, тоормосны резистор, P-цэс, ойртолтын хууль, гармоник, OC/OV/OL)
   ems   — цахилгаан системийн хяналт удирдлага (инерц H, ROCOF, droop, AGC/ACE, UFLS, хүчдэл ба реактив чадал, эдийн засгийн хуваарилалт λ)
   cb    — автомат таслуур (IEC 60898 B/C/D, биметалл I²t + соронзон салгагч, RCD AC/A/B, нум унтраах камер, Icu/Ics, ACB LSIG, сонгомол ажиллагаа)
   sens  — цахилгаан мэдрэгч (гүйдлийн ТТ 0.5/5P20, ханалт, ALF, хоёрдогчийг нээх аюул; хүчдэлийн ТТ; Холл; Роговский; инкрементал энкодер)
   line  — үйлдвэрийн савлах/ангилах шугам (VFD конвейер, фото/индуктив мэдрэгч, ангилагч цилиндр, серво, PLC–HMI–Profinet/Modbus TCP, аюулгүйн хэлхээ, OEE)
   scada — цахилгаан сүлжээний SCADA (110/35/10 кВ дэд станцын RTU, IEC 60870-5-104, SBO, IEC 61850 GOOSE/MMS, SOE, дохиолол, тренд, чанарын тэмдэг)
   fault — гэмтэл оношилгоо (COMTRADE маягийн бүртгэл, DC бүрдүүлэгч, DFT фазор, симметр бүрдүүлэгч, нэг талын зай тодорхойлох, MCSA)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Туслах функцуудын ихэнхийг lab-sim-melec.js-ээс хуулсан (файл бүр бие даасан IIFE).
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай (gate) дахин зурна. Шуугиан — сийдтэй rng. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, SQ3 = Math.sqrt(3), W50 = TAU * 50;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// сийдтэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }; r.seed = (v) => { s = (v >>> 0) || 1; }; return r; }
// комплекс тоо [re, im]
const C = (a, b = 0) => [a, b], cadd = (a, b) => [a[0] + b[0], a[1] + b[1]], csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-30; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const cabs = (a) => Math.hypot(a[0], a[1]), cpar = (a, b) => cdiv(cmul(a, b), cadd(a, b));

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FONT = (px, w) => F(px, w);
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots}], {xr, yr, logx, logy, xl, yl, lines, fs, dark}) — самбар / HMI дээрх график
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
  c.save(); c.fillStyle = o.bg || (dk ? "#0b1220" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1e293b" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.01, 0.1, 1, 10, 100, 1000, 1e4, 1e5].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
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
// өнгөт шошготой хайрцаг (HMI/самбарын тэмдэглэгээ)
function chip(c, s, x, y, bg, fg = "#ffffff", fs = 16) { c.font = F(fs, 800); const w = c.measureText(s).width + fs; rr(c, x, y - fs * 0.75, w, fs * 1.5, fs * 0.4); c.fillStyle = bg; c.fill(); txt(c, s, x + fs / 2, y, { f: F(fs, 800), c: fg }); return w; }

/* ---------- 3D туслахууд ---------- */
// хөлтэй / хананд өлгөх самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  if (o.legs !== false) [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// гэрэлт дохио: {g, set(on, hex?)} — материалын emissive-г л өөрчилнө
function lamp(X, hex = "#22c55e", r = 0.09, o = {}) {
  const m = own(X, hex, { r: 0.3, e: hex, ei: 0 }), g = new T.Group();
  const base = X.cyl(r * 1.25, r * 1.25, 0.06, "#1f2937", { seg: 16 }); base.rotation.x = Math.PI / 2; g.add(base);
  const lens = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), m); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  let st = null, hc = hex;
  return { g, m, set(on, hx) { const c = hx || hex; if (st === on && hc === c) return; st = on; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = on ? (o.ei || 1.6) : 0.02; } };
}
// самбарын аналог хэмжүүр: {g, set(0..1)} — нүүр +z, канвасыг нэг удаа зурна
function meter(X, title, o = {}) {
  const w = o.w || 0.9, h = o.h || 0.75, g = new T.Group();
  const fr = X.box(w, h, 0.18, o.frame || "#1f2937", { r: 0.5 }); fr.position.set(0, -h / 2, -0.095); g.add(fr);
  const [cv, c] = canvas(256, 214); c.fillStyle = "#fbfbf5"; c.fillRect(0, 0, 256, 214);
  c.translate(128, 170); c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 118, -Math.PI * 0.8, -Math.PI * 0.2); c.stroke();
  const sc = o.scale || [0, 1], n = 10;
  for (let i = 0; i <= n * 5; i++) { const a = -Math.PI * 0.8 + (i / (n * 5)) * Math.PI * 0.6, l = i % 5 ? 8 : 16; c.lineWidth = i % 5 ? 1.2 : 2.4; c.beginPath(); c.moveTo(Math.cos(a) * 118, Math.sin(a) * 118); c.lineTo(Math.cos(a) * (118 - l), Math.sin(a) * (118 - l)); c.stroke(); }
  c.font = F(17, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= n; i += 2) { const a = -Math.PI * 0.8 + (i / n) * Math.PI * 0.6, v = sc[0] + (sc[1] - sc[0]) * i / n; c.fillText(String(+v.toPrecision(3)), Math.cos(a) * 86, Math.sin(a) * 86); }
  if (o.red != null) { const a = -Math.PI * 0.8 + o.red * Math.PI * 0.6; c.strokeStyle = "#dc2626"; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 112, a, -Math.PI * 0.2); c.stroke(); }
  c.font = F(26, 800); c.fillText(title, 0, -36);
  const face = new T.Mesh(new T.PlaneGeometry(w * 0.9, h * 0.9), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.005; g.add(face);
  const pv = new T.Group(); pv.position.set(0, -h * 0.45 + h * 0.9 * (44 / 214), 0.012); g.add(pv);
  const ng = new T.BoxGeometry(0.012, h * 0.62, 0.004); ng.translate(0, h * 0.31, 0);
  const needle = new T.Mesh(ng, X.mat("#b91c1c", { r: 0.4 })); pv.add(needle);
  let lastA = 99;
  return { g, set(f) { const a = 0.3 * Math.PI * (1 - 2 * clamp(fin(f), -0.02, 1.05)); if (Math.abs(a - lastA) > 1e-4) { lastA = a; needle.rotation.z = a; } } };
}
// аппаратын шүүгээ (хаалганы заадас, бариултай)
function cabinet(X, w, h, d, hex = "#d4d9df", o = {}) {
  const g = new T.Group(); g.add(X.rbox(w, h, d, 0.04, hex, { r: 0.55, m: 0.15 }));
  const nd = o.doors || 1, dw = w / nd;
  for (let i = 0; i < nd; i++) {
    const s = X.box(0.012, h * 0.94, 0.01, "#6b7280"); s.position.set(-w / 2 + dw * i + 0.02, h * 0.03, d / 2 + 0.004); if (i) g.add(s);
    const hd = X.box(0.05, 0.28, 0.05, "#374151", { m: 0.5 }); hd.position.set(-w / 2 + dw * (i + 1) - 0.12, h * 0.48, d / 2 + 0.02); g.add(hd);
  }
  if (o.plinth !== false) { const p = X.box(w, 0.12, d * 0.96, "#1f2937"); g.add(p); }
  return g;
}
// ребертэй асинхрон хөдөлгүүрийн их бие (тэнхлэг +x): {g, shaft, box}
function motorBody(X, r = 0.45, len = 1.2, hex = "#2f6f9f", o = {}) {
  const g = new T.Group(), m = typeof hex === "string" ? X.mat(hex, { r: 0.45, m: 0.35 }) : hex;
  const body = X.cyl(r, r, len, m, { seg: 32 }); body.rotation.z = -Math.PI / 2; body.position.set(-len / 2, r + 0.12, 0); g.add(body);
  const fg = new T.BoxGeometry(len * 0.92, 0.05, r * 0.16);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; if (Math.abs(Math.sin(a) + 1) < 0.25) continue; const f = new T.Mesh(fg, m); f.position.set(0, r + 0.12 + Math.sin(a) * r, Math.cos(a) * r); f.rotation.x = a; g.add(f); }
  [-1, 1].forEach((s) => { const sh = X.cyl(r * 0.92, r * 1.02, 0.1, m, { seg: 32 }); sh.rotation.z = -Math.PI / 2; sh.position.set(s > 0 ? len / 2 : -len / 2 - 0.1, r + 0.12, 0); g.add(sh); });
  const cowl = X.cyl(r * 0.95, r * 0.95, len * 0.24, "#3b4652", { seg: 32, r: 0.5 }); cowl.rotation.z = -Math.PI / 2; cowl.position.set(-len / 2 - 0.1 - len * 0.24, r + 0.12, 0); g.add(cowl);
  const box = X.box(r * 0.8, r * 0.4, r * 0.8, m); box.position.set(0, 2 * r + 0.1, 0); g.add(box);
  [-1, 1].forEach((s) => { const ft = X.box(len * 0.75, 0.14, 0.16, "#27313b", { m: 0.4 }); ft.position.set(0, 0, s * r * 0.72); g.add(ft); });
  const shaft = new T.Group(); shaft.position.set(len / 2 + 0.1, r + 0.12, 0); g.add(shaft);
  const sm = X.cyl(o.shaftR || r * 0.14, o.shaftR || r * 0.14, o.shaftL || 0.45, "#c7ccd4", { m: 0.85, r: 0.25, seg: 16 }); sm.rotation.z = -Math.PI / 2; shaft.add(sm);
  const key = X.box(0.2, 0.03, 0.04, "#9ca3af", { m: 0.8 }); key.position.set(0.2, r * 0.14, 0); shaft.add(key);
  return { g, shaft, box, axisY: r + 0.12 };
}
// фарфор изолятор (ребертэй): өндөр h
function bushing(X, h, r = 0.08, hex = "#8a5a3c") {
  const pts = [[0.001, 0]], n = Math.max(3, Math.round(h / (r * 1.3)));
  for (let i = 0; i < n; i++) { const y0 = h * i / n, y1 = h * (i + 0.5) / n; pts.push([r, y0], [r * 1.9, y0 + (y1 - y0) * 0.45], [r * 1.9, y0 + (y1 - y0) * 0.7], [r, y1]); }
  pts.push([r * 0.7, h], [0.001, h]);
  const g = new T.Group(); g.add(X.lathe(pts, hex, { r: 0.25, seg: 18 }));
  const cap = X.cyl(r * 0.55, r * 0.55, r * 1.6, "#c8ccd2", { m: 0.85, r: 0.25, seg: 12 }); cap.position.y = h; g.add(cap);
  return g;
}
// тостой хүчний трансформаторын загвар: {g, tank, tankM, inner, hv[], lv[], radiators, tap}
function xfmrModel(X, o = {}) {
  const g = new T.Group(), W = o.w || 2.4, H = o.h || 2.2, D = o.d || 1.3, hex = o.c || "#5b6b78";
  const tankM = own(X, hex, { r: 0.55, m: 0.25 });
  const tank = X.rbox(W, H, D, 0.05, tankM); tank.position.y = 0.25; g.add(tank);
  const lid = X.box(W + 0.14, 0.07, D + 0.14, hex, { r: 0.5, m: 0.3 }); lid.position.y = H + 0.25; g.add(lid);
  const base = X.box(W * 0.9, 0.25, D * 0.7, "#2b3440", { m: 0.4 }); g.add(base);
  [-1, 1].forEach((s) => { const wl = X.cyl(0.13, 0.13, 0.08, "#111827", { seg: 14 }); wl.rotation.x = Math.PI / 2; wl.position.set(s * W * 0.32, 0.13, D * 0.36); g.add(wl); });
  // радиаторууд (хоёр тал)
  const radiators = new T.Group(), fg = new T.BoxGeometry(0.04, H * 0.78, D * 0.5), fm = X.mat(hex, { r: 0.5, m: 0.25 });
  [-1, 1].forEach((s) => { for (let i = 0; i < 9; i++) { const f = new T.Mesh(fg, fm); f.position.set(s * (W / 2 + 0.12 + i * 0.075), 0.25 + H * 0.5, 0); radiators.add(f); }
    [0.25 + H * 0.12, 0.25 + H * 0.88].forEach((y) => { const p = X.cyl(0.05, 0.05, 0.8, hex, { m: 0.3, seg: 10 }); p.rotation.z = Math.PI / 2; p.position.set(s * (W / 2 + 0.38), y, 0); radiators.add(p); }); });
  g.add(radiators);
  // консерватор
  const cons = X.cyl(0.26, 0.26, W * 0.7, hex, { m: 0.3, r: 0.45, seg: 24 }); cons.rotation.z = Math.PI / 2; cons.position.set(W * 0.35, H + 0.25 + 0.55, -D * 0.32); g.add(cons);
  [-0.25, 0.25].forEach((x) => { const s = X.box(0.08, 0.42, 0.08, hex); s.position.set(x * W, H + 0.3, -D * 0.32); g.add(s); });
  const gauge = X.cyl(0.1, 0.1, 0.03, "#f8fafc", { seg: 18 }); gauge.rotation.z = Math.PI / 2; gauge.position.set(W * 0.7 + 0.02, H + 0.8, -D * 0.32); g.add(gauge);
  // оролтууд: ӨХ (3) ба НХ (4)
  const hv = [], lv = [];
  [-1, 0, 1].forEach((i) => { const b = bushing(X, o.hvH || 1.0, 0.07); b.position.set(i * W * 0.28, H + 0.29, -D * 0.05); g.add(b); hv.push(b); });
  [-1.5, -0.5, 0.5, 1.5].forEach((i) => { const b = bushing(X, 0.42, 0.06, "#7a4d33"); b.position.set(i * W * 0.17, H + 0.29, D * 0.34); g.add(b); lv.push(b); });
  // салаа сэлгэгч (ПБВ) ба паспорт
  const tap = new T.Group(); tap.position.set(-W * 0.38, H + 0.29, D * 0.08); g.add(tap);
  tap.add(X.cyl(0.12, 0.12, 0.12, "#374151", { seg: 16 })); const hnd = X.box(0.32, 0.05, 0.06, "#facc15"); hnd.position.y = 0.14; tap.add(hnd);
  const np = X.text(o.plate || "ТМ-1000/6", { w: 0.9, size: 44, color: "#0f172a", bg: "#e5e7eb" }); np.position.set(0, 0.25 + H * 0.72, D / 2 + 0.012); g.add(np);
  // дотоод: соронзон хүрээ (3 мөч) ба ороомгууд
  const inner = new T.Group(); inner.position.y = 0.3; g.add(inner);
  const coreM = X.mat("#7c8590", { m: 0.6, r: 0.45 }), lw = 0.2, ch = H * 0.82;
  [-1, 0, 1].forEach((i) => { const leg = X.box(lw, ch, lw, coreM); leg.position.set(i * W * 0.3, 0.05, 0); inner.add(leg);
    const lvW = X.cyl(lw * 0.95, lw * 0.95, ch * 0.62, "#b45309", { m: 0.6, r: 0.35, seg: 24 }); lvW.position.set(i * W * 0.3, 0.05 + ch * 0.19, 0); inner.add(lvW);
    const hvW = X.cyl(lw * 1.45, lw * 1.45, ch * 0.66, own(X, "#d97706", { m: 0.55, r: 0.35, op: 0.75 }), { seg: 24, open: true }); hvW.position.set(i * W * 0.3, 0.05 + ch * 0.17, 0); inner.add(hvW); });
  [0.0, ch - 0.02].forEach((y) => { const yk = X.box(W * 0.6 + lw, lw, lw, coreM); yk.position.set(0, y + 0.05 - (y ? 0 : 0.0), 0); inner.add(yk); });
  inner.visible = false;
  return { g, tank, tankM, inner, hv, lv, radiators, tap, W, H, D, topY: H + 0.29 };
}
// гадна хашаа (тулгуур + 2 хөндлөвч)
function fence(X, x0, z0, x1, z1, o = {}) {
  const g = new T.Group(), n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / (o.step || 1.4))), h = o.h || 1.4, cm = X.mat(o.c || "#f59e0b", { r: 0.5 });
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n), p = X.cyl(0.035, 0.04, h, cm, { seg: 8 }); p.position.set(x, 0, z); g.add(p); }
  [h * 0.55, h * 0.95].forEach((y) => { const r = X.cyl(0.02, 0.02, 1, cm, { seg: 8 }); seg(r, x0, y, z0, x1, y, z1); g.add(r); });
  return g;
}
// гүйдлийн «импульс» (зам дагуу хөдлөх бөмбөлгүүд): {mesh, set(on, speed), tick(dt)} — нэг InstancedMesh
function pulses(X, pts, n = 24, r = 0.07, hex = "#fde047") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), basic(X, { c: hex, op: 0.95, add: true }), n);
  im.renderOrder = 5; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1, lim = tot;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1, upTo) { on = o; sp = s; lim = upTo != null ? clamp(upTo, 0, 1) * tot : tot; },
    tick(dt) { if (!on) { if (P._v) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; P._v = false; } return; }
      P._v = true; ph = (ph + dt * sp) % 1;
      for (let i = 0; i < n; i++) { const d = ((i / n + ph) % 1) * tot; if (d > lim) m4.makeScale(0, 0, 0); else { const p = at(d); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); } im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } return P;
}
const fmtT = (s) => { s = Math.max(0, s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = Math.floor(s) % 60; return `${String(h % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(q).padStart(2, "0")}`; };
const fmtMs = (s) => fmtT(s) + "." + String(Math.floor((((s % 1) + 1) % 1) * 1000)).padStart(3, "0");
const pick = (o, k, d) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : d);
// DIN рейл (35 мм), урт w — x тэнхлэгийн дагуу
function dinRail(X, w) { const g = new T.Group(); const r = X.box(w, 0.075, 0.08, "#b8bec6", { m: 0.85, r: 0.3 }); g.add(r); return g; }
// товчлуур (IEC 60073: ногоон — асаах, улаан — зогсоох): {g, press(b)}
function pbtn(X, hex, o = {}) {
  const g = new T.Group(), r = o.r || 0.1, base = X.cyl(r * 1.45, r * 1.45, 0.06, "#1f2937", { seg: 20 }); base.rotation.x = Math.PI / 2; g.add(base);
  const cap = X.cyl(r, r, 0.08, own(X, hex, { r: 0.35, e: hex, ei: 0.05 }), { seg: 20 }); cap.rotation.x = Math.PI / 2; cap.position.z = 0.06; g.add(cap);
  if (o.mush) { const m = X.sphere(r * 1.5, own(X, hex, { r: 0.35 }), { seg: 18 }); m.scale.z = 0.5; m.position.z = 0.16; g.add(m); }
  return { g, cap, press(b) { cap.position.z = b ? 0.02 : 0.06; cap.material.emissiveIntensity = b ? 0.9 : 0.05; } };
}
// контактор (IEC 60947-4-1, AC-3): {g, set(on)} — якорийн заагч дотогшоо орж, шошго гэрэлтэнэ
function contactor(X, name, o = {}) {
  const g = new T.Group(), w = o.w || 0.5, h = o.h || 0.72, d = 0.5;
  g.add(X.rbox(w, h, d, 0.03, o.c || "#e5e7eb", { r: 0.55 }));
  const top = X.box(w * 0.9, 0.05, 0.12, "#9ca3af", { m: 0.6 }); top.position.set(0, h, 0.1); g.add(top);
  for (let i = 0; i < 3; i++) { const s = X.cyl(0.035, 0.035, 0.03, "#d1d5db", { m: 0.8, seg: 10 }); s.position.set((i - 1) * w * 0.3, h - 0.02, d / 2 - 0.08); g.add(s); const s2 = s.clone(); s2.position.y = 0.02; g.add(s2); }
  const ind = X.box(w * 0.3, 0.12, 0.06, "#111827"); ind.position.set(0, h * 0.52, d / 2 - 0.01); g.add(ind);
  const fl = own(X, "#64748b", { e: "#22c55e", ei: 0 }), flag = new T.Mesh(new T.BoxGeometry(w * 0.26, 0.08, 0.02), fl); flag.position.set(0, h * 0.52 + 0.06, d / 2 + 0.04); g.add(flag);
  const t = X.text(name, { w: w * 0.7, size: 48, color: "#0f172a" }); t.position.set(0, h * 0.25, d / 2 + 0.006); g.add(t);
  let st = null;
  return { g, set(on) { if (st === on) return; st = on; ind.position.z = d / 2 - (on ? 0.04 : 0.01); fl.emissiveIntensity = on ? 1.4 : 0; fl.color.copy(X.col(on ? "#22c55e" : "#64748b")); } };
}
// модуль автомат (MCB, 18 мм/туйл): {g, lever, set(on)}
function mcbModel(X, poles = 1, o = {}) {
  const g = new T.Group(), w = 0.18 * poles, h = o.h || 0.9, d = 0.68;
  g.add(X.rbox(w, h, d, 0.02, o.c || "#f8fafc", { r: 0.5 }));
  const face = X.box(w * 0.98, h * 0.42, 0.06, "#e5e7eb"); face.position.set(0, h * 0.29, d / 2); g.add(face);
  const lever = new T.Group(); lever.position.set(0, h * 0.5, d / 2 + 0.02); g.add(lever);
  const lm = X.box(w * 0.8, 0.1, 0.2, o.lc || "#1f2937"); lm.position.set(0, -0.05, 0.08); lever.add(lm);
  const win = own(X, "#dc2626", { e: "#dc2626", ei: 0.3 }), wm = new T.Mesh(new T.BoxGeometry(w * 0.3, 0.06, 0.01), win); wm.position.set(0, h * 0.78, d / 2 + 0.005); g.add(wm);
  if (o.label) { const t = X.text(o.label, { w: Math.min(w * 0.95, 0.4), size: 44, color: "#0f172a" }); t.position.set(0, h * 0.2, d / 2 + 0.032); g.add(t); }
  let st = null;
  return { g, lever, w, h, d, set(on) { if (st === on) return; st = on; lever.rotation.x = on ? -0.55 : 0.55; win.color.copy(X.col(on ? "#dc2626" : "#16a34a")); win.emissive.copy(X.col(on ? "#dc2626" : "#16a34a")); } };
}
// оч / нумын гэрэл: {g, hit(дэлгэрэлт), tick(dt)}
function spark(X, r = 0.25, hex = "#fde68a") {
  const m = basic(X, { c: hex, op: 0, add: true }), g = new T.Mesh(new T.SphereGeometry(r, 16, 12), m); g.visible = false; let e = 0;
  return { g, hit(v = 1) { e = Math.max(e, v); }, tick(dt) { e = Math.max(0, e - dt * 2.5); g.visible = e > 0.01; m.opacity = clamp(e, 0, 1); g.scale.setScalar(0.6 + e * 0.8); } };
}
// цахилгаан дамжуулах шугамын тулгуур (энгийн торон): өндөр h
function pylon(X, h = 2.2, hex = "#9aa3ad") {
  const g = new T.Group(), m = X.mat(hex, { m: 0.6, r: 0.4 });
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { const r = rod(X, 0.018, m); seg(r, a * 0.22, 0, b * 0.22, a * 0.05, h, b * 0.05); g.add(r); });
  [0.55, 0.78].forEach((f) => { const c = X.box(1.0 - f * 0.4, 0.035, 0.05, m); c.position.y = h * f; g.add(c); });
  return g;
}
// радикс-2 FFT (re, im массив — өөрчилнө)
function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -TAU / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const u = i + k, v = u + len / 2, tr = re[v] * cr - im[v] * ci, ti = re[v] * ci + im[v] * cr; re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } }
}
const cpol = (m, deg) => [m * Math.cos(deg * Math.PI / 180), m * Math.sin(deg * Math.PI / 180)], carg = (a) => Math.atan2(a[1], a[0]) * 180 / Math.PI, cscale = (a, k) => [a[0] * k, a[1] * k];
const A120 = cpol(1, 120), A240 = cpol(1, 240);

const ME = {};

/* ======================= mctl — хөдөлгүүрийн удирдлагын схем ======================= */
ME.mctl = (X) => {
  // 7.5 кВт, 400 В Δ, 4 туйлт хөдөлгүүрийн Y-эквивалент орлуулах схем (фазын 230 В)
  const M = { R1: 0.6, R2: 0.7, X1: 1.3, X2: 1.5, Xm: 40, p: 2, U: 230, J: 0.12, P: 7500 }, WS = TAU * 50 / M.p;
  function zin(s) { const sf = Math.abs(s) < 1e-4 ? 1e-4 * (s < 0 ? -1 : 1) : s, Z2 = C(M.R2 / sf, M.X2), Zm = C(0, M.Xm), Z = cadd(C(M.R1, M.X1), cpar(Z2, Zm)); return { Z, kr: cabs(Zm) / cabs(cadd(Zm, Z2)), sf }; }
  function motor(s, Uph, ph1) {
    if (Uph <= 0) return { I: 0, T: 0 };
    if (ph1) { const a = zin(s), b = zin(2 - s), Is = Uph / cabs(cadd(a.Z, b.Z)); return { I: SQ3 * Is, T: 3 / WS * Is * Is * M.R2 * (a.kr * a.kr / a.sf - b.kr * b.kr / b.sf) }; }
    const a = zin(s), I = Uph / cabs(a.Z), Ir = I * a.kr; return { I, T: 3 * Ir * Ir * M.R2 / a.sf / WS };
  }
  const RT = (() => { let lo = 1e-4, hi = 0.2; const Tn = M.P / (1450 * TAU / 60); for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; motor(m, M.U).T < Tn ? (lo = m) : (hi = m); } const r = motor(lo, M.U), st = motor(1, M.U); let Tk = 0; for (let s = 0.01; s < 1; s += 0.005) Tk = Math.max(Tk, motor(s, M.U).T); return { sN: lo, In: r.I, Tn: r.T, Ist: st.I, Tst: st.T, Tk, nN: (1 - lo) * 1500 }; })();
  const SCH = { dol: "Шууд асаалт (DOL)", rev: "Урвуу эргэлт (KM1/KM2)", yd: "Од–гурвалжин (KM1, KM3-Y, KM2-Δ, KT)", soft: "Зөөлөн асаагч + шунт контактор" };
  const WIRES = { ol: "KK 95–96 (дулааны релейн NC) удирдлагын хэлхээнд цуваа", seal: "KM1 13–14 ‖ SB2 — өөрийгөө барих контакт", il: "Цахилгаан блоклол: эсрэг контакторын NC (21–22) ороомгийн хэлхээнд", ml: "Механик блоклол (KM1–KM2 хооронд)", phs: "KM2-ын хүчний хэлхээнд L1 ↔ L3 сэлгэсэн", byp: "Шунт контактор KM2 (налуу дуусахад TOR реле)" };
  const NEED = { dol: ["ol", "seal"], rev: ["ol", "seal", "il", "ml", "phs"], yd: ["ol", "seal", "il"], soft: ["ol", "seal", "byp"] };
  const R = rng(4711), gB = gate(8);
  let W = { ol: true, seal: false, il: false, ml: false, phs: true, byp: true };
  const st = { b: { start: false, stop: false, rev: false }, km: { KM1: false, KM2: false, KM3: false, KT: false }, pw: { KM1: false, KM2: false, KM3: false }, ar: { KM1: false, KM2: false, KM3: false }, dl: { KM1: 0, KM2: 0, KM3: 0 }, arc: { KM1: 0, KM2: 0, KM3: 0 }, kt: 0, w: 0, I: 0, T: 0, U: 0, dir: 1, th: 0, thW: 0, olTrip: false, qf: true, burn: false, sc: false, u: 0, tr: null, t: 0, weldOn: false, msg: "" };
  let dirty = true, uiBox = null;

  /* ---- 3D: удирдлагын шүүгээний арын хавтан, товчлуурын пост, хөдөлгүүр, сэнс ---- */
  const plate = X.box(6.6, 3.6, 0.1, "#c9ced6", { r: 0.7 }); X.add(plate, -3.4, 0.2, -2.6); X.tag(plate, "Удирдлагын шүүгээний монтажийн хавтан (IP54), DIN-рейл, кабелийн суваг");
  [1.0, 2.5].forEach((y) => { const r = dinRail(X, 6.2); r.position.set(-3.4, y, -2.5); X.g.add(r); const du = X.box(6.2, 0.22, 0.25, "#9ca3af"); du.position.set(-3.4, y + 0.95, -2.43); X.g.add(du); });
  const qf = mcbModel(X, 3, { label: "QF 16A", c: "#e5e7eb", h: 0.95 }); qf.g.position.set(-6.0, 2.05, -2.5); X.g.add(qf.g); X.tag(qf.g, "QF — хөдөлгүүр хамгаалах автомат (MPCB): соронзон салгагч ≈ 12·I_тохир. — БЗ-аас хамгаална");
  const KMx = { KM1: contactor(X, "KM1"), KM2: contactor(X, "KM2"), KM3: contactor(X, "KM3") };
  KMx.KM1.g.position.set(-4.9, 1.95, -2.47); KMx.KM2.g.position.set(-4.0, 1.95, -2.47); KMx.KM3.g.position.set(-3.1, 1.95, -2.47);
  Object.entries(KMx).forEach(([k, c]) => { X.g.add(c.g); X.tag(c.g, k + " — контактор AC-3, 18 А, ороомог 230 В AC (татах ≈ 20 мс, суллах ≈ 15 мс)"); });
  const mlk = X.box(0.4, 0.08, 0.1, "#f59e0b"); mlk.position.set(-4.45, 2.3, -2.2); X.g.add(mlk); X.tag(mlk, "Механик блоклолын хөшүүрэг (KM1 ↔ KM2)");
  const kk = new T.Group(); kk.position.set(-4.9, 0.55, -2.47); X.g.add(kk); kk.add(X.rbox(0.5, 0.42, 0.5, 0.03, "#d1d5db")); const kkD = X.cyl(0.08, 0.08, 0.05, "#2563eb", { seg: 16 }); kkD.rotation.x = Math.PI / 2; kkD.position.set(0, 0.25, 0.26); kk.add(kkD);
  const kkL = lamp(X, "#f97316", 0.05); kkL.g.position.set(0.15, 0.1, 0.25); kk.add(kkL.g); X.tag(kk, "KK — дулааны (биметалл) реле, анги 10/20/30 (IEC 60947-4-1), 95–96 NC, 97–98 NO, тохируулга I_r");
  const kt = X.device({ w: 0.36, h: 0.72, d: 0.5, color: "#e5e7eb", screen: { w: 0.28, h: 0.16, y: 0.55, bg: "#04110c", px: 120 } }); kt.g.position.set(-2.3, 1.95, -2.47); X.g.add(kt.g); X.tag(kt.g, "KT — хугацааны реле (on-delay), од → гурвалжин сэлгэлт");
  const ss = X.device({ w: 0.7, h: 0.95, d: 0.5, color: "#1f2937", screen: { w: 0.5, h: 0.2, y: 0.7, bg: "#04110c", px: 160 } }); ss.g.position.set(-1.3, 1.85, -2.47); X.g.add(ss.g); X.tag(ss.g, "Зөөлөн асаагч (2 фазын тиристор удирдлага): U-ийн налуу, гүйдлийн хязгаар, TOR реле");
  const term = X.box(2.2, 0.3, 0.3, "#94a3b8"); term.position.set(-3.0, 0.5, -2.45); X.g.add(term); X.tag(term, "XT — клеммийн эгнээ (U1 V1 W1 · W2 U2 V2)");
  const scA = spark(X, 0.3, "#fde68a"); scA.g.position.set(-4.45, 2.4, -2.1); X.g.add(scA.g);
  // товчлуурын пост
  const post = new T.Group(); post.position.set(-6.0, 0, 1.3); post.rotation.y = 0.45; X.g.add(post);
  const pb = X.rbox(0.7, 1.6, 0.4, 0.05, "#facc15", { r: 0.5 }); pb.position.y = 0.9; post.add(pb); const ped = X.cyl(0.06, 0.06, 0.9, "#475569", { seg: 10 }); post.add(ped);
  const SB = { stop: pbtn(X, "#dc2626"), start: pbtn(X, "#16a34a"), rev: pbtn(X, "#111827") }; [["stop", 2.2], ["start", 1.8], ["rev", 1.4]].forEach(([k, y]) => { SB[k].g.position.set(0, y, 0.21); post.add(SB[k].g); });
  const HL1 = lamp(X, "#22c55e", 0.07), HL2 = lamp(X, "#ef4444", 0.07); HL1.g.position.set(-0.18, 1.05, 0.21); HL2.g.position.set(0.18, 1.05, 0.21); post.add(HL1.g, HL2.g);
  X.tag(pb, "Товчлуурын пост: SB1 «STOP» (улаан, NC), SB2 «ПУСК» (ногоон, NO), SB3 «УРВУУ» (хар, NO), HL1 ажиллаж байна, HL2 гэмтэл");
  // хөдөлгүүр + сэнс
  const bed = X.box(3.4, 0.2, 1.4, "#3a4450", { m: 0.4 }); X.add(bed, 3.8, 0, 1.4);
  const bodyM = own(X, "#2f6f9f", { r: 0.45, m: 0.35, e: "#ff3b1f", ei: 0 }), MB = motorBody(X, 0.5, 1.3, bodyM, { shaftL: 0.6, shaftR: 0.06 }); X.add(MB.g, 3.2, 0.2, 1.4); X.tag(MB.g, `Асинхрон хөдөлгүүр 7.5 кВт, 400 В Δ, Iн ≈ ${nf(RT.In, 1)} А, nн ≈ ${nf(RT.nN, 0)} эрг/мин, I_ст/Iн ≈ ${nf(RT.Ist / RT.In, 1)}`);
  const AY = 0.2 + MB.axisY, fan = new T.Group(); fan.position.set(4.5, AY, 1.4); X.g.add(fan);
  for (let i = 0; i < 6; i++) { const h = new T.Group(); h.rotation.x = i / 6 * TAU; const bl = X.box(0.05, 0.52, 0.2, "#94a3b8", { m: 0.6 }); bl.position.y = 0.1; bl.rotation.y = 0.35; h.add(bl); fan.add(h); }
  const hub = X.cyl(0.12, 0.12, 0.2, "#475569", { seg: 16 }); hub.rotation.z = Math.PI / 2; fan.add(hub);
  const shroud = X.cyl(0.72, 0.72, 0.3, own(X, "#64748b", { op: 0.35, side: true }), { open: true, seg: 32 }); shroud.rotation.z = Math.PI / 2; shroud.position.set(4.5, AY, 1.4); X.g.add(shroud); X.tag(shroud, "Ачаалал: сэнс (T ∝ n²) эсвэл конвейер (T = const)");
  const cab = [-0.12, 0, 0.12].map((dz, i) => X.tube([[-3.6 + i * 0.12, 0.35, -2.35], [-3.4 + i * 0.12, 0.08, -1.6], [1.5, 0.08, 0.2 + dz], [3.15, 0.3, 1.4 + dz], [3.2, 1.12, 1.4 + dz]], 0.03, ["#8b5a2b", "#111827", "#6b7280"][i]));
  cab.forEach((c) => X.g.add(c));
  const pul = pulses(X, [[-3.6, 0.35, -2.3], [-3.4, 0.12, -1.6], [1.5, 0.12, 0.2], [3.15, 0.34, 1.4], [3.2, 1.12, 1.4]], 18, 0.05); X.g.add(pul.mesh);
  const bd = board(X, 5.0, 3.0, { px: 1100, y: 0.5, legs: true }); X.add(bd.g, 2.9, 0.0, -2.3, -0.1); X.tag(bd.g, "Самбар: удирдлагын хэлхээ (шууд төлөвтэй) ба дулааны релейн хугацаа–гүйдлийн шинж");
  const lbM = X.label("", [3.2, AY + 0.95, 1.4]), lbP = X.label("", [-3.6, 3.15, -2.4]);

  /* ---- удирдлагын логик (PLC-ийн скан шиг: өмнөх төлвийн контактыг ашиглана) ---- */
  const sch = () => X.p.sch;
  const olC = () => !W.ol || !st.olTrip, stopC = () => !st.b.stop;
  function rungs() {
    const k = st.ar, s = sch(), il = W.il, seal = W.seal, rs = [];
    const head = [{ t: "NC", n: "SB1", on: stopC() }].concat(W.ol ? [{ t: "NC", n: "KK", on: !st.olTrip }] : []);
    const st1 = seal ? { par: [[{ t: "NO", n: "SB2", on: st.b.start }], [{ t: "NO", n: "KM1", on: k.KM1 }]] } : { t: "NO", n: "SB2", on: st.b.start };
    if (s === "rev") {
      const st2 = seal ? { par: [[{ t: "NO", n: "SB3", on: st.b.rev }], [{ t: "NO", n: "KM2", on: k.KM2 }]] } : { t: "NO", n: "SB3", on: st.b.rev };
      rs.push({ el: head.concat([st1], il ? [{ t: "NC", n: "KM2", on: !k.KM2 }] : []), coil: "KM1" }, { el: head.concat([st2], il ? [{ t: "NC", n: "KM1", on: !k.KM1 }] : []), coil: "KM2" });
    } else rs.push({ el: head.concat([st1]), coil: "KM1" });
    if (s === "yd") {
      rs.push({ el: [{ t: "NO", n: "KM1", on: k.KM1 }], coil: "KT" });
      rs.push({ el: [{ t: "NO", n: "KM1", on: k.KM1 }, { t: "NC", n: "KT", on: !(st.kt >= +X.p.kt) }].concat(il ? [{ t: "NC", n: "KM2", on: !k.KM2 }] : []), coil: "KM3" });
      rs.push({ el: [{ t: "NO", n: "KM1", on: k.KM1 }, { t: "NO", n: "KT", on: st.kt >= +X.p.kt }].concat(il ? [{ t: "NC", n: "KM3", on: !k.KM3 }] : []), coil: "KM2" });
    }
    if (s === "soft" && W.byp) rs.push({ el: [{ t: "NO", n: "KM1", on: k.KM1 }, { t: "NO", n: "TOR", on: st.u >= 0.999 }], coil: "KM2" });
    return rs;
  }
  const evalEl = (e) => e.par ? e.par.some((br) => br.every(evalEl)) : e.on;
  // контактор: ороомог → якорь (татах 20 мс, суллах 15 мс), нээгдэх үед нум ≈ 10 мс гүйдэл дамжуулна
  function scan(h) {
    const nx = {}; for (const r of rungs()) nx[r.coil] = (nx[r.coil] || false) || r.el.every(evalEl);
    for (const k of ["KM1", "KM2", "KM3", "KT"]) st.km[k] = !!nx[k];
    const a = st.ar;
    for (const k of ["KM1", "KM2", "KM3"]) {
      const c = st.km[k];
      if (c !== a[k]) { st.dl[k] += h; if (st.dl[k] >= (c ? 0.02 : 0.015)) { const o = k === "KM1" ? "KM2" : k === "KM2" ? "KM1" : null;
        if (!(c && sch() === "rev" && W.ml && o && a[o])) { a[k] = c; st.dl[k] = 0; if (!c) st.arc[k] = 0.01; } } } else st.dl[k] = 0;
      if (st.arc[k] > 0) st.arc[k] -= h;
    }
    if (X.p.flt === "weld" && a.KM1) st.weldOn = true;
    const on = (k) => st.qf && (a[k] || (st.arc[k] > 0 && st.I > 0.5) || (k === "KM1" && X.p.flt === "weld" && st.weldOn));
    st.pw.KM1 = on("KM1"); st.pw.KM2 = on("KM2"); st.pw.KM3 = on("KM3");
  }
  function shortCircuit(why) {
    if (!st.qf) return; st.qf = false; st.sc = true; scA.hit(1.2); X.note("БОГИНО ЗАЛГАА: " + why + " — QF соронзон салгагчаар таслав (I_бз ≈ 3–5 кА)", true);
    X.row([SCH[sch()].split(" (")[0], "БЗ", "—", "—", "—", why]); X.result(`<b>Аваар:</b> ${why}. Хоёр контактор зэрэг залгагдахад сүлжээний хоёр фаз шууд холбогдож богино залгаа үүснэ — <b>цахилгаан ба механик блоклол</b> заавал.`); dirty = true;
  }
  function power() {
    const s = sch(), pw = st.pw, uk = X.p.flt === "ulv" ? 0.85 : 1, ph1 = X.p.flt === "ph";
    if (!st.qf) return { U: 0, dir: st.dir, ph1 };
    if (s === "rev") { if (pw.KM1 && pw.KM2) { shortCircuit(W.phs ? "KM1 ба KM2 зэрэг залгагдсан (L1–L3)" : "KM1 ба KM2 зэрэг"); return { U: 0, dir: st.dir, ph1 }; }
      if (pw.KM1) return { U: M.U * uk, dir: 1, ph1 }; if (pw.KM2) return { U: M.U * uk, dir: W.phs ? -1 : 1, ph1 }; return { U: 0, dir: st.dir, ph1 }; }
    if (s === "yd") { if (pw.KM2 && pw.KM3) { shortCircuit("KM3 (од) ба KM2 (гурвалжин) зэрэг — блоклолгүй сэлгэлт"); return { U: 0, dir: 1, ph1 }; }
      if (pw.KM1 && pw.KM3) return { U: M.U * uk / SQ3, dir: 1, ph1, Y: true }; if (pw.KM1 && pw.KM2) return { U: M.U * uk, dir: 1, ph1, D: true }; return { U: 0, dir: 1, ph1 }; }
    if (s === "soft") { if (!pw.KM1) return { U: 0, dir: 1, ph1 }; return { U: M.U * uk * (pw.KM2 ? 1 : st.u), dir: 1, ph1 }; }
    return { U: pw.KM1 ? M.U * uk : 0, dir: 1, ph1 };
  }
  const TLoad = (w) => { const tl = +X.p.TL / 100 * RT.Tn, wn = (1 - RT.sN) * WS; return X.p.ld === "fan" ? tl * (w / wn) ** 2 * Math.sign(w) : tl * Math.sign(w); };

  function drawBoard() {
    const c = bd.scr.ctx, Wd = bd.scr.W, H = bd.scr.H; c.fillStyle = "#ffffff"; c.fillRect(0, 0, Wd, H);
    txt(c, "Удирдлагын хэлхээ — " + SCH[sch()], 18, 28, { f: F(26, 800) }); txt(c, "~230 В", 18, 54, { f: F(15, 700), c: "#64748b" });
    const rs = rungs(), x0 = 40, x1 = 600, y0 = 84, dy = Math.min(120, (H - 300) / Math.max(1, rs.length));
    c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0 - 10); c.lineTo(x0, y0 + dy * (rs.length - 0.4)); c.moveTo(x1, y0 - 10); c.lineTo(x1, y0 + dy * (rs.length - 0.4)); c.stroke();
    const drawEl = (e, x, y) => {
      const col = e.on ? "#16a34a" : "#94a3b8"; c.strokeStyle = col; c.lineWidth = 3;
      if (e.t === "coil") { c.beginPath(); c.arc(x + 30, y, 16, 0, TAU); c.stroke(); txt(c, e.n, x + 30, y - 28, { f: F(18, 800), a: "center", c: e.on ? "#16a34a" : "#334155" }); return 60; }
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20, y); c.moveTo(x + 20, y - 14); c.lineTo(x + 20, y + 14); c.moveTo(x + 40, y - 14); c.lineTo(x + 40, y + 14); c.moveTo(x + 40, y); c.lineTo(x + 60, y); if (e.t === "NC") { c.moveTo(x + 16, y + 14); c.lineTo(x + 44, y - 14); } c.stroke();
      txt(c, e.n, x + 30, y - 26, { f: F(18, 800), a: "center", c: e.on ? "#16a34a" : "#334155" }); return 60;
    };
    rs.forEach((r, i) => { const y = y0 + i * dy; let x = x0 + 10; c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 10, y); c.stroke();
      for (const e of r.el) { if (e.par) { const w = Math.max(...e.par.map((b) => b.length)) * 64; e.par.forEach((b, j) => { let xx = x; const yy = y + j * 34; b.forEach((q) => { xx += drawEl(q, xx, yy) + 4; }); }); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x - 2, y + 34); c.moveTo(x + w - 2, y); c.lineTo(x + w - 2, y + 34); c.stroke(); x += w + 4; } else x += drawEl(e, x, y) + 4; }
      c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x1 - 70, y); c.stroke(); drawEl({ t: "coil", n: r.coil, on: st.km[r.coil] }, x1 - 70, y); c.beginPath(); c.moveTo(x1 - 10, y); c.lineTo(x1, y); c.stroke(); });
    // хүчний хэлхээний төлөв
    const yb = H - 230; txt(c, "Хүчний хэлхээ:", 20, yb, { f: F(17, 800) });
    let xx = 170; [["QF", st.qf], ["KM1", st.pw.KM1], ["KM2", st.pw.KM2], ["KM3", st.pw.KM3]].forEach(([n, on]) => { xx += chip(c, n + (on ? " ●" : " ○"), xx, yb, on ? "#16a34a" : "#94a3b8", "#fff", 16) + 8; });
    if (X.p.flt === "weld" && st.weldOn) chip(c, "KM1 гагнагдсан!", xx, yb, "#dc2626", "#fff", 16);
    txt(c, st.msg || "", 20, yb + 34, { f: F(16, 700), c: "#b45309" });
    // дулааны реле: t(I/Ir)
    const cls = +X.p.cls, curve = (k0) => { const out = []; for (let k = 1.2; k <= 10; k *= 1.06) { const tau = 27 * k0, t = -tau * Math.log(1 - 1.3225 / (k * k)); out.push([k, t]); } return out; };
    const kNow = st.I / Math.max(1, +X.p.Ir);
    gplot(c, 640, 60, Wd - 650, H - 120, [{ pts: curve(10), c: cls === 10 ? "#2563eb" : "#bfdbfe" }, { pts: curve(20), c: cls === 20 ? "#2563eb" : "#bfdbfe" }, { pts: curve(30), c: cls === 30 ? "#2563eb" : "#bfdbfe" }, { pts: [[7.2, cls * 0.4], [7.2, cls]], c: "#16a34a", w: 6 }],
      { logx: true, logy: true, xr: [1, 10], yr: [1, 10000], xt: [1, 2, 5, 10], yt: [1, 10, 100, 1000, 10000], xl: "I / I_r", yl: "t сэлгэх, с", fs: 18, lines: kNow > 1.05 ? [{ x: Math.min(9.9, kNow), n: "одоо", c: "#e11d48" }] : [] });
    txt(c, `KK анги ${cls}: 7.2·I_r → ${cls === 10 ? "4–10" : cls === 20 ? "6–20" : "9–30"} с`, 700, 50, { f: F(16, 800), c: "#1d4ed8" });
    const thp = clamp(st.th / 1.3225, 0, 1.2); c.fillStyle = "#e2e8f0"; c.fillRect(20, H - 150, 580, 26); c.fillStyle = thp >= 1 ? "#dc2626" : thp > 0.7 ? "#f59e0b" : "#22c55e"; c.fillRect(20, H - 150, 580 * Math.min(1, thp), 26);
    txt(c, `Биметаллын дулааны төлөв θ = ${nf(thp * 100, 0)} % (100 % → 95–96 нээгдэнэ)`, 24, H - 163, { f: F(15, 700) });
    const tw = clamp(st.thW / 1.6, 0, 1); c.fillStyle = "#e2e8f0"; c.fillRect(20, H - 90, 580, 26); c.fillStyle = tw > 0.9 ? "#dc2626" : "#f97316"; c.fillRect(20, H - 90, 580 * tw, 26);
    txt(c, `Ороомгийн халалт (F анги) ${nf(tw * 100, 0)} %${st.burn ? " — ОРООМОГ ШАТСАН" : ""}`, 24, H - 103, { f: F(15, 700), c: st.burn ? "#dc2626" : "#0f172a" });
  }
  function startTrace() { st.tr = { t: 0, pk: 0, tk: 0, pts: [], done: false, sch: sch() }; X.plotClear(); }
  function finishTrace(note) {
    const tr = st.tr; if (!tr || tr.done) return; tr.done = true;
    X.row([SCH[tr.sch].split(" (")[0], nf(tr.pk / RT.In, 2), nf(tr.tk / RT.Tn, 2), nf(tr.t, 2), nf(st.I, 1), note]); X.step(5);
  }
  function check() {
    const need = NEED[sch()], bad = need.filter((k) => !W[k]), extra = (sch() !== "rev" && W.ml ? ["ml"] : []);
    const ir = +X.p.Ir, irOK = Math.abs(ir - RT.In) / RT.In < 0.08;
    const L = need.map((k) => `<li>${W[k] ? "✅" : "❌"} ${WIRES[k]}</li>`).join("") + `<li>${irOK ? "✅" : "❌"} KK тохируулга I_r = ${nf(ir, 1)} А (хөдөлгүүрийн Iн ≈ ${nf(RT.In, 1)} А)</li>` + (sch() === "yd" ? `<li>${+X.p.kt >= 3 && +X.p.kt <= 12 ? "✅" : "⚠️"} KT = ${X.p.kt} с (n ≈ 0.8–0.9·n_s хүрэх хугацаа)</li>` : "") + (extra.length ? `<li>ℹ️ Механик блоклол энэ схемд шаардлагагүй</li>` : "");
    X.result(`<b>Схемийн шалгалт (${SCH[sch()]}):</b><ul style="margin:4px 0 0 16px;padding:0">${L}</ul>${!bad.length && irOK ? "<b style='color:#16a34a'>Схем зөв угсрагдсан — функциональ туршилтаа хийнэ.</b>" : "<b style='color:#dc2626'>Алдаатай холболтыг засна.</b>"}`);
    X.step(2); if (!bad.length && irOK) X.step(3);
  }
  function renderUI() {
    const keys = sch() === "rev" ? ["ol", "seal", "il", "ml", "phs"] : sch() === "yd" ? ["ol", "seal", "il"] : sch() === "soft" ? ["ol", "seal", "byp"] : ["ol", "seal"];
    uiBox = X.ui(`<section class="lab-tblsec"><h4>Утас холбох (угсралт) — ${esc(SCH[sch()])}</h4>${keys.map((k) => `<label style="display:flex;gap:6px;align-items:flex-start;font-size:12.5px;margin:3px 0"><input type="checkbox" data-w="${k}" ${W[k] ? "checked" : ""}><span>${esc(WIRES[k])}</span></label>`).join("")}</section>`);
    uiBox.querySelectorAll("[data-w]").forEach((el) => el.addEventListener("change", () => { W[el.dataset.w] = el.checked; X.step(1); dirty = true; X.sync(); }));
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

  const I = {
    title: "Хөдөлгүүрийн автомат удирдлага: контактор, дулааны реле, автомат — шууд, урвуу, од–гурвалжин, зөөлөн асаагчийн схем угсрах, шалгах",
    goal: "Асинхрон хөдөлгүүрийн <b>релейн-контакторын удирдлагын схем</b>ийг (шууд, урвуу, од–гурвалжин, зөөлөн асаагч) утсаар угсарч, <b>өөрийгөө барих контакт, блоклол, дулааны реле</b>-ийн үүргийг функциональ туршилтаар батлах; асаалтын гүйдэл, моментыг схем тус бүрээр хэмжиж харьцуулах; фаз тасрах, блоклолгүй урвуу (БЗ), гагнагдсан контакт, гацсан роторын гэмтлийг оношлох.",
    kit: ["Асинхрон хөдөлгүүр 7.5 кВт 400 В Δ + сэнс/конвейерийн ачаалал", "QF — хөдөлгүүр хамгаалах автомат (MPCB) 16 А", "KM1–KM3 контактор AC-3 18 А, механик блоклол", "KK дулааны реле 12–18 А, анги 10/20/30", "KT хугацааны реле (on-delay)", "Зөөлөн асаагч 7.5 кВт (шунт контактортой)", "Товчлуурын пост SB1–SB3, дохионы гэрэл HL1, HL2", "Гүйдлийн хавчаар, тахометр, осциллограф"],
    theory: "<p><b>Өөрийгөө барих:</b> KM1 ороомгийн хэлхээнд SB2 (NO)-той зэрэгцээ KM1 13–14 туслах контакт — товчийг суллахад ороомог өөрөө тэжээгдэнэ; SB1 (NC) ба KK 95–96 (NC) цуваа — зогсоох ба хамгаалалтын тасралт. Хүчдэл тасраад сэргэхэд хөдөлгүүр өөрөө асахгүй (тэг хүчдэлийн хамгаалалт).</p>" +
      "<p><b>Урвуу:</b> KM2 хоёр фазыг сэлгэнэ (L1 ↔ L3). KM1 ба KM2 зэрэг залгагдвал фаз хоорондын БЗ → <b>цахилгаан блоклол</b> (эсрэг контакторын NC 21–22) + <b>механик блоклол</b>.</p>" +
      "<p><b>Од–гурвалжин:</b> U<sub>ф,Y</sub> = U<sub>л</sub>/√3 → I<sub>ст,Y</sub> = I<sub>ст,Δ</sub>/3, T<sub>ст,Y</sub> = T<sub>ст,Δ</sub>/3; KT-ийн хугацаанд (n ≈ 0.8–0.9·n<sub>s</sub>) KM3 → KM2 сэлгэнэ, KM2–KM3 харилцан блоклолтой. Хэт эрт сэлгэвэл гүйдлийн 2-р оргил.</p>" +
      "<p><b>Зөөлөн асаагч:</b> тиристорын фазын удирдлагаар U = U₀ → Uн налуу; T ∝ U², I ∝ U; гүйдлийн хязгаар 2.5–4·Iн; налуу дуусахад шунт контактор.</p>" +
      "<p><b>Дулааны реле</b> (IEC 60947-4-1): 1.05·I<sub>r</sub>-д 2 ц ажиллахгүй, 1.2·I<sub>r</sub>-д 2 ц дотор ажиллана; 7.2·I<sub>r</sub>-д анги 10A: 2–10 с, 10: 4–10 с, 20: 6–20 с, 30: 9–30 с. Загвар: dθ/dt = ((I/I<sub>r</sub>)² − θ)/τ, θ ≥ 1.15² үед салгана → t = −τ·ln(1 − 1.32/k²). Хүнд асаалттай (их инерц) ачаалалд анги 20/30.</p>" +
      "<p><b>Момент:</b> T = 3·I₂′²·R₂′/(s·ω<sub>s</sub>); фаз тасрах үед шууд ба урвуу дарааллын схем цуваа: I₁ = I₂ = U<sub>ф</sub>/|Z(s) + Z(2 − s)|, шугамын гүйдэл √3·I₁, зогссон хөдөлгүүрт T = 0 — асахгүй, гүйдэл их.</p>",
    safety: "Угсралтыг зөвхөн хүчдэлгүй үед (QF унтраах, цоожлох, хүчдэл байхгүйг шалгах); удирдлагын хэлхээ 230 В — тусгаарлагдсан багаж; эргэх сэнсний хаалт; блоклолгүй урвуу схемийг бодит стенд дээр хэзээ ч бүү туршина (энд зөвхөн симуляц).",
    steps: ["Схемийн төрлийг сонгож хүчний ба удирдлагын хэлхээг судлах", "Утсыг холбох (X.ui самбар): KK, өөрийгөө барих, блоклол", "«Схем шалгах» — холболт ба KK-ийн тохируулгыг шалгах", "START-ыг дарж суллах — өөрийгөө барих контактын үйлчлэл; STOP", "Асаалтын I(t), T(t)-г бүртгэж схемүүдийг харьцуулах", "Гэмтэл оруулж (фаз тасрах, гацалт, гагнагдсан контакт) хамгаалалтын ажиллагааг ажиглах", "Блоклолгүй урвуу / од–гурвалжинд юу болохыг тайлбарлах"],
    params: [
      { k: "sch", n: "Схем", opts: Object.entries(SCH), v: "dol" },
      { k: "Ir", n: "KK тохируулга I_r", u: "А", min: 10, max: 18, step: 0.1, v: 15.0 },
      { k: "cls", n: "KK анги (IEC 60947-4-1)", opts: [[10, "10 — хөнгөн асаалт"], [20, "20 — хүнд асаалт"], [30, "30 — маш хүнд"]], v: 10 },
      { k: "kt", n: "KT хугацаа / зөөлөн налуу", u: "с", min: 0.5, max: 15, step: 0.5, v: 4 },
      { k: "ld", n: "Ачааллын төрөл", opts: [["fan", "Сэнс (T ∝ n²)"], ["conv", "Конвейер (T = const)"]], v: "fan" },
      { k: "TL", n: "Ачаалал (нэрлэсэн цэгт)", u: "% Tн", min: 0, max: 150, step: 5, v: 90 },
      { k: "flt", n: "Гэмтэл", opts: [["none", "Байхгүй"], ["ph", "L3 гал хамгаалагч тасарсан"], ["jam", "Механик гацалт (ротор түгжигдсэн)"], ["weld", "KM1-ийн контакт гагнагдана"], ["ulv", "Сүлжээний хүчдэл 85 %"]], v: "none" },
    ],
    actions: [{ k: "start", n: "SB2 ПУСК (дарж байх)", icon: "play", pri: true, hold: true }, { k: "stop", n: "SB1 STOP", icon: "stop", hold: true }, { k: "rev", n: "SB3 УРВУУ", icon: "shuffle", hold: true }, { k: "check", n: "Схем шалгах", icon: "check" }, { k: "rst", n: "KK / QF сэргээх", icon: "reset" }],
    chart: { x: "t, с", y: "о.н. (I/Iн, T/Tн, n/n_s)", type: "line", series: [{ n: "I / Iн", c: "#e11d48" }, { n: "T / Tн", c: "#2563eb" }, { n: "n / n_s", c: "#16a34a" }], yr: [-2, 8] },
    cols: ["Схем", "I_max / Iн", "T_max / Tн", "t_асаалт, с", "I_тогт, А", "Тэмдэглэл"],
    view: { pos: [-0.5, 5.6, 12.4], target: [-0.5, 1.5, -0.6] },
    reset() {
      Object.assign(st, { w: 0, I: 0, T: 0, U: 0, dir: 1, th: 0, thW: 0, olTrip: false, qf: true, burn: false, sc: false, u: 0, kt: 0, tr: null, t: 0, weldOn: false, msg: "" });
      st.b = { start: false, stop: false, rev: false }; st.km = { KM1: false, KM2: false, KM3: false, KT: false }; st.pw = { KM1: false, KM2: false, KM3: false }; st.ar = { KM1: false, KM2: false, KM3: false }; st.dl = { KM1: 0, KM2: 0, KM3: 0 }; st.arc = { KM1: 0, KM2: 0, KM3: 0 };
      X.result(null); X.plotClear(); renderUI(); I.onParam("sch", X.p.sch); dirty = true;
    },
    onParam(k, v) {
      if (k === "sch") { KMx.KM2.g.visible = v !== "dol"; KMx.KM3.g.visible = v === "yd"; kt.g.visible = v === "yd"; ss.g.visible = v === "soft"; mlk.visible = v === "rev" && W.ml; SB.rev.g.visible = v === "rev"; renderUI(); st.km.KM1 = st.km.KM2 = st.km.KM3 = false; X.step(0); }
      if (k === "flt") { st.weldOn = false; if (v === "ph") X.note("L3 тасарлаа: зогссон хөдөлгүүр асахгүй (T_ст = 0), ажиллаж байвал гүйдэл ×1.7–2", true); }
      if (k === "Ir" && Math.abs(+v - RT.In) / RT.In > 0.15) X.note(+v > RT.In ? "I_r хэт их — хэт ачааллаас хамгаалахгүй" : "I_r хэт бага — хэвийн ажиллагаанд тасарна", true);
      dirty = true;
    },
    onAction(k, down) {
      if (k === "start" || k === "stop" || k === "rev") { if (k === "rev" && sch() !== "rev") { if (down) X.note("SB3 зөвхөн урвуу схемд", true); return; } st.b[k] = !!down; SB[k].press(!!down); if (down && k === "start") X.step(4); return; }
      if (down === false) return;
      if (k === "check") check();
      else if (k === "rst") {
        if (st.burn) { X.note("Ороомог шатсан — хөдөлгүүрийг солих шаардлагатай (Reset хийхэд сэргэнэ)"); }
        if (st.olTrip && st.th > 0.9) { X.note(`Биметалл хөрөөгүй байна (θ = ${nf(st.th / 1.3225 * 100, 0)} %) — хүлээнэ`, true); return; }
        st.olTrip = false; st.qf = true; st.sc = false; st.burn = false; st.thW = Math.min(st.thW, 0.5); st.weldOn = false; st.msg = ""; X.note("KK ба QF сэргээгдлээ"); dirty = true;
      }
    },
    tick(dt) {
      const nsub = Math.max(1, Math.ceil(dt / 0.002)), h = dt / nsub; let pw = null, pk = 0;
      for (let i = 0; i < nsub; i++) {
        if (sch() === "yd" && st.km.KT) st.kt += h; else st.kt = 0;
        scan(h); pw = power();
        if (sch() === "soft") { if (st.pw.KM1) { const lim = st.I > 3.5 * RT.In; st.u = Math.min(1, Math.max(0.35, st.u) + (lim ? 0 : h * 0.65 / Math.max(0.5, +X.p.kt))); } else st.u = 0; }
        const ws = pw.dir * WS, s = ws !== 0 ? (ws - st.w) / ws : 1, burnt = st.burn;
        const m = burnt ? { I: 0, T: 0 } : motor(s, pw.U, pw.ph1);
        st.I = m.I; st.T = m.T * pw.dir; st.U = pw.U; st.dir = pw.dir; pk = Math.max(pk, m.I);
        if (X.p.flt === "jam") st.w = 0;
        else { const tl = TLoad(st.w); if (Math.abs(st.w) < 0.3 && X.p.ld === "conv" && Math.abs(st.T) <= +X.p.TL / 100 * RT.Tn) st.w = 0; else st.w += h * (st.T - tl - 0.3 * Math.sign(st.w)) / M.J; if (pw.U === 0 && Math.abs(st.w) < 0.3) st.w = 0; }
        const k2 = (st.I / Math.max(1, +X.p.Ir)) ** 2, tau = 27 * +X.p.cls; st.th += h * (k2 - st.th) / tau;
        st.thW += h * ((st.I / RT.In) ** 2 - st.thW) / 300;
        if (W.ol && !st.olTrip && st.th >= 1.3225) { st.olTrip = true; st.msg = "KK ажиллав (95–96 нээгдэв)"; X.note(`Дулааны реле KK ажиллав: I = ${nf(st.I, 1)} А = ${nf(st.I / +X.p.Ir, 2)}·I_r`, true); finishTrace("KK тасалсан"); dirty = true; }
        if (!st.burn && st.thW > 1.6) { st.burn = true; st.msg = "Ороомог хэт халж шатсан (KK холбогдоогүй/буруу тохируулсан)"; X.note("Хөдөлгүүрийн ороомог шатлаа — дулааны хамгаалалт ажиллаагүй!", true); X.row([SCH[sch()].split(" (")[0], "—", "—", "—", "—", "Ороомог шатсан"]); dirty = true; }
        if (st.I > 12 * 16) shortCircuit("гүйдэл QF-ийн соронзон тохируулгаас их");
      }
      st.t += dt;
      // асаалтын бүртгэл
      const on = st.U > 0;
      if (on && !st.wasOn && Math.abs(st.w) < 0.25 * WS) startTrace();
      if (!on && st.tr && !st.tr.done && st.tr.t > 0.05) finishTrace("зогсоосон / тасарсан");
      st.wasOn = on;
      if (st.tr && !st.tr.done) { const tr = st.tr; tr.t += dt; tr.pk = Math.max(tr.pk, pk); tr.tk = Math.max(tr.tk, Math.abs(st.T));
        if (tr.pts.length < 500) { X.plot(0, tr.t, st.I / RT.In); X.plot(1, tr.t, st.T / RT.Tn); X.plot(2, tr.t, st.w / WS); tr.pts.push(1); }
        const sNow = 1 - Math.abs(st.w) / WS; if (tr.t > 0.3 && sNow < 0.1 && (sch() !== "yd" || st.pw.KM2) && (sch() !== "soft" || st.u >= 0.999)) finishTrace(X.p.flt !== "none" ? "гэмтэлтэй" : "хэвийн");
        if (tr.t > 25) finishTrace("асаж чадсангүй"); }
      if (st.km.KM1 === false && st.b.stop && X.p.flt === "weld" && st.weldOn && Math.abs(st.w) > 1) st.msg = "STOP дарсан ч KM1-ийн хүчний контакт гагнагдсан — хөдөлгүүр зогсохгүй! QF-ээр тасална";
      // 3D
      KMx.KM1.set(st.pw.KM1); KMx.KM2.set(st.pw.KM2); KMx.KM3.set(st.pw.KM3); kkL.set(st.olTrip); qf.set(st.qf); mlk.visible = sch() === "rev" && W.ml;
      HL1.set(st.U > 0); HL2.set(st.olTrip || !st.qf || st.burn);
      const ang = st.w * dt * 0.06; MB.shaft.rotation.x += ang; fan.rotation.x += ang;
      bodyM.emissiveIntensity = clamp((st.thW - 0.8) / 1.2, 0, 0.6);
      pul.set(st.U > 0 && st.I > 0.5, clamp(st.I / RT.In, 0.2, 4) * 0.35); pul.tick(dt); scA.tick(dt);
      if (gB(dt) || dirty) {
        dirty = false; bd.scr.set(() => drawBoard());
        kt.scr.set([sch() === "yd" ? `${nf(Math.min(st.kt, +X.p.kt), 1)}/${X.p.kt} с` : "—"]); ss.scr.set([sch() === "soft" ? (st.pw.KM2 ? "BYPASS" : `U ${nf(st.u * 100, 0)}%`) : "—"]);
        setL(lbM, st.burn ? "Ороомог шатсан" : `${nf(st.I, 1)} А · ${nf(Math.abs(st.w) * 60 / TAU, 0)} эрг/мин${st.dir < 0 && Math.abs(st.w) > 1 ? " (урвуу)" : ""}`);
        setL(lbP, !st.qf ? "QF ТАСАРСАН" : st.olTrip ? "KK ажилласан" : st.U > 0 ? (sch() === "yd" ? (st.pw.KM3 ? "Од (Y)" : "Гурвалжин (Δ)") : "Ажиллаж байна") : "Бэлэн");
      }
    },
    read() {
      const n = st.w * 60 / TAU, s = 1 - Math.abs(st.w) / WS;
      return [["Схем", SCH[sch()].split(" (")[0]], ["Контакторууд", ["KM1", "KM2", "KM3"].filter((k) => st.pw[k]).join(", ") || "бүгд нээлттэй"], ["U_фаз (Y-экв.)", nf(st.U, 0), "В"], ["I шугам", nf(st.I, 1), "А"], ["I / Iн", nf(st.I / RT.In, 2)],
        ["T", nf(st.T, 1), "Н·м"], ["n / s", `${nf(n, 0)} эрг/мин / ${nf(s * 100, 1)} %`], ["KK θ", nf(st.th / 1.3225 * 100, 0), "%"], ["KK / QF", `${st.olTrip ? "АЖИЛЛАСАН" : "хэвийн"} / ${st.qf ? "асаалттай" : "ТАСАРСАН"}`],
        ["Ороомгийн халалт", nf(st.thW / 1.6 * 100, 0), "%"], ["KT", sch() === "yd" ? `${nf(Math.min(st.kt, +X.p.kt), 1)} / ${X.p.kt} с` : "—"], ["Нэрлэсэн Iн / Tн", `${nf(RT.In, 1)} А / ${nf(RT.Tn, 1)} Н·м`], ["I_ст/Iн · T_ст/Tн (Δ)", `${nf(RT.Ist / RT.In, 2)} · ${nf(RT.Tst / RT.Tn, 2)}`]];
    },
    busy: () => st.U > 0 || Math.abs(st.w) > 0.5,
    snap: () => ({ W, w: st.w, th: st.th, thW: st.thW, olTrip: st.olTrip, qf: st.qf, burn: st.burn, km: st.km }),
    load(s) { if (!s) return; if (s.W) W = Object.assign({}, W, s.W); st.w = +s.w || 0; st.th = +s.th || 0; st.thW = +s.thW || 0; st.olTrip = !!s.olTrip; st.qf = s.qf !== false; st.burn = !!s.burn; if (s.km) st.km = Object.assign({}, st.km, s.km); renderUI(); dirty = true; },
  };
  shadow(MB.g);
  return I;
};

/* ======================= vfd — давтамж хувиргагч ======================= */
ME.vfd = (X) => {
  const M = { R1: 0.6, R2: 0.7, X1: 1.3, X2: 1.5, Xm: 40, p: 2, U: 230, Jm: 0.035 };
  const LD = { pump: { n: "Төвөөс зугтах насос (T ∝ n²)", J: 0.06, quad: true, k: 0.95 }, fan: { n: "Их инерцтэй сэнс (T ∝ n², J = 1.2 кг·м²)", J: 1.2, quad: true, k: 0.9 }, conv: { n: "Конвейер (T = const 100 %)", J: 0.4, quad: false, k: 1.0 }, heavy: { n: "Хүнд асаалттай конвейер (150 %)", J: 0.6, quad: false, k: 1.5 } };
  const CHK = [["none", "Дроссельгүй"], ["ac", "AC дроссель 3 %"], ["dc", "DC дроссель"]];
  const HARM = { none: [0.72, 0.48, 0.09, 0.065, 0.045, 0.035], ac: [0.36, 0.17, 0.075, 0.05, 0.03, 0.025], dc: [0.32, 0.12, 0.07, 0.055, 0.03, 0.025] };
  const Cdc = 1.1e-3, Idr = 16.5, UD0 = 560;
  function op(s, f, Uph, E) {
    const kf = Math.max(0.02, f / 50), sf = Math.abs(s) < 1e-4 ? 1e-4 * (s < 0 ? -1 : 1) : s, Z2 = C(M.R2 / sf, M.X2 * kf), Zm = C(0, M.Xm * kf), Z1 = C(M.R1, M.X1 * kf), ws = TAU * Math.max(0.05, f) / M.p;
    let I1, I2, U;
    if (E != null) { I2 = cdiv(C(E, 0), Z2); I1 = cadd(I2, cdiv(C(E, 0), Zm)); U = cadd(C(E, 0), cmul(I1, Z1)); }
    else { I1 = cdiv(C(Uph, 0), cadd(Z1, cpar(Z2, Zm))); const Em = cmul(I1, cpar(Z2, Zm)); I2 = cdiv(Em, Z2); U = C(Uph, 0); }
    const i2 = cabs(I2), T = 3 * i2 * i2 * M.R2 / sf / ws, P1 = 3 * (U[0] * I1[0] + U[1] * I1[1]);
    return { I: cabs(I1), T, P1, U: cabs(U) };
  }
  const RT = (() => { const Tn = 7500 / (1450 * TAU / 60); let lo = 1e-4, hi = 0.2; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; op(m, 50, M.U).T < Tn ? (lo = m) : (hi = m); } const r = op(lo, 50, M.U); return { sN: lo, In: r.I, Tn: r.T, En: 215 }; })();
  const R = rng(9137), gB = gate(6), gK = gate(5);
  const st = { run: false, f: 0, fs: 0, w: 0, E: 0.5 * Cdc * 540 * 540, Udc: 540, I: 0, T: 0, U: 0, P1: 0, Pb: 0, brk: false, ol: 0, flt: "", shock: 0, tr: [], t: 0, chk: "none", hist: [] };
  let dirty = true, lastF = "";
  const ld = () => LD[X.p.load] || LD.pump, J = () => M.Jm + ld().J;
  const TL = (w) => { const L = ld(), wn = (1 - RT.sN) * TAU * 50 / M.p, x = Math.abs(w) / wn; let t = L.quad ? L.k * RT.Tn * x * x : L.k * RT.Tn * (Math.abs(w) < 0.5 ? 1.0 : 1); t += 0.01 * RT.Tn; if (st.shock > 0) t += 1.6 * RT.Tn; return t * Math.sign(w || 1); };
  const umax = () => st.Udc * 0.7071 / SQ3 * 1.04;
  const Rb = () => X.p.brk === "r100" ? 100 : X.p.brk === "r47" ? 47 : 0;
  const Rdc = () => st.chk === "none" ? 1.2 : st.chk === "ac" ? 2.0 : 1.8;

  /* ---- 3D: давтамж хувиргагчийн шүүгээ (нээлттэй хаалга), дроссель, тоормосны резистор, хөдөлгүүр + насос/сэнс ---- */
  const cab = cabinet(X, 2.4, 3.2, 1.0, "#d4d9df", { doors: 1 }); X.add(cab, -5.2, 0, -2.2); cab.children.forEach((m, i) => { if (i === 0) { m.material = own(X, "#d4d9df", { op: 0.25, r: 0.6 }); m.castShadow = false; } });
  X.tag(cab, "Давтамж хувиргагчийн шүүгээ (IP54) — урд хаалгыг ил тод харуулав");
  const plate = X.box(2.2, 3.0, 0.05, "#e5e7eb"); X.add(plate, -5.2, 0.1, -2.62);
  const mod = (w, h, c, x, y, name) => { const b = X.rbox(w, h, 0.25, 0.02, c, { r: 0.5 }); X.add(b, x, y, -2.5); X.tag(b, name); return b; };
  mod(0.9, 0.45, "#1f2937", -5.6, 2.45, "Шулуутгагч: 6 импульсийн диодын гүүр — U_dc ≈ 1.35·U_л ≈ 540 В");
  const capM = own(X, "#1d4ed8", { r: 0.35, e: "#60a5fa", ei: 0 }), caps = [];
  for (let i = 0; i < 4; i++) { const c = X.cyl(0.13, 0.13, 0.55, capM, { seg: 18 }); X.add(c, -5.75 + i * 0.32, 1.65, -2.42); caps.push(c); X.tag(c, "DC холбоосын электролит конденсатор 4 × 2200 мкФ/400 В (цуваа–зэрэгцээ → 1100 мкФ, 800 В)"); }
  const igbt = mod(1.1, 0.4, "#111827", -5.4, 0.95, "IGBT инвертер (6 ключ + чөлөөт диод), SPWM/SVPWM, 4–8 кГц");
  const gLeds = []; for (let i = 0; i < 6; i++) { const l = lamp(X, "#38bdf8", 0.035); l.g.position.set(-5.85 + i * 0.18, 1.2, -2.36); X.g.add(l.g); gLeds.push(l); }
  const chp = mod(0.5, 0.35, "#7c2d12", -4.45, 1.0, "Тоормосны чоппер (IGBT + диод): U_dc > 720 В үед резисторыг залгана");
  const fanH = new T.Group(); fanH.position.set(-4.4, 2.5, -2.4); X.g.add(fanH); for (let i = 0; i < 5; i++) { const b = X.box(0.04, 0.22, 0.06, "#64748b"); b.rotation.z = i / 5 * TAU; b.geometry.translate(0, 0.02, 0); fanH.add(b); }
  const kp = X.screen(0.62, 0.36, { px: 260, bg: "#06140e", fg: "#7dffb2" }); kp.mesh.position.set(-5.2, 0.45, -2.38); X.g.add(kp.mesh); X.tag(kp.mesh, "Удирдлагын самбар (keypad): RUN/STOP, P-цэс, алдааны код");
  const chk = new T.Group(); chk.position.set(-3.4, 0, -2.0); X.g.add(chk); chk.add(X.box(0.9, 0.12, 0.5, "#475569"));
  for (let i = 0; i < 3; i++) { const core = X.box(0.12, 0.8, 0.3, "#6b7280", { m: 0.5 }); core.position.set(-0.3 + i * 0.3, 0.12, 0); chk.add(core); const coil = X.cyl(0.13, 0.13, 0.5, "#b45309", { m: 0.6, seg: 18 }); coil.position.set(-0.3 + i * 0.3, 0.25, 0); chk.add(coil); }
  const yoke = X.box(0.85, 0.1, 0.3, "#6b7280", { m: 0.5 }); yoke.position.y = 0.92; chk.add(yoke); X.tag(chk, "Сүлжээний (AC) дроссель 3 % — оролтын гүйдлийн гармоникийг бууруулна");
  const rbM = own(X, "#9ca3af", { m: 0.6, r: 0.4, e: "#ff4d1a", ei: 0 }), rb = new T.Group(); rb.position.set(-2.4, 1.7, -2.5); X.g.add(rb);
  const rbb = X.box(0.9, 0.3, 0.3, rbM); rb.add(rbb); for (let i = 0; i < 7; i++) { const f = X.box(0.03, 0.42, 0.36, rbM); f.position.set(-0.4 + i * 0.13, -0.06, 0); rb.add(f); }
  X.tag(rb, "Тоормосны резистор (P_ср ≈ 1.5 кВт, P_оргил = U_dc²/R_b)");
  const bed = X.box(4.4, 0.2, 1.4, "#3a4450", { m: 0.4 }); X.add(bed, 0.9, 0, 0.9);
  const MB = motorBody(X, 0.5, 1.3, "#2f6f9f", { shaftL: 0.6, shaftR: 0.06 }); X.add(MB.g, -0.2, 0.2, 0.9); X.tag(MB.g, `Асинхрон хөдөлгүүр 7.5 кВт, Iн ≈ ${nf(RT.In, 1)} А, nн ≈ 1450 эрг/мин`);
  const AY = 0.2 + MB.axisY;
  const cpl = X.cyl(0.17, 0.17, 0.25, "#f59e0b", { seg: 18 }); cpl.rotation.z = Math.PI / 2; X.add(cpl, 0.85, AY, 0.9);
  const pump = new T.Group(); pump.position.set(1.8, AY, 0.9); X.g.add(pump);
  const vol = X.cyl(0.62, 0.62, 0.45, "#b91c1c", { seg: 32, m: 0.3 }); vol.rotation.z = Math.PI / 2; vol.position.x = -0.2; pump.add(vol);
  const outP = X.cyl(0.16, 0.16, 1.2, "#b91c1c", { seg: 16 }); outP.position.set(0, 0.35, 0); pump.add(outP);
  const inP = X.cyl(0.18, 0.18, 0.9, "#94a3b8", { seg: 16, m: 0.6 }); inP.rotation.z = Math.PI / 2; inP.position.set(0.25, 0, 0); pump.add(inP);
  const imp = new T.Group(); imp.position.x = -0.2; pump.add(imp); for (let i = 0; i < 6; i++) { const b = X.box(0.04, 0.5, 0.12, "#e5e7eb", { m: 0.6 }); b.rotation.x = i / 6 * TAU; imp.add(b); }
  const vlv = X.cyl(0.24, 0.24, 0.12, "#111827", { seg: 20 }); vlv.position.set(1.8, AY + 1.05, 0.9); X.g.add(vlv); X.tag(vlv, "Хаалт (дроссель) хавхлага — уламжлалт урсгалын удирдлага");
  X.tag(pump, "Ажлын машин: насос (сэнс) — ойртолтын хууль Q ∝ n, H ∝ n², P ∝ n³");
  const fanW = new T.Group(); fanW.position.set(1.8, AY, 0.9); X.g.add(fanW); for (let i = 0; i < 8; i++) { const h = new T.Group(); h.rotation.x = i / 8 * TAU; const b = X.box(0.05, 0.7, 0.3, "#94a3b8", { m: 0.5 }); b.position.y = 0.12; b.rotation.y = 0.4; h.add(b); fanW.add(h); }
  const fanR = X.cyl(0.95, 0.95, 0.45, own(X, "#475569", { op: 0.3, side: true }), { open: true, seg: 36 }); fanR.rotation.z = Math.PI / 2; fanR.position.set(1.8, AY, 0.9); X.g.add(fanR);
  const cbl = X.tube([[-5.2, 0.2, -1.7], [-4.0, 0.08, -0.6], [-1.5, 0.08, 0.6], [-0.25, 0.4, 0.9], [-0.2, 1.12, 0.9]], 0.05, "#f97316"); X.g.add(cbl);
  const pul = pulses(X, [[-5.2, 0.22, -1.7], [-4.0, 0.13, -0.6], [-1.5, 0.13, 0.6], [-0.25, 0.45, 0.9], [-0.2, 1.12, 0.9]], 18, 0.06); X.g.add(pul.mesh);
  const bd = board(X, 5.2, 3.1, { px: 1150, y: 0.45 }); X.add(bd.g, 3.4, 0, -2.4, -0.12); X.tag(bd.g, "Самбар: хүчний бүтэц, тренд (f, n, I, U_dc), гармоникийн спектр, P-цэс");
  const lbM = X.label("", [0.3, AY + 1.0, 0.9]), lbD = X.label("", [-5.2, 3.5, -2.2]);

  /* ---- насосны ойртолтын хууль: насосны муруй H = 1.25·n² − 0.25·Q², систем H = h_s + (1 − h_s)·Q² ---- */
  const HS = 0.2, etaP = (q, n) => 0.8 * Math.max(0.2, 1 - (q / Math.max(n, 0.05) - 1) ** 2);
  function pumpP(q, how) {
    if (how === "thr") { const H = 1.25 - 0.25 * q * q; return q * H / etaP(q, 1) / (1 / etaP(1, 1)); }
    const n = Math.sqrt((HS + (1 - HS) * q * q + 0.25 * q * q) / 1.25), H = HS + (1 - HS) * q * q; return { n, P: q * H / etaP(q, n) / (1 / etaP(1, 1)) / 0.97 };
  }
  function pumpChart() {
    const thr = [], vfd = [], cube = []; for (let q = 0.3; q <= 1.001; q += 0.05) { thr.push([q * 100, pumpP(q, "thr") * 100]); vfd.push([q * 100, pumpP(q).P * 100]); cube.push([q * 100, q ** 3 * 100]); }
    X.plotSet(0, thr); X.plotSet(1, vfd); X.plotSet(2, cube);
  }
  function pumpRows() {
    let eT = 0, eV = 0; const prof = [[1.0, 0.1], [0.9, 0.2], [0.8, 0.3], [0.7, 0.25], [0.6, 0.15]];
    for (const [q, h] of prof) { const pt = pumpP(q, "thr") * 7.5, v = pumpP(q), pv = v.P * 7.5; eT += pt * h * 8000; eV += pv * h * 8000;
      X.row(["Насос", nf(v.n * 50, 1), nf(v.n * 1450, 0), "—", "—", "—", nf(pv, 2), `Q = ${q * 100} % (${h * 100} % цаг): хавхлага ${nf(pt, 2)} кВт → VFD ${nf(pv, 2)} кВт`]); }
    X.result(`<b>Насосны хэмнэлт</b> (h_s = ${HS * 100} % статик даралт, 8000 ц/жил): хавхлагаар ${nf(eT / 1000, 1)} МВт·ц, давтамжаар ${nf(eV / 1000, 1)} МВт·ц → <b>${nf((1 - eV / eT) * 100, 0)} % хэмнэлт</b> (${nf((eT - eV) / 1000, 1)} МВт·ц/жил). Статик даралт их байх тусам P ∝ n³-аас холдож хэмнэлт буурна.`);
    X.step(6);
  }
  function trip(code, why) { if (st.flt) return; const f0 = st.f; st.flt = code; st.run = false; st.f = 0; X.act("run", { n: "RUN", on: false }); X.note(`Алдаа ${code}: ${why}`, true); X.row([X.p.ctrl, nf(f0, 1), nf(st.w * 30 / Math.PI, 0), nf(st.I, 1), nf(st.T, 1), nf(st.Udc, 0), nf(st.P1 / 1000, 2), "АЛДАА " + code + ": " + why]); dirty = true; }
  function drawBoard() {
    const c = bd.scr.ctx, Wd = bd.scr.W, H = bd.scr.H;
    txt(c, "Давтамж хувиргагч: шулуутгагч → DC холбоос → IGBT инвертер", 18, 28, { f: F(24, 800) });
    // бүтцийн схем
    const bx = (x, y, w, h, t, col, sub) => { rr(c, x, y, w, h, 10); c.fillStyle = col; c.fill(); txt(c, t, x + w / 2, y + h / 2 - (sub ? 11 : 0), { f: F(17, 800), a: "center", c: "#fff" }); if (sub) txt(c, sub, x + w / 2, y + h / 2 + 13, { f: F(15, 700), a: "center", c: "#fff" }); };
    const y0 = 58; bx(14, y0, 140, 70, "Сүлжээ", "#475569", "3×400 В 50 Гц"); bx(170, y0, 120, 70, "Дроссель", st.chk === "none" ? "#cbd5e1" : "#b45309", CHK.find((q) => q[0] === st.chk)[1].replace("Дроссельгүй", "байхгүй"));
    bx(306, y0, 130, 70, "Шулуутгагч", "#1f2937", "6 диод"); const ud = clamp((st.Udc - 400) / 450, 0, 1); bx(452, y0, 150, 70, "DC холбоос", st.Udc > 760 ? "#dc2626" : "#1d4ed8", `U_dc ${nf(st.Udc, 0)} В`);
    bx(618, y0, 130, 70, "Чоппер+R_b", Rb() ? (st.brk ? "#ea580c" : "#7c2d12") : "#cbd5e1", Rb() ? `${Rb()} Ом` : "байхгүй"); bx(764, y0, 140, 70, "IGBT инвертер", "#111827", `${nf(st.f, 1)} Гц`); bx(920, y0, 140, 70, "Хөдөлгүүр", "#2f6f9f", `${nf(st.w * 30 / Math.PI, 0)} эрг/мин`);
    c.fillStyle = "#e2e8f0"; c.fillRect(452, y0 + 76, 150, 10); c.fillStyle = st.Udc > 760 ? "#dc2626" : "#2563eb"; c.fillRect(452, y0 + 76, 150 * ud, 10);
    // тренд
    const tr = st.hist, t1 = tr.length ? tr[tr.length - 1][0] : 1, t0 = Math.max(0, t1 - 30);
    gplot(c, 10, 160, 560, 230, [{ pts: tr.map((p) => [p[0], p[1]]), c: "#94a3b8", dash: [6, 4] }, { pts: tr.map((p) => [p[0], p[2]]), c: "#2563eb" }, { pts: tr.map((p) => [p[0], p[3]]), c: "#16a34a" }], { xr: [t0, Math.max(t0 + 5, t1)], yr: [0, 60], xl: "t, с (f_даалгавар, f_гаралт, n·p/60)", yl: "Гц", fs: 15 });
    gplot(c, 580, 160, 280, 230, [{ pts: tr.map((p) => [p[0], p[4]]), c: "#e11d48" }], { xr: [t0, Math.max(t0 + 5, t1)], yr: [0, Math.max(30, 2.6 * Idr)], xl: "I, А", yl: "", fs: 15, lines: [{ y: 1.5 * RT.In, n: "хязгаар 150 %", c: "#f59e0b" }, { y: 2.5 * Idr, n: "OC", c: "#dc2626" }] });
    gplot(c, 870, 160, 280, 230, [{ pts: tr.map((p) => [p[0], p[5]]), c: "#7c3aed" }], { xr: [t0, Math.max(t0 + 5, t1)], yr: [450, 850], xl: "U_dc, В", yl: "", fs: 15, lines: [{ y: 720, n: "чоппер", c: "#ea580c" }, { y: 800, n: "OV", c: "#dc2626" }] });
    // гармоник
    const hm = HARM[st.chk], kl = clamp(Math.abs(st.P1) / 8300, 0.15, 1), sc = Math.pow(kl, -0.35), hv = hm.map((v) => v * sc), thd = Math.sqrt(hv.reduce((a, v) => a + v * v, 0));
    const gx = 20, gy = 430, gw = 520, gh = H - gy - 40; txt(c, `Оролтын гүйдлийн гармоник (THDi ≈ ${nf(thd * 100, 0)} %, PF ≈ ${nf(0.97 / Math.sqrt(1 + thd * thd), 2)})`, gx, gy - 12, { f: F(17, 800) });
    c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.strokeRect(gx, gy, gw, gh); ["1", "5", "7", "11", "13", "17", "19"].forEach((n, i) => { const v = i ? hv[i - 1] : 1, bh = gh * 0.85 * clamp(v, 0, 1), x = gx + 20 + i * 70; c.fillStyle = i ? "#e11d48" : "#2563eb"; c.fillRect(x, gy + gh - bh - 22, 40, bh); txt(c, n, x + 20, gy + gh - 10, { f: F(15, 700), a: "center" }); txt(c, nf(v * 100, 0) + "%", x + 20, gy + gh - bh - 34, { f: F(14, 700), a: "center", c: "#334155" }); });
    // P-цэс
    const px = 580; txt(c, "P-цэс (параметрийн жагсаалт)", px, gy - 12, { f: F(17, 800) }); rr(c, px, gy, Wd - px - 14, gh, 8); c.fillStyle = "#0b1220"; c.fill();
    const ctrlN = { lin: "0 (U/f шугаман)", sq: "1 (U/f квадрат)", svc: "2 (SVC вектор)" }[X.p.ctrl];
    [["P0.00 Удирдлагын горим", ctrlN], ["P0.03 Давтамжийн даалгавар", nf(+X.p.fref, 1) + " Гц"], ["P0.10 / P0.11 Налуу", `${X.p.tacc} / ${X.p.tdec} с`], ["P1.05 Моментын буст", X.p.ctrl === "svc" ? "авто" : X.p.boost + " %"], ["P2.03 Хөдөлгүүрийн Iн", nf(RT.In, 1) + " А"], ["P5.20 Тоормос / Vdc-max", X.p.brk === "ovc" ? "Vdc-max хянагч" : Rb() ? Rb() + " Ом" : "идэвхгүй"], ["P6.01 Гүйдлийн хязгаар", "150 %"], ["P9.01 Сүүлийн алдаа", lastF || "—"]]
      .forEach(([k, v], i) => { const y = gy + 22 + i * (gh - 30) / 8; txt(c, k, px + 14, y, { f: FM(15), c: "#7dffb2" }); txt(c, v, Wd - 30, y, { f: FM(15), c: "#fde047", a: "right" }); });
  }
  const I = {
    title: "Давтамж хувиргагч: U/f ба мэдрэгчгүй вектор удирдлага, налуу, DC холбоос ба тоормосны резистор, насосны хэмнэлт, гармоник",
    goal: "Давтамж хувиргагчийн <b>хүчний бүтэц</b>ийг (шулуутгагч – DC холбоос – IGBT инвертер) судалж, <b>P-цэсийн параметр</b>ийг тохируулах; <b>U/f (шугаман/квадрат, буст)</b> ба <b>мэдрэгчгүй вектор</b> удирдлагын бага хурдны моментыг харьцуулах; хурдатгал/саатуулах хугацаа, <b>DC шингийн хүчдэлийн өсөлт</b>, тоормосны резистор, OC/OV/OL алдааг ажиглах; насосны <b>ойртолтын хууль</b>иар эрчим хүчний хэмнэлтийг тооцох; дросселийн гармоникт үзүүлэх нөлөөг харьцуулах.",
    kit: ["Давтамж хувиргагч 7.5 кВт, 3×400 В (U/f, SVC)", "Асинхрон хөдөлгүүр 7.5 кВт + насос / сэнс / конвейерийн ачаалал", "Сүлжээний AC дроссель 3 %, DC дроссель", "Тоормосны чоппер ба резистор 100 / 47 Ом", "Чадлын анализатор (THDi, PF), осциллограф, гүйдлийн хавчаар", "Тахометр, моментын мэдрэгч"],
    theory: "<p><b>Бүтэц:</b> 6 импульсийн шулуутгагч U<sub>dc</sub> ≈ 1.35·U<sub>л</sub> ≈ 540 В; DC холбоосын конденсатор C (энерги W = C·U²/2); IGBT инвертер ШИМ-ээр U<sub>гар</sub> ≈ (0.61–0.71)·U<sub>dc</sub> (SPWM/SVPWM) — давтамж ба хүчдэлийг зэрэг удирдана.</p>" +
      "<p><b>U/f:</b> Φ ∝ U/f = const → T<sub>max</sub> тогтмол; бага давтамжид R₁-ийн уналт харьцангуй их тул урсгал сулрах → <b>буст</b> (IR-нөхөлт). Квадрат U/f (насос, сэнс): U ∝ f² — бага хурдад соронзлолын алдагдал бага. 50 Гц-ээс дээш U = const → урсгал сулрах, T<sub>max</sub> ∝ 1/f².</p>" +
      "<p><b>Мэдрэгчгүй вектор (SVC):</b> статорын гүйдлийг урсгал (I<sub>d</sub>) ба моментын (I<sub>q</sub>) бүрдүүлэгчид салгаж EMF/f-ийг тогтмол барина, гулсалтын нөхөлт → 1–3 Гц-д 150 % момент.</p>" +
      "<p><b>Саатуулалт:</b> f огцом буурахад s &lt; 0 → хөдөлгүүр генератор болж энерги DC холбоос руу буцна: C·U·dU/dt = −P<sub>рег</sub>; шулуутгагч буцааж дамжуулахгүй → U<sub>dc</sub> өсөж 800 В-д <b>OV</b>. Шийдэл: тоормосны чоппер (P = U²/R<sub>b</sub>), Vdc-max хянагч (налуу сунгах), рекуперацийн (AFE) хувиргагч.</p>" +
      "<p><b>Ойртолтын хууль:</b> Q ∝ n, H ∝ n², P ∝ n³ — урсгалыг хавхлагаар бус хурдаар бууруулбал 70–80 % урсгалд чадал 40–60 % буурна (статик даралт h<sub>s</sub> хэмнэлтийг бууруулна).</p>" +
      "<p><b>Гармоник:</b> 6 импульст h = 6k ± 1 (5, 7, 11, 13 …); дроссельгүй THDi ≈ 80–100 %, AC/DC дроссель 3–4 % → 35–45 %; IEEE 519 / IEC 61000-3-12. Бодит PF = cos φ₁/√(1 + THD²).</p>" +
      "<p><b>Хамгаалалт:</b> OC — агшин зуурын их гүйдэл (≈ 2.5·I<sub>н,хувирг</sub>), OV — U<sub>dc</sub> &gt; 800 В, OL — I²t (150 % 60 с), гүйдлийн хязгаар (stall prevention) налууг зогсооно.</p>",
    safety: "DC холбоосын конденсатор хүчдэлээ салгасны дараа 5–15 мин аюултай хүчдэл хадгална — U_dc < 50 В болохыг хэмжиж байж нээнэ; тоормосны резистор 200 °C+ халдаг; хөдөлгүүрийн кабель экрантай, газардуулга 360°; эргэх муфтын хаалт.",
    steps: ["Хүчний бүтэц (шулуутгагч, DC холбоос, инвертер) ба P-цэсийг судлах", "Хөдөлгүүрийн өгөгдөл, налуу, удирдлагын горимыг тохируулах (P0.xx)", "RUN: хурдатгалын үеийн гүйдэл ба гүйдлийн хязгаарын үйлчлэл", "Хүнд конвейерт 3–5 Гц: U/f (бустгүй/бусттай) ба SVC-ийн моментыг харьцуулах", "Их инерцтэй сэнсийг богино хугацаанд саатуулж U_dc-ийн өсөлт, OV, тоормосны резисторыг ажиглах", "Насосны хэмнэлтийг (ойртолтын хууль) тооцох", "Дроссель солиж оролтын THDi, PF-ийг харьцуулах"],
    params: [
      { k: "ctrl", n: "Удирдлагын горим (P0.00)", opts: [["lin", "U/f шугаман"], ["sq", "U/f квадрат"], ["svc", "Мэдрэгчгүй вектор (SVC)"]], v: "lin" },
      { k: "fref", n: "Давтамжийн даалгавар (P0.03)", u: "Гц", min: 0, max: 60, step: 0.5, v: 50 },
      { k: "tacc", n: "Хурдатгах хугацаа (P0.10)", u: "с", min: 0.5, max: 30, step: 0.5, v: 5 },
      { k: "tdec", n: "Саатуулах хугацаа (P0.11)", u: "с", min: 0.5, max: 30, step: 0.5, v: 5 },
      { k: "boost", n: "Моментын буст (P1.05)", u: "%", min: 0, max: 10, step: 0.5, v: 2 },
      { k: "load", n: "Ачаалал", opts: Object.entries(LD).map(([k, v]) => [k, v.n]), v: "pump" },
      { k: "brk", n: "Тоормос (P5.20)", opts: [["none", "Байхгүй"], ["ovc", "Vdc-max хянагч (налуу сунгах)"], ["r100", "Чоппер + R_b 100 Ом"], ["r47", "Чоппер + R_b 47 Ом"]], v: "none" },
    ],
    actions: [{ k: "run", n: "RUN", icon: "play", pri: true }, { k: "chk", n: "Дроссель солих", icon: "shuffle" }, { k: "pump", n: "Насосны хэмнэлт тооцох", icon: "board" }, { k: "shock", n: "Механик цохилт", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "rst", n: "RESET (алдаа)", icon: "reset" }],
    chart: { x: "Q, % (урсгал)", y: "P, % Pн", type: "both", series: [{ n: "Хавхлагаар", c: "#e11d48" }, { n: "Давтамжаар (h_s = 20 %)", c: "#16a34a" }, { n: "P ∝ Q³", c: "#94a3b8" }, { n: "Ажлын цэг", c: "#2563eb", type: "scatter" }], xr: [30, 100], yr: [0, 110] },
    cols: ["Горим", "f, Гц", "n, эрг/мин", "I, А", "T, Н·м", "U_dc, В", "P₁, кВт", "Тэмдэглэл"],
    view: { pos: [-0.8, 5.6, 12.2], target: [-0.8, 1.5, -0.6] },
    reset() {
      Object.assign(st, { run: false, f: 0, fs: 0, w: 0, E: 0.5 * Cdc * 540 * 540, Udc: 540, I: 0, T: 0, U: 0, P1: 0, Pb: 0, brk: false, ol: 0, flt: "", shock: 0, t: 0, hist: [] });
      lastF = ""; X.act("run", { n: "RUN", on: false }); X.result(null); X.plotClear(); pumpChart(); I.onParam("load", X.p.load); dirty = true;
    },
    onParam(k, v) {
      if (k === "load") { const q = LD[v] ? LD[v].quad : true, isFan = v === "fan"; pump.visible = vlv.visible = v === "pump"; fanW.visible = fanR.visible = isFan; if (!q) { pump.visible = true; vlv.visible = false; } }
      if (k === "ctrl") X.step(1);
      dirty = true;
    },
    onAction(k) {
      if (k === "run") { if (st.flt) { X.note(`Алдаа ${st.flt} идэвхтэй — RESET`, true); return; } st.run = !st.run; X.act("run", { n: st.run ? "STOP" : "RUN", on: st.run }); X.step(st.run ? 2 : 4); }
      else if (k === "chk") { const i = CHK.findIndex((q) => q[0] === st.chk); st.chk = CHK[(i + 1) % 3][0]; X.note("Оролт: " + CHK[(i + 1) % 3][1]); X.step(6); dirty = true; }
      else if (k === "pump") pumpRows();
      else if (k === "shock") { if (!st.run) { X.note("Эхлээд RUN", true); return; } st.shock = 1.0; X.note("Механик цохилт: T_L + 160 % Tн, 1 с"); }
      else if (k === "rec") { X.row([X.p.ctrl, nf(st.f, 1), nf(st.w * 30 / Math.PI, 0), nf(st.I, 1), nf(st.T, 1), nf(st.Udc, 0), nf(st.P1 / 1000, 2), `${ld().n.split(" (")[0]}, ${CHK.find((q) => q[0] === st.chk)[1]}`]); X.step(3); }
      else if (k === "rst") { if (st.flt) { X.note(`Алдаа ${st.flt} арилгав`); st.flt = ""; st.ol = Math.min(st.ol, 0.5); } dirty = true; }
    },
    tick(dt) {
      const nsub = Math.max(1, Math.ceil(dt / 0.002)), h = dt / nsub;
      for (let i = 0; i < nsub; i++) {
        const fset = st.run ? +X.p.fref : 0, up = 50 / Math.max(0.1, +X.p.tacc), dn = 50 / Math.max(0.1, +X.p.tdec);
        const limI = st.I > 1.5 * RT.In, ovc = X.p.brk === "ovc" && st.Udc > 740;
        if (st.fs < fset) { if (!limI) st.fs = Math.min(fset, st.fs + up * h); }
        else if (st.fs > fset) { if (!ovc) st.fs = Math.max(fset, st.fs - dn * h); }
        const active = !st.flt && (st.run || st.fs > 0.3);
        if (!active) st.fs = 0;
        const L = ld(), slipC = X.p.ctrl === "svc" ? clamp(st.T / RT.Tn, -1.5, 2) * RT.sN * 50 : 0;
        st.f = active ? Math.max(0, st.fs + (st.fs > 0.2 ? slipC : 0)) : 0;
        const ws = TAU * Math.max(0.05, st.f) / M.p, s = st.f > 0.05 ? 1 - st.w / ws : 1;
        let o = { I: 0, T: 0, P1: 0, U: 0 };
        if (active && st.f > 0.05) {
          const fr = st.f / 50, b = +X.p.boost / 100;
          if (X.p.ctrl === "svc") { const E = RT.En * Math.min(1, fr); o = op(s, st.f, 0, E); if (o.U > umax()) o = op(s, st.f, umax()); }
          else { const u = fr <= 1 ? (X.p.ctrl === "sq" ? fr * fr : fr) * (1 - b) + b : 1; o = op(s, st.f, Math.min(umax(), M.U * u)); }
        }
        st.I = o.I; st.T = o.T; st.U = o.U; st.P1 = o.P1 * (o.P1 > 0 ? 1.03 : 0.97);
        if (st.shock > 0) st.shock -= h;
        st.w = Math.max(0, st.w + h * (st.T - (st.w > 0.2 ? TL(st.w) : Math.min(Math.max(0, st.T), TL(0.01)))) / J());
        // DC холбоос
        const Pr = st.Udc < UD0 ? st.Udc * (UD0 - st.Udc) / Rdc() : 0; let Pb = 0;
        if (Rb()) { if (st.Udc > 720) st.brk = true; else if (st.Udc < 700) st.brk = false; if (st.brk) Pb = st.Udc * st.Udc / Rb(); } else st.brk = false;
        st.Pb = Pb; st.E = Math.max(0.5 * Cdc * 300 * 300, st.E + h * (Pr - st.P1 - Pb - 40)); st.Udc = Math.sqrt(2 * st.E / Cdc);
        // хамгаалалт
        if (st.I > 2.5 * Idr) trip("OC", `агшин зуурын гүйдэл ${nf(st.I, 0)} А > ${nf(2.5 * Idr, 0)} А`);
        if (st.Udc > 800) trip("OV", `DC шингийн хүчдэл ${nf(st.Udc, 0)} В > 800 В (рекуперацийн энерги)`);
        st.ol = Math.max(0, st.ol + h * ((st.I / Idr) ** 2 - 1) / (60 * 1.25)); if (st.ol >= 1) trip("OL", "хувиргагчийн I²t хэт ачаалал (150 % · 60 с)");
        if (st.flt && !lastF.startsWith(st.flt)) lastF = st.flt + " @ " + nf(st.t, 1) + " с";
      }
      st.t += dt;
      if (gK(dt)) { st.hist.push([st.t, st.run ? +X.p.fref : 0, st.f, st.w * M.p / TAU, st.I, st.Udc]); if (st.hist.length > 400) st.hist.shift();
        if (X.p.load === "pump" && st.w > 1) { const n = st.w / ((1 - RT.sN) * TAU * 50 / M.p), q = clamp(n, 0, 1.1); X.plotSet(3, [[q * 100, n ** 3 * 100 * 1.02]]); } }
      // 3D
      const ang = st.w * dt * 0.06; MB.shaft.rotation.x += ang; imp.rotation.x += ang; fanW.rotation.x += ang * 0.8; cpl.rotation.x += ang;
      fanH.rotation.z += dt * (st.I > 0.5 ? 18 : 2);
      rbM.emissiveIntensity = st.brk ? 1.2 : Math.max(0, rbM.emissiveIntensity - dt * 0.3);
      capM.emissiveIntensity = clamp((st.Udc - 500) / 300, 0, 1) * 1.2;
      const sw = st.f > 0.05 && !st.flt; gLeds.forEach((l, i) => l.set(sw && Math.sin(st.t * TAU * Math.max(1, st.f) * 0.2 + i * TAU / 6) > 0));
      pul.set(st.I > 0.5, clamp(st.I / RT.In, 0.2, 3) * 0.35); pul.tick(dt);
      if (gB(dt) || dirty) { dirty = false; bd.scr.set(() => drawBoard());
        kp.set(st.flt ? ["F-" + st.flt, "RESET дарна"] : [`${st.run ? "RUN" : st.f > 0.1 ? "DEC" : "STOP"} ${nf(st.f, 2)} Гц`, `${nf(st.I, 1)} А  ${nf(st.Udc, 0)} В`]);
        setL(lbM, `${nf(st.w * 30 / Math.PI, 0)} эрг/мин · ${nf(st.T, 1)} Н·м`); setL(lbD, st.flt ? "АЛДАА " + st.flt : st.brk ? "Тоормосны чоппер ажиллаж байна" : `U_dc ${nf(st.Udc, 0)} В`); }
    },
    read() {
      const n = st.w * 30 / Math.PI, hm = HARM[st.chk], thd = Math.sqrt(hm.reduce((a, v) => a + v * v, 0));
      return [["Төлөв", st.flt ? "АЛДАА " + st.flt : st.run ? "RUN" : st.f > 0.1 ? "Саатуулж байна" : "STOP"], ["f_даалгавар / f_гаралт", `${nf(+X.p.fref, 1)} / ${nf(st.f, 2)} Гц`], ["U_гаралт (фаз)", nf(st.U, 0), "В"], ["U/f", st.f > 0.5 ? nf(st.U / st.f, 2) : "—", "В/Гц"],
        ["I_гаралт", nf(st.I, 1), "А"], ["n", nf(n, 0), "эрг/мин"], ["T / T_L", `${nf(st.T, 1)} / ${nf(TL(st.w || 0.01), 1)} Н·м`], ["P₁ (+ хэрэглээ / − рекуперац)", nf(st.P1 / 1000, 2), "кВт"],
        ["U_dc", nf(st.Udc, 0), "В"], ["Тоормосны чадал", nf(st.Pb / 1000, 2), "кВт"], ["I²t ачаалал (OL)", nf(st.ol * 100, 0), "%"], ["Оролт", `${CHK.find((q) => q[0] === st.chk)[1]}, THDi ≈ ${nf(thd * 100, 0)} %`], ["Сүүлийн алдаа", lastF || "—"]];
    },
    busy: () => st.run || st.w > 0.5,
    snap: () => ({ run: st.run, fs: st.fs, w: st.w, Udc: st.Udc, flt: st.flt, chk: st.chk, ol: st.ol, lastF }),
    load(s) { if (!s) return; st.run = !!s.run; st.fs = +s.fs || 0; st.w = +s.w || 0; st.Udc = +s.Udc || 540; st.E = 0.5 * Cdc * st.Udc * st.Udc; st.flt = String(s.flt || ""); st.chk = ["none", "ac", "dc"].includes(s.chk) ? s.chk : "none"; st.ol = +s.ol || 0; lastF = String(s.lastF || ""); X.act("run", { n: st.run ? "STOP" : "RUN", on: st.run }); dirty = true; },
  };
  shadow(MB.g);
  return I;
};

/* ======================= ems — цахилгаан системийн хяналт, удирдлага ======================= */
ME.ems = (X) => {
  // станцууд: Pn — суурилагдсан, H — инерцийн тогтмол (өөрийн суурьт), T — турбины хугацааны тогтмол, b, c — зардлын муруй F = a + bP + cP² (мян.₮/ц)
  const GN = [
    { k: "G1", n: "ДЦС-А (нүүрс, 4 блок)", Pn: 450, Pmin: 180, H: 5.0, T: 7, b: 58, c: 0.024, pf: 0.45, kind: "coal", x: -5.6, z: 0.6 },
    { k: "G2", n: "ДЦС-Б (нүүрс)", Pn: 250, Pmin: 90, H: 4.2, T: 6, b: 66, c: 0.036, pf: 0.30, kind: "coal", x: -2.4, z: 2.2 },
    { k: "G3", n: "УЦС (усан, Tw = 1.2 с)", Pn: 150, Pmin: 20, H: 3.0, T: 0.5, b: 22, c: 0.09, pf: 0.25, kind: "hydro", x: 1.2, z: 2.4 },
    { k: "G4", n: "Салхин ЦС (инерцгүй)", Pn: 100, Pmin: 0, H: 0, T: 1, b: 0, c: 0, pf: 0, kind: "wind", x: 4.6, z: 2.3 },
  ];
  const F0 = 50, DL = 1.5, DB = 0.02, Rk = 0.02, Xk = 0.12, E0 = 1.05, SB = 1000;
  const R = rng(5150), gB = gate(5), gP = gate(8);
  let S = null, dirty = true;
  function fresh() {
    const PL = +X.p.load, pw = 70, share = (PL - pw) / 850;
    S = { t: 0, f: F0, PL0: PL, PLx: 0, shed: 0, ufls: [false, false, false, false], ufT: [0, 0, 0, 0], caps: 1, agc: 0, ace: 0, rocof: 0, fh: [], ev: null, black: false, wind: pw, windT: pw,
      g: GN.map((q, i) => { const P0 = q.kind === "wind" ? pw : clamp(q.Pn * share, q.Pmin, q.Pn); return { on: true, P0, Pm: P0, gv: P0, z: P0, agc: 0 }; }), V: 1, Q: 0, nadir: F0 };
  }
  const onl = () => S.g.map((g, i) => g.on && GN[i].kind !== "wind" ? GN[i] : null);
  const Hsys = () => { let hs = 0, ss = 0; S.g.forEach((g, i) => { if (g.on) { hs += GN[i].H * GN[i].Pn / 0.85; ss += GN[i].Pn / 0.85; } }); return { H: hs / Math.max(1, ss) * +X.p.Hk, S: ss }; };
  const PLnow = () => (S.PL0 + S.PLx) * (1 - S.shed) * (1 + DL * (S.f - F0) / F0);
  const beta = () => { let b = 0; S.g.forEach((g, i) => { if (g.on && GN[i].kind !== "wind") b += GN[i].Pn / (+X.p.R / 100) / F0; }); return b + DL * PLnow() / F0; }; // МВт/Гц
  function ed(PLnet) {
    const U = GN.map((q, i) => S.g[i].on && q.kind !== "wind" ? q : null); let lo = 0, hi = 200, P = [];
    for (let it = 0; it < 60; it++) { const lam = (lo + hi) / 2; P = U.map((q) => q ? clamp((lam - q.b) / (2 * q.c), q.Pmin, q.Pn) : 0); const s = P.reduce((a, v) => a + v, 0); s < PLnet ? (lo = lam) : (hi = lam); }
    const lam = (lo + hi) / 2; return { lam, P };
  }
  const cost = (P) => P.slice(0, 3).reduce((a, p, i) => a + GN[i].b * p + GN[i].c * p * p, 0);

  /* ---- 3D: диспетчерийн мнемосамбар ба станцуудын бичил загвар ---- */
  const bd = board(X, 7.2, 3.6, { px: 1400, y: 0.4, legs: true }); X.add(bd.g, 0, 0, -3.0); X.tag(bd.g, "Диспетчерийн мнемосамбар: станцууд, ачаалал, давтамж, ACE, λ, АЧР, хүчдэл");
  const fdig = X.screen(1.8, 0.5, { px: 360, bg: "#0b0f19", fg: "#4ade80" }); fdig.mesh.position.set(0, 4.35, -2.95); X.g.add(fdig.mesh); X.tag(fdig.mesh, "Системийн давтамж (PMU, 50 мс)");
  const ST = GN.map((q) => { const g = new T.Group(); g.position.set(q.x, 0, q.z); X.g.add(g); const base = X.box(2.2, 0.12, 1.6, "#64748b"); g.add(base); return g; });
  const smoke = [], blades = [], lampsG = [];
  [0, 1].forEach((i) => { const g = ST[i], s = i ? 0.8 : 1;
    const bh = X.box(1.0 * s, 1.1 * s, 0.8 * s, "#cbd5e1"); bh.position.set(-0.4, 0.12, -0.2); g.add(bh);
    const ch = X.cyl(0.09, 0.13, 2.2 * s, "#e2e8f0", { seg: 14 }); ch.position.set(0.15, 0.12, -0.45); g.add(ch); const band = X.cyl(0.1, 0.1, 0.15, "#dc2626", { seg: 14 }); band.position.set(0.15, 0.12 + 2.0 * s, -0.45); g.add(band);
    const ct = X.lathe([[0.48, 0], [0.36, 0.5], [0.3, 0.8], [0.34, 1.0]].map(([r, y]) => [r * s, y * s]), "#d6d3d1", { seg: 28 }); ct.position.set(0.55, 0.12, 0.25); g.add(ct);
    const sm = X.sphere(0.18, own(X, "#f1f5f9", { op: 0.55 }), { seg: 10 }); sm.position.set(0.55, 0.12 + 1.15 * s, 0.25); g.add(sm); smoke.push(sm); });
  { const g = ST[2]; const dam = X.box(2.0, 0.9, 0.25, "#a8a29e"); dam.position.set(0, 0.12, -0.1); g.add(dam);
    const wt = X.box(2.0, 0.75, 0.6, own(X, "#38bdf8", { op: 0.75 })); wt.position.set(0, 0.12, -0.55); g.add(wt);
    const ph = X.box(0.8, 0.4, 0.4, "#e7e5e4"); ph.position.set(0, 0.12, 0.35); g.add(ph);
    const out = X.box(1.2, 0.05, 0.4, own(X, "#7dd3fc", { op: 0.8 })); out.position.set(0, 0.14, 0.7); g.add(out); }
  { const g = ST[3]; for (let i = 0; i < 3; i++) { const m = X.cyl(0.03, 0.05, 1.6, "#f8fafc", { seg: 10 }); m.position.set(-0.7 + i * 0.7, 0.12, 0); g.add(m);
      const hb = new T.Group(); hb.position.set(-0.7 + i * 0.7, 1.72, 0.06); g.add(hb); for (let k = 0; k < 3; k++) { const b = X.box(0.04, 0.6, 0.02, "#f8fafc"); b.rotation.z = k * TAU / 3; b.geometry.translate(0, 0.3, 0); hb.add(b); } blades.push(hb); } }
  ST.forEach((g, i) => { X.tag(g, GN[i].n + ` — ${GN[i].Pn} МВт`); const l = lamp(X, "#22c55e", 0.07); l.g.position.set(0.95, 0.4, 0.8); g.add(l.g); lampsG.push(l); });
  const city = new T.Group(); city.position.set(6.4, 0, -1.7); X.g.add(city); const winM = [own(X, "#334155", { e: "#fde68a", ei: 0.8 }), own(X, "#334155", { e: "#fde68a", ei: 0.8 }), own(X, "#334155", { e: "#fde68a", ei: 0.8 }), own(X, "#334155", { e: "#fde68a", ei: 0.8 })];
  [[-0.6, -0.4, 1.4], [0, -0.5, 2.0], [0.6, -0.3, 1.1], [-0.4, 0.4, 0.9], [0.3, 0.4, 1.6], [0.8, 0.5, 0.8]].forEach(([x, z, h], i) => { const b = X.box(0.42, h, 0.42, winM[i % 4]); b.position.set(x, 0, z); city.add(b); });
  X.tag(city, "Хэрэглэгчид (ачаалал) — АЧР-ын шатлал бүр 5 %-ийг хасна");
  const lines = GN.map((q) => X.tube([[q.x + 0.9, 0.5, q.z - 0.5], [(q.x + 6) / 2, 1.4, (q.z - 1.7) / 2], [5.9, 0.6, -1.7]], 0.025, "#475569"));
  lines.forEach((l) => X.g.add(l));
  const PU = GN.map((q) => pulses(X, [[q.x + 0.9, 0.5, q.z - 0.5], [(q.x + 6) / 2, 1.4, (q.z - 1.7) / 2], [5.9, 0.6, -1.7]], 10, 0.05)); PU.forEach((p) => X.g.add(p.mesh));
  const LB = GN.map((q) => X.label("", [q.x, 2.6, q.z])), lbC = X.label("", [6.4, 2.4, -1.7]);

  function drawBoard() {
    const c = bd.scr.ctx, Wd = bd.scr.W, H = bd.scr.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H);
    txt(c, "ДИСПЕТЧЕРИЙН МНЕМОСХЕМ — нэгдсэн систем", 20, 30, { f: F(26, 800), c: "#e2e8f0" });
    const df = S.f - F0, fc = Math.abs(df) < 0.05 ? "#4ade80" : Math.abs(df) < 0.2 ? "#facc15" : "#f87171";
    txt(c, `f = ${S.f.toFixed(3)} Гц`, Wd - 20, 32, { f: FM(30), c: fc, a: "right" });
    const busY = 300; c.strokeStyle = "#e2e8f0"; c.lineWidth = 8; c.beginPath(); c.moveTo(60, busY); c.lineTo(Wd - 360, busY); c.stroke(); txt(c, "220 кВ систем", 70, busY + 26, { f: F(16, 700), c: "#94a3b8" });
    GN.forEach((q, i) => { const g = S.g[i], x = 80 + i * 250, on = g.on;
      rr(c, x, 70, 220, 150, 12); c.fillStyle = on ? "#13233d" : "#3b0d0d"; c.fill(); c.strokeStyle = on ? "#38bdf8" : "#ef4444"; c.lineWidth = 2; c.stroke();
      txt(c, q.k + " " + q.n.split(" (")[0], x + 12, 92, { f: F(17, 800), c: "#e2e8f0" });
      txt(c, on ? `P ${nf(g.Pm, 1)} / ${q.Pn} МВт` : "ТАСАРСАН", x + 12, 122, { f: FM(17), c: on ? "#7dd3fc" : "#f87171" });
      if (q.kind !== "wind") { txt(c, `P₀ ${nf(g.P0, 0)} + AGC ${nf(g.agc, 1)}`, x + 12, 148, { f: FM(15), c: "#cbd5e1" }); txt(c, `R ${X.p.R} %  H ${q.H} с`, x + 12, 172, { f: FM(15), c: "#94a3b8" }); txt(c, `λᵢ ${nf(q.b + 2 * q.c * g.Pm, 1)}`, x + 12, 196, { f: FM(15), c: "#fbbf24" }); }
      else txt(c, "MPPT, droop-гүй", x + 12, 150, { f: F(15, 700), c: "#94a3b8" });
      const bw = 200 * clamp(g.Pm / q.Pn, 0, 1); c.fillStyle = "#1e293b"; c.fillRect(x + 10, 206, 200, 8); c.fillStyle = "#38bdf8"; c.fillRect(x + 10, 206, bw, 8);
      c.strokeStyle = on ? "#e2e8f0" : "#ef4444"; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 110, 220); c.lineTo(x + 110, on ? busY : busY - 30); c.stroke(); });
    // ачаалал
    const lx = Wd - 340; rr(c, lx, 70, 320, 150, 12); c.fillStyle = "#1f2937"; c.fill(); txt(c, "Ачаалал", lx + 14, 92, { f: F(18, 800), c: "#e2e8f0" });
    txt(c, `P_L ${nf(PLnow(), 1)} МВт`, lx + 14, 124, { f: FM(18), c: "#fde68a" }); txt(c, `АЧР хассан ${nf(S.shed * 100, 0)} %`, lx + 14, 152, { f: FM(16), c: S.shed ? "#f87171" : "#94a3b8" });
    S.ufls.forEach((u, i) => { c.fillStyle = u ? "#ef4444" : "#334155"; c.beginPath(); c.arc(lx + 30 + i * 70, 190, 13, 0, TAU); c.fill(); txt(c, ["49.2", "49.0", "48.8", "48.6"][i], lx + 46 + i * 70, 190, { f: F(13, 700), c: "#cbd5e1" }); });
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 4; c.beginPath(); c.moveTo(lx + 160, 220); c.lineTo(lx + 160, busY); c.lineTo(Wd - 360, busY); c.stroke();
    // AGC, ED, хүчдэл
    const iy = 340; const box = (x, w, t, L) => { rr(c, x, iy, w, 150, 12); c.fillStyle = "#111827"; c.fill(); txt(c, t, x + 14, iy + 22, { f: F(18, 800), c: "#e2e8f0" }); L.forEach(([s, col], k) => txt(c, s, x + 14, iy + 54 + k * 28, { f: FM(16), c: col || "#cbd5e1" })); };
    box(30, 400, "AGC (хоёрдогч)", [[`ACE = ${nf(S.ace, 1)} МВт`, Math.abs(S.ace) > 10 ? "#f87171" : "#4ade80"], [`β = ${nf(beta(), 0)} МВт/Гц`], [`ΣΔP_AGC = ${nf(S.agc, 1)} МВт`], [X.p.agc ? "ИДЭВХТЭЙ" : "УНТРААСАН", X.p.agc ? "#4ade80" : "#f87171"]]);
    const P = S.g.map((g) => g.on ? g.Pm : 0), e = ed(PLnow() - S.g[3].Pm);
    box(450, 440, "Эдийн засгийн хуваарилалт", [[`одоо: ${nf(cost(P), 0)} мян.₮/ц`], [`оновчтой: ${nf(cost(e.P.concat([0])), 0)} мян.₮/ц`], [`λ = ${nf(e.lam, 1)} мян.₮/МВт·ц`, "#fbbf24"], [`G1–G3*: ${e.P.slice(0, 3).map((v) => nf(v, 0)).join(" / ")} МВт`]]);
    box(910, 460, "Хүчдэл, реактив чадал", [[`U = ${nf(S.V * 220, 1)} кВ (${nf(S.V, 3)} о.н.)`, S.V < 0.95 || S.V > 1.05 ? "#f87171" : "#4ade80"], [`Q_ачаал = ${nf(S.Q, 0)} Мвар`], [`БК: ${S.caps} × 50 Мвар`], [`ROCOF = ${nf(S.rocof, 3)} Гц/с`, Math.abs(S.rocof) > 0.5 ? "#f87171" : "#cbd5e1"]]);
    // давтамжийн тренд
    const t1 = S.t, t0 = Math.max(0, t1 - 120);
    gplot(c, 20, 510, Wd - 40, H - 520, [{ pts: S.fh, c: "#4ade80", w: 3 }], { dark: true, xr: [t0, Math.max(t0 + 10, t1)], yr: [Math.min(48.4, S.nadir - 0.1), 50.6], xl: "t, с", yl: "f, Гц", fs: 17, lines: [{ y: 50, c: "#64748b" }, { y: 49.2, n: "АЧР-1", c: "#f59e0b" }, { y: 48.6, n: "АЧР-4", c: "#ef4444" }] });
  }
  function event() {
    const dP = +X.p.dP, ev = X.p.ev; if (S.black) { X.note("Систем унтарсан — «Хэвийн төлөв»", true); return; }
    S.ev = { t: S.t, f0: S.f, nadir: S.f, rocof: 0, type: ev, dP, logged: false };
    if (ev === "trip") { const g = S.g[1]; if (!g.on) { X.note("G2 аль хэдийн тасарсан", true); S.ev = null; return; } S.ev.dP = g.Pm; g.on = false; g.Pm = 0; X.note(`G2 станц ${nf(S.ev.dP, 0)} МВт-тай тасарлаа (хамгаалалт)`, true); }
    else if (ev === "load") { S.PLx += dP; X.note(`Ачаалал +${dP} МВт`); }
    else if (ev === "rej") { S.PLx -= dP; X.note(`Ачаалал −${dP} МВт (хэрэглэгч тасарсан)`); }
    else if (ev === "wind") { S.windT = Math.max(0, S.windT - dP); S.ev.dP = Math.min(dP, S.g[3].Pm); X.note(`Салхи суларч байна: −${nf(S.ev.dP, 0)} МВт (10 с)`); }
    S.nadir = S.f; X.step(1);
  }
  function logEvent() {
    const e = S.ev; if (!e || e.logged) return; e.logged = true;
    X.row([{ trip: "G2 тасрах", load: "Ачаалал +", rej: "Ачаалал −", wind: "Салхи буурах" }[e.type], nf(e.dP, 0), nf(Hsys().H, 2), nf(e.rocof, 3), e.type === "rej" ? nf(e.nadir, 3) : nf(e.nadir, 3), nf(S.f, 3), nf(S.shed * 100, 0), X.p.agc ? "AGC" : "droop"]);
    const rocTh = e.dP / SB / (2 * Hsys().H) * F0;
    X.result(`<b>Үйл явдал:</b> ΔP = ${nf(e.dP, 0)} МВт → ROCOF ≈ ΔP·f₀/(2·H·S) = ${nf(rocTh, 3)} Гц/с (хэмжсэн ${nf(Math.abs(e.rocof), 3)}); ${e.type === "rej" ? "оргил" : "доод цэг (nadir)"} ${nf(e.nadir, 3)} Гц; ${X.p.agc ? "AGC давтамжийг 50 Гц-д буцаав" : `статик алдаа Δf ≈ −ΔP/β = ${nf(-e.dP * (e.type === "rej" ? -1 : 1) / beta(), 3)} Гц (зөвхөн droop)`}.${S.shed ? ` АЧР ${nf(S.shed * 100, 0)} % ачаалал хасав.` : ""}`);
    X.step(X.p.agc ? 4 : 3);
  }
  const I = {
    title: "Цахилгаан системийн хяналт, удирдлага: давтамжийн анхдагч (droop) ба хоёрдогч (AGC) удирдлага, инерц, АЧР, хүчдэл, эдийн засгийн хуваарилалт",
    goal: "3 дулааны/усан ба 1 салхин станцтай системд <b>ачааллын үсрэлт, станц тасрах</b> үеийн давтамжийн хариуг (ROCOF, nadir, тогтсон алдаа) инерц H ба droop R-ээс хамааруулан судлах; <b>AGC (ACE)</b>-ээр давтамжийг 50 Гц-д сэргээх; <b>АЧР (UFLS)</b> шатлалын ажиллагаа; конденсатор батарейгаар хүчдэлийг тохируулах; <b>тэнцүү өсөлтийн зардал λ</b>-аар эдийн засгийн хуваарилалт хийж зардлыг харьцуулах.",
    kit: ["Диспетчерийн SCADA/EMS-ийн мнемосамбар", "PMU (давтамж, ROCOF 50 мс)", "Станцуудын турбины зохицуулагч (droop 4–5 %)", "AGC програм (ACE, оролцооны коэффициент)", "АЧР-ын реле (4 шатлал)", "Конденсатор батарей 4 × 50 Мвар"],
    theory: "<p><b>Эргэлтийн тэгшитгэл:</b> (2H/f₀)·df/dt = (ΣP<sub>m</sub> − P<sub>L</sub> − D·Δf)/S; эхний агшинд ROCOF = −ΔP·f₀/(2·H·S). Сэргээгдэх эх үүсвэр (инвертер) инерц өгөхгүй → H буурч ROCOF өснө.</p>" +
      "<p><b>Анхдагч (droop):</b> ΔP<sub>i</sub> = −(1/R<sub>i</sub>)·(Δf/f₀)·P<sub>н,i</sub>; системийн хариу β = Σ P<sub>н,i</sub>/(R<sub>i</sub>·f₀) + D·P<sub>L</sub>/f₀ (МВт/Гц); тогтсон алдаа Δf = −ΔP/β. Усан турбин: (1 − T<sub>w</sub>s)/(1 + 0.5T<sub>w</sub>s) — эхэндээ эсрэг хариу.</p>" +
      "<p><b>Хоёрдогч (AGC):</b> ACE = ΔP<sub>tie</sub> + β·Δf (нэг бүсэд β·Δf), ΔP<sub>AGC</sub> = −K<sub>i</sub>∫ACE dt — оролцооны коэффициентоор станцуудад хуваарилна; 1–5 минутад Δf = 0.</p>" +
      "<p><b>АЧР (UFLS):</b> 49.2 / 49.0 / 48.8 / 48.6 Гц-д 0.2–0.3 с хугацаатай 5 % ачаалал хасна; 47.5 Гц-ээс доош станцууд тасарч систем унтарна.</p>" +
      "<p><b>Хүчдэл:</b> U² − E·U + (R·P + X·Q) = 0 → U ≈ E − (R·P + X·Q)/U; Q-г нөхөхөд (конденсатор Q<sub>c</sub> = Q<sub>н</sub>·U²) хүчдэл өснө.</p>" +
      "<p><b>Эдийн засгийн хуваарилалт:</b> min ΣF<sub>i</sub>(P<sub>i</sub>), ΣP<sub>i</sub> = P<sub>L</sub> → dF<sub>i</sub>/dP<sub>i</sub> = b<sub>i</sub> + 2c<sub>i</sub>P<sub>i</sub> = λ (хязгаарт хүрсэн станц хязгаар дээрээ).</p>",
    safety: "Диспетчерийн командыг зөвхөн журмын дагуу (хоёр шатлалт баталгаажуулалт); АЧР-ын тохиргоог өөрчлөхдөө системийн операторын зөвшөөрөлтэй; бодит системд туршилтын үйл явдлыг загварчлалын орчинд л хийнэ.",
    steps: ["Мнемосхемээс станцуудын ачаалал, давтамж, β, λ-г унших", "Ачааллын үсрэлт: ROCOF, nadir, тогтсон алдааг (droop) хэмжих", "Инерц H ба droop R-ийг өөрчилж хариуг харьцуулах", "G2 станц тасрах үйл явдал: АЧР ажиллах эсэх", "AGC-г асааж ACE → 0, давтамж 50 Гц болохыг ажиглах", "Конденсатор батарей сэлгэж хүчдэлийг 220 ± 5 % кВ-д барих", "Эдийн засгийн хуваарилалт (λ) хийж цагийн зардлыг харьцуулах"],
    params: [
      { k: "ev", n: "Үйл явдал", opts: [["load", "Ачааллын үсрэлт +ΔP"], ["rej", "Ачаалал хасагдах −ΔP"], ["trip", "G2 станц тасрах"], ["wind", "Салхины чадал буурах"]], v: "load" },
      { k: "dP", n: "ΔP", u: "МВт", min: 10, max: 250, step: 10, v: 60 },
      { k: "Hk", n: "Инерцийн коэффициент (H × k)", u: "", min: 0.3, max: 2, step: 0.1, v: 1 },
      { k: "R", n: "Droop R (дулааны/усан)", u: "%", min: 2, max: 10, step: 0.5, v: 5 },
      { k: "agc", n: "AGC (хоёрдогч удирдлага)", bool: true, v: false },
      { k: "ufls", n: "АЧР (UFLS) идэвхтэй", bool: true, v: true },
      { k: "load", n: "Системийн ачаалал (эхний)", u: "МВт", min: 300, max: 850, step: 10, v: 640 },
      { k: "tsc", n: "Хугацааны хурдасгал", opts: [[1, "× 1"], [4, "× 4"], [15, "× 15"]], v: 1 },
    ],
    actions: [{ k: "ev", n: "Үйл явдал үүсгэх", icon: "zap", pri: true }, { k: "ed", n: "ЭЗ хуваарилалт (λ)", icon: "board" }, { k: "cap", n: "БК +50 Мвар (сэлгэх)", icon: "plus" }, { k: "norm", n: "Хэвийн төлөв", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "f, Гц", type: "line", series: [{ n: "f(t)", c: "#16a34a" }], lines: [{ y: 50, n: "50", c: "#94a3b8" }, { y: 49.2, n: "АЧР-1", c: "#f59e0b" }] },
    cols: ["Үйл явдал", "ΔP, МВт", "H_сист, с", "ROCOF, Гц/с", "f_min/max, Гц", "f_тогт, Гц", "АЧР, %", "Удирдлага"],
    view: { pos: [0, 7.4, 14.2], target: [0, 1.3, -0.3] },
    reset() { fresh(); X.plotClear(); X.result(null); dirty = true; },
    onParam(k) { if (k === "load") { fresh(); X.plotClear(); } if (k === "agc" && X.p.agc) X.step(4); dirty = true; },
    onAction(k) {
      if (k === "ev") event();
      else if (k === "ed") { const e = ed(PLnow() - S.g[3].Pm), c0 = cost(S.g.map((g) => g.on ? g.Pm : 0)); e.P.forEach((p, i) => { if (S.g[i].on) { S.g[i].P0 = p; S.g[i].agc = 0; } }); S.agc = 0;
        X.row(["ЭЗ хуваарилалт", "—", "—", "—", "—", "λ = " + nf(e.lam, 1), "—", e.P.slice(0, 3).map((v) => nf(v, 0)).join("/") + " МВт"]);
        X.result(`<b>Эдийн засгийн хуваарилалт:</b> λ = ${nf(e.lam, 2)} мян.₮/МВт·ц; P = ${e.P.slice(0, 3).map((v, i) => GN[i].k + " " + nf(v, 0)).join(", ")} МВт. Зардал ${nf(c0, 0)} → ${nf(cost(e.P.concat([S.g[3].Pm])), 0)} мян.₮/ц (хэмнэлт ${nf(c0 - cost(e.P.concat([S.g[3].Pm])), 0)} мян.₮/ц). Хязгаарт хүрээгүй станц бүрийн dF/dP = λ.`); X.step(6); }
      else if (k === "cap") { S.caps = (S.caps + 1) % 5; X.note(`Конденсатор батарей: ${S.caps} × 50 Мвар`); X.step(5); }
      else if (k === "norm") { const pl = S.PL0; fresh(); S.PL0 = pl; X.plotClear(); X.note("Систем хэвийн төлөвт"); }
      else if (k === "rec") { X.row(["Хэмжилт", "—", nf(Hsys().H, 2), nf(S.rocof, 3), nf(S.nadir, 3), nf(S.f, 3), nf(S.shed * 100, 0), `U ${nf(S.V * 220, 1)} кВ, P_L ${nf(PLnow(), 0)}`]); }
      dirty = true;
    },
    tick(dt) {
      const ts = +X.p.tsc, nsub = Math.max(1, Math.ceil(dt * ts / 0.01)), h = dt * ts / nsub;
      for (let i = 0; i < nsub; i++) {
        if (S.black) break;
        const df = S.f - F0, dfd = Math.abs(df) < DB ? 0 : df - Math.sign(df) * DB, Rp = +X.p.R / 100;
        // салхи (шуугиантай) — 10 с-д зорилтот утга руу
        const wg = S.g[3]; S.wind += (S.windT - S.wind) * h / 10; wg.Pm = Math.max(0, S.wind + R.g() * 0.3);
        // AGC
        S.ace = -beta() * df; if (X.p.agc) S.agc += 0.02 * S.ace * h * (Math.abs(S.ace) > 1 ? 1 : 0.5);
        let Pm = wg.Pm;
        S.g.forEach((g, k) => { const q = GN[k]; if (q.kind === "wind") return; if (!g.on) { g.Pm = 0; return; }
          g.agc = S.agc * q.pf / onl().reduce((a, o) => a + (o ? o.pf : 0), 0);
          const tgt = clamp(g.P0 + g.agc - dfd / F0 / Rp * q.Pn, q.Pmin * 0.9, q.Pn);
          if (q.kind === "hydro") { g.gv += (tgt - g.gv) * h / 0.5; g.z += (g.gv - g.z) * h / (0.5 * 1.2); g.Pm = clamp(-2 * g.gv + 3 * g.z, 0, q.Pn * 1.05); }
          else { const lim = q.Pn * 0.05 * h; g.gv += clamp((tgt - g.gv) * h / 0.3, -lim * 20, lim * 20); g.Pm += (g.gv - g.Pm) * h / q.T; }
          Pm += g.Pm; });
        const hs = Hsys(), PL = PLnow();
        const dfdt = (Pm - PL) / Math.max(50, hs.S) * F0 / (2 * Math.max(0.3, hs.H));
        S.f += dfdt * h; S.rocof += (dfdt - S.rocof) * h / 0.5;
        if (S.ev) { const e = S.ev; if (Math.abs(S.rocof) > Math.abs(e.rocof)) e.rocof = S.rocof; if (e.type === "rej" ? S.f > e.nadir : S.f < e.nadir) e.nadir = S.f; if (S.t - e.t > (X.p.agc ? 150 : 50)) logEvent(); }
        S.nadir = Math.min(S.nadir, S.f);
        // АЧР
        if (X.p.ufls) [49.2, 49.0, 48.8, 48.6].forEach((th, k) => { if (S.ufls[k]) return; if (S.f < th) { S.ufT[k] += h; if (S.ufT[k] >= 0.3) { S.ufls[k] = true; S.shed += 0.05; X.note(`АЧР-${k + 1} (${th} Гц): ачааллын 5 % хасав`, true); X.step(3); } } else S.ufT[k] = 0; });
        if (S.f < 47.5 || S.f > 51.5) { S.black = true; S.g.forEach((g) => { g.on = false; g.Pm = 0; }); X.note(`Давтамж ${nf(S.f, 2)} Гц — станцууд хамгаалалтаар тасарч СИСТЕМ УНТАРЛАА (blackout)`, true); X.row(["BLACKOUT", "—", "—", "—", nf(S.f, 2), "—", nf(S.shed * 100, 0), "АЧР хангалтгүй"]); break; }
        S.t += h;
      }
      // хүчдэл
      const PL = S.black ? 0 : PLnow(), Q = PL * 0.43 - S.caps * 50 * S.V * S.V, a = (Rk * PL + Xk * Q) / SB, disc = E0 * E0 - 4 * a;
      S.Q = PL * 0.43; S.V = disc > 0 ? (E0 + Math.sqrt(disc)) / 2 : 0.6;
      if (gP(dt)) { S.fh.push([S.t, S.f]); if (S.fh.length > 900) S.fh.shift(); X.plot(0, S.t, S.f); }
      // 3D
      blades.forEach((b, i) => { b.rotation.z -= dt * (0.6 + S.g[3].Pm / 100 * 3) * (1 + i * 0.07); });
      smoke.forEach((s, i) => { const g = S.g[i]; s.visible = g.on; s.scale.setScalar(0.7 + clamp(g.Pm / GN[i].Pn, 0, 1) * 0.8 + 0.08 * Math.sin(S.t * 2 + i)); });
      lampsG.forEach((l, i) => l.set(true, S.g[i].on ? "#22c55e" : "#ef4444"));
      winM.forEach((m, i) => { m.emissiveIntensity = S.black ? 0 : (i < Math.round(S.shed / 0.05) ? 0.05 : 0.8); });
      PU.forEach((p, i) => { p.set(S.g[i].on && S.g[i].Pm > 1, 0.2 + S.g[i].Pm / 500); p.tick(dt); });
      if (gB(dt) || dirty) { dirty = false; bd.scr.set(() => drawBoard()); fdig.set([`${S.f.toFixed(3)} Гц`]);
        GN.forEach((q, i) => setL(LB[i], S.g[i].on ? `${q.k}: ${nf(S.g[i].Pm, 0)} МВт` : `${q.k}: тасарсан`)); setL(lbC, `${nf(PL, 0)} МВт · ${nf(S.V * 220, 0)} кВ`); }
    },
    read() {
      const hs = Hsys(), e = ed(PLnow() - S.g[3].Pm);
      return [["Давтамж f", S.f.toFixed(3), "Гц"], ["Δf", nf((S.f - F0) * 1000, 0), "мГц"], ["ROCOF", nf(S.rocof, 3), "Гц/с"], ["H_систем / S", `${nf(hs.H, 2)} с / ${nf(hs.S, 0)} МВА`], ["β (давтамжийн хариу)", nf(beta(), 0), "МВт/Гц"],
        ["ΣP_гар / P_ачаал", `${nf(S.g.reduce((a, g) => a + (g.on ? g.Pm : 0), 0), 1)} / ${nf(PLnow(), 1)} МВт`], ["ACE", nf(S.ace, 1), "МВт"], ["AGC ΣΔP", nf(S.agc, 1), "МВт"], ["АЧР хассан", nf(S.shed * 100, 0), "%"],
        ["U (220 кВ шин)", nf(S.V * 220, 1), "кВ"], ["Конденсатор", S.caps * 50, "Мвар"], ["λ (оновчтой)", nf(e.lam, 1), "мян.₮/МВт·ц"], ["Цагийн зардал", nf(cost(S.g.map((g) => g.on ? g.Pm : 0)), 0), "мян.₮/ц"], ["Сим. хугацаа", nf(S.t, 1), "с"]];
    },
    busy: () => !!S.ev && !S.ev.logged,
    snap: () => ({ S: { t: S.t, f: S.f, PL0: S.PL0, PLx: S.PLx, shed: S.shed, ufls: S.ufls, caps: S.caps, agc: S.agc, black: S.black, windT: S.windT, wind: S.wind, nadir: S.nadir, g: S.g } }),
    load(s) { if (!s || !s.S) return; fresh(); const q = s.S; Object.assign(S, { t: +q.t || 0, f: +q.f || F0, PL0: +q.PL0 || S.PL0, PLx: +q.PLx || 0, shed: +q.shed || 0, caps: +q.caps || 0, agc: +q.agc || 0, black: !!q.black, windT: +q.windT || 70, wind: +q.wind || 70, nadir: +q.nadir || F0 });
      if (Array.isArray(q.ufls)) S.ufls = q.ufls.map(Boolean); if (Array.isArray(q.g)) q.g.forEach((g, i) => { if (S.g[i] && g) Object.assign(S.g[i], { on: !!g.on, P0: +g.P0 || 0, Pm: +g.Pm || 0, gv: +g.gv || 0, z: +g.z || 0 }); }); dirty = true; },
  };
  return I;
};

/* ======================= cb — автомат таслуур, RCD, ACB ======================= */
ME.cb = (X) => {
  const MAG = { B: [3, 5], C: [5, 10], D: [10, 20] };
  const LS = { Ir: [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1], tr: [3, 6, 12, 24], Isd: [1.5, 2, 3, 4, 6, 8, 10], tsd: [0.1, 0.2, 0.3, 0.4], Ii: [2, 3, 4, 6, 8, 10, 12, 15, 0], Ig: [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1], tg: [0.1, 0.2, 0.3, 0.4] };
  const ACB_IN = 630, R = rng(6060), gB = gate(5);
  let ls = { Ir: 0.8, tr: 12, Isd: 6, tsd: 0.2, Ii: 12, Ig: 0.3, tg: 0.2 };
  let dirty = true, meas = [], wave = null, anim = null, cut = false, closed = { mcb: true, rcd: true, acb: true }, theta = 0, last = "";
  // төхөөрөмжийн «хувь» шинж (сийдтэй): соронзон босго, дулааны k_c ба τ-ийн хазайлт
  const inst = () => { const r = rng(((X.p.curve.charCodeAt(0) * 131) ^ (+X.p.In * 7919)) >>> 0), [a, b] = MAG[X.p.curve]; return { Im: a + (b - a) * (0.3 + 0.4 * r()), kc: 1.22 + 0.16 * r(), tk: 0.75 + 0.5 * r(), rc: 0.65 + 0.25 * r() }; };
  const tauB = () => (+X.p.In <= 32 ? 50 : 95);
  const tTherm = (k, kc, tau) => k <= kc ? Infinity : tau * Math.log(k * k / (k * k - kc * kc));
  function mcbTrip(k, noise = 0) { const d = inst(); if (k >= d.Im) return { t: 0.006 + 0.004 * R() , by: "соронзон" }; const t = tTherm(k, d.kc, tauB() * d.tk) * (1 + noise); return { t, by: "дулааны" }; }
  const bandMin = (k) => { const a = MAG[X.p.curve][0]; if (k >= MAG[X.p.curve][1]) return 0.004; const t = tTherm(k, 1.13, tauB() * 0.35); return k >= a ? 0.004 : t; };
  const bandMax = (k) => { const b = MAG[X.p.curve][1]; if (k >= b) return 0.1; return tTherm(k, 1.45, tauB() * 2.4); };
  // ACB LSIG: I — хэмжих гүйдэл (А), буцаана t (с) эсвэл Infinity
  function acbT(I, gnd) {
    if (gnd) return I >= ls.Ig * ACB_IN ? ls.tg : Infinity;
    const Ir = ls.Ir * ACB_IN; if (ls.Ii && I >= ls.Ii * ACB_IN) return 0.03;
    if (I >= ls.Isd * Ir) return ls.tsd;
    if (I > 1.2 * Ir) return ls.tr * (6 * Ir / I) ** 2;
    return Infinity;
  }
  // RCD: босго (мА) ба салгах хугацаа (с)
  function rcd(leak, wv) {
    const In = 30, d = inst(), tp = X.p.rcdT;
    const thr = wv === "sin" ? d.rc * In : wv === "pdc" ? (tp === "AC" ? Infinity : 0.35 * In + d.rc * 0.6 * In) : (tp === "B" ? 0.5 * In + d.rc * In : Infinity);
    if (!(leak >= thr)) return { thr, t: Infinity };
    const k = leak / In; return { thr, t: 0.01 + 0.19 / Math.pow(Math.max(k, 0.5), 1.5) };
  }
  // БЗ-ын туршилт: u = √2·230·sin(ωt + ψ); L di/dt = u − R i − U_нум
  function scTest(IkA) {
    const U = 230, Ik = IkA * 1000, XR = IkA > 6 ? 2.0 : 1.2, Z = U / Ik, Rr = Z / Math.sqrt(1 + XR * XR), L = Rr * XR / (TAU * 50), N = 10;
    const dt = 2e-6, pts = [], pp = [], ua = []; let i = 0, ip = 0, t = 0, open = -1, I2t = 0, pk = 0, cleared = -1;
    const tOpen = 0.0012 + 0.0004 * R(), ns = Math.round(0.02 / dt);
    for (let s = 0; s < ns; s++) {
      t = s * dt; const u = Math.SQRT2 * U * Math.sin(TAU * 50 * t);
      ip += dt * (u - Rr * ip) / L; // хүлээгдэж буй (хязгаарлагдаагүй)
      let ua0 = 0; if (cleared < 0 && Math.abs(i) > 2 * +X.p.In * 3 && open < 0 && t > tOpen) open = t;
      if (open >= 0 && cleared < 0) { const x = (t - open) / 0.0012; ua0 = Math.sign(i) * (x < 1 ? 20 + 40 * x : 30 + N * 30 * Math.min(1, x - 1 + 0.5)); }
      if (cleared < 0) { const ni = i + dt * (u - Rr * i - ua0) / L; if (open >= 0 && Math.sign(ni) !== Math.sign(i) && i !== 0) { i = 0; cleared = t; } else i = ni; }
      I2t += i * i * dt; pk = Math.max(pk, Math.abs(i));
      if (s % 25 === 0) { pts.push([t * 1000, i / 1000]); pp.push([t * 1000, ip / 1000]); ua.push([t * 1000, ua0]); }
    }
    return { pts, pp, ua, I2t, pk, ipk: pp.reduce((a, p) => Math.max(a, Math.abs(p[1])), 0), tc: cleared, Ik: IkA };
  }
  const cls3 = () => (+X.p.In <= 16 ? 35000 : 70000) * Math.max(0.3, +X.p.Isc / 6);

  /* ---- 3D: туршилтын стенд ---- */
  const panel = X.box(5.6, 3.2, 0.12, "#cbd5e1", { r: 0.7 }); X.add(panel, -3.8, 0.1, -2.7); X.tag(panel, "Туршилтын самбар (DIN-рейл, тэжээлийн шин)");
  const rail = dinRail(X, 5.2); rail.position.set(-3.8, 1.9, -2.58); X.g.add(rail);
  const S = 2.0; // томруулсан масштаб
  const mcb = mcbModel(X, 1, { h: 0.9 }); mcb.g.scale.setScalar(S); const mcbLbl = X.screen(0.17, 0.08, { px: 120, bg: "#f8fafc", fg: "#0f172a" }); mcbLbl.mesh.position.set(0, 0.2, 0.375); mcb.g.add(mcbLbl.mesh); mcb.g.position.set(-5.4, 1.0, -2.6); X.g.add(mcb.g); X.tag(mcb.g, "MCB (IEC 60898-1): биметалл (дулааны), соронзон салгагч, нум унтраах камер; Icn 6 кА");
  const rcdM = mcbModel(X, 2, { label: "RCD 30mA", h: 0.9, c: "#f1f5f9" }); rcdM.g.scale.setScalar(S); rcdM.g.position.set(-4.3, 1.0, -2.6); X.g.add(rcdM.g); X.tag(rcdM.g, "RCD (IEC 61008): нийлбэр гүйдлийн трансформатор, IΔn = 30 мА, «T» туршилтын товч");
  const tb = pbtn(X, "#f59e0b", { r: 0.06 }); tb.g.position.set(-4.12, 2.4, -2.6 + 0.68 * S / 2 + 0.02); X.g.add(tb.g);
  // зүсэлт: MCB-ийн дотоод (томруулсан, ил тод их бие)
  const inner = new T.Group(); inner.position.set(-2.4, 0.9, -1.9); X.g.add(inner);
  const shell = X.rbox(1.0, 2.0, 1.2, 0.04, own(X, "#f8fafc", { op: 0.18 }), {}); inner.add(shell);
  const bimM = own(X, "#b45309", { m: 0.6, r: 0.4, e: "#ff5a1f", ei: 0 }), bim = new T.Group(); bim.position.set(-0.25, 0.4, 0.1); inner.add(bim);
  const bimS = X.box(0.06, 0.8, 0.14, bimM); bim.add(bimS);
  const coil = X.cyl(0.16, 0.16, 0.45, "#c2410c", { m: 0.6, seg: 18 }); coil.position.set(0.22, 1.25, 0.1); inner.add(coil);
  const plung = X.cyl(0.05, 0.05, 0.55, "#9ca3af", { m: 0.8, seg: 10 }); plung.position.set(0.22, 1.2, 0.1); inner.add(plung);
  const chute = new T.Group(); chute.position.set(0.05, 0.2, -0.3); inner.add(chute);
  for (let i = 0; i < 10; i++) { const p = X.box(0.6, 0.02, 0.35, "#6b7280", { m: 0.7 }); p.position.y = i * 0.045; chute.add(p); }
  const cmov = X.box(0.06, 0.5, 0.06, "#d97706", { m: 0.7 }); cmov.position.set(-0.1, 0.55, -0.3); inner.add(cmov);
  const arc = spark(X, 0.22, "#a5f3fc"); arc.g.position.set(0.05, 0.45, -0.3); inner.add(arc.g);
  X.tag(inner, "MCB-ийн зүсэлт: биметалл (I²t), соронзон ороомог + цохилтын саваа, 10 ган хавтгай нум унтраах камер");
  inner.visible = false;
  // ACB
  const acb = new T.Group(); acb.position.set(1.0, 0, -2.2); X.g.add(acb);
  acb.add(X.rbox(2.0, 2.6, 1.4, 0.05, "#334155", { r: 0.5 }));
  const fp = X.box(1.6, 1.8, 0.05, "#1f2937"); fp.position.set(0, 0.5, 0.71); acb.add(fp);
  const tu = X.screen(0.7, 0.5, { px: 280, bg: "#04110c", fg: "#7dffb2" }); tu.mesh.position.set(-0.35, 1.75, 0.75); acb.add(tu.mesh);
  const acbOn = pbtn(X, "#16a34a", { r: 0.08 }), acbOff = pbtn(X, "#dc2626", { r: 0.08 }); acbOn.g.position.set(0.35, 1.85, 0.74); acbOff.g.position.set(0.6, 1.85, 0.74); acb.add(acbOn.g, acbOff.g);
  const flag = own(X, "#dc2626", { e: "#dc2626", ei: 0.5 }), fl = new T.Mesh(new T.BoxGeometry(0.35, 0.18, 0.02), flag); fl.position.set(0.45, 1.45, 0.75); acb.add(fl);
  const acbL = X.text("ACB 630 A\nMicrologic LSIG", { w: 1.1, size: 40, color: "#e2e8f0" }); acbL.position.set(0, 0.9, 0.75); acb.add(acbL);
  for (let i = 0; i < 3; i++) { const b = X.box(0.18, 0.5, 0.12, "#b87333", { m: 0.8 }); b.position.set(-0.5 + i * 0.5, 2.6, -0.3); acb.add(b); }
  X.tag(acb, "Агаарын автомат таслуур (ACB) 630 А, электрон салгагч LSIG — дээд (оролтын) таслуур");
  // гүйдэл оруулагч
  const inj = X.device({ w: 2.2, h: 1.3, d: 1.4, color: "#e5e7eb", screen: { w: 1.6, h: 0.55, y: 0.92, bg: "#04110c", px: 320 }, label: "Гүйдэл оруулагч 0–20 кА" }); inj.g.position.set(-5.8, 0, 0.9); inj.g.rotation.y = 0.35; X.g.add(inj.g);
  X.tag(inj.g, "Анхдагч гүйдэл оруулах төхөөрөмж (primary injection), хугацаа хэмжигч 1 мс");
  const cblA = X.tube([[-5.2, 1.0, 0.5], [-5.0, 0.3, -0.8], [-5.4, 0.9, -2.2]], 0.06, "#111827"); X.g.add(cblA);
  const pul = pulses(X, [[-5.2, 1.0, 0.5], [-5.0, 0.35, -0.8], [-5.4, 0.9, -2.2]], 12, 0.07); X.g.add(pul.mesh);
  const bd = board(X, 5.2, 3.0, { px: 1150, y: 0.5 }); X.add(bd.g, 4.6, 0, -2.0, -0.3); X.tag(bd.g, "Самбар: хугацаа–гүйдлийн шинж (log–log), БЗ-ын долгион, RCD / LSIG");
  const lbD = X.label("", [-4.0, 3.45, -2.6]), lbI = X.label("", [-5.8, 1.6, 0.9]);

  function devName() { return X.p.dev === "mcb" ? `MCB ${X.p.curve}${X.p.In}` : X.p.dev === "rcd" ? `RCD ${X.p.rcdT}, 30 мА` : `ACB 630 A + MCB ${X.p.curve}${X.p.In}`; }
  function drawBoard() {
    const c = bd.scr.ctx, Wd = bd.scr.W, H = bd.scr.H;
    txt(c, "Хугацаа–гүйдлийн шинж — " + devName(), 18, 28, { f: F(23, 800) });
    const In = +X.p.In, ks = []; for (let k = 1.05; k <= 400; k *= 1.05) ks.push(k);
    const S1 = [{ pts: ks.map((k) => [k * In, bandMin(k)]).filter((p) => Number.isFinite(p[1])), c: "#94a3b8", w: 2 }, { pts: ks.map((k) => [k * In, bandMax(k)]).filter((p) => Number.isFinite(p[1])), c: "#475569", w: 2 },
      { pts: meas.filter((m) => m.dev !== "rcd" && Number.isFinite(m.t)).map((m) => [m.I, m.t]), c: "#e11d48", dots: 7, line: false }];
    if (X.p.dev === "acb") { const pts = []; for (let I = 1.21 * ls.Ir * ACB_IN; I < 40000; I *= 1.03) { const t = acbT(I); if (Number.isFinite(t)) pts.push([I, t]); } S1.push({ pts, c: "#2563eb", w: 3 }); }
    gplot(c, 10, 46, 660, H - 56, S1, { logx: true, logy: true, xr: [In, X.p.dev === "acb" ? 40000 : In * 60], yr: [0.003, 10000], yt: [0.01, 0.1, 1, 10, 100, 1000], xt: [1, 10, 100, 1000, 1e4].filter((v) => v >= In && v <= (X.p.dev === "acb" ? 40000 : In * 60)), xl: "I, А", yl: "t, с", fs: 16,
      lines: X.p.dev === "acb" ? [{ x: +X.p.Isc * 1000, n: `I_k ${X.p.Isc} кА`, c: "#7c3aed" }] : [{ x: MAG[X.p.curve][0] * In, n: MAG[X.p.curve][0] + "·In", c: "#f59e0b" }, { x: MAG[X.p.curve][1] * In, n: MAG[X.p.curve][1] + "·In", c: "#dc2626" }] });
    // БЗ-ын долгион
    const x0 = 690, w = Wd - x0 - 12;
    if (wave) { gplot(c, x0, 46, w, 300, [{ pts: wave.pp, c: "#94a3b8", dash: [6, 4] }, { pts: wave.pts, c: "#e11d48" }], { xr: [0, 20], xl: "t, мс", yl: "i, кА", fs: 15 });
      txt(c, `I_k ${wave.Ik} кА: оргил ${nf(wave.pk / 1000, 2)} кА (хүлээгдэж ${nf(wave.ipk, 2)}), I²t ${nf(wave.I2t / 1000, 1)}·10³ А²с, тасалсан ${wave.tc > 0 ? nf(wave.tc * 1000, 1) + " мс" : "—"}`, x0, 362, { f: F(15, 800), c: "#7c2d12" }); }
    else txt(c, "«БЗ туршилт» — нум унтраах камерын гүйдэл хязгаарлалт", x0 + 10, 160, { f: F(17, 700), c: "#64748b" });
    // RCD / LSIG мэдээлэл
    const y0 = 395; rr(c, x0, y0, w, H - y0 - 12, 10); c.fillStyle = "#0b1220"; c.fill();
    const L = X.p.dev === "rcd" ? (() => { const r = rcd(+X.p.leak, X.p.wave); return [["Төрөл", `${X.p.rcdT} (${{ AC: "синус", A: "синус + импульст DC", B: "бүх төрөл, гөлгөр DC" }[X.p.rcdT]})`], ["Алдагдлын гүйдэл", `${X.p.leak} мА, ${{ sin: "синус", pdc: "импульст DC", dc: "гөлгөр DC" }[X.p.wave]}`], ["Ажиллах босго", Number.isFinite(r.thr) ? nf(r.thr, 1) + " мА" : "МЭДРЭХГҮЙ!"], ["Салгах хугацаа", Number.isFinite(r.t) ? nf(r.t * 1000, 0) + " мс (≤ 300 мс @IΔn)" : "ажиллахгүй"], ["Хүний биеэр (1 кОм)", nf(230 / 1000 * 1000, 0) + " мА → IEC 60479 AC-4 бүс"]]; })()
      : X.p.dev === "acb" ? [["L: Ir · tr", `${ls.Ir}·In = ${nf(ls.Ir * ACB_IN, 0)} А · ${ls.tr} с @6Ir`], ["S: Isd · tsd", `${ls.Isd}·Ir = ${nf(ls.Isd * ls.Ir * ACB_IN, 0)} А · ${ls.tsd} с`], ["I: Ii", ls.Ii ? `${ls.Ii}·In = ${nf(ls.Ii * ACB_IN, 0)} А` : "OFF"], ["G: Ig · tg", `${ls.Ig}·In = ${nf(ls.Ig * ACB_IN, 0)} А · ${ls.tg} с`], ["Сонгомол @ I_k", selTxt()]]
      : (() => { const d = inst(); return [["Соронзон босго (энэ хувь)", `${nf(d.Im, 2)}·In = ${nf(d.Im * +X.p.In, 0)} А`], ["Стандарт муж", `${MAG[X.p.curve][0]}–${MAG[X.p.curve][1]}·In`], ["1.13·In / 1.45·In", "≥ 1 ц ажиллахгүй / < 1 ц ажиллана"], ["Icn / Ics", "6 кА / 6 кА (анги 3)"], ["Биметалл θ", nf(theta * 100, 0) + " %"]]; })();
    L.forEach(([k, v], i) => { const y = y0 + 30 + i * (H - y0 - 40) / 5; txt(c, k, x0 + 14, y, { f: F(15, 700), c: "#94a3b8" }); txt(c, v, x0 + w - 14, y, { f: FM(15), c: "#7dffb2", a: "right" }); });
  }
  function selTxt() {
    const Ik = +X.p.Isc * 1000, d = mcbTrip(Ik / +X.p.In), tu = acbT(Ik);
    if (!Number.isFinite(tu)) return "ACB ажиллахгүй — бүрэн сонгомол";
    return tu > d.t + 0.05 ? `сонгомол (MCB ${nf(d.t * 1000, 0)} мс < ACB ${nf(tu * 1000, 0)} мс)` : `СОНГОМОЛ БИШ (ACB ${nf(tu * 1000, 0)} мс)`;
  }
  function runTest(kind) {
    if (anim) return; const dev = X.p.dev, In = +X.p.In;
    if (kind === "sc") { const w = scTest(+X.p.Isc), ok = +X.p.Isc <= 6 || dev === "acb"; wave = w; arc.hit(1.3);
      if (dev === "acb") { const Ik = +X.p.Isc * 1000, d = mcbTrip(Ik / In), tu = acbT(Ik), sel = !Number.isFinite(tu) || tu > d.t + 0.05;
        if (+X.p.Isc > 6) { closed.mcb = false; closed.acb = !Number.isFinite(tu) ? true : false; X.note(`I_k ${X.p.Isc} кА > MCB-ийн Icn 6 кА — MCB-г ACB «нөөцөөр» хамгаалав (каскад)`, true); }
        else { closed.mcb = false; if (!sel) closed.acb = false; }
        X.row([devName(), "БЗ " + X.p.Isc + " кА", nf(Ik, 0), nf(d.t * 1000, 1) + " мс", Number.isFinite(tu) ? nf(tu * 1000, 0) + " мс" : "∞", sel ? "сонгомол" : "СОНГОМОЛ БИШ", "—"]);
        X.result(`<b>Сонгомол ажиллагаа @ I_k = ${X.p.Isc} кА:</b> доод MCB ${nf(d.t * 1000, 1)} мс, дээд ACB ${Number.isFinite(tu) ? nf(tu * 1000, 0) + " мс" : "ажиллахгүй"} → ${sel ? "<b style='color:#16a34a'>зөвхөн MCB таслав</b>" : "<b style='color:#dc2626'>ACB мөн таслав — бүх хэрэглэгч тасарлаа</b>; S-шатыг (tsd ≥ 0.1 с) ашиглаж, Ii-г I_k-ээс дээш эсвэл OFF болго"}.`); X.step(6); }
      else { closed.mcb = false; meas.push({ dev, I: +X.p.Isc * 1000, t: Math.max(0.002, w.tc) });
        X.row([devName(), "БЗ " + X.p.Isc + " кА", nf(+X.p.Isc * 1000, 0), w.tc > 0 ? nf(w.tc * 1000, 1) + " мс" : "—", nf(w.pk / 1000, 2) + " кА", nf(w.I2t, 0), ok ? (w.I2t <= cls3() ? "анги 3 ✓" : "I²t их") : "Icn ХЭТЭРСЭН!"]);
        X.result(ok ? `<b>Гүйдэл хязгаарлалт:</b> нум ${nf((w.tc - 0.0012) * 1000, 1)} мс-д хавтгайнуудад хуваагдаж U_нум > u_сүлжээ болсноор гүйдлийг байгалийн тэгээс өмнө тасалсан: оргил ${nf(w.pk / 1000, 2)} кА (хүлээгдэж байсан ${nf(w.ipk, 2)} кА), I²t = ${nf(w.I2t, 0)} А²с (анги 3 хязгаар ≈ ${nf(cls3(), 0)}).`
          : `<b style='color:#dc2626'>I_k = ${X.p.Isc} кА > Icn = 6 кА:</b> таслуур нумыг найдвартай унтрааж чадахгүй (контакт гагнагдах, их бие хагарах) — дээд талд нөөц гал хамгаалагч / таслуур (IEC 60947-2 Annex A) шаардлагатай.`); X.step(4); }
      dirty = true; return;
    }
    if (kind === "test") {
      if (dev === "rcd") { const r = rcd(+X.p.leak, X.p.wave); if (Number.isFinite(r.t)) closed.rcd = false; X.row([devName(), `IΔ ${X.p.leak} мА ${X.p.wave}`, nf(+X.p.leak, 0) + " мА", Number.isFinite(r.t) ? nf(r.t * 1000, 0) + " мс" : "ажиллаагүй", nf(r.thr, 1) + " мА", "—", Number.isFinite(r.t) ? (r.t <= 0.3 ? "≤ 300 мс ✓" : "удаан") : "АЮУЛТАЙ"]); X.step(5); dirty = true; return; }
      const k = +X.p.k, I = k * (dev === "acb" ? ls.Ir * ACB_IN / In : 1) * In;
      const res = dev === "acb" ? { t: acbT(k * ls.Ir * ACB_IN), by: "ACB" } : mcbTrip(k, R.g() * 0.03);
      anim = { t: 0, T: res.t, by: res.by, k, I: dev === "acb" ? k * ls.Ir * ACB_IN : I, dev }; theta = 0; return;
    }
  }
  function finishTest() {
    const a = anim; anim = null; const ok = Number.isFinite(a.T) && a.T < 3600;
    if (ok) { if (a.dev === "acb") closed.acb = false; else closed.mcb = false; meas.push({ dev: a.dev, I: a.I, t: a.T }); X.plot(0, a.k, a.T); }
    const inBand = a.dev === "mcb" ? (ok ? a.T >= bandMin(a.k) * 0.98 && a.T <= bandMax(a.k) * 1.02 : a.k <= 1.13 || bandMax(a.k) === Infinity) : true;
    X.row([devName(), nf(a.k, 2) + (a.dev === "acb" ? "·Ir" : "·In"), nf(a.I, 0), ok ? (a.T < 1 ? nf(a.T * 1000, 0) + " мс" : nf(a.T, 1) + " с") : "> 1 ц", a.by, "—", inBand ? "муж дотор ✓" : "МУЖААС ГАДУУР"]);
    X.step(a.by === "соронзон" ? 3 : 2); dirty = true;
  }
  function renderUI() {
    if (X.p.dev !== "acb") { X.ui(""); return; }
    const sel = (k, n, f) => `<label class="lab-pr"><span>${n}</span><select data-ls="${k}">${LS[k].map((v) => `<option value="${v}" ${+v === +ls[k] ? "selected" : ""}>${f(v)}</option>`).join("")}</select></label>`;
    const box = X.ui(`<section class="lab-tblsec"><h4>ACB электрон салгагч (LSIG)</h4>${sel("Ir", "L: Ir (×In)", (v) => v + "·In")}${sel("tr", "L: tr @ 6·Ir", (v) => v + " с")}${sel("Isd", "S: Isd (×Ir)", (v) => v + "·Ir")}${sel("tsd", "S: tsd", (v) => v + " с")}${sel("Ii", "I: Ii (×In)", (v) => v ? v + "·In" : "OFF")}${sel("Ig", "G: Ig (×In)", (v) => v + "·In")}${sel("tg", "G: tg", (v) => v + " с")}</section>`);
    box.querySelectorAll("[data-ls]").forEach((el) => el.addEventListener("change", () => { ls[el.dataset.ls] = +el.value; X.step(6); dirty = true; X.sync(); }));
  }
  const I = {
    title: "Автомат таслуур: B/C/D шинж, дулааны ба соронзон салгагч, RCD, нум унтраах, таслах чадвар, ACB-ийн LSIG, сонгомол ажиллагаа",
    goal: "IEC 60898-1 MCB-ийн <b>хугацаа–гүйдлийн шинж</b>ийг (B, C, D) анхдагч гүйдэл оруулж туршин стандартын мужтай харьцуулах; <b>биметалл (I²t)</b> ба <b>цахилгаан соронзон</b> салгагчийн бүсийг ялгах; нум унтраах камерын <b>гүйдэл хязгаарлалт</b>, Icn/Ics; RCD-ийн төрөл (AC/A/B), ажиллах гүйдэл ба хугацаа; <b>ACB LSIG</b> тохиргоогоор дээд/доод таслуурын <b>сонгомол ажиллагаа</b>г хангах.",
    kit: ["MCB B/C/D 6–63 А (IEC 60898-1, Icn 6 кА)", "RCD 2P 40 А, IΔn 30 мА, төрөл AC/A/B (IEC 61008/62423)", "ACB 630 А, электрон салгагч LSIG (IEC 60947-2)", "Анхдагч гүйдэл оруулагч 0–20 кА, хугацаа хэмжигч", "RCD тестер (синус, импульст DC, гөлгөр DC)", "Осциллограф, Роговскийн ороомог"],
    theory: "<p><b>MCB (IEC 60898-1):</b> 1.13·In — 1 ц ажиллахгүй, 1.45·In — 1 ц дотор; 2.55·In — 1–60 с (In ≤ 32 А) / 1–120 с. Соронзон шуурхай салгагч: <b>B</b> 3–5·In, <b>C</b> 5–10·In, <b>D</b> 10–20·In (доод хязгаарт t &gt; 0.1 с, дээд хязгаарт t &lt; 0.1 с).</p>" +
      "<p><b>Биметалл:</b> θ′ = (k² − θ)/τ, k = I/In → t = τ·ln(k²/(k² − k<sub>c</sub>²)) — I²t ≈ const (их гүйдэлд). <b>Соронзон:</b> F ∝ (N·I)² — босгоос дээш 5–10 мс-д цохилтын саваа түгжээг суллана.</p>" +
      "<p><b>Нум унтраах:</b> контакт салахад нум ган хавтгайнуудад (N) татагдан хуваагдаж U<sub>нум</sub> ≈ N·(20–25) В; U<sub>нум</sub> &gt; u<sub>сүлжээ</sub> болмогц L·di/dt &lt; 0 → гүйдэл байгалийн тэгээс өмнө тасарна: оргил ба <b>I²t</b> багасна (энерги хязгаарлалтын анги 3). <b>Icn/Icu</b> — таслах чадвар, <b>Ics</b> — ашиглалтын (дахин ажиллах) таслах чадвар.</p>" +
      "<p><b>RCD:</b> нийлбэр гүйдлийн трансформатор I<sub>L</sub> + I<sub>N</sub> = I<sub>Δ</sub>; ажиллах муж 0.5–1·IΔn; хугацаа IΔn-д ≤ 300 мс, 5·IΔn-д ≤ 40 мс. Төрөл AC — зөвхөн синус; A — + импульст DC (0.35–1.4·IΔn); B — гөлгөр DC (давтамж хувиргагч, EV цэнэглэгч). Гөлгөр DC &gt; 6 мА нь A төрлийн цөмийг ханааж «сохолно».</p>" +
      "<p><b>ACB LSIG:</b> L — урт хугацаа (I²t, tr @ 6·Ir), S — богино хугацааны саатал (Isd, tsd), I — шуурхай (Ii), G — газардлага (Ig, tg). <b>Сонгомол:</b> доод таслуур дээдээсээ өмнө (Δt ≥ 0.1 с) тасална; I<sub>k</sub> &lt; Ii (эсвэл Ii = OFF) байх.</p>",
    safety: "Гүйдэл оруулах туршилтыг хаалттай стенд дээр, хамгаалалтын хаалт ба нүүрний хамгаалалттай; БЗ-ын туршилтын үеэр нум, хайлсан металл цацрах эрсдэл; RCD-ийн туршилтыг хүний биеэр хэзээ ч хийхгүй — RCD 30 мА бол нэмэлт хамгаалалт, үндсэн хамгаалалтыг орлохгүй.",
    steps: ["Таслуурын төрөл, шинж (B/C/D), In-ийг сонгож паспортын өгөгдлийг унших", "1.13, 1.45, 2.55·In-д дулааны салгагчийг туршиж хугацааг хэмжих", "Соронзон салгагчийн босгыг (k-г алхамчлан өсгөх) олох", "БЗ туршилт: нум унтраах, гүйдэл хязгаарлалт, I²t; Icn-ээс их I_k-ийн аюул", "RCD: синус / импульст DC / гөлгөр DC алдагдал, AC/A/B төрлийн ялгаа, «T» товч", "ACB LSIG-ийг тохируулж MCB-тэй сонгомол ажиллагааг шалгах", "Үр дүнг хүснэгтээр дүгнэх"],
    params: [
      { k: "dev", n: "Туршилтын объект", opts: [["mcb", "MCB (IEC 60898-1)"], ["rcd", "RCD (алдагдлын гүйдлийн)"], ["acb", "ACB LSIG + доод MCB (сонгомол)"]], v: "mcb" },
      { k: "curve", n: "MCB шинж", opts: [["B", "B (3–5·In)"], ["C", "C (5–10·In)"], ["D", "D (10–20·In)"]], v: "C" },
      { k: "In", n: "MCB нэрлэсэн гүйдэл In", opts: [6, 10, 16, 20, 25, 32, 40, 63].map((v) => [v, v + " А"]), v: 16 },
      { k: "k", n: "Туршилтын гүйдэл k = I/In (ACB: I/Ir)", u: "×", min: 1, max: 25, step: 0.05, v: 2.55 },
      { k: "Isc", n: "БЗ-ын гүйдэл I_k", u: "кА", min: 0.5, max: 15, step: 0.5, v: 3 },
      { k: "leak", n: "Алдагдлын гүйдэл IΔ", u: "мА", min: 0, max: 300, step: 1, v: 30 },
      { k: "wave", n: "Алдагдлын долгион", opts: [["sin", "Синус 50 Гц"], ["pdc", "Импульст DC (шулуутгагч)"], ["dc", "Гөлгөр DC"]], v: "sin" },
      { k: "rcdT", n: "RCD төрөл", opts: [["AC", "AC"], ["A", "A"], ["B", "B"]], v: "AC" },
    ],
    actions: [{ k: "test", n: "Туршилт эхлүүлэх", icon: "play", pri: true }, { k: "sc", n: "БЗ туршилт (I_k)", icon: "zap" }, { k: "tb", n: "«T» товч (RCD)", icon: "check" }, { k: "cut", n: "Дотоод бүтэц", icon: "eye" }, { k: "rst", n: "Таслуурыг асаах", icon: "reset" }],
    chart: { x: "I / In (ACB: I / Ir)", y: "t, с (log)", type: "scatter", logy: true, series: [{ n: "Хэмжилт", c: "#e11d48" }], xr: [1, 25], yr: [0.001, 10000] },
    cols: ["Объект", "Туршилт", "I, А", "t", "Салгагч / I_pk", "I²t, А²с", "Дүгнэлт"],
    view: { pos: [-0.6, 5.4, 11.6], target: [-0.6, 1.6, -1.2] },
    reset() { meas = []; wave = null; anim = null; theta = 0; closed = { mcb: true, rcd: true, acb: true }; X.plotClear(); X.result(null); renderUI(); I.onParam("dev", X.p.dev); dirty = true; },
    onParam(k, v) {
      if (k === "dev") { renderUI(); X.step(0); }
      mcbLbl.set([X.p.curve + X.p.In]);
      if (k === "curve" || k === "In") { meas = meas.filter((m) => m.dev !== "mcb"); X.plotClear(); }
      dirty = true;
    },
    onAction(k) {
      if (k === "test") { if (X.p.dev === "mcb" && !closed.mcb || X.p.dev === "acb" && !closed.acb || X.p.dev === "rcd" && !closed.rcd) { X.note("Таслуур салсан байна — «Таслуурыг асаах»", true); return; } runTest("test"); }
      else if (k === "sc") { if (!closed.mcb) { X.note("MCB салсан — асаана", true); return; } runTest("sc"); }
      else if (k === "tb") { if (X.p.dev !== "rcd") { X.note("«T» товч — RCD-д", true); return; } tb.press(true); setTimeout(() => tb.press(false), 300); const t = rcd(60, "sin").t; if (closed.rcd) { closed.rcd = false; X.row([devName(), "«T» товч (≈ 2·IΔn)", "60 мА", nf(t * 1000, 0) + " мс", "—", "—", "механизм ✓ (6 сар тутам)"]); X.step(5); } }
      else if (k === "cut") { cut = !cut; inner.visible = cut; X.act("cut", { on: cut }); }
      else if (k === "rst") { closed = { mcb: true, rcd: true, acb: true }; theta = 0; X.note("Таслуурууд асаалттай"); }
      dirty = true;
    },
    tick(dt) {
      if (anim) { const a = anim, Tvis = Number.isFinite(a.T) ? Math.min(a.T, 3600) : 3600, sp = Tvis > 2 ? Tvis / 2.5 : 1; a.t += dt * sp; theta = Number.isFinite(a.T) ? clamp(a.t / a.T, 0, 1) : clamp(a.t / 3600, 0, 0.9);
        if (a.t >= Tvis) finishTest(); }
      else theta = Math.max(0, theta - dt * 0.2);
      mcb.set(closed.mcb); rcdM.set(closed.rcd); fl.visible = !closed.acb; flag.emissiveIntensity = closed.acb ? 0 : 0.8;
      bim.rotation.z = -theta * 0.35; bimM.emissiveIntensity = theta * 0.8; plung.position.y = 1.2 - (anim && anim.by === "соронзон" ? 0.15 : 0); cmov.rotation.z = closed.mcb ? 0 : 0.5; arc.tick(dt);
      pul.set(!!anim, 0.5 + (anim ? Math.log10(anim.k + 1) : 0)); pul.tick(dt);
      if (gB(dt) || dirty) { dirty = false; bd.scr.set(() => drawBoard());
        const ttl = anim ? `${nf(anim.I, 0)} А · ${anim.t < 1 ? nf(anim.t * 1000, 0) + " мс" : nf(anim.t, 1) + " с"}` : last || "Бэлэн";
        inj.scr.set([X.p.dev === "rcd" ? `IΔ ${X.p.leak} мА` : `I = ${nf((X.p.dev === "acb" ? ls.Ir * ACB_IN : +X.p.In) * +X.p.k, 0)} А`, ttl]);
        tu.set([`Ir ${ls.Ir} tr ${ls.tr}`, `Isd ${ls.Isd} tsd ${ls.tsd}`, `Ii ${ls.Ii || "OFF"} Ig ${ls.Ig}`, closed.acb ? "READY" : "TRIP"]);
        setL(lbD, `${devName()} — ${X.p.dev === "rcd" ? (closed.rcd ? "асаалттай" : "САЛСАН") : X.p.dev === "acb" ? (closed.acb ? "ACB асаалттай" : "ACB САЛСАН") : (closed.mcb ? "асаалттай" : "САЛСАН")}`);
        setL(lbI, anim ? "Гүйдэл оруулж байна…" : "Гүйдэл оруулагч"); }
    },
    read() {
      const d = inst(), r = rcd(+X.p.leak, X.p.wave), k = +X.p.k, mt = mcbTrip(k);
      return [["Объект", devName()], ["Төлөв (MCB/RCD/ACB)", ["mcb", "rcd", "acb"].map((q) => closed[q] ? "▣" : "□").join(" ")], ["Туршилтын гүйдэл", nf(k * (X.p.dev === "acb" ? ls.Ir * ACB_IN : +X.p.In), 0), "А"], ["Хүлээгдэх t (MCB)", Number.isFinite(mt.t) ? (mt.t < 1 ? nf(mt.t * 1000, 0) + " мс" : nf(mt.t, 1) + " с") : "∞", mt.by],
        ["Стандарт муж (MCB)", `${Number.isFinite(bandMin(k)) ? nf(bandMin(k), 3) : "∞"} … ${Number.isFinite(bandMax(k)) ? nf(bandMax(k), 2) : "∞"} с`], ["Соронзон босго", `${nf(d.Im, 2)}·In = ${nf(d.Im * +X.p.In, 0)} А`], ["Биметалл θ", nf(theta * 100, 0), "%"],
        ["RCD босго / t", `${Number.isFinite(r.thr) ? nf(r.thr, 1) + " мА" : "мэдрэхгүй"} / ${Number.isFinite(r.t) ? nf(r.t * 1000, 0) + " мс" : "—"}`], ["БЗ: I_pk / I²t", wave ? `${nf(wave.pk / 1000, 2)} кА / ${nf(wave.I2t, 0)} А²с` : "—"], ["Анги 3 хязгаар (ойролц.)", nf(cls3(), 0), "А²с"],
        ["ACB @ I_k", X.p.dev === "acb" ? (Number.isFinite(acbT(+X.p.Isc * 1000)) ? nf(acbT(+X.p.Isc * 1000) * 1000, 0) + " мс" : "∞") : "—"], ["Сонгомол", X.p.dev === "acb" ? selTxt() : "—"]];
    },
    busy: () => !!anim,
    snap: () => ({ ls, meas, closed, cut }),
    load(s) { if (!s) return; if (s.ls) ls = Object.assign({}, ls, s.ls); if (Array.isArray(s.meas)) meas = s.meas; if (s.closed) closed = Object.assign({}, closed, s.closed); cut = !!s.cut; inner.visible = cut; renderUI(); dirty = true; },
  };
  shadow(acb);
  return I;
};

/* ======================= sens — цахилгаан хэмжилтийн мэдрэгч ======================= */
ME.sens = (X) => {
  const W = TAU * 50, N = 40; // ТТ 200/5 А
  const CT = { m05: { n: "0.5 FS5, 10 ВА (хэмжилтийн)", Rct: 0.15, VA: 10, FS: 5, Im0: 0.05, Isat: 0.1, Rc: 370 }, p5: { n: "5P20, 15 ВА (хамгаалалтын)", Rct: 0.25, VA: 15, FS: 20, Im0: 0.08, Isat: 0.1, Rc: 600 } };
  const SN = { ct: "Гүйдлийн трансформатор 200/5 А", vt: "Хүчдэлийн трансформатор 10 000/100 В", hall: "Холлын гүйдлийн мэдрэгч (нээлттэй хүрд) ±50 А", rog: "Роговскийн ороомог + интегратор", enc: "Инкрементал энкодер 1024 имп/эрг" };
  const R = rng(8080), gB = gate(5);
  let sim = null, dirty = true, recalc = true, hallZero = null, recs = [], ph = 0, encCnt = 0, encAcc = 0;
  const ct = () => CT[X.p.cls] || CT.m05, Rbn = () => ct().VA / 25, Vk = () => ct().FS * 5 * (ct().Rct + Rbn());
  const imag = (lam, lk) => { const x = lam / lk, c = ct(); return c.Im0 * x + c.Isat * Math.sign(x) * Math.pow(Math.abs(x), 13); };
  const dimag = (lam, lk) => { const x = lam / lk, c = ct(); return (c.Im0 + 13 * c.Isat * Math.pow(Math.abs(x), 12)) / lk; };
  // ТТ-ийн цаг хугацааны загвар: dλ/dt = R_tot·(i₁/N − i_m(λ)), ухрах Эйлер + Ньютон
  function simCT(Ip, burd, dcf, open) {
    const c = ct(), lk = Math.SQRT2 * Vk() / W, Rt0 = c.Rct + (open ? 2e4 : burd * Rbn()), Rt = Rt0 / (1 + Rt0 / c.Rc), I1 = Ip * 200, dt = 2e-5, n = Math.round(0.16 / dt), tau = 0.04;
    let lam = 0; const t = [], i1 = [], i2 = [], e = []; let emax = 0;
    for (let s = 0; s <= n; s++) {
      const tt = s * dt, ip = Math.SQRT2 * I1 * (Math.sin(W * tt - Math.PI / 2) + dcf * Math.exp(-tt / tau)) / N;
      let l = lam; for (let k = 0; k < 6; k++) { const f = l - lam - dt * Rt * (ip - imag(l, lk)), d = 1 + dt * Rt * dimag(l, lk); l -= f / d; }
      const de = (l - lam) / dt; lam = l; const is = ip - imag(lam, lk) - de / c.Rc; emax = Math.max(emax, Math.abs(de));
      if (s % 4 === 0) { t.push(tt * 1000); i1.push(ip); i2.push(open ? 0 : is); e.push(de); }
    }
    // сүүлийн үе (20 мс) дээр DFT — үндсэн гармоник
    const m = Math.round(0.02 / (dt * 4)), a = t.length - m; let r1 = 0, x1 = 0, r2 = 0, x2 = 0, pk = 0;
    for (let k = a; k < t.length; k++) { const th = W * t[k] / 1000; r1 += i1[k] * Math.cos(th); x1 += i1[k] * Math.sin(th); r2 += i2[k] * Math.cos(th); x2 += i2[k] * Math.sin(th); }
    for (let k = 0; k < t.length; k++) pk = Math.max(pk, Math.abs(i2[k] - i1[k]));
    const A1 = Math.hypot(r1, x1), A2 = Math.hypot(r2, x2), eps = (A2 / Math.max(1e-9, A1) - 1) * 100;
    let dph = (Math.atan2(r2, x2) - Math.atan2(r1, x1)) * 180 / Math.PI * 60; if (dph > 10800) dph -= 21600; if (dph < -10800) dph += 21600;
    return { t, i1, i2, e, eps: open ? -100 : eps, dph: open ? 0 : dph, epk: pk / (Math.SQRT2 * I1 / N) * 100, emax, Es: A2 * (c.Rct + burd * Rbn()) / Math.SQRT2 * 2 / m };
  }
  function excit() { const lk = Math.SQRT2 * Vk() / W, out = []; for (let V = Vk() * 0.02; V <= Vk() * 1.8; V *= 1.12) { const lp = Math.SQRT2 * V / W; let s = 0; for (let k = 0; k < 64; k++) { const im = imag(lp * Math.sin(k / 64 * TAU), lk); s += im * im; } out.push([Math.sqrt(s / 64), V]); } return out; }
  const vtErr = (u, b) => { const sat = u > 1.9 ? (u - 1.9) * 8 : 0; return { eps: 0.22 - 0.5 * b - sat, dph: 4 + 14 * b }; };
  const hallOut = (I, T) => { const s = 0.0125 * (1 + 0.0005 * (T - 25)), off = hallZero == null ? 0.003 + 0.00015 * (T - 25) : 0.00015 * (T - hallZero); return 2.5 + s * I + off; };
  const rogErr = (dcf) => ({ eps: -0.3 + R.g() * 0.05, dcLost: dcf });

  /* ---- 3D: шинэ стенд ---- */
  const bar = X.box(9.0, 0.12, 0.35, "#b87333", { m: 0.85, r: 0.3 }); X.add(bar, -0.4, 1.05, 0.2); X.tag(bar, "Анхдагч шин (зэс 60×10 мм) — гүйдэл оруулагчаас");
  [-4.6, 3.8].forEach((x) => { const s = X.cyl(0.08, 0.1, 1.0, "#8a5a3c", { seg: 12 }); X.add(s, x, 0.05, 0.2); });
  const src = X.device({ w: 2.0, h: 1.3, d: 1.2, color: "#e5e7eb", screen: { w: 1.4, h: 0.5, y: 0.95, bg: "#04110c", px: 280 }, label: "Гүйдэл оруулагч 0–5 кА" }); src.g.position.set(-6.4, 0, 0.6); X.g.add(src.g);
  const ctG = new T.Group(); ctG.position.set(-2.6, 1.11, 0.2); X.g.add(ctG);
  const ring = new T.Mesh(new T.TorusGeometry(0.5, 0.2, 16, 40), X.mat("#374151", { r: 0.5 })); ring.rotation.y = Math.PI / 2; ctG.add(ring);
  const tbx = X.box(0.4, 0.3, 0.3, "#1f2937"); tbx.position.set(0, -0.95, 0.0); ctG.add(tbx);
  const link = X.box(0.32, 0.05, 0.06, "#facc15", { m: 0.7 }); link.position.set(0, -0.62, 0.17); ctG.add(link);
  const sp = spark(X, 0.15, "#c4b5fd"); sp.g.position.set(0, -0.7, 0.2); ctG.add(sp.g);
  X.tag(ctG, "ТТ 200/5 А (S1–S2): хоёрдогчийг ачаалалгүй үед ЗААВАЛ богиносгоно (шар холбоос)");
  const vt = new T.Group(); vt.position.set(-4.6, 0, -1.6); X.g.add(vt); vt.add(X.rbox(0.9, 1.1, 0.7, 0.08, "#9a3412", { r: 0.5 })); const vb = bushing(X, 0.5, 0.06); vb.position.set(0, 1.1, 0); vt.add(vb); X.tag(vt, "Хүчдэлийн ТТ 10 кВ / 100 В, анги 0.5, 50 ВА (цутгамал давирхай)");
  const hall = new T.Group(); hall.position.set(0.0, 1.11, 0.2); X.g.add(hall); const hb = X.rbox(0.7, 0.9, 0.5, 0.05, "#111827", { r: 0.4 }); hb.position.y = -0.45; hall.add(hb); const hw = X.box(0.4, 0.3, 0.52, "#0b0b0b"); hw.position.y = -0.15; hall.add(hw); X.tag(hall, "Холлын мэдрэгч (нээлттэй хүрд): ферритийн хүрдний завсар дахь Холлын элемент, 0–5 В гаралт, DC–50 кГц");
  const rog = new T.Mesh(new T.TorusGeometry(0.45, 0.04, 10, 48), X.mat("#2563eb", { r: 0.4 })); rog.rotation.y = Math.PI / 2; rog.position.set(1.6, 1.11, 0.2); X.g.add(rog); X.tag(rog, "Роговскийн ороомог (агаарын цөмтэй, уян): v = M·di/dt → интегратор");
  const integ = X.box(0.4, 0.25, 0.3, "#1e3a8a"); X.add(integ, 1.6, 0.05, 1.0); X.g.add(X.tube([[1.6, 0.66, 0.2], [1.6, 0.35, 0.7], [1.6, 0.3, 1.0]], 0.015, "#1e40af"));
  const em = new T.Group(); em.position.set(4.6, 0, 1.4); X.g.add(em); const MB = motorBody(X, 0.32, 0.8, "#475569", { shaftL: 0.3, shaftR: 0.04 }); em.add(MB.g);
  const [dcv, dcx] = canvas(256, 256); dcx.fillStyle = "#e5e7eb"; dcx.beginPath(); dcx.arc(128, 128, 126, 0, TAU); dcx.fill(); dcx.fillStyle = "#111827"; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; dcx.save(); dcx.translate(128, 128); dcx.rotate(a); dcx.fillRect(100, -3, 22, 6); dcx.restore(); } dcx.beginPath(); dcx.arc(128, 128, 20, 0, TAU); dcx.fill();
  const disk = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.02, 48), [X.mat("#9ca3af"), new T.MeshBasicMaterial({ map: ctex(dcv) }), new T.MeshBasicMaterial({ map: ctex(dcv) })]); disk.rotation.z = Math.PI / 2; const dg = new T.Group(); dg.position.set(-0.6, 0.44, 0); em.add(dg); dg.add(disk);
  const head = X.box(0.12, 0.2, 0.12, "#dc2626"); head.position.set(-0.6, 0.66, 0.0); em.add(head); X.tag(em, "Инкрементал энкодер (оптик диск 1024 зураас, A/B 90°, Z) — хурд ба чиглэл");
  const osc = X.device({ w: 2.4, h: 1.6, d: 1.2, color: "#cbd5e1", screen: { w: 2.0, h: 1.0, y: 0.92, bg: "#05080f", px: 420 }, label: "Осциллограф" }); osc.g.position.set(-5.9, 0, 2.0); osc.g.rotation.y = 0.55; osc.g.scale.setScalar(0.85); X.g.add(osc.g);
  const bd = board(X, 5.0, 3.0, { px: 1100, y: 0.4 }); X.add(bd.g, 3.4, 0, -2.4, -0.15); X.tag(bd.g, "Самбар: долгион, алдааны муруй, соронзлолын (knee) муруй");
  const pul = pulses(X, [[-4.8, 1.2, 0.2], [3.8, 1.2, 0.2]], 22, 0.05); X.g.add(pul.mesh);
  const hl = X.cyl(0.95, 0.95, 0.02, own(X, "#fde047", { op: 0.35, e: "#fde047", ei: 0.8 }), { seg: 36 }); X.g.add(hl);
  const lbS = X.label("", [-2.6, 2.1, 0.2]);

  function compute() {
    const s = X.p.sens, Ip = +X.p.Ip, b = +X.p.burd / 100, dcf = +X.p.dc / 100;
    if (s === "ct") sim = Object.assign(simCT(Ip, b, dcf, !!X.p.open), { kind: "ct" });
    else if (s === "vt") { const u = clamp(Ip, 0.05, 2.5), e = vtErr(u, b); sim = { kind: "vt", eps: e.eps, dph: e.dph, U1: u * 10000, U2: u * 100 * (1 + e.eps / 100) };
      if (u > 1.9) X.note("U > 1.9·Uн — ХТТ ханана (ферорезонансын эрсдэл)", true); }
    else if (s === "hall") { const I = Ip * 50, T = +X.p.temp, vo = hallOut(I * (1 - dcf) + I * dcf, T), Im = (vo - 2.5) / 0.0125; sim = { kind: "hall", I, vo, Im, eps: (Im - I) / Math.max(0.5, Math.abs(I)) * 100, sat: Math.abs(I) > 75 }; if (sim.sat) sim.eps = -((Math.abs(I) - 75) / Math.abs(I)) * 100; }
    else if (s === "rog") { const I = Ip * 1000, e = rogErr(dcf); sim = { kind: "rog", I, Vr: 318e-9 * W * I, eps: e.eps, dcLost: dcf }; }
    else { const n = +X.p.rpm, ppr = 1024, cps = Math.abs(n) / 60 * ppr * 4, Tg = 0.01, nM = Math.floor(cps * Tg + R()) / (ppr * 4) / Tg * 60, fA = Math.abs(n) / 60 * ppr, clk = 1e7, cnt = fA > 0 ? Math.floor(clk / fA) : Infinity, nT = Number.isFinite(cnt) ? clk / cnt / ppr * 60 : 0;
      sim = { kind: "enc", n, fA, nM: nM * Math.sign(n), nT: nT * Math.sign(n), eM: n ? (nM - Math.abs(n)) / Math.abs(n) * 100 : 0, eT: n ? (nT - Math.abs(n)) / Math.abs(n) * 100 : 0, dir: n >= 0 ? "урагш (A нь B-ээс 90° түрүүлнэ)" : "ухрах (B түрүүлнэ)" }; }
    recalc = false; dirty = true;
  }
  const limits = () => X.p.cls === "p5" ? [[5, 3], [20, 3], [100, 1], [2000, 5]] : [[5, 1.5], [20, 0.75], [100, 0.5], [120, 0.5]];
  function sweep() {
    const s = X.p.sens; X.plotClear();
    if (s === "ct") { const L = X.p.cls === "p5" ? [5, 20, 50, 100, 200, 500, 1000, 1500, 2000, 2500] : [1, 5, 20, 50, 100, 120, 200, 500, 1000];
      X.chartCfg({ x: "I₁ / Iн, %", y: "ε, %", type: "both", series: [{ n: "ε(I)", c: "#e11d48" }, { n: "+хязгаар", c: "#94a3b8" }, { n: "−хязгаар", c: "#94a3b8" }], xr: [0, L[L.length - 1]], yr: [-12, 4] });
      L.forEach((p) => { const r = simCT(p / 100, +X.p.burd / 100, 0, false); X.plot(0, p, clamp(r.eps, -12, 4)); }); X.plotSet(1, limits().map(([x, y]) => [x, y])); X.plotSet(2, limits().map(([x, y]) => [x, -y]));
      X.result(`<b>Алдааны муруй (${ct().n}, ачаалал ${X.p.burd} %):</b> ${X.p.cls === "p5" ? "5P20 — 20·Iн хүртэл нийлмэл алдаа ≤ 5 %" : "0.5 FS5 — 5·Iн-ээс дээш санаатайгаар ханаж хэмжүүрийг хамгаална"}; ачааллыг өсгөхөд E_s = I₂·(R_ct + R_b) өсөж ханалт эрт эхэлнэ (бодит ALF = ALF_н·(R_ct + R_bн)/(R_ct + R_b) = ${nf(ct().FS * (ct().Rct + Rbn()) / (ct().Rct + +X.p.burd / 100 * Rbn()), 1)}).`); X.step(3); }
    else if (s === "vt") { X.chartCfg({ x: "S / Sн, %", y: "ε, %", type: "both", series: [{ n: "ε(S)", c: "#e11d48" }, { n: "δ/60, °", c: "#2563eb" }], xr: [0, 150], yr: [-1, 1] }); for (let b = 0.1; b <= 1.51; b += 0.1) { const e = vtErr(1, b); X.plot(0, b * 100, e.eps); X.plot(1, b * 100, e.dph / 60); } X.step(3); }
    else if (s === "hall") { X.chartCfg({ x: "T, °C", y: "Тэгийн шилжилт, А", type: "line", series: [{ n: "I = 0 үеийн заалт", c: "#e11d48" }], xr: [-20, 85] }); for (let T = -20; T <= 85; T += 5) X.plot(0, T, (hallOut(0, T) - 2.5) / 0.0125); X.step(4); }
    else if (s === "rog") { X.chartCfg({ x: "I, кА", y: "U_инт, В", type: "line", series: [{ n: "Роговский", c: "#2563eb" }, { n: "ТТ 0.5 (ханалт)", c: "#e11d48" }], xr: [0, 25] }); for (let k = 0; k <= 25; k += 1) { X.plot(0, k, k); const r = simCT(Math.max(0.01, k * 1000 / 200 / 25), 1, 0, false); X.plot(1, k, k * (1 + clamp(r.eps, -100, 5) / 100)); } X.step(4); }
    else { X.chartCfg({ x: "n, эрг/мин", y: "|алдаа|, %", type: "line", logy: true, series: [{ n: "M арга (Tg = 10 мс)", c: "#e11d48" }, { n: "T арга (10 МГц)", c: "#2563eb" }], xr: [0, 3000] });
      for (let n = 10; n <= 3000; n *= 1.25) { X.plot(0, n, Math.max(0.001, 100 * 60 / (4096 * 0.01) / n)); X.plot(1, n, Math.max(0.001, 100 * (n / 60 * 1024) / 1e7)); } X.step(5); }
  }
  function drawBoard() {
    const c = bd.scr.ctx, Wd = bd.scr.W, H = bd.scr.H, s = sim || {}; txt(c, SN[X.p.sens], 18, 28, { f: F(24, 800) });
    if (s.kind === "ct") {
      const k = (v) => v * N / 200; // анхдагч гүйдэл А → о.н.
      gplot(c, 10, 48, 660, H - 58, [{ pts: s.t.map((t, i) => [t, s.i1[i]]), c: "#94a3b8", w: 2 }, { pts: s.t.map((t, i) => [t, s.i2[i]]), c: "#e11d48", w: 3 }], { dark: true, xr: [0, 160], xl: "t, мс (i₁/N саарал, i₂ улаан)", yl: "А (хоёрдогч)", fs: 16 });
      const ex = excit(), vk = Vk(); gplot(c, 690, 48, Wd - 700, 330, [{ pts: ex, c: "#2563eb" }], { logx: true, logy: true, xr: [0.001, 100], yr: [0.1, 1000], xt: [0.001, 0.01, 0.1, 1, 10, 100], yt: [0.1, 1, 10, 100, 1000], xl: "I_e, А", yl: "U, В", fs: 14, lines: [{ y: vk, n: `V_k ≈ ${nf(vk, 1)} В`, c: "#e11d48" }] });
      void k; [["ε (харьцааны алдаа)", nf(s.eps, 2) + " %"], ["δ (фазын алдаа)", nf(s.dph, 0) + "′"], ["Агшин зуурын max алдаа", nf(s.epk, 1) + " %"], ["Ачаалал R_ct + R_b", nf(ct().Rct + (+X.p.burd / 100) * Rbn(), 2) + " Ом"], [X.p.open ? "НЭЭЛТТЭЙ хоёрдогч: U_max" : "U_хоёрдогч max", nf(s.emax, 0) + " В"]]
        .forEach(([a, b], i) => { const y = 410 + i * 46; txt(c, a, 700, y, { f: F(17, 700), c: "#334155" }); txt(c, b, Wd - 20, y, { f: FM(19), c: i === 4 && X.p.open ? "#dc2626" : "#0f172a", a: "right" }); });
    } else if (s.kind === "enc") {
      const fA = s.fA, Tw = fA > 0 ? Math.min(0.02, 6 / fA) : 0.02, pa = [], pb = []; for (let i = 0; i <= 600; i++) { const t = i / 600 * Tw, ph1 = (t * fA) % 1, ph2 = (t * fA + (s.n >= 0 ? -0.25 : 0.25) + 1) % 1; pa.push([t * 1000, ph1 < 0.5 ? 1.2 : 0.2]); pb.push([t * 1000, ph2 < 0.5 ? -0.3 : -1.3]); }
      gplot(c, 10, 48, Wd - 20, 330, [{ pts: pa, c: "#16a34a" }, { pts: pb, c: "#2563eb" }], { dark: true, yr: [-1.6, 1.6], xl: "t, мс (A — ногоон, B — цэнхэр)", yl: "", fs: 16 });
      [["f_A", nf(fA, 1) + " Гц"], ["Чиглэл", s.dir], ["M арга (Tg 10 мс, ×4)", nf(s.nM, 1) + " эрг/мин (" + nf(s.eM, 2) + " %)"], ["T арга (10 МГц тоолуур)", nf(s.nT, 2) + " эрг/мин (" + nf(s.eT, 4) + " %)"], ["Нарийвчлал ×4 декод", "4096 тоо/эрг = 0.088°"]].forEach(([a, b], i) => { const y = 410 + i * 46; txt(c, a, 30, y, { f: F(18, 700), c: "#334155" }); txt(c, b, Wd - 30, y, { f: FM(19), a: "right" }); });
    } else {
      const pts1 = [], pts2 = [], dcf = +X.p.dc / 100; for (let i = 0; i <= 400; i++) { const t = i / 400 * 0.04, a = Math.sin(W * t) * (1 - dcf) + dcf; pts1.push([t * 1000, a]);
        pts2.push([t * 1000, s.kind === "rog" ? Math.sin(W * t) * (1 - dcf) * (1 + (s.eps || 0) / 100) : s.kind === "hall" ? (s.sat ? clamp(a, -1.5 / Math.max(1, +X.p.Ip), 1.5 / Math.max(1, +X.p.Ip)) : a * (1 + (s.eps || 0) / 100)) : a * (1 + (s.eps || 0) / 100)]); }
      gplot(c, 10, 48, Wd - 20, 330, [{ pts: pts1, c: "#94a3b8", w: 2 }, { pts: pts2, c: "#e11d48", w: 3 }], { dark: true, yr: [-1.3, 1.3], xl: "t, мс (оролт саарал, гаралт улаан, о.н.)", yl: "", fs: 16 });
      const L = s.kind === "vt" ? [["U₁ / U₂", `${nf(s.U1, 0)} В / ${nf(s.U2, 2)} В`], ["ε", nf(s.eps, 3) + " %"], ["δ", nf(s.dph, 1) + "′"], ["Анги 0.5", "±0.5 %, ±20′ (25–100 % Sн)"], ["Ачаалал", X.p.burd + " % Sн"]]
        : s.kind === "hall" ? [["I оролт", nf(s.I, 1) + " А"], ["U_гаралт", nf(s.vo, 4) + " В (2.5 В + 12.5 мВ/А)"], ["Хэмжсэн I", nf(s.Im, 2) + " А"], ["Алдаа", nf(s.eps, 2) + " %" + (s.sat ? " (хүрд ханасан)" : "")], ["Тэг тохируулсан T", hallZero == null ? "үйлдвэрийн (3 мВ)" : hallZero + " °C"]]
        : [["I", nf(s.I, 0) + " А"], ["U_ороомог (50 Гц)", nf(s.Vr * 1000, 1) + " мВ"], ["Алдаа", nf(s.eps, 2) + " % (байрлал ±0.5 %)"], ["DC бүрдүүлэгч", s.dcLost > 0 ? "ХЭМЖИГДЭХГҮЙ (" + nf(s.dcLost * 100, 0) + " %)" : "байхгүй"], ["Ханалт", "үгүй (агаарын цөм) — 100 кА+"]];
      L.forEach(([a, b], i) => { const y = 410 + i * 46; txt(c, a, 30, y, { f: F(18, 700), c: "#334155" }); txt(c, b, Wd - 30, y, { f: FM(19), a: "right", c: "#0f172a" }); });
    }
  }
  function record() {
    const s = sim; if (!s) return;
    if (s.kind === "ct") { const lim = limits().find(([x]) => +X.p.Ip * 100 <= x), ok = lim ? Math.abs(s.eps) <= lim[1] : Math.abs(s.eps) <= 10;
      X.row(["ТТ " + X.p.cls, `${nf(+X.p.Ip * 200, 0)} А (${nf(+X.p.Ip * 100, 0)} %)`, X.p.open ? `НЭЭЛТТЭЙ: ${nf(s.emax, 0)} В` : `${nf(+X.p.Ip * 5 * (1 + s.eps / 100), 3)} А`, nf(s.eps, 2), nf(s.dph, 0) + "′", X.p.open ? "АЮУЛТАЙ" : ok ? "анги ✓" : "ангиас гадуур"]); X.step(1); }
    else if (s.kind === "vt") X.row(["ХТТ 0.5", nf(s.U1, 0) + " В", nf(s.U2, 2) + " В", nf(s.eps, 3), nf(s.dph, 1) + "′", Math.abs(s.eps) <= 0.5 && s.dph <= 20 ? "анги ✓" : "ангиас гадуур"]);
    else if (s.kind === "hall") X.row(["Холл", nf(s.I, 1) + " А, " + X.p.temp + " °C", nf(s.vo, 4) + " В", nf(s.eps, 2), "тэг @" + (hallZero == null ? "—" : hallZero + " °C"), Math.abs(s.eps) < 1 ? "±1 % ✓" : "тэг/дулааны шилжилт"]);
    else if (s.kind === "rog") X.row(["Роговский", nf(s.I, 0) + " А", nf(s.Vr * 1000, 1) + " мВ", nf(s.eps, 2), s.dcLost > 0 ? "DC алдагдсан" : "—", "ханахгүй"]);
    else X.row(["Энкодер", nf(s.n, 0) + " эрг/мин", `M ${nf(s.nM, 1)} / T ${nf(s.nT, 2)}`, `${nf(s.eM, 2)} / ${nf(s.eT, 4)}`, s.n >= 0 ? "урагш" : "ухрах", Math.abs(s.n) < 200 ? "бага хурдад T арга" : "их хурдад M арга"]);
    X.step(2);
  }
  const I = {
    title: "Цахилгаан мэдрэгч: гүйдлийн ба хүчдэлийн трансформатор (анги, ханалт, ALF), Холлын мэдрэгч, Роговскийн ороомог, энкодер",
    goal: "Гүйдлийн трансформаторын <b>харьцааны ба фазын алдаа</b>ыг гүйдэл, ачааллаас хамааруулан хэмжиж <b>нарийвчлалын анги</b> (0.5, 5P20)-тай харьцуулах; <b>ханалт</b>, DC бүрдүүлэгчийн нөлөө, <b>соронзлолын муруй (knee point)</b>, хоёрдогчийг нээх аюулыг харах; ХТТ-ийн ачааллын нөлөө; Холлын мэдрэгчийн DC хэмжилт ба дулааны шилжилт; Роговскийн ороомгийн ханалтгүй шинж; инкрементал энкодерын A/B квадратур, хурд хэмжих M/T аргын алдааг харьцуулах.",
    kit: ["ГТТ 200/5 А: 0.5 FS5 10 ВА ба 5P20 15 ВА", "ХТТ 10 000/100 В, анги 0.5, 50 ВА", "Холлын мэдрэгч ±50 А (нээлттэй хүрд), 0–5 В", "Роговскийн ороомог + интегратор (1 мВ/А)", "Инкрементал энкодер 1024 имп/эрг, A/B/Z", "Анхдагч гүйдэл оруулагч 0–5 кА, ачааллын хайрцаг", "Осциллограф, эталон ТТ (0.05 анги), CT анализатор"],
    theory: "<p><b>ГТТ:</b> I₂ = I₁/K<sub>n</sub> − I<sub>m</sub>; харьцааны алдаа ε = (K<sub>n</sub>·I₂ − I₁)/I₁·100 %, фазын алдаа δ (минут). IEC 61869-2 анги 0.5: ±1.5 % (5 %), ±0.75 % (20 %), ±0.5 % (100–120 %); δ ±90′/45′/30′. Хамгаалалтын <b>5P20</b>: 20·Iн-д нийлмэл алдаа ≤ 5 %.</p>" +
      "<p><b>Ханалт:</b> хоёрдогч ЭХХ E<sub>s</sub> = I₂·(R<sub>ct</sub> + R<sub>b</sub>) — урсгал λ = ∫e dt ≤ λ<sub>k</sub> (knee: U 10 % өсөхөд I<sub>e</sub> 50 % өсөх цэг). Бодит ALF′ = ALF·(R<sub>ct</sub> + R<sub>bн</sub>)/(R<sub>ct</sub> + R<sub>b</sub>). DC бүрдүүлэгч (τ = X/(ωR)) урсгалыг (1 + ωτ) дахин өсгөнө → эхний үеүдэд ханалт. Хэмжилтийн FS5 ТТ хэмжүүрийг хамгаалахын тулд санаатайгаар эрт ханана.</p>" +
      "<p><b>Хоёрдогчийг нээвэл</b> бүх анхдагч гүйдэл соронзлол болж хүрд ханан, урсгал огцом өөрчлөгдөх агшинд e = dλ/dt — <b>кВ-ын оргил</b> (тусгаарлага цохих, хүний амь, хүрд хэт халах). Тиймээс ачаалал салгахдаа эхлээд богиносгоно.</p>" +
      "<p><b>ХТТ:</b> ε, δ нь дотоод импедансын уналтаас: ачаалал өсөхөд ε буурна; 1.9·Uн (8 ц) хүртэл.</p>" +
      "<p><b>Холл:</b> U<sub>H</sub> = I<sub>c</sub>·B/(n·q·d) — DC ба AC (50 кГц), гальваник тусгаарлалт; тэгийн дулааны шилжилт (мВ/K) ба хүрдний гистерезис — тэг тохируулга. <b>Роговский:</b> v = μ₀·n·A·di/dt = M·di/dt, интеграл → i; агаарын цөм — ханалтгүй, шугаман (кА), гэхдээ DC хэмжихгүй.</p>" +
      "<p><b>Энкодер:</b> A/B 90° шилжсэн; ×4 декод → 4·PPR тоо/эрг; чиглэл — аль нь түрүүлэх. M арга: n = 60·N/(4·PPR·T<sub>g</sub>) (их хурдад нарийн), T арга: n = 60·f<sub>clk</sub>/(PPR·m) (бага хурдад нарийн).</p>",
    safety: "ГТТ-ийн хоёрдогчийг гүйдэлтэй үед ХЭЗЭЭ Ч бүү нээ — эхлээд туршилтын клеммээр богиносго; ХТТ-ийн хоёрдогчийг богиносгож болохгүй (гал хамгаалагчтай); анхдагч гүйдэл оруулагчийн шин халдаг; хоёрдогч хэлхээг нэг цэгт газардуулна.",
    steps: ["ТТ-ийн паспорт (харьцаа, анги, ВА, ALF/FS)-ыг унших", "Нэрлэсэн гүйдэл, ачаалалд ε ба δ-г хэмжиж бүртгэх", "Ачааллыг өөрчилж алдааны муруйг байгуулах; ангийн хязгаартай харьцуулах", "Соронзлолын муруйгаас V_k-г олж DC бүрдүүлэгчтэй ханалтыг ажиглах", "Холл ба Роговскийн мэдрэгчээр DC/их гүйдэл хэмжиж харьцуулах", "Энкодерын A/B дохио, чиглэл, M/T аргын алдаа", "Хоёрдогч нээлттэй үеийн аюулыг (кВ оргил) тайлбарлах"],
    params: [
      { k: "sens", n: "Мэдрэгч", opts: Object.entries(SN), v: "ct" },
      { k: "cls", n: "ГТТ-ийн ороомог", opts: Object.entries(CT).map(([k, v]) => [k, v.n]), v: "m05" },
      { k: "Ip", n: "Оролт (I₁/Iн; ХТТ: U₁/Uн; Холл ×50 А; Роговский ×1 кА)", u: "×", min: 0.05, max: 25, step: 0.05, v: 1 },
      { k: "burd", n: "Хоёрдогч ачаалал", u: "% Sн", min: 10, max: 400, step: 10, v: 100 },
      { k: "dc", n: "DC бүрдүүлэгч (оффсет)", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "open", n: "ГТТ-ийн хоёрдогч НЭЭЛТТЭЙ (гэмтэл)", bool: true, v: false },
      { k: "temp", n: "Орчны температур (Холл)", u: "°C", min: -20, max: 85, step: 1, v: 25 },
      { k: "rpm", n: "Энкодерын хурд", u: "эрг/мин", min: -3000, max: 3000, step: 10, v: 1500 },
    ],
    actions: [{ k: "rec", n: "Хэмжих, бүртгэх", icon: "rec", pri: true }, { k: "sweep", n: "Алдааны / шинжийн муруй", icon: "board" }, { k: "zero", n: "Холл: тэг тохируулах", icon: "reset" }, { k: "cmp", n: "Мэдрэгчдийг харьцуулах", icon: "search" }],
    chart: { x: "I₁ / Iн, %", y: "ε, %", type: "both", series: [{ n: "ε(I)", c: "#e11d48" }, { n: "+хязгаар", c: "#94a3b8" }, { n: "−хязгаар", c: "#94a3b8" }] },
    cols: ["Мэдрэгч", "Оролт", "Гаралт", "ε, %", "δ / тэмдэглэл", "Дүгнэлт"],
    view: { pos: [-0.4, 5.6, 12.2], target: [-0.4, 1.3, -0.5] },
    reset() { hallZero = null; recs = []; X.plotClear(); X.result(null); I.onParam("sens", X.p.sens); compute(); if (X.p.sens === "ct") sweep(); },
    onParam(k, v) {
      if (k === "sens") { const at = { ct: [-2.6, 0.2], vt: [-4.6, -1.6], hall: [0, 0.2], rog: [1.6, 0.2], enc: [4.0, 1.4] }[v] || [0, 0]; hl.position.set(at[0], 0.01, at[1]); X.step(0); }
      if (k === "open") { link.visible = !v; if (v && X.p.sens === "ct") { sp.hit(1.2); X.note("ГТТ-ийн хоёрдогч нээгдлээ — кВ-ын оргил хүчдэл! Нэн даруй богиносго", true); X.step(6); } }
      recalc = true;
    },
    onAction(k) {
      if (recalc) compute();
      if (k === "rec") record();
      else if (k === "sweep") sweep();
      else if (k === "zero") { hallZero = +X.p.temp; X.note(`Холлын мэдрэгчийн тэгийг ${hallZero} °C-д тохируулав`); recalc = true; X.step(4); }
      else if (k === "cmp") { X.result(`<b>Харьцуулалт:</b><br>• <b>ГТТ</b> — 0.1–0.5 анги, AC 50 Гц, ханалттай (ALF), пассив, их гүйдэл/өндөр хүчдэлд стандарт; хоёрдогчийг нээх аюултай.<br>• <b>Холл</b> — DC + AC (50 кГц), ±0.5–1 %, тэгийн/дулааны шилжилт, тэжээл шаардана, хүрд ханана.<br>• <b>Роговский</b> — AC, 0.5–1 %, ханалтгүй (кА–МА), хөнгөн, байрлалд мэдрэг, DC-гүй, интегратор шаардана.<br>• <b>ХТТ</b> — 0.2–0.5 анги, ачаалал ба ферорезонанс.<br>• <b>Энкодер</b> — дижитал байрлал/хурд: бага хурдад T, их хурдад M арга (эсвэл M/T хосолсон).`); X.step(5); }
      dirty = true;
    },
    tick(dt) {
      if (recalc) compute();
      const s = sim || {};
      const lvl = s.kind === "ct" ? clamp(+X.p.Ip / 5, 0.1, 1) : s.kind === "enc" ? 0 : 0.6; pul.set(s.kind !== "enc" && s.kind !== "vt", 0.3 + lvl); pul.tick(dt); sp.tick(dt);
      if (X.p.open && X.p.sens === "ct" && R() < dt * 3) sp.hit(0.8);
      ph += dt * (+X.p.rpm) / 60 * TAU * 0.05; dg.rotation.x = ph; MB.shaft.rotation.x = ph;
      if (gB(dt) || dirty) { dirty = false; bd.scr.set(() => drawBoard());
        osc.scr.set((c, Wd, H) => { c.strokeStyle = "#1e293b"; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * Wd / 8, 0); c.lineTo(i * Wd / 8, H); c.stroke(); } c.lineWidth = 3;
          if (s.kind === "ct") { c.strokeStyle = "#facc15"; c.beginPath(); const n = s.t.length, a = Math.floor(n * 0.75), mx = Math.max(1e-6, ...s.i1.slice(a).map(Math.abs)); for (let k = a; k < n; k++) { const x = (k - a) / (n - a) * Wd, y = H / 2 - s.i2[k] / mx * H * 0.42; k === a ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
          else if (s.kind === "enc") { ["#22c55e", "#38bdf8"].forEach((col, j) => { c.strokeStyle = col; c.beginPath(); for (let i = 0; i <= 200; i++) { const x = i / 200 * Wd, p = (i / 200 * 4 + (j ? (s.n >= 0 ? -0.25 : 0.25) : 0) + 2) % 1, y = (j ? 0.75 : 0.35) * H - (p < 0.5 ? 0.15 * H : 0); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }); }
          else { c.strokeStyle = "#facc15"; c.beginPath(); for (let i = 0; i <= 200; i++) { const x = i / 200 * Wd, y = H / 2 - Math.sin(i / 200 * TAU * 2) * H * 0.35; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } });
        src.scr.set([X.p.sens === "vt" ? `U₁ ${nf(+X.p.Ip * 10, 1)} кВ` : X.p.sens === "enc" ? `${X.p.rpm} эрг/мин` : `I₁ ${nf(+X.p.Ip * (X.p.sens === "ct" ? 200 : X.p.sens === "hall" ? 50 : 1000), 0)} А`]);
        setL(lbS, X.p.open ? "⚠ ХОЁРДОГЧ НЭЭЛТТЭЙ" : X.p.sens === "ct" && s.eps != null ? `ε ${nf(s.eps, 2)} %, δ ${nf(s.dph, 0)}′` : SN[X.p.sens].split(" ")[0]); }
    },
    read() {
      const s = sim || {}, out = [["Мэдрэгч", SN[X.p.sens]]];
      if (s.kind === "ct") out.push(["I₁ / I₂", `${nf(+X.p.Ip * 200, 0)} А / ${X.p.open ? "0 (нээлттэй)" : nf(+X.p.Ip * 5 * (1 + s.eps / 100), 3) + " А"}`], ["ε / δ", `${nf(s.eps, 2)} % / ${nf(s.dph, 0)}′`], ["Агшин зуурын max алдаа", nf(s.epk, 1), "%"], ["V_k (knee)", nf(Vk(), 1), "В"], ["R_ct / R_b", `${ct().Rct} / ${nf(+X.p.burd / 100 * Rbn(), 2)} Ом`], ["Бодит ALF′", nf(ct().FS * (ct().Rct + Rbn()) / (ct().Rct + +X.p.burd / 100 * Rbn()), 1)], ["U_хоёрдогч max", nf(s.emax, 0), "В"]);
      else if (s.kind === "vt") out.push(["U₁ / U₂", `${nf(s.U1, 0)} / ${nf(s.U2, 2)} В`], ["ε / δ", `${nf(s.eps, 3)} % / ${nf(s.dph, 1)}′`], ["Ачаалал", X.p.burd, "% Sн"]);
      else if (s.kind === "hall") out.push(["I", nf(s.I, 1), "А"], ["U_гаралт", nf(s.vo, 4), "В"], ["Хэмжсэн", nf(s.Im, 2), "А"], ["Алдаа", nf(s.eps, 2), "%"], ["T / тэг", `${X.p.temp} °C / ${hallZero == null ? "—" : hallZero + " °C"}`]);
      else if (s.kind === "rog") out.push(["I", nf(s.I, 0), "А"], ["U_ороомог", nf(s.Vr * 1000, 1), "мВ"], ["Алдаа", nf(s.eps, 2), "%"], ["DC", s.dcLost > 0 ? "хэмжигдэхгүй" : "—"]);
      else if (s.kind === "enc") out.push(["n", nf(s.n, 0), "эрг/мин"], ["f_A", nf(s.fA, 1), "Гц"], ["M арга", `${nf(s.nM, 1)} (${nf(s.eM, 2)} %)`], ["T арга", `${nf(s.nT, 2)} (${nf(s.eT, 4)} %)`], ["Чиглэл", s.dir]);
      return out;
    },
    snap: () => ({ hallZero }),
    load(s) { if (!s) return; hallZero = s.hallZero == null ? null : +s.hallZero; link.visible = !X.p.open; recalc = true; },
  };
  shadow(em);
  return I;
};

/* ======================= line — үйлдвэрийн савлах/ангилах шугам ======================= */
ME.line = (X) => {
  const SC = 2.4, X0 = -6.0, BY = 1.0, BZ = 0.3, LEN = 4.0; // 1 м шугам = 2.4 нэгж
  const POS = { pe: 0.8, ind: 1.2, vis: 1.6, cyl: 2.4, stop: 3.85 }, HIT = 0.06, LEAD = 0.075;
  const NET = { irt: { n: "Profinet IRT (0.5 мс)", cyc: 0.0005, mean: 0.001, jit: 0.0002 }, rt: { n: "Profinet RT (2 мс)", cyc: 0.002, mean: 0.004, jit: 0.002 }, mb: { n: "Modbus TCP (санал асуулга 20 мс)", cyc: 0.02, mean: 0.02, jit: 0.012 } };
  const FL = { none: "Гэмтэлгүй", pe: "Фото мэдрэгч бохир (PE1)", ind: "Индуктив мэдрэгчийн зай их (S > Sn)", valve: "Ангилагчийн хавхлага гацсан", net: "Сүлжээ ачаалалтай (80 ± 60 мс)", vfd: "Конвейерийн VFD хэт ачаалал (OL)", servo: "Серво: дагалтын алдаа (following error)", cross: "Аюулгүйн хэлхээ: CH1–CH2 богино (cross-fault)" };
  const R = rng(2468), gB = gate(5), gO = gate(0.5);
  let P = [], S = null, dirty = true;
  function fresh() { P = []; S = { auto: false, run: false, va: 0, t: 0, tPlan: 0, tRun: 0, spawnT: 0, enc: 0, cnt: { tot: 0, good: 0, ngR: 0, ngE: 0, mis: 0, lost: 0 }, cyl: 0, cylT: -1, fires: [], gz: BZ, gS: "idle", gT: 0, gItem: null, gTarget: 0, gV: 0, estop: false, door: false, sOK: true, sNeedRst: false, alarms: [], hid: "none", vfdT: 0, vfdTrip: 0, servoT: 0, servoTrip: 0, lat: 0, buf: 0, bufStop: false, pe: false, ind: false, vis: false }; }
  const fault = (k) => X.p.flt === k || S.hid === k;
  const alarm = (s) => { S.alarms.unshift([fmtT(8 * 3600 + S.t), s]); if (S.alarms.length > 7) S.alarms.pop(); dirty = true; };
  const net = () => { if (fault("net")) return { mean: 0.08, jit: 0.06, cyc: 0.02, n: NET[X.p.net].n + " (АЧААЛАЛТАЙ)" }; return NET[X.p.net]; };
  const sx = (m) => X0 + m * SC;

  /* ---- 3D ---- */
  const frame = new T.Group(); X.g.add(frame);
  [BZ - 0.5, BZ + 0.5].forEach((z) => { const r = X.box(LEN * SC + 0.3, 0.16, 0.08, "#64748b", { m: 0.5 }); r.position.set(X0 + LEN * SC / 2, BY - 0.1, z); frame.add(r); });
  for (let i = 0; i <= 5; i++) [BZ - 0.45, BZ + 0.45].forEach((z) => { const l = X.box(0.08, BY - 0.1, 0.08, "#475569"); l.position.set(X0 + 0.1 + i * (LEN * SC - 0.2) / 5, 0, z); frame.add(l); });
  const [bcv, bcx] = canvas(256, 32); bcx.fillStyle = "#1f2937"; bcx.fillRect(0, 0, 256, 32); bcx.fillStyle = "#374151"; for (let i = 0; i < 8; i++) bcx.fillRect(i * 32, 0, 6, 32);
  const btex = ctex(bcv); btex.wrapS = btex.wrapT = T.RepeatWrapping; btex.repeat.set(12, 1);
  const belt = new T.Mesh(new T.PlaneGeometry(LEN * SC, 0.9), new T.MeshStandardMaterial({ map: btex, roughness: 0.8 })); belt.rotation.x = -Math.PI / 2; belt.position.set(X0 + LEN * SC / 2, BY, BZ); X.g.add(belt);
  X.tag(belt, "Тууз конвейер 4 м: асинхрон хөдөлгүүр + редуктор, давтамж хувиргагчаар хурд удирдана");
  const rolls = [X0, X0 + LEN * SC].map((x) => { const r = X.cyl(0.1, 0.1, 0.92, "#9ca3af", { m: 0.8, seg: 16 }); r.rotation.x = Math.PI / 2; r.position.set(x, BY - 0.1, BZ - 0.46); X.g.add(r); return r; });
  const MB = motorBody(X, 0.22, 0.5, "#2f6f9f", { shaftL: 0.15, shaftR: 0.04 }); MB.g.rotation.y = Math.PI / 2; MB.g.position.set(X0 + 0.2, 0.05, BZ - 1.1); X.g.add(MB.g); X.tag(MB.g, "Конвейерийн хөтлөгч 0.75 кВт + червяк редуктор, VFD (Profinet)");
  // мэдрэгчүүд
  const peBeamM = own(X, "#ef4444", { e: "#ef4444", ei: 0.4 }), peBeam = X.cyl(0.012, 0.012, 1.3, peBeamM, { seg: 6 }); peBeam.rotation.x = Math.PI / 2; peBeam.position.set(sx(POS.pe), BY + 0.25, BZ - 0.65); X.g.add(peBeam);
  [-0.68, 0.68].forEach((dz) => { const p = X.box(0.12, 0.5, 0.12, "#facc15"); p.position.set(sx(POS.pe), BY - 0.1, BZ + dz); X.g.add(p); });
  X.tag(peBeam, "PE1 — фото мэдрэгч (дамжих цацраг, PNP): бүтээгдэхүүн илрүүлж мөрдөлт (tracking) эхлүүлнэ");
  const ind = X.cyl(0.09, 0.09, 0.35, "#94a3b8", { m: 0.7, seg: 16 }); ind.position.set(sx(POS.ind), BY + 0.5, BZ); X.g.add(ind); const indL = lamp(X, "#f59e0b", 0.04); indL.g.position.set(sx(POS.ind), BY + 0.9, BZ + 0.1); X.g.add(indL.g);
  const indArm = X.box(0.06, 0.06, 0.8, "#475569"); indArm.position.set(sx(POS.ind), BY + 0.85, BZ - 0.35); X.g.add(indArm); X.tag(ind, "B1 — индуктив мэдрэгч M18 (Sn = 8 мм): металл таг илрүүлнэ → төрөл А");
  const cam = X.box(0.3, 0.2, 0.22, "#111827"); cam.position.set(sx(POS.vis), BY + 0.95, BZ); X.g.add(cam); const camL = lamp(X, "#22d3ee", 0.05); camL.g.position.set(sx(POS.vis), BY + 0.92, BZ + 0.12); X.g.add(camL.g); X.tag(cam, "Хараат мэдрэгч (vision): таг байгаа эсэх → NG");
  const camArm = X.box(0.06, 1.0, 0.06, "#475569"); camArm.position.set(sx(POS.vis), BY, BZ - 0.55); X.g.add(camArm);
  // ангилагч цилиндр
  const cylG = new T.Group(); cylG.position.set(sx(POS.cyl), BY + 0.2, BZ - 0.95); X.g.add(cylG);
  const cb = X.cyl(0.1, 0.1, 0.7, "#cbd5e1", { m: 0.6, seg: 16 }); cb.rotation.x = Math.PI / 2; cb.position.z = -0.35; cylG.add(cb);
  const rodG = new T.Group(); cylG.add(rodG); const rd = X.cyl(0.03, 0.03, 0.6, "#e5e7eb", { m: 0.9, seg: 10 }); rd.rotation.x = Math.PI / 2; rd.position.z = -0.25; rodG.add(rd); const pad = X.box(0.3, 0.3, 0.05, "#f97316"); pad.position.set(0, -0.15, 0.05); rodG.add(pad);
  X.tag(cylG, "Y1 — пневмо цилиндр (5/2 хавхлага): NG бүтээгдэхүүнийг хаягдлын сав руу түлхэнэ (хавхлага 15 мс + шахалт 60 мс)");
  const bin = X.box(0.9, 0.6, 0.7, "#dc2626", { r: 0.6 }); bin.position.set(sx(POS.cyl), 0, BZ + 1.3); X.g.add(bin); X.tag(bin, "NG хаягдлын сав");
  // серво портал
  const gx = sx(POS.stop), gan = new T.Group(); X.g.add(gan);
  [-1.9, 1.9].forEach((z) => { const p = X.box(0.14, 2.6, 0.14, "#334155", { m: 0.4 }); p.position.set(gx, 0, z); gan.add(p); });
  const beam = X.box(0.22, 0.2, 4.0, "#0f766e", { m: 0.4 }); beam.position.set(gx, 2.6, 0); gan.add(beam);
  const car = new T.Group(); car.position.set(gx, 2.5, BZ); X.g.add(car); car.add(X.box(0.4, 0.3, 0.4, "#f59e0b")); const zr = X.box(0.08, 0.9, 0.08, "#e5e7eb", { m: 0.8 }); zr.position.y = -0.9; car.add(zr);
  const grip = X.box(0.4, 0.08, 0.4, "#111827"); grip.position.y = -0.95; car.add(grip);
  X.tag(car, "Серво тэнхлэг (Z): авах–тавих, трапец профиль v_max 1.5 м/с, a 8 м/с², EtherCAT/Profinet IRT");
  const cartA = X.box(1.0, 0.5, 0.9, "#a16207", { r: 0.8 }), cartB = X.box(1.0, 0.5, 0.9, "#a16207", { r: 0.8 }); cartA.position.set(gx, 0, -1.6); cartB.position.set(gx, 0, 1.6); X.g.add(cartA, cartB);
  X.add(X.text("А (металл)", { w: 0.9, size: 46, color: "#fff", bg: "#1e3a8a" }), gx, 0.75, -1.15); X.add(X.text("B (хуванцар)", { w: 0.9, size: 46, color: "#fff", bg: "#0e7490" }), gx, 0.75, 2.05);
  // хашаа, хаалга, яаралтай товч, гэрлэн багана
  const fM = own(X, "#fbbf24", { op: 0.35, side: true });
  [[2.5, 2.3, 4.4, 2.3], [4.4, -2.3, 4.4, 2.3]].forEach(([a, b, c2, d]) => { const f = X.box(Math.hypot(c2 - a, d - b) || 0.05, 1.8, 0.04, fM); f.position.set((a + c2) / 2, 0, (b + d) / 2); f.rotation.y = -Math.atan2(d - b, c2 - a); X.g.add(f); });
  const doorG = new T.Group(); doorG.position.set(2.5, 0, 2.3); X.g.add(doorG); const dp = X.box(1.0, 1.8, 0.05, own(X, "#f59e0b", { op: 0.5, side: true })); dp.position.x = 0.5; doorG.add(dp);
  const swL = lamp(X, "#22c55e", 0.05); swL.g.position.set(3.5, 1.2, 2.35); X.g.add(swL.g); X.tag(doorG, "Хамгаалалтын хаалга + түгжээтэй унтраалга (ISO 14119), хоёр сувагтай");
  const esG = new T.Group(); esG.position.set(-5.2, 0, 2.2); X.g.add(esG); esG.add(X.cyl(0.05, 0.05, 1.0, "#475569", { seg: 10 })); const esb = X.box(0.4, 0.4, 0.3, "#facc15"); esb.position.y = 1.0; esG.add(esb);
  const es = pbtn(X, "#dc2626", { r: 0.09, mush: true }); es.g.position.set(0, 1.2, 0.16); esG.add(es.g); X.tag(esG, "Яаралтай зогсоох (E-stop, ISO 13850): 2 NC контакт → аюулгүйн реле → STO");
  const tower = new T.Group(); tower.position.set(-6.6, 0, -1.2); X.g.add(tower); tower.add(X.cyl(0.04, 0.04, 1.4, "#475569", { seg: 8 }));
  const TL = ["#22c55e", "#f59e0b", "#ef4444"].map((c, i) => { const m = own(X, c, { e: c, ei: 0, op: 0.85 }), s = X.cyl(0.12, 0.12, 0.22, m, { seg: 16 }); s.position.y = 1.4 + i * 0.23; tower.add(s); return m; });
  X.tag(tower, "Гэрлэн багана: ногоон — ажиллаж байна, шар — анхааруулга, улаан — гэмтэл/зогсолт");
  const cab = cabinet(X, 1.4, 2.4, 0.6, "#d4d9df"); X.add(cab, -6.7, 0, -2.6); X.tag(cab, "Удирдлагын шүүгээ: PLC (IEC 61131-3), safety relay (PL d, Cat. 3), VFD, сүлжээний свич");
  const bd = board(X, 5.6, 2.9, { px: 1200, y: 0.6 }); X.add(bd.g, -2.4, 0, -2.6); X.tag(bd.g, "HMI: шугамын мнемо, тоолуур, OEE, дохиолол, сүлжээ, аюулгүйн хэлхээ");
  // бүтээгдэхүүний сан
  const bodyA = X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), bodyB = X.mat("#38bdf8", { r: 0.4 }), capA = X.mat("#64748b", { m: 0.8 }), capB = X.mat("#1e3a8a");
  const pool = Array.from({ length: 16 }, () => { const g = new T.Group(), b = X.box(0.42, 0.42, 0.42, bodyA), c = X.cyl(0.13, 0.13, 0.08, capA, { seg: 14 }); c.position.y = 0.42; g.add(b, c); g.visible = false; X.g.add(g); return { g, b, c }; });
  const lbS = X.label("", [-0.5, 3.1, 0.3]);

  /* ---- шугамын логик ---- */
  function spawn() { if (P.length >= 15) return; if (P.some((p) => p.state === "belt" && p.x < 0.35)) { S.cnt.lost++; return; }
    const tA = R() < 0.5, p = { x: 0.1, z: 0, y: 0, A: tA, ng: R() * 100 < +X.p.pdef, trk: false, seenA: false, seenNG: false, enc0: 0, state: "belt", id: R() }; P.push(p); }
  function lineSpeed() { return S.run ? +X.p.v * (X.p.track ? 0.96 : 0.96) : 0; }
  const canRun = () => S.auto && S.sOK && !S.estop && !S.door && !S.vfdTrip && !S.servoTrip && !S.bufStop;
  function exitItem(p, where) {
    S.cnt.tot++;
    if (where === "bin") { if (p.ng) S.cnt.ngR++; else S.cnt.mis++; }
    else { if (p.ng) S.cnt.ngE++; else if ((where === "A") === p.A) S.cnt.good++; else S.cnt.mis++; }
  }
  function oee() { const A = S.tPlan > 0 ? S.tRun / S.tPlan : 0, ideal = +X.p.rate / 60, Pf = S.tRun > 1 ? Math.min(1, S.cnt.tot / (ideal * S.tRun)) : 0, Q = S.cnt.tot ? S.cnt.good / S.cnt.tot : 0; return { A, P: Pf, Q, O: A * Pf * Q }; }
  function drawHMI() {
    const c = bd.scr.ctx, Wd = bd.scr.W, H = bd.scr.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H);
    const st = !S.sOK || S.estop ? ["АЮУЛГҮЙН ЗОГСОЛТ", "#ef4444"] : S.vfdTrip || S.servoTrip ? ["ГЭМТЭЛ", "#ef4444"] : S.run ? ["AUTO — АЖИЛЛАЖ БАЙНА", "#22c55e"] : S.auto ? ["AUTO — ХҮЛЭЭЖ БАЙНА", "#f59e0b"] : ["ЗОГССОН", "#94a3b8"];
    txt(c, "HMI — Савлах, ангилах шугам №2", 20, 30, { f: F(24, 800), c: "#e2e8f0" }); chip(c, st[0], Wd - 380, 30, st[1], "#0b1220", 18);
    // мнемо
    const y0 = 110, xa = 40, xb = 760, mx = (m) => xa + m / LEN * (xb - xa);
    c.fillStyle = "#334155"; c.fillRect(xa, y0, xb - xa, 26);
    [["PE1", POS.pe, S.pe], ["B1", POS.ind, S.ind], ["CAM", POS.vis, S.vis], ["Y1", POS.cyl, S.cyl > 0.5], ["SERVO", POS.stop, S.gS !== "idle"]].forEach(([n, m, on]) => { c.fillStyle = on ? "#22c55e" : "#475569"; c.beginPath(); c.arc(mx(m), y0 - 22, 11, 0, TAU); c.fill(); txt(c, n, mx(m), y0 - 46, { f: F(15, 800), c: "#cbd5e1", a: "center" }); });
    P.forEach((p) => { if (p.state !== "belt") return; c.fillStyle = p.ng ? "#ef4444" : p.A ? "#e2e8f0" : "#38bdf8"; c.fillRect(mx(p.x) - 8, y0 + 3, 16, 20); });
    // тоолуур
    const k = S.cnt, rows = [["Нийт гарсан", k.tot], ["Сайн (зөв ангилсан)", k.good], ["NG хаягдсан", k.ngR], ["NG алдагдсан (escape)", k.ngE], ["Буруу ангилсан/түлхсэн", k.mis], ["Орж чадаагүй (бөглөрөл)", k.lost]];
    rows.forEach(([a, b], i) => { txt(c, a, 40, 180 + i * 32, { f: F(16, 700), c: "#94a3b8" }); txt(c, String(b), 420, 180 + i * 32, { f: FM(18), c: i === 3 || i === 4 ? (b ? "#f87171" : "#cbd5e1") : "#e2e8f0", a: "right" }); });
    // OEE
    const o = oee(); [["A", o.A, "#38bdf8"], ["P", o.P, "#a78bfa"], ["Q", o.Q, "#4ade80"], ["OEE", o.O, "#fbbf24"]].forEach(([n, v, col], i) => { const x = 470 + i * 72, h = 170; c.fillStyle = "#1e293b"; c.fillRect(x, 170, 46, h); c.fillStyle = col; c.fillRect(x, 170 + h * (1 - clamp(v, 0, 1)), 46, h * clamp(v, 0, 1)); txt(c, n, x + 23, 356, { f: F(16, 800), c: "#e2e8f0", a: "center" }); txt(c, nf(v * 100, 0) + "%", x + 23, 158, { f: FM(15), c: col, a: "center" }); });
    // сүлжээ, аюулгүй
    const nt = net(); txt(c, "Сүлжээ: " + nt.n, 800, 100, { f: F(17, 800), c: "#e2e8f0" }); txt(c, `I/O циклийн хоцрогдол: ${nf(S.lat * 1000, 1)} мс (дундаж ${nf(nt.mean * 1000, 1)} ± ${nf(nt.jit * 1000, 1)})`, 800, 130, { f: FM(14), c: "#cbd5e1" });
    txt(c, `Мөрдөлт: ${X.p.track ? "энкодер (байрлал)" : "таймер (тогтмол хурд)"}`, 800, 158, { f: FM(14), c: "#cbd5e1" }); txt(c, `Серво: ${S.gS} z = ${nf(S.gz, 2)} м`, 800, 186, { f: FM(14), c: S.servoTrip ? "#f87171" : "#cbd5e1" });
    txt(c, "Аюулгүйн хэлхээ (PL d, Cat. 3)", 800, 226, { f: F(17, 800), c: "#e2e8f0" });
    const ch1 = !S.estop && !S.door, ch2 = !S.estop && !S.door && !fault("cross");
    [["E-stop", !S.estop], ["Хаалга", !S.door], ["CH1", ch1], ["CH2", fault("cross") ? "X" : ch2], ["K1/K2", S.sOK]].forEach(([n, ok], i) => { chip(c, n, 800 + i * 76, 262, ok === "X" ? "#f97316" : ok ? "#16a34a" : "#dc2626", "#fff", 14); });
    if (S.sNeedRst) txt(c, "Safety reset шаардлагатай", 800, 296, { f: F(15, 800), c: "#fbbf24" });
    // дохиолол
    txt(c, "Дохиолол / үйл явдал", 40, 400, { f: F(17, 800), c: "#e2e8f0" }); S.alarms.forEach(([t, s], i) => txt(c, `${t}  ${s}`, 40, 430 + i * 26, { f: FM(14), c: i ? "#94a3b8" : "#fbbf24" }));
    gplot(c, 760, 330, Wd - 770, H - 340, [{ pts: S.oh || [], c: "#fbbf24" }], { dark: true, yr: [0, 100], xl: "t, с", yl: "OEE, %", fs: 13 });
  }
  function fire(p) { // цилиндрийг ажиллуулах хугацааг тооцох
    const nt = net(), lat = Math.max(0, nt.mean + R.g() * nt.jit * 0.6), v = +X.p.v;
    let tf; if (X.p.track) tf = { enc: p.enc0 + (POS.cyl - POS.pe) - S.va * LEAD, lat }; else tf = { t: S.t + (POS.cyl - POS.pe) / v - LEAD, lat };
    S.fires.push(Object.assign(tf, { p })); S.lat = lat;
  }
  const I = {
    title: "Үйлдвэрлэлийн цахилгаан автоматжуулалт: конвейер (VFD), мэдрэгч, ангилагч цилиндр, серво, PLC–HMI–сүлжээ, аюулгүйн хэлхээ, OEE",
    goal: "Савлах/ангилах шугамын <b>PLC – HMI – давтамж хувиргагч – серво</b>-гийн нэгдсэн удирдлагыг ажиллуулж, мэдрэгчийн дохио, <b>мөрдөлт (tracking)</b> ба <b>талбарын сүлжээний хоцрогдол</b> ангилалтын нарийвчлалд хэрхэн нөлөөлөхийг судлах; <b>аюулгүйн хэлхээ</b>ний (E-stop, хаалганы түгжээ, safety relay, STO) ажиллагааг шалгах; <b>OEE</b>-г (бэлэн байдал × гүйцэтгэл × чанар) тооцож, оруулсан гэмтлийг HMI-ийн мэдээллээр <b>оношлох</b>.",
    kit: ["Тууз конвейер 4 м + 0.75 кВт хөдөлгүүр, VFD (Profinet)", "Фото мэдрэгч (дамжих цацраг), индуктив мэдрэгч M18, хараат мэдрэгч", "Пневмо цилиндр + 5/2 соленоид хавхлага", "Серво хөтлөгч + шугаман тэнхлэг (авах–тавих)", "PLC (IEC 61131-3) + HMI, Profinet / Modbus TCP свич", "Safety relay (PL d, Cat. 3), E-stop, түгжээт хаалганы унтраалга", "Гэрлэн багана"],
    theory: "<p><b>Мөрдөлт:</b> PE1 бүтээгдэхүүнийг илрүүлсэн агшнаас цилиндр хүртэлх зай d-г <b>таймер</b>оор (t = d/v<sub>тохир</sub>) эсвэл конвейерийн <b>энкодер</b>оор (байрлал) мөрдөнө. Байрлалын алдаа Δx = v·(Δt<sub>сүлжээ</sub> + Δt<sub>скан</sub>) + d·(v<sub>бодит</sub> − v<sub>тохир</sub>)/v<sub>тохир</sub>; хавхлага + шахалтын хугацааг (≈ 75 мс) урьдчилан нөхнө. |Δx| ≤ 6 см бол түлхэлт оновчтой.</p>" +
      "<p><b>Талбарын сүлжээ:</b> Profinet RT ≈ 1–10 мс цикл, IRT &lt; 1 мс, життер &lt; 1 мкс (хөдөлгөөний удирдлага); Modbus TCP — санал асуулгын (polling) зарчим, хоцрогдол 10–100 мс, детерминист бус.</p>" +
      "<p><b>Серво:</b> трапец профиль t = d/v<sub>max</sub> + v<sub>max</sub>/a; дагалтын алдаа (following error) хязгаар давбал аваар зогсолт.</p>" +
      "<p><b>Аюулгүй байдал (ISO 13849-1 / IEC 62061):</b> E-stop (ISO 13850) ба хаалганы түгжээ (ISO 14119) хоёр сувгаар safety relay-д; хоёр сувгийн зөрүү/богиносолтыг (cross-fault) илрүүлнэ (Cat. 3, PL d ≈ SIL 2); зогсолтын ангилал 0 (STO шууд) ба 1 (удаашруулж STO); гараар reset.</p>" +
      "<p><b>OEE</b> = A × P × Q: A = ажилласан/төлөвлөсөн хугацаа, P = (идеал цикл × гарсан тоо)/ажилласан хугацаа, Q = сайн/нийт. Дэлхийн түвшин ≈ 85 %.</p>",
    safety: "Хашааны дотор серво тэнхлэгтэй бүсэд зөвхөн LOTO-той (цоож, пайз) орно; E-stop-ыг reset хийхээс өмнө шалтгааныг арилгана; пневматикийн даралтыг суллаж засвар хийнэ; аюулгүйн хэлхээг хэзээ ч гүүрээр (bypass) хаахгүй.",
    steps: ["Шугамын бүтэц, мэдрэгч, сүлжээ, аюулгүйн хэлхээтэй танилцах", "AUTO горимд асааж бүтээгдэхүүний урсгал, ангилалтыг ажиглах", "Конвейерийн хурдыг өсгөж таймер ба энкодер мөрдөлтийг харьцуулах", "Сүлжээг (IRT / RT / Modbus TCP) солиж хоцрогдлын нөлөөг харах", "E-stop ба хамгаалалтын хаалгаар аюулгүйн зогсолт, reset-ийг шалгах", "OEE-г тооцож алдагдлын шалтгааныг тайлбарлах", "Нууц гэмтлийг HMI-ээр оношилж шалгах"],
    params: [
      { k: "v", n: "Конвейерийн хурд (VFD)", u: "м/с", min: 0.1, max: 1.0, step: 0.05, v: 0.4 },
      { k: "rate", n: "Бүтээгдэхүүний урсгал", u: "ш/мин", min: 10, max: 60, step: 1, v: 24 },
      { k: "net", n: "Талбарын сүлжээ", opts: Object.entries(NET).map(([k, v]) => [k, v.n]), v: "rt" },
      { k: "track", n: "Энкодероор мөрдөх (байрлалаар)", bool: true, v: true },
      { k: "pdef", n: "Согогтой бүтээгдэхүүн (NG)", u: "%", min: 0, max: 30, step: 1, v: 8 },
      { k: "flt", n: "Гэмтэл оруулах", opts: Object.entries(FL), v: "none" },
      { k: "guess", n: "Оношийн хариу (нууц гэмтэл)", opts: Object.entries(FL), v: "none" },
    ],
    actions: [{ k: "run", n: "AUTO эхлүүлэх", icon: "play", pri: true }, { k: "estop", n: "E-stop дарах", icon: "stop" }, { k: "door", n: "Хаалга нээх", icon: "eye" }, { k: "srst", n: "Safety reset / ACK", icon: "reset" }, { k: "hid", n: "Нууц гэмтэл", icon: "shuffle" }, { k: "chk", n: "Оношийг шалгах", icon: "check" }],
    chart: { x: "t, с", y: "%", type: "line", series: [{ n: "A", c: "#0891b2" }, { n: "P", c: "#7c3aed" }, { n: "Q", c: "#16a34a" }, { n: "OEE", c: "#f59e0b" }], yr: [0, 105] },
    cols: ["t, с", "Нийт", "Сайн", "NG хаягд./алдаг.", "Буруу", "A / P / Q, %", "OEE, %", "Тэмдэглэл"],
    view: { pos: [-1.0, 6.2, 11.8], target: [-1.0, 1.2, -0.2] },
    reset() { fresh(); pool.forEach((q) => (q.g.visible = false)); X.act("run", { n: "AUTO эхлүүлэх", on: false }); X.act("estop", { n: "E-stop дарах", on: false }); X.act("door", { n: "Хаалга нээх", on: false }); X.plotClear(); X.result(null); alarm("Систем бэлэн"); dirty = true; },
    onParam(k, v) { if (k === "flt" && v !== "none") alarm("Сургалтын гэмтэл оруулсан: " + FL[v]); if (k === "flt" && v === "cross") { S.sOK = false; S.sNeedRst = true; } if (k === "net") X.step(3); if (k === "v" || k === "track") X.step(2); dirty = true; },
    onAction(k) {
      if (k === "run") { S.auto = !S.auto; X.act("run", { n: S.auto ? "Зогсоох" : "AUTO эхлүүлэх", on: S.auto }); alarm(S.auto ? "AUTO горим асав" : "Оператор зогсоов"); X.step(1);
        if (!S.auto) { const o = oee(); X.row([nf(S.t, 0), S.cnt.tot, S.cnt.good, `${S.cnt.ngR}/${S.cnt.ngE}`, S.cnt.mis, `${nf(o.A * 100, 0)}/${nf(o.P * 100, 0)}/${nf(o.Q * 100, 0)}`, nf(o.O * 100, 1), `${X.p.v} м/с, ${NET[X.p.net].n.split(" (")[0]}, ${X.p.track ? "энкодер" : "таймер"}`]); X.step(5); } }
      else if (k === "estop") { S.estop = !S.estop; es.press(S.estop); X.act("estop", { n: S.estop ? "E-stop суллах" : "E-stop дарах", on: S.estop }); if (S.estop) { S.sOK = false; S.sNeedRst = true; alarm("E-STOP дарагдсан — STO (ангилал 0)"); X.step(4); } else alarm("E-stop суллагдсан — reset хүлээж байна"); }
      else if (k === "door") { S.door = !S.door; X.act("door", { n: S.door ? "Хаалга хаах" : "Хаалга нээх", on: S.door }); if (S.door) { S.sOK = false; S.sNeedRst = true; alarm("Хамгаалалтын хаалга нээгдсэн — зогсолт (ангилал 1)"); X.step(4); } }
      else if (k === "srst") {
        if (S.estop || S.door) { X.note("E-stop / хаалга идэвхтэй — reset боломжгүй", true); return; }
        if (fault("cross")) { alarm("Safety relay: CH1–CH2 зөрүү — reset хориглогдсон"); X.note("Аюулгүйн реле хоёр сувгийн зөрүү (cross-fault) илрүүлсэн — утсыг шалга", true); return; }
        S.sOK = true; S.sNeedRst = false; S.vfdTrip = 0; S.servoTrip = 0; S.bufStop = false; alarm("Safety reset / ACK"); }
      else if (k === "hid") { const ks = Object.keys(FL).filter((q) => q !== "none"); S.hid = ks[Math.floor(R() * ks.length)]; if (S.hid === "cross") { S.sOK = false; S.sNeedRst = true; } X.note("Нууц гэмтэл оруулав — шугамыг ажиллуулж HMI-ээр оношил"); alarm("Багш: нууц гэмтэл идэвхжив"); }
      else if (k === "chk") { if (S.hid === "none") { X.note("Эхлээд «Нууц гэмтэл»", true); return; } const ok = X.p.guess === S.hid;
        X.row([nf(S.t, 0), S.cnt.tot, S.cnt.good, `${S.cnt.ngR}/${S.cnt.ngE}`, S.cnt.mis, "—", "—", `Онош: ${FL[X.p.guess]} → ${ok ? "ЗӨВ" : "буруу"}`]);
        X.result(ok ? `<b style="color:#16a34a">Зөв онош:</b> ${FL[S.hid]}. Гэмтэл арилгагдлаа.` : `<b style="color:#dc2626">Буруу.</b> Шинж тэмдгийг дахин ажигла: тоолуур (escape, буруу ангилал), сүлжээний хоцрогдол, дохиоллын жагсаалт, аюулгүйн сувгууд.`);
        if (ok) { S.hid = "none"; X.step(6); } }
      dirty = true;
    },
    tick(dt) {
      const prevRun = S.run; S.run = canRun(); if (S.auto) S.tPlan += dt; if (S.run) S.tRun += dt; S.t += dt;
      if (prevRun && !S.run && S.auto) dirty = true;
      // VFD налуу (STO үед шууд 0)
      const vt = lineSpeed(); S.va = !S.sOK || S.estop ? 0 : S.va + clamp(vt - S.va, -dt * 2, dt * 1.5);
      if (fault("vfd") && S.run) { S.vfdT += dt; if (S.vfdT > 25) { S.vfdT = 0; S.vfdTrip = 1; alarm("VFD: F-OL хэт ачаалал (конвейер)"); } }
      if (S.vfdTrip) { S.vfdTrip += dt; if (S.vfdTrip > 6) { S.vfdTrip = 0; alarm("VFD автомат сэргэв"); } }
      if (fault("servo") && S.run) { S.servoT += dt; if (S.servoT > 18) { S.servoT = 0; S.servoTrip = 1; alarm("Серво: F-31 дагалтын алдаа > 5 мм"); } }
      if (S.servoTrip) { S.servoTrip += dt; if (S.servoTrip > 5) { S.servoTrip = 0; alarm("Серво сэргэв (homing)"); } }
      const dx = S.va * dt; S.enc += dx; btex.offset.x -= dx * SC / (LEN * SC) * 12; rolls.forEach((r) => (r.rotation.y += dx * 10)); MB.shaft.rotation.x += dx * 40;
      if (S.run) { S.spawnT -= dt; if (S.spawnT <= 0) { spawn(); S.spawnT = 60 / +X.p.rate * (0.9 + 0.2 * R()); } }
      // бүтээгдэхүүн
      const belts = P.filter((p) => p.state === "belt").sort((a, b) => b.x - a.x); let lead = POS.stop + 0.3; S.pe = S.ind = S.vis = false;
      belts.forEach((p) => {
        const lim = Math.min(POS.stop, lead - 0.22); const nx = Math.min(p.x + dx, lim); const moved = nx > p.x; p.x = Math.max(p.x, nx); lead = p.x;
        if (!p.trk && !p.peDone && p.x >= POS.pe) { p.peDone = true; if (!(fault("pe") && R() < 0.35)) { p.trk = true; p.enc0 = S.enc - (p.x - POS.pe); } else alarm("PE1: илрүүлэлт алдагдсан (мөрдөлтгүй бүтээгдэхүүн)"); }
        if (Math.abs(p.x - POS.pe) < 0.12) S.pe = true;
        if (Math.abs(p.x - POS.ind) < 0.1) { S.ind = S.ind || (p.A && !fault("ind")); if (p.trk && p.A && !fault("ind")) p.seenA = true; }
        if (Math.abs(p.x - POS.vis) < 0.1) { S.vis = S.vis || p.ng; if (p.trk && p.ng && !p.seenNG) { p.seenNG = true; fire(p); } }
        void moved;
      });
      S.buf = belts.filter((p) => p.x > POS.stop - 1.0).length;
      if (S.buf >= 5 && !S.bufStop) { S.bufStop = true; alarm("Буфер дүүрсэн — конвейер зогсов"); }
      if (S.bufStop && S.buf <= 2) { S.bufStop = false; alarm("Буфер чөлөөлөгдөв"); }
      // цилиндр
      S.fires = S.fires.filter((f) => { const due = f.enc != null ? S.enc >= f.enc : S.t >= f.t; if (!due) return true; f.wait = (f.wait || 0) + dt; if (f.wait < f.lat) return true;
        if (fault("valve")) { alarm("Y1: цилиндр шахагдсангүй (хавхлага/даралт)"); return false; }
        S.cylT = 0.075; const tgt = f.p, ext = belts.find((p) => Math.abs(p.x + S.va * 0.075 - POS.cyl) <= HIT);
        if (ext) { ext.state = "push"; ext.z = 0; } else alarm(`Y1: түлхэлт алдлаа (Δx ≈ ${nf((tgt.x + S.va * 0.075 - POS.cyl) * 100, 1)} см)`);
        return false; });
      if (S.cylT > 0) { S.cylT -= dt; S.cyl = Math.min(1, S.cyl + dt / 0.06); } else S.cyl = Math.max(0, S.cyl - dt / 0.12);
      rodG.position.z = S.cyl * 0.95;
      P.forEach((p) => { if (p.state === "push") { p.z += dt * 6; if (p.z > 1.0) { p.y -= dt * 4; } if (p.z > 1.0 && p.y < -0.6) { p.state = "gone"; exitItem(p, "bin"); } } });
      // серво
      const gsp = 1.5, ga = 8, move = (tgt) => { const d = tgt - S.gz, dist = Math.abs(d); if (dist < 1e-3) { S.gV = 0; return true; } const vmax = Math.min(gsp, Math.sqrt(2 * ga * dist)); S.gV = Math.min(vmax, Math.abs(S.gV) + ga * dt); S.gz += Math.sign(d) * Math.min(dist, S.gV * dt); return false; };
      if (!S.servoTrip && S.sOK && !S.estop) {
        if (S.gS === "idle") { const it = belts.find((p) => p.x >= POS.stop - 0.01); if (it && Math.abs(S.gz - BZ) < 0.01 && S.auto) { S.gS = "pick"; S.gT = 0.25; S.gItem = it; it.state = "held"; } else move(BZ); }
        else if (S.gS === "pick") { S.gT -= dt; if (S.gT <= 0) { S.gS = "move"; S.gTarget = !S.gItem.trk || S.gItem.seenA ? -1.6 : 1.6; } }
        else if (S.gS === "move") { if (move(S.gTarget)) { S.gS = "place"; S.gT = 0.2; } }
        else if (S.gS === "place") { S.gT -= dt; if (S.gT <= 0) { exitItem(S.gItem, S.gTarget < 0 ? "A" : "B"); S.gItem.state = "gone"; S.gItem = null; S.gS = "back"; } }
        else if (S.gS === "back") { if (move(BZ)) S.gS = "idle"; }
      }
      P = P.filter((p) => p.state !== "gone");
      // 3D байрлал
      pool.forEach((q, i) => { const p = P[i]; q.g.visible = !!p; if (!p) return;
        q.b.material = p.A ? bodyA : bodyB; q.c.material = p.A ? capA : capB; q.c.visible = !p.ng;
        if (p.state === "held") q.g.position.set(gx, BY + (S.gS === "move" || S.gS === "place" ? 0.6 : 0.05), S.gz);
        else q.g.position.set(sx(p.x), BY + (p.y || 0), BZ + (p.z || 0)); });
      car.position.z = S.gz; zr.position.y = S.gS === "pick" ? -1.25 : -0.9; grip.position.y = zr.position.y - 0.05;
      peBeamM.emissiveIntensity = S.pe ? 2 : 0.4; indL.set(S.ind); camL.set(S.vis, "#ef4444");
      doorG.rotation.y = S.door ? -1.2 : 0; swL.set(true, S.door ? "#ef4444" : "#22c55e");
      const blink = (S.t * 2) % 1 < 0.5; TL[0].emissiveIntensity = S.run ? 1.6 : 0; TL[1].emissiveIntensity = (S.auto && !S.run && blink) || S.bufStop ? 1.6 : 0; TL[2].emissiveIntensity = !S.sOK || S.vfdTrip || S.servoTrip ? (blink ? 2 : 0.3) : 0;
      if (gO(dt) && S.auto) { const o = oee(); X.plot(0, S.t, o.A * 100); X.plot(1, S.t, o.P * 100); X.plot(2, S.t, o.Q * 100); X.plot(3, S.t, o.O * 100); (S.oh = S.oh || []).push([S.t, o.O * 100]); if (S.oh.length > 200) S.oh.shift(); }
      if (gB(dt) || dirty) { dirty = false; bd.scr.set(() => drawHMI()); setL(lbS, `${nf(S.va, 2)} м/с · OEE ${nf(oee().O * 100, 0)} %`); }
    },
    read() {
      const o = oee(), k = S.cnt, nt = net();
      return [["Төлөв", !S.sOK ? "Аюулгүйн зогсолт" : S.run ? "AUTO ажиллаж байна" : S.auto ? "AUTO хүлээлт" : "Зогссон"], ["Конвейерийн хурд", nf(S.va, 2), "м/с"], ["Нийт / сайн", `${k.tot} / ${k.good}`], ["NG хаягдсан / алдагдсан", `${k.ngR} / ${k.ngE}`], ["Буруу ангилал", k.mis],
        ["A / P / Q", `${nf(o.A * 100, 0)} / ${nf(o.P * 100, 0)} / ${nf(o.Q * 100, 0)} %`], ["OEE", nf(o.O * 100, 1), "%"], ["Сүлжээний хоцрогдол", nf(S.lat * 1000, 1), "мс"], ["Тооцоот Δx (життер)", nf(+X.p.v * nt.jit * 100, 2), "см"],
        ["Серво", `${S.gS}, z = ${nf(S.gz, 2)} м`], ["Буфер", S.buf], ["Аюулгүйн реле", S.sOK ? "OK" : S.sNeedRst ? "reset хүлээж байна" : "тасарсан"], ["Нууц гэмтэл", S.hid === "none" ? "—" : "идэвхтэй"]];
    },
    busy: () => S.auto,
    snap: () => ({ auto: S.auto, estop: S.estop, door: S.door, sOK: S.sOK, hid: S.hid, cnt: S.cnt, tPlan: S.tPlan, tRun: S.tRun, t: S.t }),
    load(s) { if (!s) return; Object.assign(S, { auto: !!s.auto, estop: !!s.estop, door: !!s.door, sOK: s.sOK !== false, hid: FL[s.hid] ? s.hid : "none", tPlan: +s.tPlan || 0, tRun: +s.tRun || 0, t: +s.t || 0 }); if (s.cnt) S.cnt = Object.assign({}, S.cnt, s.cnt); es.press(S.estop);
      X.act("run", { n: S.auto ? "Зогсоох" : "AUTO эхлүүлэх", on: S.auto }); X.act("estop", { n: S.estop ? "E-stop суллах" : "E-stop дарах", on: S.estop }); X.act("door", { n: S.door ? "Хаалга хаах" : "Хаалга нээх", on: S.door }); dirty = true; },
  };
  shadow(gan);
  return I;
};

/* ======================= scada — цахилгаан сүлжээний SCADA (IEC 60870-5-104, IEC 61850) ======================= */
ME.scada = (X) => {
  const SS = [{ k: "R1", n: "Төв 110/35/10 кВ", x: -5.0, z: 1.0, ca: 1 }, { k: "R2", n: "Хойд 35/10 кВ", x: 0.4, z: 2.2, ca: 2 }, { k: "R3", n: "Зүүн 35/10 кВ", x: 5.2, z: 1.2, ca: 3 }];
  const QB = [
    { k: "Q1", n: "110 кВ оролт (Т1)", s: 0, ioa: 1001 }, { k: "Q2", n: "35 кВ шугам → Хойд", s: 0, ioa: 1002 }, { k: "Q3", n: "35 кВ шугам → Зүүн", s: 0, ioa: 1003 },
    { k: "Q4", n: "10 кВ фидер F1 (Хойд)", s: 1, ioa: 2001 }, { k: "Q5", n: "10 кВ фидер F2 (Зүүн)", s: 2, ioa: 3001 }, { k: "Q6", n: "10 кВ фидер F3 (Төв)", s: 0, ioa: 1004 },
  ];
  const EV = { f1t: "F1 фидерт түр зуурын БЗ (АДЗ амжилттай)", f1p: "F1 фидерт тогтвортой БЗ (АДЗ амжилтгүй)", l35: "35 кВ Хойд шугамд газардлага / БЗ", ovl: "F2 фидер хэт ачаалал (51 үе шат)" };
  const R = rng(1040), gB = gate(4), gT = gate(2);
  let S = null, dirty = true;
  function fresh() {
    S = { t: 0, cb: QB.map(() => true), sel: null, ns: [0, 0, 0], nr: [0, 0, 0], log: [], soe: [], alarms: [], q: [], trend: [], link: [true, true, true], lastRx: [0, 0, 0], frozen: [null, null, null], ar: null, ld: [6.2, 8.1, 5.0], drift: [0, 0, 0], goose: 0, t3: 0, gi: 0, flt: null };
  }
  const lat = () => X.p.link === "slow" ? 1.4 + R() * 0.6 : 0.05 + R() * 0.1;
  const linkOK = (i) => !(X.p.link === "down" && i === 1);
  const clk = (i) => S.t + (X.p.sync === "off" ? [0, 0.83, -0.41][i] : [0, 0.0004, -0.0003][i]);
  const tstr = (s) => fmtMs(10 * 3600 + 15 * 60 + s);
  const qOf = (k) => QB.findIndex((q) => q.k === k);
  // хүчний урсгал
  function flows() {
    const c = S.cb, live1 = c[0], liveN = live1 && c[1], liveE = live1 && c[2], f1 = liveN && c[3] && !(S.flt && S.flt.perm && S.flt.on), f2 = liveE && c[4], f3 = live1 && c[5];
    const P1 = f1 ? S.ld[0] : 0, P2 = f2 ? S.ld[1] * (X.p.ev === "ovl" && S.flt && S.flt.on ? 1.7 : 1) : 0, P3 = f3 ? S.ld[2] : 0;
    return { P: [P1 + P2 + P3, P1, P2, P1, P2, P3], U: [live1 ? 10.5 - 0.06 * P3 : 0, liveN ? 10.45 - 0.09 * P1 : 0, liveE ? 10.4 - 0.08 * P2 : 0], live: [live1, liveN, liveE] };
  }
  function log(dir, rtu, s) { S.log.unshift(`${tstr(S.t).slice(3)} ${dir} R${rtu + 1} ${s}`); if (S.log.length > 12) S.log.pop(); dirty = true; }
  function iFrame(dir, rtu, s) { const k = dir === "→" ? "ns" : "nr"; const n = S[k][rtu]++; log(dir, rtu, `I(${dir === "→" ? "N(S)" : "N(R)"}=${n}) ${s}`); }
  function alarm(pr, s) { S.alarms.unshift({ t: tstr(S.t), pr, s, ack: false }); if (S.alarms.length > 10) S.alarms.pop(); dirty = true; }
  function soe(rtu, obj, txt0, note) { const ts = clk(rtu); S.soe.push({ ts, rtu, obj, txt: txt0 }); X.row([tstr(ts), "RTU" + (rtu + 1), obj, txt0, linkOK(rtu) ? "spont (3), IV=0" : "буферт", note || ""]); }
  // RTU → мастер илгээлт (холбоо байвал latency-тэйгээр)
  function send(rtu, s, cb) { S.q.push({ at: S.t + lat(), rtu, s, cb }); }
  function cbOp(i, close, why) {
    if (S.cb[i] === close) return; S.cb[i] = close; const rt = QB[i].s;
    soe(rt, QB[i].k, close ? "ЗАЛГАГДАВ (ON)" : "САЛГАГДАВ (OFF)", why);
    send(rt, `M_DP_TB_1 IOA ${QB[i].ioa} = ${close ? "ON(2)" : "OFF(1)"} COT=3 ${tstr(clk(rt))}`);
    if (!close && why) alarm(why.includes("хамгаалалт") ? 1 : 2, `${QB[i].k} ${QB[i].n}: салгагдав — ${why}`);
  }
  function select() {
    const i = qOf(X.p.obj), q = QB[i], rt = q.s, val = !S.cb[i];
    iFrame("→", rt, `C_DC_NA_1 IOA ${q.ioa + 1000} DCS=${val ? "ON" : "OFF"} S/E=1 (Select) COT=6 Act`);
    if (!linkOK(rt)) { alarm(2, `R${rt + 1}: холбоогүй — команд хүрсэнгүй (t1 = 15 с timeout)`); return; }
    send(rt, X.p.lr === "local" && rt === 1 ? `C_DC_NA_1 COT=7 ActCon P/N=1 (Local горим — татгалзав)` : `C_DC_NA_1 COT=7 ActCon P/N=0 (Select OK)`, () => { if (!(X.p.lr === "local" && rt === 1)) { S.sel = { i, val, t: S.t }; X.step(2); } else alarm(2, `${q.k}: RTU2 «Local» горимд — алсын удирдлага хориотой`); });
  }
  function execute() {
    const i = qOf(X.p.obj), q = QB[i], rt = q.s, direct = X.p.mode === "direct", val = direct ? !S.cb[i] : S.sel && S.sel.val;
    iFrame("→", rt, `C_DC_NA_1 IOA ${q.ioa + 1000} DCS=${val ? "ON" : "OFF"} S/E=0 (Execute) COT=6 Act`);
    if (!linkOK(rt)) { alarm(2, `R${rt + 1}: холбоогүй — Execute хүрсэнгүй`); return; }
    const okSel = direct || (S.sel && S.sel.i === i && S.t - S.sel.t <= 15);
    if (X.p.lr === "local" && rt === 1 || !okSel) { send(rt, `C_DC_NA_1 COT=7 ActCon P/N=1 ${!okSel ? "(Select байхгүй / хугацаа дууссан)" : "(Local)"}`); if (!okSel) X.note("SBO: эхлээд Select (сонгох), 15 с дотор Execute", true); return; }
    if (i === 3 && val && S.flt && S.flt.perm && S.flt.on) { send(rt, `C_DC_NA_1 COT=7 ActCon P/N=0`, () => { cbOp(i, true, "алсын команд"); setTimeoutSim(0.06, () => { cbOp(i, false, "50 хамгаалалт: тогтвортой БЗ дээр залгав (SOTF)"); }); }); S.sel = null; return; }
    send(rt, `C_DC_NA_1 COT=7 ActCon P/N=0`, () => { setTimeoutSim(0.08, () => { cbOp(i, val, "алсын команд (диспетчер)"); send(rt, `C_DC_NA_1 COT=10 ActTerm`); X.step(3); }); });
    S.sel = null; X.step(3);
  }
  const timers = []; const setTimeoutSim = (d, f) => timers.push({ at: S.t + d, f });
  function gi() { [0, 1, 2].forEach((rt) => { iFrame("→", rt, "C_IC_NA_1 QOI=20 COT=6 Act (ерөнхий асуулга)"); if (!linkOK(rt)) return; send(rt, "C_IC_NA_1 COT=7 ActCon"); QB.forEach((q, i) => { if (q.s === rt) send(rt, `M_DP_NA_1 IOA ${q.ioa} = ${S.cb[i] ? "ON" : "OFF"} COT=20 (inrogen)`); }); send(rt, `M_ME_NC_1 P, U хэмжилтүүд COT=20`, () => { S.frozen[rt] = null; }); send(rt, "C_IC_NA_1 COT=10 ActTerm"); }); X.step(1); }
  function event() {
    const ev = X.p.ev; S.flt = { ev, on: true, perm: ev === "f1p", t: S.t };
    if (ev === "f1t" || ev === "f1p") {
      soe(1, "F1-51", "50/51 ажиллаж эхлэв (pickup), I = 3.8 кА");
      setTimeoutSim(0.003, () => { S.goose++; log("⇄", 1, `GOOSE F1→BF: stNum=${S.goose} sqNum=0 Trip=TRUE (3 мс, VLAN 4)`); });
      setTimeoutSim(0.04, () => soe(1, "F1-51", "Таслах команд (Trip)"));
      setTimeoutSim(0.095, () => { cbOp(3, false, "50/51 хамгаалалт (F1)"); S.flt.on = ev === "f1p"; });
      setTimeoutSim(1.2, () => { soe(1, "F1-79", "АДЗ-1 (автомат дахин залгалт) t = 1.1 с"); cbOp(3, true, null);
        if (ev === "f1p") setTimeoutSim(0.07, () => { soe(1, "F1-51", "Дахин ажиллав — тогтвортой гэмтэл"); cbOp(3, false, "50/51 хамгаалалт — АДЗ амжилтгүй, түгжигдэв"); alarm(1, "F1: АДЗ амжилтгүй — тогтвортой гэмтэл, бригад илгээ"); });
        else alarm(3, "F1: АДЗ амжилттай"); });
    } else if (ev === "l35") {
      soe(0, "Q2-21", "Дистанц хамгаалалт, бүс 1 (pickup)"); setTimeoutSim(0.035, () => soe(0, "Q2-21", "Trip"));
      setTimeoutSim(0.09, () => cbOp(1, false, "21 дистанц хамгаалалт (35 кВ шугам)"));
      setTimeoutSim(0.092, () => soe(1, "Ш-10", "Шин хүчдэлгүй (27 — U < 0.7 Uн)"));
      setTimeoutSim(0.1, () => { soe(1, "F1-27", "Хүчдэлгүй — F1 ачаалал тасарсан"); alarm(1, "Хойд дэд станц хүчдэлгүй болов"); });
    } else { soe(2, "F2-51", "Хэт ачааллын үе шат (pickup), I = 1.7·Iн"); alarm(2, "F2: хэт ачаалал 170 % — ачаалал шилжүүл"); setTimeoutSim(8, () => { if (S.flt && S.flt.on && S.cb[4]) cbOp(4, false, "51 хамгаалалт (хэт ачаалал, IDMT)"); }); }
    X.step(4);
  }
  /* ---- 3D: диспетчерийн төв ба дэд станцууд ---- */
  const bd = board(X, 7.0, 3.3, { px: 1400, y: 0.4 }); X.add(bd.g, -0.3, 0, -2.9); X.tag(bd.g, "SCADA мнемосхем: 110/35/10 кВ сүлжээ, таслуурын төлөв, хэмжилт, чанарын тэмдэг");
  const con = X.device({ w: 2.6, h: 1.5, d: 1.0, color: "#1f2937", screen: { w: 2.4, h: 1.2, y: 0.78, bg: "#05080f", px: 520 } }); con.g.position.set(-6.3, 0, -1.4); con.g.rotation.y = 0.6; X.g.add(con.g);
  X.tag(con.g, "Операторын станц: IEC 104 мессежийн бүртгэл ба дохиоллын жагсаалт");
  const CBm = QB.map(() => own(X, "#dc2626", { e: "#dc2626", ei: 0.4 })), cRed = X.col("#dc2626"), cGrn = X.col("#16a34a");
  const ST = SS.map((s, si) => { const g = new T.Group(); g.position.set(s.x, 0, s.z); X.g.add(g); g.add(X.box(2.6, 0.08, 1.8, "#9ca3af"));
    const xf = xfmrModel(X, { w: 2.4, h: 2.2, d: 1.3, plate: si ? "ТМ-6300/35" : "ТДТН-25000/110" }); xf.g.scale.setScalar(0.32); xf.g.position.set(-0.5, 0.08, -0.3); g.add(xf.g);
    const rtu = X.box(0.4, 0.9, 0.35, "#e5e7eb"); rtu.position.set(0.95, 0.08, -0.5); g.add(rtu); X.tag(rtu, `RTU${si + 1} (CA = ${s.ca}): IEC 60870-5-104 сервер, IEC 61850 станцын шин, GPS/PTP цаг`);
    const ant = X.cyl(0.015, 0.015, 0.9, "#64748b", { seg: 6 }); ant.position.set(0.95, 0.98, -0.5); g.add(ant);
    const ll = lamp(X, "#22c55e", 0.05); ll.g.position.set(0.95, 0.85, -0.32); g.add(ll.g); X.tag(g, s.n); return { g, ll }; });
  QB.forEach((q, i) => { const s = SS[q.s], n = QB.filter((r) => r.s === q.s).indexOf(q), b = X.box(0.22, 0.35, 0.22, CBm[i]); b.position.set(s.x + 0.2 + n * 0.32, 0.08, s.z + 0.5); X.g.add(b); X.tag(b, `${q.k} — ${q.n} (IOA ${q.ioa})`); X.add(X.text(q.k, { w: 0.3, size: 40, color: "#0f172a", bg: "#f8fafc" }), s.x + 0.2 + n * 0.32, 0.6, s.z + 0.62); });
  [[0, 1], [0, 2]].forEach(([a, b]) => { const A = SS[a], B = SS[b]; for (let k = 1; k < 3; k++) { const p = pylon(X, 1.6); p.position.set(lerp(A.x, B.x, k / 3), 0, lerp(A.z, B.z, k / 3) - 0.9); X.g.add(p); } X.g.add(X.tube([[A.x, 1.5, A.z - 0.9], [lerp(A.x, B.x, 0.5), 1.35, lerp(A.z, B.z, 0.5) - 0.9], [B.x, 1.5, B.z - 0.9]], 0.02, "#475569")); });
  const COM = SS.map((s) => pulses(X, [[s.x + 0.95, 1.4, s.z - 0.5], [lerp(s.x, -0.3, 0.5), 3.2, -1.5], [-0.3, 2.0, -2.8]], 6, 0.06, "#38bdf8")); COM.forEach((p) => X.g.add(p.mesh));
  const LB = SS.map((s) => X.label("", [s.x, 1.9, s.z]));

  function drawBoard() {
    const c = bd.scr.ctx, Wd = bd.scr.W, H = bd.scr.H, f = flows(); c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H);
    txt(c, "SCADA — Цахилгаан түгээх сүлжээ (IEC 60870-5-104)", 20, 30, { f: F(24, 800), c: "#e2e8f0" }); txt(c, tstr(S.t), Wd - 20, 30, { f: FM(20), c: "#7dd3fc", a: "right" });
    const bx = [150, 640, 1130], by = 230;
    SS.forEach((s, si) => { const x = bx[si], ok = linkOK(si), fr = S.frozen[si];
      rr(c, x - 130, 70, 300, 420, 14); c.strokeStyle = ok ? "#334155" : "#d946ef"; c.lineWidth = ok ? 2 : 4; c.stroke();
      txt(c, s.n, x - 115, 95, { f: F(18, 800), c: "#e2e8f0" }); txt(c, ok ? "RTU холбоо OK" : "ХОЛБОО ТАСАРСАН — NT/IV", x - 115, 122, { f: F(14, 700), c: ok ? "#4ade80" : "#f0abfc" });
      const U = fr ? fr.U : f.U[si]; c.strokeStyle = f.live[si] ? "#22c55e" : "#64748b"; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 110, by); c.lineTo(x + 150, by); c.stroke();
      txt(c, `10 кВ шин: ${nf(U, 2)} кВ${!ok ? " ?" : ""}`, x - 110, by - 22, { f: FM(16), c: !ok ? "#f0abfc" : "#e2e8f0" });
      QB.forEach((q, i) => { if (q.s !== si) return; const n = QB.filter((r) => r.s === si).indexOf(q), xx = x - 80 + n * 95, on = (fr && fr.cb) ? fr.cb[i] : S.cb[i];
        c.strokeStyle = "#94a3b8"; c.lineWidth = 3; c.beginPath(); c.moveTo(xx + 20, by); c.lineTo(xx + 20, by + 50); c.moveTo(xx + 20, by + 90); c.lineTo(xx + 20, by + 150); c.stroke();
        c.fillStyle = on ? "#dc2626" : "#16a34a"; c.fillRect(xx, by + 50, 40, 40); if (S.sel && S.sel.i === i) { c.strokeStyle = "#fde047"; c.lineWidth = 4; c.strokeRect(xx - 5, by + 45, 50, 50); }
        txt(c, q.k, xx + 20, by + 70, { f: F(16, 800), c: "#fff", a: "center" }); txt(c, `${nf(fr ? fr.P[i] : f.P[i], 2)} МВт${!ok ? "?" : ""}`, xx + 20, by + 172, { f: FM(14), c: !ok ? "#f0abfc" : "#cbd5e1", a: "center" }); }); });
    txt(c, "Улаан = залгаатай, ногоон = салгагдсан (IEC 60073 / диспетчерийн уламжлал), шар хүрээ = Select", 20, 520, { f: F(14, 700), c: "#94a3b8" });
    txt(c, "Дохиолол (ISA-18.2): 1 — яаралтай, 2 — өндөр, 3 — бага", 20, 556, { f: F(17, 800), c: "#e2e8f0" });
    S.alarms.slice(0, 5).forEach((a, i) => txt(c, `${a.ack ? "✓" : "●"} [${a.pr}] ${a.t.slice(3)} ${a.s}`, 20, 586 + i * 24, { f: FM(14), c: a.ack ? "#64748b" : a.pr === 1 ? "#f87171" : a.pr === 2 ? "#fbbf24" : "#93c5fd" }));
    gplot(c, 900, 540, Wd - 910, H - 548, [{ pts: S.trend.map((p) => [p[0], p[1]]), c: "#38bdf8" }, { pts: S.trend.map((p) => [p[0], p[2]]), c: "#f59e0b" }], { dark: true, yr: [0, 25], xl: "t, с (ΣP МВт — цэнхэр, U Хойд кВ — шар)", fs: 12 });
  }
  const I = {
    title: "SCADA: 110/35/10 кВ дэд станцуудын RTU, IEC 60870-5-104 (GI, spontaneous, SBO), IEC 61850 GOOSE, SOE, дохиолол, тренд, чанарын тэмдэг",
    goal: "Түгээх сүлжээний <b>SCADA</b>-д RTU-тэй <b>IEC 60870-5-104</b> холбоо (I/S/U формат, ерөнхий асуулга, spontaneous дамжуулалт) хэрхэн ажилладгийг судлах; таслуурыг <b>select-before-operate (SBO)</b>-оор алсаас сэлгэх; гэмтлийн үеийн <b>SOE</b>-г мс-ийн нарийвчлалтай уншиж хамгаалалт, GOOSE, АДЗ-ын дарааллыг сэргээх; <b>цагийн синхрончлол</b>гүй үед үйл явдлын дараалал хэрхэн буруу болохыг харах; холбоо тасрахад <b>чанарын тэмдэг (NT/IV)</b> ба дохиоллын менежмент.",
    kit: ["SCADA сервер + операторын станц (HMI)", "RTU (IEC 60870-5-104 сервер), дэд станцын IED (IEC 61850)", "Шилэн кабель / радио холбоо, свич (VLAN, PRP)", "GPS цагийн эх үүсвэр (SNTP/PTP)", "Протоколын анализатор (Wireshark)"],
    theory: "<p><b>IEC 60870-5-104</b> (TCP 2404): APCI + ASDU; <b>I-формат</b> — өгөгдөл (N(S), N(R) дугаартай), <b>S</b> — баталгаажуулалт (w = 8), <b>U</b> — STARTDT/TESTFR (t3 = 20 с). ASDU: төрөл (M_SP_TB_1, M_DP_TB_1 — CP56Time2a цагтай, M_ME_NC_1 — хэмжилт, C_DC_NA_1 — давхар команд, C_IC_NA_1 — GI), шалтгаан COT (3 spont, 6 Act, 7 ActCon, 10 ActTerm, 20 GI), нийтлэг хаяг CA, объектын хаяг IOA.</p>" +
      "<p><b>SBO:</b> Select (S/E = 1) → ActCon → Execute (S/E = 0) → ActCon → ActTerm; сонголт хугацаатай (≈ 15 с), Local/Remote түлхүүр ба блоклол шалгана. <b>Чанар:</b> IV — хүчингүй, NT — шинэчлэгдээгүй, SB — орлуулсан, BL — хаагдсан.</p>" +
      "<p><b>IEC 61850:</b> MMS — клиент/сервер (тайлан, команд), <b>GOOSE</b> — L2 multicast (VLAN, priority), &lt; 4 мс (trip, блоклол), stNum/sqNum давталттай; SV — дискретжүүлсэн утга.</p>" +
      "<p><b>SOE:</b> RTU/IED бүр үйл явдлыг өөрийн цагаар 1 мс-ийн нарийвчлалтай тэмдэглэнэ — бүх цаг GPS/PTP-ээр синхрон байх ёстой, эс тэгвээс шалтгаан-үр дагаврын дараалал буруу харагдана.</p>",
    safety: "Алсын командыг зөвхөн диспетчерийн зөвшөөрлөөр, хоёр алхамт (SBO); засварын бригад ажиллаж буй байгууламжийг Local/хоригоор түгжих; кибер аюулгүй байдал (IEC 62351, сегментчилэл, хандалтын эрх).",
    steps: ["Мнемосхем, RTU-ийн холбоо, IOA жагсаалттай танилцах", "Ерөнхий асуулга (GI) хийж COT = 20 мессежийг ажиглах", "Таслуурыг SBO-оор (Select → Execute) салгах/залгах", "Шууд гүйцэтгэх ба Local горимд командын татгалзлыг шалгах", "Гэмтэл үүсгэж SOE, GOOSE, АДЗ-ын дарааллыг унших", "Цагийн синхрончлолыг унтрааж SOE-ийн дараалал алдагдахыг харах", "RTU2-ын холбоог тасалж чанарын тэмдэг, дохиоллыг ажиглах, ACK"],
    params: [
      { k: "obj", n: "Удирдах объект", opts: QB.map((q) => [q.k, `${q.k} — ${q.n}`]), v: "Q4" },
      { k: "mode", n: "Командын горим", opts: [["sbo", "Select-before-operate"], ["direct", "Шууд гүйцэтгэх"]], v: "sbo" },
      { k: "lr", n: "RTU2 (Хойд) түлхүүр", opts: [["remote", "Remote"], ["local", "Local (алсын удирдлага хориотой)"]], v: "remote" },
      { k: "link", n: "Холбооны төлөв", opts: [["ok", "Хэвийн (50–150 мс)"], ["slow", "Удаан (радио, 1.5–2 с)"], ["down", "RTU2 холбоо тасарсан"]], v: "ok" },
      { k: "ev", n: "Гэмтлийн хувилбар", opts: Object.entries(EV), v: "f1t" },
      { k: "sync", n: "Цагийн синхрончлол", opts: [["on", "GPS / PTP (±1 мс)"], ["off", "Синхронгүй (RTU2 +830 мс, RTU3 −410 мс)"]], v: "on" },
    ],
    actions: [{ k: "sel", n: "Select (сонгох)", icon: "check", pri: true }, { k: "exe", n: "Execute (гүйцэтгэх)", icon: "play" }, { k: "gi", n: "Ерөнхий асуулга (GI)", icon: "search" }, { k: "ev", n: "Гэмтэл үүсгэх", icon: "zap" }, { k: "ack", n: "Дохиолол ACK", icon: "check" }, { k: "norm", n: "Сүлжээг сэргээх", icon: "reset" }],
    chart: { x: "t, с", y: "P, МВт / U, кВ", type: "line", series: [{ n: "ΣP (Q1), МВт", c: "#0891b2" }, { n: "U Хойд 10 кВ, кВ", c: "#f59e0b" }] },
    cols: ["Цаг (SOE)", "RTU", "Объект", "Үйл явдал", "COT / чанар", "Тайлбар"],
    view: { pos: [-0.3, 6.8, 13.0], target: [-0.3, 1.4, -0.4] },
    reset() { fresh(); timers.length = 0; X.plotClear(); X.result(null); alarm(3, "SCADA эхэллээ — STARTDT act/con"); dirty = true; },
    onParam(k, v) {
      if (k === "link") { if (v === "down") { S.frozen[1] = { cb: S.cb.slice(), P: flows().P.slice(), U: flows().U[1] }; alarm(1, "RTU2: TCP холболт тасарсан (t1 timeout) — утгууд NT/IV"); X.step(6); } else if (S.frozen[1]) { alarm(3, "RTU2: холбоо сэргэв — STARTDT, автомат GI"); gi(); } }
      if (k === "sync") { alarm(2, v === "off" ? "Цагийн синхрончлол алдагдсан (GPS алдаа)" : "Цаг синхрончлогдов"); X.step(5); }
      dirty = true;
    },
    onAction(k) {
      if (k === "sel") select(); else if (k === "exe") execute(); else if (k === "gi") gi(); else if (k === "ev") event();
      else if (k === "ack") { S.alarms.forEach((a) => (a.ack = true)); X.step(6); }
      else if (k === "norm") { S.flt = null; QB.forEach((q, i) => { if (!S.cb[i]) cbOp(i, true, null); }); alarm(3, "Сүлжээг хэвийн схемд оруулав"); }
      if (k === "ev" || k === "norm") X.result(null);
      dirty = true;
    },
    tick(dt) {
      S.t += dt; S.t3 += dt;
      for (let i = timers.length - 1; i >= 0; i--) if (S.t >= timers[i].at) { const f = timers[i].f; timers.splice(i, 1); f(); }
      S.q = S.q.filter((m) => { if (!linkOK(m.rtu)) return false; if (S.t < m.at) return true; iFrame("←", m.rtu, m.s); m.cb && m.cb(); COM[m.rtu].set(true, 1.5); m.flash = 0.6; S.lastRx[m.rtu] = S.t; return false; });
      if (S.t3 > 20) { S.t3 = 0; [0, 1, 2].forEach((rt) => { log("→", rt, "U: TESTFR act"); if (linkOK(rt)) send(rt, "U: TESTFR con"); }); }
      SS.forEach((s, i) => { if (S.t - S.lastRx[i] > 0.5) COM[i].set(false); COM[i].tick(dt); ST[i].ll.set(true, linkOK(i) ? "#22c55e" : "#d946ef"); });
      // SOE дарааллын шинжилгээ (синхронгүй үед)
      if (S.soe.length > 1 && !S.soeChk && S.flt && S.t - S.flt.t > 2) { S.soeChk = true; const srt = S.soe.slice().sort((a, b) => a.ts - b.ts), wrong = srt.some((e, i) => i && e === S.soe[0]);
        X.result(`<b>SOE дараалал (цагаар эрэмбэлсэн):</b><br>${srt.slice(0, 8).map((e) => `${tstr(e.ts).slice(3)} RTU${e.rtu + 1} ${e.obj}: ${e.txt}`).join("<br>")}${X.p.sync === "off" ? "<br><b style='color:#dc2626'>Цаг синхронгүй — RTU хоорондын дараалал (шалтгаан → үр дагавар) буруу харагдаж байна!</b>" : ""}`); void wrong; }
      if (!S.flt) S.soeChk = false;
      S.ld = S.ld.map((v, i) => clamp(v + R.g() * 0.02, [5.5, 7.2, 4.4][i], [7.0, 9.0, 5.6][i]));
      const f = flows();
      if (gT(dt)) { const u = S.frozen[1] ? S.frozen[1].U : f.U[1]; S.trend.push([S.t, f.P[0], u]); if (S.trend.length > 300) S.trend.shift(); X.plot(0, S.t, f.P[0]); X.plot(1, S.t, u); }
      QB.forEach((q, i) => { CBm[i].color.copy(S.cb[i] ? cRed : cGrn); CBm[i].emissive.copy(CBm[i].color); });
      if (gB(dt) || dirty) { dirty = false; bd.scr.set(() => drawBoard());
        con.scr.set((c, Wd, H) => { txt(c, "IEC 104 мессеж", 10, 16, { f: F(16, 800), c: "#7dd3fc" }); S.log.forEach((s, i) => txt(c, s.slice(0, 62), 10, 40 + i * 20, { f: FM(12), c: s.includes("←") ? "#86efac" : s.includes("⇄") ? "#f0abfc" : "#fde68a" })); });
        SS.forEach((s, i) => setL(LB[i], `${s.n.split(" ")[0]}: ${nf(f.U[i], 2)} кВ${linkOK(i) ? "" : " (NT)"}`)); }
    },
    read() {
      const f = flows(), nAl = S.alarms.filter((a) => !a.ack).length;
      return [["Цаг (мастер)", tstr(S.t)], ["Таслуурууд", QB.map((q, i) => q.k + (S.cb[i] ? "●" : "○")).join(" ")], ["ΣP (Q1)", nf(f.P[0], 2), "МВт"], ["U Төв / Хойд / Зүүн", f.U.map((u) => nf(u, 2)).join(" / "), "кВ"],
        ["Сонголт (SBO)", S.sel ? `${QB[S.sel.i].k} → ${S.sel.val ? "ON" : "OFF"} (${nf(15 - (S.t - S.sel.t), 0)} с)` : "—"], ["RTU холбоо", [0, 1, 2].map((i) => "R" + (i + 1) + (linkOK(i) ? "✓" : "✗")).join(" ")], ["Холбооны хоцрогдол", X.p.link === "slow" ? "1.4–2.0 с" : "50–150 мс"],
        ["N(S) / N(R) (R1)", `${S.ns[0]} / ${S.nr[0]}`], ["SOE бичлэг", S.soe.length], ["Идэвхтэй дохиолол", nAl], ["GOOSE stNum", S.goose], ["Цагийн синхрон", X.p.sync === "on" ? "GPS/PTP ±1 мс" : "АЛДАГДСАН"]];
    },
    busy: () => timers.length > 0 || S.q.length > 0,
    snap: () => ({ cb: S.cb, t: S.t, alarms: S.alarms.slice(0, 6), soe: S.soe.slice(-20) }),
    load(s) { if (!s) return; if (Array.isArray(s.cb)) S.cb = s.cb.map(Boolean); S.t = +s.t || S.t; if (Array.isArray(s.alarms)) S.alarms = s.alarms; if (Array.isArray(s.soe)) S.soe = s.soe; dirty = true; },
  };
  return I;
};

/* ======================= fault — гэмтлийн бүртгэл ба оношилгоо (COMTRADE, DFT, симметр бүрдүүлэгч, MCSA) ======================= */
ME.fault = (X) => {
  const L = 80, z1 = C(0.12, 0.40), z0 = C(0.30, 1.20), Zs1 = C(1.0, 8.0), Zs0 = C(1.5, 10.0), Zr1 = C(2.0, 12.0), Zr0 = C(3.0, 15.0), E = 63500 * 1.02, FS = 2000, NC = 40, W = TAU * 50;
  const FT = { AG: "A–газар", BG: "B–газар", CG: "C–газар", AB: "A–B", BC: "B–C", CA: "C–A", ABG: "A–B–газар", BCG: "B–C–газар", CAG: "C–A–газар", ABC: "Гурван фазын" };
  const MF = { ok: "Эрүүл хөдөлгүүр", bar1: "Роторын 1 саваа тасарсан", bar3: "Роторын 3 саваа тасарсан", ecc: "Агаарын завсрын эксцентриситет" };
  const ANS = Object.assign({ "-": "— сонгоогүй —" }, FT, MF);
  const R = rng(3131), gB = gate(4);
  let rec = null, an = null, spec = null, hid = null, dirty = true;
  const cur = () => hid && hid.kind === X.p.src ? hid : { ft: X.p.ft, d: +X.p.d, Rf: +X.p.Rf, ang: +X.p.ang, mf: X.p.src === "mcsa" ? X.p.mf || "ok" : null };
  // ---- шугамын гэмтлийн тооцоо (симметр бүрдүүлэгчийн арга) ----
  function solve(ft, d, Rf) {
    const m = clamp(d / L, 0.01, 0.99), ZL1 = cscale(z1, L), ZL0 = cscale(z0, L), Es = C(E, 0), Er = cpol(E * 0.99, -10);
    const Il = cdiv(csub(Es, Er), cadd(cadd(Zs1, ZL1), Zr1)), Vs = csub(Es, cmul(Zs1, Il)), Vf = csub(Vs, cmul(cscale(ZL1, m), Il));
    const zA1 = cadd(Zs1, cscale(ZL1, m)), zB1 = cadd(Zr1, cscale(ZL1, 1 - m)), zA0 = cadd(Zs0, cscale(ZL0, m)), zB0 = cadd(Zr0, cscale(ZL0, 1 - m));
    const Z1 = cpar(zA1, zB1), Z0 = cpar(zA0, zB0), k1 = cdiv(zB1, cadd(zA1, zB1)), k0 = cdiv(zB0, cadd(zA0, zB0)), Rf3 = C(3 * Rf, 0), Rf1 = C(Rf, 0);
    const ref = ft.includes("A") && !ft.startsWith("BC") && ft !== "BG" && ft !== "CG" ? 0 : 0;
    // жишиг фаз: 1ф — тухайн фаз; 2ф/2фГ — үлдсэн фаз (A'); 3ф — A
    const map = { AG: 0, BG: 1, CG: 2, BC: 0, CA: 1, AB: 2, BCG: 0, CAG: 1, ABG: 2, ABC: 0 }, k = map[ft]; void ref;
    let I1, I2, I0;
    if (ft.length === 2 && ft[1] === "G") { I1 = cdiv(Vf, cadd(cadd(cscale(Z1, 2), Z0), Rf3)); I2 = I1; I0 = I1; }
    else if (ft === "ABC") { I1 = cdiv(Vf, cadd(Z1, Rf1)); I2 = C(0); I0 = C(0); }
    else if (ft.length === 2) { I1 = cdiv(Vf, cadd(cscale(Z1, 2), Rf1)); I2 = cscale(I1, -1); I0 = C(0); }
    else { const Z0r = cadd(Z0, Rf3), Zp = cpar(Z1, Z0r); I1 = cdiv(Vf, cadd(Z1, Zp)); I2 = cscale(cmul(I1, cdiv(Z0r, cadd(Z1, Z0r))), -1); I0 = cscale(cmul(I1, cdiv(Z1, cadd(Z1, Z0r))), -1); }
    // реле талын гүйдэл, хүчдэл
    const S1 = cadd(Il, cmul(k1, I1)), S2 = cmul(k1, I2), S0 = cmul(k0, I0), V1 = csub(Es, cmul(Zs1, S1)), V2 = cscale(cmul(Zs1, S2), -1), V0 = cscale(cmul(Zs0, S0), -1);
    const ph = (x0, x1, x2) => [cadd(cadd(x0, x1), x2), cadd(cadd(x0, cmul(A240, x1)), cmul(A120, x2)), cadd(cadd(x0, cmul(A120, x1)), cmul(A240, x2))];
    const rot = cpol(1, -120 * k), mapP = (p) => { const r = p.map((q) => cmul(q, rot)); return k === 0 ? r : k === 1 ? [r[2], r[0], r[1]] : [r[1], r[2], r[0]]; };
    const pre = { I: ph(C(0), Il, C(0)), V: ph(C(0), Vs, C(0)) }, flt = { I: mapP(ph(S0, S1, S2)), V: mapP(ph(V0, V1, V2)) };
    const zl = cadd(Zs1, cscale(ZL1, m)), tau = zl[1] / (W * Math.max(0.1, zl[0] + Rf * 0.5));
    return { pre, flt, tau, Es };
  }
  function record() {
    const c = cur(), s = solve(c.ft, c.d, c.Rf), n = Math.round(0.3 * FS), t0 = 0.06 + c.ang / 360 / 50, tc = t0 + 0.06 + 0.045, ch = [[], [], [], [], [], []], trip = [];
    const inst = (p, t) => Math.SQRT2 * (p[0] * Math.cos(W * t) - p[1] * Math.sin(W * t));
    for (let i = 0; i < n; i++) { const t = i / FS;
      for (let p = 0; p < 3; p++) {
        let v, cu; if (t < t0) { v = inst(s.pre.V[p], t); cu = inst(s.pre.I[p], t); }
        else if (t < tc) { v = inst(s.flt.V[p], t); const dc = (inst(s.pre.I[p], t0) - inst(s.flt.I[p], t0)) * Math.exp(-(t - t0) / s.tau); cu = inst(s.flt.I[p], t) + dc; }
        else { v = inst(cmul(s.Es, p === 0 ? C(1) : p === 1 ? A240 : A120), t); cu = 0; }
        ch[p].push(v / 1000 * (1 + R.g() * 0.003)); ch[3 + p].push(cu / 1000 * (1 + R.g() * 0.004) + R.g() * 0.002); }
      trip.push(t >= t0 + 0.06 && t < tc + 0.02 ? 1 : 0); }
    rec = { ch, trip, t0, tc, c, n }; an = null; X.chartCfg({ x: "t, мс", y: "i, кА", type: "line", series: [{ n: "i_A", c: "#ca8a04" }, { n: "i_B", c: "#16a34a" }, { n: "i_C", c: "#dc2626" }], xr: [0, 300], logy: false, yr: undefined });
    for (let p = 0; p < 3; p++) X.plotSet(p, ch[3 + p].filter((_, i) => i % 2 === 0).map((v, i) => [i * 2 / FS * 1000, v]));
    X.step(0); dirty = true;
  }
  // нэг үеийн DFT (t0 + 30…50 мс)
  function dft() {
    if (!rec) { X.note("Эхлээд «Гэмтэл бүртгэх»", true); return; }
    const a = Math.round((rec.t0 + 0.03) * FS), P = rec.ch.map((x) => { let re = 0, im = 0; for (let k = 0; k < NC; k++) { const th = TAU * (a + k) / NC; re += x[a + k] * Math.cos(th); im -= x[a + k] * Math.sin(th); } return C(re * Math.SQRT2 / NC, im * Math.SQRT2 / NC); });
    const [Va, Vb, Vc, Ia, Ib, Ic] = P, sym = (x, y, z) => [cscale(cadd(cadd(x, y), z), 1 / 3), cscale(cadd(cadd(x, cmul(A120, y)), cmul(A240, z)), 1 / 3), cscale(cadd(cadd(x, cmul(A240, y)), cmul(A120, z)), 1 / 3)];
    const [I0, I1, I2] = sym(Ia, Ib, Ic), [V0, V1, V2] = sym(Va, Vb, Vc), Im = [Ia, Ib, Ic].map(cabs), mx = Math.max(...Im), r0 = cabs(I0) / cabs(I1), r2 = cabs(I2) / cabs(I1);
    let ph = ["A", "B", "C"].filter((_, i) => Im[i] > 0.45 * mx), gnd = r0 > 0.08; if (ph.length === 3 && r2 < 0.1) gnd = false;
    let type = ph.length === 3 ? "ABC" : ph.length === 1 ? ph[0] + "G" : (ph.join("") === "AC" ? "CA" : ph.join("")) + (gnd ? "G" : "");
    if (ph.length === 1 && !gnd) type = ph[0] + "G";
    an = { P, I0, I1, I2, V0, V1, V2, r0, r2, type }; X.step(1);
    X.row([rec.c === hid ? "даалгавар" : "бичлэг", `${hid && rec.c === hid ? "?" : FT[rec.c.ft]} / ${FT[type] || type}`, nf(r0, 3), nf(r2, 3), "—", "—", "—", `|I1| ${nf(cabs(I1), 2)} кА, |V2| ${nf(cabs(V2), 2)} кВ`]); dirty = true;
  }
  function locate() {
    if (!an) dft(); if (!an) return;
    const [Va, Vb, Vc, Ia, Ib, Ic] = an.P, t = an.type, K0 = cdiv(csub(z0, z1), cscale(z1, 3)), I0 = an.I0;
    const lp = { A: [Va, Ia], B: [Vb, Ib], C: [Vc, Ic] };
    let Z;
    if (t.length === 2 && t[1] === "G") { const [V, Ip] = lp[t[0]]; Z = cdiv(V, cadd(Ip, cmul(K0, cscale(I0, 3)))); }
    else { const p = t === "ABC" ? "AB" : t.replace("G", ""), a = lp[p[0]], b = lp[p[1]]; Z = cdiv(csub(a[0], b[0]), csub(a[1], b[1])); }
    const x = Z[1] / z1[1], tr = rec.c.d, err = x - tr; an.Z = Z; an.x = x;
    X.row([rec.c === hid ? "даалгавар" : "бичлэг", FT[t] || t, nf(an.r0, 3), nf(an.r2, 3), `${nf(Z[0], 2)} + j${nf(Z[1], 2)}`, nf(x, 1), rec.c === hid ? "?" : nf(err, 1) + " км", rec.c.Rf > 0 ? `R_f = ${rec.c === hid ? "?" : rec.c.Rf + " Ом"} → алдаа (алсын тэжээл)` : "металл БЗ"]);
    if (rec.c !== hid) X.result(`<b>Нэг талын реактансын арга:</b> Z = ${nf(Z[0], 2)} + j${nf(Z[1], 2)} Ом → x = X/x₁ = ${nf(Z[1], 2)}/${z1[1]} = <b>${nf(x, 1)} км</b> (жинхэнэ ${tr} км, алдаа ${nf(err, 1)} км = ${nf(err / L * 100, 1)} % L). ${rec.c.Rf > 0 ? "R_f ба алсын тэжээлийн гүйдлийн фазын зөрүүгээс X хэмжилт алдаатай (Такагийн арга, хоёр талын арга үүнийг засна)." : ""}`);
    X.step(2); dirty = true;
  }
  function mcsa() {
    const c = cur(), s = 0.032 * clamp(+X.p.load / 100, 0.05, 1.3), f = 50, fr = (1 - s) * f / 2, n = 4096, fs = 1000, re = new Float64Array(n), im = new Float64Array(n);
    const sb = c.mf === "bar1" ? 10 ** (-46 / 20) : c.mf === "bar3" ? 10 ** (-37 / 20) : 10 ** (-62 / 20), ec = c.mf === "ecc" ? 10 ** (-40 / 20) : 10 ** (-66 / 20), ld = clamp(+X.p.load / 100, 0.05, 1.3);
    for (let i = 0; i < n; i++) { const t = i / fs, w = 0.5 - 0.5 * Math.cos(TAU * i / (n - 1)); re[i] = w * (Math.sin(TAU * f * t) + sb * ld * (Math.sin(TAU * (1 - 2 * s) * f * t) + 0.8 * Math.sin(TAU * (1 + 2 * s) * f * t)) + ec * (Math.sin(TAU * (f - fr) * t) + Math.sin(TAU * (f + fr) * t)) + 0.012 * Math.sin(TAU * 250 * t) + R.g() * 2e-4); }
    fft(re, im); const df = fs / n, pts = []; let mx = 0; for (let k = 0; k < n / 2; k++) mx = Math.max(mx, Math.hypot(re[k], im[k]));
    for (let k = Math.round(10 / df); k <= Math.round(100 / df); k++) pts.push([k * df, 20 * lg(Math.hypot(re[k], im[k]) / mx)]);
    spec = { pts, s, fr, f1: (1 - 2 * s) * f, f2: (1 + 2 * s) * f, c, df };
    X.chartCfg({ x: "f, Гц", y: "дБ (үндсэн гармоникоос)", type: "line", series: [{ n: "Гүйдлийн спектр", c: "#2563eb" }], xr: [10, 100], yr: [-90, 5] }); X.plotClear(); X.plotSet(0, pts);
    X.step(4); dirty = true;
  }
  function peakAt(fq) { if (!spec) return -99; let b = -99; for (const p of spec.pts) if (Math.abs(p[0] - fq) < 0.4) b = Math.max(b, p[1]); return b; }

  /* ---- 3D ---- */
  const bay = new T.Group(); bay.position.set(-6.0, 0, 0.3); X.g.add(bay);
  bay.add(X.box(1.6, 0.1, 1.6, "#9ca3af")); [-0.5, 0.5].forEach((x) => { const p = X.box(0.12, 2.6, 0.12, "#64748b"); p.position.x = x; bay.add(p); }); const cbeam = X.box(1.2, 0.1, 0.12, "#64748b"); cbeam.position.y = 2.6; bay.add(cbeam);
  const cbk = X.box(0.4, 0.6, 0.4, "#475569"); cbk.position.set(0, 0.1, 0.4); bay.add(cbk); const ctb = bushing(X, 0.7, 0.07); ctb.position.set(-0.3, 0.7, 0.4); bay.add(ctb); const vtb = bushing(X, 0.9, 0.08); vtb.position.set(0.35, 0.1, -0.4); bay.add(vtb);
  X.tag(bay, "110 кВ шугамын нүд: таслуур, ГТТ, ХТТ — дистанц хамгаалалт (21) ба гэмтлийн бүртгэгч рүү");
  const xs = (d) => -5.2 + d / L * 11.2;
  for (let i = 0; i <= 6; i++) { const p = pylon(X, 1.8); p.position.set(xs(i * L / 6), 0, 0.3); X.g.add(p); }
  [-0.3, 0, 0.3].forEach((dz, i) => X.g.add(X.tube([[xs(0), 1.48 + i * 0.04, 0.3 + dz], [xs(L / 2), 1.32, 0.3 + dz], [xs(L), 1.48, 0.3 + dz]], 0.012, "#334155")));
  const remote = X.box(1.0, 1.0, 1.0, "#94a3b8"); remote.position.set(6.6, 0, 0.3); X.g.add(remote); X.tag(remote, "Алсын дэд станц (тэжээлтэй — алсын тэжээлийн гүйдэл)");
  const fsp = spark(X, 0.35, "#fde68a"); X.g.add(fsp.g); const fmk = X.cyl(0.03, 0.03, 1.5, own(X, "#dc2626", { e: "#dc2626", ei: 0.8 }), { seg: 8 }); X.g.add(fmk);
  const dfr = cabinet(X, 1.0, 2.2, 0.7, "#d4d9df"); X.add(dfr, -6.9, 0, 1.9); dfr.rotation.y = 0.6; const dscr = X.screen(0.7, 0.45, { px: 240, bg: "#04110c", fg: "#7dffb2" }); dscr.mesh.position.set(0, 1.6, 0.36); dfr.add(dscr.mesh);
  X.tag(dfr, "Гэмтлийн бүртгэгч (DFR): 2 кГц дискретжүүлэлт, 16 бит, COMTRADE (IEEE C37.111) файл");
  const mot = motorBody(X, 0.45, 1.1, "#2f6f9f", { shaftL: 0.4, shaftR: 0.05 }); X.add(mot.g, 4.6, 0, 2.2); X.tag(mot.g, "Асинхрон хөдөлгүүр 90 кВт, 4 туйлт — MCSA (гүйдлийн хавчаараар хэмжинэ)");
  const clampM = new T.Mesh(new T.TorusGeometry(0.14, 0.04, 8, 20), X.mat("#facc15")); clampM.position.set(3.6, 0.5, 2.2); X.g.add(clampM);
  X.g.add(X.tube([[4.6, 1.15, 2.2], [3.6, 0.5, 2.2], [2.6, 0.1, 2.4]], 0.04, "#111827"));
  const bd = board(X, 5.6, 3.0, { px: 1200, y: 1.2 }); X.add(bd.g, 1.2, 0, -3.0); X.tag(bd.g, "COMTRADE харагч: 6 аналог + дижитал суваг, фазор, симметр бүрдүүлэгч / MCSA спектр");
  const lbF = X.label("", [-2.5, 2.2, 0.3]);

  function drawBoard() {
    const c = bd.scr.ctx, Wd = bd.scr.W, H = bd.scr.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H);
    if (X.p.src === "mcsa") {
      txt(c, "MCSA — хөдөлгүүрийн гүйдлийн спектр (Hann, N = 4096, Δf = 0.24 Гц)", 20, 30, { f: F(22, 800), c: "#e2e8f0" });
      if (!spec) { txt(c, "«Гэмтэл бүртгэх» дарж гүйдлийг бичнэ", 40, 120, { f: F(20, 700), c: "#94a3b8" }); return; }
      gplot(c, 10, 50, Wd * 0.68, H - 60, [{ pts: spec.pts, c: "#38bdf8", w: 2 }], { dark: true, xr: [30, 70], yr: [-90, 5], xl: "f, Гц", yl: "дБ", fs: 15, lines: [{ x: spec.f1, n: "(1−2s)f", c: "#f87171" }, { x: spec.f2, n: "(1+2s)f", c: "#f87171" }, { x: 50 - spec.fr < 30 ? 31 : 50 - spec.fr, n: "f − f_r", c: "#fbbf24" }] });
      const x0 = Wd * 0.7; [["Гулсалт s", nf(spec.s * 100, 2) + " %"], ["2sf", nf(2 * spec.s * 50, 2) + " Гц"], ["(1−2s)f", nf(spec.f1, 2) + " Гц → " + nf(peakAt(spec.f1), 1) + " дБ"], ["(1+2s)f", nf(spec.f2, 2) + " Гц → " + nf(peakAt(spec.f2), 1) + " дБ"], ["f ± f_r", nf(50 - spec.fr, 2) + " / " + nf(50 + spec.fr, 2) + " Гц → " + nf(peakAt(50 + spec.fr), 1) + " дБ"], ["Шалгуур (саваа)", "> −50 дБ: сэжигтэй, > −40 дБ: гэмтэл"]]
        .forEach(([a, b], i) => { txt(c, a, x0, 80 + i * 60, { f: F(16, 700), c: "#94a3b8" }); txt(c, b, x0, 104 + i * 60, { f: FM(15), c: "#e2e8f0" }); });
      return;
    }
    txt(c, "COMTRADE: 110 кВ шугам «Төв – Алс» (2 кГц)", 20, 28, { f: F(22, 800), c: "#e2e8f0" });
    if (!rec) { txt(c, "«Гэмтэл бүртгэх» дарна", 40, 120, { f: F(20, 700), c: "#94a3b8" }); return; }
    const cols = ["#facc15", "#4ade80", "#f87171"], names = ["Va", "Vb", "Vc", "Ia", "Ib", "Ic"], w = Wd * 0.62, h = (H - 90) / 7;
    const vmx = Math.max(...rec.ch.slice(0, 3).flat().map(Math.abs)), imx = Math.max(...rec.ch.slice(3).flat().map(Math.abs));
    for (let k = 0; k < 6; k++) { const y0 = 50 + k * h, mxk = k < 3 ? vmx : imx; c.strokeStyle = "#1e293b"; c.strokeRect(60, y0, w - 60, h - 6); txt(c, names[k], 10, y0 + h / 2, { f: F(15, 800), c: cols[k % 3] });
      c.strokeStyle = cols[k % 3]; c.lineWidth = 1.6; c.beginPath(); rec.ch[k].forEach((v, i) => { const x = 60 + i / rec.n * (w - 60), y = y0 + (h - 6) / 2 - v / mxk * (h - 12) / 2; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
    const yT = 50 + 6 * h; txt(c, "TRIP", 10, yT + h / 3, { f: F(14, 800), c: "#e2e8f0" }); c.strokeStyle = "#e2e8f0"; c.beginPath(); rec.trip.forEach((v, i) => { const x = 60 + i / rec.n * (w - 60), y = yT + h * 0.5 - v * h * 0.35; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    const tx = (t) => 60 + t / 0.3 * (w - 60); c.fillStyle = "rgba(56,189,248,0.15)"; c.fillRect(tx(rec.t0 + 0.03), 50, tx(rec.t0 + 0.05) - tx(rec.t0 + 0.03), 6 * h);
    [[rec.t0, "t₀"], [rec.tc, "тасрав"]].forEach(([t, n]) => { c.strokeStyle = "#e2e8f0"; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(tx(t), 46); c.lineTo(tx(t), 50 + 7 * h); c.stroke(); c.setLineDash([]); txt(c, n, tx(t) + 4, 44, { f: F(13, 700), c: "#e2e8f0" }); });
    // фазор ба симметр
    const cx = w + (Wd - w) / 2, cy = 190, rad = 130; txt(c, "Фазор (DFT, цэнхэр цонх)", w + 20, 46, { f: F(16, 800), c: "#e2e8f0" });
    c.strokeStyle = "#334155"; c.beginPath(); c.arc(cx, cy, rad, 0, TAU); c.stroke();
    if (an) { const vm = Math.max(...an.P.slice(0, 3).map(cabs)), im = Math.max(...an.P.slice(3).map(cabs));
      an.P.forEach((p, k) => { const s = k < 3 ? rad / vm : rad * 0.8 / im; c.strokeStyle = cols[k % 3]; c.lineWidth = k < 3 ? 2 : 4; c.setLineDash(k < 3 ? [6, 4] : []); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + p[0] * s, cy - p[1] * s); c.stroke(); c.setLineDash([]); });
      const bars = [["I0", cabs(an.I0)], ["I1", cabs(an.I1)], ["I2", cabs(an.I2)]], bm = Math.max(...bars.map((b) => b[1]), 1e-6);
      bars.forEach(([n, v], i) => { const x = w + 40 + i * 110, bh = 140 * v / bm; c.fillStyle = ["#a78bfa", "#38bdf8", "#f472b6"][i]; c.fillRect(x, 500 - bh, 60, bh); txt(c, `${n} ${nf(v, 2)} кА`, x + 30, 520, { f: F(14, 800), c: "#e2e8f0", a: "center" }); });
      txt(c, `I0/I1 = ${nf(an.r0, 2)}  I2/I1 = ${nf(an.r2, 2)} → ${FT[an.type] || an.type}`, w + 20, 560, { f: FM(15), c: "#fde68a" });
      if (an.x != null) txt(c, `Зай ≈ ${nf(an.x, 1)} км (Z = ${nf(an.Z[0], 1)} + j${nf(an.Z[1], 1)} Ом)`, w + 20, 590, { f: FM(15), c: "#4ade80" }); }
    else txt(c, "«DFT / симметр задлах»", cx, cy, { f: F(16, 700), c: "#94a3b8", a: "center" });
  }
  const I = {
    title: "Гэмтэл оношилгоо: гэмтлийн бүртгэгчийн (COMTRADE) долгион, DFT фазор, симметр бүрдүүлэгч, гэмтлийн зай, хөдөлгүүрийн гүйдлийн спектр (MCSA)",
    goal: "110 кВ шугамын гэмтлийн бүртгэгчийн <b>3 фазын гүйдэл, хүчдэлийн долгион</b>оос <b>DC бүрдүүлэгч</b>, гэмтлийн эхлэл ба таслалтыг тодорхойлох; <b>DFT</b>-ээр фазор гаргаж <b>симметр бүрдүүлэгч</b>ээр (I₀, I₁, I₂) гэмтлийн төрлийг ангилах; <b>нэг талын реактансын арга</b>аар гэмтлийн зайг тооцож R<sub>f</sub>-ийн нөлөөг үнэлэх; асинхрон хөдөлгүүрийн гүйдлийн спектрээр (<b>MCSA</b>) роторын саваа тасрах, эксцентриситетийг илрүүлэх; санамсаргүй гэмтлийг бие даан оношлох.",
    kit: ["Гэмтлийн бүртгэгч (DFR) 2 кГц, 16 бит, COMTRADE C37.111", "Дистанц хамгаалалтын реле (21), ГТТ 600/1, ХТТ 110/0.1 кВ", "COMTRADE шинжилгээний програм (фазор, симметр, гармоник)", "Гүйдлийн хавчаар + MCSA анализатор (FFT, ≥ 4 с бичлэг)", "110 кВ шугамын параметр: z₁ = 0.12 + j0.40, z₀ = 0.30 + j1.20 Ом/км, L = 80 км"],
    theory: "<p><b>DC бүрдүүлэгч:</b> i(t) = I<sub>m</sub>[sin(ωt + α − φ) − sin(α − φ)·e<sup>−t/τ</sup>], τ = X/(ωR) — гэмтэл хүчдэлийн тэг орчим (α ≈ 0) эхлэхэд хамгийн их. Бүтэн үеийн DFT: X = (√2/N)·Σx<sub>k</sub>·e<sup>−j2πk/N</sup> (DC-д мэдрэг — mimic шүүлтүүр).</p>" +
      "<p><b>Симметр бүрдүүлэгч:</b> I₀ = (I<sub>a</sub> + I<sub>b</sub> + I<sub>c</sub>)/3, I₁ = (I<sub>a</sub> + a·I<sub>b</sub> + a²·I<sub>c</sub>)/3, I₂ = (I<sub>a</sub> + a²·I<sub>b</sub> + a·I<sub>c</sub>)/3. 1ф-Г: I₀ ≈ I₁ ≈ I₂; 2ф: I₂ ≈ −I₁, I₀ = 0; 2ф-Г: I₀, I₂ ≠ 0; 3ф: зөвхөн I₁.</p>" +
      "<p><b>Гэмтлийн зай (нэг тал):</b> 1ф-Г: Z = V<sub>ф</sub>/(I<sub>ф</sub> + k₀·3I₀), k₀ = (z₀ − z₁)/(3z₁); 2ф: Z = (V<sub>b</sub> − V<sub>c</sub>)/(I<sub>b</sub> − I<sub>c</sub>); x = Im(Z)/Im(z₁). R<sub>f</sub> ба алсын тэжээлийн гүйдэл реактансыг гажуулна (хоёр талын арга, Такаги).</p>" +
      "<p><b>MCSA:</b> роторын саваа тасрахад (1 ± 2s)·f давтамжтай хажуугийн зурвас (дБ-ийн харьцаа ↔ тасарсан савааны тоо, бага ачаалалд 50 Гц-тэй ойр тул ялгахад хэцүү); эксцентриситет — f ± f<sub>r</sub> (f<sub>r</sub> = (1 − s)·f/p).</p>",
    safety: "ГТТ-ийн хоёрдогч хэлхээнд хавчаар ашиглах (хэлхээ нээхгүй); бүртгэгчийн файлыг өөрчлөхгүй (нотлох баримт); MCSA хэмжилтийг ажиллаж буй хөдөлгүүрийн шүүгээнд — нуман гэрлийн хамгаалалтын хувцастай.",
    steps: ["Гэмтлийн хувилбарыг сонгож бүртгэлийг (COMTRADE) нээх", "Долгионоос гэмтлийн эхлэл, DC бүрдүүлэгч, таслалтын хугацааг унших", "DFT-ээр фазор, симметр бүрдүүлэгчийг гаргаж төрлийг ангилах", "Нэг талын арга: гэмтлийн зайг тооцож R_f-ийн нөлөөг үнэлэх", "MCSA: ачааллыг өөрчилж (1 ± 2s)f зурвасыг ажиглах", "Санамсаргүй гэмтлийг оношилж хариугаа шалгах"],
    params: [
      { k: "src", n: "Объект", opts: [["rec", "110 кВ шугамын гэмтлийн бүртгэл"], ["mcsa", "Хөдөлгүүрийн гүйдэл (MCSA)"]], v: "rec" },
      { k: "ft", n: "Гэмтлийн төрөл (шугам)", opts: Object.entries(FT), v: "AG" },
      { k: "d", n: "Гэмтлийн зай", u: "км", min: 2, max: 78, step: 1, v: 35 },
      { k: "Rf", n: "Гэмтлийн (нумын) эсэргүүцэл R_f", u: "Ом", min: 0, max: 40, step: 1, v: 0 },
      { k: "ang", n: "Эхлэх агшны өнцөг (Va-аас)", u: "°", min: 0, max: 180, step: 5, v: 0 },
      { k: "mf", n: "Хөдөлгүүрийн төлөв (MCSA)", opts: Object.entries(MF), v: "bar1" },
      { k: "load", n: "Хөдөлгүүрийн ачаалал", u: "%", min: 10, max: 120, step: 5, v: 90 },
      { k: "ans", n: "Миний онош (даалгавар)", opts: Object.entries(ANS), v: "-" },
    ],
    actions: [{ k: "rec", n: "Гэмтэл бүртгэх", icon: "rec", pri: true }, { k: "dft", n: "DFT / симметр задлах", icon: "search" }, { k: "loc", n: "Зай тооцох", icon: "tag" }, { k: "rnd", n: "Санамсаргүй гэмтэл (даалгавар)", icon: "shuffle" }, { k: "chk", n: "Хариу шалгах", icon: "check" }],
    chart: { x: "t, мс", y: "i, кА", type: "line", series: [{ n: "i_A", c: "#ca8a04" }, { n: "i_B", c: "#16a34a" }, { n: "i_C", c: "#dc2626" }] },
    cols: ["Бичлэг", "Төрөл (жинх./тодорх.)", "I₀/I₁", "I₂/I₁", "Z, Ом", "Зай, км", "Алдаа", "Тэмдэглэл"],
    view: { pos: [-0.5, 6.0, 12.8], target: [-0.3, 1.9, -0.8] },
    reset() { rec = null; an = null; spec = null; hid = null; X.plotClear(); X.result(null); I.onParam("src", X.p.src); },
    onParam(k, v) {
      if (k === "src") { mot.g.visible = clampM.visible = true; if (v === "mcsa") mcsa(); else record(); return; }
      if (k === "mf" || k === "load") { if (X.p.src === "mcsa") mcsa(); return; }
      if (k === "ans") return;
      if (X.p.src === "rec" && (!hid || hid.kind !== "rec")) record();
    },
    onAction(k) {
      if (k === "rec") { if (X.p.src === "mcsa") mcsa(); else record(); }
      else if (k === "dft") { if (X.p.src === "mcsa") { mcsa(); return; } dft(); }
      else if (k === "loc") { if (X.p.src === "mcsa") { X.note("Зай — зөвхөн шугамын бичлэгт", true); return; } locate(); }
      else if (k === "rnd") { const keys = Object.keys(FT), mk = Object.keys(MF);
        hid = X.p.src === "mcsa" ? { kind: "mcsa", mf: mk[Math.floor(R() * mk.length)] } : { kind: "rec", ft: keys[Math.floor(R() * keys.length)], d: Math.round(5 + R() * 70), Rf: Math.round(R() * 3) * 5, ang: Math.round(R() * 36) * 5 };
        X.note("Нууц гэмтэл бүртгэгдлээ — шинжилж онош, зайгаа («Гэмтлийн зай» гулсуур) оруулна"); X.result(null); if (X.p.src === "mcsa") mcsa(); else record(); }
      else if (k === "chk") { if (!hid) { X.note("Эхлээд «Санамсаргүй гэмтэл»", true); return; }
        if (hid.kind === "mcsa") { const ok = X.p.ans === hid.mf; X.row(["даалгавар MCSA", `${MF[hid.mf]} / ${ANS[X.p.ans]}`, "—", "—", "—", "—", ok ? "ЗӨВ" : "буруу", `s = ${spec ? nf(spec.s * 100, 2) : "—"} %`]); X.result(ok ? `<b style="color:#16a34a">Зөв:</b> ${MF[hid.mf]}.` : `<b style="color:#dc2626">Буруу</b> — (1 ± 2s)f ба f ± f_r зурвасын түвшинг дахин үз.`); if (ok) { hid = null; X.step(5); } }
        else { const okT = X.p.ans === hid.ft, de = Math.abs(+X.p.d - hid.d), okD = de <= 0.05 * L; X.row(["даалгавар", `${FT[hid.ft]} / ${ANS[X.p.ans]}`, "—", "—", "—", `${X.p.d} (жинх. ${hid.d})`, nf(de, 0) + " км", okT && okD ? "ЗӨВ" : okT ? "төрөл зөв, зай алдаатай" : "төрөл буруу"]);
          X.result(okT && okD ? `<b style="color:#16a34a">Зөв онош:</b> ${FT[hid.ft]}, ${hid.d} км (R_f = ${hid.Rf} Ом, α = ${hid.ang}°). Таны зай ${X.p.d} км.` : `<b style="color:#dc2626">${okT ? "Төрөл зөв, зай ±4 км-ээс их зөрсөн" : "Гэмтлийн төрөл буруу"}</b> — I₀/I₁, I₂/I₁ ба фазын гүйдлийн хэмжээг дахин шинжил; зай: x = Im(Z)/0.40.`); if (okT && okD) { hid = null; X.step(5); } } }
      dirty = true;
    },
    tick(dt) {
      fsp.tick(dt);
      const c = cur(), isRec = X.p.src === "rec"; fmk.visible = isRec && !!rec && !(hid && hid.kind === "rec"); fmk.position.set(xs(c.d || 0), 0, 0.3); fsp.g.position.set(xs(c.d || 0), 1.45, 0.3);
      if (isRec && rec && Math.random() < dt * 0.4 && fmk.visible) fsp.hit(0.9);
      mot.shaft.rotation.x += dt * 25 * (X.p.src === "mcsa" ? 1 : 0.2);
      if (gB(dt) || dirty) { dirty = false; bd.scr.set(() => drawBoard()); dscr.set(isRec ? (rec ? ["TRIG " + (hid ? "??" : rec.c.ft), `t₀ ${nf(rec.t0 * 1000, 1)} мс`] : ["READY"]) : ["MCSA", spec ? `s ${nf(spec.s * 100, 2)} %` : "—"]);
        setL(lbF, isRec ? (rec ? (hid ? "Нууц гэмтэл — байршлыг тооцоол" : `${FT[c.ft]} @ ${c.d} км, R_f ${c.Rf} Ом`) : "") : spec ? MF[c.mf] && !hid ? MF[c.mf] : "MCSA даалгавар" : ""); }
    },
    read() {
      if (X.p.src === "mcsa") { const s = spec; return [["Объект", "Хөдөлгүүр 90 кВт, 4 туйлт"], ["Ачаалал", X.p.load, "%"], ["Гулсалт s", s ? nf(s.s * 100, 2) : "—", "%"], ["(1−2s)f / (1+2s)f", s ? `${nf(s.f1, 2)} / ${nf(s.f2, 2)} Гц` : "—"], ["Зурвасын түвшин", s ? `${nf(peakAt(s.f1), 1)} / ${nf(peakAt(s.f2), 1)} дБ` : "—"], ["f ± f_r", s ? `${nf(50 - s.fr, 2)} / ${nf(50 + s.fr, 2)} Гц, ${nf(peakAt(50 + s.fr), 1)} дБ` : "—"], ["Давтамжийн нарийвчлал", "0.244 Гц (4.1 с)"], ["Даалгавар", hid ? "идэвхтэй" : "—"]]; }
      const a = an || {}, ip = rec ? [3, 4, 5].map((k) => Math.max(...rec.ch[k].map(Math.abs))) : [0, 0, 0];
      return [["Бүртгэл", rec ? (hid ? "даалгавар (нууц)" : `${FT[rec.c.ft]}, ${rec.c.d} км`) : "—"], ["t₀ / таслалт", rec ? `${nf(rec.t0 * 1000, 1)} / ${nf(rec.tc * 1000, 1)} мс` : "—"], ["Гүйдлийн оргил A/B/C", ip.map((v) => nf(v, 2)).join(" / "), "кА"],
        ["|I₀| / |I₁| / |I₂|", a.I1 ? `${nf(cabs(a.I0), 2)} / ${nf(cabs(a.I1), 2)} / ${nf(cabs(a.I2), 2)} кА` : "—"], ["I₀/I₁, I₂/I₁", a.I1 ? `${nf(a.r0, 2)}, ${nf(a.r2, 2)}` : "—"], ["Ангилал", a.type ? FT[a.type] || a.type : "—"],
        ["Z (реле талаас)", a.Z ? `${nf(a.Z[0], 2)} + j${nf(a.Z[1], 2)} Ом` : "—"], ["Тооцоолсон зай", a.x != null ? nf(a.x, 1) : "—", "км"], ["Шугамын z₁", "0.12 + j0.40 Ом/км, L = 80 км"], ["k₀", nf(cabs(cdiv(csub(z0, z1), cscale(z1, 3))), 3)]];
    },
    snap: () => ({ hid }),
    load(s) { if (!s) return; hid = s.hid || null; if (X.p.src === "mcsa") mcsa(); else record(); },
  };
  shadow(mot.g);
  return I;
};

L.sim("eauto", (X, mode, sub) => (ME[mode] || ME.mctl)(X, sub));
})();
