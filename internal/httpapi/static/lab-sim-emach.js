/* surgalt.mn — лабораторийн хөдөлгүүр «emach»: цахилгаан машин, хэлхээ, хэмжилт, цахилгаан соронзон орон (их сургуулийн «Цахилгааны инженерчлэл»).
   syn   — синхрон генератор: сүлжээнд залгах (синхроноскоп, харанхуй чийдэн, таслуурын урьдчилах өнцөг, буруу залгалтын гүйдлийн цохилт),
           савлалтын тэгшитгэл (2H·dω/dt = Pm − Pe − D·Δω), P = E·U/X·sin δ, V-муруй, P–Q диаграмм (статор, ротор, тогтворжилт, турбин), AVR, БЗ
   dc    — тогтмол гүйдлийн машин: бие даасан / зэрэгцээ / цуваа / холимог өдөөлт, ХЯ-ын ба гадаад шинж, өөрөө өдөөгдөх (критик R), n(M),
           хурд тохируулах (U_a, Φ сулруулах, якорийн реостат), асаах реостат, якорийн урвал, алдагдал ба η
   ac    — хувьсах гүйдлийн RLC хэлхээ: цуваа / зэрэгцээ (ороомог ∥ C) / cos φ сайжруулах; эргэх фазор, осциллограм, Z(f), резонанс, Q, P-Q-S
   3ph   — гурван фазын систем: Y₀ / Y / Δ, тэгш бус ачаалал, нейтралын гүйдэл, тэг цэгийн шилжилт, фазын дараалал, Арон, фаз тасралт
   meas  — цахилгаан хэмжилт: нарийвчлалын анги, шунт, нэмэлт эсэргүүцэл, A/V холболтын аргын алдаа, Уитстоны гүүр, ваттметр + тоолуур,
           хэмжилтийн тодорхойгүй байдал (GUM: A ба B төрөл)
   field — 2D Лапласын тэгшитгэл (FDM, Гаусс–Зейдель/SOR, хувьсах ε): хавтгай, коаксиал, үзүүр–хавтгай; Био–Савар (зэрэгцээ дамжуулагч),
           соронзон хэлхээ (MMF, магнит эсэргүүцэл, агаарын завсар, B–H ханалт)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Хэмжилтийн шуугиан — сийдтэй санамсаргүй тоо.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай дахин зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, SQ3 = Math.sqrt(3), SQ2 = Math.SQRT2, MU0 = 4e-7 * Math.PI, EPS0 = 8.854e-12, DEG = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const eng = (v, u = "", d = 3) => { if (!Number.isFinite(v)) return "—"; const a = Math.abs(v), P = [[1e9, "Г"], [1e6, "М"], [1e3, "к"], [1, ""], [1e-3, "м"], [1e-6, "мк"], [1e-9, "н"]]; for (const [m, s] of P) if (a >= m * 0.9995 || m === 1e-9) return `${+(v / m).toPrecision(d)} ${s}${u}`; return `${v} ${u}`; };
const wrap = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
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
const cabs = (a) => Math.hypot(a[0], a[1]), carg = (a) => Math.atan2(a[1], a[0]), cpol = (m, a) => [m * Math.cos(a), m * Math.sin(a)];
const cconj = (a) => [a[0], -a[1]], csc = (a, k) => [a[0] * k, a[1] * k];
const cinv = (a) => cdiv([1, 0], a);

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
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
  const yt = o.yt || (o.logy ? [1e-8, 1e-6, 1e-4, 0.01, 1, 100].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  const lc = dk ? "#94a3b8" : "#475569";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lc; c.fillText(o.logy ? v.toExponential(0) : String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lc; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || !Number.isFinite(p[0])) { pen = false; continue; } if (pen) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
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
// өргөнд багтаах текст: фонтыг шаардлагатай бол жижигрүүлнэ
function fitTxt(c, s, x, y, maxW, fs, w = 700, col = "#0f172a") { c.font = F(fs, w); const m = c.measureText(s).width; txt(c, s, x, y, { f: F(m > maxW ? Math.max(12, fs * maxW / m) : fs, w), c: col }); }
// chip-үүдийг мөрөөр байрлуулж, maxX-ээс хэтрэхэд дараагийн мөрөнд шилжүүлнэ
function chips(c, list, x, y, fs, maxX) { let xx = x; for (const [s, col] of list) { c.font = F(fs, 800); const w = c.measureText(s).width + fs; if (xx > x && xx + w > maxX) { xx = x; y += fs * 1.8; } chip(c, s, xx, y, col, "#fff", fs); xx += w + fs * 0.5; } return y; }
// фазорын сум (канвас): (x0,y0) → (x1,y1)
function arrow(c, x0, y0, x1, y1, col, w = 4, lbl, o = {}) {
  const dx = x1 - x0, dy = y1 - y0, L0 = Math.hypot(dx, dy); if (!(L0 > 1)) return;
  const ux = dx / L0, uy = dy / L0, hl = Math.min(o.hl || w * 4.2, L0 * 0.5);
  c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.setLineDash(o.dash || []); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - ux * hl * 0.8, y1 - uy * hl * 0.8); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - ux * hl - uy * hl * 0.45, y1 - uy * hl + ux * hl * 0.45); c.lineTo(x1 - ux * hl + uy * hl * 0.45, y1 - uy * hl - ux * hl * 0.45); c.closePath(); c.fill();
  if (lbl) txt(c, lbl, x1 + ux * 14 + (o.ox || 0), y1 + uy * 14 + (o.oy || 0), { f: F(o.fs || 26, 800), c: col, a: "center", halo: o.halo || "#ffffff" });
}
// өнгөний шкал (jet-тэй төстэй, тодорхой): t ∈ [0,1] → [r,g,b]
const JET = [[0, 30, 64, 175], [0.25, 37, 150, 235], [0.5, 120, 210, 140], [0.75, 250, 204, 21], [1, 220, 38, 38]];
function cmap(t) { t = clamp(fin(t), 0, 1); for (let i = 1; i < JET.length; i++) if (t <= JET[i][0]) { const a = JET[i - 1], b = JET[i], k = (t - a[0]) / (b[0] - a[0] || 1); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; } return [220, 38, 38]; }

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
  return { g, m, set(on, hx) { const c = hx || hex; const v = typeof on === "number" ? clamp(on, 0, 1.5) : (on ? 1 : 0); if (st === v && hc === c) return; st = v; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = v > 0.01 ? (o.ei || 1.6) * v : 0.02; } };
}
// самбарын аналог хэмжүүр: {g, set(0..1)} — нүүр +z, канвасыг нэг удаа зурна; o.zero — төв тэгтэй (гальванометр)
function meter(X, title, o = {}) {
  const w = o.w || 0.9, h = o.h || 0.75, g = new T.Group();
  const fr = X.box(w, h, 0.18, o.frame || "#1f2937", { r: 0.5 }); fr.position.set(0, -h / 2, -0.095); g.add(fr);
  const [cv, c] = canvas(256, 214); c.fillStyle = "#fbfbf5"; c.fillRect(0, 0, 256, 214);
  c.translate(128, 170); c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 118, -Math.PI * 0.8, -Math.PI * 0.2); c.stroke();
  const sc = o.scale || [0, 1], n = o.div || 10;
  for (let i = 0; i <= n * 5; i++) { const a = -Math.PI * 0.8 + (i / (n * 5)) * Math.PI * 0.6, l = i % 5 ? 8 : 16; c.lineWidth = i % 5 ? 1.2 : 2.4; c.beginPath(); c.moveTo(Math.cos(a) * 118, Math.sin(a) * 118); c.lineTo(Math.cos(a) * (118 - l), Math.sin(a) * (118 - l)); c.stroke(); }
  c.font = F(17, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= n; i += 2) { const a = -Math.PI * 0.8 + (i / n) * Math.PI * 0.6, v = sc[0] + (sc[1] - sc[0]) * i / n; c.fillText(String(+v.toPrecision(3)), Math.cos(a) * 86, Math.sin(a) * 86); }
  if (o.red != null) { const a = -Math.PI * 0.8 + o.red * Math.PI * 0.6; c.strokeStyle = "#dc2626"; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 112, a, -Math.PI * 0.2); c.stroke(); }
  c.font = F(o.tf || 26, 800); c.fillText(title, 0, -36); if (o.sub) { c.font = F(13, 700); c.fillText(o.sub, 0, -10); }
  const face = new T.Mesh(new T.PlaneGeometry(w * 0.9, h * 0.9), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.005; g.add(face);
  const pv = new T.Group(); pv.position.set(0, -h * 0.45 + h * 0.9 * (44 / 214), 0.012); g.add(pv);
  const ng = new T.BoxGeometry(0.012, h * 0.62, 0.004); ng.translate(0, h * 0.31, 0);
  const needle = new T.Mesh(ng, X.mat("#b91c1c", { r: 0.4 })); pv.add(needle);
  let lastA = 99;
  return { g, set(f) { const a = 0.3 * Math.PI * (1 - 2 * clamp(fin(f), -0.03, 1.04)); if (Math.abs(a - lastA) > 1e-4) { lastA = a; needle.rotation.z = a; } } };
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
// фарфор изолятор (ребертэй): өндөр h
function bushing(X, h, r = 0.08, hex = "#8a5a3c") {
  const pts = [[0.001, 0]], n = Math.max(3, Math.round(h / (r * 1.3)));
  for (let i = 0; i < n; i++) { const y0 = h * i / n, y1 = h * (i + 0.5) / n; pts.push([r, y0], [r * 1.9, y0 + (y1 - y0) * 0.45], [r * 1.9, y0 + (y1 - y0) * 0.7], [r, y1]); }
  pts.push([r * 0.7, h], [0.001, h]);
  const g = new T.Group(); g.add(X.lathe(pts, hex, { r: 0.25, seg: 18 }));
  const cap = X.cyl(r * 0.55, r * 0.55, r * 1.6, "#c8ccd2", { m: 0.85, r: 0.25, seg: 12 }); cap.position.y = h; g.add(cap);
  return g;
}
// гүйдлийн «импульс» (зам дагуу хөдлөх бөмбөлгүүд): {mesh, set(on, speed), tick(dt)} — нэг InstancedMesh
function pulses(X, pts, n = 24, r = 0.07, hex = "#fde047") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), basic(X, { c: hex, op: 0.95, add: true }), n);
  im.renderOrder = 5; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1) { on = o; sp = s; },
    tick(dt) { if (!on) { if (P._v) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; P._v = false; } return; }
      P._v = true; ph = ((ph + dt * sp) % 1 + 1) % 1;
      for (let i = 0; i < n; i++) { const d = ((i / n + ph) % 1) * tot, p = at(d); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } return P;
}
// дугуй заалттай багаж (синхроноскоп г.м): канвас нүүр + эргэх зүү; {g, set(angle рад), face}
function dial(X, d, draw, o = {}) {
  const g = new T.Group(), [cv, c] = canvas(320, 320); draw(c, 320);
  const body = X.cyl(d * 0.56, d * 0.56, 0.12, o.frame || "#111827", { seg: 32 }); body.rotation.x = Math.PI / 2; g.add(body);
  const face = new T.Mesh(new T.CircleGeometry(d * 0.5, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.125; g.add(face);
  const ng = new T.BoxGeometry(0.03, d * 0.42, 0.01); ng.translate(0, d * 0.19, 0);
  const nd = new T.Mesh(ng, X.mat(o.needle || "#dc2626", { r: 0.4 })); nd.position.z = 0.14; g.add(nd);
  const hub = X.cyl(0.04, 0.04, 0.03, "#111827", { seg: 12 }); hub.rotation.x = Math.PI / 2; hub.position.z = 0.135; g.add(hub);
  return { g, needle: nd, set(a) { nd.rotation.z = -fin(a); } };
}
// терминал (клемм): өнгөт бариул
function post(X, hex = "#dc2626") { const g = new T.Group(); g.add(X.cyl(0.06, 0.07, 0.1, "#9ca3af", { m: 0.8, seg: 12 })); const k = X.cyl(0.07, 0.07, 0.12, hex, { seg: 14 }); k.position.y = 0.1; g.add(k); return g; }
// схемийн тэмдэглэгээ (канвас): эсэргүүцэл, ороомог, конденсатор, багаж, эх үүсвэр
const SCH = {
  wire(c, pts, col = "#0f172a", w = 3) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); },
  dot(c, x, y, col = "#0f172a") { c.fillStyle = col; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); },
  res(c, x, y, horiz, lbl, col = "#0f172a", hl) { c.save(); c.translate(x, y); if (!horiz) c.rotate(Math.PI / 2); c.fillStyle = hl || "#ffffff"; c.fillRect(-30, -11, 60, 22); c.strokeStyle = col; c.lineWidth = 3; c.strokeRect(-30, -11, 60, 22); c.restore(); if (lbl) txt(c, lbl, x + (horiz ? 0 : 20), y + (horiz ? -26 : 0), { f: F(23, 800), a: horiz ? "center" : "left", c: col }); },
  ind(c, x, y, horiz, lbl, col = "#0f172a") { c.save(); c.translate(x, y); if (!horiz) c.rotate(Math.PI / 2); c.fillStyle = "#ffffff"; c.fillRect(-32, -12, 64, 14); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 4; i++) c.arc(-24 + i * 16, 0, 8, Math.PI, 0); c.stroke(); c.restore(); if (lbl) txt(c, lbl, x + (horiz ? 0 : 20), y + (horiz ? -26 : 0), { f: F(23, 800), a: horiz ? "center" : "left", c: col }); },
  cap(c, x, y, horiz, lbl, col = "#0f172a") { c.save(); c.translate(x, y); if (!horiz) c.rotate(Math.PI / 2); c.fillStyle = "#ffffff"; c.fillRect(-7, -16, 14, 32); c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(-6, -16); c.lineTo(-6, 16); c.moveTo(6, -16); c.lineTo(6, 16); c.stroke(); c.restore(); if (lbl) txt(c, lbl, x + (horiz ? 0 : 22), y + (horiz ? -28 : 0), { f: F(23, 800), a: horiz ? "center" : "left", c: col }); },
  inst(c, x, y, s, col = "#1d4ed8", r = 20) { c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); txt(c, s, x, y + 1, { f: F(r, 800), a: "center", c: col }); },
  src(c, x, y, s = "~", col = "#0f172a") { c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); txt(c, s, x, y + 1, { f: F(22, 800), a: "center", c: col }); },
};

const ME = {};

/* ======================= syn — синхрон генератор ======================= */
ME.syn = (X) => {
  const GEN = {
    lab: { n: "Лабораторийн СГ 5 кВА, 400 В, 4 туйлт (1500 эрг/мин)", S: 5e3, U: 400, p: 2, Xd: 1.15, Xdd: 0.22, Xt: 0.08, H: 1.2, If0: 1.1, cos: 0.8, kv: false, plate: "СГ-5 · 5 кВА · 400 В · 1500 эрг/мин · cos φ 0.8" },
    tg: { n: "ТВФ-120-2 турбогенератор 150 МВА, 10.5 кВ (2 туйлт)", S: 150e6, U: 10500, p: 1, Xd: 1.9, Xdd: 0.19, Xt: 0.105, H: 4.5, If0: 620, cos: 0.8, kv: true, plate: "ТВФ-120-2 · 150 МВА · 10.5 кВ · 3000 эрг/мин" },
  };
  const gen = () => GEN[X.p.gen] || GEN.lab, R = rng(5021), Kocc = 0.15;
  const occ = (If) => Math.max(0, If) * (1 + Kocc) / (1 + Kocc * Math.max(0, If)), ifOf = (E) => Math.max(0, E) / Math.max(0.05, 1 + Kocc - Kocc * E);
  const Xs = () => gen().Xd + gen().Xt, D = () => 0.3 * Math.sqrt(2 * gen().H * W0), W0 = TAU * 50;
  const Us = () => (+X.p.Us / 100) * (X.p.fault === "sag" ? 0.8 : 1), In = () => gen().S / (SQ3 * gen().U);
  const Eq = (P, Q, U = Us()) => { const x = Xs(); return Math.hypot(U + x * Q / U, x * P / U); }; // E for given (P, Q) at the grid bus
  const Erat = () => Eq(gen().cos, Math.sqrt(1 - gen().cos ** 2), 1);
  const st = { sync: false, df: -0.6, th: 2.2, d: 0, dw: 0, E: 0.04, If: 1, Pm: 0, t: 0, cbT: -1, sc: 0, slip: 0, auto: false, avr: false, oc: 0, last: null, ifc: 1 };
  let test = "sync", vrec = [], pqrec = [], trace = [], beat = [], bT = 0, ovT = 0, dirty = true, pdT = 0;
  const g10 = gate(10), g5 = gate(5);

  /* ---- 3D: турбоагрегат, синхрончлолын самбар, таслуур, сүлжээ ---- */
  const bed = X.box(10.6, 0.35, 2.3, "#3a4450", { m: 0.4, r: 0.5 }); X.add(bed, -2.6, 0, 0.5); X.tag(bed, "Турбоагрегатын суурь (бетон тавцан, анкер)");
  const AY = 1.55, gx0 = -4.2, gx1 = -0.9;
  const turb = X.lathe([[0.001, 0], [0.55, 0], [0.62, 0.3], [0.9, 1.4], [1.05, 2.4], [1.05, 2.8], [0.5, 2.95], [0.001, 2.95]], "#64748b", { r: 0.4, m: 0.5 });
  turb.rotation.z = Math.PI / 2; turb.position.set(gx0 - 0.4, AY, 0.5); X.g.add(turb); X.tag(turb, "Уурын турбин (ӨД–ДД цилиндр): Pm = хавхлагын нээлтээр (хурдны регулятор, droop 4–5 %)");
  const sv = X.cyl(0.32, 0.32, 0.9, "#b45309", { m: 0.4, seg: 18 }); X.add(sv, -6.4, AY + 0.7, -0.1); X.tag(sv, "Турбины зогсоох–тохируулах хавхлага");
  X.add(X.tube([[-6.4, AY + 1.6, -0.1], [-6.4, AY + 2.2, -0.1], [-5.4, AY + 2.2, 0.5], [-5.4, AY + 0.9, 0.5]], 0.12, "#9a3412", { r: 0.5 }));
  const stM = own(X, "#3f6f8f", { r: 0.45, m: 0.35 });
  const stator = X.cyl(1.05, 1.05, gx1 - gx0, stM, { seg: 40 }); stator.rotation.z = -Math.PI / 2; stator.position.set(gx0, AY, 0.5); X.g.add(stator);
  X.tag(stator, "Турбогенераторын статор: устөрөгч/усны хөргөлттэй 3 фазын ороомог; ротор — 2 туйлт цилиндр (өдөөлтийн ороомогтой)");
  [gx0 - 0.12, gx1].forEach((x) => { const e = X.cyl(0.95, 1.08, 0.12, "#2f5670", { seg: 40, m: 0.4 }); e.rotation.z = -Math.PI / 2; e.position.set(x, AY, 0.5); X.g.add(e); });
  const cooler = X.box(2.4, 0.4, 1.1, "#475569", { m: 0.3 }); X.add(cooler, (gx0 + gx1) / 2, AY + 0.95, 0.5); X.tag(cooler, "Газ хөргөгч (H₂ → ус)");
  const plate = X.text(gen().plate, { w: 2.4, size: 40, color: "#0f172a", bg: "#e5e7eb" }); plate.position.set((gx0 + gx1) / 2, AY - 0.25, 1.56); X.g.add(plate);
  const tbox = X.box(0.9, 0.5, 0.6, "#334155"); X.add(tbox, -2.0, 0.35, 1.55); X.tag(tbox, "Гаргалгааны хайрцаг (U, V, W + нейтраль), гүйдлийн трансформаторууд");
  const exc = X.cyl(0.55, 0.55, 1.0, "#1f2937", { seg: 28, m: 0.4 }); exc.rotation.z = -Math.PI / 2; exc.position.set(-0.55, AY, 0.5); X.g.add(exc); X.tag(exc, "Өдөөгч (брашгүй / тиристорын): I_f-ийг AVR удирдана");
  const shaft = new T.Group(); shaft.position.set(0.7, AY, 0.5); X.g.add(shaft);
  const fan = X.cyl(0.42, 0.42, 0.08, "#9ca3af", { seg: 6, m: 0.6 }); fan.rotation.z = -Math.PI / 2; shaft.add(fan);
  const mk = X.box(0.1, 0.38, 0.1, "#facc15"); mk.position.set(0.05, 0.2, 0); shaft.add(mk);
  const cpl = new T.Group(); cpl.position.set(gx0 - 0.25, AY, 0.5); X.g.add(cpl); const cc = X.cyl(0.38, 0.38, 0.22, "#f59e0b", { seg: 16 }); cc.rotation.z = -Math.PI / 2; cpl.add(cc); const ck = X.box(0.06, 0.2, 0.42, "#111827"); ck.position.y = 0.25; cpl.add(ck);
  // синхрончлолын самбар
  const pnl = X.box(4.6, 3.6, 0.45, "#cbd5e1", { r: 0.6 }); X.add(pnl, 3.3, 0, -2.0); X.tag(pnl, "Синхрончлолын самбар (ANSI 25): синхроноскоп, давхар вольтметр, давхар давтамжметр, харанхуй чийдэн");
  const PZ = -1.77;
  const sco = dial(X, 1.2, (c, S) => { c.fillStyle = "#fefce8"; c.fillRect(0, 0, S, S); c.translate(S / 2, S / 2); c.strokeStyle = "#111827"; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 140, 0, TAU); c.stroke();
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; c.lineWidth = i % 3 ? 2 : 4; c.beginPath(); c.moveTo(Math.sin(a) * 140, -Math.cos(a) * 140); c.lineTo(Math.sin(a) * (i % 3 ? 128 : 116), -Math.cos(a) * (i % 3 ? 128 : 116)); c.stroke(); }
    c.fillStyle = "#16a34a"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 112, -Math.PI / 2 - 0.17, -Math.PI / 2 + 0.17); c.closePath(); c.fill();
    c.fillStyle = "#111827"; c.font = F(26, 800); c.textAlign = "center"; c.fillText("ХУРДАН ↻", 0, 62); c.fillText("↺ УДААН", 0, -50); c.font = F(20, 800); c.fillText("SYNCHROSCOPE", 0, 96); }, {});
  X.add(sco.g, 1.9, 2.6, PZ); X.tag(sco.g, "Синхроноскоп: зүү нь фазын зөрүү θ-г заана, эргэлтийн хурд = |Δf|; ↻ — генератор хурдан");
  const mVg = meter(X, "V", { sub: "генератор", scale: [0, 120], red: 1.0 / 1.2 }), mVs = meter(X, "V", { sub: "сүлжээ", scale: [0, 120] });
  mVg.g.position.set(3.2, 3.15, PZ); mVs.g.position.set(4.25, 3.15, PZ); X.g.add(mVg.g, mVs.g);
  const fscr = X.screen(2.0, 0.55, { px: 400, bg: "#111827", fg: "#fde047" }); fscr.mesh.position.set(3.7, 2.05, PZ + 0.01); X.g.add(fscr.mesh); X.tag(fscr.mesh, "Давхар давтамжметр, Гц");
  const lamps = [0, 1, 2].map((i) => { const l = lamp(X, "#fbbf24", 0.13, { ei: 2.4 }); l.g.position.set(1.5 + i * 0.45, 1.45, PZ); X.g.add(l.g); return l; });
  X.tag(lamps[1].g, "Харанхуй чийдэнгийн арга: гурвуулаа зэрэг унтарвал фаз давхцсан; ээлжлэн эргэвэл — фазын дараалал буруу");
  const lCB = lamp(X, "#dc2626", 0.1), lCBo = lamp(X, "#16a34a", 0.1), lAVR = lamp(X, "#3b82f6", 0.08), lTrip = lamp(X, "#f97316", 0.08);
  [[lCB, 3.2], [lCBo, 3.55], [lAVR, 4.2], [lTrip, 4.6]].forEach(([l, x]) => { l.g.position.set(x, 1.4, PZ); X.g.add(l.g); });
  const ptxt = X.text("Q1 залгаатай · Q1 салгаатай · AVR · Хамгаалалт", { w: 2.2, size: 30, color: "#0f172a" }); ptxt.position.set(3.9, 1.1, PZ + 0.01); X.g.add(ptxt);
  const sw = new T.Group(); sw.position.set(2.2, 0.75, PZ); X.g.add(sw); const swb = X.cyl(0.16, 0.16, 0.08, "#111827", { seg: 16 }); swb.rotation.x = Math.PI / 2; sw.add(swb); const swh = X.box(0.08, 0.36, 0.1, "#dc2626"); swh.position.z = 0.08; sw.add(swh);
  X.tag(sw, "Таслуурын удирдлагын түлхүүр (залгах / салгах)", () => I.onAction("close"));
  // таслуур, шин, сүлжээ (блок трансформатор)
  const cb = cabinet(X, 1.3, 2.6, 1.1, "#d4d9df"); X.add(cb, 6.6, 0, -1.6); X.tag(cb, "Генераторын таслуур Q1 (SF₆/вакуум), хаах хугацаа ≈ 80 мс");
  const cbW = X.text("Q1", { w: 0.5, size: 60, color: "#111827" }); cbW.position.set(6.6, 2.2, -1.04); X.g.add(cbW);
  const xf = X.box(1.6, 1.5, 1.2, "#5b6b78", { m: 0.25 }); X.add(xf, 6.6, 0, 1.4); X.tag(xf, "Блок трансформатор 10.5/110 кВ (X_т) → хязгааргүй хүчин чадалтай сүлжээ");
  [-0.45, 0, 0.45].forEach((dx) => { const b = bushing(X, 0.8, 0.07); b.position.set(6.6 + dx, 1.5, 1.4); X.g.add(b); });
  const grid = X.text("Сүлжээ 110 кВ · 50 Гц", { w: 2.0, size: 40, color: "#ffffff", bg: "#1e3a8a" }); grid.position.set(6.6, 2.75, 1.4); X.g.add(grid);
  const busP = [[-2.0, 0.85, 1.55], [-2.0, 0.85, 2.4], [5.6, 0.85, 2.4], [5.6, 0.85, -0.6], [6.0, 0.85, -0.6]];
  for (let i = 0; i + 1 < busP.length; i++) { const r = rod(X, 0.06, "#b45309", { m: 0.7 }); seg(r, ...busP[i], ...busP[i + 1]); X.g.add(r); }
  const pl = pulses(X, busP, 26, 0.07, "#fde047"); X.g.add(pl.mesh);
  const bd = board(X, 5.8, 2.6, { px: 1100, y: 2.9 }); X.add(bd.g, -3.0, 0, -2.6); X.tag(bd.g, "HMI: фазорын диаграмм ба u_г, u_с, Δu осциллограм");
  const lbG = X.label("", [-2.6, AY + 1.6, 0.5]);

  /* ---- тооцоо ---- */
  // одоогийн ажлын цэг (pu): синхрон үед фазор, үгүй бол хоосон явалт
  function opNow() {
    const x = Xs(), u = Us(), E = st.E, gg = gen();
    if (!st.sync) { const Ug = E * (1 + st.df / 50); return { P: 0, Q: 0, I: 0, Ut: Ug, Ug, d: st.th, pf: 1, E }; }
    const Ec = cpol(E, st.d), Iph = st.sc > 0 ? cdiv(Ec, C(0, gg.Xd + gg.Xt * 0.02)) : cdiv(csub(Ec, C(u, 0)), C(0, x)), S = cmul(st.sc > 0 ? C(0, 0) : C(u, 0), cconj(Iph));
    const Ut = st.sc > 0 ? cmul(Iph, C(0, gg.Xt * 0.02)) : cadd(C(u, 0), cmul(Iph, C(0, gg.Xt))), Su = cmul(Ut, cconj(Iph));
    const Ia = cabs(Iph), P = st.sc > 0 ? 0 : E * u / x * Math.sin(st.d), Q = st.sc > 0 ? 0 : (E * u * Math.cos(st.d) - u * u) / x;
    return { P, Q, I: Ia, Ut: cabs(Ut), Ug: cabs(Ut), d: st.d, pf: Ia > 1e-4 ? Su[0] / Math.max(1e-6, cabs(Su)) : 1, E, Iph, UtC: Ut };
  }
  function vCurve(P) { const x = Xs(), u = Us(), pts = [], e0 = Math.max(0.05, P * x / u * 1.0005); for (let i = 0; i <= 50; i++) { const E = e0 + (2.95 - e0) * i / 50, d = P > 0 ? Math.asin(clamp(P * x / (E * u), -1, 1)) : 0, I = cabs(csub(cpol(E, d), C(u, 0))) / x; pts.push([ifOf(E) * gen().If0, I * In()]); } return pts; }
  const locus = (q) => { const pts = []; for (let i = 0; i <= 12; i++) { const P = i / 10, E = Eq(P, q * P); pts.push([ifOf(E) * gen().If0, Math.hypot(P, q * P) / Us() * In()]); } return pts; };
  function setChart() {
    const gg = gen(), u = Us(), x = Xs(), Pn = gg.cos, Pcur = st.sync ? Math.max(0, opNow().P) : +X.p.P / 100 * Pn;
    if (test === "vcurve") {
      X.chartCfg({ x: "I_f, А", y: "I_a, " + (gg.kv ? "кА" : "А"), type: "line", series: [{ n: "P=0", c: "#94a3b8" }, { n: "0.5Pн", c: "#2563eb" }, { n: "Pн", c: "#7c3aed" }, { n: "одоо", c: "#0f172a" }, { n: "cos φ=1", c: "#16a34a" }, { n: "", c: "#16a34a" }, { n: "", c: "#16a34a" }, { n: "δ=90°", c: "#dc2626" }, { n: "Бүртгэл", c: "#f59e0b" }], lines: [{ y: In() / (gg.kv ? 1e3 : 1), n: "Iн", c: "#94a3b8" }], xr: [0, 4 * gg.If0], yr: [0, 1.7 * In() / (gg.kv ? 1e3 : 1)] });
      const sc = gg.kv ? 1e-3 : 1, s = (pts) => pts.map((p) => [p[0], p[1] * sc]);
      [0, 0.5 * Pn, Pn, Pcur].forEach((P, i) => X.plotSet(i, s(vCurve(P))));
      X.plotSet(4, s(locus(0))); X.plotSet(5, s(locus(0.75))); X.plotSet(6, s(locus(-0.75)));
      const lim = []; for (let i = 0; i <= 12; i++) { const P = i / 10, E = P * x / u; lim.push([ifOf(E) * gg.If0, cabs(csub(cpol(E, Math.PI / 2), C(u, 0))) / x * In() * sc]); } X.plotSet(7, lim);
      X.plotSet(8, vrec.slice().sort((a, b) => a[0] - b[0]).map((p) => [p[0], p[1] * sc]));
    } else if (test === "pq") {
      const Er = Erat(), cQ = -u * u / x, rr0 = Er * u / x, stator = [], rotor = [], stab = [], uel = [];
      for (let i = 0; i <= 60; i++) { const a = -Math.PI / 2 + Math.PI * i / 60; stator.push([Math.sin(a), Math.cos(a)]); }
      for (let i = 0; i <= 60; i++) { const a = Math.PI * i / 60; const q = cQ + rr0 * Math.cos(a), p = rr0 * Math.sin(a); if (p >= 0 && Math.hypot(p, q) <= 1.06) rotor.push([q, p]); }
      for (let i = 0; i <= 40; i++) { const E = 0.25 + 2.4 * i / 40, Pm = E * u / x, P = 0.9 * Pm, d = Math.asin(clamp(P / Pm, 0, 1)), q = (E * u * Math.cos(d) - u * u) / x; if (P <= 1.05) stab.push([q, P]); }
      for (let i = 0; i <= 10; i++) { const p = i / 10; uel.push([-0.25 - 0.12 * p, p]); }
      X.chartCfg({ x: "Q, о.н. (← багадсан өдөөлт | хэтэрсэн →)", y: "P, о.н.", type: "line", series: [{ n: "Статор (Iн)", c: "#2563eb" }, { n: "Ротор (I_f max)", c: "#dc2626" }, { n: "Тогтворжилт", c: "#7c3aed" }, { n: "UEL", c: "#f59e0b" }, { n: "Ажлын цэг", c: "#0f172a" }, { n: "Бүртгэл", c: "#16a34a" }], lines: [{ y: Pn, n: "Турбин P_max", c: "#64748b" }, { x: 0, c: "#cbd5e1" }], xr: [-1.1, 1.1], yr: [0, 1.15] });
      X.plotSet(0, stator); X.plotSet(1, rotor); X.plotSet(2, stab); X.plotSet(3, uel); X.plotSet(4, trace); X.plotSet(5, pqrec.map((r) => [r[1], r[0]]));
    } else if (test === "pd") {
      const E = st.E, P1 = [], P2 = [], P3 = [];
      for (let i = 0; i <= 90; i++) { const d = i * 2; P1.push([d, E * u / x * Math.sin(d / DEG)]); P2.push([d, Erat() * u / x * Math.sin(d / DEG)]); P3.push([d, 0.5 * Erat() * u / x * Math.sin(d / DEG)]); }
      X.chartCfg({ x: "δ, °", y: "P, о.н.", type: "line", series: [{ n: "P(δ) одоо E", c: "#2563eb" }, { n: "E нэрлэсэн", c: "#94a3b8" }, { n: "0.5·E", c: "#cbd5e1" }, { n: "Ажлын цэг", c: "#dc2626" }], lines: [{ y: st.Pm, n: "P_т", c: "#16a34a" }, { x: 90, n: "δ = 90°", c: "#7c3aed" }], xr: [0, 180], yr: [0, Math.max(1.2, Erat() * u / x * 1.1)] });
      X.plotSet(0, P1); X.plotSet(1, P2); X.plotSet(2, P3); X.plotSet(3, trace);
    } else {
      X.chartCfg({ x: "t, с", y: "|ΔU|, о.н. (биений хүчдэл)", type: "line", series: [{ n: "|ΔU|", c: "#e11d48" }, { n: "Δf, Гц", c: "#2563eb" }], lines: [{ y: 0.05, n: "5 %", c: "#16a34a" }], yr: [-0.5, 2.3] });
      X.plotSet(0, beat.map((b) => [b[0], b[1]])); X.plotSet(1, beat.map((b) => [b[0], b[2]]));
    }
  }
  // таслуур залгах (хаах хугацаа 80 мс-ийн дараа)
  function doClose() {
    const gg = gen(), u = Us(), Ug = st.E * (1 + st.df / 50), seqBad = X.p.fault === "seq";
    const th = seqBad ? wrap(st.th + TAU / 3) : st.th, dU = cabs(csub(cpol(Ug, th), C(u, 0))), Ip = dU / (gg.Xdd + gg.Xt) * (seqBad ? 1.6 : 1), Tsh = Math.abs(Ug * u / (gg.Xdd + gg.Xt) * Math.sin(th));
    const okF = Math.abs(st.df) <= 0.067, okU = Math.abs(Ug - u) / u <= 0.05, okT = Math.abs(th) * DEG <= 10, ok = okF && okU && okT && !seqBad;
    const why = seqBad ? "фазын дараалал буруу!" : ok ? "синхрон ✓" : [!okF && "Δf", !okU && "ΔU", !okT && "θ"].filter(Boolean).join(", ") + " хэтэрсэн ✗";
    X.row([why, nf(st.df, 3), nf((Ug - u) / u * 100, 1), nf(th * DEG, 1), nf(0, 2), nf(0, 2), nf(Ip * In() * (gg.kv ? 1e-3 : 1), 2) + (gg.kv ? " кА" : " А") + " (цохилт)", nf(ifOf(st.E) * gg.If0, gg.kv ? 0 : 2)]);
    st.last = { ok, Ip, Tsh, th };
    if (seqBad || Ip > 3.5) { trip(`Буруу залгалт: гүйдлийн цохилт ${nf(Ip, 1)}·Iн, моментын цохилт ${nf(Tsh, 1)} о.н. — хамгаалалт таслав (ороомгийн гажилт, муфт эвдрэх аюул)`); X.result(`<b>Синхрончлол амжилтгүй:</b> ${why}. Цохилтын гүйдэл I″ ≈ ΔU/(X″d + Xт) = ${nf(dU, 2)}/${nf(gg.Xdd + gg.Xt, 2)} = <b>${nf(Ip, 1)}·Iн</b>.`); return; }
    st.sync = true; st.d = th; st.dw = st.df / 50; st.Pm = 0; X.step(2);
    X.note(ok ? `Q1 залгагдлаа: I″ ≈ ${nf(Ip, 2)}·Iн — зөөлөн синхрончлол` : `Q1 залгагдлаа, гэхдээ ${why}: I″ ≈ ${nf(Ip, 2)}·Iн, савлалт үүснэ`, !ok);
    X.result(ok ? `<b>Синхрончлол зөв:</b> Δf = ${nf(st.df, 3)} Гц, ΔU = ${nf((Ug - u) / u * 100, 1)} %, θ = ${nf(th * DEG, 1)}° → I″ = ${nf(Ip, 2)}·Iн (IEEE C50.13: Δf ≤ 0.067 Гц, ΔU ≤ 5 %, θ ≤ 10°).` : `<b>Нөхцөл хангагдаагүй залгалт:</b> ${why}; I″ = ${nf(Ip, 2)}·Iн, моментын цохилт ${nf(Tsh, 2)} о.н.`);
    X.act("close", { n: "Таслуур салгах", on: true }); setChart(); dirty = true;
  }
  function openCB(msg) { if (!st.sync) return; st.sync = false; st.df = clamp(st.dw * 50 + st.Pm * 1.8, -3, 4); st.th = st.d; st.Pm = 0; st.sc = 0; X.act("close", { n: "Таслуур залгах", on: false }); if (msg) X.note(msg); setChart(); dirty = true; }
  function trip(msg) { st.oc = 1; if (st.sync) openCB(); X.note(msg, true); X.act("close", { n: "Таслуур залгах", on: false }); dirty = true; }
  function record() {
    const o = opNow(), gg = gen();
    if (!st.sync) { X.note("Эхлээд генераторыг сүлжээнд залгана (V-муруй, P–Q зөвхөн синхрон үед)", true); return; }
    const Ia = o.I * In() * (1 + R.g() * 0.004), If = ifOf(st.E) * gg.If0 * (1 + R.g() * 0.003);
    vrec.push([If, Ia]); pqrec.push([o.P, o.Q]);
    X.row([test === "pq" ? "P–Q цэг" : "V-муруй", nf(0, 3), nf((o.Ut - 1) * 100, 1), nf(o.d * DEG, 1), nf(o.P, 3), nf(o.Q, 3), nf(Ia * (gg.kv ? 1e-3 : 1), 3), nf(If, gg.kv ? 0 : 3)]);
    X.step(vrec.length >= 5 ? 4 : 3); if (test === "pq") X.step(5);
    const Pv = vrec.length >= 4 ? vrec.reduce((a, b) => (b[1] < a[1] ? b : a)) : null;
    if (Pv) X.result(`V-муруйн минимум: I_f ≈ <b>${nf(Pv[0], gg.kv ? 0 : 2)} А</b>, I_a,min ≈ ${nf(Pv[1] * (gg.kv ? 1e-3 : 1), 3)} ${gg.kv ? "кА" : "А"} — cos φ = 1 цэг. Баруун тал — хэтэрсэн өдөөлт (Q > 0, индуктив гүйдэл өгнө), зүүн тал — багадсан (Q < 0).`);
    setChart();
  }
  function drawBoard() { bd.scr.set((c, W, H) => {
    const o = opNow(), u = Us(), gg = gen(); c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    // фазорын диаграмм
    const cx = 280, cy = H * 0.56, sc = 215 / Math.max(1.3, st.E, u);
    txt(c, st.sync ? "Фазорын диаграмм (генератор)" : "Ė_г эргэнэ (Δf), Ů_с тогтмол", 20, 32, { f: F(32, 800) });
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, u * sc, 0, TAU); c.stroke();
    const P = (z) => [cx + z[0] * sc, cy - z[1] * sc];
    if (st.sync && !st.sc) { const Ec = cpol(o.E, o.d), Us0 = C(u, 0), jXI = csub(Ec, Us0), Ip = o.Iph;
      arrow(c, cx, cy, ...P(Us0), "#2563eb", 5, "Ů_с"); arrow(c, cx, cy, ...P(Ec), "#dc2626", 5, "Ė"); arrow(c, ...P(Us0), ...P(Ec), "#7c3aed", 4, "jXİ", { dash: [8, 6] });
      arrow(c, cx, cy, ...P(csc(Ip, 0.9)), "#16a34a", 4, "İ");
      c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 60, -o.d, 0, o.d < 0); c.stroke(); txt(c, `δ = ${nf(o.d * DEG, 1)}°`, cx + 70, cy - 26 * Math.sign(o.d || 1), { f: F(20, 800) });
      txt(c, `φ = ${nf(Math.acos(clamp(o.pf, -1, 1)) * DEG * Math.sign(o.Q || 1), 1)}°`, cx - 220, cy + 120, { f: F(20, 800), c: "#16a34a" });
    } else { arrow(c, cx, cy, ...P(C(u, 0)), "#2563eb", 5, "Ů_с"); arrow(c, cx, cy, ...P(cpol(o.Ug, st.sync ? o.d : st.th)), "#dc2626", 5, "Ů_г"); arrow(c, ...P(C(u, 0)), ...P(cpol(o.Ug, st.sync ? o.d : st.th)), "#f59e0b", 3, "ΔU", { dash: [6, 5] }); }
    // осциллограм: u_г, u_с, Δu (0.1 с цонх)
    const x0 = 560, w = W - x0 - 16, y0 = 56, h = H * 0.52, fg = 50 + (st.sync ? st.dw * 50 : st.df), ph = st.sync ? st.d : st.th;
    const Sg = [], Ss = [], Sd = []; for (let i = 0; i <= 200; i++) { const t = i / 200 * 0.1, a = TAU * 50 * t, b = TAU * fg * t + ph; const ug = o.Ug * Math.sin(b), us = u * Math.sin(a); Sg.push([t * 1000, ug]); Ss.push([t * 1000, us]); Sd.push([t * 1000, ug - us]); }
    gplot(c, x0, y0, w, h, [{ pts: Ss, c: "#2563eb", w: 3 }, { pts: Sg, c: "#dc2626", w: 3 }, { pts: Sd, c: "#f59e0b", w: 2 }], { xr: [0, 100], yr: [-2.2, 2.2], xl: "t, мс", yl: "u, о.н.", fs: 24 });
    let yy = y0 + h + 42; const chipL = st.sync ? [[`P = ${nf(o.P * gg.S / (gg.kv ? 1e6 : 1e3), 1)} ${gg.kv ? "МВт" : "кВт"}`, "#2563eb"], [`Q = ${nf(o.Q * gg.S / (gg.kv ? 1e6 : 1e3), 1)} ${gg.kv ? "МВАр" : "кВАр"}`, o.Q >= 0 ? "#7c3aed" : "#f59e0b"], [`δ = ${nf(o.d * DEG, 1)}°`, Math.abs(o.d) > 1.22 ? "#dc2626" : "#16a34a"], [`cos φ = ${nf(o.pf, 3)}`, "#0f172a"]]
      : [[`Δf = ${nf(st.df, 3)} Гц`, Math.abs(st.df) <= 0.067 ? "#16a34a" : "#dc2626"], [`ΔU = ${nf((o.Ug - u) / u * 100, 1)} %`, Math.abs(o.Ug - u) / u <= 0.05 ? "#16a34a" : "#dc2626"], [`θ = ${nf(st.th * DEG, 0)}°`, Math.abs(st.th * DEG) <= 10 ? "#16a34a" : "#dc2626"]];
    yy = chips(c, chipL, x0, yy, 26, W - 10) + 50; txt(c, st.sync ? (st.sc > 0 ? "⚡ 3 фазын БЗ (Pe = 0) — ротор хурдасна" : X.p.avr === false && !st.avr ? "AVR: гараар (I_f)" : `AVR: U_т → ${nf(1, 2)} о.н.`) : st.auto ? "Автомат синхрончлогч ажиллаж байна…" : "Гараар синхрончлох: f, I_f-ээр тохируулна", x0, yy, { f: F(26, 700), c: "#334155" });
    txt(c, "u_с (цэнхэр) · u_г (улаан) · Δu", W - 20, y0 - 22, { f: F(22, 800), a: "right", c: "#475569" });
  }); }

  const I = {
    title: "Синхрон генератор: сүлжээнд залгах (синхроноскоп), V-муруй, P–Q чадлын диаграмм, чадлын өнцөг ба тогтворжилтын хязгаар, AVR",
    goal: "ДЦС-ын турбогенераторыг <b>сүлжээнд синхрончлох</b> (давтамж, хүчдэл, фазын тохирол — синхроноскоп ба харанхуй чийдэн), буруу залгалтын <b>гүйдлийн цохилтыг</b> үнэлэх; синхрон үед өдөөлтийн гүйдлээр реактив чадлыг удирдаж <b>V-муруй</b> байгуулах; ажлын цэгийг <b>P–Q диаграммын</b> хязгаартай (статор, ротор, тогтворжилт, турбин) харьцуулах; <b>P = E·U/X·sin δ</b> шинжээр статик тогтворжилтын хязгаарыг тодорхойлж, полюс гулсалт, БЗ-ны дараах савлалт, AVR-ийн үүргийг судлах.",
    kit: ["Синхрон генератор (лабораторийн 5 кВА / ТВФ-120-2 загвар)", "Хөтлөгч турбин (хурдны регулятор)", "Өдөөгч ба AVR", "Синхроноскоп, давхар вольтметр, давхар давтамжметр, харанхуй чийдэн", "Таслуур Q1 (хаах хугацаа 80 мс)", "Блок трансформатор → хязгааргүй сүлжээ", "Ваттметр, варметр, амперметр (статор ба өдөөлт)", "Осциллограф / HMI"],
    theory: "<p><b>Синхрончлолын нөхцөл</b> (IEEE C50.12/13): хүчдэл ΔU ≤ 0…+5 %, давтамж Δf ≤ 0.067 Гц (гулсалтын үе ≥ 15 с), фазын зөрүү θ ≤ ±10°, фазын дараалал ижил. Таслуур t<sub>cb</sub> ≈ 80 мс-д хаагдах тул команд <b>урьдчилах өнцөгөөр</b> өгнө: θ<sub>adv</sub> = 360°·Δf·t<sub>cb</sub>. Буруу залгалтын гүйдэл I″ ≈ |Ů<sub>г</sub> − Ů<sub>с</sub>|/(X″<sub>d</sub> + X<sub>т</sub>), |ΔU| = 2U·sin(θ/2): θ = 120° үед I″ ≈ 6·Iн, моментын цохилт гурван фазын БЗ-оос их.</p>" +
      "<p><b>Орлуулах схем:</b> Ė = Ů + jX<sub>s</sub>İ (R<sub>a</sub> ≪ X<sub>s</sub>). <b>Идэвхтэй чадал</b> P = E·U/X·sin δ, реактив Q = (E·U·cos δ − U²)/X, X = X<sub>d</sub> + X<sub>т</sub>. Статик тогтворжилтын хязгаар δ = 90°: P<sub>max</sub> = E·U/X; нөөцийн коэффициент K<sub>з</sub> = (P<sub>max</sub> − P)/P ≥ 20 % (хэвийн горимд).</p>" +
      "<p><b>Савлалтын тэгшитгэл:</b> 2H·dΔω/dt = P<sub>т</sub> − P<sub>э</sub> − D·Δω, dδ/dt = ω₀·Δω; синхрон хүчний коэффициент P<sub>s</sub> = E·U/X·cos δ → савлалтын давтамж f<sub>n</sub> = √(ω₀·P<sub>s</sub>/2H)/2π. δ > 180° — <b>полюс гулсалт</b> (ANSI 78 таслана).</p>" +
      "<p><b>V-муруй:</b> P = const үед I<sub>a</sub>(I<sub>f</sub>) — минимум нь cos φ = 1; I<sub>f</sub> ↑ → хэтэрсэн өдөөлт (сүлжээнд Q өгнө, гүйдэл хоцорно), I<sub>f</sub> ↓ → багадсан (Q авна) ба δ → 90° хязгаарт ойртоно.</p>" +
      "<p><b>P–Q диаграмм:</b> статорын дулаан — тойрог S = Sн; роторын дулаан — төв (0, −U²/X), радиус E<sub>max</sub>·U/X; практик тогтворжилт — P ≤ 0.9·P<sub>max</sub>(E); турбины хязгаар P ≤ Pн; багадсан өдөөлтийн хязгаар (UEL). <b>AVR</b> хүчдэлийг барина: I<sub>f</sub> = K<sub>p</sub>·e + K<sub>i</sub>∫e.</p>",
    safety: "Эргэх хэсэг, өндөр хүчдэлтэй гаргалгааг хаалттай байлгана; синхрончлолыг синхрон-шалгах реле (25) хамгаалалттай хийнэ; θ > 10°-д таслуур бүү залга; өдөөлтийн хэлхээг ачаалалтай үед тасалбал статорын хэт хүчдэл ба асинхрон горим үүснэ; генераторыг полюс гулсалтад байлгахгүй.",
    steps: ["Турбиныг эргүүлж давтамжийг 50 Гц-д ойртуулна (Δf ≤ 0.067 Гц)", "Өдөөлтөөр U_г = U_с болгож, синхроноскоп 12 цагт ойртоход Q1-ийг залгана", "Синхрон болсны дараа турбины чадлыг шатлан өсгөнө", "P = const үед I_f-ийг өөрчилж V-муруйн цэгүүдийг бүртгэнэ", "V-муруйн минимум (cos φ = 1) ба хэтэрсэн / багадсан өдөөлтийг тодорхойлно", "Ажлын цэгүүдийг P–Q диаграммын хязгаартай харьцуулна", "P-г өсгөж δ → 90° ба полюс гулсалтыг ажиглана; БЗ-ны дараах савлалт", "AVR-ийг асааж хүчдэл барих горимыг шалгана"],
    params: [
      { k: "gen", n: "Генератор", opts: Object.entries(GEN).map(([k, v]) => [k, v.n]), v: "lab" },
      { k: "test", n: "Туршилт", opts: [["sync", "Сүлжээнд залгах (синхрончлол)"], ["vcurve", "V-муруй"], ["pq", "P–Q чадлын диаграмм"], ["pd", "P–δ шинж, тогтворжилт"]], v: "sync" },
      { k: "f", n: "Турбины хурд → давтамж f_г", u: "Гц", min: 48.5, max: 51.5, step: 0.01, v: 49.4 },
      { k: "If", n: "Өдөөлтийн гүйдэл I_f (гараар)", u: "% I_f0", min: 0, max: 400, step: 1, v: 80 },
      { k: "P", n: "Турбины чадал P_т", u: "% Pн", min: 0, max: 130, step: 1, v: 0 },
      { k: "Us", n: "Сүлжээний хүчдэл U_с", u: "%", min: 90, max: 110, step: 0.5, v: 100 },
      { k: "fault", n: "Гэмтэл / горим", opts: [["none", "Байхгүй"], ["seq", "Фазын дараалал буруу (холболт)"], ["lof", "Өдөөлт алдагдах"], ["sag", "Сүлжээний хүчдэл 20 % унах"]], v: "none" },
    ],
    actions: [{ k: "close", n: "Таслуур залгах", icon: "zap", pri: true }, { k: "auto", n: "Автомат синхрончлогч", icon: "play" }, { k: "avr", n: "AVR асаах", icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "step", n: "P_т +10 %", icon: "plus" }, { k: "sc", n: "3ф БЗ 150 мс", icon: "fire" }],
    chart: { x: "t, с", y: "|ΔU|, о.н.", type: "line", series: [{ n: "|ΔU|", c: "#e11d48" }] },
    cols: ["Тэмдэглэл", "Δf, Гц", "ΔU, %", "θ/δ, °", "P, о.н.", "Q, о.н.", "I_a", "I_f, А"],
    view: { pos: [0.0, 8.6, 17.8], target: [0.0, 1.9, -0.6] },
    reset() {
      Object.assign(st, { sync: false, df: +X.p.f - 50, th: 2.2, d: 0, dw: 0, E: occ(+X.p.If / 100) + 0.04, Pm: 0, t: 0, cbT: -1, sc: 0, auto: false, avr: false, oc: 0, last: null, ifc: +X.p.If / 100 });
      vrec = []; pqrec = []; trace = []; beat = []; bT = 0; test = X.p.test;
      X.act("close", { n: "Таслуур залгах", on: false }); X.act("auto", { on: false }); X.act("avr", { n: "AVR асаах", on: false }); X.result(null); X.plotClear();
      setChart(); dirty = true;
    },
    onParam(k, v) {
      if (k === "gen") { X.clearRows(); I.reset(); X.note(gen().n); return; }
      if (k === "test") { test = v; trace = []; if ((v === "vcurve" || v === "pq" || v === "pd") && !st.sync) X.note("Эхлээд генераторыг сүлжээнд залгана (синхрончлол) — эсвэл «Автомат синхрончлогч»", true); if (v === "vcurve" && st.avr) X.note("V-муруйд AVR-ийг унтрааж I_f-ийг гараар өөрчилнө", true); }
      if (k === "f" && st.sync) X.note("Синхрон үед давтамжийг сүлжээ тогтооно — турбины хавхлага чадлыг (P_т) л өөрчилнө");
      if (k === "If" && st.avr) X.note("AVR асаалттай — I_f-ийг регулятор тогтооно", true);
      if (k === "fault") { if (v === "lof") X.note("Өдөөлт алдагдлаа: E → 0, генератор сүлжээнээс реактив чадал авч, δ өснө (ANSI 40)", true); if (v === "sag") X.note("Сүлжээний хүчдэл 0.8 о.н. боллоо — P_max = E·U/X буурна", true); if (v === "seq") X.note("Генераторын гаргалгааны B ба C фазыг сольж холбосон — чийдэнгүүд ээлжлэн асна", true); }
      setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "close") { if (st.sync) { openCB("Q1 салгагдлаа — ачаалал хаягдсан, турбин хурдсана (droop)"); return; } if (st.cbT >= 0) return; if (st.oc) st.oc = 0; st.cbT = 0.08; X.step(1); }
      else if (k === "auto") { st.auto = !st.auto && !st.sync; X.act("auto", { on: st.auto }); if (st.auto) X.note("Автомат синхрончлогч: Δf → +0.04 Гц, U_г → U_с, урьдчилах өнцгөөр хаах"); }
      else if (k === "avr") { st.avr = !st.avr; X.act("avr", { n: st.avr ? "AVR унтраах" : "AVR асаах", on: st.avr }); st.ifc = ifOf(st.E); X.step(7); X.note(st.avr ? "AVR: U_т-г 1.0 о.н.-д барина (PI)" : "Өдөөлтийг гараар (I_f гулсуур)"); }
      else if (k === "rec") record();
      else if (k === "step") { X.setParam("P", Math.min(130, +X.p.P + 10)); if (!st.sync) X.note("Генератор сүлжээнд залгаагүй — P_т зөвхөн синхрон үед ачаалал болно", true); X.step(2); }
      else if (k === "sc") { if (!st.sync) { X.note("Синхрон ажиллаж байхад л БЗ-ны туршилт хийнэ", true); return; } st.sc = 0.15; st.scD = st.d; X.note("110 кВ шинд 3 фазын БЗ, 150 мс-д таслагдана (тэнцүү талбайн шалгуур)"); X.step(6); }
      dirty = true;
    },
    tick(dt) {
      const gg = gen(), nsub = Math.max(1, Math.ceil(dt / 0.004)), h = dt / nsub;
      st.t += dt;
      // автомат синхрончлогч: давтамж, хүчдэлийг тохируулна
      if (st.auto && !st.sync) { const fT = 50.04; if (Math.abs(+X.p.f - fT) > 0.004) X.setParam("f", +(+X.p.f + clamp(fT - +X.p.f, -0.25 * dt, 0.25 * dt)).toFixed(3));
        const u = Us(), Ug = st.E * (1 + st.df / 50); if (!st.avr && Math.abs(Ug - u) > 0.01) X.setParam("If", clamp(Math.round(+X.p.If + clamp((u - Ug) * 120, -2, 2)), 0, 400));
        const adv = wrap(st.th + TAU * st.df * 0.08); if (Math.abs(st.df) < 0.08 && Math.abs(Ug - u) / u < 0.03 && st.cbT < 0 && adv > -0.03 && adv < 0.05 && st.df > 0) { st.cbT = 0.08; st.auto = false; X.act("auto", { on: false }); X.step(1); } }
      // таслуурын хаах хугацаа
      if (st.cbT >= 0) { st.cbT -= dt; if (st.cbT < 0) { st.cbT = -1; doClose(); } }
      for (let i = 0; i < nsub; i++) {
        // өдөөлт: гараар — E нь OCC(I_f)-д T′ ≈ 0.8 с-ээр, AVR — PI
        const o = st.sync ? opNow() : null, Ut = st.sync ? o.Ut : st.E * (1 + st.df / 50);
        if (st.avr) { st.ifc = clamp(st.ifc + h * 6 * (1.0 - Ut) + (st.sync ? 0 : 0), 0, 4.2); }
        let Et = (st.avr ? occ(st.ifc) : occ(+X.p.If / 100)) + 0.04; if (X.p.fault === "lof") Et = 0.04;
        st.E += (Et - st.E) * h / (X.p.fault === "lof" ? 1.6 : st.avr ? 0.25 : 0.8);
        if (!st.sync) { st.df += ((+X.p.f - 50) - st.df) * h / 1.5; st.th = wrap(st.th + TAU * st.df * h); }
        else {
          const u = Us(), x = Xs(); st.Pm += (+X.p.P / 100 * gg.cos - st.Pm) * h / 1.5;
          const Pe = st.sc > 0 ? 0 : st.E * u / x * Math.sin(st.d);
          st.dw += h * (st.Pm - Pe - D() * st.dw) / (2 * gg.H); st.d += h * W0 * st.dw;
          if (st.sc > 0) { st.sc -= h; if (st.sc <= 0) { st.sc = 0; X.note(`БЗ таслагдлаа: δ ${nf(st.scD * DEG, 0)}° → ${nf(st.d * DEG, 0)}°`); } }
          if (Math.abs(st.d) > Math.PI) { trip(`Синхронизм алдагдлаа: δ > 180° (полюс гулсалт) — ANSI 78 хамгаалалт Q1-ийг таслав. P_т = ${nf(st.Pm, 2)} > P_max = ${nf(st.E * u / x, 2)} о.н.`); X.result(`<b>Статик/динамик тогтворжилт алдагдав.</b> P_max = E·U/X = ${nf(st.E, 2)}·${nf(u, 2)}/${nf(x, 2)} = ${nf(st.E * u / x, 2)} о.н. Өдөөлтийг өсгөх (E ↑) эсвэл ачааллыг бууруулна.`); break; }
        }
      }
      if (st.sync && X.p.fault === "lof" && Math.abs(st.d) > 1.75 && !st.oc) trip("Өдөөлт алдагдлын хамгаалалт (ANSI 40) таслав: генератор Q авч, δ > 100°");
      const o = opNow();
      // хэт ачаалал / хэт өдөөлтийн анхааруулга
      if (st.sync && g5(dt)) { if (o.I > 1.08 && st.t - (st._w || 0) > 6) { st._w = st.t; X.note(`Статорын гүйдэл ${nf(o.I * 100, 0)} % Iн — статорын дулааны хязгаар`, true); } if (st.E > Erat() * 1.04 && st.t - (st._w2 || 0) > 6) { st._w2 = st.t; X.note("Роторын гүйдэл нэрлэсэнээс их — роторын дулааны хязгаар (OEL)", true); } }
      // бичлэг
      if (g10(dt)) {
        if (!st.sync) { bT += 0.1; const dU = cabs(csub(cpol(o.Ug, st.th), C(Us(), 0))); beat.push([+bT.toFixed(2), dU, st.df]); if (beat.length > 400) beat.shift(); if (test === "sync") { X.plot(0, +bT.toFixed(2), dU); X.plot(1, +bT.toFixed(2), st.df); } }
        else if (test === "pq" || test === "pd") { const p = test === "pq" ? [o.Q, o.P] : [o.d * DEG, o.P]; trace.push(p); if (trace.length > 160) trace.shift(); X.plotSet(test === "pq" ? 4 : 3, trace); }
        if (test === "pd" && st.sync && (pdT += 0.1) > 1) { pdT = 0; setChart(); }
      }
      // 3D
      const rot = (st.sync ? 1 + st.dw : 1 + st.df / 50) * dt * 3.2; shaft.rotation.x += rot; cpl.rotation.x += rot;
      sco.set(st.sync ? 0 : (X.p.fault === "seq" ? wrap(st.th + TAU / 3) : st.th));
      const u = Us(); lamps.forEach((l, k) => { const s = X.p.fault === "seq" ? -1 : 1, a = -k * TAU / 3; const v = st.sync ? 0 : cabs(csub(cpol(o.Ug, st.th + s * a), cpol(u, a))) / 2; l.set(v); });
      mVg.set(o.Ug / 1.2); mVs.set(u / 1.2);
      lCB.set(st.sync); lCBo.set(!st.sync); lAVR.set(st.avr); lTrip.set(!!st.oc); swh.rotation.z = st.sync ? -0.8 : 0.8;
      pl.set(st.sync && o.I > 0.02, (o.P >= 0 ? 1 : -1) * (0.2 + o.I * 0.6)); pl.tick(dt);
      if ((ovT += dt) > 0.15) { ovT = 0;
        setL(fscr, [`f_г ${nf(50 + (st.sync ? st.dw * 50 : st.df), 2)}   f_с 50.00`]);
        setL(lbG, st.sync ? `${nf(o.P * gg.S / (gg.kv ? 1e6 : 1e3), gg.kv ? 0 : 2)} ${gg.kv ? "МВт" : "кВт"} · δ ${nf(o.d * DEG, 0)}° · I_a ${nf(o.I * 100, 0)} %` : `Хоосон явалт · ${nf(50 + st.df, 2)} Гц · U_г ${nf(o.Ug * 100, 0)} %`);
        drawBoard(); }
    },
    read() {
      const o = opNow(), gg = gen(), u = Us(), x = Xs(), Pmax = st.E * u / x, kv = gg.kv, Ub = gg.U / (kv ? 1000 : 1), uu = kv ? "кВ" : "В";
      return [["f_г / f_с", `${nf(50 + (st.sync ? st.dw * 50 : st.df), 3)} / 50.000`, "Гц"], ["U_г / U_с", `${nf(o.Ug * Ub, kv ? 2 : 0)} / ${nf(u * Ub, kv ? 2 : 0)}`, uu],
        ["Δf · ΔU · θ", st.sync ? "синхрон" : `${nf(st.df, 3)} Гц · ${nf((o.Ug - u) / u * 100, 1)} % · ${nf(st.th * DEG, 0)}°`],
        ["P / Q", `${nf(o.P * gg.S / (kv ? 1e6 : 1e3), 2)} / ${nf(o.Q * gg.S / (kv ? 1e6 : 1e3), 2)}`, kv ? "МВт / МВАр" : "кВт / кВАр"], ["cos φ", st.sync ? nf(o.pf, 3) + (o.Q >= 0 ? " (инд.)" : " (емк.)") : "—"],
        ["I_a", nf(o.I * In() * (kv ? 1e-3 : 1), 3), kv ? "кА" : "А"], ["I_f / E", `${nf(ifOf(st.E) * gg.If0, kv ? 0 : 2)} А / ${nf(st.E, 3)} о.н.`],
        ["δ / P_max", `${nf(o.d * DEG, 1)}° / ${nf(Pmax, 3)} о.н.`], ["Тогтворжилтын нөөц K_з", st.sync && o.P > 0.01 ? nf((Pmax - o.P) / o.P * 100, 0) : "—", "%"],
        ["X_d / X″_d / X_т", `${gg.Xd} / ${gg.Xdd} / ${gg.Xt} о.н.`], ["H · f_n", `${gg.H} с · ${st.sync ? nf(Math.sqrt(Math.max(0, W0 * Pmax * Math.cos(o.d)) / (2 * gg.H)) / TAU, 2) : "—"} Гц`],
        ["Таслуур Q1", st.sync ? "залгаатай" : st.cbT >= 0 ? "хаагдаж байна…" : "салгаатай"], ["AVR / хамгаалалт", `${st.avr ? "асаалттай" : "гараар"} / ${st.oc ? "ТАСАРСАН" : "хэвийн"}`]];
    },
    busy: () => true,
    snap: () => ({ st: Object.assign({}, st), vrec, pqrec, beat: beat.slice(-120), bT }),
    load(s) {
      if (!s || !s.st) return; Object.assign(st, s.st); const arr = (a) => Array.isArray(a) ? a : []; vrec = arr(s.vrec); pqrec = arr(s.pqrec); beat = arr(s.beat); bT = +s.bT || 0; test = X.p.test;
      X.act("close", { n: st.sync ? "Таслуур салгах" : "Таслуур залгах", on: st.sync }); X.act("avr", { n: st.avr ? "AVR унтраах" : "AVR асаах", on: st.avr }); X.act("auto", { on: st.auto }); setChart(); dirty = true;
    },
  };
  shadow(stator); shadow(turb);
  return I;
};

/* ======================= dc — тогтмол гүйдлийн машин ======================= */
ME.dc = (X) => {
  // П-62 төрлийн 2.2 кВт, 220 В, 1500 эрг/мин машин (хөдөлгүүр/генератор)
  const M = { Pn: 2200, Un: 220, In: 12.4, nn: 1500, Ra: 1.1, Rs: 0.12, Rf: 180, Ifn: 1.0, J: 0.065, Ub: 2.0, Lf: 28 };
  const cE = (M.Un - M.In * M.Ra - M.Ub) / M.nn, cM = cE * 60 / TAU, Mn = M.Pn / (TAU * M.nn / 60), R = rng(2207);
  const LADDER = [7.8, 4.2, 2.2, 1.0, 0.4, 0];
  const st = { on: false, w: 0, Ia: 0, If: 0, U: 0, E: 0, n: 0, M: 0, phi: 0, trip: "", ocT: 0, t: 0, tr: [], P1: 0, P2: 0, IL: 0, sweep: null, sweepT: 0 };
  let test = "mot_mech", recs = [], fam = "", ovT = 0, lst = 0;
  const motor = () => test.startsWith("mot"), exc = () => X.p.exc;
  const kser = () => exc() === "series" ? 1.0 : exc() === "comp" ? 0.16 : 0;
  const kar = () => X.p.fault === "brush" ? 0.09 : 0.03;
  const resid = () => X.p.fault === "resid" ? 0 : 0.03;
  // соронзон урсгал Φ(F) (о.н.) — Фрёлихын томьёо + үлдэгдэл соронзлол − якорийн урвал (ханалтын улмаас ∝ I_a²)
  const phiF = (F) => Math.sign(F) * 1.35 * Math.abs(F) / (0.35 + Math.abs(F));
  function flux(If, Ia, noAR) { let F = (X.p.fault === "rev" && !motor() ? -1 : 1) * If / M.Ifn + kser() * Ia / M.In; if (exc() === "series") F = Ia / M.In; const x2 = (Ia / M.In) ** 2, ar = noAR ? 0 : kar() * x2 / (1 + 0.5 * x2); return phiF(F) * (1 - ar) + resid(); }
  const Rarm = () => M.Ra + (exc() === "series" || exc() === "comp" ? M.Rs : 0);
  const Rfld = () => M.Rf + +X.p.Rfr;
  const Prot = (n, phi) => 55 * (n / M.nn) ** 2 + 70 * phi * phi * Math.pow(Math.abs(n) / M.nn, 1.5);
  // хөдөлгүүр: хурд n үеийн якорийн гүйдэл (цахилгаан хугацааны тогтмол ≪ механик → квази-тогтвортой);
  // f(I_a) = I_a·R + c_e·Φ(I_f, I_a)·n + ΔU_щ − U_a = 0-ийг хуваах аргаар (Φ нь I_a-аас хамаарах тул энгийн давталт тогтворгүй)
  const Ubr = (Ia) => M.Ub * Math.tanh(Ia / 0.6);
  function motorOp(n, Ua, Rst) {
    const fieldOpen = X.p.fault === "open" && exc() !== "series";
    const If = exc() === "series" || fieldOpen ? 0 : (exc() === "sep" ? 220 : Ua) / Rfld(), Rt = Rarm() + Rst;
    // эхлээд якорийн урвалгүй (монотон) язгуур, дараа нь түүнээс дээш хамгийн ойрын язгуур (тасралтгүй салаа)
    const f0 = (Ia) => Ia * Rt + cE * flux(If, Ia, true) * n + Ubr(Ia) - Ua, f = (Ia) => Ia * Rt + cE * flux(If, Ia) * n + Ubr(Ia) - Ua;
    let lo = -40 * M.In, hi = 40 * M.In; for (let k = 0; k < 56; k++) { const m = (lo + hi) / 2; f0(m) > 0 ? (hi = m) : (lo = m); }
    let Ia = (lo + hi) / 2; if (f(Ia) < 0) { let a = Ia, b = Ia; for (let k = 0; k < 160 && f(b) < 0; k++) { a = b; b += 0.25 * M.In; } if (f(b) >= 0) { for (let k = 0; k < 40; k++) { const m = (a + b) / 2; f(m) > 0 ? (b = m) : (a = m); } Ia = (a + b) / 2; } }
    const phi = flux(If, Ia); return { If, Ia, phi, E: cE * phi * n, M: cM * phi * Ia, Ua };
  }
  // генератор: n, ачааллын дамжуулалт G → U. Үл мэдэгдэгч U: I_f = U/R (зэрэгцээ) | 220/R (бие даасан) | I_fDyn,
  // I_a = U·G (+ I_f), r(U) = E(I_f, I_a) − I_a·R − ΔU_щ − U; өөрөө өдөөгдсөн тогтвортой цэг — хамгийн их язгуур
  function genOp(n, G, IfDyn) {
    const sh = exc() === "shunt" || exc() === "comp";
    const st0 = (U) => { const If = IfDyn ?? (exc() === "series" ? 0 : sh ? Math.max(0, U) / Rfld() : 220 / Rfld()), Ia = U * G + (sh ? If : 0); return { If, Ia, r: cE * flux(If, Ia) * n - Ia * Rarm() - Ubr(Ia) - U }; };
    let hi = 420, lo = -1, prev = st0(hi);
    if (prev.r < 0) { for (let k = 1; k <= 120; k++) { const U = 420 * (1 - k / 120), q = st0(U); if (q.r >= 0) { lo = U; break; } hi = U; prev = q; } } else lo = hi;
    let U = 0; if (lo >= 0) { if (lo < hi) { for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; st0(m).r >= 0 ? (lo = m) : (hi = m); } } U = lo; }
    const q = st0(U), phi = flux(q.If, q.Ia); return { U, Ia: q.Ia, If: q.If, IL: U * G, E: cE * phi * n, phi };
  }
  const Gload = () => +X.p.load / 100 * M.In / M.Un;
  /* ---- 3D: машины стенд ---- */
  const bed = X.box(8.2, 0.3, 1.8, "#3a4450", { m: 0.4, r: 0.5 }); X.add(bed, -1.6, 0, 0.6); X.tag(bed, "Туршилтын стенд (ган суурь)");
  const AY = 1.05, yM = own(X, "#7f1d1d", { r: 0.5, m: 0.3 });
  const body = X.cyl(0.72, 0.72, 1.7, yM, { seg: 36 }); body.rotation.z = -Math.PI / 2; body.position.set(-4.45, AY, 0.6); X.g.add(body);
  X.tag(body, "Тогтмол гүйдлийн машин П-62: 2.2 кВт, 220 В, 12.4 А, 1500 эрг/мин — гол туйл (өдөөлт), нэмэлт туйл (коммутаци), якорь");
  [-1, 1].forEach((s) => { const f = X.box(1.3, 0.3, 0.22, "#27313b", { m: 0.4 }); f.position.set(-3.6, 0.3, 0.6 + s * 0.5); X.g.add(f); });
  const tb = X.box(0.6, 0.35, 0.5, "#7f1d1d"); X.add(tb, -3.6, AY + 0.65, 0.6); X.tag(tb, "Гаргалгаа: Я1–Я2 (якорь), Ш1–Ш2 (зэрэгцээ өдөөлт), С1–С2 (цуваа өдөөлт)");
  const [ccv, cc] = canvas(256, 64); for (let i = 0; i < 32; i++) { cc.fillStyle = i % 2 ? "#b45309" : "#d97706"; cc.fillRect(i * 8, 0, 7, 64); cc.fillStyle = "#1f2937"; cc.fillRect(i * 8 + 7, 0, 1, 64); }
  const comm = new T.Group(); comm.position.set(-2.75, AY, 0.6); X.g.add(comm);
  const cm = X.cyl(0.33, 0.33, 0.4, own(X, "#ffffff", { map: ctex(ccv), m: 0.6, r: 0.35 }), { seg: 32 }); cm.rotation.z = -Math.PI / 2; comm.add(cm);
  X.tag(cm, "Коллектор ба щётка: якорийн гүйдлийг сэлгэнэ; якорийн урвал их үед оч үсэрнэ");
  const brM = own(X, "#1f2937", { e: "#60a5fa", ei: 0 }); [1, -1].forEach((s) => { const b = X.box(0.12, 0.18, 0.16, brM); b.position.set(-2.55, AY + s * 0.42 - 0.09, 0.6); X.g.add(b); });
  const sparkM = basic(X, { c: "#93c5fd", op: 0, add: true }), spark = new T.Mesh(new T.SphereGeometry(0.2, 12, 8), sparkM); spark.position.set(-2.55, AY + 0.33, 0.6); X.g.add(spark);
  const shaft = new T.Group(); shaft.position.set(-1.6, AY, 0.6); X.g.add(shaft);
  const sh = X.cyl(0.07, 0.07, 1.9, "#c7ccd4", { m: 0.85, r: 0.25, seg: 14 }); sh.rotation.z = -Math.PI / 2; sh.position.x = -0.95; shaft.add(sh);
  const cpl = X.cyl(0.22, 0.22, 0.22, "#f59e0b", { seg: 18 }); cpl.rotation.z = -Math.PI / 2; cpl.position.x = -0.11; shaft.add(cpl); const cmk = X.box(0.24, 0.06, 0.08, "#111827"); cmk.position.y = 0.21; shaft.add(cmk);
  const lm = X.cyl(0.62, 0.62, 1.4, "#334155", { seg: 32, m: 0.5, r: 0.4 }); lm.rotation.z = -Math.PI / 2; lm.position.set(-1.4, AY, 0.6); X.g.add(lm);
  [-1, 1].forEach((s) => { const f = X.box(1.1, AY - 0.4, 0.2, "#27313b"); f.position.set(-0.7, 0.3, 0.6 + s * 0.42); X.g.add(f); });
  const tach = X.screen(0.95, 0.32, { px: 260, bg: "#111827", fg: "#fde047" }); tach.mesh.position.set(-1.6, AY + 0.95, 0.62); X.g.add(tach.mesh);
  // асаах реостат (контакт нум + бариул), өдөөлтийн гулсуурт реостат, ачааллын чийдэн
  const rs = new T.Group(); X.add(rs, 1.0, 0, -1.6); rs.add(X.box(1.3, 1.6, 0.35, "#57534e")); X.tag(rs, "Асаах реостат (6 шат): I_ст ≤ 2…2.5·Iн байхаар шатлан гаргана");
  for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36, c = X.cyl(0.06, 0.06, 0.06, "#d6d3d1", { m: 0.8, seg: 10 }); c.rotation.x = Math.PI / 2; c.position.set(Math.sin(a) * 0.45, 0.85 + Math.cos(a) * 0.45, 0.2); rs.add(c); }
  const rsH = new T.Group(); rsH.position.set(0, 0.85, 0.24); rs.add(rsH); rsH.add(X.box(0.08, 0.5, 0.05, "#111827")); const rsKn = X.sphere(0.08, "#dc2626"); rsKn.position.y = 0.5; rsH.add(rsKn);
  const rhM = own(X, "#7c2d12", { e: "#ff5a1f", ei: 0 }); const rsCoil = X.cyl(0.08, 0.08, 1.0, rhM, { seg: 12 }); rsCoil.rotation.z = Math.PI / 2; rsCoil.position.set(0, 0.25, 0.2); rs.add(rsCoil);
  const fr = new T.Group(); X.add(fr, 2.6, 0.6, -1.6); fr.add(X.box(1.4, 0.08, 0.3, "#334155")); const frT = X.cyl(0.13, 0.13, 1.3, "#a16207", { seg: 16 }); frT.rotation.z = Math.PI / 2; frT.position.y = 0.3; fr.add(frT);
  const frS = X.box(0.12, 0.2, 0.34, "#111827"); frS.position.y = 0.38; fr.add(frS); X.tag(fr, "Өдөөлтийн реостат R_р (гулсуурт): R_р ↑ → I_f ↓ → Φ сулрах → n өснө (хөдөлгүүр) / U буурна (генератор)");
  const lb = new T.Group(); X.add(lb, 4.1, 0, -1.6); lb.add(X.box(1.6, 1.7, 0.3, "#e2e8f0")); X.tag(lb, "Ачааллын чийдэн-эсэргүүцлийн самбар (генераторын ачаалал R_ач)");
  const bulbs = []; for (let i = 0; i < 8; i++) { const m = own(X, "#fef3c7", { e: "#fbbf24", ei: 0 }), b = new T.Mesh(new T.SphereGeometry(0.13, 14, 10), m); b.position.set(-0.55 + (i % 4) * 0.37, 0.6 + Math.floor(i / 4) * 0.55, 0.22); lb.add(b); bulbs.push(m); }
  const mU = meter(X, "V", { scale: [0, 300] }), mA = meter(X, "A", { sub: "якорь", scale: [0, 30], red: 2.5 * M.In / 30 }), mF = meter(X, "mA", { sub: "өдөөлт", scale: [0, 1500] });
  [[mU, 0.9], [mA, 1.95], [mF, 3.0]].forEach(([m, x]) => { m.g.position.set(x, 2.6, -1.55); X.g.add(m.g); });
  const bd = board(X, 4.4, 2.5, { px: 1000, y: 1.0 }); X.add(bd.g, 6.2, 0, -1.9, -0.3); X.tag(bd.g, "Схем ба энергийн тэнцэл");
  const lbl = X.label("", [-2.8, AY + 1.4, 0.6]);
  const cable = pulses(X, [[-2.8, AY + 0.8, 0.6], [-2.8, 2.0, -0.8], [0.4, 2.0, -1.3], [0.9, 1.6, -1.4]], 18, 0.05, "#fde047"); X.g.add(cable.mesh);
  const cab = X.tube([[-2.8, AY + 0.8, 0.6], [-2.8, 2.0, -0.8], [0.4, 2.0, -1.3], [0.9, 1.6, -1.4]], 0.035, "#1f2937", { r: 0.5 }); X.g.add(cab);

  function setChart() {
    if (test === "gen_oc") {
      const n = +X.p.n, pts = []; for (let i = 0; i <= 40; i++) { const If = i / 40 * 1.6; pts.push([If, cE * flux(If, 0) * n]); }
      X.chartCfg({ x: "I_f, А", y: "E₀, В", type: "line", series: [{ n: "E₀(I_f), n = " + n, c: "#2563eb" }, { n: "R_f + R_р", c: "#dc2626" }, { n: "Бүртгэл", c: "#16a34a" }], xr: [0, 1.6], yr: [0, 320] });
      X.plotSet(0, pts); X.plotSet(1, [[0, 0], [Math.min(1.6, 320 / Rfld()), Math.min(320, 1.6 * Rfld())]]); X.plotSet(2, recs.filter((r) => r.t === "oc").map((r) => [r.If, r.U]).sort((a, b) => a[0] - b[0]));
    } else if (test === "gen_ext") {
      const n = +X.p.n, save = X.p.exc, fam2 = [["sep", "Бие даасан", "#2563eb"], ["shunt", "Зэрэгцээ", "#16a34a"], ["comp", "Холимог", "#7c3aed"], ["series", "Цуваа", "#f59e0b"]];
      X.chartCfg({ x: "I_ач, А", y: "U, В", type: "line", series: fam2.map((f) => ({ n: f[1], c: f[2] })).concat([{ n: "Бүртгэл", c: "#0f172a" }]), lines: [{ x: M.In, n: "Iн", c: "#94a3b8" }], xr: [0, 2.2 * M.In], yr: [0, 300] });
      fam2.forEach(([e], i) => { X.p.exc = e; const pts = []; for (let k = 0; k <= 50; k++) { const G = (k / 50) ** 1.6 * 0.35, o = genOp(n, G); if (o.IL <= 2.2 * M.In) pts.push([o.IL, o.U]); } X.plotSet(i, pts); });
      X.p.exc = save; X.plotSet(4, recs.filter((r) => r.t === "ext").map((r) => [r.IL, r.U]).sort((a, b) => a[0] - b[0]));
    } else if (test === "mot_start") {
      X.chartCfg({ x: "t, с", y: "I_a / Iн, n / nн", type: "line", series: [{ n: "I_a/Iн", c: "#dc2626" }, { n: "n/nн", c: "#2563eb" }], lines: [{ y: 2.5, n: "2.5·Iн", c: "#f59e0b" }], yr: [0, 4] });
      X.plotSet(0, st.tr.map((p) => [p[0], p[1]])); X.plotSet(1, st.tr.map((p) => [p[0], p[2]]));
    } else {
      const curve = (Ua, Rst, Rfr) => { const sv = X.p.Rfr; X.p.Rfr = Rfr; const pts = []; for (let k = 0; k <= 60; k++) { const n = 2600 - k * 2600 / 60, o = motorOp(n, Ua, Rst); if (o.M >= -2 && o.M <= 2.6 * Mn && Math.abs(o.Ia) <= 3.2 * M.In) pts.push([o.M, n]); } X.p.Rfr = sv; return pts.sort((a, b) => a[0] - b[0]); };
      const Ua = +X.p.U / 100 * M.Un, sets = fam === "U" ? [[220, 0, 0, "U = 220 В"], [165, 0, 0, "165 В"], [110, 0, 0, "110 В"]] : fam === "F" ? [[220, 0, 0, "R_р = 0"], [220, 0, 60, "60 Ом"], [220, 0, 140, "140 Ом"]] : fam === "R" ? [[220, 0, 0, "R_нэм = 0"], [220, 3, 0, "3 Ом"], [220, 8, 0, "8 Ом"]] : [[220, 0, 0, "Байгалийн"], [Ua, +X.p.Rst, +X.p.Rfr, "Одоогийн"]];
      X.chartCfg({ x: "M, Н·м", y: "n, эрг/мин", type: "line", series: sets.map((s, i) => ({ n: s[3], c: ["#2563eb", "#dc2626", "#16a34a"][i] })).concat([{ n: "M_L", c: "#0f172a" }, { n: "Бүртгэл", c: "#f59e0b" }]), lines: [{ x: Mn, n: "Mн", c: "#94a3b8" }], xr: [0, 2.6 * Mn], yr: [0, 2600] });
      sets.forEach((s, i) => X.plotSet(i, curve(s[0], s[1], s[2])));
      const j = sets.length; X.plotSet(j, [[+X.p.load / 100 * Mn, 0], [+X.p.load / 100 * Mn, 2600]]); X.plotSet(j + 1, recs.filter((r) => r.t === "mot").map((r) => [r.M, r.n]).sort((a, b) => a[0] - b[0]));
    }
  }
  function drawBoard() { bd.scr.set((c, W, H) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    const e = exc(), mot = motor();
    txt(c, `${mot ? "Хөдөлгүүр" : "Генератор"} · ${{ sep: "бие даасан", shunt: "зэрэгцээ", series: "цуваа", comp: "холимог" }[e]} өдөөлт`, 24, 38, { f: F(36, 800) });
    // схем: эх үүсвэр/ачаалал — R_ст — цуваа ороомог — якорь; зэрэгцээ ороомог + R_р
    SCH.wire(c, [[80, 110], [400, 110]]); SCH.wire(c, [[80, 380], [400, 380]]); SCH.wire(c, [[80, 110], [80, 380]]); SCH.wire(c, [[400, 110], [400, 380]]);
    if (mot) SCH.src(c, 80, 245, "U"); else SCH.res(c, 80, 245, false, "R_ач", "#0f172a", "#fef3c7");
    if (mot) SCH.res(c, 180, 110, true, `R_ст ${nf(+X.p.Rst, 1)}`, +X.p.Rst > 0 ? "#b45309" : "#94a3b8");
    if (e === "series" || e === "comp") SCH.ind(c, 310, 110, true, "С1–С2", "#7c3aed");
    SCH.inst(c, 400, 245, mot ? "M" : "G", "#7f1d1d", 34);
    if (e !== "series") {
      const fx = e === "sep" ? 600 : 520;
      if (e === "sep") { SCH.wire(c, [[600, 110], [700, 110], [700, 380], [600, 380], [600, 110]]); SCH.src(c, 700, 245, "220"); }
      else { SCH.wire(c, [[400, 110], [520, 110], [520, 380], [400, 380]]); }
      SCH.ind(c, fx, 190, false, "Ш1–Ш2", X.p.fault === "open" ? "#dc2626" : "#16a34a"); SCH.res(c, fx, 300, false, `R_р ${nf(+X.p.Rfr, 0)}`, "#a16207");
      if (X.p.fault === "open") txt(c, "✗ тасархай", fx - 60, 150, { f: F(22, 800), c: "#dc2626" });
    }
    txt(c, `U = ${nf(st.U, 1)} В · I_a = ${nf(st.Ia, 2)} А · I_f = ${nf(st.If * 1000, 0)} мА`, 24, 446, { f: F(31, 800) });
    txt(c, `n = ${nf(st.n, 0)} эрг/мин · M = ${nf(st.M, 2)} Н·м · Φ = ${nf(st.phi, 3)}`, 24, 492, { f: F(31, 800) });
    // энергийн тэнцэл
    const bx = 760, Lr = [["P₁", st.P1, "#2563eb"], ["ΔP_cu,a", st.Ia * st.Ia * Rarm(), "#f59e0b"], ["ΔP_f", e === "series" ? 0 : st.If * st.If * Rfld(), "#a16207"], ["ΔP_щ", Math.abs(st.Ia) * M.Ub, "#64748b"], ["ΔP_fe+мех", st.n > 1 ? Prot(st.n, st.phi) : 0, "#7c3aed"], ["P₂", st.P2, "#16a34a"]];
    const mx = Math.max(100, ...Lr.map((q) => Math.abs(q[1])));
    txt(c, "Энергийн тэнцэл, Вт", bx, 76, { f: F(28, 800) });
    Lr.forEach(([n, v, col], i) => { const y = 100 + i * 64, w = (W - bx - 30) * Math.abs(v) / mx; c.fillStyle = col; c.fillRect(bx, y, Math.max(2, w), 24); txt(c, `${n} ${nf(v, 0)}`, bx + 2, y + 40, { f: F(24, 700) }); });
    chip(c, `η = ${nf(st.P1 > 1 ? st.P2 / st.P1 * 100 : NaN, 1)} %`, bx, 500, "#0f172a", "#fff", 30);
    if (st.trip) chip(c, "⚠ " + st.trip, 24, H - 34, "#dc2626", "#fff", 22);
  }); }
  function record() {
    const nz = () => 1 + R.g() * 0.004;
    if (!st.on) { X.note("Машин ажиллаагүй байна — «Асаах»", true); return; }
    const r = { t: test === "gen_oc" ? "oc" : test === "gen_ext" ? "ext" : "mot", U: st.U * nz(), Ia: st.Ia * nz(), If: st.If * nz(), n: st.n * (1 + R.g() * 0.001), M: st.M * nz(), IL: st.IL * nz(), P1: st.P1, P2: st.P2 };
    if (r.t === "oc" && +X.p.load > 0) X.note("ХЯ-ын шинжийг ачаалалгүй (R_ач = ∞) авна — ачааллыг 0 болго", true);
    recs.push(r); X.row([{ oc: "Ген. ХЯ", ext: "Ген. гадаад", mot: "Хөдөлгүүр" }[r.t], nf(r.U, 1), nf(r.Ia, 2), nf(r.If, 3), nf(r.n, 0), nf(r.M, 2), nf(r.P1, 0), nf(r.P2, 0), r.P1 > 1 ? nf(r.P2 / r.P1 * 100, 1) : "—"]);
    X.step(r.t === "oc" ? 0 : r.t === "ext" ? 1 : 4);
    const rs2 = recs.filter((q) => q.t === r.t);
    if (r.t === "ext" && rs2.length >= 3) { const a = rs2.reduce((p, q) => (q.IL < p.IL ? q : p)), b = rs2.reduce((p, q) => (Math.abs(q.IL - M.In) < Math.abs(p.IL - M.In) ? q : p)); X.result(`Гадаад шинж (${exc()}): ΔU = (U₀ − U)/U = (${nf(a.U, 1)} − ${nf(b.U, 1)})/${nf(b.U, 1)} = <b>${nf((a.U - b.U) / Math.max(1, b.U) * 100, 1)} %</b> (I = ${nf(b.IL, 1)} А). Зэрэгцээд I_f мөн буурах тул бие даасныхаас их уналттай; холимог өдөөлт цуваа ороомгоор нөхнө.`); }
    if (r.t === "oc" && rs2.length >= 3) { const s = rs2.slice().sort((p, q) => p.If - q.If), k = s[1].If > s[0].If ? (s[1].U - s[0].U) / (s[1].If - s[0].If) : NaN; X.result(`ХЯ-ын шинжийн эхний налуу ≈ ${nf(k, 0)} Ом → зэрэгцээ өдөөлтийн <b>критик эсэргүүцэл R_кр ≈ ${nf(k, 0)} Ом</b> (n = ${nf(r.n, 0)}). Ханалтын коэффициент k_μ = I_f(Uн)/I_f,шугаман.`); }
    if (r.t === "mot" && rs2.length >= 3) { const s = rs2.slice().sort((p, q) => p.M - q.M), a = s[0], b = s[s.length - 1]; X.result(`Механик шинжийн хатуулаг β = ΔM/Δn ≈ ${nf((b.M - a.M) / (b.n - a.n || 1), 3)} Н·м/(эрг/мин); хурдны уналт ${nf((a.n - b.n) / Math.max(1, a.n) * 100, 1)} % (${exc()} өдөөлт). η(M = ${nf(b.M, 1)}) ≈ ${nf(b.P1 > 1 ? b.P2 / b.P1 * 100 : NaN, 1)} %.`); }
    setChart();
  }
  function startStop() {
    if (st.trip) { st.trip = ""; X.note("Хамгаалалтыг сэргээв"); }
    st.on = !st.on; X.act("start", { n: st.on ? "Зогсоох" : "Асаах", on: st.on });
    if (st.on) { st.t = 0; st.tr = []; lst = 0; if (test === "mot_start") X.plotClear(); if (motor() && +X.p.Rst < 1 && +X.p.U > 30) X.note("Асаах реостатгүй шууд асаалт: I_ст = U/R_a ≈ " + nf(M.Un * +X.p.U / 100 / Rarm() / M.In, 1) + "·Iн — коллектор гал авалцана!", true); X.step(motor() ? 3 : 0); }
    else st.sweep = null;
    setChart();
  }
  const I = {
    title: "Тогтмол гүйдлийн машин: өдөөлтийн схемүүд, генераторын ХЯ-ын ба гадаад шинж, хөдөлгүүрийн механик шинж, хурд тохируулга, асаалт",
    goal: "Тогтмол гүйдлийн машины <b>бие даасан, зэрэгцээ, цуваа, холимог</b> өдөөлтийн схемийг угсарч генераторын <b>хоосон явалтын E₀(I_f)</b> ба <b>гадаад U(I)</b> шинжийг авах, зэрэгцээ генераторын <b>өөрөө өдөөгдөх нөхцөл</b> (үлдэгдэл соронзлол, ороомгийн чиглэл, критик эсэргүүцэл)-ийг шалгах; хөдөлгүүрийн <b>механик шинж n(M)</b>-ийг байгуулж хурдыг <b>якорийн хүчдэл, соронзон урсгал сулруулах, якорийн реостатаар</b> тохируулах; <b>асаах реостатаар</b> асаалтын гүйдлийг хязгаарлах; якорийн урвал ба алдагдлын задаргаагаар ашигт үйлийг тодорхойлох.",
    kit: ["Тогтмол гүйдлийн машин П-62 (2.2 кВт, 220 В, 12.4 А, 1500 эрг/мин)", "Хөтлөгч асинхрон хөдөлгүүр / динамометр (тоормос)", "Тохируулгат тогтмол хүчдэлийн эх үүсвэр 0–260 В", "Асаах реостат (6 шат)", "Өдөөлтийн реостат 0–1000 Ом", "Ачааллын чийдэн-эсэргүүцлийн самбар", "Вольтметр, амперметр (якорь), миллиамперметр (өдөөлт)", "Тахометр, моментын мэдрэгч"],
    theory: "<p><b>ЦХХ ба момент:</b> E = c<sub>e</sub>·Φ·n, M = c<sub>м</sub>·Φ·I<sub>a</sub> (c<sub>м</sub> = 9.55·c<sub>e</sub>). Генератор: U = E − I<sub>a</sub>·R<sub>a</sub> − ΔU<sub>щ</sub>; хөдөлгүүр: U = E + I<sub>a</sub>·R<sub>a</sub> + ΔU<sub>щ</sub> (ΔU<sub>щ</sub> ≈ 2 В).</p>" +
      "<p><b>Механик шинж:</b> n = U/(c<sub>e</sub>Φ) − M·(R<sub>a</sub> + R<sub>нэм</sub>)/(c<sub>e</sub>c<sub>м</sub>Φ²) — бие даасан/зэрэгцээд хатуу шугаман; цуваад Φ ∝ I<sub>a</sub> тул n ∝ 1/√M (зөөлөн; хоосон явалтад <b>хурд хэтрэх</b> аюултай). <b>Хурд тохируулах:</b> U<sub>a</sub> ↓ — n₀ буурч хатуулаг хэвээр (nн-ээс доош, M = const); Φ ↓ (R<sub>р</sub> ↑) — n₀ өснө (nн-ээс дээш, P = const); R<sub>нэм</sub> — хатуулаг муудаж алдагдал их.</p>" +
      "<p><b>Асаалт:</b> n = 0 үед E = 0 → I<sub>ст</sub> = U/R<sub>a</sub> ≈ 15–20·Iн; реостатаар I<sub>ст</sub> ≤ 2–2.5·Iн, шатыг I<sub>min</sub> ≈ 1.1–1.3·Iн үед сэлгэнэ (R<sub>k</sub>/R<sub>k+1</sub> = λ = I<sub>max</sub>/I<sub>min</sub>). Өдөөлтийн хэлхээг <b>хэзээ ч тасалж болохгүй</b> — Φ → Φ<sub>үлд</sub>, n огцом өснө.</p>" +
      "<p><b>Өөрөө өдөөгдөх</b> (зэрэгцээ генератор): үлдэгдэл соронзлол Φ<sub>r</sub> ≠ 0; ороомгийн урсгал Φ<sub>r</sub>-ийг <b>нэмэгдүүлэх</b> чиглэлтэй; R<sub>f</sub> + R<sub>р</sub> &lt; R<sub>кр</sub> (ХЯ-ын шинжийн эхний шулуун хэсгийн налуу). Ажлын цэг — E₀(I_f) ба U = I_f·(R_f + R_р) шулууны огтлолцол.</p>" +
      "<p><b>Якорийн урвал:</b> хөндлөн соронзон орон гол туйлын урсгалыг гажуудуулж ханалтын улмаас Φ-г бууруулна, физик нейтраль шилжиж щётка очино — нэмэлт туйл, нөхөх ороомгоор засна. <b>η</b> = P₂/P₁, алдагдал: ΔP<sub>cu</sub> = I<sub>a</sub>²R<sub>a</sub>, ΔP<sub>f</sub> = U·I<sub>f</sub>, ΔP<sub>щ</sub> = ΔU<sub>щ</sub>·I<sub>a</sub>, ΔP<sub>fe</sub> + ΔP<sub>мех</sub> (ХЯ-аар).</p>",
    safety: "Коллектор, муфт эргэлттэй үед хаалттай; өдөөлтийн хэлхээнд гал хамгаалагч, таслуур бүү тавь (тасрахад хурд хэтэрнэ); цуваа хөдөлгүүрийг ачаалалгүй бүү асаа; хүчдэлтэй үед схем бүү өөрчил; өдөөлтийн ороомгийг гэнэт тасалбал индукцийн хэт хүчдэл (L·di/dt) — разрядын эсэргүүцэлтэй байна.",
    steps: ["Генераторыг nн хурдаар эргүүлж I_f-ийг өсгөн ХЯ-ын шинж E₀(I_f)-ийг бүртгэнэ", "Ачааллыг шатлан өсгөж гадаад шинж U(I)-г янз бүрийн өдөөлтөд авна", "Зэрэгцээ генераторын өөрөө өдөөгдөх нөхцөл, критик эсэргүүцлийг шалгана", "Хөдөлгүүрийг асаах реостатаар шатлан асаана", "Ачааллыг өөрчилж n(M), I_a, P₁, P₂-г бүртгэнэ", "Хурдыг U_a, Φ (R_р), R_нэм-ээр тохируулж шинжийн бүл байгуулна", "Цуваа хөдөлгүүрийн зөөлөн шинж, якорийн урвалын нөлөөг ажиглана"],
    params: [
      { k: "test", n: "Туршилт", opts: [["gen_oc", "Генератор: хоосон явалтын шинж"], ["gen_ext", "Генератор: гадаад шинж U(I)"], ["mot_mech", "Хөдөлгүүр: механик шинж, хурд тохируулга"], ["mot_start", "Хөдөлгүүр: реостатаар асаах"]], v: "mot_mech" },
      { k: "exc", n: "Өдөөлтийн схем", opts: [["sep", "Бие даасан"], ["shunt", "Зэрэгцээ"], ["series", "Цуваа"], ["comp", "Холимог (нэмэгдэх)"]], v: "shunt" },
      { k: "U", n: "Якорийн хүчдэл U_a (хөдөлгүүр)", u: "% Uн", min: 0, max: 115, step: 1, v: 100 },
      { k: "n", n: "Хөтлөгчийн хурд n (генератор)", u: "эрг/мин", min: 0, max: 1800, step: 10, v: 1500 },
      { k: "Rfr", n: "Өдөөлтийн реостат R_р", u: "Ом", min: 0, max: 1000, step: 5, v: 40 },
      { k: "load", n: "Ачаалал (хөд.: M_L, ген.: 1/R_ач)", u: "% нэрл.", min: 0, max: 200, step: 1, v: 0 },
      { k: "Rst", n: "Якорийн реостат R_ст / R_нэм", u: "Ом", min: 0, max: 20, step: 0.1, v: 7.8 },
      { k: "fault", n: "Гэмтэл", opts: [["none", "Байхгүй"], ["open", "Өдөөлтийн хэлхээ тасрах"], ["brush", "Щётка нейтралаас шилжсэн (якорийн урвал ↑)"], ["resid", "Үлдэгдэл соронзлол алга (ген.)"], ["rev", "Зэрэгцээ ороомог эсрэг холбогдсон (ген.)"]], v: "none" },
    ],
    actions: [{ k: "start", n: "Асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "stepR", n: "Реостатын дараагийн шат", icon: "minus" }, { k: "plus", n: "Ачаалал +20 %", icon: "plus" }, { k: "fam", n: "Шинжийн бүл (U / Φ / R)", icon: "chart" }, { k: "sweep", n: "Автомат шинж авах", icon: "timer" }],
    chart: { x: "M, Н·м", y: "n, эрг/мин", type: "line", series: [{ n: "n(M)", c: "#2563eb" }] },
    cols: ["Горим", "U, В", "I_a, А", "I_f, А", "n, эрг/мин", "M, Н·м", "P₁, Вт", "P₂, Вт", "η, %"],
    view: { pos: [0.4, 6.8, 14.6], target: [0.4, 1.3, -0.6] },
    reset() { Object.assign(st, { on: false, w: 0, Ia: 0, If: 0, U: 0, E: 0, n: 0, M: 0, phi: 0, trip: "", ocT: 0, t: 0, tr: [], P1: 0, P2: 0, IL: 0, sweep: null, sweepT: 0 }); recs = []; fam = ""; X.act("start", { n: "Асаах", on: false }); X.result(null); X.plotClear(); I.onParam("test", X.p.test); },
    onParam(k, v) {
      if (k === "test") { test = v; fam = ""; lm.userData.tag = motor() ? "Динамометр (вихрийн тоормос): ачааллын момент M_L, моментын мэдрэгч" : "Хөтлөгч асинхрон хөдөлгүүр (давтамж хувиргагчтай): генераторыг n хурдаар эргүүлнэ";
        if (v === "gen_oc") X.setParam("load", 0); if (v === "mot_start") { X.setParam("Rst", LADDER[0]); if (st.on) startStop(); } st.tr = []; st.sweep = null; }
      if (k === "exc" && v === "series" && motor() && +X.p.load < 15) X.note("Цуваа хөдөлгүүрийг ачаалалгүй асаавал хурд хэтэрнэ — ачааллыг ≥ 20 % болго", true);
      if (k === "fault" && v === "open" && motor() && st.on) X.note("Өдөөлтийн хэлхээ тасарлаа: Φ → Φ_үлд, хурд огцом өснө!", true);
      if (k === "Rfr" || k === "U" || k === "Rst" || k === "load") X.step(5);
      setChart();
    },
    onAction(k) {
      if (k === "start") startStop();
      else if (k === "rec") record();
      else if (k === "stepR") { const cur = +X.p.Rst, nx = LADDER.find((r) => r < cur - 1e-6) ?? 0; X.setParam("Rst", nx); if (motor() && st.on) X.note(`Реостатын шат: R_ст = ${nf(nx, 1)} Ом (I_a = ${nf(st.Ia / M.In, 2)}·Iн үед сэлгэв)`); setChart(); }
      else if (k === "plus") { X.setParam("load", Math.min(200, +X.p.load + 20)); setChart(); }
      else if (k === "fam") { if (!motor()) { X.note("Шинжийн бүл — хөдөлгүүрийн механик шинжид", true); return; } fam = fam === "" ? "U" : fam === "U" ? "F" : fam === "F" ? "R" : ""; X.step(5); if (fam) X.note({ U: "Якорийн хүчдэлээр: n₀ ∝ U, хатуулаг хэвээр", F: "Урсгал сулруулах: n₀ ∝ 1/Φ, шинж зөөлрөнө", R: "Якорийн реостат: n₀ хэвээр, налуу ∝ R" }[fam]); setChart(); }
      else if (k === "sweep") { if (test === "mot_start") { X.note("Асаалтыг «Реостатын дараагийн шат»-аар гараар хийнэ", true); return; } if (!st.on) startStop(); st.sweep = 0; st.sweepT = 0; X.note(test === "gen_oc" ? "R_р-ээр I_f-ийг шатлан өсгөж E₀-г бүртгэнэ" : "Ачааллыг 0 → 150 % шатлан бүртгэнэ"); }
    },
    tick(dt) {
      st.t += dt;
      // автомат шүүрдэлт: өмнөх цэгийг бүртгэж, дараагийн утгыг тавина
      if (st.sweep != null && st.on) { st.sweepT += dt; if (st.sweepT > 1.6) { st.sweepT = 0; const i = st.sweep++, list = test === "gen_oc" ? [1000, 700, 450, 300, 200, 120, 60, 20, 0] : [0, 25, 50, 75, 100, 125, 150];
          if (i > 0) record(); if (i < list.length) X.setParam(test === "gen_oc" ? "Rfr" : "load", list[i]); else { st.sweep = null; X.note("Шинж авч дууслаа"); } setChart(); } }
      const nsub = Math.max(1, Math.ceil(dt / 0.002)), h = dt / nsub;
      if (motor()) {
        const Ua = st.on ? +X.p.U / 100 * M.Un : 0, ML = +X.p.load / 100 * Mn; let o = null;
        for (let i = 0; i < nsub; i++) { const n = st.w * 60 / TAU; o = st.on && !st.trip ? motorOp(n, Ua, +X.p.Rst) : { If: 0, Ia: 0, phi: resid(), E: cE * resid() * n, M: 0, Ua: 0 };
          const Tr = Prot(n, o.phi) / Math.max(Math.abs(st.w), 8) + 0.05, ml = Math.abs(st.w) < 0.5 ? Math.min(ML, Math.max(0, o.M)) : ML; st.w = Math.max(0, st.w + h * (o.M - ml - Tr) / M.J); }
        st.Ia = o.Ia; st.If = o.If; st.U = Ua; st.n = st.w * 60 / TAU; st.M = o.M; st.phi = o.phi; st.E = o.E; st.IL = 0;
        st.P1 = Ua * o.Ia + (exc() === "series" ? 0 : (exc() === "sep" ? 220 : Ua) * o.If); st.P2 = Math.max(0, ML * st.w);
        if (st.on && !st.trip) {
          if (Math.abs(o.Ia) > 4 * M.In) st.trip = "Хэт гүйдлийн реле (мгн., I > 4·Iн)"; else if (Math.abs(o.Ia) > 2.5 * M.In) { st.ocT += dt; if (st.ocT > 0.4) st.trip = "Хэт гүйдлийн реле (I > 2.5·Iн, 0.4 с)"; } else st.ocT = Math.max(0, st.ocT - dt);
          if (st.n > 2200) st.trip = "Хурд хэтрэх хамгаалалт (n > 2200)";
          if (st.trip) { st.on = false; st.sweep = null; X.act("start", { n: "Асаах", on: false }); X.note(`${st.trip}: I_a = ${nf(o.Ia, 1)} А, n = ${nf(st.n, 0)} эрг/мин`, true); }
        }
        if (test === "mot_start" && (st.on || st.n > 5) && st.t < 40 && (lst += dt) > 0.05) { lst = 0; const tt = +st.t.toFixed(2); st.tr.push([tt, Math.abs(o.Ia) / M.In, st.n / M.nn]); if (st.tr.length > 700) st.tr.shift(); X.plot(0, tt, Math.abs(o.Ia) / M.In); X.plot(1, tt, st.n / M.nn); }
      } else {
        const nT = st.on ? +X.p.n : 0; st.w += (nT * TAU / 60 - st.w) * Math.min(1, dt / 0.8); st.n = st.w * 60 / TAU;
        const sh = exc() === "shunt" || exc() === "comp", G = Gload(); let o;
        // зэрэгцээ: L_f·dI_f/dt = U − I_f·(R_f + R_р) → өөрөө өдөөгдөх процесс
        if (sh) { for (let i = 0; i < nsub; i++) { o = genOp(st.n, G, st.If); st.U = o.U; st.If = Math.max(0, st.If + h * (o.U - st.If * Rfld()) / M.Lf); } }
        else { st.If = exc() === "series" ? 0 : 220 / Rfld(); o = genOp(st.n, G); st.U = o.U; }
        st.Ia = o.Ia; st.IL = o.IL; st.phi = o.phi; st.E = o.E;
        st.M = st.w > 1 ? (st.U * st.IL + st.Ia * st.Ia * Rarm() + st.Ia * M.Ub + (sh ? st.If * st.If * Rfld() : 0) + Prot(st.n, o.phi)) / st.w : 0;
        st.P2 = st.U * st.IL; st.P1 = st.M * st.w + (exc() === "sep" ? 220 * st.If : 0);
        if (st.Ia > 2.5 * M.In && st.on && !st.trip) { st.trip = "Хэт гүйдлийн реле"; st.on = false; st.sweep = null; X.act("start", { n: "Асаах", on: false }); X.note("Генераторын хэт ачаалал — таслав", true); }
        if (sh && st.on && st.n > 1000 && st.U < 25 && st.t > 4 && !st.selfN) { st.selfN = 1; X.note(X.p.fault === "resid" ? "Генератор өдөөгдсөнгүй: үлдэгдэл соронзлол алга — тусдаа эх үүсвэрээр соронзлоно" : X.p.fault === "rev" ? "Өдөөгдсөнгүй: ороомгийн урсгал үлдэгдэл соронзлолын эсрэг — Ш1–Ш2-г солино" : `Өдөөгдсөнгүй: R_f + R_р = ${nf(Rfld(), 0)} Ом > R_кр ≈ ${nf(cE * st.n * 1.35 / 0.35 / M.Ifn, 0)} Ом`, true); X.step(2); }
        if (!st.on) st.selfN = 0;
      }
      // 3D
      const a = st.w * dt * 0.06; comm.rotation.x += a; shaft.rotation.x += a;
      const sp = clamp((Math.abs(st.Ia) / M.In - 1.4) * 0.8 + (X.p.fault === "brush" ? 0.4 * Math.abs(st.Ia) / M.In : 0), 0, 1) * (st.w > 1 ? 1 : 0);
      sparkM.opacity = sp * (0.4 + 0.6 * Math.random()); brM.emissiveIntensity = sp * 2;
      const iR = LADDER.findIndex((r) => r <= +X.p.Rst + 1e-6); rsH.rotation.z = 0.9 - (iR < 0 ? 0 : iR) * 0.36; rhM.emissiveIntensity = motor() ? clamp(st.Ia * st.Ia * +X.p.Rst / 2500, 0, 1.2) : 0;
      frS.position.x = -0.6 + 1.2 * +X.p.Rfr / 1000;
      const lf = motor() ? 0 : clamp(st.P2 / M.Pn, 0, 1.6); bulbs.forEach((m, i) => (m.emissiveIntensity = i < Math.round(+X.p.load / 25) ? lf * 2.2 : 0));
      mU.set(st.U / 300); mA.set(Math.abs(st.Ia) / 30); mF.set(st.If / 1.5);
      cable.set(Math.abs(st.Ia) > 0.2, (motor() ? 1 : -1) * (0.15 + Math.abs(st.Ia) / M.In * 0.4)); cable.tick(dt);
      if ((ovT += dt) > 0.2) { ovT = 0; setL(tach, `${nf(st.n, 0)} эрг/мин`); setL(lbl, `${motor() ? "M" : "G"} · ${nf(st.U, 0)} В · ${nf(st.Ia, 1)} А · ${nf(st.n, 0)} эрг/мин`); drawBoard();
        const key = [X.p.U, X.p.Rst, X.p.Rfr, X.p.load, X.p.exc, X.p.n, X.p.fault].join("|"); if (test !== "mot_start" && st._u !== key) { st._u = key; setChart(); } }
    },
    read() {
      const eta = st.P1 > 1 ? st.P2 / st.P1 * 100 : NaN, Rcr = cE * Math.max(motor() ? M.nn : +X.p.n, 1) * 1.35 / 0.35 / M.Ifn;
      return [["Горим", `${motor() ? "Хөдөлгүүр" : "Генератор"} · ${{ sep: "бие даасан", shunt: "зэрэгцээ", series: "цуваа", comp: "холимог" }[exc()]}`], ["U (якорийн хавчаар)", nf(st.U, 1), "В"], ["I_a / I_ач", `${nf(st.Ia, 2)} / ${nf(st.IL, 2)}`, "А"], ["I_f", nf(st.If * 1000, 0), "мА"], ["E · Φ", `${nf(st.E, 1)} В · ${nf(st.phi, 3)} о.н.`],
        ["n", nf(st.n, 0), "эрг/мин"], ["M", nf(st.M, 2), "Н·м"], ["P₁ / P₂", `${nf(st.P1, 0)} / ${nf(st.P2, 0)}`, "Вт"], ["η", nf(eta, 1), "%"],
        ["R_f + R_р / R_кр(n)", `${nf(Rfld(), 0)} / ${nf(Rcr, 0)}`, "Ом"], ["R_a + R_ст", nf(Rarm() + (motor() ? +X.p.Rst : 0), 2), "Ом"], ["I_a / Iн", nf(st.Ia / M.In, 2)], ["Хамгаалалт", st.trip || "хэвийн"]];
    },
    busy: () => st.on,
    snap: () => ({ st: Object.assign({}, st, { tr: st.tr.slice(-200) }), recs, fam }),
    load(s) { if (!s || !s.st) return; Object.assign(st, s.st); recs = Array.isArray(s.recs) ? s.recs : []; fam = String(s.fam || ""); test = X.p.test; X.act("start", { n: st.on ? "Зогсоох" : "Асаах", on: st.on }); setChart(); },
  };
  shadow(body); shadow(lm);
  return I;
};

/* ======================= ac — хувьсах гүйдлийн RLC хэлхээ ======================= */
ME.ac = (X) => {
  const R0 = rng(311);
  let recs = [], gmode = 0, ovT = 0, scT = 0, tv = 0, ucT = 0, chartKey = "";
  const conn = () => X.p.conn;
  const Rc = () => 0.5 + +X.p.L * 0.02;                                   // ороомгийн идэвхтэй эсэргүүцэл (зэс)
  const Lh = () => +X.p.L * 1e-3 * (X.p.fault === "turns" ? 0.7 : 1), Cf = () => +X.p.C * 1e-6;
  const f0 = () => 1 / (TAU * Math.sqrt(Lh() * Math.max(1e-12, Cf())));
  // нийлмэл хэлбэрээр шийдэх: a, b, c — R, L, C салааны хүчдэл (цуваа) эсвэл гүйдэл (зэрэгцээ, cos φ)
  function solve(f, o = {}) {
    const w = TAU * Math.max(0.01, f), U = o.U ?? +X.p.U, cn = o.conn ?? conn(), R = +X.p.R, Cv = o.C ?? Cf(), turns = X.p.fault === "turns";
    const ZR = C(R, 0), ZL = C(Rc() * (turns ? 1.6 : 1), w * Lh()), ZC = X.p.fault === "cshort" ? C(0.05, 0) : X.p.fault === "copen" || Cv <= 0 ? C(1e9, 0) : C(0, -1 / (w * Cv));
    const Uc = C(U, 0); let I, a, b, c, Z;
    if (cn === "ser") { Z = cadd(cadd(ZR, ZL), ZC); I = cdiv(Uc, Z); a = cmul(I, ZR); b = cmul(I, ZL); c = cmul(I, ZC); }
    else if (cn === "par") { a = cdiv(Uc, ZR); b = cdiv(Uc, ZL); c = cdiv(Uc, ZC); I = cadd(cadd(a, b), c); Z = cdiv(Uc, I); }
    else { a = cdiv(Uc, cadd(ZR, ZL)); b = a; c = cdiv(Uc, ZC); I = cadd(a, c); Z = cdiv(Uc, I); }
    const S = cmul(Uc, cconj(I)), Sm = cabs(S);
    return { f, w, U, I, Z, a, b, c, P: S[0], Q: S[1], S: Sm, pf: Sm > 1e-12 ? S[0] / Sm : 1, phi: -carg(I), XL: w * Lh(), XC: 1 / (w * Math.max(1e-12, Cv)) };
  }
  // хагас чадлын давтамжууд (цуваа: |I| = I_max/√2)
  function band() {
    const fr = f0(), Im = cabs(solve(fr).I), tgt = Im / SQ2, bis = (a, b, up) => { for (let k = 0; k < 50; k++) { const m = Math.sqrt(a * b); (cabs(solve(m).I) < tgt) === up ? (b = m) : (a = m); } return Math.sqrt(a * b); };
    if (conn() !== "ser" || !(fr > 0.5)) return null; const f1 = bis(fr / 50, fr, false), f2 = bis(fr, fr * 50, true); return { f1, f2, Q: fr / (f2 - f1), Im };
  }
  const fmax = () => conn() === "pfc" ? 100 : clamp(f0() * 2.6, 60, 2000);

  /* ---- 3D: генератор, эсэргүүцлийн хайрцаг, ороомог, конденсатор, осциллограф, мультиметр ---- */
  const bench = X.box(13.4, 0.12, 3.6, "#e7e5e4", { r: 0.8 }); X.add(bench, -0.6, 0, 0.2);
  const gen = X.device({ w: 2.0, h: 1.3, d: 1.4, color: "#1f2937", screen: { w: 1.4, h: 0.42, y: 0.95, bg: "#04110c", px: 300 }, knobs: [[-0.6, 0.35, "#e5e7eb"], [0, 0.35, "#e5e7eb"], [0.6, 0.35, "#dc2626"]] });
  X.add(gen.g, -5.9, 0.12, 0.2); X.tag(gen.g, "Функциональ генератор + чадлын өсгөгч (0–240 В, 5 Гц…2 кГц), гаралтын эсэргүүцэл ≈ 0");
  const rbox = X.device({ w: 1.5, h: 0.7, d: 1.0, color: "#78350f", screen: false, knobs: [[-0.5, 0.35], [-0.17, 0.35], [0.17, 0.35], [0.5, 0.35]], label: "R", labelY: 0.12 }); X.add(rbox.g, -3.7, 0.12, 0.2);
  X.tag(rbox.g, "Декад эсэргүүцлийн хайрцаг R (0.1 % анги)");
  const coil = new T.Group(); X.add(coil, -1.5, 0.12, 0.2); coil.add(X.box(1.2, 0.12, 1.0, "#334155"));
  const [wcv, wc] = canvas(64, 256); for (let i = 0; i < 64; i++) { wc.fillStyle = i % 2 ? "#b45309" : "#ea8a2c"; wc.fillRect(0, i * 4, 64, 4); }
  const wTex = ctex(wcv); wTex.wrapS = wTex.wrapT = T.RepeatWrapping; wTex.repeat.set(6, 3);
  const wind = X.cyl(0.42, 0.42, 1.0, own(X, "#ffffff", { map: wTex, m: 0.55, r: 0.35 }), { seg: 30 }); wind.rotation.z = Math.PI / 2; wind.position.set(0.5, 0.55, 0); coil.add(wind);
  const core = X.cyl(0.2, 0.2, 1.3, "#6b7280", { m: 0.7, r: 0.4 }); core.rotation.z = Math.PI / 2; core.position.set(0.65, 0.55, 0); coil.add(core);
  X.tag(coil, "Ороомог L (ферромагнит гол сөрөнгөтэй), идэвхтэй эсэргүүцэл R_L = 0.5 + 0.02·L[мГн] Ом");
  const cbox = X.device({ w: 1.3, h: 0.7, d: 1.0, color: "#1e3a8a", screen: false, knobs: [[-0.4, 0.35, "#e5e7eb"], [0, 0.35, "#e5e7eb"], [0.4, 0.35, "#e5e7eb"]], label: "C", labelY: 0.12, labelColor: "#e0e7ff" }); X.add(cbox.g, 0.6, 0.12, 0.2);
  X.tag(cbox.g, "Конденсаторын батерей (декад), U_н = 160 В");
  // cos φ туршилт: хөдөлгүүр (RL ачаалал) ба конденсаторын батерей
  const pfcG = new T.Group(); X.g.add(pfcG);
  const mot = X.cyl(0.55, 0.55, 1.4, "#2f6f9f", { seg: 30, m: 0.35, r: 0.45 }); mot.rotation.z = -Math.PI / 2; mot.position.set(-2.2, 0.75, 0.2); pfcG.add(mot);
  const mfan = X.cyl(0.5, 0.5, 0.3, "#3b4652", { seg: 30 }); mfan.rotation.z = -Math.PI / 2; mfan.position.set(-2.5, 0.75, 0.2); pfcG.add(mfan);
  X.tag(mot, "Асинхрон хөдөлгүүр — RL ачаалал (cos φ ≈ 0.6–0.8)");
  const capsG = new T.Group(); capsG.position.set(0.6, 0.12, 0.2); pfcG.add(capsG);
  for (let i = 0; i < 3; i++) { const cy = X.cyl(0.22, 0.22, 0.9, "#94a3b8", { m: 0.6, seg: 20 }); cy.position.set(-0.5 + i * 0.5, 0, 0); capsG.add(cy); const tp = X.cyl(0.08, 0.08, 0.12, "#111827", { seg: 10 }); tp.position.set(-0.5 + i * 0.5, 0.9, 0); capsG.add(tp); }
  X.tag(capsG, "Косинусын конденсаторын батерей (400 В) — реактив чадлыг газар дээр нь нөхнө");
  const scope = X.device({ w: 3.0, h: 2.0, d: 1.4, color: "#d1d5db", screen: { w: 2.4, h: 1.35, y: 1.2, bg: "#0a0f0a", px: 600 }, knobs: [[-1.1, 0.25], [-0.6, 0.25], [0.6, 0.25, "#facc15"], [1.1, 0.25, "#22d3ee"]] });
  X.add(scope.g, 3.6, 0.12, -0.3, -0.25); X.tag(scope.g, "Хоёр сувгийн осциллограф: CH1 — u(t), CH2 — i(t) (шунтаар)");
  const dscr = [0, 1, 2].map((i) => { const g = new T.Group(); X.add(g, -3.7 + i * 2.1, 0.12, 1.55); g.add(X.rbox(1.0, 0.2, 0.62, 0.05, "#facc15")); const s = X.screen(0.8, 0.36, { px: 220, bg: "#cbd5c0", fg: "#111827" }); s.mesh.rotation.x = -Math.PI / 2 + 0.35; s.mesh.position.set(0, 0.32, 0); g.add(s.mesh); const st2 = X.box(0.8, 0.22, 0.06, "#facc15"); st2.position.set(0, 0.12, -0.1); st2.rotation.x = 0.35; g.add(st2); X.tag(g, "Цахим мультиметр (True RMS)"); return s; });
  const P0 = [[-4.9, 0.6, 0.9], [-4.4, 0.6, 0.9], [-3.0, 0.6, 0.9], [-2.2, 0.6, 0.9], [-0.4, 0.6, 0.9], [0.0, 0.6, 0.9], [1.3, 0.6, 0.9], [1.6, 0.3, 1.0], [-5.0, 0.3, 1.0], [-4.9, 0.6, 0.9]];
  X.add(X.tube(P0, 0.03, "#dc2626", { r: 0.5, seg: 120 }));
  const pl = pulses(X, P0, 30, 0.05, "#fde047"); X.g.add(pl.mesh);
  const bd = board(X, 6.0, 2.6, { px: 1100, y: 2.0 }); X.add(bd.g, -2.4, 0, -2.6); X.tag(bd.g, "Эргэх фазорын диаграмм ба долгионы хэлбэр (фазор → проекц → синусоид)");
  const lbl = X.label("", [-1.5, 2.0, 0.2]);

  function setChart() {
    const cn = conn(), fm = fmax(), pts = (fn) => { const o = []; for (let i = 0; i <= 160; i++) { const f = Math.max(1, fm * i / 160); o.push([f, fn(solve(f))]); } return o; };
    const rp = recs.filter((r) => r.cn === cn), fr = f0();
    if (cn === "pfc") {
      const Cs = [], I0 = cabs(solve(+X.p.f, { C: 0 }).I) || 1, pfS = [], iS = [];
      for (let i = 0; i <= 80; i++) { const c = i * 2.5e-6, o = solve(+X.p.f, { C: c }); pfS.push([c * 1e6, o.pf * Math.sign(o.phi || 1)]); iS.push([c * 1e6, cabs(o.I) / I0]); Cs.push(c); }
      X.chartCfg({ x: "C, мкФ", y: "cos φ (− емк.), I / I(C=0)", type: "line", series: [{ n: "cos φ", c: "#2563eb" }, { n: "I/I₀", c: "#dc2626" }, { n: "Одоо", c: "#0f172a" }], lines: [{ y: 0.95, n: "0.95", c: "#16a34a" }, { x: +X.p.C, c: "#94a3b8" }], xr: [0, 200], yr: [-1, 1.4] });
      X.plotSet(0, pfS); X.plotSet(1, iS); const o = solve(+X.p.f); X.plotSet(2, [[+X.p.C, o.pf * Math.sign(o.phi || 1)]]); return;
    }
    if (gmode === 0) {
      if (cn === "ser") { X.chartCfg({ x: "f, Гц", y: "I, мА", type: "line", series: [{ n: "I(f)", c: "#dc2626" }, { n: "Бүртгэл", c: "#0f172a" }], lines: [{ x: fr, n: "f₀", c: "#16a34a" }, { x: +X.p.f, c: "#94a3b8" }], xr: [0, fm] }); X.plotSet(0, pts((o) => cabs(o.I) * 1e3)); }
      else { X.chartCfg({ x: "f, Гц", y: "|Z|, Ом", type: "line", series: [{ n: "|Z|(f)", c: "#7c3aed" }, { n: "Бүртгэл", c: "#0f172a" }], lines: [{ x: fr, n: "f₀", c: "#16a34a" }, { x: +X.p.f, c: "#94a3b8" }], xr: [0, fm] }); X.plotSet(0, pts((o) => Math.min(1e5, cabs(o.Z)))); }
      X.plotSet(1, rp.map((r) => [r.f, cn === "ser" ? r.I * 1e3 : r.U / Math.max(1e-9, r.I)]).sort((a, b) => a[0] - b[0]));
    } else if (gmode === 1) {
      const ser = cn === "ser", k = ser ? 1 : 1e3;
      X.chartCfg({ x: "f, Гц", y: ser ? "U_R, U_L, U_C, В" : "I, I_R, I_L, I_C, мА", type: "line", series: [{ n: ser ? "U_R" : "I_R", c: "#f59e0b" }, { n: ser ? "U_L" : "I_L", c: "#2563eb" }, { n: ser ? "U_C" : "I_C", c: "#dc2626" }, { n: ser ? "U" : "I", c: "#0f172a" }], lines: [{ x: fr, n: "f₀", c: "#16a34a" }], xr: [0, fm] });
      X.plotSet(0, pts((o) => cabs(o.a) * k)); X.plotSet(1, pts((o) => cabs(o.b) * k)); X.plotSet(2, pts((o) => Math.min(5000, cabs(o.c) * k))); X.plotSet(3, pts((o) => ser ? o.U : cabs(o.I) * k));
    } else {
      X.chartCfg({ x: "f, Гц", y: "φ, ° (+ индуктив)", type: "line", series: [{ n: "φ(f)", c: "#7c3aed" }, { n: "Бүртгэл", c: "#0f172a" }], lines: [{ y: 0, c: "#94a3b8" }, { x: fr, n: "f₀", c: "#16a34a" }], xr: [0, fm], yr: [-95, 95] });
      X.plotSet(0, pts((o) => o.phi * DEG)); X.plotSet(1, rp.map((r) => [r.f, r.phi]).sort((a, b) => a[0] - b[0]));
    }
  }
  // фазор (эргэх) + долгион: самбар
  function drawBoard() { bd.scr.set((c, W, H) => {
    const o = solve(+X.p.f), cn = conn(); c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    const cx = 270, cy = H / 2 + 20, ref = cn === "ser" ? -carg(o.I) : 0, rot = (z) => cmul(z, cpol(1, tv + ref));
    const Um = Math.max(o.U, cabs(o.a), cabs(o.b), cabs(o.c), 1e-9), Im = Math.max(cabs(o.I), cn === "ser" ? 0 : Math.max(cabs(o.a), cabs(o.b), cabs(o.c)), 1e-9);
    const su = 200 / (cn === "ser" ? Math.max(Um, cabs(cadd(o.a, o.b))) : Um), si = 200 / (cn === "ser" ? Im : Math.max(Im, cabs(cadd(o.a, o.b))));
    txt(c, "Эргэх фазор → проекц = агшин утга", 20, 32, { f: F(30, 800) });
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 230, cy); c.lineTo(cx + 230, cy); c.moveTo(cx, cy - 230); c.lineTo(cx, cy + 230); c.stroke();
    const P = (z, s) => { const r = rot(z); return [cx + r[0] * s, cy - r[1] * s]; };
    if (cn === "ser") {
      const A = o.a, B = cadd(o.a, o.b), Cc = cadd(B, o.c);
      arrow(c, cx, cy, ...P(A, su), "#f59e0b", 4, "U_R"); arrow(c, ...P(A, su), ...P(B, su), "#2563eb", 4, "U_L"); arrow(c, ...P(B, su), ...P(Cc, su), "#dc2626", 4, "U_C");
      arrow(c, cx, cy, ...P(C(o.U, 0), su), "#0f172a", 5, "U"); arrow(c, cx, cy, ...P(csc(o.I, 0.8 * si), 1), "#16a34a", 4, "I");
    } else {
      const A = o.a, B = cn === "par" ? cadd(o.a, o.b) : o.a, Cc = cadd(B, o.c);
      arrow(c, cx, cy, ...P(A, si), cn === "par" ? "#f59e0b" : "#2563eb", 4, cn === "par" ? "I_R" : "I_ач"); if (cn === "par") arrow(c, ...P(A, si), ...P(B, si), "#2563eb", 4, "I_L"); arrow(c, ...P(B, si), ...P(Cc, si), "#dc2626", 4, "I_C");
      arrow(c, cx, cy, ...P(o.I, si), "#16a34a", 5, "I"); arrow(c, cx, cy, ...P(C(o.U * 0.8, 0), su), "#0f172a", 4, "U");
    }
    // долгион 2 үе: u(t), i(t), курсор = фазорын одоогийн өнцөг
    const x0 = 560, w = W - x0 - 20, Uu = [], Ii = [], k = 1 / Math.max(1e-9, Math.SQRT2 * o.U), ki = 1 / Math.max(1e-9, Math.SQRT2 * cabs(o.I));
    for (let i = 0; i <= 200; i++) { const a = i / 200 * 2 * TAU; Uu.push([i / 100, SQ2 * o.U * Math.sin(a) * k]); Ii.push([i / 100, SQ2 * cabs(o.I) * Math.sin(a - o.phi) * ki]); }
    const cur = ((tv % TAU) + TAU) % TAU / TAU;
    gplot(c, x0, 50, w, H - 200, [{ pts: Uu, c: "#0f172a", w: 3 }, { pts: Ii, c: "#16a34a", w: 3 }], { xr: [0, 2], yr: [-1.2, 1.2], xl: "t / T", yl: "u, i (о.н.)", fs: 22, lines: [{ x: cur, c: "#94a3b8" }, { x: cur + 1, c: "#94a3b8" }] });
    const ph = o.phi * DEG, chipL = [[`f = ${nf(o.f, 1)} Гц`, "#334155"], [`f₀ = ${nf(f0(), 1)} Гц`, "#16a34a"], [`|Z| = ${nf(cabs(o.Z), 1)} Ом`, "#7c3aed"], [`φ = ${nf(ph, 1)}°`, Math.abs(ph) < 2 ? "#16a34a" : ph > 0 ? "#2563eb" : "#dc2626"], [`cos φ = ${nf(o.pf, 3)}`, "#0f172a"]];
    chips(c, chipL, x0, H - 118, 24, W - 8);
    txt(c, Math.abs(ph) < 2 ? "Резонанс: φ ≈ 0, X_L = X_C" : ph > 0 ? "Индуктив: u түрүүлнэ" : "Багтаамжит: i түрүүлнэ", 20, H - 26, { f: F(28, 800), c: Math.abs(ph) < 2 ? "#16a34a" : "#334155" });
  }); }
  function drawScope() { scope.scr.set((c, W, H) => {
    const o = solve(+X.p.f); c.fillStyle = "#06120a"; c.fillRect(0, 0, W, H); c.strokeStyle = "#173a22"; c.lineWidth = 1;
    for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(i * W / 10, 0); c.lineTo(i * W / 10, H); c.stroke(); } for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(0, i * H / 8); c.lineTo(W, i * H / 8); c.stroke(); }
    const vd = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100], um = SQ2 * o.U, im = SQ2 * cabs(o.I), v1 = vd.find((v) => v * 3.6 >= um) ?? 100, v2 = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].find((v) => v * 3.6 >= im) ?? 10;
    const tdiv = 2 / (o.f || 1) / 10, tr = (fn, col) => { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 300; i++) { const t = i / 300 * 10 * tdiv, y = H / 2 - fn(t) / 4 * H / 2; i ? c.lineTo(i / 300 * W, y) : c.moveTo(0, y); } c.stroke(); };
    tr((t) => um * Math.sin(TAU * o.f * t) / v1, "#facc15"); tr((t) => im * Math.sin(TAU * o.f * t - o.phi) / v2 + R0.g() * 0.01, "#22d3ee");
    c.font = FM(20); c.fillStyle = "#facc15"; c.fillText(`CH1 ${v1} В/дел`, 10, 24); c.fillStyle = "#22d3ee"; c.fillText(`CH2 ${v2} А/дел`, 200, 24); c.fillStyle = "#e5e7eb"; c.fillText(`${eng(tdiv, "с")}/дел  Δφ=${nf(o.phi * DEG, 1)}°`, 10, H - 12);
  }); }
  function record() {
    const o = solve(+X.p.f), n = () => 1 + R0.g() * 0.003, cn = conn(), I = cabs(o.I) * n();
    const r = { cn, f: +X.p.f, U: o.U * n(), I, a: cabs(o.a) * n(), b: cabs(o.b) * n(), c: cabs(o.c) * n(), phi: o.phi * DEG + R0.g() * 0.3, pf: o.pf, P: o.P, C: +X.p.C };
    recs.push(r); const u = cn === "ser" ? 1 : 1e3, s = (v) => +(v * u).toPrecision(4);
    X.row([nf(r.f, 1), nf(r.U, 2), +r.I.toPrecision(4), s(r.a) + (cn === "ser" ? " В" : " мА"), s(r.b) + (cn === "ser" ? " В" : " мА"), s(r.c) + (cn === "ser" ? " В" : " мА"), nf(r.phi, 1), nf(r.pf, 3), nf(r.P, 3)]);
    X.step(cn === "ser" ? 1 : cn === "par" ? 4 : 5); setChart();
  }
  function check() {
    const cn = conn(), fr = f0(), f = +X.p.f, o = solve(f);
    if (cn === "pfc") { const o0 = solve(f, { C: 0 }), tg1 = Math.tan(Math.acos(clamp(o0.pf, 0, 1))), tg2 = Math.tan(Math.acos(0.95)), Cn = o0.P * (tg1 - tg2) / (TAU * f * o.U * o.U) * 1e6;
      X.result(`cos φ₁ = ${nf(o0.pf, 3)} (C = 0), P = ${nf(o0.P, 0)} Вт. cos φ₂ = 0.95-д: <b>C = P·(tg φ₁ − tg φ₂)/(ω·U²) = ${nf(Cn, 1)} мкФ</b>, Q_c = ${nf(o0.P * (tg1 - tg2), 0)} вар. Одоо C = ${X.p.C} мкФ → cos φ = ${nf(o.pf, 3)} ${o.phi < 0 ? "(хэт нөхсөн — багтаамжит!)" : ""}; гүйдэл ${nf(cabs(o0.I), 2)} → ${nf(cabs(o.I), 2)} А.`);
      if (o.pf >= 0.95 && o.phi >= 0) { X.note("Зөв: cos φ ≥ 0.95, индуктив хэвээр (хэт нөхөөгүй)"); X.step(5); } else X.note(o.phi < 0 ? "Хэт нөхсөн: багтаамжит горим — C-г бууруул" : "cos φ < 0.95 — C-г нэмэгдүүл", true); return; }
    const err = Math.abs(f - fr) / fr * 100, b = band();
    // хэмжсэн цэгүүдээс: I_max, хагас чадлын огтлолцлыг шугаман интерполяцаар
    let meas = ""; const rp = recs.filter((r) => r.cn === "ser").sort((p, q) => p.f - q.f);
    if (cn === "ser" && rp.length >= 5) { let im = 0; rp.forEach((r, i) => { if (r.I > rp[im].I) im = i; }); const tg = rp[im].I / SQ2; let f1 = NaN, f2 = NaN;
      for (let i = im; i > 0; i--) if (rp[i - 1].I < tg) { f1 = lerp(rp[i - 1].f, rp[i].f, (tg - rp[i - 1].I) / (rp[i].I - rp[i - 1].I)); break; }
      for (let i = im; i < rp.length - 1; i++) if (rp[i + 1].I < tg) { f2 = lerp(rp[i].f, rp[i + 1].f, (rp[i].I - tg) / (rp[i].I - rp[i + 1].I)); break; }
      meas = Number.isFinite(f1) && Number.isFinite(f2) ? ` <b>Хэмжилтээс:</b> f₀ ≈ ${nf(rp[im].f, 1)} Гц, Δf ≈ ${nf(f2 - f1, 1)} Гц → Q ≈ ${nf(rp[im].f / (f2 - f1), 2)} (цэг цөөн бол бүдүүн үнэлгээ).` : " Хэмжсэн цэгүүд хагас чадлын түвшнийг (I_max/√2) хоёр талаас нь хамрахгүй байна — f₀-ийн орчимд нягт бүртгэ."; }
    if (cn === "ser") X.result(`f₀ = 1/(2π√LC) = <b>${nf(fr, 1)} Гц</b>; таны f = ${nf(f, 1)} Гц (зөрүү ${nf(err, 1)} %). ${b ? `Хагас чадлын давтамж f₁ = ${nf(b.f1, 1)}, f₂ = ${nf(b.f2, 1)} Гц → Δf = ${nf(b.f2 - b.f1, 1)} Гц, <b>Q = f₀/Δf = ${nf(b.Q, 2)}</b> (онол: ω₀L/R_Σ = ${nf(TAU * fr * Lh() / (+X.p.R + Rc()), 2)}); резонансд U_L = U_C = Q·U = ${nf(cabs(solve(fr).c), 1)} В.` : ""}${meas}`);
    else X.result(`Гүйдлийн резонанс: f₀ ≈ ${nf(fr, 1)} Гц (R_L-ийг тооцвол ${nf(fr * Math.sqrt(Math.max(0, 1 - Rc() ** 2 * Cf() / Lh())), 1)} Гц); таны f = ${nf(f, 1)} Гц (${nf(err, 1)} %). Резонансд |Z| ≈ ${nf(cabs(solve(fr).Z), 0)} Ом максимум, I_L ≈ I_C = ${nf(cabs(solve(fr).c) * 1e3, 1)} мА ≫ I = ${nf(cabs(solve(fr).I) * 1e3, 2)} мА.`);
    if (err <= 2) { X.note("Резонансыг зөв олсон ✓"); X.step(2); X.step(3); } else X.note(`Резонанс биш: зөрүү ${nf(err, 1)} % — φ = 0 болтол f-ийг тохируул`, true);
  }
  const I = {
    title: "Хувьсах гүйдлийн RLC хэлхээ: эргэх фазор, осциллограм, импеданс, хүчдэлийн ба гүйдлийн резонанс, Q-хүчин зүйл, чадал, cos φ сайжруулах",
    goal: "Синусоид гүйдлийн <b>цуваа ба зэрэгцээ RLC</b> хэлхээнд хүчдэл, гүйдэл, фазын шилжилтийг хэмжиж <b>фазорын диаграмм</b> байгуулах; давтамжийн шинж I(f), |Z|(f), φ(f)-ээс <b>хүчдэлийн (цуваа) ба гүйдлийн (зэрэгцээ) резонанс</b>, хагас чадлын зурвас, <b>Q-хүчин зүйл</b>-ийг тодорхойлох; идэвхтэй P, реактив Q, бүрэн S чадал, <b>cos φ</b>-ийг тооцож RL ачаалалд конденсатор залгаж <b>чадлын коэффициентийг сайжруулах</b>.",
    kit: ["Функциональ генератор + чадлын өсгөгч (5 Гц – 2 кГц)", "Декад эсэргүүцлийн хайрцаг", "Ороомог (сөрөнгөтэй, 1–500 мГн)", "Конденсаторын декад (0.1–200 мкФ, 160 В)", "Хоёр сувгийн осциллограф, гүйдлийн шунт", "Цахим мультиметр (True RMS) ×3", "Ваттметр / чадлын анализатор", "Асинхрон хөдөлгүүр ба косинусын конденсатор (cos φ туршилт)"],
    theory: "<p><b>Эсэргүүцлүүд:</b> X<sub>L</sub> = ωL, X<sub>C</sub> = 1/(ωC); цуваа Z = R + j(X<sub>L</sub> − X<sub>C</sub>), |Z| = √(R² + (X<sub>L</sub> − X<sub>C</sub>)²), φ = arctg((X<sub>L</sub> − X<sub>C</sub>)/R). Ů = Ů<sub>R</sub> + Ů<sub>L</sub> + Ů<sub>C</sub> — <b>вектор нийлбэр</b>, арифметик нийлбэр U-ээс их байж болно.</p>" +
      "<p><b>Хүчдэлийн резонанс</b> (цуваа): X<sub>L</sub> = X<sub>C</sub> → f₀ = 1/(2π√(LC)), Z = R (min), I = U/R (max), φ = 0; U<sub>L</sub> = U<sub>C</sub> = Q·U, Q = ω₀L/R = (1/R)·√(L/C) (сайн чанар). Хагас чадлын зурвас Δf = f₂ − f₁ = f₀/Q.</p>" +
      "<p><b>Гүйдлийн резонанс</b> (зэрэгцээ): B<sub>L</sub> = B<sub>C</sub> → Y = G (min), I = U·G (min), I<sub>L</sub> = I<sub>C</sub> = Q·I; бодит ороомогтой (R<sub>L</sub>): f₀′ = f₀·√(1 − R<sub>L</sub>²C/L).</p>" +
      "<p><b>Чадал:</b> P = U·I·cos φ (Вт), Q = U·I·sin φ (вар), S = U·I = √(P² + Q²) (ВА). <b>cos φ сайжруулах:</b> Q<sub>c</sub> = P·(tg φ₁ − tg φ₂), C = Q<sub>c</sub>/(ω·U²). cos φ бага → шугамын гүйдэл, алдагдал ΔP = 3I²R өснө; хэт нөхвөл багтаамжит горим, хүчдэл өснө.</p>",
    safety: "Резонансын үед ороомог, конденсатор дээрх хүчдэл тэжээлийнхээс Q дахин их — 160 В-оос хэтрүүлэхгүй (конденсатор цоорно); 230 В-ын хэлхээг тасалсны дараа конденсаторыг цэнэггүй болгоно (разрядын эсэргүүцэл); осциллографын газардуулгыг хэлхээний нэг цэгт л холбоно.",
    steps: ["Хэлхээг угсарч генераторын хүчдэл U-г тогтооно", "Давтамжийг өөрчилж I, U_R, U_L, U_C-г бүртгэнэ", "Резонансын давтамж f₀-ийг (I max, φ = 0) олж онолынхтой харьцуулна", "Хагас чадлын давтамжаас зурвасын өргөн, Q-г тодорхойлно", "Зэрэгцээ холболтод гүйдлийн резонансыг (I min, I_L ≈ I_C ≫ I) ажиглана", "RL ачаалалд конденсатор залгаж cos φ-г 0.95 болгоно", "Фазорын диаграмм ба осциллограмаас фазын шилжилтийг уншина"],
    params: [
      { k: "conn", n: "Хэлхээ", opts: [["ser", "R–L–C цуваа (хүчдэлийн резонанс)"], ["par", "R ∥ L ∥ C зэрэгцээ (гүйдлийн резонанс)"], ["pfc", "RL ачаалал ∥ C (cos φ сайжруулах)"]], v: "ser" },
      { k: "R", n: "Эсэргүүцэл R", u: "Ом", min: 1, max: 500, step: 0.5, v: 20 },
      { k: "L", n: "Индукц L", u: "мГн", min: 1, max: 500, step: 1, v: 100 },
      { k: "C", n: "Багтаамж C", u: "мкФ", min: 0, max: 200, step: 0.1, v: 10 },
      { k: "f", n: "Давтамж f", u: "Гц", min: 5, max: 2000, step: 0.5, v: 50 },
      { k: "U", n: "Тэжээлийн хүчдэл U (RMS)", u: "В", min: 0, max: 240, step: 0.5, v: 10 },
      { k: "fault", n: "Гэмтэл", opts: [["none", "Байхгүй"], ["turns", "Ороомгийн гогцоо хоорондын богино (L −30 %)"], ["cshort", "Конденсатор цоорсон (богино)"], ["copen", "Конденсаторын хэлхээ тасарсан"]], v: "none" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "sweep", n: "Давтамжийн шүүрдэлт", icon: "timer" }, { k: "check", n: "Резонанс / cos φ шалгах", icon: "check" }, { k: "graph", n: "График: I / U салаа / φ", icon: "chart" }, { k: "mains", n: "Сүлжээ 230 В, 50 Гц", icon: "bolt" }],
    chart: { x: "f, Гц", y: "I, мА", type: "line", series: [{ n: "I(f)", c: "#dc2626" }] },
    cols: ["f, Гц", "U, В", "I, А", "R-салаа", "L-салаа", "C-салаа", "φ, °", "cos φ", "P, Вт"],
    view: { pos: [0.0, 6.6, 13.8], target: [-0.6, 1.4, -0.6] },
    reset() { recs = []; gmode = 0; X.result(null); X.plotClear(); I.onParam("conn", X.p.conn); },
    onParam(k, v) {
      if (k === "conn") { const p = v === "pfc"; pfcG.visible = p; coil.visible = cbox.g.visible = !p; if (p) { X.setParam("R", 12); X.setParam("L", 40); X.setParam("C", 0); X.setParam("U", 230); X.setParam("f", 50); X.note("cos φ: хөдөлгүүрийн эквивалент R = 12 Ом, L = 40 мГн; C-г нэмж нөхнө"); } }
      if (k === "U" && conn() !== "pfc" && +v > 50) X.note("Резонанс ойролцоо U_C = Q·U их болно — конденсаторын 160 В-ын хязгаарыг ажигла", true);
      if (k === "fault" && v !== "none") X.note({ turns: "Ороомгийн гогцоо хоорондын богино: L буурч, R_L ба халалт өснө → f₀ шилжинэ", cshort: "Конденсатор цоорсон: C салаа богино залгаа", copen: "Конденсатор тасарсан: зөвхөн RL" }[v], true);
      chartKey = "";
    },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "sweep") { scT = 0; I._sw = { i: 0 }; X.note("Давтамжийг 0.2·f₀ … 2.5·f₀ хооронд 15 цэгээр шүүрдэнэ"); }
      else if (k === "check") check();
      else if (k === "graph") { gmode = (gmode + 1) % 3; chartKey = ""; X.step(6); X.note(["I(f) / |Z|(f) — резонансын муруй", "Салааны хүчдэл/гүйдэл — Q·U, Q·I", "φ(f) — фазын шинж"][gmode]); }
      else if (k === "mains") { X.setParam("U", 230); X.setParam("f", 50); chartKey = ""; X.note("Сүлжээний хүчдэл 230 В, 50 Гц"); }
    },
    tick(dt) {
      tv += dt * TAU * 0.25;
      // шүүрдэлт: f-ийг шатлан өөрчилж бүртгэнэ
      if (I._sw && (scT += dt) > 0.5) { scT = 0; const i = I._sw.i++, fr = f0(), fs = conn() === "pfc" ? null : clamp(fr * (0.2 + i * 0.165), 5, 2000);
        if (!fs || i > 14) { I._sw = null; X.note("Шүүрдэлт дууслаа — «Резонанс шалгах»"); } else { X.setParam("f", +fs.toFixed(1)); record(); } }
      const o = solve(+X.p.f), key = [X.p.conn, X.p.R, X.p.L, X.p.C, X.p.f, X.p.U, X.p.fault, gmode].join("|");
      if (key !== chartKey) { chartKey = key; setChart(); }
      // конденсатор хүчдэлийн хязгаар
      if (conn() !== "pfc" && cabs(conn() === "ser" ? o.c : C(o.U, 0)) > 160 && X.p.fault === "none") { ucT += dt; if (ucT > 1.2) { ucT = 0; X.setParam("fault", "cshort"); X.note(`Конденсатор цоорлоо: U_C = ${nf(cabs(o.c), 0)} В > 160 В (резонансын хэт хүчдэл)!`, true); chartKey = ""; } } else ucT = 0;
      pl.set(cabs(o.I) > 1e-4 && o.U > 0, clamp(cabs(o.I) * 2, 0.1, 3)); pl.tick(dt);
      core.position.x = 0.65 - 0.4 * (1 - +X.p.L / 500); mot.rotation.x += o.U > 0 && conn() === "pfc" ? dt * 4 : 0;
      if ((ovT += dt) > 0.1) { ovT = 0; drawBoard(); const cn = conn(), u = cn === "ser" ? 1 : 1e3, un = cn === "ser" ? "В" : "мА";
        [["U_R", "I_R"], ["U_L", "I_L"], ["U_C", "I_C"]].forEach((nm, i) => setL(dscr[i], [`${cn === "ser" ? nm[0] : cn === "pfc" ? ["I_ач", "I_ач", "I_C"][i] : nm[1]}`, `${+(cabs([o.a, o.b, o.c][i]) * (cn === "pfc" ? 1 : u)).toPrecision(4)} ${cn === "pfc" ? "А" : un}`]));
        setL(gen.scr, [`${nf(+X.p.f, 1)} Гц`, `${nf(o.U, 1)} В~`]); setL(lbl, `I = ${+cabs(o.I).toPrecision(3)} А · φ = ${nf(o.phi * DEG, 1)}° · P = ${nf(o.P, 2)} Вт`); }
      if ((I._sc = (I._sc || 0) + dt) > 0.16) { I._sc = 0; drawScope(); }
    },
    read() {
      const o = solve(+X.p.f), b = conn() === "ser" ? band() : null;
      return [["Хэлхээ", { ser: "цуваа RLC", par: "зэрэгцээ RLC", pfc: "RL ∥ C" }[conn()]], ["U / I", `${nf(o.U, 2)} В / ${+cabs(o.I).toPrecision(4)} А`], ["X_L / X_C", `${nf(o.XL, 2)} / ${nf(o.XC, 2)}`, "Ом"], ["|Z| · φ", `${nf(cabs(o.Z), 2)} Ом · ${nf(o.phi * DEG, 2)}°`],
        [conn() === "ser" ? "U_R / U_L / U_C" : "I_R / I_L / I_C", `${+cabs(o.a).toPrecision(3)} / ${+cabs(o.b).toPrecision(3)} / ${+cabs(o.c).toPrecision(3)}`, conn() === "ser" ? "В" : "А"],
        ["P / Q / S", `${nf(o.P, 2)} Вт / ${nf(o.Q, 2)} вар / ${nf(o.S, 2)} ВА`], ["cos φ", nf(o.pf, 3) + (Math.abs(o.phi) < 0.01 ? "" : o.phi > 0 ? " (инд.)" : " (емк.)")],
        ["f₀ = 1/(2π√LC)", nf(f0(), 2), "Гц"], ["Q (ω₀L/R)", conn() === "ser" ? nf(TAU * f0() * Lh() / (+X.p.R + Rc()), 2) : nf(+X.p.R / (TAU * f0() * Lh()), 2)], ["Δf (f₁…f₂)", b ? `${nf(b.f2 - b.f1, 1)} Гц (${nf(b.f1, 1)}…${nf(b.f2, 1)})` : "—"],
        ["R_L (ороомог)", nf(Rc(), 2), "Ом"], ["Гэмтэл", X.p.fault === "none" ? "байхгүй" : X.p.fault]];
    },
    snap: () => ({ recs, gmode }),
    load(s) { if (!s) return; recs = Array.isArray(s.recs) ? s.recs : []; gmode = +s.gmode || 0; chartKey = ""; },
  };
  shadow(scope.g); shadow(gen.g);
  return I;
};

/* ======================= 3ph — гурван фазын систем ======================= */
ME["3ph"] = (X) => {
  const UF = 230, UL = 400, PR = 2000, R3 = rng(4410), PH = ["A", "B", "C"], PCOL = ["#8b5a2b", "#111827", "#9ca3af"], NCOL = "#2563eb";
  let recs = [], gmode = 0, ovT = 0, key = "", burnT = [0, 0, 0], burned = [false, false, false], seqT = 0;
  const conn = () => X.p.conn;
  const tanOf = (k) => { const t = X.p.type; if (t === "R") return 0; if (t === "RL") return 0.75; if (t === "mot") return 0.62; return [0, 1.732, -1.732][k]; };
  // ачааллын дамжуулалт Y = P/U²·(1 − j·tg φ) (Y: U_ф, Δ: U_ш дээр нэрлэсэн)
  const Yk = (k) => { const p = +X.p["P" + PH[k]] / 100; if (p <= 0 || burned[k]) return C(0, 0); const g = p * PR / ((conn() === "D" ? UL : UF) ** 2); return C(g, -g * tanOf(k)); };
  const E = () => { const s = X.p.fault === "seq" ? -1 : 1; return [cpol(UF, 0), cpol(UF, -s * TAU / 3), cpol(UF, s * TAU / 3)]; };
  function solve() {
    const e = E(), Y = [0, 1, 2].map(Yk), fA = X.p.fault === "A" || (X.p.fault === "short" && conn() !== "Y3"), sh = X.p.fault === "short" && conn() === "Y3";
    if (fA) Y[0] = C(0, 0); if (sh) Y[0] = C(500, 0);
    let U, I, IL, VN = C(0, 0), IN = C(0, 0);
    if (conn() !== "D") {
      const withN = conn() === "Y4" && X.p.fault !== "N";
      if (!withN) { const sY = Y.reduce((a, y) => cadd(a, y), C(0, 0)); VN = cabs(sY) > 1e-12 ? cdiv(Y.reduce((a, y, k) => cadd(a, cmul(e[k], y)), C(0, 0)), sY) : C(0, 0); }
      U = e.map((ek) => csub(ek, VN)); I = U.map((u, k) => cmul(u, Y[k])); IL = I; IN = I.reduce((a, b) => cadd(a, b), C(0, 0));
      if (fA) U[0] = C(0, 0);
    } else {
      let ea = e[0]; if (fA) { const s = cadd(Yk(0), Yk(2)); ea = cabs(s) > 1e-12 ? cdiv(cadd(cmul(e[1], Yk(0)), cmul(e[2], Yk(2))), cadd(Yk(0), Yk(2))) : e[1]; Y[0] = Yk(0); }
      U = [csub(ea, e[1]), csub(e[1], e[2]), csub(e[2], ea)]; I = U.map((u, k) => cmul(u, Y[k]));
      IL = [csub(I[0], I[2]), csub(I[1], I[0]), csub(I[2], I[1])];
    }
    const S = U.map((u, k) => cmul(u, cconj(I[k]))), P = S.reduce((a, s) => a + s[0], 0), Q = S.reduce((a, s) => a + s[1], 0);
    // хоёр ваттметр (Арон): W1 = Re(U_AC·I_A*), W2 = Re(U_BC·I_B*)
    const W1 = cmul(csub(e[0], e[2]), cconj(IL[0]))[0] * (fA ? 0 : 1), W2 = cmul(csub(e[1], e[2]), cconj(IL[1]))[0];
    return { e, U, I, IL, IN, VN, S, P, Q, W1: fA ? 0 : W1, W2, Y };
  }
  /* ---- 3D: хуваарилах самбар, чийдэнгийн 3 тавиур, багаж ---- */
  const pan = cabinet(X, 2.2, 3.0, 0.8, "#d4d9df"); X.add(pan, -6.3, 0, -1.6); X.tag(pan, "Хуваарилах самбар 230/400 В (TN-S): автомат таслуур QF1–3, нейтралын шин N, PE");
  const bks = PH.map((p, i) => { const b = X.box(0.32, 0.55, 0.2, "#f8fafc"); b.position.set(-6.9 + i * 0.4, 1.9, -1.15); X.g.add(b); const h = X.box(0.12, 0.16, 0.1, "#16a34a"); h.position.set(-6.9 + i * 0.4, 2.05, -1.03); X.g.add(h); return h; });
  const nbar = X.box(0.9, 0.12, 0.12, NCOL); X.add(nbar, -6.3, 1.25, -1.15); X.tag(nbar, "Нейтралын шин N (цэнхэр, IEC 60445)");
  const vsw = meter(X, "V", { sub: "U_ш / U_ф", scale: [0, 500] }); vsw.g.position.set(-6.3, 2.95, -1.18); vsw.g.scale.setScalar(0.8); X.g.add(vsw.g);
  const racks = [], bulbs = [], ind = [];
  PH.forEach((p, k) => {
    const g = new T.Group(); X.add(g, -2.6 + k * 2.8, 0, -1.2); racks.push(g);
    g.add(X.box(2.2, 0.1, 0.8, "#334155")); const back = X.box(2.2, 1.9, 0.08, "#e2e8f0"); back.position.z = -0.36; g.add(back);
    const t = X.text(`Фаз ${p} · L${k + 1}`, { w: 1.4, size: 52, color: "#ffffff", bg: PCOL[k] }); t.position.set(0, 1.75, -0.31); g.add(t);
    const arr = []; for (let i = 0; i < 5; i++) { const m = own(X, "#fde68a", { e: "#f59e0b", ei: 0 }), b = new T.Mesh(new T.SphereGeometry(0.16, 14, 10), m); b.position.set(-0.8 + i * 0.4, 0.9, -0.2); g.add(b); const so = X.cyl(0.07, 0.07, 0.2, "#9ca3af", { seg: 10 }); so.position.set(-0.8 + i * 0.4, 0.62, -0.2); g.add(so); arr.push(m); } bulbs.push(arr);
    const coilB = X.cyl(0.22, 0.22, 0.45, "#b45309", { m: 0.5, seg: 18 }); coilB.position.set(0.75, 0.1, 0.15); g.add(coilB); const capB = X.cyl(0.16, 0.16, 0.45, "#1e40af", { seg: 18 }); capB.position.set(0.75, 0.1, 0.15); g.add(capB); ind.push([coilB, capB]);
    X.tag(g, `Фаз ${p} ачаалал: 5 × 400 Вт чийдэн (+ L эсвэл C ачаалал) — гэрлийн урсгал ∝ U^3.4`);
  });
  // асинхрон хөдөлгүүр (тэгш хэмтэй ачаалал): эргэх чиглэл = фазын дараалал
  const motG = new T.Group(); X.add(motG, 5.6, 0, 1.3); const mb = X.cyl(0.6, 0.6, 1.5, "#2f6f9f", { seg: 28, m: 0.35, r: 0.45 }); mb.rotation.z = -Math.PI / 2; mb.position.set(-0.75, 0.75, 0); motG.add(mb);
  motG.add(X.box(1.3, 0.15, 0.9, "#27313b")); const msh = new T.Group(); msh.position.set(0.75, 0.75, 0); motG.add(msh); const mss = X.cyl(0.08, 0.08, 0.4, "#c7ccd4", { m: 0.85, seg: 12 }); mss.rotation.z = -Math.PI / 2; msh.add(mss); const mfan = X.box(0.06, 0.8, 0.14, "#f59e0b"); mfan.position.x = 0.36; msh.add(mfan);
  X.tag(motG, "Асинхрон хөдөлгүүр 3 × 2 кВт (cos φ = 0.85): эргэх чиглэл фазын дарааллаас; фаз тасрахад асахгүй, гүйдэл өснө");
  const am = [...PH.map((p) => meter(X, "A", { sub: "I_" + p, scale: [0, 20] })), meter(X, "A", { sub: "I_N", scale: [0, 20], frame: "#1e3a8a" })];
  am.forEach((m, i) => { m.g.position.set(-4.6 + i * 0.95, 2.95, -1.55); m.g.scale.setScalar(0.85); X.g.add(m.g); });
  const wm = [meter(X, "W₁", { sub: "Арон", scale: [-2000, 6000] }), meter(X, "W₂", { sub: "Арон", scale: [-2000, 6000] })];
  wm.forEach((m, i) => { m.g.position.set(-4.6 + i * 0.95, 1.95, -1.55); m.g.scale.setScalar(0.85); X.g.add(m.g); });
  const fu = new T.Group(); X.add(fu, -4.7, 0, 1.4); fu.add(X.box(0.8, 0.8, 0.2, "#facc15")); const disc = new T.Group(); disc.position.set(0, 0.42, 0.12); fu.add(disc);
  const dm = X.cyl(0.3, 0.3, 0.03, "#111827", { seg: 6 }); dm.rotation.x = Math.PI / 2; disc.add(dm); const dmk = X.box(0.08, 0.28, 0.04, "#ef4444"); dmk.position.set(0, 0.14, 0.03); disc.add(dmk);
  X.tag(fu, "Фазын дараалал заагч (ФУ-2): диск цагийн зүүний дагуу эргэвэл ABC (шууд), эсрэг — ACB");
  // кабель: самбараас тавиур тус бүр (L1–L3) ба N; гүйдлийн импульс
  const cab = [], pls = [];
  for (let k = 0; k < 4; k++) {
    const x1 = k < 3 ? -2.6 + k * 2.8 : 3.8, z = 1.0 + k * 0.18, pts = [[-6.3 + (k - 1.5) * 0.25, 0.45, -1.15], [-6.3 + (k - 1.5) * 0.25, 0.25, z], [x1, 0.25, z], [x1, 0.4, -0.9]];
    const tb = X.tube(pts, 0.04, k < 3 ? PCOL[k] : NCOL, { r: 0.5 }); X.g.add(tb); cab.push(tb);
    const p = pulses(X, pts, 16, 0.055, k < 3 ? "#fde047" : "#7dd3fc"); X.g.add(p.mesh); pls.push(p);
  }
  const nX = X.text("✗ N тасархай", { w: 1.6, size: 48, color: "#ffffff", bg: "#dc2626" }); nX.position.set(-1.0, 0.6, 1.7); X.g.add(nX);
  const nRack = X.box(0.5, 0.5, 0.3, NCOL); X.add(nRack, 3.8, 0, -0.9); X.tag(nRack, "Ачааллын нейтралын цэг N′");
  const bd = board(X, 5.6, 2.6, { px: 1100, y: 2.1 }); X.add(bd.g, 3.4, 0, -2.7); X.tag(bd.g, "Вектор диаграмм ба хэмжилт");
  const lbl = X.label("", [-0.6, 2.6, -1.2]);

  function setChart() {
    const o = solve(), cur = gmode === 0, s = (z, t) => SQ2 * cabs(z) * Math.sin(TAU * t + carg(z)), series = [];
    const src = cur ? o.IL.concat(conn() === "D" ? [] : [o.IN]) : o.U.concat(conn() === "D" ? [] : [o.VN]);
    src.forEach((z) => { const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 60; pts.push([t * 20, s(z, t)]); } series.push(pts); });
    const nm = cur ? ["i_A", "i_B", "i_C", "i_N"] : ["u_A′", "u_B′", "u_C′", "u_N′N"], cl = ["#a16207", "#111827", "#94a3b8", "#2563eb"];
    X.chartCfg({ x: "t, мс", y: cur ? "i, А" : "u, В", type: "line", series: series.map((_, i) => ({ n: nm[i], c: cl[i] })), xr: [0, 40] });
    series.forEach((p, i) => X.plotSet(i, p));
  }
  function drawBoard() { bd.scr.set((c, W, H) => {
    const o = solve(); c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    const cx = 270, cy = H / 2 + 30, sc = 200 / UF, P = (z) => [cx + z[0] * sc, cy - z[1] * sc];
    txt(c, `Вектор · ${{ Y4: "Y₀ (нейтральтай)", Y3: "Y (нейтральгүй)", D: "Δ (гурвалжин)" }[conn()]}${X.p.fault === "seq" ? " · ACB" : ""}`, 20, 32, { f: F(30, 800) });
    const e = o.e, pA = P(e[0]), pB = P(e[1]), pC = P(e[2]);
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.beginPath(); c.moveTo(...pA); c.lineTo(...pB); c.lineTo(...pC); c.closePath(); c.stroke();
    PH.forEach((p, k) => txt(c, p, ...P(csc(e[k], 1.12)), { f: F(24, 800), a: "center", c: PCOL[k] === "#9ca3af" ? "#64748b" : PCOL[k] }));
    SCH.dot(c, cx, cy, "#64748b"); txt(c, "N", cx - 26, cy + 4, { f: F(20, 800), c: "#64748b" });
    if (conn() !== "D") { const pn = P(o.VN); o.U.forEach((u, k) => arrow(c, ...pn, ...P(cadd(o.VN, u)), PCOL[k] === "#9ca3af" ? "#64748b" : PCOL[k], 3)); SCH.dot(c, ...pn, "#dc2626"); if (cabs(o.VN) > 3) { arrow(c, cx, cy, ...pn, "#dc2626", 3, "U_N′N"); } txt(c, "N′", pn[0] + 10, pn[1] + 16, { f: F(20, 800), c: "#dc2626" }); }
    const im = Math.max(1, ...o.IL.map(cabs), cabs(o.IN)), si = 150 / im;
    o.IL.forEach((z, k) => arrow(c, cx, cy, cx + z[0] * si, cy - z[1] * si, ["#f59e0b", "#7c3aed", "#0891b2"][k], 3, "I" + PH[k].toLowerCase(), { fs: 16 }));
    if (conn() !== "D" && cabs(o.IN) > 0.05) arrow(c, cx, cy, cx + o.IN[0] * si, cy - o.IN[1] * si, NCOL, 4, "I_N", { fs: 16 });
    // хүснэгт
    const x0 = 560; txt(c, "Фаз", x0, 84, { f: F(26, 800) }); ["U′, В", "I, А", "P, Вт", "cos φ"].forEach((h, i) => txt(c, h, x0 + 84 + i * 118, 84, { f: F(26, 800) }));
    PH.forEach((p, k) => { const y = 130 + k * 44, u = cabs(o.U[k]), i = cabs(o.I[k]), S = o.S[k], pf = cabs(S) > 1e-6 ? S[0] / cabs(S) : 1;
      txt(c, conn() === "D" ? ["AB", "BC", "CA"][k] : p, x0, y, { f: F(28, 800), c: PCOL[k] === "#9ca3af" ? "#64748b" : PCOL[k] });
      [nf(u, 0), nf(i, 2), nf(S[0], 0), nf(pf, 2)].forEach((v, j) => txt(c, v, x0 + 84 + j * 118, y, { f: FM(28), c: j === 0 && u > 1.1 * (conn() === "D" ? UL : UF) ? "#dc2626" : "#0f172a" })); });
    let y = 282; const lines = [[`I_N = ${nf(cabs(o.IN), 2)} А`, conn() === "D" ? "#94a3b8" : "#2563eb"], [`U_N′N = ${nf(cabs(o.VN), 1)} В`, cabs(o.VN) > 20 ? "#dc2626" : "#16a34a"], [`P = ${nf(o.P, 0)} Вт  Q = ${nf(o.Q, 0)} вар`, "#0f172a"], [`W₁ + W₂ = ${nf(o.W1, 0)} + ${nf(o.W2, 0)} = ${nf(o.W1 + o.W2, 0)} Вт`, Math.abs(o.W1 + o.W2 - o.P) > 0.02 * Math.max(50, o.P) ? "#dc2626" : "#16a34a"]];
    lines.forEach(([s, col]) => { fitTxt(c, s, x0, y, W - x0 - 10, 28, 800, col); y += 46; });
    if (Math.abs(o.W1 + o.W2 - o.P) > 0.02 * Math.max(50, o.P)) txt(c, "Арон: I_N ≠ 0 → W₁ + W₂ ≠ P", x0, y, { f: F(26, 800), c: "#dc2626" });
    burned.forEach((b, k) => { if (b) chip(c, `Фаз ${PH[k]} чийдэн шатсан`, 20 + k * 230, H - 30, "#dc2626", "#fff", 18); });
  }); }
  function record() {
    const o = solve(), n = () => 1 + R3.g() * 0.004, uf = o.U.map((u) => cabs(u) * n()), il = o.IL.map((i) => cabs(i) * n());
    const r = { conn: conn(), uf, il, IN: cabs(o.IN), VN: cabs(o.VN), P: o.P, W: o.W1 + o.W2 }; recs.push(r);
    X.row([`${conn()}${X.p.fault !== "none" ? " · " + X.p.fault : ""}`, ...uf.map((v) => nf(v, 1)), ...il.map((v) => nf(v, 2)), conn() === "D" ? "—" : nf(r.IN * n(), 2), conn() === "D" ? "—" : nf(r.VN, 1), nf(r.P, 0), nf(r.W, 0)]);
    const bal = Math.max(...[0, 1, 2].map((k) => +X.p["P" + PH[k]])) - Math.min(...[0, 1, 2].map((k) => +X.p["P" + PH[k]])) < 1 && X.p.type !== "mix";
    if (conn() === "Y4" && bal && X.p.fault === "none") { X.step(0); X.result(`Тэгш хэмтэй Y₀: U_ш/U_ф = ${nf(UL, 0)}/${nf(uf[0], 1)} = <b>${nf(UL / uf[0], 3)}</b> ≈ √3; I_N = ${nf(r.IN, 3)} А ≈ 0 — нейтраль гүйдэлгүй.`); }
    else if (conn() === "Y4" && X.p.fault === "none") { X.step(1); X.result(`Тэгш бус Y₀: I_N = |İ_A + İ_B + İ_C| = <b>${nf(r.IN, 2)} А</b>; нейтраль фазын хүчдэлүүдийг тэнцүү (${nf(uf[0], 0)}/${nf(uf[1], 0)}/${nf(uf[2], 0)} В) барина.`); }
    else if (conn() !== "D" && (X.p.fault === "N" || conn() === "Y3")) { X.step(2); X.result(`Тэг цэгийн шилжилт: U_N′N = ΣĖ·Y/ΣY = <b>${nf(r.VN, 1)} В</b>; фазын хүчдэл ${uf.map((v) => nf(v, 0)).join(" / ")} В — бага ачаалалтай фазад хүчдэл өсөж (≤ 400 В) чийдэн шатах аюултай.`); }
    else if (conn() === "D" && bal && X.p.fault === "none") { X.step(3); X.result(`Тэгш хэмтэй Δ: I_ш/I_ф = ${nf(il[0], 2)}/${nf(cabs(o.I[0]), 2)} = <b>${nf(il[0] / cabs(o.I[0]), 3)}</b> ≈ √3, U_ф = U_ш = ${nf(uf[0], 0)} В.`); }
    if (X.p.fault === "A") X.step(6);
  }
  const I = {
    title: "Гурван фазын систем: од ба гурвалжин холболт, тэгш бус ачаалал, нейтралын гүйдэл, тэг цэгийн шилжилт, хоёр ваттметрийн арга, фазын дараалал",
    goal: "230/400 В-ын гурван фазын сүлжээнд ачааллыг <b>од (нейтральтай/гүй)</b> ба <b>гурвалжин</b> холбож шугамын ба фазын хүчдэл, гүйдлийн харьцааг (√3) шалгах; <b>тэгш бус ачаалал</b>-д нейтралын гүйдэл, <b>нейтраль тасрах</b> үеийн тэг цэгийн шилжилт ба фазын хүчдэлийн аюултай өсөлтийг хэмжих; <b>вектор диаграмм</b> байгуулах; нийт чадлыг <b>хоёр ваттметрийн (Арон)</b> аргаар хэмжиж хэрэглэх нөхцлийг тогтоох; <b>фазын дараалал</b> ба шугам тасрах гэмтлийн горимыг шинжлэх.",
    kit: ["Гурван фазын тэжээл 230/400 В, 50 Гц (TN-S)", "Автомат таслуур QF1–QF3", "Чийдэнгийн ачаалал 3 × 5 × 400 Вт, L ба C ачаалал", "Амперметр ×4 (I_A, I_B, I_C, I_N)", "Вольтметр (фаз/шугам сэлгүүртэй)", "Ваттметр ×2 (Арон)", "Фазын дараалал заагч ФУ-2", "Осциллограф (гүйдлийн хавчаартай)"],
    theory: "<p><b>Од:</b> U<sub>ш</sub> = √3·U<sub>ф</sub> (400 = √3·230), I<sub>ш</sub> = I<sub>ф</sub>; нейтральтай үед İ<sub>N</sub> = İ<sub>A</sub> + İ<sub>B</sub> + İ<sub>C</sub> (тэгш хэмтэйд 0). <b>Гурвалжин:</b> U<sub>ф</sub> = U<sub>ш</sub>, İ<sub>A</sub> = İ<sub>AB</sub> − İ<sub>CA</sub>, тэгш хэмтэйд I<sub>ш</sub> = √3·I<sub>ф</sub>.</p>" +
      "<p><b>Тэг цэгийн шилжилт</b> (нейтральгүй/тасарсан): U̇<sub>N′N</sub> = (Ė<sub>A</sub>Y<sub>A</sub> + Ė<sub>B</sub>Y<sub>B</sub> + Ė<sub>C</sub>Y<sub>C</sub>)/(Y<sub>A</sub> + Y<sub>B</sub> + Y<sub>C</sub>); ачааллын фазын хүчдэл U̇<sub>k</sub>′ = Ė<sub>k</sub> − U̇<sub>N′N</sub>. Бага ачаалалтай (их эсэргүүцэлтэй) фазад хүчдэл U<sub>ш</sub> хүртэл өснө — тиймээс <b>нейтральд гал хамгаалагч, таслуур тавихгүй</b>.</p>" +
      "<p><b>Чадал:</b> P = ΣU<sub>ф</sub>I<sub>ф</sub>cos φ<sub>ф</sub>; тэгш хэмтэйд P = √3·U<sub>ш</sub>I<sub>ш</sub>cos φ. <b>Арон</b> (3 утастай систем): P = W₁ + W₂, W₁ = U<sub>AC</sub>I<sub>A</sub>cos(30° − φ), W₂ = U<sub>BC</sub>I<sub>B</sub>cos(30° + φ); тэгш хэмтэйд Q = √3·(W₁ − W₂), cos φ &lt; 0.5 үед W₂ &lt; 0. 4 утастай тэгш бус системд (I<sub>N</sub> ≠ 0) хүчингүй — 3 ваттметр хэрэгтэй.</p>" +
      "<p><b>Фазын дараалал</b> ABC (шууд) / ACB (урвуу): асинхрон хөдөлгүүрийн эргэх чиглэлийг тодорхойлно. <b>Шугам тасрах</b>: Y₀-д тухайн фаз унтарна; Δ-д AB ба CA ачаалал цуваа U<sub>BC</sub>-д залгагдаж хагас хүчдэлтэй болно.</p>",
    safety: "Схемийг хүчдэлгүй үед угсарна; хэрэглэгчийн нейтраль ба PE-г ялгаж (TN-S) холбоно; нейтралын хэлхээнд унтраалга, гал хамгаалагч тавихгүй; чийдэнгийн хүчдэл 253 В-оос (+10 %) хэтэрвэл ачааллыг тэр дор нь салгана; гүйдлийн хавчаарыг тусгаарлагатай утсан дээр л хэрэглэнэ.",
    steps: ["Од холболт нейтральтай, тэгш хэмтэй ачаалалд U_ш = √3·U_ф, I_N ≈ 0-г шалгана", "Тэгш бус ачаалалд фазын ба нейтралын гүйдлийг хэмжинэ", "Нейтраль тасарсан үед тэг цэгийн шилжилт ба фазын хүчдэлийн өөрчлөлтийг бүртгэнэ", "Гурвалжин холболтод I_ш = √3·I_ф-г шалгана", "Хоёр ваттметрийн аргаар (Арон) нийт чадлыг хэмжиж шууд тооцоотой харьцуулна", "Фазын дараалал заагчаар дарааллыг шалгана", "Шугам тасрах гэмтлийн горимыг шинжилнэ"],
    params: [
      { k: "conn", n: "Ачааллын холболт", opts: [["Y4", "Од, нейтральтай (Y₀, 4 утас)"], ["Y3", "Од, нейтральгүй (Y, 3 утас)"], ["D", "Гурвалжин (Δ)"]], v: "Y4" },
      { k: "type", n: "Ачааллын төрөл", opts: [["R", "Идэвхтэй (чийдэн, cos φ = 1)"], ["RL", "Индуктив (cos φ = 0.8)"], ["mix", "Холимог: A–R, B–RL, C–RC"], ["mot", "Асинхрон хөдөлгүүр (cos φ = 0.85)"]], v: "R" },
      { k: "PA", n: "A фазын ачаалал", u: "% (2 кВт)", min: 0, max: 100, step: 20, v: 100 },
      { k: "PB", n: "B фазын ачаалал", u: "% (2 кВт)", min: 0, max: 100, step: 20, v: 100 },
      { k: "PC", n: "C фазын ачаалал", u: "% (2 кВт)", min: 0, max: 100, step: 20, v: 100 },
      { k: "fault", n: "Гэмтэл", opts: [["none", "Байхгүй"], ["N", "Нейтраль тасрах"], ["A", "A шугам тасрах"], ["short", "A фазын ачаалал богино залгаа"], ["seq", "Фазын дараалал урвуу (ACB)"]], v: "none" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "bal", n: "Тэгш хэмтэй ⇄ тэгш бус (100/60/20 %)", icon: "shuffle" }, { k: "nbrk", n: "Нейтраль таслах / залгах", icon: "zap" }, { k: "aron", n: "Арон: W₁, W₂ шинжлэх", icon: "check" }, { k: "seq", n: "Фазын дараалал шалгах", icon: "search" }, { k: "graph", n: "График: гүйдэл / хүчдэл", icon: "chart" }],
    chart: { x: "t, мс", y: "i, А", type: "line", series: [{ n: "i_A", c: "#a16207" }] },
    cols: ["Горим", "U_A′", "U_B′", "U_C′", "I_A", "I_B", "I_C", "I_N", "U_N′N", "P, Вт", "W₁+W₂"],
    view: { pos: [-0.4, 7.4, 14.6], target: [-0.6, 1.5, -0.8] },
    reset() { recs = []; gmode = 0; burned = [false, false, false]; burnT = [0, 0, 0]; key = ""; X.result(null); X.plotClear(); },
    onParam(k, v) {
      if (/^P[ABC]$/.test(k)) burned[PH.indexOf(k[1])] = false;
      if (k === "conn" || k === "type") burned = [false, false, false];
      if (k === "fault") { if (v === "N" && conn() !== "Y4") X.note("Нейтраль тасрах гэмтэл зөвхөн Y₀ холболтод утгатай", true); if (v === "short") X.note(conn() === "Y3" ? "Y-д A фаз богино: N′ → A, B ба C фазын ачаалал 400 В (√3·U_ф) авна!" : "A фазын богино залгаа: QF1 таслав — A фаз тэжээлгүй", true); if (v === "seq") X.note("Фазын дараалал урвуу: асинхрон хөдөлгүүр эсрэг эргэнэ"); if (v === "A" && X.p.type === "mot") X.note("Хөдөлгүүр хоёр фазаар үлдлээ: зогссон бол асахгүй (дүнгэнэнэ), ажиллаж байвал гүйдэл ≈ √3 дахин өсч хэт халалт — хамгаалалт таслах ёстой", true); }
      if (k === "type" && v === "mot") X.note("Хөдөлгүүр: 3 фазын тэгш хэмтэй индуктив ачаалал (cos φ = 0.85), I_N ≈ 0");
      key = "";
    },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "bal") { const sym = +X.p.PA === +X.p.PB && +X.p.PB === +X.p.PC; if (sym) { X.setParam("PA", 100); X.setParam("PB", 60); X.setParam("PC", 20); X.step(1); X.note("Тэгш бус ачаалал: 100 / 60 / 20 %"); } else { ["PA", "PB", "PC"].forEach((p) => X.setParam(p, 100)); if (X.p.type === "mix") X.setParam("type", "R"); X.note("Тэгш хэмтэй ачаалал 3 × 100 %"); } burned = [false, false, false]; key = ""; }
      else if (k === "nbrk") { const nv = X.p.fault === "N" ? "none" : "N"; X.setParam("fault", nv); if (nv === "N" && conn() !== "Y4") X.setParam("conn", "Y4"); X.note(nv === "N" ? "Нейтралыг таслав — фазын хүчдэлүүдийг ажигла" : "Нейтралыг залгав"); key = ""; }
      else if (k === "aron") { const o = solve(), eq = Math.abs(o.W1 + o.W2 - o.P) <= 0.02 * Math.max(50, o.P), Qa = SQ3 * (o.W1 - o.W2) * (X.p.fault === "seq" ? -1 : 1);
        X.result(`Арон: W₁ = ${nf(o.W1, 0)} Вт, W₂ = ${nf(o.W2, 0)} Вт → W₁ + W₂ = <b>${nf(o.W1 + o.W2, 0)} Вт</b>; шууд P = ΣU_ф I_ф cos φ = <b>${nf(o.P, 0)} Вт</b> ${eq ? "✓ тэнцүү" : "✗ зөрүүтэй — I_N ≠ 0 (4 утас) тул Арон хүчингүй"}. √3·(W₁ − W₂) = ${nf(Qa, 0)} вар (тэгш хэмтэйд = Q = ${nf(o.Q, 0)} вар).`); X.step(4); }
      else if (k === "seq") { seqT = 3; X.note(X.p.fault === "seq" ? "ФУ-2: диск цагийн зүүний эсрэг эргэлээ — дараалал ACB (урвуу)" : "ФУ-2: диск цагийн зүүний дагуу — дараалал ABC (шууд)"); X.step(5); }
      else if (k === "graph") { gmode = 1 - gmode; key = ""; }
    },
    tick(dt) {
      const o = solve(), k2 = [X.p.conn, X.p.type, X.p.PA, X.p.PB, X.p.PC, X.p.fault, gmode, burned.join()].join("|");
      if (k2 !== key) { key = k2; setChart(); }
      // чийдэнгийн хэт хүчдэл → шатах (≥ 1.3·Uн 2.5 с)
      const Ur = conn() === "D" ? UL : UF;
      for (let k = 0; k < 3; k++) { const u = cabs(o.U[k]) / Ur; if (u > 1.3 && X.p.type !== "mix" && X.p.type !== "mot" && +X.p["P" + PH[k]] > 0) { burnT[k] += dt; if (burnT[k] > 2.5 && !burned[k]) { burned[k] = true; X.note(`Фаз ${PH[k]}-ийн чийдэнгүүд шатлаа: U′ = ${nf(u * Ur, 0)} В (${nf(u * 100, 0)} %)!`, true); key = ""; } } else burnT[k] = 0; }
      // 3D
      for (let k = 0; k < 3; k++) { const u = cabs(o.U[k]) / Ur, lit = burned[k] || X.p.type === "mot" ? 0 : Math.round(+X.p["P" + PH[k]] / 20), fl = clamp(Math.pow(u, 3.4), 0, 3) * 2.4; bulbs[k].forEach((m, i) => { m.emissiveIntensity = i < lit ? fl : 0; m.color.copy(X.col(burned[k] && i < Math.round(+X.p["P" + PH[k]] / 20) ? "#44403c" : "#fde68a")); });
        const t = tanOf(k); ind[k][0].visible = t > 0.01 && +X.p["P" + PH[k]] > 0; ind[k][1].visible = t < -0.01 && +X.p["P" + PH[k]] > 0;
        pls[k].set(cabs(o.IL[k]) > 0.05, 0.15 + cabs(o.IL[k]) * 0.06); pls[k].tick(dt); }
      bks[0].position.y = X.p.fault === "short" && conn() !== "Y3" ? 1.9 : 2.05;
      const nOn = conn() === "Y4" && X.p.fault !== "N"; pls[3].set(nOn && cabs(o.IN) > 0.05, 0.15 + cabs(o.IN) * 0.06); pls[3].tick(dt); cab[3].visible = conn() === "Y4"; nX.visible = conn() === "Y4" && X.p.fault === "N"; nRack.visible = conn() !== "D";
      am.forEach((m, i) => m.set((i < 3 ? cabs(o.IL[i]) : nOn ? cabs(o.IN) : 0) / 20)); wm[0].set((o.W1 + 2000) / 8000); wm[1].set((o.W2 + 2000) / 8000); vsw.set(UL / 500);
      motG.visible = X.p.type === "mot"; if (motG.visible) { const run = o.IL.every((z) => cabs(z) > 0.1) && X.p.fault !== "A" && X.p.fault !== "short"; msh.rotation.x += run ? (X.p.fault === "seq" ? -1 : 1) * dt * 14 : 0; }
      if (seqT > 0) { seqT -= dt; disc.rotation.z += (X.p.fault === "seq" ? 1 : -1) * dt * 5; }
      if ((ovT += dt) > 0.2) { ovT = 0; drawBoard(); setL(lbl, conn() === "D" ? `Δ · P = ${nf(o.P, 0)} Вт` : `I_N = ${nf(cabs(o.IN), 2)} А · U_N′N = ${nf(cabs(o.VN), 0)} В`); }
    },
    read() {
      const o = solve(), f = (a) => a.map((z) => nf(cabs(z), a === o.IL || a === o.I ? 2 : 0)).join(" / ");
      return [["Холболт", { Y4: "Y₀ (4 утас)", Y3: "Y (3 утас)", D: "Δ" }[conn()]], ["U_ш (эх үүсвэр)", `${UL}`, "В"], [conn() === "D" ? "U_AB / U_BC / U_CA" : "U_A′ / U_B′ / U_C′", f(o.U), "В"], ["I_A / I_B / I_C (шугам)", f(o.IL), "А"],
        conn() === "D" ? ["I_AB / I_BC / I_CA (фаз)", f(o.I), "А"] : ["I_N", nf(cabs(o.IN), 3), "А"], ["U_N′N (тэг цэгийн шилжилт)", conn() === "D" ? "—" : nf(cabs(o.VN), 1), "В"],
        ["P / Q", `${nf(o.P, 0)} Вт / ${nf(o.Q, 0)} вар`], ["W₁ / W₂ (Арон)", `${nf(o.W1, 0)} / ${nf(o.W2, 0)}`, "Вт"], ["W₁ + W₂ − P", nf(o.W1 + o.W2 - o.P, 0), "Вт"], ["cos φ (нийт)", nf(o.P / Math.max(1e-6, Math.hypot(o.P, o.Q)), 3)],
        ["Фазын дараалал", X.p.fault === "seq" ? "ACB (урвуу)" : "ABC (шууд)"], ["Шатсан чийдэн", burned.some(Boolean) ? burned.map((b, k) => (b ? PH[k] : "")).join("") : "байхгүй"]];
    },
    snap: () => ({ recs, gmode, burned }),
    load(s) { if (!s) return; recs = Array.isArray(s.recs) ? s.recs : []; gmode = +s.gmode || 0; burned = Array.isArray(s.burned) ? s.burned.map(Boolean) : [false, false, false]; key = ""; },
  };
  shadow(pan);
  return I;
};

/* ======================= meas — цахилгаан хэмжилт ======================= */
ME.meas = (X) => {
  const Ii = 1e-3, Ri = 100, RA = 1.0, RV = 20e3, EB = 4.5, R4 = 1000, RG = 50, SG = 0.5e-6, UW = 230, CI = 600, CE = 1000, GW = 0.004;
  const Rm = rng(9157), unkR = 2735.6, mErr = { ind: 0.018, el: -0.004 };
  let recs = [], reads = [], scheme = 1, coarse = true, ovT = 0, key = "", mt = null, last = null;
  const task = () => X.p.task, g = () => +X.p.cls, XN = () => +X.p.lim, Xt = () => +X.p.xt / 100 * XN();
  const Rx = () => X.p.Rx === "unk" ? unkR : +X.p.Rx, Rset = () => +X.p.R3 * +X.p.mult;
  // багажийн системтэй алдаа: анги дотор (тухайн багажийн «паспортын» алдаа — сийдээр тогтмол)
  const sysE = () => { const r = rng(Math.round(g() * 100) * 31 + Math.round(XN() * 10)); return (r() * 1.4 - 0.7) * g() * XN() / 100; };
  // нэг хэмжилт: cls/unc — аналог вольтметр 150 хуваарьтай
  function readV(noise = true) { const x = Xt(); return Math.min(XN() * 1.04, x + sysE() + (noise ? Rm.g() * XN() / 1500 * (task() === "unc" ? 2.5 : 1) : 0)); }
  function shuntOp(I) { const Rs = Rset(); if (Rs <= 0) return { Im: 0, frac: 0, rd: 0 }; const Im = I * Rs / (Rs + Ri); return { Im, frac: Im / Ii, rd: Im / Ii * XN() }; }
  function vaddOp(U) { const Rd = Rset(), Im = U / (Rd + Ri); return { Im, frac: Im / Ii, rd: Im / Ii * XN() }; }
  function connOp() { const r = Rx(), E = 10; if (scheme === 1) { const I = E / (r + RA), U = E; return { U, I, R: U / I, d: RA / r }; } const Rp = r * RV / (r + RV), I = E / Rp, U = E; return { U, I, R: U / I, d: -r / (r + RV) }; }
  function bridgeOp(R3v) { const r = Rx(), R2 = +X.p.mult * R4, R3 = R3v ?? +X.p.R3, Va = EB * R3 / (r + R3 || 1), Vb = EB * R4 / (R2 + R4), Rth = (r * R3) / (r + R3 || 1) + R2 * R4 / (R2 + R4), Ig = (Va - Vb) / (Rth + RG); return { Ig, div: Ig / SG / (coarse ? 100 : 1), Rm: R3 * +X.p.mult }; }
  function wattOp() { const P = Xt() / XN() * 1500, pf = +X.p.pf, I = P / (UW * pf), ph = Math.acos(pf), W = UW * I * Math.cos(ph - GW) + sysE() / XN() * 15; return { P, I, W, pf, div: W / 10, err: (W - P) / P * 100, ovI: I > 5 * 1.2 }; }
  /* ---- 3D ---- */
  const bench = X.box(14, 0.12, 3.8, "#e7e5e4", { r: 0.8 }); X.add(bench, 0, 0, 0.1);
  const grp = {}; ["V", "sh", "cn", "br", "wt"].forEach((k) => { grp[k] = new T.Group(); X.g.add(grp[k]); });
  const mV = meter(X, "V", { sub: "150 хуваарь", scale: [0, 150], w: 1.6, h: 1.3, red: 1 }); mV.g.position.set(-1.6, 1.5, -0.6); X.g.add(mV.g);
  const mVs = X.box(1.6, 1.5, 0.9, "#1f2937"); X.add(mVs, -1.6, 0.12, -1.1);
  const mInfo = X.screen(1.5, 0.32, { px: 300, bg: "#f8fafc", fg: "#0f172a" }); mInfo.mesh.position.set(-1.6, 0.4, -0.64); X.g.add(mInfo.mesh); X.tag(mVs, "Олон хязгаартай аналог багаж (соронзон-цахилгаан систем), 150 хуваарьтай шкал");
  const cal = X.device({ w: 2.2, h: 1.1, d: 1.4, color: "#0f172a", screen: { w: 1.7, h: 0.45, y: 0.75, bg: "#04110c", px: 320 }, label: "Калибратор (0.02 %)", labelY: 0.25, labelColor: "#e2e8f0" }); X.add(cal.g, -5.0, 0.12, 0.0); X.tag(cal.g, "Жишиг калибратор: жинхэнэ утга X₀ (алдаа ≪ шалгах багажийнх)");
  // шунт (4 хавчаартай гуулин) ба нэмэлт эсэргүүцэл
  const shG = new T.Group(); grp.sh.add(shG); shG.position.set(1.4, 0.12, 0.4);
  const shB = X.box(1.4, 0.1, 0.5, "#57534e"); shG.add(shB); [-0.55, 0.55].forEach((x) => { const b = X.box(0.25, 0.4, 0.45, "#b45309", { m: 0.7, r: 0.3 }); b.position.set(x, 0.1, 0); shG.add(b); });
  for (let i = 0; i < 6; i++) { const pl = X.box(0.85, 0.22, 0.04, "#d6d3d1", { m: 0.8 }); pl.position.set(0, 0.2, -0.15 + i * 0.06); shG.add(pl); }
  X.tag(shG, "Шунт (манганин, 4 хавчаар — гүйдлийн ба потенциалын): R_ш = R_и/(n − 1)");
  const rdG = X.box(0.6, 1.4, 0.6, "#334155"); X.add(rdG, 1.4, 0.12, 0.4); grp.sh.add(rdG); X.tag(rdG, "Нэмэлт эсэргүүцэл R_д = U_N/I_и − R_и (манганин утас)");
  // R_x, DC эх үүсвэр, амперметр/вольтметр (холболтын арга)
  const rxB = X.box(1.0, 0.45, 0.6, "#78350f"); X.add(rxB, 1.4, 0.12, 0.4); grp.cn.add(rxB); X.tag(rxB, "Хэмжих эсэргүүцэл R_x");
  const mA2 = meter(X, "mA", { sub: "R_A = 1 Ом", scale: [0, 150] }); mA2.g.position.set(3.2, 1.25, -0.4); grp.cn.add(mA2.g); const mV2 = meter(X, "V", { sub: "R_V = 20 кОм", scale: [0, 15] }); mV2.g.position.set(4.3, 1.25, -0.4); grp.cn.add(mV2.g);
  [mA2.g, mV2.g].forEach((m) => { const s = X.box(0.95, 0.85, 0.5, "#1f2937"); s.position.set(m.position.x, 0.12, -0.75); grp.cn.add(s); });
  // Уитстоны гүүр (Р333 төрлийн): 4 декад бариул, харьцааны бариул, гальванометр
  const brB = X.rbox(3.0, 0.6, 1.8, 0.06, "#7c4a1e", { r: 0.6 }); X.add(brB, 2.0, 0.12, 0.3); grp.br.add(brB); X.tag(brB, "Тогтмол гүйдлийн гүүр Р333: харьцааны мөр M = R₂/R₄, жишиг мөр R₃ (4 декад × 1/10/100/1000 Ом)");
  const knobs = []; for (let i = 0; i < 5; i++) { const k = new T.Group(); k.position.set(0.9 + i * 0.55, 0.75, 0.6); grp.br.add(k); const kb = X.cyl(0.18, 0.2, 0.14, i === 0 ? "#dc2626" : "#111827", { seg: 18 }); k.add(kb); const kp = X.box(0.04, 0.05, 0.18, "#f8fafc"); kp.position.set(0, 0.15, 0.08); k.add(kp); knobs.push(k); }
  const gal = meter(X, "G", { sub: "0.5 мкА/хув", scale: [-30, 30] }); gal.g.position.set(4.6, 1.3, -0.3); grp.br.add(gal.g); const galS = X.box(0.95, 0.85, 0.5, "#1f2937"); galS.position.set(4.6, 0.12, -0.65); grp.br.add(galS);
  // ваттметр ба тоолуур (индукцийн диск + электрон LED)
  const mW = meter(X, "W", { sub: "300 В · 5 А · 150 хув", scale: [0, 150], w: 1.3, h: 1.1 }); mW.g.position.set(1.6, 1.35, -0.5); grp.wt.add(mW.g); const mWs = X.box(1.3, 1.2, 0.8, "#1f2937"); mWs.position.set(1.6, 0.12, -0.95); grp.wt.add(mWs);
  const kwh = new T.Group(); kwh.position.set(3.6, 0.12, -0.7); grp.wt.add(kwh); kwh.add(X.rbox(1.2, 1.8, 0.7, 0.08, "#e5e7eb"));
  const win = X.box(0.9, 0.35, 0.02, "#bae6fd", { op: 0.4 }); win.position.set(0, 0.6, 0.36); kwh.add(win);
  const discG = new T.Group(); discG.position.set(0, 0.77, 0.2); kwh.add(discG); const dsk = X.cyl(0.4, 0.4, 0.02, "#a8a29e", { m: 0.8, seg: 32 }); discG.add(dsk); const dmk = X.box(0.08, 0.025, 0.12, "#dc2626"); dmk.position.set(0, 0.012, 0.33); discG.add(dmk);
  const kwhS = X.screen(0.9, 0.3, { px: 240, bg: "#111827", fg: "#a3e635" }); kwhS.mesh.position.set(0, 1.35, 0.36); kwh.add(kwhS.mesh);
  X.tag(kwh, "Индукцийн тоолуур 600 эрг/кВт·ц (диск) + электрон тоолуур 1000 имп/кВт·ц (LED)");
  const led = lamp(X, "#ef4444", 0.06); led.g.position.set(5.0, 1.4, -0.33); grp.wt.add(led.g); const elm = X.rbox(0.8, 1.4, 0.5, 0.06, "#f1f5f9"); elm.position.set(5.0, 0.12, -0.6); grp.wt.add(elm); X.tag(elm, "Электрон тоолуур (1000 имп/кВт·ц, анги 1)");
  const load = X.box(1.0, 0.8, 0.8, "#475569"); X.add(load, 6.3, 0.12, 0.2); grp.wt.add(load); X.tag(load, "Ачаалал: идэвхтэй + индуктив (cos φ тохируулгатай)");
  const bd = board(X, 5.4, 2.4, { px: 1100, y: 2.6 }); X.add(bd.g, -4.2, 0, -2.6); X.tag(bd.g, "Хэмжилтийн схем ба тооцоо");
  X.add(X.tube([[-4.4, 0.5, 0.7], [-3.0, 0.3, 1.3], [-1.6, 0.3, 1.0], [-1.6, 0.4, -0.2]], 0.03, "#dc2626", { r: 0.5 }));
  X.add(X.tube([[-4.0, 0.5, 0.7], [-2.6, 0.3, 1.5], [0.6, 0.3, 1.3], [1.2, 0.4, 0.4]], 0.03, "#111827", { r: 0.5 }));
  const lbl = X.label("", [-1.6, 3.2, -0.6]);

  function vis() { const t = task(); grp.sh.visible = t === "shunt" || t === "vadd"; shG.visible = t === "shunt"; rdG.visible = t === "vadd"; grp.cn.visible = t === "conn"; grp.br.visible = t === "bridge"; grp.wt.visible = t === "watt"; mV.g.visible = mVs.visible = mInfo.mesh.visible = ["cls", "unc", "shunt", "vadd"].includes(t); }
  function setChart() {
    const t = task(), rr0 = recs.filter((r) => r.t === t);
    if (t === "cls") { const cl = [0.5, 1.0, 1.5, 2.5], hyp = (gg) => { const p = []; for (let x = 5; x <= 100; x += 2.5) p.push([x, gg * 100 / x]); return p; };
      X.chartCfg({ x: "X / X_N, %", y: "δ_max, %", type: "line", series: cl.map((c, i) => ({ n: "кл. " + c, c: ["#94a3b8", "#16a34a", "#2563eb", "#dc2626"][i] })).concat([{ n: "|δ| бүртгэл", c: "#0f172a" }]), lines: [{ x: 66.7, n: "⅔ шкал", c: "#f59e0b" }], xr: [0, 100], yr: [0, 15] });
      cl.forEach((c, i) => X.plotSet(i, hyp(c))); X.plotSet(4, rr0.map((r) => [r.x, Math.abs(r.d)]).sort((a, b) => a[0] - b[0])); }
    else if (t === "shunt" || t === "vadd") { X.chartCfg({ x: (t === "shunt" ? "I₀" : "U₀") + " (жишиг), " + (t === "shunt" ? "А" : "В"), y: "Заалт", type: "line", series: [{ n: "Төгс", c: "#94a3b8" }, { n: "Бүртгэл", c: "#dc2626" }], xr: [0, XN() * 1.1], yr: [0, XN() * 1.3] }); X.plotSet(0, [[0, 0], [XN() * 1.1, XN() * 1.1]]); X.plotSet(1, rr0.filter((r) => r.N === XN()).map((r) => [r.x0, r.rd]).sort((a, b) => a[0] - b[0])); }
    else if (t === "conn") { const p1 = [], p2 = []; for (let e = 0; e <= 5.01; e += 0.1) { const r = 10 ** e; p1.push([e, RA / r * 100]); p2.push([e, -r / (r + RV) * 100]); }
      X.chartCfg({ x: "lg(R_x / Ом)", y: "δ_арга, %", type: "line", series: [{ n: "A–R_x (V гадна)", c: "#2563eb" }, { n: "V∥R_x (A гадна)", c: "#dc2626" }, { n: "Бүртгэл", c: "#0f172a" }], lines: [{ x: Math.log10(Math.sqrt(RA * RV)), n: "√(R_A·R_V)", c: "#16a34a" }, { y: 0, c: "#94a3b8" }], xr: [0, 5], yr: [-60, 60] });
      X.plotSet(0, p1); X.plotSet(1, p2); X.plotSet(2, rr0.map((r) => [Math.log10(r.Rx), r.d]).sort((a, b) => a[0] - b[0])); }
    else if (t === "bridge") { const pts = []; for (let r = 0; r <= 9999; r += 50) pts.push([r, clamp(bridgeOp(r).div, -30, 30)]);
      X.chartCfg({ x: "R₃, Ом", y: "Гальванометр, хуваарь", type: "line", series: [{ n: coarse ? "бүдүүн (шунттай)" : "нарийн", c: "#7c3aed" }, { n: "Одоо", c: "#dc2626" }], lines: [{ y: 0, c: "#94a3b8" }], xr: [0, 10000], yr: [-32, 32] }); X.plotSet(0, pts); X.plotSet(1, [[+X.p.R3, clamp(bridgeOp().div, -30, 30)]]); }
    else if (t === "watt") { const p = []; for (let c = 0.1; c <= 1.0001; c += 0.02) p.push([c, Math.tan(Math.acos(c)) * GW * 100]); X.chartCfg({ x: "cos φ", y: "Ваттметрийн өнцгийн алдаа, %", type: "line", series: [{ n: "δ_φ ≈ γ·tg φ", c: "#dc2626" }, { n: "Бүртгэл", c: "#0f172a" }], xr: [0.1, 1], yr: [0, 5] }); X.plotSet(0, p); X.plotSet(1, rr0.map((r) => [r.pf, r.d]).sort((a, b) => a[0] - b[0])); }
    else { const n = reads.length, m = n ? reads.reduce((a, b) => a + b, 0) / n : Xt(), U = unc().U;
      X.chartCfg({ x: "Хэмжилтийн дугаар", y: "Заалт, В", type: "line", series: [{ n: "Заалт", c: "#2563eb" }], lines: [{ y: m, n: "x̄", c: "#16a34a" }, { y: m + U, n: "+U", c: "#dc2626" }, { y: m - U, n: "−U", c: "#dc2626" }, { y: Xt(), n: "X₀", c: "#94a3b8" }], xr: [0, Math.max(10, n + 1)] }); X.plotSet(0, reads.map((v, i) => [i + 1, v])); }
  }
  function unc() { const n = reads.length, m = n ? reads.reduce((a, b) => a + b, 0) / n : NaN, s = n > 1 ? Math.sqrt(reads.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : NaN, uA = s / Math.sqrt(n), uB = g() * XN() / 100 / SQ3, uc = Math.hypot(fin(uA), uB);
    return { n, m, s, uA, uB, uc, U: 2 * uc }; }
  function drawBoard() { bd.scr.set((c, W, H) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const t = task();
    const T0 = { cls: "Нарийвчлалын анги ба харьцангуй алдаа", shunt: "Амперметрийн шунт", vadd: "Вольтметрийн нэмэлт эсэргүүцэл", conn: "R_x-ийг V–A аргаар: холболтын аргын алдаа", bridge: "Уитстоны гүүр", watt: "Ваттметр ба тоолуурын шалгалт", unc: "Хэмжилтийн тодорхойгүй байдал (GUM)" }[t];
    txt(c, T0, 24, 36, { f: F(34, 800) }); const L = []; c.save(); c.translate(10, 40); c.scale(0.78, 0.78);
    if (t === "cls" || t === "unc") { SCH.wire(c, [[120, 140], [420, 140], [420, 380], [120, 380], [120, 140]]); SCH.src(c, 120, 260, "K"); SCH.inst(c, 420, 260, "V", "#1d4ed8", 30);
      const d = g() * XN() / Xt(); L.push(`Анги γ = ${g()} % → Δ_max = γ·X_N/100 = ${nf(g() * XN() / 100, 3)} В`, `δ_max = Δ_max/X = γ·X_N/X = ${nf(d, 2)} %`, `X = ${nf(Xt(), 3)} В, X_N = ${XN()} В (${nf(Xt() / XN() * 100, 0)} % шкал)`, "Зөвлөмж: X нь шкалын сүүлийн ⅓-д байх хязгаарыг сонго");
      if (t === "unc") { const u = unc(); L.length = 0; L.push(`n = ${u.n}, x̄ = ${nf(u.m, 4)} В, s = ${nf(u.s, 4)} В`, `A төрөл: u_A = s/√n = ${nf(u.uA, 4)} В`, `B төрөл: u_B = Δ_анги/√3 = ${nf(u.uB, 4)} В`, `u_c = √(u_A² + u_B²) = ${nf(u.uc, 4)} В`, `U = k·u_c = 2·u_c = ${nf(u.U, 3)} В (≈95 %)`, `Үр дүн: X = ${nf(u.m, 3)} ± ${nf(u.U, 3)} В`); } }
    else if (t === "shunt") { SCH.wire(c, [[120, 140], [280, 140], [280, 110], [560, 110], [560, 140], [700, 140], [700, 380], [120, 380], [120, 140]]); SCH.wire(c, [[280, 140], [280, 260], [560, 260], [560, 140]]); SCH.src(c, 120, 260, "I"); SCH.inst(c, 420, 110, "mA", "#1d4ed8", 26); SCH.res(c, 420, 260, true, "R_ш", "#b45309");
      const n = XN() / Ii, id = Ri / (n - 1); L.push(`I_и = 1 мА, R_и = 100 Ом → n = I_N/I_и = ${nf(n, 0)}`, `R_ш = R_и/(n − 1) = ${eng(id, "Ом", 4)}`, `Тохируулсан R_ш = ${eng(Rset(), "Ом", 4)} (${nf((Rset() / id - 1) * 100, 2)} %)`, `P_ш = I_N²·R_ш = ${nf(XN() ** 2 * id, 2)} Вт, U_ш = ${nf(XN() * id * 1000, 1)} мВ`); }
    else if (t === "vadd") { SCH.wire(c, [[120, 140], [700, 140], [700, 380], [120, 380], [120, 140]]); SCH.src(c, 120, 260, "U"); SCH.res(c, 340, 140, true, "R_д", "#b45309"); SCH.inst(c, 560, 140, "mA", "#1d4ed8", 26);
      const id = XN() / Ii - Ri; L.push(`U_N = ${XN()} В → R_V = U_N/I_и = ${eng(XN() / Ii, "Ом")}`, `R_д = U_N/I_и − R_и = ${eng(id, "Ом", 4)}`, `Тохируулсан R_д = ${eng(Rset(), "Ом", 4)} (${nf((Rset() / id - 1) * 100, 2)} %)`, "Вольтметрийн «Ом/В» = 1/I_и = 1000 Ом/В"); }
    else if (t === "conn") { const o = connOp(); if (scheme === 1) { SCH.wire(c, [[120, 140], [640, 140], [640, 380], [120, 380], [120, 140]]); SCH.wire(c, [[200, 140], [200, 450], [640, 450], [640, 380]]); SCH.inst(c, 330, 140, "A", "#1d4ed8", 24); SCH.res(c, 500, 140, true, "R_x"); SCH.inst(c, 420, 450, "V", "#dc2626", 24); }
      else { SCH.wire(c, [[120, 140], [640, 140], [640, 380], [120, 380], [120, 140]]); SCH.wire(c, [[420, 140], [420, 60], [640, 60], [640, 140]]); SCH.inst(c, 250, 140, "A", "#1d4ed8", 24); SCH.res(c, 530, 140, true, "R_x"); SCH.inst(c, 530, 60, "V", "#dc2626", 22); }
      SCH.src(c, 120, 260, "10В"); L.push(scheme === 1 ? "Схем 1: A цуваа R_x, V хоёуланг нь → R′ = R_x + R_A" : "Схем 2: V зөвхөн R_x-д, A гадна → R′ = R_x·R_V/(R_x + R_V)", `R′ = U/I = ${eng(o.R, "Ом", 5)}; δ_арга = ${nf(o.d * 100, 3)} %`, `Хил: R_x = √(R_A·R_V) = ${nf(Math.sqrt(RA * RV), 0)} Ом`, Rx() > Math.sqrt(RA * RV) ? "R_x их → схем 1 тохиромжтой" : "R_x бага → схем 2 тохиромжтой"); }
    else if (t === "bridge") { SCH.wire(c, [[110, 110], [520, 110]]); SCH.wire(c, [[110, 420], [520, 420]]); SCH.wire(c, [[260, 110], [260, 420]]); SCH.wire(c, [[520, 110], [520, 420]]); SCH.wire(c, [[110, 110], [110, 420]]); SCH.wire(c, [[260, 265], [520, 265]]);
      SCH.res(c, 260, 185, false, "R_x"); SCH.res(c, 260, 345, false, "R₃"); SCH.res(c, 520, 185, false, "R₂"); SCH.res(c, 520, 345, false, "R₄"); SCH.inst(c, 390, 265, "G", "#7c3aed", 24); SCH.src(c, 110, 265, "4.5В");
      const o = bridgeOp(); L.push(`Тэнцвэр: R_x·R₄ = R₂·R₃ → R_x = M·R₃`, `M = R₂/R₄ = ${X.p.mult}, R₃ = ${X.p.R3} Ом → R_x = ${eng(o.Rm, "Ом", 5)}`, `I_г = ${eng(o.Ig, "А")} → ${nf(o.div, 2)} хув (${coarse ? "бүдүүн" : "нарийн"})`, `Нарийвчлал ~ 1/R₃: R₃ ≥ 1000 байхаар M-ийг сонго`); }
    else { const o = wattOp(); SCH.wire(c, [[120, 140], [640, 140], [640, 380], [120, 380], [120, 140]]); SCH.src(c, 120, 260, "~"); SCH.inst(c, 300, 140, "W", "#7c3aed", 26); SCH.res(c, 640, 260, false, "Z"); SCH.inst(c, 460, 140, "Wh", "#0f172a", 24); SCH.wire(c, [[300, 166], [300, 320], [640, 320]]);
      L.push(`P = U·I·cos φ = ${nf(o.P, 0)} Вт, I = ${nf(o.I, 2)} А ${o.ovI ? "⚠ > 6 А!" : ""}`, `C_W = U_N·I_N/α_N = 300·5/150 = 10 Вт/хув → ${nf(o.div, 1)} хув`, `Заалт ${nf(o.W, 1)} Вт, алдаа ${nf(o.err, 2)} % (γ·tg φ = ${nf(Math.tan(Math.acos(o.pf)) * GW * 100, 2)} %)`, `Тоолуур: N₀ = C·P·t/3.6·10⁶ (C = 600 эрг/кВт·ц)`); if (mt) L.push(`Шалгалт: ${nf(mt.t, 1)} с, N_инд = ${mt.Ni}, N_эл = ${mt.Ne}, N₀ = ${nf(mt.N0i, 2)} / ${nf(mt.N0e, 2)}`); }
    c.restore(); const tx = t === "cls" || t === "unc" ? 400 : 590; L.forEach((s, i) => fitTxt(c, s, tx, 100 + i * 50, W - tx - 12, 26, i ? 700 : 800));
    if (last) chip(c, last, 24, H - 34, last.includes("✗") ? "#dc2626" : "#16a34a", "#fff", 28);
  }); }
  function record() {
    const t = task(); let r = { t };
    if (t === "cls" || t === "unc") { const x = Xt(); if (+X.p.xt > 100) { X.note("Шкалаас хэтэрсэн — илүү том хязгаар сонго (багаж гэмтэнэ)", true); return; } const rd = readV(), d = (rd - x) / x * 100;
      if (t === "unc") { reads.push(rd); X.row(["Тодорхойгүй байдал", `№${reads.length}`, nf(x, 4), nf(rd, 4), nf(rd - x, 4), nf(d, 3), "—"]); X.step(5); if (reads.length >= 10) { const u = unc(); X.result(`n = ${u.n}: x̄ = ${nf(u.m, 4)} В, s = ${nf(u.s, 4)} В; u_A = ${nf(u.uA, 4)}, u_B = ${nf(u.uB, 4)}, u_c = ${nf(u.uc, 4)} В → <b>X = ${nf(u.m, 3)} ± ${nf(u.U, 3)} В (k = 2, P ≈ 95 %)</b>. ${u.uB > u.uA ? "B төрлийн (анги) бүрдэл давамгай — дахин хэмжих нь тус болохгүй, илүү нарийн анги хэрэгтэй." : "A төрлийн бүрдэл их — n-ийг нэмэгдүүл."}`); X.step(6); } setChart(); return; }
      r = Object.assign(r, { x: x / XN() * 100, d }); X.row([`Анги ${g()}`, `X_N = ${XN()} В`, nf(x, 3), nf(rd, 3), nf(rd - x, 3), nf(d, 2), Math.abs(d) <= g() * XN() / x ? "≤ δ_max ✓" : "> δ_max ✗"]); X.step(0); }
    else if (t === "shunt" || t === "vadd") { const x0 = Xt(), o = t === "shunt" ? shuntOp(x0) : vaddOp(x0), rd = o.rd * (1 + Rm.g() * 0.0008), d = (rd - x0) / x0 * 100;
      if (o.frac > 1.2) X.note(`Механизм хэт ачаалагдлаа: I_и = ${nf(o.Im * 1000, 2)} мА (> 1.2 мА) — ороомог шатах аюул!`, true);
      r = Object.assign(r, { x0, rd: Math.min(rd, XN() * 1.3), N: XN() }); X.row([t === "shunt" ? "Шунт" : "Нэмэлт R", `${t === "shunt" ? "R_ш" : "R_д"} = ${eng(Rset(), "Ом", 4)}`, nf(x0, 3), nf(rd, 3), nf(rd - x0, 3), nf(d, 2), Math.abs(d) <= 0.5 ? "кл. 0.5 ✓" : "✗"]); X.step(t === "shunt" ? 1 : 2); }
    else if (t === "conn") { const o = connOp(), n = () => 1 + Rm.g() * 0.0005; r = Object.assign(r, { Rx: Rx(), d: o.d * 100, sch: scheme }); X.row([`Схем ${scheme}`, `R_x = ${X.p.Rx === "unk" ? "?" : eng(Rx(), "Ом")}`, nf(o.U * n(), 3) + " В", eng(o.I * n(), "А", 4), eng(o.R, "Ом", 5), nf(o.d * 100, 3), (scheme === 1) === (Rx() > Math.sqrt(RA * RV)) ? "зөв схем ✓" : "буруу схем ✗"]); X.step(3); }
    else if (t === "bridge") { const o = bridgeOp(); r = Object.assign(r, { Rm: o.Rm }); X.row(["Гүүр", `M = ${X.p.mult}, R₃ = ${X.p.R3}`, X.p.Rx === "unk" ? "?" : eng(Rx(), "Ом", 5), eng(o.Rm, "Ом", 5), nf(o.div, 2) + " хув", X.p.Rx === "unk" ? "—" : nf((o.Rm - Rx()) / Rx() * 100, 3), Math.abs(o.div) < 0.3 && !coarse ? "тэнцвэр ✓" : "тэнцвэргүй"]); X.step(4); }
    else { const o = wattOp(); r = Object.assign(r, { pf: o.pf, d: o.err }); X.row(["Ваттметр", `cos φ = ${o.pf}`, nf(o.P, 1) + " Вт", nf(o.W, 1) + " Вт", nf(o.W - o.P, 2), nf(o.err, 2), o.ovI ? "I хэт ачаалал ✗" : "✓"]); X.step(5); }
    recs.push(r); setChart();
  }
  function check() {
    const t = task();
    if (t === "cls") { const x = Xt(), L0 = [3, 7.5, 15, 30, 75, 150, 300], best = L0.find((l) => l >= x * 1.0001) ?? 300, ok = XN() === best; last = ok ? "Хязгаар зөв ✓" : "Хязгаар ✗"; X.result(`X = ${nf(x, 2)} В: хамгийн тохиромжтой хязгаар <b>X_N = ${best} В</b> (δ_max = ${nf(g() * best / x, 2)} %); сонгосон ${XN()} В → δ_max = ${nf(g() * XN() / x, 2)} %. Шкалын эхэнд хэмжвэл харьцангуй алдаа гиперболоор өснө.`); if (ok) X.step(0); }
    else if (t === "shunt" || t === "vadd") { const id = t === "shunt" ? Ri / (XN() / Ii - 1) : XN() / Ii - Ri, e = (Rset() / id - 1) * 100, ok = Math.abs(e) <= 0.25; last = ok ? `R зөв (${nf(e, 2)} %) ✓` : `R буруу (${nf(e, 1)} %) ✗`; X.result(`Тооцоот ${t === "shunt" ? "R_ш = R_и/(n − 1)" : "R_д = U_N/I_и − R_и"} = <b>${eng(id, "Ом", 5)}</b>; тохируулсан ${eng(Rset(), "Ом", 5)} → зөрүү ${nf(e, 3)} % ${ok ? "(анги 0.5-ийн ½-оос бага ✓)" : "(R₃ ба үржүүлэгчийг засна)"}.`); if (ok) X.step(t === "shunt" ? 1 : 2); }
    else if (t === "conn") { const good = Rx() > Math.sqrt(RA * RV) ? 1 : 2, ok = scheme === good; last = ok ? "Зөв схем ✓" : "Буруу схем ✗"; X.result(`R_x = ${X.p.Rx === "unk" ? "?" : eng(Rx(), "Ом")}, √(R_A·R_V) = ${nf(Math.sqrt(RA * RV), 0)} Ом → <b>схем ${good}</b> (${good === 1 ? "амперметр R_x-тэй цуваа, вольтметр гадна" : "вольтметр R_x-д шууд"}); аргын алдаа ${nf(connOp().d * 100, 3)} % → засвар R_x = ${scheme === 1 ? "R′ − R_A" : "R′·R_V/(R_V − R′)"}.`); }
    else if (t === "bridge") { const o = bridgeOp(), ok = !coarse && Math.abs(o.div) < 0.3, e = X.p.Rx === "unk" ? null : (o.Rm - Rx()) / Rx() * 100; last = ok ? "Тэнцвэр ✓" : "Тэнцвэргүй ✗"; X.result(ok ? `Гүүр тэнцвэржсэн: <b>R_x = M·R₃ = ${X.p.mult}·${X.p.R3} = ${eng(o.Rm, "Ом", 5)}</b>${e != null ? ` (жинхэнэ утгаас ${nf(e, 3)} %)` : ""}; мэдрэмж: R₃ ±1 Ом → ${nf(bridgeOp(+X.p.R3 + 1).div - o.div, 2)} хув. ${+X.p.R3 < 1000 ? "R₃ < 1000 — M-ийг багасгаж нарийвчлалыг нэмэгдүүл." : ""}` : coarse ? "Эхлээд бүдүүн горимоор ойролцоо тэнцвэржүүлээд «нарийн» горимд шилжинэ (гальванометрийг хамгаална)." : `Гальванометр ${nf(o.div, 2)} хуваарь — R₃-ийг ${o.div > 0 ? "нэмэгдүүл" : "багасга"}.`); if (ok) X.step(4); }
    else if (t === "watt") { const o = wattOp(); last = o.ovI ? "I хэт ачаалал ✗" : "✓"; X.result(`Ваттметр: ${nf(o.div, 1)} хуваарь × 10 Вт = ${nf(o.W, 1)} Вт; жинхэнэ P = ${nf(o.P, 1)} Вт, алдаа ${nf(o.err, 2)} %. ${o.ovI ? "<b>Анхаар:</b> заалт шкалд багтсан ч I = " + nf(o.I, 2) + " А > 5 А — гүйдлийн ороомог хэт ачаалагдана (бага cos φ-д ердийн алдаа)!" : "cos φ бага үед өнцгийн алдаа γ·tg φ огцом өснө — бага cos φ-ийн ваттметр (cos φ_N = 0.1) хэрэглэнэ."}`); }
    else { const u = unc(); if (u.n < 2) { X.note("Дор хаяж 2 (санал: ≥ 10) хэмжилт хийнэ", true); return; } X.result(`u_A = ${nf(u.uA, 4)} В (n = ${u.n}), u_B = ${nf(u.uB, 4)} В, u_c = ${nf(u.uc, 4)} В; <b>X = ${nf(u.m, 3)} ± ${nf(u.U, 3)} В (k = 2)</b>. Жинхэнэ ${nf(Xt(), 3)} В ${Math.abs(u.m - Xt()) <= u.U ? "интервалд багтана ✓" : "интервалаас гадна — системтэй алдаа (засвар) үлдсэн ✗"}.`); X.step(6); }
  }
  const I = {
    title: "Цахилгаан хэмжилт: нарийвчлалын анги, шунт ба нэмэлт эсэргүүцэл, V–A аргын алдаа, Уитстоны гүүр, ваттметр ба тоолуур, хэмжилтийн тодорхойгүй байдал",
    goal: "Цахилгаан хэмжих багажийн <b>нарийвчлалын анги</b>-аас харьцангуй алдаа шкалын хэсгээс хэрхэн хамаарахыг тогтоож зөв хязгаар сонгох; соронзон-цахилгаан механизмд <b>шунт</b> ба <b>нэмэлт эсэргүүцэл</b> тооцож тохируулан шалгах; эсэргүүцлийг V–A аргаар хэмжихэд <b>холболтын аргын алдаа</b>-г үнэлж зөв схем сонгох; <b>Уитстоны гүүр</b>-ийг тэнцвэржүүлж R_x-ийг тодорхойлох; <b>ваттметр</b>-ийн заалт, cos φ-ийн нөлөө, <b>индукцийн/электрон тоолуурын тогтмол</b>-ыг шалгах; давтан хэмжилтээр <b>A ба B төрлийн тодорхойгүй байдал</b>-ыг (GUM) тооцох.",
    kit: ["Олон хязгаартай аналог вольтметр/амперметр (150 хуваарь)", "Жишиг калибратор (0.02 %)", "Соронзон-цахилгаан механизм 1 мА, 100 Ом; манганин шунт, нэмэлт эсэргүүцэл", "Амперметр (R_A = 1 Ом), вольтметр (R_V = 20 кОм), 10 В эх үүсвэр", "Тогтмол гүйдлийн гүүр Р333, гальванометр (0.5 мкА/хув)", "Ваттметр (300 В, 5 А, 150 хув)", "Индукцийн тоолуур (600 эрг/кВт·ц), электрон тоолуур (1000 имп/кВт·ц), секундомер", "Ачаалал (R + L)"],
    theory: "<p><b>Алдаа:</b> абсолют Δ = X<sub>заалт</sub> − X₀, харьцангуй δ = Δ/X₀·100 %, хэлбэржүүлсэн γ = Δ/X<sub>N</sub>·100 %. Нарийвчлалын анги (IEC 60051) γ-ийн дээд хязгаарыг заана: <b>δ<sub>max</sub> = γ·X<sub>N</sub>/X</b> — шкалын эхэнд гиперболоор өснө, тиймээс X нь шкалын сүүлийн ⅓-д байх хязгаарыг сонгоно.</p>" +
      "<p><b>Шунт:</b> n = I<sub>N</sub>/I<sub>и</sub>, <b>R<sub>ш</sub> = R<sub>и</sub>/(n − 1)</b> (4 хавчаартай, ихэвчлэн 75 мВ). <b>Нэмэлт эсэргүүцэл:</b> <b>R<sub>д</sub> = U<sub>N</sub>/I<sub>и</sub> − R<sub>и</sub></b>; вольтметрийн дотоод эсэргүүцэл R<sub>V</sub> = U<sub>N</sub>/I<sub>и</sub> (Ом/В).</p>" +
      "<p><b>V–A арга:</b> амперметр R<sub>x</sub>-тэй цуваа (V гадна): R′ = R<sub>x</sub> + R<sub>A</sub>, δ = R<sub>A</sub>/R<sub>x</sub> — их R<sub>x</sub>-д; вольтметр R<sub>x</sub>-д шууд: R′ = R<sub>x</sub>∥R<sub>V</sub>, δ ≈ −R<sub>x</sub>/R<sub>V</sub> — бага R<sub>x</sub>-д; хил R<sub>x</sub> = √(R<sub>A</sub>R<sub>V</sub>).</p>" +
      "<p><b>Уитстоны гүүр:</b> тэнцвэр I<sub>г</sub> = 0 ⇔ R<sub>x</sub>R₄ = R₂R₃ → R<sub>x</sub> = M·R₃; эхлээд шунттай (бүдүүн), дараа нь нарийн гальванометрээр. <b>Ваттметр:</b> P = C<sub>W</sub>·α, C<sub>W</sub> = U<sub>N</sub>I<sub>N</sub>cos φ<sub>N</sub>/α<sub>N</sub>; хүчдэлийн ороомгийн өнцгийн алдаа δ<sub>φ</sub> ≈ γ·tg φ. <b>Тоолуур:</b> C = N/W (эрг/кВт·ц), алдаа ε = (N − N₀)/N₀, N₀ = C·P·t/3.6·10⁶.</p>" +
      "<p><b>Тодорхойгүй байдал (GUM, JCGM 100):</b> A төрөл u<sub>A</sub> = s/√n, B төрөл (анги, тэгш хуваарилалт) u<sub>B</sub> = Δ<sub>анги</sub>/√3; нийлмэл u<sub>c</sub> = √(u<sub>A</sub>² + u<sub>B</sub>²), өргөтгөсөн U = k·u<sub>c</sub> (k = 2, ≈ 95 %).</p>",
    safety: "Амперметрийг хэзээ ч хүчдэлд зэрэгцээ бүү холбо; шунтыг потенциалын хавчааргүйгээр бүү ашигла; хязгаарыг их утгаас эхлэн бууруулна; гүүрийн гальванометрийг эхлээд шунттай (бүдүүн) горимоор ашиглана; ваттметрийн гүйдэл, хүчдэлийн хязгаарыг тус тусад нь шалгана (заалт бага ч ороомог хэт ачаалагдаж болно).",
    steps: ["Нэг утгыг өөр өөр хязгаар/ангиар хэмжиж δ_max-ийг харьцуулна", "Механизмд шунт тооцож, тохируулан калибраторoор шалгана", "Нэмэлт эсэргүүцэл тооцож вольтметр болгоно", "R_x-ийг хоёр схемээр хэмжиж аргын алдааг үнэлнэ", "Гүүрийг бүдүүн → нарийн горимоор тэнцвэржүүлж R_x-ийг олно", "Ваттметрийн заалтыг cos φ-ийн янз бүрийн утгад шалгаж, тоолуурын тогтмолыг шалгана", "Давтан хэмжилтээр A ба B төрлийн тодорхойгүй байдлыг тооцно"],
    params: [
      { k: "task", n: "Даалгавар", opts: [["cls", "Нарийвчлалын анги, харьцангуй алдаа"], ["shunt", "Амперметрийн шунт"], ["vadd", "Вольтметрийн нэмэлт эсэргүүцэл"], ["conn", "V–A арга: холболтын алдаа"], ["bridge", "Уитстоны гүүр"], ["watt", "Ваттметр ба тоолуур"], ["unc", "Тодорхойгүй байдал (A, B)"]], v: "cls" },
      { k: "cls", n: "Нарийвчлалын анги γ", opts: [["0.2", "0.2"], ["0.5", "0.5"], ["1.0", "1.0"], ["1.5", "1.5"], ["2.5", "2.5"]], v: "1.5" },
      { k: "lim", n: "Хязгаар X_N (В; шунтад А)", opts: [3, 7.5, 15, 30, 75, 150, 300].map((v) => [String(v), String(v)]), v: "30" },
      { k: "xt", n: "Хэмжих утга / ачаалал", u: "% X_N", min: 1, max: 120, step: 1, v: 40 },
      { k: "Rx", n: "Хэмжих эсэргүүцэл R_x", opts: [["1", "1 Ом"], ["10", "10 Ом"], ["47", "47 Ом"], ["100", "100 Ом"], ["470", "470 Ом"], ["1000", "1 кОм"], ["4700", "4.7 кОм"], ["10000", "10 кОм"], ["47000", "47 кОм"], ["100000", "100 кОм"], ["unk", "Үл мэдэгдэх (?)"]], v: "unk" },
      { k: "R3", n: "Тохируулах R₃ (декад: гүүр / R_ш / R_д)", u: "Ом", min: 0, max: 9999, step: 1, v: 1000 },
      { k: "mult", n: "Үржүүлэгч M (гүүрийн харьцаа R₂/R₄)", opts: [1e-6, 1e-5, 1e-4, 1e-3, 0.01, 0.1, 1, 10, 100, 1000].map((v) => [String(v), "×" + v]), v: "1" },
      { k: "pf", n: "Ачааллын cos φ (ваттметр)", u: "", min: 0.1, max: 1, step: 0.05, v: 0.8 },
    ],
    actions: [{ k: "rec", n: "Хэмжих / бүртгэх", icon: "rec", pri: true }, { k: "check", n: "Шалгах", icon: "check" }, { k: "n10", n: "10 удаа хэмжих", icon: "repeat" }, { k: "sch", n: "Схем / гальванометр солих", icon: "swap" }, { k: "meter", n: "Тоолуурыг шалгах (60 с)", icon: "timer" }],
    chart: { x: "X / X_N, %", y: "δ_max, %", type: "line", series: [{ n: "δ", c: "#2563eb" }] },
    cols: ["Даалгавар", "Тохиргоо", "Жинхэнэ X₀", "Заалт", "Δ", "δ, %", "Дүгнэлт"],
    view: { pos: [-0.3, 5.6, 11.6], target: [-0.3, 1.3, -0.8] },
    reset() { recs = []; reads = []; scheme = 1; coarse = true; mt = null; last = null; key = ""; X.result(null); X.plotClear(); vis(); },
    onParam(k, v) {
      if (k === "task") { vis(); last = null; mt = null; X.result(null);
        const pre = { shunt: { lim: "30", R3: 1000, mult: "0.000001", xt: 50 }, vadd: { lim: "30", R3: 1000, mult: "10", xt: 50 }, bridge: { Rx: "unk", mult: "1", R3: 1000 }, watt: { lim: "150", xt: 60, pf: 0.8 } }[v];
        if (pre) Object.entries(pre).forEach(([a, b]) => X.setParam(a, b));
        X.note({ cls: "Нэг утгыг өөр хязгаарт хэмжиж δ_max = γ·X_N/X-ийг харьцуул", shunt: "R₃ × M = R_ш; калибраторын гүйдлийг xt-ээр өгнө (хязгаар X_N — А)", vadd: "R₃ × M = R_д; хүчдэлийг xt-ээр өгнө", conn: "«Схем солих»-оор A ба V-ийн байрлалыг солино", bridge: "R₃ ба M-ээр гальванометрийг 0 болго; эхлээд бүдүүн горим", watt: "xt — ачааллын чадал (% 1500 Вт), cos φ — ачааллын", unc: "«10 удаа хэмжих» → A ба B төрөл" }[v]); }
      if (k === "xt" && +v > 100 && ["cls", "unc", "shunt", "vadd"].includes(task())) X.note("Шкалаас хэтэрсэн (> X_N)!", true);
      if (k === "cls" || k === "lim") reads = [];
      key = "";
    },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "check") check();
      else if (k === "n10") { if (task() !== "unc" && task() !== "cls") { X.note("Давтан хэмжилт — «Тодорхойгүй байдал» даалгаварт", true); return; } if (task() === "cls") X.setParam("task", "unc"), I.onParam("task", "unc"); for (let i = 0; i < 10; i++) record(); }
      else if (k === "sch") { if (task() === "conn") { scheme = 3 - scheme; X.note(scheme === 1 ? "Схем 1: амперметр R_x-тэй цуваа, вольтметр гадна" : "Схем 2: вольтметр R_x-д шууд, амперметр гадна"); } else if (task() === "bridge") { coarse = !coarse; X.note(coarse ? "Гальванометр шунттай (бүдүүн, ÷100)" : "Гальванометр нарийн горимд"); } else X.note("Схем солих — «V–A арга» ба «Гүүр» даалгаварт", true); key = ""; }
      else if (k === "meter") { if (task() !== "watt") { X.setParam("task", "watt"); I.onParam("task", "watt"); } const o = wattOp(); mt = { t: 0, Ni: 0, Ne: 0, ai: 0, ae: 0, N0i: 0, N0e: 0, P: o.P, run: true }; X.note("Тоолуурын шалгалт: 60 с тогтмол P-д эргэлт/импульс тоолно (хурдасгасан)"); }
      key = "";
    },
    tick(dt) {
      const t = task(), k2 = [t, X.p.cls, X.p.lim, X.p.xt, X.p.Rx, X.p.R3, X.p.mult, X.p.pf, scheme, coarse].join("|");
      if (k2 !== key) { key = k2; setChart(); drawBoard(); }
      // тоолуурын шалгалт (×8 хурдасгасан)
      if (mt && mt.run) { const h = dt * 8, P = mt.P; mt.t += h; mt.ai += CI * P / 3.6e6 * h * (1 + mErr.ind); mt.ae += CE * P / 3.6e6 * h * (1 + mErr.el); const ni = Math.floor(mt.ai), ne = Math.floor(mt.ae); if (ne > mt.Ne) { mt.Ne = ne; led.set(true); mt.lt = 0.08; } mt.Ni = ni;
        mt.N0i = CI * P * mt.t / 3.6e6; mt.N0e = CE * P * mt.t / 3.6e6;
        if (mt.t >= 60) { mt.run = false; const ei = (mt.Ni - mt.N0i) / mt.N0i * 100, ee = (mt.Ne - mt.N0e) / mt.N0e * 100;
          X.row(["Тоолуур (инд.)", `t = 60 с, P = ${nf(P, 0)} Вт`, nf(mt.N0i, 2) + " эрг", mt.Ni + " эрг", nf(mt.Ni - mt.N0i, 2), nf(ei, 2), Math.abs(ei) <= 2 ? "анги 2 ✓" : "✗"]);
          X.row(["Тоолуур (эл.)", `t = 60 с, P = ${nf(P, 0)} Вт`, nf(mt.N0e, 2) + " имп", mt.Ne + " имп", nf(mt.Ne - mt.N0e, 2), nf(ee, 2), Math.abs(ee) <= 1 ? "анги 1 ✓" : "✗"]);
          X.result(`Тоолуурын тогтмол шалгалт (P = ${nf(P, 0)} Вт, t = 60 с): индукцийн ε = (N − N₀)/N₀ = (${mt.Ni} − ${nf(mt.N0i, 2)})/${nf(mt.N0i, 2)} = <b>${nf(ei, 2)} %</b>; электрон ε = <b>${nf(ee, 2)} %</b>. Бүхэл тооны тоолох алдаа ±1/N — N ≥ 20 болтол хугацааг уртасгана.`); X.step(5); } drawBoard(); }
      if (mt && mt.lt > 0) { mt.lt -= dt; if (mt.lt <= 0) led.set(false); }
      // 3D заалт
      if (t === "cls" || t === "unc") mV.set(Math.min(1.04, readV(false) / XN()));
      else if (t === "shunt") mV.set(Math.min(1.04, shuntOp(Xt()).frac)); else if (t === "vadd") mV.set(Math.min(1.04, vaddOp(Xt()).frac));
      if (t === "conn") { const o = connOp(); mA2.set(o.I * 1000 / 150); mV2.set(o.U / 15); }
      if (t === "bridge") { gal.set((clamp(bridgeOp().div, -30, 30) + 30) / 60); knobs[0].rotation.y = -Math.log10(+X.p.mult) * 0.5; const r3 = Math.round(+X.p.R3); [1000, 100, 10, 1].forEach((d, i) => (knobs[i + 1].rotation.y = -(Math.floor(r3 / d) % 10) * 0.6)); }
      if (t === "watt") { const o = wattOp(); mW.set(o.div / 150); discG.rotation.y -= dt * CI * o.P / 3.6e6 * TAU * (1 + mErr.ind) * (mt && mt.run ? 8 : 1); }
      if ((ovT += dt) > 0.25) { ovT = 0; setL(mInfo, [`Кл. ${g()} · X_N = ${XN()}${t === "shunt" ? " А" : " В"}`]); setL(cal.scr, [t === "shunt" ? `I₀ = ${nf(Xt(), 3)} А` : t === "watt" ? `P₀ = ${nf(wattOp().P, 1)} Вт` : `X₀ = ${nf(Xt(), 4)} В`]);
        setL(kwhS, [mt ? `${mt.Ni} эрг · ${nf(mt.t, 0)} с` : "000.0 кВт·ц"]); setL(lbl, { cls: `δ_max = ${nf(g() * XN() / Xt(), 2)} %`, unc: `n = ${reads.length}`, shunt: `R_ш = ${eng(Rset(), "Ом", 4)}`, vadd: `R_д = ${eng(Rset(), "Ом", 4)}`, conn: `Схем ${scheme}`, bridge: `${nf(bridgeOp().div, 2)} хув`, watt: `${nf(wattOp().div, 1)} хув` }[t]); }
    },
    read() {
      const t = task(), o = wattOp(), br = bridgeOp(), cn = connOp(), u = unc();
      return [["Даалгавар", t], ["Анги / хязгаар", `${g()} / ${XN()}`], ["Жинхэнэ X₀", nf(Xt(), 4)], ["Заалт (одоо)", t === "watt" ? nf(o.W, 1) + " Вт" : t === "bridge" ? nf(br.div, 2) + " хув" : t === "conn" ? eng(cn.R, "Ом", 5) : t === "shunt" ? nf(shuntOp(Xt()).rd, 3) + " А" : t === "vadd" ? nf(vaddOp(Xt()).rd, 3) + " В" : nf(readV(false), 3) + " В"],
        ["δ_max = γ·X_N/X", nf(g() * XN() / Xt(), 2), "%"], ["R_set = R₃·M", eng(Rset(), "Ом", 5)], ["R_ш / R_д (тооцоот)", `${eng(Ri / (XN() / Ii - 1), "Ом", 4)} / ${eng(XN() / Ii - Ri, "Ом", 4)}`],
        ["V–A: R′ / δ_арга", `${eng(cn.R, "Ом", 5)} / ${nf(cn.d * 100, 3)} %`], ["Гүүр: I_г / R_x = M·R₃", `${eng(br.Ig, "А")} / ${eng(br.Rm, "Ом", 5)}`],
        ["Ваттметр: P₀ / W / δ", `${nf(o.P, 1)} / ${nf(o.W, 1)} Вт / ${nf(o.err, 2)} %`], ["Тоолуур (60 с)", mt ? `${mt.Ni} эрг, ${mt.Ne} имп` : "—"], ["x̄ ± U (k = 2)", u.n > 1 ? `${nf(u.m, 3)} ± ${nf(u.U, 3)} В` : "—"]];
    },
    busy: () => !!(mt && mt.run),
    snap: () => ({ recs, reads, scheme, coarse, mt }),
    load(s) { if (!s) return; recs = Array.isArray(s.recs) ? s.recs : []; reads = Array.isArray(s.reads) ? s.reads.map(Number) : []; scheme = s.scheme === 2 ? 2 : 1; coarse = s.coarse !== false; mt = s.mt || null; key = ""; vis(); },
  };
  shadow(cal.g);
  return I;
};

/* ======================= field — цахилгаан ба соронзон орон ======================= */
ME.field = (X) => {
  const DW = 90, DH = 60, KS = 0.08, CX = -2.4, CZ = 0.4;      // муж 90×60 мм → сав 7.2×4.8 дм
  const LFE = 0.30, AC = 16e-4, ASIDE = 0.04, NT = 500, Bs = 1.6, Ha = 60;   // соронзон хэлхээ: гол, хөндлөн огтлол, ороодос
  const Rf = rng(7713);
  let NX = 97, NY = 65, N = 0, h = 1, phi = null, fix = null, cE = null, cW = null, cN = null, cS = null, cT = null, Ex = null, Ey = null;
  let it = 0, res = 1, hist = [], done = false, view = 0, gmode = 0, dir = 1, probeK = -1, probe = null, ovT = 0, dirty = true, key = "", emax = { v: 0, i: 0, j: 0 }, deff = 0, lines = [];
  const task = () => X.p.task, magn = () => task() === "wires" || task() === "mcirc";
  const U = () => +X.p.U, D = () => +X.p.d, Rr = () => +X.p.r;
  const xi = (i) => -DW / 2 + i * h, yj = (j) => -DH / 2 + j * h;
  /* ---- торыг байгуулах: электродууд (Дирихле), гадна хил — Нейман, ε-ийн тархалт ---- */
  function build() {
    NX = +X.p.res || 97; NY = Math.round((NX - 1) * 2 / 3) + 1; N = NX * NY; h = DW / (NX - 1);
    phi = new Float64Array(N); fix = new Uint8Array(N); const ep = new Float32Array(N).fill(1); cE = new Float32Array(N); cW = new Float32Array(N); cN = new Float32Array(N); cS = new Float32Array(N); cT = new Float32Array(N); Ex = new Float32Array(N); Ey = new Float32Array(N);
    const t = task(), u = U(), er = +X.p.eps; deff = D();
    if (t === "plate") deff = Math.max(D(), 3 * h);
    if (t === "tip") deff = Math.max(D(), 2 * h);
    const R = Math.min(28, Rr() + D());
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = xi(i), y = yj(j);
      if (t === "plate") { const tt = Math.max(0.51 * h, 0.6); if (Math.abs(x) <= 25 && Math.abs(y - deff / 2) <= tt) { fix[k] = 1; phi[k] = u; } else if (Math.abs(x) <= 25 && Math.abs(y + deff / 2) <= tt) { fix[k] = 2; phi[k] = 0; } else if (Math.abs(x) <= 25 && y < 0 && y > -deff / 2) ep[k] = er; }
      else if (t === "coax") { const p = Math.hypot(x, y); if (p <= Math.max(Rr(), 0.6 * h)) { fix[k] = 1; phi[k] = u; } else if (p >= R) { fix[k] = 2; } else if (p < (Rr() + R) / 2) ep[k] = er; }
      else if (t === "tip") { const yc = -26 + deff + Rr(), rr0 = Math.max(Rr(), 0.6 * h); if (y <= -26) fix[k] = 2; else if ((Math.abs(x) <= rr0 && y >= yc) || Math.hypot(x, y - yc) <= rr0) { fix[k] = 1; phi[k] = u; } else if (y < -26 + deff * 0.5 && er > 1) ep[k] = er; }
    }
    // таван цэгийн схемийн коэффициент (ε-ийн гармоник дундаж), хил дээр толин тусгал (Нейман)
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, e = ep[k], hm = (a) => 2 * e * a / (e + a);
      const kE = i < NX - 1 ? k + 1 : k - 1, kW = i > 0 ? k - 1 : k + 1, kN = j < NY - 1 ? k + NX : k - NX, kS = j > 0 ? k - NX : k + NX;
      cE[k] = hm(ep[kE]); cW[k] = hm(ep[kW]); cN[k] = hm(ep[kN]); cS[k] = hm(ep[kS]); cT[k] = cE[k] + cW[k] + cN[k] + cS[k];
    }
    I._ep = ep; it = 0; res = 1; hist = []; done = magn(); probeK = -1; probe = null; lines = [];
    if (magn()) magField();
    dirty = true;
  }
  // SOR-ийн нэг алхам (Гаусс–Зейдель ω = 1); буцаах — max|Δφ|/U
  function sweep(w) {
    let mx = 0; const u = Math.max(1e-9, U());
    for (let j = 0; j < NY; j++) { const r0 = j * NX, up = j < NY - 1 ? NX : -NX, dn = j > 0 ? -NX : NX;
      for (let i = 0; i < NX; i++) { const k = r0 + i; if (fix[k]) continue; const e = i < NX - 1 ? 1 : -1, ww = i > 0 ? -1 : 1;
        const g = (cE[k] * phi[k + e] + cW[k] * phi[k + ww] + cN[k] * phi[k + up] + cS[k] * phi[k + dn]) / cT[k], d = g - phi[k];
        phi[k] += w * d; const a = Math.abs(d); if (a > mx) mx = a; } }
    return mx / u;
  }
  function gradE() {
    emax = { v: 0, i: 0, j: 0 };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, kE = i < NX - 1 ? k + 1 : k, kW = i > 0 ? k - 1 : k, kN = j < NY - 1 ? k + NX : k, kS = j > 0 ? k - NX : k;
      Ex[k] = -(phi[kE] - phi[kW]) / (h * ((kE !== k) + (kW !== k) || 1)); Ey[k] = -(phi[kN] - phi[kS]) / (h * ((kN !== k) + (kS !== k) || 1));
      if (!fix[k]) { const m = Math.hypot(Ex[k], Ey[k]); if (m > emax.v) emax = { v: m, i, j }; } }
  }
  // соронзон: зэрэгцээ дамжуулагч (Био–Савар, хязгааргүй урт) — B ба вектор потенциал A_z (хүчний шугам = A_z-ийн изошугам)
  function wires() { const s = D() / 2, r = Math.max(0.3, Rr()), I1 = +X.p.I, I2 = dir * +X.p.I; return [[-s, 0, I1, r], [s, 0, I2, r]]; }
  function Bat(x, y) { let bx = 0, by = 0, az = 0; for (const [cx, cy, I, r] of wires()) { const dx = (x - cx) * 1e-3, dy = (y - cy) * 1e-3, p2 = dx * dx + dy * dy, rr2 = (r * 1e-3) ** 2;
      const k = p2 < rr2 ? MU0 * I / (TAU * rr2) : MU0 * I / (TAU * p2); bx += -k * dy; by += k * dx; az += p2 < rr2 ? -MU0 * I / (2 * TAU) * (p2 / rr2 - 1 + Math.log(rr2)) : -MU0 * I / (2 * TAU) * Math.log(p2); } return [bx, by, az]; }
  function magField() { if (task() !== "wires") return; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, b = Bat(xi(i), yj(j)); Ex[k] = b[0]; Ey[k] = b[1]; phi[k] = b[2]; } }
  // B–H (цахилгаан ган, Фрёлих): B = Bs·H/(a + H) + μ0·H;  гол → H(B)
  const Hfe = (B) => { let lo = 0, hi = 5e5; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; (Bs * m / (Ha + m) + MU0 * m < B ? (lo = m) : (hi = m)); } return lo; };
  function mcOp(I = +X.p.I, g = D() * 1e-3) {
    const F = NT * I, Ag = (ASIDE + g) ** 2; let lo = 0, hi = 2.4;
    for (let k = 0; k < 60; k++) { const B = (lo + hi) / 2, need = Hfe(B) * LFE + B * AC / Ag * g / MU0; need < F ? (lo = B) : (hi = B); }
    const B = lo, H = Hfe(B), mur = H > 0 ? B / (MU0 * H) : Bs / (Ha * MU0), Rfe = LFE / (MU0 * mur * AC), Rg = g / (MU0 * Ag), Phi = B * AC, L = I > 0 ? NT * Phi / I : NT * NT / (Rfe + Rg);
    return { B, H, mur, Rfe, Rg, Phi, L, F, Fg: Phi * Rg, Ffe: H * LFE, W: 0.5 * L * I * I, Fp: (B * AC / Ag) ** 2 * Ag / (2 * MU0), Bg: B * AC / Ag };
  }
  /* ---- 3D: электролит сав (дэлгэцийн газрын зураг ёроолд), электродууд, датчик, монитор ---- */
  const [mcv, mcx] = canvas(900, 600), mtex = ctex(mcv), [ocv, ocx] = canvas(8, 8);
  const tank = X.box(7.6, 0.5, 5.2, own(X, "#cbd5e1", { op: 0.35, r: 0.1 })); X.add(tank, CX, 0.12, CZ); X.tag(tank, "Электролит сав (хээрийн загварчлал) — ёроолд FDM-ээр бодсон орны зураглал");
  const floor = new T.Mesh(new T.PlaneGeometry(7.2, 4.8), new T.MeshBasicMaterial({ map: mtex, toneMapped: false })); floor.rotation.x = -Math.PI / 2; floor.position.set(CX, 0.2, CZ); X.g.add(floor);
  const water = X.box(7.3, 0.28, 4.9, own(X, "#7dd3fc", { op: 0.16, r: 0.05 })); X.add(water, CX, 0.15, CZ);
  const P3 = (x, y) => [CX + x * KS, CZ - y * KS];
  const cu = X.mat("#b45309", { m: 0.75, r: 0.3 }), al = X.mat("#cbd5e1", { m: 0.8, r: 0.3 });
  const G = { plate: new T.Group(), coax: new T.Group(), tip: new T.Group(), wires: new T.Group(), mcirc: new T.Group() }; Object.values(G).forEach((g) => X.g.add(g));
  const pTop = X.box(50 * KS, 0.25, 0.07, cu), pBot = X.box(50 * KS, 0.25, 0.07, al); G.plate.add(pTop, pBot); X.tag(pTop, "Электрод +U"); X.tag(pBot, "Электрод 0 (газардуулга)");
  const slab = X.box(50 * KS, 0.3, 1, own(X, "#a78bfa", { op: 0.45 })); G.plate.add(slab); X.tag(slab, "Диэлектрик давхарга ε_r (завсрын доод хагас)");
  const cOut = X.cyl(1, 1, 0.5, own(X, "#cbd5e1", { m: 0.8, r: 0.3, side: true }), { open: true, seg: 48 }), cIn = X.cyl(1, 1, 0.65, cu, { seg: 24 }); G.coax.add(cOut, cIn); X.tag(cIn, "Коаксиал: дотор судал +U"); X.tag(cOut, "Гадна бүрхүүл 0");
  const cLay = X.cyl(1, 1, 0.3, own(X, "#a78bfa", { op: 0.4 }), { seg: 40 }); G.coax.add(cLay);
  const tRod = X.box(1, 0.5, 1, cu), tBall = X.cyl(1, 1, 0.5, cu, { seg: 24 }), tPl = X.box(7.2, 0.5, 4 * KS, al); G.tip.add(tRod, tBall, tPl); X.tag(tRod, "Үзүүрт электрод (радиус r) — орны төвлөрөл"); X.tag(tPl, "Хавтгай электрод (газардуулга)");
  const wr = [0, 1].map(() => { const g = new T.Group(); G.wires.add(g); const r = X.cyl(1, 1, 2.6, cu, { seg: 20 }); r.position.y = -0.3; g.add(r); const ar = new T.Mesh(new T.ConeGeometry(0.16, 0.36, 12), basic(X, { c: "#facc15" })); ar.position.y = 2.6; g.add(ar); return { g, r, ar }; });
  X.tag(wr[0].g, "Гүйдэлтэй дамжуулагч 1 (I₁)"); X.tag(wr[1].g, "Гүйдэлтэй дамжуулагч 2 (I₂ = ±I₁)");
  const comp = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 8; b++) { const g = new T.Group(), x = -36 + b * 10.3, y = -20 + a * 20; g.position.set(...[P3(x, y)[0], 0.5, P3(x, y)[1]]); const n1 = X.box(0.05, 0.03, 0.32, "#dc2626"); n1.position.z = -0.16; const n2 = X.box(0.05, 0.03, 0.32, "#f8fafc"); n2.position.z = 0.16; g.add(n1, n2); const pv = X.cyl(0.05, 0.05, 0.06, "#111827", { seg: 8 }); g.add(pv); G.wires.add(g); comp.push({ g, x, y }); }
  // соронзон хэлхээ: C хэлбэрийн гол + ороомог + агаарын завсар
  const coreM = X.mat("#64748b", { m: 0.6, r: 0.4 }), cL = X.box(0.6, 0.6, 3.6, coreM), cR1 = X.box(0.6, 0.6, 1.6, coreM), cR2 = X.box(0.6, 0.6, 1.6, coreM), cT0 = X.box(4.2, 0.6, 0.6, coreM), cB0 = X.box(4.2, 0.6, 0.6, coreM);
  cL.position.set(CX - 1.8, 0.4, CZ); cT0.position.set(CX, 0.4, CZ - 1.5); cB0.position.set(CX, 0.4, CZ + 1.5); [cL, cR1, cR2, cT0, cB0].forEach((m) => G.mcirc.add(m)); X.tag(cT0, "Цахилгаан гангийн гол (l_fe = 0.30 м, A = 16 см²)");
  const coil = X.cyl(0.55, 0.55, 2.0, own(X, "#c2702d", { m: 0.6, r: 0.35 }), { seg: 28 }); coil.rotation.x = Math.PI / 2; coil.position.set(CX - 1.8, 0.7, CZ - 1.0); G.mcirc.add(coil); X.tag(coil, "Ороомог N = 500 ороодос");
  const fluxP = pulses(X, [[CX - 1.8, 1.05, CZ + 1.5], [CX - 1.8, 1.05, CZ - 1.5], [CX + 1.8, 1.05, CZ - 1.5], [CX + 1.8, 1.05, CZ + 1.5], [CX - 1.8, 1.05, CZ + 1.5]], 26, 0.07, "#22d3ee"); G.mcirc.add(fluxP.mesh);
  const probeG = new T.Group(); X.g.add(probeG); const pn = X.cyl(0.025, 0.012, 1.4, "#111827", { seg: 8 }); probeG.add(pn); const ph = X.box(0.25, 0.12, 0.25, "#dc2626"); ph.position.y = 1.4; probeG.add(ph); X.tag(probeG, "Датчик (электролит саванд потенциал / Холлын датчикаар B хэмжинэ)");
  const rail = X.box(7.6, 0.08, 0.12, "#475569"); X.add(rail, CX, 1.7, CZ); const rails = [-1, 1].map((s) => { const p = X.box(0.12, 1.7, 0.12, "#475569"); X.add(p, CX + s * 3.8, 0, CZ); return p; }); void rails;
  const glow = new T.Mesh(new T.SphereGeometry(0.3, 14, 10), basic(X, { c: "#a5b4fc", op: 0, add: true })); X.g.add(glow);
  // монитор (ижил текстур) ба мэдээллийн дэлгэц
  const monF = X.rbox(3.9, 2.75, 0.15, 0.06, "#111827"); X.add(monF, 4.3, 1.55, -1.95); const mon = new T.Mesh(new T.PlaneGeometry(3.6, 2.4), new T.MeshBasicMaterial({ map: mtex, toneMapped: false })); mon.position.set(4.3, 1.55 + 1.375, -1.86); X.g.add(mon);
  [-1, 1].forEach((s) => { const l = X.cyl(0.05, 0.05, 1.6, "#64748b", { seg: 10 }); l.position.set(4.3 + s * 1.5, 0, -2.0); X.g.add(l); });
  X.tag(mon, "Орны зураглал: өнгө — φ эсвэл |E| (|B|), цагаан — эквипотенциал, хар — хүчний шугам");
  const info = X.screen(3.9, 1.3, { px: 900, bg: "#0b1220", fg: "#e2e8f0" }); info.mesh.position.set(4.3, 0.75, -1.7); info.mesh.rotation.x = -0.35; X.g.add(info.mesh);
  const infoBase = X.box(3.9, 0.6, 0.6, "#1f2937"); X.add(infoBase, 4.3, 0, -1.75);
  const lbl = X.label("", [CX, 2.1, CZ]);

  function place() {
    const t = task(); Object.entries(G).forEach(([k, g]) => (g.visible = k === t));
    probeG.visible = t !== "mcirc";
    const k = KS, z0 = CZ;
    if (t === "plate") { pTop.position.set(CX, 0.15, z0 - deff / 2 * k); pBot.position.set(CX, 0.15, z0 + deff / 2 * k); slab.visible = +X.p.eps > 1; slab.scale.z = Math.max(0.01, deff / 2 * k); slab.position.set(CX, 0.15, z0 + deff / 4 * k); }
    if (t === "coax") { const R = Math.min(28, Rr() + D()); cOut.scale.set(R * k, 1, R * k); cOut.position.set(CX, 0.15, z0); cIn.scale.set(Math.max(Rr(), 0.6 * h) * k, 1, Math.max(Rr(), 0.6 * h) * k); cIn.position.set(CX, 0.15, z0); cLay.visible = +X.p.eps > 1; cLay.scale.set((Rr() + R) / 2 * k, 1, (Rr() + R) / 2 * k); cLay.position.set(CX, 0.15, z0); }
    if (t === "tip") { const yc = -26 + deff + Rr(), rr0 = Math.max(Rr(), 0.6 * h); tRod.scale.set(2 * rr0 * k, 1, Math.max(0.01, (30 - yc) * k)); tRod.position.set(CX, 0.15, z0 - (yc + 30) / 2 * k); tBall.scale.set(rr0 * k, 1, rr0 * k); tBall.position.set(CX, 0.15, z0 - yc * k); tPl.position.set(CX, 0.15, z0 + 28 * k); }
    if (t === "wires") wires().forEach(([x, y, I, r], i) => { const p = P3(x, y); wr[i].g.position.set(p[0], 0.3, p[1]); wr[i].r.scale.set(r * k, 1, r * k); wr[i].ar.rotation.z = I >= 0 ? 0 : Math.PI; wr[i].ar.position.y = I >= 0 ? 2.5 : 2.4; });
    if (t === "mcirc") { const gv = 0.08 + D() * 0.06, Lh = (3.6 - gv) / 2; [cR1, cR2].forEach((m, i) => { m.scale.z = Lh / 1.6; m.position.set(CX + 1.8, 0.4, CZ + (i ? 1 : -1) * (gv / 2 + Lh / 2)); }); }
  }
  /* ---- зураглал: өнгөт газрын зураг, эквипотенциал (marching squares), хүчний шугам ---- */
  function iso(F, lev, c, W, H) {
    const sx = W / (NX - 1), sy = H / (NY - 1); c.beginPath();
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const k = j * NX + i, a = F[k] - lev, b = F[k + 1] - lev, cc = F[k + NX + 1] - lev, d = F[k + NX] - lev, pts = [];
      if ((a > 0) !== (b > 0)) pts.push([i + a / (a - b), j]); if ((b > 0) !== (cc > 0)) pts.push([i + 1, j + b / (b - cc)]); if ((cc > 0) !== (d > 0)) pts.push([i + 1 - cc / (cc - d), j + 1]); if ((d > 0) !== (a > 0)) pts.push([i, j + 1 - d / (d - a)]);
      if (pts.length >= 2) { for (let q = 0; q + 1 < pts.length; q += 2) { c.moveTo(pts[q][0] * sx, H - pts[q][1] * sy); c.lineTo(pts[q + 1][0] * sx, H - pts[q + 1][1] * sy); } }
    }
    c.stroke();
  }
  function fieldLines() {
    lines = []; const starts = []; for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i; if (fix[k] === 1 && (!fix[k + 1] || !fix[k - 1] || !fix[k + NX] || !fix[k - NX])) starts.push([i, j]); }
    const nS = Math.min(28, starts.length), st = starts.length / Math.max(1, nS);
    const E = (x, y) => { const i = clamp(Math.floor(x), 0, NX - 2), j = clamp(Math.floor(y), 0, NY - 2), fx = x - i, fy = y - j, k = j * NX + i, bl = (A) => (A[k] * (1 - fx) + A[k + 1] * fx) * (1 - fy) + (A[k + NX] * (1 - fx) + A[k + NX + 1] * fx) * fy; return [bl(Ex), bl(Ey)]; };
    for (let s = 0; s < nS; s++) { const [i0, j0] = starts[Math.floor(s * st)]; let x = i0, y = j0; const L0 = [[x, y]];
      for (let n = 0; n < 900; n++) { const e = E(x, y), m = Math.hypot(e[0], e[1]); if (!(m > 1e-9)) break; x += e[0] / m * 0.5; y += e[1] / m * 0.5; if (x < 0 || y < 0 || x > NX - 1 || y > NY - 1) break; L0.push([x, y]); const k = Math.round(y) * NX + Math.round(x); if (n > 3 && fix[k]) break; }
      lines.push(L0); }
  }
  function drawMap() {
    const c = mcx, W = 900, H = 600, t = task(); c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    if (t === "mcirc") { drawCore(c, W, H); mtex.needsUpdate = true; return; }
    if (ocv.width !== NX || ocv.height !== NY) { ocv.width = NX; ocv.height = NY; }
    const img = ocx.createImageData(NX, NY), u = Math.max(1e-9, U()); let vmax = 1e-12;
    const mag = new Float32Array(N); for (let k = 0; k < N; k++) { mag[k] = Math.hypot(Ex[k], Ey[k]); if (!fix[k] && mag[k] > vmax) vmax = mag[k]; }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, p = ((NY - 1 - j) * NX + i) * 4;
      let col = t === "wires" || view === 1 ? cmap(Math.pow(mag[k] / vmax, t === "wires" ? 0.45 : 0.6)) : cmap(phi[k] / u);
      if (fix[k] && t !== "wires") col = fix[k] === 1 ? [200, 120, 50] : [150, 160, 175];
      img.data[p] = col[0]; img.data[p + 1] = col[1]; img.data[p + 2] = col[2]; img.data[p + 3] = 255; }
    ocx.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(ocv, 0, 0, W, H);
    c.lineWidth = 1.6; c.strokeStyle = "rgba(255,255,255,0.85)";
    if (t === "wires") { const A = phi; let a0 = Infinity, a1 = -Infinity; for (let k = 0; k < N; k++) { if (A[k] < a0) a0 = A[k]; if (A[k] > a1) a1 = A[k]; } c.strokeStyle = "rgba(15,23,42,0.9)"; c.lineWidth = 2; for (let q = 1; q < 22; q++) iso(A, a0 + (a1 - a0) * (q / 22) ** 1.0, c, W, H);
      wires().forEach(([x, y, I, r]) => { const px = (x + DW / 2) / DW * W, py = H - (y + DH / 2) / DH * H, rp = Math.max(6, r / DW * W); c.fillStyle = "#b45309"; c.beginPath(); c.arc(px, py, rp, 0, TAU); c.fill(); txt(c, I >= 0 ? "⊙" : "⊗", px, py, { f: F(26, 800), c: "#fff", a: "center" }); }); }
    else { for (let q = 1; q < 10; q++) iso(phi, u * q / 10, c, W, H);
      c.strokeStyle = "rgba(2,6,23,0.85)"; c.lineWidth = 1.8; const sx = W / (NX - 1), sy = H / (NY - 1); if (done) for (const Lq of lines) { c.beginPath(); Lq.forEach(([x, y], i) => (i ? c.lineTo(x * sx, H - y * sy) : c.moveTo(x * sx, H - y * sy))); c.stroke(); }
      if (done) { const ex = emax.i * sx, ey = H - emax.j * sy; c.strokeStyle = "#f43f5e"; c.lineWidth = 3; c.beginPath(); c.arc(ex, ey, 14, 0, TAU); c.stroke(); txt(c, `E_max ${nf(emax.v, 2)} кВ/мм`, Math.min(W - 230, ex + 18), Math.max(20, ey - 18), { f: F(22, 800), c: "#fff", halo: "#0f172a" }); } }
    if (probe) { const px = (probe.x + DW / 2) / DW * W, py = H - (probe.y + DH / 2) / DH * H; c.fillStyle = "#facc15"; c.beginPath(); c.arc(px, py, 7, 0, TAU); c.fill(); }
    txt(c, t === "wires" ? "|B| ба хүчний шугам (A_z = const)" : view === 1 ? "|E| ба эквипотенциал" : "φ, эквипотенциал (цагаан), хүчний шугам (хар)", 14, 22, { f: F(20, 800), c: "#fff", halo: "#0f172a" });
    if (!done && !magn()) txt(c, `SOR давталт ${it} · үлдэгдэл ${res.toExponential(1)}`, W - 14, H - 18, { f: F(20, 800), a: "right", c: "#fde047", halo: "#0f172a" });
    mtex.needsUpdate = true;
  }
  function drawCore(c, W, H) {
    const o = mcOp(), x0 = 180, y0 = 90, w = 540, hh = 420, tw = 80, gp = 10 + D() * 14, col = cmap(o.B / 1.8), cs = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
    c.fillStyle = cs; c.fillRect(x0, y0, w, tw); c.fillRect(x0, y0 + hh - tw, w, tw); c.fillRect(x0, y0, tw, hh); c.fillRect(x0 + w - tw, y0, tw, hh / 2 - gp / 2); c.fillRect(x0 + w - tw, y0 + hh / 2 + gp / 2, tw, hh / 2 - gp / 2);
    c.strokeStyle = "rgba(255,255,255,0.6)"; c.setLineDash([6, 6]); c.lineWidth = 2; c.strokeRect(x0 + tw / 2, y0 + tw / 2, w - tw, hh - tw); c.setLineDash([]);
    for (let q = -2; q <= 2; q++) { c.strokeStyle = "rgba(125,211,252,0.7)"; c.beginPath(); const yy = y0 + hh / 2; c.moveTo(x0 + w - tw + 8 + q * 12, yy - gp / 2); c.quadraticCurveTo(x0 + w - tw / 2 + q * 26, yy, x0 + w - tw + 8 + q * 12, yy + gp / 2); c.stroke(); }
    c.fillStyle = "#c2702d"; c.fillRect(x0 - 26, y0 + 110, tw + 52, 200); txt(c, `N·I = ${nf(o.F, 0)} А`, x0 + tw / 2, y0 + 210, { f: F(22, 800), a: "center", c: "#fff" });
    txt(c, `δ = ${nf(D(), 1)} мм`, x0 + w + 16, y0 + hh / 2, { f: F(24, 800), c: "#fde047" });
    txt(c, `B = ${nf(o.B, 3)} Тл · μ_r = ${nf(o.mur, 0)}`, 20, 30, { f: F(24, 800), c: "#fff" });
    txt(c, `R_fe = ${eng(o.Rfe, "А/Вб")}   R_δ = ${eng(o.Rg, "А/Вб")}`, 20, H - 50, { f: F(22, 700), c: "#e2e8f0" }); txt(c, `NI = H_fe·l_fe + H_δ·δ = ${nf(o.Ffe, 0)} + ${nf(o.Fg, 0)} А`, 20, H - 20, { f: F(22, 700), c: "#e2e8f0" });
  }
  // мөрийн дагуух E (FDM) ба аналитик утга
  function profile() {
    const t = task(), u = U(), fdm = [], an = [], er = +X.p.eps;
    if (t === "plate") { const i = Math.round((NX - 1) / 2); for (let j = 0; j < NY; j++) { const y = yj(j); if (Math.abs(y) > deff / 2 + 6) continue; fdm.push([y, Math.hypot(Ex[j * NX + i], Ey[j * NX + i])]); const Ea = u / (deff / 2 + deff / 2 / er); an.push([y, Math.abs(y) >= deff / 2 ? NaN : y < 0 ? Ea / er : Ea]); } }
    else if (t === "coax") { const R = Math.min(28, Rr() + D()), r = Math.max(Rr(), 0.6 * h), jc = Math.round((NY - 1) / 2), rm = (r + R) / 2, den = er > 1 ? Math.log(rm / r) / er + Math.log(R / rm) : Math.log(R / r);
      for (let i = 0; i < NX; i++) { const x = xi(i); if (x < 0 || x > R + 2) continue; fdm.push([x, Math.hypot(Ex[jc * NX + i], Ey[jc * NX + i])]); an.push([x, x < r || x > R ? NaN : u / (x * den) / (x < rm && er > 1 ? er : 1)]); } }
    else if (t === "tip") { const i = Math.round((NX - 1) / 2), yc = -26 + deff + Rr(); for (let j = 0; j < NY; j++) { const y = yj(j); if (y > yc + 2) continue; fdm.push([y, Math.hypot(Ex[j * NX + i], Ey[j * NX + i])]); } an.push([-26, u / deff], [yc - Rr(), u / deff]); }
    return { fdm, an };
  }
  function anMax() { const t = task(), u = U(), er = +X.p.eps; if (t === "plate") return u / (deff / 2 + deff / 2 / er); if (t === "coax") { const R = Math.min(28, Rr() + D()), r = Math.max(Rr(), 0.6 * h), rm = (r + R) / 2; return er > 1 ? u / (r * er * (Math.log(rm / r) / er + Math.log(R / rm))) : u / (r * Math.log(R / r)); } if (t === "tip") { const r = Math.max(Rr(), 0.6 * h); return 2 * u / (r * Math.log(4 * deff / r)); } return NaN; }
  function setChart() {
    const t = task();
    if (t === "wires") { const p = [], p1 = [], p2 = [], W2 = wires(); for (let x = -44; x <= 44; x += 0.5) { p.push([x, Bat(x, 0)[1] * 1e3]); const one = (w) => { const dx = (x - w[0]) * 1e-3, r = w[3] * 1e-3; return (Math.abs(dx) < r ? MU0 * w[2] * dx / (TAU * r * r) : MU0 * w[2] / (TAU * dx)) * 1e3; }; p1.push([x, one(W2[0])]); p2.push([x, one(W2[1])]); }
      X.chartCfg({ x: "x, мм (y = 0)", y: "B_y, мТл", type: "line", series: [{ n: "B_y = B₁ + B₂", c: "#dc2626" }, { n: "B₁", c: "#93c5fd" }, { n: "B₂", c: "#fcd34d" }], lines: [{ y: 0, c: "#94a3b8" }], xr: [-45, 45] }); X.plotSet(0, p); X.plotSet(1, p1); X.plotSet(2, p2); return; }
    if (t === "mcirc") { const gs = [0, 0.5, 1, 2], cur = []; X.chartCfg({ x: "N·I, А", y: "B, Тл", type: "line", series: gs.map((g, i) => ({ n: `δ = ${g} мм`, c: ["#0f172a", "#2563eb", "#16a34a", "#f59e0b"][i] })).concat([{ n: "Одоо", c: "#dc2626" }]), xr: [0, 10000], yr: [0, 2] });
      gs.forEach((g, i) => { const p = []; for (let F = 0; F <= 10000; F += 250) p.push([F, mcOp(F / NT, g * 1e-3).B]); X.plotSet(i, p); }); for (let F = 0; F <= 10000; F += 250) cur.push([F, mcOp(F / NT).B]); X.plotSet(4, cur.concat([[NT * +X.p.I, mcOp().B]])); return; }
    if (gmode === 1) { X.chartCfg({ x: "Давталт", y: "max|Δφ|/U", type: "line", logy: true, series: [{ n: `ω = ${X.p.omega}`, c: "#7c3aed" }], lines: [{ y: 2e-6, n: "шалгуур", c: "#16a34a" }] }); const st = Math.max(1, Math.ceil(hist.length / 400)); X.plotSet(0, hist.filter((_, i) => i % st === 0)); return; }
    const pr = profile(); X.chartCfg({ x: t === "coax" ? "ρ, мм" : "y, мм", y: "|E|, кВ/мм", type: "line", series: [{ n: "FDM", c: "#2563eb" }, { n: t === "tip" ? "U/d (жигд)" : "Аналитик", c: "#dc2626" }], lines: [{ y: 3, n: "агаар ≈ 3 кВ/мм", c: "#f59e0b" }] });
    X.plotSet(0, pr.fdm); X.plotSet(1, pr.an.filter((p) => Number.isFinite(p[1])));
  }
  function drawInfo() { info.set((c, W, H) => {
    const t = task(); c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const L = [];
    if (t === "mcirc") { const o = mcOp(); L.push(["Соронзон хэлхээ (Хопкинсон)", "#fde047"], [`Φ = ${eng(o.Phi, "Вб")}  B = ${nf(o.B, 3)} Тл  B_δ = ${nf(o.Bg, 3)} Тл`], [`R_fe = ${eng(o.Rfe, "А/Вб")}  R_δ = ${eng(o.Rg, "А/Вб")} (${nf(o.Rg / (o.Rg + o.Rfe) * 100, 0)} %)`], [`L = N²/R_m = ${eng(o.L, "Гн")}  W = ${eng(o.W, "Ж")}  F = ${nf(o.Fp, 0)} Н`]); }
    else if (t === "wires") { const s = D() * 1e-3, Fl = MU0 * +X.p.I * dir * +X.p.I / (TAU * s); L.push(["Био–Савар: B = μ₀I/(2πρ)", "#fde047"], [`I₁ = ${X.p.I} А, I₂ = ${nf(dir * +X.p.I, 0)} А, d = ${D()} мм`], [`F′ = μ₀I₁I₂/(2πd) = ${eng(Math.abs(Fl), "Н/м")} — ${Fl > 0 ? "татна (нэг чиглэл)" : Fl < 0 ? "түлхэнэ (эсрэг)" : "0"}`], [`B (гадаргуу) = ${nf(MU0 * +X.p.I / (TAU * Math.max(0.3, Rr()) * 1e-3) * 1e3, 2)} мТл`]); }
    else { const an = anMax(), beta = emax.v / (U() / deff), wo = 2 / (1 + Math.sin(Math.PI / (NX - 1)));
      L.push([`Лаплас ∇·(ε∇φ) = 0 · FDM ${NX}×${NY}, h = ${nf(h, 3)} мм`, "#fde047"], [`SOR ω = ${X.p.omega} (ω_opt ≈ ${nf(wo, 3)}) · давталт ${it}${done ? " ✓ нийлсэн" : "…"}`], [`E_max FDM = ${nf(emax.v, 3)} кВ/мм · аналитик ${nf(an, 3)} кВ/мм`], [`Төвлөрлийн коэф. β = E_max/(U/d) = ${nf(beta, 2)}`, emax.v > 3 ? "#f87171" : "#e2e8f0"]); }
    L.forEach(([s, col], i) => fitTxt(c, s, 22, 40 + i * 64, W - 40, i ? 30 : 32, i ? 700 : 800, col || "#e2e8f0"));
  }); }
  function doProbe() {
    const t = task(); if (t === "mcirc") { const o = mcOp(), Bm = o.Bg * (1 + Rf.g() * 0.01); X.row(["Соронзон хэлхээ", `δ = ${D()} мм`, `NI = ${nf(o.F, 0)} А`, "—", nf(Bm * 1e3, 1) + " мТл", nf(o.Bg * 1e3, 1) + " мТл", nf((Bm - o.Bg) / o.Bg * 100, 2)]); X.step(6); return; }
    probeK++; const n = 6, f = (probeK % n + 0.5) / n; let x = 0, y = 0;
    if (t === "plate") y = -deff / 2 + f * deff; else if (t === "coax") { const R = Math.min(28, Rr() + D()); x = Rr() + f * (R - Rr()); } else if (t === "tip") y = -26 + f * deff; else { x = -40 + f * 80; y = 8; }
    probe = { x, y }; const i = clamp(Math.round((x + DW / 2) / h), 0, NX - 1), j = clamp(Math.round((y + DH / 2) / h), 0, NY - 1), k = j * NX + i, er = +X.p.eps, u = U();
    if (t === "wires") { const b = Bat(xi(i), yj(j)), m = Math.hypot(b[0], b[1]) * 1e3 * (1 + Rf.g() * 0.01); X.row(["Холлын датчик", nf(xi(i), 1), nf(yj(j), 1), "—", nf(m, 3) + " мТл", nf(Math.hypot(b[0], b[1]) * 1e3, 3) + " мТл", nf((m / (Math.hypot(b[0], b[1]) * 1e3) - 1) * 100, 2)]); X.step(5); dirty = true; return; }
    if (!done) { X.note("Тооцоолол нийлээгүй байна — SOR дуусахыг хүлээ", true); }
    const pf = phi[k], y0 = yj(j), x0 = xi(i);
    let pa = NaN; if (t === "plate") { const Ea = u / (deff / 2 + deff / 2 / er); pa = y0 >= 0 ? u - Ea * (deff / 2 - y0) : Ea / er * (y0 + deff / 2); } else if (t === "coax") { const R = Math.min(28, Rr() + D()), r = Math.max(Rr(), 0.6 * h), rho = Math.hypot(x0, y0); pa = er > 1 ? NaN : u * Math.log(R / rho) / Math.log(R / r); }
    X.row([{ plate: "Хавтгай", coax: "Коаксиал", tip: "Үзүүр–хавтгай" }[t], nf(x0, 1), nf(y0, 1), "датчик", nf(pf, 3) + " кВ", Number.isFinite(pa) ? nf(pa, 3) + " кВ" : "—", Number.isFinite(pa) && Math.abs(pa) > 1e-6 ? nf((pf - pa) / pa * 100, 2) : "—"]); X.step(3); dirty = true;
  }
  const I = {
    title: "Цахилгаан ба соронзон орон: Лапласын тэгшитгэлийг FDM (Гаусс–Зейдель/SOR)-аар шийдэх, эквипотенциал, хүчний шугам, орны төвлөрөл; Био–Савар; соронзон хэлхээ",
    goal: "Электродын системийн (хавтгай, коаксиал, үзүүр–хавтгай) <b>потенциалын тархалтыг</b> 2D Лапласын тэгшитгэлийг <b>хязгаарлагдмал ялгаварын арга (FDM)</b> ба <b>SOR</b> давталтаар шийдэж олох, <b>эквипотенциал, хүчний шугам, хүчдэлийн эрчим E</b>-ийг байгуулах, ω-ийн нийлэлтэд үзүүлэх нөлөөг судлах; аналитик шийдтэй харьцуулж <b>орны төвлөрөл (β)</b>, диэлектрик давхаргын нөлөө, цохилтын аюулыг үнэлэх; зэрэгцээ гүйдэлтэй дамжуулагчдын <b>соронзон орон (Био–Савар)</b> ба <b>харилцан хүч</b>, <b>соронзон хэлхээ</b>-ний MMF, магнит эсэргүүцэл, агаарын завсрын нөлөөг тооцох.",
    kit: ["Электролит сав (хээрийн загварчлал), хувьсах хүчдэлийн эх үүсвэр", "Электродын иж бүрдэл: хавтгай, коаксиал, үзүүр", "Потенциалын датчик + XY координат, вольтметр", "Диэлектрик давхарга (ε_r)", "Зэрэгцээ хоёр дамжуулагч, гүйдлийн эх үүсвэр 0–20 А, Холлын датчик (тесламетр)", "Соронзон хэлхээний стенд (C хэлбэрийн гол, N = 500, тохируулгат завсар)", "Компьютер: FDM/SOR шийдэгч"],
    theory: "<p><b>Электростатик:</b> ∇·(ε∇φ) = 0 (ε тогтмол бол ∇²φ = 0), E = −∇φ. FDM-ийн таван цэгийн схем: φ<sub>P</sub> = (Σ a<sub>n</sub>φ<sub>n</sub>)/Σ a<sub>n</sub>, a<sub>n</sub> = 2ε<sub>P</sub>ε<sub>n</sub>/(ε<sub>P</sub> + ε<sub>n</sub>). <b>Гаусс–Зейдель</b> шинэ утгыг тэр дор нь хэрэглэнэ; <b>SOR</b>: φ ← φ + ω(φ<sub>GS</sub> − φ), 1 &lt; ω &lt; 2, оновчтой ω<sub>opt</sub> ≈ 2/(1 + sin(π/N)) — давталтын тоо ~N² → ~N болж буурна. Хилийн нөхцөл: электрод — Дирихле (φ = U, 0), гадна хил — Нейман (∂φ/∂n = 0).</p>" +
      "<p><b>Аналитик:</b> хавтгай E = U/d; хоёр давхаргатай E<sub>1</sub>ε<sub>1</sub> = E<sub>2</sub>ε<sub>2</sub> (D<sub>n</sub> тасралтгүй) → бага ε-тэй (агаар) давхарга илүү ачаалагдана. Коаксиал: E(ρ) = U/(ρ·ln(R/r)), E<sub>max</sub> = U/(r·ln(R/r)) нь r = R/e үед хамгийн бага. Үзүүр–хавтгай (гиперболоид, Мэйсон): E<sub>max</sub> ≈ 2U/(r·ln(4d/r)); <b>төвлөрлийн коэффициент</b> β = E<sub>max</sub>/(U/d). Агаарын цахилгаан бат бэх ≈ 3 кВ/мм (жигд орон) — үзүүр дээр титмийн разряд эхэлнэ.</p>" +
      "<p><b>Соронзон:</b> Био–Савар — хязгааргүй урт дамжуулагч B = μ₀I/(2πρ), дотор B = μ₀Iρ/(2πr²); 2D-д хүчний шугам нь A<sub>z</sub> = const. Хоёр дамжуулагчийн уртын нэгжид ногдох хүч F′ = μ₀I₁I₂/(2πd) — нэг чиглэлтэй бол татна.</p>" +
      "<p><b>Соронзон хэлхээ</b> (Хопкинсон): F = N·I = Φ·(R<sub>fe</sub> + R<sub>δ</sub>), R = l/(μ₀μ<sub>r</sub>A); B–H шугаман бус (ханалт). Агаарын завсар (μ<sub>r</sub> = 1) MMF-ийн ихэнхийг авна: R<sub>δ</sub> ≫ R<sub>fe</sub>; захын урсгал A<sub>δ</sub> ≈ (a + δ)². L = N²/R<sub>m</sub>, энерги W = ½LI², туйлын татах хүч F = B<sub>δ</sub>²A/(2μ₀).</p>",
    safety: "Электролит саванд зөвхөн бага (≤ 30 В) хувьсах хүчдэл хэрэглэнэ (тогтмол гүйдэлд электролиз, туйлшрал); өндөр хүчдэлийн загварыг зөвхөн тооцоогоор; их гүйдэлтэй дамжуулагч халж, хоорондын хүч их — бэхэлгээг шалгана; соронзон хэлхээний ороомгийг гэнэт тасалбал L·di/dt хэт хүчдэл.",
    steps: ["Электродын системийг сонгож хүчдэл, геометрийг тохируулна", "SOR-оор шийдэж нийлэлтийг (давталт, үлдэгдэл) ω-оос хамааруулан бүртгэнэ", "Эквипотенциал, хүчний шугам, |E|-ийн газрын зургийг шинжилнэ", "Датчикаар потенциалыг хэмжиж аналитик шийдтэй харьцуулна", "E_max ба төвлөрлийн коэффициентийг тодорхойлж цохилтын аюулыг үнэлнэ", "Зэрэгцээ дамжуулагчдын B(x), харилцан хүчийг тооцно", "Соронзон хэлхээний B(NI), агаарын завсрын нөлөөг судална"],
    params: [
      { k: "task", n: "Даалгавар", opts: [["plate", "Хавтгай конденсатор (+ диэлектрик давхарга)"], ["coax", "Коаксиал (цилиндр) электрод"], ["tip", "Үзүүр–хавтгай (орны төвлөрөл)"], ["wires", "Зэрэгцээ гүйдэлтэй дамжуулагч (Био–Савар)"], ["mcirc", "Соронзон хэлхээ (агаарын завсар)"]], v: "plate" },
      { k: "U", n: "Хүчдэл U", u: "кВ", min: 0.5, max: 30, step: 0.5, v: 10 },
      { k: "d", n: "Завсар d (электрод / дамжуулагч / агаарын)", u: "мм", min: 0.5, max: 30, step: 0.5, v: 10 },
      { k: "r", n: "Радиус r (дотор судал / үзүүр / утас)", u: "мм", min: 0.5, max: 15, step: 0.5, v: 3 },
      { k: "eps", n: "Диэлектрикийн ε_r", u: "", min: 1, max: 10, step: 0.5, v: 1 },
      { k: "omega", n: "SOR коэффициент ω", u: "", min: 1, max: 1.98, step: 0.01, v: 1.9 },
      { k: "res", n: "Торын нягт", opts: [["49", "49 × 33 (бүдүүн)"], ["97", "97 × 65"], ["145", "145 × 97 (нарийн)"]], v: "97" },
      { k: "I", n: "Гүйдэл I (дамжуулагч / ороомог)", u: "А", min: 0, max: 20, step: 0.5, v: 10 },
    ],
    actions: [{ k: "solve", n: "Дахин шийдэх (SOR)", icon: "play", pri: true }, { k: "probe", n: "Датчикаар хэмжих", icon: "search" }, { k: "view", n: "Харагдац φ / |E|", icon: "eye" }, { k: "graph", n: "График: E(x) / нийлэлт", icon: "chart" }, { k: "dir", n: "I₂ чиглэл солих", icon: "swap" }, { k: "rec", n: "Үр дүн бүртгэх", icon: "rec" }],
    chart: { x: "y, мм", y: "|E|, кВ/мм", type: "line", series: [{ n: "FDM", c: "#2563eb" }] },
    cols: ["Даалгавар", "ω / x, мм", "Тор / y, мм", "Давталт", "FDM", "Аналитик", "δ, %"],
    view: { pos: [0.4, 8.4, 12.6], target: [0.2, 0.9, -0.4] },
    reset() { gmode = 0; view = 0; dir = 1; X.result(null); X.plotClear(); build(); place(); key = ""; },
    onParam(k, v) {
      if (k === "omega" || k === "I") { if (k === "omega") { it = 0; hist = []; done = magn(); res = 1; X.note(`ω = ${v}: SOR-ийг тэгээс дахин эхлүүлэв`); phi.fill(0); for (let q = 0; q < N; q++) if (fix[q] === 1) phi[q] = U(); } if (k === "I" && task() === "wires") magField(); key = ""; dirty = true; return; }
      if (k === "task") { X.note({ plate: "Хавтгай: E = U/d; ε_r-тэй давхаргад E хуваарилалт", coax: "Коаксиал: E_max = U/(r·ln(R/r)), R = r + d", tip: "Үзүүр: орны төвлөрөл β ≫ 1", wires: "Био–Савар: d — дамжуулагчийн хоорондын зай", mcirc: "d — агаарын завсар, I — ороомгийн гүйдэл" }[v]); gmode = 0; if (v === "mcirc") { X.setParam("I", 2); X.setParam("d", 1); } }
      build(); place(); key = "";
    },
    onAction(k) {
      if (k === "solve") { build(); place(); X.note("FDM торыг шинээр байгуулж SOR-ийг эхлүүлэв"); X.step(1); }
      else if (k === "probe") doProbe();
      else if (k === "view") { view = 1 - view; dirty = true; X.step(2); }
      else if (k === "graph") { if (magn()) { X.note("Нийлэлтийн график — электростатик даалгаварт", true); return; } gmode = 1 - gmode; key = ""; }
      else if (k === "dir") { dir = -dir; if (task() === "wires") { magField(); place(); key = ""; dirty = true; X.note(dir > 0 ? "Гүйдэл нэг чиглэлд — татна" : "Эсрэг чиглэлд — түлхэнэ, хооронд B нэмэгдэнэ"); X.step(5); } else X.note("Чиглэл — зөвхөн «Зэрэгцээ дамжуулагч»-д", true); }
      else if (k === "rec") { const t = task();
        if (t === "wires") { const s = D() * 1e-3, Fl = MU0 * +X.p.I * dir * +X.p.I / (TAU * s); X.row(["Зэрэгцээ дамж.", `I = ${X.p.I} А`, `d = ${D()} мм`, "—", eng(Math.abs(Fl), "Н/м"), eng(Math.abs(Fl), "Н/м"), Fl > 0 ? "татах" : "түлхэх"]); X.result(`F′ = μ₀·I₁·I₂/(2π·d) = 4π·10⁻⁷·${X.p.I}·${nf(dir * +X.p.I, 1)}/(2π·${nf(s, 4)}) = <b>${eng(Math.abs(Fl), "Н/м")}</b> (${Fl > 0 ? "татна" : "түлхэнэ"}). B хоёр дамжуулагчийн дунд ${dir > 0 ? "харилцан хасагдана (0)" : "нэмэгдэнэ"}.`); X.step(5); return; }
        if (t === "mcirc") { const o = mcOp(), o0 = mcOp(+X.p.I, 0); X.row(["Соронзон хэлхээ", `NI = ${nf(o.F, 0)} А`, `δ = ${D()} мм`, "—", `B = ${nf(o.B, 3)} Тл`, `L = ${eng(o.L, "Гн")}`, nf(o.Rg / (o.Rg + o.Rfe) * 100, 0) + " % R_δ"]); X.result(`δ = ${D()} мм: B = ${nf(o.B, 3)} Тл (завсаргүй бол ${nf(o0.B, 3)} Тл — ханалт), R_δ/R_m = ${nf(o.Rg / (o.Rg + o.Rfe) * 100, 0)} % — <b>MMF-ийн ихэнх агаарын завсарт</b>; L = ${eng(o.L, "Гн")} (завсаргүй ${eng(o0.L, "Гн")}). Завсар L-ийг шугаманжуулж, ханалтаас хамгаална (дроссель, трансформаторын гол).`); X.step(6); return; }
        if (!done) { X.note("SOR нийлээгүй — хүлээнэ үү", true); return; }
        const an = anMax(); X.row([{ plate: "Хавтгай", coax: "Коаксиал", tip: "Үзүүр" }[t], `ω = ${X.p.omega}`, `${NX}×${NY}`, String(it), nf(emax.v, 3) + " кВ/мм", nf(an, 3) + " кВ/мм", nf((emax.v - an) / an * 100, 1)]);
        X.result(`${NX}×${NY} торд SOR (ω = ${X.p.omega}) <b>${it} давталтаар</b> нийлэв. E_max (FDM) = ${nf(emax.v, 3)}, аналитик ${nf(an, 3)} кВ/мм (${nf((emax.v - an) / an * 100, 1)} %) — ${t === "tip" ? "үзүүрийн муруйлт торын алхмаас бага бол FDM E_max-ийг дутуу үнэлнэ (торыг нягтруул)" : "торын алдаа O(h²)"}. β = ${nf(emax.v / (U() / deff), 2)}${emax.v > 3 ? "; <b>E_max > 3 кВ/мм — агаарт титмийн разряд/цохилт эхэлнэ</b>" : ""}.`); X.step(4); }
    },
    tick(dt) {
      const t = task();
      if (!done && !magn()) { const w = +X.p.omega, budget = Math.max(1, Math.floor(260000 / N)); for (let s = 0; s < budget && !done; s++) { res = sweep(w); it++; if (it % 2 === 0 || res < 2e-6) hist.push([it, Math.max(res, 1e-12)]); if (res < 2e-6 || it >= 8000) { done = true; gradE(); fieldLines(); dirty = true; key = ""; X.note(res < 2e-6 ? `SOR нийлэв: ${it} давталт (ω = ${w})` : `8000 давталтад нийлсэнгүй (ω = ${w}) — ω-г 1.9 орчим болго`, res >= 2e-6); X.step(1); } } if (!done && (ovT += dt) > 0.4) { ovT = 0; gradE(); dirty = true; if (gmode === 1) key = ""; } }
      const k2 = [t, X.p.U, X.p.d, X.p.r, X.p.eps, X.p.res, X.p.I, gmode, dir, done].join("|"); if (k2 !== key) { key = k2; setChart(); dirty = true; }
      if (dirty) { dirty = false; drawMap(); drawInfo(); setL(lbl, t === "mcirc" ? `B = ${nf(mcOp().B, 3)} Тл` : t === "wires" ? `F′ = ${eng(Math.abs(MU0 * +X.p.I * +X.p.I / (TAU * D() * 1e-3)), "Н/м")}` : done ? `E_max = ${nf(emax.v, 2)} кВ/мм` : `SOR ${it}…`); }
      // 3D: датчик, титэм, компас, урсгал
      if (probe) { const p = P3(probe.x, probe.y); probeG.position.x += (p[0] - probeG.position.x) * Math.min(1, dt * 4); probeG.position.z += (p[1] - probeG.position.z) * Math.min(1, dt * 4); probeG.position.y = 0.25; } else probeG.position.set(CX + 3.2, 0.25, CZ + 2.0);
      const corona = !magn() && done && emax.v > 3; glow.material.opacity = corona ? 0.35 + 0.3 * Math.random() : 0; if (corona) { const p = P3(xi(emax.i), yj(emax.j)); glow.position.set(p[0], 0.4, p[1]); }
      if (t === "wires" && (I._ct = (I._ct || 0) + dt) > 0.2) { I._ct = 0; for (const q of comp) { const b = Bat(q.x, q.y); q.g.rotation.y = Math.atan2(-b[0], b[1]); } }
      if (t === "mcirc") { const o = mcOp(); fluxP.set(o.Phi > 1e-7, clamp(o.B * 0.5, 0.05, 1.2)); fluxP.tick(dt); }
    },
    read() {
      const t = task();
      if (t === "mcirc") { const o = mcOp(); return [["N·I (MMF)", nf(o.F, 0), "А"], ["B (гол) / B_δ", `${nf(o.B, 3)} / ${nf(o.Bg, 3)}`, "Тл"], ["H_fe / μ_r", `${nf(o.H, 0)} А/м / ${nf(o.mur, 0)}`], ["Φ", eng(o.Phi, "Вб")], ["R_fe / R_δ", `${eng(o.Rfe, "А/Вб")} / ${eng(o.Rg, "А/Вб")}`], ["MMF: H·l_fe / H_δ·δ", `${nf(o.Ffe, 0)} / ${nf(o.Fg, 0)}`, "А"], ["L = NΦ/I", eng(o.L, "Гн")], ["W = ½LI²", eng(o.W, "Ж")], ["Туйлын хүч", nf(o.Fp, 1), "Н"]]; }
      if (t === "wires") { const s = D() * 1e-3, Fl = MU0 * +X.p.I * dir * +X.p.I / (TAU * s), b0 = Bat(0, 0); return [["I₁ / I₂", `${X.p.I} / ${nf(dir * +X.p.I, 1)}`, "А"], ["d / r", `${D()} / ${Rr()}`, "мм"], ["B (голд, x = 0)", nf(Math.hypot(b0[0], b0[1]) * 1e3, 3), "мТл"], ["B (гадаргуу)", nf(MU0 * +X.p.I / (TAU * Math.max(0.3, Rr()) * 1e-3) * 1e3, 2), "мТл"], ["F′ = μ₀I₁I₂/(2πd)", eng(Math.abs(Fl), "Н/м")], ["Хүчний чиглэл", Fl > 0 ? "татна" : "түлхэнэ"]]; }
      const an = anMax(), wo = 2 / (1 + Math.sin(Math.PI / (NX - 1)));
      return [["Тор / алхам h", `${NX}×${NY} / ${nf(h, 3)} мм`], ["ω / ω_opt", `${X.p.omega} / ${nf(wo, 3)}`], ["Давталт / үлдэгдэл", `${it} / ${res.toExponential(2)}`], ["Төлөв", done ? "нийлсэн" : "тооцоолж байна…"], ["E_max (FDM)", nf(emax.v, 3), "кВ/мм"], ["E_max (аналитик)", nf(an, 3), "кВ/мм"], ["U/d (жигд)", nf(U() / deff, 3), "кВ/мм"], ["β = E_max/(U/d)", nf(emax.v / (U() / deff), 2)], ["Агаарын бат бэх", emax.v > 3 ? "ХЭТЭРСЭН (титэм)" : "хангалттай"], ["Датчик φ", probe ? nf(phi[clamp(Math.round((probe.y + DH / 2) / h), 0, NY - 1) * NX + clamp(Math.round((probe.x + DW / 2) / h), 0, NX - 1)], 3) + " кВ" : "—"]];
    },
    busy: () => !done,
    snap: () => ({ gmode, view, dir, probeK }),
    load(s) { if (!s) return; gmode = +s.gmode || 0; view = +s.view || 0; dir = s.dir === -1 ? -1 : 1; build(); place(); key = ""; },
  };
  shadow(G.mcirc);
  return I;
};

L.sim("emach", (X, mode, sub) => (ME[mode] || ME.syn)(X, sub));
})();
