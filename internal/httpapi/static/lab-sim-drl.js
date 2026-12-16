/* surgalt.mn — лабораторийн хөдөлгүүр «drl»: өрөмдлөгийн инженерчлэл (их сургуулийн бакалавр, магистрын түвшин).
   rig  — эргэлтэт өрмийн машин: өргөх систем (талын систем n = 6–12, хурдан/үхмэл шугам, цамхагийн ачаалал, хөлийн ачаалал),
          хөвөх коэффициент, дэгээний ачаалал (Мартин-Деккер), өргүүрийн чадал, топ драйвын момент, триплекс насос Q, p, гидравлик чадал;
   mud  — өрмийн шингэн (API RP 13B-1): шаврын жинлүүр, Маршийн юүлүүр, Fann 35 (6 хурд) → PV, YP, AV, n, K, τ₀ (Хершел–Балкли), гель;
          барит/ус нэмэх, бохирдол (цемент, давс, үртэс), температурын нөлөө;
   filt — API LPLT (690 кПа, 30 мин) ба HPHT (3450 кПа, 150 °C) шүүлт: V–√t, цацралт, хальсны зузаан, нэвчилт, элсний агууламж, pH;
   rop  — өрөмдлөгийн механик хурд: WOB/RPM шатлал, founder цэг, Тийлийн MSE, хошууны элэгдэл (IADC 0–8), drill-off туршилт, метрийн өртөг;
   hyd  — эргэлдэх системийн гидравлик (Бингам, Хедстромоор засварласан Re_кр): даралтын алдагдал, хошууны оновчлол (max HHP / цохилт),
          ECD, цагираг зайн хурд, Мурын үртэсний гулсалт, зөөлтийн харьцаа;
   traj — чиглэлтэй цооног: J / S / хэвтээ траекторын төлөвлөлт, MWD хэмжилт, хамгийн бага муруйлтын арга, DLS, tool face, авто-жолоодлого;
   kick — цооногийн даралтын хяналт: kick илрүүлэх, BOP хаах, SIDPP/SICP, kill sheet, Өрөмчний арга (хоёр эргэлт), нэг бөмбөлгийн хийн загвар;
   auto — авто өрөмчин (ROP/WOB/момент/ΔP PI, min-selector), тэнхлэгийн пүрш-утас, мушгилтын дүүжин (Стрибек) → stick-slip, soft-torque, гажиг оношлох.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; том төхөөрөмжийг (өрмийн машин, цооног) масштабтай загвараар харуулна.
   Хэмжилтийн шуугиан нь горим бүрийн тогтмол үртэй (seed) псевдо санамсаргүй генератороос — «Эхнээс» дарахад ижил дараалал давтагдана.
   Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр, материал үүсгэхгүй. */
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
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
// тогтмол үртэй генератор (mulberry32) ба Гауссын шуугиан — хэмжилтийг давтагдахуйц болгоно
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function noiser(seed) { let r = rng(seed); const N = { u: () => r(), g: (sd = 1) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()) * sd; }, reseed(s) { r = rng(s); } }; return N; }
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _p = T ? new T.Vector3() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна (кадр бүрд шинэ геометр үүсгэхгүй)
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.y = len; m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { if (!m.geometry?.userData?.keep) m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// Сонголтын утгыг тоо болгоно (opts-ийн утга тоо/мөр аль ч байж болно)
const num = (v, d = 0) => { const x = +v; return Number.isFinite(x) ? x : d; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr (урвуу байж болно), xt, yt, xl, yl, lines, fs, dark}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || xb === xa) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || yb === ya) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t;
  const sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  const dk = !!o.dark, grid = dk ? "rgba(148,163,184,.22)" : "#e2e8f0", lab = dk ? "#cbd5e1" : "#475569";
  c.save(); c.fillStyle = o.bg || (dk ? "#0b1220" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = grid; c.font = F(fs, 600);
  const xt = o.xt || ticks(Math.min(xa, xb), Math.max(xa, xb), o.nx || 5), yt = o.yt || ticks(Math.min(ya, yb), Math.max(ya, yb), o.ny || 4);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lab; c.fillText(o.yf ? o.yf(v) : String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lab; c.fillText(o.xf ? o.xf(v) : String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#64748b" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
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
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#e2e8f0" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: dk ? "#e2e8f0" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// legend(ctx, x, y, [[нэр, өнгө], …]) — жижиг тайлбар
function legend(c, x, y, items, o = {}) { let cx = x; for (const [n, cc] of items) { c.fillStyle = cc; c.fillRect(cx, y - 4, 16, 8); txt(c, n, cx + 21, y, { f: F(o.fs || 14, 700), c: o.c || "#334155" }); c.font = F(o.fs || 14, 700); cx += 34 + c.measureText(n).width; } }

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
// жижиг тэмдэглэлийн хуудас (суурьтай): масштаб, тайлбар
function plate(X, str, o = {}) {
  const g = new T.Group(), t = X.text(str, { w: o.w || 1.6, size: o.size || 54, color: o.color || "#0f172a", bg: o.bg || "#fef3c7" });
  const h = t.geometry.parameters.height, w = t.geometry.parameters.width;
  const bk = X.box(w + 0.08, h + 0.08, 0.04, o.frame || "#475569"); bk.position.set(0, 0.25, -0.03); g.add(bk);
  t.position.set(0, 0.25 + (h + 0.08) / 2, 0.0); g.add(t);
  const st = X.box(0.06, 0.25, 0.06, "#64748b"); st.position.set(0, 0, -0.03); g.add(st);
  const ft = X.box(0.5, 0.03, 0.3, "#475569"); ft.position.set(0, 0, -0.03); g.add(ft);
  return g;
}
// gauge(X, {r, max, min, unit, title, major, minor, red:[a,b], two}) — дугуй манометр / жингийн индикатор, нүүр +z тийш
// → {g, set(v, v2?)}  (two — Мартин-Деккерийн хоёрдогч зүү: 0..max/10 «верньер»)
function gauge(X, o = {}) {
  const r = o.r || 0.5, g = new T.Group(), min = o.min ?? 0, max = o.max ?? 100, a0 = o.a0 ?? -135 * D2R, a1 = o.a1 ?? 135 * D2R;
  const body = X.cyl(r * 1.08, r * 1.08, o.depth || 0.18, o.body || "#2b2f36", { m: 0.55, r: 0.35, seg: 40 }); body.rotation.x = Math.PI / 2; body.position.z = -(o.depth || 0.18); g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 1.03, r * 0.06, 8, 48), X.mat(o.bezel || "#c0c6ce", { m: 0.85, r: 0.25 })); bez.position.z = 0.0; g.add(bez);
  const [cv, c] = canvas(512, 512); c.fillStyle = o.face || "#fbfbf7"; c.fillRect(0, 0, 512, 512); c.translate(256, 256);
  const ang = (v) => a0 + (v - min) / (max - min) * (a1 - a0);
  if (o.red) { c.strokeStyle = "rgba(220,38,38,.85)"; c.lineWidth = 22; c.beginPath(); c.arc(0, 0, 196, ang(o.red[0]) - Math.PI / 2, ang(o.red[1]) - Math.PI / 2); c.stroke(); }
  if (o.green) { c.strokeStyle = "rgba(22,163,74,.8)"; c.lineWidth = 22; c.beginPath(); c.arc(0, 0, 196, ang(o.green[0]) - Math.PI / 2, ang(o.green[1]) - Math.PI / 2); c.stroke(); }
  const maj = o.major || (max - min) / 10, mnr = o.minor || maj / 5;
  for (let v = min, i = 0; v <= max + 1e-9 && i < 500; v += mnr, i++) { const a = ang(v), big = Math.abs(((v - min) / maj) - Math.round((v - min) / maj)) < 1e-6, l = big ? 30 : 15;
    c.strokeStyle = "#111827"; c.lineWidth = big ? 5 : 2.2; c.beginPath(); c.moveTo(Math.sin(a) * 222, -Math.cos(a) * 222); c.lineTo(Math.sin(a) * (222 - l), -Math.cos(a) * (222 - l)); c.stroke();
    if (big) { c.font = F(o.fsz || 34, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(o.fmt ? o.fmt(v) : String(+v.toFixed(2)), Math.sin(a) * 160, -Math.cos(a) * 160); } }
  c.font = F(30, 800); c.fillStyle = "#334155"; c.textAlign = "center"; c.fillText(o.unit || "", 0, 92);
  if (o.title) { c.font = F(26, 700); c.fillStyle = "#64748b"; c.fillText(o.title, 0, 134); }
  if (o.brand) { c.font = F(22, 800); c.fillStyle = "#b91c1c"; c.fillText(o.brand, 0, -80); }
  const face = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.002; g.add(face);
  const ng = new T.BoxGeometry(r * 0.045, r * 0.86, 0.01); ng.translate(0, r * 0.86 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat(o.needle || "#111827", { r: 0.4 })); needle.position.z = 0.02; g.add(needle);
  let n2 = null;
  if (o.two) { const ng2 = new T.BoxGeometry(r * 0.03, r * 0.7, 0.01); ng2.translate(0, r * 0.35 - r * 0.08, 0); n2 = new T.Mesh(ng2, X.mat("#dc2626", { r: 0.4 })); n2.position.z = 0.03; g.add(n2); }
  const hub = X.cyl(r * 0.07, r * 0.07, 0.04, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.02; g.add(hub);
  const glass = new T.Mesh(new T.CircleGeometry(r * 1.0, 40), X.glass()); glass.position.z = 0.05; glass.renderOrder = 2; g.add(glass);
  let cur = min, cur2 = 0;
  return { g, needle, ang, set(v, v2) { cur = fin(v, min); needle.rotation.z = -ang(clamp(cur, min - (max - min) * 0.02, max * 1.02)); if (n2 && v2 != null) { cur2 = v2; n2.rotation.z = -((cur2 % (o.two)) / o.two) * TAU; } }, get v() { return cur; } };
}
// lattice(X, сегментүүд [[ax,ay,az,bx,by,bz],…], r, өнгө) — нэг InstancedMesh (ферм, цамхагийн тор)
function lattice(X, segs, r, hex, o = {}) {
  const geo = new T.CylinderGeometry(r, r, 1, o.seg || 6, 1); geo.translate(0, 0.5, 0);
  const im = new T.InstancedMesh(geo, X.mat(hex, { m: o.m ?? 0.5, r: o.r ?? 0.45 }), Math.max(1, segs.length));
  const dm = new T.Object3D();
  segs.forEach((s, i) => { seg(dm, ...s); dm.scale.x = dm.scale.z = 1; dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
  im.count = segs.length; im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; return im;
}
// derrick(X, {H, wb, wt, panels}) — тэгш өнцөгт суурьтай торон цамхаг (суурь y=0, төв x=z=0) → {g, H, wAt(y)}
function derrick(X, o = {}) {
  const H = o.H || 7, wb = o.wb || 1.6, wt = o.wt || 0.5, n = o.panels || 10, g = new T.Group(), S = [], B = [];
  const w = (y) => lerp(wb, wt, y / H) / 2;
  const corner = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let k = 0; k < 4; k++) { const [sx, sz] = corner[k]; S.push([sx * w(0), 0, sz * w(0), sx * w(H), H, sz * w(H)]); }
  for (let i = 0; i <= n; i++) { const y = H * i / n, y2 = H * (i + 1) / n;
    for (let k = 0; k < 4; k++) { const [ax, az] = corner[k], [bx, bz] = corner[(k + 1) % 4];
      if (!(o.open && k === 0 && i < (o.openTo || 2))) B.push([ax * w(y), y, az * w(y), bx * w(y), y, bz * w(y)]);
      if (i < n && !(o.open && k === 0 && i < (o.openTo || 2))) { B.push([ax * w(y), y, az * w(y), bx * w(y2), y2, bz * w(y2)]); B.push([bx * w(y), y, bz * w(y), ax * w(y2), y2, az * w(y2)]); } } }
  g.add(lattice(X, S, o.leg || 0.045, o.c || "#d9b23a", { m: 0.55, r: 0.4, seg: 8 }));
  g.add(lattice(X, B, o.brace || 0.018, o.c || "#d9b23a", { m: 0.5, r: 0.45 }));
  return { g, H, w };
}
// triplex(X) — триплекс шаврын насос (хөтлөгч бүлүүр + 3 понни шток + гидро хэсэг), {g, set(фаз, идэвх)}
function triplex(X, o = {}) {
  const g = new T.Group(), s = o.s || 1, red = o.c || "#c2410c";
  const sk = X.box(3.2 * s, 0.14 * s, 1.5 * s, "#3f3f46", { m: 0.5 }); g.add(sk);
  const fr = X.rbox(1.5 * s, 1.0 * s, 1.3 * s, 0.1 * s, red, { r: 0.45, m: 0.2 }); fr.position.set(-0.75 * s, 0.14 * s, 0); g.add(fr);
  const gear = X.cyl(0.62 * s, 0.62 * s, 0.18 * s, "#52525b", { m: 0.6, r: 0.35 }); gear.rotation.x = Math.PI / 2; gear.position.set(-0.9 * s, 0.72 * s, 0.72 * s); g.add(gear);
  const bw = X.cyl(0.36 * s, 0.36 * s, 0.24 * s, "#18181b", { m: 0.3, r: 0.6 }); bw.rotation.x = Math.PI / 2; bw.position.set(-1.45 * s, 0.6 * s, 0.6 * s); g.add(bw);
  const mod = X.rbox(0.62 * s, 0.86 * s, 1.36 * s, 0.06 * s, "#a1a1aa", { m: 0.75, r: 0.3 }); mod.position.set(1.15 * s, 0.14 * s, 0); g.add(mod);
  const dis = X.cyl(0.09 * s, 0.09 * s, 0.9 * s, "#a1a1aa", { m: 0.75, r: 0.3 }); dis.position.set(1.15 * s, 1.0 * s, 0); g.add(dis);
  const damp = X.sphere(0.2 * s, "#dc2626", { seg: 18 }); damp.position.set(1.15 * s, 1.15 * s, 0.4 * s); g.add(damp);
  const rods = [-0.42, 0, 0.42].map((z) => { const r = X.cyl(0.06 * s, 0.06 * s, 0.7 * s, "#e5e7eb", { m: 0.9, r: 0.2 }); r.rotation.z = Math.PI / 2; r.position.set(0.45 * s, 0.62 * s, z * s); g.add(r); return r; });
  const sp = X.cyl(0.07 * s, 0.07 * s, 1.2 * s, "#52525b", { m: 0.6 }); sp.rotation.x = Math.PI / 2; sp.position.set(-0.9 * s, 0.72 * s, 0.1 * s); g.add(sp);
  return { g, mod, damp, set(ph) { rods.forEach((r, i) => { r.position.x = (0.42 + 0.16 * Math.sin(ph + i * TAU / 3)) * s; }); gear.rotation.z = -ph; bw.rotation.z = -ph * 4.3; } };
}
// mudTank(X, w, h, d, өнгө) — шаврын сав (дээрээс задгай, шаврын гадаргуу) → {g, mud, set(түвшин 0..1), setColor}
function mudTank(X, w, h, d, hex = "#6b5b45") {
  const g = new T.Group(), wall = X.mat("#7c8592", { m: 0.45, r: 0.5 }), t = 0.05;
  const fl = X.box(w, t, d, wall); g.add(fl);
  [[0, d / 2 - t / 2, w, t], [0, -d / 2 + t / 2, w, t]].forEach(([x, z, ww, dd]) => { const p = X.box(ww, h, dd, wall); p.position.set(x, 0, z); g.add(p); });
  [[w / 2 - t / 2, 0], [-w / 2 + t / 2, 0]].forEach(([x, z]) => { const p = X.box(t, h, d - 2 * t, wall); p.position.set(x, 0, z); g.add(p); });
  const rim = X.box(w + 0.06, 0.04, 0.06, "#facc15"); rim.position.set(0, h, d / 2); g.add(rim);
  const mm = own(X, hex, { r: 0.25, m: 0.05 });
  const mud = new T.Mesh(new T.BoxGeometry(w - 2 * t, 1, d - 2 * t), mm); mud.geometry.translate(0, 0.5, 0); mud.position.y = t; g.add(mud);
  return { g, mud, mm, set(f) { mud.scale.y = Math.max(0.01, clamp(f, 0, 1) * (h - 0.08)); }, setColor(hex2) { mm.color.copy(X.col(hex2)); } };
}
// chain(X, n, r, өнгө) — уян хоолой / татлага (n сегмент, a→b-ийн хооронд унжсан) → {g, set(a, b, sag)}
function chain(X, n, r, hex, o = {}) {
  const g = new T.Group(), ms = []; for (let i = 0; i < n; i++) { const m = rod(X, r, hex, o); g.add(m); ms.push(m); }
  return { g, set(a, b, sag = 0.5) { let px = a[0], py = a[1], pz = a[2];
    for (let i = 1; i <= n; i++) { const t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), z = lerp(a[2], b[2], t); seg(ms[i - 1], px, py, pz, x, y, z); px = x; py = y; pz = z; } } };
}
// flame(X) — бамбар / дөл (нэмэлт холилттой конусууд), {g, set(0..1)}
function flame(X, o = {}) {
  const g = new T.Group(), s = o.s || 1;
  const fo = new T.Mesh(new T.ConeGeometry(0.3 * s, 1.6 * s, 18, 1, true), basic(X, { c: "#ff8a2a", op: 0.6, add: true })); fo.position.y = 0.8 * s;
  const fi = new T.Mesh(new T.ConeGeometry(0.15 * s, 0.8 * s, 18, 1, true), basic(X, { c: "#ffe27a", op: 0.85, add: true })); fi.position.y = 0.4 * s;
  g.add(fo, fi); let lv = 0;
  X.anim((dt, t) => { const f = lv * (0.85 + 0.15 * Math.sin(t * 19) + 0.08 * Math.sin(t * 31)); g.scale.set(Math.max(0.001, lv * (0.9 + 0.1 * Math.sin(t * 13))), Math.max(0.001, f), Math.max(0.001, lv)); g.visible = lv > 0.01; });
  return { g, set(v) { lv = clamp(v, 0, 1); } };
}
// particles(X, n, r, өнгө) — InstancedMesh бөөмс (үртэс, дусал), {mesh, set(i, x,y,z, s)}
function particles(X, parent, n, hex, o = {}) {
  const im = new T.InstancedMesh(o.geo || new T.IcosahedronGeometry(1, 0), o.mat || X.mat(hex, { r: 0.8, flat: true }), n);
  im.frustumCulled = false; parent.add(im);
  const dm = new T.Object3D();
  const P = { mesh: im, n, set(i, x, y, z, s, ry = 0) { dm.position.set(x, y, z); dm.rotation.set(ry, ry * 1.3, 0); dm.scale.setScalar(Math.max(1e-4, s)); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); }, done() { im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) P.set(i, 0, -50, 0, 0); P.done(); return P;
}
// Монгол хэлээр тоон утгын шошго (утга, нэгж) — read()-ийн мөр
const RD = (n, v, u, d) => [n, typeof v === "string" ? v : nf(v, d), u || ""];

const DR = {};

/* ======================= rig — Өрмийн машины өргөх, эргүүлэх, эргэлдүүлэх систем ======================= */
const RIG = { qdp: 29, qdc: 219, rhoS: 7850, Wbl: 12000 * GR / 1000, eta: 0.98, etaM: 0.85, etaV: 0.95, Ls: 0.305, Fbr: 650, stand: 27 };
// Шаврын өнгө нягтаас: цайвар бор (1000) → барит бүхий саарал (2000)
const mudHex = (rho) => mix("#8a6a48", "#6b6f73", (rho - 1000) / 1000);
function rigCalc(o) {
  const BF = 1 - o.rho / RIG.rhoS, Ldc = Math.min(o.Ldc, o.L), Ldp = Math.max(0, o.L - Ldc);
  const Wair = GR * (RIG.qdp * Ldp + RIG.qdc * Ldc) / 1000, W = BF * Wair, Wh = W + RIG.Wbl;
  const E = RIG.eta ** o.n, Ff = Wh / (o.n * E), Fd = Wh / o.n, FD = Wh + Ff + Fd;
  const legA = Wh / 4 + Ff / 2, legC = Wh / 4, legD = Wh / 4 + Fd, legMax = Math.max(legA, legC, legD), ED = FD / (4 * legMax);
  return { BF, Wair, W, Wh, E, Ff, Fd, FD, legA, legC, legD, legMax, ED, DF: RIG.Fbr / Ff, Ldp, Ldc };
}
const LINER = { 140: 34.5, 160: 27.6, 180: 22.1 }; // ханцуйн зөвшөөрөгдөх даралт, МПа (жишээ)
DR.rig = (X) => {
  const K = 0.22, FY = 1.32, RX = -1.6, RZ = -0.25, NS = noiser(20231);
  const mudM = own(X, mudHex(1200), { r: 0.25 });
  const st = { L: 2000, Lh: 2000, yb: 6, v: 0, vcmd: 0, a: 0, inSlips: false, rot: false, pump: false, ph: 0, drum: 0, rotA: 0, trip: null, racked: 0, mov: 0, relief: false, lastHL: 0, lastDir: 0, warnTop: false };
  const P = () => ({ L: st.L, Ldc: +X.p.ldc, rho: +X.p.rho, n: num(X.p.n, 10) });

  /* ---- 3D: талбай, дэд суурь, шал ---- */
  const site = new T.Group(); X.add(site, 0, 0, 0);
  const pad = X.box(9.6, 0.05, 6.4, "#8b8578", { r: 0.95 }); pad.position.set(-0.6, 0, -0.2); site.add(pad); X.tag(pad, "Өрмийн талбай (дайрга дэвсгэр) — масштаб ≈ 1:45");
  const sub = new T.Group(); X.add(sub, RX, 0, RZ);
  const SW = 1.3, SD = 1.25, Sseg = [];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => Sseg.push([sx * SW, 0.05, sz * SD, sx * SW, FY - 0.08, sz * SD]));
  for (const sz of [-1, 1]) { Sseg.push([-SW, 0.05, sz * SD, SW, FY - 0.08, sz * SD]); Sseg.push([SW, 0.05, sz * SD, -SW, FY - 0.08, sz * SD]); }
  for (const sx of [-1, 1]) { Sseg.push([sx * SW, 0.05, -SD, sx * SW, FY - 0.08, SD]); Sseg.push([sx * SW, 0.05, SD, sx * SW, FY - 0.08, -SD]); }
  sub.add(lattice(X, Sseg, 0.035, "#5b6b7c", { m: 0.5 }));
  [[-1], [1]].forEach(([sx]) => { const b = X.box(0.22, 0.12, SD * 2 + 0.3, "#475569", { m: 0.5 }); b.position.set(sx * SW, 0, 0); sub.add(b); const t = X.box(0.2, 0.1, SD * 2 + 0.2, "#475569", { m: 0.5 }); t.position.set(sx * SW, FY - 0.18, 0); sub.add(t); });
  const floor = X.box(SW * 2 + 0.3, 0.1, SD * 2 + 0.3, "#52525b", { m: 0.3, r: 0.7 }); floor.position.y = FY - 0.1; sub.add(floor); X.tag(floor, "Өрмийн шал (rig floor), дэд суурийн өндөр ≈ 6 м");
  const rail = X.mat("#facc15", { r: 0.5 });
  [[0, SD + 0.13, SW * 2 + 0.3, 0.03], [0, -SD - 0.13, SW * 2 + 0.3, 0.03]].forEach(([x, z, w, d]) => { const r1 = new T.Mesh(new T.BoxGeometry(w, 0.025, d), rail); r1.position.set(x, FY + 0.22, z); sub.add(r1); });
  const rt = X.cyl(0.2, 0.22, 0.1, "#3f3f46", { m: 0.6, r: 0.35 }); rt.position.set(0, FY, 0); sub.add(rt);
  const bush = new T.Group(); bush.position.set(0, FY + 0.1, 0); sub.add(bush);
  bush.add(X.cyl(0.13, 0.13, 0.03, "#1f2937", { m: 0.5 }));
  [0, 1, 2, 3].forEach((i) => { const p = X.box(0.03, 0.04, 0.03, "#fbbf24", { m: 0.5 }); p.position.set(Math.cos(i * Math.PI / 2) * 0.1, 0.02, Math.sin(i * Math.PI / 2) * 0.1); bush.add(p); });
  X.tag(rt, "Ротор (эргүүлэх ширээ) ба мастер втулка — топ драйвтай үед шаантаг (slips) суулгана");
  const slips = new T.Group(); slips.position.set(0, FY + 0.13, 0); sub.add(slips);
  [0, 1, 2].forEach((i) => { const s = X.box(0.05, 0.06, 0.05, "#9ca3af", { m: 0.8 }); s.position.set(Math.cos(i * TAU / 3) * 0.045, 0, Math.sin(i * TAU / 3) * 0.045); slips.add(s); });
  slips.visible = false;
  // нохойн байшин (өрөмчний бүхээг)
  const dh = X.rbox(1.0, 0.62, 0.9, 0.04, "#e5e7eb", { r: 0.5 }); dh.position.set(SW + 0.45, FY - 0.05, -0.55); sub.add(dh);
  const dwin = X.box(0.6, 0.25, 0.02, own(X, "#93c5fd", { op: 0.7, r: 0.1 })); dwin.position.set(SW + 0.45, FY + 0.25, -0.09); sub.add(dwin); X.tag(dh, "Өрөмчний бүхээг (doghouse)");
  // V-хаалга, налуу зам, яндангийн тавиур
  const ramp = bar(X, 0.5, 0.06, "#64748b", { m: 0.4 }); seg(ramp, -SW - 0.15, FY - 0.04, 0.3, -SW - 2.3, 0.35, 0.3); sub.add(ramp);
  const cw = X.box(2.2, 0.35, 0.6, "#64748b", { m: 0.35 }); cw.position.set(-SW - 3.0, 0, 0.3); sub.add(cw); X.tag(cw, "Яндан зөөх тавиур (catwalk) ба V-хаалганы налуу зам");
  for (let i = 0; i < 9; i++) { const p = X.cyl(0.028, 0.028, 2.4, "#78716c", { m: 0.6, r: 0.4, seg: 10 }); p.rotation.z = Math.PI / 2; p.position.set(-SW - 3.0, 0.4 + 0.058 * (i % 3), 0.12 + 0.058 * Math.floor(i / 3)); sub.add(p); }
  // өргүүр (drawworks)
  const dwG = new T.Group(); dwG.position.set(0, FY, -SD + 0.25); sub.add(dwG);
  const dwh = X.rbox(1.25, 0.42, 0.42, 0.04, "#b91c1c", { r: 0.45, m: 0.2 }); dwh.position.y = 0; dwG.add(dwh);
  const drum = new T.Group(); drum.position.set(0, 0.5, 0.0); dwG.add(drum);
  const drG = new T.CylinderGeometry(0.14, 0.14, 0.8, 24); drG.rotateZ(Math.PI / 2);
  drum.add(new T.Mesh(drG, X.mat("#1f2937", { m: 0.6, r: 0.5 })));
  for (let i = 0; i < 8; i++) { const ring = new T.Mesh(new T.TorusGeometry(0.145, 0.012, 6, 24), X.mat("#6b7280", { m: 0.85, r: 0.3 })); ring.rotation.y = Math.PI / 2; ring.position.x = -0.35 + i * 0.1; drum.add(ring); }
  const mark = X.box(0.8, 0.03, 0.03, "#facc15"); mark.position.set(-0.4, 0.14, 0); mark.rotation.z = 0; drum.add(mark);
  [-0.46, 0.46].forEach((x) => { const f = X.cyl(0.24, 0.24, 0.05, "#7f1d1d", { m: 0.4 }); f.rotation.z = Math.PI / 2; f.position.set(x, 0.5, 0); dwG.add(f); });
  const brake = bar(X, 0.03, 0.03, "#111827"); seg(brake, 0.62, 0.3, 0.1, 0.75, 0.7, 0.35); dwG.add(brake);
  X.tag(dwh, "Өргүүр (drawworks): хүрд Ø0.76 м, тоормос, хөтлөгч хөдөлгүүр — хурдан шугамыг ороож өргөнө");
  // үхмэл шугамын анкер
  const anch = X.box(0.18, 0.16, 0.18, "#0f766e", { m: 0.5 }); anch.position.set(-0.75, FY, 0.95); sub.add(anch); X.tag(anch, "Үхмэл шугамын анкер (dead-line anchor) ба ачааллын мэдрэгч (жингийн индикаторт)");
  shadow(sub);

  /* ---- цамхаг, титэм блок, явагч блок ---- */
  const DH = 7.0, dr = derrick(X, { H: DH, wb: 2.0, wt: 0.62, panels: 12, open: true, openTo: 2, c: "#d9b23a" });
  X.add(dr.g, RX, FY, RZ); X.tag(dr.g.children[0], "Торон цамхаг (mast) — өндөр ≈ 32 м, зөвшөөрөгдөх дэгээний ачаалал ≈ 2250 кН (жишээ)");
  const YC = FY + DH; // титмийн түвшин (дэлхийн)
  const crown = new T.Group(); X.add(crown, RX, YC, RZ);
  crown.add(X.box(0.9, 0.08, 0.9, "#a16207", { m: 0.4 }));
  const shvG = new T.CylinderGeometry(0.11, 0.11, 0.035, 20); shvG.rotateX(Math.PI / 2);
  const shM = X.mat("#334155", { m: 0.7, r: 0.35 }), crownSh = [];
  for (let i = 0; i < 7; i++) { const s = new T.Mesh(shvG, shM); s.position.set(-0.27 + i * 0.09, 0.2, 0); s.rotation.y = Math.PI / 2; crown.add(s); crownSh.push(s); }
  const cframe = X.box(0.72, 0.06, 0.3, "#78350f", { m: 0.4 }); cframe.position.y = 0.32; crown.add(cframe);
  X.tag(crown.children[0], "Титэм блок (crown block) — суурин дугуйнууд; crown-o-matic хязгаарлагч");
  // хурлын тавцан (monkey board) ба хуруунууд
  const YMB = FY + 26 * K;
  const mb = X.box(0.9, 0.04, 0.42, "#a16207", { m: 0.4 }); X.add(mb, RX + 0.1, YMB, RZ - 0.55); X.tag(mb, "Хурлын тавцан (monkey board, ≈ 26 м) — лааны хуруунд стенд байрлуулна");
  for (let i = 0; i < 6; i++) { const f = X.box(0.025, 0.03, 0.34, "#78350f"); X.add(f, RX - 0.3 + i * 0.14, YMB + 0.04, RZ - 0.6); }
  // чиглүүлэгч төмөр зам (топ драйв)
  [-0.12, 0.12].forEach((x) => { const r = X.box(0.04, DH - 0.6, 0.04, "#64748b", { m: 0.6 }); X.add(r, RX + x, FY + 0.3, RZ - 0.24); });
  // явагч блок + дэгээ + топ драйв
  const blk = new T.Group(); X.add(blk, RX, FY + 6 * K, RZ);
  const tb = X.rbox(0.36, 0.42, 0.22, 0.05, "#eab308", { r: 0.45, m: 0.3 }); tb.position.y = 0.75; blk.add(tb);
  const blkSh = []; for (let i = 0; i < 6; i++) { const s = new T.Mesh(shvG, shM); s.scale.set(0.8, 0.8, 1); s.position.set(-0.15 + i * 0.06, 1.08, 0); s.rotation.y = Math.PI / 2; blk.add(s); blkSh.push(s); }
  const hook = X.cyl(0.05, 0.03, 0.18, "#374151", { m: 0.7 }); hook.position.y = 0.58; blk.add(hook);
  const tdBody = X.rbox(0.3, 0.42, 0.26, 0.04, "#dc2626", { r: 0.4, m: 0.3 }); tdBody.position.set(0, 0.12, 0); blk.add(tdBody);
  const tdMot = X.cyl(0.09, 0.09, 0.34, "#334155", { m: 0.5 }); tdMot.position.set(0.12, 0.3, -0.06); blk.add(tdMot);
  const gn = X.tube([[0, 0.6, 0], [0.12, 0.7, 0.05], [0.2, 0.6, 0.1]], 0.025, "#9ca3af", { seg: 10 }); blk.add(gn);
  const quill = new T.Group(); quill.position.y = 0.12; blk.add(quill);
  quill.add(X.cyl(0.06, 0.06, 0.12, "#9ca3af", { m: 0.8, r: 0.3 }));
  [0, 1, 2, 3, 4, 5].forEach((i) => { const b = X.box(0.02, 0.1, 0.02, i % 3 ? "#f8fafc" : "#111827"); b.position.set(Math.cos(i * TAU / 6) * 0.065, 0.01, Math.sin(i * TAU / 6) * 0.065); quill.add(b); });
  const elev = new T.Mesh(new T.TorusGeometry(0.06, 0.018, 6, 16), X.mat("#475569", { m: 0.7 })); elev.rotation.x = Math.PI / 2; elev.position.y = 0.0; blk.add(elev);
  X.tag(tb, "Явагч блок (travelling block) ба дэгээ — блок+дэгээ+топ драйвын жин ≈ 12 т");
  X.tag(tdBody, "Топ драйв (вертлюг ба хөтлөгч хөдөлгүүр нэгдсэн) — багажийг эргүүлж, шавар дамжуулна");
  // татлагууд (шугам): 12 + хурдан + үхмэл
  const lineM = X.mat("#cbd5e1", { m: 0.85, r: 0.3 }), lineG = new T.CylinderGeometry(0.009, 0.009, 1, 6); lineG.translate(0, 0.5, 0);
  const lines = []; for (let i = 0; i < 14; i++) { const m = new T.Mesh(lineG, lineM); X.add(m, 0, 0, 0); lines.push(m); }
  const fastM = new T.Mesh(lineG, X.mat("#f97316", { m: 0.5, r: 0.4 })); X.add(fastM, 0, 0, 0); X.tag(fastM, "Хурдан шугам (fast line) — өргүүрийн хүрд рүү");
  const deadM = new T.Mesh(lineG, X.mat("#14b8a6", { m: 0.5, r: 0.4 })); X.add(deadM, 0, 0, 0); X.tag(deadM, "Үхмэл шугам (dead line) — анкерт бэхлэгдсэн");
  // багаж (шалнаас дээш) ба шилжиж буй стенд, тавьсан стендүүд
  const pipeM = X.mat("#78716c", { m: 0.65, r: 0.4 });
  const pipeG = new T.CylinderGeometry(0.03, 0.03, 1, 10); pipeG.translate(0, 0.5, 0);
  const strM = new T.Mesh(pipeG, pipeM); X.add(strM, 0, 0, 0); X.tag(strM, "Өрмийн яндан 127 мм (5″, 19.5 lb/ft) — стенд = 3 яндан ≈ 27 м");
  const tjG = new T.CylinderGeometry(0.04, 0.04, 0.05, 10);
  const tjs = [0, 1].map(() => { const m = new T.Mesh(tjG, X.mat("#57534e", { m: 0.7 })); X.add(m, 0, 0, 0); return m; });
  const movSt = new T.Mesh(pipeG, pipeM); X.add(movSt, 0, 0, 0); movSt.visible = false;
  const rackG = new T.Group(); X.add(rackG, 0, 0, 0); const rackP = [];
  for (let i = 0; i < 14; i++) { const m = new T.Mesh(pipeG, pipeM); m.visible = false; rackG.add(m); rackP.push(m); }
  const RB = [RX + 0.55, FY + 0.02, RZ - 0.35], RT = (i) => [RX - 0.25 + (i % 7) * 0.09, YMB + 0.02, RZ - 0.6 + Math.floor(i / 7) * 0.08];
  // стояк ба хоолой
  const SPX = RX - 0.75, SPZ = RZ + 0.72, SPY = FY + 15 * K;
  X.add(X.cyl(0.035, 0.035, SPY - 0.1, "#64748b", { m: 0.6 }), SPX, 0.1, SPZ);
  X.add(X.tube([[SPX, SPY, SPZ], [SPX + 0.05, SPY + 0.15, SPZ], [SPX + 0.14, SPY + 0.12, SPZ]], 0.03, "#64748b", { seg: 10 }), 0, 0, 0);
  const hose = chain(X, 12, 0.03, "#111827", { r: 0.7 }); X.add(hose.g, 0, 0, 0); X.tag(hose.g.children[5], "Өндөр даралтын уян хоолой (rotary hose) — стоякаас топ драйв руу");
  X.tag(X.add(X.box(0.07, 0.07, 0.07, "#64748b"), SPX, SPY - 0.6, SPZ), "Стояк (standpipe) ба манометр");
  // шаврын насос, сав, чичиргээт шигшүүр
  const pump = triplex(X, { s: 0.75 }); X.add(pump.g, 2.6, 0, -2.3, 0); X.tag(pump.mod, "Триплекс шаврын насос: ханцуй D, цохилт L_s = 305 мм, η_v = 0.95, аюулгүйн хавхлага");
  X.tag(pump.g.children[1], "Насосны хөтлөгч хэсэг (power end): бүлүүр, кулис");
  const tank = mudTank(X, 3.2, 0.9, 1.5, mudHex(1200)); X.add(tank.g, 3.0, 0.05, 0.45); tank.set(0.75); tank.mud.material = mudM;
  X.tag(tank.g.children[0], "Шаврын сав (идэвхтэй систем) — савны түвшний хэмжигч (PVT)");
  const shaker = new T.Group(); X.add(shaker, 0.95, 0.95, 0.45);
  shaker.add(X.box(0.9, 0.4, 0.8, "#1d4ed8", { m: 0.3, r: 0.45 }));
  const scr = new T.Group(); scr.position.y = 0.42; scr.rotation.z = -0.12; shaker.add(scr);
  const [scv, sc] = canvas(128, 128); sc.fillStyle = "#475569"; sc.fillRect(0, 0, 128, 128); sc.strokeStyle = "#cbd5e1"; for (let i = 0; i < 128; i += 6) { sc.beginPath(); sc.moveTo(i, 0); sc.lineTo(i, 128); sc.moveTo(0, i); sc.lineTo(128, i); sc.stroke(); }
  const screen = new T.Mesh(new T.PlaneGeometry(0.8, 0.7), own(X, "#ffffff", { map: ctex(scv), m: 0.5, r: 0.4 })); screen.rotation.x = -Math.PI / 2; scr.add(screen);
  const shMud = new T.Mesh(new T.PlaneGeometry(0.5, 0.55), mudM); shMud.rotation.x = -Math.PI / 2; shMud.position.set(-0.12, 0.01, 0); scr.add(shMud);
  X.tag(shaker.children[0], "Чичиргээт шигшүүр (shale shaker) — үртсийг шавраас ялгана");
  X.add(X.tube([[RX + 0.1, FY - 0.35, RZ + 0.2], [RX + 1.0, FY - 0.2, RZ + 0.75], [0.55, 1.45, 0.45]], 0.05, "#94a3b8", { seg: 24 }), 0, 0, 0);
  X.add(X.tube([[2.2, 0.6, -2.3], [1.2, 0.25, -2.1], [-0.4, 0.2, -1.9], [-2.6, 0.2, -1.2], [SPX + 0.05, 0.15, SPZ - 0.3], [SPX, 0.12, SPZ]], 0.035, "#64748b", { seg: 30 }), 0, 0, 0);
  X.add(X.tube([[3.1, 0.4, -2.3], [3.3, 0.4, -1.2], [3.3, 0.5, -0.25]], 0.05, "#475569", { seg: 12 }), 0, 0, 0);
  // нүхэн дэх шавар (сав → шигшүүр урсгал)
  const flowP = particles(X, X.g, 40, "#7c5c3c", { geo: new T.SphereGeometry(1, 6, 4) });
  // өрөмчний консол: жингийн индикатор, манометр, моментын хэмжүүр
  const con = new T.Group(); X.add(con, 6.3, 0, 1.5, -0.5);
  con.add(X.rbox(2.3, 1.9, 0.5, 0.08, "#334155", { r: 0.5 }));
  const conTop = X.box(2.3, 0.08, 0.9, "#1f2937"); conTop.position.set(0, 1.9, 0.2); con.add(conTop);
  const wi = gauge(X, { r: 0.56, max: 2000, major: 200, minor: 40, unit: "кН", title: "дэгээний ачаалал", brand: "MARTIN-DECKER", two: 200, a0: -160 * D2R, a1: 160 * D2R, fsz: 30, fmt: (v) => String(v / 100) });
  wi.g.position.set(-0.5, 1.15, 0.27); con.add(wi.g); X.tag(wi.g, "Жингийн индикатор (Мартин-Деккер): үхмэл шугамын хүчээр дэгээний ачааллыг заана (×100 кН), улаан зүү — верньер 0–200 кН");
  const pg = gauge(X, { r: 0.33, max: 40, major: 5, minor: 1, unit: "МПа", title: "стояк", red: [35, 40], fsz: 40 }); pg.g.position.set(0.55, 1.42, 0.27); con.add(pg.g); X.tag(pg.g, "Насосны (стоякийн) даралтын манометр");
  const tg = gauge(X, { r: 0.33, max: 30, major: 5, minor: 1, unit: "кН·м", title: "момент", fsz: 40 }); tg.g.position.set(0.55, 0.65, 0.27); con.add(tg.g); X.tag(tg.g, "Топ драйвын моментын хэмжүүр");
  const cs = X.screen(1.1, 0.42, { px: 360, bg: "#0b1a12", fg: "#7dffb2", align: "left" }); cs.mesh.position.set(-0.5, 0.25, 0.26); con.add(cs.mesh);
  X.tag(cs.mesh, "Насосны цохилт тоологч, зарцуулалт, гидравлик чадал");
  shadow(con);
  const lblH = X.label("", blk, { cls: "big" }), lblF = X.label("", [RX + 0.9, FY + 0.5, RZ - 0.9]);
  X.label("Цамхаг", [RX - 1.25, FY + 4.4, RZ]); X.label("Насос", [2.6, 1.35, -2.3]); X.label("Шаврын сав", [3.6, 1.25, 0.45]); X.label("Өрөмчний самбар", [6.3, 2.3, 1.5]);
  const ov = X.overlay({ title: "Цооног ба талын систем", w: 290, h: 320 });
  let ovT = 0, chT = 0;

  /* ---- тооцоо ---- */
  const hoistAcc = 0.35; // м/с²
  function pumpCalc() {
    const D = num(X.p.liner, 160) / 1000, N = +X.p.spm, Qth = 3 * Math.PI / 4 * D * D * RIG.Ls * N / 60, Q = st.pump ? Qth * RIG.etaV : 0;
    const rho = +X.p.rho, depthF = 0.3 + 0.7 * st.L / 3000;
    let p = st.pump ? 0.5 + 24 * (rho / 1200) * (Q * 1000 / 30) ** 1.86 * depthF : 0, relief = false, Qw = Q;
    const plim = Math.min(+X.p.plim, LINER[num(X.p.liner, 160)] || 30);
    if (p > plim) { relief = true; Qw = Q * ((plim - 0.5) / (p - 0.5)) ** (1 / 1.86); p = plim; }
    return { D, N, Q, Qw, p, plim, relief, Ph: p * Qw * 1000, rodF: p * Math.PI * D * D / 4 * 1000, liner: LINER[num(X.p.liner, 160)] };
  }
  function hookNow(c) {
    if (st.inSlips) return RIG.Wbl * (1 + st.a / GR);
    const fr = st.v > 0.01 ? 1.07 : st.v < -0.01 ? 0.95 : 1;
    return (c.W * fr + RIG.Wbl) * (1 + st.a / GR);
  }
  function rotTorque() { return st.rot ? 0.8 + 2.0e-3 * st.L * (1 + 0.15 * (+X.p.rho - 1000) / 1000) : 0; }
  function state() {
    const c = rigCalc(P()), Wh = hookNow(c), n = num(X.p.n, 10), E = c.E;
    const Ff = Wh / (n * E), Fd = Wh / n, FD = Wh + Ff + Fd, Ph = Wh * Math.abs(st.v), Pdw = st.v > 0.01 ? Ph / (E * RIG.etaM) : 0;
    const Tq = rotTorque(), Prot = 2 * Math.PI * (+X.p.rpm / 60) * Tq, pm = pumpCalc();
    return { c, Wh, Ff, Fd, FD, Ph, Pdw, DF: RIG.Fbr / Ff, Tq, Prot, pm, vf: n * st.v };
  }

  /* ---- 3D шинэчлэл ---- */
  function placeLines() {
    const n = num(X.p.n, 10), half = n / 2, yb = FY + st.yb * K + 1.1, yc = YC + 0.2, x0 = RX, z0 = RZ;
    crownSh.forEach((s, i) => (s.visible = i < half + 1));
    blkSh.forEach((s, i) => { s.visible = i < half; s.position.x = (i - (half - 1) / 2) * 0.06; });
    crownSh.forEach((s, i) => { s.position.x = (i - half / 2) * 0.09; });
    for (let i = 0; i < 14; i++) {
      const m = lines[i]; if (i >= n) { m.visible = false; continue; }
      m.visible = true; const xb = x0 + (Math.floor(i / 2) - (half - 1) / 2) * 0.06 + (i % 2 ? 0.02 : -0.02), xc = x0 + (i - half) * 0.045;
      seg(m, xb, yb, z0 + (i % 2 ? 0.05 : -0.05), xc, yc, z0 + (i % 2 ? 0.05 : -0.05));
    }
    seg(fastM, x0 + (-half / 2) * 0.09 - 0.05, yc, z0, x0 - 0.3, FY + 0.5, z0 - SD + 0.25);
    seg(deadM, x0 + (half / 2) * 0.09 + 0.05, yc, z0, RX - 0.75, FY + 0.16, RZ + 0.95);
  }
  function placeString() {
    const ybw = FY + st.yb * K, top = st.inSlips ? FY + 1.0 * K : ybw;
    blk.position.y = ybw;
    seg(strM, RX, FY - 0.3, RZ, RX, Math.max(FY + 0.05, top), RZ);
    const tjY = [FY + 0.25, top - 0.1]; tjs.forEach((m, i) => { m.position.set(RX, clamp(tjY[i], FY - 0.2, top), RZ); m.visible = top - FY > 0.3; });
    slips.visible = st.inSlips;
    hose.set([SPX + 0.14, SPY + 0.12, SPZ], [RX + 0.2, ybw + 0.6, RZ + 0.1], clamp(0.9 - Math.abs(SPY - ybw) * 0.12, 0.15, 1.1));
    for (let i = 0; i < rackP.length; i++) { const m = rackP[i]; m.visible = i < st.racked; if (m.visible) { const t = RT(i); seg(m, RB[0] + (i % 7) * 0.05, RB[1], RB[2] - Math.floor(i / 7) * 0.06, t[0], t[1], t[2]); } }
  }

  /* ---- overlay: цооногийн бүдүүвч ба талын системийн хүчний диаграм ---- */
  function drawOv(s) {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    // цооног
    const x0 = 64, y0 = 34, hh = H - 64, Lh = st.Lh, sy = (d) => y0 + d / Math.max(4000, Lh) * hh;
    txt(c, "Цооног", 12, 14, { f: F(12, 800), c: "#e2e8f0" });
    c.fillStyle = "#1e293b"; c.fillRect(x0 - 14, y0, 28, sy(Lh) - y0);
    c.fillStyle = mudHex(+X.p.rho); c.globalAlpha = 0.85; c.fillRect(x0 - 12, y0, 24, sy(Lh) - y0); c.globalAlpha = 1;
    const shoe = Math.min(Lh * 0.45, 1500); c.fillStyle = "#94a3b8"; c.fillRect(x0 - 15, y0, 3, sy(shoe) - y0); c.fillRect(x0 + 12, y0, 3, sy(shoe) - y0);
    txt(c, "▲", x0 - 18, sy(shoe), { f: F(9, 800), c: "#94a3b8" });
    const bit = st.L, Ldc = Math.min(+X.p.ldc, bit);
    c.fillStyle = "#a8a29e"; c.fillRect(x0 - 3, y0, 6, sy(bit - Ldc) - y0);
    c.fillStyle = "#57534e"; c.fillRect(x0 - 6, sy(bit - Ldc), 12, sy(bit) - sy(bit - Ldc));
    c.fillStyle = "#fbbf24"; c.beginPath(); c.moveTo(x0 - 8, sy(bit)); c.lineTo(x0 + 8, sy(bit)); c.lineTo(x0, sy(bit) + 7); c.closePath(); c.fill();
    for (let d = 0; d <= Math.max(4000, Lh); d += 1000) { c.fillStyle = "#64748b"; c.fillRect(x0 - 22, sy(d), 6, 1); txt(c, d + " м", x0 - 24, sy(d), { f: F(9, 600), c: "#94a3b8", a: "right" }); }
    txt(c, `УБТ ${nf(Ldc, 0)} м`, x0 + 16, sy(bit - Ldc / 2), { f: F(10, 700), c: "#d6d3d1" });
    txt(c, `хошуу ${nf(bit, 0)} м`, x0 + 16, Math.min(sy(bit) + 6, H - 24), { f: F(10, 800), c: "#fbbf24" });
    txt(c, `ρ = ${+X.p.rho} кг/м³`, 8, H - 12, { f: F(10, 700), c: "#cbd5e1" });
    // талын систем
    const n = num(X.p.n, 10), bx = 210, cy = 58, by = 146, bw = 90;
    txt(c, `Талын систем n = ${n}`, bx, 14, { f: F(12, 800), c: "#e2e8f0", a: "center" });
    txt(c, `F_D = ${nf(s.FD, 0)} кН`, bx, 34, { f: F(12, 800), c: "#fca5a5", a: "center" });
    c.fillStyle = "#a16207"; c.fillRect(bx - bw / 2, cy - 14, bw, 10);
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.2;
    for (let i = 0; i < n; i++) { const xx = bx - 28 + 56 * i / Math.max(1, n - 1); c.beginPath(); c.moveTo(xx, cy - 4); c.lineTo(xx, by); c.stroke(); }
    c.fillStyle = "#eab308"; rr(c, bx - 31, by, 62, 22, 5); c.fill();
    c.strokeStyle = "#f97316"; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - bw / 2 + 3, cy - 4); c.lineTo(bx - bw / 2 - 8, by + 30); c.stroke();
    c.strokeStyle = "#14b8a6"; c.beginPath(); c.moveTo(bx + bw / 2 - 3, cy - 4); c.lineTo(bx + bw / 2 + 8, by + 30); c.stroke();
    c.fillStyle = "#e2e8f0"; c.fillRect(bx - 2, by + 22, 4, 16);
    txt(c, "хурдан", bx - bw / 2 - 8, by + 40, { f: F(10, 700), c: "#fb923c", a: "center" }); txt(c, "үхмэл", bx + bw / 2 + 8, by + 40, { f: F(10, 700), c: "#2dd4bf", a: "center" });
    const ry = by + 62, rl = (t, i, cc) => txt(c, t, bx, ry + i * 19, { f: F(12, 800), c: cc, a: "center" });
    rl(`W_h = ${nf(s.Wh, 0)} кН`, 0, "#fde047"); rl(`F_f = ${nf(s.Ff, 0)} кН`, 1, "#fb923c"); rl(`F_d = ${nf(s.Fd, 0)} кН`, 2, "#2dd4bf");
    rl(`E = ${nf(s.c.E, 3)} · DF = ${nf(s.DF, 2)}`, 3, s.DF < 3 ? "#f87171" : "#86efac"); rl(`E_D = ${nf(s.c.ED * 100, 1)} %`, 4, "#cbd5e1");
    if (st.inSlips) txt(c, "Багаж шаантагт (slips)", bx, H - 12, { f: F(11, 800), c: "#fbbf24", a: "center" });
  }
  /* ---- график ---- */
  function chartN(s) {
    const c0 = rigCalc(P()), Wh = c0.Wh, F = [], D = [], Hk = [];
    for (let n = 4; n <= 14; n += 2) { const E = RIG.eta ** n; F.push([n, +(Wh / (n * E)).toFixed(1)]); D.push([n, +(Wh * (1 + 1 / (n * E) + 1 / n)).toFixed(1)]); Hk.push([n, +Wh.toFixed(1)]); }
    X.plotSet(0, F); X.plotSet(1, D); X.plotSet(2, Hk);
  }
  function chartL() {
    const o = P(), S = [], U = [], Dn = [];
    for (let L = 0; L <= 4000; L += 200) { const c = rigCalc(Object.assign({}, o, { L: Math.max(1, L) })); S.push([L, +c.Wh.toFixed(1)]); U.push([L, +(c.W * 1.07 + RIG.Wbl).toFixed(1)]); Dn.push([L, +(c.W * 0.95 + RIG.Wbl).toFixed(1)]); }
    X.plotSet(0, S); X.plotSet(1, U); X.plotSet(2, Dn);
  }
  function setChart() {
    if (X.p.plot === "L") X.chartCfg({ x: "Гүн L, м", y: "Дэгээний ачаалал, кН", type: "line", series: [{ n: "Тайван (статик)", c: "#2563eb" }, { n: "Өргөх (pick-up, +7 %)", c: "#e11d48" }, { n: "Буулгах (slack-off, −5 %)", c: "#16a34a" }], lines: [{ x: st.L, n: "одоо", c: "#f59e0b" }] });
    else X.chartCfg({ x: "Шугамын тоо n", y: "Хүч, кН", type: "both", series: [{ n: "Хурдан шугам F_f", c: "#f97316" }, { n: "Цамхагийн ачаалал F_D", c: "#e11d48" }, { n: "Дэгээний ачаалал W_h", c: "#2563eb" }], lines: [{ x: num(X.p.n, 10), n: "n", c: "#64748b" }] });
    replot();
  }
  function replot() { if (X.p.plot === "L") chartL(); else chartN(); }

  function record() {
    const s = state(), m = s.pm, hl = s.Wh * (1 + NS.g(0.005));
    X.row([+st.L.toFixed(0), +X.p.rho, num(X.p.n, 10), +hl.toFixed(1), +s.Ff.toFixed(1), +s.FD.toFixed(1), +s.Pdw.toFixed(0), +(m.Qw * 1000).toFixed(1), +m.Ph.toFixed(0)]);
    X.step(1);
    const R = X.rows, ns = new Set(R.map((r) => r[2])), qs = new Set(R.map((r) => r[7]).filter((q) => q > 0)), pw = R.some((r) => r[6] > 0);
    if (ns.size >= 2) X.step(2); if (pw) X.step(3); if (qs.size >= 2) X.step(4);
    const c = s.c, n = num(X.p.n, 10);
    const dfOK = s.DF >= 3, lim = s.pm.liner;
    X.result(`Хөвөх коэффициент BF = <b>${nf(c.BF, 3)}</b> (ρ = ${+X.p.rho} кг/м³): агаарт ${nf(c.Wair, 0)} кН → шаварт W = <b>${nf(c.W, 0)} кН</b> (${nf((1 - c.BF) * 100, 1)} % хөнгөрөв); W<sub>h</sub> = <b>${nf(c.Wh, 0)} кН</b>. ` +
      `n = ${n}: E = ${nf(c.E, 3)}, F<sub>f</sub> = <b>${nf(c.Ff, 0)} кН</b>, F<sub>d</sub> = ${nf(c.Fd, 0)} кН, F<sub>D</sub> = <b>${nf(c.FD, 0)} кН</b>, хамгийн их ачаалалтай хөл ${nf(c.legMax, 0)} кН → E<sub>D</sub> = ${nf(c.ED * 100, 1)} %. ` +
      `Татлагын нөөц DF = 650/${nf(c.Ff, 0)} = <b>${nf(c.DF, 2)}</b> ${dfOK ? "≥ 3 — өрөмдлөгт зөвшөөрөгдөнө" : "&lt; 3 — <b>шугамын тоог нэмэх</b> эсвэл ачааллыг бууруулах шаардлагатай"}. ` +
      (m.Qw > 0 ? `Насос: Q = ${nf(m.Qw * 1000, 1)} л/с, p = ${nf(m.p, 1)} МПа (ханцуй ${num(X.p.liner, 160)} мм-ийн дээд ${lim} МПа), P<sub>гидр</sub> = ${nf(m.Ph, 0)} кВт, штокийн ачаалал ${nf(m.rodF, 0)} кН.` : ""));
    if (R.length >= 3 && ns.size >= 2) X.step(5);
    replot();
  }

  /* ---- өргөх / стенд тавих ---- */
  function startTrip() {
    if (st.trip) return;
    if (st.inSlips) { X.note("Багаж шаантагт байна — эхлээд блокийг буулгаж элеваторыг барина", true); return; }
    if (st.L < RIG.stand + 5) { X.note("Багажийн урт хэт богино — стенд тавих боломжгүй", true); return; }
    st.trip = { ph: "up", t: 0 }; X.note("Стенд гаргах: блокийг 27 м өргөнө…");
  }
  function tripTick(dt) {
    const tr = st.trip; tr.t += dt;
    if (tr.ph === "up") { st.vcmd = Math.max(0.6, +X.p.v); if (st.yb >= RIG.stand + 1) { st.vcmd = 0; if (Math.abs(st.v) < 0.02) { tr.ph = "slip"; tr.t = 0; st.inSlips = true; X.note("Шаантаг суулгав, холбоосыг мушгиж салгана"); } } }
    else if (tr.ph === "slip") { st.rotA -= dt * 8; if (tr.t > 1.2) { tr.ph = "rack"; tr.t = 0; movSt.visible = true; } }
    else if (tr.ph === "rack") {
      const u = ease(tr.t / 1.6), t = RT(st.racked);
      const a = [lerp(RX, RB[0] + (st.racked % 7) * 0.05, u), lerp(FY + 0.12, RB[1], u), lerp(RZ, RB[2] - Math.floor(st.racked / 7) * 0.06, u)];
      const b = [lerp(RX, t[0], u), lerp(FY + (RIG.stand + 1) * K, t[1], u), lerp(RZ, t[2], u)];
      seg(movSt, ...a, ...b);
      if (tr.t >= 1.6) { movSt.visible = false; st.racked = Math.min(14, st.racked + 1); tr.ph = "down"; tr.t = 0; X.note("Стендийг ар талд байрлууллаа — хоосон блокийг буулгана"); }
    } else if (tr.ph === "down") { st.vcmd = -1.2; if (st.yb <= 1.4) { st.vcmd = 0; if (Math.abs(st.v) < 0.02) { st.inSlips = false; st.trip = null; X.note(`Элеватор барив. Гаргасан стенд: ${st.racked}`); X.step(3); } } }
  }

  const I = {
    title: "Эргэлтэт өрмийн машин: өргөх систем, роторын хүч, шаврын насос",
    goal: "Өрмийн машины үндсэн гурван системийг (өргөх, эргүүлэх, эргэлдүүлэх) таньж, багажийн жин ба шаврын нягтаас <b>дэгээний ачаалал</b>, талын системийн шугамын тоогоор <b>хурдан/үхмэл шугамын татлага, цамхагийн ачаалал</b>, өргүүрийн чадал, триплекс насосны зарцуулалт ба гидравлик чадлыг тодорхойлох.",
    kit: ["Цамхаг (derrick) ба дэд суурь", "Титэм блок, явагч блок, дэгээ", "Өргүүр (drawworks), ган татлага Ø32 мм", "Ротор, келли / топ драйв, вертлюг", "Триплекс шаврын насос, шаврын сав, чичиргээт шигшүүр", "Өрмийн яндан 127 мм, хүндрүүлсэн яндан (УБТ), хошуу", "Жингийн индикатор (Мартин-Деккер), роторын момент хэмжүүр, даралтын манометр"],
    theory: "<p><b>Хөвөх коэффициент:</b> BF = 1 − ρ<sub>m</sub>/ρ<sub>s</sub> (ρ<sub>s</sub> = 7850 кг/м³). Шаварт буй багажийн жин W = BF·g·(q<sub>dp</sub>·L<sub>dp</sub> + q<sub>dc</sub>·L<sub>dc</sub>), q<sub>dp</sub> = 29 кг/м (127 мм, 19.5 lb/ft), q<sub>dc</sub> = 219 кг/м (203 мм УБТ); <b>дэгээний ачаалал</b> W<sub>h</sub> = W + W<sub>блок</sub> (блок+дэгээ+топ драйв ≈ 12 т).</p>" +
      "<p><b>Талын систем</b> (n шугам, дугуй бүрийн η = 0.98): ашигт үйл E = η<sup>n</sup>; хурдан шугамын татлага <b>F<sub>f</sub> = W<sub>h</sub>/(n·E)</b>; үхмэл шугам <b>F<sub>d</sub> = W<sub>h</sub>/n</b>; цамхагийн ачаалал <b>F<sub>D</sub> = W<sub>h</sub>·(1 + 1/(n·E) + 1/n)</b>. Хөлийн ачаалал: өргүүрийн талын A, B хөлд W<sub>h</sub>/4 + F<sub>f</sub>/2, анкерын D хөлд W<sub>h</sub>/4 + F<sub>d</sub>; цамхагийн ашигт үйл E<sub>D</sub> = (W<sub>h</sub> + F<sub>f</sub> + F<sub>d</sub>)/(4·хөлийн хамгийн их ачаалал).</p>" +
      "<p><b>Өргөх чадал:</b> дэгээн дээр P<sub>h</sub> = W<sub>h</sub>·v; өргүүрийн оролтын чадал P = P<sub>h</sub>/(E·η<sub>m</sub>), η<sub>m</sub> = 0.85; хурдан шугамын хурд v<sub>f</sub> = n·v. Хөдөлж эхлэхэд хурдатгал нэмэлт W<sub>h</sub>·a/g өгнө; ханын үрэлтээс өргөх жин (pick-up) 5–10 %-иар их, буулгах жин (slack-off) бага.</p>" +
      "<p><b>Татлагын нөөцийн коэффициент</b> DF = F<sub>тасрах</sub>/F<sub>f</sub> ≥ 3 (өрөмдлөг, өргөх-буулгах), ≥ 2 (хамгаалах яндан буулгах); Ø32 мм татлагын тасрах хүч ≈ 650 кН.</p>" +
      "<p><b>Эргүүлэх систем:</b> P = 2π·N·T. <b>Триплекс насос:</b> Q = 3·(π/4)·D²·L<sub>s</sub>·N·η<sub>v</sub> (L<sub>s</sub> = 305 мм, η<sub>v</sub> = 0.95); гидравлик чадал P = p·Q; штокийн ачаалал F = p·πD²/4. Ханцуй жижиг байх тусам зөвшөөрөгдөх даралт өндөр, зарцуулалт бага.</p>",
    safety: "Цамхагийн зөвшөөрөгдөх ачаалал, татлагын нөөцийн коэффициентийг хэтрүүлэхгүй; титэм блокийн хязгаарлагч (crown-o-matic) шалгах; эргэлдэх хэсгээс зайтай зогсох; насосны аюулгүйн хавхлагын тохируулгыг шалгах; хамгаалалтын малгай, бүс.",
    steps: ["Багажийн бүрдэл (өрмийн яндан, УБТ-ийн урт), шаврын нягтыг сонгоно", "Жингийн индикатороор дэгээний ачааллыг уншиж тооцоотой тулгана", "Шугамын тоог (6/8/10/12) сольж хурдан шугамын татлага, цамхагийн ачааллыг харьцуулна", "Багажийг тогтмол хурдаар өргөж өргүүрийн чадлыг хэмжинэ", "Насосны ханцуйн диаметр, цохилтын тоог өөрчилж Q, p, гидравлик чадлыг бүртгэнэ", "Татлагын нөөцийн коэффициентийг шалгаж дүгнэнэ"],
    params: [
      { k: "L", n: "Гүн (хошууны) L", u: "м", min: 500, max: 4000, step: 50, v: 2000 },
      { k: "ldc", n: "УБТ-ийн урт L_dc", u: "м", min: 50, max: 300, step: 10, v: 180 },
      { k: "rho", n: "Шаврын нягт ρm", u: "кг/м³", min: 1000, max: 2000, step: 10, v: 1200 },
      { k: "n", n: "Талын шугамын тоо n", opts: [[6, "6 шугам"], [8, "8 шугам"], [10, "10 шугам"], [12, "12 шугам"]], v: 10 },
      { k: "v", n: "Өргөх хурд v", u: "м/с", min: 0.1, max: 1.5, step: 0.05, v: 0.5 },
      { k: "rpm", n: "Эргэлт (топ драйв) N", u: "эрг/мин", min: 40, max: 180, step: 5, v: 90 },
      { k: "liner", n: "Насосны ханцуй D", opts: [[140, "140 мм (≤ 34.5 МПа)"], [160, "160 мм (≤ 27.6 МПа)"], [180, "180 мм (≤ 22.1 МПа)"]], v: 160 },
      { k: "spm", n: "Насосны цохилт N", u: "цох/мин", min: 30, max: 120, step: 1, v: 90 },
      { k: "plim", n: "Аюулгүйн хавхлагын даралт", u: "МПа", min: 10, max: 35, step: 0.5, v: 21 },
      { k: "plot", n: "График", opts: [["n", "Хүч – шугамын тоо n"], ["L", "Дэгээний ачаалал – гүн"]], v: "n" },
    ],
    actions: [{ k: "up", n: "Өргөх (дарж байх)", hold: true, icon: "plus", pri: true }, { k: "down", n: "Буулгах (дарж байх)", hold: true, icon: "minus" }, { k: "rot", n: "Эргүүлэх: асаах", icon: "play" }, { k: "pump", n: "Насос: асаах", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "trip", n: "Нэг стенд гаргах (27 м)", icon: "shuffle" }],
    chart: { x: "Шугамын тоо n", y: "Хүч, кН", type: "both", series: [{ n: "Хурдан шугам F_f", c: "#f97316" }, { n: "Цамхагийн ачаалал F_D", c: "#e11d48" }, { n: "Дэгээний ачаалал W_h", c: "#2563eb" }] },
    cols: ["L, м", "ρm, кг/м³", "n", "Wh, кН", "Ff, кН", "FD, кН", "Pөргүүр, кВт", "Q, л/с", "Pгидр, кВт"],
    view: { pos: [2.6, 6.8, 18.6], target: [1.0, 3.9, -0.2] },
    reset() {
      Object.assign(st, { L: +X.p.L - 0.5, Lh: +X.p.L, yb: 6, v: 0, vcmd: 0, a: 0, inSlips: false, rot: false, pump: false, trip: null, racked: 0, relief: false });
      NS.reseed(20231); movSt.visible = false;
      X.act("rot", { n: "Эргүүлэх: асаах", on: false }); X.act("pump", { n: "Насос: асаах", on: false });
      mudM.color.copy(X.col(mudHex(+X.p.rho))); X.result(null); X.step(0); setChart();
      placeLines(); placeString(); drawOv(state());
    },
    onParam(k) {
      if (k === "L") { st.L = +X.p.L - 0.5; st.Lh = +X.p.L; st.inSlips = false; st.trip = null; st.racked = 0; X.step(0); }
      if (k === "rho") mudM.color.copy(X.col(mudHex(+X.p.rho)));
      if (k === "ldc" || k === "rho" || k === "L") X.step(0);
      if (k === "plot" || k === "n") setChart(); else replot();
      if (k === "n") placeLines();
      if (k === "liner" || k === "spm" || k === "plim") { const m = pumpCalc(); if (+X.p.plim > m.liner) X.note(`Хавхлагын тохируулга ханцуйн зөвшөөрөгдөх ${m.liner} МПа-аас их — ханцуйг хамгаалахгүй!`, true); }
      drawOv(state());
    },
    onAction(k, down) {
      if (k === "up" || k === "down") {
        if (st.trip) { if (down) X.note("Стенд гаргах ажиллагаа явагдаж байна", true); return; }
        st.vcmd = down ? (k === "up" ? 1 : -1) * +X.p.v : 0;
        if (down && k === "up" && st.inSlips) { X.note("Багаж шаантагт — блок хоосон өргөгдөнө"); }
        return;
      }
      if (down === false) return;
      if (k === "rot") { st.rot = !st.rot; X.act("rot", { n: st.rot ? "Эргүүлэх: зогсоох" : "Эргүүлэх: асаах", on: st.rot }); if (st.rot && st.inSlips) { st.rot = false; X.act("rot", { n: "Эргүүлэх: асаах", on: false }); X.note("Шаантагтай үед эргүүлэхгүй!", true); } }
      else if (k === "pump") { st.pump = !st.pump; X.act("pump", { n: st.pump ? "Насос: зогсоох" : "Насос: асаах", on: st.pump }); if (st.pump && st.inSlips) X.note("Анхаар: топ драйв багажтай холбогдоогүй — шавар асгарна", true); }
      else if (k === "rec") record();
      else if (k === "trip") startTrip();
    },
    tick(dt) {
      if (st.trip) tripTick(dt);
      // блокийн хөдөлгөөн (хурдатгалтай)
      const dv = clamp(st.vcmd - st.v, -hoistAcc * dt, hoistAcc * dt); st.a = dv / Math.max(dt, 1e-4); st.v += dv;
      if (Math.abs(st.vcmd - st.v) < 1e-3) st.a = 0;
      let dy = st.v * dt * 6; // хурдасгасан харагдац: 1 с = 6 с
      const yb0 = st.yb;
      st.yb = clamp(st.yb + dy, 1.2, 29.5);
      if (st.yb >= 29.5 && st.v > 0) { st.v = st.vcmd = 0; if (!st.warnTop) { X.note("Crown-o-matic: блок дээд хязгаарт хүрч тоормослов", true); st.warnTop = true; } } else if (st.yb < 29) st.warnTop = false;
      dy = st.yb - yb0;
      if (!st.inSlips) {
        st.L = clamp(st.L - dy, 30, st.Lh);
        if (st.L >= st.Lh && st.v < 0) { st.v = st.vcmd = 0; st.L = st.Lh; X.note("Хошуу ёроолд хүрлээ — буулгалтыг зогсоов", true); }
      }
      if (st.inSlips && !st.trip && st.yb <= 1.25 && st.v <= 0) { st.inSlips = false; st.v = st.vcmd = 0; X.note("Элеватор багажийг барилаа"); }
      if (st.rot && !st.inSlips) st.rotA += dt * (+X.p.rpm / 60) * TAU;
      quill.rotation.y = st.rotA;
      st.drum += st.v * num(X.p.n, 10) * dt * 6 / (Math.PI * 0.76) * TAU;
      drum.rotation.x = -st.drum;
      const s = state();
      st.ph += st.pump ? dt * (+X.p.spm / 60) * TAU : 0; pump.set(st.ph);
      scr.position.y = 0.42 + (st.pump ? 0.012 * Math.sin(st.ph * 9) : 0);
      shMud.visible = st.pump;
      // буцах урсгалын бөөмс
      for (let i = 0; i < flowP.n; i++) { if (!st.pump) { flowP.set(i, 0, -50, 0, 0); continue; } const u = ((st.ph * 0.15 + i / flowP.n) % 1); flowP.set(i, lerp(RX + 1.0, 0.6, u), lerp(FY - 0.2, 1.45, u) + 0.05, lerp(RZ + 0.75, 0.45, u) + Math.sin(i * 7.3) * 0.02, 0.035); }
      flowP.done();
      placeLines(); placeString();
      const hl = s.Wh * (1 + NS.g(0.005) * 0.4);
      wi.set(lerp(wi.v, hl, clamp(dt * 6, 0, 1)), wi.v % 200);
      pg.set(lerp(pg.v, s.pm.p * (1 + (s.pm.p > 0 ? NS.g(0.004) : 0)), clamp(dt * 4, 0, 1)));
      tg.set(lerp(tg.v, s.Tq * (1 + 0.03 * Math.sin(st.rotA * 3)), clamp(dt * 5, 0, 1)));
      setS(cs, [`${nf(s.pm.N, 0)} цох/мин  Q ${nf(s.pm.Qw * 1000, 1)} л/с`, `p ${nf(s.pm.p, 1)} МПа  ${nf(s.pm.Ph, 0)} кВт`, st.pm_relief ? "ХАВХЛАГА!" : `DF ${nf(s.DF, 2)}  ${st.inSlips ? "SLIPS" : "ELEV"}`]);
      if (s.pm.relief !== st.relief) { st.relief = s.pm.relief; if (st.relief) X.note(`Аюулгүйн хавхлага онгойлоо: шаардлагатай даралт ${nf(+X.p.plim, 1)} МПа-аас их — урсгал буцаж сав руу орно`, true); }
      st.pm_relief = s.pm.relief;
      setL(lblH, `W_h ${nf(hl, 0)} кН`);
      setL(lblF, st.v > 0.01 ? `P_өргүүр ${nf(s.Pdw, 0)} кВт · v_f = ${nf(s.vf, 1)} м/с` : st.rot ? `T ${nf(s.Tq, 1)} кН·м · ${nf(s.Prot, 0)} кВт` : "");
      if ((ovT += dt) > 0.12) { ovT = 0; drawOv(s); }
      if (X.p.plot === "L" && (chT += dt) > 0.5) { chT = 0; X.chartCfg({ lines: [{ x: +st.L.toFixed(0), n: "одоо", c: "#f59e0b" }] }); }
    },
    read() {
      const s = state(), m = s.pm;
      return [RD("Дэгээний ачаалал", s.Wh * (1 + NS.g(0.005) * 0.3), "кН", 0), RD("Хурдан шугам F_f", s.Ff, "кН", 1), RD("Цамхагийн ачаалал F_D", s.FD, "кН", 0), RD("Татлагын нөөц DF", s.DF, "", 2),
        RD("Өргүүрийн чадал", s.Pdw, "кВт", 0), RD("Топ драйвын момент", s.Tq, "кН·м", 2), RD("Эргүүлэх чадал", s.Prot, "кВт", 0), RD("Насос Q", m.Qw * 1000, "л/с", 1), RD("Даралт", m.p, "МПа", 2), RD("Гидравлик чадал", m.Ph, "кВт", 0), RD("Хошууны гүн", st.L, "м", 0)];
    },
    busy: () => !!st.trip || Math.abs(st.v) > 0.01 || st.pump || st.rot,
    snap: () => ({ L: st.L, yb: st.yb, inSlips: st.inSlips, racked: st.racked, rot: st.rot, pump: st.pump }),
    load(s) { if (!s) return; st.L = fin(+s.L, st.L); st.yb = clamp(fin(+s.yb, 6), 1.2, 29.5); st.inSlips = !!s.inSlips; st.racked = clamp(s.racked | 0, 0, 14); st.rot = !!s.rot; st.pump = !!s.pump; X.act("rot", { on: st.rot }); X.act("pump", { on: st.pump }); placeString(); },
  };
  return I;
};

/* ======================= mud — Өрөмдлөгийн шингэн: нягт, Маршийн юүлүүр, Fann 35 реологи ======================= */
const RPMS = [600, 300, 200, 100, 6, 3];
const CONT = { none: { n: "Бохирдолгүй", floc: 1, pv: 1, gel: 1 }, cement: { n: "Цемент (Ca²⁺)", floc: 3.0, pv: 1.1, gel: 1.9 }, salt: { n: "Давс (NaCl 30 кг/м³)", floc: 2.0, pv: 1.05, gel: 1.5 }, solids: { n: "Үртэс (60 кг/м³)", floc: 1.3, pv: 1.0, gel: 1.15 } };
// Шаврын загвар: найрлага (кг/м³ ус) → ρ, PV, YP, τ₀, Хершел–Балклийн K, n, гель
function mudModel(p) {
  const c = CONT[p.cont] || CONT.none, ds = p.cont === "solids" ? 60 : 0, salt = p.cont === "salt" ? 30 : 0;
  const mass = p.bent + p.bar + p.poly + p.thin + ds + salt, vol = 1 + p.bent / 2600 + p.bar / 4200 + (p.poly + p.thin) / 1500 + ds / 2600 + salt / 2160;
  const rho = (1000 + mass) / vol, solidsVol = (p.bent / 2600 + p.bar / 4200 + ds / 2600) / vol;
  const fT = Math.exp(-0.02 * (p.T - 25));
  const PV = (2 + 0.08 * p.bent + 0.012 * (p.bar + 1.5 * ds) + 2.5 * p.poly) * (1 - 0.03 * p.thin) * c.pv * fT;
  const YP = 0.003 * p.bent ** 1.9 * (1 + 1.2 * p.poly) * Math.exp(-0.35 * p.thin) * c.floc * (1 + 0.0003 * p.bar) * (1 + 0.004 * (p.T - 25)); // Па
  const YPlb = YP / 0.4788, th300 = PV + YPlb, th600 = 2 * PV + YPlb, t300 = 0.511 * th300, t600 = 0.511 * th600;
  const tau0 = Math.min(0.42 * YP * (1 + 0.15 * p.poly) / (1 + 0.1 * p.thin), 0.8 * t300);
  const nh = Math.log2((t600 - tau0) / (t300 - tau0)), Kh = (t300 - tau0) / 511 ** nh;
  const theta = (rpm) => (tau0 + Kh * (1.703 * rpm) ** nh) / 0.511;
  const g10s = (tau0 * 1.1 + 0.3) * (1 + 0.3 * (c.floc - 1)) * Math.exp(-0.2 * p.thin) / 0.511;
  const g10m = g10s * (1.6 + 0.012 * p.bent) * c.gel * Math.exp(-0.25 * p.thin);
  const AV = th600 / 2, marsh = 26 + 0.6 * AV ** 1.2 + 0.15 * g10m;
  return { rho, PV, YP, YPlb, th300, th600, tau0, nh, Kh, theta, g10s, g10m, AV, marsh, solidsVol, ph: 9.5 + (p.cont === "cement" ? 2.0 : 0) - 0.15 * p.thin };
}
DR.mud = (X) => {
  const NS = noiser(7711);
  const mudCol = () => { const p = X.p; let h = mix("#a68b67", "#6f7275", +p.barite / 600); if (p.cont === "cement") h = mix(h, "#a8a29e", 0.45); if (+p.thin > 2) h = mix(h, "#5b4330", 0.25); return h; };
  const mudM = own(X, "#a68b67", { r: 0.3 }), steel = "#c7ccd4";
  /* ---- 3D: шаврын жинлүүр ---- */
  const BX = -5.3, BZ = 0.6;
  const bal = new T.Group(); X.add(bal, BX, 0, BZ);
  const bcase = X.rbox(5.2, 0.3, 1.2, 0.06, "#1f2937", { r: 0.6 }); bcase.position.z = -0.1; bal.add(bcase); X.tag(bcase, "Шаврын жинлүүрийн хайрцаг (суурь)");
  const fulc = X.box(0.25, 0.85, 0.2, "#9ca3af", { m: 0.7, r: 0.3 }); fulc.position.set(0.4, 0.3, 0); bal.add(fulc);
  const knife = X.cyl(0.05, 0.05, 0.1, "#6b7280", { m: 0.8 }); knife.rotation.x = Math.PI / 2; knife.position.set(0.4, 1.18, 0); bal.add(knife);
  const beam = new T.Group(); beam.position.set(0.4, 1.2, 0); bal.add(beam);
  const arm = X.box(4.0, 0.08, 0.12, "#d1d5db", { m: 0.8, r: 0.25 }); arm.position.set(0.3, -0.04, 0); beam.add(arm);
  const [acv, ac] = canvas(1024, 64); ac.fillStyle = "#e5e7eb"; ac.fillRect(0, 0, 1024, 64); ac.fillStyle = "#111827"; ac.font = F(22, 800); ac.textAlign = "center";
  for (let i = 0; i <= 216; i++) { const x = 40 + i * (944 / 216); ac.fillRect(x, 0, i % 10 ? 1.5 : 3, i % 10 ? 14 : 26); if (i % 20 === 0) ac.fillText((0.72 + i * 0.01).toFixed(1), x, 46); }
  const scale = new T.Mesh(new T.PlaneGeometry(2.8, 0.18), new T.MeshBasicMaterial({ map: ctex(acv), toneMapped: false })); scale.position.set(1.1, 0.0, 0.065); beam.add(scale);
  const cup = X.cyl(0.38, 0.38, 0.62, steel, { m: 0.85, r: 0.25 }); cup.position.set(-1.9, -0.55, 0); beam.add(cup);
  const lid = X.cyl(0.4, 0.4, 0.06, steel, { m: 0.85, r: 0.25 }); lid.position.set(-1.9, 0.07, 0); beam.add(lid);
  const lidk = X.cyl(0.05, 0.05, 0.1, steel, { m: 0.85 }); lidk.position.set(-1.9, 0.12, 0); beam.add(lidk);
  const cw = X.cyl(0.16, 0.16, 0.42, "#6b7280", { m: 0.8 }); cw.rotation.z = Math.PI / 2; cw.position.set(2.55, -0.04, 0); beam.add(cw);
  const rider = X.box(0.14, 0.2, 0.2, "#b45309", { m: 0.7, r: 0.3 }); rider.position.set(0, 0.0, 0); beam.add(rider);
  const vial = X.cyl(0.04, 0.04, 0.4, own(X, "#d9f99d", { op: 0.7, r: 0.1 })); vial.rotation.z = Math.PI / 2; vial.position.set(-1.0, 0.04, 0.0); beam.add(vial);
  const bub = X.sphere(0.03, "#f8fafc"); bub.position.set(-0.8, 0.06, 0.02); beam.add(bub);
  X.tag(cup, "Аяга 140 мл (тагтай) — шаврыг дүүргэж тагийг дараад илүүдлийг арчина"); X.tag(rider, "Гулсагч (rider) — тэнцвэрт хүргэсэн байрлалаас нягтыг уншина");
  X.tag(vial, "Түвшний хоолой (бөмбөлөг) — төвд байвал тэнцвэрт"); X.tag(scale, "Шкал 0.72–2.88 г/см³ (6–24 ppg)");
  /* ---- Маршийн юүлүүр ---- */
  const MX = -2.2, MZ = 0.3;
  const mst = X.stand(6.2); X.add(mst.g, MX, 0, MZ + 0.55);
  const mcl = mst.clamp(4.6, 1.05, 0);
  const fun = new T.Group(); mcl.add(fun); fun.position.y = -1.9;
  const funM = X.mat("#e2e8f0", { m: 0.3, r: 0.35, side: 2, op: 0.9 });
  fun.add(X.lathe([[0.04, 0], [0.04, 0.25], [0.06, 0.3], [0.8, 1.9], [0.82, 1.95]], funM, { seg: 36 }));
  const fscr = new T.Mesh(new T.CircleGeometry(0.42, 24), own(X, "#94a3b8", { m: 0.6, op: 0.6, side: 1 })); fscr.rotation.x = -Math.PI / 2; fscr.position.y = 1.55; fun.add(fscr);
  const cG = new T.ConeGeometry(0.78, 1.6, 32, 1, false); cG.rotateX(Math.PI); cG.translate(0, 0.8, 0);
  const fmud = new T.Mesh(cG, mudM); fmud.position.y = 0.31; fun.add(fmud);
  X.tag(fun, "Маршийн юүлүүр: 1500 мл, гарц Ø4.7 мм × 50.8 мм, шигшүүр 10 меш (12 меш)");
  const mcup = X.vessel("beaker", { r: 0.62, h: 1.25, color: "#a68b67", level: 0, op: 0.95, marks: 10 }); X.add(mcup.g, MX, 0.22, MZ);
  X.tag(mcup.g, "Хэмжих аяга 946 мл (1 кварт)");
  const stream = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 1, 8), mudM); stream.geometry.translate(0, -0.5, 0); stream.visible = false; X.add(stream, MX, 2.71, MZ);
  const sw = X.device({ w: 0.9, h: 0.25, d: 0.6, color: "#111827", screen: { w: 0.7, h: 0.16, y: 0.13, bg: "#0b1a12", fg: "#fde047", px: 200 } }); X.add(sw.g, MX + 1.1, 0, MZ + 1.4, -0.3); X.tag(sw.g, "Секундомер");
  /* ---- Fann 35 вискозиметр ---- */
  const FX = 1.3, FZ = -0.2;
  const fann = new T.Group(); X.add(fann, FX, 0, FZ);
  fann.add(X.rbox(1.9, 0.3, 1.7, 0.06, "#e5e7eb", { r: 0.5 }));
  const col = X.box(0.32, 3.5, 0.32, "#9ca3af", { m: 0.6, r: 0.35 }); col.position.set(0, 0.3, -0.62); fann.add(col);
  const head = X.rbox(1.6, 1.0, 1.4, 0.1, "#f1f5f9", { r: 0.45 }); head.position.set(0, 2.6, 0.0); fann.add(head);
  const brandP = X.text("Fann 35A", { w: 0.7, size: 52, color: "#1e3a8a" }); brandP.position.set(-0.35, 3.3, 0.71); fann.add(brandP);
  const win = X.cyl(0.24, 0.24, 0.04, own(X, "#fefce8", { e: "#fef9c3", ei: 0.3 })); win.rotation.x = Math.PI / 2; win.position.set(0.35, 3.25, 0.7); fann.add(win);
  const shift = X.cyl(0.08, 0.08, 0.35, "#111827"); shift.position.set(0.5, 3.6, 0.3); fann.add(shift); const sknob = X.sphere(0.1, "#dc2626"); sknob.position.set(0.5, 3.98, 0.3); fann.add(sknob);
  const sw3 = X.box(0.14, 0.2, 0.06, "#111827"); sw3.position.set(-0.55, 2.8, 0.72); fann.add(sw3);
  const sleeve = new T.Group(); sleeve.position.set(0, 2.6, 0.1); fann.add(sleeve);
  const shf = X.cyl(0.05, 0.05, 0.4, steel, { m: 0.85 }); shf.position.y = -0.3; sleeve.add(shf);
  const sl = X.cyl(0.184, 0.184, 1.0, steel, { m: 0.85, r: 0.25, seg: 24 }); sl.position.y = -1.25; sleeve.add(sl);
  for (let i = 0; i < 4; i++) { const m = X.box(0.02, 0.3, 0.02, "#475569"); m.position.set(Math.cos(i * TAU / 4) * 0.19, -0.6, Math.sin(i * TAU / 4) * 0.19); sleeve.add(m); }
  const plat = new T.Group(); plat.position.set(0, 0.3, 0.1); fann.add(plat);
  plat.add(X.cyl(0.2, 0.2, 0.9, "#64748b", { m: 0.5 }));
  const fcup = X.vessel("beaker", { r: 0.42, h: 0.95, color: "#a68b67", level: 0.8, op: 0.96 }); fcup.g.position.y = 0.9; plat.add(fcup.g);
  X.tag(head, "Fann 35A вискозиметр (R1-B1, F1 пүрш): 600/300/200/100/6/3 эрг/мин, хурдны хайрцгийн бариул"); X.tag(win, "Шкалын цонх — θ, градус (0–300)"); X.tag(sleeve, "Эргэх ханцуй R1 (дотор нь B1 боб — пүршээр холбогдсон)");
  const lblF = X.label("", [FX, 4.4, FZ], { cls: "big" });
  /* ---- холигч, шуудай, бусад ---- */
  const mix3 = new T.Group(); X.add(mix3, 4.1, 0, -0.9);
  mix3.add(X.rbox(1.1, 0.35, 1.0, 0.06, "#e2e8f0", { r: 0.45 }));
  const mcol = X.cyl(0.14, 0.14, 2.6, "#cbd5e1", { m: 0.5 }); mcol.position.set(0, 0.3, -0.3); mix3.add(mcol);
  const mhead = X.rbox(0.6, 0.5, 0.8, 0.08, "#f1f5f9", { r: 0.45 }); mhead.position.set(0, 2.55, 0.0); mix3.add(mhead);
  const mcupS = X.cyl(0.32, 0.26, 1.0, steel, { m: 0.85, r: 0.2, open: true, side: 2 }); mcupS.position.set(0, 0.95, 0.1); mix3.add(mcupS);
  const mshaft = X.cyl(0.025, 0.025, 1.4, "#94a3b8", { m: 0.8 }); mshaft.position.set(0, 1.15, 0.1); mix3.add(mshaft);
  X.tag(mix3, "Хамилтон Бич холигч — нэмэлтийг 5–20 мин холино");
  const sack = (x, z, hex, lbl, s = 1) => { const g = new T.Group(); X.add(g, x, 0, z, (x * 7) % 1 - 0.5); const b = X.rbox(1.1 * s, 0.55 * s, 0.75 * s, 0.2 * s, hex, { r: 0.95 }); g.add(b); const t = X.text(lbl, { w: 0.85 * s, size: 44, color: "#111827", bg: "#fffbeb" }); t.position.set(0, 0.3 * s, 0.38 * s + 0.01); g.add(t); X.tag(b, lbl); return g; };
  sack(5.9, -1.6, "#d6c7a1", "Бентонит (API 13A)"); sack(6.2, -0.7, "#6b7280", "Барит 4.2 г/см³"); sack(5.6, 0.25, "#e7e5e4", "PAC / XC", 0.7); sack(6.5, 0.25, "#78350f", "Лигносульфонат", 0.7);
  const wb = X.vessel("beaker", { r: 0.4, h: 1.0, color: "#bfdbfe", level: 0.7, op: 0.6, marks: 10 }); X.add(wb.g, -3.9, 0, -1.6); X.tag(wb.g, "Ус (жинлүүрийг шалгах, шингэрүүлэх)");
  const th = X.cyl(0.03, 0.03, 1.5, own(X, "#f1f5f9", { op: 0.7 })); th.rotation.z = 0.35; X.add(th, 0.75, 0.55, 0.5); X.tag(th, "Термометр");
  const thl = X.cyl(0.012, 0.012, 0.6, "#dc2626"); thl.rotation.z = 0.35; X.add(thl, 0.73, 0.6, 0.5);
  const pHbox = X.box(0.6, 0.04, 0.3, "#fde68a"); X.add(pHbox, -0.6, 0, 1.6); X.tag(pHbox, "pH цаас (8–12)");
  // самбар: шаврын тайлан ба урсалтын муруй
  const bd = board(X, 4.8, 2.7, { px: 1100, y: 1.2 }); X.add(bd.g, -1.4, 0, -2.75); X.tag(bd.g, "Шаврын тайлан (mud report) ба реограмм");
  X.label("Шаврын жинлүүр", [BX + 0.4, 1.8, BZ]); X.label("Маршийн юүлүүр", [MX, 5.0, MZ]); X.label("Холигч", [4.1, 3.3, -0.9]);
  const ov = X.overlay({ title: "Fann 35 — шкалын цонх", w: 230, h: 230, round: true });
  shadow(bal); shadow(fann); shadow(mix3);

  /* ---- төлөв ---- */
  const st = { mot: false, rpm: 600, sp: 0, ptr: 0, sleeveA: 0, act: null, readings: {}, gel: { s: null, m: null }, rho: null, marsh: null, cal: false, riderX: -0.6, tilt: 0, adj: 0 };
  const comp = () => ({ bent: +X.p.bent, bar: +X.p.barite, poly: +X.p.poly, thin: +X.p.thin, cont: X.p.cont, T: +X.p.T });
  let M = mudModel(comp());
  const riderAt = (rho) => 1.1 - 1.4 + (40 + (rho - 0.72) / 2.16 * 944) / 1024 * 2.8; // гулсагчийн x (beam координат)
  function analyze() {
    const r = st.readings, o = {};
    if (r[600] != null && r[300] != null) { o.PV = r[600] - r[300]; o.YPlb = r[300] - o.PV; o.YP = o.YPlb * 0.4788; o.AV = r[600] / 2; o.n = 3.32 * lg(r[600] / Math.max(r[300], 0.1)); o.K = 0.511 * r[300] / 511 ** o.n; o.ratio = o.YPlb / Math.max(o.PV, 0.1); }
    if (r[3] != null && r[6] != null) o.tau0 = Math.max(0, 2 * r[3] - r[6]) * 0.511;
    return o;
  }
  function replot() {
    const r = st.readings, pts = RPMS.filter((k) => r[k] != null).map((k) => [+(1.703 * k).toFixed(1), +(0.511 * r[k]).toFixed(2)]).sort((a, b) => a[0] - b[0]);
    X.plotSet(0, pts); const a = analyze(), B = [], PL = [], W = [];
    for (let g = 0; g <= 1022; g += 1022 / 24) { if (a.PV != null) { B.push([+g.toFixed(1), +(a.YP + a.PV * 1e-3 * g).toFixed(2)]); PL.push([+g.toFixed(1), +(a.K * Math.max(g, 0.5) ** a.n).toFixed(2)]); } W.push([+g.toFixed(1), +(0.001 * g).toFixed(3)]); }
    X.plotSet(1, B); X.plotSet(2, PL); X.plotSet(3, W);
  }
  function drawBoard() {
    const a = analyze();
    bd.scr.set((c, W, H) => {
      txt(c, "Шаврын тайлан (API RP 13B-1)", 24, 34, { f: F(34, 800) });
      const rows = [["Нягт ρ", st.rho != null ? `${st.rho.toFixed(3)} г/см³ (${(st.rho * 8.345).toFixed(2)} ppg)` : "—"], ["Даралтын градиент", st.rho != null ? `${(GR * st.rho).toFixed(2)} кПа/м` : "—"], ["Маршийн хугацаа", st.marsh != null ? (st.marsh > 120 ? "урсахгүй" : `${st.marsh.toFixed(1)} с/кварт`) : "—"],
        ["PV", a.PV != null ? `${a.PV.toFixed(1)} мПа·с` : "—"], ["YP", a.YP != null ? `${a.YP.toFixed(1)} Па (${a.YPlb.toFixed(1)} lb/100ft²)` : "—"], ["AV", a.AV != null ? `${a.AV.toFixed(1)} мПа·с` : "—"], ["n / K", a.n != null ? `${a.n.toFixed(3)} / ${a.K.toFixed(3)} Па·сⁿ` : "—"],
        ["τ₀ ≈ 2θ₃ − θ₆", a.tau0 != null ? `${a.tau0.toFixed(2)} Па` : "—"], ["Гель 10 с / 10 мин", st.gel.s != null ? `${st.gel.s.toFixed(0)} / ${st.gel.m != null ? st.gel.m.toFixed(0) : "—"} lb/100ft²` : "—"], ["YP/PV", a.ratio != null ? a.ratio.toFixed(2) : "—"]];
      rows.forEach(([k, v], i) => { const y = 92 + i * 46; c.fillStyle = i % 2 ? "#f8fafc" : "#eef2f7"; c.fillRect(20, y - 22, 520, 44); txt(c, k, 32, y, { f: F(24, 700), c: "#334155" }); txt(c, v, 530, y, { f: F(24, 800), a: "right" }); });
      const r = st.readings, pts = RPMS.filter((k) => r[k] != null).map((k) => [1.703 * k, 0.511 * r[k]]);
      const S = [{ pts, c: "#2563eb", dots: 8, line: false }];
      if (a.PV != null) { S.push({ pts: [[0, a.YP], [1022, a.YP + a.PV * 1.022]], c: "#e11d48", w: 2.5, dash: [10, 6] }); const pl = []; for (let g = 1; g <= 1022; g += 20) pl.push([g, a.K * g ** a.n]); S.push({ pts: pl, c: "#16a34a", w: 3 }); }
      gplot(c, 560, 60, 530, H - 66, S, { xr: [0, 1022], yr: [0, Math.max(10, ...pts.map((p) => p[1] * 1.15), a.PV != null ? (a.YP + a.PV * 1.022) * 1.1 : 0)], xl: "γ, с⁻¹", yl: "τ, Па", fs: 22 });
      txt(c, "Реограмм: • хэмжилт, - - Бингам, — зэрэгт хууль", 1090, 34, { f: F(20, 700), c: "#475569", a: "right" });
    });
  }
  function drawDial() {
    const c = ov.ctx, W = ov.W, H = ov.H, cx = W / 2, cy = H / 2, R = 96;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#fefce8"; c.beginPath(); c.arc(cx, cy, R + 8, 0, TAU); c.fill();
    c.save(); c.translate(cx, cy); c.rotate(-st.ptr / 360 * TAU);
    for (let v = 0; v < 360; v += 2) { const a = v / 360 * TAU, big = v % 10 === 0, l = big ? 16 : 8; c.strokeStyle = v > 300 ? "#dc2626" : "#111827"; c.lineWidth = big ? 2 : 1; c.beginPath(); c.moveTo(Math.sin(a) * R, -Math.cos(a) * R); c.lineTo(Math.sin(a) * (R - l), -Math.cos(a) * (R - l)); c.stroke();
      if (v % 20 === 0 && v <= 300) { c.save(); c.translate(Math.sin(a) * (R - 28), -Math.cos(a) * (R - 28)); c.rotate(a); txt(c, String(v), 0, 0, { f: F(12, 800), a: "center" }); c.restore(); } }
    c.restore();
    c.fillStyle = "#dc2626"; c.beginPath(); c.moveTo(cx, cy - R - 10); c.lineTo(cx - 7, cy - R - 24); c.lineTo(cx + 7, cy - R - 24); c.closePath(); c.fill();
    c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy - R - 10); c.lineTo(cx, cy - R + 18); c.stroke();
    c.fillStyle = "rgba(15,23,42,.85)"; rr(c, cx - 62, cy - 16, 124, 46, 8); c.fill();
    txt(c, `θ = ${st.ptr.toFixed(1)}°`, cx, cy - 2, { f: F(18, 800), c: "#fde047", a: "center" });
    txt(c, st.mot ? `${st.rpm} эрг/мин` : st.act?.k === "gel" ? "гель…" : "зогссон", cx, cy + 18, { f: F(12, 700), c: "#cbd5e1", a: "center" });
  }
  function upd() {
    M = mudModel(comp()); mudM.color.copy(X.col(mudCol())); mcup.setColor(mudCol(), 0.97); fcup.setColor(mudCol(), 0.97);
    th.visible = true; thl.scale.y = clamp(0.2 + +X.p.T / 100, 0.2, 1.1);
  }
  // гарын үйлдлүүд (дараалсан хөдөлгөөнт)
  function begin(k) { if (st.act) { X.note("Өмнөх хэмжилт дуусаагүй байна", true); return false; } st.act = { k, t: 0 }; return true; }
  function result() {
    const a = analyze(); if (a.PV == null) return;
    X.step(4);
    const notes = [];
    if (a.ratio != null) notes.push(a.ratio >= 0.75 ? "YP/PV ≥ 0.75 — цагираг зайг сайн цэвэрлэнэ (зэрэгт хуулийн n бага)" : "YP/PV бага — үртэс зөөх чадвар сул; полимер нэмэх эсвэл бентонитыг нэмэгдүүлэх");
    if (X.p.cont === "cement") notes.push("цементийн Ca²⁺ шаврыг флокуляцлав: YP, гель огцом өсөв → шингэрүүлэгч, бикарбонат/SAPP-ээр засна");
    if (X.p.cont === "salt") notes.push("давс бентонитын давхаргыг шахаж флокуляцлав — шүүлт өсөх магадлалтай, усанд урьдчилан чийгшүүлсэн бентонит хэрэглэнэ");
    if (st.gel.s != null && st.gel.m != null) notes.push(st.gel.m > 2.5 * st.gel.s ? "гель «дэвшилтэт» (10 мин ≫ 10 с) — насос асаахад даралтын цохилт" : "гель «тэгш» (хавтгай) — сайн");
    if (+X.p.barite > 0) notes.push("барит нягт, PV-ийг өсгөсөн ч YP-д бараг нөлөөлөхгүй");
    X.result(`PV = θ₆₀₀ − θ₃₀₀ = <b>${a.PV.toFixed(1)} мПа·с</b>, YP = θ₃₀₀ − PV = <b>${a.YPlb.toFixed(1)} lb/100ft²</b> (${a.YP.toFixed(2)} Па), AV = ${a.AV.toFixed(1)} мПа·с; зэрэгт хууль n = <b>${a.n.toFixed(3)}</b>, K = ${a.K.toFixed(3)} Па·сⁿ` +
      (a.tau0 != null ? `; Хершел–Балкли τ₀ ≈ 2θ₃ − θ₆ = ${a.tau0.toFixed(2)} Па` : "") + (st.rho != null ? `; ρ = ${st.rho.toFixed(3)} г/см³ (${(st.rho * 8.345).toFixed(2)} ppg)` : "") + (st.marsh != null ? `, Марш ${st.marsh > 120 ? "урсахгүй" : st.marsh.toFixed(1) + " с"}` : "") + ". " + notes.join("; ") + ".");
  }
  function recordDial() {
    if (!st.mot) { X.note("Эхлээд ханцуйг эргүүлж заалт тогтворжихыг хүлээнэ", true); return; }
    if (st.sp < 1.5) { X.note("Заалт тогтворжоогүй байна (≈10–20 с хүлээнэ)", true); return; }
    const th = Math.round(st.ptr * 2) / 2; st.readings[st.rpm] = th;
    X.row([st.rpm, th, +(1.703 * st.rpm).toFixed(1), +(0.511 * th).toFixed(2)]);
    if (Object.keys(st.readings).length >= 6) X.step(2);
    replot(); drawBoard(); result(); X.sync();
  }
  const I = {
    title: "Өрөмдлөгийн шингэн: нягт (шаврын жин), Маршийн юүлүүр, Fann 35 вискозиметрээр реологи",
    goal: "Бентонитын суурьтай шаврыг API RP 13B-1 стандартаар шинжилж <b>нягт</b> (шаврын жинлүүр), <b>нөхцөлт зуурамтгай чанар</b> (Маршийн юүлүүр), 6 хурдтай эргэлтэт вискозиметрийн заалтаас <b>PV, YP, AV, гельний бат бэх</b> болон зэрэгт хуулийн <b>n, K</b>-г тодорхойлж, барит/ус нэмэн шаардлагатай нягт, реологид тохируулах.",
    kit: ["Шаврын жинлүүр (mud balance, 0.72–2.88 г/см³)", "Маршийн юүлүүр 1500 мл + 946 мл хэмжих аяга, секундомер", "Fann 35A вискозиметр (R1-B1, 600/300/200/100/6/3 эрг/мин)", "Хамилтон Бич холигч", "Бентонит, барит (4.2 г/см³), полимер (PAC/XC), шингэрүүлэгч (лигносульфонат), ус", "Термометр", "pH цаас"],
    theory: "<p><b>Шаврын жинлүүр:</b> ρ-г шууд уншина; цэвэр усаар 1.00 г/см³ (8.33 ppg)-т тохируулна. Даралтын градиент = ρ·g (кПа/м = 9.81·ρ[г/см³]).</p>" +
      "<p><b>Маршийн юүлүүр:</b> 1500 мл шавраас 946 мл (1 кварт) урсах хугацаа; цэвэр ус 26 ± 0.5 с. Энэ нь нөхцөлт үзүүлэлт — реологийн загварт ашиглахгүй, өөрчлөлтийг хянахад тустай.</p>" +
      "<p><b>Fann 35 (R1-B1-F1):</b> шилжилтийн хурд γ = 1.703·RPM (с⁻¹), шүргэх хүчдэл τ = 0.511·θ (Па). <b>Бингамын загвар</b> τ = YP + PV·γ: PV = θ<sub>600</sub> − θ<sub>300</sub> (мПа·с), YP = θ<sub>300</sub> − PV (lb/100 ft²; ×0.4788 → Па), AV = θ<sub>600</sub>/2.</p>" +
      "<p><b>Зэрэгт хууль</b> τ = K·γ<sup>n</sup>: n = 3.32·lg(θ<sub>600</sub>/θ<sub>300</sub>), K = 0.511·θ<sub>300</sub>/511<sup>n</sup> (Па·сⁿ). <b>Хершел–Балкли</b> τ = τ<sub>0</sub> + K·γ<sup>n</sup>, τ<sub>0</sub> ≈ 2θ<sub>3</sub> − θ<sub>6</sub>. <b>Гель:</b> 10 с ба 10 мин тайван байлгаад 3 эрг/мин-д θ-ийн хамгийн их утга.</p>" +
      "<p><b>Нягт тохируулах:</b> барит нэмэх m = V·ρ<sub>b</sub>·(ρ<sub>2</sub> − ρ<sub>1</sub>)/(ρ<sub>b</sub> − ρ<sub>2</sub>); ус нэмж шингэрүүлэх V<sub>w</sub> = V·(ρ<sub>1</sub> − ρ<sub>2</sub>)/(ρ<sub>2</sub> − ρ<sub>w</sub>). Загварт: ρ = (1000 + Σm<sub>i</sub>)/(1 + Σm<sub>i</sub>/ρ<sub>i</sub>), ρ<sub>бент</sub> = 2600, ρ<sub>барит</sub> = 4200 кг/м³.</p>" +
      "<p>PV нь хатуу хэсгийн механик үрэлтийг, YP нь шаврын ширхэгийн цахилгаан-химийн таталцлыг илэрхийлнэ: барит PV-г өсгөнө, цемент/давсны флокуляц YP ба гелийг огцом өсгөнө, шингэрүүлэгч YP-г бууруулна. Цагираг зайн сайн цэвэрлэгээнд YP/PV их байх нь чухал.</p>",
    safety: "Барит, бентонитын тоосноос амьсгал хамгаалах маск; каустик сод, шингэрүүлэгчтэй ажиллахдаа нүдний шил, бээлий; вискозиметрийн эргэх ханцуйд гар, хувцас ойртуулахгүй; асгарсан шавар гулгамтгай.",
    steps: ["Шаврын жинлүүрийг усаар шалгаж (1.00 г/см³), шаврын нягтыг хэмжинэ", "Маршийн юүлүүрээр 946 мл урсах хугацааг хэмжинэ", "Вискозиметрт 600, 300, 200, 100, 6, 3 эрг/мин-ийн заалтыг уншина", "10 с, 10 мин тайван байлгаад гельний бат бэхийг хэмжинэ", "PV, YP, n, K-г тооцож урсгалын муруй байгуулна", "Барит / ус / полимер / шингэрүүлэгч нэмж зорилтот нягт, YP-д хүргэнэ"],
    params: [
      { k: "bent", n: "Бентонит", u: "кг/м³", min: 20, max: 80, step: 1, v: 50 },
      { k: "barite", n: "Барит", u: "кг/м³", min: 0, max: 900, step: 10, v: 150 },
      { k: "poly", n: "Полимер (PAC/XC)", u: "кг/м³", min: 0, max: 4, step: 0.1, v: 0.5 },
      { k: "thin", n: "Шингэрүүлэгч (лигносульфонат)", u: "кг/м³", min: 0, max: 6, step: 0.1, v: 0 },
      { k: "cont", n: "Бохирдол", opts: Object.entries(CONT).map(([k, v]) => [k, v.n]), v: "none" },
      { k: "T", n: "Температур", u: "°C", min: 10, max: 80, step: 1, v: 25 },
      { k: "rpm", n: "Вискозиметрийн хурд", opts: RPMS.map((r) => [r, r + " эрг/мин"]), v: 600 },
    ],
    actions: [{ k: "weigh", n: "Жинлэх (жинлүүр)", icon: "check", pri: true }, { k: "marsh", n: "Марш: юүлүүр", icon: "timer" }, { k: "spin", n: "Ханцуй: эргүүлэх", icon: "play" }, { k: "rec", n: "Заалт бүртгэх", icon: "rec" },
      { k: "gel10s", n: "Гель 10 с", icon: "pause" }, { k: "gel10m", n: "Гель 10 мин", icon: "pause" }, { k: "bar", n: "+10 кг/м³ барит", icon: "plus" }, { k: "water", n: "+5 % ус", icon: "drop" }],
    chart: { x: "Шилжилтийн хурд γ, с⁻¹", y: "Шүргэх хүчдэл τ, Па", type: "both", xr: [0, 1022], series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Бингам", c: "#e11d48" }, { n: "Зэрэгт хууль", c: "#16a34a" }, { n: "Ус (Ньютон)", c: "#94a3b8" }] },
    cols: ["эрг/мин", "θ", "γ, с⁻¹", "τ, Па"],
    view: { pos: [0.4, 5.6, 12.8], target: [0.2, 1.9, -0.3] },
    reset() {
      Object.assign(st, { mot: false, rpm: num(X.p.rpm, 600), sp: 0, ptr: 0, act: null, readings: {}, gel: { s: null, m: null }, rho: null, marsh: null, cal: false, riderX: -0.6, tilt: 0, adj: 0 });
      NS.reseed(7711); upd(); X.act("spin", { n: "Ханцуй: эргүүлэх", on: false });
      mcup.setLevel(0); fmud.scale.setScalar(1e-3); stream.visible = false; setS(sw.scr, "0.0 с");
      X.plotClear(); replot(); X.result(null); X.step(0); drawBoard(); drawDial();
    },
    onParam(k, v) {
      upd();
      if (k === "rpm") { st.rpm = num(v, 600); st.sp = 0; sknob.position.x = 0.5 - RPMS.indexOf(st.rpm) * 0.04; }
      else { // найрлага өөрчлөгдсөн: хуучин заалт хүчингүй
        if (Object.keys(st.readings).length || st.rho != null) { st.readings = {}; st.gel = { s: null, m: null }; st.rho = null; st.marsh = null; X.note("Найрлага өөрчлөгдлөө — шинэ шаврыг дахин хэмжинэ"); replot(); drawBoard(); }
        st.adj++; if (st.adj > 0 && X.rows.length) X.step(5);
      }
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "weigh") { if (begin("weigh")) { st.act.cal = !st.cal; } }
      else if (k === "marsh") { if (begin("marsh")) { st.act.tt = M.marsh * Math.exp(NS.g(0.004)) + NS.g(0.3); mcup.setLevel(0); } }
      else if (k === "spin") { if (st.act?.k === "gel") { X.note("Гелийн хэмжилт явагдаж байна", true); return; } st.mot = !st.mot; st.sp = 0; X.act("spin", { n: st.mot ? "Ханцуй: зогсоох" : "Ханцуй: эргүүлэх", on: st.mot }); }
      else if (k === "rec") recordDial();
      else if (k === "gel10s" || k === "gel10m") { if (begin("gel")) { st.mot = false; X.act("spin", { n: "Ханцуй: эргүүлэх", on: false }); st.act.which = k === "gel10s" ? "s" : "m"; st.act.rest = k === "gel10s" ? 1.2 : 3.5; st.act.peak = 0; X.note(k === "gel10s" ? "600 эрг/мин-д 10 с хутгаад зогсоов — 10 с тайван…" : "10 мин тайван байлгаж байна (хурдасгав)…"); } }
      else if (k === "bar") { X.setParam("barite", clamp(+X.p.barite + 10, 0, 900)); I.onParam("barite"); X.note("10 кг/м³ барит нэмж холигчоор холилоо"); }
      else if (k === "water") { const f = 1 / 1.05; ["bent", "barite", "poly", "thin"].forEach((q) => X.setParam(q, +(+X.p[q] * f).toFixed(q === "poly" || q === "thin" ? 1 : 0))); I.onParam("bent"); X.note("5 % ус нэмж шингэрүүлэв (бүх хатуу хэсэг ÷1.05)"); }
    },
    tick(dt) {
      const a = st.act;
      // вискозиметр
      const target = st.mot ? M.theta(st.rpm) * (1 + NS.g(0.004)) + NS.g(0.15) : 0;
      if (a?.k !== "gel") { const tau = st.rpm <= 6 ? 1.6 : 0.6; st.ptr = lerp(st.ptr, st.mot ? Math.min(target, 360) : 0, clamp(dt / tau, 0, 1)) + (st.mot ? Math.sin(st.sleeveA * 3) * 0.08 : 0); }
      if (st.mot) { st.sp += dt; st.sleeveA += dt * Math.min(st.rpm, 120) / 60 * TAU; }
      sleeve.rotation.y = st.sleeveA;
      if (a) {
        a.t += dt;
        if (a.k === "weigh") {
          const rhoT = (a.cal ? 1.0 : M.rho / 1000), xT = riderAt(rhoT), u = ease(clamp(a.t / 2.2, 0, 1));
          if (a.t < 0.05) a.x0 = st.riderX;
          st.riderX = lerp(a.x0 ?? st.riderX, xT, u);
          if (a.t > 2.8) {
            if (a.cal) { st.cal = true; X.note("Цэвэр ус: 1.00 г/см³ — жинлүүр зөв тохируулагдсан ✓. Одоо шавраар дүүргэнэ."); st.act = { k: "weigh", t: 0, cal: false, x0: st.riderX }; mcup.setLevel(0); }
            else { st.rho = M.rho / 1000 + NS.g(0.005); X.note(`Нягт ρ = ${st.rho.toFixed(3)} г/см³ = ${(st.rho * 8.345).toFixed(2)} ppg`); X.step(0); st.act = null; drawBoard(); result(); X.sync(); }
          }
        } else if (a.k === "marsh") {
          const sp = 5, tt = a.tt, ts = a.t * sp; // хурдасгасан 5×
          if (tt > 120) { fmud.scale.setScalar(0.95); stream.visible = a.t < 0.6; setS(sw.scr, (ts).toFixed(1) + " с"); if (ts > 120) { st.marsh = 999; X.note("Шавар юүлүүрээс урсахгүй (> 120 с) — хэт өтгөн/гель их", true); st.act = null; X.step(1); drawBoard(); } }
          else {
            const f = clamp(ts / tt, 0, 1); mcup.setLevel(f * 0.62); fmud.scale.setScalar(Math.max(1e-3, Math.cbrt(1 - 0.63 * f)) * 0.95);
            stream.visible = f < 1; stream.scale.y = 2.71 - (mcup.y + 0.02); setS(sw.scr, Math.min(ts, tt).toFixed(1) + " с");
            if (f >= 1 && a.t * sp > tt + 1) { st.marsh = tt; X.note(`Маршийн хугацаа: ${tt.toFixed(1)} с/кварт (ус = 26 с)`); X.step(1); st.act = null; drawBoard(); result(); X.sync(); }
          }
        } else if (a.k === "gel") {
          if (a.t < a.rest) { st.ptr = lerp(st.ptr, 0, clamp(dt * 4, 0, 1)); }
          else { // 3 эрг/мин: пүрш татагдаж гель эвдрэхэд оргил
            const gel = a.which === "s" ? M.g10s : M.g10m, u = a.t - a.rest, peak = gel * (1 + NS.g(0.01)), th3 = M.theta(3);
            const v = u < 1.6 ? peak * ease(u / 1.6) : lerp(peak, th3, clamp((u - 1.6) / 0.8, 0, 1));
            st.ptr = v; a.peak = Math.max(a.peak, v); st.sleeveA += dt * 0.3;
            if (u > 2.6) { const g = Math.round(a.peak); st.gel[a.which] = g; X.row([a.which === "s" ? "3 (гель 10 с)" : "3 (гель 10 мин)", g, 5.1, +(0.511 * g).toFixed(2)]); X.note(`Гель ${a.which === "s" ? "10 с" : "10 мин"} = ${g} lb/100ft² (${(0.511 * g).toFixed(1)} Па)`); if (st.gel.s != null && st.gel.m != null) X.step(3); st.act = null; drawBoard(); result(); X.sync(); }
          }
        }
      }
      rider.position.x = st.riderX;
      // жинлүүрийн хазайлт ба бөмбөлөг: гулсагч ↔ шаврын нягт
      const rhoNow = (a?.k === "weigh" && a.cal) ? 1.0 : M.rho / 1000, err = (st.riderX - riderAt(rhoNow)) * 0.08;
      st.tilt = lerp(st.tilt, clamp(-err, -0.06, 0.06), clamp(dt * 3, 0, 1)); beam.rotation.z = st.tilt; bub.position.x = -1.0 + clamp(-st.tilt * 3, -0.17, 0.17);
      setL(lblF, st.mot ? `${st.rpm} эрг/мин · θ ${st.ptr.toFixed(1)}` : a?.k === "gel" ? `гель… θ ${st.ptr.toFixed(1)}` : "");
      drawDial();
    },
    read() {
      const a = analyze();
      return [RD("Нягт", st.rho != null ? `${st.rho.toFixed(3)} г/см³ · ${(st.rho * 8.345).toFixed(2)} ppg` : "—"), RD("Градиент", st.rho != null ? GR * st.rho : null, "кПа/м", 2), RD("Марш", st.marsh != null ? (st.marsh > 120 ? "урсахгүй" : st.marsh.toFixed(1)) : "—", "с"),
        RD("Шкал θ", st.ptr, "°", 1), RD("PV", a.PV, "мПа·с", 1), RD("YP", a.YP != null ? `${a.YP.toFixed(2)} Па · ${a.YPlb.toFixed(1)} lb/100ft²` : "—"), RD("AV", a.AV, "мПа·с", 1), RD("n / K", a.n != null ? `${a.n.toFixed(3)} / ${a.K.toFixed(3)}` : "—", a.n != null ? "Па·сⁿ" : ""),
        RD("Гель 10с/10мин", st.gel.s != null ? `${st.gel.s} / ${st.gel.m ?? "—"}` : "—", "lb/100ft²"), RD("YP/PV", a.ratio, "", 2)];
    },
    busy: () => !!st.act || st.mot,
    snap: () => ({ readings: st.readings, gel: st.gel, rho: st.rho, marsh: st.marsh }),
    load(s) { if (!s) return; st.readings = s.readings || {}; st.gel = s.gel || { s: null, m: null }; st.rho = s.rho ?? null; st.marsh = s.marsh ?? null; replot(); drawBoard(); },
  };
  return I;
};

/* ======================= filt — API шүүлтийн алдагдал, шаврын хальс, элс, pH ======================= */
const muW = (T) => 2.414e-5 * 10 ** (247.8 / (T + 273.15 - 140)); // усны зуурамтгай (Фогель), Па·с
const FT = [1, 2, 5, 7.5, 10, 15, 20, 25, 30]; // API бүртгэлийн хугацаа, мин
function filtModel(p) {
  const hp = p.test === "hpht", T = hp ? p.T : 25, dp = hp ? 3450e3 : 690e3, A = hp ? 22.6e-4 : 45.8e-4;
  const pacEff = p.pac * (hp ? 1 - 0.55 * clamp((T - 120) / 40, 0, 1) : 1); // PAC 120 °C-аас дээш задарна
  const k = 1.4 * (50 / p.bent) ** 1.3 * Math.exp(-0.75 * pacEff) * (1 + 0.15 * p.sand) * (dp / 690e3) ** -0.7; // µD (шахагдах хальс)
  const fsm = p.bent / 2600 + 0.009 * p.sand, fsc = 0.09 + 0.006 * p.sand, r = Math.max(0.8, fsc / fsm - 1);
  const mu = muW(T) * (1 + 0.05 * pacEff);
  const c1 = A * Math.sqrt(2 * k * 9.869e-19 * dp * r / mu) * 1e6 * Math.sqrt(60); // мл/√мин
  const Vsp = (0.4 + 0.35 * p.sand + 1.6 * Math.exp(-p.bent / 25)) * (1 - 0.08 * pacEff) * (A / 45.8e-4) * (hp ? 1.6 : 1);
  const V = (t) => t <= 0 ? 0 : Vsp * (1 - Math.exp(-t / 0.15)) + c1 * Math.sqrt(t);
  const hc = (t) => t <= 0 ? 0 : c1 * Math.sqrt(t) * 1e-6 / (A * r) * 1e3; // мм
  return { hp, T, dp, A, k, r, mu, c1, Vsp, V, hc, fac: hp ? 2 : 1, pacEff, ph: 9.3 + 0.006 * p.bent + 0.04 * p.pac - 0.03 * p.sand };
}
DR.filt = (X) => {
  const NS = noiser(5150);
  const P = () => ({ bent: +X.p.bent, pac: +X.p.pac, sand: +X.p.sand, test: X.p.test, T: +X.p.T });
  const mudC = () => mix("#a0855f", "#6f5a40", (+X.p.bent - 20) / 60), steel = "#c9ced6";
  const mudM = own(X, "#8f7553", { r: 0.35 });
  /* ---- 3D: API шүүр пресс ---- */
  const PX = -2.4, PZ = 0.1, press = new T.Group(); X.add(press, PX, 0, PZ);
  press.add(X.rbox(2.3, 0.16, 1.7, 0.05, "#334155", { r: 0.5 }));
  [-0.85, 0.85].forEach((x) => { const p = X.cyl(0.06, 0.06, 5.3, steel, { m: 0.85, r: 0.25 }); p.position.set(x, 0.15, -0.35); press.add(p); });
  const yoke = X.rbox(1.95, 0.3, 0.36, 0.05, "#475569", { m: 0.5 }); yoke.position.set(0, 5.05, -0.35); press.add(yoke);
  const shelf = X.box(1.95, 0.1, 0.9, "#475569", { m: 0.5 }); shelf.position.set(0, 2.2, -0.1); press.add(shelf);
  const cell = new T.Group(); cell.position.set(0, 2.3, 0); press.add(cell);
  const cBot = X.cyl(0.56, 0.56, 0.25, steel, { m: 0.9, r: 0.22, seg: 36 }); cell.add(cBot);
  const cBody = X.cyl(0.46, 0.46, 1.7, steel, { m: 0.9, r: 0.18, seg: 36 }); cBody.position.y = 0.25; cell.add(cBody);
  const cTop = X.cyl(0.56, 0.56, 0.2, steel, { m: 0.9, r: 0.22, seg: 36 }); cTop.position.y = 1.95; cell.add(cTop);
  const inlet = X.cyl(0.05, 0.05, 0.3, "#94a3b8", { m: 0.8 }); inlet.position.set(0.25, 2.15, 0); cell.add(inlet);
  X.tag(cBody, "API LPLT шүүлтийн эс (зэвэрдэггүй ган): Ø76.2 мм, шүүх талбай 45.8 см², доор Whatman №50 цаас ба шигшүүр");
  const screw = new T.Group(); screw.position.set(0, 4.45, 0); press.add(screw);
  screw.add(X.cyl(0.05, 0.05, 1.2, "#9ca3af", { m: 0.85, r: 0.25 }));
  const th = X.cyl(0.04, 0.04, 1.0, "#1f2937", { m: 0.5 }); th.rotation.z = Math.PI / 2; th.position.y = 1.15; screw.add(th);
  [-0.5, 0.5].forEach((x) => { const b = X.sphere(0.07, "#111827"); b.position.set(x, 1.15, 0); screw.add(b); });
  X.tag(screw.children[0], "T-эрэг: эсийн тагийг хүрээнд шахаж битүүмжилнэ");
  const outT = X.cyl(0.03, 0.03, 0.3, "#94a3b8", { m: 0.8 }); outT.position.set(0, 1.95, 0); press.add(outT);
  // хэмжих цилиндр 25 мл
  const cyl = X.vessel("cyl", { r: 0.2, h: 1.75, color: "#efe7c4", level: 0, op: 0.55, marks: 25, every: 5 }); X.add(cyl.g, PX, 0, PZ); X.tag(cyl.g, "Хэмжих цилиндр 25 мл — шүүгдсийн эзлэхүүн (±0.1 мл)");
  // даралтын тохируулагч, CO₂ хайрцаг, манометр
  const reg = new T.Group(); X.add(reg, PX + 1.65, 0, PZ - 0.95);
  reg.add(X.rbox(0.36, 2.9, 0.36, 0.05, "#64748b", { m: 0.45 }));
  const rb = X.cyl(0.2, 0.2, 0.4, "#b91c1c", { m: 0.4 }); rb.rotation.x = Math.PI / 2; rb.position.set(0, 3.2, 0.1); reg.add(rb);
  const pg = gauge(X, { r: 0.42, max: 4000, major: 500, minor: 100, unit: "кПа", title: "даралт", red: [3500, 4000], fsz: 28, fmt: (v) => String(v / 1000) });
  pg.g.position.set(0, 3.95, 0.12); reg.add(pg.g); X.tag(pg.g, "Тохируулагчийн манометр: LPLT 690 кПа (100 psi), HPHT 3450 кПа (500 psi) (×1000 кПа)");
  const co2 = X.cyl(0.11, 0.11, 0.75, "#d4a017", { m: 0.75, r: 0.3 }); co2.rotation.z = Math.PI / 2; co2.position.set(0.55, 3.2, 0.1); reg.add(co2); X.tag(co2, "CO₂ хийн хайрцаг (картридж) — даралтын эх үүсвэр");
  const knob = X.cyl(0.13, 0.13, 0.12, "#111827"); knob.rotation.x = Math.PI / 2; knob.position.set(0, 3.2, 0.35); reg.add(knob);
  X.add(X.tube([[PX + 1.65, 3.4, PZ - 0.8], [PX + 1.0, 4.9, PZ - 0.3], [PX + 0.25, 4.6, PZ]], 0.03, "#111827", { seg: 20 }), 0, 0, 0);
  shadow(press); shadow(reg);
  // HPHT: халаах хүрэм, N₂ баллон
  const jm = new T.MeshStandardMaterial({ color: X.col("#3f3f46"), emissive: X.col("#ff4a1c"), emissiveIntensity: 0, roughness: 0.6, metalness: 0.3 });
  const jacket = new T.Group(); jacket.position.set(0, 2.25, 0); press.add(jacket);
  const jk = new T.Mesh(new T.CylinderGeometry(0.66, 0.66, 1.9, 36, 1, true), jm); jk.geometry.translate(0, 0.95, 0); jacket.add(jk);
  for (let i = 0; i < 5; i++) { const ring = new T.Mesh(new T.TorusGeometry(0.67, 0.02, 6, 40), X.mat("#52525b", { m: 0.7 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2 + i * 0.38; jacket.add(ring); }
  const tc = X.cyl(0.02, 0.02, 0.9, "#e5e7eb", { m: 0.8 }); tc.position.set(-0.3, 1.9, 0.2); jacket.add(tc);
  X.tag(jk, "HPHT халаах хүрэм (≤ 150 °C) ба термопар — эс 3450 кПа, шүүх талбай 22.6 см² (үр дүнг ×2)");
  const n2 = new T.Group(); X.add(n2, PX - 1.7, 0, PZ - 1.4);
  n2.add(X.cyl(0.36, 0.36, 4.2, "#1f2937", { m: 0.4, r: 0.4 })); const n2c = X.sphere(0.36, "#1f2937", { seg: 20 }); n2c.position.y = 4.2; n2.add(n2c);
  const n2v = X.cyl(0.08, 0.08, 0.35, "#d4d4d8", { m: 0.8 }); n2v.position.y = 4.45; n2.add(n2v); X.tag(n2.children[0], "Азотын баллон (HPHT) — гинжээр бэхэлсэн байх");
  // хальс харуулах таваг, штангенциркуль
  const CX = 0.1, cakeG = new T.Group(); X.add(cakeG, CX, 0, 0.6);
  cakeG.add(X.cyl(0.6, 0.62, 0.06, own(X, "#e2e8f0", { op: 0.55, r: 0.1 })));
  const paper = X.cyl(0.42, 0.42, 0.012, "#f8fafc", { r: 0.9 }); paper.position.y = 0.06; cakeG.add(paper);
  const cake = X.cyl(0.4, 0.4, 1, mudM, { seg: 36 }); cake.position.y = 0.072; cake.scale.y = 0.001; cakeG.add(cake); X.tag(cake, "Шаврын хальс (filter cake) — зузааныг ×10 томруулж харуулав");
  const cal = new T.Group(); X.add(cal, CX + 0.95, 0, 0.6, -0.3);
  const calBar = X.box(0.06, 1.6, 0.03, "#cbd5e1", { m: 0.9, r: 0.2 }); cal.add(calBar);
  const jawF = X.box(0.32, 0.05, 0.03, "#cbd5e1", { m: 0.9, r: 0.2 }); jawF.position.set(-0.18, 0.0, 0); cal.add(jawF);
  const jawM = X.box(0.32, 0.05, 0.035, "#94a3b8", { m: 0.9, r: 0.2 }); jawM.position.set(-0.18, 0.3, 0.01); cal.add(jawM);
  X.tag(calBar, "Штангенциркуль (0.02 мм) — хальсны зузааныг хэмжинэ");
  // элсний агууламжийн иж бүрдэл
  const sandT = X.vessel("tube", { r: 0.13, h: 1.7, color: "#c2a46b", level: 0, op: 0.95, marks: 10 }); X.add(sandT.g, 2.1, 0.2, -0.4);
  X.add(X.box(0.6, 0.2, 0.6, "#475569"), 2.1, 0, -0.4); X.tag(sandT.g, "Элсний агууламжийн шилэн хэмжүүр (0–20 %, конус ёроолтой)");
  const [mcv, mc] = canvas(128, 128); mc.fillStyle = "#94a3b8"; mc.fillRect(0, 0, 128, 128); mc.strokeStyle = "#334155"; mc.lineWidth = 1; for (let i = 0; i < 128; i += 4) { mc.beginPath(); mc.moveTo(i, 0); mc.lineTo(i, 128); mc.moveTo(0, i); mc.lineTo(128, i); mc.stroke(); }
  const sieve = X.cyl(0.36, 0.36, 0.3, "#a16207", { m: 0.5, r: 0.4 }); X.add(sieve, 2.95, 0, -0.4);
  const mesh = new T.Mesh(new T.CircleGeometry(0.34, 32), own(X, "#ffffff", { map: ctex(mcv), m: 0.4 })); mesh.rotation.x = -Math.PI / 2; X.add(mesh, 2.95, 0.31, -0.4);
  const sandDot = X.cyl(0.2, 0.25, 0.04, "#c2a46b", { r: 0.95 }); X.add(sandDot, 2.95, 0.31, -0.4); sandDot.visible = false;
  X.tag(sieve, "200 меш (74 мкм) шигшүүр — элс, үртсийг ялгана");
  // pH метр, шаврын аяга, секундомер
  const phm = X.device({ w: 1.1, h: 0.55, d: 0.8, color: "#e2e8f0", screen: { w: 0.8, h: 0.24, y: 0.36, px: 220 }, label: "pH" }); X.add(phm.g, 3.6, 0, 0.9, -0.35); X.tag(phm.g, "pH метр (шүүгдэс, 25 °C)");
  const cup = X.vessel("beaker", { r: 0.42, h: 0.9, color: "#8f7553", level: 0.75, op: 0.97, marks: 5 }); X.add(cup.g, -0.8, 0, -0.9); X.tag(cup.g, "Туршилтын шавар (500 мл)");
  const sw = X.device({ w: 0.7, h: 0.18, d: 0.5, color: "#111827", screen: { w: 0.58, h: 0.13, y: 0.1, px: 200, bg: "#0b1a12" } }); X.add(sw.g, -0.5, 0, 1.4, -0.2); sw.scr.mesh.rotation.x = -0.4; X.tag(sw.g, "Секундомер");
  // дуслууд (дахин ашиглах санд)
  const dGeo = new T.SphereGeometry(0.035, 8, 6), dMat = X.mat("#efe7c4", { r: 0.1 }), drops = [];
  for (let i = 0; i < 8; i++) { const d = new T.Mesh(dGeo, dMat); d.scale.y = 1.4; d.visible = false; X.add(d, PX, 0, PZ); drops.push({ m: d, v: 0, on: false }); }
  X.label("API шүүр пресс", [PX, 6.2, PZ]); X.label("Хальс", [CX, 0.9, 0.6]); X.label("Элс / pH", [2.8, 2.3, -0.2]);
  const lblV = X.label("", [PX + 0.5, 1.2, PZ + 0.3], { cls: "big" });
  const ov = X.overlay({ title: "Шүүлтийн эс ба хальс", w: 260, h: 300 }), ovG = gate(12);

  /* ---- төлөв ---- */
  const st = { run: false, tm: 0, coll: 0, M: filtModel(P()), done: false, open: 0, opened: false, hcM: null, sand: null, ph: null, act: null, ref: null, tests: 0, dAcc: 0, dT: 0, live: [] };
  const fitR = () => { const pts = X.rows.filter((r) => typeof r[1] === "number").map((r) => [r[1], r[2]]); return pts.length >= 2 ? X.linfit(pts) : null; };
  function derived() {
    const f = fitR(), M = st.M, o = { f };
    if (f) { o.sp = Math.max(0, f.b); o.v30 = (f.a * Math.sqrt(30) + f.b) * M.fac; }
    const r75 = X.rows.find((r) => r[0] === 7.5), r30 = X.rows.find((r) => r[0] === 30);
    if (r30) o.api = r30[2] * M.fac; else if (r75 && o.sp != null) o.api = (2 * r75[2] - o.sp) * M.fac;
    if (f && st.hcM != null) { const q = f.a / (2 * Math.sqrt(Math.max(st.tm, 1))) * 1e-6 / 60; o.k = q * M.mu * st.hcM * 1e-3 / (M.A * M.dp) / 9.869e-19; }
    return o;
  }
  function chartRefresh() {
    X.plotSet(0, X.rows.filter((r) => typeof r[1] === "number").map((r) => [r[1], r[2]]));
    X.plotSet(1, st.live);
    X.plotSet(2, st.ref || []);
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, M = st.M; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    if (!st.opened) {
      const x0 = 50, y0 = 30, w = 120, h = 170, hc = M.hc(st.tm), cpx = clamp(hc * 10, 0, 40);
      c.fillStyle = "#475569"; c.fillRect(x0 - 8, y0 - 8, w + 16, h + 16); c.fillStyle = "#1e293b"; c.fillRect(x0, y0, w, h);
      c.fillStyle = mudC(); c.fillRect(x0, y0 + 20, w, h - 26 - cpx);
      c.fillStyle = mix(mudC(), "#3b2f22", 0.45); c.fillRect(x0, y0 + h - 6 - cpx, w, cpx);
      c.fillStyle = "#f8fafc"; c.fillRect(x0, y0 + h - 6, w, 4);
      for (let i = 0; i < 14; i++) { c.fillStyle = "#94a3b8"; c.fillRect(x0 + i * 9, y0 + h - 2, 5, 2); }
      txt(c, st.run ? `Δp = ${M.dp / 1000} кПа` : "даралтгүй", x0 + w / 2, y0 + 10, { f: F(11, 800), c: st.run ? "#fca5a5" : "#94a3b8", a: "center" });
      txt(c, `хальс ${nf(hc, 2)} мм (×10)`, x0 + w + 12, y0 + h - 10 - cpx / 2, { f: F(10, 700), c: "#fde68a" });
      txt(c, "шавар", x0 + w + 12, y0 + 60, { f: F(10, 700), c: "#d6d3d1" });
      c.fillStyle = "#efe7c4"; if (st.run) for (let i = 0; i < 3; i++) { const yy = y0 + h + 14 + ((st.tm * 40 + i * 12) % 34); c.beginPath(); c.arc(x0 + w / 2, yy, 2.5, 0, TAU); c.fill(); }
      txt(c, `t = ${nf(st.tm, 2)} мин  ·  √t = ${nf(Math.sqrt(st.tm), 2)}`, W / 2, H - 46, { f: F(12, 800), c: "#e2e8f0", a: "center" });
      txt(c, `V = ${nf(st.coll, 1)} мл${M.hp ? ` (×2 = ${nf(st.coll * 2, 1)})` : ""}`, W / 2, H - 26, { f: F(13, 800), c: "#fde047", a: "center" });
      txt(c, M.hp ? `HPHT · ${M.T} °C · 22.6 см²` : "API LPLT · 25 °C · 45.8 см²", W / 2, H - 9, { f: F(10, 700), c: "#94a3b8", a: "center" });
    } else {
      const hc = st.hcM ?? 0; txt(c, "Штангенциркулийн уншилт", W / 2, 16, { f: F(12, 800), c: "#e2e8f0", a: "center" });
      c.fillStyle = "#cbd5e1"; c.fillRect(20, 70, W - 40, 26); c.fillStyle = "#0f172a";
      for (let i = 0; i <= 50; i++) { const x = 26 + i * (W - 52) / 50; c.fillRect(x, 70, 1, i % 10 === 0 ? 14 : i % 5 === 0 ? 10 : 6); if (i % 10 === 0) txt(c, String(i / 10), x, 92, { f: F(10, 700), a: "center" }); }
      const vx = 26 + clamp(hc / 5, 0, 1) * (W - 52); c.fillStyle = "#64748b"; c.fillRect(vx - 2, 96, W - 40 - (vx - 20) + 2, 22);
      c.fillStyle = "#fde047"; c.fillRect(vx - 1, 60, 2, 60);
      txt(c, `h = ${nf(hc, 2)} мм = ${nf(hc / 0.79375, 1)}/32″`, W / 2, 140, { f: F(16, 800), c: "#fde047", a: "center" });
      const q = hc < 1 ? ["нимгэн, нягт — сайн", "#86efac"] : hc < 2.4 ? ["дунд зэрэг", "#fde68a"] : ["зузаан, сул — наалдах эрсдэл", "#fca5a5"];
      txt(c, `Чанар: ${q[0]}`, W / 2, 166, { f: F(12, 800), c: q[1], a: "center" });
      c.fillStyle = mudC(); c.fillRect(W / 2 - 80, 190, 160, clamp(hc * 8, 2, 40)); c.fillStyle = "#f8fafc"; c.fillRect(W / 2 - 84, 190 + clamp(hc * 8, 2, 40), 168, 4);
      txt(c, "хальсны огтлол (×8)", W / 2, 250, { f: F(10, 700), c: "#94a3b8", a: "center" });
    }
  }
  function startTest() {
    if (st.run) return;
    if (st.opened || st.done) { X.note("Эсийг цэвэрлэж шинэ цаас тавиад шинэ туршилт эхлүүлнэ"); newTest(); }
    st.M = filtModel(P()); st.run = true; st.tm = 0; st.coll = 0; st.live = [[0, 0]]; st.dAcc = 0;
    if (st.M.hp && +X.p.T < 120) X.note("HPHT стандарт нөхцөл: 120–150 °C (одоо " + X.p.T + " °C)");
    if (!st.M.hp && +X.p.T !== 25) X.note("LPLT туршилтыг өрөөний (≈25 °C) температурт хийнэ — T тооцоонд ороогүй");
    X.act("press", { n: "Даралт өгсөн…", on: true }); X.step(0); X.step(1); X.note(`${st.M.dp / 1000} кПа даралт өглөө — секундомер асав`);
  }
  function newTest() {
    if (X.rows.some((r) => typeof r[1] === "number")) st.ref = X.rows.filter((r) => typeof r[1] === "number").map((r) => [r[1], +(r[2] * st.M.fac).toFixed(2)]);
    if (st.ref) X.chartCfg({ series: [{ n: "Хэмжилт V (одоо)", c: "#2563eb" }, { n: "Шүүгдэс (тасралтгүй)", c: "#93c5fd" }, { n: "Өмнөх туршилт (API экв.)", c: "#e11d48" }] });
    X.clearRows(); st.run = false; st.done = false; st.opened = false; st.open = 0; st.hcM = null; st.tm = 0; st.coll = 0; st.live = []; cake.scale.y = 0.001; cyl.setLevel(0);
    X.result(null); chartRefresh(); st.tests++;
  }
  function record() {
    if (!st.run && !st.done) { X.note("Эхлээд даралт өгч туршилтыг эхлүүлнэ", true); return; }
    const tr = Math.round(st.tm * 100) / 100, near = FT.reduce((a, b) => Math.abs(b - st.tm) < Math.abs(a - st.tm) ? b : a), tt = Math.abs(near - st.tm) < 0.25 ? near : tr;
    if (X.rows.some((r) => r[0] === tt)) { X.note(`${tt} мин-ийн уншилт бүртгэгдсэн байна`, true); return; }
    const v = Math.max(0, Math.round((st.M.V(tt) + NS.g(0.1)) * 10) / 10);
    X.row([tt, +Math.sqrt(tt).toFixed(3), v]); chartRefresh();
    if (X.rows.length >= 5) X.step(2);
    X.note(`t = ${tt} мин: V = ${v} мл`);
  }
  function openCell() {
    if (st.run) { st.run = false; st.done = true; X.note("Туршилтыг зогсоож даралтыг суллав"); }
    if (!st.done) { X.note("Туршилт хийгдээгүй байна", true); return; }
    if (st.opened || st.act) return;
    st.act = { k: "open", t: 0 }; X.act("press", { n: "Даралт өгч эхлүүлэх", on: false });
  }
  function conclude() {
    const d = derived(), M = st.M; if (st.hcM == null || !d.f) return;
    if (X.rows.length >= 3) X.step(4);
    if (st.tests > 0 && +X.p.pac > 0 && st.ref) X.step(6);
    const api = d.api ?? d.v30, F = 3.5e6 * 2 * Math.sqrt(0.165 * st.hcM * 1e-3) * 10 * 0.2 / 1000;
    X.result(`V–√t шулуун: налалт <b>${nf(d.f.a, 2)} мл/√мин</b>, огтлолцол (цацралт) V<sub>sp</sub> = <b>${nf(d.sp, 2)} мл</b>. ` +
      `${M.hp ? "HPHT" : "API"} шүүлтийн алдагдал = <b>${nf(api, 1)} мл/30 мин</b>${M.hp ? " (22.6 см² эсийн эзлэхүүн ×2)" : ""}; V<sub>30</sub> ≈ 2·V<sub>7.5</sub> − V<sub>sp</sub> хялбаршуулсан тооцоо 7.5 мин-д бүртгэсэн бол хэрэглэгдэнэ. ` +
      `Хальс <b>${nf(st.hcM, 2)} мм</b> (${nf(st.hcM / 0.79375, 1)}/32″)` + (d.k != null ? `, Дарсигаар хальсны нэвчилт k = q·μ·h/(A·Δp) ≈ <b>${nf(d.k, 2)} мкД</b>` : "") + `. ` +
      `√t хуулиар туршилтын хугацааг 2 дахин уртасгахад шүүлт ердөө √2 = 1.41 дахин (+41 %) өснө. Дифференциал наалдалтын хүч (УБТ Ø165 мм, 10 м шүргэлт, Δp = 3.5 МПа, f = 0.2): F = Δp·A·f ≈ <b>${nf(F, 0)} кН</b> — хальс зузаан байх тусам шүргэлтийн талбай өснө. ` +
      (api > 12 ? "Шүүлт их — PAC/CMC, цардуул нэмж нимгэн, нэвчилт багатай хальс гаргана." : "Нимгэн, бат хальс — зорилт бол тэг шүүлт биш, бага нэвчилттэй хальс."));
  }
  function upd3() {
    const hp = X.p.test === "hpht"; jacket.visible = hp; n2.visible = hp; jm.emissiveIntensity = hp ? clamp((+X.p.T - 25) / 125, 0, 1) * 1.6 : 0;
    mudM.color.copy(X.col(mudC())); cup.setColor(mudC(), 0.97);
  }

  const I = {
    title: "API шүүр прессээр ус ялгаруулалт, шаврын хальсны зузаан, элсний агууламж",
    goal: "Өрмийн шингэний <b>шүүлтийн алдагдлыг</b> API шүүр прессээр (690 кПа, 30 мин) хэмжиж V–√t хамаарал, анхны цацралт (spurt), <b>шаврын хальсны зузаан</b>, нэвчилтийг тодорхойлох; элсний агууламж, pH-ийг хэмжиж, шүүлт бууруулагч нэмэлтийн нөлөө болон өндөр даралт-температурын (HPHT) нөхцөлийг харьцуулах.",
    kit: ["API LPLT шүүр пресс (эс Ø76.2 мм, шүүх талбай 45.8 см²)", "CO₂ хийн хайрцаг/азотын баллон, даралтын тохируулагч", "Whatman №50 шүүлтийн цаас", "25 мл хэмжих цилиндр", "Секундомер", "Штангенциркуль", "Элсний агууламж тодорхойлох иж бүрдэл (200 меш шигшүүр, шилэн хэмжүүр)", "pH метр", "HPHT эс (3.45 МПа, 150 °C)"],
    theory: "<p><b>Статик шүүлт</b> — шүүлтийн цаасан дээр өсөж буй хальсаар дамжих Дарсигийн урсгал: V<sub>f</sub> = A·√(2·k·Δp·(f<sub>sc</sub>/f<sub>sm</sub> − 1)·t/μ) + V<sub>sp</sub>, иймд <b>V ∝ √t</b>. Энд k — хальсны нэвчилт, f<sub>sc</sub>, f<sub>sm</sub> — хальс ба шавар дахь хатуу бодисын эзлэхүүний хувь, μ — шүүгдсийн зуурамтгай, V<sub>sp</sub> — хальс тогтохоос өмнөх анхны цацралт (spurt).</p>" +
      "<p><b>API шүүлтийн алдагдал</b> = Δp = 690 кПа (100 psi), A = 45.8 см² үед 30 минутад цугларсан эзлэхүүн; 7.5 мин-ийн уншилтаас V<sub>30</sub> ≈ 2·V<sub>7.5</sub> − V<sub>sp</sub>. V–√t графикийн налалт ба огтлолцол (V<sub>sp</sub>)-оос хальсны шинжийг үнэлнэ.</p>" +
      "<p><b>Хальсны зузаан</b> h<sub>c</sub> = V<sub>f</sub>/(A·(f<sub>sc</sub>/f<sub>sm</sub> − 1)), мм-ээр (эсвэл 1/32″) бүртгэнэ. Хальсны нэвчилтийг Дарсигаар: k = q·μ·h<sub>c</sub>/(A·Δp), q = dV/dt. Ердийн утга: флокуляцлагдсан 2 мкД → сайн бентонит 0.3–1 мкД → PAC-тай 0.03–0.2 мкД.</p>" +
      "<p><b>HPHT</b>: Δp = 3450 кПа (500 psi), талбай 22.6 см² → цугларсан эзлэхүүнийг <b>×2</b>; температур өсөхөд шүүгдсийн μ буурч V ∝ √(1/μ) өснө, бентонит хальс шахагдана (k ∝ Δp<sup>−0.7</sup>), полимер 120 °C-аас дээш задарна → HPHT алдагдал LPLT-ээс 2–3 дахин их.</p>" +
      "<p><b>Элсний агууламж</b> — 74 мкм (200 меш)-ээс том хэсгийн эзлэхүүний %. <b>Дифференциал наалдалт</b>: F = Δp·A<sub>шүргэлт</sub>·f — хальс зузаан байх тусам шүргэлтийн талбай өсөж багаж гацна.</p>",
    safety: "Даралттай эсийг задлахын өмнө даралтыг бүрэн суллана; HPHT эс халуун — бээлий, нүүрний хамгаалалт; хийн баллоныг бэхэлсэн байх; шүүгдэс идэмхий (pH 9–11) байж болно.",
    steps: ["Эсэд шүүлтийн цаас тавьж шаврыг ирмэгээс 13 мм дутуу дүүргэнэ", "Хэмжих цилиндрийг доор тавьж 690 кПа даралт өгөн секундомер асаана", "1, 2, 5, 7.5, 10, 15, 20, 25, 30 минутад шүүгдсийн эзлэхүүнийг бүртгэнэ", "Даралтыг суллаж эсийг задлан хальсны зузааныг хэмжиж чанарыг тодорхойлно", "V–√t шулуунаас цацралт, API алдагдлыг олно", "Элсний агууламж, pH-ийг хэмжинэ", "Нэмэлт (CMC/PAC, цардуул) нэмж давтана"],
    params: [
      { k: "bent", n: "Бентонит", u: "кг/м³", min: 20, max: 80, step: 1, v: 50 },
      { k: "pac", n: "Шүүлт бууруулагч PAC", u: "кг/м³", min: 0, max: 6, step: 0.5, v: 0 },
      { k: "sand", n: "Үртэс / элс", u: "%", min: 0, max: 6, step: 0.5, v: 1 },
      { k: "test", n: "Туршилт", opts: [["api", "API LPLT (690 кПа, 25 °C)"], ["hpht", "HPHT (3450 кПа, 120–150 °C)"]], v: "api" },
      { k: "T", n: "Температур (HPHT)", u: "°C", min: 25, max: 150, step: 5, v: 25 },
      { k: "spd", n: "Хугацааны хурд", opts: [[1, "×1"], [30, "×30"], [120, "×120"]], v: 30 },
    ],
    actions: [{ k: "press", n: "Даралт өгч эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Цилиндрийг унших", icon: "rec" }, { k: "open", n: "Даралт суллаж задлах", icon: "eye" }, { k: "sand", n: "Элсний агууламж", icon: "search" }, { k: "ph", n: "pH хэмжих", icon: "drop" }],
    chart: { x: "√t, мин^0.5", y: "Шүүгдэс V, мл", type: "both", fit: true, xr: [0, 5.6], series: [{ n: "Хэмжилт V", c: "#2563eb" }, { n: "Шүүгдэс (тасралтгүй)", c: "#93c5fd" }, { n: "Өмнөх туршилт (API экв.)", c: "#e11d48" }] },
    cols: ["t, мин", "√t", "V, мл"],
    view: { pos: [0.4, 4.6, 11.5], target: [0.0, 2.2, 0] },
    reset() {
      NS.reseed(5150); Object.assign(st, { run: false, tm: 0, coll: 0, M: filtModel(P()), done: false, open: 0, opened: false, hcM: null, sand: null, ph: null, act: null, ref: null, tests: 0, live: [] });
      X.clearRows(); X.result(null); cyl.setLevel(0); sandT.setLevel(0); sandDot.visible = false; cake.scale.y = 0.001; cell.position.set(0, 2.3, 0); screw.position.y = 4.45; cell.visible = true;
      X.act("press", { n: "Даралт өгч эхлүүлэх", on: false }); setS(phm.scr, "pH —"); setS(sw.scr, "00:00.0"); pg.set(0); drops.forEach((d) => { d.on = false; d.m.visible = false; });
      upd3(); chartRefresh(); drawOv();
    },
    onParam(k) {
      upd3();
      if (k === "test" && !st.run) { st.M = filtModel(P()); jacket.visible = X.p.test === "hpht"; }
      if ((k === "bent" || k === "pac" || k === "sand" || k === "test" || k === "T") && st.run) X.note("Туршилтын явцад шаврыг өөрчлөхгүй — дараагийн туршилтад хэрэглэгдэнэ");
      drawOv();
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "press") startTest();
      else if (k === "rec") record();
      else if (k === "open") openCell();
      else if (k === "sand") { if (st.act) return; st.act = { k: "sand", t: 0 }; X.note("Шаврыг усаар шингэрүүлж 200 меш шигшүүрээр угааж, үлдэгдлийг хэмжүүрт буулгана…"); }
      else if (k === "ph") { st.ph = st.M.ph + NS.g(0.04); setS(phm.scr, "pH " + st.ph.toFixed(2)); X.note(`Шүүгдсийн pH = ${st.ph.toFixed(2)}`); if (st.sand != null) X.step(5); X.sync(); }
    },
    tick(dt) {
      const M = st.M;
      if (st.run) {
        const dtm = dt * num(X.p.spd, 30) / 60, v0 = st.coll; st.tm = Math.min(30, st.tm + dtm); st.coll = M.V(st.tm);
        if (st.coll > 25) { st.coll = 25; st.run = false; st.done = true; X.note("Цилиндр 25 мл дүүрлээ — туршилтыг зогсоов (шүүлт хэт их)", true); }
        st.dAcc += st.coll - v0; st.dT += dt;
        if (st.dAcc > 0.05 && st.dT > 0.12) { const d = drops.find((q) => !q.on); if (d) { d.on = true; d.v = 0; d.m.visible = true; d.m.position.set(PX, 2.2, PZ); } st.dAcc = 0; st.dT = 0; }
        const lp = st.live[st.live.length - 1]; if (!lp || Math.sqrt(st.tm) - lp[0] > 0.05) { st.live.push([+Math.sqrt(st.tm).toFixed(3), +st.coll.toFixed(2)]); X.plotSet(1, st.live); }
        if (st.tm >= 30 && st.run) { st.run = false; st.done = true; X.note("30 минут дууслаа — 30 мин-ийн уншилтыг бүртгээд даралтыг суллаж эсийг задална"); X.act("press", { n: "Туршилт дууссан", on: false }); }
        setS(sw.scr, `${String(Math.floor(st.tm)).padStart(2, "0")}:${((st.tm % 1) * 60).toFixed(1).padStart(4, "0")}`);
      }
      cyl.setLevel(st.coll / 25 * 0.93);
      for (const d of drops) { if (!d.on) continue; d.v += 30 * dt; d.m.position.y -= d.v * dt; if (d.m.position.y <= cyl.y + 0.02) { d.on = false; d.m.visible = false; } }
      pg.set(lerp(pg.v, st.run ? M.dp / 1000 * (1 + NS.g(0.002)) : 0, clamp(dt * 5, 0, 1)));
      const a = st.act;
      if (a) {
        a.t += dt;
        if (a.k === "open") {
          const u = ease(a.t / 2.5); screw.position.y = 4.45 + 0.5 * u; cell.position.set(lerp(0, 1.9, u), 2.3 + 0.6 * Math.sin(u * Math.PI), lerp(0, 1.3, u));
          if (a.t > 1.2) { const h = M.hc(st.tm); cake.scale.y = Math.max(0.001, h * 0.01 * 10 * ease((a.t - 1.2) / 1.3)); }
          if (a.t > 2.7) { st.act = null; st.opened = true; cell.visible = false; st.hcM = Math.max(0.05, M.hc(st.tm) * (1 + NS.g(0.03))); jawM.position.y = 0.05 + st.hcM * 0.1; X.step(3); X.note(`Хальсны зузаан ${st.hcM.toFixed(2)} мм (${(st.hcM / 0.79375).toFixed(1)}/32″)`); conclude(); X.sync(); }
        } else if (a.k === "sand") {
          const u = ease(a.t / 3); sandDot.visible = a.t > 0.5; sandDot.scale.setScalar(0.3 + 0.7 * u);
          sandT.setLevel(u * (+X.p.sand / 20) * 0.6 + 0.002);
          if (a.t > 3.2) { st.act = null; st.sand = Math.max(0, +X.p.sand + NS.g(0.12)); X.note(`Элсний агууламж ≈ ${st.sand.toFixed(1)} % (эзлэхүүн)`); if (st.ph != null) X.step(5); X.sync(); }
        }
      }
      const lv = st.run ? `V = ${nf(st.coll, 1)} мл · ${nf(st.tm, 1)} мин` : st.done && !st.opened ? "Туршилт дууссан — задлах" : "";
      setL(lblV, lv);
      if (ovG(dt)) drawOv();
    },
    read() {
      const d = derived(), M = st.M;
      return [RD("Хугацаа", st.tm, "мин", 2), RD("Шүүгдэс (цилиндр)", st.coll, "мл", 1), RD("Цацралт V_sp", d.sp, "мл", 2), RD(M.hp ? "HPHT алдагдал (×2)" : "API шүүлтийн алдагдал", d.api ?? d.v30, "мл/30 мин", 1),
        RD("Хальс", st.hcM != null ? `${st.hcM.toFixed(2)} мм · ${(st.hcM / 0.79375).toFixed(1)}/32″` : "—"), RD("Хальсны нэвчилт k", d.k, "мкД", 2), RD("Элс", st.sand, "%", 1), RD("pH", st.ph, "", 2)];
    },
    busy: () => st.run || !!st.act,
    snap: () => ({ tm: st.tm, run: st.run, done: st.done, opened: st.opened, hcM: st.hcM, sand: st.sand, ph: st.ph, ref: st.ref }),
    load(s) {
      if (!s) return; st.M = filtModel(P()); st.tm = fin(+s.tm, 0); st.coll = Math.min(25, st.M.V(st.tm)); st.run = !!s.run; st.done = !!s.done; st.opened = !!s.opened; st.hcM = s.hcM ?? null; st.sand = s.sand ?? null; st.ph = s.ph ?? null; st.ref = s.ref || null;
      cell.visible = !st.opened; if (st.opened && st.hcM != null) { cake.scale.y = st.hcM * 0.1; } if (st.ph != null) setS(phm.scr, "pH " + st.ph.toFixed(2)); chartRefresh(); drawOv();
    },
  };
  return I;
};

/* ======================= rop — Өрөмдлөгийн механик хурд, MSE, метрийн өртөг ======================= */
const FORM = { shale: { n: "зөөлөн занар", ucs: 30, ab: 0.2, c: "#6b7280" }, sand: { n: "элсэн чулуу", ucs: 70, ab: 1.0, c: "#d2b48c" }, lime: { n: "шохойн чулуу", ucs: 110, ab: 0.5, c: "#d6d3c4" }, gran: { n: "боржин", ucs: 190, ab: 2.5, c: "#b8a29a" } };
const BIT = { pdc: { n: "PDC", K: 1.63, a5: 1.4, mu: 0.8 }, tri: { n: "гурван шарошкт IADC 517", K: 0.81, a5: 1.2, mu: 0.25 } };
const DB = 0.2159, ABIT = Math.PI / 4 * DB * DB, WMAX = 1500 * DB; // 8½″ хошуу, (W/d)max = 1.5 МН/м
function ropCalc(o) {
  const F0 = FORM[o.f] || FORM.sand, B = BIT[o.bit] || BIT.pdc, W = o.W, N = Math.max(1, o.N);
  const Wt = 0.25 * F0.ucs, Wf = 4.2 * o.Q * (100 / N) ** 0.2 * (F0.ucs / 70) ** 0.15 * (o.bit === "tri" ? 1.15 : 1);
  const gx = (w) => (Math.max(0, w - Wt) / DB / 1e3) ** B.a5;
  let g = gx(Math.min(W, Wf));
  if (W > Wf) { const r = (W - Wf) / Wf; g *= Math.max(0.2, 1 + 0.3 * r - 1.2 * r * r); }
  const wf = 1 - 0.6 * clamp(o.w, 0, 8) / 8, base = B.K * (100 / F0.ucs) ** 1.6 * N ** 0.65;
  const ROP = Math.max(0.02, base * g * wf), T = B.mu * W * DB / 3; // м/ц, кН·м
  const MSE = (W * 1e3 / ABIT + 2 * Math.PI * (N / 60) * T * 1e3 / (ABIT * ROP / 3600)) / 1e6;
  const Wr = clamp(W / WMAX, 0, 0.95), rate = 0.3 * F0.ab * (o.bit === "pdc" && F0.ucs > 150 ? 2 : o.bit === "tri" ? 0.8 : 1) * (N / 100) * Wr / (1 - Wr);
  // энэ горимоор хошуу 8 хүртэл элэгдэх хүртэлх метрийн өртөг
  let tL = 0, Ftg = 0, w = o.w; const dw = (8 - w) / 24;
  for (let i = 0; i < 24 && rate > 0; i++) { const wm = w + dw / 2, rp = base * g * (1 - 0.6 * wm / 8), dt = dw / rate; if (tL + dt > 400) break; tL += dt; Ftg += rp * dt; w += dw; }
  const cost = Ftg > 0 ? (o.Cb + o.Cr * (tL + o.tt + Ftg / 27 * 0.1)) / Ftg : NaN;
  return { ROP, T, MSE, eff: F0.ucs / MSE, rate, Wt, Wf, cost, life: tL, ucs: F0.ucs, ss: o.bit === "pdc" && N < 80 && W > 150 };
}
DR.rop = (X) => {
  const NS = noiser(4242), SP = 120; // хугацааны хурдасгал (1 с = 2 мин)
  const P = (W, N, w) => ({ f: X.p.form, bit: X.p.bit, W: W ?? +X.p.wob, N: N ?? +X.p.rpm, Q: +X.p.q, w: w ?? st.w, Cb: +X.p.cb, Cr: +X.p.cr, tt: +X.p.tt });
  /* ---- 3D: лабораторийн өрмийн стенд (бодит хэмжээний хошуу; стендийг 0.6 масштабаар) ---- */
  const SC = 0.6, root = new T.Group(); root.scale.setScalar(SC); X.add(root, 0.6, 0, -0.4);
  const RA = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); if (ry) o.rotation.y = ry; root.add(o); return o; };
  const BH = 4.4, BW = 2.4, HR = 1.08, RX = -1.6; // чулуулгийн блок: 4.8×4.4×4.8 дм, нүх Ø216 мм
  const rockM = own(X, FORM.sand.c, { r: 0.92 }), rockG = new T.Group(); RA(rockG, RX, 0, 0);
  const rb = (w, h, d, x, z, y = 0) => { const m = X.box(w, h, d, rockM); m.position.set(x, y, z); rockG.add(m); return m; };
  rb(BW * 2, BH, BW - HR, 0, -(BW + HR) / 2); rb(BW - HR, BH, HR, -(BW + HR) / 2, -HR / 2); rb(BW - HR, BH, HR, (BW + HR) / 2, -HR / 2);
  rb(BW - HR, BH, BW, -(BW + HR) / 2, BW / 2); rb(BW - HR, BH, BW, (BW + HR) / 2, BW / 2);
  const under = rb(HR * 2, 1, HR + BW, 0, (BW - HR) / 2); // нүхний доорх чулуулаг (өндөр нь гүнээр)
  const sh = new T.Shape(); sh.moveTo(-BW, 0); sh.lineTo(-HR, 0); sh.absarc(0, 0, HR, Math.PI, 0, true); sh.lineTo(BW, 0); sh.lineTo(BW, BW); sh.lineTo(-BW, BW); sh.lineTo(-BW, 0);
  const topG = new T.ShapeGeometry(sh, 24); topG.rotateX(-Math.PI / 2); const top = new T.Mesh(topG, rockM); top.position.y = BH + 0.001; rockG.add(top);
  const wallG = new T.CylinderGeometry(HR, HR, 1, 32, 1, true, Math.PI / 2, Math.PI); wallG.translate(0, 0.5, 0);
  const wall = new T.Mesh(wallG, own(X, "#3f3a35", { r: 0.95, side: true })); rockG.add(wall);
  X.tag(rockG.children[0], "Чулуулгийн дээж-блок (огтлолоор): өрөмдсөн гүнийг 1 м → 0.5 дм-ээр харуулна");
  // хүрээ, гидравлик тэжээл, эргүүлэгч
  const fr = new T.Group(); RA(fr, RX, 0, -0.2);
  [-3.1, 3.1].forEach((x) => { const c = X.cyl(0.16, 0.16, 12.6, "#475569", { m: 0.7, r: 0.3 }); c.position.set(x, 0, 0); fr.add(c); const f = X.box(0.8, 0.2, 1.4, "#334155"); f.position.set(x, 0, 0); fr.add(f); });
  const xh = X.rbox(7.0, 0.6, 1.0, 0.08, "#1e3a8a", { m: 0.4, r: 0.4 }); xh.position.y = 12.4; fr.add(xh); X.tag(xh, "Дээд хөндлөвч — гидравлик тэжээлийн цилиндрүүд бэхлэгдэнэ");
  const car = new T.Group(); RA(car, RX, 9, -0.2);
  car.add(X.rbox(6.6, 0.7, 1.1, 0.08, "#c2410c", { r: 0.45, m: 0.25 }));
  const mot = X.cyl(0.75, 0.75, 1.5, "#334155", { m: 0.5, r: 0.4 }); mot.position.y = 0.7; car.add(mot);
  const gb = X.rbox(1.6, 0.5, 1.4, 0.06, "#64748b", { m: 0.5 }); gb.position.y = 0.7; car.add(gb);
  X.tag(car.children[0], "Тэжээлийн тэрэг: эргүүлэгч хөдөлгүүр + редуктор, WOB/момент/RPM мэдрэгч");
  const barrels = [-2.2, 2.2].map((x) => RA(X.cyl(0.24, 0.24, 1.8, "#94a3b8", { m: 0.8, r: 0.25 }), RX + x, 10.6, -0.2));
  const rodM = X.mat("#e5e7eb", { m: 0.95, r: 0.15 }), rods = [-2.2, 2.2].map((x) => { const r = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1, 12), rodM); r.geometry.translate(0, 0.5, 0); RA(r, RX + x, 10.6, -0.2); return r; });
  X.tag(barrels[0], "Гидравлик тэжээлийн цилиндр — хошуунд ачаалал (WOB) өгнө");
  const strG = new T.Group(); RA(strG, RX, 0, 0);
  const pipe = X.cyl(0.635, 0.635, 1, "#78716c", { m: 0.7, r: 0.35, seg: 24 }); strG.add(pipe); X.tag(pipe, "Өрмийн яндан 127 мм (5″) — эргэлдэнэ");
  const tj = X.cyl(0.82, 0.82, 0.35, "#57534e", { m: 0.75, r: 0.3 }); strG.add(tj);
  const stripe = X.box(0.05, 1, 0.05, "#facc15"); strG.add(stripe);
  const bitG = new T.Group(); strG.add(bitG);
  const pdcG = new T.Group(), triG = new T.Group(); bitG.add(pdcG, triG);
  pdcG.add(X.cyl(1.04, 0.9, 0.55, "#374151", { m: 0.6, r: 0.35, seg: 24 }));
  const cutM = own(X, "#e5e7eb", { m: 0.6, r: 0.25 }), cutters = [];
  for (let b = 0; b < 6; b++) { const a = b * TAU / 6, bl = X.box(0.18, 0.45, 0.95, "#4b5563", { m: 0.5 }); bl.position.set(Math.cos(a) * 0.5, -0.12, Math.sin(a) * 0.5); bl.rotation.y = -a; pdcG.add(bl);
    for (let k = 0; k < 4; k++) { const c = X.cyl(0.07, 0.07, 0.06, cutM, { seg: 12 }); c.rotation.x = Math.PI / 2; const rr2 = 0.22 + k * 0.24; c.position.set(Math.cos(a) * rr2 + Math.cos(a + 1.57) * 0.1, -0.14, Math.sin(a) * rr2 + Math.sin(a + 1.57) * 0.1); c.rotation.y = -a; pdcG.add(c); cutters.push(c); } }
  triG.add(X.cyl(0.95, 0.7, 0.6, "#52525b", { m: 0.6, r: 0.35 }));
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3, cn = new T.Mesh(new T.ConeGeometry(0.5, 0.75, 16), X.mat("#71717a", { m: 0.7, r: 0.35 })); cn.position.set(Math.cos(a) * 0.45, -0.1, Math.sin(a) * 0.45); cn.rotation.set(Math.sin(a) * 2.2, 0, -Math.cos(a) * 2.2); triG.add(cn); }
  X.tag(pdcG.children[0], "Хошуу 8½″ (215.9 мм): PDC — 6 далбаа, поликристалл алмазан зүсэгч / гурван шарошкт IADC 517");
  // буцах шавар, үртэс
  const cutP = particles(X, root, 60, "#8b7355", { geo: new T.IcosahedronGeometry(1, 0) });
  const flowL = X.tube([[RX + 2.4, BH - 0.4, -0.6], [RX + 3.4, 2.2, -0.6], [RX + 4.6, 1.2, -0.6]], 0.16, "#64748b", { seg: 20 }); RA(flowL, 0, 0, 0); X.tag(flowL, "Шавар буцах шугам (үртэс ялгах сав руу)");
  const pumpH = X.tube([[RX + 4.6, 0.6, -2.6], [RX + 3.6, 12.4, -1.6], [RX + 0.6, 11.0, -0.6]], 0.12, "#111827", { seg: 30 }); RA(pumpH, 0, 0, 0); X.tag(pumpH, "Шаврын насосны хоолой (зарцуулалт Q)");
  // өрөмчний консол
  const con = new T.Group(); X.add(con, 4.6, 0, 1.2, -0.45);
  con.add(X.rbox(3.0, 2.2, 0.6, 0.08, "#334155", { r: 0.5 }));
  const gW = gauge(X, { r: 0.42, max: 300, major: 50, minor: 10, unit: "кН", title: "WOB", red: [250, 300], fsz: 36 }); gW.g.position.set(-0.75, 1.65, 0.31); con.add(gW.g);
  const gN = gauge(X, { r: 0.42, max: 250, major: 50, minor: 10, unit: "эрг/мин", title: "RPM", fsz: 36 }); gN.g.position.set(0.75, 1.65, 0.31); con.add(gN.g);
  const gT = gauge(X, { r: 0.42, max: 40, major: 10, minor: 2, unit: "кН·м", title: "момент", red: [32, 40], fsz: 36 }); gT.g.position.set(-0.75, 0.7, 0.31); con.add(gT.g);
  const gR = gauge(X, { r: 0.42, max: 80, major: 10, minor: 2, unit: "м/ц", title: "ROP", fsz: 36 }); gR.g.position.set(0.75, 0.7, 0.31); con.add(gR.g);
  X.tag(con.children[0], "Өрөмчний консол: WOB, RPM, момент, ROP — мэдрэгчийн заалт (шуугиантай)");
  shadow(con); shadow(fr); shadow(car);
  const dull = X.screen(2.4, 0.6, { px: 420, bg: "#fef3c7", fg: "#0f172a" }); X.add(dull.mesh, 2.6, 4.2, 0.9); dull.mesh.visible = false; X.tag(dull.mesh, "IADC элэгдлийн код: дотор-гадна эгнээ, гол шинж, байршил, холхивч, диаметр, бусад, гаргасан шалтгаан");
  X.label("Чулуулгийн дээж", [0.6 + RX * SC, (BH + 0.4) * SC, -0.4 + 2.4 * SC]); X.label("Өрөмчний консол", [4.6, 2.7, 1.2]);
  const lblR = X.label("", strG, { cls: "big" });
  const ov = X.overlay({ title: "Өрөмдлөгийн бүртгэл (mud log)", w: 300, h: 330 }), ovG = gate(8);

  /* ---- төлөв ---- */
  const st = { drill: false, D: 0, w: 0, tb: 0, W: 0, Nr: 0, ang: 0, log: [], nextLog: 0.5, dro: null, sweep: null, pull: null, Tn: 0, runs: [] };
  const LBK = (() => { const As = Math.PI / 4 * (0.127 ** 2 - 0.1086 ** 2); return 207e9 * As / 2500 / 1e3; })(); // E·As/L, кН/м (L = 2500 м)
  function cur() { return ropCalc(P(st.W, st.Nr)); }
  function setRock() { rockM.color.copy(X.col((FORM[X.p.form] || FORM.sand).c)); pdcG.visible = X.p.bit !== "tri"; triG.visible = X.p.bit === "tri"; }
  function wearLook() { const f = st.w / 8; cutM.color.copy(X.col(mix("#e5e7eb", "#3f3f46", f))); cutters.forEach((c, i) => { c.scale.y = 1 - 0.7 * f * (0.5 + 0.5 * ((i * 7) % 5) / 4); }); }
  function place() {
    const vis = (st.D % 8) * 0.5, bottom = BH - vis, yb = bottom + 0.42 + (st.pull ? st.pull.y : 0);
    under.scale.y = Math.max(0.01, bottom); wall.scale.y = Math.max(0.01, vis); wall.position.y = bottom;
    const LS = 5.0; strG.position.y = yb; pipe.position.y = 0.3; pipe.scale.y = LS - 0.3; stripe.position.set(0.62, 0.3, 0); stripe.scale.y = LS - 0.3;
    tj.position.y = clamp(BH - yb + 0.6, 0.4, LS - 0.8);
    // тэжээлийн тэрэг багажтай хамт доошилно (нүх гүнзгийрэх тусам)
    const cy = yb + LS; car.position.y = cy; rods.forEach((r) => { r.position.y = cy + 0.7; r.scale.y = Math.max(0.05, 10.6 - (cy + 0.7)); });
  }
  function chartSet() {
    if (X.p.plot === "mse") X.chartCfg({ x: "WOB, кН", y: "MSE, МПа", type: "both", series: [], lines: [{ y: (FORM[X.p.form] || FORM.sand).ucs / 0.35, n: "UCS/0.35", c: "#16a34a" }] });
    else X.chartCfg({ x: "WOB, кН", y: "ROP, м/ц", type: "both", series: [], lines: [] });
    replot();
  }
  const PALR = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b", "#7c3aed"];
  function replot() {
    const R = X.rows, ns = [...new Set(R.map((r) => r[1]))].slice(-5), mse = X.p.plot === "mse";
    const ser = ns.map((n, i) => ({ n: `N = ${n} эрг/мин`, c: PALR[i] })); if (!mse) ser.push({ n: "Drill-off (−dW/dt)", c: "#64748b" });
    X.chartCfg({ series: ser });
    ns.forEach((n, i) => X.plotSet(i, R.filter((r) => r[1] === n).map((r) => [r[0], mse ? r[4] : r[3]]).sort((a, b) => a[0] - b[0])));
    if (!mse && st.droPts) X.plotSet(ns.length, st.droPts);
  }
  function record() {
    if (!st.drill || st.W < 5) { X.note("Хошуу ёроолд ачаалалтай эргэж байх үед бүртгэнэ (Өрөмдөх)", true); return false; }
    const c = cur(), rop = c.ROP * (1 + NS.g(0.025)), T = c.T * (1 + NS.g(0.015)), mse = (st.W * 1e3 / ABIT + 2 * Math.PI * (st.Nr / 60) * T * 1e3 / (ABIT * rop / 3600)) / 1e6;
    X.row([Math.round(+X.p.wob), Math.round(+X.p.rpm), +T.toFixed(2), +rop.toFixed(2), +mse.toFixed(0), +st.w.toFixed(2), Number.isFinite(c.cost) ? +c.cost.toFixed(0) : "—"]);
    const R = X.rows; X.step(0);
    const byN = {}; R.forEach((r) => { (byN[r[1]] = byN[r[1]] || new Set()).add(r[0]); });
    if (Object.values(byN).some((s) => s.size >= 4)) X.step(1);
    const ws = {}; R.forEach((r) => { (ws[r[0]] = ws[r[0]] || new Set()).add(r[1]); }); if (Object.values(ws).some((s) => s.size >= 3)) X.step(3);
    if (R.length >= 6) { X.step(4); summarize(); }
    replot(); return true;
  }
  function summarize() {
    const R = X.rows; if (R.length < 3) return;
    const best = R.reduce((a, b) => (b[4] < a[4] ? b : a)), fast = R.reduce((a, b) => (b[3] > a[3] ? b : a)), cheap = R.filter((r) => typeof r[6] === "number").reduce((a, b) => (!a || b[6] < a[6] ? b : a), null);
    const c = ropCalc(P(+X.p.wob, +X.p.rpm, 0)), ucs = c.ucs;
    if (cheap) X.step(5);
    X.result(`Чулуулаг: ${(FORM[X.p.form] || FORM.sand).n} (UCS = ${ucs} МПа), хошуу ${(BIT[X.p.bit] || BIT.pdc).n}. Founder цэг ≈ <b>${nf(c.Wf, 0)} кН</b> (Q = ${X.p.q} л/с) — үүнээс дээш үртэс цэвэрлэгдэхгүй, ROP тэгширч/буурна. ` +
      `Хамгийн бага MSE = <b>${best[4]} МПа</b> (WOB ${best[0]} кН, N ${best[1]}) → үр ашиг UCS/MSE = <b>${nf(ucs / best[4] * 100, 1)} %</b> (зорилт ≈ 35 %, MSE ≈ ${nf(ucs / 0.35, 0)} МПа). ` +
      `Хамгийн их ROP = ${fast[3]} м/ц (WOB ${fast[0]}, N ${fast[1]}, MSE ${fast[4]} МПа)` + (cheap ? `; хамгийн хямд метр <b>${cheap[6]} $/м</b> (WOB ${cheap[0]}, N ${cheap[1]}) — ${cheap === fast ? "хурдтай горимтой давхцав" : "хамгийн хурдан горим биш: элэгдэл, хошуу солих буулгах-өргөлт өртгийг өсгөнө"}.` : ".") +
      (X.p.bit === "pdc" && ucs > 150 ? " PDC боржинд дулааны элэгдэлд хурдан өртөнө — шарошкт/шигтгээт хошуу илүү." : ""));
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, L = st.log; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    const tr = [["ROP м/ц", 0, 80, "#2563eb", 1], ["WOB кН", 0, 300, "#e11d48", 2], ["T кН·м", 0, 40, "#16a34a", 3], ["MSE МПа", 0, 2000, "#7c3aed", 4]];
    const x0 = 40, tw = (W - x0 - 6) / 4, y0 = 34, h = H - y0 - 22, d1 = Math.max(st.D, 10), d0 = Math.max(0, d1 - 12), sy = (d) => y0 + (d - d0) / (d1 - d0) * h;
    tr.forEach(([n, a, b, cc, k], i) => {
      const tx = x0 + i * tw; c.fillStyle = i % 2 ? "#eef2f7" : "#ffffff"; c.fillRect(tx, y0, tw - 2, h);
      txt(c, n, tx + tw / 2, 12, { f: F(10, 800), c: cc, a: "center" }); txt(c, `${a}–${b}`, tx + tw / 2, 25, { f: F(8, 600), c: "#64748b", a: "center" });
      c.strokeStyle = cc; c.lineWidth = 1.6; c.beginPath(); let pen = false;
      for (const p of L) { if (p[0] < d0) continue; const xx = tx + clamp((p[k] - a) / (b - a), 0, 1) * (tw - 4) + 1, yy = sy(p[0]); if (pen) c.lineTo(xx, yy); else { c.moveTo(xx, yy); pen = true; } }
      c.stroke();
    });
    for (let d = Math.ceil(d0); d <= d1; d += 2) { txt(c, d.toFixed(0), x0 - 4, sy(d), { f: F(9, 600), c: "#475569", a: "right" }); c.fillStyle = "#cbd5e1"; c.fillRect(x0, sy(d), W - x0 - 6, 1); }
    txt(c, "гүн, м", 4, H - 10, { f: F(9, 700), c: "#475569" });
    txt(c, `D = ${nf(st.D, 1)} м · элэгдэл ${nf(st.w, 1)}/8${st.dro ? " · DRILL-OFF" : ""}`, W / 2, H - 9, { f: F(10, 800), c: st.dro ? "#b91c1c" : "#0f172a", a: "center" });
  }
  function startDro() {
    if (!st.drill || st.W < 20) { X.note("Drill-off: эхлээд ачаалалтай өрөмдөж байх ёстой", true); return; }
    if (st.dro || st.sweep) return;
    st.dro = { t: 0, W: st.W, hist: [], acc: 0 }; st.droPts = []; X.note(`Тоормосыг түгжлээ: багаж суналтаараа WOB-ийг хошуунд дамжуулж буурна (E·A/L = ${nf(LBK, 0)} кН/м)`); replot();
  }
  function droTick(dt) {
    const d = st.dro, c = ropCalc(P(d.W, st.Nr)), dts = dt * 10; // drill-off ×10
    d.W = Math.max(0, d.W - LBK * c.ROP / 3600 * dts); d.t += dts; st.W = d.W;
    d.acc += dt; if (d.acc > 0.4) { d.acc = 0; d.hist.push([d.t, d.W + NS.g(0.5)]); const n = d.hist.length;
      if (n >= 4) { const a = d.hist[n - 4], b = d.hist[n - 1], dW = (a[1] - b[1]) / (b[0] - a[0]); const rop = Math.max(0, dW / LBK * 3600); st.droPts.push([+((a[1] + b[1]) / 2).toFixed(1), +rop.toFixed(2)]); if (X.p.plot !== "mse") X.plotSet(new Set(X.rows.map((r) => r[1])).size > 5 ? 5 : new Set(X.rows.map((r) => r[1])).size, st.droPts); } }
    if (d.W <= c.Wt + 4 || d.t > 600) { st.dro = null; X.note(`Drill-off дууслаа: WOB ${nf(d.W, 0)} кН хүртэл буурав — ROP = −(L/(E·A))·dW/dt цэгүүд графикт`); X.step(2); X.setParam("wob", Math.round(d.W / 5) * 5 || 20); }
  }
  function pullBit() {
    if (st.pull) return; if (st.D < 0.5) { X.note("Хошуугаар өрөмдөөгүй байна", true); return; }
    st.drill = false; X.act("drill", { n: "Өрөмдөх: асаах", on: false }); st.pull = { t: 0, y: 0 };
  }
  function grade() {
    const w = Math.round(st.w), o = Math.min(8, Math.round(st.w * 0.7)), bt = X.p.bit === "pdc" ? (w >= 4 ? "BT" : "WT") : (w >= 4 ? "BT" : "WT"), dc = X.p.bit === "pdc" ? (w >= 6 ? "LT" : "CT") : (w >= 6 ? "BT" : "WT");
    return `${o}-${w}-${dc}-A-${X.p.bit === "pdc" ? "X" : (w >= 6 ? "E" : "2")}-I-${bt}-PR`;
  }
  const I = {
    title: "Өрөмдлөгийн механик хурд: drill-off туршилт, механик хувийн энерги (MSE), метрийн өртөг",
    goal: "Хошуунд өгөх ачаалал (WOB), эргэлт (RPM)-ийг шатлан өөрчилж <b>өрөмдлөгийн механик хурд (ROP)</b>-ны хамаарлыг тогтоож, founder цэгийг олох; Тийлийн <b>механик хувийн энерги MSE</b>-г чулуулгийн бат бэхтэй харьцуулан өрөмдлөгийн үр ашгийг үнэлэх; хошууны элэгдлийг тооцон <b>1 метрийн өртөг</b> хамгийн бага байх горимыг сонгох.",
    kit: ["Өрөмдлөгийн симулятор-стенд (хошуу Ø215.9 мм PDC / гурван шарошкт)", "WOB, RPM, момент, ROP-ийн мэдрэгч", "Өрөмчний консол", "Чулуулгийн блок (элсэн чулуу, шохойн чулуу, боржин)", "Шаврын насос", "Бүртгэлийн компьютер"],
    theory: "<p><b>ROP-ийн загвар</b> (Бингам / Бургойн–Янг): ROP = K·f(UCS)·(W/d<sub>b</sub> − (W/d<sub>b</sub>)<sub>t</sub>)<sup>a5</sup>·N<sup>a6</sup>·f<sub>h</sub>·f<sub>wear</sub>; a5 ≈ 1.0–1.5, a6 ≈ 0.5–0.8 (зөөлөн чулуулагт → 1). (W/d<sub>b</sub>)<sub>t</sub> — хошуу чулуулгийг эвдэж эхлэх босго ачаалал.</p>" +
      "<p><b>Founder цэг</b>: үүнээс их WOB-д үртэс хошууны доороос цэвэрлэгдэхгүй (хошуу шавардах, гидравлик хүрэлцэхгүй) — ROP тэгширч, улмаар буурна. Цэвэрлэх чадвар зарцуулалт Q-тэй пропорциональ.</p>" +
      "<p><b>Тийлийн механик хувийн энерги</b>: MSE = W/A + 2π·N·T/(A·ROP) [Па; N — эрг/с, ROP — м/с]; талбайн нэгжээр MSE(psi) = 4W/(πD²) + 480·N·T/(D²·ROP). Үр ашигтай өрөмдлөгт MSE ≈ UCS/0.35 (хошууны үр ашиг 30–40 %). Хошууны момент T = μ<sub>b</sub>·W·d<sub>b</sub>/3 (PDC μ<sub>b</sub> ≈ 0.8–1.0, шарошкт 0.2–0.3).</p>" +
      "<p><b>Шүдний элэгдэл</b>: dh/dt ∝ N·(W/d<sub>b</sub>)/((W/d<sub>b</sub>)<sub>max</sub> − W/d<sub>b</sub>), IADC 0–8. <b>Метрийн өртөг</b>: C = (C<sub>b</sub> + C<sub>r</sub>·(t<sub>b</sub> + t<sub>t</sub> + t<sub>c</sub>))/ΔD.</p>" +
      "<p><b>Drill-off туршилт</b>: тоормосыг түгжихэд багаж суналтаар WOB-ийг хошуунд өгсөөр буурна: ROP = −(L/(E·A<sub>s</sub>))·dW/dt — нэг туршилтаар ROP–WOB муруй бүхэлдээ гарна.</p>",
    safety: "WOB нь УБТ-ийн хөвөх жингийн 80–85 %-иас хэтрэхгүй (саармаг цэг УБТ дотор); моментын огцом өсөлт — хошуу гацах шинж; эргэх ширээнээс зайтай зогсох.",
    steps: ["Чулуулаг, хошууны төрлийг сонгоно", "RPM-ийг тогтмол барьж WOB-ийг 20 кН-оор шатлан өсгөж шат бүрт ROP, моментыг бүртгэнэ", "ROP–WOB муруйгаас founder цэгийг тодорхойлно", "WOB-ийг тогтмол барьж RPM-ийг шатлан өөрчилнө", "Шат бүрийн MSE-г тооцож хамгийн бага MSE-тэй горимыг олно", "Хошууны элэгдэл, буулгах-өргөх хугацааг тооцон метрийн өртгийг харьцуулна"],
    params: [
      { k: "form", n: "Чулуулаг", opts: [["shale", "зөөлөн занар (UCS 30 МПа)"], ["sand", "элсэн чулуу (70)"], ["lime", "шохойн чулуу (110)"], ["gran", "боржин (190)"]], v: "sand" },
      { k: "bit", n: "Хошуу", opts: [["pdc", "PDC"], ["tri", "гурван шарошкт IADC 517"]], v: "pdc" },
      { k: "wob", n: "Хошуунд өгөх ачаалал WOB", u: "кН", min: 20, max: 250, step: 5, v: 80 },
      { k: "rpm", n: "Эргэлт N", u: "эрг/мин", min: 40, max: 220, step: 5, v: 100 },
      { k: "q", n: "Зарцуулалт Q", u: "л/с", min: 15, max: 45, step: 1, v: 30 },
      { k: "cr", n: "Өрмийн машины түрээс C_r", u: "$/ц", min: 500, max: 3000, step: 50, v: 1200 },
      { k: "cb", n: "Хошууны үнэ C_b", u: "$", min: 5000, max: 60000, step: 500, v: 15000 },
      { k: "tt", n: "Буулгах-өргөх хугацаа t_t", u: "ц", min: 4, max: 16, step: 0.5, v: 8 },
      { k: "plot", n: "График", opts: [["rop", "ROP – WOB"], ["mse", "MSE – WOB"]], v: "rop" },
    ],
    actions: [{ k: "drill", n: "Өрөмдөх: асаах", icon: "play", pri: true }, { k: "rec", n: "Шатыг бүртгэх", icon: "rec" }, { k: "dro", n: "Drill-off туршилт", icon: "timer" }, { k: "pull", n: "Хошууг гаргах (элэгдэл)", icon: "eye" }, { k: "sweep", n: "WOB авто-шатлал", icon: "shuffle" }],
    chart: { x: "WOB, кН", y: "ROP, м/ц", type: "both", series: [] },
    cols: ["WOB, кН", "RPM", "T, кН·м", "ROP, м/ц", "MSE, МПа", "Элэгдэл", "$/м"],
    view: { pos: [2.4, 7.4, 19.5], target: [0.9, 3.2, 0] },
    reset() {
      NS.reseed(4242); Object.assign(st, { worn: false, drill: false, D: 0, w: 0, tb: 0, W: 0, Nr: 0, log: [], nextLog: 0.5, dro: null, sweep: null, pull: null, droPts: null, runs: [] });
      X.clearRows(); X.result(null); X.act("drill", { n: "Өрөмдөх: асаах", on: false }); dull.mesh.visible = false;
      setRock(); wearLook(); place(); chartSet(); drawOv();
    },
    onParam(k) {
      if (k === "form" || k === "bit") { setRock(); if (k === "bit" && st.D > 0) X.note("Хошуу солиход эхлээд хуучныг гаргана — элэгдэл тэглэгдэнэ"); if (k === "bit") { st.w = 0; wearLook(); } X.step(0); }
      if (k === "plot" || k === "form") chartSet();
      if (st.drill && (k === "wob" || k === "rpm")) { const c = ropCalc(P(+X.p.wob, +X.p.rpm)); if (+X.p.wob > c.Wf * 1.05) X.note(`WOB founder цэгээс (≈${nf(c.Wf, 0)} кН) их — үртэс цэвэрлэгдэхгүй`); }
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "drill") { if (st.pull) return; st.drill = !st.drill; X.act("drill", { n: st.drill ? "Өрөмдөх: зогсоох" : "Өрөмдөх: асаах", on: st.drill }); if (!st.drill) st.dro = null; dull.mesh.visible = false; }
      else if (k === "rec") record();
      else if (k === "dro") startDro();
      else if (k === "pull") pullBit();
      else if (k === "sweep") { if (st.sweep || st.dro) return; if (!st.drill) { st.drill = true; X.act("drill", { n: "Өрөмдөх: зогсоох", on: true }); } st.sweep = { W: 40, t: 0 }; X.setParam("wob", 40); X.note(`WOB-ийг 40 → 240 кН (20 кН алхам), N = ${X.p.rpm} эрг/мин тогтмол`); }
    },
    tick(dt) {
      const Nset = st.drill || st.pull ? +X.p.rpm : 0;
      st.Nr = lerp(st.Nr, st.pull ? 0 : Nset, clamp(dt * 2, 0, 1));
      if (st.dro) droTick(dt);
      else st.W = lerp(st.W, st.drill ? +X.p.wob : 0, clamp(dt * 1.6, 0, 1));
      const c = cur(), on = st.drill && st.W > 3;
      if (on) {
        const h = dt * SP / 3600; st.D += c.ROP * h; st.tb += h; st.w = Math.min(8, st.w + c.rate * h);
        if (st.w >= 8 && !st.worn) { st.worn = true; X.note("Хошуу бүрэн элэгдэв (8/8) — гаргаж солих шаардлагатай", true); }
        if (st.D >= st.nextLog) { st.nextLog = Math.floor(st.D / 0.5) * 0.5 + 0.5; st.log.push([+st.D.toFixed(2), c.ROP * (1 + NS.g(0.05)), st.W + NS.g(1), c.T * (1 + NS.g(0.03)), c.MSE]); if (st.log.length > 400) st.log.shift(); }
        wearLook();
      }
      if (st.sweep) { const s = st.sweep; s.t += dt; if (s.t > 1.6 && Math.abs(st.W - s.W) < 2) { record(); s.W += 20; s.t = 0; if (s.W > 240) { st.sweep = null; X.note("WOB авто-шатлал дууслаа"); summarize(); } else X.setParam("wob", s.W); } }
      if (st.pull) { const p = st.pull; p.t += dt; p.y = (p.t < 2 ? ease(p.t / 2) : p.t < 4 ? 1 : 1 - ease((p.t - 4) / 1.5)) * 3.6;
        if (p.t >= 2 && !p.shown) { p.shown = true; const g = grade(), cost = (+X.p.cb + +X.p.cr * (st.tb + +X.p.tt + st.D / 27 * 0.1)) / st.D; st.runs.push({ D: st.D, tb: st.tb, w: st.w, cost }); dull.mesh.visible = true; setS(dull, ["IADC dull: " + g, "ΔD " + nf(st.D, 1) + " м · " + nf(cost, 0) + " $/м"]); X.note(`Хошуу: ${nf(st.D, 1)} м, ${nf(st.tb, 1)} ц, IADC ${g}`);
          X.result(`Хошуу гаргав: өрөмдсөн ΔD = <b>${nf(st.D, 1)} м</b>, ёроолд t<sub>b</sub> = ${nf(st.tb, 1)} ц, элэгдэл <b>${nf(st.w, 1)}/8</b> (IADC ${g}). Метрийн өртөг C = (C<sub>b</sub> + C<sub>r</sub>·(t<sub>b</sub> + t<sub>t</sub> + t<sub>c</sub>))/ΔD = (${X.p.cb} + ${X.p.cr}·(${nf(st.tb, 1)} + ${X.p.tt} + ${nf(st.D / 27 * 0.1, 2)}))/${nf(st.D, 1)} = <b>${nf(cost, 0)} $/м</b>. Богино ажилласан хошууны буулгах-өргөх хугацаа өртгийг давамгайлна.`); X.step(5); }
        if (p.t >= 5.5) { st.pull = null; st.w = 0; st.worn = false; st.D = 0; st.tb = 0; st.nextLog = 0.5; st.log = []; wearLook(); X.note("Шинэ хошуу суулгав"); } }
      st.ang += dt * st.Nr / 60 * TAU * (st.drill && c.ss ? (0.6 + 0.8 * Math.max(0, Math.sin(st.ang * 0.15))) : 1);
      strG.rotation.y = st.ang; mot.rotation.y = st.ang * 0.3;
      place();
      // үртэс: цагираг зайгаар дээш, ирмэгээр гадагш
      const flow = on ? clamp(c.ROP / 20, 0.15, 1) : 0, vis = (st.D % 8) * 0.5, bottom = BH - vis;
      for (let i = 0; i < cutP.n; i++) { if (flow <= 0) { cutP.set(i, 0, -50, 0, 0); continue; } const u = ((st.ang * 0.05 + i / cutP.n) % 1), a = i * 2.39996, r = 0.75 + 0.25 * ((i * 0.37) % 1);
        const y = lerp(bottom + 0.1, BH + 0.3, Math.min(1, u * 1.3)), out = Math.max(0, u * 1.3 - 1) * 4; cutP.set(i, RX + Math.cos(a) * (r + out), y - out * 0.6, Math.sin(a) * (r + out) * 0.6 + 0.2, (i % 3 ? 0.045 : 0.07) * (u * 1.3 < 1 || out < 1.2 ? 1 : 0), a); }
      cutP.done();
      const tqS = c.T * (st.W > 3 ? 1 : 0) + (st.Nr > 1 ? 1.2 : 0), ssF = st.drill && c.ss ? 1 + 0.15 * Math.sin(st.ang * 0.9) : 1;
      gW.set(lerp(gW.v, st.W + NS.g(0.6), clamp(dt * 5, 0, 1))); gN.set(lerp(gN.v, st.Nr, clamp(dt * 5, 0, 1))); gT.set(lerp(gT.v, tqS * ssF * (1 + NS.g(0.01)), clamp(dt * 5, 0, 1))); gR.set(lerp(gR.v, on ? c.ROP : 0, clamp(dt * 3, 0, 1)));
      setL(lblR, on ? `ROP ${nf(c.ROP, 1)} м/ц · MSE ${nf(c.MSE, 0)} МПа` : st.pull ? "Хошууг гаргаж байна…" : "");
      if (ovG(dt)) drawOv();
    },
    read() {
      const c = cur(), on = st.drill && st.W > 3;
      return [RD("WOB", st.W, "кН", 1), RD("RPM", st.Nr, "эрг/мин", 0), RD("Момент (хошуу)", on ? c.T * (c.ss ? 1 + 0.15 * Math.sin(st.ang * 0.9) : 1) : 0, "кН·м", 2), RD("ROP", on ? c.ROP * (1 + NS.g(0.02)) : 0, "м/ц", 2),
        RD("Өрөмдсөн гүн", st.D, "м", 2), RD("MSE", on ? c.MSE : null, "МПа", 0), RD("Үр ашиг UCS/MSE", on ? c.eff * 100 : null, "%", 1), RD("Хошууны элэгдэл", st.w, "/8", 2),
        RD("Өртөг (энэ горимоор)", on && Number.isFinite(c.cost) ? c.cost : null, "$/м", 0), RD("Founder цэг", c.Wf, "кН", 0), ...(c.ss && on ? [RD("Анхааруулга", "stick-slip ±15 % момент")] : [])];
    },
    busy: () => st.drill || !!st.pull || !!st.dro || !!st.sweep,
    snap: () => ({ D: st.D, w: st.w, tb: st.tb, drill: st.drill, droPts: st.droPts, log: st.log.slice(-120) }),
    load(s) { if (!s) return; st.D = fin(+s.D, 0); st.w = clamp(fin(+s.w, 0), 0, 8); st.tb = fin(+s.tb, 0); st.drill = !!s.drill; st.droPts = s.droPts || null; st.log = s.log || []; st.nextLog = Math.floor(st.D / 0.5) * 0.5 + 0.5; X.act("drill", { n: st.drill ? "Өрөмдөх: зогсоох" : "Өрөмдөх: асаах", on: st.drill }); wearLook(); place(); replot(); drawOv(); },
  };
  return I;
};

/* ======================= hyd — Эргэлдэх системийн гидравлик, хошууны оновчлол, ECD ======================= */
// цооног → багажийн бүрдэл (OD/ID, м): 216 мм-т DP 127×108.6, УБТ 165×71 × 180 м
const HOLE = { 311: { dh: 0.3111, dp: [0.127, 0.1086], dc: [0.2032, 0.0714] }, 216: { dh: 0.2159, dp: [0.127, 0.1086], dc: [0.165, 0.071] }, 152: { dh: 0.1524, dp: [0.0889, 0.0702], dc: [0.1206, 0.0572] } };
const LDC = 180, CD = 0.95;
function reCrit(He) { // Хедстромоор засварласан Бингамын эгзэгтэй Re (Хэнкс)
  if (He < 1e3) return 2100;
  const g = He / 16800; let a = 0, b = 0.999;
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (m / (1 - m) ** 3 > g) b = m; else a = m; }
  const x = (a + b) / 2; return Math.max(2100, He / (8 * x) * (1 - 4 * x / 3 + x ** 4 / 3));
}
function bSec(Q, rho, mu, ty, L, d, dp) { // Бингам: яндан (dp == null) эсвэл цагираг зай
  const ann = dp != null, A = ann ? Math.PI / 4 * (d * d - dp * dp) : Math.PI / 4 * d * d, v = Q / A, de = ann ? d - dp : d, dR = ann ? 0.816 * de : d;
  const Re = rho * v * dR / mu, He = rho * ty * dR * dR / (mu * mu), Rc = reCrit(He);
  const lam = ann ? (48 * mu * v * L / (de * de) + 6 * ty * L / de) : (32 * mu * v * L / (d * d) + 16 * ty * L / (3 * d));
  let dpv = lam, turb = false;
  if (Re >= Rc) { const f = 0.0791 / Re ** 0.25, t = 2 * f * rho * v * v * L / dR; dpv = Math.max(t, lam); turb = true; }
  return { v, Re, Rc, He, dp: dpv / 1e6, turb, de };
}
function hydCalc(o) {
  const H = HOLE[o.hole] || HOLE[216], Q = o.Q / 1000, rho = o.rho, mu = o.pv / 1000, ty = o.yp, L = o.L, Ldc = Math.min(LDC, L - 10), Ldp = L - Ldc;
  const sDP = bSec(Q, rho, mu, ty, Ldp, H.dp[1]), sDC = bSec(Q, rho, mu, ty, Ldc, H.dc[1]);
  const aDP = bSec(Q, rho, mu, ty, Ldp, H.dh, H.dp[0]), aDC = bSec(Q, rho, mu, ty, Ldc, H.dh, H.dc[0]);
  const surf = 0.4 * (o.Q / 30) ** 1.86 * (rho / 1250) ** 0.8 * (o.pv / 18) ** 0.2;
  const dn = o.nz / 32 * 0.0254, An = 3 * Math.PI / 4 * dn * dn, pb = rho * Q * Q / (2 * CD * CD * An * An) / 1e6;
  const vn = CD * Math.sqrt(2 * pb * 1e6 / rho), Abit = Math.PI / 4 * H.dh * H.dh, HHP = pb * Q * 1e3, HSI = HHP / (Abit * 1e4), Fj = rho * Q * vn / 1000;
  const par = surf + sDP.dp + sDC.dp + aDP.dp + aDC.dp, pp = par + pb, pann = aDP.dp + aDC.dp;
  // Мурын үртэсний гулсалт (ds = 6.35 мм, ρc = 2600) — DP-ийн цагираг зай
  const va = aDP.v, mua = (mu + ty * aDP.de / (8 * Math.max(va, 0.01))) * 1000, din = 0.25, rp = rho / 119.83, dr = (2600 - rho) / 119.83;
  let vs = 2.90 * din * dr ** 0.667 / (rp ** 0.333 * mua ** 0.333), Rep = 928 * rp * vs * din / mua;
  if (Rep > 300) vs = 1.54 * Math.sqrt(din * dr / rp); else if (Rep < 3) vs = 82.87 * din * din * dr / mua;
  vs *= 0.3048; const Rt = 1 - vs / Math.max(va, 1e-3);
  const Ca = clamp(o.rop / 3600 * Abit / (Q * Math.max(Rt, 0.1)), 0, 0.15), rhoE = rho + Ca * (2600 - rho);
  const ECD = rhoE + pann * 1e6 / (GR * L), fracE = o.fg * 1000 / GR;
  return { H, Q, sDP, sDC, aDP, aDC, surf, pb, vn, HHP, HSI, Fj, par, pp, pann, va, vs, Rt, Ca, rhoE, ECD, fracE, An, Abit, pct: pb / pp, Ldp, Ldc, mua };
}
DR.hyd = (X) => {
  const NS = noiser(3301);
  const P = (q) => ({ L: +X.p.L, hole: num(X.p.hole, 216), Q: q ?? +X.p.q, rho: +X.p.rho, pv: +X.p.pv, yp: +X.p.yp, nz: +X.p.nz, fg: +X.p.fg, rop: +X.p.rop });
  /* ---- 3D: тунгалаг эргэлдэх стенд ---- */
  const AX = -2.6, AZ = 0, TH = 8.4, RO = 0.78, RI = 0.4;
  const base = X.rbox(2.4, 0.3, 2.4, 0.06, "#334155", { r: 0.5 }); X.add(base, AX, 0, AZ);
  const tubeG = new T.Group(); X.add(tubeG, AX, 0.3, AZ);
  const acr = new T.Mesh(new T.CylinderGeometry(RO, RO, TH, 40, 1, true), X.glass()); acr.geometry.translate(0, TH / 2, 0); acr.renderOrder = 2; tubeG.add(acr);
  X.tag(acr, "Тунгалаг акрил цагираг зай (масштабтай загвар): дотор яндан эргэлдэнэ, үртэс дээш зөөгдөнө");
  const mudM = own(X, "#9b7b55", { op: 0.32, r: 0.3 }), mudA = new T.Mesh(new T.CylinderGeometry(RO - 0.03, RO - 0.03, TH - 0.1, 36, 1, true), mudM); mudA.geometry.translate(0, (TH - 0.1) / 2, 0); mudA.renderOrder = 1; tubeG.add(mudA);
  [0, TH].forEach((y) => { const f = X.cyl(RO + 0.14, RO + 0.14, 0.22, "#64748b", { m: 0.7, r: 0.3 }); f.position.y = y - 0.11; tubeG.add(f); });
  const inner = new T.Group(); tubeG.add(inner);
  const ip = X.cyl(RI, RI, TH - 0.6, "#a8a29e", { m: 0.85, r: 0.25, seg: 24 }); ip.position.y = 0.6; inner.add(ip);
  const strp = X.box(0.04, TH - 0.6, 0.04, "#facc15"); strp.position.set(RI, 0.6, 0); inner.add(strp);
  const bitS = X.cyl(0.62, 0.5, 0.45, "#374151", { m: 0.6, r: 0.35 }); bitS.position.y = 0.18; inner.add(bitS);
  X.tag(ip, "Дотор яндан (өрмийн яндан/УБТ-ийн загвар) — 60 эрг/мин эргэлдэнэ");
  const jetM = basic(X, { c: "#c9a77a", op: 0.55, add: false }), jets = [];
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3, j = new T.Mesh(new T.ConeGeometry(0.08, 0.5, 10, 1, true), jetM); j.position.set(Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3); j.rotation.x = Math.PI; inner.add(j); jets.push(j); }
  X.tag(bitS, "Хошуу ба 3 хошууны цорго (nozzle) — тийрэлт ёроолыг цэвэрлэнэ");
  // шавар, үртэс бөөмс
  const mudP = particles(X, tubeG, 70, "#b08d5e", { geo: new T.SphereGeometry(1, 6, 4), mat: own(X, "#b08d5e", { op: 0.6 }) });
  const cutP = particles(X, tubeG, 46, "#7c2d12", { geo: new T.IcosahedronGeometry(1, 0) });
  const bed = X.cyl(RO - 0.05, RO - 0.05, 1, "#7c2d12", { r: 0.95, seg: 32 }); bed.position.y = 0.02; bed.scale.y = 0.001; tubeG.add(bed); X.tag(bed, "Үртэсний хуримтлал (cuttings bed) — зөөлт хүрэлцэхгүй");
  const pts = [0.25, 0.5, 0.75].map((f) => { const s = X.box(0.22, 0.22, 0.22, "#0ea5e9", { m: 0.3 }); s.position.set(RO + 0.1, TH * f, 0); tubeG.add(s); X.tag(s, "Цагираг зайн даралтын мэдрэгч"); return s; });
  shadow(tubeG);
  // насос, сав, стояк, манометр
  const pump = triplex(X, { s: 0.9 }); X.add(pump.g, 2.0, 0, -2.0, 0); X.tag(pump.mod, "Триплекс шаврын насос (ханцуй 160 мм, L_s = 305 мм, η_v = 0.95)");
  const tank = mudTank(X, 3.0, 1.0, 1.6, "#9b7b55"); X.add(tank.g, 3.4, 0.05, 1.3); tank.set(0.7); X.tag(tank.g.children[0], "Шаврын сав");
  const SPX = -0.6, SPZ = -1.4; X.add(X.cyl(0.07, 0.07, 9.4, "#64748b", { m: 0.6 }), SPX, 0, SPZ); X.tag(X.add(X.box(0.1, 0.1, 0.1, "#475569"), SPX, 6.0, SPZ), "Стояк (standpipe)");
  X.add(X.tube([[3.2, 0.7, -2.0], [1.0, 0.25, -1.7], [SPX, 0.2, SPZ]], 0.07, "#64748b", { seg: 20 }), 0, 0, 0);
  X.add(X.tube([[SPX, 9.4, SPZ], [SPX - 0.6, 9.9, SPZ + 0.4], [AX + 0.3, 9.6, AZ - 0.2], [AX, 9.0, AZ]], 0.08, "#111827", { seg: 24 }), 0, 0, 0);
  X.add(X.tube([[AX + RO, TH - 0.4, AZ], [AX + 2.6, TH - 1.4, AZ + 0.6], [2.4, 1.8, 1.3], [2.6, 1.1, 1.3]], 0.1, "#94a3b8", { seg: 30 }), 0, 0, 0);
  const pg = gauge(X, { r: 0.6, max: 35, major: 5, minor: 1, unit: "МПа", title: "стояк", red: [30, 35], fsz: 36 }); X.add(pg.g, SPX, 7.0, SPZ + 0.2); X.tag(pg.g, "Стоякийн (насосны) даралтын манометр");
  const scr = X.screen(2.4, 1.2, { px: 420, bg: "#0b1a12", fg: "#7dffb2", align: "left" }); X.add(scr.mesh, 0.9, 3.6, -1.6); X.add(X.rbox(2.6, 1.4, 0.1, 0.04, "#111827"), 0.9, 2.9, -1.7); X.tag(scr.mesh, "Даралт/зарцуулалтын бүртгэгч");
  X.label("Тунгалаг цагираг зай", [AX, TH + 1.0, AZ]); X.label("Насос", [2.0, 1.6, -2.0]);
  const lblP = X.label("", [AX + 1.3, 1.0, AZ + 0.5], { cls: "big" });
  const ov = X.overlay({ title: "Цооногийн бүдүүвч ба хошуу", w: 300, h: 330 }), ovG = gate(6);

  /* ---- төлөв ---- */
  const st = { pump: false, f: 0, ph: 0, ang: 0, bed: 0, sweep: null, my: 0, cy: 0 };
  const C = () => hydCalc(P());
  const mudHexH = () => mix("#a68b67", "#6f7275", (+X.p.rho - 1000) / 1000);
  function chartSet() {
    const k = X.p.plot;
    if (k === "ecd") X.chartCfg({ x: "Гүн, м", y: "Эквивалент нягт, кг/м³", type: "line", series: [{ n: "ECD", c: "#e11d48" }, { n: "ρ (статик)", c: "#2563eb" }, { n: "Ан цавшилт", c: "#7c3aed" }, { n: "Сүвийн даралт (жишээ 1080)", c: "#16a34a" }], lines: [] });
    else X.chartCfg({ x: "Q, л/с", y: "Даралт, МПа", type: "both", series: [{ n: "Насос (стояк) p", c: "#2563eb" }, { n: "Хошуун дээрх Δp_b", c: "#e11d48" }, { n: "Паразит алдагдал", c: "#f59e0b" }, { n: "Хэмжилт p", c: "#0f172a" }], lines: [{ y: +X.p.plim, n: "насосны хязгаар", c: "#dc2626" }] });
    replot();
  }
  function replot() {
    const k = X.p.plot, c = C();
    if (k === "bars") { X.bars([["Гадаргын шугам", +c.surf.toFixed(2), "#94a3b8"], ["Өрмийн яндан", +c.sDP.dp.toFixed(2), "#2563eb"], ["УБТ", +c.sDC.dp.toFixed(2), "#0891b2"], ["Хошуу", +c.pb.toFixed(2), "#e11d48"], ["Цагираг (УБТ)", +c.aDC.dp.toFixed(2), "#f59e0b"], ["Цагираг (яндан)", +c.aDP.dp.toFixed(2), "#16a34a"]]); X.chartCfg({ x: "Хэсэг", y: "Δp, МПа" }); return; }
    X.bars(null);
    if (k === "ecd") {
      const E = [], R = [], Fr = [], Po = [], fgE = c.fracE;
      for (let z = 100; z <= +X.p.L; z += Math.max(50, +X.p.L / 30)) { const zz = Math.min(z, +X.p.L), fDC = Math.max(0, zz - c.Ldp) / Math.max(1, c.Ldc), fDP = Math.min(zz, c.Ldp) / Math.max(1, c.Ldp);
        const pa = c.aDP.dp * fDP + c.aDC.dp * fDC; E.push([zz, +(c.rhoE + pa * 1e6 / (GR * zz)).toFixed(1)]); R.push([zz, +X.p.rho]); Fr.push([zz, +fgE.toFixed(0)]); Po.push([zz, 1080]); }
      X.plotSet(0, E); X.plotSet(1, R); X.plotSet(2, Fr); X.plotSet(3, Po); return;
    }
    const A = [], B = [], Pp = [];
    for (let q = 10; q <= 50; q += 2) { const h = hydCalc(P(q)); A.push([q, +h.pp.toFixed(2)]); B.push([q, +h.pb.toFixed(2)]); Pp.push([q, +h.par.toFixed(2)]); }
    X.plotSet(0, A); X.plotSet(1, B); X.plotSet(2, Pp); X.plotSet(3, X.rows.map((r) => [r[0], r[5]]));
    X.chartCfg({ lines: [{ y: +X.p.plim, n: "насосны хязгаар", c: "#dc2626" }, { x: +X.p.q, n: "Q", c: "#64748b" }] });
  }
  function record() {
    if (!st.pump) { X.note("Насосыг асааж урсгал тогтворжсоны дараа бүртгэнэ", true); return false; }
    const c = C(), n = (v) => v * (1 + NS.g(0.01));
    X.row([+X.p.q, +n(c.sDP.dp).toFixed(2), +n(c.sDC.dp).toFixed(2), +n(c.pb).toFixed(2), +n(c.pann).toFixed(2), +n(c.pp).toFixed(2), +c.HSI.toFixed(2), +c.ECD.toFixed(0), +c.va.toFixed(2)]);
    X.step(0); const R = X.rows; if (new Set(R.map((r) => r[0])).size >= 3) X.step(1); if (R.length >= 2) X.step(2);
    replot(); conclude(c); return true;
  }
  function conclude(c) {
    const ok = c.pp <= +X.p.plim, ecdOK = c.ECD < c.fracE, rtOK = c.Rt >= 0.5 && c.va >= 0.5;
    if (c.ECD) X.step(4); if (c.Rt) X.step(5);
    X.result(`Q = ${X.p.q} л/с: насосны даралт <b>${nf(c.pp, 2)} МПа</b> ${ok ? "≤" : "&gt;"} ${X.p.plim} МПа; хошуун дээр Δp<sub>b</sub> = <b>${nf(c.pb, 2)} МПа (${nf(c.pct * 100, 0)} %)</b> — HHP-ийн оновчлолд ≈ 65 %, цохилтын хүчинд ≈ 48 %. ` +
      `v<sub>n</sub> = ${nf(c.vn, 0)} м/с, HSI = <b>${nf(c.HSI, 2)} кВт/см²</b> (${nf(c.HSI / 0.1156, 1)} hp/in²), F<sub>j</sub> = ${nf(c.Fj, 2)} кН. ` +
      `Цагираг зайн алдагдал ${nf(c.pann, 2)} МПа → <b>ECD = ${nf(c.ECD, 0)} кг/м³</b> (үртэс ${nf(c.Ca * 100, 2)} % тооцсон) ${ecdOK ? "&lt;" : "≥"} ан цавшилтын EMW ${nf(c.fracE, 0)} кг/м³${ecdOK ? "" : " — <b>шингэн алдагдах аюултай!</b>"}. ` +
      `v<sub>a</sub> = ${nf(c.va, 2)} м/с, Мурын гулсалт v<sub>s</sub> = ${nf(c.vs, 3)} м/с → R<sub>t</sub> = <b>${nf(c.Rt, 2)}</b> ${rtOK ? "— зөөлт хангалттай" : "— <b>үртэс хуримтлагдана</b> (Q эсвэл YP-ийг өсгөх)"}. ` +
      `Горим: яндан ${c.sDP.turb ? "турбулент" : "ламинар"} (Re = ${nf(c.sDP.Re, 0)}, Re<sub>кр</sub> = ${nf(c.sDP.Rc, 0)}), УБТ-ийн цагираг ${c.aDC.turb ? "<b>турбулент — ханын эвдрэл</b>" : "ламинар"}.`);
  }
  function optimise() {
    const pl = +X.p.plim, p0 = P(), q1 = 20, q2 = 40, a = hydCalc(Object.assign({}, p0, { Q: q1 })).par, b = hydCalc(Object.assign({}, p0, { Q: q2 })).par;
    const m = Math.log(b / a) / Math.log(q2 / q1), k = a / q1 ** m;
    let Qo = Math.round(clamp((pl / ((m + 1) * k)) ** (1 / m), 10, 50));
    const par = hydCalc(Object.assign({}, p0, { Q: Qo })).par, pbT = pl - par;
    if (pbT <= 0.5) { X.note("Паразит алдагдал насосны хязгаараас их — хошуун дээр даралт үлдэхгүй (Q-г бууруулах)", true); return; }
    const An = Qo / 1000 * Math.sqrt(+X.p.rho / (2 * pbT * 1e6)) / CD, dn = Math.sqrt(4 * An / (3 * Math.PI)), raw = dn / 0.0254 * 32;
    let n32 = clamp(Math.floor(raw), 8, 16); if (hydCalc(Object.assign({}, p0, { Q: Qo, nz: n32 })).pp > pl) n32 = clamp(Math.ceil(raw), 8, 16);
    while (Qo < 50 && hydCalc(Object.assign({}, p0, { Q: Qo + 1, nz: n32 })).pp <= pl) Qo++; // дискрет хошуунд Q-г хязгаар хүртэл
    X.setParam("q", Qo); X.setParam("nz", n32); replot(); X.step(3);
    const c = C(); X.note(`Оновчлол: паразит ∝ Q^${nf(m, 2)} → Δp_b = m/(m+1)·p = ${nf(m / (m + 1) * 100, 0)} %; Q = ${Qo} л/с, хошуу 3×${n32}/32″ (Δp_b ${nf(c.pb, 1)} МПа, HHP ${nf(c.HHP, 0)} кВт)`);
    if (st.pump) conclude(c);
  }
  function drawOv(c) {
    const g = ov.ctx, W = ov.W, H = ov.H; g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
    const x0 = 70, y0 = 30, h = H - 84, Lt = +X.p.L, sy = (z) => y0 + z / Lt * h, mx = Math.max(c.sDP.dp, c.sDC.dp, c.aDP.dp, c.aDC.dp, 0.01);
    const hc = (v) => mix("#1e3a8a", "#ef4444", v / mx);
    txt(g, "Δp-ээр будсан", x0, 14, { f: F(11, 800), c: "#e2e8f0", a: "center" });
    g.fillStyle = hc(c.aDP.dp); g.fillRect(x0 - 26, sy(0), 52, sy(c.Ldp) - sy(0)); g.fillStyle = hc(c.aDC.dp); g.fillRect(x0 - 26, sy(c.Ldp), 52, sy(Lt) - sy(c.Ldp));
    g.fillStyle = hc(c.sDP.dp); g.fillRect(x0 - 9, sy(0), 18, sy(c.Ldp) - sy(0)); g.fillStyle = hc(c.sDC.dp); g.fillRect(x0 - 13, sy(c.Ldp), 26, sy(Lt) - sy(c.Ldp));
    g.fillStyle = "#fbbf24"; g.beginPath(); g.moveTo(x0 - 16, sy(Lt)); g.lineTo(x0 + 16, sy(Lt)); g.lineTo(x0, sy(Lt) + 10); g.fill();
    const lab = (t, y, cc) => txt(g, t, x0 + 32, y, { f: F(10, 700), c: cc || "#e2e8f0" });
    lab(`яндан ${nf(c.sDP.dp, 2)} МПа ${c.sDP.turb ? "Т" : "Л"}`, sy(c.Ldp * 0.3)); lab(`цагираг ${nf(c.aDP.dp, 2)} ${c.aDP.turb ? "Т" : "Л"}`, sy(c.Ldp * 0.6));
    lab(`УБТ ${nf(c.sDC.dp, 2)} · цаг. ${nf(c.aDC.dp, 2)}`, sy(c.Ldp) + 8); lab(`хошуу ${nf(c.pb, 2)} МПа`, sy(Lt) + 2, "#fca5a5");
    // хошууны ойрын зураг
    const cx = W - 62, cy = 92, R = 44; g.fillStyle = "#334155"; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + st.ang * 0.2, nx = cx + Math.cos(a) * 22, ny = cy + Math.sin(a) * 22, rr2 = 3 + +X.p.nz * 0.35; g.fillStyle = "#0f172a"; g.beginPath(); g.arc(nx, ny, rr2, 0, TAU); g.fill();
      if (st.pump) { g.fillStyle = `rgba(201,167,122,${0.35 + 0.3 * Math.sin(st.ph * 3 + k)})`; g.beginPath(); g.arc(nx, ny, rr2 * 0.8, 0, TAU); g.fill(); } }
    txt(g, `3×${X.p.nz}/32″`, cx, cy + R + 12, { f: F(11, 800), c: "#fde68a", a: "center" });
    txt(g, `v_n ${nf(c.vn, 0)} м/с`, cx, cy + R + 28, { f: F(10, 700), c: "#e2e8f0", a: "center" });
    txt(g, `HSI ${nf(c.HSI, 2)} кВт/см²`, cx, cy + R + 44, { f: F(10, 700), c: "#e2e8f0", a: "center" });
    txt(g, `F_j ${nf(c.Fj, 2)} кН`, cx, cy + R + 60, { f: F(10, 700), c: "#e2e8f0", a: "center" });
    const okE = c.ECD < c.fracE; txt(g, `ECD ${nf(c.ECD, 0)} / ан цав ${nf(c.fracE, 0)}`, W / 2, H - 26, { f: F(12, 800), c: okE ? "#86efac" : "#f87171", a: "center" });
    txt(g, `p = ${nf(c.pp, 2)} МПа · хошуу ${nf(c.pct * 100, 0)} % · R_t ${nf(c.Rt, 2)}`, W / 2, H - 9, { f: F(11, 800), c: c.pp > +X.p.plim ? "#f87171" : "#fde047", a: "center" });
  }
  const I = {
    title: "Өрөмдлөгийн гидравлик: даралтын алдагдал, хошууны цоргоны оновчлол, ECD, үртэс зөөх",
    goal: "Эргэлдэх системийн хэсэг бүрийн (гадаргын шугам, өрмийн яндан, УБТ, хошуу, цагираг зай) <b>даралтын алдагдлыг</b> Бингамын загвараар тооцож насосны даралттай тулгах; хошууны хошууг (nozzle) сонгож <b>гидравлик чадал / тийрэлтийн цохилтын хүч</b>-ийг оновчлох; <b>эквивалент эргэлдэх нягт (ECD)</b>-ийг давхаргын ан цавшилтын даралттай харьцуулж, цагираг зайн хурд үртэс зөөхөд хүрэлцэх эсэхийг үнэлэх.",
    kit: ["Тунгалаг яндантай эргэлдэх стенд (дотор яндан эргэдэг цагираг зай)", "Триплекс насос, зарцуулалт хэмжигч", "Даралтын мэдрэгч (стояк, хошууны өмнө/хойно, цагираг зайн дагуу)", "Солигддог хошуу 3 × (7–16)/32″", "Шаврын сав", "Өрмийн шингэн (PV, YP мэдэгдэх)"],
    theory: "<p><b>Хурд</b> v = Q/A. <b>Яндан (Бингам)</b>: Re = ρ·v·d/μ<sub>p</sub>; эгзэгтэй Re ≈ 2100-г Хедстромын тоо He = ρ·τ<sub>y</sub>·d²/μ<sub>p</sub>²-ээр засварлана (Хэнкс). Ламинар: Δp = 32·μ<sub>p</sub>·v·L/d² + 16·τ<sub>y</sub>·L/(3d). Турбулент: f = 0.0791/Re<sup>0.25</sup> (Фаннинг), Δp = 2·f·ρ·v²·L/d.</p>" +
      "<p><b>Цагираг зай</b>: d<sub>e</sub> = d<sub>h</sub> − d<sub>p</sub>; ламинар Δp = 48·μ<sub>p</sub>·v·L/d<sub>e</sub>² + 6·τ<sub>y</sub>·L/d<sub>e</sub>; турбулентад 0.816·d<sub>e</sub>-г хэрэглэнэ.</p>" +
      "<p><b>Хошуу</b>: Δp<sub>b</sub> = ρ·Q²/(2·C<sub>d</sub>²·A<sub>n</sub>²), C<sub>d</sub> = 0.95; тийрэлтийн хурд v<sub>n</sub> = C<sub>d</sub>·√(2Δp<sub>b</sub>/ρ); гидравлик чадал HHP<sub>b</sub> = Δp<sub>b</sub>·Q; HSI = HHP<sub>b</sub>/A<sub>bit</sub>; цохилтын хүч F<sub>j</sub> = ρ·Q·v<sub>n</sub>.</p>" +
      "<p><b>Оновчлол</b>: паразит алдагдал ∝ Q<sup>n</sup> (n ≈ 1.75–1.86) үед хамгийн их HHP — Δp<sub>b</sub> = n/(n+1)·p<sub>p</sub> ≈ 65 %, хамгийн их цохилтын хүч — ≈ 48 %.</p>" +
      "<p><b>ECD</b> = ρ + Δp<sub>ann</sub>/(g·TVD) (үртэсний ачааллыг нэмж). <b>Мурын</b> гулсалтын хурд v<sub>s</sub> ба цагираг зайн хурд v<sub>a</sub>-аас зөөлтийн харьцаа R<sub>t</sub> = 1 − v<sub>s</sub>/v<sub>a</sub> ≥ 0.5; ердийн шаардлага v<sub>a</sub> ≥ 0.6–1.0 м/с.</p>",
    safety: "Насосны дээд даралт, ханцуйн зөвшөөрөгдөх даралтыг хэтрүүлэхгүй; ECD нь ан цавшилтын градиентаас давбал шингэн алдагдана; өндөр даралтын шугамын холбоосыг шалгах.",
    steps: ["Цооногийн бүтэц, шаврын шинж (ρ, PV, YP)-ийг оруулна", "Зарцуулалтыг шатлан өөрчилж стоякийн даралтыг бүртгэнэ", "Хэсэг бүрийн даралтын алдагдлыг тооцоолж хэмжилттэй тулгана", "Хошууны диаметрийг сольж хошуун дээрх даралтын хувь, HSI, цохилтын хүчийг харьцуулна", "ECD-г ан цавшилтын градиенттай харьцуулна", "Цагираг зайн хурд, үртэс зөөлтийн харьцааг шалгана"],
    params: [
      { k: "L", n: "Гүн (TVD)", u: "м", min: 500, max: 4000, step: 50, v: 2500 },
      { k: "hole", n: "Цооногийн диаметр", opts: [[311, "311 мм (12¼″)"], [216, "216 мм (8½″)"], [152, "152 мм (6″)"]], v: 216 },
      { k: "q", n: "Зарцуулалт Q", u: "л/с", min: 10, max: 50, step: 1, v: 28 },
      { k: "rho", n: "Шаврын нягт ρ", u: "кг/м³", min: 1000, max: 2000, step: 10, v: 1250 },
      { k: "pv", n: "Пластик зуурамтгай PV", u: "мПа·с", min: 5, max: 50, step: 1, v: 18 },
      { k: "yp", n: "Урсалтын хязгаар YP", u: "Па", min: 1, max: 20, step: 0.5, v: 7 },
      { k: "nz", n: "Хошуу 3× (1/32″)", u: "/32″", min: 8, max: 16, step: 1, v: 12 },
      { k: "plim", n: "Насосны даралтын хязгаар", u: "МПа", min: 15, max: 35, step: 0.5, v: 21 },
      { k: "fg", n: "Ан цавшилтын градиент", u: "кПа/м", min: 13, max: 20, step: 0.1, v: 16.5 },
      { k: "rop", n: "Өрөмдлөгийн хурд ROP", u: "м/ц", min: 5, max: 40, step: 1, v: 15 },
      { k: "plot", n: "График", opts: [["q", "Даралт – Q"], ["bars", "Хэсгийн алдагдал (багана)"], ["ecd", "ECD – гүн"]], v: "q" },
    ],
    actions: [{ k: "pump", n: "Насос: асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "opt", n: "Хошууг оновчлох (max HHP)", icon: "zap" }, { k: "sweep", n: "Q-г шатлах", icon: "shuffle" }],
    chart: { x: "Q, л/с", y: "Даралт, МПа", type: "both", series: [{ n: "Насос (стояк) p", c: "#2563eb" }, { n: "Хошуун дээрх Δp_b", c: "#e11d48" }, { n: "Паразит алдагдал", c: "#f59e0b" }, { n: "Хэмжилт p", c: "#0f172a" }] },
    cols: ["Q, л/с", "Δp яндан", "Δp УБТ", "Δp хошуу", "Δp цагираг", "pнасос, МПа", "HSI", "ECD, кг/м³", "va, м/с"],
    view: { pos: [1.4, 6.2, 17.5], target: [0.2, 4.0, 0] },
    reset() {
      NS.reseed(3301); Object.assign(st, { pump: false, f: 0, bed: 0, sweep: null }); X.clearRows(); X.result(null); X.act("pump", { n: "Насос: асаах", on: false });
      mudM.color.copy(X.col(mudHexH())); tank.setColor(mudHexH()); chartSet(); drawOv(C());
    },
    onParam(k) {
      if (k === "rho") { mudM.color.copy(X.col(mudHexH())); tank.setColor(mudHexH()); }
      if (k === "nz") X.step(3);
      if (k === "plot") chartSet(); else replot();
      const c = C(); if (st.pump && c.pp > +X.p.plim && (k === "q" || k === "nz" || k === "L")) X.note(`Насосны даралт ${nf(c.pp, 1)} МПа > хязгаар ${X.p.plim} МПа — хошуу томруулах эсвэл Q бууруулах`, true);
      drawOv(c);
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "pump") { st.pump = !st.pump; X.act("pump", { n: st.pump ? "Насос: зогсоох" : "Насос: асаах", on: st.pump }); }
      else if (k === "rec") record();
      else if (k === "opt") optimise();
      else if (k === "sweep") { if (st.sweep) return; if (!st.pump) { st.pump = true; X.act("pump", { n: "Насос: зогсоох", on: true }); } st.sweep = { q: 10, t: 0 }; X.setParam("q", 10); replot(); X.note("Q-г 10 → 50 л/с (4 л/с алхам) шатлан бүртгэнэ"); }
    },
    tick(dt) {
      const c = C();
      st.f = lerp(st.f, st.pump ? 1 : 0, clamp(dt * 1.5, 0, 1));
      const spm = c.Q / 0.01747 * 60; st.ph += dt * spm / 60 * TAU * st.f; pump.set(st.ph);
      st.ang += dt * TAU * st.f; inner.rotation.y = st.ang;
      jets.forEach((j) => { j.visible = st.f > 0.05; j.scale.set(1, 0.5 + 1.5 * clamp(c.vn / 120, 0, 1) * st.f, 1); });
      // бөөмс: шавар v_a, үртэс v_a − v_s (харагдах хурд ×0.6)
      const vv = c.va * 0.6 * st.f, vc = Math.max(0, c.va - c.vs) * 0.6 * st.f, bad = c.Rt < 0.5 || c.va < 0.5;
      for (let i = 0; i < mudP.n; i++) { const a = i * 2.39996, r = RI + 0.08 + (RO - RI - 0.14) * ((i * 0.618) % 1); mudP.set(i, Math.cos(a + st.ang * 0.3) * r, ((i / mudP.n) * TH + st.my) % TH, Math.sin(a + st.ang * 0.3) * r, st.f > 0.05 ? 0.035 : 0); }
      st.my = (st.my + vv * dt * 3) % TH; st.cy = (st.cy + vc * dt * 3) % TH;
      if (st.pump && bad) st.bed = Math.min(1.2, st.bed + dt * 0.05); else if (st.pump) st.bed = Math.max(0, st.bed - dt * 0.03);
      bed.scale.y = Math.max(0.001, st.bed);
      for (let i = 0; i < cutP.n; i++) { const a = i * 2.39996 + 1, r = RI + 0.1 + (RO - RI - 0.18) * ((i * 0.37) % 1), y = ((i / cutP.n) * TH + st.cy) % TH, low = bad && i % 3 === 0;
        cutP.set(i, Math.cos(a + st.ang * 0.2) * r, low ? st.bed * 0.9 + 0.05 : y, Math.sin(a + st.ang * 0.2) * r, st.f > 0.05 || st.bed > 0.01 ? 0.05 : 0, y * 3); }
      mudP.done(); cutP.done();
      const pNow = c.pp * st.f; pg.set(lerp(pg.v, pNow * (1 + NS.g(0.004)), clamp(dt * 4, 0, 1)));
      setS(scr, [`Q ${nf(c.Q * 1000 * st.f, 1)} л/с·${nf(spm * st.f, 0)} цох`, `p ${nf(pNow, 2)} МПа·b ${nf(c.pct * 100, 0)}%`, `ECD ${nf(c.ECD, 0)}·va ${nf(c.va, 2)}`]);
      setL(lblP, st.pump ? (bad ? "⚠ Үртэс хуримтлагдаж байна" : `R_t = ${nf(c.Rt, 2)}`) : "");
      if (st.sweep) { const s = st.sweep; s.t += dt; if (s.t > 1.2 && st.f > 0.95) { record(); s.q += 4; s.t = 0; if (s.q > 50) { st.sweep = null; X.note("Q-гийн шатлал дууслаа — параболын өсөлтийг графикаас үзнэ"); } else X.setParam("q", s.q); replot(); } }
      if (ovG(dt)) drawOv(c);
    },
    read() {
      const c = C(), on = st.f > 0.5, n = (v) => on ? v * (1 + NS.g(0.005)) : null;
      return [RD("Стоякийн даралт", n(c.pp), "МПа", 2), RD("Яндан / УБТ", on ? `${nf(c.sDP.dp, 2)} / ${nf(c.sDC.dp, 2)}` : "—", "МПа"), RD("Цагираг зай", n(c.pann), "МПа", 2), RD("Хошуун дээр", on ? `${nf(c.pb, 2)} МПа · ${nf(c.pct * 100, 0)} %` : "—"),
        RD("Тийрэлтийн хурд v_n", on ? c.vn : null, "м/с", 0), RD("HSI", on ? `${nf(c.HSI, 2)} кВт/см² · ${nf(c.HSI / 0.1156, 1)} hp/in²` : "—"), RD("Цохилтын хүч F_j", on ? c.Fj : null, "кН", 2),
        RD("ECD / ан цав EMW", on ? `${nf(c.ECD, 0)} / ${nf(c.fracE, 0)}` : "—", "кг/м³"), RD("Цагираг зайн хурд v_a", on ? c.va : null, "м/с", 2),
        RD("Горим (DP·DC·ann)", `${c.sDP.turb ? "Т" : "Л"}·${c.sDC.turb ? "Т" : "Л"}·${c.aDP.turb ? "Т" : "Л"}/${c.aDC.turb ? "Т" : "Л"}`), RD("Зөөлтийн харьцаа R_t", on ? c.Rt : null, "", 2)];
    },
    busy: () => st.pump || !!st.sweep,
    snap: () => ({ pump: st.pump, bed: st.bed }),
    load(s) { if (!s) return; st.pump = !!s.pump; st.bed = fin(+s.bed, 0); X.act("pump", { n: st.pump ? "Насос: зогсоох" : "Насос: асаах", on: st.pump }); replot(); },
  };
  return I;
};

/* ======================= traj — Чиглэлтэй цооног: төлөвлөлт, MWD, хамгийн бага муруйлтын арга ======================= */
const tvec = (I, A) => [Math.sin(I * D2R) * Math.cos(A * D2R), Math.sin(I * D2R) * Math.sin(A * D2R), Math.cos(I * D2R)]; // N, E, доош
const vang = (t) => { const I = Math.acos(clamp(t[2], -1, 1)) * R2D; let A = Math.atan2(t[1], t[0]) * R2D; if (A < 0) A += 360; return [I, A]; };
function mcStep(md1, I1, A1, md2, I2, A2) { // хамгийн бага муруйлтын арга
  const i1 = I1 * D2R, i2 = I2 * D2R, a1 = A1 * D2R, a2 = A2 * D2R, dm = md2 - md1;
  const b = Math.acos(clamp(Math.cos(i2 - i1) - Math.sin(i1) * Math.sin(i2) * (1 - Math.cos(a2 - a1)), -1, 1)), RF = b < 1e-6 ? 1 : 2 / b * Math.tan(b / 2);
  return { dN: dm / 2 * (Math.sin(i1) * Math.cos(a1) + Math.sin(i2) * Math.cos(a2)) * RF, dE: dm / 2 * (Math.sin(i1) * Math.sin(a1) + Math.sin(i2) * Math.sin(a2)) * RF, dV: dm / 2 * (Math.cos(i1) + Math.cos(i2)) * RF, dls: dm > 0 ? b * R2D * 30 / dm : 0 };
}
function trajPlan(p) {
  const R = 180 * 30 / (Math.PI * p.bur), V = p.tvd, Ht = p.disp, segs = []; let kop = p.kop, th = 0, msg = "";
  const solve = (f) => { let a = 0.05 * D2R, b = 89.9 * D2R; if (f(a) * f(b) > 0) return null; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; } return (a + b) / 2; };
  if (p.prof === "H") {
    kop = V - R; if (kop < 50) msg = "Хэвтээ цооногт TVD − R ≥ 50 м байх ёстой — BUR-ыг өсгөнө";
    else if (Ht < R) msg = `Хэвтээ шилжилт < R = ${nf(R, 0)} м — шилжилтийг нэмэх эсвэл BUR-ыг өсгөнө`;
    else { th = 90; segs.push(["v", kop], ["arc", 0, 90], ["hold", Ht - R]); }
  } else {
    const W = V - kop, two = p.prof === "S" ? 2 : 1;
    const t = W > 0 ? solve((x) => (Ht - two * R * (1 - Math.cos(x))) * Math.cos(x) - (W - two * R * Math.sin(x)) * Math.sin(x)) : null;
    const hold = t != null ? (W - two * R * Math.sin(t)) / Math.cos(t) : -1;
    if (t == null || hold < 0) msg = "Энэ KOP, BUR-аар зорилтод хүрэх траектор байхгүй — KOP-ыг дээшлүүлэх эсвэл BUR-ыг өсгөнө";
    else { th = t * R2D; segs.push(["v", kop], ["arc", 0, th], ["hold", hold]); if (two === 2) segs.push(["arc", th, 0]); }
  }
  const pts = []; let md = 0, I = 0, v = 0, h = 0; pts.push([0, 0, 0, 0]);
  for (const s of segs) {
    if (s[0] === "v" || s[0] === "hold") { const L = s[1], n = Math.max(1, Math.ceil(L / 10)); for (let k = 1; k <= n; k++) { const dl = L / n; md += dl; v += dl * Math.cos(I * D2R); h += dl * Math.sin(I * D2R); pts.push([md, I, v, h]); } }
    else { const I0 = s[1], I1 = s[2], sg = Math.sign(I1 - I0), L = Math.abs(I1 - I0) * D2R * R, n = Math.max(1, Math.ceil(L / 10)), v0 = v, h0 = h, md0 = md;
      for (let k = 1; k <= n; k++) { const Ik = I0 + (I1 - I0) * k / n; v = v0 + sg * R * (Math.sin(Ik * D2R) - Math.sin(I0 * D2R)); h = h0 - sg * R * (Math.cos(Ik * D2R) - Math.cos(I0 * D2R)); md = md0 + L * k / n; I = Ik; pts.push([md, I, v, h]); } }
  }
  return { ok: !msg, msg, R, kop, th, pts, md: md, tgt: [Ht * Math.cos(p.az * D2R), Ht * Math.sin(p.az * D2R), V] };
}
DR.traj = (X) => {
  const NS = noiser(6060), YT = 5.0, MAXS = 240;
  const P = () => ({ tvd: +X.p.tvd, disp: +X.p.disp, az: +X.p.az, kop: +X.p.kop, bur: +X.p.bur, prof: X.p.prof });
  /* ---- 3D: огтлолтой газрын блок ---- */
  const eb = new T.Group(); X.add(eb, 0, 0, 0);
  const plinth = X.rbox(11.6, 0.2, 6.8, 0.05, "#334155", { r: 0.5 }); eb.add(plinth);
  const LAY = ["#d6c49a", "#b6a07a", "#9ca3af", "#a8866a", "#7c8b9a", "#c9b27c"], lays = [];
  for (let i = 0; i < 6; i++) { const m = X.box(11.2, 1, 6.4, own(X, LAY[i], { op: 0.2, r: 0.9 })); m.material.depthWrite = false; m.renderOrder = 1; eb.add(m); lays.push(m); }
  const res = X.box(11.22, 1, 6.42, own(X, "#f59e0b", { op: 0.32, r: 0.7 })); res.material.depthWrite = false; res.renderOrder = 1; eb.add(res); X.tag(res, "Бүтээгдэхүүнт давхарга (коллектор) — зорилтот бүс");
  const grass = X.box(11.2, 0.04, 6.4, own(X, "#65a30d", { op: 0.5, r: 0.9 })); grass.position.y = YT - 0.02; grass.material.depthWrite = false; eb.add(grass);
  X.tag(lays[0], "Огтлолтой газрын загвар (давхаргууд хагас тунгалаг): масштаб нь зорилтын TVD, шилжилтээс автоматаар");
  const rigG = new T.Group(); X.add(rigG, 0, YT, 0); const dk = derrick(X, { H: 1.3, wb: 0.42, wt: 0.14, panels: 6, c: "#d9b23a" }); rigG.add(dk.g);
  rigG.add(X.box(0.7, 0.08, 0.7, "#475569")); X.tag(rigG.children[1], "Өрмийн машин (гадаргын байршил)");
  const wellM = X.mat("#dc2626", { r: 0.4, e: "#7f1d1d" }), cylG = new T.CylinderGeometry(0.045, 0.045, 1, 8); cylG.translate(0, 0.5, 0);
  const wellIM = new T.InstancedMesh(cylG, wellM, MAXS); wellIM.count = 0; wellIM.frustumCulled = false; eb.add(wellIM); X.tag(wellIM, "Бодит цооногийн зам (MWD-ээр)");
  const curSeg = new T.Mesh(cylG, wellM); eb.add(curSeg); curSeg.visible = false;
  const beadIM = new T.InstancedMesh(new T.SphereGeometry(0.03, 8, 6), X.mat("#facc15", { r: 0.4 }), MAXS); beadIM.count = 0; beadIM.frustumCulled = false; eb.add(beadIM); X.tag(beadIM, "Инклинометрийн хэмжилтийн станцууд");
  const planMat = new T.LineDashedMaterial({ color: X.col("#1d4ed8"), dashSize: 0.14, gapSize: 0.09 }); let planLine = null;
  const tgtG = new T.Group(); eb.add(tgtG);
  const tgtD = X.cyl(1, 1, 0.03, own(X, "#ef4444", { op: 0.75, r: 0.4 }), { seg: 40 }); tgtG.add(tgtD); const tgtR = new T.Mesh(new T.TorusGeometry(1, 0.06, 6, 40), X.mat("#b91c1c")); tgtR.rotation.x = Math.PI / 2; tgtG.add(tgtR);
  X.tag(tgtD, "Зорилтот тойрог (радиус R_t — харагдах хэмжээг томруулсан)");
  const mot = new T.Group(); eb.add(mot);
  const mU = X.cyl(0.06, 0.06, 0.32, "#334155", { m: 0.6 }); mU.position.y = -0.32; mot.add(mU);
  const bend = new T.Group(); bend.position.y = -0.32; mot.add(bend); const mL = X.cyl(0.055, 0.06, 0.22, "#475569", { m: 0.6 }); mL.position.y = -0.22; bend.add(mL);
  const mBit = X.sphere(0.075, "#111827", { seg: 12 }); mBit.position.y = -0.24; bend.add(mBit); bend.rotation.z = 0.18;
  X.tag(mU, "Чиглүүлэгч цооногийн хөдөлгүүр (bent housing ≈ 1.5°) + MWD — гулсуулахад tool face-ийн чиглэлд муруйлна (томруулсан)");
  shadow(rigG);
  X.label("Өрмийн машин", [0, YT + 1.7, 0]); const lblT = X.label("Зорилт", tgtG); const lblB = X.label("", mot, { cls: "big" });
  const ov = X.overlay({ title: "MWD: зенит, азимут, tool face", w: 300, h: 250 }), ovG = gate(8);

  /* ---- төлөв ---- */
  let PL = trajPlan(P()), k = 1, ox = 0, oz = 0;
  const st = { md: 0, t: [0, 0, 1], N: 0, E: 0, V: 0, stn: [[0, 0, 0, 0]], sv: [], tan: { N: 0, E: 0, V: 0 }, drill: null, hold: false, auto: false, done: false, mS: 0 };
  const w2s = (N, E, V) => [ox + E * k, YT - V * k, oz - N * k];
  const dm = new T.Object3D();
  function layout() {
    PL = trajPlan(P()); const tg = PL.tgt, Vt = +X.p.tvd;
    k = Math.min(4.3 / (Vt * 1.12), 10.0 / (Math.abs(tg[1]) + 1), 5.8 / (Math.abs(tg[0]) + 1));
    ox = -tg[1] * k / 2; oz = tg[0] * k / 2; rigG.position.set(ox, YT, oz);
    const th = (YT - 0.2) / 6; lays.forEach((m, i) => { m.position.y = 0.2 + i * th; m.scale.y = th - 0.005; });
    const ry = YT - Vt * k; res.position.y = ry - 0.1; res.scale.y = 0.2;
    const tp = w2s(tg[0], tg[1], tg[2]); tgtG.position.set(...tp); const rr = Math.max(+X.p.trad * k, 0.22); tgtD.scale.set(rr, 1, rr); tgtR.scale.set(rr, rr, 1);
    if (X.p.prof === "H") tgtG.quaternion.setFromUnitVectors(UP, _w.set(Math.sin(+X.p.az * D2R), 0, -Math.cos(+X.p.az * D2R))); else tgtG.quaternion.identity();
    if (planLine) { eb.remove(planLine); planLine.geometry.dispose(); }
    const arr = []; for (const p of PL.pts) { const N = p[3] * Math.cos(+X.p.az * D2R), E = p[3] * Math.sin(+X.p.az * D2R); arr.push(...w2s(N, E, p[2])); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(arr.length ? arr : [0, 0, 0, 0, 0, 0], 3)); planLine = new T.Line(g, planMat); planLine.computeLineDistances(); eb.add(planLine);
    redrawWell();
  }
  function redrawWell() {
    const S = st.stn; let n = 0;
    for (let i = 1; i < S.length && n < MAXS; i++) { const a = w2s(S[i - 1][1], S[i - 1][2], S[i - 1][3]), b = w2s(S[i][1], S[i][2], S[i][3]); seg(dm, ...a, ...b); dm.scale.x = dm.scale.z = 1; dm.updateMatrix(); wellIM.setMatrixAt(n++, dm.matrix); }
    wellIM.count = n; wellIM.instanceMatrix.needsUpdate = true;
    let m = 0; for (const s of st.sv) { if (m >= MAXS) break; dm.position.set(...w2s(s.N, s.E, s.V)); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); beadIM.setMatrixAt(m++, dm.matrix); }
    beadIM.count = m; beadIM.instanceMatrix.needsUpdate = true;
    placeMot(st.N, st.E, st.V, st.t);
  }
  const _w = T ? new T.Vector3() : null, DN = T ? new T.Vector3(0, -1, 0) : null;
  function placeMot(N, E, V, t) { mot.position.set(...w2s(N, E, V)); _w.set(t[1], -t[2], -t[0]).normalize(); mot.quaternion.setFromUnitVectors(DN, _w); mot.rotateY(-(+X.p.tf) * D2R); bend.rotation.z = X.p.mode === "slide" ? 0.22 : 0.12; }
  function planNear(N, E, V) { let best = 1e9, bi = 0; const az = +X.p.az * D2R; PL.pts.forEach((p, i) => { const d = Math.hypot(p[3] * Math.cos(az) - N, p[3] * Math.sin(az) - E, p[2] - V); if (d < best) { best = d; bi = i; } }); return { d: best, i: bi }; }
  function frame(t) { const [I, A] = vang(t), a = (I < 0.3 ? 0 : A) * D2R, i = I * D2R; return { h: [Math.cos(i) * Math.cos(a), Math.cos(i) * Math.sin(a), -Math.sin(i)], r: [-Math.sin(a), Math.cos(a), 0] }; }
  function startStand() {
    if (st.drill || st.done) return; if (!PL.ok) { X.note(PL.msg, true); return; }
    const slide = X.p.mode === "slide", t0 = st.t.slice(), f = frame(t0), [I0] = vang(t0);
    let bH, bR; // муруйлт (°/30 м): өндөр тал ба баруун тал руу
    if (slide) { const dls = +X.p.bur + 1, tf = +X.p.tf * D2R; bH = dls * Math.cos(tf) + NS.g(0.1); bR = dls * Math.sin(tf) + NS.g(0.1); }
    else { bH = I0 > 1 ? 0.2 : 0; bR = NS.g(0.3) * Math.sin(I0 * D2R) + (I0 < 1 ? NS.g(0.05) : 0); bH += I0 < 1 ? NS.g(0.05) : 0; }
    const beta = Math.hypot(bH, bR) * D2R, bx = beta > 0 ? [0, 1, 2].map((j) => (bH * f.h[j] + bR * f.r[j]) / Math.hypot(bH, bR)) : [0, 0, 0];
    const t1 = [0, 1, 2].map((j) => t0[j] * Math.cos(beta) + bx[j] * Math.sin(beta)), nn = Math.hypot(...t1); for (let j = 0; j < 3; j++) t1[j] /= nn;
    st.drill = { t: 0, dur: slide ? 1.4 : 0.7, t0, t1, md0: st.md, a: [st.N, st.E, st.V] };
    if (st.md >= PL.kop - 1 && I0 < 1 && !slide && X.p.prof !== "H" && !st.auto) X.note("KOP-оос доош: муруйлтыг эхлүүлэхийн тулд гулсуулах (slide) горимд шилжинэ");
  }
  function endStand() {
    const d = st.drill, [I0, A0] = vang(d.t0), [I1, A1] = vang(d.t1), r = mcStep(d.md0, I0, A0, d.md0 + 30, I1, A1);
    st.md = d.md0 + 30; st.t = d.t1; st.N += r.dN; st.E += r.dE; st.V += r.dV; st.stn.push([st.md, st.N, st.E, st.V]); st.drill = null;
    if (st.auto) survey(true);
    redrawWell();
    const tv = +X.p.tvd;
    if (X.p.prof === "H" ? st.md >= PL.md : st.V >= tv) finish();
    else if (st.auto) { steer(); startStand(); } else if (st.hold) startStand();
  }
  function finish() {
    st.done = true; st.auto = false; X.act("auto", { n: "Авто-жолоодлого: асаах", on: false });
    const tg = PL.tgt, S = st.stn, n = S.length; let hit, dist;
    if (X.p.prof === "H") { dist = Math.hypot(st.N - tg[0], st.E - tg[1], st.V - tg[2]); }
    else { const a = S[n - 2], b = S[n - 1], u = clamp((tg[2] - a[3]) / Math.max(1e-6, b[3] - a[3]), 0, 1); dist = Math.hypot(lerp(a[1], b[1], u) - tg[0], lerp(a[2], b[2], u) - tg[1]); }
    hit = dist <= +X.p.trad; st.miss = dist; X.step(5);
    const sv = st.sv, last = sv[sv.length - 1], tan = st.tan;
    X.note(hit ? `Зорилтод онов: төвөөс ${nf(dist, 1)} м (R = ${X.p.trad} м)` : `Зорилтыг алдав: төвөөс ${nf(dist, 1)} м > R = ${X.p.trad} м`, !hit);
    X.result(`${X.p.prof === "J" ? "J (build-hold)" : X.p.prof === "S" ? "S (build-hold-drop)" : "Хэвтээ"} траектор: KOP ${nf(PL.kop, 0)} м, R = 180·30/(π·BUR) = ${nf(PL.R, 0)} м, налуугийн өнцөг <b>${nf(PL.th, 1)}°</b>, төлөвлөсөн MD ${nf(PL.md, 0)} м. ` +
      `Бодит MD ${nf(st.md, 0)} м, TVD ${nf(st.V, 0)} м, N ${nf(st.N, 1)} / E ${nf(st.E, 1)} м — зорилтын төвөөс <b>${nf(dist, 1)} м</b> → ${hit ? "<b>ОНОВ</b>" : "<b>АЛДАВ</b>"} (R<sub>t</sub> = ${X.p.trad} м). ` +
      (last ? `Хэмжилтээр (хамгийн бага муруйлт) N ${nf(last.N, 1)}, E ${nf(last.E, 1)}, TVD ${nf(last.V, 1)}; шүргэгч (tangential) аргаар N ${nf(tan.N, 1)}, E ${nf(tan.E, 1)}, TVD ${nf(tan.V, 1)} — ялгаа ${nf(Math.hypot(tan.N - last.N, tan.E - last.E, tan.V - last.V), 1)} м. ` : "") +
      `Азимутын ±0.5° алдаа ${nf(+X.p.disp, 0)} м шилжилтэд ≈ ${nf(+X.p.disp * 0.5 * D2R, 1)} м хажуугийн алдаа өгнө — тодорхойгүйн эллипс MD-ийн 0.5–1 %.`);
  }
  function survey(auto) {
    if (st.drill && !auto) { X.note("Хэмжилтийг холболт хийх үед (зогсолтод) авна", true); return; }
    if (st.sv.length && st.sv[st.sv.length - 1].md === st.md) { if (!auto) X.note("Энэ гүнд хэмжилт авсан байна", true); return; }
    const [I, At] = vang(st.t), decl = +X.p.decl, Im = Math.max(0, I + NS.g(0.05)), Amag = ((I < 0.5 ? 0 : At) - decl + NS.g(0.25) + 360) % 360, A = (Amag + decl + 360) % 360, md = st.md * (1 + NS.g(0.0005));
    const pv = st.sv[st.sv.length - 1] || { md: 0, I: 0, A: 0, N: 0, E: 0, V: 0 }, r = mcStep(pv.md, pv.I, pv.A, md, Im, A);
    const s = { md, I: Im, A, N: pv.N + r.dN, E: pv.E + r.dE, V: pv.V + r.dV, dls: r.dls }; st.sv.push(s);
    const dmd = md - pv.md; st.tan.N += dmd * Math.sin(Im * D2R) * Math.cos(A * D2R); st.tan.E += dmd * Math.sin(Im * D2R) * Math.sin(A * D2R); st.tan.V += dmd * Math.cos(Im * D2R);
    X.row([+md.toFixed(1), +Im.toFixed(2), +A.toFixed(1), +s.V.toFixed(1), +s.N.toFixed(1), +s.E.toFixed(1), +r.dls.toFixed(2)]);
    X.step(2); if (st.sv.length >= 2) X.step(3); if (r.dls > 4) X.note(`DLS ${nf(r.dls, 2)}°/30 м > 4 — багажийн ядаргаа, түлхүүрэн ховил үүсэх эрсдэл`, true);
    if (!auto) { redrawWell(); replot(); } else if (st.sv.length % 3 === 0) replot();
  }
  function steer() {
    const sv = st.sv[st.sv.length - 1], pos = sv ? [sv.N, sv.E, sv.V] : [st.N, st.E, st.V]; // жолоодлого MWD-ийн хэмжилтэд тулгуурлана
    const ni = planNear(...pos), j = Math.min(PL.pts.length - 1, ni.i + 9), p = PL.pts[j], az = +X.p.az * D2R;
    const d = [p[3] * Math.cos(az) - pos[0], p[3] * Math.sin(az) - pos[1], p[2] - pos[2]], dn = Math.hypot(...d) || 1; for (let q = 0; q < 3; q++) d[q] /= dn;
    const t = sv ? tvec(sv.I, sv.A) : st.t, c = d[0] * t[0] + d[1] * t[1] + d[2] * t[2], phi = Math.acos(clamp(c, -1, 1)) * R2D;
    if (phi < 0.6) { if (X.p.mode !== "rotate") X.setParam("mode", "rotate"); return; }
    const comp = [d[0] - c * t[0], d[1] - c * t[1], d[2] - c * t[2]], f = frame(t), tf = Math.atan2(comp[0] * f.r[0] + comp[1] * f.r[1] + comp[2] * f.r[2], comp[0] * f.h[0] + comp[1] * f.h[1] + comp[2] * f.h[2]) * R2D;
    X.setParam("mode", "slide"); X.setParam("tf", Math.round(tf)); X.step(4);
  }
  function chartSet() {
    const k2 = X.p.plot;
    if (k2 === "plan") X.chartCfg({ x: "Зүүн E, м", y: "Хойд N, м", type: "line", series: [{ n: "Төлөвлөгөө", c: "#2563eb" }, { n: "Бодит (хэмжилт)", c: "#dc2626" }, { n: "Зорилтын тойрог", c: "#f59e0b" }], lines: [] });
    else if (k2 === "dls") X.chartCfg({ x: "MD, м", y: "DLS, °/30 м", type: "both", series: [{ n: "DLS (хэмжилт)", c: "#dc2626" }, { n: "Төлөвлөсөн BUR", c: "#2563eb" }], lines: [{ y: 4, n: "4°/30 м", c: "#dc2626" }] });
    else X.chartCfg({ x: "Босоо огтлол VS, м", y: "−TVD, м", type: "line", series: [{ n: "Төлөвлөгөө", c: "#2563eb" }, { n: "Бодит (хэмжилт)", c: "#dc2626" }, { n: "Зорилт", c: "#f59e0b" }], lines: [] });
    replot();
  }
  function replot() {
    const k2 = X.p.plot, az = +X.p.az * D2R, vs = (N, E) => N * Math.cos(az) + E * Math.sin(az), pts = PL.pts, step = Math.max(1, Math.floor(pts.length / 150));
    if (k2 === "plan") {
      X.plotSet(0, pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((p) => [+(p[3] * Math.sin(az)).toFixed(1), +(p[3] * Math.cos(az)).toFixed(1)]));
      X.plotSet(1, [[0, 0], ...st.sv.map((s) => [+s.E.toFixed(1), +s.N.toFixed(1)])]);
      const tg = PL.tgt, r = +X.p.trad, C = []; for (let a = 0; a <= 360; a += 15) C.push([+(tg[1] + r * Math.sin(a * D2R)).toFixed(1), +(tg[0] + r * Math.cos(a * D2R)).toFixed(1)]); X.plotSet(2, C);
    } else if (k2 === "dls") { X.plotSet(0, st.sv.map((s) => [+s.md.toFixed(0), +s.dls.toFixed(2)])); X.plotSet(1, [[0, 0], [PL.kop, 0], [PL.kop, +X.p.bur], [PL.md, +X.p.bur]]); }
    else {
      X.plotSet(0, pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((p) => [+p[3].toFixed(1), -+p[2].toFixed(1)]));
      X.plotSet(1, [[0, 0], ...st.sv.map((s) => [+vs(s.N, s.E).toFixed(1), -+s.V.toFixed(1)])]);
      const tg = PL.tgt, r = +X.p.trad; X.plotSet(2, X.p.prof === "H" ? [[+X.p.disp - r, -tg[2]], [+X.p.disp + r, -tg[2]]] : [[+X.p.disp - r, -tg[2]], [+X.p.disp + r, -tg[2]]]);
    }
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, [I, A] = vang(st.t), tf = +X.p.tf; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    const dial = (cx, cy, r, title) => { c.fillStyle = "#111827"; c.beginPath(); c.arc(cx, cy, r + 6, 0, TAU); c.fill(); c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); txt(c, title, cx, cy + r + 18, { f: F(11, 800), c: "#cbd5e1", a: "center" }); };
    // зенит: 0 = доош
    let cx = 52, cy = 70, r = 40; dial(cx, cy, r, "Зенит I");
    for (let a = 0; a <= 90; a += 15) { const q = a * D2R; c.strokeStyle = "#94a3b8"; c.beginPath(); c.moveTo(cx + Math.sin(q) * (r - 8), cy + Math.cos(q) * (r - 8)); c.lineTo(cx + Math.sin(q) * r, cy + Math.cos(q) * r); c.stroke(); }
    c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(I * D2R) * (r - 4), cy + Math.cos(I * D2R) * (r - 4)); c.stroke();
    txt(c, `${nf(I, 2)}°`, cx, cy - 18, { f: F(12, 800), c: "#fde047", a: "center" });
    // азимут (компас)
    cx = 150; dial(cx, cy, r, "Азимут A (жинхэнэ)");
    [["N", 0], ["E", 90], ["S", 180], ["W", 270]].forEach(([s, a]) => txt(c, s, cx + Math.sin(a * D2R) * (r - 10), cy - Math.cos(a * D2R) * (r - 10), { f: F(10, 800), c: s === "N" ? "#f87171" : "#cbd5e1", a: "center" }));
    c.strokeStyle = "#60a5fa"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(A * D2R) * (r - 4), cy - Math.cos(A * D2R) * (r - 4)); c.stroke();
    c.strokeStyle = "rgba(245,158,11,.6)"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(+X.p.az * D2R) * r, cy - Math.cos(+X.p.az * D2R) * r); c.stroke(); c.setLineDash([]);
    txt(c, I < 0.5 ? "—" : `${nf(A, 1)}°`, cx, cy + 14, { f: F(11, 800), c: "#93c5fd", a: "center" });
    // tool face
    cx = 248; dial(cx, cy, r, "Tool face"); txt(c, "HS", cx, cy - r + 9, { f: F(9, 800), c: "#86efac", a: "center" });
    c.strokeStyle = X.p.mode === "slide" ? "#f472b6" : "#64748b"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(tf * D2R) * (r - 4), cy - Math.cos(tf * D2R) * (r - 4)); c.stroke();
    txt(c, `${tf}° ${X.p.mode === "slide" ? "slide" : "rotate"}`, cx, cy + 14, { f: F(10, 800), c: "#f9a8d4", a: "center" });
    const last = st.sv[st.sv.length - 1], np = planNear(st.N, st.E, st.V);
    const L = [`MD ${nf(st.md, 0)} м   TVD ${nf(st.V, 1)} м`, `N ${nf(st.N, 1)}  E ${nf(st.E, 1)}  VS ${nf(st.N * Math.cos(+X.p.az * D2R) + st.E * Math.sin(+X.p.az * D2R), 1)} м`, `Төлөвлөгөөнөөс ${nf(np.d, 1)} м · DLS ${last ? nf(last.dls, 2) : "—"}°/30 м`, PL.ok ? `Төлөв: θ = ${nf(PL.th, 1)}°, MD ${nf(PL.md, 0)} м` : "Төлөвлөгөө боломжгүй!"];
    L.forEach((s, i) => txt(c, s, 12, 160 + i * 21, { f: F(12, 700), c: i === 3 && !PL.ok ? "#f87171" : "#e2e8f0" }));
  }
  const I = {
    title: "Чиглэлтэй өрөмдлөг: инклинометрийн хэмжилт, хамгийн бага муруйлтын арга, траекторын төлөвлөлт",
    goal: "Зорилтот цэгт хүрэх <b>build-and-hold (J)</b> ба <b>S хэлбэрийн</b> траекторыг төлөвлөж (KOP, муруйлтын эрчим, налуугийн өнцөг), өрөмдлөгийн явцад авсан инклинометрийн хэмжилтээс (MD, зенит, азимут) <b>хамгийн бага муруйлтын аргаар</b> TVD, хойд/зүүн шилжилт, dogleg severity (DLS)-ийг тооцоолж, төлөвлөгөөнөөс хазайлт ба зорилтод онох эсэхийг үнэлэх.",
    kit: ["MWD/инклинометр (акселерометр + магнитометр)", "Соронзон бус УБТ", "Гулзгай шилжүүлэгчтэй (bent sub) цооногийн хөдөлгүүр / RSS", "Траекторын программ хангамж", "Цооногийн 3D макет", "Соронзон хазайлтын хүснэгт"],
    theory: "<p><b>Хамгийн бага муруйлтын арга</b> (1→2 станц): dogleg β = acos[cos(I<sub>2</sub> − I<sub>1</sub>) − sin I<sub>1</sub>·sin I<sub>2</sub>·(1 − cos(A<sub>2</sub> − A<sub>1</sub>))]; RF = (2/β)·tan(β/2) (β→0 үед 1); ΔN = (ΔMD/2)(sin I<sub>1</sub> cos A<sub>1</sub> + sin I<sub>2</sub> cos A<sub>2</sub>)·RF; ΔE = (ΔMD/2)(sin I<sub>1</sub> sin A<sub>1</sub> + sin I<sub>2</sub> sin A<sub>2</sub>)·RF; ΔTVD = (ΔMD/2)(cos I<sub>1</sub> + cos I<sub>2</sub>)·RF. <b>DLS</b> = β·30/ΔMD (°/30 м).</p>" +
      "<p><b>Муруйлтын радиус</b> R = 180·30/(π·BUR). <b>Build-and-hold</b>: зорилт (TVD<sub>t</sub>, H<sub>t</sub>)-д налуугийн өнцөг θ-г (H<sub>t</sub> − R(1 − cos θ))·cos θ = (TVD<sub>t</sub> − KOP − R·sin θ)·sin θ тэгшитгэлээс тоон аргаар олно; S хэлбэрт R-ийн оронд 2R (муруйлт ба буулгалт). Хэвтээ цооногт KOP = TVD<sub>t</sub> − R, 90°-д газардана.</p>" +
      "<p><b>Босоо огтлол</b> VS = N·cos Az<sub>t</sub> + E·sin Az<sub>t</sub>. <b>Азимутын засвар</b>: жинхэнэ = соронзон + хазайлт (Монголд ≈ −6°…−10°, IGRF-ээр шалгах) − торын нийлэлт.</p>" +
      "<p><b>Tool face</b>: муруйлт ба эргэлтийн эрчим = DLS·cos TF ба DLS·sin TF / sin I. Гулсуулах (slide) үед хөдөлгүүр ≈ BUR + 1 °/30 м муруйлна, ROP хоёр дахин буурна; эргүүлэх (rotate) үед давхаргын хандлага ≈ 0.2°/30 м ба санамсаргүй ±0.3°/30 м азимутын шилжилт. Тодорхойгүйн эллипс ≈ MD-ийн 0.5–1 %.</p>",
    safety: "DLS 3–4°/30 м-ээс их бол багаж ядрах, түлхүүрэн ховил (key seat) үүсэх, яндангийн элэгдэл өснө; зэргэлдээ цооногтой мөргөлдөх эрсдэлийг (anti-collision) шалгах.",
    steps: ["Гадаргын байршил, зорилтот цэгийн координат, TVD-ийг оруулна", "KOP, муруйлтын эрчим (BUR)-ийг сонгож төлөвлөгөөт траекторыг байгуулна", "30 м тутам инклинометрийн хэмжилт авч зенит, азимутыг бүртгэнэ", "Хамгийн бага муруйлтын аргаар станц бүрийн N, E, TVD, DLS-ийг тооцоолно", "Төлөвлөгөөнөөс хазайлтыг харж tool face-ийг засна", "Зорилтын тойрогт онох эсэхийг шалгана"],
    params: [
      { k: "tvd", n: "Зорилтын TVD", u: "м", min: 1000, max: 3500, step: 50, v: 2200 },
      { k: "disp", n: "Зорилтын хэвтээ шилжилт", u: "м", min: 200, max: 2500, step: 50, v: 900 },
      { k: "az", n: "Зорилтын азимут", u: "°", min: 0, max: 360, step: 1, v: 65 },
      { k: "kop", n: "Муруйлт эхлэх цэг KOP", u: "м", min: 200, max: 1500, step: 50, v: 600 },
      { k: "bur", n: "Муруйлтын эрчим BUR", u: "°/30 м", min: 1, max: 5, step: 0.1, v: 2.5 },
      { k: "prof", n: "Профиль", opts: [["J", "J (build-hold)"], ["S", "S (build-hold-drop)"], ["H", "Хэвтээ"]], v: "J" },
      { k: "trad", n: "Зорилтын радиус", u: "м", min: 10, max: 50, step: 1, v: 25 },
      { k: "tf", n: "Tool face (өндөр талаас)", u: "°", min: -180, max: 180, step: 5, v: 0 },
      { k: "mode", n: "Горим", opts: [["slide", "Гулсуулах (slide)"], ["rotate", "Эргүүлэх (rotate)"]], v: "rotate" },
      { k: "decl", n: "Соронзон хазайлт (жишээ, IGRF-ээр шалгах)", u: "°", min: -15, max: 15, step: 0.5, v: -8 },
      { k: "plot", n: "График", opts: [["vs", "Босоо огтлол VS–TVD"], ["plan", "Төлөвлөгөөт харагдац E–N"], ["dls", "DLS – MD"]], v: "vs" },
    ],
    actions: [{ k: "drill", n: "30 м өрөмдөх (дарж байх)", icon: "play", pri: true, hold: true }, { k: "survey", n: "MWD хэмжилт", icon: "rec" }, { k: "auto", n: "Авто-жолоодлого: асаах", icon: "zap" }, { k: "plan", n: "Төлөвлөгөө шинэчлэх", icon: "reset" }],
    chart: { x: "Босоо огтлол VS, м", y: "−TVD, м", type: "line", series: [{ n: "Төлөвлөгөө", c: "#2563eb" }, { n: "Бодит (хэмжилт)", c: "#dc2626" }, { n: "Зорилт", c: "#f59e0b" }] },
    cols: ["MD, м", "I, °", "A, °", "TVD, м", "N, м", "E, м", "DLS, °/30м"],
    view: { pos: [0.6, 6.4, 11.5], target: [0, 2.7, 0] },
    reset() {
      NS.reseed(6060); Object.assign(st, { md: 0, t: [0, 0, 1], N: 0, E: 0, V: 0, stn: [[0, 0, 0, 0]], sv: [], tan: { N: 0, E: 0, V: 0 }, drill: null, hold: false, auto: false, done: false, miss: null });
      X.clearRows(); X.result(null); X.act("auto", { n: "Авто-жолоодлого: асаах", on: false }); curSeg.visible = false;
      layout(); chartSet(); drawOv(); if (!PL.ok) X.note(PL.msg, true);
    },
    onParam(k2) {
      if (["tvd", "disp", "az", "kop", "bur", "prof", "trad"].includes(k2)) { layout(); X.step(0); X.step(1); if (!PL.ok) X.note(PL.msg, true); if (k2 === "prof" && X.p.prof === "H") X.note(`Хэвтээ: KOP = TVD − R = ${nf(PL.kop, 0)} м (автоматаар)`); }
      if (k2 === "plot" || ["tvd", "disp", "az", "kop", "bur", "prof", "trad"].includes(k2)) chartSet();
      if (k2 === "tf" || k2 === "mode") placeMot(st.N, st.E, st.V, st.t);
      drawOv();
    },
    onAction(k2, down) {
      if (k2 === "drill") { st.hold = !!down; if (down) startStand(); return; }
      if (down === false) return;
      if (k2 === "survey") survey(false);
      else if (k2 === "auto") { if (st.done) { X.note("Цооног зорилтод хүрсэн — «Эхнээс» дарж дахин эхлүүлнэ"); return; } st.auto = !st.auto; X.act("auto", { n: st.auto ? "Авто-жолоодлого: зогсоох" : "Авто-жолоодлого: асаах", on: st.auto }); if (st.auto) { steer(); startStand(); } }
      else if (k2 === "plan") { layout(); chartSet(); X.step(1); X.note(PL.ok ? `Төлөвлөгөө: θ = ${nf(PL.th, 1)}°, R = ${nf(PL.R, 0)} м, MD = ${nf(PL.md, 0)} м` : PL.msg, !PL.ok); }
    },
    tick(dt) {
      const d = st.drill;
      if (d) {
        d.t += dt; const u = clamp(d.t / d.dur, 0, 1), [I0, A0] = vang(d.t0), [I1, A1] = vang(d.t1), r = mcStep(0, I0, A0, 30 * u, lerp(I0, I1, u), I0 < 0.3 ? A1 : lerp(A0, A0 + (((A1 - A0 + 540) % 360) - 180), u));
        const a = w2s(...d.a), b = w2s(d.a[0] + r.dN, d.a[1] + r.dE, d.a[2] + r.dV); seg(curSeg, ...a, ...b); curSeg.visible = true;
        const tt = [0, 1, 2].map((j) => lerp(d.t0[j], d.t1[j], u)); placeMot(d.a[0] + r.dN, d.a[1] + r.dE, d.a[2] + r.dV, tt);
        if (u >= 1) { curSeg.visible = false; endStand(); }
      }
      setL(lblB, st.drill ? `${X.p.mode === "slide" ? "SLIDE TF " + X.p.tf + "°" : "ROTATE"} · MD ${nf(st.md + (st.drill ? 30 * clamp(st.drill.t / st.drill.dur, 0, 1) : 0), 0)} м` : "");
      setL(lblT, st.miss != null ? `Зорилт: ${nf(st.miss, 1)} м` : "Зорилт");
      if (ovG(dt)) drawOv();
    },
    read() {
      const [I0, A0] = vang(st.t), az = +X.p.az * D2R, last = st.sv[st.sv.length - 1], np = planNear(st.N, st.E, st.V), cl = Math.hypot(st.N, st.E); let ca = Math.atan2(st.E, st.N) * R2D; if (ca < 0) ca += 360;
      return [RD("MD", st.md, "м", 0), RD("Зенит I", I0, "°", 2), RD("Азимут A", I0 < 0.3 ? "—" : nf(A0, 1), "°"), RD("TVD", st.V, "м", 1), RD("N / E", `${nf(st.N, 1)} / ${nf(st.E, 1)}`, "м"), RD("Босоо огтлол VS", st.N * Math.cos(az) + st.E * Math.sin(az), "м", 1),
        RD("Хаалт (closure)", cl > 0.5 ? `${nf(cl, 1)} м · ${nf(ca, 1)}°` : "—"), RD("DLS (сүүлийн)", last ? last.dls : null, "°/30 м", 2), RD("Төлөвлөгөөнөөс зай", np.d, "м", 1), RD("Налуугийн өнцөг (төлөв)", PL.ok ? PL.th : null, "°", 1), RD("Төлөвлөсөн нийт MD", PL.ok ? PL.md : null, "м", 0)];
    },
    busy: () => !!st.drill || st.auto,
    snap: () => ({ md: st.md, t: st.t, N: st.N, E: st.E, V: st.V, stn: st.stn, sv: st.sv, tan: st.tan, done: st.done, miss: st.miss }),
    load(s) { if (!s) return; Object.assign(st, { md: fin(+s.md, 0), t: s.t || [0, 0, 1], N: fin(+s.N, 0), E: fin(+s.E, 0), V: fin(+s.V, 0), stn: s.stn || [[0, 0, 0, 0]], sv: s.sv || [], tan: s.tan || { N: 0, E: 0, V: 0 }, done: !!s.done, miss: s.miss ?? null, drill: null }); layout(); replot(); drawOv(); },
  };
  return I;
};

/* ======================= kick — Цооногийн даралтын хяналт: илрүүлэх, хаах, Өрөмчний арга ======================= */
const KW = { cap: { dp: Math.PI / 4 * 0.1086 ** 2, dc: Math.PI / 4 * 0.071 ** 2, cs: Math.PI / 4 * (0.2205 ** 2 - 0.127 ** 2), oh: Math.PI / 4 * (0.2159 ** 2 - 0.127 ** 2), ohc: Math.PI / 4 * (0.2159 ** 2 - 0.165 ** 2) }, stk: 0.01747, Ldc: 180, Qd: 0.030, PI: 2.2e-9, C: 0.15, Kc: 0.246, mig: 0.08 };
DR.kick = (X) => {
  const NS = noiser(9113);
  const pp = () => ({ tvd: +X.p.tvd, shoe: Math.min(+X.p.shoe, +X.p.tvd - 200), rho: +X.p.rho, ki: +X.p.ki, ft: X.p.ft, scr: num(X.p.scr, 30), pscr: +X.p.pscr, frac: +X.p.frac });
  const capA = (z, o) => z < o.shoe ? KW.cap.cs : z > o.tvd - KW.Ldc ? KW.cap.ohc : KW.cap.oh;
  const volS = (o) => KW.cap.dp * (o.tvd - KW.Ldc) + KW.cap.dc * KW.Ldc;
  const volA = (o) => KW.cap.cs * o.shoe + KW.cap.oh * (o.tvd - KW.Ldc - o.shoe) + KW.cap.ohc * KW.Ldc;
  /* ---- 3D: өрмийн шал, BOP, штуцерийн манифольд ---- */
  const BX = -2.2, steelC = "#9ca3af", red = "#c81e1e";
  const cellar = X.box(3.4, 0.1, 3.0, "#57534e", { r: 0.9 }); X.add(cellar, BX, 0, 0); X.tag(cellar, "Худгийн толгой (cellar) ба колонны толгой");
  X.add(X.cyl(0.5, 0.5, 0.6, "#475569", { m: 0.6 }), BX, 0.1, 0);
  const bop = new T.Group(); X.add(bop, BX, 0.7, 0);
  const sp = X.cyl(0.42, 0.42, 0.7, red, { m: 0.35, r: 0.4 }); bop.add(sp);
  [-1, 1].forEach((s) => { const o = X.cyl(0.12, 0.12, 0.6, red, { m: 0.35 }); o.rotation.z = Math.PI / 2; o.position.set(s * 0.65, 0.35, 0); bop.add(o); });
  const rams = [], ramY = [0.75, 1.45, 2.15], ramN = ["Огтлох/сохор ram (blind/shear)", "Хоолойн ram (pipe ram) — доод", "Хоолойн ram (pipe ram) — дээд"];
  ramY.forEach((y, i) => { const b = X.rbox(1.6, 0.6, 0.8, 0.06, red, { m: 0.35, r: 0.4 }); b.position.y = y; bop.add(b); X.tag(b, ramN[i]);
    const pr = [-1, 1].map((s) => { const c = X.cyl(0.24, 0.24, 0.5, "#991b1b", { m: 0.4 }); c.rotation.z = Math.PI / 2; c.position.set(s * 1.05, y + 0.3, 0); bop.add(c); const rd = X.cyl(0.06, 0.06, 0.5, "#e5e7eb", { m: 0.9, r: 0.2 }); rd.rotation.z = Math.PI / 2; rd.position.set(s * 1.5, y + 0.3, 0); bop.add(rd); return rd; }); rams.push(pr); });
  const ann = X.cyl(0.62, 0.7, 0.9, red, { m: 0.35, r: 0.4, seg: 32 }); ann.position.y = 2.85; bop.add(ann); X.tag(ann, "Цагираг превентор (annular BOP)");
  const annTop = X.cyl(0.38, 0.62, 0.25, "#991b1b", { m: 0.4 }); annTop.position.y = 3.75; bop.add(annTop);
  const bell = X.cyl(0.3, 0.3, 0.9, "#64748b", { m: 0.6 }); bell.position.y = 4.0; bop.add(bell);
  const flowL = X.tube([[BX + 0.3, 5.3, 0], [BX + 1.6, 5.0, 0.6], [1.6, 4.6, 1.4]], 0.12, "#94a3b8", { seg: 20 }); X.add(flowL, 0, 0, 0); X.tag(flowL, "Гарах шугам (flow line) — flo-show сэлүүрт мэдрэгч");
  const paddle = X.box(0.04, 0.4, 0.3, "#facc15"); X.add(paddle, BX + 1.6, 5.0, 0.6); paddle.geometry.translate(0, -0.2, 0);
  const pipeS = X.cyl(0.13, 0.13, 8.4, "#78716c", { m: 0.7 }); X.add(pipeS, BX, 0.1, 0); X.tag(pipeS, "Өрмийн яндан 127 мм (BOP-оор дамжина)");
  const floor = X.box(4.6, 0.16, 3.4, "#52525b", { m: 0.3, r: 0.7 }); X.add(floor, BX, 5.6, -0.2); X.tag(floor, "Өрмийн шал (огтлол) — доор BOP-ийн багц");
  const rot = X.cyl(0.45, 0.48, 0.18, "#3f3f46", { m: 0.6 }); X.add(rot, BX, 5.76, 0);
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => X.add(X.box(0.14, 5.6, 0.14, "#5b6b7c", { m: 0.5 }), BX + sx * 2.1, 0, -0.2 + sz * 1.5)));
  // аккумулятор (Koomey)
  const koo = new T.Group(); X.add(koo, -6.2, 0, 1.3); koo.add(X.rbox(1.6, 0.9, 0.9, 0.05, "#dc2626", { r: 0.5 }));
  for (let i = 0; i < 4; i++) { const b = X.cyl(0.14, 0.14, 1.2, "#b91c1c", { m: 0.4 }); b.position.set(-0.55 + i * 0.37, 0.9, 0); koo.add(b); } X.tag(koo.children[0], "Аккумулятор (Koomey) — BOP-ыг гидравликаар хаана");
  // штуцерийн манифольд, хий ялгагч, бамбар
  X.add(X.tube([[BX + 0.77, 1.05, 0], [BX + 1.6, 1.05, 0], [0.4, 1.0, -1.2], [1.2, 1.0, -1.8]], 0.09, "#64748b", { seg: 24 }), 0, 0, 0);
  const cm = new T.Group(); X.add(cm, 1.6, 0, -1.8);
  cm.add(X.box(2.0, 0.12, 1.0, "#334155"));
  const hdr = X.cyl(0.1, 0.1, 1.8, steelC, { m: 0.8 }); hdr.rotation.z = Math.PI / 2; hdr.position.set(-0.9, 1.0, 0); cm.add(hdr);
  [-0.5, 0, 0.5].forEach((x) => { const v = X.cyl(0.14, 0.14, 0.3, "#0f766e", { m: 0.4 }); v.position.set(x, 0.85, 0); cm.add(v); const w = X.cyl(0.2, 0.2, 0.04, "#111827"); w.position.set(x, 1.2, 0); cm.add(w); });
  const chokeB = X.rbox(0.4, 0.4, 0.4, 0.04, "#f59e0b", { m: 0.4 }); chokeB.position.set(0.85, 0.8, 0); cm.add(chokeB); X.tag(chokeB, "Тохируулгат штуцер (adjustable choke) — алсын самбараас удирдана");
  const chokeS = X.cyl(0.05, 0.05, 0.4, "#e5e7eb", { m: 0.9 }); chokeS.position.set(0.85, 1.2, 0); cm.add(chokeS);
  X.tag(hdr, "Штуцерийн манифольд (choke manifold)");
  const deg = X.cyl(0.4, 0.4, 3.2, "#57534e", { m: 0.5 }); X.add(deg, 3.6, 0, -2.4); X.tag(deg, "Хий ялгагч (poor-boy degasser) — хийг бамбар руу");
  X.add(X.tube([[2.4, 0.8, -1.8], [3.2, 2.6, -2.4], [3.6, 3.2, -2.4]], 0.07, "#64748b", { seg: 16 }), 0, 0, 0);
  X.add(X.tube([[3.6, 3.2, -2.4], [0, 3.6, -3.0], [-5.6, 3.2, -3.0], [-6.2, 2.6, -2.6]], 0.06, "#64748b", { seg: 30 }), 0, 0, 0);
  const flare = new T.Group(); X.add(flare, -6.2, 0, -2.6); flare.add(X.cyl(0.12, 0.14, 2.6, "#334155", { m: 0.5 }));
  const fl = flame(X, { s: 0.8 }); fl.g.position.y = 2.6; flare.add(fl.g); X.tag(flare.children[0], "Бамбар (flare) — H₂S бүхий хийг шатаана");
  // сав, хөвүүр
  const tank = mudTank(X, 2.6, 1.0, 1.4, "#8a6a48"); X.add(tank.g, 2.6, 0.05, 2.3); tank.set(0.55);
  const flt = X.sphere(0.12, "#f97316", { seg: 12 }); X.add(flt, 2.6, 0.6, 2.3); const fRod = X.cyl(0.02, 0.02, 1.4, "#e5e7eb"); X.add(fRod, 2.6, 0.6, 2.3);
  X.tag(flt, "Савны түвшний хөвүүр (PVT) — савны өсөлт = илрэлийн эзлэхүүн");
  // алсын штуцерийн самбар
  const pnl = new T.Group(); X.add(pnl, 6.2, 0, 0.6, -0.6);
  pnl.add(X.rbox(2.6, 2.5, 0.6, 0.08, "#1e293b", { r: 0.5 }));
  const gD = gauge(X, { r: 0.5, max: 25, major: 5, minor: 1, unit: "МПа", title: "өрмийн яндан", fsz: 36 }); gD.g.position.set(-0.62, 1.9, 0.31); pnl.add(gD.g);
  const gC = gauge(X, { r: 0.5, max: 25, major: 5, minor: 1, unit: "МПа", title: "хамгаалах яндан", fsz: 36 }); gC.g.position.set(0.62, 1.9, 0.31); pnl.add(gC.g);
  X.tag(gD.g, "Өрмийн яндангийн манометр (SIDPP / ICP–FCP)"); X.tag(gC.g, "Хамгаалах яндангийн (штуцерийн) манометр (SICP)");
  const scr = X.screen(1.6, 0.55, { px: 360, bg: "#0b1a12", fg: "#7dffb2", align: "left" }); scr.mesh.position.set(-0.3, 0.95, 0.31); pnl.add(scr.mesh); X.tag(scr.mesh, "Насосны цохилт тоологч, цох/мин, савны өсөлт");
  const lev = new T.Group(); lev.position.set(0.9, 0.95, 0.35); pnl.add(lev); const lv = X.cyl(0.04, 0.04, 0.5, "#facc15"); lev.add(lv); const kb = X.sphere(0.08, "#111827"); kb.position.y = 0.5; lev.add(kb); X.tag(lv, "Штуцерийн хөшүүрэг (нээлт %)");
  shadow(bop); shadow(pnl); shadow(cm);
  X.label("BOP", [BX - 1.2, 2.6, 0]); X.label("Штуцерийн самбар", [6.2, 3.0, 0.6]); X.label("Бамбар", [-6.2, 3.4, -2.6]); X.label("Сав (PVT)", [2.6, 1.6, 2.3]);
  const lblK = X.label("", [BX, 6.6, 0], { cls: "big" });
  const ov = X.overlay({ title: "Цооног: хий, шаврын хөдөлгөөн", w: 230, h: 340 }), ovG = gate(8);

  /* ---- төлөв ---- */
  const st = {};
  function init() {
    Object.assign(st, { tsim: 0, drill: false, kick: false, tk: 0, kickAt: 300 + 600 * NS.u(), dV: 0, open: true, pump: 0, pc: 0, bhp: 0, Vb: 0, nB: 0, zb: 0, Vliq: 0, vent: 0, strokes: 0, Vk: 0, killOn: false, killRho: null, pdpL: 0, sheet: null, loss: 0, lossV: 0, inW: 0, inT: 0, phase: 0, s0: null, alarm: "", chk: 0, flowOut: 0, gasOut: false, ramA: 0, rec: false, chartT: 0, bhpHist: [] });
  }
  init();
  const O = () => pp();
  const rhoI = (o) => o.ft === "oil" ? 750 : o.ft === "water" ? 1070 : 0;
  function pfNow(o) { return (st.kick ? o.rho + o.ki : o.rho - 40) * GR * o.tvd / 1e6; }
  function strRho(o) { const Vs = volS(o), f = clamp(st.Vk / Vs, 0, 1); return st.killRho ? lerp(o.rho, st.killRho, f) : o.rho; }
  function hydro(o) {
    const Vs = volS(o), rk = st.killRho || o.rho, fk = clamp(st.Vk / Vs, 0, 1), zk = fk * o.tvd; // хялбаршуулсан: эзлэхүүний хувиар гүн
    const phS = GR * (rk * zk + o.rho * (o.tvd - zk)) / 1e6;
    const Vka = Math.max(0, st.Vk - Vs), hk = Math.min(o.tvd, Vka / (volA(o) / o.tvd));
    const ca = capA(st.zb || o.tvd, o), hb = Math.min(o.tvd, (st.Vb + st.Vliq) / ca);
    const pg = st.pc + GR * o.rho * Math.max(0, (st.zb || o.tvd) - hb) / 1e6, rg = o.ft === "gas" ? (pg + 0.1) * 1e6 * 5.5e-6 : rhoI(o);
    const phA = GR * (rk * hk + rg * hb + o.rho * Math.max(0, o.tvd - hk - hb)) / 1e6;
    return { phS, phA, hb, hk, zk, rg, pg };
  }
  function sheet(o, sidpp, sicp, gain) {
    const pf = sidpp + o.rho * GR * o.tvd / 1e6, rk = o.rho + sidpp * 1e6 / (GR * o.tvd), icp = sidpp + o.pscr, fcp = o.pscr * rk / o.rho;
    const maasp = (o.frac - o.rho) * GR * o.shoe / 1e6, out = o.scr * KW.stk, stb = volS(o) / KW.stk, bu = volA(o) / KW.stk;
    const ca = KW.cap.ohc, hi = gain <= ca * KW.Ldc ? gain / ca : KW.Ldc + (gain - ca * KW.Ldc) / KW.cap.oh, ri = o.rho - (sicp - sidpp) * 1e6 / (GR * Math.max(hi, 1));
    return { sidpp, sicp, gain, pf, rk, icp, fcp, maasp, out, stb, bu, hi, ri, tstb: stb / o.scr, tbu: bu / o.scr };
  }
  function planDP(s) {
    const K = st.sheet; if (!K) return null;
    if (st.s0 == null) return K.icp; const u = (s - st.s0) / K.stb; return u <= 0 ? K.icp : u >= 1 ? K.fcp : lerp(K.icp, K.fcp, u);
  }
  // нэг алхам (симуляцын секунд)
  function step(h) {
    const o = O(), pf = pfNow(o);
    if (st.drill && !st.kick && st.tsim > st.kickAt) { st.kick = true; X.note("Өрөмдлөгийн хурд огцом өсөв (drilling break) — анхаар!"); }
    const Qp = st.pump, H = hydro(o);
    let bhp = st.open ? H.phA + (Qp > 0 ? 0.45 * (Qp / KW.Qd) ** 1.8 : 0) : st.pc + H.phA;
    // илрэлийн урсгал (ёроолд), алдагдал (башмак)
    let qi = bhp < pf ? KW.PI * (pf - bhp) * 1e6 : 0;
    const pShoe = (st.open ? 0 : st.pc) + GR * o.rho * o.shoe / 1e6, pFr = o.frac * GR * o.shoe / 1e6;
    const ql = pShoe > pFr ? 4e-9 * (pShoe - pFr) * 1e6 : 0;
    if (ql > 0 && !st.lossW) { st.lossW = true; X.note(`Башмак дор давхарга ан цавшив: p_башмак ${nf(pShoe, 1)} > ${nf(pFr, 1)} МПа — шингэн алдагдаж байна!`, true); }
    if (ql === 0) st.lossW = false;
    st.lossV += ql * h;
    // хий/шингэн хуримтлал
    if (o.ft === "gas") { const pAbs = (bhp + 0.1); st.nB += qi * h * pAbs; } else st.Vliq += qi * h;
    if (qi > 0 && !st.zb) st.zb = o.tvd;
    // бөмбөлгийн хөдөлгөөн: урсгалаар + гулсалт (хаалттай үед мигрaц)
    if (st.Vb + st.Vliq > 0 || st.nB > 0) {
      const ca = capA(st.zb, o), va = Qp / ca, vs = o.ft === "gas" ? KW.mig : 0.01;
      const flowing = Qp > 0 || (st.open && qi > 0);
      if (qi > 1e-6) st.zb = o.tvd; // илрэл орж байх үед баганын ёроол хошуунд
      else st.zb = Math.max(0, st.zb - (flowing ? va + vs : (o.ft === "gas" ? vs : 0)) * h);
    }
    const H2 = hydro(o);
    if (o.ft === "gas" && st.nB > 0) { const Vold = st.Vb; st.Vb = st.nB / (H2.pg + 0.1); if (st.zb - H2.hb <= 0.5 && (Qp > 0 || st.open || st.chk > 0)) { // гадаргад хүрч гарна
        const out = Math.max(0.002, Qp || 0.004) * h * 1.2 * (st.open || st.chk > 0 ? 1 : 0); const pa = (st.open ? 0 : st.pc) + 0.1; st.nB = Math.max(0, st.nB - out * pa); st.gasOut = out > 0; st.vent += out; } else st.gasOut = false; st.dV = (st.Vb - Vold) / h; }
    else { st.dV = 0; if (st.Vliq > 0 && st.zb - H2.hb <= 0.5 && Qp > 0) st.Vliq = Math.max(0, st.Vliq - Qp * h); st.gasOut = false; }
    if (st.nB <= 0.001 && o.ft === "gas") { st.nB = 0; st.Vb = 0; }
    // хаалттай цооногийн даралт (wellbore storage), штуцерийн урсгал
    const qin = Qp + qi + Math.max(0, st.dV) - ql;
    if (st.open) { st.pc = 0; st.flowOut = qin; }
    else {
      const op = st.chk / 100, ro = (st.gasOut ? 0.35 : 1) * o.rho / 1000, Qc = op > 0 ? op * Math.sqrt(Math.max(0, st.pc) / (KW.Kc * ro)) * (KW.stk * 30 / 60) : 0;
      st.pc = Math.max(0, st.pc + (qin - Qc) * h / KW.C); st.flowOut = Qc;
    }
    const H3 = hydro(o); st.bhp = st.open ? H3.phA + (Qp > 0 ? 0.45 * (Qp / KW.Qd) ** 1.8 : 0) : st.pc + H3.phA; st.pf = pf; st.H = H3;
    if (Qp > 0) { st.strokes += Qp / KW.stk * h; if (st.killOn) st.Vk += Qp * h; }
    st.tsim += h;
    // оноо: BHP ∈ [pf, pf + 1.5]
    if (!st.open && Qp > 0) { st.inT += h; if (st.bhp >= pf - 0.05 && st.bhp <= pf + 1.5) st.inW += h; }
  }
  function pdpTrue() {
    const o = O(), H = st.H || hydro(o), Qs = o.scr * KW.stk / 60;
    if (st.open) return Math.max(0, (st.pump > 0 ? 18 * (st.pump / KW.Qd) ** 1.8 : 0) + H.phA - H.phS); // өрөмдлөгийн SPP ≈ 18 МПа
    return Math.max(0, st.bhp - H.phS + (st.pump > 0 ? o.pscr * (strRho(o) / o.rho) * (st.pump / Qs) ** 2 : 0));
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, Hh = ov.H, o = O(), H = st.H || hydro(o); c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, Hh);
    const x0 = 70, y0 = 24, h = Hh - 92, sy = (z) => y0 + z / o.tvd * h, mudC = "#8a6a48", killC = "#6b7280";
    c.fillStyle = mudC; c.fillRect(x0 - 30, y0, 60, h);
    if (H.hk > 0) { c.fillStyle = killC; c.fillRect(x0 - 30, sy(o.tvd - H.hk), 60, sy(o.tvd) - sy(o.tvd - H.hk)); }
    c.fillStyle = "#1e293b"; c.fillRect(x0 - 8, y0, 16, h);
    c.fillStyle = mudC; c.fillRect(x0 - 6, y0, 12, h); if (st.killRho) { c.fillStyle = killC; c.fillRect(x0 - 6, y0, 12, sy(H.zk) - y0); }
    if (H.hb > 0 && st.zb > 0) { const top = Math.max(0, st.zb - H.hb); c.fillStyle = o.ft === "gas" ? "rgba(250,250,210,.9)" : o.ft === "oil" ? "#3f3f1f" : "#60a5fa"; c.fillRect(x0 - 28, sy(top), 20, Math.max(2, sy(st.zb) - sy(top))); c.fillRect(x0 + 8, sy(top), 20, Math.max(2, sy(st.zb) - sy(top))); }
    c.fillStyle = "#cbd5e1"; c.fillRect(x0 - 33, y0, 3, sy(o.shoe) - y0); c.fillRect(x0 + 30, y0, 3, sy(o.shoe) - y0); txt(c, "башмак", x0 + 36, sy(o.shoe), { f: F(9, 700), c: "#cbd5e1" });
    c.fillStyle = st.open ? "#22c55e" : "#dc2626"; c.fillRect(x0 - 34, y0 - 10, 68, 8);
    txt(c, st.open ? "BOP нээлттэй" : `BOP хаалттай · штуцер ${nf(st.chk, 0)}%`, x0, y0 - 16, { f: F(9, 800), c: "#e2e8f0", a: "center" });
    for (let z = 0; z <= o.tvd; z += 1000) txt(c, `${z}`, x0 - 38, sy(z), { f: F(8, 600), c: "#94a3b8", a: "right" });
    const L = [[`BHP ${nf(st.bhp, 2)} МПа`, "#fde047"], [`p_f ${nf(st.pf, 2)} МПа`, "#fca5a5"], [`${st.bhp >= st.pf ? "давуу" : "ДУТУУ"} ${nf(st.bhp - st.pf, 2)}`, st.bhp >= st.pf ? "#86efac" : "#f87171"], [`хий дээд ${st.Vb > 0 ? nf(Math.max(0, st.zb - H.hb), 0) + " м" : "—"}`, "#e2e8f0"], [`ρ_k ${st.killRho ? nf(st.killRho, 0) : "—"}`, "#cbd5e1"]];
    L.forEach(([s, cc], i) => txt(c, s, 112, 40 + i * 20, { f: F(11, 800), c: cc }));
    txt(c, `Савны өсөлт ${nf(st.Vb + st.Vliq - st.lossV, 2)} м³`, W / 2, Hh - 50, { f: F(12, 800), c: "#fde047", a: "center" });
    txt(c, `Цохилт ${nf(st.strokes, 0)} · ${st.pump > 0 ? nf(st.pump / KW.stk * 60, 0) + " цох/мин" : "насос зогссон"}`, W / 2, Hh - 30, { f: F(11, 700), c: "#e2e8f0", a: "center" });
    txt(c, st.alarm || " ", W / 2, Hh - 11, { f: F(11, 800), c: "#f87171", a: "center" });
  }
  function chartSet() { X.chartCfg({ x: "Насосны цохилт", y: "Даралт, МПа", type: "line", series: [{ n: "Өрмийн яндан (бодит)", c: "#2563eb" }, { n: "Төлөвлөсөн DP (ICP→FCP)", c: "#16a34a" }, { n: "Хамгаалах яндан", c: "#e11d48" }], lines: st.sheet ? [{ y: +st.sheet.maasp.toFixed(2), n: "MAASP", c: "#dc2626" }] : [] }); replotPlan(); }
  function replotPlan() { const K = st.sheet; if (!K) { X.plotSet(1, []); return; } const P = [[0, +K.icp.toFixed(2)]]; if (st.s0 != null) { P.push([st.s0, +K.icp.toFixed(2)], [st.s0 + K.stb, +K.fcp.toFixed(2)], [st.s0 + K.stb + K.bu, +K.fcp.toFixed(2)]); } else P.push([K.bu * 1.1, +K.icp.toFixed(2)]); X.plotSet(1, P); }
  const D = { dp: [], cs: [] };
  function readP() {
    const o = O(), dp = Math.max(0, gD.v + NS.g(0.025)), cs = Math.max(0, gC.v + NS.g(0.025)), gain = st.Vb + st.Vliq - st.lossV;
    X.row([Math.round(st.strokes), +dp.toFixed(2), +cs.toFixed(2), +gain.toFixed(2), Math.round(st.chk), +st.bhp.toFixed(2)]);
    if (!st.open && st.pump === 0 && st.kick && !st.sheet) {
      if (Math.abs(st.pcRate || 0) > 0.003) { X.note("Даралт тогтворжоогүй байна — SIDPP/SICP тогтворжтол хүлээнэ", true); return; }
      st.sheet = sheet(o, dp, cs, gain); X.step(2); X.step(3); chartSet(); kSheet(); X.sync();
    }
  }
  function kSheet() {
    const K = st.sheet; if (!K) return; const o = O();
    X.result(`<b>Kill sheet</b>: SIDPP = ${nf(K.sidpp, 2)} МПа, SICP = ${nf(K.sicp, 2)} МПа, савны өсөлт ${nf(K.gain, 2)} м³. Давхаргын даралт p<sub>f</sub> = SIDPP + ρ<sub>m</sub>·g·TVD = <b>${nf(K.pf, 2)} МПа</b>; унтраах шавар ρ<sub>k</sub> = ρ<sub>m</sub> + SIDPP/(g·TVD) = <b>${nf(K.rk, 0)} кг/м³</b>. ` +
      `ICP = SIDPP + p<sub>SCR</sub> = <b>${nf(K.icp, 2)} МПа</b>, FCP = p<sub>SCR</sub>·ρ<sub>k</sub>/ρ<sub>m</sub> = <b>${nf(K.fcp, 2)} МПа</b>. Гадаргаас хошуу хүртэл ${nf(K.stb, 0)} цохилт (${nf(K.tstb, 0)} мин), ёроолоос дээш ${nf(K.bu, 0)} цохилт (${nf(K.tbu, 0)} мин) @ ${o.scr} цох/мин. ` +
      `MAASP = (ρ<sub>frac</sub> − ρ<sub>m</sub>)·g·TVD<sub>башмак</sub> = <b>${nf(K.maasp, 2)} МПа</b>. Илрэлийн өндөр h<sub>i</sub> ≈ ${nf(K.hi, 0)} м, нягт ρ<sub>i</sub> = ρ<sub>m</sub> − (SICP − SIDPP)/(g·h<sub>i</sub>) ≈ <b>${nf(K.ri, 0)} кг/м³</b> → ${K.ri < 400 ? "хий" : K.ri > 800 ? "шингэн (давстай ус/тос)" : "холимог"}.` + (st.inT > 30 ? ` Эргэлтийн үеийн BHP-ийн хяналт: ${nf(st.inW / st.inT * 100, 0)} % хугацаанд p<sub>f</sub> … p<sub>f</sub> + 1.5 МПа-д.` : ""));
  }
  function setPump(on) {
    const o = O();
    if (on) { if (st.open) { X.note("BOP нээлттэй — kill-ийн эргэлтийг хаалттай цооногоор, штуцераар хийнэ", true); return; } st.pump = o.scr * KW.stk / 60; X.note(`Насос ${o.scr} цох/мин (Q = ${nf(st.pump * 1000, 1)} л/с) — штуцерийг нээж яндангийн даралтыг ${st.sheet ? (st.killOn ? "графикийн дагуу" : "ICP " + nf(st.sheet.icp, 2) + " МПа-д") : "тогтмол"} барина`); if (!st.sheet) X.note("Анхаар: kill sheet бөглөөгүй байна", true); }
    else st.pump = 0;
    X.act("pump", { n: st.pump > 0 ? "Насос: зогсоох" : "Насос SCR-д асаах", on: st.pump > 0 });
  }
  function shut() {
    if (!st.open) { X.note("Цооног хаалттай байна"); return; }
    st.drill = false; X.act("drill", { n: "Өрөмдөх", on: false }); st.pump = 0; X.act("pump", { n: "Насос SCR-д асаах", on: false });
    st.open = false; st.chk = 0; X.setParam("choke", 0); st.ramA = 0.001;
    const gain = st.Vb + st.Vliq; X.step(1); if (st.kick) X.step(0);
    X.note(st.kick ? `Хатуу хаалт (hard shut-in): насос зогсоож, pipe ram + штуцер хаагдлаа. Савны өсөлт ${nf(gain, 2)} м³ — SIDPP, SICP тогтворжтол хүлээнэ` : "Цооног хаагдлаа (илрэлгүй)");
  }
  const I = {
    title: "Цооногийн даралтын хяналт: шингэн-хийн илрэл (kick) илрүүлэх, хаах, Өрөмчний аргаар унтраах",
    goal: "Kick-ийн шинж тэмдгийг (савны түвшин өсөх, гарах урсгал нэмэгдэх) таньж цооногийг BOP-оор хаах; тогтворжсон <b>SIDPP, SICP</b>, савны өсөлтөөс давхаргын даралт, <b>унтраах шаврын нягт</b>, ICP/FCP, MAASP-ыг тооцоолж kill sheet бөглөх; <b>Өрөмчний аргаар</b> (хоёр эргэлт) штуцерийг удирдан ёроолын даралтыг тогтмол барьж илрэлийг гадагшлуулах.",
    kit: ["BOP-ийн багц (annular + хос pipe ram + blind/shear ram), аккумулятор (Koomey)", "Choke manifold, тохируулгат штуцер", "Өрөмчний ба штуцерийн удирдлагын самбар (SIDPP, SICP манометр, насосны цохилт тоологч)", "Савны түвшин хэмжигч (PVT), урсгалын мэдрэгч (flo-show)", "Триплекс насос", "Хий ялгагч (poor-boy degasser)", "Kill sheet"],
    theory: "<p><b>Гидростатик даралт</b> p = ρ·g·TVD. Хаалттай тогтворжсон үед өрмийн яндан цэвэр шавраар дүүрэн тул <b>p<sub>f</sub> = SIDPP + ρ<sub>m</sub>·g·TVD</b>; <b>унтраах шавар</b> ρ<sub>k</sub> = ρ<sub>m</sub> + SIDPP/(g·TVD).</p>" +
      "<p><b>ICP</b> = SIDPP + p<sub>SCR</sub>; <b>FCP</b> = p<sub>SCR</sub>·ρ<sub>k</sub>/ρ<sub>m</sub>. Илрэлийн өндөр h<sub>i</sub> = савны өсөлт / цагираг зайн багтаамж; нягт ρ<sub>i</sub> = ρ<sub>m</sub> − (SICP − SIDPP)/(g·h<sub>i</sub>): &lt; 400 кг/м³ — хий, &gt; 800 — шингэн. <b>MAASP</b> = (ρ<sub>frac</sub> − ρ<sub>m</sub>)·g·TVD<sub>башмак</sub>.</p>" +
      "<p><b>Хийн тэлэлт</b> (Бойль, Z ≈ 1): p<sub>1</sub>V<sub>1</sub> = p<sub>2</sub>V<sub>2</sub> — хий дээшлэх тусам тэлж, гадаргад хүрэхэд хамгаалах яндангийн даралт ба савны эзлэхүүн оргилдоо хүрнэ. Хаалттай цооногт хий мигрaцлавал даралтаа дагуулан өгсөж башмакийг ан цавшуулна.</p>" +
      "<p>Гадаргаас хошуу хүртэлх цохилт = яндангийн эзлэхүүн / насосны гарц; ёроолоос дээш = цагираг зайн эзлэхүүн / гарц. <b>Өрөмчний арга</b>: 1-р эргэлт — анхны шавраар яндангийн даралтыг ICP-д барина; 2-р эргэлт — хүнд шавраар DP даралтыг ICP → FCP хүртэл (шавар хошуунд хүртэл) бууруулж, дараа нь FCP-д барина. Ёроолын даралт тогтмол: BHP = p<sub>f</sub> + нөөц.</p>" +
      "<p>Загвар: нэг бөмбөлгийн хий, U-хоолойн тэнцвэр, штуцерийн Δp = k·ρ·Q²/C<sub>v</sub>(нээлт)², цооногийн хадгалалт; даралтын долгион ≈ 1 с/300 м хоцорно (симуляцад масштабласан).</p>",
    safety: "Илрэл ажиглагдмагц өрөмдлөгийг зогсоож, багажийг өргөн, насосыг унтрааж, урсгал шалгаад цооногийг хаана (hard/soft shut-in); MAASP-ыг хэтрүүлбэл башмак дор давхарга ан цавшина; хүхэрт устөрөгч (H₂S) байж болзошгүй — хийг бамбарт өгнө.",
    steps: ["Өрөмдлөгийн үед савны түвшин, гарах урсгалыг ажиглаж kick-ийг илрүүлнэ", "Насосыг зогсоож урсгал шалгаад BOP-ыг хааж, штуцерийг хаана", "SIDPP, SICP тогтворжтол хүлээж савны өсөлттэй хамт бүртгэнэ", "Kill sheet: давхаргын даралт, унтраах шаврын нягт, ICP, FCP, цохилтын тоо, MAASP-ыг тооцоолно", "1-р эргэлт: насосыг SCR хурдад гаргаж штуцерээр яндангийн даралтыг ICP-д барин хийг гадагшлуулна", "2-р эргэлт: хүнд шавар шахаж даралтыг графикийн дагуу FCP хүртэл бууруулна", "Насос зогсоож SIDPP = SICP = 0 эсэхийг шалгана"],
    params: [
      { k: "tvd", n: "Цооногийн гүн TVD", u: "м", min: 1500, max: 4000, step: 50, v: 2800 },
      { k: "shoe", n: "Башмакийн гүн", u: "м", min: 500, max: 2500, step: 50, v: 1500 },
      { k: "rho", n: "Шаврын нягт ρm", u: "кг/м³", min: 1100, max: 1800, step: 10, v: 1300 },
      { k: "ki", n: "Илрэлийн эрч (дутуу тэнцвэр)", u: "кг/м³", min: 20, max: 150, step: 5, v: 60 },
      { k: "ft", n: "Илрэлийн төрөл", opts: [["gas", "Хий"], ["oil", "Тос"], ["water", "Давстай ус"]], v: "gas" },
      { k: "scr", n: "Бага хурд SCR", opts: [[30, "30 цох/мин"], [40, "40 цох/мин"]], v: 30 },
      { k: "pscr", n: "SCR-ийн даралт", u: "МПа", min: 2, max: 6, step: 0.1, v: 3.5 },
      { k: "frac", n: "Башмак дахь ан цавшилтын EMW", u: "кг/м³", min: 1500, max: 2100, step: 10, v: 1750 },
      { k: "choke", n: "Штуцерийн нээлт", u: "%", min: 0, max: 100, step: 1, v: 0 },
      { k: "spd", n: "Хугацааны хурд", opts: [[30, "×30"], [60, "×60"], [120, "×120"]], v: 30 },
    ],
    actions: [{ k: "drill", n: "Өрөмдөх", icon: "play", pri: true }, { k: "shut", n: "Цооног хаах (BOP + штуцер)", icon: "stop" }, { k: "read", n: "Даралт унших", icon: "rec" }, { k: "pump", n: "Насос SCR-д асаах", icon: "drop" }, { k: "chO", n: "Штуцер нээх (дарж байх)", icon: "plus", hold: true }, { k: "chC", n: "Штуцер хаах (дарж байх)", icon: "minus", hold: true }, { k: "kill", n: "Унтраах шавар руу шилжих", icon: "flask" }, { k: "stop", n: "Насос зогсоож шалгах", icon: "check" }],
    chart: { x: "Насосны цохилт", y: "Даралт, МПа", type: "line", series: [{ n: "Өрмийн яндан (бодит)", c: "#2563eb" }, { n: "Төлөвлөсөн DP (ICP→FCP)", c: "#16a34a" }, { n: "Хамгаалах яндан", c: "#e11d48" }] },
    cols: ["Цохилт", "pянд, МПа", "pхамг, МПа", "Савны өсөлт, м³", "Штуцер, %", "BHP, МПа"],
    view: { pos: [0.6, 7.0, 18.5], target: [0.2, 2.8, 0] },
    reset() { NS.reseed(9113); init(); st.kickAt = 300 + 600 * NS.u(); X.clearRows(); X.result(null); X.act("drill", { n: "Өрөмдөх", on: false }); X.act("pump", { n: "Насос SCR-д асаах", on: false }); D.dp = []; D.cs = []; chartSet(); st.H = hydro(O()); st.bhp = st.H.phA; st.pf = pfNow(O()); drawOv(); },
    onParam(k) {
      if (k === "choke") { st.chk = +X.p.choke; return; }
      if (["tvd", "shoe", "rho", "ki", "ft", "frac"].includes(k) && (st.kick || st.tsim > 0)) X.note("Цооногийн өгөгдөл өөрчлөгдлөө — «Эхнээс» дарж шинэ хувилбар эхлүүлнэ");
      if (k === "scr" && st.pump > 0) st.pump = O().scr * KW.stk / 60;
      st.H = hydro(O()); drawOv();
    },
    onAction(k, down) {
      if (k === "chO" || k === "chC") { st.chMove = down ? (k === "chO" ? 1 : -1) : 0; return; }
      if (down === false) return;
      if (k === "drill") { if (!st.open) { X.note("Цооног хаалттай — өрөмдөхгүй", true); return; } st.drill = !st.drill; st.pump = st.drill ? KW.Qd : 0; X.act("drill", { n: st.drill ? "Өрөмдөлт: зогсоох" : "Өрөмдөх", on: st.drill }); if (st.drill) X.note("Өрөмдөж байна: Q = 30 л/с, савны түвшин ба гарах урсгалыг ажигла"); }
      else if (k === "shut") shut();
      else if (k === "read") readP();
      else if (k === "pump") setPump(!(st.pump > 0));
      else if (k === "kill") { if (!st.sheet) { X.note("Эхлээд kill sheet (даралт унших) хийнэ", true); return; } if (st.killOn) return; st.killOn = true; st.killRho = st.sheet.rk; st.Vk = 0; st.s0 = st.strokes; replotPlan(); X.note(`Насосны сорох талыг ${nf(st.killRho, 0)} кг/м³ шавар руу шилжүүлэв — DP даралтыг ICP → FCP графикаар бууруулна`); if (st.phase >= 1) X.step(4); }
      else if (k === "stop") { st.drill = false; X.act("drill", { n: "Өрөмдөх", on: false }); setPump(false); X.note(st.open ? "Насос зогсов: урсгал шалгана (flow check)" : "Насос зогсов: штуцерийг хааж SIDPP, SICP-г шалгана"); if (!st.open) { st.chk = 0; X.setParam("choke", 0); if (st.phase >= 3) { const H = hydro(O()); st.pc = Math.max(0, st.pf - H.phA); } } st.finalChk = !st.open && st.killOn; }
    },
    tick(dt) {
      const o = O(), sp = num(X.p.spd, 30), hs = dt * sp; let n = Math.ceil(hs / 0.25); const h = hs / n;
      if (st.chMove) { st.chk = clamp(st.chk + st.chMove * dt * 8, 0, 100); X.setParam("choke", Math.round(st.chk)); }
      const pc0 = st.pc; for (let i = 0; i < n; i++) step(h);
      st.pcRate = (st.pc - pc0) / Math.max(hs, 1e-6);
      // даралтын долгионы хоцрогдол (масштабласан): DP манометр
      const tau = o.tvd / 300 * 0.25, pdp = pdpTrue(); st.pdpL = lerp(st.pdpL, pdp, clamp(dt / tau, 0, 1));
      gD.set(lerp(gD.v, st.pdpL, clamp(dt * 6, 0, 1))); gC.set(lerp(gC.v, st.pc, clamp(dt * 6, 0, 1)));
      // 3D: ram, хөвүүр, сэлүүр, хөшүүрэг, бамбар
      if (!st.open && st.ramA < 1) st.ramA = Math.min(1, st.ramA + dt * 1.5);
      rams.forEach((pr, i) => pr.forEach((rd, s) => { const on = i === 2 ? st.ramA : 0; rd.position.x = (s ? 1 : -1) * (1.5 - 0.35 * on); }));
      const gain = st.Vb + st.Vliq - st.lossV; flt.position.y = 0.6 + clamp(gain / 8, -0.2, 0.45); tank.set(0.55 + clamp(gain / 16, -0.2, 0.4));
      const fo = st.flowOut / (st.pump > 0 ? st.pump : KW.Qd); paddle.rotation.z = -clamp(fo, 0, 1.6) * 0.6;
      lev.rotation.z = -(st.chk / 100) * 1.4; chokeS.position.y = 1.2 + st.chk / 100 * 0.2;
      fl.set(st.gasOut ? 0.9 : 0);
      // дохиолол
      const K = st.sheet; st.alarm = "";
      if (st.open && st.kick && st.flowOut > (st.pump || 0) * 1.03 + 2e-4) st.alarm = st.pump > 0 ? `ГАРАХ УРСГАЛ ${nf(fo * 100, 0)} % ↑ · САВ +${nf(gain, 2)} м³` : "НАСОС ЗОГССОН Ч УРСАЖ БАЙНА!";
      if (K && st.pc > K.maasp) st.alarm = "SICP > MAASP — башмакийн эрсдэл!";
      if (!st.open && st.bhp < st.pf - 0.1 && st.pump > 0) st.alarm = st.alarm || "BHP < p_f — шинэ илрэл орж байна";
      if (st.open && st.kick && gain > 3 && !st.warn3) { st.warn3 = true; X.note(`Савны өсөлт ${nf(gain, 1)} м³ — нэн даруй цооногийг хаа!`, true); }
      // үе шатууд
      if (!st.open && st.pump > 0 && st.phase === 0 && st.sheet) st.phase = 1;
      if (st.phase === 1 && st.Vb + st.Vliq < 0.02 && st.strokes > (K ? K.bu * 0.8 : 1e9)) { st.phase = 2; X.step(4); X.note("1-р эргэлт: илрэлийг гадагшлуулав — SICP ≈ SIDPP. Одоо унтраах шавар руу шилжинэ"); }
      if (st.killOn && K && st.Vk > volS(o) + volA(o) && st.phase < 3) { st.phase = 3; X.step(5); X.note("Унтраах шавар гадаргад хүрлээ — насосыг зогсоож шалгана"); }
      if (st.finalChk && st.pump === 0 && st.phase >= 3) { st.fT = (st.fT || 0) + dt; if (st.fT > 3) { st.finalChk = false; const ok = gD.v < 0.3 && gC.v < 0.3; X.note(ok ? `SIDPP ≈ ${nf(gD.v, 2)}, SICP ≈ ${nf(gC.v, 2)} МПа — цооног унтарлаа ✓` : `SIDPP ${nf(gD.v, 2)} / SICP ${nf(gC.v, 2)} МПа — бүрэн унтраагүй`, !ok); if (ok) X.step(6); kSheet(); X.sync(); } }
      // график
      if (st.pump > 0 && !st.open && (st.chartT += dt) > 0.4) { st.chartT = 0; D.dp.push([Math.round(st.strokes), +gD.v.toFixed(2)]); D.cs.push([Math.round(st.strokes), +gC.v.toFixed(2)]); if (D.dp.length > 500) { D.dp.shift(); D.cs.shift(); } X.plotSet(0, D.dp); X.plotSet(2, D.cs); }
      const pl = planDP(st.strokes);
      setS(scr, [`${nf(st.strokes, 0)} цох · ${st.pump > 0 ? nf(st.pump / KW.stk * 60, 0) : 0} цох/мин`, `сав ${gain >= 0 ? "+" : ""}${nf(gain, 2)} м³ · ${nf(fo * 100, 0)} %`, pl != null && st.pump > 0 && !st.open ? `DP төл. ${nf(pl, 2)} МПа` : `t ${nf(st.tsim / 60, 1)} мин`]);
      setL(lblK, st.alarm || (st.open ? (st.drill ? "Өрөмдөж байна" : "") : `BOP хаалттай · BHP ${nf(st.bhp, 2)} / p_f ${nf(st.pf, 2)} МПа`));
      if (ovG(dt)) drawOv();
    },
    read() {
      const K = st.sheet, gain = st.Vb + st.Vliq - st.lossV, o = O();
      return [RD("Савны өсөлт", gain, "м³", 2), RD("Гарах урсгал (оролтоос)", st.flowOut / (st.pump > 0 ? st.pump : KW.Qd) * 100, "%", 0), RD(st.pump > 0 ? "DP даралт" : "SIDPP", gD.v, "МПа", 2), RD(st.pump > 0 ? "Хамг. яндан" : "SICP", gC.v, "МПа", 2),
        RD("Цохилт · цох/мин", `${nf(st.strokes, 0)} · ${nf(st.pump / KW.stk * 60, 0)}`), RD("Штуцер", st.chk, "%", 0), RD("BHP / p_f", `${nf(st.bhp, 2)} / ${nf(st.pf, 2)} (${st.bhp >= st.pf ? "+" : ""}${nf(st.bhp - st.pf, 2)})`, "МПа"),
        RD("Унтраах шавар ρ_k", K ? K.rk : null, "кг/м³", 0), RD("ICP / FCP", K ? `${nf(K.icp, 2)} / ${nf(K.fcp, 2)}` : "—", "МПа"), RD("MAASP нөөц", K ? K.maasp - st.pc : (o.frac - o.rho) * GR * o.shoe / 1e6 - st.pc, "МПа", 2), RD("Хийн дээд хэсэг", st.Vb > 0 ? Math.max(0, st.zb - (st.H ? st.H.hb : 0)) : null, "м", 0)];
    },
    busy: () => st.drill || st.pump > 0 || (!st.open && st.kick),
    snap: () => ({ s: Object.assign({}, st, { H: null }), D }),
    load(s) { if (!s || !s.s) return; Object.assign(st, s.s); D.dp = s.D?.dp || []; D.cs = s.D?.cs || []; X.plotSet(0, D.dp); X.plotSet(2, D.cs); chartSet(); st.H = hydro(O()); drawOv(); },
  };
  return I;
};

/* ======================= auto — Авто өрөмчин, тэнхлэг/мушгилтын динамик, stick-slip ======================= */
const AD = { E: 207e9, G: 79.3e9, As: Math.PI / 4 * (0.127 ** 2 - 0.1086 ** 2), Jp: Math.PI / 32 * (0.127 ** 4 - 0.1086 ** 4), rb: 0.2159 / 3, ms: 1.0, mk: 0.8, vs: 1.2, Jtd: 800, a: 1.2, b: 0.6, qdp: 29, BF: 0.84 };
const LIMN = { wob: "WOB", rop: "ROP", tq: "Момент", dp: "ΔP" };
DR.auto = (X) => {
  const NS = noiser(7007), DT = 0.01, NB = 600;
  /* ---- 3D: өрөмчний бүхээг, цамхаг, PLC, цооногийн «сүүдэр» ---- */
  const RX = -4.2, FY = 1.0;
  const sub = X.box(2.6, FY, 2.2, "#475569", { m: 0.4 }); X.add(sub, RX, 0, -1.2); X.tag(sub, "Дэд суурь ба өрмийн шал");
  const dr = derrick(X, { H: 6.6, wb: 1.9, wt: 0.6, panels: 11, c: "#d9b23a" }); X.add(dr.g, RX, FY, -1.2);
  [-0.12, 0.12].forEach((x) => X.add(X.box(0.04, 6.0, 0.04, "#64748b", { m: 0.6 }), RX + x, FY + 0.3, -1.45));
  const td = new T.Group(); X.add(td, RX, FY + 5, -1.2);
  td.add(X.rbox(0.42, 0.5, 0.36, 0.05, "#dc2626", { r: 0.4, m: 0.3 })); const tdm = X.cyl(0.12, 0.12, 0.4, "#334155", { m: 0.5 }); tdm.position.set(0.18, 0.4, -0.1); td.add(tdm);
  const blk = X.rbox(0.38, 0.45, 0.24, 0.05, "#eab308", { r: 0.45 }); blk.position.y = 0.6; td.add(blk);
  X.tag(td.children[0], "Топ драйв (AC) — RPM, моментын мэдрэгч; soft-torque удирдлага");
  const quill = X.cyl(0.06, 0.06, 0.2, "#9ca3af", { m: 0.85 }); quill.position.y = -0.2; td.add(quill);
  const strM = X.mat("#78716c", { m: 0.65, r: 0.4 }), strG = new T.CylinderGeometry(0.045, 0.045, 1, 10); strG.translate(0, 0.5, 0);
  const strU = new T.Mesh(strG, strM); X.add(strU, RX, FY, -1.2); const strk = X.box(0.012, 1, 0.1, "#facc15"); strk.geometry.translate(0, 0.5, 0); X.add(strk, RX, FY, -1.2);
  const lineM = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 6), X.mat("#cbd5e1", { m: 0.85 })); lineM.geometry.translate(0, 0.5, 0); X.add(lineM, 0, 0, 0);
  shadow(td); shadow(dr.g);
  // бүхээг: консол, джойстик, EDR дэлгэц
  const cab = new T.Group(); X.add(cab, 0.6, 0, 1.0);
  cab.add(X.rbox(3.4, 1.0, 1.2, 0.08, "#334155", { r: 0.5 }));
  const desk = X.box(3.4, 0.08, 1.3, "#1f2937"); desk.position.y = 1.0; cab.add(desk);
  const edr = X.screen(3.2, 1.8, { px: 900, bg: "#06101c" }); edr.mesh.position.set(0, 2.1, -0.45); cab.add(edr.mesh); const bez = X.rbox(3.36, 1.96, 0.08, 0.04, "#111827"); bez.position.set(0, 1.12, -0.52); cab.add(bez);
  X.tag(edr.mesh, "EDR (electronic drilling recorder) — бодит хугацааны бүртгэл: WOB, ROP, момент, SPP");
  const joy = new T.Group(); joy.position.set(1.25, 1.08, 0.25); cab.add(joy); joy.add(X.cyl(0.14, 0.16, 0.08, "#111827")); const stick = X.cyl(0.03, 0.03, 0.35, "#475569", { m: 0.6 }); joy.add(stick); const knob = X.sphere(0.06, "#dc2626"); knob.position.y = 0.36; joy.add(knob);
  X.tag(joy.children[0], "Джойстик — гар горимд тоормос/блокийн хурдыг удирдана");
  const chair = X.rbox(0.8, 0.9, 0.8, 0.1, "#0f172a", { r: 0.7 }); X.add(chair, 2.9, 0, 2.2); X.add(X.rbox(0.15, 1.0, 0.8, 0.06, "#0f172a"), 3.3, 0.9, 2.2); X.tag(chair, "Өрөмчний сандал");
  shadow(cab);
  // PLC хайрцаг ба хязгаарлагчийн чийдэн
  const plc = new T.Group(); X.add(plc, 4.6, 0, -1.4); plc.add(X.rbox(1.6, 3.0, 0.7, 0.05, "#cbd5e1", { r: 0.5 }));
  const lampM = {}, lamps = {};
  ["wob", "rop", "tq", "dp"].forEach((k, i) => { const m = new T.MeshStandardMaterial({ color: X.col("#334155"), emissive: X.col(["#22c55e", "#3b82f6", "#f59e0b", "#a855f7"][i]), emissiveIntensity: 0.05, roughness: 0.4 }); lampM[k] = m;
    const l = new T.Mesh(new T.SphereGeometry(0.12, 16, 12), m); l.position.set(-0.45 + i * 0.3, 2.55, 0.36); plc.add(l); lamps[k] = l; X.tag(l, `Идэвхтэй хязгаарлагч: ${LIMN[k]}`);
    const t = X.text(LIMN[k], { w: 0.3, size: 40, color: "#0f172a" }); t.position.set(-0.45 + i * 0.3, 2.3, 0.36); plc.add(t); });
  const alarmM = new T.MeshStandardMaterial({ color: X.col("#450a0a"), emissive: X.col("#ef4444"), emissiveIntensity: 0, roughness: 0.4 }); const alarmL = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.3, 16), alarmM); alarmL.position.set(0, 3.15, 0); plc.add(alarmL); X.tag(alarmL, "Дохиоллын гэрэл");
  const plcS = X.screen(1.3, 0.6, { px: 300, bg: "#0b1a12", fg: "#7dffb2", align: "left" }); plcS.mesh.position.set(0, 1.6, 0.36); plc.add(plcS.mesh);
  X.tag(plc.children[0], "Авто өрөмчний контроллер (PLC): ROP / WOB / момент / ΔP PI хүрдүүд, хамгийн бага сонгогч (min-select)"); shadow(plc);
  // цооногийн «сүүдэр»: хошуу
  const gh = new T.Group(); X.add(gh, -2.0, 0, 1.7);
  gh.add(X.rbox(1.6, 0.15, 1.6, 0.05, "#334155"));
  const gw = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 2.6, 32, 1, true), X.glass()); gw.geometry.translate(0, 1.3, 0); gw.position.y = 0.15; gw.renderOrder = 2; gh.add(gw);
  const bha = new T.Group(); bha.position.y = 0.35; gh.add(bha);
  const bitM = new T.MeshStandardMaterial({ color: X.col("#374151"), emissive: X.col("#dc2626"), emissiveIntensity: 0, roughness: 0.4, metalness: 0.4 });
  const bitB = new T.Mesh(new T.CylinderGeometry(0.5, 0.42, 0.4, 24), bitM); bitB.geometry.translate(0, 0.2, 0); bha.add(bitB);
  for (let i = 0; i < 6; i++) { const b = X.box(0.08, 0.3, 0.42, "#4b5563"); b.position.set(Math.cos(i * TAU / 6) * 0.3, 0.0, Math.sin(i * TAU / 6) * 0.3); b.rotation.y = -i * TAU / 6; bha.add(b); }
  const coll = X.cyl(0.3, 0.3, 2.0, "#57534e", { m: 0.6 }); coll.position.y = 0.4; bha.add(coll); const cst = X.box(0.04, 2.0, 0.04, "#facc15"); cst.position.set(0.3, 0.4, 0); bha.add(cst);
  X.tag(bitB, "Хошуу ба УБТ (цооногийн «сүүдэр» харагдац): улаан — гацсан (stick), цэнхэр — гулсалт (slip)");
  X.label("Топ драйв", td); X.label("EDR / консол", [0.6, 3.3, 0.6]); X.label("PLC", [4.6, 3.6, -1.4]); X.label("Хошуу (цооногт)", [-2.0, 3.0, 1.7]);
  const lblA = X.label("", [0.6, 4.0, 0.6], { cls: "big" });
  const ov = X.overlay({ title: "Гадаргын ба хошууны RPM", w: 300, h: 220 }), ovG = gate(6), edrG = gate(5);

  /* ---- төлөв ---- */
  const st = {};
  const B = { t: new Float32Array(NB), w: new Float32Array(NB), r: new Float32Array(NB), q: new Float32Array(NB), p: new Float32Array(NB), ns: new Float32Array(NB), nb: new Float32Array(NB), n: 0, i: 0 };
  function init() {
    Object.assign(st, { t: 0, auto: false, brake: false, x: 0, D: +X.p.L, W: 0, Wm: 0, vb: 0, vcmd: 0, ROP: 0, phb: 0, wb: 0, phs: 0, ws: 0, stuck: false, It: 0, Vf: 0, act: "", Kf: 1, nextF: 5, hard: false, fault: null, fT: 0, drift: 0, pit: 0, flowO: 0, spp: 0, dp: 0, Ts: 0, Tb: 0, wMin: 1e9, wMax: 0, wSum: 0, wN: 0, SSS: 0, dmg: 0, alarm: "", sT: 0, stand: 0 });
    B.n = 0; B.i = 0;
  }
  init();
  const kax = () => AD.E * AD.As / Math.max(300, +X.p.L), kt = () => AD.G * AD.Jp / Math.max(300, +X.p.L);
  const K0 = 30 / 3600 / ((120e3) ** AD.a * 90 ** AD.b); // ROP = Kf·W^a·N^b (м/с), 120 кН/90 эрг/мин → 30 м/ц
  function rop(W, N) { return W > 5e3 ? K0 * st.Kf * (W - 5e3) ** AD.a * Math.max(N, 0) ** AD.b : 0; }
  function simStep(h) {
    const ka = kax(), ktt = kt(), Jb = 239, c = 50; // c — шаврын зуурамтгай сааруулалт, Н·м·с
    // ---- тэнхлэгийн хөдөлгөөн: блок → пүрш → хошуу
    const Nb = Math.abs(st.wb) * 60 / TAU; st.ROP = rop(st.W, Nb);
    st.vb = lerp(st.vb, st.vcmd, clamp(h / 0.5, 0, 1)); // өргүүрийн хөтлөгчийн хоцрогдол 0.5 с
    st.W = Math.max(0, st.W + ka * (st.vb - st.ROP) * h); st.x += st.vb * h; st.D += st.ROP * h;
    // ---- мушгилтын дүүжин (Стрибек), топ драйв
    const Om = +X.p.rpm / 60 * TAU, Tsp = ktt * (st.phs - st.phb);
    if (X.p.soft) { // soft-torque: топ драйв = тохируулсан сааруулагч (c ≈ 2√(k_t·J)) + интеграл
      const cz = 2 * Math.sqrt(ktt * Jb), ki = cz * 0.25; if (st.It == null) st.It = Tsp / ki;
      st.It += (Om - st.ws) * h; const Tm = cz * (Om - st.ws) + ki * st.It; st.ws = Math.max(0, st.ws + (Tm - Tsp) / AD.Jtd * h); }
    else st.ws = Om;
    st.phs += st.ws * h;
    const Td = ktt * (st.phs - st.phb) - c * st.wb, Ts = st.W * AD.rb * AD.ms;
    if (st.stuck || st.wb === 0) { if (Math.abs(Td) > Ts + 1) { st.stuck = false; st.wb = 0.02 * Math.sign(Td); } else { st.stuck = true; st.wb = 0; } }
    if (!st.stuck) {
      const mu = AD.mk + (AD.ms - AD.mk) * Math.exp(-Math.abs(st.wb) / AD.vs), Tf = st.W * AD.rb * mu * Math.sign(st.wb || Td);
      const w1 = st.wb + (Td - Tf) / Jb * h; if (st.W > 2e3 && w1 * st.wb < 0) { st.wb = 0; st.stuck = true; } else st.wb = w1; st.Tb = Tf;
    } else st.Tb = Td;
    st.phb += st.wb * h; st.Ts = ktt * (st.phs - st.phb) + 1500; // гадаргын момент = мушгилт + ханын үрэлт
    // ---- ΔP, SPP, гажиг
    st.dp = Math.max(0, Math.abs(st.Tb) / 1000 * 0.4); let spp = 18 + st.dp;
    const f = st.fault; if (f) { st.fT += h; if (f === "wash") spp -= Math.min(4, st.fT * 0.02); else if (f === "plug") spp += Math.min(3, st.fT * 1.0); else if (f === "kick") { st.pit += 0.0015 * h; } else if (f === "drift") st.drift = Math.min(40, st.fT * 0.25); }
    st.spp = spp; st.flowO = 30 + (f === "kick" ? Math.min(6, st.fT * 0.05) : 0);
    // ---- давхарга (давхарлагдсан хатуу үе)
    if (X.p.seq === "inter" && st.D - +X.p.L > st.nextF) { st.hard = !st.hard; st.Kf = st.hard ? 0.35 : 1; st.nextF += 3 + 12 * NS.u(); }
    // ---- мэдрэгч (шүүлттэй)
    st.Wm = lerp(st.Wm, st.W - st.drift * 1e3, clamp(h / 1.0, 0, 1));
    st.t += h;
    // ---- stick-slip эрч (10 с цонх)
    const wr = Math.abs(st.wb); st.wMin = Math.min(st.wMin, wr); st.wMax = Math.max(st.wMax, wr); st.wSum += wr * h; st.wN += h;
    if (st.wN >= 10) { const avg = st.wSum / st.wN; st.SSS = avg > 0.05 ? (st.wMax - st.wMin) / (2 * avg) : 0; st.wMin = 1e9; st.wMax = 0; st.wSum = 0; st.wN = 0; if (st.SSS > 1) st.dmg += st.SSS - 1; }
  }
  function control(h) {
    if (!st.auto) { st.vcmd = st.brake ? 40 / 3600 : 0; st.act = st.brake ? "гар" : ""; return; }
    const kp = +X.p.kp, ti = Math.max(1, +X.p.ti), vs = 30 / 3600, ropM = st.ROP;
    // хүрд бүрийн алдааг «эквивалент WOB» (Н)-д шилжүүлнэ: ROP ∝ W^a, T ∝ W, ΔP ∝ W
    const Wr = Math.max(st.Wm, 20e3), E = { wob: +X.p.wob * 1e3 - st.Wm, rop: Wr * (+X.p.ropL / 3600 - ropM) / (AD.a * +X.p.ropL / 3600), tq: Wr * (+X.p.tqL * 1e3 - st.Ts) / (+X.p.tqL * 1e3), dp: Wr * (+X.p.dpL - st.dp) / +X.p.dpL };
    // min-select PI, гадаад тохируулгын санах ойтой (external reset feedback): V_k = V_f + Kp·e_k/(k_ax·T₀), dV_f/dt = (V_сонгосон − V_f)/Ti — сонгогдоогүй хүрд хуримтлагдахгүй (anti-windup)
    let best = null; for (const k in E) if (best == null || E[k] < E[best]) best = k;
    const Vsel = clamp(st.Vf + kp * E[best] / (kax() * 5), 0, 120 / 3600); // T0 = 5 с st.Vf += (Vsel - st.Vf) / ti * h;
    st.vcmd = Vsel; st.act = best;
  }
  function record() {
    const n = (v, s) => v * (1 + NS.g(s));
    X.row([+st.t.toFixed(1), +(st.Wm / 1e3 + NS.g(1)).toFixed(1), +(st.ROP * 3600).toFixed(2), +(n(st.Ts, 0.02) / 1e3).toFixed(2), +(st.spp + NS.g(0.05)).toFixed(2), st.auto ? LIMN[st.act] || "—" : "гар", +st.SSS.toFixed(2)]);
    X.step(1); if (X.rows.length >= 4) X.step(2); summarize();
  }
  function summarize() {
    const R = X.rows; if (R.length < 2) return; const ss = R.map((r) => r[6]), mx = Math.max(...ss);
    X.result(`Авто өрөмчин: идэвхтэй хязгаарлагч — <b>${st.auto ? LIMN[st.act] || "—" : "гар горим"}</b>; WOB ${nf(st.Wm / 1e3, 1)} кН (тогтоосон ${X.p.wob}), ROP ${nf(st.ROP * 3600, 1)} м/ц, момент ${nf(st.Ts / 1e3, 1)} кН·м, ΔP ${nf(st.dp, 2)} МПа. ` +
      `Тэнхлэгийн пүрш k<sub>ax</sub> = E·A/L = ${nf(kax() / 1e3, 0)} кН/м, мушгилтын k<sub>t</sub> = G·J<sub>p</sub>/L = ${nf(kt(), 0)} Н·м/рад → stick-slip-ийн үе ≈ 2π√(J/k<sub>t</sub>) = ${nf(TAU * Math.sqrt(239 / kt()), 1)} с. ` +
      `Хамгийн их SSS = <b>${nf(mx, 2)}</b> ${mx > 1 ? "— хүчтэй stick-slip: RPM-ийг өсгөх, WOB бууруулах эсвэл soft-torque асаах" : mx > 0.5 ? "— дунд зэрэг" : "— тогтвортой эргэлт"}; хошууны гэмтлийн тоолуур ${nf(st.dmg, 1)}.`);
  }
  function drawEDR() {
    edr.set((c, W, H) => {
      const n = B.n, idx = (k) => (B.i - n + k + NB) % NB, tr = [["WOB, кН", B.w, 0, 250, "#22c55e"], ["ROP, м/ц", B.r, 0, 60, "#3b82f6"], ["T, кН·м", B.q, 0, 40, "#f59e0b"], ["SPP, МПа", B.p, 10, 30, "#a855f7"]];
      const tw = (W - 40) / 4;
      txt(c, `EDR · t = ${nf(st.t, 0)} с · гүн ${nf(st.D, 2)} м · ${st.auto ? "АВТО (" + (LIMN[st.act] || "") + ")" : "ГАР"} · ${st.hard ? "ХАТУУ ҮЕ" : "зөөлөн"}`, 20, 26, { f: F(24, 800), c: "#e2e8f0" });
      tr.forEach(([nm, arr, a, b, cc], j) => {
        const x0 = 20 + j * tw, y0 = 52, h = H - 70; c.fillStyle = "#0b1a2e"; c.fillRect(x0, y0, tw - 10, h);
        c.strokeStyle = "rgba(148,163,184,.2)"; for (let g = 1; g < 5; g++) { c.beginPath(); c.moveTo(x0 + g * (tw - 10) / 5, y0); c.lineTo(x0 + g * (tw - 10) / 5, y0 + h); c.stroke(); }
        c.strokeStyle = cc; c.lineWidth = 3; c.beginPath();
        for (let k = 0; k < n; k++) { const v = arr[idx(k)], xx = x0 + clamp((v - a) / (b - a), 0, 1) * (tw - 10), yy = y0 + h - (k / Math.max(1, NB - 1)) * h; if (k) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
        c.stroke(); const last = n ? arr[idx(n - 1)] : 0;
        txt(c, nm, x0 + 6, y0 + 16, { f: F(18, 800), c: cc }); txt(c, nf(last, 1), x0 + tw - 16, y0 + 16, { f: MONO(20), c: "#f8fafc", a: "right" });
      });
    });
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, n = B.n, idx = (k) => (B.i - n + k + NB) % NB; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    const S1 = [], S2 = []; for (let k = Math.max(0, n - 300); k < n; k++) { S1.push([B.t[idx(k)], B.ns[idx(k)]]); S2.push([B.t[idx(k)], B.nb[idx(k)]]); }
    gplot(c, 4, 6, W - 8, H - 28, [{ pts: S1, c: "#60a5fa", w: 2 }, { pts: S2, c: "#f87171", w: 2 }], { dark: true, fs: 11, yr: [0, Math.max(60, +X.p.rpm * 3)], xl: "t, с", yl: "эрг/мин" });
    txt(c, `SSS = ${nf(st.SSS, 2)} ${st.stuck ? "· ГАЦСАН" : ""}`, W - 10, 18, { f: F(12, 800), c: st.SSS > 1 ? "#f87171" : "#86efac", a: "right" });
    legend(c, 50, H - 8, [["гадарга", "#60a5fa"], ["хошуу", "#f87171"]], { fs: 10, c: "#cbd5e1" });
  }
  function chartSet() {
    if (X.p.plot === "ss") X.chartCfg({ x: "Хугацаа, с", y: "RPM, эрг/мин", type: "line", series: [{ n: "Гадаргын RPM", c: "#2563eb" }, { n: "Хошууны RPM", c: "#e11d48" }] });
    else X.chartCfg({ x: "Хугацаа, с", y: "Нормчилсон утга (0–1)", type: "line", series: [{ n: "WOB/250 кН", c: "#16a34a" }, { n: "ROP/60 м/ц", c: "#2563eb" }, { n: "T/40 кН·м", c: "#f59e0b" }, { n: "SPP/30 МПа", c: "#7c3aed" }] });
    replot();
  }
  function replot() {
    const n = B.n, idx = (k) => (B.i - n + k + NB) % NB, A = [[], [], [], []];
    for (let k = 0; k < n; k += 2) { const j = idx(k), t = +B.t[j].toFixed(1);
      if (X.p.plot === "ss") { A[0].push([t, +B.ns[j].toFixed(1)]); A[1].push([t, +B.nb[j].toFixed(1)]); }
      else { A[0].push([t, +(B.w[j] / 250).toFixed(3)]); A[1].push([t, +(B.r[j] / 60).toFixed(3)]); A[2].push([t, +(B.q[j] / 40).toFixed(3)]); A[3].push([t, +(B.p[j] / 30).toFixed(3)]); } }
    A.forEach((a, i) => { if (X.p.plot !== "ss" || i < 2) X.plotSet(i, a); });
  }
  function diag() {
    const f = st.fault; if (!f) return "";
    if (f === "wash" && st.fT > 20) return "SPP буурч, урсгал тогтмол → яндан/хошууны угаагдал (washout)";
    if (f === "plug" && st.fT > 2) return "SPP огцом өсөв → хошууны цорго бөглөрсөн / хошуу шавардсан";
    if (f === "kick" && st.fT > 10) return "Гарах урсгал > оролт, савны түвшин өсөж байна → KICK!";
    if (f === "drift" && st.fT > 15) return "Дэгээний ачааллын мэдрэгч шилжив: WOB-ийн заалт ≠ ROP/моментын хамаарал";
    return "";
  }
  const I = {
    title: "Өрөмдлөгийн автоматжуулалт: авто өрөмчин (WOB/ROP/момент хязгаарлагч), stick-slip, бодит хугацааны бүртгэл",
    goal: "Өргүүрийн тоормос/хурдыг удирдан <b>WOB, ROP, момент, дифференциал даралтын</b> тогтоосон утгыг зэрэг барих авто өрөмчний (min-selector PI) ажиллагааг судалж тохируулах; давхарга солигдоход хариу үйлдлийг үнэлэх; гадаргын моментын хэлбэлзлээс <b>stick-slip</b>-ийг таньж RPM/WOB өөрчлөх, soft-torque удирдлагаар дарах; мэдрэгчийн бүртгэлээс гажиг (washout, хошуу бөглөрөх, kick) илрүүлэх.",
    kit: ["AC өргүүртэй өрмийн машины симулятор, авто өрөмчний контроллер (PLC)", "Дэгээний ачааллын мэдрэгч, топ драйвын момент/RPM мэдрэгч", "Стоякийн даралт, блокийн байрлал (энкодер), урсгал/савны түвшин", "EDR (electronic drilling recorder) дэлгэц", "Цооногийн хөдөлгүүр"],
    theory: "<p><b>Багаж — тэнхлэгийн пүрш</b>: dWOB/dt = k<sub>ax</sub>·(v<sub>блок</sub> − ROP), k<sub>ax</sub> = E·A/L. Хошуу: ROP = K<sub>f</sub>·WOB<sup>a</sup>·N<sup>b</sup> (давхаргаас хамаарна). Өрөмчин WOB-ийг зөвхөн блокийн хурдаар, урт уян багажаар дамжуулан шууд бус удирддаг — энэ хоцрогдлоос гар өрөмдлөг хэлбэлздэг.</p>" +
      "<p><b>Авто өрөмчин</b>: ROP, WOB, момент, ΔP-ийн дөрвөн PI хүрд тус бүр блокийн хурдны шаардлагыг тооцож, хамгийн бага нь хэрэгжинэ (min-select), сонгогдоогүй хүрдүүдийн интегралыг хязгаарлана (anti-windup).</p>" +
      "<p><b>Мушгилтын дүүжин</b>: J·φ̈ + c·φ̇ + k<sub>t</sub>·(φ − Ω·t) = −T<sub>bit</sub>(φ̇), k<sub>t</sub> = G·J<sub>p</sub>/L; Стрибекийн үрэлт T<sub>bit</sub> = WOB·r·[μ<sub>k</sub> + (μ<sub>s</sub> − μ<sub>k</sub>)·e<sup>−|φ̇|/v<sub>s</sub></sup>] сөрөг сааруулалт өгч <b>stick-slip</b> үүсгэнэ, үе ≈ 2π·√(J/k<sub>t</sub>) (2–10 с); эрч SSS = (ω<sub>max</sub> − ω<sub>min</sub>)/(2·ω<sub>avg</sub>).</p>" +
      "<p><b>Soft-torque</b>: топ драйвын хурдны удирдлагыг тохируулсан сааруулагч болгон (эсэргүүцлийн тохирол: K<sub>p</sub> ≈ ζ, K<sub>i</sub> — stick-slip-ийн давтамжид) мушгилтын долгионыг шингээнэ. Хөдөлгүүрийн ΔP ∝ хошууны момент.</p>" +
      "<p><b>Оношлогоо</b>: SPP буурах + урсгал тогтмол → washout; SPP өсөх + момент өсөх → хошуу шавардах/цорго бөглөрөх; гарах урсгал > оролт + савны өсөлт → kick.</p>",
    safety: "Автомат горимд ч өрөмчин хяналтаа алдахгүй: хязгаарын утгууд (дээд WOB, момент, даралт) багаж, хошууны зөвшөөрөгдөх хэмжээнээс хэтрэхгүй байх; дохиолол ажиллахад гар удирдлагад шилжинэ.",
    steps: ["WOB, ROP, момент, ΔP-ийн тогтоосон утга/хязгаарыг оруулна", "Авто өрөмчнийг асааж аль хязгаар удирдаж байгааг ажиглана", "PI-ийн өсгөлтийг өөрчилж WOB-ийн хэлбэлзэл, тогтворжих хугацааг үнэлнэ", "Хатуу үе давхаргад ороход хариуг бүртгэнэ", "Stick-slip үүсгэж (бага RPM, их WOB) эрчмийг хэмжээд RPM өсгөх, soft-torque асаах замаар дарна", "Гажиг оруулж бүртгэлээс оношилно"],
    params: [
      { k: "wob", n: "WOB тогтоосон утга", u: "кН", min: 20, max: 250, step: 5, v: 120 },
      { k: "ropL", n: "ROP хязгаар", u: "м/ц", min: 5, max: 60, step: 1, v: 30 },
      { k: "tqL", n: "Моментын хязгаар", u: "кН·м", min: 5, max: 40, step: 0.5, v: 25 },
      { k: "dpL", n: "ΔP хязгаар (хөдөлгүүр)", u: "МПа", min: 1, max: 6, step: 0.1, v: 3.5 },
      { k: "rpm", n: "Эргэлт RPM", u: "эрг/мин", min: 40, max: 200, step: 5, v: 90 },
      { k: "L", n: "Гүн", u: "м", min: 500, max: 4000, step: 50, v: 2500 },
      { k: "kp", n: "PI өсгөлт Kp", u: "", min: 0.1, max: 5, step: 0.1, v: 1 },
      { k: "ti", n: "Интегралын хугацаа Ti", u: "с", min: 1, max: 60, step: 1, v: 10 },
      { k: "soft", n: "Soft-torque", bool: true, v: false },
      { k: "seq", n: "Давхарга", opts: [["homo", "Нэгэн төрлийн"], ["inter", "Хатуу үе давхарлагдсан"]], v: "homo" },
      { k: "fault", n: "Гажиг", opts: [["none", "Байхгүй"], ["wash", "Washout"], ["plug", "Цорго бөглөрөх"], ["kick", "Kick"], ["drift", "Мэдрэгчийн шилжилт"]], v: "none" },
      { k: "spd", n: "Хугацааны хурд", opts: [[1, "×1"], [5, "×5"], [20, "×20"]], v: 1 },
      { k: "plot", n: "График", opts: [["edr", "EDR (WOB, ROP, T, SPP)"], ["ss", "Гадаргын ба хошууны RPM"]], v: "edr" },
    ],
    actions: [{ k: "auto", n: "Авто өрөмчин: асаах", icon: "play", pri: true }, { k: "brake", n: "Тоормос суллах (дарж байх)", icon: "minus", hold: true }, { k: "step", n: "WOB +20 кН", icon: "plus" }, { k: "fault", n: "Гажиг оруулах", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, с", y: "Нормчилсон утга (0–1)", type: "line", series: [{ n: "WOB/250 кН", c: "#16a34a" }, { n: "ROP/60 м/ц", c: "#2563eb" }, { n: "T/40 кН·м", c: "#f59e0b" }, { n: "SPP/30 МПа", c: "#7c3aed" }] },
    cols: ["t, с", "WOB, кН", "ROP, м/ц", "T, кН·м", "SPP, МПа", "Идэвхтэй хязгаар", "SSS"],
    view: { pos: [0.4, 6.0, 15.0], target: [0, 2.6, -0.4] },
    reset() { NS.reseed(7007); init(); X.clearRows(); X.result(null); X.act("auto", { n: "Авто өрөмчин: асаах", on: false }); chartSet(); drawEDR(); drawOv(); },
    onParam(k) {
      if (k === "plot") chartSet();
      if (k === "L") { st.D = Math.max(st.D, +X.p.L); }
      if (k === "soft") { st.It = null; X.step(4); }
      if (k === "kp" || k === "ti") X.step(2);
      if (k === "seq" && X.p.seq === "inter") { st.nextF = st.D - +X.p.L + 3 + 12 * NS.u(); X.step(3); }
    },
    onAction(k, down) {
      if (k === "brake") { st.brake = !!down; if (down && st.auto) X.note("Авто горим идэвхтэй — гар тоормос нөлөөлөхгүй"); return; }
      if (down === false) return;
      if (k === "auto") { st.auto = !st.auto; st.Vf = st.vb; X.act("auto", { n: st.auto ? "Авто өрөмчин: унтраах" : "Авто өрөмчин: асаах", on: st.auto }); X.step(0); if (st.auto) X.step(1); }
      else if (k === "step") { X.setParam("wob", Math.min(250, +X.p.wob + 20)); X.step(2); }
      else if (k === "fault") { const f = X.p.fault; if (f === "none") { X.note("«Гажиг» параметрээс төрлийг сонгоно", true); return; } st.fault = f; st.fT = 0; st.drift = 0; X.note("Гажиг идэвхжлээ — EDR-ээс оношлоорой"); }
      else if (k === "rec") record();
    },
    tick(dt) {
      const sp = num(X.p.spd, 1), n = Math.min(4000, Math.round(dt * sp / DT));
      for (let i = 0; i < n; i++) { control(DT); simStep(DT); }
      // буфер (4 Гц сим. хугацаагаар)
      if ((st.sT += dt * sp) >= 0.25) { st.sT = 0; const j = B.i; B.t[j] = st.t; B.w[j] = st.Wm / 1e3 + NS.g(1); B.r[j] = st.ROP * 3600 * (1 + NS.g(0.02)); B.q[j] = st.Ts / 1e3 * (1 + NS.g(0.02)); B.p[j] = st.spp + NS.g(0.05); B.ns[j] = st.ws * 60 / TAU; B.nb[j] = Math.abs(st.wb) * 60 / TAU; B.i = (j + 1) % NB; B.n = Math.min(NB, B.n + 1); }
      // 3D
      const st0 = st.x % 9; td.position.y = FY + 5.2 - st0 * 0.5; seg(strU, RX, FY - 0.6, -1.2, RX, td.position.y - 0.25, -1.2); seg(strk, RX + 0.045, FY - 0.6, -1.2, RX + 0.045, td.position.y - 0.25, -1.2);
      strk.rotation.y = 0; strU.rotation.y = 0; quill.rotation.y = st.phs; strk.position.x = RX + Math.cos(st.phs) * 0.045; strk.position.z = -1.2 - Math.sin(st.phs) * 0.045;
      seg(lineM, RX + 0.28, FY + 6.6, -1.2, RX + 0.18, td.position.y + 0.85, -1.2);
      bha.rotation.y = st.phb; const wbN = Math.abs(st.wb) * 60 / TAU, rel = wbN / Math.max(1, +X.p.rpm);
      bitM.emissive.copy(X.col(st.stuck ? "#dc2626" : rel > 1.5 ? "#3b82f6" : "#16a34a")); bitM.emissiveIntensity = st.stuck ? 1.2 : rel > 1.5 ? 0.9 : 0.25;
      stick.rotation.x = st.auto ? 0 : st.brake ? 0.4 : 0; knob.position.z = st.auto ? 0 : st.brake ? 0.14 : 0;
      for (const k in lampM) lampM[k].emissiveIntensity = st.auto && st.act === k ? 2.2 : 0.05;
      const dg = diag(); st.alarm = dg; alarmM.emissiveIntensity = dg || st.SSS > 1 ? (Math.sin(st.t * 8) > 0 ? 2 : 0.2) : 0;
      setS(plcS, [st.auto ? `AUTO: ${LIMN[st.act] || "—"}` : "MANUAL", `v_бл ${nf(st.vb * 3600, 1)} м/ц`, `SSS ${nf(st.SSS, 2)}`]);
      setL(lblA, dg ? "⚠ " + dg : st.SSS > 1 ? `Stick-slip! SSS = ${nf(st.SSS, 2)}` : st.auto ? `Хязгаарлагч: ${LIMN[st.act] || ""}` : "");
      if (st.SSS > 1 && !st.ssN) { st.ssN = true; X.note(`Stick-slip илэрлээ (SSS = ${nf(st.SSS, 2)}) — RPM-ийг өсгөх, WOB бууруулах, soft-torque асаах`, true); } else if (st.SSS < 0.5) st.ssN = false;
      if (dg && st.fault && !st.fN) { st.fN = true; X.note("Оношлогоо: " + dg, true); X.step(5); }
      if (!st.fault) st.fN = false;
      if (edrG(dt)) { drawEDR(); replot(); }
      if (ovG(dt)) drawOv();
    },
    read() {
      const Wstr = AD.qdp * GR * +X.p.L * AD.BF / 1e3 + 120, hl = Wstr - st.Wm / 1e3, mse = st.ROP > 1e-5 ? (st.W / 0.0366 + TAU * (st.ws / TAU) * st.Ts / (0.0366 * st.ROP)) / 1e6 : null;
      return [RD("Идэвхтэй хязгаарлагч", st.auto ? LIMN[st.act] || "—" : "гар"), RD("WOB (мэдрэгч)", st.Wm / 1e3, "кН", 1), RD("Дэгээний ачаалал", hl + NS.g(1), "кН", 0), RD("Блокийн хурд", st.vb * 3600, "м/ц", 1), RD("ROP", st.ROP * 3600, "м/ц", 1),
        RD("RPM гадарга / хошуу", `${nf(st.ws * 60 / TAU, 0)} / ${nf(Math.abs(st.wb) * 60 / TAU, 0)}`, "эрг/мин"), RD("Момент (гадарга)", st.Ts / 1e3 * (1 + NS.g(0.02)), "кН·м", 2), RD("SPP", st.spp + NS.g(0.05), "МПа", 2), RD("ΔP (хөдөлгүүр)", st.dp, "МПа", 2),
        RD("MSE", mse, "МПа", 0), RD("Stick-slip SSS", st.SSS, "", 2), RD("Дохиолол", st.alarm || (st.SSS > 1 ? "stick-slip" : "—"))];
    },
    busy: () => st.auto || st.brake || st.W > 1e3,
    snap: () => ({ t: st.t, D: st.D, W: st.W, x: st.x, auto: st.auto, SSS: st.SSS, dmg: st.dmg, fault: st.fault }),
    load(s) { if (!s) return; st.t = fin(+s.t, 0); st.D = fin(+s.D, +X.p.L); st.W = fin(+s.W, 0); st.Wm = st.W; st.x = fin(+s.x, 0); st.auto = !!s.auto; st.SSS = fin(+s.SSS, 0); st.dmg = fin(+s.dmg, 0); st.fault = s.fault || null; X.act("auto", { n: st.auto ? "Авто өрөмчин: унтраах" : "Авто өрөмчин: асаах", on: st.auto }); },
  };
  return I;
};

/* ======================= бүртгэл ======================= */
L.sim("drl", (X, mode, sub) => (DR[mode] || DR.rig)(X, sub));
})();
