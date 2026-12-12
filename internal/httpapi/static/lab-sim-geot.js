/* surgalt.mn — лабораторийн хөдөлгүүр «geot»: хөрсний механик, суурь (их сургуулийн барилгын инженерийн хөтөлбөр).
   atter — Аттербергийн хязгаар (Касаграндегийн багаж, 3 мм утас, пластикийн диаграм, USCS / ГОСТ 25100)
   oedo  — консолидаци (хөшүүргэн одометр, √t Тейлор / lg t Касагранде, e–lg σ′, Cc, Cr, σ′p, суурийн суулт, t₉₀)
   cbr   — CBR (ачааллын рам, хэмжих цагираг, дэвтээлт ба хавалт, муруйн засвар, 2.5 / 5.0 мм)
   found — суурийн даац (штампын туршилт → k, E; Терцаги / Мейерхоф / EN 1997-1 даац, эвдрэлийн шаантаг, суулт)
   slope — налуугийн тогтворжилт (Феллениус ба Бишопын хялбаршуулсан арга, критик тойргийн торон хайлт, бэхжүүлэлт)
   pile  — гадасны статик ачааллын туршилт (α / β арга + ёроолын эсэргүүцэл, тогтоосон ачааллын шат, Дэвиссон)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Талбайн туршилтыг масштабтай зүсэлтийн загвараар үзүүлнэ.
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

const GE = {};

/* ======================= atter — Аттербергийн хязгаар ======================= */
GE.atter = (X) => {
  const SO = {
    loess: { n: "Лёссжсон шавранцар (УБ, Туулын II дэнж)", LL: 26.5, PL: 20.4, If: 7.5, wn: 11.5, cl: 12, c: "#c8a46e" },
    silt: { n: "Голын шавранцар (Туулын хөндий)", LL: 31.0, PL: 25.6, If: 9.0, wn: 27.5, cl: 9, c: "#9d8c72" },
    lean: { n: "Туранхай шавар", LL: 38.5, PL: 20.0, If: 13.0, wn: 23.5, cl: 28, c: "#a97b52" },
    sandy: { n: "Элсэрхэг шавар", LL: 31.5, PL: 16.8, If: 10.0, wn: 17.0, cl: 18, c: "#b88f5f" },
    fat: { n: "Тарган шавар (монтмориллонитот)", LL: 68.0, PL: 26.5, If: 27.0, wn: 34.0, cl: 52, c: "#7b6253" },
    msilt: { n: "Уян шавранцар (диатомт, вулканы)", LL: 57.0, PL: 37.5, If: 20.0, wn: 46.0, cl: 20, c: "#8e8a7b" },
  };
  const soil = () => SO[X.p.soil] || SO.lean;
  const DX = -2.0, DZ = 0.45, PX = 0.95, PZ = 1.05, BX = 3.05, BZ = -0.55, OX = 5.85, OZ = -1.45, TX = 3.05, TZ = 1.75;
  const steel = "#c3c9d1", brass = X.mat("#c9a44c", { m: 0.85, r: 0.3, side: 2 });
  const pasteM = own(X, soil().c, { r: 0.9 });

  /* ---- 3D: Касаграндегийн багаж ---- */
  const dev = new T.Group(); X.add(dev, DX, 0, DZ);
  const base = X.box(1.25, 0.5, 1.5, "#1d2126", { r: 0.92 }); dev.add(base); X.tag(base, "Хатуу резинэн суурь (ASTM D4318: 150×125×50 мм, Шор D 80–90)");
  [-0.34, 0.34].forEach((x) => { const p = X.box(0.07, 0.56, 0.42, steel, { m: 0.6, r: 0.35 }); p.position.set(x, 0.5, -0.55); dev.add(p); });
  const pinM = X.cyl(0.03, 0.03, 0.82, steel, { m: 0.8, r: 0.25 }); pinM.rotation.z = Math.PI / 2; pinM.position.set(0.41, 0.98, -0.62); dev.add(pinM);
  const piv = new T.Group(); piv.position.set(0, 0.98, -0.62); dev.add(piv);
  const cup = new T.Mesh(new T.SphereGeometry(0.54, 36, 12, 0, TAU, Math.PI * 2 / 3, Math.PI / 3), brass); cup.position.set(0, 0.06, 0.77); piv.add(cup);
  const rim = new T.Mesh(new T.TorusGeometry(0.468, 0.012, 6, 40), brass); rim.rotation.x = Math.PI / 2; rim.position.set(0, 0.06 - 0.27, 0.77); piv.add(rim);
  piv.add(seg(bar(X, 0.16, 0.035, "#c9a44c", { m: 0.85, r: 0.3 }), 0, 0, 0, 0, -0.2, 0.31));
  const knuckle = X.cyl(0.055, 0.055, 0.22, "#c9a44c", { m: 0.85, r: 0.3 }); knuckle.rotation.z = Math.PI / 2; knuckle.position.set(0.11, 0, 0); piv.add(knuckle);
  const fol = X.box(0.16, 0.05, 0.14, "#b08d3c", { m: 0.8, r: 0.35 }); fol.position.set(0, -0.27, 0.18); piv.add(fol);
  X.tag(cup, "Гуулин аяга (R 54 мм) — камаар 10 мм өргөгдөж резинэн суурь дээр унана");
  // зуурмаг (аяганы ёроолд ≤10 мм зузаан) ба ховилын канвас
  const pst = new T.Group(); cup.add(pst);
  const pp = [[0.001, -0.535]]; for (let i = 0; i <= 6; i++) { const y = -0.535 + i * (0.095 / 6); pp.push([Math.sqrt(Math.max(1e-6, 0.535 * 0.535 - y * y)), y]); }
  pst.add(X.lathe(pp, pasteM));
  const [gcv, gc] = canvas(256, 256), gtex = ctex(gcv);
  const gTop = new T.Mesh(new T.CircleGeometry(0.306, 40), new T.MeshStandardMaterial({ map: gtex, roughness: 0.85 })); gTop.rotation.x = -Math.PI / 2; gTop.position.y = -0.439; pst.add(gTop);
  pst.visible = false;
  // кам, бариул
  const camG = new T.Group(); camG.position.set(0, 0.6, -0.42); dev.add(camG);
  const camGeo = new T.CylinderGeometry(0.11, 0.11, 0.1, 24); camGeo.rotateZ(Math.PI / 2); camGeo.translate(0, 0.035, 0);
  camG.add(new T.Mesh(camGeo, X.mat("#8b949e", { m: 0.8, r: 0.3 })));
  const shaft = X.cyl(0.028, 0.028, 1.04, steel, { m: 0.85, r: 0.25 }); shaft.rotation.z = -Math.PI / 2; shaft.position.set(-0.38, 0.6, -0.42); dev.add(shaft);
  const crank = new T.Group(); crank.position.set(0.66, 0.6, -0.42); dev.add(crank);
  crank.add(X.box(0.05, 0.4, 0.07, steel, { m: 0.8, r: 0.3 }));
  const knob = X.cyl(0.045, 0.045, 0.24, "#111827", { r: 0.5 }); knob.rotation.z = -Math.PI / 2; knob.position.set(0.0, 0.36, 0); crank.add(knob);
  X.tag(crank, "Бариул — 1 эргэлт = 1 цохилт (2 цохилт/с)");
  const cnt = X.rbox(0.22, 0.3, 0.34, 0.03, "#334155", { r: 0.5 }); cnt.position.set(-0.49, 0.56, -0.55); dev.add(cnt); X.tag(cnt, "Цохилт тоологч");
  // ховилын багаж (ASTM-ийн хавтгай багаж, 10 мм өндрийн блоктой)
  const tool = new T.Group(); X.add(tool, DX + 1.25, 0, DZ + 1.1, 0.35);
  tool.add(X.box(0.2, 0.025, 1.0, "#d5dbe2", { m: 0.85, r: 0.25 }));
  const tblk = X.box(0.22, 0.1, 0.16, "#aeb6c0", { m: 0.8, r: 0.3 }); tblk.position.z = -0.42; tool.add(tblk);
  const ttip = X.box(0.02, 0.08, 0.1, "#d5dbe2", { m: 0.85 }); ttip.position.set(0, 0.02, 0.45); tool.add(ttip);
  X.tag(tool, "Ховил гаргагч (ёроол 2 мм, гүн 8 мм; 10 мм шалгах блоктой)");
  const toolHome = tool.position.clone();

  /* ---- 3D: бусад хэрэгсэл ---- */
  const dish = X.add(X.lathe([[0.001, 0], [0.32, 0], [0.52, 0.09], [0.66, 0.26], [0.72, 0.34], [0.68, 0.36], [0.6, 0.28], [0.46, 0.13], [0.28, 0.07], [0.001, 0.07]], "#f8fafc", { seg: 40 }), -4.85, 0, 0.9);
  X.tag(dish, "Шаазан аяга — хөрсийг нэрмэл устай зуурна");
  const dp = new T.Mesh(new T.SphereGeometry(0.42, 20, 12), pasteM); dp.scale.set(1, 0.28, 1); dp.position.set(-4.85, 0.12, 0.9); X.add(dp, -4.85, 0.12, 0.9);
  const spat = new T.Group(); X.add(spat, -4.25, 0.34, 0.75, -0.4); spat.rotation.z = 0.25;
  const blade = X.box(0.66, 0.012, 0.14, "#d5dbe2", { m: 0.85, r: 0.25 }); blade.position.x = -0.33; spat.add(blade); const sh = X.cyl(0.04, 0.04, 0.6, "#8b5a2b"); sh.rotation.z = -Math.PI / 2; spat.add(sh);
  const wb = X.add(X.lathe([[0.001, 0], [0.3, 0], [0.32, 0.05], [0.32, 1.0], [0.2, 1.14], [0.1, 1.2], [0.1, 1.3], [0.001, 1.3]], "#eef6fb", { seg: 28, r: 0.45 }), -6.2, 0, -0.7);
  X.add(X.tube([[-6.2, 1.28, -0.7], [-6.2, 1.6, -0.7], [-6.0, 1.74, -0.7], [-5.82, 1.62, -0.7]], 0.022, "#f8fafc"), 0, 0, 0);
  X.tag(wb, "Нэрмэл усны угаагуур");
  const sv = new T.Group(); X.add(sv, -5.5, 0, -2.3); X.tag(sv, "Шигшүүр №40 (425 мкм) — LL, PL-ийг энэ шигшүүрээр нэвтэрсэн хэсэг дээр тодорхойлно");
  sv.add(X.cyl(1.0, 1.0, 0.5, "#c9a44c", { m: 0.85, r: 0.3, open: true, side: 2 }));
  const [mcv, mc] = canvas(256, 256); mc.fillStyle = "#b8955a"; mc.fillRect(0, 0, 256, 256); mc.strokeStyle = "rgba(60,40,10,.55)"; mc.lineWidth = 1; for (let i = 0; i < 256; i += 4) { mc.beginPath(); mc.moveTo(i, 0); mc.lineTo(i, 256); mc.moveTo(0, i); mc.lineTo(256, i); mc.stroke(); }
  const mesh = new T.Mesh(new T.CircleGeometry(0.98, 36), new T.MeshStandardMaterial({ map: ctex(mcv), roughness: 0.6, metalness: 0.4 })); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.12; sv.add(mesh);
  sv.add(X.cyl(1.02, 1.02, 0.12, "#a88a3c", { m: 0.85, r: 0.3 }));
  // пластик хязгаарын шилэн хавтан, 3 мм жишиг саваа, утас
  const glass = X.add(X.box(2.0, 0.05, 1.4, own(X, "#dfe9ee", { r: 0.35, op: 0.8 })), PX, 0, PZ); glass.renderOrder = 2;
  X.tag(glass, "Бүдэг шилэн хавтан — PL-ийн утсыг алгаар өнхрүүлнэ");
  const refRod = X.add(X.cyl(0.015, 0.015, 1.1, "#9aa3ad", { m: 0.85, r: 0.25 }), PX + 0.55, 0.065, PZ - 0.5); refRod.rotation.z = Math.PI / 2;
  X.tag(refRod, "3 мм-ийн жишиг саваа");
  const thrG = new T.CylinderGeometry(1, 1, 1, 18); thrG.rotateZ(Math.PI / 2);
  const thread = new T.Mesh(thrG, pasteM); thread.visible = false; X.add(thread, PX, 0.1, PZ + 0.1);
  const crumbs = []; for (let i = 0; i < 7; i++) { const m = new T.Mesh(thrG, pasteM); m.visible = false; X.add(m, PX, 0.07, PZ); crumbs.push(m); }
  // жигнүүр, чийгийн сав, хатаах шүүгээ
  const bal = X.device({ w: 1.5, h: 0.42, d: 1.7, color: "#e9edf3", screen: { w: 1.0, h: 0.2, y: 0.24, bg: "#0b1a12" } }); X.add(bal.g, BX, 0, BZ);
  const pan = X.cyl(0.55, 0.55, 0.035, "#d0d6dd", { m: 0.85, r: 0.25 }); pan.position.set(BX, 0.47, BZ - 0.15); X.add(pan, BX, 0.47, BZ - 0.15);
  X.add(X.cyl(0.08, 0.08, 0.06, "#9aa3ad", { m: 0.6 }), BX, 0.42, BZ - 0.15);
  X.tag(bal.g, "Электрон жин (0.01 г)");
  const tray = X.add(X.box(1.9, 0.06, 1.0, "#94a3b8", { m: 0.5, r: 0.4 }), TX, 0, TZ);
  const TP = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) TP.push([TX - 0.6 + i * 0.6, 0.06, TZ - 0.24 + j * 0.48]);
  TP.forEach(([x, y, z], i) => { X.add(X.cyl(0.23, 0.23, 0.18, "#cfd5dc", { m: 0.85, r: 0.25 }), x, y, z); X.add(X.text(String(i + 1), { w: 0.2, size: 60, color: "#0f172a" }), x, y + 0.09, z + 0.235); });
  X.tag(tray, "Чийгийн хөнгөн цагаан сав (дугаартай, массыг урьдчилан жигнэсэн)");
  const tin = new T.Group(); tin.add(X.cyl(0.23, 0.23, 0.18, "#cfd5dc", { m: 0.85, r: 0.25 })); const tsoil = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.05, 20), pasteM); tsoil.position.y = 0.16; tin.add(tsoil);
  tin.visible = false; X.add(tin, TX, 0.06, TZ);
  const oven = new T.Group(); X.add(oven, OX, 0, OZ, -0.3);
  oven.add(X.rbox(2.3, 2.5, 2.0, 0.08, "#e7ebf0", { r: 0.5 }));
  const door = X.rbox(1.9, 1.8, 0.08, 0.04, "#d6dbe2", { r: 0.5 }); door.position.set(0, 0.25, 1.02); oven.add(door);
  const win = X.box(1.2, 1.1, 0.02, own(X, "#1f2937", { op: 0.75, r: 0.2 })); win.position.set(0, 0.6, 1.07); oven.add(win);
  const ovs = X.screen(0.8, 0.26, { px: 200, bg: "#111827", fg: "#fca5a5", init: "110 °C" }); ovs.mesh.position.set(-0.45, 2.27, 1.01); oven.add(ovs.mesh);
  const hdl = X.box(0.08, 0.6, 0.1, "#475569"); hdl.position.set(0.82, 0.85, 1.1); oven.add(hdl);
  X.tag(oven, "Хатаах шүүгээ 110 ± 5 °C (ASTM D2216)");
  // самбар: урсалтын муруй ба пластикийн диаграм
  const bd = board(X, 6.4, 3.5, { px: 1200, y: 1.05 }); X.add(bd.g, 1.05, 0, -2.75, -0.03);
  X.tag(bd.g, "Самбар: урсалтын муруй ба Касаграндегийн пластикийн диаграм");
  const lblN = X.label("", [DX, 1.5, DZ + 0.3], { cls: "big" });
  X.label("Касаграндегийн багаж", [DX - 0.55, 0.62, DZ + 0.8]); X.label("PL: 3 мм утас", [PX, 0.45, PZ + 0.5]); X.label("Жин", [BX, 1.0, BZ]);
  const ov = X.overlay({ title: "Ховил (томруулсан, дээрээс)", w: 220, h: 196 });

  /* ---- тооцоо, төлөв ---- */
  let st = "idle", tq = 0, N = 0, ph = 0, closed = 0, trial = null, smp = null, trials = [], pls = [], res = null, mass = 0, kTin = 0, crankA = 0;
  const lift = () => (ph < 0.82 ? 0.1 * ph / 0.82 : 0);
  const A_line = (LL) => LL < 25.48 ? 4 : 0.73 * (LL - 20), U_line = (LL) => 0.9 * (LL - 8);
  function uscs(LL, PI) {
    if (!(PI > 0)) return ["NP", "пластик бус"];
    if (PI < 4 || PI < A_line(LL)) return LL < 50 ? ["ML", "шавранцар (бага пластиктай)"] : ["MH", "уян шавранцар"];
    if (PI <= 7 && LL < 50) return ["CL-ML", "шавранцар-туранхай шавар"];
    return LL < 50 ? ["CL", "туранхай шавар"] : ["CH", "тарган шавар"];
  }
  const gost = (PI) => PI < 1 ? "пластик бус" : PI <= 7 ? "элсэнцэр (Iₚ 1–7)" : PI <= 17 ? "шавранцар (Iₚ 7–17)" : "шавар (Iₚ > 17)";
  const consist = (IL, PI) => PI <= 7 ? (IL < 0 ? "хатуу" : IL <= 1 ? "пластик" : "урсамтгай") : IL < 0 ? "хатуу" : IL <= 0.25 ? "хагас хатуу" : IL <= 0.5 ? "хатуу пластик" : IL <= 0.75 ? "зөөлөн пластик" : IL <= 1 ? "урсамтгай пластик" : "урсамтгай";
  function weigh(w, pl) { const mt = +(17.4 + Math.random() * 4.2).toFixed(2), ms = pl ? 6 + Math.random() * 3 : 13 + Math.random() * 8, md = ms / (1 + w / 100); const m1 = +(mt + ms).toFixed(2), m2 = +(mt + md).toFixed(2); return { mt, m1, m2, w: (m1 - m2) / Math.max(0.01, m2 - mt) * 100 }; }
  function analyze() {
    const s = soil(), pts = trials.filter((t) => t.N >= 5 && t.N <= 100);
    let LL = null, If = null, r2 = null;
    if (pts.length >= 2) { const f = X.linfit(pts.map((t) => [lg(t.N), t.w])); if (f && f.a < 0) { LL = f.a * lg(25) + f.b; If = -f.a; r2 = f.r2; } }
    const near = pts.length ? pts.slice().sort((a, b) => Math.abs(a.N - 25) - Math.abs(b.N - 25))[0] : null;
    const LL1 = near ? near.w * (near.N / 25) ** 0.121 : null;
    const PLv = pls.length ? pls.reduce((a, p) => a + p.w, 0) / pls.length : null;
    const PI = LL != null && PLv != null ? LL - PLv : null;
    res = { LL, If, r2, LL1, near, PLv, PI, n: pts.length, IL: PI > 0 ? (s.wn - PLv) / PI : null, Ic: PI > 0 ? (LL - s.wn) / PI : null, cls: PI != null ? uscs(LL, PI) : null, act: PI > 0 ? PI / s.cl : null, It: PI > 0 && If > 0 ? PI / If : null };
    return res;
  }
  function plotSide() {
    X.plotSet(0, trials.filter((t) => t.N >= 5 && t.N <= 100).map((t) => [+lg(t.N).toFixed(4), +t.w.toFixed(2)]).sort((a, b) => a[0] - b[0]));
  }
  function drawGroove() {
    const c = gc, s = soil(), px = 256 / 61.2;
    c.fillStyle = s.c; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? "rgba(0,0,0,.06)" : "rgba(255,255,255,.07)"; c.fillRect((i * 97) % 256, (i * 57) % 256, 3, 2); }
    if (st !== "idle" || closed > 0 || N > 0) {
      const gw = (st === "prep" ? clamp(tq / 0.9, 0, 1) : 1), half = 5.5 * px, y0 = 128 - 128 * gw, y1 = 128 + 128 * gw;
      c.fillStyle = "rgba(60,40,25,.32)"; c.fillRect(128 - half, y0, 2 * half, y1 - y0);
      c.fillStyle = "rgba(35,22,12,.62)"; c.fillRect(128 - 1 * px, y0, 2 * px, y1 - y0);
      if (closed > 0) { const L2 = closed * px / 2; c.fillStyle = s.c; c.beginPath(); c.ellipse(128, 128, half * 0.9, L2, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1.2; c.stroke(); }
    }
    gtex.needsUpdate = true;
    // томруулсан цонх
    const o = ov.ctx, W = ov.W, H = ov.H; o.fillStyle = "#0b1020"; o.fillRect(0, 0, W, H);
    const cx = W / 2, cy = 92, R = 78, k = R / 30.6;
    o.fillStyle = "#c9a44c"; o.beginPath(); o.arc(cx, cy, R + 8, 0, TAU); o.fill();
    o.fillStyle = s.c; o.beginPath(); o.arc(cx, cy, R, 0, TAU); o.fill();
    if (st !== "idle" || closed > 0 || N > 0) {
      o.fillStyle = "rgba(60,40,25,.35)"; o.fillRect(cx - 5.5 * k, cy - R, 11 * k, 2 * R);
      o.fillStyle = "rgba(30,18,10,.75)"; o.fillRect(cx - 1 * k, cy - R, 2 * k, 2 * R);
      if (closed > 0) { o.fillStyle = s.c; o.beginPath(); o.ellipse(cx, cy, 5 * k, closed * k / 2, 0, 0, TAU); o.fill(); }
      o.strokeStyle = "#fde047"; o.lineWidth = 1.5; o.setLineDash([4, 3]); o.beginPath(); o.moveTo(cx + 13, cy - 6.5 * k); o.lineTo(cx + 26, cy - 6.5 * k); o.moveTo(cx + 13, cy + 6.5 * k); o.lineTo(cx + 26, cy + 6.5 * k); o.stroke(); o.setLineDash([]);
      txt(o, "13 мм", cx + 30, cy, { f: F(11, 700), c: "#fde047" });
    }
    txt(o, `N = ${N}`, 10, H - 14, { f: F(14, 800), c: "#7dffb2" });
    txt(o, `битүүрсэн ${closed.toFixed(1)} / 13 мм`, W - 8, H - 14, { f: F(11, 700), c: "#cbd5e1", a: "right" });
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      const r = res || {};
      txt(c, "Урсалтын муруй: w – lg N", 24, 30, { f: F(32, 800) });
      const pts = trials.filter((t) => t.N >= 5 && t.N <= 100).map((t) => [t.N, t.w]);
      const S = [{ pts, c: "#2563eb", dots: 7, line: false }];
      let wr = pts.length ? [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))] : [soil().LL - 6, soil().LL + 6];
      if (r.LL != null) { S.push({ pts: [[5, r.LL - r.If * lg(5 / 25)], [100, r.LL - r.If * lg(100 / 25)]], c: "#0f172a", w: 2, dash: [10, 6] }); wr = [Math.min(wr[0], r.LL - 3), Math.max(wr[1], r.LL + 3)]; }
      const yr = [Math.floor(wr[0] - 2), Math.ceil(wr[1] + 2)];
      const g1 = gplot(c, 6, 60, 560, H - 66, S, { xr: [5, 100], logx: true, xt: [5, 10, 15, 25, 40, 100], yr, xl: "Цохилтын тоо N (лог)", yl: "Чийг w, %", fs: 23 });
      if (r.LL != null) { c.strokeStyle = "#e11d48"; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(g1.sx(25), g1.Y0 + g1.ph); c.lineTo(g1.sx(25), g1.sy(r.LL)); c.lineTo(g1.X0, g1.sy(r.LL)); c.stroke(); c.setLineDash([]);
        txt(c, `LL = ${r.LL.toFixed(1)} %`, g1.sx(25) + 10, g1.sy(r.LL) - 20, { f: F(30, 800), c: "#e11d48", halo: "#fff", hw: 6 }); txt(c, `I_f = ${r.If.toFixed(1)}`, g1.X0 + g1.pw - 10, g1.Y0 + 24, { f: F(24, 700), c: "#334155", a: "right" }); }
      else txt(c, "≥ 2 цэг (15–35 цохилт) хэрэгтэй", g1.X0 + g1.pw / 2, g1.Y0 + g1.ph / 2, { f: F(24, 700), c: "#94a3b8", a: "center" });
      txt(c, "Пластикийн диаграм (USCS)", 610, 30, { f: F(32, 800) });
      gplot(c, 596, 60, 600, H - 66, [], { xr: [0, 100], yr: [0, 60], xt: [0, 20, 40, 60, 80, 100], yt: [0, 10, 20, 30, 40, 50, 60], xl: "Урсах хязгаар LL, %", yl: "PI, %", fs: 23,
        under: (sx, sy) => {
          c.fillStyle = "rgba(37,99,235,.10)"; c.beginPath(); c.moveTo(sx(25.48), sy(4)); c.lineTo(sx(100), sy(58.4)); c.lineTo(sx(100), sy(60)); c.lineTo(sx(74.7), sy(60)); c.lineTo(sx(16), sy(7.2)); c.lineTo(sx(16), sy(4)); c.closePath(); c.fill();
          c.fillStyle = "rgba(234,179,8,.18)"; c.beginPath(); c.moveTo(sx(16), sy(4)); c.lineTo(sx(25.48), sy(4)); c.lineTo(sx(29.6), sy(7)); c.lineTo(sx(16), sy(7)); c.closePath(); c.fill();
          c.strokeStyle = "#1d4ed8"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(sx(4), sy(4)); c.lineTo(sx(25.48), sy(4)); c.lineTo(sx(100), sy(58.4)); c.stroke();
          c.strokeStyle = "#16a34a"; c.setLineDash([9, 6]); c.beginPath(); c.moveTo(sx(16), sy(0)); c.lineTo(sx(16), sy(7.2)); c.lineTo(sx(74.7), sy(60)); c.stroke(); c.setLineDash([]);
          c.strokeStyle = "#64748b"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(sx(50), sy(0)); c.lineTo(sx(50), sy(60)); c.stroke();
          const z = (s, x, y, col) => txt(c, s, sx(x), sy(y), { f: F(28, 800), c: col || "#334155", a: "center" });
          z("CL", 37, 22); z("CH", 70, 46); z("ML", 40, 5); z("MH", 76, 16); z("CL-ML", 19, 10.5, "#a16207");
          txt(c, "A-шугам", sx(88), sy(44), { f: F(22, 800), c: "#1d4ed8", a: "center", halo: "#fff" });
          txt(c, "U-шугам", sx(46), sy(42), { f: F(22, 800), c: "#16a34a", a: "center", halo: "#fff" });
        },
        over: (sx, sy) => { if (r.PI != null && r.LL != null) { const x = sx(r.LL), y = sy(clamp(r.PI, 0, 60)); c.fillStyle = "#e11d48"; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.stroke();
          txt(c, `${r.cls[0]}  (${r.LL.toFixed(1)}; ${r.PI.toFixed(1)})`, clamp(x + 16, 0, sx(58)), y - 22, { f: F(28, 800), c: "#e11d48", halo: "#fff", hw: 6 }); } } });
    });
  }
  function finishResult() {
    const r = analyze(); plotSide(); drawBoard();
    if (r.n >= 3) X.step(3);
    if (r.LL != null) X.step(4);
    if (pls.length >= 2) X.step(5);
    if (r.PI != null) {
      X.step(6); const s = soil();
      const rng2 = pls.length >= 2 ? Math.abs(pls[0].w - pls[1].w) : null;
      X.result(r.PI > 0 ? `LL = <b>${r.LL.toFixed(1)} %</b> (нэг цэгийн арга: ${nf(r.LL1, 1)} %), PL = <b>${r.PLv.toFixed(1)} %</b>, PI = <b>${r.PI.toFixed(1)} %</b> → USCS: <b>${r.cls[0]}</b> — ${r.cls[1]}; ГОСТ 25100: ${gost(r.PI)}. ` +
        `Байгалийн чийг w = ${s.wn} %: I<sub>L</sub> = ${r.IL.toFixed(2)} (${consist(r.IL, r.PI)}), I<sub>c</sub> = ${r.Ic.toFixed(2)}; идэвхжил A = PI/(<2 мкм ${s.cl} %) = ${r.act.toFixed(2)} (${r.act < 0.75 ? "идэвхгүй" : r.act <= 1.25 ? "хэвийн" : "идэвхтэй — хавагнах эрсдэлтэй"}).` +
        (r.n < 3 ? " ⚠️ LL-д ≥ 3 цэг хэрэгтэй." : "") + (rng2 != null && rng2 > 1.4 ? ` ⚠️ PL-ийн хоёр туршилтын зөрүү ${rng2.toFixed(1)} % > 1.4 % — давтана.` : "") + (X.p.soil === "loess" && r.IL < 0 ? " Хуурай лёссжсон хөрс норвол суулт өгөх (просадка) эрсдэлтэй." : "")
        : `PI ≤ 0 — хөрс <b>пластик бус (NP)</b>.`);
    }
  }
  function startLL() {
    if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    const s = soil(), w = X.p.w + X.noise(0.25), Nt = 25 * 10 ** ((s.LL - w) / s.If);
    trial = { w, N: Math.max(1, Math.round(Nt * Math.exp(X.noise(0.05)))) };
    st = "prep"; tq = 0; N = 0; ph = 0; closed = 0; pst.visible = true; thread.visible = false; crumbs.forEach((m) => (m.visible = false)); X.step(1); drawGroove();
  }
  function startPL() {
    if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    st = "pl"; tq = 0; thread.visible = true; crumbs.forEach((m) => (m.visible = false));
  }
  function startSample(kind, w) { smp = { kind, w, ...weigh(w, kind === "PL") }; st = "samp"; tq = 0; tin.visible = true; kTin = (kTin + 1) % 6; }
  function record() {
    const s = smp; if (!s) return;
    if (s.kind === "LL") { trials.push({ N: trial.N, w: s.w }); X.row([`LL-${trials.length}`, String(trial.N), s.m1, s.m2, s.mt, +s.w.toFixed(2)]); if (trial.N < 15 || trial.N > 35) X.note(`N = ${trial.N} — 15–35 цохилтын мужаас гадуур; нарийвчлал буурна`, true); }
    else { pls.push({ w: s.w }); X.row([`PL-${pls.length}`, "—", s.m1, s.m2, s.mt, +s.w.toFixed(2)]); }
    smp = null; finishResult(); X.sync();
  }

  const CUPW = { x: DX, y: 0.75, z: DZ + 0.15 };
  function rest() { tool.position.copy(toolHome); tool.rotation.set(0, 0.35, 0); }
  const I = {
    title: "Аттербергийн хязгаар: урсах (LL), пластик (PL) хязгаар, хөрсний ангилал",
    goal: "Касаграндегийн багажаар урсалтын муруй байгуулж <b>LL</b>-ийг (N = 25), 3 мм утас өнхрүүлэх аргаар <b>PL</b>-ийг тодорхойлж, PI, I<sub>L</sub>-ийг тооцоолон хөрсийг USCS-ийн пластикийн диаграм ба ГОСТ 25100-аар ангилах (ASTM D4318, ГОСТ 5180).",
    kit: ["Касаграндегийн багаж (гуулин аяга, кам, хатуу резинэн суурь)", "Хавтгай ховил гаргагч (10 мм шалгах блоктой)", "Шигшүүр №40 (425 мкм)", "Шаазан аяга, уян хусуур, нэрмэл ус", "Бүдэг шилэн хавтан, 3 мм жишиг саваа", "Чийгийн сав (6 ш), электрон жин 0.01 г", "Хатаах шүүгээ 110 ± 5 °C"],
    theory: "<p><b>Урсах хязгаар LL</b> — 13 мм урт ховил 25 цохилтоор битүүрэх чийг. Урсалтын муруй хагас лог масштабд шулуун: <b>w = −I<sub>f</sub>·lg N + C</b>, I<sub>f</sub> — урсалтын индекс. Нэг цэгийн арга (ASTM D4318 B): LL = w<sub>N</sub>·(N/25)<sup>0.121</sup> (20–30 цохилт).</p>" +
      "<p><b>Пластик хязгаар PL</b> — 3.2 мм (⅛″) утас бутарч эхлэх чийг. <b>PI = LL − PL</b>; урсамтгайн индекс <b>I<sub>L</sub> = (w − PL)/PI</b>, тогтворжилтын индекс I<sub>c</sub> = (LL − w)/PI; идэвхжил A = PI / (&lt;2 мкм, %) (Скемптон); бат бэхийн индекс I<sub>t</sub> = PI/I<sub>f</sub>.</p>" +
      "<p><b>Пластикийн диаграм:</b> A-шугам PI = 0.73(LL − 20) (LL &lt; 25.5 үед PI = 4), U-шугам PI = 0.9(LL − 8) — бодит хөрсний дээд хязгаар. A-аас дээш — шавар (C), доош — шавранцар (M); LL &lt; 50 — бага (L), ≥ 50 — өндөр пластиктай (H); 4 ≤ PI ≤ 7 ба A-аас дээш — CL-ML.</p>" +
      "<p><b>ГОСТ 25100</b> (Монголын БНбД-д мөрддөг): I<sub>p</sub> 1–7 элсэнцэр, 7–17 шавранцар, &gt;17 шавар; I<sub>L</sub>-ээр: &lt;0 хатуу, 0–0.25 хагас хатуу, 0.25–0.5 хатуу пластик, 0.5–0.75 зөөлөн пластик, 0.75–1 урсамтгай пластик, &gt;1 урсамтгай. Чийг: w = (m₁ − m₂)/(m₂ − mₜ)·100 %.</p>",
    safety: "Хатаах шүүгээ 110 °C — халуун савыг хавчуур, бээлийгээр барина. Бариулыг жигд 2 эрг/с хурдаар эргүүлж, хуруугаа аяга ба суурийн хооронд оруулахгүй. Шил хагарвал хэлтэрхийг сойзоор цэвэрлэнэ.",
    steps: ["Хөрсийг №40 (425 мкм) шигшүүрээр шигшиж, нэрмэл устай зуурч ≥ 16 ц тогтооно (бэлэн)", "Аяганы өргөлтийг 10 мм-т тохируулж, зуурмагийг ≤ 10 мм зузаан тэгшилж ховил гаргана", "Бариулыг 2 эрг/с эргүүлж, ховилын ёроол 13 мм урттай битүүртэл цохилтыг тоолно", "Чийгийн дээжийг 110 °C-т хатааж w-г олно; ус нэмж 15–35 цохилтын мужид ≥ 3 цэг авна", "Урсалтын муруйгаас N = 25-д харгалзах LL-ийг олно", "3 мм утсыг бутартал өнхрүүлж PL-ийг 2 удаа тодорхойлно", "PI, I<sub>L</sub>-ийг тооцоолж пластикийн диаграм дээр ангилна"],
    params: [
      { k: "soil", n: "Хөрсний дээж", opts: Object.entries(SO).map(([k, v]) => [k, v.n]), v: "lean" },
      { k: "w", n: "Зуурмагийн чийг w", u: "%", min: 10, max: 90, step: 0.5, v: 36.5 },
      { k: "rate", n: "Цохилтын хурд", opts: [["8", "Хурдасгасан (×4)"], ["2", "2 цохилт/с (стандарт)"]], v: "8" },
    ],
    actions: [{ k: "ll", n: "LL: ховил гаргаж цохих", pri: true, icon: "play" }, { k: "wet", n: "Ус нэмэх (+2 %)", icon: "drop" }, { k: "dry", n: "Хатаах (−2 %)", icon: "fire" }, { k: "pl", n: "PL: утас өнхрүүлэх", icon: "play" }],
    chart: { x: "lg N  (N — цохилтын тоо)", y: "Чийг w, %", type: "scatter", fit: true, series: [{ n: "LL-ийн цэгүүд", c: "#2563eb" }], lines: [{ x: +lg(25).toFixed(4), n: "N = 25", c: "#e11d48" }] },
    cols: ["Сорьц", "N", "m₁, г", "m₂, г", "mₜ, г", "w, %"],
    view: { pos: [1.1, 5.5, 11.9], target: [0.35, 1.75, -0.4] },
    reset() {
      st = "idle"; tq = 0; N = 0; ph = 0; closed = 0; trial = smp = null; trials = []; pls = []; res = null; mass = 0;
      pst.visible = false; thread.visible = false; crumbs.forEach((m) => (m.visible = false)); tin.visible = false; rest();
      pasteM.color.copy(X.col(soil().c)); X.plotClear(); X.result(null); X.step(0); drawGroove(); drawBoard(); bal.scr.set("0.00 г");
    },
    onParam(k, v) {
      if (k === "soil") { const s = soil(); I.reset(); X.clearRows(); X.setParam("w", Math.round((s.LL - 0.15 * s.If) * 2) / 2); }
      if (k === "w" && st === "idle") drawGroove();
    },
    onAction(k) {
      if (k === "ll") startLL();
      else if (k === "pl") startPL();
      else if (k === "wet" || k === "dry") { if (st !== "idle") { X.note("Туршилт явагдаж байна", true); return; } X.setParam("w", clamp(+X.p.w + (k === "wet" ? 2 : -2), 10, 90)); X.note(k === "wet" ? "Нэрмэл ус нэмж сайтар зуурлаа" : "Зуурмагийг агаарт хатааж зууруулав"); }
    },
    tick(dt) {
      const rate = +X.p.rate || 2;
      if (st === "prep") {
        tq += dt; const u = clamp(tq / 1.2, 0, 1), cupW = CUPW;
        if (u < 0.3) { const a = ease(u / 0.3); tool.position.set(lerp(toolHome.x, cupW.x, a), lerp(0, 0.95, a), lerp(toolHome.z, cupW.z - 0.35, a)); tool.rotation.set(-0.9 * a, 0.35 * (1 - a), 0); }
        else if (u < 0.85) { const a = (u - 0.3) / 0.55; tool.position.set(cupW.x, 0.95 - 0.12 * Math.sin(a * Math.PI), cupW.z - 0.35 + 0.7 * a); }
        else { const a = ease((u - 0.85) / 0.15); tool.position.set(lerp(cupW.x, toolHome.x, a), lerp(0.95, 0, a), lerp(cupW.z + 0.35, toolHome.z, a)); tool.rotation.set(-0.9 * (1 - a), 0.35 * a, 0); }
        if (Math.floor(tq * 10) !== Math.floor((tq - dt) * 10)) drawGroove();
        if (u >= 1) { rest(); st = "blow"; ph = 0; drawGroove(); }
      } else if (st === "blow") {
        ph += dt * rate; crankA += dt * rate * TAU;
        if (ph >= 1) {
          ph -= 1; N++; X.step(2);
          closed = Math.min(13, 13 * (N / trial.N) ** 1.6); drawGroove();
          if (N >= trial.N || N >= 100) {
            ph = 0;
            if (trial.N > 100) { st = "idle"; X.note("100 цохилтоор ховил битүүрсэнгүй — хэт хуурай, ус нэмнэ", true); }
            else if (trial.N < 5) { st = "idle"; X.note(`Хэт шингэн: ховил ${trial.N} цохилтоор битүүрлээ — хатаана`, true); }
            else startSample("LL", trial.w);
          }
        }
      } else if (st === "pl") {
        tq += dt; const u = clamp(tq / 2.6, 0, 1), r = lerp(0.09, 0.016, ease(u)), len = lerp(0.28, 1.05, ease(u));
        thread.scale.set(len, r, r); thread.position.set(PX, 0.05 + r, PZ + 0.1 + 0.1 * Math.sin(tq * 9)); thread.rotation.x = -tq * 9 * 0.1 / Math.max(r, 0.02);
        if (tq >= 2.6 && thread.visible) { thread.visible = false; crumbs.forEach((m, i) => { const l = 0.08 + ((i * 37) % 9) / 60; m.scale.set(l, 0.016, 0.016); m.position.set(PX - 0.5 + i * 0.15 + ((i * 13) % 5) / 60, 0.066, PZ + 0.1 + (((i * 7) % 5) - 2) / 40); m.rotation.set(0, ((i * 31) % 7 - 3) / 10, 0); m.visible = true; }); X.note("Утас ≈ 3 мм зузаантайдаа бутарлаа — PL"); }
        if (tq >= 3.1) startSample("PL", soil().PL + X.noise(0.35));
      } else if (st === "samp") {
        tq += dt; const src = TP[kTin], panP = [BX, 0.5, BZ - 0.15], ovP = [OX - 0.2, 0.9, OZ + 0.6];
        const mv = (a, b, u, hgt) => tin.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * hgt, lerp(a[2], b[2], u));
        if (tq < 0.7) { mv(src, panP, ease(tq / 0.7), 0.8); mass = 0; }
        else if (tq < 1.3) { tin.position.set(...panP); mass = smp.m1; }
        else if (tq < 1.9) { mv(panP, ovP, ease((tq - 1.3) / 0.6), 0.7); mass = 0; }
        else if (tq < 2.4) { tin.visible = false; }
        else if (tq < 3.0) { tin.visible = true; mv(ovP, panP, ease((tq - 2.4) / 0.6), 0.7); }
        else { tin.position.set(...panP); mass = smp.m2; if (tq > 3.5) { st = "idle"; record(); } }
        setL(bal.scr, mass ? mass.toFixed(2) + " г" : "0.00 г");
        if (tq >= 2.4 && tq - dt < 2.4) X.note("Сав 110 °C-т ~16–24 ц хатаагдлаа (хурдасгав)");
      }
      // кам ба аяга
      crank.rotation.x = -crankA; camG.rotation.x = -crankA;
      piv.rotation.x = st === "blow" ? -lift() / 0.77 : 0;
      setL(lblN, st === "blow" || N ? `N = ${N}${st === "blow" ? "" : trial && N >= trial.N ? " ✓" : ""}` : `w = ${(+X.p.w).toFixed(1)} %`);
    },
    read() {
      const r = res || {};
      return [["Зуурмагийн чийг", (+X.p.w).toFixed(1), "%"], ["Цохилт N", String(N)], ["Битүүрсэн урт", closed.toFixed(1), "мм"], ["LL", nf(r.LL, 1), r.LL != null ? "%" : ""], ["PL", nf(r.PLv, 1), r.PLv != null ? "%" : ""], ["PI", nf(r.PI, 1), r.PI != null ? "%" : ""], ["I_L", nf(r.IL, 2)], ["USCS", r.cls ? r.cls[0] : "—"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ trials, pls }),
    load(s) { if (!s) return; trials = (s.trials || []).map((t) => ({ N: +t.N || 0, w: +t.w || 0 })); pls = (s.pls || []).map((p) => ({ w: +p.w || 0 })); analyze(); plotSide(); drawBoard(); },
  };
  bd.scr.set(""); drawGroove();
  shadow(dev);
  return I;
};

/* ======================= oedo — Консолидаци (одометр) ======================= */
// Терцагийн нэг хэмжээст консолидацийн зэрэг U(Tv) (Tv < 0.2 — √ ойролцоолол, бусад үед цуваа)
function Uconsol(Tv) {
  if (!(Tv > 0)) return 0;
  if (Tv < 0.2) return Math.sqrt(4 * Tv / Math.PI);
  let s = 0; for (let m = 0; m < 12; m++) { const M = Math.PI * (2 * m + 1) / 2; s += 2 / (M * M) * Math.exp(-M * M * Tv); }
  return clamp(1 - s, 0, 1);
}
// монотон кубик Эрмитийн интерполяц (PCHIP)
function pchip(xs, ys) {
  const n = xs.length, h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i] || 1e-9; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) m[i] = 0; else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); } }
  return (x) => { let i = 0; while (i < n - 2 && x > xs[i + 1]) i++; const t = clamp((x - xs[i]) / h[i], 0, 1), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1]; };
}
const setS = (scr, lines) => { const key = lines.join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
GE.oedo = (X) => {
  const SO = {
    soft: { n: "Зөөлөн шавар (нуурын хурдас, NC)", e0: 1.12, Cc: 0.44, Cr: 0.055, sp: 62, cv: 1.1, ca: 0.013, Gs: 2.72, sv0: 55, c: "#7f8b8f" },
    stiff: { n: "Хатуу пластик шавранцар (хэт нягтарсан)", e0: 0.66, Cc: 0.19, Cr: 0.028, sp: 290, cv: 5.0, ca: 0.004, Gs: 2.70, sv0: 95, c: "#9b7b58" },
    fat: { n: "Тарган шавар (CH)", e0: 1.28, Cc: 0.63, Cr: 0.11, sp: 125, cv: 0.55, ca: 0.018, Gs: 2.74, sv0: 70, c: "#6f5d52" },
    org: { n: "Органик шавранцар (намгийн)", e0: 2.05, Cc: 0.85, Cr: 0.12, sp: 42, cv: 0.85, ca: 0.040, Gs: 2.55, sv0: 30, c: "#4d443a" },
  };
  const soil = () => SO[X.p.soil] || SO.soft;
  const SCH = [12.5, 25, 50, 100, 200, 400, 800, 1600, 400, 100, 25], TR = [0.1, 0.25, 0.5, 1, 2, 4, 8, 15, 30, 60, 120, 240, 480, 1440];
  const H0 = 20.0, DIA = 63.5, AREA = Math.PI * (DIA / 2000) ** 2, LEV = 10, DUR = 6.5;
  const fK = (x, k = 3.2) => Math.log10(1 + 10 ** (k * x)) / k;
  const eLoad = (s, sig) => { const x = lg(sig / s.sp), xs = lg(3 / s.sp); return s.e0 + s.Cr * xs + (s.Cc - s.Cr) * fK(xs) - s.Cr * x - (s.Cc - s.Cr) * fK(x); };
  const CX = -4.4, CZ = 0.3, ARM = 0.55, FXa = CX - ARM, HX = FXa + ARM * LEV, BY = 4.1;

  /* ---- 3D: хөшүүргэн рам ба одометрийн нүд ---- */
  const frameC = "#4b6584", steel = "#c3c9d1";
  X.add(X.rbox(2.7, 0.3, 1.6, 0.06, frameC, { m: 0.4, r: 0.45 }), CX, 0, CZ);
  [-0.95, 0.95].forEach((dx) => X.add(X.cyl(0.09, 0.09, 3.3, steel, { m: 0.85, r: 0.25 }), CX + dx, 0.3, CZ));
  X.add(X.box(2.1, 0.2, 0.34, frameC, { m: 0.4, r: 0.45 }), CX, 3.4, CZ);
  X.add(X.cyl(0.11, 0.11, 0.3, "#9aa3ad", { m: 0.7 }), CX, 3.35, CZ);
  X.add(X.box(0.5, 0.12, 0.3, frameC, { m: 0.4 }), CX - 0.72, 3.6, CZ);
  const knife = X.add(new T.Mesh(new T.BoxGeometry(0.12, 0.12, 0.3), X.mat("#9aa3ad", { m: 0.8, r: 0.3 })), FXa, BY - 0.22 - 0.085, CZ); knife.rotation.z = Math.PI / 4;
  X.tag(knife, "Тулгуур (хутган ир) — хөшүүргийн харьцаа 1:10");
  // хөшүүрэг (тулгуур дээр эргэнэ)
  const lev = new T.Group(); X.add(lev, FXa, BY, CZ);
  const BL = HX - FXa + 1.25, bm = X.box(BL, 0.22, 0.14, "#2f3e51", { m: 0.5, r: 0.4 }); bm.position.set(BL / 2 - 1.05, -0.22, 0); lev.add(bm);
  const cw = X.cyl(0.24, 0.24, 0.42, "#374151", { m: 0.5 }); cw.rotation.x = Math.PI / 2; cw.position.set(-0.82, -0.11, -0.21); lev.add(cw);
  for (let i = 1; i <= 10; i++) { const t = X.box(0.014, 0.05, 0.146, "#e5e7eb"); t.position.set(i * ARM, -0.03, 0); lev.add(t); }
  X.tag(bm, "Хөшүүрэг — дүүжлүүрийн ачаа × 10 = дээжинд үйлчлэх хүч");
  // ачааны дүүжлүүр
  const hang = new T.Group(); X.add(hang, HX, BY - 0.11, CZ);
  hang.add(seg(rod(X, 0.03, steel, { m: 0.85, r: 0.25 }), 0, -2.95, 0, 0, 0, 0));
  const hook = new T.Mesh(new T.TorusGeometry(0.08, 0.022, 6, 16), X.mat(steel, { m: 0.85 })); hang.add(hook);
  const carrier = X.cyl(0.5, 0.5, 0.05, "#1f2937", { m: 0.5 }); carrier.position.y = -3.0; hang.add(carrier);
  const discs = [], dm = X.mat("#2b2f36", { m: 0.55, r: 0.45 }), dm2 = X.mat("#4b5563", { m: 0.55, r: 0.45 });
  for (let i = 0; i < 11; i++) { const d = X.cyl(0.48, 0.48, 0.095, dm); d.visible = false; hang.add(d); const sl = X.box(0.08, 0.1, 0.5, "#111827"); sl.position.set(0, -0.003, 0.24); d.add(sl); discs.push({ m: d, h: 0.1 }); }
  for (let i = 0; i < 5; i++) { const d = X.cyl(0.34, 0.34, 0.04, dm2); d.visible = false; hang.add(d); discs.push({ m: d, h: 0.045 }); }
  const small = X.cyl(0.22, 0.22, 0.03, "#9ca3af", { m: 0.7 }); small.visible = false; hang.add(small);
  X.tag(carrier, "Ачааны дүүжлүүр ба ангархай жингүүд (5 кг, 1 кг)");
  // хөшүүргийн түшлэг (ачаа солих үед)
  X.add(X.cyl(0.07, 0.07, 3.2, steel, { m: 0.8 }), HX - 0.9, 0, CZ - 0.05);
  X.add(X.cyl(0.25, 0.28, 0.08, "#475569"), HX - 0.9, 0, CZ - 0.05);
  X.add(X.box(0.4, 0.06, 0.3, "#475569"), HX - 0.9, 3.2, CZ - 0.05);
  const wheel = X.add(new T.Mesh(new T.TorusGeometry(0.16, 0.025, 6, 20), X.mat("#dc2626")), HX - 0.9, 2.6, CZ - 0.05); wheel.rotation.x = Math.PI / 2;
  X.tag(wheel, "Хөшүүргийн түшлэг — жин нэмэхэд хөшүүргийг барина (туршилтын үед буулгасан)");
  // одометрийн нүд
  X.add(X.cyl(0.64, 0.64, 0.18, "#d1d5db", { m: 0.8, r: 0.3 }), CX, 0.3, CZ);
  const bath = X.add(X.cyl(0.62, 0.62, 0.62, X.glass(), { open: true, seg: 36 }), CX, 0.48, CZ); bath.renderOrder = 2;
  const water = X.add(X.cyl(0.6, 0.6, 0.5, own(X, "#7cc3ef", { op: 0.3, r: 0.1 }), { seg: 36 }), CX, 0.48, CZ); water.renderOrder = 1;
  X.add(X.cyl(0.31, 0.31, 0.06, "#8d939b", { r: 0.95 }), CX, 0.48, CZ);
  const ring = X.add(X.lathe([[0.3175, 0], [0.36, 0], [0.36, 0.2], [0.3175, 0.2], [0.3175, 0]], "#d8dde3", { m: 0.85, r: 0.25, seg: 36 }), CX, 0.54, CZ);
  const spM = own(X, soil().c, { r: 0.85 });
  const spec = X.add(X.cyl(0.316, 0.316, 0.2, spM, { seg: 36 }), CX, 0.54, CZ);
  const top = new T.Group(); X.add(top, CX, 0.74, CZ);
  top.add(X.cyl(0.31, 0.31, 0.06, "#8d939b", { r: 0.95 }));
  const capM = X.cyl(0.33, 0.33, 0.12, "#bcc3cb", { m: 0.8, r: 0.3 }); capM.position.y = 0.06; top.add(capM);
  const ball = X.sphere(0.06, "#e5e7eb", { m: 0.9, r: 0.2 }); ball.position.y = 0.2; top.add(ball);
  const lrod = rod(X, 0.045, steel, { m: 0.85, r: 0.25 }); top.add(lrod);
  const collar = X.box(0.6, 0.04, 0.14, "#9aa3ad", { m: 0.7 }); collar.position.set(0.28, 0.46, 0); top.add(collar);
  X.tag(ring, "Хатуу цагираг Ø63.5 × 20 мм (хажуугийн хэв гажилтгүй)"); X.tag(spec, "Бүтэц алдагдаагүй шаварлаг дээж"); X.tag(capM, "Ачааллын таг (бөмбөлөг суулттай), нүх сүвэрхэг чулуу (2 талын шүүрэлт)");
  X.tag(bath, "Устай ванн — дээжийг ханасан байлгана");
  // индикатор (0.002 мм)
  const dg = dial(X, { r: 0.28, rev: 0.2, div: "0.002 мм" }), DY = 1.24 - dg.tipY;
  X.add(dg.g, CX + 0.45, DY, CZ + 0.1);
  X.add(X.box(0.5, 0.08, 0.08, steel, { m: 0.8 }), CX + 0.72, DY + 0.05, CZ + 0.02);
  X.tag(dg.g, "Индикатор (0.002 мм хуваарь) — дээжийн суулт");
  // дэлгэц, Шелби хоолой, самбар
  const tmr = X.device({ w: 2.3, h: 1.05, d: 1.3, color: "#e9edf3", screen: { w: 2.0, h: 0.66, y: 0.6, bg: "#06140d", px: 420 } }); X.add(tmr.g, 2.6, 0, 1.6, -0.3);
  X.tag(tmr.g, "Цаг хэмжигч ба өгөгдөл бүртгэгч");
  const shel = new T.Group(); X.add(shel, -2.3, 0, 2.45);
  const tube = X.cyl(0.38, 0.38, 2.6, "#9aa3ad", { m: 0.75, r: 0.3 }); tube.rotation.z = Math.PI / 2; tube.position.set(1.3, 0.38, 0); shel.add(tube);
  [-1.32, 1.38].forEach((x) => { const wx = X.cyl(0.36, 0.36, 0.06, "#b91c1c", { r: 0.5 }); wx.rotation.z = Math.PI / 2; wx.position.set(x, 0.38, 0); shel.add(wx); });
  X.tag(shel, "Шелби хоолой Ø76 мм — бүтэц алдагдаагүй дээж (лаваар битүүмжилсэн)");
  const bd = board(X, 5.6, 3.3, { px: 1200, y: 1.0 }); X.add(bd.g, 3.25, 0, -2.7, -0.1);
  X.tag(bd.g, "e – lg σ′ муруй ба Касаграндегийн байгуулалт");
  const lblD = X.label("", [CX + 0.45, DY + 0.5, CZ + 0.1], { cls: "big" });
  X.label("Хөшүүргэн рам (1:10)", [CX - 0.6, 4.55, CZ]); X.label("Одометрийн нүд", [CX - 1.0, 1.2, CZ + 0.7]);
  const lblW = X.label("", [HX, 0.35, CZ + 0.7]);

  /* ---- тооцоо ---- */
  let k = -1, phase = "idle", tau = 0, tsim = 0, auto = false, cur = null, incs = [], dNow = 0, dLev = 0, kg = 0, kgPrev = 0, wShown = -1, cas = null, field = null, sigMax = 0;
  const e0 = () => soil().e0;
  function dialAt(c, t) {
    if (t <= 0) return c.d0;
    const Tv = c.cv / 525600 * t / (c.Hdr * c.Hdr);
    return c.d0 + c.dP * (c.r0 + (1 - c.r0) * Uconsol(Tv)) + c.dS * lg(1 + t / c.tp);
  }
  function makeInc(i) {
    const s = soil(), sig = SCH[i], prev = i > 0 ? SCH[i - 1] : 3, d0 = i > 0 ? incs[i - 1].d24 : 0;
    const ePrev = i > 0 ? incs[i - 1].eM : eLoad(s, 3), unl = sig < prev;
    const eNew = unl ? eLoad(s, sigMax) + s.Cr * lg(sigMax / sig) : eLoad(s, sig);
    const H = H0 - d0, cvI = s.cv * (sig < s.sp ? 3.2 : 1) * (sig / 200) ** -0.12 * (unl ? 2.5 : 1) * Math.exp(X.noise(0.05));
    const Hdr = H / 2 / 1000, ca = unl ? 0 : s.ca * (sig < s.sp ? 0.25 : 1);
    return { i, sig, unl, eM: eNew, d0, dP: H0 * (ePrev - eNew) / (1 + s.e0), dS: H0 * ca / (1 + s.e0), r0: unl ? 0.05 : 0.03, cv: cvI, Hdr, tp: 1.36 * Hdr * Hdr / (cvI / 525600), R: [[0, d0]], nr: 0 };
  }
  const readNoise = (d) => Math.round((d + X.noise(0.0012)) / 0.002) * 0.002;
  // Тейлорын √t арга
  function taylor(c) {
    const R = c.R, sg = c.unl ? -1 : 1, P = R.filter((r) => r[0] > 0).map(([t, d]) => [Math.sqrt(t), sg * d]), dA = sg * R[0][1];
    if (P.length < 4) return null; const dE = P[P.length - 1][1]; if (!(dE - dA > 1e-4)) return null;
    let Ls = P.filter((p) => (p[1] - dA) / (dE - dA) < 0.5); if (Ls.length < 2) Ls = P.slice(0, 2); if (Ls.length > 6) Ls = Ls.slice(0, 6);
    const f = X.linfit(Ls); if (!f || !(f.a > 0)) return null;
    let x90 = null; for (let j = 1; j < P.length; j++) { const g0 = P[j - 1][1] - (f.b + f.a / 1.15 * P[j - 1][0]), g1 = P[j][1] - (f.b + f.a / 1.15 * P[j][0]); if (g0 > 0 && g1 <= 0) { x90 = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * g0 / (g0 - g1); break; } }
    if (x90 == null) return { a: f.a, b: f.b, sg, t90: null };
    const t90 = x90 * x90;
    return { a: f.a, b: f.b, sg, t90, x90, cv: 0.848 * c.Hdr * c.Hdr / t90 * 525600 };
  }
  // Касаграндегийн lg t арга
  function casag(c) {
    if (c.unl) return null;
    const R = c.R.filter((r) => r[0] > 0); if (R.length < 8) return null;
    const at = (t) => { const r = R.find((q) => Math.abs(q[0] - t) < 1e-9); return r ? r[1] : null; };
    let d1 = at(0.25), d2 = at(1), fast = false; if (d1 == null || d2 == null) return null;
    if ((d2 - c.d0) / Math.max(1e-6, R[R.length - 1][1] - c.d0) > 0.55) { d1 = at(0.1); d2 = at(0.25); fast = true; }
    const d0 = fast ? (d1 * Math.sqrt(2.5) - d2) / (Math.sqrt(2.5) - 1) : 2 * d1 - d2;
    const P = R.map(([t, d]) => [lg(t), d]), sec = X.linfit(P.slice(-3)); if (!sec) return null;
    let jm = 1, sm = -1; for (let j = 1; j < P.length; j++) { const s = (P[j][1] - P[j - 1][1]) / (P[j][0] - P[j - 1][0]); if (s > sm) { sm = s; jm = j; } }
    const xm = (P[jm][0] + P[jm - 1][0]) / 2, ym = (P[jm][1] + P[jm - 1][1]) / 2;
    if (!(sm - sec.a > 1e-6)) return null;
    const x100 = (sec.b - ym + sm * xm) / (sm - sec.a), d100 = sec.a * x100 + sec.b, d50 = (d0 + d100) / 2;
    let x50 = null; for (let j = 1; j < P.length; j++) if (P[j - 1][1] < d50 && P[j][1] >= d50) { x50 = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * (d50 - P[j - 1][1]) / (P[j][1] - P[j - 1][1]); break; }
    if (x50 == null) return null;
    const t50 = 10 ** x50;
    return { d0, d100, d50, t50, x50, cv: 0.197 * c.Hdr * c.Hdr / t50 * 525600, sm, xm, ym, sec, cae: sec.a / H0 * (1 + e0()) };
  }
  const eOf = (d) => e0() - (1 + e0()) * d / H0;
  // e–lg σ′ графикийн координат (самбар ба байгуулалтад нэг ижил харьцаа)
  const PLX = { w: 640, h: 420 };
  function eRange() { const es = incs.map((q) => q.e); const a = es.length ? Math.min(...es, e0()) : e0() - 0.6, b = e0(); const pd = Math.max(0.02, (b - a) * 0.08); return [a - pd, b + pd]; }
  function casagrande() {
    const Ld = incs.filter((q) => !q.unl); if (Ld.length < 6) return null;
    const xs = Ld.map((q) => lg(q.sig)), es = Ld.map((q) => q.e), [ea, eb] = eRange(), xa = 1, xb = lg(3000);
    const px = (x) => (x - xa) / (xb - xa) * PLX.w, py = (e) => (eb - e) / (eb - ea) * PLX.h;
    const f = pchip(xs, es), N = 240, P = [];
    for (let i = 0; i <= N; i++) { const x = xs[0] + (xs[xs.length - 1] - xs[0]) * i / N; P.push([px(x), py(f(x)), x]); }
    const Y = P.map((p, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 6); j <= Math.min(N, i + 6); j++) { s += P[j][1]; n++; } return s / n; });
    let im = -1, km = -1; const hx = P[1][0] - P[0][0];
    for (let i = 12; i <= N - 12; i++) { const y1 = (Y[i + 1] - Y[i - 1]) / (2 * hx), y2 = (Y[i + 1] - 2 * Y[i] + Y[i - 1]) / (hx * hx), kk = Math.abs(y2) / (1 + y1 * y1) ** 1.5; if (P[i][2] < xs[xs.length - 3] && kk > km) { km = kk; im = i; } }
    if (im < 0) return null;
    const vcl = X.linfit(Ld.slice(-3).map((q) => [lg(q.sig), q.e])); if (!vcl || !(vcl.a < 0)) return null;
    const Mx = P[im][0], My = Y[im], slope = (Y[im + 1] - Y[im - 1]) / (2 * hx), ang = Math.atan(slope) / 2, bx = Math.cos(ang), by = Math.sin(ang);
    const vy = (pxv) => py(vcl.a * (xa + pxv / PLX.w * (xb - xa)) + vcl.b), g = (s) => (My + by * s) - vy(Mx + bx * s);
    let lo = -PLX.w, hi = PLX.w * 2; if (g(lo) * g(hi) > 0) return null;
    for (let it = 0; it < 60; it++) { const m = (lo + hi) / 2; if (g(lo) * g(m) <= 0) hi = m; else lo = m; }
    const xp = xa + (Mx + bx * (lo + hi) / 2) / PLX.w * (xb - xa);
    const U = incs.filter((q) => q.unl), Cr = U.length && incs[7] ? (U[U.length - 1].e - incs[7].e) / (lg(1600) - lg(U[U.length - 1].sig)) : null;
    return { sp: 10 ** xp, Cc: -vcl.a, vcl, Cr, M: { x: xa + Mx / PLX.w * (xb - xa), e: eb - My / PLX.h * (eb - ea) }, slopeE: slope * (eb - ea) / PLX.h * PLX.w / (xb - xa), xp };
  }
  function cvAt(sig) { const P = incs.filter((q) => !q.unl && q.cvT); if (!P.length) return soil().cv; let best = P[0]; for (const q of P) if (Math.abs(lg(q.sig / sig)) < Math.abs(lg(best.sig / sig))) best = q; return best.cvT; }
  function fieldCalc() {
    const s = soil(), C = cas || { sp: s.sp, Cc: s.Cc, Cr: s.Cr }, Cr = C.Cr ?? s.Cr, Hc = +X.p.Hc, q = +X.p.q, B = +X.p.B, Df = 1.5, zt = 3.0, gw = 2.0;
    const gsat = (s.Gs + s.e0) * GAMW / (1 + s.e0), zm = zt + Hc / 2;
    const sv0 = 18 * gw + (19.5 - GAMW) * (zt - gw) + (gsat - GAMW) * Hc / 2, ds = q * B * B / ((B + zm - Df) ** 2);
    const sp = Math.max(C.sp, sv0), s1 = sv0 + ds;
    const S = Hc / (1 + s.e0) * (s1 <= sp ? Cr * lg(s1 / sv0) : Cr * lg(sp / sv0) + C.Cc * lg(s1 / sp));
    const cvF = cvAt(sv0 + ds / 2), Hdr = X.p.drn === "2" ? Hc / 2 : Hc;
    return { sv0, ds, S: S * 1000, cvF, t90: 0.848 * Hdr * Hdr / cvF, t50: 0.197 * Hdr * Hdr / cvF, Hdr, sp, zm, gsat };
  }
  function weights(m) {
    if (Math.abs(m - wShown) < 1e-6) return; wShown = m;
    const n5 = Math.floor(m / 5 + 1e-6), rest = m - n5 * 5, n1 = Math.floor(rest + 1e-6); let y = -2.95;
    discs.forEach((d) => { d.m.visible = false; });
    for (let i = 0; i < Math.min(11, n5); i++) { const d = discs[i]; d.m.visible = true; d.m.position.y = y; y += d.h; }
    for (let i = 0; i < Math.min(5, n1); i++) { const d = discs[11 + i]; d.m.visible = true; d.m.position.y = y; y += d.h; }
    small.visible = rest - n1 > 0.05; small.position.y = y;
  }
  const massOf = (sig) => sig * 1000 * AREA / (LEV * GW);
  const r4 = (v) => +(+v).toFixed(4);
  function plotChart() {
    const v = X.p.view, c = cur || incs[incs.length - 1];
    if (v === "elog") {
      X.plotSet(0, incs.filter((q) => !q.unl).map((q) => [r4(lg(q.sig)), r4(q.e)]));
      X.plotSet(1, incs.filter((q, i) => q.unl || (i === 7 && incs.length > 8)).map((q) => [r4(lg(q.sig)), r4(q.e)]));
      X.plotSet(2, cas ? [lg(cas.sp) - 0.4, lg(1600)].map((x) => [r4(x), r4(cas.vcl.a * x + cas.vcl.b)]) : []);
      X.chartCfg({ lines: cas ? [{ x: r4(lg(cas.sp)), n: `σ′p ≈ ${cas.sp.toFixed(0)} кПа`, c: "#e11d48" }] : [] });
      return;
    }
    if (v === "field") {
      const F2 = fieldCalc(), T2 = clamp(F2.t90 * 1.8, 0.2, 80), pts = [];
      for (let i = 0; i <= 60; i++) { const t = T2 * i / 60; pts.push([r4(t), +(F2.S * Uconsol(F2.cvF * t / (F2.Hdr * F2.Hdr))).toFixed(1)]); }
      X.plotSet(0, pts); X.plotSet(1, []); X.plotSet(2, []); X.chartCfg({ lines: [{ x: r4(F2.t90), n: "t₉₀", c: "#e11d48" }, { y: +(0.9 * F2.S).toFixed(1), c: "#94a3b8" }] }); return;
    }
    if (!c) { X.plotSet(0, []); X.plotSet(1, []); X.plotSet(2, []); X.chartCfg({ lines: [] }); return; }
    if (v === "logt") {
      X.plotSet(0, c.R.filter((r) => r[0] > 0).map(([t, d]) => [r4(lg(t)), r4(d)]));
      const ca = c.cas;
      X.plotSet(1, ca ? [ca.xm - 0.8, ca.xm + 0.8].map((x) => [r4(x), r4(ca.ym + (x - ca.xm) * ca.sm)]) : []);
      X.plotSet(2, ca ? [lg(30), lg(1440)].map((x) => [r4(x), r4(ca.sec.a * x + ca.sec.b)]) : []);
      X.chartCfg({ lines: ca ? [{ y: r4(ca.d0), n: "d₀", c: "#64748b" }, { y: r4(ca.d100), n: "d₁₀₀", c: "#64748b" }, { x: r4(ca.x50), n: `t₅₀ = ${ca.t50.toFixed(1)} мин`, c: "#e11d48" }] : [] });
      return;
    }
    X.plotSet(0, c.R.map(([t, d]) => [r4(Math.sqrt(t)), r4(d)]));
    const ta = c.tay, xm = Math.sqrt(1440) * 0.5;
    X.plotSet(1, ta ? [0, xm / 2].map((x) => [r4(x), r4(ta.sg * (ta.b + ta.a * x))]) : []);
    X.plotSet(2, ta ? [0, xm].map((x) => [r4(x), r4(ta.sg * (ta.b + ta.a / 1.15 * x))]) : []);
    X.chartCfg({ lines: ta && ta.x90 ? [{ x: r4(ta.x90), n: `t₉₀ = ${ta.t90.toFixed(1)} мин`, c: "#e11d48" }] : [] });
  }
  const CH = {
    sqrt: { x: "√t, √мин", y: "Индикатор d, мм", series: [{ n: "Заалт", c: "#2563eb" }, { n: "Шулуун хэсэг", c: "#0f172a" }, { n: "1.15 × абсцисс", c: "#e11d48" }] },
    logt: { x: "lg t  (t, мин)", y: "Индикатор d, мм", series: [{ n: "Заалт", c: "#2563eb" }, { n: "Шүргэгч", c: "#0f172a" }, { n: "Хоёрдогч", c: "#16a34a" }] },
    elog: { x: "lg σ′  (σ′, кПа)", y: "Сүвэрхэгийн коэффициент e", series: [{ n: "Ачаалал", c: "#2563eb" }, { n: "Буулгалт", c: "#16a34a" }, { n: "Онгон шулуун", c: "#e11d48" }] },
    field: { x: "Хугацаа t, жил", y: "Суулт S, мм", series: [{ n: "S(t)", c: "#7c3aed" }, { n: "" }, { n: "" }] },
  };
  function setChart() { const c = CH[X.p.view] || CH.sqrt; X.chartCfg({ x: c.x, y: c.y, type: "both", series: c.series, lines: [] }); plotChart(); }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "e – lg σ′ муруй (24 ц-ийн заалт)", 24, 32, { f: F(32, 800) });
      const Ld = incs.filter((q) => !q.unl), U = incs.filter((q, i) => q.unl || (i === 7 && incs.length > 8)), [ea, eb] = eRange();
      const S = [{ pts: Ld.map((q) => [q.sig, q.e]), c: "#2563eb", dots: 8, w: 3 }, { pts: U.map((q) => [q.sig, q.e]), c: "#16a34a", dots: 8, w: 3 }];
      gplot(c, 6, 60, 780, H - 66, S, { xr: [10, 3000], logx: true, xt: [10, 20, 50, 100, 200, 500, 1000, 2000], yr: [ea, eb], xl: "σ′, кПа (лог)", yl: "e", fs: 22,
        over: (sx, sy) => {
          if (!cas) { if (!incs.length) txt(c, "«Дараагийн ачааллын шат» дарж эхэлнэ", 400, 250, { f: F(26, 700), c: "#94a3b8", a: "center" }); return; }
          const C = cas, Mx = sx(10 ** C.M.x), My = sy(C.M.e);
          c.lineWidth = 2.4; c.setLineDash([9, 6]); c.strokeStyle = "#e11d48";
          c.beginPath(); c.moveTo(sx(10 ** (C.xp - 0.2)), sy(C.vcl.a * (C.xp - 0.2) + C.vcl.b)); c.lineTo(sx(3000), sy(C.vcl.a * lg(3000) + C.vcl.b)); c.stroke();
          c.strokeStyle = "#475569"; c.beginPath(); c.moveTo(Mx, My); c.lineTo(Mx + 240, My); c.stroke();
          const e2 = C.M.e - C.slopeE * 0.6; c.beginPath(); c.moveTo(Mx - 40, My - (sy(e2) - My) * 40 / (sx(10 ** (C.M.x + 0.6)) - Mx)); c.lineTo(sx(10 ** (C.M.x + 0.6)), sy(e2)); c.stroke();
          const P2x = sx(10 ** C.xp), P2y = sy(C.vcl.a * C.xp + C.vcl.b); c.strokeStyle = "#a855f7"; c.beginPath(); c.moveTo(Mx, My); c.lineTo(P2x + (P2x - Mx) * 0.2, P2y + (P2y - My) * 0.2); c.stroke(); c.setLineDash([]);
          c.fillStyle = "#0f172a"; c.beginPath(); c.arc(Mx, My, 7, 0, TAU); c.fill(); txt(c, "M", Mx - 12, My - 14, { f: F(24, 800), a: "right", halo: "#fff" });
          c.fillStyle = "#e11d48"; c.beginPath(); c.arc(P2x, P2y, 8, 0, TAU); c.fill(); c.strokeStyle = "#e11d48"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(P2x, P2y); c.lineTo(P2x, sy(ea)); c.stroke(); c.setLineDash([]);
          txt(c, `σ′p ≈ ${C.sp.toFixed(0)} кПа`, P2x + 10, sy(ea) - 20, { f: F(26, 800), c: "#e11d48", halo: "#fff", hw: 6 });
        } });
      const r = cas, s = soil(), x0 = 812, F2 = field;
      rr(c, x0, 64, W - x0 - 12, H - 76, 14); c.fillStyle = "#f1f5f9"; c.fill();
      const rows = [["e₀", s.e0.toFixed(3)], ["C_c", r ? r.Cc.toFixed(3) : "—"], ["C_r", r && r.Cr != null ? r.Cr.toFixed(3) : "—"], ["σ′p", r ? r.sp.toFixed(0) + " кПа" : "—"], ["OCR", r ? (r.sp / s.sv0).toFixed(2) : "—"], ["c_v", incs.some((q) => q.cvT) ? cvAt(200).toFixed(2) + " м²/ж" : "—"], ["S", F2 && r ? F2.S.toFixed(0) + " мм" : "—"], ["t₉₀", F2 && r ? (F2.t90 < 1 ? (F2.t90 * 12).toFixed(1) + " сар" : F2.t90.toFixed(1) + " жил") : "—"]];
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 18, 104 + i * 66, { f: F(28, 700), c: "#475569" }); txt(c, b, W - 26, 104 + i * 66, { f: F(30, 800), c: "#0f172a", a: "right" }); });
    });
  }
  function finishInc() {
    const c = cur; c.d24 = c.R[c.R.length - 1][1]; c.e = eOf(c.d24); c.tay = taylor(c); c.cas = casag(c); c.cvT = c.tay?.cv ?? null; c.cvC = c.cas?.cv ?? null;
    if (!c.unl) sigMax = Math.max(sigMax, c.sig);
    const pr = incs[incs.length - 1], ePr = pr ? pr.e : e0(), dsg = (c.sig - (pr ? pr.sig : 0)) / 1000;
    c.mv = !c.unl && dsg > 0 ? (ePr - c.e) / (1 + ePr) / dsg : null;
    incs.push(c); cur = null; phase = "idle";
    X.row([String(c.sig), +c.d24.toFixed(3), +c.e.toFixed(4), c.tay?.t90 != null ? +c.tay.t90.toFixed(2) : "—", c.cvT != null ? +c.cvT.toFixed(2) : "—", c.cvC != null ? +c.cvC.toFixed(2) : "—", c.mv != null ? +c.mv.toFixed(3) : "—"]);
    X.step(2); if (c.cvT) X.step(3); if (incs.length >= 9) X.step(4);
    if (incs.length >= 8) cas = casagrande();
    if (incs.length >= SCH.length) { if (cas) X.step(5); field = fieldCalc(); X.step(6); conclude(); }
    drawBoard(); plotChart(); X.sync();
    if (auto && incs.length < SCH.length) startNext(); else if (auto) { auto = false; X.act("auto", { on: false }); }
  }
  function conclude() {
    const s = soil(), r = cas, F2 = field = fieldCalc();
    if (!r) { X.result("e – lg σ′ муруйгаас σ′p-г тодорхойлох боломжгүй байна — өгөгдлийг шалгана уу."); return; }
    const t90 = F2.t90 < 1 ? `${(F2.t90 * 12).toFixed(1)} сар` : `${F2.t90.toFixed(1)} жил`, ocr = r.sp / s.sv0;
    X.result(`C<sub>c</sub> = <b>${r.Cc.toFixed(3)}</b>, C<sub>r</sub> = <b>${nf(r.Cr, 3)}</b>, σ′<sub>p</sub> ≈ <b>${r.sp.toFixed(0)} кПа</b> (σ′<sub>v0</sub> = ${s.sv0} кПа, OCR = ${ocr.toFixed(2)} — ${ocr < 1.3 ? "хэвийн нягтарсан" : ocr < 4 ? "бага зэрэг хэт нягтарсан" : "хүчтэй хэт нягтарсан"}), c<sub>v</sub>(200 кПа) ≈ ${cvAt(200).toFixed(2)} м²/жил. ` +
      `Талбай: ${X.p.Hc} м шавар, σ′₀ = ${F2.sv0.toFixed(0)} кПа, Δσ = ${F2.ds.toFixed(0)} кПа (2:1) → <b>S = ${F2.S.toFixed(0)} мм</b>, t₉₀ = <b>${t90}</b> (${X.p.drn === "2" ? "2 талын" : "1 талын"} шүүрэлт, H<sub>dr</sub> = ${F2.Hdr.toFixed(1)} м)` + (F2.S > 100 ? " — 100 мм-ээс их: урьдчилан ачаалах, босоо дрен хийх шаардлагатай." : "."));
  }
  function startNext() {
    if (phase !== "idle") return;
    if (k >= SCH.length - 1) { X.note("Бүх шат дууссан — «Эхнээс» дарж шинэ дээж", true); auto = false; X.act("auto", { on: false }); return; }
    kgPrev = kg; k++; cur = makeInc(k); dLev = cur.d0; phase = "load"; tau = 0; tsim = 0; kg = massOf(SCH[k]);
  }

  const I = {
    title: "Нэг хэмжээст консолидаци (одометр): cv, Cc, σ′p ба суурийн суулт",
    goal: "Бүтэц алдагдаагүй шаварлаг дээжийг хөшүүргэн одометрт 12.5 → 1600 кПа шатлан ачаалж (ASTM D2435, ГОСТ 12248), шат бүрийн суулт–хугацааны муруйгаас <b>c<sub>v</sub></b>-г (√t ба lg t), e – lg σ′ муруйгаас <b>C<sub>c</sub>, C<sub>r</sub>, σ′<sub>p</sub></b>-г олж, суурийн доорх шаварлаг давхаргын <b>суулт ба t₉₀</b>-ийг тооцоолох.",
    kit: ["Хөшүүргэн ачааллын рам (1:10), ангархай жингүүд", "Одометрийн нүд: хатуу цагираг Ø63.5 × 20 мм, 2 нүх сүвэрхэг чулуу, таг, устай ванн", "Индикатор 0.002 мм (эсвэл LVDT)", "Цаг хэмжигч, өгөгдөл бүртгэгч", "Шелби хоолой, дээж тайрах хэрэгсэл", "Жин 0.01 г, хатаах шүүгээ"],
    theory: "<p><b>Терцагийн онол:</b> ∂u/∂t = c<sub>v</sub>·∂²u/∂z², T<sub>v</sub> = c<sub>v</sub>t/H<sub>dr</sub>², U ≈ √(4T<sub>v</sub>/π) (U &lt; 60 %). 2 талын шүүрэлтэд H<sub>dr</sub> = H/2.</p>" +
      "<p><b>Тейлор (√t):</b> эхний шулуун хэсгийн абсциссыг 1.15 дахин ихэсгэсэн шулуунаар муруйг огтолж √t₉₀ → <b>c<sub>v</sub> = 0.848·H<sub>dr</sub>²/t₉₀</b>. <b>Касагранде (lg t):</b> d₀ — 1:4 хугацааны харьцаагаар, d₁₀₀ — шүргэгч ба хоёрдогч шахалтын шулууны огтлолцол, <b>c<sub>v</sub> = 0.197·H<sub>dr</sub>²/t₅₀</b>; C<sub>α</sub> = Δe/Δlg t.</p>" +
      "<p><b>e – lg σ′:</b> e = e₀ − (1 + e₀)·ΔH/H₀; C<sub>c</sub> = −Δe/Δlg σ′ (онгон муруй), C<sub>r</sub> — буулгалтын налуу; m<sub>v</sub> = Δe/((1 + e)Δσ′). <b>σ′<sub>p</sub></b> (Касагранде): хамгийн их муруйлттай M цэгээс хэвтээ ба шүргэгч татаж, тэдгээрийн биссектрисийг онгон шулууны үргэлжлэлтэй огтолно. OCR = σ′<sub>p</sub>/σ′<sub>v0</sub>. Скемптон: C<sub>c</sub> ≈ 0.009(LL − 10).</p>" +
      "<p><b>Суулт:</b> NC: S = H·C<sub>c</sub>/(1 + e₀)·lg((σ′₀ + Δσ)/σ′₀); OC (σ′₀ + Δσ &gt; σ′<sub>p</sub>): S = H/(1 + e₀)·[C<sub>r</sub>lg(σ′<sub>p</sub>/σ′₀) + C<sub>c</sub>lg((σ′₀ + Δσ)/σ′<sub>p</sub>)]. Δσ (2:1 арга) = qB²/(B + z)². t₉₀ = 0.848·H<sub>dr</sub>²/c<sub>v</sub>. Профайл: суурь D<sub>f</sub> = 1.5 м элсэнд, УГТ 2.0 м, шаврын дээд хил 3.0 м.</p>",
    safety: "Жинг хөшүүргийн түшлэгээр барьсан үед нэмж/хасна — хөшүүрэг огцом унаж дээжийг цохихоос сэргийлнэ. Дүүжлүүрийн доор хөл, гараа бүү байлга. 5 кг-ийн ангархай жинг өргөхдөө нурууг тэгш барина.",
    steps: ["Шелби хоолойноос дээжийг цагирагт (Ø63.5 × 20 мм) тайрч, масс, чийг, e₀-ийг тодорхойлно (бэлэн)", "Чулуу, тагийг тавьж ваннд суулгаж, усаар бүрхэн, индикаторыг 0-д тааруулна (бэлэн)", "LIR = 1 (12.5 → 1600 кПа) шатлалаар ачаалж (шат бүрийн өмнө хөшүүргийг тэгшилнэ), шат бүрийг 24 ц барьж индикаторыг стандарт хугацаанд уншина", "Шат бүрт √t ба lg t аргаар t₉₀, t₅₀, c<sub>v</sub>-г олно", "1600 → 400 → 100 → 25 кПа буулгаж хавалтыг хэмжинэ", "e – lg σ′ муруйгаас C<sub>c</sub>, C<sub>r</sub>, σ′<sub>p</sub>-г (Касагранде) тодорхойлно", "Шаварлаг давхаргын суулт S ба t₉₀-ийг тооцоолно"],
    params: [
      { k: "soil", n: "Дээж", opts: Object.entries(SO).map(([k2, v]) => [k2, v.n]), v: "soft" },
      { k: "view", n: "График", opts: [["sqrt", "d – √t (Тейлор)"], ["logt", "d – lg t (Касагранде)"], ["elog", "e – lg σ′"], ["field", "Талбайн суулт – хугацаа"]], v: "sqrt" },
      { k: "Hc", n: "Шаварлаг давхаргын зузаан H", u: "м", min: 2, max: 12, step: 0.5, v: 6 },
      { k: "q", n: "Суурийн цэвэр даралт q", u: "кПа", min: 50, max: 400, step: 10, v: 150 },
      { k: "B", n: "Дөрвөлжин суурийн өргөн B", u: "м", min: 1.5, max: 6, step: 0.1, v: 2.5 },
      { k: "drn", n: "Шүүрэлт", opts: [["2", "2 талын (элс дээр/доор)"], ["1", "1 талын (доор нь хад)"]], v: "2" },
    ],
    actions: [{ k: "next", n: "Дараагийн ачааллын шат", pri: true, icon: "plus" }, { k: "auto", n: "Бүх шатыг автоматаар", icon: "play" }],
    chart: { x: CH.sqrt.x, y: CH.sqrt.y, type: "both", series: CH.sqrt.series },
    cols: ["σ′, кПа", "d₂₄, мм", "e", "t₉₀, мин", "c_v (√t), м²/ж", "c_v (lg t), м²/ж", "m_v, МПа⁻¹"],
    view: { pos: [-0.9, 5.7, 12.6], target: [-1.15, 2.1, -0.3] },
    reset() {
      k = -1; phase = "idle"; tau = tsim = 0; auto = false; cur = null; incs = []; dNow = 0; dLev = 0; kg = kgPrev = 0; wShown = -1; cas = null; field = null; sigMax = 0;
      spM.color.copy(X.col(soil().c)); X.act("auto", { on: false }); X.plotClear(); setChart(); X.result(null); X.step(0); X.step(1); weights(0); drawBoard(); I.tick(0);
    },
    onParam(kk) {
      if (kk === "soil") { I.reset(); X.clearRows(); }
      else if (kk === "view") setChart();
      else if (kk === "Hc" || kk === "q" || kk === "B" || kk === "drn") { if (incs.length >= SCH.length) { conclude(); drawBoard(); } if (X.p.view === "field") plotChart(); }
    },
    onAction(kk) {
      if (kk === "next") { if (phase !== "idle") { X.note("Одоогийн шат дуусаагүй байна", true); return; } startNext(); }
      else if (kk === "auto") { auto = !auto; X.act("auto", { on: auto }); if (auto && phase === "idle") startNext(); }
    },
    tick(dt) {
      if (phase === "load") { tau += dt; if (tau >= 0.6) { phase = "run"; tau = 0; } }
      else if (phase === "run") {
        tau += dt; const u = clamp(tau / DUR, 0, 1); tsim = 10 ** lerp(-1.3, lg(1440), u);
        let nw = false; while (cur.nr < TR.length && tsim >= TR[cur.nr] - 1e-9) { cur.R.push([TR[cur.nr], readNoise(dialAt(cur, TR[cur.nr]))]); cur.nr++; nw = true; }
        if (nw && (X.p.view === "sqrt" || X.p.view === "logt")) { cur.tay = cur.R.length >= 6 ? taylor(cur) : null; cur.cas = cur.R.length >= 9 ? casag(cur) : null; plotChart(); }
        if (u >= 1) finishInc();
      }
      const c = cur;
      dNow = c && phase === "run" ? dialAt(c, tsim) : c ? c.d0 : incs.length ? incs[incs.length - 1].d24 : 0;
      const H = H0 - dNow, th = (dNow - dLev) / 100 / ARM; // шат бүрийн өмнө хөшүүргийг тэгшилнэ (dLev)
      spec.scale.y = H / H0; top.position.y = 0.54 + 0.2 * H / H0;
      lev.rotation.z = -th;
      hang.position.set(FXa + Math.cos(th) * ARM * LEV + Math.sin(th) * 0.11, BY - 0.11 * Math.cos(th) - Math.sin(th) * ARM * LEV, CZ);
      seg(lrod, 0, 0.2, 0, 0, BY - 0.22 - Math.sin(th) * ARM - top.position.y, 0);
      dg.set(dNow);
      weights(phase === "load" && tau < 0.3 ? kgPrev : kg);
      const sig = k >= 0 ? SCH[k] : 0;
      setL(lblD, `d = ${dNow.toFixed(3)} мм`); setL(lblW, k >= 0 ? `${kg.toFixed(2)} кг → σ′ = ${sig} кПа` : "Суулгалтын ачаалал");
      const st2 = phase === "run" ? `t = ${tsim < 10 ? tsim.toFixed(2) : tsim.toFixed(0)} мин` : phase === "load" ? "Ачаа нэмж байна…" : k < 0 ? "Бэлэн — шат 1-ийг эхлүүл" : "Шат дууссан (24 ц)";
      setS(tmr.scr, [k >= 0 ? `Шат ${k + 1}/${SCH.length}: ${sig} кПа` : "Одометр", st2, `d = ${dNow.toFixed(3)} мм`]);
    },
    read() {
      const sig = k >= 0 ? SCH[k] : 0, r = cas, F2 = field;
      return [["Шат", k >= 0 ? `${k + 1}/${SCH.length}` : "—"], ["σ′", String(sig), "кПа"], ["Хугацаа", phase === "run" ? (tsim < 10 ? tsim.toFixed(2) : tsim.toFixed(0)) : k >= 0 ? "1440" : "0", "мин"], ["Индикатор d", dNow.toFixed(3), "мм"], ["e", eOf(dNow).toFixed(3)], ["Дүүжлүүрийн ачаа", kg.toFixed(2), "кг"], ["C_c", r ? r.Cc.toFixed(3) : "—"], ["σ′p", r ? r.sp.toFixed(0) : "—", r ? "кПа" : ""], ["S (талбай)", F2 && r ? F2.S.toFixed(0) : "—", F2 && r ? "мм" : ""]];
    },
    busy: () => phase !== "idle",
    snap: () => ({ incs: incs.map((q) => ({ i: q.i, sig: q.sig, unl: q.unl, d24: q.d24, e: q.e, eM: q.eM, cvT: q.cvT, cvC: q.cvC, mv: q.mv, R: q.R, Hdr: q.Hdr, d0: q.d0 })), sigMax }),
    load(s) {
      if (!s || !Array.isArray(s.incs)) return; incs = s.incs.map((q) => Object.assign({}, q)); sigMax = s.sigMax || 0; k = incs.length - 1; dLev = incs.length ? +incs[incs.length - 1].d24 || 0 : 0; phase = "idle"; cur = null; kg = k >= 0 ? massOf(SCH[k]) : 0;
      incs.forEach((q) => { q.tay = taylor(q); q.cas = casag(q); });
      cas = incs.length >= 8 ? casagrande() : null; field = incs.length >= SCH.length ? fieldCalc() : null; drawBoard(); plotChart();
    },
  };
  return I;
};

/* ======================= cbr — Калифорнийн даацын харьцаа (CBR) ======================= */
GE.cbr = (X) => {
  const SO = {
    gw: { n: "Хайрга-элсэн хольц (GW) — суурь үе", cbr: 78, kr: 0.10, kw: 0.04, soak: 0.92, sw: 0.08, rho: 1.62, mdd: 2.21, omc: 6.0, tau: 2, gran: true, c: "#a39276" },
    sp: { n: "Голын элс (SP)", cbr: 24, kr: 0.08, kw: 0.03, soak: 0.88, sw: 0.15, rho: 1.6, mdd: 1.78, omc: 10.5, tau: 2, gran: true, c: "#cdb58a" },
    sm: { n: "Шавранцар элс (SM)", cbr: 17, kr: 0.09, kw: 0.07, soak: 0.62, sw: 0.5, rho: 1.45, mdd: 1.92, omc: 11.5, tau: 8, gran: true, c: "#b9a07a" },
    ml: { n: "Лёссжсон шавранцар (ML)", cbr: 12, kr: 0.10, kw: 0.11, soak: 0.36, sw: 0.4, rho: 1.38, mdd: 1.74, omc: 15.5, tau: 14, c: "#c8a46e" },
    cl: { n: "Туранхай шавар (CL)", cbr: 8, kr: 0.08, kw: 0.12, soak: 0.45, sw: 2.2, rho: 1.36, mdd: 1.79, omc: 17.0, tau: 24, c: "#a97b52" },
    ch: { n: "Тарган шавар (CH)", cbr: 4.5, kr: 0.07, kw: 0.13, soak: 0.40, sw: 6.5, rho: 1.33, mdd: 1.55, omc: 24.0, tau: 30, c: "#7b6253" },
  };
  const soil = () => SO[X.p.soil] || SO.cl;
  const PEN = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 10.0, 12.5], RATE = 1.27, DURP = 8.5;
  const FX = -2.4, FZ = 0.0, RDY = [0.9, 0, 1.45], TKX = 5.5, TKZ = 1.1, H_SP = 1.164;

  /* ---- 3D: ачааллын рам ---- */
  const frC = "#3f5873", steel = "#c3c9d1";
  X.add(X.rbox(2.8, 0.5, 2.0, 0.08, frC, { m: 0.35, r: 0.45 }), FX, 0, FZ);
  X.add(X.cyl(0.2, 0.2, 0.2, "#9aa3ad", { m: 0.8 }), FX, 0.5, FZ);
  const platen = X.add(X.cyl(0.9, 0.9, 0.1, "#8b95a1", { m: 0.75, r: 0.3 }), FX, 0.6, FZ);
  [-1.15, 1.15].forEach((dx) => X.add(X.cyl(0.11, 0.11, 5.7, steel, { m: 0.85, r: 0.25 }), FX + dx, 0.5, FZ));
  X.add(X.rbox(2.7, 0.5, 0.55, 0.05, frC, { m: 0.35, r: 0.45 }), FX, 5.7, FZ);
  X.tag(platen, "Ачааллын тавцан — 1.27 мм/мин тогтмол хурдаар өргөгдөнө");
  const cons = X.device({ w: 1.7, h: 0.32, d: 0.06, color: "#1f2937", screen: { w: 1.5, h: 0.24, y: 0.16, bg: "#06140d", px: 360 } }); X.add(cons.g, FX, 0.1, FZ + 1.03);
  // хэмжих цагираг (proving ring), плунжер
  const PR = new T.Group(); X.add(PR, FX, 0, FZ);
  const tb = X.box(0.32, 0.25, 0.3, "#9aa3ad", { m: 0.8, r: 0.3 }); tb.position.y = 5.45; PR.add(tb);
  const ringBot = new T.Group(); PR.add(ringBot);
  const ringM = new T.Mesh(new T.TorusGeometry(0.7, 0.07, 12, 48), X.mat("#cfd5dc", { m: 0.85, r: 0.25 })); ringM.position.y = 4.68; PR.add(ringM);
  const bb = X.box(0.32, 0.25, 0.3, "#9aa3ad", { m: 0.8, r: 0.3 }); bb.position.y = 3.66; ringBot.add(bb);
  const rdg = dial(X, { r: 0.2, rev: 0.2, stem: 0.2, div: "0.002 мм" }); rdg.g.position.set(0, 4.68 + 0.04, 0.1); PR.add(rdg.g);
  X.tag(ringM, "Хэмжих цагираг (proving ring) — диаметрийн хэв гажилтаар хүчийг хэмжинэ");
  const plunger = rod(X, 0.248, "#d8dde3", { m: 0.85, r: 0.22, seg: 24 }); ringBot.add(plunger);
  X.tag(plunger, "Плунжер Ø49.6 мм (талбай 19.35 см²)");
  const pdg = dial(X, { r: 0.24, rev: 1, stem: 0.25, div: "0.01 мм" }); ringBot.add(pdg.g);
  const brk = X.box(0.08, 0.06, 0.6, steel, { m: 0.8 }); ringBot.add(brk);
  X.tag(pdg.g, "Нэвтрэлтийн индикатор (хэвийн ирмэгээс)");
  // хэв (цуулсан харагдац), хөрс, ачааллын цагираг
  const mold = new T.Group(); X.add(mold, ...RDY);
  mold.add(X.cyl(0.95, 0.95, 0.1, "#7b8794", { m: 0.75, r: 0.35 }));
  const wall = new T.Mesh(new T.LatheGeometry([[0.762, 0.1], [0.82, 0.1], [0.82, 1.878], [0.762, 1.878], [0.762, 0.1]].map(([r, y]) => new T.Vector2(r, y)), 40, Math.PI / 2, Math.PI * 1.5), X.mat("#a7b0ba", { m: 0.8, r: 0.3, side: 2 }));
  mold.add(wall); X.tag(wall, "CBR хэв Ø152.4 × 177.8 мм (харагдацын тулд хэсэгчлэн огтолсон)");
  const [scv, sc] = canvas(256, 256), stex = ctex(scv);
  const soilM = new T.MeshStandardMaterial({ map: stex, roughness: 0.9 });
  const sgeo = new T.CylinderGeometry(0.76, 0.76, H_SP, 40, 1, false, Math.PI / 2, Math.PI * 1.5); sgeo.translate(0, 0.1 + H_SP / 2, 0);
  const soilMesh = new T.Mesh(sgeo, soilM); mold.add(soilMesh);
  const cp1 = new T.Mesh(new T.PlaneGeometry(0.76, H_SP), soilM); cp1.position.set(0.38, 0.1 + H_SP / 2, 0); mold.add(cp1);
  const cp2 = new T.Mesh(new T.PlaneGeometry(0.76, H_SP), soilM); cp2.rotation.y = Math.PI / 2; cp2.position.set(0, 0.1 + H_SP / 2, 0.38); mold.add(cp2);
  X.tag(soilMesh, "Нягтруулсан дээж (5 үе × 62 цохилт, 4.54 кг алх)");
  const sur = []; for (let i = 0; i < 4; i++) { const r = X.lathe([[0.27, 0], [0.745, 0], [0.745, 0.19], [0.27, 0.19], [0.27, 0]], "#4b5563", { m: 0.6, r: 0.4 }); r.position.y = 0.1 + H_SP + i * 0.19; mold.add(r); sur.push(r); }
  X.tag(sur[0], "Ачааллын цагираг 2.27 кг (хучилтын жинг орлоно)");
  // хавалтын гурван хөлт индикатор
  const trip = new T.Group(); mold.add(trip); trip.position.y = 1.878;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; trip.add(seg(rod(X, 0.025, "#9aa3ad", { m: 0.8 }), Math.sin(a) * 0.79, 0, Math.cos(a) * 0.79, Math.sin(a) * 0.2, 0.55, Math.cos(a) * 0.2)); }
  const thub = X.cyl(0.24, 0.24, 0.05, "#9aa3ad", { m: 0.8 }); thub.position.y = 0.55; trip.add(thub);
  trip.add(seg(rod(X, 0.03, "#c3c9d1", { m: 0.8 }), 0, 0.1 + H_SP + 0.03 - 1.878, 0, 0, -0.02, 0)); // хавалтын цоолбортой хавтангийн иш
  const sdg = dial(X, { r: 0.22, rev: 1, stem: 0.35, div: "0.01 мм" }); sdg.g.position.set(0, 0.6 - sdg.tipY - 0.62, 0); trip.add(sdg.g);
  trip.visible = false; X.tag(trip, "Гурван хөлт индикатор — дэвтээх үеийн хавалт");
  // дэвтээх сав
  const tk = new T.Group(); X.add(tk, TKX, 0, TKZ);
  const acr = own(X, "#dbeafe", { op: 0.22, r: 0.1 }), wt = own(X, "#5aa9e6", { op: 0.35, r: 0.08 });
  tk.add(X.box(2.6, 0.08, 2.0, "#94a3b8"));
  [[0, -0.98, 2.6, 0.04], [0, 0.98, 2.6, 0.04]].forEach(([x, z, w, d]) => { const m = X.box(w, 2.3, d, acr); m.position.set(x, 0, z); m.renderOrder = 2; tk.add(m); });
  [-1.28, 1.28].forEach((x) => { const m = X.box(0.04, 2.3, 2.0, acr); m.position.set(x, 0, 0); m.renderOrder = 2; tk.add(m); });
  const water = X.box(2.5, 2.05, 1.9, wt); water.position.y = 0.08; water.renderOrder = 1; tk.add(water);
  X.tag(tk, "Дэвтээх сав — дээжийг 96 ц усанд байлгана (ус хэвийн дээд ирмэгээс 25 мм дээш)");
  // нягтруулах алх, удирдлагын самбар, самбар
  const ram = new T.Group(); X.add(ram, -6.2, 0, -1.4);
  ram.add(X.cyl(0.254, 0.254, 0.1, "#475569", { m: 0.6 }));
  const rsl = X.cyl(0.33, 0.33, 4.3, "#9aa3ad", { m: 0.75, r: 0.3 }); rsl.position.y = 0.1; ram.add(rsl);
  const rgr = X.cyl(0.36, 0.36, 0.6, "#1f2937", { r: 0.8 }); rgr.position.y = 4.4; ram.add(rgr);
  X.tag(ram, "Модификацлагдсан Прокторын алх 4.54 кг, 457 мм уналт (ASTM D1557)");
  const bd = board(X, 5.6, 3.3, { px: 1200, y: 1.05 }); X.add(bd.g, 2.9, 0, -2.75, -0.04);
  X.tag(bd.g, "Ачаалал – нэвтрэлтийн муруй ба CBR");
  const lblP = X.label("", [FX + 1.0, 4.68, FZ + 0.3], { cls: "big" }), lblS = X.label("", [TKX, 3.2, TKZ]);
  X.label("CBR ачааллын рам", [FX - 0.4, 6.45, FZ]); X.label("Дэвтээх сав", [TKX + 0.6, 2.45, TKZ + 0.9]);

  /* ---- тооцоо ---- */
  let st = "idle", tq = 0, pen = 0, P = 0, soaked = false, swell = 0, swT = null, R = [], nr = 0, res = null, crv = null, from = null, pos = "rdy", K = 0.05, ringK = 0.04;
  function drawSoil() {
    const c = sc, s = soil(); c.fillStyle = s.c; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 3 ? "rgba(0,0,0,.08)" : "rgba(255,255,255,.08)"; const x = (i * 131) % 256, y = (i * 71) % 256; c.fillRect(x, y, 2 + (i % 3), 2); }
    if (s.gran) for (let i = 0; i < 60; i++) { c.fillStyle = "rgba(90,80,70,.45)"; c.beginPath(); c.arc((i * 89) % 256, (i * 37) % 256, 2 + (i % 4), 0, TAU); c.fill(); }
    c.strokeStyle = "rgba(40,25,10,.25)"; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(0, i * 256 / 5); c.lineTo(256, i * 256 / 5); c.stroke(); }
    if (soaked) { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "rgba(30,60,90,.35)"); g.addColorStop(1, "rgba(30,60,90,.05)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
    stex.needsUpdate = true;
  }
  function target() {
    const s = soil(), RC = +X.p.RC, dw = +X.p.dw, n = +X.p.nsur;
    let C = s.cbr * Math.exp(s.kr * (RC - 100)) * Math.exp(-s.kw * dw) * (1 + (s.gran ? 0.04 : 0.012) * (n - 2)), sw = 0;
    if (X.p.soak) { C *= s.soak * (dw < 0 && !s.gran ? Math.exp(0.08 * dw) : 1); sw = s.sw * (RC / 100) ** 3 * Math.exp(-0.18 * dw) * (2 / n) ** 0.25; }
    return { C: Math.max(0.8, C), sw };
  }
  function makeCurve() {
    const s = soil(), t = target(), rho = s.rho; let lo = 0.2, hi = 400;
    const f = (dr) => (1 - Math.exp(-5 / dr)) / (1 - Math.exp(-2.5 / dr)) - rho;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
    const dr = (lo + hi) / 2, P25 = t.C / 100 * 13.24 * Math.exp(X.noise(0.04)), Plim = P25 / (1 - Math.exp(-2.5 / dr));
    const d0 = 0.15 + Math.random() * 0.3 + (X.p.soak && !s.gran ? 0.25 : 0);
    const Pc = (d) => Plim * (1 - Math.exp(-Math.max(0, d) / dr)), g = (d) => d < 2 * d0 ? d * d / (4 * d0) : d - d0;
    return { Pc, Pm: (d) => Pc(g(d)), d0, C: t.C, sw: t.sw };
  }
  const Pint = (x) => { if (!R.length) return 0; if (x <= R[0][0]) return R[0][1]; for (let i = 1; i < R.length; i++) if (x <= R[i][0]) return lerp(R[i - 1][1], R[i][1], (x - R[i - 1][0]) / (R[i][0] - R[i - 1][0])); return R[R.length - 1][1]; };
  function analyze() {
    if (R.length < 6) return null;
    let best = -1, ib = 1; for (let i = 1; i < R.length; i++) { if (R[i][0] > 6.01) break; const s = (R[i][1] - R[i - 1][1]) / (R[i][0] - R[i - 1][0]); if (s > best) { best = s; ib = i; } }
    if (!(best > 0)) return null;
    const xm = (R[ib][0] + R[ib - 1][0]) / 2, ym = (R[ib][1] + R[ib - 1][1]) / 2; let dc = xm - ym / best; if (!(dc > 0.05)) dc = 0;
    const last = R[R.length - 1][0], P25 = 2.5 + dc <= last ? Pint(2.5 + dc) : null, P50 = 5.0 + dc <= last ? Pint(5.0 + dc) : null;
    const c25 = P25 != null ? P25 / 13.24 * 100 : null, c50 = P50 != null ? P50 / 19.96 * 100 : null;
    return { dc, best, xm, ym, P25, P50, c25, c50, cbr: c50 != null && c25 != null ? Math.max(c25, c50) : c25 };
  }
  const cls = (c) => c < 3 ? ["маш муу", "суурь хөрсийг солих/тогтворжуулах"] : c < 7 ? ["муу–дунд", "суурь хөрс"] : c < 20 ? ["дунд", "дэд суурь үе"] : c < 50 ? ["сайн", "суурь, дэд суурь үе"] : ["маш сайн", "суурь үе"];
  function plot() {
    X.plotSet(0, R.map(([d, p]) => [d, +p.toFixed(3)]));
    const r = res; X.plotSet(1, r && r.dc > 0 ? R.filter(([d]) => d >= r.dc).map(([d, p]) => [+(d - r.dc).toFixed(3), +p.toFixed(3)]) : []);
    X.plotSet(2, r && r.dc > 0 ? [[r.dc, 0], [r.xm + 1.2, r.ym + 1.2 * r.best]].map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]) : []);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, "Ачаалал – нэвтрэлт (BS 1377-4 / ASTM D1883)", 24, 32, { f: F(30, 800) });
      const r = res, S = [{ pts: R.slice(), c: "#2563eb", w: 4, dots: 6 }];
      if (r && r.dc > 0) { S.push({ pts: R.filter(([d]) => d >= r.dc).map(([d, p]) => [d - r.dc, p]), c: "#16a34a", w: 3, dash: [10, 6] }); S.push({ pts: [[r.dc, 0], [r.xm + 1.2, r.ym + 1.2 * r.best]], c: "#e11d48", w: 2 }); }
      const ym = Math.max(1, ...R.map((q) => q[1])) * 1.12;
      gplot(c, 6, 60, 720, H - 66, S, { xr: [0, 12.5], yr: [0, ym], xt: [0, 2.5, 5, 7.5, 10, 12.5], xl: "Нэвтрэлт, мм", yl: "Ачаалал P, кН", fs: 22, lines: [{ x: 2.5, c: "#94a3b8" }, { x: 5, c: "#94a3b8" }],
        over: (sx, sy) => { if (!r) { if (!R.length) txt(c, "«Нэвтрэлт» дарж туршилтыг эхлүүлнэ", sx(6.25), sy(ym / 2), { f: F(24, 700), c: "#94a3b8", a: "center" }); return; }
          [[2.5, r.P25, r.c25, "#f59e0b"], [5, r.P50, r.c50, "#7c3aed"]].forEach(([x, p, cb, col]) => { if (p == null) return; const X0 = sx(x + r.dc), Y0 = sy(p); c.fillStyle = col; c.beginPath(); c.arc(X0, Y0, 9, 0, TAU); c.fill(); txt(c, `${cb.toFixed(1)} %`, X0 + 12, Y0 + 26, { f: F(24, 800), c: col, halo: "#fff", hw: 5 }); }); } });
      const x0 = 744; rr(c, x0, 64, W - x0 - 12, H - 76, 14); c.fillStyle = "#f1f5f9"; c.fill();
      const s = soil(), t = crv || target();
      const rows = [["CBR₂.₅", r && r.c25 != null ? r.c25.toFixed(1) + " %" : "—"], ["CBR₅.₀", r && r.c50 != null ? r.c50.toFixed(1) + " %" : "—"], ["CBR (тооцоот)", r && r.cbr != null ? r.cbr.toFixed(1) + " %" : "—"], ["Хавалт", X.p.soak ? (soaked ? swell.toFixed(2) + " %" : "дэвтээгээгүй") : "—"], ["ρd", (s.mdd * X.p.RC / 100).toFixed(3) + " г/см³"], ["w", (s.omc + +X.p.dw).toFixed(1) + " %"], ["Ангилал", r && r.cbr != null ? cls(r.cbr)[0] : "—"], ["M_R ≈", r && r.cbr != null ? (17.6 * r.cbr ** 0.64).toFixed(0) + " МПа" : "—"]];
      rows.forEach(([a, b], i) => { txt(c, a, x0 + 18, 102 + i * 64, { f: F(26, 700), c: "#475569" }); txt(c, b, W - 26, 102 + i * 64, { f: F(28, 800), c: "#0f172a", a: "right" }); });
      void t;
    });
  }
  function conclude() {
    res = analyze(); plot(); drawBoard(); const r = res; if (!r || r.cbr == null) return;
    X.step(4); X.step(5); X.step(6);
    const s = soil(), C = r.cbr, [cn, use] = cls(C), mr1 = 10.34 * C, mr2 = 17.6 * C ** 0.64;
    X.result(`${r.dc > 0 ? `Эхний хотгор хэсгийг засаж тэгийг <b>${r.dc.toFixed(2)} мм</b>-ээр шилжүүлэв. ` : "Муруйд засвар шаардлагагүй. "}CBR₂.₅ = ${nf(r.c25, 1)} %, CBR₅.₀ = ${nf(r.c50, 1)} % → <b>CBR = ${C.toFixed(1)} %</b>${r.c50 > r.c25 ? " (5.0 мм-ийн утга их — туршилтыг давтаж, давтагдвал түүнийг авна)" : ""}. ` +
      `Үнэлгээ: <b>${cn}</b> (${use}); M<sub>R</sub> ≈ 10.34·CBR = ${mr1.toFixed(0)} МПа (Хьюкелом–Кломп), 17.6·CBR<sup>0.64</sup> = ${mr2.toFixed(0)} МПа (TRRL).` +
      (X.p.soak ? ` Хавалт ${swell.toFixed(2)} %${swell > 2 ? " — 2 %-иас их: хавагнах хөрс, шохой/цементээр тогтворжуулах эсвэл солих" : ""}.` : " Дэвтээгээгүй — хаврын норолтын үеийн бат бэх үүнээс бага байна.") + (X.p.soil === "ml" && X.p.soak ? " Лёссжсон хөрс норох үед бат бэхээ огцом алддаг." : "") + ` (ρd = ${(s.mdd * X.p.RC / 100).toFixed(3)} г/см³, w = ${(s.omc + +X.p.dw).toFixed(1)} %)`);
    X.sync();
  }
  function start() {
    if (st !== "idle") { X.note("Туршилт явагдаж байна", true); return; }
    if (R.length) { I.reset(); X.clearRows(); }
    crv = makeCurve(); K = crv.Pm(12.5) < 8 ? 0.01 : 0.05; ringK = K === 0.01 ? 0.15 : 0.04;
    if (X.p.soak && !soaked) { st = "toTank"; from = mold.position.clone(); tq = 0; } else { st = "toFrame"; from = mold.position.clone(); tq = 0; }
  }
  const PATH = (a, b, u, hy = 3.4) => { const k = ease(u); return [lerp(a.x, b[0], k), Math.max(lerp(a.y, b[1], k), 0) + Math.sin(Math.PI * k) * (hy - Math.max(a.y, b[1]) * 0.5), lerp(a.z, b[2], k)]; };
  function framePos(lift) { return [FX, 0.7 + lift, FZ]; }
  function placeRig() {
    const lift = (pen + P * ringK) / 100, rd = P * ringK / 100, Ys0 = 0.7 + 0.1 + H_SP + (soaked ? swell / 100 * H_SP : 0);
    if (pos === "frm") mold.position.set(...framePos(lift));
    platen.position.y = 0.6 + (pos === "frm" ? lift : 0);
    ringBot.position.y = rd;
    seg(plunger, 0, Ys0 - pen / 100, 0, 0, 3.535, 0);
    pdg.g.position.set(-0.56, 2.578 - pdg.tipY, 0.62); brk.position.set(-0.28, 2.95, 0.3); brk.rotation.y = -0.785;
    pdg.set(pen); rdg.set(P * ringK);
  }

  const I = {
    title: "CBR туршилт: суурь хөрсний даацын харьцаа, хавалт",
    goal: "Нягтруулсан хөрсний дээжинд Ø49.6 мм плунжерийг 1.27 мм/мин хурдаар нэвтрүүлж (BS 1377-4, ASTM D1883, AASHTO T193), <b>ачаалал – нэвтрэлтийн муруйг засаж</b>, 2.5 ба 5.0 мм-т <b>CBR</b>-ийг стандарт ачаалалтай (13.24 / 19.96 кН) харьцуулан тодорхойлох; 4 хоног дэвтээж <b>хавалтыг</b> хэмжиж, суурь хөрсийг ангилан уян харимхайн модулийг үнэлэх.",
    kit: ["CBR ачааллын рам 50 кН (1.27 мм/мин)", "Хэмжих цагираг 10/50 кН, индикатор 0.002 мм", "Плунжер Ø49.6 мм, нэвтрэлтийн индикатор 0.01 мм", "CBR хэв Ø152.4 × 177.8 мм, суурь хавтан, зайн диск", "Ачааллын цагираг 2.27 кг (2–4 ш)", "Гурван хөлт хавалтын индикатор, дэвтээх сав", "Прокторын алх 4.54 кг"],
    theory: "<p><b>CBR = P / P<sub>ст</sub> · 100 %</b>, P<sub>ст</sub> = 13.24 кН (2.5 мм), 19.96 кН (5.0 мм) — Калифорнийн жишиг буталсан чулууны ачаалал. Ихэвчлэн 2.5 мм-ийн утгыг авна; 5.0 мм-ийнх их бол туршилтыг давтаж, дахин их гарвал 5.0 мм-ийнхыг авна.</p>" +
      "<p><b>Засвар:</b> плунжер бүрэн суугаагүй, гадаргуу тэгш биш бол муруйн эхэнд хотгор хэсэг гарна. Хамгийн их налуутай цэгт шүргэгч татаж абсцисстай огтлолцсон цэгийг шинэ тэг болгоно; 2.5 + δ<sub>c</sub> ба 5.0 + δ<sub>c</sub> мм дахь ачааллыг уншина.</p>" +
      "<p><b>Хавалт</b> = Δh / 116.4 мм · 100 % (96 ц); &gt; 2–3 % бол хавагнах хөрс. Ачааллын цагираг бүр (2.27 кг) ≈ 60–65 мм хучилтыг орлоно.</p>" +
      "<p><b>Модуль:</b> M<sub>R</sub> ≈ 10.34·CBR МПа (Хьюкелом–Кломп, AASHTO: 1500·CBR psi, CBR &lt; 10–20), M<sub>R</sub> ≈ 17.6·CBR<sup>0.64</sup> МПа (TRRL). Үнэлгээ (Боулз): 0–3 маш муу, 3–7 муу–дунд суурь хөрс, 7–20 дунд (дэд суурь), 20–50 сайн, &gt; 50 маш сайн (суурь үе).</p>",
    safety: "Рамыг ажиллуулахдаа гараа плунжер, хэвийн хооронд оруулахгүй. Хэмжих цагиргийн даацаас (10/50 кН) хэтрүүлэхгүй — хэтэрвэл яаралтай зогсооно. 7 кг-аас хүнд хэвийг хоёр гараар, нурууг тэгш барьж өргөнө.",
    steps: ["Хөрсийг OMC-д ойр чийгтэй бэлтгэж хэвэнд 5 үеэр 4.54 кг алхаар (62 цохилт/үе) нягтруулна (бэлэн)", "Ачааллын цагиргийг тавьж (сонгосон бол) 96 ц дэвтээж, хавалтыг гурван хөлт индикатороор хэмжинэ", "Хэвийг рамд суулгаж, плунжерийг 50 Н-оор суулгаж индикаторуудыг 0 болгоно", "1.27 мм/мин хурдаар нэвтрүүлж, 0.5 мм тутам хүчийг 12.5 мм хүртэл бүртгэнэ", "Муруйн эхний хотгор хэсгийг шүргэгчээр засаж тэгийг шилжүүлнэ", "2.5 ба 5.0 мм-т CBR-ийг тооцоолж их утгыг сонгоно", "Суурь хөрсийг үнэлж, уян харимхайн модулийг тооцоолно"],
    params: [
      { k: "soil", n: "Хөрс", opts: Object.entries(SO).map(([k, v]) => [k, v.n]), v: "cl" },
      { k: "RC", n: "Нягтруулгын зэрэг (MDD-ийн)", u: "%", min: 90, max: 103, step: 1, v: 98 },
      { k: "dw", n: "Чийгийн зөрүү w − OMC", u: "%", min: -4, max: 4, step: 0.5, v: 0 },
      { k: "nsur", n: "Ачааллын цагираг (2.27 кг)", u: "ш", min: 2, max: 4, step: 1, v: 2 },
      { k: "soak", n: "4 хоног дэвтээх (хавалт хэмжих)", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Нэвтрэлтийн туршилт", pri: true, icon: "play" }, { k: "soakonly", n: "Зөвхөн дэвтээх (96 ц)", icon: "drop" }],
    chart: { x: "Нэвтрэлт, мм", y: "Ачаалал P, кН", type: "both", xr: [0, 12.5], series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Зассан", c: "#16a34a" }, { n: "Шүргэгч", c: "#e11d48" }], lines: [{ x: 2.5, n: "2.5 мм", c: "#f59e0b" }, { x: 5, n: "5.0 мм", c: "#7c3aed" }] },
    cols: ["Нэвтрэлт, мм", "Хугацаа, мин", "Цагираг, хув.", "P, кН", "σ, МПа"],
    view: { pos: [1.0, 6.1, 14.6], target: [0.6, 2.4, -0.2] },
    reset() {
      st = "idle"; tq = 0; pen = 0; P = 0; soaked = false; swell = 0; R = []; nr = 0; res = null; crv = null; pos = "rdy";
      mold.position.set(...RDY); trip.visible = false; sur.forEach((m, i) => (m.visible = i < +X.p.nsur)); drawSoil(); placeRig(); sdg.set(0);
      X.plotClear(); X.result(null); X.step(0); drawBoard();
    },
    onParam(k) {
      if (k === "nsur") sur.forEach((m, i) => (m.visible = i < +X.p.nsur));
      if (k === "soil") drawSoil();
      if (st === "idle" && (R.length || soaked)) { I.reset(); X.clearRows(); }
      drawBoard();
    },
    onAction(k) {
      if (k === "run") start();
      else if (k === "soakonly") { if (st !== "idle") { X.note("Туршилт явагдаж байна", true); return; } if (!X.p.soak) X.setParam("soak", true); if (soaked) { X.note("Дээж аль хэдийн дэвтээгдсэн"); return; } if (R.length) { I.reset(); X.clearRows(); } crv = makeCurve(); st = "toTank"; from = mold.position.clone(); tq = 0; swT = "only"; }
    },
    tick(dt) {
      if (st === "toTank") { tq += dt; const u = clamp(tq / 1.4, 0, 1); mold.position.set(...PATH(from, [TKX, 0.08, TKZ], u)); if (u >= 1) { st = "soak"; tq = 0; trip.visible = true; X.step(1); } }
      else if (st === "soak") {
        tq += dt; const u = clamp(tq / 4.5, 0, 1), hrs = 96 * u, s = soil(); swell = crv.sw * (1 - Math.exp(-hrs / s.tau)) / (1 - Math.exp(-96 / s.tau));
        sdg.set(swell / 100 * 116.4); setL(lblS, `${hrs.toFixed(0)} ц · хавалт ${swell.toFixed(2)} %`);
        if (u >= 1) { soaked = true; drawSoil(); X.note(`96 ц дэвтээлээ: хавалт ${swell.toFixed(2)} % — 15 мин ус гоожуулна`); if (swT === "only") { swT = null; st = "back"; tq = 0; from = mold.position.clone(); trip.visible = false; } else { st = "toFrame"; tq = 0; from = mold.position.clone(); trip.visible = false; } drawBoard(); }
      }
      else if (st === "back") { tq += dt; const u = clamp(tq / 1.4, 0, 1); mold.position.set(...PATH(from, RDY, u)); if (u >= 1) { st = "idle"; pos = "rdy"; } }
      else if (st === "toFrame") { tq += dt; const u = clamp(tq / 1.5, 0, 1); mold.position.set(...PATH(from, framePos(0), u)); if (u >= 1) { st = "seat"; tq = 0; pos = "frm"; X.step(2); } }
      else if (st === "seat") { tq += dt; P = 0.05 * ease(clamp(tq / 0.5, 0, 1)); if (tq >= 0.6) { st = "pen"; tq = 0; P = 0; R = [[0, 0]]; nr = 0; } }
      else if (st === "pen") {
        tq += dt; const tmin = tq / DURP * (12.5 / RATE); pen = Math.min(12.5, tmin * RATE); P = Math.max(0, crv.Pm(pen) * (1 + X.noise(0.004)));
        while (nr < PEN.length && pen >= PEN[nr] - 1e-9) { const d = PEN[nr], div = Math.round(crv.Pm(d) * (1 + X.noise(0.012)) / K), Pk = div * K; R.push([d, Pk]); X.row([d.toFixed(2), +(d / RATE).toFixed(2), String(div), +Pk.toFixed(3), +(Pk / 1.935).toFixed(3)]); nr++; X.step(3); res = analyze(); plot(); drawBoard(); }
        if (pen >= 12.5) { st = "idle"; conclude(); }
      }
      if (pos === "frm" || st === "seat" || st === "pen") placeRig(); else { platen.position.y = 0.6; ringBot.position.y = 0; seg(plunger, 0, 0.7 + 0.1 + H_SP + 0.4, 0, 0, 3.535, 0); pdg.g.position.set(-0.56, 2.578 + 0.4 - pdg.tipY, 0.62); brk.position.set(-0.28, 3.35, 0.3); brk.rotation.y = -0.785; pdg.set(0); rdg.set(0); }
      setL(lblP, st === "pen" || R.length ? `P = ${P.toFixed(2)} кН · ${pen.toFixed(2)} мм` : "P = 0.00 кН");
      if (st !== "soak") setL(lblS, soaked ? `Хавалт ${swell.toFixed(2)} %` : "");
      setS(cons.scr, [`${pen.toFixed(2)} мм   ${P.toFixed(2)} кН   ${RATE} мм/мин`]);
    },
    read() {
      const r = res, s = soil();
      return [["Нэвтрэлт", pen.toFixed(2), "мм"], ["Ачаалал P", P.toFixed(2), "кН"], ["Хэмжих цагираг", K === 0.01 ? "10 кН (0.01 кН/хув.)" : "50 кН (0.05 кН/хув.)"], ["Хавалт", X.p.soak ? swell.toFixed(2) : "—", X.p.soak ? "%" : ""], ["CBR 2.5", nf(r?.c25, 1), r?.c25 != null ? "%" : ""], ["CBR 5.0", nf(r?.c50, 1), r?.c50 != null ? "%" : ""], ["ρd", (s.mdd * X.p.RC / 100).toFixed(3), "г/см³"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ R, soaked, swell, pos }),
    load(s) { if (!s) return; R = Array.isArray(s.R) ? s.R.map((q) => [+q[0], +q[1]]) : []; soaked = !!s.soaked; swell = +s.swell || 0; pos = s.pos === "frm" ? "frm" : "rdy"; pen = R.length ? R[R.length - 1][0] : 0; P = R.length ? R[R.length - 1][1] : 0; st = "idle"; if (pos === "rdy") mold.position.set(...RDY); drawSoil(); res = analyze(); plot(); drawBoard(); },
  };
  drawSoil();
  return I;
};

/* ======================= found — Суурийн даац (штампын туршилт + тооцоо) ======================= */
// Даацын коэффициентүүд: Терцаги (1943), Мейерхоф (1963), EN 1997-1 D хавсралт
function bearing(o) {
  const { c, phi, gam, B, L, Df, Dw, shape } = o, f = phi * D2R, Kp = Math.tan(Math.PI / 4 + f / 2) ** 2, BL = shape === "strip" ? 0 : shape === "circ" ? 1 : B / L;
  // ул дахь үр дүнтэй ачаалал ба γ (УГТ)
  const gw = gam - GAMW, q = Dw >= Df ? gam * Df : gam * Dw + gw * (Df - Dw);
  const gB = Dw <= Df ? gw : Dw >= Df + B ? gam : gw + (Dw - Df) / B * (gam - gw);
  const Nq = Math.exp(Math.PI * Math.tan(f)) * Kp, Nc = phi > 0.01 ? (Nq - 1) / Math.tan(f) : Math.PI + 2;
  const NgM = (Nq - 1) * Math.tan(1.4 * f), NgE = 2 * (Nq - 1) * Math.tan(f);
  const a = Math.exp((0.75 * Math.PI - f / 2) * Math.tan(f)), NqT = a * a / (2 * Math.cos(Math.PI / 4 + f / 2) ** 2), NcT = phi > 0.01 ? (NqT - 1) / Math.tan(f) : 5.7, NgT = 2 * (NqT + 1) * Math.tan(f) / (1 + 0.4 * Math.sin(4 * f));
  // Терцаги: тууз / дөрвөлжин (1.3; 0.4) / дугуй (1.3; 0.3), тэгш өнцөгтөд шугаман интерполяц
  const scT = 1 + 0.3 * BL, sgT = shape === "circ" ? 0.6 : 1 - 0.2 * BL;
  const T1 = { n: "Терцаги", Nc: NcT, Nq: NqT, Ng: NgT, sc: scT, sq: 1, sg: sgT, dc: 1, dq: 1, dg: 1 };
  const big = phi > 10, sM = 1 + 0.1 * Kp * BL, dM = 1 + 0.1 * Math.sqrt(Kp) * Df / B;
  const M1 = { n: "Мейерхоф", Nc, Nq, Ng: NgM, sc: 1 + 0.2 * Kp * BL, sq: big ? sM : 1, sg: big ? sM : 1, dc: 1 + 0.2 * Math.sqrt(Kp) * Df / B, dq: big ? dM : 1, dg: big ? dM : 1 };
  const sqE = 1 + BL * Math.sin(f), E1 = phi > 0.01 ? { n: "EN 1997-1", Nc, Nq, Ng: NgE, sc: (sqE * Nq - 1) / (Nq - 1), sq: sqE, sg: 1 - 0.3 * BL, dc: 1, dq: 1, dg: 1 } : { n: "EN 1997-1", Nc, Nq: 1, Ng: 0, sc: 1 + 0.2 * BL, sq: 1, sg: 1, dc: 1, dq: 1, dg: 1 };
  const qu = (m) => { const t1 = c * m.Nc * m.sc * m.dc, t2 = q * m.Nq * m.sq * m.dq, t3 = 0.5 * gB * B * m.Ng * m.sg * m.dg; return Object.assign(m, { t1, t2, t3, qu: t1 + t2 + t3 }); };
  return { q, gB, Kp, T: qu(T1), M: qu(M1), E: qu(E1) };
}
// Прандтль–Весичийн эвдрэлийн механизм (суурийн ирмэгээс, y доош): {r0, r1, A, C, E, zmax, xmax, pts(спираль)}
function mechanism(B, phi) {
  const f = phi * D2R, al = Math.PI / 4 + f / 2, r0 = (B / 2) / Math.cos(al), psA = Math.PI - al, psC = Math.PI / 4 - f / 2, tf = Math.tan(f);
  const pts = []; let zmax = 0;
  for (let i = 0; i <= 40; i++) { const ps = psA - (psA - psC) * i / 40, r = r0 * Math.exp((psA - ps) * tf); const p = [r * Math.cos(ps), r * Math.sin(ps)]; pts.push(p); zmax = Math.max(zmax, p[1]); }
  const r1 = r0 * Math.exp((psA - psC) * tf), C = [r1 * Math.cos(psC), r1 * Math.sin(psC)], Ex = C[0] + C[1] / Math.tan(psC);
  return { r0, r1, A: [-B / 2, (B / 2) * Math.tan(al)], C, E: [Ex, 0], zmax, xmax: Ex, pts };
}
GE.found = (X) => {
  const SO = {
    gw: { n: "Нягт хайрга-элс (GW)", c: 0, phi: 40, gam: 20, E: 85, nu: 0.25, col: "#a39276", tau: 0.6, ur: 2.1, pl: 2600 },
    sp: { n: "Дунд нягт элс (SP)", c: 0, phi: 33, gam: 18, E: 32, nu: 0.3, col: "#cdb58a", tau: 0.6, ur: 2.6, pl: 1400 },
    cl: { n: "Хатуу пластик шавранцар (CL)", c: 25, phi: 22, gam: 19, E: 18, nu: 0.35, col: "#a97b52", tau: 1.5, ur: 2.4 },
    loess: { n: "Лёссжсон шавранцар", c: 12, phi: 24, gam: 16.5, E: 12, nu: 0.3, col: "#c8a46e", tau: 1.2, ur: 3.2 },
    soft: { n: "Зөөлөн шавар (ус ханасан, φ = 0)", c: 30, phi: 0, gam: 18, E: 6, nu: 0.45, col: "#7f8b8f", tau: 2.0, ur: 2.0 },
  };
  const soil = () => SO[X.p.soil] || SO.sp, S = 2; // штамп: 1 м = 2 нэгж (М 1:5)
  const gA = new T.Group(), gB2 = new T.Group(); X.add(gA); X.add(gB2);
  const soilM = own(X, soil().col, { r: 0.95 }), topM = own(X, "#8a7556", { r: 1 });
  /* ---- 3D A: штампын туршилт (М 1:5) ---- */
  const YG = 3.6, YP = 2.4, PZ = 0.2;
  const bx = (w, h, d, m, x, y, z, p = gA) => { const b = X.box(w, h, d, m); b.position.set(x, y, z); p.add(b); return b; };
  bx(4.8, 3.6, 5.2, soilM, -4.8, 0, -0.4); bx(4.8, 3.6, 5.2, soilM, 4.8, 0, -0.4); bx(4.8, 3.6, 0.4, soilM, 0, 0, -2.8); bx(4.8, 2.4, 4.8, soilM, 0, 0, -0.2);
  bx(4.8, 0.02, 5.2, topM, -4.8, 3.6, -0.4); bx(4.8, 0.02, 5.2, topM, 4.8, 3.6, -0.4); bx(4.8, 0.02, 0.4, topM, 0, 3.6, -2.8);
  const [fcv, fc] = canvas(1440, 360), ftex = ctex(fcv);
  const face = new T.Mesh(new T.PlaneGeometry(14.4, 3.6), new T.MeshStandardMaterial({ map: ftex, roughness: 0.95, transparent: true, alphaTest: 0.5 })); face.position.set(0, 1.8, 2.203); gA.add(face);
  X.tag(face, "Нүхний зүсэлт: хөрсний давхарга (нүхний өргөн ≥ 4D)");
  const plateM = X.cyl(1, 1, 0.05, "#6b7280", { m: 0.75, r: 0.35, seg: 40 }); plateM.position.set(0, YP, PZ); gA.add(plateM); X.tag(plateM, "Хатуу ган штамп (Ø300 / Ø600 мм, 25 мм зузаан)");
  const sandBed = X.cyl(1, 1, 0.012, "#e7d9b0", { seg: 40 }); sandBed.position.set(0, YP - 0.006, PZ); gA.add(sandBed);
  const jack = new T.Group(); gA.add(jack); jack.position.set(0, YP + 0.05, PZ);
  const jb = X.cyl(0.2, 0.2, 0.7, "#1d4ed8", { m: 0.5, r: 0.35 }); jack.add(jb); X.tag(jb, "Гидравлик домкрат 300 кН");
  const ram = X.cyl(0.13, 0.13, 1, "#d1d5db", { m: 0.85, r: 0.2 }); jack.add(ram);
  const upper = new T.Group(); jack.add(upper);
  const cell = X.cyl(0.15, 0.15, 0.24, "#f59e0b", { m: 0.4, r: 0.4 }); upper.add(cell); X.tag(cell, "Хүч хэмжигч (load cell)");
  const seat = X.sphere(0.08, "#e5e7eb", { m: 0.9, r: 0.2 }); seat.position.y = 0.28; upper.add(seat);
  const colm = rod(X, 0.09, "#9aa3ad", { m: 0.8, r: 0.3 }); upper.add(colm);
  const beam = ibeam(X, 11, 0.8, 0.6, "#2f5d8a"); beam.position.set(0, 4.2, PZ); gA.add(beam); X.tag(beam, "Тулгуур ган дам нуруу (HEB 400), кентлиджийн эсрэг хүч");
  [-4.6, 4.6].forEach((x) => {
    for (let l = 0; l < 3; l++) for (let j = 0; j < 2; j++) { const t = l % 2 ? X.box(1.7, 0.2, 0.3, "#8b5a2b", { r: 0.9 }) : X.box(0.3, 0.2, 1.7, "#a0692f", { r: 0.9 }); t.position.set(x + (l % 2 ? 0 : (j ? 0.55 : -0.55)), YG + l * 0.2, PZ + (l % 2 ? (j ? 0.55 : -0.55) : 0)); gA.add(t); }
    [-0.6, 0.6].forEach((dx) => bx(0.3, 0.2, 2.2, "#7c4a1e", x + dx, 5.0, PZ));
    for (let l = 0; l < 3; l++) { const b = X.rbox(2.4, 0.98, 2.0, 0.06, "#a1a1aa", { r: 0.85 }); b.position.set(x, 5.2 + l * 1.0, PZ); gA.add(b); X.tag(b, "Кентлидж — бетон блок 1.2×1.0×0.5 м (≈ 2.4 т)"); }
  });
  // жишиг дам нуруу ба 3 индикатор
  const refs = []; const refM = X.mat("#d4d4d8", { m: 0.7, r: 0.3 });
  const dials3 = [0, 1, 2].map(() => { const d = dial(X, { r: 0.15, rev: 1, stem: 0.25, div: "0.01 мм" }); gA.add(d.g); return d; });
  const hangers = [0, 1, 2].map(() => { const g = new T.Group(); gA.add(g); g.add(rod(X, 0.018, "#9aa3ad", { m: 0.8 })); const a = rod(X, 0.018, "#9aa3ad", { m: 0.8 }); g.add(a); return g; });
  const refG = new T.Group(); gA.add(refG);
  X.tag(refG, "Жишиг дам нуруу — тулгуур нь штампын төвөөс ≥ 1.25 м зайд");
  // гар насос, манометр, хоолой, хянах төхөөрөмж
  const pump = new T.Group(); gA.add(pump); pump.position.set(-6.1, YG, 1.3);
  pump.add(X.box(0.7, 0.18, 0.4, "#b91c1c", { m: 0.3 })); const pc = X.cyl(0.1, 0.1, 0.5, "#dc2626", { m: 0.4 }); pc.position.set(0.15, 0.18, 0); pump.add(pc);
  const lever = new T.Group(); lever.position.set(0.15, 0.68, 0); pump.add(lever); const lv = X.box(0.05, 0.05, 0.05, "#111827"); lever.add(lv); lever.add(seg(rod(X, 0.025, "#111827"), 0, 0, 0, -0.75, 0.3, 0));
  const pg = dial(X, { r: 0.13, rev: 1, stem: 0.05, div: "МПа" }); pg.g.position.set(-0.2, 0.55, 0.05); pump.add(pg.g);
  X.tag(pump, "Гар насос ба манометр");
  gA.add(X.tube([[-6.0, YG + 0.15, 1.3], [-4.0, YG + 0.08, 1.5], [-2.45, YG + 0.04, 1.5], [-1.6, YP + 0.3, 1.0], [-0.22, YP + 0.35, PZ + 0.05]], 0.03, "#111827"));
  const rdo = X.device({ w: 1.3, h: 0.7, d: 0.8, color: "#e9edf3", screen: { w: 1.1, h: 0.42, y: 0.42, bg: "#06140d", px: 300 } }); rdo.g.position.set(-5.9, YG, -1.4); rdo.g.rotation.y = 0.3; gA.add(rdo.g);
  X.tag(rdo.g, "Хүч хэмжигчийн дэлгэц");
  const signA = plate(X, "Талбайн туршилтын загвар · М 1:5", { w: 2.6, size: 50 }); signA.position.set(5.4, 0, 2.95); gA.add(signA);
  const lblA = X.label("", [3.7, 3.75, 2.4], { cls: "big" });
  /* ---- 3D B: суурийн тооцооны зүсэлт ---- */
  const HB = 5.4, ZF = 1.8;
  bx(14, HB, 4.2, soilM, 0, 0, ZF - 2.1, gB2); bx(14, 0.02, 4.2, topM, 0, HB, ZF - 2.1, gB2);
  const [dcv, dc] = canvas(1400, 540), dtex = ctex(dcv);
  const dface = new T.Mesh(new T.PlaneGeometry(14, HB), new T.MeshStandardMaterial({ map: dtex, roughness: 0.9 })); dface.position.set(0, HB / 2, ZF + 0.003); gB2.add(dface);
  X.tag(dface, "Зүсэлт: суурь, УГТ, Прандтль–Весичийн эвдрэлийн механизм (I — идэвхтэй шаантаг, II — радиал шилжилтийн бүс, III — пассив бүс)");
  const colB = X.box(1, 1, 1, "#9ca3af", { r: 0.7 }); gB2.add(colB); X.tag(colB, "Төмөр бетон багана (зүсэлт)");
  const arrB = arrow(X, 1.4, "#dc2626", 0.06); gB2.add(arrB);
  const signB = X.label("", [-5.6, 0.25, ZF + 0.3]); const lblB = X.label("", [0, HB + 2.6, ZF]);
  gB2.visible = false;

  /* ---- тооцоо ---- */
  let pCyc = 0, st = "idle", stepI = -1, tq = 0, sNow = 0, pNow = 0, sStart = 0, sTgt = 0, plan = [], data = [], res = null, failT = -1, pmaxReached = 0, sMaxLoad = 0, sMinUnl = 0, failed = false, lastDraw = -1, drop = 0;
  const D = () => +X.p.D, A = () => Math.PI * D() ** 2 / 4;
  const kAt = () => { const s = soil(); return s.E * 1000 / (0.785 * (1 - s.nu ** 2) * D()); };
  // штампын эвдрэлийн даралт: шаварт ≈ 1.2cN_c + 0.3γ′DN_γ; элс, хайрганд жижиг штампын даац онолоос 3–5 дахин их (масштабын нөлөө,
  // бага хүчдэлийн дилатанс — Де Беер) тул туршлагын утга s.pl (Ø300), ∝ √D, φ′-ийн 1°-д ≈ 12 %, УГТ-д γ′/γ-аар бууруулна
  function pu() { const s = soil(), b = bearing({ c: +X.p.c, phi: +X.p.phi, gam: +X.p.gam, B: D(), L: D(), Df: 0, Dw: Math.max(0, +X.p.Dw - +X.p.Df), shape: "circ" });
    if (s.pl && +X.p.c < 5) return Math.max(40, s.pl * Math.sqrt(D() / 0.3) * Math.exp(0.12 * (+X.p.phi - s.phi)) * b.gB / Math.max(1, +X.p.gam));
    const f = X.p.phi * D2R, Nq = Math.exp(Math.PI * Math.tan(f)) * Math.tan(Math.PI / 4 + f / 2) ** 2, Ng = 2 * (Nq + 1) * Math.tan(f); return Math.max(40, +X.p.c * (X.p.phi > 0.01 ? (Nq - 1) / Math.tan(f) : 5.14) * 1.2 + 0.3 * b.gB * D() * Ng) * (s.phi > 30 ? 1.25 : 1); }
  function sVirgin(p) { const P = pu() / 0.95; return p >= P * 0.995 ? 1e3 : (p / kAt()) / (1 - p / P) * 1000; } // мм
  // DIN 18134: σ_max = 0.5 МПа (Ø300) / 0.25 МПа (Ø600), 8 шат → 50/25/0 % буулгалт → 2-р ачаалал өмнөх сүүлийн шат хүртэл.
  // Хөрс σ_max-аас өмнө эвдрэх бол мөчлөгийг 0.6p_u хүртэл хийж, дараа нь онгон муруйг эвдрэл (s ≥ 0.1D) хүртэл үргэлжлүүлнэ.
  function makePlan() {
    const pm = D() < 0.45 ? 500 : 250, Pu = pu(), pMax = Pu < 1.4 * pm ? Math.min(pm, 0.6 * Pu) : pm, L = [];
    pCyc = pMax;
    for (let i = 1; i <= 8; i++) L.push(["L1", pMax * i / 8]);
    [0.5, 0.25, 0].forEach((f) => L.push(["U", pMax * f]));
    for (let i = 1; i <= 7; i++) L.push(["L2", pMax * i / 8]);
    const ext = Math.min(pm, 1.02 * Pu);
    if (ext > pMax * 1.05) { for (let p = pMax * 1.125; p < ext - pMax / 16; p += pMax / 8) L.push(["L1", p]); L.push(["L1", ext], ["UF", 0]); }
    return L;
  }
  // буулгалт/2-р ачааллын хөшүүн чанар: 1-р ачааллын секант (0.3–0.7σ_max) × E_v2/E_v1 (хөрсний нягтралын төлөв)
  function kurOf() { const p3 = 0.3 * pCyc, p7 = 0.7 * pCyc, ds = (sVirgin(p7) - sVirgin(p3)) / 1000; return (ds > 1e-9 ? 0.4 * pCyc / ds : kAt()) * (soil().ur || 2.5) / 0.9; }
  function targetS(kind, p) {
    if (kind === "L1") return sVirgin(p);
    const kur = kurOf();
    if (kind === "U" || kind === "UF") return Math.max(0, sMaxLoad - (pmaxReached - p) / kur * 1000);
    return sMinUnl + p / (kur * 0.9) * 1000;
  }
  const r3 = (v) => +(+v).toFixed(3);
  function ev(kind) {
    const pm = pCyc, pts = data.filter((d) => d.kind === kind && d.p <= pm * 1.001); if (pts.length < 3 || !(pm > 0)) return null;
    const sAt = (p) => { const P = [[0, kind === "L2" ? sMinUnl : 0], ...pts.map((d) => [d.p, d.s])]; for (let i = 1; i < P.length; i++) if (p <= P[i][0] + 1e-9) return lerp(P[i - 1][1], P[i][1], (p - P[i - 1][0]) / Math.max(1e-9, P[i][0] - P[i - 1][0])); return null; };
    const s3 = sAt(0.3 * pm), s7 = sAt(0.7 * pm); if (s3 == null || s7 == null || !(s7 - s3 > 1e-6)) return null;
    return 0.75 * D() * (0.4 * pm) / ((s7 - s3) / 1000) / 1000; // МПа
  }
  function plateRes() {
    const L1 = data.filter((d) => d.kind === "L1"); if (L1.length < 3) return null;
    const E1 = ev("L1"), E2 = ev("L2"), s = soil();
    let k = null; const P = [[0, 0], ...L1.map((d) => [d.s, d.p])]; for (let i = 1; i < P.length; i++) if (P[i][0] >= 1.25) { k = lerp(P[i - 1][1], P[i][1], (1.25 - P[i - 1][0]) / Math.max(1e-9, P[i][0] - P[i - 1][0])) / 1.25; break; }
    const ks = k ?? (L1[L1.length - 1].p / Math.max(0.01, L1[L1.length - 1].s)); // МН/м³ = кПа/мм
    return { E1, E2, ratio: E1 && E2 ? E2 / E1 : null, k: ks, kExtrap: k == null, Eel: E1 ? E1 / 0.75 * 0.785 * (1 - s.nu ** 2) : null, pmax: pmaxReached, smax: Math.max(0, ...data.map((d) => d.s)), failed };
  }
  function design() {
    const s = soil(), sh = X.p.shape, B = +X.p.B, L = sh === "r2" ? 2 * B : sh === "strip" ? 100 * B : B;
    const b = bearing({ c: +X.p.c, phi: +X.p.phi, gam: +X.p.gam, B, L, Df: +X.p.Df, Dw: +X.p.Dw, shape: sh });
    const m = b[X.p.meth] || b.T, FS = +X.p.FS, qa = m.qu / FS, area = sh === "circ" ? Math.PI * B * B / 4 : sh === "strip" ? B : B * L;
    const pr = res && res.E1 ? res : null, Es = pr && pr.Eel ? pr.Eel : s.E, If = sh === "strip" ? 2.1 : sh === "circ" ? 0.79 : 0.85 + 0.5 * Math.log(L / B);
    const Si = (qa - b.q) * B * (1 - s.nu ** 2) / (Es * 1000) * If * 1000;
    const kB = pr ? (s.phi > 25 ? pr.k * D() / 0.3 * ((B + 0.3) / (2 * B)) ** 2 : pr.k * D() / B) : null;
    return { b, m, FS, qa, Qa: qa * area, area, Si, Es, kB, mech: mechanism(B, +X.p.phi), B, L, sh };
  }
  function drawFaceA() {
    const c = fc, s = soil(), W = 1440, H = 360, k = 100; c.clearRect(0, 0, W, H);
    c.fillStyle = s.col; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 1600; i++) { c.fillStyle = i % 3 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.08)"; c.fillRect((i * 137) % W, (i * 61) % H, 3, 2); }
    // загварын дээд түвшин = ерөнхий ухмалын ёроол (D_f − 0.6 м), нүх нь 0.6 м гүн (М 1:5 → 1.2 дм)
    const z0 = Math.max(0, +X.p.Df - 0.6), tz = 0.3 - z0;
    if (tz > 0.02) { c.fillStyle = "#5b4a35"; c.fillRect(0, 0, W, tz * S * k); c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(0, tz * S * k - 3, W, 3); txt(c, "Ургамлын хөрс", 20, tz * S * k / 2, { f: F(20, 700), c: "#f8fafc" }); }
    else txt(c, `▽ −${z0.toFixed(1)} м: ухмалын ёроол`, 20, 22, { f: F(21, 800), c: "#1f2937", halo: "rgba(255,255,255,.6)" });
    txt(c, s.n, W - 20, 0.6 * S * k + 20, { f: F(24, 800), c: "#1f2937", a: "right", halo: "rgba(255,255,255,.6)" });
    const yw = (+X.p.Dw - (+X.p.Df - 0.6)) * S * k + (YG - 3.6) * k; if (yw > 0 && yw < H) { c.fillStyle = "rgba(40,110,200,.25)"; c.fillRect(0, yw, W, H - yw); c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.setLineDash([12, 8]); c.beginPath(); c.moveTo(0, yw); c.lineTo(W, yw); c.stroke(); c.setLineDash([]); txt(c, "▽ УГТ", 20, yw - 14, { f: F(22, 800), c: "#1d4ed8" }); }
    c.clearRect((7.2 - 2.4) * k, 0, 4.8 * k, (YG - YP) * k);
    txt(c, "Штампын туршилтын нүх (D_f түвшинд)", 7.2 * k, (YG - YP) * k + 24, { f: F(22, 800), c: "#0f172a", a: "center", halo: "rgba(255,255,255,.7)" });
    ftex.needsUpdate = true;
  }
  function drawFaceB(prog = 0) {
    const d = design(), c = dc, s = soil(), W = 1400, H = 540, B = d.B, Df = +X.p.Df, Dw = +X.p.Dw, mc = d.mech, phi = +X.p.phi;
    const needW = B + 2 * mc.xmax + 1.2, needD = Df + mc.zmax + 0.8, sc = Math.min(14 / needW, (HB - 0.25) / Math.max(needD, 0.5)), k = sc * 100;
    const X0 = W / 2, px = (x) => X0 + x * k, py = (z) => z * k;
    c.fillStyle = s.col; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) { c.fillStyle = i % 3 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.08)"; c.fillRect((i * 137) % W, (i * 61) % H, 3, 2); }
    if (Dw * k < H) { c.fillStyle = "rgba(40,110,200,.22)"; c.fillRect(0, py(Dw), W, H - py(Dw)); c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.setLineDash([12, 8]); c.beginPath(); c.moveTo(0, py(Dw)); c.lineTo(W, py(Dw)); c.stroke(); c.setLineDash([]); txt(c, `▽ УГТ ${Dw.toFixed(2)} м`, 16, py(Dw) - 14, { f: F(22, 800), c: "#1d4ed8", halo: "rgba(255,255,255,.7)" }); }
    // ул түвшин ба механизм (2 тал)
    const yb = py(Df), sides = [1, -1];
    c.save(); c.translate(0, prog * 6);
    sides.forEach((sg) => {
      const ox = px(sg * B / 2), P = (p) => [ox + sg * p[0] * k, yb + p[1] * k];
      c.fillStyle = "rgba(220,38,38,.28)"; c.beginPath(); c.moveTo(ox, yb); c.lineTo(...P(mc.A)); c.lineTo(X0, yb); c.closePath(); c.fill();
      c.fillStyle = "rgba(249,115,22,.26)"; c.beginPath(); c.moveTo(ox, yb); mc.pts.forEach((p) => c.lineTo(...P(p))); c.closePath(); c.fill();
      c.strokeStyle = "rgba(124,45,18,.55)"; c.lineWidth = 1.5; for (let i = 0; i <= 40; i += 8) { c.beginPath(); c.moveTo(ox, yb); c.lineTo(...P(mc.pts[i])); c.stroke(); }
      c.fillStyle = "rgba(234,179,8,.30)"; c.beginPath(); c.moveTo(ox, yb); c.lineTo(...P(mc.C)); c.lineTo(...P(mc.E)); c.closePath(); c.fill();
      c.strokeStyle = "#991b1b"; c.lineWidth = 4; c.beginPath(); c.moveTo(X0, yb + (B / 2) * Math.tan(Math.PI / 4 + phi * D2R / 2) * k); mc.pts.forEach((p) => c.lineTo(...P(p))); c.lineTo(...P(mc.E)); c.stroke();
      const lab = (t, p) => txt(c, t, ...P(p), { f: F(26, 900), c: "#7f1d1d", a: "center", halo: "rgba(255,255,255,.75)" });
      lab("II", [mc.pts[20][0] * 0.55, mc.pts[20][1] * 0.55]); lab("III", [(mc.C[0] + mc.E[0]) / 3, mc.C[1] / 3]);
      if (prog > 0) { c.strokeStyle = "#111827"; c.fillStyle = "#111827"; c.lineWidth = 3; const a0 = P([mc.E[0] * 0.7, 0.05]); c.beginPath(); c.moveTo(a0[0], a0[1] + 30); c.lineTo(a0[0] + sg * 24 * prog, a0[1] - 26 * prog); c.stroke(); }
    });
    txt(c, "I", X0, yb + (B / 4) * Math.tan(Math.PI / 4 + phi * D2R / 2) * k + 6, { f: F(26, 900), c: "#7f1d1d", a: "center", halo: "rgba(255,255,255,.75)" });
    c.restore();
    // суурь, багана
    const tf = Math.max(0.4, Math.min(0.8, B * 0.25)), cw = 0.4;
    c.fillStyle = "rgba(255,255,255,.28)"; c.fillRect(px(-B / 2 - 0.3), 0, B * k + 0.6 * k, yb);
    c.fillStyle = "#9ca3af"; c.fillRect(px(-B / 2), yb - tf * k + prog * 6, B * k, tf * k); c.fillRect(px(-cw / 2), prog * 6, cw * k, yb - tf * k);
    c.strokeStyle = "#374151"; c.lineWidth = 2; c.strokeRect(px(-B / 2), yb - tf * k + prog * 6, B * k, tf * k);
    c.strokeStyle = "rgba(55,65,81,.5)"; for (let x = 0; x < B * k; x += 14) { c.beginPath(); c.moveTo(px(-B / 2) + x, yb + prog * 6); c.lineTo(px(-B / 2) + x + 10, yb - tf * k + prog * 6); c.stroke(); }
    c.strokeStyle = "#0f172a"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(0, yb); c.lineTo(W, yb); c.stroke(); c.setLineDash([]);
    txt(c, `q = σ′v(D_f) = ${d.b.q.toFixed(0)} кПа`, px(B / 2 + mc.xmax) - 6, yb - 14, { f: F(20, 700), c: "#0f172a", a: "right", halo: "rgba(255,255,255,.7)" });
    // хэмжээс
    const dim = (x1, y1, x2, y2, t, o = {}) => { c.strokeStyle = "#0f172a"; c.fillStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); txt(c, t, (x1 + x2) / 2 + (o.dx || 0), (y1 + y2) / 2 + (o.dy || 0), { f: F(22, 800), a: o.a || "center", halo: "rgba(255,255,255,.8)" }); };
    dim(px(-B / 2), yb + 18 + tf * 0, px(B / 2), yb + 18, `B = ${B.toFixed(1)} м`, { dy: 18 });
    if (Df > 0.05) dim(px(-B / 2) - 30, 0, px(-B / 2) - 30, yb, `D_f = ${Df.toFixed(1)} м`, { dx: -10, a: "right" });
    txt(c, `z_max ≈ ${(mc.zmax).toFixed(1)} м`, X0 + 10, yb + mc.zmax * k - 12, { f: F(20, 700), c: "#7f1d1d", halo: "rgba(255,255,255,.7)" });
    // масштаб
    const sb = [1, 2, 5, 10, 20].find((v) => v * k > 110) || 20; c.fillStyle = "#0f172a"; c.fillRect(W - 30 - sb * k, H - 34, sb * k, 8); c.fillStyle = "#fff"; c.fillRect(W - 30 - sb * k / 2, H - 32, sb * k / 2, 4); txt(c, `${sb} м`, W - 30 - sb * k / 2, H - 50, { f: F(20, 800), a: "center", halo: "rgba(255,255,255,.8)" });
    dtex.needsUpdate = true;
    // 3D багана, сум
    const cwU = Math.max(0.12, cw * sc), hc = 1.4;
    colB.scale.set(cwU, hc, cwU / 2); colB.position.set(0, HB - prog * 0.06, ZF - cwU / 4);
    arrB.position.set(0, HB + hc - prog * 0.06, ZF - cwU / 4);
    setL(signB, `Зүсэлт · М ≈ 1:${Math.round(10 / sc)}`); setL(lblB, `${d.m.n}: q_ult = ${d.m.qu.toFixed(0)} кПа · q_all = ${d.qa.toFixed(0)} кПа`);
    return d;
  }
  function placePlate() {
    const R = D(), ds = sNow / 1000 * S, yTop = YP + 0.05 - ds;
    plateM.scale.set(R, 1, R); plateM.position.y = YP - ds; sandBed.scale.set(R + 0.03, 1, R + 0.03);
    jack.position.y = yTop; const ramL = 4.2 - (yTop + 0.7) - 0.24 - 0.36 - 0.04; seg(ram, 0, 0.7, 0, 0, 0.7 + Math.max(0.1, ramL * 0.25), 0);
    upper.position.y = 0.7 + Math.max(0.1, ramL * 0.25); seg(colm, 0, 0.36, 0, 0, 4.2 - yTop - upper.position.y, 0);
    const ang = [0, 2 * Math.PI / 3, 4 * Math.PI / 3];
    dials3.forEach((dd, i) => { const a = ang[i], x = Math.sin(a) * R * 0.85, z = PZ + Math.cos(a) * R * 0.85, y = YP + 0.05 - dd.tipY; dd.g.position.set(x, y, z); dd.set(sNow * (1 + 0.03 * Math.cos(a - 0.7)));
      const zr = i === 0 ? PZ + R + 0.35 : PZ - R - 0.35, h = hangers[i]; seg(h.children[0], x, y + 0.13, z, x, YG + 0.32, z); seg(h.children[1], x, YG + 0.32, z, x, YG + 0.32, zr); });
    pg.set(pNow * A() / 1000 / (Math.PI * 0.11 ** 2) / 1000 * 0.25);
  }
  function buildRefs() {
    refG.clear(); const R = D();
    [PZ + R + 0.35, PZ - R - 0.35].forEach((z) => { const b = new T.Mesh(new T.BoxGeometry(7.2, 0.1, 0.1), refM); b.position.set(0, YG + 0.34, z); refG.add(b); [-3.2, 3.2].forEach((x) => { const p = new T.Mesh(new T.BoxGeometry(0.08, 0.3, 0.08), refM); p.position.set(x, YG + 0.15, z); refG.add(p); }); });
  }
  function plotPlate() {
    X.plotSet(0, data.filter((d) => d.kind === "L1").map((d) => [+d.p.toFixed(1), r3(d.s)]));
    X.plotSet(1, data.filter((d, i) => d.kind === "U" || (d.kind === "L1" && data[i + 1]?.kind === "U")).map((d) => [+d.p.toFixed(1), r3(d.s)]));
    X.plotSet(2, data.filter((d, i) => d.kind === "L2" || (d.kind === "U" && data[i + 1]?.kind === "L2")).map((d) => [+d.p.toFixed(1), r3(d.s)]));
    X.plotSet(3, data.filter((d, i) => d.kind === "UF" || data[i + 1]?.kind === "UF").map((d) => [+d.p.toFixed(1), r3(d.s)]));
  }
  function setStage() {
    const pl = X.p.stage === "plate"; gA.visible = pl; gB2.visible = !pl;
    [lblA].forEach((l) => l.show(pl)); [signB, lblB].forEach((l) => l.show(!pl));
    if (pl) { X.chartCfg({ x: "Даралт p, кПа", y: "Суулт s, мм", type: "both", series: [{ n: "1-р ачаалал", c: "#2563eb" }, { n: "Буулгалт", c: "#16a34a" }, { n: "2-р ачаалал", c: "#e11d48" }, { n: "Эцсийн буулгалт", c: "#94a3b8" }], lines: [] }); X.bars(null); plotPlate(); X.view([1.2, 10.2, 15.6], [0, 3.9, 0]); }
    else { X.chartCfg({ x: "Арга", y: "q_ult, кПа", type: "line", series: [{ n: "" }], lines: [] }); X.view([0.4, 7.2, 15.6], [0, 3.3, 0]); updDesign(); }
  }
  function updDesign() {
    const d = drawFaceB(failT >= 0 ? Math.sin(Math.min(1, failT / 1.2) * Math.PI / 2) : 0);
    if (X.p.stage === "design") { X.bars([["Терцаги", +d.b.T.qu.toFixed(0), "#2563eb"], ["Мейерхоф", +d.b.M.qu.toFixed(0), "#7c3aed"], ["EN 1997-1", +d.b.E.qu.toFixed(0), "#16a34a"]]); X.chartCfg({ lines: [{ y: +d.qa.toFixed(0), n: `q_all (${d.m.n}, FS ${d.FS})`, c: "#e11d48" }] }); }
    const m = d.m, sh = { sq: "дөрвөлжин", r2: "тэгш өнцөгт L = 2B", strip: "тууз", circ: "дугуй" }[d.sh];
    X.result(`<b>${m.n}</b> (${sh}, B = ${d.B} м, D<sub>f</sub> = ${X.p.Df} м): N<sub>c</sub> = ${m.Nc.toFixed(1)}, N<sub>q</sub> = ${m.Nq.toFixed(1)}, N<sub>γ</sub> = ${m.Ng.toFixed(1)}; s<sub>c</sub>/s<sub>q</sub>/s<sub>γ</sub> = ${m.sc.toFixed(2)}/${m.sq.toFixed(2)}/${m.sg.toFixed(2)}${m.dc !== 1 || m.dq !== 1 ? `, d<sub>c</sub>/d<sub>q</sub> = ${m.dc.toFixed(2)}/${m.dq.toFixed(2)}` : ""}. ` +
      `q<sub>ult</sub> = ${m.t1.toFixed(0)} + ${m.t2.toFixed(0)} + ${m.t3.toFixed(0)} = <b>${m.qu.toFixed(0)} кПа</b> → q<sub>all</sub> = q<sub>ult</sub>/${d.FS} = <b>${d.qa.toFixed(0)} кПа</b>${d.sh === "strip" ? ` (${d.Qa.toFixed(0)} кН/м)` : `, Q<sub>all</sub> = ${d.Qa.toFixed(0)} кН`}. ` +
      `Агшин зуурын суулт S<sub>i</sub> = Δq·B(1 − ν²)I<sub>f</sub>/E ≈ <b>${Math.max(0, d.Si).toFixed(1)} мм</b> (E = ${nf(d.Es, 1)} МПа${res && res.Eel ? " — штампаас" : ""})${d.kB ? `, k<sub>s</sub>(B) ≈ ${d.kB.toFixed(1)} МН/м³` : ""}.` + (+X.p.Dw < +X.p.Df + d.B ? " УГТ ойр тул γ′-аар тооцов." : "") + (+X.p.phi < 28 && +X.p.phi > 0 && soil().c < 15 ? " Сул хөрсөнд орон нутгийн эвдрэл (Весич) байж болзошгүй." : ""));
    X.step(4); X.step(5); X.step(6);
  }
  function startTest() { if (st !== "idle") { st = "idle"; X.act("go", { on: false, n: "Ачааллын туршилт" }); return; } if (stepI >= plan.length - 1 || failed) resetPlate(); if (stepI < 0) { plan = makePlan(); } st = "run"; X.act("go", { on: true, n: "Түр зогсоох" }); nextStep(); }
  function nextStep() {
    stepI++; if (stepI >= plan.length) { finishPlate(); return; }
    const [kind, p] = plan[stepI]; sStart = sNow; pNow = p; sTgt = targetS(kind, p); tq = 0;
    if (kind === "L1" && sTgt > 0.1 * D() * 1000) { failed = true; sTgt = 0.1 * D() * 1000 * 1.15; }
  }
  function finishPlate() { st = "idle"; X.act("go", { on: false, n: "Ачааллын туршилт" }); res = plateRes(); X.step(3); const r = res; if (!r) return;
    X.result(`Штамп Ø${(D() * 1000).toFixed(0)} мм (σ<sub>max</sub> = ${pCyc.toFixed(0)} кПа): ${r.failed ? `<b>эвдрэл</b> — p ≈ ${r.pmax.toFixed(0)} кПа-д суулт 0.1D-ээс хэтэрлээ. ` : ""}E<sub>v1</sub> = <b>${nf(r.E1, 1)} МПа</b>, E<sub>v2</sub> = <b>${nf(r.E2, 1)} МПа</b>, E<sub>v2</sub>/E<sub>v1</sub> = ${nf(r.ratio, 2)}${r.ratio && soil().pl ? (r.ratio <= 2.3 ? " (нягтрал хангалттай)" : " (&gt; 2.3 — нягтрал хангалтгүй)") : r.ratio ? " (шаварлаг хөрсөнд нягтралын шалгуур хэрэглэхгүй)" : ""}; ` +
      `k = p(1.25 мм)/1.25 мм = <b>${r.k.toFixed(1)} МН/м³</b>${r.kExtrap ? " (суулт 1.25 мм хүрээгүй — секант)" : ""}, E ≈ ${nf(r.Eel, 1)} МПа (ν = ${soil().nu}). Эдгээрийг 2-р үе шатанд суултын тооцоонд ашиглана.`); X.sync(); }
  function resetPlate() { st = "idle"; stepI = -1; tq = 0; sNow = pNow = 0; data = []; res = null; pmaxReached = 0; sMaxLoad = 0; sMinUnl = 0; failed = false; plan = makePlan(); X.plotClear(); if (X.p.stage === "plate") plotPlate(); }

  const I = {
    title: "Суурийн даац: штампын туршилт ба Терцаги / Мейерхоф / EN 1997-1",
    goal: "Талбайд <b>штампын туршилт</b> хийж (ASTM D1194/D1196, DIN 18134, ГОСТ 20276) ачаалал–суултын муруйгаас E<sub>v1</sub>, E<sub>v2</sub>, суурийн <b>k</b> коэффициентийг олох; дараа нь суурийн хэмжээс, гүн, хөрсний c, φ, γ, УГТ-ээс <b>q<sub>ult</sub></b>-ийг гурван аргаар тооцоолж, q<sub>all</sub>, эвдрэлийн механизм, агшин зуурын суултыг үнэлэх.",
    kit: ["Хатуу ган штамп Ø300 / Ø600 мм", "Гидравлик домкрат 300 кН, гар насос, манометр", "Хүч хэмжигч (load cell) ба дэлгэц", "Тулгуур дам нуруу HEB 400, модон дэвсгэр, кентлидж ≈ 14 т", "2 жишиг дам нуруу, 3 индикатор 0.01 мм", "Нүхний ёроолыг тэгшлэх нарийн элс"],
    theory: "<p><b>Штамп:</b> хатуу дугуй штампын суулт s = π/4·(1 − ν²)·pD/E → <b>E = 0.785(1 − ν²)D·Δp/Δs</b>. DIN 18134: <b>E<sub>v</sub> = 1.5·r·Δσ/Δs</b> (0.3–0.7σ<sub>max</sub>), E<sub>v2</sub>/E<sub>v1</sub> ≤ 2.3 бол нягтрал хангалттай. Суурийн коэффициент <b>k = p/s</b> (s = 1.25 мм). Хэмжээний засвар (Терцаги): элс k<sub>B</sub> = k<sub>0.3</sub>((B + 0.3)/2B)², шавар k<sub>B</sub> = k<sub>0.3</sub>·0.3/B. Хөтөлбөр (DIN 18134): Ø300 мм-т σ<sub>max</sub> = 0.5 МПа (Ø600 — 0.25 МПа), 8 шатаар ачаалж 50/25/0 %-д буулгаад 2-р ачааллыг өмнөх сүүлийн шат хүртэл өгнө. Элс, хайрганд жижиг штампын эвдрэлийн даралт Терцагийн онолынхоос 3–5 дахин их (масштабын нөлөө, дилатанс — Де Беер) тул ихэвчлэн эвдрэлд хүрэхгүй; шаварт p<sub>u</sub> ≈ 1.2cN<sub>c</sub> — σ<sub>max</sub>-аас бага бол туршилтыг эвдрэл (s ≥ 0.1D) хүртэл үргэлжлүүлнэ.</p>" +
      "<p><b>Даац:</b> q<sub>ult</sub> = c·N<sub>c</sub>s<sub>c</sub>d<sub>c</sub> + q·N<sub>q</sub>s<sub>q</sub>d<sub>q</sub> + ½γ′B·N<sub>γ</sub>s<sub>γ</sub>d<sub>γ</sub>, q = γD<sub>f</sub>. N<sub>q</sub> = e<sup>π tgφ</sup>tg²(45° + φ/2), N<sub>c</sub> = (N<sub>q</sub> − 1)ctgφ (φ = 0: 5.14). N<sub>γ</sub>: Мейерхоф (N<sub>q</sub> − 1)tg(1.4φ), EN 1997-1 2(N<sub>q</sub> − 1)tgφ. Терцаги: N<sub>q</sub> = a²/(2cos²(45° + φ/2)), a = e<sup>(3π/4 − φ/2)tgφ</sup>; дөрвөлжин 1.3cN<sub>c</sub> + qN<sub>q</sub> + 0.4γBN<sub>γ</sub>.</p>" +
      "<p><b>Хэлбэр/гүн</b> (Мейерхоф): s<sub>c</sub> = 1 + 0.2K<sub>p</sub>B/L, s<sub>q</sub> = s<sub>γ</sub> = 1 + 0.1K<sub>p</sub>B/L, d<sub>c</sub> = 1 + 0.2√K<sub>p</sub>D<sub>f</sub>/B, d<sub>q</sub> = d<sub>γ</sub> = 1 + 0.1√K<sub>p</sub>D<sub>f</sub>/B. EN 1997-1: s<sub>q</sub> = 1 + (B/L)sinφ, s<sub>γ</sub> = 1 − 0.3B/L. <b>УГТ</b>: ул дээр бол q ба γ-д γ′ = γ − γ<sub>w</sub>, D<sub>f</sub> … D<sub>f</sub> + B хооронд γ-г интерполяц. q<sub>all</sub> = q<sub>ult</sub>/FS (FS = 2.5–3).</p>" +
      "<p><b>Механизм</b> (Прандтль–Весич): I — идэвхтэй шаантаг (45° + φ/2), II — логарифм спираль r = r₀e<sup>θ tgφ</sup>, III — Ранкины пассив бүс (45° − φ/2). <b>Суулт:</b> S<sub>i</sub> = Δq·B(1 − ν²)I<sub>f</sub>/E.</p>",
    safety: "Кентлиджийн жин хамгийн их туршилтын ачааллаас ≥ 20 % их байна. Ачаалж байх үед дам нурууны доор зогсохгүй, индикаторыг уншихдаа нүхэнд орохгүй — дуран/камер ашиглана. Гидравлик хоолойн холбоосыг шалгаж, манометрийн хязгаараас хэтрүүлэхгүй.",
    steps: ["Суурийн улын түвшинд нүх ухаж (өргөн ≥ 4D), штампыг нимгэн элсэн дэвсгэр дээр тэгш суулгана (бэлэн)", "Домкрат, хүч хэмжигч, тулгуур дам нуруу, жишиг дам нуруу ба 3 индикаторыг угсарна (бэлэн)", "Ачааллыг 8 шатаар өгч, шат бүрт суулт тогтворжтол (≤ 0.02 мм/мин) барина", "Буулгаж, дахин ачаалж E<sub>v1</sub>, E<sub>v2</sub>, k-г тодорхойлно", "Суурийн хэмжээс, D<sub>f</sub>, хөрсний c, φ, γ, УГТ-ийг оруулна (2-р үе шат)", "Терцаги / Мейерхоф / EN 1997-1-ээр q<sub>ult</sub>, FS-ээр q<sub>all</sub>-ийг олно", "Эвдрэлийн механизм ба агшин зуурын суултыг шинжилнэ"],
    params: [
      { k: "stage", n: "Үе шат", opts: [["plate", "1. Штампын туршилт (талбай)"], ["design", "2. Суурийн даацын тооцоо"]], v: "plate" },
      { k: "soil", n: "Хөрс (c, φ, γ, E-ийг тохируулна)", opts: Object.entries(SO).map(([k, v]) => [k, v.n]), v: "sp" },
      { k: "D", n: "Штампын диаметр", opts: [["0.3", "Ø300 мм"], ["0.6", "Ø600 мм"]], v: "0.3" },
      { k: "shape", n: "Суурийн хэлбэр", opts: [["sq", "Дөрвөлжин (L = B)"], ["r2", "Тэгш өнцөгт (L = 2B)"], ["strip", "Тууз (L ≫ B)"], ["circ", "Дугуй"]], v: "sq" },
      { k: "B", n: "Суурийн өргөн B", u: "м", min: 0.6, max: 4, step: 0.1, v: 2 },
      { k: "Df", n: "Суулгах гүн D_f", u: "м", min: 0, max: 3, step: 0.1, v: 1.5 },
      { k: "c", n: "Наалдац c′", u: "кПа", min: 0, max: 60, step: 1, v: 0 },
      { k: "phi", n: "Дотоод үрэлтийн өнцөг φ′", u: "°", min: 0, max: 45, step: 1, v: 33 },
      { k: "gam", n: "Эзлэхүүн жин γ", u: "кН/м³", min: 15, max: 22, step: 0.5, v: 18 },
      { k: "Dw", n: "Гүний усны түвшин (гадаргаас)", u: "м", min: 0, max: 10, step: 0.25, v: 6 },
      { k: "FS", n: "Аюулгүйн коэффициент FS", u: "", min: 2, max: 4, step: 0.5, v: 3 },
      { k: "meth", n: "Тооцооны арга", opts: [["T", "Терцаги (1943)"], ["M", "Мейерхоф (1963)"], ["E", "EN 1997-1, D хавсралт"]], v: "M" },
    ],
    actions: [{ k: "go", n: "Ачааллын туршилт", pri: true, icon: "play" }, { k: "fail", n: "Эвдрэлийг дүрслэх", icon: "zap" }],
    chart: { x: "Даралт p, кПа", y: "Суулт s, мм", type: "both", series: [{ n: "1-р ачаалал", c: "#2563eb" }, { n: "Буулгалт", c: "#16a34a" }, { n: "2-р ачаалал", c: "#e11d48" }, { n: "Эцсийн буулгалт", c: "#94a3b8" }] },
    cols: ["Шат", "p, кПа", "P, кН", "s₁, мм", "s₂, мм", "s₃, мм", "s̄, мм"],
    view: { pos: [1.2, 10.2, 15.6], target: [0, 3.9, 0] },
    reset() {
      soilM.color.copy(X.col(soil().col)); buildRefs(); resetPlate(); failT = -1; drawFaceA(); X.result(null); X.step(0); X.step(1); placePlate(); setStage();
    },
    onParam(k) {
      if (k === "soil") { const s = soil(); X.setParam("c", s.c); X.setParam("phi", s.phi); X.setParam("gam", s.gam); soilM.color.copy(X.col(s.col)); drawFaceA(); resetPlate(); X.clearRows(); X.result(null); }
      if (k === "D") { buildRefs(); resetPlate(); X.clearRows(); placePlate(); }
      if (k === "c" || k === "phi" || k === "gam" || k === "Dw" || k === "Df") { if (st === "idle" && stepI >= 0 && X.p.stage === "plate") { resetPlate(); X.clearRows(); } drawFaceA(); }
      if (k === "stage") setStage();
      if (X.p.stage === "design") updDesign();
    },
    onAction(k) {
      if (k === "go") { if (X.p.stage !== "plate") { X.setParam("stage", "plate"); setStage(); } startTest(); }
      else if (k === "fail") { if (X.p.stage !== "design") { X.setParam("stage", "design"); setStage(); } failT = 0; }
    },
    tick(dt) {
      if (st === "run") {
        tq += dt; const [kind, p] = plan[stepI], tau = soil().tau * 0.3, u = 1 - Math.exp(-tq / tau);
        sNow = sStart + (sTgt - sStart) * u + (failed && kind === "L1" ? tq * 2 : 0);
        lever.rotation.z = kind === "U" || kind === "UF" ? 0 : Math.sin(tq * 14) * 0.35;
        if (tq > 1.25) {
          const ang = [0, 2 * Math.PI / 3, 4 * Math.PI / 3], sr = ang.map((a) => Math.max(0, sNow * (1 + 0.03 * Math.cos(a - 0.7)) + X.noise(0.008))), sm = (sr[0] + sr[1] + sr[2]) / 3;
          data.push({ kind, p, s: sm }); if (kind === "L1") { pmaxReached = Math.max(pmaxReached, p); sMaxLoad = sm; } if (kind === "U") sMinUnl = sm;
          X.row([kind === "L1" ? `1-${data.filter((q) => q.kind === "L1").length}` : kind === "L2" ? `2-${data.filter((q) => q.kind === "L2").length}` : "Буулг.", p.toFixed(1), (p * A()).toFixed(2), +sr[0].toFixed(2), +sr[1].toFixed(2), +sr[2].toFixed(2), +sm.toFixed(2)]);
          X.step(2); plotPlate();
          if (failed && kind === "L1") { X.note("Суулт 0.1D-ээс хэтэрлээ — эвдрэл, туршилтыг зогсоов", true); plan = plan.slice(0, stepI + 1).concat([["UF", 0]]); sMaxLoad = sm; }
          nextStep();
        }
      } else lever.rotation.z *= 0.9;
      if (failT >= 0) { failT += dt; if (Math.floor(failT * 10) !== lastDraw) { lastDraw = Math.floor(failT * 10); updDesign(); } if (failT > 2.4) { failT = -1; lastDraw = -1; updDesign(); } }
      placePlate();
      setL(lblA, `p = ${pNow.toFixed(0)} кПа · P = ${(pNow * A()).toFixed(1)} кН · s = ${sNow.toFixed(2)} мм`);
      setS(rdo.scr, [`${(pNow * A()).toFixed(1)} кН`, `${pNow.toFixed(0)} кПа`]);
    },
    read() {
      const d = X.p.stage === "design" ? design() : null, r = res;
      if (d) return [["q_ult (Терцаги)", d.b.T.qu.toFixed(0), "кПа"], ["q_ult (Мейерхоф)", d.b.M.qu.toFixed(0), "кПа"], ["q_ult (EN 1997-1)", d.b.E.qu.toFixed(0), "кПа"], ["q_all", d.qa.toFixed(0), "кПа"], [d.sh === "strip" ? "Q_all (1 м)" : "Q_all", d.Qa.toFixed(0), d.sh === "strip" ? "кН/м" : "кН"], ["S_i", Math.max(0, d.Si).toFixed(1), "мм"], ["Механизмын гүн", d.mech.zmax.toFixed(1), "м"]];
      return [["Даралт p", pNow.toFixed(0), "кПа"], ["Хүч P", (pNow * A()).toFixed(1), "кН"], ["Дундаж суулт", sNow.toFixed(2), "мм"], ["Шат", stepI >= 0 ? `${Math.min(stepI + 1, plan.length)}/${plan.length}` : "—"], ["E_v1", nf(r?.E1, 1), r?.E1 ? "МПа" : ""], ["E_v2", nf(r?.E2, 1), r?.E2 ? "МПа" : ""], ["k", r ? r.k.toFixed(1) : "—", r ? "МН/м³" : ""]];
    },
    busy: () => st !== "idle" || failT >= 0,
    snap: () => ({ data, pmaxReached, sMaxLoad, sMinUnl, failed, stepI, done: !!res }),
    load(s) { if (!s || !Array.isArray(s.data)) return; data = s.data.map((d) => ({ kind: d.kind, p: +d.p, s: +d.s })); pmaxReached = +s.pmaxReached || 0; sMaxLoad = +s.sMaxLoad || 0; sMinUnl = +s.sMinUnl || 0; failed = !!s.failed; stepI = s.stepI ?? -1; st = "idle"; plan = makePlan(); const l = data[data.length - 1]; sNow = l ? l.s : 0; pNow = l ? l.p : 0; res = s.done ? plateRes() : null; if (X.p.stage === "plate") plotPlate(); else updDesign(); },
  };
  return I;
};

/* ======================= slope — Налуугийн тогтворжилт ======================= */
// хугархай шугамын y(x) (P — x-ээр эрэмбэлсэн цэгүүд)
function polyY(P, x) {
  if (x <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const a = P[i - 1], b = P[i], d = b[0] - a[0]; return d > 1e-9 ? a[1] + (b[1] - a[1]) * (x - a[0]) / d : b[1]; }
  return P[P.length - 1][1];
}
const FSPAL = [[0.8, "#7f1d1d"], [1.0, "#dc2626"], [1.2, "#f97316"], [1.4, "#eab308"], [1.6, "#84cc16"], [2.2, "#15803d"]];
const fsHex = (fs) => { if (!Number.isFinite(fs)) return "#64748b"; if (fs <= FSPAL[0][0]) return FSPAL[0][1]; for (let i = 1; i < FSPAL.length; i++) if (fs <= FSPAL[i][0]) return mix(FSPAL[i - 1][1], FSPAL[i][1], (fs - FSPAL[i - 1][0]) / (FSPAL[i][0] - FSPAL[i - 1][0])); return FSPAL[FSPAL.length - 1][1]; };
// налуугийн геометр (м): хөл x = 0, y = 0, налуу баруун тийш өгсөнө; хатуу давхарга y = −Dh
function slopeGeo(H, beta, fix) {
  const bt = (fix === "flat" ? Math.min(beta, R2D * Math.atan(1 / 2.5)) : beta) * D2R, m = 1 / Math.tan(bt), berm = fix === "berm" || fix === "bd", wB = berm ? Math.max(3, 0.3 * H) : 0;
  const G = [[-1e5, 0], [0, 0]];
  if (berm) G.push([0.5 * H * m, 0.5 * H], [0.5 * H * m + wB, 0.5 * H], [H * m + wB, H]); else G.push([H * m, H]);
  G.push([1e5, H]);
  return { H, bt, m, wB, berm, G, xTop: G[G.length - 2][0], Dh: 0.5 * H, yBot: -0.68 * H, drain: fix === "drain" || fix === "bd", fix };
}
// нүх сүвний даралтын загвар: пьезометрийн шугам (хөлөөс оройн ард h_w хүртэл) эсвэл r_u
function slopeWater(g, o) {
  if (o.water === "ru") return { ru: o.ru * (g.drain ? 0.45 : 1) };
  if (o.water !== "wt") return null;
  const hw = clamp(o.hw / 100, 0, 1) * g.H * (g.drain ? 0.4 : 1);
  return { P: [[-1e5, 0], [0, 0], [g.xTop + 0.5 * g.H, hw], [1e5, hw]], hw };
}
const SB = { A: new Float64Array(64), S: new Float64Array(64), C: new Float64Array(64) };
// дугуй гулсалт: Феллениус ба Бишопын хялбаршуулсан арга (давталт). full — зүсмэл бүрийн өгөгдөл, давталтын түүх
function slipFS(g, w, o, xc, yc, R, n, full) {
  if (!(R > 0.1) || yc - R < -g.Dh - 1e-6) return null;
  const G = g.G, M = 120, x0 = xc - R, dx = 2 * R / M;
  const dAt = (x) => polyY(G, x) - (yc - Math.sqrt(Math.max(0, R * R - (x - xc) * (x - xc))));
  let inS = false, ia = 0, acc = 0, bA = -1, bB = -1, bAcc = 0;
  for (let i = 0; i <= M; i++) { const d = dAt(x0 + i * dx);
    if (d > 0) { if (!inS) { inS = true; ia = i; acc = 0; } acc += d; }
    else if (inS) { inS = false; if (acc > bAcc) { bAcc = acc; bA = ia; bB = i; } } }
  if (inS && acc > bAcc) { bAcc = acc; bA = ia; bB = M + 1; }
  if (bA < 0) return null;
  const bis = (lo, hi) => { const pl = dAt(lo) > 0; for (let j = 0; j < 22; j++) { const m = (lo + hi) / 2; if ((dAt(m) > 0) === pl) lo = m; else hi = m; } return (lo + hi) / 2; };
  const xa = bA === 0 ? x0 : bis(x0 + (bA - 1) * dx, x0 + bA * dx), xb = bB > M ? xc + R : bis(x0 + (bB - 1) * dx, x0 + bB * dx);
  if (xb - xa < 0.25 * g.H) return null;
  n = clamp(n | 0, 4, 60);
  const b = (xb - xa) / n, tp = Math.tan(clamp(o.phi, 0, 60) * D2R), kh = o.eq ? 0.1 : 0, S = full ? [] : null, q1 = g.xTop + 1, q2 = g.xTop + 9;
  let Ds = 0, NF = 0;
  for (let i = 0; i < n; i++) {
    const x = xa + (i + 0.5) * b, s = clamp((x - xc) / R, -0.995, 0.995), ca = Math.sqrt(1 - s * s), yb = yc - R * ca, yt = polyY(G, x), h = Math.max(0, yt - yb);
    const Wt = o.gam * b * h + (o.q > 0 && x > q1 && x < q2 ? o.q * b : 0);
    const u = !w ? 0 : w.ru != null ? w.ru * o.gam * h : GAMW * Math.max(0, Math.min(polyY(w.P, x), yt) - yb);
    const l = b / ca, ym = yb + h / 2, dr = Wt * s + kh * Wt * (yc - ym) / R;
    Ds += dr; NF += o.c * l + Math.max(0, Wt * ca - kh * Wt * s - u * l) * tp;
    SB.A[i] = o.c * b + Math.max(0, Wt - u * b) * tp; SB.S[i] = s; SB.C[i] = ca;
    if (S) S.push({ x, b, h, yb, yt, s, W: Wt, u, dr, T: 0 });
  }
  if (!(Ds > 1e-6)) return null;
  const FSf = NF / Ds, hist = full ? [FSf] : null;
  let F = Math.max(0.05, FSf), it = 0;
  while (it < 60) { let num = 0; for (let i = 0; i < n; i++) num += SB.A[i] / Math.max(0.15, SB.C[i] + SB.S[i] * tp / F); const Fn = Math.max(0.01, num / Ds); it++; if (hist) hist.push(Fn); const d = Math.abs(Fn - F); F = Fn; if (d < 1e-4) break; }
  if (S) S.forEach((q, i) => (q.T = SB.A[i] / Math.max(0.15, SB.C[i] + SB.S[i] * tp / F)));
  return { xc, yc, R, xa, xb, FSf, FS: F, it, hist, S, n };
}
// төв бүрт: хөлөөр дайрах тойрог ба гүний шүргэгч түвшнүүдийн радиус
function slipRadii(g, xc, yc) { const r = [Math.hypot(xc, yc)]; for (let j = 0; j < 7; j++) r.push(yc - (-g.Dh + (0.75 * g.H + g.Dh) * j / 6)); return r; }
function slipBest(g, w, o, xc, yc, n) { let best = null, mf = Infinity; for (const R of slipRadii(g, xc, yc)) { const r = slipFS(g, w, o, xc, yc, R, n, false); if (!r) continue; if (!best || r.FS < best.FS) best = r; if (r.FSf < mf) mf = r.FSf; } if (best) best.mf = mf; return best; }
function slipGrid(g, nx, ny) { const H = g.H, x0 = -0.2 * H, x1 = g.xTop + 0.15 * H, y0 = 1.04 * H, y1 = 2.1 * H + 0.2 * g.xTop, P = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) P.push([lerp(x0, x1, i / (nx - 1)), lerp(y0, y1, j / (ny - 1))]); return { P, dx: (x1 - x0) / (nx - 1), dy: (y1 - y0) / (ny - 1), x0, x1, y0, y1 }; }
function slipRefine(g, w, o, best, dx, dy, n, lv, cb) {
  for (let l = 0; l < lv; l++) { dx /= 2; dy /= 2; let moved = true, guard = 0;
    while (moved && guard++ < 6) { moved = false; const bx = best.xc, by = best.yc;
      for (let a = -1; a <= 1; a++) for (let b2 = -1; b2 <= 1; b2++) { if (!a && !b2) continue; const yy = by + b2 * dy; if (yy < g.H) continue; const r = slipBest(g, w, o, bx + a * dx, yy, n); if (!r) continue; cb?.(r); if (r.FS < best.FS - 1e-6) { best = r; moved = true; } } } }
  const R0 = best.R; for (let j = -6; j <= 6; j++) { if (!j) continue; const r = slipFS(g, w, o, best.xc, best.yc, R0 * (1 + j * 0.02), n, false); if (r && r.FS < best.FS) best = r; }
  return best;
}
function slipSearch(g, w, o, nx, ny, n, lv = 3) {
  const gr = slipGrid(g, nx, ny); let best = null, mf = Infinity;
  const vals = gr.P.map(([x, y]) => { const r = slipBest(g, w, o, x, y, n); if (r) { if (!best || r.FS < best.FS) best = r; mf = Math.min(mf, r.mf); } return r ? r.FS : null; });
  if (best) best = slipRefine(g, w, o, best, gr.dx, gr.dy, n, lv, (r) => (mf = Math.min(mf, r.mf)));
  return { crit: best, mf: Number.isFinite(mf) ? mf : null, vals, gr };
}
// InstancedMesh-ээр зурсан зузаан шугам (XY хавтгайд): set([[x,y]|null,…], z) — кадр бүрд объект үүсгэхгүй
function pline(X, n, r, hex) {
  const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), basic(X, { c: hex }), n); im.frustumCulled = false; im.renderOrder = 5; im.raycast = () => {};
  const o = new T.Object3D(), Z = new T.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < n; i++) im.setMatrixAt(i, Z);
  return { mesh: im,
    set(pts, z) { let i = 0; for (let j = 1; j < pts.length && i < n; j++) { const a = pts[j - 1], b = pts[j]; if (!a || !b) continue; const dx = b[0] - a[0], dy = b[1] - a[1], L2 = Math.hypot(dx, dy); if (L2 < 1e-5) continue;
      o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z); o.rotation.set(0, 0, Math.atan2(dy, dx)); o.scale.set(L2 + r * 0.9, r, r); o.updateMatrix(); im.setMatrixAt(i++, o.matrix); }
      for (; i < n; i++) im.setMatrixAt(i, Z); im.instanceMatrix.needsUpdate = true; },
    hide() { for (let i = 0; i < n; i++) im.setMatrixAt(i, Z); im.instanceMatrix.needsUpdate = true; } };
}
GE.slope = (X) => {
  const SO = {
    emb: { n: "Нягтруулсан шавранцар далан (авто зам)", c: 15, phi: 28, gam: 19.5, col: "#b08a5e" },
    sand: { n: "Элсэн далан (SP), наалдацгүй", c: 0, phi: 34, gam: 18.5, col: "#cdb58a" },
    loess: { n: "Лёссжсон шавранцар — ухмал налуу (УБ)", c: 20, phi: 24, gam: 16.5, col: "#c8a46e" },
    soft: { n: "Зөөлөн шавар (ус ханасан, φ′ бага)", c: 22, phi: 8, gam: 17.5, col: "#7f8b8f" },
    grav: { n: "Хайрга-чулуулаг дүүргэлт", c: 3, phi: 40, gam: 21, col: "#a39276" },
  };
  const soil = () => SO[X.p.soil] || SO.emb;
  const FIXN = { none: "Анхны", berm: "Бэрм", drain: "Дрен", flat: "1:2.5", bd: "Бэрм+дрен" };
  const ZF = 1.75, DZ = 3.9, NX = 9, NY = 7;
  const opts = () => ({ H: +X.p.H, beta: +X.p.beta, fix: X.p.fix, c: +X.p.c, phi: +X.p.phi, gam: +X.p.gam, water: X.p.water, hw: +X.p.hw, ru: +X.p.ru, q: +X.p.q, eq: !!X.p.eq, n: clamp(Math.round(+X.p.ns || 20), 6, 40) });
  const reqFS = () => (X.p.eq ? 1.1 : 1.5);
  let g = slopeGeo(10, 34, "none"), k = 0.2, xc0 = 0, xL = -20, xR = 40, gr = slipGrid(g, NX, NY), trial = null, trialC = 0, crit = null, critMF = null, vals = [], srch = null, curve = null, curveT = -1, chartMode = "curve", fixRes = null, fail = null, normGeo = null, remGeo = null;
  const U = (x, y) => [(x - xc0) * k, (y - g.yBot) * k];

  /* ---- 3D: зүсэлтийн блок (ExtrudeGeometry, нүүрэнд канвас) ---- */
  const [fcv, fc] = canvas(1400, 700), ftex = ctex(fcv); ftex.repeat.set(1 / 14, 1 / 7); ftex.offset.set(0.5, 0);
  const faceM = new T.MeshStandardMaterial({ map: ftex, roughness: 0.95 }), sideM = own(X, "#8d6e4c", { r: 1 });
  const blk = new T.Mesh(new T.BufferGeometry(), [faceM, sideM]); X.add(blk); blk.receiveShadow = true;
  X.tag(blk, "Налуугийн зүсэлт (масштабтай загвар): хөрс, гүний ус, гулсалтын тойрог ба зүсмэлүүд");
  const piv = new T.Group(); X.add(piv); const mass = new T.Mesh(new T.BufferGeometry(), [faceM, sideM]); mass.visible = false; piv.add(mass);
  X.tag(mass, "Гулсах масс");
  // тойргийн төвүүдийн тор
  const sg = new T.SphereGeometry(0.075, 12, 8), PC = FSPAL.map((p) => [p[0], X.col(p[1])]), grey = X.col("#94a3b8");
  const balls = []; for (let i = 0; i < NX * NY; i++) { const m = new T.Mesh(sg, new T.MeshBasicMaterial({ color: grey.clone(), toneMapped: false })); m.userData.ci = i; X.add(m); X.tag(m, "Тойргийн төв — дарж туршилтын тойрог болгоно", (ob) => pickC(ob.userData.ci)); balls.push(m); }
  function setFsCol(c, fs) { if (!Number.isFinite(fs)) { c.copy(grey); return; } if (fs <= PC[0][0]) { c.copy(PC[0][1]); return; } for (let i = 1; i < PC.length; i++) if (fs <= PC[i][0]) { c.copy(PC[i - 1][1]).lerp(PC[i][1], (fs - PC[i - 1][0]) / (PC[i][0] - PC[i - 1][0])); return; } c.copy(PC[PC.length - 1][1]); }
  const critBall = X.add(new T.Mesh(new T.SphereGeometry(0.13, 16, 12), basic(X, { c: "#dc2626" }))); critBall.visible = false; X.tag(critBall, "Критик тойргийн төв (FS хамгийн бага)");
  const trialBall = X.add(new T.Mesh(new T.SphereGeometry(0.11, 16, 12), basic(X, { c: "#1e3a8a" }))); trialBall.visible = false; X.tag(trialBall, "Туршилтын тойргийн төв");
  const plT = pline(X, 64, 0.035, "#1e3a8a"), plC = pline(X, 64, 0.05, "#dc2626"); X.add(plT.mesh); X.add(plC.mesh);
  // замын ачаалал (машин), мод, дрений амсар — метрээр барьж k-аар масштаблана
  const truck = new T.Group(); X.add(truck);
  { const body = X.box(2.5, 1.7, 5.2, "#f59e0b", { r: 0.5 }); body.position.set(0, 0.8, -0.9); truck.add(body);
    const cab = X.box(2.5, 2.0, 1.9, "#e5e7eb", { r: 0.4 }); cab.position.set(0, 0.8, 2.6); truck.add(cab);
    const win = X.box(2.3, 0.7, 0.05, "#1e3a5f", { r: 0.2 }); win.position.set(0, 2.0, 3.56); truck.add(win);
    const ch = X.box(2.2, 0.35, 7.4, "#1f2937"); ch.position.set(0, 0.5, 0.25); truck.add(ch);
    const wg = new T.CylinderGeometry(0.5, 0.5, 0.42, 16), wm = X.mat("#111827", { r: 0.8 });
    [-2.6, -1.4, 2.6].forEach((z) => [-1.0, 1.0].forEach((x) => { const wh = new T.Mesh(wg, wm); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.5, z); truck.add(wh); })); }
  X.tag(truck, "Замын хөдөлгөөний ачаалал q (оройн тавцан дээр)");
  const trees = [0, 1, 2, 3].map(() => { const t = new T.Group(); t.add(X.cyl(0.18, 0.24, 1.4, "#713f12")); const c1 = X.cyl(0, 1.4, 3.4, "#166534", { flat: true }); c1.position.y = 1.1; t.add(c1); const c2 = X.cyl(0, 1.0, 2.4, "#15803d", { flat: true }); c2.position.y = 2.8; t.add(c2); X.add(t); return t; });
  const drains = [0, 1, 2].map(() => { const d = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.34, 12), X.mat("#e5e7eb", { m: 0.3, r: 0.4 })); d.rotation.z = Math.PI / 2; X.add(d); X.tag(d, "Хэвтээ дрений амсар (перфорацтай PVC хоолой)"); return d; });
  const pC = [0, 0, 0], pT = [0, 0, 0], pG = [0, 0, 0];
  const lblC = X.label("", pC, { cls: "big" }), lblT = X.label("", pT), lblG = X.label("", pG);
  const ov = X.overlay({ title: "Зүсмэлийн хүч ба Бишопын давталт", w: 300, h: 214 });

  /* ---- геометрийн туслахууд ---- */
  function groundPts(x1, x2) { const out = [[x1, polyY(g.G, x1)]]; for (const p of g.G) if (p[0] > x1 + 1e-9 && p[0] < x2 - 1e-9) out.push(p); out.push([x2, polyY(g.G, x2)]); return out; }
  const blockPts = () => [[xL, g.yBot], [xR, g.yBot], ...groundPts(xL, xR).reverse()];
  function extr(pts) { const sh = new T.Shape(); pts.forEach(([x, y], i) => { const [u, v] = U(x, y); if (i) sh.lineTo(u, v); else sh.moveTo(u, v); }); const geo = new T.ExtrudeGeometry(sh, { depth: DZ, bevelEnabled: false, curveSegments: 1 }); geo.translate(0, 0, ZF - DZ); return geo; }
  function arcPts(c, N = 40) { const ya = c.yc - Math.sqrt(Math.max(0, c.R * c.R - (c.xa - c.xc) ** 2)), yb = c.yc - Math.sqrt(Math.max(0, c.R * c.R - (c.xb - c.xc) ** 2)); let t0 = Math.atan2(ya - c.yc, c.xa - c.xc); const t1 = Math.atan2(yb - c.yc, c.xb - c.xc); if (t0 > 0) t0 -= TAU; const out = []; for (let i = 0; i <= N; i++) { const t = lerp(t0, t1, i / N); out.push([c.xc + c.R * Math.cos(t), c.yc + c.R * Math.sin(t)]); } out[0] = [c.xa, polyY(g.G, c.xa)]; out[N] = [c.xb, polyY(g.G, c.xb)]; return out; }
  function circPts(c) { const ctr = U(c.xc, c.yc), ar = arcPts(c, 44).map(([x, y]) => (x < xL || x > xR ? null : U(x, y))); return [ctr, ar[0], ...ar, ar[ar.length - 1], ctr]; }
  function xFace(y) { const G = g.G; for (let i = 1; i < G.length; i++) { const a = G[i - 1], b = G[i]; if (b[1] > a[1] + 1e-9 && y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 0; }

  /* ---- нүүрний канвас ---- */
  function drawFace() {
    const c = fc, s = soil(), o = opts(), w = slopeWater(g, o), H = g.H, PX = 100 * k;
    const P = (x, y) => { const [u, v] = U(x, y); return [(u + 7) * 100, 700 - v * 100]; };
    const path = (pts) => { c.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); };
    c.clearRect(0, 0, 1400, 700);
    c.save(); path(blockPts()); c.closePath(); c.clip();
    c.fillStyle = s.col; c.fillRect(0, 0, 1400, 700);
    for (let i = 0; i < 2400; i++) { c.fillStyle = i % 3 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.09)"; c.fillRect((i * 137) % 1400, (i * 61) % 700, 3, 2); }
    if (X.p.soil === "grav") for (let i = 0; i < 260; i++) { c.fillStyle = "rgba(70,60,50,.35)"; c.beginPath(); c.arc((i * 89) % 1400, (i * 47) % 700, 2 + (i % 4), 0, TAU); c.fill(); }
    const yr = P(0, -g.Dh)[1]; c.fillStyle = "#6b7280"; c.fillRect(0, yr, 1400, 700 - yr);
    c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 2; for (let x = -700; x < 1400; x += 26) { c.beginPath(); c.moveTo(x, 700); c.lineTo(x + 700 - yr, yr); c.stroke(); }
    c.strokeStyle = "#374151"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, yr); c.lineTo(1400, yr); c.stroke();
    txt(c, "Хатуу давхарга (өгөршөөгүй хад)", 16, yr + 20, { f: F(19, 800), c: "#f8fafc" });
    if (w && w.P) {
      const pts = []; for (let i = 0; i <= 140; i++) { const x = lerp(xL, xR, i / 140); pts.push([x, Math.min(polyY(w.P, x), polyY(g.G, x))]); }
      c.fillStyle = "rgba(37,99,235,.16)"; path(pts.concat([[xR, -g.Dh], [xL, -g.Dh]])); c.closePath(); c.fill();
      c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.setLineDash([14, 8]); path(pts); c.stroke(); c.setLineDash([]);
      const xs = Math.min(xR - 0.1 * (xR - xL), g.xTop + 0.9 * H), q = P(xs, Math.min(polyY(w.P, xs), polyY(g.G, xs) - 0.06 * H));
      c.fillStyle = "#1d4ed8"; c.beginPath(); c.moveTo(q[0] - 9, q[1] - 16); c.lineTo(q[0] + 9, q[1] - 16); c.lineTo(q[0], q[1] - 2); c.closePath(); c.fill();
      txt(c, `УГТ: h_w = ${w.hw.toFixed(1)} м${g.drain ? " (дренээр бууруулсан)" : ""}`, q[0] - 14, q[1] - 10, { f: F(18, 800), c: "#1e3a8a", a: "right", halo: "rgba(255,255,255,.7)" });
    }
    if (g.drain) for (const yd of g.berm ? [0.15 * H, 0.64 * H] : [0.12 * H, 0.32 * H]) { const xd = xFace(yd), a = P(xd, yd), b = P(xd + 0.9 * H, yd + 0.045 * H);
      c.strokeStyle = "#e5e7eb"; c.lineWidth = 7; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.strokeStyle = "#475569"; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]); }
    const a = crit || trial;
    if (a && a.S) {
      const ar = arcPts(a, 60), isC = a === crit;
      c.fillStyle = isC ? "rgba(220,38,38,.17)" : "rgba(30,58,138,.14)"; path(groundPts(a.xa, a.xb).concat(ar.slice(1, -1).reverse())); c.closePath(); c.fill();
      c.strokeStyle = "rgba(15,23,42,.55)"; c.lineWidth = 1.6;
      for (let i = 1; i < a.S.length; i++) { const x = a.xa + i * a.S[0].b, p1 = P(x, polyY(g.G, x)), p2 = P(x, a.yc - Math.sqrt(Math.max(0, a.R * a.R - (x - a.xc) ** 2))); c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.stroke(); }
      const every = a.S.length > 24 ? 3 : a.S.length > 14 ? 2 : 1;
      a.S.forEach((q, i) => { if (i % every) return; const p = P(q.x, q.yb + q.h * 0.45); if (q.h * PX > 20 && q.b * PX > 9) txt(c, String(i + 1), p[0], p[1], { f: F(15, 800), c: "#0f172a", a: "center", halo: "rgba(255,255,255,.65)", hw: 3 }); });
      c.strokeStyle = isC ? "#dc2626" : "#1e3a8a"; c.lineWidth = 5; path(ar); c.stroke();
    }
    const gp = groundPts(xL, xR); c.strokeStyle = "#3f2d1c"; c.lineWidth = 8; path(gp); c.stroke();
    for (let i = 1; i < gp.length; i++) if (Math.abs(gp[i][1] - gp[i - 1][1]) < 1e-6) { c.strokeStyle = "#4d7c0f"; c.lineWidth = 11; path([gp[i - 1], gp[i]]); c.stroke(); }
    if (o.q > 0) { const a1 = P(g.xTop + 1, H), a2 = P(Math.min(xR, g.xTop + 9), H), th = Math.max(7, 0.45 * PX); c.fillStyle = "#374151"; c.fillRect(a1[0], a1[1], a2[0] - a1[0], th); txt(c, `q = ${o.q} кПа`, (a1[0] + a2[0]) / 2, a1[1] + th + 15, { f: F(18, 800), c: "#111827", a: "center", halo: "rgba(255,255,255,.6)" }); }
    const xd = xR - 0.55 / k, d0 = P(xd, 0), d1 = P(xd, H);
    c.strokeStyle = "#0f172a"; c.fillStyle = "#0f172a"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(d0[0], d0[1]); c.lineTo(d1[0], d1[1] + 6); c.stroke();
    [[d0, 1], [d1, -1]].forEach(([p, sg2]) => { c.beginPath(); c.moveTo(p[0], p[1] - sg2 * 2); c.lineTo(p[0] - 6, p[1] - sg2 * 14); c.lineTo(p[0] + 6, p[1] - sg2 * 14); c.closePath(); c.fill(); });
    c.setLineDash([6, 6]); c.strokeStyle = "rgba(15,23,42,.45)"; c.beginPath(); c.moveTo(P(0, 0)[0], d0[1]); c.lineTo(d0[0] + 10, d0[1]); c.stroke(); c.setLineDash([]);
    txt(c, `H = ${H} м`, d0[0] - 8, (d0[1] + d1[1]) / 2, { f: F(22, 800), a: "right", halo: "rgba(255,255,255,.7)" });
    const t0 = P(0, 0), ra = Math.max(26, 0.22 * H * PX); c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.beginPath(); c.arc(t0[0], t0[1], ra, -g.bt, 0); c.stroke();
    txt(c, `β = ${(g.bt * R2D).toFixed(1)}° (1:${g.m.toFixed(2)})`, t0[0] + ra + 8, t0[1] - Math.max(12, ra * 0.28), { f: F(19, 800), halo: "rgba(255,255,255,.7)" });
    if (g.berm) { const b1 = P(0.5 * H * g.m, 0.5 * H), b2 = P(0.5 * H * g.m + g.wB, 0.5 * H); txt(c, `бэрм ${g.wB.toFixed(1)} м`, (b1[0] + b2[0]) / 2, b1[1] + 18, { f: F(17, 800), c: "#14532d", a: "center", halo: "rgba(255,255,255,.6)" }); }
    const tl = P(xL, -0.12 * H)[1];
    txt(c, `c′ = ${o.c} кПа · φ′ = ${o.phi}° · γ = ${o.gam} кН/м³`, 16, tl, { f: F(20, 800), c: "#1f2937", halo: "rgba(255,255,255,.55)" });
    txt(c, (o.water === "dry" ? "Хуурай (u = 0)" : o.water === "ru" ? `r_u = ${(w ? w.ru : 0).toFixed(2)}` : "Гүний ус: пьезометрийн шугам") + (o.eq ? " · k_h = 0.1 (8 балл)" : ""), 16, tl + 26, { f: F(18, 700), c: "#1f2937", halo: "rgba(255,255,255,.55)" });
    const sb = [1, 2, 5, 10, 20].find((v) => v * PX > 90) || 20, sx0 = 1400 - 24 - sb * PX, sy0 = 700 - 22; c.fillStyle = "#f8fafc"; c.fillRect(sx0, sy0, sb * PX, 7); c.fillStyle = "#111827"; c.fillRect(sx0 + sb * PX / 2, sy0 + 1.5, sb * PX / 2, 4); txt(c, `${sb} м`, sx0 + sb * PX / 2, sy0 - 11, { f: F(17, 800), c: "#f8fafc", a: "center" });
    c.restore(); ftex.needsUpdate = true;
  }
  function drawOv() {
    const o = ov.ctx, W = ov.W, H = ov.H, a = crit || trial; o.fillStyle = "#0b1020"; o.fillRect(0, 0, W, H);
    if (!a || !a.S) { txt(o, "Тойрог сонгогдоогүй", W / 2, H / 2, { f: F(14, 700), c: "#94a3b8", a: "center" }); return; }
    const S = a.S, n = S.length, x0 = 34, x1 = W - 8, y0 = 26, y1 = 112; let lo = 0, hi = 0, sd = 0;
    S.forEach((q) => { lo = Math.min(lo, q.dr); hi = Math.max(hi, q.dr, q.T); sd += q.dr; }); if (!(hi - lo > 1e-9)) hi = lo + 1;
    const sy = (v) => y1 - (v - lo) / (hi - lo) * (y1 - y0), bw = (x1 - x0) / n;
    S.forEach((q, i) => { const xx = x0 + i * bw; o.fillStyle = "#f87171"; o.fillRect(xx + bw * 0.08, Math.min(sy(0), sy(q.dr)), bw * 0.4, Math.abs(sy(q.dr) - sy(0))); o.fillStyle = "#4ade80"; o.fillRect(xx + bw * 0.5, sy(q.T), bw * 0.4, sy(0) - sy(q.T)); });
    o.strokeStyle = "#64748b"; o.lineWidth = 1; o.beginPath(); o.moveTo(x0, sy(0)); o.lineTo(x1, sy(0)); o.stroke();
    txt(o, nf(hi, 0), x0 - 4, y0, { f: F(10, 700), c: "#94a3b8", a: "right" }); txt(o, "0", x0 - 4, sy(0), { f: F(10, 700), c: "#94a3b8", a: "right" });
    txt(o, "■ W·sinα (түлхэх)", x0, 12, { f: F(11, 700), c: "#f87171" }); txt(o, "■ T (эсэргүүцэх)", x0 + 130, 12, { f: F(11, 700), c: "#4ade80" });
    txt(o, `зүсмэл 1 … ${n}  (кН/м)`, (x0 + x1) / 2, y1 + 9, { f: F(10, 600), c: "#94a3b8", a: "center" });
    txt(o, `Феллениус: FS = ${a.FSf.toFixed(3)}`, 10, 138, { f: F(13, 800), c: "#fbbf24" });
    txt(o, `Бишоп: FS = ${a.FS.toFixed(3)}  (${a.it} давталт)`, 10, 158, { f: F(13, 800), c: "#7dffb2" });
    const hs = a.hist || []; let line = hs.slice(0, 5).map((v) => v.toFixed(3)).join(" → "); if (hs.length > 5) line += " → … → " + hs[hs.length - 1].toFixed(3);
    txt(o, line, 10, 178, { f: F(10.5, 700), c: "#cbd5e1" });
    txt(o, `ΣW·sinα = ${sd.toFixed(0)} кН/м · ${a === crit ? "критик" : "туршилтын"} тойрог`, 10, 200, { f: F(10.5, 700), c: "#94a3b8" });
  }

  /* ---- 3D байрлал, тойрог харуулах ---- */
  function rebuild() {
    endFail();
    const o = opts(); g = slopeGeo(o.H, o.beta, o.fix); gr = slipGrid(g, NX, NY);
    const xmin = -1.0 * g.H, xmax = g.xTop + 1.25 * g.H, ytop = gr.y1 + 0.06 * g.H;
    k = Math.min(14 / (xmax - xmin), 7.3 / (ytop - g.yBot)); xc0 = (xmin + xmax) / 2; xL = xc0 - 7 / k; xR = xc0 + 7 / k;
    const old = blk.geometry; normGeo = extr(blockPts()); blk.geometry = normGeo; old.dispose();
    gr.P.forEach(([x, y], i) => { const [u, v] = U(x, y); balls[i].position.set(u, v, ZF + 0.06); });
    const xq = g.xTop + 5, [tu, tv] = U(xq, g.H); truck.scale.setScalar(k); truck.position.set(tu, tv, ZF - DZ * 0.52); truck.visible = o.q > 0 && xq + 2 < xR;
    const tx = [xL + 0.45 / k, (xL + 0.45 / k - 0.3 * g.H) / 2, g.xTop + 11, g.xTop + 15];
    trees.forEach((t, i) => { const x = tx[i], ok = i < 2 ? x < -0.15 * g.H : x < xR - 0.35 / k; t.visible = ok; if (!ok) return; const [u, v] = U(x, polyY(g.G, x)); t.scale.setScalar(k * (0.9 + 0.12 * i)); t.position.set(u, v, ZF - DZ + 0.55 + (i % 2) * 0.9); });
    const yd = g.berm ? 0.15 * g.H : 0.12 * g.H, [du, dv] = U(xFace(yd), yd);
    drains.forEach((d, i) => { d.visible = g.drain; d.position.set(du - 0.1, dv, ZF - 0.6 - i * 1.3); });
    const [gu, gv] = U(g.xTop, g.H); pG[0] = gu + 0.2; pG[1] = gv + 0.45; pG[2] = ZF - 0.3;
    lblG.set(`H = ${g.H} м · β = ${(g.bt * R2D).toFixed(1)}° (1:${g.m.toFixed(2)})${g.berm ? " · бэрм" : ""}`);
  }
  function showTrial() {
    const t = trial; trialBall.visible = !!t; lblT.show(!!t && !srch);
    if (!t) { plT.hide(); return; }
    const [u, v] = U(t.xc, t.yc); trialBall.position.set(u, v, ZF + 0.08); plT.set(circPts(t), ZF + 0.03);
    pT[0] = u; pT[1] = v - 0.5; pT[2] = ZF + 0.1; lblT.set(`Туршилт: FS = ${t.FS.toFixed(2)} (Бишоп)`);
  }
  function showCrit() {
    const c = crit; critBall.visible = !!c; lblC.show(!!c);
    if (!c) { plC.hide(); return; }
    const [u, v] = U(c.xc, c.yc); critBall.position.set(u, v, ZF + 0.1); plC.set(circPts(c), ZF + 0.035);
    pC[0] = u + 1.35; pC[1] = v + 0.3; pC[2] = ZF + 0.12; /* баруун дээш: зүүн дээд булангийн цонхтой давхцахгүй */ lblC.set(`FS_min = ${c.FS.toFixed(2)} (Бишоп)`);
  }
  const rowOf = (name, c) => X.row([name, +c.xc.toFixed(2), +c.yc.toFixed(2), +c.R.toFixed(2), +c.FSf.toFixed(3), +c.FS.toFixed(3), String(c.it)]);
  function setTrial(i, quiet) {
    const o = opts(), w = slopeWater(g, o); trialC = clamp(i | 0, 0, gr.P.length - 1); const [x, y] = gr.P[trialC], b = slipBest(g, w, o, x, y, o.n);
    trial = b ? slipFS(g, w, o, b.xc, b.yc, b.R, o.n, true) : null;
    if (!quiet) { if (trial) { rowOf("Туршилт", trial); X.step(1); X.step(2); } else X.note("Энэ төвөөс налууг огтлох тойрог олдсонгүй", true); }
    showTrial(); drawFace(); drawOv();
  }
  function defaultTrial() { let bi = 0, bd = Infinity; gr.P.forEach(([x, y], i) => { const d = Math.hypot(x - 0.45 * g.xTop, y - 1.5 * g.H); if (d < bd) { bd = d; bi = i; } }); setTrial(bi, true); }
  function pickC(i) { if (srch) { X.note("Торон хайлт явагдаж байна", true); return; } if (fail) endFail(); setTrial(i, false); X.sync(); }
  function invalidate() { srch = null; crit = null; critMF = null; fixRes = null; vals = []; balls.forEach((b) => b.material.color.copy(grey)); showCrit(); X.result(null); }

  /* ---- торон хайлт (кадр бүрд хэдэн төв) ---- */
  function startSearch() {
    if (fail) endFail(); invalidate();
    const o = opts(); srch = { o, w: slopeWater(g, o), i: 0, best: null, mf: Infinity, acc: 0, last: null }; vals = new Array(gr.P.length).fill(null);
    lblT.show(false); drawFace(); drawOv();
  }
  function stepSearch(nmax) {
    const S = srch; let cnt = 0;
    while (S.i < gr.P.length && cnt < nmax) { const [x, y] = gr.P[S.i], r = slipBest(g, S.w, S.o, x, y, S.o.n); vals[S.i] = r ? r.FS : null; setFsCol(balls[S.i].material.color, vals[S.i]); if (r) { if (!S.best || r.FS < S.best.FS) S.best = r; S.mf = Math.min(S.mf, r.mf); S.last = r; } S.i++; cnt++; }
    if (S.last && S.i < gr.P.length) plT.set(circPts(S.last), ZF + 0.03);
  }
  function finishSearch() {
    const S = srch; if (!S) return; stepSearch(1e6); srch = null;
    if (!S.best) { X.note("Налууг огтлох гулсалтын тойрог олдсонгүй", true); showTrial(); return; }
    let mf = S.mf; const b = slipRefine(g, S.w, S.o, S.best, gr.dx, gr.dy, S.o.n, 3, (r) => (mf = Math.min(mf, r.mf)));
    crit = slipFS(g, S.w, S.o, b.xc, b.yc, b.R, S.o.n, true); critMF = crit ? Math.min(mf, crit.FSf) : null;
    showTrial(); showCrit(); drawFace(); drawOv();
    if (crit) { rowOf("Критик", crit); X.step(3); conclude(); if (chartMode === "curve") plotCurve(); }
    X.sync();
  }

  /* ---- график: FS – β, бэхжүүлэлтийн харьцуулалт ---- */
  function computeCurve() { const o = opts(), out = []; for (let b = 15; b <= 60.001; b += 3) { const G1 = slopeGeo(o.H, b, o.fix), r = slipSearch(G1, slopeWater(G1, o), o, 7, 5, Math.min(o.n, 16), 2); if (r.crit) out.push({ b, fs: r.crit.FS, ff: r.mf ?? r.crit.FSf }); } curve = out; }
  function plotCurve() {
    if (!curve) { X.plotSet(0, []); X.plotSet(1, []); X.plotSet(2, []); return; }
    X.plotSet(0, curve.map((p) => [p.b, +p.fs.toFixed(3)])); X.plotSet(1, curve.map((p) => [p.b, +p.ff.toFixed(3)]));
    X.plotSet(2, crit ? [[+X.p.beta, +crit.FS.toFixed(3)]] : trial ? [[+X.p.beta, +trial.FS.toFixed(3)]] : []);
  }
  function setCurveChart() {
    chartMode = "curve"; X.bars(null);
    X.chartCfg({ x: "Налуугийн өнцөг β, °", y: "FS_min", type: "both", series: [{ n: "Бишоп (критик)", c: "#2563eb" }, { n: "Феллениус (критик)", c: "#f59e0b" }, { n: crit ? "Одоогийн β (критик)" : "Одоогийн β (туршилт)", c: "#e11d48" }], lines: [{ y: 1, n: "FS = 1", c: "#dc2626" }, { y: reqFS(), n: `FS = ${reqFS()}`, c: "#16a34a" }] });
    plotCurve();
  }
  function compareFix() {
    if (srch) finishSearch(); if (fail) endFail();
    const o = opts(); fixRes = ["none", "berm", "drain", "flat", "bd"].map((f) => { const G1 = slopeGeo(o.H, o.beta, f), r = slipSearch(G1, slopeWater(G1, o), o, NX, NY, o.n, 3); const c = r.crit ? slipFS(G1, slopeWater(G1, o), o, r.crit.xc, r.crit.yc, r.crit.R, o.n, true) : null; if (c) rowOf(FIXN[f], c); return { f, c }; });
    chartMode = "bars"; X.chartCfg({ x: "Бэхжүүлэлтийн хувилбар", y: "FS_min (Бишоп)", type: "line", series: [{ n: "" }], lines: [{ y: 1, n: "FS = 1", c: "#dc2626" }, { y: reqFS(), n: `FS = ${reqFS()}`, c: "#16a34a" }] });
    X.bars(fixRes.map((r) => [FIXN[r.f], r.c ? +r.c.FS.toFixed(3) : 0, fsHex(r.c ? r.c.FS : NaN)]));
    X.step(5);
    const ok = fixRes.filter((r) => r.f !== "none" && r.c && r.c.FS >= reqFS()), b0 = fixRes[0].c;
    X.result(`Бэхжүүлэлтийн харьцуулалт (H = ${o.H} м, β = ${o.beta}°): ` + fixRes.map((r) => `${FIXN[r.f]} — FS = <b>${r.c ? r.c.FS.toFixed(2) : "—"}</b>`).join("; ") + `. ` +
      (b0 && b0.FS >= reqFS() ? `Анхны налуу FS ≥ ${reqFS()} шаардлагыг аль хэдийн хангаж байна; бэхжүүлэлт нөөцийг нэмэгдүүлнэ. ` : ok.length ? `FS ≥ ${reqFS()}-ийг хангах хувилбар: ${ok.map((r) => FIXN[r.f]).join(", ")}. ` : `Аль ч хувилбар FS ≥ ${reqFS()}-ийг хангахгүй — тулгуур хана, газар хадаас (soil nailing), геосинтетик арматур, хөрсийг сайжруулах шаардлагатай. `) +
      (b0 ? `Дрен нь нүх сүвний даралтыг бууруулж ${o.water === "dry" ? "(хуурай нөхцөлд нөлөөгүй)" : "үр дүнтэй"}, бэрм ба налууг хэвтүүлэх нь түлхэх моментыг бууруулна.` : ""));
    X.sync();
  }
  function conclude() {
    const c = crit, o = opts(); if (!c) return;
    const rq = reqFS(), d = (c.FS - c.FSf) / c.FS * 100;
    let t = `Критик тойрог: x<sub>c</sub> = ${c.xc.toFixed(1)} м, y<sub>c</sub> = ${c.yc.toFixed(1)} м, R = ${c.R.toFixed(1)} м (${c.n} зүсмэл; ${NX}×${NY} тор + нарийвчилсан хайлт). <b>FS<sub>Бишоп</sub> = ${c.FS.toFixed(2)}</b> (${c.it} давталт), FS<sub>Феллениус</sub> = ${c.FSf.toFixed(2)} — Феллениус ${Math.abs(d).toFixed(0)} %-иар ${d >= 0 ? "бага (консерватив)" : "их"}. `;
    t += c.FS < 1 ? `<b>FS &lt; 1 — налуу нурна!</b> Бэхжүүлэлт заавал шаардлагатай. ` : c.FS < rq ? `Шаардлага FS ≥ ${rq} <b>хангагдаагүй</b> (${o.eq ? "псевдостатик" : "урт хугацааны"}). ` : `Шаардлага FS ≥ ${rq} хангагдсан. `;
    if (o.water !== "dry") t += `Нүх сүвний даралт FS-ийг бууруулж байна. `;
    if (o.eq) t += `Газар хөдлөлтийн k<sub>h</sub> = 0.1 (УБ, 8 балл) нэмэлт түлхэх момент өгөв. `;
    if (o.c < 1) t += `Наалдацгүй хөрсөнд критик гулсалт гадаргуу орчмын нимгэн давхаргад (FS → tg φ′/tg β = ${(Math.tan(o.phi * D2R) / Math.tan(g.bt)).toFixed(2)}). `;
    if (X.p.soil === "loess") t += `Лёссжсон хөрсний наалдац норох үед огцом буурдаг тул ухмалыг гадаргын уснаас хамгаална. `;
    if (c.yc - c.R < -g.Dh + 0.05 * g.H) t += `Тойрог хатуу давхаргад шүргэж байна (гүний гулсалт). `;
    X.result(t);
  }

  /* ---- гулсалтын дүрслэл ---- */
  function endFail() {
    if (!fail) return; fail = null; piv.rotation.z = 0; mass.visible = false;
    if (normGeo && blk.geometry !== normGeo) blk.geometry = normGeo; if (remGeo) { remGeo.dispose(); remGeo = null; }
    const mg = mass.geometry; mass.geometry = new T.BufferGeometry(); mg.dispose();
  }
  function startFail() {
    if (srch) finishSearch(); endFail();
    const a = crit || trial; if (!a) { X.note("Эхлээд тойрог сонгоно уу", true); return; }
    if (a.xa < xL + 1e-6 || a.xb > xR - 1e-6) { X.note("Гулсалтын тойрог зүсэлтийн хүрээнээс гарсан", true); return; }
    const ar = arcPts(a, 48), mid = ar.slice(1, -1).reverse();
    remGeo = extr([[xL, g.yBot], [xR, g.yBot], ...groundPts(a.xb, xR).reverse(), ...mid, ...groundPts(xL, a.xa).reverse().slice(0)]); blk.geometry = remGeo;
    const [cu, cv] = U(a.xc, a.yc), mg = extr(groundPts(a.xa, a.xb).concat(mid)); mg.translate(-cu, -cv, 0);
    const old = mass.geometry; mass.geometry = mg; old.dispose();
    piv.position.set(cu, cv, 0); piv.rotation.z = 0; mass.position.set(0, 0, 0.004); mass.visible = true;
    fail = { t: 0, fs: a.FS, th: a.FS < 1 ? clamp(0.1 + 0.6 * (1 - a.FS), 0.1, 0.32) : 0.022 };
    X.note(a.FS < 1 ? `FS = ${a.FS.toFixed(2)} < 1 — масс тойргийн дагуу гулсаж байна` : `FS = ${a.FS.toFixed(2)} ≥ 1 — гулсалт үүсэхгүй; гулсах массыг тодруулав`, a.FS < 1);
  }

  const I = {
    title: "Налуугийн тогтворжилт: Феллениус ба Бишопын зүсмэлийн арга, критик тойрог",
    goal: "Далан/ухмал налуугийн зүсэлтэд дугуй гулсалтын тойргийг зүсмэлүүдэд хувааж <b>Феллениусын (энгийн)</b> ба <b>Бишопын хялбаршуулсан (давталттай)</b> аргаар аюулгүйн коэффициент FS-ийг тооцоолох; тойргийн төвүүдийн тороор хайж <b>FS хамгийн бага критик тойргийг</b> олох; гүний ус (r<sub>u</sub>), газар хөдлөлт, оройн ачааллын нөлөө, FS – β хамаарал ба бэхжүүлэлтийн (бэрм, дрен, налуу хэвтүүлэх) үр дүнг үнэлэх.",
    kit: ["Налуугийн масштабтай зүсэлтийн загвар", "Хөрсний c′, φ′, γ (гурван тэнхлэгт шахалт / шилжилтийн туршилтаас)", "Пьезометр — гүний усны түвшин", "Тойргийн төвүүдийн тор 9 × 7", "Тооцооны програм: Феллениус, Бишоп", "Инклинометр, гадаргуугийн тэмдэгт (хяналт)"],
    theory: "<p><b>Зүсмэлийн арга:</b> гулсах массыг n босоо зүсмэлд хувааж тойргийн төвийн эргэн тойронд моментын тэнцвэрийг авна. Зүсмэл i: өргөн b, өндөр h, жин W = γbh (+ q·b), суурийн налуу α (sin α = (x − x<sub>c</sub>)/R), суурийн урт l = b/cos α, нүх сүвний даралт u.</p>" +
      "<p><b>Феллениус (1936):</b> FS = Σ[c′l + (W cos α − u l) tg φ′] / Σ W sin α — зүсмэл хоорондын хүчийг үл тооцно, ихэвчлэн 5–20 % бага (консерватив).</p>" +
      "<p><b>Бишоп хялбаршуулсан (1955):</b> FS = Σ[(c′b + (W − u b) tg φ′)/m<sub>α</sub>] / Σ W sin α, m<sub>α</sub> = cos α + sin α·tg φ′/FS. FS хоёр талд орсон тул давталтаар (FS₀ = Феллениус) |ΔFS| &lt; 10⁻⁴ болтол бодно; дугуй тойрогт хатуу аргуудтай (Спенсер, Моргенштерн–Прайс) ±5 %-д ойр. m<sub>α</sub> &lt; 0.2 бол хөлийн зүсмэлд тогтворгүй болдог.</p>" +
      "<p><b>Нүх сүвний даралт:</b> u = γ<sub>w</sub>h<sub>w</sub> (пьезометрийн шугамаас) эсвэл u = r<sub>u</sub>γh. <b>Псевдостатик</b> газар хөдлөлт: зүсмэлийн хүндийн төвд k<sub>h</sub>W хэвтээ хүч (Улаанбаатар — 8 балл, k<sub>h</sub> ≈ 0.1). Шаардлага (USACE EM 1110-2-1902): урт хугацаанд FS ≥ 1.5, барилгын үед ≥ 1.3, псевдостатик ≥ 1.1. Наалдацгүй хөрсний хязгааргүй налуу: FS = tg φ′/tg β.</p>",
    safety: "Ухмал налуугийн ирмэгээс H-аас багагүй зайд хүнд техник, хөрсний овоолго байрлуулахгүй. Нэвчилт, ан цав, гадаргуугийн суулт илэрвэл ажлыг зогсоож инклинометр, гадаргуугийн тэмдэгтээр хянана. 1.5 м-ээс гүн шуудуу, ухмалыг бэхэлгээгүй ухаж болохгүй.",
    steps: ["Налуугийн геометр (H, β), хөрсний c′, φ′, γ, гүний ус, оройн ачааллыг тогтооно", "Тойргийн төвийг тороос сонгож (бөмбөлөг дээр дарна) гулсах массыг зүсмэлүүдэд хуваана", "Феллениусаар FS-ийг шууд, Бишопоор давталтаар тооцоолно", "Торон хайлтаар FS хамгийн бага критик тойргийг олно", "FS – β хамаарлыг байгуулж зөвшөөрөгдөх налуугийн өнцгийг тодорхойлно", "Бэхжүүлэлтийн хувилбаруудыг харьцуулж FS ≥ 1.5 (газар хөдлөлтөд 1.1)-ыг хангана"],
    params: [
      { k: "soil", n: "Хөрс (c′, φ′, γ-г тохируулна)", opts: Object.entries(SO).map(([k2, v]) => [k2, v.n]), v: "emb" },
      { k: "H", n: "Налуугийн өндөр H", u: "м", min: 4, max: 20, step: 0.5, v: 10 },
      { k: "beta", n: "Налуугийн өнцөг β", u: "°", min: 15, max: 60, step: 1, v: 34 },
      { k: "c", n: "Наалдац c′", u: "кПа", min: 0, max: 50, step: 1, v: 15 },
      { k: "phi", n: "Дотоод үрэлтийн өнцөг φ′", u: "°", min: 5, max: 42, step: 1, v: 28 },
      { k: "gam", n: "Эзлэхүүн жин γ", u: "кН/м³", min: 15, max: 22, step: 0.5, v: 19.5 },
      { k: "water", n: "Нүх сүвний даралт", opts: [["dry", "Хуурай (u = 0)"], ["wt", "Гүний ус (пьезометрийн шугам)"], ["ru", "r_u коэффициент"]], v: "wt" },
      { k: "hw", n: "УГТ оройн ард (H-ийн)", u: "%", min: 0, max: 100, step: 5, v: 50 },
      { k: "ru", n: "Нүх сүвний даралтын коэфф. r_u", u: "", min: 0, max: 0.6, step: 0.05, v: 0.25 },
      { k: "q", n: "Оройн ачаалал q (зам)", u: "кПа", min: 0, max: 60, step: 5, v: 15 },
      { k: "eq", n: "Газар хөдлөлт k_h = 0.1 (8 балл)", bool: true, v: false },
      { k: "fix", n: "Бэхжүүлэлт", opts: [["none", "Бэхжүүлэлтгүй"], ["berm", "Бэрм (H/2 өндөрт тавцан)"], ["drain", "Хэвтээ дрен (УГТ-ийг бууруулна)"], ["flat", "Налууг 1:2.5 болгох"], ["bd", "Бэрм + дрен"]], v: "none" },
      { k: "ns", n: "Зүсмэлийн тоо n", u: "", min: 6, max: 40, step: 1, v: 20 },
    ],
    actions: [{ k: "search", n: "Критик тойргийг хайх (тор)", pri: true, icon: "search" }, { k: "beta", n: "FS – β муруй", icon: "board" }, { k: "fix", n: "Бэхжүүлэлтийг харьцуулах", icon: "check" }, { k: "fail", n: "Гулсалтыг дүрслэх", icon: "zap" }],
    chart: { x: "Налуугийн өнцөг β, °", y: "FS_min", type: "both", series: [{ n: "Бишоп (критик)", c: "#2563eb" }, { n: "Феллениус (критик)", c: "#f59e0b" }, { n: "Одоогийн β", c: "#e11d48" }] },
    cols: ["Тойрог", "x_c, м", "y_c, м", "R, м", "FS Феллениус", "FS Бишоп", "Давталт"],
    view: { pos: [0.4, 5.6, 15.6], target: [0, 3.0, 0] },
    reset() {
      endFail(); invalidate(); sideM.color.copy(X.col(mix(soil().col, "#3b2a1a", 0.3)));
      rebuild(); defaultTrial(); showCrit(); computeCurve(); setCurveChart(); X.result(null); X.step(0);
    },
    onParam(kk) {
      if (kk === "soil") { const s = soil(); X.setParam("c", s.c); X.setParam("phi", s.phi); X.setParam("gam", s.gam); sideM.color.copy(X.col(mix(s.col, "#3b2a1a", 0.3))); }
      if (fail) endFail();
      invalidate();
      if (kk === "H" || kk === "beta" || kk === "fix") { rebuild(); defaultTrial(); }
      else { rebuild(); setTrial(trialC, true); }
      curveT = 0.45; if (chartMode !== "curve") setCurveChart(); else { X.chartCfg({ lines: [{ y: 1, n: "FS = 1", c: "#dc2626" }, { y: reqFS(), n: `FS = ${reqFS()}`, c: "#16a34a" }] }); plotCurve(); }
    },
    onAction(kk) {
      if (kk === "search") { if (srch) finishSearch(); else startSearch(); }
      else if (kk === "beta") { if (srch) finishSearch(); curveT = -1; computeCurve(); setCurveChart(); X.step(4); const p = curve.find((q) => q.fs < reqFS()); X.note(p ? `FS ≥ ${reqFS()} нь β ≲ ${Math.max(15, p.b - 3)}° үед хангагдана` : `Бүх β ≤ 60°-д FS ≥ ${reqFS()}`); }
      else if (kk === "fix") compareFix();
      else if (kk === "fail") startFail();
    },
    tick(dt) {
      if (srch) { srch.acc += dt * 28; const n = Math.floor(srch.acc); if (n > 0) { srch.acc -= n; stepSearch(n); if (srch.i >= gr.P.length) finishSearch(); } }
      if (curveT > 0) { curveT -= dt; if (curveT <= 0) { computeCurve(); if (chartMode === "curve") plotCurve(); } }
      if (fail) { fail.t += dt; const th = fail.fs < 1 ? fail.th * ease(Math.min(1, fail.t / 2.4)) : fail.th * Math.sin(Math.PI * Math.min(1, fail.t / 1.6)); piv.rotation.z = -th; if (fail.fs >= 1 && fail.t > 1.7) endFail(); }
    },
    read() {
      const a = trial, c = crit;
      return [["H / β", `${g.H} м / ${(g.bt * R2D).toFixed(1)}°`], ["Туршилтын FS (Бишоп)", a ? a.FS.toFixed(3) : "—"], ["Туршилтын FS (Феллениус)", a ? a.FSf.toFixed(3) : "—"],
        ["Критик FS_min (Бишоп)", c ? c.FS.toFixed(3) : srch ? `хайж байна ${srch.i}/${gr.P.length}` : "—"], ["Критик тойрог x; y; R", c ? `${c.xc.toFixed(1)}; ${c.yc.toFixed(1)}; ${c.R.toFixed(1)}` : "—", c ? "м" : ""], ["Шаардлага", `FS ≥ ${reqFS()}`]];
    },
    busy: () => !!srch || !!(fail && fail.t < 2.6),
    snap: () => ({ trialC, crit: crit ? { xc: crit.xc, yc: crit.yc, R: crit.R, mf: critMF } : null, vals, bars: chartMode === "bars" }),
    load(s) {
      if (!s) return; srch = null; endFail(); rebuild(); const o = opts(), w = slopeWater(g, o);
      setTrial(+s.trialC || 0, true);
      crit = s.crit ? slipFS(g, w, o, +s.crit.xc, +s.crit.yc, +s.crit.R, o.n, true) : null; critMF = s.crit ? +s.crit.mf || null : null;
      vals = Array.isArray(s.vals) ? s.vals.map((v) => (v == null ? null : +v)) : []; balls.forEach((b, i) => setFsCol(b.material.color, vals[i] ?? NaN));
      showCrit(); drawFace(); drawOv(); if (crit) conclude();
      if (s.bars) compareFix(); else { curveT = 0.2; setCurveChart(); }
    },
    dispose() { if (normGeo && blk.geometry !== normGeo) normGeo.dispose(); if (remGeo && blk.geometry !== remGeo) remGeo.dispose(); },
  };
  rebuild();
  return I;
};

/* ======================= pile — Гадасны статик ачааллын туршилт ======================= */
// Хөрсний профиль: давхарга дээрээс доош (сүүлчийнх t = ∞). k: fill | clay | sand; su — шүүрүүлээгүй шилжилтийн бат бэх, кПа;
// phi — φ′, °; K0 — байгалийн төлөвийн хажуугийн даралтын коэфф.; g / gs — УГТ-ээс дээш / доорх эзлэхүүн жин, кН/м³; s — богино нэр.
// fS, fB — талбайн «бодит» хөрс тооцооны үзүүлэлтээс ялгаатай байдлыг загварчлах тогтмол (туршилт ≠ таамаг).
const PPROF = {
  ulb: { n: "УБ, Туулын хөндий: шавранцар → хайрга (УГТ 3.0 м)", zw: 3.0, fS: { bored: 1.08, driven: 1.12 }, fB: { bored: 1.1, driven: 0.95 }, L: [
    { n: "Техноген дүүргэлт", s: "Дүүргэлт", t: 1.5, k: "fill", g: 17, gs: 18.5, col: "#6b5a45", pat: "fill" },
    { n: "Лёссжсон шавранцар (CL)", s: "Шавранцар CL", t: 2.5, k: "clay", su: 45, g: 17, gs: 19, col: "#c8a46e", pat: "clay" },
    { n: "Хайрга, элсэн дүүргэгчтэй (GW)", s: "Хайрга GW", t: 10, k: "sand", phi: 38, K0: 0.8, g: 20, gs: 21, col: "#a39276", pat: "grav" },
    { n: "Маш нягт хайрга-хайрган чулуу", s: "Нягт хайрга GW", t: Infinity, k: "sand", phi: 42, K0: 1.0, g: 21, gs: 22, col: "#8c8478", pat: "grav" }] },
  clay: { n: "Шаврын давхарга: зөөлөн → хатуу (УГТ 1.5 м)", zw: 1.5, fS: { bored: 0.9, driven: 1.05 }, fB: { bored: 0.95, driven: 1.0 }, L: [
    { n: "Техноген дүүргэлт", s: "Дүүргэлт", t: 1.5, k: "fill", g: 18, gs: 19, col: "#6b5a45", pat: "fill" },
    { n: "Зөөлөн шавар (CH)", s: "Зөөлөн шавар CH", t: 6.5, k: "clay", su: 25, g: 17.5, gs: 17.5, col: "#7f8b8f", pat: "clay" },
    { n: "Дунд хатуулагтай шавар (CL)", s: "Дунд шавар CL", t: 9, k: "clay", su: 60, g: 18.5, gs: 18.5, col: "#9a8f7c", pat: "clay" },
    { n: "Хатуу шавар (CL)", s: "Хатуу шавар CL", t: Infinity, k: "clay", su: 140, g: 19.5, gs: 19.5, col: "#7d6b55", pat: "clay" }] },
  sand: { n: "Элсэн давхарга: сул → нягт (УГТ 2.0 м)", zw: 2.0, fS: { bored: 0.86, driven: 1.14 }, fB: { bored: 0.9, driven: 1.1 }, L: [
    { n: "Техноген дүүргэлт", s: "Дүүргэлт", t: 1.0, k: "fill", g: 17, gs: 19, col: "#6b5a45", pat: "fill" },
    { n: "Сул тоосорхог элс (SM)", s: "Сул элс SM", t: 5, k: "sand", phi: 29, K0: 0.5, g: 17, gs: 19, col: "#d8c79c", pat: "sand" },
    { n: "Дунд нягт элс (SP)", s: "Дунд нягт элс SP", t: 9, k: "sand", phi: 34, K0: 0.55, g: 18, gs: 20, col: "#cdb58a", pat: "sand" },
    { n: "Нягт элс (SW)", s: "Нягт элс SW", t: Infinity, k: "sand", phi: 38, K0: 0.7, g: 19, gs: 21, col: "#b89a6a", pat: "sand" }] },
  mixed: { n: "Ээлжилсэн: шавар / элс / шавар / хайрга (УГТ 2.5 м)", zw: 2.5, fS: { bored: 0.95, driven: 0.97 }, fB: { bored: 1.05, driven: 0.92 }, L: [
    { n: "Техноген дүүргэлт", s: "Дүүргэлт", t: 1.2, k: "fill", g: 17.5, gs: 19, col: "#6b5a45", pat: "fill" },
    { n: "Зөөлөн тоосорхог шавар (ML)", s: "Зөөлөн шавар ML", t: 4.8, k: "clay", su: 30, g: 18, gs: 18, col: "#8a9190", pat: "clay" },
    { n: "Дунд ширхэгт элс (SP)", s: "Элс SP", t: 5, k: "sand", phi: 33, K0: 0.5, g: 18, gs: 20, col: "#cdb58a", pat: "sand" },
    { n: "Хатуу шавар (CL)", s: "Хатуу шавар CL", t: 7, k: "clay", su: 110, g: 19.5, gs: 19.5, col: "#7d6b55", pat: "clay" },
    { n: "Нягт хайрга (GW)", s: "Нягт хайрга GW", t: Infinity, k: "sand", phi: 40, K0: 0.9, g: 20.5, gs: 21.5, col: "#a39276", pat: "grav" }] },
};
// гадасны төрөл: E — бетоны модуль, ГПа; KK = K/K₀ (Kulhawy 1984); dl = δ/φ′; bq — ёроолын бууруулах коэфф.; qcap — q_b-ийн дээд хязгаар, кПа; wq — w₅₀/D
const PTYP = {
  bored: { n: "Өрөмдөж цутгасан т/б", circ: true, E: 28, KK: 0.9, dl: 1.0, bq: 0.5, qcap: 4000, wq: 0.02 },
  driven: { n: "Цохиж суулгасан угсармал т/б", circ: false, E: 32, KK: 1.5, dl: 0.8, bq: 1.0, qcap: 11000, wq: 0.01 },
};
const PNE = 48; // t–z загварын элементийн тоо
function pLay(P, z) { let a = 0; for (let i = 0; i < P.L.length; i++) { a += P.L[i].t; if (z < a) return i; } return P.L.length - 1; }
// босоо үр дүнтэй хүчдэл σ′v(z), кПа
function pSig(P, z) { let s = 0, a = 0; for (const l of P.L) { const b = Math.min(z, a + l.t); if (b > a) { const dry = clamp(Math.min(b, P.zw) - a, 0, b - a); s += l.g * dry + l.gs * (b - a - dry); } a += l.t; if (a >= z) break; } return s - GAMW * Math.max(0, z - P.zw); }
// хажуугийн нэгж үрэлт f_s(z): α-арга (шавар), β-арга (элс, хайрга)
function pShaft(P, y, z) {
  const l = P.L[pLay(P, z)], sv = Math.max(1, pSig(P, z));
  if (l.k === "fill") return { f: 0, c: 0 };
  if (l.k === "clay") {
    if (y.circ && z < 1.5) return { f: 0, c: 0 };
    let a; if (y.circ) { const r = l.su / 101.3; a = r <= 1.5 ? 0.55 : Math.max(0.45, 0.55 - 0.1 * (r - 1.5)); }
    else { const ps = l.su / sv; a = Math.min(1, ps <= 1 ? 0.5 / Math.sqrt(ps) : 0.5 / Math.pow(ps, 0.25)); }
    return { f: Math.min(a * l.su, 260), c: a };
  }
  const b = y.KK * l.K0 * Math.tan(y.dl * l.phi * D2R);
  return { f: Math.min(b * sv, 150), c: b };
}
// ёроолын нэгж эсэргүүцэл q_b: шавар 9s_u; элс N_q* (Березанцев), Мейерхоф хязгаар
function pBase(P, y, Lp) {
  const i = pLay(P, Lp + 1e-6), l = P.L[i], sv = Math.max(1, pSig(P, Lp));
  if (l.k === "fill") return { q: 0, N: 0, m: "—", i, sv };
  if (l.k === "clay") return { q: Math.min(9 * l.su, 3800), N: 9, m: "c", i, sv };
  const Nq = 22 * Math.exp(0.178 * (l.phi - 30)), lim = 50 * Nq * Math.tan(l.phi * D2R);
  return { q: Math.min(Math.min(sv * Nq, lim) * y.bq, y.qcap), N: Nq, m: "s", i, sv };
}
function pCap(P, y, D, Lp) {
  const per = y.circ ? Math.PI * D : 4 * D, A = y.circ ? Math.PI * D * D / 4 : D * D, lay = [];
  let a = 0, Qs = 0;
  P.L.forEach((l, i) => { const z1 = a, z2 = Math.min(Lp, a + l.t); a += l.t; if (z2 <= z1) return;
    const n = Math.max(2, Math.ceil((z2 - z1) / 0.05)), dz = (z2 - z1) / n; let Fs = 0, C = 0;
    for (let j = 0; j < n; j++) { const u = pShaft(P, y, z1 + (j + 0.5) * dz); Fs += u.f * dz; C += u.c * dz; }
    const Q = Fs * per; Qs += Q; lay.push({ i, z1, z2, fs: Fs / (z2 - z1), c: C / (z2 - z1), m: l.k === "fill" ? "—" : l.k === "clay" ? "α" : "β", Q }); });
  const b = pBase(P, y, Lp), Qb = b.q * A;
  return { per, A, lay, Qs, b, Qb, Qult: Qs + Qb };
}
// t–z загвар: элементийн хажуугийн даац Rs (кН), мобилизацын шилжилт ws (мм), ёроолын гипербол q–z
function pModel(P, y, D, Lp) {
  const c = pCap(P, y, D, Lp), dz = Lp / PNE, Rs = new Float64Array(PNE), ws = new Float64Array(PNE); let rc = 0, rt = 0;
  for (let i = 0; i < PNE; i++) { let f = 0; for (let j = 0; j < 4; j++) f += pShaft(P, y, i * dz + (j + 0.5) * dz / 4).f / 4; Rs[i] = f * c.per * dz; const cl = P.L[pLay(P, (i + 0.5) * dz)].k === "clay"; ws[i] = cl ? 3 : 4.5; rt += Rs[i]; if (cl) rc += Rs[i]; }
  const AE = c.A * y.E * 1e6, w50 = y.wq * D * 1000;
  return { c, dz, Rs, ws, AE, el: Lp * 1000 / AE, D, Lp, Qbu: c.Qb, w50, Aq: (0.1 * D * 1000 + w50) / (0.1 * D * 1000), cf: rc / Math.max(1e-9, rt) };
}
// ёроолын шилжилт wt (мм) өгөгдсөн үед доороос дээш интегралчилж толгойн ачааллыг буцаана; o.N, o.W, o.t-г бөглөнө
function pHead(M, wt, fS, fB, o) {
  const N = o.N, W = o.W; W[PNE] = wt; const qb = fB * M.Qbu * M.Aq * wt / (wt + M.w50); N[PNE] = qb; o.Qb = qb;
  for (let i = PNE - 1; i >= 0; i--) { let wm = W[i + 1], R = 0, Ni = N[i + 1], wi = W[i + 1];
    for (let k = 0; k < 4; k++) { R = fS * M.Rs[i] * Math.tanh(wm / M.ws[i]); Ni = N[i + 1] + R; wi = W[i + 1] + (Ni + N[i + 1]) / 2 * M.dz / M.AE * 1000; wm = (wi + W[i + 1]) / 2; }
    N[i] = Ni; W[i] = wi; o.t[i] = R; }
  return N[0];
}
// толгойн ачаалал P-д харгалзах тэнцвэр (ёроолын шилжилтийг хоёрчлон хайна); ok = false — гадас «шургална»
function pSolve(M, P, fS, fB, o) {
  const wmax = 0.3 * M.D * 1000, Pm = pHead(M, wmax, fS, fB, o);
  if (!(P <= Pm)) return { ok: false, Pm };
  let lo = 0, hi = wmax; for (let k = 0; k < 48; k++) { const m = (lo + hi) / 2; if (pHead(M, m, fS, fB, o) < P) lo = m; else hi = m; }
  pHead(M, (lo + hi) / 2, fS, fB, o); return { ok: true, s: o.W[0], Qb: o.Qb, Pm };
}
// жижиг/доод индекстэй текст: parts = [[текст, доод?], …]
function txs(c, parts, x, y, o = {}) { let cx = x; const fs = o.fs || 28; for (const [s, sb] of parts) { const f = F(sb ? fs * 0.68 : fs, o.w || 700); txt(c, s, cx, y + (sb ? fs * 0.28 : 0), { f, c: o.c, halo: o.halo, hw: o.hw }); cx += c.measureText(s).width; } }
// хөрсний хээ (тогтмол псевдо-санамсаргүй)
function soilPat(c, pat, x0, y0, x1, y1, seed) {
  let s = 1234 + seed * 977; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = Math.min(1400, ((x1 - x0) * (y1 - y0) / 90) | 0);
  for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    if (pat === "clay") { c.fillStyle = "rgba(40,30,20,.2)"; c.fillRect(x, y, 11, 2); }
    else if (pat === "sand") { c.fillStyle = "rgba(70,50,25,.34)"; c.fillRect(x, y, 2.4, 2.4); }
    else if (pat === "grav") { if (i % 2) continue; c.strokeStyle = "rgba(55,45,35,.5)"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, 3 + rnd() * 5, 2 + rnd() * 3, rnd() * 3, 0, TAU); c.stroke(); }
    else { c.fillStyle = rnd() > 0.5 ? "rgba(20,15,10,.35)" : "rgba(255,255,255,.16)"; c.fillRect(x, y, 3 + rnd() * 6, 2 + rnd() * 4); } }
}
GE.pile = (X) => {
  // A — талбайн туршилт М 1:10 (1 нэгж = 1 м); B — хөрсний профилийн зүсэлт (хувьсах масштаб)
  const YG = 1.8, PX = -2.6, PZ = -0.6, ZF = 2.2, XA0 = -8.4, XA1 = 3.0, ZA0 = -3.2, NW = 1.2, YH = YG + 0.4, JH = 0.42, YMB = 3.1, HB = 0.8, YLC = YMB - 0.27;
  const BX0 = 3.8, BX1 = 8.2, BZ0 = -1.0, BZ1 = 1.0, BH = 7.2, BPX = 160, CW = 704, CH = 1152, CS = 84, XPB = BX0 + 0.85, NX0 = 205, NXW = 140, NLV = PNE / 2, RAMP = 0.45, HOLD = 1.15;
  const GA = [0.25, 0.75, 1.25, 1.75].map((f) => f * Math.PI); // индикаторын байрлалын өнцөг (45°, 135°, 225°, 315°)
  const prof = () => PPROF[X.p.prof] || PPROF.ulb, pty = () => PTYP[X.p.ptype] || PTYP.bored;
  const Dp = () => clamp(+X.p.D || 0.6, 0.3, 1.2), Lp = () => clamp(+X.p.L || 12, 6, 30), Dmm = () => Dp() * 1000;
  const kS = () => prof().fS[X.p.ptype] ?? 1, kB = () => prof().fB[X.p.ptype] ?? 1;
  const O = { N: new Float64Array(PNE + 1), W: new Float64Array(PNE + 1), t: new Float64Array(PNE), Qb: 0 };
  const NA = new Float64Array(PNE + 1), NB = new Float64Array(PNE + 1), NC = new Float64Array(PNE + 1), NT = new Float64Array(PNE + 1);
  const TA = new Float64Array(PNE), TB = new Float64Array(PNE), TC = new Float64Array(PNE), TT = new Float64Array(PNE);
  let QbA = 0, QbB = 0, QbC = 0, QbT = 0;

  /* ---- материал ---- */
  const soilA = own(X, "#6b5a45", { r: 0.95 }), soilB = own(X, "#a39276", { r: 0.95 }), topM = own(X, "#7d6a4f", { r: 1 });
  const concM = X.mat("#a29d93", { r: 0.85 }), plM = X.mat("#6b7280", { m: 0.75, r: 0.35 });
  const blkM = new T.MeshStandardMaterial({ color: X.col("#a8a29e"), roughness: 0.85, metalness: 0 });
  const bx = (w, h, d, m, x, y, z, p) => { const b = X.box(w, h, d, m); b.position.set(x, y, z); (p || X.g).add(b); return b; };
  const xL = PX - NW, xR = PX + NW, dm = new T.Object3D();

  /* ---- 3D A: хөрс, нүх (гадасны урд талыг ухаж зүсэлт харуулна) ---- */
  const aBack = bx(XA1 - XA0, YG, PZ - ZA0, soilA, (XA0 + XA1) / 2, 0, (ZA0 + PZ) / 2);
  const aLf = bx(xL - XA0, YG, ZF - PZ, soilA, (XA0 + xL) / 2, 0, (PZ + ZF) / 2), aRt = bx(XA1 - xR, YG, ZF - PZ, soilA, (xR + XA1) / 2, 0, (PZ + ZF) / 2);
  [[XA1 - XA0, PZ - ZA0, (XA0 + XA1) / 2, (ZA0 + PZ) / 2], [xL - XA0, ZF - PZ, (XA0 + xL) / 2, (PZ + ZF) / 2], [XA1 - xR, ZF - PZ, (xR + XA1) / 2, (PZ + ZF) / 2]].forEach(([w, d, x, z]) => bx(w, 0.025, d, topM, x, YG, z));
  [aBack, aLf, aRt].forEach((b) => X.tag(b, "Талбайн хөрс (М 1:10): гадасны урд талыг ухаж зүсэлтийг харуулав"));
  const [afc, afx] = canvas(1140, 180), atex = ctex(afc);
  X.add(new T.Mesh(new T.PlaneGeometry(XA1 - XA0, YG), new T.MeshStandardMaterial({ map: atex, roughness: 0.95, transparent: true, alphaTest: 0.5 })), (XA0 + XA1) / 2, YG / 2, ZF + 0.004);
  const [nbc, nbx] = canvas(240, 180), nbtex = ctex(nbc);
  X.add(new T.Mesh(new T.PlaneGeometry(2 * NW, YG), new T.MeshStandardMaterial({ map: nbtex, roughness: 0.95 })), PX, YG / 2, PZ + 0.004);
  const [nsc, nsx] = canvas(280, 180), nstex = ctex(nsc), nsM = new T.MeshStandardMaterial({ map: nstex, roughness: 0.95 });
  X.add(new T.Mesh(new T.PlaneGeometry(ZF - PZ, YG), nsM), xL + 0.004, YG / 2, (PZ + ZF) / 2, Math.PI / 2);
  X.add(new T.Mesh(new T.PlaneGeometry(ZF - PZ, YG), nsM), xR - 0.004, YG / 2, (PZ + ZF) / 2, -Math.PI / 2);

  /* ---- туршилтын гадас, толгой, домкрат, хүч хэмжигч ---- */
  const pileC = X.add(X.cyl(1, 1, 1, concM, { seg: 36 }), PX, 0.01, PZ), pileS = X.add(X.box(1, 1, 1, concM), PX, 0.01, PZ);
  [pileC, pileS].forEach((m) => X.tag(m, "Туршилтын гадас (зүсэлтэд дээд 1.8 м нь харагдана; бүтэн уртыг баруун талын профильд)"));
  const headG = new T.Group(); X.add(headG, PX, 0, PZ);
  const capC = X.cyl(1, 1, 0.05, plM, { seg: 36 }), capS = X.box(1, 0.05, 1, plM); capC.position.y = capS.position.y = YH; headG.add(capC, capS);
  [capC, capS].forEach((m) => X.tag(m, "Ган толгойвч хавтан — гадасны толгойг тэгшилж, ачааллыг жигд дамжуулна"));
  const brk = GA.map(() => { const b = X.box(1, 0.025, 0.07, "#9ca3af", { m: 0.8, r: 0.3 }); headG.add(b); X.tag(b, "Индикаторын тулгуур өнцөгт (гадасны толгойд гагнасан)"); return b; });
  const jackB = X.cyl(1, 1, JH, "#1d4ed8", { m: 0.5, r: 0.35 }); jackB.position.y = YH + 0.05; headG.add(jackB);
  const jackFit = X.cyl(0.035, 0.035, 0.2, "#111827"); jackFit.rotation.z = Math.PI / 2; headG.add(jackFit);
  const ram = X.add(X.cyl(1, 1, 1, "#d1d5db", { m: 0.85, r: 0.2, seg: 24 }));
  const cell = X.add(X.cyl(1, 1, 0.2, "#f59e0b", { m: 0.4, r: 0.4 }), PX, YLC, PZ); X.tag(cell, "Хүч хэмжигч (load cell), нарийвчлал 0.1 %");
  const seat = X.add(X.sphere(0.075, "#e5e7eb", { m: 0.9, r: 0.2 }), PX, YMB - 0.055, PZ); X.tag(seat, "Бөмбөрцөг суурь — хазайлтыг нөхөж, ачааллыг тэнхлэгийн дагуу өгнө");
  X.add(X.box(0.62, 0.035, 0.5, plM), PX, YMB - 0.035, PZ);
  const mainB = ibeam(X, 1, HB, 0.55, "#1e4f80"); X.add(mainB, PX, YMB, PZ); X.tag(mainB, "Үндсэн туршилтын ган дам нуруу (домкратын урвалыг авна)");

  /* ---- кентлидж: модон тулгуур, тавцангийн дам нуруу, хөндлөн дам нуруу, блок ---- */
  const kG = new T.Group(); X.add(kG);
  const crib = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), X.mat("#9a6a3a", { r: 0.9 }), 40); kG.add(crib);
  { let i = 0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let l = 0; l < 5; l++) for (let j = 0; j < 2; j++) { const a = l % 2 === 0, o = j ? 0.37 : -0.37;
      dm.position.set(PX + sx * 3.6 + (a ? 0 : o), YG + 0.025 + l * 0.255 + 0.1275, PZ + sz * 1.5 + (a ? o : 0)); dm.scale.set(a ? 1.0 : 0.25, 0.25, a ? 0.25 : 1.0); dm.updateMatrix(); crib.setMatrixAt(i++, dm.matrix); }
    crib.instanceMatrix.needsUpdate = true; }
  X.tag(crib, "Модон шпалан тулгуур — кентлиджийн жинг газарт дамжуулна (гадаснаас ≥ 2.5 м)");
  [-3.6, 3.6].forEach((dx) => { const gd = ibeam(X, 4.6, HB, 0.45, "#2f5d8a"); gd.rotation.y = Math.PI / 2; gd.position.set(PX + dx, YMB, PZ); kG.add(gd); X.tag(gd, "Тавцангийн захын дам нуруу — кентлиджийг шпалан тулгуур дээр тээнэ"); });
  for (let a = 0; a < 5; a++) { const cb = ibeam(X, 9.2, 0.4, 0.26, "#3b6ea5"); cb.position.set(PX, YMB + HB, PZ - 1.6 + a * 0.8); kG.add(cb); X.tag(cb, "Хөндлөн дам нуруу (дунд нь үндсэн дам нуруун дээр тулна)"); }
  const blk = new T.InstancedMesh(new T.BoxGeometry(1.96, 0.97, 1.06), blkM, 120); kG.add(blk);
  { const cc = X.col("#ffffff"), Z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 120; i++) { const v = 0.86 + 0.14 * (((i * 7919) % 13) / 12); cc.setRGB(0.2 * v, 0.19 * v, 0.175 * v); blk.setColorAt(i, cc); blk.setMatrixAt(i, Z); } blk.instanceColor.needsUpdate = true; blk.count = 0; }

  /* ---- анкер гадас + хос туслах дам нуруу ---- */
  const aG = new T.Group(); X.add(aG);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => { const x = PX + sx * 3.3, z = PZ + sz * 1.3;
    const h = X.cyl(0.3, 0.3, 0.32, concM, { seg: 24 }); h.position.set(x, YG - 0.02, z); aG.add(h); X.tag(h, "Анкер (татлагын) гадас — туршилтын гадаснаас ≥ 5D ба ≥ 2.5 м зайд");
    const b = X.cyl(0.04, 0.04, YMB + HB + 0.9 - (YG + 0.3), "#b45309", { m: 0.8, r: 0.3, seg: 10 }); b.position.set(x, YG + 0.3, z); aG.add(b); X.tag(b, "Анкер шон (өндөр бат бэхийн арматур Ø50)");
    const pl = X.box(0.6, 0.05, 0.34, plM); pl.position.set(x, YMB + HB + 0.7, z); aG.add(pl);
    const nut = X.cyl(0.08, 0.08, 0.1, "#374151", { m: 0.7, seg: 6 }); nut.position.set(x, YMB + HB + 0.75, z); aG.add(nut); });
  [-1, 1].forEach((sx) => [-0.17, 0.17].forEach((dx) => { const sb = ibeam(X, 3.4, 0.7, 0.24, "#2f5d8a"); sb.rotation.y = Math.PI / 2; sb.position.set(PX + sx * 3.3 + dx, YMB + HB, PZ); aG.add(sb); X.tag(sb, "Хос туслах дам нуруу — анкер шонгоор татагдана"); }));

  /* ---- жишиг дам нуруу, 4 индикатор ---- */
  const refM = X.mat("#e5e7eb", { m: 0.6, r: 0.35 });
  const refB = [0, 1].map(() => { const b = X.add(X.box(5.6, 0.1, 0.1, refM), PX, YG + 0.2, PZ); X.tag(b, "Жишиг дам нуруу — тулгуур нь туршилтын гадаснаас ≥ 2.5 м зайд"); return b; });
  const stk = [0, 1, 2, 3].map(() => X.add(X.box(0.07, 0.24, 0.07, "#64748b"), PX, YG - 0.02, PZ));
  const gg = GA.map((a, i) => { const d = dial(X, { r: 0.1, rev: 1, stem: 0.12, div: "0.01 мм" }); X.add(d.g); X.tag(d.g, `Индикатор s${"₁₂₃₄"[i]} (хуваарь 0.01 мм, явц 50 мм)`); d.tip = d.g.children[7]; d.tip0 = d.tip.position.y;
    d.v = X.add(rod(X, 0.013, "#9aa3ad", { m: 0.8 })); d.h = X.add(rod(X, 0.013, "#9aa3ad", { m: 0.8 })); d.cl = X.add(X.box(0.08, 0.035, 0.035, "#475569")); return d; });

  /* ---- насос, манометр, хоолой, өгөгдөл бүртгэгч ---- */
  const pump = new T.Group(); X.add(pump, -7.6, YG, 1.55);
  pump.add(X.box(0.7, 0.18, 0.4, "#b91c1c", { m: 0.3 })); const pc = X.cyl(0.1, 0.1, 0.5, "#dc2626", { m: 0.4 }); pc.position.set(0.15, 0.18, 0); pump.add(pc);
  const lever = new T.Group(); lever.position.set(0.15, 0.68, 0); pump.add(lever); lever.add(X.box(0.05, 0.05, 0.05, "#111827")); lever.add(seg(rod(X, 0.025, "#111827"), 0, 0, 0, -0.62, 0.3, 0));
  const pg = dial(X, { r: 0.13, rev: 1, stem: 0.05, div: "МПа" }); pg.g.position.set(-0.2, 0.55, 0.05); pump.add(pg.g);
  X.tag(pump, "Гидравлик гар насос ба манометр");
  let hose = null;
  const lg = X.device({ w: 1.1, h: 0.75, d: 0.7, color: "#e9edf3", screen: { w: 0.95, h: 0.45, y: 0.45, bg: "#06140d", px: 300 } }); X.add(lg.g, 2.35, YG, 1.45, -0.3);
  X.tag(lg.g, "Өгөгдөл бүртгэгч: хүч, суулт, хугацаа");
  X.add(X.tube([[2.05, YG + 0.4, 1.2], [1.75, YG + 0.07, 0.6], [-0.85, YG + 0.07, -0.3], [-0.95, 2.6, -0.5], [-1.5, 2.95, -0.6], [PX + 0.2, 2.9, PZ]], 0.02, "#111827"));

  /* ---- 3D B: хөрсний профилийн зүсэлт (гадасны бүтэн урт) ---- */
  const colB = bx(BX1 - BX0, BH, BZ1 - BZ0, soilB, (BX0 + BX1) / 2, 0, (BZ0 + BZ1) / 2); bx(BX1 - BX0, 0.025, BZ1 - BZ0, topM, (BX0 + BX1) / 2, BH, (BZ0 + BZ1) / 2);
  X.tag(colB, "Хөрсний профиль ба гадас (масштабтай зүсэлт): давхарга, УГТ, хажуугийн үрэлт τ(z), тэнхлэгийн хүч N(z)");
  const [bcv, bcx] = canvas(CW, CH), btex = ctex(bcv), [gcv, gcx] = canvas(CW, CH);
  const bFace = X.add(new T.Mesh(new T.PlaneGeometry(BX1 - BX0, BH), new T.MeshStandardMaterial({ map: btex, roughness: 0.9 })), (BX0 + BX1) / 2, BH / 2, BZ1 + 0.004);
  X.tag(bFace, "Зүсэлт: давхарга бүрийн f_s, Q_s, ёроолын q_b; улаан — туршилтын N(z), тасархай ягаан — Q_ult үеийн тооцооны N(z)");
  const hcG = new T.CylinderGeometry(1, 1, 1, 24, 1, false, -Math.PI / 2, Math.PI); hcG.translate(0, -0.5, 0);
  const hsG = new T.BoxGeometry(1, 1, 0.5); hsG.translate(0, -0.5, 0.25);
  const pbC = X.add(new T.Mesh(hcG, concM), XPB, BH, BZ1), pbS = X.add(new T.Mesh(hsG, concM), XPB, BH, BZ1);
  [pbC, pbS].forEach((m) => X.tag(m, "Гадас (профилийн масштабаар, өргөнийг ×1.5)"));
  const coneG = new T.ConeGeometry(1, 1, 10); coneG.translate(0, 0.5, 0);
  const fr = new T.InstancedMesh(coneG, basic(X, { c: "#f97316" }), 2 * NLV); fr.frustumCulled = false; X.add(fr);
  { const Z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 2 * NLV; i++) fr.setMatrixAt(i, Z); }
  X.tag(fr, "Хажуугийн үрэлт τ(z) — хөрс гадсыг дээш барина (сумны урт ∝ мобилизацлагдсан τ)");
  const arM = basic(X, { c: "#b45309" }), hdM = basic(X, { c: "#dc2626" });
  const bArr = new T.Group(); X.add(bArr); const bSh = X.cyl(0.045, 0.045, 1, arM, { seg: 10 }), bCo = new T.Mesh(coneG, arM); bCo.scale.set(0.11, 0.18, 0.11); bCo.position.y = -0.18; bArr.add(bSh, bCo);
  X.tag(bArr, "Ёроолын эсэргүүцэл Q_b (сумны урт ∝ Q_b)");
  const hArr = new T.Group(); X.add(hArr); const hSh = X.cyl(0.035, 0.035, 1, hdM, { seg: 10 }), hCo = new T.Mesh(coneG, hdM); hCo.rotation.x = Math.PI; hCo.scale.set(0.09, 0.18, 0.09); hCo.position.y = 0.18; hSh.position.y = 0.18; hArr.add(hSh, hCo);
  X.tag(hArr, "Толгойн ачаалал P");
  const posA = [PX, 8, PZ], lblA = X.label("", posA, { cls: "big" }), lblB = X.label("", [(BX0 + BX1) / 2, BH + 0.75, BZ1]);

  /* ---- төлөв ---- */
  let M = null, PmT = 0, PmP = 0, pred = [], dP = 100, Nst = 10, Pplan = 1000, nLay = 1, steel = false, Wk = 0, Pjack = 1000, limTxt = "";
  let st = "idle", plan = [], stepI = -1, tq = 0, cur = null, data = [], sNow = 0, pNow = 0, sCreep = 0, tTot = 0, tSim = 0, Ptop = 0, sTop = 0, fail = "", res = null, dirty = true;
  let rj = 0.18, sB = 0.3, zMax = 20, rB = 0.1;
  const gDraw = gate(8), gScr = gate(10);
  const Pref = () => Math.max(Pplan, M ? M.c.Qult : 0, 1);
  const kpx = () => sB * BPX;

  /* ---- канвас ---- */
  function strata(c, W, H, k, x0 = 0) {
    const P = prof(); let z = 0;
    P.L.forEach((l, i) => { const y0 = z * k, y1 = Math.min(H, (z + l.t) * k); z += l.t; if (y0 >= H) return;
      c.fillStyle = l.col; c.fillRect(x0, y0, W - x0, y1 - y0); soilPat(c, l.pat, x0, y0, W, y1, i);
      if (i) { c.strokeStyle = "rgba(30,20,10,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(W, y0); c.stroke(); } });
    const yw = P.zw * k;
    if (yw < H) { c.fillStyle = "rgba(40,110,200,.13)"; c.fillRect(x0, yw, W - x0, H - yw); c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.setLineDash([12, 8]); c.beginPath(); c.moveTo(x0, yw); c.lineTo(W, yw); c.stroke(); c.setLineDash([]); }
    return yw;
  }
  function drawA() {
    const c = afx, W = 1140, H = 180, P = prof(); c.clearRect(0, 0, W, H);
    const yw = strata(c, W, H, 100);
    let z = 0; P.L.forEach((l) => { const y0 = z * 100, y1 = Math.min(H, (z + l.t) * 100); z += l.t; if (y0 < H && y1 - y0 > 26) txt(c, l.n, (xR - XA0) * 100 + 14, (y0 + y1) / 2, { f: F(21, 800), c: "#ffffff", halo: "rgba(0,0,0,.5)" }); });
    if (yw < H) txt(c, `▽ УГТ ${P.zw.toFixed(1)} м`, W - 14, yw - 14, { f: F(20, 800), c: "#1d4ed8", a: "right", halo: "rgba(255,255,255,.75)" });
    txt(c, "Туршилтын талбай · М 1:10", 14, 22, { f: F(21, 800), c: "#ffffff", halo: "rgba(0,0,0,.5)" });
    c.fillStyle = "#0f172a"; c.fillRect(14, 158, 100, 9); c.fillStyle = "#ffffff"; c.fillRect(64, 160, 50, 5); txt(c, "1 м", 124, 162, { f: F(18, 800), c: "#ffffff", halo: "rgba(0,0,0,.6)" });
    c.clearRect((xL - XA0) * 100, 0, 2 * NW * 100, H); atex.needsUpdate = true;
    strata(nbx, 240, 180, 100); nbtex.needsUpdate = true;
    strata(nsx, 280, 180, 100); txt(nsx, `гадас ↓ L = ${Lp()} м`, 140, 150, { f: F(20, 800), c: "#ffffff", a: "center", halo: "rgba(0,0,0,.6)" }); nstex.needsUpdate = true;
  }
  // B-ийн суурь зураг (параметр өөрчлөгдөхөд л): давхарга, шугам, тооцооны утга, Q_ult үеийн N(z)
  function bgB() {
    const c = gcx, P = prof(), Lq = Lp(), k = kpx(), cp = M.c, Hs = CH - CS, Pr = Pref(), dz = Lq / PNE; c.clearRect(0, 0, CW, CH);
    const yw = strata(c, CW, Hs, k, 58);
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 58, Hs); c.fillRect(0, Hs, CW, CS); c.fillStyle = "#334155"; c.fillRect(0, Hs, CW, 3);
    // гүний шугам
    const stp = [1, 2, 5, 10].find((v) => v * k >= 52) || 10; c.strokeStyle = "#334155";
    for (let z = 0; z <= zMax + 1e-9; z += 1) { const y = z * k, mj = z % stp === 0; if ((!mj && k < 9) || y > Hs) continue; c.lineWidth = mj ? 3 : 1.5; c.beginPath(); c.moveTo(58, y); c.lineTo(mj ? 36 : 47, y); c.stroke(); if (mj && z > 0) txt(c, String(z), 32, y, { f: F(24, 800), a: "right", c: "#0f172a" }); }
    txt(c, "z, м", 4, 14, { f: F(19, 800), c: "#334155" });
    // давхаргын шошго ба тооцоо
    let z = 0; P.L.forEach((l, i) => { const y0 = z * k, y1 = Math.min(Hs, (z + l.t) * k); z += l.t; if (y0 >= Hs - 30) return;
      const ly = cp.lay.find((q) => q.i === i), lines = [[[l.s, 0]]];
      if (l.k === "fill") lines.push([["үрэлт тооцохгүй", 0]]);
      else lines.push(l.k === "clay" ? [["s", 0], ["u", 1], [` ${l.su} кПа${ly ? ` · α ${ly.c.toFixed(2)}` : ""}`, 0]] : [[`φ′ ${l.phi}°${ly ? ` · β ${ly.c.toFixed(2)}` : ""}`, 0]]);
      if (ly && ly.Q > 0.5) lines.push([["f", 0], ["s", 1], [` ≈ ${ly.fs.toFixed(0)} кПа`, 0]], [["Q", 0], ["s", 1], [` = ${ly.Q.toFixed(0)} кН`, 0]]);
      if (cp.b.i === i) lines.push([["q", 0], ["b", 1], [` = ${cp.b.q.toFixed(0)} кПа`, 0]], [["Q", 0], ["b", 1], [` = ${cp.Qb.toFixed(0)} кН`, 0]]);
      const lh = 33, av = y1 - y0 - 6; if (av < 26) return; const n = clamp(Math.floor(av / lh), 1, lines.length);
      lines.slice(0, n).forEach((pt, j) => txs(c, pt, 360, y0 + 4 + lh * (j + 0.5), { fs: j ? 26 : 30, w: j ? 700 : 800, c: j ? "#1f2937" : "#0f172a", halo: "rgba(255,255,255,.78)", hw: 6 })); });
    if (yw < Hs) txt(c, `▽ УГТ ${P.zw.toFixed(1)} м`, NX0 + 6, yw - 16, { f: F(22, 800), c: "#1d4ed8", halo: "rgba(255,255,255,.8)", hw: 5 });
    // N(z) тэнхлэг, Q_ult үеийн тооцооны тархалт
    const Lpx = Lq * k; c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(NX0, 0); c.lineTo(NX0, Lpx); c.stroke();
    c.setLineDash([10, 7]); c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.beginPath(); let N = cp.Qult; c.moveTo(NX0 + N / Pr * NXW, 0);
    for (let i = 0; i < PNE; i++) { N -= M.Rs[i]; c.lineTo(NX0 + Math.max(0, N) / Pr * NXW, (i + 1) * dz * k); } c.stroke(); c.setLineDash([]);
    txt(c, "N(z)", NX0 + 6, 18, { f: F(22, 800), c: "#0f172a", halo: "rgba(255,255,255,.8)", hw: 5 });
    c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(58, Lpx); c.lineTo(NX0 + NXW, Lpx); c.stroke(); c.setLineDash([]);
    txt(c, `L = ${Lq} м`, NX0 + 6, Lpx + 46, { f: F(22, 800), c: "#0f172a", halo: "rgba(255,255,255,.8)", hw: 5 });
    txt(c, `Зүсэлт М ≈ 1:${Math.round(10 / sB)} (гадасны өргөн ×1.5)`, 14, Hs + 26, { f: F(24, 800), c: "#0f172a" });
    c.fillStyle = "#dc2626"; c.fillRect(14, Hs + 56, 34, 5); txt(c, "N(z) туршилт", 54, Hs + 58, { f: F(21, 700), c: "#0f172a" });
    c.strokeStyle = "#7c3aed"; c.lineWidth = 4; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(232, Hs + 58); c.lineTo(270, Hs + 58); c.stroke(); c.setLineDash([]); txs(c, [["N", 0], ["ult", 1], [" тооц.", 0]], 276, Hs + 58, { fs: 21, c: "#0f172a" });
    c.fillStyle = "#f97316"; c.beginPath(); c.moveTo(440, Hs + 68); c.lineTo(450, Hs + 46); c.lineTo(460, Hs + 68); c.fill(); txt(c, "τ(z)", 466, Hs + 58, { f: F(21, 700), c: "#0f172a" });
    dirty = true;
  }
  function drawB() {
    const c = bcx, Lq = Lp(), dz = Lq / PNE, k = kpx(), Pr = Pref();
    c.drawImage(gcv, 0, 0);
    if (pNow > 0.5) {
      c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath();
      for (let i = 0; i <= PNE; i++) { const x = NX0 + Math.max(0, NC[i]) / Pr * NXW, y = i * dz * k; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
      txt(c, `${pNow.toFixed(0)} кН`, NX0 + 4, 48, { f: F(22, 800), c: "#b91c1c", halo: "rgba(255,255,255,.85)", hw: 5 });
      txs(c, [["Q", 0], ["b", 1], [` ${QbC.toFixed(0)}`, 0]], NX0 + 6, Lq * k + 20, { fs: 22, w: 800, c: "#92400e", halo: "rgba(255,255,255,.85)", hw: 5 });
    }
    btex.needsUpdate = true;
  }
  // B: үрэлтийн сум, ёроолын ба толгойн сум (өгөгдөл өөрчлөгдөхөд л)
  function updB() {
    const Lq = Lp(), dz = Lq / PNE, per = M.c.per, k = sB; let tref = 10; for (let i = 0; i < PNE; i++) tref = Math.max(tref, kS() * M.Rs[i] / (per * dz));
    for (let j = 0; j < NLV; j++) { const t = (TC[2 * j] + TC[2 * j + 1]) / (2 * per * dz), zc = (2 * j + 1) * dz, h = t > 0.3 ? 0.06 + 0.34 * t / tref : 0, y = BH - zc * k - h / 2;
      for (let s = 0; s < 2; s++) { dm.position.set(XPB + (s ? 1 : -1) * (rB + 0.1), y, BZ1 + 0.07); dm.scale.set(h ? 0.045 : 0, h || 1e-4, h ? 0.045 : 0); dm.updateMatrix(); fr.setMatrixAt(2 * j + s, dm.matrix); } }
    fr.instanceMatrix.needsUpdate = true;
    const lb = QbC > 0.5 ? 0.1 + 1.1 * QbC / Pref() : 0; bArr.visible = lb > 0; bArr.position.set(XPB, BH - Lq * k, BZ1 + 0.1); bSh.scale.set(1, Math.max(lb, 1e-3), 1); bSh.position.y = -0.18 - lb;
    const ph = pNow > 0.5 ? 0.12 + 0.9 * pNow / Pref() : 0; hArr.visible = ph > 0; hArr.position.set(XPB, BH + 0.4 * k + 0.01, BZ1 + 0.05); hSh.scale.set(1, Math.max(ph, 1e-3), 1);
  }

  /* ---- байрлал ---- */
  function mkHose() {
    if (hose) { X.g.remove(hose); hose.geometry.dispose(); }
    hose = X.add(X.tube([[-7.25, YG + 0.12, 1.55], [-6.3, YG + 0.07, 2.0], [-4.6, YG + 0.07, 1.9], [-4.0, YG + 0.07, -0.1], [-3.55, YH + 0.05, PZ], [PX - rj - 0.17, YH + 0.15, PZ]], 0.03, "#111827"));
    X.tag(hose, "Өндөр даралтын гидравлик хоолой");
  }
  function placeRig() {
    const D = Dp(), R = D / 2, circ = pty().circ, rIn = circ ? R : R * Math.SQRT2, kent = X.p.reac !== "anch";
    pileC.visible = capC.visible = circ; pileS.visible = capS.visible = !circ;
    pileC.scale.set(R, YH - 0.01, R); pileS.scale.set(D, YH - 0.01, D);
    const rc = Math.max(R + 0.05, rj + 0.06), sq = Math.max(D + 0.1, 2 * (rj + 0.06)); capC.scale.set(rc, 1, rc); capS.scale.set(sq, 1, sq);
    jackB.scale.set(rj, 1, rj); cell.scale.set(rj * 0.85, 1, rj * 0.85); jackFit.position.set(-rj + 0.02, YH + 0.15, 0);
    jackB.userData.tag = `Гидравлик домкрат ${Pjack} кН`;
    const rt = Math.max(rIn + 0.17, (circ ? rc : sq / 2 * Math.SQRT2) + 0.1, rj + 0.2), zr = rt * Math.SQRT1_2 + 0.32;
    GA.forEach((a, i) => { const ca = Math.cos(a), sa = Math.sin(a), b = brk[i], r0 = rIn - 0.02, r1 = rt + 0.06;
      b.scale.set(r1 - r0, 1, 1); b.position.set(sa * (r0 + r1) / 2, YH - 0.12, ca * (r0 + r1) / 2); b.rotation.y = a - Math.PI / 2;
      const d = gg[i], gx = PX + sa * rt, gz = PZ + ca * rt, gy = YH - 0.095 - d.tipY, zb = PZ + (ca > 0 ? zr : -zr);
      d.g.position.set(gx, gy, gz); seg(d.v, gx + 0.06, gy - 0.12, gz, gx + 0.06, YG + 0.33, gz); seg(d.h, gx + 0.06, YG + 0.33, gz, gx + 0.06, YG + 0.33, zb); d.cl.position.set(gx + 0.03, gy - 0.17, gz); });
    refB[0].position.z = PZ + zr; refB[1].position.z = PZ - zr; stk.forEach((s, i) => s.position.set(PX + (i % 2 ? 2.6 : -2.6), YG - 0.02, PZ + (i < 2 ? zr : -zr)));
    kG.visible = kent; aG.visible = !kent; mainB.scale.x = kent ? 6.4 : 7.3;
    let i = 0; if (kent) for (let l = 0; l < nLay; l++) for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { dm.position.set(PX - 4 + a * 2, YMB + HB + 0.4 + l + 0.485, PZ - 1.65 + b * 1.1); dm.scale.set(1, 1, 1); dm.updateMatrix(); blk.setMatrixAt(i++, dm.matrix); }
    blk.count = i; blk.instanceMatrix.needsUpdate = true;
    blk.userData.tag = steel ? `Кентлидж — ган блок 2.0×1.0×1.1 м (≈ 17 т), ${nLay} давхар, W ≈ ${(Wk / 1000).toFixed(1)} МН` : `Кентлидж — бетон блок 2.0×1.0×1.1 м (≈ 5.4 т), ${nLay} давхар, W ≈ ${(Wk / 1000).toFixed(1)} МН`;
    const top = kent ? YMB + HB + 0.4 + nLay : YMB + HB + 0.9; posA[1] = Math.min(top + 0.55, 9.4); posA[2] = top + 0.55 > 9.4 ? PZ + 2.6 : PZ;
    const k = sB, yt = BH + 0.4 * k, len = (0.4 + Lp()) * k;
    pbC.visible = circ; pbS.visible = !circ; pbC.scale.set(rB, len, rB); pbS.scale.set(2 * rB, len, 2 * rB); pbC.position.y = pbS.position.y = yt;
    mkHose(); dirty = true;
  }
  function placeDyn() {
    const s = sNow / 1000; headG.position.y = -s; pileC.position.y = pileS.position.y = 0.01 - s;
    const yb = YH + 0.05 + JH - s; ram.position.set(PX, yb, PZ); ram.scale.set(rj * 0.62, Math.max(0.01, YLC - yb), rj * 0.62);
    gg.forEach((d, i) => { const v = sNow * (1 + 0.03 * Math.cos(GA[i] - 0.6)); d.set(v); d.tip.position.y = d.tip0 - v / 1000; });
    pg.set(0.85 * pNow / Math.max(1, Pjack));
  }

  /* ---- тооцоо, хөтөлбөр ---- */
  const step2 = (v) => { const m = 10 ** (Math.floor(Math.log10(Math.max(v, 1))) - 1); return (v / m >= 50 ? 5 : 2) * m; };
  function rebuild() {
    const P = prof(), y = pty(), D = Dp(), Lq = Lp();
    M = pModel(P, y, D, Lq);
    const wmax = 0.3 * D * 1000; PmT = pHead(M, wmax, kS(), kB(), O); PmP = pHead(M, wmax, 1, 1, O);
    pred = [[0, 0]]; for (let i = 1; i <= 14; i++) { const Pi = PmP * i / 14 * 0.985, r = pSolve(M, Pi, 1, 1, O); if (!r.ok || r.s > 0.15 * D * 1000 + 10) break; pred.push([+Pi.toFixed(1), +r.s.toFixed(2)]); }
    const c = M.c, proof = X.p.loadTo === "proof", Qa = c.Qult / clamp(+X.p.FS || 2.5, 1.5, 4);
    Nst = proof ? 8 : 10; const v = (proof ? 2 * Qa : 1.4 * c.Qult) / Nst, sp = step2(v); dP = Math.max(5, Math.ceil(v / sp) * sp);
    limTxt = "";
    if (X.p.reac === "anch") { nLay = 0; steel = false; Wk = 0; }
    else { const need = 1.2 * Nst * dP - 80; let n = Math.ceil(need / 1056); steel = n > 6; if (steel) n = Math.ceil(need / 3388); nLay = clamp(n, 1, 6); Wk = nLay * (steel ? 3388 : 1056) + 80;
      if (Wk < 1.2 * Nst * dP - 1e-6) { const v2 = Wk / 1.2 / Nst, s2 = step2(v2); dP = Math.max(5, Math.floor(v2 / s2) * s2); limTxt = `Кентлидж ${(Wk / 1000).toFixed(1)} МН-оос хэтрэхгүй тул P<sub>max</sub>-ийг ${Nst * dP} кН-оор хязгаарлав — анкер гадас ашиглахыг зөвлөнө.`; } }
    Pplan = Nst * dP;
    const JK = [500, 1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000]; Pjack = JK.find((j) => j >= 1.2 * Pplan) || 30000 * Math.ceil(1.2 * Pplan / 30000);
    rj = 0.11 + 0.05 * Math.sqrt(Math.min(Pjack, 30000) / 1000);
    zMax = Math.ceil((Lq + Math.max(3, 0.2 * Lq)) / 2) * 2; sB = (BH - CS / BPX - 0.05) / zMax; rB = clamp(D / 2 * sB * 1.5, 0.05, 0.2);
    soilA.color.copy(X.col(P.L[pLay(P, 1.0)].col)); soilB.color.copy(X.col(P.L[pLay(P, Lq * 0.6)].col));
    blkM.color.copy(X.col(steel ? "#6b6f76" : "#ffffff")); blkM.metalness = steel ? 0.55 : 0; blkM.roughness = steel ? 0.5 : 0.85;
    drawA(); bgB(); placeRig();
  }
  function resetTest() {
    st = "idle"; plan = []; for (let k = 1; k <= Nst; k++) plan.push({ k: "L", P: k * dP });
    stepI = -1; tq = 0; cur = null; data = []; sNow = pNow = 0; sCreep = 0; tTot = 0; tSim = 0; Ptop = sTop = 0; fail = ""; res = null;
    NA.fill(0); NB.fill(0); NC.fill(0); NT.fill(0); TA.fill(0); TB.fill(0); TC.fill(0); TT.fill(0); QbA = QbB = QbC = QbT = 0; dirty = true;
    X.act("go", { on: false, n: "Ачааллын туршилт" });
  }
  function mixN(u) { for (let i = 0; i <= PNE; i++) NC[i] = lerp(NA[i], NB[i], u); for (let i = 0; i < PNE; i++) TC[i] = lerp(TA[i], TB[i], u); QbC = lerp(QbA, QbB, u); dirty = true; }
  function beginStep() {
    const it = plan[stepI], s0 = sNow; NA.set(NC); TA.set(TC); QbA = QbC; tq = 0; tSim = 0;
    if (it.k === "L") {
      const r = pSolve(M, it.P, kS(), kB(), O); NB.set(O.N); TB.set(O.t); QbB = O.Qb;
      if (!r.ok) { cur = { k: "F", P0: pNow, P: PmT, s0, s1: Math.max(s0 + 25, 0.1 * Dmm() + 6), th: 30 }; return; }
      // шатны суулт: 70 % агшин зуур + 30 % τ хугацааны тогтмолтой + мөлхөлт c·lg(1 + t); нөхцөлт тогтворжилт (ГОСТ 5686)
      const rho = it.P / Math.max(1, PmT), tau = (2 + 6 * M.cf) * (1 + 3 * rho ** 4), cr = 0.01 + 0.9 * rho ** 6, rl = M.cf > 0.5 ? 0.1 / 60 : 0.1 / 30, d = Math.max(0, r.s + sCreep - s0);
      const rate = (t) => 0.3 * d / tau * Math.exp(-t / tau) + cr / (Math.LN10 * (1 + t));
      let th = 30; while (th < 240 && rate(th) > rl) th += 5;
      cur = { k: "L", P0: pNow, P: it.P, s0, cr, th, ns: rate(th) > rl, sAt: (t) => s0 + d * (0.7 + 0.3 * (1 - Math.exp(-t / tau))) + cr * Math.log10(1 + t) };
    } else {
      const f = Ptop > 0 ? it.P / Ptop : 0; for (let i = 0; i <= PNE; i++) NB[i] = NT[i] * f; for (let i = 0; i < PNE; i++) TB[i] = TT[i] * f; QbB = QbT * f;
      cur = { k: "U", P0: pNow, P: it.P, s0, s1: Math.max(0, sTop - (Ptop - it.P) * M.el * 0.85), th: 15 };
    }
  }
  function stepTick(dt) {
    const c = cur; if (!c) return; tq += dt;
    if (c.k === "L") {
      const u = clamp(tq / RAMP, 0, 1); pNow = lerp(c.P0, c.P, ease(u));
      if (tq < RAMP) { tSim = 0; sNow = lerp(c.s0, c.sAt(0.5), ease(u)); } else { const v = clamp((tq - RAMP) / HOLD, 0, 1); tSim = 0.5 * Math.pow(c.th / 0.5, v); sNow = c.sAt(tSim); }
      mixN(ease(u)); if (tq >= RAMP + HOLD) finishStep();
    } else if (c.k === "U") {
      const u = clamp(tq / 0.35, 0, 1); pNow = lerp(c.P0, c.P, ease(u)); sNow = lerp(c.s0, c.s1, ease(clamp(tq / 0.6, 0, 1))); tSim = clamp(tq / 0.8, 0, 1) * c.th; mixN(ease(u)); if (tq >= 0.8) finishStep();
    } else {
      const u = clamp(tq / 0.5, 0, 1), v = clamp((tq - 0.4) / 1.2, 0, 1); pNow = lerp(c.P0, c.P, ease(u)) * (1 - 0.03 * v); sNow = lerp(c.s0, c.s1, ease(v)); tSim = v * c.th; mixN(ease(u)); if (tq >= 1.6) finishStep();
    }
  }
  function finishStep() {
    const c = cur, Dm = Dmm(), sE = c.k === "L" ? c.sAt(c.th) : c.s1, P = c.k === "F" ? PmT : c.P;
    pNow = P; sNow = sE; tTot += c.th; tSim = c.th; mixN(1);
    const sr = GA.map((a) => Math.max(0, +(sE + 0.03 * sE * Math.cos(a - 0.6) + X.noise(0.006)).toFixed(2))), sm = (sr[0] + sr[1] + sr[2] + sr[3]) / 4;
    data.push({ k: c.k, P: +P.toFixed(1), s: +sm.toFixed(3), t: c.th, sr, tt: tTot });
    const nL = data.filter((d) => d.k !== "U").length;
    X.row([c.k === "U" ? `Б${data.length - nL}` : c.k === "F" ? `${nL} ✕` : String(nL), P.toFixed(0), String(c.th), ...sr.map((v) => v.toFixed(2)), sm.toFixed(2)]);
    X.step(3);
    if (c.k !== "U") {
      Ptop = P; sTop = sm; NT.set(NB); TT.set(TB); QbT = QbB; if (c.k === "L") sCreep += c.cr * Math.log10(1 + c.th);
      const Ls = data.filter((d) => d.k !== "U"), n = Ls.length, ds = Ls[n - 1].s - (n > 1 ? Ls[n - 2].s : 0), dp = n > 2 ? Ls[n - 2].s - Ls[n - 3].s : n === 2 ? Ls[0].s : Infinity;
      const why = c.k === "F" ? "гадас «шургалаа» — ачааллыг барьж чадахгүй, суулт тасралтгүй өсөв" : sm >= 0.1 * Dm ? `суулт 0.1D = ${(0.1 * Dm).toFixed(0)} мм-д хүрэв (EN ISO 22477-1)` : c.ns ? "суулт 240 минутад тогтворжсонгүй (ГОСТ 5686)" : (n > 1 && ds >= 5 * dp && sm >= 40) ? "Δs ≥ 5Δs<sub>өмнөх</sub> ба s ≥ 40 мм (ГОСТ 5686)" : "";
      if (why) { fail = why; X.note("Эвдрэл: " + why.replace(/<[^>]+>/g, ""), true); }
      if (why || stepI >= Nst - 1) { plan = plan.slice(0, stepI + 1); [0.75, 0.5, 0.25, 0].forEach((f) => plan.push({ k: "U", P: +(Ptop * f).toFixed(1) })); }
    }
    updChart();
    if (stepI >= plan.length - 1) finishTest(); else { stepI++; beginStep(); }
  }
  function finishTest() { st = "done"; cur = null; tSim = 0; X.act("go", { on: false, n: "Шинэ туршилт" }); interpret(); X.step(4); X.step(5); X.step(6); updChart(); X.sync(); }
  function startTest() {
    if (st === "run") { st = "pause"; X.act("go", { on: false, n: "Үргэлжлүүлэх" }); return; }
    if (st === "pause") { st = "run"; X.act("go", { on: true, n: "Түр зогсоох" }); if (!cur) { if (stepI >= plan.length - 1) finishTest(); else { stepI++; beginStep(); } } return; }
    if (st === "done" || stepI >= 0) { resetTest(); X.clearRows(); X.result(planHtml()); updChart(); }
    st = "run"; X.step(2); X.act("go", { on: true, n: "Түр зогсоох" }); stepI = 0; beginStep();
  }
  function fastAll() {
    if (st === "done") { resetTest(); X.clearRows(); X.result(planHtml()); }
    if (stepI < 0) { stepI = 0; beginStep(); X.step(2); }
    else if (!cur) { if (stepI >= plan.length - 1) { finishTest(); return; } stepI++; beginStep(); }
    st = "run"; let g = 0; while (st === "run" && cur && g++ < 80) finishStep();
  }
  function interpret() {
    const D = Dp(), Dm = D * 1000, el = M.el, c = M.c, FS = +X.p.FS || 2.5, Ls = [[0, 0]].concat(data.filter((d) => d.k !== "U").map((d) => [d.P, d.s]));
    const cross = (f) => { for (let i = 1; i < Ls.length; i++) { const a = Ls[i - 1], b = Ls[i], fa = a[1] - f(a[0]), fb = b[1] - f(b[0]); if (fa < 0 && fb >= 0) return a[0] + (b[0] - a[0]) * (-fa) / Math.max(1e-9, fb - fa); } return null; };
    const off = 4 + Dm / 120, QD = cross((p) => p * el + off), QDl = Dm >= 610 ? cross((p) => p * el + Dm / 30) : null, Q10 = cross(() => 0.1 * Dm);
    const Pm = Math.max(...Ls.map((p) => p[0])), sM = Math.max(...Ls.map((p) => p[1])), last = data[data.length - 1], resid = last && last.k === "U" && last.P < 1 ? last.s : null;
    const QuG = fail && Ls.length > 2 ? Ls[Ls.length - 2][0] : null, shaft = Ptop > 0 ? clamp((Ptop - QbT) / Ptop, 0, 1) : null;
    res = { QD, QDl, Q10, Pm, sM, resid, QuG, shaft };
    const f0 = (v) => (v == null || !Number.isFinite(v) ? "—" : v.toFixed(0)), r = QD ? QD / c.Qult : null, r10 = Q10 ? Q10 / c.Qult : null;
    const cmp = r == null ? "" : (r < 0.9 ? `Дэвиссоны шалгуураар тооцоо даацыг ${((1 / r - 1) * 100).toFixed(0)} %-иар <b>хэтрүүлж</b> үнэлжээ` : r > 1.1 ? `тооцоо ${((r - 1) * 100).toFixed(0)} %-ийн нөөцтэй (консерватив)` : "тооцоо туршилттай ±10 %-д тохирлоо") +
      (r10 ? `; 0.1D шалгуурын эвдрэлийн ачаалал Q<sub>0.1D</sub>/Q<sub>ult</sub> = ${r10.toFixed(2)} (Дэвиссоны ачаалал эвдрэлийнхээс бага буюу консерватив)` : "") + (r < 0.9 ? ". Тооцооны параметрийг туршилтаар тохируулна" : "");
    X.result(`<b>Туршилт</b> (${(tTot / 60).toFixed(1)} ц): P<sub>max</sub> = ${f0(Pm)} кН, s<sub>max</sub> = ${sM.toFixed(1)} мм` + (fail ? `; <b>эвдрэл</b> — ${fail}${QuG ? `, ГОСТ 5686-аар F<sub>u</sub> = ${f0(QuG)} кН (нэг шатаар бага)` : ""}` : "") +
      (resid != null ? `; буулгасны дараах үлдэгдэл суулт ${resid.toFixed(1)} мм, уян буцалт ${(sM - resid).toFixed(1)} мм. ` : ". ") +
      `<b>Дэвиссон:</b> s = PL/AE + 4 + D/120 = ${(el * 1000).toFixed(2)}·10⁻³·P + ${off.toFixed(1)} мм → ` + (QD ? `<b>Q<sub>D</sub> = ${f0(QD)} кН</b>` : `муруй шугамыг огтлоогүй — <b>Q<sub>D</sub> &gt; ${f0(Pm)} кН</b>`) +
      (QDl ? ` (D ≥ 610 мм, FHWA: PL/AE + D/30 → ${f0(QDl)} кН)` : "") + (Q10 ? `; 0.1D (${(0.1 * Dm).toFixed(0)} мм) шалгуураар ${f0(Q10)} кН` : "") + ". " +
      `<b>Тооцоо</b> (α/β + ёроол): Q<sub>s</sub> + Q<sub>b</sub> = ${f0(c.Qs)} + ${f0(c.Qb)} = <b>${f0(c.Qult)} кН</b>` + (r ? ` → Q<sub>D</sub>/Q<sub>ult</sub> = <b>${r.toFixed(2)}</b>: ${cmp}. ` : ". ") +
      (QD ? `Зөвшөөрөгдөх ачаалал Q<sub>a</sub> = Q<sub>D</sub>/FS = <b>${f0(QD / FS)} кН</b>; EN 1997-1: R<sub>c;d</sub> = Q<sub>D</sub>/(ξ₁γ<sub>t</sub>) = Q<sub>D</sub>/(1.4·1.1) = ${f0(QD / 1.54)} кН. ` : `Баталгаажуулах туршилт тэнцэв: Q<sub>a</sub> ≥ P<sub>max</sub>/2 = ${f0(Pm / 2)} кН. `) +
      (shaft != null ? `P<sub>max</sub> үед ачааллын ${(shaft * 100).toFixed(0)} %-ийг хажуугийн үрэлт, ${(100 - shaft * 100).toFixed(0)} %-ийг ёроол авсан (N(z)).` : ""));
  }
  function planHtml() {
    const c = M.c, y = pty(), D = Dp(), FS = +X.p.FS || 2.5, P = prof();
    const lay = c.lay.filter((l) => l.Q > 0.5).map((l) => `${P.L[l.i].s}: ${l.m} = ${l.c.toFixed(2)}, f<sub>s</sub> ≈ ${l.fs.toFixed(0)} кПа → ${l.Q.toFixed(0)} кН`).join("; ");
    const bq = c.b.m === "s" ? `N<sub>q</sub>* = ${c.b.N.toFixed(0)}, σ′<sub>v</sub> = ${c.b.sv.toFixed(0)} кПа` : c.b.m === "c" ? `9s<sub>u</sub>, s<sub>u</sub> = ${P.L[c.b.i].su} кПа` : "дүүргэлт";
    const reac = X.p.reac === "anch" ? "урвал — 4 анкер гадас" : `кентлидж ${nLay} давхар × 20 ${steel ? "ган" : "бетон"} блок, W ≈ ${(Wk / 1000).toFixed(2)} МН ≥ 1.2P<sub>max</sub>`;
    return `<b>Тооцоолсон даац</b> (${y.n}, ${y.circ ? "Ø" : "□"}${(D * 1000).toFixed(0)} мм, L = ${Lp()} м): Q<sub>s</sub> = Σf<sub>s</sub>·p·Δz = <b>${c.Qs.toFixed(0)} кН</b> (${lay || "үрэлтгүй"}); ` +
      `Q<sub>b</sub> = q<sub>b</sub>A<sub>b</sub> = ${c.b.q.toFixed(0)} кПа × ${c.A.toFixed(3)} м² = <b>${c.Qb.toFixed(0)} кН</b> (${bq}) → <b>Q<sub>ult</sub> = ${c.Qult.toFixed(0)} кН</b>, Q<sub>a</sub> = Q<sub>ult</sub>/${FS} = ${(c.Qult / FS).toFixed(0)} кН. ` +
      `<b>Хөтөлбөр:</b> ${Nst} шат × ${dP} кН → P<sub>max</sub> = ${Pplan} кН; ${reac}; домкрат ${Pjack} кН.` + (limTxt ? " " + limTxt : "") + (!y.circ && D > 0.45 ? " (□ > 450 мм угсармал гадас ховор — ихэвчлэн хоолой гадас хэрэглэнэ.)" : "");
  }

  /* ---- график ---- */
  function plotLS() {
    X.bars(null);
    X.chartCfg({ x: "Ачаалал P, кН", y: "Суулт s, мм", type: "both", series: [{ n: "Ачаалал", c: "#2563eb" }, { n: "Буулгалт", c: "#16a34a" }, { n: "Дэвиссон", c: "#dc2626" }, { n: "", c: "#94a3b8" }, { n: "Тооцоо", c: "#7c3aed" }],
      lines: [{ x: +M.c.Qult.toFixed(0), n: "Q_ult тооц.", c: "#7c3aed" }].concat(res && res.QD ? [{ x: +res.QD.toFixed(0), n: "Q_D", c: "#dc2626" }] : []) });
    const Ls = [[0, 0]], Us = []; data.forEach((d, i) => { if (d.k === "U") { if (!Us.length && data[i - 1]) Us.push([data[i - 1].P, +data[i - 1].s.toFixed(2)]); Us.push([d.P, +d.s.toFixed(2)]); } else Ls.push([d.P, +d.s.toFixed(2)]); });
    X.plotSet(0, Ls); X.plotSet(1, Us);
    const Pe = Math.max(M.c.Qult, ...Ls.map((p) => p[0]), ...pred.map((p) => p[0])) * 1.08, el = M.el, off = 4 + Dmm() / 120;
    X.plotSet(2, [[0, +off.toFixed(2)], [+Pe.toFixed(0), +(Pe * el + off).toFixed(2)]]); X.plotSet(3, [[0, 0], [+Pe.toFixed(0), +(Pe * el).toFixed(2)]]); X.plotSet(4, pred);
  }
  function plotNZ() {
    const Ls = data.filter((d) => d.k !== "U"), dz = Lp() / PNE, cv = [], cols = ["#93c5fd", "#3b82f6", "#1d4ed8", "#dc2626"];
    const pick = Ls.length <= 4 ? Ls : [0.25, 0.5, 0.75, 1].map((f) => Ls[Math.max(0, Math.round(f * Ls.length) - 1)]);
    pick.forEach((d, j) => { pSolve(M, Math.min(d.P, PmT * 0.999), kS(), kB(), O); const pts = []; for (let i = 0; i <= PNE; i++) pts.push([+O.N[i].toFixed(1), +(-i * dz).toFixed(2)]); cv.push({ n: `${d.P.toFixed(0)} кН`, c: cols[cols.length - pick.length + j], pts }); });
    { let N = M.c.Qult; const pts = [[+N.toFixed(1), 0]]; for (let i = 0; i < PNE; i++) { N -= M.Rs[i]; pts.push([+Math.max(0, N).toFixed(1), +(-(i + 1) * dz).toFixed(2)]); } cv.push({ n: "Q_ult тооц.", c: "#7c3aed", pts }); }
    X.bars(null); X.chartCfg({ x: "Тэнхлэгийн хүч N, кН", y: "Гүн −z, м", type: "line", series: cv.map((q) => ({ n: q.n, c: q.c })), lines: [] });
    cv.forEach((q, i) => X.plotSet(i, q.pts));
  }
  function plotCmp() {
    const c = M.c, r = res || {};
    X.chartCfg({ x: "Тооцоо: Qs, Qb, Qult · Туршилт: Q_D, Q0.1D, Pmax", y: "Ачаалал, кН", type: "line", series: [{ n: "" }], lines: [{ y: +(c.Qult / (+X.p.FS || 2.5)).toFixed(0), n: "Q_a", c: "#e11d48" }] });
    X.bars([["Qs", +c.Qs.toFixed(0), "#0891b2"], ["Qb", +c.Qb.toFixed(0), "#a16207"], ["Qult", +c.Qult.toFixed(0), "#7c3aed"], ["Q_D", +(r.QD || 0).toFixed(0), "#dc2626"], ["Q0.1D", +(r.Q10 || 0).toFixed(0), "#f59e0b"], ["Pmax", +(r.Pm || Ptop || 0).toFixed(0), "#2563eb"]]);
  }
  function updChart() { const m = X.p.ch; if (m === "nz") plotNZ(); else if (m === "cmp") plotCmp(); else plotLS(); }
  function refresh() { X.result(res ? null : planHtml()); if (res) interpret(); updChart(); placeDyn(); updB(); drawB(); dirty = false; }

  const I = {
    title: "Гадасны статик ачааллын туршилт: α / β арга ба Дэвиссон",
    goal: "Гадасны <b>статик шахалтын туршилт</b>ыг (ASTM D1143, ГОСТ 5686, EN ISO 22477-1) тогтоосон ачааллын шатаар хийж ачаалал–суултын муруй байгуулах; <b>Дэвиссоны</b> аргаар хязгаарын ачааллыг тодорхойлж, давхаргат хөрсөнд <b>α / β аргаар</b> тооцоолсон хажуугийн үрэлт + ёроолын эсэргүүцэлтэй харьцуулах; тэнхлэгийн хүчний тархалт N(z)-ээс ачааллын хуваарилалтыг үнэлэх.",
    kit: ["Туршилтын гадас: өрөмдөж цутгасан Ø0.3–1.2 м эсвэл угсармал □0.3–0.45 м, L = 6–30 м", "Урвалын систем: кентлидж (бетон/ган блок ≥ 1.2P<sub>max</sub>, модон шпалан тулгуур) эсвэл 4 анкер гадас", "Гидравлик домкрат 500–30000 кН, гар насос, манометр, өндөр даралтын хоолой", "Хүч хэмжигч (load cell) ба өгөгдөл бүртгэгч", "Бөмбөрцөг суурь, ган толгойвч хавтан, үндсэн ба туслах дам нуруу", "2 жишиг дам нуруу (тулгуур нь гадаснаас ≥ 2.5 м), 4 индикатор 0.01 мм / 50 мм", "Цаг хэмжигч, туршилтын журнал"],
    theory: "<p><b>Даац:</b> Q<sub>ult</sub> = Q<sub>s</sub> + Q<sub>b</sub> = Σf<sub>s,i</sub>·p·Δz<sub>i</sub> + q<sub>b</sub>·A<sub>b</sub> (p — периметр, A<sub>b</sub> — ёроолын талбай). Дүүргэлтэд (ба өрөмдмөл гадасны дээд 1.5 м-т) үрэлт тооцохгүй — сөрөг үрэлт үүсч болно. σ′<sub>v</sub> = Σγ<sub>i</sub>h<sub>i</sub> − γ<sub>w</sub>(z − z<sub>w</sub>). Улаанбаатарт улирлын хөлдөлтийн гүн 2.5–3.2 м тул гадасны дээд хэсэгт хөлдөлтийн өргөлтийн хүчийг тусад нь шалгадаг; туршилтыг хөлдөөгүй хөрсөнд хийнэ.</p>" +
      "<p><b>α-арга (шавар):</b> f<sub>s</sub> = α·s<sub>u</sub>. Өрөмдмөл: α = 0.55 (O'Neill & Reese, s<sub>u</sub>/p<sub>a</sub> ≤ 1.5); цохимол (API RP 2A): α = 0.5ψ<sup>−0.5</sup> (ψ ≤ 1), 0.5ψ<sup>−0.25</sup> (ψ &gt; 1), ψ = s<sub>u</sub>/σ′<sub>v</sub>, α ≤ 1.</p>" +
      "<p><b>β-арга (элс, хайрга):</b> f<sub>s</sub> = β·σ′<sub>v</sub> ≤ 150 кПа, β = K·tgδ, K = (K/K<sub>0</sub>)·K<sub>0</sub> (Kulhawy: цохимол 1.5, өрөмдмөл 0.9), δ = 0.8φ′ (угсармал) эсвэл φ′ (цутгамал).</p>" +
      "<p><b>Ёроол:</b> шавар q<sub>b</sub> = 9s<sub>u</sub>; элс/хайрга q<sub>b</sub> = σ′<sub>v</sub>N<sub>q</sub>* ≤ 50N<sub>q</sub>*·tgφ′ кПа (Мейерхоф), N<sub>q</sub>* ≈ 22·e<sup>0.178(φ′ − 30°)</sup> (Березанцев, L/D ≈ 15–25); өрөмдмөлд ×0.5, ≤ 4 МПа.</p>" +
      "<p><b>Ачаалал дамжилтын (t–z) загвар:</b> гадсыг 48 элементэд хувааж τ(w) = f<sub>s</sub>·th(w/w<sub>s</sub>) (w<sub>s</sub> = 3–4.5 мм), Q<sub>b</sub>(w) = Q<sub>b</sub>·a·w/(w + w<sub>50</sub>), w<sub>50</sub> = (0.01–0.02)D; dN/dz = −p·τ, dw/dz = −N/(AE). Талбайн «бодит» хөрс тооцооноос ±5–15 % ялгаатай.</p>" +
      "<p><b>Тайлбар:</b> Дэвиссон — s = PL/(AE) + 4 мм + D/120 шугамтай огтлолцох ачаалал Q<sub>D</sub> (D ≥ 610 мм: PL/AE + D/30, FHWA). Эвдрэл: s ≥ 0.1D (EN ISO 22477-1); Δs<sub>k</sub> ≥ 5Δs<sub>k−1</sub> ба s ≥ 40 мм, эсвэл тогтворжихгүй (ГОСТ 5686, F<sub>u</sub> — нэг шатаар бага ачаалал). Нөхцөлт тогтворжилт: 0.1 мм / 30 мин (элс), 0.1 мм / 60 мин (шавар). Q<sub>a</sub> = Q<sub>D</sub>/FS; EN 1997-1: R<sub>c;d</sub> = R<sub>c;m</sub>/(ξ₁γ<sub>t</sub>).</p>",
    safety: "Кентлиджийн жин хамгийн их туршилтын ачааллаас ≥ 20 % их байна; блокуудыг тэгш, тогтвортой өрж, кран ажиллах бүсэд орохгүй. Ачааллын үед дам нуруу, домкратын хажууд зогсохгүй — индикатор, дэлгэцийг зайнаас (камер, мэдрэгч) уншина. Гидравлик хоолой, холбоосыг шалгаж, домкратын ажлын даралтаас хэтрүүлэхгүй. Гадас огцом суух (шургалт) эхэлмэгц ачааллыг даруй бууруулна. Анкер гадасны шонг урьдчилан чангалж, тасрах эрсдэлээс хамгаална.",
    steps: ["Туршилтын гадсыг «амраасны» дараа (бетон ≥ 7 хоног, цохисноос ≥ 3–7 хоног) толгойг тэгшилж ган толгойвч тавина (бэлэн)", "Урвалын систем (кентлидж эсвэл анкер гадас), домкрат, хүч хэмжигч, бөмбөрцөг суурь, жишиг дам нуруу ба 4 индикаторыг угсарна (бэлэн)", "Хөрсний профиль, гадасны төрөл, D, L-ийг сонгож α / β аргаар Q<sub>s</sub>, Q<sub>b</sub>, Q<sub>ult</sub> ба ачааллын хөтөлбөрийг гаргана", "Ачааллыг шатаар өгч, шат бүрт нөхцөлт тогтворжилт (0.1 мм / 30–60 мин) хүртэл барьж 4 индикаторыг уншина", "Эвдрэл эсвэл P<sub>max</sub>-д хүрмэгц 4 шатаар буулгаж, үлдэгдэл суултыг бүртгэнэ", "Ачаалал–суултын муруйд Дэвиссоны шугам татаж Q<sub>D</sub>-г олж, тооцоотой харьцуулна", "N(z) тархалтаас хажуугийн үрэлт ба ёроолын хувь хэмжээг үнэлж, зөвшөөрөгдөх ачааллыг тогтооно"],
    params: [
      { k: "prof", n: "Хөрсний профиль", opts: Object.entries(PPROF).map(([k, v]) => [k, v.n]), v: "ulb" },
      { k: "ptype", n: "Гадасны төрөл", opts: [["bored", "Өрөмдөж цутгасан т/б (дугуй)"], ["driven", "Цохиж суулгасан угсармал т/б (□)"]], v: "bored" },
      { k: "D", n: "Диаметр / талын урт D", u: "м", min: 0.3, max: 1.2, step: 0.05, v: 0.6 },
      { k: "L", n: "Гадасны урт L (хөрсөнд)", u: "м", min: 6, max: 30, step: 0.5, v: 12 },
      { k: "reac", n: "Урвалын систем", opts: [["kent", "Кентлидж (бетон / ган блок)"], ["anch", "4 анкер гадас + дам нуруу"]], v: "kent" },
      { k: "loadTo", n: "Ачааллын хөтөлбөр", opts: [["fail", "Эвдрэл хүртэл (≈ 1.4Q_ult, 10 шат)"], ["proof", "Баталгаажуулах: 2Q_a (8 шат × 25 %)"]], v: "fail" },
      { k: "FS", n: "Аюулгүйн коэффициент FS", u: "", min: 2, max: 3, step: 0.25, v: 2.5 },
      { k: "ch", n: "График", opts: [["ls", "Ачаалал–суулт ба Дэвиссон"], ["nz", "Тэнхлэгийн хүч N(z)"], ["cmp", "Тооцоо ба туршилтын харьцуулалт"]], v: "ls" },
    ],
    actions: [{ k: "go", n: "Ачааллын туршилт", pri: true, icon: "play" }, { k: "fast", n: "Үлдсэн шатыг шууд гүйцээх", icon: "zap" }],
    chart: { x: "Ачаалал P, кН", y: "Суулт s, мм", type: "both", series: [{ n: "Ачаалал", c: "#2563eb" }, { n: "Буулгалт", c: "#16a34a" }, { n: "Дэвиссон", c: "#dc2626" }, { n: "", c: "#94a3b8" }, { n: "Тооцоо", c: "#7c3aed" }] },
    cols: ["Шат", "P, кН", "t, мин", "s₁, мм", "s₂, мм", "s₃, мм", "s₄, мм", "s̄, мм"],
    view: { pos: [0.1, 8.1, 17.5], target: [0, 3.7, 0] },
    reset() { rebuild(); resetTest(); X.clearRows(); X.step(0); X.step(1); refresh(); },
    onParam(k) {
      if (k === "ch") { updChart(); if (X.p.ch === "nz" && data.length) X.step(6); return; }
      if (k === "FS" && X.p.loadTo !== "proof") { refresh(); return; }
      rebuild(); resetTest(); X.clearRows(); X.step(2); refresh();
    },
    onAction(k) { if (k === "go") startTest(); else if (k === "fast") fastAll(); },
    tick(dt) {
      if (!M) return;
      if (st === "run") stepTick(dt);
      lever.rotation.z = st === "run" && cur && cur.k !== "U" && tq < RAMP + 0.1 ? Math.sin(tq * 16) * 0.35 : lever.rotation.z * 0.9;
      placeDyn();
      if (dirty && gDraw(dt)) { updB(); drawB(); dirty = false; }
      if (gScr(dt)) {
        setS(lg.scr, [`${pNow.toFixed(0)} кН`, `${sNow.toFixed(2)} мм`, `${(tTot + (cur ? tSim : 0)).toFixed(0)} мин`]);
        setL(lblA, `P = ${pNow.toFixed(0)} кН · s̄ = ${sNow.toFixed(2)} мм · ` + (stepI >= 0 ? `шат ${Math.min(stepI + 1, plan.length)}/${plan.length}${cur ? ` · ${tSim.toFixed(0)} мин` : ""}` : `P_max = ${Pplan} кН`));
        setL(lblB, `Профиль М ≈ 1:${Math.round(10 / sB)} · τ(z), N(z)`);
      }
    },
    read() {
      if (!M) return [];
      const c = M.c, r = res;
      return [["Ачаалал P", pNow.toFixed(0), "кН"], ["Дундаж суулт s̄", sNow.toFixed(2), "мм"], ["Шат", stepI >= 0 ? `${Math.min(stepI + 1, plan.length)}/${plan.length}` : "—"], ["Шатны хугацаа", cur ? tSim.toFixed(0) : "—", cur ? "мин" : ""],
        ["Q_s + Q_b (тооц.)", `${c.Qs.toFixed(0)} + ${c.Qb.toFixed(0)}`, "кН"], ["Q_ult (тооц.)", c.Qult.toFixed(0), "кН"], ["Q_D (Дэвиссон)", r && r.QD ? r.QD.toFixed(0) : "—", r && r.QD ? "кН" : ""]];
    },
    busy: () => st === "run",
    snap: () => ({ data, fail, done: st === "done", sCreep, tTot }),
    load(s) {
      if (!s || !Array.isArray(s.data)) return;
      rebuild(); resetTest();
      data = s.data.map((d) => ({ k: d.k === "U" ? "U" : d.k === "F" ? "F" : "L", P: +d.P || 0, s: +d.s || 0, t: +d.t || 0, sr: Array.isArray(d.sr) ? d.sr.map((v) => +v || 0) : [], tt: +d.tt || 0 }));
      fail = String(s.fail || ""); sCreep = +s.sCreep || 0; tTot = +s.tTot || 0;
      const Ls = data.filter((d) => d.k !== "U");
      if (Ls.length) { const t = Ls[Ls.length - 1]; Ptop = t.P; sTop = t.s; pSolve(M, Math.min(Ptop, PmT * 0.999), kS(), kB(), O); NT.set(O.N); TT.set(O.t); QbT = O.Qb; }
      const l = data[data.length - 1]; pNow = l ? l.P : 0; sNow = l ? l.s : 0;
      const f = Ptop > 0 ? pNow / Ptop : 0; for (let i = 0; i <= PNE; i++) NC[i] = NT[i] * f; for (let i = 0; i < PNE; i++) TC[i] = TT[i] * f; QbC = QbT * f;
      if (fail || data.some((d) => d.k === "U") || Ls.length >= Nst) { plan = plan.slice(0, Ls.length); [0.75, 0.5, 0.25, 0].forEach((q) => plan.push({ k: "U", P: +(Ptop * q).toFixed(1) })); }
      stepI = data.length - 1; cur = null; st = s.done ? "done" : data.length ? "pause" : "idle";
      if (st === "done") { interpret(); X.act("go", { on: false, n: "Шинэ туршилт" }); } else if (st === "pause") X.act("go", { on: false, n: "Үргэлжлүүлэх" });
      updChart(); placeDyn(); updB(); drawB();
    },
  };
  return I;
};

L.sim("geot", (X, mode) => (GE[mode] || GE.atter)(X));
})();
