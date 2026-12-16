/* surgalt.mn — лабораторийн хөдөлгүүр «rock»: чулуулгийн механик, геотехник (уул уурхайн их сургуулийн бакалавр–магистрын хөтөлбөр).
   triax   — Хукийн үүрээр гурван тэнхлэгийн шахалт (σ₁–σ₃, Морын тойрог, Мор–Кулон ба Хук–Брауны тохируулга, E, ν, хэврэг–уян шилжилт)
   braz    — индекс туршилтууд: Бразилийн суналт, цэгэн ачаалал Is(50) (диаметр/тэнхлэг/жигд бус), Шмидтийн алх, хэт авианы Vp, E_dyn
   rmr     — ан цавын шугаман зураглал → RQD, RMR₈₉, Q, GSI, Хук–Брауны массын параметр, Q-бэхэлгээний диаграмм
   kine    — доод хагас бөмбөрцгийн стереограф тор, нягтын контур, ан цавын систем, хавтгай/шаантаг/хөмрөх нуралтын кинематик шалгалт
   plane   — хавтгай гулсалтын FS (суналтын ан цав, ус, сейсм, анкер), шаантган гулсалт (шаантгийн фактор), Монте-Карло PoF
   tunnel  — дугуй малталт: Киршийн шийд, хүчдэлийн өнгөт зураг, уян харимхай бус бүс, GRC–SCC (анкер, шүршмэл бетон), LDP
   pillar  — камер-баганан систем: нөлөөллийн талбай, цулын бат бэхийн томьёо, FS, авалт, загвар цулын шахалт, гинжин нуралт
   monitor — геотехникийн мониторинг: инклинометр (A0/A180, checksum), MPBX, чичиргээт утсан пьезометр, хур тунадас, TARP
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; талбайн/уурхайн объектыг масштабтай загвараар үзүүлнэ.
   Хэмжилтийн санамсаргүй хэлбэлзэл — үрээр (seed) тодорхойлогдох тул нэг дээж/өдөр дахин ачаалахад ижил утга гарна.
   Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GW = 9.81, GAMW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const sind = (a) => Math.sin(a * D2R), cosd = (a) => Math.cos(a * D2R), tand = (a) => Math.tan(a * D2R);
const wrap360 = (a) => ((a % 360) + 360) % 360;
const adiff = (a, b) => { const d = Math.abs(wrap360(a) - wrap360(b)); return d > 180 ? 360 - d : d; };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (keep/shared материалыг үлдээнэ)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
const keep = (m) => { m.userData.keep = true; return m; };
const swapGeo = (mesh, geo) => { const o = mesh.geometry; mesh.geometry = geo; if (o && o !== geo) o.dispose(); };
// үрээр тодорхойлогдох санамсаргүй тоо (mulberry32) — f() ∈ [0,1), f.g() ~ N(0,1), f.r(a,b)
function rng(seed) {
  let a = (seed >>> 0) || 1;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = f(); while (u < 1e-12) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.r = (x, y) => x + (y - x) * f();
  return f;
}
const hs = (...a) => { let h = 2166136261; for (const v of a) { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 0x9e; h = Math.imul(h, 16777619); } return h >>> 0; };
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
const sdev = (a) => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, under, over}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => o.flipy ? Y0 + (fy(v) - C) / (D - C) * ph : Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.001, 0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= xa - 1e-12 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), xx, Y0 + ph + 4); }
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
// хүчний сум: суурь (0,0,0)-оос +y чиглэлд урт len (үзүүр дээд талд); dir() — чиглэлийг өөрчилнө
function arrow3(X, c = "#dc2626", r = 0.05) {
  const g = new T.Group(), m = X.mat(c, { r: 0.4 });
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10), m); g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.6, r * 6, 14), m); g.add(hd);
  const A = { g, set(ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length(); g.visible = len > 1e-4; if (!g.visible) return; const hl = Math.min(r * 6, len * 0.5);
    g.position.set(ax, ay, az); g.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); sh.scale.set(1, Math.max(1e-4, len - hl), 1); sh.position.y = (len - hl) / 2; hd.scale.setScalar(hl / (r * 6)); hd.position.y = len - hl / 2; } };
  return A;
}
// манометр (нүүр +z тийш): {g, set(v)} — 270° шкал 0…max
function gauge(X, o = {}) {
  const r = o.r || 0.32, max = o.max || 100, g = new T.Group();
  const body = X.cyl(r, r, 0.14, o.body || "#2b3442", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.07; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.025, 8, 36), X.mat("#c7ccd4", { m: 0.9, r: 0.2 })); bez.position.z = 0.07; g.add(bez);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const a0 = -135 * D2R, a1 = 135 * D2R, nT = o.div || 10;
  if (o.red != null) { c.strokeStyle = "rgba(220,38,38,.75)"; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 104, a0 + (a1 - a0) * o.red / max - Math.PI / 2, a1 - Math.PI / 2); c.stroke(); }
  for (let i = 0; i <= nT * 5; i++) { const a = a0 + (a1 - a0) * i / (nT * 5), l = i % 5 === 0 ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = i % 5 === 0 ? 3 : 1.5; c.beginPath(); c.moveTo(Math.sin(a) * 112, -Math.cos(a) * 112); c.lineTo(Math.sin(a) * (112 - l), -Math.cos(a) * (112 - l)); c.stroke(); }
  c.font = F(20, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= nT; i += o.lblEvery || 2) { const a = a0 + (a1 - a0) * i / nT; c.fillText(String(+(max * i / nT).toFixed(1)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(18, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "МПа", 0, 46); if (o.label) { c.font = F(13, 700); c.fillText(o.label, 0, 70); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.072; g.add(face);
  const ng = new T.BoxGeometry(0.018, r * 0.86, 0.006); ng.translate(0, r * 0.86 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.08; g.add(needle);
  const hub = X.cyl(0.028, 0.028, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.08; g.add(hub);
  const gl = new T.Mesh(new T.CircleGeometry(r * 0.95, 32), X.glass()); gl.position.z = 0.09; gl.renderOrder = 2; g.add(gl);
  return { g, set(v) { needle.rotation.z = -(a0 + (a1 - a0) * clamp(fin(v) / max, 0, 1.02)); } };
}
// шахалтын пресс (хоёр баганат хүрээ): {g, ram, bh, crossY, platenY(), setUpper(y)}
function press(X, o = {}) {
  const g = new T.Group(), W = o.w || 3.4, D = o.d || 2.0, top = o.h || 7.4, bh = o.bh || 1.2, cx = o.cx || 1.3, col = o.col || "#2f4b6e";
  const base = X.rbox(W, bh, D, 0.08, col, { m: 0.45, r: 0.4 }); g.add(base);
  const plinth = X.box(W * 0.9, 0.06, D * 0.9, "#1f2937", { r: 0.8 }); plinth.position.y = -0.0; g.add(plinth);
  [-1, 1].forEach((s) => {
    const cl = X.cyl(0.14, 0.14, top - bh - 0.45, "#d7dce2", { m: 0.92, r: 0.18, seg: 20 }); cl.position.set(s * cx, bh, 0); g.add(cl);
    [bh + 0.02, top - 0.82, top + 0.02].forEach((y) => { const n = X.cyl(0.24, 0.24, 0.16, "#9aa3ad", { m: 0.8, r: 0.3, seg: 6 }); n.position.set(s * cx, y, 0); g.add(n); });
  });
  const cross = X.rbox(W, 0.8, D * 0.72, 0.06, col, { m: 0.45, r: 0.4 }); cross.position.y = top - 0.8; g.add(cross);
  const ram = new T.Group(); ram.position.y = bh; g.add(ram);
  const pist = X.cyl(0.5, 0.5, 0.3, "#d7dce2", { m: 0.92, r: 0.18, seg: 32 }); ram.add(pist);
  const plat = X.cyl(o.pr || 0.72, o.pr || 0.72, 0.18, "#a8b0b9", { m: 0.85, r: 0.25, seg: 36 }); plat.position.y = 0.3; ram.add(plat);
  const lc = X.cyl(0.42, 0.42, 0.42, "#c2c8cf", { m: 0.85, r: 0.25, seg: 32 }); lc.position.y = top - 0.8 - 0.42; g.add(lc);
  const lcl = X.text("LOAD CELL", { w: 0.6, size: 40, color: "#1f2937" }); lcl.position.set(0, top - 0.8 - 0.21, 0.425); g.add(lcl);
  const ext = rod(X, 0.17, "#d7dce2", { m: 0.92, r: 0.18 }); g.add(ext);
  const up = X.cyl(o.pr || 0.6, o.pr || 0.6, 0.16, "#a8b0b9", { m: 0.85, r: 0.25, seg: 36 }); g.add(up);
  const lbl = X.text(o.label || "2000 кН", { w: 1.1, size: 48, color: "#f8fafc" }); lbl.position.set(0, top - 0.4, D * 0.36 + 0.01); g.add(lbl);
  const P = { g, ram, base, bh, crossY: top - 0.8, platenY: () => ram.position.y + 0.48,
    setUpper(y) { const y1 = top - 0.8 - 0.42; up.position.y = y; ext.position.y = y + 0.16; ext.scale.y = Math.max(0.01, y1 - y - 0.16); } };
  P.setUpper(top - 2.6);
  return P;
}
// хүний энгийн дүрс (геологич/инженер): {g, arm(ангle), head}
function person(X, o = {}) {
  const g = new T.Group(), s = o.s || 1, vest = o.vest || "#f97316", pants = o.pants || "#1e3a5f";
  [-1, 1].forEach((k) => { const l = X.cyl(0.11 * s, 0.1 * s, 0.85 * s, pants, { seg: 10 }); l.position.set(k * 0.13 * s, 0.05 * s, 0); g.add(l); const b = X.rbox(0.2 * s, 0.1 * s, 0.32 * s, 0.03, "#3f2d1c"); b.position.set(k * 0.13 * s, 0, 0.05 * s); g.add(b); });
  const torso = X.rbox(0.5 * s, 0.68 * s, 0.3 * s, 0.1 * s, vest, { r: 0.7 }); torso.position.y = 0.88 * s; g.add(torso);
  const strip = X.box(0.51 * s, 0.05 * s, 0.31 * s, "#e5e7eb", { e: "#9ca3af", ei: 0.3 }); strip.position.y = 1.2 * s; g.add(strip);
  const head = X.sphere(0.15 * s, "#e0b48f", { seg: 16 }); head.position.y = 1.72 * s; g.add(head);
  const hat = new T.Mesh(new T.SphereGeometry(0.17 * s, 16, 8, 0, TAU, 0, Math.PI / 2), X.mat(o.hat || "#facc15", { r: 0.4 })); hat.position.y = 1.76 * s; g.add(hat);
  const brim = X.cyl(0.22 * s, 0.22 * s, 0.02 * s, o.hat || "#facc15", { r: 0.4 }); brim.position.y = 1.75 * s; g.add(brim);
  const arm = new T.Group(); arm.position.set(0.3 * s, 1.48 * s, 0); g.add(arm);
  const ua = X.cyl(0.06 * s, 0.055 * s, 0.6 * s, vest, { seg: 8 }); ua.rotation.x = Math.PI; arm.add(ua);
  const hand = X.sphere(0.065 * s, "#e0b48f", { seg: 10 }); hand.position.y = -0.62 * s; arm.add(hand);
  const arm2 = new T.Group(); arm2.position.set(-0.3 * s, 1.48 * s, 0); g.add(arm2);
  const ua2 = X.cyl(0.06 * s, 0.055 * s, 0.6 * s, vest, { seg: 8 }); ua2.rotation.x = Math.PI; arm2.add(ua2);
  const hand2 = X.sphere(0.065 * s, "#e0b48f", { seg: 10 }); hand2.position.y = -0.62 * s; arm2.add(hand2);
  return { g, arm, arm2, hand, hand2, head };
}

/* ---------- чулуулгийн бичил бүтэц (канвас бэлтгэл) ---------- */
const RTEX = {
  granite(c, W, H, R) { c.fillStyle = "#cbbfb4"; c.fillRect(0, 0, W, H); const P = [["#e3ad97", 0.34], ["#efe9e2", 0.28], ["#a49b93", 0.2], ["#26211f", 0.12], ["#c98f78", 0.06]];
    for (let i = 0; i < W * H / 16; i++) { let u = R(), k = 0; while (k < P.length - 1 && u > P[k][1]) { u -= P[k][1]; k++; } c.fillStyle = P[k][0]; c.beginPath(); c.ellipse(R() * W, R() * H, 1 + R() * 3.5, 1 + R() * 2.5, R() * 3, 0, TAU); c.fill(); } },
  sandstone(c, W, H, R) { c.fillStyle = "#cfb283"; c.fillRect(0, 0, W, H); for (let i = 0; i < W * H / 6; i++) { c.fillStyle = R() < 0.5 ? "rgba(120,85,45,.22)" : "rgba(255,245,220,.25)"; c.fillRect(R() * W, R() * H, 1.5, 1.5); }
    for (let y = 0; y < H; y += 9 + R() * 14) { c.strokeStyle = `rgba(140,95,50,${0.08 + R() * 0.14})`; c.lineWidth = 1 + R() * 2; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 32) c.lineTo(x, y + Math.sin(x * 0.02 + y) * 2); c.stroke(); } },
  limestone(c, W, H, R) { c.fillStyle = "#d4cfc2"; c.fillRect(0, 0, W, H); for (let i = 0; i < W * H / 10; i++) { c.fillStyle = R() < 0.5 ? "rgba(90,85,75,.14)" : "rgba(255,255,255,.3)"; c.fillRect(R() * W, R() * H, 1.4, 1.4); }
    for (let i = 0; i < 70; i++) { c.strokeStyle = "rgba(120,110,95,.45)"; c.lineWidth = 1.5; c.beginPath(); c.arc(R() * W, R() * H, 2 + R() * 5, R() * 3, R() * 3 + 2.5); c.stroke(); }
    for (let i = 0; i < 6; i++) { c.strokeStyle = "rgba(250,250,245,.6)"; c.lineWidth = 1; c.beginPath(); let x = R() * W, y = R() * H; c.moveTo(x, y); for (let k = 0; k < 8; k++) { x += R() * 30 - 8; y += R() * 20 - 10; c.lineTo(x, y); } c.stroke(); } },
  mudstone(c, W, H, R) { c.fillStyle = "#6d6862"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 2 + R() * 5) { c.fillStyle = `rgba(${R() < 0.5 ? "40,38,36" : "150,145,135"},${0.1 + R() * 0.18})`; c.fillRect(0, y, W, 1 + R() * 2); }
    for (let i = 0; i < W * H / 14; i++) { c.fillStyle = "rgba(30,28,26,.18)"; c.fillRect(R() * W, R() * H, 1, 1); } },
  coal(c, W, H, R) { c.fillStyle = "#1e1e21"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 3 + R() * 8) { c.fillStyle = R() < 0.5 ? "rgba(90,92,104,.55)" : "rgba(10,10,12,.6)"; c.fillRect(0, y, W, 1 + R() * 3); }
    for (let x = 0; x < W; x += 10 + R() * 18) { c.strokeStyle = "rgba(170,170,185,.35)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + R() * 4, H); c.stroke(); } },
  porphyry(c, W, H, R) { c.fillStyle = "#7c8272"; c.fillRect(0, 0, W, H); for (let i = 0; i < W * H / 8; i++) { c.fillStyle = R() < 0.5 ? "rgba(40,45,38,.22)" : "rgba(170,175,160,.2)"; c.fillRect(R() * W, R() * H, 1.3, 1.3); }
    for (let i = 0; i < W * H / 260; i++) { c.save(); c.translate(R() * W, R() * H); c.rotate(R() * 3); c.fillStyle = R() < 0.7 ? "#e9e4d8" : "#d7a68c"; c.fillRect(-4, -2, 6 + R() * 7, 3 + R() * 3); c.restore(); }
    for (let i = 0; i < W * H / 700; i++) { c.fillStyle = "#d4b13c"; c.fillRect(R() * W, R() * H, 2, 2); }
    for (let i = 0; i < 4; i++) { c.strokeStyle = "rgba(236,240,230,.55)"; c.lineWidth = 1.5 + R() * 2; c.beginPath(); c.moveTo(R() * W, 0); c.lineTo(R() * W, H); c.stroke(); } },
  slate(c, W, H, R) { c.fillStyle = "#4c5560"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 1.5 + R() * 3) { c.fillStyle = `rgba(${R() < 0.5 ? "25,30,38" : "120,130,140"},${0.12 + R() * 0.2})`; c.fillRect(0, y, W, 1); }
    for (let i = 0; i < W * H / 900; i++) { c.fillStyle = "rgba(220,200,120,.5)"; c.fillRect(R() * W, R() * H, 1.5, 1.5); } },
};
function rockCanvas(kind, seed, W = 512, H = 256) { const [cv, c] = canvas(W, H), R = rng(seed); (RTEX[kind] || RTEX.granite)(c, W, H, R); return cv; }
// чулуулгийн шинж чанар (их сургуулийн лабын ердийн утга; ISRM / Hoek 2007 жишээ)
const ROCK = {
  granite: { n: "Боржин (Налайх, бүдүүн мөхлөгт)", tex: "granite", sci: 180, mi: 32, E: 60, nu: 0.22, gam: 26.5, sat: 0.06, K: 23, Vp: 5600 },
  sand: { n: "Элсэн чулуу (Таван толгой)", tex: "sandstone", sci: 70, mi: 17, E: 18, nu: 0.2, gam: 23.5, sat: 0.25, K: 20, Vp: 3600 },
  lime: { n: "Шохойн чулуу (Хөтөл)", tex: "limestone", sci: 100, mi: 12, E: 45, nu: 0.27, gam: 26.5, sat: 0.1, K: 22, Vp: 5200 },
  mud: { n: "Аргиллит", tex: "mudstone", sci: 35, mi: 6, E: 10, nu: 0.28, gam: 24.5, sat: 0.3, K: 15, Vp: 2900 },
  coal: { n: "Нүүрс (битум)", tex: "coal", sci: 22, mi: 12, E: 3.5, nu: 0.3, gam: 13.5, sat: 0.15, K: 13, Vp: 2300 },
  porph: { n: "Порфир (Cu-Mo хүдэр, Оюу толгой)", tex: "porphyry", sci: 140, mi: 20, E: 50, nu: 0.24, gam: 27.0, sat: 0.08, K: 22, Vp: 5300 },
};

/* ---------- цөмийн дээж: хагарлын хавтгайгаар зүссэн цилиндр ---------- */
// part: 0 — бүтэн, −1 — доод хагас, +1 — дээд хагас; th — хавтгайн σ₃ (хэвтээ)-аас хазайлт, °; bulge — торх хэлбэр
function coreGeo(r, h, th, part = 0, bulge = 0, seg = 36) {
  const g = new T.CylinderGeometry(r, r, h, seg, 24, false); g.translate(0, h / 2, 0);
  const pos = g.attributes.position, t = Math.tan(clamp(th, 1, 89) * D2R);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (bulge) { const f = 1 + bulge * Math.sin(Math.PI * clamp(y / h, 0, 1)); x *= f; z *= f; }
    if (part) { const yp = clamp(h / 2 + x * t, 0, h); y = part < 0 ? Math.min(y, yp) : Math.max(y, yp); }
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}
// 270°-ын зүсэлттэй бүрхүүл (урд талын ¼-ийг авсан) — Хукийн үүр, мембраны зүсэлтэд
const CUT0 = Math.PI / 4, CUTL = Math.PI * 1.5;
function cutShell(X, r, h, m) { const g = new T.CylinderGeometry(r, r, h, 40, 1, true, CUT0, CUTL); g.translate(0, h / 2, 0); return new T.Mesh(g, m); }
function cutRing(X, r0, r1, m) { const g = new T.RingGeometry(r0, r1, 40, 1, CUT0 - Math.PI / 2, CUTL); const me = new T.Mesh(g, m); me.rotation.x = -Math.PI / 2; return me; }
function cutFaces(X, r0, r1, h, m) { const g = new T.Group(); [CUT0, CUT0 + CUTL].forEach((th) => { const p = new T.Mesh(new T.PlaneGeometry(r1 - r0, h), m); const rc = (r0 + r1) / 2; p.position.set(rc * Math.sin(th), h / 2, rc * Math.cos(th)); p.rotation.y = th - Math.PI / 2; g.add(p); }); return g; }

const RK = {};

/* ======================= triax — Хукийн үүрээр гурван тэнхлэгийн шахалт ======================= */
RK.triax = (X) => {
  const PX = -0.7, A_m2 = Math.PI * 0.054 ** 2 / 4, Dsp = 0.54, rS = Dsp / 2;
  const rock = () => ROCK[X.p.rock] || ROCK.granite;
  /* ---- 3D: пресс, Хукийн үүр ---- */
  const pr = press(X, { h: 7.6, label: "2000 кН · 0.5–1 МПа/с" }); X.add(pr.g, PX, 0, 0);
  X.tag(pr.base, "Шахалтын пресс 2000 кН (сервогидравлик, ачааллын хурдыг тогтмол барина)");
  const cellG = new T.Group(); pr.ram.add(cellG); cellG.position.y = 0.48;
  const steelM = X.mat("#aeb6bf", { m: 0.88, r: 0.28, side: 2 }), cutM = X.mat("#d3d8de", { m: 0.75, r: 0.35, side: 2 });
  const sleeveM = own(X, "#191c21", { r: 0.75, side: true }), oilM = own(X, "#d9a21b", { r: 0.15, op: 0.4, side: true });
  const rockM = keep(own(X, "#ffffff", { r: 0.85 })), gougeM = keep(own(X, "#f4efe4", { r: 0.95, e: "#6b6256", ei: 0.15 }));
  const seatL = X.cyl(rS, rS, 0.22, "#c2c8cf", { m: 0.85, r: 0.25 }); cellG.add(seatL);
  const sphL = new T.Mesh(new T.SphereGeometry(0.3, 24, 10, 0, TAU, Math.PI / 2, Math.PI / 2), X.mat("#c2c8cf", { m: 0.85, r: 0.25 })); sphL.position.y = 0.0; cellG.add(sphL); sphL.visible = false;
  const spec = new T.Group(); spec.position.y = 0.22; cellG.add(spec);
  const lower = new T.Mesh(new T.BufferGeometry(), [rockM, gougeM, rockM]), upper = new T.Mesh(new T.BufferGeometry(), [rockM, rockM, gougeM]);
  spec.add(lower, upper); X.tag(lower, "Цөмийн дээж NX (D = 54 мм), төгсгөл ±0.02 мм тэгш"); X.tag(upper, "Цөмийн дээж NX (D = 54 мм)");
  const seatU = X.cyl(rS, rS, 0.22, "#c2c8cf", { m: 0.85, r: 0.25 }); cellG.add(seatU);
  const sphU = new T.Mesh(new T.SphereGeometry(0.3, 24, 10, 0, TAU, 0, Math.PI / 2), X.mat("#c2c8cf", { m: 0.85, r: 0.25 })); cellG.add(sphU);
  X.tag(sphU, "Бөмбөлөг суурь — ачааллыг тэнхлэгийн дагуу төвлөрүүлнэ");
  const cell = new T.Group(); cellG.add(cell);
  const gaugeA = X.box(0.05, 0.24, 0.012, "#e5e7eb", { e: "#94a3b8", ei: 0.2 }), gaugeL = X.box(0.2, 0.05, 0.012, "#e5e7eb", { e: "#94a3b8", ei: 0.2 });
  spec.add(gaugeA, gaugeL); X.tag(gaugeA, "Тэнхлэгийн тензодатчик (ε_a)"); X.tag(gaugeL, "Тойргийн тензодатчик (ε_l)");
  let cellH = 1, specL = 1.19;
  function buildCell() {
    kill(cell.children[0]); const cg = new T.Group(); cell.add(cg);
    const h = specL - 0.12, R0 = 0.8, Rb = 0.4; cg.position.y = 0.28;
    const outer = cutShell(X, R0, h, steelM), bore = cutShell(X, Rb, h, steelM); cg.add(outer, bore);
    const capT = cutRing(X, rS + 0.02, R0, cutM); capT.position.y = h; cg.add(capT); const capB = cutRing(X, rS + 0.02, R0, cutM); cg.add(capB);
    cg.add(cutFaces(X, Rb, R0, h, cutM));
    const sl = cutShell(X, rS + 0.025, h + 0.06, sleeveM); sl.position.y = -0.03; cg.add(sl);
    const oil = cutShell(X, Rb - 0.03, h - 0.02, oilM); oil.position.y = 0.01; oil.renderOrder = 2; cg.add(oil);
    const port = X.cyl(0.07, 0.07, 0.3, "#9aa3ad", { m: 0.85, r: 0.3 }); port.rotation.z = -Math.PI / 2; port.position.set(R0, h * 0.5, 0); cg.add(port);
    const lbl = X.text("HOEK CELL · NX", { w: 0.9, size: 40, color: "#1f2937" }); lbl.position.set(-0.56, h * 0.62, 0.56); lbl.rotation.y = -Math.PI / 4; cg.add(lbl);
    X.tag(outer, "Хукийн үүр (σ₃ ≤ 70 МПа): ган их бие, урд талыг нь зүсэж харуулав"); X.tag(sl, "Резинэн мембран — тос дээжинд нэвтрэхгүй"); X.tag(oil, "Тосны цагираг зай — хажуугийн даралт σ₃");
    cellH = h; shadow(cg);
  }
  const hose = new T.Group(); X.add(hose);
  // гар насос, манометр
  const pump = new T.Group(); X.add(pump, 3.35, 0, 1.0, -0.35);
  pump.add(X.rbox(1.9, 0.14, 0.8, 0.04, "#334155", { r: 0.5 }));
  const res = X.cyl(0.22, 0.22, 1.2, "#b91c1c", { r: 0.45 }); res.rotation.z = Math.PI / 2; res.position.set(0.55, 0.38, 0); pump.add(res);
  const pb = X.cyl(0.13, 0.15, 0.8, "#cbd2d9", { m: 0.85, r: 0.25 }); pb.position.set(-0.45, 0.14, 0); pump.add(pb);
  const lever = new T.Group(); lever.position.set(-0.45, 0.98, 0); pump.add(lever);
  { const lr = X.cyl(0.035, 0.035, 1.35, "#cbd2d9", { m: 0.85, r: 0.25 }); lr.rotation.z = -Math.PI / 2; lever.add(lr); const gr = X.cyl(0.06, 0.06, 0.32, "#111827", { r: 0.6 }); gr.rotation.z = -Math.PI / 2; gr.position.x = 1.2; lever.add(gr); }
  const riser = X.cyl(0.04, 0.04, 0.9, "#cbd2d9", { m: 0.85 }); riser.position.set(-0.85, 0.14, 0.1); pump.add(riser);
  const pg = gauge(X, { r: 0.36, max: 100, unit: "МПа", label: "σ₃ (тосны даралт)", red: 70 }); pg.g.position.set(-0.85, 1.25, 0.12); pump.add(pg.g);
  X.tag(pump, "Гар гидравлик насос (σ₃ 0–70 МПа), манометр 100 МПа");
  // бүртгэгч ба монитор
  const lg1 = X.device({ w: 2.3, h: 1.45, d: 1.3, color: "#e9edf3", screen: { w: 1.95, h: 0.9, y: 0.86, px: 440, bg: "#0b1a12" }, label: "DATA LOGGER · 8 CH" }); X.add(lg1.g, -4.75, 0, 0.75, 0.32);
  X.tag(lg1.g, "Тензодатчикийн бүртгэгч (¼-гүүр, 10 Гц) — ε_a, ε_l, F, σ₃");
  const bd = board(X, 5.6, 3.1, { px: 1200, y: 1.15 }); X.add(bd.g, 4.75, 0, -2.6, -0.08);
  X.tag(bd.g, "Самбар: σ₁ – σ₃ диаграм ба Морын тойрог (бүртгэсэн туршилтууд)");
  // эвдэрсэн дээжүүдийн тавиур
  const tray = X.add(X.box(3.8, 0.07, 0.95, "#64748b", { m: 0.4, r: 0.5 }), -4.7, 0, -1.75);
  X.tag(tray, "Эвдэрсэн дээжүүд: σ₃ өсөх тусам хагарлын хавтгай хэвтэх (θ = 45° + φ/2 буурна)");
  const slots = Array.from({ length: 6 }, (_, i) => { const s = new T.Group(); X.add(s, -6.25 + i * 0.62, 0.07, -1.75); return s; });
  const slotLbl = slots.map((s, i) => { const t = X.text(String(i + 1), { w: 0.22, size: 48, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, 0.03, 0.4); t.rotation.x = -Math.PI / 2; s.parent.add(t); t.position.set(s.position.x, 0.08, -1.32); t.visible = false; return t; });
  const calip = new T.Group(); X.add(calip, -1.9, 0, 2.55, 0.3);
  { calip.add(X.box(1.6, 0.03, 0.12, "#d1d5db", { m: 0.85 })); const j1 = X.box(0.06, 0.03, 0.45, "#d1d5db", { m: 0.85 }); j1.position.set(-0.77, 0, -0.16); calip.add(j1); const j2 = X.box(0.06, 0.03, 0.45, "#d1d5db", { m: 0.85 }); j2.position.set(-0.2, 0, -0.16); calip.add(j2); }
  X.tag(calip, "Штангенциркуль 0.02 мм — D, L хэмжинэ (L/D = 2–2.5)");
  const ov = X.overlay({ title: "Тензодатчик: σ₁ − σ₃ – ε (шууд)", w: 260, h: 180 });
  const lblS = X.label("", [PX, 5.2, 0.9], { cls: "big" });
  X.label("Хукийн үүр", [PX + 1.0, 2.2, 0.8]); X.label("Гар насос", [3.1, 1.95, 1.2]); X.label("Бүртгэгч", [-4.75, 1.85, 0.9]);

  /* ---- загвар, төлөв ---- */
  let st = "idle", p = 0, sd = 0, ea = 0, el = 0, sp = null, nSp = 0, tests = [], fitR = null, tq = 0, acc = 1, curve = [], post = 0, leverA = 0, failedOnce = false, bulgeDone = false;
  const gLive = gate(12), gScr = gate(8);
  function mkSpec() {
    const R = rock(), sat = X.p.wet === "sat", seed = hs("triax", X.p.rock, sat, nSp), r = rng(seed), cv = +X.p.varb / 100;
    const LD = +X.p.ld, fLD = (7 + 2 / LD) / 8, fRate = 1 + 0.035 * lg(+X.p.rate / 0.8), fSat = sat ? 1 - R.sat : 1;
    const g1 = r.g(), sci = R.sci * fSat * fLD * fRate * Math.exp(cv * g1 - cv * cv / 2), mi = R.mi * (1 + 0.08 * r.g());
    const E = R.E * (sat ? 0.9 : 1) * (1 + 0.06 * r.g()), nu = clamp(R.nu + 0.02 * r.g(), 0.08, 0.42);
    bulgeDone = false; sp = { seed, sci, mi, E, nu, LD, rAng: r.g(), rN: rng(seed ^ 0x5bd1e995), Dm: 54 + 0.3 * r.g(), Lm: 54 * LD + 0.6 * r.g() };
    specL = Dsp * LD; rockM.map?.dispose(); rockM.map = ctex(rockCanvas(R.tex, seed)); rockM.needsUpdate = true;
    swapGeo(lower, coreGeo(rS, specL, 45, 0)); swapGeo(upper, new T.BufferGeometry()); upper.position.set(0, 0, 0);
    gaugeA.position.set(0, specL / 2, rS + 0.004); gaugeL.position.set(0.0, specL / 2 - 0.2, rS + 0.004);
    gaugeA.visible = gaugeL.visible = !!X.p.sg;
    seatU.position.y = 0.22 + specL; sphU.position.y = 0.44 + specL; buildCell(); placeUpper(); routeHose();
  }
  // HB-ийн «жинхэнэ» бат бэх ба энэ σ₃-ийн шүргэгч φ
  const peakS1 = (s3) => s3 + sp.sci * Math.sqrt(Math.max(0, sp.mi * s3 / sp.sci + 1));
  const tanPhi = (s3) => { const k = 1 + sp.mi / (2 * Math.sqrt(sp.mi * s3 / sp.sci + 1)); return Math.asin((k - 1) / (k + 1)) * R2D; };
  function failMode(s3, s1) { const ratio = s3 > 0 ? s1 / s3 : Infinity, du = clamp((6 - ratio) / 2.6, 0, 1); const m = s3 < 0.03 * sp.sci ? "split" : du < 0.6 ? "shear" : "duct"; return { du, m }; }
  const MODEN = { split: "тэнхлэгийн дагуу хуваагдал", shear: "зүсэлтийн хавтгай", duct: "уян (торх хэлбэрт) эвдрэл" };
  // σ–ε загвар (σd = σ₁ − σ₃, МПа; ε — ‰)
  function strainAt(s3, sdv, sdp) {
    const Ee = sp.E * (1 + 0.15 * s3 / sp.sci), x = sdv / Math.max(1e-6, sdp);
    const ecc = 0.4 * (1 - s3 / (s3 + 15)), eaV = sdv / Ee + ecc * (1 - Math.exp(-sdv / (0.08 * sdp))) + 0.15 * (sdp / Ee) * x ** 6;
    const elV = -sp.nu * sdv / Ee * (1 + 3 * Math.max(0, x - 0.6) ** 2 / 0.16);
    return [eaV, elV];
  }
  function placeUpper() { pr.setUpper(pr.bh + 0.48 + 0.44 + specL + 0.3); }
  function routeHose() {
    kill(hose.children[0]); const hg = new T.Group(); hose.add(hg);
    const y = pr.bh + 0.48 + 0.28 + cellH * 0.5, a = [PX + 0.95, y, 0], b = [2.95, 0.35, 0.85];
    hg.add(X.tube([a, [a[0] + 0.6, y - 0.1, 0.2], [1.6, 0.25, 0.9], [2.4, 0.12, 1.25], b], 0.045, "#111827", { r: 0.55 }));
    if (X.p.sg) { const c = [PX + 0.95, y + 0.15, 0.05]; hg.add(X.tube([c, [PX + 0.6, y + 1.4, 0.6], [-2.6, 1.6, 0.9], [-3.6, 0.95, 0.95]], 0.022, "#dc2626", { r: 0.5 })); hg.add(X.tube([[c[0], c[1] + 0.05, c[2]], [PX + 0.62, y + 1.5, 0.66], [-2.6, 1.7, 0.98], [-3.6, 1.05, 1.0]], 0.022, "#2563eb", { r: 0.5 })); }
  }
  function showBroken(slot, t) {
    const s = slots[slot]; s.children.slice().forEach((ch) => kill(ch));
    const R = ROCK[t.rock] || ROCK.granite, m = own(X, "#ffffff", { r: 0.85, map: ctex(rockCanvas(R.tex, t.seed, 256, 128)) }), L2 = Dsp * t.LD, gr = new T.Group(); s.add(gr);
    const mm = [m, gougeM, m], mu = [m, m, gougeM];
    if (t.mode === "duct") { gr.add(new T.Mesh(coreGeo(rS * 0.95, L2 * 0.96, 45, 0, 0.09), m)); }
    else { const lo = new T.Mesh(coreGeo(rS, L2, t.th, -1), mm), up = new T.Mesh(coreGeo(rS, L2, t.th, 1), mu); const d = 0.09; up.position.set(-d * Math.cos(t.th * D2R), d * Math.sin(t.th * D2R), 0); gr.add(lo, up); }
    gr.rotation.y = 0.5; shadow(gr);
    X.tag(gr, `№${slot + 1}: σ₃ = ${nf(t.s3, 1)} МПа, σ₁ = ${nf(t.s1, 0)} МПа, θ = ${nf(t.th, 0)}° — ${MODEN[t.mode]}`);
    slotLbl[slot].visible = true;
  }
  function fit() {
    const pts = tests.map((t) => [t.s3, t.s1]);
    if (pts.length < 2 || Math.max(...pts.map((q) => q[0])) - Math.min(...pts.map((q) => q[0])) < 1) { fitR = null; return null; }
    const mc = X.linfit(pts), b = mc.a, a = mc.b, phi = Math.asin(clamp((b - 1) / (b + 1), -0.99, 0.99)), c = a * (1 - Math.sin(phi)) / (2 * Math.cos(phi));
    const hb = X.linfit(tests.map((t) => [t.s3, (t.s1 - t.s3) ** 2]));
    let sci = NaN, mi = NaN; if (hb && hb.b > 0) { sci = Math.sqrt(hb.b); mi = hb.a / sci; }
    fitR = { b, a, phi: phi * R2D, c, sc: a, r2: mc.r2, sci, mi, r2h: hb ? hb.r2 : NaN, st: sci / mi, s3max: Math.max(...tests.map((t) => t.s3)) };
    return fitR;
  }
  const hbS1 = (s3) => fitR && fitR.sci > 0 && fitR.mi > 0 ? s3 + fitR.sci * Math.sqrt(Math.max(0, fitR.mi * s3 / fitR.sci + 1)) : NaN;
  // Балмерын арга: HB → (σn, τ)
  function hbEnv() { const out = []; if (!fitR || !(fitR.sci > 0 && fitR.mi > 0)) return out; const s3a = -fitR.sci / fitR.mi * 0.999;
    for (let i = 0; i <= 40; i++) { const s3 = s3a + (Math.max(fitR.s3max, 5) * 1.15 - s3a) * (i / 40) ** 1.6, s1 = hbS1(s3), k = 1 + fitR.mi / (2 * Math.sqrt(Math.max(1e-9, fitR.mi * s3 / fitR.sci + 1)));
      out.push([(s1 + s3) / 2 - (s1 - s3) / 2 * (k - 1) / (k + 1), (s1 - s3) * Math.sqrt(k) / (k + 1)]); } return out; }
  /* ---- график ---- */
  function chart() {
    const v = X.p.gv;
    if (v === "s13") {
      const xm = Math.max(10, ...tests.map((t) => t.s3)) * 1.15;
      X.chartCfg({ x: "Хажуугийн даралт σ₃, МПа", y: "Эвдрэлийн σ₁, МПа", type: "scatter", fit: true, xr: [0, xm], yr: undefined, series: [{ n: "Туршилт (MC шулуун — тасархай)", c: "#2563eb" }, { n: "Хук–Браун (тохируулга)", c: "#e11d48" }], lines: fitR && fitR.sci > 0 ? [{ x: 0.5 * fitR.sci > xm ? xm * 0.98 : 0.5 * fitR.sci, n: "0.5σci", c: "#a16207" }] : [] });
      X.plotSet(0, tests.map((t) => [+t.s3.toFixed(2), +t.s1.toFixed(1)]));
      const hb = []; if (fitR && fitR.sci > 0) for (let i = 0; i <= 26; i++) { const s3 = xm * i / 26; hb.push([+s3.toFixed(2), +hbS1(s3).toFixed(1)]); } X.plotSet(1, hb);
    } else if (v === "mohr") {
      const S = tests.slice(-8), smax = Math.max(50, ...S.map((t) => t.s1)) * 1.04, smin = fitR && fitR.sci > 0 ? -fitR.sci / fitR.mi * 1.3 : 0;
      const ser = S.map((t, i) => ({ n: "", c: ["#2563eb", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#db2777", "#65a30d", "#64748b"][i % 8] })).concat([{ n: "Мор–Кулон", c: "#0f172a" }, { n: "Хук–Браун", c: "#e11d48" }]);
      X.chartCfg({ x: "Хэвийн хүчдэл σ, МПа", y: "Шүргэх хүчдэл τ, МПа", type: "line", fit: false, xr: [Math.min(0, smin), smax], yr: [0, smax * 0.62], series: ser, lines: [] });
      S.forEach((t, i) => { const c0 = (t.s1 + t.s3) / 2, rd = (t.s1 - t.s3) / 2, pts = []; for (let k = 0; k <= 36; k++) { const a = Math.PI * k / 36; pts.push([+(c0 - rd * Math.cos(a)).toFixed(2), +(rd * Math.sin(a)).toFixed(2)]); } X.plotSet(i, pts); });
      if (fitR) { const tp = Math.tan(fitR.phi * D2R), s0 = Math.max(-fitR.c / Math.max(tp, 1e-3), Math.min(0, smin)); X.plotSet(S.length, [[+s0.toFixed(2), +(fitR.c + s0 * tp).toFixed(2)], [+smax.toFixed(1), +(fitR.c + smax * tp).toFixed(2)]]); X.plotSet(S.length + 1, hbEnv().map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)])); }
      else { X.plotSet(S.length, []); X.plotSet(S.length + 1, []); }
    } else {
      const S = tests.slice(-6), ser = S.map((t) => ({ n: `σ₃=${nf(t.s3, 0)}` })).concat([{ n: "одоогийн ε_a", c: "#0f172a" }, { n: "ε_l", c: "#94a3b8" }]);
      X.chartCfg({ x: "Деформаци ε, ‰ (ε_l — сөрөг)", y: "σ₁ − σ₃, МПа", type: "line", fit: false, xr: undefined, yr: undefined, series: ser, lines: [] });
      S.forEach((t, i) => X.plotSet(i, t.curve.map((q) => [q[0], q[1]])));
      X.plotSet(S.length, curve.map((q) => [q[0], q[1]])); X.plotSet(S.length + 1, curve.map((q) => [q[2], q[1]]));
    }
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "σ₁ – σ₃: Мор–Кулон ба Хук–Браун", 24, 30, { f: F(30, 800) });
      const xm = Math.max(10, ...tests.map((t) => t.s3)) * 1.2, ym = Math.max(60, ...tests.map((t) => t.s1)) * 1.12;
      const S = [{ pts: tests.map((t) => [t.s3, t.s1]), c: "#2563eb", dots: 8, line: false }];
      if (fitR) { S.push({ pts: [[0, fitR.a], [xm, fitR.a + fitR.b * xm]], c: "#0f172a", w: 3, dash: [12, 8] }); const hb = []; for (let i = 0; i <= 40; i++) { const s3 = xm * i / 40; hb.push([s3, hbS1(s3)]); } S.push({ pts: hb, c: "#e11d48", w: 3.5 }); }
      gplot(c, 6, 56, 580, H - 62, S, { xr: [0, xm], yr: [0, ym], xl: "σ₃, МПа", yl: "σ₁, МПа", fs: 22,
        over: (sx, sy, X0, Y0) => { if (fitR) { txt(c, `MC: σ₁ = ${nf(fitR.a, 1)} + ${nf(fitR.b, 2)}·σ₃`, X0 + 12, Y0 + 22, { f: F(22, 800), c: "#0f172a", halo: "#fff" }); txt(c, `HB: σci = ${nf(fitR.sci, 0)} МПа, mi = ${nf(fitR.mi, 1)}`, X0 + 12, Y0 + 50, { f: F(22, 800), c: "#e11d48", halo: "#fff" }); }
          else txt(c, "≥ 2 туршилт (өөр σ₃) бүртгэнэ", X0 + 20, Y0 + 26, { f: F(22, 700), c: "#94a3b8" }); } });
      txt(c, "Морын тойрог, бүрхүүл", 614, 30, { f: F(30, 800) });
      const sm = Math.max(60, ...tests.map((t) => t.s1)) * 1.05, s0 = fitR && fitR.sci > 0 ? Math.min(0, -fitR.sci / fitR.mi * 1.3) : 0;
      const env = []; if (fitR) { const tp = Math.tan(fitR.phi * D2R); env.push({ pts: [[Math.max(s0, -fitR.c / tp), Math.max(0, fitR.c + Math.max(s0, -fitR.c / tp) * tp)], [sm, fitR.c + sm * tp]], c: "#0f172a", w: 3, dash: [12, 8] }); env.push({ pts: hbEnv(), c: "#e11d48", w: 3.5 }); }
      const PALc = ["#2563eb", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#db2777", "#65a30d", "#64748b"];
      gplot(c, 600, 56, 592, H - 62, env, { xr: [s0, sm], yr: [0, (sm - s0) * 0.56], xl: "σ, МПа", yl: "τ, МПа", fs: 22,
        under: (sx, sy) => { tests.slice(-8).forEach((t, i) => { const c0 = (t.s1 + t.s3) / 2, rd = (t.s1 - t.s3) / 2; c.strokeStyle = PALc[i % 8]; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 60; k++) { const a = Math.PI * k / 60, x = sx(c0 - rd * Math.cos(a)), y = sy(rd * Math.sin(a)); if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }); },
        over: (sx, sy, X0, Y0) => { if (fitR) txt(c, `c = ${nf(fitR.c, 1)} МПа, φ = ${nf(fitR.phi, 1)}°`, X0 + 12, Y0 + 22, { f: F(22, 800), c: "#0f172a", halo: "#fff" }); } });
    });
  }
  function drawOv() {
    const o = ov.ctx, W = ov.W, H = ov.H; o.fillStyle = "#0b1020"; o.fillRect(0, 0, W, H);
    const pk = sp ? peakS1(Math.max(p, 0)) - Math.max(p, 0) : 100, ym = Math.max(20, pk * 1.15), xm0 = curve.length ? Math.min(...curve.map((q) => q[2])) : -1, xm1 = curve.length ? Math.max(...curve.map((q) => q[0])) : 3;
    const x0 = 34, x1 = W - 8, y0 = 12, y1 = H - 28, xa = Math.min(-0.5, xm0 * 1.1), xb = Math.max(1, xm1 * 1.1), sx = (v) => x0 + (v - xa) / (xb - xa) * (x1 - x0), sy = (v) => y1 - v / ym * (y1 - y0);
    o.strokeStyle = "#334155"; o.lineWidth = 1; o.beginPath(); o.moveTo(sx(0), y0); o.lineTo(sx(0), y1); o.moveTo(x0, y1); o.lineTo(x1, y1); o.stroke();
    const line = (k, col) => { o.strokeStyle = col; o.lineWidth = 2.2; o.beginPath(); curve.forEach((q, i) => (i ? o.lineTo(sx(q[k]), sy(q[1])) : o.moveTo(sx(q[k]), sy(q[1])))); o.stroke(); };
    if (curve.length > 1) { line(0, "#7dffb2"); line(2, "#60a5fa"); const ev = curve.map((q) => [q[0] + 2 * q[2], q[1]]); o.strokeStyle = "#fbbf24"; o.setLineDash([4, 3]); o.beginPath(); ev.forEach((q, i) => (i ? o.lineTo(sx(q[0]), sy(q[1])) : o.moveTo(sx(q[0]), sy(q[1])))); o.stroke(); o.setLineDash([]); }
    txt(o, "ε_a", x1 - 30, y0 + 8, { f: F(11, 800), c: "#7dffb2" }); txt(o, "ε_l", x0 + 4, y0 + 8, { f: F(11, 800), c: "#60a5fa" }); txt(o, "ε_v", x0 + 34, y0 + 8, { f: F(11, 800), c: "#fbbf24" });
    txt(o, `ε, ‰   σ₁−σ₃ ${nf(sd, 1)} МПа`, (x0 + x1) / 2, H - 12, { f: F(11, 700), c: "#94a3b8", a: "center" });
    txt(o, nf(ym, 0), x0 - 4, y0 + 4, { f: F(10, 700), c: "#94a3b8", a: "right" });
  }
  function scr() {
    const F1 = (pk) => (pk * A_m2 * 1000);
    setS(lg1.scr, [`σ₃ ${p.toFixed(1)} МПа`, `F ${F1(sd + p).toFixed(1)} кН`, `σ₁ ${(sd + p).toFixed(1)} МПа`, X.p.sg ? `εa ${ea.toFixed(3)} ‰` : "εa — (LVDT)"]);
  }
  function startLoad() {
    if (st === "conf" || st === "load" || st === "post") { X.note("Туршилт явагдаж байна", true); return; }
    if (st === "done") { X.note("Дээж эвдэрсэн — «Дараагийн дээж» товчийг дарна", true); return; }
    const tgt = +X.p.s3;
    if (tgt > 0 && p < tgt - 0.05) { X.note(`Эхлээд хажуугийн даралтыг σ₃ = ${tgt} МПа-д хүргэнэ (насос)`, true); return; }
    st = "load"; sd = 0; curve = []; tq = 0; const pk = peakS1(p) - p; acc = Math.max(4, pk / (+X.p.rate * 5)); X.step(2);
    X.note(`Тэнхлэгийн ачаалал ${X.p.rate} МПа/с (×${acc.toFixed(0)} хурдасгасан)`);
  }
  function failNow() {
    const s3 = p, s1 = sd + s3, fm = failMode(s3, s1), th0 = 45 + tanPhi(s3) / 2;
    const th = fm.m === "split" ? 83 + 2 * sp.rAng : fm.m === "duct" ? 45 + tanPhi(s3) / 2 * 0.6 : th0 + 2.5 * sp.rAng;
    sp.fail = { s3, s1, th, mode: fm.m, du: fm.du };
    if (fm.m !== "duct") { swapGeo(lower, coreGeo(rS, specL, th, -1)); swapGeo(upper, coreGeo(rS, specL, th, 1)); }
    else swapGeo(lower, coreGeo(rS, specL, 45, 0, 0.0));
    X.note(fm.m === "duct" ? `σ₁/σ₃ = ${(s1 / s3).toFixed(1)} < 3.4 (Моги) — уян эвдрэл, хүчдэл буурахгүй` : `Эвдрэл! σ₁ = ${s1.toFixed(1)} МПа — ${MODEN[fm.m]}, θ ≈ ${th.toFixed(0)}°`, fm.m !== "duct");
  }
  function measured() {
    // E, ν — 40–60 % σd_peak мужийн шүргэгч (тензодатчик эсвэл LVDT)
    const f = sp.fail, pk = f.s1 - f.s3, seg0 = curve.filter((q) => q[1] >= 0.4 * pk && q[1] <= 0.6 * pk && q[3] === 0);
    let E = NaN, nu = NaN;
    if (seg0.length >= 2) { const a = X.linfit(seg0.map((q) => [q[0], q[1]])), b = X.linfit(seg0.map((q) => [q[0], q[2]])); if (a) E = a.a; if (b) nu = -b.a; }
    if (!X.p.sg) { E = E * 0.72; nu = NaN; }
    return { E, nu };
  }
  function record() {
    if (st !== "done" || !sp.fail) { X.note("Эвдэрсэн дээж алга — эхлээд ачаална", true); return; }
    if (sp.rec) { X.note("Энэ дээжийг бүртгэсэн", true); return; }
    const f = sp.fail, m = measured(), F1 = f.s1 * A_m2 * 1000 * (1 + 0.002 * sp.rN.g());
    const t = { s3: f.s3, s1: F1 / (A_m2 * 1000), F: F1, E: m.E, nu: m.nu, th: f.th, mode: f.mode, rock: X.p.rock, seed: sp.seed, LD: sp.LD, curve: curve.filter((q, i) => i % 2 === 0).map((q) => [+q[0].toFixed(4), +q[1].toFixed(2)]) };
    tests.push(t); sp.rec = true; X.row([+t.s3.toFixed(1), +t.F.toFixed(1), +t.s1.toFixed(1), Number.isFinite(t.E) ? +t.E.toFixed(1) : "—", Number.isFinite(t.nu) ? +t.nu.toFixed(3) : "—", f.mode === "duct" ? "торх" : +t.th.toFixed(0)]);
    showBroken((tests.length - 1) % 6, t); fit(); chart(); drawBoard(); X.step(3); if (tests.length >= 4) X.step(4); X.sync();
  }
  function conclude() {
    const r = fit(); chart(); drawBoard();
    if (!r) { X.note("Тохируулахад өөр σ₃-тай ≥ 2 туршилт хэрэгтэй", true); return; }
    X.step(5); const R = rock(), wide = r.s3max > 0.5 * r.sci, nDuct = tests.filter((t) => t.mode === "duct").length;
    const phiLo = tests.length ? tanPhiFit(0) : NaN, phiHi = tanPhiFit(r.s3max);
    X.result(`<b>Мор–Кулон:</b> σ₁ = ${nf(r.a, 1)} + ${nf(r.b, 3)}·σ₃ (R² = ${r.r2.toFixed(3)}) → <b>φ = ${nf(r.phi, 1)}°</b>, <b>c = ${nf(r.c, 1)} МПа</b>, σ<sub>c</sub>(MC) = ${nf(r.sc, 1)} МПа, хагарлын өнцөг θ = 45° + φ/2 = ${nf(45 + r.phi / 2, 1)}°. ` +
      `<b>Хук–Браун:</b> (σ₁ − σ₃)² = ${nf(r.mi * r.sci, 0)}·σ₃ + ${nf(r.sci * r.sci, 0)} (R² = ${nf(r.r2h, 3)}) → <b>σ<sub>ci</sub> = ${nf(r.sci, 1)} МПа</b>, <b>m<sub>i</sub> = ${nf(r.mi, 1)}</b> (${R.n.split(" (")[0]}-д ердийн m<sub>i</sub> ≈ ${R.mi}); суналтын таслал σ<sub>t</sub> ≈ −σ<sub>ci</sub>/m<sub>i</sub> = ${nf(-r.st, 1)} МПа. ` +
      `Бүрхүүл муруй тул шүргэгч φ нь σ₃ = 0-д ${nf(phiLo, 0)}°, σ₃ = ${nf(r.s3max, 0)} МПа-д ${nf(phiHi, 0)}° — MC-ийн c, φ зөвхөн туршсан хүчдэлийн мужид хүчинтэй; шулуун MC суналт ба бага σ₃-ийн бат бэхийг хэтрүүлнэ. ` +
      (wide ? `⚠️ σ₃ &gt; 0.5σ<sub>ci</sub> туршилт орсон — HB-ийн тохируулгын мужаас (0 &lt; σ₃ &lt; 0.5σ<sub>ci</sub>) гарсан. ` : "") + (nDuct ? `${nDuct} дээж уян эвдрэлтэй (σ₁/σ₃ &lt; 3.4) — хэврэг–уян шилжилт.` : "") + (tests.length < 4 ? " Найдвартай тохируулгад 4–5 дээж хэрэгтэй." : ""));
    X.sync();
  }
  const tanPhiFit = (s3) => { if (!fitR || !(fitR.sci > 0)) return NaN; const k = 1 + fitR.mi / (2 * Math.sqrt(fitR.mi * s3 / fitR.sci + 1)); return Math.asin((k - 1) / (k + 1)) * R2D; };
  function nextSpec() {
    if (st === "conf" || st === "load" || st === "post") { X.note("Туршилт дуусаагүй байна", true); return; }
    if (st === "done" && !sp.rec) X.note("Өмнөх дээжийг бүртгээгүй үлдээв", true);
    st = sd > 0.01 || p > 0.01 ? "unload" : "idle"; tq = 0; if (st === "idle") { nSp++; mkSpec(); X.step(0); }
  }

  const I = {
    title: "Чулуулгийн механик: Хукийн үүрээр гурван тэнхлэгийн шахалт, Мор–Кулон ба Хук–Брауны бат бэхийн шалгуур",
    goal: "Цөмийн дээжийг Хукийн үүрэнд янз бүрийн <b>хажуугийн даралт σ₃</b>-т эвдэртэл шахаж σ₁–σ₃ хамаарал, Морын тойргуудыг байгуулан <b>c, φ</b> (Мор–Кулон) болон <b>σ<sub>ci</sub>, m<sub>i</sub></b> (Хук–Браун)-г тодорхойлох; тензометрээр E, ν-г хэмжиж, эвдрэлийн хавтгайн өнцөг, хэврэг–уян шилжилтийг ажиглах (ISRM 1983, ASTM D7012).",
    kit: ["Хукийн гурван тэнхлэгийн үүр (NX 54 мм, резинэн мембран)", "Гар/цахилгаан гидравлик насос (σ₃ 0–70 МПа), манометр", "Шахалтын пресс 2000 кН, бөмбөлөг суурь", "Тензодатчик (тэнхлэгийн, тойргийн), бүртгэгч", "Цөм өрөм, зүсэгч, төгсгөл тэгшлэгч", "Штангенциркуль"],
    theory: "<p><b>Хүчдэл:</b> σ₁ = F/A (Хукийн үүрэнд тос зөвхөн хажуугаас үйлчилнэ), A = πD²/4. Тэнхлэгийн ба тойргийн деформаци ε<sub>a</sub>, ε<sub>l</sub>; эзлэхүүний ε<sub>v</sub> = ε<sub>a</sub> + 2ε<sub>l</sub>. <b>E = Δσ/Δε<sub>a</sub></b> (σ<sub>peak</sub>-ийн 50 %-ийн шүргэгч), <b>ν = −Δε<sub>l</sub>/Δε<sub>a</sub></b>.</p>" +
      "<p><b>Мор–Кулон:</b> σ₁ = σ<sub>c</sub> + σ₃·tg²(45° + φ/2), σ<sub>c</sub> = 2c·cos φ/(1 − sin φ). Шугаман тохируулга σ₁ = a + b·σ₃ → <b>φ = asin((b − 1)/(b + 1))</b>, <b>c = a·(1 − sin φ)/(2·cos φ)</b>; эвдрэлийн хавтгай σ₃-ийн чиглэлээс θ = 45° + φ/2.</p>" +
      "<p><b>Хук–Браун</b> (бүтэн чулуулаг, s = 1, a = 0.5): σ₁ = σ₃ + σ<sub>ci</sub>·(m<sub>i</sub>·σ₃/σ<sub>ci</sub> + 1)<sup>0.5</sup>; шугамчилбал (σ₁ − σ₃)² = m<sub>i</sub>·σ<sub>ci</sub>·σ₃ + σ<sub>ci</sub>² → y = (σ₁ − σ₃)²-ийг x = σ₃-аар регресс. m<sub>i</sub>: боржин 32 ± 3, элсэн чулуу 17 ± 4, шохойн чулуу 12 ± 3, занар/аргиллит 6 ± 2, нүүрс ≈ 8–17. Туршилтын муж 0 &lt; σ₃ &lt; 0.5·σ<sub>ci</sub>; суналтын таслал σ<sub>t</sub> ≈ −σ<sub>ci</sub>/m<sub>i</sub>.</p>" +
      "<p><b>Хэврэг–уян шилжилт</b> ≈ σ₁/σ₃ = 3.4 (Моги): бага σ₃-т хэврэг хуваагдал/зүсэлт, огцом бат бэх алдалт; өндөр σ₃-т хатуурал, торх хэлбэр. Дээж: L/D 2–2.5, төгсгөл ±0.02 мм; хурд 0.5–1 МПа/с. L/D ≠ 2 үед Протодьяконовын засвар σ<sub>c</sub>(2) = 8σ/(7 + 2D/L).</p>",
    safety: "Өндөр даралтын тос — хоолой, холбоосыг шалгах, хамгаалалтын хаалт; хэврэг эвдрэлийн хэлтэрхий — нүдний шил; σ₃-ыг тэнхлэгийн ачааллаас өмнө суллахгүй; хүнд үүрийг хоёулаа өргөх.",
    steps: ["Дээжийн диаметр, уртыг хэмжиж мембрантай үүрэнд суулгана", "Хажуугийн даралтыг тогтоосон утгад хүргэнэ", "Тэнхлэгийн ачааллыг тогтмол хурдаар өсгөж эвдрэлийн ачааллыг бүртгэнэ", "4–5 дээжид өөр σ₃-т давтана", "σ₁–σ₃ график, Морын тойргуудыг байгуулна", "MC ба HB параметрийг тооцож харьцуулна"],
    params: [
      { k: "rock", n: "Чулуулаг", opts: Object.entries(ROCK).map(([k, v]) => [k, v.n]), v: "granite" },
      { k: "s3", n: "Хажуугийн даралт σ₃", u: "МПа", min: 0, max: 60, step: 1, v: 10 },
      { k: "rate", n: "Ачааллын хурд", u: "МПа/с", min: 0.2, max: 2, step: 0.1, v: 0.8 },
      { k: "ld", n: "Дээжийн L/D", u: "", min: 1.5, max: 3, step: 0.1, v: 2.2 },
      { k: "wet", n: "Чийгийн төлөв", opts: [["dry", "Хуурай"], ["sat", "Ус ханасан"]], v: "dry" },
      { k: "sg", n: "Тензодатчик наасан", bool: true, v: true },
      { k: "varb", n: "Дээжийн хэлбэлзэл (CV)", u: "%", min: 0, max: 25, step: 1, v: 10 },
      { k: "gv", n: "График", opts: [["s13", "σ₁ – σ₃ (MC ба HB)"], ["mohr", "Морын тойрог τ – σ"], ["ss", "Хүчдэл – деформаци"]], v: "s13" },
    ],
    actions: [{ k: "conf", n: "Даралт өгөх (σ₃ хүртэл)", icon: "drop" }, { k: "load", n: "Ачаалж эвдлэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "check" }, { k: "next", n: "Дараагийн дээж", icon: "reset" }, { k: "fit", n: "Бүрхүүл тохируулах", icon: "board" }],
    chart: { x: "Хажуугийн даралт σ₃, МПа", y: "Эвдрэлийн σ₁, МПа", type: "scatter", fit: true, series: [{ n: "Туршилт (MC шулуун — тасархай)", c: "#2563eb" }, { n: "Хук–Браун (тохируулга)", c: "#e11d48" }] },
    cols: ["σ₃, МПа", "Эвдрэлийн ачаалал, кН", "σ₁, МПа", "E, ГПа", "ν", "Эвдрэлийн өнцөг, °"],
    view: { pos: [0.8, 6.6, 15.2], target: [0.4, 3.1, 0] },
    reset() {
      st = "idle"; p = 0; sd = 0; ea = 0; el = 0; nSp = 0; tests = []; fitR = null; curve = []; post = 0; failedOnce = false;
      slots.forEach((s, i) => { s.children.slice().forEach((ch) => kill(ch)); slotLbl[i].visible = false; });
      pr.ram.position.y = pr.bh; mkSpec(); pg.set(0); X.plotClear(); chart(); drawBoard(); drawOv(); scr(); X.result(null); X.step(0);
    },
    onParam(k) {
      if (k === "gv") { chart(); return; }
      if (k === "sg") { gaugeA.visible = gaugeL.visible = !!X.p.sg; routeHose(); return; }
      if (k === "rock" || k === "wet") { if (st === "idle") mkSpec(); else X.note("Шинэ чулуулаг дараагийн дээжээс эхэлнэ"); if (k === "rock" && tests.length) { tests = []; fitR = null; X.clearRows(); slots.forEach((s, i) => { s.children.slice().forEach((ch) => kill(ch)); slotLbl[i].visible = false; }); chart(); drawBoard(); X.result(null); } return; }
      if ((k === "ld" || k === "varb" || k === "rate") && st === "idle") mkSpec();
    },
    onAction(k) {
      if (k === "conf") { if (st !== "idle" && st !== "ready") { X.note("Одоо даралт өөрчлөх боломжгүй", true); return; } if (+X.p.s3 <= 0) { X.note("σ₃ = 0 — нэг тэнхлэгийн шахалт (UCS)"); st = "ready"; return; } st = "conf"; X.step(1); }
      else if (k === "load") startLoad();
      else if (k === "rec") record();
      else if (k === "next") nextSpec();
      else if (k === "fit") conclude();
    },
    tick(dt) {
      if (st === "conf") { const tgt = +X.p.s3; p = Math.min(tgt, p + dt * Math.max(4, tgt / 2.5)); leverA += dt * 9; if (p >= tgt - 1e-6) { p = tgt; st = "ready"; X.note(`σ₃ = ${tgt} МПа тогтлоо`); } }
      else if (st === "load") {
        const pk = peakS1(p) - p; sd = Math.min(pk, sd + dt * acc * +X.p.rate);
        const [a, l] = strainAt(p, sd, pk); ea = a + sp.rN.g() * 0.004; el = l + sp.rN.g() * 0.003;
        if (gLive(dt)) { curve.push([ea, sd + sp.rN.g() * 0.05 * Math.sqrt(pk / 100), el, 0]); if (X.p.gv === "ss") chart(); drawOv(); }
        if (sd >= pk - 1e-9) { failNow(); st = "post"; post = 0; curve.push([ea, sd, el, 1]); }
      } else if (st === "post") {
        const f = sp.fail, pk = f.s1 - f.s3, du = f.mode === "duct" ? 1 : f.du, dur = 1.6;
        post += dt; const u = clamp(post / dur, 0, 1), [ep, lp] = strainAt(f.s3, pk, pk);
        if (f.mode === "duct") { sd = pk * (1 + 0.05 * u); ea = ep + 6 * u; el = lp - 5 * u; }
        else { const res = pk * (0.2 + 0.65 * du), de = 0.6 + 3.5 * du; sd = lerp(pk, res, ease(clamp(u * 1.5, 0, 1))); ea = ep + de * u; el = lp - (2.5 + 2 * du) * u; }
        if (gLive(dt)) { curve.push([ea, sd, el, 1]); if (X.p.gv === "ss") chart(); drawOv(); }
        if (f.mode !== "duct") { const d = 0.06 * ease(clamp(u * 2, 0, 1)); upper.position.set(-d * Math.cos(f.th * D2R), d * Math.sin(f.th * D2R) * 0.2, 0); }
        else { swapGeoMaybe(u); }
        if (u >= 1) { st = "done"; failedOnce = true; X.note("Ачааллыг буулгав — бүртгэх боломжтой"); }
      } else if (st === "unload") {
        tq += dt; if (sd > 0) sd = Math.max(0, sd - dt * Math.max(60, sd * 2)); else { p = Math.max(0, p - dt * Math.max(8, p * 1.5)); }
        if (sd <= 0 && p <= 0) { st = "idle"; nSp++; mkSpec(); ea = el = 0; curve = []; drawOv(); X.step(0); X.note(`№${nSp + 1} дээж үүрэнд суулгав`); }
      }
      const ld = st === "load" || st === "post" || st === "done" ? ea : 0;
      const sh = clamp(ld, 0, 20) * 0.004; spec.scale.y = 1 - sh; pr.ram.position.y = pr.bh + sh * specL;
      seatU.position.y = 0.22 + specL * (1 - sh); sphU.position.y = 0.44 + specL * (1 - sh);
      pg.set(p); oilM.opacity = 0.3 + 0.35 * clamp(p / 60, 0, 1);
      lever.rotation.z = st === "conf" ? 0.35 * Math.sin(leverA) : lerp(lever.rotation.z, 0, 0.1);
      if (gScr(dt)) scr();
      setL(lblS, st === "idle" ? `№${nSp + 1} дээж · σ₃ → ${X.p.s3} МПа` : `σ₃ = ${p.toFixed(1)} · σ₁ = ${(sd + p).toFixed(1)} МПа${st === "done" && sp.fail ? " · эвдэрсэн" : ""}`);
    },
    read() {
      const r = fitR || {}, f = sp && sp.fail, m = st === "done" && f ? measured() : null;
      return [["σ₃ (үүр)", p.toFixed(1), "МПа"], ["Тэнхлэгийн ачаалал F", (((sd + p) * A_m2) * 1000).toFixed(1), "кН"], ["σ₁", (sd + p).toFixed(1), "МПа"], ["ε_a / ε_l", `${ea.toFixed(3)} / ${el.toFixed(3)}`, "‰"],
        ["E (50 %)", m ? nf(m.E, 1) : "—", m && Number.isFinite(m.E) ? "ГПа" : ""], ["ν", m ? nf(m.nu, 3) : "—"], ["c / φ (MC)", r.c != null ? `${nf(r.c, 1)} МПа / ${nf(r.phi, 1)}°` : "—"], ["σc (MC)", nf(r.sc, 1), r.sc != null ? "МПа" : ""],
        ["σci / mi (HB)", r.sci != null ? `${nf(r.sci, 1)} / ${nf(r.mi, 1)}` : "—"], ["R² (MC / HB)", r.r2 != null ? `${r.r2.toFixed(3)} / ${nf(r.r2h, 3)}` : "—"], ["Эвдрэлийн хэлбэр", f ? MODEN[f.mode] : "—"]];
    },
    busy: () => st === "conf" || st === "load" || st === "post" || st === "unload",
    snap: () => ({ tests: tests.map((t) => ({ s3: t.s3, s1: t.s1, F: t.F, E: t.E, nu: t.nu, th: t.th, mode: t.mode, rock: t.rock, seed: t.seed, LD: t.LD, curve: t.curve })), nSp }),
    load(s) {
      if (!s || !Array.isArray(s.tests)) return; tests = s.tests.map((t) => ({ ...t, s3: +t.s3, s1: +t.s1, curve: Array.isArray(t.curve) ? t.curve : [] })); nSp = +s.nSp || 0;
      slots.forEach((sl, i) => { sl.children.slice().forEach((ch) => kill(ch)); slotLbl[i].visible = false; }); tests.forEach((t, i) => showBroken(i % 6, t));
      st = "idle"; p = sd = 0; mkSpec(); fit(); chart(); drawBoard();
    },
    dispose() {},
  };
  function swapGeoMaybe(u) { if (!bulgeDone && u > 0.5) { bulgeDone = true; swapGeo(lower, coreGeo(rS, specL, 45, 0, 0.07)); } }
  return I;
};

/* ======================= braz — Бразилийн суналт, цэгэн ачаалал, Шмидт, хэт авиа ======================= */
// хавтгайгаар (n — xy-д нэгж вектор) хагалсан геометр: side = ±1 тал үлдэнэ, нөгөө талын оройг хавтгай дээр буулгана
function halfGeo(src, nx, ny, side) {
  const g = src.clone(), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), d = x * nx + y * ny; if (side * d < 0) pos.setXY(i, x - d * nx, y - d * ny); }
  g.computeVertexNormals(); return g;
}
const ROCKB = Object.assign({}, ROCK, { slate: { n: "Занар (анизотроп, хуудаслаг)", tex: "slate", sci: 90, mi: 10, E: 40, nu: 0.25, gam: 27.0, sat: 0.12, K: 21, Vp: 4800 } });
const ANI = { granite: 1.05, sand: 1.2, lime: 1.1, mud: 1.45, coal: 1.3, porph: 1.08, slate: 2.4 };
const ISRMC = (u) => u < 1 ? ["R0", "онцгой сул"] : u < 5 ? ["R1", "маш сул"] : u < 25 ? ["R2", "сул"] : u < 50 ? ["R3", "дунд зэрэг бат"] : u < 100 ? ["R4", "бат"] : u < 250 ? ["R5", "маш бат"] : ["R6", "онцгой бат"];
RK.braz = (X) => {
  const rock = () => ROCKB[X.p.rock] || ROCKB.granite;
  const TN = { braz: "Бразилийн суналт", pld: "Цэгэн ачаалал — диаметр", pla: "Цэгэн ачаалал — тэнхлэг", pli: "Цэгэн ачаалал — жигд бус", schm: "Шмидтийн алх", ultra: "Хэт авиа (Vp)" };
  const TS = { braz: "БР", pld: "ЦА-д", pla: "ЦА-т", pli: "ЦА-ж", schm: "Шм", ultra: "Vp" };
  const isPL = (k) => k === "pld" || k === "pla" || k === "pli";
  const BX = -5.2, PLX = -1.75, SX = 1.75, UX = 5.35;
  const rockM = keep(own(X, "#ffffff", { r: 0.85 }));
  /* ---- 3D: пресс + Бразилийн муруй эрүү ---- */
  const pr = press(X, { h: 5.8, w: 2.5, cx: 0.92, d: 1.6, pr: 0.5, label: "500 кН" }); X.add(pr.g, BX, 0, 0);
  X.tag(pr.base, "Шахалтын пресс — Бразилийн муруй эрүүтэй (ISRM 1978: эрүүний радиус 1.5R, 200 Н/с)");
  const jawGeo = (() => { const s = new T.Shape(); s.moveTo(-0.42, 0); s.lineTo(0.42, 0); s.lineTo(0.42, 0.313); s.lineTo(0.286, 0.313); for (let i = 0; i <= 18; i++) { const a = 0.75 - 1.5 * i / 18; s.lineTo(0.42 * Math.sin(a), 0.62 - 0.42 * Math.cos(a)); } s.lineTo(-0.42, 0.313); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }); g.translate(0, 0, -0.25); return g; })();
  const jm = X.mat("#9aa3ad", { m: 0.85, r: 0.3 }), jL = new T.Mesh(jawGeo, jm), jU = new T.Mesh(jawGeo, jm); pr.ram.add(jL); jL.position.y = 0.48; jU.rotation.z = Math.PI; X.add(jU, BX, 3, 0);
  X.tag(jL, "Муруй эрүү (контактын өнцөг ≈ 10°) — диск диаметрээрээ ачаалагдана");
  const prScr = X.device({ w: 1.5, h: 0.9, d: 0.9, color: "#dfe4ea", screen: { w: 1.3, h: 0.5, y: 0.6, px: 300 } }); X.add(prScr.g, BX + 1.95, 0, 0.75, -0.3);
  X.tag(prScr.g, "Прессийн хяналтын самбар — P, кН");
  /* ---- 3D: цэгэн ачааллын зөөврийн багаж ---- */
  const pl = new T.Group(); X.add(pl, PLX, 0, 0);
  pl.add(X.rbox(1.9, 0.3, 1.1, 0.05, "#c2410c", { r: 0.5 }));
  [-0.62, 0.62].forEach((x) => { const c = X.cyl(0.07, 0.07, 3.1, "#d7dce2", { m: 0.9, r: 0.2 }); c.position.set(x, 0.3, 0); pl.add(c); });
  const plTop = X.rbox(1.6, 0.32, 0.5, 0.04, "#c2410c", { r: 0.5 }); plTop.position.y = 3.3; pl.add(plTop);
  const plRam = new T.Group(); plRam.position.y = 0.3; pl.add(plRam);
  plRam.add(X.cyl(0.24, 0.24, 0.6, "#d7dce2", { m: 0.9, r: 0.2 }));
  const coneG = new T.ConeGeometry(0.11, 0.2, 24); coneG.translate(0, 0.1, 0);
  const coneB = new T.Mesh(coneG, X.mat("#3f3f46", { m: 0.85, r: 0.3 })); coneB.position.y = 0.6; plRam.add(coneB);
  const coneT = new T.Mesh(coneG, X.mat("#3f3f46", { m: 0.85, r: 0.3 })); coneT.rotation.x = Math.PI; pl.add(coneT);
  const coneTrod = X.cyl(0.08, 0.08, 1, "#d7dce2", { m: 0.9 }); pl.add(coneTrod);
  X.tag(coneB, "60° конус үзүүр, r = 5 мм (ISRM 1985) — ачааллыг хоёр цэгт төвлөрүүлнэ");
  const plG = gauge(X, { r: 0.34, max: 60, unit: "кН", label: "цэгэн ачаалал P", div: 12, lblEvery: 3 }); plG.g.position.set(1.25, 1.35, 0.2); pl.add(plG.g);
  const plPump = new T.Group(); plPump.position.set(0.95, 0.3, 0.15); pl.add(plPump);
  plPump.add(X.cyl(0.1, 0.12, 0.7, "#d7dce2", { m: 0.85 }));
  const plLev = new T.Group(); plLev.position.y = 0.72; plPump.add(plLev); { const r1 = X.cyl(0.03, 0.03, 1.1, "#d7dce2", { m: 0.85 }); r1.rotation.z = -1.25; plLev.add(r1); }
  const ruler = X.box(0.04, 2.6, 0.12, "#facc15", { r: 0.5 }); ruler.position.set(-0.52, 0.32, 0.18); pl.add(ruler);
  for (let i = 0; i <= 26; i++) { const tk = X.box(i % 5 ? 0.05 : 0.1, 0.008, 0.01, "#111827"); tk.position.set(-0.5, 0.32 + i * 0.1, 0.245); pl.add(tk); }
  X.tag(ruler, "Шугам — D, D′ (конусын хоорондох зай)-г хэмжинэ"); X.tag(plPump, "Гар гидравлик насос — ачааллыг 10–60 с-д эвдэртэл жигд өсгөнө");
  /* ---- 3D: Шмидтийн алх, V суурь, чулуун блок ---- */
  const VX = SX - 0.5, VZ = 0.5;
  const vb = new T.Group(); X.add(vb, VX, 0, VZ);
  { const s = new T.Shape(); s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.lineTo(0.6, 0.55); s.lineTo(0.38, 0.55); s.lineTo(0, 0.17); s.lineTo(-0.38, 0.55); s.lineTo(-0.6, 0.55); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false }); g.translate(0, 0.08, -0.8);
    vb.add(new T.Mesh(g, X.mat("#6b7280", { m: 0.8, r: 0.35 }))); vb.add(X.box(1.5, 0.08, 2.0, "#4b5563", { m: 0.6 })); }
  const vcy = 0.08 + 0.17 + 0.27 * Math.SQRT2;
  const vCore = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 1.5, 32), rockM); vCore.rotation.x = Math.PI / 2; X.add(vCore, VX, vcy, VZ);
  const clampStr = X.box(1.25, 0.06, 0.14, "#b91c1c", { r: 0.5 }); X.add(clampStr, VX, vcy + 0.27, VZ);
  X.tag(vb, "V хэлбэрийн ган суурь (≥ 20 кг) — цөмийг бэхэлж, ойлтын алдагдлаас сэргийлнэ"); X.tag(vCore, "Бэхэлсэн цөм (NX), L-төрлийн алхаар 20 цохилт");
  const BLX = SX + 1.35, BLZ = -0.7;
  const blkStand = new T.Group(); X.add(blkStand, BLX, 0, BLZ);
  [-0.6, 0.6].forEach((x) => { const lgS = X.box(0.18, 1.5, 0.9, "#475569", { m: 0.5 }); lgS.position.x = x; blkStand.add(lgS); });
  const blk = new T.Mesh(new T.BoxGeometry(1.5, 0.9, 1.0), rockM); blk.position.y = 1.95; blkStand.add(blk); X.tag(blk, "Чулуун блок — хэвтээ/дээш чиглэлийн цохилтод (чиглэлийн засвартай)");
  const ham = new T.Group(); X.add(ham);
  { const body = X.cyl(0.27, 0.27, 2.2, "#e5e7eb", { r: 0.45, seg: 24 }); body.position.y = 0.32; ham.add(body);
    const grip = X.cyl(0.29, 0.29, 0.7, "#111827", { r: 0.7, seg: 24 }); grip.position.y = 1.6; ham.add(grip);
    const win = X.box(0.12, 0.6, 0.02, "#0f172a"); win.position.set(0, 0.6, 0.27); ham.add(win);
    const lb = X.text("SCHMIDT L", { w: 0.7, size: 40, color: "#b91c1c" }); lb.position.set(0, 1.35, 0.276); ham.add(lb); }
  const plun = X.cyl(0.08, 0.08, 0.38, "#9ca3af", { m: 0.9, r: 0.2 }); ham.add(plun);
  const hamPtr = X.box(0.1, 0.04, 0.03, "#dc2626"); hamPtr.position.set(0, 0.6, 0.285); ham.add(hamPtr);
  X.tag(ham, "Шмидтийн алх L төрөл (0.735 Н·м) — ойлтын тоо R");
  /* ---- 3D: хэт авианы багаж ---- */
  const uCore = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 1.19, 32), rockM); uCore.rotation.z = Math.PI / 2; X.add(uCore, UX, 0.45, 0.55);
  const pad = X.add(X.box(1.6, 0.18, 0.7, "#1e3a8a", { r: 0.9 }), UX, 0, 0.55); X.tag(pad, "Хөөсөн дэвсгэр");
  const trd = [-1, 1].map((s) => { const t = X.cyl(0.25, 0.25, 0.3, "#1f2937", { m: 0.4, r: 0.4 }); t.rotation.z = -s * Math.PI / 2; X.add(t, UX + s * 0.6, 0.45, 0.55); return t; });
  X.tag(trd[0], "Дамжуулагч 54 кГц (P долгион)"); X.tag(trd[1], "Хүлээн авагч — контактын тос түрхэнэ");
  const pun = X.device({ w: 2.0, h: 1.1, d: 1.4, color: "#f59e0b", screen: { w: 1.6, h: 0.6, y: 0.68, px: 360 }, label: "PUNDIT" }); X.add(pun.g, UX, 0, -1.4, -0.15);
  X.tag(pun.g, "Хэт авианы импульсийн багаж: дамжих хугацаа t, мкс");
  X.wire([UX - 0.9, 0.45, 0.55], [UX - 0.5, 0.6, -0.8], "#111827", { sag: 0.3 }); X.wire([UX + 0.9, 0.45, 0.55], [UX + 0.5, 0.6, -0.8], "#111827", { sag: 0.3 });
  const pulse = new T.Mesh(new T.TorusGeometry(0.29, 0.03, 8, 32), basic(X, { c: "#22d3ee", op: 0.85 })); pulse.rotation.y = Math.PI / 2; pulse.visible = false; X.add(pulse, UX, 0.45, 0.55);
  /* ---- тавиур (дугаарласан дээж ба эвдэрсэн хэсгүүд) ---- */
  const tray = X.add(X.box(8.6, 0.07, 1.0, "#94a3b8", { m: 0.4, r: 0.5 }), -0.4, 0, 2.55);
  X.tag(tray, "Дугаарласан дээжүүд ба эвдэрсэн хэсгүүд");
  const slots = Array.from({ length: 10 }, (_, i) => { const s = new T.Group(); X.add(s, -4.3 + i * 0.86, 0.07, 2.55); return s; });
  const slotT = slots.map((s) => { const t = X.text("", { w: 0.22, size: 48, color: "#0f172a", bg: "#f8fafc" }); t.visible = false; return t; });
  const slotN = slots.map((s, i) => { const t = X.text(String(i + 1), { w: 0.22, size: 48, color: "#0f172a", bg: "#f8fafc" }); t.rotation.x = -Math.PI / 2; X.add(t, s.position.x, 0.08, 2.95); t.visible = false; return t; });
  // одоогийн дээж (хагасууд)
  const spG = new T.Group(); X.add(spG);
  const hA = new T.Mesh(new T.BufferGeometry(), rockM), hB = new T.Mesh(new T.BufferGeometry(), rockM); spG.add(hA, hB);
  X.tag(hA, "Туршилтын дээж"); X.tag(hB, "Туршилтын дээж");
  const scr2 = X.screen(1.3, 0.42, { px: 300 }); X.add(scr2.mesh, PLX, 3.95, 0.26);
  const lblP = [0, 4.7, 0.5], lbl = X.label("", lblP, { cls: "big" });
  X.label("Бразил", [BX, 0.55, 1.1]); X.label("Цэгэн ачаалал", [PLX, 0.45, 0.9]); X.label("Шмидт", [SX, 0.4, 1.5]); X.label("Хэт авиа", [UX, 0.2, 1.2]);

  /* ---- загвар ---- */
  let data = [], sp = null, idx = 0, st = "idle", P = 0, hold = false, tq = 0, stat = null, corr = null, imp = 0, lastR = NaN, texKey = "";
  const g1 = gate(10);
  const test = () => X.p.test;
  function newSpec() {
    const R = rock(), k = test(), D0 = +X.p.D, sat = X.p.wet === "sat", par = X.p.dir === "para", r = rng(hs("braz", X.p.rock, k, X.p.dir, X.p.wet, D0, idx));
    const fSat = sat ? 1 - R.sat : 1, ani = ANI[X.p.rock] || 1.1, fAn = par ? 1 / ani : 1, ln = (cv) => Math.exp(cv * r.g() - cv * cv / 2);
    const Is50t = R.sci / R.K * fSat * fAn, invalid = r() < 0.12;
    const s = { k, idx, seed: hs(X.p.rock, idx, k), invalid, meas: false, done: false, rec: false };
    if (k === "braz") { s.D = D0 + 0.15 * r.g(); s.t = 0.5 * D0 * (1 + 0.03 * r.g()); s.st = R.sci / clamp(R.mi, 8, 15) * fSat * (par ? 1 / Math.sqrt(ani) : 1) * ln(0.15); s.P = s.st * Math.PI * s.D * s.t / 2 / 1000 * (invalid ? r.r(0.75, 1.35) : 1); }
    else if (isPL(k)) {
      if (k === "pld") { s.D = D0 + 0.15 * r.g(); s.W = s.D; s.L = D0 * r.r(1.0, 1.4); s.Dp = s.D; s.De2 = s.D * s.D; }
      else if (k === "pla") { s.D = D0 + 0.15 * r.g(); s.W = s.D; s.Dp = s.D * r.r(0.45, 0.95); s.De2 = 4 * s.W * s.Dp / Math.PI; }
      else { s.W = D0 * r.r(0.9, 1.6); s.Dp = s.W * r.r(0.45, 0.85); s.D = s.Dp; s.De2 = 4 * s.W * s.Dp / Math.PI; }
      const De = Math.sqrt(s.De2); s.Is50 = Is50t * ln(0.2); s.Is = s.Is50 * (50 / De) ** 0.45; s.P = s.Is * s.De2 / 1000 * (invalid ? r.r(0.7, 1.4) : 1);
    } else if (k === "schm") {
      const ucs = R.sci * fSat * fAn ** 0.3, Rd = (lg(ucs) - 1.01) / (0.00088 * R.gam), off = X.p.ori === "hor" ? -0.075 * Rd : X.p.ori === "up" ? -0.15 * Rd : 0;
      s.D = D0; s.reads = Array.from({ length: 20 }, () => clamp(Rd + off + 2.4 * r.g() - (r() < 0.12 ? r.r(5, 12) : 0) - (X.p.ori === "down" && D0 < 50 ? 3 : 0), 10, 70)); s.off = off;
    } else {
      const Vp = R.Vp * (sat ? 1.04 : 1) * (par ? 1.12 : 1) * (1 + 0.03 * r.g()); s.D = D0; s.L = 2.2 * D0 * (1 + 0.01 * r.g()); s.Vp = Vp; s.bad = r() < 0.12; s.Vm = Vp * (s.bad ? r.r(0.72, 0.86) : 1); s.t = s.L / s.Vm * 1000;
      s.nu = R.nu; s.rho = R.gam / GW * 1000; s.Edyn = s.rho * s.Vm ** 2 * (1 + s.nu) * (1 - 2 * s.nu) / (1 - s.nu) / 1e9; s.Est = R.E * fSat;
    }
    sp = s; P = 0; st = "idle"; imp = 0; lastR = NaN; tq = 0; buildSpec(); place();
  }
  function buildSpec() {
    const s = sp, k = s.k, u = 0.01; let geo;
    if (k === "braz") { geo = new T.CylinderGeometry(s.D * u / 2, s.D * u / 2, s.t * u, 40); geo.rotateX(Math.PI / 2); }
    else if (k === "pld") { geo = new T.CylinderGeometry(s.D * u / 2, s.D * u / 2, s.L * u, 36); geo.rotateX(Math.PI / 2); }
    else if (k === "pla") { geo = new T.CylinderGeometry(s.D * u / 2, s.D * u / 2, s.Dp * u, 36); }
    else if (k === "pli") { geo = new T.IcosahedronGeometry(0.5, 1); const r = rng(s.seed), pos = geo.attributes.position, m = new Map(); for (let i = 0; i < pos.count; i++) { const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`; if (!m.has(key)) m.set(key, 0.85 + 0.25 * r()); const f = m.get(key); pos.setXYZ(i, pos.getX(i) * f * s.W * u, pos.getY(i) * f * s.Dp * u, pos.getZ(i) * f * s.W * u * 0.8); } geo.computeVertexNormals(); }
    else { geo = new T.CylinderGeometry(0.27, 0.27, 0.6, 32); geo.rotateX(Math.PI / 2); }
    const a = s.invalid && (k === "braz" || isPL(k)) ? 0.55 : 0, nx = Math.cos(a), ny = Math.sin(a);
    swapGeo(hA, halfGeo(geo, nx, ny, 1)); swapGeo(hB, halfGeo(geo, nx, ny, -1)); geo.dispose(); s.cut = [nx, ny];
    hA.position.set(0, 0, 0); hB.position.set(0, 0, 0); hA.rotation.set(0, 0, 0); hB.rotation.set(0, 0, 0);
    spG.visible = k !== "schm" && k !== "ultra";
    const tk = X.p.rock + "|" + X.p.dir; if (tk !== texKey) { texKey = tk; rockM.map?.dispose(); const cv = rockCanvas(rock().tex, hs(X.p.rock, "tex"), 512, 256); rockM.map = ctex(cv); if (X.p.dir === "para") { rockM.map.center.set(0.5, 0.5); rockM.map.rotation = Math.PI / 2; } rockM.needsUpdate = true; }
  }
  function hgt() { const s = sp, u = 0.01; return s.k === "braz" || s.k === "pld" ? s.D * u : s.k === "pla" ? s.Dp * u : s.k === "pli" ? s.Dp * u : 0; }
  function place() {
    const k = sp.k, h = hgt();
    const yb = pr.bh + 0.48 + 0.2; // доод эрүүний ховилын ёроол
    if (k === "braz") spG.position.set(BX, yb + h / 2, 0); else if (isPL(k)) spG.position.set(PLX, 0.3 + 0.6 + 0.2 + h / 2, 0); else spG.position.set(UX, -5, 0);
    const top = yb + (k === "braz" ? h : 0.55); jU.position.set(BX, top + 0.2, 0); pr.setUpper(top + 0.2 + 0.02);
    const yT = isPL(k) ? 0.3 + 0.6 + 0.2 + h : 2.0; coneT.position.y = yT + 0.2; coneTrod.position.y = yT + 0.2; coneTrod.scale.y = Math.max(0.05, 3.3 - yT - 0.2);
    const ori = X.p.ori;
    if (k === "schm") {
      if (ori === "down") { ham.position.set(VX, vcy + 0.27 + 0.2, VZ); ham.rotation.set(0, 0, 0); }
      else if (ori === "hor") { ham.position.set(BLX - 0.75 - 0.2, 1.95 + 0.45, BLZ); ham.rotation.set(0, 0, -Math.PI / 2); }
      else { ham.position.set(BLX, 1.95 - 0.2, BLZ + 0.1); ham.rotation.set(Math.PI, 0, 0); }
    } else { ham.position.set(SX + 0.6, 0.27, 1.35); ham.rotation.set(0, 0.4, Math.PI / 2); }
    uCore.scale.set(1, (sp.L || 119) / 119, 1);
  }
  const focus = () => { const k = test(), x = k === "braz" ? BX : isPL(k) ? PLX : k === "schm" ? SX + 0.4 : UX; lblP[0] = x; X.look([x, 1.8, 0], 11); };
  /* ---- хэмжилт, эвдрэл ---- */
  function measure() {
    if (sp.meas) { X.note("Хэмжсэн"); return; }
    sp.meas = true; X.step(1);
    const s = sp, k = s.k;
    X.note(k === "braz" ? `D = ${s.D.toFixed(2)} мм, t = ${s.t.toFixed(2)} мм (t/D = ${(s.t / s.D).toFixed(2)})` : isPL(k) ? `${k === "pld" ? `D = ${s.D.toFixed(1)} мм, L = ${s.L.toFixed(1)} мм (L > 0.5D ✓)` : `W = ${s.W.toFixed(1)} мм, D′ = ${s.Dp.toFixed(1)} мм`} → De² = ${s.De2.toFixed(0)} мм²` : k === "schm" ? `NX цөм D = ${s.D} мм, V суурьт бэхэлсэн` : `L = ${s.L.toFixed(1)} мм, ρ = ${(s.rho / 1000).toFixed(2)} т/м³`);
  }
  function breakNow() {
    st = "broken"; sp.done = true; tq = 0;
    const s = sp, k = s.k;
    X.note(s.invalid ? (k === "braz" ? "⚠️ Эрүүний дор бутарсан / ан цав төвөөр өнгөрөөгүй — хүчингүй" : "⚠️ Хагарал хоёр ачааллын цэгээр өнгөрөөгүй — хүчингүй") : `Эвдрэл: P = ${s.P.toFixed(2)} кН — ${k === "braz" ? "төвийн диаметрийн ан цав ✓" : "хагарал хоёр цэгийг холбосон ✓"}`, s.invalid);
  }
  function result(s) {
    if (s.k === "braz") return { st: s.st * (s.invalid ? s.P / (s.st * Math.PI * s.D * s.t / 2 / 1000) : 1) };
    if (isPL(s.k)) { const Is = s.P * 1000 / s.De2, F1 = (Math.sqrt(s.De2) / 50) ** 0.45; return { Is, F: F1, Is50: F1 * Is }; }
    if (s.k === "schm") { const rd = s.reads.slice(0, Math.max(1, imp)), up = rd.slice().sort((a, b) => b - a).slice(0, Math.max(1, Math.ceil(rd.length / 2))), Rm = mean(up) - s.off, ucs = 10 ** (0.00088 * rock().gam * Rm + 1.01); return { R: Rm, ucs }; }
    return { Vp: s.Vm, t: s.t, Edyn: s.Edyn, bad: s.bad };
  }
  function record() {
    const s = sp, k = s.k;
    if (k === "schm" ? imp < 20 : !s.done) { X.note(k === "schm" ? `20 цохилт хэрэгтэй (${imp}/20)` : "Туршилт дуусаагүй", true); return; }
    if (s.rec) { X.note("Бүртгэсэн", true); return; }
    s.rec = true; const r = result(s), valid = k === "ultra" ? !s.bad : k === "schm" ? true : !s.invalid;
    const e = { k, dir: X.p.dir, valid, ...r, D: s.D, W: s.W, Dp: s.Dp, t: s.t, P: s.P, De2: s.De2, L: s.L, Edyn: s.Edyn, Vp: s.Vm };
    data.push(e); const n = data.filter((q) => q.k === k).length, nm = `${TS[k]}-${n}${X.p.dir === "para" ? "∥" : ""}`;
    if (k === "braz") X.row([nm + " (σt)", +s.D.toFixed(2), +s.t.toFixed(2), +s.P.toFixed(2), "—", +r.st.toFixed(2), "—", valid ? "Тийм" : "Үгүй"]);
    else if (isPL(k)) X.row([nm, +s.D.toFixed(1), +(k === "pld" ? s.L : s.W).toFixed(1), +s.P.toFixed(2), +s.De2.toFixed(0), +r.Is.toFixed(2), +r.Is50.toFixed(2), valid ? "Тийм" : "Үгүй"]);
    else if (k === "schm") X.row([nm, s.D, "—", `R ${r.R.toFixed(1)}`, "—", `UCS ≈ ${r.ucs.toFixed(0)}`, "—", "Тийм"]);
    else X.row([nm, s.D, +s.L.toFixed(1), `t ${s.t.toFixed(2)} мкс`, "—", `Vp ${s.Vm.toFixed(0)}`, `E_dyn ${s.Edyn.toFixed(1)}`, valid ? "Тийм" : "Үгүй (холболт)"]);
    toTray(); X.step(2); if (n >= Math.min(10, +X.p.n)) X.step(3); chart(); X.sync();
  }
  function toTray() {
    const i = (data.length - 1) % 10, s = slots[i]; s.children.slice().forEach((c) => kill(c)); slotN[i].visible = true;
    if (!spG.visible) { const m = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.7, 24), rockM); m.rotation.x = Math.PI / 2; m.position.y = 0.27; s.add(m); shadow(s); X.tag(m, `${TN[sp.k]} — дээж №${data.length}`); return; }
    const a = new T.Mesh(hA.geometry.clone(), rockM), b = new T.Mesh(hB.geometry.clone(), rockM), h = hgt(); a.position.set(0.1, h / 2, 0); b.position.set(-0.1, h / 2, 0); a.rotation.z = -0.25; b.rotation.z = 0.25; s.add(a, b); shadow(s);
    X.tag(a, `${TN[sp.k]}: P = ${sp.P.toFixed(2)} кН${sp.invalid ? " — хүчингүй" : ""}`); X.tag(b, `${TN[sp.k]}: P = ${sp.P.toFixed(2)} кН${sp.invalid ? " — хүчингүй" : ""}`);
  }
  function trimmed(arr) { const v = arr.slice().sort((a, b) => a - b), cut = v.length >= 10 ? 2 : v.length >= 5 ? 1 : 0, w = v.slice(cut, v.length - cut); return { m: mean(w), sd: sdev(w), n: v.length, used: w.length }; }
  function computeStats(quiet) {
    const R = rock(), K = +X.p.K, out = {};
    const pl = data.filter((e) => isPL(e.k) && e.valid);
    const perp = pl.filter((e) => e.dir === "perp").map((e) => e.Is50), para = pl.filter((e) => e.dir === "para").map((e) => e.Is50);
    if (pl.length) { out.pl = trimmed(perp.length ? perp : para); out.ucs = K * out.pl.m; out.cls = ISRMC(out.ucs); }
    if (perp.length >= 3 && para.length >= 3) out.Ia = trimmed(perp).m / trimmed(para).m;
    const br = data.filter((e) => e.k === "braz" && e.valid).map((e) => e.st); if (br.length) out.br = { m: mean(br), sd: sdev(br), n: br.length };
    const sc = data.filter((e) => e.k === "schm"); if (sc.length) { out.R = mean(sc.map((e) => e.R)); out.ucsS = mean(sc.map((e) => e.ucs)); }
    const us = data.filter((e) => e.k === "ultra" && e.valid); if (us.length) { out.Vp = mean(us.map((e) => e.Vp)); out.Ed = mean(us.map((e) => e.Edyn)); out.Ered = R.E * (X.p.wet === "sat" ? 1 - R.sat : 1); }
    const nBad = data.filter((e) => !e.valid).length;
    stat = out; if (quiet) return;
    if (!Object.keys(out).length) { X.note("Бүртгэсэн хүчинтэй дээж алга", true); return; }
    X.step(4); if (out.R != null || out.Vp) X.step(5);
    const ucsRef = out.ucs ?? out.ucsS;
    X.result((out.pl ? `<b>Is(50)</b> = ${out.pl.m.toFixed(2)} ± ${nf(out.pl.sd, 2)} МПа (${out.pl.n} хүчинтэй, ${out.pl.n - out.pl.used} хэт утгыг хасав) → <b>UCS ≈ K·Is(50) = ${K}·${out.pl.m.toFixed(2)} = ${out.ucs.toFixed(0)} МПа</b> — ISRM ${out.cls[0]} (${out.cls[1]}). ` : "") +
      (out.Ia ? `Анизотропийн индекс <b>I<sub>a(50)</sub> = ${out.Ia.toFixed(2)}</b>${out.Ia > 1.5 ? " — хүчтэй анизотроп (хуудаслаг)" : ""}. ` : "") +
      (out.br ? `Бразилийн <b>σ<sub>t</sub> = ${out.br.m.toFixed(2)} ± ${nf(out.br.sd, 2)} МПа</b> (n = ${out.br.n}). ` : "") +
      (out.br && ucsRef ? `UCS/σ<sub>t</sub> = ${(ucsRef / out.br.m).toFixed(1)} (ердийн 8–15, ≈ m<sub>i</sub> = ${R.mi}). ` : "") +
      (out.R != null ? `Шмидт: R = ${out.R.toFixed(1)} (дээд 50 %-ийн дундаж, чиглэлийн засвартай) → Дийр–Миллер: UCS ≈ ${out.ucsS.toFixed(0)} МПа. ` : "") +
      (out.Vp ? `V<sub>p</sub> = ${out.Vp.toFixed(0)} м/с → <b>E<sub>dyn</sub> = ${out.Ed.toFixed(1)} ГПа</b> (статик E ≈ ${out.Ered.toFixed(0)} ГПа; E<sub>dyn</sub>/E = ${(out.Ed / out.Ered).toFixed(2)}). ` : "") +
      (nBad ? `⚠️ ${nBad} хүчингүй хэмжилтийг (буруу хагарал / холболт муу) статистикаас хасав. ` : "") + (out.pl && out.pl.n < 10 ? "ISRM: ≥ 10 хүчинтэй цэгэн ачаалал хэрэгтэй." : ""));
    chart(); X.sync();
  }
  function correlate() {
    computeStats(true);
    const pts = Object.entries(ROCK).map(([k, R]) => { const r = rng(hs("corr", k)), is = []; for (let i = 0; i < 10; i++) is.push(R.sci / R.K * Math.exp(0.18 * r.g())); return [trimmed(is).m, R.sci * (1 + 0.08 * r.g()), R.n.split(" (")[0]]; });
    if (stat?.pl && stat.pl.m > 0) pts.push([stat.pl.m, rock().sci * (X.p.wet === "sat" ? 1 - rock().sat : 1), "одоогийн"]);
    const K = pts.reduce((s, p) => s + p[0] * p[1], 0) / pts.reduce((s, p) => s + p[0] * p[0], 0);
    corr = { pts, K }; X.setParam("gv", "corr"); chart(); X.step(5);
    X.result(`Хамаарал UCS – Is(50): ${pts.length} чулуулгийн дундаж → эхээр дамжсан тохируулга <b>K = ${K.toFixed(1)}</b> (ердийн 20–25; сул чулуулагт 10–15)` + (stat?.pl ? `; одоогийн чулуулаг: UCS<sub>лаб</sub>/Is(50) = ${(pts[pts.length - 1][1] / stat.pl.m).toFixed(1)}` : "") + `. Хувиргах коэффициентийг талбай бүрт UCS-тэй тулгаж тохируулна — K-ийн 30 %-ийн алдаа UCS-д шууд шилжинэ. Индекс туршилт нарийвчлалыг тоогоор солино: өрмийн дэргэд хийсэн 30 цэгэн ачаалал 3 UCS-ээс хэлбэлзлийг илүү харуулна.`);
    X.sync();
  }
  /* ---- график ---- */
  function chart() {
    const v = X.p.gv, k = test();
    if (v === "hist") {
      const key = k === "braz" ? "st" : isPL(k) ? "Is50" : k === "schm" ? "R" : "Vp", vals = data.filter((e) => (isPL(k) ? isPL(e.k) : e.k === k)).map((e) => ({ v: e[key], ok: e.valid })).filter((q) => Number.isFinite(q.v));
      X.chartCfg({ x: k === "braz" ? "σt, МПа" : isPL(k) ? "Is(50), МПа" : k === "schm" ? "R" : "Vp, м/с", y: "Дээжийн тоо", type: "line", fit: false, xr: undefined, yr: undefined, series: [{ n: "" }], lines: [] });
      if (!vals.length) { X.bars(null); X.plotSet(0, []); return; }
      const lo = Math.min(...vals.map((q) => q.v)), hi = Math.max(...vals.map((q) => q.v)), nb = 7, w = (hi - lo) / nb || 1, bins = Array.from({ length: nb }, (_, i) => [lo + w * (i + 0.5), 0, 0]);
      vals.forEach((q) => { const i = clamp(Math.floor((q.v - lo) / w), 0, nb - 1); bins[i][q.ok ? 1 : 2]++; });
      X.bars(bins.map((b) => [nf(b[0], b[0] >= 100 ? 0 : 1), b[1] + b[2], b[2] > b[1] ? "#e11d48" : "#2563eb"]));
    } else if (v === "size") {
      X.bars(null);
      X.chartCfg({ x: "lg De², мм²", y: "lg P, Н", type: "scatter", fit: true, xr: undefined, yr: undefined, series: [{ n: "Хүчинтэй (налуу ≈ 0.775)", c: "#2563eb" }, { n: "Хүчингүй", c: "#e11d48" }], lines: [] });
      X.plotSet(0, data.filter((e) => isPL(e.k) && e.valid).map((e) => [+lg(e.De2).toFixed(4), +lg(e.P * 1000).toFixed(4)]));
      X.plotSet(1, data.filter((e) => isPL(e.k) && !e.valid).map((e) => [+lg(e.De2).toFixed(4), +lg(e.P * 1000).toFixed(4)]));
    } else {
      X.bars(null);
      const pts = corr ? corr.pts : [], xm = Math.max(4, ...pts.map((p) => p[0])) * 1.15;
      X.chartCfg({ x: "Is(50), МПа", y: "UCS, МПа", type: "scatter", fit: true, xr: [0, xm], yr: [0, xm * 26], series: [{ n: "Чулуулгийн дундаж", c: "#2563eb" }, { n: "K = 22", c: "#94a3b8" }, { n: "Одоогийн", c: "#e11d48" }], lines: [] });
      X.plotSet(0, pts.filter((p) => p[2] !== "одоогийн").map((p) => [+p[0].toFixed(3), +p[1].toFixed(1)]));
      const ln = []; for (let i = 0; i <= 24; i++) { const x = xm * i / 24; ln.push([+x.toFixed(3), +(22 * x).toFixed(1)]); } X.plotSet(1, ln);
      X.plotSet(2, pts.filter((p) => p[2] === "одоогийн").map((p) => [+p[0].toFixed(3), +p[1].toFixed(1)]));
    }
  }
  function screens() {
    const s = sp, k = s.k;
    setS(prScr.scr, k === "braz" ? [`P ${P.toFixed(2)} кН`, st === "broken" ? "ЭВДЭРСЭН" : hold ? "АЧААЛЖ…" : "БЭЛЭН"] : ["P 0.00 кН", "—"]);
    setS(scr2, isPL(k) ? [`P = ${P.toFixed(2)} кН`] : ["P = —"]);
    setS(pun.scr, k === "ultra" && s.done ? [`t = ${s.t.toFixed(2)} мкс`, `Vp = ${s.Vm.toFixed(0)} м/с`] : k === "ultra" && hold ? ["ИМПУЛЬС…", "54 кГц"] : ["t = — мкс", "L/t"]);
  }
  const I = {
    title: "Чулуулгийн индекс туршилтууд: Бразилийн суналт, цэгэн ачаалал Is(50), Шмидтийн алх, хэт авианы хурд",
    goal: "Дискэн дээжийг диаметрээр нь шахаж <b>шууд бус суналтын бат бэх</b>-ийг, цөм/жигд бус хэсгийг конусан үзүүрээр эвдэж <b>цэгэн ачааллын индекс Is(50)</b>-ийг хэмжээсийн засвартайгаар тодорхойлон UCS-ийг үнэлэх; Шмидтийн алхны ойлт, хэт авианы P долгионы хурдаар бат бэх, динамик модулийг ойролцоолж, аргуудын хамаарал, анизотропийн индексийг харьцуулах (ISRM 1978, 1985, 2014).",
    kit: ["Шахалтын пресс + Бразилийн муруй эрүү", "Цэгэн ачааллын зөөврийн багаж (60° конус, r = 5 мм, гидравлик домкрат, манометр)", "Шмидтийн алх (L төрөл 0.735 Н·м), V хэлбэрийн суурь", "Хэт авианы багаж (54 кГц, PUNDIT), контактын тос", "Штангенциркуль, жин"],
    theory: "<p><b>Бразилийн туршилт:</b> σ<sub>t</sub> = 2P/(π·D·t), t/D ≈ 0.5; зөвхөн төвийн диаметрийн дагуу ан цав үүссэн (ачааллын цэгээс эхлээгүй) тохиолдолд хүчинтэй.</p>" +
      "<p><b>Цэгэн ачаалал:</b> I<sub>s</sub> = P/D<sub>e</sub>²; диаметрийн туршилтад D<sub>e</sub> = D, тэнхлэгийн/блок/жигд бус хэсэгт D<sub>e</sub>² = 4·W·D/π. Хэмжээсийн засвар F = (D<sub>e</sub>/50)<sup>0.45</sup>, <b>I<sub>s(50)</sub> = F·I<sub>s</sub></b>. ≥ 10 хүчинтэй дээжээс хамгийн их 2, хамгийн бага 2-ыг хасч дундажлана. <b>UCS ≈ K·I<sub>s(50)</sub></b>, K = 20–25 (ердийн 22; талбайд тохируулна; сул чулуулагт 10–15). Анизотропи I<sub>a(50)</sub> = I<sub>s(50)⊥</sub>/I<sub>s(50)∥</sub>.</p>" +
      "<p><b>Шмидтийн алх (L):</b> 20 цохилтын дээд 50 %-ийн дундаж R; Дийр–Миллер: lg UCS(МПа) = 0.00088·γ(кН/м³)·R + 1.01. Хэвтээ/дээш цохилтын уншилтыг доош чиглэл рүү засна; бэхлээгүй жижиг цөм бага уншилт өгнө.</p>" +
      "<p><b>Хэт авиа:</b> V<sub>p</sub> = L/t; E<sub>dyn</sub> = ρ·V<sub>p</sub>²·(1 + ν)(1 − 2ν)/(1 − ν); E<sub>dyn</sub> &gt; E<sub>static</sub> (1.1–2×); холболт муу бол V<sub>p</sub> бага гарна. Ердийн UCS/σ<sub>t</sub> = 8–15 (≈ m<sub>i</sub>). ISRM-ийн бат бэхийн ангилал: R2 сул 5–25, R3 дунд 25–50, R4 бат 50–100, R5 маш бат 100–250 МПа.</p>",
    safety: "Эвдрэх үед хэлтэрхий үсэрнэ — нүдний шил, хамгаалалтын хаалт; цэгэн ачааллын багажид хуруу хавчуулахгүй; Шмидтийн алхыг хүн рүү чиглүүлэхгүй.",
    steps: ["Туршилтын төрөл, чулуулгийг сонгоно", "Дээжийн хэмжээсийг хэмжинэ", "Ачааллыг жигд өсгөж эвдрэлийн ачааллыг бүртгэн эвдрэлийн хэлбэр хүчинтэй эсэхийг шалгана", "10 дээжид давтаж дундажлана", "Is(50), σt-г тооцож UCS-ийг үнэлнэ", "Шмидт, хэт авианы үр дүнтэй харьцуулна"],
    params: [
      { k: "test", n: "Туршилт", opts: Object.entries(TN).map(([k, v]) => [k, v]), v: "pld" },
      { k: "rock", n: "Чулуулаг", opts: Object.entries(ROCKB).map(([k, v]) => [k, v.n]), v: "granite" },
      { k: "D", n: "Дээжийн хэмжээ D", u: "мм", min: 30, max: 85, step: 1, v: 54 },
      { k: "dir", n: "Ачааллын чиглэл", opts: [["perp", "Давхаргад ⟂"], ["para", "Давхаргад ∥"]], v: "perp" },
      { k: "wet", n: "Чийг", opts: [["dry", "Хуурай"], ["sat", "Ус ханасан"]], v: "dry" },
      { k: "n", n: "Дээжийн тоо", u: "", min: 5, max: 20, step: 1, v: 10 },
      { k: "ori", n: "Алхны чиглэл", opts: [["down", "Доош (−90°)"], ["hor", "Хэвтээ (0°)"], ["up", "Дээш (+90°)"]], v: "down" },
      { k: "K", n: "Хувиргах коэфф. K (UCS/Is50)", u: "", min: 10, max: 25, step: 0.5, v: 22 },
      { k: "gv", n: "График", opts: [["hist", "Үр дүнгийн гистограмм"], ["size", "lg P – lg De² (хэмжээсийн нөлөө)"], ["corr", "UCS – Is(50) хамаарал"]], v: "hist" },
    ],
    actions: [{ k: "meas", n: "Дээж хэмжих", icon: "search" }, { k: "load", n: "Ачаалж эвдлэх (дарж байх)", hold: true, pri: true }, { k: "rec", n: "Бүртгэх", icon: "check" }, { k: "next", n: "Дараагийн дээж", icon: "reset" }, { k: "stat", n: "Статистик тооцох", icon: "board" }, { k: "corr", n: "Хамаарал (UCS – Is50)", icon: "zap" }],
    chart: { x: "Is(50), МПа", y: "Дээжийн тоо", type: "line", series: [{ n: "" }] },
    cols: ["Дээж", "D, мм", "W/t, мм", "P, кН", "De², мм²", "Is, МПа", "Is(50), МПа", "Хүчинтэй"],
    view: { pos: [0, 6.6, 15.4], target: [0, 1.9, 0.3] },
    reset() { data = []; idx = 0; stat = null; corr = null; hold = false; slots.forEach((s, i) => { s.children.slice().forEach((c) => kill(c)); slotN[i].visible = false; }); newSpec(); X.plotClear(); chart(); screens(); X.result(null); X.step(0); },
    onParam(k) {
      if (k === "gv" || k === "K") { chart(); if (k === "K" && stat) computeStats(); return; }
      if (k === "n") return;
      if (k === "test") { focus(); X.step(0); chart(); }
      if (k === "rock") { data = []; stat = null; corr = null; X.clearRows(); slots.forEach((s, i) => { s.children.slice().forEach((c) => kill(c)); slotN[i].visible = false; }); X.result(null); chart(); }
      hold = false; idx++; newSpec();
    },
    onAction(k, down) {
      if (k === "load") {
        hold = !!down; if (!down) { if (st === "loading") { st = sp.done ? "broken" : "idle"; if (!sp.done) X.note(test() === "schm" ? `${imp}/20 цохилт — дахин дарж үргэлжлүүлнэ` : "Ачааллыг зогсоов — дахин дарж үргэлжлүүлнэ"); } return; }
        if (sp.done) { X.note("Дээж эвдэрсэн/хэмжигдсэн — бүртгээд дараагийн дээжийг авна", true); hold = false; return; }
        if (!sp.meas) measure(); st = "loading"; return;
      }
      if (k === "meas") measure(); else if (k === "rec") record();
      else if (k === "next") { if (!sp.rec && sp.done) X.note("Өмнөх дээжийг бүртгээгүй", true); idx++; const nmax = +X.p.n; if (data.filter((e) => e.k === test()).length >= nmax) X.note(`Төлөвлөсөн ${nmax} дээж дууссан — статистикаа тооцно`); newSpec(); }
      else if (k === "stat") computeStats(); else if (k === "corr") correlate();
    },
    tick(dt, t) {
      const s = sp, k = s.k;
      if (st === "loading" && hold) {
        if (k === "braz" || isPL(k)) { P = Math.min(s.P, P + dt * Math.max(s.P / 4, 0.5)); if (P >= s.P - 1e-9) breakNow(); plLev.rotation.z = 0.3 * Math.sin(t * 9); }
        else if (k === "schm") { tq += dt; if (tq > 0.3 && imp < 20) { tq = 0; lastR = s.reads[imp]; imp++; if (imp >= 20) { st = "broken"; s.done = true; X.note(`20 цохилт дууслаа: R = ${result(s).R.toFixed(1)} (дээд 50 %, засвартай)`); } } }
        else { tq += dt; pulse.visible = true; pulse.position.x = UX - 0.6 + ((t * 1.4) % 1) * 1.2; if (tq > 1.2) { st = "broken"; s.done = true; pulse.visible = false; X.note(s.bad ? `⚠️ t = ${s.t.toFixed(2)} мкс — дохио сул, контактын тос хангалтгүй (Vp бага гарч болзошгүй)` : `t = ${s.t.toFixed(2)} мкс → Vp = ${s.Vm.toFixed(0)} м/с`, s.bad); } }
      } else pulse.visible = false;
      if (st === "broken" && (k === "braz" || isPL(k))) { tq += dt; const u = ease(clamp(tq / 0.5, 0, 1)), [nx, ny] = s.cut, d = 0.05 * u; hA.position.set(nx * d, ny * d, 0); hB.position.set(-nx * d, -ny * d, 0); hA.rotation.z = -0.15 * u; hB.rotation.z = 0.15 * u; }
      pr.ram.position.y = pr.bh + (k === "braz" ? 0.004 * P / Math.max(s.P || 1, 1e-6) : 0);
      plRam.position.y = 0.3 + (isPL(k) ? 0.004 * P / Math.max(s.P || 1, 1e-6) : 0);
      plG.set(isPL(k) ? P : 0);
      plun.position.y = k === "schm" && st === "loading" && hold ? -0.04 + 0.12 * Math.abs(Math.sin(tq / 0.3 * Math.PI)) : -0.04;
      hamPtr.position.y = 0.35 + (Number.isFinite(lastR) && k === "schm" ? lastR / 100 * 0.6 : 0);
      if (g1(dt)) screens();
      setL(lbl, `${TN[k]} · №${(data.filter((e) => e.k === k).length) + 1}${k === "schm" ? ` · ${imp}/20 цохилт${Number.isFinite(lastR) ? `, R = ${lastR.toFixed(0)}` : ""}` : k === "ultra" ? (s.done ? ` · t = ${s.t.toFixed(2)} мкс` : "") : ` · P = ${P.toFixed(2)} кН`}`);
    },
    read() {
      const s = sp, k = s.k, r = s.done || (k === "schm" && imp) ? result(s) : {}, S = stat || {};
      const rows = [["Эвдрэлийн ачаалал P", k === "schm" || k === "ultra" ? "—" : P.toFixed(2), "кН"]];
      if (k === "braz") rows.push(["σt", s.done ? r.st.toFixed(2) : "—", "МПа"]);
      if (isPL(k)) rows.push(["Is / F", s.done ? `${r.Is.toFixed(2)} / ${r.F.toFixed(3)}` : "—"]);
      rows.push(["Is(50) дундаж ± SD", S.pl ? `${S.pl.m.toFixed(2)} ± ${nf(S.pl.sd, 2)}` : "—", S.pl ? "МПа" : ""], ["UCS (K·Is50) / ангилал", S.ucs ? `${S.ucs.toFixed(0)} МПа · ${S.cls[0]}` : "—"], ["Ia(50)", S.Ia ? S.Ia.toFixed(2) : "—"],
        ["Ойлт R", k === "schm" && imp ? `${nf(r.R, 1)} (${imp}/20)` : S.R ? S.R.toFixed(1) : "—"], ["Vp", k === "ultra" && s.done ? s.Vm.toFixed(0) : S.Vp ? S.Vp.toFixed(0) : "—", "м/с"], ["E_dyn", k === "ultra" && s.done ? s.Edyn.toFixed(1) : S.Ed ? S.Ed.toFixed(1) : "—", "ГПа"],
        ["UCS/σt", S.br && (S.ucs || S.ucsS) ? ((S.ucs || S.ucsS) / S.br.m).toFixed(1) : "—"]);
      return rows;
    },
    busy: () => st === "loading" && hold,
    snap: () => ({ data, idx }),
    load(s) { if (!s || !Array.isArray(s.data)) return; data = s.data; idx = +s.idx || 0; newSpec(); if (data.length) computeStats(true); chart(); },
    dispose() {},
  };
  return I;
};

/* ======================= rmr — ан цавын зураглал, RMR₈₉, Q, GSI, бэхэлгээ ======================= */
const SETC = ["#dc2626", "#2563eb", "#16a34a", "#d97706"];
const INFN = { none: "Дүүргэгчгүй", hard: "Хатуу < 5 мм (кальцит, кварц)", soft: "Зөөлөн < 5 мм (шавар)", softT: "Зөөлөн > 5 мм (шавар)" };
const WEN = { none: "өгөршөөгүй", slight: "бага зэрэг", mod: "дунд зэрэг", high: "хүчтэй", dec: "задарсан" };
const FACES = {
  granite: { n: "Бат бөх боржин (цөөн ан цав)", base: "#b9aea4", tex: "granite", ucs: 160, mi: 32, MR: 425, rand: 0.04, inf: "none", w: "slight", water: "damp",
    sets: [{ dip: 82, dd: 110, s: 1.6, p: 5, ap: 0.3, jrc: 12 }, { dip: 76, dd: 208, s: 2.1, p: 4, ap: 0.5, jrc: 10 }, { dip: 12, dd: 160, s: 2.6, p: 9, ap: 0.2, jrc: 8 }] },
  porph: { n: "Дунд зэрэг ан цавшсан порфир", base: "#7f8574", tex: "porphyry", ucs: 110, mi: 20, MR: 400, rand: 0.25, inf: "hard", w: "mod", water: "wet",
    sets: [{ dip: 70, dd: 60, s: 0.35, p: 3, ap: 1.0, jrc: 9 }, { dip: 55, dd: 250, s: 0.5, p: 4, ap: 0.8, jrc: 8 }, { dip: 25, dd: 150, s: 0.7, p: 6, ap: 0.5, jrc: 7 }] },
  fault: { n: "Хагарлын бүсийн бутарсан чулуулаг", base: "#80786c", tex: "mudstone", ucs: 30, mi: 15, MR: 300, rand: 1.6, inf: "softT", w: "high", water: "drip", crushed: true,
    sets: [{ dip: 65, dd: 80, s: 0.09, p: 1.6, ap: 4, jrc: 4 }, { dip: 50, dd: 240, s: 0.12, p: 1.4, ap: 3, jrc: 5 }, { dip: 30, dd: 170, s: 0.16, p: 2.0, ap: 2, jrc: 3 }, { dip: 85, dd: 330, s: 0.22, p: 1.2, ap: 3, jrc: 4 }] },
  bedded: { n: "Давхраат аргиллит – элсэн чулуу", base: "#8d8274", tex: "sandstone", ucs: 45, mi: 12, MR: 300, rand: 0.12, inf: "soft", w: "mod", water: "wet", bedded: true,
    sets: [{ dip: 12, dd: 175, s: 0.28, p: 25, ap: 0.5, jrc: 6 }, { dip: 80, dd: 85, s: 0.6, p: 1.6, ap: 0.4, jrc: 10 }, { dip: 75, dd: 265, s: 0.9, p: 1.8, ap: 0.4, jrc: 9 }] },
  coal: { n: "Нүүрс (цэвэрлэгээт ан цав)", base: "#26262a", tex: "coal", ucs: 20, mi: 15, MR: 350, rand: 0.3, inf: "none", w: "slight", water: "dry",
    sets: [{ dip: 85, dd: 70, s: 0.07, p: 1.5, ap: 0.2, jrc: 6 }, { dip: 85, dd: 160, s: 0.14, p: 0.6, ap: 0.2, jrc: 5 }, { dip: 5, dd: 180, s: 0.5, p: 20, ap: 0.3, jrc: 4 }] },
};
const WAT = { dry: ["Хуурай", 15, 1.0], damp: ["Чийгтэй", 10, 1.0], wet: ["Нойтон", 7, 0.66], drip: ["Дусалтай", 4, 0.5], flow: ["Урсгалтай", 0, 0.33] };
const RTab = {
  ucs: (u) => u > 250 ? 15 : u > 100 ? 12 : u > 50 ? 7 : u > 25 ? 4 : u > 5 ? 2 : u > 1 ? 1 : 0,
  rqd: (r) => r >= 90 ? 20 : r >= 75 ? 17 : r >= 50 ? 13 : r >= 25 ? 8 : 3,
  sp: (s) => s > 2 ? 20 : s > 0.6 ? 15 : s > 0.2 ? 10 : s > 0.06 ? 8 : 5,
  pers: (p) => p < 1 ? 6 : p < 3 ? 4 : p < 10 ? 2 : p < 20 ? 1 : 0,
  ap: (a) => a <= 0.01 ? 6 : a < 0.1 ? 5 : a < 1 ? 4 : a < 5 ? 1 : 0,
  rough: (j) => j >= 16 ? 6 : j >= 12 ? 5 : j >= 8 ? 3 : j >= 4 ? 1 : 0,
  inf: { none: 6, hard: 4, soft: 2, softT: 0 }, weath: { none: 6, slight: 5, mod: 3, high: 1, dec: 0 },
  Jr: (j, inf) => inf === "softT" ? 1.0 : j >= 16 ? 3 : j >= 12 ? 2 : j >= 8 ? 1.5 : j >= 4 ? 1.0 : 0.5,
  Ja: { none: 1.0, hard: 2.0, soft: 4.0, softT: 8.0 },
  Jn: (n, rnd, crushed) => crushed ? 20 : n <= 0 ? 1 : n === 1 ? (rnd ? 3 : 2) : n === 2 ? (rnd ? 6 : 4) : n === 3 ? (rnd ? 12 : 9) : 15,
};
const rmrClass = (r) => r > 80 ? ["I", "маш сайн"] : r > 60 ? ["II", "сайн"] : r > 40 ? ["III", "дунд"] : r > 20 ? ["IV", "муу"] : ["V", "маш муу"];
const qClass = (q) => q < 0.01 ? "онцгой муу" : q < 0.1 ? "туйлын муу" : q < 1 ? "маш муу" : q < 4 ? "муу" : q < 10 ? "дунд" : q < 40 ? "сайн" : q < 100 ? "маш сайн" : q < 400 ? "туйлын сайн" : "онцгой сайн";
const QCAT = [[10, 2, "Цэгэн анкер (sb)"], [4, 3, "Системтэй анкер (B)"], [1, 4, "Анкер + шүршмэл бетон 40–100 мм"], [0.4, 5, "Фибртэй шүршмэл бетон 50–90 мм + анкер"], [0.1, 6, "Фибртэй шүршмэл бетон 90–120 мм + анкер"], [0.04, 7, "Фибртэй шүршмэл бетон 120–150 мм + анкер"], [0.01, 8, "> 150 мм шүршмэл бетон + арматурласан цагираг (RRS) + анкер"], [0, 9, "Цутгамал бетон доторлогоо (CCA)"]];
const SCT = { 1: 0, 2: 0, 3: 0, 4: 60, 5: 70, 6: 105, 7: 135, 8: 165, 9: 300 };
RK.rmr = (X) => {
  const face = () => FACES[X.p.face] || FACES.granite;
  const WX0 = -7.7, WW = 11.2, WH = 4.7, WZ = -1.7, WM = 32, K = WW / WM, HM = WH / K, YT = 1.4; // ханын хэмжээ (м), туузны өндөр 1.4 м
  const TX0 = 1.0; // туузны эхлэл, м
  /* ---- 3D: хад, тууз ---- */
  const [fcv, fc] = canvas(1792, Math.round(1792 * WH / WW)), ftex = ctex(fcv);
  const faceM = new T.MeshStandardMaterial({ map: ftex, roughness: 0.92 }), sideM = own(X, "#6b6258", { r: 0.95 });
  const wall = new T.Mesh(new T.BoxGeometry(WW, WH, 1.6), [sideM, sideM, sideM, sideM, faceM, sideM]); X.add(wall, WX0 + WW / 2, WH / 2, WZ - 0.8);
  X.tag(wall, "Хадны ил гарц / замын зүсэлтийн хана — ан цавын системүүд (масштаб 1 : 285)");
  const cap = X.box(WW + 0.3, 0.25, 2.0, "#6b7d45", { r: 0.95 }); X.add(cap, WX0 + WW / 2, WH, WZ - 0.8);
  const scree = new T.Mesh(new T.CylinderGeometry(0.01, 1.4, 0.5, 5, 1), X.mat("#7c7268", { r: 1, flat: true })); scree.scale.set(2.2, 1, 0.6); X.add(scree, WX0 + 2.4, 0.25, WZ + 0.3); X.tag(scree, "Нурсан чулууны овоо — нүүрийг хуулах (scaling) шаардлагатай");
  const tape = X.box(1, 0.025, 0.02, "#facc15", { r: 0.5, e: "#a16207", ei: 0.25 }); X.add(tape, 0, YT * K, WZ + 0.02);
  const pegs = [0, 1].map(() => { const p = X.cyl(0.035, 0.035, 0.18, "#f8fafc", { m: 0.5 }); p.rotation.x = Math.PI / 2; X.add(p, 0, YT * K, WZ - 0.05); return p; });
  X.tag(tape, "30 м тууз (scanline) — огтолсон ан цав бүрийн зай, шинжийг бүртгэнэ");
  const pin = new T.Mesh(new T.ConeGeometry(0.06, 0.22, 12), basic(X, { c: "#dc2626" })); pin.rotation.x = Math.PI; X.add(pin, 0, YT * K + 0.2, WZ + 0.06);
  const man = person(X, { s: 0.36, vest: "#f97316" }); X.add(man.g, WX0 + 1, 0, WZ + 0.45, Math.PI); man.g.rotation.y = Math.PI;
  const comp = X.box(0.05, 0.012, 0.07, "#111827", { m: 0.4 }); man.hand.add(comp); comp.position.set(0, -0.03, 0);
  const clip = X.box(0.12, 0.16, 0.01, "#a16207"); man.hand2.add(clip); clip.position.set(0, 0.02, 0.03);
  X.tag(man.g, "Геологич: Freiberg луужин (уналтын азимут/өнцөг), барзгарын загвар, завсар хэмжигч");
  // ширээн дээрх хэрэгсэл
  const comb = new T.Group(); X.add(comb, -2.2, 0, 2.3, 0.2);
  comb.add(X.box(1.5, 0.06, 0.25, "#94a3b8", { m: 0.7 })); for (let i = 0; i < 30; i++) { const n = X.box(0.012, 0.03, 0.22 + 0.06 * Math.sin(i * 0.9) + 0.04 * Math.sin(i * 2.3), "#e5e7eb", { m: 0.8 }); n.position.set(-0.72 + i * 0.05, 0.06, 0.05); comb.add(n); }
  X.tag(comb, "Барзгарын хэмжигч (profile gauge) — Бартоны JRC-ийн 10 жишиг профайлтай харьцуулна");
  const sch = X.cyl(0.27, 0.27, 2.4, "#e5e7eb", { r: 0.45 }); sch.rotation.set(0, 0.3, Math.PI / 2); X.add(sch, 0.6, 0.27, 2.4, 0); X.tag(sch, "Шмидтийн алх — ан цавын хананы бат бэх (JCS), UCS-ийн үнэлгээ");
  const coreBox = new T.Group(); X.add(coreBox, -5.4, 0, 2.2, -0.15);
  coreBox.add(X.box(2.4, 0.12, 1.0, "#a16207", { r: 0.8 })); const cbM = keep(own(X, "#ffffff", { r: 0.85 }));
  const coreSegs = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1, 14), cbM); m.rotation.z = Math.PI / 2; m.position.set(-1.0 + i * 0.4, 0.22, -0.36 + r * 0.24); coreBox.add(m); coreSegs.push(m); }
  X.tag(coreBox, "Керний хайрцаг — RQD = Σ(≥ 10 см хэсэг)/өрөмдсөн урт");
  // малталтын профайл (бэхэлгээ)
  const DX = 5.75, DZ = 0.0, dr = new T.Group(); X.add(dr, DX, 0, DZ);
  const drSup = new T.Group(); dr.add(drSup);
  const drM = own(X, "#7c7268", { r: 0.95 }), scM = X.mat("#c4c4bc", { r: 0.9 }), boltM = X.mat("#9ca3af", { m: 0.85, r: 0.3 }), plateM = X.mat("#475569", { m: 0.7 });
  const shoe = (w, h, inset = 0) => { const s = new T.Path(), r = w / 2 - inset; s.moveTo(-r, inset + 0.0); s.lineTo(r, inset); s.lineTo(r, h - w / 2); s.absarc(0, h - w / 2, r, 0, Math.PI, false); s.lineTo(-r, inset); return s; };
  const dW = 2.0, dH = 2.3;
  { const sh = new T.Shape(); sh.moveTo(-1.65, 0); sh.lineTo(1.65, 0); sh.lineTo(1.65, 3.5); sh.lineTo(-1.65, 3.5); sh.closePath(); sh.holes.push(shoe(dW, dH)); const g = new T.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false }); g.translate(0, 0, -0.8); const m = new T.Mesh(g, drM); dr.add(m); X.tag(m, "Малталтын профайл (бэхэлгээний сонголтыг харуулна)"); }
  const lblDr = X.label("", [DX, 3.9, DZ + 0.8]);
  const ov = X.overlay({ title: "Барзгар: Бартоны JRC профайлтай харьцуулалт", w: 270, h: 170 });
  const lblJ = X.label("", [0, 1.2, WZ + 0.3], { cls: "big" });

  /* ---- ан цавын загвар ---- */
  let segs = [], hits = [], mapped = 0, cur = null, revealed = new Set(), rated = 0, res = null, expert = null, support = null, holdMap = false, tmap = 0, lastJ = null;
  const tapeL = () => +X.p.L;
  function gen() {
    const F0 = face(), r = rng(hs("rmr", X.p.face)); segs = [];
    const corners = [[0, 0], [WM, 0], [0, HM], [WM, HM]];
    F0.sets.forEach((S, si) => {
      const nE = sind(S.dip) * sind(S.dd), nU = cosd(S.dip), nm = Math.hypot(nE, nU); if (nm < 0.12) return;
      const mx = nE / nm, my = nU / nm, tx = -my, ty = mx, sF = S.s / nm, cs = corners.map(([x, y]) => x * mx + y * my), c0 = Math.min(...cs), c1 = Math.max(...cs);
      for (let c = c0 + r() * sF; c < c1; c += sF * Math.exp(0.38 * r.g() - 0.07)) {
        // прямоугольникт огтлох шулууны хэсэг [t0, t1]
        let t0 = -1e9, t1 = 1e9; const px = c * mx, py = c * my;
        if (Math.abs(tx) > 1e-9) { const a = (0 - px) / tx, b = (WM - px) / tx; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } else if (px < 0 || px > WM) continue;
        if (Math.abs(ty) > 1e-9) { const a = (0 - py) / ty, b = (HM - py) / ty; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } else if (py < 0 || py > HM) continue;
        if (!(t1 > t0)) continue;
        let t = t0 - r() * S.p;
        while (t < t1) { const len = S.p * Math.exp(0.45 * r.g() - 0.1), gap = S.p * (F0.bedded && si === 0 ? 0.05 : 0.35) * Math.exp(0.5 * r.g()); const a = Math.max(t, t0), b = Math.min(t + len, t1);
          if (b > a) segs.push({ x0: px + tx * a, y0: py + ty * a, x1: px + tx * b, y1: py + ty * b, set: si, len, ap: S.ap * Math.exp(0.35 * r.g()), jrc: clamp(S.jrc + 1.5 * r.g(), 0, 20), dip: S.dip + 4 * r.g(), dd: wrap360(S.dd + 7 * r.g()) });
          t += len + gap; }
      }
    });
    const nr = Math.round(F0.rand * WM * HM / 4);
    for (let i = 0; i < nr; i++) { const x = r() * WM, y = r() * HM, a = r() * Math.PI, l = 0.4 + r() * 1.8; segs.push({ x0: x, y0: y, x1: x + Math.cos(a) * l, y1: y + Math.sin(a) * l, set: -1, len: l, ap: 0.5 + r() * 2, jrc: 4 + r() * 10, dip: 20 + r() * 70, dd: r() * 360 }); }
    hitsCalc();
  }
  function hitsCalc() {
    const L = tapeL(), F0 = face(), r = rng(hs("rmrN", X.p.face, L)); hits = [];
    for (const s of segs) { const dy = s.y1 - s.y0; if (Math.abs(dy) < 1e-9) continue; const u = (YT - s.y0) / dy; if (u < 0 || u > 1) continue; const x = s.x0 + u * (s.x1 - s.x0); if (x < TX0 || x > TX0 + L) continue; hits.push({ x, s }); }
    hits.sort((a, b) => a.x - b.x);
    hits.forEach((h, i) => { const s = h.s; h.sp = i ? h.x - hits[i - 1].x : h.x - TX0; h.m = { dd: wrap360(s.dd + 5 * r.g()), dip: clamp(s.dip + 3 * r.g(), 0, 90), pers: s.len * (1 + 0.15 * r.g()), ap: s.ap * (1 + 0.25 * r.g()), jrc: clamp(Math.round(s.jrc + 2 * r.g()), 0, 20), inf: s.set < 0 ? (F0.crushed ? "softT" : "none") : F0.inf }; });
  }
  function drawFace() {
    const c = fc, W = fcv.width, H = fcv.height, F0 = face(), px = W / WM, P = (x, y) => [x * px, H - y * px];
    c.fillStyle = F0.base; c.fillRect(0, 0, W, H);
    const tex = rockCanvas(F0.tex, hs("rmrtex", X.p.face), 256, 256); for (let y = 0; y < H; y += 256) for (let x = 0; x < W; x += 256) c.drawImage(tex, x, y);
    c.fillStyle = "rgba(0,0,0,.12)"; c.fillRect(0, 0, W, H);
    const wat = X.p.water; if (wat === "drip" || wat === "flow" || wat === "wet") { const r = rng(5); for (let i = 0; i < (wat === "flow" ? 26 : 12); i++) { const x = r() * W; c.fillStyle = `rgba(20,30,40,${wat === "flow" ? 0.35 : 0.2})`; c.fillRect(x, r() * H * 0.4, 6 + r() * 14, H); } }
    for (const s of segs) {
      const a = P(s.x0, s.y0), b = P(s.x1, s.y1), rev = s.set >= 0 && revealed.has(s.set);
      c.strokeStyle = rev ? SETC[s.set] : s.set < 0 ? "rgba(30,25,20,.55)" : "rgba(25,20,16,.8)"; c.lineWidth = clamp(1 + s.ap * 0.7, 1.2, 5) + (rev ? 1 : 0);
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    }
    const yt = H - YT * px; c.fillStyle = "#fde047"; for (let i = 0; i < mapped && i < hits.length; i++) { const x = hits[i].x * px; c.fillRect(x - 2, yt - 10, 4, 20); }
    c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 3; c.beginPath(); c.moveTo(20, H - 20); c.lineTo(20 + 5 * px, H - 20); c.stroke(); txt(c, "5 м", 20 + 2.5 * px, H - 38, { f: F(22, 800), c: "#fff", a: "center" });
    F0.sets.forEach((S, i) => { if (revealed.has(i)) txt(c, `J${i + 1}: ${String(Math.round(S.dd)).padStart(3, "0")}/${Math.round(S.dip)}`, W - 230, 30 + i * 30, { f: F(22, 800), c: SETC[i], halo: "rgba(255,255,255,.8)" }); });
    ftex.needsUpdate = true;
  }
  function placeTape() {
    const L = tapeL(), x0 = WX0 + TX0 * K, x1 = WX0 + (TX0 + L) * K; tape.scale.x = x1 - x0; tape.position.x = (x0 + x1) / 2; pegs[0].position.x = x0; pegs[1].position.x = x1;
    const xm = cur ? cur.x : TX0; pin.position.x = WX0 + xm * K; man.g.position.x = WX0 + xm * K + 0.15; lblJ.pos = lblJ.pos || [0, 0, 0];
  }
  /* ---- үнэлгээ ---- */
  function rate(J, Lm, opt) {
    const F0 = face(), ucs = +X.p.ucs, wat = WAT[X.p.water] || WAT.dry, n = J.length;
    let RQD, lam, spm;
    if (opt.expert) { const Jv = F0.sets.reduce((s, S) => s + 1 / S.s, 0) + F0.rand * 2.5; RQD = clamp(115 - 3.3 * Jv, 0, 100); lam = Jv; spm = 1 / F0.sets.reduce((s, S) => s + 1 / S.s, 0); }
    else { lam = n / Math.max(Lm, 1e-6); spm = n ? Lm / n : Lm; let good = 0; J.forEach((j) => { if (j.sp >= 0.1) good += j.sp; }); RQD = clamp(good / Math.max(Lm, 1e-6) * 100, 0, 100); }
    const avg = (f) => mean(J.map(f));
    const pers = opt.expert ? mean(F0.sets.map((S) => S.p)) : avg((j) => j.m.pers), ap = opt.expert ? mean(F0.sets.map((S) => S.ap)) : avg((j) => j.m.ap), jrc = opt.expert ? mean(F0.sets.map((S) => S.jrc)) : avg((j) => j.m.jrc);
    const inf = F0.inf, R1 = RTab.ucs(ucs), R2 = RTab.rqd(RQD), R3 = RTab.sp(spm), R4p = [RTab.pers(pers), RTab.ap(ap), RTab.rough(jrc), RTab.inf[inf], RTab.weath[F0.w]], R4 = R4p.reduce((a, b) => a + b, 0), R5 = wat[1];
    const adj = { fav: -2, fair: -5, unfav: -10 }[X.p.ori] ?? -5, RMR = R1 + R2 + R3 + R4 + R5 + adj, RMRb = R1 + R2 + R3 + R4 + 15;
    const sets = opt.expert ? F0.sets.length : new Set(J.filter((j) => j.s.set >= 0).map((j) => j.s.set)).size, rnd = opt.expert ? F0.rand > 0.1 : J.some((j) => j.s.set < 0);
    const Jn = RTab.Jn(sets, rnd, F0.crushed), Jr = RTab.Jr(jrc, inf), Ja = RTab.Ja[inf], Jw = wat[2];
    const sig1 = 0.027 * +X.p.depth * 1.5, rat = ucs / Math.max(sig1, 1e-6), SRF = F0.crushed ? 5 : rat > 200 ? 2.5 : rat > 10 ? 1 : rat > 5 ? 1 : rat > 3 ? 10 : rat > 2 ? 50 : 200;
    const Q = Math.max(RQD, 10) / Jn * Jr / Ja * Jw / SRF, GSI = clamp(RMRb > 23 ? RMRb - 5 : 9 * Math.log(Q) + 44, 5, 100);
    return { RQD, lam, spm, pers, ap, jrc, R1, R2, R3, R4, R4p, R5, adj, RMR, RMRb, sets, rnd, Jn, Jr, Ja, Jw, SRF, Q, GSI, n, Lm, rat };
  }
  function hb(G) {
    const F0 = face(), D = +X.p.D, mi = F0.mi, sci = +X.p.ucs;
    const mb = mi * Math.exp((G - 100) / (28 - 14 * D)), s = Math.exp((G - 100) / (9 - 3 * D)), a = 0.5 + (Math.exp(-G / 15) - Math.exp(-20 / 3)) / 6;
    const scm = sci * s ** a, Ei = F0.MR * sci / 1000, Erm = Ei * (0.02 + (1 - D / 2) / (1 + Math.exp((60 + 15 * D - G) / 11)));
    return { mb, s, a, scm, Ei, Erm, mi, sci, D };
  }
  function supportOf(r) {
    const B = +X.p.span, ESR = +X.p.esr, De = B / ESR, Q = r.Q, Lb = 2 + 0.15 * B / ESR, Sun = 2 * ESR * Q ** 0.4, Pr = 2 / r.Jr * Q ** (-1 / 3) * 100;
    let cat = 1, nm = "Бэхэлгээгүй";
    if (De > 2 * Q ** 0.4) { const Qe = Q * (5 / Math.max(De, 0.5)) ** 0.9; for (const [th, c, n] of QCAT) if (Qe >= th) { cat = c; nm = n; break; } }
    const sb = Q > 10 ? 2.5 : Q > 4 ? 2.0 : Q > 1 ? 1.7 : Q > 0.1 ? 1.5 : Q > 0.01 ? 1.2 : 1.0;
    const tUp = 10 ** ((r.RMR - 20) / 12) * (5 / B) ** 2; // ойролцоо, ц
    return { B, ESR, De, Lb, Sun, Pr, cat, nm, sb, sc: SCT[cat], tUp };
  }
  const fmtT = (h) => h < 0.5 ? "шууд нурна" : h < 48 ? `${h.toFixed(1)} ц` : h < 24 * 60 ? `${(h / 24).toFixed(0)} хоног` : h < 24 * 365 * 2 ? `${(h / 24 / 30).toFixed(0)} сар` : `${(h / 24 / 365).toFixed(0)}+ жил`;
  /* ---- зураглал ---- */
  function mapNext() {
    if (mapped >= hits.length) { X.note(`Туузны (${tapeL()} м) бүх ан цавыг зурагласан — ${hits.length} ширхэг`); holdMap = false; return false; }
    const h = hits[mapped]; cur = h; mapped++; lastJ = h;
    if (h.s.set >= 0 && !revealed.has(h.s.set)) { revealed.add(h.s.set); X.note(`Шинэ систем J${h.s.set + 1} илэрлээ: ${Math.round(face().sets[h.s.set].dd)}/${Math.round(face().sets[h.s.set].dip)}`); }
    const m = h.m; X.row([String(mapped) + (h.s.set >= 0 ? ` (J${h.s.set + 1})` : " (сан.)"), +h.sp.toFixed(2), `${String(Math.round(m.dd)).padStart(3, "0")}/${Math.round(m.dip)}`, +m.pers.toFixed(1), +m.ap.toFixed(1), m.jrc, INFN[m.inf].split(" (")[0], WAT[X.p.water][0]]);
    X.step(0); if (mapped >= 10) X.step(1); drawFace(); drawOv(); placeTape(); return true;
  }
  const RNAMES = ["R1 UCS", "R2 RQD", "R3 зай", "R4 нөхцөл", "R5 ус", "Чиглэлийн засвар", "Q: RQD/Jn", "Q: Jr/Ja", "Q: Jw/SRF"];
  function rateNext() {
    if (mapped < 5) { X.note("Эхлээд ≥ 5 ан цав зураглана", true); return; }
    const J = hits.slice(0, mapped), Lm = cur.x - TX0, st = rate(J, Lm, {}), ex = rate([], 1, { expert: true }); expert = ex;
    const i = rated % RNAMES.length; rated++;
    const pair = [[st.R1, ex.R1, 0], [st.R2, ex.R2, 3], [st.R3, ex.R3, 3], [st.R4, ex.R4, 4], [st.R5, ex.R5, 0], [st.adj, ex.adj, 0], [st.RQD / st.Jn, ex.RQD / ex.Jn, 0.3], [st.Jr / st.Ja, ex.Jr / ex.Ja, 0.3], [st.Jw / st.SRF, ex.Jw / ex.SRF, 0.3]][i];
    const ok = i >= 6 ? Math.abs(lg(pair[0] / pair[1])) <= pair[2] : Math.abs(pair[0] - pair[1]) <= pair[2];
    const det = i === 1 ? ` (RQD = ${st.RQD.toFixed(0)} % туузаар; шинжээч J<sub>v</sub>-аар ${ex.RQD.toFixed(0)} %)` : i === 2 ? ` (дундаж зай ${st.spm.toFixed(2)} м; шинжээч ${ex.spm.toFixed(2)} м)` : i === 3 ? ` (тасралтгүй ${st.R4p[0]}, завсар ${st.R4p[1]}, барзгар ${st.R4p[2]}, дүүргэгч ${st.R4p[3]}, өгөршил ${st.R4p[4]})` : i === 6 ? ` (Jn = ${st.Jn}; шинжээч ${ex.Jn})` : i === 7 ? ` (Jr = ${st.Jr}, Ja = ${st.Ja})` : i === 8 ? ` (Jw = ${st.Jw}, SRF = ${st.SRF})` : "";
    X.note(`${RNAMES[i]}: таны ${nf(pair[0], 2)} · шинжээч ${nf(pair[1], 2)} ${ok ? "✓ хүлцэлд" : "✗ зөрүүтэй"}`, !ok);
    X.result(`<b>${RNAMES[i]}</b>: таны зураглалаар ${nf(pair[0], 2)}, шинжээчийн үнэлгээ ${nf(pair[1], 2)} — ${ok ? "хүлцлийн дотор ✓" : "<b>зөрүүтэй</b>: түүврийн хэвийлт (туузтай бараг зэрэгцээ системийг дутуу тоолох — Терзагийн засвар w = 1/cos δ), цөөн цэг эсвэл субъектив үнэлгээ"}${det}.`);
    X.step(2); if (i >= 6) X.step(3); bars(st);
  }
  function compute(quiet) {
    if (mapped < 5) { if (!quiet) X.note("Эхлээд ≥ 5 ан цав зураглана", true); return null; }
    const J = hits.slice(0, mapped), Lm = cur.x - TX0, r = rate(J, Lm, {}), H = hb(r.GSI); expert = rate([], 1, { expert: true }); res = { r, H }; support = supportOf(r);
    if (quiet) return res;
    X.step(2); X.step(3); X.step(4);
    const c = rmrClass(r.RMR), ce = rmrClass(expert.RMR);
    X.result(`<b>RMR₈₉ = ${r.R1} + ${r.R2} + ${r.R3} + ${r.R4} + ${r.R5} ${r.adj} = ${r.RMR}</b> — анги ${c[0]} (${c[1]}); шинжээч: ${expert.RMR} (${ce[0]}). ` +
      `RQD = ${r.RQD.toFixed(0)} % (λ = ${r.lam.toFixed(2)} 1/м; Прист–Хадсон: ${(100 * Math.exp(-0.1 * r.lam) * (0.1 * r.lam + 1)).toFixed(0)} %). ` +
      `<b>Q = (${Math.max(r.RQD, 10).toFixed(0)}/${r.Jn})·(${r.Jr}/${r.Ja})·(${r.Jw}/${r.SRF}) = ${nf(r.Q, 3)}</b> — ${qClass(r.Q)}; 9·ln Q + 44 = ${(9 * Math.log(r.Q) + 44).toFixed(0)}. ` +
      `<b>GSI ≈ ${r.GSI.toFixed(0)}</b> → m<sub>b</sub> = ${H.mb.toFixed(2)}, s = ${H.s.toExponential(2)}, a = ${H.a.toFixed(3)}; σ<sub>c,mass</sub> = σ<sub>ci</sub>·s<sup>a</sup> = ${H.scm.toFixed(2)} МПа; E<sub>rm</sub> = ${H.Erm.toFixed(1)} ГПа (E<sub>i</sub> = ${H.Ei.toFixed(0)} ГПа). ` +
      `Бэхэлгээгүй тогтох хугацаа (B = ${support.B} м): ${fmtT(support.tUp)}. ` + (face().crushed ? "Сул бүсийн нэг шавартай тасралтгүй ан цав дунджийг давж болзошгүй — бэхэлгээг сул бүсээр сонгоно." : ""));
    bars(r); chart(); X.sync(); return res;
  }
  function design() {
    const R = compute(true); if (!R) { X.note("Эхлээд ≥ 5 ан цав зураглана", true); return; }
    const s = supportOf(R.r); support = s; buildSupport(); X.step(5); X.setParam("gv", "q"); chart();
    X.result(`<b>Q-бэхэлгээ:</b> D<sub>e</sub> = B/ESR = ${s.B}/${s.ESR} = ${s.De.toFixed(2)} м, Q = ${nf(R.r.Q, 3)} → ангилал ${s.cat}: <b>${s.nm}</b>. Анкерын урт L = 2 + 0.15·B/ESR = <b>${s.Lb.toFixed(1)} м</b>, зай ≈ ${s.sb.toFixed(1)} м${s.sc ? `, шүршмэл бетон ≈ <b>${s.sc} мм</b>` : ""}. Бэхэлгээгүй хамгийн их өргөн 2·ESR·Q<sup>0.4</sup> = ${s.Sun.toFixed(1)} м; дээврийн даралт P = (2/J<sub>r</sub>)·Q<sup>−1/3</sup>·100 = ${s.Pr.toFixed(0)} кПа. RMR = ${R.r.RMR} → тогтох хугацаа ${fmtT(s.tUp)} (ойролцоо, Бенявскийн диаграммаас). <i>Ангиллын хил — Grimstad & Barton (1993) диаграммаас хялбаршуулсан.</i>`);
    X.sync();
  }
  function buildSupport() {
    drSup.children.slice().forEach((c) => kill(c)); const s = support; if (!s) return;
    const g = new T.Group(); drSup.add(g); const k = dW / s.B;
    if (s.sc) { const t = clamp(s.sc / 1000 * k * 2.5, 0.04, 0.3), sh = new T.Shape(shoe(dW, dH).getPoints(40)); sh.holes.push(shoe(dW - 2 * t, dH - t, 0).getPoints ? new T.Path(shoe(dW - 2 * t, dH - t).getPoints(40)) : shoe(dW - 2 * t, dH - t)); const gg = new T.ExtrudeGeometry(sh, { depth: 1.62, bevelEnabled: false }); gg.translate(0, 0, -0.81); const m = new T.Mesh(gg, scM); g.add(m); X.tag(m, `Шүршмэл бетон ≈ ${s.sc} мм${s.cat >= 8 ? " + арматурласан цагираг" : ""}`); }
    if (s.cat >= 2) {
      const per = Math.PI * dW / 2 + 2 * (dH - dW / 2), nB = clamp(Math.round(per / (s.sb * k)), 3, 17), Lb = s.Lb * k;
      const pts = []; for (let i = 0; i < nB; i++) { const u = (i + 0.5) / nB; let x, y, nx, ny; const lw = dH - dW / 2, arc = Math.PI * dW / 2, d = u * (arc + 2 * lw);
        if (d < lw) { x = -dW / 2; y = d; nx = -1; ny = 0; } else if (d < lw + arc) { const a = Math.PI - (d - lw) / (dW / 2); x = Math.cos(a) * dW / 2; y = lw + Math.sin(a) * dW / 2; nx = Math.cos(a); ny = Math.sin(a); } else { x = dW / 2; y = lw - (d - lw - arc); nx = 1; ny = 0; }
        if (y < 0.35 && s.cat < 4) continue; pts.push([x, y, nx, ny]); }
      for (const z of [-0.5, 0.0, 0.5]) for (const [x, y, nx, ny] of pts) { const b = seg(rod(X, 0.025, boltM), x - nx * 0.05, y - ny * 0.05, z, x + nx * Lb, y + ny * Lb, z); g.add(b); const pl = X.box(0.14, 0.02, 0.14, plateM); pl.position.set(x - nx * 0.06, y - ny * 0.06, z); pl.quaternion.setFromUnitVectors(UP, _d.set(nx, ny, 0)); g.add(pl); }
      X.tag(g, `Анкер L = ${s.Lb.toFixed(1)} м, зай ≈ ${s.sb} м`);
    }
    setL(lblDr, `B = ${s.B} м · ангилал ${s.cat}: ${s.nm.split(" (")[0]}`);
    shadow(g);
  }
  function bars(r) { if (X.p.gv !== "bars") return; X.bars([["R1", r.R1, "#2563eb"], ["R2", r.R2, "#16a34a"], ["R3", r.R3, "#0891b2"], ["R4", r.R4, "#7c3aed"], ["R5", r.R5, "#0ea5e9"], ["засв.", r.adj, "#e11d48"]]); }
  function chart() {
    const v = X.p.gv, R = res;
    if (v === "q") {
      X.bars(null);
      const ser = [{ n: "Бэхэлгээгүй хил (D = 2Q^0.4)", c: "#16a34a" }, ...QCAT.slice(0, 7).map(([th], i) => ({ n: "", c: ["#84cc16", "#eab308", "#f59e0b", "#f97316", "#ef4444", "#b91c1c", "#7f1d1d"][i] })), { n: "Төслийн цэг", c: "#0f172a" }];
      X.chartCfg({ x: "lg Q", y: "De = B/ESR, м (лог)", type: "line", fit: false, logy: true, xr: [-3, 3], yr: [1, 100], series: ser, lines: [] });
      const ln = []; for (let i = 0; i <= 30; i++) { const lq = -3 + 6 * i / 30; ln.push([+lq.toFixed(2), +(2 * (10 ** lq) ** 0.4).toFixed(3)]); } X.plotSet(0, ln);
      QCAT.slice(0, 7).forEach(([th], i) => { const pts = []; for (let k = 0; k <= 24; k++) { const lq = -3 + 6 * k / 24, De = 5 * (10 ** lq / th) ** (1 / 0.9); if (De >= 1 && De <= 100) pts.push([+lq.toFixed(2), +De.toFixed(3)]); } X.plotSet(i + 1, pts); });
      X.plotSet(8, R && support ? [[+lg(R.r.Q).toFixed(3), +support.De.toFixed(3)]] : []);
    } else if (v === "hb") {
      X.bars(null);
      X.chartCfg({ x: "σ₃, МПа", y: "σ₁, МПа", type: "line", fit: false, logy: false, xr: undefined, yr: undefined, series: [{ n: "Бүтэн чулуулаг (GSI 100)", c: "#94a3b8" }, { n: "Чулуулгийн масс (GSI)", c: "#e11d48" }], lines: [] });
      if (!R) { X.plotSet(0, []); X.plotSet(1, []); return; }
      const H = R.H, sm = H.sci / 4, A = [], B = []; for (let i = 0; i <= 24; i++) { const s3 = sm * i / 24; A.push([+s3.toFixed(2), +(s3 + H.sci * Math.sqrt(H.mi * s3 / H.sci + 1)).toFixed(2)]); B.push([+s3.toFixed(2), +(s3 + H.sci * (H.mb * s3 / H.sci + H.s) ** H.a).toFixed(2)]); }
      X.plotSet(0, A); X.plotSet(1, B);
    } else {
      X.chartCfg({ x: "RMR₈₉-ийн бүрэлдэхүүн", y: "Оноо", type: "line", fit: false, logy: false, xr: undefined, yr: [-12, 30], series: [{ n: "" }], lines: [] });
      if (R) bars(R.r); else if (mapped >= 5) bars(rate(hits.slice(0, mapped), cur.x - TX0, {})); else X.bars([["R1", 0], ["R2", 0], ["R3", 0], ["R4", 0], ["R5", 0], ["засв.", 0]]);
    }
  }
  function drawOv() {
    const o = ov.ctx, W = ov.W, H = ov.H; o.fillStyle = "#0b1020"; o.fillRect(0, 0, W, H);
    const j = lastJ ? lastJ.m.jrc : null;
    for (let k = 0; k < 5; k++) { const jr = 2 + k * 4, y0 = 18 + k * 22, r = rng(77 + k); o.strokeStyle = "#475569"; o.lineWidth = 1.2; o.beginPath(); let yv = 0; for (let x = 0; x <= 150; x += 3) { yv = yv * 0.6 + (r() - 0.5) * jr * 0.45; o.lineTo(54 + x, y0 + yv); } o.stroke(); txt(o, `${jr - 2}–${jr}`, 8, y0, { f: F(10, 700), c: "#94a3b8" }); }
    if (j != null) { const r = rng(hs("jp", mapped)), y0 = 132; o.strokeStyle = "#fbbf24"; o.lineWidth = 2; o.beginPath(); let yv = 0; for (let x = 0; x <= 150; x += 3) { yv = yv * 0.6 + (r() - 0.5) * (j + 1) * 0.45; o.lineTo(54 + x, y0 + yv); } o.stroke(); txt(o, `хэмжсэн: JRC ≈ ${j}`, 54, H - 12, { f: F(12, 800), c: "#fbbf24" }); }
    else txt(o, "Ан цав зураглахад профайл гарна", W / 2, H - 14, { f: F(11, 700), c: "#94a3b8", a: "center" });
    txt(o, "10 см", 210, 20, { f: F(10, 700), c: "#94a3b8" });
  }
  function coreRQD() {
    // керний хайрцаг: RQD-д тохирох хэсгүүд
    const lam = Math.max(0.05, hits.length / tapeL()), r = rng(hs("core", X.p.face)); let i = 0;
    for (const m of coreSegs) { const l = clamp(-Math.log(1 - r() * 0.999) / lam, 0.02, 1) * 0.38; m.scale.y = Math.max(0.02, l); m.position.x = -1.0 + (i % 6) * 0.4; i++; }
  }
  const I = {
    title: "Геотехникийн шинжилгээ: чулуулгийн массын ангилал RMR₈₉, Q систем, GSI — ан цавын зураглал, массын бат бэх, бэхэлгээний сонголт",
    goal: "Хадны ил гарц/малталтын нүүрэнд <b>шугаман (scanline) зураглал</b> хийж ан цавын зай, үргэлжлэл, барзгар, дүүргэгч, усжилтыг үнэлэн <b>RMR₈₉, Q, GSI</b>-ийг тодорхойлох; Хук–Брауны ерөнхий шалгуураар <b>чулуулгийн массын бат бэх, хэв гажилтын модуль</b>-ийг тооцоолж, малталтын өргөнөөр тогтвортой байх хугацаа, анкер/шүршмэл бетон бэхэлгээний зэрэглэлийг сонгох.",
    kit: ["Геологийн луужин, 30 м тууз (scanline)", "Шмидтийн алх, барзгарын загвар (Бартоны JRC профайл), завсар хэмжигч", "Керний хайрцаг (RQD)", "RMR, Q-ийн хүснэгт, GSI диаграмм, Q-бэхэлгээний диаграмм", "Гэрэл зургийн аппарат"],
    theory: "<p><b>RMR₈₉</b> = R1 (UCS: &gt; 250 МПа 15, 100–250 12, 50–100 7, 25–50 4, 5–25 2) + R2 (RQD: 90–100 20, 75–90 17, 50–75 13, 25–50 8, &lt; 25 3) + R3 (зай: &gt; 2 м 20, 0.6–2 15, 0.2–0.6 10, 0.06–0.2 8, &lt; 0.06 5) + R4 (нөхцөл 0–30: үргэлжлэл, завсар, барзгар, дүүргэгч, өгөршил) + R5 (ус: хуурай 15, чийгтэй 10, нойтон 7, дусалтай 4, урсгалтай 0) + чиглэлийн засвар (туннель 0…−12, налуу 0…−60). Анги: I 81–100, II 61–80, III 41–60, IV 21–40, V &lt; 21.</p>" +
      "<p><b>Q = (RQD/J<sub>n</sub>)·(J<sub>r</sub>/J<sub>a</sub>)·(J<sub>w</sub>/SRF)</b> (0.001–1000); RMR ≈ 9·ln Q + 44; GSI ≈ RMR₈₉ − 5 (хуурай, чиглэлийн засваргүй, RMR &gt; 23). Туузаар RQD: λ ан цав/м → RQD = 100·e<sup>−0.1λ</sup>(0.1λ + 1) (Прист–Хадсон); J<sub>v</sub>: RQD ≈ 115 − 3.3·J<sub>v</sub>. Туузтай бараг зэрэгцээ систем дутуу тоологдоно (Терзагийн засвар).</p>" +
      "<p><b>Хук–Брауны ерөнхий шалгуур:</b> m<sub>b</sub> = m<sub>i</sub>·exp((GSI − 100)/(28 − 14D)); s = exp((GSI − 100)/(9 − 3D)); a = ½ + (e<sup>−GSI/15</sup> − e<sup>−20/3</sup>)/6; σ₁ = σ₃ + σ<sub>ci</sub>·(m<sub>b</sub>·σ₃/σ<sub>ci</sub> + s)<sup>a</sup>; σ<sub>c,mass</sub> = σ<sub>ci</sub>·s<sup>a</sup>; E<sub>rm</sub> = E<sub>i</sub>·(0.02 + (1 − D/2)/(1 + e<sup>(60 + 15D − GSI)/11</sup>)) (Хук–Дидерихс 2006).</p>" +
      "<p><b>Бэхэлгээ (Q):</b> D<sub>e</sub> = өргөн/ESR (ESR 1.6 — байнгын уурхайн малталт, 3–5 түр); анкерын урт L = 2 + 0.15·B/ESR; бэхэлгээгүй өргөн = 2·ESR·Q<sup>0.4</sup>; дээврийн даралт P = (2/J<sub>r</sub>)·Q<sup>−1/3</sup>·100 кПа. Тогтох хугацааг RMR–өргөний диаграммаас.</p>",
    safety: "Нүүрний зураглалын өмнө дээвэр, хажуугийн суларсан чулууг хуулах; бэхэлгээгүй хэсэгт орохгүй; ил гарцад унах чулуунаас малгай, зай барих.",
    steps: ["Нүүр/гарцын дагуу тууз татаж огтолсон ан цав бүрийн зай, байрлал, шинжийг бүртгэнэ", "Ан цавын системүүдийг ялгаж RQD, зайн дундажийг тооцоолно", "RMR-ийн 5 үзүүлэлтийг оноожуулж чиглэлийн засвар хийнэ", "Q-ийн 6 параметрийг үнэлж RMR-тэй тулгана", "GSI-аар Хук–Брауны массын параметр, бат бэх, модулийг тооцоолно", "Малталтын өргөнд тохирох бэхэлгээг сонгоно"],
    params: [
      { k: "face", n: "Нүүр / ил гарц", opts: Object.entries(FACES).map(([k, v]) => [k, v.n]), v: "porph" },
      { k: "L", n: "Туузны урт", u: "м", min: 5, max: 30, step: 1, v: 15 },
      { k: "ucs", n: "UCS (Шмидт/цэгэн ачаалал)", u: "МПа", min: 10, max: 250, step: 5, v: 110 },
      { k: "water", n: "Гүний ус", opts: Object.entries(WAT).map(([k, v]) => [k, v[0]]), v: "wet" },
      { k: "span", n: "Малталтын өргөн B", u: "м", min: 3, max: 20, step: 0.5, v: 5 },
      { k: "esr", n: "ESR", opts: [["1", "1.0 — гол хонгил, байгууламж"], ["1.6", "1.6 — байнгын уурхайн малталт"], ["3", "3 — түр уурхайн малталт"]], v: "1.6" },
      { k: "D", n: "Эвдрэлийн коэфф. D", u: "", min: 0, max: 1, step: 0.05, v: 0.5 },
      { k: "depth", n: "Гүн", u: "м", min: 50, max: 1500, step: 50, v: 300 },
      { k: "ori", n: "Гол системийн чиглэл (малталттай)", opts: [["fav", "Таатай (−2)"], ["fair", "Дунд (−5)"], ["unfav", "Таагүй (−10)"]], v: "fair" },
      { k: "gv", n: "График", opts: [["q", "Q-бэхэлгээний диаграмм"], ["bars", "RMR бүрэлдэхүүний оноо"], ["hb", "HB: масс ба бүтэн чулуулаг"]], v: "bars" },
    ],
    actions: [{ k: "map", n: "Дараагийн ан цав (дарж байх)", hold: true, pri: true }, { k: "rate", n: "Үзүүлэлт үнэлэх", icon: "search" }, { k: "calc", n: "RMR / Q / GSI тооцох", icon: "board" }, { k: "sup", n: "Бэхэлгээ сонгох", icon: "check" }, { k: "rec", n: "Бүртгэх (нийлбэр)", icon: "check" }],
    chart: { x: "RMR₈₉-ийн бүрэлдэхүүн", y: "Оноо", type: "line", series: [{ n: "" }] },
    cols: ["Ан цав №", "Зай, м", "Уналтын азимут/өнцөг", "Үргэлжлэл, м", "Завсар, мм", "Барзгар (JRC)", "Дүүргэгч", "Ус"],
    view: { pos: [-0.6, 4.6, 12.4], target: [-0.8, 2.0, -1.0] },
    reset() {
      mapped = 0; cur = null; revealed = new Set(); rated = 0; res = null; expert = null; support = null; lastJ = null; holdMap = false;
      cbM.map?.dispose(); cbM.map = ctex(rockCanvas(face().tex, 9, 256, 128)); cbM.needsUpdate = true;
      gen(); drawFace(); placeTape(); coreRQD(); buildSupport(); setL(lblDr, `B = ${X.p.span} м · бэхэлгээ сонгоогүй`); X.plotClear(); chart(); drawOv(); X.result(null); X.step(0);
    },
    onParam(k) {
      if (k === "face") { const F0 = face(); X.setParam("ucs", F0.ucs); X.setParam("water", F0.water); X.clearRows(); I.reset(); return; }
      if (k === "L") { hitsCalc(); mapped = 0; cur = null; revealed = new Set(); X.clearRows(); drawFace(); placeTape(); coreRQD(); res = null; X.result(null); chart(); return; }
      if (k === "water") drawFace();
      if (res) { compute(true); if (support) { support = supportOf(res.r); buildSupport(); } }
      chart();
    },
    onAction(k, down) {
      if (k === "map") { holdMap = !!down; if (down) { mapNext(); tmap = 0; } return; }
      if (k === "rate") rateNext(); else if (k === "calc") compute(); else if (k === "sup") design();
      else if (k === "rec") { const R = compute(true); if (!R) { X.note("Зураглал хангалтгүй", true); return; } const J = hits.slice(0, mapped); X.row([`Σ ${mapped} (${R.r.sets} систем)`, +R.r.spm.toFixed(2), `RQD ${R.r.RQD.toFixed(0)} %`, +R.r.pers.toFixed(1), +R.r.ap.toFixed(1), +R.r.jrc.toFixed(0), `RMR ${R.r.RMR} · Q ${nf(R.r.Q, 2)}`, `GSI ${R.r.GSI.toFixed(0)}`]); X.sync(); }
    },
    tick(dt, t) {
      if (holdMap) { tmap += dt; if (tmap > 0.14) { tmap = 0; if (!mapNext()) holdMap = false; } }
      man.arm.rotation.x = -1.2 + 0.12 * Math.sin(t * 3); man.arm2.rotation.x = -0.9;
      pin.position.y = YT * K + 0.2 + 0.03 * Math.sin(t * 4);
      setL(lblJ, cur ? `x = ${cur.x.toFixed(2)} м · ${cur.s.set >= 0 ? "J" + (cur.s.set + 1) : "санамсаргүй"} · ${String(Math.round(cur.m.dd)).padStart(3, "0")}/${Math.round(cur.m.dip)} · JRC ${cur.m.jrc}` : `Тууз ${tapeL()} м · ${hits.length} огтлолцол`);
      lblJ.pos[0] = pin.position.x; lblJ.pos[1] = YT * K + 0.55; lblJ.pos[2] = WZ + 0.2;
    },
    read() {
      const r = mapped >= 5 ? rate(hits.slice(0, mapped), cur.x - TX0, {}) : null, H = r ? hb(r.GSI) : null, s = r ? supportOf(r) : null;
      return [["Зурагласан / системийн тоо", `${mapped}/${hits.length} · ${revealed.size}`], ["λ / RQD", r ? `${r.lam.toFixed(2)} 1/м · ${r.RQD.toFixed(0)} %` : "—"], ["R1–R5", r ? `${r.R1}·${r.R2}·${r.R3}·${r.R4}·${r.R5}` : "—"], ["RMR₈₉ / анги", r ? `${r.RMR} · ${rmrClass(r.RMR)[0]}` : "—"],
        ["Q / анги", r ? `${nf(r.Q, 3)} · ${qClass(r.Q)}` : "—"], ["Jn, Jr, Ja, Jw, SRF", r ? `${r.Jn}, ${r.Jr}, ${r.Ja}, ${r.Jw}, ${r.SRF}` : "—"], ["GSI", r ? r.GSI.toFixed(0) : "—"], ["mb / s / a", H ? `${H.mb.toFixed(2)} / ${H.s.toExponential(1)} / ${H.a.toFixed(3)}` : "—"],
        ["σc,mass / E_rm", H ? `${H.scm.toFixed(1)} МПа / ${H.Erm.toFixed(1)} ГПа` : "—"], ["Тогтох хугацаа", s ? fmtT(s.tUp) : "—"], ["Бэхэлгээгүй өргөн", s ? s.Sun.toFixed(1) : "—", s ? "м" : ""], ["Бэхэлгээ", support ? `${support.cat}: L ${support.Lb.toFixed(1)} м @ ${support.sb} м${support.sc ? `, ${support.sc} мм` : ""}` : "—"]];
    },
    busy: () => holdMap,
    snap: () => ({ mapped, rated, sup: !!support }),
    load(s) { if (!s) return; mapped = 0; cur = null; revealed = new Set(); X.clearRows(); const n = clamp(+s.mapped || 0, 0, hits.length); for (let i = 0; i < n; i++) mapNext(); rated = +s.rated || 0; if (n >= 5) { compute(true); if (s.sup) { support = supportOf(res.r); buildSupport(); } } chart(); },
    dispose() {},
  };
  return I;
};

/* ======================= plane — хавтгай ба шаантган гулсалт (Хук–Брэй), Монте-Карло ======================= */
RK.plane = (X) => {
  const GW_ = 9.81, HS = 3.2, PX0 = -5.2, PY0 = 0.35, DZ = 2.4; // загварын өндөр (дм), хөлийн цэг
  /* ---------- тооцоо ---------- */
  const kk = () => 1 / Math.tan(X.p.pf * D2R) * Math.tan(X.p.pp * D2R); // cot ψf · tan ψp
  const zc = () => +X.p.H * (1 - Math.sqrt(kk()));
  const zOf = () => Math.min(+X.p.zr * zc(), 0.97 * +X.p.H * (1 - kk()));
  const zwF = (r) => r * (X.p.drain ? 0.15 : 1); // хэвтээ ус зайлуулах цооног: ан цав дахь усыг ≈ 15 % хүртэл бууруулна
  function fsP(o) {
    const H = o.H, sp = sind(o.pp), cp = cosd(o.pp), z = o.z, zw = o.zw, A = (H - z) / sp;
    const W = 0.5 * o.gam * H * H * ((1 - (z / H) ** 2) / Math.tan(o.pp * D2R) - 1 / Math.tan(o.pf * D2R));
    const U = 0.5 * GW_ * zw * A, V = 0.5 * GW_ * zw * zw, tf = tand(o.phi);
    const Nn = W * (cp - o.a * sp) - U - V * sp + o.T * cosd(o.th), Rs = o.c * A + Math.max(0, Nn) * tf, Dr = W * (sp + o.a * cp) + V * cp - o.T * sind(o.th);
    return { A, W, U, V, N: Nn, Rs, Dr, FS: Dr > 1e-9 ? Rs / Dr : 99 };
  }
  const base = (ov = {}) => Object.assign({ H: +X.p.H, pf: +X.p.pf, pp: +X.p.pp, c: +X.p.c, phi: +X.p.phi, gam: +X.p.gam, z: zOf(), zw: zwF(zwA) * zOf(), a: alA, T: +X.p.T, th: +X.p.th }, ov);
  function treq(o, Ft, th) { const r = fsP(Object.assign({}, o, { T: 0 })); return Math.max(0, (Ft * r.Dr - r.Rs) / (Ft * sind(th) + cosd(th) * tand(o.phi))); }
  function wedge(phi) {
    const nA = upN(+X.p.aA, +X.p.dA), nB = upN(+X.p.aB, +X.p.dB); let i = vnorm(vcross(nA, nB)); if (i[2] > 0) i = i.map((v) => -v);
    const [ti, pi] = v2tp(i), wp = [-(-i[2]) * i[0], -(-i[2]) * i[1], -1 - (-i[2]) * i[2]]; // w − (w·i)i, w = (0,0,−1)
    const a12 = vdot(nA, nB), b1 = -vdot(wp, nA), b2 = -vdot(wp, nB), det = 1 - a12 * a12, NA = (b1 - a12 * b2) / det, NB = (b2 - a12 * b1) / det;
    const K = (NA + NB) / Math.max(1e-9, Math.hypot(...wp)), xi = 180 - Math.acos(clamp(a12, -1, 1)) * R2D, bb = vnorm([nA[0] + nB[0], nA[1] + nB[1], nA[2] + nB[2]]);
    const vv = vnorm([0 - vdot([0, 0, 1], i) * i[0], 0 - vdot([0, 0, 1], i) * i[1], 1 - vdot([0, 0, 1], i) * i[2]]), beta = Math.asin(clamp(vdot(bb, vv), -1, 1)) * R2D;
    const pfi = Math.atan(tand(+X.p.pf) * cosd(ti - 180)) * R2D, day = adiff(ti, 180) < 90 && pi < pfi, single = NA < 0 ? "B" : NB < 0 ? "A" : null;
    let FS = K * tand(phi) / Math.max(1e-6, tand(pi)); if (single) { const d = single === "A" ? +X.p.dA : +X.p.dB; FS = tand(phi) / tand(d); }
    return { nA, nB, i, ti, pi, NA, NB, K, xi, beta, Kb: sind(beta) / Math.max(1e-6, sind(xi / 2)), pfi, day, single, FS };
  }
  const isW = () => X.p.typ === "wedge";
  const curFS = (ov) => isW() ? wedge(ov && ov.phi != null ? ov.phi : +X.p.phi).FS : fsP(base(ov)).FS;
  /* ---------- 3D: налуугийн загвар ---------- */
  const mg = new T.Group(); X.add(mg, 0, 0, 0);
  const rT = ctex(rockCanvas("granite", 91, 512, 512)); rT.wrapS = rT.wrapT = T.RepeatWrapping; rT.repeat.set(0.35, 0.35);
  const rT2 = ctex(rockCanvas("porphyry", 92, 512, 512)); rT2.wrapS = rT2.wrapT = T.RepeatWrapping; rT2.repeat.set(0.35, 0.35);
  const stM = new T.MeshStandardMaterial({ map: rT, roughness: 0.93 }), blM = new T.MeshStandardMaterial({ map: rT2, roughness: 0.9, color: X.col("#f1e7d6") });
  const pg = new T.Group(); mg.add(pg); // хавтгай гулсалт
  const stable = new T.Mesh(new T.BufferGeometry(), stM); pg.add(stable); X.tag(stable, "Тогтвортой чулуулгийн масс (масштабтай загвар)");
  const blk = new T.Group(); pg.add(blk); const block = new T.Mesh(new T.BufferGeometry(), blM); blk.add(block); X.tag(block, "Гулсах блок — хавтгай ан цав хөл хэсэгт нүүрэнд гарна (daylight)");
  const plLine = new T.Mesh(new T.BoxGeometry(1, 0.035, 0.02), X.mat("#7f1d1d")); pg.add(plLine);
  const watM = own(X, "#38bdf8", { op: 0.75 }), wat = new T.Mesh(new T.BoxGeometry(1, 1, 1), watM); pg.add(wat); X.tag(wat, "Суналтын ан цав дахь ус: V = ½·γw·zw² түлхэлт");
  const triG = new T.BufferGeometry(); triG.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); triG.setIndex([0, 1, 2, 0, 2, 1]);
  const uDia = new T.Mesh(triG, basic(X, { c: "#0ea5e9", op: 0.35, side: true })), vDia = new T.Mesh(triG, basic(X, { c: "#0284c7", op: 0.5, side: true })); pg.add(uDia, vDia);
  X.tag(uDia, "Хөвөх даралтын эпюр U = ½·γw·zw·A (гурвалжин)");
  const pipe = X.cyl(0.04, 0.04, 1, X.glass(), { seg: 12 }); pg.add(pipe); const pipeW = X.cyl(0.03, 0.03, 1, "#38bdf8", { seg: 10 }); pg.add(pipeW); X.tag(pipe, "Пьезометр (босоо хоолой) — усны түвшин");
  const bolts = [], plates = []; for (let k = 0; k < 3; k++) { const b = rod(X, 0.03, "#64748b", { m: 0.85, r: 0.3 }); pg.add(b); bolts.push(b); const pl = X.box(0.22, 0.04, 0.22, "#334155", { m: 0.7 }); pg.add(pl); plates.push(pl); }
  X.tag(bolts[1], "Кабель анкер (T, кН/м) — тулгуур хавтантай");
  const AR = {}; [["W", "#0f172a"], ["U", "#0ea5e9"], ["V", "#0284c7"], ["T", "#7c3aed"], ["N", "#16a34a"], ["S", "#d97706"]].forEach(([k, c]) => { AR[k] = arrow3(X, c, 0.035); pg.add(AR[k].g); AR[k].lbl = X.label(k, [0, 0, 0]); });
  const cloud = new T.Group(); X.add(cloud, PX0 + 2.6, 5.6, 0); const clM = own(X, "#94a3b8", { op: 0.85 });
  [[0, 0, 0, 0.6], [0.7, 0.1, 0.1, 0.5], [-0.7, -0.05, 0, 0.45], [0.3, 0.3, -0.2, 0.5]].forEach(([x, y, z, r]) => { const s = new T.Mesh(new T.SphereGeometry(r, 16, 10), clM); s.position.set(x, y, z); cloud.add(s); });
  const drops = []; const dM = basic(X, { c: "#60a5fa", op: 0.7 }), dG = new T.BoxGeometry(0.015, 0.18, 0.015); for (let i = 0; i < 40; i++) { const d = new T.Mesh(dG, dM); cloud.add(d); drops.push({ m: d, x: (i * 0.618 % 1 - 0.5) * 2.2, z: (i * 0.377 % 1 - 0.5) * 1.6, y: -(i * 0.71 % 1) * 4 }); }
  cloud.visible = false;
  // шаантаг
  const wg = new T.Group(); mg.add(wg);
  const host = new T.Mesh(new T.BufferGeometry(), stM); wg.add(host); X.tag(host, "Налуу: нүүрний уналтын азимут 180° (өмнө зүг)");
  const wgM = new T.MeshStandardMaterial({ color: X.col("#f59e0b"), roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, flatShading: true, side: T.DoubleSide });
  const wedgeM = new T.Mesh(new T.BufferGeometry(), wgM); wg.add(wedgeM); X.tag(wedgeM, "Шаантаг — A, B хоёр ан цавын огтлолцлын шугамын дагуу гулсана");
  const iLine = rod(X, 0.025, "#7f1d1d"); wg.add(iLine);
  // хазайлгах тавцан (FS = tan φ / tan ψ)
  const tt = new T.Group(); X.add(tt, 3.3, 0, 2.2, -0.25); tt.add(X.box(1.6, 0.1, 0.7, "#334155", { m: 0.4 }));
  const th0 = new T.Group(); th0.position.set(-0.75, 0.16, 0); tt.add(th0); const tpl = X.box(1.5, 0.05, 0.6, "#a8b0b9", { m: 0.6, r: 0.35 }); tpl.position.x = 0.75; th0.add(tpl);
  const tbk = X.box(0.36, 0.22, 0.36, "#9a8f80", { r: 0.95 }); th0.add(tbk); const ttl = X.label("", [3.3, 1.45, 2.2]);
  X.tag(tt, "Хазайлгах тавцан: c = 0, хуурай үед FS = tan φ / tan ψp — тавцан ψp өнцөгт");
  const bd = board(X, 4.6, 3.1, { y: 0.9 }); X.add(bd.g, 4.6, 0, -2.0); X.tag(bd.g, "Тооцооны самбар: хүчний тэнцвэр, FS, PoF");
  const lblFS = X.label("", [PX0 + 2.5, HS + PY0 + 1.0, 0], { cls: "big" });
  /* ---------- төлөв ---------- */
  let zwA = 0.5, alA = 0, ev = null, slide = null, shake = 0, mc = null, sens = null, nRec = 0, bAnim = 1, geoKey = "", tiltS = 0;
  const gB = gate(6);
  function section() { // хавтгай гулсалтын огтлол (дм, загварын масштаб)
    const H = +X.p.H, s = HS / H, z = zOf(), cf = 1 / Math.tan(X.p.pf * D2R), cp = 1 / Math.tan(X.p.pp * D2R);
    const toe = [PX0, PY0], crest = [PX0 + HS * cf, PY0 + HS], xk = PX0 + (H - z) * cp * s, K = [xk, PY0 + HS], B = [xk, PY0 + (H - z) * s];
    return { s, z, toe, crest, K, B, xb: Math.max(xk + 1.4, PX0 + 6.4), gap: 0.07 };
  }
  function buildPlanar() {
    const S = section(), { toe, crest, K, B, xb, gap } = S;
    const sh = new T.Shape(); sh.moveTo(PX0 - 1.0, 0); sh.lineTo(PX0 - 1.0, PY0); sh.lineTo(toe[0], toe[1]); sh.lineTo(B[0], B[1]); sh.lineTo(K[0], K[1]); sh.lineTo(xb, K[1]); sh.lineTo(xb, 0); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: DZ, bevelEnabled: false }); g.translate(0, 0, -DZ / 2); swapGeo(stable, g);
    const t = (B[1] - toe[1]) / (B[0] - toe[0]), bx = B[0] - gap, by = toe[1] + (bx - toe[0]) * t;
    const s2 = new T.Shape(); s2.moveTo(toe[0], toe[1]); s2.lineTo(crest[0], crest[1]); s2.lineTo(K[0] - gap, K[1]); s2.lineTo(bx, by); s2.closePath();
    const g2 = new T.ExtrudeGeometry(s2, { depth: DZ * 0.98, bevelEnabled: false }); g2.translate(0, 0, -DZ * 0.49); swapGeo(block, g2);
    const L = Math.hypot(B[0] - toe[0], B[1] - toe[1]); plLine.scale.set(L, 1, 1); plLine.position.set((toe[0] + B[0]) / 2, (toe[1] + B[1]) / 2, DZ / 2 + 0.01); plLine.rotation.z = Math.atan2(B[1] - toe[1], B[0] - toe[0]);
    blk.position.set(0, 0, 0); slide = null; geo = S;
  }
  let geo = null;
  function buildWedge() {
    const w = wedge(+X.p.phi), h = 2.6, cf = 1 / Math.tan(X.p.pf * D2R), x0 = -3.0, y0 = PY0;
    const toS = (e, n, u) => [x0 + e, y0 + u, -n]; // ENU → үзэгдэл
    const sh = new T.Shape(); sh.moveTo(-1.0, 0); sh.lineTo(-1.0, y0); sh.lineTo(0, y0); sh.lineTo(h * cf, y0 + h); sh.lineTo(h * cf + 2.6, y0 + h); sh.lineTo(h * cf + 2.6, 0); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: 6.0, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x0 - 3.0, 0, 0); swapGeo(host, g); // x' = −z (хойд зүг = −z)
    // ExtrudeGeometry: shape (x=N, y=U) → эргүүлэхэд x→−z ✓
    const nF = upN(180, +X.p.pf), up = (d) => { const v = vnorm(d); return v[2] < 0 ? v.map((q) => -q) : v; };
    const P = w.i.map((v) => -v * h / Math.max(0.05, -w.i[2])), dA = up(vcross(w.nA, nF)), dB = up(vcross(w.nB, nF));
    const A1 = dA.map((v) => v * h / Math.max(0.05, dA[2])), B1 = dB.map((v) => v * h / Math.max(0.05, dB[2]));
    const V = [[0, 0, 0], P, A1, B1].map((q) => toS(q[0], q[1], q[2])), pos = [];
    [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]].forEach((f) => f.forEach((k) => pos.push(...V[k])));
    const gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals(); swapGeo(wedgeM, gg);
    seg(iLine, ...V[0], ...V[1]); wedgeM.position.set(0, 0, 0); geoW = { w, V };
    const ok = Math.max(Math.abs(P[0]), Math.abs(P[1]), Math.abs(A1[0]), Math.abs(A1[1]), Math.abs(B1[0]), Math.abs(B1[1])) < 6; wedgeM.visible = iLine.visible = ok;
  }
  let geoW = null;
  function rebuild() { const k = [X.p.typ, X.p.H, X.p.pf, X.p.pp, X.p.zr, X.p.dA, X.p.aA, X.p.dB, X.p.aB].join("|"); if (k === geoKey) return; geoKey = k; if (isW()) buildWedge(); else buildPlanar(); pg.visible = !isW(); wg.visible = isW(); }
  function place() {
    const S = geo; if (!S || isW()) { Object.values(AR).forEach((a) => { a.g.visible = false; a.lbl.show(false); }); return; }
    const r = fsP(base()), ps = X.p.pp * D2R, n = [-Math.sin(ps), Math.cos(ps)], ud = [Math.cos(ps), Math.sin(ps)], zw = zwF(zwA) * S.z * S.s, zz = DZ / 2 + 0.05;
    wat.visible = zw > 0.005; wat.scale.set(S.gap * 0.9, Math.max(zw, 1e-3), DZ * 0.96); wat.position.set(S.K[0] - S.gap / 2, S.B[1] + zw / 2, 0);
    const pmax = 0.5 * zw / Math.max(0.3, S.z * S.s); vDia.visible = uDia.visible = zw > 0.005;
    vDia.position.set(S.K[0] + 0.02, S.B[1], zz); vDia.scale.set(pmax * 0.8 + 1e-3, zw + 1e-3, 1); vDia.rotation.set(0, 0, 0);
    const L = Math.hypot(S.B[0] - S.toe[0], S.B[1] - S.toe[1]); uDia.position.set(S.B[0] - S.gap, S.B[1] - (S.gap) * Math.tan(ps), zz); uDia.rotation.set(0, 0, ps + Math.PI); uDia.scale.set(L, -(pmax * 0.8 + 1e-3), 1);
    pipe.scale.y = S.z * S.s + 0.2; pipe.position.set(S.K[0] + 0.5, S.B[1] - 0.05, -DZ / 2 + 0.25); pipeW.scale.y = Math.max(0.01, zw + 0.05); pipeW.position.set(S.K[0] + 0.5, S.B[1] - 0.05, -DZ / 2 + 0.25);
    // анкер: нүүрний дунд өндрөөс чулуулаг руу, хавтгайн нормалаас θ өнцөгт (гулсалтын эсрэг)
    const T0 = +X.p.T, th = X.p.th * D2R, fdir = [-Math.cos(th) * n[0] + Math.sin(th) * ud[0], -Math.cos(th) * n[1] + Math.sin(th) * ud[1]], fl = Math.hypot(...fdir);
    const fp = [lerp(S.toe[0], S.crest[0], 0.45), lerp(S.toe[1], S.crest[1], 0.45)], bl = 1.9 * bAnim;
    bolts.forEach((b, k) => { const z = [DZ / 2 + 0.04, 0.2, -0.6][k], sx = fp[0] - fdir[0] / fl * 0.05, sy = fp[1] - fdir[1] / fl * 0.05; b.visible = plates[k].visible = T0 > 0; seg(b, sx, sy, z, sx + fdir[0] / fl * bl, sy + fdir[1] / fl * bl, z); plates[k].position.set(fp[0] - 0.02, fp[1] - 0.02, z); plates[k].rotation.z = Math.atan2(fdir[1], fdir[0]) + Math.PI / 2; });
    // хүчний сумнууд (масштаб: W → 1.5 дм)
    const sc = 1.5 / Math.max(1, r.W), cx = (S.toe[0] + S.crest[0] + S.K[0] + S.B[0]) / 4 + blk.position.x, cy = (S.toe[1] + S.crest[1] + S.K[1] + S.B[1]) / 4 + blk.position.y, mx = (S.toe[0] + S.B[0]) / 2 + blk.position.x, my = (S.toe[1] + S.B[1]) / 2 + blk.position.y;
    const setA = (k, ax, ay, dx, dy, vis = true) => { const a = AR[k], ok = vis && Math.hypot(dx, dy) > 0.02; a.g.visible = ok; a.lbl.show(ok); if (ok) { a.set(ax, ay, zz, ax + dx, ay + dy, zz); a.lbl.pos.splice(0, 3, ax + dx * 1.08, ay + dy * 1.08 + 0.1, zz); } };
    setA("W", cx, cy, 0, -r.W * sc); setA("U", mx, my - 0.25, n[0] * r.U * sc, n[1] * r.U * sc); setA("V", S.K[0] + 0.25, S.B[1] + zw / 3, -r.V * sc * 2, 0);
    setA("T", fp[0] - fdir[0] / fl * T0 * sc, fp[1] - fdir[1] / fl * T0 * sc, fdir[0] / fl * T0 * sc, fdir[1] / fl * T0 * sc, T0 > 0);
    setA("N", mx + 0.3 * ud[0], my + 0.3 * ud[1], n[0] * Math.max(0, r.N) * sc, n[1] * Math.max(0, r.N) * sc); setA("S", mx - 0.4 * ud[0] - 0.08 * n[0], my - 0.4 * ud[1] - 0.08 * n[1], ud[0] * r.Rs * sc, ud[1] * r.Rs * sc);
  }
  function drawBoard() {
    const w = isW() ? wedge(+X.p.phi) : null, r = isW() ? null : fsP(base()), FS = isW() ? w.FS : r.FS;
    bd.scr.set((c, W, H) => {
      txt(c, isW() ? "Шаантган гулсалт (Хук–Брэй)" : "Хавтгай гулсалт — хязгаарын тэнцвэр", 22, 30, { f: F(30, 800) });
      const col = FS < 1 ? "#dc2626" : FS < +X.p.Ft ? "#d97706" : "#16a34a";
      rr(c, W - 290, 8, 270, 92, 14); c.fillStyle = col; c.fill(); txt(c, `FS = ${FS > 50 ? "∞" : FS.toFixed(3)}`, W - 155, 54, { f: F(44, 800), c: "#fff", a: "center" });
      let y = 90; const L = (s, cc) => txt(c, s, 24, (y += 50), { f: F(29, 700), c: cc || "#0f172a" });
      if (isW()) { L(`A: ${String(X.p.aA).padStart(3, "0")}/${X.p.dA}°   B: ${String(X.p.aB).padStart(3, "0")}/${X.p.dB}°   нүүр: 180/${X.p.pf}°`); L(`Огтлолцол i: ${String(Math.round(w.ti)).padStart(3, "0")}/${w.pi.toFixed(1)}°   ψfi = ${w.pfi.toFixed(1)}°`); L(`ξ = ${w.xi.toFixed(1)}°   β = ${w.beta.toFixed(1)}°   K = sin β / sin(ξ/2) = ${w.Kb.toFixed(3)}`); L(`FS = K·tan φ / tan ψi = ${w.K.toFixed(3)}·tan ${X.p.phi}° / tan ${w.pi.toFixed(1)}°`); L(w.single ? `⚠ Шаантаг зөвхөн ${w.single} хавтгай дээр гулсана` : w.day ? "Кинематик: огтлолцол нүүрэнд гарна ✓" : "Кинематик: огтлолцол нүүрэнд гарахгүй — тогтвортой", w.day ? "#0f172a" : "#16a34a"); }
      else { L(`A = ${r.A.toFixed(1)} м   W = ${r.W.toFixed(0)} кН/м   z = ${zOf().toFixed(1)} м (z_c ${zc().toFixed(1)})`); L(`U = ${r.U.toFixed(0)}   V = ${r.V.toFixed(0)} кН/м   zw/z = ${zwF(zwA).toFixed(2)}${X.p.drain ? " (ус зайлуулсан)" : ""}`); L(`Эсэргүүцэх c·A + N·tan φ = ${r.Rs.toFixed(0)} кН/м`); L(`Түлхэх W(sin ψp + α cos ψp) + V cos ψp − T sin θ = ${r.Dr.toFixed(0)}`); L(`α = ${alA.toFixed(2)}   T = ${X.p.T} кН/м @ θ = ${X.p.th}°`); }
      if (mc && mc.n > 20) { const hx = 26, hw = W - 52, hy = H - 150, hh = 120, bins = mc.bins, mxb = Math.max(...bins, 1), bw = hw / bins.length; bins.forEach((v, i) => { c.fillStyle = 0.4 + i * 0.1 < 1 - 1e-9 ? "#ef4444" : "#60a5fa"; c.fillRect(hx + i * bw + 1, hy + hh - v / mxb * hh, bw - 2, v / mxb * hh); }); txt(c, `Монте-Карло n = ${mc.n}: μ = ${mc.mu.toFixed(2)}, σ = ${mc.sd.toFixed(2)}, PoF = ${(mc.pof * 100).toFixed(1)} %`, hx, hy - 14, { f: F(22, 800) }); }
    });
  }
  function chart() {
    const v = X.p.gv;
    if (v === "mc") { X.chartCfg({ x: "FS (бүлэг)", y: "Давтамж", type: "line", xr: undefined, yr: undefined, series: [], lines: [] }); if (mc) X.bars(mc.bins.map((b, i) => [(0.4 + i * 0.1).toFixed(1), b, 0.4 + i * 0.1 < 1 - 1e-9 ? "#ef4444" : "#60a5fa"])); else X.bars([]); return; }
    X.bars(null);
    if (v === "sens") {
      const K = [["c", 0, 200, "#2563eb", "c"], ["phi", 15, 45, "#16a34a", "φ"], ["zw", 0, 1, "#0ea5e9", "zw/z"], ["a", 0, 0.3, "#dc2626", "α"], ["T", 0, 3000, "#7c3aed", "T"]];
      X.chartCfg({ x: "Параметр: гулсуурын мужийн хамгийн бага → их, %", y: "FS", type: "line", xr: [0, 100], yr: undefined, series: K.map((k) => ({ n: k[4], c: k[3] })), lines: [{ y: 1, n: "FS = 1", c: "#dc2626" }, { y: +X.p.Ft, n: "зураг төсөл", c: "#16a34a" }] });
      K.forEach((k, si) => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, val = lerp(k[1], k[2], u), o = k[0] === "zw" ? { zw: zwF(val) * zOf() } : { [k[0]]: val }; pts.push([u * 100, +Math.min(5, isW() ? (k[0] === "phi" ? wedge(val).FS : wedge(+X.p.phi).FS) : fsP(base(o)).FS).toFixed(3)]); } X.plotSet(si, pts); });
      return;
    }
    if (isW()) { X.chartCfg({ x: "Үрэлтийн өнцөг φ, °", y: "FS", type: "line", xr: [15, 45], yr: undefined, series: [{ n: "Шаантаг FS = K·tan φ/tan ψi", c: "#f59e0b" }, { n: "Хавтгай (зөвхөн A): tan φ/tan δA", c: "#64748b" }], lines: [{ y: 1, n: "FS = 1", c: "#dc2626" }, { x: +X.p.phi, n: "φ", c: "#0f172a" }] });
      const a = [], b = []; for (let f = 15; f <= 45; f += 1) { a.push([f, +wedge(f).FS.toFixed(3)]); b.push([f, +(tand(f) / tand(+X.p.dA)).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    const Tb = +X.p.T > 0 ? +X.p.T : treq(base({ zw: 0.5 * zOf() }), +X.p.Ft, +X.p.th);
    X.chartCfg({ x: "Ан цав дахь усны түвшин zw/z", y: "FS", type: "line", xr: [0, 1], yr: undefined, series: [{ n: "Анкергүй (T = 0)", c: "#2563eb" }, { n: `Анкертай T = ${Tb.toFixed(0)} кН/м`, c: "#7c3aed" }, { n: `Анкергүй, α = 0.1`, c: "#dc2626" }, { n: "Одоогийн", c: "#0f172a" }], lines: [{ y: 1, n: "FS = 1", c: "#dc2626" }, { y: +X.p.Ft, n: `зураг төсөл ${X.p.Ft}`, c: "#16a34a" }] });
    const s0 = [], s1 = [], s2 = []; for (let i = 0; i <= 20; i++) { const r = i / 20, zw = r * zOf(); s0.push([r, +fsP(base({ zw, T: 0 })).FS.toFixed(3)]); s1.push([r, +fsP(base({ zw, T: Tb })).FS.toFixed(3)]); s2.push([r, +fsP(base({ zw, T: 0, a: 0.1 })).FS.toFixed(3)]); }
    X.plotSet(0, s0); X.plotSet(1, s1); X.plotSet(2, s2); X.plotSet(3, [[+zwF(zwA).toFixed(3), +fsP(base()).FS.toFixed(3)]]);
  }
  function refresh() { rebuild(); place(); drawBoard(); chart(); }
  function startMC() {
    const N = +X.p.nmc, R = rng(hs("mc", X.p.c, X.p.phi, X.p.cv, X.p.sdp, X.p.H, X.p.pp, X.p.typ, nRec)), cv = +X.p.cv / 100, sl = Math.sqrt(Math.log(1 + cv * cv)), mu = +X.p.c > 0 ? Math.log(+X.p.c) - sl * sl / 2 : null;
    mc = { N, n: 0, R, sl, mu, sum: 0, sum2: 0, fail: 0, bins: new Array(21).fill(0), pof: 0, mu_: 0, sd: 0, mu: 0 }; X.setParam("gv", "mc");
  }
  function mcStep(k) {
    const zr0 = zwF(+X.p.zw);
    for (let j = 0; j < k && mc.n < mc.N; j++) {
      const R = mc.R, c = mc.mu == null ? 0 : Math.exp(mc.mu + mc.sl * R.g()), phi = clamp(+X.p.phi + R.g() * +X.p.sdp, 5, 60), zr = Math.min(1, R() * 2 * zr0);
      const FS = isW() ? wedge(phi).FS : fsP(base({ c, phi, zw: zr * zOf() })).FS;
      mc.n++; mc.sum += FS; mc.sum2 += FS * FS; if (FS < 1) mc.fail++; mc.bins[clamp(Math.floor((FS - 0.35) / 0.1), 0, 20)]++;
    }
    mc.mu = mc.sum / mc.n; mc.sd = Math.sqrt(Math.max(0, mc.sum2 / mc.n - mc.mu * mc.mu)); mc.pof = mc.fail / mc.n;
  }
  function record() {
    const r = isW() ? null : fsP(base()), FS = curFS(); nRec++;
    X.row([`№${nRec} ${isW() ? "шаантаг" : "хавтгай"}${X.p.drain ? ", ус зайл." : ""}`, isW() ? "—" : zwF(zwA).toFixed(2), alA.toFixed(2), isW() ? "—" : X.p.T, r ? r.W.toFixed(0) : "—", r ? r.U.toFixed(0) : "—", r ? r.V.toFixed(0) : "—", FS.toFixed(3), mc && mc.n >= mc.N ? (mc.pof * 100).toFixed(1) : "—"]);
    X.step(5);
  }
  function maybeSlide() { if (curFS() < 1 && !slide) { slide = { v: 0, s: 0 }; X.note(`FS = ${curFS().toFixed(2)} < 1 — блок гулсаж байна!`, true); } }
  const I = {
    title: "Налуугийн тогтвортой байдлын загварчлал: хавтгай гулсалт (суналтын ан цав, усны даралт, сейсм, анкер), шаантган гулсалт, магадлалын шинжилгээ",
    goal: "Хадан налуугийн <b>хавтгай гулсалтын аюулгүйн коэффициент</b>-ийг суналтын ан цав, усны даралт, газар хөдлөлтийн коэффициент, анкерын хүчийг тооцон хязгаарын тэнцвэрийн аргаар (Хук–Брэй) тодорхойлох; ус зайлуулалт, анкержуулалт, налуу намсгахын үр нөлөөг харьцуулах; шаантган гулсалтын FS-ийг шаантгийн фактороор бодох; c, φ, усны түвшний тархалтаар <b>Монте-Карло</b> хийж нуралтын магадлал (PoF)-ыг үнэлэх.",
    kit: ["Налуугийн физик загвар (гулсах блок, хазайлгах тавцан, усны даралтын хоолой)", "Ан цавын зүсэлтийн туршилтын үр дүн (c, φ; Бартоны JRC, JCS)", "Пьезометрийн өгөгдөл", "Тооцооны программ (RocPlane/Swedge төрлийн)"],
    theory: "<p><b>Геометр</b> (1 м өргөнд, дээд гадаргад суналтын ан цав): A = (H − z)/sin ψ<sub>p</sub>; W = ½·γ·H²·[(1 − (z/H)²)·cot ψ<sub>p</sub> − cot ψ<sub>f</sub>]; эгзэгтэй ан цавын гүн z<sub>c</sub> = H·(1 − √(cot ψ<sub>f</sub>·tan ψ<sub>p</sub>)).</p>" +
      "<p><b>Ус:</b> U = ½·γ<sub>w</sub>·z<sub>w</sub>·A (хөвөх), V = ½·γ<sub>w</sub>·z<sub>w</sub>² (ан цав дахь түлхэлт).</p>" +
      "<p><b>FS</b> = [c·A + (W·(cos ψ<sub>p</sub> − α·sin ψ<sub>p</sub>) − U − V·sin ψ<sub>p</sub> + T·cos θ)·tan φ] / [W·(sin ψ<sub>p</sub> + α·cos ψ<sub>p</sub>) + V·cos ψ<sub>p</sub> − T·sin θ]; α — сейсмийн коэффициент, T — 1 м дахь анкерын хүч, θ — анкер ба гулсах хавтгайн нормалын хоорондох өнцөг. Шаардлагатай T = (F·D₀ − R₀)/(F·sin θ + cos θ·tan φ) хамгийн бага байх нь tan θ<sub>opt</sub> = F/tan φ (F = 1 үед анкер хавтгайтай φ өнцөг үүсгэнэ).</p>" +
      "<p>Хуурай, c = 0: FS = tan φ/tan ψ<sub>p</sub>. Бартон–Бандис: τ = σ<sub>n</sub>·tan(φ<sub>r</sub> + JRC·lg(JCS/σ<sub>n</sub>)).</p>" +
      "<p><b>Шаантаг</b> (зөвхөн үрэлт, Хук–Брэй): FS = (sin β/sin(ξ/2))·tan φ/tan ψ<sub>i</sub> = K·tan φ/tan ψ<sub>i</sub>; ξ — хоёр хавтгайн хоорондох өнцөг (i-д перпендикуляр огтлолд), β — шаантгийн биссектрисын хазайлт; K &gt; 1 — шаантгийн фактор.</p>" +
      "<p><b>Магадлал:</b> c ~ логнормаль, φ ~ хэвийн, z<sub>w</sub> ~ жигд (тайрсан); PoF = N(FS &lt; 1)/N; найдвартай байдлын индекс β<sub>R</sub> = (μ<sub>FS</sub> − 1)/σ<sub>FS</sub>. Хүлээн авах шалгуур (жишээ): мөр FS ≥ 1.1 (PoF ≤ 25–50 %), шат хоорондын ≥ 1.2–1.3 (≤ 10–20 %), ерөнхий ≥ 1.3–1.5 (≤ 5 %).</p>",
    safety: "Тооцоо, загварын ажил; бодит налууд ус зайлуулах цооног, анкерын ажил хийхдээ нүүрний доор хүн, техник байлгахгүй, чулуу унах бүсийг хаших.",
    steps: ["Налуугийн өндөр, өнцөг, гулсах хавтгайн өнцөг, чулуулгийн нягтыг оруулна", "Суналтын ан цавын гүн, усны түвшинг тогтооно", "Хуурай ба устай нөхцөлийн FS-ийг тооцоолно", "Сейсмийн коэффициент, анкерын хүчийг нэмж харьцуулна", "Шаантган гулсалтын FS-ийг бодно", "Монте-Карлогоор PoF-ийг үнэлж арга хэмжээг сонгоно"],
    params: [
      { k: "typ", n: "Гулсалтын төрөл", opts: [["planar", "Хавтгай гулсалт"], ["wedge", "Шаантган гулсалт"]], v: "planar" },
      { k: "H", n: "Налуугийн өндөр H", u: "м", min: 10, max: 300, step: 5, v: 30 },
      { k: "pf", n: "Нүүрний өнцөг ψf", u: "°", min: 40, max: 90, step: 1, v: 70 },
      { k: "pp", n: "Гулсах хавтгай ψp", u: "°", min: 20, max: 60, step: 1, v: 35 },
      { k: "c", n: "Наалдац c", u: "кПа", min: 0, max: 200, step: 5, v: 25 },
      { k: "phi", n: "Үрэлтийн өнцөг φ", u: "°", min: 15, max: 45, step: 1, v: 32 },
      { k: "gam", n: "Эзлэхүүн жин γ", u: "кН/м³", min: 22, max: 30, step: 0.5, v: 26 },
      { k: "zr", n: "Суналтын ан цав z/z_c (авто: 1)", u: "", min: 0, max: 1.5, step: 0.05, v: 1 },
      { k: "zw", n: "Ан цав дахь ус zw/z", u: "", min: 0, max: 1, step: 0.05, v: 0.5 },
      { k: "drain", n: "Хэвтээ ус зайлуулах цооног", bool: true, v: false },
      { k: "alpha", n: "Сейсмийн коэфф. α", u: "", min: 0, max: 0.3, step: 0.01, v: 0 },
      { k: "T", n: "Анкерын хүч T", u: "кН/м", min: 0, max: 3000, step: 50, v: 0 },
      { k: "th", n: "Анкерын өнцөг θ (хавтгайн нормалаас)", u: "°", min: 0, max: 90, step: 1, v: 30 },
      { k: "Ft", n: "Зураг төслийн FS", u: "", min: 1.0, max: 2.0, step: 0.05, v: 1.3 },
      { k: "dA", n: "Шаантаг: A уналт", u: "°", min: 20, max: 85, step: 1, v: 50 },
      { k: "aA", n: "Шаантаг: A уналтын азимут", u: "°", min: 0, max: 360, step: 5, v: 130 },
      { k: "dB", n: "Шаантаг: B уналт", u: "°", min: 20, max: 85, step: 1, v: 55 },
      { k: "aB", n: "Шаантаг: B уналтын азимут", u: "°", min: 0, max: 360, step: 5, v: 235 },
      { k: "cv", n: "c-ийн вариацын коэфф. CV", u: "%", min: 10, max: 60, step: 5, v: 40 },
      { k: "sdp", n: "φ-ийн стандарт хазайлт", u: "°", min: 1, max: 6, step: 0.5, v: 3 },
      { k: "nmc", n: "Симуляцийн тоо", u: "", min: 500, max: 10000, step: 500, v: 2000 },
      { k: "gv", n: "График", opts: [["zw", "FS – усны түвшин (шаантаг: FS – φ)"], ["mc", "Монте-Карло гистограмм"], ["sens", "Мэдрэмжийн шугамууд"]], v: "zw" },
    ],
    actions: [{ k: "calc", n: "Тооцоолох", pri: true, icon: "play" }, { k: "rain", n: "Бороо: ан цавыг дүүргэх", icon: "drop" }, { k: "drain", n: "Ус зайлуулах", icon: "drop" }, { k: "bolt", n: "Анкер суулгах (FS зураг төсөлд)", icon: "check" },
      { k: "shake", n: "Газар хөдлөлт (псевдо-статик)", icon: "timer" }, { k: "mc", n: "Монте-Карло", icon: "shuffle" }, { k: "sens", n: "Мэдрэмжийн шинжилгээ", icon: "board" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Ан цав дахь усны түвшин zw/z", y: "FS", type: "line", series: [{ n: "Анкергүй (T = 0)", c: "#2563eb" }] },
    cols: ["Хувилбар", "zw/z", "α", "T, кН/м", "W, кН/м", "U", "V", "FS", "PoF, %"],
    view: { pos: [-0.6, 6.0, 13.4], target: [-0.6, 1.8, -0.4] },
    reset() { zwA = +X.p.zw; alA = +X.p.alpha; ev = null; slide = null; shake = 0; mc = null; sens = null; bAnim = 1; geoKey = ""; cloud.visible = false; mg.position.x = 0; refresh(); X.result(null); },
    onParam(k) {
      if (k === "zw") zwA = +X.p.zw; if (k === "alpha") alA = +X.p.alpha;
      if (k === "gv") { chart(); return; }
      if (["cv", "sdp", "nmc"].includes(k)) return;
      if (k === "typ") { geoKey = ""; mc = null; } if (slide) { geoKey = ""; slide = null; blk.position.set(0, 0, 0); wedgeM.position.set(0, 0, 0); }
      if (k === "T" && +X.p.T > 0) bAnim = 1; refresh(); X.step(k === "zw" || k === "zr" ? 1 : k === "alpha" || k === "T" ? 3 : k.length === 2 && /^[da][AB]$/.test(k) ? 4 : 0);
    },
    onAction(k) {
      if (ev && ev.k !== "mc") { X.note("Үйл явц дуусахыг хүлээнэ үү", true); return; }
      if (k === "calc") { refresh(); X.step(2); const FS = curFS(); X.note(`FS = ${FS.toFixed(3)}`); maybeSlide();
        if (!isW()) { const r = fsP(base()), o0 = fsP(base({ zw: 0, T: 0, a: 0 })); X.result(`<b>Хавтгай гулсалт:</b> W = ${r.W.toFixed(0)} кН/м, A = ${r.A.toFixed(1)} м, U = ${r.U.toFixed(0)}, V = ${r.V.toFixed(0)} кН/м → <b>FS = ${r.FS.toFixed(3)}</b> (хуурай, анкергүй ${o0.FS.toFixed(3)}). Зураг төслийн FS ${X.p.Ft}-д шаардлагатай анкер: T = ${treq(base(), +X.p.Ft, +X.p.th).toFixed(0)} кН/м (θ = ${X.p.th}°), оновчтой θ = ${(Math.atan(+X.p.Ft / tand(+X.p.phi)) * R2D).toFixed(0)}°-т ${treq(base(), +X.p.Ft, Math.atan(+X.p.Ft / tand(+X.p.phi)) * R2D).toFixed(0)} кН/м.`); }
        else { const w = wedge(+X.p.phi); X.result(`<b>Шаантаг:</b> огтлолцол ${String(Math.round(w.ti)).padStart(3, "0")}/${w.pi.toFixed(1)}°, ξ = ${w.xi.toFixed(1)}°, β = ${w.beta.toFixed(1)}°, шаантгийн фактор K = ${w.K.toFixed(3)} → <b>FS = ${w.FS.toFixed(3)}</b> (хавтгай гулсалтаар бол ${(tand(+X.p.phi) / tand(w.pi)).toFixed(3)}). ${w.day ? "" : "Огтлолцол нүүрэнд гарахгүй — кинематикаар тогтвортой."}`); X.step(4); } }
      else if (k === "rain") { if (isW()) { X.note("Шаантгийн загвар хуурай (зөвхөн үрэлт)", true); return; } ev = { k, t: 0, from: zwA, to: 1 }; cloud.visible = true; X.step(1); }
      else if (k === "drain") { if (isW()) return; X.setParam("drain", true); ev = { k, t: 0, from: zwA, to: zwA }; X.note("Хэвтээ ус зайлуулах цооног өрөмдөв — ан цав дахь ус ≈ 15 %"); geoKey = ""; slide = null; blk.position.set(0, 0, 0); }
      else if (k === "bolt") { if (isW()) { X.note("Шаантганд анкерын тооцоог энэ загварт оруулаагүй", true); return; } const th = Math.round(Math.atan(+X.p.Ft / tand(+X.p.phi)) * R2D), Tq = Math.ceil(treq(base(), +X.p.Ft, th) / 50) * 50;
        X.setParam("th", th); X.setParam("T", Math.min(3000, Tq)); bAnim = 0; ev = { k, t: 0 }; slide = null; geoKey = ""; rebuild(); X.step(3); X.note(`Анкер: T = ${Math.min(3000, Tq)} кН/м, θ = ${th}° (оновчтой)${Tq > 3000 ? " — 3000 кН/м хүрэлцэхгүй!" : ""}`); }
      else if (k === "shake") { if (alA <= 0) { X.setParam("alpha", 0.1); } alA = +X.p.alpha; ev = { k, t: 0 }; X.step(3); }
      else if (k === "mc") { startMC(); ev = { k: "mc", t: 0 }; X.step(5); }
      else if (k === "sens") { X.setParam("gv", "sens"); chart(); X.note("Мэдрэмж: налуу нь хамгийн их байгаа параметр FS-д хамгийн их нөлөөтэй"); }
      else if (k === "rec") record();
    },
    tick(dt, t) {
      if (ev) {
        ev.t += dt;
        if (ev.k === "rain") { zwA = lerp(ev.from, ev.to, ease(ev.t / 3)); drops.forEach((d) => { d.y -= dt * 6; if (d.y < -5.2) d.y = 0; d.m.position.set(d.x, d.y, d.z); }); if (ev.t >= 3) { ev = null; cloud.visible = false; X.setParam("zw", 1); zwA = 1; maybeSlide(); X.note(`Ан цав усаар дүүрэв: FS = ${curFS().toFixed(3)}`); } }
        else if (ev.k === "drain") { if (ev.t >= 1.5) { ev = null; refresh(); X.note(`Ус зайлуулсны дараа FS = ${curFS().toFixed(3)}`); } }
        else if (ev.k === "bolt") { bAnim = ease(ev.t / 2); if (ev.t >= 2) { ev = null; bAnim = 1; X.note(`Анкертай FS = ${curFS().toFixed(3)}`); } }
        else if (ev.k === "shake") { shake = ev.t < 2.5 ? Math.sin(ev.t * 40) * 0.06 * alA / 0.1 * (1 - ev.t / 2.5) : 0; mg.position.x = shake; if (ev.t >= 2.5) { ev = null; mg.position.x = 0; maybeSlide(); X.note(`α = ${alA.toFixed(2)}: FS = ${curFS().toFixed(3)}`); } }
        else if (ev.k === "mc") { mcStep(Math.ceil(mc.N * dt / 1.5)); if (gB(dt)) { chart(); drawBoard(); } if (mc.n >= mc.N) { ev = null; chart(); drawBoard(); const b = (mc.mu - 1) / Math.max(1e-6, mc.sd); X.note(`PoF = ${(mc.pof * 100).toFixed(1)} %, μ = ${mc.mu.toFixed(2)}, σ = ${mc.sd.toFixed(2)}, β = ${b.toFixed(2)}`); } }
        if (ev && ev.k !== "mc" && gB(dt)) { place(); drawBoard(); chart(); }
        if (!ev) { place(); drawBoard(); chart(); }
      }
      if (slide) { const FS = curFS(), ps = isW() ? (geoW ? geoW.w.pi : 30) : +X.p.pp; slide.v += dt * GW * sind(ps) * Math.max(0.15, 1 - FS) * 0.6; slide.s = Math.min(isW() ? 1.6 : 2.2, slide.s + slide.v * dt);
        if (isW() && geoW) { const i = geoW.w.i; wedgeM.position.set(i[0] * slide.s, i[2] * slide.s, -i[1] * slide.s); } else blk.position.set(-cosd(ps) * slide.s, -sind(ps) * slide.s, 0); place(); }
      // хазайлгах тавцан
      const tgt = +X.p.pp; th0.rotation.z = lerp(th0.rotation.z, tgt * D2R, 0.08); const slides = tand(+X.p.phi) / tand(tgt) < 1; tiltS = slides ? Math.min(1, tiltS + dt * 0.8) : Math.max(0, tiltS - dt * 2);
      tbk.position.set(1.25 - tiltS * tiltS * 1.0, 0.025, 0);
      setL(ttl, `tan φ/tan ψp = ${(tand(+X.p.phi) / tand(tgt)).toFixed(2)}${slides ? " → гулсана" : ""}`);
      const FS = curFS(); setL(lblFS, `FS = ${FS > 50 ? "∞" : FS.toFixed(3)}${isW() ? " (шаантаг)" : ` · zw/z ${zwF(zwA).toFixed(2)}${alA > 0 ? ` · α ${alA.toFixed(2)}` : ""}${+X.p.T > 0 ? ` · T ${X.p.T}` : ""}`}`);
    },
    read() {
      if (isW()) { const w = wedge(+X.p.phi); return [["Огтлолцол i (trend/plunge)", `${String(Math.round(w.ti)).padStart(3, "0")}/${w.pi.toFixed(1)}`, "°"], ["ψfi (нүүрний харагдах уналт)", w.pfi.toFixed(1), "°"], ["ξ / β", `${w.xi.toFixed(1)} / ${w.beta.toFixed(1)}`, "°"], ["Шаантгийн фактор K", `${w.K.toFixed(3)} (sinβ/sin(ξ/2) = ${w.Kb.toFixed(3)})`], ["N_A / N_B (W = 1)", `${w.NA.toFixed(3)} / ${w.NB.toFixed(3)}`], ["FS", w.FS.toFixed(3)], ["Кинематик", w.single ? `нэг хавтгай (${w.single})` : w.day ? "нүүрэнд гарна" : "гарахгүй"],
        ["μFS / σFS", mc ? `${mc.mu.toFixed(3)} / ${mc.sd.toFixed(3)}` : "—"], ["PoF", mc ? (mc.pof * 100).toFixed(1) : "—", mc ? "%" : ""], ["β (найдвартай байдал)", mc ? ((mc.mu - 1) / Math.max(1e-6, mc.sd)).toFixed(2) : "—"]]; }
      const r = fsP(base()), thO = Math.atan(+X.p.Ft / tand(+X.p.phi)) * R2D;
      return [["A (хавтгайн урт)", r.A.toFixed(2), "м"], ["W", r.W.toFixed(0), "кН/м"], ["U / V", `${r.U.toFixed(0)} / ${r.V.toFixed(0)}`, "кН/м"], ["Түлхэх / эсэргүүцэх хүч", `${r.Dr.toFixed(0)} / ${r.Rs.toFixed(0)}`, "кН/м"], ["FS", r.FS.toFixed(3)], ["z / z_c", `${zOf().toFixed(1)} / ${zc().toFixed(1)}`, "м"],
        [`T шаардлагатай (FS ${X.p.Ft}, θ ${X.p.th}°)`, treq(base(), +X.p.Ft, +X.p.th).toFixed(0), "кН/м"], ["Оновчтой θ / T", `${thO.toFixed(0)}° / ${treq(base(), +X.p.Ft, thO).toFixed(0)}`, "кН/м"], ["Хуурай c = 0: tan φ/tan ψp", (tand(+X.p.phi) / tand(+X.p.pp)).toFixed(3)],
        ["μFS / σFS", mc ? `${mc.mu.toFixed(3)} / ${mc.sd.toFixed(3)}` : "—"], ["PoF", mc ? (mc.pof * 100).toFixed(1) : "—", mc ? "%" : ""], ["β (найдвартай байдал)", mc ? ((mc.mu - 1) / Math.max(1e-6, mc.sd)).toFixed(2) : "—"]];
    },
    busy: () => !!ev || !!(slide && slide.s < 2),
    snap: () => ({ zwA, alA, nRec, mc: mc && mc.n >= mc.N ? { N: mc.N, n: mc.n, mu: mc.mu, sd: mc.sd, pof: mc.pof, bins: mc.bins } : null }),
    load(s) { if (!s) return; zwA = +s.zwA || 0; alA = +s.alA || 0; nRec = +s.nRec || 0; if (s.mc) mc = Object.assign({ sum: 0, sum2: 0, fail: 0 }, s.mc); geoKey = ""; refresh(); },
    dispose() {},
  };
  shadow(pg); shadow(wg); shadow(tt);
  return I;
};

/* ======================= kine — стереограф проекц, кинематик шинжилгээ ======================= */
// Чиглэл: ENU (E, N, U) вектор; үзэгдэлд x = E, y = U, z = −N. Туйл, шугам — доод хагас бөмбөрцөг.
const KSC = ["#2563eb", "#059669", "#ca8a04", "#db2777"], KHZ = { pl: "#dc2626", we: "#f97316", tp: "#7c3aed" };
const KDATA = {
  pitW: { n: "Ил уурхайн баруун хажуу (3 систем)", sets: [[135, 48, 38, 0.42], [215, 66, 30, 0.28], [58, 62, 30, 0.25]], rnd: 0.05 },
  bed: { n: "Давхраат чулуулаг (налуу руу уналттай)", sets: [[140, 34, 60, 0.55], [48, 82, 25, 0.24], [236, 76, 25, 0.16]], rnd: 0.05 },
  topl: { n: "Эгц багананцар ан цав (хөмрөх)", sets: [[318, 76, 45, 0.5], [138, 20, 30, 0.2], [42, 86, 25, 0.25]], rnd: 0.05 },
  rand: { n: "Санамсаргүй (системгүй)", sets: [], rnd: 1 },
};
const tp2v = (t, p) => [sind(t) * cosd(p), cosd(t) * cosd(p), -sind(p)];
const v2tp = (v) => { let [x, y, z] = v; if (z > 0) { x = -x; y = -y; z = -z; } const l = Math.hypot(x, y, z) || 1; return [wrap360(Math.atan2(x, y) * R2D), Math.asin(clamp(-z / l, -1, 1)) * R2D]; };
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vnorm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const upN = (dd, dip) => [sind(dip) * sind(dd), sind(dip) * cosd(dd), cosd(dip)]; // хавтгайн дээш чиглэсэн нормаль
// Фишерийн тархалт: дундаж m-ийн эргэн тойронд K-тай санамсаргүй нэгж вектор
function fisherV(R, m, K) {
  const u = R(), ct = K > 0 ? 1 + Math.log(u + (1 - u) * Math.exp(-2 * K)) / K : 2 * u - 1, st = Math.sqrt(Math.max(0, 1 - ct * ct)), ph = TAU * R();
  const a = Math.abs(m[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e1 = vnorm(vcross(m, a)), e2 = vcross(m, e1);
  return vnorm([0, 1, 2].map((i) => m[i] * ct + st * (Math.cos(ph) * e1[i] + Math.sin(ph) * e2[i])));
}
RK.kine = (X) => {
  const TX = -4.2, TZ = -0.6, HB = 1.4, TOE = 1.6, BW = 3.0, TTY = 0.14;
  const eqa = () => X.p.proj !== "eqg";
  const rD = (d, R) => eqa() ? R * Math.SQRT2 * sind(d / 2) : R * tand(clamp(d, 0, 179.9) / 2); // төвөөс d° өнцгийн зай
  const PJ = (t, p, R) => { const r = rD(90 - p, R); return [r * sind(t), -r * cosd(t)]; };
  /* ---------- 3D: эргэдэг тавцан, мөрийн загвар ---------- */
  const tt = X.cyl(2.5, 2.6, TTY, "#475569", { m: 0.5, r: 0.4, seg: 48 }); X.add(tt, TX, 0, TZ);
  { const [cv, c] = canvas(512, 512); c.fillStyle = "#334155"; c.fillRect(0, 0, 512, 512); c.translate(256, 256); c.strokeStyle = "#cbd5e1"; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 246, 0, TAU); c.stroke();
    for (let a = 0; a < 360; a += 10) { const l = a % 90 === 0 ? 34 : a % 30 === 0 ? 20 : 10; c.lineWidth = a % 30 ? 2 : 3; c.beginPath(); c.moveTo(Math.sin(a * D2R) * 246, -Math.cos(a * D2R) * 246); c.lineTo(Math.sin(a * D2R) * (246 - l), -Math.cos(a * D2R) * (246 - l)); c.stroke(); }
    [["N", 0], ["E", 90], ["S", 180], ["W", 270]].forEach(([s, a]) => txt(c, s, Math.sin(a * D2R) * 196, -Math.cos(a * D2R) * 196, { f: F(40, 800), c: s === "N" ? "#f87171" : "#e2e8f0", a: "center" }));
    const rose = new T.Mesh(new T.CircleGeometry(2.48, 48), basic(X, { map: ctex(cv) })); rose.rotation.x = -Math.PI / 2; X.add(rose, TX, TTY + 0.003, TZ); }
  X.tag(tt, "Эргэдэг тавцан — мөрийн нүүрний чиглэлийг (уналтын азимут αf) өөрчилнө; ан цавууд газарт тогтмол");
  const bg = new T.Group(); X.add(bg, TX, TTY, TZ);
  const rockT = ctex(rockCanvas("porphyry", 77, 512, 512)); rockT.wrapS = rockT.wrapT = T.RepeatWrapping; rockT.repeat.set(0.45, 0.45);
  const benchM = new T.MeshStandardMaterial({ map: rockT, roughness: 0.92 }), bench = new T.Mesh(new T.BufferGeometry(), benchM); bg.add(bench);
  X.tag(bench, "Мөрийн загвар (масштаб ≈ 1 : 100) — нүүр нь αf/ψf чиглэлтэй");
  const [fcv, fc] = canvas(512, 512), ftex = ctex(fcv), faceQ = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: ftex, roughness: 0.9 })); bg.add(faceQ);
  const faceBase = rockCanvas("porphyry", 78, 512, 512);
  const blocks = []; for (let i = 0; i < 5; i++) { const piv = new T.Group(); bg.add(piv); const b = X.box(0.34, 0.3, 0.42, own(X, "#8b8478", { r: 0.9, flat: true })); b.position.x = -0.17; piv.add(b); blocks.push({ piv, b, m: b.material, kind: null }); }
  const lblF = X.label("", [TX, HB + 1.1, TZ]);
  let crestU = 0;
  function buildBench() {
    const pf = +X.p.pf, cu = TOE - HB / Math.tan(pf * D2R), back = Math.min(-1.8, cu - 0.4); crestU = cu;
    const sh = new T.Shape(); sh.moveTo(back, 0); sh.lineTo(TOE, 0); sh.lineTo(cu, HB); sh.lineTo(back, HB); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: BW, bevelEnabled: false }); g.translate(0, 0, -BW / 2); swapGeo(bench, g);
    const L = HB / sind(pf); swapGeo(faceQ, new T.PlaneGeometry(BW, L));
    faceQ.position.set((TOE + cu) / 2 + sind(pf) * 0.006, HB / 2 + cosd(pf) * 0.006, 0);
    const Xb = new T.Vector3(0, 0, -1), Yb = new T.Vector3(-cosd(pf), sind(pf), 0), Zb = new T.Vector3().crossVectors(Xb, Yb);
    faceQ.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(Xb, Yb, Zb));
    blocks.forEach((k, i) => { k.piv.position.set(cu - 0.04, HB, -1.05 + i * 0.52); k.piv.rotation.set(0, 0, 0); k.b.position.set(-0.19, 0, 0); });
    faceDirty = true;
  }
  /* ---------- бөмбөрцгийн жишээ (туйл → тор) ---------- */
  const HX = -0.4, HY = 1.35, HZ = 1.7, HR = 0.85, hs0 = new T.Group(); X.add(hs0, HX, HY, HZ);
  const bowl = new T.Mesh(new T.SphereGeometry(HR, 40, 16, 0, TAU, Math.PI / 2, Math.PI / 2), X.glass()); bowl.renderOrder = 2; hs0.add(bowl);
  const ring = new T.Mesh(new T.TorusGeometry(HR + 0.03, 0.025, 8, 48), X.mat("#94a3b8", { m: 0.8, r: 0.3 })); ring.rotation.x = Math.PI / 2; hs0.add(ring);
  [0, 1, 2].forEach((i) => { const a = i * TAU / 3, l = rod(X, 0.025, "#64748b", { m: 0.7 }); hs0.add(seg(l, Math.cos(a) * (HR + 0.03), 0, Math.sin(a) * (HR + 0.03), Math.cos(a) * 1.05, -HY, Math.sin(a) * 1.05)); });
  const eqD = new T.Mesh(new T.CircleGeometry(HR, 40), basic(X, { c: "#e0f2fe", op: 0.35, side: true })); eqD.rotation.x = -Math.PI / 2; hs0.add(eqD);
  const jDisc = new T.Mesh(new T.CircleGeometry(HR * 0.98, 40), basic(X, { c: "#f59e0b", op: 0.45, side: true })); hs0.add(jDisc);
  const pLine = rod(X, 0.012, "#dc2626"); hs0.add(pLine); const pDot = X.sphere(0.04, "#dc2626"); hs0.add(pDot);
  const prDot = X.sphere(0.035, "#1d4ed8"); hs0.add(prDot); const prLine = rod(X, 0.008, "#1d4ed8"); hs0.add(prLine);
  X.tag(bowl, "Доод хагас бөмбөрцөг: хавтгайн туйл бөмбөрцгийг огтолсон цэгийг экваторын хавтгайд буулгана (Шмидт — тэнцүү талбай, Вульф — тэнцүү өнцөг)");
  /* ---------- хазайлгах тавцан (суурь үрэлт φb) ---------- */
  const tl = new T.Group(); X.add(tl, 1.9, 0, 2.0, -0.3);
  tl.add(X.box(1.5, 0.12, 0.8, "#334155", { m: 0.4 })); const hinge = new T.Group(); hinge.position.set(-0.7, 0.2, 0); tl.add(hinge);
  const tplate = X.box(1.45, 0.05, 0.7, "#94a3b8", { m: 0.6, r: 0.35 }); tplate.position.x = 0.72; hinge.add(tplate);
  const slabL = X.box(0.9, 0.18, 0.5, "#9a9284", { r: 0.95 }); slabL.position.set(0.72, 0.05, 0); hinge.add(slabL);
  const slabU = X.box(0.5, 0.16, 0.42, "#a59c8d", { r: 0.95 }); hinge.add(slabU);
  const jack = rod(X, 0.03, "#d7dce2", { m: 0.9 }); tl.add(jack);
  const prot = X.text("0.0°", { w: 0.5, size: 44, color: "#0f172a", bg: "#f8fafc" }); prot.position.set(0, 0.5, 0.45); tl.add(prot);
  X.tag(tl, "Хазайлгах тавцан: хөрөөдсөн гадаргуутай хоёр хавтан — дээд хавтан гулсах өнцөг = суурь үрэлтийн өнцөг φb");
  /* ---------- геологич, самбар ---------- */
  const man = person(X, { s: 0.55 }); X.add(man.g, -1.45, 0, 0.9, -Math.PI / 2 - 0.5);
  const comp = X.box(0.09, 0.025, 0.12, "#1f2937", { m: 0.4 }); man.hand.add(comp); comp.position.y = -0.04;
  X.tag(man.g, "Геологич Freiberg луужингаар ан цавын уналтын азимут/өнцгийг хэмжинэ");
  const bd = board(X, 6.4, 3.5, { y: 0.9 }); X.add(bd.g, 4.5, 0, -1.9); X.tag(bd.g, "Стереограф самбар: туйл, нягтын контур, нүүрний их тойрог, эгзэгтэй бүс");
  const ov = X.overlay({ title: "Стереограф тор — доод хагас бөмбөрцөг", w: 300, h: 300 });
  /* ---------- өгөгдөл ---------- */
  let data = [], nm = 0, IT = new Float32Array(0), IP = new Float32Array(0), sets = [], asg = null, dens = null, densN = -1, res = null, recA = null;
  let holding = false, holdT = 0, acc = 0, sw = null, sweepD = [], tilt = null, phib = null, anim = null, recs = [], faceDirty = true, netDirty = true, armT = 0;
  const gNet = gate(8), gFace = gate(12);
  function gen() {
    const D = KDATA[X.p.set] || KDATA.pitW, n = +X.p.n, R = rng(hs("kine", X.p.set, n)), wsum = D.sets.reduce((s, q) => s + q[3], 0);
    data = [];
    for (let i = 0; i < n; i++) {
      let v, ts = -1;
      if (R() < D.rnd || !D.sets.length) { const z = -R(), r = Math.sqrt(1 - z * z), a = TAU * R(); v = [r * Math.cos(a), r * Math.sin(a), z]; }
      else { let u = R() * wsum, k = 0; while (k < D.sets.length - 1 && u > D.sets[k][3]) { u -= D.sets[k][3]; k++; } const s = D.sets[k]; v = fisherV(R, tp2v(s[0] + 180, 90 - s[1]), s[2]); ts = k; }
      const [t, p] = v2tp(v), dip = clamp(90 - p + R.g() * 1.2, 0.5, 90), dd = wrap360(t + 180 + R.g() * 2); // луужингийн алдаа ±1–2°
      data.push({ dd, dip, ts, v: tp2v(dd + 180, 90 - dip) });
    }
    const np = n * (n - 1) / 2; IT = new Float32Array(np); IP = new Float32Array(np);
  }
  function addPole() { if (nm >= data.length) return false; const k = nm, vk = data[k].v, b = k * (k - 1) / 2; for (let j = 0; j < k; j++) { const [t, p] = v2tp(vcross(vk, data[j].v)); IT[b + j] = t; IP[b + j] = p; } nm++; netDirty = true; return true; }
  function crit(af, pf, phi, lat) {
    let pl = 0, tp = 0, we = 0; const n = nm, np = n * (n - 1) / 2, tpf = tand(pf);
    for (let i = 0; i < n; i++) { const d = data[i]; if (adiff(d.dd, af) <= lat && d.dip < pf && d.dip > phi) pl++; if (adiff(d.dd, af + 180) <= lat && d.dip > 90 - pf + phi) tp++; }
    for (let k = 0; k < np; k++) { const dt = adiff(IT[k], af); if (dt >= 90) continue; const p = IP[k]; if (p > phi && p < Math.atan(tpf * cosd(dt)) * R2D) we++; }
    return { pl: n ? pl / n * 100 : 0, tp: n ? tp / n * 100 : 0, we: np ? we / np * 100 : 0, npl: pl, ntp: tp, nwe: we, np };
  }
  const isPl = (d, af, pf, phi, lat) => adiff(d.dd, af) <= lat && d.dip < pf && d.dip > phi;
  const isTp = (d, af, pf, phi, lat) => adiff(d.dd, af + 180) <= lat && d.dip > 90 - pf + phi;
  function identify() {
    const n = nm, V = data.slice(0, n).map((d) => d.v), used = new Uint8Array(n), cA = cosd(20); sets = []; asg = new Int8Array(n).fill(-1);
    for (let s = 0; s < 4; s++) {
      let best = -1, bc = 0;
      for (let i = 0; i < n; i++) { if (used[i]) continue; let c = 0; for (let j = 0; j < n; j++) if (!used[j] && Math.abs(vdot(V[i], V[j])) >= cA) c++; if (c > bc) { bc = c; best = i; } }
      if (best < 0 || bc < Math.max(5, 0.08 * n)) break;
      let m = V[best];
      for (let it = 0; it < 3; it++) { const S = [0, 0, 0]; for (let j = 0; j < n; j++) { if (used[j]) continue; const d = vdot(m, V[j]); if (Math.abs(d) >= cA) { const g = d < 0 ? -1 : 1; S[0] += g * V[j][0]; S[1] += g * V[j][1]; S[2] += g * V[j][2]; } } m = vnorm(S); }
      const S = [0, 0, 0]; let N = 0; for (let j = 0; j < n; j++) { if (used[j]) continue; const d = vdot(m, V[j]); if (Math.abs(d) >= cA) { const g = d < 0 ? -1 : 1; S[0] += g * V[j][0]; S[1] += g * V[j][1]; S[2] += g * V[j][2]; N++; used[j] = 1; asg[j] = s; } }
      const Rl = Math.hypot(S[0], S[1], S[2]), K = N > 1 ? (N - 1) / Math.max(1e-6, N - Rl) : 0, [t, p] = v2tp(m);
      sets.push({ v: m, dd: wrap360(t + 180), dip: 90 - p, K, N });
    }
    faceDirty = netDirty = true;
  }
  function density() {
    const G = 64, n = nm, cc = cosd(8.11); dens = new Float32Array(G * G); densN = n; // 1 %-ийн тоолох тойрог (талбай = 1 % бөмбөрцгийн хагас)
    for (let iy = 0; iy < G; iy++) for (let ix = 0; ix < G; ix++) {
      const x = (ix + 0.5) / G * 2 - 1, y = (iy + 0.5) / G * 2 - 1, r = Math.hypot(x, y); if (r > 1) { dens[iy * G + ix] = -1; continue; }
      const d = eqa() ? 2 * Math.asin(clamp(r / Math.SQRT2, 0, 1)) * R2D : 2 * Math.atan(r) * R2D, v = tp2v(Math.atan2(x, -y) * R2D, 90 - d);
      let c = 0; for (let i = 0; i < n; i++) if (Math.abs(vdot(v, data[i].v)) >= cc) c++; dens[iy * G + ix] = n ? c / n * 100 : 0;
    }
  }
  function analyze() {
    const af = +X.p.af, pf = +X.p.pf, phi = +X.p.phi, lat = +X.p.lat; res = crit(af, pf, phi, lat);
    recA = null; if (nm >= 10) for (let p = 90; p >= 30; p--) { const c = crit(af, p, phi, lat); if (c.pl <= 5 && c.we <= 5) { recA = p; break; } }
    res.si = []; for (let a = 0; a < sets.length; a++) for (let b = a + 1; b < sets.length; b++) { const [t, p] = v2tp(vcross(sets[a].v, sets[b].v)), dt = adiff(t, af), ok = dt < 90 && p > phi && p < Math.atan(tand(pf) * cosd(dt)) * R2D; res.si.push({ a, b, t, p, ok }); }
    res.ctrl = null; if (asg) { const sc = sets.map(() => 0); for (let i = 0; i < nm; i++) if (asg[i] >= 0 && (isPl(data[i], af, pf, phi, lat) || isTp(data[i], af, pf, phi, lat))) sc[asg[i]]++; res.si.forEach((q) => { if (q.ok) { sc[q.a] += 3; sc[q.b] += 3; } }); let bi = -1, bv = 0; sc.forEach((v, i) => { if (v > bv) { bv = v; bi = i; } }); res.ctrl = bi; }
    netDirty = faceDirty = true; paintBlocks();
  }
  function paintBlocks() {
    if (!res) return; const kinds = []; if (res.pl > 8) kinds.push("pl"); if (res.we > 8) kinds.push("we"); if (res.tp > 8) kinds.push("tp");
    blocks.forEach((k, i) => { k.kind = kinds.length && i % 2 === 0 ? kinds[(i / 2) % kinds.length] : kinds.length && i === 3 ? kinds[kinds.length - 1] : null; k.m.color.copy(X.col(k.kind ? KHZ[k.kind] : "#8b8478")); k.m.emissive.copy(X.col(k.kind ? KHZ[k.kind] : "#000000")); k.m.emissiveIntensity = k.kind ? 0.25 : 0; });
  }
  /* ---------- зураг: стереограф ---------- */
  const gridC = {};
  function gridCanvas() {
    const key = eqa() ? "a" : "g"; if (gridC[key]) return gridC[key];
    const [cv, c] = canvas(600, 600), R = 290, cx = 300, cy = 300; c.fillStyle = "#ffffff"; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1;
    const line = (pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(cx + p[0], cy + p[1]) : c.moveTo(cx + p[0], cy + p[1]))); c.stroke(); };
    for (let dip = 10; dip < 90; dip += 10) for (const dd of [90, 270]) line(gcPts(dd, dip, R));
    for (let a = 10; a < 180; a += 10) { const pts = []; for (let k = 0; k <= 60; k++) { const t = Math.PI * k / 60, v = [sind(a) * Math.cos(t), cosd(a), -sind(a) * Math.sin(t)], [tr, pl] = v2tp(v); pts.push(PJ(tr, pl, R)); } line(pts); }
    c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.stroke();
    return (gridC[key] = cv);
  }
  function gcPts(dd, dip, R) { const s = tp2v(dd - 90, 0), d = tp2v(dd, dip), out = []; for (let k = 0; k <= 72; k++) { const w = Math.PI * k / 72, v = [0, 1, 2].map((i) => s[i] * Math.cos(w) + d[i] * Math.sin(w)), [t, p] = v2tp(v); out.push(PJ(t, p, R)); } return out; }
  function drawNet(c, cx, cy, R, o = {}) {
    const af = sw ? sw.af : +X.p.af, pf = +X.p.pf, phi = +X.p.phi, lat = +X.p.lat, disp = X.p.disp, fs = o.fs || 12;
    c.save(); c.drawImage(gridCanvas(), cx - R * 300 / 290, cy - R * 300 / 290, R * 600 / 290, R * 600 / 290);
    c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
    const poly = (pts, fill, a) => { c.globalAlpha = a; c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(cx + p[0], cy + p[1]) : c.moveTo(cx + p[0], cy + p[1]))); c.closePath(); c.fill(); c.globalAlpha = 1; };
    const sector = (t0, t1, d0, d1) => { const pts = []; for (let t = t0; t <= t1 + 1e-6; t += 2) pts.push(PJ(t, 90 - d1, R)); for (let t = t1; t >= t0 - 1e-6; t -= 2) pts.push(PJ(t, 90 - d0, R)); return pts; };
    if (disp === "inter") { const pts = []; for (let t = af - 90; t <= af + 90; t += 3) pts.push(PJ(t, phi, R)); for (let t = af + 90; t >= af - 90; t -= 3) pts.push(PJ(t, Math.max(phi, Math.atan(tand(pf) * cosd(t - af)) * R2D), R)); poly(pts, KHZ.we, 0.22); }
    else if (disp !== "planes") { if (pf > phi) poly(sector(af + 180 - lat, af + 180 + lat, phi, pf), KHZ.pl, 0.2); poly(sector(af - lat, af + lat, 90 - pf + phi, 90), KHZ.tp, 0.2); }
    if (disp === "contours" && dens) { const G = 64, cs = 2 * R / G, band = [[1, "#dbeafe"], [2, "#93c5fd"], [4, "#60a5fa"], [6, "#facc15"], [9, "#fb923c"], [13, "#ef4444"]];
      for (let i = 0; i < G * G; i++) { const v = dens[i]; if (v < 1) continue; let col = band[0][1]; for (const b of band) if (v >= b[0]) col = b[1]; c.fillStyle = col; c.globalAlpha = 0.85; c.fillRect(cx - R + (i % G) * cs, cy - R + Math.floor(i / G) * cs, cs + 0.6, cs + 0.6); } c.globalAlpha = 1; }
    // үрэлтийн тойрог (туйлд: төвөөс φ; шугамд: уналт φ)
    c.strokeStyle = "#0f766e"; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.arc(cx, cy, disp === "inter" ? rD(90 - phi, R) : rD(phi, R), 0, TAU); c.stroke(); c.setLineDash([]);
    if (disp === "poles" || disp === "contours") for (let i = 0; i < nm; i++) { const d = data[i], [x, y] = PJ(d.dd + 180, 90 - d.dip, R), s = asg && i < asg.length ? asg[i] : -1, cr = isPl(d, af, pf, phi, lat) || isTp(d, af, pf, phi, lat);
      c.fillStyle = s >= 0 ? KSC[s] : "#334155"; c.beginPath(); c.arc(cx + x, cy + y, o.dot || 2.6, 0, TAU); c.fill(); if (cr) { c.strokeStyle = "#dc2626"; c.lineWidth = 1.2; c.beginPath(); c.arc(cx + x, cy + y, (o.dot || 2.6) + 2, 0, TAU); c.stroke(); } }
    if (disp === "inter" && nm > 1) { const np = nm * (nm - 1) / 2, stp = Math.max(1, Math.floor(np / 2500)); c.fillStyle = "#475569"; for (let k = 0; k < np; k += stp) { const [x, y] = PJ(IT[k], IP[k], R); c.fillRect(cx + x - 1, cy + y - 1, 2, 2); } }
    const gc = (dd, dip, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); gcPts(dd, dip, R).forEach((p, i) => (i ? c.lineTo(cx + p[0], cy + p[1]) : c.moveTo(cx + p[0], cy + p[1]))); c.stroke(); c.setLineDash([]); };
    sets.forEach((s, i) => { if (disp === "planes" || disp === "inter") gc(s.dd, s.dip, KSC[i], 2.2); const [x, y] = PJ(s.dd + 180, 90 - s.dip, R); c.fillStyle = KSC[i]; c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.beginPath(); c.rect(cx + x - 5, cy + y - 5, 10, 10); c.fill(); c.stroke(); txt(c, "J" + (i + 1), cx + x + 8, cy + y - 8, { f: F(fs, 800), c: KSC[i], halo: "#fff", hw: 3 }); });
    if (res && res.si) res.si.forEach((q) => { const [x, y] = PJ(q.t, q.p, R); c.fillStyle = q.ok ? KHZ.we : "#64748b"; c.beginPath(); c.moveTo(cx + x, cy + y - 7); c.lineTo(cx + x + 6, cy + y + 5); c.lineTo(cx + x - 6, cy + y + 5); c.closePath(); c.fill(); });
    if (disp === "planes" && !sets.length) for (let i = 0; i < Math.min(nm, 60); i++) gc(data[i].dd, data[i].dip, "rgba(51,65,85,.35)", 1);
    gc(af, pf, "#dc2626", 2.6); // налуугийн нүүр
    c.restore();
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(cx, cy - R - 8); c.lineTo(cx, cy - R + 6); c.stroke();
    txt(c, "N", cx, cy - R - 16, { f: F(fs + 2, 800), a: "center" }); c.fillStyle = "#0f172a"; c.fillRect(cx - 1.5, cy - 1.5, 3, 3);
  }
  function paintNet() {
    const o = ov.ctx; o.fillStyle = "#f8fafc"; o.fillRect(0, 0, ov.W, ov.H); drawNet(o, ov.W / 2, ov.H / 2 + 6, ov.W / 2 - 22, { fs: 11, dot: 2.2 });
    txt(o, eqa() ? "Шмидт (тэнцүү талбай)" : "Вульф (тэнцүү өнцөг)", 6, 10, { f: F(10, 700), c: "#475569" }); txt(o, `n = ${nm}`, ov.W - 6, 10, { f: F(10, 700), c: "#475569", a: "right" });
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); drawNet(c, 285, H / 2 + 22, H / 2 - 52, { fs: 18, dot: 4 });
      txt(c, `${eqa() ? "Тэнцүү талбайн (Шмидт)" : "Тэнцүү өнцгийн (Вульф)"} тор · доод хагас`, 20, 24, { f: F(20, 800) });
      let y = 30; const L = (s, col, f) => { txt(c, s, 572, (y += 28), { f: F(f || 18, 700), c: col || "#0f172a" }); };
      L(`Нүүр αf/ψf: ${Math.round(sw ? sw.af : +X.p.af)}°/${X.p.pf}° · φ ${X.p.phi}° · ±${X.p.lat}°`, "#dc2626", 19);
      L(`Хэмжсэн туйл: ${nm} / ${data.length}`);
      sets.forEach((s, i) => L(`J${i + 1}: ${String(Math.round(s.dd)).padStart(3, "0")}/${Math.round(s.dip)}°  K = ${s.K.toFixed(0)}  (${s.N})`, KSC[i]));
      if (res) { L(`Хавтгай ${res.pl.toFixed(1)} % · шаантаг ${res.we.toFixed(1)} % · хөмрөх ${res.tp.toFixed(1)} %`, "#0f172a", 18); }
      if (sweepD.length > 1) gplot(c, 580, y + 14, W - 594, H - y - 22, [{ pts: sweepD.map((q) => [q[0], q[1]]), c: KHZ.pl }, { pts: sweepD.map((q) => [q[0], q[2]]), c: KHZ.we }, { pts: sweepD.map((q) => [q[0], q[3]]), c: KHZ.tp }], { xr: [0, 360], xt: [0, 90, 180, 270, 360], fs: 15, xl: "αf, °", yl: "% эгзэгтэй" });
    });
    netDirty = false;
  }
  function paintFace() {
    const pf = +X.p.pf, af = sw ? sw.af : +X.p.af, L = HB / sind(pf), W = 512, H = 512, sx = W / BW, sy = H / L;
    fc.drawImage(faceBase, 0, 0, W, H);
    const nf = upN(af, pf), Xf = [-cosd(af), sind(af), 0], Yf = [-cosd(pf) * sind(af), -cosd(pf) * cosd(af), sind(pf)];
    const src = sets.length ? sets.map((s, i) => [s.dd, s.dip, KSC[i]]) : (KDATA[X.p.set] || KDATA.pitW).sets.map((s) => [s[0], s[1], "#1f2937"]);
    fc.save(); fc.scale(sx, sy);
    src.forEach(([dd, dip, col], k) => {
      const tdir = vcross(nf, upN(dd, dip)), tl = Math.hypot(...tdir); if (tl < 0.12) { fc.fillStyle = col; fc.globalAlpha = 0.18; fc.fillRect(0, 0, BW, L); fc.globalAlpha = 1; return; }
      const a = vdot(tdir, Xf) / tl, b = -vdot(tdir, Yf) / tl, px = -b, py = a, spc = 0.32 + k * 0.07, R0 = rng(31 + k);
      fc.strokeStyle = col; fc.lineWidth = 0.025; fc.globalAlpha = 0.9;
      for (let o = -4; o <= 4; o += spc) { const ox = BW / 2 + px * o, oy = L / 2 + py * o, l0 = 0.4 + R0() * 3; fc.beginPath(); fc.moveTo(ox - a * l0, oy - b * l0); fc.lineTo(ox + a * l0, oy + b * l0); fc.stroke(); }
      fc.globalAlpha = 1;
    });
    fc.restore(); ftex.needsUpdate = true; faceDirty = false;
  }
  function showPlane(d) {
    if (!d) { jDisc.visible = pLine.visible = pDot.visible = prDot.visible = prLine.visible = false; return; }
    jDisc.visible = pLine.visible = pDot.visible = prDot.visible = prLine.visible = true;
    const n = upN(d.dd, d.dip), ns = new T.Vector3(n[0], n[2], -n[1]); jDisc.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), ns);
    const pv = d.v, P = [pv[0] * HR, pv[2] * HR, -pv[1] * HR]; seg(pLine, 0, 0, 0, P[0], P[1], P[2]); pDot.position.set(...P);
    const [x, y] = PJ(d.dd + 180, 90 - d.dip, HR); prDot.position.set(x, 0.01, y); seg(prLine, P[0], P[1], P[2], 0, HR, 0); prLine.visible = !eqa(); // Вульф: зенитээс проекцлох шугам
  }
  function rows() {
    X.clearRows(); const af = +X.p.af, pf = +X.p.pf, phi = +X.p.phi, lat = +X.p.lat;
    for (let i = 0; i < Math.min(nm, 200); i++) { const d = data[i], s = asg && i < asg.length && asg[i] >= 0 ? "J" + (asg[i] + 1) : "—"; X.row([String(i + 1), String(Math.round(d.dd)).padStart(3, "0"), String(Math.round(d.dip)), s, isPl(d, af, pf, phi, lat) ? "✗ эгзэгтэй" : "—", isTp(d, af, pf, phi, lat) ? "✗ эгзэгтэй" : "—"]); }
  }
  function chart() {
    X.chartCfg({ x: "Нүүрний уналтын азимут αf, °", y: "Эгзэгтэй хувь, %", type: "line", xr: [0, 360], yr: undefined, series: [{ n: "Хавтгай гулсалт", c: KHZ.pl }, { n: "Шаантган гулсалт", c: KHZ.we }, { n: "Уян хөмрөлт", c: KHZ.tp }], lines: [{ x: +X.p.af, n: "одоогийн αf", c: "#0f172a" }] });
    X.plotSet(0, sweepD.map((q) => [q[0], +q[1].toFixed(2)])); X.plotSet(1, sweepD.map((q) => [q[0], +q[2].toFixed(2)])); X.plotSet(2, sweepD.map((q) => [q[0], +q[3].toFixed(2)]));
  }
  function setFace(af) { bg.rotation.y = (90 - af) * D2R; }
  function testAll() {
    if (nm < 10) { X.note("Эхлээд дор хаяж 10 ан цав хэмжинэ", true); return; }
    analyze(); rows(); X.step(2); X.step(3); X.step(4);
    const r = res, ctrl = r.ctrl != null && r.ctrl >= 0 ? `J${r.ctrl + 1}` : "—", nsi = r.si.filter((q) => q.ok).length;
    X.result(`<b>Кинематик шалгалт</b> (αf ${X.p.af}°, ψf ${X.p.pf}°, φ ${X.p.phi}°, хажуу хязгаар ±${X.p.lat}°): хавтгай гулсалт <b>${r.pl.toFixed(1)} %</b> (${r.npl}/${nm}), шаантаг <b>${r.we.toFixed(1)} %</b> (${r.nwe}/${r.np} огтлолцол), уян хөмрөлт <b>${r.tp.toFixed(1)} %</b> (${r.ntp}/${nm}). Системийн хосын эгзэгтэй огтлолцол: ${nsi}/${r.si.length}. Хянагч систем: <b>${ctrl}</b>. ${recA ? `Энэ чиглэлд хавтгай ба шаантгийн эгзэгтэй хувь ≤ 5 % байх хамгийн эгц нүүр ≈ <b>${recA}°</b>.` : "Энэ чиглэлд 30°-аас эгц аюулгүй нүүр олдсонгүй — чиглэлийг өөрчил."} <i>Кинематик боломжтой нь нурна гэсэн үг биш — FS-ийг rock.plane-д тооцно.</i>`);
    anim = { t: 0 }; X.note(`Хавтгай ${r.pl.toFixed(1)} % · шаантаг ${r.we.toFixed(1)} % · хөмрөх ${r.tp.toFixed(1)} %`);
  }
  const I = {
    title: "Чулуулгийн тогтворжилт: стереограф проекц, ан цавын системийн туйлын диаграмм, хавтгай/шаантаг/хөмрөх нуралтын кинематик шалгалт",
    goal: "Ан цавын хэмжилтийг (уналтын азимут/өнцөг) <b>доод хагас бөмбөрцгийн стереограф тор</b> дээр туйл, их тойргоор буулгаж нягтын контуроор системүүдийг ялгах; налуугийн нүүр, үрэлтийн өнцгөөр <b>хавтгай гулсалт, шаантган гулсалт, хөмрөх нуралт</b>-ын кинематик нөхцөлийг (Маркландын шалгуур) шалган эгзэгтэй туйлын хувийг тооцоолж, мөрийн нүүрний өнцөг/чиглэлийг оновчлох.",
    kit: ["Геологийн луужин (Freiberg), хээрийн дэвтэр", "Шмидт/Вульфын тор, ил тод цаас, хатгуур", "Стереографийн программ (Dips төрлийн)", "Хазайлгах тавцан (суурь үрэлтийн өнцөг)"],
    theory: "<p><b>Проекц</b> (доод хагас бөмбөрцөг): тэнцүү талбайн (Шмидт) r = R·√2·sin((90° − plunge)/2); тэнцүү өнцгийн (Вульф) r = R·tan((90° − plunge)/2). Хавтгайн (уналт δ, уналтын азимут α) <b>туйл</b>: trend = α + 180°, plunge = 90° − δ.</p>" +
      "<p><b>Контур:</b> 1 %-ийн тоолох тойрог (бөмбөрцгийн хагасын 1 % талбай, ≈ 8.1° радиус) — нягт, %/1 % талбай. Системийн дундаж чиглэл — нэгж векторын нийлбэр R; <b>Фишерийн K</b> ≈ (N − 1)/(N − R). Хоёр хавтгайн огтлолцлын шугам i = n₁ × n₂ → trend/plunge.</p>" +
      "<p><b>Хавтгай гулсалт</b> (Маркланд): (1) |α<sub>j</sub> − α<sub>f</sub>| ≤ 20° (хажуу хязгаар), (2) δ<sub>j</sub> &lt; ψ<sub>f</sub> (нүүрэнд гарна — daylight), (3) δ<sub>j</sub> &gt; φ.</p>" +
      "<p><b>Шаантаг:</b> огтлолцлын уналт ψ<sub>i</sub>: φ &lt; ψ<sub>i</sub> &lt; ψ<sub>fi</sub>, энд ψ<sub>fi</sub> — i-ийн чиглэл дэх нүүрний харагдах уналт: tan ψ<sub>fi</sub> = tan ψ<sub>f</sub>·cos(α<sub>i</sub> − α<sub>f</sub>).</p>" +
      "<p><b>Уян хөмрөлт</b> (Гудман–Брэй): ан цав налуу руу (дотогш) уналттай, сунал ±10° (30° хүртэл): (90° − ψ<sub>f</sub>) + φ &lt; δ<sub>j</sub> → туйлын уналт &lt; ψ<sub>f</sub> − φ. Шууд хөмрөлтөд суурь хавтгай + огтлолцол хэрэгтэй.</p>" +
      "<p><b>Эгзэгтэй хувь</b> = эгзэгтэй бүсийн туйл (огтлолцол)/нийт. <b>Хазайлгах туршилт:</b> φ<sub>b</sub> = хавтан гулсах үеийн өнцөг. Мөрийн нүүрний өнцөг/чиглэлийг эгзэгтэй хувийг багасгахаар сонгоно; том бүтэц (хагарал) шат хоорондын налууг хянана.</p>",
    safety: "Мөрийн ирмэг, сул чулуутай нүүрэнд хэмжилт хийхдээ унахаас хамгаалах бүс, малгай; тэсэлгээний дараах үзлэг хийгдээгүй нүүрэнд ойртохгүй.",
    steps: ["Нүүрний ан цавуудын уналтын азимут/өнцгийг луужингаар хэмжинэ", "Туйлуудыг тор дээр буулгаж контурлан системүүдийн дундаж байрлалыг тогтооно", "Налуугийн нүүрний их тойрог, үрэлтийн конусыг зурна", "Хавтгай, шаантаг, хөмрөх нуралтын эгзэгтэй бүсүүдийг шалгана", "Эгзэгтэй туйл/огтлолцлын хувийг тооцоолно", "Нүүрний өнцөг, чиглэлийг өөрчилж аюулгүй хувилбарыг сонгоно"],
    params: [
      { k: "set", n: "Өгөгдлийн багц", opts: Object.entries(KDATA).map(([k, v]) => [k, v.n]), v: "pitW" },
      { k: "n", n: "Хэмжилтийн тоо n", u: "", min: 30, max: 300, step: 10, v: 100 },
      { k: "pf", n: "Нүүрний уналт ψf", u: "°", min: 30, max: 90, step: 1, v: 70 },
      { k: "af", n: "Нүүрний уналтын азимут αf", u: "°", min: 0, max: 360, step: 5, v: 135 },
      { k: "phi", n: "Үрэлтийн өнцөг φ", u: "°", min: 15, max: 45, step: 1, v: 30 },
      { k: "lat", n: "Хажуугийн хязгаар", u: "°", min: 10, max: 30, step: 1, v: 20 },
      { k: "proj", n: "Проекц", opts: [["eqa", "Тэнцүү талбай (Шмидт)"], ["eqg", "Тэнцүү өнцөг (Вульф)"]], v: "eqa" },
      { k: "disp", n: "Харуулах", opts: [["poles", "Туйл"], ["planes", "Их тойрог"], ["contours", "Нягтын контур"], ["inter", "Огтлолцол (шаантаг)"]], v: "poles" },
    ],
    actions: [{ k: "meas", n: "Ан цав хэмжих (дарж байх)", hold: true, pri: true, icon: "search" }, { k: "cont", n: "Контурлах", icon: "board" }, { k: "sets", n: "Систем ялгах", icon: "check" },
      { k: "test", n: "Хавтгай / шаантаг / хөмрөх шалгах", icon: "play" }, { k: "sweep", n: "Нүүрний чиглэл гүйлгэх (0–360°)", icon: "shuffle" }, { k: "tilt", n: "Хазайлгах туршилт (φb)", icon: "timer" }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }],
    chart: { x: "Нүүрний уналтын азимут αf, °", y: "Эгзэгтэй хувь, %", type: "line", series: [{ n: "Хавтгай гулсалт", c: KHZ.pl }, { n: "Шаантган гулсалт", c: KHZ.we }, { n: "Уян хөмрөлт", c: KHZ.tp }] },
    cols: ["№", "Уналтын азимут, °", "Уналт, °", "Систем", "Хавтгай", "Хөмрөх"],
    view: { pos: [0.2, 6.4, 13.6], target: [0, 1.5, -0.6] },
    reset() {
      gen(); nm = 0; sets = []; asg = null; dens = null; res = null; recA = null; sw = null; sweepD = []; tilt = null; phib = null; anim = null; recs = []; holding = false;
      hinge.rotation.z = 0; slabU.position.set(0.72, 0.22, 0); buildBench(); setFace(+X.p.af); showPlane(null); X.clearRows(); X.result(null); analyze(); chart(); paintNet(); paintFace();
    },
    onParam(k) {
      if (k === "set" || k === "n") { const keepN = Math.min(nm, +X.p.n); I.reset(); for (let i = 0; i < keepN; i++) addPole(); analyze(); netDirty = true; return; }
      if (k === "pf") buildBench(); if (k === "af") setFace(+X.p.af);
      if (k === "proj" || k === "disp") { if (k === "proj" || (X.p.disp === "contours" && densN !== nm)) density(); netDirty = true; if (k === "proj") showPlane(nm ? data[nm - 1] : null); return; }
      analyze(); chart(); if (k !== "proj") X.step(2);
    },
    onAction(k, down) {
      if (k === "meas") { holding = !!down; if (down) { holdT = 0; acc = 0; if (!addPole()) X.note("Бүх ан цав хэмжигдсэн", true); else { showPlane(data[nm - 1]); X.step(0); } } else analyze(); return; }
      if (sw) { X.note("Нүүрний чиглэл гүйлгэж байна…", true); return; }
      if (k === "cont") { if (nm < data.length) { const a = nm; while (addPole()); X.note(`Хээрийн дэвтрээс үлдсэн ${nm - a} хэмжилтийг оруулав`); } density(); X.setParam("disp", "contours"); analyze(); X.step(1); }
      else if (k === "sets") { if (nm < 15) { X.note("Систем ялгахад дор хаяж 15 туйл хэрэгтэй", true); return; } if (!dens || densN !== nm) density(); identify(); analyze(); rows(); X.step(1); X.note(sets.length ? `${sets.length} систем: ` + sets.map((s, i) => `J${i + 1} ${String(Math.round(s.dd)).padStart(3, "0")}/${Math.round(s.dip)}`).join(", ") : "Тод систем илэрсэнгүй (санамсаргүй тархалт)"); }
      else if (k === "test") testAll();
      else if (k === "sweep") { if (nm < 10) { X.note("Эхлээд ан цав хэмжинэ", true); return; } sweepD = []; sw = { i: 0, t: 0, af: 0, af0: +X.p.af }; X.step(5); }
      else if (k === "tilt") { if (tilt && !tilt.done) return; const R = rng(hs("tilt", X.p.phi, (phib ? 1 : 0) + recs.length)); tilt = { a: 0, tgt: clamp(+X.p.phi - 3 + R.g() * 1.5, 14, 42), s: 0, done: false }; slabU.position.set(0.72, 0.22, 0); }
      else if (k === "rec") { if (!res) return; recs.push({ af: +X.p.af, pf: +X.p.pf, phi: +X.p.phi, pl: res.pl, we: res.we, tp: res.tp, rec: recA }); if (recs.length > 8) recs.shift();
        X.result("<b>Хувилбарууд</b><br>" + recs.map((r, i) => `${i + 1}. αf ${r.af}° · ψf ${r.pf}° · φ ${r.phi}° → хавтгай ${r.pl.toFixed(1)} %, шаантаг ${r.we.toFixed(1)} %, хөмрөх ${r.tp.toFixed(1)} %${r.rec ? ` · ψf max ≈ ${r.rec}°` : ""}`).join("<br>")); X.step(5); }
    },
    tick(dt, t) {
      if (holding) { holdT += dt; acc += dt * Math.min(40, 3 + holdT * 7); let added = false; while (acc >= 1) { acc -= 1; if (addPole()) added = true; else { holding = false; X.note("Бүх ан цав хэмжигдсэн"); break; } } if (added) showPlane(data[nm - 1]); armT += dt; }
      man.arm.rotation.x = holding ? -1.1 + 0.15 * Math.sin(armT * 9) : lerp(man.arm.rotation.x, -0.2, 0.1);
      if (sw) {
        sw.t += dt; const tgt = Math.min(72, Math.floor(sw.t / 0.05));
        while (sw.i < tgt) { const af = sw.i * 5, c = crit(af, +X.p.pf, +X.p.phi, +X.p.lat); sweepD.push([af, c.pl, c.we, c.tp]); sw.i++; sw.af = af; }
        setFace(sw.af); if (gFace(dt)) { paintFace(); netDirty = true; chart(); }
        if (sw.i >= 72) { sweepD.push([360, sweepD[0][1], sweepD[0][2], sweepD[0][3]]); const best = sweepD.reduce((b, q) => (q[1] + q[2] + q[3] < b[1] + b[2] + b[3] ? q : b), sweepD[0]); setFace(sw.af0); sw = null; chart(); analyze(); X.note(`Хамгийн бага нийт эгзэгтэй хувь: αf ≈ ${best[0]}° (хавтгай ${best[1].toFixed(1)}, шаантаг ${best[2].toFixed(1)}, хөмрөх ${best[3].toFixed(1)} %)`); }
      }
      if (tilt && !tilt.done) {
        if (tilt.s === 0) { tilt.a = Math.min(tilt.tgt, tilt.a + dt * 6); if (tilt.a >= tilt.tgt) tilt.s = 1; }
        else { tilt.s += dt; slabU.position.x = 0.72 - Math.min(0.9, 0.9 * tilt.s * tilt.s); if (tilt.s > 1.0) { tilt.done = true; phib = tilt.tgt; X.note(`Дээд хавтан ${phib.toFixed(1)}°-т гулслаа → φb ≈ ${phib.toFixed(1)}°`); } }
        hinge.rotation.z = tilt.a * D2R; seg(jack, -0.1, 0.12, 0, -0.7 + Math.cos(tilt.a * D2R) * 0.62, 0.2 + Math.sin(tilt.a * D2R) * 0.62, 0); prot.material.map && setL(protL, `${tilt.a.toFixed(1)}°`);
      }
      if (anim) { anim.t += dt; const u = anim.t < 2 ? ease(anim.t / 2) : anim.t < 3 ? 1 : 1 - ease(anim.t - 3), pf = +X.p.pf;
        blocks.forEach((k) => { if (!k.kind) { k.piv.rotation.z = 0; k.b.position.set(-0.19, 0, 0); return; }
          if (k.kind === "tp") { k.piv.rotation.z = -u * 1.25; k.b.position.set(-0.19, 0, 0); }
          else { const s = u * 0.9; k.piv.rotation.z = 0; k.b.position.set(-0.19 + s * cosd(pf) * 0.6 + s * 0.3, -s * sind(pf) * 0.6 + (s > 0 ? -0.0 : 0), k.kind === "we" ? s * 0.15 : 0); } });
        if (anim.t > 4) { anim = null; blocks.forEach((k) => { k.piv.rotation.z = 0; k.b.position.set(-0.19, 0, 0); }); } }
      if (faceDirty && !sw) paintFace();
      if (netDirty && gNet(dt)) paintNet();
      setL(lblF, `αf ${Math.round(sw ? sw.af : +X.p.af)}° · ψf ${X.p.pf}°${res ? ` · хавтгай ${res.pl.toFixed(0)} % · шаантаг ${res.we.toFixed(0)} % · хөмрөх ${res.tp.toFixed(0)} %` : ""}`);
    },
    read() {
      const out = [["Туйлын тоо", `${nm} / ${data.length}`]];
      sets.forEach((s, i) => out.push([`J${i + 1} дундаж / K`, `${String(Math.round(s.dd)).padStart(3, "0")}/${Math.round(s.dip)}° · K ${s.K.toFixed(0)} · ${s.N}`]));
      if (!sets.length) out.push(["Системүүд", "— (ялгаагүй)"]);
      out.push(["Хавтгай гулсалт", res ? res.pl.toFixed(1) : "—", "%"], ["Шаантган гулсалт", res ? res.we.toFixed(1) : "—", "%"], ["Уян хөмрөлт", res ? res.tp.toFixed(1) : "—", "%"],
        ["Эгзэгтэй огтлолцол (хос)", res && res.si.length ? `${res.si.filter((q) => q.ok).length} / ${res.si.length}` : "—"], ["Хянагч систем", res && res.ctrl != null && res.ctrl >= 0 ? `J${res.ctrl + 1}` : "—"],
        ["Зөвлөх ψf max (≤ 5 %)", recA ? recA : "—", recA ? "°" : ""], ["φb (хазайлгах)", phib ? phib.toFixed(1) : tilt && !tilt.done ? `${tilt.a.toFixed(1)}…` : "—", phib || tilt ? "°" : ""]);
      return out;
    },
    busy: () => holding || !!sw || (tilt && !tilt.done) || !!anim,
    snap: () => ({ nm, sets: sets.length > 0, dens: !!dens, phib, recs, sweep: sweepD.length > 0 }),
    load(s) {
      if (!s) return; const n = clamp(+s.nm || 0, 0, data.length); if (n < nm) { gen(); nm = 0; } while (nm < n) addPole();
      if (s.dens) density(); if (s.sets && nm >= 15) identify(); phib = s.phib ?? null; recs = Array.isArray(s.recs) ? s.recs : [];
      if (s.sweep) { sweepD = []; for (let i = 0; i <= 72; i++) { const c = crit(i * 5, +X.p.pf, +X.p.phi, +X.p.lat); sweepD.push([i * 5, c.pl, c.we, c.tp]); } }
      buildBench(); setFace(+X.p.af); analyze(); chart(); if (nm) showPlane(data[nm - 1]);
    },
    dispose() {},
  };
  const protL = { set(s) { const cv = prot.material.map.image, c = cv.getContext("2d"); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, cv.width, cv.height); txt(c, s, cv.width / 2, cv.height / 2, { f: F(Math.round(cv.height * 0.6), 800), a: "center" }); prot.material.map.needsUpdate = true; } };
  shadow(tl); shadow(man.g); shadow(bg);
  return I;
};

/* ======================= tunnel — дугуй малталт: Кирш, уян харимхай бус бүс, GRC–SCC, LDP ======================= */
const TSUP = {
  none: { n: "Бэхэлгээгүй", b: 0, sc: 0, set: 0 },
  bolt: { n: "Анкер 2.4 м @ 1.2 × 1.2 м", b: 1, sc: 0, set: 0 },
  bsc: { n: "Анкер + 50 мм шүршмэл бетон", b: 1, sc: 0.05, set: 0 },
  heavy: { n: "100 мм шүршмэл бетон + ган хүрээ", b: 0, sc: 0.1, set: 1 },
};
const ramp5 = (u) => { const C = [[37, 99, 235], [6, 182, 212], [34, 197, 94], [250, 204, 21], [239, 68, 68], [127, 29, 29]], x = clamp(u, 0, 1) * (C.length - 1), i = Math.min(C.length - 2, Math.floor(x)), f = x - i; return C[i].map((v, k) => Math.round(v + (C[i + 1][k] - v) * f)); };
RK.tunnel = (X) => {
  const GAM = 0.027, NU = 0.25, SX = -1.6, SY = 3.35, LS = 3.0, AS = 0.85, TH = 0.8; // хавтан: төв, хагас өргөн, дүрслэх радиус, зузаан
  /* ---------- тооцоо ---------- */
  function mass() {
    const GSI = +X.p.gsi, mi = +X.p.mi, sci = +X.p.sci, mb = mi * Math.exp((GSI - 100) / 28), s = Math.exp((GSI - 100) / 9), a = 0.5 + (Math.exp(-GSI / 15) - Math.exp(-20 / 3)) / 6;
    const scg = sci * (mb + 4 * s - a * (mb - 8 * s)) * Math.pow(mb / 4 + s, a - 1) / (2 * (1 + a) * (2 + a)), H = +X.p.z;
    const s3m = 0.47 * scg * Math.pow(scg / (GAM * H), -0.94), s3n = s3m / sci, q = Math.pow(s + mb * s3n, a - 1), A6 = 6 * a * mb * q;
    const sphi = A6 / (2 * (1 + a) * (2 + a) + A6), phi = Math.asin(sphi) * R2D, c = sci * ((1 + 2 * a) * s + (1 - a) * mb * s3n) * q / ((1 + a) * (2 + a) * Math.sqrt(1 + A6 / ((1 + a) * (2 + a))));
    const scm = 2 * c * cosd(phi) / (1 - sphi), E = +X.p.ei * 1000 * (0.02 + 1 / (1 + Math.exp((60 - GSI) / 11)));
    return { mb, s, a, scg, s3m, phi, c, scm, E, sci };
  }
  const sv = () => GAM * +X.p.z, kk = () => +X.p.k, ar = () => +X.p.a;
  function kirsch(r, th, k) { // r/a, θ — хэвтээ тэнхлэгээс (рад); σ/σv
    const q2 = 1 / (r * r), q4 = q2 * q2, c2 = Math.cos(2 * th), s2 = Math.sin(2 * th);
    return { sr: 0.5 * ((1 + k) * (1 - q2) - (1 - k) * (1 - 4 * q2 + 3 * q4) * c2), st: 0.5 * ((1 + k) * (1 + q2) + (1 - k) * (1 + 3 * q4) * c2), tr: 0.5 * (1 - k) * (1 + 2 * q2 - 3 * q4) * s2 };
  }
  function grc(M) {
    const p0 = sv() * (1 + kk()) / 2, sp = sind(M.phi), K = (1 + sp) / (1 - sp), pcr = Math.max(0, (2 * p0 - M.scm) / (1 + K)), a = ar();
    const rp = (pi) => pi >= pcr ? a : a * Math.pow(2 * (p0 * (K - 1) + M.scm) / ((1 + K) * ((K - 1) * pi + M.scm)), 1 / (K - 1));
    const u = (pi) => pi >= pcr ? a * (1 + NU) * (p0 - pi) / M.E : (a * (1 + NU) / M.E) * (2 * (1 - NU) * (p0 - pcr) * (rp(pi) / a) ** 2 - (1 - 2 * NU) * (p0 - pi)); // м
    return { p0, K, pcr, rp, u };
  }
  function support(M, G) {
    const S = TSUP[X.p.sup] || TSUP.none, a = ar(), el = [];
    if (S.b) { const sc = 1.2, l = 2.4, db = 0.025, Eb = 200000, Q = 0.143, Tb = +X.p.tb / 1000; el.push({ n: "анкер", pmax: Tb / (sc * sc), K: 1 / ((sc * sc / a) * (4 * l / (Math.PI * db * db * Eb) + Q)) }); }
    if (S.sc) { const t = S.sc, Ec = 25000, nc = 0.25, scc = 30; el.push({ n: `шүршмэл бетон ${t * 1000} мм`, pmax: scc / 2 * (1 - (a - t) ** 2 / (a * a)), K: Ec * (a * a - (a - t) ** 2) / ((1 + nc) * ((1 - 2 * nc) * a * a + (a - t) ** 2)) }); }
    if (S.set) { const As = 0.0038, sys = 245, Es = 200000, s = 1.0; el.push({ n: "ган хүрээ", pmax: sys * As / (a * s), K: 0.2 * Es * As / (a * s) }); }
    if (!el.length) return null;
    const K = el.reduce((q, e) => q + e.K, 0), ulim = Math.min(...el.map((e) => e.pmax * a / e.K)), pmax = K * ulim / a;
    // LDP (Vlachopoulos–Diederichs 2009): u₀ — суулгах зай x дахь шилжилт
    const umax = G.u(0), Rs = Math.max(1, G.rp(0) / a), u0s = Math.exp(-0.15 * Rs) / 3, xs = +X.p.xi / a, u0 = umax * (1 - (1 - u0s) * Math.exp(-1.5 * xs / Rs));
    let lo = 0, hi = G.p0; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, g = K * (G.u(m) - u0) / a - m; if (g > 0) lo = m; else hi = m; }
    const peq = (lo + hi) / 2, yld = peq > pmax, pe = yld ? pmax : peq, ueq = G.u(pe);
    return { el, K, pmax, ulim, u0, peq, pe, ueq, FS: pmax / Math.max(1e-9, peq), yld, S };
  }
  function calc() {
    const M = mass(), G = grc(M), k = kk(), s = sv(), sw = s * (3 - k), sr = s * (3 * k - 1), smax = Math.max(sw, sr), rat = smax / M.sci;
    const Sp = exc >= 1 && supOn ? support(M, G) : null, um = G.u(0), rp0 = G.rp(0), rpS = Sp ? G.rp(Sp.pe) : rp0, uS = Sp ? Sp.ueq : um;
    return { M, G, k, s, sw, sr, smax, rat, df: rat > 0.4 ? Math.max(0, ar() * (1.25 * rat - 0.51)) : 0, Sp, um, rp0, rpS, uS, strain: uS / ar() * 100, strain0: um / ar() * 100 };
  }
  const dmg = (r) => r < 0.4 ? "тогтвортой (уян)" : r < 0.7 ? "хальслалт (spalling)" : "хүчтэй цохилт (strain burst)";
  const sqz = (e) => e < 1 ? "бага (< 1 %)" : e < 2.5 ? "сул шахалт (1–2.5 %)" : e < 5 ? "хүчтэй шахалт (2.5–5 %)" : e < 10 ? "маш хүчтэй (5–10 %)" : "онцгой (> 10 %)";
  /* ---------- 3D ---------- */
  const [scv, sctx] = canvas(256, 256), stex = ctex(scv); stex.repeat.set(1 / (2 * LS), 1 / (2 * LS)); stex.offset.set(0.5, 0.5);
  const slabM = new T.MeshStandardMaterial({ map: stex, roughness: 0.85 }), slab = new T.Mesh(new T.BufferGeometry(), slabM); X.add(slab, SX, SY, -TH / 2);
  X.tag(slab, "Чулуулгийн огтлолын хавтан: хүчдэлийн өнгөт зураг (Кирш), уян харимхай бус бүс");
  const stand = X.box(2 * LS + 0.4, 0.3, TH + 0.6, "#334155", { m: 0.4 }); X.add(stand, SX, 0, 0);
  [-1, 1].forEach((sg) => { const p = X.box(0.25, SY - LS - 0.3, 0.25, "#475569", { m: 0.5 }); X.add(p, SX + sg * (LS - 0.6), 0.3, 0); });
  const shell = new T.Mesh(new T.CylinderGeometry(AS, AS, 2.4, 40, 1, true), X.mat("#6b6258", { r: 0.95, side: 2 })); shell.rotation.x = Math.PI / 2; X.add(shell, SX, SY, -TH / 2 - 1.2);
  const plug = new T.Mesh(new T.CylinderGeometry(AS, AS, TH, 40), X.mat("#8a8174", { r: 0.95 })); plug.rotation.x = Math.PI / 2; X.add(plug, SX, SY, 0); X.tag(plug, "Малтаагүй цул — «Малтах» дарахад хүчдэл дахин хуваарилагдана");
  const outl = new T.Line(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(65 * 3), 3)), new T.LineBasicMaterial({ color: X.col("#f8fafc") })); X.add(outl, SX, SY, TH / 2 + 0.02);
  const scM = own(X, "#c8c4b8", { r: 0.9 }), shot = new T.Mesh(new T.BufferGeometry(), scM); X.add(shot, SX, SY, -TH / 2 + 0.01); X.tag(shot, "Шүршмэл бетон доторлогоо (зузааныг 3 дахин томруулж харуулав)");
  const sets = []; for (let i = 0; i < 2; i++) { const t = new T.Mesh(new T.TorusGeometry(AS * 0.97, 0.035, 8, 40, Math.PI * 1.25), X.mat("#7c2d12", { m: 0.7, r: 0.4 })); t.rotation.z = -Math.PI * 0.125; X.add(t, SX, SY, -0.2 + i * 0.4); sets.push(t); }
  const boltM = X.mat("#9ca3af", { m: 0.85, r: 0.3 }), plM = X.mat("#475569", { m: 0.7 }), bolts = [];
  for (let i = 0; i < 11; i++) { const th = (-15 + i * 21) * D2R, b = rod(X, 0.025, boltM), p = new T.Mesh(new T.BoxGeometry(0.14, 0.03, 0.14), plM); X.add(b, 0, 0, 0); X.add(p, 0, 0, 0); bolts.push({ th, b, p }); }
  X.tag(bolts[5].b, "Анкер 2.4 м, тулгуур хавтантай");
  const AR = { v: [], h: [] }; for (let i = 0; i < 3; i++) { const a = arrow3(X, "#dc2626", 0.06); X.g.add(a.g); AR.v.push(a); } for (let i = 0; i < 4; i++) { const a = arrow3(X, "#2563eb", 0.06); X.g.add(a.g); AR.h.push(a); }
  const lv = X.label("σv", [SX, SY + LS + 1.2, 0]), lh = X.label("σh = k·σv", [SX - LS - 1.0, SY + 0.6, 0]);
  const probe = X.sphere(0.07, "#f8fafc", { e: "#f8fafc", ei: 0.6 }); X.add(probe, 0, 0, 0); const lblP = X.label("", [0, 0, 0]);
  // жумбо/анкерын машин
  const jb = new T.Group(); X.add(jb, SX, SY - AS * 0.88, -1.6);
  jb.add(X.rbox(0.55, 0.28, 0.9, 0.05, "#facc15", { r: 0.5 })); const cab = X.rbox(0.3, 0.25, 0.3, 0.04, "#1f2937"); cab.position.set(0.1, 0.28, 0.2); jb.add(cab);
  [-1, 1].forEach((sg) => [-0.3, 0.3].forEach((z) => { const w = X.cyl(0.09, 0.09, 0.08, "#111827", { seg: 14 }); w.rotation.z = Math.PI / 2; w.position.set(sg * 0.3, 0.04, z); jb.add(w); }));
  const boom = rod(X, 0.03, "#f59e0b", { m: 0.5 }); jb.add(boom); seg(boom, 0, 0.3, 0.4, 0.15, 0.85, 1.1); X.tag(jb, "Анкерын машин (bolter) — масштабтай загвар");
  // фотоуян харимхайн загвар
  const pe = new T.Group(); X.add(pe, 4.0, 0, 2.1, -0.35);
  pe.add(X.box(1.6, 0.12, 0.5, "#334155")); const lb = X.box(1.2, 1.2, 0.1, "#f8fafc", { e: "#ffffff", ei: 0.6 }); lb.position.set(0, 0.25, -0.18); pe.add(lb);
  const [pcv, pctx] = canvas(256, 256), ptex = ctex(pcv), pdisc = new T.Mesh(new T.CircleGeometry(0.55, 48), basic(X, { map: ptex })); pdisc.position.set(0, 0.85, -0.08); pe.add(pdisc);
  [-0.02, 0.06].forEach((z) => { const f = new T.Mesh(new T.PlaneGeometry(1.25, 1.25), basic(X, { c: "#1e293b", op: 0.18 })); f.position.set(0, 0.85, z); pe.add(f); });
  X.tag(pe, "Фотоуян харимхайн загвар: нүхтэй хавтан, поляризатор — изохром зурвас (σ₁ − σ₃ = const)");
  const bd = board(X, 4.4, 3.0, { y: 0.9 }); X.add(bd.g, 4.4, 0, -2.0); X.tag(bd.g, "GRC – SCC самбар");
  const lblT = X.label("", [SX, SY + LS + 0.5, TH / 2], { cls: "big" });
  /* ---------- төлөв ---------- */
  let exc = 0, ev = null, supOn = false, bA = 0, R = null, nRec = 0, probeOn = false;
  const gC = gate(8);
  function buildSlab() {
    const sh = new T.Shape(); sh.moveTo(-LS, -LS); sh.lineTo(LS, -LS); sh.lineTo(LS, LS); sh.lineTo(-LS, LS); sh.closePath();
    const h = new T.Path(); if (X.p.prof === "horse") { const yf = -AS * 0.72, xf = Math.sqrt(AS * AS - yf * yf); h.moveTo(-xf, yf); h.lineTo(xf, yf); h.absarc(0, 0, AS, Math.atan2(yf, xf), Math.PI - Math.atan2(yf, xf), false); h.lineTo(-xf, yf); } else h.absarc(0, 0, AS, 0, TAU, false);
    sh.holes.push(h); swapGeo(slab, new T.ExtrudeGeometry(sh, { depth: TH, bevelEnabled: false, curveSegments: 48 }));
    const t = (TSUP[X.p.sup] || TSUP.none).sc * 3 * AS / ar(); if (t > 0) { const s2 = new T.Shape(); s2.absarc(0, 0, AS, 0, TAU, false); const hh = new T.Path(); hh.absarc(0, 0, Math.max(0.1, AS - t), 0, TAU, true); s2.holes.push(hh); swapGeo(shot, new T.ExtrudeGeometry(s2, { depth: TH - 0.02, bevelEnabled: false, curveSegments: 40 })); }
    shot.visible = false;
  }
  function field() {
    const W = 256, img = sctx.createImageData(W, W), k = kk(), mode = X.p.fld, smx = Math.max(3 - k, 3 * k - 1, 1 + k, 1), rpA = R ? (supOn && R.Sp ? R.rpS : R.rp0) / ar() : 1, rpS = 1 + (rpA - 1) * exc;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = ((i + 0.5) / W * 2 - 1) * LS / AS, y = (1 - (j + 0.5) / W * 2) * LS / AS, r = Math.hypot(x, y), o = (j * W + i) * 4;
      if (r < 1) { img.data[o] = 20; img.data[o + 1] = 22; img.data[o + 2] = 28; img.data[o + 3] = 255; continue; }
      const th = Math.atan2(y, x), K = kirsch(r, th, k), c2 = Math.cos(th), s2 = Math.sin(th);
      // декарт бүрэлдэхүүн (σv = 1 масштабтай), малтлагын явцаар (exc) анхны талбайгаас Кирш рүү
      let sxx = K.sr * c2 * c2 + K.st * s2 * s2 - 2 * K.tr * s2 * c2, syy = K.sr * s2 * s2 + K.st * c2 * c2 + 2 * K.tr * s2 * c2, sxy = (K.sr - K.st) * s2 * c2 + K.tr * (c2 * c2 - s2 * s2);
      sxx = lerp(k, sxx, exc); syy = lerp(1, syy, exc); sxy = lerp(0, sxy, exc);
      const m = (sxx + syy) / 2, d = Math.sqrt(((sxx - syy) / 2) ** 2 + sxy * sxy), s1 = m + d, s3 = m - d;
      let col;
      if (mode === "photo") { const N = (s1 - s3) * 2.2, I2 = Math.sin(Math.PI * N) ** 2, hue = (N * 120) % 360, rgb = hsl2rgb(hue / 360, 0.85, 0.55); col = rgb.map((v) => v * I2); }
      else { const val = mode === "st" ? lerp(1, K.st, exc) : s1; col = ramp5(val / smx); if (val < 0) col = [255, 255, 255]; }
      if (r < rpS && exc > 0.02 && ((i + j) % 6 < 2)) col = col.map((v) => v * 0.45); // уян харимхай бус бүс — штрих
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
    sctx.putImageData(img, 0, 0); stex.needsUpdate = true;
  }
  const hsl2rgb = (h, s, l) => { const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  function photoDisc() { // нэг тэнхлэгт (k = 0) нүхтэй хавтангийн изохром
    const W = 256, img = pctx.createImageData(W, W);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = ((i + 0.5) / W * 2 - 1) * 4, y = (1 - (j + 0.5) / W * 2) * 4, r = Math.hypot(x, y), o = (j * W + i) * 4; let col = [10, 10, 14];
      if (r >= 1) { const K = kirsch(r, Math.atan2(y, x), 0), d = Math.sqrt(((K.sr - K.st) / 2) ** 2 + K.tr * K.tr) * 2, N = d * 2.2, I2 = Math.sin(Math.PI * N) ** 2; col = hsl2rgb(((N * 120) % 360) / 360, 0.85, 0.55).map((v) => v * I2); }
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255; }
    pctx.putImageData(img, 0, 0); ptex.needsUpdate = true;
  }
  function place() {
    const k = kk(), S = TSUP[X.p.sup] || TSUP.none, on = supOn && exc >= 1;
    const sc = 0.55 + 0.3 * Math.min(1, R.s / 40); AR.v.forEach((a, i) => { const x = SX - 1.6 + i * 1.6, y0 = SY + LS + 0.15; a.set(x, y0 + sc + 0.1, 0, x, y0, 0); });
    AR.h.forEach((a, i) => { const sg = i < 2 ? -1 : 1, y = SY - 1.0 + (i % 2) * 2.0, x0 = SX + sg * (LS + 0.12), L = sc * k; a.set(x0 + sg * (L + 0.1), y, 0, x0, y, 0); a.g.visible = L > 0.05; });
    const Lb = 2.4 / ar() * AS * bA, horse = X.p.prof === "horse";
    bolts.forEach((q) => { const vis = on && S.b && bA > 0.01 && !(horse && Math.sin(q.th) < -0.6), c = Math.cos(q.th), s = Math.sin(q.th); q.b.visible = q.p.visible = vis; if (!vis) return; seg(q.b, SX + c * AS * 0.98, SY + s * AS * 0.98, TH / 2 + 0.03, SX + c * (AS + Lb), SY + s * (AS + Lb), TH / 2 + 0.03); q.p.position.set(SX + c * AS * 0.97, SY + s * AS * 0.97, TH / 2 + 0.04); q.p.rotation.z = q.th - Math.PI / 2; });
    shot.visible = on && S.sc > 0 && bA > 0.3; scM.color.copy(X.col(on && R.Sp && R.Sp.FS < 1 ? "#9f8f86" : "#c8c4b8")); scM.emissive.copy(X.col(on && R.Sp && R.Sp.FS < 1 ? "#7f1d1d" : "#000000")); scM.emissiveIntensity = 0.5;
    sets.forEach((t) => (t.visible = on && S.set && bA > 0.5));
    // хэв гажсан хүрээ (100 дахин томруулсан)
    const pos = outl.geometry.attributes.position, uS = (on && R.Sp ? R.uS : R.um) * exc, ex = Math.min(0.35 * AS / Math.max(1e-6, uS / ar()), 60);
    for (let i = 0; i <= 64; i++) { const th = i / 64 * TAU, ui = uS / ar() * (1 - 2 * (1 - NU) * (1 - k) / (1 + k) * Math.cos(2 * th)), rr2 = AS * (1 - clamp(ui * ex, -0.3, 0.6)); pos.setXYZ(i, rr2 * Math.cos(th), rr2 * Math.sin(th), 0); }
    pos.needsUpdate = true; outl.visible = exc > 0.05;
    plug.visible = exc < 1; plug.scale.set(1, 1 - exc * 0.98, 1); plug.position.z = exc * TH * 0.5;
    probe.visible = probeOn; lblP.show(probeOn); if (probeOn) { const r = +X.p.pr, th = +X.p.pth * D2R; probe.position.set(SX + Math.cos(th) * r * AS, SY + Math.sin(th) * r * AS, TH / 2 + 0.04); lblP.pos.splice(0, 3, probe.position.x, probe.position.y + 0.35, probe.position.z); }
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Чулуулгийн хариу муруй (GRC) ба бэхэлгээ (SCC)", 20, 28, { f: F(26, 800) });
      const G = R.G, uM = Math.max(R.um, R.Sp ? R.Sp.ueq : 0) * 1000 * 1.15 + 1, pts = []; for (let i = 0; i <= 60; i++) { const p = G.p0 * i / 60; pts.push([G.u(p) * 1000, p]); }
      const S = [{ pts, c: "#2563eb", w: 4 }];
      if (R.Sp) { const sp = R.Sp, u0 = sp.u0 * 1000, uy = (sp.u0 + sp.ulim) * 1000; S.push({ pts: [[u0, 0], [uy, sp.pmax], [uM * 2, sp.pmax]], c: "#16a34a", w: 4 }); S.push({ pts: [[sp.ueq * 1000, sp.pe]], c: sp.yld ? "#dc2626" : "#0f172a", dots: 10, line: false }); }
      gplot(c, 8, 50, W * 0.56, H - 56, S, { xr: [0, uM], yr: [0, G.p0 * 1.05], xl: "u, мм", yl: "pᵢ, МПа", fs: 20, lines: G.pcr > 0 ? [{ y: G.pcr, n: "p_cr", c: "#d97706" }] : [] });
      let y = 56; const L = (s, cc) => txt(c, s, W * 0.585, (y += 44), { f: F(25, 700), c: cc || "#0f172a" });
      L(`σv ${R.s.toFixed(1)} · σh ${(R.s * R.k).toFixed(1)} МПа`); L(`p₀ ${G.p0.toFixed(1)} · σcm ${R.M.scm.toFixed(1)} МПа`); L(`p_cr ${G.pcr.toFixed(2)} МПа`); L(`rp ${R.rpS.toFixed(2)} м (a ${ar()})`); L(`u ${(R.uS * 1000).toFixed(1)} мм · ε ${R.strain.toFixed(2)} %`, R.strain > 2.5 ? "#dc2626" : R.strain > 1 ? "#d97706" : "#16a34a");
      if (R.Sp) { L(`p тэнцвэр ${(R.Sp.peq * 1000).toFixed(0)} кПа`); L(`FS = ${R.Sp.FS.toFixed(2)}${R.Sp.yld ? " ✗" : ""}`, R.Sp.FS < 1 ? "#dc2626" : R.Sp.FS < 1.5 ? "#d97706" : "#16a34a"); }
      else L(supOn ? "Бэхэлгээ: —" : "Бэхэлгээ суулгаагүй", "#64748b");
    });
  }
  function chart() {
    if (X.p.gv === "grc") {
      const G = R.G, pts = []; for (let i = 0; i <= 40; i++) { const p = G.p0 * i / 40; pts.push([+(G.u(p) * 1000).toFixed(3), +p.toFixed(4)]); }
      X.chartCfg({ x: "Хүрээний радиаль шилжилт u, мм", y: "Дотоод (бэхэлгээний) даралт pᵢ, МПа", type: "line", xr: undefined, yr: [0, +(G.p0 * 1.05).toFixed(3)], series: [{ n: "GRC (чулуулаг)", c: "#2563eb" }, { n: "SCC (бэхэлгээ)", c: "#16a34a" }, { n: "Тэнцвэрийн цэг", c: "#dc2626" }], lines: G.pcr > 0 ? [{ y: +G.pcr.toFixed(3), n: "p_cr", c: "#d97706" }] : [] });
      X.plotSet(0, pts); if (R.Sp) { const sp = R.Sp, um = Math.max(R.um, sp.ueq) * 1000 * 1.1; X.plotSet(1, [[+(sp.u0 * 1000).toFixed(3), 0], [+((sp.u0 + sp.ulim) * 1000).toFixed(3), +sp.pmax.toFixed(4)], [+um.toFixed(3), +sp.pmax.toFixed(4)]]); X.plotSet(2, [[+(sp.ueq * 1000).toFixed(3), +sp.pe.toFixed(4)]]); } else { X.plotSet(1, []); X.plotSet(2, []); }
      return;
    }
    const k = kk(), w1 = [], w2 = [], r1 = [], r2 = []; for (let i = 0; i <= 40; i++) { const r = 1 + i * 0.1, a = kirsch(r, 0, k), b = kirsch(r, Math.PI / 2, k); w1.push([+r.toFixed(2), +a.st.toFixed(4)]); w2.push([+r.toFixed(2), +a.sr.toFixed(4)]); r1.push([+r.toFixed(2), +b.st.toFixed(4)]); r2.push([+r.toFixed(2), +b.sr.toFixed(4)]); }
    X.chartCfg({ x: "Харьцангуй зай r/a", y: "σ/σv", type: "line", xr: [1, 5], yr: undefined, series: [{ n: "σθ хажуу (θ = 0°)", c: "#dc2626" }, { n: "σr хажуу", c: "#f59e0b" }, { n: "σθ дээвэр (θ = 90°)", c: "#2563eb" }, { n: "σr дээвэр", c: "#06b6d4" }], lines: [{ y: 1, n: "σv", c: "#64748b" }, { y: k, n: "σh/σv = k", c: "#94a3b8" }] });
    X.plotSet(0, w1); X.plotSet(1, w2); X.plotSet(2, r1); X.plotSet(3, r2);
  }
  function update(full) { R = calc(); place(); if (full !== false) { field(); drawBoard(); chart(); } }
  function record() {
    const Sp = R.Sp; nRec++;
    X.row([R.k.toFixed(2), R.sw.toFixed(1), R.sr.toFixed(1), R.rat.toFixed(2), R.rpS.toFixed(2), (R.uS * 1000).toFixed(1), Sp ? (Sp.peq * 1000).toFixed(0) : "—", Sp ? Sp.FS.toFixed(2) : "—"]); X.step(5);
  }
  const I = {
    title: "Чулуулгийн тогтворжилт: дугуй малталт орчмын хүчдэл (Кирш), уян харимхай бус бүс, чулуулаг–бэхэлгээний харилцан үйлчлэл",
    goal: "Гүн, хажуугийн хүчдэлийн харьцаа k-аар дугуй малталтын хүрээний <b>тойргийн ба радиаль хүчдэл</b>-ийг Киршийн шийдээр тооцоолж дээвэр/хажуугийн хүчдэлийн төвлөрлийг чулуулгийн массын бат бэхтэй харьцуулах; <b>уян харимхай бус бүсийн радиус</b>, хүрээний шилжилтийг тодорхойлж <b>чулуулгийн хариу муруй (GRC)</b> ба бэхэлгээний шинж чанарын муруйн огтлолцлоор анкер, шүршмэл бетоны даац, суулгах хугацааг сонгох; чулуулгийн цохилтын эрсдэлийг үнэлэх.",
    kit: ["Фотоуян харимхайн загвар (нүхтэй хавтан, поляризатор)", "Малталтын загварын стенд (эквивалент материал)", "Конвергенц хэмжигч тууз, экстензометр", "Анкер татах туршилтын домкрат", "Тооцооны программ (RocSupport/Phase2 төрлийн)"],
    theory: "<p><b>Анхны хүчдэл:</b> σ<sub>v</sub> = γ·z (≈ 0.027 МПа/м), σ<sub>h</sub> = k·σ<sub>v</sub>.</p>" +
      "<p><b>Кирш</b> (радиус a, θ — хэвтээ тэнхлэгээс): σ<sub>r</sub> = (σ<sub>v</sub>/2)·[(1 + k)(1 − a²/r²) − (1 − k)(1 − 4a²/r² + 3a⁴/r⁴)·cos 2θ]; σ<sub>θ</sub> = (σ<sub>v</sub>/2)·[(1 + k)(1 + a²/r²) + (1 − k)(1 + 3a⁴/r⁴)·cos 2θ]; τ<sub>rθ</sub> = (σ<sub>v</sub>/2)·(1 − k)(1 + 2a²/r² − 3a⁴/r⁴)·sin 2θ. Хүрээн дээр: хажуу σ<sub>θ</sub> = σ<sub>v</sub>·(3 − k), дээвэр/ул σ<sub>θ</sub> = σ<sub>v</sub>·(3k − 1) (k &lt; 1/3 үед суналт). Нөлөөллийн бүс ≈ 3a.</p>" +
      "<p><b>Хальслалт/цохилт:</b> σ<sub>θ,max</sub>/σ<sub>ci</sub> &lt; 0.4 тогтвортой, 0.4–0.7 хальслалт, &gt; 0.7 хүчтэй цохилт; эвдрэлийн гүн d<sub>f</sub>/a ≈ 1.25·σ<sub>max</sub>/σ<sub>ci</sub> − 0.51.</p>" +
      "<p><b>Уян-хуванцар (k = 1, Мор–Кулон):</b> p<sub>cr</sub> = (2p₀ − σ<sub>cm</sub>)/(1 + K), K = (1 + sin φ)/(1 − sin φ); r<sub>p</sub> = a·[2·(p₀·(K − 1) + σ<sub>cm</sub>)/((1 + K)·((K − 1)·p<sub>i</sub> + σ<sub>cm</sub>))]<sup>1/(K − 1)</sup>; уян шилжилт u = a·(1 + ν)·(p₀ − p<sub>i</sub>)/E; хуванцар: u = (a·(1 + ν)/E)·[2(1 − ν)(p₀ − p<sub>cr</sub>)·(r<sub>p</sub>/a)² − (1 − 2ν)(p₀ − p<sub>i</sub>)]. c′, φ′, σ<sub>cm</sub> — Хук–Брауны шалгуураас (Hoek 2002), E<sub>rm</sub> — Хук–Дидерихс (2006). k ≠ 1 үед GRC-д p₀ = (σ<sub>v</sub> + σ<sub>h</sub>)/2 эквивалент хүчдэл авна (ойролцоо).</p>" +
      "<p><b>Бэхэлгээ:</b> анкер p<sub>max</sub> = T<sub>b</sub>/(s<sub>c</sub>·s<sub>l</sub>); шүршмэл бетоны цагираг p<sub>max</sub> = (σ<sub>c,sc</sub>/2)·[1 − (a − t)²/a²], k = E<sub>c</sub>·(a² − (a − t)²)/((1 + ν)((1 − 2ν)a² + (a − t)²)); SCC: p = k·(u − u₀)/a; тэнцвэр = GRC ∩ SCC; FS = p<sub>max</sub>/p<sub>eq</sub>. Нүүрэн дээр u₀ ≈ эцсийн шилжилтийн 30 % (Влахопулос–Дидерихс LDP).</p>",
    safety: "Бэхлээгүй дээврийн дор ажиллахгүй; хуулалт (scaling) хийсний дараа анкер суулгах; чулуулгийн цохилтын аюултай бүсэд динамик бэхэлгээ, тор; анкер татах туршилтын үед домкратын тэнхлэгт зогсохгүй.",
    steps: ["Гүн, k, чулуулгийн массын параметрийг оруулна", "Хүрээ ба радиусын дагуух хүчдэлийн тархалтыг байгуулж төвлөрлийг тодорхойлно", "Хүчдэл/бат бэхийн харьцаагаар эвдрэлийн хэлбэрийг үнэлнэ", "Уян харимхай бус бүсийн радиус, шилжилтийг тооцоолно", "GRC байгуулж бэхэлгээний муруйтай огтлолцуулна", "Бэхэлгээний төрөл, суулгах зайг өөрчилж аюулгүйн нөөцийг шалгана"],
    params: [
      { k: "z", n: "Гүн z", u: "м", min: 50, max: 1500, step: 10, v: 600 },
      { k: "k", n: "Хүчдэлийн харьцаа k = σh/σv", u: "", min: 0.3, max: 2.5, step: 0.05, v: 1.0 },
      { k: "a", n: "Малталтын радиус a", u: "м", min: 1.5, max: 6, step: 0.1, v: 2.5 },
      { k: "sci", n: "Бүтэн чулуулгийн σci", u: "МПа", min: 20, max: 250, step: 5, v: 80 },
      { k: "gsi", n: "GSI", u: "", min: 20, max: 90, step: 1, v: 55 },
      { k: "mi", n: "mi", u: "", min: 5, max: 33, step: 1, v: 15 },
      { k: "ei", n: "Бүтэн чулуулгийн Ei", u: "ГПа", min: 5, max: 70, step: 1, v: 30 },
      { k: "sup", n: "Бэхэлгээ", opts: Object.entries(TSUP).map(([k, v]) => [k, v.n]), v: "bolt" },
      { k: "tb", n: "Анкерын даац", u: "кН", min: 100, max: 300, step: 10, v: 180 },
      { k: "xi", n: "Нүүрнээс суулгах зай", u: "м", min: 0, max: 10, step: 0.5, v: 2 },
      { k: "prof", n: "Профиль", opts: [["circ", "Дугуй"], ["horse", "Тах хэлбэр (эквивалент радиус)"]], v: "circ" },
      { k: "fld", n: "Хүчдэлийн зураг", opts: [["s1", "Их гол хүчдэл σ₁"], ["st", "Тойргийн σθ"], ["photo", "Фотоуян (изохром)"]], v: "s1" },
      { k: "pr", n: "Цэг: r/a", u: "", min: 1, max: 5, step: 0.05, v: 1.5 },
      { k: "pth", n: "Цэг: θ (хэвтээгээс)", u: "°", min: 0, max: 90, step: 5, v: 0 },
      { k: "gv", n: "График", opts: [["str", "σ/σv – r/a (хажуу, дээвэр)"], ["grc", "GRC – SCC"]], v: "str" },
    ],
    actions: [{ k: "exc", n: "Малтах (нүүр урагшлах)", pri: true, icon: "play" }, { k: "probe", n: "Цэгийн хүчдэл (r, θ)", icon: "search" }, { k: "grc", n: "GRC байгуулах", icon: "board" }, { k: "sup", n: "Бэхэлгээ суулгах", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Харьцангуй зай r/a", y: "σ/σv", type: "line", series: [{ n: "σθ хажуу (θ = 0°)", c: "#dc2626" }] },
    cols: ["k", "σθ хажуу, МПа", "σθ дээвэр, МПа", "σθmax/σci", "rp, м", "u, мм", "p тэнцвэр, кПа", "FS бэхэлгээ"],
    view: { pos: [0.8, 5.9, 15.6], target: [0.4, 3.1, -0.4] },
    reset() { exc = 0; ev = null; supOn = false; bA = 0; probeOn = false; buildSlab(); photoDisc(); update(); X.result(null); },
    onParam(k) {
      if (k === "gv") { chart(); return; }
      if (k === "pr" || k === "pth") { probeOn = true; place(); return; }
      if (k === "prof" || k === "sup" || k === "a") buildSlab();
      update(); if (k === "xi" || k === "sup" || k === "tb") X.step(5);
    },
    onAction(k) {
      if (ev) { X.note("Үйл явц дуусахыг хүлээнэ үү", true); return; }
      if (k === "exc") { if (exc >= 1) { X.note("Малталт хийгдсэн — параметрийг өөрчилж харьцуулна"); return; } ev = { k, t: 0 }; X.step(0); }
      else if (k === "probe") { probeOn = true; place(); const q = kirsch(+X.p.pr, +X.p.pth * D2R, kk()), s = R.s * exc + 0; X.note(`r/a = ${X.p.pr}, θ = ${X.p.pth}°: σr = ${(q.sr * R.s).toFixed(1)}, σθ = ${(q.st * R.s).toFixed(1)}, τ = ${(q.tr * R.s).toFixed(1)} МПа${exc < 1 ? " (малтсаны дараах)" : ""}`); void s; X.step(1); }
      else if (k === "grc") { X.setParam("gv", "grc"); chart(); X.step(3); X.step(4); X.note(`p_cr = ${R.G.pcr.toFixed(2)} МПа, бэхэлгээгүй u = ${(R.um * 1000).toFixed(1)} мм, rp = ${R.rp0.toFixed(2)} м`); }
      else if (k === "sup") { if (exc < 1) { X.note("Эхлээд малтана", true); return; } if (X.p.sup === "none") { X.note("Бэхэлгээний төрлийг сонгоно", true); return; } supOn = true; bA = 0; ev = { k, t: 0 }; buildSlab(); }
      else if (k === "rec") record();
    },
    tick(dt) {
      if (ev) { ev.t += dt;
        if (ev.k === "exc") { exc = ease(ev.t / 2.5); if (gC(dt)) update(); if (ev.t >= 2.5) { exc = 1; ev = null; update(); X.step(1); X.step(2); X.note(`Хажуу σθ = ${R.sw.toFixed(1)}, дээвэр σθ = ${R.sr.toFixed(1)} МПа · σmax/σci = ${R.rat.toFixed(2)} → ${dmg(R.rat)}`, R.rat > 0.7);
          X.result(`<b>Малталт:</b> σv = ${R.s.toFixed(1)} МПа, k = ${R.k}: хажуу σθ = σv(3 − k) = <b>${R.sw.toFixed(1)}</b>, дээвэр σθ = σv(3k − 1) = <b>${R.sr.toFixed(1)}</b> МПа. σmax/σci = ${R.rat.toFixed(2)} — ${dmg(R.rat)}${R.df > 0 ? `, эвдрэлийн гүн ≈ ${R.df.toFixed(2)} м` : ""}. Массын σcm = ${R.M.scm.toFixed(1)} МПа, p₀ = ${R.G.p0.toFixed(1)} МПа → ${R.G.pcr > 0 ? `уян харимхай бус бүс rp = ${R.rp0.toFixed(2)} м` : "уян (хуванцар бүсгүй)"}, бэхэлгээгүй шилжилт ${(R.um * 1000).toFixed(1)} мм (${R.strain0.toFixed(2)} %, ${sqz(R.strain0)}).`); } }
        else if (ev.k === "sup") { bA = ease(ev.t / 2); if (gC(dt)) update(false); if (ev.t >= 2) { bA = 1; ev = null; update(); const Sp = R.Sp; X.step(4); X.step(5); X.setParam("gv", "grc"); chart();
          if (Sp) { const Lreq = R.rpS - ar() + 1.0, okL = !TSUP[X.p.sup].b || 2.4 >= Lreq; X.note(`p тэнцвэр = ${(Sp.peq * 1000).toFixed(0)} кПа, FS = ${Sp.FS.toFixed(2)}${Sp.yld ? " — бэхэлгээ даац хэтэрч эвдэрнэ!" : ""}`, Sp.FS < 1);
            X.result(`<b>${Sp.S.n}</b> (суулгасан зай ${X.p.xi} м, u₀ = ${(Sp.u0 * 1000).toFixed(1)} мм): p<sub>max</sub> = ${(Sp.pmax * 1000).toFixed(0)} кПа, хөшүүн чанар K = ${Sp.K.toFixed(0)} МПа. Тэнцвэр p = <b>${(Sp.peq * 1000).toFixed(0)} кПа</b>, u = ${(Sp.ueq * 1000).toFixed(1)} мм (${R.strain.toFixed(2)} %), rp = ${R.rpS.toFixed(2)} м → <b>FS = ${Sp.FS.toFixed(2)}</b>${Sp.yld ? " ✗ (шүршмэл бетон цуурна)" : ""}. ${TSUP[X.p.sup].b ? `Анкерын урт 2.4 м ${okL ? "≥" : "<"} rp − a + 1 м = ${Lreq.toFixed(2)} м ${okL ? "✓" : "✗ (уртасгах)"}.` : ""}`); } } }
      }
      setL(lblT, exc <= 0 ? `σv = ${R.s.toFixed(1)} МПа · σh = ${(R.s * R.k).toFixed(1)} МПа — малтаагүй` : `σθ хажуу ${R.sw.toFixed(1)} · дээвэр ${R.sr.toFixed(1)} МПа · rp ${R.rpS.toFixed(2)} м · u ${(R.uS * 1000 * exc).toFixed(1)} мм${R.Sp ? ` · FS ${R.Sp.FS.toFixed(2)}` : ""}`);
      if (probeOn) { const q = kirsch(+X.p.pr, +X.p.pth * D2R, kk()); setL(lblP, `σθ ${(q.st * R.s).toFixed(1)} · σr ${(q.sr * R.s).toFixed(1)} МПа`); }
    },
    read() {
      const q = kirsch(+X.p.pr, +X.p.pth * D2R, kk()), Sp = R.Sp, M = R.M;
      return [["σv / σh", `${R.s.toFixed(1)} / ${(R.s * R.k).toFixed(1)}`, "МПа"], ["σθ хажуу / дээвэр", `${R.sw.toFixed(1)} / ${R.sr.toFixed(1)}`, "МПа"], ["σθmax/σci", `${R.rat.toFixed(2)} — ${dmg(R.rat)}`], ["Хальслалтын гүн d_f", R.df > 0 ? R.df.toFixed(2) : "0", "м"],
        ["Масс: c′ / φ′ / σcm", `${M.c.toFixed(2)} / ${M.phi.toFixed(1)}° / ${M.scm.toFixed(1)}`, "МПа"], ["E_rm", (M.E / 1000).toFixed(1), "ГПа"], ["p₀ / p_cr", `${R.G.p0.toFixed(1)} / ${R.G.pcr.toFixed(2)}`, "МПа"],
        ["rp (бэхэлгээгүй / бэхэлсэн)", `${R.rp0.toFixed(2)} / ${R.rpS.toFixed(2)}`, "м"], ["u бэхэлгээгүй", `${(R.um * 1000).toFixed(1)} мм · ${R.strain0.toFixed(2)} %`], ["u бэхэлсэн", Sp ? `${(Sp.ueq * 1000).toFixed(1)} мм · ${R.strain.toFixed(2)} %` : "—"], ["Шахалтын зэрэг", sqz(Sp ? R.strain : R.strain0)],
        ["p тэнцвэр / p_max", Sp ? `${(Sp.peq * 1000).toFixed(0)} / ${(Sp.pmax * 1000).toFixed(0)}` : "—", Sp ? "кПа" : ""], ["FS бэхэлгээ", Sp ? Sp.FS.toFixed(2) + (Sp.yld ? " ✗" : "") : "—"],
        ["Анкерын урт ≥ rp − a + 1 м", TSUP[X.p.sup].b ? `${(R.rpS - ar() + 1).toFixed(2)} м ${2.4 >= R.rpS - ar() + 1 ? "✓" : "✗"}` : "—"], [`Цэг (r/a ${X.p.pr}, θ ${X.p.pth}°) σr/σθ/τ`, `${(q.sr * R.s).toFixed(1)} / ${(q.st * R.s).toFixed(1)} / ${(q.tr * R.s).toFixed(1)}`, "МПа"]];
    },
    busy: () => !!ev,
    snap: () => ({ exc, supOn, probeOn, nRec }),
    load(s) { if (!s) return; exc = clamp(+s.exc || 0, 0, 1); supOn = !!s.supOn; bA = supOn ? 1 : 0; probeOn = !!s.probeOn; nRec = +s.nRec || 0; ev = null; buildSlab(); update(); },
    dispose() {},
  };
  shadow(jb); shadow(pe);
  return I;
};

/* ======================= pillar — камер-баганан систем: цулын хүчдэл, бат бэх, FS, гинжин нуралт ======================= */
const PCOM = {
  coal: { n: "Нүүрс (σ₁ 6–7 МПа)", ucs: 25, s1: 6.5, FS: 1.6, rho: 1.35, span: 7, tex: "coal", col: "#3f3f46" },
  hard: { n: "Жонш / хатуу чулуулаг (UCS 120)", ucs: 120, s1: 0.44 * 120, FS: 1.4, rho: 2.8, span: 12, tex: "granite", col: "#a8a29e" },
  lime: { n: "Шохойн чулуу (UCS 80)", ucs: 80, s1: 0.44 * 80, FS: 1.4, rho: 2.6, span: 10, tex: "limestone", col: "#d6d3c4" },
  salt: { n: "Давс (UCS 30)", ucs: 30, s1: 0.44 * 30, FS: 1.5, rho: 2.17, span: 12, tex: "limestone", col: "#e7e5e4" },
};
const PFRM = { bien: "Бенявски", sm: "Саламон–Мунро", hg: "Хедли–Грант", lp: "Лундер–Пакалнис" };
RK.pillar = (X) => {
  const NP = 5, PX = -3.4, PW = 4.6, Y0 = 0.32, MSL = 12; // панелийн төв x, өргөн (дм), шалны зузаан; загвар цулын материал σ (гипс), МПа
  const com = () => PCOM[X.p.com] || PCOM.coal, sq = () => X.p.lay !== "rib";
  function strength(f, w, h) {
    const C = com(), r = w / h;
    if (f === "bien") return C.s1 * (0.64 + 0.36 * r);
    if (f === "sm") return (X.p.com === "coal" ? 7.2 : C.s1) * Math.pow(w, 0.46) / Math.pow(h, 0.66);
    if (f === "hg") return 0.578 * C.ucs * Math.pow(w, 0.5) / Math.pow(h, 0.75);
    const Cp = 0.46 * Math.pow(Math.log10(r + 0.75), 1.4 / r), kap = Math.tan(Math.acos((1 - Cp) / (1 + Cp))); return 0.44 * C.ucs * (0.68 + 0.52 * kap);
  }
  const sv = (H) => (H ?? +X.p.H) * +X.p.gam / 1000; // МПа
  const ext = (w, B) => sq() ? 1 - (w / (w + B)) ** 2 : B / (w + B);
  const sp = (w, B, H) => sq() ? sv(H) * (w + B) ** 2 / (w * w) : sv(H) * (w + B) / w;
  const fsOf = (w, B, H, h) => strength(X.p.frm, w, h ?? +X.p.h) / sp(w, B, H);
  function wFor(H) { const B = +X.p.B, h = +X.p.h, t = com().FS; if (fsOf(40, B, H, h) < t) return null; let a = 1, b = 40; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (fsOf(m, B, H, h) >= t) b = m; else a = m; } return b; }
  /* ---------- 3D: панель ---------- */
  const floor = X.box(PW + 0.6, Y0, PW + 0.6, own(X, "#57534e", { r: 0.95 })); X.add(floor, PX, 0, 0); X.tag(floor, "Ул (доод давхарга)");
  const obM = own(X, "#a8a29e", { op: 0.22, r: 0.9 }), ob = X.box(PW + 0.6, 1, PW + 0.6, obM); X.add(ob, PX, 0, 0); X.tag(ob, "Дээрх давхарга (тунгалаг) — зузаан нь гүн H-тэй пропорциональ");
  const obTop = X.box(PW + 0.6, 0.06, PW + 0.6, own(X, "#6b8e4e", { r: 0.95 })); X.add(obTop, PX, 0, 0);
  const roofM = own(X, "#78716c", { op: 0.55, r: 0.9 }), roof = X.box(PW + 0.6, 0.12, PW + 0.6, roofM); X.add(roof, PX, 0, 0);
  const pil = []; for (let i = 0; i < NP * NP; i++) { const g = new T.BoxGeometry(1, 1, 1, 1, 10, 1); g.translate(0, 0.5, 0); const m = new T.MeshStandardMaterial({ color: X.col("#16a34a"), roughness: 0.85 }), me = new T.Mesh(g, m); X.add(me, 0, Y0, 0); pil.push({ me, m, g, p0: Float32Array.from(g.attributes.position.array), i, r: Math.floor(i / NP), c: i % NP, fail: false, bar: false, load: 0, sc: 1 });
    X.tag(me, "Цул — товшвол эвдэрнэ (ачаалал хөршүүдэд шилжинэ)", () => knock(i)); }
  const ribs = []; for (let c = 0; c < NP; c++) { const g = new T.BoxGeometry(1, 1, 1, 1, 10, 1); g.translate(0, 0.5, 0); const m = new T.MeshStandardMaterial({ color: X.col("#16a34a"), roughness: 0.85 }), me = new T.Mesh(g, m); X.add(me, 0, Y0, 0); ribs.push({ me, m, g, p0: Float32Array.from(g.attributes.position.array), c }); X.tag(me, "Туузан цул (rib pillar)"); }
  const barM = new T.MeshStandardMaterial({ color: X.col("#475569"), roughness: 0.9 }), barrier = new T.Mesh(new T.BoxGeometry(1, 1, 1), barM); X.add(barrier, 0, 0, 0); X.tag(barrier, "Хамгаалалтын (barrier) цул — гинжин нуралтыг тасална");
  const debris = []; const dM = own(X, "#57534e", { r: 1, flat: true }), dG = new T.DodecahedronGeometry(0.06, 0); for (let i = 0; i < 60; i++) { const d = new T.Mesh(dG, dM); d.visible = false; X.add(d, 0, 0, 0); debris.push(d); }
  // LHD ачигч (масштаб)
  const lhd = new T.Group(); X.add(lhd, 0, Y0, 0); lhd.add(X.rbox(0.5, 0.16, 0.2, 0.03, "#f59e0b")); const bk = X.box(0.12, 0.12, 0.24, "#78350f", { m: 0.4 }); bk.position.set(0.3, 0.02, 0); lhd.add(bk);
  [-0.16, 0.16].forEach((x) => [-0.1, 0.1].forEach((z) => { const w = X.cyl(0.05, 0.05, 0.04, "#111827", { seg: 12 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.0, z * 1.1); lhd.add(w); })); X.tag(lhd, "LHD ачигч — хэмжээсийн харьцуулалт");
  const lblP = X.label("", [PX, 4.0, 0], { cls: "big" });
  // загвар цулын пресс
  const pr = press(X, { h: 4.2, w: 2.2, d: 1.3, bh: 0.7, cx: 0.8, pr: 0.45, label: "500 кН" }); X.add(pr.g, 1.3, 0, 1.5); pr.g.scale.setScalar(0.72); X.tag(pr.g, "Шахалтын пресс — загвар цулыг (гипс, 50 мм) янз бүрийн w/h-аар шахна");
  const specM = own(X, "#f5f5f4", { r: 0.8 }), spec = new T.Mesh(new T.BoxGeometry(1, 1, 1, 1, 8, 1), specM); spec.geometry.translate(0, 0.5, 0); pr.g.add(spec); const sp0 = Float32Array.from(spec.geometry.attributes.position.array);
  const frags = []; for (let i = 0; i < 8; i++) { const f = X.box(0.12, 0.1, 0.1, specM); f.visible = false; pr.g.add(f); frags.push(f); }
  const scr = X.screen(1.1, 0.55, { px: 320 }); scr.mesh.position.set(0, 0.36, 0.66); pr.g.add(scr.mesh);
  const bd = board(X, 3.9, 2.9, { y: 0.9 }); X.add(bd.g, 4.9, 0, -1.7); X.tag(bd.g, "Самбар: загвар цулын шахалт σ–ε, бат бэх – w/h");
  /* ---------- төлөв ---------- */
  let st = null, waves = null, nFail = 0, mt = null, tests = [], nRec = 0, lastShift = null, dbT = 0, scale = 1, pitch = 1;
  const gB = gate(8);
  const rgb = (FS) => FS <= 1 ? "#dc2626" : FS < com().FS ? mix("#f97316", "#facc15", (FS - 1) / (com().FS - 1)) : mix("#a3e635", "#15803d", clamp((FS - com().FS) / (com().FS * 0.5), 0, 1));
  function calc() {
    const w = +X.p.w, B = +X.p.B, h = +X.p.h, H = +X.p.H, S = {}; for (const k of Object.keys(PFRM)) S[k] = strength(k, w, h);
    const s = sp(w, B, H), fs = S[X.p.frm] / s; return { w, B, h, H, sv: sv(), sp: s, S, ss: S[X.p.frm], FS: fs, e: ext(w, B), wh: w / h };
  }
  let R = null;
  function layout() {
    const w = +X.p.w, B = +X.p.B, h = +X.p.h; pitch = w + B; scale = PW / (NP * pitch + B); const ws = w * scale, ve = clamp(0.5 / (h * scale), 1, 8), hs = h * scale * ve, bar = !!X.p.bar;
    pil.forEach((p) => { p.x = PX - PW / 2 + (B + w / 2 + p.c * pitch) * scale; p.z = -PW / 2 + (B + w / 2 + p.r * pitch) * scale; p.bar = bar && p.c === 3; p.me.visible = sq() && !p.bar; p.me.scale.set(ws, hs, ws); p.me.position.set(p.x, Y0, p.z); p.ws = ws; p.hs = hs; });
    ribs.forEach((r) => { const x = PX - PW / 2 + (B + w / 2 + r.c * pitch) * scale; r.me.visible = !sq() && !(bar && r.c === 3); r.me.scale.set(ws, hs, PW - 0.1); r.me.position.set(x, Y0, 0); });
    barrier.visible = bar; barrier.scale.set(ws + B * scale * 0.6, hs, PW - 0.1); barrier.position.set(PX - PW / 2 + (B + w / 2 + 3 * pitch) * scale, Y0 + hs / 2, 0);
    const obH = clamp(0.5 + Math.log10(+X.p.H / 30) * 2.2, 0.5, 3.6); roof.position.y = Y0 + hs; ob.scale.y = obH; ob.position.y = Y0 + hs + 0.12; obTop.position.y = Y0 + hs + 0.12 + obH; lblP.pos.splice(1, 1, Y0 + hs + obH + 0.7);
    const zl = sq() ? (pil[NP * 2].z + pil[NP * 3].z) / 2 : 1.4; lhd.position.set(PX - PW / 2 + (B / 2 + 1 * pitch) * scale + 0.0, Y0, zl); lhd.rotation.y = sq() ? 0 : Math.PI / 2; lhd.scale.setScalar(clamp(scale * 6 * ve * 0.3, 0.4, 1.4));
  }
  function hourglass(p, FS, crushed) { // элсэн цаг хэлбэрийн хальслалт: FS → 1 үед дунд хэсэг нарийсна
    const a = p.g.attributes.position, q = p.p0, hg = crushed ? 0.32 : clamp((com().FS - FS) / (com().FS - 0.9), 0, 1) * 0.22;
    for (let i = 0; i < a.count; i++) { const y = q[i * 3 + 1], f = 1 - hg * Math.sin(Math.PI * clamp(y, 0, 1)); a.setXYZ(i, q[i * 3] * f, crushed ? y * 0.55 : y, q[i * 3 + 2] * f); }
    a.needsUpdate = true; p.g.computeVertexNormals();
  }
  function paint() {
    const base = R.FS;
    pil.forEach((p) => { if (!p.me.visible) return; const A = 1, FS = p.fail ? 0.5 : R.ss / (p.load / A || R.sp); p.m.color.copy(X.col(p.fail ? "#44403c" : rgb(FS))); hourglass(p, p.fail ? 0.8 : FS, p.fail); });
    ribs.forEach((r) => { if (!r.me.visible) return; r.m.color.copy(X.col(rgb(base))); hourglass(r, base, false); });
  }
  function resetPanel() { pil.forEach((p) => { p.fail = false; p.load = R.sp; }); nFail = 0; waves = null; lastShift = null; debris.forEach((d) => (d.visible = false)); }
  function update(keepPanel) { R = calc(); layout(); if (!keepPanel) resetPanel(); paint(); chart(); drawBoard(); }
  // ачааллын дахин хуваарилалт: эвдэрсэн цулын ачааллын (үлдэгдлээс илүү) хэсгийг 1/d²-аар хөршүүдэд (barrier-ийг давахгүй)
  function shed(p) {
    const res = R.wh >= 5 ? 0.9 : R.wh >= 3 ? 0.6 : 0.25, give = p.load - res * R.ss; p.load = res * R.ss; if (give <= 0) return [];
    const ws = [], bc = 3; let sw = 0;
    pil.forEach((q) => { if (q === p || !q.me.visible && !q.bar) return; const d = Math.hypot(q.c - p.c, q.r - p.r); if (d > 2.3) return; if (X.p.bar && ((p.c < bc && q.c > bc) || (p.c > bc && q.c < bc))) return; const wt = 1 / (d * d); ws.push([q, wt]); sw += wt; });
    const hit = []; ws.forEach(([q, wt]) => { if (q.bar) return; if (q.fail) { q.load += 0; return; } q.load += give * wt / sw; hit.push(q); }); lastShift = { give, n: hit.length }; return hit;
  }
  function knock(i) {
    if (!sq()) { X.note("Туузан цулд энэ туршилт хийгдэхгүй — квадрат цулыг сонгоно", true); return; }
    const p = pil[i ?? (NP * 2 + 1)]; if (!p || p.bar || p.fail) return; p.fail = true; nFail++; spawnDebris(p); const hit = shed(p);
    waves = { t: 0, list: hit }; X.step(5); X.note(`Цул №${p.i + 1} эвдэрлээ — ${hit.length} хөрш цулд ${(lastShift ? lastShift.give : 0).toFixed(1)} МПа·A ачаалал шилжлээ`); paint();
  }
  function spawnDebris(p) { let k = 0; for (const d of debris) { if (d.visible) continue; d.visible = true; d.position.set(p.x + (Math.random() - 0.5) * p.ws * 1.6, Y0 + 0.04, p.z + (Math.random() - 0.5) * p.ws * 1.2); d.rotation.set(Math.random() * 3, Math.random() * 3, 0); if (++k >= 8) break; } }
  function cascadeStep() {
    const R0 = rng(hs("pil", X.p.H, X.p.w, nFail)), nxt = [];
    pil.forEach((q) => { if (!q.me.visible || q.fail || q.bar) return; const str = R.ss * (1 + 0.05 * R0.g()); if (q.load > str) nxt.push(q); });
    if (!nxt.length) { waves = null; X.note(nFail > 1 ? `Гинжин нуралт зогслоо: ${nFail} цул эвдэрсэн${X.p.bar ? " (barrier цул тасаллаа)" : ""}` : "Хөрш цулууд ачааллыг даалаа — гинжин нуралт үүсээгүй"); return; }
    let hit = []; nxt.forEach((q) => { q.fail = true; nFail++; spawnDebris(q); hit = hit.concat(shed(q)); }); waves = { t: 0, list: hit }; paint();
  }
  function chart() {
    const v = X.p.gv, C = com(), B = +X.p.B, h = +X.p.h, H = +X.p.H;
    if (v === "str") {
      const ser = Object.entries(PFRM).map(([k, n], i) => ({ n, c: ["#2563eb", "#16a34a", "#d97706", "#7c3aed"][i] })).concat([{ n: "Загвар цул (туршилт)", c: "#dc2626" }]);
      X.chartCfg({ x: "Өргөн/өндрийн харьцаа w/h", y: "Харьцангуй бат бэх σs/σs(w/h = 1)", type: "line", xr: [0.5, 6], yr: undefined, series: ser, lines: [{ x: +(+X.p.w / h).toFixed(2), n: "одоогийн w/h", c: "#0f172a" }] });
      Object.keys(PFRM).forEach((k, i) => { const r1 = strength(k, h, h), pts = []; for (let r = 0.5; r <= 6.001; r += 0.25) pts.push([+r.toFixed(2), +(strength(k, r * h, h) / r1).toFixed(3)]); X.plotSet(i, pts); });
      X.plotSet(4, tests.map((t) => [t.wh, +(t.s / MSL).toFixed(3)])); return;
    }
    if (v === "emax") {
      X.chartCfg({ x: "Гүн H, м", y: "Хамгийн их авалт e, %", type: "line", xr: [30, 800], yr: [0, 100], series: [{ n: `FS = ${C.FS} (${PFRM[X.p.frm]})`, c: "#2563eb" }, { n: "Одоогийн", c: "#dc2626" }], lines: [] });
      const pts = []; for (let Hh = 30; Hh <= 800; Hh += 20) { const w = wFor(Hh); if (w) pts.push([Hh, +(ext(w, B) * 100).toFixed(2)]); } X.plotSet(0, pts); X.plotSet(1, [[H, +(R.e * 100).toFixed(2)]]); return;
    }
    X.chartCfg({ x: "Авалтын хувь e, %", y: "Аюулгүйн коэффициент FS", type: "line", xr: [0, 100], yr: [0, 4], series: [{ n: `FS(e), H = ${H} м, B = ${B} м`, c: "#2563eb" }, { n: "Одоогийн", c: "#dc2626" }], lines: [{ y: 1, n: "FS = 1", c: "#dc2626" }, { y: C.FS, n: `FS = ${C.FS}`, c: "#16a34a" }] });
    const pts = []; for (let w = 40; w >= 2; w -= 0.5) pts.push([+(ext(w, B) * 100).toFixed(2), +Math.min(4, fsOf(w, B, H, h)).toFixed(3)]); X.plotSet(0, pts); X.plotSet(1, [[+(R.e * 100).toFixed(2), +Math.min(4, R.FS).toFixed(3)]]);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Загвар цул: σ – ε", 20, 28, { f: F(28, 800) });
      const S = tests.slice(-5).map((t, i) => ({ pts: t.curve, c: ["#94a3b8", "#64748b", "#475569", "#334155", "#1e293b"][i], w: 2.5 })); if (mt) S.push({ pts: mt.curve, c: "#dc2626", w: 4 });
      gplot(c, 8, 50, W * 0.55, H - 56, S, { xr: [0, 6], yr: [0, MSL * 2.6], xl: "ε, %", yl: "σ, МПа", fs: 20 });
      let y = 50; const L = (s, cc) => txt(c, s, W * 0.58, (y += 40), { f: F(23, 700), c: cc || "#0f172a" });
      L(`${com().n.split(" (")[0]} · ${sq() ? "квадрат" : "туузан"} цул`); L(`σv = ${R.sv.toFixed(2)} МПа`); L(`σp = ${R.sp.toFixed(2)} МПа`); L(`σs = ${R.ss.toFixed(2)} МПа (${PFRM[X.p.frm]})`);
      L(`FS = ${R.FS.toFixed(2)}`, R.FS < 1 ? "#dc2626" : R.FS < com().FS ? "#d97706" : "#16a34a"); L(`e = ${(R.e * 100).toFixed(1)} %   w/h = ${R.wh.toFixed(2)}`);
      if (mt) L(`Загвар w/h = ${mt.wh}: ${mt.s.toFixed(1)} МПа`, "#dc2626"); else if (tests.length) L(`Туршилт: ${tests.length}`, "#64748b");
    });
  }
  function scrUpd() { setS(scr, mt ? [`w/h ${mt.wh}`, `F ${(mt.s * 2.5).toFixed(1)} кН`, `σ ${mt.s.toFixed(1)} МПа`] : ["ЗАГВАР ЦУЛ", "w = 50 мм", "— кН"]); }
  function newSpec() { const wh = +X.p.mwh, w = 0.5, h = w / wh; spec.visible = true; frags.forEach((f) => (f.visible = false)); spec.scale.set(w, h, w); spec.position.set(0, pr.bh + 0.48, 0); pr.setUpper(pr.bh + 0.48 + h); specM.color.copy(X.col("#f5f5f4")); restoreSpec(); return h; }
  function restoreSpec() { const a = spec.geometry.attributes.position; a.array.set(sp0); a.needsUpdate = true; spec.geometry.computeVertexNormals(); }
  function bulge(f) { const a = spec.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const y = sp0[i * 3 + 1], b = 1 + f * Math.sin(Math.PI * clamp(y, 0, 1)); a.setXYZ(i, sp0[i * 3] * b, y, sp0[i * 3 + 2] * b); } a.needsUpdate = true; spec.geometry.computeVertexNormals(); }
  function record() { nRec++; X.row([String(R.H), String(R.w), String(R.B), R.wh.toFixed(2), R.sp.toFixed(2), R.ss.toFixed(2), R.FS.toFixed(2), (R.e * 100).toFixed(1)]); X.step(2); }
  const fmode = (wh) => wh < 1 ? "огцом хэврэг хуваагдал (slender)" : wh < 3 ? "элсэн цаг хэлбэрийн хальслалт / зүсэлт" : wh < 5 ? "хальслалт, цөм хадгалагдана" : "хатуурдаг (squat) — цөм бараг эвдэрдэггүй";
  const I = {
    title: "Чулуулгийн тогтворжилт: камер-баганан системийн цулын хүчдэл, бат бэх, аюулгүйн коэффициент, авалтын хувь",
    goal: "Гүн, камерын өргөн, цулын хэмжээгээр <b>цулд ирэх дундаж хүчдэл</b>-ийг нөлөөллийн талбайн аргаар, цулын <b>бат бэх</b>-ийг өргөн/өндрийн харьцаанаас хамаарах эмпирик томьёонуудаар (Бенявски, Саламон–Мунро, Лундер–Пакалнис) тооцоолж <b>аюулгүйн коэффициент</b>, авалтын хувийг тодорхойлох; загвар цулыг прессээр шахаж хэмжээний нөлөөг ажиглах; гүн нэмэгдэхэд авалт хэрхэн буурах, цулын гинжин нуралтын эрсдэлийг үнэлэх.",
    kit: ["Камер-баганан уурхайн макет", "Загвар цул (гипс/нүүрс/чулуулгийн призм, w/h 0.5–4), шахалтын пресс", "Хүчдэл хэмжигч (stress cell), конвергенц хэмжигч", "Лазер зай хэмжигч", "Төлөвлөлтийн программ"],
    theory: "<p><b>Нөлөөллийн талбай:</b> квадрат цул σ<sub>p</sub> = σ<sub>v</sub>·(w + B)²/w² = σ<sub>v</sub>/(1 − e); туузан цул σ<sub>p</sub> = σ<sub>v</sub>·(w + B)/w; σ<sub>v</sub> = γ·H; авалт e = 1 − (w/(w + B))² (туузан: B/(w + B)).</p>" +
      "<p><b>Бат бэх:</b> Бенявски σ<sub>s</sub> = σ₁·(0.64 + 0.36·w/h) (σ₁ — эгзэгтэй хэмжээний кубын газар дээрх бат бэх, нүүрсэнд ≈ 6–7 МПа ≈ 0.2–0.3·UCS); Саламон–Мунро (ӨАБ нүүрс): σ<sub>s</sub> = 7.2·w<sup>0.46</sup>/h<sup>0.66</sup> МПа; Хедли–Грант (хатуу чулуулаг): σ<sub>s</sub> = 0.578·UCS·w<sup>0.5</sup>/h<sup>0.75</sup> (UCS 230 үед ≈ 133·w<sup>0.5</sup>/h<sup>0.75</sup>); Лундер–Пакалнис: σ<sub>s</sub> = 0.44·UCS·(0.68 + 0.52·κ), κ = tan{acos[(1 − C<sub>pav</sub>)/(1 + C<sub>pav</sub>)]}, C<sub>pav</sub> = 0.46·[lg(w/h + 0.75)]<sup>1.4/(w/h)</sup>.</p>" +
      "<p><b>FS = σ<sub>s</sub>/σ<sub>p</sub>:</b> нүүрс ≥ 1.5–1.6 (урт хугацаанд 2.0), хатуу чулуулаг ≥ 1.4; FS &lt; 1 эвдэрнэ, 1–1.4 тогтворгүй. w/h &gt; 5–10 — бүдүүн (squat) цул хатуурдаг, цөм нь бараг эвдэрдэггүй; w/h &lt; 1 — нарийн цул хэврэг, огцом эвдэрнэ. Дээврийн өргөн B-г RMR/дам нуруугаар шалгана.</p>" +
      "<p><b>Хөшүүн чанар:</b> цулын k<sub>p</sub> = E·A/h ба уурхайн орон нутгийн хөшүүн чанарыг (LMS) харьцуулна — цулын оргилын дараах зөөлрөл ачааллын системээс эгц бол гинжин нуралт (Коулбрук, 1960). n эгнээ тутамд хамгаалалтын (barrier) цул тавьж панелийг тусгаарлана.</p>",
    safety: "Цулыг төлөвлөгөөнөөс хэтрүүлэн хэрчихгүй (robbing); цуурсан, хавтгайрсан цулын ойр ажиллахгүй; дээврийн хяналт, конвергенцийн мониторинг; хөндийн агааржуулалт.",
    steps: ["Гүн, чулуулгийн нягт, UCS, олборлох зузааныг оруулна", "Камерын өргөн, цулын хэмжээг сонгож σp, e-г тооцоолно", "Бат бэхийн томьёог сонгож σs, FS-ийг тодорхойлно", "Загвар цулыг w/h-ийн 3–4 утгад шахаж бат бэхийн хамаарлыг шалгана", "Гүнийг өсгөж FS = 1.6-г хангах авалтын хувийг олно", "Нэг цул эвдрэхэд ачаалал дахин хуваарилагдахыг ажиглана"],
    params: [
      { k: "com", n: "Ашигт малтмал", opts: Object.entries(PCOM).map(([k, v]) => [k, v.n]), v: "coal" },
      { k: "H", n: "Гүн H", u: "м", min: 30, max: 800, step: 10, v: 150 },
      { k: "h", n: "Олборлох өндөр h", u: "м", min: 1.5, max: 8, step: 0.1, v: 3 },
      { k: "B", n: "Камерын өргөн B", u: "м", min: 4, max: 12, step: 0.5, v: 6 },
      { k: "w", n: "Цулын өргөн w", u: "м", min: 3, max: 40, step: 0.5, v: 12 },
      { k: "lay", n: "Цулын хэлбэр", opts: [["square", "Квадрат"], ["rib", "Туузан (rib)"]], v: "square" },
      { k: "frm", n: "Бат бэхийн томьёо", opts: Object.entries(PFRM), v: "bien" },
      { k: "gam", n: "Дээрх давхаргын γ", u: "кН/м³", min: 22, max: 28, step: 0.5, v: 25 },
      { k: "bar", n: "Панель 5×5 + хамгаалалтын цул", bool: true, v: false },
      { k: "mwh", n: "Загвар цулын w/h", opts: [["0.5", "0.5"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]], v: "1" },
      { k: "gv", n: "График", opts: [["fse", "FS – авалт e"], ["str", "Бат бэх – w/h"], ["emax", "Хамгийн их авалт – гүн"]], v: "fse" },
    ],
    actions: [{ k: "calc", n: "Тооцоолох", pri: true, icon: "play" }, { k: "press", n: "Загвар цул шахах (дарж байх)", hold: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "deep", n: "Гүнзгийрүүлэх (+50 м)", icon: "drop" }, { k: "knock", n: "Цулыг эвдлэх (төв)", icon: "x" }, { k: "opt", n: "Авалтыг оновчлох", icon: "check" }],
    chart: { x: "Авалтын хувь e, %", y: "Аюулгүйн коэффициент FS", type: "line", series: [{ n: "FS(e)", c: "#2563eb" }] },
    cols: ["H, м", "w, м", "B, м", "w/h", "σp, МПа", "σs, МПа", "FS", "Авалт e, %"],
    view: { pos: [-0.6, 7.6, 14.2], target: [-0.8, 1.2, -0.4] },
    reset() { mt = null; tests = []; nRec = 0; st = null; newSpec(); update(); scrUpd(); X.result(null); },
    onParam(k) {
      if (k === "gv") { chart(); return; }
      if (k === "mwh") { if (!st) { mt = null; newSpec(); scrUpd(); } return; }
      update(); if (k === "frm") X.step(2); else X.step(1);
    },
    onAction(k, down) {
      if (k === "press") {
        if (down) { if (st === "hold") { st = "load"; return; } if (st === "done") { newSpec(); mt = null; st = null; } if (st) return; const R0 = rng(hs("mp", X.p.mwh, tests.length)), wh = +X.p.mwh; mt = { wh, s: 0, e: 0, pk: MSL * (0.64 + 0.36 * wh) * (1 + 0.1 * R0.g()), curve: [[0, 0]], E: 1500 * (1 + 0.05 * R0.g()), post: 0 }; st = "load"; }
        else if (st === "load") st = "hold";
        return;
      }
      if (k === "calc") { update(); X.step(1); X.step(2); X.note(`σp = ${R.sp.toFixed(2)} МПа, σs = ${R.ss.toFixed(2)} МПа → FS = ${R.FS.toFixed(2)}, e = ${(R.e * 100).toFixed(1)} %`, R.FS < com().FS);
        X.result(`<b>${PFRM[X.p.frm]}:</b> σv = γH = ${R.sv.toFixed(2)} МПа; σp = ${R.sp.toFixed(2)} МПа (e = ${(R.e * 100).toFixed(1)} %); σs = ${R.ss.toFixed(2)} МПа → <b>FS = ${R.FS.toFixed(2)}</b> (шаардлага ≥ ${com().FS}). Бусад томьёо: ${Object.entries(PFRM).filter(([q]) => q !== X.p.frm).map(([q, n]) => `${n} ${(R.S[q] / R.sp).toFixed(2)}`).join(", ")}. w/h = ${R.wh.toFixed(2)} — ${fmode(R.wh)}.`); }
      else if (k === "rec") record();
      else if (k === "deep") { if (+X.p.H >= 800) return; X.setParam("H", Math.min(800, +X.p.H + 50)); update(); X.step(4); X.note(`H = ${X.p.H} м: FS = ${R.FS.toFixed(2)}${R.FS < com().FS ? " — шаардлага хангахгүй, цулыг томсгоно" : ""}`, R.FS < com().FS); }
      else if (k === "knock") { if (waves) return; knock(NP * 2 + 1); }
      else if (k === "opt") { const w = wFor(+X.p.H); if (!w) { X.note("w ≤ 40 м-т ч шаардлага хангахгүй — B-г багасгана", true); return; } X.setParam("w", Math.min(40, Math.ceil(w * 2) / 2)); update(); X.step(4); X.note(`FS ≥ ${com().FS}: w = ${X.p.w} м, авалт e = ${(R.e * 100).toFixed(1)} %`); }
    },
    tick(dt) {
      if (st === "load" || st === "post") {
        const m = mt, rate = 1.2; // деформацийн хурд, %/с
        if (st === "load") { m.e += dt * rate; const lin = m.E * m.e / 100;
          if (m.wh >= 3) { const e85 = 0.85 * m.pk / m.E * 100; m.s = m.e <= e85 ? lin : 0.85 * m.pk + 0.06 * m.pk * (m.e - e85); if (m.e >= 5) { st = "post"; m.post = 0; } } // хатуурал: оргилгүй, ε = 5 %-д зогсооно
          else { m.s = Math.min(lin, m.pk); if (lin >= m.pk) { st = "post"; m.post = 0; } }
          bulge(clamp(m.s / m.pk, 0, 1) * 0.03 + (m.wh >= 3 ? Math.max(0, m.e - 1.5) * 0.025 : 0)); }
        else { m.post += dt; m.e += dt * rate;
          if (m.wh < 3) { m.s = Math.max(m.pk * (m.wh <= 1 ? 0.12 : 0.45), m.s - dt * m.pk * (m.wh <= 1 ? 6 : 1.2));
            if (!m.fx) { m.fx = true; specM.color.copy(X.col("#d6d3d1")); if (m.wh <= 1) { spec.visible = false; frags.forEach((f, i) => { f.visible = true; f.position.set((i % 4 - 1.5) * 0.13, pr.bh + 0.52 + Math.floor(i / 4) * 0.12, (i % 2 - 0.5) * 0.12); f.rotation.set(i, i * 0.7, 0); }); } else bulge(0.12); } }
          if (m.post > 1.2) { st = "done"; const pkv = Math.max(...m.curve.map((q) => q[1]), m.s); m.s = pkv; tests.push({ wh: m.wh, s: pkv, curve: m.curve.slice() }); X.step(3); X.note(`Загвар цул w/h = ${m.wh}: ${m.wh >= 3 ? "оргилгүй хатуурал — ε = 5 %-ийн" : "оргил"} σ = ${pkv.toFixed(1)} МПа (${(pkv * 2.5).toFixed(1)} кН) · ${fmode(m.wh)}`); chart(); drawBoard(); scrUpd(); } }
        if (st !== "done" && gB(dt)) { m.curve.push([+m.e.toFixed(3), +m.s.toFixed(3)]); drawBoard(); scrUpd(); }
        pr.ram.position.y = pr.bh + Math.min(0.06, m.e * 0.01);
      }
      if (waves) { waves.t += dt; pil.forEach((q) => { if (waves.list.includes(q)) q.m.emissive.copy(X.col("#f59e0b")), (q.m.emissiveIntensity = 0.5 * (1 - Math.min(1, waves.t / 0.6))); }); if (waves.t > 0.7) { pil.forEach((q) => (q.m.emissiveIntensity = 0)); cascadeStep(); } }
      setL(lblP, `H ${X.p.H} м · σp ${R.sp.toFixed(1)} МПа · σs ${R.ss.toFixed(1)} МПа · FS ${R.FS.toFixed(2)} · e ${(R.e * 100).toFixed(0)} %${nFail ? ` · эвдэрсэн ${nFail}` : ""}`);
    },
    read() {
      const C = com(), A = sq() ? R.w * R.w : R.w, tn = A * R.h * C.rho, risk = R.wh < 3 && R.FS < 2 ? (X.p.bar ? "дунд (barrier тасална)" : "өндөр ⚠") : R.wh >= 5 ? "бага (squat)" : "дунд";
      return [["σv = γH", R.sv.toFixed(2), "МПа"], ["σp (нөлөөллийн талбай)", R.sp.toFixed(2), "МПа"], ...Object.entries(PFRM).map(([k, n]) => [`σs ${n}${k === X.p.frm ? " ●" : ""}`, `${R.S[k].toFixed(2)} (FS ${(R.S[k] / R.sp).toFixed(2)})`, "МПа"]),
        ["FS (сонгосон)", `${R.FS.toFixed(2)} ${R.FS >= C.FS ? "✓" : R.FS >= 1 ? "⚠ тогтворгүй" : "✗ эвдэрнэ"}`], ["Авалт e", (R.e * 100).toFixed(1), "%"], ["Цулд үлдэх нөөц", sq() ? tn.toFixed(0) : tn.toFixed(1), sq() ? "т/цул" : "т/м"],
        ["Дээврийн өргөн B", `${R.B} м ${R.B <= C.span ? "✓" : "✗"} (≤ ${C.span} м, жишээ)`], ["Эвдрэлийн хэлбэр (w/h)", fmode(R.wh)], ["Загвар цул", mt ? `w/h ${mt.wh}: ${mt.s.toFixed(1)} МПа · ${(mt.s * 2.5).toFixed(1)} кН` : tests.length ? `${tests.length} туршилт` : "—"],
        ["Хөршид шилжсэн ачаалал", lastShift ? `${lastShift.give.toFixed(1)} МПа·A → ${lastShift.n} цул` : "—"], ["Эвдэрсэн цул", nFail], ["Гинжин нуралтын эрсдэл", risk]];
    },
    busy: () => st === "load" || st === "post" || !!waves,
    snap: () => ({ tests: tests.map((t) => ({ wh: t.wh, s: t.s, curve: t.curve })), failed: pil.filter((p) => p.fail).map((p) => p.i), nRec }),
    load(s) { if (!s) return; tests = Array.isArray(s.tests) ? s.tests : []; nRec = +s.nRec || 0; update(); (s.failed || []).forEach((i) => { const p = pil[i]; if (p && !p.fail) { p.fail = true; nFail++; shed(p); } }); paint(); chart(); drawBoard(); },
    dispose() {},
  };
  shadow(pr.g); shadow(lhd);
  return I;
};

/* ======================= monitor — геотехникийн мониторинг: инклинометр, MPBX, пьезометр, TARP ======================= */
const MSITE = {
  pit: { n: "Ил уурхайн хажуу (хагарлын дагуух гулсалт)", L: 30, zs: 18, tz: 1.2, anc: [3, 8, 14, 22, 28], zp: 20, h0: 6, lag: 6, gam: 26, tex: "porphyry" },
  dump: { n: "Овоолгын налуу", L: 20, zs: 9, tz: 2.0, anc: [2, 5, 8, 13, 18], zp: 11, h0: 3, lag: 3, gam: 20, tex: "sandstone" },
  ug: { n: "Далд малталтын дээвэр", L: 8, zs: 2.6, tz: 0.6, anc: [0.5, 1.5, 2.5, 4, 7], zp: 4, h0: 2, lag: 8, gam: 26, tex: "slate" },
  wall: { n: "Тулах хананы ар", L: 12, zs: 5, tz: 0.8, anc: [1, 3, 5, 8, 11], zp: 6, h0: 2, lag: 2, gam: 21, tex: "mudstone" },
};
const MSCN = { stable: ["Тогтвортой", 0.02, 0.25], seasonal: ["Улирлын хэлбэлзэл", 0.06, 0.35], rain: ["Борооны дараах хурдсалт", 0.08, 0.6], creep: ["Аажим мөлхөлт", 0.35, 0.3] };
const TARPN = ["Ногоон", "Шар", "Улбар шар", "Улаан"], TARPC = ["#16a34a", "#eab308", "#f97316", "#dc2626"];
RK.monitor = (X) => {
  const RD = 25000, Y0 = 0.25, HS = 3.6, XT = -5.2, XC = 0.4, DZ = 2.6, ZF = DZ / 2 + 0.02; // инклинометрийн тогтмол, загварын байрлал
  const site = () => MSITE[X.p.site] || MSITE.pit;
  const scn = () => MSCN[X.p.scn] || MSCN.stable;
  /* ---------- нуугдмал загвар ---------- */
  let t = 0, D = 0, h = 0, hist = [], meas = { unload: false, anchor: false, tA: null }, rainQ = 0;
  const rainOf = (d) => { const R = rng(hs("rain", X.p.scn, d)), s = X.p.scn; let r = R() < 0.25 ? R() * 8 : 0; if (s === "seasonal") r += 4 * Math.max(0, Math.sin((d - 20) / 365 * TAU * 2)) * R() * 2; if (s === "rain" && (d % 60 === 25 || d % 60 === 26)) r += 45 + R() * 15; return r; };
  function stepDay() {
    const S = site(), sc = scn(), drn = !!X.p.drn, r = rainOf(Math.floor(t)) + (rainQ > 0 ? 40 : 0); if (rainQ > 0) rainQ--;
    hist.push({ t, D, h, r: 0 }); const lagR = hist.length > S.lag ? hist[hist.length - 1 - S.lag].r : 0; hist[hist.length - 1].r = r;
    const heq = S.h0 * (drn ? 0.4 : 1) + (X.p.scn === "seasonal" ? 1.2 * Math.sin((t - 40) / 365 * TAU * 2) : 0), kap = (drn ? 0.025 : 0.05);
    h += kap * lagR - (h - heq) / 15;
    let v = sc[1] * Math.exp(sc[2] * (h - S.h0)) * (X.p.scn === "creep" ? 1 + D / 250 : 1); if (meas.unload) v *= 0.5; if (meas.anchor) v *= 0.6; v = Math.min(v, 150);
    D += v; t += 1;
  }
  const vel = (n = 7) => { const k = hist.length; if (k < 2) return 0; const a = hist[Math.max(0, k - n)], b = { t, D }; return (b.D - a.D) / Math.max(1, b.t - a.t); };
  const vPrev = () => { const k = hist.length; if (k < 15) return null; const a = hist[k - 14], b = hist[k - 7]; return (b.D - a.D) / Math.max(1, b.t - a.t); };
  function tarp() { const v = vel(), vp = vPrev(); let L = v < +X.p.thY ? 0 : v < +X.p.thO ? 1 : v < +X.p.thR ? 2 : 3; const acc = vp != null && v > vp * 1.5 && v > +X.p.thY; if (acc && L < 3) L++; return { L, v, acc }; }
  const Sz = (z) => { const S = site(), a = S.zs - S.tz / 2, b = S.zs + S.tz / 2; return z <= a ? 1 + 0.03 * (a - z) / a : z >= b ? 0 : ease((b - z) / (b - a)); }; // нүхний амнаас z гүнд хуримтлагдсан хэсэг
  const cumAt = (z, Dv) => Dv * Sz(z);
  /* ---------- инклинометрийн хэмжилт ---------- */
  let base = null, surveys = [], sv = null, holdS = false;
  function takeSurvey(Dv, fault, tag) {
    const S = site(), ri = +X.p.ri, n = Math.round(S.L / ri), R0 = rng(hs("dev", X.p.site, ri)), Rn = rng(hs("inc", X.p.site, tag, ri)), A0 = [], A1 = [], dev = [];
    let w = 0; const dev0 = []; for (let i = 0; i < n; i++) { w += R0.g() * 0.002; dev0.push(clamp(w, -0.02, 0.02) * ri + R0.g() * 0.0015 * ri); } // суурилуулалтын хазайлт, м
    const b0 = 12, b1 = fault === "shift" ? b0 + 22 : b0;
    for (let i = 0; i < n; i++) {
      const z = i * ri + ri, zt = z - ri, inc = (cumAt(zt, Dv) - cumAt(z, Dv)) / 1000, tw = fault === "twist" ? (25 * D2R) * (1 - zt / S.L) : 0;
      const s = (dev0[i] + inc * Math.cos(tw)) / ri; A0.push(Math.round(RD * s + b0 + Rn.g() * 2)); A1.push(Math.round(-RD * s + b1 + Rn.g() * 2));
    }
    for (let i = 0; i < n; i++) dev.push(ri * (A0[i] - A1[i]) / (2 * RD) * 1000); // мм
    return { t, A0, A1, dev, cs: A0.map((a, i) => a + A1[i]), fault, n, ri };
  }
  function cumOf(s) { const n = s.n, cum = new Array(n + 1).fill(0); for (let i = n - 1; i >= 0; i--) cum[i] = cum[i + 1] + (s.dev[i] - base.dev[i]); return cum; } // ёроолоос (тогтвортой гэж үзнэ)
  function shearZone(s) { const c = cumOf(s), n = s.n, inc = []; for (let i = 0; i < n; i++) inc.push(c[i] - c[i + 1]); let bi = 0; inc.forEach((v, i) => { if (Math.abs(v) > Math.abs(inc[bi])) bi = i; }); const thr = Math.abs(inc[bi]) * 0.3; let a = bi, b = bi; while (a > 0 && Math.abs(inc[a - 1]) > thr) a--; while (b < n - 1 && Math.abs(inc[b + 1]) > thr) b++; return { z: (a + b + 1) / 2 * s.ri, th: (b - a + 1) * s.ri, top: c[0], peak: inc[bi] }; }
  /* ---------- бусад багаж ---------- */
  const NZ = (k, sd) => rng(hs("mn", X.p.site, k, Math.round(t))).g() * sd; // багажийн нарийвчлал (үрээр)
  function mpbx() { const S = site(); return S.anc.map((z, k) => ({ z, d: D * (Sz(0) - Sz(z)) + NZ("mp" + k, 0.1) })); }
  function piezo() { const S = site(), u = Math.max(0, GAMW * h), T1 = 8 + 4 * Math.sin((t - 40) / 365 * TAU) + NZ("T", 0.1), Bc = NZ("B", 0.3), G = 0.0367, K = 0.05, R0d = 8800, T0 = 8;
    const R1 = R0d - (u + Bc - K * (T1 - T0)) / G, f = Math.sqrt(R1 * 1000), P = G * (R0d - R1) + K * (T1 - T0) - Bc; return { u, f, R1, T1, P, head: P / GAMW + 0, ru: u / (S.gam * S.zp), hTip: P / GAMW }; }
  function crack() { const T1 = 8 + 14 * Math.sin((t - 40) / 365 * TAU), al = 12e-6, L = 500; return { d: D * 0.8 + al * L * (T1 - 8) + NZ("cm", 0.02), T1 }; }
  function lcell() { const L0 = 400; return { P: L0 * (1 - 0.02 * Math.log(1 + t / 30)) + 1.2 * D * (meas.anchor ? 1.5 : 1) + NZ("lc", 0.5), L0 }; }
  /* ---------- 3D ---------- */
  const rockMat = (k) => { const tx = ctex(rockCanvas(k, 33, 512, 512)); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(0.4, 0.4); return new T.MeshStandardMaterial({ map: tx, roughness: 0.93 }); };
  let stM = rockMat("porphyry"), msM = rockMat("porphyry"); msM.color = X.col("#e8dcc8");
  const stable = new T.Mesh(new T.BufferGeometry(), stM), mass = new T.Mesh(new T.BufferGeometry(), msM); X.add(stable, 0, 0, -DZ / 2); const mg = new T.Group(); X.add(mg, 0, 0, 0); mass.position.z = -DZ / 2; mg.add(mass);
  X.tag(stable, "Тогтвортой чулуулаг (огтлол)"); X.tag(mass, "Гулсах масс — шилжилтийг томруулж харуулав");
  const slipL = new T.Line(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(33 * 3), 3)), new T.LineDashedMaterial({ color: X.col("#dc2626"), dashSize: 0.12, gapSize: 0.08 })); X.add(slipL, 0, 0, ZF + 0.01);
  const wtM = own(X, "#38bdf8", { op: 0.55 }), wt = X.box(1, 0.04, 0.02, wtM); X.add(wt, 0, 0, ZF + 0.012); X.tag(wt, "Пьезометрийн гадарга (усны түвшин)");
  const casM = X.mat("#e5e7eb", { r: 0.4 }), cas = [0, 1, 2].map(() => { const r = rod(X, 0.045, casM); X.add(r, 0, 0, ZF); return r; }); X.tag(cas[2], "Инклинометрийн ховилт яндан — гулсалтын бүсэд нугарна");
  const probe = X.cyl(0.035, 0.035, 0.22, "#f59e0b", { m: 0.6, seg: 12 }); X.add(probe, 0, 0, ZF + 0.02); const cable = rod(X, 0.01, "#111827"); X.add(cable, 0, 0, ZF + 0.02);
  const reel = new T.Group(); X.add(reel, 0, 0, ZF - 0.3); const rl = new T.Mesh(new T.TorusGeometry(0.22, 0.06, 10, 24), X.mat("#1f2937", { r: 0.5 })); rl.position.y = 0.45; reel.add(rl); const rhub = X.cyl(0.08, 0.08, 0.2, "#f59e0b", { seg: 14 }); rhub.rotation.x = Math.PI / 2; rhub.position.set(0, 0.45, -0.1); reel.add(rhub);
  [-1, 1].forEach((s) => { const l = rod(X, 0.02, "#64748b"); reel.add(seg(l, s * 0.18, 0, 0, 0, 0.45, 0)); }); X.tag(reel, "Кабелийн ороомог — зондыг 0.5 м алхмаар татна");
  const rdr = X.screen(0.5, 0.32, { px: 240 }); X.add(rdr.mesh, 0, 0, ZF + 0.25);
  const head = X.box(0.18, 0.12, 0.18, "#334155", { m: 0.5 }); X.add(head, 0, 0, ZF); const ancM = X.mat("#7c3aed", { m: 0.4 }), ancs = [], arods = [];
  for (let k = 0; k < 5; k++) { const a = X.sphere(0.05, ancM, { seg: 10 }); X.add(a, 0, 0, ZF + 0.02); ancs.push(a); const r = rod(X, 0.008, "#a78bfa"); X.add(r, 0, 0, ZF + 0.02); arods.push(r); }
  X.tag(head, "MPBX экстензометрийн толгой (5 анкер) — анкер бүртэй харьцангуй шилжилт");
  const ptip = X.cyl(0.04, 0.04, 0.14, "#0ea5e9", { seg: 10 }); X.add(ptip, 0, 0, ZF + 0.02); const pcab = rod(X, 0.008, "#0369a1"); X.add(pcab, 0, 0, ZF + 0.02); X.tag(ptip, "Чичиргээт утсан пьезометр (VW)");
  const logger = new T.Group(); X.add(logger, 0, 0, -0.4); logger.add(X.rbox(0.34, 0.4, 0.2, 0.03, "#e5e7eb")); const pole = X.cyl(0.02, 0.02, 1.1, "#64748b"); logger.add(pole); const sol = X.box(0.42, 0.02, 0.3, "#1e3a8a", { m: 0.6, r: 0.2 }); sol.position.y = 1.1; sol.rotation.x = -0.6; logger.add(sol); X.tag(logger, "Бүртгэгч (datalogger) + нарны хавтан");
  const gaugeR = new T.Group(); X.add(gaugeR, 0, 0, 0.6); gaugeR.add(X.cyl(0.015, 0.015, 0.8, "#64748b")); const fun = X.cyl(0.08, 0.06, 0.18, "#e5e7eb", { m: 0.5 }); fun.position.y = 0.8; gaugeR.add(fun); X.tag(gaugeR, "Бороо хэмжигч");
  const cmA = X.cyl(0.025, 0.025, 0.2, "#111827"), cmB = X.cyl(0.025, 0.025, 0.2, "#111827"), cmR = rod(X, 0.012, "#f59e0b"); X.add(cmA, 0, 0, 0.4); X.add(cmB, 0, 0, 0.4); X.add(cmR, 0, 0, 0.4); X.tag(cmR, "Хагарал хэмжигч (crack meter) — суналтын ан цавын хөндлөн");
  const drops = [], dM = basic(X, { c: "#60a5fa", op: 0.7 }), dG = new T.BoxGeometry(0.012, 0.16, 0.012), rainG = new T.Group(); X.add(rainG, -1.5, 0, 0);
  for (let i = 0; i < 40; i++) { const d = new T.Mesh(dG, dM); rainG.add(d); drops.push({ m: d, x: (i * 0.618 % 1 - 0.5) * 7, z: (i * 0.377 % 1 - 0.5) * 2.4, y: 4 + (i * 0.71 % 1) * 3 }); } rainG.visible = false;
  const bd = board(X, 4.6, 3.1, { y: 0.9 }); X.add(bd.g, 5.35, 0, -1.9); X.tag(bd.g, "Самбар: инклинометрийн профайл, хугацааны цуваа, TARP");
  const tarpL = X.box(0.3, 0.3, 0.3, own(X, "#16a34a", { e: "#16a34a", ei: 0.6 })); X.add(tarpL, 2.6, 0, 1.6); X.tag(tarpL, "Дохиоллын гэрэл (TARP)");
  const lblM = X.label("", [-1.5, HS + Y0 + 1.6, 0], { cls: "big" });
  /* ---------- геометр ---------- */
  let G = null;
  function build() {
    const S = site(), s = HS / (S.L * 1.15), yT = Y0 + HS, xc = XC, ys = yT - S.zs * s, crestX = XT + (HS - 0.3) / Math.tan(32 * D2R), xEnd = 2.3, xScarp = Math.min(xEnd - 0.4, xc + 1.3);
    // гулсалтын гадарга: хөлөөс (XT+0.3) → нүхний доор ys → хагарлын ирмэг (xScarp, yT)
    const P = []; const x0 = XT + 0.4, y0 = Y0 + 0.3 + 0.4 * Math.tan(32 * D2R); for (let i = 0; i <= 32; i++) { const u = i / 32, x = lerp(x0, xScarp, u); let y; if (x <= xc) { const f = (x - x0) / (xc - x0); y = lerp(y0, ys, Math.sin(f * Math.PI / 2)); } else { const f = (x - xc) / (xScarp - xc); y = lerp(ys, yT, f * f); } P.push([x, y]); }
    const sh = new T.Shape(); sh.moveTo(XT - 0.6, 0); sh.lineTo(XT - 0.6, Y0 + 0.3); sh.lineTo(XT, Y0 + 0.3); sh.lineTo(x0, y0); P.forEach((p) => sh.lineTo(p[0], p[1])); sh.lineTo(xEnd, yT); sh.lineTo(xEnd, 0); sh.closePath();
    swapGeo(stable, new T.ExtrudeGeometry(sh, { depth: DZ, bevelEnabled: false }));
    const m2 = new T.Shape(); m2.moveTo(x0, y0); m2.lineTo(crestX, yT); m2.lineTo(xScarp - 0.04, yT); for (let i = 32; i >= 0; i--) m2.lineTo(P[i][0] - 0.02, P[i][1] + 0.02); m2.closePath();
    swapGeo(mass, new T.ExtrudeGeometry(m2, { depth: DZ * 0.99, bevelEnabled: false }));
    const pa = slipL.geometry.attributes.position; P.forEach((p, i) => pa.setXYZ(i, p[0], p[1], 0)); pa.needsUpdate = true; slipL.computeLineDistances();
    G = { s, yT, xc, ys, P, xScarp, crestX };
    reel.position.set(xc + 0.35, yT, ZF - 0.3); rdr.mesh.position.set(xc + 0.75, yT + 0.45, ZF + 0.05); logger.position.set(xc + 1.0, yT, -0.5); gaugeR.position.set(xEnd - 0.25, yT, 0.7);
    [stM, msM].forEach((m) => m.map.dispose()); const nm = rockMat(S.tex); stable.material = nm; stM.dispose(); stM = nm; const nm2 = rockMat(S.tex); nm2.color = X.col(X.p.site === "dump" ? "#f1d9b0" : "#e8dcc8"); mass.material = nm2; msM.dispose(); msM = nm2;
  }
  const visD = () => 0.35 * (1 - Math.exp(-D / 200)) + D * 0.0002; // харагдах шилжилт (дм)
  function place() {
    const S = site(), s = G.s, d = visD(), dx = -d * cosd(28), dy = -d * sind(28), xc = G.xc, yT = G.yT, za = yT - (S.zs - S.tz / 2) * s, zb = yT - (S.zs + S.tz / 2) * s, yb = yT - S.L * s;
    mg.position.set(dx, dy, 0);
    seg(cas[0], xc, yb, ZF, xc, zb, ZF); seg(cas[1], xc, zb, ZF, xc + dx, za + dy * 0.2, ZF); seg(cas[2], xc + dx, za + dy * 0.2, ZF, xc + dx, yT + 0.25 + dy, ZF);
    const hx = xc - 1.1; head.position.set(hx + dx, yT + dy, ZF);
    S.anc.forEach((z, k) => { const f = Sz(z), y = yT - z * s; ancs[k].position.set(hx + dx * f, y + dy * f, ZF + 0.02); seg(arods[k], hx + dx, yT + dy, ZF + 0.02, hx + dx * f, y + dy * f, ZF + 0.02); });
    const px = xc + 0.75, py = yT - S.zp * s; ptip.position.set(px + dx * Sz(S.zp), py, ZF + 0.02); seg(pcab, px + dx * Sz(S.zp), py + 0.14, ZF + 0.02, xc + 1.0 + dx, yT + dy, ZF + 0.02);
    const hw = py + h * s; wt.visible = h > 0.05; wt.scale.set(3.2, 1, 1); wt.position.set(xc - 0.6, Math.min(yT - 0.05, hw), ZF + 0.012);
    cmA.position.set(G.xScarp + 0.12, yT, 0.4); cmB.position.set(G.xScarp - 0.35 + dx, yT + dy, 0.4); seg(cmR, G.xScarp - 0.35 + dx, yT + dy + 0.15, 0.4, G.xScarp + 0.12, yT + 0.15, 0.4);
    logger.position.set(xc + 1.0 + dx, yT + dy, -0.5);
    let pz = 0; if (sv) { const n = sv.data.n, ri = +X.p.ri; pz = sv.ph === "down" ? sv.f * S.L : sv.ph === "turn" ? S.L : sv.ph === "A0" || sv.ph === "A180" ? Math.max(0, S.L - sv.i * ri) : 0; void n; }
    probe.visible = cable.visible = !!sv; const pyy = yT - pz * s - 0.22, fpx = xc + dx * Sz(pz); probe.position.set(fpx, pyy, ZF + 0.02); seg(cable, fpx, pyy + 0.22, ZF + 0.02, xc + 0.35, yT + 0.45, ZF - 0.1);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Инклинометр: хуримтлагдсан шилжилт", 16, 26, { f: F(24, 800) });
      const S = site(), ser = surveys.slice(-6).map((q, i, a) => { const cu = cumOf(q); return { pts: cu.map((v, k) => [v, k * q.ri]), c: i === a.length - 1 ? "#dc2626" : ["#cbd5e1", "#94a3b8", "#64748b", "#475569", "#334155"][i % 5], w: i === a.length - 1 ? 4 : 2.5 }; });
      const xm = Math.max(5, ...ser.flatMap((q) => q.pts.map((p) => Math.abs(p[0])))) * 1.1;
      gplot(c, 6, 40, W * 0.42, H - 46, ser, { xr: [-xm * 0.15, xm], yr: [0, S.L], flipy: true, xl: "Δ, мм", yl: "Гүн, м", fs: 18, lines: [{ y: S.zs, n: "", c: "#fca5a5" }] });
      txt(c, "Хугацаа: шилжилт, ус, бороо", W * 0.45, 26, { f: F(24, 800) });
      const hs2 = hist.filter((q, i) => i % Math.max(1, Math.floor(hist.length / 200)) === 0).concat([{ t, D, h }]), dm = Math.max(5, D * 1.1), tm = Math.max(30, t);
      gplot(c, W * 0.44, 40, W * 0.56 - 6, H - 46, [{ pts: hs2.map((q) => [q.t, q.D]), c: "#dc2626", w: 3.5 }, { pts: hs2.map((q) => [q.t, q.h / Math.max(1, site().h0 * 2.5) * dm]), c: "#0ea5e9", w: 2.5 }], { xr: [0, tm], yr: [0, dm], xl: "t, хоног", yl: "D, мм", fs: 18,
        under: (sx, sy) => { c.fillStyle = "rgba(37,99,235,.35)"; hist.forEach((q) => { if (q.r > 0.5) { const x = sx(q.t), y0 = sy(dm), hh = Math.min(1, q.r / 60) * (sy(0) - sy(dm)) * 0.35; c.fillRect(x - 1.5, y0, 3, hh); } }); } });
    });
  }
  function chart() {
    const v = X.p.gv, S = site();
    if (v === "prof") { const L = surveys.slice(-7); X.chartCfg({ x: "Хуримтлагдсан шилжилт, мм", y: "Гүн, м (сөрөг)", type: "line", xr: undefined, yr: [-S.L, 0], series: L.map((q) => ({ n: `${q.t} хон${q.fault !== "none" ? " ⚠" : ""}` })), lines: [{ y: -S.zs, n: "", c: "#fca5a5" }] }); L.forEach((q, i) => X.plotSet(i, cumOf(q).map((d, k) => [+d.toFixed(2), -k * q.ri]))); return; }
    if (v === "vel") { const pts = []; for (let i = 7; i < hist.length; i += 1) pts.push([hist[i].t, +((hist[i].D - hist[i - 7].D) / 7).toFixed(3)]); pts.push([t, +vel().toFixed(3)]);
      X.chartCfg({ x: "Хугацаа t, хоног", y: "Хурд v, мм/хон", type: "line", xr: undefined, yr: [0, Math.max(+X.p.thO * 1.3, ...pts.map((p) => p[1])) ], series: [{ n: "v (7 хоногийн дундаж)", c: "#0f172a" }], lines: [{ y: +X.p.thY, n: "шар", c: "#eab308" }, { y: +X.p.thO, n: "улбар шар", c: "#f97316" }, { y: +X.p.thR, n: "улаан", c: "#dc2626" }] }); X.plotSet(0, pts); return; }
    const pts = hist.concat([{ t, D, h }]); X.chartCfg({ x: "Хугацаа t, хоног", y: "D, мм · h, м · бороо, мм/хон", type: "line", xr: undefined, yr: undefined, series: [{ n: "Амсрын шилжилт D, мм", c: "#dc2626" }, { n: "Пьезометрийн өндөр h, м", c: "#0ea5e9" }, { n: "Хур тунадас, мм/хон", c: "#2563eb" }], lines: [] });
    X.plotSet(0, pts.map((q) => [q.t, +q.D.toFixed(2)])); X.plotSet(1, pts.map((q) => [q.t, +q.h.toFixed(2)])); X.plotSet(2, hist.map((q) => [q.t, +(q.r || 0).toFixed(1)]));
  }
  function startSurvey() { if (sv) { holdS = true; return; } sv = { ph: "down", f: 0, i: 0, data: takeSurvey(D, X.p.bias, `${t}|${X.p.bias}`), tt: 0 }; holdS = true; X.step(1); }
  function finishSurvey() {
    const s = sv.data; surveys.push(s); sv = null; X.clearRows(); const cu = cumOf(s), ri = s.ri, bcs = base.cs;
    for (let i = 0; i < s.n; i++) X.row([`${s.t} хон`, ((i + 1) * ri).toFixed(1), String(s.A0[i]), String(s.A1[i]), String(s.cs[i]) + (Math.abs(s.cs[i] - bcs[i]) > 10 ? " ⚠" : ""), (s.dev[i] - base.dev[i]).toFixed(2), cu[i].toFixed(2)]);
    const z = shearZone(s), csd = mean(s.cs) - mean(bcs); X.step(2); X.setParam("gv", "prof"); chart(); drawBoard();
    X.note(Math.abs(csd) > 10 ? `Checksum ${csd > 0 ? "+" : ""}${csd.toFixed(0)}-аар өөрчлөгдсөн — зондын bias шилжсэн! Профайл хазайсан (нугаралгүй) байна — дахин хэмжинэ` : `Гулсалтын бүс ≈ ${z.z.toFixed(1)} м (зузаан ${z.th.toFixed(1)} м), амсар ${z.top.toFixed(1)} мм`, Math.abs(csd) > 10);
  }
  const I = {
    title: "Геотехникийн мониторинг: экстензометр, инклинометр, пьезометр, конвергенцийн хэмжилт — уншилт, боловсруулалт, дохиоллын түвшин",
    goal: "Налуу/малталтад суурилуулсан <b>олон цэгт цооногийн экстензометр, инклинометр, чичиргээт утсан пьезометр, хагарал хэмжигч, анкерын ачаалал мэдрэгч</b>-ийн уншилтыг авч инженерийн нэгжид шилжүүлэх; инклинометрийн хуримтлагдсан шилжилтийн профайлаас <b>гулсалтын гадаргын гүн</b>-ийг, экстензометрээс салалтын бүсийг тодорхойлох; хур тунадас–усны даралт–шилжилтийн хурдны уялдааг шинжилж <b>дохиоллын түвшин (TARP)</b> тогтоон арга хэмжээ авах.",
    kit: ["Инклинометрийн зонд (0.5 м суурь, MEMS), ховилт яндан, кабелийн ороомог, уншигч", "MPBX экстензометр (3–6 анкер), гүн хэмжигч/шилжилтийн мэдрэгч", "Чичиргээт утсан пьезометр + уншигч", "Хагарал хэмжигч, конвергенцийн тууз", "Анкерын ачааллын мэдрэгч", "Бүртгэгч (datalogger), бороо хэмжигч"],
    theory: "<p><b>Инклинометр:</b> алхам бүрийн хазайлт d<sub>i</sub> = L·sin θ<sub>i</sub> (L = 0.5 м); A0/A180 хоёр явалт: уншилт = (A0 − A180)/2 нь зондын bias-ийг хасна; checksum = A0 + A180 ≈ const (чанарын шалгуур). Ёроолыг тогтвортой гэж үзээд хуримтлагдсан шилжилт Δ(z) = Σ(d<sub>i,одоо</sub> − d<sub>i,анх</sub>); шилжилт төвлөрсөн гүний завсар — гулсалтын бүс; хурд мм/хон. Уншилт R = 25000·sin θ.</p>" +
      "<p><b>Экстензометр (MPBX):</b> толгой ба z<sub>k</sub> гүний анкеруудын харьцангуй шилжилт; анкер хоорондын деформаци ε = (Δ<sub>k</sub> − Δ<sub>k+1</sub>)/(z<sub>k+1</sub> − z<sub>k</sub>); хамгийн гүн анкерыг тогтвортой гэж үзнэ.</p>" +
      "<p><b>Чичиргээт утас:</b> P = G·(R₀ − R₁) + K·(T₁ − T₀), R = f²/1000 (digit), барометрийн засвар; даралтын өндөр h = P/γ<sub>w</sub> + z<sub>tip</sub>; нүх сүвийн даралтын харьцаа r<sub>u</sub> = u/(γ·z).</p>" +
      "<p><b>Хагарал хэмжигч, конвергенц:</b> Δ = L<sub>одоо</sub> − L₀ (температурын засвар α·L·ΔT). Анкерын ачаалал түгжсэн утгатай харьцуулна (алдагдал/өсөлт %). Хандлага: хурд v, хурдатгал; хур тунадастай хоцрогдсон уялдаа; улирлын/дулааны шуугиан.</p>" +
      "<p><b>TARP</b> (жишээ): ногоон &lt; 0.5 мм/хон; шар 0.5–2 (хянах, давтамж нэмэх); улбар шар 2–10 (нэвтрэлт хязгаарлах, ус зайлуулах); улаан &gt; 10 мм/хон эсвэл хурдсаж байгаа (нүүлгэн шилжүүлэх). Нарийвчлал: инклинометр ±2–6 мм/30 м, MPBX ±0.1 мм, VW ±0.1 % FS.</p>",
    safety: "Багаж уншихдаа нуралтын аюултай бүсэд хамгийн богино хугацаанд, ажиглагчтай ажиллах; улаан түвшинд зөвхөн алсын уншилт; цооногийн амыг таглах; өндөрт ажиллах хамгаалалт.",
    steps: ["Багаж бүрийн анхны (суурь) уншилтыг шалгана", "Инклинометрийн зондыг ёроолоос 0.5 м алхмаар татаж A0, A180 уншилт авна", "Хуримтлагдсан шилжилтийн профайл байгуулж гулсалтын гүнийг тогтооно", "Экстензометр, пьезометр, хагарал хэмжигчийг уншиж нэгжид шилжүүлнэ", "Хугацааны цуваа, хурдыг хур тунадастай харьцуулна", "Дохиоллын түвшинг үнэлж арга хэмжээг сонгоно"],
    params: [
      { k: "site", n: "Объект", opts: Object.entries(MSITE).map(([k, v]) => [k, v.n]), v: "pit" },
      { k: "scn", n: "Хувилбар", opts: Object.entries(MSCN).map(([k, v]) => [k, v[0]]), v: "rain" },
      { k: "dt", n: "Хугацааны алхам", u: "хон", min: 1, max: 30, step: 1, v: 7 },
      { k: "ri", n: "Уншилтын алхам", opts: [["0.5", "0.5 м"], ["1", "1 м"]], v: "0.5" },
      { k: "rain", n: "Аадар бороо (дараагийн алхамд)", bool: true, v: false },
      { k: "drn", n: "Ус зайлуулах арга хэмжээ", bool: true, v: false },
      { k: "bias", n: "Зондын алдаа", opts: [["none", "Алдаагүй"], ["shift", "Bias шилжилт (A0 ↔ A180 хооронд)"], ["twist", "Яндан мушгирсан"]], v: "none" },
      { k: "msr", n: "Арга хэмжээ", opts: [["unload", "Оройг буулгах (ачаалал бууруулах)"], ["anchor", "Анкержуулах"], ["drain", "Ус зайлуулах цооног"]], v: "drain" },
      { k: "thY", n: "TARP шар", u: "мм/хон", min: 0.1, max: 2, step: 0.1, v: 0.5 },
      { k: "thO", n: "TARP улбар шар", u: "мм/хон", min: 1, max: 10, step: 0.5, v: 2 },
      { k: "thR", n: "TARP улаан", u: "мм/хон", min: 5, max: 30, step: 1, v: 10 },
      { k: "gv", n: "График", opts: [["prof", "Инклинометрийн профайл"], ["time", "Хугацааны цуваа"], ["vel", "Хурд ба TARP"]], v: "time" },
    ],
    actions: [{ k: "surv", n: "Инклинометр хэмжих (дарж байх)", hold: true, pri: true, icon: "search" }, { k: "mpbx", n: "MPBX унших", icon: "board" }, { k: "piezo", n: "Пьезометр унших", icon: "drop" }, { k: "adv", n: "Хугацаа урагшлуулах", icon: "timer" },
      { k: "meas", n: "Арга хэмжээ авах", icon: "check" }, { k: "alarm", n: "Дохиоллын түвшин тогтоох", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа t, хоног", y: "D, мм", type: "line", series: [{ n: "Амсрын шилжилт D, мм", c: "#dc2626" }] },
    cols: ["Огноо", "Гүн, м", "A0", "A180", "Checksum", "Шилжилт, мм", "Хуримтлагдсан, мм"],
    view: { pos: [0.9, 6.3, 14.6], target: [0.3, 2.3, -0.5] },
    reset() {
      t = 0; D = 0; h = site().h0; hist = []; meas = { unload: false, anchor: false, tA: null }; rainQ = 0; surveys = []; sv = null; holdS = false; alarm = 0; anim = null; lastRead = {};
      base = takeSurvey(0, "none", "base"); surveys.push(base); build(); place(); chart(); drawBoard(); X.clearRows(); X.result(null); X.step(0);
    },
    onParam(k) {
      if (k === "gv") { chart(); return; }
      if (k === "site" || k === "scn" || k === "ri") { I.reset(); return; }
      if (k.startsWith("th")) { chart(); return; }
      if (k === "rain" && X.p.rain) X.note("Аадар бороо дараагийн хугацааны алхамд орно");
    },
    onAction(k, down) {
      if (k === "surv") { if (down) startSurvey(); else holdS = false; return; }
      if (sv) { X.note("Инклинометрийн хэмжилт дуусаагүй", true); return; }
      if (anim) return;
      if (k === "adv") { const n = +X.p.dt; if (X.p.rain) rainQ = 2; anim = { t: 0, n, done: 0 }; rainG.visible = !!X.p.rain; X.step(4); }
      else if (k === "mpbx") { const m = mpbx(), str = m.map((a, i) => i < m.length - 1 ? (a.d - m[i + 1].d) / ((m[i + 1].z - a.z) * 1000) * 1e6 : null); lastRead.mp = { t, m, str };
        X.note("MPBX: " + m.map((a) => `${a.z} м: ${a.d.toFixed(1)} мм`).join(" · ")); X.step(3); }
      else if (k === "piezo") { const p = piezo(); lastRead.pz = { t, p }; X.note(`VW: f = ${p.f.toFixed(1)} Гц, R₁ = ${p.R1.toFixed(0)} digit, T = ${p.T1.toFixed(1)}°C → P = ${p.P.toFixed(1)} кПа, h = ${p.hTip.toFixed(2)} м (үзүүрээс дээш), ru = ${p.ru.toFixed(3)}`); X.step(3); }
      else if (k === "meas") { const m = X.p.msr; if (m === "drain") { X.setParam("drn", true); } else meas[m] = true; meas.tA = t; X.note(`Арга хэмжээ (${t} хон): ${{ unload: "оройг буулгав", anchor: "анкержуулав", drain: "ус зайлуулах цооног өрөмдөв" }[m]} — хугацаа урагшлуулж үр дүнг шалгана`); X.step(5); }
      else if (k === "alarm") { alarm = (alarm + 1) % 4; const r = tarp(); X.note(`Сонгосон түвшин: ${TARPN[alarm]} · зөвлөх: ${TARPN[r.L]}${alarm === r.L ? " ✓" : alarm < r.L ? " — хэт бага үнэлэв!" : " — хэт өндөр (зардал)"}`, alarm < r.L); X.step(5); }
      else if (k === "rec") { const z = surveys.length > 1 ? shearZone(surveys[surveys.length - 1]) : null, r = tarp(), p = piezo();
        X.result(`<b>${t} дахь хоног:</b> амсрын шилжилт ${D.toFixed(1)} мм, хурд ${r.v.toFixed(2)} мм/хон${r.acc ? " (хурдсаж байна)" : ""}; гулсалтын бүс ${z ? z.z.toFixed(1) + " м" : "—"}; пьезометр h = ${p.hTip.toFixed(2)} м, ru = ${p.ru.toFixed(3)} → зөвлөх TARP: <b style="color:${TARPC[r.L]}">${TARPN[r.L]}</b>, сонгосон: ${TARPN[alarm]}.`); X.step(5); }
    },
    tick(dt) {
      if (sv && holdS) {
        const S = site(), n = sv.data.n; sv.tt += dt;
        if (sv.ph === "down") { sv.f = Math.min(1, sv.f + dt / 1.5); if (sv.f >= 1) { sv.ph = "A0"; sv.i = 0; } }
        else if (sv.ph === "A0" || sv.ph === "A180") { sv.i = Math.min(n, sv.i + dt * 24); if (sv.i >= n) { if (sv.ph === "A0") { sv.ph = "turn"; sv.f = 0; } else finishSurvey(); } }
        else if (sv.ph === "turn") { sv.f += dt; if (sv.f >= 0.8) { sv.ph = "A180"; sv.i = 0; } }
        if (sv) { const k = Math.min(n - 1, Math.floor(sv.i)), ri = +X.p.ri; setS(rdr, sv.ph === "down" ? ["ЗОНД ↓", `${(sv.f * S.L).toFixed(1)} м`] : sv.ph === "turn" ? ["180° ЭРГҮҮЛ", "A180 явалт"] : [`${sv.ph} ${((n - k) * ri).toFixed(1)} м`, `${sv.ph === "A0" ? sv.data.A0[n - 1 - k] : sv.data.A1[n - 1 - k]}`]); rl.rotation.z += dt * 4; }
      }
      if (anim) { anim.t += dt; const want = Math.min(anim.n, Math.floor(anim.t / 1.6 * anim.n) + 1); while (anim.done < want) { stepDay(); anim.done++; }
        drops.forEach((d) => { d.y -= dt * 7; if (d.y < 0.3) d.y = 6.5; d.m.position.set(d.x, d.y, d.z); });
        if (anim.done >= anim.n) { anim = null; rainG.visible = false; if (X.p.rain) X.setParam("rain", false); chart(); drawBoard(); const r = tarp(); tarpL.material.color.copy(X.col(TARPC[r.L])); tarpL.material.emissive.copy(X.col(TARPC[r.L]));
          X.note(`t = ${t} хон: D = ${D.toFixed(1)} мм, v = ${r.v.toFixed(2)} мм/хон → ${TARPN[r.L]}${r.acc ? " (хурдсаж байна)" : ""}`, r.L >= 2); }
        else if (Math.floor(anim.t * 6) !== Math.floor((anim.t - dt) * 6)) { chart(); drawBoard(); } }
      place();
      const r = tarp(); setL(lblM, `t = ${t} хон · D = ${D.toFixed(1)} мм · v = ${r.v.toFixed(2)} мм/хон · ${TARPN[r.L]}${sv ? ` · зонд ${sv.ph}` : ""}`);
      if (!sv) setS(rdr, [`t ${t} хон`, `v ${r.v.toFixed(2)}`]);
    },
    read() {
      const S = site(), last = surveys[surveys.length - 1], z = surveys.length > 1 ? shearZone(last) : null, r = tarp(), p = piezo(), cm = crack(), lc = lcell(), mp = lastRead.mp, csd = last ? mean(last.cs) - mean(base.cs) : 0;
      const k = sv ? Math.min(sv.data.n - 1, Math.floor(sv.i)) : null;
      return [["Зонд: уншилт / checksum", sv && k != null && sv.ph !== "down" ? `${sv.data.A0[sv.data.n - 1 - k]} / ${sv.ph === "A180" ? sv.data.cs[sv.data.n - 1 - k] : "—"}` : last && last !== base ? `checksum Δ ${csd.toFixed(0)} ${Math.abs(csd) > 10 ? "⚠ bias" : "✓"}` : "—"],
        ["Гулсалтын бүсийн гүн / зузаан", z ? `${z.z.toFixed(1)} / ${z.th.toFixed(1)}` : "—", z ? "м" : ""], ["Амсрын шилжилт (инклинометр)", z ? z.top.toFixed(1) : "—", z ? "мм" : ""], ["Хурд v (7 хон)", r.v.toFixed(3), "мм/хон"],
        ["MPBX (амсар–анкер)", mp ? mp.m.map((a) => a.d.toFixed(1)).join(" · ") : "—", mp ? "мм" : ""], ["Анкер хоорондын ε (− суналт)", mp ? mp.str.slice(0, -1).map((v) => Number.isFinite(v) ? v.toFixed(0) : "—").join(" · ") : "—", mp ? "µε" : ""],
        ["Пьезометр h (үзүүрээс) / ru", `${p.hTip.toFixed(2)} м / ${p.ru.toFixed(3)}`], ["Хагарал хэмжигч", cm.d.toFixed(2), "мм"], ["Анкерын ачаалал", `${lc.P.toFixed(0)} кН (${((lc.P / lc.L0 - 1) * 100).toFixed(1)} %)`],
        ["TARP зөвлөх / сонгосон", `${TARPN[r.L]}${r.acc ? " ↑" : ""} / ${TARPN[alarm]} ${alarm === r.L ? "✓" : "✗"}`], ["Хугацаа", t, "хон"]];
    },
    busy: () => !!sv || !!anim,
    snap: () => ({ t, alarm, meas, surveys: surveys.slice(1).map((q) => ({ t: q.t, fault: q.fault })), drn: !!X.p.drn }),
    load(s) {
      if (!s) return; const tgt = +s.t || 0, svs = Array.isArray(s.surveys) ? s.surveys : []; t = 0; D = 0; h = site().h0; hist = []; meas = { unload: false, anchor: false, tA: null }; surveys = [base]; sv = null;
      const evs = svs.slice().sort((a, b) => a.t - b.t); let j = 0; while (t < tgt) { while (j < evs.length && evs[j].t <= t) { if (evs[j].t === t) surveys.push(takeSurvey(D, evs[j].fault, `${t}|${evs[j].fault}`)); j++; } if (s.meas && s.meas.tA != null && t === s.meas.tA) { meas.unload = !!s.meas.unload; meas.anchor = !!s.meas.anchor; meas.tA = s.meas.tA; } stepDay(); }
      while (j < evs.length) { surveys.push(takeSurvey(D, evs[j].fault, `${evs[j].t}|${evs[j].fault}`)); j++; } alarm = +s.alarm || 0; place(); chart(); drawBoard();
    },
    dispose() {},
  };
  let alarm = 0, anim = null, lastRead = {};
  shadow(reel); shadow(logger); shadow(gaugeR);
  return I;
};

/* @@MODES@@ */

/* ======================= бүртгэл ======================= */
SG.sim("rock", (X, mode) => (RK[mode] || RK.triax)(X));
})();
