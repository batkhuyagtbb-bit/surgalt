/* surgalt.mn — лабораторийн хөдөлгүүр «hv»: цахилгаан дамжуулах шугам, өндөр хүчдэлийн техник, тусгаарлагч, оношилгоо
   (их сургуулийн «Цахилгааны инженерчлэл» хөтөлбөр).
   line — 110–500 кВ-ын агаарын шугам: утасны огтлол, багц, фазын зайнаас R₀, X₀, B₀; богино / π / урт (ABCD) загвар; тогтмол U₁
          үед хүлээн авах талын U₂-г |A·x + B·S*|² = |U₁|²·x тэгшитгэлээр; хүчдэлийн уналт, зохицуулалт, Ферранти, SIL, P–δ,
          дамжуулах хязгаар, алдагдал, шунт реактор, титэм разряд (Пик, агаарын нягт 1350 м), дулааны хязгаар, хүчдэлийн профиль
   hv   — өндөр хүчдэлийн танхим: туршилтын трансформатор + бөмбөлөг завсар (IEC 60052-ын ойролцоолол, δ засвар), Пашений муруй,
          жигд / жигд бус орон (Пикийн титэм эхлэх хүчдэл), Марксын генератор (1.2/50 мкс, T₁, T₂, η, U₅₀ дээш-доош арга),
          бүрхүүлийн разряд (хуурай / нойтон / бохир, IEC 60815 USCD), гинжин тусгаарлагчийн хүчдэлийн хуваарилалт ба цагираг,
          хашааны блоклол ба газардуулах саваа
   ins  — тусгаарлагч материал: Шерингийн гүүр (ε_r, tg δ — Дебайн релаксац + дамжуулалт, f ба T-ийн хамаарал, чийг),
          цохилтын бат бэх (IEC 60243, Вейбуллын статистик), мегаомметр (R15/R60 DAR, PI — IEEE 43, 40 °C засвар),
          дулааны хуучрал (Аррениус, IEC 60216 температурын индекс, Монтсингерийн дүрэм), трансформаторын тосны BDV (IEC 60156)
   diag — трансформаторын оношилгоо: тосон дахь ууссан хий (Дювалийн гурвалжин, Роджерсын харьцаа, IEC 60599, IEEE C57.104 TDCG,
          CO₂/CO), хэсэгчилсэн разряд (IEC 60270 калибровк, PDIV/PDEV, PRPD хээ), ороомгийн тогтмол гүйдлийн эсэргүүцэл
          (75 °C засвар, тэнцвэргүй байдал), SFRA (шаталсан RLC загвар, DL/T 911-ийн R_LF/R_MF/R_HF), сохор гэмтлийн хувилбар.
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том объектыг масштабтай загвараар үзүүлнэ). Хэмжилтийн шуугиан —
   сийдтэй санамсаргүй тоо. Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай зурна. */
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

/* ======================= hv-ийн нэмэлт туслахууд ======================= */
const DEG = 180 / Math.PI;
const ccosh = (a) => [Math.cosh(a[0]) * Math.cos(a[1]), Math.sinh(a[0]) * Math.sin(a[1])];
const csinh = (a) => [Math.sinh(a[0]) * Math.cos(a[1]), Math.cosh(a[0]) * Math.sin(a[1])];
const csqrt = (a) => { const r = Math.sqrt(cabs(a)), t = Math.atan2(a[1], a[0]) / 2; return [r * Math.cos(t), r * Math.sin(t)]; };
const cconj = (a) => [a[0], -a[1]], cang = (a) => Math.atan2(a[1], a[0]), cscale = (a, k) => [a[0] * k, a[1] * k];
// 2×2 комплекс (ABCD) матрицын үржвэр: [A, B, C, D]
const mmul = (P, Q) => [cadd(cmul(P[0], Q[0]), cmul(P[1], Q[2])), cadd(cmul(P[0], Q[1]), cmul(P[1], Q[3])), cadd(cmul(P[2], Q[0]), cmul(P[3], Q[2])), cadd(cmul(P[2], Q[1]), cmul(P[3], Q[3]))];
function erf(x) { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); }
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
// далайн түвшнээс h м-т агаарын даралт (кПа, ISA) ба харьцангуй нягт δ = (p/101.3)·(293/(273 + t))
const pAlt = (h) => 101.325 * Math.pow(1 - 2.25577e-5 * h, 5.25588);
const delta = (p, t) => (p / 101.325) * (293 / (273 + t));
// шугаман регресс [[x,y],…] → {a, b, r2}
function lfit(P) { const n = P.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0; for (const [x, y] of P) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n, st = syy - sy * sy / n, se = P.reduce((q, [x, y]) => q + (y - a * x - b) ** 2, 0);
  return { a, b, r2: st > 0 ? 1 - se / st : 1 }; }
// торон хийц: олон саваа нэг InstancedMesh-д — {add(r, [x,y,z], [x,y,z]), build() → InstancedMesh}
function struts(X, mat, o = {}) {
  const S = [];
  return { add(r, a, b) { S.push([r, a, b]); }, build() {
    const geo = new T.CylinderGeometry(1, 1, 1, o.seg || 6, 1); geo.translate(0, 0.5, 0);
    const im = new T.InstancedMesh(geo, typeof mat === "string" ? X.mat(mat, { m: 0.6, r: 0.4 }) : mat, Math.max(1, S.length)), m4 = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), d = new T.Vector3();
    S.forEach(([r, a, b], i) => { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = d.length() || 1e-6; q.setFromUnitVectors(UP, d.divideScalar(len)); m4.compose(p.set(a[0], a[1], a[2]), q, s.set(r, len, r)); im.setMatrixAt(i, m4); });
    im.frustumCulled = false; im.castShadow = true; return im; } };
}
// П хэлбэрийн торон тулгуур (шугам x тэнхлэгийн дагуу): хоёр хөл z = ±zl, хөндлөвч y = h, хагас урт arm; аянгын трос 2
function portal(X, st, x, h, zl, arm, o = {}) {
  const bw = o.bw || 0.26, tw = 0.09, n = o.n || 6, cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  [-1, 1].forEach((sz) => {
    const w = (y) => lerp(bw, tw, y / h), z0 = sz * zl;
    cs.forEach(([a, b]) => st.add(0.022, [x + a * bw, 0, z0 + b * bw], [x + a * tw, h, z0 + b * tw]));
    for (let i = 0; i < n; i++) { const y0 = h * i / n, y1 = h * (i + 1) / n, w0 = w(y0), w1 = w(y1);
      for (let f = 0; f < 4; f++) { const [a0, b0] = cs[f], [a1, b1] = cs[(f + 1) % 4];
        st.add(0.009, [x + a0 * w0, y0, z0 + b0 * w0], [x + a1 * w1, y1, z0 + b1 * w1]); st.add(0.009, [x + a1 * w0, y0, z0 + b1 * w0], [x + a0 * w1, y1, z0 + b0 * w1]); } }
    st.add(0.016, [x - tw, h, z0 - tw], [x, h + 0.55, z0]); st.add(0.016, [x + tw, h, z0 + tw], [x, h + 0.55, z0]); // тросны оргил
  });
  const bh = 0.22, bd = 0.14, m = Math.ceil(arm * 2 / 0.3);
  [[-bd, 0], [bd, 0], [-bd, bh], [bd, bh]].forEach(([dx, dy]) => st.add(0.016, [x + dx, h + dy, -arm], [x + dx, h + dy, arm]));
  for (let i = 0; i < m; i++) { const z0 = -arm + 2 * arm * i / m, z1 = -arm + 2 * arm * (i + 1) / m;
    st.add(0.008, [x - bd, h, z0], [x - bd, h + bh, z1]); st.add(0.008, [x + bd, h, z0], [x + bd, h + bh, z1]); st.add(0.008, [x - bd, h + bh, z0], [x + bd, h + bh, z1]); }
}
// тавган тусгаарлагчийн гинж (дээрээс доош): n таваг, алхам p, радиус r → {g, discs[], len}; o.own — таваг бүр тусдаа материал
function discString(X, n, r, p, hex = "#7fa7c4", o = {}) {
  const g = new T.Group(), prof = [[0.05, 0], [0.3, 0.05], [0.92, 0.13], [1, 0.19], [0.78, 0.28], [0.4, 0.38], [0.22, 0.5], [0.05, 0.52]].map(([a, b]) => [a * r, b * r]);
  const proto = X.lathe(prof, hex, { r: 0.18, seg: o.seg || 22 }), cap = X.cyl(r * 0.2, r * 0.24, r * 0.32, X.mat("#9ca3af", { m: 0.8, r: 0.3 }), { seg: 10 }), discs = [], caps = [];
  for (let i = 0; i < n; i++) { const d = i ? proto.clone() : proto; if (o.own) d.material = own(X, hex, { r: 0.18 }); d.position.y = -p * (i + 1); g.add(d); discs.push(d);
    const c = cap.clone(); c.position.y = -p * (i + 1) + r * 0.48; g.add(c); caps.push(c); }
  return { g, discs, caps, len: p * n };
}
// гэрэлтэх цэгүүд (титэм, оч, хэсэгчилсэн разряд): {mesh, set(i, [x,y,z], s), hideAll(), op(v)}
function glows(X, n, hex = "#c4b5fd", r = 0.06) {
  const im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), basic(X, { c: hex, op: 0.8, add: true }), n), m4 = new T.Matrix4();
  im.frustumCulled = false; im.renderOrder = 6;
  const G = { mesh: im, set(i, p, s) { m4.makeScale(s, s, s); m4.setPosition(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }, done() { im.instanceMatrix.needsUpdate = true; },
    hideAll() { m4.makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, m4); im.instanceMatrix.needsUpdate = true; }, op(v) { im.material.opacity = clamp(v, 0, 1); } };
  G.hideAll(); return G;
}
// цахилгаан нум / оч (хоёр цэгийн хооронд зигзаг шугам): {line, fire(a, b, amp), set(vis)}
function spark(X, n = 14, hex = "#e0e7ff") {
  const pos = new Float32Array(n * 3), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const line = new T.Line(geo, new T.LineBasicMaterial({ color: X.col(hex), transparent: true, opacity: 1, toneMapped: false, blending: T.AdditiveBlending }));
  line.frustumCulled = false; line.visible = false; line.renderOrder = 7;
  return { line, fire(a, b, amp = 0.06, rnd = Math.random) { for (let i = 0; i < n; i++) { const u = i / (n - 1), j = i && i < n - 1 ? 1 : 0;
      pos[i * 3] = lerp(a[0], b[0], u) + j * (rnd() - 0.5) * amp; pos[i * 3 + 1] = lerp(a[1], b[1], u) + j * (rnd() - 0.5) * amp; pos[i * 3 + 2] = lerp(a[2], b[2], u) + j * (rnd() - 0.5) * amp; }
    geo.attributes.position.needsUpdate = true; line.visible = true; }, set(v) { line.visible = v; } };
}
// шилэн хаалттай торон хашааны хаалга (+x тэнхлэгийн дагуу өргөн w): {g, door, set(open)}
function gate3(X, w, h, hex = "#f59e0b") {
  const g = new T.Group(), door = new T.Group(), m = X.mat(hex, { r: 0.5 });
  [0, w].forEach((x) => { const p = X.cyl(0.04, 0.045, h, m, { seg: 8 }); p.position.x = x; g.add(p); });
  const fr = new T.Group(); door.add(fr);
  [[w / 2, 0.05], [w / 2, h - 0.05]].forEach(([x, y]) => { const b = X.box(w - 0.1, 0.04, 0.04, m); b.position.set(x, y - 0.02, 0); fr.add(b); });
  const mesh = X.box(w - 0.12, h - 0.14, 0.01, own(X, "#94a3b8", { op: 0.35, side: true })); mesh.position.set(w / 2, 0.07, 0); fr.add(mesh);
  g.add(door); let cur = 0, tgt = 0;
  return { g, door, set(o) { tgt = o ? 1 : 0; }, tick(dt) { cur += (tgt - cur) * Math.min(1, dt * 5); door.rotation.y = -cur * 1.4; }, get open() { return tgt > 0.5; } };
}
const ME = {};
// параметрийн мөрүүдээс зөвхөн тухайн дэд туршилтад хэрэгтэйг харуулна (+ хажуугийн самбарт товч заавар)
function showParams(X, keys, hint) {
  try { const box = X.ui(hint || ""), side = box && box.closest ? box.closest(".lab-side") : null; if (!side) return;
    side.querySelectorAll("[data-p]").forEach((el) => { const row = el.closest(".lab-pr"); if (row) row.style.display = keys.includes(el.dataset.p) ? "" : "none"; }); } catch (e) { /* самбаргүй (headless) */ }
}
// шошгыг хоосон үед нууна
const setLS = (l, s) => { setL(l, s); const h = !s; if (l._h !== h) { l._h = h; l.show(!h); } };

/* ======================= line — цахилгаан дамжуулах шугам ======================= */
ME.line = (X) => {
  // АС утас: d — диаметр (мм), R — R₂₀ (Ом/км), I — зөвшөөрөгдөх гүйдэл (А, +25 °C агаар), nb — багц дахь утас
  const COND = {
    "120": { n: "АС-120/19", d: 15.2, R: 0.249, I: 390, nb: 1 }, "185": { n: "АС-185/29", d: 18.8, R: 0.162, I: 510, nb: 1 },
    "240": { n: "АС-240/32", d: 21.6, R: 0.121, I: 610, nb: 1 }, "300": { n: "АС-300/39", d: 24.0, R: 0.098, I: 690, nb: 1 },
    "400": { n: "АС-400/51", d: 27.5, R: 0.075, I: 835, nb: 1 }, "2x300": { n: "2×АС-300/39", d: 24.0, R: 0.098, I: 690, nb: 2 },
    "3x400": { n: "3×АС-400/51", d: 27.5, R: 0.075, I: 835, nb: 3 },
  };
  const SPACE = { 110: 4.0, 220: 7.0, 330: 9.0, 500: 12.0 }, MODEL = { short: "богино", pi: "π (дунд)", long: "урт (ABCD)" };
  const ALT = 1350, DEL = delta(pAlt(ALT), 20), TC = 40, ASUB = 0.4;
  let loadOn = true, rain = false, view = "prof", dirty = true, trans = 0, cmpDone = false, s = null;
  const disp = { U1: 0, U2: 0, P: 0 }, gt = gate(8);

  /* ---------- тооцоо ---------- */
  function lineK() {
    const U = +X.p.U, c = COND[X.p.cond] || COND["240"], nb = c.nb, D = SPACE[U] || 7, r = c.d / 2000, gmr = 0.809 * r;
    const Rb = nb > 1 ? ASUB / (2 * Math.sin(Math.PI / nb)) : 0, Deq = Math.cbrt(2) * D;
    const geq = nb === 1 ? gmr : Math.pow(nb * gmr * Math.pow(Rb, nb - 1), 1 / nb), req = nb === 1 ? r : Math.pow(nb * r * Math.pow(Rb, nb - 1), 1 / nb);
    const r1 = c.R * (1 + 0.00403 * (TC - 20)) / nb, x1 = W50 * 2e-4 * Math.log(Deq / geq), b1 = W50 * TAU * 8.854e-12 * 1000 / Math.log(Deq / req);
    // титэм: гадаргуугийн хүчлэг (кВ/см, үйлчлэх) ба эхлэх хүчлэг (Пик)
    const rc = r * 100, Uph = (+X.p.Us) * U / SQ3, Eav = Uph / (nb * rc * Math.log(Deq / req)), Emax = Eav * (1 + (nb > 1 ? (nb - 1) * r / Rb : 0));
    const m = 0.85 * (rain ? 0.8 : 1), E0 = 21.2 * m * DEL * (1 + 0.301 / Math.sqrt(DEL * rc)), U0 = Uph * E0 / Emax;
    const Pcor = Uph > U0 ? 3 * 241e-5 / DEL * (50 + 25) * Math.sqrt(req / Deq) * (Uph - U0) ** 2 * (rain ? 1 : 0.25) : (rain ? 0.4 : 0.05) * nb; // кВт/км
    return { U, c, nb, D, Deq, r, req, geq, Rb, r1, x1, b1, Imax: c.I * nb, Eav, Emax, E0, Pcor, cor: Emax / E0 };
  }
  function abcd(k, len, model) {
    const z = [k.r1, k.x1], y = [0, k.b1], Z = cscale(z, len), Y = cscale(y, len);
    if (model === "short") return [C(1), Z, C(0), C(1)];
    if (model === "pi") { const ZY = cmul(Z, Y), A = cadd(C(1), cscale(ZY, 0.5)); return [A, Z, cmul(Y, cadd(C(1), cscale(ZY, 0.25))), A]; }
    const gl = cscale(csqrt(cmul(z, y)), len), Zc = csqrt(cdiv(z, y)), sh = csinh(gl), ch = ccosh(gl);
    return [ch, cmul(Zc, sh), cdiv(sh, Zc), ch];
  }
  function solve(o = {}) {
    const k = lineK(), len = o.len ?? +X.p.len, model = o.model || X.p.model, U = k.U, kc = (o.kc ?? +X.p.kc) / 100;
    // цуваа конденсатор шугамын дунд: M = M(L/2)·[1, −jX_c; 0, 1]·M(L/2), X_c = k_c·X₀·L
    const M0 = kc > 0 ? (() => { const h = abcd(k, len / 2, model); return mmul(mmul(h, [C(1), [0, -kc * k.x1 * len], C(0), C(1)]), h); })() : abcd(k, len, model);
    const QL = o.QL ?? +X.p.QL, YL = [0, -QL / (U * U)], M = mmul(M0, [C(1), C(0), YL, C(1)]), A = M[0], B = M[1];
    const Vs = (+X.p.Us) * U * 1e3 / SQ3, on = o.on ?? loadOn, P = on ? (o.P ?? +X.p.P) : 0, pf = clamp(o.pf ?? +X.p.pf, 0.5, 1), Q = P * Math.tan(Math.acos(pf));
    // |A·x + B·S*|² = |U₁|²·x (x = |U₂|²); ачааллын үржвэр λ_max = U₁²/(r + 2|A||BS*|) — «хамар» цэг (хүчдэлийн тогтворжилтын хязгаар)
    const S0 = [P * 1e6 / 3, Q * 1e6 / 3], BS0 = cmul(B, cconj(S0)), r0 = 2 * (A[0] * BS0[0] + A[1] * BS0[1]), q0 = cabs(BS0), den = r0 + 2 * cabs(A) * q0;
    const lmax = P > 0 && den > 0 ? Vs * Vs / den : Infinity, collapse = lmax < 1, lam = collapse ? lmax : 1, S = cscale(S0, lam);
    const a2 = cabs(A) ** 2, bq = r0 * lam - Vs * Vs, cq = (q0 * lam) ** 2, disc = Math.max(0, bq * bq - 4 * a2 * cq), x = (-bq + Math.sqrt(disc)) / (2 * a2);
    const Vr = Math.sqrt(Math.max(x, 1)), Ir = cscale(cconj(S), 1 / Vr), IrL = cadd(Ir, cscale(YL, Vr));
    const Vsc = cadd(cscale(A, Vr), cmul(B, Ir)), Is = cadd(cscale(M[2], Vr), cmul(M[3], Ir)), Ss = cmul(Vsc, cconj(Is));
    const Ps = 3 * Ss[0] / 1e6, Qs = 3 * Ss[1] / 1e6, dl = cang(Vsc) * DEG, U2 = Vr * SQ3 / 1e3, U1 = cabs(Vsc) * SQ3 / 1e3;
    const Unl = U1 / cabs(A), Zc = csqrt(cdiv([k.r1, k.x1], [0, k.b1])), SIL = U * U / Math.sqrt(k.x1 / k.b1);
    const al = cang(A), be = cang(B), Vn = U * 1e3 / SQ3, pd = (d) => 3 * (Vs * Vn / cabs(B) * Math.cos(be - d) - cabs(A) * Vn * Vn / cabs(B) * Math.cos(be - al)) / 1e6;
    const Pmax = pd(be), I1 = cabs(Is), I2 = cabs(IrL), Ich = U * U * k.b1 * len;
    return { k, len, model, M, A, B, Vs, Vr, Ir, IrL, Vsc, Is, P: P * lam, Q: Q * lam, Preq: P, lmax, pf, Ps, Qs, dl, U1, U2, Unl, Zc, SIL, Pmax, pd, I1, I2, Ich, collapse, QL,
      dP: Ps - P * lam, eta: Ps > 1e-6 ? P * lam / Ps * 100 : 0, VR: (Unl - U2) / U2 * 100, dU: (U1 - U2) / U * 100,
      Pcor: k.Pcor * len / 1000, over: Math.max(I1, I2) > k.Imax, beta: be, alpha: al };
  }
  function profile(o) {
    const q = solve(Object.assign({ model: "long" }, o)), k = q.k, z = [k.r1, k.x1], y = [0, k.b1], g = csqrt(cmul(z, y)), Zc = csqrt(cdiv(z, y)), out = [];
    for (let i = 0; i <= 40; i++) { const xr = q.len * i / 40, gl = cscale(g, xr), V = cadd(cscale(ccosh(gl), q.Vr), cmul(cmul(Zc, csinh(gl)), q.IrL)); out.push([+(q.len - xr).toFixed(2), fin(cabs(V) * SQ3 / 1e3)]); }
    return out.reverse();
  }

  /* ---------- 3D: шугамын диорама ---------- */
  const TX = [-4.9, -1.65, 1.65, 4.9], ARMY = 3.7, ZP = [-1.05, 0, 1.05], LS = 0.5, GX = 7.0, GY = 2.15;
  X.add(X.box(16, 0.05, 6.8, "#7c9767", { r: 0.95 }), 0, 0, 0);
  const st = struts(X, X.mat("#8d98a5", { m: 0.65, r: 0.4 }));
  TX.forEach((x) => portal(X, st, x, ARMY, 0.62, 1.3));
  [-GX, GX].forEach((x) => portal(X, st, x, GY, 0.95, 1.25, { bw: 0.12, n: 3 }));
  X.g.add(st.build());
  const strings = [];
  TX.forEach((x) => ZP.forEach((z) => { const s1 = discString(X, 7, 0.07, 0.07, "#7fb0cf"); s1.g.position.set(x, ARMY, z); X.g.add(s1.g); strings.push(s1); }));
  // утас: фаз бүрийн материал (дулааны хязгаар хэтрэхэд улайна)
  const wmat = own(X, "#c9ced6", { m: 0.75, r: 0.3, e: "#ff3b1f", ei: 0 }), attach = (x) => x === -GX || x === GX ? GY - 0.05 : ARMY - LS;
  const XS = [-GX, ...TX, GX], paths = [], corPts = [];
  ZP.forEach((z) => { const path = [];
    for (let i = 0; i < XS.length - 1; i++) { const a = [XS[i], attach(XS[i]), z], b = [XS[i + 1], attach(XS[i + 1]), z], sag = 0.42;
      X.wire(a, b, wmat, { sag, r: 0.022 }); path.push(a);
      for (let j = 1; j < 6; j++) { const u = j / 6, yy = lerp(a[1], b[1], u) - 4 * sag * u * (1 - u); path.push([lerp(a[0], b[0], u), yy, z]); corPts.push([lerp(a[0], b[0], u), yy, z]); } }
    path.push([GX, attach(GX), z]); paths.push(path); });
  const flows = paths.map((p) => { const f = pulses(X, p, 22, 0.045, "#fde047"); X.g.add(f.mesh); return f; });
  const cor = glows(X, corPts.length, "#c4b5fd", 0.07); X.g.add(cor.mesh);
  // илгээх ДС: трансформатор, шин; хүлээн авах ДС: таслуур, реактор, ачаалал (үйлдвэр)
  const tS = xfmrModel(X, { w: 1.5, h: 1.2, d: 0.9, hvH: 0.55, plate: "ТДЦ 220/15.75" }); tS.g.scale.setScalar(0.62); X.add(tS.g, -7.0, 0.05, -2.55);
  const tR = xfmrModel(X, { w: 1.5, h: 1.2, d: 0.9, hvH: 0.55, plate: "АТДЦТН 220/110" }); tR.g.scale.setScalar(0.62); X.add(tR.g, 7.0, 0.05, -2.55);
  const cbM = own(X, "#16a34a", { r: 0.4 }), cb = X.box(0.35, 0.7, 0.35, "#94a3b8", { m: 0.4 }); X.add(cb, 5.3, 0.05, 1.85);
  const cbHead = X.box(0.4, 0.18, 0.4, cbM); X.add(cbHead, 5.3, 0.75, 1.85); X.tag(cbHead, "Хүлээн авах талын таслуур (ачаалал залгах/салгах)", () => I.onAction("load"));
  const reac = new T.Group(); reac.add(X.cyl(0.42, 0.42, 0.85, "#64748b", { m: 0.3, r: 0.5 }));
  for (let i = 0; i < 6; i++) { const f = X.box(0.05, 0.6, 0.3, "#475569"); f.position.set(Math.cos(i) * 0.47, 0.12, Math.sin(i) * 0.47); f.rotation.y = -i; reac.add(f); }
  const rb = bushing(X, 0.45, 0.05); rb.position.y = 0.85; reac.add(rb); X.add(reac, 5.6, 0.05, -1.9); X.tag(reac, "Шунт реактор (Ферранти эффектийг нөхөх)");
  const scap = new T.Group(); [-0.35, 0.35].forEach((x) => [-0.22, 0.22].forEach((z) => { const p = bushing(X, 0.8, 0.035); p.position.set(x, 0, z); scap.add(p); }));
  const plat = X.box(1.0, 0.08, 0.7, "#64748b", { m: 0.4 }); plat.position.y = 0.86; scap.add(plat);
  for (let i = 0; i < 3; i++) { const cu = X.box(0.22, 0.32, 0.46, "#e5e7eb", { r: 0.5 }); cu.position.set(-0.3 + i * 0.3, 0.94, 0); scap.add(cu); }
  X.add(scap, 0, 0.05, 2.3); X.tag(scap, "Цуваа конденсаторын батерей (тусгаарлагдсан тавцан, MOV хамгаалалттай)");
  const fac = new T.Group(), winM = own(X, "#fde68a", { e: "#fbbf24", ei: 0 });
  [[0, 0, 1.4, 0.8, 1.0], [1.0, -0.2, 0.7, 1.2, 0.8]].forEach(([x, z, w, h, d]) => { const b = X.box(w, h, d, "#cbd5e1", { r: 0.7 }); b.position.set(x, 0, z); fac.add(b);
    for (let i = 0; i < 3; i++) { const wn = X.box(w * 0.18, h * 0.2, 0.01, winM); wn.position.set(x - w * 0.3 + i * w * 0.3, h * 0.5, z + d / 2 + 0.006); fac.add(wn); } });
  const stack = X.cyl(0.09, 0.12, 1.5, "#94a3b8"); stack.position.set(-0.5, 0, -0.2); fac.add(stack); X.add(fac, 6.5, 0.05, 2.4); X.tag(fac, "Ачаалал (P + jQ)");
  const lbS = X.label("", [-GX, GY + 0.9, 0]), lbR = X.label("", [GX, GY + 0.9, 0]), lbM = X.label("", [0, 0.3, 3.0]);
  // HMI самбар
  const hmi = board(X, 8.4, 3.0, { y: 4.6, px: 1100, bg: "#0b1220", frame: "#1e293b" }); X.add(hmi.g, 0, 0, -3.3);
  shadow(tS.g); shadow(tR.g); shadow(reac); shadow(fac);

  function drawHMI(c, W, H) {
    const q = s, k = q.k; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    txt(c, `ЦДШ ${k.U} кВ · ${k.c.n} · ${q.len} км · ${MODEL[q.model]}${+X.p.kc ? ` · k_c ${X.p.kc} %` : ""} · Z_c = ${nf(cabs(q.Zc), 0)} Ом · SIL = ${nf(q.SIL, 0)} МВт`, 18, 24, { f: F(22, 800), c: "#e2e8f0" });
    // фазорын диаграм (U₂ — суурь)
    const ox = 40, oy = 300, sc = 250 / Math.max(q.Vr, cabs(q.Vsc)), vs = cscale(q.Vsc, sc), ir = q.Ir, im = Math.min(200, cabs(q.IrL) / Math.max(1, k.Imax) * 150);
    const arr = (x0, y0, x1, y1, col, w = 4, dash) => { c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
      const a = Math.atan2(y1 - y0, x1 - x0); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - 14 * Math.cos(a - 0.35), y1 - 14 * Math.sin(a - 0.35)); c.lineTo(x1 - 14 * Math.cos(a + 0.35), y1 - 14 * Math.sin(a + 0.35)); c.fill(); };
    c.strokeStyle = "#1e293b"; c.lineWidth = 1; c.strokeRect(14, 48, 330, 320);
    arr(ox, oy, ox + q.Vr * sc, oy, "#60a5fa"); arr(ox, oy, ox + vs[0], oy - vs[1], "#f87171"); arr(ox + q.Vr * sc, oy, ox + vs[0], oy - vs[1], "#fbbf24", 3, [7, 5]);
    if (cabs(q.IrL) > 1e-3) { const a = cang(q.IrL); arr(ox, oy, ox + Math.cos(a) * im, oy - Math.sin(a) * im, "#4ade80", 3); }
    txt(c, "U₂", ox + q.Vr * sc - 10, oy + 20, { f: F(20, 800), c: "#60a5fa" }); txt(c, "U₁", ox + vs[0] + 6, oy - vs[1] - 14, { f: F(20, 800), c: "#f87171" });
    txt(c, "I·Z", ox + (q.Vr * sc + vs[0]) / 2 + 8, oy - vs[1] / 2 - 18, { f: F(18, 800), c: "#fbbf24" }); txt(c, "I₂", ox + 8, oy - 46, { f: F(18, 800), c: "#4ade80" });
    txt(c, `δ = ${nf(q.dl, 2)}°`, 24, 70, { f: F(22, 800), c: "#e2e8f0" }); txt(c, "Фазорын диаграм", 24, 352, { f: F(17, 700), c: "#94a3b8" });
    // хоёр талын хэмжилт
    const col = (x, ttl, rows, cc) => { txt(c, ttl, x, 70, { f: F(21, 800), c: cc }); rows.forEach(([n, v], i) => { txt(c, n, x, 108 + i * 40, { f: F(20, 700), c: "#94a3b8" }); txt(c, v, x + 300, 108 + i * 40, { f: FM(24), c: "#e2e8f0", a: "right" }); }); };
    col(370, "ИЛГЭЭХ ТАЛ", [["U₁, кВ", nf(disp.U1, 1)], ["I₁, А", nf(q.I1, 0)], ["P₁, МВт", nf(q.Ps, 1)], ["Q₁, Мвар", nf(q.Qs, 1)], ["cos φ₁", nf(q.Ps / Math.max(1e-6, Math.hypot(q.Ps, q.Qs)), 3)]], "#f87171");
    col(700, "ХҮЛЭЭН АВАХ", [["U₂, кВ", nf(disp.U2, 1)], ["I₂, А", nf(q.I2, 0)], ["P₂, МВт", nf(q.P, 1)], ["Q₂, Мвар", nf(q.Q, 1)], ["ΔP, МВт", nf(q.dP, 2)]], "#60a5fa");
    // хязгаарын баганууд
    const bar = (y, n, v, lim, txtv) => { const x0 = 370, w = 640; txt(c, n, x0, y, { f: F(18, 700), c: "#cbd5e1" }); c.fillStyle = "#1e293b"; c.fillRect(x0 + 150, y - 11, w - 260, 22);
      const f = clamp(v, 0, 1.5) / 1.5; c.fillStyle = v > lim ? "#ef4444" : v > lim * 0.85 ? "#f59e0b" : "#22c55e"; c.fillRect(x0 + 150, y - 11, (w - 260) * f, 22);
      c.fillStyle = "#e2e8f0"; c.fillRect(x0 + 150 + (w - 260) * lim / 1.5 - 1, y - 15, 3, 30); txt(c, txtv, x0 + w, y, { f: FM(19), c: "#e2e8f0", a: "right" }); };
    bar(318, "U₂ / Uн", disp.U2 / k.U, 1.1, `${nf(disp.U2 / k.U * 100, 1)} %`); bar(350, "I / I_доп", Math.max(q.I1, q.I2) / k.Imax, 1, `${nf(Math.max(q.I1, q.I2) / k.Imax * 100, 0)} %`);
    if (q.collapse) txt(c, "⚠ ХҮЧДЭЛ НУРАЛТ — горим оршихгүй (P > P_max)", 1080, 386, { f: F(22, 800), c: "#f87171", a: "right" });
    else if (k.cor > 1) txt(c, `⚡ Титэм: E = ${nf(k.Emax, 1)} > E₀ = ${nf(k.E0, 1)} кВ/см`, 1080, 386, { f: F(19, 800), c: "#c4b5fd", a: "right" });
  }

  /* ---------- график ---------- */
  function chartProf() {
    const U = +X.p.U; view = "prof"; X.plotClear();
    X.chartCfg({ x: "Илгээх талаас зай, км", y: "U, кВ (шугамын)", type: "line", series: [{ n: "Хоосон явалт", c: "#7c3aed" }, { n: "P = SIL, cos φ = 1", c: "#16a34a" }, { n: "Одоогийн горим", c: "#e11d48" }],
      lines: [{ y: U * 1.1, n: "+10 %", c: "#dc2626" }, { y: U, n: "Uн", c: "#64748b" }, { y: U * 0.9, n: "−10 %", c: "#f59e0b" }], xr: null, yr: null });
    X.plotSet(0, profile({ on: false })); X.plotSet(1, profile({ on: true, P: s.SIL, pf: 1 })); X.plotSet(2, profile({}));
  }
  function chartPd() {
    view = "pd"; X.plotClear(); const q = s, h = solve({ len: q.len / 2 }), pts = [], p2 = [];
    for (let d = 0; d <= 180; d += 3) { pts.push([d, fin(q.pd(d * Math.PI / 180))]); p2.push([d, fin(h.pd(d * Math.PI / 180))]); }
    X.chartCfg({ x: "δ, ° (U₁ ба U₂-ын хоорондох өнцөг)", y: "P₂, МВт", type: "line", series: [{ n: `L = ${q.len} км`, c: "#2563eb" }, { n: `L = ${q.len / 2} км`, c: "#94a3b8" }, { n: "Ажлын цэг", c: "#e11d48" }],
      lines: [{ y: q.SIL, n: "SIL", c: "#16a34a" }, { x: q.beta * DEG, n: "δ = β (P_max)", c: "#7c3aed" }], xr: [0, 180], yr: null });
    X.plotSet(0, pts); X.plotSet(1, p2); if (loadOn && !q.collapse) X.plotSet(2, [[q.dl, q.P]]);
  }
  const redraw = () => (view === "pd" ? chartPd() : view === "sc" ? chartSC() : chartProf());
  // Сент-Клэрийн муруй: уртаас хамаарах дамжуулах чадварын гурван хязгаар (дулаан, ΔU ≤ 5 %, δ ≤ 30°)
  function chartSC() {
    view = "sc"; X.plotClear(); const U = +X.p.U, k = lineK(), Pth = SQ3 * U * k.Imax * +X.p.pf / 1000, th = [], vd = [], stb = [], mn = [];
    const bis = (ok) => { let lo = 0, hi = 4 * Pth + 3000; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } return lo; };
    for (let L = 20; L <= 800; L += 30) { const v = bis((P) => { const q = solve({ len: L, P, on: true }); return !q.collapse && q.U2 >= 0.95 * U; }), d = bis((P) => { const q = solve({ len: L, P, on: true }); return !q.collapse && q.dl <= 30; });
      th.push([L, Pth]); vd.push([L, v]); stb.push([L, d]); mn.push([L, Math.min(Pth, v, d)]); }
    const sil = solve({ on: false }).SIL;
    X.chartCfg({ x: "Шугамын урт L, км", y: "P₂, МВт", type: "line", series: [{ n: "Дулааны (I_доп)", c: "#dc2626" }, { n: "ΔU ≤ 5 %", c: "#2563eb" }, { n: "δ ≤ 30°", c: "#7c3aed" }, { n: "Боломжит (min)", c: "#16a34a" }],
      lines: [{ y: sil, n: "1·SIL", c: "#64748b" }, { y: 3 * sil, n: "3·SIL", c: "#94a3b8" }, { x: +X.p.len, n: `L = ${X.p.len} км`, c: "#f59e0b" }], xr: [0, 800], yr: [0, Math.min(4 * Pth, Math.max(...mn.map((p) => p[1])) * 1.6 + 50)] });
    X.plotSet(0, th); X.plotSet(1, vd); X.plotSet(2, stb); X.plotSet(3, mn);
    const here = mn.reduce((a, p) => (Math.abs(p[0] - +X.p.len) < Math.abs(a[0] - +X.p.len) ? p : a), mn[0]), i = mn.indexOf(here), w = here[1] === th[i][1] ? "дулааны" : here[1] === vd[i][1] ? "хүчдэлийн уналтын" : "тогтворжилтын";
    X.note(`L ≈ ${here[0]} км-д дамжуулах чадвар ≈ ${nf(here[1], 0)} МВт (${nf(here[1] / sil, 2)}·SIL) — ${w} хязгаараар тодорхойлогдоно`);
  }
  const row = (tag, q) => X.row([tag, q.len, nf(q.P, 1), nf(q.U1, 1), q.collapse ? "—" : nf(q.U2, 1), nf(q.dl, 2), nf(q.I1, 0), nf(q.Qs, 1), nf(q.dP, 2), loadOn ? `${nf(q.dU, 2)} / ${nf(q.VR, 2)}` : `ферр. ${nf((q.U2 / q.U1 - 1) * 100, 2)}`]);

  const I = {
    title: "Цахилгаан дамжуулах шугам: π ба урт шугамын загвар, хүчдэлийн уналт, Ферранти эффект, байгалийн чадал, P–δ шинж",
    goal: "110–500 кВ-ын агаарын шугамын <b>км тутмын параметр</b>-ийг (R₀, X₀, B₀) утасны огтлол, багц, фазын зайнаас тооцоолж; <b>богино, π, урт (ABCD)</b> загварын үр дүнг харьцуулах; " +
      "ачааллаас хамаарах <b>хүчдэлийн уналт ба зохицуулалт</b>, хоосон явалтын <b>Ферранти эффект</b> ба <b>шунт реактор</b>-оор нөхөх; <b>байгалийн чадал (SIL)</b> ба хүчдэлийн профиль; " +
      "<b>P–δ муруй</b>-гаар дамжуулах хязгаар, тогтворжилтын нөөцийг тодорхойлох; алдагдал, <b>титэм разряд</b> (1350 м өндөрт), дулааны хязгаарыг шалгах.",
    kit: ["Агаарын шугамын физик загвар (П хэлбэрийн торон тулгуур, тавган тусгаарлагчийн гинж, АС утас)", "Илгээх ба хүлээн авах дэд станц (АТДЦТН автотрансформатор)", "Хүлээн авах талын таслуур, шунт реактор (0–300 Мвар)",
      "Хэмжилт, мэдээллийн HMI (U, I, P, Q, δ — PMU)", "Утасны лавлах: R₂₀, диаметр, зөвшөөрөгдөх гүйдэл"],
    theory: "<p><b>Км тутмын параметр:</b> R₀ = R₂₀·[1 + 0.00403(θ − 20)]/n; X₀ = ω·2·10⁻⁴·ln(D<sub>ср</sub>/r<sub>GMR</sub>) Ом/км; B₀ = ω·2πε₀·10³/ln(D<sub>ср</sub>/r<sub>экв</sub>) См/км; " +
      "D<sub>ср</sub> = ∛(D<sub>ab</sub>·D<sub>bc</sub>·D<sub>ca</sub>) = 1.26·D (хэвтээ байрлал); багцын r<sub>экв</sub> = ⁿ√(n·r·R<sub>б</sub><sup>n−1</sup>), GMR ≈ 0.809·r (АС).</p>" +
      "<p><b>Загвар:</b> богино (&lt; 80 км): A = D = 1, B = Z, C = 0; π (80–250 км): A = 1 + ZY/2, B = Z, C = Y(1 + ZY/4); урт: A = ch γl, B = Z<sub>c</sub>·sh γl, C = sh γl/Z<sub>c</sub>, γ = √(zy), Z<sub>c</sub> = √(z/y). " +
      "U₁ = A·U₂ + B·I₂, I₁ = C·U₂ + D·I₂. Реактор: Y<sub>L</sub> = −jQ<sub>L</sub>/U².</p>" +
      "<p><b>Зохицуулалт:</b> ε = (U₁/|A| − U₂)/U₂·100 %. <b>Ферранти:</b> хоосон явалтад U₂ = U₁/|A| &gt; U₁ (|A| = cos βl &lt; 1). <b>SIL</b> = U²/Z<sub>c</sub> — энэ ачаалалд шугамын Q үүсгэлт ба хэрэглээ тэнцэж профиль хавтгай.</p>" +
      "<p><b>Дамжуулах чадал:</b> P₂ = |U₁||U₂|/|B|·cos(β − δ) − |A||U₂|²/|B|·cos(β − α); P<sub>max</sub> нь δ = β үед (алдагдалгүй шугамд P = U₁U₂ sin δ/X). Урт шугамыг тогтворжилтоор (δ ≤ 30–35°), богиныг дулаанаар хязгаарлана.</p>" +
      "<p><b>Цуваа нөхөлт:</b> X<sub>экв</sub> = X(1 − k<sub>c</sub>) → P<sub>max</sub> ба δ-ийн нөөц ихэснэ (урт шугамд 30–70 %). <b>Сент-Клэрийн муруй:</b> богино шугамыг дулаан, дундыг ΔU, урт шугамыг тогтворжилт хязгаарлана (≈ 3·SIL 80 км-т, ≈ 1·SIL 500 км-т).</p>" +
      "<p><b>Титэм (Пик):</b> E₀ = 21.2·m·δ<sub>а</sub>·(1 + 0.301/√(δ<sub>а</sub>·r)) кВ/см (үйлч.), m ≈ 0.85 (бороонд ×0.8); δ<sub>а</sub> = (p/101.3)·293/(273 + t) — 1350 м-т ≈ 0.85. E<sub>max</sub> &gt; E₀ бол титэм, алдагдал ∝ (U − U₀)².</p>",
    safety: "Ажиллаж буй шугамын хамгаалалтын бүсэд (110 кВ — 20 м, 220 кВ — 25 м) кран, механизм ажиллуулахгүй; хоосон урт шугамыг залгахад хүчдэл өсөхийг реактороор урьдчилан хязгаарлана; шугам дээр ажиллахдаа салгаж, хоёр талд нь зөөврийн газардуулга тавина; индукцлэгдсэн хүчдэлээс сэрэмжил.",
    steps: ["Шугамын параметрийг (R₀, X₀, B₀, Z_c, SIL) уншиж тэмдэглэнэ", "Ачааллыг салгаж хоосон явалтын Ферранти өсөлтийг бүртгэнэ", "Шунт реактороор хоосон явалтын U₂-г ≤ 1.05·Uн болгоно",
      "Ачааллыг залгаж P-г SIL-ээс бага, тэнцүү, их үед хүчдэлийн уналт, зохицуулалтыг бүртгэнэ", "Богино, π, урт загварын үр дүнг харьцуулна", "P–δ муруйгаар P_max, тогтворжилтын нөөцийг тодорхойлно", "Алдагдал, титэм разряд (бороо), дулааны хязгаарыг шалгана"],
    params: [
      { k: "U", n: "Нэрлэсэн хүчдэл", opts: [[110, "110 кВ (D = 4 м)"], [220, "220 кВ (D = 7 м)"], [330, "330 кВ (D = 9 м)"], [500, "500 кВ (D = 12 м)"]], v: 220 },
      { k: "cond", n: "Утас (багц)", opts: Object.entries(COND).map(([k, v]) => [k, v.n]), v: "300" },
      { k: "len", n: "Шугамын урт L", u: "км", min: 10, max: 800, step: 10, v: 200 },
      { k: "model", n: "Загвар", opts: Object.entries(MODEL).map(([k, v]) => [k, v]), v: "long" },
      { k: "P", n: "Ачаалал P₂", u: "МВт", min: 0, max: 1500, step: 5, v: 100 },
      { k: "pf", n: "cos φ₂ (индуктив)", u: "", min: 0.7, max: 1, step: 0.01, v: 0.95 },
      { k: "Us", n: "Илгээх талын хүчдэл U₁", u: "×Uн", min: 0.95, max: 1.1, step: 0.01, v: 1.05 },
      { k: "QL", n: "Шунт реактор Q_L", u: "Мвар", min: 0, max: 300, step: 5, v: 0 },
      { k: "kc", n: "Цуваа конденсатор k_c (дунд цэгт)", u: "% X", min: 0, max: 70, step: 5, v: 0 },
    ],
    actions: [{ k: "load", n: "Ачаалал салгах", icon: "bolt", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "cmp", n: "Загвар харьцуулах", icon: "board" }, { k: "pd", n: "График: P–δ", icon: "eye" }, { k: "rain", n: "Бороо (титэм)", icon: "drop" }, { k: "chk", n: "Шалгах", icon: "check" }],
    chart: { x: "Илгээх талаас зай, км", y: "U, кВ (шугамын)", type: "line", series: [{ n: "Хоосон явалт", c: "#7c3aed" }, { n: "P = SIL, cos φ = 1", c: "#16a34a" }, { n: "Одоогийн горим", c: "#e11d48" }] },
    cols: ["Горим", "L, км", "P₂, МВт", "U₁, кВ", "U₂, кВ", "δ, °", "I₁, А", "Q₁, Мвар", "ΔP, МВт", "ΔU / ε, %"],
    view: { pos: [0.3, 7.6, 16.2], target: [0, 3.5, -1.0] },
    reset() { loadOn = true; rain = false; cmpDone = false; X.act("pd", { n: "График: P–δ" }); s = solve(); disp.U1 = s.U1; disp.U2 = s.U2; X.act("load", { n: "Ачаалал салгах", on: false }); X.act("rain", { on: false }); X.result(null); chartProf(); dirty = true; },
    onParam(k, v) {
      if (k === "U") { const rec = { 110: "185", 220: "300", 330: "2x300", 500: "3x400" }[v]; if (rec) X.setParam("cond", rec); X.setParam("P", { 110: 40, 220: 100, 330: 300, 500: 700 }[v] || 100); }
      s = solve(); trans = 1.5; redraw(); dirty = true;
      if (s.collapse && loadOn) X.note(`P₂ = ${X.p.P} МВт нь энэ шугамын хүчдэлийн тогтворжилтын хязгаараас (≈ ${nf(s.Preq * s.lmax, 0)} МВт) их — хүчдэл унаж горим оршихгүй!`, true);
    },
    onAction(k) {
      if (k === "load") { loadOn = !loadOn; X.act("load", { n: loadOn ? "Ачаалал салгах" : "Ачаалал залгах", on: !loadOn }); s = solve(); trans = 1.5; redraw(); dirty = true;
        X.note(loadOn ? `Ачаалал залгав: U₂ = ${nf(s.U2, 1)} кВ` : `Хоосон явалт: U₂ = ${nf(s.U2, 1)} кВ (${nf((s.U2 / s.U1 - 1) * 100, 2)} % өсөлт — Ферранти)`, !loadOn && s.U2 > 1.1 * s.k.U); }
      else if (k === "rec") { s = solve(); row(loadOn ? `P/SIL = ${nf(s.P / s.SIL, 2)}` : `Хоосон, Q_L = ${s.QL}`, s); X.step(0);
        if (!loadOn) { X.step(1); if (s.QL > 0 && s.U2 <= 1.05 * s.k.U) X.step(2); } else X.step(3);
        if (rain || s.over || s.k.cor > 1) X.step(6); }
      else if (k === "cmp") { ["short", "pi", "long"].forEach((m) => row(MODEL[m], solve({ model: m }))); cmpDone = true; X.step(4);
        const a = solve({ model: "short" }), b = solve({ model: "long" }); X.note(`L = ${X.p.len} км: богино ба урт загварын U₂-ын зөрүү ${nf(Math.abs(a.U2 - b.U2), 2)} кВ (${nf(Math.abs(a.U2 - b.U2) / b.U2 * 100, 2)} %)`); }
      else if (k === "pd") { const nx = { prof: "pd", pd: "sc", sc: "prof" }[view] || "prof";
        if (nx === "pd") { chartPd(); X.step(5); X.note(`P_max ≈ ${nf(s.Pmax, 0)} МВт (δ = ${nf(s.beta * DEG, 1)}°); одоогийн δ = ${nf(s.dl, 1)}°, нөөц ${nf((1 - s.P / s.Pmax) * 100, 0)} %`); }
        else if (nx === "sc") { chartSC(); X.step(5); } else chartProf();
        X.act("pd", { n: { prof: "График: P–δ", pd: "График: St. Clair", sc: "График: профиль" }[view] }); }
      else if (k === "rain") { rain = !rain; X.act("rain", { on: rain }); s = solve(); dirty = true; X.step(6);
        X.note(rain ? `Бороо: E₀ = ${nf(s.k.E0, 1)} кВ/см, E_max = ${nf(s.k.Emax, 1)} — ${s.k.cor > 1 ? `титэм үүснэ, алдагдал ≈ ${nf(s.Pcor * 1000, 0)} кВт` : "титэм үүсэхгүй"}` : "Цаг агаар цэлмэг", rain && s.k.cor > 1); }
      else if (k === "chk") summary();
    },
    tick(dt, t) {
      if (!s) s = solve();
      const live = loadOn && !s.collapse, a = Math.min(1, dt * 3);
      disp.U1 += (s.U1 - disp.U1) * a; disp.U2 += ((s.collapse ? s.U2 * 0.6 : s.U2) - disp.U2) * a; if (trans > 0) trans -= dt;
      const sp = 0.25 + 1.4 * clamp(s.P / Math.max(1, s.SIL), 0, 2.5); flows.forEach((f) => { f.set(live && s.P > 0.5, sp); f.tick(dt); });
      const hot = clamp(Math.max(s.I1, s.I2) / s.k.Imax - 0.8, 0, 0.6) / 0.6; wmat.emissiveIntensity = hot * 1.4;
      const ci = clamp(s.k.cor - 0.92, 0, 0.5) / 0.5;
      if (ci > 0 && gt(dt)) { corPts.forEach((p, i) => cor.set(i, p, (0.5 + Math.random()) * ci)); cor.done(); cor.op(0.35 + 0.45 * ci * (0.7 + 0.3 * Math.sin(t * 40))); }
      else if (ci <= 0 && cor._on !== false) { cor.hideAll(); } cor._on = ci > 0;
      if (cbM._s !== loadOn) { cbM._s = loadOn; cbM.color.copy(X.col(loadOn ? "#16a34a" : "#dc2626")); } winM.emissiveIntensity = live ? 0.9 : 0.05; reac.visible = s.QL > 0; scap.visible = +X.p.kc > 0;
      setL(lbS, `U₁ = ${nf(disp.U1, 1)} кВ`); setL(lbR, s.collapse && loadOn ? "U₂ — нурсан!" : `U₂ = ${nf(disp.U2, 1)} кВ`); setL(lbM, `${s.k.c.n} · ${s.len} км · δ = ${nf(s.dl, 1)}°`);
      if (dirty || (trans > 0 && hmiG(dt))) { dirty = false; hmi.scr.set(drawHMI); }
    },
    read() {
      const q = s || solve(), k = q.k;
      return [["R₀ / X₀ / B₀", `${nf(k.r1, 4)} Ом · ${nf(k.x1, 3)} Ом · ${nf(k.b1 * 1e6, 2)} мкСм /км`], ["D_ср / r_экв", `${nf(k.Deq, 2)} м / ${nf(k.req * 1000, 1)} мм`],
        ["Z_c / SIL", `${nf(cabs(q.Zc), 0)} Ом / ${nf(q.SIL, 0)} МВт`], ["|A| / |B|", `${nf(cabs(q.A), 4)} / ${nf(cabs(q.B), 1)} Ом`],
        ["U₁ / U₂", q.collapse ? `${nf(q.U1, 1)} / нурсан` : `${nf(q.U1, 1)} / ${nf(q.U2, 1)} кВ`], ["δ", nf(q.dl, 2), "°"], ["ΔU / зохицуулалт ε", `${nf(q.dU, 2)} / ${nf(q.VR, 2)} %`],
        ["Хоосон явалтын U₂", `${nf(q.Unl, 1)} кВ (${nf((q.Unl / q.U1 - 1) * 100, 2)} %)`], ["Цэнэглэх Q (U²·B)", nf(q.Ich, 1), "Мвар"], ["P₁ / ΔP / η", `${nf(q.Ps, 1)} МВт / ${nf(q.dP, 2)} МВт / ${nf(q.eta, 2)} %`],
        ["I / I_доп", `${nf(Math.max(q.I1, q.I2), 0)} / ${k.Imax} А ${q.over ? "✗" : "✓"}`], ["P_max (δ = β)", nf(q.Pmax, 0), "МВт"], ["E_max / E₀ (титэм)", `${nf(k.Emax, 1)} / ${nf(k.E0, 1)} кВ/см ${k.cor > 1 ? "⚡" : "✓"}`], ["Титмийн алдагдал", nf(q.Pcor * 1000, 0), "кВт"]];
    },
    busy: () => trans > 0,
    snap: () => ({ loadOn, rain, view }),
    load(o) { if (!o) return; loadOn = !!o.loadOn; rain = !!o.rain; X.act("load", { n: loadOn ? "Ачаалал салгах" : "Ачаалал залгах", on: !loadOn }); X.act("rain", { on: rain }); s = solve(); view = o.view || "prof"; redraw(); dirty = true; },
  };
  const hmiG = gate(6);
  function summary() {
    const q = solve(), nl = solve({ on: false }), sil = solve({ P: q.SIL, pf: 1 }), ok1 = nl.U2 <= 1.05 * q.k.U, ok2 = !q.collapse && q.U2 >= 0.95 * q.k.U, ok3 = !q.over, ok4 = q.P <= 0.8 * q.Pmax;
    X.result(`<b>Шалгалт (${q.k.U} кВ, ${q.k.c.n}, ${q.len} км):</b><br>` +
      `${ok1 ? "✓" : "✗"} Хоосон явалтад U₂ = ${nf(nl.U2, 1)} кВ (${nf(nl.U2 / q.k.U * 100, 1)} %) ≤ 105 %${ok1 ? "" : ` — реактор нэм (Q_L ≈ ${nf(nl.Ich * 0.7, 0)} Мвар)`}<br>` +
      `${ok2 ? "✓" : "✗"} Ачаалалтай U₂ = ${q.collapse ? "нурсан" : nf(q.U2, 1) + " кВ"} ≥ 95 %; ε = ${nf(q.VR, 2)} %<br>` +
      `${ok3 ? "✓" : "✗"} Гүйдэл ${nf(Math.max(q.I1, q.I2), 0)} А ≤ ${q.k.Imax} А (дулааны хязгаар)<br>` +
      `${ok4 ? "✓" : "✗"} P = ${nf(q.P, 0)} МВт ≤ 0.8·P_max = ${nf(0.8 * q.Pmax, 0)} МВт (тогтворжилтын нөөц ≥ 20 %)<br>` +
      `SIL = ${nf(q.SIL, 0)} МВт үед U₂ = ${nf(sil.U2, 1)} кВ — профиль бараг хавтгай. Титэм: ${q.k.cor > 1 ? "⚡ E_max &gt; E₀" : "үүсэхгүй"} (бороонд ${rain ? "шалгасан" : "шалгаагүй"}).`);
    if (ok1 && ok2 && ok3 && ok4) X.note("Бүх шалгуур хангагдлаа"); else X.note("Зарим шалгуур хангагдсангүй — параметрээ өөрчил", true);
  }
  return I;
};

/* ======================= hv — өндөр хүчдэлийн лаборатори ======================= */
ME.hv = (X) => {
  const AMB = { ub: { n: "Лаборатори, УБ 1350 м (86.6 кПа, 20 °C)", p: 86.6, t: 20 }, std: { n: "Стандарт нөхцөл (101.3 кПа, 20 °C)", p: 101.3, t: 20 },
    win: { n: "Өвөл гадна, УБ (87.5 кПа, −25 °C)", p: 87.5, t: -25 }, mtn: { n: "Өндөр уул 3000 м (70.1 кПа, 5 °C)", p: 70.1, t: 5 } };
  // Пашен: A (1/(см·Торр)), B (В/(см·Торр)), U_min (В) — лавлах
  const GAS = { air: { n: "Агаар", A: 15, B: 365, Um: 327, c: "#c084fc" }, n2: { n: "Азот N₂", A: 12, B: 342, Um: 251, c: "#fb923c" }, ar: { n: "Аргон Ar", A: 12, B: 180, Um: 137, c: "#818cf8" },
    he: { n: "Гели He", A: 3, B: 34, Um: 156, c: "#f9a8d4" }, h2: { n: "Устөрөгч H₂", A: 5, B: 130, Um: 273, c: "#f472b6" } };
  const ELEC = { sph: "Бөмбөлөг–бөмбөлөг D 25 см, AC", pl: "Хавтгай–хавтгай (Роговский), AC", rpp: "Саваа(+)–хавтгай, тогтмол", rpn: "Саваа(−)–хавтгай, тогтмол", rpa: "Саваа–хавтгай, AC", rr: "Саваа–саваа, AC" };
  const COND = { dry: { n: "Хуурай, цэвэр", e: 0 }, wet: { n: "Нойтон (бороо 1 мм/мин)", e: 0 }, p03: { n: "Бохир, ESDD 0.03 мг/см² (хөнгөн)", e: 0.03 }, p1: { n: "Бохир, ESDD 0.1 (дунд)", e: 0.1 },
    p3: { n: "Бохир, ESDD 0.3 (хүнд)", e: 0.3 }, p6: { n: "Бохир, ESDD 0.6 (маш хүнд)", e: 0.6 } };
  const TEST = {
    gap: { n: "AC: хэмжилтийн бөмбөлөг завсар", k: ["test", "amb", "d", "D"], h: "Туршилтын трансформатор (300 кВ) → бөмбөлөг завсар. Хүчдэлийг ~2 кВ/с-ээр өсгөж цохилтыг 3–5 удаа хэмжинэ; s ≤ 0.5·D." },
    pash: { n: "Пашений муруй (вакуум камер)", k: ["test", "gas", "lp", "d"], h: "Камерын даралтыг өөрчилж (lg p, Торр) тогтмол гүйдлийн цохилтын хүчдэлийг хэмжинэ; d ≤ 5 см." },
    field: { n: "Жигд ба жигд бус орон", k: ["test", "amb", "elec", "d"], h: "Электродын хэлбэр, туйлшрал, завсрыг сонгож титэм эхлэх U_i ба цохилтын U_b-г хэмжинэ." },
    marx: { n: "Марксын импульсийн генератор", k: ["test", "nst", "U0", "Rf", "Rt", "nd"], h: "«Хүчдэл өсгөх» — шатуудыг цэнэглэнэ, «Буудах» — импульс. 1.2/50 мкс-д R_f, R_t-ийг тааруул; «Цуврал» — дээш-доош аргаар U₅₀." },
    flash: { n: "Тусгаарлагчийн бүрхүүлийн разряд", k: ["test", "amb", "nd", "cond"], h: "U70BL тавган тусгаарлагчийн гинж (H = 146 мм, мөлхөх зам 295 мм/таваг): хуурай, нойтон, бохир нөхцөлд AC бүрхүүлийн разряд." },
    dist: { n: "Гинжин тусгаарлагчийн хүчдэлийн хуваарилалт", k: ["test", "nd", "ring"], h: "Таваг бүрийн хүчдэлийг (C, C₁ = 0.1·C, C₂) хэмжиж гинжний ашигт үйл, цагирагийн нөлөөг үнэлнэ." },
  };
  const UTR = 300, UDC = 50e3, CS = 0.2e-6, C2 = 1.2e-9, KT = [[0.7, 0.72], [0.75, 0.77], [0.8, 0.82], [0.85, 0.86], [0.9, 0.91], [0.95, 0.95], [1, 1], [1.05, 1.05], [1.1, 1.09], [1.15, 1.13]];
  const Rn = rng(6061);
  let M = { gap: [], pash: [], field: [], flash: [] }, hvOn = false, earthed = false, U = 0, ramp = false, tgt = 0, arcT = -1, glow = 0, chg = 0, fireT = -1, wave = null, prev = null, udn = [], viol = 0, dirty = true, meas = { gap: 0, pash: 0, field: new Set(), flash: new Set(), dist: new Set() };
  const buf = new Float32Array(120); let bufT = 0;
  const tst = () => X.p.test, amb = () => AMB[X.p.amb] || AMB.ub, del = () => delta(amb().p, amb().t), gas = () => GAS[X.p.gas] || GAS.air;

  /* ---------- физик загвар ---------- */
  const kdel = (d) => { if (d <= KT[0][0]) return KT[0][1] * d / KT[0][0]; for (let i = 1; i < KT.length; i++) if (d <= KT[i][0]) return lerp(KT[i - 1][1], KT[i][1], (d - KT[i - 1][0]) / (KT[i][0] - KT[i - 1][0])); return KT[KT.length - 1][1] * d / KT[KT.length - 1][0]; };
  // бөмбөлөг завсар (нэг нь газардсан): Пикийн E_c ба Швайгерын коэффициент → IEC 60052 хүснэгттэй ±3 % давхцана (кВ, оргил)
  const fSph = (s, r) => ((s / r) + 1 + Math.sqrt((s / r + 1) ** 2 + 8)) / 4;
  const sphU = (D, s, dl = 1) => { const r = D / 2; return 27.2 * dl * (1 + 0.54 / Math.sqrt(dl * r)) * s / fSph(s, r); };
  const uniU = (d, dl) => 24.4 * dl * d + 6.53 * Math.sqrt(dl * d);
  const paschen = (pd, g) => { const K = Math.log(g.Um * g.A / g.B) - 1, den = Math.log(g.A * pd) - K; return den > 0.04 ? g.B * pd / den : Infinity; };
  function field(cfg, d, dl) {
    const rt = 0.25, Ec = 30 * dl * (1 + 0.3 / Math.sqrt(dl * rt)), d8 = Math.pow(dl, 0.8);
    if (cfg === "sph") return { Ub: sphU(25, d, dl), Ui: null, f: fSph(d, 12.5) };
    if (cfg === "pl") return { Ub: uniU(d, dl), Ui: null, f: 1 };
    const f = cfg === "rr" ? d / (rt * Math.log(2 * d / rt)) : 2 * d / (rt * Math.log(4 * d / rt)), Ui = Ec * d / f;
    const Ub = d8 * ({ rpp: 4.7 * d + 7, rpn: 10.5 * d + 9, rpa: 4.3 * d + 8, rr: 5.0 * d + 10 }[cfg] || 5 * d);
    return Ui >= Ub ? { Ub: Ui, Ui: null, f: Math.max(1, f) } : { Ub, Ui, f: Math.max(1, f) };
  }
  // тавган тусгаарлагчийн гинж: AC бүрхүүлийн разряд (кВ, үйлч.)
  const creep = (n) => n * 29.5, arcd = (n) => 0.146 * n + 0.05;
  function flashU(n, c, dl) { const e = COND[c]?.e || 0;
    if (c === "dry") return 70 * Math.pow(n, 0.92) * Math.pow(dl, 0.8); if (c === "wet") return 40 * Math.pow(n, 0.95) * Math.pow(dl, 0.8);
    return creep(n) * 0.6 * Math.pow(e / 0.1, -0.36) * Math.pow(dl, 0.5); }
  const sigC = (c) => c === "dry" ? 0.03 : c === "wet" ? 0.05 : 0.08;
  const U50 = () => (560 * arcd(+X.p.nd) + 40) * Math.pow(del(), 0.8);
  // гинжин тусгаарлагчийн хүчдэлийн хуваарилалт: зангилааны тэгшитгэл (C, C₁ = k·C газар руу, C₂ — шугам/цагираг руу)
  function distrib(n, ring, k = 0.1) {
    const N = n - 1, a = new Array(N).fill(0), b = new Array(N).fill(0), c = new Array(N).fill(0), r = new Array(N).fill(0);
    for (let j = 1; j <= N; j++) { const c2 = ring ? 0.6 * k * (n - j) / j * Math.exp(-(j - 1) / Math.max(1.5, n / 3)) : 0.012; const i = j - 1;
      b[i] = 2 + k + c2; a[i] = -1; c[i] = -1; r[i] = c2 * 1; if (j === 1) r[i] += 1; }
    for (let i = 1; i < N; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; r[i] -= m * r[i - 1]; } // Томасын алгоритм
    const V = new Array(N).fill(0); for (let i = N - 1; i >= 0; i--) V[i] = (r[i] - (i < N - 1 ? c[i] * V[i + 1] : 0)) / b[i];
    const nodes = [1, ...V, 0], dv = []; for (let i = 0; i < n; i++) dv.push(nodes[i] - nodes[i + 1]);
    return { dv, eta: 1 / (n * Math.max(...dv)) };
  }
  // Марксын генератор: C₁ = C_ш/n, R_t нь C₁-тэй зэрэгцээ, R_f — цуваа, C₂ — ачаалал → u₂(t) = a(e^{λ₁t} − e^{λ₂t})
  function marx(Uc) {
    const n = +X.p.nst, C1 = CS / n, Rf = +X.p.Rf, Rt = +X.p.Rt, Us = n * Uc * 1e3;
    const m11 = -1 / (Rt * C1) - 1 / (Rf * C1), m12 = 1 / (Rf * C1), m21 = 1 / (Rf * C2), m22 = -1 / (Rf * C2), tr = m11 + m22, dt = m11 * m22 - m12 * m21, sq = Math.sqrt(Math.max(0, tr * tr / 4 - dt));
    const l1 = tr / 2 + sq, l2 = tr / 2 - sq, a = Us / (Rf * C2 * (l1 - l2)), u = (t) => a * (Math.exp(l1 * t) - Math.exp(l2 * t));
    let Up = 0, tp = 0; for (let t = 0; t < 20e-6; t += 2e-9) { const v = u(t); if (v > Up) { Up = v; tp = t; } }
    const find = (lv, t0, t1, up) => { let lo = t0, hi = t1; for (let i = 0; i < 50; i++) { const md = (lo + hi) / 2; if ((u(md) < lv) === up) lo = md; else hi = md; } return (lo + hi) / 2; };
    const t30 = find(0.3 * Up, 0, tp, true), t90 = find(0.9 * Up, 0, tp, true), T1 = 1.67 * (t90 - t30), O1 = t30 - 0.3 * T1, t50 = find(0.5 * Up, tp, 2e-3, false), T2 = t50 - O1;
    return { u, Up, tp, T1: T1 * 1e6, T2: T2 * 1e6, eta: Us > 0 ? Up / Us : 0, Us, C1, okT1: Math.abs(T1 * 1e6 - 1.2) <= 0.36, okT2: Math.abs(T2 * 1e6 - 50) <= 10 };
  }
  // одоогийн туршилтын хүлээгдэх цохилт (тухайн нэгжээр)
  function expect() {
    const t = tst(), dl = del(), d = +X.p.d;
    if (t === "gap") { const U0 = sphU(+X.p.D, d, 1); return { Ub: U0 * kdel(dl), U0, k: kdel(dl), u: "кВ (оргил)", sig: 0.008 }; }
    if (t === "pash") { const dd = Math.min(d, 5), pd = Math.pow(10, +X.p.lp) * dd; return { Ub: paschen(pd, gas()), pd, u: "В", sig: 0.03 }; }
    if (t === "field") { const f = field(X.p.elec, d, dl); return Object.assign(f, { u: X.p.elec.startsWith("rp") && X.p.elec !== "rpa" ? "кВ (тогтмол)" : "кВ (оргил)", sig: X.p.elec === "sph" || X.p.elec === "pl" ? 0.01 : 0.04 }); }
    if (t === "flash") return { Ub: flashU(+X.p.nd, X.p.cond, dl), u: "кВ (үйлч.)", sig: sigC(X.p.cond) };
    if (t === "dist") return { Ub: Infinity, u: "кВ (үйлч.)", sig: 0 };
    return { Ub: Infinity, u: "кВ/шат", sig: 0 };
  }
  const lim = () => tst() === "pash" ? UDC : tst() === "gap" || tst() === "field" && !/rpp|rpn/.test(X.p.elec) ? UTR * Math.SQRT2 : tst() === "field" ? 200 : UTR;

  /* ---------- 3D: ӨХ танхим ---------- */
  X.add(X.box(16, 0.04, 7, "#cbd5e1", { r: 0.8 }), 0, 0, 0);
  const grid = X.box(15.6, 0.006, 4.2, "#94a3b8", { r: 0.6 }); X.add(grid, 0, 0.04, -1.3); X.tag(grid, "Газардуулгын тор (зэс тууз)");
  X.g.add(fence(X, -7.8, 0.9, -0.75, 0.9, { h: 1.4 })); X.g.add(fence(X, 0.75, 0.9, 7.8, 0.9, { h: 1.4 })); X.g.add(fence(X, -7.8, 0.9, -7.8, -3.4, { h: 1.4 })); X.g.add(fence(X, 7.8, 0.9, 7.8, -3.4, { h: 1.4 }));
  const door = gate3(X, 1.5, 1.4); X.add(door.g, -0.75, 0, 0.9); X.tag(door.door, "Хашааны хаалга (блоклолтой)", () => I.onAction("door"));
  const beacM = own(X, "#ef4444", { e: "#ef4444", ei: 0 }), beac = X.cyl(0.09, 0.09, 0.2, beacM); X.add(beac, -0.85, 1.45, 0.9);
  // туршилтын трансформатор
  const trf = new T.Group(); trf.add(X.cyl(0.75, 0.8, 1.25, "#4b5563", { m: 0.35, r: 0.45 })); const tb = bushing(X, 1.45, 0.16, "#8a5a3c"); tb.position.y = 1.25; trf.add(tb);
  const tor = new T.Mesh(new T.TorusGeometry(0.34, 0.1, 12, 32), X.mat("#d1d5db", { m: 0.9, r: 0.2 })); tor.rotation.x = Math.PI / 2; tor.position.y = 2.95; trf.add(tor);
  const tpl = X.text("ИОМ-300/150 · 0.4/300 кВ", { w: 1.3, size: 40, color: "#f8fafc", bg: "#1f2937" }); tpl.position.set(0, 0.7, 0.81); trf.add(tpl); X.add(trf, -6.3, 0, -1.6); X.tag(trf, "Туршилтын трансформатор 300 кВ (үйлч.), 150 кВА");
  // электродын хүрээ (бөмбөлөг завсар / электродын систем)
  const CY = 4.05, EX = -3.8, EZ = -1.5, fr = new T.Group(); let Y0 = 1.2, YT = 1.5; fr.add(X.rbox(1.6, 0.18, 1.0, 0.04, "#334155"));
  [-0.62, 0.62].forEach((x) => { const c = X.cyl(0.07, 0.07, 3.9, "#c2410c", { r: 0.4 }); c.position.set(x, 0.18, 0); fr.add(c); });
  const cross = X.box(1.5, 0.14, 0.2, "#475569", { m: 0.4 }); cross.position.y = CY; fr.add(cross); const motor = X.box(0.3, 0.25, 0.3, "#1f2937"); motor.position.y = CY + 0.14; fr.add(motor);
  const ped = X.cyl(0.08, 0.1, Y0 - 0.2, "#c2410c", { r: 0.4 }); ped.position.y = 0.18; fr.add(ped); X.add(fr, EX, 0, EZ);
  const metal = X.mat("#d4d8de", { m: 0.95, r: 0.18 }), up = new T.Group(), lo = new T.Group(); fr.add(up, lo);
  const eSphU = X.sphere(1, metal, { seg: 32 }), eSphL = X.sphere(1, metal, { seg: 32 }), ePlU = X.cyl(0.55, 0.55, 0.08, metal, { seg: 40 }), ePlL = ePlU.clone();
  const eRodU = new T.Group(), eRodL = new T.Group(); [eRodU, eRodL].forEach((g, i) => { const c = X.cyl(0.035, 0.035, 0.9, metal, { seg: 12 }); const tip = X.sphere(0.035, metal, { seg: 12 }); if (i === 0) { tip.position.y = 0; } else { c.position.y = -0.9; } g.add(c, tip); });
  up.add(eSphU, ePlU, eRodU); lo.add(eSphL, ePlL, eRodL);
  const stem = X.cyl(0.03, 0.03, 1, metal, { seg: 10 }); fr.add(stem);
  // вакуум камер
  const chb = new T.Group(); chb.add(X.cyl(0.75, 0.75, 0.14, "#374151", { m: 0.5 }));
  const jar = X.lathe([[0.6, 0], [0.6, 1.0], [0.55, 1.2], [0.4, 1.34], [0.2, 1.42], [0.001, 1.44]], X.glass(), { seg: 36 }); jar.position.y = 0.14; jar.renderOrder = 2; chb.add(jar);
  const pe1 = X.cyl(0.18, 0.18, 0.05, metal), pe2 = X.cyl(0.18, 0.18, 0.05, metal), prd = X.cyl(0.02, 0.02, 1, metal, { seg: 8 }); pe1.position.y = 0.5; chb.add(pe1, pe2, prd);
  const gm = basic(X, { c: "#c084fc", op: 0, add: true }), gsp = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 1, 24, 1, true), gm); chb.add(gsp);
  const pump = X.rbox(0.6, 0.45, 0.45, 0.05, "#64748b"); pump.position.set(1.05, 0, 0); chb.add(pump); const gauge = X.text("Пирани", { w: 0.45, size: 40, color: "#0f172a", bg: "#e2e8f0" }); gauge.position.set(1.05, 0.33, 0.235); chb.add(gauge);
  X.add(chb, -1.5, 0, -2.0); X.tag(chb, "Вакуум камер (Пашений туршилт), форвакуум насос, Пиранийн манометр");
  // Марксын генератор (12 шат хүртэл)
  const mx = new T.Group(), stages = [], MS = 0.28; mx.add(X.rbox(1.4, 0.2, 1.0, 0.04, "#334155"));
  [[-0.6, -0.38], [0.6, -0.38], [-0.6, 0.38], [0.6, 0.38]].forEach(([x, z]) => { const c = X.cyl(0.05, 0.05, 3.7, "#c2410c", { r: 0.4 }); c.position.set(x, 0.2, z); mx.add(c); });
  const gsM = X.mat("#e5e7eb", { m: 0.9, r: 0.2 });
  for (let i = 0; i < 12; i++) { const s = new T.Group(); s.position.y = 0.32 + i * MS; const cap = X.rbox(0.9, 0.16, 0.5, 0.03, "#2563eb", { r: 0.5 }); s.add(cap);
    [-0.06, 0.06].forEach((dx) => { const b = X.sphere(0.055, gsM, { seg: 12 }); b.position.set(0.6 + dx, 0.08, 0); s.add(b); });
    const rr = X.cyl(0.018, 0.018, 0.32, "#a16207", { seg: 6 }); rr.rotation.z = 0.9; rr.position.set(-0.55, 0, 0.2); s.add(rr); mx.add(s); stages.push(s); }
  const mtop = new T.Mesh(new T.TorusGeometry(0.42, 0.08, 10, 28), X.mat("#d1d5db", { m: 0.9, r: 0.2 })); mtop.rotation.x = Math.PI / 2; mx.add(mtop);
  const gaps = glows(X, 12, "#e0e7ff", 0.09); mx.add(gaps.mesh); X.add(mx, 2.0, 0, -1.8); X.tag(mx, "Марксын импульсийн генератор (C_ш = 0.2 мкФ/шат, 100 кВ/шат хүртэл)");
  const div = new T.Group(); div.add(X.cyl(0.13, 0.16, 3.1, "#a16207", { r: 0.5 })); const dt2 = new T.Mesh(new T.TorusGeometry(0.25, 0.06, 10, 24), X.mat("#d1d5db", { m: 0.9, r: 0.2 })); dt2.rotation.x = Math.PI / 2; dt2.position.y = 3.15; div.add(dt2);
  X.add(div, 3.85, 0, -0.9); X.tag(div, "Багтаамжийн хүчдэл хуваагч (1200 пФ)");
  // тусгаарлагчийн туршилтын портал + гинж
  const SX = 6.0, SZ = -1.6, SY = 4.35, gp = new T.Group(); [-0.9, 0.9].forEach((x) => { const p = X.box(0.14, SY, 0.14, "#64748b", { m: 0.5 }); p.position.x = x; gp.add(p); });
  const beam = X.box(1.95, 0.16, 0.18, "#64748b", { m: 0.5 }); beam.position.y = SY; gp.add(beam); X.add(gp, SX, 0, SZ);
  const str = discString(X, 16, 0.2, 0.19, "#6fa8c7", { own: true }); str.g.position.set(SX, SY, SZ); X.g.add(str.g);
  const clampG = new T.Group(); clampG.add(X.box(0.16, 0.12, 0.16, "#9ca3af", { m: 0.8 })); const cond = X.cyl(0.04, 0.04, 1.6, "#9ca3af", { m: 0.8, seg: 10 }); cond.rotation.z = Math.PI / 2; cond.position.set(0.8, 0, 0); clampG.add(cond);
  const ring = new T.Mesh(new T.TorusGeometry(0.42, 0.035, 8, 32), X.mat("#e5e7eb", { m: 0.9, r: 0.2 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.12; clampG.add(ring); X.add(clampG, SX, 1, SZ);
  const rain = glows(X, 80, "#93c5fd", 0.025); X.g.add(rain.mesh); const drops = Array.from({ length: 80 }, () => [SX + (Math.random() - 0.5) * 1.6, Math.random() * 4.5, SZ + (Math.random() - 0.5) * 1.2]);
  const dryb = glows(X, 16, "#fde047", 0.06); X.g.add(dryb.mesh);
  X.wire([-6.3, 3.0, -1.6], [EX, CY + 0.25, EZ], "#cbd5e1", { sag: 0.3, r: 0.03 }); X.wire([2.0, 3.9, -1.8], [3.85, 3.2, -0.9], "#cbd5e1", { sag: 0.2, r: 0.03 }); X.wire([3.85, 3.2, -0.9], [SX - 0.4, 1.6, SZ], "#cbd5e1", { sag: 0.3, r: 0.03 });
  const arc = spark(X, 26, "#eef2ff"); X.g.add(arc.line); const flashL = new T.PointLight(0xc7d2fe, 0, 6); X.g.add(flashL);
  // газардуулах саваа
  const stick = new T.Group(); const sr = X.cyl(0.03, 0.03, 2.5, "#dc2626", { r: 0.4, seg: 10 }); stick.add(sr); [0.6, 1.2, 1.8].forEach((y) => { const b = X.cyl(0.033, 0.033, 0.12, "#f8fafc", { seg: 10 }); b.position.y = y; stick.add(b); });
  const hook = new T.Mesh(new T.TorusGeometry(0.1, 0.018, 6, 16, Math.PI * 1.3), X.mat("#9ca3af", { m: 0.8 })); hook.position.y = 2.58; stick.add(hook); X.g.add(stick); X.tag(stick, "Газардуулах саваа (≥ 300 кВ)", () => I.onAction("earth"));
  const qS = new T.Quaternion(), qA = new T.Quaternion().setFromUnitVectors(UP, new T.Vector3(-0.8, 2.3, -1.8).normalize()), pS = new T.Vector3(-1.4, 0, 1.45), pA = new T.Vector3(-3.0, 0, 0.3); let stk = 0;
  // удирдлагын ширээ: дэлгэц, кВ хэмжүүр, дохионы гэрэл
  const desk = X.rbox(6.0, 0.75, 1.0, 0.05, "#e2e8f0", { r: 0.6 }); X.add(desk, 0, 0, 2.75);
  const scr = X.screen(4.4, 1.36, { px: 1024, bg: "#06110c" }); scr.mesh.position.set(0, 0.8 + 0.68, 2.6); scr.mesh.rotation.x = -0.15; X.g.add(scr.mesh);
  const bez = X.rbox(4.55, 1.48, 0.08, 0.03, "#111827"); bez.position.set(0, 0.74, 2.55); bez.rotation.x = -0.15; X.g.add(bez);
  const kv = meter(X, "кВ", { scale: [0, 300], red: 0.9 }); kv.g.position.set(-2.55, 1.55, 3.0); X.g.add(kv.g);
  const lHV = lamp(X, "#ef4444", 0.1), lDoor = lamp(X, "#f59e0b", 0.1), lEarth = lamp(X, "#22c55e", 0.1);
  [[lHV, "Дохио: ӨХ асаалттай"], [lDoor, "Дохио: хаалга нээлттэй"], [lEarth, "Дохио: газардуулга тавьсан"]].forEach(([l, n], i) => { l.g.position.set(2.4 + i * 0.3, 0.77, 3.0); l.g.rotation.x = -Math.PI / 2; X.g.add(l.g); X.tag(l.g, n); });
  const lbU = X.label("", [EX, 4.3, EZ]), lbM = X.label("", [2.0, 4.4, -1.8]), lbS = X.label("", [SX, SY + 0.5, SZ]);
  shadow(trf); shadow(fr); shadow(mx); shadow(gp);

  /* ---------- 3D шинэчлэл ---------- */
  let geomKey = "";
  function layout() {
    const t = tst(), d = +X.p.d, key = [t, d, X.p.D, X.p.elec, X.p.nst, X.p.nd, X.p.ring, X.p.cond].join("|"); if (key === geomKey) return; geomKey = key;
    const cfg = t === "gap" ? "sph" : X.p.elec, gv = 0.08 + Math.min(d, 25) * 0.04, rv = t === "gap" ? clamp(+X.p.D * 0.012, 0.1, 0.6) : 0.3;
    Y0 = cfg === "sph" ? Math.max(1.2, 2 * rv + 0.3) : cfg === "rr" ? 1.2 : 1.0; const ytop = YT = Y0 + gv;
    eSphU.visible = eSphL.visible = cfg === "sph"; ePlU.visible = ePlL.visible = cfg === "pl"; eRodU.visible = /rp|rr/.test(cfg); eRodL.visible = cfg === "rr"; if (cfg !== "sph" && cfg !== "pl" && cfg !== "rr") ePlL.visible = true;
    eSphU.scale.setScalar(rv); eSphU.position.y = ytop + rv; eSphL.scale.setScalar(rv); eSphL.position.y = Y0 - rv; ePlU.position.y = ytop; ePlL.position.y = Y0 - 0.08; eRodU.position.y = ytop; eRodL.position.y = Y0;
    const etop = cfg === "sph" ? ytop + 2 * rv : cfg === "pl" ? ytop + 0.08 : ytop + 0.9; stem.position.y = etop; stem.scale.y = Math.max(0.05, CY - etop);
    ped.scale.y = Math.max(0.1, (cfg === "sph" ? Y0 - 2 * rv : cfg === "rr" ? Y0 - 0.9 : Y0 - 0.08) - 0.18) / 1.0;
    const dd = Math.min(d, 5), gp2 = 0.08 + dd * 0.12; pe2.position.y = 0.55 + gp2; prd.position.y = 0.6 + gp2; prd.scale.y = 1.5 - 0.6 - gp2; gsp.position.y = 0.55 + gp2 / 2; gsp.scale.y = gp2;
    const n = +X.p.nst; stages.forEach((s, i) => (s.visible = i < n)); mtop.position.y = 0.32 + n * MS + 0.1;
    const nd = +X.p.nd; str.discs.forEach((m, i) => (m.visible = str.caps[i].visible = i < nd)); clampG.position.y = SY - nd * 0.19 - 0.12; ring.visible = !!X.p.ring;
    const tint = X.p.cond && COND[X.p.cond].e ? lerp(0, 1, clamp(COND[X.p.cond].e / 0.6, 0.3, 1)) : 0; str.discs.forEach((m) => { m.material.color.copy(X.col("#6fa8c7")).lerp(X.col("#4a2c12"), tint * (t === "flash" ? 0.9 : 0)); m.material.emissiveIntensity = 0; });
  }
  function distColor() { if (tst() !== "dist") return; const q = distrib(+X.p.nd, !!X.p.ring), mx2 = Math.max(...q.dv), mn = Math.min(...q.dv);
    q.dv.forEach((v, i) => { const disc = str.discs[+X.p.nd - 1 - i]; if (!disc) return; const f = (v - mn) / Math.max(1e-6, mx2 - mn); disc.material.color.copy(X.col("#3b82f6")).lerp(X.col("#ef4444"), f); }); }
  function hvPoint() { const t = tst(), d = +X.p.d;
    if (t === "gap" || t === "field") return [[EX, YT, EZ], [EX, Y0, EZ]];
    if (t === "pash") { const gp2 = 0.08 + Math.min(d, 5) * 0.12; return [[-1.5, 0.55 + gp2, -2.0], [-1.5, 0.55, -2.0]]; }
    return [[SX + 0.24, SY - 0.05, SZ + 0.1], [SX + 0.24, SY - +X.p.nd * 0.19 - 0.1, SZ + 0.1]]; }

  /* ---------- хэмжилт ---------- */
  const ready = (quiet) => { const why = !hvOn ? "ӨХ-ийн тэжээл асаагүй байна" : door.open ? "Хаалга нээлттэй" : earthed ? "Газардуулах саваа ӨХ хэсэгт байна" : ""; if (why && !quiet) X.note(why, true); return !why; };
  const sample = () => { const e = expect(); return e.Ub * (1 + Rn.g() * e.sig); };
  function breakdown(Ub) {
    const t = tst(), e = expect(); arcT = 0; ramp = false; const [a, b] = hvPoint(); arc.fire(a, b, t === "flash" ? 0.18 : 0.05, Rn); flashL.position.set(a[0], (a[1] + b[1]) / 2, a[2] + 0.4);
    if (t === "pash") glow = 1;
    const dev = Number.isFinite(e.Ub) ? (Ub / e.Ub - 1) * 100 : 0;
    if (t === "gap") { meas.gap++; X.row(["Бөмбөлөг завсар", `δ = ${nf(del(), 3)}, k = ${nf(e.k, 3)}`, `D = ${X.p.D} см, s = ${nf(+X.p.d, 1)} см`, nf(Ub, 1), nf(e.U0 * e.k, 1), `${nf(Ub / e.U0, 3)} = U/U₀ ${+X.p.d > 0.5 * +X.p.D ? "⚠ s > 0.5D" : ""}`]); M.gap.push([+X.p.d, Ub, +X.p.D]); replot(); if (meas.gap >= 3) X.step(1); }
    else if (t === "pash") { meas.pash++; X.row(["Пашен", gas().n, `p·d = ${nf(e.pd, 3)} Торр·см`, nf(Ub, 0), nf(e.Ub, 0), `${nf(dev, 1)} %`]); M.pash.push([+lg(e.pd).toFixed(3), Ub, X.p.gas]); replot(); if (meas.pash >= 5) X.step(2); }
    else if (t === "field") { meas.field.add(X.p.elec); X.row(["Орон", ELEC[X.p.elec], `d = ${nf(+X.p.d, 1)} см, f = ${nf(e.f, 2)}`, nf(Ub, 1), nf(e.Ub, 1), e.Ui ? `U_i = ${nf(e.Ui, 1)} кВ` : "титэмгүй"]); M.field.push([+X.p.d, Ub, X.p.elec]); replot(); if (meas.field.size >= 2) X.step(3); }
    else if (t === "flash") { meas.flash.add(X.p.cond); X.row(["Бүрхүүл", COND[X.p.cond].n, `n = ${X.p.nd}, L = ${nf(creep(+X.p.nd), 0)} см`, nf(Ub, 1), nf(e.Ub, 1), `${nf(Ub / creep(+X.p.nd), 3)} кВ/см (мөлх.)`]); M.flash.push([+X.p.nd, Ub, X.p.cond]); replot(); if (meas.flash.size >= 2) X.step(6); }
    U = 0; dirty = true;
  }
  function fire(Uc, quiet) {
    const m = marx(Uc), u50 = U50(), pfo = Phi((m.Up / 1e3 - u50) / (0.03 * u50)), fo = Rn() < pfo;
    let tc = Infinity; if (fo) tc = m.Up / 1e3 > 1.15 * u50 ? m.tp * (0.6 + 0.3 * Rn()) : m.tp + (0.5 + 4 * Rn()) * 1e-6;
    const pts = []; for (let i = 0; i <= 260; i++) { const tt = i < 60 ? i / 60 * 5e-6 : 5e-6 + (i - 60) / 200 * 95e-6; let v = m.u(tt); if (tt > tc) v = m.u(tc) * Math.exp(-(tt - tc) / 0.08e-6) * Math.cos((tt - tc) / 0.05e-6); pts.push([tt * 1e6, fin(v / 1e3)]); }
    prev = wave; wave = { pts, m, fo, tc, Uc }; chg = Math.max(0, Uc * 0.03);
    X.row(["Маркс", `${X.p.nst}×${nf(Uc, 0)} кВ, R_f/R_t = ${X.p.Rf}/${X.p.Rt} Ом`, `T₁ = ${nf(m.T1, 2)}, T₂ = ${nf(m.T2, 1)} мкс`, nf(m.Up / 1e3, 0), nf(m.Us / 1e3 * m.eta, 0), `η = ${nf(m.eta * 100, 1)} %, ${fo ? "X — бүрхүүлийн разряд" : "O — тэсвэрлэв"}`]);
    if (m.okT1 && m.okT2) X.step(4);
    if (!quiet) { fireT = 0; if (fo) { const [a, b] = hvPoint(); arc.fire(a, b, 0.18, Rn); arcT = 0.05; } setMarxChart(); X.note(`U_p = ${nf(m.Up / 1e3, 0)} кВ, T₁ = ${nf(m.T1, 2)} мкс, T₂ = ${nf(m.T2, 1)} мкс ${m.okT1 && m.okT2 ? "— 1.2/50 хүлцэлд ✓" : "— хүлцэлээс гадуур (1.2 ± 30 %, 50 ± 20 %)"}`, !(m.okT1 && m.okT2)); }
    return { Up: m.Up / 1e3, fo };
  }
  function series() {
    const t = tst(); if (!ready()) return;
    if (t === "marx") { let Uc = +X.p.U0; const step = Uc * 0.03, out = []; udn = [];
      for (let i = 0; i < 20; i++) { const r = fire(Uc, true); out.push(r); udn.push(r); Uc = clamp(Uc + (r.fo ? -step : step), 10, 100); }
      const first = out.findIndex((r, i) => i && r.fo !== out[0].fo), use = out.slice(Math.max(0, first - 1)), u50e = use.reduce((a, r) => a + r.Up, 0) / Math.max(1, use.length);
      const sd = Math.sqrt(use.reduce((a, r) => a + (r.Up - u50e) ** 2, 0) / Math.max(1, use.length - 1));
      X.row(["Дээш-доош (20)", `ΔU = 3 %, ${out.filter((r) => r.fo).length} разряд`, `объект: ${X.p.nd} таваг`, nf(u50e, 0), nf(U50(), 0), `U₅₀ ≈ ${nf(u50e, 0)} кВ, σ ≈ ${nf(sd / u50e * 100, 1)} %`]);
      X.plotClear(); X.chartCfg({ x: "Буудалтын дугаар", y: "U_p, кВ (O — тэсвэрлэв, X — разряд)", type: "both", series: [{ n: "Буудалт", c: "#2563eb" }, { n: "Разряд (X)", c: "#dc2626" }], lines: [{ y: u50e, n: "U₅₀ үнэлгээ", c: "#16a34a" }], xr: [0, 21], yr: null });
      X.plotSet(0, out.map((r, i) => [i + 1, r.Up])); X.plotSet(1, out.map((r, i) => (r.fo ? [i + 1, r.Up] : null)).filter(Boolean)); X.step(5);
      X.result(`<b>Дээш-доош арга (IEC 60060-1):</b> 20 буудалт, алхам 3 % → U₅₀ ≈ <b>${nf(u50e, 0)} кВ</b> (онолын ${nf(U50(), 0)} кВ, ${X.p.nd} таваг, δ = ${nf(del(), 3)}). Тэсвэрлэх хүчдэл U₁₀ ≈ U₅₀(1 − 1.3σ) = ${nf(u50e * (1 - 1.3 * 0.03), 0)} кВ.`); return; }
    if (t === "dist") { [false, true].forEach((rg) => { const q = distrib(+X.p.nd, rg); X.row(["Хуваарилалт", rg ? "цагирагтай" : "цагираггүй", `n = ${X.p.nd}`, nf(q.dv[0] * 100, 1) + " %", nf(100 / +X.p.nd, 1) + " %", `η = ${nf(q.eta * 100, 1)} %, сүүлийн таваг ${nf(q.dv[q.dv.length - 1] * 100, 1)} %`]); meas.dist.add(rg); }); X.step(7); setChart(); return; }
    if (t === "pash") { const keep = +X.p.lp; for (let i = 0; i < 10; i++) { X.p.lp = -1.3 + i * 0.44; const Ub = sample(); if (Number.isFinite(Ub) && Ub < UDC) breakdown(Ub); } X.p.lp = keep; glow = 0; arcT = -1; return; }
    if (t === "field") { const keep = +X.p.d; [0.4, 0.7, 1, 1.3, 1.6].forEach((f) => { X.p.d = clamp(+(keep * f).toFixed(1), 0.2, 25); const Ub = sample(); if (Ub < lim()) breakdown(Ub); }); X.p.d = keep; return; }
    const out = []; for (let i = 0; i < 5; i++) { const Ub = sample(); if (Ub > lim()) { X.note("Туршилтын трансформаторын хүчдэл хүрэлцэхгүй", true); break; } breakdown(Ub); out.push(Ub); }
    if (out.length) { const m = out.reduce((a, b) => a + b, 0) / out.length, sd = Math.sqrt(out.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, out.length - 1)), e = expect();
      X.result(`<b>${TEST[t].n}:</b> ${out.length} удаагийн дундаж U = <b>${nf(m, 1)} ${e.u}</b>, σ = ${nf(sd, 2)} (${nf(sd / m * 100, 1)} %); онолын ${nf(e.Ub, 1)} ${e.u}` +
        (t === "gap" ? `; U₀ (IEC 60052, δ = 1) = ${nf(e.U0, 1)} кВ, k(δ = ${nf(del(), 3)}) = ${nf(e.k, 3)} → k·U₀ = ${nf(e.U0 * e.k, 1)} кВ.` : t === "flash" ? `; мөлхөх замын хүчлэг ${nf(m / creep(+X.p.nd), 3)} кВ/см (USCD = ${nf(creep(+X.p.nd) * 10 / m, 1)} мм/кВ).` : ".")); }
  }

  /* ---------- график ---------- */
  function replot() { const t = tst(), srt = (a) => a.sort((p, q) => p[0] - q[0]);
    if (t === "gap") X.plotSet(2, srt(M.gap.filter((p) => p[2] === +X.p.D).map((p) => [p[0], p[1]])));
    else if (t === "pash") X.plotSet(1, srt(M.pash.filter((p) => p[2] === X.p.gas).map((p) => [p[0], p[1]])));
    else if (t === "field") X.plotSet(2, srt(M.field.filter((p) => p[2] === X.p.elec).map((p) => [p[0], p[1]])));
    else if (t === "flash") X.plotSet(3, srt(M.flash.filter((p) => p[2] === X.p.cond).map((p) => [p[0], p[1]]))); }
  function setMarxChart() { X.plotClear(); X.chartCfg({ x: "t, мкс", y: "u, кВ", type: "line", series: [{ n: "Одоогийн импульс", c: "#e11d48" }, { n: "Өмнөх", c: "#94a3b8" }], lines: wave ? [{ y: wave.m.Up / 2e3, n: "50 %", c: "#64748b" }] : [], xr: [0, 100], yr: null });
    if (wave) X.plotSet(0, wave.pts); if (prev) X.plotSet(1, prev.pts); }
  function setChart() {
    const t = tst(), dl = del(); X.plotClear(); X.bars(null);
    if (t === "gap") { const D = +X.p.D, pts0 = [], pts1 = []; for (let i = 1; i <= 14; i++) { const s = D * 0.75 * i / 14; pts0.push([+s.toFixed(2), sphU(D, s, 1)]); pts1.push([+s.toFixed(2), sphU(D, s, 1) * kdel(dl)]); }
      X.chartCfg({ x: "s, см", y: "U_b, кВ (оргил)", type: "both", series: [{ n: "IEC 60052 (δ = 1)", c: "#94a3b8" }, { n: `k·U₀ (δ = ${nf(dl, 3)})`, c: "#2563eb" }, { n: "Хэмжсэн", c: "#e11d48" }], lines: [{ x: D / 2, n: "s = 0.5·D", c: "#f59e0b" }], xr: [0, D * 0.75], yr: null }); X.plotSet(0, pts0); X.plotSet(1, pts1); }
    else if (t === "pash") { const g = gas(), dd = Math.min(+X.p.d, 5), pts = []; for (let i = 0; i <= 60; i++) { const l = -1.2 + i * 0.075, u = paschen(Math.pow(10, l), g); if (Number.isFinite(u) && u < 2e5) pts.push([+l.toFixed(3), u]); }
      X.chartCfg({ x: "lg(p·d), Торр·см", y: "U_b, В", type: "line", logy: true, series: [{ n: `Пашен — ${g.n}`, c: g.c }, { n: "Хэмжсэн", c: "#e11d48" }], lines: [], xr: [-1.2, 3.3], yr: [100, 2e5] }); X.plotSet(0, pts); }
    else if (t === "field") { const p0 = [], p1 = []; for (let i = 1; i <= 12; i++) { const d = i * 2.5, f = field(X.p.elec, d, dl); p0.push([d, f.Ub]); if (f.Ui) p1.push([d, f.Ui]); }
      X.chartCfg({ x: "d, см", y: "U, кВ", type: "both", series: [{ n: `U_b — ${ELEC[X.p.elec].split(",")[0]}`, c: "#2563eb" }, { n: "U_i — титэм эхлэх", c: "#7c3aed" }, { n: "Хэмжсэн", c: "#e11d48" }], lines: [], xr: [0, 30], yr: null }); X.plotSet(0, p0); X.plotSet(1, p1); }
    else if (t === "flash") { const s = [[], [], []]; for (let n = 1; n <= 16; n++) { s[0].push([n, flashU(n, "dry", dl)]); s[1].push([n, flashU(n, "wet", dl)]); s[2].push([n, flashU(n, X.p.cond.startsWith("p") ? X.p.cond : "p1", dl)]); }
      X.chartCfg({ x: "Тавгийн тоо n", y: "U_бр, кВ (үйлч.)", type: "both", series: [{ n: "Хуурай", c: "#2563eb" }, { n: "Нойтон", c: "#0891b2" }, { n: `Бохир ${X.p.cond.startsWith("p") ? COND[X.p.cond].e : 0.1}`, c: "#a16207" }, { n: "Хэмжсэн", c: "#e11d48" }],
        lines: [{ y: 126 / SQ3, n: "110 кВ: Uф.max", c: "#16a34a" }, { y: 252 / SQ3, n: "220 кВ", c: "#dc2626" }], xr: [0, 17], yr: null }); s.forEach((p, i) => X.plotSet(i, p)); }
    else if (t === "dist") { const q = distrib(+X.p.nd, !!X.p.ring); X.chartCfg({ x: "Таваг (1 — шугамын тал)", y: "ΔU, % U", series: [{ n: "" }], lines: [{ y: 100 / +X.p.nd, n: "жигд", c: "#16a34a" }], xr: null, yr: null });
      X.bars(q.dv.map((v, i) => [String(i + 1), +(v * 100).toFixed(2), i === 0 ? "#dc2626" : "#2563eb"])); }
    else setMarxChart();
    replot();
  }

  /* ---------- дэлгэц ---------- */
  function drawScr(c, W, H) {
    const t = tst(), e = expect(); c.fillStyle = "#06110c"; c.fillRect(0, 0, W, H);
    const unit = t === "pash" ? "В" : t === "marx" ? "кВ/шат" : "кВ", val = t === "marx" ? chg : U;
    txt(c, TEST[t].n, 16, 22, { f: F(20, 800), c: "#86efac" });
    txt(c, `${t === "pash" ? nf(val, 0) : nf(val, 1)} ${unit}`, 16, 86, { f: FM(58), c: hvOn ? "#fde047" : "#475569" });
    const st = [[hvOn ? "ӨХ: АСААЛТТАЙ" : "ӨХ: салгасан", hvOn ? "#f87171" : "#94a3b8"], [door.open ? "Хаалга: НЭЭЛТТЭЙ" : "Хаалга: хаалттай", door.open ? "#fbbf24" : "#94a3b8"], [earthed ? "Газардуулга: тавьсан" : "Газардуулга: —", earthed ? "#4ade80" : "#94a3b8"]];
    st.forEach(([s, cc], i) => txt(c, s, 16, 150 + i * 30, { f: F(19, 700), c: cc }));
    if (t !== "marx" && t !== "dist" && Number.isFinite(e.Ub)) txt(c, `Хүлээгдэх U_b ≈ ${t === "pash" ? nf(e.Ub, 0) : nf(e.Ub, 1)} ${e.u}`, 16, 250, { f: F(18, 700), c: "#a7f3d0" });
    if (t === "field" && e.Ui) txt(c, `Титэм эхлэх U_i ≈ ${nf(e.Ui, 1)} кВ · f = ${nf(e.f, 1)}`, 16, 280, { f: F(18, 700), c: "#c4b5fd" });
    if (t === "gap" || t === "flash") txt(c, `δ = ${nf(del(), 3)} (${amb().p} кПа, ${amb().t} °C)`, 16, 280, { f: F(18, 700), c: "#94a3b8" });
    const x0 = 400, w = W - x0 - 12;
    if (t === "marx" && wave) { const f = wave.pts.filter((p) => p[0] <= 5), a = wave.pts;
      gplot(c, x0, 6, w / 2 - 4, H - 12, [{ pts: f, c: "#fde047", w: 3 }], { dark: true, fs: 14, xl: "t, мкс (фронт)", xr: [0, 5], bg: "#020617" });
      gplot(c, x0 + w / 2 + 4, 6, w / 2 - 4, H - 12, [{ pts: a, c: "#fde047", w: 3 }], { dark: true, fs: 14, xl: "t, мкс", xr: [0, 100], bg: "#020617", over: (sx, sy, X0, Y0) => {
        txt(c, `U_p ${nf(wave.m.Up / 1e3, 0)} кВ · ${nf(wave.m.T1, 2)}/${nf(wave.m.T2, 1)} мкс`, X0 + 8, Y0 + 14, { f: F(15, 800), c: wave.m.okT1 && wave.m.okT2 ? "#4ade80" : "#f87171" }); if (wave.fo) txt(c, "РАЗРЯД (тасархай долгион)", X0 + 8, Y0 + 36, { f: F(15, 800), c: "#f87171" }); } }); }
    else if (t === "dist") { const q = distrib(+X.p.nd, !!X.p.ring), mxv = Math.max(...q.dv), bw = w / q.dv.length;
      q.dv.forEach((v, i) => { const h = (v / mxv) * (H - 70); c.fillStyle = i === 0 ? "#f87171" : "#60a5fa"; c.fillRect(x0 + i * bw + 3, H - 30 - h, bw - 6, h); txt(c, String(i + 1), x0 + (i + 0.5) * bw, H - 15, { f: F(14, 700), c: "#94a3b8", a: "center" }); });
      txt(c, `η = ${nf(q.eta * 100, 1)} % · ΔU₁ = ${nf(q.dv[0] * U, 1)} кВ ${X.p.ring ? "(цагирагтай)" : ""}`, x0 + 6, 20, { f: F(18, 800), c: "#e2e8f0" }); }
    else { const pts = []; for (let i = 0; i < buf.length; i++) pts.push([i / 10 - 12, buf[(bufT + i) % buf.length]]);
      gplot(c, x0, 6, w, H - 12, [{ pts, c: "#fde047", w: 3 }], { dark: true, fs: 14, xl: "t, с", yl: unit, xr: [-12, 0], yr: [0, Math.max(10, Number.isFinite(e.Ub) ? e.Ub * 1.15 : 100, U * 1.1)], bg: "#020617",
        lines: Number.isFinite(e.Ub) ? [{ y: e.Ub, n: "U_b хүлээгдэх", c: "#f87171" }].concat(e.Ui ? [{ y: e.Ui, n: "U_i", c: "#a78bfa" }] : []) : [] }); }
  }

  const I = {
    title: "Өндөр хүчдэлийн лаборатори: бөмбөлөг завсар, Пашений хууль, жигд бус орон, Марксын генератор, бүрхүүлийн разряд, гинжин тусгаарлагч",
    goal: "Өндөр хүчдэл үүсгэх, хэмжих үндсэн аргуудыг эзэмших: <b>туршилтын трансформатор ба хэмжилтийн бөмбөлөг завсар</b> (IEC 60052, агаарын нягтын засвар); хийн цохилтын <b>Пашений хууль</b>; <b>жигд ба жигд бус орон</b>, титэм, туйлшралын нөлөө; " +
      "<b>Марксын генератор</b>оор стандарт 1.2/50 мкс аянгын импульс тохируулах, <b>U₅₀</b>-ийг дээш-доош аргаар тодорхойлох; тусгаарлагчийн <b>хуурай, нойтон, бохир</b> бүрхүүлийн разряд; <b>гинжин тусгаарлагчийн хүчдэлийн хуваарилалт</b> ба цагираг. Хашааны блоклол, газардуулах саваагаар аюулгүй ажиллах.",
    kit: ["Туршилтын трансформатор ИОМ-300/150 (0.4/300 кВ), зохицуулагч", "Хэмжилтийн бөмбөлөг завсар D = 6.25–50 см (моторт)", "Электродын иж бүрдэл: Роговскийн хавтгай, саваа (r = 2.5 мм), бөмбөлөг", "Вакуум камер, форвакуум насос, Пиранийн манометр, тогтмол гүйдлийн тэжээл 50 кВ",
      "Марксын генератор 12×100 кВ, 0.2 мкФ/шат, R_f, R_t резисторууд", "Багтаамжийн хуваагч 1200 пФ, тоон осциллограф", "U70BL тавган тусгаарлагч (16 ш), хүчдэл тэгшитгэх цагираг, бороо үүсгэгч", "Хамгаалалтын хашаа (хаалганы блоклол), газардуулах саваа, анхааруулах гэрэл"],
    theory: "<p><b>Бөмбөлөг завсар:</b> U = k·U₀, U₀ — IEC 60052 хүснэгт (δ = 1, нэг бөмбөлөг газардсан), k ≈ δ = (p/101.3)·293/(273 + t). Нарийвчлал ±3 % (s ≤ 0.5D). Ойролцоолол: U₀ = E<sub>c</sub>·s/f, E<sub>c</sub> = 27.2·δ(1 + 0.54/√(δr)) кВ/см, f = [s/r + 1 + √((s/r + 1)² + 8)]/4.</p>" +
      "<p><b>Пашений хууль:</b> U<sub>b</sub> = B·pd / [ln(A·pd) − ln ln(1 + 1/γ)] — Таунсендын механизм; минимум агаарт ≈ 327 В. Том pd-д стример механизм: жигд оронд U<sub>b</sub> ≈ 24.4·δd + 6.53·√(δd) кВ (≈ 30 кВ/см).</p>" +
      "<p><b>Жигд бус орон:</b> Швайгерын коэффициент f = E<sub>max</sub>/E<sub>дунд</sub>; саваа–хавтгайд E<sub>max</sub> ≈ 2U/(r·ln(4d/r)). Пикийн E<sub>c</sub> = 30δ(1 + 0.3/√(δr)) кВ/см давахад титэм (U<sub>i</sub>), дараа нь цохилт. Эерэг саваа — сансрын цэнэгийн улмаас бага U<sub>b</sub> (~5 кВ/см), сөрөг — 2 дахин их.</p>" +
      "<p><b>Маркс:</b> n шатыг зэрэгцээ цэнэглэж (U₀), цуваа холбож буудна: U<sub>Σ</sub> = nU₀, C₁ = C<sub>ш</sub>/n. u(t) = U·k(e<sup>−t/τ₁</sup> − e<sup>−t/τ₂</sup>); T₁ ≈ 2.96·R<sub>f</sub>·C₁C₂/(C₁ + C₂), T₂ ≈ 0.69·R<sub>t</sub>(C₁ + C₂). IEC 60060-1: T₁ = 1.2 мкс ± 30 %, T₂ = 50 мкс ± 20 %; η = U<sub>p</sub>/nU₀.</p>" +
      "<p><b>Бүрхүүл:</b> хуурай &gt; нойтон &gt; бохир; бохир үед мөлхөх замын урт L ба ESDD шийднэ: IEC 60815 USCD (мм/кВ) a 22 · b 27.8 · c 34.7 · d 43.3 · e 53.7 (U<sub>m</sub>/√3-д). <b>Гинж:</b> C₁ (газар) гүйдлийн улмаас шугамын талын таваг хамгийн их хүчдэлтэй; η = U/(n·ΔU<sub>max</sub>); цагираг (C₂) жигдрүүлнэ.</p>",
    safety: "ӨХ-ийн хашаанд хүчдэлтэй үед орохыг хориглоно — хаалганы блоклол тэжээлийг тасална. Тэжээлийг салгасны дараа <b>газардуулах саваагаар</b> бүх ӨХ хэсэг, конденсатор (Маркс!), объектыг газардуулж, дараа нь хүрнэ. Анхааруулах гэрэл асаалттай үед хашаанаас ≥ 2 м зайтай байх; туршилтыг 2 хүн (захирагч, гүйцэтгэгч) хийнэ; нарийн бөмбөлгийн гадаргууг цэвэр байлгана.",
    steps: ["Хашааны хаалга, блоклол, газардуулах савааг шалгаж ӨХ-ийг асаана", "Бөмбөлөг завсрын цохилтыг 3–5 удаа хэмжиж IEC 60052, δ засвартай харьцуулна", "Даралтыг өөрчилж Пашений муруйг байгуулж (pd)_min, U_min-ийг олно",
      "Жигд ба жигд бус орны U_b, титмийн U_i, туйлшралын нөлөөг харьцуулна", "Марксын R_f, R_t-ийг тааруулж 1.2/50 мкс импульс авна (T₁, T₂, η)", "Дээш-доош аргаар объектын U₅₀-ийг тодорхойлно",
      "Хуурай, нойтон, бохир нөхцөлийн бүрхүүлийн разрядыг харьцуулна", "Гинжин тусгаарлагчийн хүчдэлийн хуваарилалтыг цагирагтай, цагираггүй харьцуулна", "ӨХ салгаж, хаалга нээж, газардуулах саваагаар цэнэгийг гаргана"],
    params: [
      { k: "test", n: "Туршилт", opts: Object.entries(TEST).map(([k, v]) => [k, v.n]), v: "gap" },
      { k: "amb", n: "Орчны нөхцөл", opts: Object.entries(AMB).map(([k, v]) => [k, v.n]), v: "ub" },
      { k: "d", n: "Завсар s / d", u: "см", min: 0.2, max: 25, step: 0.1, v: 3 },
      { k: "D", n: "Бөмбөлгийн диаметр D", opts: [[6.25, "6.25 см"], [12.5, "12.5 см"], [25, "25 см"], [50, "50 см"]], v: 25 },
      { k: "elec", n: "Электрод / хүчдэлийн төрөл", opts: Object.entries(ELEC), v: "rpa" },
      { k: "gas", n: "Камерын хий", opts: Object.entries(GAS).map(([k, v]) => [k, v.n]), v: "air" },
      { k: "lp", n: "Даралт lg p (p — Торр)", u: "", min: -1.5, max: 2.88, step: 0.02, v: 0 },
      { k: "nst", n: "Марксын шатны тоо n", u: "", min: 2, max: 12, step: 1, v: 8 },
      { k: "U0", n: "Шатны цэнэглэх хүчдэл U₀", u: "кВ", min: 10, max: 100, step: 1, v: 80 },
      { k: "Rf", n: "Фронтын резистор R_f (нийт)", u: "Ом", min: 50, max: 2000, step: 10, v: 450 },
      { k: "Rt", n: "Сүүлийн резистор R_t (нийт)", u: "Ом", min: 300, max: 8000, step: 50, v: 2600 },
      { k: "nd", n: "Тусгаарлагчийн тавгийн тоо", u: "ш", min: 3, max: 16, step: 1, v: 7 },
      { k: "cond", n: "Гадаргуугийн нөхцөл", opts: Object.entries(COND).map(([k, v]) => [k, v.n]), v: "dry" },
      { k: "ring", n: "Хүчдэл тэгшитгэх цагираг", bool: true, v: false },
    ],
    actions: [{ k: "hv", n: "ӨХ асаах", icon: "bolt", pri: true }, { k: "up", n: "Хүчдэл өсгөх", icon: "plus", hold: true }, { k: "fire", n: "Хэмжих / Буудах", icon: "zap" }, { k: "ser", n: "Цуврал хэмжилт", icon: "rec" },
      { k: "door", n: "Хашааны хаалга", icon: "x" }, { k: "earth", n: "Газардуулах саваа", icon: "drop" }],
    chart: { x: "s, см", y: "U_b, кВ (оргил)", type: "both", series: [{ n: "IEC 60052 (δ = 1)" }, { n: "k·U₀" }, { n: "Хэмжсэн" }] },
    cols: ["Туршилт", "Нөхцөл", "Тохиргоо", "U хэмж.", "U онол", "Үзүүлэлт"],
    view: { pos: [0.2, 7.4, 14.5], target: [0, 1.9, -1.0] },
    reset() { hvOn = false; earthed = false; U = 0; ramp = false; chg = 0; fireT = -1; arcT = -1; glow = 0; wave = prev = null; udn = []; viol = 0; meas = { gap: 0, pash: 0, field: new Set(), flash: new Set(), dist: new Set() }; M = { gap: [], pash: [], field: [], flash: [] }; buf.fill(0);
      door.set(false); geomKey = ""; lookAt(); layout(); distColor(); setChart(); showParams(X, TEST[tst()].k, `<p style="margin:0;font-size:13px;color:#475569">💡 ${TEST[tst()].h}</p>`); X.act("hv", { on: false, n: "ӨХ асаах" }); X.act("fire", { n: tst() === "marx" ? "Буудах" : "Хэмжих" }); X.act("up", { n: tst() === "marx" ? "Цэнэглэх" : "Хүчдэл өсгөх" }); X.result(null); dirty = true; },
    onParam(k) {
      if (["test", "D", "elec", "nd", "ring", "cond", "nst"].includes(k) && hvOn) { hvOn = false; U = 0; ramp = false; X.act("hv", { on: false, n: "ӨХ асаах" }); X.note("Тохиргоо өөрчлөхөд хамгаалалт ӨХ-ийг автоматаар салгав", true); }
      if (k === "test") { lookAt(); showParams(X, TEST[tst()].k, `<p style="margin:0;font-size:13px;color:#475569">💡 ${TEST[tst()].h}</p>`); X.act("fire", { n: tst() === "marx" ? "Буудах" : "Хэмжих" }); X.act("up", { n: tst() === "marx" ? "Цэнэглэх" : "Хүчдэл өсгөх" }); U = 0; buf.fill(0); }
      layout(); distColor(); if (k !== "U0") setChart(); dirty = true;
    },
    onAction(k, down) {
      const t = tst();
      if (k === "up") { if (!down) { ramp = false; return; } if (!ready()) return; ramp = true; tgt = sample(); if (t !== "marx" && t !== "dist" && tgt > lim()) X.note(`Хүлээгдэх ${nf(tgt, 0)} ${expect().u} > тэжээлийн хязгаар ${nf(lim(), 0)} — завсрыг багасга`, true); return; }
      if (k === "hv") { if (hvOn) { hvOn = false; U = 0; ramp = false; X.note("ӨХ салгав. Объектод хүрэхийн өмнө газардуулна"); }
        else if (door.open) { viol++; X.note("Блоклол: хаалга нээлттэй үед ӨХ асаахгүй!", true); }
        else if (earthed) { viol++; X.note("Газардуулах саваа ӨХ хэсэгт үлдсэн байна — авч өлгө!", true); }
        else { hvOn = true; X.step(0); X.note("ӨХ асав — анхааруулах гэрэл асаалттай"); }
        X.act("hv", { on: hvOn, n: hvOn ? "ӨХ салгах" : "ӨХ асаах" }); dirty = true; return; }
      if (k === "door") { const op = !door.open; door.set(op);
        if (op && hvOn) { hvOn = false; U = 0; ramp = false; X.act("hv", { on: false, n: "ӨХ асаах" }); X.note("Хаалганы блоклол ажиллаж ӨХ тасарлаа!", true); }
        if (op && chg > 0.5) { X.note(`Марксын конденсаторт ${nf(chg, 0)} кВ үлдэгдэл цэнэг — газардуулах саваагаар гаргана!`, true); } dirty = true; return; }
      if (k === "earth") { if (hvOn) { viol++; X.note("ӨХ асаалттай үед газардуулахыг ХОРИГЛОНО — эхлээд тэжээлийг салга!", true); return; }
        if (!earthed && !door.open) { X.note("Газардуулах саваа хашааны дотор — эхлээд хаалгыг нээ", true); return; }
        earthed = !earthed; if (earthed) { if (chg > 0.5 || U > 0) { const [a] = hvPoint(); arc.fire([a[0], a[1] + 0.4, a[2] + 0.6], a, 0.08, Rn); arcT = 0.15; X.note(`Үлдэгдэл цэнэг (${nf(Math.max(chg, U), 0)} кВ) газардуулгаар гарав`); } chg = 0; U = 0; glow = 0; if (door.open && !hvOn) X.step(8); }
        else X.note("Газардуулах савааг өлгөв"); dirty = true; return; }
      if (k === "fire") { if (!ready()) return;
        if (t === "marx") { if (chg < 5) { X.note("Эхлээд шатуудыг цэнэглэ (Цэнэглэх товчийг дарж барь)", true); return; } const Uc = chg; chg = 0; fire(Uc); dirty = true; return; }
        if (t === "dist") { const q = distrib(+X.p.nd, !!X.p.ring); meas.dist.add(!!X.p.ring); X.row(["Хуваарилалт", X.p.ring ? "цагирагтай" : "цагираггүй", `n = ${X.p.nd}, U = ${nf(U, 1)} кВ`, `${nf(q.dv[0] * U, 1)} кВ (${nf(q.dv[0] * 100, 1)} %)`, nf(U / +X.p.nd, 1), `η = ${nf(q.eta * 100, 1)} %`]); if (meas.dist.size >= 2) X.step(7); return; }
        X.row([TEST[t].n.split(":")[0], "гараар уншсан", `d = ${nf(+X.p.d, 1)} см`, nf(U, 1), "—", ramp ? "өсгөж байна" : "цохилтгүй"]); return; }
      if (k === "ser") series();
    },
    tick(dt, t) {
      const ty = tst();
      if (ramp && hvOn && !door.open) {
        if (ty === "marx") chg = Math.min(+X.p.U0, chg + +X.p.U0 / 3 * dt);
        else if (ty === "dist") U = Math.min(UTR, U + 30 * dt);
        else { const e = expect(), rate = Number.isFinite(e.Ub) ? Math.max(e.Ub / 6, ty === "pash" ? 50 : 2) : 10; U = Math.min(lim(), U + rate * dt); if (U >= tgt) breakdown(tgt); }
      }
      if (!hvOn && U > 0) U = Math.max(0, U - (ty === "pash" ? 2e4 : 200) * dt);
      dirty = dirty || ramp || hvOn || U > 0;
      if (gtB(dt)) { buf[bufT] = U; bufT = (bufT + 1) % buf.length; }
      // титэм (жигд бус орон), хуурай зурвасын оч (бохир), бороо
      const e = ty === "field" ? expect() : null, corOn = !!(e && e.Ui && U > e.Ui && hvOn), dbOn = ty === "flash" && X.p.cond.startsWith("p") && hvOn && U > 0.6 * expect().Ub;
      if (corOn) { const [a] = hvPoint(); dryb.set(0, a, 0.6 + 0.6 * Math.random() * (U / e.Ub)); dryb.op(0.5 + 0.4 * Math.sin(t * 50)); dryb.done(); }
      else if (dbOn) { if (gtB.f(dt)) { const nd = +X.p.nd; for (let i = 0; i < 16; i++) dryb.set(i, [SX + Math.sin(i * 2.4) * 0.2, SY - (i % nd + 0.5) * 0.19, SZ + Math.cos(i * 2.4) * 0.2], Rn() < 0.3 ? 0.5 + Rn() * 0.5 : 0); dryb.done(); dryb.op(0.9); } }
      else if (dryb._v) dryb.hideAll();
      dryb._v = corOn || dbOn;
      const wet = ty === "flash" && X.p.cond === "wet"; if (wet) { drops.forEach((p, i) => { p[1] -= dt * 4; if (p[1] < 0) p[1] = 4.6; rain.set(i, p, 1); }); rain.done(); } else if (rain._w) rain.hideAll(); rain._w = wet;
      // нум, гэрэл
      if (arcT >= 0) { arcT += dt; arc.set(arcT < 0.25 || (arcT < 0.4 && Math.sin(arcT * 90) > 0)); flashL.intensity = arcT < 0.3 ? 3 : 0; if (arcT > 0.45) { arcT = -1; arc.set(false); flashL.intensity = 0; } }
      glow = ty === "pash" && hvOn && U > 0 ? Math.max(glow, 0) : glow * Math.exp(-dt * 1.5); gm.opacity = clamp(glow, 0, 1) * 0.75; if (gm._g !== X.p.gas) { gm._g = X.p.gas; gm.color.copy(X.col(gas().c)); }
      // Маркс: шатуудын очлолт (доороос дээш)
      if (fireT >= 0) { fireT += dt; const n = +X.p.nst; for (let i = 0; i < 12; i++) gaps.set(i, [0.6, 0.32 + i * MS + 0.08, 0], i < n && fireT > i * 0.02 && fireT < 0.25 + i * 0.02 ? 1 : 0); gaps.done(); gaps.op(1); if (fireT > 0.6) { fireT = -1; gaps.hideAll(); } }
      // хамгаалалт, гэрэл, саваа
      door.tick(dt); stk += ((earthed ? 1 : 0) - stk) * Math.min(1, dt * 4); stick.position.lerpVectors(pS, pA, stk); stick.quaternion.copy(qS).slerp(qA, stk);
      beacM.emissiveIntensity = hvOn ? (Math.sin(t * 8) > 0 ? 2.2 : 0.3) : 0; lHV.set(hvOn); lDoor.set(door.open); lEarth.set(earthed);
      kv.set(ty === "pash" ? U / UDC : ty === "marx" ? chg / 100 : U / (ty === "gap" || ty === "field" ? UTR * Math.SQRT2 : UTR));
      setLS(lbU, ty === "gap" || ty === "field" ? `${nf(U, 1)} кВ` : ty === "pash" ? `${gas().n}: ${nf(Math.pow(10, +X.p.lp), 2)} Торр` : "");
      setLS(lbM, ty === "marx" ? `${X.p.nst}×${nf(chg, 0)} кВ` : ""); setLS(lbS, ty === "flash" || ty === "dist" ? `${X.p.nd} таваг · ${nf(U, 1)} кВ` : "");
      if (dirty && scrG(dt)) { dirty = false; scr.set(drawScr); }
    },
    read() {
      const ty = tst(), e = expect(), out = [["Хамгаалалт", `${hvOn ? "ӨХ асаалттай" : "ӨХ салгасан"} · ${door.open ? "хаалга нээлттэй" : "хаалттай"} · ${earthed ? "газардсан" : "газардуулгагүй"}`], ["Агаарын нягт δ", `${nf(del(), 3)} (k = ${nf(kdel(del()), 3)})`]];
      if (ty === "gap") out.push(["U (одоо)", `${nf(U, 1)} кВ оргил / ${nf(U / Math.SQRT2, 1)} кВ үйлч.`], ["U₀ (IEC 60052, δ = 1)", nf(e.U0, 1), "кВ"], ["k·U₀ (хүлээгдэх)", nf(e.Ub, 1), "кВ"], ["s/D", `${nf(+X.p.d / +X.p.D, 2)} ${+X.p.d > 0.5 * +X.p.D ? "⚠ > 0.5" : "✓"}`], ["Хэмжилтийн тоо", meas.gap]);
      else if (ty === "pash") { const g = gas(), K = Math.log(g.Um * g.A / g.B) - 1; out.push(["U (одоо)", nf(U, 0), "В"], ["p / p·d", `${nf(Math.pow(10, +X.p.lp), 3)} Торр / ${nf(e.pd, 3)} Торр·см`], ["U_b (Пашен)", Number.isFinite(e.Ub) ? nf(e.Ub, 0) + " В" : "цохилтгүй (pd бага)"], ["(pd)_min / U_min", `${nf(Math.exp(1 + K) / g.A, 2)} Торр·см / ${g.Um} В`], ["Хэмжилтийн тоо", meas.pash]); }
      else if (ty === "field") out.push(["U (одоо)", nf(U, 1), "кВ"], ["Швайгерын f", nf(e.f, 2)], ["U_i (титэм)", e.Ui ? nf(e.Ui, 1) + " кВ" : "— (шууд цохилт)"], ["U_b (хүлээгдэх)", nf(e.Ub, 1), "кВ"], ["E_дунд цохилтод", nf(e.Ub / +X.p.d, 2), "кВ/см"]);
      else if (ty === "marx") { const m = marx(+X.p.U0); out.push(["C₁ = C_ш/n / C₂", `${nf(m.C1 * 1e9, 1)} нФ / ${nf(C2 * 1e9, 1)} нФ`], ["Цэнэг / U_Σ", `${nf(chg, 1)} кВ/шат / ${nf(m.Us / 1e3, 0)} кВ`], ["U_p, η (U₀-д)", `${nf(m.Up / 1e3, 0)} кВ, ${nf(m.eta * 100, 1)} %`],
        ["T₁ / T₂", `${nf(m.T1, 2)} / ${nf(m.T2, 1)} мкс ${m.okT1 && m.okT2 ? "✓" : "✗"}`], ["Энерги ½C₁U_Σ²", nf(0.5 * m.C1 * m.Us * m.Us / 1e3, 2), "кЖ"], ["Объектын U₅₀ (онол)", nf(U50(), 0), "кВ"]); if (wave) out.push(["Сүүлийн буудалт", `${nf(wave.m.Up / 1e3, 0)} кВ — ${wave.fo ? "разряд" : "тэсвэрлэв"}`]); }
      else if (ty === "flash") { const n = +X.p.nd; out.push(["U (одоо)", nf(U, 1), "кВ"], ["Мөлхөх зам / нумын зай", `${nf(creep(n) * 10, 0)} мм / ${nf(arcd(n) * 1000, 0)} мм`], ["U_бр хуурай / нойтон", `${nf(flashU(n, "dry", del()), 0)} / ${nf(flashU(n, "wet", del()), 0)} кВ`], ["U_бр (одоогийн нөхцөл)", nf(e.Ub, 1), "кВ"],
        ["USCD (110 кВ, Uф = 72.7)", nf(creep(n) * 10 / 72.7, 1), "мм/кВ"]); }
      else if (ty === "dist") { const q = distrib(+X.p.nd, !!X.p.ring); out.push(["U (одоо)", nf(U, 1), "кВ"], ["ΔU₁ (шугамын тал)", `${nf(q.dv[0] * 100, 1)} % = ${nf(q.dv[0] * U, 1)} кВ`], ["ΔU_n (траверсын тал)", nf(q.dv[q.dv.length - 1] * 100, 1), "%"], ["Гинжний ашигт үйл η", nf(q.eta * 100, 1), "%"], ["C₁/C", "0.10"]); }
      out.push(["Аюулгүйн зөрчил", viol]); return out;
    },
    busy: () => ramp || arcT >= 0 || fireT >= 0,
    snap: () => ({ hvOn, earthed, door: door.open, U, chg }),
    load(s) { if (!s) return; hvOn = !!s.hvOn; earthed = !!s.earthed; door.set(!!s.door); U = +s.U || 0; chg = +s.chg || 0; X.act("hv", { on: hvOn, n: hvOn ? "ӨХ салгах" : "ӨХ асаах" }); layout(); distColor(); setChart(); showParams(X, TEST[tst()].k, `<p style="margin:0;font-size:13px;color:#475569">💡 ${TEST[tst()].h}</p>`); dirty = true; },
  };
  const scrG = gate(8), gtB = gate(10); gtB.f = gate(12);
  function lookAt() { const x = { gap: -3.8, field: -3.8, pash: -1.5, marx: 2.0, flash: 6.0, dist: 6.0 }[tst()] ?? 0; X.look([x * 0.3, 1.9, -0.9], 14); }
  return I;
};

/* ======================= ins — цахилгаан тусгаарлагч материал ======================= */
ME.ins = (X) => {
  // ei — ε∞, de — Δε (Дебай), t0 — τ (20 °C, с), ea — τ-ийн идэвхжлийн энерги (эВ), s0 — σ (20 °C, См/м), es — σ-ийн E_a, l0 — тогтмол алдагдал,
  // Eb — цохилтын бат бэх (кВ/мм, 1 мм, Вейбуллын α), beta — Вейбуллын хэлбэр, kT — T-ийн бууралт (1/K), TI — температурын индекс (°C), B — Аррениус (K)
  const MAT = {
    pe: { n: "Полиэтилен (LDPE)", hw: 0.3, ei: 2.28, de: 0.01, t0: 1e-9, ea: 0.5, s0: 1e-16, es: 0.9, l0: 2e-4, Eb: 40, beta: 12, kT: 0.006, c: "#e5e7eb", TI: 90, B: 11000 },
    xlpe: { n: "Хөндлөн холбоост полиэтилен (XLPE)", hw: 0.4, ei: 2.32, de: 0.02, t0: 1e-9, ea: 0.5, s0: 1e-16, es: 0.9, l0: 3e-4, Eb: 45, beta: 10, kT: 0.005, c: "#f8fafc", TI: 105, B: 13500 },
    pvc: { n: "Поливинилхлорид (PVC, зөөлрүүлсэн)", hw: 0.6, ei: 3.0, de: 2.5, t0: 3e-4, ea: 1.0, s0: 1e-11, es: 0.6, l0: 2e-3, Eb: 25, beta: 8, kT: 0.009, c: "#64748b", TI: 80, B: 11500 },
    epoxy: { n: "Эпокси нийлэг (цутгамал)", hw: 0.8, ei: 3.6, de: 0.6, t0: 10, ea: 1.5, s0: 1e-15, es: 1.0, l0: 4e-3, Eb: 30, beta: 9, kT: 0.004, c: "#b45309", TI: 155, B: 14500 },
    paper: { n: "Тосонд шингээсэн цаас (прессшпан)", hw: 1.4, ei: 3.5, de: 0.3, t0: 30, ea: 0.9, s0: 2e-14, es: 0.8, l0: 2e-3, Eb: 40, beta: 7, kT: 0.003, c: "#c8a165", TI: 105, B: 15000 },
    porc: { n: "Шаазан (фарфор)", hw: 0.3, ei: 6.0, de: 0.5, t0: 1e-6, ea: 0.8, s0: 3e-11, es: 0.5, l0: 0.012, Eb: 20, beta: 10, kT: 0.002, c: "#f1f5f9", TI: 250, B: 16000 },
    mica: { n: "Гялтгануур (микалекс)", hw: 0.5, ei: 6.0, de: 0.05, t0: 1e-7, ea: 0.6, s0: 1e-15, es: 0.9, l0: 2e-4, Eb: 60, beta: 14, kT: 0.002, c: "#a8a29e", TI: 180, B: 15500 },
  };
  // мегаомметрийн объект: C (Ф), G_L (См, 40 °C, хуурай), шингээлтийн салаа [G, τ]
  const OBJ = { motor: { n: "6 кВ хөдөлгүүрийн статор (1 МВт)", C: 0.25e-6, GL: 0.05e-9, ab: [[0.5e-9, 20], [0.2e-9, 150], [0.04e-9, 600]], Un: 6, Rmin: 100 },
    cable: { n: "10 кВ XLPE кабель, 2 км", C: 0.6e-6, GL: 0.02e-9, ab: [[0.3e-9, 8], [0.05e-9, 90], [0.01e-9, 500]], Un: 10, Rmin: 200 },
    xfmr: { n: "Трансформатор 35/10 кВ (ӨХ – НХ+газар)", C: 8e-9, GL: 0.08e-9, ab: [[0.15e-9, 30], [0.12e-9, 200], [0.08e-9, 900]], Un: 35, Rmin: 300 } };
  const TEST = {
    tand: { n: "ε_r ба tg δ — Шерингийн гүүр", k: ["test", "mat", "d", "f", "T", "w", "R3", "C4"], at: [-5.8, 1.2, -1.2], h: "Гүүрийг R₃, C₄-өөр (эсвэл автоматаар) тэнцвэржүүлж C_x, tg δ-г уншина. f ба T-ийн шинжийг сканнердана." },
    bd: { n: "Цохилтын бат бэх (IEC 60243), Вейбулл", k: ["test", "mat", "d", "T"], at: [-2.4, 1.2, -1.2], h: "Дээжийг тосонд 2 кВ/с-ээр цохилт хүртэл ачаална; ≥ 5 (10) дээжээр Вейбуллын α, β-г олно." },
    ir: { n: "Тусгаарлагын эсэргүүцэл: DAR, PI (IEEE 43)", k: ["test", "obj", "Ut", "T", "w"], at: [1.4, 1.1, -1.0], h: "Мегаомметрээр 10 мин хэмжиж R15, R60, R10 → DAR, PI; 40 °C-д засварлана. Дараа нь цэнэгийг заавал гаргана." },
    age: { n: "Дулааны хуучрал (Аррениус, IEC 60216)", k: ["test", "mat", "Tov"], at: [4.6, 1.3, -1.2], h: "Дээжүүдийг ≥ 3 температурт зууханд хуучруулж (төгсгөлийн шалгуур — E_b 50 %) ln L ↔ 1/T-ээс TI-г тодорхойлно." },
    oil: { n: "Трансформаторын тосны BDV (IEC 60156)", k: ["test", "ppm", "part", "T"], at: [6.9, 1.0, -1.0], h: "VDE электрод, 2.5 мм завсар, 2 кВ/с; 6 цохилтын дундаж. Чийг (ppm, харьцангуй ханалт) ба тоосонцрын нөлөө." },
  };
  const EPS0 = 8.854e-12, KB = 8.617e-5, AEL = Math.PI * 0.025 ** 2, CN = 100e-12, R4 = 1000 / Math.PI, UB = 2000, R = rng(7311);
  let dirty = true, fx = "f", busy = 0, bd = null, bds = [], ir = null, irPrev = null, disT = -1, ageRuns = [], ageT = -1, oil = null, oilRuns = [], lastBal = null;
  const mat = () => MAT[X.p.mat] || MAT.pvc, tst = () => X.p.test, obj = () => OBJ[X.p.obj] || OBJ.motor;

  /* ---------- физик ---------- */
  function diel(m, f, T, w) {
    const om = TAU * f, iT = 1 / (T + 273.15) - 1 / 293.15, tau = m.t0 * Math.exp(m.ea / KB * iT), sig = m.s0 * Math.exp(-m.es / KB * iT) * Math.pow(10, m.hw * w), de = m.de + 0.15 * w, wt = om * tau;
    const e1 = m.ei + de / (1 + wt * wt), e2 = de * wt / (1 + wt * wt) + sig / (om * EPS0) + m.l0 * (1 + 0.6 * w) * e1;
    return { e1, e2, tg: e2 / e1, tau, sig };
  }
  function bridge() {
    const m = mat(), f = +X.p.f, q = diel(m, f, +X.p.T, +X.p.w), om = TAU * f, C0 = EPS0 * AEL / (+X.p.d * 1e-3), Cp = C0 * q.e1, Cs = Cp * (1 + q.tg * q.tg);
    const Zx = cdiv(C(1), [om * C0 * q.e2, om * Cp]), Z2 = cdiv(C(1), [0, om * CN]), Z3 = C(+X.p.R3), Z4 = cdiv(C(1), [1 / R4, om * +X.p.C4 * 1e-6]);
    const v = csub(cdiv(Z3, cadd(Zx, Z3)), cdiv(Z4, cadd(Z2, Z4))), Vd = cabs(v) * UB;
    return { q, C0, Cp, Cs, R3b: CN * R4 / Cs, C4b: q.tg / (om * R4) * 1e6, Vd, f };
  }
  const EbT = (m, d, T) => m.Eb * Math.pow(Math.max(0.2, d), -0.3) * Math.max(0.3, 1 - m.kT * (T - 20));
  function irCurve(Ut, T, w) {
    const o = obj(), kT = Math.pow(2, (T - 40) / 10), kA = Math.pow(1.5, (T - 40) / 10), GL = o.GL * kT * Math.pow(10, 0.7 * w), Rs = 2e6, tc = Rs * o.C;
    const i = (t) => Ut * (GL + o.ab.reduce((a, [g, tau]) => a + g * kA * (1 + 0.3 * w) * Math.exp(-t / tau), 0)) + Ut / Rs * Math.exp(-t / tc);
    const Rt = (t) => Ut / i(t) / 1e9, R15 = Rt(15), R60 = Rt(60), R600 = Rt(600), K40 = Math.pow(0.5, (40 - T) / 10);
    return { i, Rt, R15, R60, R600, DAR: R60 / R15, PI: R600 / R60, R40: R60 * 1e3 * K40, K40, Ut, T, w, o, Q: o.C * Ut, E: 0.5 * o.C * Ut * Ut };
  }
  const piCls = (p) => p < 1 ? ["аюултай", "#dc2626"] : p < 2 ? ["эргэлзээтэй", "#f59e0b"] : p < 4 ? ["сайн", "#16a34a"] : ["маш сайн", "#15803d"];
  const darCls = (d) => d < 1 ? "муу" : d < 1.25 ? "эргэлзээтэй" : d < 1.6 ? "сайн" : "маш сайн";
  const life = (m, T) => 20000 * Math.exp(m.B * (1 / (T + 273.15) - 1 / (m.TI + 273.15)));
  const Ws = (T) => Math.pow(10, 7.0895 - 1567 / (T + 273.15));
  const bdvMean = () => { const T = clamp(+X.p.T, 20, 90), rs = +X.p.ppm / Ws(T); return { rs, m: (25 + 55 * Math.exp(-rs / 0.22)) * (X.p.part ? 0.7 : 1), cv: X.p.part ? 0.15 : 0.08 }; };

  /* ---------- 3D: лабораторийн ширээ ---------- */
  X.add(X.rbox(16, 0.06, 6.6, 0.03, "#e7e5e4", { r: 0.8 }), 0, 0, 0);
  const brass = X.mat("#c8a24a", { m: 0.85, r: 0.25 }), steel = X.mat("#cbd5e1", { m: 0.85, r: 0.25 });
  // 1) Шерингийн гүүр: шүүгээ (декад R₃, C₄, тэгийн заагч), туршилтын үүр, эталон C_N
  const sb = cabinet(X, 2.0, 1.1, 0.9, "#d6d3d1"); X.add(sb, -6.3, 0, 0.6);
  const nullM = meter(X, "мкВ", { scale: [0, 4], w: 0.6, h: 0.5 }); nullM.g.position.set(-6.75, 1.0, 1.06); X.g.add(nullM.g);
  const dial = (x, y, n) => { const k = X.cyl(0.13, 0.13, 0.08, "#111827"); k.rotation.x = Math.PI / 2; k.position.set(x, y, 1.07); X.g.add(k); const t = X.text(n, { w: 0.3, size: 40, color: "#111827" }); t.position.set(x, y - 0.22, 1.06); X.g.add(t); return k; };
  const dR3 = dial(-6.15, 0.72, "R₃"), dC4 = dial(-5.75, 0.72, "C₄");
  const cell = new T.Group(); cell.add(X.cyl(0.55, 0.6, 0.1, "#374151")); const eLo = X.cyl(0.42, 0.42, 0.08, brass, { seg: 32 }); eLo.position.y = 0.1; cell.add(eLo);
  const samp = X.cyl(0.4, 0.4, 0.05, own(X, "#64748b", { r: 0.5 }), { seg: 32 }); samp.position.y = 0.18; cell.add(samp);
  const eHi = X.cyl(0.25, 0.25, 0.12, brass, { seg: 32 }); eHi.position.y = 0.23; cell.add(eHi); const guard = new T.Mesh(new T.TorusGeometry(0.31, 0.025, 8, 32), brass); guard.rotation.x = Math.PI / 2; guard.position.y = 0.25; cell.add(guard);
  const hvRod = X.cyl(0.025, 0.025, 1.0, steel, { seg: 8 }); hvRod.position.y = 0.35; cell.add(hvRod); X.add(cell, -5.8, 0, -1.3); X.tag(cell, "Хамгаалалтын цагирагтай электродын үүр (Ø 50 мм), дээж");
  const cn = new T.Group(); cn.add(X.cyl(0.25, 0.28, 1.6, "#94a3b8", { m: 0.5 })); const cnT = new T.Mesh(new T.TorusGeometry(0.22, 0.05, 8, 24), steel); cnT.rotation.x = Math.PI / 2; cnT.position.y = 1.65; cn.add(cnT); X.add(cn, -7.2, 0, -1.6); X.tag(cn, "Эталон конденсатор C_N = 100 пФ (шахсан хий)");
  X.wire([-7.2, 1.65, -1.6], [-5.8, 1.35, -1.3], "#e5e7eb", { sag: 0.25, r: 0.02 });
  // 2) Цохилтын туршилтын төхөөрөмж: тосон ванн, цилиндр электрод
  const bath = X.rbox(1.4, 0.9, 1.0, 0.03, X.glass()); bath.renderOrder = 2; X.add(bath, -2.4, 0.05, -1.2);
  const oilB = X.box(1.34, 0.7, 0.94, own(X, "#fde68a", { op: 0.35 })); X.add(oilB, -2.4, 0.07, -1.2);
  const bSamp = X.cyl(0.5, 0.5, 0.04, own(X, "#64748b", { r: 0.5 }), { seg: 32 }); X.add(bSamp, -2.4, 0.42, -1.2);
  const bE1 = X.cyl(0.18, 0.18, 0.3, brass); X.add(bE1, -2.4, 0.12, -1.2); const bE2 = X.cyl(0.18, 0.18, 0.3, brass); X.add(bE2, -2.4, 0.46, -1.2);
  const bRod = X.cyl(0.03, 0.03, 1.2, steel, { seg: 8 }); X.add(bRod, -2.4, 0.76, -1.2);
  const hvs = X.device({ w: 1.6, h: 1.0, d: 0.9, color: "#e2e8f0", screen: { w: 1.0, h: 0.42, y: 0.66, px: 256 }, label: "ИОМ-100 · 2 кВ/с" }); X.add(hvs.g, -2.4, 0, 0.7);
  const bArc = spark(X, 10, "#eef2ff"); X.g.add(bArc.line);
  // 3) Мегаомметр ба объект
  const meg = X.device({ w: 1.3, h: 0.6, d: 0.9, color: "#facc15", screen: { w: 0.9, h: 0.32, y: 0.42, px: 256, bg: "#0f1a12" }, label: "MIT 5 кВ" }); X.add(meg.g, 0.6, 0, 0.6);
  const mot = motorBody(X, 0.5, 1.3, "#2f6f9f"); X.add(mot.g, 1.6, 0, -1.4);
  const drum = new T.Group(); [-0.4, 0.4].forEach((z) => { const f = X.cyl(0.75, 0.75, 0.06, "#92400e"); f.rotation.x = Math.PI / 2; f.position.set(0, 0.8, z); drum.add(f); }); const core = X.cyl(0.55, 0.55, 0.74, "#111827", { seg: 24 }); core.rotation.x = Math.PI / 2; core.position.set(0, 0.8, -0.37); drum.add(core); X.add(drum, 1.6, 0, -1.4);
  const tx = xfmrModel(X, { w: 1.3, h: 1.0, d: 0.8, hvH: 0.45, plate: "ТМН-6300/35" }); tx.g.scale.setScalar(0.85); X.add(tx.g, 1.6, 0, -1.6);
  X.wire([0.6, 0.6, 0.15], [1.6, 1.25, -1.0], "#dc2626", { sag: 0.35, r: 0.02 }); X.wire([0.75, 0.6, 0.15], [2.4, 0.1, -1.0], "#111827", { sag: 0.15, r: 0.02 });
  const dis = X.cyl(0.03, 0.03, 1.4, "#16a34a", { seg: 8 }); dis.rotation.z = 0.5; X.add(dis, 2.9, 0, -0.3); X.tag(dis, "Цэнэг гаргах (газардуулах) саваа");
  // 4) Хуучруулах зуух
  const oven = cabinet(X, 1.5, 1.6, 1.1, "#9ca3af"); X.add(oven, 4.6, 0, -1.3);
  const winM = own(X, "#1f2937", { e: "#f97316", ei: 0 }), win = X.box(0.8, 0.6, 0.02, winM); X.add(win, 4.5, 0.75, -0.74);
  const ovS = X.device({ w: 0.5, h: 0.3, d: 0.06, color: "#111827", screen: { w: 0.42, h: 0.2, y: 0.15, px: 128, bg: "#1a0b05", fg: "#fb923c" } }); X.add(ovS.g, 4.6, 1.3, -0.75);
  // 5) Тосны BDV төхөөрөмж
  const bdv = X.rbox(1.6, 0.9, 1.2, 0.05, "#f1f5f9", { r: 0.5 }); X.add(bdv, 6.8, 0, -1.2);
  const vessel = X.cyl(0.32, 0.32, 0.55, X.glass(), { seg: 28 }); vessel.renderOrder = 2; X.add(vessel, 6.8, 0.92, -1.2);
  const oilV = X.cyl(0.3, 0.3, 0.45, own(X, "#facc15", { op: 0.55 }), { seg: 28 }); X.add(oilV, 6.8, 0.93, -1.2);
  const vde1 = X.sphere(0.09, brass), vde2 = X.sphere(0.09, brass); vde1.scale.x = vde2.scale.x = 0.6; X.add(vde1, 6.68, 1.18, -1.2); X.add(vde2, 6.92, 1.18, -1.2);
  [-1, 1].forEach((s) => { const r = X.cyl(0.02, 0.02, 0.4, steel, { seg: 8 }); r.rotation.z = Math.PI / 2; X.add(r, 6.8 + s * 0.42, 1.18, -1.2); });
  const oArc = spark(X, 8, "#fef9c3"); X.g.add(oArc.line); const bub = X.bubbles({ x: 6.8, z: -1.2, r: 0.15, y0: 1.1, y1: 1.36, size: 0.015, n: 30 });
  // ерөнхий дэлгэц
  const mon = board(X, 5.4, 2.1, { y: 2.75, px: 1100, bg: "#0b1220", frame: "#1e293b" }); X.add(mon.g, 0, 0, -3.1);
  const lb = X.label("", [0, 5.3, -3.1]);
  [cell, cn, oven, drum, mot.g, tx.g].forEach((g) => shadow(g));

  function show() {
    const t = tst(), m = mat(), o = X.p.obj; samp.material.color.copy(X.col(m.c)); bSamp.material.color.copy(X.col(m.c)); samp.scale.y = bSamp.scale.y = clamp(+X.p.d / 2, 0.3, 2.5); eHi.position.y = 0.18 + 0.05 * samp.scale.y; guard.position.y = eHi.position.y + 0.02;
    mot.g.visible = o === "motor"; drum.visible = o === "cable"; tx.g.visible = o === "xfmr";
    const ppm = +X.p.ppm; oilV.material.color.copy(X.col(ppm > 30 ? "#b45309" : ppm > 15 ? "#eab308" : "#fde68a")).lerp(X.col("#78716c"), X.p.part ? 0.35 : 0);
  }

  /* ---------- дэлгэц ---------- */
  function drawMon(c, W, H) {
    const t = tst(), m = mat(); c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, TEST[t].n, 16, 22, { f: F(22, 800), c: "#e2e8f0" });
    if (t === "tand") { const b = bridge(), q = b.q, uv = b.Vd * 1e6, nl = clamp(lg(1 + uv) / 4, 0, 1), okb = uv < 20;
      txt(c, `${m.n} · d = ${X.p.d} мм · f = ${fmtF(+X.p.f)} · T = ${X.p.T} °C · w = ${X.p.w} %`, 16, 56, { f: F(17, 700), c: "#94a3b8" });
      const rows = [["R₃", `${nf(+X.p.R3, 1)} Ом`], ["C₄", `${nf(+X.p.C4, 4)} мкФ`], ["Детектор", `${nf(uv, 1)} мкВ`], ["C_x = C_N·R₄/R₃", `${nf(CN * R4 / +X.p.R3 * 1e12, 2)} пФ`], ["tg δ = ωC₄R₄", nf(TAU * b.f * +X.p.C4 * 1e-6 * R4, 5)], ["ε_r = C_x/C₀", nf(CN * R4 / +X.p.R3 / b.C0, 3)]];
      rows.forEach(([n, v], i) => { txt(c, n, 16, 96 + i * 38, { f: F(20, 700), c: "#94a3b8" }); txt(c, v, 420, 96 + i * 38, { f: FM(24), c: "#e2e8f0", a: "right" }); });
      c.fillStyle = "#1e293b"; c.fillRect(460, 80, 600, 34); c.fillStyle = okb ? "#22c55e" : "#f59e0b"; c.fillRect(464, 84, 592 * Math.max(0.01, nl), 26); txt(c, "Тэгийн заагч (лог)", 460, 70, { f: F(15, 700), c: "#94a3b8" }); txt(c, okb ? "ТЭНЦВЭРЖСЭН" : "тэнцвэргүй", 1060, 132, { f: F(18, 800), c: okb ? "#4ade80" : "#fbbf24", a: "right" });
      const pts = [], pE = []; for (let i = 0; i <= 50; i++) { const lf = i / 10, d = diel(m, 10 ** lf, +X.p.T, +X.p.w); pts.push([lf, lg(d.tg)]); pE.push([lf, d.e1]); }
      gplot(c, 460, 150, 600, H - 156, [{ pts, c: "#f87171", w: 3 }], { dark: true, fs: 14, xl: "lg f, Гц", yl: "lg tg δ", bg: "#020617", lines: [{ x: lg(+X.p.f), n: "f", c: "#fde047" }] }); }
    else if (t === "bd") { const n = bds.length, Es = bds.map((s) => s.E);
      txt(c, `${m.n} · d = ${X.p.d} мм · T = ${X.p.T} °C · тосонд, 2 кВ/с`, 16, 56, { f: F(17, 700), c: "#94a3b8" });
      txt(c, bd ? `${nf(bd.U, 1)} кВ` : "0.0 кВ", 16, 120, { f: FM(56), c: bd && bd.run ? "#fde047" : "#64748b" });
      txt(c, `Дээж: ${n}`, 16, 180, { f: F(20, 700), c: "#e2e8f0" }); if (n) { const mE = Es.reduce((a, b) => a + b, 0) / n; txt(c, `Ē = ${nf(mE, 1)} кВ/мм, min ${nf(Math.min(...Es), 1)}, max ${nf(Math.max(...Es), 1)}`, 16, 212, { f: F(18, 700), c: "#a7f3d0" }); }
      const bw = 600 / Math.max(10, n); Es.forEach((e, i) => { const h = e / (m.Eb * 2) * (H - 90); c.fillStyle = "#60a5fa"; c.fillRect(460 + i * bw + 2, H - 30 - h, bw - 4, h); });
      txt(c, "E_бр, кВ/мм (дээж тус бүр)", 460, 56, { f: F(16, 700), c: "#94a3b8" }); }
    else if (t === "ir") { const r = ir, o = obj();
      txt(c, `${o.n} · U = ${X.p.Ut} В · T = ${X.p.T} °C · w = ${X.p.w} %`, 16, 56, { f: F(17, 700), c: "#94a3b8" });
      if (r) { const tt = Math.min(600, r.t); txt(c, `t = ${Math.floor(tt / 60)}:${String(Math.floor(tt % 60)).padStart(2, "0")}`, 16, 104, { f: FM(36), c: "#fde047" }); txt(c, `R = ${nf(r.c.Rt(Math.max(1, tt)), 2)} ГОм`, 16, 150, { f: FM(32), c: "#e2e8f0" });
        [["R15", tt >= 15 ? nf(r.c.R15, 2) + " ГОм" : "…"], ["R60", tt >= 60 ? nf(r.c.R60, 2) + " ГОм" : "…"], ["DAR", tt >= 60 ? nf(r.c.DAR, 2) : "…"], ["PI", tt >= 600 ? nf(r.c.PI, 2) : "…"]].forEach(([n, v], i) => { txt(c, n, 16, 196 + i * 34, { f: F(20, 700), c: "#94a3b8" }); txt(c, v, 420, 196 + i * 34, { f: FM(22), c: "#e2e8f0", a: "right" }); });
        const pts = []; for (let s = 2; s <= tt; s += Math.max(2, tt / 120)) pts.push([s / 60, lg(r.c.Rt(s))]);
        gplot(c, 460, 40, 600, H - 46, [{ pts, c: "#4ade80", w: 3 }], { dark: true, fs: 14, xl: "t, мин", yl: "lg R, ГОм", xr: [0, 10], bg: "#020617" }); }
      else txt(c, disT >= 0 ? "Цэнэг гаргаж байна…" : "«Хэмжилт эхлүүлэх» товчийг дар", 16, 120, { f: F(22, 700), c: "#94a3b8" }); }
    else if (t === "age") { const pts = ageRuns.map((a) => [1000 / (a.T + 273.15), lg(a.L)]);
      txt(c, `${m.n} · TI (паспорт) = ${m.TI} °C`, 16, 56, { f: F(17, 700), c: "#94a3b8" });
      if (ageT >= 0) { txt(c, `Зуух ${X.p.Tov} °C — хуучруулж байна ${nf(ageT * 100, 0)} %`, 16, 104, { f: F(22, 800), c: "#fb923c" }); c.fillStyle = "#1e293b"; c.fillRect(16, 120, 420, 20); c.fillStyle = "#f97316"; c.fillRect(16, 120, 420 * ageT, 20); }
      ageRuns.slice(-5).forEach((a, i) => txt(c, `${a.T} °C → L = ${nf(a.L, 0)} ц`, 16, 170 + i * 30, { f: F(19, 700), c: "#e2e8f0" }));
      gplot(c, 460, 40, 600, H - 46, [{ pts, c: "#fde047", w: 0, line: false, dots: 6 }], { dark: true, fs: 14, xl: "1000/T, 1/K", yl: "lg L, ц", bg: "#020617", lines: [{ y: lg(20000), n: "20 000 ц", c: "#f87171" }] }); }
    else if (t === "oil") { const b = bdvMean();
      txt(c, `Чийг ${X.p.ppm} ppm · ханалт ${nf(b.rs * 100, 0)} % · ${X.p.part ? "тоосонцортой" : "цэвэр"} · ${X.p.T} °C`, 16, 56, { f: F(17, 700), c: "#94a3b8" });
      txt(c, oil ? `${nf(oil.U, 1)} кВ` : "0.0 кВ", 16, 120, { f: FM(56), c: oil && oil.run ? "#fde047" : "#64748b" });
      if (oil) { txt(c, oil.run ? `Цохилт ${oil.vals.length + 1}/6 ${oil.wait > 0 ? "— хутгаж, хүлээж байна" : ""}` : "Дууссан", 16, 180, { f: F(20, 700), c: "#e2e8f0" });
        oil.vals.forEach((v, i) => { const h = v / 90 * (H - 90); c.fillStyle = "#facc15"; c.fillRect(470 + i * 95, H - 30 - h, 70, h); txt(c, nf(v, 1), 505 + i * 95, H - 38 - h, { f: F(16, 800), c: "#fde047", a: "center" }); });
        if (!oil.run && oil.vals.length) { const mv = oil.vals.reduce((a, b) => a + b, 0) / oil.vals.length; txt(c, `Дундаж ${nf(mv, 1)} кВ`, 16, 216, { f: F(22, 800), c: mv >= 50 ? "#4ade80" : mv >= 40 ? "#fbbf24" : "#f87171" }); } } }
  }
  const fmtF = (f) => f >= 1e6 ? nf(f / 1e6, 0) + " МГц" : f >= 1e3 ? nf(f / 1e3, 0) + " кГц" : nf(f, 0) + " Гц";

  /* ---------- графикууд ---------- */
  function setChart() {
    const t = tst(), m = mat(); X.plotClear(); X.bars(null);
    if (t === "tand") { if (fx === "f") { const p = []; for (let i = 0; i <= 60; i++) { const lf = i / 10; p.push([lf, diel(m, 10 ** lf, +X.p.T, +X.p.w).tg]); }
        X.chartCfg({ x: "lg f, Гц", y: "tg δ", type: "line", logy: true, fit: false, series: [{ n: `Онол (${X.p.T} °C)`, c: "#94a3b8" }, { n: "Хэмжсэн", c: "#e11d48" }], lines: [{ x: lg(50), n: "50 Гц", c: "#f59e0b" }], xr: [0, 6], yr: null }); X.plotSet(0, p); }
      else { const p = []; for (let T = 20; T <= 150; T += 5) p.push([T, diel(m, +X.p.f, T, +X.p.w).tg]);
        X.chartCfg({ x: "T, °C", y: "tg δ", type: "line", logy: true, fit: false, series: [{ n: `Онол (${fmtF(+X.p.f)})`, c: "#94a3b8" }, { n: "Хэмжсэн", c: "#e11d48" }], lines: [], xr: [20, 150], yr: null }); X.plotSet(0, p); } }
    else if (t === "bd") X.chartCfg({ x: "ln E (E — кВ/мм)", y: "ln(−ln(1 − F))", type: "scatter", logy: false, fit: true, series: [{ n: "Дээж (медиан зэрэглэл)", c: "#2563eb" }], lines: [{ y: 0, n: "F = 63.2 % (α)", c: "#16a34a" }], xr: null, yr: null });
    else if (t === "ir") { X.chartCfg({ x: "t, мин", y: "R, ГОм", type: "line", logy: true, fit: false, series: [{ n: "Одоогийн", c: "#16a34a" }, { n: "Өмнөх", c: "#94a3b8" }], lines: [{ x: 1, n: "R60", c: "#f59e0b" }, { x: 10, n: "R10", c: "#7c3aed" }], xr: [0, 10], yr: null });
      if (irPrev) X.plotSet(1, irPts(irPrev, 600)); }
    else if (t === "age") X.chartCfg({ x: "1000/T, 1/K", y: "L, цаг", type: "scatter", logy: true, fit: true, series: [{ n: "Хуучралын хугацаа", c: "#ea580c" }], lines: [{ y: 20000, n: "20 000 ц → TI", c: "#dc2626" }], xr: [1000 / (m.TI + 120 + 273.15), 1000 / (m.TI - 25 + 273.15)], yr: null });
    else X.chartCfg({ x: "Цохилт", y: "U_бр, кВ", series: [{ n: "" }], logy: false, fit: false, lines: [{ y: 30, n: "≤72.5 кВ: муу < 30", c: "#dc2626" }, { y: 40, n: "сайн > 40 / 72.5–170: муу < 40", c: "#f59e0b" }, { y: 50, n: "72.5–170 кВ: сайн > 50", c: "#16a34a" }], xr: null, yr: [0, 90] });
    replot();
  }
  const irPts = (c, tm) => { const p = []; for (let s = 3; s <= tm; s *= 1.08) p.push([s / 60, c.Rt(s)]); if (tm >= 3) p.push([tm / 60, c.Rt(tm)]); return p; };
  let tandPts = [];
  function replot() { const t = tst();
    if (t === "tand") X.plotSet(1, tandPts.filter((p) => p[2] === fx && p[3] === X.p.mat).map((p) => [p[0], p[1]]).sort((a, b) => a[0] - b[0]));
    else if (t === "bd") { const Es = bds.map((s) => s.E).sort((a, b) => a - b), n = Es.length; X.plotSet(0, Es.map((e, i) => [Math.log(e), Math.log(-Math.log(1 - (i + 1 - 0.3) / (n + 0.4)))])); }
    else if (t === "ir" && ir) X.plotSet(0, irPts(ir.c, Math.min(600, ir.t)));
    else if (t === "age") X.plotSet(0, ageRuns.filter((a) => a.mat === X.p.mat).map((a) => [1000 / (a.T + 273.15), a.L]));
    else if (t === "oil" && oil) X.bars(oil.vals.map((v, i) => [String(i + 1), +v.toFixed(1), v < 30 ? "#dc2626" : v < 40 ? "#f59e0b" : "#16a34a"]));
  }

  /* ---------- үйлдлүүд ---------- */
  function sweep(kind) {
    const m = mat(); fx = kind; setChart();
    if (kind === "f") { for (let lf = 1; lf <= 6; lf += 0.5) { const q = diel(m, 10 ** lf, +X.p.T, +X.p.w), tg = q.tg * (1 + R.g() * 0.02); tandPts.push([lf, tg, "f", X.p.mat]); X.row([m.n.split(" (")[0], fmtF(10 ** lf), X.p.T, X.p.w, nf(EPS0 * AEL / (+X.p.d * 1e-3) * q.e1 * 1e12, 2), nf(q.e1, 3), tg.toExponential(2)]); } }
    else { for (let T = 20; T <= 150; T += 10) { const q = diel(m, +X.p.f, T, +X.p.w), tg = q.tg * (1 + R.g() * 0.02); tandPts.push([T, tg, "T", X.p.mat]); X.row([m.n.split(" (")[0], fmtF(+X.p.f), T, X.p.w, nf(EPS0 * AEL / (+X.p.d * 1e-3) * q.e1 * 1e12, 2), nf(q.e1, 3), tg.toExponential(2)]); } }
    replot(); X.step(2); dirty = true;
    const pk = kind === "f" ? null : (() => { let b = 20, v = 0; for (let T = 20; T <= 150; T += 1) { const g = diel(m, +X.p.f, T, +X.p.w).tg; if (g > v) { v = g; b = T; } } return [b, v]; })();
    X.note(kind === "f" ? `Давтамжийн шинж: релаксацын f_max ≈ ${fmtF(1 / (TAU * diel(m, 50, +X.p.T, +X.p.w).tau))}` : `Температурын шинж: ${pk[0] >= 150 ? "tg δ T-ээр өсөлттэй (дамжуулалт)" : `tg δ-ийн оргил ≈ ${pk[0]} °C`}`);
  }
  function bdStart(quiet) {
    const m = mat(), d = +X.p.d, Eb = EbT(m, d, +X.p.T), u = R(), E = Eb * Math.pow(-Math.log(1 - Math.min(0.999, u)), 1 / m.beta);
    if (quiet) { bds.push({ E, U: E * d }); X.row([`Дээж ${bds.length}`, X.p.mat, d, X.p.T, nf(E * d, 1), nf(E, 2), "цохилт"]); return; }
    bd = { U: 0, Ub: E * d, E, run: true };
  }
  function weibull() {
    const n = bds.length; if (n < 5) { X.note(`Вейбуллын шинжилгээнд ≥ 5 дээж хэрэгтэй (одоо ${n})`, true); return; }
    const Es = bds.map((s) => s.E).sort((a, b) => a - b), P = Es.map((e, i) => [Math.log(e), Math.log(-Math.log(1 - (i + 1 - 0.3) / (n + 0.4)))]), f = lfit(P); if (!f) return;
    const beta = f.a, alpha = Math.exp(-f.b / beta), B10 = alpha * Math.pow(-Math.log(0.9), 1 / beta), B1 = alpha * Math.pow(-Math.log(0.99), 1 / beta), m = mat();
    X.row(["Вейбулл", `n = ${n}`, X.p.d, X.p.T, nf(alpha * +X.p.d, 1), nf(alpha, 2), `β = ${nf(beta, 1)}, R² = ${nf(f.r2, 3)}`]); X.step(4);
    X.result(`<b>Вейбуллын шинжилгээ (${m.n}, d = ${X.p.d} мм, n = ${n}):</b> масштаб α = <b>${nf(alpha, 1)} кВ/мм</b> (63.2 % цохилтын магадлал), хэлбэр β = <b>${nf(beta, 1)}</b> (бодит ${m.beta}), R² = ${nf(f.r2, 3)}. ` +
      `E₁₀ = ${nf(B10, 1)}, E₁ = ${nf(B1, 1)} кВ/мм — зураг төсөлд E₁ ба аюулгүйн коэффициентийг ашиглана. Зузаан ихсэхэд E ∝ d<sup>−0.3</sup> (эзлэхүүний нөлөө: гэмтэлтэй цэг олдох магадлал өснө).`);
  }
  function irStart() { if (disT >= 0) { X.note("Цэнэг гаргаж дуусаагүй байна", true); return; } if (ir && ir.t < 600) { X.note("Хэмжилт явагдаж байна"); return; }
    if (ir && !ir.dis) { X.note("Өмнөх хэмжилтийн дараа объектын цэнэгийг гаргаагүй! (шингээлтийн цэнэг, аюултай)", true); }
    const o = obj(), rec = o.Un >= 12 ? [5000, 10000] : o.Un > 5 ? [2500, 5000] : o.Un > 2.5 ? [1000, 2500] : [500, 1000];
    if (+X.p.Ut < rec[0]) X.note(`IEEE 43: ${o.Un} кВ ороомогт ${rec[0]}–${rec[1]} В хэрэглэнэ`, true);
    irPrev = ir ? ir.c : irPrev; ir = { t: 0, c: irCurve(+X.p.Ut, +X.p.T, +X.p.w), dis: false }; setChart(); X.step(5); }
  function irDone() {
    const r = ir.c, [cl, cc] = piCls(r.PI), o = r.o; ir.done = true;
    X.row([o.n.split(" (")[0], `${r.Ut} В, ${r.T} °C`, `w = ${r.w} %`, nf(r.R15, 2), nf(r.R60, 2), nf(r.R600, 2), `DAR ${nf(r.DAR, 2)}, PI ${nf(r.PI, 2)} — ${cl}`]);
    X.result(`<b>Тусгаарлагын эсэргүүцэл (${o.n}):</b> R15 = ${nf(r.R15, 2)}, R60 = ${nf(r.R60, 2)}, R10мин = ${nf(r.R600, 2)} ГОм; <b>DAR = ${nf(r.DAR, 2)}</b> (${darCls(r.DAR)}), <b style="color:${cc}">PI = ${nf(r.PI, 2)} — ${cl}</b> (IEEE 43: &lt;1 аюултай, 1–2 эргэлзээтэй, 2–4 сайн, &gt;4 маш сайн). ` +
      `40 °C-д засварласан R60 = ${nf(r.R40, 0)} МОм (K_T = ${nf(r.K40, 3)}) ${r.R40 >= o.Rmin ? "≥" : "&lt;"} R_min = ${o.Rmin} МОм. Хуримтлагдсан энерги ½CU² = ${nf(r.E, 1)} Ж — дор хаяж ${nf(4 * 10, 0)} мин газардуулж цэнэгийг гаргана.`);
    X.step(6);
  }
  function ageRun(T, quiet) {
    const m = mat(), L = life(m, T) * Math.exp(R.g() * 0.15);
    ageRuns.push({ T, L, mat: X.p.mat }); X.row(["Хуучрал", m.n.split(" (")[0], `${T} °C`, nf(1000 / (T + 273.15), 3), nf(L, 0), nf(Math.log10(L), 3), L > 50000 ? "⚠ удаан (T-г өсгө)" : "E_бр → 50 %"]);
    if (!quiet) { replot(); dirty = true; }
  }
  function arrh() {
    const runs = ageRuns.filter((a) => a.mat === X.p.mat), Ts = new Set(runs.map((a) => a.T)); if (Ts.size < 3) { X.note(`Аррениусын шинжилгээнд ≥ 3 өөр температур хэрэгтэй (одоо ${Ts.size})`, true); return; }
    const f = lfit(runs.map((a) => [1 / (a.T + 273.15), Math.log(a.L)])); if (!f) return; const B = f.a, TI = B / (Math.log(20000) - f.b) - 273.15, Ea = B * KB, hic = (TI + 273.15) ** 2 * Math.LN2 / B, m = mat();
    X.row(["Аррениус", m.n.split(" (")[0], `TI = ${nf(TI, 0)} °C`, "—", "—", nf(f.r2, 4), `B = ${nf(B, 0)} K, E_a = ${nf(Ea, 2)} эВ, HIC = ${nf(hic, 1)} K`]); X.step(7);
    X.result(`<b>Дулааны тэсвэрийн график (IEC 60216):</b> ln L = ${nf(f.b, 2)} + ${nf(B, 0)}/T (R² = ${nf(f.r2, 4)}) → <b>TI = ${nf(TI, 0)} °C</b> (паспорт ${m.TI} °C), идэвхжлийн энерги E_a = ${nf(Ea, 2)} эВ. ` +
      `Хоёр дахин богиносох интервал HIC = ${nf(hic, 1)} K (Монтсингерийн «8–10 градусын дүрэм»; трансформаторын цаасанд IEC 60076-7: 6 K). Ажлын T = TI − 10 °C-д тооцоот наслалт ≈ ${nf(20000 * Math.exp(B * (1 / (TI + 263.15) - 1 / (TI + 273.15))) / 8760, 1)} жил.`);
  }
  function oilStart(quiet) { const b = bdvMean(); oil = { U: 0, vals: [], run: true, wait: quiet ? 0 : 1.2, b, tgt: b.m * (1 + R.g() * b.cv) };
    if (quiet) { while (oil.vals.length < 6) oil.vals.push(Math.max(5, b.m * (1 + R.g() * b.cv))); oil.run = false; oilDone(); } }
  function oilDone() {
    const v = oil.vals, mv = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - mv) ** 2, 0) / (v.length - 1)), cv = sd / mv, b = oil.b;
    oilRuns.push(mv); X.row(["Тос BDV", `${X.p.ppm} ppm (${nf(b.rs * 100, 0)} %)`, X.p.part ? "тоосонцортой" : "цэвэр", X.p.T, nf(mv, 1), nf(cv * 100, 1) + " %", mv >= 50 ? "сайн (бүх анги)" : mv >= 40 ? "≤72.5 кВ: сайн; 72.5–170: дунд" : mv >= 30 ? "≤72.5 кВ: дунд" : "МУУ — хатаах/шүүх"]); X.step(8);
    X.result(`<b>BDV (IEC 60156):</b> ${v.map((x) => nf(x, 1)).join(", ")} кВ → дундаж <b>${nf(mv, 1)} кВ</b>, вариацын коэффициент ${nf(cv * 100, 1)} %${cv > 0.2 ? " (их — тоосонцор, чийг; дахин турших)" : ""}. ` +
      `Усны харьцангуй ханалт ${nf(b.rs * 100, 0)} % (W_s(${X.p.T} °C) = ${nf(Ws(clamp(+X.p.T, 20, 90)), 0)} ppm). IEC 60422: ≤72.5 кВ — сайн &gt; 40, муу &lt; 30; 72.5–170 кВ — сайн &gt; 50, муу &lt; 40 кВ.`);
    replot(); dirty = true;
  }

  const I = {
    title: "Цахилгаан тусгаарлагч материал: ε_r, tg δ (Шерингийн гүүр), цохилтын бат бэх (Вейбулл), тусгаарлагын эсэргүүцэл (DAR, PI), дулааны хуучрал, тосны BDV",
    goal: "Хатуу ба шингэн тусгаарлагчийн үндсэн шинжийг стандартын аргаар тодорхойлох: <b>Шерингийн гүүр</b>ээр C_x, ε_r, tg δ-г хэмжиж <b>давтамж, температур, чийгийн</b> хамаарлыг (Дебайн релаксац, дамжуулалт) судлах; IEC 60243-аар <b>цохилтын бат бэх</b>, олон дээжийн <b>Вейбуллын</b> статистик; " +
      "мегаомметрээр <b>R15, R60, DAR, PI</b> (IEEE 43), температурын засвар, цэнэг гаргах; <b>Аррениусын</b> хуучралын туршилтаар температурын индекс (IEC 60216); трансформаторын <b>тосны BDV</b> (IEC 60156, 60422) ба чийгийн нөлөө.",
    kit: ["Шерингийн гүүр (R₄ = 1000/π Ом, декад R₃, C₄), эталон конденсатор C_N = 100 пФ, ИОМ 2 кВ", "Хамгаалалтын цагирагтай электродын үүр Ø 50 мм (IEC 62631-2-1)", "Цохилтын туршилтын төхөөрөмж ИОМ-100, тосон ванн, Ø 25/75 мм цилиндр электрод (IEC 60243-1)",
      "Тоон мегаомметр 5 кВ (MIT), туршилтын объектууд: хөдөлгүүр, кабель, трансформатор", "Хуучруулах зуух 300 °C хүртэл (IEC 60216)", "Тосны BDV аппарат 0–80 кВ, VDE электрод, 2.5 мм завсар; Карл Фишерийн чийг тодорхойлогч"],
    theory: "<p><b>Диэлектрик:</b> ε* = ε' − jε'' ; tg δ = ε''/ε'. Дебай: ε' = ε<sub>∞</sub> + Δε/(1 + ω²τ²), ε'' = Δε·ωτ/(1 + ω²τ²) + σ/(ωε₀). τ = τ₀·e<sup>E<sub>a</sub>/kT</sup> (T өсөхөд τ буурч оргил өндөр давтамж руу шилжинэ), σ = σ₀·e<sup>−E<sub>σ</sub>/kT</sup> — бага давтамж, өндөр T-д tg δ огцом өснө; чийг σ, ε-г өсгөнө.</p>" +
      "<p><b>Шерингийн гүүр:</b> тэнцвэрт C<sub>x</sub> = C<sub>N</sub>·R₄/R₃, tg δ = ωC₄R₄ (R₄ = 1000/π Ом бол 50 Гц-д tg δ = 0.1·C₄[мкФ]); ε<sub>r</sub> = C<sub>x</sub>·d/(ε₀A).</p>" +
      "<p><b>Цохилтын бат бэх:</b> E = U<sub>бр</sub>/d; F(E) = 1 − exp[−(E/α)<sup>β</sup>] (Вейбулл), медиан зэрэглэл F<sub>i</sub> = (i − 0.3)/(n + 0.4): ln(−ln(1 − F)) = β·ln E − β·ln α. Зузаан ба температур ихсэхэд E буурна.</p>" +
      "<p><b>Тусгаарлагын эсэргүүцэл:</b> i(t) = i<sub>C</sub> + i<sub>шингээлт</sub> + i<sub>алдагдал</sub>; DAR = R60/R15, PI = R10мин/R1мин (IEEE 43: PI ≥ 2 B ба түүнээс дээш ангид). R<sub>40</sub> = K<sub>T</sub>·R<sub>T</sub>, K<sub>T</sub> = 0.5<sup>(40−T)/10</sup>.</p>" +
      "<p><b>Хуучрал:</b> L = A·e<sup>B/T</sup> (Аррениус), TI — 20 000 цагийн наслалтын температур; HIC = T²·ln2/B ≈ 6–10 K (Монтсингер). <b>Тос:</b> харьцангуй ханалт RS = W/W<sub>s</sub>(T), lg W<sub>s</sub> = 7.0895 − 1567/T; RS өсөхөд BDV огцом буурна.</p>",
    safety: "Туршилтын үүр, тосон ванн, BDV аппаратын тагийг блоклолтой хаана; цохилт бүрийн дараа электродыг газардуулна. Мегаомметрийн хэмжилтийн дараа объектыг <b>туршилтын хугацаанаас 4 дахин урт</b> газардуулж шингээлтийн цэнэгийг гаргана (кабель, хөдөлгүүр аюултай цэнэг хадгална). Халуун зуух (≤ 300 °C) — хамгаалалтын бээлий; трансформаторын тос — гал, арьс.",
    steps: ["Дээжийн зузаан, электродын талбайгаар C₀-г тооцож Шерингийн гүүрийг тэнцвэржүүлж C_x, tg δ, ε_r-г уншина", "Чийгтэй ба хуурай дээжийн tg δ-г харьцуулна", "Давтамж ба температурын шинжийг сканнердаж релаксацын оргилыг олно",
      "Дээжүүдийг 2 кВ/с-ээр цохилт хүртэл туршина", "≥ 10 дээжээр Вейбуллын α, β, E₁-ийг тодорхойлно", "Мегаомметрээр 10 мин хэмжилт хийнэ", "R15, R60, DAR, PI-г IEEE 43-аар үнэлж, цэнэгийг гаргана",
      "≥ 3 температурт хуучруулж Аррениусын графикаар TI-г олно", "Тосны BDV-г 6 цохилтоор хэмжиж IEC 60422-оор үнэлнэ"],
    params: [
      { k: "test", n: "Туршилт", opts: Object.entries(TEST).map(([k, v]) => [k, v.n]), v: "tand" },
      { k: "mat", n: "Материал", opts: Object.entries(MAT).map(([k, v]) => [k, v.n]), v: "pvc" },
      { k: "d", n: "Дээжийн зузаан d", u: "мм", min: 0.5, max: 5, step: 0.1, v: 2 },
      { k: "f", n: "Давтамж f", opts: [[20, "20 Гц"], [50, "50 Гц"], [100, "100 Гц"], [1000, "1 кГц"], [1e4, "10 кГц"], [1e5, "100 кГц"], [1e6, "1 МГц"]], v: 50 },
      { k: "T", n: "Температур T", u: "°C", min: 20, max: 150, step: 5, v: 20 },
      { k: "w", n: "Чийгшил w", u: "%", min: 0, max: 4, step: 0.1, v: 0 },
      { k: "R3", n: "Гүүрийн R₃", u: "Ом", min: 20, max: 5000, step: 0.1, v: 500 },
      { k: "C4", n: "Гүүрийн C₄", u: "мкФ", min: 0, max: 2, step: 0.0005, v: 0.1 },
      { k: "obj", n: "Мегаомметрийн объект", opts: Object.entries(OBJ).map(([k, v]) => [k, v.n]), v: "motor" },
      { k: "Ut", n: "Туршилтын хүчдэл", opts: [[500, "500 В"], [1000, "1000 В"], [2500, "2500 В"], [5000, "5000 В"]], v: 2500 },
      { k: "Tov", n: "Зуухны температур", u: "°C", min: 80, max: 300, step: 5, v: 120 },
      { k: "ppm", n: "Тосны чийг", u: "ppm", min: 2, max: 60, step: 1, v: 12 },
      { k: "part", n: "Тоосонцор, эслэг (бохирдол)", bool: true, v: false },
    ],
    actions: [{ k: "run", n: "Тэнцвэржүүлэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "a1", n: "f-шинж", icon: "eye" }, { k: "a2", n: "T-шинж", icon: "fire" }, { k: "a3", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "lg f, Гц", y: "tg δ", type: "line", series: [{ n: "Онол" }, { n: "Хэмжсэн" }] },
    cols: ["Дээж / объект", "Нөхцөл 1", "Нөхцөл 2", "Нөхцөл 3", "Утга 1", "Утга 2", "Үнэлгээ"],
    view: { pos: [0, 7.8, 14.2], target: [0, 2.0, -1.0] },
    reset() { bd = null; bds = []; ir = null; irPrev = null; disT = -1; ageRuns = []; ageT = -1; oil = null; oilRuns = []; tandPts = []; fx = "f"; busy = 0; X.result(null); I.onParam("test"); },
    onParam(k) {
      const t = tst();
      if (k === "test") { showParams(X, TEST[t].k, `<p style="margin:0;font-size:13px;color:#475569">💡 ${TEST[t].h}</p>`); mon.g.position.x = clamp(TEST[t].at[0], -4.9, 4.9); lb.pos[0] = mon.g.position.x; X.look([clamp(TEST[t].at[0], -5.4, 5.4), 1.9, -1.3], 11.5);
        const L = { tand: ["Тэнцвэржүүлэх", "f-шинж", "T-шинж"], bd: ["Дээж турших", "Вейбулл", "10 дээж (цуврал)"], ir: ["Хэмжилт эхлүүлэх", "Цэнэг гаргах", "Чийгтэй/хуурай"], age: ["Зууханд хуучруулах", "Аррениус → TI", "3 температур (цуврал)"], oil: ["BDV туршилт (6)", "Тос хатаах, шүүх", "Шинэ тос"] }[t];
        X.act("run", { n: L[0] }); X.act("a1", { n: L[1] }); X.act("a2", { n: L[2] }); }
      if (["mat", "d", "f", "T", "w"].includes(k) && t === "tand") lastBal = null;
      if (k === "obj" && ir && !ir.dis) X.note("Объектыг солихоос өмнө цэнэгийг гаргана!", true);
      show(); setChart(); dirty = true;
    },
    onAction(k) {
      const t = tst(), m = mat();
      if (k === "a3") return summary();
      if (t === "tand") {
        if (k === "run") { const b = bridge(); X.setParam("R3", clamp(Math.round(b.R3b * 10) / 10, 20, 5000)); X.setParam("C4", clamp(Math.round(b.C4b / 0.0005) * 0.0005, 0, 2)); lastBal = bridge(); X.step(0); X.note(`Тэнцвэр: R₃ = ${nf(+X.p.R3, 1)} Ом, C₄ = ${nf(+X.p.C4, 4)} мкФ, детектор ${nf(lastBal.Vd * 1e6, 1)} мкВ`); }
        else if (k === "rec") { const b = bridge(), lcr = b.f > 1000; if (!lcr && b.Vd > 5e-5) { X.note(`Гүүр тэнцвэржээгүй (детектор ${nf(b.Vd * 1e6, 1)} мкВ) — R₃, C₄-г тааруул эсвэл «Тэнцвэржүүлэх»`, true); return; }
          if (lcr) X.note("f > 1 кГц: Шерингийн гүүрийн оронд LCR-метр / диэлектрик спектрометрээр шууд уншив");
          const Cx = lcr ? b.Cs : CN * R4 / +X.p.R3, tg = lcr ? b.q.tg * (1 + R.g() * 0.01) : TAU * b.f * +X.p.C4 * 1e-6 * R4; X.row([m.n.split(" (")[0], fmtF(b.f), X.p.T, X.p.w, nf(Cx * 1e12, 2), nf(Cx / b.C0, 3), tg.toExponential(2)]);
          tandPts.push([fx === "f" ? lg(b.f) : +X.p.T, tg, fx, X.p.mat]); replot(); X.step(0); if (+X.p.w >= 1) X.step(1); }
        else sweep(k === "a1" ? "f" : "T");
      }
      else if (t === "bd") { if (k === "run") { if (bd && bd.run) return; bdStart(); X.step(3); } else if (k === "a1") weibull(); else if (k === "a2") { for (let i = 0; i < 10; i++) bdStart(true); replot(); X.step(3); dirty = true; } else if (k === "rec" && bds.length) X.note(`${bds.length} дээж бүртгэгдсэн`); }
      else if (t === "ir") { if (k === "run") irStart(); else if (k === "a1") { if (!ir) { X.note("Хэмжилт хийгдээгүй"); return; } disT = 0; ir.dis = true; X.note(`Газардуулж байна: τ = R_d·C, Q = ${nf(ir.c.Q * 1e6, 0)} мкКл`); }
        else if (k === "a2") { [0, 2.5].forEach((w) => { const c = irCurve(+X.p.Ut, +X.p.T, w), [cl] = piCls(c.PI); X.row([c.o.n.split(" (")[0], `${c.Ut} В, ${c.T} °C`, `w = ${w} %`, nf(c.R15, 2), nf(c.R60, 2), nf(c.R600, 2), `DAR ${nf(c.DAR, 2)}, PI ${nf(c.PI, 2)} — ${cl}`]); }); X.step(6); }
        else if (k === "rec" && ir) X.row([ir.c.o.n.split(" (")[0], `${ir.c.Ut} В`, `t = ${nf(Math.min(600, ir.t), 0)} с`, "—", "—", nf(ir.c.Rt(Math.max(1, Math.min(600, ir.t))), 2), "гараар уншсан"]); }
      else if (t === "age") { if (k === "run") { if (ageT >= 0) return; ageT = 0; } else if (k === "a1") arrh(); else if (k === "a2") { [30, 45, 60].forEach((dT) => ageRun(Math.min(300, m.TI + dT), true)); replot(); arrh(); dirty = true; } }
      else if (t === "oil") { if (k === "run") { if (oil && oil.run) return; oilStart(); } else if (k === "a1") { X.setParam("ppm", 5); X.setParam("part", false); show(); X.note("Вакуум хатаах, шүүх: 5 ppm, тоосонцоргүй"); dirty = true; }
        else if (k === "a2") { X.setParam("ppm", 8); X.setParam("part", false); show(); X.note("Шинэ тос (IEC 60296): ≤ 10 ppm"); dirty = true; } else if (k === "rec" && oil && !oil.run) oilDone(); }
    },
    tick(dt, t) {
      const ty = tst(); busy = 0;
      if (ty === "tand") { const b = bridge(); nullM.set(clamp(lg(1 + b.Vd * 1e6) / 4, 0, 1)); if (gM(dt)) { dR3.rotation.z = +X.p.R3 / 800; dC4.rotation.z = +X.p.C4 * 3; } }
      if (bd && bd.run) { busy = 1; bd.U += 2 * 6 * dt; if (bd.U >= bd.Ub) { bd.run = false; bd.U = bd.Ub; bds.push({ E: bd.E, U: bd.Ub }); bArc.fire([-2.4, 0.46, -1.2], [-2.4, 0.42, -1.2], 0.06); bd.arc = 0.35; X.row([`Дээж ${bds.length}`, X.p.mat, X.p.d, X.p.T, nf(bd.Ub, 1), nf(bd.E, 2), "цохилт"]); replot(); } dirty = true; }
      if (bd && bd.arc > 0) { bd.arc -= dt; bArc.set(bd.arc > 0); }
      if (ir && ir.t < 600 && !ir.dis) { busy = 1; ir.t = Math.min(600, ir.t + dt * 30); if (ir.t >= 600) irDone(); if (gI(dt)) { replot(); dirty = true; } }
      if (disT >= 0) { disT += dt; if (disT > 2) { disT = -1; X.note("Цэнэг гарав — объект аюулгүй"); dirty = true; } }
      dis.rotation.z = disT >= 0 ? 0.9 : 0.5;
      if (ageT >= 0) { busy = 1; ageT += dt / 3; winM.emissiveIntensity = 1.2 + 0.2 * Math.sin(t * 6); if (ageT >= 1) { ageT = -1; ageRun(+X.p.Tov); X.step(7); } dirty = true; } else winM.emissiveIntensity = ty === "age" ? 0.3 : 0;
      if (oil && oil.run) { busy = 1; if (oil.wait > 0) { oil.wait -= dt; bub.set(0.6); } else { bub.set(0.05); oil.U += 2 * 20 * dt; if (oil.U >= oil.tgt) { oil.vals.push(oil.tgt); oil.U = 0; oArc.fire([6.71, 1.18, -1.2], [6.89, 1.18, -1.2], 0.04); oil.arc = 0.3; oil.wait = 0.8;
            if (oil.vals.length >= 6) { oil.run = false; oilDone(); } else oil.tgt = oil.b.m * (1 + R.g() * oil.b.cv); replot(); } } dirty = true; } else bub.set(0);
      if (oil && oil.arc > 0) { oil.arc -= dt; oArc.set(oil.arc > 0); }
      setLS(lb, ty === "tand" ? `C_x ≈ ${nf(bridge().Cp * 1e12, 1)} пФ` : ty === "ir" && ir ? `R = ${nf(ir.c.Rt(Math.max(1, Math.min(600, ir.t))), 2)} ГОм` : "");
      if (dirty && gS(dt)) { dirty = false; mon.scr.set(drawMon);
        if (gS2(dt)) { hvs.scr.set([bd ? nf(bd.U, 1) + " кВ" : "0.0 кВ"]); meg.scr.set(ir ? [`${nf(ir.c.Rt(Math.max(1, Math.min(600, ir.t))), 2)} GΩ`, `${ir.c.Ut} V`] : ["MΩ", `${X.p.Ut} V`]); ovS.scr.set([`${ageT >= 0 ? X.p.Tov : 25} °C`]); } }
    },
    read() {
      const t = tst(), m = mat(), out = [];
      if (t === "tand") { const b = bridge(); out.push(["Материал", m.n], ["C₀ = ε₀A/d", nf(b.C0 * 1e12, 2), "пФ"], ["ε' / ε''", `${nf(b.q.e1, 3)} / ${nf(b.q.e2, 4)}`], ["tg δ (бодит)", b.q.tg.toExponential(3)], ["C_x (тэнцвэрт R₃)", `${nf(b.Cs * 1e12, 2)} пФ (R₃ = ${nf(b.R3b, 1)} Ом)`], ["C₄ (тэнцвэрт)", nf(b.C4b, 4), "мкФ"],
        ["Детекторын хүчдэл", nf(b.Vd * 1e3, 2), "мВ"], ["τ (релаксац)", b.q.tau.toExponential(2), "с"], ["σ", b.q.sig.toExponential(2), "См/м"], ["Алдагдал P = U²ωC tg δ", nf(UB * UB * TAU * b.f * b.Cp * b.q.tg * 1e3, 3), "мВт"]); }
      else if (t === "bd") { const n = bds.length, Es = bds.map((s) => s.E); out.push(["Материал", m.n], ["Хүлээгдэх α (d, T)", nf(EbT(m, +X.p.d, +X.p.T), 1), "кВ/мм"], ["Хүлээгдэх U_бр", nf(EbT(m, +X.p.d, +X.p.T) * +X.p.d, 1), "кВ"], ["U (одоо)", bd ? nf(bd.U, 1) : "0", "кВ"], ["Дээжийн тоо", n], ["Вейбуллын β (материал)", m.beta]);
        if (n) out.push(["Ē / s", `${nf(Es.reduce((a, b) => a + b, 0) / n, 2)} / ${nf(Math.sqrt(Es.reduce((a, b) => a + (b - Es.reduce((x, y) => x + y, 0) / n) ** 2, 0) / Math.max(1, n - 1)), 2)} кВ/мм`]); }
      else if (t === "ir") { const c = ir ? ir.c : irCurve(+X.p.Ut, +X.p.T, +X.p.w); out.push(["Объект", c.o.n], ["C / Q / ½CU²", `${nf(c.o.C * 1e6, 3)} мкФ / ${nf(c.Q * 1e6, 0)} мкКл / ${nf(c.E, 1)} Ж`], ["t", ir ? nf(Math.min(600, ir.t), 0) + " с" : "—"], ["R15 / R60 / R10", `${nf(c.R15, 2)} / ${nf(c.R60, 2)} / ${nf(c.R600, 2)} ГОм`],
        ["DAR / PI", `${nf(c.DAR, 2)} (${darCls(c.DAR)}) / ${nf(c.PI, 2)} (${piCls(c.PI)[0]})`], ["R60 → 40 °C", `${nf(c.R40, 0)} МОм (K_T = ${nf(c.K40, 3)})`], ["R_min (IEEE 43)", c.o.Rmin, "МОм"], ["Цэнэг", ir ? (ir.dis ? (disT >= 0 ? "гаргаж байна" : "гаргасан ✓") : "⚠ гаргаагүй") : "—"]); }
      else if (t === "age") { const T = +X.p.Tov; out.push(["Материал / TI", `${m.n} / ${m.TI} °C`], ["B (Аррениус)", nf(m.B, 0), "K"], ["Хүлээгдэх L(T_зуух)", nf(life(m, T), 0), "ц"], ["HIC = T²ln2/B", nf((m.TI + 273.15) ** 2 * Math.LN2 / m.B, 1), "K"], ["Харьцангуй хуучрал V (T_зуух)", nf(20000 / life(m, T), 2)], ["Хэмжсэн цэг", ageRuns.filter((a) => a.mat === X.p.mat).length]); }
      else { const b = bdvMean(); out.push(["Ханалтын чийг W_s", nf(Ws(clamp(+X.p.T, 20, 90)), 1), "ppm"], ["Харьцангуй ханалт", nf(b.rs * 100, 1), "%"], ["Хүлээгдэх BDV", nf(b.m, 1), "кВ"], ["U (одоо)", oil ? nf(oil.U, 1) : "0", "кВ"], ["Цохилтууд", oil ? oil.vals.map((v) => nf(v, 1)).join(", ") || "—" : "—"], ["IEC 60422 (≤72.5 / 72.5–170 кВ)", b.m >= 50 ? "сайн / сайн" : b.m >= 40 ? "сайн / дунд" : b.m >= 30 ? "дунд / муу" : "муу / муу"]); }
      return out;
    },
    busy: () => busy > 0,
    snap: () => ({ bds: bds.map((s) => +s.E.toFixed(3)), ageRuns: ageRuns.map((a) => [a.T, Math.round(a.L), a.mat]), fx }),
    load(s) { if (!s) return; bds = (s.bds || []).map((E) => ({ E, U: E * +X.p.d })); ageRuns = (s.ageRuns || []).map(([T, L, mt]) => ({ T, L, mat: mt })); fx = s.fx || "f"; show(); setChart(); I.onParam("test"); dirty = true; },
  };
  const gM = gate(10), gI = gate(4), gS = gate(8), gS2 = gate(3);
  function summary() {
    const t = tst(), m = mat();
    if (t === "tand") { const q = diel(m, 50, 20, 0), q2 = diel(m, 50, 90, +X.p.w); X.result(`<b>${m.n}:</b> 50 Гц, 20 °C-д ε_r = ${nf(q.e1, 2)}, tg δ = ${q.tg.toExponential(2)}; 90 °C, w = ${X.p.w} %-д tg δ = ${q2.tg.toExponential(2)} (${nf(q2.tg / q.tg, 1)} дахин). ` +
      `${m.de > 0.3 ? "Туйлт материал — дипольт релаксац (Дебай), tg δ давтамж, температураас хүчтэй хамаарна." : "Туйлгүй материал — tg δ маш бага, давтамжаас бараг хамааралгүй (ӨХ кабель, ӨД-д тохиромжтой)."} Чийг ба температур дамжуулалтын алдагдлыг өсгөж дулааны цохилтод хүргэнэ.`); }
    else if (t === "bd") weibull(); else if (t === "ir") { if (ir && ir.done) irDone(); else X.note("10 минутын хэмжилтийг дуусга", true); } else if (t === "age") arrh(); else if (oil && !oil.run && oil.vals.length) oilDone(); else X.note("Эхлээд BDV туршилт хий", true);
  }
  return I;
};

/* ======================= diag — тоног төхөөрөмжийн туршилт, оношилгоо ======================= */
ME.diag = (X) => {
  // гэмтлийн хувилбар: g — хий (ppm: H₂, CH₄, C₂H₆, C₂H₄, C₂H₂, CO, CO₂), pd — PDIV (×U_r/√3), q — PD хэмжээ (пК), pat — PRPD хээ, wr — ороомгийн R-ийн гажилт, fra — SFRA өөрчлөлт
  const CASES = {
    ok: { n: "Хэвийн", g: [20, 10, 8, 5, 0.3, 250, 2500], pd: 9, wr: null, fra: null, at: null },
    pd: { n: "Хэсэгчилсэн разряд (цаасны хөндий, хий)", g: [700, 60, 9, 0.8, 0.2, 320, 2800], pd: 0.9, q: 420, pat: "void", wr: null, fra: null, at: [-0.5, 1.7, 0] },
    t1: { n: "Дулааны гэмтэл T1 < 300 °C (цаас халсан)", g: [60, 180, 220, 40, 0.5, 1200, 3000], pd: 9, wr: null, fra: null, at: [0.6, 1.1, 0] },
    t2: { n: "Дулааны гэмтэл T2 300–700 °C (салаа сэлгэгчийн контакт)", g: [80, 200, 60, 150, 2, 300, 3000], pd: 9, wr: { ph: 1, taps: [3, 4, 5], k: 0.06 }, fra: null, at: [-1.0, 2.3, 0.3] },
    t3: { n: "Дулааны гэмтэл T3 > 700 °C (хүрээний эргэх гүйдэл)", g: [150, 300, 70, 800, 8, 350, 3200], pd: 9, wr: null, fra: { lm: 0.92 }, at: [0, 2.1, 0] },
    d1: { n: "Бага энергийн разряд D1 (хөвөгч потенциал, очлол)", g: [300, 40, 5, 20, 120, 300, 2700], pd: 0.8, q: 2600, pat: "float", wr: null, fra: null, at: [0.8, 2.0, -0.2] },
    d2: { n: "Их энергийн нум D2 (ороомгийн эргэлтийн БЗ)", g: [600, 150, 20, 250, 330, 500, 3200], pd: 9, wr: { ph: 2, taps: "all", k: -0.015 }, fra: { ph: 2, lm: 0.05 }, at: [1.0, 1.0, 0] },
    def: { n: "Ороомгийн хэв гажилт (БЗ-ны гүйдлийн дараа)", g: [35, 15, 10, 8, 0.5, 320, 3000], pd: 9, wr: null, fra: { ph: 0, def: true }, at: [-1.0, 1.0, 0] },
  };
  const GN = ["H₂", "CH₄", "C₂H₆", "C₂H₄", "C₂H₂", "CO", "CO₂"], LIM = [100, 120, 65, 50, 1, 350, 2500], RT = [0.9, 1.6, 3.4, 2.6, 4.1, 1.2, 5.2];
  const TEST = { dga: { n: "Тосон дахь ууссан хий (DGA)", k: ["test", "case", "verdict"], h: "Доод хавхлагаас тосны дээж авч хийн хроматографаар шинжилнэ → Дювалийн гурвалжин, IEC 60599 харьцаа, TDCG." },
    pd: { n: "Хэсэгчилсэн разряд (IEC 60270)", k: ["test", "case", "noise", "verdict"], h: "Эхлээд 100 пК калибровк хийнэ. Хүчдэлийг 0.5–1.5·U_r/√3 шатлан өсгөж PDIV, PDEV, q-г хэмжиж PRPD хээгээр төрлийг ялгана." },
    wr: { n: "Ороомгийн тогтмол гүйдлийн эсэргүүцэл", k: ["test", "case", "Tw", "verdict"], h: "10 А тогтмол гүйдлээр фаз бүр, салаа бүрт хэмжиж 75 °C-д шилжүүлнэ; фазын тэнцвэргүй байдал ≤ 2 %." },
    sfra: { n: "SFRA — давтамжийн хариу (IEC 60076-18)", k: ["test", "case", "ph", "verdict"], h: "20 Гц – 2 МГц нээлттэй хэлхээний хариуг үйлдвэрийн хурууны хээтэй (эсвэл A–C фазтай) харьцуулна; DL/T 911 R_LF, R_MF, R_HF." } };
  const UR = 110 / SQ3, R20 = [0.412, 0.409, 0.414], PHN = ["A", "B", "C"], R = rng(9907);
  let hid = "pd", dga = null, smpT = -1, gcT = -1, cal = false, pdRun = -1, pdU = 0, pdPts = [], prpd = [], wr = null, wrT = -1, demag = true, fra = null, fraT = -1, revealed = false, dirty = true, res = { dga: null, pd: null, wr: null, sfra: null };
  const cs = () => CASES[X.p.case === "rnd" ? hid : X.p.case] || CASES.ok, tst = () => X.p.test;

  /* ---------- DGA ---------- */
  // бүх түлхүүр хий IEEE-ийн 1-р нөхцөлийн хязгаараас бага бол гурвалжинг хэрэглэхгүй (N — хэвийн)
  function duval(g) { const s = g[1] + g[3] + g[4] || 1, a = g[1] / s * 100, b = g[3] / s * 100, c = g[4] / s * 100;
    const z = g.slice(0, 5).every((v, i) => v <= LIM[i]) ? "N" : a >= 98 ? "PD" : c < 4 && b < 20 ? "T1" : c < 4 && b < 50 ? "T2" : c < 15 && b >= 50 ? "T3" : c >= 13 && b < 23 ? "D1" : (c >= 13 && b >= 23 && b < 40) || (c >= 29 && b >= 23) ? "D2" : "DT"; return { a, b, c, z }; }
  function iec(g) { const r1 = g[4] / Math.max(1e-6, g[3]), r2 = g[1] / Math.max(1e-6, g[0]), r3 = g[3] / Math.max(1e-6, g[2]);
    const z = r2 < 0.1 && r3 < 0.2 ? "PD" : r1 >= 0.6 && r1 <= 2.5 && r2 >= 0.1 && r2 <= 1 && r3 > 2 ? "D2" : r1 > 1 && r2 >= 0.1 && r2 <= 0.5 && r3 > 1 ? "D1" : r2 > 1 && r3 < 1 ? "T1" : r1 < 0.1 && r2 > 1 && r3 >= 1 && r3 <= 4 ? "T2" : r1 < 0.2 && r2 > 1 && r3 > 4 ? "T3" : "—"; return { r1, r2, r3, z }; }
  const ZN = { N: "хэвийн — хий хязгаараас бага (гурвалжин хэрэглэхгүй)", PD: "PD — хэсэгчилсэн разряд", D1: "D1 — бага энергийн разряд", D2: "D2 — их энергийн разряд", T1: "T1 — дулаан < 300 °C", T2: "T2 — дулаан 300–700 °C", T3: "T3 — дулаан > 700 °C", DT: "DT — дулаан ба цахилгааны холимог", "—": "тодорхойгүй (харьцаа хүснэгтэд таарсангүй)" };
  const tdcg = (g) => g[0] + g[1] + g[2] + g[3] + g[4] + g[5], cond = (t) => t <= 720 ? 1 : t <= 1920 ? 2 : t <= 4630 ? 3 : 4;
  // 30 хоногийн хийн өсөлтийн үржвэр, фуран 2-FAL (ppm) — цаасны полимерчлэлийн зэрэг DP (Chendong)
  const GROW = { ok: 1.02, pd: 1.3, t1: 1.15, t2: 1.25, t3: 1.4, d1: 1.5, d2: 1.9, def: 1.02 }, FUR = { ok: 0.1, pd: 0.15, t1: 3.5, t2: 0.3, t3: 0.4, d1: 0.2, d2: 0.6, def: 0.15 };
  let fur = 0; const DPof = (f) => (1.51 - lg(f)) / 0.0035;
  function doDGA() { const c = cs(), key = X.p.case === "rnd" ? hid : X.p.case, prev = dga;
    dga = (prev ? prev.map((v, i) => v * (1 + (GROW[key] - 1) * (i === 6 ? 0.3 : 1))) : c.g).map((v) => Math.max(0.1, v * (1 + R.g() * 0.05))); fur = FUR[key] * (1 + R.g() * 0.08);
    const d = duval(dga), r = iec(dga), t = tdcg(dga);
    if (prev) { const rate = (t - tdcg(prev)) / 30; X.row(["DGA тренд", "30 хоногийн дараа", `ΔTDCG ${nf(t - tdcg(prev), 0)} ppm`, `${nf(rate, 1)} ppm/хоног`, `C₂H₂ ${nf((dga[4] - prev[4]) / 30, 2)} ppm/хоног`, rate > 30 ? "✗ хурдан өсөлт — яаралтай" : rate > 10 ? "⚠ өсөлттэй — сар бүр дээж" : "✓ тогтвортой"]);
      X.note(`Хийн үүсэлтийн хурд: TDCG ${nf(rate, 1)} ppm/хоног${rate > 30 ? " — идэвхтэй гэмтэл хурдан хөгжиж байна!" : ""}`, rate > 30); }
    X.row(["DGA", GN.map((n, i) => `${n} ${nf(dga[i], dga[i] < 10 ? 1 : 0)}`).slice(0, 5).join(", "), `CO ${nf(dga[5], 0)}, CO₂ ${nf(dga[6], 0)}`, `Дюваль: ${d.z}`, `IEC: ${r.z}`, `TDCG ${nf(t, 0)} → ${cond(t)}-р нөхцөл`]);
    res.dga = d.z; X.step(1); setChart(); dirty = true; }
  // Дювалийн гурвалжны бүсүүд (%CH₄, %C₂H₄, %C₂H₂)
  const DZ = { PD: [[98, 0, 2], [100, 0, 0], [98, 2, 0]], T1: [[98, 2, 0], [80, 20, 0], [76, 20, 4], [96, 0, 4], [98, 0, 2]], T2: [[80, 20, 0], [50, 50, 0], [46, 50, 4], [76, 20, 4]], T3: [[50, 50, 0], [0, 100, 0], [0, 85, 15], [35, 50, 15]],
    D1: [[0, 0, 100], [0, 23, 77], [64, 23, 13], [87, 0, 13]], D2: [[0, 23, 77], [0, 71, 29], [31, 40, 29], [47, 40, 13], [64, 23, 13]], DT: [[96, 0, 4], [87, 0, 13], [47, 40, 13], [31, 40, 29], [0, 71, 29], [0, 85, 15], [35, 50, 15], [46, 50, 4]] };
  const ZC = { N: "#4ade80", PD: "#a78bfa", T1: "#fde68a", T2: "#fdba74", T3: "#f87171", D1: "#93c5fd", D2: "#60a5fa", DT: "#86efac" };
  function triangle(c, x, y, s) { const top = [x + s / 2, y], br = [x + s, y + s * 0.866], bl = [x, y + s * 0.866];
    const pt = (a, b, cc) => [(a * top[0] + b * br[0] + cc * bl[0]) / 100, (a * top[1] + b * br[1] + cc * bl[1]) / 100];
    for (const [z, poly] of Object.entries(DZ)) { c.beginPath(); poly.forEach((p, i) => { const q = pt(...p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); c.fillStyle = ZC[z]; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1; c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.stroke();
      const cen = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length, a[2] + p[2] / poly.length], [0, 0, 0]), q = pt(...cen); if (z !== "PD") txt(c, z, q[0], q[1], { f: F(16, 800), c: "#0f172a", a: "center" }); }
    txt(c, "CH₄", top[0], top[1] - 12, { f: F(15, 800), c: "#e2e8f0", a: "center" }); txt(c, "C₂H₄", br[0], br[1] + 14, { f: F(15, 800), c: "#e2e8f0", a: "center" }); txt(c, "C₂H₂", bl[0], bl[1] + 14, { f: F(15, 800), c: "#e2e8f0", a: "center" });
    return pt; }

  /* ---------- PD ---------- */
  const pdq = (u) => { const c = cs(), base = X.p.noise ? 0 : 0; if (u < c.pd) return 0; return (c.q || 0) * Math.min(3, Math.pow((u - c.pd) / (c.pd * 0.25) + 0.3, 1.3)); };
  const noiseQ = () => X.p.noise ? 60 : 4;
  function prpdBurst(u, n) { const c = cs(), q = pdq(u), out = [];
    for (let i = 0; i < n; i++) {
      if (q > 0 && c.pat === "void") { const half = R() < 0.5 ? 0 : 180, ph = half + 10 + Math.abs(R.g()) * 40 + R() * 40; out.push([ph % 360, q * (0.3 + 0.7 * R()) * (half ? 1 : 0.92), 0]); }
      else if (q > 0 && c.pat === "float") { const half = R() < 0.5 ? 0 : 180; out.push([(half + 40 + R.g() * 6 + 360) % 360, q * (0.92 + 0.08 * R()), 1]); }
      if (X.p.noise && u > 0.3 && R() < 0.6) out.push([(270 + R.g() * 12 + 360) % 360, noiseQ() * (0.6 + 0.4 * R()), 2]);
      if (R() < 0.3) out.push([R() * 360, 3 + R() * 3, 3]);
    } return out; }
  function pdStep() { // нэг шат: U = 0.5 … 1.5·U_r/√3
    const L = [0.5, 0.8, 1.0, 1.1, 1.2, 1.3, 1.5], u = L[Math.min(L.length - 1, pdRun)]; pdU = u; const q = pdq(u), back = noiseQ(), qm = Math.max(q, X.p.noise ? back : 4) * (1 + R.g() * 0.05), c = cs();
    pdPts.push([+(u * UR).toFixed(1), cal ? qm : qm * 0.37]); X.row(["PD", `U = ${nf(u, 1)}·U_r/√3 = ${nf(u * UR, 1)} кВ`, cal ? `${nf(qm, 0)} пК` : `${nf(qm * 0.37, 1)} мВ (калибровкгүй!)`, q > 0 ? "PD бий" : "суурь шуугиан", u === 1.2 ? (qm <= 100 ? "≤ 100 пК ✓" : "> 100 пК ✗") : "", c.pat === "void" && q > 0 ? "хоёр хагаст тэгш хэм" : c.pat === "float" && q > 0 ? "тогтмол амплитуд, хос" : ""]);
    prpd = prpd.concat(prpdBurst(u, 140)).slice(-900); }
  function pdFinish() { const c = cs(), pdiv = c.pd < 5 ? c.pd * UR : null; res.pd = c.pd < 5 ? c.pat : (X.p.noise ? "noise" : "none"); X.step(3);
    X.note(pdiv ? `PDIV ≈ ${nf(pdiv, 0)} кВ (${nf(c.pd, 2)}·U_r/√3), PDEV ≈ ${nf(pdiv * 0.8, 0)} кВ` : X.p.noise ? "Зөвхөн 270° орчим тогтмол хээ — гадны титэм (сөрөг туйл), объект PD-гүй" : "1.5·U_r/√3 хүртэл PD илрээгүй (< 10 пК)", !!pdiv); }

  /* ---------- ороомгийн эсэргүүцэл ---------- */
  function doWR() { const c = cs(), Tw = +X.p.Tw, k = (235 + Tw) / (235 + 20), out = [];
    for (let tap = 1; tap <= 9; tap++) { const row = [0, 1, 2].map((p) => { let r = R20[p] * (1 + 0.025 * (tap - 5)) * k; if (c.wr && c.wr.ph === p && (c.wr.taps === "all" || c.wr.taps.includes(tap))) r *= 1 + c.wr.k * (c.wr.taps === "all" ? 1 : 0.7 + 0.6 * R()); return r * (1 + R.g() * 0.0008); }); out.push(row); }
    wr = out; let worst = 0, wt = 0; out.forEach((r, i) => { const mx = Math.max(...r), mn = Math.min(...r), av = (r[0] + r[1] + r[2]) / 3, d = (mx - mn) / av * 100; if (d > worst) { worst = d; wt = i + 1; } });
    out.forEach((r, i) => { if (i % 2 === 0 || i + 1 === wt) { const mx = Math.max(...r), mn = Math.min(...r), av = (r[0] + r[1] + r[2]) / 3, d = (mx - mn) / av * 100; X.row(["R ороомог", `салаа ${i + 1}, θ = ${Tw} °C`, r.map((v) => nf(v * 1000, 1)).join(" / ") + " мОм", `R₇₅ ${nf(av * 310 / (235 + Tw) * 1000, 1)} мОм`, `ΔR = ${nf(d, 2)} %`, d > 2 ? "✗ > 2 %" : "✓"]); } });
    res.wr = worst > 2 ? (c.wr && c.wr.k > 0 ? "contact" : "turns") : worst > 1 ? "turns" : "ok"; demag = false; X.step(5); setChart(); dirty = true;
    X.note(`Хамгийн их тэнцвэргүй байдал ${nf(worst, 2)} % (салаа ${wt}) ${worst > 2 ? "— 2 %-иас их!" : "— хэвийн"}. Хэмжилтийн дараа соронзгүйжүүлнэ`, worst > 2); }

  /* ---------- SFRA: шаталсан RLC загвар ---------- */
  // ороомгийг 4 бүлэг (үндсэн дискүүд, тохируулгын, дотоод/гадна давхарга) 24 хэсэгт хуваасан жигд бус RLC шат; бүлэг бүр өөр f_r = 1/(2π√(L·C_s))
  const GR = [[1.7, 12e3], [0.8, 45e3], [0.35, 150e3], [0.15, 450e3]], CE = 25e-12;
  function fraCurve(ph, faulty) {
    const c = cs(), N = 24, f = faulty && c.fra && (c.fra.ph == null || c.fra.ph === ph) ? c.fra : null, out = [];
    const Lm = 40 * (ph === 1 ? 0.8 : 1) * (f && f.lm ? f.lm : 1), Ll = 0.08, Cg = 5e-9, Rdc = R20[ph], fd = (m) => (f && f.def && m >= 10 && m <= 17 ? 1 : 0);
    const LS = [], CSs = []; for (let m = 0; m < N; m++) { const [lk, fr0] = GR[Math.floor(m / 6)], l = Ll / N * lk * (1 - 0.15 * fd(m)); LS.push(l); CSs.push(1 / ((TAU * fr0) ** 2 * l) * (1 - 0.3 * fd(m))); }
    for (let i = 0; i <= 240; i++) { const fr = 20 * Math.pow(1e5, i / 240), w = TAU * fr, Lc = Lm / (1 + (fr / 2000) ** 2) / N, Rc = Rdc / N * (1 + Math.sqrt(fr / 2e3)) + w * Lc * 0.2;
      const ys = (m) => cadd(cdiv(C(1), [Rc + w * LS[m] * 0.015, w * (Lc + LS[m])]), [0, w * CSs[m]]), Y = []; for (let m = 0; m < N; m++) Y.push(ys(m));
      const a = [], b = [], cc = [], r = [];
      for (let n = 0; n <= N; n++) { const cgk = (n === 0 || n === N ? 0.5 : 1) * Cg / N * (1 + 0.6 * fd(n)), yl = n > 0 ? Y[n - 1] : C(0), yr = n < N ? Y[n] : C(0);
        let d = cadd(cadd(yl, yr), [0, w * cgk]); if (n === 0 || n === N) d = cadd(d, C(1 / 50));
        a.push(cscale(yl, -1)); b.push(d); cc.push(cscale(yr, -1)); r.push(n === 0 ? C(1 / 50) : C(0)); }
      for (let n = 1; n <= N; n++) { const m = cdiv(a[n], b[n - 1]); b[n] = csub(b[n], cmul(m, cc[n - 1])); r[n] = csub(r[n], cmul(m, r[n - 1])); }
      const V = new Array(N + 1); V[N] = cdiv(r[N], b[N]); for (let n = N - 1; n >= 0; n--) V[n] = cdiv(csub(r[n], cmul(cc[n], V[n + 1])), b[n]);
      const hc = cdiv([0, w * CE * 50], [1, w * CE * 50]); // шууд багтаамжийн зам (терминал хоорондын C_e)
      out.push([+lg(fr).toFixed(4), fin(20 * lg(cabs(cadd(cdiv(V[N], V[0]), hc))), -100) + (faulty ? R.g() * 0.08 : 0)]); }
    return out; }
  function rfac(a, b, f0, f1) { const P = a.map((p, i) => [p[0], p[1], b[i][1]]).filter((p) => p[0] >= lg(f0) && p[0] < lg(f1)); const n = P.length || 1, ma = P.reduce((s, p) => s + p[1], 0) / n, mb = P.reduce((s, p) => s + p[2], 0) / n;
    let sab = 0, saa = 0, sbb = 0; P.forEach((p) => { sab += (p[1] - ma) * (p[2] - mb); saa += (p[1] - ma) ** 2; sbb += (p[2] - mb) ** 2; }); const rho = sab / Math.sqrt(Math.max(1e-12, saa * sbb)); return rho >= 0.9999999999 ? 10 : Math.min(10, -lg(1 - rho)); }
  function doFRA(mode) { const ph = +X.p.ph, ref = mode === "ac" ? fraCurve(2, true) : fraCurve(ph, false), mea = mode === "ac" ? fraCurve(0, true) : fraCurve(ph, true);
    const RL = rfac(ref, mea, 1e3, 1e5), RM = rfac(ref, mea, 1e5, 6e5), RH = rfac(ref, mea, 6e5, 1e6), lowd = Math.max(...ref.filter((p) => p[0] < 3.3).map((p, i) => Math.abs(p[1] - mea.find((q) => q[0] === p[0])[1])));
    const v = lowd > 8 ? "< 2 кГц өөрчлөгдсөн: эргэлтийн БЗ / хүрээ" : RL < 0.6 || RM < 0.6 ? "хүчтэй хэв гажилт" : RL < 1 || RM < 1 ? "илэрхий хэв гажилт" : lowd > 2 ? "хүрээ / соронзлол (бага f)" : RL < 2 ? "бага зэргийн хэв гажилт" : "хэвийн";
    fra = { ref, mea, RL, RM, RH, lowd, v, mode, ph }; X.row(["SFRA", mode === "ac" ? "A ба C фаз" : `${PHN[ph]} фаз ↔ хурууны хээ`, `R_LF ${nf(RL, 2)}`, `R_MF ${nf(RM, 2)}`, `R_HF ${nf(RH, 2)}`, `${v}; бага давтамжид Δ ≤ ${nf(lowd, 1)} дБ`]);
    res.sfra = lowd > 8 ? "core" : RL < 1 || RM < 1 ? "def" : lowd > 2 ? "core" : RL < 2 ? "def" : "ok"; X.step(7); setChart(); dirty = true; }

  /* ---------- 3D ---------- */
  X.add(X.box(16, 0.05, 7, "#a8a29e", { r: 0.9 }), 0, 0, 0);
  const tr = xfmrModel(X, { w: 3.2, h: 2.4, d: 1.6, hvH: 1.3, plate: "ТДН-25000/110 · YNd11" }); X.add(tr.g, -2.4, 0.05, -1.0); X.tag(tr.tank, "Хүчний трансформатор 25 МВА, 110/10.5 кВ");
  const hot = X.sphere(0.22, basic(X, { c: "#f97316", op: 0, add: true }), { seg: 16 }); tr.g.add(hot);
  const valve = X.cyl(0.07, 0.07, 0.2, "#dc2626"); valve.rotation.x = Math.PI / 2; X.add(valve, -3.2, 0.45, -0.1); X.tag(valve, "Тосны дээж авах хавхлага (доод)");
  const syr = new T.Group(); const sb2 = X.cyl(0.07, 0.07, 0.5, X.glass(), { seg: 16 }); sb2.rotation.z = Math.PI / 2; syr.add(sb2); const so = X.cyl(0.06, 0.06, 0.4, own(X, "#fbbf24", { op: 0.8 }), { seg: 16 }); so.rotation.z = Math.PI / 2; syr.add(so); X.g.add(syr);
  const gc = X.device({ w: 1.6, h: 0.9, d: 1.0, color: "#e2e8f0", screen: { w: 1.1, h: 0.4, y: 0.6, px: 256, bg: "#0f1a12" }, label: "Хийн хроматограф" }); X.add(gc.g, 2.2, 0, 1.2); X.tag(gc.g, "Зөөврийн хийн хроматограф (TCD/FID)");
  const cc = new T.Group(); cc.add(X.cyl(0.22, 0.26, 3.2, "#a16207", { r: 0.5 })); const ct = new T.Mesh(new T.TorusGeometry(0.3, 0.07, 10, 24), X.mat("#d1d5db", { m: 0.9, r: 0.2 })); ct.rotation.x = Math.PI / 2; ct.position.y = 3.25; cc.add(ct); X.add(cc, 0.6, 0, -1.9); X.tag(cc, "Холбох конденсатор 1 нФ + хэмжих импеданс (IEC 60270)");
  const pdd = X.device({ w: 1.2, h: 0.7, d: 0.8, color: "#1f2937", screen: { w: 0.9, h: 0.35, y: 0.45, px: 256 }, label: "PD детектор", labelColor: "#e5e7eb" }); X.add(pdd.g, 1.2, 0, -0.4);
  X.wire([-2.4, 4.1, -1.05], [0.6, 3.3, -1.9], "#cbd5e1", { sag: 0.4, r: 0.03 });
  const mo = X.device({ w: 1.1, h: 0.6, d: 0.8, color: "#15803d", screen: { w: 0.8, h: 0.3, y: 0.42, px: 256 }, label: "10 А µΩ" }); X.add(mo.g, -0.2, 0, 1.4);
  X.wire([-0.2, 0.6, 1.0], [-3.3, 3.9, -1.0], "#dc2626", { sag: 0.5, r: 0.018 }); X.wire([-0.1, 0.6, 1.0], [-2.4, 3.9, -1.0], "#111827", { sag: 0.6, r: 0.018 });
  const fa = X.device({ w: 1.2, h: 0.5, d: 0.9, color: "#0f172a", screen: { w: 0.9, h: 0.28, y: 0.34, px: 256 }, label: "SFRA", labelColor: "#e5e7eb" }); X.add(fa.g, -4.9, 0, 1.3);
  X.wire([-4.9, 0.5, 0.9], [-3.3, 3.8, -1.0], "#eab308", { sag: 0.5, r: 0.02 }); X.wire([-4.8, 0.5, 0.9], [-2.0, 2.8, -0.6], "#eab308", { sag: 0.6, r: 0.02 });
  const mon = board(X, 5.8, 2.9, { y: 0.5, px: 1100, bg: "#0b1220", frame: "#1e293b" }); X.add(mon.g, 4.6, 0, -2.6); mon.g.rotation.y = -0.35;
  const spk = glows(X, 6, "#c4b5fd", 0.08); tr.g.add(spk.mesh); const lbT = X.label("", [-2.4, 4.6, -1.0]);
  shadow(tr.g); shadow(cc);

  /* ---------- дэлгэц ---------- */
  function drawMon(c, W, H) {
    const t = tst(); c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, TEST[t].n + (X.p.case === "rnd" && !revealed ? " · сохор объект" : ""), 16, 24, { f: F(22, 800), c: "#e2e8f0" });
    if (t === "dga") { const pt = triangle(c, 40, 80, 430);
      if (gcT >= 0 || dga) { const tt = gcT >= 0 ? gcT * 6 : 6, pts = []; for (let x = 0; x <= tt; x += 0.02) { let y = 0; (dga || cs().g).forEach((v, i) => { y += Math.min(200, 12 * Math.log10(1 + v)) * Math.exp(-(((x - RT[i]) / 0.07) ** 2)); }); pts.push([x, y]); }
        gplot(c, 520, 50, 560, 220, [{ pts, c: "#4ade80", w: 2 }], { dark: true, fs: 13, xl: "t, мин (хроматограмм)", xr: [0, 6], yr: [0, 60], bg: "#020617", over: (sx, sy) => GN.forEach((n, i) => txt(c, n, sx(RT[i]), sy(50) - (i % 2) * 14, { f: F(12, 800), c: "#a7f3d0", a: "center" })) }); }
      if (dga) { const d = duval(dga), r = iec(dga), q = pt(d.a, d.b, d.c); c.fillStyle = "#0f172a"; c.beginPath(); c.arc(q[0], q[1], 9, 0, TAU); c.fill(); c.fillStyle = "#facc15"; c.beginPath(); c.arc(q[0], q[1], 6, 0, TAU); c.fill();
        GN.forEach((n, i) => { txt(c, `${n}`, 530 + (i % 4) * 140, 300 + Math.floor(i / 4) * 34, { f: F(16, 700), c: "#94a3b8" }); txt(c, nf(dga[i], dga[i] < 10 ? 1 : 0), 640 + (i % 4) * 140, 300 + Math.floor(i / 4) * 34, { f: FM(17), c: dga[i] > LIM[i] ? "#f87171" : "#e2e8f0", a: "right" }); });
        txt(c, `Дюваль: ${ZN[d.z]}`, 530, 380, { f: F(17, 800), c: ZC[d.z] }); txt(c, `IEC 60599: ${r.z}  (C₂H₂/C₂H₄ ${nf(r.r1, 2)}, CH₄/H₂ ${nf(r.r2, 2)}, C₂H₄/C₂H₆ ${nf(r.r3, 2)})`, 530, 408, { f: F(15, 700), c: "#cbd5e1" });
        txt(c, `TDCG ${nf(tdcg(dga), 0)} ppm → IEEE C57.104 нөхцөл ${cond(tdcg(dga))} · CO₂/CO = ${nf(dga[6] / dga[5], 1)}${dga[6] / dga[5] < 3 ? " (цаас оролцсон)" : ""}`, 530, 434, { f: F(15, 700), c: "#cbd5e1" }); }
      else if (smpT >= 0) txt(c, "Тосны дээж авч байна…", 530, 300, { f: F(20, 700), c: "#fbbf24" }); }
    else if (t === "pd") { gplot(c, 16, 44, 700, H - 52, [{ pts: [], c: "#fff" }], { dark: true, fs: 14, xl: "Фаз, °", yl: cal ? "q, пК" : "U, мВ", xr: [0, 360], yr: [0, Math.max(50, ...prpd.map((p) => p[1])) * 1.15], bg: "#020617", xt: [0, 90, 180, 270, 360],
        under: (sx, sy, X0, Y0, pw, ph) => { c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i * 4, y = Y0 + ph / 2 - Math.sin(a / DEG) * ph * 0.42; i ? c.lineTo(sx(a), y) : c.moveTo(sx(a), y); } c.stroke();
          prpd.forEach(([a, q, k]) => { c.fillStyle = ["#f87171", "#fbbf24", "#60a5fa", "#475569"][k]; c.fillRect(sx(a) - 2, sy(cal ? q : q * 0.37) - 2, 4, 4); }); } });
      txt(c, cal ? "Калибровк: 100 пК ✓" : "Калибровк хийгээгүй — мВ", 740, 70, { f: F(18, 800), c: cal ? "#4ade80" : "#fbbf24" });
      txt(c, `U = ${nf(pdU * UR, 1)} кВ (${nf(pdU, 2)}·U_r/√3)`, 740, 110, { f: F(18, 700), c: "#e2e8f0" }); pdPts.slice(-7).forEach((p, i) => txt(c, `${nf(p[0], 1)} кВ → ${nf(p[1], 0)} ${cal ? "пК" : "мВ"}`, 740, 150 + i * 30, { f: FM(16), c: "#cbd5e1" }));
      txt(c, "● хөндий  ● хөвөгч  ● титэм  ● шуугиан", 740, H - 20, { f: F(14, 700), c: "#94a3b8" }); }
    else if (t === "wr") { const s = [0, 1, 2].map((p) => ({ pts: wr ? wr.map((r, i) => [i + 1, r[p] * 1000]) : [], c: ["#fbbf24", "#4ade80", "#f87171"][p], w: 3, dots: 5 }));
      gplot(c, 16, 44, 700, H - 52, s, { dark: true, fs: 14, xl: "Салаа (OLTC)", yl: "R, мОм", xr: [0.5, 9.5], bg: "#020617" });
      txt(c, "A — шар · B — ногоон · C — улаан", 740, 70, { f: F(16, 700), c: "#94a3b8" }); if (wrT >= 0) { txt(c, `I = ${nf(Math.min(10, wrT * 4), 2)} А (тогтворжиж байна)`, 740, 110, { f: F(18, 800), c: "#fbbf24" }); }
      txt(c, demag ? "Соронзгүй ✓" : "⚠ Үлдэгдэл соронзлол — соронзгүйжүүл", 740, 150, { f: F(17, 800), c: demag ? "#4ade80" : "#fbbf24" }); }
    else { const s = fra ? [{ pts: fra.ref, c: "#94a3b8", w: 3 }, { pts: fra.mea, c: "#f87171", w: 2 }] : [];
      gplot(c, 16, 44, 760, H - 52, s, { dark: true, fs: 14, xl: "lg f, Гц", yl: "дБ", xr: [1.3, 6.3], yr: [-90, 5], bg: "#020617", lines: [{ x: 3, n: "1 кГц", c: "#334155" }, { x: 5, n: "100 кГц", c: "#334155" }, { x: lg(6e5), n: "600 кГц", c: "#334155" }] });
      if (fra) [["R_LF (1–100 кГц)", fra.RL, 2], ["R_MF (0.1–0.6 МГц)", fra.RM, 1], ["R_HF (0.6–1 МГц)", fra.RH, 0.6]].forEach(([n, v, lm], i) => { txt(c, n, 800, 80 + i * 40, { f: F(16, 700), c: "#94a3b8" }); txt(c, nf(v, 2), 1080, 80 + i * 40, { f: FM(20), c: v >= lm ? "#4ade80" : "#f87171", a: "right" }); });
      if (fra) txt(c, fra.v, 800, 220, { f: F(18, 800), c: fra.v === "хэвийн" ? "#4ade80" : "#f87171" }); }
  }

  /* ---------- графикууд ---------- */
  function setChart() { const t = tst(); X.plotClear(); X.bars(null);
    if (t === "dga") { X.chartCfg({ x: "Хий", y: "ppm (лог)", series: [{ n: "" }], logy: false, lines: [], xr: null, yr: null }); if (dga) X.bars(GN.map((n, i) => [n, +lg(Math.max(0.1, dga[i])).toFixed(2), dga[i] > LIM[i] ? "#dc2626" : "#2563eb"])); X.chartCfg({ y: "lg(ppm); улаан — IEEE 1-р нөхцөлийн хязгаараас их" }); }
    else if (t === "pd") { X.chartCfg({ x: "U, кВ", y: cal ? "q, пК" : "U_PD, мВ (калибровкгүй)", type: "both", logy: false, series: [{ n: "PD хэмжээ", c: "#7c3aed" }], lines: [{ y: 100, n: "100 пК (1.2·U_r/√3)", c: "#dc2626" }, { x: 1.2 * UR, n: "1.2·U_r/√3", c: "#f59e0b" }], xr: [0, 1.6 * UR], yr: null }); X.plotSet(0, pdPts); }
    else if (t === "wr") { X.chartCfg({ x: "Салаа", y: "R, мОм", type: "both", logy: false, series: [{ n: "A", c: "#eab308" }, { n: "B", c: "#16a34a" }, { n: "C", c: "#dc2626" }], lines: [], xr: [1, 9], yr: null }); if (wr) [0, 1, 2].forEach((p) => X.plotSet(p, wr.map((r, i) => [i + 1, r[p] * 1000]))); }
    else { X.chartCfg({ x: "lg f, Гц", y: "|H|, дБ", type: "line", logy: false, series: [{ n: fra && fra.mode === "ac" ? "C фаз" : "Хурууны хээ", c: "#94a3b8" }, { n: fra && fra.mode === "ac" ? "A фаз" : "Хэмжсэн", c: "#e11d48" }], lines: [{ x: 5, n: "100 кГц", c: "#cbd5e1" }], xr: [1.3, 6.3], yr: [-90, 5] }); if (fra) { X.plotSet(0, fra.ref); X.plotSet(1, fra.mea); } }
  }

  const I = {
    title: "Тоног төхөөрөмжийн оношилгоо: трансформаторын DGA (Дювалийн гурвалжин), хэсэгчилсэн разряд, ороомгийн эсэргүүцэл, SFRA",
    goal: "110 кВ-ын хүчний трансформаторыг ашиглалтын нөхцөлд оношлох: <b>тосон дахь ууссан хий</b>ний шинжилгээг <b>Дювалийн гурвалжин</b>, IEC 60599 (Роджерс) харьцаа, IEEE C57.104 TDCG-ээр тайлбарлах; <b>хэсэгчилсэн разряд</b>ыг IEC 60270-аар калибровк хийж PDIV, q, <b>PRPD хээ</b>гээр төрлийг ялгах; " +
      "<b>ороомгийн тогтмол гүйдлийн эсэргүүцэл</b>ээр контакт, эргэлтийн гэмтэл илрүүлэх; <b>SFRA</b>-аар ороомгийн хэв гажилт, соронзон хүрээний асуудлыг хурууны хээтэй харьцуулж тогтоох. Гэмтлийн (сохор) хувилбарыг бүх аргын нотолгоогоор оношилно.",
    kit: ["Хүчний трансформатор ТДН-25000/110 (YNd11, ±9×1.78 % OLTC)", "Тосны дээж авах шприц, зөөврийн хийн хроматограф (7 хий)", "PD хэмжих систем: холбох конденсатор 1 нФ, хэмжих импеданс, калибратор 100 пК (IEC 60270)",
      "Ороомгийн эсэргүүцэл хэмжигч 10 А (4 утаст), соронзгүйжүүлэгч", "SFRA анализатор 20 Гц – 2 МГц, 50 Ом коаксиаль кабель", "Үйлдвэрийн туршилтын протокол (хурууны хээ, R₇₅)"],
    theory: "<p><b>DGA:</b> тос, цаас задрахад энергиэс хамааран хий үүснэ: PD — H₂; бага T — CH₄, C₂H₆; 300–700 °C — C₂H₄; &gt; 700 °C — C₂H₄ ≫, бага C₂H₂; нум — C₂H₂, H₂; цаас — CO, CO₂ (CO₂/CO &lt; 3 цаас оролцсон). " +
      "<b>Дювалийн гурвалжин 1</b>: %CH₄, %C₂H₄, %C₂H₂ → PD, T1, T2, T3, D1, D2, DT бүс. <b>IEC 60599</b>: C₂H₂/C₂H₄, CH₄/H₂, C₂H₄/C₂H₆. <b>IEEE C57.104</b>: TDCG ≤ 720 (1), ≤ 1920 (2), ≤ 4630 (3), &gt; 4630 ppm (4-р нөхцөл).</p>" +
      "<p><b>PD (IEC 60270):</b> илэрхий цэнэг q (пК) — калибраторын q₀ = U₀·C₀ импульсээр хуваарийн коэффициент; PDIV/PDEV; IEC 60076-3: 1.2·U_r/√3-д ≤ 100 пК. <b>PRPD:</b> хөндий — хоёр хагаст өсөх фронтод (0–90°, 180–270°) тэгш хэмтэй; хөвөгч потенциал — тогтмол амплитудтай хос; агаарын титэм — сөрөг оргилд (≈ 270°).</p>" +
      "<p><b>Ороомгийн R:</b> R₇₅ = R<sub>θ</sub>·(235 + 75)/(235 + θ) (Cu); фазын тэнцвэргүй байдал ΔR = (R<sub>max</sub> − R<sub>min</sub>)/R<sub>дунд</sub> ≤ 2 %; зөвхөн зарим салаанд өссөн — OLTC контакт; бүх салаанд — гагнаас, эргэлтийн БЗ.</p>" +
      "<p><b>SFRA:</b> ороомгийг RLC сүлжээ гэж үзэхэд &lt; 2 кГц — соронзон хүрээ (L<sub>m</sub>, эргэлтийн БЗ), 2 кГц – 200 кГц — ороомгийн харилцан холбоо, 0.1–1 МГц — ороомгийн дотоод бүтэц (хэв гажилт). DL/T 911: R = −lg(1 − ρ); хэвийн: R<sub>LF</sub> ≥ 2, R<sub>MF</sub> ≥ 1, R<sub>HF</sub> ≥ 0.6.</p>",
    safety: "Трансформаторыг бүх талаас салгаж, газардуулж, нарядаар ажиллана; оролтуудыг цэвэрлэнэ. PD туршилтын үед ӨХ-ийн бүсийг хашина. Тогтмол гүйдлийн хэмжилтийн дараа ороомгийн индукцийн энерги (L·I²/2) аюултай — гүйдлийг тэг болгож, цэнэг гаргаад хэвхэчийг салгана; дараа нь соронзгүйжүүлнэ (SFRA, хоосон явалтын туршилтад нөлөөлнө). Тосны дээжийг агааргүй, гэрэлгүй шприцээр авна.",
    steps: ["Гэмтлийн хувилбарыг сонгох эсвэл «сохор» объект авна", "Тосны дээж авч хийн хроматографаар шинжилнэ", "Дювалийн гурвалжин, IEC 60599 харьцаа, TDCG-ээр тайлбарлана", "PD системийг калибровк хийж PDIV, q, PRPD-г хэмжинэ",
      "PRPD хээгээр PD-ийн төрлийг (хөндий, хөвөгч, гадны титэм) ялгана", "Ороомгийн эсэргүүцлийг бүх салаанд хэмжиж 75 °C-д шилжүүлнэ", "Соронзгүйжүүлж SFRA-г хурууны хээтэй харьцуулна", "R_LF, R_MF, R_HF-ээр хэв гажилтыг үнэлнэ", "Бүх нотолгоог нэгтгэж дүгнэлтээ шалгана"],
    params: [
      { k: "test", n: "Туршилт", opts: Object.entries(TEST).map(([k, v]) => [k, v.n]), v: "dga" },
      { k: "case", n: "Гэмтлийн хувилбар", opts: [["rnd", "Сохор объект (санамсаргүй)"], ...Object.entries(CASES).map(([k, v]) => [k, v.n])], v: "rnd" },
      { k: "noise", n: "Гадны титэм (саад шуугиан)", bool: true, v: false },
      { k: "Tw", n: "Ороомгийн (тосны) температур θ", u: "°C", min: 10, max: 70, step: 1, v: 28 },
      { k: "ph", n: "SFRA фаз", opts: [[0, "A (ӨХ, нээлттэй)"], [1, "B (ӨХ, нээлттэй)"], [2, "C (ӨХ, нээлттэй)"]], v: 0 },
      { k: "verdict", n: "Таны дүгнэлт", opts: Object.entries(CASES).map(([k, v]) => [k, v.n]), v: "ok" },
    ],
    actions: [{ k: "run", n: "Дээж авч шинжлэх", icon: "play", pri: true }, { k: "a1", n: "Шинжилгээ", icon: "eye" }, { k: "new", n: "Шинэ сохор объект", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт шалгах", icon: "check" }],
    chart: { x: "Хий", y: "lg(ppm)", series: [{ n: "" }] },
    cols: ["Арга", "Нөхцөл", "Хэмжилт 1", "Хэмжилт 2", "Хэмжилт 3", "Үнэлгээ"],
    view: { pos: [1.2, 6.6, 13.6], target: [0.6, 2.0, -1.0] },
    reset() { dga = null; smpT = gcT = pdRun = wrT = fraT = -1; cal = false; pdU = 0; pdPts = []; prpd = []; wr = null; demag = true; fra = null; revealed = false; res = { dga: null, pd: null, wr: null, sfra: null }; hid = Object.keys(CASES)[1 + Math.floor(R() * 7)]; hot.material.opacity = 0; untank(); X.result(null); I.onParam("test"); },
    onParam(k) {
      const t = tst();
      if (k === "test") { showParams(X, TEST[t].k, `<p style="margin:0;font-size:13px;color:#475569">💡 ${TEST[t].h}</p>`);
        const L = { dga: ["Дээж авч шинжлэх", "Дюваль / IEC 60599"], pd: ["Шатлан турших (0.5–1.5·U_r/√3)", "Калибровк 100 пК"], wr: ["Хэмжих (3 фаз × 9 салаа)", "Соронзгүйжүүлэх"], sfra: ["SFRA хэмжих", "A ба C фаз харьцуулах"] }[t];
        X.act("run", { n: L[0] }); X.act("a1", { n: L[1] }); }
      if (k === "case") { untank(); dga = null; fur = 0; pdPts = []; prpd = []; wr = null; fra = null; revealed = false; res = { dga: null, pd: null, wr: null, sfra: null }; hot.material.opacity = 0; tr.inner.visible = false; X.step(0); }
      if (k === "noise") prpd = [];
      setChart(); dirty = true;
    },
    onAction(k) {
      const t = tst();
      if (k === "new") { hid = Object.keys(CASES)[Math.floor(R() * 8)]; if (X.p.case !== "rnd") X.setParam("case", "rnd"); I.onParam("case"); X.note("Шинэ сохор объект ирлээ — бүх аргаар оношил"); return; }
      if (k === "chk") return check();
      if (t === "dga") { if (k === "run") { if (smpT >= 0 || gcT >= 0) return; smpT = 0; X.step(0); if (dga) X.note("Давтан дээж (30 хоногийн дараа) — хийн өсөлтийн хурдыг тооцно"); } else { if (!dga) { X.note("Эхлээд дээж шинжил", true); return; } const d = duval(dga), r = iec(dga); X.step(2);
        X.result(`<b>DGA тайлбар:</b> Дювалийн гурвалжинд %CH₄ = ${nf(d.a, 1)}, %C₂H₄ = ${nf(d.b, 1)}, %C₂H₂ = ${nf(d.c, 1)} → <b>${ZN[d.z]}</b>. IEC 60599: C₂H₂/C₂H₄ = ${nf(r.r1, 2)}, CH₄/H₂ = ${nf(r.r2, 2)}, C₂H₄/C₂H₆ = ${nf(r.r3, 2)} → ${ZN[r.z]}. TDCG = ${nf(tdcg(dga), 0)} ppm (IEEE нөхцөл ${cond(tdcg(dga))}); CO₂/CO = ${nf(dga[6] / dga[5], 1)}${dga[6] / dga[5] < 3 ? " — цаасан тусгаарлага оролцсон" : ""}. Хязгаар давсан: ${GN.filter((n, i) => dga[i] > LIM[i]).join(", ") || "байхгүй"}. Фуран 2-FAL = ${nf(fur, 2)} ppm → DP ≈ ${nf(DPof(fur), 0)} (Chendong; DP &lt; 250 — цаасны наслалт дуусах шатанд).`); } }
      else if (t === "pd") { if (k === "a1") { cal = true; X.note("Калибровк: q₀ = 100 пК → k = 2.7 пК/мВ"); setChart(); dirty = true; return; } if (pdRun >= 0) return; if (!cal) X.note("Калибровк хийгээгүй — үр дүн мВ-оор (харьцуулах боломжгүй)!", true); pdRun = 0; pdT = 0; pdPts = []; prpd = []; X.step(3); }
      else if (t === "wr") { if (k === "a1") { demag = true; X.note("Соронзгүйжүүлэв (буурах туйл сэлгэх гүйдэл)"); X.step(6); dirty = true; return; } if (wrT >= 0) return; wrT = 0; }
      else { if (k === "run" && !demag) X.note("Анхаар: тогтмол гүйдлийн хэмжилтийн дараа соронзгүйжүүлээгүй — бага давтамжийн хэсэг гажина!", true); fraT = 0; fraMode = k === "a1" ? "ac" : "ref"; }
    },
    tick(dt, t) {
      // дээж авах → хроматограф
      if (smpT >= 0) { smpT += dt; const u = ease(clamp(smpT / 1.6, 0, 1)); syr.visible = true; syr.position.set(lerp(-3.2, 2.2, u), lerp(0.45, 1.05, u) + Math.sin(u * Math.PI) * 0.8, lerp(0.15, 1.2, u)); if (smpT > 1.7) { smpT = -1; gcT = 0; } dirty = true; }
      else syr.visible = false;
      if (gcT >= 0) { gcT += dt / 3; if (gcT >= 1) { gcT = -1; doDGA(); } dirty = true; }
      // PD шатууд
      if (pdRun >= 0) { pdT += dt; if (pdT > 1.1) { pdT = 0; pdStep(); pdRun++; setChart(); if (pdRun >= 7) { pdRun = -1; pdFinish(); } } dirty = true;
        const c = cs(), on = pdq(pdU) > 0; if (on && gP(dt)) { for (let i = 0; i < 6; i++) spk.set(i, [c.at[0] + R.g() * 0.08, c.at[1] + R.g() * 0.08, c.at[2] + R.g() * 0.08], R() < 0.5 ? 0.6 + R() * 0.6 : 0); spk.done(); } else if (!on) spk.hideAll(); }
      else if (spk._on) spk.hideAll(); spk._on = pdRun >= 0;
      if (wrT >= 0) { wrT += dt; if (wrT > 2.6) { wrT = -1; doWR(); } dirty = true; }
      if (fraT >= 0) { fraT += dt; if (fraT > 1.4) { fraT = -1; doFRA(fraMode); } dirty = true; }
      hot.material.opacity = revealed && cs().at ? 0.45 + 0.35 * Math.sin(t * 5) : 0;
      setLS(lbT, revealed ? `Жинхэнэ: ${cs().n}` : X.p.case === "rnd" ? "Сохор объект ?" : "");
      if (dirty && gS(dt)) { dirty = false; mon.scr.set(drawMon);
        gc.scr.set(gcT >= 0 ? ["ШИНЖИЛЖ…", `${nf(gcT * 100, 0)} %`] : dga ? ["H₂ " + nf(dga[0], 0), "C₂H₂ " + nf(dga[4], 1)] : ["GC", "бэлэн"]);
        pdd.scr.set([`${nf(pdU * UR, 1)} кВ`, pdPts.length ? `${nf(pdPts[pdPts.length - 1][1], 0)} ${cal ? "pC" : "mV"}` : "—"]); mo.scr.set(wrT >= 0 ? [`${nf(Math.min(10, wrT * 4), 2)} A`] : wr ? [`${nf(wr[4][0] * 1000, 1)} mΩ`] : ["0.000 A"]); fa.scr.set(fraT >= 0 ? ["sweep…"] : fra ? [fra.v.slice(0, 14)] : ["SFRA"]); }
    },
    read() {
      const out = [["Объект", X.p.case === "rnd" ? (revealed ? cs().n : "сохор (тодорхойгүй)") : cs().n]];
      if (dga) { const d = duval(dga), r = iec(dga); out.push(["H₂ / CH₄ / C₂H₆", `${nf(dga[0], 0)} / ${nf(dga[1], 0)} / ${nf(dga[2], 0)} ppm`], ["C₂H₄ / C₂H₂", `${nf(dga[3], 0)} / ${nf(dga[4], 1)} ppm`], ["CO / CO₂", `${nf(dga[5], 0)} / ${nf(dga[6], 0)} ppm`], ["Дюваль / IEC 60599", `${d.z} / ${r.z}`], ["TDCG (нөхцөл)", `${nf(tdcg(dga), 0)} ppm (${cond(tdcg(dga))})`], ["2-FAL / DP", `${nf(fur, 2)} ppm / ${nf(DPof(fur), 0)}`]); }
      if (pdPts.length) out.push(["PD (сүүлийн)", `${nf(pdPts[pdPts.length - 1][0], 1)} кВ → ${nf(pdPts[pdPts.length - 1][1], 0)} ${cal ? "пК" : "мВ"}`], ["Калибровк", cal ? "100 пК ✓" : "хийгээгүй"]);
      if (wr) { const d = wr.map((r) => (Math.max(...r) - Math.min(...r)) / ((r[0] + r[1] + r[2]) / 3) * 100); out.push(["ΔR_max (салаа)", `${nf(Math.max(...d), 2)} % (${d.indexOf(Math.max(...d)) + 1})`], ["R₇₅ (салаа 5, A/B/C)", wr[4].map((v) => nf(v * 310 / (235 + +X.p.Tw) * 1000, 1)).join(" / ") + " мОм"]); }
      if (fra) out.push(["SFRA R_LF / R_MF / R_HF", `${nf(fra.RL, 2)} / ${nf(fra.RM, 2)} / ${nf(fra.RH, 2)}`], ["SFRA дүгнэлт", fra.v]);
      out.push(["Туршилт", TEST[tst()].n], ["Нотолгоо", Object.entries(res).filter(([, v]) => v).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join(" · ") || "цуглуулаагүй"], ["Соронзгүйжүүлсэн", demag ? "тийм" : "үгүй ⚠"], ["Таны дүгнэлт", CASES[X.p.verdict]?.n || "—"]);
      if (!dga && !pdPts.length && !wr && !fra) out.push(["IEEE C57.104 (1-р нөхцөл)", "H₂ 100, CH₄ 120, C₂H₂ 1, C₂H₄ 50 ppm"], ["IEC 60076-3 PD хязгаар", "≤ 100 пК (1.2·U_r/√3)"]);
      return out;
    },
    busy: () => smpT >= 0 || gcT >= 0 || pdRun >= 0 || wrT >= 0 || fraT >= 0,
    snap: () => ({ hid, revealed }),
    load(s) { if (!s) return; if (s.hid && CASES[s.hid]) hid = s.hid; revealed = !!s.revealed; dirty = true; },
  };
  let pdT = 0, fraMode = "ref";
  function untank() { tr.inner.visible = false; if (tr.tankM.transparent) { tr.tankM.transparent = false; tr.tankM.opacity = 1; tr.tankM.depthWrite = true; tr.tankM.needsUpdate = true; } }
  const gS = gate(6), gP = gate(15);
  function check() {
    const c = cs(), key = X.p.case === "rnd" ? hid : X.p.case, ok = X.p.verdict === key, done = Object.values(res).filter(Boolean).length;
    if (done < 2) { X.note("Дор хаяж 2 аргаар (DGA, PD, R, SFRA) нотолгоо цуглуул", true); return; }
    revealed = true; tr.inner.visible = true; tr.tankM.transparent = true; tr.tankM.opacity = 0.35; tr.tankM.depthWrite = false; tr.tankM.needsUpdate = true; if (c.at) hot.position.set(...c.at);
    const ev = [res.dga ? `DGA → ${res.dga}` : "DGA —", res.pd ? `PD → ${{ void: "хөндийн PD", float: "хөвөгч потенциал", noise: "зөвхөн гадны титэм", none: "PD алга" }[res.pd]}` : "PD —", res.wr ? `R → ${{ ok: "хэвийн", contact: "контактын эсэргүүцэл", turns: "эргэлтийн өөрчлөлт" }[res.wr]}` : "R —", res.sfra ? `SFRA → ${{ ok: "хэвийн", def: "хэв гажилт", core: "хүрээ / эргэлтийн БЗ (бага f)" }[res.sfra]}` : "SFRA —"];
    X.row(["Дүгнэлт", CASES[X.p.verdict].n, "", "", "", ok ? "✓ ЗӨВ" : `✗ Жинхэнэ: ${c.n}`]); X.step(8); X.step(4);
    X.result(`<b>${ok ? "✓ Зөв оношиллоо!" : "✗ Буруу дүгнэлт."}</b> Жинхэнэ гэмтэл: <b>${c.n}</b>.<br>Нотолгоо: ${ev.join(" · ")}.<br>` +
      ({ ok: "Бүх үзүүлэлт хэвийн — дараагийн төлөвлөгөөт DGA 12 сарын дараа.", pd: "H₂ давамгай, CH₄/H₂ &lt; 0.1, PRPD-д хоёр хагаст тэгш хэмтэй хээ — цаасан тусгаарлагын хөндий/хийн бөмбөлөг. Тосыг вакуумаар боловсруулж, PD-г дахин хэмжинэ.",
        t1: "CH₄, C₂H₆ давамгай, CO₂/CO &lt; 3 — цаас хэт халсан (хэт ачаалал, хөргөлт муу). Ачааллыг хязгаарлаж хөргөлтийг шалгана, фуран шинжилгээ.",
        t2: "C₂H₄ өссөн (T2) ба B фазын тодорхой салаанд R өссөн — OLTC-ийн контакт шатсан. Сэлгэгчийг задалж контактыг солино.", t3: "C₂H₄ ≫ C₂H₆ (T3), SFRA-ийн бага давтамж бага зэрэг өөрчлөгдсөн — хүрээний олон цэгийн газардуулга/эргэх гүйдэл. Хүрээний газардуулгын тусгаарлагыг (2.5 кВ) шалгана.",
        d1: "C₂H₂ ба H₂, PRPD-д тогтмол амплитудтай хос — хөвөгч потенциалтай метал хэсэг (сул боолт, экран). Дотоод үзлэг хийнэ.", d2: "C₂H₂, H₂, C₂H₄ их (D2), C фазын R бага зэрэг буурч SFRA-ийн &lt; 2 кГц хэсэг огцом өөрчлөгдсөн — эргэлтийн богино залгаа. Трансформаторыг яаралтай ажиллагаанаас гаргана!",
        def: "DGA хэвийн боловч A фазын SFRA-ийн дунд давтамжид резонансууд шилжсэн (R_MF бага) — БЗ-ны гүйдлийн механик хүчээр ороомог хэв гажсан. Богино залгааны эсэргүүцэл (Z_k)-ийг хэмжиж, задалж шалгана." }[key] || ""));
    if (!ok) X.note(`Жинхэнэ: ${c.n}`, true); else X.note("Зөв оношиллоо!");
  }
  return I;
};

L.sim("hv", (X, mode, sub) => (ME[mode] || ME.line)(X, sub));
})();
