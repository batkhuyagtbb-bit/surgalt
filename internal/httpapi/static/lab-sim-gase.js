/* surgalt.mn — лабораторийн хөдөлгүүр «gase»: хийн инженерчлэл (их сургуулийн бакалавр/магистрын түвшин).
   gc    — байгалийн хийн хроматограф (GC-TCD, Porapak Q + 13X): хариу коэффициент, нормчилол, ISO 6976 илчлэг, d, Z, Воббе, метаны тоо
   z     — PVT үүр: шатлан шахаж Z = PV/nRT, газометрээр n, Саттон / Вихерт–Азиз / Дранчук–Абу-Кассем, ρ, Bg, cg, μ (LGE), Ж–Т хөргөлт
   pipe  — магистраль хийн хоолой: ерөнхий урсгалын тэгшитгэл (Коулбрук, Веймут, Панхэндл A), даралтын парабол профайл, компрессорын станц, line pack
   reg   — ГРС/ГРП: тохируулагч (EN 334, критик/критик бус), droop, lock-up, ПЗК/ПСК, Ж–Т ба урьдчилан халаалт, диафрагм (ISO 5167, RHG), үнэржүүлэлт
   comp  — компрессор: поршентын p–V индикаторын диаграмм (тахир голын өнцгөөр), олон шатлал + завсрын хөргөлт, төвөөс зугтахын зураглал, помпаж
   leak  — алдагдал: критик/критик бус урсгал, өрөөний хоёр бүсийн загвар, Гауссын тархалт (Паскуилл–Бриггс), %LEL мэдрэгч, bump test, хайлт
   dehy  — хатаалт: Букачекийн усны агууламж, гидратын муруй (Катц), Хаммершмидтийн ингибитор, TEG контактор (Кремсер), ребойлер
   scada — хоолойн SCADA: 16 зангилааны шилжилтийн загвар, line pack, эзлэхүүний баланс, даралтын сөрөг долгион, ESD хаалт, дохиолол
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тавцангийн гадаргуу y = 0. Хэмжилтийн шуугиан — тогтмол үртэй (seed) генератор.
   Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RG = 8.314462, PN = 101.325, TN15 = 288.15, TN0 = 273.15;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return t === "—" ? t : (v < 0 && +t !== 0 ? "−" : "") + t; };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const at = (m, x, y, z) => (m.position.set(x, y, z), m);
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s3 = T ? new T.Vector3() : null, _p3 = T ? new T.Vector3() : null, _c = T ? new T.Color() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 14 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const ramp = (stops, v) => { if (v <= stops[0][0]) return stops[0][1]; for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops[stops.length - 1][1]; };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// bisect(f, a, b) — f(a)·f(b) ≤ 0 үед язгуур
function bisect(f, a, b, n = 60) { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + b) / 2, fm = f(m); if ((fm <= 0) === (fa <= 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logy, xl, yl, lines, fs, dark}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.4, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fy = o.logy ? lg : (v) => v, dk = !!o.dark;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || (dk ? "#0b1324" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1e293b" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5), yt = o.yt || (o.logy ? [0.01, 0.1, 1, 10, 100, 1000, 1e4].filter((v) => v >= ya * 0.999 && v <= yb * 1.001) : ticks(ya, yb, o.ny || 4));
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
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { pen = false; continue; } const X1 = sx(p[0]), Y1 = sy(p[1]); if (pen) c.lineTo(X1, Y1); else { c.moveTo(X1, Y1); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: dk ? "#0b1324" : "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}

/* ---------- 3D туслах: хоолой, манометр, баллон, хавхлага ---------- */
// хоолойн шулуун хэсэг (нэгж цилиндр + seg)
function pipe(X, a, b, r, c, o) { const m = rod(X, r, c, Object.assign({ m: 0.55, r: 0.4, seg: 16 }, o || {})); seg(m, ...a, ...b); X.g.add(m); return m; }
// олон цэгээр дамжих хоолой (булангуудад бөмбөрцөг холбоос)
function pipeRun(X, pts, r, c, o = {}) {
  const g = new T.Group(), mt = typeof c === "string" ? X.mat(c, { m: o.m ?? 0.55, r: o.r ?? 0.4 }) : c;
  for (let i = 1; i < pts.length; i++) { const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, o.seg || 16).translate(0, 0.5, 0), mt); seg(m, ...pts[i - 1], ...pts[i]); g.add(m); }
  for (let i = 1; i < pts.length - 1; i++) { const s = new T.Mesh(new T.SphereGeometry(r * 1.02, 14, 10), mt); s.position.set(...pts[i]); g.add(s); }
  X.g.add(g); return g;
}
// фланц (хоолойн тэнхлэг дагуу): a цэг, тэнхлэгийн чиглэл dir ("x"|"y"|"z")
function flange(X, p, r, dir = "x", c = "#8b95a1") {
  const f = X.cyl(r, r, r * 0.35, c, { m: 0.6, r: 0.35, seg: 20 }); f.geometry.translate(0, -r * 0.175, 0);
  if (dir === "x") f.rotation.z = Math.PI / 2; else if (dir === "z") f.rotation.x = Math.PI / 2;
  f.position.set(...p); X.g.add(f); return f;
}
// манометр: {g, set(v)} — нүүр +z тийш; o: {r, max, min, unit, name, red (улаан бүсийн эхлэл), dec}
function gauge(X, o = {}) {
  const r = o.r || 0.3, g = new T.Group(), mn = o.min ?? 0, mx = o.max ?? 10;
  const body = X.cyl(r, r, 0.12, o.body || "#2b3138", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, r * 0.07, 8, 36), X.mat("#c3c9d1", { m: 0.85, r: 0.25 })); bez.position.z = 0.06; g.add(bez);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const a0 = -0.75 * Math.PI, a1 = 0.75 * Math.PI, ang = (v) => a0 + (clamp(v, mn, mx) - mn) / (mx - mn) * (a1 - a0);
  if (o.red != null) { c.strokeStyle = "#dc2626"; c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 100, ang(o.red) - Math.PI / 2, a1 - Math.PI / 2); c.stroke(); }
  if (o.green) { c.strokeStyle = "#16a34a"; c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 100, ang(o.green[0]) - Math.PI / 2, ang(o.green[1]) - Math.PI / 2); c.stroke(); }
  const tk = ticks(mn, mx, 5), st = tk.length > 1 ? tk[1] - tk[0] : (mx - mn) / 5;
  c.strokeStyle = "#111827"; c.fillStyle = "#111827"; c.font = F(24, 800); c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = mn; v <= mx + st * 0.01; v += st / 5) { const a = ang(v), maj = Math.abs((v - mn) / st - Math.round((v - mn) / st)) < 0.01; c.lineWidth = maj ? 3.5 : 1.5; c.beginPath(); c.moveTo(Math.sin(a) * 112, -Math.cos(a) * 112); c.lineTo(Math.sin(a) * (maj ? 92 : 102), -Math.cos(a) * (maj ? 92 : 102)); c.stroke();
    if (maj) c.fillText(String(+v.toFixed(o.dec ?? 2)), Math.sin(a) * 72, -Math.cos(a) * 72); }
  c.font = F(20, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "", 0, 46); if (o.name) { c.font = F(17, 700); c.fillText(o.name, 0, 72); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.061; g.add(face);
  const ng = new T.BoxGeometry(r * 0.06, r * 0.82, 0.006); ng.translate(0, r * 0.32, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  const hub = X.cyl(r * 0.08, r * 0.08, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.072; g.add(hub);
  const glass = new T.Mesh(new T.CircleGeometry(r * 0.95, 32), X.glass()); glass.position.z = 0.078; glass.renderOrder = 3; g.add(glass);
  let cur = mn;
  return { g, needle, set(v) { cur = fin(v, mn); needle.rotation.z = -ang(cur); }, get v() { return cur; } };
}
// хийн баллон (босоо, суурь y=0): {g, top, wheel}; o: {r, h, c, band, label, reg (тохируулагчтай)}
function bottle(X, o = {}) {
  const g = new T.Group(), r = o.r || 0.42, h = o.h || 4.0, cm = X.mat(o.c || "#64748b", { r: 0.38, m: 0.35 });
  const body = X.lathe([[0.001, 0], [r * 0.86, 0], [r, 0.1], [r, h - r * 0.8], [r * 0.86, h - r * 0.35], [r * 0.55, h - r * 0.08], [r * 0.3, h], [0.001, h]], cm, { seg: 32 }); g.add(body);
  if (o.band) { const b = X.cyl(r * 1.006, r * 1.006, 0.32, o.band, { r: 0.4, open: true, seg: 32 }); b.position.y = h - r - 0.5; g.add(b); }
  const ring = X.cyl(r * 0.36, r * 0.36, 0.16, "#9aa3ad", { m: 0.8, r: 0.3 }); ring.position.y = h - 0.02; g.add(ring);
  const vb = X.cyl(0.08, 0.09, 0.34, "#c9a44c", { m: 0.85, r: 0.3 }); vb.position.y = h + 0.12; g.add(vb);
  const wheel = new T.Mesh(new T.TorusGeometry(0.12, 0.022, 8, 20), X.mat("#1f2937", { r: 0.5 })); wheel.rotation.x = Math.PI / 2; wheel.position.y = h + 0.5; g.add(wheel);
  const sp = X.cyl(0.015, 0.015, 0.06, "#1f2937"); sp.position.y = h + 0.44; g.add(sp);
  if (o.label) { const t = X.text(o.label, { w: r * 1.5, size: 54, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, h * 0.55, r + 0.01); g.add(t); }
  let gauges = null, out = [0, h + 0.3, 0.3];
  if (o.reg) {
    const rg = X.box(0.28, 0.32, 0.36, "#c9a44c", { m: 0.85, r: 0.3 }); rg.position.set(0, h + 0.18, 0.26); g.add(rg);
    const kn = X.cyl(0.07, 0.07, 0.2, "#111827"); kn.rotation.x = Math.PI / 2; kn.position.set(0, h + 0.34, 0.5); g.add(kn);
    gauges = [-1, 1].map((s) => { const gg = gauge(X, { r: 0.13, max: s < 0 ? 250 : 10, unit: s < 0 ? "бар" : "бар" }); gg.g.position.set(s * 0.25, h + 0.42, 0.3); gg.g.rotation.y = s * 0.35; g.add(gg.g); gg.set(s < 0 ? 150 : 4); return gg; });
    out = [0, h + 0.18, 0.46];
  }
  return { g, h, r, wheel, gauges, out };
}
// бөмбөлөгт хавхлага (хоолой x тэнхлэгийн дагуу): {g, set(0..1)}
function ballValve(X, r = 0.12, c = "#1f6fb2") {
  const g = new T.Group(), body = X.sphere(r * 1.25, c, { m: 0.5, r: 0.35, seg: 20 }); g.add(body);
  const st = X.cyl(r * 0.22, r * 0.22, r * 1.2, "#9aa3ad", { m: 0.8 }); st.position.y = r * 0.9; g.add(st);
  const lever = new T.Group(); lever.position.y = r * 2.05; g.add(lever);
  const lv = X.box(r * 3.4, r * 0.22, r * 0.5, "#dc2626", { r: 0.5 }); lv.position.x = r * 1.5; lever.add(lv);
  return { g, lever, set(f) { lever.rotation.y = -(1 - clamp(f, 0, 1)) * Math.PI / 2; } };
}
// хийн урсгалын цэгүүд: polyline дагуу хөдөлгөөнт бөмбөлгүүд (InstancedMesh). set(speed (нэгж/с), colorFn(s∈[0,1]) → hex)
function flowDots(X, pts, n, rad, hex = "#60a5fa", o = {}) {
  const P = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < P.length; i++) Ls.push(Ls[i - 1] + P[i].distanceTo(P[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, im = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o.op ?? 0.85, toneMapped: false, depthWrite: false }), n);
  im.renderOrder = 4; X.g.add(im); const S = Array.from({ length: n }, (_, i) => i / n * tot);
  const at = (s, out) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < s) i++; const f = (s - Ls[i - 1]) / ((Ls[i] - Ls[i - 1]) || 1); return out.copy(P[i - 1]).lerp(P[i], clamp(f, 0, 1)); };
  for (let i = 0; i < n; i++) im.setColorAt(i, _c.set(X.col(hex)));
  let spd = 0, cf = null, vis = true, ccount = 0;
  const FD = { mesh: im, tot, set(v, fn) { spd = v; cf = fn || null; }, show(b) { vis = b; im.visible = b; },
    upd(dt) { if (!vis) return; for (let i = 0; i < n; i++) { S[i] = (S[i] + (typeof spd === "function" ? spd(S[i] / tot) : spd) * dt + tot) % tot; at(S[i], _p3); const sc = rad * (o.var ? 0.7 + 0.3 * Math.sin(i * 1.7) : 1); _m4.compose(_p3, _q.identity(), _s3.set(sc, sc, sc)); im.setMatrixAt(i, _m4); }
      im.instanceMatrix.needsUpdate = true;
      if (cf && (++ccount % 6 === 0)) { for (let i = 0; i < n; i++) im.setColorAt(i, _c.copy(X.col(cf(S[i] / tot)))); im.instanceColor.needsUpdate = true; } } };
  return FD;
}
// хөлтэй самбар (дэлгэц): {g, scr}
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
  const h = t.geometry.parameters.height, w = t.geometry.parameters.width, y0 = o.y ?? 0.25;
  const bk = X.box(w + 0.08, h + 0.08, 0.04, o.frame || "#475569"); bk.position.set(0, y0, -0.03); g.add(bk);
  t.position.set(0, y0 + (h + 0.08) / 2, 0.0); g.add(t);
  const st = X.box(0.06, y0, 0.06, "#64748b"); st.position.set(0, 0, -0.03); g.add(st);
  const ft = X.box(0.5, 0.03, 0.3, "#475569"); ft.position.set(0, 0, -0.03); g.add(ft);
  return g;
}
// мушгиа хоолой (хроматографын багана, ороомог): тэнхлэг y, суурь y0
function helix(X, R, h, turns, r, c, o = {}) {
  const pts = [], n = Math.max(40, turns * 28);
  for (let i = 0; i <= n; i++) { const a = i / n * turns * TAU; pts.push(new T.Vector3(Math.cos(a) * R, (o.y0 || 0) + h * i / n, Math.sin(a) * R)); }
  return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), n * 2, r, 8, false), typeof c === "string" ? X.mat(c, { m: o.m ?? 0.8, r: o.r ?? 0.3 }) : c);
}

/* ======================= хийн шинж чанарын сан ======================= */
// M — г/моль; Hs, Hi — ISO 6976 (15 °C/15 °C, 101.325 кПа), хамгийн тохиромжтой хий, МДж/м³; s — нийлбэрийн коэффициент (15 °C);
// Tc, K; Pc, МПа; rf — TCD-ийн харьцангуй молийн хариу (Dietz, He зөөгч); kR — 80 °C-ийн хадгалах коэффициент k′; hb — ΔH/R, K (вант-Гоффын)
const CMP = {
  N2: { n: "N₂", M: 28.0134, Hs: 0, Hi: 0, s: 0.0170, Tc: 126.2, Pc: 3.394, rf: 42, kR: 0.15, hb: 800, c: "#60a5fa" },
  CH4: { n: "CH₄", M: 16.043, Hs: 37.706, Hi: 33.948, s: 0.0447, Tc: 190.56, Pc: 4.599, rf: 35.7, kR: 0.35, hb: 1300, c: "#22c55e" },
  CO2: { n: "CO₂", M: 44.010, Hs: 0, Hi: 0, s: 0.0752, Tc: 304.13, Pc: 7.377, rf: 48, kR: 1.1, hb: 2200, c: "#a3a3a3" },
  C2: { n: "C₂H₆", M: 30.070, Hs: 66.07, Hi: 60.43, s: 0.0922, Tc: 305.32, Pc: 4.872, rf: 51.2, kR: 2.0, hb: 2600, c: "#f59e0b" },
  C3: { n: "C₃H₈", M: 44.097, Hs: 93.94, Hi: 86.42, s: 0.1338, Tc: 369.83, Pc: 4.248, rf: 64.5, kR: 4.0, hb: 3300, c: "#f97316" },
  iC4: { n: "i-C₄H₁₀", M: 58.123, Hs: 121.40, Hi: 112.01, s: 0.1789, Tc: 408.14, Pc: 3.648, rf: 82, kR: 6.8, hb: 3750, c: "#ef4444" },
  nC4: { n: "n-C₄H₁₀", M: 58.123, Hs: 121.79, Hi: 112.38, s: 0.1871, Tc: 425.12, Pc: 3.796, rf: 85, kR: 8.6, hb: 4000, c: "#dc2626" },
  C5: { n: "C₅", M: 72.150, Hs: 149.7, Hi: 138.4, s: 0.2345, Tc: 469.7, Pc: 3.370, rf: 105, kR: 15, hb: 4600, c: "#a855f7" },
  C6: { n: "C₆₊", M: 86.177, Hs: 177.6, Hi: 164.3, s: 0.2846, Tc: 507.6, Pc: 3.025, rf: 123, kR: 26, hb: 5200, c: "#7c3aed" },
};
const CK = Object.keys(CMP);
const MAIR = 28.9626, ZAIR = 0.99958;
// хольцын шинж (x — молийн хувь, нийлбэр ≈ 100): ISO 6976
function mixProps(x) {
  let S = 0; for (const k of CK) S += x[k] || 0; S = S || 100;
  let M = 0, Hs = 0, Hi = 0, ss = 0, Tpc = 0, Ppc = 0;
  for (const k of CK) { const f = (x[k] || 0) / S, c = CMP[k]; M += f * c.M; Hs += f * c.Hs; Hi += f * c.Hi; ss += f * c.s; Tpc += f * c.Tc; Ppc += f * c.Pc; }
  const Z = 1 - ss * ss, dId = M / MAIR, d = dId * ZAIR / Z, HsR = Hs / Z, HiR = Hi / Z, W = HsR / Math.sqrt(d), Wi = HiR / Math.sqrt(d);
  // метаны тоо: MON (Kubesh/GRI) → MN = 1.624·MON − 119.1
  const f = (k) => (x[k] || 0) / S;
  const MON = 137.78 * f("CH4") + 29.948 * f("C2") - 18.193 * f("C3") - 167.062 * (f("iC4") + f("nC4")) + 181.233 * f("CO2") + 26.994 * f("N2");
  const MN = clamp(1.624 * MON - 119.1, 0, 140);
  return { M, Hs: HsR, Hi: HiR, HsId: Hs, Z, d, dId, W, Wi, MN, gam: d, Tpc, Ppc, C5p: (x.C5 || 0) + (x.C6 || 0), inert: (x.N2 || 0) + (x.CO2 || 0) };
}
// Дранчук–Абу-Кассем (DAK): Z(ρr, Tr) ба Z(Ppr, Tpr) (Ньютон + хуваалт)
const DA = [0, 0.3265, -1.0700, -0.5339, 0.01569, -0.05165, 0.5475, -0.7361, 0.1844, 0.1056, 0.6134, 0.7210];
function dakRho(rr_, Tr) {
  const r2 = rr_ * rr_;
  return 1 + (DA[1] + DA[2] / Tr + DA[3] / Tr ** 3 + DA[4] / Tr ** 4 + DA[5] / Tr ** 5) * rr_ + (DA[6] + DA[7] / Tr + DA[8] / (Tr * Tr)) * r2
    - DA[9] * (DA[7] / Tr + DA[8] / (Tr * Tr)) * r2 * r2 * rr_ + DA[10] * (1 + DA[11] * r2) * (r2 / Tr ** 3) * Math.exp(-DA[11] * r2);
}
function dakZ(Ppr, Tr) {
  if (!(Ppr > 0)) return 1;
  const f = (r) => dakRho(r, Tr) - 0.27 * Ppr / (r * Tr);
  let a = 1e-6, b = 3.2; if (f(b) < 0) b = 5;
  const r = bisect(f, a, b, 70); return 0.27 * Ppr / (r * Tr);
}
// Папай: Z = 1 − 3.53·Ppr/10^(0.9813·Tpr) + 0.274·Ppr²/10^(0.8157·Tpr)
const papayZ = (Ppr, Tpr) => 1 - 3.53 * Ppr / 10 ** (0.9813 * Tpr) + 0.274 * Ppr * Ppr / 10 ** (0.8157 * Tpr);
// Саттон (γ → Tpc K, Ppc МПа)
function sutton(gam) { const TR = 169.2 + 349.5 * gam - 74.0 * gam * gam, PS = 756.8 - 131.0 * gam - 3.6 * gam * gam; return { Tpc: TR / 1.8, Ppc: PS * 0.00689476 }; }
// Вихерт–Азиз засвар (A = yCO₂ + yH₂S, B = yH₂S; моль хувь бус — хувь хэмжээ)
function wichertAziz(Tpc, Ppc, A, B = 0) { const eps = (120 * (A ** 0.9 - A ** 1.6) + 15 * (Math.sqrt(B) - B ** 4)) / 1.8, Tp = Tpc - eps; return { Tpc: Tp, Ppc: Ppc * Tp / (Tpc + B * (1 - B) * eps), eps }; }
// Ли–Гонзалес–Икин зуурамтгай чанар: T K, ρ кг/м³, M → мПа·с
function lgeVisc(Tk, rho, M) { const TR = Tk * 1.8, K = (9.4 + 0.02 * M) * TR ** 1.5 / (209 + 19 * M + TR), Xv = 3.5 + 986 / TR + 0.01 * M, Y = 2.4 - 0.2 * Xv; return 1e-4 * K * Math.exp(Xv * (rho / 1000) ** Y); }
// усны ханасан уурын даралт (Бак, кПа), T °C
const psatW = (t) => t >= 0 ? 0.61121 * Math.exp((18.678 - t / 234.5) * (t / (257.14 + t))) : 0.61115 * Math.exp((23.036 - t / 333.7) * (t / (279.82 + t)));
// шингэн (хэт хөргөгдсөн) усны уурын даралт, кПа — Маккетта–Вэхийн диаграмм/Букачек шингэн усыг авдаг
const psatL = (t) => 0.61121 * Math.exp((18.678 - t / 234.5) * (t / (257.14 + t)));

/* ---------- хоолойн гидравлик, хийн бэлтгэлийн туслах ---------- */
const PB = 101.325, TB = 288.15; // стандарт нөхцөл: 101.325 кПа, 15 °C
// Коулбрук (Дарсигийн f): 1/√f = −2·lg(ε/(3.7D) + 2.51/(Re·√f)) — энгийн давталт
function colebrook(Re, eD) { if (!(Re > 2300)) return 64 / Math.max(Re, 1); let x = 8; for (let i = 0; i < 40; i++) x = -2 * Math.log10(eD / 3.7 + 2.51 * x / Re); return 1 / (x * x); }
// Букачек: W (мг/ст.м³) = 16.0185·(47484·p_w/P + B), lg B = −3083.87/(T°R) + 6.69449; P МПа, t °C; γ-ийн засвар (жишээ)
function bukacek(Pmpa, t, gam = 0.6) { const Ppsi = Pmpa * 145.038, pv = psatL(t) * 0.145038, B = 10 ** (-3083.87 / (t * 1.8 + 32 + 459.67) + 6.69449); return 16.0185 * (47484 * pv / Ppsi + B) * (1 - 0.1 * (gam - 0.6)); }
// усны шүүдэр цэг (°C): bukacek(P, t) = W
const dewOf = (Pmpa, W, gam) => bisect((t) => bukacek(Pmpa, t, gam) - W, -70, 90, 50);
// гидрат үүсэх T (°C): Хаммершмидт T(°F) = 8.9·P(psia)^0.285 + Катцын нягтын засвар ΔT(°F) = 70(γ − 0.6) − 100(γ − 0.6)²
const hydT = (Pmpa, gam = 0.6) => (8.9 * (Math.max(Pmpa, 0.05) * 145.038) ** 0.285 + 70 * (gam - 0.6) - 100 * (gam - 0.6) ** 2 - 32) / 1.8;

const GE = {};

/* ======================= gc — байгалийн хийн хроматограф ======================= */
GE.gc = (X) => {
  const SMP = {
    dry: { n: "Хуурай байгалийн хий (CH₄ 96 %)", x: { N2: 0.85, CH4: 96.0, CO2: 0.35, C2: 1.95, C3: 0.52, iC4: 0.11, nC4: 0.12, C5: 0.06, C6: 0.04 } },
    assoc: { n: "Дагалдах хий (C₂₊ ≈ 20 %)", x: { N2: 2.1, CH4: 74.0, CO2: 3.2, C2: 11.4, C3: 5.6, iC4: 1.15, nC4: 1.65, C5: 0.62, C6: 0.28 } },
    cbm: { n: "Нүүрсний давхаргын метан (CH₄ 92, N₂ 5, CO₂ 3)", x: { N2: 5.0, CH4: 91.9, CO2: 3.0, C2: 0.08, C3: 0.02, iC4: 0, nC4: 0, C5: 0, C6: 0 } },
    bio: { n: "Био хий (CH₄ 60, CO₂ 40)", x: { N2: 0.6, CH4: 59.6, CO2: 39.8, C2: 0, C3: 0, iC4: 0, nC4: 0, C5: 0, C6: 0 } },
    lpg: { n: "LPG-ийн уур (пропан-бутан)", x: { N2: 0.3, CH4: 0.4, CO2: 0, C2: 2.1, C3: 68.5, iC4: 10.2, nC4: 17.6, C5: 0.8, C6: 0.1 } },
    unk: { n: "Үл мэдэгдэх дээж (№ …)", x: null },
  };
  const STD = { N2: 1.20, CH4: 89.50, CO2: 1.00, C2: 5.00, C3: 2.00, iC4: 0.50, nC4: 0.50, C5: 0.20, C6: 0.10 };
  let R = rng(6974), unkX = null;
  function makeUnk() { const r = rng(1 + Math.floor(Math.random() * 1e6)); const x = { N2: 0.5 + 4 * r(), CO2: 0.2 + 3 * r(), C2: 1 + 9 * r(), C3: 0.3 + 4 * r(), iC4: 0.05 + 0.8 * r(), nC4: 0.05 + 1.2 * r(), C5: 0.02 + 0.5 * r(), C6: 0.01 + 0.25 * r() }; let s = 0; for (const k in x) s += x[k]; x.CH4 = 100 - s; return x; }
  const sampleX = () => X.p.sample === "unk" ? (unkX ||= makeUnk()) : SMP[X.p.sample]?.x || SMP.dry.x;

  /* ---- 3D: хроматограф ---- */
  const GX = -1.2, GZ = -0.7, GW = 4.4, GH = 2.7, GD = 2.7, GS = 1.25;
  const gc = new T.Group(); X.add(gc, GX, 0, GZ); gc.scale.setScalar(GS);
  const gw = (x, y, z) => [GX + x * GS, y * GS, GZ + z * GS]; // хроматографын локал → ертөнцийн координат
  const OD = 1.25, OW = 2.5; // зуухны хөндийн гүн, өргөн (урд зүүн хэсэг)
  const body = X.rbox(GW, GH, GD - OD, 0.1, "#e8ecf1", { r: 0.45 }); body.position.z = -OD / 2; gc.add(body); X.tag(gc, "Хийн хроматограф (TCD, савласан багана Porapak Q + 13X, зөөгч He)");
  const elec = X.rbox(GW - OW, GH, OD + 0.05, 0.08, "#e8ecf1", { r: 0.45 }); elec.position.set(OW / 2, 0, GD / 2 - OD / 2 - 0.02); gc.add(elec);
  const ovM = X.mat("#2a313b", { r: 0.75, m: 0.2 }), ovC = -GW / 2 + OW / 2;
  [[OW, 0.12, OD, ovC, 0, GD / 2 - OD / 2], [OW, 0.12, OD, ovC, GH - 0.12, GD / 2 - OD / 2], [0.12, GH, OD, -GW / 2 + 0.06, 0, GD / 2 - OD / 2], [0.12, GH, OD, ovC + OW / 2 - 0.06, 0, GD / 2 - OD / 2]].forEach(([w, h, d, x, y, z]) => { const m = X.box(w, h, d, ovM); m.position.set(x, y, z); gc.add(m); });
  const shell = [[OW, 0.14, OD + 0.02, ovC, GH - 0.14, GD / 2 - OD / 2], [0.1, GH, OD + 0.02, -GW / 2 + 0.05, 0, GD / 2 - OD / 2]];
  shell.forEach(([w, h, d, x, y, z]) => { const m = X.box(w, h, d, "#e8ecf1", { r: 0.45 }); m.position.set(x, y, z); gc.add(m); });
  const ovBk = X.box(OW - 0.2, GH - 0.3, 0.06, X.mat("#1c222b", { r: 0.8, m: 0.3 })); ovBk.position.set(ovC, 0.15, GD / 2 - OD + 0.04); gc.add(ovBk);
  const oven = new T.Group(); oven.position.set(ovC, 0.55, GD / 2 - OD + 0.32); gc.add(oven);
  X.tag(oven, "Колонкийн зуух (агаарын сэнстэй, 40–150 °C)");
  const col1 = helix(X, 0.5, 0.42, 9, 0.024, "#d5dbe2"); col1.position.set(-0.5, 0.72, 0.25); col1.rotation.x = Math.PI / 2; oven.add(col1);
  const col2 = helix(X, 0.36, 0.36, 7, 0.024, "#c9a44c"); col2.position.set(0.62, 0.62, 0.25); col2.rotation.x = Math.PI / 2; oven.add(col2);
  X.tag(col1, "Багана 1: Porapak Q (2 м × 3 мм) — CO₂, C₂…C₅; C₆₊ эргүүлэн үлээнэ (back-flush)"); X.tag(col2, "Багана 2: молекул шигшүүр 13X — N₂ / CH₄ ялгана");
  const heatM = own(X, "#3f1d1d", { e: "#ff5a1f", ei: 0 });
  const heater = new T.Mesh(new T.TorusGeometry(0.62, 0.03, 8, 40), heatM); heater.position.set(0, 0.75, -0.2); oven.add(heater);
  const fan = new T.Group(); fan.position.set(0, 0.75, -0.18); oven.add(fan);
  for (let i = 0; i < 5; i++) { const b = X.box(0.08, 0.32, 0.02, "#9aa3ad", { m: 0.7 }); b.rotation.z = i / 5 * TAU; b.geometry.translate(0, 0.02, 0); fan.add(b); }
  const doorP = new T.Group(); doorP.position.set(-GW / 2, 0.08, GD / 2 + 0.03); gc.add(doorP);
  const door = X.rbox(OW, GH - 0.18, 0.1, 0.04, "#d7dde4", { r: 0.45 }); door.position.set(OW / 2, 0, 0); doorP.add(door);
  const dwin = X.box(1.4, 1.1, 0.02, own(X, "#1f2937", { op: 0.55, r: 0.15 })); dwin.position.set(OW / 2, 0.75, 0.1); doorP.add(dwin);
  const dh = X.box(0.08, 0.6, 0.1, "#475569"); dh.position.set(OW - 0.14, 1.0, 0.12); doorP.add(dh);
  X.tag(door, "Зуухны хаалга — зуухыг 40–150 °C (температурын программ) хооронд барина");
  // дээд самбар: 6 гарцтай кран + гогцоо, TCD
  const vX = 0.95, vZ = 0.2;
  const valve = X.cyl(0.32, 0.34, 0.3, "#b9c0c8", { m: 0.8, r: 0.3 }); valve.position.set(vX, GH, vZ); gc.add(valve);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, p = X.cyl(0.04, 0.04, 0.1, "#c9a44c", { m: 0.85 }); p.position.set(vX + Math.cos(a) * 0.24, GH + 0.3, vZ + Math.sin(a) * 0.24); gc.add(p); }
  const handle = new T.Group(); handle.position.set(vX, GH + 0.36, vZ); gc.add(handle);
  const hb = X.box(0.8, 0.07, 0.12, "#1f2937", { r: 0.5 }); hb.position.x = 0.3; handle.add(hb);
  const hk = X.cyl(0.08, 0.08, 0.14, "#dc2626"); hk.position.set(0.68, 0, 0); handle.add(hk);
  X.tag(valve, "Хий тарих 6 гарцтай кран (дүүргэх ↔ тарих), гогцоо 0.25 мл");
  const loop = helix(X, 0.17, 0.28, 4, 0.016, "#c3c9d1"); loop.position.set(vX + 0.75, GH, vZ - 0.55); gc.add(loop); X.tag(loop, "Дээжийн гогцоо 0.25 мл (гогцооны даралтаар дээжийн хэмжээ тогтоно)");
  const tcd = X.box(0.7, 0.42, 0.7, "#8b95a1", { m: 0.6, r: 0.35 }); tcd.position.set(-0.6, GH, -0.6); gc.add(tcd); X.tag(tcd, "Дулаан дамжуулалтын детектор (TCD), 4 утсан Уитстоны гүүр");
  const tcdL = X.cyl(0.05, 0.05, 0.03, own(X, "#14532d", { e: "#22c55e", ei: 0.2 })); tcdL.rotation.x = Math.PI / 2; tcdL.position.set(-0.6, GH + 0.25, -0.24); gc.add(tcdL);
  const disp = X.screen(1.6, 0.62, { px: 420, bg: "#0b1a12", fg: "#7dffb2", align: "left" }); disp.mesh.position.set(1.25, 2.0, GD / 2 + 0.04); gc.add(disp.mesh);
  for (let i = 0; i < 4; i++) { const b = X.rbox(0.24, 0.16, 0.06, 0.03, i === 0 ? "#16a34a" : "#475569"); b.position.set(0.7 + i * 0.36, 1.25, GD / 2 + 0.03); gc.add(b); }
  const pLbl = X.text("GC-TCD  ISO 6974", { w: 1.6, size: 48, color: "#1e3a8a" }); pLbl.position.set(1.25, 0.55, GD / 2 + 0.04); gc.add(pLbl);
  // баллонууд
  const he = bottle(X, { c: "#6b4f2a", h: 4.4, r: 0.42, label: "He 99.999", reg: true }); X.add(he.g, -6.9, 0, -2.1); X.tag(he.g, "Зөөгч хий — гели 99.999 % (тохируулагч 4 бар)");
  const sb = bottle(X, { c: "#d6b84a", h: 2.6, r: 0.3, label: "Жишиг хий", reg: true }); X.add(sb.g, -5.7, 0, -2.5); X.tag(sb.g, "Баталгаат жишиг хийн хольц (CH₄ 89.5, C₂H₆ 5.0, C₃H₈ 2.0, … %)");
  const chain = X.box(2.4, 0.06, 0.04, "#475569", { m: 0.6 }); chain.position.set(-6.3, 2.2, -2.75); X.g.add(chain);
  // дээжийн баллон (хоёр талдаа хавхлагатай зэвэрдэггүй ган сав)
  const bomb = new T.Group(); X.add(bomb, 2.3, 0.3, 1.9);
  const bb = X.cyl(0.22, 0.22, 1.5, "#c3c9d1", { m: 0.85, r: 0.22 }); bb.rotation.z = Math.PI / 2; bb.position.x = 0.75; bomb.add(bb);
  [-0.05, 1.55].forEach((x) => { const v = X.cyl(0.05, 0.05, 0.22, "#c9a44c", { m: 0.85 }); v.rotation.z = Math.PI / 2; v.position.set(x, 0, 0); bomb.add(v); });
  const bst = X.box(1.6, 0.3, 0.3, "#475569"); bst.position.set(0.0, -0.3, 0); bst.geometry.translate(0.75, 0, 0); bomb.add(bst);
  X.tag(bomb, "Дээжийн баллон (300 мл, зэвэрдэггүй ган, 2 хавхлагатай)");
  // хоолойнууд
  X.g.add(X.tube([[he.g.position.x, he.h + 0.2, he.g.position.z + 0.46], [-6.4, 4.0, -1.0], [-4.2, 3.9, -1.2], gw(-0.6, GH + 0.2, -0.6)], 0.025, "#c3c9d1", { m: 0.8 }));
  X.g.add(X.tube([[-5.7, sb.h + 0.2, -2.05], [-4.6, 3.2, -1.0], [-2.0, 4.0, 0.1], gw(vX - 0.2, GH + 0.32, vZ)], 0.022, "#c9a44c", { m: 0.85 }));
  X.g.add(X.tube([[2.25, 0.3, 1.9], [1.6, 0.9, 1.6], [0.9, 3.6, 0.6], gw(vX + 0.2, GH + 0.32, vZ)], 0.022, "#c3c9d1", { m: 0.8 }));
  // компьютер
  const pc = X.monitor({ w: 4.2, h: 2.6 }); X.add(pc.g, 5.0, 0, -0.9, -0.3); X.tag(pc.g, "Хроматографын программ (интегратор): хроматограмм, оргилын хүснэгт");
  const kb = X.rbox(2.2, 0.08, 0.7, 0.03, "#1f2937", { r: 0.6 }); X.add(kb, 4.7, 0, 1.1, -0.3);
  const lblR = X.label("", gw(0, GH + 1.0, 0), { cls: "big" });
  X.label("He", [-6.9, 4.9, -2.1]); X.label("Жишиг хий", [-5.7, 3.2, -2.5]); X.label("Дээж", [3.0, 0.9, 1.9]);

  /* ---- загвар ---- */
  const T80 = 353.15;
  const progT = (t) => !X.p.prog ? +X.p.T : t < 3 ? 40 : Math.min(150, 40 + 15 * (t - 3)); // °C, t мин
  const t0 = () => 0.55 * 25 / +X.p.flow; // мин (зөөгчийн урсгалаар)
  const Nplate = () => { const u = +X.p.flow, H = 0.3 + 5 / u + 0.008 * u; return 3000 * 0.7 / H; };
  const kAt = (c, Tc) => c.kR * Math.exp(c.hb * (1 / (Tc + 273.15) - 1 / T80));
  const TEND = 40;
  function peaksFor(x, Ploop) {
    const tz = t0(), N = Nplate(), P = [];
    for (const k of CK) {
      const c = CMP[k];
      let tR, kE;
      if (!X.p.prog) { kE = kAt(c, +X.p.T); tR = tz * (1 + kE); }
      else { let xi = 0, t = 0; const dt = 0.01; while (xi < 1 && t < 80) { kE = kAt(c, progT(t)); xi += dt / (tz * (1 + kE)); t += dt; } tR = t; }
      const sg = Math.sqrt((tz * (1 + kE) / Math.sqrt(N)) ** 2 + 0.008 ** 2), tau = 0.15 * sg;
      const A = c.rf * (x[k] || 0) * (Ploop / PN) * 0.8;
      P.push({ k, tR, sg, tau, A, h: A / (sg * 60 * Math.sqrt(TAU)) });
    }
    return P;
  }
  // EMG-ийн ойролцоо: Гаусс + экспоненциал сүүл (кадр бүрд биш — тарилгын үед нэг удаа)
  function buildSignal(P, rr0) {
    const tEnd = Math.min(TEND, Math.max(4, ...P.filter((p) => p.A > 0 && p.tR < TEND).map((p) => p.tR + 6 * p.sg)) + 1);
    const n = 1200, dt = tEnd / n, S = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) { const t = i * dt; let y = 0.25 + 0.04 * t + 0.03 * gss(rr0);
      for (const p of P) { if (!(p.A > 0)) continue; const z = (t - p.tR) / p.sg; if (z < -6 || z > 40) continue; const g = Math.exp(-0.5 * z * z), tail = z > 0 ? Math.exp(-(t - p.tR) / (p.tau + 1e-6)) * 0.12 : 0; y += p.h * (g + tail * (1 - g)); }
      S[i] = y; }
    return { S, dt, tEnd };
  }
  // интеграл: шулуун суурь, хөрш оргилын хооронд перпендикуляр
  function integrate(run) {
    const { S, dt } = run.sig, P = run.peaks.slice().sort((a, b) => a.tR - b.tR), out = {};
    const idx = (t) => clamp(Math.round(t / dt), 0, S.length - 1), base = (i) => 0.25 + 0.04 * i * dt;
    for (let j = 0; j < P.length; j++) {
      const p = P[j]; if (p.tR >= run.sig.tEnd - 0.05 || !(p.A > 0)) { out[p.k] = { tR: p.tR < TEND ? p.tR : null, A: 0 }; continue; }
      let a = p.tR - 5 * p.sg, b = p.tR + 8 * p.sg;
      const prev = P[j - 1], next = P[j + 1];
      const valley = (q1, q2) => { let i1 = idx(q1.tR), i2 = idx(q2.tR), bi = i1; for (let i = i1; i <= i2; i++) if (S[i] < S[bi]) bi = i; return bi * dt; };
      if (prev && prev.A > 0 && prev.tR + 5 * prev.sg > a) a = Math.max(a, valley(prev, p));
      if (next && next.A > 0 && next.tR - 5 * next.sg < b && next.tR < run.sig.tEnd) b = Math.min(b, valley(p, next));
      let s = 0; for (let i = idx(a); i <= idx(b); i++) s += (S[i] - base(i)) * dt * 60;
      out[p.k] = { tR: p.tR, A: Math.max(0, s) * (1 + 0.005 * gss(R)), a, b };
    }
    return out;
  }
  // N₂/CH₄ ялгаралт
  function resNC(run) { const a = run.peaks.find((p) => p.k === "N2"), b = run.peaks.find((p) => p.k === "CH4"); return (b.tR - a.tR) / (2 * (a.sg + b.sg)); }

  /* ---- төлөв ---- */
  let st = "warm", tw = 0, ovT = 25, run = null, tRun = 0, std = null, smpRuns = [], comp = null, props = null, door0 = 1, handA = 0, recN = 0;
  const speed = () => run ? Math.max(1.2, run.sig.tEnd / 9) : 2; // мин/с
  function inject(kind) {
    if (st === "warm") { X.note("Зуух, детектор тогтворжоогүй байна — түр хүлээнэ үү", true); return; }
    if (st === "run") { X.note("Өмнөх шинжилгээ дуусаагүй байна", true); return; }
    if (kind === "smp" && !std) X.note("Анхаар: эхлээд жишиг хийг тарьж хариу коэффициент K-г тодорхойлно", true);
    const x = kind === "std" ? STD : sampleX(), Ploop = +X.p.Ploop * (1 + 0.001 * gss(R));
    const peaks = peaksFor(x, Ploop), sig = buildSignal(peaks, R);
    run = { kind, x, Ploop, peaks, sig, T: +X.p.T, prog: !!X.p.prog, flow: +X.p.flow, sample: X.p.sample, ints: null };
    st = "run"; tRun = 0; X.plotClear(); handA = 0;
    X.chartCfg({ lines: [] });
  }
  function finishRun() {
    st = "ready"; run.ints = integrate(run);
    if (run.kind === "std") { std = run; X.step(1); X.note("Жишиг хий: оргилууд интегралчлагдлаа — K = x_std / A_std"); }
    else { smpRuns.push(run); if (smpRuns.length > 4) smpRuns.shift(); if (smpRuns.length >= 2) X.step(2); }
    const miss = run.peaks.filter((p) => p.A > 0 && p.tR >= run.sig.tEnd - 0.05);
    if (miss.length) X.note(`${miss.map((p) => CMP[p.k].n).join(", ")} ${TEND} мин-д гарсангүй — зуухны T-г өсгөх эсвэл температурын программ ашиглана`, true);
    if (resNC(run) < 1) X.note(`N₂/CH₄ ялгаралт Rs = ${resNC(run).toFixed(2)} < 1 — оргилууд давхацлаа (зуухны T хэт өндөр)`, true);
    labelPeaks(); drawPC();
  }
  function labelPeaks() {
    if (!run) return;
    const lines = run.peaks.filter((p) => p.A > 0 && p.tR < run.sig.tEnd).map((p) => ({ x: +p.tR.toFixed(3), n: CMP[p.k].n, c: CMP[p.k].c }));
    X.chartCfg({ lines });
  }
  function compute() {
    const sr = smpRuns[smpRuns.length - 1];
    if (!std || !sr) { X.note("Жишиг хий ба дээжийг тарьж интегралчлах шаардлагатай", true); return; }
    const used = smpRuns.filter((r) => r.sample === sr.sample).slice(-2), rows = {};
    let raw = 0;
    for (const k of CK) {
      const As = std.ints[k]?.A || 0, K = As > 0 ? STD[k] / As : null;
      const A = used.reduce((s, r) => s + (r.ints[k]?.A || 0), 0) / used.length;
      const rep = used.length === 2 && A > 0 ? Math.abs((used[0].ints[k]?.A || 0) - (used[1].ints[k]?.A || 0)) / A * 100 : null;
      const xr = K != null ? K * A : 0; raw += xr;
      rows[k] = { tR: sr.ints[k]?.tR, A, K, xr, rep };
    }
    const xn = {}; for (const k of CK) xn[k] = raw > 0 ? rows[k].xr / raw * 100 : 0;
    comp = { rows, raw, xn, n: used.length, sample: sr.sample };
    if (std.T !== sr.T || std.prog !== sr.prog || std.flow !== sr.flow) X.note("⚠️ Жишиг ба дээжийн нөхцөл (зуух/урсгал) өөр — K-г ижил нөхцөлд тодорхойлох ёстой", true);
    props = mixProps(xn); props.true = mixProps(sr.x);
    X.step(3); X.step(4);
    const okRaw = raw >= 98 && raw <= 102, W = props.W, grp = W >= 45.7 && W <= 54.7 ? "H бүлэг (45.7–54.7 МДж/м³)" : W >= 39.1 && W <= 44.8 ? "L бүлэг (39.1–44.8)" : W > 54.7 ? "LPG / баян хий (H-бүлгээс дээш)" : "хэрэглээний бүлэгт хамаарахгүй";
    const co2ok = xn.CO2 <= 2.5, dew = props.C5p > 0.5;
    X.result(`Түүхий нийлбэр Σx = <b>${raw.toFixed(2)} %</b> ${okRaw ? "(98–102 % — хүлээн авна)" : "⚠️ 98–102 %-аас гадуур — гогцооны даралт, тарилга, оргилын алдагдлыг шалгана"}; ${used.length} тарилгын дундаж. ` +
      `ISO 6976 (15/15 °C): H<sub>s</sub> = <b>${props.Hs.toFixed(2)} МДж/м³</b> (${(props.Hs / 3.6).toFixed(3)} кВт·ц/м³, ${(props.Hs * 238.846).toFixed(0)} ккал/м³), H<sub>i</sub> = ${props.Hi.toFixed(2)} МДж/м³, ` +
      `d = ${props.d.toFixed(4)}, Z = ${props.Z.toFixed(5)}, M = ${props.M.toFixed(2)} г/моль, <b>W<sub>s</sub> = ${W.toFixed(2)} МДж/м³</b> → ${grp}; метаны тоо ≈ ${props.MN.toFixed(0)}. ` +
      `Жишээ шаардлага: CO₂ ≤ 2.5 % — ${co2ok ? "✓" : "✗ (" + xn.CO2.toFixed(1) + " %)"}; C₅₊ = ${props.C5p.toFixed(2)} % — ${dew ? "⚠️ нүүрсустөрөгчийн шүүдэр цэгийн эрсдэлтэй" : "шүүдэр цэгийн эрсдэл бага"}. ` +
      `Үнэн утгаас зөрүү: ΔH<sub>s</sub> = ${nfs(props.Hs - props.true.Hs, 3)} МДж/м³.`);
    drawPC();
  }
  function record() {
    if (!comp) { X.note("Эхлээд «Шинж чанар тооцоолох»", true); return; }
    recN++;
    for (const k of CK) { const r = comp.rows[k]; if (!(r.A > 0) && !(comp.xn[k] > 0)) continue; X.row([`${CMP[k].n}`, r.tR != null ? +r.tR.toFixed(3) : "—", +r.A.toFixed(1), r.K != null ? +r.K.toPrecision(4) : "—", +comp.xn[k].toFixed(3), +(comp.xn[k] / 100 * CMP[k].Hs / props.Z).toFixed(3)]); }
    X.row([`Σ (${SMP[comp.sample]?.n.split(" (")[0] || ""})`, "—", "—", `Σx=${comp.raw.toFixed(2)}`, 100, +props.Hs.toFixed(3)]);
    X.step(5); X.sync();
  }

  /* ---- дэлгэц ---- */
  const pcG = gate(6);
  function drawPC() {
    const c = pc.ctx, W = pc.W, H = pc.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, run ? `Хроматограмм — ${run.kind === "std" ? "ЖИШИГ ХИЙ" : (SMP[run.sample]?.n || "")}` : "Хроматограмм", 20, 26, { f: F(24, 800), c: "#e2e8f0" });
    txt(c, run ? `${run.prog ? "Программ 40→150 °C (15 °C/мин)" : `Изотерм ${run.T} °C`} · He ${run.flow} мл/мин · гогцоо ${run.Ploop.toFixed(1)} кПа` : "", W - 20, 26, { f: F(18, 600), c: "#94a3b8", a: "right" });
    const ptsAll = []; if (run) { const n = run.sig.S.length - 1, lim = st === "run" ? Math.floor(tRun / run.sig.dt) : n; for (let i = 0; i <= lim; i += 2) ptsAll.push([i * run.sig.dt, Math.max(0.1, run.sig.S[i])]); }
    const logy = X.p.scale !== "lin";
    const g = gplot(c, 8, 44, W * 0.64, H - 52, [{ pts: ptsAll, c: "#4ade80", w: 2.2 }], { xr: [0, run ? run.sig.tEnd : 20], yr: logy ? [0.1, 3000] : [0, run ? Math.max(5, ...run.peaks.map((p) => p.h)) * 1.1 : 100], logy, xl: "t, мин", yl: logy ? "мВ (лог)" : "мВ", fs: 17, dark: true,
      over: (sx, sy) => { if (!run) return; for (const p of run.peaks) { if (!(p.A > 0) || p.tR > (st === "run" ? tRun : run.sig.tEnd) || p.tR >= run.sig.tEnd) continue; const y = sy(Math.max(0.12, p.h + 0.3)); txt(c, CMP[p.k].n, sx(p.tR), y - 12, { f: F(15, 800), c: CMP[p.k].c, a: "center", halo: "#0b1020" }); } } });
    // оргилын хүснэгт
    const x0 = W * 0.66, y0 = 52; c.fillStyle = "#111a2e"; c.fillRect(x0, y0 - 8, W - x0 - 10, H - y0);
    txt(c, "Бүрдэл   tR, мин   Талбай", x0 + 12, y0 + 10, { f: MONO(16, 800), c: "#93c5fd" });
    if (run?.ints) CK.forEach((k, i) => { const r = run.ints[k]; txt(c, `${CMP[k].n.padEnd(8)} ${r && r.tR != null && r.A > 0 ? r.tR.toFixed(2).padStart(6) : "   —  "}  ${r && r.A > 0 ? r.A.toFixed(1).padStart(8) : "      —"}`, x0 + 12, y0 + 38 + i * 26, { f: MONO(16, 600), c: "#e2e8f0" }); });
    if (props) { txt(c, `Hs = ${props.Hs.toFixed(2)} МДж/м³`, x0 + 12, H - 66, { f: F(19, 800), c: "#fde047" }); txt(c, `d = ${props.d.toFixed(4)}   W = ${props.W.toFixed(2)}`, x0 + 12, H - 38, { f: F(17, 700), c: "#fde047" }); }
    pc.refresh();
  }
  const statusLines = () => [`ЗУУХ ${ovT.toFixed(0)}°C  ${X.p.prog ? "ПРОГ" : "ИЗО"}`, `He ${(+X.p.flow).toFixed(0)} мл/мин`, st === "run" ? `▶ ${tRun.toFixed(2)} мин` : st === "warm" ? "ТОГТВОРЖИЖ БАЙНА" : "БЭЛЭН"];

  const I = {
    title: "Байгалийн хийн хроматографын шинжилгээ: бүрдэл найрлага, илчлэг, харьцангуй нягт, Воббегийн тоо (ISO 6974 / 6976)",
    goal: "Хийн дээжийг GC-TCD-ээр шинжилж жишиг хийн хариу үйлдлийн коэффициентээр <b>N₂, CO₂, C₁–C₆₊</b>-ийн молийн хувийг тодорхойлон 100 %-д нормчилж, ISO 6976-аар <b>дээд/доод илчлэг, харьцангуй нягт, шахагдахын коэффициент, Воббегийн тоо</b>-г тооцоолон хийг ангилж, хэрэглээний шаардлагад нийцэх эсэхийг үнэлэх.",
    kit: ["Хийн хроматограф (TCD, савласан багана Porapak Q + молекул шигшүүр 13X, зөөгч He)", "Хий тарих гогцоо 0.25 мл, 6 гарцтай кран", "Жишиг хийн хольц (баталгаат)", "Дээжийн баллон, тохируулагч", "Интегратор"],
    theory: "<p><b>Хариу коэффициент</b> (гадаад жишгийн арга, ISO 6974): K<sub>i</sub> = x<sub>i,std</sub>/A<sub>i,std</sub>; түүхий молийн хувь x<sub>i</sub> = K<sub>i</sub>·A<sub>i</sub>; нормчилол x<sub>i</sub> ← x<sub>i</sub>/Σx·100 — түүхий нийлбэр 98–102 % бол хүлээн авна. TCD-ийн хариу нь бүрдлийн ба гелийн дулаан дамжуулалтын ялгавартай пропорциональ; гогцооны даралт бүх талбайг ижил хэмжээгээр масштаблана (нормчилол засна).</p>" +
      "<p><b>Хадгалах хугацаа:</b> t<sub>R</sub> = t<sub>0</sub>(1 + k′), вант-Гоффын хамаарал ln k′ = a + ΔH/(R·T) — изотерм бага T-д C₅/C₆ маш удаан, өргөн гарна; температурын программ оргилыг нарийсгана. Ялгаралт R<sub>s</sub> = Δt<sub>R</sub>/(2(σ₁ + σ₂)) ≥ 1.5.</p>" +
      "<p><b>ISO 6976</b> (15 °C/15 °C, 101.325 кПа): H<sub>s,id</sub> = Σx<sub>i</sub>·H<sub>s,i</sub> (МДж/м³: CH₄ 37.71, C₂H₆ 66.07, C₃H₈ 93.94, i-C₄ 121.40, n-C₄ 121.79, C₅ ≈ 149.7, C₆ ≈ 177.6; N₂, CO₂ = 0); Z<sub>mix</sub> = 1 − (Σx<sub>i</sub>·s<sub>i</sub>)² (s: CH₄ 0.0447, C₂ 0.0922, C₃ 0.1338, N₂ 0.017, CO₂ 0.0752…); бодит H<sub>s</sub> = H<sub>s,id</sub>/Z. H<sub>i</sub> ≈ 0.9·H<sub>s</sub>.</p>" +
      "<p><b>Харьцангуй нягт</b> d = Σx<sub>i</sub>·M<sub>i</sub>/28.9626 × (Z<sub>air</sub>/Z<sub>mix</sub>), Z<sub>air</sub> = 0.99958. <b>Воббегийн тоо</b> W = H<sub>s</sub>/√d — H бүлэг: W 45.7–54.7 МДж/м³. Метаны тоо MN ≈ 1.624·MON − 119.1 (GRI-ийн MON корреляци); C₅₊ ихсэх нь нүүрсустөрөгчийн шүүдэр цэгийн эрсдэл.</p>" +
      "<p><b>Санамж:</b> тооцоог эрчим хүчээр хийдэг — 1 % этан нэмэгдэхэд илчлэг мэдэгдэхүйц өснө, 5 % N₂ бууруулна. Шатаагчийг тохируулах эсэхийг илчлэг бус Воббегийн тоо шийднэ.</p>",
    safety: "Шатамхай хий — алдагдал шалгах шингэн, агааржуулалт, оч үүсгэхгүй; баллоныг бэхлэх; TCD-ийн утсыг зөөгч хийгүй асаахгүй; H₂S агуулсан дээжийг сорох шүүгээнд.",
    steps: ["Зөөгч хий, зуух, детекторын горимыг тогтворжуулна", "Жишиг хийг тарьж оргил бүрийн талбайгаар хариу коэффициентийг тодорхойлно", "Дээжийг 2 удаа тарьж оргилуудыг хадгалах хугацаагаар танина", "Молийн хувийг тооцож нормчилно", "Илчлэг, харьцангуй нягт, Воббегийн тоог тооцоолно", "Стандартын шаардлагатай тулгана"],
    params: [
      { k: "sample", n: "Дээж", opts: Object.entries(SMP).map(([k, v]) => [k, v.n]), v: "dry" },
      { k: "T", n: "Зуухны температур (изотерм)", u: "°C", min: 40, max: 150, step: 5, v: 80 },
      { k: "flow", n: "Зөөгч хийн урсгал (He)", u: "мл/мин", min: 15, max: 40, step: 1, v: 25 },
      { k: "prog", n: "Температурын программ (40 °C 3 мин → 15 °C/мин → 150 °C)", bool: true, v: false },
      { k: "Ploop", n: "Гогцооны даралт", u: "кПа", min: 90, max: 110, step: 0.5, v: 101 },
      { k: "scale", n: "Хроматограммын масштаб", opts: [["log", "Логарифм (жижиг оргил харагдана)"], ["lin", "Шугаман"]], v: "log" },
    ],
    actions: [{ k: "std", n: "Жишиг хий тарих", pri: true, icon: "play" }, { k: "smp", n: "Дээж тарих", icon: "play" }, { k: "int", n: "Оргил интегралчлах", icon: "check" }, { k: "calc", n: "Шинж чанар тооцоолох", icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "хугацаа, мин", y: "детекторын дохио, мВ", type: "line", logy: true, yr: [0.1, 3000], series: [{ n: "TCD", c: "#16a34a" }] },
    cols: ["Бүрдэл", "tR, мин", "Талбай", "K", "x, мол %", "Hs хувь нэмэр"],
    view: { pos: [-0.6, 7.2, 15.2], target: [-0.6, 1.9, -0.6] },
    reset() {
      R = rng(6974); st = "warm"; tw = 0; ovT = 25; run = null; tRun = 0; std = null; smpRuns = []; comp = null; props = null; door0 = 1; handA = 0;
      unkX = null; X.plotClear(); X.chartCfg({ lines: [], logy: X.p.scale !== "lin", yr: X.p.scale !== "lin" ? [0.1, 3000] : undefined }); X.result(null); drawPC();
    },
    onParam(k) {
      if (k === "scale") { X.chartCfg({ logy: X.p.scale !== "lin", yr: X.p.scale !== "lin" ? [0.1, 3000] : [0, run ? Math.max(5, ...run.peaks.map((p) => p.h)) * 1.1 : 100] }); drawPC(); }
      if (k === "sample") { unkX = null; comp = null; props = null; X.result(null); if (X.p.sample === "unk") X.note("Үл мэдэгдэх дээж — найрлагыг шинжилгээгээр тогтооно"); }
      if ((k === "T" || k === "prog" || k === "flow") && st !== "run") { st = "warm"; tw = 0; }
    },
    onAction(k) {
      if (k === "std") inject("std");
      else if (k === "smp") inject("smp");
      else if (k === "int") { if (!run || st === "run") { X.note("Хроматограмм бүрэн бичигдээгүй байна", true); return; } run.ints = integrate(run); labelPeaks(); drawPC(); X.note("Шулуун суурь, перпендикуляр хуваалтаар интегралчиллаа"); }
      else if (k === "calc") compute();
      else if (k === "rec") record();
    },
    tick(dt, t) {
      const Tset = st === "run" ? progT(tRun) : X.p.prog ? 40 : +X.p.T;
      ovT += (Tset - ovT) * clamp(dt * (st === "run" ? 6 : 1.2), 0, 1);
      heatM.emissiveIntensity = clamp((ovT - 30) / 120, 0, 1) * 1.6 * (0.85 + 0.15 * Math.sin(t * 3));
      fan.rotation.z += dt * 18;
      if (st === "warm") { tw += dt; if (tw > 2.2 && Math.abs(ovT - Tset) < 1.5) { st = run ? "ready" : "idle"; X.step(0); } }
      if (st === "run") { tRun += dt * speed(); if (pcG(dt)) { const n = Math.floor(tRun / run.sig.dt), pts = []; const stp = Math.max(1, Math.ceil(n / 560)); for (let i = 0; i <= Math.min(n, run.sig.S.length - 1); i += stp) pts.push([+(i * run.sig.dt).toFixed(3), +Math.max(0.1, run.sig.S[i]).toFixed(3)]); X.plotSet(0, pts); drawPC(); }
        if (tRun >= run.sig.tEnd) { tRun = run.sig.tEnd; const pts = []; for (let i = 0; i < run.sig.S.length; i += 2) pts.push([+(i * run.sig.dt).toFixed(3), +Math.max(0.1, run.sig.S[i]).toFixed(3)]); X.plotSet(0, pts); finishRun(); } }
      // хаалга, кран
      const dTarget = st === "run" ? 0 : 1; door0 += (dTarget - door0) * clamp(dt * 3, 0, 1); doorP.rotation.y = -1.45 * door0;
      handA += ((st === "run" && tRun < 0.4 * speed() ? 1 : 0) - handA) * clamp(dt * 8, 0, 1); handle.rotation.y = -handA * Math.PI / 3;
      tcdL.material.emissiveIntensity = st === "warm" ? 0.3 + 0.3 * Math.sin(t * 6) : 1.2;
      setS(disp, statusLines());
      setL(lblR, st === "run" ? `${run.kind === "std" ? "Жишиг" : "Дээж"} · t = ${tRun.toFixed(2)} мин` : props ? `Hs = ${props.Hs.toFixed(2)} МДж/м³ · W = ${props.W.toFixed(2)}` : `Зуух ${ovT.toFixed(0)} °C`);
    },
    read() {
      const r = run?.ints, sr = comp;
      const out = [["Зуух", ovT.toFixed(1), "°C"], ["t₀ (зөөгч)", t0().toFixed(3), "мин"]];
      if (run) { const rs = resNC(run); out.push(["Rs (N₂/CH₄)", rs.toFixed(2)]); const ch = run.peaks.find((p) => p.k === "CH4"); out.push(["tR CH₄", ch.tR.toFixed(3), "мин"]); const c6 = run.peaks.find((p) => p.k === "C6"); out.push(["tR C₆₊", c6.tR < TEND ? c6.tR.toFixed(2) : `> ${TEND}`, "мин"]); }
      if (r) out.push(["Талбай CH₄", nf(r.CH4?.A, 0)]);
      if (sr) { out.push(["Түүхий Σx", sr.raw.toFixed(2), "%"], ["CH₄ (норм.)", sr.xn.CH4.toFixed(3), "мол %"], ["N₂ / CO₂", `${sr.xn.N2.toFixed(2)} / ${sr.xn.CO2.toFixed(2)}`, "%"], ["C₂₊", (100 - sr.xn.CH4 - sr.xn.N2 - sr.xn.CO2).toFixed(2), "%"]); }
      if (props) out.push(["Hs", props.Hs.toFixed(3), "МДж/м³"], ["Hi", props.Hi.toFixed(3), "МДж/м³"], ["Hs", (props.Hs / 3.6).toFixed(3), "кВт·ц/м³"], ["Hs", (props.Hs * 238.846).toFixed(0), "ккал/м³"], ["d", props.d.toFixed(4)], ["Z", props.Z.toFixed(5)], ["Wobbe Ws", props.W.toFixed(2), "МДж/м³"], ["M", props.M.toFixed(2), "г/моль"], ["Метаны тоо", props.MN.toFixed(0)], ["Анги", props.W >= 45.7 && props.W <= 54.7 ? "H" : props.W > 54.7 ? "> H" : props.W >= 39.1 && props.W <= 44.8 ? "L" : "—"]);
      return out;
    },
    busy: () => st === "run",
    snap: () => ({ comp: comp ? { raw: comp.raw, xn: comp.xn, sample: comp.sample } : null }),
    load(s) { if (s?.comp) { comp = { rows: {}, ...s.comp, n: 1 }; CK.forEach((k) => (comp.rows[k] = { A: 0, K: null, xr: 0 })); props = mixProps(comp.xn); props.true = props; drawPC(); } },
  };
  drawPC(); shadow(gc);
  return I;
};

/* ======================= z — PVT үүр: шахагдахын коэффициент ======================= */
GE.z = (X) => {
  const GAS = {
    ch4: { n: "Метан (CH₄ 99.9 %)", x: { CH4: 100 } },
    ng: { n: "Байгалийн хий (γ ≈ 0.65)", x: { CH4: 88.0, C2: 6.0, C3: 2.5, iC4: 0.5, nC4: 0.6, N2: 1.5, CO2: 0.9 } },
    rich: { n: "Баян хий (γ ≈ 0.85)", x: { CH4: 67.0, C2: 14.0, C3: 10.0, iC4: 2.0, nC4: 3.0, C5: 1.5, N2: 1.5, CO2: 1.0 } },
    co2: { n: "CO₂ ихтэй хий (CO₂ 10 %)", x: { CH4: 82.0, C2: 5.0, C3: 2.0, N2: 1.0, CO2: 10.0 } },
    n2: { n: "Азот (N₂)", x: { N2: 100 } },
  };
  const gas = () => GAS[X.p.gas] || GAS.ng;
  function gprops() {
    const x = gas().x; let S = 0, M = 0, Tpc = 0, Ppc = 0; for (const k in x) S += x[k];
    for (const k in x) { const f = x[k] / S, c = CMP[k]; M += f * c.M; Tpc += f * c.Tc; Ppc += f * c.Pc; }
    const yCO2 = (x.CO2 || 0) / S, gam = M / MAIR;
    let tr = { Tpc, Ppc }; if (yCO2 > 0 && Object.keys(x).length > 1) tr = wichertAziz(Tpc, Ppc, yCO2);
    let co = sutton(gam); if (X.p.wa && yCO2 > 0) co = wichertAziz(co.Tpc, co.Ppc, yCO2);
    const cp = X.p.gas === "n2" ? 29.1 : 35.7 + 1.15 * (M - 16.04);
    return { M, gam, yCO2, tr, co, cp, kay: { Tpc, Ppc } };
  }
  let G = gprops();
  const zTrue = (P, Tk) => (X.p.gas === "n2" || X.p.gas === "ch4") ? dakZ(P / G.tr.Ppc, Tk / G.tr.Tpc) : dakZ(P / G.tr.Ppc, Tk / G.tr.Tpc) * (1 + 0.004 * Math.sin(P / 7));
  const zCorr = (P, Tk) => X.p.corr === "papay" ? papayZ(P / G.co.Ppc, Tk / G.co.Tpc) : dakZ(P / G.co.Ppc, Tk / G.co.Tpc);
  // n, V (см³), T (K) → P (МПа): DAK-ийг ρr-ээр шууд (давталтгүй)
  const pOf = (n, Vc, Tk) => { const rr_ = 0.27 * (n * RG / (Vc * 1e-6)) * G.tr.Tpc / (G.tr.Ppc * 1e6); const Z = dakRho(rr_, Tk / G.tr.Tpc); return { P: n * Z * RG * Tk / (Vc * 1e-6) / 1e6, Z }; };

  /* ---- 3D ---- */
  const CY = 1.9, CX0 = -4.7, CL = 3.4, CR = 0.42; // үүрийн тэнхлэг (x), урт, радиус
  const bath = new T.Group(); X.add(bath, CX0 + CL / 2, 0, 0);
  const bathBox = X.box(CL + 1.6, 3.2, 2.2, own(X, "#93c5fd", { op: 0.2, r: 0.1 })); bathBox.renderOrder = 2; bath.add(bathBox);
  const water = X.box(CL + 1.5, 2.6, 2.1, own(X, "#60a5fa", { op: 0.22, r: 0.1 })); water.position.y = 0.05; water.renderOrder = 1; bath.add(water);
  const bframe = X.box(CL + 1.7, 0.12, 2.3, "#475569", { m: 0.5 }); bath.add(bframe);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => { const p = X.box(0.08, 3.2, 0.08, "#64748b", { m: 0.6 }); p.position.set(sx * (CL + 1.6) / 2, 0, sz * 1.1); bath.add(p); });
  [-1, 1].forEach((sz) => { const r = X.box(CL + 1.7, 0.07, 0.08, "#64748b", { m: 0.6 }); r.position.set(0, 3.15, sz * 1.1); bath.add(r); });
  X.tag(bathBox, "Термостатын банн (−20…+100 °C), хөргөх/халаах циркулятор");
  const cell = new T.Group(); X.add(cell, CX0, CY, 0);
  const sap = new T.Mesh(new T.CylinderGeometry(CR, CR, CL, 32, 1, true), own(X, "#dbeafe", { op: 0.32, r: 0.05, side: true })); sap.rotation.z = Math.PI / 2; sap.position.x = CL / 2; sap.renderOrder = 3; cell.add(sap);
  X.tag(sap, "Сапфир цонхтой өндөр даралтын PVT үүр (0–40 МПа), 500 см³");
  [0, CL].forEach((x) => { const f = X.cyl(CR + 0.18, CR + 0.18, 0.32, "#9aa3ad", { m: 0.8, r: 0.3 }); f.rotation.z = Math.PI / 2; f.position.x = x + (x ? 0.16 : -0.16); f.geometry.translate(0, -0.16, 0); cell.add(f); });
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU, r = X.cyl(0.05, 0.05, CL + 0.7, "#c3c9d1", { m: 0.85, r: 0.25 }); r.rotation.z = -Math.PI / 2; r.position.set(-0.35, Math.cos(a) * (CR + 0.12), Math.sin(a) * (CR + 0.12)); cell.add(r); }
  const gasM = own(X, "#fbbf24", { op: 0.35, r: 0.2 });
  const gasC = new T.Mesh(new T.CylinderGeometry(CR * 0.96, CR * 0.96, 1, 28).translate(0, 0.5, 0), gasM); gasC.rotation.z = -Math.PI / 2; gasC.renderOrder = 2; cell.add(gasC);
  const piston = new T.Group(); cell.add(piston);
  const pd = X.cyl(CR * 0.97, CR * 0.97, 0.3, "#334155", { m: 0.7, r: 0.3 }); pd.rotation.z = Math.PI / 2; pd.geometry.translate(0, -0.15, 0); piston.add(pd);
  for (const dx of [0.05, 0.25]) { const o = new T.Mesh(new T.TorusGeometry(CR * 0.95, 0.025, 6, 30), X.mat("#111827")); o.rotation.y = Math.PI / 2; o.position.x = dx; piston.add(o); }
  const prod = X.cyl(0.08, 0.08, 1, "#d5dbe2", { m: 0.9, r: 0.2 }); prod.rotation.z = -Math.PI / 2; piston.add(prod);
  X.tag(pd, "Поршень (шатлан шахах/тэлэх) — моторт шураг дамжуулга");
  const mot = new T.Group(); X.add(mot, CX0 + CL + 1.35, CY, 0);
  const mbox = X.box(1.1, 1.0, 1.0, "#1f2937", { m: 0.4, r: 0.4 }); mbox.position.y = -0.5; mot.add(mbox);
  const mcyl = X.cyl(0.38, 0.38, 1.2, "#334155", { m: 0.6, r: 0.35 }); mcyl.rotation.z = -Math.PI / 2; mcyl.position.set(0.55, 0, 0); mot.add(mcyl);
  const enc = X.cyl(0.25, 0.25, 0.2, "#0f172a"); enc.rotation.z = -Math.PI / 2; enc.position.set(1.75, 0, 0); mot.add(enc);
  const mark = X.box(0.04, 0.24, 0.05, "#f59e0b"); mark.position.set(1.97, 0.12, 0); mot.add(mark);
  X.tag(mot, "Шаталсан мотор + бөмбөлгөн шураг (поршенийн шилжилт 0.01 см³ нарийвчлалтай)");
  const stand = X.box(CL + 4.2, 0.2, 1.4, "#334155", { m: 0.3 }); X.add(stand, CX0 + CL / 2 + 0.9, 0, 0); stand.visible = false;
  [CX0 - 0.2, CX0 + CL + 0.3].forEach((x) => { const s = X.box(0.3, CY - CR - 0.15, 0.6, "#64748b", { m: 0.5 }); X.add(s, x, 0.12, 0); });
  const mst = X.box(1.3, CY - 1.0, 1.0, "#64748b", { m: 0.5 }); X.add(mst, CX0 + CL + 1.35, 0, 0);
  // даралтын мэдрэгч + дэлгэц
  const ptr = X.cyl(0.12, 0.12, 0.7, "#c3c9d1", { m: 0.85, r: 0.25 }); ptr.rotation.z = Math.PI / 2; X.add(ptr, CX0 - 0.95, CY, 0);
  X.tag(ptr, "Даралтын хувиргагч 0–40 МПа (±0.02 МПа)");
  const pdev = X.device({ w: 2.6, h: 1.7, d: 1.0, color: "#e2e8f0", screen: { w: 2.3, h: 1.15, y: 1.0, bg: "#04120a", fg: "#7dffb2", px: 400 } }); X.add(pdev.g, 3.3, 0, -2.4, -0.25);
  X.tag(pdev.g, "Хэмжүүрийн самбар: P, V, T (банн ба хийн доторх термопар)");
  // термостатын циркулятор
  const circ = X.device({ w: 1.6, h: 2.0, d: 1.5, color: "#f1f5f9", screen: { w: 1.1, h: 0.42, y: 1.6, bg: "#1e1b4b", fg: "#fde68a", px: 240 } }); X.add(circ.g, -6.5, 0, 1.6, 0.5);
  X.tag(circ.g, "Хөргөх-халаах циркулятор (±0.05 °C)");
  X.g.add(X.tube([[-6.1, 0.6, 1.3], [-5.9, 0.9, 0.9], [-5.4, 1.0, 0.6]], 0.07, "#1f2937", { r: 0.7 })); X.g.add(X.tube([[-6.0, 1.2, 1.1], [-5.8, 2.6, 0.7], [-5.3, 2.9, 0.5]], 0.07, "#1f2937", { r: 0.7 }));
  // хийн баллон
  const cyl = bottle(X, { c: "#b91c1c", h: 4.6, r: 0.42, label: "CH₄ / хий", reg: true }); X.add(cyl.g, -7.1, 0, -1.8);
  X.tag(cyl.g, "Хийн дээжийн баллон (15 МПа) — үүрийг дүүргэнэ");
  X.g.add(X.tube([[-7.1, 4.8, -1.35], [-6.6, 4.4, -0.6], [-6.0, CY + 0.6, 0], [CX0 - 0.6, CY + 0.25, 0]], 0.03, "#c3c9d1", { m: 0.85 }));
  // нойтон газометр
  const gm = new T.Group(); X.add(gm, 2.6, 0, 2.0, -0.35); gm.scale.setScalar(0.85);
  gm.add(X.rbox(2.0, 1.9, 1.3, 0.08, "#9a3412", { r: 0.5 }));
  const gmw = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 1.0, 28, 1, true), own(X, "#a5f3fc", { op: 0.3, side: true })); gmw.rotation.x = Math.PI / 2; gmw.position.set(0, 1.0, 0.15); gm.add(gmw);
  const drum = new T.Group(); drum.position.set(0, 1.0, 0.15); gm.add(drum);
  for (let i = 0; i < 4; i++) { const v = X.box(1.3, 0.03, 0.9, "#cbd5e1", { m: 0.6 }); v.rotation.z = i / 4 * Math.PI; drum.add(v); }
  const gmg = gauge(X, { r: 0.42, max: 5, unit: "л (1 эрг. = 5 л)", name: "Газометр" }); gmg.g.position.set(0, 1.0, 0.68); gm.add(gmg.g);
  const gms = X.screen(1.3, 0.34, { px: 260, bg: "#0b1a12", fg: "#7dffb2" }); gms.mesh.position.set(0, 0.32, 0.66); gm.add(gms.mesh);
  X.tag(gm, "Нойтон газометр (барабан 5 л/эрг.) — үүрийн хийг атмосферийн даралтад гаргаж моль тоог олно");
  X.g.add(X.tube([[CX0 - 0.3, CY - 0.5, 0.3], [-3.0, 0.5, 1.6], [0.6, 0.45, 2.2], [1.7, 1.0, 2.4]], 0.03, "#c3c9d1", { m: 0.85 }));
  // Ж–Т дроссель: хавхлага, 2 термопар, гаралтын хоолой (цан)
  const jt = new T.Group(); X.add(jt, 6.0, 0, 0.9, -0.3);
  jt.add(X.box(2.6, 0.25, 1.0, "#475569", { m: 0.4 }));
  const jtin = X.cyl(0.08, 0.08, 1.3, "#c3c9d1", { m: 0.85 }); jtin.rotation.z = Math.PI / 2; jtin.position.set(-0.85, 1.0, 0); jt.add(jtin);
  const nv = X.box(0.4, 0.4, 0.4, "#c9a44c", { m: 0.85, r: 0.3 }); nv.position.set(0, 0.8, 0); jt.add(nv);
  const nvk = X.cyl(0.12, 0.12, 0.35, "#1f2937"); nvk.position.set(0, 1.2, 0); jt.add(nvk);
  const jtout = X.cyl(0.08, 0.08, 1.3, "#c3c9d1", { m: 0.85 }); jtout.rotation.z = Math.PI / 2; jtout.position.set(0.85, 1.0, 0); jt.add(jtout);
  [[-0.4, 0], [0.5, 1]].forEach(([x]) => { const tc = X.cyl(0.02, 0.02, 0.7, "#facc15"); tc.position.set(x, 1.0, 0); jt.add(tc); });
  const frost = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 1.2, 18), own(X, "#f8fafc", { op: 0.0, r: 0.9 })); frost.rotation.z = Math.PI / 2; frost.position.set(0.9, 1.0, 0); frost.renderOrder = 2; jt.add(frost);
  [-0.85, 0.85].forEach((x) => { const s = X.box(0.12, 0.92, 0.12, "#64748b"); s.position.set(x, 0.1, 0); jt.add(s); });
  const jts = X.screen(2.2, 0.5, { px: 360, bg: "#111827", fg: "#fca5a5" }); jts.mesh.position.set(0, 1.75, 0); jt.add(jts.mesh);
  X.tag(nv, "Дроссель (зүүт хавхлага) — Жоуль–Томсоны туршилт: Δp-ээр бууруулж T₁, T₂-г хэмжинэ");
  X.tag(frost, "Гаралтын хоолой — хөргөлтөөр цан үүснэ");
  const jtDots = flowDots(X, [[6.2, 1.0, 0.85], [7.4, 1.0, 1.25], [7.9, 1.3, 1.4]], 26, 0.045, "#e0f2fe", { var: true });
  X.g.add(X.tube([[-7.1, 4.8, -2.25], [-3.0, 4.2, -2.6], [4.6, 2.0, -0.8], [5.2, 1.0, 0.65]], 0.03, "#c3c9d1", { m: 0.85 }));
  const lblP = X.label("", [CX0 + CL / 2, CY + 1.65, 0], { cls: "big" }); X.label("Газометр", [2.6, 2.1, 2.0]); X.label("Ж–Т дроссель", [6.0, 2.4, 0.9]);

  /* ---- төлөв ---- */
  let Rn = rng(2717), V = 500, Vt = 500, Tg = 293.15, Tb = 293.15, n = 0, charge = 0, nMeas = {}, recs = [], st = "fill", tq = 0, ex = null, drumA = 0, jtRes = null, jtT = 0, frostA = 0, gasV = 0, gasTarget = 0;
  const VMAX = 500, VMIN = 18, TAUQ = 3, SPEED = 2.5;
 // с (хийн дотоод T-ийн тэнцвэржих хугацааны тогтмол); хугацааны хурдасгал
  const Tset = () => +X.p.T + TN0;
  function fill() { charge++; V = Vt = VMAX; Tg = Tb = Tset(); const P0 = 2.0 + 0.2 * Rn(); n = P0 * 1e6 * VMAX * 1e-6 / (zTrue(P0, Tg) * RG * Tg); st = "eq"; tq = 0; }
  const state = () => pOf(n, V, Tg);
  const meas = () => { const s = state(); return { P: s.P + 0.02 * gss(Rn) * 0.5, V: V + 0.05 * gss(Rn) * 0.5, Tb: Tb + 0.05 * gss(Rn), Tg: Tg + 0.05 * gss(Rn) }; };
  function step(dir) {
    if (st === "move" || st === "bleed") { X.note("Поршень хөдөлж байна…", true); return; }
    if (st === "empty") { fill(); X.note("Үүрийг баллоноос шинэ хийгээр дүүргэлээ (цэнэг №" + charge + ") — n-ийг дахин газометрээр тодорхойлно"); return; }
    const f = +X.p.dV / 100, V2 = dir > 0 ? V * (1 - f) : Math.min(VMAX, V / (1 - f));
    if (dir > 0 && V2 < VMIN) { X.note("Поршень төгсгөлдөө хүрлээ (V_min)", true); return; }
    const P2 = pOf(n, V2, Tg).P;
    if (dir > 0 && P2 > +X.p.Pmax) { X.note(`P ≈ ${P2.toFixed(1)} МПа > тогтоосон дээд хязгаар ${X.p.Pmax} МПа — шахахгүй (хамгаалалт)`, true); return; }
    // адиабат халалт (ханын дулаан шингээлтийг тооцож 55 %)
    const kap = X.p.gas === "n2" ? 1.4 : 1.28, dT = Tg * ((V / V2) ** (kap - 1) - 1) * 0.55;
    ex = { V0: V, V1: V2, T0: Tg, dT, t: 0 }; st = "move"; X.step(1);
  }
  function record() {
    if (st === "empty" || st === "fill") { X.note("Үүр хоосон байна", true); return; }
    const m = meas(), early = Math.abs(Tg - Tb) > 0.4;
    recs.push({ ...m, ch: charge, T: Tb, early, Ptrue: state().P });
    if (early) X.note(`Анхаар: хийн температур баннаас ${(Tg - Tb).toFixed(1)} K зөрүүтэй — тэнцвэржээгүй, Z алдаатай гарна`, true);
    renderRows(); replot(); X.sync();
  }
  function bleed() {
    if (st === "move" || st === "bleed") return;
    if (st === "empty") { X.note("Үүр аль хэдийн хоосон", true); return; }
    const Pa = 86.5, Troom = 293.15; // Улаанбаатар: P_атм ≈ 86.5 кПа
    const nOut = n - Pa * 1e3 * V * 1e-6 / (RG * Troom);
    gasTarget = nOut * RG * Troom / (Pa * 1e3) * 1000; gasV = 0; // л
    st = "bleed"; tq = 0; X.step(2);
  }
  function finishBleed() {
    const Pa = 86.5, Troom = 293.15, Vl = gasTarget * (1 + 0.002 * gss(Rn));
    const nm = Pa * 1e3 * (Vl / 1000) / (RG * Troom) + Pa * 1e3 * VMAX * 1e-6 * 0 + Pa * 1e3 * V * 1e-6 / (RG * Troom);
    nMeas[charge] = nm; st = "empty"; n = 0;
    X.note(`Газометр: V = ${Vl.toFixed(2)} л (86.5 кПа, 20 °C) + үүрт үлдсэн → n = ${nm.toFixed(4)} моль`);
    renderRows(); replot(); if (recs.some((r) => nMeas[r.ch])) { X.step(3); X.step(4); }
    summarize();
  }
  const zOf = (r) => nMeas[r.ch] ? r.P * 1e6 * r.V * 1e-6 / (nMeas[r.ch] * RG * r.T) : null;
  function renderRows() {
    X.clearRows();
    for (const r of recs) { const z = zOf(r), zc = zCorr(r.P, r.T), rho = z ? r.P * 1e6 * G.M / 1000 / (z * RG * r.T) : null;
      X.row([+r.P.toFixed(3), +r.V.toFixed(2), +r.T.toFixed(2), z != null ? +z.toFixed(4) : "? (n)", +zc.toFixed(4), rho != null ? +rho.toFixed(1) : "—", z != null ? (z * r.T * 0.101325 / (TN15 * r.P)).toFixed(5) : "—"]); }
  }
  function replot() {
    const Ts = [...new Set(recs.map((r) => Math.round(r.T * 10) / 10))].slice(-3), pal = ["#2563eb", "#e11d48", "#16a34a"];
    const series = Ts.map((t, i) => ({ n: `хэмж. ${(t - TN0).toFixed(0)} °C`, c: pal[i] }));
    series.push({ n: `${X.p.corr === "papay" ? "Папай" : "DAK"} + Саттон${X.p.wa ? "+ВА" : ""}, ${X.p.T} °C`, c: "#0f172a" });
    X.chartCfg({ series });
    Ts.forEach((t, i) => X.plotSet(i, recs.filter((r) => Math.abs(r.T - t) < 0.06 && zOf(r) != null).map((r) => [+r.P.toFixed(3), +zOf(r).toFixed(4)]).sort((a, b) => a[0] - b[0])));
    const cv = []; for (let i = 0; i <= 40; i++) { const P = 0.2 + i / 40 * (+X.p.Pmax - 0.2); cv.push([+P.toFixed(2), +zCorr(P, Tset()).toFixed(4)]); }
    X.plotSet(Ts.length, cv);
  }
  function summarize() {
    const done = recs.filter((r) => zOf(r) != null); if (!done.length) return;
    let se = 0; done.forEach((r) => (se += (zOf(r) - zCorr(r.P, r.T)) ** 2)); const rms = Math.sqrt(se / done.length);
    const zmin = done.reduce((a, r) => zOf(r) < zOf(a) ? r : a, done[0]);
    const Ts = new Set(done.map((r) => Math.round(r.T))); if (Ts.size >= 2) X.step(5);
    const z6 = zCorr(6, Tset()), eTs = done.filter((r) => r.early).length;
    X.result(`${done.length} цэгийн Z хэмжигдлээ (${Ts.size} изотерм). Хамгийн бага Z = <b>${zOf(zmin).toFixed(3)}</b> (P = ${zmin.P.toFixed(1)} МПа, ${(zmin.T - TN0).toFixed(0)} °C). ` +
      `Корреляцаас RMS зөрүү = <b>${(rms * 100).toFixed(2)} %</b>${G.yCO2 > 0.05 && !X.p.wa ? " — CO₂ ихтэй хийд Вихерт–Азизын засваргүй Саттоны арга алдаатай; засварыг асаана" : X.p.gas === "n2" ? " — Саттоны корреляци нүүрсустөрөгчийн хийд зориулагдсан тул азотод тохирохгүй (Кэйн дүрмээр Tpc, Ppc авна)" : ""}. ` +
      `6 МПа-д (дамжуулах хоолойн даралт) Z = ${z6.toFixed(3)} → бодит хий идеалаас <b>${((1 / z6 - 1) * 100).toFixed(1)} %</b> нягт — хоолой, агуулах тэр хэмжээгээр илүү хий «багтаана».` + (eTs ? ` ⚠️ ${eTs} цэгийг дулааны тэнцвэржилтээс өмнө авсан.` : ""));
  }
  const pad = (s, n) => String(s).padStart(n);
  const I = {
    title: "Хийн физик шинж: PVT үүрээр Z коэффициент, нягт, эзлэхүүний коэффициент, зуурамтгай чанар",
    goal: "Тогтмол температурт PVT үүрэн дэх хийг шатлан шахаж P–V хэмжилтээс <b>Z = PV/nRT</b>-ийг тодорхойлон Стэндинг–Катцын диаграмм (псевдо-критик параметр) болон корреляцитай харьцуулах; хийн нягт, <b>B<sub>g</sub></b>, зуурамтгай чанар, Жоуль–Томсоны хөргөлтийг тооцоолох.",
    kit: ["Өндөр даралтын PVT үүр (0–40 МПа) поршент насостой", "Термостат (−20…+100 °C)", "Нарийвчлалтай манометр, термометр", "Хийн дээж", "Газометр (моль тоо тодорхойлох)", "Дросселийн хавхлага + термопар (Ж–Т)"],
    theory: "<p><b>Бодит хийн тэгшитгэл:</b> P·V = Z·n·R·T, Z = P·V/(n·R·T). Моль тоог туршилтын төгсгөлд хийг нойтон газометрт атмосферийн даралтад гаргаж олно: n = P<sub>атм</sub>·V<sub>газ</sub>/(R·T) + үүрт үлдсэн хэсэг.</p>" +
      "<p><b>Псевдо-критик параметр</b> (Саттон): T<sub>pc</sub> = 169.2 + 349.5·γ − 74.0·γ² (°R), P<sub>pc</sub> = 756.8 − 131.0·γ − 3.6·γ² (psia) [эсвэл найрлагаас Кэйн дүрмээр T<sub>pc</sub> = Σy<sub>i</sub>T<sub>ci</sub>]; CO₂/H₂S-д Вихерт–Азизын засвар ε = 120(A<sup>0.9</sup> − A<sup>1.6</sup>) + 15(B<sup>0.5</sup> − B<sup>4</sup>), T′<sub>pc</sub> = T<sub>pc</sub> − ε. P<sub>pr</sub> = P/P<sub>pc</sub>, T<sub>pr</sub> = T/T<sub>pc</sub>.</p>" +
      "<p><b>Z(P<sub>pr</sub>, T<sub>pr</sub>):</b> Стэндинг–Катцын диаграммыг Дранчук–Абу-Кассем (DAK, 11 коэффициенттэй, давталтаар) эсвэл Папайн тэгшитгэлээр: Z = 1 − 3.53·P<sub>pr</sub>/10<sup>0.9813·Tpr</sup> + 0.274·P<sub>pr</sub>²/10<sup>0.8157·Tpr</sup>. Z эхлээд буурч (татах хүч, Z<sub>min</sub> ≈ 0.7–0.85), их даралтад 1-ээс давна (молекулын эзлэхүүн).</p>" +
      "<p>ρ = P·M/(Z·R·T); <b>B<sub>g</sub></b> = Z·T·P<sub>sc</sub>/(T<sub>sc</sub>·P) (м³/ст.м³, 15 °C, 101.325 кПа); шахагдах чанар c<sub>g</sub> = 1/P − (1/Z)·∂Z/∂P. Зуурамтгай (Ли–Гонзалес–Икин): μ = 10⁻⁴·K·exp(X·ρ<sup>Y</sup>). <b>Жоуль–Томсон:</b> μ<sub>JT</sub> = (R·T²/(P·c<sub>p</sub>))·(∂Z/∂T)<sub>P</sub> ≈ 4–5 K/МПа байгалийн хийд орчны температурт.</p>" +
      "<p><b>Санамж:</b> дамжуулах хоолойн даралтад (5–7.5 МПа) бодит хий идеалаас 10–15 % нягт; хүйтэн хий (Монголын өвөл) идеалаас илүү хазайна.</p>",
    safety: "40 МПа хүртэл даралт — хамгаалалтын хаалт; хийг аажим суллах; шатамхай хий; хөргөлтийн үед үүрийн битүүмжлэл.",
    steps: ["Үүрийг вакуумдаж хийгээр дүүргээд температурыг тогтооно", "Эзлэхүүнийг шатлан багасгаж даралтыг бүртгэнэ", "Туршилтын төгсгөлд хийг газометрт гаргаж моль тоог олно", "Шат бүрийн Z-г тооцоолно", "γ-аас Tpc, Ppc-г олж корреляцийн Z-тэй харьцуулна", "Өөр температурт давтаж изотермүүдийг байгуулна"],
    params: [
      { k: "gas", n: "Хий", opts: Object.entries(GAS).map(([k, v]) => [k, v.n]), v: "ng" },
      { k: "T", n: "Баннын температур T", u: "°C", min: -20, max: 100, step: 5, v: 20 },
      { k: "dV", n: "Эзлэхүүний алхам ΔV/V", u: "%", min: 5, max: 40, step: 1, v: 18 },
      { k: "Pmax", n: "Даралтын дээд хязгаар", u: "МПа", min: 10, max: 40, step: 1, v: 40 },
      { k: "corr", n: "Z корреляци", opts: [["dak", "Дранчук–Абу-Кассем (DAK)"], ["papay", "Папай (шууд)"]], v: "dak" },
      { k: "wa", n: "Вихерт–Азизын засвар (CO₂)", bool: true, v: false },
      { k: "dp", n: "Дросселийн Δp (Ж–Т туршилт, оролт 12 МПа)", u: "МПа", min: 0, max: 10, step: 0.5, v: 5 },
    ],
    actions: [{ k: "comp", n: "Шахах (алхам)", pri: true, icon: "plus" }, { k: "exp", n: "Тэлэх (алхам)", icon: "minus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "bleed", n: "Газометрт гаргах", icon: "drop" }, { k: "jt", n: "Дросселлох (Ж–Т)", icon: "zap" }],
    chart: { x: "P, МПа", y: "Z", type: "both", series: [{ n: "хэмж.", c: "#2563eb" }, { n: "корреляц", c: "#0f172a" }], lines: [{ y: 1, n: "идеал хий Z = 1", c: "#94a3b8" }] },
    cols: ["P, МПа", "V, см³", "T, K", "Z хэмж.", "Z коррел.", "ρ, кг/м³", "Bg"],
    view: { pos: [-0.6, 7.6, 16.4], target: [-0.8, 1.7, -0.2] },
    reset() {
      Rn = rng(2717); G = gprops(); recs = []; nMeas = {}; charge = 0; jtRes = null; frostA = 0; drumA = 0; gasV = 0; fill(); X.clearRows(); X.result(null); replot();
    },
    onParam(k) {
      if (k === "gas") { G = gprops(); recs = []; nMeas = {}; X.clearRows(); X.result(null); fill(); replot(); X.note("Шинэ хийгээр үүрийг дүүргэлээ"); }
      if (k === "corr" || k === "wa") { G = gprops(); renderRows(); replot(); summarize(); }
      if (k === "T") { if (st !== "empty") { st = "eq"; tq = 0; } replot(); }
      if (k === "Pmax") replot();
    },
    onAction(k) {
      if (k === "comp") step(1); else if (k === "exp") step(-1); else if (k === "rec") record(); else if (k === "bleed") bleed();
      else if (k === "jt") {
        const Pin = 12, dp = +X.p.dp; let P = Pin, Tk = Tb; const N = 40;
        for (let i = 0; i < N; i++) { const Pm = P - dp / N / 2, dZdT = (zTrue(Pm, Tk + 1) - zTrue(Pm, Tk - 1)) / 2, Z = zTrue(Pm, Tk), cp = G.cp * (1 + 1.6 * Math.abs(1 - Z)); const mu = RG * Tk * Tk / (Pm * 1e6 * cp) * dZdT * 1e6; Tk -= mu * dp / N; P -= dp / N; }
        jtRes = { T1: Tb - TN0, T2: Tk - TN0, dT: Tb - Tk, dp, mu: dp > 0 ? (Tb - Tk) / dp : 0 }; jtT = 0;
        X.note(`Ж–Т: ${Pin} → ${(Pin - dp).toFixed(1)} МПа, ΔT = −${jtRes.dT.toFixed(2)} K (μ_JT ≈ ${jtRes.mu.toFixed(2)} K/МПа)`);
      }
    },
    tick(dt, t) {
      const sdt = dt * SPEED;
      Tb += (Tset() - Tb) * clamp(sdt / 40, 0, 1);
      if (st === "move") { ex.t += dt / 1.1; const u = ease(clamp(ex.t, 0, 1)); V = lerp(ex.V0, ex.V1, u); Tg = ex.T0 + ex.dT * u; if (ex.t >= 1) { st = "eq"; tq = 0; } }
      else if (st === "eq" || st === "idle") { Tg += (Tb - Tg) * clamp(sdt / TAUQ, 0, 1); tq += sdt; if (st === "eq" && Math.abs(Tg - Tb) < 0.1 && Math.abs(Tb - Tset()) < 0.15) { st = "idle"; X.step(0); } }
      else if (st === "bleed") { tq += dt; gasV = gasTarget * ease(clamp(tq / 4, 0, 1)); V = V; drumA = gasV / 5 * TAU; if (tq >= 4) finishBleed(); }
      // 3D
      const L1 = CL * (V / VMAX); gasC.scale.set(1, Math.max(0.01, L1), 1); piston.position.x = L1;
      prod.scale.set(1, CL + 1.4 - L1, 1);
      enc.rotation.x = -V / 8; mark.position.set(1.97, 0.12 * Math.cos(V / 8), 0.12 * Math.sin(V / 8));
      const s = st === "empty" ? { P: 0.0865, Z: 1 } : state(), dens = clamp(s.P / 30, 0, 1);
      gasM.opacity = st === "empty" ? 0.05 : 0.18 + 0.5 * dens; gasM.color.copy(X.col(ramp([[-8, "#60a5fa"], [0, "#fbbf24"], [8, "#ef4444"]], Tg - Tb)));
      water.material.color.copy(X.col(ramp([[-20, "#93c5fd"], [20, "#60a5fa"], [100, "#f59e0b"]], Tb - TN0)));
      drum.rotation.z = -drumA; gmg.set((gasV % 5)); setS(gms, `${gasV.toFixed(2)} л`);
      jtT += dt; const jtOn = jtRes && jtT < 6; frostA += ((jtOn && jtRes.T2 < 0 ? clamp(-jtRes.T2 / 15, 0.15, 0.9) : 0) - frostA) * clamp(dt * (jtOn ? 0.6 : 0.15), 0, 1); frost.material.opacity = frostA;
      jtDots.show(!!jtOn); jtDots.set(2.2); jtDots.upd(dt);
      setS(jts, jtRes ? [`T₁ ${nf(jtRes.T1, 1)}°C  T₂ ${nf(jtRes.T2, 1)}°C`, `Δp ${jtRes.dp} МПа  ΔT −${jtRes.dT.toFixed(2)} K`] : ["T₁ —  T₂ —", "Δp —"]);
      const m = st === "empty" ? { P: 0.0865, V, Tb, Tg } : { P: s.P, V, Tb, Tg };
      setS(pdev.scr, [`P ${pad(m.P.toFixed(3), 7)} МПа`, `V ${pad(V.toFixed(2), 7)} см³`, `T ${pad((Tb - TN0).toFixed(2), 6)} / ${pad((Tg - TN0).toFixed(2), 6)}°C`]);
      setS(circ.scr, `${(Tset() - TN0).toFixed(1)} °C`);
      setL(lblP, st === "empty" ? "Үүр хоосон — «Шахах» дарж дахин дүүргэнэ" : `P = ${s.P.toFixed(2)} МПа · V = ${V.toFixed(1)} см³${Math.abs(Tg - Tb) > 0.4 ? ` · ΔT = ${nfs(Tg - Tb, 1)} K ⏳` : " ✓"}`);
    },
    read() {
      if (st === "empty") return [["Үүр", "хоосон"], ["n (газометр)", nf(nMeas[charge], 4), "моль"]];
      const s = state(), P = s.P, Tk = Tb, Zc = zCorr(P, Tk), nm = nMeas[charge], Zm = nm ? P * V / (nm * RG * Tg) : null;
      const Zr = Zm ?? Zc, rho = P * 1e6 * G.M / 1000 / (Zr * RG * Tk), Bg = Zr * Tk * 0.101325 / (TN15 * P);
      const dZ = (zCorr(P * 1.02, Tk) - zCorr(P * 0.98, Tk)) / (0.04 * P), cg = 1 / P - dZ / Zr, mu = lgeVisc(Tk, rho, G.M);
      return [["P", P.toFixed(3), "МПа"], ["V", V.toFixed(2), "см³"], ["T банн / хий", `${(Tb - TN0).toFixed(2)} / ${(Tg - TN0).toFixed(2)}`, "°C"], ["n·Z = PV/RT", (P * V / (RG * Tg)).toFixed(4), "моль"], ["n", nm ? nm.toFixed(4) : "? (газометр)", nm ? "моль" : ""],
        ["Z (хэмж.)", Zm ? Zm.toFixed(4) : "—"], ["Z (корр.)", Zc.toFixed(4)], ["Ppr / Tpr", `${(P / G.co.Ppc).toFixed(2)} / ${(Tk / G.co.Tpc).toFixed(3)}`], ["Tpc / Ppc", `${G.co.Tpc.toFixed(1)} K / ${G.co.Ppc.toFixed(3)} МПа`], ["γ", G.gam.toFixed(3)],
        ["ρ", rho.toFixed(1), "кг/м³"], ["Bg", (Bg * 1000).toFixed(3), "·10⁻³ м³/ст.м³"], ["cg", cg.toFixed(4), "1/МПа"], ["μ (LGE)", mu.toFixed(4), "мПа·с"], ["Ж–Т ΔT", jtRes ? "−" + jtRes.dT.toFixed(2) : "—", "K"]];
    },
    busy: () => st === "move" || st === "bleed",
    snap: () => ({ recs: recs.map((r) => ({ P: r.P, V: r.V, T: r.T, ch: r.ch, early: r.early })), nMeas }),
    load(s) { if (!s) return; recs = (s.recs || []).map((r) => ({ P: +r.P, V: +r.V, T: +r.T, Tb: +r.T, Tg: +r.T, ch: +r.ch, early: !!r.early })); nMeas = s.nMeas || {}; renderRows(); replot(); summarize(); },
  };
  shadow(cell); shadow(mot); shadow(gm);
  return I;
};

/* ======================= pipe — магистраль хийн хоолойн гидравлик ======================= */
GE.pipe = (X) => {
  const ELEV = {
    flat: { n: "Тэгш тал (ΔH ≈ 0)", h: () => 0 },
    rise: { n: "Өгсүүр (+600 м)", h: (f) => 600 * f },
    pass: { n: "Уулын даваа (+1200 м, L-ийн 55 %-д)", h: (f) => 1200 * Math.exp(-(((f - 0.55) / 0.13) ** 2)) + 150 * f },
  };
  const elevH = (f) => (ELEV[X.p.elev] || ELEV.flat).h(clamp(f, 0, 1));
  const KT = 1.1494e-3 * TB / PB, KAP = 1.3, ETA = 0.8, ETA_GT = 0.33, U_SOIL = 3.0, CPG = 2300, MUJT = 4.5, HI = 34000;
  const SMYS = 483, FDES = 0.72, PDES = 9.8; // X70 ган, байршлын анги 1 (F = 0.72), төслийн даралт
  const wallT = (D) => Math.ceil(PDES * D / (2 * SMYS * FDES) * 2) / 2; // мм, 0.5 мм-ээр бөөрөнхийлсөн
  const maopOf = (D) => 2 * SMYS * wallT(D) * FDES / D; // Барлоу (E = T = 1)
  const PLACE = [["even", "жигд зайтай"], ["greedy", "P = P₂ min хүрэх цэгт"], ["front", "эхэн тийш шахсан (0.8·L·i/(n+1))"]];
  let placeI = 0;
  const fricF = (eq, Qe, D, G, Re, eps, E) => eq === "wey" ? 4 / (6.521 * D ** (1 / 6)) ** 2 / (E * E)
    : eq === "panA" ? 4 / (11.85 * E * (G * Qe / D) ** 0.07305) ** 2 : colebrook(Re, eps * 1e-3 / D) / (E * E);

  // тогтвортой горим: 20+ хэсэг/зай, орон нутгийн Z (Папай), T(x), өндөршил; Qd — м³/хон (ст.)
  function solve(Qd, pl) {
    const D = +X.p.D, L = +X.p.L, G = +X.p.G, P1 = +X.p.P1 * 1000, Pmin = +X.p.P2 * 1000, Tg = +X.p.Tf + TN0, n = +X.p.ns, E = +X.p.E, eps = +X.p.rough, lf = +X.p.loop / 100, eq = X.p.eq;
    pl = pl || PLACE[placeI][0];
    const co = sutton(G), M = G * MAIR, Kc = KT * D ** 2.5, Am = Math.PI * (D / 1000) ** 2 / 4, rhoN = PB * M / (RG * TB);
    const NS = Math.max(96, 24 * (n + 1)), dx = L / NS, spanN = L / (n + 1), H = (xk) => elevH(xk / L);
    const pos = []; if (pl !== "greedy") for (let i = 1; i <= n; i++) pos.push(L * i / (n + 1) * (pl === "front" ? 0.8 : 1));
    const step = (P, Tk, x) => {
      const xm = x + dx / 2, looped = lf > 0 && (xm % spanN) >= spanN * (1 - lf) - 1e-9, Qe = looped ? Qd / 2 : Qd;
      let Pm = P, P2 = P, Z = 1, f = 0.01, Re = 0;
      for (let it = 0; it < 2; it++) {
        Z = clamp(papayZ(Pm / 1000 / co.Ppc, Tk / co.Tpc), 0.55, 1.1);
        const rho = Pm * M / (Z * RG * Tk), mu = lgeVisc(Tk, rho, M) / 100; // пуаз
        Re = 0.5134 * (PB / TB) * G * Qe / (mu * D);
        f = fricF(eq, Qe, D, G, Re, eps, E);
        const dH = H(x + dx) - H(x), s = 0.0684 * G * dH / (Tk * Z), Le = Math.abs(s) > 1e-9 ? dx * (Math.exp(s) - 1) / s : dx;
        const P22 = (P * P - Qe * Qe * G * Tk * Le * Z * f / (Kc * Kc)) / Math.exp(s);
        if (!(P22 > 2500)) return null;
        P2 = Math.sqrt(P22); Pm = (P + P2) / 2;
      }
      const a = Math.PI * D / 1000 * U_SOIL * 1000 / (Math.max(Qd, 1e4) / 86400 * rhoN * CPG);
      const T2 = Tg + (Tk - Tg) * Math.exp(-a * dx) - MUJT * (P - P2) / 1000;
      const u = 14.7349 * (Qe / (D * D)) * (PB / TB) * (Z * Tk / Pm);
      return { P2, T2, Z, f, Re, u, Pm, looped };
    };
    let P = P1, Tk = Tg + 20, used = 0, LP = 0, Cp = 0, umax = 0, Zs = 0, nZ = 0, first = null, fail = null;
    const pts = [[0, P1 / 1000]], prof = [{ x: 0, P: P1, T: Tk, u: 0, Z: 1 }], st = [];
    const station = (x) => {
      const Ps = P, r = Math.max(1, P1 / Ps), ex = (KAP - 1) / KAP;
      const Z1 = papayZ(Ps / 1000 / co.Ppc, Tk / co.Tpc), Z2 = papayZ(P1 / 1000 / co.Ppc, Tk * r ** ex / co.Tpc);
      const Pw = 4.0639 * (KAP / (KAP - 1)) * (Qd / 1e6) * Tk * ((Z1 + Z2) / 2) / ETA * (r ** ex - 1);
      const Tc = Tk * (1 + (r ** ex - 1) / ETA), Td = Math.min(Tc, Tg + 20), fuel = Pw / ETA_GT * 86400 / HI;
      st.push({ x, Ps, r, Pw, Tc, Td, fuel }); pts.push([+x.toFixed(2), Ps / 1000], [+x.toFixed(2), P1 / 1000]); P = P1; Tk = Td; used++;
    };
    for (let i = 0; i < NS; i++) {
      const x = i * dx;
      if (pl !== "greedy" && used < pos.length && x >= pos[used] - dx / 2) station(x);
      let s = step(P, Tk, x);
      if (pl === "greedy" && used < n && (!s || s.P2 < Pmin) && x > 0) { station(x); s = step(P, Tk, x); }
      if (!s) { fail = x; break; }
      first ||= s;
      const vol = (s.looped ? 2 : 1) * Am * dx * 1000, Tm = (Tk + s.T2) / 2;
      LP += vol * (s.Pm / PB) * (TB / Tm) / s.Z; Cp += vol * 1000 / PB * (TB / Tm) / s.Z;
      Zs += s.Z; nZ++; umax = Math.max(umax, s.u);
      P = s.P2; Tk = s.T2;
      pts.push([+(x + dx).toFixed(2), P / 1000]); prof.push({ x: x + dx, P, T: Tk, u: s.u, Z: s.Z });
    }
    const fuel = st.reduce((a, s) => a + s.fuel, 0), Zend = papayZ(P / 1000 / co.Ppc, Tk / co.Tpc);
    const ok = !fail && P >= Pmin - 0.5 && st.every((s) => s.Ps >= Pmin - 0.5);
    return { Qd, ok, fail, pts, prof, st, Pend: fail ? NaN : P, Tend: Tk, LP, Cp, umax, Zavg: nZ ? Zs / nZ : 1, Re: first?.Re, f: first?.f, fuelPct: fuel / Qd * 100,
      rhoEnd: P * M / (Zend * RG * Tk), Pw: st.reduce((a, s) => a + s.Pw, 0), D, L, maop: maopOf(D), t: wallT(D), pl };
  }
  function capacity(pl) { let lo = 1e4, hi = 8e8; if (!solve(lo, pl).ok) return 0; for (let i = 0; i < 34; i++) { const m = Math.sqrt(lo * hi); if (solve(m, pl).ok) lo = m; else hi = m; } return lo; }

  /* ---- 3D: трассын зурвас ---- */
  const X0 = -7.3, XW = 14.6, ZC = -1.05, TD = 2.5, NX = 140, NZ = 8, YS = 1.4 / 1000;
  const hY = (f) => 0.3 + elevH(f) * YS;
  const sx = (f) => X0 + XW * clamp(f, 0, 1);
  const tg = new T.PlaneGeometry(XW, TD, NX, NZ); tg.rotateX(-Math.PI / 2);
  const tcol = new Float32Array(tg.attributes.position.count * 3); tg.setAttribute("color", new T.BufferAttribute(tcol, 3));
  const tmat = own(X, "#ffffff", { r: 0.95, flat: true }); tmat.vertexColors = true;
  const terr = new T.Mesh(tg, tmat); terr.position.set(X0 + XW / 2, 0, ZC); terr.receiveShadow = true; X.g.add(terr);
  X.tag(terr, "Трассын газрын гадаргуу (өндөршил ×≈140 өсгөсөн)");
  const tbase = X.box(XW, 0.26, TD, "#7c5a3a", { r: 0.95 }); X.add(tbase, X0 + XW / 2, 0, ZC);
  const Rt = rng(911), tnz = Array.from({ length: tg.attributes.position.count }, () => Rt());
  function shapeTerrain() {
    const p = tg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), f = (x + XW / 2) / XW, e = clamp((1 - Math.abs(z) / (TD / 2)) * 2.4, 0, 1), sm = e * e * (3 - 2 * e);
      const H = elevH(f), y = 0.26 + (hY(f) - 0.26 + 0.035 * tnz[i] + 0.04 * Math.sin(x * 2.1 + z * 3.3) * (H > 300 ? 2 : 1)) * sm;
      p.setY(i, y);
      _c.copy(X.col(ramp([[0, "#7d9b52"], [250, "#a39462"], [700, "#8b8378"], [1050, "#b9b4ad"], [1250, "#f1f5f9"]], H + 120 * (tnz[i] - 0.5))));
      tcol[i * 3] = _c.r; tcol[i * 3 + 1] = _c.g; tcol[i * 3 + 2] = _c.b;
    }
    p.needsUpdate = true; tg.attributes.color.needsUpdate = true; tg.computeVertexNormals();
  }
  const pipeMat = X.mat("#d9a91a", { m: 0.35, r: 0.45 }); pipeMat.userData.keep = true;
  let pipeMesh = null, fdots = null, pathPts = [];
  const PZ = ZC + 0.3;
  function buildPipe() {
    if (pipeMesh) kill(pipeMesh); if (fdots) kill(fdots.mesh);
    pathPts = []; for (let i = 0; i <= 70; i++) { const f = i / 70; pathPts.push([sx(f), hY(f) + 0.07, PZ]); }
    const r = 0.035 + +X.p.D / 1420 * 0.05;
    pipeMesh = X.tube(pathPts, r, pipeMat, { seg: 200 }); X.g.add(pipeMesh); X.tag(pipeMesh, "Магистраль хоолой (газрын хөрсөнд/дээр), шар өнгө — хийн шугам");
    fdots = flowDots(X, pathPts, 70, r * 0.9, "#60a5fa"); fdots.set(dotSpd, dotCol);
  }
  // урсгалын цэгүүд: хурд ∝ u(x), өнгө ∝ P(x)
  const dotSpd = (s) => { if (!S) return 0; if (tr && s < 0.05) return 0.1; const pr = S.prof, pp = pr[Math.min(pr.length - 1, Math.round(s * (pr.length - 1)))]; return 0.08 + (pp?.u || 0) * 0.06; };
  const dotCol = (s) => { const P = Pat(s * +X.p.L) - (tr ? tr.dP : 0), a = Math.min(+X.p.P2, +X.p.P1 - 0.1); return Number.isFinite(P) ? ramp([[a * 0.7, "#f97316"], [a, "#facc15"], [+X.p.P1, "#38bdf8"]], P) : "#ef4444"; };
  // компрессорын станцууд (эхний + 8 хүртэл завсрын)
  const plumeM = own(X, "#e2e8f0", { op: 0.28, r: 1 });
  const stations = [];
  for (let i = 0; i < 9; i++) {
    const g = new T.Group(); X.g.add(g);
    const bld = X.rbox(0.95, 0.55, 0.62, 0.04, i ? "#e2e8f0" : "#dbeafe", { r: 0.6 }); g.add(bld);
    const roof = X.box(1.0, 0.06, 0.68, "#475569", { r: 0.5 }); roof.position.y = 0.55; g.add(roof);
    const stack = X.cyl(0.05, 0.065, 0.62, "#6b7280", { m: 0.5 }); stack.position.set(0.32, 0.6, -0.12); g.add(stack);
    const cool = X.box(0.62, 0.22, 0.34, "#94a3b8", { m: 0.4 }); cool.position.set(-0.18, 0, -0.58); g.add(cool);
    const fans = [-0.15, 0.15].map((dx) => { const f = new T.Group(); f.position.set(-0.18 + dx, 0.235, -0.58); g.add(f); for (let k = 0; k < 3; k++) { const b = X.box(0.2, 0.012, 0.04, "#1f2937"); b.rotation.y = k / 3 * Math.PI; f.add(b); } return f; });
    const puffs = [0, 1, 2].map((k) => { const s = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), plumeM); s.renderOrder = 3; g.add(s); return s; });
    const scr = [-0.3, -0.1].map((dz) => { const v = X.cyl(0.07, 0.07, 0.42, "#64748b", { m: 0.6 }); v.position.set(-0.42, 0, 0.36 + dz); g.add(v); return v; });
    X.tag(bld, i ? `КС-${i + 1}: компрессорын станц (хийн турбин + төвөөс зугтах компрессор, агаарын хөргөгч, тоос баригч)` : "ГКС-1: эхний компрессорын станц (шугамын эхлэл, P₁)");
    shadow(g); stations.push({ g, fans, puffs, scr, lbl: X.label(i ? `КС-${i + 1}` : "ГКС-1", [0, 0, 0]), ph: i * 0.37 });
  }
  // шугамын хаалт + манометрийн багана (6)
  const VF = [1 / 12, 3 / 12, 5 / 12, 7 / 12, 9 / 12, 11 / 12];
  const posts = VF.map((f, i) => {
    const g = new T.Group(); X.g.add(g);
    const post = X.cyl(0.03, 0.035, 0.9, "#64748b", { m: 0.5 }); post.position.set(0, 0, 0.42); g.add(post);
    const gg = gauge(X, { r: 0.2, max: 12, unit: "МПа", red: PDES, dec: 0 }); gg.g.position.set(0, 1.08, 0.44); g.add(gg.g);
    const vb = X.box(0.16, 0.16, 0.16, "#1f6fb2", { m: 0.4 }); vb.position.set(0, 0.0, 0.0); g.add(vb);
    const st_ = X.cyl(0.02, 0.02, 0.22, "#9aa3ad"); st_.position.set(0, 0.16, 0); g.add(st_);
    const hw = new T.Mesh(new T.TorusGeometry(0.08, 0.014, 6, 16), X.mat("#dc2626")); hw.rotation.x = Math.PI / 2; hw.position.set(0, 0.38, 0); g.add(hw);
    X.tag(vb, `Шугамын хаалт №${i + 1} (бөмбөлгөн, автомат хаах механизмтай)`); X.tag(gg.g, `Даралтын заагч ${i + 1} — x ≈ ${(f * 100).toFixed(0)} % L`);
    return { g, gg, f };
  });
  // курсор (x)
  const cur = X.cyl(0.0, 0.12, 0.3, own(X, "#e11d48", { e: "#e11d48", ei: 0.5 })); cur.rotation.x = Math.PI; X.g.add(cur);
  // стенд: Ø25 мм × 50 м ороомог, 6 даралтын цэг
  const BZ = 2.15, bench = new T.Group(); X.add(bench, -2.5, 0, BZ);
  const btop = X.rbox(7.2, 0.1, 1.5, 0.03, "#cbd5e1", { r: 0.6 }); btop.position.y = 0; bench.add(btop);
  const coil = helix(X, 0.5, 0.9, 9, 0.045, "#94a3b8", { y0: 0.15 }); coil.position.set(-1.6, 0, 0); bench.add(coil);
  const spool = X.cyl(0.42, 0.42, 1.05, "#475569", { m: 0.3 }); spool.position.set(-1.6, 0.1, 0); bench.add(spool);
  X.tag(coil, "Стенд: Ø25 мм × 50 м ороомог хоолой (агаар), 6 даралтын цэг (0, 10, … 50 м)");
  const air = bottle(X, { c: "#1f2937", h: 2.2, r: 0.26, label: "Агаар", reg: true }); air.g.position.set(-3.2, 0.1, -0.2); bench.add(air.g);
  const bpanel = X.rbox(2.6, 1.0, 0.08, 0.03, "#f8fafc", { r: 0.5 }); bpanel.position.set(1.35, 0.55, -0.3); bench.add(bpanel);
  const bgs = [0, 1, 2, 3, 4, 5].map((i) => { const gg = gauge(X, { r: 0.17, max: 700, unit: "кПа", dec: 0 }); gg.g.position.set(0.3 + i * 0.42, 1.05, -0.2); bench.add(gg.g); return gg; });
  X.tag(bpanel, "Манометрийн багана: 6 цэгийн абсолют даралт, кПа");
  const rota = X.cyl(0.07, 0.07, 0.9, own(X, "#e0f2fe", { op: 0.35 }), { open: true }); rota.position.set(3.15, 0.15, 0.1); bench.add(rota);
  const flo = X.cyl(0.055, 0.03, 0.06, "#dc2626"); flo.position.set(3.15, 0.3, 0.1); bench.add(flo); X.tag(rota, "Ротаметр — стендийн зарцуулалт");
  bench.add(X.tube([[-3.2, 2.45, 0.2], [-2.6, 1.4, 0.3], [-2.1, 1.0, 0.3]], 0.025, "#94a3b8", { m: 0.7 }));
  bench.add(X.tube([[-1.1, 0.3, 0.3], [0.0, 0.5, 0.2], [2.6, 0.4, 0.2], [3.15, 0.15, 0.1]], 0.025, "#94a3b8", { m: 0.7 }));
  for (let i = 0; i < 6; i++) bench.add(X.tube([[-1.6 + Math.cos(i) * 0.5, 0.2 + i * 0.14, Math.sin(i) * 0.5], [-0.6, 0.7, -0.1], [0.3 + i * 0.42, 0.95, -0.25]], 0.01, "#334155"));
  shadow(bench);
  const lblMain = X.label("", [0, 3.2, ZC], { cls: "big" }); X.label("Стенд (агаар)", [-2.5, 1.6, BZ]);

  /* ---- төлөв ---- */
  let S = null, cap = 0, benchM = null, tr = null, recs = [], Rb = rng(4401), anim = 0, flowK = 0;
  const benchRun = () => {
    const P1 = 600, P2 = 250, Lb = 50, Db = 25, Tb_ = 293.15, xs = [0, 10, 20, 30, 40, 50];
    const Kc = KT * Db ** 2.5; let f = 0.02, Q = 0; for (let i = 0; i < 6; i++) { Q = Kc * Math.sqrt((P1 * P1 - P2 * P2) / (1 * Tb_ * Lb / 1000 * 1 * f)); const Re = 0.5134 * (PB / TB) * Q / (1.8e-4 * Db); f = colebrook(Re, 1.5e-3 / Db); }
    return { xs, P1, P2, Q, f, meas: xs.map((x) => Math.sqrt(P1 * P1 - (P1 * P1 - P2 * P2) * x / Lb) * (1 + 0.005 * gss(Rb) * (x ? 1 : 0.2))) };
  };
  const Pat = (xk) => { if (!S) return NaN; const pr = S.prof; let i = 1; while (i < pr.length - 1 && pr[i].x < xk) i++; const a = pr[i - 1], b = pr[i]; if (!b) return a.P / 1000; return lerp(a.P, b.P, clamp((xk - a.x) / ((b.x - a.x) || 1), 0, 1)) / 1000; };
  function recompute(full) {
    S = solve(+X.p.Q * 1e6);
    if (full !== false) cap = capacity();
    replot();
    const L = +X.p.L;
    stations.forEach((s, i) => {
      const on = i === 0 || i <= S.st.length, xs = i === 0 ? 0 : S.st[i - 1]?.x, f = (xs || 0) / L;
      s.g.visible = on; s.lbl.show(on); if (!on) return;
      s.g.position.set(sx(f) + (i === 0 ? 0.2 : 0), hY(f) - 0.02, PZ - 0.62); s.lbl.pos = [s.g.position.x, s.g.position.y + 1.4, s.g.position.z];
    });
  }
  function replot() {
    if (X.p.chartv === "bench") {
      X.chartCfg({ x: "x/L", y: "P/P₁", type: "both", logy: false, yr: [0.3, 1.02], xr: [0, 1], lines: [], series: [{ n: "Парабол √(1 − (1 − (P₂/P₁)²)·x/L)", c: "#2563eb" }, { n: "Шугаман (буруу таамаг)", c: "#94a3b8" }, { n: "Стенд (хэмж.)", c: "#e11d48" }] });
      const r = 250 / 600, th = [], li = []; for (let i = 0; i <= 25; i++) { const x = i / 25; th.push([x, +Math.sqrt(1 - (1 - r * r) * x).toFixed(4)]); li.push([x, +(1 - (1 - r) * x).toFixed(4)]); }
      X.plotSet(0, th); X.plotSet(1, li); X.plotSet(2, benchM ? benchM.xs.map((x, i) => [x / 50, +(benchM.meas[i] / 600).toFixed(4)]) : []);
      return;
    }
    const maop = maopOf(+X.p.D);
    X.chartCfg({ x: "зай, км", y: "даралт, МПа  ·  u/2, м/с", type: "line", logy: false, xr: [0, +X.p.L], yr: [0, 13],
      lines: [{ y: +maop.toFixed(2), n: `MAOP ${maop.toFixed(2)}`, c: "#e11d48" }, { y: +X.p.P2, n: "P₂ min", c: "#f59e0b" }, { x: Math.min(+X.p.xc, +X.p.L), n: "x", c: "#64748b" }],
      series: [{ n: "P(x)", c: "#2563eb" }, { n: "u/2, м/с", c: "#16a34a" }, { n: "хангамж зогссоноос 2 ц дараа", c: "#94a3b8" }] });
    X.plotSet(0, S.pts.map(([x, p]) => [x, +p.toFixed(4)]));
    X.plotSet(1, S.prof.filter((_, i) => i % 3 === 1).map((p) => [+p.x.toFixed(1), +(p.u / 2).toFixed(3)]));
    X.plotSet(2, tr && tr.t >= 2 ? S.pts.map(([x, p]) => [x, +(p - tr.dP).toFixed(4)]) : []);
  }
  function report() {
    if (!S) return;
    const D = +X.p.D, c12 = (() => { const D0 = X.p.D; X.p.D = D * 1.2; const c = capacity(); X.p.D = D0; return c; })();
    const st = S.st.map((s, i) => `КС-${i + 2}: ${s.x.toFixed(0)} км, r = ${s.r.toFixed(2)}, ${(s.Pw / 1000).toFixed(1)} МВт`).join("; ");
    X.result(`Нэвтрүүлэх чадвар (P₁ = ${X.p.P1} МПа, P₂ ≥ ${X.p.P2} МПа, ${S.st.length} завсрын станц, «${PLACE[placeI][1]}»): <b>${(cap / 1e6).toFixed(1)} сая м³/хон</b> (${(cap * 365 / 1e9).toFixed(1)} тэрбум м³/жил). ` +
      (S.ok ? `Q = ${X.p.Q} сая м³/хон-д төгсгөлийн даралт <b>${(S.Pend / 1000).toFixed(2)} МПа</b>, T = ${(S.Tend - TN0).toFixed(1)} °C. ` : `⚠️ Q = ${X.p.Q} сая м³/хон нь чадвараас их — ${S.fail != null ? `x ≈ ${S.fail.toFixed(0)} км-т даралт тэглэнэ` : "төгсгөлийн/сорох даралт P₂ min-ээс бага"}. `) +
      (st ? `${st}; нийт ${(S.Pw / 1000).toFixed(1)} МВт, түлшний хий ${S.fuelPct.toFixed(2)} %. ` : "") +
      `Line pack = <b>${(S.LP / 1e6).toFixed(1)} сая м³</b>; u<sub>max</sub> = ${S.umax.toFixed(1)} м/с (эрозийн 122/√ρ = ${(122 / Math.sqrt(S.rhoEnd)).toFixed(1)} м/с). ` +
      `D-г 20 %-иар томруулахад чадвар ×${(c12 / cap).toFixed(2)} (D<sup>2.5</sup> → ×${(1.2 ** 2.5).toFixed(2)}).`);
  }
  function record() {
    if (!S) return;
    recs.push({ D: +X.p.D, Q: +X.p.Q, P1: +X.p.P1, P2: S.Pend / 1000, n: S.st.length, Pw: S.Pw / 1000, LP: S.LP / 1e6, u: S.umax, loop: +X.p.loop });
    const r = recs[recs.length - 1];
    X.row([r.D, r.Q, r.P1, Number.isFinite(r.P2) ? +r.P2.toFixed(3) : "—", r.n + (r.loop ? ` (+лупинг ${r.loop} %)` : ""), +r.Pw.toFixed(2), +r.LP.toFixed(2), +r.u.toFixed(1)]);
    X.step(4); if (new Set(recs.map((q) => `${q.D}|${q.n}|${q.loop}`)).size >= 2) X.step(5);
    X.sync();
  }

  const I = {
    title: "Хийн дамжуулалт: магистраль хоолойн нэвтрүүлэх чадвар, даралтын профайл, компрессорын станц, хоолой дахь нөөц (line pack)",
    goal: "Магистраль хийн хоолойн <b>нэвтрүүлэх чадварыг</b> ерөнхий урсгалын тэгшитгэл (Веймут, Панхэндл, Коулбрук)-ээр тооцоолж, уртын дагуух <b>даралтын параболлаг профайл</b>-ыг байгуулах; компрессорын станцын тоо, байршил, шахалтын харьцаа, чадлыг сонгох; <b>line pack</b>, хурдны хязгаар, зэрэгцээ шугам (лупинг), өндөршил, газрын температурын нөлөөг үнэлэх.",
    kit: ["Хоолойн трассын макет (тал/уулын профайл)", "Компрессорын станцууд, шугамын хаалтууд", "Даралт, температур, зарцуулалтын хэмжүүр", "Агаараар ажилладаг жижиг хоолойн стенд (Ø25 мм × 50 м ороомог, даралтын 6 цэг)", "Тооцооны программ"],
    theory: "<p><b>Ерөнхий урсгалын тэгшитгэл</b> (SI, Menon): Q = 1.1494·10⁻³·(T<sub>b</sub>/P<sub>b</sub>)·[(P₁² − e<sup>s</sup>·P₂²)/(G·T<sub>f</sub>·L<sub>e</sub>·Z·f)]<sup>0.5</sup>·D<sup>2.5</sup> (Q — м³/хон ст., P — кПа, T — K, L — км, D — мм). Өндөршил: s = 0.0684·G·ΔH/(T<sub>f</sub>·Z), L<sub>e</sub> = L·(e<sup>s</sup> − 1)/s.</p>" +
      "<p><b>Үрэлт:</b> Коулбрук 1/√f = −2·lg(e/(3.7D) + 2.51/(Re·√f)); Веймут F = 6.521·D<sup>1/6</sup>; Панхэндл A F = 11.85·E·(G·Q/D)<sup>0.07305</sup>; f = 4/F². Re = 0.5134·(P<sub>b</sub>/T<sub>b</sub>)·G·Q/(μ·D) (μ — пуаз). Ашигт үйлийн коэффициент E нь Q-г E дахин бууруулна.</p>" +
      "<p><b>Профайл:</b> P(x) = √(P₁² − (P₁² − P₂²)·x/L) — шугаман биш: уналтын ихэнх нь нам даралтын төгсгөлд. Дундаж даралт P<sub>avg</sub> = (2/3)·(P₁ + P₂ − P₁·P₂/(P₁ + P₂)). <b>Line pack</b> V<sub>b</sub> = (πD²/4)·L·(P<sub>avg</sub>/P<sub>b</sub>)·(T<sub>b</sub>/T<sub>avg</sub>)/Z<sub>avg</sub>.</p>" +
      "<p><b>Хурд:</b> u = 14.7349·(Q/D²)·(P<sub>b</sub>/T<sub>b</sub>)·(Z·T/P), м/с; эрозийн хурд u<sub>max</sub> = 122/√ρ (50 %-иас бага, ихэвчлэн ≤ 20 м/с). <b>Компрессорын чадал:</b> P = 4.0639·(k/(k − 1))·Q[сая м³/хон]·T₁·((Z₁ + Z₂)/2)·(1/η<sub>a</sub>)·[r<sup>(k−1)/k</sup> − 1] кВт.</p>" +
      "<p><b>Лупинг</b> (ижил D-тэй зэрэгцээ шугам): эквивалент диаметр D<sub>e</sub> = D·2<sup>1/2.5</sup> ≈ 1.32·D. <b>Температур:</b> T(x) = T<sub>g</sub> + (T₁ − T<sub>g</sub>)·e<sup>−a·x</sup> (+ Ж–Т хөргөлт ≈ 4.5 K/МПа), a = π·D·U/(ṁ·c<sub>p</sub>). <b>MAOP</b> = 2·S·t·F·E·T/D (Барлоу).</p>" +
      "<p><b>Санамж:</b> чадвар D<sup>2.5</sup>-тай пропорциональ — 20 % том хоолой ≈ 58 % их хий дамжуулна. Даралт бага болохоос өмнө дахин шахах нь эрчим хүч хэмнэнэ.</p>",
    safety: "Хамгийн их зөвшөөрөгдөх ажлын даралт (MAOP = 2·S·t·F·E·T/D, Барлоу) хэтрүүлэхгүй; шугамын хаалт, таслах хавхлага; хийн алдагдал — тэсрэх аюул; хамгаалалтын бүс.",
    steps: ["Хоолойн диаметр, урт, эхний даралт, хийн шинжийг оруулна", "Төгсгөлийн шаардлагатай даралтад нэвтрүүлэх чадварыг тооцоолно", "Даралтын профайлыг байгуулж стендийн хэмжилттэй тулгана", "Шаардлагатай зарцуулалтад компрессорын станцуудыг байрлуулж харьцаа, чадлыг тогтооно", "Line pack, хурдыг шалгана", "Диаметр томруулах / лупинг / станц нэмэх хувилбарыг харьцуулна"],
    params: [
      { k: "D", n: "Дотоод диаметр D", u: "мм", min: 300, max: 1420, step: 10, v: 1020 },
      { k: "rough", n: "Ханын барзгаршил e", u: "мкм", min: 5, max: 50, step: 1, v: 15 },
      { k: "L", n: "Урт L", u: "км", min: 50, max: 1000, step: 10, v: 480 },
      { k: "P1", n: "Эхний (шахах) даралт P₁", u: "МПа", min: 4, max: 12, step: 0.1, v: 7.4 },
      { k: "P2", n: "Төгсгөлийн хамгийн бага даралт P₂ min", u: "МПа", min: 2, max: 6, step: 0.1, v: 4.5 },
      { k: "G", n: "Харьцангуй нягт G", min: 0.55, max: 0.75, step: 0.01, v: 0.6 },
      { k: "Tf", n: "Газрын (урсгалын) температур Tf", u: "°C", min: -5, max: 40, step: 1, v: 10 },
      { k: "Q", n: "Зарцуулалт Q", u: "сая м³/хон", min: 1, max: 150, step: 1, v: 40 },
      { k: "ns", n: "Завсрын компрессорын станц n", min: 0, max: 8, step: 1, v: 2 },
      { k: "elev", n: "Өндөршлийн профайл", opts: Object.entries(ELEV).map(([k, v]) => [k, v.n]), v: "flat" },
      { k: "eq", n: "Үрэлтийн тэгшитгэл", opts: [["col", "Коулбрук–Уайт"], ["wey", "Веймут"], ["panA", "Панхэндл A"]], v: "col" },
      { k: "E", n: "Хоолойн ашигт үйл E", min: 0.85, max: 1, step: 0.01, v: 0.95 },
      { k: "loop", n: "Лупингийн урт (зай бүрийн төгсгөлд)", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "xc", n: "Курсор x (даралт унших)", u: "км", min: 0, max: 1000, step: 5, v: 240 },
      { k: "chartv", n: "График", opts: [["prof", "Даралтын профайл P(x), хурд"], ["bench", "Стенд: P/P₁ – x/L"]], v: "prof" },
    ],
    actions: [{ k: "calc", n: "Тооцоолох", pri: true, icon: "bolt" }, { k: "place", n: "Станц байрлуулах (арга солих)", icon: "plus" }, { k: "bench", n: "Стенд хэмжих", icon: "play" }, { k: "stop", n: "Хангамж 2 ц зогсоох (line pack)", icon: "minus" }, { k: "preset", n: "Жишээ: транзит шугам 960 км", icon: "check" }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }],
    chart: { x: "зай, км", y: "даралт, МПа", type: "line", series: [{ n: "P(x)", c: "#2563eb" }] },
    cols: ["D, мм", "Q, сая м³/хон", "P1", "P2, МПа", "Станц", "Чадал, МВт", "Line pack, сая м³", "u max, м/с"],
    view: { pos: [0.2, 9.6, 16.2], target: [0, 1.0, -0.2] },
    reset() { Rb = rng(4401); benchM = null; tr = null; recs = []; placeI = 0; shapeTerrain(); buildPipe(); recompute(); X.clearRows(); X.result(null); bgs.forEach((g) => g.set(101)); },
    onParam(k) {
      if (k === "elev") { shapeTerrain(); buildPipe(); }
      if (k === "D") buildPipe();
      if (k === "chartv" || k === "xc") { replot(); return; }
      tr = null; recompute();
    },
    onAction(k) {
      if (k === "calc") { recompute(); report(); X.step(0); X.step(1); if (S.st.length) X.step(3); }
      else if (k === "place") { placeI = (placeI + 1) % PLACE.length; recompute(); X.note(`Станцын байршил: ${PLACE[placeI][1]}`); if (+X.p.ns > 0) X.step(3); }
      else if (k === "bench") {
        benchM = benchRun(); X.setParam("chartv", "bench"); replot(); X.step(2);
        const lin = benchM.meas[2] / 600, par = Math.sqrt(1 - (1 - (250 / 600) ** 2) * 0.4);
        X.note(`Стенд: Q ≈ ${(benchM.Q / 1440).toFixed(2)} м³/мин (ст.), f = ${benchM.f.toFixed(4)}; x = 20 м-т P/P₁ = ${lin.toFixed(3)} (парабол ${par.toFixed(3)}, шугаман ${(1 - (1 - 250 / 600) * 0.4).toFixed(3)})`);
      }
      else if (k === "stop") { if (!S?.ok) { X.note("Эхлээд тогтвортой горимыг хангах (Q ≤ чадвар)", true); return; } tr = { t: 0, dP: 0, rate: S.Qd / 24 / S.Cp }; X.note("Эхний станцын оролт хаагдлаа — хэрэглэгч Q-г авсаар: line pack буурна"); }
      else if (k === "preset") { [["L", 960], ["D", 1420], ["Q", 137], ["P1", 9.8], ["P2", 5.5], ["ns", 4], ["elev", "rise"], ["G", 0.58], ["Tf", 2]].forEach(([p, v]) => X.setParam(p, v)); shapeTerrain(); buildPipe(); tr = null; recompute(); report(); X.note("Жишээ өгөгдөл: Монголын нутгаар дамжих транзит шугам ≈ 960 км, D 1420 мм, 50 тэрбум м³/жил (137 сая м³/хон)"); }
      else if (k === "rec") record();
    },
    tick(dt, t) {
      anim += dt;
      if (tr && tr.t < 2) { tr.t = Math.min(2, tr.t + dt * 0.25); tr.dP = tr.rate * tr.t; if (tr.t >= 2) { replot(); const tz = (S.Pend / 1000 - +X.p.P2) / tr.rate; X.note(`2 цагийн дараа даралт ≈ ${tr.dP.toFixed(2)} МПа-аар буурлаа; P₂ min хүртэл ≈ ${Math.max(0, tz).toFixed(1)} ц (C = ${(S.Cp / 1e6).toFixed(2)} сая м³/МПа)`); } }
      const dP = tr ? tr.dP : 0, L = +X.p.L;
      posts.forEach((p) => { const f = p.f, P = Pat(f * L) - dP; p.g.position.set(sx(f), hY(f), PZ); p.gg.set(Number.isFinite(P) ? P : 0); });
      stations.forEach((s, i) => { if (!s.g.visible) return; const on = !(tr && i === 0); s.fans.forEach((f) => (f.rotation.y += dt * (on ? 14 : 2)));
        s.puffs.forEach((p, k) => { const ph = (anim * 0.5 + k / 3 + s.ph) % 1; p.position.set(0.32 + ph * 0.2, 1.25 + ph * 0.9, -0.12); const sc = on ? 0.5 + ph * 1.6 : 0.01; p.scale.setScalar(sc); }); });
      if (fdots && S) fdots.upd(dt);
      const xc = Math.min(+X.p.xc, L), fc = xc / L; cur.position.set(sx(fc), hY(fc) + 0.62, PZ);
      if (benchM) benchM.meas.forEach((p, i) => bgs[i].set(p)); flo.position.y = benchM ? 0.72 : 0.22;
      setL(lblMain, S ? (S.ok ? `Q = ${X.p.Q} сая м³/хон · P₂ = ${((S.Pend / 1000) - dP).toFixed(2)} МПа · чадвар ${(cap / 1e6).toFixed(1)}` : `Q > чадвар (${(cap / 1e6).toFixed(1)} сая м³/хон) ⚠️`) + (tr && tr.t < 2 ? ` · хангамж зогссон ${tr.t.toFixed(1)} ц` : "") : "");
    },
    read() {
      if (!S) return [];
      const L = +X.p.L, xc = Math.min(+X.p.xc, L), dP = tr ? tr.dP : 0, out = [
        ["Нэвтрүүлэх чадвар", (cap / 1e6).toFixed(2), "сая м³/хон"], ["P₂ (төгсгөл)", S.ok || Number.isFinite(S.Pend) ? ((S.Pend / 1000) - dP).toFixed(3) : "—", "МПа"],
        [`P(x = ${xc.toFixed(0)} км)`, nf(Pat(xc) - dP, 3), "МПа"], ["Re (эхэнд)", S.Re ? S.Re.toExponential(2) : "—"], ["f (Дарси)", S.f ? S.f.toFixed(5) : "—"], ["Z дундаж", S.Zavg.toFixed(3)],
        ["u max", S.umax.toFixed(1), "м/с"], ["u эрозийн 122/√ρ", (122 / Math.sqrt(S.rhoEnd)).toFixed(1), "м/с"], ["Line pack", (S.LP / 1e6).toFixed(2), "сая м³"], ["T төгсгөл", (S.Tend - TN0).toFixed(1), "°C"]];
      S.st.slice(0, 4).forEach((s, i) => out.push([`КС-${i + 2} (${s.x.toFixed(0)} км)`, `r ${s.r.toFixed(2)} · ${(s.Pw / 1000).toFixed(1)}`, "МВт"]));
      out.push(["Түлшний хий", S.fuelPct.toFixed(2), "% Q"], ["t хана / MAOP", `${S.t} мм / ${S.maop.toFixed(2)}`, "МПа"], ["MAOP шалгалт", +X.p.P1 <= S.maop ? "✓ P₁ ≤ MAOP" : "✗ P₁ > MAOP"]);
      return out;
    },
    busy: () => !!(tr && tr.t < 2),
    snap: () => ({ placeI, bench: benchM ? benchM.meas : null }),
    load(s) { if (!s) return; placeI = s.placeI || 0; if (s.bench) { benchM = benchRun(); benchM.meas = s.bench; } recompute(); },
  };
  return I;
};

/* ======================= reg — ГРС/ГРП: даралт тохируулах, хэмжих станц ======================= */
GE.reg = (X) => {
  const PATM = 0.87, RHON = 0.73, MG = 16.4, CPG = 2.2, MUG = 1.1e-5; // бар (Улаанбаатар), кг/Нм³, г/моль, кДж/кг·K, Па·с
  const REG = { spring: { n: "Шууд үйлчлэлтэй пружинт", lk: 0.08, dr: 0.15 }, pilot: { n: "Пилот удирдлагатай", lk: 0.04, dr: 0.02 } };
  const TURB = { 50: { g: "G65", qmax: 100 }, 100: { g: "G400", qmax: 650 }, 150: { g: "G1000", qmax: 1600 } }; // м³/ц (ажлын), 1:20
  // EN 334: Q (Нм³/ц), P — бар абс; критик бус P₂ > 0.5·P₁: Q = 514·Kv·√(ΔP·P₂/(ρn·T₁)); критик: Q = 257·Kv·P₁/√(ρn·T₁)
  const qKv = (Kv, Pa, Pb, Tk) => (!(Kv > 0) || Pa <= Pb) ? 0 : Pb > 0.5 * Pa ? 514 * Kv * Math.sqrt((Pa - Pb) * Pb / (RHON * Tk)) : 257 * Kv * Pa / Math.sqrt(RHON * Tk);
  const muJT = (Pbar, Tk) => 0.5 * (283 / Tk) ** 2.2 * Math.max(0.3, 1 - 0.004 * Pbar); // K/бар (бодит хий, ойролцоо)
  const jtDrop = (Pa, Pb, Tk) => { let T_ = Tk; const N = 12, dp = (Pa - Pb) / N; for (let i = 0; i < N; i++) T_ -= muJT(Pa - (i + 0.5) * dp, T_) * dp; return Tk - T_; };
  // ISO 5167-2 Ридер-Харрис/Галлахер, фланцан цорго (L₁ = L₂′ = 25.4/D)
  function rhgC(b, ReD, Dmm) {
    const L1 = 25.4 / Dmm, M2 = 2 * L1 / (1 - b), A = (19000 * b / ReD) ** 0.8, b4 = b ** 4;
    let C = 0.5961 + 0.0261 * b * b - 0.216 * b ** 8 + 0.000521 * (1e6 * b / ReD) ** 0.7 + (0.0188 + 0.0063 * A) * b ** 3.5 * (1e6 / ReD) ** 0.3
      + (0.043 + 0.080 * Math.exp(-10 * L1) - 0.123 * Math.exp(-7 * L1)) * (1 - 0.11 * A) * (b4 / (1 - b4)) - 0.031 * (M2 - 0.8 * M2 ** 1.1) * b ** 1.3;
    if (Dmm < 71.12) C += 0.011 * (0.75 - b) * (2.8 - Dmm / 25.4);
    return C;
  }
  const epsOf = (b, p1, dp, kap = 1.3) => 1 - (0.351 + 0.256 * b ** 4 + 0.93 * b ** 8) * (1 - (Math.max(0.05, (p1 - dp) / p1)) ** (1 / kap));
  const orif = (b, Dmm) => { const d = b * Dmm / 1000; return { Ad: Math.PI / 4 * d * d, E: 1 / Math.sqrt(1 - b ** 4) }; };
  function dpOf(qm, b, Dmm, p1, rho, bias) { const { Ad, E } = orif(b, Dmm), ReD = Math.max(500, 4 * qm / (Math.PI * MUG * Dmm / 1000)); let dp = 100;
    for (let i = 0; i < 8; i++) { const C = rhgC(b, ReD, Dmm) * (1 + bias), e = epsOf(b, p1, dp); dp = (qm / (C * E * e * Ad)) ** 2 / (2 * rho); } return { dp, ReD }; }
  function qmOf(dp, b, Dmm, p1, rho) { const { Ad, E } = orif(b, Dmm); let qm = 0.1, C = 0.6;
    for (let i = 0; i < 10; i++) { const ReD = Math.max(500, 4 * qm / (Math.PI * MUG * Dmm / 1000)); C = rhgC(b, ReD, Dmm); qm = C * E * epsOf(b, p1, dp) * Ad * Math.sqrt(2 * Math.max(dp, 0) * rho); } return { qm, C }; }

  /* ---- 3D: блок-станц (skid) ---- */
  const PY = 1.55, R1 = 0.09, r2 = () => 0.1 + +X.p.Dm / 150 * 0.06;
  const skid = X.box(15.6, 0.18, 2.9, "#475569", { m: 0.4, r: 0.5 }); X.add(skid, 0, 0, 0);
  [-1.35, 1.35].forEach((z) => { X.add(X.box(15.4, 0.06, 0.06, "#facc15", { r: 0.5 }), 0, 1.0, z); for (let x = -7.4; x <= 7.5; x += 2.45) X.add(X.cyl(0.03, 0.03, 0.82, "#facc15"), x, 0.18, z); });
  const pipeM = X.mat("#9aa3ad", { m: 0.65, r: 0.35 }), pipeM2 = X.mat("#a7b0b9", { m: 0.6, r: 0.38 });
  const hpipe = (x0, x1, r, m) => { const c = X.cyl(r, r, x1 - x0, m, { seg: 20 }); c.rotation.z = -Math.PI / 2; c.position.set(x0, PY, 0); X.g.add(c); return c; };
  hpipe(-7.7, -0.95, R1, pipeM);
  const outPipe = hpipe(-0.45, 7.75, 1, pipeM2);
  const cone = X.cyl(1, 1, 0.5, pipeM2, { seg: 20 }); cone.rotation.z = -Math.PI / 2; cone.position.set(-0.95, PY, 0); X.g.add(cone);
  [-7.4, -5.0, -2.6, 1.7, 4.3, 6.9].forEach((x) => X.add(X.box(0.12, PY - 0.25, 0.3, "#64748b", { m: 0.4 }), x, 0.18, 0));
  [-7.6, -6.6].forEach((x) => flange(X, [x, PY, 0], R1 + 0.06, "x"));
  const inV = ballValve(X, 0.14, "#dc2626"); X.add(inV.g, -7.05, PY, 0); X.tag(inV.g, "Оролтын бөмбөлгөн хавхлага (тусгаарлах)", () => I.onAction("open"));
  const g1 = gauge(X, { r: 0.26, max: 60, unit: "бар", name: "P₁", dec: 0 }); X.add(g1.g, -6.35, PY + 0.62, 0.05); X.add(X.cyl(0.025, 0.025, 0.45, "#9aa3ad"), -6.35, PY, 0);
  // шүүлтүүр
  const filt = new T.Group(); X.add(filt, -5.6, 0, 0);
  filt.add(at(X.cyl(0.36, 0.36, 1.35, "#64748b", { m: 0.45, r: 0.45 }), 0, 0.55, 0));
  const fd = X.sphere(0.36, "#64748b", { m: 0.45, r: 0.45 }); fd.position.y = 1.9; fd.scale.y = 0.5; filt.add(fd);
  [-0.25, 0.25].forEach((z) => filt.add(at(X.box(0.08, 0.55, 0.08, "#475569"), 0, 0.0, z)));
  const gdf = gauge(X, { r: 0.18, max: 4, unit: "бар", name: "Δp шүүлт.", dec: 0, red: 1 }); gdf.g.position.set(0, 2.35, 0.12); filt.add(gdf.g);
  X.tag(filt, "Хийн шүүлтүүр (картридж) — Δp-ээр бохирдлыг хянана");
  // усан банн халаагч
  const heat = new T.Group(); X.add(heat, -4.7, 0, -0.05);
  const htank = X.cyl(0.58, 0.58, 1.9, "#b45309", { m: 0.3, r: 0.5, seg: 30 }); htank.rotation.z = -Math.PI / 2; htank.position.set(0, 0.85, 0); heat.add(htank);
  [0.3, 1.6].forEach((x) => heat.add(at(X.box(0.2, 0.32, 0.9, "#475569"), x, 0.18, 0)));
  [0.45, 1.45].forEach((x) => heat.add(at(X.cyl(R1, R1, 0.25, pipeM), x, 1.38, 0)));
  const flue = X.cyl(0.11, 0.11, 2.4, "#374151", { m: 0.4 }); flue.position.set(1.7, 1.2, -0.42); heat.add(flue);
  const flameM = own(X, "#7c2d12", { e: "#ff6a1a", ei: 0 }); const flame = X.cyl(0.16, 0.16, 0.04, flameM); flame.rotation.z = Math.PI / 2; flame.position.set(1.93, 0.7, 0.0); heat.add(flame);
  const smokeM = own(X, "#cbd5e1", { op: 0.25 }); const smoke = [0, 1, 2].map(() => { const s = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), smokeM); s.renderOrder = 3; heat.add(s); return s; });
  const hScr = X.screen(0.7, 0.3, { px: 200, bg: "#111827", fg: "#fbbf24" }); hScr.mesh.position.set(0.95, 0.95, 0.6); heat.add(hScr.mesh);
  X.tag(htank, "Усан банн халаагч (урьдчилан халаах) — хийг Ж–Т хөргөлтөөс өмнө халаана");
  // ПЗК (аюулгүйн таслах хавхлага)
  const ss = new T.Group(); X.add(ss, -2.2, PY, 0);
  ss.add(X.sphere(0.21, "#1f6fb2", { m: 0.45, r: 0.4 }));
  const act = X.cyl(0.17, 0.17, 0.42, "#1e3a8a", { m: 0.4 }); act.position.y = 0.15; ss.add(act);
  const ssL = new T.Group(); ssL.position.set(0.18, 0.5, 0); ss.add(ssL); const lev = X.box(0.6, 0.06, 0.06, "#dc2626"); lev.geometry.translate(0.3, 0, 0); ssL.add(lev);
  const ssLampM = own(X, "#14532d", { e: "#22c55e", ei: 0.8 }); const ssLamp = X.sphere(0.06, ssLampM); ssLamp.position.set(0, 0.64, 0); ss.add(ssLamp);
  X.tag(ss, "Аюулгүйн таслах хавхлага (ПЗК) — дээд/доод даралтад хаана; гараар (хөшүүрээр) сэргээнэ", () => I.onAction("rst"));
  // тохируулагч
  const rg = new T.Group(); X.add(rg, -0.7, PY, 0);
  rg.add(X.sphere(0.28, "#1f6fb2", { m: 0.45, r: 0.4 }));
  const dcase = X.lathe([[0.001, 0], [0.42, 0], [0.42, 0.06], [0.3, 0.16], [0.001, 0.16]], "#1e40af", { seg: 30 }); dcase.position.y = 0.3; rg.add(dcase);
  const dcase2 = X.lathe([[0.001, 0.16], [0.3, 0.16], [0.42, 0.26], [0.42, 0.3], [0.001, 0.3]], "#1e40af", { seg: 30 }); dcase2.position.y = 0.3; dcase2.rotation.x = Math.PI; dcase2.position.y = 0.76; rg.add(dcase2);
  const sprH = X.cyl(0.11, 0.13, 0.6, "#1e3a8a", { m: 0.4 }); sprH.position.y = 0.76; rg.add(sprH);
  const scr_ = X.cyl(0.03, 0.03, 0.25, "#d1d5db", { m: 0.8 }); scr_.position.y = 1.36; rg.add(scr_);
  const ind = X.cyl(0.02, 0.02, 0.3, "#f59e0b"); ind.position.set(0.0, 1.4, 0); rg.add(ind);
  const pilot = new T.Group(); rg.add(pilot);
  const pb = X.rbox(0.3, 0.42, 0.22, 0.03, "#0f766e", { m: 0.3 }); pb.position.set(0.0, 0.2, 0.58); pilot.add(pb);
  pilot.add(X.tube([[0, 0.45, 0.58], [0.4, 0.7, 0.45], [0.9, 0.25, 0.2], [1.2, 0.1, 0.1]], 0.018, "#c9a44c", { m: 0.8 }));
  pilot.add(X.tube([[0, 0.25, 0.47], [0, 0.4, 0.3], [0, 0.55, 0.05]], 0.018, "#c9a44c", { m: 0.8 }));
  X.tag(rg, "Даралт тохируулагч (EN 334): мембран–пружины хүчний тэнцвэр; пилоттой үед нарийвчлал өндөр", null);
  X.tag(pb, "Пилот (удирдах тохируулагч) — импульсийн шугамаар P₂-г мэдэрнэ");
  // ПСК (хаях хавхлага) + яндан
  const rv = new T.Group(); X.add(rv, 0.8, PY, 0);
  rv.add(X.cyl(0.06, 0.06, 0.4, pipeM2));
  const rvb = X.box(0.26, 0.26, 0.26, "#b91c1c", { m: 0.4 }); rvb.position.y = 0.4; rv.add(rvb);
  const rvs = X.cyl(0.07, 0.09, 0.4, "#991b1b"); rvs.position.y = 0.66; rv.add(rvs);
  X.tag(rv, "Хаях хавхлага (ПСК) — P₂ > P<sub>ПСК</sub> үед хийн бага хэсгийг агаарт хаяна".replace(/<\/?sub>/g, ""));
  X.g.add(X.tube([[0.93, PY + 0.53, 0], [1.1, PY + 0.7, -0.4], [1.15, 2.6, -1.0], [1.15, 3.2, -1.1]], 0.05, "#6b7280", { m: 0.5 }));
  const stack = X.cyl(0.08, 0.08, 4.6, "#6b7280", { m: 0.5 }); X.add(stack, 1.15, 0, -1.1); X.tag(stack, "Хаях яндан (≥ 3 м, газрын түвшнээс дээш)");
  const ventM = own(X, "#e2e8f0", { op: 0.0 }); const vents = [0, 1, 2, 3].map(() => { const s = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), ventM); s.renderOrder = 3; X.g.add(s); return s; });
  // P2 манометр (Pset-ээс хамаарч хуваарь)
  let g2 = null;
  const NICE = [0.04, 0.06, 0.1, 0.16, 0.25, 0.4, 0.6, 1, 1.6, 2.5, 4, 6, 10, 16, 25];
  function buildG2() { if (g2) kill(g2.g); const mx = NICE.find((v) => v >= +X.p.Pset * 1.6) || 25; g2 = gauge(X, { r: 0.26, max: mx, unit: "бар", name: "P₂", dec: mx < 1 ? 2 : mx < 10 ? 1 : 0, red: +X.p.Pset * +X.p.ssp / 100 }); X.add(g2.g, 1.45, PY + 0.66, 0.05); X.tag(g2.g, "Гаралтын манометр P₂ (улаан — ПЗК-ийн тохируулга)"); }
  X.add(X.cyl(0.025, 0.025, 0.45, "#9aa3ad"), 1.45, PY, 0);
  // диафрагмын хэмжих хэсэг
  const fl1 = new T.Group(); X.add(fl1, 3.0, PY, 0);
  const flA = X.cyl(1, 1, 0.12, "#8b95a1", { m: 0.6, seg: 24 }); flA.rotation.z = -Math.PI / 2; flA.position.x = -0.13; fl1.add(flA);
  const flB = X.cyl(1, 1, 0.12, "#8b95a1", { m: 0.6, seg: 24 }); flB.rotation.z = -Math.PI / 2; flB.position.x = 0.01; fl1.add(flB);
  const plate_ = X.box(0.012, 1, 1, "#c9a44c", { m: 0.8 }); plate_.position.set(-0.006, -0.5, 0); fl1.add(plate_);
  const dpt = X.device({ w: 0.62, h: 0.42, d: 0.3, color: "#e2e8f0", screen: { w: 0.5, h: 0.2, y: 0.28, bg: "#04120a", fg: "#7dffb2", px: 160 } }); dpt.g.position.set(-0.05, 0.75, 0); fl1.add(dpt.g);
  [-0.18, 0.06].forEach((x) => fl1.add(X.tube([[x, 0.15, 0.05], [x, 0.45, 0.08], [x * 0.5, 0.75, 0.05]], 0.012, "#c9a44c", { m: 0.8 })));
  X.tag(fl1, "Диафрагмын хэмжих хэсэг (ISO 5167): фланцан цорго, дифманометр (Δp, мбар)");
  // турбин тоолуур + эзлэхүүн засагч
  const tb = new T.Group(); X.add(tb, 5.0, PY, 0);
  const tbb = X.cyl(1, 1, 0.75, "#334155", { m: 0.5, seg: 24 }); tbb.rotation.z = -Math.PI / 2; tbb.position.x = -0.37; tb.add(tbb);
  const corr = X.device({ w: 0.7, h: 0.6, d: 0.3, color: "#f1f5f9", screen: { w: 0.6, h: 0.34, y: 0.4, bg: "#0b1a12", fg: "#7dffb2", px: 220 } }); corr.g.position.set(0, 0.42, 0); tb.add(corr.g);
  X.tag(tb, "Турбин тоолуур + эзлэхүүн засагч (PTZ): V<sub>n</sub> = V·(P/P<sub>n</sub>)·(T<sub>n</sub>/T)·(Z<sub>n</sub>/Z)".replace(/<\/?sub>/g, ""));
  const tS = X.screen(0.55, 0.24, { px: 160, bg: "#111827", fg: "#93c5fd" }); X.add(tS.mesh, 5.9, PY + 0.55, 0.0); X.add(X.cyl(0.02, 0.02, 0.45, "#9aa3ad"), 5.9, PY, 0);
  // үнэржүүлэгч
  const od = new T.Group(); X.add(od, 6.4, 0, 1.0);
  const odt = X.cyl(0.26, 0.26, 0.9, "#facc15", { m: 0.3, seg: 22 }); odt.rotation.z = -Math.PI / 2; odt.position.set(-0.45, 0.5, 0); od.add(odt);
  od.add(at(X.box(0.3, 0.3, 0.3, "#334155"), 0.35, 0.18, 0));
  od.add(X.tube([[0.35, 0.48, 0], [0.3, 1.2, -0.4], [0.05, PY + 0.2, -1.0]], 0.015, "#334155"));
  X.tag(od, "Үнэржүүлэгч (этилмеркаптан ≈ 16 г/1000 м³) — тунлагч насос");
  const loadV = ballValve(X, 0.15, "#16a34a"); X.add(loadV.g, 7.1, PY, 0); X.tag(loadV.g, "Ачааллын хавхлага (хэрэглэгчийн сүлжээ)");
  // цан (гаралтын хоолой)
  const frostM = own(X, "#f8fafc", { op: 0, r: 0.95 }); const frost = X.cyl(1, 1, 8.1, frostM, { seg: 20 }); frost.rotation.z = -Math.PI / 2; frost.position.set(-0.4, PY, 0); frost.renderOrder = 2; X.g.add(frost);
  const fdots = flowDots(X, [[-7.7, PY, 0], [7.75, PY, 0]], 60, 0.05, "#93c5fd"); let fv1 = 0, fv2 = 0;
  fdots.set((s) => (s < 0.44 ? fv1 : fv2), (s) => s < 0.44 ? ramp([[-10, "#93c5fd"], [20, "#fbbf24"]], Tpre) : ramp([[-20, "#e0f2fe"], [0, "#60a5fa"], [20, "#fbbf24"]], T2));
  function sizeOut() { const r = r2(); outPipe.scale.set(r, 1, r); cone.scale.set(1, 1, 1); cone.geometry.dispose(); cone.geometry = new T.CylinderGeometry(r, R1, 0.5, 20).translate(0, 0.25, 0); flA.scale.set(r + 0.08, 1, r + 0.08); flB.scale.set(r + 0.08, 1, r + 0.08); plate_.scale.set(1, (r + 0.06) * 2, (r + 0.06) * 2); plate_.position.y = -(r + 0.06); tbb.scale.set(r * 1.4, 1, r * 1.4); corr.g.position.y = r * 1.4 + 0.02; dpt.g.position.y = r + 0.5; frost.scale.set(r + 0.03, 1, r + 0.03); }
  const lbl = X.label("", [0, 3.6, 0], { cls: "big" });
  X.label("ПЗК", [-2.2, 2.6, 0]); X.label("Тохируулагч", [-0.7, 3.2, 0]); X.label("Диафрагм", [3.0, 2.95, 0]); X.label("Турбин тоолуур", [5.0, 2.8, 0]); X.label("Банн халаагч", [-3.8, 2.2, 0]);

  /* ---- загвар, төлөв ---- */
  let Rm = rng(5167), open = false, P1s = 0, P2 = 0, yr = 0, slam = false, slamWhy = "", armed = false, ptest = null, relNoted = false;
  let Qreg = 0, Qload = 0, Qrel = 0, dpf = 0, Tpre = 5, T2 = 5, Qcap = 1, KvL = 1, Cd = 1, lock = null, lockT = 0, lastP2 = 0, orfR = null, recs = [], ph = 0, cbias = 0;
  const R_ = () => REG[X.p.rt] || REG.spring;
  function setup() {
    const P1a = +X.p.P1 + PATM, P2a = +X.p.Pset + PATM, R = R_();
    Qcap = qKv(+X.p.Kv, P1a, P2a, 278); KvL = 1.3 * Qcap / Math.max(1e-6, qKv(1, P2a, PATM, 278));
    Cd = 0.5 * Qcap / 3600 / (+X.p.Pset * (R.lk + R.dr)); // τ ≈ 0.5 с
    const b = +X.p.beta; cbias = (0.003 + 0.012 * ((b - 0.3) / 0.4) ** 2) * (Rm() < 0.5 ? -1 : 1);
  }
  const fault = () => X.p.fault;
  function simStep(h) {
    const R = R_(), Ps = +X.p.Pset, P1t = open ? +X.p.P1 : 0;
    P1s += (P1t - P1s) * clamp(h / 0.8, 0, 1);
    const P1a = P1s + PATM, fK = fault() === "filter" ? 0.3 : 0.015;
    dpf = fK * +X.p.P1 * clamp(Qreg / Qcap, 0, 1.5) ** 2;
    const Pin = Math.max(PATM, P1a - dpf), sensed = Math.max(P2, ptest ?? -1);
    let y = clamp((Ps * (1 + R.lk) - sensed) / (Ps * (R.lk + R.dr)), 0, 1); if (fault() === "diaph") y = 1;
    yr += (y - yr) * clamp(h / 0.25, 0, 1);
    const KvE = slam ? 0 : Math.max(+X.p.Kv * yr, fault() === "seat" ? 0.04 * +X.p.Kv : 0);
    Qreg = qKv(KvE, Pin, P2 + PATM, Tpre + TN0);
    Qload = qKv(KvL * +X.p.load / 100, P2 + PATM, PATM, T2 + TN0);
    const Prel = Ps * +X.p.rel / 100, sR = Math.max(P2, ptest ?? -1);
    Qrel = 0.02 * Qcap * clamp((sR - Prel) / (0.04 * Prel + 0.002), 0, 1) * (P2 > Prel ? 1 : ptest != null ? 0.15 : 0);
    if (ptest != null && !relNoted && sR >= Prel) { relNoted = true; X.note(`Туршилт: ПСК нээгдлээ — P = ${sR.toFixed(3)} бар (тохируулга ${Prel.toFixed(3)} бар)`); }
    P2 = clamp(P2 + (Qreg - Qload - (P2 > Prel ? Qrel : 0)) / 3600 / Cd * h, 0, Math.max(P1s, 0));
    const Pss = Ps * +X.p.ssp / 100;
    if (!slam && sensed >= Pss) { slam = true; slamWhy = `дээд даралт ${sensed.toFixed(3)} бар ≥ ${Pss.toFixed(3)}`; X.note(`ПЗК ажиллав: ${slamWhy}${ptest != null ? " (туршилт)" : ""}`, ptest == null); if (ptest != null) { X.step(5); ptest = null; } }
    if (P2 >= 0.9 * Ps) armed = true;
    if (!slam && armed && open && P2 < 0.5 * Ps) { slam = true; slamWhy = `доод даралт ${P2.toFixed(3)} бар < ${(0.5 * Ps).toFixed(3)}`; X.note(`ПЗК ажиллав: ${slamWhy} — ачаалал тохируулагчийн чадлаас их (шүүлтүүр?)`, true); }
    // температур: халаагч → Ж–Т
    const mdot = Math.max(Qreg * RHON / 3600, 0.02);
    const Tp = Math.min(60, +X.p.Tin + +X.p.heat / (mdot * CPG));
    Tpre += (Tp - Tpre) * clamp(h / 3, 0, 1);
    const T2t = Qreg > 1 ? Tpre - jtDrop(Pin, P2 + PATM, Tpre + TN0) : lerp(T2, +X.p.Tin, 0.02);
    T2 += (T2t - T2) * clamp(h / 3, 0, 1);
  }
  // тогтвортой муруй P₂(Q) — ачааллыг 0 → 100 % (загвар)
  function staticCurve() {
    const R = R_(), Ps = +X.p.Pset, P1a = +X.p.P1 + PATM, fK = fault() === "filter" ? 0.3 : 0.015, pts = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12; let dp = 0, P2s = 0;
      for (let it = 0; it < 3; it++) {
        const Pin = Math.max(PATM, P1a - dp);
        P2s = bisect((p) => { const y = fault() === "diaph" ? 1 : clamp((Ps * (1 + R.lk) - p) / (Ps * (R.lk + R.dr)), 0, 1); return qKv(+X.p.Kv * y, Pin, p + PATM, 278) - qKv(KvL * u, p + PATM, PATM, 278); }, 0, Ps * (1 + R.lk) + 1e-6, 40);
        dp = fK * +X.p.P1 * clamp(qKv(KvL * u, P2s + PATM, PATM, 278) / Qcap, 0, 1.5) ** 2;
      }
      pts.push([+qKv(KvL * u, P2s + PATM, PATM, 278).toFixed(1), +P2s.toFixed(4)]);
    }
    return pts;
  }
  // хэмжүүрүүд
  function meters() {
    const Dm = +X.p.Dm, b = +X.p.beta, p1 = (P2 + PATM) * 1e5, Tk = T2 + TN0, Z = 1 - 0.0021 * (P2 + PATM), rho = p1 * MG * 1e-3 / (Z * RG * Tk);
    const qm = Qload * RHON / 3600, Qa = Qload * (1.01325 / (P2 + PATM)) * (Tk / TN0) * Z; // ажлын м³/ц
    if (qm < 1e-5) return { dp: 0, Qo: 0, Qt: 0, Qa: 0, rho, ReD: 0, C: 0, u: 0, turb: TURB[Dm] };
    const { dp, ReD } = dpOf(qm, b, Dm, p1, rho, cbias + (4 * qm / (Math.PI * MUG * Dm / 1000) < 1e4 ? 0.02 : 0));
    const dpm = dp * (1 + 0.005 * gss(Rm)) + 2 * gss(Rm), { qm: qmo, C } = qmOf(Math.max(dpm, 0), b, Dm, p1, rho);
    const tu = TURB[Dm], low = Qa < tu.qmax / 20 ? -(1 - Qa / (tu.qmax / 20)) * 0.05 : 0;
    const Qt = Qload * (1 + 0.005 * gss(Rm) + low) * (Qa > tu.qmax * 1.2 ? 0.92 : 1);
    return { dp: dpm, Qo: qmo * 3600 / RHON, Qt, Qa, rho, ReD, C, u: Qa / 3600 / (Math.PI * (Dm / 1000) ** 2 / 4), turb: tu };
  }
  function replot() {
    const Ps = +X.p.Pset;
    if (X.p.chartv === "jt") {
      const T1 = +X.p.Tin, P1a = +X.p.P1 + PATM, pts0 = [], pts1 = [], mdot = Math.max((Qreg || Qcap * 0.3) * RHON / 3600, 0.02), dTh = Math.min(60 - T1, +X.p.heat / (mdot * CPG));
      for (let i = 0; i <= 20; i++) { const dP = i / 20 * (P1a - PATM - 0.02); pts0.push([+dP.toFixed(2), +(T1 - jtDrop(P1a, P1a - dP, T1 + TN0)).toFixed(2)]); pts1.push([+dP.toFixed(2), +(T1 + dTh - jtDrop(P1a, P1a - dP, T1 + dTh + TN0)).toFixed(2)]); }
      X.chartCfg({ x: "ΔP = P₁ − P₂, бар", y: "T₂, °C", type: "line", xr: undefined, yr: undefined, lines: [{ y: 0, n: "0 °C (мөс, цан)", c: "#0ea5e9" }, { y: +hydT((Ps + PATM) / 10, 0.6).toFixed(1), n: "гидрат T (P₂)", c: "#e11d48" }],
        series: [{ n: "Халаалтгүй", c: "#2563eb" }, { n: `Халаагч ${X.p.heat} кВт`, c: "#f97316" }] });
      X.plotSet(0, pts0); X.plotSet(1, pts1); return;
    }
    X.chartCfg({ x: "зарцуулалт Q, Нм³/ц", y: "гаралтын даралт P₂, бар (изб.)", type: "both", xr: undefined, yr: undefined,
      lines: [{ y: Ps, n: "P тогт.", c: "#16a34a" }, { y: +(Ps * +X.p.rel / 100).toFixed(4), n: "ПСК", c: "#f59e0b" }, { y: +(Ps * +X.p.ssp / 100).toFixed(4), n: "ПЗК", c: "#e11d48" }],
      series: [{ n: "Хэмж. P₂(Q)", c: "#2563eb" }, { n: `Загвар (${R_().n.split(" ")[0]})`, c: "#94a3b8" }] });
    X.plotSet(0, recs.filter((r) => r.Pset === Ps && r.rt === X.p.rt).map((r) => [r.Qt, r.P2]).sort((a, b) => a[0] - b[0]));
    X.plotSet(1, staticCurve());
  }
  function record() {
    if (!open) { X.note("Оролтын хавхлага хаалттай", true); return; }
    const m = meters(), err = m.Qt > 0 ? (m.Qo - m.Qt) / m.Qt * 100 : 0;
    recs.push({ Qt: +m.Qt.toFixed(1), P1: +P1s.toFixed(2), P2: +(P2 + 0.002 * gss(Rm) * +X.p.Pset).toFixed(4), T2: +T2.toFixed(1), dp: +(m.dp / 100).toFixed(2), Qo: +m.Qo.toFixed(1), err: +err.toFixed(2), Pset: +X.p.Pset, rt: X.p.rt, load: +X.p.load });
    const r = recs[recs.length - 1];
    X.row([r.Qt, r.P1, r.P2, r.T2, r.dp, r.Qo, r.err]);
    const same = recs.filter((q) => q.Pset === r.Pset && q.rt === r.rt);
    if (new Set(same.map((q) => q.load)).size >= 3) X.step(1);
    if (same.length >= 3) { const qs = same.filter((q) => q.Qt > 0.1 * Qcap); if (qs.length) { const ac = Math.max(...qs.map((q) => Math.abs(q.P2 - r.Pset) / r.Pset * 100)); X.result(`Droop муруй: ${same.length} цэг; Q ≥ 0.1·Q<sub>max</sub> мужид P₂-ийн хамгийн их хазайлт <b>${ac.toFixed(1)} %</b> → нарийвчлалын анги ≈ <b>AC ${[1, 2.5, 5, 10, 15, 20, 30].find((v) => v >= ac) || ">30"}</b> (${R_().n}). Q<sub>max</sub>(Kv = ${X.p.Kv}) = ${Qcap.toFixed(0)} Нм³/ц.` + (lock ? ` Хаалтын даралт P<sub>lock</sub> = ${lock.toFixed(3)} бар → SG ${[2.5, 5, 10, 20].find((v) => v >= (lock - r.Pset) / r.Pset * 100) || ">20"}.` : "")); } }
    replot(); X.sync();
  }
  const statLines = () => { const m = meters(); return [`Vn ${(m.Qt).toFixed(0)} Нм³/ц`, `P ${(P2 + PATM).toFixed(2)} бар  T ${T2.toFixed(1)}°C`]; };
  const I = {
    title: "Хийн түгээлт: даралт тохируулах, хэмжих станц — тохируулагчийн шинж, Ж–Т хөргөлт, диафрагмаар хэмжих",
    goal: "Өндөр даралтын хийг түгээлтийн даралт руу бууруулах станцын ажиллагааг судлах: <b>тохируулагчийн нэвтрүүлэх чадвар</b> (критик/критик бус урсгал), гаралтын даралтын <b>уналт (droop), хаалтын даралт (lock-up)</b>-ыг хэмжих; Жоуль–Томсоны хөргөлт, <b>урьдчилан халаах дулаан</b>-ыг тооцоолох; диафрагмын зарцуулалт хэмжүүрээр (ISO 5167) стандарт эзлэхүүнийг тодорхойлж, аюулгүйн таслах/хаях хавхлага, үнэржүүлэлтийг тохируулах.",
    kit: ["Шүүлтүүр, урьдчилан халаагч (усан банн)", "Аюулгүйн таслах хавхлага (ПЗК)", "Пружинт/пилот удирдлагатай даралт тохируулагч", "Хаях хавхлага (ПСК)", "Диафрагмын хэмжих хэсэг (фланцан цорго, дифманометр)", "Турбин тоолуур + эзлэхүүн засагч", "Үнэржүүлэгч (этилмеркаптан)", "Манометр, термометрүүд", "Ачааллын хавхлага"],
    theory: "<p><b>Тохируулагчийн нэвтрүүлэх чадвар</b> (EN 334; P — бар абс, Q — Нм³/ц, ρ<sub>n</sub> — кг/Нм³, T₁ — K): критик бус (P₂ > 0.5·P₁) Q = 514·K<sub>v</sub>·√(ΔP·P₂/(ρ<sub>n</sub>·T₁)); критик Q = 257·K<sub>v</sub>·P₁/√(ρ<sub>n</sub>·T₁) — P₂-оос хамаарахгүй (дууны хурд). Энд P<sub>атм</sub> = 0.87 бар (Улаанбаатар).</p>" +
      "<p><b>Пропорциональ тохируулга:</b> мембран дээрх P₂-ийн хүч пружинтай тэнцвэрждэг тул нээлт y ∝ (P<sub>lock</sub> − P₂): P₂ = P<sub>тогт</sub> − Q/K<sub>p</sub> (droop). Пружинт тохируулагч 10–20 %, пилоттой 1–2.5 % уналттай; зарцуулалт 0 үед хаалтын даралт (lock-up) тогтоосноос 5–10 % дээш. Анги: AC (нарийвчлал), SG (хаалтын даралт).</p>" +
      "<p><b>Жоуль–Томсон:</b> ΔT ≈ μ<sub>JT</sub>·ΔP, μ<sub>JT</sub> ≈ 0.45–0.5 K/бар (T, P-ээс хамаарна) → гаралт 0 °C-аас доош, гидрат/мөс → урьдчилан халаах Q = ṁ·c<sub>p</sub>·(ΔT<sub>JT</sub> + нөөц), c<sub>p</sub> ≈ 2.2 кДж/кг·K.</p>" +
      "<p><b>Диафрагм</b> (ISO 5167): q<sub>m</sub> = (C/√(1 − β⁴))·ε·(π/4)·d²·√(2·Δp·ρ₁), C ≈ 0.6 (Ридер-Харрис/Галлахер, Re<sub>D</sub>-ээс), β = d/D = 0.2–0.75, ε = 1 − (0.351 + 0.256β⁴ + 0.93β⁸)·(1 − (p₂/p₁)<sup>1/κ</sup>), ρ₁ = P·M/(Z·R·T). Стандарт эзлэхүүн V<sub>n</sub> = V·(P/P<sub>n</sub>)·(T<sub>n</sub>/T)·(Z<sub>n</sub>/Z).</p>" +
      "<p><b>Тохируулгууд:</b> ПЗК 1.25·P<sub>тогт</sub> (ба доод хязгаар), ПСК 1.15·P<sub>тогт</sub>. Үнэржүүлэгч ≈ 16 г/1000 м³. Нам/дунд даралтын сүлжээ (Ренуар): P₁² − P₂² = 48.6·s·L[м]·Q<sup>1.82</sup>/D[мм]<sup>4.82</sup> (бар², Q — м³/ц).</p>" +
      "<p><b>Санамж:</b> 40 → 3 бар бууруулахад хий ≈ 17–20 °C хөрнө: Монголын өвөлд гаралт хөлдөхөөс доош — халаалт нь төлөх ёстой эрчим хүч. Тохируулагч бол пропорциональ удирдлага; түүний droop бол энгийн байдлын үнэ.</p>",
    safety: "Шүүлтүүр, тохируулагчийг задлахын өмнө хэсгийг тусгаарлаж даралтыг суллах; хийн алдагдлыг савангийн уусмалаар шалгах; тэсрэлтээс хамгаалсан тоноглол; меркаптан хортой, үнэр ихтэй.",
    steps: ["Оролтын даралт, гаралтын тогтоосон даралтыг сонгоно", "Ачааллыг 0-ээс шатлан өсгөж гаралтын даралт, зарцуулалтыг бүртгэн droop муруйг байгуулна", "Ачааллыг хааж lock-up даралтыг уншина", "Гаралтын температурыг хэмжиж Ж–Т хөргөлт, халаалтын чадлыг тооцоолно", "Диафрагмын Δp-ээс стандарт зарцуулалтыг тооцож тоолууртай тулгана", "Таслах, хаях хавхлагын тохируулгыг шалгана"],
    params: [
      { k: "P1", n: "Оролтын даралт P₁ (изб.)", u: "бар", min: 6, max: 55, step: 1, v: 40 },
      { k: "Pset", n: "Гаралтын тогтоосон даралт (изб.)", u: "бар", min: 0.02, max: 12, step: 0.01, v: 3 },
      { k: "rt", n: "Тохируулагч", opts: Object.entries(REG).map(([k, v]) => [k, v.n]), v: "spring" },
      { k: "Kv", n: "Тохируулагчийн Kv", min: 2, max: 80, step: 1, v: 20 },
      { k: "load", n: "Ачааллын хавхлага", u: "%", min: 0, max: 100, step: 1, v: 30 },
      { k: "Tin", n: "Оролтын хийн температур", u: "°C", min: -10, max: 20, step: 1, v: 5 },
      { k: "heat", n: "Урьдчилан халаагч", u: "кВт", min: 0, max: 500, step: 5, v: 0 },
      { k: "beta", n: "Диафрагм β = d/D", min: 0.3, max: 0.7, step: 0.01, v: 0.5 },
      { k: "Dm", n: "Хэмжих хэсгийн D", opts: [["50", "50 мм (G65)"], ["100", "100 мм (G400)"], ["150", "150 мм (G1000)"]], v: "150" },
      { k: "ssp", n: "ПЗК тохируулга", u: "% Pтогт", min: 110, max: 150, step: 1, v: 125 },
      { k: "rel", n: "ПСК тохируулга", u: "% Pтогт", min: 105, max: 130, step: 1, v: 115 },
      { k: "fault", n: "Гэмтэл", opts: [["none", "Хэвийн"], ["filter", "Бохир шүүлтүүр"], ["seat", "Тохируулагчийн суудал нэвчдэг"], ["diaph", "Мембран урагдсан"]], v: "none" },
      { k: "chartv", n: "График", opts: [["droop", "Droop: P₂(Q)"], ["jt", "Ж–Т: T₂(ΔP)"]], v: "droop" },
    ],
    actions: [{ k: "open", n: "Оролт нээх / хаах", pri: true, icon: "play" }, { k: "step", n: "Ачаалал +10 %", icon: "plus" }, { k: "close", n: "Ачаалал хаах (lock-up)", icon: "minus" }, { k: "orf", n: "Диафрагм унших", icon: "check" }, { k: "trip", n: "ПЗК/ПСК туршилт (даралт өсгөх)", icon: "zap" }, { k: "rst", n: "ПЗК сэргээх", icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Q, Нм³/ц", y: "P₂, бар", type: "both", series: [{ n: "Хэмж.", c: "#2563eb" }] },
    cols: ["Q, Нм³/ц", "P1", "P2, бар", "T2, °C", "Δp диафр., мбар", "Q диафр.", "Зөрүү, %"],
    view: { pos: [0.3, 9.2, 17.2], target: [0, 1.3, 0] },
    reset() { Rm = rng(5167); open = false; P1s = 0; P2 = 0; yr = 0; slam = false; armed = false; ptest = null; relNoted = false; Qreg = Qload = Qrel = 0; Tpre = T2 = +X.p.Tin; lock = null; orfR = null; recs = []; setup(); buildG2(); sizeOut(); X.clearRows(); X.result(null); replot(); },
    onParam(k) {
      if (["P1", "Pset", "Kv", "rt", "beta"].includes(k)) setup();
      if (k === "Pset" || k === "ssp") buildG2();
      if (k === "Dm") sizeOut();
      if (k === "Pset" || k === "rt") { lock = null; armed = false; }
      replot();
    },
    onAction(k) {
      if (k === "open") { open = !open; if (open) { X.step(0); X.note("Оролт нээгдлээ — P₁ нэмэгдэж, тохируулагч P₂-г тогтооно"); } else X.note("Оролт хаагдлаа"); }
      else if (k === "step") { const v = (+X.p.load >= 100 ? 0 : Math.min(100, Math.floor(+X.p.load / 10) * 10 + 10)); X.setParam("load", v); X.note(`Ачаалал ${v} % — тогтворжсоны дараа «Бүртгэх»`); }
      else if (k === "close") { X.setParam("load", 0); lockT = 0; lock = null; X.note("Ачаалал хаагдлаа — P₂ хаалтын даралт хүртэл өснө (2–3 с хүлээнэ)"); }
      else if (k === "orf") {
        if (!open || Qload < 1) { X.note("Урсгал алга", true); return; }
        const m = meters(); orfR = m; X.step(4);
        const warn = m.dp < 250 ? " ⚠️ Δp бага (< 2.5 мбар) — нарийвчлал муу, β-г багасгана" : m.dp > 50000 ? " ⚠️ Δp > 500 мбар — дифманометрийн хязгаараас гарлаа" : "";
        X.note(`Δp = ${(m.dp / 100).toFixed(2)} мбар, Re_D = ${m.ReD.toExponential(2)}, C = ${m.C.toFixed(4)} → Q = ${m.Qo.toFixed(1)} Нм³/ц; турбин ${m.Qt.toFixed(1)} → зөрүү ${((m.Qo - m.Qt) / m.Qt * 100).toFixed(2)} %${warn}`, !!warn);
      }
      else if (k === "trip") { if (slam) { X.note("ПЗК аль хэдийн хаалттай — эхлээд сэргээнэ", true); return; } ptest = P2; relNoted = false; X.note("Импульсийн шугамд туршилтын даралт өгч байна…"); }
      else if (k === "rst") { if (!slam) { X.note("ПЗК нээлттэй байна"); return; } if (P2 >= +X.p.Pset * +X.p.ssp / 100 * 0.98) { X.note("P₂ хэт өндөр хэвээр — сэргээх боломжгүй (шалтгааныг арилгаж, гаралтыг суллана)", true); return; } slam = false; armed = false; X.note("ПЗК гараар сэргээгдлээ"); }
      else if (k === "rec") { record(); if (+X.p.heat > 0 || T2 < 0) X.step(3); }
    },
    tick(dt, t) {
      const sdt = Math.min(dt, 0.05) * 3, n = Math.ceil(sdt / 0.01);
      for (let i = 0; i < n; i++) simStep(sdt / n);
      if (ptest != null) { ptest += +X.p.Pset * 0.06 * sdt; if (ptest > +X.p.Pset * 1.7) { ptest = null; X.note("Туршилт дууслаа — ПЗК ажиллаагүй! (тохируулга шалга)", true); } }
      // lock-up
      if (open && +X.p.load === 0 && !slam) { lockT = Math.abs(P2 - lastP2) < 1e-4 * +X.p.Pset ? lockT + dt : 0; if (lockT > 1.5 && lock == null && P2 > 0.5 * +X.p.Pset) { lock = P2; X.step(2); const sg = (lock - +X.p.Pset) / +X.p.Pset * 100; X.note(`Хаалтын даралт P_lock = ${lock.toFixed(3)} бар (+${sg.toFixed(1)} %) → SG ${[2.5, 5, 10, 20].find((v) => v >= sg) || ">20"}`); } }
      lastP2 = P2; ph += dt;
      // 3D
      inV.set(open ? 1 : 0); loadV.set(+X.p.load / 100); g1.set(P1s); g2.set(P2); gdf.set(dpf);
      ssL.rotation.z = slam ? -1.2 : 0; ssLampM.emissive.copy(X.col(slam ? "#ef4444" : "#22c55e"));
      ind.position.y = 1.36 + 0.18 * yr; pilot.visible = X.p.rt === "pilot";
      flameM.emissiveIntensity = +X.p.heat > 0 ? 0.8 + 0.6 * clamp(+X.p.heat / 300, 0, 1) * (0.8 + 0.2 * Math.sin(t * 13)) : 0;
      smoke.forEach((s, i) => { const f = (ph * 0.4 + i / 3) % 1; s.position.set(1.7 + f * 0.25, 3.65 + f * 1.0, -0.42); s.scale.setScalar(+X.p.heat > 0 ? 0.6 + f * 1.5 : 0.01); });
      const rel = Qrel > 0 && (P2 > +X.p.Pset * +X.p.rel / 100 || ptest != null); ventM.opacity = rel ? 0.4 : Math.max(0, ventM.opacity - dt);
      vents.forEach((s, i) => { const f = (ph * 1.2 + i / 4) % 1; s.position.set(1.15 + f * 0.6, 4.7 + f * 1.4, -1.1); s.scale.setScalar(0.5 + 2 * f); });
      frostM.opacity = clamp(-T2 / 12, 0, 0.75) * (open ? 1 : 0.5);
      const v1 = Qreg / Math.max(P1s + PATM, 1), v2 = Qload / (P2 + PATM);
      fv1 = v1 / 600 + 0.02; fv2 = v2 / 600 + 0.02; fdots.upd(dt);
      const m = meters();
      setS(dpt.scr, `${(m.dp / 100).toFixed(1)} мбар`); setS(corr.scr, statLines()); setS(tS, `T₂ ${T2.toFixed(1)}°C`); setS(hScr, `${X.p.heat} кВт`);
      setL(lbl, !open ? "Оролт хаалттай" : slam ? `ПЗК ХААЛТТАЙ — ${slamWhy}` : `P₂ = ${P2.toFixed(3)} бар · Q = ${Qload.toFixed(0)} Нм³/ц · T₂ = ${T2.toFixed(1)} °C${T2 < 0 ? " ❄" : ""}`);
    },
    read() {
      const m = meters(), Ps = +X.p.Pset, Pin = Math.max(PATM, P1s + PATM - dpf), crit = (P2 + PATM) <= 0.5 * Pin, mdot = Qreg * RHON / 3600;
      const dTjt = jtDrop(Pin, P2 + PATM, Tpre + TN0), need = mdot * CPG * Math.max(0, 5 - (+X.p.Tin - jtDrop(Pin, P2 + PATM, +X.p.Tin + TN0))), hT = hydT((P2 + PATM) / 10, 0.6);
      return [["P₁ / P₂", `${P1s.toFixed(2)} / ${P2.toFixed(3)}`, "бар (изб.)"], ["Q турбин (Vn)", m.Qt.toFixed(1), "Нм³/ц"], ["Q диафрагм", orfR ? orfR.Qo.toFixed(1) : "— (унших)", "Нм³/ц"],
        ["Тохируулагчийн нээлт", (yr * 100).toFixed(0), "%"], ["Урсгалын горим", Qreg > 1 ? (crit ? "критик (P₂ ≤ 0.5·P₁)" : "критик бус") : "—"], ["Q max (Kv)", Qcap.toFixed(0), "Нм³/ц"],
        ["Droop", Qload > 1 ? ((Ps - P2) / Ps * 100).toFixed(1) : "—", "%"], ["Lock-up", lock != null ? lock.toFixed(3) : "—", "бар"], ["T₂", T2.toFixed(1), "°C"], ["ΔT Ж–Т", dTjt.toFixed(1), "K"],
        ["Анхааруулга", T2 < hT ? "⚠️ гидрат" : T2 < 0 ? "⚠️ мөс/цан" : "—"], ["Халаалт (одоо / шаардлага)", `${X.p.heat} / ${need.toFixed(0)}`, "кВт"], ["u (гаралт)", m.u.toFixed(1), "м/с"],
        ["Δp шүүлтүүр", dpf.toFixed(2), "бар"], ["ПЗК / ПСК", `${slam ? "ХААЛТТАЙ" : "нээлттэй"} / ${Qrel > 0 && P2 > Ps * +X.p.rel / 100 ? "хаяж байна" : "хаалттай"}`], ["Үнэржүүлэгч", (0.016 * m.Qt).toFixed(1), "г/ц"]];
    },
    busy: () => open,
    snap: () => ({ open, slam, recs }),
    load(s) { if (!s) return; open = !!s.open; slam = !!s.slam; recs = s.recs || []; X.clearRows(); recs.forEach((r) => X.row([r.Qt, r.P1, r.P2, r.T2, r.dp, r.Qo, r.err])); replot(); },
  };
  return I;
};

/* ======================= comp — поршент ба төвөөс зугтах компрессор ======================= */
GE.comp = (X) => {
  const GAS = { air: { n: "Агаар (k = 1.4)", k: 1.4, M: 28.96, np: 1.33 }, ng: { n: "Байгалийн хий (k = 1.3)", k: 1.3, M: 17.4, np: 1.24 } };
  const MACH = [["rec1", "Поршент, 1 шатлал (2 цилиндр зэрэгцээ)"], ["rec2", "Поршент, 2 шатлал (ДД + ӨД цилиндр)"], ["cen", "Төвөөс зугтах үлээгүүр"]];
  const B1 = 0.15, B2 = 0.09, STR = 0.1, RC = STR / 2, LR = 4 * RC, A1 = Math.PI / 4 * B1 * B1, A2 = Math.PI / 4 * B2 * B2;
  const T1 = 293.15, ETAM = 0.9, LEAK = 0.97, QD = 60, HD = 40;
  const G = () => GAS[X.p.gas] || GAS.air, isRec = () => X.p.mach !== "cen";
  const CO = sutton(0.6), zOf = (Pk, Tk) => X.p.gas === "ng" ? clamp(papayZ(Pk / 1000 / CO.Ppc, Tk / CO.Tpc), 0.6, 1) : 1;
  const sPos = (th) => RC * (1 - Math.cos(th)) + LR - Math.sqrt(LR * LR - RC * RC * Math.sin(th) ** 2); // м, ДҮЦ-ээс
  const rhoOf = (Pk, Tk) => Pk * 1e3 * G().M * 1e-3 / (zOf(Pk, Tk) * RG * Tk);
  // нэг цилиндрийн p–V диаграмм: тахир голын өнцөг бүрээр (ДҮЦ θ = 0), политроп n, хавхлагын алдагдал δ ∝ N²
  function card(Ps, Pd, Ts, A, N) {
    const Vsw = A * STR, c = +X.p.c / 100, n = G().np, Vc = c * Vsw, d = 0.015 + 0.04 * (N / 600) ** 2, NA = 360; // δ ≈ 5 % (600 эрг/мин)
    const pts = [], Vb = Vc + A * sPos(Math.PI); let W = 0, thS = null, thD = null, pV = null, pP = null, PB_ = null;
    for (let i = 0; i <= NA; i++) {
      const th = i / NA * TAU, V = Vc + A * sPos(th); let P;
      if (th <= Math.PI) {
        const Pe = Pd * (Vc / V) ** n;
        if (thS == null && Pe <= Ps * (1 - d)) thS = th;
        P = thS == null ? Pe : Ps * (1 - d - d * 0.9 * Math.exp(-(th - thS) * 5) * Math.sin((th - thS) * 16));
        if (i === NA / 2) PB_ = thS == null ? Pe : Ps * (1 - d);
      } else {
        const Pc = PB_ * (Vb / V) ** n;
        if (thD == null && Pc >= Pd * (1 + d)) thD = th;
        P = thD == null ? Pc : Pd * (1 + d + d * 0.9 * Math.exp(-(th - thD) * 5) * Math.sin((th - thD) * 16));
      }
      pts.push([V * 1000, P]); if (pV != null) W -= (P + pP) / 2 * (V - pV); pV = V; pP = P;
    }
    const ev = thS == null ? 0 : (Vb - (Vc + A * sPos(thS))) / Vsw * 0.97, evTh = Math.max(0, 1 - c * ((Pd / Ps) ** (1 / n) - 1));
    const mdot = ev * LEAK * Vsw * N / 60 * rhoOf(Ps, Ts), Td = Ts * ((Pd * (1 + d)) / (Ps * (1 - d))) ** ((n - 1) / n);
    return { pts, W, Pind: W * N / 60, ev, evTh, mdot, Td, Ps, Pd, Ts, Vsw, Vc, thS, thD, d };
  }
  function recip() {
    const Ps = +X.p.Ps, Pd = Math.max(+X.p.Pd, Ps * 1.05), N = +X.p.N, gk = G();
    let st;
    if (X.p.mach === "rec1") { const c1 = card(Ps, Pd, T1, A1, N); st = [Object.assign(c1, { mdot: c1.mdot * 2, Pind: c1.Pind * 2 })]; }
    else {
      const f = (Pi) => { const a = card(Ps, Pi, T1, A1, N), T2i = X.p.ic ? T1 + 10 : a.Td; return a.mdot - card(Pi, Pd, T2i, A2, N).mdot; };
      let lo = Ps * 1.02, hi = Pd * 0.98, Pi; if (f(lo) * f(hi) > 0) Pi = Math.abs(f(lo)) < Math.abs(f(hi)) ? lo : hi; else Pi = bisect(f, lo, hi, 40);
      const a = card(Ps, Pi, T1, A1, N), b = card(Pi, Pd, X.p.ic ? T1 + 10 : a.Td, A2, N); st = [a, b];
    }
    const mdot = st[0].mdot, Pind = st.reduce((s, c) => s + c.Pind, 0), r = Pd / Ps, k = gk.k; // кВт (кДж/цикл × эрг/с)
    // изэнтроп чадал — шатлал бүрийн бодит оролтын T-ээр (завсрын хөргөлтийг тооцно)
    const Pis = st.reduce((a, c) => a + mdot * k / (k - 1) * zOf(c.Ps, c.Ts) * RG / (gk.M * 1e-3) * c.Ts * ((c.Pd / c.Ps) ** ((k - 1) / k) - 1) / 1000, 0);
    const Piso = mdot * zOf(Ps, T1) * RG / (gk.M * 1e-3) * T1 * Math.log(r) / 1000;
    const FAD = mdot / rhoOf(PB, T1) * 60, Psh = Pind / ETAM;
    return { st, r, mdot, Pind, Psh, Pis, Piso, FAD, etaIs: Pind > 0 ? Pis / Pind : 0, T2: Math.max(...st.map((c) => c.Td)) - TN0, spec: FAD > 0 ? Psh / (FAD * 60) : 0, Pi: st[1]?.Ps };
  }
  // төвөөс зугтах: ψ(φ), системийн муруй, помпаж
  const psi = (f) => 1.10 + 0.30 * f - 0.40 * f * f - (f > 1.25 ? 6 * (f - 1.25) ** 2 : 0);
  const Hc = (Q, n) => HD * n * n * psi(Q / (QD * n)), Qs = (n) => 0.5 * QD * n;
  const Hsys = (Q, thr) => HD * (0.45 + 0.55 * (Q / QD) ** 2 / (thr * thr));
  const etaP = (f) => clamp(0.82 - 0.9 * (f - 0.95) ** 2, 0.3, 0.84);
  function cen() {
    const n = +X.p.Nc / 100, thr = +X.p.thr / 100, gk = G(), Ps = +X.p.Ps;
    const g = (Q) => Hc(Q, n) - Hsys(Q, thr), a = 0.375 * QD * n, b = 1.6 * QD * n;
    let Q = null; if (g(a) > 0 && g(b) < 0) Q = bisect(g, a, b, 50);
    let surge = Q == null || Q < Qs(n), Qc = Q ?? 0, rec = 0, Qnet = Q ?? 0;
    if (X.p.as && (Q == null || Q < 1.1 * Qs(n))) { Qc = 1.1 * Qs(n); const H = Hc(Qc, n); Qnet = QD * thr * Math.sqrt(Math.max(0, (H / HD - 0.45) / 0.55)); Qnet = Math.min(Qnet, Qc); rec = (Qc - Qnet) / Qc * 100; surge = false; }
    const H = surge ? Hc(Qs(n), n) : Hc(Qc, n), eta = etaP(surge ? 0.5 : Qc / (QD * n)), ex = (gk.k - 1) / (gk.k * eta);
    const r = (1 + H * 1000 * ex / (zOf(Ps, T1) * RG / (gk.M * 1e-3) * T1)) ** (1 / ex), mdot = Qc / 60 * rhoOf(Ps, T1);
    const Pw = mdot * H / eta, T2 = T1 * r ** ex - TN0;
    return { n, thr, Q: Qc, Qnet, H, eta, r, mdot, Pw, T2, surge, rec, margin: Q != null ? (Qc - Qs(n)) / Qs(n) * 100 : -100, FAD: mdot / rhoOf(PB, T1) * 60 };
  }

  /* ---- 3D: поршент компрессор (V хэлбэр) ---- */
  const CX = -4.3, CY = 1.15;
  X.add(X.box(5.6, 0.16, 2.4, "#1f2937", { m: 0.3 }), -4.0, 0, 0);
  const crank = X.rbox(1.5, 1.15, 1.1, 0.08, "#334155", { m: 0.4, r: 0.5 }); X.add(crank, CX, 0.16, 0); X.tag(crank, "Тахир голын хайрцаг (тосны ванн)");
  const pinM = X.mat("#cbd5e1", { m: 0.85, r: 0.25 }), glassM = own(X, "#dbeafe", { op: 0.28, r: 0.1, side: true });
  const cyls = [-1, 1].map((sgn, i) => {
    const g = new T.Group(); g.position.set(CX, CY, 0); g.rotation.z = -sgn * Math.PI / 4; X.g.add(g);
    const big = i === 0, rr_ = big ? 0.27 : 0.19;
    const body = X.cyl(rr_, rr_, 1.3, big ? glassM : "#64748b", { seg: 26, m: 0.5, r: 0.4 }); body.position.y = 0.55; body.renderOrder = 2; g.add(body);
    if (!big) for (let k = 0; k < 8; k++) { const f = X.cyl(rr_ + 0.1, rr_ + 0.1, 0.03, "#94a3b8", { m: 0.5 }); f.position.y = 0.65 + k * 0.14; g.add(f); }
    else for (let k = 0; k < 2; k++) { const f = X.cyl(rr_ + 0.03, rr_ + 0.03, 0.06, "#64748b", { m: 0.5 }); f.position.y = k ? 1.79 : 0.55; g.add(f); }
    const head = X.cyl(rr_ + 0.06, rr_ + 0.06, 0.18, "#475569", { m: 0.5 }); head.position.y = 1.85; g.add(head);
    const vS = X.cyl(0.07, 0.07, 0.018, "#2563eb", { m: 0.6 }), vD = X.cyl(0.07, 0.07, 0.018, "#dc2626", { m: 0.6 });
    vS.position.set(-0.09, 2.03, 0); vD.position.set(0.09, 2.03, 0); g.add(vS, vD);
    const piston = X.cyl(rr_ - 0.015, rr_ - 0.015, 0.22, "#9aa3ad", { m: 0.8, r: 0.3 }); g.add(piston);
    for (let k = 0; k < 2; k++) { const ring = new T.Mesh(new T.TorusGeometry(rr_ - 0.012, 0.01, 6, 24), X.mat("#1f2937")); ring.rotation.x = Math.PI / 2; ring.position.y = 0.16 + k * 0.04; piston.add(ring); }
    const rodM = rod(X, 0.04, "#cbd5e1", { m: 0.85 }); g.add(rodM);
    const gasM = own(X, "#60a5fa", { op: 0.0 }); const gasV = X.cyl(rr_ - 0.02, rr_ - 0.02, 1, gasM, { seg: 22 }); gasV.renderOrder = 1; g.add(gasV);
    X.tag(body, big ? "1-р шатлалын (ДД) цилиндр Ø150 × 100 мм — ил харагдах зүсэлт, ялтсан хавхлагууд" : "2-р шатлалын (ӨД) цилиндр Ø90 × 100 мм, хавиргатай (агаарын хөргөлт)");
    X.tag(head, "Цилиндрийн толгой: сорох (цэнхэр), шахах (улаан) ялтсан хавхлага + даралтын мэдрэгч");
    return { g, piston, rodM, vS, vD, gasM, gasV, alpha: sgn * Math.PI / 4, big };
  });
  const web = X.cyl(0.32, 0.32, 0.18, "#475569", { m: 0.6 }); web.rotation.x = Math.PI / 2; X.add(web, CX, CY, 0.58);
  const fly = new T.Group(); X.add(fly, CX, CY, 0.82);
  const rim = new T.Mesh(new T.TorusGeometry(0.88, 0.09, 10, 48), X.mat("#1f2937", { m: 0.6, r: 0.4 })); fly.add(rim);
  for (let k = 0; k < 6; k++) { const sp = X.box(0.08, 0.82, 0.06, "#334155", { m: 0.5 }); sp.rotation.z = k / 6 * TAU; fly.add(sp); }
  const fmark = X.box(0.1, 0.16, 0.1, "#f59e0b"); fmark.position.set(0, 0.78, 0.06); fly.add(fmark); X.tag(rim, "Маховик (тахир голын өнцгийн мэдрэгчтэй)");
  const mot = X.cyl(0.42, 0.42, 1.2, "#1d4ed8", { m: 0.4, r: 0.45 }); mot.rotation.x = Math.PI / 2; X.add(mot, -7.0, 0.6, -0.4); X.tag(mot, "Цахилгаан хөдөлгүүр (чадал хэмжигчтэй)");
  const pul = X.cyl(0.24, 0.24, 0.16, "#475569", { m: 0.6 }); pul.rotation.x = Math.PI / 2; X.add(pul, -7.0, 0.6, 0.75);
  const belt = X.tube([[-7.0, 0.85, 0.82], [CX, CY + 0.95, 0.82], [CX + 0.95, CY, 0.82], [CX, CY - 0.95, 0.82], [-7.0, 0.35, 0.82], [-7.25, 0.6, 0.82], [-7.0, 0.85, 0.82]], 0.035, "#111827", { seg: 120 }); X.g.add(belt);
  const icool = new T.Group(); X.add(icool, CX, 2.9, -0.9);
  icool.add(X.rbox(1.9, 0.38, 0.5, 0.04, "#94a3b8", { m: 0.5 }));
  for (let k = 0; k < 16; k++) icool.add(at(X.box(0.02, 0.46, 0.56, "#cbd5e1", { m: 0.6 }), -0.85 + k * 0.113, -0.04, 0));
  const icM = own(X, "#f97316", { e: "#f97316", ei: 0 }); const icGlow = X.cyl(0.05, 0.05, 1.9, icM); icGlow.rotation.z = Math.PI / 2; icGlow.position.set(0.95, 0.19, 0.3); icool.add(icGlow);
  X.tag(icool, "Завсрын хөргөгч (хавиргат хоолой, агаар) — 2-р шатлалын оролтыг T₁ + 10 K хүртэл хөргөнө");
  const icT1 = X.tube([[CX - 0.95, CY + 1.45, 0], [CX - 1.1, 2.7, -0.4], [CX - 0.95, 3.05, -0.9]], 0.05, "#9aa3ad", { m: 0.7 }); X.g.add(icT1);
  const icT2 = X.tube([[CX + 0.95, 3.05, -0.9], [CX + 1.1, 2.7, -0.4], [CX + 0.85, CY + 1.4, 0]], 0.05, "#9aa3ad", { m: 0.7 }); X.g.add(icT2);
  const rcv = X.cyl(0.5, 0.5, 2.6, "#e5e7eb", { m: 0.4, r: 0.4 }); X.add(rcv, -1.45, 0.25, -1.1); const rdome = X.sphere(0.5, "#e5e7eb", { m: 0.4 }); rdome.scale.y = 0.45; X.add(rdome, -1.45, 2.85, -1.1);
  X.tag(rcv, "Ресивер (шахсан хийн сав) + аюулгүйн хавхлага");
  const sv = X.cyl(0.07, 0.07, 0.25, "#dc2626"); X.add(sv, -1.45, 3.05, -1.1);
  const gRec = gauge(X, { r: 0.24, max: 10, unit: "бар", name: "Pd", dec: 0 }); X.add(gRec.g, -1.45, 1.9, -0.55);
  X.g.add(X.tube([[CX + 0.95, CY + 1.4, 0.05], [-2.6, 2.6, 0.0], [-1.9, 2.3, -0.8]], 0.055, "#9aa3ad", { m: 0.7 }));
  const scope = X.device({ w: 2.0, h: 1.4, d: 0.9, color: "#e2e8f0", screen: { w: 1.8, h: 1.0, y: 0.8, bg: "#04120a", px: 360 } }); X.add(scope.g, -0.9, 0, 2.0, -0.35);
  X.tag(scope.g, "Индикатор/осциллограф: цилиндрийн даралт – тахир голын өнцөг → p–V диаграмм");
  X.wire([CX - 0.95, CY + 1.4, 0.2], [-1.0, 1.2, 1.6], "#f59e0b", { sag: 0.6, r: 0.02 });
  /* ---- 3D: төвөөс зугтах үлээгүүр ---- */
  const BX = 3.7, BY = 1.4, blow = new T.Group(); X.add(blow, 0, 0, 0);
  blow.add(at(X.box(4.6, 0.16, 2.4, "#1f2937", { m: 0.3 }), 4.6, 0, 0));
  const vol = new T.Mesh(new T.TorusGeometry(0.78, 0.36, 16, 40), X.mat("#0f766e", { m: 0.4, r: 0.45 })); vol.position.set(BX, BY, 0); blow.add(vol);
  const vback = X.cyl(0.8, 0.8, 0.5, "#0f766e", { m: 0.4 }); vback.rotation.x = Math.PI / 2; vback.position.set(BX, BY, -0.25); blow.add(vback);
  const vfront = X.cyl(0.8, 0.8, 0.04, own(X, "#ccfbf1", { op: 0.3 }), {}); vfront.rotation.x = Math.PI / 2; vfront.position.set(BX, BY, 0.27); vfront.renderOrder = 3; blow.add(vfront);
  const imp = new T.Group(); imp.position.set(BX, BY, 0.05); blow.add(imp);
  for (let k = 0; k < 10; k++) { const b = X.box(0.06, 0.6, 0.3, "#d1d5db", { m: 0.8 }); b.geometry.translate(0, 0.05, 0); b.rotation.z = k / 10 * TAU; const h = new T.Group(); h.rotation.z = k / 10 * TAU; b.rotation.z = 0.5; b.position.set(0, 0.0, 0); h.add(b); imp.add(h); }
  X.tag(vol, "Төвөөс зугтах үлээгүүр: спираль камер (улита), сэнс (ил тагаар харагдана)");
  [0, 1, 2, 3].forEach((k) => blow.add(at(X.box(0.3, BY - 0.6, 0.3, "#334155"), BX + (k % 2 ? 0.5 : -0.5), 0.16, k < 2 ? -0.4 : 0.1)));
  const inl = X.cyl(0.3, 0.3, 1.5, "#9aa3ad", { m: 0.6 }); inl.rotation.x = Math.PI / 2; inl.position.set(BX, BY, 0.25); blow.add(inl);
  const bell = X.cyl(0.42, 0.3, 0.2, "#9aa3ad", { m: 0.6, open: true }); bell.rotation.x = -Math.PI / 2; bell.position.set(BX, BY, 1.95); blow.add(bell);
  blow.add(at(X.cyl(0.26, 0.26, 1.55, "#9aa3ad", { m: 0.6 }), BX + 0.8, BY + 0.1, 0));
  const dsc = X.cyl(0.26, 0.26, 3.2, "#9aa3ad", { m: 0.6 }); dsc.rotation.z = -Math.PI / 2; dsc.position.set(BX + 0.8, 3.0, 0); blow.add(dsc);
  const thV = ballValve(X, 0.22, "#dc2626"); thV.g.position.set(BX + 2.4, 3.0, 0); blow.add(thV.g); X.tag(thV.g, "Дросселийн хавхлага (системийн эсэргүүцэл)");
  blow.add(at(X.cyl(0.26, 0.26, 3.0, "#9aa3ad", { m: 0.6 }), BX + 3.9, 0.16, 0));
  const recT = X.tube([[BX + 1.4, 3.0, -0.1], [BX + 1.6, 2.4, -0.9], [BX + 1.2, 1.2, -1.0], [BX + 0.6, 1.4, 1.2], [BX, BY, 1.45]], 0.1, "#94a3b8", { m: 0.6 }); blow.add(recT);
  const rcV = ballValve(X, 0.14, "#f59e0b"); rcV.g.position.set(BX + 1.35, 1.25, -1.0); rcV.g.rotation.y = 0.5; blow.add(rcV.g); X.tag(rcV.g, "Антипомпаж (эргэлтийн) хавхлага");
  const bmot = X.cyl(0.4, 0.4, 1.1, "#1d4ed8", { m: 0.4 }); bmot.rotation.x = Math.PI / 2; bmot.position.set(BX, BY, -1.75); blow.add(bmot);
  const vfd = X.device({ w: 0.9, h: 1.6, d: 0.5, color: "#e5e7eb", screen: { w: 0.7, h: 0.36, y: 1.25, bg: "#0b1a12", fg: "#7dffb2", px: 200 } }); vfd.g.position.set(6.6, 0.16, -1.3); blow.add(vfd.g);
  X.tag(vfd.g, "Давтамж хувиргагч (VFD) — эргэлтийн хурд N");
  const gB = gauge(X, { r: 0.24, max: 1.5, unit: "бар", name: "Δp", dec: 1 }); gB.g.position.set(BX + 1.3, 3.5, 0.05); blow.add(gB.g);
  const fls = X.screen(0.9, 0.34, { px: 220, bg: "#111827", fg: "#93c5fd" }); fls.mesh.position.set(BX + 3.2, 3.55, 0.0); blow.add(fls.mesh);
  const lbl = X.label("", [0, 4.4, 0], { cls: "big" }); X.label("Поршент компрессор", [CX, 3.6, 0]); X.label("Төвөөс зугтах үлээгүүр", [BX + 1.2, 4.1, 0]);
  shadow(blow);

  /* ---- төлөв ---- */
  let Rn = rng(1331), RS = null, CS = null, phi = 0, tt = 0, recs = [], dotG = gate(8), scG = gate(5), surgeT = 0, demo = 0;
  function recompute() { if (isRec()) RS = recip(); else CS = cen(); replot(); }
  function replot() {
    if (isRec()) {
      const pal = ["#2563eb", "#e11d48"], ser = RS.st.map((c, i) => ({ n: `${i + 1}-р шатлал`, c: pal[i] }));
      ser.push({ n: "Изотерм (ДД)", c: "#94a3b8" }, { n: "одоогийн цэг", c: "#f59e0b" });
      X.chartCfg({ x: "V, л", y: "p, кПа (абс)", type: "line", logy: false, xr: undefined, yr: undefined, lines: [{ y: +X.p.Ps, n: "Ps", c: "#16a34a" }, { y: +X.p.Pd, n: "Pd", c: "#e11d48" }], series: ser });
      RS.st.forEach((c, i) => X.plotSet(i, c.pts.filter((_, j) => j % 3 === 0).map(([v, p]) => [+v.toFixed(4), +p.toFixed(2)])));
      const c0 = RS.st[0], Vb = (c0.Vc + A1 * sPos(Math.PI)) * 1000, Pe = RS.st[1] ? RS.st[1].Ps : +X.p.Pd, iso = [];
      for (let i = 0; i <= 20; i++) { const P = +X.p.Ps * (1 + i / 20 * (Pe / +X.p.Ps - 1)); iso.push([+(Vb * +X.p.Ps / P).toFixed(4), +P.toFixed(2)]); }
      X.plotSet(RS.st.length, iso);
    } else {
      const ns = [0.7, 0.85, 1.0], n = +X.p.Nc / 100, thr = +X.p.thr / 100, ser = ns.map((v) => ({ n: `N ${v * 100} %`, c: "#94a3b8" }));
      ser.push({ n: `N ${X.p.Nc} %`, c: "#2563eb" }, { n: "Помпажийн хил", c: "#e11d48" }, { n: "Систем (дроссель)", c: "#16a34a" }, { n: "Ажлын цэг", c: "#f59e0b" });
      X.chartCfg({ x: "Q, м³/мин (сорох)", y: "Hp, кДж/кг", type: "line", logy: false, xr: [0, 110], yr: [0, 75], lines: [], series: ser });
      const line = (nn) => { const p = []; for (let i = 0; i <= 24; i++) { const f = 0.3 + i / 24 * 1.15, Q = f * QD * nn; p.push([+Q.toFixed(2), +Hc(Q, nn).toFixed(2)]); } return p; };
      ns.forEach((v, i) => X.plotSet(i, line(v))); X.plotSet(3, line(n));
      const sl = []; for (let i = 0; i <= 12; i++) { const nn = 0.5 + i / 12 * 0.6; sl.push([+Qs(nn).toFixed(2), +Hc(Qs(nn), nn).toFixed(2)]); } X.plotSet(4, sl);
      const sy = []; for (let i = 0; i <= 24; i++) { const Q = i / 24 * 100; const H = Hsys(Q, thr); if (H < 80) sy.push([+Q.toFixed(1), +H.toFixed(2)]); } X.plotSet(5, sy);
      X.plotSet(6, [[+CS.Q.toFixed(2), +CS.H.toFixed(2)]]);
    }
  }
  function record() {
    if (isRec()) { const s = RS, nz = (v) => v * (1 + 0.01 * gss(Rn));
      recs.push(s); X.row([+s.r.toFixed(2), +(s.st[0].ev * 100).toFixed(1), +nz(s.FAD).toFixed(3), +nz(s.T2).toFixed(1), +nz(s.Pind).toFixed(2), +nz(s.Psh).toFixed(2), +s.spec.toFixed(4)]);
      X.step(0); X.step(1); if (X.p.mach === "rec2") X.step(2);
      const one = recs.find((q) => q.st.length === 1 && Math.abs(q.r - s.r) < 0.05), two = recs.find((q) => q.st.length === 2 && Math.abs(q.r - s.r) < 0.05);
      X.result(`r = ${s.r.toFixed(2)}: η<sub>v</sub> = <b>${(s.st[0].ev * 100).toFixed(1)} %</b> (онолын 1 − c·(r<sup>1/n</sup> − 1) = ${(s.st[0].evTh * 100).toFixed(1)} %), FAD = ${s.FAD.toFixed(3)} м³/мин, P<sub>инд</sub> = ${s.Pind.toFixed(2)} кВт, T₂ = <b>${s.T2.toFixed(0)} °C</b>${s.T2 > 150 ? " ⚠️ > 150 °C — тос шатах аюул, шатлал нэмнэ" : ""}, η<sub>is</sub> = ${(s.etaIs * 100).toFixed(1)} %, изотерм/индикатор = ${(s.Piso / s.Pind * 100).toFixed(1)} %.` +
        (s.Pi ? ` Завсрын даралт P<sub>i</sub> = ${s.Pi.toFixed(0)} кПа (оновчтой √(P<sub>s</sub>P<sub>d</sub>) = ${Math.sqrt(+X.p.Ps * +X.p.Pd).toFixed(0)}).` : "") +
        (one && two ? ` <b>Хувийн энерги: 1 шатлал ${one.spec.toFixed(4)} → 2 шатлал ${two.spec.toFixed(4)} кВт·ц/м³ (хэмнэлт ${((1 - two.spec / one.spec) * 100).toFixed(1)} %)</b>.` : ""));
    } else { const s = CS;
      recs.push(s); X.row([+s.r.toFixed(3), "—", +(s.Q * (1 + 0.01 * gss(Rn))).toFixed(2), +s.T2.toFixed(1), +s.Pw.toFixed(2), +(s.Pw / ETAM).toFixed(2), s.FAD > 0 ? +(s.Pw / ETAM / (s.FAD * 60)).toFixed(5) : "—"]);
      X.step(3); if (s.surge || s.margin < 12) X.step(4);
      X.result(`Ажлын цэг: N = ${X.p.Nc} %, Q = ${s.Q.toFixed(1)} м³/мин, H<sub>p</sub> = ${s.H.toFixed(1)} кДж/кг, r = ${s.r.toFixed(3)}, η<sub>p</sub> = ${(s.eta * 100).toFixed(0)} %, помпажийн нөөц ${s.margin.toFixed(0)} %${s.rec > 0 ? `, эргэлтийн хавхлага ${s.rec.toFixed(0)} % (сүлжээнд ${s.Qnet.toFixed(1)} м³/мин)` : ""}${s.surge ? " — <b>ПОМПАЖ</b>: урсгал, даралт 1–2 Гц-ээр хэлбэлзэнэ" : ""}.`);
    }
    X.sync();
  }
  function drawScope(c, W, H) {
    if (!isRec() || !RS) { txt(c, "— төвөөс зугтах горим —", W / 2, H / 2, { c: "#7dffb2", a: "center", f: F(20) }); return; }
    const st = RS.st, Pm = Math.max(...st.flatMap((s) => s.pts.map((p) => p[1]))) * 1.05, Vm = Math.max(...st[0].pts.map((p) => p[0])) * 1.05;
    c.strokeStyle = "#14532d"; c.lineWidth = 1; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(i * W / 6, 0); c.lineTo(i * W / 6, H); c.stroke(); c.beginPath(); c.moveTo(0, i * H / 6); c.lineTo(W, i * H / 6); c.stroke(); }
    st.forEach((s, k) => { c.strokeStyle = k ? "#fca5a5" : "#7dffb2"; c.lineWidth = 2.5; c.beginPath(); s.pts.forEach(([v, p], i) => { const x = 10 + v / Vm * (W - 20), y = H - 10 - p / Pm * (H - 30); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); });
    const s0 = st[0], j = Math.floor(((phi % TAU) + TAU) % TAU / TAU * 360), p = s0.pts[j]; if (p) { c.fillStyle = "#fde047"; c.beginPath(); c.arc(10 + p[0] / Vm * (W - 20), H - 10 - p[1] / Pm * (H - 30), 6, 0, TAU); c.fill(); }
    txt(c, `p–V  ${X.p.N} эрг/мин`, 10, 14, { c: "#7dffb2", f: F(15) });
  }
  const I = {
    title: "Хийн тоног төхөөрөмж: поршент ба төвөөс зугтах компрессор — индикаторын диаграмм, олон шатлал, помпаж",
    goal: "Поршент компрессорын <b>p–V индикаторын диаграмм</b>-ыг бичиж эзлэхүүний ашигт үйл, индикаторын чадал, шахалтын төгсгөлийн температурыг тодорхойлох; <b>олон шатлалт шахалт, завсрын хөргөлт</b>-ийн хэмнэлтийг харьцуулах; төвөөс зугтах компрессорын <b>шинж чанарын муруй (напор–зарцуулалт)</b>, помпажийн хил, помпажаас хамгаалах эргэлтийн хавхлагын ажиллагааг судлах.",
    kit: ["Хоёр шатлалт поршент компрессорын стенд (завсрын хөргөгч, ресивер)", "Цилиндрийн даралтын мэдрэгч + тахир голын өнцгийн мэдрэгч", "Термопарууд, зарцуулалт хэмжих хошуу", "Цахилгаан хөдөлгүүрийн чадал хэмжигч", "Төвөөс зугтах үлээгүүрийн стенд (давтамж хувиргагч, дроссель, антипомпаж хавхлага)"],
    theory: "<p><b>Шахалтын температур:</b> изэнтроп T₂ = T₁·r<sup>(k−1)/k</sup>; бодит T₂ = T₁·[1 + (r<sup>(k−1)/k</sup> − 1)/η<sub>is</sub>]. Нэг кг-ийн ажил (политроп n): w = (n/(n − 1))·Z·R·T₁/M·[r<sup>(n−1)/n</sup> − 1]; чадал P = ṁ·w/(η<sub>is</sub>·η<sub>mech</sub>).</p>" +
      "<p><b>Эзлэхүүний ашигт үйл:</b> η<sub>v</sub> = 1 − c·(r<sup>1/n</sup> − 1) − алдагдал (хоосон зай c = 5–15 %): хоосон зайн хий дахин тэлж сорох цохилтын нэг хэсгийг «иднэ». Бүтээмж V̇ = η<sub>v</sub>·V<sub>swept</sub>·N. Индикаторын чадал = ∮p dV·N (диаграммын талбай × эргэлт).</p>" +
      "<p><b>Олон шатлал:</b> оновчтой харьцаа r<sub>s</sub> = (P<sub>d</sub>/P<sub>s</sub>)<sup>1/N</sup>; завсрын хөргөлтөөр T₁ хүртэл хөргөхөд хэмнэлт = адиабатуудын хоорондох талбай (хоёр шатлал, r = 9: ≈ 15 %). Шахалтын температурын хязгаар T₂ < 150 °C (хавхлага, тос).</p>" +
      "<p><b>Төвөөс зугтах:</b> политроп напор H<sub>p</sub> = (n/(n − 1))·Z·R·T₁/M·[r<sup>(n−1)/n</sup> − 1]; ижил төстэйн хууль Q ∝ N, H ∝ N², P ∝ N³. Бага зарцуулалтад <b>помпажийн хил</b> — урсгал тасарч буцаж, 1–2 Гц-ийн хэлбэлзэл; эргэлтийн (antisurge) хавхлага 10 % нөөцийг барина. Их зарцуулалтад «чулуун хана» (choke).</p>" +
      "<p><b>Санамж:</b> хоосон зай эрчим хүч үрэхгүй ч бүтээмжийг «хулгайлна» — их харьцаанд нэг шатлал бараг юу ч өгөхгүй; завсрын хөргөлттэй шатлал изотермд ойртоно. Помпаж бол системийн аэродинамик тогтворгүй байдал — хурдаар бус урсгалаар (эргэлтээр) засна.</p>",
    safety: "Ресивер, шугамын аюулгүйн хавхлага; шахалтын температур 150 °C-аас хэтрэхгүй (тосны дөл авалцал); эргэх хэсгийн хамгаалалт; помпажид удаан ажиллуулахгүй (чичиргээ, холхивчийн гэмтэл); дуу чимээ.",
    steps: ["Сорох/шахах даралтыг тохируулж нэг шатлалаар ажиллуулан индикаторын диаграмм бичнэ", "ηv, индикаторын чадал, T2-г тодорхойлно", "Хоёр шатлал + завсрын хөргөлттэй давтаж чадлыг харьцуулна", "Төвөөс зугтах компрессорт дросселийг хааж напор–зарцуулалтын муруйг 3 эргэлтэд авна", "Помпаж эхлэх цэгийг тэмдэглэж антипомпаж хавхлагыг тохируулна"],
    params: [
      { k: "mach", n: "Машин", opts: MACH, v: "rec1" },
      { k: "Ps", n: "Сорох даралт Ps (абс)", u: "кПа", min: 100, max: 3000, step: 10, v: 100 },
      { k: "Pd", n: "Шахах даралт Pd (абс)", u: "кПа", min: 300, max: 7500, step: 10, v: 900 },
      { k: "c", n: "Хоосон зай c", u: "%", min: 3, max: 20, step: 0.5, v: 8 },
      { k: "N", n: "Эргэлт (поршент)", u: "эрг/мин", min: 300, max: 1000, step: 10, v: 600 },
      { k: "Nc", n: "Эргэлт (төвөөс зугтах)", u: "%", min: 60, max: 105, step: 1, v: 100 },
      { k: "ic", n: "Завсрын хөргөгч", bool: true, v: true },
      { k: "thr", n: "Дросселийн нээлт", u: "%", min: 5, max: 100, step: 1, v: 100 },
      { k: "as", n: "Антипомпаж хамгаалалт", bool: true, v: false },
      { k: "gas", n: "Хий", opts: Object.entries(GAS).map(([k, v]) => [k, v.n]), v: "air" },
    ],
    actions: [{ k: "start", n: "Асаах / зогсоох", pri: true, icon: "play" }, { k: "card", n: "Индикаторын диаграмм бичих", icon: "rec" }, { k: "thr", n: "Дроссель −10 %", icon: "minus" }, { k: "pt", n: "Цэг бүртгэх", icon: "check" }, { k: "surge", n: "Помпажийн үзүүлэн", icon: "zap" }],
    chart: { x: "V, л", y: "p, кПа", type: "line", series: [{ n: "1-р шатлал", c: "#2563eb" }] },
    cols: ["r", "ηv, %", "Q, м³/мин", "T2, °C", "P инд., кВт", "P гол, кВт", "Хувийн энерги, кВт·ц/м³"],
    view: { pos: [0, 9.4, 19.5], target: [-0.3, 1.6, 0] },
    run: false,
    reset() { Rn = rng(1331); recs = []; I.run = true; demo = 0; X.clearRows(); X.result(null); RS = recip(); CS = cen(); recompute(); },
    onParam(k) { if (k === "mach") X.note(isRec() ? "Поршент горим: p–V диаграмм" : "Төвөөс зугтах горим: напор–зарцуулалтын зураглал"); RS = recip(); CS = cen(); replot(); },
    onAction(k) {
      if (k === "start") { I.run = !I.run; X.note(I.run ? "Компрессор асав" : "Компрессор зогсов"); }
      else if (k === "card" || k === "pt") { if (!I.run) { X.note("Компрессор зогссон байна", true); return; } record(); }
      else if (k === "thr") { if (isRec()) X.setParam("mach", "cen"); X.setParam("thr", Math.max(5, +X.p.thr - 10)); CS = cen(); RS = recip(); replot(); X.note(`Дроссель ${X.p.thr} %`); }
      else if (k === "surge") { X.setParam("mach", "cen"); X.setParam("as", false); X.setParam("thr", 25); demo = 6; CS = cen(); replot(); X.note("Дросселийг 25 % хүртэл хаалаа — антипомпаж унтраалттай: ПОМПАЖ!", true); }
    },
    tick(dt, t) {
      const run = I.run, rec_ = isRec();
      if (rec_ && run) phi += dt * TAU * (+X.p.N / 600); if (!rec_ && run) tt += dt;
      if (demo > 0) { demo -= dt; if (demo <= 0) X.note("Антипомпаж хамгаалалтыг асааж эсвэл дросселийг нээнэ"); }
      // поршент кинематик
      cyls.forEach((cy, i) => {
        const th = phi - cy.alpha, s = sPos(((th % TAU) + TAU) % TAU) * 10, py = 1.55 - s;
        cy.piston.position.y = py; const px = RC * 10 * Math.sin(th), pyc = RC * 10 * Math.cos(th);
        seg(cy.rodM, px, pyc, 0, 0, py + 0.1, 0);
        const st = RS?.st[X.p.mach === "rec2" ? i : 0], thn = ((th % TAU) + TAU) % TAU;
        const suc = st && st.thS != null && thn > st.thS && thn < Math.PI, dis = st && st.thD != null && thn > st.thD;
        cy.vS.position.y = 2.03 + (run && rec_ && suc ? 0.035 * (1 + 0.3 * Math.sin(t * 40)) : 0); cy.vD.position.y = 2.03 + (run && rec_ && dis ? 0.035 * (1 + 0.3 * Math.sin(t * 40)) : 0);
        const P = st ? st.pts[Math.floor(thn / TAU * 360)]?.[1] || 100 : 100; cy.gasM.opacity = rec_ ? 0.15 + 0.35 * clamp(P / (+X.p.Pd * 1.1), 0, 1) : 0.05;
        cy.gasM.color.copy(X.col(ramp([[0, "#60a5fa"], [0.6, "#fbbf24"], [1, "#ef4444"]], clamp(P / (+X.p.Pd * 1.1), 0, 1))));
        cy.gasV.position.y = py + 0.22; cy.gasV.scale.y = Math.max(0.02, 1.85 - (py + 0.22));
      });
      fly.rotation.z = -phi; pul.rotation.y = -phi * 3.4;
      icool.visible = icT1.visible = icT2.visible = X.p.mach === "rec2"; icM.emissiveIntensity = X.p.mach === "rec2" && run ? clamp((RS?.st[0]?.Td - 330) / 150, 0, 1) * 0.9 : 0;
      gRec.set(rec_ && run ? +X.p.Pd / 100 : 1);
      // төвөөс зугтах: эргэлт, помпаж
      const cs = CS, surge = !rec_ && run && cs?.surge;
      imp.rotation.z -= dt * (rec_ || !run ? 0.5 : 30 * (+X.p.Nc / 100));
      let Qd = cs ? cs.Q : 0, Hd = cs ? cs.H : 0;
      if (surge) { const w = 0.5 + 0.5 * Math.sin(TAU * 1.5 * tt); Qd = Qs(cs.n) * (-0.15 + 1.3 * w); Hd = Hc(Qs(cs.n), cs.n) * (0.75 + 0.25 * Math.sin(TAU * 1.5 * tt + 1.2)); blow.position.set(0.02 * Math.sin(t * 61), 0.015 * Math.sin(t * 47), 0); surgeT += dt; } else blow.position.set(0, 0, 0);
      thV.set(+X.p.thr / 100); rcV.set(cs ? cs.rec / 100 : 0); gB.set(!rec_ && run ? (cs.r - 1) * +X.p.Ps / 100 * (surge ? 0.8 + 0.2 * Math.sin(TAU * 1.5 * tt) : 1) : 0);
      if (!rec_ && dotG(dt)) X.plotSet(6, [[+Qd.toFixed(2), +Hd.toFixed(2)]]);
      if (rec_ && run && RS && dotG(dt)) { const th = ((phi % TAU) + TAU) % TAU, p = RS.st[0].pts[Math.floor(th / TAU * 360)]; if (p) X.plotSet(RS.st.length + 1, [[+p[0].toFixed(4), +p[1].toFixed(2)]]); }
      if (scG(dt)) scope.scr.set((c, W, H) => drawScope(c, W, H));
      setS(vfd.scr, `${(50 * +X.p.Nc / 100).toFixed(1)} Гц`); setS(fls, !rec_ && cs ? `Q ${Qd.toFixed(1)} м³/мин` : "Q —");
      setL(lbl, !run ? "Зогссон" : rec_ ? (RS ? `r = ${RS.r.toFixed(2)} · ηv = ${(RS.st[0].ev * 100).toFixed(0)} % · T₂ = ${RS.T2.toFixed(0)} °C${RS.T2 > 150 ? " ⚠️" : ""} · P = ${RS.Psh.toFixed(1)} кВт` : "") : cs ? (surge ? "ПОМПАЖ! урсгал, даралт хэлбэлзэж байна" : `Q = ${cs.Q.toFixed(1)} м³/мин · H = ${cs.H.toFixed(1)} кДж/кг · нөөц ${cs.margin.toFixed(0)} %${cs.rec > 0 ? ` · эргэлт ${cs.rec.toFixed(0)} %` : ""}`) : "");
    },
    read() {
      const nz = (v) => v * (1 + 0.01 * gss(Rn));
      if (isRec()) { const s = RS; if (!s) return []; const out = [["Ps / Pd", `${X.p.Ps} / ${X.p.Pd}`, "кПа"], ["r", s.r.toFixed(2)]];
        s.st.forEach((c, i) => out.push([`${i + 1}-р шат: P / T₂`, `${c.Ps.toFixed(0)}→${c.Pd.toFixed(0)} кПа / ${nz(c.Td - TN0).toFixed(0)}`, "°C"]));
        out.push(["ηv (диаграмм / онол)", `${(s.st[0].ev * 100).toFixed(1)} / ${(s.st[0].evTh * 100).toFixed(1)}`, "%"], ["FAD", nz(s.FAD).toFixed(3), "м³/мин"], ["ṁ", (s.mdot * 3600).toFixed(1), "кг/ц"],
          ["P индикатор", nz(s.Pind).toFixed(2), "кВт"], ["P гол", nz(s.Psh).toFixed(2), "кВт"], ["η изэнтроп", (s.etaIs * 100).toFixed(1), "%"], ["Хувийн энерги", s.spec.toFixed(4), "кВт·ц/м³"], ["T₂ хязгаар", s.T2 > 150 ? "⚠️ > 150 °C" : "✓ < 150 °C"]);
        return out; }
      const s = CS; if (!s) return [];
      return [["N", X.p.Nc, "%"], ["Q (компрессор)", nz(s.Q).toFixed(1), "м³/мин"], ["Q (сүлжээ)", s.Qnet.toFixed(1), "м³/мин"], ["Hp", s.H.toFixed(1), "кДж/кг"], ["r", s.r.toFixed(3)], ["T₂", s.T2.toFixed(1), "°C"], ["ηp", (s.eta * 100).toFixed(0), "%"],
        ["P хий", nz(s.Pw).toFixed(1), "кВт"], ["P гол", nz(s.Pw / ETAM).toFixed(1), "кВт"], ["Помпажийн нөөц", s.margin.toFixed(0), "%"], ["Эргэлтийн хавхлага", s.rec.toFixed(0), "%"], ["Төлөв", s.surge ? "ПОМПАЖ" : "тогтвортой"]];
    },
    busy: () => !!(I.run && !isRec() && CS?.surge),
    snap: () => ({ run: I.run }),
    load(s) { if (s) I.run = s.run !== false; RS = recip(); CS = cen(); replot(); },
  };
  return I;
};

/* ======================= leak — алдагдал, тархалт, хий мэдрэгч ======================= */
GE.leak = (X) => {
  const GAS = {
    ch4: { n: "Метан (байгалийн хий)", M: 16.04, k: 1.31, lel: 5.0, uel: 15, d: 0.55, cat: 1.0, ir: 1.0, Qx: 0.15 },
    lpg: { n: "Пропан-бутан (LPG, 60/40)", M: 49.7, k: 1.12, lel: 2.0, uel: 9.0, d: 1.72, cat: 0.65, ir: 0.8, Qx: 0.10 },
    h2: { n: "Устөрөгч (H₂)", M: 2.016, k: 1.41, lel: 4.0, uel: 75, d: 0.07, cat: 1.1, ir: 0, Qx: 0.08 },
  };
  const SENS = { cat: { n: "Каталитик (%LEL)", t90: 20 }, ir: { n: "Инфра улаан (IR)", t90: 10 }, pois: { n: "Каталитик — хордсон (силикон/H₂S)", t90: 20 } };
  const DH = { ceil: { n: "Таазнаас 0.3 м доор", y: 2.7 }, mid: { n: "Дунд өндөр (1.5 м)", y: 1.5 }, floor: { n: "Шалнаас 0.3 м дээр", y: 0.3 } };
  const PA = 87.0, TA = 293.15, VR = 60, HR = 3.0, CD = 0.62, A2 = 40, SPD = 20; // кПа (Улаанбаатар), K, м³, м, —, %LEL, хугацааны хурдасгал
  const gas = () => GAS[X.p.gas] || GAS.ch4;
  // алдагдлын зарцуулалт: критик P/Pa ≥ ((k+1)/2)^(k/(k−1))
  function leakRate() {
    const g = gas(), k = g.k, M = g.M * 1e-3, P = (+X.p.P + PA) * 1e3, Pa = PA * 1e3, A = Math.PI / 4 * (+X.p.hole / 1000) ** 2, crit = ((k + 1) / 2) ** (k / (k - 1));
    const ch = P / Pa >= crit;
    const md = ch ? CD * A * P * Math.sqrt(k * M / (RG * TA) * (2 / (k + 1)) ** ((k + 1) / (k - 1)))
      : CD * A * P * Math.sqrt(2 * M / (RG * TA) * (k / (k - 1)) * ((Pa / P) ** (2 / k) - (Pa / P) ** ((k + 1) / k)));
    const rho = Pa * M / (RG * TA);
    return { md, Q: md / rho * 3600, ch, crit, rho };
  }
  // Бриггс (задгай газар): σy, σz, м
  const BR = { A: [0.22, 0.20, 0, 0], B: [0.16, 0.12, 0, 0], C: [0.11, 0.08, 0.0002, -0.5], D: [0.08, 0.06, 0.0015, -0.5], E: [0.06, 0.03, 0.0003, -1], F: [0.04, 0.016, 0.0003, -1] };
  const sig = (x, s) => { const b = BR[s] || BR.D; return [b[0] * x / Math.sqrt(1 + 0.0001 * x), b[1] * x * (b[2] ? (1 + b[2] * x) ** b[3] : 1)]; };
  const HREL = 1.0;
  // тэнхлэгийн (y = 0, z = H) эзлэхүүний хувь
  const plumeC = (x, Qv) => { const [sy, sz] = sig(x, X.p.stab); return Math.min(1, Qv / (TAU * +X.p.u * sy * sz) * (1 + Math.exp(-2 * HREL * HREL / (sz * sz)))); };
  const distTo = (C, Qv) => { if (plumeC(0.05, Qv) < C) return 0; if (plumeC(5000, Qv) > C) return 5000; return Math.exp(bisect((lx) => plumeC(Math.exp(lx), Qv) - C, Math.log(0.05), Math.log(5000), 50)); };

  /* ---- 3D: зуухны өрөө (зүсэлт) ---- */
  const RX0 = -7.6, RW = 6.0, RZ0 = -2.65, RD = 4.1, RH = 3.6, ys = RH / HR; // өрөө 5 × 4 × 3 м (≈1.2 дм/м)
  X.add(X.box(RW, 0.08, RD, "#a8a29e", { r: 0.9 }), RX0 + RW / 2, 0, RZ0 + RD / 2);
  X.add(X.box(RW, RH, 0.1, "#d4dbe3", { r: 0.9 }), RX0 + RW / 2, 0, RZ0);
  X.add(X.box(0.1, RH, RD, "#bfc8d3", { r: 0.9 }), RX0, 0, RZ0 + RD / 2);
  X.add(X.box(RW, 0.07, 1.1, "#e2e8f0", { r: 0.9 }), RX0 + RW / 2, RH, RZ0 + 0.55);
  [[RX0 + RW, 0], [RX0 + RW, RH]].forEach(([x, y]) => X.add(X.box(0.08, 0.08, RD, "#94a3b8"), x, y, RZ0 + RD / 2));
  X.add(X.box(0.08, RH, 0.08, "#94a3b8"), RX0 + RW, 0, RZ0 + RD);
  const layerM = own(X, "#22c55e", { op: 0 }), bulkM = own(X, "#22c55e", { op: 0 });
  const layer = X.box(RW - 0.12, 1, RD - 0.12, layerM); layer.renderOrder = 4; X.add(layer, RX0 + RW / 2, 0, RZ0 + RD / 2);
  const bulk = X.box(RW - 0.12, 1, RD - 0.12, bulkM); bulk.renderOrder = 4; X.add(bulk, RX0 + RW / 2, 0, RZ0 + RD / 2);
  X.tag(layer, "Хийн давхарга: хөнгөн хий таазанд, хүнд хий (LPG) шалан дээр хуримтлагдана");
  const boiler = X.rbox(1.0, 1.9, 0.7, 0.06, "#f8fafc", { r: 0.4 }); X.add(boiler, RX0 + 0.9, 0.08, RZ0 + 0.5); X.tag(boiler, "Хийн зуух (бойлер)");
  const flameM = own(X, "#7c2d12", { e: "#ff7a1a", ei: 1 }); X.add(X.box(0.3, 0.2, 0.02, flameM), RX0 + 0.9, 0.5, RZ0 + 0.86);
  X.add(X.cyl(0.12, 0.12, RH - 1.98, "#9ca3af", { m: 0.6 }), RX0 + 0.9, 1.98, RZ0 + 0.4);
  const PY_ = 2.55, PZ_ = RZ0 + 0.22, pm = X.mat("#ca8a04", { m: 0.5, r: 0.4 });
  const pts = [[RX0 + RW + 0.6, PY_, PZ_], [RX0 + 4.6, PY_, PZ_], [RX0 + 3.0, PY_, PZ_], [RX0 + 2.3, PY_, PZ_], [RX0 + 2.3, 1.2, PZ_], [RX0 + 1.4, 1.2, PZ_], [RX0 + 1.4, 1.6, RZ0 + 0.5]];
  pipeRun(X, pts, 0.05, pm);
  const meter = X.rbox(0.6, 0.7, 0.35, 0.04, "#cbd5e1", { m: 0.3 }); X.add(meter, RX0 + 3.0, PY_ - 0.9, RZ0 + 0.3); X.tag(meter, "Хийн тоолуур (мембрант G6)");
  const sol = new T.Group(); X.add(sol, RX0 + 4.6, PY_, PZ_);
  sol.add(X.box(0.24, 0.2, 0.2, "#1f2937", { m: 0.4 })); const coilM = own(X, "#14532d", { e: "#22c55e", ei: 0.6 }); const coil_ = X.cyl(0.09, 0.09, 0.22, coilM); coil_.position.y = 0.2; sol.add(coil_);
  X.tag(sol, "Цахилгаан соронзон таслах хавхлага (A2 дохиоллоор автоматаар хаана)", () => I.onAction("shut"));
  // холбоосууд (алдагдал хайх): 8
  const JP = [[RX0 + RW + 0.2, PY_, PZ_], [RX0 + 5.3, PY_, PZ_], [RX0 + 4.3, PY_, PZ_], [RX0 + 3.3, PY_, PZ_], [RX0 + 2.7, PY_, PZ_], [RX0 + 2.3, 1.8, PZ_], [RX0 + 1.9, 1.2, PZ_], [RX0 + 1.4, 1.45, RZ0 + 0.42]];
  const joints = JP.map((p, i) => { const j = new T.Mesh(new T.TorusGeometry(0.07, 0.025, 8, 18), X.mat("#94a3b8", { m: 0.7 })); j.position.set(...p); j.rotation.y = Math.PI / 2; if (i === 5 || i === 7) j.rotation.x = Math.PI / 2; X.g.add(j); X.tag(j, `Холбоос №${i + 1} — дарвал зөөврийн мэдрэгчийн датчикийг энд аваачна`, () => { probeI = i; probeHold = false; }); return j; });
  // агааржуулалт: доод (орох), дээд (гарах) сараалж + сэнс
  X.add(X.box(0.04, 0.35, 0.7, "#64748b"), RX0 + 0.06, 0.25, RZ0 + 2.6); X.add(X.box(0.7, 0.35, 0.04, "#64748b"), RX0 + 4.0, RH - 0.55, RZ0 + 0.06);
  const fan = new T.Group(); fan.position.set(RX0 + 4.0, RH - 0.38, RZ0 + 0.1); X.g.add(fan);
  for (let k = 0; k < 4; k++) { const b = X.box(0.08, 0.3, 0.02, "#334155"); b.geometry.translate(0, 0.15, 0); b.rotation.z = k / 4 * TAU; fan.add(b); }
  X.tag(fan, "Агааржуулалтын сэнс (дээд сараалж — гарах; доод сараалж — орох)");
  // суурин мэдрэгчүүд
  const heads = Object.entries(DH).map(([k, d]) => { const g = new T.Group(); X.add(g, RX0 + 3.6, d.y * ys, RZ0 + 0.1);
    g.add(at(X.cyl(0.11, 0.11, 0.16, "#f8fafc", { m: 0.2 }), 0, -0.08, 0.06)); const ledM = own(X, "#14532d", { e: "#22c55e", ei: 0.4 }); const led = X.sphere(0.035, ledM); led.position.set(0, 0.02, 0.18); g.add(led);
    X.tag(g, `Суурин хий мэдрэгч — ${d.n}`); return { k, g, ledM }; });
  const panel = X.rbox(0.9, 1.0, 0.18, 0.04, "#e2e8f0"); X.add(panel, RX0 + 5.4, 1.4, RZ0 + 0.12); X.tag(panel, "Удирдлагын самбар: A1/A2 дохиолол, таслах хавхлагын удирдлага");
  const pScr = X.screen(0.7, 0.4, { px: 220, bg: "#0b1a12", fg: "#7dffb2" }); pScr.mesh.position.set(RX0 + 5.4, 2.05, RZ0 + 0.22); X.g.add(pScr.mesh);
  const beaconM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0 }); const beacon = X.sphere(0.13, beaconM); X.add(beacon, RX0 + 5.4, 2.6, RZ0 + 0.2); X.tag(beacon, "Дуут-гэрлэн дохиолол");
  // гадаа: хоолойн хэсэг, салхины уут, утаан үүл
  X.add(X.box(7.4, 0.06, 4.6, "#86a35a", { r: 0.95 }), 4.1, 0, 0.3);
  const OZ = -1.6, OY = 0.75; X.add(X.cyl(0.09, 0.09, 7.0, "#d9a91a", { m: 0.4 }), 0.75, OY, OZ).rotation.z = -Math.PI / 2;
  for (let x = 1.0; x < 7.6; x += 1.6) X.add(X.box(0.12, OY - 0.06, 0.3, "#64748b"), x, 0.06, OZ);
  const OJ = Array.from({ length: 8 }, (_, i) => [1.2 + i * 0.85, OY, OZ]);
  const ojs = OJ.map((p, i) => { const f = flange(X, p, 0.16, "x"); X.tag(f, `Фланц №${i + 1} — дарвал датчикийг энд аваачна`, () => { probeI = i; probeHold = false; }); return f; });
  const sock = new T.Group(); X.add(sock, 7.3, 0, 1.6); sock.add(X.cyl(0.03, 0.03, 2.2, "#e5e7eb"));
  const sockC = new T.Group(); sockC.position.y = 2.15; sock.add(sockC);
  const sk = X.cyl(0.14, 0.05, 0.8, own(X, "#f97316", { side: true }), { open: true }); sk.rotation.x = Math.PI / 2; sockC.add(sk); X.tag(sock, "Салхины уут — салхи +z (ажиглагч руу)");
  const cone1 = new T.Mesh(new T.ConeGeometry(1, 1, 24, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.5), own(X, "#fde047", { op: 0.25, side: true }));
  const cone2 = new T.Mesh(new T.ConeGeometry(1, 1, 24, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.5), own(X, "#ef4444", { op: 0.4, side: true }));
  cone1.renderOrder = 5; cone2.renderOrder = 6; X.g.add(cone1, cone2);
  X.tag(cone1, "Утаан үүл: шар — ½ LEL бүс, улаан — LEL бүс (тэсрэх аюултай) — зай нь лог масштабаар");
  // зөөврийн мэдрэгч + датчик
  const hand = X.device({ w: 0.9, h: 1.4, d: 0.35, color: "#facc15", screen: { w: 0.7, h: 0.5, y: 1.0, bg: "#0b1a12", fg: "#7dffb2", px: 200 } }); X.add(hand.g, -0.6, 0.0, 2.4, 0.2);
  X.tag(hand.g, "Зөөврийн хий мэдрэгч (каталитик/IR, ppm–%LEL)");
  const probe = new T.Group(); X.g.add(probe); probe.add(X.cyl(0.02, 0.02, 0.6, "#334155")); const ptip = X.sphere(0.045, "#dc2626"); ptip.position.y = -0.02; probe.add(ptip);
  const lbl = X.label("", [RX0 + RW / 2, RH + 0.9, RZ0 + 1.0], { cls: "big" }); const lblO = X.label("", [4.4, 2.6, 0]);
  X.label("Зуухны өрөө 60 м³", [RX0 + 1.4, RH + 0.3, RZ0 + 2.2]);

  /* ---- төлөв ---- */
  let Rn = rng(2025), on = false, valve = true, fan_ = false, tS = 0, Cl = 0, Cm = 0, det = 0, A1hit = null, A2hit = null, calib = null, cal = { ok: false, f: 1 }, leakJ = 0, probeI = 0, probeHold = false, probeT = 0, probePos = new T.Vector3(), recs = [], pg = gate(4), found = false;
  const achE = () => +X.p.ach + (fan_ ? 10 : 0);
  const localC = () => { const g = gas(), up = g.d < 1, h = X.p.det; return up ? (h === "ceil" ? Cl : h === "mid" ? Cm : 0.5 * Cm) : (h === "floor" ? Cl : h === "mid" ? Cm : 0.3 * Cm); };
  const factor = () => { const g = gas(), s = X.p.sens; return s === "ir" ? g.ir : s === "pois" ? g.cat * 0.3 : g.cat; };
  const pctLEL = (C) => C * 100 / gas().lel * 100;
  function simStep(h) {
    const g = gas(), L = leakRate(), Qg = on && valve ? L.Q / 3600 : 0, Qv = achE() * VR / 3600, fl = g.d < 1 ? (g.d < 0.2 ? 0.1 : 0.2) : 0.15, Vl = fl * VR, Vm = VR - Vl, Qx = (g.Qx + 0.08 * achE()) * VR / 3600;
    if (g.d < 1) { const dCl = (Qg + Qv * Cm + Qx * (Cm - Cl) - (Qv + Qg) * Cl) / Vl, dCm = (-Qv * Cm + Qx * (Cl - Cm)) / Vm; Cl += dCl * h; Cm += dCm * h; }
    else { const dCl = (Qg * (1 - Cl) + Qx * (Cm - Cl)) / Vl, dCm = (Qg * Cl + Qx * (Cl - Cm) - (Qv + Qg) * Cm) / Vm; Cl += dCl * h; Cm += dCm * h; }
    Cl = clamp(Cl, 0, 1); Cm = clamp(Cm, 0, 1);
  }
  function detTrue() { if (calib) return calib.C; return X.p.scen === "out" ? 0 : pctLEL(localC()); }
  const mixedC = (t) => { const L = leakRate(), Qg = L.Q / 3600, Qv = achE() * VR / 3600; return Qg / (Qg + Qv) * (1 - Math.exp(-(Qg + Qv) * t / VR)); };
  const tTo20 = () => { const L = leakRate(), Qg = L.Q / 3600, Qv = +X.p.ach * VR / 3600, Cs = 0.2 * gas().lel / 100, a = Qg / (Qg + Qv); if (a <= Cs) return Infinity; return -VR / (Qg + Qv) * Math.log(1 - Cs / a) / 60; };
  const needACH = () => { const L = leakRate(); return L.Q * (100 / (0.2 * gas().lel) - 1) / VR; };
  function replot() {
    if (X.p.scen === "out") {
      const L = leakRate(), xs = [], d2 = distTo(gas().lel / 200, L.Q / 3600), xm = clamp(d2 * 3, 5, 3000);
      for (let i = 0; i <= 40; i++) { const x = xm * (i / 40) ** 1.6 + 0.1; xs.push([+x.toFixed(3), +(plumeC(x, L.Q / 3600) * 100).toPrecision(4)]); }
      X.chartCfg({ x: "салхины дагуух зай x, м", y: "C тэнхлэг дээр, эзл. % (лог)", type: "line", logy: true, xr: [0, +xm.toFixed(1)], yr: [0.001, 100], lines: [{ y: gas().lel, n: "LEL", c: "#e11d48" }, { y: gas().lel / 2, n: "½ LEL", c: "#f59e0b" }], series: [{ n: `Гаусс, анги ${X.p.stab}, u = ${X.p.u} м/с`, c: "#2563eb" }] });
      X.plotSet(0, xs); return;
    }
    X.chartCfg({ x: "t, мин", y: "C, % LEL", type: "line", logy: false, xr: undefined, yr: [0, 110], lines: [{ y: +X.p.A1, n: "A1", c: "#f59e0b" }, { y: A2, n: "A2 → таслах", c: "#e11d48" }],
      series: [{ n: "Мэдрэгч", c: "#e11d48" }, { n: gas().d < 1 ? "Дээд давхарга" : "Доод давхарга", c: "#f97316" }, { n: "Үндсэн хэсэг", c: "#2563eb" }, { n: "Бүрэн холилдсон (онол)", c: "#94a3b8" }] });
  }
  function start() {
    if (X.p.scen === "out") { X.note("Гадаа: тархалтыг шууд тооцоолж харуулна — «Бүртгэх»"); return; }
    on = !on; if (on) { tS = 0; Cl = Cm = 0; det = 0; A1hit = A2hit = null; valve = true; X.plotClear(); replot(); X.step(1); X.note(`Алдагдал эхэллээ: ${leakRate().md * 1000 < 1 ? (leakRate().md * 1e6).toFixed(0) + " мг/с" : (leakRate().md * 1000).toFixed(2) + " г/с"}`); }
    else X.note("Алдагдлыг зогсоолоо");
  }
  function record() {
    const L = leakRate(), Qv = L.Q / 3600, dL = distTo(gas().lel / 100, Qv), t20 = tTo20();
    recs.push({ hole: +X.p.hole, P: +X.p.P, md: L.md * 1000, Q: L.Q, dL, t20 });
    X.row([+X.p.hole, +X.p.P, +(L.md * 1000).toPrecision(4), +L.Q.toPrecision(4), dL >= 5000 ? "> 5000" : +dL.toPrecision(3), Number.isFinite(t20) ? +t20.toFixed(2) : "∞ (хүрэхгүй)"]);
    if (X.p.scen === "out") X.step(2); else if (A1hit != null) X.step(3);
    X.result(`${gas().n}: ${L.ch ? "критик (дууны хурдтай)" : "критик бус"} урсгал, ṁ = <b>${(L.md * 1000).toPrecision(3)} г/с</b> (Q = ${L.Q.toPrecision(3)} м³/ц). ` +
      `Гадаа (анги ${X.p.stab}, u = ${X.p.u} м/с): LEL хүртэл <b>${dL.toPrecision(3)} м</b>, ½ LEL хүртэл ${distTo(gas().lel / 200, Qv).toPrecision(3)} м. ` +
      `Өрөөнд (${X.p.ach} солилт/ц): 20 % LEL хүрэх хугацаа (бүрэн холилдол) ${Number.isFinite(t20) ? "<b>" + t20.toFixed(1) + " мин</b>" : "— хүрэхгүй"}; 20 % LEL-ээс доош барих агааржуулалт ≥ <b>${needACH().toFixed(1)} солилт/ц</b>.` +
      (A1hit != null ? ` Мэдрэгч (${DH[X.p.det].n}) A1-д ${(A1hit / 60).toFixed(1)} мин-д хүрсэн.` : on && tS > 300 ? " ⚠️ Мэдрэгч одоогоор дохиолоогүй — байршлыг шалга!" : ""));
    X.sync();
  }
  const I = {
    title: "Хийн аюулгүй байдал: алдагдлын зарцуулалт, тархалт, тэсрэх бүс, хий мэдрэгчийн шалгалт ба байршил",
    goal: "Хоолой/тоноглолын нүхээр алдагдах хийн <b>массын зарцуулалтыг</b> (критик/критик бус урсгал) тооцоолох; задгай орчинд <b>Гауссын тархалтаар</b> тэсрэх доод хязгаар (НТХ/LEL)-ын бүсийн хэмжээг, битүү өрөөнд агааржуулалтаас хамаарах концентрацийн өсөлтийг тодорхойлох; <b>каталитик/IR мэдрэгчийг</b> жишиг хийгээр шалгаж, метан (хөнгөн) ба LPG (хүнд)-д тохирох байршил, дохиоллын босгыг сонгож, алдагдлыг багажаар хайж олох.",
    kit: ["Зөөврийн хий мэдрэгч (каталитик %LEL, IR, хагас дамжуулагч)", "Суурин мэдрэгч + удирдлагын самбар, дуут-гэрлэн дохиолол, автомат таслах хавхлага", "Жишиг хий 2.5 % CH₄ (50 % LEL), тэг хий", "Савангийн уусмал, хэт авианы алдагдал илрүүлэгч", "Утаа үүсгэгч", "Өрөөний макет (зуух, агааржуулалт), гадаа хоолойн хэсэг"],
    theory: "<p><b>Алдагдлын зарцуулалт.</b> P/P<sub>a</sub> ≥ ((k + 1)/2)<sup>k/(k−1)</sup> (CH₄-д ≈ 1.84) бол критик: ṁ = C<sub>d</sub>·A·P·√[(k·M/(R·T))·(2/(k + 1))<sup>(k+1)/(k−1)</sup>]; критик бус: ṁ = C<sub>d</sub>·A·P·√[(2·M/(R·T))·(k/(k − 1))·((P<sub>a</sub>/P)<sup>2/k</sup> − (P<sub>a</sub>/P)<sup>(k+1)/k</sup>)], C<sub>d</sub> ≈ 0.62–0.85. P<sub>a</sub> = 87 кПа (Улаанбаатар).</p>" +
      "<p><b>Гауссын тархалт:</b> C(x,y,z) = (Q/(2π·u·σ<sub>y</sub>·σ<sub>z</sub>))·exp(−y²/2σ<sub>y</sub>²)·[exp(−(z − H)²/2σ<sub>z</sub>²) + exp(−(z + H)²/2σ<sub>z</sub>²)], σ(x) — Паскуиллын тогтворшлын анги (A–F, Бриггсийн задгай газрын томьёо). Ойрын зай (< 10 м), шахмал урсгал (jet), хүнд хий (LPG)-д загварын хязгаартай.</p>" +
      "<p><b>Тэсрэх хязгаар:</b> CH₄ 5.0 % (ДТХ 15), C₃H₈ 2.1 % (9.5), C₄H₁₀ 1.8 % (8.4), H₂ 4.0 % (75); %LEL = C/LEL·100. <b>Өрөө (бүрэн холилдол):</b> C(t) = (Q<sub>g</sub>/(Q<sub>g</sub> + Q<sub>v</sub>))·(1 − e<sup>−(Q<sub>g</sub>+Q<sub>v</sub>)·t/V</sup>); 20 % LEL-ээс доош барих агааржуулалт Q<sub>v</sub> = Q<sub>g</sub>·(100/(0.2·LEL) − 1). Бодит өрөөнд хий давхаргажина (хоёр бүсийн загвар).</p>" +
      "<p><b>Мэдрэгчийн байршил:</b> CH₄ d = 0.55 → тааз (таазнаас ≤ 0.3 м доор); LPG d = 1.5–2 → шал (шалнаас ≤ 0.3 м дээр, нүх, гүдгэр!). Дохиолол: 10–20 % LEL (A1), 40 % LEL (A2 → таслах). Каталитик мэдрэгчид O₂ > 10 % хэрэгтэй, силикон/H₂S-ээр хордоно; IR нь H₂-ыг мэдрэхгүй; хөндлөн мэдрэмжийн коэффициент (жишээ: LPG-д каталитик ≈ 0.65). T<sub>90</sub>: каталитик ≈ 20 с, IR ≈ 10 с.</p>" +
      "<p><b>Санамж:</b> 3 бар-ын даралттай 3 мм нүх жижиг зуухны өрөөг агааржуулалтгүй үед хэдхэн минутад дохиоллын түвшинд хүргэнэ; таазны мэдрэгч LPG-г хэзээ ч «харахгүй». Bump test хийгээгүй мэдрэгч бол чимэглэл.</p>",
    safety: "Алдагдал илэрмэгц: гал, оч, цахилгаан унтраалга хэрэглэхгүй; хийн хаалтыг хааж, цонх онгойлгон, хүмүүсийг гаргаж, 1800-аас гадаа гарч мэдэгдэх; мэдрэгчийг тогтмол шалгаж тохируулах (bump test).",
    steps: ["Мэдрэгчийг цэвэр агаарт тэглэж 50 % LEL жишиг хийгээр заалтыг шалган тохируулна", "Алдагдлын нүхний хэмжээ, даралтыг сонгож зарцуулалтыг тооцоолно", "Гадаа: салхины хурд, тогтворшлын ангиар LEL, ½ LEL-ийн зайг тодорхойлно", "Дотор: агаар сэлгэлтийн үед концентрацийн өсөлтийг ажиглаж дохиолол ажиллах хугацааг бүртгэнэ", "Мэдрэгчийг тааз/шалны түвшинд байрлуулж метан, LPG-д харьцуулна", "Зөөврийн багажаар алдагдлын цэгийг хайж олно"],
    params: [
      { k: "gas", n: "Хий", opts: Object.entries(GAS).map(([k, v]) => [k, v.n]), v: "ch4" },
      { k: "P", n: "Шугамын даралт (изб.)", u: "кПа", min: 2, max: 6000, step: 1, v: 300 },
      { k: "hole", n: "Нүхний диаметр", u: "мм", min: 0.2, max: 25, step: 0.1, v: 3 },
      { k: "scen", n: "Хувилбар", opts: [["in", "Дотор: зуухны өрөө 60 м³"], ["out", "Гадаа: хоолойн хэсэг"]], v: "in" },
      { k: "ach", n: "Агаар солилт", u: "солилт/ц", min: 0, max: 12, step: 0.5, v: 1 },
      { k: "u", n: "Салхины хурд u", u: "м/с", min: 0.5, max: 10, step: 0.5, v: 2 },
      { k: "stab", n: "Тогтворшлын анги (Паскуилл)", opts: [["A", "A — маш тогтворгүй"], ["B", "B"], ["C", "C"], ["D", "D — саармаг"], ["E", "E"], ["F", "F — маш тогтвортой (шөнө)"]], v: "D" },
      { k: "det", n: "Суурин мэдрэгчийн өндөр", opts: Object.entries(DH).map(([k, v]) => [k, v.n]), v: "ceil" },
      { k: "A1", n: "Дохиолол A1", u: "% LEL", min: 10, max: 25, step: 1, v: 20 },
      { k: "sens", n: "Мэдрэгч", opts: Object.entries(SENS).map(([k, v]) => [k, v.n]), v: "cat" },
    ],
    actions: [{ k: "cal", n: "Тэглэх / жишиг хий (bump test)", icon: "check" }, { k: "leak", n: "Алдагдал эхлүүлэх / зогсоох", pri: true, icon: "play" }, { k: "srv", n: "Зөөврийн багажаар хайх (дарж байх)", hold: true, icon: "zap" }, { k: "vent", n: "Агааржуулах (+10 солилт/ц)", icon: "plus" }, { k: "shut", n: "Таслах хавхлага хаах / нээх", icon: "minus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, мин", y: "C, % LEL", type: "line", series: [{ n: "Мэдрэгч", c: "#e11d48" }] },
    cols: ["Нүх, мм", "P, кПа", "ṁ, г/с", "Q, м³/ц", "LEL хүртэл зай, м", "20 % LEL хүрэх хугацаа, мин"],
    view: { pos: [0, 9.4, 15.5], target: [-0.6, 1.4, -0.4] },
    reset() { Rn = rng(2025); on = false; valve = true; fan_ = false; tS = 0; Cl = Cm = 0; det = 0; A1hit = A2hit = null; calib = null; cal = { ok: false }; leakJ = Math.floor(Rn() * 8); probeI = 0; probeHold = false; found = false; recs = []; X.clearRows(); X.result(null); X.plotClear(); replot(); },
    onParam(k) {
      if (k === "scen" || k === "gas") { on = false; Cl = Cm = 0; tS = 0; X.plotClear(); found = false; leakJ = Math.floor(Rn() * 8); }
      if (k === "sens") { cal = { ok: false }; if (X.p.sens !== "pois") X.note("Мэдрэгчийг солив — дахин тэглэж, жишиг хийгээр шалгана"); }
      if (k === "det" && on) X.step(4);
      replot();
    },
    onAction(k, down) {
      if (k === "cal") { if (calib) return; calib = { t: 0, C: 0, ph: 0 }; X.note("Цэвэр агаарт тэглэж байна… дараа нь 2.5 % CH₄ (50 % LEL) жишиг хий"); }
      else if (k === "leak") start();
      else if (k === "srv") { probeHold = !!down; if (down) probeT = 0; else { const near = probeI === leakJ; if (near) { found = true; X.step(5); X.note(`Алдагдал олдлоо: ${X.p.scen === "out" ? "фланц" : "холбоос"} №${leakJ + 1} — савангийн уусмалаар баталгаажуулна`); } } }
      else if (k === "vent") { fan_ = !fan_; X.note(fan_ ? "Яаралтай агааржуулалт асав (+10 солилт/ц)" : "Агааржуулалт хэвийн"); }
      else if (k === "shut") { valve = !valve; X.note(valve ? "Таслах хавхлага нээгдлээ" : "Таслах хавхлага хаагдлаа — алдагдал зогсов"); }
      else if (k === "rec") record();
    },
    tick(dt, t) {
      const g = gas(), sdt = dt * SPD;
      if (on && X.p.scen === "in") { const n = Math.ceil(sdt / 1); for (let i = 0; i < n; i++) simStep(sdt / n); tS += sdt; }
      else if (!on && X.p.scen === "in") { const n = Math.ceil(sdt / 1); for (let i = 0; i < n; i++) simStep(sdt / n); }
      // bump test / тохируулга
      if (calib) { calib.t += dt * 10; calib.C = calib.t < 20 ? 0 : 50 * (X.p.sens === "ir" ? 1 : X.p.sens === "pois" ? 0.3 : 1);
        if (calib.t > 20 + 3 * SENS[X.p.sens].t90) { const r = det; calib = null; if (Math.abs(r - 50) <= 5) { cal = { ok: true }; X.step(0); X.note(`Bump test ✓: заалт ${r.toFixed(0)} % LEL (жишиг 50 %) — мэдрэгч ажиллагаатай`); } else { cal = { ok: false }; X.note(`Bump test ✗: заалт ${r.toFixed(0)} % LEL (жишиг 50 %) — мэдрэгч хордсон/гэмтэлтэй, солих!`, true); } } }
      // мэдрэгчийн 1-р эрэмбийн хоцрогдол (T90), шуугиан
      const tau = SENS[X.p.sens].t90 / 2.303, tgt = calib ? calib.C : detTrue() * (calib ? 1 : factor()), eff = calib ? dt * 10 : (on ? sdt : dt * 4);
      det += (tgt - det) * clamp(eff / tau, 0, 1);
      const reading = clamp(det + (det > 0.5 || on ? gss(Rn) * 0.8 : 0), 0, 100);
      if (on && !calib) {
        if (A1hit == null && reading >= +X.p.A1) { A1hit = tS; X.note(`A1 дохиолол: ${reading.toFixed(0)} % LEL (t = ${(tS / 60).toFixed(1)} мин)`, true); }
        if (A2hit == null && reading >= A2) { A2hit = tS; valve = false; X.note(`A2 дохиолол ${A2} % LEL → таслах хавхлага автоматаар хаагдлаа`, true); }
        if (pg(dt)) { const tm = +(tS / 60).toFixed(3); X.plot(0, tm, +reading.toFixed(2)); X.plot(1, tm, +pctLEL(Cl).toFixed(2)); X.plot(2, tm, +pctLEL(Cm).toFixed(2)); X.plot(3, tm, +pctLEL(mixedC(tS)).toFixed(2)); }
      }
      // 3D: давхарга
      const up = g.d < 1, fl = up ? (g.d < 0.2 ? 0.1 : 0.2) : 0.15, lh = fl * RH, lv = pctLEL(Cl), bv = pctLEL(Cm);
      layer.position.y = up ? RH - lh : 0.08; layer.scale.y = lh - 0.04; bulk.position.y = up ? 0.08 : lh + 0.08; bulk.scale.y = RH - lh - 0.12;
      const cg = (v) => ramp([[0, "#22c55e"], [20, "#facc15"], [40, "#f97316"], [100, "#dc2626"]], v);
      layerM.color.copy(X.col(cg(lv))); layerM.opacity = X.p.scen === "in" ? clamp(lv / 50, 0, 1) * 0.6 : 0; bulkM.color.copy(X.col(cg(bv))); bulkM.opacity = X.p.scen === "in" ? clamp(bv / 50, 0, 1) * 0.4 : 0;
      heads.forEach((h) => { const act = h.k === X.p.det; h.g.visible = true; h.ledM.emissive.copy(X.col(!act ? "#334155" : reading >= A2 ? "#ef4444" : reading >= +X.p.A1 ? "#f59e0b" : "#22c55e")); h.ledM.emissiveIntensity = act ? 1 : 0.1; });
      beaconM.emissiveIntensity = reading >= +X.p.A1 && on ? (Math.sin(t * 12) > 0 ? 2 : 0.1) : 0;
      coilM.emissive.copy(X.col(valve ? "#22c55e" : "#ef4444")); flameM.emissiveIntensity = valve ? 1 + 0.3 * Math.sin(t * 9) : 0;
      fan.rotation.z += dt * (fan_ ? 20 : +X.p.ach > 0 ? 3 : 0);
      // гадаа: үүл
      const L = leakRate(), Qv = L.Q / 3600, out = X.p.scen === "out", src = OJ[leakJ];
      const ls = (d) => 1.4 * Math.log10(1 + d);
      const d1 = distTo(g.lel / 100, Qv), d2 = distTo(g.lel / 200, Qv), l2 = Math.min(4.2, ls(d2)), l1 = Math.min(4.2, ls(d1));
      cone1.visible = cone2.visible = out; cone1.position.set(src[0], OY + 0.05, OZ + 0.1); cone2.position.copy(cone1.position);
      cone1.scale.set(Math.max(0.02, 0.32 * l2), Math.max(0.02, 0.22 * l2), Math.max(0.02, l2)); cone2.scale.set(Math.max(0.01, 0.3 * l1), Math.max(0.01, 0.2 * l1), Math.max(0.01, l1));
      if (out) { cone1.position.y += up ? 0.0 : -0.05; }
      sockC.rotation.x = (1 - clamp(+X.p.u / 8, 0, 1)) * 1.1; sockC.rotation.z = 0.08 * Math.sin(t * (1 + +X.p.u));
      // датчик: дарж байх үед холбоосуудаар явна
      if (probeHold) { probeT += dt; if (probeT > 1.3) { probeT = 0; probeI = (probeI + 1) % 8; } }
      const jp = out ? OJ[probeI] : JP[probeI]; _p3.set(jp[0] + 0.0, jp[1] + 0.12, jp[2] + 0.18); probePos.lerp(_p3, clamp(dt * 5, 0, 1)); probe.position.copy(probePos);
      const dist = Math.abs(probeI - leakJ), ppmL = Math.min(1e5, L.md * 1e6 * 40) * Math.exp(-dist * 2.2) + (out ? 0 : localC() * 1e6 * 0.5);
      const ppm = (on || out) && valve ? ppmL : (out ? 0 : localC() * 1e6 * 0.5);
      setS(hand.scr, [ppm >= 10000 ? `${(ppm / (g.lel * 100)).toFixed(0)} %LEL` : `${ppm.toFixed(0)} ppm`, probeHold ? "▶ хайж байна" : `№${probeI + 1}`]);
      setS(pScr, [`${reading.toFixed(0)} % LEL`, valve ? "ХАВХЛАГА НЭЭЛТТЭЙ" : "ХАВХЛАГА ХААЛТТАЙ"]);
      setL(lbl, X.p.scen === "in" ? (on ? `t = ${(tS / 60).toFixed(1)} мин · мэдрэгч ${reading.toFixed(0)} % LEL · давхарга ${lv.toFixed(0)} % LEL${!valve ? " · хаалттай" : ""}` : "Дотор: «Алдагдал эхлүүлэх»") : "Гадаа хувилбар — баруун талд");
      setL(lblO, out ? `LEL ${d1.toPrecision(2)} м · ½LEL ${d2.toPrecision(2)} м` : "");
    },
    read() {
      const L = leakRate(), Qv = L.Q / 3600, g = gas(), reading = clamp(det, 0, 100);
      return [["ṁ", (L.md * 1000).toPrecision(3), "г/с"], ["Q", L.Q.toPrecision(3), "м³/ц"], ["Урсгал", L.ch ? `критик (P/Pa ≥ ${L.crit.toFixed(2)})` : "критик бус"],
        ["Мэдрэгч", `${reading.toFixed(1)} % LEL`, `(${(reading / 100 * g.lel * 1e4).toFixed(0)} ppm)`], ["Өрөө дундаж", pctLEL((Cl * (VR * (g.d < 1 ? (g.d < 0.2 ? 0.1 : 0.2) : 0.15)) + Cm * VR * (1 - (g.d < 1 ? (g.d < 0.2 ? 0.1 : 0.2) : 0.15))) / VR).toFixed(1), "% LEL"],
        ["Давхарга", pctLEL(Cl).toFixed(1), "% LEL"], ["A1 хүрсэн", A1hit != null ? (A1hit / 60).toFixed(1) : "—", "мин"], ["20 % LEL (бүрэн холилдол)", Number.isFinite(tTo20()) ? tTo20().toFixed(1) : "∞", "мин"],
        ["LEL / ½LEL зай (гадаа)", `${distTo(g.lel / 100, Qv).toPrecision(3)} / ${distTo(g.lel / 200, Qv).toPrecision(3)}`, "м"], ["Шаардлагатай агааржуулалт", needACH().toFixed(1), "солилт/ц"],
        ["T90 мэдрэгч", SENS[X.p.sens].t90, "с"], ["Bump test", cal.ok ? "✓" : "хийгээгүй/✗"], ["Таслах хавхлага", valve ? "нээлттэй" : "хаалттай"], ["Хайлт", found ? `олдсон №${leakJ + 1}` : "—"]];
    },
    busy: () => on || !!calib || probeHold,
    snap: () => ({ on, valve, fan_, tS, Cl, Cm, leakJ, found }),
    load(s) { if (!s) return; on = !!s.on; valve = s.valve !== false; fan_ = !!s.fan_; tS = +s.tS || 0; Cl = +s.Cl || 0; Cm = +s.Cm || 0; leakJ = +s.leakJ || 0; found = !!s.found; replot(); },
  };
  return I;
};

/* ======================= dehy — хатаалт (TEG), гидрат, ингибитор ======================= */
GE.dehy = (X) => {
  const QG = 1.0, QH = QG * 1e6 / 24; // сая м³/хон (жишээ суурь), м³/ц
  const INH = { none: { n: "Ингибиторгүй" }, meoh: { n: "Метанол (K = 1297, M = 32)", K: 1297, M: 32 }, meg: { n: "MEG (K = 2222, M = 62)", K: 2222, M: 62 } };
  const gam = () => +X.p.gam;
  // TEG: тэнцвэрийн шүүдэр цэг (30 °C-ийн контакт) — цэвэршилтийн логарифмаар шугаман интерполяц
  const TDP = [[Math.log10(1.5), -5], [Math.log10(0.5), -25], [Math.log10(0.1), -45]];
  function tdEq(lean, Tc) { const lx = Math.log10(Math.max(0.01, 100 - lean)); let t;
    if (lx >= TDP[1][0]) t = TDP[1][1] + (lx - TDP[1][0]) * (TDP[0][1] - TDP[1][1]) / (TDP[0][0] - TDP[1][0]); else t = TDP[2][1] + (lx - TDP[2][0]) * (TDP[1][1] - TDP[2][1]) / (TDP[1][0] - TDP[2][0]);
    return t + 0.95 * (Tc - 30); }
  const purMax = () => X.p.strip ? 99.9 - 0.02 * (204 - +X.p.Treb) : 98.6 - 0.075 * (204 - +X.p.Treb);
  function unit(circ = +X.p.circ, lean0 = +X.p.teg) {
    const P = +X.p.P, Tin = +X.p.Tin, g = gam(), lean = Math.min(lean0, purMax()), Win = bukacek(P, Tin, g), Td = tdEq(lean, Tin), Weq = bukacek(P, Td, g);
    const flood = clamp((circ - 40) / 40, 0, 0.6), N = +X.p.trays * 0.25 * (1 - flood), A = 0.2 * circ * (1 - 0.5 * flood);
    const E = Math.abs(A - 1) < 1e-6 ? N / (N + 1) : (A ** (N + 1) - A) / (A ** (N + 1) - 1);
    const Wout = Win - E * (Win - Weq), dew = dewOf(P, Wout, g), wkg = (Win - Wout) * 1e-6 * QH;
    return { P, Tin, lean, Win, Weq, Td, E, N, A, Wout, dew, wkg, teg: circ * wkg, Qreb: 275 * circ * wkg / 3600, flood, limited: lean0 > purMax() + 1e-9 };
  }
  function inhib() {
    const P = +X.p.P, Tl = +X.p.Tg, g = gam(), Th = hydT(P, g), dT = Th - Tl + 3, I_ = INH[X.p.inh];
    if (!I_.K || dT <= 0) return { Th, dT, w: 0, kgd: 0, water: 0, loss: 0 };
    const w = 100 * dT * I_.M / (I_.K + dT * I_.M), water = Math.max(0, bukacek(P, +X.p.Tin, g) - bukacek(P, Tl, g)) * 1e-6 * QG * 1e6;
    const loss = X.p.inh === "meoh" ? 16 * w * QG * Math.max(0.3, 1 + 0.03 * Tl) : 0;
    return { Th, dT, w, water, aq: water * w / (100 - w), loss, kgd: water * w / (100 - w) + loss };
  }

  /* ---- 3D: гидратын үүр ---- */
  const HC = new T.Group(); X.add(HC, -5.6, 0, 0.6);
  HC.add(X.rbox(2.2, 0.3, 2.0, 0.05, "#334155"));
  const jacket = X.cyl(0.82, 0.82, 2.2, own(X, "#93c5fd", { op: 0.22, side: true }), { seg: 32, open: true }); jacket.position.y = 0.3; jacket.renderOrder = 2; HC.add(jacket);
  const cellW = X.cyl(0.5, 0.5, 1.6, own(X, "#e0f2fe", { op: 0.25, side: true }), { seg: 32 }); cellW.position.y = 0.55; cellW.renderOrder = 3; HC.add(cellW);
  const waterM = own(X, "#3b82f6", { op: 0.45 }); const wat = X.cyl(0.47, 0.47, 0.6, waterM, { seg: 28 }); wat.position.y = 0.57; wat.renderOrder = 2; HC.add(wat);
  [0.55, 2.15].forEach((y) => { const f = X.cyl(0.6, 0.6, 0.14, "#9aa3ad", { m: 0.8, r: 0.3 }); f.position.y = y - (y > 1 ? 0 : 0.14); HC.add(f); });
  const shaft = new T.Group(); shaft.position.y = 0.6; HC.add(shaft); shaft.add(at(X.cyl(0.025, 0.025, 1.9, "#cbd5e1", { m: 0.8 }), 0, 0, 0));
  [0, 1].forEach((k) => { const b = X.box(0.6, 0.12, 0.03, "#cbd5e1", { m: 0.8 }); b.position.y = 0.15; b.rotation.y = k * Math.PI / 2; shaft.add(b); });
  const smot = X.cyl(0.18, 0.18, 0.4, "#1f2937"); smot.position.y = 2.3; HC.add(smot);
  const crysG = new T.IcosahedronGeometry(0.05, 0), crysM = own(X, "#f8fafc", { r: 0.3, e: "#e0f2fe", ei: 0.3 }), NCR = 90;
  const crys = new T.InstancedMesh(crysG, crysM, NCR); crys.count = 0; HC.add(crys);
  const Rc = rng(77); for (let i = 0; i < NCR; i++) { const a = Rc() * TAU, r = Math.sqrt(Rc()) * 0.42, y = 0.6 + (Rc() < 0.6 ? 0.55 + Rc() * 0.15 : Rc() * 0.6); _m4.compose(_p3.set(Math.cos(a) * r, y, Math.sin(a) * r), _q.setFromAxisAngle(UP, Rc() * 3), _s3.setScalar(0.6 + Rc() * 1.2)); crys.setMatrixAt(i, _m4); }
  const gHC = gauge(X, { r: 0.28, max: 15, unit: "МПа", name: "P үүр", dec: 0 }); gHC.g.position.set(0.7, 2.25, 0.4); HC.add(gHC.g);
  X.tag(cellW, "Гидратын үүр (сапфир цонхтой, 0–15 МПа, хутгууртай) — хөргөх хүрэм дотор");
  const circ_ = X.device({ w: 1.4, h: 1.6, d: 1.2, color: "#f1f5f9", screen: { w: 1.1, h: 0.45, y: 1.25, bg: "#1e1b4b", fg: "#fde68a", px: 240 } }); X.add(circ_.g, -7.2, 0, -1.6, 0.4);
  X.tag(circ_.g, "Хөргөх/халаах циркулятор (−20…+40 °C)");
  X.g.add(X.tube([[-6.9, 0.8, -1.0], [-6.3, 1.2, -0.2], [-6.1, 1.6, 0.3]], 0.05, "#1f2937")); X.g.add(X.tube([[-7.4, 0.8, -1.0], [-7.0, 1.8, -0.4], [-6.3, 2.2, 0.4]], 0.05, "#1f2937"));
  const mir = X.device({ w: 1.5, h: 1.0, d: 1.1, color: "#e2e8f0", screen: { w: 1.2, h: 0.42, y: 0.68, bg: "#04120a", fg: "#7dffb2", px: 260 } }); X.add(mir.g, -2.9, 0, 2.2, -0.2);
  X.tag(mir.g, "Шүүдэр цэг хэмжигч (хөргөсөн толь, ±0.5 °C)");
  /* ---- 3D: TEG блок ---- */
  X.add(X.box(7.6, 0.14, 3.6, "#475569", { m: 0.3 }), 3.6, 0, -0.6);
  const CXc = 0.9, CZc = -1.2, CH = 5.2;
  const shell = X.cyl(0.55, 0.55, CH, own(X, "#cbd5e1", { op: 0.32, side: true }), { seg: 30 }); shell.renderOrder = 3; X.add(shell, CXc, 0.14, CZc);
  const caps = [0.14, CH + 0.14].map((y) => { const c = X.sphere(0.55, "#94a3b8", { m: 0.5 }); c.scale.y = 0.35; X.add(c, CXc, y, CZc); return c; });
  const trays = []; for (let i = 0; i < 10; i++) { const t_ = X.cyl(0.52, 0.52, 0.03, "#64748b", { m: 0.5 }); X.add(t_, CXc, 0.9 + i * 0.42, CZc); trays.push(t_); }
  X.tag(shell, "TEG контактор (тавагт абсорбер): хий доороос дээш, гликоль дээрээс доош");
  const tegDown = flowDots(X, Array.from({ length: 22 }, (_, i) => [CXc + (i % 2 ? 0.35 : -0.35), 4.9 - i * 0.2, CZc + 0.1]), 30, 0.035, "#a16207");
  const gasUp = flowDots(X, [[CXc, 0.5, CZc], [CXc, 5.2, CZc]], 26, 0.05, "#bae6fd", { var: true });
  const flash = X.cyl(0.35, 0.35, 1.2, "#94a3b8", { m: 0.5 }); flash.rotation.z = -Math.PI / 2; X.add(flash, 2.4, 0.7, 0.4); X.tag(flash, "Флэш сав (баян гликолын хийг ялгах)");
  const hx = X.rbox(1.2, 0.5, 0.6, 0.05, "#64748b", { m: 0.5 }); X.add(hx, 3.2, 0.14, -1.6); for (let k = 0; k < 8; k++) X.add(X.box(0.02, 0.55, 0.65, "#94a3b8"), 2.7 + k * 0.14, 0.14, -1.6);
  X.tag(hx, "Ядуу/баян гликолын дулаан солилцуур");
  const reb = X.cyl(0.55, 0.55, 2.2, "#b45309", { m: 0.4 }); reb.rotation.z = -Math.PI / 2; X.add(reb, 4.4, 0.75, -0.9); X.tag(reb, "Ребойлер (сэргээгч) 180–206 °C, стриппинг хий");
  const still = X.cyl(0.18, 0.18, 1.7, "#78716c", { m: 0.5 }); X.add(still, 5.0, 1.25, -0.9); X.tag(still, "Нэрэх багана (still column) — усны уур гарна");
  const fireM = own(X, "#7c2d12", { e: "#ff6a1a", ei: 0 }); const fire = X.cyl(0.3, 0.3, 0.03, fireM); fire.rotation.z = Math.PI / 2; X.add(fire, 6.62, 0.75, -0.9);
  const vapM = own(X, "#f1f5f9", { op: 0.3 }); const vap = [0, 1, 2].map(() => { const s = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), vapM); s.renderOrder = 3; X.g.add(s); return s; });
  const pump = new T.Group(); X.add(pump, 2.6, 0.14, 1.1); pump.add(X.rbox(0.5, 0.4, 0.4, 0.04, "#1d4ed8")); const pm_ = X.cyl(0.16, 0.16, 0.5, "#334155"); pm_.rotation.z = Math.PI / 2; pm_.position.set(0.5, 0.2, 0); pump.add(pm_);
  X.tag(pump, "Гликолын насос");
  [[[CXc + 0.4, 0.5, CZc + 0.3], [1.8, 0.7, 0.3], [2.4, 0.9, 0.4]], [[3.0, 0.75, 0.4], [3.2, 0.7, -1.2]], [[3.6, 0.5, -1.4], [4.0, 0.9, -0.9]], [[5.2, 0.5, -0.4], [3.6, 0.35, 1.0], [2.9, 0.3, 1.1]], [[2.4, 0.4, 1.1], [1.6, 2.5, 0.0], [CXc + 0.45, 4.9, CZc + 0.3]]]
    .forEach((p) => X.g.add(X.tube(p, 0.04, "#a16207", { m: 0.4 })));
  X.g.add(X.tube([[-1.4, 0.55, CZc], [0.2, 0.55, CZc], [CXc - 0.5, 0.6, CZc]], 0.08, "#9aa3ad", { m: 0.6 })); X.g.add(X.tube([[CXc, CH + 0.3, CZc], [CXc, CH + 0.7, CZc], [-1.0, CH + 0.6, CZc]], 0.08, "#9aa3ad", { m: 0.6 }));
  // гидратаар бөглөрөх хоолойн хэсэг
  const plug = new T.Group(); X.add(plug, 3.4, 0.55, 2.3);
  const pw = X.cyl(0.32, 0.32, 4.2, own(X, "#cbd5e1", { op: 0.3, side: true }), { seg: 24, open: true }); pw.rotation.z = -Math.PI / 2; pw.position.x = -2.1; pw.renderOrder = 3; plug.add(pw);
  const plugM = own(X, "#f8fafc", { r: 0.4, op: 0.92 }); const pl = X.cyl(0.3, 0.3, 1.6, plugM, { seg: 20 }); pl.rotation.z = -Math.PI / 2; pl.position.x = -0.6; plug.add(pl);
  [-2.1, 2.1].forEach((x) => { const f = X.cyl(0.42, 0.42, 0.1, "#8b95a1", { m: 0.6 }); f.rotation.z = -Math.PI / 2; f.position.x = x - 0.05; plug.add(f); });
  X.tag(pw, "Шугамын хэсэг (хөрсөн дэх, T_g) — хатаагаагүй хий гидратаар бөглөрнө");
  const plugDots = flowDots(X, [[1.3, 0.55, 2.3], [5.5, 0.55, 2.3]], 24, 0.05, "#bae6fd");
  const lbl = X.label("", [-1.0, 4.2, 0], { cls: "big" }); X.label("Гидратын үүр", [-5.6, 3.1, 0.6]); X.label("TEG контактор", [CXc, CH + 1.0, CZc]); X.label("Ребойлер", [4.6, 2.9, -0.9]); const lblPl = X.label("", [3.4, 1.4, 2.3]);

  /* ---- төлөв ---- */
  let dir = 0, Rn = rng(1934), Tc = 20, Pc = 6, P0 = 6, h = 0, nuc = false, sub = 3, cool = 0, Td_diss = null, marks = [], U = null, Wdisp = null, run = 0, injected = false, recs = [], plugF = 0, inhDose = null, dewM = null;
  const ThCell = (P) => hydT(P, gam()) - (injected && inhDose?.w ? INH[X.p.inh].K * inhDose.w / (INH[X.p.inh].M * (100 - inhDose.w)) : 0);
  function refill() { P0 = Pc = +X.p.P; h = 0; nuc = false; sub = 2 + 2 * Rn(); Td_diss = null; }
  function replot() {
    U = unit();
    if (X.p.test === "unit") {
      const pur = [98.5, 99.0, 99.5, 99.9], pal = ["#94a3b8", "#60a5fa", "#2563eb", "#1e3a8a"], ser = pur.map((p, i) => ({ n: `TEG ${p} %`, c: pal[i] }));
      ser.push({ n: "Одоогийн", c: "#e11d48" });
      X.chartCfg({ x: "Эргэлт, л TEG / кг H₂O", y: "Гаралтын шүүдэр цэг, °C", type: "line", logy: false, xr: [10, 50], yr: undefined, lines: [{ y: -10, n: "шаардлага −10 °C", c: "#16a34a" }, { y: -20, n: "өвөл −20 °C", c: "#0ea5e9" }], series: ser });
      pur.forEach((p, i) => { const pts = []; for (let c = 10; c <= 50; c += 2.5) pts.push([c, +unit(c, Math.min(p, 99.95)).dew.toFixed(2)]); X.plotSet(i, pts); });
      X.plotSet(4, [[+X.p.circ, +U.dew.toFixed(2)]]); return;
    }
    const g = gam(), hc = [], hi = [], dw = [], path = [];
    for (let i = 0; i <= 14; i++) { const P = 0.5 * (24 ** (i / 14)); hc.push([+hydT(P, g).toFixed(2), +P.toFixed(3)]); if (injected && inhDose?.w) hi.push([+ThCell(P).toFixed(2), +P.toFixed(3)]); const d = dewOf(P, bukacek(+X.p.P, +X.p.Tin, g), g); if (d > -40 && d < 60) dw.push([+d.toFixed(2), +P.toFixed(3)]); }
    for (let i = 0; i <= 10; i++) { const f = i / 10; path.push([+lerp(+X.p.Tin, +X.p.Tg, 1 - Math.exp(-3 * f)).toFixed(2), +(+X.p.P * (1 - 0.15 * f)).toFixed(3)]); }
    X.chartCfg({ x: "T, °C", y: "P, МПа (лог)", type: "both", logy: true, xr: [-30, 50], yr: [0.5, 15], lines: [], series: [{ n: "Гидрат (Хаммершмидт + Катц)", c: "#2563eb" }, { n: "Гидрат + ингибитор", c: "#7c3aed" }, { n: "Хэмжсэн (задрал)", c: "#e11d48" }, { n: "Усны шүүдэр (оролт)", c: "#0ea5e9" }, { n: "Шугамын P–T зам", c: "#f59e0b" }] });
    X.plotSet(0, hc); X.plotSet(1, hi); X.plotSet(2, marks.map((m) => [+m.T.toFixed(2), +m.P.toFixed(3)])); X.plotSet(3, dw); X.plotSet(4, path);
  }
  function mark() {
    if (X.p.test !== "cell") { X.note("Гидратын үүрийн горимд", true); return; }
    const kind = h > 0 && dir > 0 ? "үүсэлт (хэт хөргөлттэй)" : Td_diss != null && h === 0 ? "задрал (сүүлчийн талст хайлсан)" : h > 0 ? "талст байгаа" : "талстгүй";
    const T_ = (Td_diss != null && h === 0 ? Td_diss : Tc) + 0.15 * gss(Rn), P = Pc, Te = ThCell(P);
    if (!(h > 0) && Td_diss == null) { X.note("Талст алга — эхлээд хөргөж гидрат үүсгэнэ", true); return; }
    marks.push({ P, T: T_, kind });
    X.row([+P.toFixed(3), +T_.toFixed(2), +bukacek(P, +X.p.Tin, gam()).toFixed(0), "—", "—", "—", `${kind}; тэнцвэрээс ${nfs(T_ - Te, 2)} °C`]);
    if (h > 0 && dir > 0) X.note(`Тэмдэглэв: ${T_.toFixed(2)} °C — үүсэлтийн цэг хэт хөргөлтөөс болж тэнцвэрээс ${(Te - T_).toFixed(1)} °C доор; задралын цэгийг ашиглана`, true);
    else X.note(`Тэмдэглэв: P = ${P.toFixed(2)} МПа, T = ${T_.toFixed(2)} °C (${kind})`);
    if (new Set(marks.map((m) => Math.round(m.P * 2))).size >= 3) { X.step(0); X.step(1); }
    replot(); X.sync();
  }
  function record() {
    if (X.p.test !== "unit") { mark(); return; }
    const u = U, d = dewM ?? u.dew, ok = d <= -10;
    recs.push({ circ: +X.p.circ, lean: u.lean, dew: d, ok });
    X.row([+X.p.P, +hydT(+X.p.P, gam()).toFixed(1), +(Wdisp ?? u.Wout).toFixed(0), +X.p.circ, +u.lean.toFixed(2), +d.toFixed(1), ok ? (d <= -20 ? "✓ (өвөл)" : "✓") : "✗"]);
    if (new Set(recs.map((r) => `${r.circ}|${r.lean.toFixed(2)}`)).size >= 2) X.step(3); if (ok) X.step(4);
    const mins = [10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30, 35, 40, 45, 50].find((c) => unit(c).dew <= -10);
    X.result(`Оролт: ханасан хий ${X.p.Tin} °C, ${X.p.P} МПа → W<sub>in</sub> = <b>${u.Win.toFixed(0)} мг/м³</b> (Букачек). TEG ${u.lean.toFixed(2)} %${u.limited ? ` (ребойлер ${X.p.Treb} °C${X.p.strip ? " + стриппинг" : ""} үүнээс илүү цэвэршилт өгөхгүй ⚠️)` : ""}: тэнцвэрийн шүүдэр цэг ${u.Td.toFixed(1)} °C, ` +
      `Кремсер (N = ${u.N.toFixed(1)} онолын шат, A = ${u.A.toFixed(1)}): E = ${(u.E * 100).toFixed(1)} % → W<sub>out</sub> = ${u.Wout.toFixed(0)} мг/м³, шүүдэр цэг <b>${u.dew.toFixed(1)} °C</b> (бууралт ${(X.p.Tin - u.dew).toFixed(1)} °C). ` +
      `TEG ${u.teg.toFixed(0)} л/ц, ребойлер ${u.Qreb.toFixed(1)} кВт (${QG} сая м³/хон). Шаардлага (≤ −10 °C) хангах хамгийн бага эргэлт ≈ <b>${mins ? mins + " л/кг" : "> 50 л/кг (TEG-ийн цэвэршилтийг өсгөнө)"}</b>${u.flood > 0 ? " ⚠️ эргэлт хэт их — контактор үерлэнэ" : ""}.`);
    X.sync();
  }
  const I = {
    title: "Хийн бэлтгэл: усны агууламж, гидрат үүсэх нөхцөл, гликолоор (TEG) хатаах, ингибитор",
    goal: "Ханасан байгалийн хийн <b>усны агууламж</b>, <b>гидрат үүсэх температурыг</b> даралт, хийн нягтаас хамааруулан тодорхойлж, шугамын нөхцөлд гидратын эрсдэлийг үнэлэх; TEG абсорберийн <b>шүүдэр цэгийн бууралт</b>-ыг гликолын эргэлт, концентраци, тавгийн тооноос хамааруулан судалж дамжуулах хийн шаардлагад (шүүдэр цэг) хүргэх; метанол/гликолын ингибиторын тунг Хаммершмидтийн томьёогоор тооцоолох.",
    kit: ["Гидратын үүр (цонхтой, хөргөлттэй, хутгууртай, 0–15 МПа)", "Шүүдэр цэг хэмжигч (хөргөсөн толь)", "TEG-ийн контактор (8 тавагт загвар), сэргээгч (ребойлер 204 °C, стриппинг багана)", "Гликолын насос, дулаан солилцуур, флэш сав", "Усны агууламж хэмжигч (Карл Фишер)", "Метанолын тунлагч насос"],
    theory: "<p><b>Усны агууламж</b> (Букачек): W = A(T)/P + B(T) (мг/ст.м³; Маккетта–Вэхийн диаграммтай нийцнэ: 7 МПа-д 20 °C ≈ 380, 0 °C ≈ 110, −10 °C ≈ 55 мг/ст.м³). Ханасан хийг хөргөхөд W-ээс илүү ус конденсацлана; <b>шүүдэр цэг</b> — W(T, P) = W<sub>хий</sub> болох T.</p>" +
      "<p><b>Гидрат</b> — усны «тор» дотор метан, этан баригдсан мөсөн төст талст; хийн хоолойн даралтад +10…+18 °C-д үүснэ. Хаммершмидтийн энгийн томьёо: T(°F) = 8.9·P(psia)<sup>0.285</sup> (Катцын нягтын аргаар γ-ийн засвар). Чөлөөт устай хий энэ T-ээс доош бол гидрат үүснэ. Үүрэнд үүсэлт 2–4 °C хэт хөргөлттэй (нуклеаци), задрал тэнцвэрийн цэгийг өгнө.</p>" +
      "<p><b>Ингибитор</b> (Хаммершмидт): ΔT(°C) = K·w/(M·(100 − w)); метанол K = 1297, M = 32; MEG K = 2222, M = 62 → w — усан фаз дахь жингийн %. Тун = конденсацласан ус × w/(100 − w) + уурын алдагдал (метанол).</p>" +
      "<p><b>TEG хатаалт:</b> тэнцвэрийн шүүдэр цэг ядуу TEG-ийн цэвэршилт ба контактын T-ээс (30 °C-д: 98.5 % → ≈ −5 °C; 99.5 % → −25 °C; 99.9 % → −45 °C); бодит = тэнцвэр + 5–8 °C. Эргэлт (15–40 л TEG/кг ус) ба тавагт Кремсер: (W<sub>in</sub> − W<sub>out</sub>)/(W<sub>in</sub> − W<sub>eq</sub>) = (A<sup>N+1</sup> − A)/(A<sup>N+1</sup> − 1). Цэвэршилт: ребойлер 204 °C, 1 атм → 98.6 %; стриппинг хийтэй → 99.9 %. TEG > 206 °C-д задарна. Ребойлерийн ачаалал ≈ 250–300 кДж/л TEG.</p>" +
      "<p><b>Шаардлага:</b> усны шүүдэр цэг ≤ −10 °C (өвөл −20 °C) шугамын даралтад (эсвэл ≤ 65–110 мг/м³). <b>Санамж:</b> Монголын −5 °C хөрсөнд булсан шугамд хатаагаагүй хий бөглөрнө. Шүүдэр цэгийг гликолын цэвэршилт тогтооно; эргэлт зөвхөн тэр тэнцвэрт ойртуулна.</p>",
    safety: "Гидрат бөглөрсөн шугамыг нэг талаас даралт суллаж болохгүй (бөглөө сум шиг харвана); метанол хортой, шатамхай; ребойлер 200 °C; TEG-ийн уур, BTEX ялгаралт.",
    steps: ["Гидратын үүрэнд даралтыг тогтоож хөргөн талст үүсэх температурыг 3–4 даралтад тэмдэглэнэ", "Гидратын муруйг байгуулж шугамын P–T замтай харьцуулна", "Нойтон хийн усны агууламж, шүүдэр цэгийг тодорхойлно", "TEG-ийн эргэлт, концентрацийг өөрчилж гаралтын шүүдэр цэгийг хэмжинэ", "Шаардлага хангах хамгийн бага эргэлт, ребойлерийн ачааллыг олно", "Хатаахгүй тохиолдолд метанолын тунг тооцоолно"],
    params: [
      { k: "test", n: "Туршилт", opts: [["cell", "Гидратын үүр"], ["unit", "TEG хатаах төхөөрөмж"]], v: "cell" },
      { k: "gam", n: "Хийн харьцангуй нягт γ", min: 0.55, max: 0.8, step: 0.01, v: 0.62 },
      { k: "P", n: "Даралт P", u: "МПа", min: 1, max: 12, step: 0.1, v: 6 },
      { k: "Tin", n: "Оролтын хийн T", u: "°C", min: 10, max: 50, step: 1, v: 30 },
      { k: "Tg", n: "Шугамын хөрсний T", u: "°C", min: -15, max: 15, step: 1, v: -5 },
      { k: "circ", n: "TEG эргэлт", u: "л/кг H₂O", min: 10, max: 50, step: 0.5, v: 25 },
      { k: "teg", n: "Ядуу TEG", u: "жин %", min: 97, max: 99.95, step: 0.05, v: 98.8 },
      { k: "trays", n: "Тавгийн тоо", opts: [["4", "4"], ["6", "6"], ["8", "8"], ["10", "10"]], v: "8" },
      { k: "strip", n: "Стриппинг хий", bool: true, v: false },
      { k: "Treb", n: "Ребойлерийн T", u: "°C", min: 180, max: 206, step: 1, v: 204 },
      { k: "inh", n: "Ингибитор", opts: Object.entries(INH).map(([k, v]) => [k, v.n]), v: "none" },
    ],
    actions: [{ k: "cool", n: "Хөргөх (дарж байх)", hold: true, icon: "minus" }, { k: "warm", n: "Халаах (дарж байх)", hold: true, icon: "plus" }, { k: "mark", n: "Гидратын цэг тэмдэглэх", icon: "check" }, { k: "run", n: "TEG төхөөрөмж тогтворжуулах", pri: true, icon: "play" }, { k: "dew", n: "Шүүдэр цэг хэмжих (толь)", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "inj", n: "Ингибитор шахах", icon: "zap" }],
    chart: { x: "T, °C", y: "P, МПа", type: "both", series: [{ n: "Гидрат", c: "#2563eb" }] },
    cols: ["P, МПа", "T гидрат, °C", "W, мг/м³", "Эргэлт, л/кг", "TEG, %", "Шүүдэр цэг, °C", "Нийцэл"],
    view: { pos: [0.2, 9.4, 18.6], target: [0, 1.9, -0.2] },
    reset() { Rn = rng(1934); Tc = 20; refill(); cool = 0; marks = []; recs = []; run = 0; Wdisp = null; injected = false; inhDose = null; dewM = null; plugF = 0; X.clearRows(); X.result(null); replot(); },
    onParam(k) {
      if (k === "P" && h === 0) refill(); else if (k === "P") X.note("Үүрт талст байна — эхлээд задлаад даралтыг солино", true);
      if (["circ", "teg", "trays", "strip", "Treb", "P", "Tin", "gam"].includes(k)) { run = 0; dewM = null; }
      if (k === "inh") { injected = false; inhDose = null; }
      if (k === "teg" && +X.p.teg > purMax()) X.note(`Ребойлер ${X.p.Treb} °C${X.p.strip ? " + стриппинг" : ""}: хамгийн их цэвэршилт ${purMax().toFixed(2)} % — стриппинг хий асаах/T өсгөнө`, true);
      if (k === "Treb" && +X.p.Treb > 204) X.note("TEG 206 °C-аас дээш задарна (хүчил, алдагдал)!", true);
      replot();
    },
    onAction(k, down) {
      if (k === "cool") { cool = down ? 1 : 0; if (down) dir = 1; } else if (k === "warm") { cool = down ? -1 : 0; if (down) dir = -1; }
      else if (k === "mark") mark();
      else if (k === "run") { run = 0.0001; X.setParam("test", "unit"); replot(); X.note("TEG төхөөрөмж тогтворжиж байна (1-р эрэмбийн динамик)…"); }
      else if (k === "dew") { const P = +X.p.P, W = Wdisp ?? bukacek(P, +X.p.Tin, gam()); dewM = dewOf(P, W, gam()) + 0.5 * gss(Rn); X.step(2); X.note(`Хөргөсөн толь: шүүдэр цэг ${dewM.toFixed(1)} °C (${P} МПа), W ≈ ${W.toFixed(0)} мг/м³${run ? "" : " — хатаагаагүй хий"}`); }
      else if (k === "rec") record();
      else if (k === "inj") {
        if (X.p.inh === "none") { X.note("Ингибитор сонгоно уу (метанол/MEG)", true); return; }
        inhDose = inhib(); injected = true; X.step(5); replot();
        X.note(inhDose.w > 0 ? `${INH[X.p.inh].n.split(" (")[0]}: ΔT = ${inhDose.dT.toFixed(1)} °C → w = ${inhDose.w.toFixed(1)} жин %, тун ≈ ${inhDose.kgd.toFixed(0)} кг/хон (усан фаз ${inhDose.aq.toFixed(0)} + уур ${inhDose.loss.toFixed(0)})` : "Шугамын T гидратын T-ээс дээш — ингибитор шаардлагагүй");
      }
    },
    tick(dt, t) {
      // үүр: T, нуклеаци, ургалт/задрал
      const dT = cool > 0 ? -1.5 : cool < 0 ? 0.25 : 0; Tc = clamp(Tc + dT * dt, -20, 35);
      const Te = ThCell(Pc);
      if (!nuc && h === 0 && Tc < Te - sub) { nuc = true; h = 0.01; Td_diss = null; X.note(`Нуклеаци! Талст үүслээ T = ${Tc.toFixed(1)} °C (хэт хөргөлт ${(Te - Tc).toFixed(1)} °C) — даралт буурна`); }
      if (h > 0) { if (Tc < Te) h = Math.min(1, h + 0.06 * (Te - Tc) * dt); else { h = Math.max(0, h - (0.9 + 2 * (Tc - Te)) * dt); if (h === 0) { nuc = false; Td_diss = Tc; sub = 2 + 2 * Rn(); X.note(`Сүүлчийн талст хайлав: T = ${Tc.toFixed(2)} °C, P = ${Pc.toFixed(2)} МПа — тэнцвэрийн цэг (тэмдэглэ)`); } } }
      Pc = P0 * (1 - 0.06 * h) * (1 + 0.0035 * (Tc - 20));
      // TEG динамик
      if (run > 0 && run < 1) run = Math.min(1, run + dt / 6);
      const u = U || unit(), Wt = run > 0 ? lerp(u.Win, u.Wout, 1 - Math.exp(-5 * run)) : u.Win; Wdisp = Wt;
      if (run >= 1 && !I._done) { I._done = true; X.note(`Тогтворжлоо: W = ${u.Wout.toFixed(0)} мг/м³, шүүдэр цэг ${u.dew.toFixed(1)} °C`); } if (run < 1) I._done = false;
      // 3D
      crys.count = Math.round(NCR * h); shaft.rotation.y += dt * 8;
      waterM.color.copy(X.col(ramp([[-10, "#bfdbfe"], [5, "#60a5fa"], [25, "#3b82f6"]], Tc)));
      jacket.material.color.copy(X.col(cool > 0 ? "#60a5fa" : cool < 0 ? "#fca5a5" : "#93c5fd"));
      gHC.set(Pc); setS(circ_.scr, `${Tc.toFixed(1)} °C`);
      setS(mir.scr, dewM != null ? `Td ${dewM.toFixed(1)} °C` : "Td —");
      const on = run > 0; tegDown.show(on); gasUp.show(true); tegDown.set(0.5); gasUp.set(0.8); tegDown.upd(dt); gasUp.upd(dt);
      fireM.emissiveIntensity = on ? 1 + 0.3 * Math.sin(t * 11) : 0;
      vap.forEach((s, i) => { const f = (t * 0.4 + i / 3) % 1; s.position.set(5.0 + f * 0.3, 3.0 + f * 1.0, -0.9); s.scale.setScalar(on ? 0.5 + 1.4 * f : 0.01); });
      trays.forEach((tr, i) => { tr.visible = i < +X.p.trays; tr.position.y = 0.9 + i * (4.0 / +X.p.trays); });
      // шугам: гидратын эрсдэл
      const dry = run >= 1 && u.dew < +X.p.Tg, prot = injected && inhDose && inhDose.w > 0, risk = !dry && !prot && +X.p.Tg < hydT(+X.p.P * 0.9, gam());
      plugF = clamp(plugF + (risk ? dt * 0.08 : -dt * 0.2), 0, 1); pl.scale.set(Math.max(0.01, plugF), 1, Math.max(0.01, plugF)); pl.visible = plugF > 0.01;
      plugDots.set(0.9 * (1 - plugF ** 3)); plugDots.upd(dt);
      setL(lblPl, risk ? `⚠️ гидрат: шугам ${X.p.Tg} °C < ${hydT(+X.p.P * 0.9, gam()).toFixed(1)} °C` : dry ? "✓ хуурай хий" : prot ? "✓ ингибитортой" : "✓ эрсдэлгүй");
      setL(lbl, X.p.test === "cell" ? `Үүр: P = ${Pc.toFixed(2)} МПа · T = ${Tc.toFixed(1)} °C · гидрат ${h > 0 ? (h * 100).toFixed(0) + " %" : "алга"} · T_eq = ${Te.toFixed(1)} °C` : `TEG: W ${Wt.toFixed(0)} мг/м³ · шүүдэр ${dewOf(+X.p.P, Wt, gam()).toFixed(1)} °C${run > 0 && run < 1 ? " ⏳" : ""}`);
    },
    read() {
      const u = U || unit(), P = +X.p.P, Th = hydT(P, gam()), inh = inhib();
      return [["Үүр P / T", `${Pc.toFixed(2)} МПа / ${Tc.toFixed(1)}`, "°C"], ["T гидрат (тэнцвэр, P үүр)", ThCell(Pc).toFixed(1), "°C"], ["Гидрат", h > 0 ? `${(h * 100).toFixed(0)} % (${Tc < ThCell(Pc) ? "ургаж байна" : "задарч байна"})` : "алга"],
        ["Сүүлийн задрал", Td_diss != null ? Td_diss.toFixed(2) : "—", "°C"], ["W оролт", u.Win.toFixed(0), "мг/м³"], ["W гаралт", (Wdisp ?? u.Win).toFixed(0), "мг/м³"], ["Шүүдэр цэг (гаралт)", dewOf(P, Wdisp ?? u.Win, gam()).toFixed(1), "°C"],
        ["Шүүдэр цэгийн бууралт", (+X.p.Tin - dewOf(P, Wdisp ?? u.Win, gam())).toFixed(1), "°C"], ["TEG цэвэршилт (max)", `${u.lean.toFixed(2)} (${purMax().toFixed(2)})`, "%"], ["TEG урсгал", u.teg.toFixed(0), "л/ц"], ["Ребойлер", u.Qreb.toFixed(1), "кВт"],
        ["Гликолын алдагдал", (13 * QG).toFixed(0), "л/хон"], ["Ингибитор w / тун", inh.w ? `${inh.w.toFixed(1)} % / ${inh.kgd.toFixed(0)}` : "—", inh.w ? "кг/хон" : ""], ["Гидратын нөөц (шугам)", (+X.p.Tg - Th).toFixed(1), "°C"]];
    },
    busy: () => cool !== 0 || (run > 0 && run < 1),
    snap: () => ({ marks, Tc, h, run, injected }),
    load(s) { if (!s) return; marks = s.marks || []; Tc = +s.Tc || 20; h = +s.h || 0; run = +s.run || 0; injected = !!s.injected; if (injected) inhDose = inhib(); replot(); },
  };
  shadow(HC);
  return I;
};

/* ======================= scada — хоолойн SCADA, алдагдал илрүүлэх, ESD ======================= */
GE.scada = (X) => {
  const NN = 16, RTU = [0, 3, 6, 9, 12, 15], VN = [3, 6, 9, 12], GG = 0.6, TF = 283.15, ZA = 0.88, MG_ = GG * MAIR * 1e-3, RMAX = 1.6;
  const ASND = Math.sqrt(1.3 * ZA * RG * TF / MG_); // м/с — даралтын долгионы хурд
  const KT = 1.1494e-3 * TB / PB, PBM = PB / 1000, HS = 0.2, SPD = 60; // сим. алхам 0.2 с, хурдасгал ×60
  let M = null; // загварын тогтмолууд
  function setup() {
    const L = +X.p.L, D = +X.p.D, ns = +X.p.ns, dx = L / (NN - 1), Kc = KT * D ** 2.5, A = Math.PI * (D / 1000) ** 2 / 4;
    const Re = 0.5134 * (PB / TB) * GG * 3e7 / (1.2e-4 * D), f = colebrook(Re, 0.015 / D);
    const Kseg = 1e6 * GG * TF * dx * ZA * f / (Kc * Kc), st = ns === 1 ? [0] : ns === 2 ? [0, 8] : [0, 5, 10];
    const C = Array.from({ length: NN }, (_, i) => A * dx * 1000 * (i === 0 || i === NN - 1 ? 0.5 : 1) / PBM * (TB / TF) / ZA * 1e-6); // сая м³/МПа
    const Ls = L / ns, Kspan = Kseg * Ls / dx, qcap = Math.sqrt(((+X.p.sp) ** 2 - 16) / Kspan);
    M = { L, D, dx, Kseg, st, C, qn: 0.8 * qcap, A, LPc: C.reduce((a, b) => a + b, 0) };
    M.q0 = 0.1 * M.qn;
  }
  const flowK = (Pa, Pb, K) => { const d2 = Pa * Pa - Pb * Pb; return Math.sign(d2) * Math.abs(d2) / Math.sqrt(K * (Math.abs(d2) + K * M.q0 * M.q0)); };

  /* ---- 3D: HMI хана, трассын макет ---- */
  const wallG = new T.Group(); X.add(wallG, 0, 0, -3.0);
  wallG.add(X.rbox(12.0, 4.1, 0.2, 0.06, "#1f2937", { r: 0.5 })); wallG.children[0].position.y = 2.0;
  const W = 1280, Hh = Math.round(1280 * 3.7 / 11.6), cv = document.createElement("canvas"); cv.width = W; cv.height = Hh; const ctx = cv.getContext("2d"), tex = ctex(cv);
  const hmi = new T.Mesh(new T.PlaneGeometry(11.6, 3.7), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); hmi.position.set(0, 4.05, 0.12); wallG.add(hmi);
  [-5.4, 5.4].forEach((x) => wallG.add(at(X.box(0.2, 2.0, 0.3, "#334155"), x, 0, 0)));
  X.tag(hmi, "Диспетчерийн HMI хана: мнемосхем, RTU-ийн утгууд, трэнд, дохиоллын жагсаалт");
  const TZ = -0.6, SX = (xk) => -7.0 + 14.0 * clamp(xk / (M?.L || 240), 0, 1);
  const tg = new T.PlaneGeometry(14.6, 1.9, 120, 6); tg.rotateX(-Math.PI / 2); const Rt = rng(31);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = 1 - Math.abs(z) / 0.95; p.setY(i, 0.22 + (0.12 * Math.sin(x * 0.9) + 0.08 * Math.sin(x * 2.3 + 1) + 0.03 * Rt()) * clamp(e * 2, 0, 1)); } tg.computeVertexNormals(); }
  const terr = new T.Mesh(tg, X.mat("#8aa66a", { r: 0.95, flat: true })); terr.position.set(0, 0, TZ); X.g.add(terr);
  X.add(X.box(14.6, 0.22, 1.9, "#7c5a3a", { r: 0.95 }), 0, 0, TZ);
  const hAt = (x) => 0.22 + 0.12 * Math.sin(x * 0.9) + 0.08 * Math.sin(x * 2.3 + 1) + 0.06;
  const path = []; for (let i = 0; i <= 60; i++) { const x = -7.0 + 14 * i / 60; path.push([x, hAt(x), TZ]); }
  X.g.add(X.tube(path, 0.06, "#d9a91a", { m: 0.4, seg: 160 }));
  const fd = flowDots(X, path, 60, 0.055, "#60a5fa");
  // компрессорын станцууд (3), хаалт (4), RTU (6)
  const stG = [0, 1, 2].map((i) => { const g = new T.Group(); X.g.add(g); g.add(X.rbox(0.8, 0.45, 0.5, 0.04, "#e2e8f0")); g.add(at(X.box(0.85, 0.05, 0.55, "#475569"), 0, 0.45, 0)); const s = X.cyl(0.04, 0.05, 0.5, "#6b7280"); s.position.set(0.25, 0.45, -0.1); g.add(s); X.tag(g, i ? `КС-${i + 1}: компрессорын станц (тогтоосон гаралтын даралтаар удирдана)` : "ГКС-1: эхний станц (хангамж, тогтоосон P)"); return g; });
  const valves = VN.map((n, i) => { const g = new T.Group(); X.g.add(g); g.add(X.box(0.2, 0.2, 0.2, "#1f6fb2", { m: 0.4 })); const act = X.cyl(0.07, 0.07, 0.25, "#0f172a"); act.position.y = 0.2; g.add(act);
    const wh = new T.Mesh(new T.TorusGeometry(0.11, 0.018, 6, 16), X.mat("#dc2626")); wh.rotation.x = Math.PI / 2; wh.position.y = 0.48; g.add(wh); X.tag(g, `Шугамын хаалт №${i + 1} (зайнаас удирдах, ESD)`); return { g, wh }; });
  const rtus = RTU.map((n, i) => { const g = new T.Group(); X.g.add(g); g.add(X.rbox(0.3, 0.5, 0.22, 0.03, "#cbd5e1")); const ant = X.cyl(0.012, 0.012, 0.9, "#64748b"); ant.position.set(0.1, 0.5, 0); g.add(ant);
    const dish = X.cyl(0.12, 0.05, 0.05, "#e5e7eb"); dish.rotation.x = 1.0; dish.position.set(0.1, 1.2, 0.05); g.add(dish); const ledM = own(X, "#14532d", { e: "#22c55e", ei: 1 }); const led = X.sphere(0.03, ledM); led.position.set(0, 0.42, 0.12); g.add(led);
    X.tag(g, `RTU-${i + 1} (Modbus/IEC 60870-5-104): P, T${i === 0 || i === 5 ? ", Q" : ""} дамжуулагч, VSAT/шилэн кабель`); return { g, ledM, lbl: X.label(`RTU-${i + 1}`, [0, 0, 0]) }; });
  const supply = new T.Group(); X.add(supply, -7.4, 0.2, TZ - 0.4); for (let k = 0; k < 3; k++) supply.add(at(X.cyl(0.05, 0.08, 0.6, "#475569"), k * 0.25 - 0.25, 0, k % 2 * 0.3)); X.tag(supply, "Хийн орд / хүлээн авах цэг");
  const city = new T.Group(); X.add(city, 7.1, 0.2, TZ + 0.4); for (let k = 0; k < 5; k++) city.add(at(X.box(0.22, 0.3 + (k * 37 % 5) * 0.12, 0.22, k % 2 ? "#94a3b8" : "#cbd5e1"), (k % 3) * 0.26 - 0.26, 0, Math.floor(k / 3) * 0.3 - 0.15)); X.tag(city, "Хэрэглэгч (ГРС, хот)");
  const plumeM = own(X, "#e2e8f0", { op: 0.0 }); const plume = [0, 1, 2, 3].map(() => { const s = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), plumeM); s.renderOrder = 4; X.g.add(s); return s; });
  const desk = new T.Group(); X.add(desk, 4.3, 0, -2.15); desk.scale.setScalar(0.85); desk.add(X.rbox(2.6, 0.12, 1.1, 0.03, "#475569")); desk.children[0].position.y = 0.9; [-1.1, 1.1].forEach((x) => desk.add(at(X.box(0.1, 0.9, 0.9, "#334155"), x, 0, 0)));
  const opm = X.screen(1.4, 0.8, { px: 300, bg: "#0b1020", fg: "#7dffb2" }); opm.mesh.position.set(0, 1.55, -0.3); desk.add(opm.mesh); desk.add(at(X.box(0.1, 0.5, 0.1, "#1f2937"), 0, 1.0, -0.35));
  X.tag(desk, "Диспетчерийн ажлын байр (дохиоллын жагсаалт, команд)");
  const lbl = X.label("", [0, 6.4, -3.0], { cls: "big" });

  /* ---- төлөв ---- */
  let Rn, P, Pd, measL, leakEnd, msS, msD, q, open, vTarget, tSim, acc, leak, hist, lastS, meas, bias, stuckQ, alarm, ack, alarmN, alarmT0, detT, lost, loc, revealed, evts, lpHist, Qin, Qout, Qd, trips;
  function placeScene() {
    M.st.forEach((n, i) => { const x = SX(n * M.dx); stG[i].position.set(x, hAt(x) - 0.06, TZ - 0.45); });
    stG.forEach((g, i) => (g.visible = i < M.st.length));
    VN.forEach((n, i) => { const x = SX(n * M.dx) + 0.15; valves[i].g.position.set(x, hAt(x) - 0.04, TZ); });
    RTU.forEach((n, i) => { const x = SX(n * M.dx) + (i === 0 ? 0.35 : i === 5 ? -0.35 : -0.15); rtus[i].g.position.set(x, hAt(x) - 0.06, TZ + 0.45); rtus[i].lbl.pos = [x, hAt(x) + 1.35, TZ + 0.45]; });
  }
  const demand = (ts) => { const h = (6 + ts / 3600) % 24, d = X.p.dem, b = M.qn * (d === "winter" ? 1.2 : 1); if (d === "const") return M.qn; return b * (1 + 0.18 * Math.sin(TAU * (h - 10) / 24) + 0.08 * Math.sin(2 * TAU * (h - 7) / 24)); };
  function init() {
    setup(); Rn = rng(6081); P = new Float64Array(NN); q = new Float64Array(NN - 1); open = Array(NN - 1).fill(1); vTarget = VN.map(() => 1);
    tSim = 0; acc = 0; leak = null; leakEnd = -1e9; hist = []; lpHist = []; lastS = -1e9; stuckQ = null; alarm = false; ack = true; alarmN = 0; alarmT0 = 0; detT = null; lost = 0; loc = null; revealed = false; evts = []; trips = 0;
    bias = RTU.map(() => 0.01 * (2 * Rn() - 1)); meas = RTU.map(() => 0); measL = RTU.map(() => 0); Pd = new Float64Array(NN); msS = M.st.map(() => 0); msD = M.st.map(() => 0);
    // тогтвортой эхлэл
    const qd0 = demand(0); let Pp = +X.p.sp; for (let i = 0; i < NN; i++) { P[i] = Pp; if (M.st.includes(i)) Pp = i ? Math.min(+X.p.sp, RMAX * Pp) : +X.p.sp; if (i < NN - 1) Pp = Math.sqrt(Math.max(1, Pp * Pp - M.Kseg * qd0 * qd0)); }
    for (let i = 0; i < 9000; i++) simStep(HS, true);
    tSim = 0; if (+X.p.leak > 0) startLeak(+X.p.leak, +X.p.lx, false);
    placeScene(); X.plotClear(); replot();
  }
  // хаалт n нь n→n+1 хэсэгт; зангилаа leak.n-ийг тусгаарлахад дээд талд (n < leak.n), доод талд (n ≥ leak.n) хаалттай байх
  function isoCheck() { if (!leak) return; const up = VN.some((n, j) => vTarget[j] === 0 && n < leak.n), dn = VN.some((n, j) => vTarget[j] === 0 && n >= leak.n);
    if (up && dn) { X.step(4); revealed = true; X.note(`Алдагдалтай хэсэг (${leak.x.toFixed(0)} км) тусгаарлагдлаа — хэсгийн даралт буурч, алдагдал багасна`); } }
  function startLeak(pct, xk, hidden) { if (leak) leakEnd = tSim; const n = clamp(Math.round(xk / M.dx), 1, NN - 2); leak = { n, x: n * M.dx, pct, t0: tSim, hidden, pre: alarm && tSim - leakEnd > +X.p.win * 60 }; detT = null; loc = null; revealed = !hidden; evts.push(`${fmtT(tSim)} алдагдал эхэлсэн${hidden ? " (нууц)" : ` x = ${(n * M.dx).toFixed(0)} км`}`); }
  const fmtT = (s) => { const h = Math.floor(6 + s / 3600) % 24, m = Math.floor(s / 60) % 60; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`; };
  function simStep(h, quiet) {
    const sp = +X.p.sp;
    for (let i = 0; i < NN - 1; i++) {
      let Pu = P[i]; if (M.st.includes(i) && i > 0 && q[i - 1] > 0.05 * M.qn && P[i] > 2.5) Pu = Math.min(sp, RMAX * P[i]); if (i === 0) Pu = sp; // соролтын урсгалгүй/даралт бага бол КС зогсоно
      Pd[i] = Pu; q[i] = flowK(Pu, P[i + 1], M.Kseg) * open[i];
    }
    q[0] = Math.min(q[0], 1.5 * M.qn);
    Qd = demand(tSim); const out = Qd * clamp((P[NN - 1] - 2.5) / 0.5, 0, 1); Qout = out; Qin = q[0];
    for (let i = 1; i < NN; i++) {
      let dq = q[i - 1] - (i < NN - 1 ? q[i] : out);
      if (leak && leak.n === i) { const ql = leak.pct / 100 * M.qn * Math.sqrt(Math.max(P[i], 0) / 5.5); dq -= ql; if (!quiet) lost += ql * h / 86400; }
      P[i] = Math.max(0.05, P[i] + dq / 86400 / M.C[i] * h);
    }
    P[0] = sp;
    for (let k = 0; k < VN.length; k++) { const s = VN[k]; open[s] += clamp(vTarget[k] - open[s], -h / 120, h / 120); }
    if (!quiet) tSim += h;
  }
  // RTU-ийн хэмжилт: скан, хэвийх, шуугиан, NPW kink, гэмтэл
  function sample() {
    const scan = +X.p.scan;
    if (tSim - lastS < scan) return; lastS = tSim;
    RTU.forEach((n, i) => {
      if (X.p.fault === "rtu3" && i === 2) return;
      let kink = 0; if (leak) { const tr = leak.t0 + Math.abs(n * M.dx - leak.x) * 1000 / ASND; if (tSim >= tr) { const rho = P[leak.n] * 1e6 * MG_ / (ZA * RG * TF), ql = leak.pct / 100 * M.qn * 1e6 / 86400 * (PB / (P[leak.n] * 1000)) * (TF / TB) * ZA, dPw = rho * ASND * (ql / M.A) / 2 / 1e6; kink = -dPw * Math.exp(-(tSim - tr) / 600); } }
      measL[i] = P[n] + bias[i] + 0.0003 * gss(Rn); meas[i] = measL[i] + kink; // kink — зөвхөн хурдан (NPW) сувагт; LP-д ороход давхар тоологдоно
    });
    M.st.forEach((n, k) => { msS[k] = P[n] + 0.0003 * gss(Rn); msD[k] = Pd[n] + 0.0003 * gss(Rn); });
  }
  const mQin = () => Qin * (1 + 0.0025 * gss(Rn)), mQout = () => (X.p.fault === "stuck" ? (stuckQ ??= Qout) : Qout) * (1 + 0.0025 * gss(Rn));
  // RTU-ээс тооцсон line pack (муу RTU-г хасна, трапец)
  // RTU + КС-ын соролт/шахалтын дамжуулагчаас line pack: хэсэг бүрт тогтвортой профайл P(x) = √(Pa² − (Pa² − Pb²)·x/L)
  function lpEst() {
    const pts = RTU.map((n, i) => ({ n, s: measL[i], d: measL[i], ok: !(X.p.fault === "rtu3" && i === 2) })).filter((r) => r.ok && !M.st.includes(r.n) || r.n === 0);
    M.st.forEach((n, k) => { if (n > 0) pts.push({ n, s: msS[k], d: msD[k] }); }); pts.sort((a, b) => a.n - b.n);
    let s = 0;
    for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], a2 = a.d * a.d, b2 = b.s * b.s;
      for (let j = a.n; j < b.n; j++) s += M.C[j] * (j === a.n ? a.s : Math.sqrt(Math.max(0, a2 - (a2 - b2) * (j - a.n) / (b.n - a.n)))); }
    return s + M.C[NN - 1] * pts[pts.length - 1].s;
  }
  const lpTrue = () => { let s = 0; for (let i = 0; i < NN; i++) s += M.C[i] * P[i]; return s; };
  function record10() {
    const qi = mQin(), qo = mQout(), lp = lpEst(); lpHist.push({ t: tSim, qi, qo, lp }); if (lpHist.length > 800) lpHist.shift();
    const w = +X.p.win * 60, old = lpHist.find((r) => r.t >= tSim - w) || lpHist[0], win = lpHist.filter((r) => r.t >= tSim - w);
    // d(LP)/dt — цонх доторх шугаман регрессийн налуу (төгсгөлийн 2 цэгийн ялгавараас шуугиан багатай)
    const span = Math.max(10, tSim - old.t), nW = win.length, tm = win.reduce((a, r) => a + r.t, 0) / nW, lm = win.reduce((a, r) => a + r.lp, 0) / nW;
    let sxy = 0, sxx = 0; for (const r of win) { sxy += (r.t - tm) * (r.lp - lm); sxx += (r.t - tm) ** 2; }
    const dLP = nW > 2 && sxx > 0 ? sxy / sxx * 86400 : 0, qa = win.reduce((a, r) => a + r.qi, 0) / win.length, qb = win.reduce((a, r) => a + r.qo, 0) / win.length;
    const imb = qa - qb - dLP, pct = imb / M.qn * 100;
    hist.push({ t: tSim / 60, P: meas.slice(), pct, qi, qo, dLP, lpT: lpTrue(), lpE: lp }); if (hist.length > 1500) hist.shift();
    const on = span >= w * 0.5 && Math.abs(pct) > (alarm ? 0.8 : 1) * +X.p.thr; // 20 % гистерезис (ISA-18.2 deadband)
    if (leak && leak.pre && !on) leak.pre = false; // алдагдлаас өмнөх (худал) дохиолол унтарсны дараа л илрүүлэлт тоологдоно
    if (on && pct > 0 && leak && !leak.pre && detT == null && tSim > leak.t0) { detT = tSim - leak.t0; X.step(2); }
    if (on && !alarm) { alarm = true; ack = false; alarmN++; evts.push(`${fmtT(tSim)} БАЛАНС ${pct.toFixed(2)} % > ${X.p.thr} %`); X.note(`Дохиолол: эзлэхүүний баланс ${pct.toFixed(2)} % (> ${X.p.thr} %)`, true); }
    if (!on) alarm = false;
    // даралтын хурдан уналт (line break)
    RTU.forEach((n, i) => { if (X.p.fault === "rtu3" && i === 2) return; const h0 = hist.find((r) => r.t >= tSim / 60 - 1); if (!h0 || hist.length < 8 || tSim < 300) return; const rate = (h0.P[i] - meas[i]) / Math.max(0.1, tSim / 60 - h0.t);
      const near = VN.map((v, k) => [k, Math.abs(v - n)]).sort((a, b) => a[1] - b[1]).slice(0, 2).map((r) => r[0]);
      if (rate > +X.p.trip && near.some((k) => vTarget[k] > 0)) { near.forEach((k) => (vTarget[k] = 0)); trips++; if (leak && detT == null) detT = tSim - leak.t0; isoCheck(); evts.push(`${fmtT(tSim)} ESD: RTU-${i + 1} dP/dt = ${rate.toFixed(2)} МПа/мин → хаалт ${near.map((k) => k + 1).join(", ")}`); X.note(`ESD! RTU-${i + 1}: dP/dt = ${rate.toFixed(2)} МПа/мин > ${X.p.trip} → хаалт №${near.map((k) => k + 1).join(", ")} хаагдаж байна`, true); } });
  }
  function replot() {
    const v = X.p.chartv, H = hist.slice(-600);
    if (v === "bal") {
      X.chartCfg({ x: "t, мин", y: "эзлэхүүний баланс, % Qn", type: "line", logy: false, yr: undefined, xr: undefined, lines: [{ y: +X.p.thr, n: `+${X.p.thr} %`, c: "#e11d48" }, { y: -X.p.thr, n: `−${X.p.thr} %`, c: "#e11d48" }, { y: 0, c: "#94a3b8" }],
        series: [{ n: "Зөрүү (цонхоор дундаж)", c: "#7c3aed" }, { n: "(Qорох − Qгарах)/Qn", c: "#16a34a" }, { n: "d(LP)/dt / Qn", c: "#f59e0b" }] });
      X.plotSet(0, H.map((r) => [+r.t.toFixed(2), +r.pct.toFixed(3)])); X.plotSet(1, H.map((r) => [+r.t.toFixed(2), +((r.qi - r.qo) / M.qn * 100).toFixed(3)])); X.plotSet(2, H.map((r) => [+r.t.toFixed(2), +(r.dLP / M.qn * 100).toFixed(3)])); return;
    }
    if (v === "wave") {
      const t0 = leak ? leak.t0 / 60 : (H[0]?.t || 0), Hw = hist.filter((r) => r.t >= t0 - 3 && r.t <= t0 + 25), base = Hw.find((r) => r.t >= t0 - 0.2) || Hw[0];
      X.chartCfg({ x: "t − t₀, мин", y: "ΔP, кПа (тухайн RTU)", type: "line", logy: false, yr: undefined, xr: undefined, lines: [{ x: 0, n: "t₀", c: "#94a3b8" }], series: RTU.map((_, i) => ({ n: `RTU-${i + 1}`, c: ["#1e3a8a", "#2563eb", "#0ea5e9", "#16a34a", "#f59e0b", "#e11d48"][i] })) });
      RTU.forEach((_, i) => X.plotSet(i, base ? Hw.map((r) => [+(r.t - t0).toFixed(2), +((r.P[i] - base.P[i]) * 1000).toFixed(2)]) : [])); return;
    }
    X.chartCfg({ x: "t, мин", y: "P, МПа", type: "line", logy: false, yr: undefined, xr: undefined, lines: [], series: RTU.map((_, i) => ({ n: `RTU-${i + 1}`, c: ["#1e3a8a", "#2563eb", "#0ea5e9", "#16a34a", "#f59e0b", "#e11d48"][i] })) });
    RTU.forEach((_, i) => X.plotSet(i, H.map((r) => [+r.t.toFixed(2), +r.P[i].toFixed(4)])));
  }
  function locate() {
    if (!leak) { X.note("Алдагдал (даралтын долгион) бүртгэгдээгүй", true); return; }
    const xl = leak.x, ok = RTU.map((n, i) => ({ n, i, x: n * M.dx })).filter((r) => !(X.p.fault === "rtu3" && r.i === 2));
    const A = ok.filter((r) => r.x <= xl).pop(), B = ok.find((r) => r.x >= xl && r !== A) || ok[ok.length - 1];
    const scan = +X.p.scan, arr = (r) => { const tr = leak.t0 + Math.abs(r.x - xl) * 1000 / ASND; return Math.ceil(tr / scan) * scan + (Rn() - 0.5) * scan; };
    const tA = arr(A), tB = arr(B), Lab = (B.x - A.x) * 1000, xA = (Lab + ASND * (tA - tB)) / 2, xe = A.x + xA / 1000, err = ASND * scan / 2 / 1000;
    loc = { xe, err, A: A.i + 1, B: B.i + 1, dt: tA - tB }; X.step(3);
    if (Math.abs(xe - xl) < Math.max(3, 2 * err)) revealed = true;
    X.note(`NPW: RTU-${A.i + 1}/RTU-${B.i + 1}, Δt = t_A − t_B = ${(tA - tB).toFixed(1)} с, a = ${ASND.toFixed(0)} м/с → x ≈ ${xe.toFixed(1)} км (±${err.toFixed(2)} км)`);
  }
  function record() {
    const r = hist[hist.length - 1]; if (!r) return;
    X.row([fmtT(tSim), +r.qi.toFixed(3), +r.qo.toFixed(3), +r.dLP.toFixed(3), +r.pct.toFixed(2), r.P.map((p, i) => X.p.fault === "rtu3" && i === 2 ? "BAD" : p.toFixed(3)).join(" / "), alarm ? (ack ? "БАЛАНС (батлагдсан)" : "БАЛАНС!") : "—"]);
    X.step(0); X.sync();
    if (leak) X.result(`Алдагдал: ${leak.pct.toFixed(1)} % Qn (${(leak.pct / 100 * M.qn).toFixed(3)} сая м³/хон)${revealed ? `, x = ${leak.x.toFixed(0)} км` : " (байрлал нууц)"}; илрүүлэх хугацаа ${detT != null ? "<b>" + (detT / 60).toFixed(1) + " мин</b>" : "— (илрээгүй)"}; ` +
      `${loc ? `NPW байрлал ${loc.xe.toFixed(1)} ± ${loc.err.toFixed(2)} км (RTU-${loc.A}/${loc.B}); ` : ""}алдагдсан хий ${(lost * 1000).toFixed(1)} мянган м³. Босго ${X.p.thr} %, цонх ${X.p.win} мин, скан ${X.p.scan} с; дохиолол ${alarmN} (${(alarmN / Math.max(tSim / 3600, 0.1)).toFixed(1)}/ц).`);
  }
  function drawHMI() {
    const c = ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, Hh);
    txt(c, `МАГИСТРАЛЬ ХИЙН ХООЛОЙ — SCADA   ${fmtT(tSim)}   L = ${M.L} км, D = ${M.D} мм`, 18, 22, { f: F(22, 800), c: "#e2e8f0" });
    txt(c, alarm ? (ack ? "⚠ БАЛАНСЫН ДОХИОЛОЛ (батлагдсан)" : "⚠ БАЛАНСЫН ДОХИОЛОЛ — БАТЛАХ!") : "Хэвийн", W - 18, 22, { f: F(20, 800), c: alarm ? (ack || Math.floor(tSim / 2) % 2 ? "#fca5a5" : "#ef4444") : "#86efac", a: "right" });
    const x0 = 60, x1 = W - 60, y0 = 110, sx = (xk) => x0 + (x1 - x0) * xk / M.L;
    for (let i = 0; i < NN - 1; i++) { const a = sx(i * M.dx), b = sx((i + 1) * M.dx), pm = (P[i] + P[i + 1]) / 2; c.strokeStyle = ramp([[3.5, "#f97316"], [5, "#facc15"], [7.5, "#38bdf8"]], pm); c.lineWidth = 10; c.beginPath(); c.moveTo(a, y0); c.lineTo(b, y0); c.stroke(); }
    M.st.forEach((n, i) => { const x = sx(n * M.dx); c.fillStyle = "#334155"; c.beginPath(); c.arc(x, y0, 18, 0, TAU); c.fill(); c.strokeStyle = "#e2e8f0"; c.lineWidth = 3; c.stroke(); txt(c, i ? `КС-${i + 1}` : "ГКС-1", x, y0 - 30, { f: F(16, 800), c: "#e2e8f0", a: "center" }); });
    VN.forEach((n, k) => { const x = sx(n * M.dx) + 12, o = open[n]; c.fillStyle = o > 0.99 ? "#22c55e" : o < 0.01 ? "#ef4444" : "#f59e0b"; c.beginPath(); c.moveTo(x - 10, y0 - 12); c.lineTo(x + 10, y0 + 12); c.lineTo(x + 10, y0 - 12); c.lineTo(x - 10, y0 + 12); c.closePath(); c.fill(); txt(c, `V${k + 1}`, x, y0 + 26, { f: F(14, 700), c: "#94a3b8", a: "center" }); });
    RTU.forEach((n, i) => { const x = sx(n * M.dx), bad = X.p.fault === "rtu3" && i === 2; txt(c, `RTU-${i + 1}`, x, y0 + 52, { f: F(15, 800), c: bad ? "#ef4444" : "#93c5fd", a: "center" }); txt(c, bad ? "BAD" : `${meas[i].toFixed(3)} МПа`, x, y0 + 74, { f: MONO(16, 700), c: bad ? "#ef4444" : "#e2e8f0", a: "center" }); });
    if (leak && revealed) { const x = sx(leak.x); c.fillStyle = "#ef4444"; c.beginPath(); c.moveTo(x, y0 - 14); c.lineTo(x - 9, y0 - 34); c.lineTo(x + 9, y0 - 34); c.fill(); }
    if (loc) { const a = sx(loc.xe - loc.err), b = sx(loc.xe + loc.err); c.fillStyle = "rgba(244,63,94,.35)"; c.fillRect(a - 2, y0 - 16, b - a + 4, 32); }
    // трэнд + баланс
    const H = hist.slice(-240), gy = 215, gh = Hh - gy - 20, gw = W * 0.6;
    if (H.length > 2) {
      gplot(c, 10, gy, gw, gh, RTU.map((_, i) => ({ pts: H.map((r) => [r.t, r.P[i]]), c: ["#1e3a8a", "#2563eb", "#0ea5e9", "#16a34a", "#f59e0b", "#e11d48"][i], w: 2 })), { dark: true, fs: 15, xl: "t, мин", yl: "P, МПа" });
    }
    const lx = W * 0.62 + 10; txt(c, "Баланс / дохиолол", lx, gy + 8, { f: F(18, 800), c: "#93c5fd" });
    const r = hist[hist.length - 1];
    if (r) [`Q орох  ${r.qi.toFixed(2)} сая м³/хон`, `Q гарах ${r.qo.toFixed(2)}${X.p.fault === "stuck" ? " (ГАЦСАН?)" : ""}`, `d(LP)/dt ${r.dLP.toFixed(2)}`, `Зөрүү  ${r.pct.toFixed(2)} %  (босго ${X.p.thr} %)`, `LP ${r.lpE.toFixed(2)} сая м³`].forEach((s, i) => txt(c, s, lx, gy + 40 + i * 26, { f: MONO(17, 700), c: i === 3 && Math.abs(r.pct) > +X.p.thr ? "#fca5a5" : "#e2e8f0" }));
    evts.slice(-4).forEach((s, i) => txt(c, s, lx, gy + 180 + i * 24, { f: F(15, 600), c: "#fde68a" }));
    tex.needsUpdate = true;
  }
  const hmiG = gate(2), plG = gate(2), CV = ["#1f6fb2", "#dc2626", "#f59e0b", "#ef4444", "#22c55e"].map((h) => X.col(h).clone()), PST = [[3.5, "#f97316"], [5, "#facc15"], [7.5, "#38bdf8"]];
  fd.set((s) => { const i = Math.min(NN - 2, Math.floor(s * (NN - 1))); return Math.max(0, q[i] || 0) / (M.qn || 1) * 0.8 + 0.02; }, (s) => ramp(PST, P[Math.min(NN - 1, Math.round(s * (NN - 1)))]));
  const I = {
    title: "Хийн автоматжуулалт: хоолойн SCADA — телеметр, компрессорын станцын удирдлага, алдагдлын байрлал тогтоох, яаралтай хаалт",
    goal: "Магистраль хийн хоолойн диспетчерийн <b>SCADA</b> дэлгэцээр RTU-үүдийн даралт, зарцуулалт, температурын өгөгдлийг хянаж, компрессорын станцын тогтоосон утгыг өөрчлөн хэрэглээний хоногийн хэлбэлзлийг <b>line pack</b>-аар нөхөх; <b>эзлэхүүний балансын</b> болон <b>даралтын сөрөг долгионы</b> аргаар алдагдлыг илрүүлж байрлалыг тогтоох; шугамын хаалтыг зайнаас хааж хэсгийг тусгаарлах, дохиоллын тохиргоог оновчлох.",
    kit: ["Диспетчерийн ажлын станц (HMI мнемосхем, тренд, дохиоллын жагсаалт)", "RTU/PLC шүүгээ (Modbus/IEC 60870-5-104)", "Даралт/температур/зарцуулалтын дамжуулагч, хийн хроматограф", "Зайнаас удирдах шугамын хаалт (ESD), компрессорын станцын удирдлага", "Холбооны шугам (шилэн кабель/VSAT)", "Хоолойн динамик загвар (RTTM)"],
    theory: "<p><b>Шилжилтийн изотерм загвар</b> (хэсэг бүрт): dm/dt = ṁ<sub>in</sub> − ṁ<sub>out</sub>; m = V·P·M/(Z·R·T); зангилааны хоорондох урсгал P<sub>i</sub>² − P<sub>j</sub>² = K·ṁ·|ṁ|. Line pack — буфер: Δm = V·M·ΔP<sub>avg</sub>/(Z·R·T). Энд 16 зангилаа, алхам 0.2 с, хугацааны хурдасгал ×60.</p>" +
      "<p><b>Эзлэхүүний баланс:</b> зөрүү(t) = ΣQ<sub>in</sub> − ΣQ<sub>out</sub> − d(LP)/dt; |зөрүү| цонхоор дунджаар босгоос их бол дохиолол. Босго ≈ тоолуурын тодорхойгүй байдал 0.5–1 % × Q + LP-ийн тодорхойгүй байдал; илрүүлэх хугацаа ∝ 1/алдагдлын хэмжээ — мэдрэмж, хугацаа, худал дохиоллын хооронд тохирол.</p>" +
      "<p><b>Даралтын сөрөг долгион (NPW):</b> долгионы хурд a = √(k·Z·R·T/M) ≈ 380–420 м/с; ирэх хугацааны зөрүү Δt = t<sub>A</sub> − t<sub>B</sub> → x<sub>A</sub> = (L + a·Δt)/2; байрлалын алдаа = a·δt/2 (GPS цаг, скан). Долгионы далайц ΔP ≈ ρ·a·Δv/2 — жижиг алдагдалд даралтын шуугианаас бага.</p>" +
      "<p><b>Шугам тасрах хамгаалалт:</b> dP/dt > 0.1–0.35 МПа/мин → шугамын хаалтуудыг хаана. <b>Телеметр:</b> асуух мөчлөг, цагийн тэмдэг, 4–20 мА → EU = lo + (I − 4)/16·span; I < 3.6 мА — муу чанар; дохиоллын эрэмбэ, мэдрэмжгүй бүс (ISA-18.2).</p>" +
      "<p><b>Санамж:</b> тоолуурын тодорхойгүй байдлаас бага алдагдал line pack-ийн өөрчлөлтөд «нуугдана». Байрлалын нарийвчлалыг цагийн тэмдэг тодорхойлно: 1 с скан ⇒ ± 200 м.</p>",
    safety: "Зайнаас хаалт хаахын өмнө даралтын түвшин, хэрэглэгчийн хангамжийг шалгах; алдагдлын бүсэд хүмүүсийг нүүлгэх, гал асаах эх үүсвэрийг хориглох; дохиоллыг хүлээн зөвшөөрөлгүй дарахгүй; кибер аюулгүй байдал — зөвшөөрөлгүй командаас хамгаалах.",
    steps: ["Мнемосхем дээр станц, хэмжих цэгүүдийн утгыг уншиж балансыг шалгана", "Хэрэглээний өглөө/оройн оргилд компрессорын тогтоосон даралтыг өөрчилж line pack-ийг удирдана", "Алдагдал үүсэхэд балансын зөрүү, даралтын трендийг ажиглана", "Хоёр талын даралтын уналтын ирэх хугацааны зөрүүгээр байрлалыг тооцоолно", "Ойролцоох шугамын хаалтуудыг зайнаас хааж хэсгийг тусгаарлана", "Дохиоллын босго, хугацааны цонхыг тохируулж худал дохиолол/мэдрэмжийг тэнцвэржүүлнэ"],
    params: [
      { k: "L", n: "Шугамын урт L", u: "км", min: 100, max: 500, step: 10, v: 240 },
      { k: "D", n: "Диаметр D", opts: [["720", "720 мм"], ["1020", "1020 мм"], ["1420", "1420 мм"]], v: "1020" },
      { k: "ns", n: "Компрессорын станц", min: 1, max: 3, step: 1, v: 2 },
      { k: "sp", n: "Станцын гаралтын тогтоосон даралт", u: "МПа", min: 5, max: 7.5, step: 0.05, v: 7 },
      { k: "dem", n: "Хэрэглээний профайл", opts: [["const", "Тогтмол"], ["daily", "Хоногийн хэлбэлзэл"], ["winter", "Өвлийн оргил"]], v: "daily" },
      { k: "leak", n: "Алдагдал (мэдэгдэх)", u: "% Qn", min: 0, max: 10, step: 0.5, v: 0 },
      { k: "lx", n: "Алдагдлын байрлал", u: "км", min: 0, max: 500, step: 5, v: 150 },
      { k: "thr", n: "Балансын босго", u: "%", min: 0.2, max: 3, step: 0.1, v: 1 },
      { k: "win", n: "Дундажлах цонх", u: "мин", min: 1, max: 60, step: 1, v: 10 },
      { k: "scan", n: "Скан (асуух) мөчлөг", u: "с", min: 0.1, max: 10, step: 0.1, v: 1 },
      { k: "trip", n: "Шугам тасрах хамгаалалт dP/dt", u: "МПа/мин", min: 0.05, max: 0.5, step: 0.01, v: 0.2 },
      { k: "fault", n: "Холбоо/дамжуулагчийн гэмтэл", opts: [["none", "Хэвийн"], ["rtu3", "RTU-3 холбоогүй"], ["stuck", "Гаралтын зарцуулалт хэмжүүр гацсан"]], v: "none" },
      { k: "vsel", n: "Сонгосон хаалт", opts: [["0", "№1"], ["1", "№2"], ["2", "№3"], ["3", "№4"]], v: "0" },
      { k: "chartv", n: "Трэнд", opts: [["P", "RTU-ийн даралт"], ["bal", "Эзлэхүүний баланс"], ["wave", "Даралтын долгион (t₀ орчим)"]], v: "P" },
    ],
    actions: [{ k: "run", n: "Ажиллуулах / түр зогсоох", pri: true, icon: "play" }, { k: "rnd", n: "Санамсаргүй алдагдал (нууц)", icon: "zap" }, { k: "loc", n: "Долгионы ирэлтийг тэмдэглэх (байрлал)", icon: "check" }, { k: "valve", n: "Сонгосон хаалтыг хаах / нээх", icon: "minus" }, { k: "ack", n: "Дохиолол батлах", icon: "check" }, { k: "sp", n: "Тогтоосон даралт +0.25 МПа", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, мин", y: "P, МПа", type: "line", series: [{ n: "RTU-1", c: "#1e3a8a" }] },
    cols: ["t", "Q орох", "Q гарах", "d(LP)/dt", "Зөрүү, %", "P1…Pn, МПа", "Дохиолол"],
    view: { pos: [0, 7.8, 16.0], target: [0, 2.0, -1.4] },
    run: true,
    reset() { I.run = true; X.clearRows(); X.result(null); init(); drawHMI(); },
    onParam(k) {
      if (["L", "D", "ns"].includes(k)) { init(); return; }
      if (k === "leak" || k === "lx") { if (+X.p.leak > 0) startLeak(+X.p.leak, +X.p.lx, false); else if (leak && !leak.hidden) { leak = null; leakEnd = tSim; } }
      if (k === "fault") { stuckQ = null; evts.push(`${fmtT(tSim)} гэмтэл: ${X.p.fault}`); }
      if (k === "sp") { X.step(1); evts.push(`${fmtT(tSim)} тогтоосон P = ${X.p.sp} МПа`); }
      if (k === "thr" || k === "win") X.step(5);
      replot();
    },
    onAction(k) {
      if (k === "run") { I.run = !I.run; X.note(I.run ? "Загвар ажиллаж байна (×60)" : "Түр зогслоо"); }
      else if (k === "rnd") { const big = Rn() < 0.2, pct = big ? 400 : 1 + 7 * Rn(), xk = (0.1 + 0.8 * Rn()) * M.L; startLeak(pct, xk, true); X.note("Шугамын хаа нэгтээ алдагдал үүслээ (хэмжээ, байрлал нууц) — трэнд, балансыг ажиглана"); }
      else if (k === "loc") { locate(); }
      else if (k === "valve") { const i = +X.p.vsel; vTarget[i] = vTarget[i] > 0.5 ? 0 : 1; evts.push(`${fmtT(tSim)} V${i + 1} ${vTarget[i] ? "нээх" : "хаах"} команд`); X.note(`Хаалт №${i + 1}: ${vTarget[i] ? "нээгдэж" : "хаагдаж"} байна (≈ 2 мин)`);
        if (!vTarget[i]) isoCheck(); }
      else if (k === "ack") { ack = true; X.note("Дохиоллыг баталлаа"); }
      else if (k === "sp") { const v = +X.p.sp >= 7.5 ? 5 : Math.min(7.5, +X.p.sp + 0.25); X.setParam("sp", v); X.step(1); evts.push(`${fmtT(tSim)} тогтоосон P = ${v} МПа`); }
      else if (k === "rec") record();
    },
    tick(dt, t) {
      if (I.run) { acc += Math.min(dt, 0.05) * SPD; let n = 0; while (acc >= HS && n < 30) { simStep(HS); acc -= HS; n++; sample(); if (Math.floor(tSim / 10) !== Math.floor((tSim - HS) / 10)) record10(); } }
      // 3D
      VN.forEach((s, k) => { valves[k].wh.rotation.z = (1 - open[s]) * 6; valves[k].g.children[0].material.color.copy(CV[open[s] > 0.99 ? 0 : open[s] < 0.01 ? 1 : 2]); });
      rtus.forEach((r, i) => { const bad = X.p.fault === "rtu3" && i === 2; r.ledM.emissive.copy(bad ? CV[3] : CV[4]); r.ledM.emissiveIntensity = bad ? (Math.sin(t * 8) > 0 ? 1.5 : 0.1) : 0.5 + 0.5 * (Math.sin(t * 3 + i) > 0.9 ? 1 : 0); });
      fd.upd(dt);
      const lv = leak && revealed && P[leak.n] > 0.2; plumeM.opacity = lv ? 0.45 : 0;
      if (lv) { const x = SX(leak.x); plume.forEach((s, i) => { const f = (t * 0.6 + i / 4) % 1; s.position.set(x + f * 0.3, hAt(x) + 0.1 + f * 1.3, TZ + f * 0.2); s.scale.setScalar((0.4 + 2 * f) * clamp(leak.pct / 5, 0.5, 2)); }); }
      if (hmiG(dt)) { drawHMI(); setS(opm, [`${fmtT(tSim)}  Зөрүү ${hist.length ? hist[hist.length - 1].pct.toFixed(2) : "—"} %`, alarm ? (ack ? "ДОХИОЛОЛ ✓" : "ДОХИОЛОЛ!") : "хэвийн", `Дохиолол: ${alarmN}`]); }
      if (plG(dt)) replot();
      setL(lbl, `${fmtT(tSim)} · Q гарах ${Qout?.toFixed(1)} сая м³/хон · LP ${lpTrue().toFixed(2)} сая м³${alarm ? " · ⚠ БАЛАНС" : ""}${leak && revealed ? ` · алдагдал ${leak.x.toFixed(0)} км` : ""}`);
    },
    read() {
      const r = hist[hist.length - 1], out = [["Цаг (сим.)", fmtT(tSim)], ["Qn (нэрлэсэн)", M.qn.toFixed(2), "сая м³/хон"], ["Q хэрэглээ / гарах", `${Qd?.toFixed(2)} / ${Qout?.toFixed(2)}`, "сая м³/хон"]];
      RTU.forEach((n, i) => out.push([`RTU-${i + 1} (${(n * M.dx).toFixed(0)} км)`, X.p.fault === "rtu3" && i === 2 ? "BAD (холбоогүй)" : meas[i].toFixed(3), "МПа"]));
      out.push(["Line pack (жинхэнэ / RTU)", `${lpTrue().toFixed(2)} / ${r ? r.lpE.toFixed(2) : "—"}`, "сая м³"], ["Зөрүү", r ? r.pct.toFixed(2) : "—", "%"], ["Илэрсэн алдагдал", alarm && r ? (r.pct / 100 * M.qn).toFixed(3) : "—", "сая м³/хон"],
        ["NPW байрлал", loc ? `${loc.xe.toFixed(1)} ± ${loc.err.toFixed(2)}` : "—", "км"], ["Алдагдсан хий", (lost * 1000).toFixed(1), "мянган м³"], ["Илрүүлэх хугацаа", detT != null ? (detT / 60).toFixed(1) : "—", "мин"],
        ["Хаалтууд", VN.map((s, k) => `V${k + 1}:${open[s] > 0.99 ? "Н" : open[s] < 0.01 ? "Х" : "…"}`).join(" ")], ["Дохиолол / ц", (alarmN / Math.max(tSim / 3600, 0.1)).toFixed(1)], ["Холбоо", X.p.fault === "rtu3" ? "RTU-3 BAD" : X.p.fault === "stuck" ? "Q гарах гацсан?" : "хэвийн"], ["a (долгион)", ASND.toFixed(0), "м/с"]);
      return out;
    },
    busy: () => I.run,
    snap: () => ({ leak: leak ? { n: leak.n, pct: leak.pct, t0: leak.t0, hidden: leak.hidden } : null, vTarget, revealed }),
    load(s) { if (!s) return; if (s.leak && !leak) { leak = { ...s.leak, x: s.leak.n * M.dx, pre: false }; } if (s.vTarget) vTarget = s.vTarget.slice(); revealed = !!s.revealed; },
  };
  return I;
};

L.sim("gase", (X, mode, sub) => (GE[mode] || GE.gc)(X, sub));
})();
