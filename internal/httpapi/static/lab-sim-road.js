/* surgalt.mn — лабораторийн хөдөлгүүр «road»: авто замын инженерчлэл (их сургуулийн бакалаврын түвшин).
   asph — Superpave гиратор нягтруулалт (600 кПа, 1.25°, 30 эрг/мин): h–N муруй, Gmm/Gmb → Va, VMA, VFA, оновчтой битум (Va = 4 %),
          Гамбургийн дугуйн мөрийн туршилт (AASHTO T 324): мөрийн гүн – давталт, мөлхөлтийн/хуулралтын налуу, SIP;
   bit  — битумын сорил: нэвтрэлт (100 г, 5 с, 25 °C), цагираг-бөмбөлөг (5 °C/мин), суналт (5 см/мин), Пфейфферийн PI,
          Хейкеломын Фраасын тооцоот цэг, эргэлтийн зуурамтгай чанар → холих/нягтруулах температур (ASTM D2493);
   agg  — Лос-Анжелесийн элэгдэл (ASTM C131 / EN 1097-2): бөмбөрцөг, 500 эргэлт, 1.7 мм шигшүүр; хавтгай/сунасан ширхгийн индекс;
   pave — AASHTO-93 уян хучилтын зураг төсөл (SN-ийн тэгшитгэлийг давталтаар), давхаргын зузаан, УБ-ын хөлдөлтийн шалгалт,
          FWD хотойлтын туршилт: хотойлтын хонхор, Буссинескийн аргаар суурь хөрсний модуль, Ep, SN_eff;
   iri  — профилометр машин, ISO 8608 профиль + гэмтэл, «алтан машин» (дөрөвний нэг машин) → IRI хэсэг бүрээр, Британийн дүүжин (BPN),
          3 м шугамаар мөрийн гүн.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр, материал үүсгэхгүй. */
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

const GE = {};

/* ---------- нэмэлт туслахууд ---------- */
const setS = (scr, lines) => { const key = lines.join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
// хоёр цэгийн хооронд шугаман интерполяц (xs өсөх дараалалтай)
function interp(xs, ys, x) { const n = xs.length; if (!n) return NaN; if (x <= xs[0]) return ys[0]; for (let i = 1; i < n; i++) if (x <= xs[i]) { const d = xs[i] - xs[i - 1]; return d > 0 ? lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / d) : ys[i]; } return ys[n - 1]; }
function lfit(P) { const n = P.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of P) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (!(Math.abs(d) > 1e-12)) return null; const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n; let ss = 0; for (const [x, y] of P) ss += (y - a * x - b) ** 2; return { a, b, sse: ss }; }
const s1 = (v, d = 1) => nf(v, d), sg = (v, d = 1) => (v < 0 && +Math.abs(v).toFixed(d) !== 0 ? "−" : "") + Math.abs(v).toFixed(d);
// асфальтын гадаргуугийн канвас (бэхжүүлэлт): өнгө, ширхгийн хэмжээ
function asphaltCanvas(base = "#2f3236", n = 900, seed = 7, big = 1) {
  const [cv, c] = canvas(256, 256), r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) { const g = 70 + r() * 110 | 0, a = 0.35 + r() * 0.5; c.fillStyle = `rgba(${g},${g - 4},${g - 10},${a})`; const s = (0.8 + r() * 2.6) * big; c.beginPath(); c.ellipse(r() * 256, r() * 256, s, s * (0.6 + r() * 0.5), r() * 3, 0, TAU); c.fill(); }
  return cv;
}

const RD = {};

/* ======================= asph — Superpave нягтруулалт, эзэлхүүний шинжилгээ, Гамбургийн туршилт ======================= */
RD.asph = (X) => {
  const GB = 1.030, AREA = Math.PI * 7.5 * 7.5; // битумын нягт, хэвийн талбай см² (Ø150 мм)
  const PG = {
    "52-40": { n: "PG 52-40 (зөөлөн, хүйтэн бүс)", hi: 52, lo: -40, tm: 146, tc: 133 },
    "58-34": { n: "PG 58-34 (БНД 90/130-тай ойролцоо)", hi: 58, lo: -34, tm: 152, tc: 140 },
    "64-28": { n: "PG 64-28 (БНД 60/90-тэй ойролцоо)", hi: 64, lo: -28, tm: 157, tc: 145 },
    "70-34": { n: "PG 70-34 (SBS полимертэй)", hi: 70, lo: -34, tm: 168, tc: 155, pmb: 1 },
  };
  const GR = {
    f125: { n: "12.5 мм, нарийн (BRZ-ээс дээгүүр)", nm: 12.5, gsb: 2.652, gse: 2.700, p4: 5.3, vma: 14, kd: 8.6, p200: 5.2, rut: 1.0 },
    c125: { n: "12.5 мм, бүдүүн (BRZ-ээс доогуур)", nm: 12.5, gsb: 2.648, gse: 2.694, p4: 5.0, vma: 14, kd: 9.4, p200: 4.6, rut: 0.85 },
    c19: { n: "19 мм, бүдүүн (холбох/доод үе)", nm: 19, gsb: 2.660, gse: 2.705, p4: 4.6, vma: 13, kd: 9.8, p200: 4.2, rut: 0.8 },
    f95: { n: "9.5 мм, нарийн (нимгэн өнгөлгөө)", nm: 9.5, gsb: 2.640, gse: 2.688, p4: 5.9, vma: 15, kd: 8.0, p200: 5.8, rut: 1.15 },
  };
  const NN = { 50: [6, 75], 75: [7, 115], 100: [8, 160], 125: [9, 205] };
  const CR = { 50: { ini: 91.5, vfa: [70, 80] }, 75: { ini: 90.5, vfa: [65, 78] }, 100: { ini: 89.0, vfa: [65, 75] }, 125: { ini: 89.0, vfa: [65, 75] } };
  const SC = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2"];
  const pg = () => PG[X.p.pg] || PG["58-34"], gr = () => GR[X.p.gr] || GR.f125, nd = () => NN[+X.p.ndes] ? +X.p.ndes : 100;
  const gmmOf = (pb, g) => 100 / ((100 - pb) / g.gse + pb / GB);
  const massOf = (g) => Math.round(11.5 * AREA * gmmOf(g.p4, g) * 0.96 / 1.018 / 10) * 10; // h_дес ≈ 115 мм байхаар

  /* ---- материал, бэхжүүлэлт ---- */
  const asCv = asphaltCanvas("#2c2f33", 1100, 11, 1.1), asT = ctex(asCv); asT.wrapS = asT.wrapT = T.RepeatWrapping;
  const asM = own(X, "#ffffff", { r: 0.85, map: asT });
  const steel = X.mat("#c3c9d1", { m: 0.85, r: 0.28 }), dark = X.mat("#334155", { m: 0.4, r: 0.45 });
  const puckGeo = new T.CylinderGeometry(0.75, 0.75, 1, 36); puckGeo.translate(0, 0.5, 0);

  /* ---- 3D: гиратор нягтруулагч (SGC) ---- */
  const SX = -4.8, SZ = -0.7, BY = 1.7;
  X.tag(X.add(X.rbox(2.8, BY, 2.4, 0.1, "#e5e7eb", { r: 0.45 }), SX, 0, SZ), "Гиратор нягтруулагчийн их бие (гидравлик, гирацийн хөтлүүр)");
  [-1.2, 1.2].forEach((dx) => X.add(X.cyl(0.11, 0.11, 4.95, steel), SX + dx, BY, SZ - 0.75));
  X.tag(X.add(X.rbox(2.8, 0.6, 1.6, 0.08, "#475569", { m: 0.3, r: 0.45 }), SX, BY + 4.9, SZ - 0.25), "Дээд хөндлөвч — гидравлик цилиндр 600 кПа босоо даралт өгнө");
  X.add(X.cyl(0.36, 0.36, 0.9, dark), SX, BY + 4.0, SZ);
  const ramRod = X.add(X.cyl(0.11, 0.11, 1, steel, { seg: 16 }), SX, 3, SZ);
  const ramPl = X.add(X.cyl(0.76, 0.76, 0.1, steel, { seg: 36 }), SX, 3, SZ); X.tag(ramPl, "Дээд даралтын хавтан (хэвтээ байрлалаа хадгална)");
  X.add(X.cyl(1.05, 1.05, 0.12, dark, { seg: 36 }), SX, BY, SZ);
  X.add(X.cyl(0.78, 0.78, 0.1, steel, { seg: 36 }), SX, BY + 0.12, SZ); // доод хавтан
  const Y0S = BY + 0.22; // дээжийн ул
  const specM = X.add(new T.Mesh(puckGeo, asM), SX, Y0S, SZ); specM.scale.set(0.98, 1.2, 0.98);
  X.tag(specM, "Халуун хольц / дээж Ø150 мм (масс тогтмол, өндрийг нь гираци бүрт хэмжинэ)");
  // хэвний хана — 1.25° налж, тэнхлэгээ тойрон гирацлана (дээд, доод хавтан хэвтээ хэвээр)
  const wallP = new T.Group(); X.add(wallP, SX, Y0S + 0.65, SZ);
  const wall = new T.Mesh(new T.LatheGeometry([[0.78, -0.75], [0.9, -0.75], [0.9, 1.75], [0.78, 1.75], [0.78, -0.75]].map(([r, y]) => new T.Vector2(r, y)), 40, Math.PI / 4, Math.PI * 1.5), X.mat("#a7b0ba", { m: 0.8, r: 0.3, side: 2 }));
  wallP.add(wall); X.tag(wall, "Хэв Ø150 мм (харагдацын тулд урд талыг нь огтолсон), гирацийн өнцөг 1.25°");
  const flange = new T.Mesh(new T.TorusGeometry(0.98, 0.07, 10, 40), steel); flange.rotation.x = Math.PI / 2; flange.position.y = 1.6; wallP.add(flange);
  const roller = X.add(X.cyl(0.13, 0.13, 0.22, "#f59e0b", { m: 0.5, r: 0.35, seg: 16 }), SX, Y0S + 2.12, SZ - 1.19); X.tag(roller, "Гирацийн булны тойрог хөдөлгөөн (30 эрг/мин) — хэвийн өнцгийг үүсгэнэ");
  const scr = X.screen(1.9, 0.62, { px: 420, bg: "#06140d" }); X.add(scr.mesh, SX, 1.0, SZ + 1.215);
  const lblG = X.label("", [SX, BY + 5.75, SZ + 0.5]);
  // гаргасан дээжүүд — тавиур
  const TRX = -1.0, TRZ = 1.85;
  X.tag(X.add(X.box(5.0, 0.06, 1.8, "#94a3b8", { m: 0.6, r: 0.4 }), TRX, 0, TRZ), "Нягтруулсан дээжийн тавиур (Gmb-г SSD аргаар, AASHTO T 166)");
  const pucks = []; for (let i = 0; i < 3; i++) { const p = X.add(new T.Mesh(puckGeo, asM), TRX - 1.6 + i * 1.6, 0.06, TRZ); p.visible = false; pucks.push(p); }
  const pLbl = pucks.map((p) => X.label("", [p.position.x, 1.5, TRZ + 0.3])); pLbl.forEach((l) => l.show(false));
  // вакуум пикнометр (Rice)
  const PX = 2.0, PZ = 1.75;
  const pyc = X.add(X.cyl(0.42, 0.42, 0.75, X.glass(), { seg: 28 }), PX, 0, PZ); pyc.renderOrder = 2;
  X.add(X.cyl(0.38, 0.38, 0.3, "#3b3f45", { seg: 24 }), PX, 0.02, PZ);
  X.add(X.cyl(0.46, 0.46, 0.08, "#475569", { m: 0.5 }), PX, 0.75, PZ);
  X.add(X.tube([[PX, 0.83, PZ], [PX - 0.1, 1.3, PZ - 0.3], [PX - 0.1, 1.0, PZ - 0.9], [PX - 0.05, 0.5, PZ - 1.1]], 0.035, "#1f2937"), 0, 0, 0);
  X.tag(X.add(X.rbox(0.8, 0.5, 0.6, 0.06, "#1e3a8a", { r: 0.5 }), PX - 0.05, 0, PZ - 1.25), "Вакуум насос (≤ 30 мм м.у.б, 15 ± 2 мин)");
  X.tag(pyc, "Вакуум пикнометр — хольцын хамгийн их онолын нягт Gmm (Rice, AASHTO T 209)");

  /* ---- 3D: Гамбургийн дугуйн мөрийн төхөөрөмж ---- */
  const HX = 4.7, HZ = 0.0, HB = 1.35, HT = HB + 0.62; // ваннын ёроол, дээжийн дээд
  X.tag(X.add(X.rbox(4.6, HB, 3.3, 0.1, "#cbd5e1", { r: 0.5 }), HX, 0, HZ), "Гамбургийн дугуйн мөрийн төхөөрөмж (AASHTO T 324): ус 50 °C, дугуй 705 Н, 52 давталт/мин");
  const acr = own(X, "#dbeafe", { op: 0.2, r: 0.1 }), wat = own(X, "#4f9fd8", { op: 0.3, r: 0.08 });
  [[0, -1.42, 4.4, 0.04], [0, 1.42, 4.4, 0.04]].forEach(([x, z, w, d]) => { const m = X.add(X.box(w, 1.05, d, acr), HX + x, HB, HZ + z); m.renderOrder = 2; });
  [-2.18, 2.18].forEach((x) => { const m = X.add(X.box(0.04, 1.05, 2.88, acr), HX + x, HB, HZ); m.renderOrder = 2; });
  const water = X.add(X.box(4.3, 0.84, 2.8, wat), HX, HB, HZ); water.renderOrder = 1; X.tag(water, "Ус 50 ± 1 °C (дээжийг 20 мм-ээр бүрхэнэ)");
  const TRK = [-0.62, 0.62], rutM = [], wheels = [], arms = [];
  for (const dz of TRK) {
    const z = HZ + dz;
    X.add(X.box(3.3, 0.66, 0.08, "#f8fafc", { r: 0.6 }), HX, HB, z - 0.6); X.add(X.box(3.3, 0.66, 0.08, "#f8fafc", { r: 0.6 }), HX, HB, z + 0.6);
    X.add(X.box(0.08, 0.66, 1.2, "#f8fafc", { r: 0.6 }), HX - 1.62, HB, z); X.add(X.box(0.08, 0.66, 1.2, "#f8fafc", { r: 0.6 }), HX + 1.62, HB, z);
    [-0.4, 0.4].forEach((oz) => X.add(new T.Mesh(new T.BoxGeometry(3.16, 0.62, 0.3).translate(0, 0.31, 0), asM), HX, HB, z + oz));
    const mid = X.add(new T.Mesh(new T.BoxGeometry(3.16, 1, 0.5).translate(0, 0.5, 0), asM), HX, HB, z); mid.scale.y = 0.62; rutM.push(mid);
    X.tag(mid, "Хоёр гиратор дээж (Ø150 мм, Va = 7 ± 1 %) HDPE хэвэнд — дугуйн мөр");
    const wh = new T.Group(); X.add(wh, HX, HT + 1.015, z);
    const tyre = X.cyl(1.015, 1.015, 0.47, steel, { seg: 36 }); tyre.rotation.x = Math.PI / 2; tyre.position.z = -0.235; wh.add(tyre);
    const hub = X.cyl(0.22, 0.22, 0.56, dark, { seg: 16 }); hub.rotation.x = Math.PI / 2; hub.position.z = -0.28; wh.add(hub);
    wheels.push(wh); X.tag(tyre, "Ган дугуй Ø203.5 × 47 мм, ачаалал 705 ± 4.5 Н");
    const arm = X.add(X.box(0.16, 1, 0.16, "#64748b", { m: 0.5 }), HX, HT + 1.0, z); arms.push(arm);
  }
  [-2.15, 2.15].forEach((x) => [-1.55, 1.55].forEach((dz) => X.add(X.box(0.16, 2.14, 0.16, "#64748b", { m: 0.5 }), HX + x, HB, HZ + dz)));
  [-1.55, 1.55].forEach((dz) => X.add(X.box(4.5, 0.12, 0.14, steel), HX, HB + 2.14, HZ + dz));
  const carr = X.add(X.box(0.6, 0.22, 3.3, "#475569", { m: 0.5 }), HX, HB + 2.26, HZ); X.tag(carr, "Каретк — бүлүүр-холбоосоор ±115 мм хөдөлж дугуйг гүйлгэнэ");
  const hscr = X.screen(1.6, 0.5, { px: 380, bg: "#06140d" }); X.add(hscr.mesh, HX - 1.2, 0.62, HZ + 1.665);
  const lblH = X.label("", [HX, HB + 3.4, HZ - 0.6]);

  /* ---- самбар ---- */
  const bd = board(X, 5.4, 3.2, { px: 1280, y: 0.9 }); X.add(bd.g, -0.2, 0, -2.85);
  X.tag(bd.g, "Эзэлхүүний үзүүлэлт – битумын агууламжийн график, дүгнэлт");

  /* ---- төлөв ---- */
  let ga = -Math.PI / 2, st = "idle", tq = 0, ph = 0, N = 0, cur = null, S = [], queue = [], opt = null, ham = null, hamRun = null, n0 = 0;
  const GYR_RATE = 32; // харагдацын хурд: 32 гираци/с (бодит 30 эрг/мин-ыг ~64 дахин хурдасгав; N_макс 160 ≈ 5 с)
  const NOW = () => ({ Nd: nd(), Ni: NN[nd()][0], Nm: NN[nd()][1] });
  function mkSpec(pb) {
    const g = gr(), { Nd, Ni, Nm } = NOW(), P4 = g.p4 + 1.6 * Math.log10(100 / Nd), d = pb - P4;
    const vaD = clamp(4 - 2.6 * d + 0.35 * d * d, 0.5, 11), Gmm = gmmOf(pb, g), kd = g.kd * (1 - 0.05 * d), Cf = 1.018 + X.noise(0.002), M = massOf(g);
    const pc = (n) => { let v = (100 - vaD) + kd * Math.log10(Math.max(n, 0.6) / Nd) * (n > Nd ? 0.75 : 1); if (v > 97) v = 97 + 2.75 * (1 - Math.exp(-(v - 97) / 2.75)); return v; };
    const h = (n) => M * Cf / (AREA * pc(n) / 100 * Gmm) * 10; // мм
    return { pb: +pb.toFixed(2), g, Nd, Ni, Nm, Gmm, M, Cf, pc, h, H: [], k: S.length };
  }
  // дээжийн хэмжилт дууссаны дараах эзэлхүүний тооцоо (SP-2: Nmax хүртэл нягтруулж, өндрөөр буцааж тооцно)
  function volum(sp) {
    const g = sp.g, hN = (n) => sp.H[Math.min(sp.H.length - 1, n)], hm = hN(sp.Nm), hd = hN(sp.Nd), hi = hN(sp.Ni);
    const GmmM = sp.Gmm * (1 + X.noise(0.0009)), GmbM = sp.pc(sp.Nm) / 100 * sp.Gmm * (1 + X.noise(0.0012));
    const GmbEst = sp.M / (AREA * hm / 10), C = GmbM / GmbEst;
    const Gd = C * sp.M / (AREA * hd / 10), pcD = Gd / GmmM * 100, pcI = C * sp.M / (AREA * hi / 10) / GmmM * 100, pcM = GmbM / GmmM * 100;
    const Va = 100 - pcD, VMA = 100 - Gd * (100 - sp.pb) / g.gsb, VFA = VMA > 0 ? 100 * (VMA - Va) / VMA : 0;
    const Pba = 100 * (g.gse - g.gsb) / (g.gsb * g.gse) * GB, Pbe = sp.pb - Pba * (100 - sp.pb) / 100;
    return { pb: sp.pb, hi, hd, hm, C, GmmM, Gd, pcI, pcD, pcM, Va, VMA, VFA, Pbe, DP: g.p200 / Math.max(0.1, Pbe), Nd: sp.Nd };
  }
  function optimum() {
    const g = gr(), Nd = nd(), L = S.filter((s) => s.Nd === Nd && s.gk === X.p.gr), by = new Map();
    for (const s of L) { const k = s.pb.toFixed(2), a = by.get(k) || []; a.push(s); by.set(k, a); }
    const P = [...by.values()].map((a) => { const m = (f) => a.reduce((t, s) => t + s[f], 0) / a.length; return { pb: a[0].pb, Va: m("Va"), VMA: m("VMA"), VFA: m("VFA"), pcI: m("pcI"), pcM: m("pcM"), DP: m("DP"), Pbe: m("Pbe") }; }).sort((a, b) => a.pb - b.pb);
    if (P.length < 3) return { P, ok: false, why: `Va = 4 %-ийг тодорхойлоход дор хаяж 3 өөр битумын агууламжтай дээж хэрэгтэй (одоо ${P.length}).` };
    let k = -1; for (let i = 1; i < P.length; i++) if ((P[i - 1].Va - 4) * (P[i].Va - 4) <= 0) { k = i; break; }
    if (k < 0) return { P, ok: false, why: P[0].Va < 4 ? "Бүх дээжийн Va < 4 % — битумын агууламжийг бууруулж нэмэлт дээж бэлтгэ." : "Бүх дээжийн Va > 4 % — битумын агууламжийг нэмж нэмэлт дээж бэлтгэ." };
    const a = P[k - 1], b = P[k], t = Math.abs(b.Va - a.Va) > 1e-6 ? (4 - a.Va) / (b.Va - a.Va) : 0.5, at = (f) => lerp(a[f], b[f], t);
    const r = { P, ok: true, pb: lerp(a.pb, b.pb, t), VMA: at("VMA"), VFA: at("VFA"), pcI: at("pcI"), pcM: at("pcM"), DP: at("DP"), Pbe: at("Pbe") }, c = CR[Nd];
    r.chk = [["VMA ≥ " + g.vma + " %", r.VMA >= g.vma], [`VFA ${c.vfa[0]}–${c.vfa[1]} %`, r.VFA >= c.vfa[0] && r.VFA <= c.vfa[1]], [`%Gmm@Nини ≤ ${c.ini}`, r.pcI <= c.ini], ["%Gmm@Nмакс ≤ 98.0", r.pcM <= 98], ["Тоосны харьцаа 0.6–1.2", r.DP >= 0.6 && r.DP <= 1.2]];
    r.pass = r.chk.every((q) => q[1]); return r;
  }
  function conclude() {
    opt = optimum(); drawBoard(); if (!opt.ok) { if (S.length) X.result(opt.why); return; }
    X.step(4);
    const p = pg(), bad = opt.chk.filter((q) => !q[1]).map((q) => q[0]);
    X.result(`Оновчтой битум (Va = 4 % N<sub>дес</sub> = ${nd()}): <b>P<sub>b</sub> = ${nf(opt.pb, 2)} %</b>; VMA = ${nf(opt.VMA, 1)} %, VFA = ${nf(opt.VFA, 1)} %, %Gmm@N<sub>ини</sub> = ${nf(opt.pcI, 1)}, %Gmm@N<sub>макс</sub> = ${nf(opt.pcM, 1)}, тоосны харьцаа ${nf(opt.DP, 2)}. ` +
      (opt.pass ? "Бүх Superpave шалгуурыг <b>хангав</b> (AASHTO M 323). " : `Хангаагүй: <b>${bad.join("; ")}</b> — ${bad.some((s) => s.startsWith("VMA")) ? "шигшилтийн муруйг BRZ-ээс холдуулж VMA-г нэмэгдүүлэх" : "шигшилт эсвэл тоосны агууламжийг засах"} шаардлагатай. `) +
      `Холих/нягтруулах температур ${p.tm}/${p.tc} °C (${p.n}). Дараа нь Гамбургийн туршилтаар мөр үүсэх, хуулралтын эсэргүүцлийг шалга.`);
  }

  /* ---- Гамбург ---- */
  function hamModel(pb) {
    const g = gr(), p = pg(), pref = opt && opt.ok ? opt.pb : g.p4;
    const sc = 0.22 * 2 ** ((64 - p.hi) / 6) * Math.exp(0.9 * (pb - pref)) * g.rut * (p.pmb ? 0.65 : 1);
    const sip = 12000 * (X.p.lime ? 1.75 : 1) * Math.exp(0.6 * (pb - pref)) * (p.pmb ? 1.3 : 1) * (0.92 + Math.random() * 0.16);
    const need = p.hi >= 76 ? 20000 : p.hi >= 70 ? 15000 : 10000;
    return { pb, sc, sip, ss: Math.max(2.6 * sc, 0.75), pc: 0.9 + 0.25 * g.rut, need, R: [], n: 0, done: false };
  }
  const hamRut = (H, n) => H.pc * (1 - Math.exp(-n / 1200)) + H.sc * n / 1000 + H.ss * 0.6 * Math.log1p(Math.exp((n - H.sip) / 600)) - H.ss * 0.6 * Math.log1p(Math.exp(-H.sip / 600));
  function hamAnalyze(H) {
    const R = H.R.filter((q) => q[0] >= 2000); if (R.length < 8) return null;
    let best = null; const one = lfit(R);
    for (let i = 4; i < R.length - 4; i++) { const a = lfit(R.slice(0, i + 1)), b = lfit(R.slice(i)); if (!a || !b) continue; const e = a.sse + b.sse; if (!best || e < best.e) best = { e, a, b }; }
    const last = H.R[H.R.length - 1], at = (n) => interp(H.R.map((q) => q[0]), H.R.map((q) => q[1]), n);
    const out = { nEnd: last[0], rEnd: last[1], r10: last[0] >= 10000 ? at(10000) : null, r20: last[0] >= 20000 ? at(20000) : null, creep: one ? one.a * 1000 : 0, strip: null, sip: null };
    if (best && best.b.a > 1.6 * best.a.a && best.b.a > 0) { const x = (best.b.b - best.a.b) / (best.a.a - best.b.a); if (x > 2000 && x < last[0]) { out.sip = x; out.creep = best.a.a * 1000; out.strip = best.b.a * 1000; } }
    out.nFail = H.R.find((q) => q[1] >= 12.5)?.[0] ?? null;
    out.pass = (out.nFail == null || out.nFail >= H.need);
    return out;
  }

  /* ---- графикууд ---- */
  function chartGyr() { const L = S.slice(-3).concat(cur ? [cur] : []); X.chartCfg({ x: "Гирацийн тоо N", y: "Дээжийн өндөр h, мм", type: "line", xr: [0, NOW().Nm], yr: null, series: SC.slice(0, 4).map((c, i) => ({ n: L[i] ? "Pb " + nf(L[i].pb, 1) + " %" : "", c })), lines: [{ x: NOW().Ni, n: "Nини", c: "#94a3b8" }, { x: NOW().Nd, n: "Nдес", c: "#e11d48" }] }); }
  function plotGyr() { const L = S.slice(-3).concat(cur ? [cur] : []); for (let i = 0; i < 4; i++) X.plotSet(i, L[i] ? L[i].H.map((h, n) => [n, +h.toFixed(1)]).filter((q, n) => n > 0) : []); }
  function chartHam() { X.chartCfg({ x: "Дугуйн давталт", y: "Мөрийн гүн, мм", type: "line", xr: [0, 20000], yr: [0, 20], series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Мөлхөлт", c: "#16a34a" }, { n: "Хуулралт", c: "#e11d48" }], lines: [{ y: 12.5, n: "12.5 мм", c: "#e11d48" }, { x: ham ? ham.need : 10000, n: "шаардлага", c: "#94a3b8" }] }); }
  function plotHam() {
    if (!ham) return; X.plotSet(0, ham.R.map(([n, r]) => [n, +r.toFixed(2)]));
    const a = ham.res; if (a && a.sip) { X.plotSet(1, [[2000, +(hamRut(ham, 2000)).toFixed(2)], [a.sip, +(interp(ham.R.map((q) => q[0]), ham.R.map((q) => q[1]), a.sip)).toFixed(2)]]); X.plotSet(2, [[a.sip, +(interp(ham.R.map((q) => q[0]), ham.R.map((q) => q[1]), a.sip)).toFixed(2)], [a.nEnd, +a.rEnd.toFixed(2)]]); } else { X.plotSet(1, []); X.plotSet(2, []); }
  }
  let chartK = "gyr";
  const useChart = (k) => { if (chartK !== k) { chartK = k; if (k === "gyr") { chartGyr(); plotGyr(); } else { chartHam(); plotHam(); } } };

  function drawBoard() {
    const o = opt || optimum(), g = gr(), c0 = CR[nd()];
    bd.scr.set((c, W, H) => {
      txt(c, `Superpave эзэлхүүний шинжилгээ · ${g.n} · Nдес = ${nd()}`, 22, 30, { f: F(28, 800) });
      const P = o.P || [], xs = P.map((q) => q.pb), xr = P.length ? [Math.min(...xs) - 0.25, Math.max(...xs) + 0.25] : [4, 6.5];
      const panel = (x, y, f, yl, lines, col) => {
        const pts = P.map((q) => [q.pb, q[f]]);
        gplot(c, x, y, 425, 335, [{ pts, c: col, w: 4, dots: 8 }], { xr, xl: "Pb, %", yl, fs: 23, lines,
          over: (sx, sy) => { if (o.ok) { c.strokeStyle = "#0f172a"; c.setLineDash([4, 4]); c.lineWidth = 2; c.beginPath(); c.moveTo(sx(o.pb), sy(-1e3)); c.lineTo(sx(o.pb), sy(1e3)); c.stroke(); c.setLineDash([]); } if (!P.length) txt(c, "дээж алга", sx((xr[0] + xr[1]) / 2), sy(0) - 30, { f: F(20, 700), c: "#94a3b8", a: "center" }); } });
      };
      const vr = (f, lo, hi) => P.length ? [Math.min(lo, ...P.map((q) => q[f])) - 0.5, Math.max(hi, ...P.map((q) => q[f])) + 0.5] : [lo, hi];
      panel(4, 50, "Va", "Va, %", [{ y: 4, n: "4 %", c: "#e11d48" }], "#2563eb");
      panel(432, 50, "VMA", "VMA, %", [{ y: g.vma, n: "мин " + g.vma, c: "#e11d48" }], "#16a34a");
      panel(4, 395, "VFA", "VFA, %", [{ y: c0.vfa[0], c: "#e11d48" }, { y: c0.vfa[1], c: "#e11d48" }], "#f59e0b");
      panel(432, 395, "pcI", "%Gmm@Nини", [{ y: c0.ini, n: "макс " + c0.ini, c: "#e11d48" }], "#7c3aed");
      void vr;
      const x0 = 872; rr(c, x0, 52, W - x0 - 12, H - 62, 14); c.fillStyle = "#f1f5f9"; c.fill();
      txt(c, "Дүгнэлт", x0 + 18, 84, { f: F(26, 800) });
      const hr = ham && ham.res;
      const rows = o.ok ? [["Pb опт.", nf(o.pb, 2) + " %"], ["VMA", nf(o.VMA, 1) + " %"], ["VFA", nf(o.VFA, 1) + " %"], ["%Gmm Nини", nf(o.pcI, 1)], ["%Gmm Nмакс", nf(o.pcM, 1)], ["Тоосны харьцаа", nf(o.DP, 2)]] : [["Дээж", String((o.P || []).length)], ["Pb опт.", "—"]];
      if (hr) rows.push(["Мөр @" + (hr.nEnd >= 20000 ? "20000" : String(Math.round(hr.nEnd))), nf(hr.rEnd, 1) + " мм"], ["SIP", hr.sip ? Math.round(hr.sip).toString() : "илрээгүй"]);
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 18, 130 + i * 52, { f: F(22, 700), c: "#475569" }); txt(c, b, W - 26, 130 + i * 52, { f: F(24, 800), a: "right" }); });
      if (o.ok) o.chk.forEach(([n, ok], i) => txt(c, (ok ? "✓ " : "✗ ") + n, x0 + 18, 130 + rows.length * 52 + i * 34, { f: F(19, 700), c: ok ? "#15803d" : "#b91c1c" }));
      else txt(c, "≥ 3 дээж (Va = 4 %-ийг хүрээлсэн)", x0 + 18, 130 + rows.length * 52, { f: F(19, 600), c: "#64748b" });
    });
  }

  /* ---- үйлдэл ---- */
  function startSpec(pb) {
    cur = mkSpec(clamp(pb, 3.5, 7.5)); cur.gk = X.p.gr; N = 0; cur.H = [+(cur.h(0) * 1.04 + X.noise(0.05)).toFixed(2)];
    st = "load"; tq = 0; chartK = "gyr"; chartGyr(); plotGyr(); X.step(0);
  }
  function compact() { if (st !== "idle") { X.note("Төхөөрөмж ажиллаж байна — дуусахыг хүлээнэ үү", true); return; } queue = []; startSpec(+X.p.pb); }
  function series() { if (st !== "idle") { X.note("Төхөөрөмж ажиллаж байна", true); return; } const b = +X.p.pb; queue = [b, b + 0.5, b + 1.0]; startSpec(b - 0.5); X.note(`Цуврал: Pb = ${nf(b - 0.5, 1)}, ${nf(b, 1)}, ${nf(b + 0.5, 1)}, ${nf(b + 1, 1)} %`); }
  function hamburg() {
    if (st !== "idle") { X.note("Төхөөрөмж ажиллаж байна — дуусахыг хүлээнэ үү", true); return; }
    const pb = opt && opt.ok ? +opt.pb.toFixed(1) : +X.p.pb;
    if (!(opt && opt.ok)) X.note(`Оновчтой Pb тодорхойлогдоогүй тул одоогийн Pb = ${nf(pb, 1)} %-иар туршина`);
    ham = hamModel(pb); ham.res = null; st = "ham"; tq = 0; n0 = 0; chartK = ""; useChart("ham"); X.step(5);
  }
  function finishSpec() {
    const v = volum(cur); Object.assign(cur, v); S.push(cur); if (S.length > 24) S.shift();
    X.row([nf(v.pb, 1), nf(v.hi, 1), nf(v.hd, 1), nf(v.pcI, 1), nf(v.Gd, 3), nf(v.GmmM, 3), nf(v.Va, 2), nf(v.VMA, 1), nf(v.VFA, 1)]);
    X.step(1); X.step(2); if (S.length >= 2) X.step(3);
    showPucks();
    cur = null; if (chartK === "gyr") { chartGyr(); plotGyr(); } conclude();
  }
  function placeSGC(h, gap = 0) {
    const top = Y0S + h / 100, rt = top + gap / 100;
    specM.scale.set(0.98, Math.max(0.01, h / 100), 0.98); ramPl.position.y = rt; ramRod.position.y = rt + 0.1; ramRod.scale.y = Math.max(0.05, BY + 4.0 - (rt + 0.1));
  }
  const looseH = () => massOf(gr()) * 1.018 / (AREA * gmmOf(5, gr()) * 0.8) * 10;
  function showPucks() { const L = S.slice(-3); pucks.forEach((p, i) => { const q = L[i]; p.visible = !!q; if (q) { p.scale.y = (+q.hm || 115) / 100; pLbl[i].pos[1] = 0.1 + p.scale.y + 0.05; setL(pLbl[i], `Pb ${nf(q.pb, 1)} % · Va ${nf(q.Va, 1)} %`); } pLbl[i].show(!!q); }); }
  function wheelsAt(x, rut) { const rd = fin(rut) / 100; wheels.forEach((w, i) => { w.position.set(HX + x, HT - rd + 1.015, HZ + TRK[i] + 0.235); arms[i].position.set(HX + x, HT - rd + 1.015, HZ + TRK[i]); arms[i].scale.y = Math.max(0.1, HB + 2.26 - (HT - rd + 1.015)); rutM[i].scale.y = Math.max(0.05, 0.62 - rd); }); carr.position.x = HX + x; } // rut — мм, үзэгдэл — дм

  const I = {
    title: "Superpave хольцын зураг төсөл: гиратор нягтруулалт ба Гамбургийн туршилт",
    goal: "Гиратор нягтруулагчаар (600 кПа, 1.25°, 30 эрг/мин) өөр өөр битумын агууламжтай дээжийг N<sub>макс</sub> хүртэл нягтруулж <b>h–N муруй</b>, Gmm, Gmb-ээс <b>Va, VMA, VFA</b>-г тооцоолж, Va = 4 %-д тохирох <b>оновчтой битумын агууламжийг</b> сонгоно; дараа нь Гамбургийн туршилтаар мөр үүсэх, хуулралтын эсэргүүцлийг үнэлнэ.",
    kit: ["Гиратор нягтруулагч (SGC) — 600 ± 18 кПа, 1.16° дотоод өнцөг (1.25° гадаад), 30 эрг/мин", "Хэв Ø150 мм, цаасан дугуй, халуун хольц (4.7–4.8 кг)", "Вакуум пикнометр (Rice), 30 мм м.у.б вакуум, жин 0.1 г", "Усан жин (SSD арга, AASHTO T 166)", "Гамбургийн дугуйн мөрийн төхөөрөмж — 2 ган дугуй, 705 Н, 52 давталт/мин, ус 50 °C, LVDT", "Нягтруулах/холих зуух, термометр"],
    theory: "<p><b>Gmm</b> = 100 / (P<sub>s</sub>/G<sub>se</sub> + P<sub>b</sub>/G<sub>b</sub>); <b>Gmb</b> = A/(B − C) (SSD). Гирацийн үед өндрөөр: G<sub>mb,est</sub>(N) = M/(π·d²/4·h<sub>N</sub>), засварын коэффициент C = G<sub>mb,хэмжсэн</sub>/G<sub>mb,est</sub>(N<sub>макс</sub>), %Gmm(N) = C·G<sub>mb,est</sub>(N)/Gmm·100.</p>" +
      "<p><b>Va</b> = 100·(1 − Gmb/Gmm); <b>VMA</b> = 100 − Gmb·P<sub>s</sub>/G<sub>sb</sub>; <b>VFA</b> = 100·(VMA − Va)/VMA; шингэсэн битум P<sub>ba</sub> = 100·G<sub>b</sub>(G<sub>se</sub> − G<sub>sb</sub>)/(G<sub>sb</sub>G<sub>se</sub>), үр дүнтэй P<sub>be</sub> = P<sub>b</sub> − P<sub>ba</sub>P<sub>s</sub>/100, тоосны харьцаа = P<sub>0.075</sub>/P<sub>be</sub>.</p>" +
      "<p><b>Шалгуур (AASHTO M 323):</b> Va = 4.0 % (N<sub>дес</sub>); VMA ≥ 15/14/13 % (NMAS 9.5/12.5/19 мм); VFA 65–75 % (≥ 3 сая ESAL); %Gmm@N<sub>ини</sub> ≤ 89.0 (≥ 3 сая ESAL); %Gmm@N<sub>макс</sub> ≤ 98.0; тоосны харьцаа 0.6–1.2. N<sub>ини</sub>/N<sub>дес</sub>/N<sub>макс</sub> = 6/50/75, 7/75/115, 8/100/160, 9/125/205.</p>" +
      "<p><b>Гамбургийн туршилт</b> (AASHTO T 324): мөрийн гүн – давталтын муруйд эхний нягтрал, <b>мөлхөлтийн налуу</b> (мм/1000), <b>хуулралтын налуу</b>; хоёр шүргэгчийн огтлолцол = <b>SIP</b> (хуулралтын эргэлтийн цэг). Шалгуур (TxDOT Tex-242-F-тэй төстэй): ≤ 12.5 мм PG 64-д 10 000, PG 70-д 15 000, PG 76-д 20 000 давталтад. Шохой (1 %) нь хуулралтыг саатуулна.</p>",
    safety: "Халуун хольц 140–170 °C — халуунд тэсвэртэй бээлий, нүүрний хаалт. Гиратор ажиллаж байхад хэв, даралтын хавтан руу гар хүргэхгүй; хамгаалалтын хаалгыг хаана. Гамбургийн ванн 50 °C ус ба хөдлөх дугуйтай — тагийг хаасан үед л ажиллуулна.",
    steps: ["Хольцыг нягтруулах температурт халааж хэвэнд хийн гиратороор N<sub>макс</sub> хүртэл нягтруулна (h–N бичигдэнэ)", "Дээжийг гаргаж Gmb (SSD), Gmm (Rice)-г хэмжинэ", "Засварын коэффициентоор %Gmm@N<sub>ини</sub>, N<sub>дес</sub>, N<sub>макс</sub>-ыг тооцно", "Pb-ийг 0.5 %-ийн алхмаар өөрчилж дор хаяж 3–4 дээж бэлтгэнэ («Цуврал»)", "Va = 4 %-д оновчтой Pb-г интерполяцлан VMA, VFA, %Gmm, тоосны харьцааг шалгана", "Оновчтой Pb-тэй (Va = 7 %) дээжээр Гамбургийн туршилт хийж мөр, SIP-г үнэлнэ"],
    params: [
      { k: "gr", n: "Шигшилт (NMAS)", opts: Object.entries(GR).map(([k, v]) => [k, v.n]), v: "f125" },
      { k: "pg", n: "Битумын PG зэрэг", opts: Object.entries(PG).map(([k, v]) => [k, v.n]), v: "58-34" },
      { k: "pb", n: "Битумын агууламж Pb", u: "%", min: 4.0, max: 6.5, step: 0.1, v: 5.0 },
      { k: "ndes", n: "Тээврийн ачаалал → Nдес", opts: [[50, "Nдес 50 (< 0.3 сая ESAL)"], [75, "Nдес 75 (0.3–3 сая)"], [100, "Nдес 100 (3–30 сая)"], [125, "Nдес 125 (≥ 30 сая)"]], v: 100 },
      { k: "lime", n: "Шохой 1 % (хуулралтын эсрэг нэмэлт)", bool: true, v: false },
    ],
    actions: [{ k: "gyr", n: "Нэг дээж нягтруулах", pri: true, icon: "play" }, { k: "ser", n: "Цуврал (4 дээж, Pb ± 0.5 %)", icon: "shuffle" }, { k: "ham", n: "Гамбургийн туршилт", icon: "timer" }],
    chart: { x: "Гирацийн тоо N", y: "Дээжийн өндөр h, мм", type: "line", series: SC.slice(0, 4).map((c) => ({ n: "", c })) },
    cols: ["Pb, %", "h@Nини, мм", "h@Nдес, мм", "%Gmm@Nини", "Gmb@Nдес", "Gmm", "Va, %", "VMA, %", "VFA, %"],
    view: { pos: [0.6, 7.9, 16.4], target: [0.6, 2.7, -0.4] },
    reset() {
      st = "idle"; tq = 0; N = 0; cur = null; S = []; queue = []; opt = null; ham = null; ph = 0;
      chartK = ""; useChart("gyr"); showPucks(); placeSGC(looseH(), 20);
      wheelsAt(0, 0); X.result(null); drawBoard(); setS(hscr, ["Ус 50.0 °C", "давталт 0"]);
    },
    onParam(k) {
      if (k === "gr" || k === "ndes") { if (st === "idle") { opt = optimum(); if (k === "ndes" && chartK === "gyr") chartGyr(), plotGyr(); } drawBoard(); }
      if (k === "pg" || k === "lime") drawBoard();
    },
    onAction(k) { if (k === "gyr") compact(); else if (k === "ser") series(); else if (k === "ham") hamburg(); },
    tick(dt) {
      ph += dt;
      if (st === "load") { tq += dt; const u = ease(clamp(tq / 0.7, 0, 1)); placeSGC(cur.H[0], (1 - u) * 20); if (tq >= 0.75) { st = "gyr"; tq = 0; } }
      else if (st === "gyr") {
        tq += dt; const target = Math.min(cur.Nm, Math.floor(tq * GYR_RATE));
        while (N < target) { N++; cur.H.push(+(cur.h(N) + X.noise(0.04)).toFixed(2)); }
        placeSGC(cur.H[N]); if (N % 2 === 0) plotGyr();
        if (N >= cur.Nm) { plotGyr(); st = "unload"; tq = 0; }
      } else if (st === "unload") { tq += dt; const u = ease(clamp(tq / 0.6, 0, 1)); placeSGC(cur.H[cur.H.length - 1], u * 20); specM.visible = tq < 0.35; if (tq >= 0.7) { specM.visible = true; finishSpec(); if (queue.length) startSpec(queue.shift()); else { st = "idle"; placeSGC(looseH(), 20); } } }
      else if (st === "ham") {
        tq += dt; const n = Math.min(20000, tq * 950); let r = hamRut(ham, n);
        while (n0 + 200 <= n) { n0 += 200; const rr2 = Math.max(0, hamRut(ham, n0) + X.noise(0.06)); ham.R.push([n0, +rr2.toFixed(2)]); if (n0 % 1000 === 0) plotHam(); if (rr2 >= 20) break; }
        ham.n = n0; const fail = ham.R.length && ham.R[ham.R.length - 1][1] >= 20;
        wheelsAt(1.1 * Math.sin(ph * 5.5), Math.min(r, 20)); setS(hscr, ["Ус 50.0 °C", `давталт ${n0}`]);
        if (n >= 20000 || fail) { st = "idle"; ham.res = hamAnalyze(ham); plotHam(); drawBoard(); const a = ham.res;
          if (a) { X.step(5); X.result(`Гамбург (P<sub>b</sub> = ${nf(ham.pb, 1)} %, ${pg().n}${X.p.lime ? ", шохойтой" : ""}): ${Math.round(a.nEnd)} давталтад мөр <b>${nf(a.rEnd, 1)} мм</b>${fail ? " (20 мм хүрч зогсов)" : ""}; мөлхөлтийн налуу ${nf(a.creep, 2)} мм/1000${a.sip ? `, хуулралтын налуу ${nf(a.strip, 2)} мм/1000, <b>SIP ≈ ${Math.round(a.sip)}</b> давталт` : ", хуулралтын эргэлтийн цэг илрээгүй"}. ` +
            (a.pass ? `12.5 мм-ийн хязгаарт ${ham.need} давталт хүртэл хүрээгүй — <b>шаардлага хангана</b>.` : `12.5 мм-д ${Math.round(a.nFail)} давталтад хүрсэн (шаардлага ${ham.need}) — <b>хангахгүй</b>: ${a.sip && a.sip < 10000 ? "чийгэнд мэдрэг (хуулралт) — шохой/антистрип нэмэх" : "мөлхөлт их — илүү өндөр PG эсвэл полимер битум, бүдүүн шигшилт"}.`)); }
          X.sync(); }
      } else wheelsAt(0, ham ? Math.min(20, ham.R.length ? ham.R[ham.R.length - 1][1] : 0) : 0);
      // гирацийн өнцөг, бул
      const gyring = st === "gyr"; if (gyring) ga += dt * TAU * 1.6; const tilt = gyring ? 1.25 * Math.PI / 180 : 0;
      wallP.rotation.set(tilt * Math.sin(ga), 0, -tilt * Math.cos(ga)); roller.position.set(SX + 1.19 * Math.cos(ga), Y0S + 2.12, SZ - 1.19 * Math.sin(ga));
      const h = cur ? cur.H[Math.min(N, cur.H.length - 1)] : null;
      setS(scr, cur ? [`N ${String(N).padStart(3, " ")}/${cur.Nm}  h ${nf(h, 1)} мм`, `600 кПа · 1.25° · 30 эрг/мин`] : ["SGC бэлэн", `Nдес ${nd()} · Nмакс ${NOW().Nm}`]);
      setL(lblG, cur ? `N = ${N} · h = ${nf(h, 1)} мм · %Gmm ≈ ${nf(cur.pc(Math.max(N, 1)), 1)}` : "Гиратор нягтруулагч (SGC)");
      setL(lblH, ham ? `Гамбург: ${ham.n} давталт · мөр ${nf(ham.R.length ? ham.R[ham.R.length - 1][1] : 0, 1)} мм` : "Гамбургийн дугуйн мөрийн туршилт");
    },
    read() {
      const o = opt, h = cur ? cur.H[Math.min(N, cur.H.length - 1)] : null, last = S[S.length - 1];
      const r = [["Төлөв", st === "idle" ? "бэлэн" : st === "ham" ? "Гамбург" : "нягтруулж байна"], ["N", cur ? `${N} / ${cur.Nm}` : "—"], ["h", h != null ? nf(h, 1) : "—", "мм"]];
      if (last) r.push(["Сүүлийн дээж Va / VMA", `${nf(last.Va, 2)} / ${nf(last.VMA, 1)}`, "%"], ["Засварын коэф. C", nf(last.C, 3)]);
      r.push(["Pb опт. (Va = 4 %)", o && o.ok ? nf(o.pb, 2) : "—", "%"]);
      if (ham) r.push(["Мөрийн гүн", nf(ham.R.length ? ham.R[ham.R.length - 1][1] : 0, 2), "мм"], ["Давталт", String(ham.n)]);
      return r;
    },
    busy: () => st !== "idle",
    snap: () => ({ S: S.map((s, i) => ({ pb: s.pb, Nd: s.Nd, gk: s.gk, H: i >= S.length - 3 ? s.H : [], Va: +s.Va.toFixed(3), VMA: +s.VMA.toFixed(3), VFA: +s.VFA.toFixed(3), pcI: +s.pcI.toFixed(3), pcM: +s.pcM.toFixed(3), pcD: +s.pcD.toFixed(3), DP: +s.DP.toFixed(3), Pbe: +s.Pbe.toFixed(3), C: +s.C.toFixed(4), hm: s.hm, hi: s.hi, hd: s.hd, Gd: s.Gd, GmmM: s.GmmM })), ham: ham ? { pb: ham.pb, R: ham.R, need: ham.need, res: ham.res, sc: ham.sc, sip: ham.sip, ss: ham.ss, pc: ham.pc } : null, ck: chartK }),
    load(s) {
      if (!s || !Array.isArray(s.S)) return;
      st = "idle"; cur = null; queue = []; N = 0;
      S = s.S.map((q) => Object.assign({}, q, { H: Array.isArray(q.H) ? q.H.map(Number) : [] }));
      ham = s.ham ? Object.assign({ n: 0 }, s.ham, { R: Array.isArray(s.ham.R) ? s.ham.R.map((q) => [+q[0], +q[1]]) : [] }) : null; if (ham) ham.n = ham.R.length ? ham.R[ham.R.length - 1][0] : 0;
      showPucks();
      opt = optimum(); chartK = ""; useChart(s.ck === "ham" ? "ham" : "gyr"); drawBoard();
    },
    dispose() { asT.dispose(); asM.dispose(); puckGeo.dispose(); },
  };
  return I;
};

/* ======================= bit — Битумын сорил ======================= */
RD.bit = (X) => {
  const BG = {
    p6070: { n: "60/70 (ASTM D946 / AASHTO M 20)", pen: 65, sp: 49.0, duct: 140, eta: 0.46, vts: -3.62, fr: -10, std: "ASTM D946", rq: { pen: [60, 70], sp: null, duct: 100, fr: -8 } },
    b6090: { n: "БНД 60/90 (ГОСТ 22245)", pen: 74, sp: 49.5, duct: 72, eta: 0.42, vts: -3.55, fr: -16, std: "ГОСТ 22245", rq: { pen: [61, 90], sp: [47, 99], duct: 55, fr: -15 } },
    b90130: { n: "БНД 90/130 (ГОСТ 22245)", pen: 112, sp: 45.5, duct: 84, eta: 0.30, vts: -3.58, fr: -18.5, std: "ГОСТ 22245", rq: { pen: [91, 130], sp: [43, 99], duct: 65, fr: -17 } },
    b130200: { n: "БНД 130/200 (ГОСТ 22245)", pen: 162, sp: 41.5, duct: 95, eta: 0.20, vts: -3.60, fr: -20, std: "ГОСТ 22245", rq: { pen: [131, 200], sp: [40, 99], duct: 70, fr: -18 } },
    pmb: { n: "ПБВ 90 (SBS 3.5 %, ГОСТ Р 52056)", pen: 96, sp: 58.0, duct: 52, eta: 1.05, vts: -3.25, fr: -22, pmb: 1, std: "ГОСТ Р 52056", rq: { pen: [91, 999], sp: [51, 99], duct: 40, fr: -20 } },
  };
  const TESTS = { pen: "Нэвтрэлт (иглийн)", sp: "Зөөлрөх цэг (цагираг-бөмбөлөг)", duct: "Суналт (дуктилометр)", visc: "Эргэлтийн зуурамтгай чанар" };
  const bg = () => BG[X.p.grade] || BG.b90130;
  // хөгшрүүлэлт (RTFOT, 163 °C, 85 мин): нэвтрэлт ~62 %, зөөлрөх цэг +6 °C, суналт ×0.6, η ×1.7
  const prop = () => { const b = bg(), a = !!X.p.rtfo; return { pen: b.pen * (a ? 0.62 : 1), sp: b.sp + (a ? 6 : 0), duct: b.duct * (a ? 0.6 : 1), eta: b.eta * (a ? 1.7 : 1), vts: b.vts, fr: b.fr + (a ? 3 : 0), pmb: b.pmb }; };
  const Aof = (p) => (Math.log10(800) - Math.log10(p.pen)) / Math.max(5, p.sp - 25);
  const penAt = (p, T) => T === 0 ? p.pen * 10 ** (-Aof(p) * 25) * 3.5 : p.pen * 10 ** (Aof(p) * (T - 25));
  const TR = (c) => c * 1.8 + 32 + 459.67;
  const avts = (p) => { const A = Math.log10(Math.log10(p.eta * 1000)) - p.vts * Math.log10(TR(135)); return A; };
  const etaAt = (p, T) => 10 ** (10 ** (avts(p) + p.vts * Math.log10(TR(T)))) / 1000; // Па·с

  /* ---- 3D: иглийн пенетрометр ---- */
  const steel = X.mat("#c3c9d1", { m: 0.85, r: 0.28 }), dk = X.mat("#334155", { m: 0.4, r: 0.45 }), bitM = X.mat("#111214", { r: 0.18, m: 0.1 });
  const wat = own(X, "#8cc8f0", { op: 0.3, r: 0.08 });
  const PX = -6.0, PZ = -0.4;
  X.tag(X.add(X.rbox(1.8, 0.16, 1.6, 0.05, dk), PX, 0, PZ), "Пенетрометрийн суурь (тэгшлэх шурагтай)");
  X.add(X.cyl(0.07, 0.07, 3.6, steel), PX - 0.6, 0.16, PZ - 0.55);
  X.add(X.box(0.62, 0.14, 0.14, dk), PX - 0.3, 1.9, PZ - 0.55); X.add(X.box(0.14, 0.14, 0.62, dk), PX, 1.9, PZ - 0.27);
  X.add(X.box(0.62, 0.14, 0.14, dk), PX - 0.3, 3.0, PZ - 0.55); X.add(X.box(0.14, 0.14, 0.5, dk), PX, 3.0, PZ - 0.32);
  const dish = X.add(X.cyl(0.55, 0.55, 0.45, X.glass(), { seg: 32 }), PX, 0.16, PZ); dish.renderOrder = 2;
  const dw = X.add(X.cyl(0.53, 0.53, 0.4, wat, { seg: 32 }), PX, 0.17, PZ); dw.renderOrder = 1;
  X.tag(dish, "Тээврийн аяга — дээжийг 25 °C-ын усанд байлгана");
  const tin = X.add(X.cyl(0.29, 0.29, 0.35, steel, { seg: 28 }), PX, 0.18, PZ); X.add(X.cyl(0.275, 0.275, 0.005, bitM, { seg: 28 }), PX, 0.52, PZ);
  X.tag(tin, "Битумын дээж (сав Ø55 × 35 мм)");
  const spg = new T.Group(); X.add(spg, PX, 0.525, PZ);
  const needle = X.cyl(0.005, 0.005, 0.5, "#e5e7eb", { m: 0.9, seg: 8 }); spg.add(needle);
  const ferr = X.cyl(0.016, 0.016, 0.2, steel, { seg: 10 }); ferr.position.y = 0.45; spg.add(ferr);
  const spin = X.cyl(0.03, 0.03, 1.3, steel, { seg: 12 }); spin.position.y = 0.62; spg.add(spin);
  const wgt = X.cyl(0.19, 0.19, 0.16, "#b8860b", { m: 0.7, r: 0.3 }); wgt.position.y = 1.0; spg.add(wgt);
  X.tag(needle, "Ган игл Ø1 мм; игл + иш + ачаа = 100 ± 0.1 г");
  const pdl = dial(X, { r: 0.26, rev: 10, stem: 0.28, div: "0.1 мм" }); X.add(pdl.g, PX, 0, PZ - 0.02); pdl.g.position.y = 0.525 + 1.92 - pdl.tipY;
  X.tag(pdl.g, "Индикатор — 1 хуваарь = 0.1 мм (нэвтрэлтийн нэгж)");
  const lblP = X.label("", [PX, 3.75, PZ]);

  /* ---- 3D: цагираг-бөмбөлгийн төхөөрөмж ---- */
  const RX = -3.2, RZ = -0.9;
  const hp = X.hotplate(); X.add(hp.g, RX, 0, RZ); X.tag(hp.g, "Халаагч + соронзон хутгагч (5 ± 0.5 °C/мин)");
  const bk = X.vessel("beaker", { r: 0.5, h: 1.4, level: 0.78, color: "#cfe8ff", op: 0.45 }); X.add(bk.g, RX, hp.topY, RZ); X.tag(bk.glass, "Шилэн аяга 800 мл, нэрмэл ус (5 °C-аас халаана)");
  const rb = new T.Group(); X.add(rb, RX, hp.topY, RZ);
  const rbBot = X.box(0.72, 0.02, 0.26, steel); rbBot.position.y = 0.16; rb.add(rbBot);
  const rbTop = X.box(0.72, 0.03, 0.26, steel); rbTop.position.y = 0.414; rb.add(rbTop);
  [-0.32, 0.32].forEach((x) => { const r = X.cyl(0.012, 0.012, 1.25, steel, { seg: 8 }); r.position.set(x, 0.16, 0); rb.add(r); });
  const balls = [], sacks = [];
  [-0.15, 0.15].forEach((x) => {
    const ring = new T.Mesh(new T.TorusGeometry(0.105, 0.016, 8, 28), X.mat("#b45309", { m: 0.7, r: 0.3 })); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.446, 0); rb.add(ring);
    const disk = X.cyl(0.095, 0.095, 0.064, bitM, { seg: 24 }); disk.position.set(x, 0.414, 0); rb.add(disk);
    const sack = new T.Mesh(new T.SphereGeometry(1, 18, 12), bitM); sack.position.set(x, 0.414, 0); sack.scale.set(0.09, 0.001, 0.09); rb.add(sack); sacks.push(sack);
    const ball = X.sphere(0.0476, "#e5e7eb", { m: 0.95, r: 0.15, seg: 16 }); ball.position.set(x, 0.526, 0); rb.add(ball); balls.push(ball);
  });
  X.tag(rb, "Цагираг ба бөмбөлөг: гуулин цагираг Ø19.8 мм, ган бөмбөлөг Ø9.5 мм 3.5 г, доод хавтан хүртэл 25.4 мм");
  const thG = new T.Group(); X.add(thG, RX, hp.topY, RZ + 0.2);
  const thB = X.cyl(0.022, 0.022, 1.95, X.glass(), { seg: 10 }); thB.position.y = 0.3; thB.renderOrder = 2; thG.add(thB);
  const thC = X.cyl(0.009, 0.009, 1, "#dc2626", { seg: 8 }); thC.position.y = 0.32; thG.add(thC);
  X.tag(thB, "Термометр (0.5 °C хуваарьтай), мөнгөн усны бөмбөлөг цагирагны түвшинд");
  const lblR = X.label("", [RX, 2.75, RZ]);

  /* ---- 3D: эргэлтийн зуурамтгай хэмжигч (Brookfield + Thermosel) ---- */
  const VX = -0.3, VZ = -1.2;
  X.add(X.rbox(1.3, 0.1, 1.1, 0.04, dk), VX, 0, VZ);
  X.add(X.cyl(0.05, 0.05, 3.1, steel), VX - 0.45, 0.1, VZ - 0.35);
  X.add(X.box(0.55, 0.12, 0.12, dk), VX - 0.2, 2.55, VZ - 0.35);
  const vd = X.device({ w: 0.95, h: 0.62, d: 0.55, color: "#1e40af", screen: { w: 0.78, h: 0.3, y: 0.4, bg: "#06140d", px: 300 } }); X.add(vd.g, VX, 2.25, VZ); X.tag(vd.g, "Эргэлтийн зуурамтгай хэмжигч (ASTM D4402), шпиндель SC4-27, 20 эрг/мин");
  const thm = X.add(X.cyl(0.34, 0.36, 0.95, "#94a3b8", { m: 0.5, r: 0.4, seg: 28 }), VX, 0.1, VZ); X.tag(thm, "Thermosel халаагч — дээж 10.5 г, температур ±0.1 °C");
  X.add(X.cyl(0.13, 0.13, 0.01, bitM, { seg: 20 }), VX, 1.051, VZ);
  const vsp = X.add(X.cyl(0.016, 0.016, 1.28, steel, { seg: 8 }), VX, 0.98, VZ);
  const vtc = X.device({ w: 0.9, h: 0.5, d: 0.6, color: "#e5e7eb", screen: { w: 0.7, h: 0.22, y: 0.32, bg: "#06140d", px: 260 } }); X.add(vtc.g, VX + 0.95, 0, VZ + 0.15);
  const lblV = X.label("", [VX, 3.35, VZ]);

  /* ---- 3D: дуктилометр ---- */
  const D0 = -3.9, D1 = 7.35, DZ = 2.3, DC = (D0 + D1) / 2, XF = D0 + 0.35;
  X.tag(X.add(X.box(D1 - D0, 0.08, 1.15, "#64748b", { m: 0.5 }), DC, 0, DZ), "Дуктилометр (ASTM D113 / ГОСТ 11505) — ус 25 ± 0.5 °C, 5 ± 0.25 см/мин");
  X.add(X.box(D1 - D0, 0.55, 0.05, "#94a3b8", { m: 0.6 }), DC, 0.08, DZ - 0.55);
  const fw = X.add(X.box(D1 - D0, 0.5, 0.04, own(X, "#dbeafe", { op: 0.22, r: 0.1 })), DC, 0.08, DZ + 0.555); fw.renderOrder = 2;
  [D0, D1].forEach((x) => X.add(X.box(0.05, 0.55, 1.15, "#94a3b8", { m: 0.6 }), x, 0.08, DZ));
  const dwt = X.add(X.box(D1 - D0 - 0.1, 0.42, 1.05, wat), DC, 0.08, DZ); dwt.renderOrder = 1;
  const scrw = X.add(X.cyl(0.035, 0.035, D1 - D0 - 0.2, steel, { seg: 10 }), D0 + 0.1, 0.5, DZ - 0.4); scrw.rotation.z = -Math.PI / 2;
  X.add(X.rbox(0.7, 0.62, 1.15, 0.05, "#1f2937"), D1 + 0.38, 0, DZ); X.add(X.box(0.1, 0.5, 1.05, dk), XF - 0.2, 0.08, DZ);
  // метрийн шугам (см) — арын хананд
  const [mcv, mc] = canvas(2048, 64); mc.fillStyle = "#fef9c3"; mc.fillRect(0, 0, 2048, 64);
  for (let cm = 0; cm <= 100; cm++) { const x = 8 + cm / 100 * 2032; mc.fillStyle = "#111827"; mc.fillRect(x - 1, 0, 2, cm % 10 === 0 ? 34 : cm % 5 === 0 ? 24 : 14); if (cm % 10 === 0) { mc.font = F(24, 800); mc.textAlign = "center"; mc.fillText(String(cm), x, 54); } }
  const mtex = ctex(mcv), scaleM = new T.MeshBasicMaterial({ map: mtex, toneMapped: false });
  const WP = 10 * 2048 / 2032; X.add(new T.Mesh(new T.PlaneGeometry(WP, 0.3), scaleM), XF + 0.44 - 8 / 2048 * WP + WP / 2, 0.48, DZ - 0.52);
  const cross = new T.Group(); X.add(cross, XF, 0, DZ);
  const cbar = X.box(0.12, 0.5, 1.05, "#475569", { m: 0.5 }); cbar.position.set(0.38, 0.08, 0); cross.add(cbar);
  const nutB = X.box(0.2, 0.18, 0.18, dk); nutB.position.set(0.38, 0.41, -0.4); cross.add(nutB);
  X.tag(cross, "Хөдлөх толгой — шураг тэнхлэгээр 5 см/мин татна");
  const thrGeo = new T.CylinderGeometry(1, 1, 1, 12); thrGeo.rotateZ(Math.PI / 2);
  const BZ = [-0.3, 0, 0.3], thr = [], thrB = [], clipM = [];
  BZ.forEach((z) => {
    X.add(X.box(0.24, 0.12, 0.2, "#b45309", { m: 0.6, r: 0.35 }), XF + 0.02, 0.18, DZ + z);
    const mc2 = X.box(0.24, 0.12, 0.2, "#b45309", { m: 0.6, r: 0.35 }); mc2.position.set(0.26, 0.18, z); cross.add(mc2); clipM.push(mc2);
    const t = X.add(new T.Mesh(thrGeo, bitM), XF, 0.24, DZ + z); thr.push(t);
    const tb = X.add(new T.Mesh(thrGeo, bitM), XF, 0.24, DZ + z); tb.visible = false; thrB.push(tb);
  });
  X.tag(thr[0], "Битумын «8»-ын хэлбэртэй дээж (дунд хэсэг 10 × 10 мм), 3 дээж зэрэг");
  const dlcd = X.screen(0.6, 0.3, { px: 220, bg: "#06140d" }); X.add(dlcd.mesh, D1 + 0.38, 0.4, DZ + 0.58);
  const lblD = X.label("", [DC + 2, 0.85, DZ]);

  /* ---- самбар ---- */
  const bd = board(X, 5.4, 3.2, { px: 1280, y: 0.9 }); X.add(bd.g, 4.3, 0, -2.85); X.tag(bd.g, "Битумын үзүүлэлтийн хүснэгт ба дүгнэлт");

  /* ---- төлөв ---- */
  let st = "idle", tq = 0, run = null, D = { pen: [], sp: [], duct: [], visc: [] }, tr = { pen: [], sp: [], duct: [] }, spot = 0;
  const test = () => TESTS[X.p.test] ? X.p.test : "pen";
  const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
  function results() {
    const p25 = D.pen.filter((q) => q.T === 25).slice(-3).map((q) => q.v), p15 = D.pen.filter((q) => q.T === 15).slice(-3).map((q) => q.v), p0 = D.pen.filter((q) => q.T === 0).slice(-3).map((q) => q.v);
    const pen25 = p25.length ? mean(p25) : NaN, pen15 = p15.length ? mean(p15) : NaN, pen0 = p0.length ? mean(p0) : NaN;
    const spL = D.sp[D.sp.length - 1], sp = spL ? (spL.a + spL.b) / 2 : NaN;
    const du = D.duct[D.duct.length - 1], duct = du ? mean(du.L) : NaN;
    const r = { pen25, pen15, pen0, n25: p25.length, sp, duct, ductMax: du ? du.max : false };
    if (isFinite(pen25) && isFinite(sp) && sp > 26) { const A = (Math.log10(800) - Math.log10(pen25)) / (sp - 25); r.A = A; r.PI = (20 - 500 * A) / (1 + 50 * A); r.TF = 25 - (Math.log10(pen25) - Math.log10(1.25)) / A; }
    if (isFinite(pen25) && isFinite(pen15) && pen25 > pen15) { const A2 = (Math.log10(pen25) - Math.log10(pen15)) / 10; r.PI2 = (20 - 500 * A2) / (1 + 50 * A2); }
    const V = D.visc.filter((q) => q.eta > 0); const Ts = [...new Set(V.map((q) => q.T))];
    if (Ts.length >= 2) { const f = lfit(V.map((q) => [Math.log10(TR(q.T)), Math.log10(Math.log10(q.eta * 1000))])); if (f && f.a < 0) {
      const Tof = (eta) => (10 ** ((Math.log10(Math.log10(eta * 1000)) - f.b) / f.a) - 459.67 - 32) / 1.8;
      r.vA = f.b; r.vVTS = f.a; r.mix = [Tof(0.19), Tof(0.15)]; r.cmp = [Tof(0.31), Tof(0.25)]; } }
    return r;
  }
  function verdict(r) {
    const b = bg(), q = b.rq, out = [];
    if (X.p.rtfo) { // хөгшрүүлсний дараах шаардлага — маркийн дундаж (шинэ) утгатай харьцуулав
      if (isFinite(r.pen25)) out.push(["Үлдэгдэл нэвтрэлт ≥ 55 %", r.pen25 / b.pen * 100 >= 55]);
      if (isFinite(r.sp)) out.push(["ЦБ-ийн өсөлт ≤ 7 °C", r.sp - b.sp <= 7]);
      if (isFinite(r.duct)) out.push([`Суналт ≥ ${Math.round(q.duct * 0.5)} см`, r.duct >= q.duct * 0.5]);
      return out;
    }
    if (isFinite(r.pen25)) out.push([`Нэвтрэлт 25 °C ${q.pen[0]}–${q.pen[1] > 900 ? "…" : q.pen[1]}`, r.pen25 >= q.pen[0] && r.pen25 <= q.pen[1]]);
    if (isFinite(r.sp) && q.sp) out.push([`Зөөлрөх цэг ≥ ${q.sp[0]} °C`, r.sp >= q.sp[0] && r.sp <= q.sp[1]]);
    if (isFinite(r.duct)) out.push([`Суналт 25 °C ≥ ${q.duct} см`, r.duct >= q.duct]);
    if (r.PI != null) out.push(["PI −1.0 … +1.0" + (b.pmb ? " (ПБВ-д хамаарахгүй)" : ""), b.pmb ? true : r.PI >= -1.0 && r.PI <= 1.0]);
    return out;
  }
  function cold(r) {
    const b = bg(); if (r.TF == null) return null;
    const tfUse = b.pmb ? prop().fr : r.TF, softOK = ["b90130", "b130200", "pmb"].includes(X.p.grade);
    const ok = tfUse <= -18 && softOK;
    return { tf: tfUse, ok, txt: ok ? "УБ (сарын дундаж −21.6 °C, хучилт −37…−40 °C хүртэл) — тохиромжтой" : "−40 °C-ын өвөлд хагарах эрсдэлтэй — илүү зөөлөн (БНД 90/130, 130/200) эсвэл ПБВ" };
  }
  function drawBoard() {
    const r = results(), b = bg(), v = verdict(r), cd = cold(r);
    bd.scr.set((c, W, H) => {
      txt(c, `Битумын үзүүлэлт · ${b.n}${X.p.rtfo ? " · RTFOT-ын дараа" : ""}`, 22, 34, { f: F(30, 800) });
      const rows = [
        ["Нэвтрэлт 25 °C (100 г, 5 с)", isFinite(r.pen25) ? `${nf(r.pen25, 0)} × 0.1 мм${r.n25 < 3 ? ` (${r.n25}/3)` : ""}` : "—"],
        ["Нэвтрэлт 15 °C / 0 °C", `${isFinite(r.pen15) ? nf(r.pen15, 0) : "—"} / ${isFinite(r.pen0) ? nf(r.pen0, 0) : "—"}`],
        ["Зөөлрөх цэг (ЦБ)", isFinite(r.sp) ? nf(r.sp, 1) + " °C" : "—"],
        ["Суналт 25 °C", isFinite(r.duct) ? (r.ductMax ? "> 100 см" : nf(r.duct, 0) + " см") : "—"],
        ["PI (Пфейффер, Pen + ЦБ)", r.PI != null ? sg(r.PI, 2) : "—"],
        ["PI (2 температурын нэвтрэлт)", r.PI2 != null ? sg(r.PI2, 2) : "—"],
        ["Фраасын цэг (Хейкелом, pen = 1.25)", r.TF != null ? sg(r.TF, 1) + " °C" + (b.pmb ? " *" : "") : "—"],
        ["Холих температур (0.17 Па·с)", r.mix ? `${nf(r.mix[0], 0)}–${nf(r.mix[1], 0)} °C` : "—"],
        ["Нягтруулах температур (0.28 Па·с)", r.cmp ? `${nf(r.cmp[0], 0)}–${nf(r.cmp[1], 0)} °C` : "—"],
      ];
      rows.forEach(([a, t], i) => { const y = 92 + i * 56; if (i % 2 === 0) { c.fillStyle = "#f1f5f9"; c.fillRect(14, y - 27, 760, 54); } txt(c, a, 26, y, { f: F(25, 700), c: "#334155" }); txt(c, t, 762, y, { f: F(27, 800), a: "right" }); });
      const x0 = 796; rr(c, x0, 62, W - x0 - 12, H - 74, 14); c.fillStyle = "#f8fafc"; c.fill(); c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.stroke();
      txt(c, `Шаардлага (${b.std})`, x0 + 16, 94, { f: F(24, 800) });
      v.forEach(([n, ok], i) => txt(c, (ok ? "✓ " : "✗ ") + n, x0 + 16, 136 + i * 40, { f: F(21, 700), c: ok ? "#15803d" : "#b91c1c" }));
      if (!v.length) txt(c, "Сорил хийгдээгүй", x0 + 16, 136, { f: F(21, 600), c: "#64748b" });
      const y2 = 150 + Math.max(1, v.length) * 40;
      txt(c, "Хүйтэн өвөлд (УБ)", x0 + 16, y2 + 10, { f: F(24, 800) });
      if (cd) { const lines = cd.txt.split(" — "); txt(c, (cd.ok ? "✓ " : "✗ ") + lines[0], x0 + 16, y2 + 52, { f: F(20, 700), c: cd.ok ? "#15803d" : "#b91c1c" }); if (lines[1]) txt(c, lines[1], x0 + 16, y2 + 84, { f: F(19, 600), c: "#475569" }); }
      else txt(c, "Нэвтрэлт + ЦБ хэрэгтэй", x0 + 16, y2 + 52, { f: F(20, 600), c: "#64748b" });
      if (b.pmb) txt(c, "* ПБВ: паспортын Фраасын цэгийг ашиглав", x0 + 16, H - 34, { f: F(17, 600), c: "#64748b" });
    });
  }
  function chartFor(k) {
    if (k === "pen") X.chartCfg({ x: "Хугацаа, с", y: "Нэвтрэлт, 0.1 мм", type: "line", xr: [0, 5], yr: null, logy: false, series: [{ n: "Одоогийн", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }], lines: [] });
    else if (k === "sp") X.chartCfg({ x: "Хугацаа, мин", y: "Усны температур, °C", type: "line", xr: null, yr: null, logy: false, series: [{ n: "Ус", c: "#2563eb" }], lines: spLines() });
    else if (k === "duct") X.chartCfg({ x: "Хугацаа, мин", y: "Суналт, см", type: "line", xr: [0, 20], yr: [0, 105], logy: false, series: [{ n: "1", c: "#2563eb" }, { n: "2", c: "#16a34a" }, { n: "3", c: "#f59e0b" }], lines: [{ y: bg().rq.duct, n: "шаардлага", c: "#e11d48" }] });
    else X.chartCfg({ x: "Температур, °C", y: "η, Па·с", type: "both", xr: [110, 190], yr: [0.05, 10], logy: true, series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "A–VTS тохируулга", c: "#0f172a" }], lines: [{ y: 0.17, n: "холих 0.17", c: "#e11d48" }, { y: 0.28, n: "нягтруулах 0.28", c: "#16a34a" }] });
    plotFor(k);
  }
  function plotFor(k) {
    if (k === "pen") { X.plotSet(0, tr.pen); X.plotSet(1, tr.penPrev || []); }
    else if (k === "sp") { X.plotSet(0, tr.sp); }
    else if (k === "duct") { for (let i = 0; i < 3; i++) X.plotSet(i, (tr.duct[i] || [])); }
    else { X.plotSet(0, D.visc.slice().sort((a, b) => a.T - b.T).map((q) => [q.T, +q.eta.toPrecision(4)])); const r = results(); X.plotSet(1, r.vA != null ? Array.from({ length: 9 }, (_, i) => { const T = 110 + i * 10; return [T, +(10 ** (10 ** (r.vA + r.vVTS * Math.log10(TR(T)))) / 1000).toPrecision(4)]; }) : []); }
  }
  const spLines = () => (tr.spMark || []).map(([t, T], i) => ({ x: t, n: `${i + 1}: ${nf(T, 1)} °C`, c: "#e11d48" }));
  let chK = "";
  const useChart = (k) => { if (chK !== k) { chK = k; chartFor(k); } };

  function start() {
    if (st !== "idle") { X.note("Сорил явагдаж байна — дуусахыг хүлээнэ үү", true); return; }
    const k = test(), p = prop(); useChart(k);
    if (k === "pen") { spg.position.y = 0.525; pdl.set(0); const T = +X.p.tp; tr.penPrev = tr.pen.slice(); tr.pen = []; spot = (spot + 1) % 3; run = { k, T, v: Math.max(1, penAt(p, T) * (1 + X.noise(0.018))), dur: T === 0 ? 60 : 5 }; st = "pen"; tq = 0; tin.rotation.y = spot * 2.1; X.step(0); }
    else if (k === "sp") { tr.sp = [[0, 5]]; tr.spMark = []; run = { k, T: 5, t: 0, sp: [p.sp + X.noise(0.25), p.sp + X.noise(0.25)], hit: [null, null] }; st = "sp"; tq = 0; X.step(1); }
    else if (k === "duct") { tr.duct = [[], [], []]; const L = [0, 1, 2].map(() => p.duct * (1 + X.noise(0.06))); run = { k, e: 0, t: 0, L, br: [false, false, false] }; st = "duct"; tq = 0; X.step(2); }
    else { const T = +X.p.tv; run = { k, T, eta: etaAt(p, T) * (1 + X.noise(0.015)), t: 0 }; st = "visc"; tq = 0; X.step(4); }
    X.sync();
  }
  function finish() {
    const k = run.k;
    if (k === "pen") { D.pen.push({ T: run.T, v: Math.round(run.v) }); const same = D.pen.filter((q) => q.T === run.T).slice(-3);
      const rng3 = same.length >= 3 ? Math.max(...same.map((q) => q.v)) - Math.min(...same.map((q) => q.v)) : null, lim = mean(same.map((q) => q.v)) < 50 ? 2 : mean(same.map((q) => q.v)) < 150 ? 4 : 6;
      X.row(["Нэвтрэлт", run.T === 0 ? "0 °C, 200 г, 60 с" : `${run.T} °C, 100 г, 5 с`, String(Math.round(run.v)), "0.1 мм", same.length >= 3 ? `дундаж ${nf(mean(same.map((q) => q.v)), 0)}; зөрүү ${rng3} (≤ ${lim}${rng3 <= lim ? " ✓" : " ✗"})` : `${same.length}/3 тодорхойлолт`]);
      if (same.length >= 3) X.step(0); }
    else if (k === "sp") { const [a, b] = run.hit; D.sp.push({ a, b }); X.row(["Зөөлрөх цэг", "ус, 5 °C/мин", `${nf(a, 1)} / ${nf(b, 1)}`, "°C", `дундаж ${nf((a + b) / 2, 1)}; зөрүү ${nf(Math.abs(a - b), 1)} (≤ 1.0${Math.abs(a - b) <= 1 ? " ✓" : " ✗ — давтах"})`]); }
    else if (k === "duct") { const mx = run.L.every((L) => L >= 100), L = run.L.map((v) => Math.min(100, v)); D.duct.push({ L, max: mx }); X.row(["Суналт", "25 °C, 5 см/мин", L.map((v) => v >= 100 ? "> 100" : nf(v, 0)).join(" / "), "см", mx ? "> 100 см" : `дундаж ${nf(mean(L), 0)}`]); }
    else { D.visc.push({ T: run.T, eta: run.eta }); X.row(["Зуурамтгай чанар", `${run.T} °C, SC4-27, 20 эрг/мин`, run.eta.toPrecision(3), "Па·с", D.visc.length >= 2 ? "A–VTS тохируулга" : "өөр температурт дахин хэмжинэ"]); plotFor("visc"); }
    st = "idle"; run = null; conclude(); X.sync();
  }
  function conclude() {
    const r = results(), b = bg(), v = verdict(r), cd = cold(r); drawBoard();
    if (r.PI != null) X.step(3); if (r.mix) X.step(4); if (cd) X.step(5);
    const parts = [];
    if (isFinite(r.pen25)) parts.push(`Нэвтрэлт <b>${nf(r.pen25, 0)}</b>×0.1 мм`);
    if (isFinite(r.sp)) parts.push(`зөөлрөх цэг <b>${nf(r.sp, 1)} °C</b>`);
    if (isFinite(r.duct)) parts.push(`суналт <b>${r.ductMax ? "> 100" : nf(r.duct, 0)} см</b>`);
    if (r.PI != null) parts.push(`PI = <b>${sg(r.PI, 2)}</b> (${r.PI < -1 ? "температурт мэдрэг, хэврэг" : r.PI > 1 ? "исэлдүүлсэн/полимер, температурт бага мэдрэг" : "хэвийн замын битум"})`);
    if (r.mix) parts.push(`холих ${nf(r.mix[0], 0)}–${nf(r.mix[1], 0)} °C, нягтруулах ${nf(r.cmp[0], 0)}–${nf(r.cmp[1], 0)} °C${b.pmb ? " (ПБВ-д тэнцүү зуурамтгайн арга температурыг хэт өндөр гаргадаг — үйлдвэрлэгчийн зөвлөмжийг баримтал)" : ""}`);
    if (!parts.length) { X.result(null); return; }
    const bad = v.filter((q) => !q[1]).map((q) => q[0]);
    X.result(parts.join(", ") + ". " + (v.length ? (bad.length ? `<b>Шаардлага хангахгүй:</b> ${bad.join("; ")}. ` : `${b.std}-ийн шалгасан үзүүлэлтүүдийг <b>хангав</b>. `) : "") + (cd ? `Фраасын цэг ${sg(cd.tf, 1)} °C → <b>${cd.txt}</b>.` : ""));
  }
  function placeRB(sag) { // sag ∈ [0,1] → бөмбөлөг доод хавтанд хүрэх
    balls.forEach((bl, i) => { const s = clamp(sag[i], 0, 1), y = 0.526 - s * 0.298; bl.position.y = y; const bot = y - 0.0476 - 0.004 * s, top = 0.446, len = Math.max(0.001, top - bot); sacks[i].position.y = (top + bot) / 2; sacks[i].scale.set(0.09 - 0.035 * s, s > 0.003 ? len / 2 : 0.001, 0.09 - 0.035 * s); sacks[i].visible = s > 0.003; });
  }
  function placeDuct(e, L, br) { // e — суналт, см; эхний зай 3 см
    const gap = 0.3 + e / 10; cross.position.x = XF + 0.3 + e / 10;
    thr.forEach((t, i) => { const r = 0.05 * Math.sqrt(0.3 / gap) * (1 - 0.6 * clamp(e / Math.max(1, L[i]), 0, 1) ** 4);
      if (!br[i]) { t.visible = true; thrB[i].visible = false; t.scale.set(gap, Math.max(0.004, r), Math.max(0.004, r)); t.position.x = XF + 0.14 + gap / 2; }
      else { const lb = 0.06 + 0.1 * clamp((e - L[i]) / 3, 0, 1); t.visible = thrB[i].visible = true; t.scale.set(lb, 0.012, 0.012); t.position.x = XF + 0.14 + lb / 2; thrB[i].scale.set(lb, 0.012, 0.012); thrB[i].position.x = XF + 0.14 + gap - lb / 2; } });
  }
  const DUCT_K = 1.6; // 5 см/мин → харагдацад ×96 хурдасгав (1 мин ≈ 0.63 с)

  const I = {
    title: "Битумын сорил: нэвтрэлт, зөөлрөх цэг, суналт, зуурамтгай чанар",
    goal: "Замын битумын үндсэн үзүүлэлтүүдийг стандарт аргаар тодорхойлж (<b>нэвтрэлт</b> 100 г/5 с/25 °C, <b>цагираг-бөмбөлөг</b> 5 °C/мин, <b>суналт</b> 5 см/мин, <b>эргэлтийн зуурамтгай</b>), Пфейфферийн <b>PI</b>, Фраасын цэгийн үнэлгээ, <b>холих/нягтруулах температур</b>-ыг тооцоолж, марк ба −40 °C-ын өвөлд тохирох эсэхийг дүгнэнэ.",
    kit: ["Пенетрометр, игл Ø1 мм, 100 г (ASTM D5 / ГОСТ 11501 / EN 1426)", "Цагираг-бөмбөлөгийн төхөөрөмж, 800 мл аяга, термометр (ASTM D36 / ГОСТ 11506 / EN 1427)", "Дуктилометр, «8»-ын хэвүүд (ASTM D113 / ГОСТ 11505)", "Эргэлтийн зуурамтгай хэмжигч + Thermosel (ASTM D4402 / AASHTO T 316)", "Усан ванн 25 ± 0.1 °C, RTFOT зуух (163 °C, 85 мин)"],
    theory: "<p><b>Нэвтрэлт</b> — 100 г игл 5 с-т битумд хэдэн 0.1 мм шигдсэнийг хэмжинэ (3 тодорхойлолт, зөрүү ≤ 4 нэгж Pen 50–149-д). <b>Зөөлрөх цэг</b> — ган бөмбөлөгтэй битумын давхарга 25.4 мм унжиж доод хавтанд хүрэх температур (2 утгын зөрүү ≤ 1 °C). <b>Суналт</b> — дээж тасрах хүртэлх урт, см.</p>" +
      "<p><b>Пфейфферийн PI:</b> A = (lg 800 − lg Pen<sub>25</sub>)/(ЦБ − 25) (ЦБ-д нэвтрэлт ≈ 800 гэж үзнэ), <b>PI = (20 − 500A)/(1 + 50A)</b>. Хоёр температурын нэвтрэлтээр: A = (lg P<sub>25</sub> − lg P<sub>15</sub>)/10. PI &lt; −1 — температурт мэдрэг (хүйтэнд хэврэг, халуунд зөөлөн), PI &gt; +1 — исэлдүүлсэн/полимер. Хейкеломын Фраасын цэг (нэвтрэлт 1.25): T<sub>F</sub> = 25 − (lg Pen<sub>25</sub> − lg 1.25)/A.</p>" +
      "<p><b>Зуурамтгай–температур (ASTM D2493):</b> lg lg η(сП) = A + VTS·lg T<sub>R</sub> (Ранкин). Холих — η = 0.17 ± 0.02 Па·с, нягтруулах — 0.28 ± 0.03 Па·с (Asphalt Institute).</p>" +
      "<p><b>Хүйтэн уур амьсгал:</b> УБ-д хамгийн хүйтэн сарын дундаж −21.6 °C, хучилтын гадаргуу −37…−40 °C хүрнэ. ГОСТ 9128-ын зөвлөмжөөр I бүсэд (сарын дундаж −20 °C-аас хүйтэн) БНД 90/130, 130/200 буюу ПБВ хэрэглэнэ; Фраасын цэг ≈ −18 °C ба түүнээс доош байх нь зүйтэй.</p>",
    safety: "Битумыг дээж бэлтгэхдээ 90 °C-аас (ЦБ-ээс) ихгүй халаа — галын эх үүсвэр, уур. Халуун битум арьсанд түлэгдэл үүсгэнэ: бээлий, нүдний шил. Мөнгөн устай термометр хагарвал тусгай журмаар цэвэрлэнэ.",
    steps: ["Нэвтрэлт: 25 °C-д 3 цэгт тодорхойлж дунджийг ав (15 °C-д давтвал PI-г 2 аргаар)", "Цагираг-бөмбөлөг: 5 °C-аас 5 °C/мин халааж хоёр бөмбөлөгний температурыг бүртгэ", "Суналт: 25 °C-ын усанд 5 см/мин татаж тасрах уртыг бүртгэ", "PI (Пфейффер), Фраасын цэгийг тооцоолж маркийн шаардлагатай харьцуул", "Зуурамтгай чанарыг 135, 165 °C-д хэмжиж холих/нягтруулах температурыг тогтоо", "−40 °C-ын өвөлтэй бүсэд тохирох эсэхийг дүгнэ (RTFOT-ын дараах өөрчлөлтийг шалга)"],
    params: [
      { k: "grade", n: "Битумын марк", opts: Object.entries(BG).map(([k, v]) => [k, v.n]), v: "b90130" },
      { k: "test", n: "Сорил", opts: Object.entries(TESTS), v: "pen" },
      { k: "tp", n: "Нэвтрэлтийн температур", opts: [[25, "25 °C (100 г, 5 с)"], [15, "15 °C (100 г, 5 с)"], [0, "0 °C (200 г, 60 с)"]], v: 25 },
      { k: "tv", n: "Зуурамтгайн температур", u: "°C", min: 120, max: 180, step: 5, v: 135 },
      { k: "rtfo", n: "RTFOT-оор хөгшрүүлсэн дээж", bool: true, v: false },
    ],
    actions: [{ k: "run", n: "Сорил эхлүүлэх", pri: true, icon: "play" }],
    chart: { x: "Хугацаа, с", y: "Нэвтрэлт, 0.1 мм", type: "line", series: [{ n: "Одоогийн", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }] },
    cols: ["Сорил", "Нөхцөл", "Үр дүн", "Нэгж", "Тайлбар"],
    view: { pos: [1.0, 6.0, 16.9], target: [0.8, 1.3, 0.2] },
    reset() {
      st = "idle"; tq = 0; run = null; D = { pen: [], sp: [], duct: [], visc: [] }; tr = { pen: [], sp: [], duct: [[], [], []] };
      spg.position.y = 0.525; pdl.set(0); placeRB([0, 0]); placeDuct(0, [1, 1, 1], [false, false, false]); hp.set(0); thC.scale.y = 0.35; bk.setColor("#cfe8ff", 0.45);
      chK = ""; useChart(test()); X.result(null); drawBoard();
    },
    onParam(k) {
      if (k === "test") { if (st === "idle") useChart(test()); }
      if (k === "grade" || k === "rtfo") { if (st === "idle") { D = { pen: [], sp: [], duct: [], visc: [] }; tr = { pen: [], sp: [], duct: [[], [], []] }; X.clearRows(); X.result(null); chK = ""; useChart(test()); placeRB([0, 0]); placeDuct(0, [1, 1, 1], [false, false, false]); spg.position.y = 0.525; pdl.set(0); } drawBoard(); }
      if (k === "grade" && chK === "duct") chartFor("duct");
    },
    onAction(k) { if (k === "run") start(); },
    tick(dt) {
      if (st === "pen") {
        tq += dt; const t = tq - 0.6, dur = run.dur, tc = dur === 60 ? 12 : 1; // 60 с-ийг 5 с-т харуулна
        if (t > 0) { const ts = Math.min(dur, t * tc), d = run.v * (1 - Math.exp(-ts / (dur * 0.24))) / (1 - Math.exp(-1 / 0.24)); spg.position.y = 0.525 - d / 1000; pdl.set(d / 10); if (tr.pen.length === 0 || ts - tr.pen[tr.pen.length - 1][0] * (dur / 5) >= dur / 50) { tr.pen.push([+(ts * 5 / dur).toFixed(2), +d.toFixed(1)]); if (chK === "pen") X.plotSet(0, tr.pen); } if (ts >= dur) finish(); }
      } else if (st === "sp") {
        tq += dt; const tmin = tq * 0.45, T = 5 + 5 * tmin; run.T = T; run.t = tmin; hp.set(0.7);
        const sag = run.sp.map((s, i) => run.hit[i] != null ? 1 : clamp(Math.exp((T - s) / 1.6), 0, 1));
        run.sp.forEach((s, i) => { if (run.hit[i] == null && T >= s) { run.hit[i] = +(s + X.noise(0.05)).toFixed(1); tr.spMark.push([+tmin.toFixed(2), run.hit[i]]); if (chK === "sp") X.chartCfg({ lines: spLines() }); } });
        placeRB(sag); thC.scale.y = 0.35 + 1.5 * clamp((T - 5) / 70, 0, 1);
        if (!tr.sp.length || tmin - tr.sp[tr.sp.length - 1][0] >= 0.25) { tr.sp.push([+tmin.toFixed(2), +T.toFixed(1)]); if (chK === "sp") X.plotSet(0, tr.sp); }
        if (run.hit.every((h) => h != null)) { hp.set(0); finish(); }
        else if (T > 95) { hp.set(0); X.note("Бөмбөлөг унасангүй — дээжийг шалгана уу", true); st = "idle"; run = null; }
      } else if (st === "duct") {
        tq += dt; const tmin = tq * DUCT_K, e = Math.min(100.5, 5 * tmin); run.e = e; run.t = tmin;
        run.L.forEach((L, i) => { if (!run.br[i] && e >= L) run.br[i] = true; });
        placeDuct(e, run.L, run.br); scrw.rotation.x = -tq * 8;
        run.L.forEach((L, i) => { const a = tr.duct[i]; if (!run.br[i] || !a.length || a[a.length - 1][1] < Math.min(L, 100)) { if (!a.length || tmin - a[a.length - 1][0] >= 0.25) a.push([+tmin.toFixed(2), +Math.min(e, L, 100).toFixed(1)]); } });
        if (chK === "duct") for (let i = 0; i < 3; i++) X.plotSet(i, tr.duct[i]);
        if (run.br.every(Boolean) || e >= 100) { run.L = run.L.map((L) => Math.min(L, e >= 100 ? 100 : L)); finish(); }
      } else if (st === "visc") {
        tq += dt; vsp.rotation.y += dt * 12;
        if (tq >= 2.4) finish();
      }
      // дэлгэц, шошго
      const p = prop();
      setS(vd.scr, st === "visc" ? ["20 RPM  SC4-27", `T ${run.T}.0 °C  ${tq < 1.2 ? "тогтворжиж…" : run.eta.toPrecision(3) + " Па·с"}`] : ["20 RPM  SC4-27", D.visc.length ? `${D.visc[D.visc.length - 1].T} °C  ${D.visc[D.visc.length - 1].eta.toPrecision(3)} Па·с` : "бэлэн"]);
      setS(vtc.scr, [`${st === "visc" ? run.T : +X.p.tv}.0 °C`]);
      setS(dlcd, [st === "duct" ? `${nf(run.e, 1)} см` : "5 см/мин"]);
      setL(lblP, st === "pen" ? `Нэвтрэлт: ${nf((0.525 - spg.position.y) * 1000, 0)} × 0.1 мм` : "Пенетрометр");
      setL(lblR, st === "sp" ? `T = ${nf(run.T, 1)} °C · ${run.hit.map((h) => h != null ? nf(h, 1) : "…").join(" / ")}` : "Цагираг-бөмбөлөг");
      setL(lblV, st === "visc" ? `${run.T} °C` : "Эргэлтийн зуурамтгай хэмжигч");
      setL(lblD, st === "duct" ? `Суналт ${nf(run.e, 1)} см · ${run.br.filter(Boolean).length}/3 тасарсан` : "Дуктилометр 25 °C");
      lblD.pos[0] = st === "duct" ? clamp(cross.position.x, XF + 1.5, D1 - 1.0) : DC + 2;
      void p;
    },
    read() {
      const r = results(), out = [["Сорил", TESTS[test()]]];
      if (st === "pen") out.push(["Нэвтрэлт", nf((0.525 - spg.position.y) * 1000, 0), "0.1 мм"]);
      if (st === "sp") out.push(["Усны T", nf(run.T, 1), "°C"], ["Хугацаа", nf(run.t, 1), "мин"]);
      if (st === "duct") out.push(["Суналт", nf(run.e, 1), "см"]);
      out.push(["Pen₂₅", isFinite(r.pen25) ? nf(r.pen25, 0) : "—", "0.1 мм"], ["ЦБ", isFinite(r.sp) ? nf(r.sp, 1) : "—", "°C"], ["PI", r.PI != null ? sg(r.PI, 2) : "—"], ["T_Фраас", r.TF != null ? sg(r.TF, 1) : "—", "°C"]);
      if (r.mix) out.push(["Холих / нягтруулах", `${nf((r.mix[0] + r.mix[1]) / 2, 0)} / ${nf((r.cmp[0] + r.cmp[1]) / 2, 0)}`, "°C"]);
      return out;
    },
    busy: () => st !== "idle",
    snap: () => ({ D, ck: chK }),
    load(s) {
      if (!s || !s.D) return; st = "idle"; run = null;
      const A = (a) => Array.isArray(a) ? a : [];
      D = { pen: A(s.D.pen).map((q) => ({ T: +q.T, v: +q.v })), sp: A(s.D.sp).map((q) => ({ a: +q.a, b: +q.b })), duct: A(s.D.duct).map((q) => ({ L: A(q.L).map(Number), max: !!q.max })), visc: A(s.D.visc).map((q) => ({ T: +q.T, eta: +q.eta })) };
      chK = ""; useChart(TESTS[s.ck] ? s.ck : test()); conclude();
    },
    dispose() { mtex.dispose(); scaleM.dispose(); thrGeo.dispose(); },
  };
  return I;
};

/* ======================= agg — Лос-Анжелесийн элэгдэл, хавтгай/сунасан ширхэг ======================= */
RD.agg = (X) => {
  const AG = {
    gran: { n: "Боржин (буталсан)", sh: "Боржин", la: 27, k100: 0.22, fi: 17, ei: 21, c: "#b9a99b", c2: "#7d6e64" },
    bas: { n: "Базальт (буталсан)", sh: "Базальт", la: 13.5, k100: 0.19, fi: 13, ei: 17, c: "#5a5f66", c2: "#30343a" },
    lime: { n: "Шохойн чулуу (буталсан)", sh: "Шохойн ч.", la: 31, k100: 0.24, fi: 15, ei: 19, c: "#d8d2c2", c2: "#aba38e" },
    grav: { n: "Голын хайрга (бутлаагүй)", sh: "Хайрга", la: 20, k100: 0.18, fi: 7, ei: 11, c: "#a38c6e", c2: "#6c858a", round: 1 },
  };
  const GD = { A: { n: "A: 37.5–9.5 мм, 12 бөмбөрцөг, 5000 г", nb: 12, m: 5000, f: 1.0, sz: 0.27, d: 25 }, B: { n: "B: 19–9.5 мм, 11 бөмбөрцөг, 5000 г", nb: 11, m: 5000, f: 1.03, sz: 0.19, d: 14 }, C: { n: "C: 9.5–4.75 мм, 8 бөмбөрцөг, 5000 г", nb: 8, m: 5000, f: 0.95, sz: 0.11, d: 7 }, D: { n: "D: 4.75–2.36 мм, 6 бөмбөрцөг, 5000 г", nb: 6, m: 5000, f: 0.9, sz: 0.07, d: 3.5 } };
  const CRU = { cone: { n: "Конусан бутлуур (кубик)", fi: 1.0, ei: 1.0 }, jaw: { n: "Хацарт бутлуур (1 шат)", fi: 1.55, ei: 1.35 }, vsi: { n: "Босоо роторт (VSI, кубикжуулсан)", fi: 0.7, ei: 0.75 } };
  const ag = () => AG[X.p.ag] || AG.gran, gd = () => GD[X.p.gd] || GD.B, cru = () => CRU[X.p.cr] || CRU.cone;
  const SPEC = [["Өнгөлгөө үе (хүнд хөдөлгөөн)", 25, 20], ["Өнгөлгөө үе (дунд/хөнгөн)", 30, 25], ["Холбох/доод үе", 35, 30], ["Суурь үе (буталсан чулуу)", 40, 35], ["Дэд суурь үе", 50, 40]];

  /* ---- 3D: ЛА бөмбөр ---- */
  const DX = -3.6, DZ = -0.4, AY = 4.35, R = 3.555, LEN = 5.08;
  const steel = X.mat("#9aa3ad", { m: 0.8, r: 0.35 }), dk = X.mat("#334155", { m: 0.4, r: 0.45 }), frame = X.mat("#2f5d8a", { m: 0.35, r: 0.5 });
  [-1, 1].forEach((s) => { X.add(X.box(0.7, AY + 0.1, 1.4, frame), DX + s * (LEN / 2 + 0.6), 0, DZ); X.add(X.box(0.9, 0.12, 2.6, frame), DX + s * (LEN / 2 + 0.6), 0, DZ); });
  [-1, 1].forEach((s) => { const a = X.add(X.cyl(0.14, 0.14, 1.0, steel, { seg: 16 }), DX + s * (LEN / 2 + 1.0), AY, DZ); a.rotation.z = s * Math.PI / 2; X.tag(a, "Тэнхлэгийн хошуу (бөмбөрийн дотор тэнхлэг байхгүй)"); });
  const mot = X.add(X.rbox(1.2, 1.4, 1.3, 0.08, "#475569", { m: 0.3, r: 0.5 }), DX - LEN / 2 - 1.65, 0, DZ + 0.6); X.tag(mot, "Мотор-редуктор, эргэлт тоологч (30–33 эрг/мин)");
  const cnt = X.screen(0.95, 0.4, { px: 240, bg: "#06140d" }); X.add(cnt.mesh, DX - LEN / 2 - 1.65, 0.95, DZ + 1.26);
  const dg = new T.Group(); X.add(dg, DX, AY, DZ);
  const shG = new T.CylinderGeometry(R, R, LEN, 56, 1, true); shG.rotateZ(Math.PI / 2);
  const shM = own(X, "#aeb6bf", { m: 0.7, r: 0.35, op: 0.28, side: 1 }); const shell = new T.Mesh(shG, shM); shell.renderOrder = 2; dg.add(shell);
  X.tag(shell, "Ган бөмбөр — дотор Ø711 мм, урт 508 мм (харагдацад тунгалаг харуулав)");
  [-1, 1].forEach((s) => { const e = new T.Mesh(new T.CircleGeometry(R + 0.05, 48), X.mat("#7b8794", { m: 0.75, r: 0.35, side: 2 })); e.rotation.y = Math.PI / 2; e.position.x = s * LEN / 2; dg.add(e); });
  [-1, 1].forEach((s) => { const rg = new T.Mesh(new T.TorusGeometry(R + 0.02, 0.07, 8, 56), steel); rg.rotation.y = Math.PI / 2; rg.position.x = s * LEN / 2; dg.add(rg); });
  const shelf = X.box(LEN - 0.04, 0.9, 0.08, X.mat("#64748b", { m: 0.7, r: 0.4 })); shelf.position.set(0, -R, 0); dg.add(shelf);
  X.tag(shelf, "Дотоод тавиур 90 мм — материалыг өргөж унагаана");
  const hatch = new T.Group(); hatch.position.set(0, R + 0.02, 0); dg.add(hatch);
  const hb = X.box(2.2, 0.08, 1.8, X.mat("#475569", { m: 0.6, r: 0.4 })); hatch.add(hb);
  [-0.6, 0.6].forEach((x) => { const h = X.box(0.08, 0.22, 0.5, steel); h.position.set(x, 0.08, 0); hatch.add(h); });
  X.tag(hb, "Тагтай нүх — дээж, бөмбөрцөг хийх/гаргах");
  const tray = X.add(X.box(4.6, 0.18, 2.4, X.mat("#94a3b8", { m: 0.6, r: 0.4 })), DX, 0, DZ + 0.2); X.tag(tray, "Гаргах тэвш");
  // бөөм: бөмбөрцөг ба дайрга (InstancedMesh, кадр бүрд матриц л шинэчилнэ)
  const NBM = 12, NAG = 72;
  const ballIM = new T.InstancedMesh(new T.SphereGeometry(0.234, 14, 10), X.mat("#d7dce2", { m: 0.95, r: 0.18 }), NBM); X.add(ballIM, 0, 0, 0); X.tag(ballIM, "Ган бөмбөрцөг Ø46.8 мм, 390–445 г");
  const agM = own(X, "#b9a99b", { r: 0.85, flat: true });
  const agIM = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), agM, NAG); X.add(agIM, 0, 0, 0); X.tag(agIM, "Дайргын дээж (5000 ± 10 г)");
  ballIM.frustumCulled = agIM.frustumCulled = false; ballIM.castShadow = agIM.castShadow = true;
  const dust = X.add(new T.Mesh(new T.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2), own(X, "#cfc6b6", { r: 1 })), DX, AY - R + 0.02, DZ); dust.scale.set(0.01, 0.01, 0.01); dust.visible = false;
  const rnd = rng(1234), P = [];
  for (let i = 0; i < NBM + NAG; i++) { const ball = i < NBM, th = (rnd() * 2 - 1) * 0.75 * (0.55 + 0.45 * rnd()), d = (ball ? 0.26 : 0.18) + rnd() * 0.75 * Math.cos(th / 0.75 * Math.PI / 2);
    P.push({ ball, x: (rnd() * 2 - 1) * (LEN / 2 - 0.35), sr: R - d, st: th, y: 0, z: 0, vy: 0, vz: 0, s: 0, ca: 0, cr: 0, rx: rnd() * 6, ry: rnd() * 6, sc: 0.7 + rnd() * 0.6, ty: 0, tz: 0, tx: 0 }); }
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3();

  /* ---- 3D: шигшүүр, жин, хавтгай/урт хэмжүүр ---- */
  const SX = 0.9, SZ = -0.9;
  const shk = X.add(X.rbox(1.6, 0.7, 1.6, 0.08, "#1f2937", { r: 0.5 }), SX, 0, SZ); X.tag(shk, "Шигшүүрийн сэгсрэгч");
  const sv = new T.Group(); X.add(sv, SX, 0.7, SZ);
  [["#c7ccd4", 0], ["#b6bcc4", 0.42], ["#c7ccd4", 0.84]].forEach(([c, y], i) => { const r = X.cyl(1.0, 1.0, 0.4, X.mat(c, { m: 0.8, r: 0.3 }), { seg: 32, open: true }); r.position.y = y; sv.add(r); const m = new T.Mesh(new T.CircleGeometry(0.98, 32), X.mat(i === 1 ? "#475569" : "#64748b", { m: 0.6, r: 0.5, side: 2 })); m.rotation.x = -Math.PI / 2; m.position.y = y + 0.05; sv.add(m); });
  const svPile = X.cyl(0.8, 0.2, 0.18, agM, { seg: 14 }); svPile.position.y = 0.9; sv.add(svPile); svPile.visible = false;
  X.tag(sv, "Шигшүүр 1.70 мм (№12) — элэгдсэн нарийн хэсгийг ялгана");
  const lblS = X.label("", [SX, 2.35, SZ]);
  const BLX = 0.9, BLZ = 1.75;
  const bal = X.device({ w: 1.7, h: 0.5, d: 1.4, color: "#e5e7eb", screen: { w: 1.1, h: 0.26, y: 0.3, bg: "#06140d", px: 300 } }); X.add(bal.g, BLX, 0, BLZ); X.tag(bal.g, "Техникийн жин 0.1 г");
  X.add(X.cyl(0.62, 0.62, 0.04, steel, { seg: 28 }), BLX, 0.5, BLZ - 0.1);
  const balPile = X.add(X.cyl(0.5, 0.12, 0.2, agM, { seg: 14 }), BLX, 0.54, BLZ - 0.1); balPile.visible = false;
  // хавтгайн (зузааны) хэмжүүр ба уртын хэмжүүр (BS 812-105, EN 933-3/4)
  const GX = 4.3, GZ = 1.55;
  const [gcv, gc] = canvas(512, 160); gc.fillStyle = "#cbd5e1"; gc.fillRect(0, 0, 512, 160);
  [[4.9, "6.3–10"], [7.2, "10–14"], [10.2, "14–20"], [14.4, "20–28"], [19.7, "28–37.5"]].forEach(([w, t], i) => { const x = 20 + i * 98, ww = 10 + w * 3; gc.fillStyle = "#0f172a"; gc.fillRect(x, 26, ww, 90); gc.font = F(17, 800); gc.fillStyle = "#1e293b"; gc.fillText(t, x - 6, 146); gc.fillText(w + " мм", x - 6, 18); });
  const gtex = ctex(gcv), gmat = new T.MeshStandardMaterial({ map: gtex, metalness: 0.6, roughness: 0.4 });
  const gaugeT = X.add(new T.Mesh(new T.BoxGeometry(2.6, 0.04, 0.8), [steel, steel, gmat, steel, steel, steel]), GX - 1.3, 0.62, GZ); X.tag(gaugeT, "Зузааны хэмжүүр: ангархайн өргөн = 0.6 × фракцын дундаж хэмжээ");
  [-1.2, 1.2].forEach((x) => X.add(X.box(0.08, 0.6, 0.7, steel), GX - 1.3 + x, 0, GZ));
  const gaugeL = new T.Group(); X.add(gaugeL, GX + 1.35, 0, GZ);
  gaugeL.add(X.box(2.4, 0.1, 0.5, X.mat("#b45309", { m: 0.5, r: 0.4 })));
  [-1.05, -0.65, -0.1, 0.55, 1.15].forEach((x, i) => { const p = X.cyl(0.03, 0.03, 0.55 - i * 0.04, steel, { seg: 8 }); p.position.set(x, 0.1, 0); gaugeL.add(p); });
  X.tag(gaugeL, "Уртын хэмжүүр: шонгийн зай = 1.8 × фракцын дундаж хэмжээ");
  const fp = [[GX - 1.8, GZ + 0.95], [GX - 0.8, GZ + 0.95], [GX + 0.85, GZ + 0.95], [GX + 1.85, GZ + 0.95]].map(([x, z]) => { const m = X.add(new T.Mesh(new T.ConeGeometry(0.42, 1, 10).translate(0, 0.5, 0), agM), x, 0, z); m.scale.y = 0.01; m.visible = false; return m; });
  const lblF = X.label("", [GX, 1.55, GZ + 0.6]);

  /* ---- самбар ---- */
  const bd = board(X, 5.2, 3.0, { px: 1280, y: 1.0 }); X.add(bd.g, 4.6, 0, -2.85); X.tag(bd.g, "Дүүргэгчийн үнэлгээ ба шаардлага (EN 13043 ангилал)");
  const lblD = X.label("", [DX, AY + R + 0.7, DZ]);

  /* ---- төлөв ---- */
  let st = "idle", tq = 0, rev = 0, ang = 0, prevA = 0, run = null, res = {}, fiRun = null, fiOn = false, fiT = 0;
  // хурдасгасан горим: эргэлт тоологч 125 эрг/с (500 эргэлт ≈ 4 с), удаан горим: 20 эрг/с (≈ 25 с) — бөмбөр өөрөө харагдацад ~45 эрг/мин эргэнэ
  const tempo = () => X.p.fast ? { rate: 125, load: 0.6, p100: 0.8, dump: 1.0, sieve: 1.2, weigh: 0.6 } : { rate: 20, load: 1.2, p100: 1.4, dump: 1.6, sieve: 2.2, weigh: 1.0 };
  const cat = (v, list) => { for (const c of list) if (v <= c) return c; return null; };
  function paint() { const a = ag(); agM.color.copy(X.col(a.c)); agM.needsUpdate = true; }
  function laTrue() { const a = ag(), g = gd(); return a.la * g.f; }
  function startLA() {
    if (st !== "idle") { X.note("Төхөөрөмж ажиллаж байна — дуусахыг хүлээнэ үү", true); return; }
    const a = ag(), g = gd(), la = laTrue(), p = Math.log(a.k100) / Math.log(0.2);
    run = { k: X.p.ag, g: X.p.gd, la, p, m1: +(g.m + X.noise(4)).toFixed(1), l100: null, nb: g.nb, tp: tempo() }; rev = 0; st = "load"; tq = 0; paint();
    P.forEach((q, i) => { q.s = 3; q.x = (q.ball ? 1 : 1) * q.x; q.y = R + 0.6 + (i % 7) * 0.15; q.z = (i % 5 - 2) * 0.25; q.vy = 0; q.vz = 0; });
    dust.visible = false; svPile.visible = balPile.visible = false; X.step(0);
  }
  function lossAt(n) { return run.la * (n / 500) ** run.p; }
  function slotPos(q, tilt, t, j) { const a = q.st + tilt; q.ty = -q.sr * Math.cos(a) + j * 0.02 * Math.sin(t * 9 + q.rx * 3); q.tz = -q.sr * Math.sin(a) + j * 0.02 * Math.sin(t * 7 + q.ry * 3); }
  function updParticles(dt, t) {
    const rot = st === "rot", tilt = rot ? -0.38 : 0, g = gd(), wear = run && rev > 0 ? lossAt(rev) / 100 : 0;
    let ib = 0, ia = 0;
    for (const q of P) {
      if (q.ball && ib >= (run ? run.nb : g.nb)) { m4.makeScale(0, 0, 0); ballIM.setMatrixAt(ib++, m4); continue; }
      if (q.s === 0) { slotPos(q, tilt, t, rot ? 1 : 0); q.y += (q.ty - q.y) * Math.min(1, dt * 10); q.z += (q.tz - q.z) * Math.min(1, dt * 10); }
      else if (q.s === 1) { const a = ang + q.ca; q.y = -q.cr * Math.cos(a); q.z = -q.cr * Math.sin(a); if (((ang % TAU) + TAU) % TAU > 2.1 + q.cr * 0.05) { q.s = 2; q.vy = 0; q.vz = 2.0; } }
      else if (q.s === 2) { q.vy -= 98 * dt * 0.35; q.y += q.vy * dt; q.z += q.vz * dt; slotPos(q, tilt, t, 0); if (q.y <= q.ty + 0.15) q.s = 0; }
      else if (q.s === 3) { q.vy -= 98 * dt * 0.35; q.y += q.vy * dt; slotPos(q, tilt, t, 0); if (q.y <= q.ty) { q.y = q.ty; q.s = 0; } q.z += (q.tz - q.z) * Math.min(1, dt * 4); }
      else if (q.s === 4) { q.vy -= 98 * dt * 0.35; q.y += q.vy * dt; const fy = -AY + 0.18 + (q.ball ? 0.234 : 0.1); if (q.y <= fy) { q.y = fy; q.vy = 0; } }
      const wx = DX + q.x, wy = AY + q.y, wz = DZ + q.z;
      if (q.ball) { m4.makeTranslation(wx, wy, wz); ballIM.setMatrixAt(ib++, m4); }
      else { const sz = (run ? GD[run.g].sz : g.sz) * q.sc * (1 - 0.5 * wear); e4.set(q.rx + (q.s === 1 ? ang : 0), q.ry, q.rx * 0.5); q4.setFromEuler(e4); s4.set(sz * 1.15, sz * (ag().round ? 0.85 : 0.7), sz); v4.set(wx, wy, wz); m4.compose(v4, q4, s4); agIM.setMatrixAt(ia++, m4); }
    }
    ballIM.instanceMatrix.needsUpdate = true; agIM.instanceMatrix.needsUpdate = true;
  }
  function pickUp() { let n = 0; for (const q of P) { if (q.s !== 0 || n > 16) continue; if (Math.abs(q.st) < 0.55 && Math.random() < 0.55) { q.s = 1; q.cr = clamp(q.sr, R - 0.85, R - 0.2); q.ca = 0.06 + Math.random() * 0.12; n++; } } }
  function finishLA() {
    const a = AG[run.k], g = GD[run.g], loss = run.la + X.noise(0.35), m2 = +(run.m1 * (1 - loss / 100)).toFixed(1), LA = (run.m1 - m2) / run.m1 * 100;
    const r = res[run.k] || (res[run.k] = {}); r.la = LA; r.g = run.g; r.r100 = run.l100 != null ? run.l100 / LA : null;
    X.row(["ЛА элэгдэл", `${a.sh} · ${run.g}`, nf(run.m1, 1), nf(m2, 1), nf(LA, 1) + (r.r100 != null ? ` (LA₁₀₀/LA₅₀₀ = ${nf(r.r100, 2)})` : "")]);
    X.step(1); X.step(2); run.m2 = m2; run.LA = LA; conclude(); X.sync();
  }
  function startFI() {
    if (fiOn) { X.note("Хэлбэрийн ялгалт явагдаж байна — дуусахыг хүлээнэ үү", true); return; }
    if (st !== "idle" && run && run.k !== X.p.ag) { X.note("ЛА туршилт өөр чулуугаар явагдаж байна — чулууны төрлийг буцааж сонго", true); return; }
    const a = ag(), c = cru(), cf = a.round ? { fi: 1, ei: 1 } : c;
    fiRun = { k: X.p.ag, fi: clamp(a.fi * cf.fi + X.noise(0.8), 2, 60), ei: clamp(a.ei * cf.ei + X.noise(0.9), 2, 60), m: +(3000 + X.noise(40)).toFixed(0), cr: a.round ? "—" : X.p.cr };
    fiOn = true; fiT = 0; paint(); fp.forEach((m) => { m.visible = true; m.scale.y = 0.01; }); X.step(3);
  }
  function finishFI() {
    const a = AG[fiRun.k], r = res[fiRun.k] || (res[fiRun.k] = {}); r.fi = fiRun.fi; r.ei = fiRun.ei; r.cr = fiRun.cr;
    const mf = fiRun.m * fiRun.fi / 100, me = fiRun.m * fiRun.ei / 100;
    X.row(["Хавтгайн индекс FI", `${a.sh}${a.round ? "" : " · " + CRU[fiRun.cr].n.split(" (")[0]}`, String(fiRun.m), nf(mf, 0) + " (ангархайгаар өнгөрсөн)", nf(fiRun.fi, 1)]);
    X.row(["Сунасан ширхгийн индекс EI", a.sh, String(fiRun.m), nf(me, 0) + " (шонд тогтсон)", nf(fiRun.ei, 1)]);
    X.step(4); conclude(); X.sync();
  }
  function suit(r) { if (r.la == null) return null; const fi = r.fi ?? 0; for (const [n, l, f] of SPEC) if (r.la <= l && fi <= f) return n; return "Шаардлага хангахгүй (LA > 50)"; }
  function conclude() {
    drawBoard(); plotBars();
    const k = X.p.ag, r = res[k], a = ag(); if (!r) { X.result(null); return; }
    const parts = [];
    if (r.la != null) parts.push(`${a.n}: Лос-Анжелесийн элэгдэл <b>LA = ${nf(r.la, 1)} %</b> (EN 13043: LA<sub>${cat(r.la, [15, 20, 25, 30, 35, 40, 50]) ?? ">50"}</sub>)${r.r100 != null ? `, LA₁₀₀/LA₅₀₀ = ${nf(r.r100, 2)} ${r.r100 <= 0.2 ? "(жигд хатуулагтай)" : "(> 0.20 — гадаргуу нь сул/өгөршсөн ширхэг их)"}` : ""}`);
    if (r.fi != null) parts.push(`хавтгайн индекс <b>FI = ${nf(r.fi, 1)} %</b> (FI<sub>${cat(r.fi, [10, 15, 20, 25, 35, 50]) ?? ">50"}</sub>), сунасан <b>EI = ${nf(r.ei, 1)} %</b>`);
    const s = suit(r);
    X.result(parts.join("; ") + ". " + (s ? `Хамгийн өндөр зориулалт: <b>${s}</b>${r.fi == null ? " (FI-г тодорхойлоогүй тул зөвхөн LA-аар)" : ""}.` : "") + (r.fi != null && r.fi > 25 && !a.round ? " Хавтгай ширхэг их — хацарт бутлуурын дараа конус/VSI-гаар кубикжуулах нь зүйтэй." : ""));
    if (s) X.step(5);
  }
  function plotBars() { const L = Object.entries(res).filter(([, r]) => r.la != null).map(([k, r]) => [AG[k].sh, +r.la.toFixed(1), k === "bas" ? "#475569" : k === "gran" ? "#b45309" : k === "lime" ? "#a8a29e" : "#0891b2"]); X.bars(L); }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Дүүргэгчийн физик-механик үзүүлэлт (ASTM C131 / EN 1097-2, EN 933-3/4)", 22, 32, { f: F(27, 800) });
      const cols = [["Чулуу", 24], ["LA, %", 330], ["LA₁₀₀/₅₀₀", 470], ["FI, %", 640], ["EI, %", 760], ["Зориулалт", 870]];
      c.fillStyle = "#e2e8f0"; c.fillRect(12, 60, W - 24, 46); cols.forEach(([n, x]) => txt(c, n, x, 83, { f: F(22, 800), c: "#334155" }));
      Object.keys(AG).forEach((k, i) => { const r = res[k] || {}, y = 136 + i * 58, a = AG[k];
        if (i % 2) { c.fillStyle = "#f8fafc"; c.fillRect(12, y - 29, W - 24, 58); }
        txt(c, a.sh, 24, y, { f: F(23, 700) }); txt(c, r.la != null ? nf(r.la, 1) : "—", 330, y, { f: F(24, 800), c: r.la != null ? (r.la <= 25 ? "#15803d" : r.la <= 40 ? "#b45309" : "#b91c1c") : "#94a3b8" });
        txt(c, r.r100 != null ? nf(r.r100, 2) : "—", 470, y, { f: F(23, 700) }); txt(c, r.fi != null ? nf(r.fi, 1) : "—", 640, y, { f: F(24, 800), c: r.fi != null ? (r.fi <= 20 ? "#15803d" : "#b45309") : "#94a3b8" }); txt(c, r.ei != null ? nf(r.ei, 1) : "—", 760, y, { f: F(23, 700) });
        const s = suit(r); txt(c, s ? s.replace(" (буталсан чулуу)", "") : "—", 870, y, { f: F(19, 700), c: "#1e293b" }); });
      const y0 = 136 + 4 * 58 + 10; txt(c, "Шаардлага (LA ≤ / FI ≤):", 24, y0 + 10, { f: F(21, 800), c: "#334155" });
      SPEC.forEach(([n, l, f], i) => txt(c, `${n}: ${l} / ${f}`, 24 + (i % 2) * 610, y0 + 50 + Math.floor(i / 2) * 36, { f: F(19, 600), c: "#475569" }));
    });
  }

  const I = {
    title: "Лос-Анжелесийн элэгдэл ба ширхгийн хэлбэр",
    goal: "Дайргыг ган бөмбөрцөгтэй бөмбөрт <b>500 эргэлт</b> (30–33 эрг/мин) эргүүлж <b>1.7 мм</b>-ийн шигшүүрээр ялгаж элэгдлийн алдагдал LA %-ийг тодорхойлно; хавтгай ба сунасан ширхгийн индексийг хэмжиж, чулууны төрөл тус бүрийг замын аль үед хэрэглэж болохыг шийднэ.",
    kit: ["Лос-Анжелесийн машин: бөмбөр Ø711 × 508 мм, тавиур 90 мм (ASTM C131 / AASHTO T 96 / EN 1097-2 / ГОСТ 8269.0)", "Ган бөмбөрцөг Ø46.8 мм, 390–445 г (A: 12, B: 11, C: 8, D: 6 ширхэг)", "Шигшүүр 1.70 мм (№12), сэгсрэгч, хатаах шүүгээ 110 °C", "Жин 5 кг / 0.1 г", "Зузааны хэмжүүр (ангархай 0.6·d), уртын хэмжүүр (шон 1.8·d) — BS 812-105, EN 933-3"],
    theory: "<p><b>LA = (m₁ − m₂)/m₁ · 100 %</b>; m₁ — анхны масс, m₂ — 500 эргэлтийн дараа 1.7 мм шигшүүр дээр үлдсэн (угааж хатаасан) масс. Бөмбөрцгийн тоо, шигшилтийн ангиллыг дээжийн бүдүүнээс хамааруулж сонгоно (A–D). LA₁₀₀/LA₅₀₀ ≤ 0.20 бол чулуу жигд хатуулагтай. Бодит туршилтад 500 эргэлт 30–33 эрг/мин хурдаар ≈ 15–17 мин үргэлжилнэ (энд хугацааг хурдасгав).</p>" +
      "<p><b>Хавтгайн индекс FI</b> = ангархайгаар (0.6·d) өнгөрсөн масс / нийт · 100; <b>сунасан ширхгийн индекс EI</b> = шонд (1.8·d) тогтсон масс / нийт · 100. Хавтгай, сунасан ширхэг нягтруулахад хугарч, хольцын VMA, тогтворжилтыг муутгана.</p>" +
      "<p><b>Шаардлага (EN 13043 ангилал, ердийн практик):</b> өнгөлгөө үе хүнд хөдөлгөөн LA ≤ 25, FI ≤ 20; дунд/хөнгөн LA ≤ 30, FI ≤ 25; холбох үе LA ≤ 35; буталсан чулуун суурь LA ≤ 40 (AASHTO M 147: ≤ 50); дэд суурь LA ≤ 50. Базальт ~10–18 %, боржин ~20–35 %, шохойн чулуу ~25–40 %.</p>",
    safety: "Бөмбөр эргэж байхад хамгаалалтын хашлага дотор орохгүй; тагийг бэхэлсний дараа асаана. Бөмбөрцөг хүнд (≈ 5 кг нийт) — хөлөө хамгаал. Шигшихэд тоос гарна — амны хаалт.",
    steps: ["Дээжийг угааж хатааж шигшилтийн ангиллын дагуу 5000 ± 10 г бэлтгэнэ", "Бөмбөрцгийн хамт бөмбөрт хийж 500 эргэлт эргүүлнэ (100 эргэлтэд завсрын хэмжилт сонгож болно)", "1.70 мм шигшүүрээр ялгаж үлдэгдлийг угааж хатаагаад жигнэж LA %-ийг тооцно", "Зузааны хэмжүүрээр хавтгай ширхгийг ялгана", "Уртын хэмжүүрээр сунасан ширхгийг ялгаж FI, EI-г тооцно", "LA, FI-г шаардлагатай харьцуулж давхаргын зориулалтыг тогтооно; бусад чулуутай харьцуул"],
    params: [
      { k: "ag", n: "Чулууны төрөл", opts: Object.entries(AG).map(([k, v]) => [k, v.n]), v: "gran" },
      { k: "gd", n: "Шигшилтийн ангилал (ASTM C131)", opts: Object.entries(GD).map(([k, v]) => [k, v.n]), v: "B" },
      { k: "cr", n: "Бутлах технологи", opts: Object.entries(CRU).map(([k, v]) => [k, v.n]), v: "cone" },
      { k: "i100", n: "100 эргэлтэд завсрын хэмжилт", bool: true, v: true },
      { k: "fast", n: "Хурдасгасан горим (500 эргэлт ≈ 4 с; унтраавал ≈ 25 с)", bool: true, v: true },
    ],
    actions: [{ k: "la", n: "ЛА туршилт (500 эргэлт)", pri: true, icon: "play" }, { k: "fi", n: "Хавтгай/сунасан ширхэг", icon: "search" }],
    chart: { x: "Чулуу", y: "LA элэгдэл, %", type: "line", yr: [0, 50], lines: [{ y: 25, n: "өнгөлгөө ≤ 25", c: "#16a34a" }, { y: 40, n: "суурь ≤ 40", c: "#e11d48" }] },
    cols: ["Сорил", "Дээж", "Анхны масс, г", "Үлдсэн/ялгасан, г", "Үр дүн, %"],
    view: { pos: [0.2, 9.6, 19.6], target: [0.2, 3.5, -0.4] },
    reset() {
      st = "idle"; tq = 0; rev = 0; ang = 0; prevA = 0; run = null; fiRun = null; fiOn = false; fiT = 0; res = {}; dg.rotation.x = 0; hatch.rotation.x = 0;
      P.forEach((q) => { q.s = 0; slotPos(q, 0, 0, 0); q.y = q.ty; q.z = q.tz; }); paint(); dust.visible = false; svPile.visible = balPile.visible = false; fp.forEach((m) => (m.visible = false));
      X.bars([]); X.result(null); drawBoard();
    },
    onParam(k) { if (k === "ag" && st === "idle" && !fiOn) { paint(); conclude(); } },
    onAction(k) { if (k === "la") startLA(); else if (k === "fi") startFI(); },
    tick(dt, t) {
      if (st === "load") { tq += dt; if (tq > run.tp.load) { st = "rot"; tq = 0; } }
      else if (st === "rot") {
        tq += dt; const w = TAU * 0.75; ang += w * dt; dg.rotation.x = ang;
        if (Math.floor(ang / TAU) > Math.floor(prevA / TAU)) pickUp(); prevA = ang;
        rev = Math.min(500, Math.floor(tq * run.tp.rate));
        const l = lossAt(Math.max(rev, 1)); dust.visible = rev > 5; dust.scale.set(LEN / 2 * 0.75 * Math.min(1, l / 30 + 0.2), 0.08 + l / 100 * 1.2, 1.1 * Math.min(1, l / 30 + 0.2));
        if (X.p.i100 && run.l100 == null && rev >= 100) { run.l100 = lossAt(100) + X.noise(0.25); st = "p100"; tq = 0; X.note(`100 эргэлт: шигшиж жигнэв — алдагдал ${nf(run.l100, 1)} %; материалыг буцааж хийнэ`); }
        if (rev >= 500) { st = "dump"; tq = 0; P.forEach((q) => { q.s = 4; q.vy = 0; }); hatch.rotation.x = 0; X.step(1); }
      }
      else if (st === "p100") { tq += dt; if (tq > run.tp.p100) { st = "rot"; tq = 100 / run.tp.rate; } }
      else if (st === "dump") { tq += dt; const k = ease(clamp(tq / (run.tp.dump * 0.5), 0, 1)); dg.rotation.x = ang + (Math.PI - ((ang % TAU) + TAU) % TAU) * k; dust.visible = false; if (tq > run.tp.dump) { st = "sieve"; tq = 0; svPile.visible = true; } }
      else if (st === "sieve") { tq += dt; sv.position.x = SX + 0.04 * Math.sin(tq * 40); sv.rotation.y = 0.05 * Math.sin(tq * 23); if (tq > run.tp.sieve) { sv.position.x = SX; sv.rotation.y = 0; st = "weigh"; tq = 0; balPile.visible = true; } }
      else if (st === "weigh") { tq += dt; if (tq > run.tp.weigh) { st = "idle"; finishLA(); } }
      if (fiOn) { fiT += dt; const u = clamp(fiT / 3.0, 0, 1), f = fiRun; gaugeT.position.y = 0.62 + 0.01 * Math.sin(fiT * 30);
        const hs = [f.fi, 100 - f.fi, f.ei, 100 - f.ei].map((v) => 0.02 + 0.6 * v / 100 * ease(u)); fp.forEach((m, i) => { m.scale.set(0.5 + 0.5 * hs[i] / 0.6, Math.max(0.01, hs[i]), 0.5 + 0.5 * hs[i] / 0.6); });
        if (u >= 1) { gaugeT.position.y = 0.62; fiOn = false; finishFI(); } }
      updParticles(dt, t);
      const m = st === "weigh" || (st === "idle" && run && run.m2) ? `${nf(run.m2, 1)} г` : st === "load" && run ? `${nf(run.m1, 1)} г` : "0.0 г";
      setS(bal.scr, [m]);
      setS(cnt, [st === "rot" || st === "p100" ? `${rev} эрг.` : run && rev ? `${rev} эрг.` : "0 эрг."]);
      setL(lblD, st === "rot" ? `Эргэлт ${rev}/500 · ${nf(lossAt(Math.max(rev, 1)), 1)} % нунтаглагдсан (тооцоот)` : st === "p100" ? "100 эргэлт — завсрын шигшилт" : "Лос-Анжелесийн машин");
      setL(lblS, st === "sieve" ? "Шигшиж байна…" : run && run.LA != null ? `Үлдсэн m₂ = ${nf(run.m2, 1)} г` : "Шигшүүр 1.70 мм");
      setL(lblF, fiOn ? "Ангархай / шонгоор ялгаж байна…" : res[X.p.ag]?.fi != null ? `FI ${nf(res[X.p.ag].fi, 1)} % · EI ${nf(res[X.p.ag].ei, 1)} %` : "Хэлбэрийн хэмжүүрүүд");
    },
    read() {
      const r = res[X.p.ag] || {}, out = [["Чулуу", ag().sh], ["Эргэлт", st === "idle" && !run ? "—" : `${rev} / 500`]];
      if (run) out.push(["m₁", nf(run.m1, 1), "г"], ["Бөмбөрцөг", `${run.nb} ш`]);
      out.push(["LA", r.la != null ? nf(r.la, 1) : "—", "%"], ["FI / EI", r.fi != null ? `${nf(r.fi, 1)} / ${nf(r.ei, 1)}` : "—", "%"]);
      return out;
    },
    busy: () => st !== "idle" || fiOn,
    snap: () => ({ res }),
    load(s) { if (!s || !s.res || typeof s.res !== "object") return; fiOn = false; res = {}; for (const [k, r] of Object.entries(s.res)) if (AG[k] && r) res[k] = { la: r.la != null ? +r.la : null, r100: r.r100 != null ? +r.r100 : null, fi: r.fi != null ? +r.fi : null, ei: r.ei != null ? +r.ei : null, g: r.g, cr: r.cr }; st = "idle"; conclude(); },
    dispose() { gtex.dispose(); gmat.dispose(); ballIM.geometry.dispose(); agIM.geometry.dispose(); ballIM.dispose?.(); agIM.dispose?.(); },
  };
  return I;
};

/* ======================= pave — AASHTO-93 уян хучилт, хөлдөлтийн шалгалт, FWD ======================= */
RD.pave = (X) => {
  const ZR = { 80: -0.841, 85: -1.037, 90: -1.282, 95: -1.645, 99: -2.327 }, S0 = 0.45, P0 = 4.2, A1 = 0.44, A2 = 0.14, A3 = 0.11, EB = 30000, ESB = 15000, IN = 2.54;
  const SOIL = {
    sand: { n: "Элс, хайргатай элс (SW–SP)", kf: 0, w: 0.08, rd: 1800, k: 2.2, c: "#c9ab72" },
    loam: { n: "Шавранцар элсэрхэг (SM–CL)", kf: 0.45, w: 0.15, rd: 1750, k: 1.7, c: "#9c7b55" },
    silt: { n: "Лёссжсон тоосорхог (ML) — хөлдөлтөнд мэдрэг", kf: 0.6, w: 0.21, rd: 1600, k: 1.5, c: "#b8925f" },
  };
  const DR = { ex: ["Маш сайн (2 цаг)", 1.2], gd: ["Сайн (1 хоног)", 1.0], fr: ["Дунд (1 долоо хоног)", 0.9], pr: ["Муу (1 сар)", 0.75] };
  const FAIR = 2400, NF = 0.9, LAM = 0.9; // УБ-ын агаарын хөлдөлтийн индекс ≈ 2400 °C·хоног, гадаргуугийн n-коэф., Стефаны засвар
  const soil = () => SOIL[X.p.soil] || SOIL.loam;

  // AASHTO-93: log W18 = ZR·S0 + 9.36 log(SN+1) − 0.20 + log(ΔPSI/2.7)/(0.40 + 1094/(SN+1)^5.19) + 2.32 log MR − 8.07
  const aashto = (SN, MR, zr, dpsi) => zr * S0 + 9.36 * Math.log10(SN + 1) - 0.20 + Math.log10(dpsi / 2.7) / (0.40 + 1094 / (SN + 1) ** 5.19) + 2.32 * Math.log10(MR) - 8.07;
  function solveSN(W, MR, zr, dpsi) { const t = Math.log10(Math.max(W, 1)); let lo = 0.05, hi = 25, it = 0; if (aashto(lo, MR, zr, dpsi) >= t) return lo; if (aashto(hi, MR, zr, dpsi) < t) return hi; while (hi - lo > 1e-4 && it++ < 80) { const m = (lo + hi) / 2; if (aashto(m, MR, zr, dpsi) < t) lo = m; else hi = m; } return (lo + hi) / 2; }
  const minT = (W) => W <= 5e4 ? [1.0, 4] : W <= 1.5e5 ? [2.0, 4] : W <= 5e5 ? [2.5, 4] : W <= 2e6 ? [3.0, 6] : W <= 7e6 ? [3.5, 6] : [4.0, 6];
  const up5 = (v) => Math.ceil(v * 2 - 1e-9) / 2;
  function design() {
    const w1 = +X.p.w18 * 1e6, g = +X.p.gr / 100, n = +X.p.yrs, W = g > 1e-6 ? w1 * ((1 + g) ** n - 1) / g : w1 * n;
    const zr = ZR[+X.p.rel] ?? -1.282, dpsi = P0 - +X.p.pt, MR = 1500 * +X.p.cbr, m = (DR[X.p.dr] || DR.gd)[1];
    const SN = solveSN(W, MR, zr, dpsi), SN1 = solveSN(W, EB, zr, dpsi), SN2 = solveSN(W, ESB, zr, dpsi), [m1, m2] = minT(W);
    const D1 = Math.max(m1, up5(SN1 / A1)), S1 = A1 * D1, D2 = Math.max(m2, up5(Math.max(0, SN2 - S1) / (A2 * m))), S2 = S1 + A2 * m * D2;
    let D3 = up5(Math.max(0, SN - S2) / (A3 * m)); if (D3 > 0 && D3 < 4) D3 = 4;
    const SNp = S2 + A3 * m * D3, s = soil();
    const L = [{ k: "ac", n: "Асфальтбетон", h: D1 * IN / 100, E: 3500, kT: 1.4, Lh: 0 }, { k: "base", n: "Буталсан чулуун суурь", h: D2 * IN / 100, E: 250, kT: 1.9, Lh: 2200 * 0.03 * 334e3 }];
    if (D3 > 0) L.push({ k: "sub", n: "Хайрга-элсэн дэд суурь", h: D3 * IN / 100, E: 140, kT: 1.9, Lh: 2100 * 0.05 * 334e3 });
    const tot0 = L.reduce((a, l) => a + l.h, 0);
    let zf = frost(L, s), need = s.kf * zf, fpl = 0;
    if (X.p.frost && need > tot0 + 1e-6) { for (let i = 0; i < 4; i++) { fpl = Math.ceil((need - tot0) * 20) / 20; const L2 = L.concat([{ k: "fpl", n: "Хөлдөлтөөс хамгаалах элс", h: fpl, E: 120, kT: 1.6, Lh: 1900 * 0.06 * 334e3 }]); zf = frost(L2, s); need = s.kf * zf; if (fpl >= need - tot0 - 1e-6) break; } L.push({ k: "fpl", n: "Хөлдөлтөөс хамгаалах элс", h: fpl, E: 120, kT: 1.6, Lh: 1900 * 0.06 * 334e3 }); }
    const tot = L.reduce((a, l) => a + l.h, 0);
    return { W, w1, g, n, zr, dpsi, MR, m, SN, SN1, SN2, D1, D2, D3, SNp, L, tot, zf, need, fpl, frostOK: tot >= need - 1e-6, s };
  }
  // олон давхаргат Стефаны томьёо (Алдрич–Паулсон маягийн нийлбэр, λ засвартай)
  function frost(L, s) {
    let F = LAM * LAM * FAIR * NF * 86400, R = 0, z = 0;
    for (const l of L.concat([{ h: 99, kT: s.k, Lh: s.rd * s.w * 334e3 }])) {
      if (l.Lh <= 0) { R += l.h / l.kT; z += l.h; continue; }
      const need = l.Lh * l.h * (R + l.h / (2 * l.kT));
      if (F >= need) { F -= need; R += l.h / l.kT; z += l.h; continue; }
      const x = l.kT * (-R + Math.sqrt(R * R + 2 * F / (l.Lh * l.kT))); return z + Math.max(0, x);
    }
    return z;
  }

  /* ---- FWD-ийн шууд загвар (Одемарк + Буссинеск) ба буцаах тооцоо (AASHTO-93 III хэсэг) ---- */
  const RS = [0, 200, 300, 450, 600, 900, 1200, 1500], AP = 0.15; // геофон (мм), хавтангийн радиус (м)
  const Eac = (T) => clamp(3500 * 10 ** (-0.021 * (T - 20)), 600, 14000);
  function truth(d) { const thaw = X.p.season === "thaw", Esg = 3 * 10.34 * +X.p.cbr * (thaw ? 0.5 : 1); return { Esg, E: d.L.map((l) => l.k === "ac" ? Eac(+X.p.tac) : l.k === "base" ? (thaw ? 0.8 : 1) * l.E * (d.m < 0.9 ? 0.85 : 1) : l.E) }; }
  function forward(d, P) { // → d(r) мкм
    const t = truth(d), Esg = t.Esg * 1e6, D = d.tot, p = P * 1e3 / (Math.PI * AP * AP);
    const he = 0.9 * d.L.reduce((a, l, i) => a + l.h * Math.cbrt(t.E[i] * 1e6 / Esg), 0), Ep = (d.L.reduce((a, l, i) => a + l.h * Math.cbrt(t.E[i] * 1e6), 0) / D) ** 3;
    const dp = 1.5 * p * AP * (1 - 1 / Math.sqrt(1 + (D / AP) ** 2)) / Ep;
    return RS.map((rm) => { const r = rm / 1000; return 1e6 * (0.2387 * P * 1e3 / Esg / Math.sqrt(r * r + (he * he + AP * AP) / 4) + dp * Math.exp(-((r / (0.6 * D + AP)) ** 2))); });
  }
  function backcalc(dm, P, D) {
    const Pn = P * 1e3, p = Pn / (Math.PI * AP * AP), d0 = dm[0] / 1e6;
    const MRat = (i) => 0.24 * Pn / (dm[i] / 1e6 * RS[i] / 1000) / 1e6; // МПа
    let i = RS.length - 1, MR = MRat(i), Ep = 1000, ae = 0;
    for (let it = 0; it < 6; it++) {
      const f = (E) => 1.5 * p * AP * (1 / (MR * 1e6 * Math.sqrt(1 + (D / AP * Math.cbrt(E / MR)) ** 2)) + (1 - 1 / Math.sqrt(1 + (D / AP) ** 2)) / (E * 1e6)) - d0;
      let lo = 20, hi = 60000; if (f(lo) < 0) Ep = lo; else if (f(hi) > 0) Ep = hi; else { for (let k = 0; k < 70; k++) { const m = Math.sqrt(lo * hi); if (f(m) > 0) lo = m; else hi = m; } Ep = Math.sqrt(lo * hi); }
      ae = Math.sqrt(AP * AP + (D * Math.cbrt(Ep / MR)) ** 2);
      let j = RS.findIndex((r) => r / 1000 >= 0.7 * ae); if (j < 1) j = RS.length - 1; if (j === i && it > 0) break; i = j; MR = MRat(i);
    }
    const SNeff = 0.0045 * (D * 100 / IN) * Math.cbrt(Ep * 145.04);
    return { MR, Ep, ae, ri: i, MRd: 0.33 * MR, SNeff };
  }

  /* ---- 3D: давхаргат зүсэлт (1:8) ---- */
  const SCL = 1.25, BX0 = -7.3, BX1 = -0.9, BZ0 = -1.7, BZ1 = 0.9, H3 = 4.5, HM = H3 / SCL; // 3.6 м гүн
  const BW = BX1 - BX0, BD = BZ1 - BZ0, BCX = (BX0 + BX1) / 2, BCZ = (BZ0 + BZ1) / 2;
  const LT = {};
  const texOf = (k, base, n, sz, seed, cols) => { const [cv, c] = canvas(256, 128), r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, 256, 128); for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; const s = sz * (0.4 + r()); c.beginPath(); c.ellipse(r() * 256, r() * 128, s, s * (0.55 + r() * 0.4), r() * 3, 0, TAU); c.fill(); } const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; LT[k] = { t, m: own(X, "#ffffff", { r: 0.9, map: t }) }; LT[k].m.userData.keep = true; }; // build()-ийн kill() эдгээрийг чөлөөлөхгүй
  texOf("ac", "#2b2e33", 700, 2.2, 3, ["#55595f", "#6b6f75", "#3d4046"]); texOf("base", "#8a8278", 420, 5, 5, ["#a59d92", "#6e675f", "#bdb4a8"]); texOf("sub", "#a08f74", 520, 3.4, 7, ["#c2b294", "#7e705b", "#d9ccb0"]);
  texOf("fpl", "#d6c28e", 900, 1.4, 9, ["#e8d7a8", "#bba774"]); texOf("sg", soil().c, 500, 1.6, 11, ["rgba(60,40,20,.25)", "rgba(255,255,255,.12)"]);
  const lay = new T.Group(); X.add(lay, 0, 0, 0);
  X.tag(X.add(X.box(BW + 0.3, 0.12, BD + 0.3, "#475569", { m: 0.3, r: 0.5 }), BCX, 0, BCZ), "Давхаргат зүсэлтийн загвар 1 : 8 (гүн 3.6 м)");
  // гадаргуу — хотойлтын хонхорыг харуулах (×300 томруулсан)
  const NXs = 96, NZs = 36, sgeo = new T.PlaneGeometry(BW, BD, NXs, NZs); sgeo.rotateX(-Math.PI / 2);
  const surf = X.add(new T.Mesh(sgeo, LT.ac.m), BCX, H3 + 0.12 + 0.004, BCZ); const sBase = Float32Array.from(sgeo.attributes.position.array);
  X.tag(surf, "Хучилтын гадаргуу — FWD-ийн хотойлт ×300 томруулж харуулна");
  // хөлдөлтийн бүс, гүний шугам
  const frz = X.add(X.box(BW + 0.02, 1, 0.02, own(X, "#7dd3fc", { op: 0.22, r: 0.2 })), BCX, 0, BZ1 + 0.012); frz.renderOrder = 2;
  const fline = X.add(X.box(BW + 0.4, 0.035, 0.05, "#0284c7"), BCX, 0, BZ1 + 0.03);
  const [rcv, rc] = canvas(64, 512); rc.fillStyle = "#fef9c3"; rc.fillRect(0, 0, 64, 512); for (let i = 0; i <= 36; i++) { const y = 4 + i / 36 * 504; rc.fillStyle = "#111827"; rc.fillRect(0, y - 1, i % 5 === 0 ? 34 : 16, 2); if (i % 5 === 0) { rc.font = F(17, 800); rc.fillText(String(i / 10), 36, y + (i ? -2 : 12)); } }
  const rtex = ctex(rcv), rmat = new T.MeshBasicMaterial({ map: rtex, toneMapped: false });
  const ruler = X.add(new T.Mesh(new T.PlaneGeometry(0.32, H3 * 512 / 504), rmat), BX0 - 0.2, 0.12 + H3 - H3 * 512 / 504 / 2 + H3 * 4 / 504, BZ1 + 0.02); void ruler;
  X.tag(ruler, "Гүний шугам, м (0 — хучилтын гадаргуу)");
  const lblF = X.label("", [BX0 + 1.6, 2, BZ1 + 0.1]);
  const lblL = [0, 1, 2, 3, 4].map(() => X.label("", [BX1 + 0.1, 3, BZ1], { cls: "" }));

  /* ---- 3D: FWD чиргүүл (1:8) ---- */
  const FX = (BX0 + BX1) / 2 - 0.4, FZ = BZ0 + 0.75, TY = H3 + 0.12;
  const fwd = new T.Group(); X.add(fwd, FX, TY, FZ);
  const tr = X.box(3.0, 0.16, 0.9, "#f59e0b", { m: 0.3, r: 0.45 }); tr.position.set(-0.9, 0.28, 0); fwd.add(tr);
  [-0.3, 0.3].forEach((dz) => { const w = X.cyl(0.24, 0.24, 0.12, "#111827", { seg: 18 }); w.rotation.x = Math.PI / 2; w.position.set(-1.5, 0.24, dz * 1.9 - 0.06 * Math.sign(dz)); fwd.add(w); });
  const hitch = X.box(0.5, 0.06, 0.08, "#475569"); hitch.position.set(-2.6, 0.3, 0); fwd.add(hitch);
  [-0.18, 0.18].forEach((dx) => { const r = X.cyl(0.025, 0.025, 1.55, X.mat("#c3c9d1", { m: 0.85, r: 0.3 }), { seg: 8 }); r.position.set(dx, 0.05, 0); fwd.add(r); });
  const cap = X.box(0.6, 0.1, 0.4, "#475569"); cap.position.set(0, 1.6, 0); fwd.add(cap);
  const mass = X.box(0.48, 0.3, 0.42, "#dc2626", { m: 0.4, r: 0.4 }); fwd.add(mass);
  const buff = X.cyl(0.13, 0.13, 0.12, "#1f2937", { seg: 16 }); buff.position.y = 0.16; fwd.add(buff);
  const plate = X.cyl(AP * 10 / 8, AP * 10 / 8, 0.05, X.mat("#94a3b8", { m: 0.7 }), { seg: 24 }); plate.position.y = 0.0; fwd.add(plate);
  const stem = X.cyl(0.04, 0.04, 0.12, "#475569", { seg: 10 }); stem.position.y = 0.05; fwd.add(stem);
  const bar = X.box(1.95, 0.04, 0.06, "#64748b", { m: 0.5 }); bar.position.set(0.98, 0.14, 0); fwd.add(bar);
  const geos = RS.map((r) => { const s = X.cyl(0.035, 0.035, 0.14, "#0ea5e9", { seg: 10 }); s.position.set(r / 1000 * SCL, 0.0, 0); fwd.add(s); return s; });
  X.tag(mass, "Унах ачаа — 50 кН орчим импульс (25–30 мс)"); X.tag(plate, "Ачааллын хавтан Ø300 мм (резин доторлогоотой)"); X.tag(geos[3], "Геофонууд: 0, 200, 300, 450, 600, 900, 1200, 1500 мм");
  X.tag(tr, "FWD чиргүүл (загвар 1 : 8)");
  const lblW = X.label("", [FX + 1.0, TY + 2.0, FZ]);

  /* ---- самбар ---- */
  const bd = board(X, 5.8, 3.45, { px: 1300, y: 0.9 }); X.add(bd.g, 4.6, 0, -2.75); X.tag(bd.g, "AASHTO-93 тооцоо, давхаргын зузаан, хөлдөлтийн шалгалт");

  /* ---- төлөв ---- */
  let D = null, st = "idle", tq = 0, drop = null, last = null, built = 1, nDrops = 0;
  function build(d) {
    kill(lay); X.add(lay, 0, 0, 0); // хуучныг устгаж, шинээр (параметр өөрчлөгдөхөд л)
    const H = 0.12 + H3; let y = H; const items = d.L.map((l) => ({ k: l.k, n: l.n, h: l.h })).concat([{ k: "sg", n: "Суурь хөрс — " + d.s.n.split(" (")[0], h: HM - d.tot }]);
    items.forEach((l, i) => { const hh = Math.max(0.004, l.h * SCL), m = LT[l.k].m; const b = new T.Mesh(new T.BoxGeometry(BW, hh, BD), m); b.position.set(BCX, y - hh / 2, BCZ); lay.add(b); b.castShadow = b.receiveShadow = true; X.tag(b, `${l.n}: ${nf(l.h * 100, 0)} см`); y -= hh;
      if (lblL[i]) { lblL[i].pos[0] = BX1 + 0.15; lblL[i].pos[1] = y + hh / 2 + 0.05; lblL[i].pos[2] = BZ1; setL(lblL[i], l.k === "sg" ? "Суурь хөрс" : `${l.n} ${nf(l.h * 100, 0)} см`); lblL[i].show(l.k !== "sg" || true); } });
    for (let i = items.length; i < lblL.length; i++) lblL[i].show(false);
    // шошгуудыг давхцуулахгүй: нимгэн үеүдийн шошгыг доош тэлнэ
    let prev = 1e9; for (let i = 0; i < items.length; i++) { const L = lblL[i]; if (L.pos[1] > prev - 0.36) L.pos[1] = prev - 0.36; prev = L.pos[1]; }
    const zf = Math.min(d.zf, HM - 0.02); frz.scale.y = zf * SCL; frz.position.y = H - zf * SCL; fline.position.y = H - zf * SCL;
    lblF.pos[1] = H - zf * SCL + 0.1; setL(lblF, `Хөлдөлтийн гүн z_f ≈ ${nf(d.zf, 2)} м${d.zf > HM ? " (загвараас доош)" : ""}`);
    LT.sg.t.image.getContext("2d"); // хөрсний өнгө
    surf.position.y = H + 0.004; fwd.position.y = H; lblW.pos[1] = H + 2.0;
  }
  function paintSoil() { const cv = LT.sg.t.image, c = cv.getContext("2d"), r = rng(11); c.fillStyle = soil().c; c.fillRect(0, 0, 256, 128); for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? "rgba(60,40,20,.25)" : "rgba(255,255,255,.12)"; const s = 1.6 * (0.4 + r()); c.beginPath(); c.ellipse(r() * 256, r() * 128, s, s * 0.8, r() * 3, 0, TAU); c.fill(); } LT.sg.t.needsUpdate = true; }
  function deflectSurf(dum, amp) { // dum — RS-ийн мкм, хонхорыг радиусаар интерполяц
    const P = sgeo.attributes.position.array, cx = FX - BCX, cz = FZ - BCZ;
    for (let i = 0; i < P.length; i += 3) { const x = sBase[i], z = sBase[i + 2], r = Math.hypot(x - cx, z - cz) / SCL * 1000; const dd = r <= 1500 ? interp(RS, dum, r) : dum[7] * 1500 / r; P[i + 1] = sBase[i + 1] - amp * dd * 1e-6 * 300 * SCL; }
    sgeo.attributes.position.needsUpdate = true;
  }
  function drawBoard() {
    const d = D; if (!d) return;
    bd.scr.set((c, W, H) => {
      txt(c, "Уян хучилтын зураг төсөл — AASHTO 1993", 22, 32, { f: F(30, 800) });
      const rows = [["W₁₈ (ESAL, " + d.n + " жил)", `${nf(d.W / 1e6, 2)} сая`], ["R / Z_R / S₀", `${X.p.rel} % / ${nf(d.zr, 3)} / 0.45`], ["ΔPSI = 4.2 − p_t", nf(d.dpsi, 1)], ["M_R = 1500·CBR", `${Math.round(d.MR)} psi (${nf(d.MR / 145.04, 0)} МПа)`], ["SN шаардлагатай", nf(d.SN, 2)], ["SN₁ / SN₂ (суурь, дэд суурь дээр)", `${nf(d.SN1, 2)} / ${nf(d.SN2, 2)}`], ["SN хангасан", `${nf(d.SNp, 2)} ${d.SNp >= d.SN - 1e-6 ? "✓" : "✗"}`], ["Хөлдөлтийн гүн (УБ, F ≈ 2400 °C·хоног)", `${nf(d.zf, 2)} м`], ["Шаардлагатай хамгаалалт", d.s.kf ? `${nf(d.need * 100, 0)} см (${d.s.kf}·z_f)` : "шаардлагагүй (элс)"]];
      rows.forEach(([a, b], i) => { const y = 84 + i * 50; if (i % 2 === 0) { c.fillStyle = "#f1f5f9"; c.fillRect(12, y - 25, 790, 50); } txt(c, a, 22, y, { f: F(23, 700), c: "#334155" }); txt(c, b, 792, y, { f: F(25, 800), a: "right" }); });
      // давхаргын багана
      const x0 = 850, y0 = 70, hh = H - 110, sc = hh / Math.max(1.2, d.tot + 0.15); let y = y0;
      txt(c, "Хучилтын бүтэц", x0, 50, { f: F(24, 800) });
      const colr = { ac: "#2b2e33", base: "#8a8278", sub: "#a08f74", fpl: "#d6c28e" };
      d.L.forEach((l) => { const h = l.h * sc; c.fillStyle = colr[l.k]; c.fillRect(x0, y, 150, h); c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.strokeRect(x0, y, 150, h); txt(c, `${l.k === "ac" ? "АБ" : l.k === "base" ? "Суурь" : l.k === "sub" ? "Дэд суурь" : "Хамгаалах"} ${nf(l.h * 100, 0)} см`, x0 + 162, y + h / 2, { f: F(20, 700) }); y += h; });
      c.fillStyle = d.s.c; c.fillRect(x0, y, 150, y0 + hh - y); txt(c, "Суурь хөрс", x0 + 162, Math.min(y + 24, y0 + hh - 12), { f: F(20, 700) });
      const yn = y0 + d.need * sc; if (d.s.kf && yn < y0 + hh) { c.strokeStyle = "#0284c7"; c.setLineDash([8, 6]); c.lineWidth = 3; c.beginPath(); c.moveTo(x0 - 10, yn); c.lineTo(x0 + 160, yn); c.stroke(); c.setLineDash([]); txt(c, "шаардлагатай", x0 + 162, yn + 20, { f: F(17, 700), c: "#0284c7" }); }
      txt(c, `Нийт ${nf(d.tot * 100, 0)} см · ${d.frostOK ? "хөлдөлт ✓" : "хөлдөлт ✗"}`, x0, H - 22, { f: F(22, 800), c: d.frostOK ? "#15803d" : "#b91c1c" });
      if (last) txt(c, `FWD: M_R(back) ${nf(last.MR, 0)} МПа → дизайн ${nf(last.MRd, 0)} МПа · E_p ${nf(last.Ep, 0)} МПа · SN_eff ${nf(last.SNeff, 2)}`, 22, H - 22, { f: F(21, 700), c: "#1e3a8a" });
    });
  }
  function recompute(anim) {
    D = design(); build(D); deflectSurf(RS.map(() => 0), 0); drawBoard(); if (anim) { built = 0; }
  }
  function doDesign() {
    if (st !== "idle") { X.note("FWD туршилт явагдаж байна", true); return; }
    recompute(true); const d = D;
    X.row(["Зураг төсөл", `W₁₈ ${nf(d.W / 1e6, 2)} сая, R ${X.p.rel} %, CBR ${X.p.cbr}`, "—", `${nf(d.MR / 145.04, 0)} (дизайн)`, "—", `SN ${nf(d.SN, 2)} → ${nf(d.SNp, 2)}`]);
    [0, 1, 2, 3].forEach((i) => X.step(i)); conclude(); X.sync();
  }
  function conclude() {
    const d = D, L = d.L, f = (k) => L.find((l) => l.k === k);
    let s = `W₁₈ = <b>${nf(d.W / 1e6, 2)} сая ESAL</b> (${nf(d.w1 / 1e6, 2)} сая/жил, өсөлт ${X.p.gr} %, ${d.n} жил); M<sub>R</sub> = ${Math.round(d.MR)} psi → <b>SN = ${nf(d.SN, 2)}</b>. Давхарга: асфальтбетон <b>${nf(d.D1 * IN, 1)} см</b> (${d.D1}″), суурь <b>${nf(d.D2 * IN, 1)} см</b>${d.D3 ? `, дэд суурь <b>${nf(d.D3 * IN, 1)} см</b>` : ""} (m = ${d.m}); SN* = ${nf(d.SNp, 2)}. `;
    s += d.s.kf ? `УБ-ын хөлдөлтийн гүн ≈ <b>${nf(d.zf, 2)} м</b>; хөлдөлтөнд мэдрэг хөрсөнд хөлддөггүй материалын зузаан ≥ ${d.s.kf}·z<sub>f</sub> = ${nf(d.need * 100, 0)} см ${f("fpl") ? `→ <b>${nf(f("fpl").h * 100, 0)} см хамгаалах элсэн давхарга нэмэв</b>` : d.frostOK ? "— хангасан" : "— <b>хангахгүй</b> (хамгаалах давхаргыг идэвхжүүл)"}. ` : `Суурь хөрс элс — хөлдөлтөнд мэдрэг биш (z<sub>f</sub> ≈ ${nf(d.zf, 2)} м). `;
    if (last) s += `FWD (${nf(last.P, 0)} кН): M<sub>R</sub> = 0.24P/(d<sub>r</sub>·r) = ${nf(last.MR, 0)} МПа (r = ${RS[last.ri]} мм ≥ 0.7a<sub>e</sub>), дизайнд C = 0.33 → <b>${nf(last.MRd, 0)} МПа</b>; E<sub>p</sub> = ${nf(last.Ep, 0)} МПа, <b>SN<sub>eff</sub> = ${nf(last.SNeff, 2)}</b>${last.ol > 0 ? ` → нэмэлт хучилт (overlay) ≈ ${nf(last.ol * IN, 1)} см` : " — бүтцийн хүчитгэл шаардлагагүй"}.`;
    X.result(s);
  }
  function fwdDrop() {
    if (st !== "idle") { X.note("FWD туршилт явагдаж байна", true); return; }
    if (!D) recompute(false);
    const P = +X.p.fp, dt = forward(D, P), dm = dt.map((v) => Math.max(1, v * (1 + X.noise(0.01)) + X.noise(1.2)));
    drop = { P, dm, dt }; st = "lift"; tq = 0; X.step(4);
  }
  function fwdDone() {
    const { P, dm } = drop, b = backcalc(dm, P, D.tot), MRpsi = b.MRd * 145.04, SNr = solveSN(D.W, MRpsi, D.zr, D.dpsi), ol = Math.max(0, (SNr - b.SNeff) / A1);
    last = Object.assign({ P, dm, SNr, ol }, b); nDrops++;
    X.row([`FWD ${P} кН`, `T_АБ ${X.p.tac} °C, ${X.p.season === "thaw" ? "хаврын гэсэлт" : "зун"}`, nf(dm[0], 0), `${nf(b.MR, 0)} → ${nf(b.MRd, 0)}`, nf(b.Ep, 0), `SN_eff ${nf(b.SNeff, 2)}`]);
    X.plotSet(0, RS.map((r, i) => [r, +dm[i].toFixed(1)]));
    X.plotSet(1, RS.filter((r) => r >= RS[b.ri]).map((r) => [r, +(0.24 * P * 1e3 / (b.MR * 1e6 * r / 1000) * 1e6).toFixed(1)]));
    X.step(5); if (nDrops >= 1) X.step(6); conclude(); drawBoard(); X.sync();
  }

  const I = {
    title: "Уян хучилтын зузаан (AASHTO-93), хөлдөлт ба FWD туршилт",
    goal: "Тээврийн ачаалал (ESAL), найдвартай байдал, ΔPSI, суурь хөрсний M<sub>R</sub>, ус зайлуулалтаас <b>AASHTO-93-ын тэгшитгэлийг давталтаар бодож SN</b>-ийг олж, давхаргын зузааныг хуваарилна; Улаанбаатарын <b>хөлдөлтийн гүнээр</b> шалгаж, <b>FWD</b>-ийн хотойлтын хонхороос суурь хөрсний модуль, E<sub>p</sub>, SN<sub>eff</sub>-ийг буцааж тооцоолно.",
    kit: ["AASHTO Guide 1993, хүснэгт (a₁ = 0.44, a₂ = 0.14, a₃ = 0.11; m_i)", "Тээврийн тооллого, ачааллын эквивалент коэффициент (80 кН тэнхлэг)", "CBR / M_R туршилтын үр дүн", "Унах ачаат хотойлт хэмжигч (FWD): ачаа 30–70 кН, хавтан Ø300 мм, 8 геофон 0–1500 мм", "Хучилтын температур мэдрэгч"],
    theory: "<p><b>log W₁₈ = Z<sub>R</sub>S₀ + 9.36 log(SN+1) − 0.20 + log(ΔPSI/2.7) / (0.40 + 1094/(SN+1)<sup>5.19</sup>) + 2.32 log M<sub>R</sub> − 8.07</b> (M<sub>R</sub>, psi). W₁₈ = w₁·((1+g)<sup>n</sup> − 1)/g. SN = a₁D₁ + a₂m₂D₂ + a₃m₃D₃ (D — инч). Давхаргын арга: SN₁ (суурь E = 30 000 psi дээр) → D₁ = SN₁/a₁, SN₂ (дэд суурь 15 000 psi) → D₂ = (SN₂ − a₁D₁*)/(a₂m₂), D₃ = (SN − SN₂*)/(a₃m₃). M<sub>R</sub> ≈ 1500·CBR psi ≈ 10.34·CBR МПа.</p>" +
      "<p><b>Хөлдөлт:</b> олон давхаргат Стефаны томьёо: L<sub>i</sub>d<sub>i</sub>(ΣR + d<sub>i</sub>/2k<sub>i</sub>) = λ²·n·F (L — эзэлхүүний далд дулаан ρ<sub>d</sub>·w·334 кЖ/кг, R = d/k). УБ: F<sub>агаар</sub> ≈ 2400 °C·хоног, n = 0.9, λ ≈ 0.9. Хөлдөлтөнд мэдрэг хөрсөнд хөлддөггүй материалын нийт зузаан ≥ (0.45–0.6)·z<sub>f</sub> (хөөлтийг хязгаарлах зарчим, хялбаршуулсан).</p>" +
      "<p><b>FWD:</b> M<sub>R</sub> = 0.24P/(d<sub>r</sub>·r), r ≥ 0.7a<sub>e</sub>, a<sub>e</sub> = √(a² + (D·∛(E<sub>p</sub>/M<sub>R</sub>))²); d₀ = 1.5pa[1/(M<sub>R</sub>√(1+(D/a·∛(E<sub>p</sub>/M<sub>R</sub>))²)) + (1 − 1/√(1+(D/a)²))/E<sub>p</sub>]; дизайны M<sub>R</sub> = C·M<sub>R,back</sub>, C ≤ 0.33; SN<sub>eff</sub> = 0.0045·D·∛E<sub>p</sub> (инч, psi). Асфальтын модуль температураас хүчтэй хамаарна — 20 °C руу засна.</p>",
    safety: "FWD-ийн туршилтыг замын хөдөлгөөнийг хааж, анхааруулах тэмдэг, гэрэлт дохиотой хийнэ; ачаа унах үед хавтангийн ойролцоо хөл, гар байлгахгүй. Хэмжилтийн цэгт тэмдэглэгээг хөдөлгөөнгүй үед хийнэ.",
    steps: ["Эхний жилийн ESAL, өсөлт, хугацаанаас W₁₈-ийг тооцно", "R, S₀, ΔPSI, M_R-ийг сонгож AASHTO тэгшитгэлээс SN-ийг давталтаар олно", "SN₁, SN₂-оор давхаргын зузааныг (хамгийн бага зузаан, m_i) хуваарилна", "Хөлдөлтийн гүнийг тооцож хамгаалах давхарга шаардлагатай эсэхийг шалгана", "FWD-ээр ачаа унагааж хотойлтын хонхорыг хэмжинэ", "Буссинескийн томьёогоор суурь хөрсний M_R, E_p, SN_eff-ийг буцааж тооцно", "Дизайны ба хэмжсэн утгыг харьцуулж (хаврын гэсэлт, температур) дүгнэнэ"],
    params: [
      { k: "w18", n: "Эхний жилийн ESAL (80 кН)", u: "сая", min: 0.05, max: 3, step: 0.05, v: 0.6 },
      { k: "gr", n: "Жилийн өсөлт g", u: "%", min: 0, max: 8, step: 0.5, v: 4 },
      { k: "yrs", n: "Тооцооны хугацаа", u: "жил", min: 10, max: 30, step: 5, v: 20 },
      { k: "rel", n: "Найдвартай байдал R", opts: [[80, "80 %"], [85, "85 %"], [90, "90 % (улсын зам)"], [95, "95 % (хурдны зам)"], [99, "99 %"]], v: 90 },
      { k: "pt", n: "Эцсийн PSI p_t", opts: [[2.0, "2.0"], [2.5, "2.5"], [3.0, "3.0"]], v: 2.5 },
      { k: "cbr", n: "Суурь хөрсний CBR", u: "%", min: 2, max: 20, step: 0.5, v: 6 },
      { k: "soil", n: "Суурь хөрс", opts: Object.entries(SOIL).map(([k, v]) => [k, v.n]), v: "loam" },
      { k: "dr", n: "Ус зайлуулалт (m₂ = m₃)", opts: Object.entries(DR).map(([k, v]) => [k, `${v[0]} → ${v[1]}`]), v: "gd" },
      { k: "frost", n: "Хөлдөлтөөс хамгаалах давхарга нэмэх", bool: true, v: true },
      { k: "fp", n: "FWD ачаалал", u: "кН", min: 30, max: 70, step: 5, v: 50 },
      { k: "tac", n: "Асфальтын температур (FWD)", u: "°C", min: -5, max: 40, step: 1, v: 20 },
      { k: "season", n: "Улирал", opts: [["sum", "Зун (хуурай)"], ["thaw", "Хаврын гэсэлт (суурь сулрал)"]], v: "sum" },
    ],
    actions: [{ k: "des", n: "Зураг төсөл тооцох", pri: true, icon: "check" }, { k: "fwd", n: "FWD цохилт", icon: "zap" }],
    chart: { x: "Геофоны зай r, мм", y: "Хотойлт d, мкм", type: "both", xr: [0, 1500], yr: [0, null], series: [{ n: "Хэмжсэн хонхор", c: "#2563eb" }, { n: "0.24P/(M_R·r)", c: "#e11d48" }] },
    cols: ["Үйлдэл", "Нөхцөл", "d₀, мкм", "M_R, МПа", "E_p, МПа", "SN"],
    view: { pos: [-0.4, 8.6, 17.0], target: [-0.6, 2.9, -0.4] },
    reset() { st = "idle"; tq = 0; drop = null; last = null; nDrops = 0; paintSoil(); recompute(false); mass.position.y = 0.3; X.plotClear(); X.result(null); },
    onParam(k) {
      if (k === "soil") paintSoil();
      if (["fp", "tac", "season"].includes(k)) return;
      if (st === "idle") { recompute(false); if (last) { last = null; X.plotClear(); } drawBoard(); }
    },
    onAction(k) { if (k === "des") doDesign(); else if (k === "fwd") fwdDrop(); },
    tick(dt) {
      if (st === "lift") { tq += dt; mass.position.y = 0.3 + 1.0 * ease(clamp(tq / 0.6, 0, 1)); if (tq > 0.75) { st = "fall"; tq = 0; } }
      else if (st === "fall") { tq += dt; const y = 1.3 - 0.5 * 40 * tq * tq; mass.position.y = Math.max(0.3, y); if (y <= 0.3) { st = "hit"; tq = 0; } }
      else if (st === "hit") { tq += dt; const a = Math.sin(Math.min(1, tq / 0.5) * Math.PI) * Math.exp(-tq * 1.5); deflectSurf(drop.dm, a); buff.scale.y = 1 - 0.3 * a; if (tq > 0.9) { deflectSurf(drop.dm, 0); buff.scale.y = 1; st = "idle"; fwdDone(); } }
      if (built < 1) built = Math.min(1, built + dt * 1.5);
      setL(lblW, st === "hit" || st === "fall" ? `FWD ${drop.P} кН · d₀ = ${nf(drop.dm[0], 0)} мкм` : last ? `FWD: d₀ = ${nf(last.dm[0], 0)} мкм · M_R ${nf(last.MR, 0)} МПа` : "FWD (1 : 8)");
    },
    read() {
      const d = D; if (!d) return [];
      const r = [["W₁₈", nf(d.W / 1e6, 2), "сая ESAL"], ["SN шаардлага", nf(d.SN, 2)], ["АБ / суурь / дэд суурь", `${nf(d.D1 * IN, 0)} / ${nf(d.D2 * IN, 0)} / ${nf(d.D3 * IN, 0)}`, "см"], ["Хөлдөлтийн гүн", nf(d.zf, 2), "м"], ["Нийт зузаан", nf(d.tot * 100, 0), "см"]];
      if (last) r.push(["d₀ / d₁₅₀₀", `${nf(last.dm[0], 0)} / ${nf(last.dm[7], 0)}`, "мкм"], ["M_R back → дизайн", `${nf(last.MR, 0)} → ${nf(last.MRd, 0)}`, "МПа"], ["SN_eff", nf(last.SNeff, 2)]);
      return r;
    },
    busy: () => st !== "idle",
    snap: () => ({ last: last ? { P: last.P, dm: last.dm.map((v) => +v.toFixed(1)) } : null }),
    load(s) {
      st = "idle"; recompute(false);
      if (s && s.last && Array.isArray(s.last.dm) && s.last.dm.length === RS.length) { const P = +s.last.P || 50, dm = s.last.dm.map(Number), b = backcalc(dm, P, D.tot), SNr = solveSN(D.W, b.MRd * 145.04, D.zr, D.dpsi); last = Object.assign({ P, dm, SNr, ol: Math.max(0, (SNr - b.SNeff) / A1) }, b); } else last = null;
      drawBoard(); if (last) conclude();
    },
    dispose() { for (const k in LT) { LT[k].t.dispose(); LT[k].m.dispose(); } rtex.dispose(); rmat.dispose(); sgeo.dispose(); kill(lay); },
  };
  return I;
};

/* ======================= iri — Профилометр, IRI, BPN, мөрийн гүн ======================= */
RD.iri = (X) => {
  const CLS = { A0: [4e-6, "Шинэ хучилт — A-ийн доод хэсэг (IRI ≈ 1.1)"], A: [16e-6, "A — маш сайн (IRI ≈ 2.2)"], B: [64e-6, "B — сайн (IRI ≈ 4.4)"], C: [256e-6, "C — дунд (IRI ≈ 9)"], D: [1024e-6, "D — муу (IRI ≈ 18)"], E: [4096e-6, "E — маш муу, шороон (IRI ≈ 35)"] };
  const RUT0 = { A0: 2, A: 3, B: 5, C: 8, D: 13, E: 19 };
  const clsName = () => X.p.cls === "A0" ? "A (шинэ)" : X.p.cls;
  const SURF = {
    sma: { n: "Шинэ SMA (ширүүн бүтэц)", w: 64, d: 92 }, ac: { n: "Элэгдсэн асфальтбетон", w: 54, d: 88 }, pol: { n: "Өнгөлөгдсөн (полимержсон) гадаргуу", w: 41, d: 84 },
    chip: { n: "Гадаргуугийн боловсруулалт (чулуун цацлага)", w: 70, d: 95 }, bleed: { n: "Битум шүүрсэн гадаргуу", w: 34, d: 80 },
  };
  const DXP = 0.25, LTOT = 511, NP = Math.round(LTOT / DXP) + 1, I0 = 44, SEGL = 100, NSEG = 5;
  const V = 80 / 3.6, K1 = 653, K2 = 63.3, CQ = 6.0, MU = 0.15;
  const cond = (v) => v < 2 ? ["маш сайн", "#15803d"] : v < 4 ? ["сайн", "#65a30d"] : v < 6 ? ["дунд", "#d97706"] : v < 10 ? ["муу", "#dc2626"] : ["маш муу", "#7f1d1d"];

  /* ---- профиль үүсгэх (ISO 8608, w = 2) + гэмтэл ---- */
  const z = new Float64Array(NP), zS = new Float32Array(NP), zU = new Float32Array(NP), rs = new Float32Array(NP);
  let defects = [], segIRI = [], segMul = [], segRut = [], seed = 1;
  function generate() {
    const r = rng(seed), cls = CLS[X.p.cls] || CLS.C, sig = TAU * 0.1 * Math.sqrt(cls[0] / (2 * DXP));
    segMul = Array.from({ length: NSEG }, () => 0.72 + r() * 0.68); // σ ×0.72…1.40 → G_d ×0.5…2 (ангиллын хязгаар дотор)
    z[0] = 0; for (let i = 1; i < NP; i++) { const k = clamp(Math.floor((i * DXP - 11) / SEGL), 0, NSEG - 1); z[i] = z[i - 1] + gss(r) * sig * segMul[k] * DXP; }
    const W = 120, cs = new Float64Array(NP + 1); for (let i = 0; i < NP; i++) cs[i + 1] = cs[i] + z[i];
    const ma = new Float64Array(NP); for (let i = 0; i < NP; i++) { const a = Math.max(0, i - W), b = Math.min(NP - 1, i + W); ma[i] = (cs[b + 1] - cs[a]) / (b - a + 1); } for (let i = 0; i < NP; i++) z[i] -= ma[i];
    defects = [];
    const add = (type, x0, L, f) => { const i0 = Math.max(0, Math.floor((x0 - L / 2) / DXP)), i1 = Math.min(NP - 1, Math.ceil((x0 + L / 2) / DXP)); for (let i = i0; i <= i1; i++) { const u = (i * DXP - x0) / (L / 2); if (Math.abs(u) <= 1) z[i] += f(u); } defects.push({ type, x: x0, L }); };
    for (let k = 0; k < NSEG; k++) {
      const xa = 11 + k * SEGL, m = segMul[k];
      const nph = Math.round(+X.p.ph / 10 * m * (0.6 + r() * 0.8)), npa = Math.round(+X.p.pa / 10 * m * (0.6 + r() * 0.8));
      for (let j = 0; j < nph; j++) { const d = 0.025 + r() * 0.035; add("ph", xa + 3 + r() * (SEGL - 6), 0.5 + r() * 0.6, (u) => -d * (1 - u ** 4)); }
      for (let j = 0; j < npa; j++) { const h = (r() < 0.5 ? 1 : -1) * (0.005 + r() * 0.008); add("pa", xa + 3 + r() * (SEGL - 6), 1.6 + r() * 2.2, (u) => h * clamp((1 - Math.abs(u)) * 6, 0, 1)); }
      const sp = X.p.cr === "many" ? 6 : X.p.cr === "some" ? 18 : 0;
      if (sp) for (let x = xa + r() * sp; x < xa + SEGL; x += sp * (0.6 + r() * 0.8)) { const d = 0.003 + r() * 0.005, f = X.p.cr === "many" ? (r() - 0.5) * 0.006 : 0; add("cr", x, 0.3, (u) => -d * (1 - Math.abs(u)) + (u > 0 ? f : 0)); }
      segRut[k] = (RUT0[X.p.cls] || 5) * (0.7 + 0.6 * (m - 0.72) / 0.68) * (0.85 + r() * 0.3);
    }
    quarterCar(); drawRoad(); drawBoard();
  }
  // «алтан машин» (ASTM E1926), 80 км/ц, RK4 (Δ = 0.25 м, 4 дэд алхам)
  function quarterCar() {
    const dt = DXP / V, sub = 4, h = dt / sub; let s0 = (z[I0] - z[0]) / 11, zs = z[I0], zu = z[I0], vs = s0 * V, vu = s0 * V;
    let k1s, k1vs, k1u, k1vu, k2s, k2vs, k2u, k2vu, k3s, k3vs, k3u, k3vu, k4s, k4vs, k4u, k4vu;
    const acc = (zs, vs, zu, vu, y) => { const as = -CQ * (vs - vu) - K2 * (zs - zu); return [as, (CQ * (vs - vu) + K2 * (zs - zu) - K1 * (zu - y)) / MU]; };
    for (let i = 0; i < I0; i++) { zS[i] = z[i]; zU[i] = z[i]; rs[i] = 0; }
    for (let i = I0; i < NP - 1; i++) {
      for (let k = 0; k < sub; k++) {
        const y0 = lerp(z[i], z[i + 1], k / sub), y1 = lerp(z[i], z[i + 1], (k + 0.5) / sub), y2 = lerp(z[i], z[i + 1], (k + 1) / sub);
        let a = acc(zs, vs, zu, vu, y0); k1s = vs; k1vs = a[0]; k1u = vu; k1vu = a[1];
        a = acc(zs + k1s * h / 2, vs + k1vs * h / 2, zu + k1u * h / 2, vu + k1vu * h / 2, y1); k2s = vs + k1vs * h / 2; k2vs = a[0]; k2u = vu + k1vu * h / 2; k2vu = a[1];
        a = acc(zs + k2s * h / 2, vs + k2vs * h / 2, zu + k2u * h / 2, vu + k2vu * h / 2, y1); k3s = vs + k2vs * h / 2; k3vs = a[0]; k3u = vu + k2vu * h / 2; k3vu = a[1];
        a = acc(zs + k3s * h, vs + k3vs * h, zu + k3u * h, vu + k3vu * h, y2); k4s = vs + k3vs * h; k4vs = a[0]; k4u = vu + k3vu * h; k4vu = a[1];
        zs += h / 6 * (k1s + 2 * k2s + 2 * k3s + k4s); vs += h / 6 * (k1vs + 2 * k2vs + 2 * k3vs + k4vs); zu += h / 6 * (k1u + 2 * k2u + 2 * k3u + k4u); vu += h / 6 * (k1vu + 2 * k2vu + 2 * k3vu + k4vu);
      }
      if (!isFinite(zs) || !isFinite(zu)) { zs = zu = z[i + 1]; vs = vu = 0; }
      zS[i + 1] = zs; zU[i + 1] = zu; rs[i + 1] = Math.abs(vs - vu) / V;
    }
    segIRI = Array.from({ length: NSEG }, (_, k) => { let s = 0, n = 0; const a = I0 + k * SEGL / DXP, b = a + SEGL / DXP; for (let i = a + 1; i <= b && i < NP; i++) { s += rs[i]; n++; } return n ? s / n * 1000 : 0; });
  }

  /* ---- 3D: замын диорама (хэвтээ 1:340, босоо ×170) ---- */
  const RX0 = -7.5, RLEN = 15, SXm = RLEN / LTOT, VE = 5.0, RY = 1.0, RZ = -1.65, RW = 0.9, NX = 1022;
  const xOf = (m) => RX0 + m * SXm, zAt = (m) => { const f = m / DXP, i = clamp(Math.floor(f), 0, NP - 2); return lerp(z[i], z[i + 1], clamp(f - i, 0, 1)); };
  X.tag(X.add(X.box(RLEN + 0.3, 0.55, 1.7, X.mat("#8b6b4a", { r: 1 })), 0, 0, RZ), "Замын далангийн загвар: хэвтээ 1 : 340, босоо ×170 томруулсан");
  const [rcv, rc] = canvas(4096, 64), rtex = ctex(rcv), rmat = own(X, "#ffffff", { r: 0.9, map: rtex });
  const rgeo = new T.PlaneGeometry(RLEN, RW, NX, 1); rgeo.rotateX(-Math.PI / 2); const road = X.add(new T.Mesh(rgeo, rmat), 0, 0, RZ);
  X.tag(road, "Хучилт — нүх (хар), нөхөөс (саарал), ан цав (зураас); 100 м-ийн 5 хэсэг");
  const cgeo = new T.PlaneGeometry(RLEN, 1, NX, 1), curt = X.add(new T.Mesh(cgeo, X.mat("#6b5238", { r: 1, side: 2 })), 0, 0, RZ + RW / 2);
  const cgeo2 = new T.PlaneGeometry(RLEN, 1, NX, 1), curt2 = X.add(new T.Mesh(cgeo2, X.mat("#6b5238", { r: 1, side: 2 })), 0, 0, RZ - RW / 2);
  const posts = []; for (let k = 0; k <= NSEG; k++) posts.push(X.add(X.box(0.04, 0.32, 0.04, "#f8fafc"), xOf(11 + k * SEGL), 0, RZ + RW / 2 + 0.1));
  const [kcv, kc] = canvas(2048, 48); kc.fillStyle = "#1e293b"; kc.fillRect(0, 0, 2048, 48); kc.font = F(26, 800); kc.fillStyle = "#f8fafc"; kc.textAlign = "center"; for (let k = 0; k <= NSEG; k++) kc.fillText(`${k * 100} м`, (11 + k * SEGL) / LTOT * 2048, 34);
  for (let k = 0; k < NSEG; k++) { kc.fillStyle = "#facc15"; kc.fillText(`${k + 1}-р хэсэг`, (11 + (k + 0.5) * SEGL) / LTOT * 2048, 34); kc.fillStyle = "#f8fafc"; }
  const ktex = ctex(kcv), kmat = new T.MeshBasicMaterial({ map: ktex, toneMapped: false }); X.add(new T.Mesh(new T.PlaneGeometry(RLEN, RLEN * 48 / 2048), kmat), 0, 0.27, RZ + 0.851);
  function drawRoad() {
    const c = rc; c.fillStyle = "#3a3d42"; c.fillRect(0, 0, 4096, 64); const r = rng(seed + 9);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${150 + r() * 60 | 0},${150 + r() * 60 | 0},${150 + r() * 60 | 0},${0.12 + r() * 0.2})`; c.fillRect(r() * 4096, r() * 64, 2, 2); }
    c.fillStyle = "#e5e7eb"; c.fillRect(0, 2, 4096, 2); c.fillRect(0, 60, 4096, 2); for (let x = 0; x < 4096; x += 40) c.fillRect(x, 31, 22, 2);
    for (const d of defects) { const x = d.x / LTOT * 4096, w = Math.max(4, d.L / LTOT * 4096 * 3);
      if (d.type === "ph") { c.fillStyle = "#0b0c0e"; c.beginPath(); c.ellipse(x, 20 + (d.x * 7 % 24), w / 2 + 2, 7, 0, 0, TAU); c.fill(); }
      else if (d.type === "pa") { c.fillStyle = "#5b6068"; c.fillRect(x - w / 2, 8, w, 46); c.strokeStyle = "#1f2226"; c.lineWidth = 1; c.strokeRect(x - w / 2, 8, w, 46); }
      else { c.strokeStyle = "#111214"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, 4); c.lineTo(x + 2, 22); c.lineTo(x - 1, 40); c.lineTo(x + 1, 60); c.stroke(); } }
    rtex.needsUpdate = true;
    const P = rgeo.attributes.position.array, C1 = cgeo.attributes.position.array, C2 = cgeo2.attributes.position.array;
    for (let j = 0; j <= NX; j++) { const m = j / NX * LTOT, y = RY + zAt(m) * VE; P[j * 3 + 1] = y; P[((NX + 1) + j) * 3 + 1] = y; C1[j * 3 + 1] = y; C1[((NX + 1) + j) * 3 + 1] = 0.55; C2[j * 3 + 1] = y; C2[((NX + 1) + j) * 3 + 1] = 0.55; }
    for (const g of [rgeo, cgeo, cgeo2]) { g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }
    posts.forEach((p, k) => (p.position.y = RY + zAt(11 + k * SEGL) * VE - 0.05));
  }
  // профилометр машин (томруулсан)
  const van = new T.Group(); X.add(van, xOf(0), RY, RZ);
  const vb = X.rbox(1.3, 0.5, 0.62, 0.1, "#f8fafc", { r: 0.4 }); vb.position.y = 0.14; van.add(vb);
  const vc = X.rbox(0.45, 0.3, 0.6, 0.08, "#f8fafc", { r: 0.4 }); vc.position.set(0.5, 0.6, 0); van.add(vc);
  const vs = X.box(1.31, 0.08, 0.63, "#f59e0b"); vs.position.y = 0.36; van.add(vs);
  const vw = X.box(0.04, 0.2, 0.56, "#1e3a5f"); vw.position.set(0.73, 0.66, 0); van.add(vw);
  [[-0.4, -0.3], [-0.4, 0.3], [0.42, -0.3], [0.42, 0.3]].forEach(([x, zz]) => { const w = X.cyl(0.13, 0.13, 0.1, "#111827", { seg: 14 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.13, zz - 0.05 * Math.sign(zz)); van.add(w); });
  const lbar = X.box(0.1, 0.06, 0.7, "#334155"); lbar.position.set(0.72, 0.18, 0); van.add(lbar);
  const lasM = new T.MeshBasicMaterial({ color: X.col("#ff2d2d"), toneMapped: false });
  const beams = [-0.22, 0.22].map((zz) => { const b = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 1, 6).translate(0, -0.5, 0), lasM); b.position.set(0.72, 0.18, zz); van.add(b); return b; });
  X.tag(vb, "Инерцийн профилометр (ASTM E950): 2 лазер + акселерометр, алхам 25 мм (машиныг томруулж харуулав)");
  const lblV = X.label("", [0, 2.4, RZ]);

  /* ---- 3D: дөрөвний нэг машины загвар ---- */
  const QX = -6.7, QZ = 1.6, AMP = 6;
  X.add(X.rbox(1.2, 0.1, 1.0, 0.04, "#334155"), QX, 0, QZ);
  X.add(X.cyl(0.035, 0.035, 2.75, X.mat("#c3c9d1", { m: 0.85, r: 0.3 })), QX - 0.42, 0.1, QZ - 0.3);
  const qRoad = X.add(X.box(0.7, 0.06, 0.6, "#3a3d42"), QX, 0.22, QZ);
  const qU = X.add(X.rbox(0.5, 0.24, 0.42, 0.05, "#2563eb", { r: 0.4 }), QX, 0.8, QZ);
  const qS = X.add(X.rbox(0.9, 0.38, 0.62, 0.06, "#e11d48", { r: 0.4 }), QX, 1.75, QZ);
  const hel = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU * 6; hel.push([Math.cos(a) * 0.12, i / 120, Math.sin(a) * 0.12]); }
  const helGeo = new T.TubeGeometry(new T.CatmullRomCurve3(hel.map((p) => new T.Vector3(...p))), 240, 0.018, 6, false);
  const sp1 = X.add(new T.Mesh(helGeo, X.mat("#16a34a", { m: 0.6, r: 0.35 })), QX, 0.28, QZ), sp2 = X.add(new T.Mesh(helGeo, X.mat("#16a34a", { m: 0.6, r: 0.35 })), QX - 0.12, 1.04, QZ);
  const dmp = X.add(X.cyl(0.05, 0.05, 1, "#475569", { seg: 10 }), QX + 0.16, 1.04, QZ), drod = X.add(X.cyl(0.02, 0.02, 1, "#c3c9d1", { seg: 8 }), QX + 0.16, 1.2, QZ);
  X.tag(qS, "Пүршин масс m_s (k₂/m_s = 63.3 с⁻², c/m_s = 6.0 с⁻¹)"); X.tag(qU, "Пүршгүй масс (μ = m_u/m_s = 0.15)"); X.tag(sp1, "Дугуйн хатуулаг k₁/m_s = 653 с⁻²"); X.tag(qRoad, "Замын профиль (оролт y) — шилжилтийг ×60 томруулав");
  const lblQ = X.label("Алтан машин (ASTM E1926)", [QX + 0.15, 2.45, QZ]);
  function placeQ(y, zu, zs) { const yr = 0.22 + y * AMP, yu = 0.8 + zu * AMP, ys = 1.75 + zs * AMP; qRoad.position.y = yr; qU.position.y = yu; qS.position.y = ys;
    sp1.position.y = yr + 0.06; sp1.scale.y = Math.max(0.05, yu - (yr + 0.06)); sp2.position.y = yu + 0.24; sp2.scale.y = Math.max(0.05, ys - (yu + 0.24)); dmp.position.y = yu + 0.24; dmp.scale.y = Math.max(0.05, (ys - yu - 0.24) * 0.55); drod.position.y = yu + 0.24; drod.scale.y = Math.max(0.05, ys - yu - 0.24); }

  /* ---- 3D: Британийн дүүжин (EN 13036-4 / ASTM E303) ---- */
  const BX = -2.0, BZ = 1.7, LA = 5.1, PY = 0.35 + LA + 0.08;
  const slab = X.add(new T.Mesh(new T.BoxGeometry(1.8, 0.35, 0.9).translate(0, 0.175, 0), own(X, "#ffffff", { r: 0.9, map: (() => { const t = ctex(asphaltCanvas("#33363b", 900, 5, 1.3)); return t; })() })), BX, 0, BZ); X.tag(slab, "Туршилтын гадаргуу (хучилтын дээж) — норгоход усаар шүршинэ");
  [-1, 1].forEach((s) => { const lg = X.add(X.box(0.1, 0.12, 0.8, "#1f2937"), BX + s * 1.1 - 0.6, 0, BZ - 0.75); void lg; });
  X.add(X.box(2.4, 0.1, 0.25, "#1f2937"), BX - 0.6, 0, BZ - 0.75);
  X.add(X.box(0.16, PY + 0.25, 0.16, X.mat("#b91c1c", { m: 0.4, r: 0.4 })), BX - 0.6, 0.1, BZ - 0.75);
  X.add(X.box(0.7, 0.12, 0.6, X.mat("#b91c1c", { m: 0.4, r: 0.4 })), BX - 0.3, PY + 0.1, BZ - 0.55);
  const [scv, scx] = canvas(512, 512); scx.clearRect(0, 0, 512, 512); scx.fillStyle = "rgba(248,250,252,0.95)"; scx.beginPath(); scx.moveTo(256, 256); scx.arc(256, 256, 250, Math.PI * 0.5, Math.PI * 1.0); scx.closePath(); scx.fill();
  const angOf = (bpn) => -(90 - 0.55 * bpn) * Math.PI / 180;
  for (let b = 0; b <= 150; b += 5) { const a = angOf(b), dx = Math.sin(-a), dy = Math.cos(a); const r0 = b % 10 ? 225 : 210; scx.strokeStyle = "#111827"; scx.lineWidth = b % 10 ? 2 : 3.5; scx.beginPath(); scx.moveTo(256 - dx * r0, 256 + dy * r0); scx.lineTo(256 - dx * 248, 256 + dy * 248); scx.stroke(); if (b % 20 === 0) { scx.font = F(24, 800); scx.fillStyle = "#b91c1c"; scx.textAlign = "center"; scx.textBaseline = "middle"; scx.fillText(String(b), 256 - dx * 180, 256 + dy * 180); } }
  const stex = ctex(scv), smat = new T.MeshBasicMaterial({ map: stex, transparent: true, toneMapped: false, side: T.DoubleSide });
  const scale = X.add(new T.Mesh(new T.PlaneGeometry(2.8, 2.8), smat), BX, PY, BZ + 0.2); X.tag(scale, "BPN хуваарь (C, 126 мм шүргэлтийн урт)"); void scale;
  const arm = new T.Group(); X.add(arm, BX, PY, BZ + 0.1);
  const armB = X.box(0.09, LA - 0.25, 0.07, X.mat("#9ca3af", { m: 0.8, r: 0.3 })); armB.position.y = -(LA - 0.25); arm.add(armB);
  const foot = X.box(0.32, 0.22, 0.3, X.mat("#475569", { m: 0.5 })); foot.position.y = -LA + 0.05; arm.add(foot);
  const slider = X.box(0.32, 0.06, 0.76, "#111827", { r: 0.9 }); slider.position.set(0, -LA - 0.03, 0); arm.add(slider);
  const hubP = X.cyl(0.12, 0.12, 0.16, "#475569", { seg: 16 }); hubP.rotation.x = Math.PI / 2; hubP.position.z = -0.08; arm.add(hubP);
  X.tag(armB, "Дүүжингийн гар 1.5 кг, резин гулсагч 76 × 25 мм (шүргэлт 126 мм)");
  const ptr = new T.Group(); X.add(ptr, BX, PY, BZ + 0.22); const ptrM = X.box(0.025, 1.25, 0.015, "#dc2626"); ptrM.position.y = -1.25; ptr.add(ptrM);
  const lblB = X.label("", [BX, PY + 0.75, BZ]);

  /* ---- 3D: 3 м-ийн шугамаар мөрийн гүн (зүсэлт 1:5, босоо ×5) ---- */
  const UX = 4.4, UZ = 1.7, UW = 7.5, UY = 0.5, NU = 150;
  X.add(X.box(UW + 0.1, 0.25, 1.05, "#8b6b4a"), UX, 0, UZ);
  const ugeo = new T.PlaneGeometry(UW, 1.0, NU, 1); ugeo.rotateX(-Math.PI / 2); const umat = own(X, "#ffffff", { r: 0.9, map: ctex(asphaltCanvas("#34373c", 700, 21, 1)) });
  const umesh = X.add(new T.Mesh(ugeo, umat), UX, 0, UZ); X.tag(umesh, "Хөдөлгөөний эгнээний хөндлөн зүсэлт 3.75 м (1 : 5, босоо ×5)");
  const ucg = new T.PlaneGeometry(UW, 1, NU, 1), ucur = X.add(new T.Mesh(ucg, X.mat("#2b2e33", { r: 0.9, side: 2 })), UX, 0, UZ + 0.5); void ucur;
  const edge = X.add(X.box(6.0, 0.05, 0.1, X.mat("#cbd5e1", { m: 0.85, r: 0.25 })), UX, UY + 0.6, UZ - 0.1); X.tag(edge, "3 м-ийн хөнгөн цагаан шугам (ГОСТ 32825 / ASTM E1703-тай төстэй)");
  const wedge = X.add(new T.Mesh(new T.BoxGeometry(0.5, 1, 0.12).translate(0, 0.5, 0), X.mat("#f59e0b", { m: 0.3 })), UX, UY, UZ + 0.2); wedge.visible = false; X.tag(wedge, "Шаантаг хэмжүүр (1 мм хуваарь)");
  const lblU = X.label("", [UX, 1.55, UZ]);
  const ruts = (xm, depth) => { const w1 = 0.95, w2 = 2.75, s = 0.28; const g = (c) => Math.exp(-(((xm - c) / s) ** 2)) - 0.22 * Math.exp(-(((xm - c - 0.5) / 0.18) ** 2)) - 0.22 * Math.exp(-(((xm - c + 0.5) / 0.18) ** 2)); return depth / 1000 * (0.8 * g(w1) + g(w2)); };
  let rutSeg = 0;
  function drawRut() {
    const d = segRut[rutSeg] || 5, P = ugeo.attributes.position.array, C = ucg.attributes.position.array;
    for (let j = 0; j <= NU; j++) { const xm = j / NU * 3.75, y = UY - ruts(xm, d) * 10 / 5 * 5; P[j * 3 + 1] = y; P[((NU + 1) + j) * 3 + 1] = y; C[j * 3 + 1] = y; C[((NU + 1) + j) * 3 + 1] = 0.25; }
    for (const g of [ugeo, ucg]) { g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }
  }

  /* ---- самбар ---- */
  const bd = board(X, 6.2, 2.5, { px: 1400, y: 1.9 }); X.add(bd.g, 2.9, 0, -3.05); X.tag(bd.g, "Профиль ба IRI хэсэг бүрээр");
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, `Уртын профиль ба IRI (ISO 8608 ангилал ${clsName()}, «алтан машин» 80 км/ц)`, 20, 30, { f: F(28, 800) });
      const pts = []; for (let i = 0; i < NP; i += 4) pts.push([i * DXP, z[i] * 1000]);
      const done = runI >= NP - 1 ? NSEG : Math.max(0, Math.floor((runI - I0) * DXP / SEGL));
      gplot(c, 0, 52, W - 4, H * 0.52, [{ pts, c: "#334155", w: 2 }], { xr: [0, LTOT], xl: "", yl: "мм", fs: 20, xt: [0, 111, 211, 311, 411, 511],
        under: (sx, sy, X0, Y0, pw, ph) => { for (let k = 0; k < NSEG; k++) { const v = segIRI[k]; if (k >= done) continue; c.fillStyle = cond(v)[1] + "22"; c.fillRect(sx(11 + k * SEGL), Y0, sx(11 + (k + 1) * SEGL) - sx(11 + k * SEGL), ph); } },
        over: (sx, sy, X0, Y0) => { for (const d of defects) if (d.type === "ph") { c.fillStyle = "#0f172a"; c.beginPath(); c.arc(sx(d.x), Y0 + 10, 4, 0, TAU); c.fill(); } if (runI > 0 && runI < NP - 1) { c.strokeStyle = "#e11d48"; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(runI * DXP), Y0); c.lineTo(sx(runI * DXP), Y0 + H); c.stroke(); } } });
      const y0 = 52 + H * 0.52 + 12, bw = (W - 40) / NSEG;
      for (let k = 0; k < NSEG; k++) { const x = 20 + k * bw, v = segIRI[k], ok = k < done, [cn, col] = cond(v);
        rr(c, x + 4, y0, bw - 8, H - y0 - 10, 12); c.fillStyle = ok ? col : "#e2e8f0"; c.fill();
        txt(c, `${k * 100}–${(k + 1) * 100} м`, x + bw / 2, y0 + 26, { f: F(21, 700), c: ok ? "#ffffff" : "#64748b", a: "center" });
        txt(c, ok ? `IRI ${nf(v, 2)}` : "—", x + bw / 2, y0 + 64, { f: F(30, 800), c: ok ? "#ffffff" : "#94a3b8", a: "center" });
        txt(c, ok ? cn : "хэмжээгүй", x + bw / 2, y0 + 100, { f: F(20, 700), c: ok ? "#ffffff" : "#94a3b8", a: "center" }); }
    });
  }

  /* ---- төлөв ---- */
  let st = "idle", tq = 0, runI = 0, swing = null, bpnRes = [], rutRes = [], ruler = null, wr = 0;
  function plotIRI() { const done = runI >= NP - 1 ? NSEG : Math.max(0, Math.floor((runI - I0) * DXP / SEGL)); X.bars(segIRI.map((v, k) => [`${k + 1}`, k < done ? +v.toFixed(2) : 0, cond(v)[1]])); }
  function startRun() { if (st !== "idle") { X.note("Өөр хэмжилт явагдаж байна", true); return; } st = "run"; tq = 0; runI = 0; X.step(0); }
  function finishRun() {
    st = "idle"; runI = NP - 1; plotIRI(); drawBoard();
    segIRI.forEach((v, k) => { const def = defects.filter((d) => d.x >= 11 + k * SEGL && d.x < 11 + (k + 1) * SEGL), n = (t) => def.filter((d) => d.type === t).length; X.row(["IRI", `${k * 100}–${(k + 1) * 100} м`, nf(v, 2), "м/км", `${cond(v)[0]} · нүх ${n("ph")}, нөхөөс ${n("pa")}, ан цав ${n("cr")}`]); });
    X.step(1); X.step(2); conclude(); X.sync();
  }
  function startBPN() {
    if (st !== "idle") { X.note("Өөр хэмжилт явагдаж байна", true); return; }
    const s = SURF[X.p.surf] || SURF.ac, T = +X.p.ts, base = X.p.wet ? s.w : s.d, meas = base - 0.25 * (T - 20);
    swing = { k: 0, vals: [], meas, T, wet: !!X.p.wet, s: X.p.surf, ph: -1, tq: 0, a0: arm.rotation.z }; st = "bpn"; X.step(3);
  }
  function finishBPN() {
    const v = swing.vals, mean = v.reduce((a, b) => a + b, 0) / v.length, b20 = mean + 0.25 * (swing.T - 20), s = SURF[swing.s];
    const crit = swing.wet ? (b20 >= 55 ? "≥ 55 — аюултай хэсэг (уулзвар, налуу) хүртэл тохиромжтой" : b20 >= 45 ? "45–55 — ердийн замд хангалттай" : "< 45 — гулгамтгай, гадаргууг ширүүсгэх шаардлагатай") : "хуурай (лавлагаа)";
    bpnRes.push({ s: swing.s, wet: swing.wet, mean, b20 });
    X.row(["BPN", `${s.n.split(" (")[0]}, ${swing.wet ? "нойтон" : "хуурай"}, ${swing.T} °C`, `${v.join(", ")} → ${nf(b20, 0)} (20 °C)`, "BPN", crit]);
    st = "idle"; swing = null; conclude(); X.sync();
  }
  function startRut() {
    if (st !== "idle") { X.note("Өөр хэмжилт явагдаж байна", true); return; }
    rutSeg = clamp(+X.p.seg - 1, 0, NSEG - 1); drawRut();
    let mx = 0, at = 0; for (let j = 0; j <= 300; j++) { const xm = 0.375 + j / 300 * 3.0, d = -ruts(xm, segRut[rutSeg]) * 1000; if (d > mx) { mx = d; at = xm; } }
    ruler = { d: Math.max(0, mx + X.noise(0.5)), at }; st = "rut"; tq = 0; X.step(4);
  }
  function finishRut() {
    const d = ruler.d, g = d < 10 ? "бага (< 10 мм)" : d < 20 ? "дунд (10–20 мм) — хяналтад" : "их (> 20 мм) — засвар, тэгшлэх үе шаардлагатай";
    rutRes[rutSeg] = d; X.row(["Мөрийн гүн", `${rutSeg + 1}-р хэсэг, гадна дугуйн мөр`, nf(d, 1), "мм", g]); st = "idle"; conclude(); X.sync();
  }
  function conclude() {
    const parts = [], done = runI >= NP - 1;
    if (done) { const avg = segIRI.reduce((a, b) => a + b, 0) / NSEG, worst = segIRI.indexOf(Math.max(...segIRI)); parts.push(`IRI хэсгүүдээр: ${segIRI.map((v) => nf(v, 2)).join(", ")} м/км; дундаж <b>${nf(avg, 2)} м/км</b> (${cond(avg)[0]}), хамгийн муу — <b>${worst + 1}-р хэсэг ${nf(segIRI[worst], 2)} м/км</b>${defects.some((d) => d.type === "ph") ? " (нүх, нөхөөсний ирмэг IRI-г огцом өсгөдөг)" : ""}`); }
    const b = bpnRes[bpnRes.length - 1]; if (b) parts.push(`BPN (${b.wet ? "нойтон" : "хуурай"}, 20 °C) = <b>${nf(b.b20, 0)}</b>${b.wet ? (b.b20 < 45 ? " — гулгамтгай" : " — хангалттай") : ""}`);
    const rt = rutRes.map((v, i) => v != null ? `${i + 1}: ${nf(v, 1)} мм` : null).filter(Boolean); if (rt.length) parts.push(`мөрийн гүн ${rt.join(", ")}`);
    if (!parts.length) { X.result(null); return; }
    let rec = ""; if (done) { const bad = segIRI.map((v, k) => [v, k]).filter(([v]) => v >= 6).map(([, k]) => k + 1); rec = bad.length ? ` Зөвлөмж: ${bad.join(", ")}-р хэсэгт нөхөн сэргээлт/давхар хучилт; бусад хэсэгт урсгал засвар (нүх нөхөх, ан цав битүүмжлэх).` : " Зөвлөмж: урсгал засвар хангалттай."; }
    X.result(parts.join("; ") + "." + rec); if (done && bpnRes.length && rutRes.some((v) => v != null)) X.step(5);
  }
  function placeVan(m) { const x = xOf(m), y = RY + zAt(m) * VE, y2 = RY + zAt(Math.min(LTOT, m + 4)) * VE, y1 = RY + zAt(Math.max(0, m - 4)) * VE; van.position.set(x, Math.max(y, (y1 + y2) / 2) + 0.02, RZ); van.rotation.z = clamp(Math.atan2(y2 - y1, 8 * SXm) * 0.6, -0.25, 0.25);
    const gy = RY + zAt(Math.min(LTOT, m + 0.72 / SXm)) * VE; beams.forEach((bm) => (bm.scale.y = Math.max(0.02, van.position.y + 0.18 - gy))); }

  const I = {
    title: "Замын гадаргуугийн үнэлгээ: IRI, барьцалдалт (BPN), мөрийн гүн",
    goal: "Инерцийн профилометрээр замын уртын профилийг (ISO 8608 ангилал, нүх, нөхөөс, ан цав) хэмжиж, <b>«алтан машин»-ы (дөрөвний нэг машин) загвараар 80 км/ц-д IRI</b>-г 100 м-ийн хэсэг бүрээр тооцоолж, байдлын үнэлгээ өгнө; Британийн дүүжингээр <b>BPN</b>, 3 м-ийн шугамаар <b>мөрийн гүн</b>-г хэмжинэ.",
    kit: ["Инерцийн профилометр (ASTM E950, 2 лазер, акселерометр), DMI", "«Алтан машин» загвар (ASTM E1926): k₁ = 653, k₂ = 63.3 с⁻², c = 6.0 с⁻¹, μ = 0.15", "Британийн дүүжин (EN 13036-4, ASTM E303), ус, термометр", "3 м-ийн шугам, шаантаг хэмжүүр (ГОСТ 32825)", "Хэмжилтийн хэсгийн тэмдэглэгээ (100 м)"],
    theory: "<p><b>IRI</b> = (1/L)∫|ż<sub>s</sub> − ż<sub>u</sub>|dt — дөрөвний нэг машины пүршин ба пүршгүй массын харьцангуй хурдны нийлбэр, 80 км/ц-д, м/км. Тэгшитгэл: z̈<sub>s</sub> = −c(ż<sub>s</sub> − ż<sub>u</sub>) − k₂(z<sub>s</sub> − z<sub>u</sub>); μz̈<sub>u</sub> = c(ż<sub>s</sub> − ż<sub>u</sub>) + k₂(z<sub>s</sub> − z<sub>u</sub>) − k₁(z<sub>u</sub> − y). Эхний 11 м-ийн налуугаар эхлүүлнэ.</p>" +
      "<p><b>ISO 8608:</b> G<sub>d</sub>(n) = G<sub>d</sub>(n₀)(n/n₀)<sup>−2</sup>, n₀ = 0.1 цикл/м; A: 16, B: 64, C: 256, D: 1024, E: 4096 ×10⁻⁶ м³. Энэ загварт налууг цагаан шуугианаар үүсгэж σ = 2πn₀√(G<sub>d</sub>/2Δ). Ийм профильд IRI ≈ 0.55·√(G<sub>d</sub>·10⁶) м/км (Sayers-ийн IRI ≈ 0.78·√G<sub>s</sub>, G<sub>s</sub> = (2πn₀)²G<sub>d</sub>-тэй ойролцоо): ангиллын төв утгаар A ≈ 2.2, B ≈ 4.4, C ≈ 9, D ≈ 18, E ≈ 35 м/км. Шинэ хучилтын IRI 0.8–1.5 м/км нь A ангиллын доод хэсэгт (G<sub>d</sub> ≈ 2–8·10⁻⁶) харгалзана — ISO 8608-ын ангилал бүдүүвч тул IRI-ийн үнэлгээтэй шууд давхцахгүй.</p>" +
      "<p><b>Үнэлгээ</b> (Дэлхийн банк, хатуу хучилт): &lt; 2 маш сайн, 2–4 сайн, 4–6 дунд, 6–10 муу, &gt; 10 маш муу; шинэ хучилтыг ихэвчлэн IRI ≤ 2.0 м/км-ээр хүлээн авна. <b>BPN</b> — нойтон гадаргуу дээрх дүүжингийн үлдэгдэл энерги (0–150); 20 °C руу ойролцоогоор +0.25·(T − 20) засна; нойтон BPN &lt; 45 бол гулгамтгай. <b>Мөрийн гүн</b> — 3 м шугамын доорх хамгийн их зай.</p>",
    safety: "Замын хэмжилтийг хөдөлгөөний аюулгүй байдлын тэмдэг, дохиотой машин, хамгаалалтын хантаазтай хийнэ; профилометр замын хөдөлгөөнд саад болохгүй хурдтай явна. Дүүжинг суллахад гар, хөлөө замаас нь холдуул.",
    steps: ["Профилийн ангилал, гэмтлийн нягтыг сонгож замыг бэлтгэнэ", "Профилометрээр 0–500 м замыг хэмжинэ", "«Алтан машин»-аар IRI-г 100 м-ийн хэсэг бүрээр тооцож байдлыг үнэлнэ", "Британийн дүүжингээр 5 удаа савлуулж BPN-ийг 20 °C-д шилжүүлнэ", "3 м шугамаар хэсэг бүрийн мөрийн гүнийг хэмжинэ", "IRI, BPN, мөрийн гүнийг нэгтгэж засварын зөвлөмж гаргана"],
    params: [
      { k: "cls", n: "Профилийн ангилал (ISO 8608)", opts: Object.entries(CLS).map(([k, v]) => [k, v[1]]), v: "B" },
      { k: "ph", n: "Нүх (км тутамд)", u: "ш", min: 0, max: 30, step: 1, v: 6 },
      { k: "pa", n: "Нөхөөс (км тутамд)", u: "ш", min: 0, max: 30, step: 1, v: 6 },
      { k: "cr", n: "Хөндлөн ан цав", opts: [["none", "Байхгүй"], ["some", "Цөөн (~18 м тутам)"], ["many", "Олон, шатлалтай (~6 м)"]], v: "some" },
      { k: "surf", n: "Гадаргуу (BPN)", opts: Object.entries(SURF).map(([k, v]) => [k, v.n]), v: "ac" },
      { k: "wet", n: "Нойтон гадаргуу", bool: true, v: true },
      { k: "ts", n: "Гадаргуугийн температур", u: "°C", min: 5, max: 35, step: 1, v: 20 },
      { k: "seg", n: "Мөрийн гүн хэмжих хэсэг", u: "", min: 1, max: 5, step: 1, v: 1 },
    ],
    actions: [{ k: "run", n: "Профилометрээр хэмжих", pri: true, icon: "play" }, { k: "bpn", n: "BPN (5 савлалт)", icon: "drop" }, { k: "rut", n: "Мөрийн гүн хэмжих", icon: "search" }, { k: "new", n: "Шинэ зам үүсгэх", icon: "shuffle" }],
    chart: { x: "Хэсэг (100 м)", y: "IRI, м/км", type: "line", yr: [0, 12], lines: [{ y: 2, n: "2", c: "#15803d" }, { y: 4, n: "4", c: "#d97706" }, { y: 6, n: "6", c: "#dc2626" }] },
    cols: ["Хэмжилт", "Байрлал", "Утга", "Нэгж", "Үнэлгээ"],
    view: { pos: [0.0, 8.4, 16.8], target: [0.0, 2.3, -0.3] },
    reset() {
      st = "idle"; tq = 0; runI = 0; swing = null; bpnRes = []; rutRes = []; ruler = null; generate(); placeVan(0); placeQ(0, 0, 0); arm.rotation.z = 0; ptr.rotation.z = Math.PI / 2;
      rutSeg = clamp(+X.p.seg - 1, 0, NSEG - 1); drawRut(); edge.position.y = UY + 0.6; wedge.visible = false; X.bars([]); plotIRI(); X.result(null);
    },
    onParam(k) {
      if (["cls", "ph", "pa", "cr"].includes(k) && st === "idle") { generate(); runI = 0; plotIRI(); rutSeg = clamp(+X.p.seg - 1, 0, NSEG - 1); drawRut(); conclude(); }
      if (k === "seg" && st === "idle") { rutSeg = clamp(+X.p.seg - 1, 0, NSEG - 1); drawRut(); wedge.visible = false; edge.position.y = UY + 0.6; }
    },
    onAction(k) { if (k === "run") startRun(); else if (k === "bpn") startBPN(); else if (k === "rut") startRut(); else if (k === "new") { if (st !== "idle") { X.note("Хэмжилт явагдаж байна", true); return; } seed = 1 + Math.floor(Math.random() * 1e6); runI = 0; generate(); plotIRI(); drawRut(); conclude(); X.sync(); } },
    tick(dt) {
      if (st === "run") {
        tq += dt; const m = Math.min(LTOT, tq * 42); runI = Math.min(NP - 1, Math.floor(m / DXP)); placeVan(m);
        const i = runI; placeQ(z[i], zU[i], zS[i]);
        wr += dt; if (wr > 0.25) { wr = 0; plotIRI(); drawBoard(); }
        if (m >= LTOT) finishRun();
      }
      if (st === "bpn") {
        const s = swing; s.tq += dt;
        const target = clamp(s.meas, 0, 150);
        if (s.ph === -1) { const u = ease(clamp(s.tq / 0.7, 0, 1)); arm.rotation.z = lerp(s.a0, Math.PI / 2, u); ptr.rotation.z = Math.PI / 2; if (u >= 1) { s.ph = 0; s.tq = 0; } } // гарыг өргөж түгжээнд тавина
        else if (s.ph === 0) { const u = clamp(s.tq / 0.55, 0, 1); arm.rotation.z = Math.PI / 2 * Math.cos(u * Math.PI / 2); if (arm.rotation.z < ptr.rotation.z) ptr.rotation.z = arm.rotation.z; if (u >= 1) { s.ph = 1; s.tq = 0; s.cur = Math.round(clamp(target + X.noise(1.0) + (s.k === 0 ? 1.5 : 0), 0, 150)); } }
        else if (s.ph === 1) { const u = clamp(s.tq / 0.45, 0, 1), th = angOf(s.cur); arm.rotation.z = th * Math.sin(u * Math.PI / 2); if (arm.rotation.z < ptr.rotation.z) ptr.rotation.z = arm.rotation.z; if (u >= 1) { s.ph = 2; s.tq = 0; s.vals.push(s.cur); } }
        else if (s.ph === 2) { const u = clamp(s.tq / 0.7, 0, 1), th = angOf(s.cur); arm.rotation.z = lerp(th, Math.PI / 2, ease(u)); if (u >= 1) { s.k++; s.tq = 0; if (s.k >= 5) { finishBPN(); } else { s.ph = 0; ptr.rotation.z = Math.PI / 2; } } }
      }
      if (st === "rut") {
        tq += dt; const u1 = ease(clamp(tq / 0.8, 0, 1)), u2 = ease(clamp((tq - 0.9) / 0.8, 0, 1)), gap = ruler.d / 1000 * 10;
        edge.position.y = lerp(UY + 0.6, UY + 0.005, u1); wedge.visible = tq > 0.9; const wx = UX - UW / 2 + ruler.at / 3.75 * UW; wedge.position.set(wx + (1 - u2) * 0.8, UY - gap, UZ - 0.1); wedge.scale.y = Math.max(0.002, gap);
        if (tq > 1.9) finishRut();
      }
      if (st !== "bpn" && Math.abs(arm.rotation.z) > 1e-4) arm.rotation.z *= Math.max(0, 1 - dt * 2.5); // тест дууссаны дараа гар доош унжина
      const lastB = bpnRes[bpnRes.length - 1];
      setL(lblV, st === "run" ? `${nf(runI * DXP, 0)} м · хэсэг ${Math.min(NSEG, Math.max(1, Math.floor((runI - I0) * DXP / SEGL) + 1))}` : "Профилометр");
      lblV.pos[0] = van.position.x; lblV.pos[1] = van.position.y + 1.1;
      setL(lblB, st === "bpn" ? `Савлалт ${Math.min(5, swing.k + 1)}/5 · ${swing.vals.join(" ")}` : lastB ? `BPN₂₀ = ${nf(lastB.b20, 0)}` : "Британийн дүүжин");
      setL(lblU, st === "rut" ? "Шаантаг оруулж байна…" : rutRes[rutSeg] != null ? `${rutSeg + 1}-р хэсэг: ${nf(rutRes[rutSeg], 1)} мм` : "3 м шугам, мөрийн гүн");
      setL(lblQ, st === "run" ? `z_s − z_u: ${sg((zS[runI] - zU[runI]) * 1000, 1)} мм` : "Алтан машин (ASTM E1926)");
    },
    read() {
      const r = [["Байрлал", nf(runI * DXP, 0), "м"]], done = runI >= NP - 1, k = Math.max(0, Math.min(NSEG - 1, Math.floor((runI - I0) * DXP / SEGL)));
      if (st === "run") { let s = 0, n = 0; const a = I0 + k * SEGL / DXP; for (let i = a + 1; i <= runI; i++) { s += rs[i]; n++; } r.push(["IRI (одоогийн хэсэг)", n ? nf(s / n * 1000, 2) : "—", "м/км"]); }
      if (done) r.push(["IRI дундаж", nf(segIRI.reduce((a, b) => a + b, 0) / NSEG, 2), "м/км"]);
      const b = bpnRes[bpnRes.length - 1]; r.push(["BPN₂₀", b ? nf(b.b20, 0) : "—"], ["Мөрийн гүн", rutRes[rutSeg] != null ? nf(rutRes[rutSeg], 1) : "—", "мм"]);
      return r;
    },
    busy: () => st !== "idle",
    snap: () => ({ seed, done: runI >= NP - 1, bpn: bpnRes, rut: rutRes.map((v) => v == null ? null : +v.toFixed(2)) }),
    load(s) {
      if (!s) return; st = "idle"; swing = null; ruler = null; seed = +s.seed || 1; generate(); runI = s.done ? NP - 1 : 0; placeVan(s.done ? LTOT : 0);
      bpnRes = Array.isArray(s.bpn) ? s.bpn.map((q) => ({ s: SURF[q.s] ? q.s : "ac", wet: !!q.wet, mean: +q.mean, b20: +q.b20 })) : []; rutRes = Array.isArray(s.rut) ? s.rut.map((v) => v == null ? undefined : +v) : [];
      arm.rotation.z = 0; ptr.rotation.z = Math.PI / 2; plotIRI(); drawBoard(); conclude();
    },
    dispose() { rtex.dispose(); rmat.dispose(); ktex.dispose(); kmat.dispose(); stex.dispose(); smat.dispose(); helGeo.dispose(); slab.material.map?.dispose(); umat.map?.dispose(); umat.dispose(); },
  };
  return I;
};

/* ======================= бүртгэл ======================= */
const ORDER = ["asph", "bit", "agg", "pave", "iri"];
SG.sim("road", (X, mode) => (RD[mode] || RD[ORDER.find((k) => RD[k])])(X));
})();
