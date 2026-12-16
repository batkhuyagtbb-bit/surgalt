/* surgalt.mn — лабораторийн хөдөлгүүр «melec»: уурхайн цахилгаан техник (их сургуулийн «Уул уурхайн цахилгаан механик» хөтөлбөр).
   xfmr   — хүчний трансформаторын туршилт (TTR, холболтын бүлэг, ХЯ / БЗ-ны туршилт, орлуулах схем, η(β), ΔU, зэрэгцээ ажиллагаа, мегаомметр, тосны BDV)
   supply — ил уурхайн цахилгаан хангамж (шаардлагын коэффициент, трансформатор, АС/КГЭ огтлол, хүчдэлийн уналт, экскаваторын асаалт, о.н.-ийн БЗ гүйдэл)
   motor  — асинхрон хөдөлгүүрийн туршилт (Т-орлуулах схем, ХЯ / түгжсэн ротор, T–n шинж, асаах аргууд, U/f, фазын тасралт, дулааны загвар)
   relay  — релейн хамгаалалтын уялдаа (IEC 60255-151 IDMT 51/50, интеграл дискний эмуляц, 67N, 87T, хоёрдогч гүйдлийн туршилт)
   earth  — газардуулга, цахилгаан аюулгүй байдал (Веннер, 62 %, хоёр давхаргат/хөлдсөн хөрс, IT сүлжээ, IEC 60479, алдагдлын реле, Ex)
   plc    — PLC-ийн шаталсан логик (жижиг ladder интерпретатор + процессын симулятор + автомат шалгагч)
   scada  — SCADA/HMI (зумпфын массын баланс, насосны H–Q, Modbus-ийн санал асуулга, чанарын тэмдэг, ISA-18.2 дохиолол, тариф)
   pfc    — чадлын коэффициент ба эрчим хүчний үр ашиг (Q_c, гармоник/резонанс, детюн реактор, ойртолтын хууль, ачааллын график)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том объектыг масштабтай загвараар үзүүлнэ). Хэмжилтийн шуугиан — сийдтэй санамсаргүй тоо.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай дахин зурна. */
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
// хүн (туршилтын манекен), өндөр ≈ 1.75 × s
function dummy(X, s = 1, hex = "#f59e0b") {
  const g = new T.Group(), m = X.mat(hex, { r: 0.6 }), sk = X.mat("#e2b48c", { r: 0.7 });
  [-1, 1].forEach((k) => { const l = X.cyl(0.07 * s, 0.06 * s, 0.85 * s, "#1e3a8a", { seg: 10 }); l.position.set(k * 0.11 * s, 0, 0); g.add(l); const b = X.box(0.14 * s, 0.07 * s, 0.26 * s, "#111827"); b.position.set(k * 0.11 * s, 0, 0.05 * s); g.add(b); });
  const tor = X.rbox(0.4 * s, 0.62 * s, 0.22 * s, 0.06 * s, m); tor.position.y = 0.85 * s; g.add(tor);
  const hd = X.sphere(0.12 * s, sk); hd.position.y = 1.62 * s; g.add(hd);
  const hat = X.sphere(0.135 * s, "#facc15", { seg: 16 }); hat.scale.y = 0.6; hat.position.y = 1.69 * s; g.add(hat);
  const armL = new T.Group(); armL.position.set(-0.25 * s, 1.4 * s, 0); g.add(armL); const aL = X.cyl(0.05 * s, 0.045 * s, 0.62 * s, m, { seg: 10 }); aL.rotation.x = Math.PI; armL.add(aL);
  const armR = new T.Group(); armR.position.set(0.25 * s, 1.4 * s, 0); g.add(armR); const aR = X.cyl(0.05 * s, 0.045 * s, 0.62 * s, m, { seg: 10 }); aR.rotation.x = Math.PI; armR.add(aR);
  return { g, armL, armR };
}
const fmtT = (s) => { s = Math.max(0, s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${String(h % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`; };

const ME = {};

/* ======================= xfmr — трансформаторын ХЯ, БЗ-ны туршилт ======================= */
ME.xfmr = (X) => {
  const TR = {
    s3: { n: "3 кВА 380/220 В сургалтын (Yyn0)", S: 3, U1: 380, U2: 220, grp: "Yyn0", clk: 0, P0: 45, Pk: 115, uk: 4.6, i0: 6.0, R60: 900, dar: 1.7, bdv: 52, cls: 10, plate: "ОСМ-3 · Yyn0 · 380/220 В" },
    t1000: { n: "1000 кВА 6/0.4 кВ Dyn11", S: 1000, U1: 6000, U2: 400, grp: "Dyn11", clk: 11, P0: 1550, Pk: 10800, uk: 5.5, i0: 1.2, R60: 2400, dar: 1.6, bdv: 58, cls: 10, plate: "ТМГ-1000/6 · Dyn11 · 6/0.4 кВ" },
    t6300: { n: "6300 кВА 35/6.3 кВ Yd11", S: 6300, U1: 35000, U2: 6300, grp: "Yd11", clk: 11, P0: 7400, Pk: 46500, uk: 7.5, i0: 0.8, R60: 3500, dar: 1.55, bdv: 61, cls: 35, plate: "ТМН-6300/35 · Yd11 · 35/6.3 кВ" },
    unk: { n: "Үл мэдэгдэх (630 кВА 10/0.4 кВ, ашиглалтаас ирсэн)", S: 630, U1: 10000, U2: 400, grp: "Dyn11", clk: 11, P0: 1340, Pk: 8150, uk: 5.75, i0: 1.9, R60: 320, dar: 1.12, bdv: 27, cls: 10, plate: "ТМ-630/10 · ? · 10/0.4 кВ", hide: true },
  };
  const tr = () => TR[X.p.tr] || TR.t1000;
  const R = rng(4127);
  let test = "oc", shorted = false, loadOn = false, par = false, ocP = [], scP = [], ldP = [], ttr = [], meg = null, oil = null, comp = null;
  let holdDir = 0, megT = -1, oilT = -1, oilN = 0, oilV = 0, spark = 0, nzT = 0, NZ = [0, 0, 0, 0], dirty = true, flt = "";
  const sat = (u) => (u + 0.25 * u ** 9) / 1.25; // соронзлох гүйдлийн ханалт (B–H шугаман бус)
  const rT = (tC) => (234.5 + tC) / (234.5 + 75); // R_t / R_75 (зэс)
  function base() {
    const t = tr(), I1n = t.S * 1e3 / (SQ3 * t.U1), I2n = t.S * 1e3 / (SQ3 * t.U2), Zb = t.U1 * t.U1 / (t.S * 1e3), Zk = t.uk / 100 * Zb, Rk75 = t.Pk / (3 * I1n * I1n);
    return { t, I1n, I2n, Zb, Zk, Rk75, Xk: Math.sqrt(Math.max(1e-12, Zk * Zk - Rk75 * Rk75)), k: t.U1 / t.U2 };
  }
  const pfv = () => +X.p.pf || 0.8, sinv = () => Math.sign(pfv()) * Math.sqrt(Math.max(0, 1 - pfv() * pfv()));
  // хэмжилтийн загвар: тухайн туршилтын багажийн заалт (шуугиангүй)
  function model() {
    const b = base(), t = b.t, tC = +X.p.temp, u = +X.p.u / 100, tap = +X.p.tap, kt = b.k * (1 + 0.025 * tap);
    if (test === "oc") {
      const U = u * t.U2, Ic0 = t.P0 / (SQ3 * t.U2), I0n = t.i0 / 100 * b.I2n, Im0 = Math.sqrt(Math.max(0, I0n * I0n - Ic0 * Ic0));
      const I = Math.hypot(Ic0 * u * (1 + 0.04 * Math.max(0, u - 1)), Im0 * sat(u)), P = t.P0 * u * u * (1 + 0.08 * Math.max(0, u - 1));
      return { U, I, P, cos: U > 0 ? P / (SQ3 * U * Math.max(I, 1e-9)) : 0, U1: U * kt, side: "НХ" };
    }
    if (test === "sc") {
      const U = u * t.U1, Rk = b.Rk75 * rT(tC);
      if (!shorted) { const Ic0 = t.P0 / (SQ3 * t.U1), I0n = t.i0 / 100 * b.I1n, Im0 = Math.sqrt(Math.max(0, I0n * I0n - Ic0 * Ic0)), I = Math.hypot(Ic0 * u, Im0 * sat(u)), P = t.P0 * u * u; return { U, I, P, cos: U > 0 ? P / (SQ3 * U * Math.max(I, 1e-9)) : 0, side: "ӨХ" }; }
      const Z = Math.hypot(Rk, b.Xk), I = U / SQ3 / Z, P = 3 * I * I * Rk * 1.03; // 1.03 — хана, бакны нэмэлт алдагдал
      return { U, I, P, cos: U > 0 ? P / (SQ3 * U * Math.max(I, 1e-9)) : 0, side: "ӨХ" };
    }
    if (test === "load") {
      const L = loadCalc(); return { U: L.U2, I: L.I2, P: L.P2 * 1e3, cos: Math.abs(pfv()), side: "НХ" };
    }
    return { U: 0, I: 0, P: 0, cos: 0, side: "" };
  }
  // ачаалал: η, ΔU, U₂ (тап, температур, зэрэгцээ ажиллагааг тооцно)
  function loadCalc() {
    const b = base(), t = b.t, tC = +X.p.temp, tap = +X.p.tap, beta = loadOn ? +X.p.beta / 100 : 0, cp = Math.abs(pfv()), sp = sinv();
    const Pk = t.Pk * rT(tC), ur = Pk / (t.S * 1e3) * 100, ux = Math.sqrt(Math.max(0, t.uk * t.uk - ur * ur));
    let b1 = beta, b2 = 0, Icirc = 0, uk2 = t.uk * (1 + +X.p.duk / 100);
    if (par) { const tot = 2 * beta, y1 = 1 / t.uk, y2 = 1 / uk2; b1 = tot * y1 / (y1 + y2); b2 = tot * y2 / (y1 + y2); Icirc = +X.p.dk / (t.uk + uk2) * 100; }
    const dU = b1 * (ur * cp + ux * sp) + b1 * b1 * (ux * cp - ur * sp) ** 2 / 200;
    const U20 = t.U2 / (1 + 0.025 * tap), U2 = U20 * (1 - dU / 100), P2 = b1 * t.S * cp, eta = P2 > 0 ? P2 / (P2 + t.P0 / 1e3 + b1 * b1 * Pk / 1e3) * 100 : 0;
    return { beta, b1, b2, Icirc, dU, U20, U2, P2, eta, I2: b1 * b.I2n, ur, ux, Pk, bopt: Math.sqrt(t.P0 / Pk), uk2 };
  }
  const etaAt = (beta, cp) => { const t = tr(), Pk = t.Pk * rT(+X.p.temp), P2 = beta * t.S * cp; return P2 / (P2 + t.P0 / 1e3 + beta * beta * Pk / 1e3) * 100; };

  /* ---- 3D: туршилтын талбай ---- */
  const TX = -1.2, TZ = -0.7;
  const XF = xfmrModel(X, { w: 2.5, h: 2.1, d: 1.3, plate: tr().plate }); X.add(XF.g, TX, 0, TZ);
  const npS = X.screen(1.0, 0.3, { px: 320, bg: "#e5e7eb", fg: "#0f172a" }); npS.mesh.position.set(TX, 0.25 + XF.H * 0.72, TZ + XF.D / 2 + 0.03); X.g.add(npS.mesh);
  X.tag(XF.tank, "Тостой хүчний трансформатор: бак, радиатор, консерватор, ӨХ/НХ оролт, ПБВ салаа сэлгэгч");
  X.tag(XF.tap, "Салаа сэлгэгч (ПБВ): ±2 × 2.5 % — зөвхөн хүчдэлгүй үед сэлгэнэ");
  const XF2 = xfmrModel(X, { w: 1.6, h: 1.4, d: 0.9, c: "#6b7785", plate: "T2 (зэрэгцээ)", hvH: 0.7 }); X.add(XF2.g, -5.6, 0, -1.9, 0.25);
  X.tag(XF2.tank, "Хоёр дахь трансформатор T2 — зэрэгцээ ажиллагааны туршилтад");
  // НХ-ийн богино холбогч шин
  const lvY = XF.topY + 0.48, bus = X.box(XF.W * 0.62, 0.06, 0.12, "#b87333", { m: 0.8, r: 0.3 }); X.add(bus, TX, lvY, TZ + XF.D * 0.34); bus.visible = false;
  X.tag(bus, "Богино холбогч зэс шин (НХ-ийн гаргалгааг богиносгоно)");
  // хашаа ба түгжээний гэрэл
  X.add(fence(X, -4.0, -2.5, 1.6, -2.5), 0, 0, 0); X.add(fence(X, -4.0, -2.5, -4.0, 1.4), 0, 0, 0); X.add(fence(X, 1.6, -2.5, 1.6, 1.4), 0, 0, 0);
  const lpPost = X.cyl(0.05, 0.05, 2.0, "#475569", { seg: 10 }); X.add(lpPost, 1.6, 0, 1.4);
  const ilk = lamp(X, "#ef4444", 0.12); ilk.g.position.set(1.6, 2.1, 1.46); X.g.add(ilk.g); X.tag(ilk.g, "Түгжээний гэрэл: улаан — хүчдэлтэй, хашаанд орохгүй");
  // хувьсах автотрансформатор (ЛАТР)
  const vg = new T.Group(); X.add(vg, 2.9, 0, 1.6);
  vg.add(X.cyl(0.62, 0.66, 0.9, "#4b5563", { m: 0.4, r: 0.45 })); const vTop = X.cyl(0.55, 0.55, 0.05, "#e5e7eb", { r: 0.4 }); vTop.position.y = 0.9; vg.add(vTop);
  const knob = new T.Group(); knob.position.y = 0.95; vg.add(knob); knob.add(X.cyl(0.2, 0.22, 0.16, "#111827")); const ptr = X.box(0.05, 0.03, 0.42, "#f8fafc"); ptr.position.set(0, 0.17, 0.12); knob.add(ptr);
  X.tag(vg, "Хувьсах автотрансформатор (ЛАТР) — хүчдэлийг 0-ээс шатлан өсгөнө");
  // хэмжүүрийн самбар (V, A, W) ба чадлын анализатор
  const pn = new T.Group(); X.add(pn, 4.75, 0, 0.6, -0.35);
  pn.add(X.rbox(2.9, 1.0, 1.2, 0.06, "#cbd2d9", { r: 0.5 })); const slope = X.box(2.9, 1.25, 0.12, "#2f3a46", { r: 0.5 }); slope.position.set(0, 1.0, -0.4); slope.rotation.x = -0.35; pn.add(slope);
  const mV = meter(X, "V"), mA = meter(X, "A"), mW = meter(X, "W", { red: 0.9 });
  [mV, mA, mW].forEach((m, i) => { m.g.position.set(-0.95 + i * 0.95, 1.65, -0.32); m.g.rotation.x = -0.35; pn.add(m.g); });
  X.tag(pn, "Хэмжүүрийн самбар: вольтметр, амперметр, ваттметр (cos φ бага үед ваттметрийн өнцгийн алдаа өснө)");
  const ana = X.device({ w: 1.5, h: 1.0, d: 0.9, color: "#1f2937", screen: { w: 1.3, h: 0.62, y: 0.6, bg: "#04110c", px: 360 } }); X.add(ana.g, 3.0, 0, -1.0, -0.25);
  X.tag(ana.g, "Чадлын анализатор: U, I, P, cos φ");
  // мегаомметр ба тосны цохигдох хүчдэлийн аппарат
  const mg = X.device({ w: 1.1, h: 0.5, d: 0.8, color: "#facc15", screen: { w: 0.7, h: 0.24, y: 0.3, bg: "#0b1a12", px: 220 } }); X.add(mg.g, 2.0, 0, 2.75, -0.2);
  X.tag(mg.g, "Мегаомметр 2500 В — R15, R60, шингээлтийн коэффициент R60/R15");
  const ob = X.device({ w: 1.6, h: 1.0, d: 1.2, color: "#e5e7eb", screen: { w: 0.9, h: 0.3, y: 0.75, bg: "#111827", px: 240 } }); X.add(ob.g, -6.2, 0, 2.2, 0.35);
  const cupG = X.vessel("beaker", { r: 0.26, h: 0.42, color: "#e8c35a", level: 0.7 }); cupG.g.position.set(-6.2, 1.0, 2.0); X.g.add(cupG.g);
  const spk = X.sphere(0.07, basic(X, { c: "#bfdbfe", op: 0.9, add: true })); spk.position.set(-6.2, 1.2, 2.0); X.g.add(spk); spk.visible = false;
  X.tag(ob.g, "Тосны цохигдох хүчдэлийн аппарат (АИИ-70 төрөл), 2.5 мм завсар, 6 удаагийн дундаж");
  // ачааллын реостат
  const lb = new T.Group(); X.add(lb, -6.3, 0, -0.1, 0.35); lb.add(cabinet(X, 1.5, 1.8, 1.0, "#9aa5b1"));
  const coilM = own(X, "#7c2d12", { e: "#ff5a1f", ei: 0, r: 0.6 });
  for (let i = 0; i < 4; i++) { const c = new T.Mesh(new T.TorusGeometry(0.1, 0.025, 6, 14), coilM); c.position.set(-0.45 + i * 0.3, 1.2, 0.52); lb.add(c); const c2 = c.clone(); c2.position.y = 0.75; lb.add(c2); }
  X.tag(lb, "Ачааллын реостат / индуктив ачаалал — β, cos φ-ийг тохируулна");
  // утаснууд
  X.wire([2.9, 0.92, 1.6], [TX, XF.topY + 1.05, TZ - XF.D * 0.05], "#dc2626", { sag: 0.6, r: 0.03 });
  X.wire([TX + 0.4, lvY, TZ + XF.D * 0.34], [4.2, 0.95, 0.9], "#1d4ed8", { sag: 0.5, r: 0.03 });
  // самбар: тооцооны график (хоёр дахь график, вектор диаграм)
  const bd = board(X, 4.6, 2.7, { px: 1100, y: 1.0 }); X.add(bd.g, 5.9, 0, -2.4, -0.5); X.tag(bd.g, "Тооцооны самбар: P₀(U²), P_k(I²), U₂(β), цагийн аргын вектор диаграм");
  const lblU = X.label("", [TX, XF.topY + 1.6, TZ]), lblT = X.label("", [2.9, 1.5, 1.6]);
  X.label("ЛАТР", [2.9, 1.25, 2.3]); X.label("Ачааллын реостат", [-6.3, 2.0, 0.2]); X.label("Тосны BDV", [-6.2, 1.55, 2.6]);

  /* ---- самбар ба дэлгэцүүд ---- */
  function drawAna(m) {
    ana.scr.set([`${m.side || "—"}  U ${nf(m.U * (1 + NZ[0]), 1)} В`, `I ${nf(m.I * (1 + NZ[1]), 3)} А`, `P ${nf(m.P * (1 + NZ[2]) / (m.P > 2e4 ? 1e3 : 1), 2)} ${m.P > 2e4 ? "кВт" : "Вт"}`, `cos φ ${nf(m.cos, 3)}`]);
  }
  function drawBoard() {
    const c = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H, t = tr(), b = base();
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    const ttl = { ratio: "Холболтын бүлэг (цагийн арга) ба хувиргалтын коэффициент", oc: "Хоосон явалт: P₀ = f(U²) — шулуун бол гангийн алдагдал ∝ U²", sc: "Богино залгаа: P_k = f(I²) — зэсийн алдагдал ∝ I²", load: "Гадаад шинж U₂ = f(β), cos φ = 1 / 0.8 инд / 0.8 мбт" }[test];
    txt(c, ttl, 24, 30, { f: F(26, 800) });
    if (test === "ratio") {
      const cx = W * 0.3, cy = H * 0.58, Rr = H * 0.32;
      c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, Rr * 1.15, 0, TAU); c.stroke();
      for (let h = 0; h < 12; h++) { const a = h / 12 * TAU; txt(c, String(h || 12), cx + Math.sin(a) * Rr * 1.3, cy - Math.cos(a) * Rr * 1.3, { f: F(22, 700), a: "center", c: "#64748b" }); }
      const hvA = 0, shown = t.hide && !comp?.grpSeen ? null : t.clk;
      c.strokeStyle = "#dc2626"; c.lineWidth = 7; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - Rr); c.stroke(); txt(c, "ӨХ (A)", cx + 10, cy - Rr + 4, { f: F(22, 800), c: "#dc2626" });
      if (shown != null) { const a = shown / 12 * TAU + hvA; c.strokeStyle = "#2563eb"; c.lineWidth = 7; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(a) * Rr * 0.75, cy - Math.cos(a) * Rr * 0.75); c.stroke(); txt(c, "НХ (a)", cx + Math.sin(a) * Rr * 0.8 - 90, cy - Math.cos(a) * Rr * 0.8 - 14, { f: F(22, 800), c: "#2563eb" }); }
      txt(c, shown != null ? `Бүлэг: ${t.hide ? (comp?.grpSeen || "?") : t.grp} → ${shown === 0 ? "0°" : shown * 30 + "°"} шилжилт` : "Бүлэг: хэмжээгүй", W * 0.55, H * 0.3, { f: F(26, 800) });
      txt(c, `Паспорт: k = ${nf(b.k, 3)} (тап ${+X.p.tap > 0 ? "+" : ""}${+X.p.tap * 2.5} %)`, W * 0.55, H * 0.42, { f: F(22, 600) });
      ttr.forEach((r, i) => txt(c, `${r.ph}: k = ${r.k.toFixed(4)}   δ = ${r.dev >= 0 ? "+" : ""}${r.dev.toFixed(2)} %`, W * 0.55, H * 0.54 + i * 34, { f: FM(22), c: Math.abs(r.dev) > 0.5 ? "#dc2626" : "#0f172a" }));
      txt(c, "Зөвшөөрөгдөх зөрүү ±0.5 %", W * 0.55, H * 0.9, { f: F(20, 600), c: "#64748b" });
      return;
    }
    let S = [], o = {};
    if (test === "oc") { S = [{ pts: ocP.map((p) => [(p.U / t.U2) ** 2, p.P / t.P0]), c: "#e11d48", dots: 6, line: false }, { pts: [[0, 0], [1.25, 1.25]], c: "#94a3b8", w: 2, dash: [8, 6] }]; o = { xl: "(U/Uн)²", yl: "P₀ / P₀н", xr: [0, 1.25], yr: [0, 1.4] }; }
    else if (test === "sc") { S = [{ pts: scP.map((p) => [(p.I / b.I1n) ** 2, p.P / t.Pk]), c: "#2563eb", dots: 6, line: false }, { pts: [[0, 0], [1.3, 1.3 * rT(+X.p.temp) * 1.03]], c: "#94a3b8", w: 2, dash: [8, 6] }]; o = { xl: "(I/Iн)²", yl: "P_k / P_kн", xr: [0, 1.3], yr: [0, 1.5] }; }
    else {
      const ext = (cp, sp) => { const Pk = t.Pk * rT(+X.p.temp), ur = Pk / (t.S * 1e3) * 100, ux = Math.sqrt(Math.max(0, t.uk ** 2 - ur ** 2)), U20 = t.U2 / (1 + 0.025 * +X.p.tap), pts = []; for (let i = 0; i <= 26; i++) { const be = i / 20; pts.push([be, U20 * (1 - (be * (ur * cp + ux * sp) + be * be * (ux * cp - ur * sp) ** 2 / 200) / 100)]); } return pts; };
      S = [{ pts: ext(1, 0), c: "#16a34a" }, { pts: ext(0.8, 0.6), c: "#e11d48" }, { pts: ext(0.8, -0.6), c: "#2563eb" }, { pts: ldP.map((p) => [p.b, p.U2]), c: "#0f172a", dots: 6, line: false }];
      o = { xl: "β = S/Sн", yl: "U₂, В", xr: [0, 1.3], yr: [t.U2 * 0.9, t.U2 * 1.08] };
    }
    gplot(c, 20, 56, W * 0.64, H - 66, S, Object.assign({ fs: 20 }, o));
    const L = loadCalc(), x0 = W * 0.68; let y = 92;
    const line = (a, v, col) => { txt(c, a, x0, y, { f: F(21, 600), c: "#475569" }); txt(c, v, W - 20, y, { f: FM(22), a: "right", c: col || "#0f172a" }); y += 36; };
    line("Sн", `${t.S} кВА`); line("U₁/U₂", `${t.U1}/${t.U2} В`); line("I₁н / I₂н", `${nf(b.I1n, 2)} / ${nf(b.I2n, 1)} А`);
    if (comp) { line("P₀", `${nf(comp.P0)} Вт`); line("I₀", `${nf(comp.i0, 2)} %`); line("P_k(75°C)", `${nf(comp.Pk75)} Вт`); line("u_k", `${nf(comp.uk, 2)} %`); line("β_opt", nf(comp.bopt, 2)); }
    else line("Тооцоо", "«Тооцоолох» дар");
    if (par) line("Зэрэгцээ: T1/T2", `${nf(L.b1 * 100, 0)} / ${nf(L.b2 * 100, 0)} %`, L.b1 > 1.0 || L.b2 > 1.0 ? "#dc2626" : null);
  }

  /* ---- туршилтын үйлдлүүд ---- */
  function setTest(k) {
    test = k; holdDir = 0;
    const t = tr();
    if (k === "oc") { X.chartCfg({ x: "U, В (НХ тал)", y: "I₀/I₀н, P₀/P₀н (о.н.)", type: "both", series: [{ n: "I₀/I₀н", c: "#2563eb" }, { n: "P₀/P₀н", c: "#e11d48" }], lines: [{ x: t.U2, n: "Uн", c: "#16a34a" }], fit: false, logy: false, xr: undefined, yr: undefined }); }
    else if (k === "sc") { X.chartCfg({ x: "U_k, В (ӨХ тал, НХ богино)", y: "I_k, А", type: "scatter", fit: true, series: [{ n: "I_k", c: "#2563eb" }], lines: [{ y: base().I1n, n: "I₁н", c: "#16a34a" }], xr: undefined, yr: undefined }); }
    else if (k === "load") { X.chartCfg({ x: "β = S/Sн", y: "η, %", type: "line", fit: false, series: [{ n: "cos φ = 1", c: "#16a34a" }, { n: "cos φ = " + Math.abs(pfv()), c: "#e11d48" }, { n: "хэмжсэн", c: "#0f172a", type: "scatter" }], lines: [], xr: [0, 1.3], yr: undefined }); }
    else X.chartCfg({ x: "Фазын хос", y: "δk, %", type: "line", series: [{ n: "" }], lines: [{ y: 0.5, n: "+0.5 %", c: "#e11d48" }, { y: -0.5, n: "−0.5 %", c: "#e11d48" }], fit: false });
    if (k !== "load" && loadOn) loadOn = false;
    if (k !== "sc" && shorted && +X.p.u === 0) shorted = false;
    plot(); dirty = true;
  }
  function plot() {
    const t = tr(), b = base();
    if (test === "oc") { const s = ocP.slice().sort((a, c) => a.U - c.U); X.plotSet(0, s.map((p) => [p.U, p.I / (t.i0 / 100 * b.I2n)])); X.plotSet(1, s.map((p) => [p.U, p.P / t.P0])); }
    else if (test === "sc") X.plotSet(0, scP.map((p) => [p.U, p.I]));
    else if (test === "load") { const cp = Math.abs(pfv()), a = [], c2 = []; for (let i = 1; i <= 26; i++) { const be = i / 20; a.push([be, etaAt(be, 1)]); c2.push([be, etaAt(be, cp)]); } X.plotSet(0, a); X.plotSet(1, c2); X.plotSet(2, ldP.map((p) => [p.b, p.eta])); }
    else if (ttr.length) X.bars(ttr.map((r) => [r.ph, +r.dev.toFixed(3), Math.abs(r.dev) > 0.5 ? "#dc2626" : "#2563eb"]));
  }
  function record() {
    const m = model(), t = tr(), b = base(), n = () => 1 + R.g() * 0.004;
    if (test === "ratio") {
      const kt = b.k * (1 + 0.025 * +X.p.tap), dev0 = t.hide ? 0.9 : 0; ttr = ["AB/ab", "BC/bc", "CA/ca"].map((ph, i) => { const k = kt * (1 + R.g() * 0.0008 + (t.hide && i === 1 ? dev0 / 100 : 0)); return { ph, k, dev: (k / kt - 1) * 100 }; });
      if (t.hide) comp = Object.assign(comp || {}, { grpSeen: "Dyn11" });
      ttr.forEach((r) => X.row(["TTR " + r.ph, "—", "—", "—", "—", `k = ${r.k.toFixed(4)}, δ = ${r.dev.toFixed(2)} %`]));
      X.row(["Бүлэг", "—", "—", "—", "—", `${t.hide ? "Dyn11 (хэмжсэн)" : t.grp}, ${t.clk * 30}°`]); X.step(1); plot(); dirty = true; return;
    }
    if (test === "load" && !loadOn) { X.note("Эхлээд ачааллыг залгана", true); return; }
    if (m.U <= 0) { X.note("Хүчдэл тэг — ЛАТР-аар хүчдэл өгнө", true); return; }
    const U = m.U * n(), I = m.I * n(), P = m.P * n() * (test === "oc" ? 1 + 0.004 * Math.tan(Math.acos(clamp(m.cos, 0.02, 1))) : 1), cos = P / (SQ3 * U * I);
    if (test === "oc") { ocP.push({ U, I, P }); X.row(["ХЯ", U, I, P, cos, `I₀ = ${nf(I / b.I2n * 100, 2)} %`]); X.step(2); }
    else if (test === "sc") { if (!shorted) { X.note("НХ-ийн гаргалгаа богиносоогүй — энэ бол ӨХ талын хоосон явалт", true); return; } scP.push({ U, I, P }); X.row(["БЗ", U, I, P, cos, `u = ${nf(U / t.U1 * 100, 2)} %, I/Iн = ${nf(I / b.I1n, 2)}`]); X.step(3); }
    else { const L = loadCalc(); ldP.push({ b: L.b1, U2: m.U * n(), eta: L.eta + R.g() * 0.08 }); X.row(["Ачаалал", m.U, m.I, m.P, m.cos, `β = ${nf(L.b1, 2)}, η = ${nf(L.eta, 2)} %, ΔU = ${nf(L.dU, 2)} %`]); X.step(5); }
    plot(); dirty = true;
  }
  function compute() {
    const t = tr(), b = base(), tC = +X.p.temp;
    if (!ocP.length || !scP.length) { X.note("Тооцоолоход ХЯ ба БЗ-ны туршилтын цэгүүд хэрэгтэй", true); return; }
    const o = ocP.reduce((a, p) => Math.abs(p.U - t.U2) < Math.abs(a.U - t.U2) ? p : a), oc = (t.U2 / o.U) ** 2;
    const P0 = o.P * oc, I0 = o.I * t.U2 / o.U, cos0 = P0 / (SQ3 * t.U2 * I0), Rc = t.U2 * t.U2 / P0, Im = I0 * Math.sqrt(Math.max(0, 1 - cos0 * cos0)), Xm = t.U2 / SQ3 / Math.max(Im, 1e-9);
    const f = X.linfit ? X.linfit(scP.map((p) => [p.U, p.I])) : null, s = scP.reduce((a, p) => (p.I > a.I ? p : a));
    const sl = f && scP.length > 1 ? f.a : s.I / s.U, Uk = b.I1n / sl, Pkt = s.P * (b.I1n / s.I) ** 2, Rkt = Pkt / (3 * b.I1n ** 2), Rk75 = Rkt / rT(tC), Zk = Uk / SQ3 / b.I1n, Xk = Math.sqrt(Math.max(0, Zk * Zk - Rkt * Rkt));
    const Pk75 = 3 * b.I1n ** 2 * Rk75, Zk75 = Math.hypot(Rk75, Xk), uk = Zk75 * b.I1n * SQ3 / t.U1 * 100, bopt = Math.sqrt(P0 / Pk75), etaMax = (() => { const P2 = bopt * t.S * 1e3; return P2 / (P2 + 2 * P0) * 100; })();
    comp = Object.assign(comp || {}, { P0, I0, i0: I0 / b.I2n * 100, cos0, Rc, Xm, Uk, uk, Pk75, Rk75, Xk, Zk75, bopt, etaMax, Ik: b.I2n * 100 / uk / 1000 });
    X.row(["Тооцоо", "—", "—", "—", nf(cos0, 3), `R_c = ${nf(Rc)} Ом, X_m = ${nf(Xm)} Ом (НХ, фаз)`]);
    X.row(["Тооцоо", nf(Uk, 1), nf(b.I1n, 2), nf(Pk75), "—", `u_k = ${nf(uk, 2)} %, R_k75 = ${nf(Rk75, 3)}, X_k = ${nf(Xk, 3)} Ом (ӨХ)`]);
    X.step(4);
    const errP0 = (P0 / t.P0 - 1) * 100, errPk = (Pk75 / t.Pk - 1) * 100;
    X.result(`<b>Орлуулах схем (Т, ӨХ-д шилжүүлсэн R_k, X_k):</b> P₀ = ${nf(P0)} Вт (I₀ = ${nf(I0 / b.I2n * 100, 2)} %, cos φ₀ = ${nf(cos0, 3)}), P_k(75 °C) = ${nf(Pk75)} Вт, u_k = ${nf(uk, 2)} %.<br>` +
      `R_c = ${nf(Rc)} Ом, X_m = ${nf(Xm)} Ом (НХ тал); R_k = ${nf(Rk75, 3)} Ом, X_k = ${nf(Xk, 3)} Ом (ӨХ тал). β<sub>opt</sub> = √(P₀/P_k) = <b>${nf(bopt, 2)}</b>, η<sub>max</sub> ≈ ${nf(etaMax, 2)} % (cos φ = 1); I<sub>k</sub> = I₂н·100/u_k = ${nf(b.I2n * 100 / uk / 1000, 2)} кА.<br>` +
      (t.hide ? `Паспорттой харьцуулах боломжгүй — хэмжсэн утгыг стандарт (ГОСТ 11920 / IEC 60076) хүлцэлтэй жишнэ: P₀ +15 %, P_k +10 %, u_k ±10 %.` : `Паспорттой зөрүү: P₀ ${errP0 >= 0 ? "+" : ""}${nf(errP0, 1)} %, P_k ${errPk >= 0 ? "+" : ""}${nf(errPk, 1)} % (IEC 60076-1 хүлцэл: тус бүр +15 %, нийлбэр +10 %).`) +
      (meg ? `<br>Тусгаарлага: R60 = ${nf(meg.R60)} МОм, R60/R15 = ${nf(meg.dar, 2)} ${meg.dar < 1.3 ? "— <b>чийгшилттэй, хатаах шаардлагатай</b>" : "— хэвийн"}.` : "") + (oil ? ` Тос: U<sub>пр</sub> = ${nf(oil.avg, 1)} кВ ${oil.avg < (t.cls >= 35 ? 35 : 30) ? "— <b>норм хангахгүй, шүүх/солих</b>" : "— норм хангана"}.` : ""));
    dirty = true; plot();
  }
  function startMeg() { if (+X.p.u > 0 || loadOn) { X.note("Мегаомметрээр зөвхөн хүчдэлгүй, газардуулгаас салгасан үед хэмжинэ", true); return; } megT = 0; X.note("2500 В: ӨХ – (НХ + бак) хэмжиж байна…"); }
  function startOil() { if (oilT >= 0) return; oilT = 0; oilN = 0; oilV = 0; oil = { v: [] }; X.note("Тосны дээж: 2.5 мм завсарт 2 кВ/с хурдтай өсгөж 6 удаа цохино"); }

  const I = {
    title: "Цахилгаан машин, трансформатор: хүчний трансформаторын хоосон явалт ба богино залгааны туршилт, орлуулах схем, ашигт үйл, хүчдэлийн уналт",
    goal: "Трансформаторын <b>хувиргалтын коэффициент, ороомгийн эсэргүүцэл, холболтын бүлэг</b>-ийг шалгаж, <b>хоосон явалтын туршилт</b>-аар гангийн алдагдал ба соронзлох салааны, <b>богино залгааны туршилт</b>-аар зэсийн алдагдал, u<sub>k</sub> %, богино залгааны эсэргүүцлийн параметрийг тодорхойлон орлуулах схем байгуулах; ачааллын коэффициент, cos φ-ээс хамаарах <b>ашигт үйл, хүчдэлийн өөрчлөлт</b>-ийг тооцоолж ачааллын туршилттай харьцуулах; зэрэгцээ ажиллах нөхцөлийг шалгах.",
    kit: ["Гурван фазын сургалтын трансформатор 1–3 кВА (эсвэл 6/0.4 кВ 1000 кВА-ийн загвар)", "Автотрансформатор (ЛАТР)", "Вольтметр, амперметр, ваттметр (чадлын анализатор)", "Микроомметр, мегаомметр 2500 В, TTR хэмжигч", "Ачааллын реостат / индуктив ачаалал", "Тосны цохигдох хүчдэлийн аппарат"],
    theory: "<p><b>Хувиргалтын коэффициент</b> k = U₁/U₂₀ = N₁/N₂ (ХЯ-ын үед). <b>Холболтын бүлэг</b> — цагийн арга: ӨХ-ийн шугамын хүчдэлийн вектор 12 цаг дээр, НХ-ийнх нь 30°-аар хоцрох тоогоор: Dyn11 — НХ 30°-аар <i>түрүүлнэ</i> (11 цаг), Yyn0 — 0°.</p>" +
      "<p><b>Хоосон явалт</b> (НХ-д Uн, ӨХ нээлттэй): P₀ ≈ гангийн алдагдал (гистерезис + эргүүлэг ∝ U²); I₀ = 1–3 % (жижиг машинд 5–8 %); cos φ₀ = P₀/(√3·U·I₀) ≈ 0.1–0.3; R<sub>c</sub> = U<sub>ф</sub>²/(P₀/3), X<sub>m</sub> = U<sub>ф</sub>/I<sub>μ</sub>. U &gt; 1.05·Uн үед гангийн ханалтаар I₀ огцом өснө.</p>" +
      "<p><b>Богино залгаа</b> (НХ богино, I = Iн хүртэл бууруулсан U): P<sub>k</sub> ≈ зэсийн алдагдал; u<sub>k</sub> = U<sub>k</sub>/Uн·100 %; Z<sub>k</sub> = U<sub>k,ф</sub>/Iн; R<sub>k</sub> = P<sub>k</sub>/(3·Iн²); X<sub>k</sub> = √(Z<sub>k</sub>² − R<sub>k</sub>²). 75 °C-д шилжүүлэх: R₇₅ = R<sub>t</sub>·(234.5 + 75)/(234.5 + t) (Cu). Богино залгааны гүйдэл I<sub>k</sub> = Iн·100/u<sub>k</sub>.</p>" +
      "<p><b>Ашигт үйл</b> η = β·Sн·cos φ / (β·Sн·cos φ + P₀ + β²·P<sub>k</sub>); хамгийн их нь β<sub>opt</sub> = √(P₀/P<sub>k</sub>) (0.4–0.6) — зэсийн алдагдал гангийнхтай тэнцэх үед. <b>Хүчдэлийн өөрчлөлт</b> ΔU % ≈ β·(u<sub>r</sub>·cos φ + u<sub>x</sub>·sin φ) + β²·(u<sub>x</sub>·cos φ − u<sub>r</sub>·sin φ)²/200, u<sub>r</sub> = P<sub>k</sub>/Sн·100.</p>" +
      "<p><b>Зэрэгцээ ажиллагаа:</b> ижил k (±0.5 %), ижил бүлэг, u<sub>k</sub> (±10 %), чадлын харьцаа ≤ 3:1. Тойрог гүйдэл I<sub>c</sub> = ΔU/(Z<sub>k1</sub> + Z<sub>k2</sub>) → I<sub>c</sub>/Iн ≈ Δk %/(u<sub>k1</sub> + u<sub>k2</sub>); ачаалал S<sub>i</sub> ∝ Sн<sub>i</sub>/u<sub>ki</sub> — u<sub>k</sub> бага нь хэт ачаалагдана. Асаалтын гүйдэл (inrush) 6–10·Iн.</p>" +
      "<p><b>Тусгаарлага:</b> R60 (≥ хэдэн зуун МОм, 20 °C), шингээлтийн коэффициент R60/R15 ≥ 1.3; тос: U<sub>пр</sub> ≥ 30–40 кВ / 2.5 мм (≤ 35 кВ анги). Жишиг 1000 кВА 6/0.4 кВ: P₀ ≈ 1.1–1.6 кВт, P<sub>k</sub> ≈ 10.5–12 кВт, u<sub>k</sub> 5.5–6 %.</p>",
    safety: "Туршилтын үед задгай гаргалгаанд хүрэхгүй — өндөр хүчдэлийн тал нээлттэй үед ч аюултай хүчдэл индукцлэгдэнэ; хэмжилтийн өмнө/дараа ороомгийг цэнэггүйжүүлэх; богино залгааны туршилтыг зөвхөн бууруулсан хүчдэлээр; газардуулга, диэлектрик бээлий, дэвсгэр.",
    steps: ["Паспортын өгөгдлийг бүртгэж ороомгийн эсэргүүцэл, тусгаарлагыг хэмжинэ", "Хувиргалтын коэффициент, холболтын бүлгийг шалгана", "Хоосон явалтын туршилт: хүчдэлийг шатлан өсгөж U, I0, P0-г бүртгэнэ", "Богино залгааны туршилт: гүйдлийг нэрлэсэн хүртэл өсгөж U_k, P_k-г хэмжинэ", "Орлуулах схемийн параметр, u_k-г тооцоолно", "η, ΔU-г ачааллаас хамааруулан тооцож ачааллын туршилттай тулгана"],
    params: [
      { k: "tr", n: "Трансформатор", opts: Object.entries(TR).map(([k, v]) => [k, v.n]), v: "t1000" },
      { k: "test", n: "Туршилт", opts: [["ratio", "Хувиргалтын коэф. ба бүлэг (TTR)"], ["oc", "Хоосон явалт (ХЯ)"], ["sc", "Богино залгаа (БЗ)"], ["load", "Ачааллын туршилт"]], v: "oc" },
      { k: "u", n: "Өгсөн хүчдэл (ЛАТР)", u: "% Uн", min: 0, max: 110, step: 0.1, v: 0 },
      { k: "beta", n: "Ачааллын коэффициент β", u: "%", min: 0, max: 130, step: 1, v: 75 },
      { k: "pf", n: "cos φ", opts: [["0.5", "0.5 инд."], ["0.6", "0.6 инд."], ["0.7", "0.7 инд."], ["0.8", "0.8 инд."], ["0.9", "0.9 инд."], ["1", "1.0"], ["-0.9", "0.9 мбт."], ["-0.8", "0.8 мбт."]], v: "0.8" },
      { k: "temp", n: "Ороомгийн температур", u: "°C", min: 10, max: 90, step: 1, v: 25 },
      { k: "tap", n: "Салааны байрлал (×2.5 %)", min: -2, max: 2, step: 1, v: 0 },
      { k: "dk", n: "T2: k-ийн зөрүү", u: "%", min: 0, max: 2, step: 0.1, v: 0 },
      { k: "duk", n: "T2: u_k-ийн зөрүү", u: "%", min: 0, max: 30, step: 1, v: 0 },
      { k: "cut", n: "Зүсэлт (гол, ороомгийг харах)", bool: true, v: false },
    ],
    actions: [{ k: "up", n: "ЛАТР ↑ (дарж байх)", icon: "plus", hold: true }, { k: "dn", n: "ЛАТР ↓ (дарж байх)", icon: "minus", hold: true }, { k: "rec", n: "Цэг бүртгэх", icon: "rec", pri: true },
      { k: "short", n: "НХ-ийг богиносгох", icon: "zap" }, { k: "load", n: "Ачаалал залгах", icon: "bolt" }, { k: "meg", n: "Мегаомметр", icon: "timer" }, { k: "oil", n: "Тосны BDV", icon: "drop" }, { k: "par", n: "T2 зэрэгцээ залгах", icon: "shuffle" }, { k: "comp", n: "Тооцоолох", icon: "check" }],
    chart: { x: "U, В (НХ тал)", y: "I₀/I₀н, P₀/P₀н (о.н.)", type: "both", series: [{ n: "I₀/I₀н", c: "#2563eb" }, { n: "P₀/P₀н", c: "#e11d48" }] },
    cols: ["Туршилт", "U, В", "I, А", "P, Вт", "cos φ", "Тооцоолсон параметр"],
    view: { pos: [0.2, 7.4, 15.6], target: [-0.3, 1.4, -0.4] },
    reset() {
      ocP = []; scP = []; ldP = []; ttr = []; meg = null; oil = null; comp = null; shorted = false; loadOn = false; par = false; holdDir = 0; megT = -1; oilT = -1; flt = "";
      R.seed(4127 + Object.keys(TR).indexOf(X.p.tr) * 97); X.setParam("u", 0); X.plotClear(); X.result(null);
      X.act("short", { on: false }); X.act("load", { on: false }); X.act("par", { on: false });
      I.onParam("cut", X.p.cut); setTest(X.p.test || "oc"); mg.scr.set("— МОм"); ob.scr.set("0.0 кВ"); npS.set([tr().plate]);
    },
    onParam(k, v) {
      if (k === "tr") { X.clearRows(); I.reset(); return; }
      if (k === "test") { if (+X.p.u > 0 && v !== test) { X.setParam("u", 0); X.note("Туршилт солихын өмнө хүчдэлийг тэглэв"); } setTest(v); }
      if (k === "cut") { const on = !!v; XF.tankM.transparent = on; XF.tankM.opacity = on ? 0.22 : 1; XF.tankM.depthWrite = !on; XF.tankM.needsUpdate = true; XF.inner.visible = on; XF.radiators.visible = !on; }
      if (k === "tap") { if (+X.p.u > 0 || loadOn) X.note("Анхаар: ПБВ-г зөвхөн хүчдэлгүй үед сэлгэнэ (энд загварчилж байна)", true); XF.tap.rotation.y = +v * 0.5; dirty = true; }
      if (k === "u" && test === "sc" && !shorted && +v > 15) X.note("НХ богиносоогүй тул энэ нь ӨХ-ийн хоосон явалт болж байна", true);
      if (k === "pf" || k === "temp" || k === "beta") { if (test === "load") { X.chartCfg({ series: [{ n: "cos φ = 1", c: "#16a34a" }, { n: "cos φ = " + Math.abs(pfv()), c: "#e11d48" }, { n: "хэмжсэн", c: "#0f172a", type: "scatter" }] }); } plot(); dirty = true; }
    },
    onAction(k, down) {
      if (k === "up" || k === "dn") { holdDir = down ? (k === "up" ? 1 : -1) : 0; if (down && test === "ratio") X.note("TTR туршилтад ЛАТР хэрэглэхгүй — «Цэг бүртгэх»-ээр хэмжинэ"); if (down && test === "load") X.note("Ачааллын туршилтад трансформатор нэрлэсэн хүчдэлд залгагдсан"); return; }
      if (!down && down !== undefined) return;
      if (k === "rec") record();
      else if (k === "short") { if (+X.p.u > 0) { X.note("Эхлээд хүчдэлийг тэглэнэ (хүчдэлтэй үед богиносгохыг хориглоно)", true); return; } shorted = !shorted; X.act("short", { on: shorted }); X.note(shorted ? "НХ-ийн a, b, c, n гаргалгааг зэс шинээр богиносгов" : "Богино холбогчийг авав"); if (shorted && test !== "sc") X.setParam("test", "sc"), setTest("sc"); }
      else if (k === "load") { if (shorted) { X.note("Богино холбогчийг авсны дараа ачаална", true); return; } loadOn = !loadOn; X.act("load", { on: loadOn }); if (loadOn && test !== "load") { X.setParam("test", "load"); setTest("load"); } dirty = true; plot(); }
      else if (k === "par") { const t = tr(); par = !par; X.act("par", { on: par }); if (par && t.hide) X.note("Анхаар: паспортгүй трансформаторыг бүлэг, k шалгалгүй зэрэгцүүлэхгүй!", true); if (par) { const ic = +X.p.dk / (t.uk * (2 + +X.p.duk / 100)) * 100; X.note(`T2 зэрэгцээ залгагдлаа: тойрог гүйдэл ≈ ${nf(ic, 1)} % Iн`, ic > 10); } dirty = true; }
      else if (k === "meg") startMeg();
      else if (k === "oil") startOil();
      else if (k === "comp") compute();
    },
    tick(dt) {
      const t = tr(), b = base();
      if (holdDir && test !== "ratio" && test !== "load") {
        const rate = test === "sc" && shorted ? 0.8 : 12, nu = clamp(+X.p.u + holdDir * rate * dt, 0, 110); X.setParam("u", Math.round(nu * 100) / 100);
      }
      // хамгаалалт: БЗ-ны үед гүйдэл 1.3·Iн-ээс их болбол ЛАТР-ын автомат таслана
      const m = model();
      if (test === "sc" && shorted && m.I > 1.3 * b.I1n) { X.setParam("u", 0); holdDir = 0; flt = "trip"; X.note("ЛАТР-ын автомат таслав: БЗ-ны гүйдэл 1.3·Iн-ээс хэтэрлээ! Хүчдэлийг аажим өсгөнө", true); }
      if (test === "oc" && +X.p.u > 108 && !flt) { flt = "sat"; X.note("U > 1.05·Uн: ган ханаж I₀ огцом өсөж байна", true); } if (+X.p.u < 100) flt = flt === "sat" ? "" : flt;
      if ((nzT += dt) > 0.3) { nzT = 0; NZ = [R.g() * 0.002, R.g() * 0.004, R.g() * 0.005, 0]; dirty = true; }
      const ener = (+X.p.u > 0 && test !== "ratio") || loadOn || megT >= 0;
      ilk.set(true, ener ? "#ef4444" : "#22c55e");
      knob.rotation.y = -(+X.p.u / 110) * 5.2;
      bus.visible = shorted; coilM.emissiveIntensity = loadOn ? 0.3 + 1.6 * (+X.p.beta / 130) : 0;
      // хэмжүүрүүд
      const rng3 = test === "sc" ? [t.U1 * 0.1, b.I1n * 1.5, t.Pk * 1.5] : test === "oc" ? [t.U2 * 1.2, b.I2n * t.i0 / 100 * 2.5, t.P0 * 1.6] : [t.U2 * 1.2, b.I2n * 1.5, t.S * 1e3 * 1.3];
      mV.set(m.U / rng3[0]); mA.set(m.I / rng3[1]); mW.set(m.P / rng3[2]);
      // мегаомметр
      if (megT >= 0) { megT += dt; const tt = Math.min(60, megT * 15), k20 = 2 ** ((20 - +X.p.temp) / 10), R60 = t.R60 * k20, R15 = R60 / t.dar, Rn = tt < 15 ? R15 * (0.4 + 0.6 * tt / 15) : R15 + (R60 - R15) * (tt - 15) / 45;
        mg.scr.set([`${nf(Rn, 0)} МОм`, `t = ${tt.toFixed(0)} с`]); mg.knobs?.[0] && (mg.knobs[0].rotation.z += dt * 8);
        if (tt >= 60) { megT = -1; meg = { R15: R15 * (1 + R.g() * 0.02), R60: R60 * (1 + R.g() * 0.02) }; meg.dar = meg.R60 / meg.R15; const R20 = meg.R60 / k20;
          X.row(["Мегаомметр", "2500", "—", "—", "—", `R15 = ${nf(meg.R15)} МОм, R60 = ${nf(meg.R60)} МОм (20 °C-д ${nf(R20)}), R60/R15 = ${nf(meg.dar, 2)}`]); X.step(0);
          X.note(meg.dar < 1.3 ? `R60/R15 = ${nf(meg.dar, 2)} < 1.3 — тусгаарлага чийгшсэн!` : `R60/R15 = ${nf(meg.dar, 2)} ≥ 1.3 — хуурай, хэвийн`, meg.dar < 1.3); dirty = true; } }
      // тосны BDV
      if (oilT >= 0) { oilT += dt; oilV += dt * 2 * 6; const bdv = t.bdv * (1 + 0.08 * Math.sin(oilN * 2.1 + 0.5)) ; spk.visible = spark > 0; spark = Math.max(0, spark - dt);
        if (oilV >= bdv) { oil.v.push(oilV); spark = 0.15; oilV = 0; oilN++; if (oilN >= 6) { oilT = -1; oil.avg = oil.v.reduce((a, v) => a + v, 0) / oil.v.length; X.row(["Тос BDV", "—", "—", "—", "—", `6 удаагийн дундаж U_пр = ${nf(oil.avg, 1)} кВ (2.5 мм)`]); X.note(`U_пр = ${nf(oil.avg, 1)} кВ`, oil.avg < 30); dirty = true; } }
        setL(ob.scr, `${nf(oilV, 1)} кВ  #${oilN + (oilT >= 0 ? 1 : 0)}`); }
      else if (spark > 0) { spark = Math.max(0, spark - dt); spk.visible = spark > 0; }
      setL(lblU, test === "ratio" ? "TTR" : `${m.side || ""} ${nf(m.U, 1)} В · ${nf(m.I, 2)} А`);
      setL(lblT, `${nf(+X.p.u, 1)} % Uн`);
      if (dirty) { dirty = false; drawAna(m); drawBoard(); }
    },
    read() {
      const t = tr(), b = base(), m = model(), L = loadCalc(), c = comp || {}, kt = b.k * (1 + 0.025 * +X.p.tap);
      const r = [["U / I / P", `${nf(m.U, 1)} В · ${nf(m.I, 3)} А · ${nf(m.P, 1)} Вт`], ["cos φ", nf(m.cos, 3)], ["k (тап)", nf(kt, 3)]];
      if (test === "oc") r.push(["I₀", nf(m.I / b.I2n * 100, 2), "% Iн"], ["P₀ (одоо)", nf(m.P, 1), "Вт"]);
      if (test === "sc") r.push(["u (одоо)", nf(+X.p.u, 2), "% Uн"], ["I/Iн", nf(m.I / b.I1n, 3)]);
      r.push(["R_c / X_m", c.Rc ? `${nf(c.Rc)} / ${nf(c.Xm)} Ом` : "—"], ["U_k / u_k", c.uk ? `${nf(c.Uk, 1)} В / ${nf(c.uk, 2)} %` : "—"], ["P_k(75°C)", c.Pk75 ? nf(c.Pk75) : "—", c.Pk75 ? "Вт" : ""], ["R_k / X_k (ӨХ)", c.Rk75 ? `${nf(c.Rk75, 3)} / ${nf(c.Xk, 3)} Ом` : "—"],
        ["R ороомог (75°C)", `${nf(b.Rk75 / 2, 3)} Ом (ӨХ, ф)`], ["η (ачаалалд)", loadOn ? nf(L.eta, 2) : "—", loadOn ? "%" : ""], ["β_opt", nf(c.bopt ?? L.bopt, 2)], ["ΔU", loadOn ? nf(L.dU, 2) : "—", loadOn ? "%" : ""], ["I_k", nf(b.I2n * 100 / (c.uk || t.uk) / 1000, 2), "кА"],
        ["Тойрог гүйдэл", par ? nf(L.Icirc, 1) : "—", par ? "% Iн" : ""], ["R60 / R60/R15", meg ? `${nf(meg.R60)} МОм / ${nf(meg.dar, 2)}` : "—"], ["Тосны U_пр", oil?.avg ? nf(oil.avg, 1) : "—", oil?.avg ? "кВ" : ""]);
      return r;
    },
    busy: () => holdDir !== 0 || megT >= 0 || oilT >= 0,
    snap: () => ({ ocP, scP, ldP, ttr, meg, oil, comp, shorted, loadOn, par }),
    load(s) {
      if (!s) return; const arr = (a) => Array.isArray(a) ? a : [];
      ocP = arr(s.ocP).map((p) => ({ U: +p.U || 0, I: +p.I || 0, P: +p.P || 0 })); scP = arr(s.scP).map((p) => ({ U: +p.U || 0, I: +p.I || 0, P: +p.P || 0 })); ldP = arr(s.ldP).map((p) => ({ b: +p.b || 0, U2: +p.U2 || 0, eta: +p.eta || 0 }));
      ttr = arr(s.ttr).map((r) => ({ ph: String(r.ph || ""), k: +r.k || 0, dev: +r.dev || 0 })); meg = s.meg || null; oil = s.oil || null; comp = s.comp || null;
      shorted = !!s.shorted; loadOn = !!s.loadOn; par = !!s.par; X.act("short", { on: shorted }); X.act("load", { on: loadOn }); X.act("par", { on: par }); plot(); dirty = true;
    },
  };
  shadow(XF.g); shadow(XF2.g);
  return I;
};

/* ======================= supply — ил уурхайн цахилгаан хангамж ======================= */
ME.supply = (X) => {
  const MINES = {
    coal: { n: "Нүүрсний ил уурхай (3 экскаватор ЭКГ-10 + 4 өрмийн машин + ус шавхалт)", ex: 3, gr: [["Өрмийн машин СБШ-250", 4, 380, 0.65, 0.7], ["Ус шавхах насос", 4, 250, 0.85, 0.85], ["Гэрэлтүүлэг, туслах", 1, 220, 1.0, 0.95]], plant: ["Засварын төв, контор (ГПП-ээс)", 1, 900, 0.5, 0.75] },
    copper: { n: "Зэсийн ил уурхай (том: 5 экскаватор, 6 өрөм, 6 насос)", ex: 5, gr: [["Өрмийн машин", 6, 450, 0.65, 0.7], ["Ус шавхах насос", 6, 400, 0.85, 0.85], ["Гэрэлтүүлэг, туслах", 1, 450, 1.0, 0.95]], plant: ["Бутлах-конвейер (ГПП-ээс)", 1, 3200, 0.7, 0.8] },
    small: { n: "Жижиг карьер (1 экскаватор, 2 өрөм, 2 насос — хэрэглэгчийн жагсаалт)", ex: 1, gr: [["Өрмийн машин", 2, 300, 0.65, 0.7], ["Ус шавхах насос", 2, 160, 0.85, 0.85], ["Гэрэлтүүлэг", 1, 80, 1.0, 0.95]], plant: ["Засвар, контор", 1, 300, 0.5, 0.75] },
  };
  const AC = { 50: { r0: 0.603, I: 210 }, 70: { r0: 0.429, I: 265 }, 95: { r0: 0.306, I: 330 }, 120: { r0: 0.249, I: 390 } };
  const KG = { 25: { r0: 0.79, I: 105 }, 35: { r0: 0.57, I: 128 }, 50: { r0: 0.40, I: 160 }, 70: { r0: 0.28, I: 197 } };
  const SB = 100, KEX = [0.6, 0.75], R = rng(911);
  let energ = false, lineOut = false, startT = -1, startRes = null, flt = null, fltT = -1, calc = null, dirty = true, loadsDone = false;
  const mine = () => MINES[X.p.mine] || MINES.coal;
  // бүх тооцоо нэг дор (тогтвортой горим, асаалт, БЗ, шалгалтууд)
  function solve(QcOverride) {
    const m = mine(), U = +X.p.Un, Pex = +X.p.Pex, dual = X.p.feed === "dual" && !lineOut, Qc = QcOverride ?? +X.p.Qc;
    const groups = [["Экскаватор ЭКГ (" + Pex + " кВт)", m.ex, Pex, KEX[0], KEX[1]], ...m.gr], pit = groups.map(([n, k, P, Kd, cf]) => { const Pc = k * P * Kd, Q = Pc * Math.tan(Math.acos(cf)); return { n, k, P, Kd, cf, Pc, Q }; });
    const pl = m.plant, plant = { n: pl[0], k: pl[1], P: pl[2], Kd: pl[3], cf: pl[4], Pc: pl[1] * pl[2] * pl[3] }; plant.Q = plant.Pc * Math.tan(Math.acos(plant.cf));
    const Ks = 0.9, Pp = Ks * pit.reduce((a, g) => a + g.Pc, 0), Qp0 = Ks * pit.reduce((a, g) => a + g.Q, 0), Qp = Math.max(Qp0 - Qc, -0.5 * Pp);
    const Pt = Pp + Ks * plant.Pc, Qt = Qp + Ks * plant.Q, St = Math.hypot(Pt, Qt), cosAvg = Pt / Math.hypot(Pt, Qp0 + Ks * plant.Q);
    const Sn = +X.p.trS * 1000, uk = +X.p.uk, beta = St / (2 * Sn), betaN1 = St / Sn;
    // шугам, кабель
    const ac = AC[X.p.ac] || AC[70], kg = KG[X.p.sc] || KG[35], Lo = +X.p.Lohl, Lc = +X.p.Lc / 1000, x0o = 0.4, x0c = 0.09, nL = dual ? 2 : 1;
    const Ro = ac.r0 * Lo / nL, Xo = x0o * Lo / nL, Rc = kg.r0 * Lc, Xc = x0c * Lc;
    const Io = Math.hypot(Pp, Qp) / (SQ3 * U) / nL, Pexr = Pex * 0.75, Qexr = Pexr * Math.tan(Math.acos(KEX[1])), Iex = Pex / (SQ3 * U * KEX[1] * 0.93);
    const RT = (Sn * 0.006) * U * U / (Sn * Sn) * 1e3, XT = uk / 100 * U * U / (Sn / 1000);
    const dUT = St > 0 ? (Pt / 2 * RT + Qt / 2 * XT) / (10 * U * U) : 0;
    const dUo = (Pp * Ro + Qp * Xo) / (10 * U * U), dUc = (Pexr * Rc + Qexr * Xc) / (10 * U * U);
    const Ugpp = 105 - dUT, Udp = Ugpp - dUo, Uex = Udp - dUc;
    // о.н.-ийн БЗ (Sб = 100 МВА)
    const Ub = U === 10 ? 10.5 : 6.3, Ib = SB / (SQ3 * Ub), zs = [0, SB / +X.p.Ssc], zt = [0, uk / 100 * SB / (Sn / 1000)], zo = [Ro * SB / Ub ** 2, Xo * SB / Ub ** 2], zc = [Rc * SB / Ub ** 2, Xc * SB / Ub ** 2];
    const zG = cadd(zs, zt), zD = cadd(zG, zo), zE = cadd(zD, zc), zL = cadd(zD, [0.012 * SB / 0.63, 0.055 * SB / 0.63]);
    const kap = (z) => 1.02 + 0.98 * Math.exp(-3 * z[0] / Math.max(1e-6, z[1]));
    const bus = (n, z, Ibb, Ibr, Imk) => { const Ik = Ibb / cabs(z), ip = kap(z) * Math.SQRT2 * Ik; return { n, Ik, Ik2: 0.866 * Ik, ip, Ibr, Imk, ok: Ik <= Ibr && ip <= Imk }; };
    const buses = [bus("ГПП 6 кВ", zG, Ib, 20, 51), bus("Хуваарилах цэг (ЯКНО)", zD, Ib, 12.5, 32), bus("Экскаваторын оролт", zE, Ib, 12.5, 32), bus("0.4 кВ өрмийн ДС", zL, SB / (SQ3 * 0.4), 25, 52.5)];
    const tk = 0.5, sMin = buses[1].Ik * 1e3 * Math.sqrt(tk) / 141;
    // асаалт: тогтмол эсэргүүцэлтэй загвар (cos φ_ст = 0.3)
    const Sm = Pex / (KEX[1] * 0.93), Zst = U * U / (+X.p.kst * Sm / 1000), zst = [Zst * 0.3, Zst * Math.sqrt(1 - 0.09)];
    const ZsO = cadd([0, U * U / +X.p.Ssc], [RT, XT]), ZsrcD = cadd(ZsO, [Ro, Xo]), Zsrc = cadd(ZsrcD, [Rc, Xc]);
    const UexSt = Uex * cabs(zst) / cabs(cadd(zst, Zsrc)), UdpSt = Udp * cabs(cadd(zst, [Rc, Xc])) / cabs(cadd(zst, Zsrc)), UgSt = Ugpp * cabs(cadd(zst, cadd([Ro, Xo], [Rc, Xc]))) / cabs(cadd(zst, Zsrc));
    const Ist = (U * 1000 / SQ3) / cabs(cadd(zst, Zsrc));
    // сонголтын шалгуурууд
    const jec = 1.1, sEc = Io / jec, okAmpO = Io <= ac.I, okAmpC = Iex <= kg.I, okDU = Ugpp - Uex <= 5, okSt = UexSt >= 75 && UdpSt >= 85, okTh = kg ? +X.p.sc >= sMin : true;
    const Icap = U * ((m.ex * Lc + 2) / 10 + (Lo * nL + 6) / 350);
    const loss = (3 * Io * Io * ac.r0 * Lo * nL + 3 * (Iex * 0.75) ** 2 * kg.r0 * Lc * m.ex) / 1000, kWh = loss * 3500;
    return { U, pit, plant, Pp, Qp, Qp0, Pt, Qt, St, cosAvg, cosNow: Pt / St, Sn, beta, betaN1, Io, Iex, ac, kg, dUT, dUo, dUc, Ugpp, Udp, Uex, buses, sMin, UexSt, UdpSt, UgSt, Ist, Iexn: Iex, sEc, okAmpO, okAmpC, okDU, okSt, okTh, Icap, loss, kWh, cost: kWh * +X.p.tar / 1e6, dual, Lo, Lc, Qc };
  }

  /* ---- 3D: уурхайн диорама ---- */
  const H0 = 0.9, PX = 3.0, PZ = 0.2, PR = 2.8;
  const gm = X.mat("#a08560", { r: 0.95 }), pm = own(X, "#7a644a", { r: 0.95, side: true });
  const sh = new T.Shape(); sh.moveTo(-7.6, -3.4); sh.lineTo(7.6, -3.4); sh.lineTo(7.6, 3.4); sh.lineTo(-7.6, 3.4); sh.lineTo(-7.6, -3.4);
  const hole = new T.Path(); hole.absarc(PX, -PZ, PR, 0, TAU, true); sh.holes.push(hole);
  const ground = new T.Mesh(new T.ShapeGeometry(sh, 48), gm); ground.rotation.x = -Math.PI / 2; ground.position.y = H0; X.g.add(ground); ground.receiveShadow = true;
  [[0, -3.4, 15.2, 0.02], [0, 3.4, 15.2, 0.02]].forEach(([x, z, w, d]) => { const s = X.box(w, H0, d, "#8b7355"); X.add(s, x, 0, z); });
  [[-7.6], [7.6]].forEach(([x]) => { const s = X.box(0.02, H0, 6.8, "#8b7355"); X.add(s, x, 0, 0); });
  const pit = X.lathe([[0.001, 0.12], [1.3, 0.12], [1.55, 0.38], [1.95, 0.38], [2.2, 0.64], [2.55, 0.64], [PR, H0]], pm, { seg: 64 }); X.add(pit, PX, 0, PZ);
  X.tag(pit, "Ил уурхайн карьер (хөндлөн масштаб ≈ 1:1000, босоо — томруулсан)");
  // ГПП 35/6 кВ: хоёр трансформатор, 35 кВ-ын задгай хуваарилах байгууламж, 6 кВ-ын ЗРУ
  const gpp = new T.Group(); X.add(gpp, -5.5, H0, -0.8);
  const T1 = xfmrModel(X, { w: 1.0, h: 0.8, d: 0.6, plate: "T1", hvH: 0.45 }), T2 = xfmrModel(X, { w: 1.0, h: 0.8, d: 0.6, plate: "T2", hvH: 0.45 });
  T1.g.position.set(-0.8, 0, -0.6); T2.g.position.set(0.8, 0, -0.6); gpp.add(T1.g, T2.g);
  const pg = X.mat("#9ca3af", { m: 0.6, r: 0.4 });
  [-1.6, 0, 1.6].forEach((x) => { const p = X.box(0.08, 2.0, 0.08, pg); p.position.set(x, 0, -1.7); gpp.add(p); });
  const beam = X.box(3.4, 0.08, 0.08, pg); beam.position.set(0, 2.0, -1.7); gpp.add(beam);
  [-1.2, -0.4, 0.4, 1.2].forEach((x) => { const b = bushing(X, 0.35, 0.03, "#d6d3d1"); b.rotation.x = Math.PI; b.position.set(x, 2.0, -1.7); gpp.add(b); });
  const zru = new T.Group(); zru.position.set(0, 0, 1.0); gpp.add(zru); zru.add(X.box(2.6, 0.9, 1.0, "#d6d3d1", { r: 0.8 })); const roof = X.box(2.8, 0.08, 1.2, "#7f1d1d"); roof.position.y = 0.9; zru.add(roof);
  const zruL = lamp(X, "#22c55e", 0.07); zruL.g.position.set(0.9, 0.6, 0.51); zru.add(zruL.g);
  X.tag(gpp, "ГПП 35/6 кВ: 2 трансформатор, 35 кВ-ын задгай ХБ, 6 кВ-ын хаалттай ХБ (ЗРУ)");
  X.tag(zru, "6 кВ-ын ЗРУ — вакуум таслууруудтай гаргалгын ячейкууд");
  // зөөврийн тулгуурт агаарын шугам (ВЛ-6 кВ) карьерын захаар
  const route = [[-4.2, -2.6], [-2.8, -2.9], [-1.4, -3.05], [0.0, -3.05], [1.4, -2.95], [2.6, -2.85]], poles = [];
  route.forEach(([x, z]) => { const p = new T.Group(); X.add(p, x, H0, z); p.add(X.box(0.34, 0.08, 0.34, "#6b7280")); const st = X.cyl(0.035, 0.045, 1.35, "#8b6b4a", { seg: 8 }); p.add(st); const ar = X.box(0.6, 0.04, 0.05, "#4b5563"); ar.position.y = 1.3; p.add(ar); poles.push(p); });
  const wm = X.mat("#c0c4ca", { m: 0.85, r: 0.3 }), ohlW = [];
  for (let i = 1; i < route.length; i++) [-0.26, 0, 0.26].forEach((dx) => { const w = X.wire([route[i - 1][0] + dx, H0 + 1.34, route[i - 1][1]], [route[i][0] + dx, H0 + 1.34, route[i][1]], wm, { sag: 0.12, r: 0.012 }); ohlW.push(w); });
  X.tag(poles[2], "ВЛ-6 кВ — зөөврийн тулгуур (бетон чарга), АС утас");
  // ЯКНО (хуваарилах цэг) ба уян кабель КГЭ
  const dp = new T.Group(); X.add(dp, 3.4, H0, -2.9); dp.add(X.box(0.7, 0.08, 0.5, "#374151")); dp.add(X.rbox(0.6, 0.6, 0.45, 0.04, "#d97706", { r: 0.5 })); const dpL = lamp(X, "#22c55e", 0.05); dpL.g.position.set(0, 0.45, 0.24); dp.add(dpL.g);
  const flag = X.box(0.04, 0.16, 0.1, "#16a34a"); flag.position.set(0.24, 0.62, 0); dp.add(flag);
  X.tag(dp, "ЯКНО-6 кВ — карьерын хуваарилах цэг (вакуум таслуур, хамгаалалт, газардлагын хяналт)");
  const shov = new T.Group(); X.add(shov, PX - 0.2, 0.12, PZ + 0.3, 0.6);
  [-0.18, 0.18].forEach((z) => { const tk = X.rbox(0.62, 0.12, 0.12, 0.04, "#1f2937", { r: 0.8 }); tk.position.z = z; shov.add(tk); });
  const turret = new T.Group(); turret.position.y = 0.12; shov.add(turret);
  turret.add(X.box(0.46, 0.28, 0.42, "#facc15", { r: 0.5 })); const cab2 = X.box(0.16, 0.16, 0.16, "#1f2937"); cab2.position.set(0.14, 0.28, 0.13); turret.add(cab2);
  const boom = X.cyl(0.025, 0.035, 0.85, "#eab308", { seg: 8 }); boom.position.set(0.18, 0.18, 0); boom.rotation.z = -0.95; turret.add(boom);
  const dip = X.box(0.14, 0.14, 0.16, "#52525b", { m: 0.5 }); dip.position.set(0.72, 0.12, 0); turret.add(dip);
  X.tag(shov, "Цахилгаан экскаватор ЭКГ (6 кВ, Г–Д хөтлөгч) — хамгийн том, асаалт нь хамгийн хүнд ачаалал");
  const cable = X.tube([[3.4, H0, -2.9], [3.3, H0 - 0.05, -2.55], [3.2, 0.66, -2.3], [3.1, 0.64, -1.95], [3.05, 0.4, -1.7], [3.0, 0.38, -1.3], [2.9, 0.14, -0.9], [2.85, 0.13, -0.2], [PX - 0.38, 0.2, PZ + 0.15]], 0.03, "#111827", { seg: 80 }); X.g.add(cable);
  X.tag(cable, "КГЭ-6 кВ уян кабель (газардуулах ба хяналтын судалтай), 200–350 м");
  // өрмийн машинууд, насосны станц, гэрэлтүүлгийн цамхаг
  [[PX + 1.75, 0.38, PZ - 0.9], [PX + 1.6, 0.38, PZ + 1.15]].forEach(([x, y, z]) => { const d = new T.Group(); X.add(d, x, y, z); d.add(X.box(0.3, 0.14, 0.2, "#2563eb")); const ms = X.box(0.05, 0.75, 0.05, "#e5e7eb", { m: 0.4 }); ms.position.set(-0.1, 0.14, 0); d.add(ms); X.tag(d, "Өрмийн машин (0.4 кВ-ын зөөврийн ДС-аас)"); });
  const pump = new T.Group(); X.add(pump, PX - 1.0, 0.12, PZ - 0.6); pump.add(X.box(0.4, 0.2, 0.25, "#0e7490")); const pp = X.tube([[0.1, 0.2, 0], [0.4, 0.4, -0.3], [0.9, 0.7, -0.9], [1.0, H0 - 0.1, -1.5]], 0.03, "#64748b"); pump.add(pp);
  X.tag(pump, "Ус шавхах насосны станц (I категори — тасалдалгүй тэжээл)");
  const lights = [];
  [[-2.2, 2.6], [0.4, 2.9], [6.3, -2.2], [6.4, 2.6]].forEach(([x, z]) => { const p = X.cyl(0.03, 0.04, 1.6, "#9ca3af", { seg: 8 }); X.add(p, x, H0, z); const hd = lamp(X, "#fef3c7", 0.09, { ei: 2.2 }); hd.g.position.set(x, H0 + 1.6, z + 0.05); hd.g.rotation.x = 0.6; X.g.add(hd.g); lights.push(hd); });
  // хүчдэлийн баганууд (ГПП, ЯКНО, экскаватор) — асаалтын үед доош унжина
  const vb = [[-4.0, H0, 0.4], [3.95, H0, -2.9], [PX + 0.4, 0.12, PZ + 0.8]].map((p) => { const mm = own(X, "#22c55e", { r: 0.4 }), b = X.box(0.12, 1, 0.12, mm); X.add(b, ...p); const fr = X.box(0.16, 1.2, 0.02, own(X, "#ffffff", { op: 0.25 })); X.add(fr, p[0], p[1], p[2] - 0.08); return { b, mm, c: "" }; });
  const flash = X.sphere(0.16, basic(X, { c: "#fde68a", op: 0.85, add: true }), { seg: 16 }); flash.visible = false; X.g.add(flash);
  const flow = pulses(X, [[-4.6, H0 + 1.34, -2.5], ...route.map(([x, z]) => [x, H0 + 1.34, z]), [3.4, H0 + 0.6, -2.9], [3.2, 0.66, -2.3], [3.0, 0.38, -1.3], [2.85, 0.15, -0.2], [PX - 0.3, 0.22, PZ + 0.2]], 30, 0.045, "#fde047"); X.g.add(flow.mesh);
  const lblG = X.label("", [-5.5, H0 + 2.3, -0.8]), lblD = X.label("", [3.4, H0 + 1.0, -2.9]), lblE = X.label("", [PX - 0.2, 1.05, PZ + 0.3]);
  // нэг шугамын схем (давхарласан цонх)
  const ov = X.overlay({ title: "Нэг шугамын схем (бодит утгатай)", w: 380, h: 250 });

  function vcol(u, lo) { return u < lo ? "#dc2626" : u < lo + 3 ? "#f59e0b" : "#22c55e"; }
  function drawSLD(c) {
    const s = c || calc; if (!s) return; const g = ov.ctx, W = ov.W, H = ov.H; g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
    const st = startT >= 0, Ug = st ? s.UgSt : s.Ugpp, Ud = st ? s.UdpSt : s.Udp, Ue = st ? s.UexSt : s.Uex, lim = st ? [75, 85] : [95, 95];
    const ln = (x1, y1, x2, y2, col, w = 3) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    txt(g, "35 кВ  Sк = " + X.p.Ssc + " МВА", 12, 16, { f: F(12, 700), c: "#93c5fd" }); ln(10, 28, 200, 28, "#93c5fd", 4);
    [50, 150].forEach((x, i) => { ln(x, 28, x, 48, "#93c5fd"); g.strokeStyle = "#e5e7eb"; g.lineWidth = 2; g.beginPath(); g.arc(x, 56, 8, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, 68, 8, 0, TAU); g.stroke(); txt(g, `T${i + 1} ${X.p.trS} МВА`, x + 12, 62, { f: F(11, 700), c: "#e5e7eb" }); ln(x, 76, x, 92, "#e5e7eb"); });
    ln(10, 92, 230, 92, vcol(Ug, lim[0]), 5); txt(g, `ГПП ${X.p.Un} кВ: ${nf(Ug, 1)} %`, 12, 106, { f: F(12, 800), c: vcol(Ug, lim[0]) });
    const ohlC = s.okAmpO ? "#e5e7eb" : "#dc2626"; ln(200, 92, 200, 130, ohlC); ln(200, 130, 330, 130, ohlC, s.dual ? 5 : 3);
    txt(g, `ВЛ ${s.dual ? "2×" : ""}АС-${X.p.ac}, ${X.p.Lohl} км, ${nf(s.Io, 0)} А`, 206, 120, { f: F(11, 700), c: ohlC });
    ln(330, 120, 330, 170, vcol(Ud, lim[1]), 5); txt(g, `ЯКНО ${nf(Ud, 1)} %`, 260, 182, { f: F(12, 800), c: vcol(Ud, lim[1]) });
    const cC = s.okAmpC ? "#e5e7eb" : "#dc2626"; ln(330, 150, 360, 150, cC); ln(360, 150, 360, 210, cC);
    txt(g, `КГЭ ${X.p.sc} мм², ${X.p.Lc} м`, 236, 200, { f: F(11, 700), c: cC });
    g.strokeStyle = vcol(Ue, lim[0]); g.lineWidth = 3; g.beginPath(); g.arc(360, 222, 11, 0, TAU); g.stroke(); txt(g, "M", 360, 222, { f: F(12, 800), c: vcol(Ue, lim[0]), a: "center" });
    txt(g, `ЭКГ ${nf(Ue, 1)} %`, 300, 240, { f: F(12, 800), c: vcol(Ue, lim[0]) });
    txt(g, `S = ${nf(s.St / 1000, 2)} МВА · β = ${nf(s.beta * 100, 0)} % · cos φ = ${nf(s.cosNow, 2)}`, 12, 140, { f: F(11, 700), c: "#cbd5e1" });
    if (s.Qc > 0) txt(g, `Q_к = ${s.Qc} квар (ЯКНО-д)`, 12, 158, { f: F(11, 700), c: "#86efac" });
    if (flt) { txt(g, `⚡ БЗ: ${flt.n} — I_k3 = ${nf(flt.Ik, 2)} кА`, 12, 232, { f: F(12, 800), c: flt.ok ? "#fde047" : "#f87171" }); }
    if (st) txt(g, "Экскаватор асаж байна…", 12, 214, { f: F(12, 800), c: "#fbbf24" });
  }
  function profile() {
    const s = calc || solve(), s0 = solve(0), x = [0, s.Lo, s.Lo + s.Lc];
    X.plotSet(0, [[x[0], s0.Ugpp], [x[1], s0.Udp], [x[2], s0.Uex]]);
    X.plotSet(1, startRes ? [[x[0], s.UgSt], [x[1], s.UdpSt], [x[2], s.UexSt]] : []);
    X.plotSet(2, +X.p.Qc > 0 ? [[x[0], s.Ugpp], [x[1], s.Udp], [x[2], s.Uex]] : []);
  }
  function setProfileChart() { X.plotClear(); X.chartCfg({ x: "Зай (ГПП → экскаватор), км", y: "U, % Uн", type: "both", series: [{ n: "Хэвийн (нөхөлтгүй)", c: "#2563eb" }, { n: "Экскаватор асаах", c: "#e11d48" }, { n: "Нөхөлттэй", c: "#16a34a" }], lines: [{ y: 95, n: "−5 % (хэвийн)", c: "#f59e0b" }, { y: 85, n: "0.85 Uн (бусад)", c: "#e11d48" }, { y: 75, n: "асаалт ≥ 0.75 Uн", c: "#7c3aed" }], yr: [60, 108] }); profile(); }
  function suggest() {
    const keep = { trS: X.p.trS, ac: X.p.ac, sc: X.p.sc };
    for (const ts of ["6.3", "10", "16"]) { X.p.trS = ts; const s = solve(); if (s.beta <= 0.7 && s.betaN1 <= 1.4) break; }
    for (const a of ["50", "70", "95", "120"]) { X.p.ac = a; const s = solve(); if (s.okAmpO && s.Io / 1.1 <= +a * 1.15 && s.Ugpp - s.Udp <= 3.5) break; }
    for (const c of ["25", "35", "50", "70"]) { X.p.sc = c; const s = solve(); if (s.okAmpC && s.okTh) break; }
    const ch = []; for (const k of ["trS", "ac", "sc"]) { const v = X.p[k]; X.p[k] = keep[k]; if (v !== keep[k]) ch.push(k); X.setParam(k, v); }
    calc = solve(); const s = calc;
    X.row(["Трансформатор", nf(s.Pt, 0), nf(s.Qt, 0), nf(s.St / (SQ3 * 35), 0), `2×${X.p.trS} МВА`, nf(s.dUT, 2), nf(s.buses[0].Ik, 2), `β = ${nf(s.beta * 100, 0)} %, N−1: ${nf(s.betaN1 * 100, 0)} % ${s.betaN1 <= 1.4 ? "✓" : "✗"}`]);
    X.row(["ВЛ-" + X.p.Un, nf(s.Pp, 0), nf(s.Qp, 0), nf(s.Io, 0), "АС-" + X.p.ac, nf(s.dUo, 2), nf(s.buses[1].Ik, 2), `I_доп ${s.ac.I} А ${s.okAmpO ? "✓" : "✗"}, s_эк = ${nf(s.sEc, 0)} мм²`]);
    X.row(["КГЭ", nf(Pex075(), 0), "—", nf(s.Iex, 0), X.p.sc, nf(s.dUc, 2), nf(s.buses[2].Ik, 2), `I_доп ${s.kg.I} А ${s.okAmpC ? "✓" : "✗"}, s_min = ${nf(s.sMin, 0)} мм² ${s.okTh ? "✓" : "✗"}`]);
    X.step(1); X.step(2); X.note(ch.length ? "Тоноглолыг шалгуураар санал болгож сонголоо" : "Одоогийн сонголт шалгууруудыг хангаж байна");
    dirty = true; profile();
  }
  const Pex075 = () => +X.p.Pex * 0.75;
  function doLoads() {
    const s = solve(); calc = s; loadsDone = true;
    s.pit.forEach((g) => X.row([g.n, nf(g.Pc, 0), nf(g.Q, 0), nf(Math.hypot(g.Pc, g.Q) / (SQ3 * s.U), 0), "—", "—", "—", `${g.k}×${g.P} кВт, K_д = ${g.Kd}, cos φ = ${g.cf}`]));
    X.row([s.plant.n, nf(s.plant.Pc, 0), nf(s.plant.Q, 0), nf(Math.hypot(s.plant.Pc, s.plant.Q) / (SQ3 * s.U), 0), "—", "—", "—", `K_д = ${s.plant.Kd}`]);
    X.row(["Нийт (K_нэг = 0.9)", nf(s.Pt, 0), nf(s.Qt, 0), nf(s.St / (SQ3 * s.U), 0), "—", "—", "—", `S_c = ${nf(s.St, 0)} кВА, cos φ = ${nf(s.cosNow, 2)}`]);
    X.step(0); dirty = true;
  }
  function doFault() {
    if (!energ) { X.note("Эхлээд сүлжээг хүчдэлжүүлнэ", true); return; }
    const s = solve(), i = { gpp: 0, dp: 1, ex: 2, lv: 3 }[X.p.fnode] ?? 1, b = s.buses[i];
    flt = Object.assign({}, b); fltT = 0; calc = s;
    X.bars(s.buses.map((q, k) => [q.n.split(" ")[0] + (k === 3 ? " 0.4" : ""), +q.Ik.toFixed(2), q.ok ? (k === i ? "#f59e0b" : "#2563eb") : "#dc2626"]));
    X.chartCfg({ x: "Шин", y: "I_k3, кА (баар) · таслуурын таслах чадвар", lines: [{ y: s.buses[i].Ibr, n: `Таслуур ${s.buses[i].Ibr} кА`, c: "#dc2626" }] });
    X.row([`БЗ: ${b.n}`, "—", "—", nf(b.Ik * 1000, 0), "—", "—", nf(b.Ik, 2), `I_k2 = ${nf(b.Ik2, 2)}, i_p = ${nf(b.ip, 1)} кА; таслуур ${b.Ibr} кА / ${b.Imk} кА ${b.ok ? "✓" : "✗ ХҮРЭЛЦЭХГҮЙ"}`]);
    X.step(4); X.note(`3 фазын БЗ: I_k3 = ${nf(b.Ik, 2)} кА, i_p = ${nf(b.ip, 1)} кА — ${b.ok ? "таслуур таслах чадвартай" : "таслуурын чадал хүрэлцэхгүй!"}`, !b.ok);
  }

  const I = {
    title: "Цахилгаан хангамж: ил уурхайн цахилгаан хангамжийн схем — ачааллын тооцоо, кабель/шугам сонголт, хүчдэлийн уналт, богино залгааны гүйдэл",
    goal: "Уурхайн хэрэглэгчдийн (экскаватор, өрмийн машин, насос, гэрэлтүүлэг) суурилагдсан чадлаас <b>шаардлагын коэффициентийн аргаар тооцооны ачаалал</b>-ыг тодорхойлж трансформаторын чадал, тоог сонгох; 35/6 кВ дэд станцаас хэрэглэгч хүртэлх <b>шугам, уян кабелийн огтлол</b>-ыг халалт, эдийн засгийн гүйдлийн нягт, <b>хүчдэлийн уналт</b>-аар сонгох; цэг бүрийн <b>богино залгааны гүйдэл</b>-ийг тооцоолж таслуурын таслах чадвар, кабелийн дулааны тэсвэрийг шалгах; хоёр талын тэжээл, cos φ-ийн нөхөлтийг үнэлэх.",
    kit: ["Уурхайн цахилгаан хангамжийн нэг шугамын схемийн стенд (110/35 кВ → ГПП 35/6 кВ → хуваарилах цэг → ЯКНО → зөөврийн дэд станц 6/0.4 кВ)", "Хэрэглэгчдийн паспорт", "Кабель, утасны лавлах (r0, x0, зөвшөөрөгдөх гүйдэл)", "Тооцооны программ", "Сүлжээний загвар (аналог/тоон)"],
    theory: "<p><b>Шаардлагын коэффициентийн арга:</b> P<sub>c</sub> = ΣK<sub>д</sub>·P<sub>сур</sub>; Q<sub>c</sub> = P<sub>c</sub>·tg φ; S<sub>c</sub> = √(P<sub>c</sub>² + Q<sub>c</sub>²)·K<sub>нэг</sub>. K<sub>д</sub>: нэг шанагат экскаватор 0.5–0.7, өрөм 0.6–0.7, насос 0.8–0.9, гэрэлтүүлэг 0.9–1; cos φ 0.6–0.9.</p>" +
      "<p><b>Трансформатор:</b> S<sub>T</sub> ≥ S<sub>c</sub>/(n·β), хоёр трансформаторт β = 0.65–0.7 — нэг нь гэмтэхэд нөгөө нь I/II категорийн ачааллыг 1.4 хэт ачааллаар даана. Гүйдэл I = S/(√3·U).</p>" +
      "<p><b>Дамжуулагч сонгох:</b> (1) халалт I<sub>доп</sub>·k<sub>зас</sub> ≥ I<sub>c</sub>; (2) эдийн засгийн нягт s = I/j<sub>эк</sub> (Al 1.0–1.4 А/мм²); (3) хүчдэлийн уналт ΔU % = (P·R + Q·X)/(10·Uн²) = √3·I·L·(r₀·cos φ + x₀·sin φ)/Uн·100 ≤ 5 % (хэвийн), ≤ 10 % (аваар); асаалтын үед экскаваторын оролтод ≥ 0.75 Uн (уналт ≤ 15–25 %), бусад ≥ 0.85 Uн; (4) механик бат бэх; (5) дулааны тэсвэр s<sub>min</sub> = I<sub>k</sub>·√t<sub>k</sub>/C (Cu 141, Al 94 А·с<sup>0.5</sup>/мм²).</p>" +
      "<p><b>Богино залгаа (о.н., S<sub>б</sub> = 100 МВА):</b> систем x* = S<sub>б</sub>/S<sub>к</sub>; трансформатор x* = (u<sub>k</sub>/100)·S<sub>б</sub>/Sн; шугам z* = (r₀ + jx₀)·L·S<sub>б</sub>/U<sub>б</sub>²; I<sub>k3</sub> = I<sub>б</sub>/Z*<sub>Σ</sub>; I<sub>k2</sub> = 0.866·I<sub>k3</sub>; цохилтын гүйдэл i<sub>p</sub> = κ·√2·I<sub>k</sub> (κ = 1.02 + 0.98·e<sup>−3R/X</sup>: ӨХ ≈ 1.8, НХ ≈ 1.3). Таслуур: I<sub>таслах</sub> ≥ I<sub>k</sub>, залгах ≥ i<sub>p</sub>.</p>" +
      "<p><b>Тусгаарлагдсан саармагтай 6 кВ:</b> газардлагын багтаамжийн гүйдэл I<sub>c</sub> ≈ U·L<sub>каб</sub>/10 + U·L<sub>ВЛ</sub>/350 (А; кВ, км). I/II категори — хоёр талын тэжээл/цагираг; зөөврийн тулгуурт ВЛ, КГЭ-6 кВ уян кабель 200–350 м.</p>",
    safety: "6–35 кВ тоноглолд зөвхөн нарядаар, хүчдэлгүй болгож, газардуулж, хаалт тавьж ажиллах; уян кабелийг тээврийн хэрэгслээр дайруулахгүй, хамгаалалтын гүүр; тэсэлгээний өмнө шугам, кабелийг холдуулах/таслах; аянгын хамгаалалт.",
    steps: ["Хэрэглэгчдийн жагсаалт, суурилагдсан чадал, K_d, cos φ-г оруулж тооцооны ачааллыг гаргана", "Трансформаторын чадал, тоог сонгоно", "Шугам, кабелийн огтлолыг халалт, эдийн засгийн нягтаар сонгоно", "Хэвийн ба асаалтын горимын хүчдэлийн уналтыг шалгана", "Цэг бүрийн богино залгааны гүйдлийг тооцож таслуур, кабелийн тэсвэрийг шалгана", "Хоёр талын тэжээл, нөхөх конденсаторын хувилбарыг харьцуулна"],
    params: [
      { k: "mine", n: "Уурхай", opts: Object.entries(MINES).map(([k, v]) => [k, v.n]), v: "coal" },
      { k: "Ssc", n: "35 кВ-ын БЗ-ны чадал S_к", u: "МВА", min: 150, max: 1500, step: 10, v: 500 },
      { k: "trS", n: "ГПП-ийн трансформатор", opts: [["6.3", "2×6.3 МВА"], ["10", "2×10 МВА"], ["16", "2×16 МВА"]], v: "10" },
      { k: "uk", n: "Трансформаторын u_k", u: "%", min: 7.5, max: 10.5, step: 0.1, v: 8.0 },
      { k: "Un", n: "Түгээх хүчдэл", opts: [["6", "6 кВ"], ["10", "10 кВ"]], v: "6" },
      { k: "Lohl", n: "ВЛ-ийн урт (ГПП → карьер)", u: "км", min: 0.5, max: 8, step: 0.1, v: 3 },
      { k: "ac", n: "ВЛ-ийн утас", opts: [["50", "АС-50"], ["70", "АС-70"], ["95", "АС-95"], ["120", "АС-120"]], v: "70" },
      { k: "Lc", n: "Уян кабелийн урт", u: "м", min: 100, max: 400, step: 10, v: 250 },
      { k: "sc", n: "КГЭ-6 кВ огтлол", opts: [["25", "3×25 мм²"], ["35", "3×35 мм²"], ["50", "3×50 мм²"], ["70", "3×70 мм²"]], v: "35" },
      { k: "Pex", n: "Экскаваторын хөдөлгүүр", u: "кВт", min: 630, max: 1250, step: 10, v: 800 },
      { k: "kst", n: "Асаалтын гүйдлийн үржвэр", u: "×Iн", min: 5, max: 6.5, step: 0.1, v: 6 },
      { k: "Qc", n: "Нөхөх батерей Q_к (ЯКНО-д)", u: "квар", min: 0, max: 3000, step: 50, v: 0 },
      { k: "feed", n: "Тэжээл", opts: [["radial", "Радиал (нэг ВЛ)"], ["dual", "Хоёр талын (2 ВЛ)"]], v: "radial" },
      { k: "fnode", n: "БЗ-ны цэг", opts: [["gpp", "ГПП-ийн 6 кВ шин"], ["dp", "ЯКНО (хуваарилах цэг)"], ["ex", "Экскаваторын оролт"], ["lv", "0.4 кВ өрмийн ДС"]], v: "dp" },
      { k: "tar", n: "Цахилгааны тариф (жишээ)", u: "₮/кВт·ц", min: 100, max: 500, step: 5, v: 250 },
    ],
    actions: [{ k: "loads", n: "Ачаалал тооцоолох", icon: "board", pri: true }, { k: "sel", n: "Тоноглол сонгох (санал)", icon: "check" }, { k: "on", n: "Сүлжээг хүчдэлжүүлэх", icon: "bolt" }, { k: "start", n: "Экскаватор асаах", icon: "play" }, { k: "fault", n: "3ф БЗ оруулах", icon: "zap" }, { k: "backup", n: "Нөөц тэжээл рүү шилжих", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Зай (ГПП → экскаватор), км", y: "U, % Uн", type: "both", series: [{ n: "Хэвийн (нөхөлтгүй)", c: "#2563eb" }, { n: "Экскаватор асаах", c: "#e11d48" }, { n: "Нөхөлттэй", c: "#16a34a" }] },
    cols: ["Хэсэг", "P, кВт", "Q, квар", "I, А", "Огтлол, мм²", "ΔU, %", "I_k3, кА", "Шалгалт"],
    view: { pos: [0.8, 11.8, 15.8], target: [0.2, 0.4, -0.2] },
    reset() { energ = false; lineOut = false; startT = -1; startRes = null; flt = null; fltT = -1; loadsDone = false; calc = solve(); X.result(null); X.act("on", { on: false, n: "Сүлжээг хүчдэлжүүлэх" }); X.act("backup", { on: false }); setProfileChart(); dirty = true; },
    onParam(k) { if (k === "fnode") return; calc = solve(); if (startRes) startRes = null; if (flt) { flt = null; setProfileChart(); } else profile(); dirty = true; },
    onAction(k) {
      if (k === "loads") doLoads();
      else if (k === "sel") suggest();
      else if (k === "on") { energ = !energ; X.act("on", { on: energ, n: energ ? "Сүлжээг салгах" : "Сүлжээг хүчдэлжүүлэх" }); calc = solve(); if (energ) { flt = null; setProfileChart(); X.step(3); } dirty = true; }
      else if (k === "start") { if (!energ) { X.note("Эхлээд сүлжээг хүчдэлжүүлнэ", true); return; } if (lineOut && X.p.feed !== "dual") { X.note("Карьер тэжээлгүй байна", true); return; } calc = solve(); startT = 0; startRes = { UexSt: calc.UexSt, UdpSt: calc.UdpSt }; if (flt) { flt = null; setProfileChart(); } profile(); X.step(3); }
      else if (k === "fault") doFault();
      else if (k === "backup") { lineOut = !lineOut; X.act("backup", { on: lineOut }); calc = solve(); profile(); dirty = true;
        if (lineOut) X.note(X.p.feed === "dual" ? `ВЛ-1 гэмтэв — ВЛ-2 бүх ачааллыг авав: I = ${nf(calc.Io, 0)} А ${calc.okAmpO ? "(даана)" : "(АС-" + X.p.ac + " хэт ачаалалтай!)"}` : "ВЛ гэмтэв — радиал схемд карьер (насос — I категори) тэжээлгүй боллоо! Хоёр талын тэжээлийг сонгоно", X.p.feed !== "dual" || !calc.okAmpO); else X.note("Үндсэн тэжээл сэргэв"); X.step(5); }
      else if (k === "rec") { const s = calc = solve(); X.row([`${X.p.feed === "dual" ? "2 ВЛ" : "Радиал"}, Q_к ${X.p.Qc}`, nf(s.Pt, 0), nf(s.Qt, 0), nf(s.Io, 0), `АС-${X.p.ac}/КГЭ ${X.p.sc}`, nf(105 - s.Uex, 2), nf(s.buses[2].Ik, 2), `U_ст = ${nf(s.UexSt, 1)} % ${s.okSt ? "✓" : "✗"}, ${nf(s.kWh / 1000, 0)} МВт·ц/жил`]); if (+X.p.Qc > 0 || X.p.feed === "dual") X.step(5); summary(); }
    },
    tick(dt) {
      const s = calc || (calc = solve()), live = energ && !(lineOut && X.p.feed !== "dual");
      let Ug = s.Ugpp, Ud = s.Udp, Ue = s.Uex;
      if (startT >= 0) { startT += dt; const a = startT < 0.25 ? startT / 0.25 : startT < 4 ? 1 : Math.max(0, 1 - (startT - 4) / 1.2); Ug = lerp(s.Ugpp, s.UgSt, a); Ud = lerp(s.Udp, s.UdpSt, a); Ue = lerp(s.Uex, s.UexSt, a); turret.rotation.y += dt * 0.6 * (startT / 5);
        if (startT > 5.3) { startT = -1; const ok = s.okSt; X.note(`Асаалт: экскаваторын оролтод ${nf(s.UexSt, 1)} %, ЯКНО-д ${nf(s.UdpSt, 1)} % — ${ok ? "шалгуур хангагдав" : "шалгуур хангагдсангүй (огтлол, хүчдэл, нөхөлтийг өөрчил)"}`, !ok); X.row(["Асаалт", nf(+X.p.Pex, 0), "—", nf(s.Ist, 0), X.p.sc, nf(105 - s.UexSt, 1), "—", `U_экс = ${nf(s.UexSt, 1)} %, U_ЯКНО = ${nf(s.UdpSt, 1)} % ${ok ? "✓" : "✗"}`]); dirty = true; } }
      else if (live) turret.rotation.y += dt * 0.25;
      if (!live) { Ug = energ ? s.Ugpp : 0; Ud = Ue = 0; }
      const lim = startT >= 0 ? [75, 85, 75] : [95, 95, 95];
      [Ug, Ud, Ue].forEach((u, i) => { const b = vb[i]; b.b.scale.y = Math.max(0.01, u / 100); const c = u <= 0 ? "#64748b" : vcol(u, lim[i]); if (b.c !== c) { b.c = c; b.mm.color.copy(X.col(c)); } });
      flow.set(live && !flt, startT >= 0 ? 2.2 : 0.6); flow.tick(dt);
      lights.forEach((l) => l.set(live)); zruL.set(true, energ ? "#22c55e" : "#64748b"); dpL.set(true, live ? "#22c55e" : "#64748b");
      ohlW.forEach((w, i) => { const red = !s.okAmpO && live; if (w._r !== red) { w._r = red; w.material = red ? redM : wm; } });
      if (fltT >= 0) { fltT += dt; const p = { gpp: [-5.5, H0 + 0.5, 0.2], dp: [3.4, H0 + 0.5, -2.9], ex: [PX - 0.2, 0.5, PZ + 0.3], lv: [PX + 1.7, 0.6, PZ - 0.9] }[X.p.fnode] || [0, 1, 0];
        flash.position.set(...p); flash.visible = fltT < 0.5 || (fltT < 1.0 && Math.sin(fltT * 60) > 0); flash.scale.setScalar(1 + fltT * 1.2);
        flag.material = fltT > 0.25 ? redM : grM; if (fltT > 1.2) { fltT = -1; flash.visible = false; } }
      else if (!flt) flag.material = grM;
      setL(lblG, live || energ ? `ГПП ${nf(Ug, 1)} %` : "ГПП — салсан"); setL(lblD, live ? `ЯКНО ${nf(Ud, 1)} %` : "ЯКНО —"); setL(lblE, live ? `ЭКГ ${nf(Ue, 1)} %` : "ЭКГ —");
      if (dirty || startT >= 0) { dirty = false; drawSLD(); }
    },
    read() {
      const s = calc || solve(), b = s.buses;
      return [["P_c / Q_c / S_c", `${nf(s.Pt, 0)} кВт / ${nf(s.Qt, 0)} квар / ${nf(s.St, 0)} кВА`], ["cos φ (дундаж → одоо)", `${nf(s.cosAvg, 2)} → ${nf(s.cosNow, 2)}`], ["Трансформаторын ачаалал", `${nf(s.beta * 100, 0)} % (N−1: ${nf(s.betaN1 * 100, 0)} %)`],
        ["ВЛ: I / АС", `${nf(s.Io, 0)} А / АС-${X.p.ac} (${s.ac.I} А) ${s.okAmpO ? "✓" : "✗ халалт"}`], ["КГЭ: I / огтлол", `${nf(s.Iex, 0)} А / ${X.p.sc} мм² ${s.okAmpC ? "✓" : "✗ халалт"}${s.okTh ? "" : ", ✗ дулааны тэсвэр"}`],
        ["ΔU хэвийн (ГПП→ЭКГ)", nf(s.Ugpp - s.Uex, 2), "%"], ["U асаалтад ЭКГ / ЯКНО", `${nf(s.UexSt, 1)} / ${nf(s.UdpSt, 1)} %`], ["I_k3: ГПП/ЯКНО/ЭКГ/0.4", `${nf(b[0].Ik, 1)} / ${nf(b[1].Ik, 2)} / ${nf(b[2].Ik, 2)} / ${nf(b[3].Ik, 1)} кА`],
        ["I_k2 / i_p (ЯКНО)", `${nf(b[1].Ik2, 2)} / ${nf(b[1].ip, 1)} кА`], ["Таслуурын шалгалт", b.every((q) => q.ok) ? "✓ бүгд" : "✗ " + b.filter((q) => !q.ok).map((q) => q.n).join(", ")], ["s_min (дулаан)", nf(s.sMin, 0), "мм²"],
        ["Газардлагын I_c", nf(s.Icap, 1), "А"], ["Жилийн алдагдал", nf(s.kWh / 1000, 0), "МВт·ц"], ["Алдагдлын зардал", nf(s.cost, 1), "сая ₮/жил"]];
    },
    busy: () => startT >= 0 || fltT >= 0,
    snap: () => ({ energ, lineOut, loadsDone, flt: flt ? flt.n : null }),
    load(s) { if (!s) return; energ = !!s.energ; lineOut = !!s.lineOut; loadsDone = !!s.loadsDone; X.act("on", { on: energ, n: energ ? "Сүлжээг салгах" : "Сүлжээг хүчдэлжүүлэх" }); X.act("backup", { on: lineOut }); calc = solve(); if (!s.flt && flt) { flt = null; setProfileChart(); } profile(); dirty = true; },
  };
  const redM = X.mat("#dc2626", { r: 0.4 }), grM = X.mat("#16a34a", { r: 0.4 });
  function summary() {
    const s = calc; X.result(`<b>Сонголт:</b> 2×${X.p.trS} МВА (β = ${nf(s.beta * 100, 0)} %, N−1 үед ${nf(s.betaN1 * 100, 0)} % ${s.betaN1 <= 1.4 ? "≤ 140 % ✓" : "&gt; 140 % ✗"}), ВЛ ${s.dual ? "2×" : ""}АС-${X.p.ac} (${nf(s.Io, 0)} А / ${s.ac.I} А), КГЭ 3×${X.p.sc} мм² (${nf(s.Iex, 0)} А / ${s.kg.I} А).<br>` +
      `Хэвийн горимд ЭКГ-ын оролтод ${nf(s.Uex, 1)} %, асаалтад <b>${nf(s.UexSt, 1)} %</b> (ЯКНО ${nf(s.UdpSt, 1)} %) — ${s.okSt ? "шалгуур хангана" : "<b>шалгуур хангахгүй</b>: огтлол, 10 кВ, Q_к эсвэл хоёр талын тэжээлийг туршина"}. I<sub>k3</sub> (ЯКНО) = ${nf(s.buses[1].Ik, 2)} кА, s<sub>min</sub> = ${nf(s.sMin, 0)} мм². Газардлагын багтаамжийн гүйдэл ≈ ${nf(s.Icap, 1)} А.`);
  }
  shadow(gpp); shadow(shov);
  return I;
};

/* ======================= motor — асинхрон хөдөлгүүрийн туршилт ======================= */
ME.motor = (X) => {
  const MO = {
    m3: { n: "3 кВт, 4 туйлт, богино залгаатай ротор (380 В Δ)", P: 3000, U: 380, p: 2, R1: 2.1, R2: 1.7, X1: 3.0, X2: 3.0, Xm: 72, Rfe: 1500, Pm0: 45, ks: 0.35, J: 0.05, wr: false },
    m3w: { n: "3 кВт, фазтай ротор (цагираг, реостат)", P: 3000, U: 380, p: 2, R1: 2.1, R2: 1.9, X1: 3.2, X2: 3.2, Xm: 70, Rfe: 1500, Pm0: 50, ks: 0, J: 0.06, wr: true },
    m250: { n: "250 кВт 6 кВ, 4 туйлт (масштабласан өгөгдөл)", P: 250000, U: 6000, p: 2, R1: 1.4, R2: 1.2, X1: 12, X2: 12, Xm: 400, Rfe: 13000, Pm0: 2500, ks: 3.2, J: 9, wr: false },
  };
  const mo = () => MO[X.p.mot] || MO.m3, R = rng(733), cache = {};
  // Т-орлуулах схем: s — гулсалт, Uph — фазын хүчдэл (Y эквивалент), f — давтамж
  function op(s, Uph, f, o = {}) {
    const m = mo(), kf = Math.max(0.02, f / 50), ws = TAU * f / m.p, sf = Math.abs(s) < 1e-5 ? 1e-5 * Math.sign(s || 1) : s;
    let R2 = m.R2 * (1 + m.ks * Math.sqrt(Math.min(2, Math.abs(sf) * kf))) * (o.bar ? 1.15 : 1) + (m.wr ? +X.p.radd * m.R2 : 0);
    const Z2 = C(R2 / sf, m.X2 * kf), Zm = C(0, m.Xm * kf), Zp = cpar(Z2, Zm), Z = cadd(C(m.R1, m.X1 * kf), Zp), I1 = cdiv(C(Uph, 0), Z), E = cmul(I1, Zp), I2 = cabs(E) / cabs(Z2);
    const Pd = 3 * I2 * I2 * R2 / sf, T = Pd / ws, Pfe = 3 * cabs(E) ** 2 / (m.Rfe * kf), n = (1 - sf) * 60 * f / m.p, Pm = m.Pm0 * (n / 1500) ** 2 * Math.sign(n);
    const P1 = 3 * Uph * I1[0] + Pfe, Pcu1 = 3 * cabs(I1) ** 2 * m.R1, Pcu2 = sf * Pd, P2 = Pd * (1 - sf) - Pm;
    return { s: sf, n, T, I: cabs(I1), P1, P2, Pfe, Pcu1, Pcu2, Pm, R2, ws, pf: P1 / (3 * Uph * Math.max(cabs(I1), 1e-9)) };
  }
  // нэрлэсэн цэг (P2 = Pн, Uн, 50 Гц)
  function rated() {
    const m = mo(), k = X.p.mot; if (cache[k]) return cache[k];
    const Uph = m.U / SQ3; let lo = 1e-4, hi = 0.3; const save = X.p.radd; X.p.radd = 0;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; op(mid, Uph, 50).P2 < m.P ? (lo = mid) : (hi = mid); }
    const r = op(lo, Uph, 50); let Tk = 0, sk = 0; for (let s = 0.005; s <= 1; s += 0.0025) { const t = op(s, Uph, 50).T; if (t > Tk) { Tk = t; sk = s; } }
    const st = op(1, Uph, 50); X.p.radd = save;
    return (cache[k] = { Uph, In: r.I, Tn: r.T, nN: r.n, sN: r.s, eta: r.P2 / r.P1, pf: r.pf, Tk, sk, Tst: st.T, Ist: st.I, Pl: r.P1 - r.P2 });
  }
  // фаз тасарсан / тэнцвэргүй / савх хугарсан үеийн засвар
  function opF(s, Uph, f) {
    const flt = X.p.fault, a = op(s, Uph, f, { bar: flt === "bar" });
    if (flt === "1ph") { const b = op(2 - s, Uph, f); const T = 0.45 * (a.T - b.T); return Object.assign({}, a, { T, I: a.I * 0.62, P2: T * a.ws * (1 - s) - a.Pm, Pcu2: a.Pcu2 * 0.9 + b.Pcu2 * 0.25 }); }
    if (flt === "unb") { const b = op(2 - s, Uph * 0.03, f); return Object.assign({}, a, { T: a.T - b.T, I: a.I + b.I, I2: b.I, Pcu1: a.Pcu1 + b.Pcu1, Pcu2: a.Pcu2 + 3 * b.I ** 2 * b.R2 * 1.6 }); }
    return a;
  }
  // эх үүсвэрийн одоогийн хүчдэл, давтамж (асаах арга, U/f хууль)
  function supply() {
    const m = mo(), rt = rated(); let f = 50, kU = +X.p.U / 100;
    const vfd = X.p.meth === "vfd";
    if (vfd) { f = Math.max(0.5, run.f); const fr = f / 50, law = X.p.law; kU *= f <= 50 ? (law === "boost" ? Math.min(1, 0.04 + 0.96 * fr) : law === "sq" ? Math.max(0.05, fr * fr) : fr) : 1; }
    if (run.on && X.p.meth === "yd" && !run.delta) kU /= SQ3;
    if (run.on && X.p.meth === "soft") kU *= run.ss;
    return { Uph: rt.Uph * kU, f };
  }
  const run = { on: false, w: 0, f: 50, t: 0, delta: false, ss: 1, th: 0, trip: false, lock: false, trace: [], ripT: 0 };
  let test = "load", TLp = 0, recs = [], nl = [], lr = [], fam = "", dirty = true, est = null, sNow = null, ovT = 0;
  const TL = () => +X.p.TL / 100 * rated().Tn;

  /* ---- 3D: хөдөлгүүрийн туршилтын стенд ---- */
  const bed = X.box(7.4, 0.25, 1.6, "#3a4450", { m: 0.4, r: 0.5 }); X.add(bed, -0.6, 0, 0); X.tag(bed, "Туршилтын ширээ (ган суурь, Т-ховилтой)");
  const bodyM = own(X, "#2f6f9f", { r: 0.45, m: 0.35 }), MB = motorBody(X, 0.6, 1.5, bodyM, { shaftL: 0.7, shaftR: 0.07 }); X.add(MB.g, -2.9, 0.25, 0);
  X.tag(MB.g, "Асинхрон хөдөлгүүр (IE3, IP55, тусгаарлагын анги F)");
  const AY = 0.25 + MB.axisY;
  // зүсэлт: статорын ороомог, роторын тор, эргэх соронзон орон
  const inner = new T.Group(); inner.position.set(-2.9 - 0.75, AY, 0); X.g.add(inner); inner.visible = false;
  const cu = X.mat("#c2702d", { m: 0.7, r: 0.35 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = new T.Mesh(new T.TorusGeometry(0.43, 0.05, 6, 16, Math.PI * 0.55), cu); c.rotation.set(0, Math.PI / 2, a); c.position.x = 0.05; inner.add(c); const c2 = c.clone(); c2.position.x = 1.45; inner.add(c2); }
  const stator = X.cyl(0.5, 0.5, 1.3, own(X, "#6b7280", { op: 0.35, m: 0.5, side: true }), { open: true, seg: 36 }); stator.rotation.z = -Math.PI / 2; stator.position.x = 0.1; inner.add(stator);
  const rotor = new T.Group(); rotor.position.x = 0.1; inner.add(rotor);
  const rc = X.cyl(0.3, 0.3, 1.3, "#8a929c", { m: 0.6, seg: 28 }); rc.rotation.z = -Math.PI / 2; rotor.add(rc);
  const barG = new T.BoxGeometry(1.32, 0.035, 0.05), barM = X.mat("#cbd5e1", { m: 0.85, r: 0.3 }), bars = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = new T.Mesh(barG, barM); b.position.set(0.65, Math.cos(a) * 0.3, Math.sin(a) * 0.3); b.rotation.x = a; rotor.add(b); bars.push(b); }
  const brokenBar = X.box(1.33, 0.04, 0.055, "#dc2626"); brokenBar.position.set(0, 0.3, 0); brokenBar.visible = false; rotor.add(brokenBar); brokenBar.position.x = 0.0; brokenBar.geometry.translate(0.665, -0.02, 0);
  [0, 1.3].forEach((x) => { const r = new T.Mesh(new T.TorusGeometry(0.3, 0.035, 6, 24), barM); r.rotation.y = Math.PI / 2; r.position.x = x; rotor.add(r); });
  const field = new T.Group(); field.position.x = 0.75; inner.add(field);
  const fm = basic(X, { c: "#22d3ee", op: 0.9 });
  [0, 1].forEach((k) => { const ar = new T.Mesh(new T.ConeGeometry(0.07, 0.22, 10), fm); ar.position.y = (k ? -1 : 1) * 0.4; ar.rotation.z = k ? Math.PI : 0; field.add(ar); const sh = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.22, 6), fm); sh.position.y = (k ? -1 : 1) * 0.24; field.add(sh); });
  X.tag(stator, "Статорын ороомог (3 фаз) → эргэх соронзон орон n_s = 60f/p; ротор түүнээс s-ээр хоцорно");
  // муфт, моментын мэдрэгч, вихрийн тоормос (динамометр)
  const shaftG = new T.Group(); shaftG.position.set(-1.65, AY, 0); X.g.add(shaftG);
  const sh2 = X.cyl(0.07, 0.07, 2.2, "#c7ccd4", { m: 0.85, r: 0.25, seg: 14 }); sh2.rotation.z = -Math.PI / 2; shaftG.add(sh2);
  const cpl = X.cyl(0.2, 0.2, 0.24, "#f59e0b", { seg: 20 }); cpl.rotation.z = -Math.PI / 2; cpl.position.x = 0.25; shaftG.add(cpl);
  const mark = X.box(0.25, 0.05, 0.06, "#111827"); mark.position.set(0.13, 0.2, 0); shaftG.add(mark);
  const tq = new T.Group(); X.add(tq, -0.9, 0.25, 0); tq.add(X.box(0.4, AY - 0.25 - 0.12, 0.3, "#475569")); const tqb = X.cyl(0.16, 0.16, 0.3, "#94a3b8", { m: 0.7 }); tqb.rotation.z = Math.PI / 2; tqb.position.set(-0.15, AY - 0.25, 0); tq.add(tqb);
  X.tag(tq, "Моментын мэдрэгч (тензо) ба тахометрийн датчик");
  const dyn = new T.Group(); dyn.position.set(0.9, AY, 0); X.g.add(dyn);
  const housing = new T.Group(); dyn.add(housing);
  const drum = X.cyl(0.62, 0.62, 1.1, "#334155", { m: 0.5, r: 0.4, seg: 32 }); drum.rotation.z = -Math.PI / 2; drum.position.x = -0.55; housing.add(drum);
  const fins = X.cyl(0.66, 0.66, 0.08, "#64748b", { seg: 32 }); fins.rotation.z = -Math.PI / 2; [0.25, 0.65].forEach((x) => { const f = fins.clone(); f.position.x = x - 0.55; housing.add(f); });
  const arm = X.box(0.08, 0.06, 1.2, "#e11d48"); arm.position.set(0, -0.03, 0.62); arm.rotation.y = 0; housing.add(arm); arm.position.set(0, 0, 0.6);
  const cell = X.box(0.14, 0.3, 0.14, "#facc15"); X.add(cell, 0.9, 0.25, 1.18); X.tag(cell, "Хүчний мэдрэгч (load cell): T = F·l");
  [-0.6, 0.6].forEach((x) => { const s = X.box(0.18, AY - 0.25, 0.5, "#1f2937"); X.add(s, 0.9 + x * 0.9, 0.25, 0); });
  X.tag(drum, "Вихрийн гүйдлийн тоормос (динамометр) — их бие нь тэнхлэг дээрээ эргэж, мөрөөр хүчний мэдрэгчийг дарна");
  const lockPin = X.box(0.08, 0.5, 0.08, "#dc2626"); X.add(lockPin, -1.4, AY - 0.05, 0.22); lockPin.visible = false; X.tag(lockPin, "Роторыг түгжих хавчаар (түгжсэн роторын туршилт)");
  // DIN-рейл самбар: ЛАТР, од–гурвалжин, зөөлөн асаагч, давтамж хувиргагч, роторын реостат
  const wall = X.box(7.6, 2.6, 0.12, "#e2e8f0", { r: 0.8 }); X.add(wall, -0.4, 0.0, -2.2);
  const dv = (w, h, c, scr, x, y, lbl) => { const d = X.device({ w, h, d: 0.5, color: c, screen: scr ? { w: w * 0.7, h: h * 0.3, y: h * 0.7, bg: "#04110c", px: 240 } : false }); X.add(d.g, x, y, -2.05); if (lbl) X.tag(d.g, lbl); return d; };
  const dYD = dv(0.9, 1.1, "#d1d5db", false, -3.6, 0.6, "Од–гурвалжин сэлгүүр (КМ1/КМ2/КМ3, хугацааны реле)");
  const ydL = lamp(X, "#facc15", 0.07), ddL = lamp(X, "#22c55e", 0.07); ydL.g.position.set(-3.8, 1.35, -1.79); ddL.g.position.set(-3.4, 1.35, -1.79); X.g.add(ydL.g, ddL.g);
  const dSS = dv(0.8, 1.2, "#1f2937", true, -2.4, 0.6, "Зөөлөн асаагч (тиристор, U-ийн налуу, гүйдлийн хязгаар)");
  const dVF = dv(1.0, 1.5, "#0f766e", true, -1.2, 0.5, "Давтамж хувиргагч (U/f, IR-нөхөлт, налуу)");
  const dPA = dv(1.6, 1.2, "#111827", true, 0.4, 0.7, "Чадлын анализатор (U, I, P1, cos φ)");
  const dRH = new T.Group(); X.add(dRH, 2.3, 0.4, -1.95); dRH.add(X.box(1.2, 1.0, 0.5, "#9aa5b1")); const rhM = own(X, "#7c2d12", { e: "#ff5a1f", ei: 0 });
  for (let i = 0; i < 5; i++) { const c = new T.Mesh(new T.TorusGeometry(0.08, 0.02, 6, 12), rhM); c.position.set(-0.4 + i * 0.2, 0.7, 0.26); dRH.add(c); }
  X.tag(dRH, "Роторын реостат (фазтай роторт): нэмэлт R₂ → s_k өснө, T_ст → T_k");
  const tach = X.screen(0.9, 0.3, { px: 260, bg: "#111827", fg: "#fde047" }); tach.mesh.position.set(-0.9, AY + 0.45, 0.16); X.g.add(tach.mesh);
  const bd = board(X, 3.6, 2.2, { px: 1000, y: 1.0, legs: false }); X.add(bd.g, 4.4, 0.3, -2.0, -0.35); X.tag(bd.g, "Самбар: η, cos φ = f(P₂) ба алдагдлын задаргаа");
  const mA = meter(X, "A"); mA.g.position.set(4.0, 1.0, 0.7); mA.g.rotation.y = -0.5; X.g.add(mA.g);
  const lbl = X.label("", [-2.9, AY + 1.0, 0]), lblD = X.label("", [0.9, AY + 1.0, 0]);
  X.label("Динамометр", [0.9, 0.3, 1.2]);

  /* ---- график ---- */
  function curves(Uk = 1, f = 50, extra, vf) {
    const m = mo(), rt = rated(), ns = 60 * f / m.p, T = [], Ic = [], save = X.p.radd; if (extra != null) X.p.radd = extra;
    const kU = X.p.meth === "vfd" || vf ? supplyKU(f) : 1;
    for (let i = 0; i <= 80; i++) { const s = i === 0 ? 0.002 : Math.min(1, (i / 80) ** 1.6); const o = opF(s, rt.Uph * Uk * kU, f); T.push([o.n, o.T / rt.Tn]); Ic.push([o.n, o.I / rt.In]); }
    X.p.radd = save; return { T: T.reverse(), I: Ic.reverse(), ns };
  }
  const supplyKU = (f) => { const fr = f / 50, law = X.p.law; return f <= 50 ? (law === "boost" ? Math.min(1, 0.04 + 0.96 * fr) : law === "sq" ? Math.max(0.05, fr * fr) : fr) : 1; };
  function setChart() {
    const rt = rated(), tl = +X.p.TL / 100;
    if (fam) {
      const fs = fam === "U" ? [[1, 50, null, "U = 100 %"], [0.85, 50, null, "85 %"], [0.7, 50, null, "70 %"]] : fam === "R" ? [[1, 50, 0, "R_нэм = 0"], [1, 50, 2, "2·R₂"], [1, 50, 6, "6·R₂"]] : [[1, 25, null, "f = 25 Гц"], [1, 50, null, "50 Гц"], [1, 75, null, "75 Гц"]];
      X.chartCfg({ x: "n, эрг/мин", y: "T / Tн (о.н.)", type: "line", series: fs.map((q, i) => ({ n: q[3], c: ["#2563eb", "#e11d48", "#16a34a"][i] })).concat([{ n: "Ачаалал", c: "#0f172a" }]), lines: [{ y: 1, n: "Tн", c: "#94a3b8" }], yr: [0, 3.2], xr: undefined });
      fs.forEach((q, i) => { const c = curves(q[0], q[1], q[2], fam === "f"); X.plotSet(i, c.T); });
      X.plotSet(3, [[0, tl], [Math.max(1800, 60 * 75 / mo().p), tl]]); return;
    }
    const { f } = supply(), c = curves(+X.p.U / 100, X.p.meth === "vfd" ? +X.p.f : 50);
    X.chartCfg({ x: "n, эрг/мин", y: "T/Tн, I/Iн (о.н.)", type: "line", series: [{ n: "T(n)", c: "#2563eb" }, { n: "I(n)", c: "#e11d48" }, { n: "Ачаалал T_L", c: "#0f172a" }, { n: "Асаалт T", c: "#7c3aed", type: "scatter" }, { n: "Бүртгэл", c: "#16a34a", type: "scatter" }], lines: [{ y: 1, n: "1.0", c: "#94a3b8" }], yr: [0, Math.max(3, rt.Ist / rt.In * 1.1)], xr: [0, Math.max(c.ns * 1.02, 100)] });
    X.plotSet(0, c.T); X.plotSet(1, c.I); X.plotSet(2, [[0, tl], [c.ns * 1.02, tl]]); X.plotSet(3, run.trace); X.plotSet(4, recs.map((r) => [r.n, r.T / rt.Tn])); void f;
  }
  function drawBoard() {
    const c = bd.scr.ctx, W = bd.scr.W, H = bd.scr.H, rt = rated(); c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    if (test === "noload" || test === "locked") {
      const S = test === "noload" ? [{ pts: nl.map((p) => [(p.U / mo().U) ** 2, (p.P - 3 * p.I * p.I * mo().R1) / mo().P * 100]), c: "#e11d48", dots: 6, line: false }] : [{ pts: lr.map((p) => [p.U / mo().U * 100, p.I / rt.In]), c: "#2563eb", dots: 6, line: false }];
      txt(c, test === "noload" ? "ХЯ: P₀′ = P₀ − 3I₀²R₁ = f(U²) → U = 0 дахь огтлол = P_мех" : "Түгжсэн ротор: I_k = f(U_k) — шугаман", 20, 28, { f: F(24, 800) });
      gplot(c, 14, 50, W - 28, H - 60, S, test === "noload" ? { xl: "(U/Uн)²", yl: "P₀′, % Pн", fs: 20, xr: [0, 1.25] } : { xl: "U, % Uн", yl: "I / Iн", fs: 20 });
      if (test === "noload" && est?.Pmech != null) txt(c, `P_мех ≈ ${nf(est.Pmech, 0)} Вт, P_fe(Uн) ≈ ${nf(est.Pfe, 0)} Вт`, W - 30, 80, { f: F(22, 800), a: "right", c: "#e11d48" });
      return;
    }
    const pts = [], pfs = []; for (let i = 1; i <= 24; i++) { const tl = i / 20 * rt.Tn; let lo = 1e-4, hi = rt.sk; for (let k = 0; k < 40; k++) { const md = (lo + hi) / 2; op(md, rt.Uph, 50).T < tl ? (lo = md) : (hi = md); } const o = op(lo, rt.Uph, 50); pts.push([o.P2 / mo().P, o.P2 / o.P1 * 100]); pfs.push([o.P2 / mo().P, o.pf * 100]); }
    txt(c, "η, cos φ = f(P₂/Pн) — 40 %-иас бага ачаалалд cos φ муудна", 20, 28, { f: F(24, 800) });
    gplot(c, 14, 50, W * 0.62, H - 60, [{ pts, c: "#16a34a" }, { pts: pfs, c: "#2563eb" }, { pts: recs.map((r) => [r.P2 / mo().P, r.eta]), c: "#16a34a", dots: 6, line: false }, { pts: recs.map((r) => [r.P2 / mo().P, r.pf * 100]), c: "#2563eb", dots: 6, line: false }], { xl: "P₂ / Pн", yl: "η, cos φ (%)", fs: 20, xr: [0, 1.2], yr: [0, 100] });
    const o = sNow; if (!o) return; const L = [["P_cu1", o.Pcu1, "#f59e0b"], ["P_fe", o.Pfe, "#7c3aed"], ["P_cu2", o.Pcu2, "#e11d48"], ["P_мех", Math.max(0, o.Pm), "#64748b"]], tot = L.reduce((a, q) => a + q[1], 0) || 1, x0 = W * 0.68;
    txt(c, "Алдагдал", x0, 80, { f: F(22, 800) }); L.forEach(([n, v, col], i) => { const y = 110 + i * 70, w = (W - x0 - 30) * v / tot; c.fillStyle = col; c.fillRect(x0, y, Math.max(2, w), 34); txt(c, `${n} ${nf(v, 0)} Вт`, x0, y + 52, { f: F(18, 700) }); });
  }
  function record() {
    const rt = rated(), o = sNow; if (!o || !run.on) { X.note("Хөдөлгүүр ажиллаагүй байна — «Асаах»", true); return; }
    const n = () => 1 + R.g() * 0.005, { Uph } = supply(), U = Uph * SQ3 * n(), I = o.I * n(), P1 = o.P1 * n();
    if (test === "noload") { nl.push({ U, I, P: P1 }); X.row(["0", nf(o.n, 0), nf(o.s * 100, 2), nf(I, 2), nf(P1, 0), "0", "—", nf(P1 / (SQ3 * U * I), 3)]); X.step(1); }
    else if (test === "locked") { if (!run.lock) { X.note("Роторыг түгжинэ («Ротор түгжих»)", true); return; } lr.push({ U, I, P: P1 }); X.row([nf(o.T * n(), 2), "0", "100", nf(I, 2), nf(P1, 0), "0", "—", nf(P1 / (SQ3 * U * I), 3)]); X.step(2); }
    else { const T = o.T * n(), rec = { T, n: o.n * (1 + R.g() * 0.001), s: o.s, I, P1, P2: o.P2, eta: o.P2 / P1 * 100, pf: P1 / (SQ3 * U * I) }; recs.push(rec); X.row([nf(T, 2), nf(rec.n, 0), nf(o.s * 100, 2), nf(I, 2), nf(P1, 0), nf(o.P2, 0), nf(rec.eta, 1), nf(rec.pf, 3)]); X.step(4); }
    estimate(); setChart(); dirty = true;
  }
  // туршилтын өгөгдлөөс параметр үнэлэх (ХЯ → X_m, P_мех; түгжсэн ротор → R_k, X_k)
  function estimate() {
    const m = mo(); est = est || {};
    if (nl.length >= 2) { const f = X.linfit(nl.map((p) => [(p.U / m.U) ** 2, p.P - 3 * p.I * p.I * m.R1])); if (f) { est.Pmech = Math.max(0, f.b); est.Pfe = f.a + f.b - est.Pmech; } const p = nl.reduce((a, q) => Math.abs(q.U - m.U) < Math.abs(a.U - m.U) ? q : a); est.Xm = p.U / SQ3 / p.I - m.X1; }
    if (lr.length) { const p = lr[lr.length - 1], Rk = p.P / (3 * p.I * p.I), Zk = p.U / SQ3 / p.I; est.Rk = Rk; est.R2 = Rk - m.R1; est.Xk = Math.sqrt(Math.max(0, Zk * Zk - Rk * Rk)); }
  }
  function startMotor() {
    if (run.trip) { X.note("Дулааны реле таслагдсан — хөргөж, «Reset» хийнэ (параметр өөрчилж эхлүүлнэ)", true); return; }
    if (run.on) { run.on = false; X.act("start", { n: "Асаах", on: false }); X.note("Хөдөлгүүрийг зогсоов"); return; }
    run.on = true; run.t = 0; run.delta = false; run.ss = X.p.meth === "soft" ? 0.35 : 1; run.f = X.p.meth === "vfd" ? 0.5 : 50; run.trace = []; run.pk = { I: 0, T: 0 };
    X.act("start", { n: "Зогсоох", on: true }); X.step(5);
  }

  const I = {
    title: "Цахилгаан хөдөлгүүр: гурван фазын асинхрон хөдөлгүүрийн хоосон явалт, богино залгаа, ачааллын туршилт — механик шинж, асаах аргууд, давтамжийн удирдлага",
    goal: "Асинхрон хөдөлгүүрийн <b>хоосон явалт, түгжсэн роторын туршилт</b>-аар орлуулах схемийн параметрийг тодорхойлж <b>момент–гулсалтын шинж</b>-ийг байгуулах; динамометрээр ачаалж <b>ашигт үйл, cos φ, гулсалт</b>-ыг ачааллаас хамааруулан хэмжих; шууд, од–гурвалжин, зөөлөн асаагч, <b>давтамж хувиргагч (U/f)</b>-ийн асаалтын гүйдэл, моментыг харьцуулах; хүчдэлийн уналт, фазын тасралт, фазтай роторын нэмэлт эсэргүүцлийн нөлөөг судлах.",
    kit: ["Асинхрон хөдөлгүүр 1.5–3 кВт (богино залгаатай ба фазтай ротортой)", "Цахилгаан соронзон тоормос / динамометр, моментын мэдрэгч, тахометр", "Чадлын анализатор, амперметр, вольтметр", "Автотрансформатор", "Од–гурвалжин сэлгүүр, зөөлөн асаагч, давтамж хувиргагч", "Роторын реостат", "Микроомметр", "Термопар"],
    theory: "<p>n<sub>s</sub> = 60·f/p; гулсалт s = (n<sub>s</sub> − n)/n<sub>s</sub>. <b>Хоосон явалт:</b> P₀ = P<sub>fe</sub> + P<sub>мех</sub> + 3·I₀²·R₁ — P₀′ = P₀ − 3I₀²R₁-ийг U²-ийн функцээр зурж U → 0 дахь огтлолоор P<sub>мех</sub>-ийг ялгана; X<sub>m</sub> ≈ U<sub>ф</sub>/I₀.</p>" +
      "<p><b>Түгжсэн ротор</b> (бууруулсан U, I = Iн): R<sub>k</sub> = P<sub>k</sub>/(3·I²) = R₁ + R₂′; Z<sub>k</sub> = U<sub>ф</sub>/I; X<sub>k</sub> = √(Z<sub>k</sub>² − R<sub>k</sub>²) = X₁ + X₂′ (гүн ховилт роторт s = 1 үеийн R₂′ ажлын үеийнхээс их — гадаргуугийн эффект).</p>" +
      "<p><b>Момент:</b> T = (3/ω<sub>s</sub>)·U<sub>ф</sub>²·(R₂′/s)/[(R₁ + R₂′/s)² + X<sub>k</sub>²]; эгзэгтэй гулсалт s<sub>k</sub> = R₂′/√(R₁² + X<sub>k</sub>²); T<sub>k</sub> = (3/(2ω<sub>s</sub>))·U<sub>ф</sub>²/(R₁ + √(R₁² + X<sub>k</sub>²)) — R₂′-оос хамаарахгүй. Клоссын томьёо T/T<sub>k</sub> = 2/(s/s<sub>k</sub> + s<sub>k</sub>/s).</p>" +
      "<p><b>Чадлын урсгал:</b> P₁ → статорын Cu, Fe → агаарын завсрын P<sub>δ</sub> → роторын Cu = s·P<sub>δ</sub> → P<sub>мех</sub> = (1 − s)·P<sub>δ</sub> → P₂; η = P₂/P₁; cos φ = P₁/(√3·U·I).</p>" +
      "<p><b>Асаах:</b> шууд I<sub>ст</sub> = 5–7·Iн, T<sub>ст</sub> = 1–2.2·Tн; од–гурвалжин: I ба T ÷ 3; автотрансформатор k: ÷ k²; зөөлөн асаагч T ∝ U²; фазтай ротор: нэмэлт R → s<sub>k</sub> өсөж T<sub>ст</sub> → T<sub>k</sub> бага гүйдлээр (тээрэм, өргөгч, бутлуур); <b>давтамж хувиргагч</b>: U/f = const → 50 Гц-ээс доош тогтмол урсгал ба T<sub>k</sub>, дээш — сулруулах (T ∝ 1/f), бага хурдад IR-нөхөлт (boost).</p>" +
      "<p>T ∝ U²: −10 % U → −19 % T, гулсалт ба гүйдэл өснө. <b>Фаз тасрах</b>: үлдсэн фазад гүйдэл ×1.7–2, хэт халалт; асаах моментгүй. Ашигт үйлийн анги IE1–IE4; ачаалал &lt; 40 % → cos φ муу. Тусгаарлагын анги F (155 °C); IP54/55, аюултай бүсэд Ex d.</p>",
    safety: "Эргэх гол, динамометрийн хаалт; гаргалгааны хайрцгийг хүчдэлтэй үед нээхгүй; түгжсэн роторын туршилтыг богино хугацаанд, бууруулсан хүчдэлээр; хөдөлгүүрийн их биеийн газардуулга; хэт халалтын хяналт.",
    steps: ["Нэрлэсэн өгөгдөл, статорын эсэргүүцлийг бүртгэнэ", "Хоосон явалтын туршилтаар U-г өөрчилж I0, P0-г хэмжинэ", "Роторыг түгжиж бууруулсан хүчдэлд I_n хүртэл U_k, P_k-г хэмжинэ", "Параметрүүдийг тооцож T–s шинжийг байгуулна", "Динамометрээр ачааллыг шатлан өсгөж n, T, I, P1-г бүртгэн η, cos φ-г гаргана", "Асаах аргуудыг ээлжлэн туршиж гүйдэл, моментыг харьцуулна"],
    params: [
      { k: "mot", n: "Хөдөлгүүр", opts: Object.entries(MO).map(([k, v]) => [k, v.n]), v: "m3" },
      { k: "test", n: "Туршилт", opts: [["noload", "Хоосон явалт"], ["locked", "Түгжсэн ротор (БЗ)"], ["load", "Ачааллын туршилт"], ["start", "Асаалт"]], v: "load" },
      { k: "U", n: "Тэжээлийн хүчдэл (ЛАТР)", u: "% Uн", min: 10, max: 110, step: 1, v: 100 },
      { k: "f", n: "Давтамж (VFD)", u: "Гц", min: 5, max: 75, step: 0.5, v: 50 },
      { k: "law", n: "U/f хууль", opts: [["const", "U/f = const"], ["boost", "IR-нөхөлттэй (boost)"], ["sq", "Квадрат (сэнс, насос)"]], v: "const" },
      { k: "TL", n: "Ачааллын момент T_L", u: "% Tн", min: 0, max: 250, step: 1, v: 0 },
      { k: "radd", n: "Роторын нэмэлт эсэргүүцэл", u: "× R₂", min: 0, max: 10, step: 0.5, v: 0 },
      { k: "meth", n: "Асаах арга", opts: [["dol", "Шууд (DOL)"], ["yd", "Од–гурвалжин (Y–Δ)"], ["soft", "Зөөлөн асаагч"], ["vfd", "Давтамж хувиргагч (налуу)"]], v: "dol" },
      { k: "fault", n: "Гэмтэл", opts: [["none", "Байхгүй"], ["1ph", "Фаз тасарсан"], ["unb", "Хүчдэлийн тэнцвэргүй 3 %"], ["bar", "Роторын савх хугарсан"]], v: "none" },
      { k: "cut", n: "Зүсэлт (ороомог, ротор, эргэх орон)", bool: true, v: false },
    ],
    actions: [{ k: "start", n: "Асаах", icon: "play", pri: true }, { k: "step", n: "Ачаалал +25 %", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "lock", n: "Ротор түгжих", icon: "stop" }, { k: "law", n: "U/f хууль солих", icon: "shuffle" }, { k: "open", n: "Нэг фаз таслах", icon: "zap" }, { k: "plot", n: "Шинжийн бүл (U / R₂ / f)", icon: "board" }],
    chart: { x: "n, эрг/мин", y: "T/Tн, I/Iн (о.н.)", type: "line", series: [{ n: "T(n)", c: "#2563eb" }, { n: "I(n)", c: "#e11d48" }] },
    cols: ["T, Н·м", "n, эрг/мин", "s, %", "I, А", "P1, Вт", "P2, Вт", "η, %", "cos φ"],
    view: { pos: [0.9, 6.9, 13.6], target: [0, 1.0, -0.6] },
    reset() {
      run.on = false; run.w = 0; run.t = 0; run.th = 0; run.trip = false; run.lock = false; run.trace = []; recs = []; nl = []; lr = []; est = null; fam = ""; sNow = null;
      test = X.p.test; X.act("start", { n: "Асаах", on: false }); X.act("lock", { on: false }); X.result(null); X.plotClear();
      I.onParam("cut", X.p.cut); dRH.visible = mo().wr; setChart(); dirty = true;
    },
    onParam(k, v) {
      if (k === "mot") { X.clearRows(); I.reset(); return; }
      if (k === "cut") { const on = !!v; bodyM.transparent = on; bodyM.opacity = on ? 0.18 : 1; bodyM.depthWrite = !on; bodyM.needsUpdate = true; inner.visible = on; return; }
      if (k === "test") { test = v; if (v === "noload") X.setParam("TL", 0); if (v === "locked") { X.setParam("U", 25); if (!run.lock) I.onAction("lock"); } else if (run.lock) I.onAction("lock"); if (v === "start" && run.on) startMotor(); fam = ""; }
      if (k === "radd" && !mo().wr && +v > 0) X.note("Богино залгаатай роторт нэмэлт эсэргүүцэл холбох боломжгүй — фазтай роторыг сонгоно", true);
      if (k === "fault") { brokenBar.visible = v === "bar"; if (v === "1ph") X.note("Нэг фаз тасарлаа: гүйдэл ×1.7–2, T_k ≈ 45 %, зогссон хөдөлгүүр асахгүй", true); }
      setChart(); dirty = true;
    },
    onAction(k) {
      const rt = rated();
      if (k === "start") startMotor();
      else if (k === "step") { const v = Math.min(250, +X.p.TL + 25); X.setParam("TL", v); if (test !== "load") { X.setParam("test", "load"); test = "load"; } setChart(); }
      else if (k === "rec") record();
      else if (k === "lock") { run.lock = !run.lock; X.act("lock", { on: run.lock }); lockPin.visible = run.lock; if (run.lock) { run.w = 0; X.note("Ротор түгжигдлээ — хүчдэлийг Iн хүртэл л өсгөнө (" + nf(rt.Uph * SQ3 * rt.In / rt.Ist / (mo().U) * 100, 0) + " % орчим)"); } }
      else if (k === "law") { const L = ["const", "boost", "sq"], nx = L[(L.indexOf(X.p.law) + 1) % 3]; X.setParam("law", nx); if (X.p.meth !== "vfd") X.note("U/f хууль зөвхөн давтамж хувиргагчтай үед үйлчилнэ", true); setChart(); }
      else if (k === "open") { const nx = X.p.fault === "1ph" ? "none" : "1ph"; X.setParam("fault", nx); I.onParam("fault", nx); }
      else if (k === "plot") { fam = fam === "" ? "U" : fam === "U" ? (mo().wr ? "R" : "f") : fam === "R" ? "f" : ""; setChart(); X.step(3); if (fam) X.note({ U: "Хүчдэлийн бүл: T ∝ U²", R: "Роторын эсэргүүцлийн бүл: s_k ∝ R₂′, T_k тогтмол", f: "Давтамжийн бүл (U/f): 50 Гц-ээс дээш T_k ∝ 1/f²" }[fam]); }
    },
    tick(dt) {
      const m = mo(), rt = rated();
      if (run.on) {
        run.t += dt;
        if (X.p.meth === "vfd") { const fs = +X.p.f; run.f = Math.min(fs, run.f + dt * 50 / 5); if (run.f > fs) run.f = fs; }
        else run.f = 50;
        if (X.p.meth === "soft") run.ss = Math.min(1, run.ss + dt * 0.65 / 8);
        if (X.p.meth === "yd" && !run.delta) { const ns0 = 60 * 50 / m.p; if (run.w * 60 / TAU >= 0.85 * ns0 || run.t > 8) { run.delta = true; X.note("Y → Δ сэлгэлт: гүйдлийн оргил"); } }
      }
      const sp = supply(), ws = TAU * sp.f / m.p, nsub = Math.min(80, Math.max(1, Math.ceil(dt / 0.001))), h = dt / nsub;
      let o = null;
      for (let i = 0; i < nsub; i++) {
        if (!run.on || run.trip) { o = null; run.w = Math.max(0, run.w - h * (run.w * 0.6 + 2)); break; }
        const s = run.lock ? 1 : clamp(1 - run.w / ws, -0.5, 1);
        o = opF(s, sp.Uph, sp.f);
        if (X.p.meth === "soft" && o.I > 3.5 * rt.In && run.ss < 1) run.ss = Math.max(0.3, run.ss - h * 0.5);
        if (X.p.meth === "vfd" && o.I > 1.6 * rt.In && run.f < +X.p.f) run.f = Math.max(0.5, run.f - h * 20);
        if (run.lock) { run.w = 0; continue; }
        const Tl = (run.w > 0.5 ? TL() : Math.min(TL(), Math.max(0, o.T))) + m.Pm0 * run.w / (157 * 157), Jt = m.J + (m.P > 1e5 ? 4 : 0.04);
        run.w = Math.max(0, run.w + h * (o.T - Tl) / Jt);
      }
      if (o && X.p.fault === "bar") { run.ripT += dt; const fr = 2 * o.s * sp.f, rp = Math.sin(TAU * fr * run.ripT); o = Object.assign({}, o, { I: o.I * (1 + 0.06 * rp), T: o.T * (1 + 0.08 * rp), fr }); }
      sNow = o;
      // дулааны загвар (1-р эрэмбийн, хурдасгасан τ = 120 с)
      const Pl = o ? o.Pcu1 + o.Pcu2 + o.Pfe : 0, rise = 80 * Pl / Math.max(1, rt.Pl - m.Pm0 * (rt.nN / 1500) ** 2);
      run.th += dt * (rise - run.th) / 120 * (o ? 1 : 0.4);
      if (run.th > 115 && !run.trip && run.on) { run.trip = true; run.on = false; X.act("start", { n: "Асаах", on: false }); X.note(`Дулааны реле таслав: ороомгийн халалт ${nf(run.th, 0)} K (F ангид ≤ 105 K)`, true); dirty = true; }
      if (run.trip && run.th < 60) run.trip = false;
      // асаалтын траектор
      if (o && run.on && run.t < 30 && (test === "start" || run.t < 12)) { if (run.trace.length < 300 && (run.trace.length === 0 || Math.abs(o.n - run.trace[run.trace.length - 1][0]) > 3)) { run.trace.push([o.n, o.T / rt.Tn]); X.plotSet(3, run.trace); } run.pk.I = Math.max(run.pk.I, o.I); run.pk.T = Math.max(run.pk.T, o.T); }
      if (run.on && test === "start" && run.t > 0.5 && o && Math.abs(o.T - TL()) < 0.08 * rt.Tn && !run.rep) { run.rep = true; X.row([nf(run.pk.T, 1), nf(o.n, 0), nf(o.s * 100, 2), nf(run.pk.I, 1), "—", "—", "—", `${X.p.meth.toUpperCase()}: I_ст/Iн = ${nf(run.pk.I / rt.In, 2)}, t = ${nf(run.t, 1)} с`]); }
      if (!run.on) run.rep = false;
      // 3D
      const vis = 0.05, ang = run.w * dt * vis;
      MB.shaft.rotation.x += ang; shaftG.rotation.x += ang; rotor.rotation.x += ang; field.rotation.x += o ? ws * dt * vis : 0;
      housing.rotation.x = -clamp(TL() / rt.Tn, 0, 2.5) * 0.03;
      rhM.emissiveIntensity = mo().wr && o ? clamp(+X.p.radd / 10, 0, 1) * clamp(o.I / rt.In, 0, 3) * 0.6 : 0;
      ydL.set(run.on && X.p.meth === "yd" && !run.delta); ddL.set(run.on && (X.p.meth !== "yd" || run.delta));
      mA.set(o ? o.I / (rt.Ist * 1.1) : 0);
      if ((ovT += dt) > 0.2) {
        ovT = 0; const n = o ? o.n : run.w * 60 / TAU;
        setL(tach, `${nf(n, 0)} эрг/мин`);
        dSS.scr.set(X.p.meth === "soft" ? [`U ${nf(run.ss * 100, 0)} %`] : ["—"]); dVF.scr.set(X.p.meth === "vfd" ? [`${nf(run.f, 1)} Гц`, X.p.law] : ["STOP"]);
        dPA.scr.set(o ? [`U ${nf(sp.Uph * SQ3, 0)} В  I ${nf(o.I, 2)} А`, `P1 ${nf(o.P1, 0)} Вт  cos ${nf(o.pf, 2)}`] : ["U —", "I 0.00 А"]);
        setL(lbl, o ? `${nf(o.I, 1)} А · ${nf(o.T, 1)} Н·м · θ +${nf(run.th, 0)} K` : run.trip ? "Дулааны реле ТАСАРСАН" : "Зогссон");
        setL(lblD, `T_L = ${nf(TL(), 1)} Н·м`);
        drawBoard();
      }
    },
    read() {
      const rt = rated(), o = sNow, m = mo(), sp = supply(), e = est || {};
      const P = o || { I: 0, P1: 0, pf: 0, n: run.w * 60 / TAU, s: 1, T: 0, P2: 0, Pcu1: 0, Pfe: 0, Pcu2: 0, Pm: 0 };
      return [["U / f", `${nf(sp.Uph * SQ3, 0)} В / ${nf(sp.f, 1)} Гц`], ["I", nf(P.I, 2), "А"], ["P₁ / cos φ", `${nf(P.P1, 0)} Вт / ${nf(P.pf, 3)}`], ["n / s", `${nf(P.n, 0)} эрг/мин / ${nf(P.s * 100, 2)} %`], ["T / P₂", `${nf(P.T, 2)} Н·м / ${nf(P.P2, 0)} Вт`],
        ["η", o && o.P1 > 0 ? nf(Math.max(0, o.P2 / o.P1 * 100), 1) : "—", "%"], ["Алдагдал Cu1/Fe/Cu2/мех", `${nf(P.Pcu1, 0)}/${nf(P.Pfe, 0)}/${nf(P.Pcu2, 0)}/${nf(Math.max(0, P.Pm), 0)} Вт`],
        ["R₁ / R₂′", `${nf(m.R1, 3)} / ${e.R2 != null ? nf(e.R2, 3) + " (хэмж.)" : nf(m.R2, 3)} Ом`], ["X_k / X_m", `${nf(e.Xk ?? m.X1 + m.X2, 2)} / ${nf(e.Xm ?? m.Xm, 1)} Ом`], ["s_k / T_k/Tн", `${nf(rt.sk, 3)} / ${nf(rt.Tk / rt.Tn, 2)}`],
        ["T_ст/Tн · I_ст/Iн", `${nf(rt.Tst / rt.Tn, 2)} · ${nf(rt.Ist / rt.In, 2)}`], ["Ороомгийн халалт", nf(run.th, 0), "K"], ["Дулааны реле", run.trip ? "ТАСАРСАН" : "хэвийн"], ["Нэрлэсэн: Tн / Iн / nн", `${nf(rt.Tn, 1)} Н·м / ${nf(rt.In, 2)} А / ${nf(rt.nN, 0)}`]].concat(o?.fr ? [["Савхны 2sf лугшилт", nf(o.fr, 2), "Гц"]] : []);
    },
    busy: () => run.on,
    snap: () => ({ on: run.on, w: run.w, th: run.th, trip: run.trip, lock: run.lock, recs, nl, lr, fam }),
    load(s) {
      if (!s) return; run.on = !!s.on; run.w = +s.w || 0; run.th = +s.th || 0; run.trip = !!s.trip; run.lock = !!s.lock; lockPin.visible = run.lock;
      const arr = (a) => Array.isArray(a) ? a : []; recs = arr(s.recs); nl = arr(s.nl); lr = arr(s.lr); fam = String(s.fam || ""); test = X.p.test;
      X.act("start", { n: run.on ? "Зогсоох" : "Асаах", on: run.on }); X.act("lock", { on: run.lock }); estimate(); setChart(); dirty = true;
    },
  };
  shadow(MB.g); shadow(dyn);
  return I;
};

/* ======================= relay — релейн хамгаалалтын уялдаа ======================= */
ME.relay = (X) => {
  const CURVE = { SI: { n: "SI (стандарт урвуу)", k: 0.14, a: 0.02 }, VI: { n: "VI (их урвуу)", k: 13.5, a: 1 }, EI: { n: "EI (хэт урвуу)", k: 80, a: 2 }, LTI: { n: "LTI (урт хугацааны)", k: 120, a: 1 }, DT: { n: "DT (t = 10·TMS, с)", k: 0, a: 0 } };
  const CTS = [100, 150, 200, 300, 400, 600], U = 6.3, TB = 0.06, R = rng(5150);
  const RS = [{ ct: 150, Is: 150, curve: "SI", tms: 0.1, inst: 8 }, { ct: 300, Is: 300, curve: "SI", tms: 0.1, inst: 0 }, { ct: 400, Is: 480, curve: "SI", tms: 0.1, inst: 0 }];
  const NM = ["R1 (ЯКНО → экскаватор)", "R2 (хуваарилах цэг)", "R3 (ГПП-ийн фидер)"];
  let F = null, tSim = 0, prog = [0, 0, 0], trip = [-1, -1, -1], open = [false, false, false], tested = [], dirty = true, sel = 0, gT = gate(6), diffR = null, efR = null;
  // сүлжээ: эх үүсвэр + ВЛ-А (АС-95) + ВЛ-Б (АС-70) + КГЭ 35 (0.3 км)
  function net() {
    const Ik = +X.p.Ik, Zs = U / (SQ3 * Ik), zs = [Zs / Math.sqrt(101), Zs * 10 / Math.sqrt(101)];
    const zA = [0.306 * +X.p.LA, 0.4 * +X.p.LA], zB = [0.429 * +X.p.LB, 0.4 * +X.p.LB], zC = [0.57 * 0.3, 0.09 * 0.3];
    const zF3 = cadd(zs, zA), zF2 = cadd(zF3, zB), zF1 = cadd(zF2, zC), I3 = (z) => U * 1.05 / (SQ3 * cabs(z));
    const il1 = +X.p.Il, loads = [il1, il1 + 120, il1 + 270];
    const pts = { bus: { n: "ГПП-ийн шин", Ik3: Ik, z: zs, seen: [] }, F3: { n: "F3 — хуваарилах цэгийн шин", Ik3: I3(zF3), seen: [2] }, F2: { n: "F2 — ЯКНО-гийн шин", Ik3: I3(zF2), seen: [1, 2] }, F1: { n: "F1 — хөдөлгүүрийн оролт", Ik3: I3(zF1), seen: [0, 1, 2] } };
    // тусгаарлагдсан саармаг: I_c ≈ U·L_каб/10 + U·L_ВЛ/350; бусад (эрүүл) фидерүүдийн кабель 6 км
    const IcOwn = 6 * (0.3 / 10 + (+X.p.LA + +X.p.LB) / 350), IcOther = 6 * 6 / 10, IcTot = IcOwn + IcOther;
    const Ief = X.p.neu === "iso" ? IcTot : Math.hypot(U * 1000 / SQ3 / 400, IcTot);
    return { Ik, pts, loads, IcOwn, IcOther, IcTot, Ief, zs };
  }
  const tOp = (r, I) => { const s = RS[r], M = I / s.Is; if (!(M > 1.0)) return Infinity; if (s.inst > 0 && M >= s.inst) return 0.04; if (s.curve === "DT") return 10 * s.tms; const c = CURVE[s.curve]; return s.tms * c.k / (M ** c.a - 1); };
  const seen = (r, I) => X.p.ctsat ? Math.min(I, 8 * RS[r].ct * (1 + 0.15 * Math.log1p(Math.max(0, I / (8 * RS[r].ct) - 1)))) : I;
  function faultI() { const N = net(), p = N.pts[X.p.floc] || N.pts.F1; if (X.p.ftype === "E") return { p, I: N.Ief, N, ef: true }; return { p, I: X.p.ftype === "2ph" ? 0.866 * p.Ik3 : p.Ik3, N, ef: false }; }
  // уялдааны дүн: шатлал, мэдрэмж, анхааруулга
  function grade() {
    const N = net(), P = N.pts, k3 = [P.F1.Ik3, P.F2.Ik3, P.F3.Ik3].map((v) => v * 1000), out = [];
    for (let r = 0; r < 3; r++) {
      const own = k3[r], nxt = r > 0 ? k3[r - 1] : null, tOwn = tOp(r, seen(r, own)), tN = nxt != null ? tOp(r, seen(r, nxt)) : null, tD = nxt != null ? tOp(r - 1, seen(r - 1, nxt)) : null;
      const Ks = 0.866 * own / RS[r].Is, Kb = r > 0 ? 0.866 * k3[r - 1] / RS[r].Is : null;
      out.push({ r, tOwn, tN, tD, margin: tN != null ? tN - tD : null, Ks, Kb, loadOk: RS[r].Is >= 1.2 * N.loads[r] / 0.95, instOk: !(RS[r].inst > 0) || r === 0 || RS[r].inst * RS[r].Is >= 1.2 * k3[r - 1] });
    }
    const warn = []; out.forEach((g) => { if (g.margin != null && g.margin < 0.25) warn.push(`R${g.r + 1}–R${g.r}: шатлал ${nf(g.margin, 2)} с < 0.3 с`); if (g.Ks < 1.5) warn.push(`R${g.r + 1}: K_s = ${nf(g.Ks, 2)} < 1.5`); if (!g.loadOk) warn.push(`R${g.r + 1}: I_s ачааллын гүйдлээс бага (хуурамч таслалт)`); if (!g.instOk) warn.push(`R${g.r + 1}: I≫ дараагийн шинд давж хүрнэ`); });
    return { out, warn, N };
  }

  /* ---- 3D: хамгаалалтын лаборатори ---- */
  const CX = [2.4, -0.6, -3.6], BY = 3.05; // R1 — баруун (хэрэглэгч тал), R3 — зүүн (эх үүсвэр тал)
  const wallB = board(X, 11.4, 2.0, { px: 1400, y: 3.55, legs: false, frame: "#1f2937", bg: "#0b1220" }); X.add(wallB.g, -0.4, 0, -2.6); X.tag(wallB.g, "Мнемо самбар: нэг шугамын схем, таслуурын төлөв, гэмтлийн цагийн тэмдэг");
  const cub = CX.map((x, i) => {
    const g = new T.Group(); X.add(g, x, 0, -1.2); g.add(cabinet(X, 1.7, 2.8, 1.1, "#cfd6de"));
    const scr = X.screen(0.86, 0.46, { px: 280, bg: "#0f2a1d", fg: "#a7f3d0" }); scr.mesh.position.set(-0.25, 2.25, 0.56); g.add(scr.mesh);
    const bz = X.box(1.1, 0.7, 0.04, "#1f2937"); bz.position.set(-0.25, 1.92, 0.54); g.add(bz);
    const lp = lamp(X, "#f59e0b", 0.05), lt = lamp(X, "#ef4444", 0.05), lo = lamp(X, "#22c55e", 0.05);
    lp.g.position.set(0.48, 2.42, 0.56); lt.g.position.set(0.48, 2.25, 0.56); lo.g.position.set(0.48, 2.08, 0.56); g.add(lp.g, lt.g, lo.g);
    const flagG = new T.Group(); flagG.position.set(0, 1.25, 0.57); g.add(flagG); const fl = X.box(0.5, 0.5, 0.03, "#dc2626"); fl.position.y = -0.25; flagG.add(fl);
    const fm = { on: fl.material, off: X.mat("#16a34a", { r: 0.5 }) };
    const vcb = X.box(1.2, 0.8, 0.06, "#9aa5b1", { r: 0.4 }); vcb.position.set(0, 0.25, 0.55); g.add(vcb);
    X.tag(g, `Q${i + 1} вакуум таслуур + ${NM[i]} (51/50/67N тоон реле)`);
    X.tag(scr.mesh, `${NM[i]}: LCD — тохируулга, хэмжсэн гүйдэл, ажилласан хугацаа`);
    return { g, scr, lp, lt, lo, flagG, fl, fm, x };
  });
  // шин, ГТ-ийн цагиргууд, эх үүсвэр ба хөдөлгүүр
  const busM = X.mat("#b87333", { m: 0.8, r: 0.3 }), path = [[-6.8, BY, -1.2], [CX[2], BY, -1.2], [CX[1], BY, -1.2], [CX[0], BY, -1.2], [5.6, BY, -1.2], [5.6, 1.0, -1.2]];
  const bus = X.tube([[-6.8, BY, -1.2], [5.6, BY, -1.2]], 0.06, busM, { seg: 4 }); X.g.add(bus);
  const drop = X.tube([[5.6, BY, -1.2], [5.6, 1.0, -1.2]], 0.06, busM, { seg: 4 }); X.g.add(drop);
  CX.forEach((x) => { const ct = new T.Mesh(new T.TorusGeometry(0.16, 0.06, 10, 24), X.mat("#374151", { r: 0.5 })); ct.rotation.y = Math.PI / 2; ct.position.set(x + 0.55, BY, -1.2); X.g.add(ct); X.tag(ct, "Гүйдлийн трансформатор (5P20) — хоёрдогч хэлхээг хэзээ ч нээхгүй!"); });
  const src = xfmrModel(X, { w: 1.0, h: 0.9, d: 0.7, plate: "35/6", hvH: 0.5 }); X.add(src.g, -6.6, 0, -1.0); X.tag(src.tank, "Эх үүсвэр: ГПП-ийн трансформатор 35/6.3 кВ");
  const mot = motorBody(X, 0.4, 0.9, "#2f6f9f"); X.add(mot.g, 5.6, 0, -0.6, -Math.PI / 2); X.tag(mot.g, "Экскаваторын хөдөлгүүр (F1 — оролтын гаргалгаа)");
  const fl = pulses(X, path, 34, 0.07, "#fde047"); X.g.add(fl.mesh);
  const flash = X.sphere(0.2, basic(X, { c: "#fff7c2", op: 0.9, add: true }), { seg: 14 }); flash.visible = false; X.g.add(flash);
  const FP = { bus: [-5.6, BY, -1.2], F3: [CX[1] - 0.9, BY, -1.2], F2: [CX[0] - 0.9, BY, -1.2], F1: [5.6, 1.1, -1.2] };
  // гэмтэл үүсгэх хайрцаг ба реле турших төхөөрөмж
  const fb = X.device({ w: 1.2, h: 0.8, d: 0.8, color: "#fbbf24", screen: false, label: "ГЭМТЭЛ" }); X.add(fb.g, 4.4, 0, 1.6, -0.3);
  const lever = X.box(0.08, 0.6, 0.08, "#dc2626"); lever.geometry.translate(0, 0.3, 0); lever.position.set(4.4, 0.8, 1.6); X.g.add(lever); X.tag(fb.g, "Гэмтэл үүсгэх түлхүүр (F1/F2/F3/шин, 3ф/2ф/газардлага)");
  const ts = X.device({ w: 1.6, h: 0.7, d: 1.0, color: "#1e3a8a", screen: { w: 1.1, h: 0.32, y: 0.48, bg: "#04110c", px: 300 } }); X.add(ts.g, 0.6, 0, 1.7, -0.15);
  X.tag(ts.g, "Реле турших хоёрдогч гүйдлийн төхөөрөмж (0–30 А, секундомер)");
  const leads = [X.wire([1.2, 0.6, 1.5], [CX[0] - 0.2, 1.6, -0.62], "#dc2626", { sag: 0.4, r: 0.02 }), X.wire([1.25, 0.55, 1.6], [CX[0] - 0.1, 1.6, -0.62], "#111827", { sag: 0.45, r: 0.02 })];
  const tLbl = CX.map((x) => X.label("", [x, 3.0, -0.5])), lblF = X.label("", [4.4, 1.6, 1.6]);

  function drawWall() {
    const c = wallB.scr.ctx, W = wallB.scr.W, H = wallB.scr.H, N = net(), y = H * 0.45;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    const xs = [W * 0.08, W * 0.3, W * 0.55, W * 0.8, W * 0.95];
    c.strokeStyle = "#f8fafc"; c.lineWidth = 6; c.beginPath(); c.moveTo(xs[0], y); c.lineTo(xs[4], y); c.stroke();
    txt(c, `6.3 кВ  I_k = ${X.p.Ik} кА`, xs[0], y - 40, { f: FONT(24, 800), c: "#93c5fd" });
    ["Q3", "Q2", "Q1"].forEach((q, i) => { const x = (xs[i] + xs[i + 1]) / 2 - 30, op = open[2 - i]; c.fillStyle = op ? "#16a34a" : "#dc2626"; c.fillRect(x - 22, y - 22, 44, 44); txt(c, q, x, y + 46, { f: FONT(24, 800), c: "#e2e8f0", a: "center" }); const t = trip[2 - i]; if (t >= 0) txt(c, `${nf(t, 2)} с`, x, y - 50, { f: FM(24), c: "#fde047", a: "center" }); });
    [["F3", xs[1] + 30], ["F2", xs[2] + 30], ["F1", xs[3] + 60]].forEach(([f, x]) => { const k = N.pts[f]; txt(c, `${f}: ${nf(k.Ik3, 2)} кА`, x, y + 90, { f: FONT(22, 700), c: X.p.floc === f ? "#fbbf24" : "#94a3b8" }); });
    txt(c, `ВЛ-А ${X.p.LA} км`, (xs[1] + xs[2]) / 2 - 60, y - 16, { f: FONT(20, 600), c: "#cbd5e1" }); txt(c, `ВЛ-Б ${X.p.LB} км`, (xs[2] + xs[3]) / 2 - 60, y - 16, { f: FONT(20, 600), c: "#cbd5e1" });
    txt(c, X.p.neu === "iso" ? `Тусгаарлагдсан саармаг: I_c = ${nf(N.IcTot, 2)} А` : `Резистороор газардсан (400 Ом): I_E ≈ ${nf(N.Ief, 1)} А`, W * 0.02, H * 0.9, { f: FONT(22, 700), c: "#a5b4fc" });
    if (F) txt(c, `⚡ ${F.p.n}, ${F.ef ? "газардлага" : X.p.ftype === "2ph" ? "2 фазын" : "3 фазын"}: ${F.ef ? nf(F.I, 2) + " А" : nf(F.I, 2) + " кА"} · t = ${nf(tSim, 2)} с`, W * 0.45, H * 0.9, { f: FONT(24, 800), c: "#fde047" });
  }
  function drawRelays() {
    cub.forEach((cb, i) => { const s = RS[i], Isec = (F && !F.ef && F.p.seen.includes(i) && !anyOpen() ? seen(i, F.I * 1000) : net().loads[i]) * 5 / s.ct;
      setL(cb.scr, [`I> ${s.Is} А ${s.curve} ${s.tms.toFixed(2)}`, `I≫ ${s.inst > 0 ? nf(s.inst * s.Is, 0) + " А" : "OFF"}  CT ${s.ct}/5`, `Iвт = ${nf(Isec, 2)} А`, trip[i] >= 0 ? `TRIP ${nf(trip[i], 3)} с` : X.p.r1fail && i === 0 ? "ГЭМТЭЛТЭЙ" : "OK"].join("|").split("|")); });
  }
  const anyOpen = () => open.some((o, i) => o && F && F.p.seen.includes(i));
  function curvesPlot() {
    const N = net(), lim = Math.max(20000, N.Ik * 1000);
    for (let r = 0; r < 3; r++) { const pts = []; for (let k = 0; k <= 90; k++) { const I = RS[r].Is * 1.05 * (lim / (RS[r].Is * 1.05)) ** (k / 90), t = tOp(r, seen(r, I)); if (Number.isFinite(t)) pts.push([lg(I), clamp(t, 0.01, 100)]); } X.plotSet(r, pts); }
    X.plotSet(3, tested.map((q) => [lg(q.I), q.t]));
    const P = N.pts; X.chartCfg({ lines: [{ x: +lg(P.F1.Ik3 * 1000).toFixed(3), n: "F1", c: "#64748b" }, { x: +lg(P.F2.Ik3 * 1000).toFixed(3), n: "F2", c: "#64748b" }, { x: +lg(P.F3.Ik3 * 1000).toFixed(3), n: "F3", c: "#64748b" }, { x: +lg(N.loads[0] * 6).toFixed(3), n: "I_ст", c: "#f59e0b" }] });
  }
  function rowsGrade() {
    const G = grade(); G.out.forEach((g) => { const s = RS[g.r]; X.row([`R${g.r + 1}`, `${s.ct}/5`, s.Is, s.curve, s.tms, s.inst > 0 ? nf(s.inst * s.Is, 0) : "—", nf(g.tOwn, 3), g.tN != null ? nf(g.tN, 3) : "—", g.margin != null ? nf(g.margin, 3) : "—", nf(g.Ks, 2)]); });
    X.result(G.warn.length ? "<b>Уялдааны анхааруулга:</b> " + G.warn.join("; ") : "<b>Уялдаа хангагдсан:</b> бүх шатлал ≥ 0.3 с, K_s ≥ 1.5, I_s ачааллаас дээш, I≫ дараагийн шинд давж хүрэхгүй."); X.step(3);
  }
  function loadSel() { const s = RS[sel]; ["ct", "Is", "curve", "tms", "inst"].forEach((k) => X.setParam(k, k === "ct" || k === "Is" || k === "tms" || k === "inst" ? s[k] : s[k])); dirty = true; }
  function autoGrade() {
    const N = net(), P = N.pts, k3 = [P.F1.Ik3, P.F2.Ik3, P.F3.Ik3].map((v) => v * 1000);
    for (let r = 0; r < 3; r++) { const s = RS[r], Il = N.loads[r]; s.ct = CTS.find((c) => c >= 1.2 * Il) || 600; s.Is = Math.ceil(1.2 * (r === 0 ? 2.0 : 1.5) * Il / 0.95 / 5) * 5; s.curve = "SI";
      s.inst = r === 0 ? +(Math.max(1.6 * 6 * Il, 0.7 * k3[0]) / s.Is).toFixed(1) : +(1.3 * k3[r - 1] / s.Is).toFixed(1); if (s.inst > 20) s.inst = 0; }
    RS[0].tms = 0.05;
    for (let r = 1; r < 3; r++) { const I = k3[r - 1], tD = tOp(r - 1, seen(r - 1, I)), tg = (Number.isFinite(tD) ? tD : 0.04) + 0.35, M = I / RS[r].Is, c = CURVE.SI; RS[r].tms = clamp(Math.ceil(tg * (M ** c.a - 1) / c.k * 100) / 100, 0.05, 1); }
    loadSel(); curvesPlot(); X.note("Зөвлөмж: I_s = K_н·K_өөр·I_ач/K_буц, I≫ = 1.3·I_k(дараагийн шин), TMS — Δt = 0.35 с-ээр"); X.step(1); X.step(2);
  }
  function inject() {
    const s = RS[sel], c = CURVE[s.curve]; const out = [];
    [2, 5, 10].forEach((M) => { const I = M * s.Is, tTh = tOp(sel, I), tMeas = tTh * (1 + R.g() * 0.02) + 0.008, err = (tMeas / tTh - 1) * 100; tested.push({ I, t: tMeas });
      out.push(`${M}×: ${nf(tMeas, 3)} с (${err >= 0 ? "+" : ""}${nf(err, 1)} %)`);
      X.row([`R${sel + 1} тест ${M}×I_s`, `${nf(I * 5 / s.ct, 2)} А вт.`, s.Is, s.curve, s.tms, "—", nf(tMeas, 3), nf(tTh, 3), `${nf(err, 1)} %`, Math.abs(err) <= 7.5 ? "✓" : "✗"]); });
    const pk = s.Is * (1 + R.g() * 0.015); X.note(`Ажиллах гүйдэл ${nf(pk, 1)} А (${nf((pk / s.Is - 1) * 100, 1)} %); ` + out.join(", ")); void c;
    cub.forEach((cb, i) => cb.lp.set(i === sel)); leads.forEach((l) => (l.visible = true)); curvesPlot(); X.step(4);
  }
  function applyFault() {
    if (F) { clearFault(); return; }
    F = faultI(); tSim = 0; prog = [0, 0, 0]; trip = [-1, -1, -1]; open = [false, false, false];
    if (X.p.net === "87") diff87(); else diffR = null;
    if (F.ef) efR = earthFault(F); else efR = null;
    X.act("fault", { on: true, n: "Гэмтэл арилгах" }); X.step(5); dirty = true;
  }
  function clearFault() { F = null; tSim = 0; open = [false, false, false]; trip = [-1, -1, -1]; prog = [0, 0, 0]; X.act("fault", { on: false, n: "Гэмтэл оруулах" }); cub.forEach((c) => { c.lt.set(false); c.lp.set(false); }); dirty = true; }
  // газардлага: 67N (чиглэлт), эрүүл фидер эсрэг чиглэлтэй багтаамжийн гүйдэл
  function earthFault(f) {
    const N = f.N, pk = +X.p.efs, iso = X.p.neu === "iso", seenI = iso ? N.IcTot - N.IcOwn * 0.5 : N.Ief, healthy = iso ? N.IcOther * 0.25 : 0;
    const t = [0.1, 0.4, 0.7], trips = f.p.seen.map((r) => ({ r, ok: seenI >= pk, t: t[r] }));
    return { seenI, healthy, trips, phaseBlind: f.I * 1 < RS[0].Is, nondir: healthy >= pk };
  }
  // 87T: дифференциал хамгаалалт (I_d0 = 0.3·Iн, налуу 30 %, 2-р гармоник > 15 % блок)
  function diff87() {
    const In = 1000 / (SQ3 * 6.3), Id0 = 0.3 * In, slope = 0.3, f = X.p.floc, mis = 0.05 + (X.p.ctsat ? 0.25 : 0);
    let I1, I2, h2 = 0, nm;
    if (f === "F1") { I1 = net().pts.F2.Ik3 * 1000 * 0.6; I2 = 0; nm = "дотоод гэмтэл"; }
    else if (f === "F3") { I1 = 7 * In; I2 = 0; h2 = 0.3; nm = "асаалтын гүйдэл (inrush)"; }
    else { const It = 1000 / (SQ3 * 6.3) * 100 / 5.5; I1 = It; I2 = It * (1 - mis); nm = "гадаад (дамжих) гэмтэл"; }
    const Id = Math.abs(I1 - I2), Ib = (Math.abs(I1) + Math.abs(I2)) / 2, thr = Id0 + slope * Ib, blk = h2 > 0.15, trip87 = Id > thr && !blk;
    diffR = { nm, Id, Ib, thr, h2, blk, trip87 }; return diffR;
  }

  const I = {
    title: "Цахилгаан хамгаалалт, реле автоматик: их гүйдлийн хамгаалалтын тохиргоо, хугацаа–гүйдлийн шинж, сонгомол ажиллагаа, газардлагын хамгаалалт",
    goal: "6 кВ-ын радиал шугамын гурван шатны <b>их гүйдлийн хамгаалалт</b> (IDMT 51, агшин зуурын 50)-ын ажиллах гүйдэл, хугацааны тохируулгыг гүйдлийн трансформаторын харьцаа, хамгийн их ачаалал, богино залгааны гүйдлээр сонгож <b>хугацаа–гүйдлийн муруйн уялдаа</b> (сонгомол чанар, шатлал 0.3–0.4 с)-г хангах; релейг хоёрдогч гүйдлээр туршиж шинжийг баталгаажуулах; тусгаарлагдсан саармагтай сүлжээний <b>газардлагын хамгаалалт</b>, трансформаторын дифференциал хамгаалалтын зарчмыг шалгах; гэмтэл оруулж аль таслуур, хэдий хугацаанд таслахыг ажиглах.",
    kit: ["Тоон реле (51/50/51N/67N/87) бүхий хамгаалалтын стенд", "Гүйдлийн трансформатор 100–600/5 А, тэг дарааллын ГТ (CBCT)", "Реле турших хоёрдогч гүйдлийн төхөөрөмж (Omicron төрлийн), секундомер", "Вакуум таслуурын загвар", "Шугамын загвар (эсэргүүцэл), гэмтэл үүсгэх түлхүүр", "log–log цаас"],
    theory: "<p><b>IDMT (IEC 60255-151):</b> t = TMS·k/((I/I<sub>s</sub>)<sup>α</sup> − 1): SI k = 0.14, α = 0.02; VI 13.5, 1; EI 80, 2; LTI 120, 1; эсвэл тогтмол хугацаа (DT).</p>" +
      "<p><b>Ажиллах гүйдэл:</b> I<sub>s</sub> ≥ K<sub>н</sub>·K<sub>өөр</sub>·I<sub>ач,max</sub>/K<sub>буц</sub> (1.2·1.5–2.5/0.95 — хөдөлгүүрийн өөрөө асах); мэдрэмж K<sub>s</sub> = I<sub>k,min</sub>(2ф, бүсийн төгсгөл)/I<sub>s</sub> ≥ 1.5 (үндсэн), ≥ 1.2 (нөөц).</p>" +
      "<p><b>Шатлал:</b> t<sub>дээд</sub> = t<sub>доод</sub> + Δt хамгийн их дамжих гүйдэлд, Δt = 0.3–0.4 с (таслуур 0.05–0.08 + инерц 0.03 + алдаа 0.1 + нөөц). <b>Агшин зуурын (50):</b> I<sub>≫</sub> ≥ 1.2–1.3·I<sub>k,max</sub> дараагийн шинд (давж хүрэхгүй) — шугамын ≈ 60–80 %-ийг хамгаална.</p>" +
      "<p><b>ГТ:</b> харьцаа, нарийвчлалын анги 5P10/5P20; I<sub>k</sub>/Iн &gt; ALF (ачаалалтай) үед ханана → реле дутуу хүрч удааширна.</p>" +
      "<p><b>Газардлага:</b> газардсан саармаг → 51N 10–40 % Iн; тусгаарлагдсан саармаг (6–10 кВ уурхайн сүлжээ): гэмтлийн гүйдэл = багтаамжийн I<sub>c</sub> = 3·ω·C₀·U<sub>ф</sub> ≈ U·L<sub>каб</sub>/10 А → CBCT-ээр мэдрэмтгий чиглэлт 67N (0.5–5 А), уурхайд ≤ 0.2 с (хүрэлцэх хүчдэлийн аюулгүй байдал); эсвэл 59N (3U₀) — сонгомол бус дохио. Эрүүл фидерүүдийн багтаамжийн гүйдэл эсрэг чиглэлтэй — чиглэлийн зарчим.</p>" +
      "<p><b>Дифференциал 87T:</b> I<sub>diff</sub> = |I₁ − I₂|, I<sub>bias</sub> = (|I₁| + |I₂|)/2, I<sub>diff</sub> &gt; I<sub>d0</sub> + налуу·I<sub>bias</sub> (20–40 %) үед таслана; 2-р гармоник &gt; 15 % → асаалтын гүйдлийн блок; ГТ-ийн харьцаа, бүлгийн нөхөлт. Хоёрдогч гүйдлээр турших: I<sub>s</sub> (±5 %), 2×, 5×, 10×I<sub>s</sub>-ийн хугацаа (±5–7.5 %). Агаарын шугамд АПВ (79), таслуурын татгалзлын нөөц (50BF).</p>",
    safety: "ГТ-ын хоёрдогч хэлхээг гүйдэлтэй үед хэзээ ч нээхгүй (өндөр хүчдэл үүснэ); реле турших үед таслах хэлхээг тусгаарлах (test block); хамгаалалтыг ашиглалтаас гаргах бол зөвшөөрөл, тэмдэглэл; тохируулгын өөрчлөлтийг бүртгэх.",
    steps: ["Сүлжээний схем, ачаалал, богино залгааны гүйдлийг судална", "Хамгийн алслагдсан релейгээс эхлэн ажиллах гүйдэл, муруйн төрөл, TMS-ийг сонгоно", "Дээд шатны релейг шатлалын зөрүүтэй тохируулна", "Хугацаа–гүйдлийн муруйг log–log график дээр зурж уялдааг шалгана", "Релейг хоёрдогч гүйдлээр туршиж хугацааг хэмжинэ", "Янз бүрийн цэгт гэмтэл оруулж сонгомол таслалтыг баталгаажуулна"],
    params: [
      { k: "net", n: "Сүлжээ", opts: [["3r", "ГПП 35/6 кВ → фидер → хуваарилах цэг → экскаваторын фидер (3 реле)"], ["87", "+ трансформаторын 87T"]], v: "3r" },
      { k: "Ik", n: "6 кВ шины БЗ-ны гүйдэл", u: "кА", min: 4, max: 20, step: 0.5, v: 8.5 },
      { k: "LA", n: "ВЛ-А (ГПП → хуваарилах цэг)", u: "км", min: 0.5, max: 6, step: 0.1, v: 2.5 },
      { k: "LB", n: "ВЛ-Б (→ ЯКНО)", u: "км", min: 0.2, max: 4, step: 0.1, v: 1.2 },
      { k: "Il", n: "Экскаваторын фидерийн ачаалал", u: "А", min: 40, max: 200, step: 5, v: 90 },
      { k: "sel", n: "Тохируулах реле", opts: [["0", NM[0]], ["1", NM[1]], ["2", NM[2]]], v: "0" },
      { k: "ct", n: "ГТ-ийн харьцаа", opts: CTS.map((c) => [String(c), c + "/5"]), v: "150" },
      { k: "Is", n: "I_s (анхдагч)", u: "А", min: 20, max: 1500, step: 5, v: 150 },
      { k: "curve", n: "Муруй", opts: Object.entries(CURVE).map(([k, v]) => [k, v.n]), v: "SI" },
      { k: "tms", n: "TMS", min: 0.05, max: 1, step: 0.01, v: 0.1 },
      { k: "inst", n: "I≫ (× I_s, 0 = OFF)", min: 0, max: 20, step: 0.5, v: 8 },
      { k: "floc", n: "Гэмтлийн байрлал", opts: [["F1", "F1 — хөдөлгүүрийн оролт"], ["F2", "F2 — ЯКНО"], ["F3", "F3 — хуваарилах цэг"], ["bus", "ГПП-ийн шин"]], v: "F1" },
      { k: "ftype", n: "Гэмтлийн төрөл", opts: [["3ph", "3 фазын"], ["2ph", "2 фазын"], ["E", "Нэг фазын газардлага"]], v: "3ph" },
      { k: "neu", n: "Саармаг", opts: [["iso", "Тусгаарлагдсан"], ["res", "Резистороор газардсан"]], v: "iso" },
      { k: "efs", n: "67N тохируулга I₀", u: "А", min: 0.5, max: 5, step: 0.1, v: 1.0 },
      { k: "ctsat", n: "ГТ ханалт (ачаалал их)", bool: true, v: false },
      { k: "r1fail", n: "R1 гэмтэлтэй (нөөцийг шалгах)", bool: true, v: false },
    ],
    actions: [{ k: "plot", n: "Муруй зурах, уялдаа шалгах", icon: "board", pri: true }, { k: "inj", n: "Хоёрдогч гүйдлээр турших", icon: "timer" }, { k: "fault", n: "Гэмтэл оруулах", icon: "zap" }, { k: "hint", n: "Автомат зөвлөмж", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "lg I  (I — анхдагч гүйдэл, А)", y: "t, с", type: "line", logy: true, yr: [0.01, 100], series: [{ n: "R1", c: "#16a34a" }, { n: "R2", c: "#2563eb" }, { n: "R3", c: "#e11d48" }, { n: "Тест/таслалт", c: "#0f172a", type: "scatter" }] },
    cols: ["Реле", "CT", "I_s, А", "Муруй", "TMS", "I≫, А", "t (I_k өөрийн бүс), с", "t (дараагийн бүс), с", "Шатлал, с", "K_s"],
    view: { pos: [-0.5, 6.6, 15.4], target: [-0.5, 1.9, -1.0] },
    reset() {
      RS[0] = { ct: 150, Is: 150, curve: "SI", tms: 0.1, inst: 8 }; RS[1] = { ct: 300, Is: 300, curve: "SI", tms: 0.1, inst: 0 }; RS[2] = { ct: 400, Is: 480, curve: "SI", tms: 0.1, inst: 0 };
      sel = +X.p.sel || 0; tested = []; clearFault(); loadSel(); X.plotClear(); curvesPlot(); X.result(null); leads.forEach((l) => (l.visible = false)); dirty = true;
    },
    onParam(k, v) {
      if (k === "sel") { sel = +v; loadSel(); leads.forEach((l) => (l.visible = false)); return; }
      if (["ct", "Is", "curve", "tms", "inst"].includes(k)) { RS[sel][k] = k === "curve" ? v : +v; if (k === "ct") RS[sel].ct = +v; }
      if (F && k !== "floc" && k !== "ftype") clearFault();
      if (k === "floc" || k === "ftype") { if (F) clearFault(); }
      curvesPlot(); dirty = true;
    },
    onAction(k) {
      if (k === "plot") { curvesPlot(); rowsGrade(); }
      else if (k === "inj") inject();
      else if (k === "fault") applyFault();
      else if (k === "hint") autoGrade();
      else if (k === "rec") { const G = grade(); X.row(["Дүн", "—", "—", "—", "—", "—", F ? `таслав: ${trip.map((t, i) => t >= 0 ? "Q" + (i + 1) + " " + nf(t, 2) : "").filter(Boolean).join(", ") || "—"}` : "—", "—", G.out.map((g) => g.margin != null ? nf(g.margin, 2) : "").filter(Boolean).join(" / "), G.out.map((g) => nf(g.Ks, 1)).join(" / ")]); }
    },
    tick(dt) {
      if (F) {
        const spd = 0.25; tSim += dt * spd;
        if (!F.ef && X.p.net !== "87") {
          const live = !F.p.seen.some((r) => open[r]) && F.p.seen.length;
          for (const r of F.p.seen) {
            if (open[r] || trip[r] >= 0) continue;
            if (!live) { prog[r] = 0; continue; }
            const t = tOp(r, seen(r, F.I * 1000)); if (Number.isFinite(t)) prog[r] += dt * spd / t;
            if (prog[r] >= 1 && !(r === 0 && X.p.r1fail)) { trip[r] = tSim + TB; }
          }
          for (let r = 0; r < 3; r++) if (trip[r] >= 0 && !open[r] && tSim >= trip[r]) { open[r] = true; F.phOpen = true; X.note(`Q${r + 1} таслав: t = ${nf(trip[r], 3)} с`, r !== F.p.seen[0]); X.plot(3, lg(F.I * 1000), trip[r]); dirty = true;
            X.result(`<b>${F.p.n}</b>: I<sub>k</sub> = ${nf(F.I, 2)} кА. Q${r + 1} ${nf(trip[r], 3)} с-д таслав${r === F.p.seen[0] ? " — <b>сонгомол</b>." : ` — ${r === F.p.seen[0] + 1 && X.p.r1fail ? "нөөц хамгаалалт (R1 татгалзсан)" : "<b>сонгомол бус!</b> Ойрын реле эхэлж таслах ёстой"}.`} I²t = ${nf((F.I * 1000) ** 2 * trip[r] / 1e6, 1)}·10⁶ А²с; КГЭ 35 мм²-ийн тэсвэр (k·S)² = ${nf((141 * 35) ** 2 / 1e6, 1)}·10⁶ А²с ${((F.I * 1000) ** 2 * trip[r]) <= (141 * 35) ** 2 ? "✓" : "✗"}`); }
          if (!F.p.seen.length && tSim > 1.0 && !F.busNote) { F.busNote = true; X.result("<b>Шины гэмтэл:</b> фидерийн R1–R3 харахгүй — ГПП-ийн оролтын (трансформаторын) хамгаалалт ~1.0 с-д таслах ёстой; шины дифференциал/логик блокировкоор хурдасгана."); }
        }
        if (F.ef && efR && !F.efDone && tSim > 0.05) { F.efDone = true; const e = efR;
          X.result(`<b>Нэг фазын газардлага</b> (${X.p.neu === "iso" ? "тусгаарлагдсан саармаг" : "резистортой"}): гэмтлийн гүйдэл ${nf(F.I, 2)} А — фазын 51/50 <b>харахгүй</b> (I_s = ${RS[0].Is} А). 67N (CBCT) хэмжих I₀ = ${nf(e.seenI, 2)} А ${e.seenI >= +X.p.efs ? "≥" : "<"} ${X.p.efs} А → ${e.seenI >= +X.p.efs ? `R${e.trips[0]?.r + 1} ${nf(e.trips[0]?.t ?? 0, 2)} с-д таслана ✓` : "<b>ажиллахгүй — мэдрэмж хүрэлцэхгүй</b>"}. Эрүүл фидерийн I₀ = ${nf(e.healthy, 2)} А эсрэг чиглэлтэй — чиглэлгүй 51N байсан бол ${e.nondir ? "<b>хуурамчаар таслах</b>" : "ажиллахгүй"}.`);
          if (e.seenI >= +X.p.efs && e.trips[0]) { trip[e.trips[0].r] = e.trips[0].t; } }
        if (F.ef || X.p.net === "87") for (let r = 0; r < 3; r++) if (trip[r] >= 0 && !open[r] && tSim >= trip[r]) { open[r] = true; dirty = true; }
        if (X.p.net === "87" && diffR && !F.dDone) { F.dDone = true; const d = diffR; X.result(`<b>87T — ${d.nm}:</b> I<sub>diff</sub> = ${nf(d.Id, 0)} А, I<sub>bias</sub> = ${nf(d.Ib, 0)} А, босго ${nf(d.thr, 0)} А${d.h2 ? `, 2-р гармоник ${nf(d.h2 * 100, 0)} %` : ""} → ${d.trip87 ? "<b>ТАСЛАНА</b>" : d.blk ? "блоклогдов (inrush)" : "таслахгүй (тогтвортой)"}.`); if (d.trip87) { trip[0] = 0.03; } }
      }
      // 3D
      const live = F && !F.ef && !F.p.seen.some((r) => open[r]);
      const upTo = F ? ({ bus: 0.1, F3: 0.46, F2: 0.72, F1: 1 }[X.p.floc] ?? 1) : 1;
      fl.set(!!F && (live || F.ef), F && !F.ef ? 2.2 : 0.5, upTo); fl.tick(dt);
      flash.visible = !!F && live && Math.sin(tSim * 90) > -0.3; if (F) flash.position.set(...FP[X.p.floc]);
      cub.forEach((cb, i) => { cb.flagG.rotation.x = lerp(cb.flagG.rotation.x, open[i] ? -Math.PI / 2 : 0, Math.min(1, dt * 10)); const on = open[i]; if (cb._o !== on) { cb._o = on; cb.fl.material = on ? cb.fm.off : cb.fm.on; } cb.lt.set(trip[i] >= 0 && tSim >= trip[i] - TB); cb.lo.set(!open[i]); if (F && !F.ef && live && F.p.seen.includes(i)) cb.lp.set(true); else if (!F) {} });
      lever.rotation.z = F ? -0.9 : 0;
      tLbl.forEach((l, i) => setL(l, trip[i] >= 0 && open[i] ? `Q${i + 1}: ${nf(trip[i], 2)} с` : `R${i + 1}`));
      setL(lblF, F ? `${X.p.floc} · ${F.ef ? nf(F.I, 1) + " А" : nf(F.I, 2) + " кА"}` : "Гэмтэлгүй");
      if (gT(dt) && (dirty || F)) { dirty = false; drawWall(); drawRelays(); ts.scr.set([`R${sel + 1}: I_s ${RS[sel].Is} А`, `${RS[sel].curve} TMS ${RS[sel].tms.toFixed(2)}`]); }
    },
    read() {
      const G = grade(), f = F || faultI(), N = G.N, r = [];
      r.push(["Гэмтлийн гүйдэл", f.ef ? `${nf(f.I, 2)} А (газардлага)` : `${nf(f.I, 2)} кА (${X.p.ftype === "2ph" ? "2ф" : "3ф"})`]);
      if (!f.ef) for (let i = 0; i < 3; i++) { const sn = f.p.seen.includes(i), M = sn ? seen(i, f.I * 1000) / RS[i].Is : 0, t = sn ? tOp(i, seen(i, f.I * 1000)) : Infinity; r.push([`R${i + 1}: I/I_s, t`, sn ? `${nf(M, 2)}× · ${Number.isFinite(t) ? nf(t, 3) + " с" : "ажиллахгүй"}` : "харахгүй"]); }
      r.push(["Таслагдсан", trip.some((t) => t >= 0) ? trip.map((t, i) => t >= 0 ? `Q${i + 1} ${nf(t, 2)} с` : "").filter(Boolean).join(", ") : "—"]);
      r.push(["Шатлал R2–R1 / R3–R2", G.out.slice(1).map((g) => nf(g.margin, 2)).join(" / "), "с"], ["K_s (R1/R2/R3)", G.out.map((g) => nf(g.Ks, 2)).join(" / ")], ["K_s нөөц (R2→F1)", nf(G.out[1].Kb, 2)]);
      const tc = Math.min(...trip.filter((t) => t >= 0), Infinity); r.push(["I²t / КГЭ тэсвэр", Number.isFinite(tc) && !f.ef ? `${nf((f.I * 1000) ** 2 * tc / 1e6, 1)} / ${nf((141 * 35) ** 2 / 1e6, 1)} ·10⁶ А²с` : "—"]);
      r.push(["I_c сүлжээ", nf(N.IcTot, 2), "А"], ["Анхааруулга", G.warn.length ? G.warn[0] + (G.warn.length > 1 ? ` (+${G.warn.length - 1})` : "") : "уялдаа хэвийн"]);
      if (diffR && X.p.net === "87") r.push(["87T I_diff / босго", `${nf(diffR.Id, 0)} / ${nf(diffR.thr, 0)} А`]);
      if (tested.length) { const q = tested[tested.length - 1]; r.push(["Сүүлийн тест", `${nf(q.I, 0)} А → ${nf(q.t, 3)} с`]); }
      return r;
    },
    busy: () => !!F,
    snap: () => ({ RS: RS.map((s) => Object.assign({}, s)), tested, F: !!F }),
    load(s) {
      if (!s) return; if (Array.isArray(s.RS)) s.RS.forEach((q, i) => { if (RS[i] && q) RS[i] = { ct: +q.ct || 150, Is: +q.Is || 100, curve: CURVE[q.curve] ? q.curve : "SI", tms: +q.tms || 0.1, inst: +q.inst || 0 }; });
      tested = Array.isArray(s.tested) ? s.tested.map((q) => ({ I: +q.I || 0, t: +q.t || 0 })) : []; if (s.F && !F) applyFault(); else if (!s.F && F) clearFault(); curvesPlot(); dirty = true;
    },
  };
  shadow(src.g); shadow(mot.g);
  return I;
};

/* ======================= earth — газардуулга, цахилгаан аюулгүй байдал ======================= */
ME.earth = (X) => {
  const SOIL = { loam: { n: "Чийгтэй шавранцар (ρ ≈ 80 Ом·м)", r: 80, c: "#7a5c3e" }, sand: { n: "Элс (ρ ≈ 500 Ом·м)", r: 500, c: "#c9a96b" }, grav: { n: "Хайрга (ρ ≈ 1500 Ом·м)", r: 1500, c: "#9c8d78" }, rock: { n: "Хадархаг (ρ ≈ 3000 Ом·м)", r: 3000, c: "#6b6560" } };
  const NETS = { it660: { n: "IT 660 В (далд уурхай)", U: 660, norm: 2, dry: 25 }, it6k: { n: "IT 6 кВ (ил уурхай)", U: 6000, norm: 4, dry: 50 }, tns: { n: "TN-S 0.4 кВ (харьцуулах)", U: 400, norm: 4, dry: 50 } };
  const EXM = { d: "1Ex d I Mb", ia: "Ex ia I Ma", e: "Ex e IIC T4 Gb", rv: "РВ-3В (хуучин ГОСТ)" };
  const R = rng(2207), WEN = [1, 2, 4, 8, 16, 32];
  let wenI = 0, wen = [], fop = [], faultOn = false, touch = false, relay = { st: "ok", t: 0, Rm: 0 }, pilotTrip = false, testT = -1, tTouch = 0, dirty = true, measT = -1, gT = gate(5);
  const soil = () => SOIL[X.p.soil] || SOIL.loam, nw = () => NETS[X.p.net] || NETS.it660;
  // хоёр давхаргат хөрс: өвөл дээд 3 м хөлдсөн (ρ×30); зун дээд 1.5 м арай хуурай (ρ×1.5)
  const layers = () => { const r = soil().r; return X.p.season === "win" ? { r1: 30 * r, r2: r, h: 3 } : { r1: 1.5 * r, r2: r, h: 1.5 }; };
  function rhoWenner(a) { const { r1, r2, h } = layers(), K = (r2 - r1) / (r2 + r1); let s = 0; for (let n = 1; n <= 80; n++) { const q = 2 * n * h / a; s += K ** n * (1 / Math.sqrt(1 + q * q) - 1 / Math.sqrt(4 + q * q)); } return r1 * (1 + 4 * s); }
  function rodR(L = +X.p.rodL) { const { r1, r2, h } = layers(), re = L <= h ? r1 : L / (h / r1 + (L - h) / r2); return { R1: re / (TAU * L) * (Math.log(4 * L / 0.016) - 1), re }; }
  function arrayR(n = +X.p.nR, s = +X.p.sp, L = +X.p.rodL) { const { R1, re } = rodR(L); let S = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S += i === j ? R1 : re / (TAU * Math.max(s * Math.abs(i - j), 0.5 * L)); const Rn = S / (n * n); return { Rn, R1, re, eta: R1 / (n * Rn) }; }
  // потенциалын электродын байрлал x (м) дахь хэмжсэн R (хагас бөмбөлөг талбарын суперпозиц)
  function Rmeas(xp, D = +X.p.D) {
    const n = +X.p.nR, s = +X.p.sp, A = arrayR(), rf = A.re; let m = 0, mc = 0;
    for (let i = 0; i < n; i++) { const xi = (i - (n - 1) / 2) * s; m += 1 / Math.max(0.6, Math.abs(xp - xi)); mc += 1 / Math.max(0.6, Math.abs(D - xi)); }
    return Math.max(0, A.Rn - rf / TAU * (mc / n) - rf / TAU * (m / n) + rf / (TAU * Math.max(0.6, D - xp)));
  }
  // IT / TN сүлжээ: газардлагын гүйдэл, хүрэлцэх хүчдэл, биеийн гүйдэл
  function itCalc(Rf = +X.p.Rf, Re = +X.p.Re) {
    const N = nw(), Uph = N.U / SQ3, Rb = 1000 + 500;
    if (X.p.net === "tns") { const Zl = 0.25 + Rf, If = Uph / Zl, Ut = If * 0.125, tcl = If > 10 * 63 ? 0.02 : If > 5 * 63 ? 0.1 : 5; return { If, Ut, Ib: Ut / Rb * 1000, tcl, Rm: Infinity, Idir: Uph / Rb * 1000, Ic: 0 }; }
    const Y = C(1 / (+X.p.Rins * 1e3), 3 * W50 * +X.p.C * 1e-6), Zn = cdiv(C(1, 0), Y), If = Uph / cabs(cadd(C(Rf + Re, 0), Zn)), Ut = If * Re, Ib = Ut / Rb * 1000;
    const Idir = Uph / cabs(cadd(C(Rb, 0), Zn)) * 1000; // фазад шууд хүрэлцэх
    const Rm = faultOn ? 1 / (1 / (+X.p.Rins * 1e3) + 1 / (Rf + Re)) / 1e3 : +X.p.Rins;
    return { If, Ut, Ib, Idir, Rm, Ic: 3 * W50 * +X.p.C * 1e-6 * Uph };
  }
  // IEC 60479-1 бүс (ойролцоо муруй b, c1)
  function zone(mA, t) { const ms = Math.max(10, t * 1000), b = ms <= 10 ? 200 : ms >= 2000 ? 10 : 200 * (ms / 10) ** (-0.565), c1 = ms <= 10 ? 500 : ms >= 3000 ? 40 : 500 * (ms / 10) ** (-0.443);
    return mA < 0.5 ? ["AC-1", "мэдрэгдэхгүй"] : mA < b ? ["AC-2", "мэдрэгдэнэ, хор хөнөөлгүй"] : mA < c1 ? ["AC-3", "булчин агшина, амьсгал саадтай"] : ["AC-4", "<b>зүрхний фибрилляцийн эрсдэл</b>"]; }
  const relayT = (Rm) => 0.06 + 0.06 * clamp(Rm / +X.p.thr, 0, 1);

  /* ---- 3D: гадна талбай (зүсэлт) ---- */
  const EX = -6.7, SC = 15, FZ = 0.9, GY = 1.2; // хэвтээ 1 нэгж = 15 м, босоо 1 нэгж = 10 м
  const soilM = own(X, soil().c, { r: 0.95 }), frzM = own(X, "#bfe3f2", { r: 0.4, op: 0.75 }), snowM = own(X, "#f8fafc", { r: 0.9 });
  const blk = X.box(7.4, GY, 2.6, soilM); X.add(blk, -3.65, 0, FZ - 1.3); X.tag(blk, "Хөрсний зүсэлт (хэвтээ 1:150, босоо 1:100)");
  const frz = X.box(7.42, 0.3, 0.02, frzM); X.add(frz, -3.65, GY - 0.3, FZ + 0.005); X.tag(frz, "Хөлдсөн давхарга (өвөл, ~3 м) — ρ 10–100 дахин их");
  const snow = X.box(7.4, 0.04, 2.6, snowM); X.add(snow, -3.65, GY, FZ - 1.3);
  const rods = []; for (let i = 0; i < 12; i++) { const r = X.cyl(0.025, 0.025, 1, "#b87333", { m: 0.85, r: 0.3, seg: 10 }); X.add(r, EX, 0, FZ + 0.03); r.visible = false; rods.push(r); }
  X.tag(rods[0], "Газардуулагч саваа (зэсжүүлсэн ган Ø16 мм)");
  const spikeP = X.cyl(0.02, 0.02, 0.5, "#16a34a", { seg: 8 }), spikeC = X.cyl(0.02, 0.02, 0.5, "#dc2626", { seg: 8 }); X.add(spikeP, 0, GY - 0.25, FZ + 0.03); X.add(spikeC, 0, GY - 0.25, FZ + 0.03);
  X.tag(spikeP, "Потенциалын электрод P (байрлал = x % D)"); X.tag(spikeC, "Гүйдлийн туслах электрод C (зай D)");
  const tst = X.device({ w: 1.0, h: 0.5, d: 0.7, color: "#f59e0b", screen: { w: 0.7, h: 0.22, y: 0.32, bg: "#0b1a12", px: 220 } }); X.add(tst.g, EX + 0.3, GY + 0.04, FZ + 0.6); X.tag(tst.g, "Газардуулгын эсэргүүцэл хэмжигч (3/4 туйлт, 128 Гц)");
  const wP = rod(X, 0.012, "#16a34a"), wC = rod(X, 0.012, "#dc2626"); X.g.add(wP, wC);
  [[-4.2, 1.6], [-2.6, 1.9]].forEach(([x, z], i) => { const reel = X.cyl(0.16, 0.16, 0.12, i ? "#dc2626" : "#16a34a", { seg: 18 }); reel.rotation.x = Math.PI / 2; X.add(reel, x, GY + 0.2, z); X.tag(reel, "Кабелийн ороомог"); });
  const arcs = []; const am = basic(X, { c: "#22d3ee", op: 0.6 });
  for (let i = 0; i < 4; i++) { const a = new T.Mesh(new T.TorusGeometry(0.25 + i * 0.22, 0.008, 4, 28, Math.PI), am); a.rotation.z = Math.PI; a.position.set(EX, GY, FZ + 0.02); X.g.add(a); arcs.push(a); }
  const lblE = X.label("", [EX, GY + 0.9, FZ]), lblP = X.label("P", [0, GY + 0.5, FZ]), lblC = X.label("C", [0, GY + 0.5, FZ]);
  /* ---- 3D: уурхайн хуваарилах байгууламж ---- */
  const floor = X.box(6.6, 0.05, 5.6, "#3f4650", { r: 0.8 }); X.add(floor, 4.2, 0, -0.6);
  const wl = X.box(6.6, 3.0, 0.1, "#9ca3af", { r: 0.9 }); X.add(wl, 4.2, 0, -3.4);
  const exb = new T.Group(); X.add(exb, 2.4, 0.05, -2.2); exb.add(X.rbox(1.6, 1.8, 1.0, 0.04, "#475569", { m: 0.4, r: 0.4 }));
  const flange = X.box(1.75, 1.95, 0.08, "#64748b", { m: 0.5 }); flange.position.set(0, -0.07, 0.52); exb.add(flange);
  const boltG = new T.CylinderGeometry(0.035, 0.035, 0.06, 8), boltM = X.mat("#d1d5db", { m: 0.85, r: 0.3 });
  for (let i = 0; i < 20; i++) { const t = i / 20, per = 2 * (1.6 + 1.8), d = t * per; let x, y; if (d < 1.6) { x = -0.8 + d; y = 1.82; } else if (d < 3.4) { x = 0.8; y = 1.82 - (d - 1.6); } else if (d < 5.0) { x = 0.8 - (d - 3.4); y = 0.02; } else { x = -0.8; y = 0.02 + (d - 5.0); }
    const b = new T.Mesh(boltG, boltM); b.rotation.x = Math.PI / 2; b.position.set(x, y, 0.58); exb.add(b); }
  const exPl = X.screen(0.9, 0.3, { px: 300, bg: "#facc15", fg: "#111827" }); exPl.mesh.position.set(0, 1.25, 0.6); exb.add(exPl.mesh);
  const gauge = X.box(0.5, 0.01, 0.08, "#e5e7eb", { m: 0.85 }); gauge.position.set(0.95, 0.9, 0.56); gauge.rotation.z = 0.4; exb.add(gauge);
  X.tag(exb, "Тэсрэлтээс хамгаалсан (Ex d) бүрхүүл — галд тэсвэртэй холбоосын завсар ≤ 0.5 мм, урт ≥ 25 мм; хүчдэлтэй үед нээхгүй");
  X.tag(gauge, "Завсар хэмжигч (щуп) — холбоосын завсрыг шалгана");
  const imd = X.device({ w: 1.0, h: 0.8, d: 0.4, color: "#e5e7eb", screen: { w: 0.7, h: 0.3, y: 0.55, bg: "#04110c", px: 240 } }); X.add(imd.g, 4.0, 1.2, -3.15); X.tag(imd.g, "Тусгаарлагын хяналт (IMD) ба алдагдлын реле (РУ-660 / АЗУР): ≤ 0.1–0.2 с таслана");
  const imdL = lamp(X, "#ef4444", 0.06), imdT = lamp(X, "#22c55e", 0.06); imdL.g.position.set(3.75, 1.35, -2.93); imdT.g.position.set(4.25, 1.35, -2.93); X.g.add(imdL.g, imdT.g);
  const PM = motorBody(X, 0.38, 0.9, "#0e7490"); X.add(PM.g, 5.8, 0.05, -0.4, Math.PI / 2); X.tag(PM.g, "Насосны хөдөлгүүр (их бие газардуулагдсан, R_e)");
  const pumpC = X.cyl(0.3, 0.3, 0.45, "#334155", { m: 0.4 }); pumpC.rotation.x = Math.PI / 2; X.add(pumpC, 5.8, 0.43, 0.65);
  const tcab = X.tube([[2.9, 0.4, -1.7], [3.4, 0.1, -1.0], [4.6, 0.08, -0.8], [5.5, 0.3, -0.9]], 0.05, "#111827", { seg: 40 }); X.g.add(tcab);
  X.tag(tcab, "Уян кабель: 3 хүчний + газардуулах + хяналтын (pilot) судал — тасралтгүй байдлыг хянана");
  const dm = dummy(X, 0.95); X.add(dm.g, 4.6, 0.05, 0.4, -0.5); X.tag(dm.g, "Туршилтын манекен (R_бие ≈ 1 кОм + гутал/шал 0.5 кОм)");
  const mam = X.screen(0.7, 0.26, { px: 220, bg: "#111827", fg: "#fde047" }); mam.mesh.position.set(4.0, 1.0, 1.25); X.g.add(mam.mesh); X.tag(mam.mesh, "Милиамперметр — биеэр гүйх гүйдэл");
  const spark = X.sphere(0.09, basic(X, { c: "#93c5fd", op: 0.9, add: true })); spark.position.set(5.5, 0.6, -0.4); spark.visible = false; X.g.add(spark);
  const lblR = X.label("", [4.0, 2.2, -3.0]), lblB = X.label("", [4.6, 2.0, 0.4]);

  function place() {
    const n = +X.p.nR, s = +X.p.sp, L = +X.p.rodL, win = X.p.season === "win";
    rods.forEach((r, i) => { r.visible = i < n; if (i < n) { r.position.set(EX + (i - (n - 1) / 2) * s / SC, GY - L / 10, FZ + 0.03); r.scale.set(1, L / 10 + 0.08, 1); } });
    frz.visible = snow.visible = win; soilM.color.copy(X.col(soil().c));
    const xP = EX + (+X.p.D * +X.p.Pp / 100) / SC, xC = EX + +X.p.D / SC; spikeP.position.x = xP; spikeC.position.x = xC;
    seg(wP, EX + 0.6, GY + 0.25, FZ + 0.6, xP, GY + 0.22, FZ + 0.03); seg(wC, EX + 0.6, GY + 0.22, FZ + 0.62, xC, GY + 0.22, FZ + 0.03);
    labs(xP, xC);
    lblP.set(`P ${X.p.Pp} %`); lblC.set(`C ${X.p.D} м`);
    exPl.set([EXM[X.p.ex] || EXM.d]);
  }
  function setChart() {
    const v = X.p.gv;
    if (v === "touch") { X.chartCfg({ x: "R_e, Ом", y: "U_хүр, В · I_бие, мА", type: "line", logy: false, series: [{ n: "U_хүр", c: "#e11d48" }, { n: "I_бие", c: "#2563eb" }], lines: [{ y: nw().dry === 25 ? 25 : 50, n: (nw().dry) + " В", c: "#f59e0b" }, { y: 30, n: "30 мА", c: "#7c3aed" }], xr: [0.5, 50], yr: undefined });
      const a = [], b = []; for (let i = 0; i <= 40; i++) { const Re = 0.5 + i / 40 * 49.5, c = itCalc(+X.p.Rf, Re); a.push([Re, c.Ut]); b.push([Re, c.Ib]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (v === "rods") { X.chartCfg({ x: "Савааны тоо n", y: "R, Ом", type: "both", logy: false, series: [{ n: X.p.season === "win" ? "Өвөл" : "Зун", c: "#2563eb" }, { n: X.p.season === "win" ? "Зун" : "Өвөл", c: "#94a3b8" }], lines: [{ y: nw().norm, n: `норм ≤ ${nw().norm} Ом`, c: "#e11d48" }], xr: [1, 12], yr: undefined });
      const a = [], b = [], sv = X.p.season; for (let n = 1; n <= 12; n++) a.push([n, arrayR(n).Rn]); X.p.season = sv === "win" ? "sum" : "win"; for (let n = 1; n <= 12; n++) b.push([n, arrayR(n).Rn]); X.p.season = sv; X.plotSet(0, a); X.plotSet(1, b); }
    else { X.chartCfg({ x: "P электродын байрлал, % D", y: "Хэмжсэн R, Ом", type: "line", logy: false, series: [{ n: "Онолын муруй", c: "#94a3b8" }, { n: "Хэмжилт", c: "#2563eb", type: "scatter" }], lines: [{ x: 62, n: "62 %", c: "#e11d48" }, { y: +arrayR().Rn.toFixed(3), n: "Жинхэнэ R", c: "#16a34a" }], xr: [0, 100], yr: undefined });
      const a = []; for (let p = 2; p <= 98; p += 2) a.push([p, Rmeas(+X.p.D * p / 100)]); X.plotSet(0, a); X.plotSet(1, fop.map((q) => [q.p, q.R])); }
  }
  function wenner() {
    const a = WEN[wenI % WEN.length]; wenI++; const ra = rhoWenner(a), Rr = ra / (TAU * a) * (1 + R.g() * 0.01), rho = TAU * a * Rr; wen.push({ a, R: Rr, rho });
    X.row(["Веннер", a, nf(Rr, 3), nf(rho, 0), "—", "—", "—", X.p.season === "win" ? "өвөл" : "зун"]); X.step(0); measT = 0;
    X.note(`a = ${a} м: R = ${nf(Rr, 3)} Ом → ρ = 2π·a·R = ${nf(rho, 0)} Ом·м (≈ ${a} м гүн хүртэлх дундаж)`); dirty = true;
  }
  function measure() {
    const D = +X.p.D, ext = (+X.p.nR - 1) * +X.p.sp, base = +X.p.Pp;
    [base - 10, base, base + 10].forEach((p) => { if (p < 5 || p > 95) return; const Rm = Rmeas(D * p / 100) * (1 + R.g() * 0.008); fop.push({ p, R: Rm }); X.row(["3 туйлт", `${D} (P ${p} %)`, nf(Rm, 3), "—", "—", "—", "—", p === base ? "үндсэн" : "тогтвор шалгах"]); });
    const r = fop.slice(-3).map((q) => q.R), dev = r.length === 3 ? Math.max(Math.abs(r[0] - r[1]), Math.abs(r[2] - r[1])) / Math.max(1e-6, r[1]) * 100 : 0;
    X.note(dev < 5 ? `Тогтвортой муж: ±10 %-д ${nf(dev, 1)} % зөрүү — хэмжилт хүчинтэй` : `Тогтвортой муж алга (${nf(dev, 0)} %): D ≥ 5–10 × электродын хэмжээ (${nf(Math.max(ext, +X.p.rodL), 0)} м) болгож өсгөнө`, dev >= 5);
    if (X.p.season === "win" && layers().r1 > 5000) X.note("Анхаар: хөлдсөн хөрсөнд туслах электродын эсэргүүцэл их — электрод орчимд ус асгаж, гүн суулгана", true);
    X.step(1); measT = 0; setChart(); dirty = true;
  }
  function addRod() {
    if (+X.p.nR < 12) X.setParam("nR", +X.p.nR + 1); place(); const A = arrayR();
    X.note(`n = ${X.p.nR}: R = ${nf(A.Rn, 2)} Ом (η_аш = ${nf(A.eta, 2)})${A.Rn <= nw().norm ? " ✓ норм хангав" : ""}`); X.step(2); setChart(); dirty = true;
  }

  const I = {
    title: "Уурхайн цахилгаан тоног төхөөрөмж: газардуулгын эсэргүүцлийн хэмжилт, хүрэлцэх ба алхмын хүчдэл, тусгаарлагдсан саармагтай (IT) сүлжээний алдагдлын хамгаалалт, тэсрэлтээс хамгаалсан гүйцэтгэл",
    goal: "Хөрсний хувийн эсэргүүцлийг <b>Веннерийн 4 электродын аргаар</b>, газардуулагчийн эсэргүүцлийг <b>3 туйлт потенциал уналтын (62 %) аргаар</b> хэмжиж нормтой харьцуулах; хөлдсөн хөрсний нөлөө, электродын тоо/гүнээр шаардлагатай газардуулгыг зохиох; IT сүлжээний <b>нэг фазын газардлагын гүйдэл, хүрэлцэх хүчдэл</b>, хүний биеэр гүйх гүйдлийг тооцоолж тусгаарлагын хяналт, алдагдлын реле (РУ, АЗУР)-ийн ажиллагааг турших; уян кабелийн газардуулах судлын тасралтгүй байдлын хяналт, Ex тэмдэглэгээг тайлах.",
    kit: ["Газардуулгын эсэргүүцэл хэмжигч (3/4 туйлт, М416/Fluke 1625 төрлийн)", "Туслах электрод 4 ш, кабелийн ороомог, туузан метр", "Газардуулагч саваа/зурвас", "Тусгаарлагын хяналтын төхөөрөмж (IMD), алдагдлын реле, туршилтын эсэргүүцлийн магазин", "Мегаомметр", "Хүний биеийн загвар эсэргүүцэл (1 кОм), милиамперметр", "Тэсрэлтээс хамгаалсан (Ex d) бүрхүүлийн загвар, завсар хэмжигч"],
    theory: "<p><b>Веннер:</b> ρ = 2π·a·R (a — электродын зай; хамрах гүн ≈ a). Хөрсний ρ (Ом·м): чийгтэй шавар 20–60, шавранцар 50–150, элс 200–1000, хайрга 500–3000, хад &gt; 1000; хөлдсөн хөрс 10–100 дахин их (улирлын коэффициент 1.5–7) → хөлдөлтийн гүнээс доош гүн электрод, химийн боловсруулалт. Хоёр давхаргад ρ<sub>a</sub>(a) = ρ₁·[1 + 4Σ K<sup>n</sup>(1/√(1 + (2nh/a)²) − 1/√(4 + (2nh/a)²))], K = (ρ₂ − ρ₁)/(ρ₂ + ρ₁).</p>" +
      "<p><b>Саваа:</b> R = (ρ/(2π·L))·(ln(4L/d) − 1); зурвас R = (ρ/(2π·L))·ln(2L²/(b·h)); n зэрэгцээ саваа R<sub>n</sub> = R₁/(n·η<sub>аш</sub>) (η 0.5–0.9 — зай, уртаас). <b>Потенциал уналт:</b> C электродыг D ≥ 5–10 × электродын диагональ зайд, P-г 0.62·D-д → жинхэнэ R (52/62/72 %-ийн тогтвор шалгалт).</p>" +
      "<p><b>Норм:</b> НХ байгууламж ≤ 4 Ом; ил уурхайн газардуулгын сүлжээ аль ч цэгт ≤ 4 Ом (далд уурхайд ≤ 2 Ом, орон нутгийн электрод ≤ 10 Ом) — мөрдөж буй дүрмээр шалгана. Хүрэлцэх хүчдэл U<sub>t</sub> = I<sub>e</sub>·R<sub>e</sub> ≤ 50 В AC (хуурай), 25 В (чийглэг/далд); алхмын хүчдэл U<sub>s</sub> = (ρ·I/(2π))·(1/x − 1/(x + 0.8)).</p>" +
      "<p><b>Бие:</b> I<sub>b</sub> = U<sub>t</sub>/(R<sub>бие</sub> ≈ 1000 Ом + гутал/хөрс); IEC 60479: мэдрэгдэх 0.5 мА, тавьж чадах 10 мА, зүрхний фибрилляци &gt; 30–50 мА (хугацаанаас хамаарна); RCD 30 мА.</p>" +
      "<p><b>IT (тусгаарлагдсан) сүлжээ:</b> эхний газардлагын гүйдэл тусгаарлага R<sub>ins</sub> ба багтаамжаар хязгаарлагдана: I<sub>c</sub> = 3·ω·C·U<sub>ф</sub>; I<sub>f</sub> = U<sub>ф</sub>/|R<sub>f</sub> + R<sub>e</sub> + 1/(1/R<sub>ins</sub> + j3ωC)|. Алдагдлын реле R<sub>ins</sub> &lt; 30 кОм (660 В: 30; 1140 В: 60 кОм) үед ≤ 0.1–0.2 с-д таслана; IMD дохио; өөрийгөө шалгах. Уян кабелийн газардуулах судлын тасралтгүй байдлыг хяналтын (pilot) судлаар хянана (тасрах/богиносоход таслана).</p>" +
      "<p><b>Ex тэмдэглэгээ:</b> Ex d I Mb (галд тэсвэртэй, уурхай) / Ex e, Ex ia; РВ, РП, РО түвшин; галд тэсвэртэй холбоосын завсар ≤ 0.2–0.5 мм, урт ≥ 12.5–25 мм (метаны MESG 1.14 мм); T-анги; IP54+.</p>",
    safety: "Хэмжилтийн үед туслах электродын хооронд хүчдэлтэй — хүн, мал холдуулах; аянгатай үед хэмжихгүй; газардуулгыг салгаж хэмжихдээ тоноглолыг хүчдэлгүй болгох; Ex бүрхүүлийг хүчдэлтэй үед нээхгүй; диэлектрик бээлий.",
    steps: ["Веннерийн аргаар хөрсний ρ-г 2–3 зайд хэмжинэ", "Газардуулагчийн R-ийг 3 туйлт аргаар хэмжиж потенциалын электродыг шилжүүлэн тогтвортой мужийг шалгана", "Нормтой харьцуулж шаардлагатай саваа, гүнийг тооцоолно", "IT сүлжээнд газардлага үүсгэж гүйдэл, хүрэлцэх хүчдэлийг хэмжинэ", "Тусгаарлагын эсэргүүцлийг бууруулж алдагдлын реле ажиллах босго, хугацааг туршина", "Кабелийн газардуулах судлыг тасалж хяналтын хамгаалалтыг шалгана"],
    params: [
      { k: "soil", n: "Хөрс", opts: Object.entries(SOIL).map(([k, v]) => [k, v.n]), v: "loam" },
      { k: "season", n: "Улирал", opts: [["sum", "Зун"], ["win", "Өвөл (хөлдөлтийн гүн 3 м)"]], v: "sum" },
      { k: "rodL", n: "Савааны урт L", u: "м", min: 1.5, max: 12, step: 0.5, v: 3 },
      { k: "nR", n: "Савааны тоо n", min: 1, max: 12, step: 1, v: 1 },
      { k: "sp", n: "Савааны хоорондын зай", u: "м", min: 2, max: 12, step: 0.5, v: 6 },
      { k: "D", n: "Гүйдлийн электродын зай D", u: "м", min: 10, max: 100, step: 1, v: 40 },
      { k: "Pp", n: "P электродын байрлал", u: "% D", min: 20, max: 90, step: 1, v: 62 },
      { k: "net", n: "Сүлжээ", opts: Object.entries(NETS).map(([k, v]) => [k, v.n]), v: "it660" },
      { k: "C", n: "Сүлжээний багтаамж", u: "мкФ/фаз", min: 0.05, max: 2, step: 0.05, v: 0.5 },
      { k: "Rins", n: "Тусгаарлагын эсэргүүцэл R_ins", u: "кОм", min: 1, max: 1000, step: 1, v: 500 },
      { k: "Rf", n: "Гэмтлийн эсэргүүцэл R_f", u: "Ом", min: 0, max: 2000, step: 10, v: 0 },
      { k: "Re", n: "Их биеийн газардуулга R_e", u: "Ом", min: 0.5, max: 50, step: 0.5, v: 4 },
      { k: "thr", n: "Алдагдлын релейн босго", u: "кОм", min: 10, max: 100, step: 1, v: 30 },
      { k: "pilot", n: "Хяналтын судал", opts: [["none", "Хэвийн"], ["open", "Тасарсан"], ["short", "Богиносгосон"]], v: "none" },
      { k: "ex", n: "Ex тэмдэглэгээ (тайлах)", opts: Object.entries(EXM).map(([k, v]) => [k, v]), v: "d" },
      { k: "gv", n: "График", opts: [["fop", "R = f(P байрлал)"], ["touch", "U_хүр, I_бие = f(R_e)"], ["rods", "R = f(савааны тоо)"]], v: "fop" },
    ],
    actions: [{ k: "wen", n: "Хөрс хэмжих (Веннер)", icon: "search", pri: true }, { k: "meas", n: "Электрод хэмжих (P ±10 %)", icon: "rec" }, { k: "rod", n: "Саваа нэмэх", icon: "plus" }, { k: "flt", n: "Газардлага үүсгэх", icon: "zap" }, { k: "touch", n: "Их биед хүрэх (манекен)", icon: "eye" }, { k: "test", n: "Реле турших (TEST)", icon: "check" }, { k: "pil", n: "Хяналтын судал таслах", icon: "x" }, { k: "rec", n: "Бүртгэх", icon: "board" }],
    chart: { x: "P электродын байрлал, % D", y: "Хэмжсэн R, Ом", type: "line", series: [{ n: "Онолын муруй", c: "#94a3b8" }, { n: "Хэмжилт", c: "#2563eb", type: "scatter" }] },
    cols: ["Хэмжилт", "a / D, м", "R, Ом", "ρ, Ом·м", "I газардлага, А", "U хүрэлцэх, В", "I бие, мА", "Хамгаалалт"],
    view: { pos: [-0.5, 8.4, 16.6], target: [-0.4, 0.9, -0.6] },
    reset() { wenI = 0; wen = []; fop = []; faultOn = false; touch = false; relay = { st: "ok", t: 0, Rm: +X.p.Rins }; pilotTrip = false; testT = -1; tTouch = 0; X.act("flt", { on: false }); X.act("touch", { on: false }); X.result(null); X.plotClear(); place(); setChart(); dirty = true; },
    onParam(k, v) {
      if (["soil", "season", "rodL", "nR", "sp", "D", "Pp", "ex"].includes(k)) place();
      if (k === "soil" || k === "season") { fop = []; }
      if (k === "pilot") { pilotTrip = v !== "none"; if (pilotTrip) X.note(`Хяналтын судал ${v === "open" ? "тасарсан" : "богиносгосон"} → хяналтын блок кабелийг таслав`, true); }
      if (k === "Rins" && relay.st === "trip" && +v > +X.p.thr * 1.1 && !faultOn) { relay.st = "ok"; }
      setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "wen") wenner();
      else if (k === "meas") measure();
      else if (k === "rod") addRod();
      else if (k === "flt") { faultOn = !faultOn; X.act("flt", { on: faultOn }); if (faultOn) { X.step(3); const c = itCalc(); X.note(`Фаз → их бие газардлага: I_f = ${nf(c.If, X.p.net === "tns" ? 0 : 2)} А, U_хүр = ${nf(c.Ut, 1)} В`, c.Ut > nw().dry); } else { relay.st = "ok"; touch = false; X.act("touch", { on: false }); } dirty = true; }
      else if (k === "touch") { touch = !touch; tTouch = 0; X.act("touch", { on: touch }); if (touch) { const c = itCalc(), tc = X.p.net === "tns" ? c.tcl : relay.st === "trip" ? 0 : faultOn && c.Rm < +X.p.thr ? relayT(c.Rm) : 5, z = faultOn ? zone(c.Ib, tc) : ["—", "хүчдэлгүй"];
        X.row(["Хүрэлцэх", "—", "—", "—", faultOn ? nf(c.If, 2) : "0", faultOn ? nf(c.Ut, 1) : "0", faultOn ? nf(c.Ib, 1) : "0", faultOn ? `${z[0]}, t = ${nf(tc, 2)} с` : "—"]);
        X.result(faultOn ? `<b>Биеэр гүйх гүйдэл</b> ${nf(c.Ib, 1)} мА, хугацаа ${nf(tc, 2)} с → IEC 60479 бүс <b>${z[0]}</b>: ${z[1]}. ${X.p.net !== "tns" ? `Фазад шууд хүрвэл (гэмтэлгүй сүлжээнд) I = ${nf(c.Idir, 0)} мА — багтаамж (${X.p.C} мкФ/фаз) их бол IT сүлжээ ч аюултай; иймд алдагдлын реле зайлшгүй.` : "TN-S: гүйдэл их боловч автомат таслуур 0.02–0.1 с-д таслана."}` : "Их бие хүчдэлгүй — эхлээд газардлага үүсгэнэ."); } dirty = true; }
      else if (k === "test") { testT = 0; X.step(4); X.note(`TEST: ${nf(0.8 * +X.p.thr, 0)} кОм-ын туршилтын эсэргүүцэл залгав`); }
      else if (k === "pil") { const nx = X.p.pilot === "none" ? "open" : "none"; X.setParam("pilot", nx); I.onParam("pilot", nx); X.step(5); }
      else if (k === "rec") { const A = arrayR(), c = itCalc(); X.row(["Дүн", `n=${X.p.nR}, L=${X.p.rodL}`, nf(A.Rn, 2), nf(A.re, 0), nf(c.If, 2), nf(c.Ut, 1), nf(c.Ib, 1), `${A.Rn <= nw().norm ? "норм ✓" : "норм ✗"}, реле: ${relay.st === "trip" ? "таслав" : "хэвийн"}`]); summary(); }
    },
    tick(dt) {
      const c = itCalc();
      // алдагдлын реле
      let Rm = X.p.net === "tns" ? Infinity : c.Rm; if (testT >= 0) { testT += dt; Rm = Math.min(Rm, 0.8 * +X.p.thr); if (testT > 0.8) testT = -1; }
      if (Rm < +X.p.thr) { if (relay.st !== "trip") { relay.t = (relay.t || 0) + dt; if (relay.t >= relayT(Rm)) { relay.st = "trip"; relay.tt = relayT(Rm); X.note(`Алдагдлын реле таслав: R = ${nf(Rm, 1)} кОм < ${X.p.thr} кОм, t = ${nf(relay.tt, 2)} с`); X.row(["Алдагдлын реле", "—", "—", "—", nf(c.If, 2), nf(c.Ut, 1), "—", `${testT >= 0 ? "TEST " : ""}таслав ${nf(relay.tt, 2)} с (R = ${nf(Rm, 1)} кОм)`]); dirty = true; } } }
      else { relay.t = 0; if (relay.st === "trip" && testT < 0 && !faultOn && Rm > +X.p.thr * 1.1) relay.st = "ok"; }
      relay.Rm = Rm; const alarm = Rm < 3 * +X.p.thr;
      imdL.set(relay.st === "trip" || alarm, relay.st === "trip" ? "#ef4444" : "#f59e0b"); imdT.set(relay.st !== "trip" && !pilotTrip);
      const live = relay.st !== "trip" && !pilotTrip;
      PM.shaft.rotation.x += live ? dt * 12 : 0;
      spark.visible = faultOn && live && Math.sin(performance.now() / 40) > 0.2;
      // манекен
      dm.armR.rotation.x = lerp(dm.armR.rotation.x, touch ? -1.25 : 0, Math.min(1, dt * 6)); if (touch) tTouch += dt;
      const Ib = touch && faultOn && live ? c.Ib : 0;
      // хэмжилтийн гүйдлийн шугам
      if (measT >= 0) { measT += dt; arcs.forEach((a, i) => { a.visible = true; const s = 1 + ((measT * 0.6 + i / 4) % 1) * 0.6; a.scale.set(s, s * 0.8, 1); }); if (measT > 2.5) { measT = -1; arcs.forEach((a) => (a.visible = false)); } }
      if (gT(dt) || dirty) {
        dirty = false; const A = arrayR();
        setL(tst.scr, measT >= 0 ? "128 Гц…" : `${nf(fop.length ? fop[fop.length - 1].R : A.Rn, 2)} Ом`);
        setL(imd.scr, pilotTrip ? ["PILOT!", "ТАСАЛСАН"] : relay.st === "trip" ? ["TRIP", `${nf(relay.Rm, 1)} кОм`] : [`R ${Number.isFinite(Rm) ? nf(Rm, 0) : "∞"} кОм`, alarm ? "ДОХИО" : "ХЭВИЙН"]);
        setL(mam, `${nf(Ib, 1)} мА`);
        setL(lblE, `R = ${nf(A.Rn, 2)} Ом ${A.Rn <= nw().norm ? "✓" : "✗"} (≤ ${nw().norm})`);
        setL(lblR, relay.st === "trip" ? "Реле ТАСАЛСАН" : pilotTrip ? "Pilot хамгаалалт" : `R_ins ${Number.isFinite(Rm) ? nf(Rm, 0) : "∞"} кОм`);
        setL(lblB, touch ? `${nf(Ib, 1)} мА` : "");
      }
    },
    read() {
      const A = arrayR(), c = itCalc(), L = layers(), Asum = (() => { const sv = X.p.season; X.p.season = "sum"; const a = arrayR(); X.p.season = "win"; const b = arrayR(); X.p.season = sv; return [a.Rn, b.Rn]; })();
      let need = "—"; for (let n = 1; n <= 40; n++) if (arrayR(n).Rn <= nw().norm) { need = String(n); break; } if (need === "—") need = "> 40 (гүнзгийрүүлнэ)";
      const w = wen.length ? wen[wen.length - 1] : null, tc = X.p.net === "tns" ? c.tcl : relay.st === "trip" ? relay.tt : 5, z = zone(c.Ib, tc), us = (A.re * c.If / TAU) * (1 - 1 / 1.8);
      return [["ρ (Веннер)", w ? `${nf(w.rho, 0)} Ом·м (a = ${w.a} м)` : "—"], ["Электродын R", nf(A.Rn, 2), "Ом"], ["R зун / өвөл", `${nf(Asum[0], 2)} / ${nf(Asum[1], 2)} Ом`], ["Норм", A.Rn <= nw().norm ? `✓ ≤ ${nw().norm} Ом` : `✗ > ${nw().norm} Ом`], ["Шаардлагатай саваа", need],
        ["η_аш", nf(A.eta, 2)], ["Газардлагын I_f", faultOn ? nf(c.If, X.p.net === "tns" ? 0 : 3) : "—", faultOn ? "А" : ""], ["U_хүр / U_алхам(1 м)", faultOn ? `${nf(c.Ut, 1)} / ${nf(us, 1)} В` : "—"], ["I_бие, бүс", faultOn ? `${nf(c.Ib, 1)} мА · ${z[0]}` : "—"],
        ["Тусгаарлага", X.p.net === "tns" ? "TN-S" : `${nf(relay.Rm)} кОм`], ["Реле", relay.st === "trip" ? `ТАСАЛСАН (${nf(relay.tt, 2)} с)` : "хэвийн"], ["Pilot хяналт", pilotTrip ? "ТАСАЛСАН" : "хэвийн"], ["Ex", decodeEx()]];
    },
    busy: () => measT >= 0 || testT >= 0,
    snap: () => ({ wen, fop, faultOn, touch, wenI, relay: relay.st }),
    load(s) { if (!s) return; const arr = (a) => Array.isArray(a) ? a : []; wen = arr(s.wen); fop = arr(s.fop); faultOn = !!s.faultOn; touch = !!s.touch; wenI = +s.wenI || 0; relay.st = s.relay === "trip" ? "trip" : "ok"; X.act("flt", { on: faultOn }); X.act("touch", { on: touch }); place(); setChart(); dirty = true; },
  };
  function labs(xP, xC) { lblP.pos = [xP, GY + 0.55, FZ]; lblC.pos = [xC, GY + 0.55, FZ]; lblP.obj = null; lblC.obj = null; }
  function decodeEx() { return { d: "Ex d — галд тэсвэртэй бүрхүүл; I — уурхайн бүлэг (метан); Mb — өндөр хамгаалалт (метан илэрвэл таслана)", ia: "Ex ia — оч үл үүсгэх хэлхээ (2 гэмтэлд ч аюулгүй); I бүлэг; Ma — маш өндөр (хүчдэлтэй ажиллаж болно)", e: "Ex e — нэмэгдсэн аюулгүй байдал; IIC — устөрөгч/ацетилен; T4 ≤ 135 °C; Gb — 1-р бүс (уурхайд биш, гадаргууд)", rv: "РВ — тэсрэлтэд тэсвэртэй (рудничное взрывобезопасное), 3В — галд тэсвэртэй бүрхүүл (хуучин ГОСТ 24719)" }[X.p.ex] || ""; }
  function summary() { const A = arrayR(), c = itCalc(); X.result(`<b>Газардуулга:</b> ${X.p.nR}×${X.p.rodL} м саваа, R = ${nf(A.Rn, 2)} Ом (${A.Rn <= nw().norm ? "норм хангана" : "<b>норм хангахгүй</b>"}; η<sub>аш</sub> = ${nf(A.eta, 2)}). ${X.p.season === "win" ? "Өвөл: хөлдсөн 3 м давхаргаас доош хүрэх урт саваа л үр дүнтэй." : ""}<br><b>Сүлжээ ${nw().n}:</b> I<sub>f</sub> = ${nf(c.If, 2)} А, U<sub>хүр</sub> = ${nf(c.Ut, 1)} В (зөвшөөрөгдөх ${nw().dry} В), I<sub>c</sub> = ${nf(c.Ic || 0, 2)} А.<br><b>Ex:</b> ${decodeEx()}.`); }
  place(); shadow(exb); shadow(PM.g);
  return I;
};

/* ======================= plc — PLC шаталсан логик ======================= */
// Шаталсан диаграммын жижиг хэл: "СҮЛЖЭЭ => ОРОМГО". Сүлжээ: «|» — зэрэгцээ, хоосон зай — цуваа, (…) — бүлэг.
// Контакт: I0.0 (NO), /I0.0 (NC), ^M0.2 (өсөх ирмэг P), AI0>=H, CH4<=0.5 (харьцуулагч). Ороомог: Q0.0, S:M0.1, R:M0.1, TON:T0:sd, TOF:T5:ro, TGL:M0.3.
function ldParse(src) {
  const [lhs, rhs] = src.split("=>").map((s) => s.trim()); let i = 0; const tk = lhs.replace(/\(/g, " ( ").replace(/\)/g, " ) ").replace(/\|/g, " | ").trim().split(/\s+/);
  const orE = () => { const c = [andE()]; while (tk[i] === "|") { i++; c.push(andE()); } return c.length > 1 ? { t: "p", c } : c[0]; };
  const andE = () => { const c = []; while (i < tk.length && tk[i] !== "|" && tk[i] !== ")") c.push(atom()); return c.length > 1 ? { t: "s", c } : c[0] || { t: "s", c: [] }; };
  const atom = () => { const s = tk[i++]; if (s === "(") { const n = orE(); i++; return n; } let m;
    if ((m = s.match(/^([A-Z0-9.]+)(>=|<=)([A-Za-z0-9.]+)$/))) return { t: "c", k: m[2] === ">=" ? "GE" : "LE", a: m[1], v: m[3] };
    if (s[0] === "/") return { t: "c", k: "NC", a: s.slice(1) }; if (s[0] === "^") return { t: "c", k: "P", a: s.slice(1) }; return { t: "c", k: "NO", a: s }; };
  const net = orE(), cp = rhs.split(":");
  const coil = cp.length === 1 ? { k: "OUT", a: cp[0] } : cp[0] === "S" || cp[0] === "R" || cp[0] === "TGL" ? { k: cp[0], a: cp[1] } : { k: cp[0], a: cp[1], pt: cp[2] };
  return { net, coil };
}
function ldSer(n, top = true) { if (n.t === "c") return n.k === "NC" ? "/" + n.a : n.k === "P" ? "^" + n.a : n.k === "GE" ? `${n.a}>=${n.v}` : n.k === "LE" ? `${n.a}<=${n.v}` : n.a; const s = n.c.map((c) => ldSer(c, false)); return n.t === "s" ? s.join(" ") : (top ? "" : "(") + s.join(" | ") + (top ? "" : ")"); }
const ldRung = (r) => ldSer(r.net) + " => " + (r.coil.k === "OUT" ? r.coil.a : r.coil.pt != null ? `${r.coil.k}:${r.coil.a}:${r.coil.pt}` : `${r.coil.k}:${r.coil.a}`);
function ldLeaves(n, out = []) { if (n.t === "c") out.push(n); else n.c.forEach((c) => ldLeaves(c, out)); return out; }

ME.plc = (X) => {
  const TASKS = {
    motor: { n: "1 мотор START/STOP", io: { "I0.0": "START (NO)", "I0.1": "STOP (NC утас)", "I0.2": "Дулааны реле (NC)", "Q0.0": "K1 контактор", "Q0.1": "Ажиллаж буй гэрэл", "Q0.2": "Гэмтлийн гэрэл" },
      ref: ["(I0.0 | Q0.0) I0.1 I0.2 => Q0.0", "Q0.0 => Q0.1", "/I0.2 => Q0.2"], bug: { 0: "(I0.0 | Q0.0) /I0.1 I0.2 => Q0.0" }, sens: [["I0.2", "Дулааны реле"]], trace: ["I0.0", "I0.1", "I0.2", "Q0.0", "Q0.2"] },
    rev: { n: "2 чиглэлтэй мотор (түгжээтэй)", io: { "I0.0": "Урагш (NO)", "I0.1": "Ухраах (NO)", "I0.2": "STOP (NC)", "I0.3": "Дулааны реле (NC)", "I0.4": "K1 туслах контакт", "I0.5": "K2 туслах контакт", "Q0.0": "K1 урагш", "Q0.1": "K2 ухраах" },
      ref: ["(I0.0 | Q0.0) I0.2 I0.3 /I0.5 /Q0.1 => Q0.0", "(I0.1 | Q0.1) I0.2 I0.3 /I0.4 /Q0.0 => Q0.1"], bug: { 0: "(I0.0 | Q0.0) I0.2 I0.3 /I0.6 /Q0.1 => Q0.0", 1: "(I0.1 | Q0.1) I0.2 I0.3 /I0.7 /Q0.0 => Q0.1" }, sens: [["I0.3", "Дулааны реле"]], trace: ["I0.0", "I0.1", "Q0.0", "Q0.1", "I0.4", "I0.5"] },
    conv: { n: "3 конвейерийн дараалал", io: { "I0.0": "START", "I0.1": "STOP (NC)", "I0.2": "Татлагат унтраалга (NC)", "I0.3": "C1 хурдны мэдрэгч", "I0.4": "C2 хурдны мэдрэгч", "I0.5": "C3 хурдны мэдрэгч", "I0.6": "Цацуур бөглөрсөн", "I0.7": "RESET", "Q0.0": "C1", "Q0.1": "C2", "Q0.2": "C3", "Q0.3": "Тэжээгч", "Q0.4": "Сирен", "Q0.5": "Гэмтлийн гэрэл" },
      ref: ["(I0.0 | M0.0) I0.1 I0.2 /M0.1 => M0.0", "M0.0 => TON:T0:sd", "M0.0 /T0 => Q0.4", "(M0.0 T0) | Q0.1 => TOF:T5:ro", "T5 /M0.1 => Q0.2", "Q0.2 I0.5 => TON:T1:sd", "(M0.0 T1) | Q0.0 => TOF:T6:ro", "T6 I0.5 /M0.1 => Q0.1", "Q0.1 I0.4 => TON:T2:sd", "M0.0 T2 => TOF:T7:ro", "T7 I0.4 /M0.1 => Q0.0", "Q0.0 I0.3 => TON:T3:sd", "M0.0 T3 I0.3 Q0.0 /M0.1 => Q0.3", "Q0.0 /I0.3 => TON:T4:3", "/I0.2 | I0.6 | T4 => S:M0.1", "I0.7 I0.2 /I0.6 => R:M0.1", "M0.1 => Q0.5"],
      bug: { 10: "T7 I0.5 /M0.1 => Q0.0" }, sens: [["I0.4", "C2 гулсалт (хурд алга)"], ["I0.6", "Цацуур бөглөрөх"], ["I0.3", "C1 гулсалт"]], trace: ["Q0.4", "Q0.2", "Q0.1", "Q0.0", "Q0.3", "M0.1"] },
    pump: { n: "Насосны станц (2 насос)", io: { "I0.0": "AUTO сонгогч", "I0.1": "LL хөвүүр (хуурай ажиллагаа)", "I0.2": "HH хөвүүр", "I0.3": "P1 дулааны реле (NC)", "I0.4": "P2 дулааны реле (NC)", "AI0": "Түвшин 4–20 мА → %", "Q0.0": "Насос P1", "Q0.1": "Насос P2", "Q0.2": "Дохиолол" },
      ref: ["AI0>=H /AIF => S:M0.2", "AI0<=L | AIF => R:M0.2", "^M0.2 => TGL:M0.3", "AI0>=HH | I0.2 => M0.4", "I0.0 I0.1 I0.3 ((M0.2 /M0.3) | M0.4 | (AIF I0.2)) => Q0.0", "I0.0 I0.1 I0.4 ((M0.2 M0.3) | M0.4) => Q0.1", "M0.4 | AIF | /I0.3 | /I0.4 => Q0.2"],
      bug: { 5: "I0.0 I0.1 I0.4 ((M0.2 M0.3) | M0.5) => Q0.1" }, sens: [["I0.3", "P1 хэт халалт"], ["I0.4", "P2 хэт халалт"]], trace: ["M0.2", "M0.3", "Q0.0", "Q0.1", "M0.4", "Q0.2"] },
    fan: { n: "Агааржуулалтын сэнс + хийн түгжээ", io: { "I0.0": "Сэнс START", "I0.1": "Сэнс STOP (NC)", "I0.2": "Агаарын урсгалын реле", "I0.3": "RESET", "I0.4": "Тэжээл хүсэлт", "AI1": "CH4, % (0–5 % → 4–20 мА)", "Q0.0": "Сэнс", "Q0.1": "Хэсгийн тэжээл (KM)", "Q0.2": "Хийн дохиолол" },
      ref: ["(I0.0 | Q0.0) I0.1 => Q0.0", "Q0.0 I0.2 => TON:T0:sd", "CH4>=1 | AIF | (Q0.1 /I0.2) => S:M0.1", "I0.3 CH4<=0.5 /AIF => R:M0.1", "T0 I0.2 I0.4 /M0.1 => Q0.1", "M0.1 | CH4>=0.8 => Q0.2"],
      bug: { 4: "T0 I0.2 I0.4 M0.1 => Q0.1" }, sens: [["GAS", "Хийн гаргалт (+1.5 % CH4)"], ["I0.2", "Урсгалын реле"]], trace: ["Q0.0", "I0.2", "T0", "Q0.1", "M0.1", "Q0.2"] },
    free: { n: "Чөлөөт даалгавар (конвейерийн лавлах программыг засварлах)" },
  };
  TASKS.free = Object.assign({}, TASKS.conv, { n: TASKS.free.n, bug: {}, free: true });
  const task = () => TASKS[X.p.task] || TASKS.conv;
  const ADDR = ["I0.0", "I0.1", "I0.2", "I0.3", "I0.4", "I0.5", "I0.6", "I0.7", "Q0.0", "Q0.1", "Q0.2", "Q0.3", "Q0.4", "Q0.5", "M0.0", "M0.1", "M0.2", "M0.3", "M0.4", "M0.5", "T0", "T1", "T2", "T3", "T4", "T5", "T6", "T7", "AIF"];
  const R = rng(3301);
  let prog = [], cpu = true, S = null, chk = null, dirty = true, gT = gate(6), tr = 0, lastTr = 0, hold = {}, sel = { r: 0, e: 0 };
  const params = () => ({ sd: +X.p.sd, ro: +X.p.ro, L: +X.p.L, H: +X.p.H, HH: +X.p.HH, inflow: +X.p.inflow, scan: +X.p.scan / 1000, fault: X.p.fault });

  /* ---- симулятор: PLC + процесс (амьд горим ба автомат шалгагч ижил кодыг ашиглана) ---- */
  function makeSim(tk, rungs, P) {
    const S = { t: 0, img: {}, tm: {}, btn: { START: 0, STOP: 0, ESTOP: 0, RESET: 0, FWD: 0, REV: 0, PREQ: 1, AUTO: 1 }, force: {}, P, scanAcc: 0, scans: 0,
      v: [0, 0, 0], ore: [[], [], []], spill: 0, fed: 0, out: 0, lvl: 50, ch4: 0.3, fan: 0, mot: 0, motDir: 0, short: 0, starts: [0, 0], lastQ: {}, ol: 0, flows: 0, prevPumps: [0, 0], cyc: 0 };
    const rg = rungs.map((r) => (typeof r === "string" ? ldParse(r) : r));
    const val = (a) => a === "AI0" ? S.ai0 : a === "CH4" ? S.ai1 : +(S.img[a] || 0);
    const ref = (v) => (P[v] != null ? +P[v] : +v);
    function ev(n, pin) {
      if (n.t === "c") { let cl; const b = val(n.a);
        if (n.k === "NO") cl = !!b; else if (n.k === "NC") cl = !b; else if (n.k === "P") { cl = !!b && !n._pv; n._nx = !!b; } else if (n.k === "GE") cl = b >= ref(n.v); else cl = b <= ref(n.v);
        n.cl = cl; n.pin = pin; n.on = pin && cl; return n.on; }
      if (n.t === "s") { let p = pin; for (const c of n.c) p = ev(c, p); n.on = p; return p; }
      let o = false; for (const c of n.c) o = ev(c, pin) || o; n.on = o; return o;
    }
    const fixEdges = (n) => { if (n.t === "c") { if (n.k === "P") n._pv = n._nx; } else n.c.forEach(fixEdges); };
    function scan(dt) {
      readInputs();
      for (const r of rg) {
        const p = ev(r.net, true), c = r.coil; r.pw = p;
        if (c.k === "OUT") S.img[c.a] = p ? 1 : 0; else if (c.k === "S") { if (p) S.img[c.a] = 1; } else if (c.k === "R") { if (p) S.img[c.a] = 0; }
        else if (c.k === "TGL") { if (p && !r._pv) S.img[c.a] = S.img[c.a] ? 0 : 1; r._pv = p; }
        else if (c.k === "TON" || c.k === "TOF") { const T = S.tm[c.a] || (S.tm[c.a] = { et: 0, q: 0 }), pt = ref(c.pt); T.pt = pt;
          if (c.k === "TON") { if (p) { T.et = Math.min(pt, T.et + dt); T.q = T.et >= pt ? 1 : 0; } else { T.et = 0; T.q = 0; } }
          else { if (p) { T.et = 0; T.q = 1; } else if (T.q) { T.et = Math.min(pt, T.et + dt); if (T.et >= pt) T.q = 0; } }
          S.img[c.a] = T.q; }
        fixEdges(r.net);
      }
      S.scans++;
    }
    // оролтын дүрс (физик оролт + гэмтэл + хүчлэх)
    function readInputs() {
      const I = S.img, f = P.fault, k = tk.key;
      const stopNC = f === "stopw" ? 0 : S.btn.STOP ? 0 : 1;
      if (k === "motor") { I["I0.0"] = S.btn.START; I["I0.1"] = stopNC; I["I0.2"] = S.ol ? 0 : 1; }
      else if (k === "rev") { I["I0.0"] = S.btn.FWD; I["I0.1"] = S.btn.REV; I["I0.2"] = stopNC; I["I0.3"] = S.ol ? 0 : 1; I["I0.4"] = S.k1 ? 1 : 0; I["I0.5"] = S.k2 ? 1 : 0; I["I0.6"] = 0; I["I0.7"] = 0; }
      else if (k === "conv") { I["I0.0"] = S.btn.START; I["I0.1"] = stopNC; I["I0.2"] = S.btn.ESTOP ? 0 : 1; I["I0.3"] = f === "spd" ? 1 : S.force["I0.3"] ? 0 : S.v[0] > 0.8 ? 1 : 0; I["I0.4"] = S.force["I0.4"] ? 0 : S.v[1] > 0.8 ? 1 : 0; I["I0.5"] = S.v[2] > 0.8 ? 1 : 0; I["I0.6"] = S.force["I0.6"] ? 1 : 0; I["I0.7"] = S.btn.RESET; }
      else if (k === "pump") { I["I0.0"] = S.btn.AUTO; I["I0.1"] = S.lvl > 5 ? 1 : 0; I["I0.2"] = S.lvl > 92 ? 1 : 0; I["I0.3"] = S.force["I0.3"] ? 0 : 1; I["I0.4"] = S.force["I0.4"] ? 0 : 1; }
      else if (k === "fan") { I["I0.0"] = S.btn.START; I["I0.1"] = stopNC; I["I0.2"] = f === "spd" ? 1 : S.force["I0.2"] ? 0 : S.fan > 0.8 ? 1 : 0; I["I0.3"] = S.btn.RESET; I["I0.4"] = S.btn.PREQ; }
      // аналог: 4–20 мА → 0–27648 тоо → EU; < 3.6 мА — утас тасарсан (NAMUR NE43)
      const mA = (k === "pump" ? 4 + 16 * S.lvl / 100 : 4 + 16 * S.ch4 / 5), mAm = f === "ma" ? 3.2 : mA, raw = Math.round(mAm / 20 * 27648);
      S.mA = mAm; S.raw = raw; S.aif = mAm < 3.6 ? 1 : 0; I.AIF = S.aif; const eu = (raw - 5530) / (27648 - 5530);
      S.ai0 = k === "pump" ? eu * 100 : 0; S.ai1 = k === "fan" ? eu * 5 : 0;
    }
    // процессын симуляц
    function proc(dt) {
      const I = S.img, k = tk.key, f = P.fault;
      if (k === "motor") { const on = I["Q0.0"] || f === "weld"; S.mot = clamp(S.mot + (on ? dt / 1.2 : -dt / 1.5), 0, 1); S.v[0] = S.mot; }
      else if (k === "rev") { S.k1 = I["Q0.0"] || f === "weld" ? 1 : 0; S.k2 = I["Q0.1"] ? 1 : 0; if (S.k1 && S.k2) { if (!S.shortNow) S.short++; S.shortNow = 1; } else S.shortNow = 0;
        const tgt = S.shortNow ? 0 : S.k1 ? 1 : S.k2 ? -1 : 0; S.motDir += clamp(tgt - S.motDir, -dt / 0.8, dt / 0.8); S.v[0] = S.motDir; }
      else if (k === "conv") {
        const Q = [I["Q0.0"] || f === "weld", I["Q0.1"], I["Q0.2"]], fs = I["Q0.3"];
        for (let i = 0; i < 3; i++) S.v[i] = clamp(S.v[i] + (Q[i] && !S.force[["I0.3", "I0.4", "I0.5"][i]] ? dt / 1.5 : -dt / 1.0), 0, 1);
        if (S.force["I0.4"]) S.v[1] = Math.max(0, S.v[1] - dt / 0.5);
        if (fs) { S.fAcc = (S.fAcc || 0) + dt * 2; while (S.fAcc >= 1) { S.fAcc -= 1; if (S.ore[0].length < 30) { S.ore[0].push(0); S.fed++; } } }
        for (let i = 0; i < 3; i++) { const o = S.ore[i]; for (let j = o.length - 1; j >= 0; j--) { o[j] += S.v[i] * dt / 4; if (o[j] >= 1) { o.splice(j, 1); if (i === 2) S.out++; else if (S.v[i + 1] > 0.3 && !S.force["I0.6"]) S.ore[i + 1].push(0); else S.spill++; } } }
      }
      else if (k === "pump") {
        const run = [I["Q0.0"] && !S.force["I0.3"], I["Q0.1"] && !S.force["I0.4"]];
        run.forEach((r, i) => { if (r && !S.prevPumps[i]) S.starts[i]++; S.prevPumps[i] = r ? 1 : 0; });
        const qout = (run[0] ? 250 : 0) + (run[1] ? 250 : 0), Vm = 300; S.qout = qout; S.lvl = clamp(S.lvl + (P.inflow - qout) / 3600 * dt * 60 / Vm * 100, 0, 100); // 1 с = 1 мин (хурдасгасан)
        if (S.lvl >= 99.9) S.over = 1;
        if (S.lvl < 4 && (run[0] || run[1])) S.dry = 1;
      }
      else if (k === "fan") {
        S.fan = clamp(S.fan + ((I["Q0.0"] && !S.force.fanoff) ? dt / 2 : -dt / 2.5), 0, 1);
        S.ch4 = clamp(S.ch4 + dt * (0.04 * (1 - S.fan) - 0.12 * S.fan * Math.max(0, S.ch4 - 0.25)), 0, 5);
        if (I["Q0.1"] && S.ch4 >= 1.0) S.danger = (S.danger || 0) + dt;
      }
    }
    S.step = (dt) => { S.t += dt; S.scanAcc += dt; const sc = Math.max(0.001, P.scan); if (cpuOn(S)) { let n = 0; while (S.scanAcc >= sc && n < 50) { S.scanAcc -= sc; scan(sc); n++; } if (S.scanAcc > sc) S.scanAcc = 0; } else { for (const a in S.img) if (a[0] === "Q") S.img[a] = 0; S.scanAcc = 0; } proc(dt); };
    S.scan1 = () => { scan(Math.max(0.001, P.scan)); };
    S.rungs = rg; S.cpu = true;
    return S;
  }
  const cpuOn = (S) => S.cpu !== false;
  /* ---- автомат шалгагч: сценарийг хурдан гүйлгэнэ ---- */
  function runTests() {
    const tk = Object.assign({ key: X.p.task === "free" ? "conv" : X.p.task }, task()), base = params(), src = prog.map(ldRung);
    if (task().free) return { list: [], free: true };
    const mk = (over = {}) => { const S = makeSim(tk, src, Object.assign({}, base, { fault: "none" }, over)); return S; };
    const go = (S, sec) => { const n = Math.round(sec / 0.02); for (let i = 0; i < n; i++) S.step(0.02); };
    const press = (S, b, sec = 0.5) => { S.btn[b] = 1; go(S, sec); S.btn[b] = 0; go(S, 0.2); };
    const Q = (S, a) => +(S.img[a] || 0), L = [];
    const T = (n, fn) => { try { const r = fn(); L.push({ n, ok: !!r[0], exp: r[1], act: r[2] }); } catch (e) { L.push({ n, ok: false, exp: "—", act: "алдаа" }); } };
    const k = tk.key, sd = base.sd, ro = base.ro;
    if (k === "motor") {
      T("START → K1 асна", () => { const S = mk(); press(S, "START"); go(S, 0.5); return [Q(S, "Q0.0") === 1, "K1 = 1", "K1 = " + Q(S, "Q0.0")]; });
      T("START суллахад өөрөө барина", () => { const S = mk(); press(S, "START"); go(S, 3); return [Q(S, "Q0.0") === 1, "3 с-ийн дараа K1 = 1", "K1 = " + Q(S, "Q0.0")]; });
      T("STOP → K1 унтарна", () => { const S = mk(); press(S, "START"); press(S, "STOP"); go(S, 0.3); return [Q(S, "Q0.0") === 0, "K1 = 0", "K1 = " + Q(S, "Q0.0")]; });
      T("Хэт ачаалал → зогсож, START хүртэл асахгүй", () => { const S = mk(); press(S, "START"); S.ol = 1; go(S, 0.5); S.ol = 0; go(S, 1); return [Q(S, "Q0.0") === 0, "K1 = 0", "K1 = " + Q(S, "Q0.0")]; });
      T("STOP утас тасрах → асахгүй (fail-safe)", () => { const S = mk({ fault: "stopw" }); press(S, "START"); go(S, 0.5); return [Q(S, "Q0.0") === 0, "K1 = 0", "K1 = " + Q(S, "Q0.0")]; });
    } else if (k === "rev") {
      T("Урагш → K1", () => { const S = mk(); press(S, "FWD"); return [Q(S, "Q0.0") === 1 && Q(S, "Q0.1") === 0, "K1 = 1, K2 = 0", `K1 = ${Q(S, "Q0.0")}, K2 = ${Q(S, "Q0.1")}`]; });
      T("K1 ажиллаж байхад Ухраах → K2 асахгүй", () => { const S = mk(); press(S, "FWD"); press(S, "REV"); return [Q(S, "Q0.1") === 0 && S.short === 0, "K2 = 0, БЗ 0", `K2 = ${Q(S, "Q0.1")}, БЗ ${S.short}`]; });
      T("STOP → хоёулаа унтарна, дараа нь Ухраах", () => { const S = mk(); press(S, "FWD"); press(S, "STOP"); press(S, "REV"); return [Q(S, "Q0.0") === 0 && Q(S, "Q0.1") === 1, "K1 = 0, K2 = 1", `K1 = ${Q(S, "Q0.0")}, K2 = ${Q(S, "Q0.1")}`]; });
      T("K1 наалдсан + Ухраах → K2 хориглогдоно (туслах контакт)", () => { const S = mk({ fault: "weld" }); press(S, "FWD"); press(S, "STOP"); press(S, "REV"); return [Q(S, "Q0.1") === 0 && S.short === 0, "K2 = 0, БЗ 0", `K2 = ${Q(S, "Q0.1")}, БЗ ${S.short}`]; });
    } else if (k === "conv") {
      T("START → C3 → C2 → C1 → тэжээгч дараалал", () => { const S = mk(); press(S, "START"); go(S, sd + 1.6); const a = [Q(S, "Q0.2"), Q(S, "Q0.1")]; go(S, sd + 1.6); const b = [Q(S, "Q0.1"), Q(S, "Q0.0")]; go(S, sd + 1.6); const c = [Q(S, "Q0.0"), Q(S, "Q0.3")]; go(S, sd + 1.6);
        return [a[0] && !a[1] && b[0] && !b[1] && c[0] && Q(S, "Q0.3") === 1, "C3 → C2 → C1 → тэжээгч", `C3 ${a[0]}/C2 ${a[1]} → C2 ${b[0]}/C1 ${b[1]} → C1 ${c[0]}, тэжээгч ${Q(S, "Q0.3")}`]; });
      T("STOP → тэжээгч шууд, C1 → C2 → C3 урсгалаар зогсоно", () => { const S = mk(); press(S, "START"); go(S, 4 * sd + 8); press(S, "STOP", 0.3); const f = Q(S, "Q0.3"); go(S, ro - 1.0); const a = [Q(S, "Q0.0"), Q(S, "Q0.1")]; go(S, 2.5); const b = [Q(S, "Q0.0"), Q(S, "Q0.1"), Q(S, "Q0.2")]; go(S, 2 * ro + 4);
        return [f === 0 && a[0] === 1 && b[0] === 0 && b[1] === 1 && Q(S, "Q0.2") === 0 && S.spill === 0, "тэжээгч 0 → C1 ↓ → C2 ↓ → C3 ↓, асгаралт 0", `тэжээгч ${f}, C1 ${a[0]}→${b[0]}, C2 ${b[1]}, C3 ${Q(S, "Q0.2")}, асгаралт ${S.spill}`]; });
      T("Татлагат унтраалга → бүгд шууд зогсож түгжигдэнэ", () => { const S = mk(); press(S, "START"); go(S, 4 * sd + 8); S.btn.ESTOP = 1; go(S, 0.5); const a = Q(S, "Q0.0") + Q(S, "Q0.1") + Q(S, "Q0.2") + Q(S, "Q0.3"); S.btn.ESTOP = 0; go(S, 0.5); press(S, "START"); go(S, sd + 2);
        return [a === 0 && Q(S, "Q0.2") === 0 && Q(S, "Q0.5") === 1, "0 гаралт, RESET хүртэл түгжээ", `гаралт ${a}, C3 ${Q(S, "Q0.2")}, гэмтэл ${Q(S, "Q0.5")}`]; });
      T("C2 гулсалт → C1 ба тэжээгч шууд зогсоно", () => { const S = mk(); press(S, "START"); go(S, 4 * sd + 8); S.force["I0.4"] = 1; go(S, 1.2); return [Q(S, "Q0.0") === 0 && Q(S, "Q0.3") === 0, "C1 = 0, тэжээгч = 0", `C1 ${Q(S, "Q0.0")}, тэжээгч ${Q(S, "Q0.3")}`]; });
    } else if (k === "pump") {
      T("H-д асаж L-д зогсоно (гистерезис)", () => { const S = mk({ inflow: 150 }); S.lvl = 50; go(S, 60); let mx = 0, mn = 100, on = 0; for (let i = 0; i < 400; i++) { go(S, 0.5); mx = Math.max(mx, S.lvl); mn = Math.min(mn, S.lvl); on += Q(S, "Q0.0") + Q(S, "Q0.1") > 0 ? 1 : 0; } return [on > 0 && mx < base.HH && mn > base.L - 6, `${base.L}–${base.H} %`, `${nf(mn, 0)}–${nf(mx, 0)} %`]; });
      T("Ажлын/нөөц насос ээлжилнэ", () => { const S = mk({ inflow: 150 }); S.lvl = 70; go(S, 400); return [S.starts[0] >= 1 && S.starts[1] >= 1, "P1, P2 хоёулаа асна", `P1 ${S.starts[0]}, P2 ${S.starts[1]} удаа`]; });
      T("Их урсгалд (HH) нөөц нэмэгдэж халихгүй", () => { let both = 0, S = null; for (const l0 of [60, 85]) { const s = mk({ inflow: 0 }); s.lvl = l0; for (let i = 0; i < 240 && s.lvl > base.L - 1; i++) go(s, 0.5); s.P.inflow = 420; let b = 0; for (let i = 0; i < 400; i++) { go(s, 0.5); if (Q(s, "Q0.0") && Q(s, "Q0.1")) b = 1; } if (!S || !b || s.over) { S = s; both = b; } if (!b || s.over) break; } return [both && !S.over, "2 насос, халихгүй", `2 насос ${both ? "тийм" : "үгүй"}, ${S.over ? "ХАЛИСАН" : "халиагүй"}`]; });
      T("Дамжуулагч 3.2 мА → дохиолол, хөвүүрээр ажиллана", () => { const S = mk({ fault: "ma", inflow: 150 }); S.lvl = 60; go(S, 300); return [Q(S, "Q0.2") === 1 && !S.over, "дохиолол, халихгүй", `дохиолол ${Q(S, "Q0.2")}, ${S.over ? "ХАЛИСАН" : "халиагүй"}`]; });
      T("LL хөвүүр → хуурай ажиллахгүй", () => { const S = mk({ inflow: 0, L: 1 }); S.lvl = 85; go(S, 240); return [!S.dry, "түвшин < 5 % үед насос 0", S.dry ? "хуурай ажилласан" : "хэвийн"]; });
    } else if (k === "fan") {
      const run = (S) => { S.btn.PREQ = 1; press(S, "START"); };
      T("Цэвэрлэгээ дууссаны дараа л тэжээл", () => { const S = mk(); run(S); go(S, Math.max(0.5, sd - 3)); const a = Q(S, "Q0.1"); go(S, 6); return [a === 0 && Q(S, "Q0.1") === 1, "t < T0: 0, t > T0: 1", `${a} → ${Q(S, "Q0.1")}`]; });
      T("CH4 ≥ 1 % → тэжээл тасарч түгжигдэнэ", () => { const S = mk(); run(S); go(S, sd + 4); S.ch4 = 1.6; go(S, 0.4); const a = Q(S, "Q0.1"); go(S, 40); return [a === 0 && Q(S, "Q0.1") === 0, "0, RESET хүртэл 0", `${a} → ${Q(S, "Q0.1")}`]; });
      T("Агаарын урсгал тасрах → тэжээл тасарна", () => { const S = mk(); run(S); go(S, sd + 4); S.force["I0.2"] = 1; go(S, 0.5); return [Q(S, "Q0.1") === 0, "тэжээл 0", "тэжээл " + Q(S, "Q0.1")]; });
      T("STOP утас тасрах → сэнс зогсоно (fail-safe)", () => { const S = mk({ fault: "stopw" }); run(S); go(S, 1); return [Q(S, "Q0.0") === 0, "сэнс 0", "сэнс " + Q(S, "Q0.0")]; });
      T("CH4 дамжуулагч 3.2 мА → тэжээл хориглоно", () => { const S = mk({ fault: "ma" }); run(S); go(S, sd + 4); return [Q(S, "Q0.1") === 0, "тэжээл 0", "тэжээл " + Q(S, "Q0.1")]; });
    }
    return { list: L };
  }

  /* ---- 3D: сургалтын стенд ---- */
  const rack = new T.Group(); X.add(rack, -3.6, 0, -2.4); rack.add(X.box(5.0, 3.0, 0.12, "#d8dee6", { r: 0.8 }));
  const rail = X.box(4.6, 0.12, 0.06, "#b6bcc4", { m: 0.85 }); rail.position.set(0, 2.2, 0.08); rack.add(rail);
  const psu = X.box(0.7, 1.0, 0.6, "#9ca3af", { r: 0.5 }); psu.position.set(-1.9, 1.7, 0.36); rack.add(psu); X.tag(psu, "Тэжээлийн блок 24 В DC");
  const cpuB = X.box(0.9, 1.1, 0.7, "#1f2937", { r: 0.5 }); cpuB.position.set(-1.0, 1.65, 0.4); rack.add(cpuB); X.tag(cpuB, "PLC CPU (S7-1200 төрөл): RUN/STOP, скан мөчлөг");
  const runL = lamp(X, "#22c55e", 0.045), errL = lamp(X, "#ef4444", 0.045); runL.g.position.set(-1.25, 2.55, 0.76); errL.g.position.set(-1.1, 2.55, 0.76); rack.add(runL.g, errL.g);
  const ioI = [], ioQ = [];
  for (let m = 0; m < 2; m++) { const mod = X.box(1.2, 1.1, 0.65, "#334155", { r: 0.5 }); mod.position.set(0.15 + m * 1.3, 1.65, 0.38); rack.add(mod); X.tag(mod, m ? "DO модуль 16 (24 В, реле)" : "DI модуль 16 (24 В DC)");
    for (let i = 0; i < 8; i++) { const l = lamp(X, m ? "#f59e0b" : "#22c55e", 0.035); l.g.position.set(-0.3 + 0.15 + m * 1.3 + (i % 4) * 0.2, 2.5 - Math.floor(i / 4) * 0.12, 0.72); rack.add(l.g); (m ? ioQ : ioI).push(l); } }
  for (let i = 0; i < 22; i++) { const tb = X.box(0.08, 0.3, 0.3, ["#2563eb", "#9ca3af", "#dc2626", "#facc15"][i % 4]); tb.position.set(-2.0 + i * 0.12, 0.65, 0.2); rack.add(tb); }
  X.tag(rack, "PLC-ийн сургалтын стенд: DIN рейл, CPU, I/O модуль, клеммник");
  const pb = new T.Group(); X.add(pb, -5.4, 0, 1.0, 0.25); pb.add(X.rbox(1.6, 0.5, 1.0, 0.05, "#e5e7eb", { r: 0.5 })); X.tag(pb, "Товчны самбар: START (ногоон), STOP (улаан), аваарын мөөг товч, сонгогч");
  const btnG = X.cyl(0.11, 0.11, 0.1, "#16a34a"), btnR = X.cyl(0.11, 0.11, 0.1, "#dc2626"); btnG.position.set(-0.45, 0.5, 0.1); btnR.position.set(-0.05, 0.5, 0.1); pb.add(btnG, btnR);
  const eBase = X.cyl(0.2, 0.2, 0.06, "#facc15"); eBase.position.set(0.45, 0.5, 0.05); pb.add(eBase); const eBtn = X.sphere(0.15, "#b91c1c", { seg: 18 }); eBtn.scale.y = 0.55; eBtn.position.set(0.45, 0.62, 0.05); pb.add(eBtn);
  const selK = X.box(0.08, 0.06, 0.25, "#111827"); selK.position.set(0, 0.55, -0.3); pb.add(selK);
  [[-5.2, 0.5, 0.6], [-4.8, 0.5, 0.7]].forEach((a, i) => X.wire(a, [-5.6 + i * 0.3, 0.65, -2.2], ["#2563eb", "#dc2626"][i], { sag: 0.2, r: 0.025 }));
  // зөөврийн компьютер — ladder, амьд урсгал
  const lap = new T.Group(); X.add(lap, -2.6, 0, 1.0, -0.1); lap.add(X.rbox(2.4, 0.08, 1.6, 0.04, "#374151", { r: 0.5 }));
  const lid = new T.Group(); lid.position.set(0, 0.08, -0.78); lid.rotation.x = -0.25; lap.add(lid); lid.add(X.rbox(2.4, 1.55, 0.06, 0.04, "#374151", { r: 0.5 }));
  const lsc = X.screen(2.24, 1.4, { px: 1024, bg: "#0b1220" }); lsc.mesh.position.set(0, 0.78, 0.035); lid.add(lsc.mesh); X.tag(lsc.mesh, "Программчлалын компьютер: шаталсан диаграмм (ногоон — гүйдлийн урсгал)");
  // процесс: 3 каскад конвейер, тэжээгч бункер, овоолго
  const CV = [{ x0: 0.0, x1: 2.4, y: 1.5 }, { x0: 1.9, x1: 4.3, y: 1.05 }, { x0: 3.8, x1: 6.2, y: 0.6 }], belts = [], rollers = [];
  CV.forEach((c, i) => { const g = new T.Group(); X.add(g, (c.x0 + c.x1) / 2, 0, -0.9); const L = c.x1 - c.x0;
    const fr = X.box(L, 0.08, 0.5, "#f59e0b", { m: 0.3 }); fr.position.y = c.y - 0.08; g.add(fr); const belt = X.box(L - 0.1, 0.03, 0.4, "#1f2937", { r: 0.9 }); belt.position.y = c.y; g.add(belt); belts.push(belt);
    [-1, 1].forEach((s) => { const r = X.cyl(0.08, 0.08, 0.46, "#9ca3af", { m: 0.7, seg: 12 }); r.rotation.x = Math.PI / 2; r.position.set(s * (L / 2 - 0.05), c.y - 0.03, 0); g.add(r); rollers.push({ r, i }); const lg2 = X.box(0.06, c.y - 0.08, 0.06, "#64748b"); lg2.position.set(s * (L / 2 - 0.2), 0, 0.2); g.add(lg2); const lg3 = lg2.clone(); lg3.position.z = -0.2; g.add(lg3); });
    const m = motorBody(X, 0.1, 0.22, "#2563eb"); m.g.position.set(L / 2 + 0.05, c.y - 0.25, 0.35); m.g.rotation.y = Math.PI / 2; g.add(m.g);
    X.tag(g, `Конвейер C${i + 1} (${i === 0 ? "тэжээх тал" : i === 2 ? "буулгах тал" : "дунд"})`); });
  const hop = X.lathe([[0.15, 0], [0.45, 0.5], [0.45, 0.65], [0.001, 0.65]], "#9ca3af", { seg: 4 }); X.add(hop, 0.35, 1.65, -0.9); X.tag(hop, "Тэжээгч бункер (Q0.3)");
  const pile = X.lathe([[0.001, 0.0], [0.6, 0.0], [0.001, 0.5]], "#57534e", { seg: 24 }); X.add(pile, 6.7, 0, -0.9); const spillP = X.lathe([[0.001, 0.0], [0.4, 0.0], [0.001, 0.3]], "#78350f", { seg: 18 }); X.add(spillP, 2.1, 0, -0.35); spillP.scale.setScalar(0.01);
  X.tag(spillP, "Асгарсан хүдэр (доод конвейер зогссон үед)");
  const oreIM = new T.InstancedMesh(new T.BoxGeometry(0.11, 0.08, 0.11), X.mat("#57534e", { r: 0.9 }), 90); X.g.add(oreIM); const m4 = new T.Matrix4();
  const pc = new T.Group(); X.add(pc, -0.4, 1.2, 0.0); const pcl = X.box(0.04, 0.04, 0.04, "#dc2626"); pc.add(pcl); X.tag(pc, "Татлагат унтраалга (I0.2, NC)");
  const cord = X.tube([[0.0, 1.75, -0.6], [6.2, 0.9, -0.6]], 0.01, "#dc2626", { seg: 4 }); X.g.add(cord);
  // насосны зумпф ба сэнс
  const sump = new T.Group(); X.add(sump, 2.2, 0, 1.9); sump.add(X.box(2.0, 0.06, 1.2, "#64748b"));
  const tankW = X.box(2.0, 1.4, 1.2, own(X, "#cbd5e1", { op: 0.25, r: 0.1 })); sump.add(tankW);
  const water = X.box(1.94, 1, 1.14, own(X, "#38bdf8", { op: 0.6, r: 0.1 })); water.position.y = 0.06; sump.add(water);
  const pumps = [0, 1].map((i) => { const p = X.cyl(0.18, 0.18, 0.5, "#0e7490", { m: 0.3 }); p.position.set(-0.5 + i * 1.0, 0.06, 0); sump.add(p); const l = lamp(X, "#22c55e", 0.05); l.g.position.set(-0.5 + i * 1.0, 1.55, 0.61); sump.add(l.g); return l; });
  [0.2, 0.5, 0.8].forEach((y) => { const pr = X.box(0.03, 0.03, 0.3, "#facc15"); pr.position.set(0.95, 0.06 + y * 1.3, 0); sump.add(pr); });
  X.tag(sump, "Зумпф: 2 насос, түвшний дамжуулагч 4–20 мА, LL/HH хөвүүр");
  const fanG = new T.Group(); X.add(fanG, 5.6, 0, 1.9); fanG.add(X.cyl(0.6, 0.6, 0.5, "#94a3b8", { open: true, side: 2, m: 0.5 })); fanG.children[0].rotation.x = Math.PI / 2; fanG.children[0].position.set(0, 0.7, -0.25);
  const blades = new T.Group(); blades.position.set(0, 0.7, 0); fanG.add(blades); for (let i = 0; i < 6; i++) { const b = X.box(0.08, 0.5, 0.02, "#1f2937"); b.geometry.translate(0, 0.25, 0); b.rotation.z = i / 6 * TAU; b.rotation.y = 0.3; blades.add(b); }
  const gasS = X.device({ w: 0.5, h: 0.4, d: 0.2, color: "#facc15", screen: { w: 0.4, h: 0.16, y: 0.26, bg: "#111827", px: 160 } }); X.add(gasS.g, 4.7, 1.0, 1.6); X.tag(gasS.g, "Метан мэдрэгч (0–5 % CH₄, 4–20 мА)");
  X.tag(fanG, "Хэсгийн агааржуулалтын сэнс (урсгалын реле I0.2)");
  const lblT = X.label("", [2.2, 2.5, -0.9]), lblS = X.label("", [2.2, 1.9, 1.9]);

  /* ---- ladder зурах ---- */
  const lay = (n) => n.t === "c" ? { w: 1, h: 1 } : n.t === "s" ? n.c.reduce((a, c) => { const q = lay(c); return { w: a.w + q.w, h: Math.max(a.h, q.h) }; }, { w: 0, h: 1 }) : n.c.reduce((a, c) => { const q = lay(c); return { w: Math.max(a.w, q.w), h: a.h + q.h }; }, { w: 0, h: 0 });
  function drawNet(c, n, x, y, w, cw, ch, pin, selLeaf) {
    const on = "#22c55e", off = "#64748b", ln = (x1, y1, x2, y2, p) => { c.strokeStyle = p ? on : off; c.lineWidth = p ? 4 : 2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    if (n.t === "c") {
      const cx = x + cw / 2, cy = y + ch / 2, hw = cw * 0.18; ln(x, cy, cx - hw, cy, pin); ln(cx + hw, cy, x + w * cw, cy, n.on);
      c.strokeStyle = n.cl ? on : "#e2e8f0"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - hw, cy - 14); c.lineTo(cx - hw, cy + 14); c.moveTo(cx + hw, cy - 14); c.lineTo(cx + hw, cy + 14); c.stroke();
      if (n.k === "NC") { c.beginPath(); c.moveTo(cx - hw - 4, cy + 14); c.lineTo(cx + hw + 4, cy - 14); c.stroke(); }
      if (n.k === "P") txt(c, "P", cx, cy, { f: FONT(13, 800), a: "center", c: "#fbbf24" });
      if (n.k === "GE" || n.k === "LE") { c.fillStyle = "#0b1220"; c.fillRect(cx - hw + 2, cy - 12, hw * 2 - 4, 24); txt(c, n.k === "GE" ? "≥" : "≤", cx, cy, { f: FONT(16, 800), a: "center", c: n.cl ? on : "#e2e8f0" }); }
      txt(c, n.k === "GE" || n.k === "LE" ? `${n.a} ${n.k === "GE" ? "≥" : "≤"} ${n.v}` : n.a, cx, cy - 24, { f: FONT(14, 700), a: "center", c: "#cbd5e1" });
      if (n === selLeaf) { c.strokeStyle = "#facc15"; c.lineWidth = 2; c.strokeRect(x + 4, y + 2, cw - 8, ch - 4); }
      return;
    }
    if (n.t === "s") { let xx = x, p = pin; n.c.forEach((k, i) => { const q = lay(k), last = i === n.c.length - 1, ww = last ? w - (xx - x) / cw : q.w; drawNet(c, k, xx, y, ww, cw, ch, p, selLeaf); p = k.on; xx += q.w * cw; }); if (!n.c.length) ln(x, y + ch / 2, x + w * cw, y + ch / 2, pin); return; }
    let yy = y; const ys = []; n.c.forEach((k) => { drawNet(c, k, x, yy, w, cw, ch, pin, selLeaf); ys.push(yy + ch / 2); yy += lay(k).h * ch; });
    ln(x, ys[0], x, ys[ys.length - 1], pin); ln(x + w * cw, ys[0], x + w * cw, ys[ys.length - 1], n.on);
  }
  function drawLadder() {
    const c = lsc.ctx, W = lsc.W, H = lsc.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    txt(c, `${task().n} · CPU ${cpu ? "RUN" : "STOP"} · скан ${X.p.scan} мс`, 14, 18, { f: FONT(17, 800), c: cpu ? "#86efac" : "#fca5a5" });
    const cw = 92, ch = 54, x0 = 46, coilX = W - 150; let y = 40; const start = Math.max(0, Math.min(sel.r - 2, prog.length - 1)), selLeaf = prog[sel.r] ? ldLeaves(prog[sel.r].net)[sel.e] : null;
    c.strokeStyle = "#94a3b8"; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, 34); c.lineTo(x0, H - 6); c.moveTo(coilX + 110, 34); c.lineTo(coilX + 110, H - 6); c.stroke();
    for (let i = start; i < prog.length && y < H - 30; i++) {
      const r = prog[i], q = lay(r.net), w = Math.max(q.w, Math.floor((coilX - x0) / cw));
      if (i === sel.r) { c.fillStyle = "rgba(250,204,21,0.08)"; c.fillRect(4, y - 4, W - 8, q.h * ch + 8); }
      txt(c, String(i + 1), 8, y + ch / 2, { f: FONT(14, 800), c: "#64748b" });
      drawNet(c, r.net, x0, y, (coilX - x0) / cw, cw, ch, cpu, selLeaf);
      const p = !!r.pw && cpu, cy = y + ch / 2; c.strokeStyle = p ? "#22c55e" : "#64748b"; c.lineWidth = p ? 4 : 2; c.beginPath(); c.moveTo(coilX - 20, cy); c.lineTo(coilX + 30, cy); c.moveTo(coilX + 80, cy); c.lineTo(coilX + 110, cy); c.stroke();
      c.beginPath(); c.arc(coilX + 55, cy, 18, -1.1, 1.1); c.stroke(); c.beginPath(); c.arc(coilX + 55, cy, 18, Math.PI - 1.1, Math.PI + 1.1); c.stroke();
      const ck = r.coil.k === "OUT" ? "" : r.coil.k[0] === "T" && r.coil.k !== "TGL" ? r.coil.k : r.coil.k === "TGL" ? "T" : r.coil.k;
      if (ck) txt(c, ck.length > 1 ? ck : ck, coilX + 55, cy, { f: FONT(13, 800), a: "center", c: "#fbbf24" });
      const tmr = S?.tm[r.coil.a]; txt(c, r.coil.a + (tmr ? ` ${nf(tmr.et, 1)}/${nf(tmr.pt, 0)} с` : ""), coilX + 55, cy - 28, { f: FONT(14, 700), a: "center", c: "#e2e8f0" });
      y += q.h * ch + 12; void w;
    }
  }
  /* ---- программ, үйлдэл ---- */
  function loadProg(useRef) { const tk = task(); prog = tk.ref.map((s, i) => ldParse(!useRef && tk.bug[i] ? tk.bug[i] : s)); sel = { r: clamp(+X.p.rung - 1, 0, prog.length - 1), e: 0 }; }
  function newSim() { const tk = Object.assign({ key: X.p.task === "free" ? "conv" : X.p.task }, task()); S = makeSim(tk, prog, params()); S.cpu = cpu; if (tk.key === "pump") S.lvl = 45; X.plotClear(); tr = 0; lastTr = -1; setChart(); }
  function setChart() { const tk = task(), names = tk.trace.map((a) => `${a} ${(tk.io[a] || "").split(" ")[0]}`); X.chartCfg({ x: "t, с", y: X.p.task === "pump" ? "Дижитал сигнал · түвшин/100" : "Дижитал сигнал (цагийн диаграм)", type: "line", series: names.map((n, i) => ({ n, c: ["#2563eb", "#e11d48", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2"][i] })).concat(X.p.task === "pump" ? [{ n: "Түвшин", c: "#0f172a" }] : []), yr: [-0.2, tk.trace.length * 1.5 + 0.6], logy: false, lines: [] }); }
  function editType() { const r = prog[sel.r]; if (!r) return; const lf = ldLeaves(r.net)[sel.e]; if (!lf) return; if (lf.k === "GE" || lf.k === "LE") { X.note("Харьцуулагчийн төрлийг энд солихгүй", true); return; } lf.k = lf.k === "NO" ? "NC" : lf.k === "NC" ? "P" : "NO"; X.note(`Шат ${sel.r + 1}, элемент ${sel.e + 1}: ${lf.k === "NO" ? "—| |— NO" : lf.k === "NC" ? "—|/|— NC" : "—|P|— өсөх ирмэг"} ${lf.a}`); X.step(1); dirty = true; }
  function editAddr() { const r = prog[sel.r]; if (!r) return; const lf = ldLeaves(r.net)[sel.e]; if (!lf || lf.k === "GE" || lf.k === "LE") return; const i = ADDR.indexOf(lf.a); lf.a = ADDR[(i + 1) % ADDR.length]; X.note(`Хаяг → ${lf.a} ${task().io[lf.a] ? "(" + task().io[lf.a] + ")" : ""}`); dirty = true; }
  function download() { cpu = !cpu; if (cpu) { const src = prog.map(ldRung); prog = src.map(ldParse); newSim(); X.note("Программ ачаалагдаж CPU RUN горимд шилжлээ"); X.step(2); } else { S.cpu = false; X.note("CPU STOP — гаралтууд унтарлаа"); } X.act("run", { on: cpu, n: cpu ? "CPU STOP" : "Ачаалах ба RUN" }); dirty = true; }
  function autoCheck() {
    const R = runTests(); chk = R; X.clearRows();
    if (R.free) { X.result("Чөлөөт горим: автомат туршилтын тохиолдол тодорхойлогдоогүй — цагийн диаграммаар өөрөө шалгана."); return; }
    R.list.forEach((q) => X.row([q.n, q.exp, q.act, q.ok ? "✓" : "✗"]));
    const ok = R.list.filter((q) => q.ok).length; X.step(5);
    X.result(`<b>Автомат шалгалт: ${ok}/${R.list.length}</b> ${ok === R.list.length ? "— программ бүх тохиолдолд зөв, аюулгүй ажиллаж байна." : "— алдаатай шатыг олж засна (лавлах шийдэл = «Зөвлөмж»)."} Аюулгүй байдал: ${failSafe() ? "STOP/аваарын товч NC-ээр утасдагдаж, программд NO контактаар уншигдсан ✓" : "<b>STOP/аваарын товчны логик буруу</b>"}.`);
  }
  function failSafe() { const tk = task(); const stopA = Object.entries(tk.io).filter(([, v]) => /\(NC/.test(v)).map(([a]) => a); return prog.every((r) => ldLeaves(r.net).every((l) => !(stopA.includes(l.a) && l.k === "NC" && r.coil.k === "OUT" && /Q0\.0|M0\.0/.test(r.coil.a) && /STOP|Татлага/.test(tk.io[l.a] || "")))); }

  const I = {
    title: "PLC автоматжуулалт: шаталсан диаграмм (ladder)-аар конвейерийн шугам, насосны станцын удирдлага программчлах",
    goal: "PLC-ийн оролт/гаралтын модульд мэдрэгч, товч, контакторыг холбож скан мөчлөгийн зарчмыг ойлгох; <b>шаталсан диаграмм</b>-аар өөрийгөө барих хэлхээ, таймер (TON/TOF), тоолуур, харьцуулагч ашиглан <b>гурван конвейерийн дараалсан асаалт-зогсолт, түгжээ</b> (урсгалын эсрэг дарааллаар асаах, аваарын татлага, туузны гулсалт, цацуур бөглөрөх) болон <b>ус шавхах насосны түвшний удирдлага</b> (ажлын/нөөц насос ээлжлэх)-ыг программчилж туршин, гэмтэл оруулж аюулгүй тал руу ажиллах (fail-safe) эсэхийг шалгах.",
    kit: ["PLC-ийн сургалтын стенд (CPU, DI 16, DO 16, AI 4 модуль; Siemens S7-1200 / Mitsubishi FX төрлийн)", "Тэжээлийн блок 24 В DC", "Товч (NO/NC), аваарын мөөг товч, татлагат унтраалга", "Ойртолтын/хурдны мэдрэгч, түвшний хөвүүр, 4–20 мА түвшний дамжуулагч", "Контактор, дохионы гэрэл, дуут дохио", "Жижиг конвейер, насосны загвар", "Программчлалын компьютер"],
    theory: "<p><b>Скан мөчлөг:</b> оролт унших → программ гүйцэтгэх (дээрээс доош, зүүнээс баруун) → гаралт бичих → үйлчилгээ (1–20 мс); оролтын дүрс ≠ физик оролт (скан доторх өөрчлөлт дараагийн сканд л харагдана).</p>" +
      "<p><b>Элементүүд:</b> —| |— NO контакт, —|/|— NC, —( )— ороомог, (S)/(R) тогтоох/арилгах, P/N ирмэг. <b>Өөрийгөө барих:</b> OUT = (START + OUT)·/STOP — STOP давамгай. STOP ба аваарын товчийг <b>NC-ээр утасдана</b> — утас тасарвал зогсоно (fail-safe), программд NO контактаар уншина. Түгжээ: OUT_A зөвхөн feedback_B үед.</p>" +
      "<p><b>Таймер:</b> TON (асаалтын хоцролт), TOF (унтраалтын хоцролт), TP (импульс), PT — тохируулга; тоолуур CTU/CTD; харьцуулагч. <b>Аналог масштаб:</b> EU = lo + (raw − 5530)/(27648 − 5530)·span (4–20 мА ↔ 0–27648 тоо); &lt; 3.6 мА — утас тасарсан.</p>" +
      "<p><b>Конвейерийн дараалал:</b> урсгалын доод талаас эхэлж асаана (C3 → C2 → C1, тэжээгч хамгийн сүүлд) T<sub>асаалт</sub> (5–10 с, урьдчилсан сирентэй) хоцролтоор; зогсоохдоо дээд талаас (тэжээгч → C1 → C2 → C3) туузыг цэвэрлэх L/v хугацаагаар; аль нэг конвейер тасрахад дээд талын бүгд шууд зогсоно; туузны гулсалт — хурдны импульс &gt; 3 с алга; цацуур бөглөрөх, татлагат унтраалга → RESET хүртэл түгжигдсэн гэмтэл.</p>" +
      "<p><b>Насосны удирдлага:</b> H түвшинд асааж L-д зогсооно (гистерезис); HH — нөөц насосыг нэмнэ; мөчлөг бүрт ажлын насосыг ээлжлэх (toggle бит); LL — хуурай ажиллагаанаас хамгаалах; цагт асаах тоо хязгаартай. Булийн алгебр/Де Морган; төлөвийн машин (SFC/Grafcet); watchdog; аваарын зогсоолтод аюулгүйн реле/аюулгүйн PLC (ISO 13849 ангилал).</p>",
    safety: "Стендийн гаралтад холбогдсон тоноглол гэнэт хөдөлж болно — программ ачаалахын өмнө хүн холдуулах; аваарын зогсоолтыг программаар тойрохгүй, хатуу утсан хэлхээнд байлгах; 24 В-оос дээш хэлхээнд хүчдэлгүй холболт хийх; өөрчлөлтийг туршсаны дараа ашиглалтад оруулах.",
    steps: ["Оролт/гаралтын хаягийн хүснэгт зохиож мэдрэгч, гүйцэтгэх элементийг холбоно", "START/STOP өөрийгөө барих хэлхээг программчилж туршина", "Гурван конвейерийн дараалсан асаалтыг таймертай нэмнэ", "Зогсолтын дараалал, түгжээ, гэмтлийн санах ойг программчилна", "Насосны түвшний удирдлага, ээлжлэлтийг нэмнэ", "Гэмтэл (утас тасрах, мэдрэгч гацах) оруулж аюулгүй ажиллагааг шалган цагийн диаграммыг хадгална"],
    params: [
      { k: "task", n: "Даалгавар", opts: Object.entries(TASKS).map(([k, v]) => [k, v.n]), v: "conv" },
      { k: "sd", n: "Асаалтын хоцролт", u: "с", min: 1, max: 15, step: 0.5, v: 5 },
      { k: "ro", n: "Туузыг цэвэрлэх хоцролт", u: "с", min: 2, max: 30, step: 0.5, v: 8 },
      { k: "L", n: "Түвшин L", u: "%", min: 5, max: 50, step: 1, v: 20 },
      { k: "H", n: "Түвшин H", u: "%", min: 40, max: 90, step: 1, v: 75 },
      { k: "HH", n: "Түвшин HH", u: "%", min: 60, max: 98, step: 1, v: 88 },
      { k: "inflow", n: "Орох урсгал", u: "м³/ц", min: 0, max: 500, step: 5, v: 120 },
      { k: "scan", n: "Скан хугацаа", u: "мс", min: 1, max: 100, step: 1, v: 10 },
      { k: "fault", n: "Гэмтэл оруулах", opts: [["none", "Байхгүй"], ["stopw", "STOP утас тасарсан"], ["spd", "Хурдны/урсгалын мэдрэгч гацсан (1)"], ["weld", "Контактор наалдсан"], ["ma", "Дамжуулагч 3.2 мА"]], v: "none" },
      { k: "rung", n: "Засах шат №", min: 1, max: 17, step: 1, v: 1 },
      { k: "el", n: "Элемент №", min: 1, max: 8, step: 1, v: 1 },
      { k: "sn", n: "Мэдрэгч № (сэлгэх)", min: 1, max: 3, step: 1, v: 1 },
    ],
    actions: [{ k: "edT", n: "Элемент: NO / NC / P", icon: "shuffle" }, { k: "edA", n: "Хаяг солих", icon: "tag" }, { k: "hint", n: "Лавлах шийдэл (зөвлөмж)", icon: "eye" }, { k: "run", n: "CPU STOP", icon: "play", pri: true },
      { k: "bS", n: "START (дарж байх)", icon: "play", hold: true }, { k: "bT", n: "STOP (дарж байх)", icon: "stop", hold: true }, { k: "bE", n: "Аваар / татлага", icon: "x" }, { k: "bR", n: "RESET", icon: "reset" },
      { k: "sens", n: "Мэдрэгч сэлгэх", icon: "zap" }, { k: "chk", n: "Автомат шалгалт", icon: "check" }, { k: "step", n: "Нэг скан (STOP үед)", icon: "timer" }],
    chart: { x: "t, с", y: "Дижитал сигнал (цагийн диаграм)", type: "line", series: [{ n: "" }] },
    cols: ["Туршилтын тохиолдол", "Хүлээгдэж буй", "Бодит", "Дүн"],
    view: { pos: [0.2, 6.6, 13.6], target: [0.2, 1.2, -0.4] },
    reset() { cpu = true; chk = null; loadProg(false); newSim(); X.act("run", { on: true, n: "CPU STOP" }); X.result(null); vis(); dirty = true; },
    onParam(k, v) {
      if (k === "task") { X.clearRows(); I.reset(); X.note(`Даалгавар: ${task().n}. ${Object.keys(task().bug).length ? "Программын ноорогт алдаа бий — шалгаж засна!" : ""}`); return; }
      if (k === "rung") { sel.r = clamp(+v - 1, 0, prog.length - 1); sel.e = 0; X.setParam("el", 1); }
      if (k === "el") { const n = prog[sel.r] ? ldLeaves(prog[sel.r].net).length : 1; sel.e = clamp(+v - 1, 0, n - 1); }
      if (S) S.P = Object.assign(S.P, params());
      if (k === "fault" && v !== "none") X.note("Гэмтэл оруулав: " + ({ stopw: "STOP утас тасарсан", spd: "мэдрэгч «1»-д гацсан", weld: "контактор наалдсан", ma: "дамжуулагч 3.2 мА" }[v] || ""), true);
      if (k === "fault") X.step(5);
      dirty = true;
    },
    onAction(k, down) {
      if (!S) return;
      if (k === "bS" || k === "bT") { const b = k === "bS" ? (X.p.task === "rev" ? (down ? "FWD" : "FWD") : "START") : (X.p.task === "rev" ? "STOP" : "STOP"); S.btn[b] = down ? 1 : 0; if (X.p.task === "rev" && k === "bT" && down && S.img["Q0.0"]) {} return; }
      if (down === false) return;
      if (k === "edT") editType(); else if (k === "edA") editAddr();
      else if (k === "hint") { loadProg(true); if (cpu) newSim(); X.note("Лавлах шийдэл ачааллаа — ноорогтой харьцуулж алдааг олоорой"); dirty = true; }
      else if (k === "run") download();
      else if (k === "bE") { S.btn.ESTOP = S.btn.ESTOP ? 0 : 1; X.act("bE", { on: !!S.btn.ESTOP }); if (X.p.task === "rev") { S.btn.REV = 1; setTimeout(() => { if (S) S.btn.REV = 0; }, 600); S.btn.ESTOP = 0; X.act("bE", { on: false }); X.note("2 чиглэлтэй даалгаварт энэ товч = «Ухраах»"); } else if (X.p.task === "fan") { S.btn.PREQ = S.btn.PREQ ? 0 : 1; S.btn.ESTOP = 0; X.act("bE", { on: !S.btn.PREQ }); X.note(S.btn.PREQ ? "Тэжээлийн хүсэлт: ON" : "Тэжээлийн хүсэлт: OFF"); } else if (X.p.task === "pump") { S.btn.AUTO = S.btn.AUTO ? 0 : 1; S.btn.ESTOP = 0; X.act("bE", { on: !S.btn.AUTO }); X.note(S.btn.AUTO ? "Сонгогч: AUTO" : "Сонгогч: OFF"); } }
      else if (k === "bR") { S.btn.RESET = 1; setTimeout(() => { if (S) S.btn.RESET = 0; }, 500); if (X.p.task === "motor" || X.p.task === "rev") S.ol = 0; }
      else if (k === "sens") { const sl = task().sens || [], s = sl[(+X.p.sn - 1) % Math.max(1, sl.length)]; if (!s) return; if (s[0] === "GAS") { S.ch4 += 1.5; X.note("Хийн гаргалт: CH₄ +1.5 %", true); } else if ((X.p.task === "motor" || X.p.task === "rev") && /Дулаан/.test(s[1])) { S.ol = S.ol ? 0 : 1; X.note(S.ol ? "Дулааны реле ажиллав (NC нээгдэв)" : "Дулааны реле буцав"); } else { S.force[s[0]] = S.force[s[0]] ? 0 : 1; X.note(`${s[1]}: ${S.force[s[0]] ? "ИДЭВХТЭЙ" : "хэвийн"}`, !!S.force[s[0]]); } }
      else if (k === "chk") autoCheck();
      else if (k === "step") { if (cpu) { X.note("Нэг скан нь CPU STOP үед л ажиллана", true); return; } S.scan1(); dirty = true; X.note(`Нэг скан гүйцэтгэв (#${S.scans})`); }
      dirty = true;
    },
    tick(dt) {
      if (!S) return; S.step(dt); const I0 = S.img, tk = task();
      // цагийн диаграм (10 Гц)
      tr += dt; if (tr - lastTr >= 0.1) { lastTr = tr; tk.trace.forEach((a, i) => X.plot(i, +tr.toFixed(2), i * 1.5 + (+(I0[a] || 0)))); if (X.p.task === "pump") X.plot(tk.trace.length, +tr.toFixed(2), S.lvl / 100 * tk.trace.length * 1.5); if (tr > 60) X.chartCfg({ xr: [tr - 60, tr] }); }
      // 3D
      for (let i = 0; i < 8; i++) { ioI[i].set(!!I0["I0." + i]); ioQ[i].set(!!I0["Q0." + i]); }
      runL.set(cpu); errL.set(!!I0["M0.1"] || S.short > 0 || !!S.over);
      btnG.position.y = S.btn.START || S.btn.FWD ? 0.46 : 0.5; btnR.position.y = S.btn.STOP ? 0.46 : 0.5; eBtn.position.y = S.btn.ESTOP ? 0.55 : 0.62;
      const key = X.p.task === "free" ? "conv" : X.p.task;
      rollers.forEach(({ r, i }) => { r.rotation.y += (key === "conv" ? S.v[i] : i === 0 ? S.v[0] : 0) * dt * 8; });
      let n = 0; if (key === "conv") S.ore.forEach((o, i) => o.forEach((u) => { if (n >= 90) return; const c = CV[i]; m4.makeTranslation(lerp(c.x0 + 0.1, c.x1 - 0.1, u), c.y + 0.07, -0.9 + ((n * 37) % 7 - 3) * 0.03); oreIM.setMatrixAt(n++, m4); }));
      m4.makeScale(0, 0, 0); for (let i = n; i < 90; i++) oreIM.setMatrixAt(i, m4); oreIM.instanceMatrix.needsUpdate = true;
      spillP.scale.setScalar(Math.max(0.01, Math.min(1.6, Math.sqrt(S.spill) * 0.25)));
      water.scale.y = Math.max(0.01, S.lvl / 100 * 1.3); pumps.forEach((p, i) => p.set(!!I0["Q0." + i] && key === "pump"));
      blades.rotation.z += S.fan * dt * 18;
      if (gT(dt) || dirty) { dirty = false; drawLadder(); setL(gasS.scr, `${nf(S.ch4, 2)} %`);
        setL(lblT, key === "conv" ? `C1 ${nf(S.v[0] * 100, 0)} % · C2 ${nf(S.v[1] * 100, 0)} % · C3 ${nf(S.v[2] * 100, 0)} % · асгарсан ${S.spill}` : key === "rev" ? `Мотор ${S.v[0] > 0.05 ? "→ урагш" : S.v[0] < -0.05 ? "← ухраах" : "зогссон"}${S.short ? " · БЗ!" : ""}` : key === "motor" ? `Мотор ${nf(S.mot * 100, 0)} %${X.p.fault === "weld" ? " (K1 наалдсан!)" : ""}` : "");
        setL(lblS, key === "pump" ? `Түвшин ${nf(S.lvl, 1)} % · ${nf(S.mA, 2)} мА${S.aif ? " (ТАСАРСАН)" : ""}` : key === "fan" ? `CH₄ ${nf(S.ch4, 2)} % · сэнс ${nf(S.fan * 100, 0)} %` : ""); }
    },
    read() {
      if (!S) return []; const tk = task(), I0 = S.img, ins = Object.keys(tk.io).filter((a) => a[0] === "I").map((a) => (I0[a] ? "■" : "□")).join(""), outs = Object.keys(tk.io).filter((a) => a[0] === "Q").map((a) => (I0[a] ? "■" : "□")).join("");
      const tm = Object.entries(S.tm).filter(([, t]) => t.et > 0 || t.q).slice(0, 3).map(([a, t]) => `${a} ${nf(t.et, 1)}/${nf(t.pt, 0)}`).join(", ") || "—";
      const sl = tk.sens || [], s = sl[(+X.p.sn - 1) % Math.max(1, sl.length)];
      const r = [["CPU", cpu ? "RUN" : "STOP"], ["Оролт I0.x", ins], ["Гаралт Q0.x", outs], ["Таймер", tm], ["Скан", `${X.p.scan} мс · #${S.scans}`], ["Сонгосон шат/элемент", `${sel.r + 1}/${sel.e + 1}: ${prog[sel.r] ? ldLeaves(prog[sel.r].net)[sel.e]?.a || "—" : "—"}`], ["Мэдрэгч №" + X.p.sn, s ? s[1] : "—"]];
      if (X.p.task === "pump") r.push(["Түвшин (EU)", `${nf(S.ai0, 1)} % · raw ${S.raw} · ${nf(S.mA, 2)} мА`], ["Асаалт P1/P2", `${S.starts[0]} / ${S.starts[1]}`]);
      if (X.p.task === "fan") r.push(["CH₄", `${nf(S.ai1, 2)} % (${nf(S.mA, 2)} мА)`]);
      if (X.p.task === "conv" || X.p.task === "free") r.push(["Хүдэр: тэжээсэн/гарсан/асгарсан", `${S.fed} / ${S.out} / ${S.spill}`]);
      r.push(["Шалгалт", chk && !chk.free ? `${chk.list.filter((q) => q.ok).length}/${chk.list.length}` : "—"], ["Fail-safe утаслага", failSafe() ? "✓" : "✗"]);
      return r;
    },
    busy: () => !!S && cpu,
    snap: () => ({ prog: prog.map(ldRung), cpu }),
    load(s) { if (!s || !Array.isArray(s.prog)) return; try { prog = s.prog.map((q) => ldParse(String(q))); } catch { return; } cpu = s.cpu !== false; newSim(); S.cpu = cpu; X.act("run", { on: cpu, n: cpu ? "CPU STOP" : "Ачаалах ба RUN" }); dirty = true; },
  };
  function vis() { const k = X.p.task === "free" ? "conv" : X.p.task; sump.visible = k === "pump"; fanG.visible = gasS.g.visible = k === "fan"; }
  shadow(rack);
  return I;
};

/* ======================================================================
   7. SCADA/HMI — уурхайн ус шавхах станц ба дэд станцын диспетчерийн удирдлага
   ====================================================================== */
const SCN = { norm: "Хэвийн урсац", storm: "Аадар бороо (оргил 3×)", p2f: "Насос-2 эвдрэх", comm: "Холбоо 5 мин тасрах", stuck: "Түвшний дамжуулагч гацах" };
const PRI = { E: ["Яаралтай", "#dc2626"], H: ["Өндөр", "#ea580c"], L: ["Бага", "#ca8a04"] };
// Modbus RTU асуулгын хугацаа: 9600 бод, 11 бит/байт, эргэх хугацаа 50 мс, радио хоцрол 100 мс
const DEVS = [["RTU-1 (насосны станц)", 40], ["IED-1 (оролт 6 кВ)", 20], ["IED-2 (фидерүүд)", 24]].map(([n, regs]) => { const b = 8 + 5 + 2 * regs, tt = b * 11 / 9600 + 0.05 + 0.1; return { n, regs, b, tt }; });
const POLLC = DEVS.reduce((a, d) => a + d.tt, 0);

ME.scada = (X) => {
  const R = rng(4242), gT = gate(4), gM = gate(3);
  let S = null, V = null, dirty = true, conn = false, hmiOn = true, sel = -1, selT = 0, lastPlot = -1, rowsN = 0, floodNoted = false;
  const nP = () => +X.p.nP, Hp = () => +X.p.Hr, Qr = () => +X.p.Qr;
  const LL = () => Math.max(3, +X.p.L - 12);
  // насосны муруй H = H0·(1 − (Q/Qmax)²), H0 = 1.35·H_н; хоолойн эсэргүүцэл k·Q² (нийтлэг өргөх хоолой)
  const pc = () => { const H0 = 1.35 * Hp(), Qm = Qr() / Math.sqrt(1 - 1 / 1.35), k = 0.1 * Hp() / (Qr() * Qr()); return { H0, Qm, k }; };
  const hgeo = (lvl) => Math.max(0, +X.p.depth - 8 * lvl / 100);
  function opPoint(n, lvl) { const { H0, Qm, k } = pc(), hg = hgeo(lvl); if (n <= 0 || H0 <= hg) return { q: 0, H: hg, hg }; const q = Math.sqrt((H0 - hg) / (H0 / (Qm * Qm) + k * n * n)); return { q, H: hg + k * (n * q) ** 2, hg }; }
  const etaP = (q) => clamp(0.78 * (1 - (q / Qr() - 1) ** 2), 0.15, 0.78);
  const Prated = () => 1000 * 9.81 * Qr() / 3600 * Hp() / 0.78 / 1000; // кВт (босоо ам)
  const hourOf = (t) => ((8 * 3600 + t) / 3600) % 24;
  const tariff = (t) => { if (X.p.tar === "flat") return [220, "Тогтмол"]; const h = hourOf(t); return h >= 23 || h < 7 ? [120, "Шөнө"] : h >= 17 ? [380, "Оргил"] : [220, "Өдөр"]; };
  const clock = (t) => fmtT(8 * 3600 + t);
  const scaleOK = () => +X.p.rawLo === 5530 && +X.p.rawHi === 27648;
  const toEU = (raw) => (raw - +X.p.rawLo) / (+X.p.rawHi - +X.p.rawLo) * 100;
  const pollEff = () => Math.max(+X.p.poll, POLLC);

  function newState() {
    S = { t: 0, lvl: 45, t0: 0, scen: X.p.scen, pumps: [0, 1, 2, 3].map(() => ({ run: 0, tSt: 0, fts: 0, trip: 0, fail: 0, v: 0, q: 0, P: 0, I: 0, starts: 0, shut: 0, warn: 0 })),
      cmd: [0, 0, 0, 0], vM: [0, 0, 0, 0], nd: 0, ndT: 0, order: [0, 1, 2, 3], kwh: 0, cost: 0, vol: 0, hourC: [], hourK: [], pAcc: 0, polls: 0, to: 0, stuckV: null, lvlP: 45, mA: 11.2,
      qin: 0, qout: 0, over: 0, overT: 0, fb: 0, ev: 0, al: {}, rate: [], resp: [], chat: 0, chatK: {}, hist: { n: 0, st: 0, last: null, lt: 0 }, flat: [], qIn10: 0, log: [] };
    V = { ts: -1e9, lvl: null, mA: null, q: "—", p: S.pumps.map(() => ({ run: 0, trip: 0, fts: 0, v: 0, I: 0 })), qout: 0, lshh: 0, bus: 6.1, inc: 0 };
    rowsN = 0; floodNoted = false; lastPlot = -1;
  }
  // ---- орох урсгал (сценари)
  function inflow(t) {
    const b = +X.p.Qb * (1 + 0.1 * Math.sin(TAU * hourOf(t) / 24 - 1.2)), dt0 = t - S.t0;
    let f = 1; if (S.scen === "storm") f += 2 * Math.exp(-(((dt0 - 5400) / 2700) ** 2));
    return b * f * (1 + 0.03 * Math.sin(t / 97) + 0.02 * Math.sin(t / 31));
  }
  const commDown = () => S.scen === "comm" && S.t - S.t0 > 1200 && S.t - S.t0 < 1500;
  const stuckOn = () => S.scen === "stuck" && S.t - S.t0 > 600;

  // ---- PLC-ийн орон нутгийн автомат удирдлага (насосны шат дараалал)
  function autoLevels() {
    const L = +X.p.L, H = +X.p.H, HH = +X.p.HH, st = [H, (H + HH) / 2, HH - 1, Math.min(99, HH + 2)], sp = [L, L + 5, L + 10, L + 15];
    if (X.p.mode === "tou" && X.p.tar === "tou") { const h = hourOf(S.t); if (h >= 23 || h < 7) st[0] = Math.min(H, L + 12); else if (h >= 17) { st[0] = Math.max(H, HH - 7); st[1] = HH - 4; st[2] = HH - 1; } }
    return { st, sp };
  }
  function plc(h) {
    const P = S.pumps, n = nP(), lv = S.lvlP, auto = X.p.mode !== "man" || S.fb;
    const avail = S.order.filter((i) => i < n && !P[i].trip && !P[i].fts && +X.p.loto !== i + 1);
    const { st, sp } = autoLevels();
    if (auto) {
      S.ndT += h;
      if (S.nd < avail.length && lv >= st[S.nd] && S.ndT > 30) { S.nd++; S.ndT = 0; }
      else if (S.nd > 0 && lv <= sp[S.nd - 1]) { S.nd--; S.ndT = 0; if (S.nd === 0) S.order.push(S.order.shift()); }
      S.nd = Math.min(S.nd, avail.length);
    }
    const lshh = S.lvl >= 92, lsll = S.lvl <= 3;
    for (let i = 0; i < 4; i++) {
      const p = P[i]; if (i >= n) { p.run = 0; p.v = 0; continue; }
      let want = auto ? (avail.indexOf(i) >= 0 && avail.indexOf(i) < S.nd ? 1 : 0) : S.cmd[i];
      if (lshh && !p.trip && +X.p.loto !== i + 1) want = 1;           // хатуу утастай LSHH хөвүүр
      if (lsll || lv <= LL() - 2 || +X.p.loto === i + 1 || p.trip) want = 0; // хуурай ажиллагааны түгжээ, LOTO
      if (want && !p.run) { p.tSt += h; if (p.fail) { if (p.tSt > 10 && !p.fts) { p.fts = 1; } } else if (p.tSt > 3) { p.run = 1; p.starts++; p.tSt = 0; } }
      if (!want) { p.run = 0; p.tSt = 0; if (!auto) p.fts = 0; }
      const vt = auto || lshh ? (p.run ? 1 : 0) : S.vM[i];
      p.v = clamp(p.v + clamp(vt - p.v, -h / 20, h / 20), 0, 1);
    }
    if (S.scen === "p2f" && S.t - S.t0 > 900 && n > 1 && !P[1].fail) { P[1].fail = 1; if (P[1].run) { P[1].trip = 1; P[1].run = 0; } }
  }
  function proc(h) {
    const P = S.pumps, neff = P.reduce((a, p) => a + (p.run ? p.v : 0), 0), op = opPoint(neff, S.lvl), rho = 1000, g = 9.81;
    let qout = 0, pel = 0;
    P.forEach((p) => {
      if (!p.run) { p.q = 0; p.P = 0; p.I = 0; return; }
      p.q = op.q * p.v; qout += p.q;
      const ps = p.v < 0.05 ? 0.45 * Prated() : rho * g * (p.q / 3600) * op.H / etaP(p.q) / 1000;
      p.P = ps / 0.95; p.I = p.P * 1000 / (SQ3 * 6000 * 0.88); pel += p.P;
      if (p.v < 0.1) { p.shut += h; if (p.shut > 300 && !p.warn) { p.warn = 1; X.note("Анхааруул: насос хаалттай ажиллаад 5 минут — ус халж, тоног төхөөрөмж эвдэрнэ. Хаалтыг нээх эсвэл зогсоо."); } } else p.shut = 0;
    });
    const qin = inflow(S.t); S.qin = qin; S.qout = qout; S.op = op;
    S.lvl = S.lvl + (qin - qout) / 3600 / +X.p.Vs * 100 * h;
    if (S.lvl >= 100) { S.lvl = 100; S.overT += h; if (!S.over) { S.over = 1; X.note(`ҮЕР! Зумпф халив (${clock(S.t)}) — ус насосны танхим руу орж байна.`); X.row([clock(S.t), "LT-101", "100 %", "—", "ЗУМПФ ХАЛИВ", PRI.E[0], "—"]); } }
    S.lvl = Math.max(0, S.lvl);
    const [tf] = tariff(S.t), e = pel * h / 3600; S.kwh += e; S.cost += e * tf; S.vol += qout * h / 3600;
    const hi = Math.floor(S.t / 3600); S.hourC[hi] = (S.hourC[hi] || 0) + e * tf; S.hourK[hi] = tf;
    S.pel = pel;
    // дамжуулагч: үймээн ±, долгион; гацвал утга хөлдөнө
    const meas = S.lvl + 0.25 * R.g() + 0.35 * Math.sin(TAU * S.t / 40);
    if (stuckOn()) { if (S.stuckV == null) S.stuckV = meas; } else S.stuckV = null;
    const lm = S.stuckV ?? meas; S.lvlP = clamp(lm, 0, 100); S.mA = 4 + 16 * S.lvlP / 100;
  }
  // ---- SCADA асуулга
  function poll() {
    S.polls++;
    if (commDown()) { S.to += 3; return; }
    let ok = false; for (let k = 0; k < 3 && !ok; k++) { if (R() > 0.015) ok = true; else S.to++; }
    if (!ok) return;
    const raw = Math.round(S.mA / 20 * 27648), eu = toEU(raw);
    V.ts = S.t; V.raw = raw; V.mA = S.mA; V.lvl = eu; V.q = S.mA < 3.6 || S.mA > 21 ? "BAD" : "GOOD";
    S.pumps.forEach((p, i) => { const v = V.p[i]; v.run = p.run; v.trip = p.trip; v.fts = p.fts; v.v = p.v; v.I = p.I * (1 + 0.01 * R.g()); v.q = p.q; });
    V.qout = S.qout * (1 + 0.01 * R.g()); V.lshh = S.lvl >= 92 ? 1 : 0; V.bus = 6.1 - 0.0004 * S.pumps.reduce((a, p) => a + p.I, 0) + 0.01 * R.g(); V.inc = S.pumps.reduce((a, p) => a + p.I, 0) + 6;
    // түүхийн сан: онцгой тохиолдлын зурвас (exception deadband)
    const hs = S.hist; hs.n++; if (hs.last == null || Math.abs(eu - hs.last) >= +X.p.hdb || S.t - hs.lt >= 600) { hs.st++; hs.last = eu; hs.lt = S.t; }
    // хөдөлгөөнгүй утга (гацсан дамжуулагч) хайх: 10 мин
    S.flat.push([S.t, eu]); while (S.flat.length && S.t - S.flat[0][0] > 600) S.flat.shift();
    alarms(eu);
  }
  // ---- дохиоллын хөдөлгүүр (ISA-18.2): босго, зурвас (deadband), хоцролт (on-delay)
  function alm(key, tag, cond, clr, msg, pri, val) {
    const a = S.al[key] || (S.al[key] = { act: 0, pend: -1, on: [], ack: 1, t: 0 }), dl = +X.p.adl;
    if (!a.act) { if (cond) { if (a.pend < 0) a.pend = S.t; if (S.t - a.pend >= dl) raise(a, key, tag, msg, pri, val); } else a.pend = -1; }
    else if (clr) { a.act = 0; a.pend = -1; }
  }
  function raise(a, key, tag, msg, pri, val) {
    a.act = 1; a.ack = 0; a.t = S.t; a.rt = performance.now(); a.pri = pri; a.msg = msg; a.tag = tag; a.pend = -1; S.ev++;
    const b = Math.floor(S.t / 600); S.rate[b] = (S.rate[b] || 0) + 1;
    a.on.push(S.t); while (a.on.length && S.t - a.on[0] > 60) a.on.shift(); if (a.on.length >= 3 && !S.chatK[key]) { S.chatK[key] = 1; S.chat++; }
    S.log.push({ t: S.t, tag, msg, pri, key }); if (S.log.length > 60) S.log.shift();
    if (rowsN < 80) { rowsN++; X.row([clock(S.t), tag, val, V.q, msg, PRI[pri][0], "үгүй"]); }
    else if (!floodNoted) { floodNoted = true; X.row([clock(S.t), "—", "—", "—", "ДОХИОЛЛЫН ҮЕР: үлдсэн дохиоллыг зөвхөн тоолно", "—", "—"]); X.note("Дохиоллын үер: оператор чухал дохиоллыг ялгаж чадахгүй боллоо. Зурвас, хоцролтыг тохируул."); }
  }
  function alarms(eu) {
    const db = +X.p.adb, L = +X.p.L, H = +X.p.H, HH = +X.p.HH, v = nf(eu, 1) + " %";
    if (V.q === "GOOD") {
      alm("HH", "LT-101", eu >= HH, eu < HH - db, `Түвшин HH ≥ ${HH} %`, "E", v);
      alm("H", "LT-101", eu >= H, eu < H - db, `Түвшин H ≥ ${H} %`, "L", v);
      alm("L", "LT-101", eu <= L, eu > L + db, `Түвшин L ≤ ${L} %`, "L", v);
      alm("LL", "LT-101", eu <= LL(), eu > LL() + db, `Түвшин LL ≤ ${LL()} %`, "H", v);
    }
    alm("BAD", "LT-101", V.q === "BAD", V.q !== "BAD", "Мэдрэгчийн гэмтэл (NAMUR NE43)", "H", nf(V.mA, 2) + " мА");
    const anyRun = V.p.some((p) => p.run && p.v > 0.5), fl = S.flat.length > 200 && S.flat[S.flat.length - 1][0] - S.flat[0][0] > 590 ? Math.max(...S.flat.map((p) => p[1])) - Math.min(...S.flat.map((p) => p[1])) : 9;
    alm("FLAT", "LT-101", (anyRun || S.qin > 0) && fl < 0.05, fl > 0.2, "Утга 10 мин хөдлөөгүй — дамжуулагч гацсан уу?", "H", v);
    alm("LSHH", "LSHH-101", V.lshh === 1, V.lshh === 0, V.lvl != null && V.lvl < H ? "HH хөвүүр ажиллав — LT-101-тэй зөрчилтэй!" : "HH хөвүүр ажиллав (хатуу утастай нөөц)", "E", V.lshh ? "1" : "0");
    V.p.forEach((p, i) => { if (i >= nP()) return; alm("TRIP" + i, `P-10${i + 1}`, !!p.trip, !p.trip, "Таслуур тасарсан (хамгаалалт)", "H", "TRIP"); alm("FTS" + i, `P-10${i + 1}`, !!p.fts, !p.fts, "Асаалт амжилтгүй (санал хариугүй 10 с)", "H", "0"); });
  }

  /* ---------------------- 3D: удирдлагын өрөө + насосны станц ---------------------- */
  const desk = X.rbox(7.0, 0.1, 2.0, 0.04, "#cbd5e1", { r: 0.6 }); X.add(desk, -3.7, -0.1, 0.9);
  const mons = [[-6.0, 0.45, 0.42], [-3.7, 0.15, 0.0], [-1.4, 0.4, -0.38]].map(([x, z, ry]) => { const m = X.monitor({ w: 2.15, h: 1.3 }); X.add(m.g, x, 0, z, ry); return m; });
  X.tag(mons[0].mesh, "HMI-1: мнемосхем (зумпф, насос, хаалт, өргөх хоолой)"); X.tag(mons[1].mesh, "HMI-2: дохиоллын жагсаалт ба тренд"); X.tag(mons[2].mesh, "HMI-3: дэд станцын нэг шугамын схем, холбооны статистик");
  const kb = X.rbox(1.3, 0.05, 0.42, 0.02, "#1f2937"); X.add(kb, -3.7, 0, 1.45); const mouse = X.rbox(0.14, 0.05, 0.22, 0.03, "#1f2937"); X.add(mouse, -2.75, 0, 1.45);
  // насосны станц (уурхайн ёроол): шал, хад, зумпф
  const SX = 2.9, SZ = -1.3;
  const slab = X.box(7.6, 0.12, 3.6, "#9ca3af", { r: 0.9 }); X.add(slab, SX + 0.9, -0.12, SZ);
  const wall = X.box(7.6, 5.4, 0.4, "#6b6257", { r: 1 }); X.add(wall, SX + 0.9, -0.12, SZ - 2.0); X.tag(wall, "Уурхайн хана — өргөх хоолой гадаргуу руу");
  const ledge = X.box(7.6, 0.18, 1.0, "#57534e", { r: 1 }); X.add(ledge, SX + 0.9, 5.1, SZ - 1.7);
  const sumpG = new T.Group(); X.add(sumpG, SX - 1.6, 0, SZ);
  const glassM = own(X, "#cbd5e1", { r: 0.1, op: 0.22 }), waterM = own(X, "#2b6f9e", { r: 0.15, op: 0.78 });
  const sw = 2.4, sh = 1.7, sd = 2.4;
  [[sw, sh, 0.06, 0, sd / 2], [sw, sh, 0.06, 0, -sd / 2], [0.06, sh, sd, -sw / 2, 0], [0.06, sh, sd, sw / 2, 0]].forEach(([w, hh, d, x, z]) => { const p = X.box(w, hh, d, glassM); p.position.set(x, 0, z); sumpG.add(p); });
  const water = X.box(sw - 0.1, 1, sd - 0.1, waterM); sumpG.add(water); X.tag(water, "Зумпф — ус хуримтлагдах сав (V_max)");
  const ltG = X.cyl(0.05, 0.05, 0.5, "#f59e0b", { m: 0.4 }); ltG.position.set(-sw / 2 + 0.25, sh, -sd / 2 + 0.25); sumpG.add(ltG); X.tag(ltG, "LT-101 — түвшний дамжуулагч 4–20 мА");
  const flt = X.sphere(0.07, "#ef4444"); flt.position.set(sw / 2 - 0.25, sh * 0.92, sd / 2 - 0.3); sumpG.add(flt); X.tag(flt, "LSHH-101 — HH хөвүүр (хатуу утастай нөөц хамгаалалт)");
  const puddle = X.cyl(1, 1, 0.02, waterM, { seg: 32 }); puddle.position.set(SX + 0.4, 0.0, SZ + 0.9); puddle.scale.set(0.01, 1, 0.01); X.g.add(puddle);
  // насосны агрегатууд
  const pumpG = [0, 1, 2, 3].map((i) => {
    const g = new T.Group(), x = SX + 0.4 + i * 1.15; X.add(g, x, 0, SZ + 0.3);
    const mb = motorBody(X, 0.22, 0.62, "#2f6f9f", { shaftL: 0.2 }); mb.g.rotation.y = Math.PI / 2; mb.g.position.set(0, 0, 0.55); g.add(mb.g);
    const vol = X.cyl(0.3, 0.3, 0.2, "#0e7490", { m: 0.3, seg: 24 }); vol.rotation.x = Math.PI / 2; vol.position.set(0, 0.34, -0.1); g.add(vol);
    const col = rod(X, 0.07, "#64748b", { m: 0.6 }); seg(col, 0, 0.64, -0.1, 0, 5.2, -1.85); g.add(col);
    const vb = X.box(0.26, 0.26, 0.14, "#1f2937"); vb.position.set(0, 1.2, -0.42); g.add(vb);
    const hw = X.cyl(0.13, 0.13, 0.03, "#dc2626", { m: 0.3 }); hw.rotation.x = Math.PI / 2; hw.position.set(0, 1.33, -0.32); g.add(hw);
    const suc = rod(X, 0.06, "#64748b", { m: 0.6 }); seg(suc, 0, 0.34, -0.2, -(x - (SX - 1.6)) + 1.25, 0.34, -0.2); g.add(suc);
    const lp = lamp(X, "#22c55e", 0.06); lp.g.position.set(0.3, 0.9, 0.3); g.add(lp.g);
    const fl = pulses(X, [[x, 0.64, SZ + 0.2], [x, 5.2, SZ - 1.55]], 10, 0.05, "#7dd3fc"); X.g.add(fl.mesh);
    X.tag(vol, `P-10${i + 1} — төвөөс зугтах насос, 6 кВ хөдөлгүүр`); X.tag(vb, `V-10${i + 1} — даралтын шугамын хаалт (байрлалын мэдрэгчтэй)`);
    const lb = X.label(`P-10${i + 1}`, [x, 1.75, SZ + 0.3]);
    return { g, shaft: mb.shaft, hw, lp, fl, lb };
  });
  // RTU шүүгээ + антенн, радио холбоо
  const rtu = cabinet(X, 0.8, 1.5, 0.5, "#d4d9df"); X.add(rtu, SX + 4.4, 0, SZ - 0.9); X.tag(rtu, "RTU/PLC шүүгээ: Modbus RTU, радио модем, UPS");
  const ant = rod(X, 0.025, "#94a3b8", { m: 0.7 }); seg(ant, SX + 4.4, 1.5, SZ - 0.9, SX + 4.4, 4.4, SZ - 0.9); X.g.add(ant);
  const rtuL = lamp(X, "#22c55e", 0.05); rtuL.g.position.set(SX + 4.25, 1.25, SZ - 0.64); X.g.add(rtuL.g);
  // бороо: үүл + дуслууд (InstancedMesh, матрицыг л шинэчилнэ)
  const cloud = new T.Group(); X.add(cloud, SX - 1.6, 5.9, SZ); const cm = own(X, "#64748b", { r: 1 });
  [[0, 0, 0, 0.7], [0.7, -0.1, 0.2, 0.55], [-0.7, -0.1, -0.1, 0.6], [0.2, 0.25, -0.3, 0.5]].forEach(([x, y, z, r]) => { const s = X.sphere(r, cm, { seg: 14 }); s.position.set(x, y, z); cloud.add(s); });
  const NR = 140, rainM = new T.InstancedMesh(new T.BoxGeometry(0.012, 0.22, 0.012), basic(X, { c: "#93c5fd", op: 0.8 }), NR), m4 = new T.Matrix4();
  const drops = Array.from({ length: NR }, (_, i) => [(R() - 0.5) * 2.2, 5.6 - R() * 4, (R() - 0.5) * 2.2, 4 + R() * 2]); X.g.add(rainM); rainM.position.set(SX - 1.6, 0, SZ);
  const lblS = X.label("", [SX - 1.6, 2.35, SZ]), lblQ = X.label("", [SX + 2.1, 5.65, SZ - 1.6]), lblR = X.label("", [SX + 4.4, 4.75, SZ - 0.9]);
  // HMI overlay
  const ov = X.overlay({ title: "HMI — мнемосхем", w: 340, h: 226, onClose: () => { hmiOn = false; X.act("hmi", { on: false }); } });

  /* ---------------------- HMI зурах ---------------------- */
  const BG = "#d4d4d8", INK = "#18181b", DIM = "#52525b";
  const qCol = (q) => q === "GOOD" ? "#15803d" : q === "BAD" ? "#c026d3" : "#0891b2";
  function topBar(c, W, title) {
    c.fillStyle = "#3f3f46"; c.fillRect(0, 0, W, 46);
    txt(c, title, 16, 23, { f: FONT(22, 800), c: "#f4f4f5" });
    const [tf, tn] = tariff(S.t); txt(c, `${clock(S.t)} · ${{ man: "ГАР (зайнаас)", auto: "АВТОМАТ", tou: "АВТОМАТ + ТАРИФ" }[X.p.mode]}${S.fb ? " · ОРОН НУТГИЙН" : ""} · ${tn} ${tf} ₮`, W - 14, 23, { f: FONT(22, 700), c: "#e4e4e7", a: "right" });
  }
  function q() { return !conn ? "—" : S.t - V.ts > Math.max(3 * pollEff(), 15) ? "STALE" : V.q; }
  function banner(c, W, H) {
    const un = Object.values(S.al).filter((a) => a.act && !a.ack).sort((a, b) => "EHL".indexOf(a.pri) - "EHL".indexOf(b.pri));
    c.fillStyle = un.length ? (Math.floor(performance.now() / 500) % 2 ? PRI[un[0].pri][1] : "#3f3f46") : "#3f3f46"; c.fillRect(0, H - 40, W, 40);
    txt(c, un.length ? `▲ ${un[0].tag}: ${un[0].msg}   (хүлээн зөвшөөрөөгүй: ${un.length})` : "Хүлээн зөвшөөрөөгүй дохиолол алга", 14, H - 20, { f: FONT(22, 800), c: "#fafafa" });
  }
  function drawMimic(c, W, H) {
    c.fillStyle = BG; c.fillRect(0, 0, W, H); topBar(c, W, "УС ШАВХАХ СТАНЦ — МНЕМОСХЕМ");
    const qq = q(), lv = conn && V.lvl != null ? V.lvl : null, x0 = 40, y0 = 150, w = 250, h = 330;
    c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(x0, y0, w, h);
    if (lv != null) { const f = clamp(lv, 0, 100) / 100; c.fillStyle = qq === "GOOD" ? "#60a5fa" : "#a1a1aa"; c.fillRect(x0 + 3, y0 + h - h * f, w - 6, h * f); }
    [["HH", +X.p.HH, "#dc2626"], ["H", +X.p.H, "#ca8a04"], ["L", +X.p.L, "#ca8a04"], ["LL", LL(), "#ea580c"]].forEach(([n, v, cc]) => { const y = y0 + h - h * v / 100; c.strokeStyle = cc; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke(); c.setLineDash([]); txt(c, `${n} ${v}`, x0 + w + 6, y, { f: FONT(20, 800), c: cc }); });
    txt(c, "LT-101", x0, y0 - 64, { f: FONT(23, 800), c: DIM });
    txt(c, lv != null ? `${nf(lv, 1)} %` : "— %", x0, y0 - 30, { f: FM(40), c: qq === "GOOD" ? INK : qCol(qq) });
    chip(c, qq, x0 + 180, y0 - 30, qCol(qq), "#fff", 20);
    if (conn && V.lvl != null) txt(c, `raw ${V.raw} · ${nf(V.mA, 2)} мА`, x0, y0 + h + 22, { f: FONT(20, 700), c: DIM });
    // насос, хаалт, өргөх хоолой
    const n = nP(), hx = 400, gap = Math.min(150, 560 / n);
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(x0 + w, y0 + h - 30); c.lineTo(hx + gap * (n - 1) + 40, y0 + h - 30); c.stroke();
    c.beginPath(); c.moveTo(hx - 20, 92); c.lineTo(W - 30, 92); c.stroke(); txt(c, "→ ГАДАРГУУ (өргөх хоолой)", W - 34, 72, { f: FONT(20, 800), c: DIM, a: "right" });
    txt(c, `FT-101 ${conn ? nf(V.qout, 0) : "—"} м³/ц`, hx - 10, 122, { f: FM(26), c: qq === "STALE" ? qCol("STALE") : INK });
    for (let i = 0; i < n; i++) {
      const p = V.p[i], x = hx + gap * i, y = y0 + h - 70, live = conn;
      c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y0 + h - 30); c.lineTo(x, y + 34); c.moveTo(x, y - 34); c.lineTo(x, 92); c.stroke();
      c.beginPath(); c.arc(x, y, 34, 0, TAU); c.fillStyle = !live ? "#a1a1aa" : p.trip || p.fts ? (Math.floor(performance.now() / 400) % 2 ? "#dc2626" : "#fecaca") : p.run ? "#16a34a" : "#e4e4e7"; c.fill(); c.lineWidth = 3; c.stroke();
      c.fillStyle = INK; c.beginPath(); c.moveTo(x - 12, y - 18); c.lineTo(x + 20, y); c.lineTo(x - 12, y + 18); c.closePath(); c.fill();
      const vy = 230, vo = p.v > 0.95, vc = p.v < 0.05; c.fillStyle = vo ? "#16a34a" : vc ? "#e4e4e7" : "#facc15"; c.beginPath(); c.moveTo(x - 18, vy - 14); c.lineTo(x + 18, vy + 14); c.lineTo(x + 18, vy - 14); c.lineTo(x - 18, vy + 14); c.closePath(); c.fill(); c.stroke();
      txt(c, `P-10${i + 1}`, x, y + 56, { f: FONT(23, 800), a: "center" });
      txt(c, live ? `${nf(p.I, 1)} А` : "—", x, y + 80, { f: FM(22), a: "center", c: DIM });
      txt(c, `V ${live ? nf(p.v * 100, 0) : "—"}%`, x + 24, vy, { f: FONT(18, 700), c: DIM });
      if (+X.p.loto === i + 1) chip(c, "LOTO", x - 30, y - 52, "#7c3aed", "#fff", 18);
      if (sel === i) { c.strokeStyle = "#eab308"; c.lineWidth = 4; c.setLineDash([7, 5]); c.strokeRect(x - 50, y - 50, 100, 100); c.setLineDash([]); }
    }
    banner(c, W, H);
  }
  function drawAlarms(c, W, H) {
    c.fillStyle = BG; c.fillRect(0, 0, W, H); topBar(c, W, "ДОХИОЛОЛ · ТРЕНД");
    const k = kpi(); txt(c, `10 мин: ${k.r10} · дундаж ${nf(k.ph, 1)}/ц · идэвхтэй ${k.act} · удаан ${k.stand} · чичиргээт ${S.chat}${k.flood ? " · ҮЕР!" : ""}`, 14, 66, { f: FONT(22, 800), c: k.flood ? "#dc2626" : INK });
    const L = S.log.slice(-10).reverse(); L.forEach((e, i) => { const y = 98 + i * 27, a = S.al[e.key]; c.fillStyle = PRI[e.pri][1]; c.fillRect(14, y - 10, 10, 20);
      txt(c, `${clock(e.t)}  ${e.tag}  ${e.msg}`, 32, y, { f: FONT(21, a && a.act && !a.ack ? 800 : 600), c: a && a.act ? INK : DIM }); txt(c, a && a.ack ? "✓" : "", W - 20, y, { f: FONT(21, 800), a: "right", c: "#15803d" }); });
    // мини тренд (сүүлийн 2 цаг)
    const pts = trend.slice(-120); gplot(c, 0, 370, W, H - 410, [{ pts, c: "#2563eb", w: 3 }], { fs: 14, yr: [0, 100], xr: pts.length ? [pts[0][0], Math.max(pts[0][0] + 10, pts[pts.length - 1][0])] : [0, 120], lines: [{ y: +X.p.HH, c: "#dc2626" }, { y: +X.p.H, c: "#ca8a04" }, { y: +X.p.L, c: "#ca8a04" }], bg: "#f4f4f5" });
    banner(c, W, H);
  }
  function drawSLD(c, W, H) {
    c.fillStyle = BG; c.fillRect(0, 0, W, H); topBar(c, W, "ДЭД СТАНЦ 35/6 кВ · ХОЛБОО");
    const live = conn && q() !== "STALE", n = nP();
    c.strokeStyle = INK; c.lineWidth = 4;
    const br = (x, y, on, trip) => { c.fillStyle = trip ? "#dc2626" : on ? "#dc2626" : "#16a34a"; c.fillRect(x - 14, y - 14, 28, 28); c.strokeRect(x - 14, y - 14, 28, 28); };
    c.beginPath(); c.moveTo(120, 60); c.lineTo(120, 110); c.stroke(); br(120, 124, true); c.beginPath(); c.arc(120, 170, 20, 0, TAU); c.stroke(); c.beginPath(); c.arc(120, 196, 20, 0, TAU); c.stroke();
    txt(c, "T1 35/6 кВ", 150, 182, { f: FONT(21, 800) }); c.beginPath(); c.moveTo(120, 216); c.lineTo(120, 250); c.stroke();
    c.lineWidth = 8; c.beginPath(); c.moveTo(60, 255); c.lineTo(W - 320, 255); c.stroke(); c.lineWidth = 4;
    txt(c, `6 кВ шин: ${live ? nf(V.bus, 2) : "—"} кВ · оролт ${live ? nf(V.inc, 0) : "—"} А`, 60, 232, { f: FONT(21, 800), c: live ? INK : qCol("STALE") });
    for (let i = 0; i < n; i++) { const x = 130 + i * 150, p = V.p[i]; c.beginPath(); c.moveTo(x, 255); c.lineTo(x, 300); c.stroke(); br(x, 314, !!p.run, !!p.trip); c.beginPath(); c.moveTo(x, 328); c.lineTo(x, 380); c.stroke(); c.beginPath(); c.arc(x, 404, 24, 0, TAU); c.stroke(); txt(c, "M", x, 404, { f: FONT(20, 800), a: "center" });
      txt(c, `Q${i + 1}${p.trip ? " TRIP" : ""}`, x + 22, 314, { f: FONT(20, 800), c: p.trip ? "#dc2626" : INK }); txt(c, live ? `${nf(p.I, 1)} А` : "—", x, 448, { f: FM(21), a: "center", c: DIM }); }
    txt(c, "Улаан = тогтсон (залгаатай), ногоон = салсан", 60, 485, { f: FONT(18, 600), c: DIM });
    const x2 = W - 300; txt(c, "Modbus RTU · радио", x2, 70, { f: FONT(22, 800) });
    DEVS.forEach((d, i) => txt(c, `${d.n.split(" ")[0]}: ${d.regs} рег · ${nf(d.tt * 1000, 0)} мс`, x2, 100 + i * 24, { f: FONT(20, 700), c: DIM }));
    txt(c, `Мөчлөг Σ = ${nf(POLLC, 2)} с`, x2, 180, { f: FONT(21, 800) }); txt(c, `Тохиргоо: ${X.p.poll} с${+X.p.poll < POLLC ? " (хэт богино!)" : ""}`, x2, 204, { f: FONT(20, 700), c: +X.p.poll < POLLC ? "#dc2626" : DIM });
    txt(c, `Асуулга ${S.polls} · timeout ${S.to}`, x2, 228, { f: FONT(20, 700), c: DIM }); txt(c, `Наслалт ${conn && V.ts > -1e8 ? nf(S.t - V.ts, 0) : "—"} с`, x2, 252, { f: FONT(20, 700), c: q() === "STALE" ? "#0891b2" : DIM });
    banner(c, W, H);
  }
  const trend = [];
  function kpi() {
    const b = Math.floor(S.t / 600), r10 = S.rate[b] || 0, hrs = Math.max(S.t / 3600, 1 / 6), act = Object.values(S.al).filter((a) => a.act), stand = act.filter((a) => S.t - a.t > 1800).length;
    const flood = S.rate.some((v) => v > 10), rs = S.resp.length ? S.resp.reduce((a, v) => a + v, 0) / S.resp.length : null;
    const pri = { E: 0, H: 0, L: 0 }; S.log.forEach((e) => pri[e.pri]++);
    return { r10, ph: S.ev / hrs, act: act.length, stand, flood, rs, pri };
  }
  function drawAll() {
    if (!conn) { mons.forEach((m, i) => { const c = m.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, m.W, m.H); txt(c, "SCADA: холбогдоогүй", m.W / 2, m.H / 2 - 20, { f: FONT(40, 800), c: "#94a3b8", a: "center" }); txt(c, "«Холбох / асуулга» товч", m.W / 2, m.H / 2 + 30, { f: FONT(26, 700), c: "#64748b", a: "center" }); m.refresh(); }); }
    else { drawMimic(mons[0].ctx, mons[0].W, mons[0].H); drawAlarms(mons[1].ctx, mons[1].W, mons[1].H); drawSLD(mons[2].ctx, mons[2].W, mons[2].H); mons.forEach((m) => m.refresh()); }
    if (hmiOn) { const i = { mimic: 0, alarm: 1, sld: 2 }[X.p.scr] || 0; compact(ov.ctx, ov.W, ov.H, i); ov.title(["HMI-1 — мнемосхем", "HMI-2 — дохиолол", "HMI-3 — дэд станц, холбоо"][i]); }
  }
  // 340 px-ийн overlay-д зориулсан товч дэлгэц (3D дэлгэцүүд дэлгэрэнгүй хувилбартай)
  function compact(c, W, H, i) {
    c.fillStyle = BG; c.fillRect(0, 0, W, H); const qq = q();
    c.fillStyle = "#3f3f46"; c.fillRect(0, 0, W, 22); const [tf, tn] = tariff(S.t);
    txt(c, `${clock(S.t)} · ${{ man: "ГАР", auto: "АВТО", tou: "АВТО+ТАРИФ" }[X.p.mode]}${S.fb ? " (орон нутгийн)" : ""} · ${tn} ${tf}₮`, 8, 11, { f: FONT(11.5, 700), c: "#f4f4f5" });
    chip(c, conn ? (commDown() ? "COMM ✗" : "COMM ✓") : "ХОЛБООГҮЙ", W - 88, 11, conn && !commDown() ? "#15803d" : "#dc2626", "#fff", 10);
    if (!conn) { txt(c, "«Холбох / асуулга» товчийг дар", W / 2, H / 2, { f: FONT(14, 800), c: DIM, a: "center" }); return; }
    if (i === 0) {
      const x0 = 12, y0 = 56, w = 74, h = 120, lv = V.lvl;
      txt(c, "LT-101", x0, 34, { f: FONT(11, 800), c: DIM }); txt(c, lv != null ? `${nf(lv, 1)} %` : "—", x0 + 44, 34, { f: FM(14), c: qq === "GOOD" ? INK : qCol(qq) }); chip(c, qq, x0 + 112, 34, qCol(qq), "#fff", 9);
      c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x0, y0, w, h); if (lv != null) { const f = clamp(lv, 0, 100) / 100; c.fillStyle = qq === "GOOD" ? "#60a5fa" : "#a1a1aa"; c.fillRect(x0 + 2, y0 + h - h * f, w - 4, h * f); }
      [["HH", +X.p.HH, "#dc2626"], ["H", +X.p.H, "#ca8a04"], ["L", +X.p.L, "#ca8a04"]].forEach(([n, v, cc]) => { const y = y0 + h - h * v / 100; c.strokeStyle = cc; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke(); c.setLineDash([]); txt(c, n, x0 + w + 3, y, { f: FONT(10, 800), c: cc }); });
      txt(c, `FT-101 ${nf(V.qout, 0)} м³/ц`, 120, 52, { f: FONT(12, 800), c: qq === "STALE" ? qCol("STALE") : INK });
      const n = nP(), gap = Math.min(56, 200 / n);
      for (let k = 0; k < n; k++) { const p = V.p[k], x = 132 + gap * k, y = 140;
        c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 66); c.lineTo(x, y - 15); c.stroke();
        c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fillStyle = p.trip || p.fts ? (Math.floor(performance.now() / 400) % 2 ? "#dc2626" : "#fecaca") : p.run ? "#16a34a" : "#e4e4e7"; c.fill(); c.stroke();
        c.fillStyle = p.v > 0.95 ? "#16a34a" : p.v < 0.05 ? "#e4e4e7" : "#facc15"; c.beginPath(); c.moveTo(x - 8, 88); c.lineTo(x + 8, 102); c.lineTo(x + 8, 88); c.lineTo(x - 8, 102); c.closePath(); c.fill(); c.stroke();
        txt(c, `P${k + 1}`, x, y, { f: FONT(11, 800), a: "center" }); txt(c, p.trip ? "TRIP" : p.fts ? "FTS" : `${nf(p.I, 0)} А`, x, y + 24, { f: FONT(10.5, 700), a: "center", c: p.trip || p.fts ? "#dc2626" : DIM });
        if (sel === k) { c.strokeStyle = "#eab308"; c.setLineDash([4, 3]); c.strokeRect(x - 21, y - 21, 42, 42); c.setLineDash([]); } if (+X.p.loto === k + 1) txt(c, "LOTO", x, y - 24, { f: FONT(9.5, 800), a: "center", c: "#7c3aed" }); }
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(120, 66); c.lineTo(W - 10, 66); c.stroke();
    } else if (i === 1) {
      const k = kpi(); txt(c, `10 мин: ${k.r10} · ${nf(k.ph, 1)}/ц · чичиргээт ${S.chat}${k.flood ? " · ҮЕР" : ""}`, 8, 36, { f: FONT(11.5, 800), c: k.flood ? "#dc2626" : INK });
      S.log.slice(-8).reverse().forEach((e, j) => { const y = 54 + j * 18, a = S.al[e.key]; c.fillStyle = PRI[e.pri][1]; c.fillRect(8, y - 6, 6, 12);
        txt(c, `${clock(e.t)} ${e.tag} ${e.msg}`.slice(0, 48), 18, y, { f: FONT(10.5, a && a.act && !a.ack ? 800 : 600), c: a && a.act ? INK : DIM }); });
    } else {
      const live = qq !== "STALE"; txt(c, `6 кВ шин ${live ? nf(V.bus, 2) : "—"} кВ · оролт ${live ? nf(V.inc, 0) : "—"} А`, 8, 38, { f: FONT(12, 800), c: live ? INK : qCol("STALE") });
      V.p.slice(0, nP()).forEach((p, k) => txt(c, `Q${k + 1}: ${p.trip ? "TRIP" : p.run ? "залгаатай" : "салсан"} · ${nf(p.I, 1)} А`, 8, 60 + k * 18, { f: FONT(11.5, 700), c: p.trip ? "#dc2626" : INK }));
      txt(c, `Мөчлөг Σ ${nf(POLLC, 2)} с · тохиргоо ${X.p.poll} с`, 8, 140, { f: FONT(11.5, 700), c: +X.p.poll < POLLC ? "#dc2626" : DIM });
      txt(c, `Асуулга ${S.polls} · timeout ${S.to} · наслалт ${nf(S.t - V.ts, 0)} с`, 8, 158, { f: FONT(11.5, 700), c: DIM });
    }
    const un = Object.values(S.al).filter((a) => a.act && !a.ack).sort((a, b) => "EHL".indexOf(a.pri) - "EHL".indexOf(b.pri));
    c.fillStyle = un.length ? (Math.floor(performance.now() / 500) % 2 ? PRI[un[0].pri][1] : "#3f3f46") : "#3f3f46"; c.fillRect(0, H - 24, W, 24);
    txt(c, un.length ? `▲ ${un[0].tag}: ${un[0].msg} (${un.length})`.slice(0, 52) : "Хүлээн зөвшөөрөөгүй дохиолол алга", 8, H - 12, { f: FONT(11, 800), c: "#fafafa" });
  }
  /* ---------------------- график ---------------------- */
  function setChart() {
    const gv = X.p.gv;
    if (gv === "tr") { X.chartCfg({ x: "t, мин", y: "Түвшин, % · урсгал, % (ΣQ_н)", type: "line", series: [{ n: "Түвшин (бодит)", c: "#2563eb" }, { n: "Түвшин (SCADA)", c: "#94a3b8" }, { n: "Q_орох", c: "#16a34a" }, { n: "ΣQ_насос", c: "#ea580c" }], lines: [{ y: +X.p.HH, n: "HH", c: "#dc2626" }, { y: +X.p.H, n: "H", c: "#ca8a04" }, { y: +X.p.L, n: "L", c: "#ca8a04" }], yr: [0, 110], xr: null });
      trend.forEach(([t, l]) => X.plot(0, t, l)); }
    else if (gv === "hq") { const { H0, Qm, k } = pc(), hg = hgeo(S ? S.lvl : 50), mx = Qm * nP() * 1.05;
      X.chartCfg({ x: "Q, м³/ц", y: "H, м", type: "line", series: [1, 2, 3, 4].filter((n) => n <= nP()).map((n) => ({ n: `${n} насос`, c: ["#2563eb", "#16a34a", "#ea580c", "#9333ea"][n - 1] })).concat([{ n: "Системийн муруй", c: "#111827" }]), lines: [{ y: hg, n: "h_геом", c: "#64748b" }], yr: [0, H0 * 1.1], xr: [0, mx] });
      for (let n = 1; n <= nP(); n++) { const pts = []; for (let i = 0; i <= 40; i++) { const qq = Qm * n * i / 40; pts.push([qq, H0 * (1 - (qq / n / Qm) ** 2)]); } X.plotSet(n - 1, pts); }
      const sp = []; for (let i = 0; i <= 40; i++) { const qq = mx * i / 40; sp.push([qq, hg + k * qq * qq]); } X.plotSet(nP(), sp); }
    else if (gv === "al") { X.chartCfg({ x: "10 минутын цонх", y: "Дохиолол / 10 мин", type: "bar", series: [], lines: [{ y: 1, n: "≈ 6/ц (EEMUA)", c: "#16a34a" }, { y: 10, n: "Үер > 10", c: "#dc2626" }], yr: null, xr: null }); bars(); }
    else { X.chartCfg({ x: "Цаг", y: "Зардал, ₮/ц", type: "bar", series: [], lines: [], yr: null, xr: null }); bars(); }
  }
  function bars() {
    if (!S) return; const gv = X.p.gv;
    if (gv === "al") { const b = Math.floor(S.t / 600), L = []; for (let i = Math.max(0, b - 11); i <= b; i++) { const v = S.rate[i] || 0; L.push([clock(i * 600), v, v > 10 ? "#dc2626" : v > 1 ? "#ea580c" : "#16a34a"]); } X.bars(L); }
    else if (gv === "en") { const b = Math.floor(S.t / 3600), L = []; for (let i = Math.max(0, b - 23); i <= b; i++) { const tf = S.hourK[i] || tariff(i * 3600)[0]; L.push([String(Math.floor(hourOf(i * 3600))).padStart(2, "0"), Math.round(S.hourC[i] || 0), tf >= 380 ? "#dc2626" : tf <= 120 ? "#2563eb" : "#64748b"]); } X.bars(L); }
  }
  function report() {
    const k = kpi(), [tf] = tariff(S.t), qq = q();
    X.row([clock(S.t), "LT-101", conn && V.lvl != null ? nf(V.lvl, 1) + " %" : "—", qq, `бодит ${nf(S.lvl, 1)} %`, "—", "—"]);
    X.row([clock(S.t), "FT-101", conn ? nf(V.qout, 0) + " м³/ц" : "—", qq, `Q_орох ${nf(S.qin, 0)} м³/ц`, "—", "—"]);
    X.result(`<b>Тайлан ${clock(S.t)}:</b> дохиолол ${S.ev} (дундаж ${nf(k.ph, 1)}/ц; EEMUA 191: ≤ 6/ц хүлээн зөвшөөрөгдөх, ≤ 12 удирдах боломжтой), чичиргээт ${S.chat}, ${k.flood ? "<b>үер илэрсэн</b>" : "үер байхгүй"}; хариу өгөх хугацаа ${k.rs != null ? nf(k.rs, 1) + " с" : "—"}.<br>
      Шавхсан ${nf(S.vol, 0)} м³, ${nf(S.kwh, 0)} кВт·ц (${nf(S.kwh / Math.max(S.vol, 1), 3)} кВт·ц/м³; онол ρgH/(3.6·10⁶·η) = ${nf(9.81 * 1000 * (S.op ? S.op.H : Hp()) / 3.6e6 / 0.74, 3)}), зардал ${nf(S.cost / 1000, 1)} мян.₮ (тариф жишээ: шөнө 120 / өдөр 220 / оргил 380 ₮/кВт·ц). ${S.over ? "<b>Зумпф халисан!</b>" : "Халилт гараагүй."}<br>
      Масштаб: ${scaleOK() ? "LT-101 зөв (raw 5530–27648 → 0–100 %)" : `<b>LT-101 буруу</b> (raw ${X.p.rawLo}–${X.p.rawHi}) — 4 мА-д ${nf(toEU(5530), 1)} % харуулна`}. Түүхийн сан: ${S.hist.n} түүвэр → ${S.hist.st} бичлэг (шахалт ${nf(S.hist.n / Math.max(1, S.hist.st), 1)}:1).`);
    X.step(3);
  }
  function selfCheck() { if (conn && scaleOK()) X.step(0); if (conn) X.step(1); if (+X.p.adb > 0 && +X.p.adl > 0) X.step(2); }

  /* ---------------------- instance ---------------------- */
  const I = {
    title: "SCADA автоматжуулалт: уурхайн ус шавхах станц ба дэд станцын диспетчерийн удирдлага — таг, мнемосхем, дохиолол, тренд, холбоо",
    goal: "PLC/RTU-ээс Modbus-оор ирэх өгөгдлийг <b>таг</b> болгон тодорхойлж (хаяг, масштаб, нэгж) <b>мнемосхем</b> дээр насос, хаалт, түвшин, таслуурын төлөвийг харуулах; <b>дохиоллын босго, хоцролт, зурвас (deadband), зэрэглэл</b>-ийг тохируулж дохиоллын үерийг багасгах; тренд, түүхийн сангийн бичлэгийг тохируулах; үерийн ус орох нөхцөлд насосуудыг зайнаас/автоматаар удирдан <b>зумпфийг халихаас сэргийлж эрчим хүчний зардлыг багасгах</b>; холбоо тасрах, мэдрэгч гэмтэх үеийн өгөгдлийн чанарын тэмдэглэгээг таних.",
    kit: ["SCADA сервер, операторын ажлын станц (HMI)", "PLC/RTU (Modbus TCP/RTU), сүлжээний свич, радио модем", "Түвшний дамжуулагч (4–20 мА), зарцуулалт, даралт, гүйдлийн мэдрэгч, хаалтын байрлал", "Насосны агрегат 3 ш (6 кВ/0.4 кВ), дэд станцын ячейкууд (IED)", "UPS", "Дохиоллын хэвлэгч/самбар"],
    theory: "<p><b>Таг:</b> хаяг (Modbus holding/input register 4xxxx/3xxxx, coil 0xxxx), өгөгдлийн төрөл, масштаб: EU = EU<sub>lo</sub> + (raw − raw<sub>lo</sub>)/(raw<sub>hi</sub> − raw<sub>lo</sub>)·(EU<sub>hi</sub> − EU<sub>lo</sub>). 4–20 мА — «амьд тэг» (S7: 4 мА = 5530, 20 мА = 27648). NAMUR NE43: &lt; 3.6 мА эсвэл &gt; 21 мА = мэдрэгчийн гэмтэл → чанар <b>BAD</b>.</p>" +
      "<p><b>Асуулга (polling):</b> мөчлөг = Σ(хүсэлт + хариу + эргэх хугацаа) төхөөрөмж бүрээр; timeout/давталт; өгөгдлийн наслалт &gt; 3 мөчлөг → <b>STALE</b>; өөрчлөлтөөр мэдээлэх (report-by-exception) зурвастай. Энд 9600 бод радио: Σ ≈ " + POLLC.toFixed(2) + " с.</p>" +
      "<p><b>Дохиолол (ISA-18.2 / EEMUA 191):</b> HH/H/L/LL босго, гистерезис (зурвас 1–2 % хүрээ) ба хоцролт (5–30 с) — чичиргээг (chattering) зогсооно; зэрэглэл: яаралтай ≈ 5 %, өндөр 15 %, бага 80 %; үзүүлэлт: нэг операторт дунджаар ≤ 6 дохиолол/ц (≤ 12 удирдах боломжтой), 10 минутад &gt; 10 бол <b>үер</b>, удаан идэвхтэй (standing) дохиолол; first-out, түр хойшлуулах (shelving), хүлээн зөвшөөрөх.</p>" +
      "<p><b>Түүхийн сан:</b> тогтмол түүвэр ба онцгой тохиолдлын/шахалтын (swinging-door) зурвас; тагийн хадгалах эзэлхүүн.</p>" +
      "<p><b>Процесс:</b> зумпф dV/dt = Q<sub>орох</sub>(t) − ΣQ<sub>насос</sub>; насосны Q нь H–Q муруй ба статик өргөлт (h<sub>геом</sub> = уурхайн гүн − түвшин) + үрэлт k·Q²-ийн огтлолцлоор; зэрэгцээ насосны урсгал шугаман бусаар нэмэгдэнэ; P = ρ·g·Q·H/η; хувийн зарцуулалт кВт·ц/м³; халих хүртэлх хугацаа = (V<sub>max</sub> − V)/(Q<sub>орох</sub> − Q<sub>гарах</sub>).</p>" +
      "<p><b>Удирдлагын горим:</b> Орон нутгийн / Зайнаас / Автомат; тушаал–санал хариуны хяналт (t с-д ажиллаж буй дохио ирэхгүй бол «асаалт амжилтгүй»); түгжээ (төвөөс зугтах насосыг хаалттай асаана, LL-д хуурай ажиллахгүй). Сонгоод-гүйцэтгэх (select-before-operate). <b>Эрчим хүч:</b> зумпфийн багтаамжийг ашиглан шөнийн хямд тарифаар шавхах (түвшний хязгаар дотор). <b>Аюулгүй байдал:</b> хэрэглэгчийн эрх, аудитын бүртгэл, сүлжээний сегментчлэл (IEC 62443).</p>",
    safety: "Зайнаас асаахын өмнө газар дээр хүн ажиллаж буй эсэхийг (local lock-out) шалгах; дохиоллыг шалтгааныг тогтоолгүй хүлээн зөвшөөрч арилгахгүй; аваарын үед гар удирдлагын журам; хандалтын эрх, нууц үгийг бусдад дамжуулахгүй.",
    steps: ["Төхөөрөмжийн регистрийн хүснэгтээр тагуудыг үүсгэж масштаблана", "Мнемосхем дээр объектуудыг тагтай холбоно", "Дохиоллын босго, хоцролт, зурвас, зэрэглэлийг тохируулна", "Тренд, түүхийн бичлэгийг тохируулна", "Хэвийн ба аадар борооны хувилбарт насосуудыг удирдан түвшинг барина", "Холбоо тасрах, мэдрэгчийн гэмтлийн үеийн үйлдлийг гүйцэтгэж дохиоллын үзүүлэлтийг үнэлнэ"],
    params: [
      { k: "scen", n: "Хувилбар", opts: Object.entries(SCN), v: "norm" },
      { k: "mode", n: "Удирдлагын горим", opts: [["man", "Гар (зайнаас)"], ["auto", "Автомат түвшний удирдлага"], ["tou", "Автомат + тарифын оновчлол"]], v: "auto" },
      { k: "tar", n: "Тариф", opts: [["flat", "Тогтмол"], ["tou", "Цагийн бүсчилсэн (жишээ)"]], v: "tou" },
      { k: "nP", n: "Насосны тоо", min: 2, max: 4, step: 1, v: 3 },
      { k: "Qr", n: "Насосны нэрлэсэн Q", u: "м³/ц", min: 200, max: 800, step: 10, v: 400 },
      { k: "Hr", n: "Насосны нэрлэсэн H", u: "м", min: 80, max: 300, step: 5, v: 150 },
      { k: "Qb", n: "Суурь урсац", u: "м³/ц", min: 50, max: 1500, step: 10, v: 360 },
      { k: "Vs", n: "Зумпфийн эзэлхүүн", u: "м³", min: 1000, max: 20000, step: 250, v: 6000 },
      { k: "depth", n: "Уурхайн гүн (өргөлт)", u: "м", min: 50, max: 400, step: 5, v: 150 },
      { k: "poll", n: "Асуулгын мөчлөг", u: "с", min: 0.5, max: 30, step: 0.5, v: 2 },
      { k: "adb", n: "Дохиоллын зурвас (deadband)", u: "% хүрээ", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "adl", n: "Дохиоллын хоцролт", u: "с", min: 0, max: 60, step: 1, v: 0 },
      { k: "L", n: "Түвшин L", u: "%", min: 10, max: 40, step: 1, v: 20 },
      { k: "H", n: "Түвшин H", u: "%", min: 45, max: 85, step: 1, v: 70 },
      { k: "HH", n: "Түвшин HH", u: "%", min: 70, max: 97, step: 1, v: 85 },
      { k: "hdb", n: "Түүхийн сангийн зурвас", u: "%", min: 0, max: 2, step: 0.1, v: 0.5 },
      { k: "rawLo", n: "LT-101 масштаб: raw_lo", opts: [["0", "0 (0 мА)"], ["5530", "5530 (4 мА)"]], v: "0" },
      { k: "rawHi", n: "LT-101 масштаб: raw_hi", opts: [["27648", "27648 (20 мА, S7)"], ["32767", "32767 (int16 дээд)"]], v: "27648" },
      { k: "pp", n: "Сонгох насос №", min: 1, max: 4, step: 1, v: 1 },
      { k: "loto", n: "Орон нутгийн түгжээ (LOTO)", opts: [["0", "Байхгүй"], ["1", "P-101"], ["2", "P-102"], ["3", "P-103"], ["4", "P-104"]], v: "0" },
      { k: "fbk", n: "Холбоо тасрахад PLC-ийн автомат", opts: [["on", "Идэвхтэй (60 с дараа)"], ["off", "Идэвхгүй"]], v: "on" },
      { k: "acc", n: "Хугацааны хурдасгал", opts: [["10", "×10"], ["60", "×60 (1 с = 1 мин)"], ["300", "×300"], ["900", "×900"]], v: "60" },
      { k: "scr", n: "HMI цонх", opts: [["mimic", "Мнемосхем"], ["alarm", "Дохиолол, тренд"], ["sld", "Дэд станц, холбоо"]], v: "mimic" },
      { k: "gv", n: "График", opts: [["tr", "Тренд: түвшин, урсгал"], ["hq", "H–Q муруй, ажлын цэг"], ["al", "Дохиолол / 10 мин"], ["en", "Эрчим хүчний зардал / цаг"]], v: "tr" },
    ],
    actions: [{ k: "conn", n: "Холбох / асуулга", icon: "zap", pri: true }, { k: "sel", n: "Насос сонгох (SBO)", icon: "search" }, { k: "start", n: "Асаах", icon: "play" }, { k: "stop", n: "Зогсоох", icon: "stop" },
      { k: "valve", n: "Хаалт нээх / хаах", icon: "shuffle" }, { k: "ack", n: "Дохиолол хүлээн зөвшөөрөх", icon: "check" }, { k: "inj", n: "Хувилбарыг одоо эхлүүлэх", icon: "bolt" }, { k: "hmi", n: "HMI цонх", icon: "eye", on: true }, { k: "rep", n: "Тайлан / тренд экспорт", icon: "dl" }],
    chart: { x: "t, мин", y: "Түвшин, % · урсгал, % (ΣQ_н)", type: "line", series: [{ n: "Түвшин (бодит)" }] },
    cols: ["Цаг", "Таг", "Утга", "Чанар", "Дохиолол", "Зэрэглэл", "Хүлээн зөвшөөрсөн"],
    view: { pos: [0.6, 7.8, 15.8], target: [0.4, 1.7, -0.9] },
    reset() { conn = false; sel = -1; trend.length = 0; newState(); X.plotClear(); setChart(); X.act("conn", { on: false, n: "Холбох / асуулга" }); X.act("hmi", { on: hmiOn }); ov.show(hmiOn); X.result(null); dirty = true; drawAll(); },
    onParam(k, v) {
      if (k === "scen") { S.scen = v; S.t0 = S.t; S.stuckV = null; S.pumps.forEach((p) => { p.fail = 0; }); X.note(`Хувилбар: ${SCN[v]} — ${clock(S.t)}-аас эхэлнэ.${v === "comm" ? " 20 минутын дараа холбоо 5 мин тасарна." : v === "p2f" ? " 15 минутын дараа P-102 эвдэрнэ." : v === "stuck" ? " 10 минутын дараа LT-101 гацна." : v === "storm" ? " Оргил ≈ 1.5 цагийн дараа." : ""}`); }
      if (k === "rawLo" || k === "rawHi") { X.note(scaleOK() ? "LT-101 масштаб зөв: 4 мА → 0 %, 20 мА → 100 %." : `LT-101: raw ${X.p.rawLo}–${X.p.rawHi} → 4 мА-д ${nf(toEU(5530), 1)} %, 20 мА-д ${nf(toEU(27648), 1)} % харуулна.`); }
      if (k === "mode") { S.fb = 0; if (v === "man") { S.cmd = S.pumps.map((p) => p.run); S.vM = S.pumps.map((p) => (p.v > 0.5 ? 1 : 0)); } X.note(`Горим: ${{ man: "гар (зайнаас) — насосыг сонгоод асаана", auto: "автомат", tou: "автомат + тариф (шөнө шавхаж, оргилд зумпфийн нөөцийг ашиглана)" }[v]}`); }
      if (k === "loto" && v !== "0") X.note(`P-10${v} орон нутгийн түгжээтэй (засварчин ажиллаж байна) — зайнаас асаах боломжгүй.`);
      if (k === "pp") sel = -1;
      selfCheck(); if (["gv", "nP", "Qr", "Hr", "depth", "L", "H", "HH"].includes(k)) setChart(); dirty = true;
    },
    onAction(k) {
      const i = +X.p.pp - 1;
      if (k === "conn") { conn = !conn; X.act("conn", { on: conn, n: conn ? "Холбоо салгах" : "Холбох / асуулга" }); if (conn) { S.pAcc = pollEff(); X.note(`Modbus асуулга эхлэв: ${DEVS.length} төхөөрөмж, мөчлөг ≥ ${nf(POLLC, 2)} с.${scaleOK() ? "" : " LT-101-ийн масштабыг регистрийн хүснэгттэй тулгаж шалга!"}`); } selfCheck(); }
      else if (k === "hmi") { hmiOn = !hmiOn; ov.show(hmiOn); X.act("hmi", { on: hmiOn }); }
      else if (k === "ack") { const now = performance.now(); let n = 0; Object.values(S.al).forEach((a) => { if (!a.ack) { a.ack = 1; n++; S.resp.push((now - a.rt) / 1000); } }); X.note(n ? `${n} дохиолол хүлээн зөвшөөрөв — шалтгааныг тогтоосон уу?` : "Хүлээн зөвшөөрөх дохиолол алга."); if (n) X.row([clock(S.t), "—", "—", "—", `${n} дохиолол`, "—", `тийм (${nf(S.resp[S.resp.length - 1], 1)} с)`]); if (S.scen === "comm" || S.scen === "stuck") X.step(5); }
      else if (k === "inj") { I.onParam("scen", X.p.scen); }
      else if (k === "rep") report();
      else if (["sel", "start", "stop", "valve"].includes(k)) {
        if (!conn) { X.note("SCADA холбогдоогүй байна."); return; }
        if (commDown()) { X.note("Холбоо тасарсан — тушаал RTU-д хүрэхгүй (timeout)."); return; }
        if (i >= nP()) { X.note(`P-10${i + 1} суурилуулаагүй (насосны тоо ${nP()}).`); return; }
        if (k === "sel") { sel = i; selT = performance.now(); X.note(`P-10${i + 1} сонгогдлоо — 15 секундэд тушаалаа өгнө (select-before-operate).`); return; }
        if (X.p.mode !== "man" && !S.fb) { X.note("Автомат горимд PLC насосыг удирдаж байна — гар горимд шилжүүл."); return; }
        if (sel !== i || performance.now() - selT > 15000) { X.note("Эхлээд насосыг сонго (SBO) — сонголт 15 с хүчинтэй."); sel = -1; return; }
        const p = S.pumps[i];
        if (k === "start") { if (+X.p.loto === i + 1) { X.note(`P-10${i + 1}: орон нутгийн түгжээ — тушаал хүлээж авсангүй.`); return; } if (p.v > 0.05 || S.vM[i]) { X.note("Түгжээ: төвөөс зугтах насосыг хаалттай асаана — эхлээд хаалтыг хаа."); return; } if (S.lvlP <= LL()) { X.note("Түгжээ: түвшин LL — хуурай ажиллахгүй."); return; } S.cmd[i] = 1; p.fts = 0; X.note(`P-10${i + 1} асаах тушаал → санал хариуг 10 с хүлээнэ.`); }
        else if (k === "stop") { S.cmd[i] = 0; S.vM[i] = 0; X.note(`P-10${i + 1} зогсоох тушаал.`); }
        else if (k === "valve") { S.vM[i] = S.vM[i] ? 0 : 1; X.note(`V-10${i + 1} ${S.vM[i] ? "нээх" : "хаах"} тушаал (20 с).`); }
        sel = -1; X.step(4);
      }
      dirty = true;
    },
    tick(dt) {
      const acc = +X.p.acc, simDt = Math.min(dt, 0.1) * acc, n = Math.max(1, Math.ceil(simDt / 1)), h = simDt / n;
      for (let s = 0; s < n; s++) {
        S.t += h; plc(h); proc(h);
        if (conn) { S.pAcc += h; while (S.pAcc >= pollEff()) { S.pAcc -= pollEff(); poll(); } const age = S.t - V.ts; alm("COMM", "RTU-1", age > Math.max(3 * pollEff(), 15), age < pollEff() * 1.5, "Холбоо тасарсан (timeout)", "H", nf(age, 0) + " с"); }
        // холбоо тасарснаас 60 с-ийн дараа PLC орон нутгийн автомат руу
        const lost = commDown() || !conn; if (X.p.mode === "man" && X.p.fbk === "on" && commDown() && S.t - V.ts > 60 && !S.fb) { S.fb = 1; X.note("Холбоогүй 60 с → PLC орон нутгийн автомат горимд шилжив (fallback)."); } if (S.fb && !lost && X.p.mode === "man" && S.t - V.ts < 5) { S.fb = 0; S.cmd = S.pumps.map((p) => p.run); S.vM = S.pumps.map((p) => (p.v > 0.5 ? 1 : 0)); X.note("Холбоо сэргэв — гар горим үргэлжилнэ."); }
        const mn = Math.floor(S.t / 60); if (mn !== lastPlot) { lastPlot = mn; const tot = nP() * Qr(); trend.push([mn, +S.lvl.toFixed(2)]); if (trend.length > 600) trend.shift(); if (X.p.gv === "tr") { X.plot(0, mn, +S.lvl.toFixed(2)); X.plot(1, mn, conn && V.lvl != null ? +V.lvl.toFixed(2) : NaN); X.plot(2, mn, +(S.qin / tot * 100).toFixed(1)); X.plot(3, mn, +(S.qout / tot * 100).toFixed(1)); } if (mn % 10 === 0) bars(); if (S.scen === "storm" && S.t - S.t0 > 3 * 3600 && !S.over) X.step(4); }
      }
      // 3D
      const fl = S.lvl / 100; water.scale.y = Math.max(0.01, fl * (sh - 0.1)); water.position.y = 0.02;
      puddle.scale.set(0.01 + Math.min(1.6, S.overT / 1800), 1, 0.01 + Math.min(1.2, S.overT / 2400));
      S.pumps.forEach((p, i) => { const pg = pumpG[i]; pg.g.visible = i < nP(); pg.lb.show(i < nP()); if (i >= nP()) { pg.fl.set(false); pg.fl.tick(dt); return; }
        pg.shaft.rotation.x += p.run ? dt * 25 : 0; pg.hw.rotation.z = -p.v * Math.PI; pg.lp.set(p.run || p.trip || p.fts, p.trip || p.fts ? "#ef4444" : "#22c55e"); pg.fl.set(p.run && p.v > 0.05, 0.25 + 0.8 * p.q / Qr()); pg.fl.tick(dt); });
      const cd = commDown(); rtuL.set(!conn || cd || S.t - V.ts < 0.5 * pollEff(), cd ? "#ef4444" : "#22c55e");
      const rain = S.qin > 1.3 * +X.p.Qb; cloud.visible = rain || S.scen === "storm"; rainM.visible = rain;
      if (rain) { for (let j = 0; j < NR; j++) { const d = drops[j]; d[1] -= d[3] * dt * 3; if (d[1] < 0.2) d[1] = 5.6; m4.makeTranslation(d[0], d[1], d[2]); rainM.setMatrixAt(j, m4); } rainM.instanceMatrix.needsUpdate = true; }
      if (gT(dt) || dirty) { dirty = false;
        const qo = S.qin - S.qout, tto = qo > 1 ? (100 - S.lvl) / 100 * +X.p.Vs / qo : Infinity;
        setL(lblS, `Бодит түвшин ${nf(S.lvl, 1)} % · ${nf(S.lvl / 100 * +X.p.Vs, 0)} м³${Number.isFinite(tto) ? ` · халих ${nf(tto, 1)} ц` : ""}`);
        setL(lblQ, `ΣQ ${nf(S.qout, 0)} м³/ц · H ${nf(S.op ? S.op.H : 0, 0)} м`); setL(lblR, commDown() ? "RTU: холбоо тасарсан" : conn ? "RTU ⇄ SCADA" : "RTU (асуулгагүй)");
      }
      if (gM(dt)) drawAll();
    },
    read() {
      const k = kpi(), qq = q(), qo = S.qin - S.qout, tto = qo > 1 ? (100 - S.lvl) / 100 * +X.p.Vs / qo : Infinity, [tf, tn] = tariff(S.t);
      return [["Цаг", `${clock(S.t)} (${tn}, ${tf} ₮/кВт·ц)`], ["LT-101 (SCADA)", conn && V.lvl != null ? `${nf(V.lvl, 1)} % · ${qq}` : "—"], ["Бодит түвшин", `${nf(S.lvl, 1)} %`], ["Масштаб", scaleOK() ? "✓ зөв" : `✗ 4 мА → ${nf(toEU(5530), 1)} %`],
        ["Q орох / гарах", `${nf(S.qin, 0)} / ${nf(S.qout, 0)} м³/ц`], ["Халих хүртэл", Number.isFinite(tto) ? `${nf(tto, 2)} ц` : "∞ (буурч байна)"],
        ["Насос", S.pumps.slice(0, nP()).map((p, i) => `P${i + 1}:${p.trip ? "TRIP" : p.fts ? "FTS" : p.run ? nf(p.I, 0) + "А" : "0"}`).join(" ")], ["H ажлын цэг", S.op ? `${nf(S.op.H, 0)} м (h_геом ${nf(S.op.hg, 0)})` : "—"],
        ["Асуулга", `${S.polls} · timeout ${S.to} · мөчлөг ${nf(pollEff(), 2)} с`], ["Дохиолол", `${S.ev} нийт · ${k.r10}/10 мин · ${nf(k.ph, 1)}/ц`], ["Идэвхтэй / удаан / чичиргээт", `${k.act} / ${k.stand} / ${S.chat}`],
        ["Хариу өгөх хугацаа", k.rs != null ? `${nf(k.rs, 1)} с` : "—"], ["Эрчим хүч", `${nf(S.kwh, 0)} кВт·ц · ${nf(S.cost / 1000, 1)} мян.₮ · ${nf(S.kwh / Math.max(S.vol, 1), 3)} кВт·ц/м³`],
        ["Түүхийн сан", `${S.hist.st}/${S.hist.n} бичлэг`], ["Үер / халилт", S.over ? `ХАЛИСАН (${nf(S.overT / 60, 0)} мин)` : k.flood ? "дохиоллын үер" : "үгүй"]];
    },
    busy: () => false,
    snap: () => ({ t: S.t, lvl: S.lvl, kwh: S.kwh, cost: S.cost, vol: S.vol, ev: S.ev, conn }),
    load(s) { if (!s) return; S.t = +s.t || 0; S.lvl = clamp(+s.lvl || 45, 0, 100); S.kwh = +s.kwh || 0; S.cost = +s.cost || 0; S.vol = +s.vol || 0; S.ev = +s.ev || 0; conn = !!s.conn; X.act("conn", { on: conn }); dirty = true; },
    dispose() { ov.el.remove(); },
  };
  newState(); shadow(sumpG); pumpG.forEach((p) => shadow(p.g));
  return I;
};

/* ======================================================================
   8. Чадлын коэффициент, гармоник, VFD-ийн хэмнэлт, ачааллын график
   ====================================================================== */
const CSZ = [1, 2, 4, 4];               // конденсаторын шатлал 1:2:4:4 × q_шат
const HORD = [5, 7, 11, 13];           // 6 импульст VFD-ийн гармоник
const PROF = { s1: "1 ээлж (08–17)", s3: "3 ээлж", pk: "Оргилтой (11 ба 19 цаг)" };

ME.pfc = (X) => {
  const R = rng(9001), gT = gate(4), gH = gate(2);
  let on = [0, 0, 0, 0], blown = [0, 0, 0, 0], autoOn = false, autoT = 0, ovT = 0, flashT = -1, shift = false, nz = [1, 1, 1, 1], dirty = true, fanCmp = null, lastSw = -99, simT = 0;
  const U = 400, Uph = U / SQ3;
  const qs = () => +X.p.qs, ST = () => +X.p.ST * 1000;
  const sumOn = (o) => o.reduce((a, v, i) => a + (v && !blown[i] ? CSZ[i] : 0), 0);
  const p = () => +X.p.p / 100;   // VFD хувь

  // ---- фазор ба алдагдлын тооцоо (тогтворжсон горим)
  function calc(o = on) {
    const P = +X.p.P * +X.p.ld / 100, c1 = +X.p.c1, sv = +X.p.vfd / 100;
    const Pl = P * (1 - sv), Pv = P * sv, Ql = Pl * Math.tan(Math.acos(c1)), Qv = Pv * Math.tan(Math.acos(0.96));
    const Q = Ql + Qv, S1 = Math.hypot(P, Q), cos1 = P / S1;
    const Qc = sumOn(o) * qs(), Qn = Q - Qc, S2 = Math.hypot(P, Qn), cos2 = P / S2, lead = Qn < -1e-6;
    const ct = +X.p.c2, Qreq = Math.max(0, P * (Math.tan(Math.acos(cos1)) - Math.tan(Math.acos(ct))));
    const I1 = S1 * 1000 / (SQ3 * U), I2 = S2 * 1000 / (SQ3 * U), Rf = +X.p.Rf / 1000;
    const loss = (I) => 3 * I * I * Rf / 1000 + 0.01 * (+X.p.ST) * (I * SQ3 * U / ST()) ** 2; // фидер + трансформаторын зэс (P_k = 1 %)
    const L1 = loss(I1), L2 = loss(I2);
    const dU = (P * 1.0 + Qn * Math.sqrt(36 - 1)) / +X.p.ST, Ubus = U * (1.025 - dU / 100);
    const Cuf = Qc > 0 ? Qc * 1000 / (3 * W50 * U * U) * 1e6 : 0;
    // гармоник: эх үүсвэр I_h = I_1,VFD/h → трансформатор ∥ конденсатор(+реактор) ∥ ачааллын сааруулалт
    const XT = 0.06 * U * U / ST(), RT = 0.01 * U * U / ST(), XC = Qc > 0 ? U * U / (Qc * 1000) : Infinity, pd = +X.p.det / 100;
    const Rd = Pl > 1 ? 3 * U * U / (Pl * 1000) : 1e3, Iv1 = Pv * 1000 / (SQ3 * U * 0.96);
    const Ssc = ST() / 0.06, hr = Qc > 0 ? (pd > 0 ? 1 / Math.sqrt(pd) : Math.sqrt(Ssc / (Qc * 1000))) : Infinity;
    const H = HORD.map((h) => {
      const Ih = Iv1 / h, ZT = C(RT * Math.sqrt(h), h * XT), Zc = Qc > 0 ? C(0.002 * XC, -XC / h + pd * XC * h) : null;
      let Y = cadd(cdiv(C(1), ZT), C(1 / Rd)); if (Zc) Y = cadd(Y, cdiv(C(1), Zc));
      const Z = cdiv(C(1), Y), Uh = Ih * cabs(Z);
      return { h, Ih, Uh, IT: Uh / cabs(ZT), IC: Zc ? Uh / cabs(Zc) : 0, amp: (Uh / cabs(ZT)) / Math.max(Ih, 1e-9) };
    });
    const thdU = Math.sqrt(H.reduce((a, x) => a + x.Uh * x.Uh, 0)) / Uph * 100, thdI = Math.sqrt(H.reduce((a, x) => a + x.IT * x.IT, 0)) / Math.max(I2, 1e-6) * 100;
    const Icn = Qc * 1000 / (SQ3 * U), capR = Qc > 0 ? Math.sqrt(Icn * Icn + H.reduce((a, x) => a + x.IC * x.IC, 0)) / Icn : 1;
    const truePF = cos2 / Math.sqrt(1 + (thdI / 100) ** 2), dUc = Qc * 6 / +X.p.ST;
    return { P, Q, S1, cos1, Qc, Qn, S2, cos2, lead, Qreq, I1, I2, L1, L2, dU, Ubus, Cuf, H, thdU, thdI, capR, truePF, dUc, hr, Pv, Pl, Iv1, dS: P * (1 / cos1 - 1 / Math.max(cos2, 0.01)) };
  }
  // ---- сэнс/насос: хаалт, дампер, VFD (ойролцооллын хууль + статик даралт)
  function fanP(x, ctl, s = +X.p.hst / 100) {
    if (ctl === "valve") return 0.45 + 0.55 * x;                       // радиаль насос: чадлын муруй
    if (ctl === "damper") return 0.25 + 0.4 * x + 0.35 * x * x;          // сэнс: гаралтын дампер
    const er = 1 - 0.5 * s * (1 - x) ** 2;                               // статик даралттай үед η буурна
    return x * (s + (1 - s) * x * x) / er / 0.97;                         // VFD (η_VFD 0.97)
  }
  function fan() {
    const x = +X.p.flow / 100, Pf = +X.p.Pf, cur = X.p.ctl, thr = fanP(x, X.p.ctl === "damper" ? "damper" : "valve"), v = fanP(x, "vfd"), pr = fanP(x, cur);
    const hrs = +X.p.hrs, tav = (16 * +X.p.td + 8 * +X.p.tn) / 24, dk = (thr - v) * Pf * hrs, dT = dk * tav, cost = Pf * +X.p.cv;
    return { x, Pf, thr: thr * Pf, vfd: v * Pf, now: pr * Pf, dk, dT, cost, pb: dT > 0 ? cost / dT : Infinity, n: x, tav };
  }
  // ---- өдрийн ачааллын график
  function profile() {
    const P = +X.p.P, R2 = rng(77), a = [];
    for (let h = 0; h < 24; h++) {
      let f = X.p.prof === "s1" ? (h >= 8 && h < 17 ? 1 : h === 7 || h === 17 ? 0.6 : 0.25) : X.p.prof === "s3" ? 0.86 + 0.06 * Math.sin(h / 3.8) + 0.04 * R2.g() : 0.55 + 0.45 * Math.exp(-(((h - 11) / 1.5) ** 2)) + 0.4 * Math.exp(-(((h - 19) / 1.2) ** 2));
      a.push(P * clamp(f, 0.1, 1));
    }
    let b = a.slice();
    if (shift) { const lim = Math.max(...a) * +X.p.plim / 100; let ex = 0; b = b.map((v) => { if (v > lim) { ex += v - lim; return lim; } return v; }); const ni = [0, 1, 2, 3, 4, 5, 23, 22]; ni.forEach((h) => (b[h] += ex / ni.length)); }
    const st = (v) => { const mx = Math.max(...v), av = v.reduce((s, x) => s + x, 0) / 24, E = av * 24, cost = v.reduce((s, x, h) => s + x * (h >= 7 && h < 23 ? +X.p.td : +X.p.tn), 0); return { mx, av, lf: av / mx, E, cost, dem: mx * +X.p.dem }; };
    return { a, b, A: st(a), B: st(b) };
  }
  // ---- шатлалын сонголт (16 хослол)
  const combos = Array.from({ length: 16 }, (_, k) => [0, 1, 2, 3].map((i) => (k >> i) & 1));
  function bestFor(targetQc) { let best = on, bd = Infinity; combos.forEach((cb) => { if (cb.some((v, i) => v && blown[i])) return; const d = Math.abs(sumOn(cb) * qs() - targetQc) + 0.01 * cb.reduce((a, v, i) => a + (v !== on[i] ? 1 : 0), 0); if (d < bd) { bd = d; best = cb; } }); return best; }
  function stepTo(dir) { const cur = sumOn(on); let best = null; combos.forEach((cb) => { if (cb.some((v, i) => v && blown[i])) return; const s = sumOn(cb); if (dir > 0 ? s > cur : s < cur) { if (!best || (dir > 0 ? s < sumOn(best) : s > sumOn(best))) best = cb; } }); if (best) { on = best.slice(); lastSw = simT; } return !!best; }

  /* ---------------------- 3D: цахилгааны өрөөний булан ---------------------- */
  const floor = X.box(13.5, 0.06, 5.0, "#9ca3af", { r: 0.95 }); X.add(floor, 0.4, -0.06, -0.4);
  const wallB = X.box(13.5, 4.6, 0.2, "#e5e7eb", { r: 0.9 }); X.add(wallB, 0.4, -0.06, -2.9);
  // ГРУ самбар + анализатор + олон тарифт тоолуур
  const lvb = cabinet(X, 3.0, 2.3, 0.7, "#d4d9df", { doors: 3 }); X.add(lvb, -4.6, 0, -2.2); X.tag(lvb, "0.4 кВ-ын үндсэн самбар (ГРУ), оролтын автомат");
  const an = X.screen(0.9, 0.62, { px: 384, bg: "#04110c" }); an.mesh.position.set(-5.6, 1.55, -1.84); X.g.add(an.mesh); X.tag(an.mesh, "Чадлын чанарын анализатор: P, Q, S, cos φ, THD, гармоник");
  const mtr = X.screen(0.7, 0.36, { px: 256, bg: "#101418", fg: "#a7f3d0" }); mtr.mesh.position.set(-4.6, 1.62, -1.84); X.g.add(mtr.mesh); X.tag(mtr.mesh, "Олон тарифт тоолуур (кВт·ц, квар·ц, оргил кВт)");
  const ammI = meter(X, "А", { scale: [0, 1500] }); ammI.g.position.set(-3.65, 1.95, -1.84); ammI.g.scale.setScalar(0.6); X.g.add(ammI.g);
  const cosM = meter(X, "cos φ", { scale: [0.5, 1.0] }); cosM.g.position.set(-3.65, 1.4, -1.84); cosM.g.scale.setScalar(0.6); X.g.add(cosM.g);
  // конденсаторын батерей (нээлттэй шүүгээ): 4 шат — контактор, дохионы гэрэл, конденсатор, доор нь реактор
  const cb = new T.Group(); X.add(cb, -1.7, 0, -2.25);
  const frm = own(X, "#cbd5e1", { r: 0.5, m: 0.2 });
  [[2.0, 0.08, 0.7, 0, 2.3, 0], [0.08, 2.38, 0.7, -0.96, 0, 0], [0.08, 2.38, 0.7, 0.96, 0, 0], [2.0, 2.38, 0.05, 0, 0, -0.33], [2.0, 0.12, 0.7, 0, 0, 0]].forEach(([w, h, d, x, y, z]) => { const b = X.box(w, h, d, frm); b.position.set(x, y, z); cb.add(b); });
  X.tag(cb.children[3], "Автомат конденсаторын батерей (APFC): 1:2:4:4 × q_шат");
  const stepsG = [0, 1, 2, 3].map((i) => {
    const y = 1.85 - i * 0.36, g = new T.Group(); g.position.set(0, y, 0); cb.add(g);
    const nC = CSZ[i], caps = [];
    for (let k = 0; k < Math.min(nC, 4); k++) { const c = X.cyl(0.09, 0.09, 0.28, "#9ca3af", { m: 0.6, r: 0.3, seg: 16 }); c.position.set(-0.55 + k * 0.22, 0, 0.0); g.add(c); caps.push(c); }
    const kc = X.box(0.2, 0.24, 0.16, "#1f2937"); kc.position.set(0.45, 0.02, 0.05); g.add(kc); X.tag(kc, `K${i + 1} — конденсаторын контактор (урьдчилан цэнэглэх эсэргүүцэлтэй)`);
    const fz = X.cyl(0.035, 0.035, 0.2, "#f5f5f4", { seg: 10 }); fz.rotation.z = Math.PI / 2; fz.position.set(0.72, 0.12, 0.05); g.add(fz); X.tag(fz, `F${i + 1} — гал хамгаалагч (gG, 1.6·I_н)`);
    const lp = lamp(X, "#22c55e", 0.05); lp.g.position.set(0.78, -0.02, 0.15); g.add(lp.g);
    caps.forEach((c) => X.tag(c, `C${i + 1}: ${CSZ[i]} × q_шат (гурвалжин холболт)`));
    return { g, lp, fz };
  });
  const reactors = [0, 1, 2, 3].map((i) => { const r = new T.Group(); r.position.set(-0.6 + i * 0.4, 0.14, 0); cb.add(r); const core = X.box(0.3, 0.28, 0.14, "#374151", { m: 0.4 }); r.add(core); const coil = X.cyl(0.09, 0.09, 0.22, "#b45309", { m: 0.5, r: 0.4, seg: 14 }); coil.position.set(0, 0.03, 0.08); r.add(coil); X.tag(core, "Тааруулгагүйжүүлэх (detuning) реактор p = 7 / 14 %"); return r; });
  const flash = X.sphere(0.22, basic(X, { c: "#fde68a", op: 0.9, add: true }), { seg: 14 }); flash.visible = false; cb.add(flash);
  // мотор бүлэг (индуктив ачаалал)
  const motors = [0, 1, 2].map((i) => { const m = motorBody(X, 0.3 - i * 0.04, 0.8 - i * 0.1, "#2f6f9f"); X.add(m.g, 0.9 + i * 1.25, 0, -0.9); X.tag(m.box, `M${i + 1} — асинхрон хөдөлгүүр (cos φ хэсэгчилсэн ачаалалд муу)`); return m; });
  // VFD шүүгээ + сэнсний стенд (дампер, урсгал, даралт)
  const vfd = cabinet(X, 0.9, 2.1, 0.55, "#e5e7eb"); X.add(vfd, 4.4, 0, -2.25); X.tag(vfd, "Давтамж хувиргагч (6 импульс, DC дроссельтэй)");
  const vS = X.screen(0.6, 0.3, { px: 256, bg: "#0b1220", fg: "#fbbf24" }); vS.mesh.position.set(4.4, 1.55, -1.96); X.g.add(vS.mesh);
  const fanG = new T.Group(); X.add(fanG, 5.6, 0, -0.5);
  const scroll = X.cyl(0.75, 0.75, 0.45, "#0f766e", { m: 0.3, seg: 32 }); scroll.rotation.x = Math.PI / 2; scroll.position.set(0, 0.95, -0.22); fanG.add(scroll); X.tag(scroll, "Төвөөс зугтах сэнс (ажлын дугуй)");
  const imp = new T.Group(); imp.position.set(0, 0.95, 0.03); fanG.add(imp); for (let k = 0; k < 8; k++) { const b = X.box(0.05, 0.55, 0.06, "#e2e8f0", { m: 0.5 }); b.rotation.z = (k / 8) * TAU; imp.add(b); }
  const duct = X.box(0.6, 0.6, 2.4, "#94a3b8", { m: 0.5, r: 0.4 }); duct.position.set(0.55, 1.4, -1.4); fanG.add(duct);
  const dampAx = new T.Group(); dampAx.position.set(0.55, 2.05, -0.9); fanG.add(dampAx); const dl = X.box(0.5, 0.04, 0.06, "#dc2626"); dl.position.x = 0.25; dampAx.add(dl); X.tag(dl, "Дамперын байрлал (хаалтаар тохируулах)");
  const fm = motorBody(X, 0.26, 0.7, "#2f6f9f"); fm.g.rotation.y = -Math.PI / 2; fm.g.position.set(0, 0.26, 0.9); fanG.add(fm.g);
  const fG = meter(X, "м³/с", { scale: [0, 10] }); fG.g.position.set(1.05, 1.95, -0.7); fG.g.rotation.y = 0.0; fG.g.scale.setScalar(0.5); fanG.add(fG.g);
  const pG = meter(X, "Па", { scale: [0, 3000] }); pG.g.position.set(1.05, 1.45, -0.7); pG.g.scale.setScalar(0.5); fanG.add(pG.g);
  // кабель + гүйдлийн импульс
  const cab = [[-3.2, 0.3, -1.85], [-2.6, 0.12, -1.2], [-0.6, 0.12, -1.2], [0.9, 0.12, -1.2], [3.4, 0.12, -1.2], [4.4, 0.3, -1.95]];
  X.g.add(X.tube(cab, 0.05, "#111827", { seg: 60 })); const curP = pulses(X, cab, 22, 0.06, "#fde047"); X.g.add(curP.mesh);
  // чадлын гурвалжны «голограмм»
  const [hcv, hc] = canvas(512, 320), htex = ctex(hcv);
  const holo = new T.Mesh(new T.PlaneGeometry(3.2, 2.0), new T.MeshBasicMaterial({ map: htex, transparent: true, opacity: 0.95, depthWrite: false, side: T.DoubleSide, toneMapped: false })); holo.position.set(-3.0, 4.05, -1.6); holo.renderOrder = 6; X.g.add(holo);
  const lblA = X.label("", [-4.6, 2.65, -1.8]), lblC = X.label("", [-1.7, 2.65, -2.1]), lblF = X.label("", [5.8, 2.75, -0.8]);

  function drawHolo(r) {
    const c = hc, W = 512, H = 320; c.clearRect(0, 0, W, H); c.fillStyle = "rgba(8,47,73,0.82)"; rr(c, 4, 4, W - 8, H - 8, 18); c.fill(); c.strokeStyle = "#67e8f9"; c.lineWidth = 2; c.stroke();
    const mx = Math.max(r.P, r.Q, Math.abs(r.Qn)) || 1, sc = 170 / mx, ox = 40, oy = 250;
    const ln = (x1, y1, x2, y2, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); };
    ln(ox, oy, ox + r.P * sc, oy, "#e2e8f0", 5); ln(ox + r.P * sc, oy, ox + r.P * sc, oy - r.Q * sc, "#f87171", 4, [8, 6]); ln(ox, oy, ox + r.P * sc, oy - r.Q * sc, "#fca5a5", 3, [8, 6]);
    ln(ox + r.P * sc + 8, oy, ox + r.P * sc + 8, oy - r.Qn * sc, "#f472b6", 6); ln(ox, oy, ox + r.P * sc, oy - r.Qn * sc, "#4ade80", 5);
    txt(c, `P ${nf(r.P, 0)} кВт`, ox + 4, oy + 34, { f: FONT(27, 800), c: "#e2e8f0" }); txt(c, `S₁ ${nf(r.S1, 0)} · cos ${nf(r.cos1, 3)}`, ox + 4, 30, { f: FONT(27, 800), c: "#fca5a5" });
    txt(c, `S₂ ${nf(r.S2, 0)} кВА · cos ${nf(r.cos2, 3)}${r.lead ? " (багтаамжит!)" : ""}`, ox + 4, 64, { f: FONT(27, 800), c: r.lead ? "#fbbf24" : "#4ade80" });
    txt(c, `Q_c ${nf(r.Qc, 0)} квар`, W - 16, oy + 34, { f: FONT(27, 800), c: "#f472b6", a: "right" }); htex.needsUpdate = true;
  }
  function setChart() {
    const gv = X.p.gv, r = calc();
    if (gv === "tri") { X.chartCfg({ x: "P, кВт", y: "Q, квар", type: "line", series: [{ n: "P", c: "#334155" }, { n: "Q₁ (өмнө)", c: "#dc2626" }, { n: "S₁ (өмнө)", c: "#f87171" }, { n: "Q₂ (дараа)", c: "#db2777" }, { n: "S₂ (дараа)", c: "#16a34a" }], lines: [], xr: [0, r.P * 1.15], yr: [Math.min(0, r.Qn * 1.2), Math.max(r.Q, 1) * 1.2] });
      X.plotSet(0, [[0, 0], [r.P, 0]]); X.plotSet(1, [[r.P, 0], [r.P, r.Q]]); X.plotSet(2, [[0, 0], [r.P, r.Q]]); X.plotSet(3, [[r.P * 1.01, 0], [r.P * 1.01, r.Qn]]); X.plotSet(4, [[0, 0], [r.P, r.Qn]]); }
    else if (gv === "fan") { const s = +X.p.hst / 100; X.chartCfg({ x: "Зарцуулалт, %", y: "Чадал, % (нэрлэсэн)", type: "line", series: [{ n: "Хаалт (насос)", c: "#dc2626" }, { n: "Дампер (сэнс)", c: "#f59e0b" }, { n: "VFD, H_ст = 0", c: "#2563eb" }, { n: `VFD, H_ст = ${X.p.hst} %`, c: "#16a34a" }, { n: "Одоогийн цэг", c: "#111827", type: "scatter" }], lines: [{ x: +X.p.flow, c: "#64748b" }], xr: [30, 100], yr: [0, 110] });
      const xs = []; for (let x = 30; x <= 100; x += 5) xs.push(x / 100);
      X.plotSet(0, xs.map((x) => [x * 100, fanP(x, "valve") * 100])); X.plotSet(1, xs.map((x) => [x * 100, fanP(x, "damper") * 100])); X.plotSet(2, xs.map((x) => [x * 100, fanP(x, "vfd", 0) * 100])); X.plotSet(3, xs.map((x) => [x * 100, fanP(x, "vfd", s) * 100]));
      const f = fan(); X.plotSet(4, [[f.x * 100, f.now / f.Pf * 100]]); }
    else if (gv === "harm") { X.chartCfg({ x: "Гармоникийн эрэмбэ (h)", y: "I_h / I₁, % (сүлжээ рүү)", type: "bar", series: [], lines: [{ y: 4, n: "IEEE 519 жишээ хязгаар ≈ 4 %", c: "#dc2626" }], xr: null, yr: null });
      X.bars(r.H.map((x) => [`${x.h} (${nf(x.amp, 1)}×)`, +(x.IT / Math.max(r.I2, 1) * 100).toFixed(2), x.amp > 1.5 ? "#dc2626" : x.amp > 1.05 ? "#f59e0b" : "#2563eb"])); }
    else { const pr = profile(); X.chartCfg({ x: "Цаг", y: "P, кВт", type: "line", series: [{ n: "Ачаалал", c: "#94a3b8" }, { n: shift ? "Оргил шилжүүлсэн" : "—", c: "#2563eb" }], lines: [{ y: pr.A.mx * +X.p.plim / 100, n: "Оргилын хязгаар", c: "#dc2626" }], xr: [0, 24], yr: [0, +X.p.P * 1.1] });
      const st = (a) => { const o = []; a.forEach((v, h) => { o.push([h, v]); o.push([h + 1, v]); }); return o; }; X.plotSet(0, st(pr.a)); X.plotSet(1, shift ? st(pr.b) : []); }
  }
  function meas(tag) {
    const r = calc(), n = () => 1 + 0.01 * R.g();
    X.row([tag || (sumOn(on) ? `Q_c ${nf(r.Qc, 0)} квар` : "Нөхөлтгүй"), nf(r.P * n(), 0), nf(r.Qn * n(), 0), nf(r.S2 * n(), 0), `${nf(r.cos2, 3)}${r.lead ? " C" : ""}`, nf(r.I2 * n(), 0), nf(r.L2, 2), nf(r.thdI, 1),
      `U ${nf(r.Ubus, 0)} В, THD_u ${nf(r.thdU, 1)} %${r.capR > 1.3 ? ", конд. хэт ачаалал!" : ""}`]);
  }
  function savings() {
    const r0 = calc([0, 0, 0, 0]), r = calc(), f = fan(), pr = profile(), hrs = +X.p.hrs, tav = f.tav;
    const dLk = (r0.L1 - r.L2) * hrs, dQh = Math.max(0, r0.Q - Math.max(r.Qn, 0)) * hrs, capC = r.Qc * +X.p.cc, capS = dLk * tav + dQh * +X.p.rq, capPB = capS > 0 ? capC / capS : Infinity;
    const co2 = (dLk + f.dk) * +X.p.co2 / 1000;
    X.result(`<b>Нөхөлт:</b> Q<sub>c</sub> = ${nf(r.Qc, 0)} квар (шаардлагатай ${nf(r.Qreq, 0)}), cos φ ${nf(r0.cos1, 3)} → ${nf(r.cos2, 3)}, I ${nf(r0.I1, 0)} → ${nf(r.I2, 0)} А, алдагдал ${nf(r0.L1, 2)} → ${nf(r.L2, 2)} кВт (${nf(dLk / 1000, 1)} МВт·ц/жил), чөлөөлөгдсөн чадал ΔS = ${nf(r.dS, 0)} кВА. Өртөг ${nf(capC / 1e6, 1)} сая ₮ → эргэн төлөгдөх ${Number.isFinite(capPB) ? nf(capPB, 1) + " жил" : "—"} (реактив төлбөр ${X.p.rq} ₮/квар·ц — жишээ).<br>
      <b>VFD:</b> ${X.p.flow} % урсгалд хаалт ${nf(f.thr, 1)} кВт ↔ VFD ${nf(f.vfd, 1)} кВт → ${nf(f.dk / 1000, 1)} МВт·ц/жил, ${nf(f.dT / 1e6, 1)} сая ₮/жил; VFD өртөг ${nf(f.cost / 1e6, 1)} сая ₮ → эргэн төлөгдөх <b>${Number.isFinite(f.pb) ? nf(f.pb, 1) + " жил" : "—"}</b>.<br>
      <b>Ачааллын график:</b> K<sub>д</sub> = ${nf(pr.A.lf, 2)}${shift ? ` → ${nf(pr.B.lf, 2)}` : ""}, оргил ${nf(pr.A.mx, 0)}${shift ? ` → ${nf(pr.B.mx, 0)}` : ""} кВт, чадлын төлбөр ${nf(pr.A.dem / 1e6, 2)}${shift ? ` → ${nf(pr.B.dem / 1e6, 2)}` : ""} сая ₮/сар; ${nf(pr.A.E / +X.p.tpd, 2)} кВт·ц/т. CO₂ бууралт ≈ ${nf(co2, 1)} т/жил (ялгаруулалтын коэффициент ${X.p.co2} кг/кВт·ц — жишээ).`);
    X.step(5);
  }

  const I = {
    title: "Цахилгаан эрчим хүчний үр ашиг: чадлын коэффициентийн нөхөлт, гармоник, ачааллын график, давтамж хувиргагчийн хэмнэлт, эрчим хүчний аудит",
    goal: "Үйлдвэрийн ачааллын <b>P, Q, S, cos φ</b>-г чадлын анализатороор хэмжиж зорилтот cos φ-д хүргэх <b>конденсаторын батерейн чадал</b>-ыг тооцоолон шатлалтай залгаж шугамын гүйдэл, алдагдал, хүчдэлийн өөрчлөлтийг ажиглах; шугаман бус ачааллын <b>гармоник (THD)</b>, резонансын эрсдэлийг үнэлэх; сэнс/насосны зарцуулалтыг хаалтаар ба <b>давтамж хувиргагч</b>-аар тохируулах үеийн чадлыг харьцуулж жилийн хэмнэлт, эргэн төлөгдөх хугацааг тооцоолох; ачааллын графикаар оргил ачааллыг бууруулах, хувийн зарцуулалт (кВт·ц/т)-ыг гаргах.",
    kit: ["Чадлын чанарын анализатор (P, Q, S, cos φ, THD, гармоник), гүйдлийн хавчаар", "Индуктив ачаалал (хөдөлгүүрүүд), конденсаторын шатлалт батерей (автомат удирдлагатай), реактор (7 %)", "Давтамж хувиргагчтай сэнс/насосны стенд (хаалт, зарцуулалт, даралт хэмжигч)", "Тоолуур (олон тарифт)", "Дулааны камер"],
    theory: "<p><b>Чадал:</b> P = √3·U·I·cos φ; Q = P·tan φ; S² = P² + Q².</p>" +
      "<p><b>Нөхөлт:</b> Q<sub>c</sub> = P·(tan φ<sub>1</sub> − tan φ<sub>2</sub>); гурвалжин холболтын конденсатор C = Q<sub>c</sub>/(3·ω·U²) (фаз бүрт); нөхсөний дараах гүйдэл I<sub>2</sub> = I<sub>1</sub>·cos φ<sub>1</sub>/cos φ<sub>2</sub>; алдагдлын бууралт ΔP = 3·R·(I<sub>1</sub>² − I<sub>2</sub>²) = P<sub>алд</sub>·(1 − (cos φ<sub>1</sub>/cos φ<sub>2</sub>)²); чөлөөлөгдөх чадал ΔS = P·(1/cos φ<sub>1</sub> − 1/cos φ<sub>2</sub>); хүчдэлийн өсөлт ΔU % ≈ Q<sub>c</sub>·u<sub>k</sub>/S<sub>T</sub>. Хэт нөхөлт → багтаамжит cos φ, хэт хүчдэл. Автомат шатлал (1:2:4), c/k тохиргоо, цэнэг алдах хугацаа.</p>" +
      "<p><b>Гармоник:</b> 6 импульст VFD — 5, 7, 11, 13-р эрэмбэ (I<sub>h</sub> ≈ I<sub>1</sub>/h, идеал); THD<sub>i</sub> = √(ΣI<sub>h</sub>²)/I<sub>1</sub>; жинхэнэ PF = cos φ<sub>1</sub>/√(1 + THD<sub>i</sub>²); зэрэгцээ резонансын эрэмбэ h<sub>r</sub> = √(S<sub>sc</sub>/Q<sub>c</sub>) — 5, 7-р эрэмбээс зайлсхийнэ → тааруулгагүйжүүлэх реактор p = 7 % (f<sub>r</sub> = 189 Гц) эсвэл 5.67 %/14 %; IEEE 519 / IEC 61000 хязгаар (THD<sub>u</sub> ≤ 5–8 %).</p>" +
      "<p><b>Ойролцооллын хууль:</b> Q ∝ n, H ∝ n², P ∝ n³; хаалтаар тохируулахад ажлын цэг насосны муруйгаар дээш шилжиж P бага буурна; VFD системийн муруйг дагана (статик даралт H<sub>ст</sub>-тэй бол хэмнэлт бага: P ≈ ρ·g·Q·(H<sub>ст</sub> + k·Q²)/η); хэмнэлт кВт·ц/жил = Σ(P<sub>хаалт</sub> − P<sub>VFD</sub>)·цаг; эргэн төлөгдөх = өртөг/(хэмнэлт × тариф). Хөдөлгүүрийн АҮК IE1→IE3: +2–4 %; хэсэгчилсэн ачаалалд cos φ муу.</p>" +
      "<p><b>Ачааллын график:</b> дүүргэлтийн коэффициент = P<sub>дундаж</sub>/P<sub>max</sub>; оргил кВт-д чадлын төлбөр; оргил бууруулах/шилжүүлэх; цагийн бүсчилсэн тариф. <b>Хувийн зарцуулалт:</b> нунтаглалт 10–20 кВт·ц/т, баяжуулах үйлдвэр бүхэлдээ 20–30 кВт·ц/т хүдэр, ил уурхайн цахилгаан экскаватор 0.4–0.8 кВт·ц/м³, ус шавхалт ρ·g·H/(3.6·10⁶·η) кВт·ц/м³ (100 м өргөлтөд ≈ 0.4 кВт·ц/м³). CO₂ = кВт·ц × сүлжээний ялгаруулалтын коэффициент. <b>Эрчим хүчний аудит</b> (ISO 50001/50002): суурь түвшин, эрчим хүчний томоохон хэрэглээ, EnPI, арга хэмжээг эргэн төлөгдөх хугацаагаар эрэмбэлэх.</p>",
    safety: "Конденсаторыг салгасны дараа цэнэггүй болтол (≥ 1–5 мин) хүлээж, богино залгаж шалгах; гүйдлийн хавчаарыг тусгаарлагдсан дамжуулагчид; VFD-ийн гаралтын хэлхээнд ажиллахдаа DC шугамын цэнэг; хэмжилтийг зөвшөөрөлтэй хүн хийх.",
    steps: ["Ачааллын P, Q, S, cos φ, гүйдлийг хэмжинэ", "Зорилтот cos φ (0.95)-д шаардлагатай Q_c-г тооцоолно", "Конденсаторын шатлалуудыг залгаж гүйдэл, алдагдал, хүчдэлийг бүртгэнэ", "VFD ачаалал нэмж гармоник, резонансын эрсдэлийг шалган реактортой хувилбарыг туршина", "Сэнс/насосны зарцуулалтыг хаалтаар ба VFD-ээр бууруулж чадлыг харьцуулна", "Жилийн хэмнэлт, эргэн төлөгдөх хугацаа, хувийн зарцуулалтыг тооцоолно"],
    params: [
      { k: "P", n: "Үйлдвэрийн ачаалал P", u: "кВт", min: 50, max: 2000, step: 10, v: 600 },
      { k: "ld", n: "Ачааллын түвшин (одоо)", u: "%", min: 20, max: 110, step: 5, v: 100 },
      { k: "c1", n: "Анхны cos φ (хөдөлгүүрүүд)", min: 0.5, max: 0.95, step: 0.01, v: 0.72 },
      { k: "c2", n: "Зорилтот cos φ", min: 0.9, max: 1, step: 0.01, v: 0.95 },
      { k: "qs", n: "Конденсаторын шат q", u: "квар", opts: [["25", "25 квар (Σ 275)"], ["50", "50 квар (Σ 550)"]], v: "50" },
      { k: "det", n: "Реактор (detuning)", opts: [["0", "Байхгүй"], ["7", "7 % (189 Гц)"], ["14", "14 % (134 Гц)"]], v: "0" },
      { k: "vfd", n: "Шугаман бус (VFD) ачаалал", u: "%", min: 0, max: 80, step: 5, v: 20 },
      { k: "ST", n: "Трансформатор S_T (u_k 6 %)", u: "кВА", min: 400, max: 2500, step: 50, v: 1000 },
      { k: "Rf", n: "Фидерийн R (фаз)", u: "мОм", min: 0.5, max: 30, step: 0.5, v: 3 },
      { k: "Pf", n: "Сэнс/насосны чадал", u: "кВт", min: 10, max: 500, step: 5, v: 110 },
      { k: "flow", n: "Шаардлагатай зарцуулалт", u: "%", min: 30, max: 100, step: 5, v: 70 },
      { k: "ctl", n: "Тохируулга", opts: [["valve", "Хаалт (насос)"], ["damper", "Дампер (сэнс)"], ["vfd", "Давтамж хувиргагч"]], v: "valve" },
      { k: "hst", n: "Статик даралтын хувь", u: "%", min: 0, max: 80, step: 5, v: 20 },
      { k: "hrs", n: "Ажлын цаг", u: "ц/жил", min: 2000, max: 8760, step: 100, v: 6000 },
      { k: "td", n: "Тариф өдөр (жишээ)", u: "₮/кВт·ц", min: 50, max: 600, step: 5, v: 220 },
      { k: "tn", n: "Тариф шөнө (жишээ)", u: "₮/кВт·ц", min: 30, max: 400, step: 5, v: 120 },
      { k: "dem", n: "Чадлын төлбөр (жишээ)", u: "₮/кВт·сар", min: 0, max: 40000, step: 500, v: 15000 },
      { k: "rq", n: "Реактив энергийн төлбөр (жишээ)", u: "₮/квар·ц", min: 0, max: 60, step: 1, v: 20 },
      { k: "cc", n: "Конденсаторын өртөг (жишээ)", u: "₮/квар", min: 10000, max: 150000, step: 5000, v: 60000, fmt: (v) => nf(v / 1000, 0) + " мян" },
      { k: "cv", n: "VFD-ийн өртөг (жишээ)", u: "₮/кВт", min: 100000, max: 800000, step: 10000, v: 300000, fmt: (v) => nf(v / 1000, 0) + " мян" },
      { k: "prof", n: "Өдрийн ачааллын график", opts: Object.entries(PROF), v: "pk" },
      { k: "plim", n: "Оргилын хязгаар", u: "% P_max", min: 60, max: 100, step: 5, v: 80 },
      { k: "tpd", n: "Боловсруулсан хүдэр", u: "т/өдөр", min: 200, max: 20000, step: 100, v: 2000 },
      { k: "co2", n: "CO₂ коэффициент (жишээ)", u: "кг/кВт·ц", min: 0.3, max: 1.3, step: 0.05, v: 1.0 },
      { k: "gv", n: "График", opts: [["tri", "Чадлын гурвалжин"], ["fan", "Хаалт ↔ VFD чадал"], ["harm", "Гармоникийн спектр"], ["load", "Өдрийн ачааллын график"]], v: "tri" },
    ],
    actions: [{ k: "meas", n: "Хэмжих (анализатор)", icon: "search", pri: true }, { k: "cIn", n: "Шат залгах", icon: "plus" }, { k: "cOut", n: "Шат салгах", icon: "minus" }, { k: "auto", n: "Автомат PFC", icon: "zap" },
      { k: "addV", n: "VFD ачаалал нэмэх (+10 %)", icon: "bolt" }, { k: "fan", n: "Сэнс: хаалт ↔ VFD харьцуулах", icon: "play" }, { k: "calc", n: "Хэмнэлт тооцох", icon: "check" }, { k: "shift", n: "Оргил шилжүүлэх", icon: "timer" }, { k: "fz", n: "Гал хамгаалагч солих", icon: "reset" }],
    chart: { x: "P, кВт", y: "Q, квар", type: "line", series: [{ n: "P" }] },
    cols: ["Горим", "P, кВт", "Q, квар", "S, кВА", "cos φ", "I, А", "Алдагдал, кВт", "THD_i, %", "Тайлбар"],
    view: { pos: [0.3, 7.0, 14.6], target: [0.2, 1.6, -0.9] },
    reset() { on = [0, 0, 0, 0]; blown = [0, 0, 0, 0]; autoOn = false; shift = false; fanCmp = null; ovT = 0; flashT = -1; X.act("auto", { on: false }); X.act("shift", { on: false }); X.result(null); setChart(); dirty = true; },
    onParam(k) { if (k === "qs") { on = [0, 0, 0, 0]; } if (k === "det" && +X.p.det > 0) X.step(3); if (k === "flow" || k === "ctl") X.step(4); setChart(); dirty = true; },
    onAction(k) {
      const r = calc();
      if (k === "meas") { meas(); X.step(0); X.note(`P = ${nf(r.P, 0)} кВт, Q = ${nf(r.Qn, 0)} квар, cos φ = ${nf(r.cos2, 3)}. Q_c шаардлагатай = P·(tan φ₁ − tan φ₂) = ${nf(r.Qreq, 0)} квар (C = ${nf(r.Qreq * 1000 / (3 * W50 * U * U) * 1e6, 0)} мкФ/фаз).`); X.step(1); }
      else if (k === "cIn" || k === "cOut") { if (autoOn) { autoOn = false; X.act("auto", { on: false }); } const ok = stepTo(k === "cIn" ? 1 : -1); if (!ok) X.note(k === "cIn" ? "Бүх шат залгаатай (эсвэл гал хамгаалагч тасарсан)." : "Бүх шат салгаатай."); else { meas(); X.step(2); } }
      else if (k === "auto") { autoOn = !autoOn; X.act("auto", { on: autoOn }); X.note(autoOn ? `Автомат PFC: зорилт cos φ ${X.p.c2}, c/k = 0.65, шат солих хоцрол, салгасан шатыг цэнэг алдтал дахин залгахгүй.` : "Автомат PFC унтарсан — шатууд одоогийн байрлалдаа."); }
      else if (k === "addV") { const v = Math.min(80, +X.p.vfd + 10); X.setParam("vfd", v); I.onParam("vfd", v); const r2 = calc(); X.note(`VFD ${v} %: THD_i ${nf(r2.thdI, 1)} %, THD_u ${nf(r2.thdU, 1)} %, h_r = ${Number.isFinite(r2.hr) ? nf(r2.hr, 2) : "—"}${r2.capR > 1.3 ? " — конденсатор хэт ачаалалтай!" : ""}`); meas(`VFD ${v} %`); X.step(3); }
      else if (k === "fan") { const f = fan(); fanCmp = f; X.row([`Хаалт/дампер ${X.p.flow} %`, nf(f.thr, 1), "—", "—", "—", "—", "—", "—", `n = 100 %`]); X.row([`VFD ${X.p.flow} %`, nf(f.vfd, 1), "—", "—", "—", "—", "—", "—", `n ≈ ${nf(Math.sqrt(+X.p.hst / 100 + (1 - +X.p.hst / 100) * f.x * f.x) * 100, 0)} %, хэмнэлт ${nf((1 - f.vfd / f.thr) * 100, 0)} %`]); X.setParam("gv", "fan"); setChart(); X.step(4); }
      else if (k === "calc") savings();
      else if (k === "shift") { shift = !shift; X.act("shift", { on: shift }); const pr = profile(); X.note(shift ? `Оргил ${nf(pr.A.mx, 0)} → ${nf(pr.B.mx, 0)} кВт, K_д ${nf(pr.A.lf, 2)} → ${nf(pr.B.lf, 2)}, чадлын төлбөр −${nf((pr.A.dem - pr.B.dem) / 1e6, 2)} сая ₮/сар.` : "Оргил шилжүүлэлт цуцлагдав."); X.setParam("gv", "load"); setChart(); }
      else if (k === "fz") { if (blown.some((b) => b)) { blown = [0, 0, 0, 0]; X.note("Гал хамгаалагч солигдлоо. Шалтгааныг (резонанс) арилгаагүй бол дахин тасарна!"); } else X.note("Бүх гал хамгаалагч бүтэн."); }
      setChart(); dirty = true;
    },
    tick(dt) {
      simT += dt; const r = calc();
      // автомат PFC: шат бүр 1.5 с хоцролттой (бодит 10–30 с), салгасан шатыг 3 с дотор дахин залгахгүй
      if (autoOn) { autoT += dt; const Qt = r.P * Math.tan(Math.acos(+X.p.c2)), Q0 = r.Q; const want = bestFor(Q0 - Qt); const diff = Math.abs((Q0 - sumOn(on) * qs()) - Qt);
        if (autoT > 1.5 && diff > 0.65 * qs() && want.some((v, i) => v !== on[i])) { const adds = want.some((v, i) => v && !on[i]); if (!adds || simT - lastSw > 3) { on = want.slice(); autoT = 0; lastSw = simT; dirty = true; } } }
      // конденсаторын хэт ачаалал (I_rms > 1.3·I_н) → хамгийн том шатны гал хамгаалагч тасарна
      if (r.Qc > 0 && r.capR > 1.3) { ovT += dt; if (ovT > 2) { ovT = 0; let bi = -1; on.forEach((v, i) => { if (v && !blown[i] && (bi < 0 || CSZ[i] >= CSZ[bi])) bi = i; }); if (bi >= 0) { blown[bi] = 1; on[bi] = 0; flashT = 0; flash.position.set(0.72, 1.97 - bi * 0.36, 0.1); X.note(`F${bi + 1} тасарлаа! Конденсаторын гүйдэл ${nf(r.capR, 2)}·I_н — ${Number.isFinite(r.hr) ? nf(r.hr, 2) : ""}-р эрэмбийн ойролцоо зэрэгцээ резонанс. Реактор (7 %) суурилуул.`); X.row(["Гал хамгаалагч F" + (bi + 1), nf(r.P, 0), "—", "—", "—", "—", "—", nf(r.thdI, 1), `I_C = ${nf(r.capR, 2)}·I_н, h_r = ${nf(r.hr, 2)}`]); setChart(); dirty = true; } } } else ovT = 0;
      if (flashT >= 0) { flashT += dt; flash.visible = flashT < 0.5 && Math.sin(flashT * 60) > -0.3; flash.scale.setScalar(1 + flashT * 2); if (flashT > 0.5) { flashT = -1; flash.visible = false; } }
      // 3D анимаци
      const f = fan(), sp = f.now / f.Pf;
      motors.forEach((m, i) => (m.shaft.rotation.x += dt * (20 - i * 3) * (+X.p.ld / 100)));
      const nfan = X.p.ctl === "vfd" ? Math.sqrt(+X.p.hst / 100 + (1 - +X.p.hst / 100) * f.x * f.x) : 1; imp.rotation.z -= dt * 18 * nfan; fm.shaft.rotation.x += dt * 18 * nfan;
      dampAx.rotation.y = X.p.ctl === "vfd" ? 0 : (1 - f.x) * 1.2;
      fG.set(f.x * 0.8); pG.set(X.p.ctl === "vfd" ? nfan * nfan * 0.6 : (1.3 - 0.3 * f.x * f.x) * 0.6);
      curP.set(true, 0.15 + r.I2 / 1000); curP.tick(dt);
      stepsG.forEach((s, i) => { s.lp.set(!!on[i] || !!blown[i], blown[i] ? "#ef4444" : "#22c55e"); });
      const dv = +X.p.det > 0; reactors.forEach((rc) => (rc.visible = dv));
      ammI.set(r.I2 / 1500); cosM.set((r.cos2 - 0.5) / 0.5 * (r.lead ? 0.98 : 1));
      if (gH(dt)) nz = nz.map(() => 1 + 0.01 * R.g());
      if (gT(dt) || dirty) { dirty = false;
        setL(an, [`P ${nf(r.P * nz[0], 0)} кВт  Q ${nf(r.Qn * nz[1], 0)}`, `S ${nf(r.S2 * nz[2], 0)}  cos ${nf(r.cos2, 3)}${r.lead ? "C" : "L"}`, `I ${nf(r.I2 * nz[3], 0)} А  THDi ${nf(r.thdI, 1)}%`, `U ${nf(r.Ubus, 0)} В THDu ${nf(r.thdU, 1)}%`]);
        setL(mtr, [`${nf(r.P * 24 / 1000, 1)} МВт·ц/өдөр`, `Pmax ${nf(profile().A.mx, 0)} кВт`]);
        setL(vS, X.p.ctl === "vfd" ? [`${nf(50 * nfan, 1)} Гц`, `${nf(f.now, 1)} кВт`] : ["BYPASS 50 Гц", `${nf(f.now, 1)} кВт`]);
        setL(lblA, `cos φ ${nf(r.cos2, 3)}${r.lead ? " (C)" : ""} · I ${nf(r.I2, 0)} А`);
        setL(lblC, `Q_c ${nf(r.Qc, 0)}/${nf(r.Qreq, 0)} квар${autoOn ? " · АВТО" : ""}${blown.some((b) => b) ? " · F тасарсан!" : ""}`);
        setL(lblF, `${X.p.flow} % урсгал: ${nf(f.now, 1)} кВт (${{ valve: "хаалт", damper: "дампер", vfd: "VFD" }[X.p.ctl]})`);
        drawHolo(r); if (X.p.gv === "tri" || X.p.gv === "harm") setChart();
      }
    },
    read() {
      const r = calc(), f = fan(), pr = profile(), r0 = calc([0, 0, 0, 0]), dLk = (r0.L1 - r.L2) * +X.p.hrs;
      return [["P / Q / S", `${nf(r.P * nz[0], 0)} кВт / ${nf(r.Qn * nz[1], 0)} квар / ${nf(r.S2 * nz[2], 0)} кВА`], ["cos φ (шилжилт / жинхэнэ)", `${nf(r.cos2, 3)}${r.lead ? " C" : ""} / ${nf(r.truePF, 3)}`], ["I", nf(r.I2 * nz[3], 0), "А"],
        ["Алдагдал (фидер+Тр)", `${nf(r.L2, 2)} кВт (нөхөлтгүй ${nf(r0.L1, 2)})`], ["Трансформаторын ачаалал", nf(r.S2 / +X.p.ST * 100, 0), "%"], ["Q_c шаардлагатай / суурилсан", `${nf(r.Qreq, 0)} / ${nf(r.Qc, 0)} квар (${nf(r.Cuf, 0)} мкФ/фаз)`],
        ["U шин · өсөлт Q_c·u_k/S_T", `${nf(r.Ubus, 0)} В · +${nf(r.dUc, 2)} %`], ["THD_i / THD_u", `${nf(r.thdI, 1)} % / ${nf(r.thdU, 1)} %`], ["Резонансын эрэмбэ h_r", Number.isFinite(r.hr) ? `${nf(r.hr, 2)}${!(+X.p.det) && (Math.abs(r.hr - 5) < 0.6 || Math.abs(r.hr - 7) < 0.7) ? " ⚠" : ""}` : "—"], ["Конденсаторын I_rms", `${nf(r.capR, 2)}·I_н${blown.some((b) => b) ? " (F тасарсан)" : ""}`],
        ["Сэнс: хаалт / VFD", `${nf(f.thr, 1)} / ${nf(f.vfd, 1)} кВт`], ["Хэмнэлт (VFD)", `${nf(f.dk / 1000, 1)} МВт·ц · ${nf(f.dT / 1e6, 1)} сая ₮/жил`], ["Эргэн төлөгдөх (VFD)", Number.isFinite(f.pb) ? nf(f.pb, 1) : "—", "жил"],
        ["K_дүүргэлт · чадлын төлбөр", `${nf((shift ? pr.B : pr.A).lf, 2)} · ${nf((shift ? pr.B : pr.A).dem / 1e6, 2)} сая ₮/сар`], ["Хувийн зарцуулалт", nf(pr.A.E / +X.p.tpd, 2), "кВт·ц/т"], ["CO₂ бууралт (жишээ)", nf((dLk + f.dk) * +X.p.co2 / 1000, 1), "т/жил"]];
    },
    busy: () => false,
    snap: () => ({ on, blown, autoOn, shift }),
    load(s) { if (!s) return; const a = (v) => (Array.isArray(v) && v.length === 4 ? v.map((x) => (x ? 1 : 0)) : [0, 0, 0, 0]); on = a(s.on); blown = a(s.blown); autoOn = !!s.autoOn; shift = !!s.shift; X.act("auto", { on: autoOn }); X.act("shift", { on: shift }); setChart(); dirty = true; },
  };
  shadow(lvb); shadow(vfd); shadow(fanG); motors.forEach((m) => shadow(m.g));
  return I;
};

L.sim("melec", (X, mode, sub) => (ME[mode] || ME.xfmr)(X, sub));
})();
