/* surgalt.mn — лабораторийн хөдөлгүүр «mproc»: эрдэс баяжуулалт (их сургуулийн уул уурхайн / баяжуулалтын хөтөлбөр).
   crush   — хацарт бутлуур (CSS/OSS, Уайтены ангилал-бутлалтын загвар, F80/P80, бутлалтын зэрэг, Тaггарт, Бонд, барих өнцөг)
   mill    — бөмбөлөгт тээрэм (эгзэгтэй хурд, цэнэгийн кинематик, популяцийн балансын кинетик, Бондын битүү мөчлөг, W_i)
   cyclone — гидроциклон (Плиттийн загвар, ялгах муруй, d50c, m, R_f, olson урсгал, тээрэмтэй битүү мөчлөг)
   grav    — гравитацын баяжуулалт (CC, Стокс/Ньютон, сэгсрэх ширээ/отсадк/шураг/тогоо/төвөөс зугтах, гарц–агуулга–авалт)
   dms     — нүүрсний хөвүүлэх-живүүлэх шинжилгээ, баяжигдах чанарын муруй, NGM, Тромпын муруй, E_p, органик үр ашиг
   mag     — соронзон баяжуулалт (Дэвисийн хоолой, LIMS/WHIMS, чөлөөлөгдөлт, агуулга–нунтаглалт)
   cyan    — алтны цианжуулалт (bottle roll, Эльснер, Хабаши, HCN/pH, AgNO₃ титрлэлт, нүүрсэнд шингээлт, CIP)
   conc    — баяжмалын чанар (чийг, урсах ширээ, TML, иодометр, XRF, NSR, оновчтой агуулга)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Хэмжилтийн шуугиан нь үртэй (seed) — хамтрагчид ижил үр дүн харна.
   Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GW = 9.81, GAMW = 9.81;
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
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs}) → {sx, sy, X0, Y0, pw, ph}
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
  const xt = o.xt || (o.logx ? [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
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
// индикатор (цагны төрлийн): {g, set(мм)} — нүүр +z тийш, нүүрний төв нь g-ийн эх, иш доош
function dial(X, o = {}) {
  const r = o.r || 0.3, g = new T.Group(), rev = o.rev || 1, sl = o.stem ?? 0.35;
  const body = X.cyl(r, r, 0.13, o.body || "#dfe3e8", { m: 0.65, r: 0.3, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.065; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.022, 8, 36), X.mat("#b8bfc8", { m: 0.85, r: 0.25 })); bez.position.z = 0.066; g.add(bez);
  const [cv, c] = canvas(256, 256);
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  for (let i = 0; i < 100; i++) { const a = i / 100 * TAU, l = i % 10 === 0 ? 22 : i % 5 === 0 ? 15 : 9; c.strokeStyle = "#111827"; c.lineWidth = i % 10 === 0 ? 3 : 1.6; c.beginPath(); c.moveTo(Math.sin(a) * 118, -Math.cos(a) * 118); c.lineTo(Math.sin(a) * (118 - l), -Math.cos(a) * (118 - l)); c.stroke(); }
  c.font = F(19, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.fillText(String(i * 10), Math.sin(a) * 82, -Math.cos(a) * 82); }
  c.strokeStyle = "#64748b"; c.lineWidth = 1.5; c.beginPath(); c.arc(0, -48, 22, 0, TAU); c.stroke();
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.moveTo(Math.sin(a) * 22, -48 - Math.cos(a) * 22); c.lineTo(Math.sin(a) * 17, -48 - Math.cos(a) * 17); c.stroke(); }
  c.font = F(13, 700); c.fillStyle = "#475569"; c.fillText(o.div || "0.01 мм", 0, 40);
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.067; g.add(face);
  const ng = new T.BoxGeometry(0.014, r * 0.84, 0.006); ng.translate(0, r * 0.84 / 2 - r * 0.14, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.074; g.add(needle);
  const sg = new T.BoxGeometry(0.01, r * 0.16, 0.004); sg.translate(0, r * 0.08, 0);
  const sub = new T.Mesh(sg, X.mat("#111827")); sub.position.set(0, r * 0.35, 0.071); g.add(sub);
  const hub = X.cyl(0.022, 0.022, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.068; g.add(hub);
  const stem = X.cyl(0.035, 0.035, sl, "#c7ccd4", { m: 0.85, r: 0.25 }); stem.position.y = -r - sl + 0.02; g.add(stem);
  const tip = X.cyl(0.016, 0.016, 0.22, "#9ca3af", { m: 0.85, r: 0.25 }); tip.position.y = -r - sl - 0.2; g.add(tip);
  const cap = X.cyl(0.028, 0.028, 0.1, "#c7ccd4", { m: 0.85 }); cap.position.y = r - 0.02; g.add(cap);
  return { g, needle, set(mm) { const v = fin(mm); needle.rotation.z = -(v / rev) * TAU; sub.rotation.z = -(v / (rev * 10)) * TAU; }, tipY: -r - sl - 0.2 };
}
// I-хэлбэрийн ган дам нуруу (урт x тэнхлэгийн дагуу), суурь y=0
function ibeam(X, len, h, b, c = "#3b5b7a") {
  const g = new T.Group(), tf = Math.max(0.03, h * 0.08), tw = Math.max(0.02, b * 0.12), m = X.mat(c, { m: 0.55, r: 0.45 });
  const f1 = new T.Mesh(new T.BoxGeometry(len, tf, b), m); f1.position.y = tf / 2; g.add(f1);
  const f2 = new T.Mesh(new T.BoxGeometry(len, tf, b), m); f2.position.y = h - tf / 2; g.add(f2);
  const wb = new T.Mesh(new T.BoxGeometry(len, h - 2 * tf, tw), m); wb.position.y = h / 2; g.add(wb);
  return g;
}
// хүч / ачааллын сум (доош чиглэсэн), суурь нь y=0 дээр үзүүртэй
function arrow(X, len, c = "#dc2626", r = 0.06) {
  const g = new T.Group(), m = X.mat(c, { r: 0.4 });
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, len, 12), m); sh.position.y = r * 3 + len / 2; g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, r * 6, 16), m); hd.rotation.x = Math.PI; hd.position.y = r * 3; g.add(hd);
  return g;
}

const setS = (scr, lines) => { const key = lines.join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
// үртэй санамсаргүй тоо (mulberry32): хэмжилтийн шуугианыг хамтрагчид ижлээр давтана
function rng(seed) {
  let a = (seed >>> 0) || 1;
  const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { u, g: () => { let x = 0; while (!x) x = u(); return Math.sqrt(-2 * Math.log(x)) * Math.cos(TAU * u()); } };
}
const newSeed = () => 1 + (Math.random() * 2e9 | 0);
function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); }
const ncdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
// Розин–Раммлер: x80-д 80 % нэвтэрнэ → нэвтрэлт, %
const rrPass = (x, x80, n) => 100 * (1 - Math.exp(-Math.log(5) * Math.pow(Math.max(0, x) / x80, n)));
// хуримтлагдсан нэвтрэлтийн цэгүүдээс (x өсөхөөр, %) p % тохирох хэмжээ — лог-шугаман интерполяц
function sizeAt(pts, p) {
  if (!pts.length) return NaN; if (p <= pts[0][1]) return pts[0][0];
  for (let i = 1; i < pts.length; i++) if (pts[i][1] >= p) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const u = y1 > y0 ? (p - y0) / (y1 - y0) : 0; return Math.exp(lerp(Math.log(x0), Math.log(x1), u)); }
  return pts[pts.length - 1][0];
}
// x-ээр хоёр массивыг шугаман интерполяц (xs өсөхөөр)
function interp(xs, ys, x) { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / ((xs[i] - xs[i - 1]) || 1)); return ys[ys.length - 1]; }
// Бондын томьёо (мкм): W = 10·Wi·(1/√P − 1/√F), кВт·ц/т
const bondW = (Wi, P, F) => 10 * Wi * (1 / Math.sqrt(Math.max(1, P)) - 1 / Math.sqrt(Math.max(1, F)));
// instanced бөөмс: {im, set(i, x,y,z, s, rx, ry, rz), hide(i), done()}
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _sv = T ? new T.Vector3() : null, _pv = T ? new T.Vector3() : null, _eu = T ? new T.Euler() : null, _cc = T ? new T.Color() : null;
function swarm(X, geo, m, n) {
  const im = new T.InstancedMesh(geo, m, n); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = true;
  const S = { im, n,
    set(i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0, sy) { _pv.set(x, y, z); _eu.set(rx, ry, rz); _q.setFromEuler(_eu); _sv.set(s, sy ?? s, s); _m4.compose(_pv, _q, _sv); im.setMatrixAt(i, _m4); },
    hide(i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); },
    color(i, hex) { im.setColorAt(i, _cc.copy(X.col(hex))); if (im.instanceColor) im.instanceColor.needsUpdate = true; },
    done() { im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) S.hide(i); S.done(); return S;
}
// заагчтай манометр / хэмжүүр: {g, set(v)} — нүүр +z, 270° хуваарь
function gauge(X, o = {}) {
  const r = o.r || 0.3, mx = o.max || 100, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#c9ced6", { m: 0.75, r: 0.3, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const A0 = -0.75 * Math.PI, A1 = 0.75 * Math.PI, nT = o.ticks || 10;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 104, A0 + (o.red / mx) * (A1 - A0) - Math.PI / 2, A1 - Math.PI / 2); c.stroke(); }
  for (let i = 0; i <= nT * 5; i++) { const a = lerp(A0, A1, i / (nT * 5)), l = i % 5 ? 9 : 20; c.strokeStyle = "#111827"; c.lineWidth = i % 5 ? 1.6 : 3; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(20, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= nT; i += 2) { const a = lerp(A0, A1, i / nT); c.fillText(String(+(mx * i / nT).toPrecision(3)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(18, 700); c.fillStyle = "#475569"; c.fillText(o.unit || "", 0, 50);
  const face = new T.Mesh(new T.CircleGeometry(r * 0.94, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.062; g.add(face);
  const ng = new T.BoxGeometry(0.016, r * 0.8, 0.006); ng.translate(0, r * 0.32, 0);
  const nd = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); nd.position.z = 0.07; g.add(nd);
  return { g, set(v) { nd.rotation.z = -lerp(A0, A1, clamp(fin(v) / mx, 0, 1.02)); } };
}
// жижиг дэлгэцтэй хэмжих хэрэгсэл: {g, scr}
function meter(X, w, h, d, label, o = {}) { const dv = X.device({ w, h, d, color: o.color || "#e9edf3", screen: { w: w * 0.84, h: h * 0.42, y: h * 0.66, bg: o.bg || "#06140d", fg: o.fg, px: o.px || 360 }, label, labelY: h * 0.2 }); return dv; }
// ачааны вагон (тээврийн дүрс)
function wagon(X, c = "#7c2d12") { const g = new T.Group(); const b = X.rbox(2.2, 0.7, 0.9, 0.05, c, { r: 0.6 }); b.position.y = 0.22; g.add(b); [-0.7, 0.7].forEach((x) => [-0.42, 0.42].forEach((z) => { const w = X.cyl(0.16, 0.16, 0.08, "#1f2937", { m: 0.6 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.16, z); g.add(w); })); return g; }
const CHV = (X, opts, v) => ({ k: "chv", n: "График", opts, v });

const MP = {};

/* ======================= crush — хацарт бутлуур ======================= */
MP.crush = (X) => {
  const OR = {
    cu: { n: "Зэсийн порфирын хүдэр", Wi: 13.5, SG: 2.7, mf: 0.75, phi: 0.35, flaky: 0.1, mu: 0.24, c: "#8a8178", c2: "#5f7a5a" },
    ls: { n: "Шохойн чулуу", Wi: 11.0, SG: 2.66, mf: 0.8, phi: 0.42, flaky: 0.05, mu: 0.26, c: "#cfc8b8", c2: "#b8b09c" },
    gr: { n: "Боржин", Wi: 15.0, SG: 2.65, mf: 0.7, phi: 0.3, flaky: 0.15, mu: 0.22, c: "#b9a6a0", c2: "#6b6460" },
    fe: { n: "Төмрийн хүдэр (магнетит)", Wi: 16.0, SG: 3.6, mf: 0.7, phi: 0.3, flaky: 0.25, mu: 0.21, c: "#4b4f57", c2: "#2b2f36" },
    coal: { n: "Нүүрс", Wi: 12.0, SG: 1.4, mf: 0.85, phi: 0.5, flaky: 0.3, mu: 0.3, c: "#26262a", c2: "#3f3f46" },
  };
  const ore = () => OR[X.p.ore] || OR.cu;
  // шигшүүрийн √2 цуваа (мм) — ангийн дээд хил
  const SZ = []; for (let s = 128; s > 0.06; s /= Math.SQRT2) SZ.push(+s.toPrecision(4));
  const NC = SZ.length; // NC − 1 анги + тавиур
  const SIEVES = [125, 100, 75, 63, 50, 37.5, 25, 19, 12.5, 9.5, 6.3, 4.75, 2, 1, 0.5];
  const GAPE = 100, LEN = 150, H = 220; // мм: амсар, амсрын урт, камерын өндөр
  const CX = -2.6, YB = 1.45, FJ = CX - 0.5; // бутлуурын төв, камерын ёроол (дм), суурин хацрын нүүр

  /* ---- 3D: бутлуур ---- */
  const steel = "#5b6b7d", dark = "#2f3740";
  X.add(X.rbox(3.4, 0.25, 2.6, 0.05, "#3a4654", { m: 0.4, r: 0.5 }), CX + 0.6, 0, 0);
  [[-0.9, -1.0], [-0.9, 1.0], [2.1, -1.0], [2.1, 1.0]].forEach(([dx, dz]) => X.add(X.box(0.22, 1.0, 0.22, "#3a4654", { m: 0.4 }), CX + dx, 0.2, dz));
  const deck = X.add(X.box(3.6, 0.12, 2.4, steel, { m: 0.5, r: 0.45 }), CX + 0.6, 1.18, 0);
  const cheekB = X.add(X.box(3.2, 2.6, 0.16, steel, { m: 0.55, r: 0.4 }), CX + 0.6, 1.3, -0.62);
  const cheekF = X.add(X.box(3.2, 2.6, 0.16, own(X, "#9fb3c8", { op: 0.22, r: 0.1 })), CX + 0.6, 1.3, 0.62); cheekF.renderOrder = 2;
  X.tag(cheekF, "Хажуугийн хацар (харагдацын тулд тунгалаг) — камер, хөдлөх хацар, тулгуур хавтан харагдана");
  X.tag(cheekB, "Лабораторийн хацарт бутлуур: амсар 100 × 150 мм");
  const fixJ = X.add(X.box(0.22, 2.3, 1.08, "#6b7280", { m: 0.65, r: 0.35 }), FJ - 0.11, YB - 0.1, 0);
  for (let i = 0; i < 7; i++) X.add(X.box(0.05, 2.25, 0.06, "#4b5563", { m: 0.6 }), FJ + 0.02, YB - 0.08, -0.45 + i * 0.15);
  X.tag(fixJ, "Суурин хацар (марганцлаг ган, хавиргатай)");
  const PIV = [FJ + 1.18, YB + 2.35]; // хазгай голын төв
  const mj = new T.Group(); X.add(mj, PIV[0], PIV[1], 0);
  const mjb = X.box(0.26, 2.55, 1.08, "#7b8794", { m: 0.65, r: 0.35 }); mjb.position.set(0.02, -2.5, 0); mj.add(mjb);
  for (let i = 0; i < 7; i++) { const r = X.box(0.05, 2.4, 0.06, "#4b5563", { m: 0.6 }); r.position.set(-0.12, -2.45, -0.45 + i * 0.15); mj.add(r); }
  const hub = X.cyl(0.24, 0.24, 1.3, "#94a3b8", { m: 0.8, r: 0.3 }); hub.rotation.x = Math.PI / 2; hub.position.z = -0.65; mj.add(hub);
  X.tag(mjb, "Хөдлөх хацар (питман) — хазгай голоор хөдөлж, доод үзүүр нь «throw» далайцаар савлана");
  const shaft = X.cyl(0.07, 0.07, 2.4, "#cbd5e1", { m: 0.9, r: 0.2 }); shaft.rotation.x = Math.PI / 2; X.add(shaft, PIV[0], PIV[1], -1.2);
  const fw = [[-1, 0.8], [1, 0.42]].map(([s, r]) => { const g = new T.Group(); X.add(g, PIV[0], PIV[1], s * 0.98); const d = X.cyl(r, r, 0.14, s < 0 ? "#334155" : "#475569", { m: 0.6, r: 0.4, seg: 40 }); d.rotation.x = Math.PI / 2; d.position.z = -0.07; g.add(d);
    for (let k = 0; k < 4; k++) { const sp = X.box(0.1, 2 * r - 0.2, 0.05, "#94a3b8", { m: 0.6 }); sp.position.set(0, -(r - 0.1), s * 0.02); sp.rotation.z = k * Math.PI / 4; g.add(sp); } return g; });
  X.tag(fw[0], "Нисдэг дугуй — инерцээр бутлалтын цохилтын ачааллыг тэгшилнэ");
  const toggle = X.add(rod(X, 0.06, "#a3a3a3", { m: 0.8 }), 0, 0, 0); toggle.scale.x = 2.4; toggle.scale.z = 9;
  X.tag(toggle, "Тулгуур (toggle) хавтан — хэт ачаалалд хугарч бутлуурыг хамгаална");
  const tseat = X.add(X.box(0.3, 0.5, 1.0, dark, { m: 0.5 }), CX + 2.1, YB - 0.45, 0);
  const wedge = X.add(X.box(0.18, 0.36, 0.9, "#b45309", { m: 0.4 }), CX + 2.35, YB - 0.4, 0); X.tag(wedge, "Завсар тохируулах жийрэг (shim)");
  void tseat;
  const motor = X.add(X.cyl(0.34, 0.34, 0.9, "#1d4ed8", { r: 0.4, m: 0.3 }), CX + 2.9, 0.6, -0.55); motor.rotation.x = Math.PI / 2;
  const belt = X.add(rod(X, 0.035, "#111827", { r: 0.8 }), 0, 0, 0); seg(belt, CX + 2.9, 0.6, -1.0, PIV[0] + 0.2, PIV[1] - 0.6, -1.0);
  X.tag(motor, "Цахилгаан хөдөлгүүр 3 кВт, шаантаг оосор");
  // тэжээх бункер
  const hop = X.add(X.lathe([[0.5, 0], [0.52, 0.02], [0.95, 0.75], [0.97, 0.78]], own(X, "#8b97a6", { m: 0.55, r: 0.4, side: 1 }), { seg: 4 }), FJ + 0.5, YB + 2.4, 0); hop.rotation.y = Math.PI / 4;
  X.tag(hop, "Тэжээх бункер (тоос сорогчтой)");
  // бүтээгдэхүүний тавиур ба овоолго
  const tray = X.add(X.box(1.6, 0.14, 1.3, "#9ca3af", { m: 0.6, r: 0.4 }), FJ + 0.55, 0.25, 0);
  const pileM = own(X, "#8a8178", { r: 0.95, flat: true }), pile = new T.Mesh(new T.ConeGeometry(0.6, 0.4, 9, 1), pileM); pile.position.set(FJ + 0.55, 0.39, 0); X.g.add(pile); pile.visible = false;
  X.tag(tray, "Бүтээгдэхүүний тавиур");
  // бөөмс
  const geoL = new T.DodecahedronGeometry(0.5, 0), lumpM = own(X, "#8a8178", { r: 0.85, flat: true });
  const NP = 46, SW = swarm(X, geoL, lumpM, NP); X.g.add(SW.im);
  const PT = Array.from({ length: NP }, (_, i) => ({ on: false, x: 0, y: 0, z: 0, s0: 0.3, vy: 0, ph: i * 1.7 }));
  // хар тугалган хэмжүүр
  const slug = X.add(X.cyl(0.08, 0.08, 0.35, "#71717a", { m: 0.7, r: 0.35 }), CX + 1.4, 1.3, 1.15); X.tag(slug, "Хар тугалган хэмжүүр — завсраар унагаж хавтгайрсан зузаанаар CSS-ийг хэмжинэ");
  // ваттметр, шигшүүр, самбар
  const wm = meter(X, 1.5, 0.95, 0.7, "ВАТТМЕТР"); X.add(wm.g, 0.9, 0, 1.2, -0.3);
  X.tag(wm.g, "Ваттметр, секундомер — хоосон ба ачаалалтай чадлыг бүртгэнэ");
  const shk = new T.Group(); X.add(shk, 4.9, 0, 1.3);
  shk.add(X.rbox(1.4, 0.5, 1.4, 0.06, "#334155", { r: 0.5 }));
  const stack = new T.Group(); stack.position.y = 0.5; shk.add(stack);
  for (let i = 0; i < 6; i++) { const s = X.cyl(0.55, 0.55, 0.22, "#c0c7cf", { m: 0.8, r: 0.3, open: true }); s.position.y = i * 0.23; stack.add(s); const m = X.cyl(0.53, 0.53, 0.01, "#9ca3af", { m: 0.5 }); m.position.y = i * 0.23 + 0.03; stack.add(m); }
  const lid = X.cyl(0.57, 0.57, 0.06, "#64748b", { m: 0.6 }); lid.position.y = 6 * 0.23; stack.add(lid);
  X.tag(shk, "Шигшүүрийн багц 50–0.5 мм, сэгсрэгч (15 мин)");
  const scale = meter(X, 1.1, 0.42, 1.0, ""); X.tag(scale.g, "Жин 30 кг"); X.add(scale.g, 3.0, 0, 1.5);
  const bd = board(X, 5.4, 3.2, { px: 1200, y: 1.0 }); X.add(bd.g, 3.0, 0, -2.8, -0.03);
  X.tag(bd.g, "Ширхэглэлийн муруй (лог масштаб), бутлалтын үзүүлэлт");
  const lblC = X.label("", [CX + 0.3, YB + 3.2, 0.7], { cls: "big" }), lblF = X.label("", [FJ + 0.55, 0.9, 0.8]);
  X.label("Хацарт бутлуур", [CX + 0.6, 0.3, 1.4]);
  shadow(X.g);

  /* ---- загвар ---- */
  const css = () => +X.p.css, oss = () => +X.p.css + +X.p.thr;
  const F80n = () => +X.p.top * Math.pow(0.8, 1 / ore().mf); // Годен–Шуманн
  function feedVec() { const k = +X.p.top, m = ore().mf, y = (x) => 100 * Math.min(1, Math.pow(x / k, m)); const f = []; for (let i = 0; i < NC - 1; i++) f.push((y(SZ[i]) - y(SZ[i + 1])) / 100); f.push(y(SZ[NC - 1]) / 100); return f; }
  function capacity() { const o = ore(), thr = +X.p.thr, N = +X.p.rpm, No = 300 * Math.sqrt(6 / thr), fN = (N / No) * Math.exp(1 - N / No);
    return 0.093 * (LEN / 10) * (css() / 10) * Math.sqrt(1 + 0.5 * thr / css()) * fN * (o.SG / 2.7) * (1 - 0.05 * Math.max(0, +X.p.mois - 3)); } // т/ц (Тaггарт + хурд, throw)
  // Уайтены загвар: p = (I − C)(I − BC)⁻¹ f (ангиуд том → жижиг дарааллаар шууд бодно)
  function whiten(f, K1, K2, phi, beta) {
    const B = (y, x) => Math.min(1, phi * Math.pow(y / x, 0.85) + (1 - phi) * Math.pow(y / x, beta));
    const Cf = (i) => { if (i >= NC - 1) return 0; const x = Math.sqrt(SZ[i] * SZ[i + 1]); return x <= K1 ? 0 : x >= K2 ? 1 : 1 - Math.pow((K2 - x) / (K2 - K1), 2.3); };
    const xs = new Array(NC).fill(0), p = new Array(NC).fill(0), c = []; for (let i = 0; i < NC; i++) c.push(Cf(i));
    for (let i = 0; i < NC; i++) { let s = f[i]; for (let j = 0; j < i; j++) { const top = SZ[j], bij = i === NC - 1 ? B(SZ[NC - 1], top) : B(SZ[i], top) - B(SZ[i + 1], top); s += bij * c[j] * xs[j]; }
      const bii = i < NC - 1 ? 1 - B(SZ[i + 1], SZ[i]) : 0; xs[i] = s / Math.max(0.05, 1 - bii * c[i]); p[i] = (1 - c[i]) * xs[i]; }
    const tot = p.reduce((a, b) => a + b, 0) || 1; return p.map((v) => v / tot);
  }
  function cum(v) { const out = []; let acc = 0; for (let i = NC - 1; i >= 0; i--) { acc += v[i]; out.unshift([i ? SZ[i] : SZ[0], 0]); } let a = 0; const pts = []; for (let i = NC - 1; i >= 1; i--) { a += v[i]; pts.push([SZ[i], 100 * a]); } pts.push([SZ[0], 100]); void out; void acc; return pts; } // [[мм, % нэвтрэлт] өсөхөөр]
  function model() {
    const o = ore(), f = feedVec(), Qcap = capacity(), Qf = +X.p.rate * 0.06, choke = Qf >= 0.85 * Qcap, pack = +X.p.mois > 6;
    const K1 = css() * (choke ? 0.9 : 1.05), K2 = oss() * (1.38 + 0.3 * o.flaky), phi = o.phi + (choke ? 0.1 : 0) + (pack ? 0.05 : 0), beta = 3.2 - 1.2 * o.flaky;
    const p1 = whiten(f, K1, K2, phi, beta); let p2 = null;
    if (X.p.st2 === "cone") p2 = whiten(p1, 4.5, 8.5, o.phi + 0.1, 3.0); else if (X.p.st2 === "roll") p2 = whiten(p1, 4.6, 5.6, o.phi - 0.05, 3.6);
    const Fc = cum(f), Pc = cum(p1), P2c = p2 ? cum(p2) : null, F80 = sizeAt(Fc, 80), P80 = sizeAt(Pc, 80), P80b = P2c ? sizeAt(P2c, 80) : null;
    const Q = Math.min(Qf, Qcap), Wb = bondW(o.Wi, P80 * 1000, F80 * 1000), W = Wb * 1.12 * (choke ? 1.15 : 1) * (1 + 0.025 * +X.p.mois);
    const Pidle = 0.42 + 0.0014 * +X.p.rpm, nip = Math.atan((GAPE - css()) / H) * R2D, nipMax = 2 * Math.atan(o.mu) * R2D;
    return { f, p1, p2, Fc, Pc, P2c, F80, P80, P80b, Q, Qf, Qcap, choke, pack, Wb, W, Pidle, Pnet: W * Q, nip, nipMax, W2: p2 ? bondW(o.Wi, P80b * 1000, P80 * 1000) * 1.1 : 0, bridge: +X.p.top > 0.85 * GAPE };
  }

  /* ---- төлөв ---- */
  let M = model(), seed = newSeed(), run = false, feeding = false, st = "idle", tq = 0, phase = 0, tFeed = 0, mFed = 0, Eint = 0, pNow = 0, cssM = null, bridged = false, packed = false, bTimer = 0;
  let feedS = null, prodS = null, prod2S = null, recs = [], nMeas = 0;
  const R = () => rng(seed + 7919 * (++nMeas));
  function sieveOf(Cpts, r) { return SIEVES.slice().reverse().map((s) => { const v = s >= SZ[0] ? 100 : clamp(interpCum(Cpts, s) * (1 + 0.02 * r.g()) + 0.3 * r.g(), 0, 100); return [s, v]; }).sort((a, b) => a[0] - b[0]).map((q, i, a) => [q[0], i ? Math.max(q[1], a[i - 1][1]) : q[1]]); }
  function interpCum(C, s) { if (s <= C[0][0]) return C[0][1] * Math.pow(s / C[0][0], 0.8); for (let i = 1; i < C.length; i++) if (s <= C[i][0]) { const u = Math.log(s / C[i - 1][0]) / Math.log(C[i][0] / C[i - 1][0]); return lerp(C[i - 1][1], C[i][1], u); } return 100; }
  const lgPts = (pts) => pts.filter((q) => q[0] > 0).map(([x, y]) => [+Math.log10(x).toFixed(4), +y.toFixed(2)]);
  function setChart() {
    if (X.p.chv === "en") X.chartCfg({ x: "P80, мм", y: "Хувийн энерги W, кВт·ц/т", type: "both", xr: null, logy: false, series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Бонд (W_i)", c: "#2563eb" }], lines: [] });
    else X.chartCfg({ x: "lg d (d — ширхгийн хэмжээ, мм)", y: "Нэвтрэлт, %", type: "both", xr: [-0.5, 2.1], yr: [0, 100], logy: false, series: [{ n: "Тэжээл", c: "#64748b" }, { n: "Бүтээгдэхүүн", c: "#e11d48" }, { n: "Бичсэн 1", c: "#2563eb" }, { n: "Бичсэн 2", c: "#16a34a" }, { n: "Бичсэн 3", c: "#f59e0b" }, { n: "2-р шат", c: "#7c3aed" }], lines: [{ y: 80, n: "80 %", c: "#94a3b8" }] });
    plot();
  }
  function plot() {
    if (X.p.chv === "en") {
      X.plotSet(0, recs.map((r) => [+r.P80.toFixed(2), +r.W.toFixed(3)]));
      const o = ore(), F = M.F80 * 1000, pts = []; for (let p = 4; p <= 60; p += 2) pts.push([p, +bondW(o.Wi, p * 1000, F).toFixed(3)]); X.plotSet(1, pts); return;
    }
    X.plotSet(0, feedS ? lgPts(feedS.pts) : []); X.plotSet(1, prodS ? lgPts(prodS.pts) : []);
    const last = recs.slice(-3); for (let i = 0; i < 3; i++) X.plotSet(2 + i, last[i] ? lgPts(last[i].pts) : []);
    X.plotSet(5, prod2S ? lgPts(prod2S.pts) : []);
  }
  function drawBoard() {
    bd.scr.set((c, W, Hh) => {
      txt(c, "Ширхэглэлийн шинжилгээ — хуримтлагдсан нэвтрэлт", 24, 32, { f: F(30, 800) });
      const S = [{ pts: M.Fc.filter((q) => q[0] >= 0.1), c: "#cbd5e1", w: 2, dash: [8, 6] }, { pts: M.Pc.filter((q) => q[0] >= 0.1), c: "#fecaca", w: 2, dash: [8, 6] }];
      if (feedS) S.push({ pts: feedS.pts, c: "#475569", w: 4, dots: 6 }); if (prodS) S.push({ pts: prodS.pts, c: "#e11d48", w: 4, dots: 6 }); if (prod2S) S.push({ pts: prod2S.pts, c: "#7c3aed", w: 4, dots: 6 });
      recs.slice(-3).forEach((r, i) => S.push({ pts: r.pts, c: ["#2563eb", "#16a34a", "#f59e0b"][i], w: 2 }));
      gplot(c, 6, 60, 740, Hh - 66, S, { logx: true, xr: [0.1, 128], yr: [0, 100], xt: [0.1, 0.5, 1, 2, 5, 10, 20, 50, 100], xl: "Ширхгийн хэмжээ, мм (лог)", yl: "Нэвтрэлт, %", fs: 22, lines: [{ y: 80, c: "#94a3b8", n: "80 %" }] });
      const x0 = 762; rr(c, x0, 64, W - x0 - 12, Hh - 76, 14); c.fillStyle = "#f1f5f9"; c.fill();
      const F8 = feedS ? feedS.F80 : null, P8 = prodS ? prodS.P80 : null;
      const rows = [["CSS / OSS", `${nf(cssM ?? css(), 1)} / ${nf(oss(), 0)} мм`], ["F80", F8 ? nf(F8, 1) + " мм" : "—"], ["P80", P8 ? nf(P8, 1) + " мм" : "—"], ["R80", F8 && P8 ? nf(F8 / P8, 2) : "—"], ["Q", nf(M.Q, 2) + " т/ц"], ["W (хэмж.)", recs.length ? nf(recs[recs.length - 1].W, 2) + " кВт·ц/т" : "—"], ["W Бонд", nf(M.Wb, 2) + " кВт·ц/т"], ["Барих өнцөг", `${nf(M.nip, 1)}° / ${nf(M.nipMax, 1)}°`]];
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 16, 100 + i * 60, { f: F(24, 700), c: "#475569" }); txt(c, b, W - 22, 100 + i * 60, { f: F(25, 800), c: i === 7 && M.nip > M.nipMax ? "#dc2626" : "#0f172a", a: "right" }); });
    });
  }
  function refresh() { M = model(); lumpM.color.copy(X.col(ore().c)); pileM.color.copy(X.col(ore().c2)); placeJaw(0); drawBoard(); plot(); }
  function placeJaw(ph) {
    const thr = +X.p.thr, gap = (css() + thr * (0.5 - 0.5 * Math.cos(ph))) / 100;
    mj.position.x = PIV[0] + 0.012 * thr * Math.sin(ph); mj.rotation.z = Math.asin(clamp((FJ + gap + 0.11 - mj.position.x) / 2.45, -0.9, 0.9));
    const bx = mj.position.x + Math.sin(mj.rotation.z) * 2.45 + 0.13, by = PIV[1] - Math.cos(mj.rotation.z) * 2.45 + 0.15;
    seg(toggle, bx, by, 0, CX + 1.95, YB - 0.25, 0); toggle.scale.x = toggle.scale.z = 1; toggle.scale.x = 2.2; toggle.scale.z = 8;
    wedge.position.x = CX + 2.3 + (css() - 15) * 0.006;
    return gap;
  }
  const gapAt = (y, gap) => lerp(gap, GAPE / 100, clamp((y - YB) / (H / 100), 0, 1));
  function spawn(p) { const o = ore(); p.on = true; p.x = FJ + 0.25 + Math.random() * 0.6; p.z = (Math.random() - 0.5) * 0.8; p.y = YB + 3.0; p.vy = 0; p.s0 = clamp(+X.p.top / 100 * (0.35 + Math.random() * 0.65), 0.12, 1.1) * 0.5; void o; }
  function sieve() {
    if (st !== "idle") return X.note("Ажил дуусахыг хүлээнэ үү", true);
    const r = R();
    if (!feedS || mFed <= 0) { const pts = sieveOf(M.Fc, r); feedS = { pts, F80: sizeAt(pts, 80) }; X.step(0); st = "sieve"; tq = 0; X.note(`Тэжээлийн шигшүүрийн шинжилгээ: F80 = ${nf(feedS.F80, 1)} мм`); }
    else { if (mFed < 2) return X.note("Шигших бүтээгдэхүүн хангалтгүй (≥ 2 кг тэжээнэ)", true);
      const pts = sieveOf(M.Pc, r); prodS = { pts, P80: sizeAt(pts, 80), css: cssM ?? css() }; if (M.P2c) { const p2 = sieveOf(M.P2c, r); prod2S = { pts: p2, P80: sizeAt(p2, 80) }; } else prod2S = null; st = "sieve"; tq = 0; X.step(3);
      X.note(`Бүтээгдэхүүн: P80 = ${nf(prodS.P80, 1)} мм${prod2S ? ` · 2-р шатны P80 = ${nf(prod2S.P80, 1)} мм` : ""}`); }
    plot(); drawBoard(); X.sync();
  }
  function record() {
    if (!feedS || !prodS) return X.note("Эхлээд тэжээл ба бүтээгдэхүүнийг шигшинэ", true);
    if (!(tFeed > 0 && mFed > 0)) return X.note("Тэжээлийн хугацаа, чадал бүртгэгдээгүй", true);
    const r = R(), Q = mFed / 1000 / (tFeed / 3600), Pn = Math.max(0.005, Eint / tFeed) * (1 + 0.02 * r.g()), W = Pn / Q, Wb = bondW(ore().Wi, prodS.P80 * 1000, feedS.F80 * 1000);
    const rec = { css: prodS.css, F80: feedS.F80, P80: prodS.P80, R: feedS.F80 / prodS.P80, Q, Pn, W, Wb, pts: prodS.pts };
    recs.push(rec); if (recs.length > 12) recs.shift();
    X.row([+rec.css.toFixed(1), +rec.F80.toFixed(1), +rec.P80.toFixed(1), +rec.R.toFixed(2), +Q.toFixed(3), +Pn.toFixed(3), +W.toFixed(2), +Wb.toFixed(2)]);
    X.step(4); if (new Set(recs.map((q) => Math.round(q.css))).size >= 3) X.step(5);
    const o = ore(), dev = (W / Wb - 1) * 100;
    X.result(`CSS ${nf(rec.css, 1)} мм (OSS ${nf(rec.css + +X.p.thr, 0)} мм): F80 = ${nf(rec.F80, 1)} мм → P80 = ${nf(rec.P80, 1)} мм, <b>R80 = ${nf(rec.R, 2)}</b>${rec.R < 3 ? " (хацарт бутлуурын ердийн 3–6:1-ээс бага)" : rec.R > 6 ? " (ердийн 3–6:1-ээс их — хоёр шатанд хуваах нь зүйтэй)" : ""}. ` +
      `Q = ${nf(Q, 3)} т/ц, P<sub>цэвэр</sub> = ${nf(Pn, 3)} кВт → <b>W = ${nf(W, 2)} кВт·ц/т</b>; Бонд (W<sub>i</sub> = ${o.Wi}) = ${nf(Wb, 2)} кВт·ц/т (${dev >= 0 ? "+" : ""}${nf(dev, 0)} %). ` +
      (M.p2 && prod2S ? `2-р шат (${X.p.st2 === "cone" ? "конусан" : "валцан"} бутлуур, 5 мм): P80 = ${nf(prod2S.P80, 1)} мм, нийт R = ${nf(rec.F80 / prod2S.P80, 1)}, нэмэлт W ≈ ${nf(M.W2, 2)} кВт·ц/т. ` : "") +
      `Бүтээгдэхүүнийг тэжээл биш CSS тодорхойлно; бутлах нь нунтаглахаас хямд тул энд багасгасан мм бүр тээрмийн энергийг хэмнэнэ.`);
    mFed = 0; tFeed = 0; Eint = 0; prodS = null; prod2S = null; pile.visible = false; plot(); drawBoard(); X.sync();
  }

  const I = {
    title: "Хүдэр бутлах: хацарт бутлуурын гаралтын завсар, бутлалтын зэрэг, бүтээгдэхүүний ширхэглэл, энергийн зарцуулалт",
    goal: "Лабораторийн хацарт бутлуурын <b>гаралтын завсар (CSS)</b>-ыг өөрчилж тэжээл ба бүтээгдэхүүний шигшүүрийн шинжилгээгээр <b>F80, P80, бутлалтын зэрэг</b>-ийг тодорхойлох; бүтээмж, чадлын хэмжилтээс <b>хувийн энерги</b>-г гаргаж Бондын томьёотой харьцуулах; барих өнцөг, тэжээлийн хамгийн том бүхэллэгийн нөхцөлийг шалгаж хоёр шатны бутлалтын схемийг үнэлэх.",
    kit: ["Лабораторийн хацарт бутлуур (амсар 100 × 150 мм)", "Завсар тохируулах жийрэг, хар тугалган хэмжүүр", "Шигшүүрийн багц 50–0.5 мм (тэжээлд 125–63 мм шигшүүр), сэгсрэгч", "Жин 30 кг", "Ваттметр, секундомер", "Хүдрийн бүхэллэг дээж", "Тоос сорогч"],
    theory: "<p><b>Бутлалтын зэрэг</b> R<sub>80</sub> = F<sub>80</sub>/P<sub>80</sub> (хацарт бутлуурт 3–6:1). Нээлттэй талын завсар OSS = CSS + throw; бүтээгдэхүүний дээд хэмжээ ≈ 1.5·CSS, P<sub>80</sub> ≈ 0.8–1.0·OSS (хавтгай, ялтаслаг хүдэрт том).</p>" +
      "<p><b>Ширхэглэл:</b> Годен–Шуманн y = 100·(x/k)<sup>m</sup>; Розин–Раммлер R = 100·exp(−(x/x′)<sup>n</sup>). Загвар — Уайтены ангилал-бутлалт: p = (I − C)(I − B·C)<sup>−1</sup>·f, x &gt; OSS бүгд бутарна, x &lt; CSS нэвтэрнэ, завсарт нь магадлалтай.</p>" +
      "<p><b>Тэжээл:</b> хамгийн том бүхэллэг ≤ 0.8–0.85·амсар; хацар хоорондын барих өнцөг ≤ 22–26° (2·atan μ) — их бол чулуу дээш үсэрнэ. <b>Бүтээмж</b> (Тaггарт): Q ≈ 0.093·L·S т/ц (L — амсрын урт, S — завсар, см); Роуз–Инглишийн томьёо хурд, throw-г тооцно.</p>" +
      "<p><b>Энерги:</b> Бонд W = 10·W<sub>i</sub>·(1/√P<sub>80</sub> − 1/√F<sub>80</sub>) кВт·ц/т (мкм); бутлалтын W<sub>i</sub> = 53.49·C<sub>B</sub>/SG (цохилтын сорил). Кик: E ∝ ln(F/P) (бүдүүн), Риттингер: E ∝ (1/P − 1/F) (нарийн). Цэвэр чадал P<sub>цэвэр</sub> = P<sub>ачаалал</sub> − P<sub>хоосон</sub>; хувийн энерги = P<sub>цэвэр</sub>/Q.</p>" +
      "<p>Ердийн W<sub>i</sub> (кВт·ц/т): шохойн чулуу 10–12, зэсийн порфир 12–16, боржин 14–16, кварцит/BIF 14–18, нүүрс 11–13.</p>",
    safety: "Бутлуурын амсар руу гар, багаж хийхгүй; гацсан чулууг зөвхөн зогсоож, түгжиж (LOTO) авах; нүдний шил, чихэвч, тоосны маск (цахиур); үсэрсэн хэлтэрхийнээс таг хаах.",
    steps: ["Тэжээлийн дээжийг шигшиж F80-ийг тодорхойлно", "CSS-ийг хар тугалган хэмжүүрээр тохируулна", "Хоосон явалтын чадлыг бүртгээд дээжийг жигд тэжээж хугацаа, чадлыг хэмжинэ", "Бүтээгдэхүүнийг шигшиж P80-ийг олно", "Бутлалтын зэрэг, бүтээмж, хувийн энергийг тооцоолно", "CSS-ийн 3 утгад давтаж Бондын тооцоотой харьцуулна"],
    params: [
      { k: "ore", n: "Хүдэр", opts: Object.entries(OR).map(([k, v]) => [k, v.n]), v: "cu" },
      { k: "css", n: "Гаралтын завсар CSS", u: "мм", min: 5, max: 40, step: 1, v: 15 },
      { k: "thr", n: "Хөдлөх хацрын далайц (throw)", u: "мм", min: 3, max: 10, step: 0.5, v: 6 },
      { k: "top", n: "Тэжээлийн дээд хэмжээ", u: "мм", min: 40, max: 120, step: 5, v: 90 },
      { k: "rate", n: "Тэжээлийн хурд", u: "кг/мин", min: 2, max: 30, step: 1, v: 10 },
      { k: "rpm", n: "Хазгай голын хурд", u: "эрг/мин", min: 200, max: 400, step: 10, v: 300 },
      { k: "mois", n: "Чийг / шавар", u: "%", min: 0, max: 10, step: 0.5, v: 1 },
      { k: "st2", n: "2-р шат", opts: [["none", "Байхгүй"], ["cone", "Конусан бутлуур CSS 5 мм"], ["roll", "Валцан бутлуур"]], v: "none" },
      CHV(X, [["psd", "Ширхэглэлийн муруй"], ["en", "Хувийн энерги – P80"]], "psd"),
    ],
    actions: [{ k: "set", n: "CSS тохируулах (хар тугалга)", icon: "tag" }, { k: "run", n: "Бутлуур асаах", pri: true, icon: "play" }, { k: "feed", n: "Тэжээх (дарж байх)", hold: true, icon: "drop" }, { k: "sieve", n: "Шигших", icon: "search" }, { k: "rec", n: "Бичих", icon: "plus" }, { k: "clear", n: "Гацаа арилгах (LOTO)", icon: "x" }],
    chart: { x: "lg d (d — ширхгийн хэмжээ, мм)", y: "Нэвтрэлт, %", type: "both", series: [{ n: "Тэжээл" }] },
    cols: ["CSS, мм", "F80, мм", "P80, мм", "R80", "Q, т/ц", "P цэвэр, кВт", "W, кВт·ц/т", "W Бонд"],
    view: { pos: [0.8, 5.6, 13.6], target: [0.2, 2.0, 0] },
    reset() {
      seed = newSeed(); nMeas = 0; run = false; feeding = false; st = "idle"; tq = 0; tFeed = 0; mFed = 0; Eint = 0; cssM = null; bridged = false; packed = false; bTimer = 0;
      feedS = null; prodS = null; prod2S = null; recs = []; PT.forEach((p) => (p.on = false)); pile.visible = false;
      X.act("run", { n: "Бутлуур асаах", on: false }); setChart(); refresh(); X.result(null);
    },
    onParam(k) {
      if (k === "chv") return setChart();
      if (k === "css" || k === "thr") { cssM = null; if (mFed > 0) { mFed = 0; tFeed = 0; Eint = 0; prodS = null; pile.visible = false; X.note("Тохиргоо өөрчлөгдлөө — шинэ бүтээгдэхүүн авна"); } }
      if (k === "top" || k === "ore") { feedS = null; mFed = 0; tFeed = 0; Eint = 0; prodS = null; pile.visible = false; }
      refresh();
    },
    onAction(k, down) {
      if (k === "feed") {
        if (!down) { feeding = false; return; }
        if (!run) { X.note("Эхлээд бутлуурыг асааж хоосон явалтын чадлыг бүртгэнэ", true); return; }
        if (bridged || packed) { X.note("Камер гацсан — зогсоож LOTO хийн цэвэрлэнэ", true); return; }
        feeding = true; X.step(2); return;
      }
      if (k === "run") { if (bridged && !run) { X.note("Гацааг эхлээд арилгана", true); return; } run = !run; feeding = false; X.act("run", { n: run ? "Бутлуур зогсоох" : "Бутлуур асаах", on: run }); if (run) X.note(`Хоосон явалт: P = ${nf(M.Pidle, 2)} кВт`); return; }
      if (k === "set") { if (run) { X.note("Хэмжүүрийг зөвхөн зогсоосон үед унагана", true); return; } st = "slug"; tq = 0; X.step(1); return; }
      if (k === "sieve") return sieve();
      if (k === "rec") return record();
      if (k === "clear") { if (!bridged && !packed) return X.note("Гацаа алга"); if (run) return X.note("Бутлуурыг зогсоож, түгжиж (LOTO) байж гацааг авна!", true); bridged = false; packed = false; PT.forEach((p) => (p.on = false)); X.note("Гацсан чулууг авлаа — бутлуурыг дахин асааж болно"); }
    },
    tick(dt) {
      const o = ore();
      if (run) phase += dt * (+X.p.rpm / 60) * TAU * 0.22;
      const gap = placeJaw(phase); fw.forEach((g) => (g.rotation.z = -phase)); shaft.rotation.y = 0;
      // тэжээл
      if (feeding && run && !bridged && !packed) {
        const sdt = dt * 3, Qkgs = Math.min(+X.p.rate / 60, M.Qcap * 1000 / 3600); mFed += Qkgs * sdt; tFeed += sdt; Eint += M.Pnet * sdt * (1 + X.noise(0.01));
        if (M.bridge) { const ex = (+X.p.top / GAPE - 0.85) / 0.15; if (Math.random() < dt * 0.15 * ex * ex) { bridged = true; feeding = false; X.note(`Том бүхэллэг (${X.p.top} мм > 0.85·амсар = 85 мм) амсрыг бөглөлөө!`, true); } }
        if (M.pack && M.choke) { packed = true; feeding = false; X.note("Чийглэг шавартай тэжээл камерыг дүүргэж түгжлээ (packing)", true); }
        if (Math.random() < dt * 9) { const p = PT.find((q) => !q.on); if (p) spawn(p); }
      }
      // бөөмс
      for (let i = 0; i < NP; i++) {
        const p = PT[i]; if (!p.on) { SW.hide(i); continue; }
        const top = YB + H / 100;
        if (p.y > top) { p.vy -= 25 * dt; p.y += p.vy * dt; if (p.y <= top) { p.y = top; p.vy = 0; } }
        else if (bridged) { p.y = top + 0.05; }
        else if (p.y > YB - 0.05) { if (run) p.y -= dt * (0.6 + 0.4 * Math.sin(phase + p.ph)) * 0.9; }
        else { p.vy -= 25 * dt; p.y += p.vy * dt; if (p.y < 0.45) { p.on = false; SW.hide(i); continue; } }
        const w = gapAt(p.y, gap), s = p.y > top ? p.s0 : Math.min(p.s0, w * 0.55), xc = p.y > YB - 0.05 && p.y <= top ? FJ + w / 2 : p.x;
        if (p.y <= top && p.y > YB - 0.05) p.x = xc;
        SW.set(i, p.x, p.y, p.z, s, p.ph, p.ph * 0.7, 0);
      }
      SW.done();
      if (mFed > 0) { pile.visible = true; const k = clamp(Math.cbrt(mFed / 8), 0.15, 1.1); pile.scale.set(k, k, k); pile.position.y = 0.32; }
      // хар тугалга
      if (st === "slug") { tq += dt; const u = clamp(tq / 1.6, 0, 1); slug.position.set(lerp(CX + 1.4, FJ + 0.3, ease(Math.min(1, u * 2))), u < 0.5 ? lerp(1.3, YB + 2.5, ease(u * 2)) : lerp(YB + 2.5, 0.45, ease((u - 0.5) * 2)), lerp(1.15, 0, ease(Math.min(1, u * 2))));
        if (u >= 1) { st = "idle"; cssM = css() + 0.25 * X.noise(1); slug.scale.set(1, clamp(cssM / 35, 0.15, 1), 1.6); X.note(`Хавтгайрсан хар тугалганы зузаан: CSS = ${nf(cssM, 1)} мм`); drawBoard(); } }
      else if (st === "sieve") { tq += dt; stack.position.x = 0.04 * Math.sin(tq * 40); stack.rotation.y = 0.05 * Math.sin(tq * 23); if (tq > 1.5) { st = "idle"; stack.position.x = 0; stack.rotation.y = 0; } }
      pNow = run ? M.Pidle + (feeding ? M.Pnet : 0) : 0;
      setS(wm.scr, [run ? `${pNow.toFixed(3)} кВт` : "0.000 кВт", feeding ? `t ${tFeed.toFixed(0)} с  ${mFed.toFixed(1)} кг` : `t ${tFeed.toFixed(0)} с`]);
      setS(scale.scr, [`${mFed.toFixed(2)} кг`]);
      setL(lblC, `CSS ${nf(cssM ?? css(), 1)} мм · OSS ${nf(oss(), 0)} мм${M.choke ? " · CHOKE" : ""}${bridged ? " · ГАЦСАН" : packed ? " · ТҮГЖИРСЭН" : ""}`);
      setL(lblF, mFed > 0 ? `${mFed.toFixed(1)} кг` : "");
      void o;
    },
    read() {
      return [["CSS / OSS", `${nf(cssM ?? css(), 1)} / ${nf(oss(), 1)}`, "мм"], ["F80", nf(feedS ? feedS.F80 : M.F80, 1), "мм"], ["P80", nf(prodS ? prodS.P80 : M.P80, 1), "мм"], ["Бутлалтын зэрэг R80", nf((feedS ? feedS.F80 : M.F80) / (prodS ? prodS.P80 : M.P80), 2)],
        ["Бүтээмж Q / Q_max", `${nf(M.Q, 3)} / ${nf(M.Qcap, 2)}`, "т/ц"], ["P хоосон / ачаалалтай", `${nf(M.Pidle, 2)} / ${nf(M.Pidle + M.Pnet, 2)}`, "кВт"], ["Хувийн энерги W", nf(M.W, 2), "кВт·ц/т"], ["Бонд W", nf(M.Wb, 2), "кВт·ц/т"],
        ["Барих өнцөг", `${nf(M.nip, 1)}° ${M.nip > M.nipMax ? "> " : "≤ "}${nf(M.nipMax, 1)}° ${M.nip > M.nipMax ? "(гулсана!)" : "(OK)"}`], ["Төлөв", bridged ? "амсар бөглөрсөн" : packed ? "камер түгжирсэн" : M.choke ? "choke тэжээл (нарийн ↑, P ↑)" : run ? "ажиллаж байна" : "зогссон"]];
    },
    busy: () => feeding || st !== "idle",
    snap: () => ({ seed, nMeas, feedS, prodS, prod2S, recs, mFed, tFeed, Eint, cssM, run, bridged, packed }),
    load(s) {
      if (!s) return; seed = +s.seed || seed; nMeas = +s.nMeas || 0; feedS = s.feedS || null; prodS = s.prodS || null; prod2S = s.prod2S || null; recs = Array.isArray(s.recs) ? s.recs : [];
      mFed = +s.mFed || 0; tFeed = +s.tFeed || 0; Eint = +s.Eint || 0; cssM = s.cssM == null ? null : +s.cssM; run = !!s.run; bridged = !!s.bridged; packed = !!s.packed; feeding = false; st = "idle";
      X.act("run", { n: run ? "Бутлуур зогсоох" : "Бутлуур асаах", on: run }); refresh();
    },
    dispose() { geoL.dispose(); },
  };
  return I;
};

/* ======================= mill — бөмбөлөгт тээрэм, Бондын индекс ======================= */
MP.mill = (X) => {
  const OR = {
    erd: { n: "Эрдэнэтийн төрлийн порфир (W_i ≈ 13)", Wi: 13.0, SG: 2.7, m: 0.62, c: "#8a8178" },
    ot: { n: "Оюу Толгойн төрлийн хатуу хүдэр (≈ 18)", Wi: 18.0, SG: 2.75, m: 0.58, c: "#6f6a63" },
    ls: { n: "Шохойн чулуу (≈ 11)", Wi: 11.0, SG: 2.66, m: 0.66, c: "#cfc8b8" },
    qz: { n: "Кварцит (≈ 15)", Wi: 15.0, SG: 2.65, m: 0.6, c: "#d8d2c8" },
    mag: { n: "Магнетит (≈ 11)", Wi: 11.0, SG: 4.6, m: 0.64, c: "#3f434b" },
    unk: { n: "Үл мэдэгдэх дээж", Wi: 0, SG: 2.8, m: 0.6, c: "#9a8f80" },
  };
  // ангийн дээд хил (мкм) — √2 цуваа; сүүлийн анги — тавиур (< 38 мкм)
  const SB = [3350, 2360, 1700, 1180, 850, 600, 425, 300, 212, 150, 106, 75, 53, 38], NC = SB.length;
  const XM = SB.map((s, i) => i < NC - 1 ? Math.sqrt(s * SB[i + 1]) : 20);
  const D_DEMO = 0.30, d_B = 0.025, NCD = 42.3 / Math.sqrt(D_DEMO - d_B), NCB = 42.3 / Math.sqrt(0.305 - 0.0254);
  const MX = -3.4, MY = 2.35, RM = 1.5; // үзүүлэх тээрэм (төв, радиус дм)
  let unkWi = 9 + Math.random() * 10;
  const ore = () => OR[X.p.ore] || OR.erd, WiT = () => ore().Wi || unkWi;

  /* ---- 3D ---- */
  const base = X.add(X.rbox(4.2, 0.5, 2.6, 0.06, "#334155", { r: 0.5 }), MX, 0, 0);
  [-1, 1].forEach((s) => { X.add(X.box(0.3, MY - 0.4, 0.3, "#475569", { m: 0.4 }), MX + s * 1.2, 0.5, -1.0); });
  const drum = new T.Group(); X.add(drum, MX, MY, 0);
  const shell = new T.Mesh(new T.CylinderGeometry(RM + 0.06, RM + 0.06, 1.6, 48, 1, true), X.mat("#7c8794", { m: 0.75, r: 0.35, side: 2 })); shell.rotation.x = Math.PI / 2; drum.add(shell);
  const backP = X.cyl(RM + 0.06, RM + 0.06, 0.06, "#4b5563", { m: 0.7 }); backP.rotation.x = Math.PI / 2; backP.position.z = -0.86; drum.add(backP);
  const front = new T.Mesh(new T.CircleGeometry(RM + 0.06, 48), own(X, "#dbeafe", { op: 0.16, r: 0.05 })); front.position.z = 0.82; front.renderOrder = 3; drum.add(front);
  const rim = new T.Mesh(new T.TorusGeometry(RM + 0.08, 0.06, 8, 64), X.mat("#475569", { m: 0.7, r: 0.35 })); rim.position.z = 0.82; drum.add(rim);
  const lifters = new T.Group(); drum.add(lifters);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, l = X.box(0.1, 0.12, 1.6, "#64748b", { m: 0.6 }); l.position.set(Math.sin(a) * (RM - 0.02), -Math.cos(a) * (RM - 0.02) - 0.06, -0.8); l.rotation.z = a; lifters.add(l); }
  [-1, 1].forEach((s) => { const r = X.cyl(0.18, 0.18, 2.2, "#94a3b8", { m: 0.8, r: 0.3 }); r.rotation.x = Math.PI / 2; X.add(r, MX + s * 0.9, MY - RM - 0.12, -1.1); });
  X.tag(front, "Тунгалаг тагтай үзүүлэх тээрэм Ø300 мм — цэнэгийн хөдөлгөөн (каскад, хүрхрээ, төвөөс зугтах) харагдана");
  const NB = 240, rb = 0.115, ballGeo = new T.SphereGeometry(1, 12, 8), ballM = X.mat("#b8c0ca", { m: 0.85, r: 0.25 });
  const BS = swarm(X, ballGeo, ballM, NB); X.add(BS.im, MX, MY, 0);
  const BL = Array.from({ length: NB }, (_, i) => ({ r: 0, psi: 0, fly: false, roll: 0, x: 0, y: 0, vx: 0, vy: 0, z: -0.62 + (i % 6) * 0.25, rs: 0 }));
  // Бондын тээрэм
  const BX = 0.6, BY = 1.15;
  const bfr = X.add(X.rbox(2.6, 0.35, 1.8, 0.05, "#1f2937", { r: 0.5 }), BX, 0, 0);
  [-0.55, 0.55].forEach((dx) => { const r = X.cyl(0.12, 0.12, 1.8, "#9ca3af", { m: 0.8 }); r.rotation.x = Math.PI / 2; X.add(r, BX + dx, 0.48, -0.9); });
  const bm = new T.Group(); X.add(bm, BX, BY, 0);
  const bsh = X.cyl(0.62, 0.62, 1.5, "#9aa3ad", { m: 0.85, r: 0.28, seg: 36 }); bsh.rotation.x = Math.PI / 2; bsh.position.z = -0.75; bm.add(bsh);
  const door = X.box(0.5, 0.06, 1.0, "#475569", { m: 0.6 }); door.position.set(0, 0.6, 0); bm.add(door);
  const bend = X.cyl(0.65, 0.65, 0.06, "#6b7280", { m: 0.75 }); bend.rotation.x = Math.PI / 2; bend.position.z = 0.75; bm.add(bend);
  X.tag(bsh, "Бондын стандарт тээрэм Ø305 × 305 мм, 70 эрг/мин, 285 бөмбөлөг (20.125 кг)"); void bfr;
  const ctr = meter(X, 1.2, 0.7, 0.5, "ЭРГЭЛТ"); X.add(ctr.g, BX + 1.9, 0, 0.8, -0.25);
  // шигшүүр, жин, цилиндр, тавиурууд
  const shk = new T.Group(); X.add(shk, 3.6, 0, 1.3); shk.add(X.rbox(1.2, 0.45, 1.2, 0.06, "#334155", { r: 0.5 }));
  const stk = new T.Group(); stk.position.y = 0.45; shk.add(stk);
  for (let i = 0; i < 4; i++) { const s = X.cyl(0.48, 0.48, 0.2, "#c7ccd4", { m: 0.85, r: 0.25, open: true }); s.position.y = i * 0.21; stk.add(s); }
  X.tag(shk, "Шигшүүр 3.35 мм, 150/106/75 мкм, сэгсрэгч");
  const bal = meter(X, 1.1, 0.42, 1.0, ""); X.add(bal.g, 5.2, 0, 1.4); X.tag(bal.g, "Жин 0.01 г");
  const cyl = X.vessel("cyl", { r: 0.22, h: 1.8, color: "#a8a29e", level: 0.75, op: 0.95 }); X.add(cyl.g, 2.5, 0, 1.6); X.tag(cyl.g, "700 мл хэмжих цилиндр — Бондын цэнэгийн эзлэхүүн");
  const pans = []; for (let i = 0; i < 4; i++) { const g = new T.Group(); X.add(g, 4.6 + i * 0.75, 0, 2.6); g.add(X.cyl(0.32, 0.28, 0.1, "#cbd5e1", { m: 0.7 })); const h = X.cyl(0.26, 0.3, 0.06, mix("#8a8178", "#e7e1d6", i / 3), { r: 0.95 }); h.position.y = 0.07; g.add(h); pans.push(g); }
  X.tag(pans[3], "Дээжийн тавиурууд — нунтаглах тусам бүтээгдэхүүн нарийсна");
  // битүү мөчлөгийн карт
  const card = X.screen(2.4, 1.4, { px: 600, bg: "#ffffff" }); X.add(card.mesh, 6.6, 1.9, -2.2, -0.35);
  card.set((c, W, H) => { txt(c, "Үйлдвэрийн схем: тээрэм + циклон", 20, 34, { f: F(28, 800) }); c.strokeStyle = "#0f172a"; c.lineWidth = 4;
    rr(c, 40, 120, 220, 120, 60); c.stroke(); txt(c, "Бөмбөлөгт тээрэм", 150, 180, { f: F(22, 700), a: "center" });
    c.beginPath(); c.moveTo(420, 110); c.lineTo(500, 110); c.lineTo(470, 230); c.lineTo(450, 230); c.closePath(); c.stroke(); txt(c, "Циклон", 520, 170, { f: F(22, 700) });
    c.lineWidth = 3; c.beginPath(); c.moveTo(260, 200); c.lineTo(380, 260); c.lineTo(440, 120); c.stroke(); c.beginPath(); c.moveTo(460, 230); c.lineTo(460, 300); c.lineTo(150, 300); c.lineTo(150, 240); c.stroke();
    txt(c, "элс (эргэлт 150–350 %)", 300, 320, { f: F(18, 600), c: "#475569", a: "center" }); c.beginPath(); c.moveTo(460, 110); c.lineTo(460, 60); c.lineTo(580, 60); c.stroke(); txt(c, "халиа → флотаци", 470, 44, { f: F(18, 600), c: "#475569" });
    c.beginPath(); c.moveTo(10, 180); c.lineTo(40, 180); c.stroke(); txt(c, "шинэ тэжээл", 12, 150, { f: F(18, 600), c: "#475569" }); });
  X.tag(card.mesh, "Тээрэм–циклоны битүү мөчлөг");
  const bd = board(X, 5.0, 3.0, { px: 1200, y: 1.0 }); X.add(bd.g, 2.6, 0, -2.85, -0.03); X.tag(bd.g, "Бондын туршилт ба нунтаглалтын кинетик");
  const lblM = X.label("", [MX, MY + RM + 0.55, 0.8], { cls: "big" }), lblB = X.label("", [BX, BY + 1.0, 0.5]);
  shadow(X.g);

  /* ---- популяцийн балансын загвар ---- */
  const B = (u) => 0.4 * Math.pow(u, 0.9) + 0.6 * Math.pow(u, 4);
  const BM = []; for (let i = 0; i < NC; i++) { BM.push(new Array(NC).fill(0)); }
  for (let j = 0; j < NC - 1; j++) { const nrm = B(SB[j + 1] / SB[j]); for (let i = j + 1; i < NC; i++) { const hi = B(SB[i] / SB[j]), lo = i < NC - 1 ? B((SB[i + 1] || 0) / SB[j]) : 0; BM[i][j] = (hi - lo) / nrm; } }
  const Sfun = (a) => XM.map((x, i) => i === NC - 1 ? 0 : a * Math.pow(x / 1000, 0.9) / (1 + Math.pow(x / 1500, 2.5)));
  function grindPB(m, tmin, a, kf) {
    const S = Sfun(a * kf); let steps = Math.max(1, Math.ceil(tmin / 0.02)); const h = tmin / steps, d = new Array(NC);
    while (steps--) { d.fill(0); for (let j = 0; j < NC - 1; j++) { const o = S[j] * m[j]; d[j] -= o; for (let i = j + 1; i < NC; i++) d[i] += BM[i][j] * o; } for (let i = 0; i < NC; i++) m[i] = Math.max(0, m[i] + h * d[i]); }
    return m;
  }
  function feedF() { const mm = ore().m, y = (x) => Math.min(1, Math.pow(x / 3350, mm)); const f = []; for (let i = 0; i < NC - 1; i++) f.push(y(SB[i]) - y(SB[i + 1])); f.push(y(38)); return f; }
  const passing = (m) => { const tot = m.reduce((a, b) => a + b, 0) || 1, pts = []; let acc = 0; for (let i = NC - 1; i >= 1; i--) { acc += m[i]; pts.push([SB[i], 100 * acc / tot]); } pts.push([3350, 100]); return pts; };
  const P1i = (P1) => SB.indexOf(P1); // P1-ээс нарийн ангиуд: i ≥ P1i
  const under = (m, P1) => { let s = 0; for (let i = P1i(P1); i < NC; i++) s += m[i]; return s; };
  function speedK() { const ph = +X.p.spd / 100, J = +X.p.J / 100, P = (p, j) => p * j * (1 - 0.937 * j) * (1 - 0.1 / Math.pow(2, 9 - 10 * p));
    const cf = ph < 0.95 ? 1 : clamp((1.0 - ph) / 0.05, 0, 1); return Math.max(0, P(ph, J) / P(0.875, 0.4)) * cf * (X.p.pulp === "wet" ? 1.3 : 1); }
  // Бондын битүү мөчлөг (стандарт нөхцөл): мөчлөг бүрийн мөр
  function bondRun(a, P1, n, r) {
    const f = feedF(), rho = 0.65 * ore().SG, M0 = 700 * rho, fu = under(f, P1); let m = f.map((v) => v * M0), N = 100; const rows = [];
    for (let c = 1; c <= n; c++) {
      grindPB(m, N / 70, a, 1); const U = under(m, P1), Um = U * (1 + (r ? 0.01 * r.g() : 0)), freshU = c === 1 ? M0 * fu : rows[c - 2].U * fu, net = Um - freshU, G = net / N, O = M0 - U;
      const prod = m.map((v, i) => (i >= P1i(P1) ? v : 0)); rows.push({ c, N, U: Um, net, G, CL: O / U * 100, P80: sizeAt(passing(prod).filter((q) => q[0] <= P1 + 1), 80) });
      m = m.map((v, i) => (i >= P1i(P1) ? 0 : v) + f[i] * U); N = Math.max(30, Math.round((M0 / 3.5 - U * fu) / Math.max(0.05, G)));
    }
    return { rows, F80: sizeAt(passing(f), 80), M0 };
  }
  const WiOf = (P1, G, P80, F80) => 44.5 / (Math.pow(P1, 0.23) * Math.pow(G, 0.82) * (10 / Math.sqrt(P80) - 10 / Math.sqrt(F80))) * 1.1023;
  const calib = {};
  function aFor(P1) { const key = X.p.ore + "|" + P1 + "|" + (X.p.ore === "unk" ? unkWi.toFixed(2) : ""); if (calib[key]) return calib[key]; let a = 1.2;
    for (let it = 0; it < 4; it++) { const R = bondRun(a, P1, 12), L3 = R.rows.slice(-3), G = L3.reduce((s, q) => s + q.G, 0) / 3, Wi0 = WiOf(P1, G, L3[2].P80, R.F80); a *= Math.pow(Wi0 / WiT(), 1 / 0.82); }
    return (calib[key] = a); }
  // Бондын бөмбөлгийн цэнэгийн хүч ба үйлдвэрийн тээрэм
  const kWb = (D, J, ph) => 4.879 * Math.pow(D, 0.3) * (3.2 - 3 * J) * ph * (1 - 0.1 / Math.pow(2, 9 - 10 * ph));
  const millP = (D) => { const J = 0.35, ph = 0.75, Lm = 1.5 * D; return kWb(D, J, ph) * J * Math.PI / 4 * D * D * Lm * 4.65; };
  function plant(Wi, F80) {
    const T_ = +X.p.tph, P80 = +X.p.p80t, W = bondW(Wi, P80, F80), Pm = W * T_ / 0.95; let n = 1; while (millP(8.5) * n < Pm) n++;
    let lo = 1, hi = 8.5; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (millP(mid) * n < Pm) lo = mid; else hi = mid; }
    const D = (lo + hi) / 2, Bt = 25.4 * Math.sqrt(F80 / 350) * Math.cbrt(ore().SG * Wi / (75 * Math.sqrt(3.281 * D)));
    return { W, Pm, n, D, L: 1.5 * D, Bt };
  }

  /* ---- төлөв ---- */
  let seed = newSeed(), nMeas = 0, st = "idle", tq = 0, ang = 0, bAng = 0, revs = 0, revT = 0, batch = null, kin = [], psds = [], bond = null, cyc = [], WiR = null, pl = null;
  const R = () => rng(seed + 7919 * (++nMeas));
  const regime = () => { const p = +X.p.spd; return p >= 100 ? "төвөөс зугтах (нунтаглалтгүй)" : p >= 80 ? "хүрхрээ (cataracting) — цохилт" : p >= 60 ? "каскад–хүрхрээ (ердийн 65–78 %)" : "каскад (cascading) — үрэлт"; };
  function initBalls() {
    const J = +X.p.J / 100, na = Math.round(NB * clamp(J / 0.5, 0.2, 1)), rin = (RM - rb) * (1 - 1.1 * J);
    BL.forEach((b, i) => { b.on = i < na; b.r = lerp(rin, RM - rb, ((i * 0.618) % 1)); b.psi = (((i * 0.381) % 1) - 0.5) * 1.6; b.fly = false; b.roll = 0; b.rs = rb * (0.85 + 0.3 * ((i * 0.27) % 1)); });
  }
  const lgPts = (pts) => pts.map(([x, y]) => [+Math.log10(x).toFixed(4), +y.toFixed(2)]);
  function setChart() {
    const v = X.p.chv;
    if (v === "psd") X.chartCfg({ x: "lg d (d, мкм)", y: "Нэвтрэлт, %", type: "both", xr: [1.5, 3.6], yr: [0, 100], series: [{ n: "Тэжээл", c: "#64748b" }, { n: "t₁", c: "#2563eb" }, { n: "t₂", c: "#16a34a" }, { n: "t₃", c: "#f59e0b" }, { n: "t₄", c: "#e11d48" }], lines: [{ y: 80, n: "80 %", c: "#94a3b8" }] });
    else if (v === "kin") X.chartCfg({ x: "Нунтагласан хугацаа t, мин", y: "−75 мкм анги, %", type: "both", xr: null, yr: [0, 100], series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "1-р эрэмбийн загвар", c: "#2563eb" }], lines: [] });
    else X.chartCfg({ x: "Мөчлөг №", y: "G_bp, г/эрг · CL/100", type: "both", xr: null, yr: null, series: [{ n: "G_bp", c: "#2563eb" }, { n: "Эргэлтийн ачаалал / 100", c: "#e11d48" }], lines: [{ y: 2.5, n: "CL 250 %", c: "#94a3b8" }] });
    plot();
  }
  function plot() {
    const v = X.p.chv;
    if (v === "psd") { X.plotSet(0, lgPts(passing(feedF()))); for (let i = 0; i < 4; i++) X.plotSet(1 + i, psds[i] ? lgPts(psds[i].pts) : []); }
    else if (v === "kin") { X.plotSet(0, kin.map((k) => [k.t, +k.f75.toFixed(2)])); const f = kinFit(); X.plotSet(1, f ? Array.from({ length: 31 }, (_, i) => [i, +(100 - (100 - f.f0) * Math.exp(-f.k * i)).toFixed(2)]) : []); }
    else { X.plotSet(0, cyc.map((q) => [q.c, +q.G.toFixed(4)])); X.plotSet(1, cyc.map((q) => [q.c, +(q.CL / 100).toFixed(3)])); }
  }
  function kinFit() { if (kin.length < 2) return null; const f0 = 100 * under(feedF(), 75); const pts = kin.map((k) => [k.t, Math.log(Math.max(0.5, 100 - k.f75) / (100 - f0))]); const fit = X.linfit([[0, 0], ...pts]); const s1 = X.linfit(kin.map((k) => [k.t, Math.log(Math.max(1e-4, k.m1))])); return fit ? { k: -fit.a, f0, S1: s1 ? -s1.a : null } : null; }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Бондын битүү мөчлөгийн туршилт", 24, 32, { f: F(30, 800) });
      const S = [{ pts: cyc.map((q) => [q.c, q.G]), c: "#2563eb", w: 4, dots: 7 }];
      gplot(c, 6, 60, 560, H - 66, S, { xr: [0, Math.max(8, cyc.length + 1)], yr: [0, Math.max(1, ...cyc.map((q) => q.G)) * 1.25], xl: "Мөчлөг №", yl: "G_bp, г/эрг", fs: 21 });
      const x0 = 580; rr(c, x0, 64, W - x0 - 12, H - 76, 14); c.fillStyle = "#f1f5f9"; c.fill();
      const L3 = cyc.slice(-3), G = L3.length === 3 ? L3.reduce((s, q) => s + q.G, 0) / 3 : null;
      const rows = [["Хаах шигшүүр P1", X.p.P1 + " мкм"], ["Цэнэг 700 мл", bond ? nf(bond.M0, 0) + " г" : "—"], ["F80", bond ? nf(bond.F80, 0) + " мкм" : "—"], ["G_bp (сүүлийн 3)", G ? nf(G, 3) + " г/эрг" : "—"], ["P80", L3.length ? nf(L3[L3.length - 1].P80, 0) + " мкм" : "—"], ["W_i", WiR ? nf(WiR, 2) + " кВт·ц/т" : "—"], ["Үйлдвэр W", pl ? nf(pl.W, 2) + " кВт·ц/т" : "—"], ["Тээрэм", pl ? `${pl.n} × Ø${nf(pl.D, 2)} × ${nf(pl.L, 1)} м` : "—"]];
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 16, 100 + i * 60, { f: F(24, 700), c: "#475569" }); txt(c, b, W - 22, 100 + i * 60, { f: F(25, 800), a: "right" }); });
    });
  }
  function doBatch() {
    const t = +X.p.t, a = aFor(+X.p.P1), m = grindPB(feedF().map((v) => v * 1000), t, a, speedK()), r = R(), mm = m.map((v) => v * (1 + 0.01 * r.g()));
    const pts = passing(mm), f75 = pts.find((q) => q[0] === 75)[1], P80 = sizeAt(pts, 80);
    batch = { t, pts, f75, P80, m1: mm[0] / 1000 }; kin = kin.filter((k) => Math.abs(k.t - t) > 1e-6); kin.push({ t, f75, m1: Math.max(1e-6, mm[0] / (feedF()[0] * 1000)) }); kin.sort((p, q) => p.t - q.t);
    psds.push({ t, pts }); if (psds.length > 4) psds.shift(); pans.forEach((p, i) => (p.visible = i < psds.length)); X.step(1);
    X.note(`${t} мин: P80 = ${nf(P80, 0)} мкм, −75 мкм = ${nf(f75, 1)} %${speedK() === 0 ? " — төвөөс зугтах горимд нунтаглалт явагдсангүй!" : ""}`); plot(); X.sync();
  }
  function nextCycle() {
    const P1 = +X.p.P1, a = aFor(P1);
    if (!bond || bond.P1 !== P1) { const R0 = bondRun(a, P1, 14, rng(seed + 31)); bond = { P1, rows: R0.rows, F80: R0.F80, M0: R0.M0 }; cyc = []; X.step(2); }
    if (cyc.length >= bond.rows.length) return X.note("Мөчлөгүүд тогтворжсон — W_i тооцоолно", true);
    const q = bond.rows[cyc.length]; st = "bond"; tq = 0; revT = q.N; revs = 0; bond.pending = q;
  }
  function finishCycle() {
    const q = bond.pending; bond.pending = null; cyc.push(q); X.step(3);
    X.row([String(q.c), String(q.N), +q.U.toFixed(1), +q.net.toFixed(1), +q.G.toFixed(4), +q.CL.toFixed(0)]);
    if (cyc.length >= 3) { const L3 = cyc.slice(-3).map((p) => p.G), mx = Math.max(...L3), mn = Math.min(...L3); if ((mx - mn) / mn < 0.03 && Math.abs(q.CL - 250) < 30) { X.step(4); X.note("G_bp тогтворжлоо (±3 %), эргэлтийн ачаалал ≈ 250 %"); } }
    plot(); drawBoard(); X.sync();
  }
  function computeWi() {
    if (cyc.length < 3) return X.note("Хамгийн багадаа 3 мөчлөг шаардлагатай", true);
    const L3 = cyc.slice(-3), G = L3.reduce((s, q) => s + q.G, 0) / 3, P80 = L3[2].P80; WiR = WiOf(bond.P1, G, P80, bond.F80); pl = plant(WiR, bond.F80);
    X.step(5); drawBoard();
    X.result(`G<sub>bp</sub> = ${nf(G, 3)} г/эрг, P<sub>1</sub> = ${bond.P1} мкм, F<sub>80</sub> = ${nf(bond.F80, 0)} мкм, P<sub>80</sub> = ${nf(P80, 0)} мкм → <b>W<sub>i</sub> = 44.5/(P<sub>1</sub><sup>0.23</sup>·G<sub>bp</sub><sup>0.82</sup>·(10/√P<sub>80</sub> − 10/√F<sub>80</sub>))·1.1023 = ${nf(WiR, 2)} кВт·ц/т</b>${X.p.ore === "unk" ? "" : ` (лавлах ≈ ${ore().Wi})`}. ` +
      `Үйлдвэр: ${X.p.tph} т/ц, P<sub>80</sub> = ${X.p.p80t} мкм → W = ${nf(pl.W, 2)} кВт·ц/т, хөдөлгүүр ≈ <b>${nf(pl.Pm / 1000, 2)} МВт</b> → ${pl.n} × Ø${nf(pl.D, 2)} × ${nf(pl.L, 1)} м (J 35 %, 75 % N<sub>c</sub>), бөмбөлгийн дээд хэмжээ ≈ ${nf(pl.Bt, 0)} мм. ` +
      `Нунтаглалт бол баяжуулах фабрикийн хамгийн их энерги зарцуулагч; тээрмийг хурдасгах нь бөмбөлөг унахаа болих хүртэл л тустай.`);
    X.sync();
  }

  const I = {
    title: "Хүдэр нунтаглах: бөмбөлөгт тээрмийн эгзэгтэй хурд, нунтаглалтын кинетик, Бондын ажлын индекс (Wᵢ)",
    goal: "Тээрмийн <b>эгзэгтэй хурд</b>, эргэлтийн хувь, бөмбөлгийн дүүргэлтээс цэнэгийн хөдөлгөөний горим (каскад, хүрхрээ, төвөөс зугтах)-ыг ажиглах; үечилсэн нунтаглалтаар хугацаанаас хамаарах <b>P80, −74 мкм ангийн гарц</b>-ыг хэмжиж кинетикийн тогтмолыг олох; Бондын стандарт <b>битүү мөчлөгт туршилт</b>-аар G<sub>bp</sub>, W<sub>i</sub>-г тодорхойлж үйлдвэрийн тээрмийн чадлыг тооцоолох.",
    kit: ["Бондын стандарт бөмбөлөгт тээрэм (Ø305 × 305 мм, 70 эрг/мин, бөмбөлгийн цэнэг 20.125 кг / 285 ш), эргэлт тоологч", "Шигшүүр 3.35 мм, 150/106/75 мкм, сэгсрэгч", "700 мл хэмжих цилиндр, жин", "Тунгалаг тагтай үзүүлэх тээрэм (хурд тохируулдаг)", "Хүдэр −3.35 мм"],
    theory: "<p><b>Эгзэгтэй хурд</b> N<sub>c</sub> = 42.3/√(D − d) эрг/мин (D, d — м). Ажлын хурд 65–78 % N<sub>c</sub>: каскад (үрэлт) → хүрхрээ (цохилт) → ≥ 100 % төвөөс зугтах. Бөмбөлөг ханаас ψ өнцөгт (доороос) салах нөхцөл: cos ψ = −(N/N<sub>c</sub>)²·r/R.</p>" +
      "<p><b>Чадал</b> (Бонд): кВт/т бөмбөлөг = 4.879·D<sup>0.3</sup>·(3.2 − 3J)·φ<sub>c</sub>·(1 − 0.1/2<sup>9 − 10φ<sub>c</sub></sup>); хялбарчилбал P ≈ k·ρ<sub>b</sub>·J·(1 − J)·D<sup>2.5</sup>·L·φ<sub>c</sub>. Бөмбөлгийн дүүргэлт J = 30–45 %.</p>" +
      "<p><b>Үечилсэн кинетик</b> (1-р эрэмбэ, дээд анги): m<sub>1</sub>(t) = m<sub>1</sub>(0)·e<sup>−S<sub>1</sub>t</sup>; S<sub>i</sub> = a·x<sub>i</sub><sup>α</sup>/(1 + (x<sub>i</sub>/μ)<sup>Λ</sup>); популяцийн баланс dm<sub>i</sub>/dt = −S<sub>i</sub>m<sub>i</sub> + Σ b<sub>ij</sub>S<sub>j</sub>m<sub>j</sub>.</p>" +
      "<p><b>Бондын туршилт:</b> −3.35 мм хүдрийн 700 мл цэнэгийг нунтаглаж P<sub>1</sub> шигшүүрээр шигшээд доод ангийг шинэ тэжээлээр солино; 250 % эргэлтийн ачаалалд (мөчлөгийн бүтээгдэхүүн = цэнэг/3.5) G<sub>bp</sub> тогтвортой болтол давтана: <b>W<sub>i</sub> = 44.5/(P<sub>1</sub><sup>0.23</sup>·G<sub>bp</sub><sup>0.82</sup>·(10/√P<sub>80</sub> − 10/√F<sub>80</sub>))</b> кВт·ц/богино тонн (×1.1023 → метр тонн).</p>" +
      "<p><b>Үйлдвэр:</b> W = 10·W<sub>i</sub>·(1/√P<sub>80</sub> − 1/√F<sub>80</sub>)·EF; тээрмийн чадал = W·T. Бөмбөлгийн дээд хэмжээ (Бонд) B = 25.4·√(F<sub>80</sub>/K)·(SG·W<sub>i</sub>/(C<sub>s</sub>·√(3.281·D)))<sup>1/3</sup> мм (K = 350, C<sub>s</sub> — % N<sub>c</sub>). Хэт нунтаглалтаас үүсэх шлам (−10 мкм) флотацид хортой.</p>",
    safety: "Эргэж буй тээрэмд хүрэхгүй, хамгаалалтын хаалт; бөмбөлгийн цэнэг 20 кг — зөв өргөх; тоос (цахиур) — маск, сорох; дуу чимээ — чихэвч.",
    steps: ["Үзүүлэх тээрмийн хурдыг өөрчилж цэнэгийн хөдөлгөөн, эгзэгтэй хурдыг ажиглана", "Дээжийг 2, 4, 8, 16 мин нунтаглаж шигшин кинетикийн муруй байгуулна", "Бондын туршилт: 700 мл цэнэг хийж эргэлтийн тоогоор нунтаглана", "Хаах шигшүүрээр шигшиж доод ангийг шинэ тэжээлээр солино", "G_bp тогтворжтол 6–8 мөчлөг давтана", "W_i-г тооцож үйлдвэрийн тээрмийн чадлыг гаргана"],
    params: [
      { k: "ore", n: "Хүдэр", opts: Object.entries(OR).map(([k, v]) => [k, v.n]), v: "erd" },
      { k: "spd", n: "Тээрмийн хурд", u: "% N_c", min: 40, max: 110, step: 1, v: 72 },
      { k: "J", n: "Бөмбөлгийн дүүргэлт J", u: "%", min: 15, max: 50, step: 1, v: 40 },
      { k: "t", n: "Нунтаглах хугацаа", u: "мин", min: 0.5, max: 30, step: 0.5, v: 4 },
      { k: "P1", n: "Хаах шигшүүр P1", opts: [["150", "150 мкм"], ["106", "106 мкм"], ["75", "75 мкм"]], v: "106" },
      { k: "pulp", n: "Зутан", opts: [["dry", "Хуурай (Бонд)"], ["wet", "Нойтон 65 % хатуу"]], v: "dry" },
      { k: "tph", n: "Үйлдвэрийн бүтээмж", u: "т/ц", min: 100, max: 3000, step: 50, v: 1000 },
      { k: "p80t", n: "Зорилтот P80", u: "мкм", min: 75, max: 250, step: 5, v: 150 },
      CHV(X, [["bond", "Бонд: G_bp, эргэлтийн ачаалал"], ["psd", "Ширхэглэл – хугацаа"], ["kin", "−75 мкм – хугацаа"]], "bond"),
    ],
    actions: [{ k: "spin", n: "Үзүүлэх тээрэм эргүүлэх", icon: "play" }, { k: "grind", n: "Нунтаглах (цаг)", icon: "timer" }, { k: "sieve", n: "Шигших", icon: "search" }, { k: "cycle", n: "Бондын дараагийн мөчлөг", pri: true, icon: "reset" }, { k: "wi", n: "W_i тооцоолох", icon: "check" }, { k: "plant", n: "Үйлдвэрийн тээрэм", icon: "bolt" }, { k: "rec", n: "Бичих", icon: "plus" }],
    chart: { x: "Мөчлөг №", y: "G_bp, г/эрг · CL/100", type: "both", series: [{ n: "G_bp" }, { n: "CL/100" }] },
    cols: ["Мөчлөг", "Эргэлт", "Доод анги, г", "Цэвэр шинэ бүтээгдэхүүн, г", "G_bp, г/эрг", "Эргэлтийн ачаалал, %"],
    view: { pos: [0.2, 5.4, 13.8], target: [-0.4, 2.0, 0] },
    reset() {
      seed = newSeed(); nMeas = 0; st = "idle"; tq = 0; batch = null; kin = []; psds = []; bond = null; cyc = []; WiR = null; pl = null; spinning = true;
      pans.forEach((p) => (p.visible = false)); initBalls(); X.act("spin", { on: true }); setChart(); drawBoard(); X.result(null);
    },
    onParam(k) {
      if (k === "chv") return setChart();
      if (k === "J") initBalls();
      if (k === "ore") { if (X.p.ore === "unk") unkWi = 9 + Math.random() * 10; bond = null; cyc = []; WiR = null; pl = null; kin = []; psds = []; drawBoard(); plot(); }
      if (k === "P1") { bond = null; cyc = []; WiR = null; pl = null; drawBoard(); plot(); }
      if (k === "spd" || k === "J" || k === "pulp") { kin = []; psds = []; plot(); }
      if ((k === "tph" || k === "p80t") && WiR) { pl = plant(WiR, bond.F80); drawBoard(); }
    },
    onAction(k) {
      if (st !== "idle" && k !== "spin") return X.note("Ажил дуусахыг хүлээнэ үү", true);
      if (k === "spin") { spinning = !spinning; X.act("spin", { on: spinning }); X.step(0); }
      else if (k === "grind") { st = "grind"; tq = 0; }
      else if (k === "sieve") { if (!batch) return X.note("Эхлээд нунтаглана", true); st = "sieve"; tq = 0; X.note(`Шигшүүрийн шинжилгээ: P80 = ${nf(batch.P80, 0)} мкм`); }
      else if (k === "cycle") nextCycle();
      else if (k === "wi") computeWi();
      else if (k === "plant") { if (!WiR) return X.note("Эхлээд W_i-г тооцоолно", true); pl = plant(WiR, bond.F80); computeWi(); }
      else if (k === "rec") { if (!batch) return X.note("Бичих үр дүн алга — нунтаглах эсвэл Бондын мөчлөг хийнэ", true); X.row(["Үечилсэн", `${batch.t} мин`, `P80 ${nf(batch.P80, 0)} мкм`, `−75 мкм ${nf(batch.f75, 1)} %`, `S₁ ${nf(kinFit()?.S1, 3)} 1/мин`, `${nf(+X.p.spd, 0)} % N_c, J ${X.p.J} %`]); X.note("Үечилсэн нунтаглалтын үр дүнг бичлээ"); }
    },
    tick(dt) {
      // үзүүлэх тээрэм: бөмбөлгийн кинематик (м, с)
      const ph = +X.p.spd / 100, w = spinning ? ph * NCD * TAU / 60 : 0, g = 9.81, Rm = RM / 10, sdt = dt * 0.6;
      ang += w * sdt; drum.rotation.z = ang; lifters.rotation.z = 0;
      const shoulderMax = Math.PI / 2 + 0.6 * ph;
      for (let i = 0; i < NB; i++) {
        const b = BL[i]; if (!b.on) { BS.hide(i); continue; }
        const r = b.r / 10;
        if (b.fly) { b.ft += sdt; b.vy -= g * sdt; b.x += b.vx * sdt; b.y += b.vy * sdt; const h = Math.hypot(b.x, b.y); if (b.ft > 0.04 && h >= r && b.vy < 0) { b.fly = false; b.psi = Math.atan2(b.x, -b.y); } else if (h > r) { b.x *= r / h; b.y *= r / h; } }
        else if (b.roll > 0) { b.roll -= sdt * 2.2; const u = 1 - clamp(b.roll, 0, 1), a0 = b.ps0, a1 = -0.75 + 0.3 * ph; const xa = Math.sin(a0) * r * 0.8, ya = -Math.cos(a0) * r * 0.8, xb = Math.sin(a1) * r, yb = -Math.cos(a1) * r; b.x = lerp(xa, xb, u); b.y = lerp(ya, yb, u) - Math.sin(Math.PI * u) * 0.004; if (b.roll <= 0) { b.psi = a1; } }
        else {
          b.psi += w * sdt; const cd = -ph * ph * b.r / (RM - rb);
          if (w > 0 && cd > -1 && Math.cos(b.psi) <= cd && b.psi > 0) {
            if (ph < 0.62 || b.psi > shoulderMax) { b.roll = 1; b.ps0 = b.psi; }
            else { b.fly = true; b.ft = 0; b.x = Math.sin(b.psi) * r; b.y = -Math.cos(b.psi) * r; b.vx = Math.cos(b.psi) * w * r; b.vy = Math.sin(b.psi) * w * r; }
          }
          if (b.psi > Math.PI * 2) b.psi -= Math.PI * 2;
          if (!b.fly && b.roll <= 0) { b.x = Math.sin(b.psi) * r; b.y = -Math.cos(b.psi) * r; }
        }
        BS.set(i, b.x * 10, b.y * 10, b.z, b.rs);
      }
      BS.done();
      // Бондын тээрэм
      if (st === "bond") { const rate = Math.max(40, revT / 2.2); revs = Math.min(revT, revs + rate * dt); bm.rotation.z += 70 / 60 * TAU * dt * 0.5; if (revs >= revT) { st = "bsieve"; tq = 0; } }
      else if (st === "bsieve" || st === "sieve") { tq += dt; stk.position.x = 0.04 * Math.sin(tq * 40); if (tq > 1.2) { stk.position.x = 0; if (st === "bsieve") finishCycle(); else { X.step(1); plot(); } st = "idle"; } }
      else if (st === "grind") { tq += dt; bm.rotation.z += dt * 3; if (tq > 1.4) { st = "idle"; doBatch(); } }
      setS(ctr.scr, [st === "bond" ? `${Math.floor(revs)} / ${revT}` : bond && cyc.length ? `${cyc[cyc.length - 1].N} эрг` : "0 эрг"]);
      setS(bal.scr, [bond?.pending ? `${nf(bond.pending.U * Math.min(1, revs / revT), 1)} г` : cyc.length ? `${nf(cyc[cyc.length - 1].U, 1)} г` : "0.00 г"]);
      setL(lblM, `${nf(+X.p.spd, 0)} % N_c = ${nf(ph * NCD, 1)} эрг/мин · ${regime()}`);
      setL(lblB, st === "bond" ? `Мөчлөг ${cyc.length + 1}: ${Math.floor(revs)} эрг` : cyc.length ? `G_bp = ${nf(cyc[cyc.length - 1].G, 3)} г/эрг` : "Бондын тээрэм");
    },
    read() {
      const f = kinFit(), L3 = cyc.slice(-3), G = L3.length === 3 ? L3.reduce((s, q) => s + q.G, 0) / 3 : null;
      return [["N_c (Ø300 мм)", nf(NCD, 1), "эрг/мин"], ["Эгзэгтэй хурдын хувь", nf(+X.p.spd, 0), "%"], ["Цэнэгийн горим", regime()], ["P80 (t = " + (batch ? batch.t : X.p.t) + " мин)", batch ? nf(batch.P80, 0) : "—", batch ? "мкм" : ""], ["S₁ (дээд анги)", f && f.S1 != null ? nf(f.S1, 3) : "—", f ? "1/мин" : ""],
        ["G_bp (сүүлийн 3)", G ? nf(G, 3) : "—", G ? "г/эрг" : ""], ["F80 / P80", bond ? `${nf(bond.F80, 0)} / ${L3.length ? nf(L3[L3.length - 1].P80, 0) : "—"}` : "—", "мкм"], ["W_i", WiR ? nf(WiR, 2) : "—", WiR ? "кВт·ц/т" : ""],
        ["Үйлдвэрийн W", pl ? nf(pl.W, 2) : "—", pl ? "кВт·ц/т" : ""], ["Хөдөлгүүрийн чадал", pl ? nf(pl.Pm, 0) : "—", pl ? "кВт" : ""], ["Санал болгох тээрэм", pl ? `${pl.n} × Ø${nf(pl.D, 1)} × ${nf(pl.L, 1)} м` : "—"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ seed, nMeas, kin, psds, batch, cyc, bondP1: bond ? bond.P1 : null, WiR, unkWi }),
    load(s) {
      if (!s) return; seed = +s.seed || seed; nMeas = +s.nMeas || 0; kin = s.kin || []; psds = s.psds || []; batch = s.batch || null; unkWi = +s.unkWi || unkWi;
      cyc = Array.isArray(s.cyc) ? s.cyc : []; WiR = s.WiR == null ? null : +s.WiR; st = "idle";
      if (s.bondP1) { const R0 = bondRun(aFor(+s.bondP1), +s.bondP1, 14, rng(seed + 31)); bond = { P1: +s.bondP1, rows: R0.rows, F80: R0.F80, M0: R0.M0 }; } else bond = null;
      pl = WiR && bond ? plant(WiR, bond.F80) : null; pans.forEach((p, i) => (p.visible = i < psds.length)); plot(); drawBoard();
    },
    dispose() { ballGeo.dispose(); },
  };
  let spinning = true;
  initBalls();
  return I;
};

/* ======================= cyclone — гидроциклоны ангилал ======================= */
MP.cyclone = (X) => {
  const SB = [1180, 850, 600, 425, 300, 212, 150, 106, 75, 53, 38, 25, 15, 10], NC = SB.length; // анги i: [SB[i+1], SB[i]], сүүлийнх — тавиур < 10 мкм
  const DM = SB.map((s, i) => i < NC - 1 ? Math.sqrt(s * SB[i + 1]) : 6);
  const SX = -2.4, CYB = 2.55; // сав ба циклоны тэнхлэг, оройн өндөр

  /* ---- 3D ---- */
  const sump = new T.Group(); X.add(sump, SX, 0, 0.1);
  const acr = own(X, "#cbd5e1", { op: 0.25, r: 0.15 });
  sump.add(X.box(2.4, 0.08, 1.7, "#64748b", { m: 0.5 }));
  [[0, -0.83, 2.4, 0.04], [0, 0.83, 2.4, 0.04]].forEach(([x, z, w, d]) => { const m = X.box(w, 1.45, d, acr); m.position.set(x, 0, z); m.renderOrder = 2; sump.add(m); });
  [-1.18, 1.18].forEach((x) => { const m = X.box(0.04, 1.45, 1.7, acr); m.position.x = x; m.renderOrder = 2; sump.add(m); });
  const slM = own(X, "#7a6a58", { r: 0.35, op: 0.92 }), slurry = X.box(2.34, 1.0, 1.64, slM); slurry.position.y = 0.08; sump.add(slurry);
  X.tag(sump, "Зутангийн сав, хутгуур — зутанг жигд холино");
  const ag = new T.Group(); ag.position.set(-0.6, 0, 0); sump.add(ag);
  const agS = X.cyl(0.04, 0.04, 1.6, "#cbd5e1", { m: 0.85 }); agS.position.y = 0.3; ag.add(agS);
  const agB = X.box(0.5, 0.04, 0.1, "#94a3b8", { m: 0.8 }); agB.position.y = 0.35; ag.add(agB);
  const agM = X.cyl(0.18, 0.18, 0.35, "#1d4ed8", { r: 0.4 }); agM.position.y = 1.85; sump.add(agM); agM.position.x = -0.6;
  // насос
  const pump = new T.Group(); X.add(pump, -0.2, 0, 1.0);
  const vol = X.cyl(0.42, 0.42, 0.3, "#b91c1c", { m: 0.4, r: 0.45 }); vol.rotation.x = Math.PI / 2; vol.position.y = 0.55; pump.add(vol);
  const pm = X.cyl(0.3, 0.3, 0.8, "#1e3a8a", { r: 0.4 }); pm.rotation.x = Math.PI / 2; pm.position.set(0, 0.55, -0.55); pump.add(pm);
  pump.add(X.box(0.9, 0.15, 1.5, "#334155", { m: 0.5 })); X.tag(pump, "Зутангийн төвөөс зугтах насос (давтамж хувиргагчтай)");
  X.add(X.tube([[SX + 1.0, 0.3, 0.6], [-0.9, 0.3, 1.0], [-0.42, 0.55, 1.0]], 0.07, "#475569"), 0, 0, 0);
  // циклон
  const cyc = new T.Group(); X.add(cyc, SX, CYB, 0.1);
  const glassC = own(X, "#e0f2fe", { op: 0.28, r: 0.05, side: 1 });
  const body = new T.Mesh(new T.LatheGeometry([[0.07, 0], [0.5, 2.2], [0.5, 3.1], [0.5, 3.12]].map(([r, y]) => new T.Vector2(r, y)), 36), glassC); body.renderOrder = 3; cyc.add(body);
  const lidC = X.cyl(0.56, 0.56, 0.08, "#475569", { m: 0.6 }); lidC.position.y = 3.1; cyc.add(lidC);
  const vf = X.cyl(0.17, 0.17, 1.2, own(X, "#94a3b8", { op: 0.5, m: 0.5 })); vf.position.y = 2.4; cyc.add(vf);
  const inlet = X.box(0.4, 0.28, 0.9, "#64748b", { m: 0.6 }); inlet.position.set(0.32, 2.75, 0.55); cyc.add(inlet);
  const spig = X.cyl(0.1, 0.09, 0.14, "#1f2937", { m: 0.5 }); spig.position.y = -0.12; cyc.add(spig);
  const airC = X.cyl(0.05, 0.05, 3.2, own(X, "#f8fafc", { op: 0.55, r: 0.1 })); airC.position.y = -0.05; cyc.add(airC);
  X.tag(body, "Гидроциклон Ø100–150 мм (тунгалаг): эргэлдэх урсгал, агаарын цөм"); X.tag(spig, "Элсний хошуу (spigot) D_u"); X.tag(vf, "Халианы хоолой (vortex finder) D_o");
  const frame = X.add(X.box(0.12, CYB + 3.4, 0.12, "#334155", { m: 0.5 }), SX + 0.85, 0, -0.75); void frame;
  const arm = X.add(X.box(0.9, 0.1, 0.1, "#334155", { m: 0.5 }), SX + 0.42, CYB + 2.6, -0.75); void arm;
  const ofp = X.add(X.tube([[SX, CYB + 3.15, 0.1], [SX, CYB + 3.6, 0.1], [SX + 1.0, CYB + 3.6, 0.1], [SX + 1.35, CYB + 2.6, 0.1], [SX + 1.0, 1.6, 0.4]], 0.08, own(X, "#cbd5e1", { op: 0.6 })), 0, 0, 0); ofp.renderOrder = 2;
  X.tag(ofp, "Халианы хоолой → сав (эсвэл дээж таслагч)");
  X.add(X.tube([[-0.2, 0.8, 1.0], [-0.2, 2.0, 1.0], [-0.6, CYB + 2.85, 0.75], [SX + 0.42, CYB + 2.85, 0.65]], 0.07, "#475569"), 0, 0, 0);
  const gg = gauge(X, { r: 0.28, max: 250, unit: "кПа", red: 200 }); X.add(gg.g, -0.75, CYB + 3.0, 1.0); X.tag(gg.g, "Оролтын даралтын манометр");
  // элсний урсгал: шүршүүр / олс
  const sprayM = own(X, "#8b7d6b", { op: 0.55, side: 1, r: 0.6 }), sprayG = new T.ConeGeometry(1, 1, 24, 1, true); sprayG.translate(0, -0.5, 0);
  const spray = new T.Mesh(sprayG, sprayM); spray.position.set(SX, CYB - 0.19, 0.1); X.g.add(spray);
  const rope = X.add(X.cyl(0.045, 0.045, 1.0, "#6b5d4c", { r: 0.5 }), SX, 1.45, 0.1); rope.visible = false;
  // эргэлдэх бөөмс
  const PG = new T.SphereGeometry(1, 6, 5), PM = own(X, "#ffffff", { r: 0.6 }), NPp = 70, SW = swarm(X, PG, PM, NPp); cyc.add(SW.im);
  const PP = Array.from({ length: NPp }, (_, i) => ({ u: (i / NPp), a: i * 2.4, k: i % 3 }));
  for (let i = 0; i < NPp; i++) SW.color(i, PP[i].k === 0 ? "#4b3b2a" : PP[i].k === 1 ? "#a08868" : "#e8dcc8");
  // дээж таслагч, хувин, Марсигийн жин, лазер
  const buckets = [0, 1, 2].map((i) => { const b = X.cyl(0.32, 0.27, 0.6, ["#f59e0b", "#2563eb", "#16a34a"][i], { r: 0.5, open: false }); X.add(b, 0.9 + i * 0.8, 0, 1.9); return b; });
  X.tag(buckets[0], "Хувин: тэжээл / халиа / элсний дээж (хугацаатай таслах)");
  const marcy = new T.Group(); X.add(marcy, 3.6, 0, 1.4);
  marcy.add(X.box(0.1, 2.4, 0.1, "#334155")); const mb = X.box(0.6, 0.08, 0.4, "#334155"); mb.position.y = 2.4; marcy.add(mb);
  const md = gauge(X, { r: 0.3, max: 3, unit: "г/см³ · Марси" }); md.g.position.set(0.3, 1.9, 0.2); marcy.add(md.g);
  const mc = X.cyl(0.2, 0.2, 0.45, "#cbd5e1", { m: 0.7 }); mc.position.set(0.3, 1.05, 0.2); marcy.add(mc);
  X.tag(marcy, "Марсигийн нягтын жин (1 л сав) — зутангийн нягт, % хатуу");
  const lz = meter(X, 1.6, 0.9, 1.0, "ЛАЗЕР ШИРХЭГ ХЭМЖИГЧ"); X.add(lz.g, 5.4, 0, 1.2, -0.3);
  const bd = board(X, 5.0, 3.0, { px: 1200, y: 1.0 }); X.add(bd.g, 2.9, 0, -2.8, -0.03); X.tag(bd.g, "Ялгах муруй (Тромп), d50c");
  const lblQ = X.label("", [SX + 0.9, CYB + 3.9, 0.3], { cls: "big" }), lblU = X.label("", [SX - 0.9, 1.6, 0.6]);
  shadow(X.g);

  /* ---- Плиттийн загвар ---- */
  const geom = () => { const Dc = +X.p.Dc / 10, Do = +X.p.Do / 10, Du = +X.p.Du / 10; return { Dc, Di: 0.28 * Dc, Do, Du, h: 3.2 * Dc }; };
  const phiV = (w, rs) => 100 * (w / rs) / (w / rs + 100 - w), rhoP = (w, rs) => 100 / (w / rs + 100 - w);
  const wOf = (rp, rs) => 100 * rs * (rp - 1) / (rp * (rs - 1));
  const feedPSD = (P80) => { const f = []; for (let i = 0; i < NC - 1; i++) f.push((rrPass(SB[i], P80, 0.85) - rrPass(SB[i + 1], P80, 0.85)) / 100); f.push(rrPass(10, P80, 0.85) / 100); f[0] += 1 - rrPass(1180, P80, 0.85) / 100; return f; };
  function cyclone(f, w, rs, P) {
    const g = geom(), pv = phiV(w, rs), rp = rhoP(w, rs);
    const Q = Math.pow(P * Math.pow(g.Dc, 0.37) * Math.pow(g.Di, 0.94) * Math.pow(g.h, 0.28) * Math.pow(g.Du * g.Du + g.Do * g.Do, 0.87) / (1.88 * Math.exp(0.0055 * pv)), 1 / 1.78);
    const d50c = 50.5 * Math.pow(g.Dc, 0.46) * Math.pow(g.Di, 0.6) * Math.pow(g.Do, 1.21) * Math.exp(0.063 * pv) / (Math.pow(g.Du, 0.71) * Math.pow(g.h, 0.38) * Math.pow(Q, 0.45) * Math.sqrt(rs - 1));
    const H = P / (rp * 9.81), S = 1.9 * Math.pow(g.Du / g.Do, 3.31) * Math.pow(g.h, 0.54) * Math.pow(g.Du * g.Du + g.Do * g.Do, 0.36) * Math.exp(0.0054 * pv) / (Math.pow(H, 0.24) * Math.pow(g.Dc, 1.11));
    let Rf = clamp(S / (1 + S) * 0.9, 0.03, 0.8); const m = 1.94 * Math.exp(-1.58 * S / (1 + S)) * Math.pow(g.Dc * g.Dc * g.h / Q, 0.15) * (1 - 0.006 * Math.max(0, pv - 10));
    const yc = DM.map((d) => 1 - Math.exp(-0.693 * Math.pow(d / d50c, m)));
    const Wf = (100 - w) / w; // ус/хатуу (масс)
    const solve = (Rfx, kap) => { const y = yc.map((v) => Rfx + (1 - Rfx) * v * kap), su = f.reduce((s, fi, i) => s + fi * y[i], 0), Vs = su / rs, Vw = Rfx * Wf; return { y, su, phU: Vs / (Vs + Vw) }; };
    let r = solve(Rf, 1), rope = false;
    if (r.phU > 0.53) { rope = true; Rf *= 0.55; let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2; if (solve(Rf, k).phU > 0.53) hi = k; else lo = k; } r = solve(Rf, lo); }
    const U = r.su, uu = f.map((fi, i) => fi * r.y[i] / U), oo = f.map((fi, i) => fi * (1 - r.y[i]) / (1 - U));
    const wu = 100 / (1 + Rf * Wf / U), wo = 100 / (1 + (1 - Rf) * Wf / (1 - U));
    const spray = rope ? 4 : clamp(14 + 40 * (0.5 - r.phU), 8, 34);
    return { Q, d50c, S, Rf, m, y: r.y, yc, U, u: uu, o: oo, f, w, wu, wo, pv, rp, rope, phU: r.phU, spray };
  }
  // тээрмийн нэг дамжлагын шилжүүлэх функц (1-р эрэмбийн бутралт)
  const Bc = (u) => 0.45 * Math.pow(u, 0.8) + 0.55 * Math.pow(u, 3.5);
  function mill(v, tau) { const m = v.slice(), S = DM.map((d, i) => i === NC - 1 ? 0 : 0.9 * Math.pow(d / 1000, 1.0) / (1 + Math.pow(d / 2000, 2.5)) * 6);
    for (let s = 0; s < 20; s++) { const h = tau / 20, d = new Array(NC).fill(0); for (let j = 0; j < NC - 1; j++) { const o = S[j] * m[j], nrm = Bc(SB[j + 1] / SB[j]); d[j] -= o; for (let i = j + 1; i < NC; i++) d[i] += o * ((Bc(SB[i] / SB[j]) - (i < NC - 1 ? Bc(SB[i + 1] / SB[j]) : 0)) / nrm); } for (let i = 0; i < NC; i++) m[i] = Math.max(0, m[i] + h * d[i]); }
    const t = m.reduce((a, b) => a + b, 0); return m.map((x) => x / t); }
  function circuit() {
    const rs = +X.p.SG, w = +X.p.w, P = +X.p.P, fr = feedPSD(+X.p.P80);
    if (X.p.circ !== "closed") { const c = cyclone(fr, w, rs, P); return { ...c, CL: null, T: null, Fc: 1 }; }
    let U = 1.5, md = fr.slice(), c = null;
    for (let it = 0; it < 80; it++) { const feed = fr.map((x, i) => (x + U * md[i]) / (1 + U)); c = cyclone(feed, w, rs, P); const Un = c.U / (1 - c.U); const uRel = c.u; md = mill(uRel, 0.9 / Math.sqrt(1 + Un)); U = lerp(U, Un, 0.5); }
    return { ...c, CL: U * 100, T: +X.p.tph, Fc: 1 + U };
  }
  const cumP = (v) => { const pts = []; let a = 0; for (let i = NC - 1; i >= 1; i--) { a += v[i]; pts.push([SB[i], 100 * a]); } pts.push([SB[0], 100]); return pts; };

  /* ---- төлөв ---- */
  let C = circuit(), seed = newSeed(), nMeas = 0, pumpOn = false, st = "idle", tq = 0, Pnow = 0, samp = null, sized = null, part = null, prev = null, t0 = 0;
  const R = () => rng(seed + 7919 * (++nMeas));
  const cycN = () => +X.p.nc;
  function capacityNote() { if (X.p.circ !== "closed") return null; const solids = C.T * C.Fc, Qreq = solids * 1000 / 60 / (C.w / 100) / C.rp; return { Qreq, need: Math.ceil(Qreq / C.Q) }; }
  function cut() {
    if (!pumpOn) return X.note("Насосыг асааж горимыг тогтворжуулна", true);
    const r = R(), tS = 10, Qo = (1 - C.S / (1 + C.S)) * C.Q, Qu = C.S / (1 + C.S) * C.Q; // л/мин
    const mk = (Ql, w, rp) => { const V = Ql * tS / 60 * (1 + 0.01 * r.g()), M = V * rp * (1 + 0.005 * r.g()), rpm = rp * (1 + 0.004 * r.g()); return { V, M, rp: rpm, w: wOf(rpm, +X.p.SG) }; };
    samp = { F: mk(C.Q, C.w, C.rp), O: mk(Qo, C.wo, rhoP(C.wo, +X.p.SG)), U: mk(Qu, C.wu, rhoP(C.wu, +X.p.SG)), tS };
    st = "cut"; tq = 0; X.step(2); sized = null; part = null;
  }
  function sizeAn() {
    if (!samp) return X.note("Эхлээд дээж таслана", true);
    const r = R(), noisy = (v) => { const n = v.map((x) => Math.max(0, x * (1 + 0.012 * r.g()))); const s = n.reduce((a, b) => a + b, 0); return n.map((x) => x / s); };
    sized = { f: noisy(C.f), o: noisy(C.o), u: noisy(C.u) }; st = "size"; tq = 0; X.step(3); plot(); drawBoard();
  }
  function compute() {
    if (!sized) return X.note("Ширхэглэлийн шинжилгээ хийгдээгүй", true);
    const { f, o, u } = sized; let nu = 0, de = 0; for (let i = 0; i < NC; i++) { nu += (f[i] - o[i]) * (u[i] - o[i]); de += (u[i] - o[i]) ** 2; }
    const UFs = clamp(nu / de, 0.02, 0.98), Df = (100 - samp.F.w) / samp.F.w, Do = (100 - samp.O.w) / samp.O.w, Du = (100 - samp.U.w) / samp.U.w, UFw = clamp((Df - Do) / (Du - Do), 0.02, 0.98);
    const UF = (UFs + UFw) / 2, Rf = clamp(UF * Du / Df, 0, 0.95);
    const y = f.map((fi, i) => clamp(UF * u[i] / Math.max(1e-6, fi), 0, 1)), yc = y.map((v) => clamp((v - Rf) / (1 - Rf), 0, 1));
    const pts = []; for (let i = 0; i < NC - 1; i++) if (yc[i] > 0.08 && yc[i] < 0.92 && f[i] > 0.01) pts.push([Math.log(DM[i]), Math.log(-Math.log(1 - yc[i]) / 0.693)]);
    const fit = X.linfit(pts), m = fit ? fit.a : NaN, d50c = fit ? Math.exp(-fit.b / fit.a) : NaN;
    const dAt = (arr, p) => { const xs = [], ys = []; for (let i = NC - 2; i >= 0; i--) { xs.push(arr[i]); ys.push(Math.log(DM[i])); } for (let i = 1; i < xs.length; i++) if (xs[i] < xs[i - 1]) xs[i] = xs[i - 1] + 1e-6; return Math.exp(interp(xs, ys, p)); };
    const d50 = dAt(y, 0.5), d25 = dAt(y, 0.25), d75 = dAt(y, 0.75), Imp = (d75 - d25) / (2 * d50);
    part = { UF, UFs, UFw, Rf, y, yc, m, d50c, d50, Imp, fitR2: fit ? fit.r2 : 0 };
    X.clearRows(); for (let i = 0; i < NC; i++) X.row([i < NC - 1 ? `${SB[i + 1]}–${SB[i]}` : "−10", +(100 * f[i]).toFixed(2), +(100 * o[i]).toFixed(2), +(100 * u[i]).toFixed(2), +(100 * y[i]).toFixed(1), +(100 * yc[i]).toFixed(1)]);
    X.step(4); plot(); drawBoard();
    const P80o = sizeAt(cumP(o), 80), cap = capacityNote();
    X.result(`Масс баланс: U/F = ${nf(UFs, 3)} (ширхэглэлээр), ${nf(UFw, 3)} (шингэрүүлэлтээр) → ${nf(UF, 3)}; усны хуваарилалт <b>R<sub>f</sub> = ${nf(100 * Rf, 1)} %</b>. ` +
      `Засварласан муруй: <b>d<sub>50c</sub> = ${nf(d50c, 1)} мкм</b> (Плитт: ${nf(C.d50c, 1)} мкм), <b>m = ${nf(m, 2)}</b> ${m >= 2 ? "(хурц ялгалт)" : "(муу ялгалт, m &lt; 2)"}; d<sub>50</sub> = ${nf(d50, 1)} мкм, I = ${nf(Imp, 2)}. Халианы P80 = ${nf(P80o, 0)} мкм. ` +
      (C.rope ? "<b>Олс урсгал (roping)</b>: элсний хошуу хэт ачааллаа (элсэнд эзлэхүүнээр &gt; 53 % хатуу) — бүдүүн ширхэг халиа руу гарч ялгалт уналаа; хошууг томруулах эсвэл хатуугийн хувийг бууруулна. " : `Элсний урсгал шүршүүр хэлбэртэй (${nf(C.spray * 2, 0)}°). `) +
      (C.CL != null ? `Битүү мөчлөг: эргэлтийн ачаалал <b>CL = ${nf(C.CL, 0)} %</b>${cap ? `, циклоны тэжээл ${nf(cap.Qreq, 0)} л/мин → ${cap.need} циклон шаардлагатай (${cycN()} суурилуулсан)` : ""}. ` : "") +
      "Циклон хэзээ ч төгс ялгадаггүй: тэжээлийн нэг хэсэг устайгаа элс рүү шууд гардаг; хошуу олс болбол ангилал нурна.");
    X.sync();
  }
  const lgP = (pts) => pts.map(([x, y]) => [+Math.log10(x).toFixed(4), +y.toFixed(2)]);
  function setChart() {
    if (X.p.chv === "psd") X.chartCfg({ x: "lg d (d, мкм)", y: "Нэвтрэлт, %", type: "both", xr: [0.9, 3.1], yr: [0, 100], series: [{ n: "Тэжээл", c: "#64748b" }, { n: "Халиа", c: "#2563eb" }, { n: "Элс", c: "#b45309" }], lines: [{ y: 80, n: "80 %", c: "#94a3b8" }] });
    else X.chartCfg({ x: "lg d (d, мкм)", y: "Элсэнд гарах хувь, %", type: "both", xr: [0.9, 3.1], yr: [0, 100], series: [{ n: "y (бодит)", c: "#e11d48" }, { n: "y_c (засварласан)", c: "#2563eb" }, { n: "Загвар (тааруулсан)", c: "#16a34a" }, { n: "Өмнөх бичлэг", c: "#94a3b8" }], lines: [{ y: 50, n: "50 %", c: "#94a3b8" }] });
    plot();
  }
  const modelCurve = (d50c, m, Rf) => Array.from({ length: 41 }, (_, i) => { const lx = 0.9 + i * 0.055, d = 10 ** lx; return [+lx.toFixed(3), +(100 * (Rf + (1 - Rf) * (1 - Math.exp(-0.693 * Math.pow(d / d50c, m))))).toFixed(2)]; });
  function plot() {
    if (X.p.chv === "psd") { const s = sized || null; X.plotSet(0, s ? lgP(cumP(s.f)) : []); X.plotSet(1, s ? lgP(cumP(s.o)) : []); X.plotSet(2, s ? lgP(cumP(s.u)) : []); return; }
    const p = part; X.plotSet(0, p ? DM.slice(0, NC - 1).map((d, i) => [+Math.log10(d).toFixed(3), +(100 * p.y[i]).toFixed(1)]) : []); X.plotSet(1, p ? DM.slice(0, NC - 1).map((d, i) => [+Math.log10(d).toFixed(3), +(100 * p.yc[i]).toFixed(1)]) : []);
    X.plotSet(2, p && p.m > 0 ? modelCurve(p.d50c, p.m, 0) : []); X.plotSet(3, prev ? modelCurve(prev.d50c, prev.m, 0) : []);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Ялгах муруй (Тромп)", 24, 32, { f: F(30, 800) });
      const p = part, S = [{ pts: DM.slice(0, NC - 1).map((d, i) => [d, 100 * C.y[i]]), c: "#fecaca", w: 2, dash: [8, 6] }];
      if (p) { S.push({ pts: DM.slice(0, NC - 1).map((d, i) => [d, 100 * p.y[i]]), c: "#e11d48", w: 3, dots: 6 }); S.push({ pts: DM.slice(0, NC - 1).map((d, i) => [d, 100 * p.yc[i]]), c: "#2563eb", w: 3, dots: 6 }); }
      gplot(c, 6, 60, 700, H - 66, S, { logx: true, xr: [5, 1200], yr: [0, 100], xt: [5, 10, 20, 50, 100, 200, 500, 1000], xl: "Ширхгийн хэмжээ, мкм (лог)", yl: "Элсэнд гарах хувь, %", fs: 21, lines: [{ y: 50, c: "#94a3b8" }].concat(p ? [{ x: p.d50c, c: "#2563eb", n: "d50c" }] : []) });
      const x0 = 720; rr(c, x0, 64, W - x0 - 12, H - 76, 14); c.fillStyle = "#f1f5f9"; c.fill();
      const rows = [["Q (1 циклон)", nf(C.Q, 0) + " л/мин"], ["P", nf(+X.p.P, 0) + " кПа"], ["% хатуу F/O/U", `${nf(C.w, 0)}/${nf(C.wo, 0)}/${nf(C.wu, 0)}`], ["R_f", nf(100 * (p ? p.Rf : C.Rf), 1) + " %"], ["d50c", p ? nf(p.d50c, 1) + " мкм" : `(${nf(C.d50c, 0)})`], ["m", p ? nf(p.m, 2) : `(${nf(C.m, 2)})`], ["Элсний урсгал", C.rope ? "ОЛС!" : "шүршүүр"], ["CL", C.CL != null ? nf(C.CL, 0) + " %" : "нээлттэй"]];
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 16, 100 + i * 60, { f: F(23, 700), c: "#475569" }); txt(c, b, W - 22, 100 + i * 60, { f: F(24, 800), a: "right", c: i === 6 && C.rope ? "#dc2626" : "#0f172a" }); });
    });
  }
  function refresh() { C = circuit(); spray.visible = !C.rope; rope.visible = C.rope && pumpOn; airC.visible = pumpOn && !C.rope; drawBoard(); plot(); }

  const I = {
    title: "Хүдэр ангилан ялгах: гидроциклоны ялгах муруй (Тромп), d50c, усны хуваарилалт, битүү мөчлөгийн эргэлтийн ачаалал",
    goal: "Гидроциклоны стендэд тэжээл, халиа, элсний дээж авч нягт, ширхэглэлээр <b>массын баланс</b> хийж <b>ялгах муруй</b>, d50, засварласан d50c, ялгалтын хурц чанар, усны хуваарилалтыг тодорхойлох; оролтын даралт, хатуугийн хувь, элсний хошууны диаметрийн нөлөөг Плиттийн загвартай харьцуулах; «олсон» урсгалын (roping) горимыг таних; тээрэмтэй битүү мөчлөгийн <b>эргэлтийн ачаалал</b>-ыг тооцоолох.",
    kit: ["Гидроциклон Ø100–150 мм (солигддог vortex finder, spigot)", "Зутангийн насос (давтамж хувиргагчтай), сав, хутгуур", "Даралтын манометр, зарцуулалт хэмжигч", "Марсигийн нягтын жин", "Дээж таслагч", "Шигшүүрийн багц / лазер ширхэг хэмжигч", "Секундомер, хувин"],
    theory: "<p><b>% хатуу</b> (масс) w = 100·ρ<sub>s</sub>·(ρ<sub>p</sub> − 1)/(ρ<sub>p</sub>·(ρ<sub>s</sub> − 1)). Хоёр бүтээгдэхүүний баланс (хатуу/ус/анги): U/F = (f − o)/(u − o).</p>" +
      "<p><b>Ялгах муруй</b> y<sub>i</sub> = U·u<sub>i</sub>/(F·f<sub>i</sub>); усны хуваарилалт R<sub>f</sub>; засварласан y<sub>c</sub> = (y − R<sub>f</sub>)/(1 − R<sub>f</sub>); загвар y<sub>c</sub> = 1 − exp(−0.693·(d/d<sub>50c</sub>)<sup>m</sup>) (m = 2–3.5 сайн, &lt; 2 муу); I = (d<sub>75</sub> − d<sub>25</sub>)/(2·d<sub>50</sub>).</p>" +
      "<p><b>Плитт:</b> d<sub>50c</sub> = 50.5·D<sub>c</sub><sup>0.46</sup>·D<sub>i</sub><sup>0.6</sup>·D<sub>o</sub><sup>1.21</sup>·exp(0.063·φ<sub>v</sub>)/(D<sub>u</sub><sup>0.71</sup>·h<sup>0.38</sup>·Q<sup>0.45</sup>·(ρ<sub>s</sub> − ρ<sub>l</sub>)<sup>0.5</sup>) (см, л/мин, эзлэх %, г/см³ → мкм); P = 1.88·Q<sup>1.78</sup>·exp(0.0055φ<sub>v</sub>)/(D<sub>c</sub><sup>0.37</sup>D<sub>i</sub><sup>0.94</sup>h<sup>0.28</sup>(D<sub>u</sub>² + D<sub>o</sub>²)<sup>0.87</sup>). Бүтээмж Q ∝ D<sub>c</sub>²·√P (P-г 2 дахин → Q +41 %). Нарийн ялгалт: жижиг циклон, их даралт, бага % хатуу, том хошуу.</p>" +
      "<p><b>Олс урсгал (roping):</b> элс эзлэхүүнээр ~ 50–55 %-иас их хатуутай болбол хошуу хэт ачаалж бүдүүн ширхэг халиа руу гарна; хэвийн нь 20–30°-ын шүхэр/шүршүүр хэлбэр.</p>" +
      "<p><b>Битүү мөчлөг:</b> эргэлтийн ачаалал CL % = 100·(o − f)/(f − u) (тухайн хэмжээний хуримтлагдсан нэвтрэлтээр) эсвэл U/O; ердийн 150–350 %.</p>",
    safety: "Зутангийн шугам даралттай — холбоосыг шалгах, цацралтаас нүдний шил; насосны эргэх хэсэг; шалан дээр асгарсан зутан гулгамтгай; дуу чимээ.",
    steps: ["Зутанг бэлтгэж хутган нягтыг Марсигийн жингээр хэмжинэ", "Насосоор циклонд өгч даралт, зарцуулалтыг тогтворжуулна", "Халиа, элсний урсгалыг нэгэн зэрэг хугацаатайгаар авч масс, нягтыг хэмжинэ", "Гурван бүтээгдэхүүний ширхэглэлийг тодорхойлно", "Ялгах муруй, d50c, m, R_f-ийг тооцоолно", "Даралт, хатуугийн хувь, хошууг сольж давтана"],
    params: [
      { k: "Dc", n: "Циклоны диаметр D_c", opts: [["75", "75 мм"], ["100", "100 мм"], ["150", "150 мм"], ["250", "250 мм"]], v: "100" },
      { k: "Do", n: "Халианы хоолой D_o", u: "мм", min: 20, max: 60, step: 1, v: 34 },
      { k: "Du", n: "Элсний хошуу D_u", u: "мм", min: 10, max: 40, step: 1, v: 19 },
      { k: "P", n: "Оролтын даралт", u: "кПа", min: 40, max: 250, step: 5, v: 100 },
      { k: "w", n: "Тэжээлийн хатуу", u: "% масс", min: 10, max: 65, step: 1, v: 35 },
      { k: "SG", n: "Хүдрийн нягт ρ_s", u: "г/см³", min: 2.6, max: 4.5, step: 0.05, v: 2.7 },
      { k: "P80", n: "Тэжээлийн P80", u: "мкм", min: 100, max: 600, step: 10, v: 250 },
      { k: "nc", n: "Циклоны тоо", u: "ш", min: 1, max: 6, step: 1, v: 1 },
      { k: "circ", n: "Схем", opts: [["open", "Нээлттэй"], ["closed", "Бөмбөлөгт тээрэмтэй битүү"]], v: "open" },
      { k: "tph", n: "Шинэ тэжээл (битүү)", u: "т/ц", min: 1, max: 20, step: 0.5, v: 4 },
      CHV(X, [["part", "Ялгах муруй"], ["psd", "Ширхэглэл F/O/U"]], "part"),
    ],
    actions: [{ k: "pump", n: "Насос асаах", pri: true, icon: "play" }, { k: "setp", n: "Даралт тохируулах", icon: "timer" }, { k: "cut", n: "Дээж таслах (10 с)", icon: "drop" }, { k: "size", n: "Ширхэглэлийн шинжилгээ", icon: "search" }, { k: "part", n: "Ялгах муруй тооцоолох", icon: "check" }, { k: "spig", n: "Хошуу солих", icon: "shuffle" }, { k: "rec", n: "Бичих (харьцуулах)", icon: "plus" }],
    chart: { x: "lg d (d, мкм)", y: "Элсэнд гарах хувь, %", type: "both", series: [{ n: "y" }] },
    cols: ["Анги, мкм", "Тэжээл, %", "Халиа, %", "Элс, %", "y, %", "y_c, %"],
    view: { pos: [0.6, 5.6, 13.8], target: [0.0, 2.6, 0] },
    reset() { seed = newSeed(); nMeas = 0; pumpOn = false; st = "idle"; Pnow = 0; samp = null; sized = null; part = null; prev = null; X.act("pump", { n: "Насос асаах", on: false }); setChart(); refresh(); X.result(null); },
    onParam(k) {
      if (k === "chv") return setChart();
      if (k !== "nc" && k !== "tph") { samp = null; sized = null; part = null; }
      if (k === "Dc") { const s = Math.sqrt(+X.p.Dc / 100); cyc.scale.set(s, s, s); }
      refresh();
    },
    onAction(k) {
      if (k === "pump") { pumpOn = !pumpOn; X.act("pump", { n: pumpOn ? "Насос зогсоох" : "Насос асаах", on: pumpOn }); if (pumpOn) { X.step(0); st = "ramp"; t0 = 0; } refresh(); return; }
      if (st !== "idle") return X.note("Ажил дуусахыг хүлээнэ үү", true);
      if (k === "setp") { if (!pumpOn) return X.note("Насос асаагүй", true); st = "ramp"; t0 = 0; }
      else if (k === "cut") cut(); else if (k === "size") sizeAn(); else if (k === "part") compute();
      else if (k === "spig") { const L = [12, 16, 19, 22, 25, 32, 40], i = L.findIndex((v) => v > +X.p.Du); X.setParam("Du", i < 0 ? L[0] : L[i]); I.onParam("Du"); X.note(`Элсний хошуу D_u = ${X.p.Du} мм`); X.step(5); }
      else if (k === "rec") { if (!part) return X.note("Эхлээд ялгах муруйг тооцоолно", true); prev = { d50c: part.d50c, m: part.m }; X.row(["— бичлэг —", `D_u ${X.p.Du}`, `P ${X.p.P} кПа`, `${X.p.w} %`, `d50c ${nf(part.d50c, 1)}`, `m ${nf(part.m, 2)}`]); plot(); X.note("Бичлээ — параметр өөрчилж харьцуулна"); }
    },
    tick(dt, t) {
      const Pt = pumpOn ? +X.p.P : 0; if (st === "ramp") { t0 += dt; if (t0 > 1.2) { st = "idle"; X.step(1); } }
      Pnow = lerp(Pnow, Pt, clamp(dt * 2.5, 0, 1)); gg.set(Pnow * (1 + (pumpOn ? 0.01 * Math.sin(t * 9) : 0)));
      if (pumpOn) { agB.rotation.y += dt * 8; ag.rotation.y += 0; vol.rotation.z += dt * 12; }
      const run = Pnow / Math.max(1, +X.p.P);
      for (let i = 0; i < NPp; i++) { const p = PP[i]; if (!pumpOn) { SW.hide(i); continue; }
        p.u += dt * (0.12 + 0.1 * run); if (p.u > 1) p.u -= 1; p.a += dt * 9 * run;
        const up = p.k === 2 || (p.k === 1 && C.d50c > 60) || (C.rope && p.k !== 2 && i % 4 === 0);
        let y, r; if (!up) { y = lerp(2.9, 0.05, p.u); r = y > 2.2 ? 0.42 : 0.07 + (0.43 - 0.07) * y / 2.2; } else { y = p.u < 0.5 ? lerp(2.9, 1.4, p.u * 2) : lerp(1.4, 3.3, (p.u - 0.5) * 2); r = p.u < 0.5 ? (y > 2.2 ? 0.4 : 0.07 + 0.33 * y / 2.2) : 0.12; }
        SW.set(i, Math.cos(p.a) * r, y, Math.sin(p.a) * r, p.k === 0 ? 0.035 : p.k === 1 ? 0.026 : 0.018); }
      SW.done();
      const sv = pumpOn ? run : 0, ang = C.spray * D2R, L = 1.0; spray.visible = pumpOn && !C.rope; rope.visible = pumpOn && C.rope; airC.visible = pumpOn && !C.rope;
      spray.scale.set(Math.max(0.02, Math.tan(ang) * L * sv), L, Math.max(0.02, Math.tan(ang) * L * sv)); spray.position.y = CYB - 0.19 * cyc.scale.y;
      if (st === "cut") { tq += dt; buckets.forEach((b, i) => (b.position.y = 0.05 * Math.sin(tq * 6 + i))); if (tq > 1.6) { st = "idle"; buckets.forEach((b) => (b.position.y = 0)); X.note(`Дээж: F ${nf(samp.F.M / 1000, 2)} кг (ρ ${nf(samp.F.rp, 3)}), O ${nf(samp.O.M / 1000, 2)} кг (ρ ${nf(samp.O.rp, 3)}), U ${nf(samp.U.M / 1000, 2)} кг (ρ ${nf(samp.U.rp, 3)})`); } }
      if (st === "size") { tq += dt; if (tq > 1.2) st = "idle"; }
      md.set(samp ? samp.U.rp : pumpOn ? C.rp : 0);
      setS(lz.scr, sized ? [`O P80 ${nf(sizeAt(cumP(sized.o), 80), 0)} мкм`, `U P80 ${nf(sizeAt(cumP(sized.u), 80), 0)} мкм`] : ["— мкм"]);
      setL(lblQ, pumpOn ? `Q ${nf(C.Q * run, 0)} л/мин · ${nf(Pnow, 0)} кПа${C.rope ? " · ОЛС УРСГАЛ" : ""}` : "Насос зогссон");
      setL(lblU, pumpOn ? (C.rope ? "элс: олс (roping)" : `элс: шүршүүр ${nf(2 * C.spray, 0)}°`) : "");
    },
    read() {
      const p = part, cap = capacityNote();
      return [["Q (1 циклон)", nf(C.Q, 0), "л/мин"], ["Даралт", nf(Pnow, 0), "кПа"], ["% хатуу F / O / U", `${nf(samp ? samp.F.w : C.w, 1)} / ${nf(samp ? samp.O.w : C.wo, 1)} / ${nf(samp ? samp.U.w : C.wu, 1)}`, "%"], ["U/F (хатуу)", nf(p ? p.UF : C.U, 3)], ["Усны хуваарилалт R_f", nf(100 * (p ? p.Rf : C.Rf), 1), "%"],
        ["d50 / d50c", p ? `${nf(p.d50, 1)} / ${nf(p.d50c, 1)}` : "—", "мкм"], ["d50c / m (Плитт)", `${nf(C.d50c, 1)} мкм / ${nf(C.m, 2)}`], ["m / I", p ? `${nf(p.m, 2)} / ${nf(p.Imp, 2)}` : `(${nf(C.m, 2)})`], ["Элсний урсгал", C.rope ? "олс (roping)!" : `шүршүүр, элс ${nf(100 * C.phU, 0)} % эзлэх`],
        ["Эргэлтийн ачаалал", C.CL != null ? nf(C.CL, 0) : "—", C.CL != null ? "%" : ""], ["Халианы P80", nf(sizeAt(cumP(C.o), 80), 0), "мкм"], ["Циклоны хэрэгцээ", cap ? `${cap.need} ш (${cycN()} байгаа)` : "—"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ seed, nMeas, pumpOn, samp, sized, part, prev }),
    load(s) { if (!s) return; seed = +s.seed || seed; nMeas = +s.nMeas || 0; pumpOn = !!s.pumpOn; samp = s.samp || null; sized = s.sized || null; part = s.part || null; prev = s.prev || null; st = "idle"; X.act("pump", { n: pumpOn ? "Насос зогсоох" : "Насос асаах", on: pumpOn }); const sc = Math.sqrt(+X.p.Dc / 100); cyc.scale.set(sc, sc, sc); refresh(); },
    dispose() { PG.dispose(); sprayG.dispose(); },
  };
  return I;
};

/* ======================= grav — гравитацын баяжуулалт ======================= */
MP.grav = (X) => {
  // эрдсүүд: ρ (г/см³), масс хувь, металлын агуулга (нэгжээр), өнгө; u — агуулгын нэгж; rev — хөнгөн нь үнэт (нүүрс)
  const OR = {
    au: { n: "Шороон ордын алт (0.8 г/м³, Заамарын төрлийн)", u: "г/т Au", mx: 1e6, M: [{ n: "Алт", r: 17.5, f: 0.45e-6, g: 1e6, c: "#f5c518", fine: true }, { n: "Хар элс (магнетит, ильменит)", r: 4.8, f: 0.015, g: 0, c: "#1f2937" }, { n: "Кварц, хайрга", r: 2.65, f: null, g: 0, c: "#d6d3d1" }] },
    sn: { n: "Цагаан тугалга (касситерит 0.5 % Sn)", u: "% Sn", mx: 78.6, M: [{ n: "Касситерит", r: 6.9, f: 0.0064, g: 78.6, c: "#3f2a1d" }, { n: "Турмалин, хүнд хаягдал", r: 3.1, f: 0.03, g: 0, c: "#57534e" }, { n: "Кварц", r: 2.65, f: null, g: 0, c: "#e7e5e4" }] },
    w: { n: "Вольфрам (вольфрамит 0.5 % WO₃)", u: "% WO₃", mx: 76.5, M: [{ n: "Вольфрамит", r: 7.3, f: 0.0065, g: 76.5, c: "#292524" }, { n: "Пирит", r: 5.0, f: 0.01, g: 0, c: "#ca8a04" }, { n: "Кварц", r: 2.65, f: null, g: 0, c: "#e7e5e4" }] },
    fe: { n: "Төмрийн хүдэр (гематит, Fe 35 %)", u: "% Fe", mx: 69.9, M: [{ n: "Гематит", r: 5.2, f: 0.45, g: 69.9, c: "#7f1d1d" }, { n: "Хольц (50/50)", r: 3.9, f: 0.1, g: 35, c: "#a16207", mid: true }, { n: "Кварц", r: 2.65, f: null, g: 0, c: "#e7e5e4" }] },
    coal: { n: "Нүүрс–занар (урвуу: хөнгөн нь үнэт)", u: "% үнс", mx: 8, rev: true, M: [{ n: "Занар", r: 2.4, f: 0.3, g: 85, c: "#6b7280" }, { n: "Завсрын", r: 1.75, f: 0.12, g: 40, c: "#44403c" }, { n: "Цэвэр нүүрс", r: 1.35, f: null, g: 8, c: "#0c0a09" }] },
    fl: { n: "Жонш–кварц (CC бага)", u: "% CaF₂", mx: 100, M: [{ n: "Жонш", r: 3.18, f: 0.3, g: 100, c: "#a78bfa" }, { n: "Барит", r: 4.4, f: 0.02, g: 0, c: "#94a3b8" }, { n: "Кварц", r: 2.65, f: null, g: 0, c: "#e7e5e4" }] },
  };
  const DEV = {
    table: { n: "Сэгсрэх ширээ (Wilfley)", kv: 1.2, ks: 1.4, sig: 0.05, sl: 0.5, G: 1 },
    jig: { n: "Отсадкийн машин", kv: 1.0, ks: 0.9, sig: 0.085, sl: 1.6, G: 1 },
    spiral: { n: "Шураган сепаратор (5 ороодос)", kv: 1.05, ks: 1.15, sig: 0.11, sl: 1.1, G: 1 },
    pan: { n: "Угаах тогоо", kv: 1.3, ks: 1.4, sig: 0.06, sl: 0.9, G: 1 },
    cent: { n: "Төвөөс зугтах баяжуулагч (Knelson, 60 G)", kv: 1.2, ks: 1.2, sig: 0.05, sl: 0.25, G: 60 },
  };
  const FS = { "2": [1414, 707, 354, 177, 89, 44, 20], "0.5": [354, 250, 177, 89, 44, 20], "0.1": [71, 45, 28, 15, 8] };
  const ore = () => OR[X.p.ore] || OR.au, dev = () => DEV[X.p.dev] || DEV.table;
  const vt = (d, rho, G = 1) => { const dm = d * 1e-6, dr = rho - 1, g = 9.81 * G, vS = g * dm * dm * dr * 1000 / (18 * 1e-3), vN = Math.sqrt(3 * g * dm * dr); return 1 / (1 / vS + 1 / vN); }; // м/с, усанд
  const CCof = (o) => { const ms = o.M.filter((m) => !m.mid), h = Math.max(...ms.map((m) => m.r)), l = Math.min(...ms.map((m) => m.r)); return o.rev ? (o.M[0].r - 1) / (o.M[2].r - 1) : (o.M[0].r - 1) / (o.M[2].r - 1) || (h - 1) / (l - 1); };
  const ccClass = (c) => c > 2.5 ? "амархан (75 мкм хүртэл)" : c > 1.75 ? "боломжтой (150 мкм хүртэл)" : c > 1.5 ? "хэцүү (1.7 мм хүртэл)" : c > 1.25 ? "маш хэцүү (6 мм хүртэл)" : "гравитацаар боломжгүй → флотаци";

  /* ---- 3D: Уилфлийн ширээ ---- */
  const TX = -2.0, TY = 1.55, DL = 4.0, DW = 2.0;
  X.add(X.rbox(4.6, 0.3, 2.4, 0.05, "#334155", { r: 0.5 }), TX, 0, 0);
  [[-1.9, -0.9], [-1.9, 0.9], [1.9, -0.9], [1.9, 0.9]].forEach(([dx, dz]) => X.add(X.box(0.18, TY - 0.3, 0.18, "#475569", { m: 0.4 }), TX + dx, 0.3, dz));
  const tilt = new T.Group(); X.add(tilt, TX, TY, 0);
  const deckG = new T.Group(); tilt.add(deckG);
  const [dcv, dcx] = canvas(1024, 512), dtex = ctex(dcv);
  const deck = new T.Mesh(new T.BoxGeometry(DL, 0.08, DW), [X.mat("#1e3a5f"), X.mat("#1e3a5f"), new T.MeshStandardMaterial({ map: dtex, roughness: 0.55 }), X.mat("#1e3a5f"), X.mat("#1e3a5f"), X.mat("#1e3a5f")]);
  deckG.add(deck); X.tag(deck, "Рифльтэй дэк — эрдсийн зурвасууд сэнс хэлбэрээр тархана");
  for (let i = 0; i < 12; i++) { const len = DL * (0.95 - i * 0.055), r = X.box(len, 0.035, 0.025, "#0f2742"); r.position.set(-DL / 2 + len / 2, 0.04, -DW / 2 + 0.12 + i * 0.13); deckG.add(r); }
  const head = X.add(X.rbox(0.7, 0.6, 0.7, 0.06, "#1d4ed8", { r: 0.45 }), TX + DL / 2 + 0.6, TY - 0.4, 0); X.tag(head, "Хөдөлгөх механизм (head motion) — тэгш бус цохилт");
  const feedBox = X.add(X.box(0.6, 0.35, 0.4, "#94a3b8", { m: 0.5 }), 0, 0, 0); deckG.add(feedBox); feedBox.position.set(DL / 2 - 0.5, 0.05, -DW / 2 + 0.2);
  X.tag(feedBox, "Тэжээлийн хайрцаг (зутан 15–40 % хатуу)");
  const laund = X.box(DL * 0.8, 0.1, 0.18, "#64748b", { m: 0.5 }); laund.position.set(-0.2, 0.15, -DW / 2 + 0.05); deckG.add(laund); X.tag(laund, "Угаах усны ховил (шүршүүр)");
  const water = X.box(DL * 0.78, 0.02, 0.4, own(X, "#7dd3fc", { op: 0.35 })); water.position.set(-0.2, 0.06, -DW / 2 + 0.35); deckG.add(water);
  // хүлээн авах ховилууд, хуваагч
  const lau = [["#f59e0b", "Баяжмал"], ["#a3a3a3", "Завсрын"], ["#64748b", "Хаягдал"]].map(([c, n]) => { const m = X.box(1, 0.3, 0.45, c, { m: 0.3, r: 0.5 }); X.add(m, 0, 0.32, 0); X.tag(m, n + "ын ховил"); return m; });
  const splitters = [0, 1].map(() => X.add(X.box(0.04, 0.42, 0.5, "#dc2626", { m: 0.4 }), 0, 0.3, 0));
  X.tag(splitters[0], "Хуваагч хавтан — бүтээгдэхүүний хилийг тохируулна");
  const NPp = 150, PG = new T.SphereGeometry(1, 6, 5), PM = own(X, "#ffffff", { r: 0.5 }), SW = swarm(X, PG, PM, NPp); deckG.add(SW.im);
  const PP = Array.from({ length: NPp }, (_, i) => ({ u: Math.random(), k: -1, i }));
  // хөрш төхөөрөмжүүд
  const jig = new T.Group(); X.add(jig, 2.2, 0, 1.6);
  jig.add(X.box(1.3, 1.3, 0.9, own(X, "#cbd5e1", { op: 0.3 })));
  const jl = [X.box(1.2, 0.25, 0.8, "#1f2937"), X.box(1.2, 0.2, 0.8, "#a16207"), X.box(1.2, 0.3, 0.8, "#d6d3d1")]; let jy = 0.35; jl.forEach((b) => { b.position.y = jy; jy += b.geometry.parameters.height; jig.add(b); });
  X.tag(jig, "Диафрагмын отсадкийн машин — пульсацаар давхаргажина");
  const sp = new T.Group(); X.add(sp, 3.9, 0, 1.0);
  sp.add(X.cyl(0.06, 0.06, 3.2, "#64748b", { m: 0.6 }));
  const hp = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * 5 * TAU; hp.push([Math.cos(a) * 0.5, 3.0 - i / 120 * 2.6, Math.sin(a) * 0.5]); }
  sp.add(X.tube(hp, 0.12, "#e2e8f0", { seg: 240 })); X.tag(sp, "Шураган сепаратор (5 ороодос): 75 мкм – 2 мм");
  const pan = X.add(X.lathe([[0, 0], [0.25, 0.02], [0.55, 0.16], [0.6, 0.2]], "#6b7280", { m: 0.6 }), 5.1, 0.02, 2.1); X.tag(pan, "Алт угаах тогоо");
  const kn = new T.Group(); X.add(kn, 5.6, 0, 0.6); kn.add(X.cyl(0.5, 0.55, 0.6, "#334155", { m: 0.5 }));
  const bowl = X.lathe([[0.12, 0], [0.42, 0.5], [0.45, 0.52]], "#94a3b8", { m: 0.7, side: 2 }); bowl.position.y = 0.6; kn.add(bowl); X.tag(kn, "Төвөөс зугтах баяжуулагч (Knelson/Falcon, 60–200 G)");
  const bd = board(X, 5.0, 3.0, { px: 1200, y: 1.0 }); X.add(bd.g, 2.9, 0, -2.8, -0.03); X.tag(bd.g, "Гарц – агуулга – авалт");
  const lblT = X.label("", [TX, TY + 1.4, 0], { cls: "big" }), lblD = X.label("", [3.8, 3.5, 1.0]);
  shadow(X.g);

  /* ---- загвар ---- */
  function classes() {
    const o = ore(), D = dev(), szs = FS[X.p.fs] || FS["0.5"], top = szs[0] * 1.414, cls = [];
    const wts = szs.map((d, i) => { const hi = i ? (szs[i - 1] + d) / 2 : top, lo = i < szs.length - 1 ? (d + szs[i + 1]) / 2 : 0; return (rrPass(hi, top * 0.7, 0.9) - rrPass(lo, top * 0.7, 0.9)) / 100; });
    const fsum = o.M.reduce((s, m) => s + (m.f || 0), 0), lightF = 1 - fsum;
    o.M.forEach((m, mi) => { const mf = m.f ?? lightF;
      szs.forEach((d, k) => { let w = wts[k]; if (m.fine) { const gw = szs.map((dd) => Math.exp(-0.5 * ((Math.log(dd) - Math.log(Math.min(top * 0.6, 260))) / 0.9) ** 2)); w = gw[k] / gw.reduce((a, b) => a + b, 0); }
        cls.push({ mi, d, rho: m.r, mass: mf * w, g: m.g, c: m.c }); }); });
    // тархалтын байрлал s ∈ [0, 1]: 0 — баяжмалын үзүүр, 1 — хөнгөн хаягдал
    const Wn = Math.pow(+X.p.ww / 8, 0.8), tn = Math.sin(+X.p.tilt * D2R) / Math.sin(3.5 * D2R), Lf = Math.pow((+X.p.st / 16) * (+X.p.fr / 280), 0.7), sol = +X.p.sol;
    const hf = Math.pow(1 - sol / 100 * 0.5, 4.65), vref = vt(200, 2.65) * hf, over = Math.max(0, +X.p.rate / 80 - 1);
    cls.forEach((c) => { const v = vt(c.d, c.rho, D.G) * hf * Math.pow(c.rho / 2.65, 0.08 * (sol - 25) / 10), r0 = 1.63 * Wn * tn * Math.pow(c.d / 200, D.ks) / (Math.pow(v / vref, D.kv) * Lf) + D.sl * Wn * Math.pow(40 / c.d, 1.5) * (c.d < 60 ? 1 : 0.15);
      c.mu = clamp((2 / Math.PI) * Math.atan(r0), 0.01, 0.99); c.sig = D.sig + 0.05 * over + 0.03 * Math.abs(Wn - 1) + 0.002 * Math.abs(sol - 25) + (X.p.dev === "table" ? 0 : 0.02); c.v = v; });
    return cls;
  }
  const frac = (c, a, b) => { const z = (x) => ncdf((x - c.mu) / c.sig), n = z(1) - z(0); return (z(b) - z(a)) / n; };
  function products(cls, s1, s2) {
    const o = ore(), P = [0, 1, 2].map(() => ({ m: 0, met: 0, val: 0 })), rg = [[0, s1], [s1, s2], [s2, 1]];
    let feedM = 0, feedMet = 0, fineLoss = 0, fineTot = 0;
    cls.forEach((c) => { feedM += c.mass; feedMet += c.mass * c.g; const isVal = o.rev ? c.mi === 2 : c.mi === 0;
      rg.forEach(([a, b], i) => { const f = frac(c, a, b); P[i].m += c.mass * f; P[i].met += c.mass * c.g * f; if (isVal) P[i].val += c.mass * f; });
      if (!o.rev && c.mi === 0 && c.d < 50) { fineTot += c.mass; fineLoss += c.mass * frac(c, s2, 1); } });
    const ci = o.rev ? 2 : 0; P.forEach((p) => { p.gam = 100 * p.m / feedM; p.beta = p.m > 0 ? p.met / p.m : 0; });
    const alpha = feedMet / feedM, cv = P[ci];
    let eps; if (o.rev) { const valT = cls.reduce((s, c) => s + (c.mi === 2 ? c.mass : 0), 0); eps = 100 * cv.val / valT; } else eps = 100 * cv.met / feedMet;
    const gEps = o.rev ? 100 - 100 * (P[ci].m - cv.val) / (feedM - cls.reduce((s, c) => s + (c.mi === 2 ? c.mass : 0), 0)) : 100 * (cv.m - cv.val) / Math.max(1e-12, feedM - cls.reduce((s, c) => s + (c.mi === 0 ? c.mass : 0), 0));
    return { P, alpha, ci, eps, gam: cv.gam, beta: cv.beta, ER: o.rev ? alpha / Math.max(0.01, cv.beta) : cv.beta / Math.max(1e-9, alpha), SE: o.rev ? eps - (100 - gEps) : eps - gEps, fineLoss: fineTot > 0 ? 100 * fineLoss / fineTot : 0 };
  }
  let gmax = 1; const gval = (b) => (ore().rev ? 100 - b : b), relG = (b) => 100 * gval(b) / gmax;
  function sweep(cls) { const o = ore(), out = []; for (let s = 0.02; s <= 0.98; s += 0.03) { const r = o.rev ? products(cls, 1 - s, 1 - s) : products(cls, s, s); out.push([r.gam, r.beta, r.eps]); } gmax = Math.max(1e-9, ...out.map((q) => gval(q[1]))); return out.map((q) => [q[0], relG(q[1]), q[2]]).sort((a, b) => a[0] - b[0]); }

  /* ---- төлөв ---- */
  let CL = classes(), PR = products(CL, +X.p.s1, +X.p.s2), seed = newSeed(), nMeas = 0, run = false, feeding = false, st = "idle", tq = 0, ph = 0, coll = null, ass = null, recs = [], tFeed = 0;
  const R = () => rng(seed + 7919 * (++nMeas));
  const edgePt = (s) => { const t = s * (DW + DL); return t <= DW ? [-DL / 2, -DW / 2 + t] : [-DL / 2 + (t - DW), DW / 2]; };
  function drawDeck() {
    const c = dcx, W = 1024, H = 512, sx = (x) => (x + DL / 2) / DL * W, sz = (z) => (z + DW / 2) / DW * H; c.fillStyle = "#2a5078"; c.fillRect(0, 0, W, H);
    const o = ore(), F0 = [DL / 2 - 0.5, -DW / 2 + 0.25];
    const byM = {}; CL.forEach((cl) => { (byM[cl.mi] ||= []).push(cl); });
    const mmax = Math.max(...CL.map((q) => q.mass));
    CL.slice().sort((a, b) => b.mu - a.mu).forEach((cl) => { const vis = Math.pow(cl.mass / mmax, 0.25) * (o.M[cl.mi].f && o.M[cl.mi].f < 0.01 ? 2.5 : 1);
      const E = edgePt(cl.mu), cx = lerp(F0[0], E[0], 0.55), cz = lerp(F0[1], E[1], 0.15);
      c.strokeStyle = cl.c; c.globalAlpha = clamp(0.12 + 0.5 * vis, 0.08, 0.85); c.lineWidth = clamp(cl.sig * 1400 * Math.min(1, vis + 0.2), 6, 90); c.lineCap = "round";
      c.beginPath(); c.moveTo(sx(F0[0]), sz(F0[1])); c.quadraticCurveTo(sx(cx), sz(cz), sx(E[0]), sz(E[1])); c.stroke(); });
    c.globalAlpha = 1; c.strokeStyle = "rgba(10,30,50,.6)"; c.lineWidth = 3; for (let i = 0; i < 12; i++) { const z = sz(-DW / 2 + 0.12 + i * 0.13), len = DL * (0.95 - i * 0.055); c.beginPath(); c.moveTo(0, z); c.lineTo(sx(-DL / 2 + len), z); c.stroke(); }
    dtex.needsUpdate = true;
  }
  function placeLaunders() {
    const s1 = +X.p.s1, s2 = +X.p.s2, rgs = [[0, s1], [s1, s2], [s2, 1]];
    rgs.forEach(([a, b], i) => { const A = edgePt(a), B = edgePt(b), m = lau[i], len = Math.max(0.1, (b - a) * (DL + DW));
      const mid = edgePt((a + b) / 2), onEnd = mid[0] <= -DL / 2 + 1e-6; m.scale.set(onEnd ? 0.45 : len, 1, onEnd ? len / 0.45 : 1); void A; void B;
      m.position.set(TX + mid[0] + (onEnd ? -0.35 : 0), 0.3, mid[1] + (onEnd ? 0 : 0.35)); });
    [s1, s2].forEach((s, i) => { const E = edgePt(s); splitters[i].position.set(TX + E[0] + (E[0] <= -DL / 2 + 1e-6 ? -0.35 : 0), 0.3, E[1] + (E[0] <= -DL / 2 + 1e-6 ? 0 : 0.35)); splitters[i].rotation.y = E[0] <= -DL / 2 + 1e-6 ? Math.PI / 2 : 0; });
  }
  function assignP() { const tot = CL.reduce((s, c) => s + Math.pow(c.mass, 0.35), 0); PP.forEach((p, i) => { let r = ((i * 0.618034) % 1) * tot, k = 0; for (; k < CL.length - 1; k++) { r -= Math.pow(CL[k].mass, 0.35); if (r <= 0) break; } p.k = k; p.off = (((i * 0.3819) % 1) - 0.5) * 2; SW.color(i, CL[k].c); }); }
  function refresh() { CL = classes(); PR = products(CL, +X.p.s1, +X.p.s2); tilt.rotation.x = +X.p.tilt * D2R; drawDeck(); placeLaunders(); assignP(); drawBoard(); plot(); [jig, sp, pan, kn].forEach((g, i) => g.scale.setScalar(["jig", "spiral", "pan", "cent"][i] === X.p.dev ? 1.12 : 1)); }
  function setChart() {
    if (X.p.chv === "band") X.chartCfg({ x: "Дэкний ирмэг дээрх байрлал, % (0 — баяжмалын үзүүр)", y: "Масс, % · агуулга (хамгийн их β-ийн %)", type: "both", xr: [0, 100], yr: null, series: [{ n: "Масс, %", c: "#2563eb" }, { n: "Агуулга, %", c: "#e11d48" }], lines: [] });
    else X.chartCfg({ x: "Баяжмалын гарц γ, %", y: "Агуулга (хамгийн их β-ийн %) ба авалт ε, %", type: "both", xr: [0, 100], yr: [0, 100], series: [{ n: "β (загвар)", c: "#e11d48" }, { n: "ε (загвар)", c: "#2563eb" }, { n: "β хэмжсэн", c: "#f59e0b" }, { n: "ε хэмжсэн", c: "#16a34a" }], lines: [] });
    plot();
  }
  function plot() {
    if (X.p.chv === "band") { const nb = 20, M = new Array(nb).fill(0), G = new Array(nb).fill(0); CL.forEach((c) => { for (let b = 0; b < nb; b++) { const f = frac(c, b / nb, (b + 1) / nb); M[b] += c.mass * f; G[b] += c.mass * c.g * f; } }); const tot = M.reduce((a, b) => a + b, 0);
      X.plotSet(0, M.map((m, b) => [(b + 0.5) * 5, +(100 * m / tot).toFixed(3)])); X.plotSet(1, M.map((m, b) => [(b + 0.5) * 5, +(m > 0 ? relG(G[b] / m) : 0).toFixed(2)])); return; }
    const sw = sweep(CL); X.plotSet(0, sw.map((q) => [+q[0].toFixed(3), +q[1].toFixed(2)])); X.plotSet(1, sw.map((q) => [+q[0].toFixed(3), +q[2].toFixed(2)]));
    X.plotSet(2, recs.map((r) => [+r.gam.toFixed(3), +relG(r.beta).toFixed(2)])); X.plotSet(3, recs.map((r) => [+r.gam.toFixed(3), +r.eps.toFixed(2)]));
  }
  const fmtG = (b) => { const o = ore(); return X.p.ore === "au" ? nf(b, b >= 100 ? 0 : 2) : nf(b, 2); };
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      const o = ore(), cc = CCof(o);
      txt(c, `${dev().n}: гарц – агуулга – авалт`, 24, 32, { f: F(28, 800) });
      const sw = sweep(CL); gplot(c, 6, 60, 640, H - 66, [{ pts: sw.map((q) => [q[0], q[1]]), c: "#e11d48", w: 4 }, { pts: sw.map((q) => [q[0], q[2]]), c: "#2563eb", w: 4 }, { pts: recs.map((r) => [r.gam, relG(r.beta)]), c: "#f59e0b", w: 2, dots: 8, line: false }, { pts: recs.map((r) => [r.gam, r.eps]), c: "#16a34a", w: 2, dots: 8, line: false }], { xr: [0, 100], yr: [0, 100], xl: "Гарц γ, %", yl: "β (β_max-ийн %), ε %", fs: 20 });
      const x0 = 660; rr(c, x0, 64, W - x0 - 12, H - 76, 14); c.fillStyle = "#f1f5f9"; c.fill();
      const a = ass || null, rows = [["CC", nf(cc, 2)], ["Ангилал", ccClass(cc).split(" (")[0]], ["Тэжээл α", fmtG(a ? a.alpha : PR.alpha) + " " + o.u], ["Гарц γ", nf(a ? a.gam : PR.gam, 2) + " %"], ["Агуулга β", fmtG(a ? a.beta : PR.beta) + " " + o.u], ["Авалт ε", nf(a ? a.eps : PR.eps, 1) + " %"], ["Баяж. зэрэг", nf(a ? a.ER : PR.ER, 1)], ["SE", nf(PR.SE, 1) + " %"]];
      rows.forEach(([p, q], i) => { txt(c, p, x0 + 16, 100 + i * 60, { f: F(23, 700), c: "#475569" }); txt(c, q, W - 22, 100 + i * 60, { f: F(23, 800), a: "right" }); });
    });
  }
  function collect() {
    if (!run || !feeding) return X.note("Ширээг ажиллуулж, тэжээж байж бүтээгдэхүүн авна", true);
    if (tFeed < 2) return X.note("Зурвасууд тогтворжоогүй байна — түр хүлээнэ", true);
    const r = R(), tmin = 10, Mg = +X.p.rate * 1000 * tmin / 60; coll = { tmin, m: PR.P.map((p) => Math.max(0.01, Mg * p.gam / 100 * (1 + 0.01 * r.g()))) }; ass = null; st = "coll"; tq = 0; X.step(2);
  }
  function assay() {
    if (!coll) return X.note("Эхлээд бүтээгдэхүүн цуглуулна", true);
    const o = ore(), r = R(), sd = X.p.ore === "au" ? 0.1 : 0.02; const b = PR.P.map((p) => Math.max(0, p.beta * (1 + sd * r.g())));
    const Mt = coll.m.reduce((a, q) => a + q, 0), alpha = coll.m.reduce((s, m, i) => s + m * b[i], 0) / Mt, alphaA = PR.alpha * (1 + sd * r.g()), ci = PR.ci;
    const gam = 100 * coll.m[ci] / Mt, eps = o.rev ? 100 * coll.m[ci] * (100 - b[ci]) / coll.m.reduce((s, m, i) => s + m * (100 - b[i]), 0) : 100 * coll.m[ci] * b[ci] / (Mt * alpha);
    ass = { b, alpha, alphaA, gam, beta: b[ci], eps, ER: o.rev ? alpha / Math.max(0.01, b[ci]) : b[ci] / Math.max(1e-9, alpha) };
    const names = ["Баяжмал", "Завсрын", "Хаягдал"]; if (o.rev) { names[0] = "Живэгч (занар)"; names[2] = "Цэвэр нүүрс"; }
    coll.m.forEach((m, i) => { const g = 100 * m / Mt, e = o.rev ? 100 * m * (100 - b[i]) / coll.m.reduce((s, q, j) => s + q * (100 - b[j]), 0) : 100 * m * b[i] / (Mt * alpha); X.row([names[i], +m.toFixed(1), +g.toFixed(2), `${fmtG(b[i])} ${o.u}`, +e.toFixed(1), o.rev ? +(alpha / Math.max(0.01, b[i])).toFixed(2) : +(b[i] / Math.max(1e-9, alpha)).toFixed(1)]); });
    X.row(["Тэжээл (тооц./шинж.)", +Mt.toFixed(1), 100, `${fmtG(alpha)} / ${fmtG(alphaA)} ${o.u}`, 100, 1]);
    X.step(3); X.step(4); drawBoard();
    const cc = CCof(o);
    X.result(`CC = ${nf(cc, 2)} — ${ccClass(cc)}. ${dev().n}: баяжмалын гарц <b>γ = ${nf(gam, 2)} %</b>, агуулга <b>β = ${fmtG(ass.beta)} ${o.u}</b>, авалт <b>ε = ${nf(eps, 1)} %</b>, баяжуулалтын зэрэг ${nf(ass.ER, 1)}, ялгалтын үр ашиг SE ≈ ${nf(PR.SE, 1)} %. ` +
      `Тооцоолсон тэжээл ${fmtG(alpha)} ба шинжилсэн ${fmtG(alphaA)} ${o.u} (зөрүү ${nf(100 * (alpha / alphaA - 1), 1)} %)${X.p.ore === "au" ? " — алтны «самрын нөлөө»-ний улмаас шинжилгээ их хэлбэлзэнэ" : ""}. ` +
      (X.p.ore === "au" ? `Нарийн алт (−50 мкм) хаягдал руу ${nf(PR.fineLoss, 0)} % алдагдав${PR.fineLoss > 30 && X.p.dev !== "cent" ? " — төвөөс зугтах баяжуулагчаар (Knelson) нөхөн авна" : ""}. ` : "") +
      "Гравитацын ялгалтыг нягтын зөрүү ба ширхгийн хэмжээ хамтдаа тодорхойлдог: бүдүүн хөнгөн ширхэг, нарийн хүнд ширхэг адил тунана — илүү ус биш, тэжээлийг нарийн ангилах нь ялгалтыг хурц болгоно.");
    X.sync();
  }

  const I = {
    title: "Гравитацын баяжуулалт: баяжигдах шалгуур, сэгсрэх ширээ / шураган сепаратор / отсадкийн машин, гарц–агуулга–авалт",
    goal: "Эрдсийн нягтын зөрүүгээр <b>гравитацын баяжигдах шалгуур</b>-ыг тооцоолж аргыг сонгох; сэгсрэх ширээний налуу, угаах ус, цохилтын урт/давтамж, тэжээлийн хэмжээг тохируулж баяжмал, завсрын бүтээгдэхүүн, хаягдлын зурвасыг ялган <b>гарц, агуулга, авалт, баяжуулалтын зэрэг</b>-ийг тодорхойлох; отсадкийн машин, шураган сепаратортой харьцуулж ширхгийн хэмжээний хязгаарыг (нарийн алт алдагдах) үнэлэх.",
    kit: ["Лабораторийн сэгсрэх ширээ (Wilfley, рифльтэй дэк)", "Тэжээгч, угаах усны шүршүүр, бүтээгдэхүүн хуваагч хавтан", "Диафрагмын отсадкийн машин", "Шураган сепаратор (5 ороодос)", "Алтны угаах тогоо", "Хүнд шингэн/жин (нягт хэмжих)", "Хатаагч, жин, шинжилгээ (XRF / галын шинжилгээ)"],
    theory: "<p><b>Баяжигдах шалгуур</b> CC = (ρ<sub>h</sub> − ρ<sub>f</sub>)/(ρ<sub>l</sub> − ρ<sub>f</sub>): &gt; 2.5 — 75 мкм хүртэл амархан; 1.75–2.5 — 150 мкм хүртэл; 1.5–1.75 — 1.7 мм хүртэл; 1.25–1.5 — 6 мм хүртэл; &lt; 1.25 боломжгүй. Жишээ (ус): алт/кварц (19.3 − 1)/(2.65 − 1) = 11.1; касситерит 3.6; вольфрамит 3.8; гематит 2.5; жонш (3.18) 1.32 → флотаци; нүүрс/занар (отсадк, урвуу) (2.4 − 1)/(1.35 − 1) = 4.</p>" +
      "<p><b>Тунах хурд:</b> Стокс v = d²·g·(ρ<sub>s</sub> − ρ<sub>f</sub>)/(18μ) (&lt; 60 мкм); Ньютон v = √(3·g·d·(ρ<sub>s</sub> − ρ<sub>f</sub>)/ρ<sub>f</sub>); чөлөөт тунах харьцаа d<sub>l</sub>/d<sub>h</sub> = ((ρ<sub>h</sub> − ρ<sub>f</sub>)/(ρ<sub>l</sub> − ρ<sub>f</sub>))<sup>n</sup> (n 0.5 Стокс … 1 Ньютон); саадтай тунах (ρ<sub>f</sub> → зутангийн нягт) үүнийг өсгөнө.</p>" +
      "<p><b>Отсадк:</b> ялгаатай хурдатгал, саадтай тунах, нягтрах үеийн шүүрэлтээр давхаргажина (цохилт/давтамж, доод ус). <b>Ширээ:</b> урсах хальс + тэгш бус цохилт → зурвасын сэнс (нарийн хүнд — алс үзүүрт … бүдүүн хөнгөн — доош угаагдана); налуу 2–6°, цохилт 10–25 мм, 250–320 /мин. <b>Шураг:</b> 15–45 % хатуу, 75 мкм – 2 мм.</p>" +
      "<p><b>Баланс:</b> гарц γ = (α − θ)/(β − θ)·100; авалт ε = γ·β/α; баяжуулалтын зэрэг β/α; ялгалтын үр ашиг SE = ε<sub>үнэт</sub> − ε<sub>хаягдал</sub>. 30–50 мкм-ээс нарийн алт ширээнд алдагдана → төвөөс зугтах баяжуулагч (Knelson/Falcon, 60–200 G).</p>",
    safety: "Сэгсрэх ширээний хөдлөх механизм; нойтон шал, цахилгааны аюулгүй байдал; хүнд шингэн (бромоформ, тетрабромэтан) хортой — зөвхөн сорох шүүгээнд; мөнгөн ус хэрэглэхийг хориглоно.",
    steps: ["Эрдсүүдийн нягтаар CC-г тооцоолж арга, ширхгийн хэмжээг сонгоно", "Ширээний налуу, цохилт, угаах усыг тохируулж зутанг жигд тэжээнэ", "Зурвасууд тогтворжсоны дараа хуваагчаар баяжмал, завсрын, хаягдлыг авна", "Бүтээгдэхүүнийг хатааж жигнэн агуулгыг тодорхойлно", "Гарц, авалт, баяжуулалтын зэргийг тооцоолно", "Параметр/төхөөрөмжийг өөрчилж агуулга–авалтын муруй байгуулна"],
    params: [
      { k: "ore", n: "Хүдэр", opts: Object.entries(OR).map(([k, v]) => [k, v.n]), v: "sn" },
      { k: "dev", n: "Төхөөрөмж", opts: Object.entries(DEV).map(([k, v]) => [k, v.n]), v: "table" },
      { k: "fs", n: "Тэжээлийн ширхэг", opts: [["2", "−2 мм"], ["0.5", "−0.5 мм"], ["0.1", "−0.1 мм"]], v: "0.5" },
      { k: "tilt", n: "Дэкний налуу", u: "°", min: 1, max: 8, step: 0.5, v: 3.5 },
      { k: "ww", n: "Угаах ус", u: "л/мин", min: 2, max: 20, step: 0.5, v: 8 },
      { k: "st", n: "Цохилтын урт", u: "мм", min: 8, max: 28, step: 1, v: 16 },
      { k: "fr", n: "Давтамж", u: "1/мин", min: 200, max: 350, step: 5, v: 280 },
      { k: "rate", n: "Тэжээл", u: "кг/ц", min: 20, max: 200, step: 5, v: 80 },
      { k: "s1", n: "Хуваагч 1 (баяжмал | завсрын)", u: "", min: 0.05, max: 0.9, step: 0.01, v: 0.3 },
      { k: "s2", n: "Хуваагч 2 (завсрын | хаягдал)", u: "", min: 0.1, max: 0.95, step: 0.01, v: 0.5 },
      { k: "sol", n: "Тэжээлийн хатуу", u: "%", min: 15, max: 40, step: 1, v: 25 },
      CHV(X, [["gr", "Гарц – агуулга – авалт"], ["band", "Ирмэг дээрх зурвасын тархалт"]], "gr"),
    ],
    actions: [{ k: "run", n: "Ширээ асаах", pri: true, icon: "play" }, { k: "feed", n: "Тэжээх", icon: "drop" }, { k: "split", n: "Хуваагч тааруулах", icon: "tag" }, { k: "coll", n: "Бүтээгдэхүүн авах (10 мин)", icon: "timer" }, { k: "assay", n: "Шинжлэх", icon: "flask" }, { k: "rec", n: "Бичих", icon: "plus" }, { k: "dev", n: "Төхөөрөмж солих", icon: "shuffle" }],
    chart: { x: "Баяжмалын гарц γ, %", y: "β, ε %", type: "both", series: [{ n: "β" }] },
    cols: ["Бүтээгдэхүүн", "Масс, г", "Гарц γ, %", "Агуулга β", "Металлын хуваарилалт ε, %", "Баяжуулалтын зэрэг"],
    view: { pos: [-0.4, 5.6, 10.4], target: [-0.6, 1.5, 0] },
    reset() { seed = newSeed(); nMeas = 0; run = false; feeding = false; st = "idle"; coll = null; ass = null; recs = []; tFeed = 0; X.act("run", { n: "Ширээ асаах", on: false }); X.act("feed", { on: false }); setChart(); refresh(); X.result(null); X.step(0); },
    onParam(k) {
      if (k === "chv") return setChart();
      if (k === "s1" && +X.p.s1 > +X.p.s2 - 0.02) X.setParam("s2", Math.min(0.95, +X.p.s1 + 0.05));
      if (k === "s2" && +X.p.s2 < +X.p.s1 + 0.02) X.setParam("s1", Math.max(0.05, +X.p.s2 - 0.05));
      coll = null; ass = null; if (k !== "s1" && k !== "s2") tFeed = 0; refresh();
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Ширээ зогсоох" : "Ширээ асаах", on: run }); if (!run) { feeding = false; X.act("feed", { on: false }); } return; }
      if (k === "feed") { if (!run) return X.note("Эхлээд ширээг асаана", true); feeding = !feeding; X.act("feed", { on: feeding }); if (feeding) X.step(1); return; }
      if (st !== "idle") return X.note("Ажил дуусахыг хүлээнэ үү", true);
      if (k === "split") { const o = ore(), val = CL.filter((c) => (o.rev ? c.mi === 2 : c.mi === 0)), gang = CL.filter((c) => (o.rev ? c.mi === 0 : c.mi === 2)), mv = val.reduce((s, c) => s + c.mass * c.mu, 0) / val.reduce((s, c) => s + c.mass, 0), mg = gang.reduce((s, c) => s + c.mass * c.mu, 0) / gang.reduce((s, c) => s + c.mass, 0);
        const lo = Math.min(mv, mg), hi = Math.max(mv, mg); X.setParam("s1", +clamp(lerp(lo, hi, 0.35), 0.05, 0.85).toFixed(2)); X.setParam("s2", +clamp(lerp(lo, hi, 0.7), +X.p.s1 + 0.03, 0.95).toFixed(2)); I.onParam("s2"); X.note("Хуваагчийг зурвасуудын завсарт тавилаа"); }
      else if (k === "coll") collect();
      else if (k === "assay") assay();
      else if (k === "rec") { if (!ass) return X.note("Эхлээд шинжилгээ хийнэ", true); recs.push({ gam: ass.gam, beta: ass.beta, eps: ass.eps }); if (recs.length > 30) recs.shift(); X.step(5); plot(); drawBoard(); X.note("Агуулга–авалтын цэг нэмэгдлээ — хуваагч/параметрийг өөрчилж давтана"); }
      else if (k === "dev") { const ks = Object.keys(DEV), i = (ks.indexOf(X.p.dev) + 1) % ks.length; X.setParam("dev", ks[i]); I.onParam("dev"); X.note(DEV[ks[i]].n); }
    },
    tick(dt) {
      const f = +X.p.fr / 60, A = +X.p.st / 1000 * 10 / 2;
      if (run) { ph += dt * f * TAU * 0.25; const u = (ph / TAU) % 1, x = u < 0.7 ? -A + 2 * A * ease(u / 0.7) : A - 2 * A * ease((u - 0.7) / 0.3); deckG.position.x = x; }
      if (feeding) tFeed += dt;
      for (let i = 0; i < NPp; i++) { const p = PP[i], cl = CL[p.k]; if (!feeding || !cl) { SW.hide(i); continue; }
        p.u += dt * 0.18 * (0.6 + 0.8 * ((i * 0.37) % 1)); if (p.u > 1) p.u = 0;
        const E = edgePt(clamp(cl.mu + p.off * cl.sig, 0, 1)), F0 = [DL / 2 - 0.5, -DW / 2 + 0.25], cx = lerp(F0[0], E[0], 0.55), cz = lerp(F0[1], E[1], 0.15), t = p.u;
        const x = (1 - t) * (1 - t) * F0[0] + 2 * (1 - t) * t * cx + t * t * E[0], z = (1 - t) * (1 - t) * F0[1] + 2 * (1 - t) * t * cz + t * t * E[1];
        SW.set(i, x, 0.07, z, clamp(cl.d / 9000, 0.018, 0.06) * (ore().M[cl.mi].f && ore().M[cl.mi].f < 0.01 ? 1.6 : 1)); }
      SW.done();
      if (X.p.dev === "jig") { const y = 0.04 * Math.sin(ph * 2); jl.forEach((b, i) => (b.position.y = 0.35 + [0, 0.25, 0.45][i] + y * (i + 1) * 0.5)); }
      if (X.p.dev === "cent" && run) bowl.rotation.y += dt * 20;
      if (st === "coll") { tq += dt; if (tq > 1.6) { st = "idle"; X.note(`10 мин: баяжмал ${nf(coll.m[0], 0)} г, завсрын ${nf(coll.m[1], 0)} г, хаягдал ${nf(coll.m[2], 0)} г (нойтон → хатаана)`); } }
      setL(lblT, `${dev().n}${run ? (feeding ? " · тэжээж байна" : " · ажиллаж байна") : ""} · CC ${nf(CCof(ore()), 2)}`);
      setL(lblD, X.p.dev !== "table" ? `Идэвхтэй: ${dev().n}` : "");
    },
    read() {
      const o = ore(), cc = CCof(o), d = (FS[X.p.fs] || FS["0.5"])[1], hv = o.rev ? o.M[2] : o.M[0], lt = o.rev ? o.M[0] : o.M[2], a = ass;
      return [["CC / боломж", `${nf(cc, 2)} — ${ccClass(cc)}`], [`v_t хүнд (${hv.n}, ${d} мкм)`, nf(vt(d, hv.r) * 1000, 1), "мм/с"], [`v_t хөнгөн (${lt.n})`, nf(vt(d, lt.r) * 1000, 1), "мм/с"],
        ["Гарц γ (баяжмал)", nf(a ? a.gam : PR.gam, 2), "%"], ["Агуулга β / тэжээл α", `${fmtG(a ? a.beta : PR.beta)} / ${fmtG(a ? a.alpha : PR.alpha)}`, o.u], ["Авалт ε", nf(a ? a.eps : PR.eps, 1), "%"], ["Баяжуулалтын зэрэг", nf(a ? a.ER : PR.ER, 1)], ["Ялгалтын үр ашиг SE", nf(PR.SE, 1), "%"],
        ["Тэжээл: тооц. / шинж.", a ? `${fmtG(a.alpha)} / ${fmtG(a.alphaA)}` : "—", a ? o.u : ""], ["Нарийн алтны алдагдал", X.p.ore === "au" ? nf(PR.fineLoss, 0) : "—", X.p.ore === "au" ? "%" : ""]];
    },
    busy: () => st !== "idle" || feeding,
    snap: () => ({ seed, nMeas, run, feeding, coll, ass, recs }),
    load(s) { if (!s) return; seed = +s.seed || seed; nMeas = +s.nMeas || 0; run = !!s.run; feeding = !!s.feeding; coll = s.coll || null; ass = s.ass || null; recs = Array.isArray(s.recs) ? s.recs : []; st = "idle"; tFeed = feeding ? 5 : 0; X.act("run", { n: run ? "Ширээ зогсоох" : "Ширээ асаах", on: run }); X.act("feed", { on: feeding }); refresh(); },
    dispose() { PG.dispose(); },
  };
  return I;
};

/* ======================= dms — нүүрсний баяжигдах чанар, хүнд орчин ======================= */
MP.dms = (X) => {
  const RD = [1.30, 1.35, 1.40, 1.45, 1.50, 1.60, 1.70, 1.80, 2.00], LO = [1.25].concat(RD), HI = RD.concat([2.60]), NF = 10;
  const MID = LO.map((l, i) => i < NF - 1 ? (l + HI[i]) / 2 : 2.3);
  const CO = {
    tt: { n: "Таван толгойн коксжих нүүрс (амархан–дунд)", m: [8, 30, 18, 9, 5, 6, 4, 3, 4, 13], a: [3, 70, 40] },
    hi: { n: "Өндөр үнслэгтэй давхарга (хэцүү)", m: [2, 10, 14, 12, 10, 11, 8, 6, 7, 20], a: [4, 72, 42] },
    br: { n: "Эрчим хүчний хүрэн нүүрс", m: [28, 26, 12, 7, 5, 5, 3, 3, 3, 8], a: [7, 60, 30] },
    ox: { n: "Исэлдсэн нүүрс", m: [3, 12, 15, 13, 11, 12, 8, 6, 6, 14], a: [5, 68, 40] },
  };
  const SEP = { dmc: { n: "Хүнд орчны циклон (E_p 0.03)", Ep: 0.03, off: 0.05, med: true }, bath: { n: "Хүнд орчны ванн (E_p 0.025)", Ep: 0.025, off: 0.01, med: true }, jig: { n: "Отсадкийн машин (E_p 0.10)", Ep: 0.10, off: 0, med: false }, spiral: { n: "Шураган сепаратор (E_p 0.16)", Ep: 0.16, off: 0, med: false } };
  const coal = () => CO[X.p.coal] || CO.tt, sep = () => SEP[X.p.sep] || SEP.dmc;
  const ashOf = (a, r) => clamp(a[0] + a[1] * (r - 1.25) + a[2] * (r - 1.25) ** 2, 1, 90);
  function truth() { const c = coal(), m = c.m.slice(), fine = X.p.size === "fine"; if (fine) { for (let k = 2; k <= 7; k++) { const t = 0.3 * m[k]; m[k] -= t; m[1] += t / 2; m[9] += t / 2; } } const s = m.reduce((p, q) => p + q, 0); return { m: m.map((v) => 100 * v / s), A: MID.map((r) => ashOf(c.a, r) + (fine ? 0.5 : 0)) }; }

  /* ---- 3D ---- */
  const tanks = [], TZ = -1.0;
  RD.forEach((rd, i) => { const g = new T.Group(); X.add(g, -6.0 + i * 0.62, 0, TZ); const gl = X.box(0.52, 0.75, 0.62, own(X, "#e2e8f0", { op: 0.25, r: 0.05 })); gl.renderOrder = 2; g.add(gl);
    const lq = X.box(0.48, 0.6, 0.58, own(X, mix("#fef9c3", "#a16207", (rd - 1.3) / 0.8), { op: 0.45, r: 0.1 })); lq.position.y = 0.02; lq.renderOrder = 1; g.add(lq);
    const t = X.text(rd.toFixed(2), { w: 0.42, size: 60, color: "#0f172a", bg: "#ffffff" }); t.position.set(0, 0.95, 0.32); g.add(t); tanks.push(g); });
  X.tag(tanks[0], "Хүнд шингэний савнууд 1.30–2.00 г/см³ (ZnCl₂ уусмал / органик шингэн), ареометрээр шалгана");
  const bask = new T.Group(); X.add(bask, -6.7, 1.4, TZ);
  const bw = X.box(0.42, 0.3, 0.5, own(X, "#94a3b8", { op: 0.55, m: 0.6, side: 1 })); bask.add(bw);
  const bh = X.cyl(0.015, 0.015, 0.6, "#475569", { m: 0.7 }); bh.position.y = 0.3; bask.add(bh); X.tag(bw, "Торон сагс — дээжийг дүрж хөвөгчийг шүүж авна");
  const NPc = 36, CG = new T.DodecahedronGeometry(1, 0), CM = own(X, "#111111", { r: 0.35, m: 0.2, flat: true }), CS = swarm(X, CG, CM, NPc); X.g.add(CS.im);
  const CP = Array.from({ length: NPc }, (_, i) => ({ rho: 1.25, x: 0, y: 0, z: 0, tx: 0, ty: 0, s: 0.05 + 0.03 * ((i * 0.37) % 1), ph: i * 1.3 }));
  const trays = []; for (let i = 0; i < NF; i++) { const g = new T.Group(); X.add(g, -5.9 + i * 0.44, 0, 1.6); g.add(X.box(0.38, 0.05, 0.5, "#cbd5e1", { m: 0.6 })); const p = X.cyl(0.13, 0.15, 0.08, mix("#0c0a09", "#9ca3af", i / 9), { r: 0.8, seg: 7, flat: true }); p.position.y = 0.05; g.add(p); g.visible = false; trays.push(g); }
  X.tag(trays[0], "Хатаах тавиурууд — фракц бүрийн хөвөгч");
  const muf = meter(X, 1.4, 1.2, 1.2, "815 °C", { bg: "#1c0a00", fg: "#fb923c" }); X.add(muf.g, -0.4, 0, 1.25, 0.2);
  const doorG = X.box(0.6, 0.35, 0.02, own(X, "#3f1d1d", { e: "#ff5a1f", ei: 0.0 })); doorG.position.set(0, 0.25, 0.61); muf.g.add(doorG); X.tag(muf.g, "Муфель зуух 815 °C — үнслэг (тигельтэй)");
  const bal = meter(X, 1.1, 0.42, 1.0, ""); X.add(bal.g, 1.0, 0, 1.75); X.tag(bal.g, "Жин 0.01 г");
  // хүнд орчны циклоны стенд
  const dm = new T.Group(); X.add(dm, 5.5, 0, -0.8);
  dm.add(X.box(1.6, 0.1, 1.2, "#334155"));
  const dmc = X.lathe([[0.06, 0], [0.32, 1.1], [0.34, 1.5], [0.36, 1.52]], own(X, "#1f2937", { m: 0.4, r: 0.4, side: 1 })); dmc.position.set(0, 1.0, 0); dmc.rotation.z = 0.25; dm.add(dmc);
  const mt = X.box(0.9, 0.6, 0.8, "#111827", { m: 0.3 }); mt.position.set(-0.3, 0.1, 0.1); dm.add(mt);
  const drm = X.cyl(0.25, 0.25, 0.8, "#b91c1c", { m: 0.5 }); drm.rotation.x = Math.PI / 2; drm.position.set(0.55, 0.45, 0.4); dm.add(drm);
  const scr = X.box(0.9, 0.05, 0.6, "#94a3b8", { m: 0.6 }); scr.position.set(0.3, 0.9, -0.1); scr.rotation.z = -0.15; dm.add(scr);
  X.tag(dmc, "Хүнд орчны циклон (магнетитын суспенз)"); X.tag(drm, "Соронзон бөмбөр — магнетитыг эргүүлэн авна"); X.tag(scr, "Шүүрүүлэх-угаах шигшүүр");
  const piles = [["#0a0a0a", "Цэвэр нүүрс (баяжмал)", { r: 0.15, m: 0.3 }], ["#3f3f46", "Завсрын бүтээгдэхүүн", { r: 0.7 }], ["#9ca3af", "Хаягдал (занар)", { r: 0.9 }]].map(([c, n, o], i) => { const m = new T.Mesh(new T.ConeGeometry(0.55, 0.6, 12, 1), X.mat(c, Object.assign({ flat: true }, o))); m.position.set(4.3 + i * 1.05, 0.3, 1.7); X.g.add(m); X.tag(m, n); m.scale.setScalar(0.01); return m; });
  const bd = board(X, 4.6, 2.9, { px: 1200, y: 1.0 }); X.add(bd.g, 2.4, 0, -2.85, -0.03); X.tag(bd.g, "Баяжигдах чанарын муруйнууд (Хенри–Рейнхардт)");
  const lblB = X.label("", [-3.5, 2.2, TZ], { cls: "big" }), lblD = X.label("", [5.5, 2.9, -0.8]);
  shadow(X.g);

  /* ---- тооцоо ---- */
  let TR = truth(), seed = newSeed(), nMeas = 0, st = "idle", tq = 0, step = 0, frac = [], dmr = null, cmp = null, M0 = 20000, from = null;
  const R = () => rng(seed + 7919 * (++nMeas));
  function curves(F) { // F: [{m %, A}] хөнгөнөөс
    let Y = 0, MA = 0; const cf = [], el = [], dens = [[1.25, 0]], cs = [];
    const tot = F.reduce((s, f) => s + f.m, 0) || 1, totA = F.reduce((s, f) => s + f.m * f.A, 0);
    F.forEach((f, k) => { el.push([f.A, Y + f.m / 2]); const sinkM = tot - Y, sinkA = sinkM > 0 ? (totA - MA) / sinkM : 0; cs.push([sinkA, Y]); Y += f.m; MA += f.m * f.A; cf.push([MA / Y, Y]); dens.push([HI[k], Y]); });
    return { cf, el, dens, cs, raw: { tot, A: totA / tot } };
  }
  const yAtRho = (dens, r) => interp(dens.map((p) => p[0]), dens.map((p) => p[1]), r);
  const rhoAtY = (dens, y) => interp(dens.map((p) => p[1]), dens.map((p) => p[0]), y);
  const ngm = (dens, r) => yAtRho(dens, r + 0.1) - yAtRho(dens, r - 0.1);
  const ngmClass = (n) => n < 7 ? "энгийн" : n < 10 ? "дунд зэрэг хэцүү" : n < 15 ? "хэцүү" : n < 20 ? "маш хэцүү" : n < 25 ? "онцгой хэцүү" : "туйлын хэцүү";
  function theo(C, ash) { const xs = [0].concat(C.cf.map((p) => p[1])), as = [C.cf[0][0]].concat(C.cf.map((p) => p[0])); for (let i = 1; i < as.length; i++) if (as[i] <= as[i - 1]) as[i] = as[i - 1] + 1e-6; const Y = interp(as, xs, ash); return { Y, rho: rhoAtY(C.dens, Y) }; }
  const Pp = (r, r50, Ep) => 1 / (1 + Math.exp(1.0986 * (r50 - r) / Ep)); // живэгч рүү
  function separate(F, r50, Ep, two) {
    let yc = 0, ac = 0, ym = 0, am = 0, yr = 0, ar = 0, mis = 0; const r2 = r50 + 0.35;
    F.forEach((f, k) => { for (let j = 0; j < 10; j++) { const r = lerp(LO[k], HI[k], (j + 0.5) / 10), w = f.m / 10, p = Pp(r, r50, Ep), fl = w * (1 - p), sk = w * p;
      yc += fl; ac += fl * f.A; mis += r > r50 ? fl : sk; if (two) { const p2 = Pp(r, r2, Ep * 1.3); ym += sk * (1 - p2); am += sk * (1 - p2) * f.A; yr += sk * p2; ar += sk * p2 * f.A; } else { yr += sk; ar += sk * f.A; } } });
    return { yc, Ac: ac / Math.max(1e-9, yc), ym, Am: ym > 0 ? am / ym : 0, yr, Ar: ar / Math.max(1e-9, yr), mis };
  }
  const price = (A) => Math.max(0, +X.p.price - 6 * (A - 10.5));
  function evalSep(F, r50, Ep) { const s = separate(F, r50, Ep, !!X.p.two), C = curves(F), th = theo(C, s.Ac); return { ...s, thY: th.Y, OE: 100 * s.yc / Math.max(1e-9, th.Y), rev: s.yc / 100 * price(s.Ac) + s.ym / 100 * 50, mag: sep().med ? 0.5 + (99 - +X.p.mg) / 14 : 0 }; }
  function r50ForAsh(F, Ep, ash) { let lo = 1.28, hi = 2.2; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (separate(F, m, Ep, false).Ac > ash) hi = m; else lo = m; } return (lo + hi) / 2; }
  const meas = () => frac.filter((f) => f.A != null).map((f) => ({ m: f.m, A: f.A }));
  const data = () => { const M = meas(); return M.length === NF ? M : null; };
  function setChart() {
    const v = X.p.chv;
    if (v === "dens") X.chartCfg({ x: "Харьцангуй нягт, г/см³", y: "Хурим. хөвөгчийн гарц, % · NGM ±0.1, %", type: "both", xr: [1.25, 2.1], yr: [0, 100], series: [{ n: "Нягтын муруй", c: "#2563eb" }, { n: "NGM ±0.1", c: "#e11d48" }], lines: [{ x: +X.p.r50, n: "ρ50", c: "#16a34a" }] });
    else if (v === "tromp") X.chartCfg({ x: "Харьцангуй нягт, г/см³", y: "Живэгч рүү хуваарилах коэфф., %", type: "line", xr: [1.25, 2.1], yr: [0, 100], series: [{ n: "Сонгосон", c: "#e11d48" }, { n: "ХО циклон 0.03", c: "#2563eb" }, { n: "Отсадк 0.10", c: "#f59e0b" }, { n: "Шураг 0.16", c: "#7c3aed" }], lines: [{ y: 50, c: "#94a3b8" }] });
    else X.chartCfg({ x: "Үнслэг, %", y: "Гарц, % (хурим. хөвөгч, дээрээс)", type: "both", xr: [0, 90], yr: [0, 100], series: [{ n: "Хурим. хөвөгч", c: "#2563eb" }, { n: "Хурим. живэгч", c: "#b45309" }, { n: "Элементар үнслэг", c: "#16a34a" }], lines: [{ x: +X.p.ta, n: "зорилт", c: "#e11d48" }] });
    plot();
  }
  function plot() {
    const v = X.p.chv, F = meas(), C = F.length ? curves(F) : null;
    if (v === "dens") { X.plotSet(0, C ? C.dens.map(([r, y]) => [r, +y.toFixed(2)]) : []); const full = data(); X.plotSet(1, full ? Array.from({ length: 15 }, (_, i) => { const r = 1.35 + i * 0.04; return [+r.toFixed(2), +ngm(curves(full).dens, r).toFixed(2)]; }) : []); return; }
    if (v === "tromp") { const tr = (Ep) => Array.from({ length: 43 }, (_, i) => { const r = 1.25 + i * 0.02; return [+r.toFixed(2), +(100 * Pp(r, +X.p.r50, Ep)).toFixed(2)]; }); X.plotSet(0, tr(+X.p.Ep)); X.plotSet(1, tr(0.03)); X.plotSet(2, tr(0.10)); X.plotSet(3, tr(0.16)); return; }
    X.plotSet(0, C ? [[C.cf[0][0], 0]].concat(C.cf).map(([a, y]) => [+a.toFixed(2), +y.toFixed(2)]) : []); X.plotSet(1, data() ? C.cs.map(([a, y]) => [+a.toFixed(2), +y.toFixed(2)]) : []); X.plotSet(2, C ? C.el.map(([a, y]) => [+a.toFixed(2), +y.toFixed(2)]) : []);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Баяжигдах чанар: хурим. хөвөгч, живэгч, элементар үнслэг", 24, 32, { f: F(26, 800) });
      const FD = meas(), C = FD.length ? curves(FD) : null, S = [];
      if (C) { S.push({ pts: [[C.cf[0][0], 0]].concat(C.cf), c: "#2563eb", w: 4, dots: 6 }); S.push({ pts: C.el, c: "#16a34a", w: 3, dash: [8, 5] }); if (data()) S.push({ pts: C.cs, c: "#b45309", w: 3 }); }
      gplot(c, 6, 54, 700, H - 60, S, { xr: [0, 90], yr: [0, 100], xl: "Үнслэг, %", yl: "Гарц, %", fs: 21, lines: [{ x: +X.p.ta, c: "#e11d48", n: "зорилт" }], over: (sx, sy) => { if (!C) txt(c, "Хөвүүлэх-живүүлэх шинжилгээ хийнэ", sx(45), sy(50), { f: F(24, 700), c: "#94a3b8", a: "center" }); } });
      const x0 = 720; rr(c, x0, 64, W - x0 - 12, H - 76, 14); c.fillStyle = "#f1f5f9"; c.fill();
      const full = data(), Cf = full ? curves(full) : null, th = Cf ? theo(Cf, +X.p.ta) : null, ng = Cf && th ? ngm(Cf.dens, th.rho) : null;
      const rows = [["Түүхий үнслэг", Cf ? nf(Cf.raw.A, 1) + " %" : "—"], [`Онол. гарц @${X.p.ta} %`, th ? nf(th.Y, 1) + " %" : "—"], ["Ялгах нягт", th ? nf(th.rho, 3) : "—"], ["NGM ±0.1", ng != null ? nf(ng, 1) + " %" : "—"], ["Ангилал", ng != null ? ngmClass(ng) : "—"], ["Бодит гарц", dmr ? nf(dmr.yc, 1) + " %" : "—"], ["Баяжмалын үнс", dmr ? nf(dmr.Ac, 2) + " %" : "—"], ["Орган. үр ашиг", dmr ? nf(dmr.OE, 1) + " %" : "—"]];
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 14, 100 + i * 58, { f: F(21, 700), c: "#475569" }); txt(c, b, W - 20, 100 + i * 58, { f: F(22, 800), a: "right" }); });
    });
  }
  function tableRows() {
    X.clearRows(); const F = meas(), C = curves(F), full = data(), Cf = full ? curves(full) : null; let cum = 0;
    F.forEach((f, k) => { const sinkY = 100 - cum; cum += f.m; X.row([k < NF - 1 ? (k ? `${LO[k].toFixed(2)}–${HI[k].toFixed(2)}` : `F${HI[k].toFixed(2)}`) : "S2.00", +f.m.toFixed(2), +f.A.toFixed(2), +C.cf[k][1].toFixed(2), +C.cf[k][0].toFixed(2), +sinkY.toFixed(2), k < NF - 1 && Cf ? +ngm(Cf.dens, HI[k]).toFixed(1) : "—"]); });
  }
  function fsNext() {
    if (step >= NF - 1) { if (frac.length < NF) { frac.push({ k: NF - 1, m: null, A: null }); X.note("Үлдсэн живэгч — S2.00 фракц"); trays[NF - 1].visible = true; } else X.note("Бүх нягтад хөвүүлж дууслаа", true); return; }
    st = "dip"; tq = 0; from = bask.position.clone(); X.step(1);
    const remain = TR.m.map((m, k) => (k >= step ? m : 0)), tot = remain.reduce((a, b) => a + b, 0);
    CP.forEach((p, i) => { let r = ((i * 0.618034 + 0.13) % 1) * tot, k = step; for (; k < NF - 1; k++) { r -= remain[k]; if (r <= 0) break; } p.rho = lerp(LO[k], HI[k], ((i * 0.381966) % 1)); p.k = k; });
  }
  function weigh() { const P = frac.filter((f) => f.m == null); if (!P.length) return X.note("Жигнэх фракц алга", true); st = "dry"; tq = 0; X.step(2); }
  function ash() { const P = frac.filter((f) => f.m != null && f.A == null); if (!P.length) return X.note("Шатаах (үнслэг) фракц алга — эхлээд хатааж жигнэнэ", true); st = "ash"; tq = 0; }
  function runSep() {
    const F = data(); if (!F) return X.note("Баяжигдах чанарын шинжилгээг бүх фракцаар дуусгана", true);
    const s = sep(); dmr = evalSep(F, +X.p.r50, +X.p.Ep); st = "dmc"; tq = 0; X.step(5);
    const rhoM = s.med ? +X.p.r50 - s.off : null, cw = rhoM ? (1 - 1 / rhoM) / (1 - 1 / 5.0) : null;
    X.result(`${s.n}, ρ<sub>50</sub> = ${nf(+X.p.r50, 3)}, E<sub>p</sub> = ${nf(+X.p.Ep, 3)} (I = ${nf(+X.p.Ep / (+X.p.r50 - 1), 3)}): цэвэр нүүрс <b>${nf(dmr.yc, 1)} %</b>, үнслэг <b>${nf(dmr.Ac, 2)} %</b>${X.p.two ? `, завсрын ${nf(dmr.ym, 1)} % (үнс ${nf(dmr.Am, 1)} %)` : ""}, хаягдал ${nf(dmr.yr, 1)} % (үнс ${nf(dmr.Ar, 1)} %). ` +
      `Ижил үнслэгт онолын гарц ${nf(dmr.thY, 1)} % → <b>органик үр ашиг ${nf(dmr.OE, 1)} %</b>; буруу байрласан материал ${nf(dmr.mis, 1)} %. ` +
      (s.med ? `Суспензийн нягт ρ<sub>m</sub> ≈ ${nf(rhoM, 3)} г/см³ (c<sub>w</sub> = ${nf(100 * cw, 1)} % магнетит), магнетитын алдагдал ≈ ${nf(dmr.mag, 2)} кг/т. ` : "") +
      `Орлого ≈ <b>${nf(dmr.rev, 1)} $/т түүхий нүүрс</b> (жишээ үнэ). Баяжигдах чанарын муруй бол нүүрсний өөрийн дээд хязгаар: ямар ч үйлдвэр онолын гарцаас давж чадахгүй; хэр ойртох нь E<sub>p</sub> ба ялгах нягтын орчмын NGM-ээс хамаарна.`);
    piles[0].scale.setScalar(clamp(Math.cbrt(dmr.yc / 60), 0.2, 1.3)); piles[1].scale.setScalar(X.p.two ? clamp(Math.cbrt(dmr.ym / 60), 0.1, 1.3) : 0.01); piles[2].scale.setScalar(clamp(Math.cbrt(dmr.yr / 60), 0.15, 1.3));
    drawBoard(); X.sync();
  }
  function compare() {
    const F = data(); if (!F) return X.note("Эхлээд баяжигдах чанарын шинжилгээг дуусгана", true);
    const ta = +X.p.ta, out = Object.entries(SEP).map(([k, s]) => { const r50 = r50ForAsh(F, s.Ep, ta), e = evalSep(F, r50, s.Ep); return { k, n: s.n.split(" (")[0], r50, ...e }; });
    cmp = out; X.bars(out.map((o) => [o.n, +o.yc.toFixed(1), ["#2563eb", "#0891b2", "#f59e0b", "#7c3aed"][Object.keys(SEP).indexOf(o.k)]]));
    const best = out[0], jig = out.find((o) => o.k === "jig");
    X.result(`Зорилтот үнслэг ${ta} %-д: ` + out.map((o) => `${o.n} — ρ<sub>50</sub> ${nf(o.r50, 3)}, гарц <b>${nf(o.yc, 1)} %</b>, органик үр ашиг ${nf(o.OE, 1)} %`).join("; ") + `. Отсадк ХО циклоноос ${nf(best.yc - jig.yc, 1)} % гарц алдаж, ≈ ${nf((best.rev - jig.rev), 1)} $/т түүхий нүүрс (жилд 3 сая т → ${nf((best.rev - jig.rev) * 3, 1)} сая $) бага орлоготой (жишээ үнэ).`);
    X.sync();
  }

  const I = {
    title: "Гравитацын баяжуулалт: нүүрсний хөвүүлэх-живүүлэх шинжилгээ, баяжигдах чанарын муруй, хүнд орчны ялгалт (Тромпын муруй, Eₚ)",
    goal: "Нүүрсний дээжийг өсөх нягттай хүнд шингэнд дараалан <b>хөвүүлж-живүүлж</b> фракц бүрийн гарц, үнслэгийг тодорхойлон <b>баяжигдах чанарын муруйнууд</b> (хуримтлагдсан хөвөгч, живэгч, элементар үнслэг, ±0.1 нягтын ойролцоо материал)-ыг байгуулах; зорилтот үнслэгт (коксжих нүүрсний баяжмал ≤ 10.5 %) тохирох <b>ялгах нягт, онолын гарц</b>-ыг олох; хүнд орчны циклоны <b>Тромпын муруй, E<sub>p</sub></b>-ээр бодит гарц, органик үр ашгийг тооцоолж отсадкатай харьцуулах.",
    kit: ["Хүнд шингэний савнууд (ZnCl₂ уусмал / органик шингэн 1.30–2.00 г/см³), ареометр, торон сагс", "Хатаах шүүгээ, жин", "Муфель зуух 815 °C (үнслэг), тигель", "Хүнд орчны циклоны стенд (магнетитын суспенз, нягт хэмжигч)", "Соронзон сепаратор (магнетит эргүүлэн авах)", "−50 + 0.5 мм нүүрсний дээж"],
    theory: "<p><b>Хөвүүлэх-живүүлэх</b> (ASTM D4371 / ISO 7936): RD 1.30, 1.35, 1.40, 1.45, 1.50, 1.60, 1.70, 1.80, 2.00-ийн фракцууд; үнслэг A % = m<sub>үлдэгдэл</sub>/m<sub>дээж</sub>·100 (815 °C).</p>" +
      "<p><b>Муруйнууд</b> (Хенри–Рейнхардт): хуримтлагдсан хөвөгчийн гарц – хуримтлагдсан үнслэг; хуримтлагдсан живэгч; элементар (агшин зуурын) үнслэг λ; нягтын муруй (гарц – RD); ялгах нягтаас ±0.1 RD доторх ойролцоо материал NGM: 0–7 энгийн, 7–10 дунд зэрэг хэцүү, 10–15 хэцүү, 15–20 маш хэцүү, 20–25 онцгой хэцүү, &gt; 25 туйлын хэцүү (Бэрд). Зорилтот үнслэгийн онолын гарцыг хуримтлагдсан хөвөгчийн муруйгаас уншина.</p>" +
      "<p><b>Бодит сепаратор:</b> живэгч рүү хуваарилах коэффициент P(ρ) = 100/(1 + exp(1.0986·(ρ<sub>50</sub> − ρ)/E<sub>p</sub>)); E<sub>p</sub> = (ρ<sub>75</sub> − ρ<sub>25</sub>)/2: ХО циклон 0.02–0.04, ХО ванн 0.02–0.03, отсадк 0.08–0.15, шураг 0.15+; I = E<sub>p</sub>/(ρ<sub>50</sub> − 1). Бодит гарц = Σ фракц·(1 − P); органик үр ашиг = бодит гарц / ижил үнслэг дэх онолын гарц ·100.</p>" +
      "<p><b>Орчин:</b> магнетит (5.0 г/см³, −45 мкм) суспензийн нягт ρ<sub>m</sub> = 1/(c<sub>w</sub>/ρ<sub>mag</sub> + (1 − c<sub>w</sub>)); ялгах нягт ≈ ρ<sub>m</sub> + 0.03–0.1 (циклонд); магнетитын алдагдал 0.5–1.5 кг/т. Бүтээгдэхүүн: хатуу коксжих нүүрс үнслэг 9–10.5 %, чийг ≤ 8–10 %; завсрын бүтээгдэхүүн — эрчим хүчний нүүрс.</p>",
    safety: "ZnCl₂ идэмхий, органик хүнд шингэн (перхлорэтилен, бромоформ) хортой — сорох шүүгээ, бээлий, нүдний шил; муфель зуух 815 °C; нүүрсний тоос.",
    steps: ["Хүнд шингэний нягтыг ареометрээр шалгана", "Дээжийг хамгийн хөнгөн шингэнээс эхлэн хөвүүлж хөвөгчийг авч, живэгчийг дараагийн нягтад шилжүүлнэ", "Фракц бүрийг угааж хатаан жигнэнэ", "Фракцуудын үнслэгийг тодорхойлно", "Баяжигдах чанарын муруйнуудыг байгуулж зорилтот үнслэгийн ялгах нягт, онолын гарцыг олно", "Хүнд орчны циклоны E_p-ээр бодит гарц, органик үр ашгийг тооцоолно"],
    params: [
      { k: "coal", n: "Нүүрс", opts: Object.entries(CO).map(([k, v]) => [k, v.n]), v: "tt" },
      { k: "size", n: "Ширхгийн анги", opts: [["coarse", "50–13 мм"], ["fine", "13–0.5 мм"]], v: "coarse" },
      { k: "ta", n: "Зорилтот баяжмалын үнслэг", u: "%", min: 8, max: 14, step: 0.1, v: 10.5 },
      { k: "sep", n: "Сепаратор", opts: Object.entries(SEP).map(([k, v]) => [k, v.n]), v: "dmc" },
      { k: "r50", n: "Ялгах нягт ρ50", u: "г/см³", min: 1.3, max: 1.9, step: 0.005, v: 1.45 },
      { k: "Ep", n: "E_p", u: "", min: 0.01, max: 0.2, step: 0.005, v: 0.03 },
      { k: "mg", n: "Магнетитын соронзон хэсэг", u: "%", min: 85, max: 99, step: 1, v: 95 },
      { k: "price", n: "Коксжих нүүрсний үнэ @10.5 % (жишээ)", u: "$/т", min: 80, max: 300, step: 5, v: 180 },
      { k: "two", n: "Хоёр шат (анхдагч + завсрын)", bool: true, v: false },
      CHV(X, [["wash", "Баяжигдах чанарын муруй"], ["dens", "Нягтын муруй, NGM"], ["tromp", "Тромпын муруйнууд"]], "wash"),
    ],
    actions: [{ k: "fs", n: "Дараагийн нягтад хөвүүлэх", pri: true, icon: "drop" }, { k: "weigh", n: "Хатааж жигнэх", icon: "timer" }, { k: "ash", n: "Үнслэг тодорхойлох", icon: "fire" }, { k: "plot", n: "Муруй байгуулах", icon: "board" }, { k: "cut", n: "Ялгах нягт сонгох", icon: "tag" }, { k: "dmc", n: "Хүнд орчны циклон ажиллуулах", icon: "play" }, { k: "cmp", n: "Сепараторуудыг харьцуулах", icon: "shuffle" }, { k: "rec", n: "Бичих", icon: "plus" }],
    chart: { x: "Үнслэг, %", y: "Гарц, %", type: "both", series: [{ n: "Хурим. хөвөгч" }] },
    cols: ["Нягт, г/см³", "Фракцын гарц, %", "Үнслэг, %", "Хурим. хөвөгч гарц", "Хурим. үнслэг", "Хурим. живэгч", "±0.1 NGM, %"],
    view: { pos: [-0.4, 5.8, 12.8], target: [-0.6, 1.2, 0] },
    reset() { TR = truth(); seed = newSeed(); nMeas = 0; st = "idle"; step = 0; frac = []; dmr = null; cmp = null; trays.forEach((t) => (t.visible = false)); piles.forEach((p) => p.scale.setScalar(0.01)); bask.position.set(-6.7, 1.4, TZ); X.clearRows(); X.step(0); setChart(); drawBoard(); X.result(null); },
    onParam(k) {
      if (k === "chv" || k === "ta" || k === "r50") return setChart(), drawBoard();
      if (k === "sep") { X.setParam("Ep", sep().Ep); dmr = null; }
      if (k === "coal" || k === "size") { I.reset(); return; }
      dmr = null; plot(); drawBoard();
    },
    onAction(k) {
      if (st !== "idle") return X.note("Ажил дуусахыг хүлээнэ үү", true);
      if (k === "fs") fsNext(); else if (k === "weigh") weigh(); else if (k === "ash") ash();
      else if (k === "plot") { if (!meas().length) return X.note("Үнслэг тодорхойлсон фракц алга", true); tableRows(); plot(); drawBoard(); if (data()) X.step(4); }
      else if (k === "cut") { const F = data(); if (!F) return X.note("Бүх фракцын үнслэг хэрэгтэй", true); const C = curves(F), th = theo(C, +X.p.ta), n = ngm(C.dens, th.rho); X.setParam("r50", +clamp(th.rho, 1.3, 1.9).toFixed(3)); setChart(); drawBoard(); X.note(`Онолын гарц ${nf(th.Y, 1)} % @ ${X.p.ta} % үнс, ялгах нягт ${nf(th.rho, 3)}, NGM ${nf(n, 1)} % — ${ngmClass(n)}`); X.step(4); }
      else if (k === "dmc") runSep(); else if (k === "cmp") compare();
      else if (k === "rec") { if (!dmr) return X.note("Эхлээд сепараторыг ажиллуулна", true); X.row([`${sep().n.split(" (")[0]} ρ50 ${nf(+X.p.r50, 3)}`, +dmr.yc.toFixed(2), +dmr.Ac.toFixed(2), `онол ${nf(dmr.thY, 1)}`, `OE ${nf(dmr.OE, 1)} %`, `хаягдал ${nf(dmr.yr, 1)}`, `${nf(dmr.rev, 1)} $/т`]); }
    },
    tick(dt, t) {
      if (st === "dip") { tq += dt; const tk = tanks[step].position, u = clamp(tq / 2.4, 0, 1), up = 1.4;
        const hx = tk.x, k1 = clamp(u / 0.3, 0, 1), k2 = clamp((u - 0.3) / 0.4, 0, 1), k3 = clamp((u - 0.7) / 0.3, 0, 1);
        bask.position.set(lerp(from.x, hx, ease(k1)), u < 0.3 ? up : u < 0.7 ? lerp(up, 0.45, Math.sin(Math.PI * k2)) : up, TZ);
        CP.forEach((p, i) => { const fl = p.rho < RD[step]; p.x = hx + (((i * 0.31) % 1) - 0.5) * 0.36; p.z = TZ + (((i * 0.53) % 1) - 0.5) * 0.44; p.y = u < 0.3 ? -5 : u < 0.7 ? (fl ? 0.6 + 0.02 * Math.sin(t * 3 + p.ph) : lerp(0.55, 0.08 + 0.05 * ((i * 0.7) % 1), ease(k2))) : (fl ? lerp(0.6, 1.5, ease(k3)) : 0.1); CS.set(i, p.x, p.y, p.z, p.s, p.ph, p.ph * 2, 0); });
        CS.done();
        if (u >= 1) { st = "idle"; frac.push({ k: step, m: null, A: null }); trays[step].visible = true; X.note(`RD ${RD[step].toFixed(2)}: хөвөгчийг авлаа, живэгч дараагийн саванд`); step++; for (let i = 0; i < NPc; i++) CS.hide(i); CS.done(); X.sync(); }
      }
      else if (st === "dry" || st === "ash") { tq += dt; doorG.material.emissiveIntensity = st === "ash" ? 0.6 + 0.3 * Math.sin(t * 5) : 0.1;
        if (tq > 1.6) { const r = R();
          if (st === "dry") frac.forEach((f) => { if (f.m == null) { const tm = M0 * TR.m[f.k] / 100 * (1 + 0.03 * r.g()); f.g = tm; } });
          if (st === "dry") { frac.forEach((f) => { f.m = 100 * f.g / M0; }); X.note(`Жигнэлээ: ${frac.map((f) => nf(f.g / 1000, 2)).join(", ")} кг`); }
          else { frac.forEach((f) => { if (f.m != null && f.A == null) f.A = Math.max(0.5, TR.A[f.k] + 0.25 * r.g()); }); X.step(3); tableRows(); plot(); drawBoard(); }
          doorG.material.emissiveIntensity = 0; st = "idle"; X.sync(); } }
      else if (st === "dmc") { tq += dt; drm.rotation.y += dt * 3; if (tq > 1.4) st = "idle"; }
      const done = frac.length; setL(lblB, step < NF - 1 ? `Дараагийн шингэн: RD ${RD[step].toFixed(2)} · ${done}/${NF} фракц` : `Хөвүүлэлт дууссан · ${done}/${NF}`);
      setL(lblD, `${sep().n.split(" (")[0]} · ρ50 ${nf(+X.p.r50, 3)} · E_p ${nf(+X.p.Ep, 3)}`);
      setS(muf.scr, [st === "ash" ? "815 °C ▲" : st === "dry" ? "105 °C" : "— °C"]); setS(bal.scr, [frac.length ? `${nf((frac[frac.length - 1].g || 0) / 1000, 3)} кг` : "0.000 кг"]);
    },
    read() {
      const F = data(), C = F ? curves(F) : null, th = C ? theo(C, +X.p.ta) : null, n = C && th ? ngm(C.dens, th.rho) : null, d = dmr;
      return [["Түүхий нүүрсний үнслэг", C ? nf(C.raw.A, 2) : "—", C ? "%" : ""], [`Онолын гарц / ялгах RD @${X.p.ta} %`, th ? `${nf(th.Y, 1)} % / ${nf(th.rho, 3)}` : "—"], ["NGM ±0.1, ангилал", n != null ? `${nf(n, 1)} % — ${ngmClass(n)}` : "—"],
        ["Цэвэр нүүрс: гарц / үнс", d ? `${nf(d.yc, 1)} / ${nf(d.Ac, 2)}` : "—", d ? "%" : ""], ["Завсрын: гарц / үнс", d && X.p.two ? `${nf(d.ym, 1)} / ${nf(d.Am, 1)}` : "—", d && X.p.two ? "%" : ""], ["Хаягдал: гарц / үнс", d ? `${nf(d.yr, 1)} / ${nf(d.Ar, 1)}` : "—", d ? "%" : ""],
        ["Органик үр ашиг", d ? nf(d.OE, 1) : "—", d ? "%" : ""], ["Буруу байрласан", d ? nf(d.mis, 1) : "—", d ? "%" : ""], ["Магнетитын зарцуулалт", sep().med ? nf(0.5 + (99 - +X.p.mg) / 14, 2) : "—", sep().med ? "кг/т" : ""], ["Орлого (жишээ)", d ? nf(d.rev, 1) : "—", d ? "$/т түүхий" : ""]];
    },
    busy: () => st !== "idle",
    snap: () => ({ seed, nMeas, step, frac, cut: +X.p.r50, dmr: !!dmr }),
    load(s) { if (!s) return; TR = truth(); seed = +s.seed || seed; nMeas = +s.nMeas || 0; step = +s.step || 0; frac = Array.isArray(s.frac) ? s.frac : []; st = "idle"; trays.forEach((t, i) => (t.visible = frac.some((f) => f.k === i))); if (meas().length) tableRows(); dmr = s.dmr && data() ? evalSep(data(), +X.p.r50, +X.p.Ep) : null; plot(); drawBoard(); },
    dispose() { CG.dispose(); },
  };
  return I;
};

/* ======================= mag — соронзон баяжуулалт ======================= */
MP.mag = (X) => {
  const MU0 = 4e-7 * Math.PI;
  // эрдэс: kind mag (ферримагнит: χ, Ms) | para (κ); met — үнэт металлын агуулга (%), si — SiO₂ (%)
  const OR = {
    skarn: { n: "Магнетитын скарн (Fe 45 %, Төмөртэй маягийн)", el: "Fe", dlib: 170, Wi: 12, barren: 0.28, V: [{ n: "Магнетит", kind: "mag", f: 38 / 72.4, met: 72.4, si: 0, rho: 5.15 }], G: { met: 7 / (1 - 38 / 72.4), si: 42, rho: 3.1 }, magMet: 38, tot: 45 },
    bif: { n: "Нарийн ширхэгт магнетитын кварцит (Fe 32 %)", el: "Fe", dlib: 60, Wi: 14, barren: 0.15, V: [{ n: "Магнетит", kind: "mag", f: 27 / 72.4, met: 72.4, si: 0, rho: 5.15 }], G: { met: 5 / (1 - 27 / 72.4), si: 80, rho: 2.7 }, magMet: 27, tot: 32 },
    mix: { n: "Гематит-магнетитын холимог (Fe 40 %)", el: "Fe", dlib: 80, Wi: 13, barren: 0.2, V: [{ n: "Магнетит", kind: "mag", f: 18 / 72.4, met: 72.4, si: 0, rho: 5.15 }, { n: "Гематит", kind: "para", k: 3e-3, f: 18 / 69.9, met: 69.9, si: 0, rho: 5.2 }], G: { met: 4 / (1 - 18 / 72.4 - 18 / 69.9), si: 75, rho: 2.7 }, magMet: 18, tot: 40 },
    wolf: { n: "Вольфрамитын гравитацын баяжмал (WO₃ 30 %)", el: "WO₃", dlib: 150, Wi: 11, barren: 0, V: [{ n: "Вольфрамит", kind: "para", k: 2.5e-3, f: 0.39, met: 76.5, si: 0, rho: 7.3 }], G: { met: 0, si: 55, rho: 4.4 }, magMet: 0, tot: 30 },
  };
  const DV = { davis: { n: "Дэвисийн хоолой", Bmax: 0.4, Lg: 0.025, e0: 0.006 }, drum: { n: "Нойтон бөмбөрт сепаратор (LIMS)", Bmax: 0.3, Lg: 0.03, e0: 0.035 }, whims: { n: "Өндөр градиентийн сепаратор (WHIMS)", Bmax: 1.5, Lg: 0.0012, e0: 0.06 }, cob: { n: "Хуурай бөмбөр (cobbing, −30 + 6 мм)", Bmax: 0.35, Lg: 0.05, e0: 0.12 } };
  const ore = () => OR[X.p.ore] || OR.skarn, dv = () => DV[X.p.dev] || DV.davis;
  const Beff = () => Math.min(+X.p.B, dv().Bmax);

  /* ---- 3D: Дэвисийн хоолой ---- */
  const DX = -3.6;
  const dt3 = new T.Group(); X.add(dt3, DX, 0, -0.2);
  dt3.add(X.rbox(2.6, 0.3, 1.6, 0.05, "#334155", { r: 0.5 }));
  const yoke = [X.box(0.35, 2.2, 0.6, "#475569", { m: 0.6 }), X.box(1.5, 0.35, 0.6, "#475569", { m: 0.6 }), X.box(1.5, 0.35, 0.6, "#475569", { m: 0.6 })];
  yoke[0].position.set(-0.8, 0.3, 0); yoke[1].position.set(-0.2, 2.15, 0); yoke[2].position.set(-0.2, 0.3, 0); yoke.forEach((m) => dt3.add(m));
  const coils = [1.75, 0.65].map((y) => { const c = X.cyl(0.42, 0.42, 0.45, "#b45309", { m: 0.6, r: 0.35 }); c.position.set(0.35, y - 0.22, 0); dt3.add(c); return c; });
  const poleT = X.cyl(0.22, 0.12, 0.25, "#64748b", { m: 0.7 }); poleT.rotation.x = Math.PI; poleT.position.set(0.35, 1.55, 0); dt3.add(poleT);
  const poleB = X.cyl(0.12, 0.22, 0.25, "#64748b", { m: 0.7 }); poleB.position.set(0.35, 0.85, 0); dt3.add(poleB);
  X.tag(coils[0], "Цахилгаан соронзон (0.1–0.4 Тл) — туйлуудын хооронд шилэн хоолой хэлбэлзэнэ");
  const tubeG = new T.Group(); tubeG.position.set(0.35, 1.25, 0); tubeG.rotation.z = Math.PI / 4; dt3.add(tubeG);
  const glass = X.cyl(0.1, 0.1, 3.0, X.glass(), { seg: 20, open: true }); glass.position.y = -1.5; glass.renderOrder = 3; tubeG.add(glass); X.tag(glass, "Хэлбэлзэх налуу шилэн хоолой Ø25 мм");
  const wlev = X.cyl(0.085, 0.085, 2.9, own(X, "#7dd3fc", { op: 0.35 })); wlev.position.y = -1.45; tubeG.add(wlev);
  const clump = X.sphere(0.09, "#111111", { r: 0.4, m: 0.3 }); clump.scale.set(1, 2.2, 1); tubeG.add(clump); X.tag(clump, "Туйлуудын хооронд баригдсан магнетит (DTR)");
  const beakD = X.vessel("beaker", { r: 0.35, h: 0.7, color: "#cbd5e1", level: 0.4, op: 0.6 }); X.add(beakD.g, DX + 1.6, 0, 0.5);
  const NG = 40, GG = new T.SphereGeometry(1, 5, 4), GM = own(X, "#d6d3d1", { r: 0.6 }), GS = swarm(X, GG, GM, NG); tubeG.add(GS.im);
  const gp = Array.from({ length: NG }, (_, i) => ({ u: i / NG }));
  // нойтон бөмбөрт сепаратор
  const SX = 0.6, SZ = 0.3, DR = 0.7;
  const tank = new T.Group(); X.add(tank, SX, 0, SZ);
  const tk = X.box(2.0, 0.9, 1.6, "#9ca3af", { m: 0.5, r: 0.45 }); tank.add(tk);
  const sl = X.box(1.9, 0.02, 1.5, own(X, "#57534e", { r: 0.3, op: 0.9 })); sl.position.y = 0.88; tank.add(sl);
  const drum = new T.Group(); drum.position.set(0, 1.1, 0); tank.add(drum);
  const shell = X.cyl(DR, DR, 1.5, own(X, "#cbd5e1", { m: 0.85, r: 0.25, op: 0.55 }), { seg: 40 }); shell.rotation.x = Math.PI / 2; shell.position.z = -0.75; drum.add(shell); shell.renderOrder = 2;
  const arcG = new T.CylinderGeometry(DR - 0.08, DR - 0.08, 1.4, 24, 1, true, Math.PI * 0.55, Math.PI * 0.75), arc = new T.Mesh(arcG, X.mat("#dc2626", { side: 2, r: 0.5 })); arc.rotation.x = Math.PI / 2; tank.add(arc); arc.position.set(0, 1.1, 0);
  const concG = new T.CylinderGeometry(DR + 0.025, DR + 0.025, 1.38, 32, 1, true, Math.PI * 0.6, Math.PI * 0.7), concL = new T.Mesh(concG, X.mat("#0b0b0b", { r: 0.3, side: 2 })); concL.rotation.x = Math.PI / 2; concL.position.set(0, 1.1, 0); tank.add(concL);
  const lip = X.box(0.5, 0.08, 1.5, "#64748b", { m: 0.6 }); lip.position.set(-0.85, 1.5, 0); lip.rotation.z = -0.3; tank.add(lip);
  const concLaunder = X.box(0.6, 0.4, 1.6, "#475569", { m: 0.5 }); concLaunder.position.set(-1.25, 0.5, 0); tank.add(concLaunder);
  X.tag(shell, "Нойтон бөмбөрт сепаратор (LIMS, байнгын соронз 0.12–0.18 Тл): эргэх бүрхүүл"); X.tag(arc, "Суурин соронзон нум (бөмбөр дотор)"); X.tag(concL, "Хар магнетитын баяжмал — ирмэгээр дамжин ховил руу"); X.tag(concLaunder, "Баяжмалын ховил");
  const NB = 40, BS = swarm(X, GG, X.mat("#111111", { r: 0.4 }), NB); tank.add(BS.im); const bp = Array.from({ length: NB }, (_, i) => ({ u: i / NB, z: ((i * 0.37) % 1 - 0.5) * 1.3 }));
  // гауссметр, саваа тээрэм, хатаах тавиур
  const gm = meter(X, 1.3, 0.8, 0.9, "ГАУССМЕТР"); X.add(gm.g, 3.0, 0, 1.5, -0.25); const probe = X.cyl(0.03, 0.03, 0.9, "#111827"); probe.rotation.z = Math.PI / 2.3; probe.position.set(0.8, 0.9, 0); gm.g.add(probe); X.tag(gm.g, "Гауссметр — соронзон индукц B, Тл");
  const rm = new T.Group(); X.add(rm, 4.7, 0, -0.6); rm.add(X.box(1.6, 0.25, 1.0, "#334155"));
  const rmd = X.cyl(0.45, 0.45, 1.2, "#9aa3ad", { m: 0.8, r: 0.3 }); rmd.rotation.z = Math.PI / 2; rmd.position.set(-0.6, 0.75, 0); rm.add(rmd); X.tag(rmd, "Саваа тээрэм — нунтаглалтын нарийн P80");
  const pans = [["#0b0b0b", "Соронзон баяжмал"], ["#a8a29e", "Соронзон бус хаягдал"]].map(([c, n], i) => { const g = new T.Group(); X.add(g, 3.2 + i * 1.0, 0, 2.3); g.add(X.cyl(0.38, 0.33, 0.1, "#cbd5e1", { m: 0.7 })); const h = X.cyl(0.3, 0.34, 0.06, c, { r: 0.9 }); h.position.y = 0.07; g.add(h); X.tag(g, n); g.visible = false; return g; });
  const bd = board(X, 4.6, 2.9, { px: 1200, y: 1.0 }); X.add(bd.g, 2.6, 0, -2.85, -0.03); X.tag(bd.g, "Агуулга, авалт – нунтаглалтын нарийн");
  const lblD = X.label("", [DX + 0.3, 3.2, -0.2], { cls: "big" }), lblS = X.label("", [SX, 2.3, SZ]);
  shadow(X.g);

  /* ---- загвар ---- */
  const sizes = (P80) => X.p.dev === "cob" ? [[30000, 0.3], [20000, 0.35], [12000, 0.25], [7000, 0.1]] : [1.1, 0.6, 0.32, 0.16, 0.06].map((k, i) => [P80 * k, [0.3, 0.32, 0.2, 0.12, 0.06][i]]);
  const Lib = (d) => 1 / (1 + Math.pow(d / ore().dlib, 1.3));
  function fM(m, B, d) { const D = dv(), grad = B / D.Lg; if (m.kind === "mag") { const H = B / MU0, M = Math.min(3 * H, 4.8e5); return M * grad; } return m.k * B * grad / MU0; }
  function fC(rho, d) { const D = dv(), v = 0.0028 * Math.pow(+X.p.ww / 4, 0.7), dm = d * 1e-6; let f = (rho - 1) * 1000 * 9.81 + (X.p.dev === "cob" ? 0 : 18e-3 * v / (dm * dm)); if (X.p.dev === "drum") f += 1.2e5 * Math.pow(+X.p.rpm / 30, 2); if (X.p.dev === "cob") f += 4e4 * Math.pow(+X.p.rpm / 30, 2); return f; }
  const recov = (L) => 1 / (1 + Math.pow(1 / Math.max(1e-9, L), 3));
  function separate(P80, B) {
    const o = ore(), D = dv(), n = +X.p.stg, szs = sizes(P80), fines = szs.reduce((s, [d, w]) => s + (d < 20 ? w : 0), 0);
    let e = D.e0 * (+X.p.sol / 30) * (1 + 0.8 * fines) * Math.pow(4 / +X.p.ww, 0.5); if (X.p.dev === "drum") e *= Math.pow(30 / +X.p.rpm, 0.5); e = Math.min(0.5, e);
    const Gf = 1 - o.V.reduce((s, v) => s + v.f, 0); let cm = 0, cmet = 0, csi = 0, fm = 0, fmet = 0, fsi = 0, libW = 0, magR = 0, magT = 0;
    const add = (mass, met, si, r) => { fm += mass; fmet += mass * met; fsi += mass * si; cm += mass * r; cmet += mass * met * r; csi += mass * si * r; };
    for (const [d, w] of szs) {
      if (X.p.dev === "cob") { const br = o.barren; add(w * br, o.G.met, o.G.si, Math.pow(e, n)); const v = o.V[0], g = v.f / (1 - br), met = g * v.met + (1 - g) * o.G.met, si = (1 - g) * o.G.si, rho = g * v.rho + (1 - g) * o.G.rho, Lm = g * fM(v, B, d) / fC(rho, d), r = Math.pow(Math.max(recov(Lm), e), n); add(w * (1 - br), met, si, r); magR += w * (1 - br) * v.f * r; magT += w * (1 - br) * v.f; libW += w * 0; continue; }
      const L = Lib(d), a = 1 - Gf; libW += w * L;
      for (const v of o.V) { const fr = Math.pow(Math.max(recov(fM(v, B, d) / fC(v.rho, d)), e), n); add(w * v.f * L, v.met, v.si, fr); magR += w * v.f * L * fr; magT += w * v.f * L; }
      add(w * Gf * L, o.G.met, o.G.si, Math.pow(e, n));
      for (const gk of [1.45, 1, 0.4]) { const g = Math.min(0.95, a * gk), ms = w * (1 - L) / 3; let fm_ = 0, rho = (1 - g) * o.G.rho, met = (1 - g) * o.G.met;
        for (const v of o.V) { const sh = g * v.f / a; fm_ += sh * fM(v, B, d); rho += sh * v.rho; met += sh * v.met; }
        const r = Math.pow(Math.max(recov(fm_ / fC(rho, d)), e), n); add(ms, met, (1 - g) * o.G.si, r); magR += ms * g * r; magT += ms * g; }
    }
    const gam = 100 * cm / fm, beta = cmet / cm, alpha = fmet / fm, theta = (fmet - cmet) / Math.max(1e-9, fm - cm);
    return { gam, beta, alpha, theta, eps: 100 * cmet / fmet, si: csi / cm, lib: 100 * libW, magRec: 100 * magR / Math.max(1e-9, magT), e };
  }
  const grindE = (P80) => bondW(ore().Wi, P80, 2000);

  /* ---- төлөв ---- */
  let seed = newSeed(), nMeas = 0, st = "idle", tq = 0, gP80 = null, res = null, wres = null, ares = null, recs = [], tAng = 0, dAng = 0;
  const R = () => rng(seed + 7919 * (++nMeas));
  const curP80 = () => (X.p.dev === "cob" ? 20000 : gP80 ?? +X.p.p80);
  function setChart() {
    if (X.p.chv === "field") X.chartCfg({ x: "Соронзон индукц B, Тл", y: "Баяжмалын агуулга ба авалт, %", type: "both", xr: [0, 1.5], yr: [0, 100], series: [{ n: "Агуулга (загвар)", c: "#e11d48" }, { n: "Авалт (загвар)", c: "#2563eb" }, { n: "Агуулга (хэмжсэн)", c: "#f59e0b" }, { n: "Авалт (хэмжсэн)", c: "#16a34a" }], lines: [] });
    else X.chartCfg({ x: "Нунтаглалтын нарийн P80, мкм", y: "Баяжмалын агуулга ба авалт, %", type: "both", xr: [30, 300], yr: [0, 100], series: [{ n: "Агуулга (загвар)", c: "#e11d48" }, { n: "Авалт (загвар)", c: "#2563eb" }, { n: "Агуулга (хэмжсэн)", c: "#f59e0b" }, { n: "Авалт (хэмжсэн)", c: "#16a34a" }], lines: [{ y: 65, n: "65 % Fe", c: "#94a3b8" }] });
    plot();
  }
  function plot() {
    const B = Beff(), P = curP80();
    if (X.p.chv === "field") { const pts = []; for (let b = 0.05; b <= 1.5001; b += 0.05) { const r = separate(P, Math.min(b, dv().Bmax)); pts.push([+b.toFixed(2), r]); } X.plotSet(0, pts.map(([b, r]) => [b, +r.beta.toFixed(2)])); X.plotSet(1, pts.map(([b, r]) => [b, +r.eps.toFixed(2)])); X.plotSet(2, recs.map((q) => [q.B, q.beta])); X.plotSet(3, recs.map((q) => [q.B, q.eps])); return; }
    const pts = []; for (let p = 30; p <= 300; p += 10) pts.push([p, separate(p, B)]); X.plotSet(0, pts.map(([p, r]) => [p, +r.beta.toFixed(2)])); X.plotSet(1, pts.map(([p, r]) => [p, +r.eps.toFixed(2)]));
    X.plotSet(2, recs.filter((q) => q.P80 < 1000).map((q) => [q.P80, q.beta])); X.plotSet(3, recs.filter((q) => q.P80 < 1000).map((q) => [q.P80, q.eps]));
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      const o = ore(), B = Beff(); txt(c, `${dv().n}: ${o.el}-ийн агуулга, авалт – P80`, 24, 32, { f: F(26, 800) });
      const pts = []; for (let p = 30; p <= 300; p += 10) pts.push([p, separate(p, B)]);
      gplot(c, 6, 54, 680, H - 60, [{ pts: pts.map(([p, r]) => [p, r.beta]), c: "#e11d48", w: 4 }, { pts: pts.map(([p, r]) => [p, r.eps]), c: "#2563eb", w: 4 }, { pts: recs.filter((q) => q.P80 < 1000).map((q) => [q.P80, q.beta]), c: "#f59e0b", dots: 8, line: false }, { pts: recs.filter((q) => q.P80 < 1000).map((q) => [q.P80, q.eps]), c: "#16a34a", dots: 8, line: false }], { xr: [30, 300], yr: [0, 100], xl: "P80, мкм", yl: "%", fs: 21, lines: o.el === "Fe" ? [{ y: 65, c: "#94a3b8", n: "65 % Fe" }] : [] });
      const x0 = 700; rr(c, x0, 64, W - x0 - 12, H - 76, 14); c.fillStyle = "#f1f5f9"; c.fill(); const r = ares || res;
      const rows = [["P80", X.p.dev === "cob" ? "−30 + 6 мм" : (gP80 ? nf(gP80, 0) + " мкм" : "нунтаглаагүй")], ["B", nf(B, 2) + " Тл"], ["DTR / γ", r ? nf(r.gam, 1) + " %" : "—"], [`${o.el} баяжмал`, r ? nf(r.beta, 2) + " %" : "—"], [`${o.el} хаягдал`, r ? nf(r.theta, 2) + " %" : "—"], ["Авалт ε", r ? nf(r.eps, 1) + " %" : "—"], ["SiO₂", r ? nf(r.si, 2) + " %" : "—"], ["Чөлөөлөгдөлт", r ? nf(r.lib, 0) + " %" : "—"]];
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 14, 100 + i * 58, { f: F(22, 700), c: "#475569" }); txt(c, b, W - 20, 100 + i * 58, { f: F(23, 800), a: "right" }); });
    });
  }
  function run(kind) {
    if (kind === "tube" && X.p.dev !== "davis") { X.setParam("dev", "davis"); I.onParam("dev"); }
    if (kind === "drum" && X.p.dev === "davis") { X.setParam("dev", "drum"); I.onParam("dev"); }
    if (X.p.dev !== "cob" && gP80 == null) return X.note("Эхлээд дээжийг нунтаглана", true);
    if (+X.p.B > dv().Bmax) X.note(`${dv().n}-ийн хамгийн их орон ${dv().Bmax} Тл — B = ${dv().Bmax} Тл-оор ажиллав`);
    res = separate(curP80(), Beff()); wres = null; ares = null; st = kind === "tube" ? "tube" : "drum"; tq = 0; X.step(X.p.dev === "davis" ? 1 : 4);
  }
  function weigh() { if (!res) return X.note("Эхлээд соронзон ялгалт хийнэ", true); const r = R(), m0 = X.p.dev === "davis" ? 20 : 1000; wres = { m0, mc: m0 * res.gam / 100 * (1 + 0.005 * r.g()) }; pans.forEach((p) => (p.visible = true)); st = "dry"; tq = 0; }
  function assay() {
    if (!wres) return X.note("Эхлээд хатааж жигнэнэ", true); const r = R();
    ares = { ...res, gam: 100 * wres.mc / wres.m0, beta: res.beta + 0.3 * r.g(), theta: Math.max(0, res.theta + 0.3 * r.g()), si: Math.max(0, res.si + 0.15 * r.g()) };
    ares.eps = ares.gam * ares.beta / Math.max(1e-6, ares.alpha); X.step(2); drawBoard(); const o = ore(), ok = o.el === "Fe" ? ares.beta >= 65 && ares.si <= 5 : ares.beta >= 65;
    X.result(`${dv().n}, P80 ${X.p.dev === "cob" ? "−30 + 6 мм" : nf(curP80(), 0) + " мкм"}, B = ${nf(Beff(), 2)} Тл${+X.p.stg > 1 ? `, ${X.p.stg} шат цэвэрлэгээ` : ""}: ${X.p.dev === "davis" ? "DTR" : "гарц"} <b>γ = ${nf(ares.gam, 1)} %</b>, баяжмал <b>${o.el} ${nf(ares.beta, 2)} %</b> (SiO₂ ${nf(ares.si, 2)} %), хаягдал ${nf(ares.theta, 2)} %, авалт <b>ε = γ·β/α = ${nf(ares.eps, 1)} %</b>. ` +
      `Чөлөөлөгдөлт ≈ ${nf(ares.lib, 0)} %. ${o.el === "Fe" ? `Нийт Fe ${o.tot} %, үүнээс соронзон (Satmagan) Fe ${o.magMet} % — силикатын Fe-г соронзоор авах боломжгүй. ` : ""}` +
      (ok ? "Бүтээгдэхүүний шаардлага хангав. " : o.el === "Fe" ? "Шаардлага (Fe ≥ 65 %, SiO₂ ≤ 5 %) хангагдаагүй — нарийн нунтаглах эсвэл цэвэрлэх шат нэмнэ. " : "") +
      (X.p.ore === "mix" && Beff() < 0.8 ? "Гематит сул соронзон тул LIMS-д алдагдаж байна — WHIMS (≥ 0.8 Тл) шаардлагатай. " : "") +
      `Нунтаглалтын энерги ≈ ${nf(grindE(Math.min(curP80(), 1900)), 1)} кВт·ц/т. Соронз зөвхөн нунтаглалтаар чөлөөлөгдсөнийг л барина: агуулгыг нунтаглалтын энергиээр худалдаж авдаг.`);
    X.sync();
  }

  const I = {
    title: "Эрдэс баяжуулалтын туршилт: Дэвисийн хоолой, нойтон бөмбөрт соронзон сепаратор — төмрийн хүдрийн нунтаглалт ба авалтын хамаарал",
    goal: "Магнетитын хүдрийг янз бүрийн нарийнд нунтаглаж <b>Дэвисийн хоолой</b>-гоор соронзон бүтээгдэхүүний гарц (DTR), Fe-ийн агуулгыг тодорхойлон <b>чөлөөлөгдөх нунтаглалтын нарийн</b>-ыг тогтоох; нойтон бөмбөрт сепаратор (LIMS)-ын соронзон орон, тэжээлийн нягт, бөмбөрийн хурдны нөлөөг судалж <b>Fe-ийн авалт, баяжмалын агуулга</b>-ыг оновчлох; сул соронзон эрдэс (гематит, вольфрамит)-д өндөр эрчмийн сепаратор хэрэглэх нөхцөл, хуурай соронзон урьдчилсан баяжуулалтыг үнэлэх.",
    kit: ["Дэвисийн хоолойн шинжлэгч (0.1–0.4 Тл, хэлбэлзэх шилэн хоолой)", "Лабораторийн нойтон бөмбөрт соронзон сепаратор (байнгын соронз 0.12–0.18 Тл)", "Өндөр градиентийн сепаратор (WHIMS, 1–1.5 Тл)", "Гауссметр", "Саваа тээрэм, шигшүүр 75/45 мкм", "Fe-ийн шинжилгээ (титрлэлт K₂Cr₂O₇ / XRF), Satmagan"],
    theory: "<p><b>Соронзон хүч:</b> F<sub>m</sub> = μ<sub>0</sub>·V·(κ<sub>p</sub> − κ<sub>f</sub>)·H·∇H (парамагнитад = V·κ·B·∇B/μ<sub>0</sub>); өрсөлдөх хүч: хүндийн хүч, усны эсэргүүцэл (Стокс 3πμdv), төвөөс зугтах хүч. Ширхэг нарийсах тусам F<sub>m</sub> ∝ d³, эсэргүүцэл ∝ d тул −10 мкм алдагдана.</p>" +
      "<p><b>Соронзон мэдрэмж</b> κ (SI): магнетит ферримагнит (≈ 480 кА/м-т ханана; үйлчлэх κ ~ 1–6), пирротин 0.1–1.5, ильменит ~ 0.002–0.4, гематит 5·10<sup>−4</sup>–7·10<sup>−3</sup>, вольфрамит ~ 2·10<sup>−3</sup>, кварц −1.5·10<sup>−5</sup>. LIMS 0.05–0.3 Тл (магнетит), WHIMS/HGMS 0.8–2 Тл (гематит, ильменит, вольфрамит, анар).</p>" +
      "<p>DTR % = m<sub>соронзон</sub>/m<sub>тэжээл</sub>·100; Fe-ийн авалт ε = γ·β/α; γ = (α − θ)/(β − θ). Цэвэр магнетитын онолын дээд агуулга Fe 72.4 % (гематит 69.9 %).</p>" +
      "<p><b>Чөлөөлөгдөлт:</b> силикаттай барьцалдсан магнетит баяжмалд орж шингэлнэ → нарийн нунтаглах тусам агуулга өснө (жишээ нь P80 150 мкм → 62 %, 75 мкм → 66 %, 38 мкм → 68–69 % Fe; SiO₂ 9 → 3 %), харин хэт нарийн (−10 мкм) алдагдал ба соронзон бөөгнөрөл хаягдлыг дагуулна. Соронзон Fe (Satmagan) ба нийт Fe: силикат/карбонатын Fe авагдахгүй. −30 + 6 мм-т хуурай урьдчилсан баяжуулалт (cobbing) 20–40 % хоосон чулууг эрт хасна. Монгол: Төмөртэй, Баянгол, Төмөртолгойн ордуудын нойтон/хуурай соронзон баяжуулалт.</p>",
    safety: "Хүчтэй соронзон орон — зүрхний аппараттай хүн ойртохгүй, төмөр багаж, цаг, картыг холдуулах (хавчуулах аюул); нойтон орчны цахилгааны аюулгүй байдал; тээрмийн дуу чимээ.",
    steps: ["Хүдрийн дээжийг 3–4 өөр хугацаагаар нунтаглаж нарийныг тодорхойлно", "Дэвисийн хоолойд 10–20 г дээжийг тогтоосон оронд угааж соронзон хэсгийг авна", "Соронзон бүтээгдэхүүний масс, Fe-г тодорхойлно", "Агуулга–нунтаглалтын нарийны хамаарлаар чөлөөлөгдөх нарийныг сонгоно", "Бөмбөрт сепараторт орон, тэжээлийн нягтыг өөрчилж туршина", "Авалт–агуулгын муруй, цэвэрлэх ялгалтын (2–3 шат) үр дүнг гаргана"],
    params: [
      { k: "ore", n: "Хүдэр", opts: Object.entries(OR).map(([k, v]) => [k, v.n]), v: "skarn" },
      { k: "p80", n: "Нунтаглалтын нарийн P80", u: "мкм", min: 30, max: 300, step: 5, v: 75 },
      { k: "dev", n: "Төхөөрөмж", opts: Object.entries(DV).map(([k, v]) => [k, v.n]), v: "davis" },
      { k: "B", n: "Соронзон индукц B", u: "Тл", min: 0.05, max: 1.5, step: 0.01, v: 0.12 },
      { k: "sol", n: "Тэжээлийн хатуу", u: "%", min: 10, max: 45, step: 1, v: 30 },
      { k: "rpm", n: "Бөмбөрийн хурд", u: "эрг/мин", min: 15, max: 60, step: 1, v: 30 },
      { k: "ww", n: "Угаах ус", u: "л/мин", min: 1, max: 10, step: 0.5, v: 4 },
      { k: "stg", n: "Цэвэрлэх шат", u: "", min: 1, max: 3, step: 1, v: 1 },
      CHV(X, [["grind", "Агуулга, авалт – P80"], ["field", "Агуулга, авалт – B"]], "grind"),
    ],
    actions: [{ k: "grind", n: "Нунтаглах", icon: "reset" }, { k: "tube", n: "Дэвисийн хоолой (хэлбэлзүүлж угаах)", pri: true, icon: "play" }, { k: "drum", n: "Бөмбөрт сепаратор ажиллуулах", icon: "play" }, { k: "weigh", n: "Хатааж жигнэх", icon: "timer" }, { k: "assay", n: "Fe шинжлэх", icon: "flask" }, { k: "rec", n: "Бичих", icon: "plus" }, { k: "clean", n: "Цэвэрлэх шат нэмэх", icon: "plus" }],
    chart: { x: "Нунтаглалтын нарийн P80, мкм", y: "%", type: "both", series: [{ n: "Агуулга" }] },
    cols: ["P80, мкм", "B, Тл", "Гарц γ, %", "Fe баяжмал, %", "Fe хаягдал, %", "Авалт ε, %", "SiO₂, %"],
    view: { pos: [0.0, 5.4, 12.6], target: [-0.4, 1.4, 0] },
    reset() { seed = newSeed(); nMeas = 0; st = "idle"; gP80 = null; res = null; wres = null; ares = null; recs = []; pans.forEach((p) => (p.visible = false)); clump.scale.set(0.01, 0.01, 0.01); setChart(); drawBoard(); X.result(null); },
    onParam(k) {
      if (k === "chv") return setChart();
      if (k === "p80") { gP80 = null; }
      if (k === "ore") { gP80 = null; recs = []; }
      res = null; wres = null; ares = null; plot(); drawBoard();
    },
    onAction(k) {
      if (st !== "idle") return X.note("Ажил дуусахыг хүлээнэ үү", true);
      if (k === "grind") { st = "grind"; tq = 0; }
      else if (k === "tube") run("tube"); else if (k === "drum") run("drum");
      else if (k === "weigh") weigh(); else if (k === "assay") assay();
      else if (k === "clean") { if (+X.p.stg >= 3) return X.note("Хамгийн ихдээ 3 шат", true); X.setParam("stg", +X.p.stg + 1); I.onParam("stg"); X.note(`${X.p.stg} шат цэвэрлэгээ — баяжмалыг дахин ялгана`); X.step(5); }
      else if (k === "rec") { if (!ares) return X.note("Эхлээд Fe шинжилнэ", true); const P = curP80(); recs.push({ P80: P, B: +Beff().toFixed(2), beta: +ares.beta.toFixed(2), eps: +ares.eps.toFixed(2) }); X.row([X.p.dev === "cob" ? "−30+6 мм" : +P.toFixed(0), +Beff().toFixed(2), +ares.gam.toFixed(2), +ares.beta.toFixed(2), +ares.theta.toFixed(2), +ares.eps.toFixed(1), +ares.si.toFixed(2)]); if (new Set(recs.map((q) => q.P80)).size >= 3) X.step(3); plot(); drawBoard(); X.sync(); }
    },
    tick(dt) {
      if (st === "grind") { tq += dt; rmd.rotation.x += dt * 8; if (tq > 1.5) { st = "idle"; const r = R(); gP80 = +X.p.p80 * (1 + 0.03 * r.g()); X.step(0); X.note(`Нунтаглалаа: P80 = ${nf(gP80, 0)} мкм (W ≈ ${nf(grindE(gP80), 1)} кВт·ц/т)`); drawBoard(); } }
      const tubeOn = st === "tube"; if (tubeOn) { tq += dt; tAng += dt * 8; tubeG.position.x = 0.35 + 0.08 * Math.sin(tAng); tubeG.rotation.y = 0.5 * Math.sin(tAng); const k = clamp(tq / 2.5, 0, 1); const s = res ? clamp(Math.cbrt(res.gam / 50), 0.3, 1.3) * k : 0.01; clump.scale.set(s, 2.2 * s, s); clump.position.y = 0; if (tq > 3) { st = "idle"; tubeG.rotation.y = 0; X.note(`Угаалт дууслаа: соронзон хэсэг туйлуудын хооронд үлдлээ`); } }
      for (let i = 0; i < NG; i++) { if (!tubeOn) { GS.hide(i); continue; } const p = gp[i]; p.u += dt * 0.45; if (p.u > 1) p.u -= 1; GS.set(i, 0.03 * Math.sin(i), -p.u * 2.9, 0.03 * Math.cos(i * 1.7), 0.022); }
      GS.done();
      const drumOn = st === "drum"; if (drumOn) { tq += dt; dAng += dt * +X.p.rpm / 60 * TAU * 0.4; if (tq > 3) st = "idle"; } drum.rotation.z = dAng; concL.visible = drumOn || (res && X.p.dev !== "davis");
      for (let i = 0; i < NB; i++) { if (!drumOn) { BS.hide(i); continue; } const p = bp[i]; p.u += dt * +X.p.rpm / 60 * 0.4; if (p.u > 1) p.u -= 1; const a = Math.PI * (1.6 - 0.75 * p.u) + Math.PI / 2; BS.set(i, Math.cos(a) * (DR + 0.06), 1.1 + Math.sin(a) * (DR + 0.06), p.z, 0.035); }
      BS.done();
      if (st === "dry") { tq += dt; if (tq > 1.2) { st = "idle"; X.note(`Соронзон бүтээгдэхүүн ${nf(wres.mc, 2)} г / ${wres.m0} г → DTR ${nf(100 * wres.mc / wres.m0, 1)} %`); } }
      setS(gm.scr, [`${nf(Beff(), 3)} Тл`]);
      setL(lblD, `${dv().n} · B ${nf(Beff(), 2)} Тл${X.p.dev === "davis" ? "" : ""}`); setL(lblS, X.p.dev !== "davis" ? `${dv().n} · ${X.p.rpm} эрг/мин · ${X.p.sol} % хатуу` : "");
    },
    read() {
      const o = ore(), r = ares || res, m = separate(curP80(), Beff()), ok = r ? (o.el === "Fe" ? r.beta >= 65 && r.si <= 5 : r.beta >= 65) : null;
      return [[`Тэжээл: нийт ${o.el} / соронзон Fe`, o.el === "Fe" ? `${o.tot} / ${o.magMet}` : `${o.tot} / —`, "%"], ["DTR (γ)", r ? nf(r.gam, 1) : "—", r ? "%" : ""], [`Баяжмал ${o.el} / SiO₂`, r ? `${nf(r.beta, 2)} / ${nf(r.si, 2)}` : "—", r ? "%" : ""], [`Хаягдал ${o.el}`, r ? nf(r.theta, 2) : "—", r ? "%" : ""],
        ["Авалт ε", r ? nf(r.eps, 1) : "—", r ? "%" : ""], ["Чөлөөлөгдөлт", nf(m.lib, 0), "%"], ["Шаардлага (≥ 65 % Fe, SiO₂ ≤ 5 %)", ok == null ? "—" : ok ? "хангасан" : "хангаагүй"], ["Нунтаглалтын энерги (W_i)", X.p.dev === "cob" ? "—" : nf(grindE(curP80()), 1), X.p.dev === "cob" ? "" : "кВт·ц/т"], ["Ажлын орон B", nf(Beff(), 2), "Тл"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ seed, nMeas, gP80, res: !!res, wres, ares, recs }),
    load(s) { if (!s) return; seed = +s.seed || seed; nMeas = +s.nMeas || 0; gP80 = s.gP80 == null ? null : +s.gP80; res = s.res ? separate(curP80(), Beff()) : null; wres = s.wres || null; ares = s.ares || null; recs = Array.isArray(s.recs) ? s.recs : []; st = "idle"; pans.forEach((p) => (p.visible = !!wres)); plot(); drawBoard(); },
    dispose() { GG.dispose(); arcG.dispose(); concG.dispose(); },
  };
  return I;
};

/* ======================= cyan — алтны цианжуулалт, CIP ======================= */
MP.cyan = (X) => {
  const OR = {
    ox: { n: "Исэлдсэн кварцын хүдэр (чөлөөт алт, 2 г/т)", Au: 2.0, Rm: 0.95, c: 0.12, k0: 0.16, pH0: 7.0, buf: 0.35, o2: 0.3, cn: 0.0008, Cu: 0, pr: 0, ref: false, col: "#c8b79a" },
    sul: { n: "Сульфидлаг хүдэр (пирит)", Au: 2.5, Rm: 0.88, c: 0.3, k0: 0.11, pH0: 5.5, buf: 0.7, o2: 2.2, cn: 0.004, Cu: 0, pr: 0, ref: false, col: "#8d8577" },
    cu: { n: "Зэстэй хүдэр (0.3 % Cu)", Au: 1.8, Rm: 0.9, c: 0.15, k0: 0.12, pH0: 6.5, buf: 0.5, o2: 1.0, cn: 0.002, Cu: 0.3, pr: 0, ref: false, col: "#7b8a6a" },
    carb: { n: "Нүүрслэг хүдэр (preg-robbing)", Au: 3.0, Rm: 0.9, c: 0.15, k0: 0.12, pH0: 7.5, buf: 0.4, o2: 0.8, cn: 0.0015, Cu: 0, pr: 0.45, ref: false, col: "#4b4a48" },
    ref: { n: "Тэсвэртэй арсенопиритын хүдэр", Au: 4.0, Rm: 0.3, c: 0.05, k0: 0.1, pH0: 6.0, buf: 0.6, o2: 1.6, cn: 0.003, Cu: 0, pr: 0, ref: true, col: "#77736b" },
  };
  const ore = () => OR[X.p.ore] || OR.ox;
  const SCHED = [2, 4, 8, 24, 48, 72], Dc = 1.83e-9, Do = 2.76e-9;
  const fHCN = (pH) => 1 / (1 + Math.pow(10, pH - 9.2));
  const DOsat = (T) => (14.62 - 0.3898 * T + 0.006969 * T * T - 5.897e-5 * T * T * T) * 0.86; // УБ-ын өндөрлөг (≈ 87 кПа)
  const habashi = (cn, dO, pH) => { const C = cn / 49.01 * 1000 * (1 - fHCN(pH)), O = dO / 32; return 2 * Dc * Do * C * O / (Dc * C + 4 * Do * O + 1e-30); };
  const H0 = habashi(0.5, 8, 10.5);

  /* ---- 3D: сорох шүүгээ, эргэлдүүлэгч ---- */
  const FX = -2.6, FW = 3.6, FD = 1.9;
  const cup = new T.Group(); X.add(cup, FX, 0, -0.6);
  cup.add(X.box(FW, 0.12, FD, "#e5e7eb", { r: 0.5 }));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const p = X.box(0.1, 4.0, 0.1, "#94a3b8", { m: 0.5 }); p.position.set(sx * FW / 2, 0, sz * FD / 2); cup.add(p); });
  const back = X.box(FW, 4.0, 0.06, "#f1f5f9", { r: 0.6 }); back.position.z = -FD / 2; cup.add(back);
  const topc = X.box(FW + 0.1, 0.5, FD + 0.1, "#cbd5e1", { r: 0.5 }); topc.position.y = 4.0; cup.add(topc);
  const sash = X.box(FW - 0.1, 1.6, 0.04, own(X, "#e0f2fe", { op: 0.2, r: 0.05 })); sash.position.set(0, 2.3, FD / 2); sash.renderOrder = 3; cup.add(sash);
  X.tag(back, "Сорох шүүгээ — цианидтай бүх ажил зөвхөн энд");
  const rt = X.box(FW - 0.5, 0.3, FD - 0.4, "#334155", { m: 0.4 }); rt.position.y = 0.12; cup.add(rt); X.tag(rt, "Эргэлдүүлэгч тавцан (bottle roll)");
  const rollers = [-0.45, 0.45].map((z) => { const r = X.cyl(0.07, 0.07, FW - 0.6, "#cbd5e1", { m: 0.8 }); r.rotation.z = Math.PI / 2; r.position.set(-(FW - 0.6) / 2 + (FW - 0.6) / 2, 0.47, z); cup.add(r); return r; });
  rollers.forEach((r) => (r.position.x = 0));
  const bottles = [-1.0, 0, 1.0].map((x, i) => { const g = new T.Group(); g.position.set(x, 0.78, 0); cup.add(g);
    const b = X.cyl(0.3, 0.3, 0.85, own(X, "#f8fafc", { op: 0.45, r: 0.15 }), { seg: 24 }); b.rotation.x = Math.PI / 2; b.position.z = -0.42; b.renderOrder = 2; g.add(b);
    const pulp = X.cyl(0.27, 0.27, 0.8, own(X, i === 1 ? "#c8b79a" : "#a8a29e", { r: 0.6 }), { seg: 24 }); pulp.rotation.x = Math.PI / 2; pulp.position.z = -0.4; pulp.scale.set(1, 1, 0.75); g.add(pulp);
    const cap = X.cyl(0.14, 0.14, 0.12, "#111827"); cap.rotation.x = Math.PI / 2; cap.position.z = 0.43; g.add(cap);
    const t = X.text(["Хяналт", "Туршилт", "Давтан"][i], { w: 0.5, size: 50, color: "#111827", bg: "#fef3c7" }); t.position.set(0, 0.33, 0); t.rotation.x = -Math.PI / 2; g.add(t); return { g, pulp }; });
  X.tag(bottles[1].g, "2.5 л сав: зутан (40 % хатуу), NaCN, шохой — хэвтээ эргэлдэнэ");
  // HCN мэдрэгч
  const hcn = meter(X, 0.9, 0.7, 0.2, "HCN", { bg: "#03140a" }); X.add(hcn.g, FX + FW / 2 + 0.35, 2.4, -0.6);
  const led = X.sphere(0.07, own(X, "#16a34a", { e: "#16a34a", ei: 1.2 })); led.position.set(0.32, 0.6, 0.12); hcn.g.add(led); X.tag(hcn.g, "HCN хийн мэдрэгч (4.7 ppm — дээд хязгаар, 10 ppm — нүүлгэн шилжүүлэх)");
  // титрлэлт
  const stnd = X.stand(4.6); X.add(stnd.g, 0.9, 0, 0.6);
  const bur = X.vessel("burette", { r: 0.07, h: 3.0, color: "#f8fafc", level: 0.9, op: 0.5, marks: 25 }); stnd.clamp(3.6, 1.05).add(bur.g); bur.g.position.y = -1.6;
  const fl = X.vessel("flask", { r: 0.45, h: 1.1, color: "#fde68a", level: 0.35, op: 0.8 }); X.add(fl.g, 0.9 + 0.0, 0.22, 0.6); fl.g.position.x = 0.9 - 1.05 + 1.05;
  X.tag(bur.g, "Бюретка: AgNO₃ 0.01 М (роданин индикатор: шар → ягаан-улбар)");
  const phm = meter(X, 1.1, 0.8, 0.8, "pH"); X.add(phm.g, 2.2, 0, 1.5, -0.2); const el = X.cyl(0.04, 0.04, 1.0, "#e5e7eb", { m: 0.3 }); el.position.set(0.7, 0.4, 0); phm.g.add(el); X.tag(phm.g, "pH метр, ууссан O₂ хэмжигч");
  // вакуум шүүлтүүр
  const vf = X.vessel("flask", { r: 0.42, h: 1.2, color: "#fef9c3", level: 0.3, op: 0.5 }); X.add(vf.g, 3.4, 0, 1.4);
  const fun = X.lathe([[0.1, 0], [0.12, 0.25], [0.4, 0.3], [0.42, 0.62]], "#f8fafc", { r: 0.4, side: 2 }); fun.position.set(3.4, 1.2, 1.4); X.g.add(fun); X.tag(vf.g, "Вакуум шүүлтүүр — тунгалаг баян уусмал (pregnant solution)");
  // AAS
  const aas = X.device({ w: 2.4, h: 1.4, d: 1.4, color: "#e2e8f0", screen: { w: 1.4, h: 0.5, y: 1.0, bg: "#0b1020", fg: "#7dd3fc", px: 420 }, label: "AAS · Au 242.8 нм", labelY: 0.3 }); X.add(aas.g, 5.4, 0, -0.7, -0.25);
  const flame = X.burner(); flame.g.scale.setScalar(0.5); flame.g.position.set(0.6, 1.4, 0); aas.g.add(flame.g); X.tag(aas.g, "Атом шингээлтийн спектрометр (уусмал дахь Au)");
  // нүүрс, урвалж
  const jar = X.cyl(0.32, 0.32, 0.8, X.glass(), { seg: 24 }); X.add(jar, 1.9, 0, 2.4); jar.renderOrder = 2; const gran = X.cyl(0.28, 0.28, 0.55, "#0b0b0b", { r: 0.95, seg: 12, flat: true }); X.add(gran, 1.9, 0.02, 2.4); X.tag(jar, "Идэвхжүүлсэн кокосын нүүрс 6 × 12 меш");
  const nacn = X.bottle({ color: "#f8fafc", label: "NaCN ☠", h: 1.0, r: 0.3 }); X.add(nacn, -0.4, 0, 1.9); X.tag(nacn, "NaCN — үхлийн хортой! Хүчилтэй холихгүй");
  const lime = X.bottle({ color: "#e7e5e4", label: "CaO", h: 0.9, r: 0.3 }); X.add(lime, 0.3, 0, 2.2); X.tag(lime, "Шохой (pH 10.5–11)");
  const bd = board(X, 4.0, 2.7, { px: 1100, y: 1.1 }); X.add(bd.g, 2.9, 0, -2.85, -0.03); X.tag(bd.g, "Уусалтын кинетик");
  const lblR = X.label("", [FX, 4.7, -0.6], { cls: "big" }), lblH = X.label("", [FX + FW / 2 + 0.35, 3.3, -0.6]);
  shadow(X.g);

  /* ---- загвар ---- */
  function Rinf() { const o = ore(), P = +X.p.p80, pt = X.p.pre; let R = o.Rm * (1 - o.c * Math.pow(P / 212, 1.5)); if (o.ref) R = pt === "roast" ? 0.92 : pt === "ufg" ? 0.78 * (1 - 0.05 * Math.pow(P / 212, 1.5)) : R; else if (pt === "ufg") R = Math.min(0.98, R + 0.02); else if (pt === "roast") R = Math.min(0.97, R + 0.01); return clamp(R, 0.05, 0.99); }
  const kRate = () => { const o = ore(), T = +X.p.T + 273.15; return o.k0 * Math.pow(75 / +X.p.p80, 0.7) * Math.exp(-15000 / 8.314 * (1 / T - 1 / 293.15)); };
  const DOtarget = () => { const o = ore(), sat = DOsat(+X.p.T), ae = X.p.aer; const base = ae === "o2" ? Math.min(25, sat * 4.8) : ae === "air" ? sat : 2.5; return Math.max(0.3, base - o.o2 * (ae === "o2" ? 0.5 : 1)); };
  const solRatio = () => +X.p.sol / (100 - +X.p.sol); // кг хүдэр / л уусмал
  function newState() { return { id: Math.random(), t: 0, R: 0, C: +X.p.cn, pH: +X.p.pH, DO: DOtarget(), q: 0, cc: +X.p.carb, Cu: 0, cnAdd: +X.p.cn, limeKg: Math.max(0, ore().buf * (+X.p.pH - ore().pH0)), hcn: 0, pts: [], ads: [], evac: false, nr: 0, Rsol: 0 }; }
  function stepSim(S, dh) {
    const o = ore(), sr = solRatio(), Ri = Rinf(); let left = dh;
    while (left > 1e-9) { const h = Math.min(0.05, left); left -= h;
      S.DO += (DOtarget() - S.DO) * Math.min(1, h * 2);
      const phi = habashi(S.C, S.DO, S.pH) / H0, dR = kRate() * Math.min(2.5, phi) * (Ri - S.R) * h; S.R = Math.min(Ri, S.R + Math.max(0, dR));
      const fh = fHCN(S.pH); let dC = -(0.25 * fh * S.C + o.cn * S.C / (S.C + 0.1) + 0.0015 * S.C) * h;
      if (o.Cu > 0) { const CuMax = o.Cu * 10 * 0.1 * 1000 * sr / 1000, dCu = 0.35 * (CuMax - S.Cu) * S.C / (S.C + 0.2) * h; S.Cu += dCu; dC -= 2.6 * dCu; } // г/л Cu уусмалд
      S.C = Math.max(0, S.C + dC); S.pH = Math.max(7, S.pH - (o.o2 > 1.5 ? 0.008 : 0.002) * h);
      // уусмал дахь Au (мг/л), preg-robbing, нүүрсэнд шингээлт
      const prE = o.pr / (1 + S.cc / 3), Adis = o.Au * S.R * sr; // мг/л-д шилжсэн нийт (г/т × кг/л = мг/л)
      if (S.cc > 0) { const Ceq = Math.pow(S.q / 10000, 2), sol = Math.max(0, Adis * (1 - prE) - S.q * S.cc * 1e-3), dq = 1.5 * 1000 * Math.max(0, sol - Ceq) * h; S.q += Math.min(dq, sol / (S.cc * 1e-3)); }
      S.Rsol = Math.max(0, Adis * (1 - prE) - S.q * S.cc * 1e-3);
      S.prLoss = Adis * prE; S.t += h;
      S.hcn = 50 * fh * S.C;
    }
  }
  const auOnCarbon = (S) => S.q * S.cc * 1e-3; // мг/л

  /* ---- төлөв ---- */
  let S = newState(), seed = newSeed(), nMeas = 0, rolling = false, st = "idle", tq = 0, runs = [], tails = null, iso = null, titr = null, nextS = 0, evac = false;
  const R = () => rng(seed + 7919 * (++nMeas));
  const extr = (Ss) => { const o = ore(); return 100 * (Ss.Rsol + auOnCarbon(Ss)) / (o.Au * solRatio()); };
  function sample(auto) {
    const r = R(), o = ore(), Au = Math.max(0, S.Rsol * (1 + 0.03 * r.g())), cnM = Math.max(0, S.C + 0.01 * r.g()), V = cnM * 10 / (0.01 * 2 * 49.01);
    titr = { V, tq: 0 }; const pt = { t: +S.t.toFixed(2), pH: +(S.pH + 0.02 * r.g()).toFixed(2), cn: +cnM.toFixed(3), DO: +(S.DO + 0.1 * r.g()).toFixed(2), Au: +Au.toFixed(3), E: +(100 * (Au + auOnCarbon(S)) / (o.Au * solRatio())).toFixed(1), V: +V.toFixed(2) };
    S.pts.push(pt); X.row([pt.t, pt.pH, pt.cn, pt.DO, pt.Au, pt.E]); X.step(2); if (!auto) X.note(`t = ${nf(S.t, 1)} ц: Au ${nf(Au, 3)} мг/л, AgNO₃ ${nf(V, 2)} мл → NaCN ${nf(cnM, 3)} г/л`); plot(); drawBoard(); X.sync();
  }
  function filterTails() {
    if (!S.pts.length) return X.note("Эхлээд уусгаж, дээж авна", true);
    rolling = false; X.act("roll", { on: false, n: "Эргэлдүүлэх" }); const r = R(), o = ore(), sr = solRatio();
    const tailAu = Math.max(0.01, o.Au * (1 - S.R) + S.prLoss / sr) * (1 + 0.04 * r.g()), solAu = S.Rsol, carbAu = auOnCarbon(S), headC = (solAu + carbAu) / sr + tailAu, headA = o.Au * (1 + 0.05 * r.g());
    const E = 100 * (solAu + carbAu) / (solAu + carbAu + tailAu * sr), cnUsed = (S.cnAdd - S.C) / sr, limeT = S.limeKg;
    tails = { tailAu, E, headC, headA, cnUsed, limeT }; runs.unshift({ id: S.id, name: `${o.n.split(" (")[0]} · ${X.p.p80} мкм · ${X.p.cn} г/л`, pts: S.pts.map((p) => [p.t, p.E]) }); if (runs.length > 3) runs.pop();
    X.step(3); X.step(4); plot(); drawBoard();
    const k = fitK(); X.result(`Хатуу үлдэгдэл <b>${nf(tailAu, 3)} г/т</b>, уусмал ${nf(solAu, 3)} мг/л${carbAu > 0 ? `, нүүрсэнд ${nf(S.q, 0)} г/т` : ""} → <b>авалт ${nf(E, 1)} %</b>${k ? ` (R∞ ≈ ${nf(k.Ri, 1)} %, k ≈ ${nf(k.k, 3)} 1/ц)` : ""}. Тооцоолсон толгой ${nf(headC, 2)} ба шинжилсэн ${nf(headA, 2)} г/т. ` +
      `Зарцуулалт: NaCN ≈ <b>${nf(cnUsed, 2)} кг/т</b>, шохой ≈ ${nf(limeT, 2)} кг/т${o.Cu ? " — зэсийн эрдэс цианид идэж байна (≈ 2.3–3 кг NaCN / кг Cu)" : ""}. ` +
      (o.ref && X.p.pre === "none" ? "<b>Тэсвэртэй хүдэр:</b> алт сульфидэд хаалттай — цианид ба хугацаа нэмэх нь тусгүй, шарах/POX/BIOX/хэт нарийн нунтаглалт хэрэгтэй. " : "") + (o.pr && !(+X.p.carb > 0) ? "Нүүрслэг хүдэр ууссан алтыг буцаан шингээж байна (preg-robbing) — нүүрсийг уусгалтын үед хийх (CIL) нь тустай. " : "") +
      "Сульфидэд хаалттай алтыг илүү цианид, илүү хугацаа чөлөөлөхгүй — эрдсийн найрлага дээд хязгаарыг тогтооно; HCN-ээс хамгаалах pH-ийн хяналт урвалжийг ч хэмнэнэ.");
    X.sync();
  }
  function fitK() { if (S.pts.length < 3) return null; let best = null; for (let Ri = Math.max(...S.pts.map((p) => p.E)) + 0.5; Ri <= 100; Ri += 0.5) { const pts = S.pts.filter((p) => p.E < Ri - 0.2).map((p) => [p.t, Math.log(1 - p.E / Ri)]); const f = X.linfit([[0, 0], ...pts]); if (!f) continue; if (!best || f.r2 > best.r2) best = { Ri, k: -f.a, r2: f.r2 }; } return best; }
  function isotherm() {
    const C0 = S.Rsol > 0.05 ? S.Rsol : 1.0, r = R(), doses = [0.5, 1, 2, 5, 10, 20], pts = [];
    doses.forEach((cc) => { let lo = 0, hi = C0; for (let i = 0; i < 50; i++) { const C = (lo + hi) / 2, q = (C0 - C) * 1000 / cc, qe = 10000 * Math.sqrt(C); if (q > qe) lo = C; else hi = C; } const C = (lo + hi) / 2 * (1 + 0.04 * r.g()), q = (C0 - C) * 1000 / cc; pts.push([C, q]); });
    const f = X.linfit(pts.map(([C, q]) => [Math.log10(C), Math.log10(q)])), K = 10 ** f.b, n = f.a, kads = 0.9 * Math.sqrt(K / 10000), eta = 1 - Math.exp(-kads), N = Math.ceil(Math.log(C0 / 0.01) / Math.log(1 / (1 - eta)));
    iso = { C0, pts, K, n, N }; X.step(5); if (X.p.chv !== "iso") X.setParam("chv", "iso"); setChart(); drawBoard();
    X.result(`Шингээлтийн изотерм (C₀ = ${nf(C0, 3)} мг/л, 24 ц): Фрейндлих <b>q = K·C<sup>n</sup></b>, K = ${nf(K / 1000, 2)} кг Au/т нүүрс (1 мг/л-д), n = ${nf(n, 2)} (R² ${nf(f.r2, 3)}). Шат бүрт ≈ ${nf(100 * eta, 0)} % шингээнэ гэвэл хаягдал уусмал &lt; 0.01 мг/л болоход <b>${N} шат CIP</b> (эсрэг урсгал) шаардлагатай. Цааш: элюаци (Задра/AARL) → электролиз; хаягдлыг INCO SO₂/агаараар саармагжуулна (WAD CN &lt; 50 мг/л, ICMC).`);
    X.sync();
  }
  function setChart() {
    const v = X.p.chv;
    if (v === "iso") X.chartCfg({ x: "lg C (C — уусмал дахь Au, мг/л)", y: "lg q (q — нүүрсэн дээрх Au, г/т)", type: "both", xr: null, yr: null, series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Фрейндлих", c: "#2563eb" }], lines: [] });
    else if (v === "ads") X.chartCfg({ x: "Хугацаа, ц", y: "Уусмал дахь Au, мг/л · нүүрс q/1000, г/т", type: "both", xr: null, yr: null, series: [{ n: "Уусмал Au", c: "#f59e0b" }, { n: "q/1000", c: "#111827" }], lines: [] });
    else X.chartCfg({ x: "Хугацаа, ц", y: "Au-ийн уусалт, % · NaCN ×20, г/л", type: "both", xr: [0, Math.max(24, +X.p.th)], yr: [0, 100], series: [{ n: "Одоогийн", c: "#e11d48" }, { n: "Өмнөх 1", c: "#2563eb" }, { n: "Өмнөх 2", c: "#16a34a" }, { n: "NaCN ×20", c: "#94a3b8" }], lines: [] });
    plot();
  }
  function plot() {
    const v = X.p.chv;
    if (v === "iso") { X.plotSet(0, iso ? iso.pts.map(([C, q]) => [+Math.log10(C).toFixed(3), +Math.log10(q).toFixed(3)]) : []); X.plotSet(1, iso ? [-3, 0.5].map((lc) => [lc, +(Math.log10(iso.K) + iso.n * lc).toFixed(3)]) : []); return; }
    if (v === "ads") { X.plotSet(0, S.ads.map((a) => [a[0], +a[1].toFixed(4)])); X.plotSet(1, S.ads.map((a) => [a[0], +(a[2] / 1000).toFixed(4)])); return; }
    X.plotSet(0, S.pts.map((p) => [p.t, p.E])); const old = runs.filter((r) => r.id !== S.id); X.plotSet(1, old[0] ? old[0].pts : []); X.plotSet(2, old[1] ? old[1].pts : []); X.plotSet(3, S.pts.map((p) => [p.t, +(p.cn * 20).toFixed(2)]));
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Цианжуулалтын кинетик (bottle roll)", 22, 30, { f: F(28, 800) });
      const Sr = [{ pts: S.pts.map((p) => [p.t, p.E]), c: "#e11d48", w: 4, dots: 6 }].concat(runs.filter((r) => r.id !== S.id).slice(0, 2).map((r, i) => ({ pts: r.pts, c: ["#2563eb", "#16a34a"][i], w: 2 })));
      gplot(c, 6, 54, 620, H - 60, Sr, { xr: [0, Math.max(24, +X.p.th)], yr: [0, 100], xl: "t, ц", yl: "Авалт, %", fs: 20 });
      const x0 = 640; rr(c, x0, 60, W - x0 - 12, H - 72, 14); c.fillStyle = "#f1f5f9"; c.fill();
      const rows = [["pH / HCN", `${nf(S.pH, 2)} / ${nf(100 * fHCN(S.pH), 1)} %`], ["NaCN", nf(S.C, 3) + " г/л"], ["DO", nf(S.DO, 1) + " мг/л"], ["Au уусмал", nf(S.Rsol, 3) + " мг/л"], ["Авалт", nf(extr(S), 1) + " %"], ["Үлдэгдэл", tails ? nf(tails.tailAu, 3) + " г/т" : "—"], ["NaCN зарц.", tails ? nf(tails.cnUsed, 2) + " кг/т" : "—"]];
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 14, 96 + i * 56, { f: F(21, 700), c: "#475569" }); txt(c, b, W - 20, 96 + i * 56, { f: F(22, 800), a: "right" }); });
    });
  }
  function startRoll() {
    if (evac) return X.note("Лабораторийг нүүлгэн шилжүүлсэн — «Эхнээс» дарж дахин эхэлнэ", true);
    if (S.t >= +X.p.th) return X.note("Уусгалтын хугацаа дууссан — шүүж, үлдэгдлийг шинжилнэ", true);
    if (S.pH < 10) X.note(`pH ${nf(S.pH, 1)} — HCN ${nf(100 * fHCN(S.pH), 0)} % хий болж ялгарна! Эхлээд шохойгоор 10.5–11 болго`, true);
    rolling = !rolling; X.act("roll", { on: rolling, n: rolling ? "Зогсоох" : "Эргэлдүүлэх" }); if (rolling) X.step(1);
  }

  const I = {
    title: "Гидрометаллурги: алтны хүдрийн цианидаар уусгах (bottle roll), чөлөөт цианидын титрлэлт, нүүрсэнд шингээлт (CIP)",
    goal: "Нунтагласан алтны хүдрийг эргэлдэх саванд <b>цианидын уусмалаар</b> уусгаж pH, чөлөөт NaCN, ууссан хүчилтөрөгчийг хянан уусмал дахь Au-ийг хугацаагаар хэмжиж <b>уусалтын кинетик, эцсийн авалт</b>, цианид/шохойн зарцуулалтыг тодорхойлох; нунтаглалтын нарийн, цианид идэгч (Cu, сульфид), тэсвэртэй (refractory) хүдрийн нөлөөг судлах; <b>идэвхжүүлсэн нүүрсэнд шингээлт</b>-ийн изотерм, кинетикээр CIP шатны тоог үнэлэх.",
    kit: ["Эргэлдүүлэгч тавцан, 2.5–5 л сав", "pH метр, шохой", "NaCN уусмал, AgNO₃ 0.01 М + роданин индикатор (чөлөөт CN титрлэлт)", "Ууссан O₂ хэмжигч", "Шүүх төхөөрөмж", "AAS (уусмалын Au)", "Идэвхжүүлсэн кокосын нүүрс 6 × 12 меш", "Галын шинжилгээ (хатуу үлдэгдэл)", "HCN мэдрэгч"],
    theory: "<p><b>Эльснер:</b> 4Au + 8NaCN + O₂ + 2H₂O → 4Na[Au(CN)₂] + 4NaOH. Хурдыг O₂ эсвэл CN⁻-ийн диффузи хязгаарлана (Хабаши): r = 2D<sub>CN</sub>D<sub>O₂</sub>[CN⁻][O₂]/(D<sub>CN</sub>[CN⁻] + 4D<sub>O₂</sub>[O₂]) → оновчтой [CN⁻]/[O₂] ≈ 6 (моль). Агаараар ханасан DO ≈ 8 мг/л (Монголын өндөрлөгт ≈ 6.5; T өсөхөд буурна).</p>" +
      "<p><b>pH 10.5–11</b> (шохой): HCN ⇌ H⁺ + CN⁻, pK<sub>a</sub> 9.2 → HCN-ийн хувь = 1/(1 + 10<sup>pH − 9.2</sup>) (pH 9.2-т 50 %, 11-д 1.6 %).</p>" +
      "<p><b>Кинетик:</b> R(t) = R<sub>∞</sub>·(1 − e<sup>−kt</sup>) эсвэл R = R<sub>∞</sub>·kt/(1 + kt); ердийн 24–48 ц, 40–50 % хатуу, NaCN 0.3–1 г/л. Уусмалаар авалт R % = Au<sub>уусм</sub>·V/(Au<sub>уусм</sub>·V + Au<sub>үлд</sub>·m)·100; тооцоолсон толгойн шалгалт.</p>" +
      "<p><b>Чөлөөт цианидын титрлэлт:</b> Ag⁺ + 2CN⁻ → Ag(CN)₂⁻; NaCN (г/л) = V<sub>AgNO₃</sub>·M·2·49.01/V<sub>дээж</sub>. Зарцуулалт кг/т = (нэмсэн − үлдсэн)/хүдрийн масс; цианид идэгч: зэсийн эрдэс (халькозин, малахит: ≈ 2.3–3 кг NaCN / кг ууссан Cu), пирротин (тиоцианат, O₂ идэгч). Нүүрслэг хүдэр ууссан алтыг шингээнэ (preg-robbing); тэсвэртэй: Au арсенопирит/пиритэд хаалттай → шарах/POX/BIOX/хэт нарийн нунтаглалтгүйгээр R<sub>∞</sub> 20–50 %.</p>" +
      "<p><b>Нүүрс:</b> Фрейндлих q = K·C<sup>n</sup> (сайн нүүрсэнд 1 мг/л-д K ≈ 8–12 кг Au/т); кинетик (Флеминг k–n): Δq = k·C·t<sup>n</sup>; CIP 5–7 эсрэг урсгалт шат, хаягдал уусмал &lt; 0.01 мг/л; элюаци (Задра/AARL) → электролиз. Саармагжуулалт INCO SO₂/агаар: CN⁻ + SO₂ + O₂ + H₂O → CNO⁻ + H₂SO₄ (Cu²⁺ катализатор); WAD CN &lt; 50 мг/л (ICMC), нөөц ус ≤ 0.07–0.2 мг/л.</p>",
    safety: "Цианид үхлийн хортой: pH-г заавал > 10.5 байлгах (HCN хий ялгарахаас), хүчилтэй хэзээ ч хольж болохгүй; сорох шүүгээ, HCN мэдрэгч, бээлий, нүүрний хамгаалалт; ганцаараа ажиллахгүй; антидотын иж бүрдэл, аюулгүй ажиллагааны сургалт; хаягдлыг саармагжуулах.",
    steps: ["Хүдрийг зорилтот нарийнд нунтаглаж зутан бэлтгэн pH-г шохойгоор 10.5–11 болгоно", "NaCN нэмж эргэлдүүлж эхэлнэ", "2, 4, 8, 24, 48 цагт уусмалын дээж авч Au (AAS), чөлөөт CN (титрлэлт), pH, DO-г хэмжиж нөхөн тохируулна", "Төгсгөлд шүүж хатуу үлдэгдлийг шинжилнэ", "Авалт, кинетик, урвалжийн зарцуулалтыг тооцоолно", "Уусмалд нүүрс нэмж шингээлтийн изотерм, кинетикийг тодорхойлно"],
    params: [
      { k: "ore", n: "Хүдэр", opts: Object.entries(OR).map(([k, v]) => [k, v.n]), v: "ox" },
      { k: "p80", n: "Нунтаглалт P80", u: "мкм", min: 38, max: 212, step: 1, v: 75 },
      { k: "cn", n: "NaCN", u: "г/л", min: 0.1, max: 3, step: 0.05, v: 0.75 },
      { k: "pH", n: "pH (шохойгоор)", u: "", min: 8.5, max: 12, step: 0.1, v: 10.5 },
      { k: "sol", n: "Хатуугийн хувь", u: "%", min: 30, max: 55, step: 1, v: 40 },
      { k: "aer", n: "Агааржуулалт", opts: [["none", "Байхгүй"], ["air", "Агаар"], ["o2", "Цэвэр O₂"]], v: "air" },
      { k: "T", n: "Температур", u: "°C", min: 5, max: 40, step: 1, v: 20 },
      { k: "th", n: "Уусгах хугацаа", u: "ц", min: 2, max: 72, step: 1, v: 24 },
      { k: "carb", n: "Идэвхжүүлсэн нүүрс (CIL)", u: "г/л", min: 0, max: 50, step: 1, v: 0 },
      { k: "pre", n: "Урьдчилсан боловсруулалт", opts: [["none", "Байхгүй"], ["roast", "Шарах"], ["ufg", "Хэт нарийн нунтаглалт"]], v: "none" },
      CHV(X, [["kin", "Уусалтын кинетик"], ["iso", "Шингээлтийн изотерм (lg–lg)"], ["ads", "Нүүрсэнд шингээлт – хугацаа"]], "kin"),
    ],
    actions: [{ k: "cond", n: "pH тохируулах (шохой)", icon: "flask" }, { k: "addcn", n: "Цианид нэмэх", icon: "drop" }, { k: "roll", n: "Эргэлдүүлэх", pri: true, icon: "play" }, { k: "samp", n: "Дээж авч шинжлэх (AAS + титр)", icon: "search" }, { k: "top", n: "Урвалж нөхөх", icon: "plus" }, { k: "filt", n: "Шүүж үлдэгдэл шинжлэх", icon: "check" }, { k: "carb", n: "Нүүрс нэмэх / изотерм", icon: "bolt" }, { k: "rec", n: "Бичих", icon: "plus" }],
    chart: { x: "Хугацаа, ц", y: "Au-ийн уусалт, %", type: "both", series: [{ n: "Одоогийн" }] },
    cols: ["t, ц", "pH", "NaCN, г/л", "DO, мг/л", "Au уусмал, мг/л", "Авалт, %"],
    view: { pos: [0.4, 5.6, 12.6], target: [0.0, 1.8, 0] },
    reset() { S = newState(); seed = newSeed(); nMeas = 0; rolling = false; st = "idle"; tails = null; iso = null; titr = null; nextS = 0; evac = false; runs = runs.slice(0, 2); X.act("roll", { on: false, n: "Эргэлдүүлэх" }); bottles[1].pulp.material.color.copy(X.col(ore().col)); setChart(); drawBoard(); X.result(null); X.step(0); },
    onParam(k) {
      if (k === "chv") return setChart();
      if (S.t === 0 && !S.pts.length) { S = newState(); bottles[1].pulp.material.color.copy(X.col(ore().col)); }
      else if (k === "carb") X.note("Нүүрсийг «Нүүрс нэмэх» товчоор нэмнэ");
      else if (k !== "th") X.note("Шинэ нөхцөлөөр туршихын тулд «Эхнээс» дарна");
      setChart(); drawBoard();
    },
    onAction(k) {
      if (st !== "idle" && k !== "roll") return X.note("Ажил дуусахыг хүлээнэ үү", true);
      if (k === "roll") return startRoll();
      if (evac) return X.note("Нүүлгэн шилжүүлсэн — «Эхнээс»", true);
      if (k === "cond") { const add = Math.max(0, ore().buf * (+X.p.pH - S.pH)); S.limeKg += add; S.pH = +X.p.pH; X.note(`Шохой +${nf(add, 2)} кг/т → pH ${nf(S.pH, 1)}`); X.step(0); }
      else if (k === "addcn") { if (S.pH < 10) return X.note("pH < 10 үед цианид нэмэхийг хориглоно (HCN!) — эхлээд шохойгоор тохируул", true); const add = Math.max(0, +X.p.cn - S.C); S.C += add; S.cnAdd += add; X.note(`NaCN +${nf(add, 2)} г/л → ${nf(S.C, 2)} г/л`); }
      else if (k === "samp") { if (!S.t) return X.note("Уусгалт эхлээгүй", true); st = "titr"; tq = 0; sample(false); }
      else if (k === "top") { const a = Math.max(0, +X.p.cn - S.C), l = Math.max(0, ore().buf * (+X.p.pH - S.pH)); S.C += a; S.cnAdd += a; S.limeKg += l; S.pH = Math.max(S.pH, +X.p.pH); X.note(`Нөхөв: NaCN +${nf(a, 2)} г/л, шохой +${nf(l, 2)} кг/т`); }
      else if (k === "filt") filterTails();
      else if (k === "carb") { if (+X.p.carb > 0 && S.t > 0 && !tails) { S.cc = +X.p.carb; X.note(`${X.p.carb} г/л нүүрс нэмлээ (CIL)`); } else isotherm(); }
      else if (k === "rec") { if (!tails) return X.note("Эхлээд шүүж үлдэгдлийг шинжилнэ", true); X.row([`Дүн: ${ore().n.split(" (")[0]}`, `P80 ${X.p.p80}`, `NaCN ${nf(tails.cnUsed, 2)} кг/т`, `шохой ${nf(tails.limeT, 2)}`, `үлд. ${nf(tails.tailAu, 3)} г/т`, +tails.E.toFixed(1)]); }
    },
    tick(dt, t) {
      if (rolling) {
        const dh = dt * 8, tEnd = +X.p.th; stepSim(S, Math.min(dh, tEnd - S.t)); S.ads.push([+S.t.toFixed(2), S.Rsol, S.q]); if (S.ads.length > 400) S.ads.shift();
        bottles.forEach((b) => (b.g.rotation.z += dt * 3)); rollers.forEach((r) => (r.rotation.x += dt * 6));
        while (nextS < SCHED.length && S.t >= SCHED[nextS] - 1e-6) { if (SCHED[nextS] <= tEnd) sample(true); nextS++; }
        if (S.hcn > 10) { rolling = false; evac = true; X.act("roll", { on: false, n: "Эргэлдүүлэх" }); X.note(`HCN ${nf(S.hcn, 0)} ppm — ДОХИО! Лабораторийг нүүлгэн шилжүүллээ`, true); X.result("<b>Осол:</b> pH буурч HCN хий ялгарлаа. Цианидтай ажиллахдаа pH-г үргэлж 10.5-аас дээш барина. «Эхнээс» дарж дахин эхэлнэ."); }
        if (S.t >= tEnd - 1e-6) { rolling = false; X.act("roll", { on: false, n: "Эргэлдүүлэх" }); if (!S.pts.length || S.pts[S.pts.length - 1].t < S.t - 0.01) sample(true); X.note(`${tEnd} ц уусгалт дууслаа — шүүж үлдэгдлийг шинжилнэ`); }
        if (Math.floor(t * 2) % 2 === 0) plot();
      }
      if (st === "titr") { tq += dt; const u = clamp(tq / 2, 0, 1), V = titr ? titr.V : 0; bur.setLevel(0.9 - 0.8 * u * Math.min(1, V / 25)); fl.setColor(u < 0.92 ? "#fde68a" : "#f9a8a8", 0.8); if (tq > 2.4) { st = "idle"; bur.setLevel(0.9); fl.setColor("#fde68a", 0.8); } }
      led.material.color.copy(X.col(S.hcn > 4.7 ? "#dc2626" : "#16a34a")); led.material.emissive.copy(X.col(S.hcn > 4.7 ? "#dc2626" : "#16a34a"));
      vf.setLevel(clamp(0.1 + S.Rsol * 0.2, 0.1, 0.6)); flame.set(st === "titr" || rolling ? 1 : 0.6);
      setS(hcn.scr, [`${nf(S.hcn, 1)} ppm`]); setS(phm.scr, [`pH ${nf(S.pH, 2)}`, `DO ${nf(S.DO, 1)}`]); setS(aas.scr, [`Au ${nf(S.Rsol, 3)} мг/л`]);
      setL(lblR, `${nf(S.t, 1)} / ${X.p.th} ц · авалт ${nf(extr(S), 1)} %${evac ? " · НҮҮЛГЭСЭН" : ""}`); setL(lblH, S.hcn > 4.7 ? "HCN ДОХИО!" : "");
    },
    read() {
      const o = ore(), k = fitK(), sr = solRatio();
      return [["pH / HCN хувь", `${nf(S.pH, 2)} / ${nf(100 * fHCN(S.pH), 2)} %`], ["Чөлөөт NaCN", nf(S.C, 3), "г/л"], ["DO", nf(S.DO, 2), "мг/л"], ["Au уусмалд", nf(S.Rsol, 3), "мг/л"], ["Уусалт", nf(extr(S), 1), "%"], ["k / R∞ (тааруулсан)", k ? `${nf(k.k, 3)} 1/ц / ${nf(k.Ri, 1)} %` : "—"],
        ["Толгой: тооц. / шинж.", tails ? `${nf(tails.headC, 2)} / ${nf(tails.headA, 2)}` : `— / ${o.Au}`, "г/т"], ["NaCN / шохой зарц.", `${nf((S.cnAdd - S.C) / sr, 2)} / ${nf(S.limeKg, 2)}`, "кг/т"], ["Нүүрсэн дээрх Au", S.cc > 0 ? nf(S.q, 0) : "—", S.cc > 0 ? "г/т" : ""],
        ["CIP шатны тоо", iso ? String(iso.N) : "—"], ["Үлдэгдэл Au", tails ? nf(tails.tailAu, 3) : "—", tails ? "г/т" : ""], ["HCN", `${nf(S.hcn, 1)} ppm ${S.hcn > 10 ? "— нүүлгэх!" : S.hcn > 4.7 ? "— ДОХИО" : "(хэвийн)"}`], ["Бюретка AgNO₃", titr ? nf(titr.V, 2) : "—", titr ? "мл" : ""]];
    },
    busy: () => rolling || st !== "idle",
    snap: () => ({ seed, nMeas, S, runs, tails, iso, evac, nextS }),
    load(s) { if (!s) return; seed = +s.seed || seed; nMeas = +s.nMeas || 0; if (s.S) S = Object.assign(newState(), s.S); runs = s.runs || []; tails = s.tails || null; iso = s.iso || null; evac = !!s.evac; nextS = +s.nextS || 0; rolling = false; st = "idle"; X.act("roll", { on: false, n: "Эргэлдүүлэх" }); setChart(); drawBoard(); },
  };
  return I;
};

/* ======================= conc — баяжмалын чанар, NSR ======================= */
MP.conc = (X) => {
  const OZ = 31.1035, LB = 2204.62, AU = 2400, AG = 28; // үнэ — жишээ ($/унц)
  // gr: агуулга–авалтын муруй ε(β) = emax − k·max(0, β − b0)^p ; head — хүдрийн агуулга
  const CN = {
    cu: { n: "Зэсийн баяжмал (23 % Cu, Эрдэнэт маягийн)", t: "cu", el: "Cu", b: 23, Au: 1.5, Ag: 60, As: 0.05, F: 150, ZP: 1.5, FMP: 11.2, head: 0.55, gr: [92, 18, 0.06, 2.2], c: "#3b3328" },
    cuau: { n: "Зэс-алтны баяжмал (28 % Cu, 12 г/т Au, As 0.3 %)", t: "cu", el: "Cu", b: 28, Au: 12, Ag: 70, As: 0.3, F: 200, ZP: 1.0, FMP: 10.5, head: 0.6, gr: [90, 22, 0.08, 2.1], c: "#4a3b22" },
    mo: { n: "Молибдений баяжмал (Mo 47 %)", t: "mo", el: "Mo", b: 47, Cu: 0.4, As: 0.02, F: 100, ZP: 0.2, FMP: 12.0, head: 0.02, price: 44000, c: "#4b5563" },
    zn: { n: "Цайрын баяжмал (50 % Zn)", t: "zn", el: "Zn", b: 50, As: 0.1, F: 250, ZP: 2.0, FMP: 9.5, head: 4.0, price: 2700, c: "#57534e" },
    fl: { n: "Жоншны баяжмал ФФ-95", t: "fl", el: "CaF₂", b: 95, As: 0.0, F: 0, ZP: 0.1, FMP: 13.0, head: 35, price: 380, c: "#e9e5f5" },
    fe: { n: "Төмрийн хүдрийн баяжмал (Fe 65 %)", t: "fe", el: "Fe", b: 65, As: 0.01, F: 0, ZP: 0.05, FMP: 10.0, head: 32, price: 100, c: "#1f2328" },
    coal: { n: "Коксжих нүүрс (үнс 10 %)", t: "coal", el: "үнс", b: 10, As: 0, F: 0, ZP: 0, FMP: 14.0, head: 22, price: 200, c: "#0c0a09" },
  };
  const cn = () => CN[X.p.conc] || CN.cu, isCu = () => cn().t === "cu";

  /* ---- 3D ---- */
  const heapM = own(X, "#3b3328", { r: 0.92, flat: true }), heap = new T.Mesh(new T.ConeGeometry(1.4, 1.1, 14, 2), heapM); heap.position.set(-4.6, 0.55, -0.6); X.g.add(heap); X.tag(heap, "Баяжмалын багц (жишээ нь 5000 т) — стандартын дагуу хэсэгчилсэн дээж авна");
  [-6.6, -6.0, -6.3].forEach((x, i) => { const s = X.rbox(0.7, 0.75, 0.7, 0.14, "#f1f5f9", { r: 0.8 }); X.add(s, x, i === 2 ? 0.75 : 0, i === 2 ? 0.2 : 0.2 - (i ? 0 : 0.8)); X.tag(s, "Тонн уут (big bag)"); });
  const aug = new T.Group(); X.add(aug, -4.0, 1.7, 0.4); const ash = X.cyl(0.05, 0.05, 1.8, "#9ca3af", { m: 0.8 }); ash.position.y = -1.6; aug.add(ash);
  const hp = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6 * TAU; hp.push([Math.cos(a) * 0.12, -1.6 + i / 40 * 0.9, Math.sin(a) * 0.12]); } aug.add(X.tube(hp, 0.02, "#6b7280", { seg: 120 })); X.tag(aug, "Дээж авах өрөм (auger)");
  const oven = meter(X, 1.6, 1.4, 1.2, "105 °C", { bg: "#1c0a00", fg: "#fb923c" }); X.add(oven.g, -2.4, 0, -1.3); X.tag(oven.g, "Хатаах шүүгээ 105 °C");
  const bal = meter(X, 1.1, 0.42, 1.0, ""); X.add(bal.g, -2.2, 0, 1.4); X.tag(bal.g, "Жин 0.01 г");
  // урсах ширээ
  const ft = new T.Group(); X.add(ft, 0.0, 0, 0.6);
  ft.add(X.box(1.1, 0.7, 1.1, "#475569", { m: 0.4 }));
  const disc = X.cyl(0.75, 0.75, 0.06, "#b08d57", { m: 0.85, r: 0.3, seg: 40 }); disc.position.y = 0.7; ft.add(disc);
  const coneG = new T.CylinderGeometry(0.35, 0.5, 0.6, 28, 1), coneM = own(X, "#3b3328", { r: 0.85 }), cone = new T.Mesh(coneG, coneM); cone.position.y = 0.76 + 0.3; ft.add(cone);
  const cam = X.box(0.5, 0.2, 0.2, "#334155"); cam.position.set(0, 0.25, 0.6); ft.add(cam);
  const tamp = new T.Group(); tamp.position.set(0.9, 0.76, 0.4); ft.add(tamp); const tr = X.cyl(0.03, 0.03, 1.0, "#9ca3af", { m: 0.8 }); tamp.add(tr); const td = X.cyl(0.14, 0.14, 0.06, "#6b7280", { m: 0.8 }); tamp.add(td);
  X.tag(disc, "Урсах ширээ (IMSBC flow table): 50 цохилтын дараах конусын тархалт"); X.tag(tamp, "Дагтаршуулагч (tamper)");
  // титрлэлт
  const stnd = X.stand(4.4); X.add(stnd.g, 3.4, 0, 1.6);
  const bur = X.vessel("burette", { r: 0.07, h: 3.0, color: "#f8fafc", level: 0.95, op: 0.5, marks: 25 }); stnd.clamp(3.5, 1.05).add(bur.g); bur.g.position.y = -1.6;
  const fl = X.vessel("flask", { r: 0.45, h: 1.1, color: "#92400e", level: 0.35, op: 0.85 }); X.add(fl.g, 3.4, 0.22, 1.6);
  X.tag(bur.g, "Бюретка: Na₂S₂O₃ 0.1 М"); X.tag(fl.g, "Колб: Cu²⁺ + KI → CuI + I₂ (бор), цардуул (хөх) → цөцгий өнгө (төгсгөл)");
  const xrf = X.device({ w: 1.5, h: 1.0, d: 1.2, color: "#e2e8f0", screen: { w: 1.1, h: 0.4, y: 0.75, bg: "#0b1020", fg: "#a5f3fc", px: 360 }, label: "XRF", labelY: 0.25 }); X.add(xrf.g, 5.0, 0, 0.5, -0.35); X.tag(xrf.g, "XRF анализатор (As, F, Zn, Pb, Hg, Bi, Sb) — цацрагийн хамгаалалттай");
  const sheet = X.screen(1.8, 2.2, { px: 450, bg: "#fffbeb" }); X.add(sheet.mesh, 5.6, 1.4, -0.8, -0.5); X.tag(sheet.mesh, "Баяжмал худалдах гэрээний нөхцөл (жишээ)");
  const wg = wagon(X); X.add(wg, 6.0, 0, 1.6, -0.4); X.tag(wg, "Төмөр замын вагон — далайд гарцгүй орны тээврийн зардал");
  const bd = board(X, 4.4, 2.8, { px: 1150, y: 1.0 }); X.add(bd.g, 0.6, 0, -2.85, -0.03); X.tag(bd.g, "NSR – баяжмалын агуулга");
  const lblF = X.label("", [0, 2.0, 0.6], { cls: "big" }), lblT = X.label("", [3.4, 1.7, 2.1]);
  shadow(X.g);

  /* ---- эдийн засаг ---- */
  const lvl = () => ({ As: +X.p.As, F: +X.p.Fp, ZP: +X.p.ZP });
  function epsOf(b) { const c = cn(); if (!c.gr) return 90; const [em, b0, k, p] = c.gr; return clamp(em - k * Math.pow(Math.max(0, b - b0), p), 30, 99); }
  function nsr(b, mo, L) {
    const c = cn(), it = [], fr = +X.p.frt / (1 - mo / 100); let gross = 0;
    if (c.t === "cu") {
      const gAu = c.Au * b / c.b, gAg = c.Ag * b / c.b, pay = Math.min(b - 1, 0.965 * b), cuT = pay / 100, cuV = cuT * +X.p.price; gross += cuV; it.push(["Төлбөрт Cu", `${nf(b, 2)} %`, "min(β − 1, 96.5 %β)", `${nf(pay, 2)} %`, cuV]);
      const auP = gAu >= 10 ? 0.97 : gAu >= 5 ? 0.95 : gAu > 1 ? 0.9 : 0, auV = gAu * auP / OZ * AU; gross += auV; it.push(["Төлбөрт Au", `${nf(gAu, 2)} г/т`, "> 1 г/т", `${nf(auP * 100, 0)} %`, auV]);
      const agP = gAg > 30 ? 0.9 : 0, agV = gAg * agP / OZ * AG; gross += agV; it.push(["Төлбөрт Ag", `${nf(gAg, 1)} г/т`, "> 30 г/т", `${nf(agP * 100, 0)} %`, agV]);
      it.push(["TC", "—", "$/dmt", "боловсруулалт", -+X.p.tc]); it.push(["RC Cu", "—", "¢/lb төлбөрт Cu", `${X.p.rc} ¢/lb`, -cuT * LB * +X.p.rc / 100]); it.push(["RC Au/Ag", "—", "$5/унц, $0.4/унц", "", -(gAu * auP / OZ * 5 + gAg * agP / OZ * 0.4)]);
    } else if (c.t === "mo") { const v = b / 100 * 0.99 * c.price; gross += v; it.push(["Төлбөрт Mo (99 %)", `${b} %`, "жишээ", "", v]); it.push(["Шаралт (roasting)", "—", "$1.5/lb Mo", "", -b / 100 * LB * 1.5]); if (c.Cu > 0.5) it.push(["Cu торгууль", `${c.Cu} %`, "≤ 0.5 %", "", -20]); }
    else if (c.t === "zn") { const pay = Math.min(0.85 * b, b - 8), v = pay / 100 * c.price; gross += v; it.push(["Төлбөрт Zn", `${b} %`, "min(85 %, β − 8)", `${nf(pay, 1)} %`, v]); it.push(["TC", "—", "$/dmt (жишээ)", "", -250]); }
    else if (c.t === "fl") { const v = c.price + (b - 95) * 25; gross += v; it.push(["Жонш CaF₂", `${b} %`, "хүчлийн зэрэг ≥ 97 %", b >= 97 ? "хүчлийн" : "металлургийн", v]); }
    else if (c.t === "fe") { const v = c.price + (b - 62) * 3; gross += v; it.push(["Fe (62 % индекс ± 3$/1 %)", `${b} %`, "≥ 62 %", "", v]); }
    else { const v = c.price - 6 * (b - 10.5); gross += v; it.push(["Коксжих нүүрс (үнс)", `${b} %`, "≤ 10.5 % үнс", "", v]); }
    const pen = [];
    if (L.As > 0.2) pen.push(["As торгууль", `${nf(L.As, 2)} %`, "> 0.2 % (татгалзах > 0.5 %)", `${nf((L.As - 0.2) / 0.1, 1)} × 0.1 %`, -2.5 * (L.As - 0.2) / 0.1]);
    if (L.F > 300) pen.push(["F торгууль", `${nf(L.F, 0)} ppm`, "> 300 ppm", "", -1.5 * (L.F - 300) / 100]);
    if (L.ZP > 3) pen.push(["Zn + Pb торгууль", `${nf(L.ZP, 1)} %`, "> 3 %", "", -2.0 * (L.ZP - 3)]);
    it.push(...pen); it.push(["Тээвэр (төмөр зам + боомт)", `${nf(mo, 1)} % чийг`, "$/wmt → $/dmt", `${X.p.frt} $/wmt`, -fr]); it.push(["Даатгал, алдагдал 0.5 %", "", "", "", -0.005 * gross]);
    const N = it.reduce((s, q) => s + q[4], 0), eps = epsOf(b), perOre = N * (eps / 100) * c.head / b;
    return { it, gross, N, eps, perOre, reject: L.As > 0.5 };
  }
  function optimum() { if (!isCu()) return null; let best = null; for (let b = 18; b <= 32.001; b += 0.25) { const r = nsr(b, +X.p.mo, lvl()); if (!best || r.perOre > best.r.perOre) best = { b, r }; } return best; }

  /* ---- төлөв ---- */
  let seed = newSeed(), nMeas = 0, st = "idle", tq = 0, inc = 0, moist = null, flow = [], wFT = null, fmp = null, titV = 0, titr = [], xrfR = null, NR = null, holding = false, aTq = 0;
  const R = () => rng(seed + 7919 * (++nMeas));
  const Veq = () => +X.p.ms * (isCu() ? cn().b : 0.4) * 1000 / (100 * 63.546 * +X.p.M);
  function setChart() {
    X.bars(null);
    if (X.p.chv === "flow") X.chartCfg({ x: "Чийг, %", y: "Конусын тархалт, мм", type: "both", xr: null, yr: null, series: [{ n: "Тархалт", c: "#b45309" }], lines: fmp ? [{ x: fmp, n: "FMP", c: "#e11d48" }, { x: 0.9 * fmp, n: "TML", c: "#2563eb" }] : [] });
    else if (X.p.chv === "bars") { X.chartCfg({ x: "", y: "$/dmt", type: "line", series: [{ n: "" }] }); }
    else X.chartCfg({ x: "Баяжмалын агуулга β, % Cu", y: "NSR, $/т хүдэр · авалт ε, %", type: "both", xr: [18, 32], yr: null, series: [{ n: "NSR, $/т хүдэр", c: "#16a34a" }, { n: "Авалт ε, %", c: "#2563eb" }, { n: "Ажлын цэг", c: "#e11d48" }], lines: [] });
    plot();
  }
  function plot() {
    if (X.p.chv === "flow") { X.plotSet(0, flow.map((f) => [f.w, f.d])); return; }
    if (X.p.chv === "bars") { const r = NR || nsr(isCu() ? +X.p.beta : cn().b, +X.p.mo, lvl()); X.bars(r.it.filter((q) => Math.abs(q[4]) > 0.01).map((q) => [q[0].split(" (")[0], +q[4].toFixed(1), q[4] >= 0 ? "#16a34a" : "#e11d48"])); return; }
    if (!isCu()) { X.plotSet(0, []); X.plotSet(1, []); X.plotSet(2, []); return; }
    const pts = []; for (let b = 18; b <= 32.001; b += 0.5) { const r = nsr(b, +X.p.mo, lvl()); pts.push([b, r]); }
    X.plotSet(0, pts.map(([b, r]) => [b, +r.perOre.toFixed(2)])); X.plotSet(1, pts.map(([b, r]) => [b, +r.eps.toFixed(1)])); const cur = nsr(+X.p.beta, +X.p.mo, lvl()); X.plotSet(2, [[+X.p.beta, +cur.perOre.toFixed(2)]]);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      const k = cn(); txt(c, isCu() ? "1 т хүдрийн NSR – баяжмалын агуулга" : `${k.n}: NSR задаргаа`, 22, 30, { f: F(26, 800) });
      if (isCu()) { const pts = []; for (let b = 18; b <= 32.001; b += 0.5) pts.push([b, nsr(b, +X.p.mo, lvl())]); const o = optimum();
        gplot(c, 6, 54, 640, H - 60, [{ pts: pts.map(([b, r]) => [b, r.perOre]), c: "#16a34a", w: 4 }], { xr: [18, 32], xl: "β, % Cu", yl: "NSR, $/т хүдэр", fs: 20, lines: o ? [{ x: o.b, c: "#e11d48", n: "оновчтой" }] : [] }); }
      else { const r = nsr(k.b, +X.p.mo, lvl()), vals = r.it.map((q) => q[4]), mx = Math.max(...vals.map(Math.abs), 1); r.it.forEach((q, i) => { const y = 70 + i * 40, w = Math.abs(q[4]) / mx * 300; c.fillStyle = q[4] >= 0 ? "#16a34a" : "#e11d48"; c.fillRect(330, y, w, 26); txt(c, q[0].split(" (")[0], 20, y + 13, { f: F(18, 700) }); txt(c, nf(q[4], 1), 340 + w, y + 13, { f: F(18, 800) }); }); }
      const x0 = 660; rr(c, x0, 60, W - x0 - 12, H - 72, 14); c.fillStyle = "#f1f5f9"; c.fill(); const r = NR || nsr(isCu() ? +X.p.beta : k.b, +X.p.mo, lvl());
      const rows = [["Чийг", moist != null ? nf(moist, 2) + " %" : "—"], ["FMP / TML", fmp ? `${nf(fmp, 1)} / ${nf(0.9 * fmp, 1)} %` : "—"], ["Тээвэрлэх", fmp ? ((moist ?? +X.p.mo) < 0.9 * fmp ? "болно" : "БОЛОХГҮЙ") : "—"], [`${k.el} (титр)`, titr.length ? nf(titr[titr.length - 1], 2) + " %" : "—"], ["NSR/dmt", nf(r.N, 0) + " $"], ["NSR/т хүдэр", nf(r.perOre, 2) + " $"]];
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 14, 96 + i * 58, { f: F(21, 700), c: "#475569" }); txt(c, b, W - 20, 96 + i * 58, { f: F(22, 800), a: "right", c: b === "БОЛОХГҮЙ" ? "#dc2626" : "#0f172a" }); });
    });
    sheet.set((c, W, H) => { const k = cn(); txt(c, "ГЭРЭЭНИЙ НӨХЦӨЛ (жишээ)", W / 2, 30, { f: F(22, 800), a: "center" }); const L = isCu() ? [`Cu үнэ: ${X.p.price} $/т`, "Төлбөрт Cu: min(β−1, 96.5 %)", `Au ${AU} $/унц: 90–97 % (>1 г/т)`, `Ag ${AG} $/унц: 90 % (>30 г/т)`, `TC ${X.p.tc} $/dmt, RC ${X.p.rc} ¢/lb`, "As > 0.2 %: 2.5 $/0.1 %", "F > 300 ppm: 1.5 $/100 ppm", "Zn+Pb > 3 %: 2 $/1 %", "Татгалзах: As > 0.5 %", `Тээвэр ${X.p.frt} $/wmt`] : [k.n, `Үнэ (жишээ): ${k.price} $`, "As > 0.2 %, F > 300 ppm", `Тээвэр ${X.p.frt} $/wmt`];
      L.forEach((s, i) => txt(c, s, 18, 74 + i * 38, { f: F(17, 600) })); });
  }
  function flowStep() {
    if (wFT == null) { wFT = Math.max(4, (moist ?? +X.p.mo) - 3); flow = []; }
    const r = R(), f = cn().FMP + 0.35 * rng(seed + 17).g(), w = wFT, plastic = w >= f, d = 100 + 0.8 * (w - (f - 6)) + (plastic ? 14 + 9 * (w - f) : 0) + 0.4 * r.g();
    flow.push({ w: +w.toFixed(2), d: +d.toFixed(1), plastic }); wFT += 0.5; st = "flow"; tq = 0; X.step(2);
    if (plastic && fmp == null) { fmp = (flow.length > 1 ? (flow[flow.length - 2].w + w) / 2 : w); X.note(`Пластик урсалт эхэллээ: FMP ≈ ${nf(fmp, 2)} %, TML = 0.9·FMP = ${nf(0.9 * fmp, 2)} %`); setChart(); }
    else X.note(`${nf(w, 1)} % чийг: 50 цохилтын дараах тархалт ${nf(d, 1)} мм${plastic ? " (пластик)" : ""}`);
    plot(); drawBoard();
  }
  function doXrf() { const r = R(), L = lvl(); xrfR = { As: Math.max(0, L.As * (1 + 0.04 * r.g())), F: Math.max(0, L.F * (1 + 0.06 * r.g())), ZP: Math.max(0, L.ZP * (1 + 0.03 * r.g())) }; st = "xrf"; tq = 0; X.step(4);
    X.row(["As", `${nf(xrfR.As, 3)} %`, "0.2 % (татгалзах 0.5 %)", xrfR.As > 0.5 ? "ТАТГАЛЗАХ" : xrfR.As > 0.2 ? "торгууль" : "OK", xrfR.As > 0.2 ? +(-2.5 * (xrfR.As - 0.2) / 0.1).toFixed(2) : 0]);
    X.row(["F", `${nf(xrfR.F, 0)} ppm`, "300 ppm", xrfR.F > 300 ? "торгууль" : "OK", xrfR.F > 300 ? +(-1.5 * (xrfR.F - 300) / 100).toFixed(2) : 0]);
    X.row(["Zn + Pb", `${nf(xrfR.ZP, 2)} %`, "3 %", xrfR.ZP > 3 ? "торгууль" : "OK", xrfR.ZP > 3 ? +(-2 * (xrfR.ZP - 3)).toFixed(2) : 0]); X.sync(); }
  function compute() {
    const b = titr.length ? titr.reduce((a, q) => a + q, 0) / titr.length : (isCu() ? +X.p.beta : cn().b), mo = moist ?? +X.p.mo, L = xrfR || lvl(); NR = nsr(isCu() ? b : cn().b, mo, L); X.step(5);
    NR.it.forEach((q) => X.row([q[0], q[1], q[2], q[3], +q[4].toFixed(2)])); X.row(["NSR", `${nf(NR.N, 1)} $/dmt`, `ε ${nf(NR.eps, 1)} %`, `${nf(NR.perOre, 2)} $/т хүдэр`, +NR.N.toFixed(2)]);
    const o = optimum(), shipOK = fmp ? mo < 0.9 * fmp : null;
    X.result(`NSR = Σ төлбөрт металл × үнэ − TC − RC − торгууль − тээвэр − даатгал = <b>${nf(NR.N, 1)} $/dmt</b> (бохир ${nf(NR.gross, 1)} $); 1 т хүдэрт <b>${nf(NR.perOre, 2)} $</b> (ε·α/β = ${nf(NR.eps, 1)} %·${cn().head}/${nf(isCu() ? b : cn().b, 2)}). ` +
      (NR.reject ? "<b>As &gt; 0.5 % — зарим зах зээл хүлээн авахгүй!</b> " : "") + (shipOK === false ? `<b>Чийг ${nf(mo, 1)} % ≥ TML ${nf(0.9 * fmp, 1)} % — тээвэрлэхийг хориглоно</b> (вагон, хөлөгт шингэрнэ); хатаах/шүүх. ` : shipOK ? `Чийг TML-ээс бага — тээвэрлэж болно. ` : "") +
      (o ? `Оновчтой агуулга ≈ <b>${nf(o.b, 1)} % Cu</b> (${nf(o.r.perOre, 2)} $/т хүдэр). ` : "") + "Фабрикт баяжмалын тонноор бус, төлбөрт металлаас суутгал хассанаар төлдөг: оновчтой агуулга бол эдийн засгийн оновч, далайд гарцгүй үйлдвэрлэгчид тээвэр ба торгуулийн элемент нь авалтын нэг хувиас ч их нөлөөтэй.");
    plot(); drawBoard(); X.sync();
  }

  const I = {
    title: "Баяжмалын чанарын шинжилгээ: чийг, тээвэрлэх чийгийн хязгаар (TML), үндсэн металлын агуулга, хортой хольц, хайлуулах үйлдвэрийн тооцоо (NSR)",
    goal: "Баяжмалын багцаас стандартын дагуу дээж авч <b>чийг</b>, урсах чийгийн цэгээр <b>TML</b>-ийг тодорхойлох; зэсийн агуулгыг <b>иодометрийн титрлэлт</b>-ээр, хольц (As, F, Zn, Pb)-ыг XRF-ээр хэмжих; төлбөрт металл, боловсруулалтын төлбөр (TC/RC), торгууль, тээврийн зардлаар <b>1 тонн баяжмалын цэвэр орлого (NSR)</b>-ыг тооцоолж, агуулга–авалтын сонголт орлогод хэрхэн нөлөөлөхийг үнэлэх; нүүрс, төмрийн хүдэр, жоншны баяжмалын чанарын үзүүлэлттэй танилцах.",
    kit: ["Дээж авах хүрз/өрөм, хуваагч", "Хатаах шүүгээ 105 °C, жин", "Урсах ширээ (flow table, IMSBC), хэв, дагтаршуулагч", "Бюретка, Na₂S₂O₃ 0.1 М, KI, цардуул, NH₄HF₂", "XRF анализатор", "Баяжмал худалдах гэрээний нөхцөлийн хүснэгт", "Тооцоолуур"],
    theory: "<p><b>Чийг</b> % = (m<sub>нойтон</sub> − m<sub>хуурай</sub>)/m<sub>нойтон</sub>·100. <b>Урсах ширээ:</b> FMP — дагтаршуулсан конус 50 цохилтын дараа пластик урсалт үзүүлэх чийг; <b>TML = 0.9·FMP</b>; ачааны чийг TML-ээс бага байх ёстой (хөлөг, вагонд шингэрэх аюул); зэсийн баяжмалын чийг ердийн 8–10 %, TML 9–12 %.</p>" +
      "<p><b>Иодометр:</b> 2Cu²⁺ + 4I⁻ → 2CuI + I₂; I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻; <b>%Cu = V·M·63.546·100/(1000·m)</b> (Fe³⁺-ийг фторидоор далдална; цардуулыг төгсгөлийн ойролцоо нэмнэ).</p>" +
      "<p><b>Төлбөр:</b> төлбөрт Cu = min(β − 1 нэгж, 96.5 %·β); Au 1 г/т-ээс дээш 90–97 %; Ag 30 г/т-ээс дээш 90 %. TC ($/dmt, жишээ нь 60–90), RC (¢/lb төлбөрт Cu, жишээ нь 6–9); торгууль: As &gt; 0.2 % → 0.1 % тутамд 2–3 $; F &gt; 300 ppm; Hg, Bi, Sb, Zn + Pb &gt; 3–4 %; татгалзах хязгаар (жишээ нь зарим зах зээлд As &gt; 0.5 %).</p>" +
      "<p><b>NSR/dmt</b> = Σ төлбөрт металл × үнэ − TC − RC·төлбөрт lb − торгууль − тээвэр − даатгал/алдагдал; 1 т хүдэрт NSR = NSR/dmt × (ε·α/β). Өндөр агуулга нэгж металлд ногдох тээвэр/TC-г бууруулах ч авалтыг алдуулна → оновчтой агуулга. Багцын дээжлэлтийн нарийвчлал (ISO 12743): хэсэгчилсэн дээжийн тоо n ≥ f(багцын масс), чийгийн дээжийг битүүмжилнэ.</p>" +
      "<p><b>Бусад:</b> коксжих нүүрс (үнс, VM, S, CSN, CSR), төмрийн хүдэр (Fe ≥ 62 %, SiO₂, Al₂O₃, P; Fe-ийн 1 % тутамд үнэ ±), жонш (хүчлийн зэрэг CaF₂ ≥ 97 %, SiO₂ ≤ 1 %), Mo баяжмал (Mo ≥ 47 %, Cu ≤ 0.5 %).</p>",
    safety: "Баяжмалын тоос (хүнд металл, хүнцэл) — маск, бээлий, гар угаах; хүчлээр задлахдаа сорох шүүгээ (NOx); халуун хавтан; XRF-ийн цацрагийн хамгаалалт.",
    steps: ["Багцаас тогтоосон тооны хэсэгчилсэн дээж авч нэгтгэн хуваана", "Чийгийг хатаах аргаар тодорхойлно", "Урсах ширээгээр FMP, TML-ийг тогтоож тээвэрлэх боломжийг шалгана", "Дээжийг хүчлээр задалж иодометрээр Cu-г титрлэнэ", "XRF-ээр хольцыг хэмжиж торгуулийн хязгаартай харьцуулна", "Гэрээний нөхцөлөөр NSR-ийг тооцоолж хувилбаруудыг харьцуулна"],
    params: [
      { k: "conc", n: "Баяжмал", opts: Object.entries(CN).map(([k, v]) => [k, v.n]), v: "cu" },
      { k: "mo", n: "Багцын чийг", u: "%", min: 5, max: 14, step: 0.1, v: 9 },
      { k: "ms", n: "Титрлэх дээжийн масс", u: "г", min: 0.2, max: 1, step: 0.05, v: 0.5 },
      { k: "M", n: "Na₂S₂O₃ концентрац", opts: [["0.05", "0.05 М"], ["0.1", "0.1 М"]], v: "0.1" },
      { k: "price", n: "Cu үнэ", u: "$/т", min: 5000, max: 13000, step: 100, v: 9000 },
      { k: "tc", n: "TC", u: "$/dmt", min: 20, max: 120, step: 1, v: 80 },
      { k: "rc", n: "RC", u: "¢/lb", min: 2, max: 12, step: 0.1, v: 8 },
      { k: "frt", n: "Тээвэр (төмөр зам + боомт)", u: "$/wmt", min: 30, max: 200, step: 5, v: 110 },
      { k: "As", n: "As түвшин", u: "%", min: 0, max: 1, step: 0.01, v: 0.05 },
      { k: "Fp", n: "F түвшин", u: "ppm", min: 0, max: 1500, step: 10, v: 150 },
      { k: "ZP", n: "Zn + Pb түвшин", u: "%", min: 0, max: 8, step: 0.1, v: 1.5 },
      { k: "beta", n: "Ажлын агуулга β (Cu)", u: "%", min: 18, max: 32, step: 0.1, v: 23 },
      CHV(X, [["nsr", "NSR – агуулга"], ["flow", "Урсах ширээ: тархалт – чийг"], ["bars", "NSR-ийн суутгалууд"]], "nsr"),
    ],
    actions: [{ k: "inc", n: "Хэсэгчилсэн дээж авах", icon: "drop" }, { k: "dry", n: "Хатааж жигнэх", icon: "timer" }, { k: "flow", n: "Урсах ширээ (+ус, 50 цохилт)", icon: "play" }, { k: "titr", n: "Задалж титрлэх (дарж байх)", hold: true, icon: "flask" }, { k: "xrf", n: "XRF шинжилгээ", icon: "zap" }, { k: "nsr", n: "NSR тооцоолох", pri: true, icon: "check" }, { k: "opt", n: "Агуулгыг оновчлох", icon: "shuffle" }, { k: "rec", n: "Бичих", icon: "plus" }],
    chart: { x: "Баяжмалын агуулга β, % Cu", y: "NSR, $/т хүдэр", type: "both", series: [{ n: "NSR" }] },
    cols: ["Үзүүлэлт", "Хэмжсэн", "Гэрээний хязгаар", "Төлбөрт/Торгууль", "$/dmt"],
    view: { pos: [0.0, 5.6, 12.8], target: [-0.2, 1.4, 0] },
    reset() { seed = newSeed(); nMeas = 0; st = "idle"; inc = 0; moist = null; flow = []; wFT = null; fmp = null; titV = 0; titr = []; xrfR = null; NR = null; holding = false; heapM.color.copy(X.col(cn().c)); coneM.color.copy(X.col(cn().c)); fl.setColor("#92400e", 0.85); bur.setLevel(0.95); cone.scale.set(1, 1, 1); setChart(); drawBoard(); X.result(null); },
    onParam(k) {
      if (k === "chv") return setChart();
      if (k === "conc") { const c = cn(); X.setParam("As", c.As); X.setParam("Fp", c.F); X.setParam("ZP", c.ZP); if (isCu()) X.setParam("beta", c.b); I.reset(); return; }
      NR = null; plot(); drawBoard();
    },
    onAction(k, down) {
      if (k === "titr") { if (!down) { holding = false; return; } if (!isCu()) { X.note("Иодометр зөвхөн зэсийн баяжмалд — бусдад XRF ашиглана", true); return; } if (titV >= Veq() * 1.0 && st === "idle") { titV = 0; fl.setColor("#92400e", 0.85); bur.setLevel(0.95); } holding = true; X.step(3); return; }
      if (st !== "idle") return X.note("Ажил дуусахыг хүлээнэ үү", true);
      if (k === "inc") { st = "inc"; tq = 0; }
      else if (k === "dry") { if (!inc) return X.note("Эхлээд хэсэгчилсэн дээж авна", true); st = "dry"; tq = 0; }
      else if (k === "flow") { if (moist == null) return X.note("Эхлээд чийгийг тодорхойлно", true); flowStep(); }
      else if (k === "xrf") doXrf();
      else if (k === "nsr") compute();
      else if (k === "opt") { const o = optimum(); if (!o) return X.note("Агуулга–авалтын оновчлол зөвхөн зэсийн баяжмалд", true); X.setParam("beta", +o.b.toFixed(1)); NR = null; plot(); drawBoard(); X.note(`Оновчтой агуулга ${nf(o.b, 1)} % Cu → ${nf(o.r.perOre, 2)} $/т хүдэр (тээвэр ${X.p.frt} $/wmt)`); }
      else if (k === "rec") { const r = NR || nsr(isCu() ? +X.p.beta : cn().b, +X.p.mo, lvl()); X.row([`Хувилбар β ${isCu() ? X.p.beta : cn().b} %`, `тээвэр ${X.p.frt}`, `TC ${X.p.tc} / RC ${X.p.rc}`, `${nf(r.perOre, 2)} $/т хүдэр`, +r.N.toFixed(2)]); }
    },
    tick(dt, t) {
      if (st === "inc") { tq += dt; aug.position.y = 1.7 - 0.9 * Math.sin(Math.PI * clamp(tq / 1.2, 0, 1)); aug.rotation.y += dt * 12; if (tq > 1.2) { st = "idle"; aug.position.y = 1.7; inc += 1; const nmin = Math.max(10, Math.round(Math.sqrt(5000) / 2)); X.note(`Хэсэгчилсэн дээж ${inc * 12}/${nmin}+ (5000 т багц, ISO 12743)`); if (inc * 12 >= nmin) X.step(0); } }
      else if (st === "dry") { tq += dt; if (tq > 1.4) { st = "idle"; const r = R(), wet = 1000, dry = wet * (1 - +X.p.mo / 100) + 0.4 * r.g(); moist = (wet - dry) / wet * 100; X.step(1); X.row(["Чийг", `${nf(moist, 2)} %`, fmp ? `TML ${nf(0.9 * fmp, 1)} %` : "TML —", "", 0]); X.note(`m нойтон ${wet} г → хуурай ${nf(dry, 2)} г → чийг ${nf(moist, 2)} %`); drawBoard(); } }
      else if (st === "flow") { tq += dt; tamp.position.y = 0.76 + 0.3 * Math.abs(Math.sin(tq * 8)) * (tq < 0.6 ? 1 : 0); disc.position.y = 0.7 + (tq > 0.6 ? 0.03 * Math.abs(Math.sin(tq * 40)) : 0);
        const f = flow[flow.length - 1], sp = f ? (f.d - 100) / 100 : 0, sl = clamp(1 - sp * 2.2, 0.25, 1); cone.scale.set(1 + sp * 2.5, sl, 1 + sp * 2.5); cone.position.y = 0.76 + 0.3 * sl; if (tq > 1.6) st = "idle"; }
      else if (st === "xrf") { tq += dt; if (tq > 1.2) { st = "idle"; drawBoard(); } }
      if (holding) { const V0 = Veq(); titV += dt * (V0 / 12) * 1.0; if (titV >= V0) { holding = false; const r = R(), over = Math.max(0, titV - V0), V = titV + 0.03 * r.g(), Cu = V * +X.p.M * 63.546 * 100 / (1000 * +X.p.ms) + 0.1 * r.g(); titr.push(+Cu.toFixed(3)); if (titr.length > 2) titr.shift(); X.row(["Cu (иодометр)", `V = ${nf(V, 2)} мл`, `m ${X.p.ms} г, ${X.p.M} М`, `${nf(Cu, 2)} % Cu`, 0]); X.note(`Төгсгөл: V = ${nf(V, 2)} мл → ${nf(Cu, 2)} % Cu${titr.length === 2 ? ` · давхардлын зөрүү ${nf(Math.abs(titr[0] - titr[1]), 2)} %` : ""}${over > 0.05 ? " (хэтрүүлсэн)" : ""}`); drawBoard(); } }
      if (titV > 0) { const v = titV / Math.max(0.01, Veq()); fl.setColor(v < 0.7 ? "#92400e" : v < 0.85 ? mix("#92400e", "#fde68a", (v - 0.7) / 0.15) : v < 1 ? mix("#1e1b4b", "#818cf8", (v - 0.85) / 0.15) : "#f5f0e1", 0.85); bur.setLevel(0.95 - 0.85 * clamp(titV / 50, 0, 1)); }
      setS(oven.scr, [st === "dry" ? "105 °C ▲" : "105 °C"]); setS(bal.scr, [moist != null ? `${nf(1000 * (1 - moist / 100), 2)} г` : "0.00 г"]);
      setS(xrf.scr, xrfR ? [`As ${nf(xrfR.As, 2)} %  F ${nf(xrfR.F, 0)}`, `Zn+Pb ${nf(xrfR.ZP, 1)} %`] : ["XRF —"]);
      setL(lblF, flow.length ? `${nf(flow[flow.length - 1].w, 1)} % → ${nf(flow[flow.length - 1].d, 0)} мм${fmp ? ` · FMP ${nf(fmp, 1)} %` : ""}` : "Урсах ширээ"); setL(lblT, titV > 0 ? `${nf(titV, 2)} мл` : "");
      void t;
    },
    read() {
      const r = NR || nsr(isCu() ? +X.p.beta : cn().b, moist ?? +X.p.mo, xrfR || lvl()), o = optimum(), L = xrfR || lvl(), mo = moist ?? +X.p.mo;
      return [["Чийг", moist != null ? nf(moist, 2) : "—", moist != null ? "%" : ""], ["FMP / TML", fmp ? `${nf(fmp, 2)} / ${nf(0.9 * fmp, 2)}` : "—", fmp ? "%" : ""], ["Тээвэрлэх боломж", fmp ? (mo < 0.9 * fmp ? "тийм (чийг < TML)" : "ҮГҮЙ — шингэрэх аюул") : "—"], ["Бюретка", nf(titV, 2), "мл"],
        [`${cn().el} (титр, давхардал)`, titr.length ? titr.map((q) => nf(q, 2)).join(" / ") + (titr.length === 2 ? ` (Δ ${nf(Math.abs(titr[0] - titr[1]), 2)})` : "") : "—", titr.length ? "%" : ""], ["As / F / Zn+Pb", `${nf(L.As, 2)} % / ${nf(L.F, 0)} ppm / ${nf(L.ZP, 1)} %`],
        ["Бохир үнэ цэнэ", nf(r.gross, 1), "$/dmt"], ["Суутгал", nf(r.gross - r.N, 1), "$/dmt"], ["NSR", nf(r.N, 1), "$/dmt"], ["NSR / т хүдэр", nf(r.perOre, 2), "$"], ["Оновчтой агуулга", o ? nf(o.b, 1) : "—", o ? "% Cu" : ""]];
    },
    busy: () => st !== "idle" || holding,
    snap: () => ({ seed, nMeas, inc, moist, flow, wFT, fmp, titV, titr, xrfR, nr: !!NR }),
    load(s) { if (!s) return; seed = +s.seed || seed; nMeas = +s.nMeas || 0; inc = +s.inc || 0; moist = s.moist == null ? null : +s.moist; flow = s.flow || []; wFT = s.wFT == null ? null : +s.wFT; fmp = s.fmp == null ? null : +s.fmp; titV = +s.titV || 0; titr = s.titr || []; xrfR = s.xrfR || null; NR = s.nr ? nsr(isCu() ? (titr.length ? titr.reduce((a, q) => a + q, 0) / titr.length : +X.p.beta) : cn().b, moist ?? +X.p.mo, xrfR || lvl()) : null; st = "idle"; holding = false; setChart(); drawBoard(); },
    dispose() { coneG.dispose(); },
  };
  return I;
};

L.sim("mproc", (X, mode, sub) => (MP[mode] || MP.crush)(X, sub));
})();
