/* surgalt.mn — лабораторийн хөдөлгүүр «waste»: хатуу хог хаягдлын шинж чанар ба дахин боловсруулах технологи (их сургуулийн бакалаврын түвшин).
   char    — хаягдлын бүрэлдэхүүн: машины ачаанаас дээж буулгаж конус үүсгэн дөрөвчлөх (ASTM D5231), 8 фракцад гараар ангилж жинлэх,
             105 °C-д хатааж чийг (EN 14346), овор нягт, илчлэг (бүрэлдэхүүнээр ба Дюлонгийн өөрчилсөн томьёо, бомбын калориметр),
             Улаанбаатарын гэр хороолол / орон сууц, өвөл / зуны харьцуулалт, дугуй ба баганан диаграм;
   sort    — материал ялгах шугам (MRF): тромель, сорох агаарын ангилагч, туузан дээрх соронз, NIR оптик ялгагч + агаарын хошуу,
             эргүүлгийн гүйдлийн ялгагч; эд зүйл бүрийн магадлалт ангилал, урсгал бүрийн гарц/цэвэр байдал, Санкей диаграм;
   plastic — хуванцар таних (хөвөх–живэх, NIR спектр, давирхайн код 1–7), бутлах → угааж хөвүүлэн ялгах → экструдер → мөхлөг,
             хайлалтын урсалтын индекс (ISO 1133 / ASTM D1238), давтан боловсруулахад шинж чанар муудах;
   paper   — пульпер (концентраци), шигшүүр, будаг арилгах флотаци (ISO 2470 цайралт – хугацаа), хуудас цутгах, шахаж хатаах,
             давталт бүрд ширхэг богиносох, суналтын индекс буурах, шинэ ширхэг холих;
   glass   — шилний хэлтэрхийг өнгөөр ялгах, керамик/чулуу (CSP) илрүүлэх, бутлах, шил хайлуулах зуухны энерги – цуллетын хувь, CO₂;
             хөнгөн цагаан дахин хайлуулах (≈ 95 % хэмнэлт), ган EAF ба BF-BOF харьцуулалт.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр/материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед л зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smo = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const DUM = T ? new T.Object3D() : null; if (DUM) DUM.rotation.order = "YXZ";
const scrSet = (scr, lines) => { const k = [].concat(lines).join("|"); if (scr._k !== k) { scr._k = k; scr.set(lines); } };
const sum = (a) => a.reduce((s, v) => s + v, 0);

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5), yt = o.yt || ticks(ya, yb, o.ny || 4);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = "#475569"; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = "#475569"; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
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
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// дугуй диаграм
function pie(c, cx, cy, r, vals, cols) {
  const tot = sum(vals) || 1; let a = -Math.PI / 2;
  vals.forEach((v, i) => { const da = v / tot * TAU; if (da <= 0) return; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a, a + da); c.closePath(); c.fillStyle = cols[i]; c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.stroke(); a += da; });
}

/* ---------- нөөц (материал/текстур/геометр) — dispose()-д чөлөөлнө ---------- */
function Res(X) {
  const L = [];
  return {
    mat(hex, o = {}) {
      const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
      if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
      if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
      if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; L.push(m); return m;
    },
    basic(hex, o = {}) { const tr = o.op != null; const m = new T.MeshBasicMaterial({ color: X.col(hex), transparent: tr, opacity: o.op ?? 1, depthWrite: !tr, side: o.side ? T.DoubleSide : T.FrontSide, toneMapped: false, map: o.map || null }); if (o.add) m.blending = T.AdditiveBlending; L.push(m); return m; },
    tex(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; L.push(t); return t; },
    geo(g) { L.push(g); return g; },
    dispose() { L.forEach((o) => { o.map?.dispose?.(); o.dispose?.(); }); L.length = 0; },
  };
}
// InstancedMesh (өөрийн өнгөтэй) — дүрсний нэгжийн геометр
function inst(X, res, geo, n) { const im = new T.InstancedMesh(res.geo(geo), res.mat("#ffffff", { r: 0.7 }), n); im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; X.g.add(im); return im; }
function putI(im, i, x, y, z, rx, ry, sx, sy, sz) { DUM.position.set(x, y, z); DUM.rotation.set(rx, ry, 0); DUM.scale.set(sx, sy, sz); DUM.updateMatrix(); im.setMatrixAt(i, DUM.matrix); }
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// дээд талгүй хайрцаг / сав (суурь y=0)
function crate(X, w, d, h, c, t = 0.06) {
  const g = new T.Group(), m = typeof c === "string" ? X.mat(c, { r: 0.6 }) : c;
  const P = [[w, t, d, 0, 0, 0], [w, h, t, 0, 0, d / 2 - t / 2], [w, h, t, 0, 0, -d / 2 + t / 2], [t, h, d, w / 2 - t / 2, 0, 0], [t, h, d, -w / 2 + t / 2, 0, 0]];
  for (const [a, b, e, x, y, z] of P) { const s = X.box(a, b, e, m); s.position.set(x, y, z); g.add(s); }
  return g;
}
// тууз дамжуулагч: урт x тэнхлэгийн дагуу, x0 → x1, туузны дээд гадаргуу y, төв z; гүйдэг судалтай текстур
function belt(X, res, x0, x1, y, z, w = 1.2, o = {}) {
  const g = new T.Group(), L = x1 - x0, cv = document.createElement("canvas"); cv.width = 256; cv.height = 64;
  const c = cv.getContext("2d"); c.fillStyle = o.c || "#2b2f36"; c.fillRect(0, 0, 256, 64); c.fillStyle = "rgba(255,255,255,.10)"; for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 6, 64);
  const tx = res.tex(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(L / 1.2, 1);
  const top = new T.Mesh(res.geo(new T.PlaneGeometry(L, w)), res.mat("#ffffff", { r: 0.85, map: tx })); top.rotation.x = -Math.PI / 2; top.position.set((x0 + x1) / 2, y, z); g.add(top);
  const fr = X.mat(o.frame || "#475569", { m: 0.5, r: 0.45 });
  [-1, 1].forEach((s) => { const sd = X.box(L + 0.2, 0.26, 0.06, fr); sd.position.set((x0 + x1) / 2, y - 0.2, z + s * (w / 2 + 0.05)); g.add(sd); });
  const body = X.box(L, 0.18, w * 0.96, "#1f2937"); body.position.set((x0 + x1) / 2, y - 0.2, z); g.add(body);
  [x0, x1].forEach((x) => { const rl = X.cyl(0.11, 0.11, w, "#9ca3af", { m: 0.8, r: 0.3, seg: 16 }); rl.rotation.x = Math.PI / 2; rl.position.set(x, y - 0.11, z - w / 2); g.add(rl); });
  const legH = y - 0.29;
  if (legH > 0.05 && o.legs !== false) [x0 + 0.25, x1 - 0.25].forEach((x) => [-1, 1].forEach((s) => { const lg = X.box(0.1, legH, 0.1, fr); lg.position.set(x, 0, z + s * (w / 2 - 0.02)); g.add(lg); }));
  X.g.add(g);
  return { g, tx, L, move(d) { tx.offset.x = (tx.offset.x - d / 1.2) % 1; } };
}

const W = {}; // горимууд
// ажиллаж байх үед дарсан үйлдлийг дараалалд (≤ 4) оруулна; дүүрсэн бол тайлбарлана
function queue(X, Q, k) { if (Q.length < 4) { Q.push(k); X.note("Өмнөх үйлдэл дуусмагц гүйцэтгэнэ (дараалалд орлоо)"); } else X.note("Дараалал дүүрсэн (4 үйлдэл) — өмнөх үйлдлүүд дуусахыг хүлээнэ үү", true); }

/* ======================= char — хаягдлын бүрэлдэхүүн, чийг, нягт, илчлэг ======================= */
W.char = (X) => {
  const p = X.p, res = Res(X);
  // Фракцууд: W — чийг % (нойтон суурь), rho — овор нягт кг/м³, E — илчлэг (хаягдсан төлөвт) кЖ/кг (Tchobanoglous, 1993),
  // U — элементийн найрлага (хуурай суурь) [C, H, O, N, S, үнс] %, m — нэг «хэсгийн» дундаж масс кг, sh — дүрс (0 хавтгай, 1 цилиндр, 2 бөөн)
  const FR = [
    { n: "Хүнсний хаягдал", s: "Хүнс", c: "#65a30d", W: 70, rho: 290, E: 4650, U: [48, 6.4, 37.6, 2.6, 0.4, 5], m: 1.2, sh: 2, cl: ["#8a5a2b", "#a16207", "#65a30d", "#c2410c", "#ca8a04"], sz: [0.15, 0.12, 0.14] },
    { n: "Цаас, картон", s: "Цаас", c: "#c08a4a", W: 6, rho: 85, E: 16750, U: [43.5, 6, 44, 0.3, 0.2, 6], m: 0.6, sh: 0, cl: ["#f5f5f4", "#d6c7a1", "#b08d57", "#e7e5e4"], sz: [0.42, 0.05, 0.32] },
    { n: "Хуванцар", s: "Хуванцар", c: "#2563eb", W: 2, rho: 65, E: 32600, U: [60, 7.2, 22.8, 0, 0, 10], m: 0.45, sh: 1, cl: ["#93c5fd", "#f8fafc", "#2563eb", "#f43f5e", "#facc15"], sz: [0.09, 0.32, 0.09] },
    { n: "Шил", s: "Шил", c: "#06b6d4", W: 2, rho: 195, E: 140, U: [0.5, 0.1, 0.4, 0.1, 0, 98.9], m: 0.6, sh: 1, cl: ["#15803d", "#92400e", "#d1fae5"], sz: [0.1, 0.34, 0.1] },
    { n: "Төмөр, металл", s: "Металл", c: "#64748b", W: 3, rho: 90, E: 700, U: [4.5, 0.6, 4.3, 0.1, 0, 90.5], m: 0.4, sh: 1, cl: ["#9ca3af", "#cbd5e1", "#b91c1c"], sz: [0.075, 0.15, 0.075] },
    { n: "Нэхмэл, даавуу", s: "Нэхмэл", c: "#db2777", W: 10, rho: 65, E: 17450, U: [55, 6.6, 31.2, 4.6, 0.15, 2.45], m: 0.6, sh: 0, cl: ["#db2777", "#7c3aed", "#0ea5e9", "#f97316"], sz: [0.38, 0.09, 0.3] },
    { n: "Үнс, шороо", s: "Үнс", c: "#3f3f46", W: 10, rho: 650, E: 1530, U: [4.5, 0.3, 1.5, 0.1, 0.3, 93.3], m: 1.5, sh: 2, cl: ["#52525b", "#3f3f46", "#71717a", "#78716c"], sz: [0.13, 0.1, 0.13] },
    { n: "Бусад (мод, резин, живх…)", s: "Бусад", c: "#a855f7", W: 15, rho: 150, E: 16000, U: [52, 6.5, 33, 1, 0.3, 7.2], m: 0.8, sh: 0, cl: ["#a16207", "#57534e", "#e5e7eb", "#1f2937"], sz: [0.3, 0.2, 0.24] },
  ];
  const NF = FR.length, COLS = FR.map((f) => f.c);
  // Улаанбаатарын дээжийн суурь бүрэлдэхүүн (нойтон жингийн %) — гэр хорооллын өвлийн хогонд зуухны үнс давамгайлна
  const SRC = {
    ger_w: { n: "Гэр хороолол — өвөл", w: [10, 5, 6, 4, 2, 2, 65, 6] },
    ger_s: { n: "Гэр хороолол — зун", w: [30, 12, 18, 8, 3, 6, 8, 15] },
    apt_w: { n: "Орон сууц — өвөл", w: [40, 16, 18, 9, 3, 5, 1, 8] },
    apt_s: { n: "Орон сууц — зун", w: [36, 15, 21, 10, 4, 5, 1, 8] },
  };
  const srcOf = () => SRC[p.src] ? p.src : "ger_w";
  const HTRUE = FR.map((f) => f.E / (1 - f.W / 100)); // фракцын бодит хуурай илчлэг (калориметрийн «үнэн» утга)
  const dulong = (U) => 337 * U[0] + 1419 * (U[1] - U[2] / 8) + 93 * U[4] + 23 * U[3]; // кЖ/кг, хуурай
  const ASTM = [91, 136], TARE = 0.85, VB = 0.010; // кг дээжийн хязгаар; хувингийн сав, м³

  /* ---- 3D ---- */
  const PX = -3.3, PZ = 0.7;
  X.tag(X.add(X.box(5.4, 0.03, 4.4, "#1d4ed8", { r: 0.8 }), PX, 0, PZ), "Брезент дэвсгэр — конус үүсгэж дөрөвчлөх талбай (талбайн хэсгийг ≈ 1:8 масштабаар жижигрүүлж харуулав; бодитоор ≈ 4 × 4 м)");
  { const sc = X.text("Талбайн хэсэг ≈ 1:8 масштаб", { w: 2.8, size: 48, bg: "#fef9c3", color: "#713f12" }); X.add(sc, PX, 0.2, PZ + 2.45); sc.rotation.x = -0.85; X.tag(sc, "Брезент, дээжийн овоолго, фракцын савнуудыг ≈ 1:8 масштабаар жижигрүүлэв; хувин, жин, шүүгээ, калориметр бодит хэмжээтэй"); }
  const cross = new T.Group(); X.add(cross, PX, 0.03, PZ);
  const crA = X.box(1, 0.3, 0.04, "#e5e7eb", { m: 0.6, r: 0.35 }), crB = X.box(1, 0.3, 0.04, "#e5e7eb", { m: 0.6, r: 0.35 }); crB.rotation.y = Math.PI / 2; cross.add(crA, crB); cross.visible = false;
  // фракцын савнууд (жингийн дэвсгэр дээр)
  const CZ = -2.45, CX = (i) => -7.2 + i * 1.24;
  const crScr = FR.map((f, i) => {
    X.tag(X.add(X.box(1.16, 0.1, 1.0, "#334155", { m: 0.4, r: 0.4 }), CX(i), 0, CZ), "Жингийн дэвсгэр (нарийвчлал 0.05 кг)");
    const cr = crate(X, 1.1, 0.95, 0.85, X.mat(f.c, { r: 0.65 })); X.add(cr, CX(i), 0.1, CZ); X.tag(cr.children[1], "Фракцын сав: " + f.n + " (≈ 1:8 масштаб; бодитоор ≈ 100 л)");
    const s = X.screen(0.98, 0.4, { px: 220, bg: "#f8fafc", fg: "#0f172a" }); X.add(s.mesh, CX(i), 0.62, CZ + 0.48); return s;
  });
  // хаях дөрөвний нэгийн сав
  const rej = crate(X, 1.3, 1.5, 1.1, "#57534e"); X.add(rej, -7.2, 0, 1.75); X.tag(rej.children[1], "Хаях дөрөвний нэгүүдийн сав (буцааж машинд ачна; ≈ 1:8 масштаб)");
  const rejFill = X.add(X.box(1.18, 1, 1.38, "#57534e", { r: 0.95 }), -7.2, 0.06, 1.75); rejFill.scale.y = 0.001;
  // хувин (20 л) жинтэй
  const BX = 3.6, BZ = 1.75, BR = 1.2, BH = 2.4; // V = πh/3·(R² + Rr + r²) = 10.0 л (r = 0.92R)
  X.tag(X.add(X.box(2.7, 0.16, 2.7, "#475569", { m: 0.4, r: 0.4 }), BX, 0, BZ), "Платформ жин (30 кг / 0.01 кг)");
  const bScr = X.screen(1.1, 0.15, { px: 300, bg: "#06140d" }); X.add(bScr.mesh, BX, 0.08, BZ + 1.355);
  const buck = X.add(X.cyl(BR, BR * 0.92, BH, X.mat("#f59e0b", { r: 0.5, side: 2 }), { open: true, seg: 36 }), BX, 0.16, BZ); X.tag(buck, "Хэмжээст сав V = 10.0 л (бодит хэмжээ): сул дүүргэж 15 см-ээс 3 удаа тавьж нягтруулаад дээд ирмэгээр тэгшилнэ");
  X.add(X.cyl(BR * 0.92, BR * 0.92, 0.04, "#d97706", { seg: 36 }), BX, 0.16, BZ);
  const bFillM = res.mat("#78716c", { r: 0.95 }), bFill = X.add(new T.Mesh(res.geo(new T.CylinderGeometry(BR * 0.97 - 0.04, BR * 0.92 - 0.04, 1, 32).translate(0, 0.5, 0)), bFillM), BX, 0.2, BZ); bFill.scale.y = 0.001;
  // хатаах шүүгээ
  const OX = 6.8, OZ = 1.0;
  const ovM = X.mat("#e2e8f0", { r: 0.45 }), ovP = [[2.0, 0.1, 2.0, 0, 0, 0], [2.0, 0.1, 2.0, 0, 2.1, 0], [0.1, 2.2, 2.0, -0.95, 0, 0], [0.1, 2.2, 2.0, 0.95, 0, 0], [2.0, 2.2, 0.1, 0, 0, -0.95],
    [2.0, 0.35, 0.08, 0, 1.85, 0.96], [2.0, 0.35, 0.08, 0, 0, 0.96], [0.25, 1.5, 0.08, -0.875, 0.35, 0.96], [0.25, 1.5, 0.08, 0.875, 0.35, 0.96]];
  ovP.forEach(([a, b, d, x, y, z], i) => { const m = X.add(X.box(a, b, d, ovM), OX + x, y, OZ + z); if (i === 0) X.tag(m, "Хатаах шүүгээ 105 ± 5 °C (EN 14346, тогтмол жин хүртэл)"); });
  const ovGlow = res.mat("#3f1d1d", { e: "#ff6a2b", ei: 0 }); X.add(new T.Mesh(res.geo(new T.PlaneGeometry(1.7, 1.9)), ovGlow), OX, 1.1, OZ - 0.89);
  for (let k = 0; k < 3; k++) { const tr = X.add(X.box(1.3, 0.05, 1.3, "#94a3b8", { m: 0.6, r: 0.35 }), OX, 0.45 + k * 0.48, OZ + 0.2); tr.visible = true; }
  const ovTray = FR.slice(0, 6).map((f, i) => { const m = X.add(X.box(0.34, 0.08, 0.3, f.c), OX - 0.42 + (i % 3) * 0.42, 0.5 + Math.floor(i / 3) * 0.48, OZ + 0.5); m.visible = false; return m; });
  const win = X.add(X.box(1.5, 1.5, 0.03, res.mat("#bfdbfe", { op: 0.22, r: 0.1 })), OX, 0.35, OZ + 0.98); win.renderOrder = 2; X.tag(win, "Хатаах шүүгээний шилэн хаалга — тавиур дээр фракц бүрийн дэд дээж");
  const oScr = X.screen(1.1, 0.28, { px: 260, bg: "#06140d" }); X.add(oScr.mesh, OX, 2.02, OZ + 1.005);
  // бомбын калориметр
  const cal = X.device({ w: 2.0, h: 1.3, d: 1.5, color: "#e5e7eb", screen: { w: 1.5, h: 0.5, y: 0.95, px: 360, bg: "#06140d" }, label: "Калориметр", knobs: [[-0.8, 0.3], [0.8, 0.3, "#16a34a"]] });
  X.add(cal.g, 1.7, 0, -0.5); X.tag(cal.g, "Бомбын калориметр (ISO 1928 / EN 15400): хуурай нийлмэл дээжийн дээд илчлэг");
  const bomb = X.add(X.cyl(0.18, 0.18, 0.55, "#cbd5e1", { m: 0.85, r: 0.25 }), 3.0, 0, -0.9); X.tag(bomb, "Хүчилтөрөгчийн бомб (3 МПа O₂)");
  // самбар
  const bd = board(X, 5.4, 3.0, { px: 1024, y: 2.4 }); X.add(bd.g, 4.9, 0, -2.95); X.tag(bd.g, "Бүрэлдэхүүний дугуй диаграм (нойтон жингийн %) ба дээжүүдийн харьцуулалт");
  const lPile = X.label("", [PX, 2.2, PZ]), lRej = X.label("Хаях ¼-үүд", [-7.2, 1.6, 1.75]), lBuck = X.label("10 л сав", [BX, BH + 0.5, BZ]), lOv = X.label("Хатаах шүүгээ", [OX, 2.7, OZ]);

  /* ---- хаягдлын хэсгүүд (InstancedMesh) ---- */
  const NMAX = 900;
  const IM = [inst(X, res, new T.BoxGeometry(1, 1, 1), NMAX), inst(X, res, new T.CylinderGeometry(1, 1, 1, 10), NMAX), inst(X, res, new T.IcosahedronGeometry(1, 0), NMAX)];
  let items = [], Tm = 0, st = "idle", dur = 0, onDone = null, colDirty = false;
  const S = { nS: 0, nQ: 0, seed: 1, M0: 0, sorted: false, mass: null, Wf: null, Wt: null, rho: null, cal: null, done: false };
  let store = {}, pend = null;
  const quick = () => p.quick !== false;
  const curMass = () => sum(items.filter((it) => it.keep).map((it) => it.m));
  function coneR(M) { return 2.0 * Math.cbrt(Math.max(M, 5) / 480); }
  function conePos(r, it, R) { const H = R * 0.62, u = r(), y = H * (1 - Math.cbrt(1 - u)), rad = R * (1 - y / H) * Math.sqrt(r()), a = r() * TAU; it.hx = PX + Math.cos(a) * rad; it.hz = PZ + Math.sin(a) * rad; it.hy = 0.03 + y + it.hh; }
  function gen() {
    const r = rng(S.seed), base = SRC[srcOf()].w;
    let w = base.map((v) => v * Math.exp(0.12 * gss(r))); const tw = sum(w); w = w.map((v) => v / tw);
    S.M0 = 470 + 30 * r(); items = [];
    FR.forEach((fr, fi) => { let acc = 0; const tgt = S.M0 * w[fi]; while (acc < tgt - 1e-6 && items.length < NMAX * 2) { let m = fr.m * Math.exp(0.35 * gss(r)); if (acc + m > tgt) m = Math.max(0.05, tgt - acc); acc += m;
      const k = clamp(Math.cbrt(m / fr.m), 0.75, 1.35), it = { f: fi, sh: fr.sh, m, keep: true, vis: true, a: null, rx: 0, ry: r() * TAU, sx: fr.sz[0] * k, sy: fr.sz[1] * k, sz: fr.sz[2] * k, col: fr.cl[Math.floor(r() * fr.cl.length)] };
      if (fr.sh === 1 && r() < 0.7) it.rx = Math.PI / 2;
      it.hh = fr.sh === 2 ? it.sy : fr.sh === 1 && it.rx ? it.sx : it.sy / 2; items.push(it); } });
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    const cnt = [0, 0, 0]; for (const it of items) { if (cnt[it.sh] >= NMAX) { it.keep = false; it.vis = false; it.idx = -1; continue; } it.idx = cnt[it.sh]++; }
    IM.forEach((im, k) => { im.count = cnt[k]; });
    for (const it of items) if (it.idx >= 0) IM[it.sh].setColorAt(it.idx, X.col(it.col));
    IM.forEach((im) => { if (im.instanceColor) im.instanceColor.needsUpdate = true; });
    const R = coneR(S.M0); for (const it of items) conePos(r, it, R);
    items = items.filter((it) => it.idx >= 0);
  }
  // байрлал → матриц (хэвтээ цилиндр: rx = π/2)
  function put(it) { const s = it.vis ? 1 : 0; putI(IM[it.sh], it.idx, it.hx, it.hy, it.hz, it.rx, it.ry, it.sx * s, it.sy * s, (it.sh === 1 ? it.sx : it.sz) * s); }
  function putAll() { for (const it of items) put(it); IM.forEach((im) => (im.instanceMatrix.needsUpdate = true)); }
  function go(it, bx, by, bz, h, t0, t1, hide) { it.a = { ax: it.hx, ay: it.hy, az: it.hz, bx, by, bz, h, t0, t1, hide }; }
  function animStep() {
    let moving = false;
    for (const it of items) { const a = it.a; if (!a) continue; moving = true; const k = (Tm - a.t0) / (a.t1 - a.t0); if (k < 0) continue;
      if (k >= 1) { it.hx = a.bx; it.hy = a.by; it.hz = a.bz; it.a = null; if (a.hide) it.vis = false; if (a.cb) a.cb(it); put(it); continue; }
      const e = smo(k); it.hx = lerp(a.ax, a.bx, e); it.hz = lerp(a.az, a.bz, e); it.hy = lerp(a.ay, a.by, e) + 4 * k * (1 - k) * a.h; it.ry += 0.05; put(it); }
    if (moving) IM.forEach((im) => (im.instanceMatrix.needsUpdate = true));
    return moving;
  }

  /* ---- үр дүн ---- */
  const crateM = new Array(NF).fill(0);
  function crateShow() { crScr.forEach((s, i) => { const key = FR[i].s + "|" + crateM[i].toFixed(2); if (s._k === key) return; s._k = key; s.set((c, Wd, Hd) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, Wd, Hd); c.fillStyle = FR[i].c; c.fillRect(0, 0, Wd, 10); txt(c, FR[i].s, Wd / 2, Hd * 0.36, { f: F(30, 800), a: "center" }); txt(c, crateM[i] > 0 ? nf(crateM[i], 2) + " кг" : "— кг", Wd / 2, Hd * 0.74, { f: F(28, 700), a: "center", c: "#334155" }); }); }); }
  function weigh() { const r = rng(S.seed + 11); S.mass = FR.map((f, i) => Math.max(0, Math.round((sum(items.filter((it) => it.keep && it.f === i).map((it) => it.m)) + 0.02 * gss(r)) / 0.05) * 0.05)); }
  const comp = () => { const t = sum(S.mass || []) || 1; return (S.mass || []).map((m) => m / t * 100); };
  function dryCalc() { const r = rng(S.seed + 23); S.Wf = FR.map((f) => clamp(f.W * (1 + 0.07 * gss(r)) + 0.3 * gss(r), 0.3, 92)); const w = comp(); S.Wt = sum(w.map((v, i) => v * S.Wf[i])) / 100; }
  function densCalc() { const r = rng(S.seed + 37), w = comp().map((v) => v / 100); const h = 1 / sum(w.map((v, i) => v / FR[i].rho)); S.rho = h * (1 + 0.8 * w[6]) * (1 + 0.04 * gss(r)); S.bm = TARE + S.rho * VB; }
  function calCalc() {
    const r = rng(S.seed + 41), w = comp().map((v) => v / 100), Wf = S.Wf.map((v) => v / 100), d = w.map((v, i) => v * (1 - Wf[i])), D = sum(d) || 1, Wt = S.Wt / 100;
    const U = [0, 1, 2, 3, 4, 5].map((k) => sum(d.map((v, i) => v * FR[i].U[k])) / D);
    const hD = dulong(U), hM = sum(d.map((v, i) => v * HTRUE[i])) / D * (1 + 0.012 * gss(r)), hC = sum(w.map((v, i) => v * FR[i].E));
    const Har = U[1] / 100 * (1 - Wt), lhv = (h) => h * (1 - Wt) - 2442 * (Wt + 9 * Har);
    S.cal = { U, hD, hM, hC, lhvM: lhv(hM), lhvD: lhv(hD), hCar: hC, ash: U[5] };
  }

  /* ---- самбар, график ---- */
  function drawBoard() {
    bd.scr.set((c, Wd, Hd) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, Wd, Hd);
      txt(c, SRC[srcOf()].n, 20, 34, { f: F(40, 800) });
      const w = S.mass ? comp() : null, R = 140, cx = 158, cy = 232;
      if (w) { pie(c, cx, cy, R, w, COLS); FR.forEach((f, i) => { const y = 96 + i * 46; c.fillStyle = f.c; c.fillRect(312, y - 15, 30, 30); txt(c, `${f.s} ${nf(w[i], 1)}`, 350, y, { f: F(34, 800) }); }); }
      else { c.strokeStyle = "#cbd5e1"; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); txt(c, "Ангилаагүй", cx, cy, { f: F(34, 700), a: "center", c: "#94a3b8" }); }
      txt(c, `Q_н = ${S.cal ? nf(S.cal.lhvM / 1000, 2) + " МДж/кг" : "—"}`, 20, Hd - 66, { f: F(40, 800), c: S.cal ? (S.cal.lhvM < 6000 ? "#dc2626" : "#15803d") : "#334155" });
      txt(c, `W = ${S.Wt != null ? nf(S.Wt, 1) + " %" : "—"}   ρ = ${S.rho != null ? nf(S.rho, 0) + " кг/м³" : "—"}`, 20, Hd - 22, { f: F(34, 800), c: "#334155" });
      c.fillStyle = "#e2e8f0"; c.fillRect(622, 16, 3, Hd - 32);
      const ks = Object.keys(store), x0 = 642, wB = Wd - x0 - 16; txt(c, "Харьцуулалт", x0, 34, { f: F(36, 800) });
      if (!ks.length) { txt(c, "Илчлэг тодорхойлсны", x0, 110, { f: F(28, 700), c: "#94a3b8" }); txt(c, "дараа нэмэгдэнэ", x0, 146, { f: F(28, 700), c: "#94a3b8" }); }
      ks.forEach((k, j) => { const s0 = store[k], y = 66 + j * 124; txt(c, SRC[k].n.replace("Гэр хороолол", "Гэр").replace("Орон сууц", "Байр"), x0, y + 14, { f: F(30, 800) }); let xx = x0; s0.w.forEach((v, i) => { const ww = v / 100 * wB; c.fillStyle = FR[i].c; c.fillRect(xx, y + 34, ww, 38); xx += ww; });
        txt(c, `Үнс ${nf(s0.w[6], 0)} % · Q_н ${nf(s0.lhv / 1000, 1)}`, x0, y + 96, { f: F(30, 800), c: s0.lhv < 6000 ? "#dc2626" : "#334155" }); });
    });
  }
  function chart() {
    if (p.ch === "lhv") { const ks = Object.keys(store); X.chartCfg({ x: "Дээж", y: "Q_н, МДж/кг", lines: [{ y: 6, n: "6 МДж/кг (доод хязгаар)", c: "#dc2626" }, { y: 7, n: "7 (жилийн дундаж)", c: "#f59e0b" }] });
      X.bars(ks.map((k) => [SRC[k].n.replace("Гэр хороолол", "Гэр").replace("Орон сууц", "Байр"), +(store[k].lhv / 1000).toFixed(2), store[k].lhv < 6000 ? "#dc2626" : "#16a34a"])); return; }
    X.chartCfg({ x: "Фракц", y: "Нойтон жингийн %", lines: [] });
    X.bars(S.mass ? comp().map((v, i) => [FR[i].s, +v.toFixed(1), FR[i].c]) : []);
  }

  /* ---- үйлдлүүд ---- */
  function labels() { setL(lPile, items.length ? `Дээж ${nf(curMass(), 0)} кг` : ""); lPile.show(items.some((it) => it.keep && !S.sorted)); }
  function freshSample(anim) {
    S.nS++; S.seed = 1009 * S.nS + 97 * Object.keys(SRC).indexOf(srcOf()) + 13; S.nQ = 0; S.sorted = false; S.mass = S.Wf = S.Wt = S.rho = S.cal = null; S.done = false;
    crateM.fill(0); crateShow(); bFill.scale.y = 0.001; rejFill.scale.y = 0.001; ovTray.forEach((m) => (m.visible = false));
    bScr.set(["0.00 кг"]); oScr.set(["20 °C"]); cal.scr.set(["БЭЛЭН"]); gen();
    if (anim) { Tm = 0; for (const it of items) { const bx = it.hx, by = it.hy, bz = it.hz; it.hx = PX - 6 + Math.random() * 0.5; it.hy = 4.5 + Math.random(); it.hz = PZ; go(it, bx, by, bz, 0.6, Math.random() * 0.6, 0.9 + Math.random() * 0.6); } st = "dump"; dur = 1.6; onDone = null; }
    putAll(); labels(); drawBoard(); chart();
  }
  function quarter() {
    const kept = items.filter((it) => it.keep), M = curMass(), R = coneR(M), R2 = coneR(M / 2), r = rng(S.seed + 3 + S.nQ * 17), sp = quick() ? 1 : 2.4;
    crA.scale.x = crB.scale.x = 2 * R * 1.4 + 0.5; Tm = 0; st = "quarter"; dur = 4.2 * sp;
    for (const it of kept) { const dx = it.hx - PX, dz = it.hz - PZ; it.q = dx * dz > 0; go(it, PX + dx * 1.4, 0.03 + (it.hy - 0.03 - it.hh) * 0.3 + it.hh, PZ + dz * 1.4, 0, 0, 1.0 * sp); }
    onDone = null;
    S._q = () => { // дараагийн шат: хаях ¼ → сав, үлдэх ¼ → шинэ конус
      let j = 0; for (const it of kept) { if (!it.q) { it.keep = false; const t0 = (1.6 + 1.4 * (j++ / kept.length)) * sp; go(it, -7.2 + (r() - 0.5) * 0.9, 0.3 + r() * 0.6, 1.75 + (r() - 0.5) * 1.0, 1.0, t0, t0 + 0.7 * sp, true); }
        else { const ox = it.hx, oy = it.hy, oz = it.hz; conePos(r, it, R2); const bx = it.hx, by = it.hy, bz = it.hz; it.hx = ox; it.hy = oy; it.hz = oz; go(it, bx, by, bz, 0.25, 3.0 * sp, 4.0 * sp); } }
    };
  }
  function sortAll() {
    const kept = items.filter((it) => it.keep), n = kept.length, sp = quick() ? 1 : 3, D = 6 * sp, cnt = new Array(NF).fill(0), r = rng(S.seed + 5);
    crateM.fill(0); Tm = 0; st = "sort"; dur = D + 0.9 * sp;
    kept.forEach((it, j) => { const i = it.f, k = cnt[i]++, lay = Math.floor(k / 12), t0 = j / n * D, cx = CX(i) + (r() - 0.5) * 0.4, cz = CZ + (r() - 0.5) * 0.3;
      go(it, cx, Math.min(0.16 + lay * 0.11 + it.hh, 0.9), cz, 1.2, t0, t0 + 0.8 * sp); it.a.cb = (q) => { crateM[q.f] += q.m; }; });
  }
  const ready = (what) => { if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү — дараа нь " + what + " дахин дар"); return false; } return true; };
  function finish() {
    const was = st; st = "idle";
    if (was === "quarter") { cross.visible = false; S.nQ++; const M = curMass(); rejFill.scale.y = Math.min(1, 0.25 + 0.2 * S.nQ);
      if (M <= ASTM[1] && M >= ASTM[0]) { X.step(1); X.note(`Дээж ${nf(M, 1)} кг — ASTM D5231-ийн 91–136 кг хязгаарт орлоо. Одоо ангилна уу.`); }
      else if (M < ASTM[0]) X.note(`Дээж ${nf(M, 1)} кг — 91 кг-аас бага: төлөөлөх чадвар буурна (гэхдээ ангилж болно).`, true);
      else X.note(`Үлдсэн ${nf(M, 0)} кг > 136 кг — дахин дөрөвчил.`); }
    if (was === "sort") { S.sorted = true; weigh(); crateM.forEach((_, i) => (crateM[i] = S.mass[i])); crateShow(); X.step(2); X.note("Ангилж, сав бүрийг жигнэв — бүрэлдэхүүнийг диаграмд харуулав"); }
    if (was === "dry") { dryCalc(); ovGlow.emissiveIntensity = 0; oScr.set(["105 °C · дууссан"]); X.step(3); X.note(`Нийт чийг W = ${nf(S.Wt, 1)} % (хүнсний хаягдал ${nf(S.Wf[0], 0)} %)`); }
    if (was === "dens") { bScr.set([nf(S.bm, 2) + " кг"]); X.step(4); X.note(`Овор нягт ρ = (${nf(S.bm, 2)} − ${nf(TARE, 2)}) кг / 0.010 м³ = ${nf(S.rho, 0)} кг/м³`); }
    if (was === "cal") { calDone(); }
    labels(); drawBoard(); chart(); X.sync();
  }
  function calDone() {
    const c = S.cal; cal.scr.set([`HHV ${nf(c.hM / 1000, 2)} МДж/кг`]);
    const k = srcOf(), w = comp(); store[k] = { w, Wt: S.Wt, rho: S.rho, lhv: c.lhvM };
    X.step(5); if (Object.keys(store).length >= 2) X.step(6);
    if (!S.done) { S.done = true; X.row([SRC[k].n, nf(sum(S.mass), 1), nf(w[0], 1), nf(w[2], 1), nf(w[6], 1), nf(S.Wt, 1), nf(S.rho, 0), nf(c.lhvM / 1000, 2)]); }
    const ks = Object.keys(store), lo = ks.filter((q) => store[q].lhv < 6000).map((q) => SRC[q].n);
    X.result(`<b>${SRC[k].n}</b>: хуурай дээд илчлэг (калориметр) <b>${nf(c.hM / 1000, 2)} МДж/кг</b>, Дюлонгийн өөрчилсөн томьёо ${nf(c.hD / 1000, 2)} МДж/кг (${nf((c.hD / c.hM - 1) * 100, 0)} %), ` +
      `бүрэлдэхүүнээр (нойтон) ${nf(c.hC / 1000, 2)} МДж/кг. Чийг ${nf(S.Wt, 1)} %, үнслэг (хуурай) ${nf(c.ash, 1)} % → доод илчлэг <b>Q<sub>н</sub> = ${nf(c.lhvM / 1000, 2)} МДж/кг</b>. ` +
      (c.lhvM < 6000 ? "Дэлхийн банкны зөвлөмжийн (Q<sub>н</sub> ≥ 6 МДж/кг, жилийн дундаж ≥ 7) доод хязгаараас <b>бага</b> — нэмэлт түлшгүйгээр шатаах боломжгүй; үнсийг тусад нь цуглуулах нь илүү үр дүнтэй. " : c.lhvM < 7000 ? "Шатаахад хил дээр — улирлын хэлбэлзлийг тооцох шаардлагатай. " : "Шатааж эрчим хүч гаргахад тохиромжтой түвшин. ") +
      (ks.length >= 2 ? `Харьцуулсан ${ks.length} дээжээс ${lo.length ? lo.join(", ") + " нь 6 МДж/кг-аас доогуур." : "бүгд 6 МДж/кг-аас дээш."}` : "Өөр улирал/бүсийн дээжийг шинжилж харьцуулна уу."));
  }
  const ACT = {
    new() { if (!ready("«Шинэ дээж»")) return; freshSample(true); X.step(0); X.note("Хог тээврийн машины ачаанаас ≈ 0.5 т дээж брезент дээр буулгав"); },
    quarter() { if (!ready("«Дөрөвчлөх»")) return; if (S.sorted) { X.note("Дээжийг аль хэдийн ангилсан — шинэ дээж буулгана уу", true); return; } if (curMass() <= ASTM[1]) { X.note(curMass() < ASTM[0] ? "Дээж 91 кг-аас бага болсон тул дахин дөрөвчлөх шаардлагагүй" : `Дээж ${nf(curMass(), 1)} кг — 91–136 кг-ийн хязгаарт байна. Дахин дөрөвчилбөл хэт бага болно — «Ангилж жинлэх» дар.`); return; } quarter(); },
    sort() { if (!ready("«Ангилах»")) return; if (S.sorted) { X.note("Аль хэдийн ангилж жинлэсэн"); return; } const M = curMass(); if (M > ASTM[1]) { X.note(`Дээж ${nf(M, 0)} кг — гараар ангилахад хэт их (≤ 136 кг). Эхлээд «Дөрөвчлөх».`, true); return; } sortAll(); },
    dry() { if (!ready("«Хатаах»")) return; if (!S.sorted) { X.note("Эхлээд ангилж жинлэ — чийгийг фракц бүрийн дэд дээжээр тодорхойлно", true); return; } Tm = 0; st = "dry"; dur = quick() ? 3 : 9; ovTray.forEach((m) => (m.visible = true)); },
    dens() { if (!ready("«Овор нягт»")) return; if (!S.sorted) { X.note("Эхлээд ангилж жинлэ (нягтыг холимог дээжээр хэмжинэ)", true); return; } densCalc(); Tm = 0; st = "dens"; dur = quick() ? 2 : 5; bScr.set([nf(TARE, 2) + " кг"]); },
    cal() { if (!ready("«Илчлэг»")) return; if (S.Wf == null) { X.note("Илчлэгийг хуурай дээжээр тодорхойлно — эхлээд «Хатаах (105 °C)»", true); return; } calCalc(); Tm = 0; st = "cal"; dur = quick() ? 2.5 : 6; cal.scr.set(["Шаталт…"]); },
  };

  let Q = []; // дараалалд орсон үйлдлүүд
  const I = {
    title: "Хатуу хог хаягдлын бүрэлдэхүүн, чийг, нягт, илчлэг",
    goal: "Улаанбаатарын гэр хороолол ба орон сууцны хог хаягдлын <b>бүрэлдэхүүнийг</b> стандарт аргаар (конус үүсгэж дөрөвчлөх, гараар ангилах) тодорхойлж, <b>чийг, овор нягт, илчлэгийг</b> хэмжиж, өвөл–зуны ялгааг шатаах/компостлох технологийн сонголттой холбож дүгнэх.",
    kit: ["Брезент дэвсгэр, хүрз, хуваах загалмай", "8 фракцын сав, жингийн дэвсгэр (0.05 кг)", "10 л хэмжээст сав, платформ жин", "Хатаах шүүгээ 105 °C", "Бомбын калориметр", "Хамгаалах бээлий, маск, хормогч"],
    theory: "<b>Дээж авах</b> (ASTM D5231): машины ачааг конус болгон овоолж, хавтгайруулаад 4 хувааж эсрэг талын хоёр дөрөвний нэгийг хаяна; 91–136 кг үлдтэл давтана. Ширхэг цөөн үед дээжийн алдаа ∝ √(p(1−p)/n).<br>" +
      "<b>Бүрэлдэхүүн</b> w<sub>i</sub> = m<sub>i</sub>/Σm (нойтон жингийн %). <b>Чийг</b> (EN 14346): W = (m<sub>нойтон</sub> − m<sub>хуурай</sub>)/m<sub>нойтон</sub>·100, W = Σw<sub>i</sub>W<sub>i</sub>.<br>" +
      "<b>Овор нягт</b>: ρ = (m − m<sub>сав</sub>)/V. <b>Илчлэг</b>: бүрэлдэхүүнээр Q = Σw<sub>i</sub>E<sub>i</sub>; Дюлонгийн өөрчилсөн томьёо (хуурай): HHV = 337C + 1419(H − O/8) + 93S + 23N, кЖ/кг (элементүүд %).<br>" +
      "Доод илчлэг (нойтон): Q<sub>н</sub> = HHV<sub>хуурай</sub>(1 − W) − 2442(W + 9H<sub>нойтон</sub>), кЖ/кг. Шатаах нөхцөл: Q<sub>н</sub> ≥ 6 МДж/кг (Дэлхийн банк).",
    safety: "Хог хаягдалд хурц шил, зүү, химийн бодис, өвчин үүсгэгч байж болно — <b>зүсэлтэд тэсвэртэй бээлий, FFP2 маск</b>, хормогч өмс. Халуун үнсэнд гал гарч болзошгүй. Хатаах шүүгээ 105 °C — халуун тавиурыг хавчуураар ав. Калориметрийн бомбыг 3 МПа O₂-оор дүүргэх үед тос, өөх наалдуулахгүй.",
    steps: ["Эх үүсвэрийг (бүс, улирал) сонгож машины ачаанаас ≈ 0.5 т дээж буулга", "Конус үүсгэж дөрөвчил: 91–136 кг үлдтэл давт (ASTM D5231)", "8 фракцад гараар ангилж сав бүрийг жинлэ → бүрэлдэхүүн %", "Фракц бүрийн дэд дээжийг 105 °C-д тогтмол жин хүртэл хатаа (EN 14346)", "10 л саванд сул дүүргэж овор нягтыг хэмж", "Илчлэгийг калориметр, Дюлонг, бүрэлдэхүүнээр тодорхойлж харьцуул", "Өөр улирал/бүсийн дээжтэй харьцуулж дүгнэ"],
    params: [
      { k: "src", n: "Дээжийн эх үүсвэр", opts: Object.keys(SRC).map((k) => [k, SRC[k].n]), v: "ger_w" },
      { k: "ch", n: "График", opts: [["comp", "Бүрэлдэхүүн, %"], ["lhv", "Доод илчлэгийн харьцуулалт"]], v: "comp" },
      { k: "quick", n: "Хурдан хөдөлгөөнт дүрс", bool: true, v: true },
    ],
    actions: [{ k: "new", n: "Шинэ дээж буулгах", icon: "plus" }, { k: "quarter", n: "Дөрөвчлөх (¼)", pri: true }, { k: "sort", n: "Ангилж жинлэх", pri: true }, { k: "dry", n: "Хатаах (105 °C)" }, { k: "dens", n: "Овор нягт (10 л)" }, { k: "cal", n: "Илчлэг тодорхойлох", pri: true }],
    chart: { x: "Фракц", y: "Нойтон жингийн %" },
    cols: ["Дээж", "Масс, кг", "Хүнс, %", "Хуванцар, %", "Үнс, %", "Чийг, %", "ρ, кг/м³", "Q_н, МДж/кг"],
    view: { pos: [0.0, 9.4, 18.4], target: [0.0, 1.4, -0.6] },
    reset() { Q = []; store = {}; S.nS = 0; st = "idle"; cross.visible = false; ovGlow.emissiveIntensity = 0; freshSample(false); X.step(0); X.result(null); },
    onParam(k) { if (k === "src") { st = "idle"; cross.visible = false; S.nS = 0; freshSample(false); X.note("Шинэ эх үүсвэрийн дээжийг буулгав: " + SRC[srcOf()].n); } if (k === "ch") chart(); },
    onAction(k) { if (st !== "idle") { queue(X, Q, k); return; } ACT[k]?.(); },
    tick(dt) {
      if (st === "idle") { if (Q.length) { const k = Q.shift(); ACT[k]?.(); } return; }
      Tm += dt; const moving = animStep();
      if (st === "quarter") { const sp = quick() ? 1 : 2.4; cross.visible = Tm > 1.05 * sp && Tm < 3.0 * sp; if (cross.visible) { const k = smo((Tm - 1.05 * sp) / (0.4 * sp)); cross.scale.set(1, Math.max(0.01, k), 1); } if (S._q && Tm > 1.5 * sp) { S._q(); S._q = null; } }
      if (st === "sort") { crateShow(); if ((Tm * 10 | 0) % 3 === 0) labels(); }
      if (st === "dry") { const k = Tm / dur; ovGlow.emissiveIntensity = 0.5 + 0.2 * Math.sin(Tm * 6); scrSet(oScr, [nf(20 + 85 * smo(k * 2), 0) + " °C · " + nf(24 * k, 0) + " ц"]); }
      if (st === "dens") { const k = smo(Tm / (dur * 0.8)); bFill.scale.y = Math.max(0.001, k * (BH - 0.1)); scrSet(bScr, [nf(TARE + (S.bm - TARE) * k, 2) + " кг"]); }
      if (st === "cal") scrSet(cal.scr, [`ΔT = ${nf(2.6 * smo(Tm / dur), 2)} K`]);
      if (Tm >= dur && !moving && !S._q) finish();
    },
    read() {
      const M = S.mass ? sum(S.mass) : curMass(), c = S.cal;
      return [["Эх үүсвэр", SRC[srcOf()].n], ["Дээжийн масс (¼ ×" + S.nQ + ")", nf(M, 1), "кг"], ["Төлөв", { idle: S.sorted ? "ангилсан" : "овоолго", dump: "буулгаж байна", quarter: "дөрөвчилж байна", sort: "ангилж байна", dry: "хатааж байна", dens: "нягт хэмжиж байна", cal: "калориметр" }[st]],
        ["Үнс, шороо", S.mass ? nf(comp()[6], 1) : "—", "%"], ["Нийт чийг W", S.Wt != null ? nf(S.Wt, 1) : "—", "%"], ["Овор нягт ρ", S.rho != null && st !== "dens" ? nf(S.rho, 0) : "—", "кг/м³"],
        ["HHV хуурай (калор. / Дюлонг)", c ? nf(c.hM / 1000, 2) + " / " + nf(c.hD / 1000, 2) : "—", "МДж/кг"], ["Доод илчлэг Q_н", c ? nf(c.lhvM / 1000, 2) : "—", "МДж/кг"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ src: srcOf(), nS: S.nS, nQ: S.nQ, sorted: S.sorted, dry: S.Wf != null, dens: S.rho != null, cal: !!S.cal, store }),
    load(s) {
      if (!s) return; st = "idle"; cross.visible = false; store = s.store || {}; S.nS = (s.nS || 1) - 1; freshSample(false);
      for (let q = 0; q < (s.nQ || 0); q++) { quarter(); for (let g = 0; g < 400 && st !== "idle"; g++) { Tm += 0.05; animStep(); if (S._q && Tm > 1.5 * (quick() ? 1 : 2.4)) { S._q(); S._q = null; } if (Tm >= dur && !items.some((it) => it.a)) { st = "idle"; S.nQ++; cross.visible = false; } } }
      rejFill.scale.y = S.nQ ? Math.min(1, 0.25 + 0.2 * S.nQ) : 0.001;
      if (s.sorted) { sortAll(); for (const it of items) if (it.a) { it.hx = it.a.bx; it.hy = it.a.by; it.hz = it.a.bz; it.a = null; } st = "idle"; S.sorted = true; weigh(); crateM.forEach((_, i) => (crateM[i] = S.mass[i])); crateShow(); }
      if (s.dry && S.sorted) dryCalc(); if (s.dens && S.sorted) { densCalc(); bFill.scale.y = BH - 0.1; bScr.set([nf(S.bm, 2) + " кг"]); } if (s.cal && S.Wf) { calCalc(); S.done = true; cal.scr.set([`HHV ${nf(S.cal.hM / 1000, 2)} МДж/кг`]); }
      putAll(); labels(); drawBoard(); chart();
    },
    dispose() { res.dispose(); },
  };
  return I;
};

/* ======================= sort — материал ялгах шугам (MRF) ======================= */
W.sort = (X) => {
  const p = X.p, res = Res(X);
  // Эд зүйлийн төрөл: m — дундаж масс г, d — хэмжээ мм, ut — агаарт хөвөх (сорогдох) хурд м/с, sh — дүрс; w — оролтын массын %
  const TY = [
    { n: "Цаас, картон", s: "Цаас", m: 80, d: 250, ut: 3.6, sh: 0, w: 40, cl: ["#d6c7a1", "#b08d57", "#f5f5f4"], sz: [0.36, 0.04, 0.28] },
    { n: "Хальс (LDPE)", s: "Хальс", m: 15, d: 300, ut: 2.0, sh: 0, w: 6, cl: ["#f8fafc", "#e0f2fe"], sz: [0.38, 0.02, 0.3] },
    { n: "PET сав", s: "PET", m: 30, d: 220, ut: 7.0, sh: 1, w: 5, cl: ["#bae6fd", "#7dd3fc", "#bbf7d0"], sz: [0.08, 0.3, 0.08] },
    { n: "HDPE сав", s: "HDPE", m: 50, d: 200, ut: 9.0, sh: 1, w: 3.5, cl: ["#f8fafc", "#fde047", "#fb923c"], sz: [0.1, 0.26, 0.1] },
    { n: "Бусад хуванцар (PP, PS, хар)", s: "Бус. хув.", m: 25, d: 150, ut: 6.5, sh: 0, w: 5, cl: ["#111827", "#ef4444", "#a855f7", "#22c55e"], sz: [0.2, 0.08, 0.16] },
    { n: "Төмөр лааз", s: "Fe", m: 60, d: 110, ut: 15, sh: 1, w: 4, cl: ["#9ca3af", "#6b7280"], sz: [0.075, 0.14, 0.075] },
    { n: "Хөнгөн цагаан лааз", s: "Al", m: 15, d: 120, ut: 7.5, sh: 1, w: 1.5, cl: ["#e5e7eb", "#dc2626", "#2563eb"], sz: [0.07, 0.15, 0.07] },
    { n: "Шил (хагархай)", s: "Шил", m: 150, d: 30, ut: 20, sh: 2, w: 25, cl: ["#15803d", "#92400e", "#a7f3d0"], sz: [0.08, 0.07, 0.08] },
    { n: "Органик, нарийн", s: "Нарийн", m: 20, d: 30, ut: 12, sh: 2, w: 10, cl: ["#78350f", "#57534e", "#a16207"], sz: [0.06, 0.05, 0.06] },
  ];
  const NT = TY.length, CNT = (() => { const c = TY.map((t) => t.w / t.m), s = sum(c); return c.map((v) => v / s); })();
  // урсгалууд: 0 тромелийн нарийн, 1 агаар (цаас/хальс), 2 Fe, 3 NIR, 4 Al, 5 үлдэгдэл
  const ST = [
    { n: "Нарийн (<a мм)", c: "#a16207", f: "#57351a", t: [7, 8] }, { n: "Цаас/хальс (агаар)", c: "#d4a373", f: "#efe3c8", t: [0, 1] }, { n: "Fe (соронз)", c: "#64748b", f: "#3f3f46", t: [5] },
    { n: "NIR зорилт", c: "#0ea5e9", f: "#bae6fd", t: [2] }, { n: "Al (эргүүлгийн гүйдэл)", c: "#dc2626", f: "#e5e7eb", t: [6] }, { n: "Үлдэгдэл (булшлах)", c: "#57534e", f: "#1c1917", t: [] },
  ];
  const tgt = () => (p.tgt === "hdpe" ? 3 : 2), stName = (k, tg) => k === 0 ? `Нарийн (<${+p.ap || 50} мм)` : k === 3 ? (tg === 3 ? "HDPE (NIR)" : "PET (NIR)") : ST[k].n;
  const targets = (k, tg) => (k === 3 ? [tg] : ST[k].t);
  const NRUN = 480;

  /* ---- 3D шугам ---- */
  const B1 = belt(X, res, -7.9, -6.5, 3.3, 0, 1.0), B2 = belt(X, res, -4.3, 0.3, 2.2, 0, 1.2), B3 = belt(X, res, 0.1, 3.6, 1.5, 0, 1.2), B4 = belt(X, res, 3.55, 5.95, 0.75, 0, 1.0);
  X.tag(B2.g.children[0], "Тууз дамжуулагч (бодитоор өргөн 1.2 м — шугамыг ≈ 1:10 загвараар харуулав)"); X.tag(B3.g.children[0], "NIR ялгагчийн хурдасгах тууз"); X.tag(B1.g.children[0], "Тэжээгч тууз — тэжээлийн хурд (т/ц)");
  const hop = X.add(new T.Mesh(res.geo(new T.CylinderGeometry(0.95, 0.5, 0.8, 4, 1, true)), X.mat("#64748b", { m: 0.5, r: 0.45, side: 2 })), -7.45, 3.95, 0); hop.rotation.y = Math.PI / 4; X.tag(hop, "Тэжээлийн бункер (холимог хог)");
  // тромель — нүхтэй эргэдэг бөмбөр
  const hc = document.createElement("canvas"); hc.width = hc.height = 128; { const c = hc.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#000"; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.beginPath(); c.arc(32 + i * 64, 32 + j * 64, 21, 0, TAU); c.fill(); } }
  const hT = res.tex(hc); hT.wrapS = hT.wrapT = T.RepeatWrapping; hT.repeat.set(7, 4);
  const trM = res.mat("#94a3b8", { m: 0.75, r: 0.35, side: 1 }); trM.alphaMap = hT; trM.alphaTest = 0.5;
  const drum = X.add(new T.Mesh(res.geo(new T.CylinderGeometry(0.7, 0.7, 2.0, 32, 1, true)), trM), -5.4, 2.95, 0); drum.rotation.z = Math.PI / 2; X.tag(drum, "Тромель (эргэдэг шигшүүр): нүхнээс бага хэсгүүд (шил, органик) доош унана");
  [-6.25, -4.55].forEach((x) => { const ty = X.add(new T.Mesh(res.geo(new T.TorusGeometry(0.72, 0.06, 8, 32)), X.mat("#475569", { m: 0.6 })), x, 2.95, 0); ty.rotation.y = Math.PI / 2; [-0.45, 0.45].forEach((z) => { const rl = X.add(X.cyl(0.1, 0.1, 0.24, "#1f2937", { seg: 12 }), x + 0.12, 2.06, z); rl.rotation.z = Math.PI / 2; }); });
  [-6.35, -4.45].forEach((x) => [-0.45, 0.45].forEach((z) => X.add(X.box(0.1, 1.9, 0.1, "#475569", { m: 0.5 }), x, 0, z)));
  [-0.45, 0.45].forEach((z) => X.add(X.box(2.0, 0.08, 0.14, "#475569", { m: 0.5 }), -5.4, 1.9, z));
  // урсгалын савнууд
  const bins = [], binFill = [];
  function mkBin(k, x, z, w, d, h, y = 0, txt0) {
    const cr = crate(X, w, d, h, X.mat(ST[k].c, { r: 0.6 })); X.add(cr, x, y, z); X.tag(cr.children[1], "Урсгалын сав: " + (txt0 || ST[k].n));
    const f = X.add(X.box(w - 0.14, 1, d - 0.14, X.mat(ST[k].f, { r: 0.95 })), x, y + 0.06, z); f.scale.y = 0.001; binFill[k] = { m: f, h: h - 0.1 };
    const t = X.text(txt0 || ST[k].n, { w: Math.min(w - 0.1, 1.1), size: 40, bg: "#ffffff", color: "#0f172a" }); X.add(t, x, y + h * 0.55, z + d / 2 + 0.01); bins[k] = t;
  }
  mkBin(0, -5.4, 0, 1.7, 1.1, 1.2, 0, "Нарийн фракц");
  // агаарын ангилагч (сорох юүлүүр + циклон)
  const hood = X.add(new T.Mesh(res.geo(new T.CylinderGeometry(0.35, 0.85, 0.7, 4, 1, true)), X.mat("#16a34a", { m: 0.3, r: 0.5, side: 2 })), -3.3, 3.1, 0); hood.rotation.y = Math.PI / 4; X.tag(hood, "Сорох юүлүүр — агаарын урсгал хөнгөн хавтгай зүйлсийг (цаас, хальс) өргөнө");
  X.add(X.tube([[-3.3, 3.45, 0], [-3.3, 4.25, 0], [-3.3, 4.35, -1.3], [-3.3, 3.65, -2.15]], 0.2, "#15803d", { seg: 24 }), 0, 0, 0);
  X.tag(X.add(X.cyl(0.45, 0.45, 0.7, "#16a34a", { m: 0.3 }), -3.3, 3.2, -2.55), "Циклон — агаараас цаас, хальсыг салгана"); X.add(X.cyl(0.45, 0.1, 0.8, "#16a34a", { m: 0.3 }), -3.3, 2.4, -2.55);
  X.add(X.cyl(0.12, 0.12, 1.0, "#334155", { m: 0.4 }), -3.3, 1.4, -2.55);
  const fan = X.add(X.cyl(0.25, 0.25, 0.4, "#334155", { m: 0.5 }), -3.3, 3.9, -2.55); X.tag(fan, "Сэнс — агаарын хурд u (м/с)");
  [-3.95, -2.65].forEach((x) => X.add(X.box(0.08, 3.25, 0.08, "#475569"), x, 0, -2.55)); X.add(X.box(1.38, 0.08, 0.12, "#475569"), -3.3, 3.17, -2.55);
  mkBin(1, -3.3, -2.55, 1.1, 1.0, 1.4, 0, "Цаас, хальс");
  // туузан дээрх соронз (хөндлөн тууз)
  const MX = -1.5;
  X.tag(X.add(X.box(1.1, 0.42, 2.4, "#1e3a8a", { m: 0.4, r: 0.4 }), MX, 2.98, 0.7), "Туузан дээрх соронзон ялгагч (хөндлөн тууз) — төмрийг өргөж хажуу тийш зөөнө");
  const mBelt = X.add(X.box(1.2, 0.06, 2.5, "#1f2937", { r: 0.9 }), MX, 2.9, 0.7);
  [[-2.12, -0.75], [-0.88, -0.75], [-2.12, 2.0], [-0.88, 2.0]].forEach(([x, z]) => X.add(X.box(0.08, 3.0, 0.08, "#475569"), x, 0, z));
  mkBin(2, MX, 2.62, 1.0, 1.1, 0.9, 0, "Fe");
  // NIR ялгагч
  X.tag(X.add(X.box(1.3, 0.5, 1.5, "#0f172a", { m: 0.3, r: 0.4 }), 2.0, 2.3, 0), "NIR оптик ялгагч (900–1700 нм спектр, хэсэг бүрийг танина)");
  [-0.8, 0.8].forEach((z) => X.add(X.box(0.08, 2.3, 0.08, "#475569"), 2.0, 0, z));
  const beamM = res.basic("#38bdf8", { op: 0.55, add: true }), beam = X.add(new T.Mesh(res.geo(new T.PlaneGeometry(0.06, 1.1)), beamM), 2.0, 1.51, 0); beam.rotation.x = -Math.PI / 2;
  X.tag(X.add(X.box(0.2, 0.16, 1.2, "#334155", { m: 0.5 }), 3.86, 1.18, 0), "Агаарын хошууны эгнээ (хавхлага ≈ 5 мс)");
  const puffM = res.basic("#e0f2fe", { op: 0.0 }), puff = X.add(new T.Mesh(res.geo(new T.SphereGeometry(0.22, 12, 8)), puffM), 3.85, 1.45, 0);
  const hopC = crate(X, 1.2, 1.4, 1.0, X.mat(ST[3].c, { r: 0.6 })); X.add(hopC, 4.9, 1.45, 0); X.tag(hopC.children[1], "NIR-ээр ялгасан хуванцрын бункер");
  [[4.35, -0.75], [5.45, -0.75], [4.35, 0.75], [5.45, 0.75]].forEach(([x, z]) => X.add(X.box(0.08, 1.45, 0.08, "#475569"), x, 0, z));
  { const f = X.add(X.box(1.06, 1, 1.26, X.mat(ST[3].f, { r: 0.95 })), 4.9, 1.51, 0); f.scale.y = 0.001; binFill[3] = { m: f, h: 0.9 }; const t = X.text("PET", { w: 0.7, size: 44, bg: "#ffffff" }); X.add(t, 4.9, 1.95, 0.71); bins[3] = t; }
  // эргүүлгийн гүйдлийн ялгагч
  const ecC = document.createElement("canvas"); ecC.width = 256; ecC.height = 64; { const c = ecC.getContext("2d"); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#dc2626" : "#1d4ed8"; c.fillRect(i * 16, 0, 16, 64); } }
  const ecT = res.tex(ecC), ecs = X.add(new T.Mesh(res.geo(new T.CylinderGeometry(0.38, 0.38, 1.0, 32)), res.mat("#ffffff", { m: 0.3, r: 0.4, map: ecT })), 6.0, 0.4, 0); ecs.scale.set(0.95, 1, 0.95); ecs.rotation.x = Math.PI / 2;
  X.tag(ecs, "Эргүүлгийн гүйдлийн ялгагч: ≈ 3000 эрг/мин эргэх соронзон ротор Al-д гүйдэл үүсгэж түлхэнэ");
  [-0.56, 0.56].forEach((z) => X.add(X.box(0.5, 0.75, 0.06, "#475569"), 6.0, 0, z));
  X.tag(X.add(X.box(0.05, 1.0, 1.2, "#94a3b8", { m: 0.6 }), 7.18, 0, 0), "Хуваах хавтан (splitter)");
  mkBin(5, 6.75, 0, 0.7, 1.2, 0.65, 0, "Үлдэгдэл"); mkBin(4, 7.65, 0, 0.8, 1.2, 0.65, 0, "Al");
  bins[5].scale.setScalar(0.75); bins[4].scale.setScalar(0.75);
  // самбар
  const bd = board(X, 4.8, 2.7, { px: 1024, y: 3.1 }); X.add(bd.g, 2.4, 0, -2.85); X.tag(bd.g, "Санкей диаграм: оролтын массын урсгал бүрт хуваарилагдсан хэсэг, гарц ба цэвэр байдал");
  const L = { tr: X.label("Тромель", [-5.4, 4.0, 0]), air: X.label("Агаарын ангилагч", [-3.3, 4.75, -0.6]), mag: X.label("Соронз", [MX, 3.75, 1.2]), nir: X.label("NIR + агаарын хошуу", [2.0, 2.95, 0.75]), ecs: X.label("Эргүүлгийн гүйдэл", [6.3, 1.25, 1.1]) };

  /* ---- эд зүйлс ---- */
  const CAP = 260, IM = [inst(X, res, new T.BoxGeometry(1, 1, 1), CAP), inst(X, res, new T.CylinderGeometry(1, 1, 1, 10), CAP), inst(X, res, new T.IcosahedronGeometry(1, 0), CAP)];
  const free = [[], [], []]; IM.forEach((im, k) => { im.count = CAP; for (let i = CAP - 1; i >= 0; i--) { free[k].push(i); putI(im, i, 0, -50, 0, 0, 0, 0, 0, 0); } im.instanceMatrix.needsUpdate = true; });
  let act = [], run = null, RUNS = [], spawnAcc = 0, Tm = 0, puffT = 0, nRun = 0;
  const quick = () => p.quick !== false;
  const vb = () => 1.4 * +p.v; // харагдах туузны хурд дм/с
  function decide(r, ty, size, ut) {
    const v = +p.v, feed = +p.feed, phi = clamp(0.08 * feed / v, 0.02, 1.2), a = +p.ap || 50, u = +p.u, B = +p.B, th = +p.th, tg = tgt();
    const D = { pass: false, lift: false, mag: false, nir: false, ecs: false, passX: -6.2 + r() * 1.6 };
    // тромель (Годены загвар): нэг удаа нүхтэй учрахад нэвтрэх магадлал p = (1 − d/a)², бөмбөрт N удаа учирна; ачаалал ихсэхэд N буурна
    const N = 26 * (1 - 0.45 * clamp(feed / 12, 0, 1));
    if (size < a && r() < 1 - (1 - (1 - size / a) ** 2) ** N) { D.pass = true; return D; }
    if ((ty === 0 || ty === 1 || ty === 4) && r() < 0.03) { D.pass = true; return D; } // урагдсан цаас, таг, жижиг хэлтэрхий — нарийн фракцыг бохирдуулна
    const lg = (x) => 1 / (1 + Math.exp(-x));
    if (r() < lg((u - ut) / 0.8) * (1 - 0.5 * clamp(phi, 0, 1))) { D.lift = true; return D; }
    if (ty === 5) { const Bc = 32 + 40 * phi + 6 * (v - 2.5); if (r() < lg((B - Bc) / 10)) { D.mag = true; return D; } }
    else if (r() < (0.004 + 0.05 * phi) * B / 100) { D.mag = true; return D; } // хавчигдаж дагалдах
    // NIR: таних итгэлийн оноо
    let sc;
    if (ty === tg) sc = r() < 0.06 ? 0.35 + 0.3 * r() : 0.93 + 0.04 * gss(r); // шошго/бохирдолтой бол оноо буурна
    else if (ty === 4) sc = r() < 0.3 ? 0.02 : r() < 0.25 ? 0.62 + 0.12 * gss(r) : 0.2 + 0.1 * gss(r); // хар хуванцар NIR-т үл харагдана; PET-G/PP-ийн төөрөгдөл
    else if (ty === 2 || ty === 3) sc = 0.25 + 0.12 * gss(r);
    else sc = 0.08 + 0.08 * gss(r);
    if (r() < 0.3 * clamp(phi, 0, 1)) sc *= 0.65; // давхарлагдсан үед хэсэгчлэн далдлагдана
    const hit = clamp(0.99 - 0.025 * (v - 1), 0.8, 0.99);
    if ((sc > th && r() < hit) || r() < 0.025 * phi + (v > 3 ? 0.006 : 0)) { D.nir = true; return D; }
    if (ty === 6 ? r() < 0.93 - 0.3 * clamp(phi, 0, 1) : r() < 0.006) D.ecs = true;
    return D;
  }
  function spawn() {
    const r = run.r, u = r(); let ty = 0, acc = 0; for (let i = 0; i < NT; i++) { acc += CNT[i]; if (u <= acc) { ty = i; break; } }
    const t = TY[ty], sh = t.sh; if (!free[sh].length) return false;
    const k = clamp(Math.exp(0.25 * gss(r)), 0.7, 1.5), m = t.m * k ** 3 * (0.9 + 0.2 * r()), size = t.d * k, ut = t.ut * (0.85 + 0.3 * r());
    const it = { ty, sh, R: run, idx: free[sh].pop(), m, x: -7.7, y: 0, z: (r() - 0.5) * 0.6, rx: sh === 1 && r() < 0.8 ? Math.PI / 2 : 0, ry: r() * TAU, sx: t.sz[0] * k, sy: t.sz[1] * k, sz: t.sz[2] * k, st: "b1", arc: null, D: decide(rng(9973 + 7919 * run.n), ty, size, ut), ph: r() * TAU };
    it.hh = sh === 2 ? it.sy : sh === 1 && it.rx ? it.sx : it.sy / 2; it.y = 3.3 + it.hh;
    IM[sh].setColorAt(it.idx, X.col(t.cl[Math.floor(r() * t.cl.length)])); if (IM[sh].instanceColor) IM[sh].instanceColor.needsUpdate = true;
    run.feed[ty] += m; act.push(it); return true;
  }
  function arc(it, bx, by, bz, h, d, next) { it.arc = { ax: it.x, ay: it.y, az: it.z, bx, by, bz, h, d, k: 0, next }; }
  function out(it, k) { it.R.S[k][it.ty] += it.m; it.st = "gone"; }
  function upd(it, dt) {
    if (it.arc) { const a = it.arc; a.k += dt / a.d; const k = Math.min(1, a.k), e = k; it.x = lerp(a.ax, a.bx, e); it.z = lerp(a.az, a.bz, e); it.y = lerp(a.ay, a.by, e) + 4 * k * (1 - k) * a.h; it.ry += dt * 3; if (k >= 1) { it.arc = null; a.next(); } return; }
    const v = vb(), D = it.D;
    switch (it.st) {
      case "b1": it.x += v * dt; if (it.x >= -6.5) arc(it, -6.1, 2.3 + it.hh, it.z * 0.5, 0.1, 0.25, () => (it.st = "tr")); break;
      case "tr": it.x += v * 0.55 * dt; it.ph += dt * 5; it.z = Math.sin(it.ph) * 0.32; it.y = 2.3 + it.hh + 0.18 * Math.abs(Math.sin(it.ph * 0.5)); it.rx += dt * 2;
        if (D.pass && it.x >= D.passX) arc(it, -5.4 + (Math.random() - 0.5) * 1.2, 0.25 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8, 0, 0.35, () => out(it, 0));
        else if (it.x >= -4.45) arc(it, -4.1, 2.2 + it.hh, it.z * 0.6, 0.05, 0.25, () => (it.st = "b2")); break;
      case "b2": it.x += v * dt;
        if (D.lift && it.x >= -3.3) arc(it, -3.3, 3.45, 0, 0.1, 0.3, () => out(it, 1));
        else if (D.mag && it.x >= MX) arc(it, MX, 2.85 - it.hh, it.z, 0, 0.18, () => (it.st = "mg"));
        else if (it.x >= 0.3) arc(it, 0.7, 1.5 + it.hh, it.z, 0.05, 0.25, () => (it.st = "b3")); break;
      case "mg": it.z += 2.2 * dt; if (it.z >= 2.15) arc(it, MX + (Math.random() - 0.5) * 0.5, 0.3 + Math.random() * 0.3, 2.62, 0, 0.35, () => out(it, 2)); break;
      case "b3": it.x += v * dt; if (it.x >= 3.6) { if (D.nir) { puffT = 0.25; arc(it, 4.9 + (Math.random() - 0.5) * 0.6, 1.75, it.z * 0.6, 1.0, 0.45, () => out(it, 3)); } else arc(it, 4.0, 0.75 + it.hh, it.z * 0.7, 0, 0.25, () => (it.st = "b4")); } break;
      case "b4": it.x += v * dt; if (it.x >= 5.95) { if (D.ecs) arc(it, 7.65 + (Math.random() - 0.5) * 0.4, 0.35, it.z * 0.6, 0.75, 0.5, () => out(it, 4)); else arc(it, 6.7, 0.3, it.z * 0.6, 0.05, 0.3, () => out(it, 5)); } break;
    }
  }

  /* ---- үр дүн ---- */
  function stats(R0) {
    const tg0 = R0.tg || 2, feedT = sum(R0.feed) || 1, rec = [], pur = [], share = [];
    for (let k = 0; k < 6; k++) { const S = R0.S[k], tot = sum(S), tg = targets(k, tg0), tm = sum(tg.map((t) => S[t])), tf = sum(tg.map((t) => R0.feed[t])); share.push(tot / feedT * 100); rec.push(tf > 0 ? tm / tf * 100 : NaN); pur.push(tot > 0 && tg.length ? tm / tot * 100 : NaN); }
    return { rec, pur, share, feedT };
  }
  function sankey(c, Wd, Hd, R0) {
    const s = stats(R0), x0 = 30, x1 = 62, x2 = 470, x3 = 500, top = 74, H = Hd - top - 22, gap = 10, Hn = H - gap * 5, LH = 54;
    c.fillStyle = "#334155"; c.fillRect(x0, top, x1 - x0, H); txt(c, `Оролт ${nf(s.feedT / 1000, 1)} кг`, x0, top - 18, { f: F(24, 800) });
    let yl = top, yr = top; const Y = [];
    for (let k = 0; k < 6; k++) {
      const h = Math.max(2, s.share[k] / 100 * Hn), hl = s.share[k] / 100 * H;
      c.fillStyle = ST[k].c; c.globalAlpha = 0.45; c.beginPath(); c.moveTo(x1, yl); c.bezierCurveTo((x1 + x2) / 2, yl, (x1 + x2) / 2, yr, x2, yr); c.lineTo(x2, yr + h); c.bezierCurveTo((x1 + x2) / 2, yr + h, (x1 + x2) / 2, yl + hl, x1, yl + hl); c.closePath(); c.fill(); c.globalAlpha = 1;
      c.fillRect(x2, yr, x3 - x2, h); Y.push(yr + h / 2); yl += hl; yr += h + gap;
    }
    // шошгууд давхцахгүйгээр (хамгийн бага зай LH)
    const L = Y.slice(); for (let k = 1; k < 6; k++) L[k] = Math.max(L[k], L[k - 1] + LH); const over = L[5] + 20 - Hd; if (over > 0) for (let k = 5; k >= 0; k--) L[k] = Math.max(top + 12, Math.min(L[k] - over, k < 5 ? L[k + 1] - LH : Infinity));
    for (let k = 0; k < 6; k++) {
      const xl = x3 + 34; if (Math.abs(L[k] - Y[k]) > 3) { c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(x3 + 2, Y[k]); c.lineTo(xl - 6, L[k] - 8); c.stroke(); }
      txt(c, `${stName(k, R0.tg)} — ${nf(s.share[k], 1)} %`, xl, L[k] - 10, { f: F(25, 800) });
      if (k < 5) txt(c, `гарц ${nf(s.rec[k], 0)} % · цэвэр ${nf(s.pur[k], 0)} %`, xl, L[k] + 16, { f: F(22, 700), c: "#475569" });
    }
  }
  function drawBoard() {
    bd.scr.set((c, Wd, Hd) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, Wd, Hd);
      txt(c, "MRF-ийн массын баланс (Санкей)", 20, 30, { f: F(32, 800) });
      const R0 = run || RUNS[RUNS.length - 1]?.R0; if (R0 && sum(R0.feed) > 0) sankey(c, Wd, Hd, R0); else txt(c, "«Шугамыг ажиллуулах» дарж туршилт эхлүүл", Wd / 2, Hd / 2, { f: F(24, 700), a: "center", c: "#94a3b8" });
      if (run) txt(c, `Ажиллаж байна: ${run.n}/${NRUN}`, Wd - 20, 30, { f: F(26, 800), a: "right", c: "#0ea5e9" }); });
  }
  const CH = { nir: { x: "NIR итгэлийн босго θ", k: 3, f: (q) => q.th }, air: { x: "Агаарын хурд u, м/с", k: 1, f: (q) => q.u }, mag: { x: "Соронзон индукц B, мТ", k: 2, f: (q) => q.B }, v: { x: "Туузны хурд v, м/с", k: 3, f: (q) => q.v } };
  function chart() {
    const C = CH[p.ch] || CH.nir, nm = C.k === 3 ? (tgt() === 2 ? "PET" : "HDPE") : C.k === 1 ? "Цаас/хальс" : "Fe";
    X.chartCfg({ x: C.x, y: "%", type: "both", yr: [0, 100], series: [{ n: nm + " гарц", c: "#16a34a" }, { n: nm + " цэвэр байдал", c: "#2563eb" }] });
    const L0 = RUNS.filter((q) => p.ch !== "nir" && p.ch !== "v" ? true : q.tg === tgt()).map((q) => [C.f(q), q.s.rec[C.k], q.s.pur[C.k]]).sort((a, b) => a[0] - b[0]);
    X.plotSet(0, L0.map((q) => [q[0], +fin(q[1]).toFixed(1)])); X.plotSet(1, L0.map((q) => [q[0], +fin(q[2]).toFixed(1)]));
  }
  function finishRun() {
    const s = stats(run), q = { th: +p.th, v: +p.v, u: +p.u, B: +p.B, feed: +p.feed, tg: tgt(), s, R0: { tg: run.tg, feed: run.feed.slice(), S: run.S.map((a) => a.slice()) } }; RUNS.push(q); if (RUNS.length > 40) RUNS.shift();
    const rp = (k) => `${nf(s.rec[k], 0)} / ${nf(s.pur[k], 0)}`;
    X.row([nf(q.v, 1), nf(q.feed, 0), nf(q.u, 1), nf(q.B, 0), nf(q.th, 2), rp(1), rp(2), rp(3), rp(4), nf(s.share[5], 1)]);
    run = null; binsShow(); X.step(2); if (RUNS.length >= 2) X.step(3); if (new Set(RUNS.map((r) => r.th)).size >= 3) X.step(4); if (new Set(RUNS.map((r) => r.v)).size >= 2) X.step(5);
    const nm = tgt() === 2 ? "PET" : "HDPE";
    X.result(`Туршилт ${RUNS.length}: ${nm} — гарц <b>${nf(s.rec[3], 1)} %</b>, цэвэр байдал <b>${nf(s.pur[3], 1)} %</b> (θ = ${nf(q.th, 2)}); Fe ${rp(2)} %, Al ${rp(4)} %, цаас/хальс ${rp(1)} % (гарц / цэвэр). ` +
      `Булшлах үлдэгдэл ${nf(s.share[5], 1)} %. ` + (s.pur[3] < 90 ? "NIR-ийн цэвэр байдал 90 %-иас бага — босгыг өсгөх эсвэл туузны ачааллыг (т/ц) бууруул. " : s.rec[3] < 80 ? "Цэвэр байдал өндөр боловч гарц бага — босгыг бууруулж болно (гарц ↔ цэвэр байдлын харилцан хамаарал). " : "Гарц, цэвэр байдал хоёулаа сайн түвшинд. ") +
      `Туузны ачаалал φ ≈ ${nf(clamp(0.08 * q.feed / q.v, 0, 1.2) * 100, 0)} % — давхарлалт ихсэхэд бүх ялгагчийн үр ашиг буурна.`);
    drawBoard(); chart(); X.sync();
  }
  function binsShow() { const R0 = run || RUNS[RUNS.length - 1]?.R0; for (let k = 0; k < 6; k++) { const b = binFill[k]; if (!b) continue; const m = R0 ? sum(R0.S[k]) : 0; b.m.scale.y = Math.max(0.001, b.h * clamp(Math.sqrt(m / 9000), 0, 1)); } }
  function binText() { const t = tgt() === 2 ? "PET" : "HDPE"; if (bins[3]._t !== t) { bins[3]._t = t; const n = X.text(t, { w: 0.7, size: 44, bg: "#ffffff" }); n.position.copy(bins[3].position); X.g.add(n); X.g.remove(bins[3]); bins[3].geometry.dispose(); bins[3].material.map?.dispose(); bins[3].material.dispose(); bins[3] = n; n._t = t; } }
  // Туршилт бүрд ижил стандарт багцыг (ижил 480 хэсэг) дахин тэжээнэ — тохиргооны нөлөөг шууд харьцуулна (common random numbers)
  function start() { nRun++; run = { tg: tgt(), r: rng(7919 + 31), n: 0, feed: new Array(NT).fill(0), S: Array.from({ length: 6 }, () => new Array(NT).fill(0)) }; spawnAcc = 0; X.step(0); X.step(1); drawBoard(); }

  const I = {
    title: "Хатуу хог хаягдлыг ангилан ялгах шугам (MRF)",
    goal: "Материал ялгах үйлдвэрийн (MRF) үндсэн тоног төхөөрөмжийн — <b>тромель, агаарын ангилагч, соронз, NIR оптик ялгагч, эргүүлгийн гүйдлийн ялгагч</b> — ажиллах зарчмыг судалж, урсгал бүрийн <b>гарц (recovery)</b> ба <b>цэвэр байдлыг (purity)</b> хэмжиж, тохиргоо ба ачааллын нөлөөг тогтоох.",
    kit: ["Тэжээгч бункер, тууз дамжуулагч (4)", "Тромель (нүх 50 / 80 мм)", "Сорох агаарын ангилагч, циклон", "Туузан дээрх соронз", "NIR ялгагч + агаарын хошуу", "Эргүүлгийн гүйдлийн ялгагч", "Урсгал тус бүрийн сав, жин"],
    theory: "<b>Гарц</b> (recovery) R<sub>i</sub> = m<sub>i,зорилт→урсгал</sub> / m<sub>i,оролт</sub>·100 %; <b>цэвэр байдал</b> (purity) P = m<sub>зорилт</sub> / m<sub>урсгал</sub>·100 %. Хоёулаа өндөр байх нь ховор — ялгагчийн тохиргоо нэгийг өсгөхөд нөгөө нь буурдаг.<br>" +
      "<b>Тромель</b> (Годены загвар): d &lt; a хэсэг нэг удаа нүхтэй учрахад нэвтрэх магадлал p = (1 − d/a)², бөмбөрт N удаа учирвал P = 1 − (1 − p)<sup>N</sup>; ачаалал ихсэхэд N буурна. <b>Агаарын ангилагч</b>: агаарын хурд u &gt; хэсгийн сорогдох хурд u<sub>t</sub> бол өргөгдөнө (хавтгай, хөнгөн цаас/хальс u<sub>t</sub> ≈ 2–4 м/с). " +
      "<b>Соронз</b>: F ∝ V·χ·B·∇B — зөвхөн ферросоронзон төмөр. <b>Эргүүлгийн гүйдэл</b>: хувьсах соронзон орон дамжуулагч Al-д гүйдэл үүсгэж (Ленцийн дүрэм) түлхэнэ; F ∝ σ/ρ (Al-д хамгийн их). " +
      "<b>NIR</b>: 900–1700 нм-ийн ойрын хэт улаан спектрээр полимерийг таньж, итгэлийн оноо θ-оос их бол агаарын хошуугаар шидэнэ; хар хуванцар (хөө тоосгон пигмент) NIR-ийг шингээж танигдахгүй.<br>" +
      "Туузны ачаалал φ ∝ Q/v: давхарлалт ихсэхэд хэсгүүд далдлагдаж, хавчигдаж дагалдан цэвэр байдал ба гарц буурна. Туршилт бүрд <b>ижил стандарт багцыг</b> (≈ 480 хэсэг, жингийн 25 % шил, 40 % цаас) тэжээдэг тул ялгааг зөвхөн тохиргоо үүсгэнэ.",
    safety: "Ажиллаж буй тууз, ротор руу гар бүү хийх; засвар үйлчилгээний өмнө <b>түгжиж-тэмдэглэх (LOTO)</b>. Хүчтэй соронзны ойролцоо зүрхний аппарат, багаж авч явахгүй. Тоосонцор, нян — FFP2 маск, чих хамгаалагч (&gt; 85 дБ).",
    steps: ["Тохиргоог сонгож шугамыг ажиллуул (≈ 480 хэсэг)", "Хэсэг бүр урсгал руу хэрхэн ангилагдсаныг ажигла", "Урсгал бүрийн гарц, цэвэр байдлыг Санкей диаграмаас унш", "Нэг параметрийг өөрчилж дахин туршилт хий", "NIR босгыг дор хаяж 3 утгаар өөрчилж гарц–цэвэр байдлын муруй байгуул", "Туузны хурд/тэжээлийн ачааллын нөлөөг тогтоож дүгнэ"],
    params: [
      { k: "v", n: "Туузны хурд v", u: "м/с", min: 1, max: 4, step: 0.5, v: 2.5 },
      { k: "feed", n: "Тэжээлийн хурд Q", u: "т/ц", min: 2, max: 12, step: 1, v: 6 },
      { k: "ap", n: "Тромелийн нүх", opts: [[50, "50 мм"], [80, "80 мм"]], v: 50 },
      { k: "u", n: "Агаарын хурд u", u: "м/с", min: 2, max: 10, step: 0.5, v: 5 },
      { k: "B", n: "Соронзон индукц B", u: "мТ", min: 20, max: 120, step: 5, v: 80 },
      { k: "th", n: "NIR итгэлийн босго θ", min: 0.5, max: 0.98, step: 0.02, v: 0.8 },
      { k: "tgt", n: "NIR зорилтот полимер", opts: [["pet", "PET (1)"], ["hdpe", "HDPE (2)"]], v: "pet" },
      { k: "ch", n: "График", opts: [["nir", "NIR: гарц/цэвэр – θ"], ["air", "Агаар: цаас – u"], ["mag", "Соронз: Fe – B"], ["v", "NIR – туузны хурд"]], v: "nir" },
      { k: "quick", n: "Хурдан (×4 цаг)", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Шугамыг ажиллуулах", icon: "play", pri: true }, { k: "stop", n: "Зогсоох" }, { k: "clr", n: "Үр дүнг цэвэрлэх" }],
    chart: { x: "NIR итгэлийн босго θ", y: "%", type: "both", yr: [0, 100], series: [{ n: "PET гарц", c: "#16a34a" }, { n: "PET цэвэр байдал", c: "#2563eb" }] },
    cols: ["v, м/с", "Q, т/ц", "u, м/с", "B, мТ", "θ", "Цаас R/P, %", "Fe R/P, %", "NIR R/P, %", "Al R/P, %", "Үлдэгдэл, %"],
    view: { pos: [-0.3, 10.2, 18.6], target: [-0.3, 1.9, -0.3] },
    reset() { act.forEach((it) => { free[it.sh].push(it.idx); putI(IM[it.sh], it.idx, 0, -50, 0, 0, 0, 0, 0, 0); }); act = []; IM.forEach((im) => (im.instanceMatrix.needsUpdate = true)); run = null; RUNS = []; nRun = 0; binText(); binsShow(); drawBoard(); chart(); X.result(null); },
    onParam(k) { if (k === "tgt") { binText(); chart(); } if (k === "ch") chart(); if (run && ["v", "feed", "u", "B", "th", "ap", "tgt"].includes(k)) X.note("Шинэ тохиргоо дараагийн туршилтаас үйлчилнэ (одоогийн туршилтын хэсгүүдийг аль хэдийн ангилсан)"); },
    onAction(k) {
      if (k === "run") { if (run) { X.note("Шугам ажиллаж байна — туршилт дуусахыг хүлээнэ үү"); return; } start(); X.note(`Туршилт ${nRun}: v = ${nf(+p.v, 1)} м/с, Q = ${p.feed} т/ц, θ = ${nf(+p.th, 2)}`); }
      if (k === "stop") { if (!run) { X.note("Шугам зогссон байна"); return; } if (run.n < 60) { X.note("Хэт цөөн хэсэг (< 60) — статистик найдваргүй, туршилтыг цуцлав; шугам дээрх хэсгүүд гарсны дараа шинэ туршилт эхлүүлж болно"); run = null; drawBoard(); } else { run.n = NRUN; X.note("Тэжээлийг зогсоов — шугам дээрх хэсгүүд гарсны дараа үр дүн гарна"); } }
      if (k === "clr") { if (run) { X.note("Эхлээд туршилтыг дуусга"); return; } RUNS = []; X.clearRows(); X.result(null); drawBoard(); chart(); binsShow(); }
    },
    tick(dt0) {
      const dt = Math.min(dt0, 0.05) * (quick() ? 4 : 1), v = vb();
      const moving = act.length > 0 || run;
      if (moving) { B1.move(v * dt); B2.move(v * dt); B3.move(v * dt); B4.move(v * dt); drum.rotation.x += dt * 2.0; ecs.rotation.y += dt * 30; }
      if (run && run.n < NRUN) { spawnAcc += dt * 9 * (+p.feed / 6); while (spawnAcc >= 1 && run.n < NRUN) { spawnAcc -= 1; if (spawn()) run.n++; else break; } }
      for (let s = 0; s < (quick() ? 2 : 1); s++) { const h = dt / (quick() ? 2 : 1); for (const it of act) if (it.st !== "gone") upd(it, h); }
      if (act.length) {
        let j = 0; for (const it of act) { if (it.st === "gone") { free[it.sh].push(it.idx); putI(IM[it.sh], it.idx, 0, -50, 0, 0, 0, 0, 0, 0); } else { act[j++] = it; putI(IM[it.sh], it.idx, it.x, it.y, it.z, it.rx, it.ry, it.sx, it.sy, it.sh === 1 ? it.sx : it.sz); } }
        act.length = j; IM.forEach((im) => (im.instanceMatrix.needsUpdate = true));
      }
      puffT = Math.max(0, puffT - dt0); puffM.opacity = puffT > 0 ? 0.5 * puffT / 0.25 : 0; puff.visible = puffT > 0;
      beamM.opacity = moving ? 0.45 + 0.15 * Math.sin((Tm += dt0) * 20) : 0.2;
      if (run) { run._t = (run._t || 0) + dt0; if (run._t > 0.5) { run._t = 0; drawBoard(); binsShow(); } if (run.n >= NRUN && !act.length) finishRun(); }
    },
    read() {
      const s = run ? stats(run) : RUNS.length ? RUNS[RUNS.length - 1].s : null, phi = clamp(0.08 * +p.feed / +p.v, 0, 1.2);
      return [["Төлөв", run ? `ажиллаж байна (${run.n}/${NRUN})` : "зогссон"], ["Туузны ачаалал φ", nf(phi * 100, 0), "%"], ["NIR гарц / цэвэр", s ? `${nf(s.rec[3], 1)} / ${nf(s.pur[3], 1)}` : "—", "%"], ["Fe гарц / цэвэр", s ? `${nf(s.rec[2], 1)} / ${nf(s.pur[2], 1)}` : "—", "%"],
        ["Al гарц / цэвэр", s ? `${nf(s.rec[4], 1)} / ${nf(s.pur[4], 1)}` : "—", "%"], ["Цаас/хальс гарц / цэвэр", s ? `${nf(s.rec[1], 1)} / ${nf(s.pur[1], 1)}` : "—", "%"], ["Булшлах үлдэгдэл", s ? nf(s.share[5], 1) : "—", "%"]];
    },
    busy: () => !!run || act.length > 0,
    snap: () => ({ runs: RUNS.map((q) => ({ th: q.th, v: q.v, u: q.u, B: q.B, feed: q.feed, tg: q.tg, R0: q.R0 })), nRun }),
    load(s) { if (!s) return; nRun = s.nRun || 0; RUNS = (s.runs || []).filter((q) => q.R0).map((q) => Object.assign({}, q, { s: stats(q.R0) })); binText(); binsShow(); drawBoard(); chart(); },
    dispose() { res.dispose(); },
  };
  return I;
};

/* ======================= plastic — хуванцар таних, мөхлөгжүүлэх, MFI ======================= */
W.plastic = (X) => {
  const p = X.p, res = Res(X);
  // Полимерийн номын сан: ρ — нягтын муж г/см³, NIR шингээлтийн зурвас [нм, эрчим, өргөн]
  const PO = {
    PET: { c: 1, n: "PET (полиэтилен терефталат)", rho: [1.33, 1.40], col: "#7dd3fc", nir: [[1130, 0.3, 35], [1415, 0.25, 40], [1660, 0.8, 25], [1720, 0.35, 30], [2130, 0.6, 35], [2250, 0.4, 40]] },
    HDPE: { c: 2, n: "HDPE (их нягттай полиэтилен)", rho: [0.941, 0.965], col: "#f8fafc", nir: [[1210, 0.45, 30], [1395, 0.3, 30], [1728, 0.85, 18], [1762, 0.75, 18], [2310, 1.0, 25], [2350, 0.9, 25]] },
    PVC: { c: 3, n: "PVC (поливинилхлорид)", rho: [1.30, 1.45], col: "#cbd5e1", nir: [[1190, 0.35, 35], [1416, 0.3, 40], [1716, 0.7, 30], [1764, 0.4, 30], [2270, 0.6, 40], [2350, 0.55, 40]] },
    LDPE: { c: 4, n: "LDPE (бага нягттай полиэтилен)", rho: [0.910, 0.925], col: "#e0f2fe", nir: [[1212, 0.4, 30], [1395, 0.35, 30], [1695, 0.35, 20], [1728, 0.75, 20], [1762, 0.6, 20], [2310, 1.0, 28], [2350, 0.75, 28]] },
    PP: { c: 5, n: "PP (полипропилен)", rho: [0.895, 0.910], col: "#fde68a", nir: [[1195, 0.5, 30], [1395, 0.5, 30], [1700, 0.9, 22], [1728, 0.55, 20], [2310, 0.9, 30], [2350, 0.6, 30]] },
    PS: { c: 6, n: "PS (полистирол)", rho: [1.04, 1.06], col: "#fecaca", nir: [[1145, 0.5, 25], [1680, 0.9, 22], [2170, 0.6, 30], [2330, 0.4, 35]] },
    PC: { c: 7, n: "PC (поликарбонат, «бусад»)", rho: [1.19, 1.21], col: "#bfdbfe", nir: [[1130, 0.3, 30], [1670, 0.75, 25], [2140, 0.6, 35], [2280, 0.45, 35], [2330, 0.4, 35]] },
  };
  const SAMP = {
    s1: { n: "1 — ундааны сав", po: "PET", rho: 1.375, col: "#7dd3fc" }, s2: { n: "2 — сүүний сав", po: "HDPE", rho: 0.955, col: "#f8fafc" }, s3: { n: "3 — хоолойн хэсэг", po: "PVC", rho: 1.40, col: "#9ca3af" },
    s4: { n: "4 — гялгар уут", po: "LDPE", rho: 0.918, col: "#e0f2fe" }, s5: { n: "5 — тагтай хүнсний сав", po: "PP", rho: 0.904, col: "#fde68a" }, s6: { n: "6 — нэг удаагийн аяга", po: "PS", rho: 1.05, col: "#fecaca" },
    s7: { n: "7 — 19 л усны сав", po: "PC", rho: 1.20, col: "#93c5fd" },
    u1: { n: "А — саарал сав (үл мэдэгдэх)", po: "PP", rho: 1.045, col: "#a8a29e", talc: 1 }, u2: { n: "Б — хар сав (үл мэдэгдэх)", po: "HDPE", rho: 0.958, col: "#18181b", black: 1 }, u3: { n: "В — тунгалаг хайрцаг (үл мэдэгдэх)", po: "PVC", rho: 1.37, col: "#e2e8f0" },
  };
  const LIQ = [[0.912, "Этанол–ус ≈51 %", "#fef9c3"], [0.935, "Этанол–ус ≈40 %", "#fef08a"], [1.00, "Ус", "#bfdbfe"], [1.10, "NaCl ≈14 %", "#c7d2fe"], [1.30, "CaCl₂ ≈31 %", "#bbf7d0"]];
  // Дахин боловсруулах полимер: T — MFI-ийн температур, mfr0 г/10 мин (2.16 кг), k — давталт бүрийн MFR-ийн харьцангуй өөрчлөлт (тогтворжуулагчгүй / тай)
  const PR = {
    pp: { n: "rPP", T: 230, mfr0: 12, k: 0.22, ks: 0.07, s0: 33, e0: 400, a: 0.012, as: 0.005, b: 0.33, bs: 0.12, rm: 0.739 },
    hdpe: { n: "rHDPE", T: 190, mfr0: 0.35, k: -0.07, ks: -0.02, s0: 26, e0: 800, a: 0.008, as: 0.003, b: 0.12, bs: 0.05, rm: 0.763 },
    ldpe: { n: "rLDPE", T: 190, mfr0: 1.0, k: -0.08, ks: -0.025, s0: 11, e0: 450, a: 0.010, as: 0.004, b: 0.15, bs: 0.06, rm: 0.763 },
  };
  const smp = () => SAMP[p.smp] || SAMP.s1, pr = () => PR[p.poly] || PR.pp;
  const WL = []; for (let w = 1100; w <= 2500; w += 10) WL.push(w);
  function spec(po, o = {}, r) {
    const out = WL.map((w) => { let a = 0.06 + 0.00004 * (w - 1100); for (const [c, h, s] of PO[po].nir) a += h * Math.exp(-0.5 * ((w - c) / s) ** 2); return a; });
    if (o.talc) WL.forEach((w, i) => { out[i] = out[i] * 0.8 + 0.12 * Math.exp(-0.5 * ((w - 1392) / 10) ** 2) + 0.1; });
    if (o.black) WL.forEach((w, i) => { out[i] = 1.6 + 0.02 * out[i] + 0.00002 * (w - 1100); });
    if (r) for (let i = 0; i < out.length; i++) out[i] += 0.008 * gss(r);
    return out;
  }
  const LIB = Object.fromEntries(Object.keys(PO).map((k) => [k, spec(k)]));
  function corr(a, b) { const da = a.slice(1).map((v, i) => v - a[i]), db = b.slice(1).map((v, i) => v - b[i]), n = da.length, ma = sum(da) / n, mb = sum(db) / n; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const x = da[i] - ma, y = db[i] - mb; sab += x * y; saa += x * x; sbb += y * y; } return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0; }

  /* ---- 3D: таних хэсэг ---- */
  const BXs = LIQ.map((_, i) => -7.3 + i * 0.85), BZ = 1.9;
  const beak = LIQ.map(([rho, nm, c], i) => { const V = X.vessel("beaker", { r: 0.36, h: 1.0, color: c, level: 0.82, op: 0.4 }); X.add(V.g, BXs[i], 0, BZ); X.tag(V.glass, `Шингэн ρ = ${rho.toFixed(3)} г/см³ (${nm}, 20 °C) + норгогч дусал`);
    const t = X.text(rho.toFixed(3), { w: 0.62, size: 48, bg: "#ffffff", color: "#0f172a" }); X.add(t, BXs[i], 0.08, BZ + 0.56); t.rotation.x = -1.1; return V; });
  const strM = res.mat("#fde68a", { r: 0.3 }), heapM = res.mat("#fde68a", { r: 0.6 }), flM = res.mat("#ffffff", { r: 0.5 }), flG = res.geo(new T.BoxGeometry(0.15, 0.025, 0.1));
  const flakes = []; beak.forEach((V, i) => { for (let j = 0; j < 3; j++) { const m = new T.Mesh(flG, flM); X.add(m, BXs[i] + (j - 1) * 0.16, 0.5, BZ + (j % 2 ? 0.1 : -0.08)); m.rotation.y = j * 1.1; m.visible = false; flakes.push({ m, i, y: 0.5, tg: 0.5, v: 0 }); } });
  const ySurf = beak[0].prof.y0 + 0.82 * (beak[0].prof.y1 - beak[0].prof.y0), yBot = 0.07;
  // дээжийн таваг + NIR сканнер
  const dish = X.add(X.cyl(0.55, 0.55, 0.08, X.glass(), { seg: 32 }), -2.7, 0, 2.3); dish.renderOrder = 2; X.tag(dish, "Хэлтэрхийн дээж (5–10 мм)");
  const dFl = []; for (let j = 0; j < 7; j++) { const m = new T.Mesh(flG, flM); X.add(m, -2.7 + Math.cos(j * 0.9) * 0.3 * (j % 2 ? 1 : 0.5), 0.095, 2.3 + Math.sin(j * 0.9) * 0.3 * (j % 2 ? 1 : 0.5)); m.rotation.y = j; dFl.push(m); }
  X.add(X.box(0.12, 1.4, 0.12, "#475569", { m: 0.5 }), -2.7, 0, 1.55); X.add(X.box(0.12, 0.12, 0.7, "#475569", { m: 0.5 }), -2.7, 1.3, 1.9);
  const scn = X.add(X.rbox(0.5, 0.45, 0.6, 0.08, "#1e293b", { r: 0.4 }), -2.7, 0.9, 2.3); X.tag(scn, "Гар NIR спектрометр (1100–2500 нм), номын сантай харьцуулна");
  const spotM = res.basic("#f43f5e", { op: 0, add: true }), spot = X.add(new T.Mesh(res.geo(new T.ConeGeometry(0.3, 0.8, 20, 1, true)), spotM), -2.7, 0.5, 2.3); spot.visible = false;
  const mon = X.monitor({ w: 4.2, h: 2.5 }); X.add(mon.g, -5.3, 0, -1.3); X.tag(mon.g, "NIR спектр ба таних дүгнэлт");
  /* ---- 3D: боловсруулах шугам (z = −1.9) ---- */
  const LZ = -1.9;
  X.tag(X.add(X.box(1.5, 1.3, 1.3, "#0f766e", { m: 0.3, r: 0.5 }), -1.3, 0, LZ), "Хоёр голт бутлуур (хайчлах ир) — 10 мм-ийн хэлтэрхий");
  const hopS = X.add(new T.Mesh(res.geo(new T.CylinderGeometry(0.95, 0.62, 0.8, 4, 1, true)), X.mat("#14b8a6", { m: 0.3, side: 2 })), -1.3, 1.7, LZ); hopS.rotation.y = Math.PI / 4;
  const knives = [-0.22, 0.22].map((dz) => { const g = new T.Group(); X.add(g, -1.3, 1.3, LZ + dz); for (let i = 0; i < 5; i++) { const k = X.cyl(0.16, 0.16, 0.06, "#cbd5e1", { m: 0.85, r: 0.3, seg: 6 }); k.rotation.x = Math.PI / 2; k.position.set(-0.4 + i * 0.2, 0, 0); g.add(k); } return g; });
  X.add(X.tube([[-0.6, 1.0, LZ], [-0.2, 1.2, LZ], [0.2, 1.3, LZ]], 0.09, "#64748b"), 0, 0, 0);
  const tankM = res.mat("#e0f2fe", { op: 0.25, r: 0.1 }), watM = res.mat("#38bdf8", { op: 0.35, r: 0.1 });
  [[2.0, 0.05, 1.1, 0, 0, 0], [2.0, 1.2, 0.04, 0, 0, 0.53], [2.0, 1.2, 0.04, 0, 0, -0.53], [0.04, 1.2, 1.1, 0.98, 0, 0], [0.04, 1.2, 1.1, -0.98, 0, 0]].forEach(([a, b, d, x, y, z]) => { const m = X.add(X.box(a, b, d, tankM), 1.2 + x, y, LZ + z); m.renderOrder = 2; });
  const wat = X.add(X.box(1.9, 0.95, 1.0, watM), 1.2, 0.05, LZ); wat.renderOrder = 1; X.tag(wat, "Угаах, хөвүүлэн ялгах сав (ус ρ = 1.00): полиолефин хөвж, PET/PVC/шороо живнэ");
  const tankF = []; for (let j = 0; j < 12; j++) { const m = new T.Mesh(flG, j < 8 ? heapM : X.mat("#78716c")); X.add(m, 0.5 + (j % 8) * 0.19, j < 8 ? 1.01 : 0.08, LZ + ((j * 37) % 9 - 4) * 0.09); m.rotation.y = j; tankF.push(m); }
  const pad = X.add(X.cyl(0.25, 0.25, 1.0, "#64748b", { m: 0.5, seg: 12 }), 1.7, 1.05, LZ - 0.5); pad.rotation.x = Math.PI / 2; X.tag(pad, "Сэлүүрт булш — хөвсөн хэлтэрхийг дараагийн шат руу түлхэнэ");
  // экструдер
  X.add(X.box(3.9, 0.55, 0.9, "#334155", { m: 0.4 }), 4.45, 0, LZ);
  X.tag(X.add(X.box(0.8, 1.0, 0.9, "#1d4ed8", { m: 0.4, r: 0.4 }), 2.95, 0.55, LZ), "Хөдөлгүүр, араа (шнек 60–120 эрг/мин)");
  const barrel = X.add(X.cyl(0.18, 0.18, 2.6, "#9ca3af", { m: 0.8, r: 0.3 }), 3.35, 1.05, LZ); barrel.rotation.z = -Math.PI / 2; X.tag(barrel, "Нэг шнектэй экструдер: хайлуулах, хийг соруулах, шүүх (L/D ≈ 30)");
  const hM = res.mat("#7c2d12", { e: "#ff5a1f", ei: 0, m: 0.4 }); const heat = [3.7, 4.2, 4.7, 5.2, 5.6].map((x) => { const h = X.add(X.cyl(0.26, 0.26, 0.3, hM, { seg: 20 }), x - 0.15, 1.05, LZ); h.rotation.z = -Math.PI / 2; h.position.x = x - 0.15; return h; });
  const hopE = X.add(new T.Mesh(res.geo(new T.CylinderGeometry(0.4, 0.12, 0.6, 16, 1, true)), X.mat("#94a3b8", { m: 0.5, side: 2 })), 3.55, 1.55, LZ);
  X.add(X.cyl(0.24, 0.2, 0.22, "#6b7280", { m: 0.7 }), 5.95, 1.05, LZ).rotation.z = -Math.PI / 2;
  const strand = X.add(X.tube([[6.17, 1.05, LZ], [6.35, 0.75, LZ], [6.5, 0.42, LZ], [7.0, 0.42, LZ], [7.3, 0.6, LZ]], 0.03, strM, { seg: 30 }), 0, 0, 0); strand.visible = false;
  const bath = X.add(X.box(1.0, 0.5, 0.6, res.mat("#38bdf8", { op: 0.4 })), 6.8, 0, LZ); bath.renderOrder = 1; X.tag(bath, "Хөргөх усан ванн");
  X.add(X.tube([[7.6, 0.55, LZ + 0.4], [7.55, 0.45, -1.2], [7.5, 0.3, -0.85]], 0.07, "#94a3b8"), 0, 0, 0);
  X.tag(X.add(X.box(0.55, 0.9, 0.7, "#ea580c", { m: 0.3 }), 7.6, 0, LZ), "Мөхлөгжүүлэгч (strand pelletizer) — 3–4 мм мөхлөг");
  X.add(X.box(0.9, 0.08, 0.9, "#cbd5e1"), 7.5, 0, -0.7);
  const heap = X.add(new T.Mesh(res.geo(new T.ConeGeometry(0.38, 0.35, 24).translate(0, 0.175, 0)), heapM), 7.5, 0.08, -0.7); heap.scale.setScalar(0.01); X.tag(heap, "Дахин боловсруулсан мөхлөг");
  const pell = []; for (let i = 0; i < 6; i++) { const m = X.add(X.sphere(0.03, heapM, { seg: 8 }), 7.5, -5, -0.7); pell.push(m); }
  // MFI төхөөрөмж
  const MX = 4.4, MZ = 1.7;
  X.add(X.box(1.5, 0.25, 1.1, "#e2e8f0", { r: 0.5 }), MX, 0, MZ); X.add(X.box(0.15, 3.2, 0.15, "#94a3b8", { m: 0.7 }), MX, 0.25, MZ - 0.45);
  X.tag(X.add(X.cyl(0.32, 0.32, 1.2, "#475569", { m: 0.5, r: 0.4 }), MX, 1.15, MZ), "MFI цилиндр Ø9.55 мм, 190/230 °C (ISO 1133 / ASTM D1238)");
  X.add(X.cyl(0.1, 0.1, 0.22, "#d1d5db", { m: 0.8 }), MX, 0.93, MZ);
  const rod = X.add(X.cyl(0.045, 0.045, 1.0, "#e5e7eb", { m: 0.85, r: 0.25 }), MX, 2.2, MZ), wt = X.add(X.cyl(0.28, 0.28, 0.42, "#b45309", { m: 0.6 }), MX, 3.2, MZ); X.tag(wt, "Ачаа: поршень + жин = 2.160 кг");
  const ext = X.add(X.cyl(0.03, 0.03, 1, strM, { seg: 8 }), MX, 0.93, MZ); ext.rotation.x = Math.PI; ext.scale.y = 0.001;
  const pan = X.add(X.cyl(0.3, 0.26, 0.06, "#cbd5e1", { m: 0.6 }), MX, 0.25, MZ + 0.15);
  const cuts = []; for (let i = 0; i < 4; i++) { const c = X.add(X.cyl(0.03, 0.03, 0.14, strM, { seg: 8 }), MX - 0.12 + i * 0.08, 0.34, MZ + 0.15); c.rotation.z = Math.PI / 2; c.visible = false; cuts.push(c); }
  const knife = X.add(X.box(0.4, 0.02, 0.06, "#e5e7eb", { m: 0.8 }), MX + 0.3, 0.86, MZ);
  const tScr = X.screen(0.9, 0.3, { px: 240, bg: "#06140d" }); X.add(tScr.mesh, MX, 1.6, MZ + 0.33);
  const bal = X.device({ w: 1.2, h: 0.45, d: 1.1, screen: { w: 0.9, h: 0.22, y: 0.3, px: 260 }, color: "#f1f5f9" }); X.add(bal.g, 6.25, 0, 1.9); X.tag(bal.g, "Аналитик жин 0.1 мг");
  X.add(X.cyl(0.35, 0.35, 0.03, "#cbd5e1", { m: 0.7 }), 6.25, 0.45, 1.85);
  const L = { liq: X.label("Хөвөх–живэх: 5 шингэн", [-5.6, 1.7, BZ]), nir: X.label("NIR", [-2.7, 1.75, 2.0]), sh: X.label("Бутлуур", [-1.3, 2.4, LZ]), tk: X.label("Угаах/хөвүүлэх", [1.2, 1.55, LZ]), ex: X.label("Экструдер → мөхлөг", [3.4, 2.1, LZ]), mfi: X.label("MFI", [MX, 3.85, MZ]) };

  /* ---- төлөв ---- */
  let st = "idle", Tm = 0, dur = 0, IDS = {}, hist = [], meas = [], mfiCur = null, nirCur = null;
  const quick = () => p.quick !== false;
  function setSample() { const s = smp(); flM.color.copy(X.col(s.col)); flakes.forEach((f) => (f.m.visible = false)); nirCur = IDS[p.smp]?.nir ? IDS[p.smp] : null; drawMon(); }
  function sinkTarget(rs, rl) { return rs < rl - 0.003 ? ySurf - 0.012 : rs > rl + 0.003 ? yBot : (ySurf + yBot) / 2; }
  function floatStart() { const s = smp(), r = rng(31 + Object.keys(SAMP).indexOf(p.smp));
    flakes.forEach((f) => { const rl = LIQ[f.i][0], rs = s.rho + 0.002 * gss(r); f.m.visible = true; f.y = ySurf - 0.15; f.tg = sinkTarget(rs, rl); f.v = clamp(Math.abs(rs - rl) * 6, 0.04, 1.6); f.m.position.y = f.y; });
    st = "float"; Tm = 0; dur = 6; }
  function floatDone() {
    const s = smp(), fl = LIQ.map(([rl]) => s.rho < rl); let lo = 0, hi = Infinity; LIQ.forEach(([rl], i) => { if (fl[i]) hi = Math.min(hi, rl); else lo = Math.max(lo, rl); });
    const cand = Object.keys(PO).filter((k) => PO[k].rho[1] > lo && PO[k].rho[0] < hi);
    const id = IDS[p.smp] = Object.assign(IDS[p.smp] || {}, { lo, hi, cand, pat: fl.map((b) => (b ? "хөв" : "жив")).join("·") });
    X.row(["Хөвөх–живэх", s.n.split(" (")[0], id.pat, `${lo ? lo.toFixed(3) : "<0.912"} < ρ < ${Number.isFinite(hi) ? hi.toFixed(3) : "—"}`, cand.length ? cand.join(" / ") : "тохирох полимер алга"]);
    X.step(0); conclude();
  }
  function nirDone() {
    const s = smp(), r = rng(57 + Object.keys(SAMP).indexOf(p.smp)), sp = spec(s.po, s, r), M = Object.keys(PO).map((k) => [k, corr(sp, LIB[k])]).sort((a, b) => b[1] - a[1]);
    const id = IDS[p.smp] = Object.assign(IDS[p.smp] || {}, { nir: 1, sp, M, ok: M[0][1] > 0.9 });
    nirCur = id; X.row(["NIR спектр", s.n.split(" (")[0], `${M[0][0]} ${nf(M[0][1] * 100, 1)} %`, `${M[1][0]} ${nf(M[1][1] * 100, 1)} %`, id.ok ? `код ${PO[M[0][0]].c}` : "танигдсангүй"]);
    X.step(1); conclude(); drawMon();
  }
  function conclude() {
    const id = IDS[p.smp], s = smp(); if (!id) return;
    let msg = "";
    if (id.cand && id.nir) {
      const top = id.M[0][0];
      if (!id.ok) msg = `NIR спектр онцлог зурвасгүй (хар пигмент — хөө тоос NIR-ийг бүрэн шингээдэг) → зөвхөн нягтаар: <b>${id.cand.join(" / ")}</b>. Хар хуванцрыг MIR/Раман эсвэл нягтаар ангилна.`;
      else if (id.cand.includes(top)) msg = `Нягт (${id.lo ? id.lo.toFixed(3) : "<0.912"}–${Number.isFinite(id.hi) ? id.hi.toFixed(3) : "…"}) ба NIR (${nf(id.M[0][1] * 100, 1)} %) хоёулаа <b>${PO[top].n}</b>, давирхайн код <b>${PO[top].c}</b>.` + (id.cand.length > 1 ? ` Зөвхөн нягтаар ${id.cand.join(" ба ")}-ийг ялгах боломжгүй байсан — NIR шийдвэрлэв.` : "");
      else msg = `NIR → <b>${PO[top].n}</b>, гэвч нягт (${id.lo.toFixed(3)}–${Number.isFinite(id.hi) ? id.hi.toFixed(3) : "…"}) энэ полимерийнхээс их → <b>дүүргэгчтэй ${top}</b> (тальк/шохой 20–40 %; 1392 нм-ийн хурц OH зурвас — тальк). Нягтаар ангилбал ${id.cand.join("/")} гэж андуурна.`;
      if (Object.keys(IDS).some((q) => q[0] === "u" && IDS[q].cand && IDS[q].nir)) X.step(2);
    } else if (id.cand) msg = `Нягтын муж ${id.lo ? id.lo.toFixed(3) : "<0.912"}–${Number.isFinite(id.hi) ? id.hi.toFixed(3) : "…"} г/см³ → боломжит: <b>${id.cand.join(" / ")}</b>. Нэгийг сонгохын тулд NIR спектр хэмж.`;
    else msg = `NIR: ${PO[id.M[0][0]].n} (${nf(id.M[0][1] * 100, 1)} %). Нягтын сорилоор баталгаажуул.`;
    X.result(`<b>${s.n}</b>: ` + msg);
  }
  // MFI ба давталт
  function model() { const P = pr(); let mfr = P.mfr0, sg = P.s0, eb = P.e0; for (const st0 of hist) { mfr *= 1 + (st0 ? P.ks : P.k); sg *= 1 - (st0 ? P.as : P.a); eb *= Math.exp(-(st0 ? P.bs : P.b)); } return { mfr, sg, eb }; }
  const TT = [5, 10, 15, 20, 30, 60, 120, 240];
  function mfiStart() { const P = pr(), M = model(), r = rng(101 + hist.length * 13 + Object.keys(PR).indexOf(p.poly) * 7 + (p.stab ? 3 : 0)); const t = TT.reduce((b, v) => Math.abs(Math.log(v / (0.12 * 600 / M.mfr))) < Math.abs(Math.log(b / (0.12 * 600 / M.mfr))) ? v : b, 30);
    const m = [0, 1, 2, 3].map((i) => M.mfr * t / 600 * (1 + 0.015 * gss(r)) * (i === 0 ? 0.92 : 1));
    mfiCur = { t, m, k: 0, M, sg: M.sg * (1 + 0.025 * gss(r)), eb: M.eb * (1 + 0.06 * gss(r)), T: P.T }; cuts.forEach((c) => (c.visible = false)); st = "mfi"; Tm = 0; dur = (quick() ? 1.2 : 3) * 4 + 0.6; scrSet(tScr, [P.T + " °C"]); }
  function mfiDone() {
    const c = mfiCur, P = pr(), mm = c.m.slice(1), avg = sum(mm) / mm.length, mfr = 600 * avg / c.t, n = hist.length, ao = n > 0 && hist.every(Boolean);
    meas = meas.filter((q) => !(q.n === n && q.po === p.poly && !!q.ao === ao)); meas.push({ po: p.poly, n, mfr, sg: c.sg, eb: c.eb, ao });
    X.row(["MFI + ISO 527", `${P.n} n=${n}${ao ? " +AO" : n && hist.some(Boolean) ? " (холимог)" : ""}`, `${P.T} °C/2.16 кг · t=${c.t} с`, `MFR ${nf(mfr, mfr < 1 ? 3 : 2)} г/10 мин`, `σ ${nf(c.sg, 1)} МПа · ε ${nf(c.eb, 0)} %`]);
    X.step(4); if (meas.filter((q) => q.po === p.poly).length >= 3) X.step(5); if (meas.some((q) => q.ao) && meas.some((q) => !q.ao && q.n > 0)) X.step(6);
    const ch = (mfr / P.mfr0 - 1) * 100;
    X.result(`${P.n}, ${n} давталт${ao ? " (антиоксидант нэмсэн)" : ""}: огтлол ${c.m.slice(1).map((v) => nf(v, 4)).join(", ")} г (эхнийхийг хаясан), t = ${c.t} с → <b>MFR = 600·m̄/t = ${nf(mfr, mfr < 1 ? 3 : 2)} г/10 мин</b> (MVR ≈ ${nf(mfr / P.rm, 2)} см³/10 мин), анхныхаас ${ch >= 0 ? "+" : ""}${nf(ch, 0)} %. ` +
      (P.k > 0 ? "PP-д гинжин молекул тасарч (β-задрал) молекул масс буурдаг тул MFR <b>өснө</b>, суналт огцом буурна." : "PE-д чөлөөт радикалын холбоо (салаалалт, хөндлөн холбоо) давамгайлж MFR <b>буурна</b>.") + ` σ = ${nf(c.sg, 1)} МПа, ε<sub>b</sub> = ${nf(c.eb, 0)} %.`);
    chart(); drawMon();
  }
  function chart() {
    const P = pr(), L0 = meas.filter((q) => q.po === p.poly).sort((a, b) => a.n - b.n), A = L0.filter((q) => !q.ao), B = L0.filter((q) => q.ao || q.n === 0);
    X.chartCfg({ x: "Давтан боловсруулалтын тоо n", y: "Анхны утгаас, %", type: "both", series: [{ n: "MFR", c: "#dc2626" }, { n: "σ (суналтын бат бэх)", c: "#2563eb" }, { n: "ε_b (тасрах суналт)", c: "#16a34a" }, { n: "MFR +AO", c: "#f59e0b" }, { n: "ε_b +AO", c: "#0d9488" }], lines: [{ y: 100, c: "#94a3b8" }] });
    X.plotSet(0, A.map((q) => [q.n, +(q.mfr / P.mfr0 * 100).toFixed(1)])); X.plotSet(1, A.map((q) => [q.n, +(q.sg / P.s0 * 100).toFixed(1)])); X.plotSet(2, A.map((q) => [q.n, +(q.eb / P.e0 * 100).toFixed(1)]));
    X.plotSet(3, B.length > 1 ? B.map((q) => [q.n, +(q.mfr / P.mfr0 * 100).toFixed(1)]) : []); X.plotSet(4, B.length > 1 ? B.map((q) => [q.n, +(q.eb / P.e0 * 100).toFixed(1)]) : []);
  }
  function drawMon() {
    const c = mon.ctx, Wd = mon.W, Hd = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wd, Hd);
    const s = smp(), id = IDS[p.smp];
    txt(c, "NIR спектр — " + s.n, 24, 34, { f: F(30, 800), c: "#e2e8f0" });
    const S0 = [];
    if (nirCur && nirCur.sp && id === nirCur) { S0.push({ pts: WL.map((w, i) => [w, nirCur.sp[i]]), c: "#f8fafc", w: 3 }); const top = nirCur.M[0][0]; S0.push({ pts: WL.map((w, i) => [w, LIB[top][i]]), c: "#38bdf8", w: 2, dash: [10, 6] }); }
    gplot(c, 10, 60, 640, Hd - 70, S0, { xr: [1100, 2500], yr: [0, 2], xl: "Долгионы урт, нм", yl: "Шингээлт", fs: 20, bg: "#111827" });
    if (!S0.length) txt(c, "«NIR скан» дар", 360, Hd / 2, { f: F(26, 700), c: "#64748b", a: "center" });
    let y = 92; const lx = 680;
    txt(c, "Хөвөх–живэх:", lx, y, { f: F(24, 800), c: "#fde68a" }); y += 34;
    txt(c, id?.pat ? id.pat : "—", lx, y, { f: F(22, 700), c: "#e2e8f0" }); y += 32;
    if (id?.cand) { txt(c, `ρ: ${id.lo ? id.lo.toFixed(3) : "<0.912"} … ${Number.isFinite(id.hi) ? id.hi.toFixed(3) : ">1.30"}`, lx, y, { f: F(22, 700), c: "#e2e8f0" }); y += 32; }
    y += 10; txt(c, "NIR таарц:", lx, y, { f: F(24, 800), c: "#38bdf8" }); y += 34;
    if (id?.M) id.M.slice(0, 3).forEach(([k, v]) => { txt(c, `${k}  ${nf(v * 100, 1)} %`, lx, y, { f: F(22, 700), c: v > 0.9 ? "#86efac" : "#e2e8f0" }); y += 30; });
    else { txt(c, "—", lx, y, { f: F(22, 700), c: "#e2e8f0" }); y += 30; }
    const M = model(); y = Hd - 92; txt(c, `${pr().n}: давталт n = ${hist.length}`, lx, y, { f: F(22, 800), c: "#fca5a5" }); txt(c, `MFR (загвар) ≈ ${nf(M.mfr, M.mfr < 1 ? 3 : 2)}`, lx, y + 30, { f: F(20, 700), c: "#e2e8f0" }); txt(c, "г/10 мин", lx, y + 56, { f: F(18, 600), c: "#94a3b8" });
    mon.refresh();
  }
  const ready = () => { if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү"); return false; } return true; };
  let Q = []; // дараалалд орсон үйлдлүүд
  const I = {
    title: "Хуванцрыг таних, мөхлөгжүүлэх, хайлалтын урсалтын индекс",
    goal: "Хуванцар хог хаягдлыг <b>нягт (хөвөх–живэх)</b> ба <b>NIR спектрээр</b> таньж давирхайн кодыг (1–7) тогтоох; хэлтэрхийг бутлах → угааж хөвүүлэн ялгах → экструдлэж мөхлөгжүүлэх; мөхлөгийн <b>хайлалтын урсалтын индексийг (MFI)</b> хэмжиж, давтан боловсруулахад шинж чанар хэрхэн муудахыг тогтоох.",
    kit: ["Нягт мэдэгдэх 5 шингэн (этанол–ус, ус, NaCl, CaCl₂), норгогч", "Гар NIR спектрометр, номын сан", "Хоёр голт бутлуур, угаах–хөвүүлэх сав", "Нэг шнектэй экструдер, ванн, мөхлөгжүүлэгч", "MFI төхөөрөмж (2.16 кг), аналитик жин", "Суналтын машин (ISO 527)"],
    theory: "<b>Хөвөх–живэх</b>: ρ<sub>хуванцар</sub> &lt; ρ<sub>шингэн</sub> бол хөвнө; хэд хэдэн шингэнээр нягтын мужийг тогтооно (PP 0.90, LDPE 0.92, HDPE 0.95, PS 1.05, PC 1.20, PET ≈ PVC 1.38 г/см³). PET ба PVC-ийн нягт давхцдаг тул нэмэлт арга хэрэгтэй.<br>" +
      "<b>NIR</b>: C–H, O–H холбоосын обертон ба хослолын зурвас (1700–1760, 2300–2350 нм — CH₂; 1660–1680 нм — ароматик C–H); спектрийн 1-р уламжлалыг номын сантай корреляц (r &gt; 0.90).<br>" +
      "<b>MFI</b> (ISO 1133-1, арга А): MFR = 600·m̄/t, г/10 мин (m̄ — t секундын огтлолын дундаж масс); MVR = MFR/ρ<sub>хайлмал</sub>. PE — 190 °C, PP — 230 °C, ачаа 2.16 кг.<br>" +
      "<b>Задрал</b>: PP-д гинж тасарч MFR ↑ (≈ +20 %/давталт тогтворжуулагчгүй), PE-д салаалалт/хөндлөн холбоо MFR ↓; тасрах суналт ε<sub>b</sub> экспоненциалаар буурна. Антиоксидант (фенол + фосфит) задралыг 2–3 дахин удаашруулна.",
    safety: "Этанол шатамхай — ил гал хориглоно. CaCl₂ уусмал арьс цочрооно — бээлий, нүдний шил. Экструдер, MFI цилиндр 190–260 °C: халуунд тэсвэртэй бээлий. PVC-г бүү хайлуул (HCl ялгарна). Бутлуурын ир — LOTO.",
    steps: ["Дээжийг сонгож хөвөх–живэх сорил хий (5 шингэн)", "NIR спектрийг хэмжиж номын сантай харьцуул, давирхайн кодыг тогтоо", "Үл мэдэгдэх А, Б, В дээжийг хоёр аргаар таньж аргын хязгаарлалтыг тайлбарла", "Полимерийг бутлах → угааж хөвүүлэх → экструдлэж мөхлөгжүүл", "MFI хэмж (ISO 1133): эхний огтлолыг хаяж 3 огтлолын дунджаар MFR", "3+ давталтад MFR, σ, ε_b-ийн өөрчлөлтийг графикт гарга", "Антиоксидантын нөлөөг харьцуулж дүгнэ"],
    params: [
      { k: "smp", n: "Таних дээж", opts: Object.keys(SAMP).map((k) => [k, SAMP[k].n]), v: "s2" },
      { k: "poly", n: "Дахин боловсруулах полимер", opts: [["pp", "rPP (230 °C)"], ["hdpe", "rHDPE (190 °C)"], ["ldpe", "rLDPE (190 °C)"]], v: "pp" },
      { k: "stab", n: "Антиоксидант нэмэх (0.2 %)", bool: true, v: false },
      { k: "quick", n: "Хурдан хөдөлгөөнт дүрс", bool: true, v: true },
    ],
    actions: [{ k: "float", n: "Хөвөх–живэх сорил", pri: true }, { k: "nir", n: "NIR скан", pri: true }, { k: "line", n: "Бутлах → мөхлөгжүүлэх (+1 давталт)" }, { k: "mfi", n: "MFI хэмжих", pri: true }, { k: "fresh", n: "Шинэ түүхий эд (n = 0)" }],
    chart: { x: "Давтан боловсруулалтын тоо n", y: "Анхны утгаас, %", type: "both", series: [{ n: "MFR", c: "#dc2626" }, { n: "σ (суналтын бат бэх)", c: "#2563eb" }, { n: "ε_b (тасрах суналт)", c: "#16a34a" }] },
    cols: ["Сорил", "Дээж", "Хэмжилт", "Утга", "Дүгнэлт"],
    view: { pos: [0.2, 8.6, 16.6], target: [0.1, 1.3, -0.2] },
    reset() { Q = []; st = "idle"; IDS = {}; hist = []; meas = []; mfiCur = nirCur = null; heap.scale.setScalar(0.01); strand.visible = false; ext.scale.y = 0.001; cuts.forEach((c) => (c.visible = false)); hM.emissiveIntensity = 0; spot.visible = false; scrSet(tScr, [pr().T + " °C"]); scrSet(bal.scr, ["0.0000 г"]); setSample(); chart(); X.result(null); },
    onParam(k) {
      if (k === "smp") { if (st === "float" || st === "nir") { st = "idle"; spot.visible = false; } setSample(); const id = IDS[p.smp]; if (id) conclude(); else X.result(null); }
      if (k === "poly") { if (st === "line" || st === "mfi") { st = "idle"; hM.emissiveIntensity = 0; strand.visible = false; } hist = []; heap.scale.setScalar(0.01); scrSet(tScr, [pr().T + " °C"]); X.note(`${pr().n}: шинэ түүхий эд (n = 0), MFI ${pr().T} °C / 2.16 кг`); chart(); drawMon(); }
      if (k === "stab") X.note(p.stab ? "Дараагийн давталтуудад 0.2 % антиоксидант (Irganox 1010 + Irgafos 168 төрлийн) нэмнэ" : "Антиоксидантгүй");
    },
    onAction(k) {
      if (st !== "idle") { queue(X, Q, k); return; }
      if (k === "float") { if (!ready()) return; floatStart(); X.note("Хэлтэрхийг 5 шингэнд хийж, бөмбөлгийг арилгахаар хутгав"); }
      if (k === "nir") { if (!ready()) return; st = "nir"; Tm = 0; dur = quick() ? 1.5 : 3.5; }
      if (k === "line") { if (!ready()) return; if (hist.length >= 8) { X.note("8 давталтаас илүү — материал ашиглах боломжгүй болсон", true); return; } st = "line"; Tm = 0; dur = quick() ? 4 : 10; strand.visible = true; X.step(3); }
      if (k === "mfi") { if (!ready()) return; mfiStart(); X.note(`${pr().T} °C-д 5 мин урьдчилан халааж, ${mfiCur.t} с тутам огтолно`); }
      if (k === "fresh") { if (!ready()) return; hist = []; heap.scale.setScalar(0.01); X.note("Шинэ түүхий эд: n = 0"); drawMon(); }
    },
    tick(dt) {
      if (st === "idle") { if (Q.length) { const k = Q.shift(); I.onAction(k); } return; }
      Tm += dt; const q = quick() ? 4 : 1;
      if (st === "float") { let moving = false; for (const f of flakes) { const d = f.tg - f.y; if (Math.abs(d) > 0.002) { moving = true; f.y += Math.sign(d) * Math.min(Math.abs(d), f.v * dt * q); f.m.position.y = f.y; f.m.rotation.y += dt * 0.6; } } if ((!moving && Tm > 0.6) || Tm > dur) { st = "idle"; floatDone(); } }
      else if (st === "nir") { spot.visible = true; spotM.opacity = 0.35 + 0.15 * Math.sin(Tm * 30); if (Tm >= dur) { st = "idle"; spot.visible = false; nirDone(); } }
      else if (st === "line") { const k = Tm / dur; knives.forEach((g, i) => (g.rotation.z += dt * (i ? -8 : 8))); pad.rotation.y += dt * 2; hM.emissiveIntensity = 0.6 + 0.3 * Math.sin(Tm * 4);
        tankF.forEach((m, j) => { if (j < 8) { m.position.x = 0.4 + ((j * 0.19 + Tm * 0.25) % 1.6); } });
        pell.forEach((m, i) => { const ph = (Tm * 2 + i / pell.length) % 1; m.position.set(7.5 + (i % 3 - 1) * 0.08, 0.8 - ph * 0.6, -0.7 - 0.05 * (i % 2)); });
        heap.scale.setScalar(Math.min(1.6, 0.4 + 0.18 * (hist.length + k)));
        if (Tm >= dur) { st = "idle"; hist.push(!!p.stab); hM.emissiveIntensity = 0.15; strand.visible = false; pell.forEach((m) => (m.position.y = -5)); X.note(`${pr().n}: ${hist.length}-р давталтын мөхлөг бэлэн — MFI хэмжинэ үү`); drawMon(); X.sync(); } }
      else if (st === "mfi") { const per = quick() ? 1.2 : 3, i = Math.floor(Tm / per), ph = (Tm % per) / per, c = mfiCur;
        rod.position.y = 2.2 - 0.25 * Tm / dur; wt.position.y = rod.position.y + 1.0;
        if (i < 4) { ext.scale.y = Math.max(0.001, 0.14 * ph); knife.position.x = MX + 0.3 - (ph > 0.92 ? 0.3 : 0); if (ph > 0.95 && !cuts[i].visible) { cuts[i].visible = true; if (i > 0) scrSet(bal.scr, [nf(c.m[i], 4) + " г"]); } }
        if (Tm >= dur) { st = "idle"; ext.scale.y = 0.001; knife.position.x = MX + 0.3; rod.position.y = 2.2; wt.position.y = 3.2; mfiDone(); } }
    },
    read() {
      const s = smp(), id = IDS[p.smp], P = pr(), M = model(), last = meas.filter((q) => q.po === p.poly).sort((a, b) => b.n - a.n)[0];
      return [["Дээж", s.n], ["Нягтын муж", id?.cand ? `${id.lo ? id.lo.toFixed(3) : "<0.912"} – ${Number.isFinite(id.hi) ? id.hi.toFixed(3) : ">1.30"}` : "—", "г/см³"], ["NIR хамгийн сайн таарц", id?.M ? `${id.M[0][0]} (${nf(id.M[0][1] * 100, 1)} %)` : "—"],
        ["Полимер / давталт n", `${P.n} / ${hist.length}`], ["MFI нөхцөл", `${P.T} °C / 2.16 кг`], ["Сүүлийн MFR", last ? nf(last.mfr, last.mfr < 1 ? 3 : 2) + ` (n=${last.n})` : "—", "г/10 мин"], ["Тасрах суналт ε_b (загвар)", nf(M.eb, 0), "%"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ IDS: Object.fromEntries(Object.entries(IDS).map(([k, v]) => [k, { lo: v.lo, hi: v.hi, cand: v.cand, pat: v.pat, nir: v.nir }])), hist, meas }),
    load(s) { if (!s) return; st = "idle"; hist = s.hist || []; meas = (s.meas || []).map((q) => Object.assign({}, q, { ao: !!(q.ao ?? q.stab) })); IDS = {};
      for (const [k, v] of Object.entries(s.IDS || {})) { IDS[k] = { lo: v.lo, hi: v.hi, cand: v.cand, pat: v.pat }; if (v.nir) { const S0 = SAMP[k], r = rng(57 + Object.keys(SAMP).indexOf(k)), sp = spec(S0.po, S0, r), M = Object.keys(PO).map((q) => [q, corr(sp, LIB[q])]).sort((a, b) => b[1] - a[1]); Object.assign(IDS[k], { nir: 1, sp, M, ok: M[0][1] > 0.9 }); } }
      heap.scale.setScalar(hist.length ? Math.min(1.6, 0.4 + 0.18 * hist.length) : 0.01); setSample(); chart(); if (IDS[p.smp]) conclude(); },
    dispose() { res.dispose(); },
  };
  return I;
};

/* ======================= paper — хаягдал цаасыг дахин боловсруулах ======================= */
W.paper = (X) => {
  const p = X.p, res = Res(X);
  // Түүхий эд: B0 — зутанлалтын дараах ISO цайралт %, dB — флотациор нэмэгдэх боломжит цайралт, E0 — ERIC ppm, Lw — ширхэгийн урт мм, TI — суналтын индекс Н·м/г, h — давталт бүрийн TI-ийн бууралт (эвэршилт)
  const FU = {
    onp: { n: "Сонин 70 % + сэтгүүл 30 % (ONP/OMG)", B0: 47, dB: 15, E0: 1250, Lw: 1.55, TI: 38, h: 0.07, sl: 0.06, col: "#a8a29e" },
    sow: { n: "Оффисын цагаан цаас (SOW)", B0: 72, dB: 11, E0: 420, Lw: 0.95, TI: 52, h: 0.14, sl: 0.07, col: "#e7e5e4" },
    occ: { n: "Хуучин гофр картон (OCC)", B0: 24, dB: 2, E0: 600, Lw: 1.90, TI: 48, h: 0.12, sl: 0.05, col: "#a16207" },
  };
  const VIRG = { Lw: 2.3, TI: 85, B: 88 }; // цайруулсан шилмүүст модны крафт целлюлоз (NBSK), нунтагласан
  const fu = () => FU[p.fur] || FU.onp;

  /* ---- 3D ---- */
  const steel = X.mat("#cbd5e1", { m: 0.8, r: 0.3 }), dark = X.mat("#334155", { m: 0.4, r: 0.45 });
  // пульпер
  const PX = -6.2, PZ = -0.4;
  X.tag(X.add(X.cyl(1.1, 1.1, 1.7, X.mat("#94a3b8", { m: 0.75, r: 0.3, side: 2 }), { open: true, seg: 36 }), PX, 0, PZ), "Пульпер (зутанлагч): 45–50 °C ус, NaOH, H₂O₂, силикат, саван — хуудсыг ширхэг болгон задлана");
  X.add(X.cyl(1.1, 1.1, 0.05, "#64748b", { seg: 36 }), PX, 0, PZ);
  const slM = res.mat("#a8a29e", { r: 0.85 }), slurry = X.add(new T.Mesh(res.geo(new T.CircleGeometry(1.06, 36)), slM), PX, 1.25, PZ); slurry.rotation.x = -Math.PI / 2; slurry.visible = false;
  const rotor = new T.Group(); X.add(rotor, PX, 0.25, PZ); for (let i = 0; i < 3; i++) { const b = X.box(0.9, 0.12, 0.16, steel); b.rotation.y = i * 2.094; b.position.y = 0; rotor.add(b); } rotor.add(X.cyl(0.2, 0.25, 0.3, steel));
  X.tag(rotor.children[3], "Ротор (Гелико/Гидрапульпер) — ширхэг хоорондын үрэлтээр будгийг салгана");
  const bale = new T.Group(); X.add(bale, -7.3, 0, 1.9); const baleM = res.mat("#a8a29e", { r: 0.9 }); for (let i = 0; i < 6; i++) { const b = X.box(1.0, 0.12, 0.7, i % 2 ? baleM : X.mat("#e7e5e4", { r: 0.9 })); b.position.y = i * 0.12; b.rotation.y = (i % 3) * 0.08; bale.add(b); }
  X.tag(bale.children[0], "Хаягдал цаасны багц (түүхий эд)");
  // даралтат шигшүүр
  const SX = -3.9, SZ = -1.0;
  X.tag(X.add(X.cyl(0.5, 0.5, 1.6, steel, { seg: 28 }), SX, 0.1, SZ), "Даралтат шигшүүр (ангархай 0.15 мм) — наалдамхай бохирдол (stickies), хуванцар, элс ялгана");
  X.add(X.sphere(0.5, steel, { seg: 24 }), SX, 1.7, SZ).scale.y = 0.45; X.add(X.cyl(0.6, 0.6, 0.1, dark), SX, 0, SZ);
  X.add(X.tube([[PX + 0.9, 0.25, PZ - 0.5], [-4.8, 0.3, -1.0], [SX - 0.5, 0.6, SZ]], 0.08, "#64748b"), 0, 0, 0);
  X.add(X.tube([[SX + 0.5, 1.2, SZ], [-2.9, 1.4, -0.8], [-1.9, 1.75, -0.4]], 0.08, "#64748b"), 0, 0, 0);
  const rejB = X.add(X.cyl(0.3, 0.26, 0.5, "#57534e", { open: true, seg: 20, side: 2 }), -4.4, 0, 0.2); X.tag(rejB, "Шигшүүрийн хаягдал (reject)");
  const rejF = X.add(X.cyl(0.27, 0.27, 1, "#44403c", { seg: 20 }), -4.4, 0.03, 0.2); rejF.scale.y = 0.001;
  X.add(X.tube([[SX + 0.2, 0.2, SZ + 0.45], [-4.2, 0.6, -0.2], [-4.4, 0.55, 0.2]], 0.05, "#64748b"), 0, 0, 0);
  // флотацийн камер
  const FX = -0.8, FZ = -0.3, FW = 2.6, FD = 1.5, FH = 1.6;
  const glM = res.mat("#e0f2fe", { op: 0.22, r: 0.1 });
  [[FW, 0.06, FD, 0, 0, 0], [FW, FH, 0.04, 0, 0, FD / 2], [FW, FH, 0.04, 0, 0, -FD / 2], [0.04, FH, FD, FW / 2, 0, 0], [0.04, FH, FD, -FW / 2, 0, 0]].forEach(([a, b, d, x, y, z]) => { const m = X.add(X.box(a, b, d, glM), FX + x, y, FZ + z); m.renderOrder = 2; });
  const pulpM = res.mat("#9ca3af", { op: 0.62, r: 0.6 }), pulp = X.add(X.box(FW - 0.08, 1.2, FD - 0.08, pulpM), FX, 0.06, FZ); pulp.renderOrder = 1; pulp.visible = false;
  X.tag(pulp, "Флотацийн камер: 1 %-ийн зутан, агаарын бөмбөлөгт гидрофоб будгийн хэсгүүд наалдаж хөөсөнд гарна");
  const frM = res.mat("#52525b", { r: 0.95 }), froth = X.add(X.box(FW - 0.08, 0.22, FD - 0.08, frM), FX, 1.26, FZ); froth.visible = false; X.tag(froth, "Хөөс — будаг, дүүргэгч агуулсан (хаягдал)");
  const launder = X.add(X.box(FW, 0.3, 0.45, X.mat("#64748b", { m: 0.5 })), FX, 1.2, FZ - FD / 2 - 0.25); X.tag(launder, "Хөөсний суваг (флотацийн хаягдал)");
  const lfM = res.mat("#3f3f46", { r: 0.95 }), lfoam = X.add(X.box(FW - 0.1, 0.1, 0.35, lfM), FX, 1.42, FZ - FD / 2 - 0.25); lfoam.visible = false;
  const imp = new T.Group(); X.add(imp, FX, 0.25, FZ); for (let i = 0; i < 4; i++) { const b = X.box(0.5, 0.06, 0.08, steel); b.rotation.y = i * Math.PI / 4; imp.add(b); }
  X.add(X.cyl(0.04, 0.04, 1.5, steel), FX, 0.25, FZ); X.add(X.box(0.5, 0.4, 0.5, X.mat("#1d4ed8", { m: 0.4 })), FX, 1.7, FZ);
  X.add(X.box(0.12, 0.1, FD + 0.06, steel), FX, 1.6, FZ);
  X.add(X.tube([[FX - 1.6, 0.15, FZ + 0.9], [FX - 1.1, 0.15, FZ + 0.9], [FX - 0.9, 0.14, FZ]], 0.05, "#0ea5e9"), 0, 0, 0);
  const bub = [-0.9, -0.3, 0.3, 0.9].map((dx) => X.bubbles({ x: FX + dx, z: FZ, r: 0.3, y0: 0.15, y1: 1.26, size: 0.035, n: 45, speed: 0.9, color: "#f8fafc" }));
  const fScr = X.screen(1.4, 0.36, { px: 340, bg: "#06140d" }); X.add(fScr.mesh, FX, 0.5, FZ + FD / 2 + 0.03);
  // хуудас цутгагч (ISO 5269-1)
  const HX = 2.6, HZ = 1.2;
  X.add(X.box(1.9, 0.5, 1.8, "#e2e8f0", { r: 0.5 }), HX, 0, HZ);
  const col = X.add(X.cyl(0.8, 0.8, 2.2, X.glass(), { open: true, seg: 32 }), HX, 0.5, HZ); col.renderOrder = 2; X.tag(col, "Хуудас цутгагч (ISO 5269-1, 200 см², 60 г/м²) — шүүр торон дээр ширхэг жигд суулгана");
  const hwM = res.mat("#cbd5e1", { op: 0.45, r: 0.2 }), hw = X.add(X.cyl(0.78, 0.78, 1, hwM, { seg: 32 }), HX, 0.52, HZ); hw.scale.y = 0.001; hw.renderOrder = 1;
  const shM = res.mat("#e7e5e4", { r: 0.9 }), wet = X.add(X.cyl(0.77, 0.77, 0.02, shM, { seg: 32 }), HX, 0.52, HZ); wet.visible = false;
  // пресс, хатаах цагираг
  X.tag(X.add(X.box(1.1, 0.25, 1.1, "#475569", { m: 0.4 }), 4.2, 0, HZ), "Пресс 410 кПа (5 + 2 мин), хуудсыг шингээх цаасны хооронд");
  const pr = X.add(X.box(1.0, 0.18, 1.0, steel), 4.2, 1.2, HZ); [-0.45, 0.45].forEach((x) => X.add(X.cyl(0.05, 0.05, 1.6, steel), 4.2 + x, 0.25, HZ - 0.45));
  const rings = []; for (let i = 0; i < 5; i++) { const r = X.add(new T.Mesh(res.geo(new T.TorusGeometry(0.45, 0.05, 8, 32)), X.mat("#94a3b8", { m: 0.7 })), 5.6, 0.05 + i * 0.1, HZ); r.rotation.x = Math.PI / 2; rings.push(r); }
  X.tag(rings[0], "Хатаах цагираг — 23 °C, 50 % RH-д агшилтгүй хатаана (ISO 187)");
  // цайралт хэмжигч, суналтын машин
  const bm = X.device({ w: 1.6, h: 0.9, d: 1.2, screen: { w: 1.2, h: 0.36, y: 0.6, px: 320 }, label: "R457", color: "#f1f5f9" }); X.add(bm.g, 3.6, 0, -1.6); X.tag(bm.g, "Цайралт хэмжигч (ISO 2470-1, D65, R457 нм) — ERIC (ISO 22754)");
  const TX = 6.3, TZ = -1.5;
  X.add(X.box(1.3, 0.3, 0.9, "#1f2937"), TX, 0, TZ); [-0.5, 0.5].forEach((x) => X.add(X.cyl(0.06, 0.06, 2.6, steel), TX + x, 0.3, TZ)); X.add(X.box(1.3, 0.25, 0.5, "#1f2937"), TX, 2.9, TZ);
  const head = X.add(X.box(1.1, 0.2, 0.4, "#dc2626", { m: 0.4 }), TX, 1.9, TZ); X.tag(head, "Суналтын сорилын машин (ISO 1924-2, 15 мм зурвас, 20 мм/мин)");
  const strip = X.add(X.box(0.15, 1, 0.01, shM), TX, 0.75, TZ + 0.1); strip.scale.y = 1.1;
  X.add(X.box(0.3, 0.12, 0.2, "#475569"), TX, 0.62, TZ + 0.1);
  const tScr = X.screen(1.0, 0.3, { px: 260, bg: "#06140d" }); X.add(tScr.mesh, TX, 0.15, TZ + 0.455);
  // гаргасан хуудаснууд (давталт бүрд)
  const sheets = []; for (let i = 0; i < 6; i++) { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const tx = res.tex(cv), m = X.add(new T.Mesh(res.geo(new T.CircleGeometry(0.42, 32)), res.mat("#ffffff", { map: tx, r: 0.9 })), -3.2 + i * 0.98, 0.012, 2.75); m.rotation.x = -Math.PI / 2; m.visible = false; sheets.push({ m, cv, tx }); X.tag(m, "Хатаасан туршилтын хуудас (харагдацыг жижигрүүлсэн; бодитоор Ø 160 мм)"); }
  const L = { pu: X.label("Пульпер", [PX, 2.3, PZ]), sc: X.label("Шигшүүр", [SX, 2.45, SZ]), fl: X.label("Флотацийн камер", [FX, 2.65, FZ]), hs: X.label("Хуудас цутгагч", [HX, 3.0, HZ]), tt: X.label("Суналт", [TX, 3.45, TZ]), sh: X.label("", [-0.75, 0.5, 2.75]) };

  /* ---- төлөв ---- */
  let st = "idle", Tm = 0, dur = 0, n = 1, P = null, flot = [], prev = [], H = [], sheetN = 0, fl = null;
  const quick = () => p.quick !== false;
  // флотацийн загвар: B(t) = B∞ − (B∞ − B0)·e^(−k t)
  function kin() {
    const f = fu(), Cp = +p.cp, Q = +p.air, d = +p.dose, Tc = +p.temp;
    const fd = 0.72 + 0.28 * smo((Cp - 4) / 11) - 0.12 * smo((Cp - 17) / 3); // их концентрацид ширхэг хоорондын үрэлт ихэснэ
    const fdose = 0.3 + 0.7 * Math.exp(-(((d - 0.7) / 0.45) ** 2)), fT = Math.exp(-(((Tc - 45) / 28) ** 2)), fQ = (Q / 6) ** 0.7;
    const k = 0.30 * fQ * fdose * fT, Binf = P.B0 + Math.max(0, P.Bmax - P.B0) * fd * (0.55 + 0.45 * fdose), Einf = P.E0 * (1 - 0.82 * fd * (0.5 + 0.5 * fdose));
    const yl = 14 * (0.5 + 0.5 * Math.min(1.6, fQ)); // хамгийн их масс алдагдал %
    return { k, Binf, Einf, yl, kY: 0.12 * fQ };
  }
  const Bt = (K, t) => K.Binf - (K.Binf - P.B0) * Math.exp(-K.k * t), Et = (K, t) => K.Einf + (P.E0 - K.Einf) * Math.exp(-K.k * 1.1 * t), Yt = (K, t) => 100 - K.yl * (1 - Math.exp(-K.kY * t));
  const shade = (B) => { const g = clamp((B - 20) / 72, 0, 1); return `rgb(${Math.round(lerp(150, 252, g))},${Math.round(lerp(138, 252, g))},${Math.round(lerp(118, 248, g))})`; };
  function fibre() { const f = fu(), v = +p.virg / 100, Lw = f.Lw * (1 - f.sl) ** (n - 1), TI = f.TI * (1 - f.h) ** (n - 1); return { Lw: (1 - v) * Lw + v * VIRG.Lw, TI: (1 - v) * TI + v * VIRG.TI }; }
  function seed() { return 211 * n + 17 * Object.keys(FU).indexOf(p.fur) + Math.round(+p.virg) + 1; }
  function pulpDone() { const f = fu(), r = rng(seed()); const B0 = (n === 1 ? f.B0 : (H[H.length - 1]?.B ?? f.B0) - 1.5) + 0.6 * gss(r);
    P = { B0, E0: n === 1 ? f.E0 : Math.max(80, (H[H.length - 1]?.E ?? f.E0) * 1.12), stk: (n === 1 ? 1500 : 500) * (1 + 0.1 * gss(r)), screened: false, flot: false, Bf: null };
    // флотациор хүрч болох дээд цайралт: будаггүй ширхэгийн цайралт, давталт бүрд шарлалт/нарийн ширхэг алдагдлаар ≈ 1 %-иар буурна
    const v = +p.virg / 100; P.Bmax = (1 - v) * (f.B0 + f.dB - 1.0 * (n - 1)) + v * VIRG.B; P.B0 = (1 - v) * P.B0 + v * VIRG.B; P.E0 = (1 - v) * P.E0 + v * 40;
    flot = []; slM.color.copy(X.col(shade(P.B0))); pulpM.color.copy(X.col(shade(P.B0 - 8))); X.step(0); }
  function drawSheet(i, B, stk) { const s = sheets[i], c = s.cv.getContext("2d"), r = rng(77 + i); c.fillStyle = shade(B); c.fillRect(0, 0, 128, 128); c.fillStyle = "rgba(30,30,30,.75)"; const nS = Math.round(clamp(stk / 40, 0, 60)); for (let k = 0; k < nS; k++) { c.beginPath(); c.arc(r() * 128, r() * 128, 0.6 + r() * 1.4, 0, TAU); c.fill(); }
    c.fillStyle = "rgba(0,0,0,.08)"; for (let k = 0; k < 140; k++) c.fillRect(r() * 128, r() * 128, 3, 1); s.tx.needsUpdate = true; s.m.visible = true; }
  function chart() {
    if (p.ch === "cyc") { X.chartCfg({ x: "Давталт n", y: "Анхны давталтаас, %", type: "both", series: [{ n: "Суналтын индекс TI", c: "#2563eb" }, { n: "Ширхэгийн урт L_w", c: "#16a34a" }, { n: "Цайралт R457", c: "#f59e0b" }], lines: [], yr: null, xr: null });
      const b = H[0]; X.plotSet(0, b ? H.map((h) => [h.n, +(h.TI / b.TI * 100).toFixed(1)]) : []); X.plotSet(1, b ? H.map((h) => [h.n, +(h.Lw / b.Lw * 100).toFixed(1)]) : []); X.plotSet(2, b ? H.map((h) => [h.n, +(h.B / b.B * 100).toFixed(1)]) : []); return; }
    const fit = st !== "flot" ? fitFl() : null;
    X.chartCfg({ x: "Флотацийн хугацаа t, мин", y: "ISO цайралт R457, %", type: "both", xr: [0, Math.max(+p.tf, 10)], yr: null, series: [{ n: "Одоогийн флотаци", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }, { n: "Аппроксимац B∞ − ΔB·e^(−kt)", c: "#16a34a" }], lines: fit ? [{ y: +fit.Binf.toFixed(1), n: "B∞ (тааруулсан)", c: "#16a34a" }] : [] });
    X.plotSet(0, flot.map((q) => [q[0], +q[1].toFixed(2)])); X.plotSet(1, prev.map((q) => [q[0], +q[1].toFixed(2)]));
    if (fit) { const pts = []; for (let t = 0; t <= +p.tf + 1e-9; t += 0.5) pts.push([t, +(fit.Binf - fit.D * Math.exp(-fit.k * t)).toFixed(2)]); X.plotSet(2, pts); } else X.plotSet(2, []);
  }
  // флотацийн цэгүүдийг B = B∞ − ΔB·e^(−kt)-д тааруулах: B∞-ийн утга бүрд ln(B∞ − B) = ln ΔB − k·t шугаман регресс, B-ийн квадрат алдааг хамгийн бага болгох B∞-ийг сонгоно
  function fitFl() {
    if (flot.length < 4) return null; const mx = Math.max(...flot.map((q) => q[1])); let best = null;
    for (let i = 1; i <= 250; i++) { const Bi = mx + 0.1 * i, pts = flot.filter((q) => Bi - q[1] > 0.01); if (pts.length < 4) continue;
      let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [t, B] of pts) { const y = Math.log(Bi - B); sx += t; sy += y; sxx += t * t; sxy += t * y; }
      const n0 = pts.length, d = n0 * sxx - sx * sx; if (!(d > 0)) continue; const k = -(n0 * sxy - sx * sy) / d, D = Math.exp((sy + k * sx) / n0); if (!(k > 0)) continue;
      let e = 0; for (const [t, B] of flot) e += (B - (Bi - D * Math.exp(-k * t))) ** 2; if (!best || e < best.e) best = { e, k, Binf: Bi, D }; }
    return best;
  }
  const ready = () => { if (st !== "idle") { X.note("Өмнөх шат дуусахыг хүлээнэ үү"); return false; } return true; };
  const ACT = {
    pulp() { if (!ready()) return; if (P && !P.sheet && P.flot) { X.note("Флотацийн зутан бэлэн байна — эхлээд хуудас цутгана уу, эсвэл дахин зутанлана"); } st = "pulp"; Tm = 0; dur = quick() ? 2.5 : 7; slurry.visible = true; L.sh.set(""); },
    screen() { if (!ready()) return; if (!P) { X.note("Эхлээд «Зутанлах»", true); return; } if (P.screened) { X.note("Аль хэдийн шигшсэн"); return; } st = "screen"; Tm = 0; dur = quick() ? 1.5 : 4; },
    flot() { if (!ready()) return; if (!P) { X.note("Эхлээд «Зутанлах»", true); return; } if (!P.screened) { X.note("Эхлээд шигш — наалдамхай бохирдол флотацийн үр ашгийг бууруулна", true); return; } if (fu() === FU.occ) X.note("OCC-д ихэвчлэн флотаци хийдэггүй (бор картон) — харьцуулалтад зориулж үргэлжлүүлэв");
      if (flot.length) prev = flot.slice(); flot = []; fl = kin(); P.flot = false; st = "flot"; Tm = 0; dur = (quick() ? 0.45 : 1.4) * (+p.tf); pulp.visible = froth.visible = true; chart(); },
    sheet() { if (!ready()) return; if (!P || !P.flot) { X.note(P ? "Флотацийг дуусгасны дараа хуудас цутгана" : "Эхлээд «Зутанлах» → «Шигших» → «Флотаци»", true); return; } if (P.sheet) { X.note("Энэ давталтын хуудсыг аль хэдийн цутгасан — «Дахин боловсруулах» эсвэл шинэ флотаци"); return; } st = "sheet"; Tm = 0; dur = quick() ? 4 : 10; hwM.color.copy(X.col(shade(P.Bf - 4))); shM.color.copy(X.col(shade(P.Bf))); },
    cycle() { if (!ready()) return; if (!P || !P.sheet) { X.note("Эхлээд энэ давталтын хуудсыг цутгаж шинжил", true); return; } if (n >= 6) { X.note("6 давталтаас илүү — ширхэг хэт богиносож хаягдана", true); return; } n++; P = null; flot = []; fl = null; pulp.visible = froth.visible = lfoam.visible = false; X.note(`Давталт ${n}: хуудсыг пульперт буцааж зутанлана`); ACT.pulp(); },
  };
  function sheetDone() {
    const r = rng(seed() + 5), F0 = fibre(), B = P.Bf + 0.3 * gss(r), E = P.Ef * (1 + 0.04 * gss(r)), Lw = F0.Lw * (1 + 0.02 * gss(r)), TI = F0.TI * (1 + 0.03 * gss(r)), Y = P.Yf;
    P.sheet = true; H = H.filter((h) => h.n !== n); H.push({ n, B, E, Lw, TI, v: +p.virg, tf: +p.tf, Y });
    drawSheet(Math.min(n - 1, 5), B, P.stk * 0.2); L.sh.set("Хуудаснууд: давталт 1 → " + n); L.sh.show(true);
    X.row([String(n), nf(+p.virg, 0), nf(+p.tf, 0), nf(B, 1), nf(E, 0), nf(Y, 1), nf(Lw, 2), nf(TI, 1)]);
    X.step(4); if (H.length >= 3) X.step(5); if (H.some((h) => h.v > 0) && H.some((h) => h.v === 0)) X.step(6);
    scrSet(bm.scr, [`R457 ${nf(B, 1)} %`]); scrSet(tScr, [`TI ${nf(TI, 1)} Н·м/г`]);
    const b = H.find((h) => h.n === 1), ft = fitFl(), k = ft ? ft.k : null;
    X.result(`Давталт ${n}${+p.virg ? ` (шинэ ширхэг ${p.virg} %)` : ""}: R457 <b>${nf(B, 1)} %</b> (флотацийн өмнө ${nf(P.B0, 1)} %), ERIC ${nf(E, 0)} ppm, флотацийн гарц ${nf(Y, 1)} %` + (k ? `, флотацийн хурдны тогтмол k ≈ ${nf(k, 3)} мин⁻¹ (B∞ ≈ ${nf(ft.Binf, 1)} %)` : "") +
      `. L<sub>w</sub> = ${nf(Lw, 2)} мм, суналтын индекс <b>TI = ${nf(TI, 1)} Н·м/г</b>` + (b && n > 1 ? ` (1-р давталтаас TI ${TI >= b.TI ? "+" : ""}${nf((TI / b.TI - 1) * 100, 0)} %, L<sub>w</sub> ${Lw >= b.Lw ? "+" : ""}${nf((Lw / b.Lw - 1) * 100, 0)} %). Давталт бүрд ширхэг богиносож, хатаалтын үед эвэршилт (hornification) явагдаж хавдах, холбогдох чадвар буурна — шинэ ширхэг холих эсвэл нунтаглалтаар нөхнө.` : "."));
    chart(); X.sync();
  }
  let Q = []; // дараалалд орсон үйлдлүүд
  const I = {
    title: "Хаягдал цаасыг дахин боловсруулах: зутанлах, будаг арилгах флотаци, хуудас",
    goal: "Хаягдал цааснаас дахин боловсруулсан ширхэг гаргах технологийн дарааллыг (пульпер → шигшүүр → <b>будаг арилгах флотаци</b> → хуудас цутгах, шахах, хатаах) гүйцэтгэж, <b>ISO цайралтын флотацийн хугацаанаас хамаарал</b>, давтан боловсруулахад <b>ширхэгийн урт ба суналтын индекс</b> буурах, шинэ ширхэг холих нөлөөг тогтоох.",
    kit: ["Пульпер (ротортой), NaOH, H₂O₂, натрийн силикат, савангийн коллектор", "Даралтат шигшүүр (ангархай 0.15 мм)", "Флотацийн камер, компрессор", "Хуудас цутгагч (ISO 5269-1), пресс, хатаах цагираг", "Цайралт хэмжигч (ISO 2470-1)", "Суналтын машин (ISO 1924-2), ширхэгийн анализатор"],
    theory: "<b>Зутанлах</b>: концентраци C (НК 4–6 %, ИК 12–18 %); их концентрацид ширхэг хоорондын үрэлт ихсэж будаг сайн салдаг. <b>Шигшүүр</b> — наалдамхай бодис, хуванцрыг хэмжээ, хэлбэрээр ялгана.<br>" +
      "<b>Флотаци</b>: гидрофоб болсон (саван + Ca²⁺) будгийн 10–150 мкм хэсгүүд бөмбөлөгт наалдаж хөөсөнд гарна. Нэгдүгээр эрэмбийн кинетик: <b>B(t) = B∞ − (B∞ − B₀)·e<sup>−kt</sup></b>, k ∝ Q<sub>агаар</sub><sup>0.7</sup>; ln[(B∞ − B)/(B∞ − B₀)] = −kt шулуунаас k-г олно. Хэт удаан флотаци ширхэг, дүүргэгч алдагдлыг (гарц ↓) нэмэгдүүлнэ.<br>" +
      "<b>Хуудас</b>: 60 г/м², 410 кПа пресс; цайралт R457 (ISO 2470-1), үлдэгдэл будаг ERIC (ISO 22754). <b>Суналтын индекс</b> TI = F/(b·w), Н·м/г (F — тасрах хүч, b — зурвасын өргөн, w — грамм жин).<br>" +
      "<b>Давталт</b>: химийн целлюлозын ширхэг хатаах бүрд эвэршиж (hornification) TI 10–20 %, L<sub>w</sub> 5–7 % буурна; холимгийн шинж ≈ (1−v)·X<sub>давт</sub> + v·X<sub>шинэ</sub>.",
    safety: "NaOH, H₂O₂ — нүдний шил, бээлий; цацрахаас сэргийл. Пульперийн роторыг ажиллаж байхад таг онгойлгохгүй (LOTO). 45–50 °C усан зутан — түлэгдэх аюул. Шалан дээрх нойтон зутан гулгамтгай.",
    steps: ["Түүхий эдийг сонгож пульперт зутанла", "Даралтат шигшүүрээр бохирдлыг ялга", "Флотацийг явуулж 1 мин тутам цайралтыг хэмж (B–t муруй)", "Флотацийн хугацаа, агаар, коллекторын тунг өөрчилж k, B∞-ийг харьцуул", "Хуудас цутгаж, шахаж хатаагаад R457, ERIC, L_w, TI хэмж", "Хуудсыг дахин зутанлаж 3+ давталтын шинжийн бууралтыг гарга", "Шинэ ширхэг (0–50 %) холих нөлөөг харьцуулж дүгнэ"],
    params: [
      { k: "fur", n: "Түүхий эд", opts: Object.keys(FU).map((k) => [k, FU[k].n]), v: "onp" },
      { k: "cp", n: "Пульперийн концентраци", u: "%", min: 4, max: 18, step: 1, v: 15 },
      { k: "air", n: "Агаарын зарцуулалт", u: "л/мин", min: 2, max: 12, step: 1, v: 6 },
      { k: "dose", n: "Коллектор (саван)", u: "% хуурай ширхэгт", min: 0, max: 1.5, step: 0.1, v: 0.7 },
      { k: "temp", n: "Флотацийн температур", u: "°C", min: 25, max: 65, step: 5, v: 45 },
      { k: "tf", n: "Флотацийн хугацаа", u: "мин", min: 2, max: 20, step: 1, v: 12 },
      { k: "virg", n: "Шинэ ширхэг (NBSK)", u: "%", min: 0, max: 50, step: 10, v: 0 },
      { k: "ch", n: "График", opts: [["bt", "Цайралт – флотацийн хугацаа"], ["cyc", "Давталтын нөлөө"]], v: "bt" },
      { k: "quick", n: "Хурдан хөдөлгөөнт дүрс", bool: true, v: true },
    ],
    actions: [{ k: "pulp", n: "Зутанлах", pri: true }, { k: "screen", n: "Шигших" }, { k: "flot", n: "Флотаци", pri: true }, { k: "sheet", n: "Хуудас цутгах, шинжлэх", pri: true }, { k: "cycle", n: "Дахин боловсруулах (+1 давталт)" }],
    chart: { x: "Флотацийн хугацаа t, мин", y: "ISO цайралт R457, %", type: "both", series: [{ n: "Одоогийн флотаци", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }, { n: "Аппроксимац", c: "#16a34a" }] },
    cols: ["Давталт", "Шинэ ширхэг, %", "t_флот, мин", "R457, %", "ERIC, ppm", "Гарц, %", "L_w, мм", "TI, Н·м/г"],
    view: { pos: [-0.2, 8.6, 17.4], target: [-0.3, 1.2, -0.1] },
    reset() { Q = []; st = "idle"; n = 1; P = null; flot = []; prev = []; H = []; fl = null; pulp.visible = froth.visible = lfoam.visible = slurry.visible = false; sheets.forEach((s) => (s.m.visible = false)); bub.forEach((b) => b.set(0)); rejF.scale.y = 0.001; hw.scale.y = 0.001; wet.visible = false; L.sh.show(false);
      scrSet(fScr, ["Флотаци: —"]); scrSet(bm.scr, ["R457 —"]); scrSet(tScr, ["TI —"]); chart(); X.result(null); },
    onParam(k) {
      if (k === "ch" || k === "tf") chart();
      if (k === "fur") { if (st !== "idle") { st = "idle"; bub.forEach((b) => b.set(0)); } n = 1; P = null; flot = []; prev = []; H = []; fl = null; pulp.visible = froth.visible = lfoam.visible = slurry.visible = false; sheets.forEach((s) => (s.m.visible = false)); X.clearRows(); X.note("Шинэ түүхий эд — давталт 1-ээс эхэлнэ"); chart(); }
      if (k === "virg" && P) X.note("Шинэ ширхгийг дараагийн зутанлалтад холино");
    },
    onAction(k) { if (st !== "idle") { queue(X, Q, k); return; } ACT[k]?.(); },
    tick(dt) {
      if (st === "idle") { if (Q.length) { const k = Q.shift(); ACT[k]?.(); } return; }
      Tm += dt; const k = Math.min(1, Tm / dur);
      if (st === "pulp") { rotor.rotation.y += dt * 14; slurry.position.y = 0.3 + 0.95 * smo(k * 1.5); slurry.rotation.z += dt * 3; bale.scale.y = Math.max(0.2, 1 - 0.6 * k); if (k >= 1) { st = "idle"; bale.scale.y = 1; pulpDone(); X.note(`Зутан бэлэн: C = ${p.cp} %, R457₀ ≈ ${nf(P.B0, 1)} %`); X.sync(); } }
      else if (st === "screen") { slurry.position.y = 1.25 - 0.6 * k; rejF.scale.y = Math.max(0.001, 0.2 * k); if (k >= 1) { st = "idle"; P.screened = true; P.stk *= 0.22; slurry.position.y = 0.65; X.step(1); X.note(`Шигшсэний дараа наалдамхай бохирдол ≈ ${nf(P.stk, 0)} мм²/м² (78 % ялгав)`); X.sync(); } }
      else if (st === "flot") { const t = +p.tf * k, K = fl; imp.rotation.y += dt * 12; bub.forEach((b) => b.set(0.25 + 0.75 * Math.min(1, +p.air / 10)));
        froth.scale.y = 0.6 + 0.6 * Math.min(1, +p.air / 8); lfoam.visible = k > 0.1;
        const due = flot.length; if (t >= due - 1e-9 && due <= +p.tf) { const r = rng(seed() * 31 + due + Math.round(+p.air * 7 + +p.dose * 50 + +p.temp)); flot.push([due, Bt(K, due) + 0.25 * gss(r)]); pulpM.color.copy(X.col(shade(Bt(K, due) - 6))); frM.color.copy(X.col(shade(25 + 10 * k))); scrSet(fScr, [`t ${due} мин  R457 ${nf(flot[flot.length - 1][1], 1)} %`]); chart(); }
        if (k >= 1) { st = "idle"; bub.forEach((b) => b.set(0.05)); P.flot = true; P.Bf = Bt(K, +p.tf); P.Ef = Et(K, +p.tf); P.Yf = Yt(K, +p.tf); X.step(2); if (prev.length) X.step(3); const ft = fitFl(); X.note(`Флотаци ${p.tf} мин: R457 ${nf(P.B0, 1)} → ${nf(P.Bf, 1)} %${ft ? `; тааруулсан k ≈ ${nf(ft.k, 3)} мин⁻¹, B∞ ≈ ${nf(ft.Binf, 1)} %` : " (k-г тооцоход ≥ 4 цэг хэрэгтэй)"}`); chart(); X.sync(); } }
      else if (st === "sheet") { const ph = k * 4;
        hw.scale.y = Math.max(0.001, ph < 1 ? 1.3 * ph : ph < 2 ? 1.3 * (2 - ph) : 0.001); wet.visible = ph > 1.3 && ph < 2.2;
        pr.position.y = ph > 2 && ph < 3 ? 1.2 - 0.85 * Math.sin((ph - 2) * Math.PI) : 1.2; strip.visible = ph > 3; head.position.y = ph > 3 ? 1.9 + 0.25 * (ph - 3) : 1.9; strip.scale.y = ph > 3 ? 1.1 + 0.03 * (ph - 3) : 1.1;
        if (k >= 1) { st = "idle"; wet.visible = false; hw.scale.y = 0.001; head.position.y = 1.9; sheetDone(); } }
    },
    read() {
      const F0 = fibre(), K = P && P.screened ? kin() : null;
      return [["Түүхий эд / давталт", `${fu().n.split(" (")[0]} / ${n}`], ["Төлөв", { idle: P ? (P.sheet ? "хуудас шинжилсэн" : P.flot ? "флотаци дууссан" : P.screened ? "шигшсэн" : "зутанласан") : "эхлээгүй", pulp: "зутанлаж байна", screen: "шигшиж байна", flot: "флотаци", sheet: "хуудас цутгаж байна" }[st]],
        ["R457 (одоо)", P ? nf(st === "flot" && flot.length ? flot[flot.length - 1][1] : P.Bf ?? P.B0, 1) : "—", "%"], ["Флотацийн k (онол)", K ? nf(K.k, 3) : "—", "мин⁻¹"], ["B∞ (онол)", K ? nf(K.Binf, 1) : "—", "%"],
        ["Наалдамхай бохирдол", P ? nf(P.stk, 0) : "—", "мм²/м²"], ["L_w (холимог)", nf(F0.Lw, 2), "мм"], ["Суналтын индекс (холимог)", nf(F0.TI, 1), "Н·м/г"]];
    },
    busy: () => st !== "idle",
    snap: () => ({ n, H, prev, flot }),
    load(s) { if (!s) return; st = "idle"; n = s.n || 1; H = s.H || []; prev = s.prev || []; flot = s.flot || []; P = null; fl = null; sheets.forEach((q) => (q.m.visible = false)); H.forEach((h) => drawSheet(Math.min(h.n - 1, 5), h.B, 300)); if (H.length) { L.sh.set("Хуудаснууд: давталт 1 → " + H[H.length - 1].n); L.sh.show(true); } chart(); },
    dispose() { res.dispose(); },
  };
  return I;
};

/* ======================= glass — шил, металл дахин боловсруулах ======================= */
W.glass = (X) => {
  const p = X.p, res = Res(X);
  const GC = [
    { n: "Тунгалаг (flint)", s: "Тунгалаг", c: "#e0f2fe", w: 45 }, { n: "Хүрэн (amber)", s: "Хүрэн", c: "#b45309", w: 31 }, { n: "Ногоон", s: "Ногоон", c: "#15803d", w: 24 },
  ];
  const E0 = 4.6, SAVE = 0.0027, GAS = 56.1, PROC = 0.20; // ГЖ/т шил (0 % цуллет), 1 %-д хэмнэх хувь, кг CO₂/ГЖ (байгалийн хий), т CO₂/т шил түүхий эдийн карбонатаас
  const ef = () => +p.ef; // т CO₂/МВт·ц
  const MET = () => { const e = ef(); return {
    alP: { n: "Al анхдагч", E: 160, co2: 14.5 * e + 2.0 + 1.4 }, alS: { n: "Al дахин", E: 7.5, co2: 0.17 + 0.35 * e },
    stB: { n: "Ган BF-BOF", E: 21, co2: 2.1 }, stE: { n: "Ган EAF (хаягдал)", E: 6.5, co2: 0.45 * e + 0.12 } }; };

  /* ---- 3D: цуллет ялгах ---- */
  const B = belt(X, res, -7.9, -4.3, 1.4, 1.0, 1.0); X.tag(B.g.children[0], "Чичиргээт тэжээгч + тууз: 10–60 мм цуллет нэг давхар тархана");
  X.tag(X.add(X.box(1.0, 0.8, 1.4, "#0f172a", { m: 0.3, r: 0.4 }), -4.25, 1.75, 1.0), "Оптик ялгагч: LED гэрэл нэвтрүүлж (transmission) өнгө, тунгалаг бусыг (CSP) камераар таньж агаарын хошуугаар шидэнэ (ялгах шугамыг загвар хэлбэрээр жижигрүүлсэн)");
  [-0.6, 0.6].forEach((z) => X.add(X.box(0.08, 1.75, 0.08, "#475569"), -4.25, 0, 1.0 + z));
  const ledM = res.basic("#fef9c3", { op: 0.0, add: true }), led = X.add(new T.Mesh(res.geo(new T.PlaneGeometry(0.06, 1.1)), ledM), -4.0, 1.15, 1.0); led.rotation.y = Math.PI / 2;
  const BINX = [-3.65, -3.0, -2.35, -1.7], BIN = [{ k: "csp", n: "CSP хаягдал", c: "#78716c", f: "#d6d3d1" }, { k: 2, n: "Ногоон", c: "#15803d", f: "#4ade80" }, { k: 1, n: "Хүрэн", c: "#b45309", f: "#f59e0b" }, { k: 0, n: "Тунгалаг", c: "#7dd3fc", f: "#f0f9ff" }];
  const binF = BIN.map((b, i) => { const cr = crate(X, 0.58, 0.9, 0.7, X.mat(b.c, { r: 0.6 })); X.add(cr, BINX[i], 0, 1.0); X.tag(cr.children[1], "Цуллетын сав: " + b.n); const t = X.text(b.n, { w: 0.55, size: 40, bg: "#ffffff" }); X.add(t, BINX[i], 0.35, 1.46); const f = X.add(X.box(0.46, 1, 0.78, X.mat(b.f, { r: 0.3, flat: true })), BINX[i], 0.06, 1.0); f.scale.y = 0.001; return f; });
  // бутлуур
  const CX = -0.6, CZ = 1.9;
  X.tag(X.add(X.box(1.1, 0.9, 1.0, "#ca8a04", { m: 0.3 }), CX, 0, CZ), "Булт бутлуур — цуллетыг ≤ 15 мм болгоно (хэт нарийн < 1 мм нь хөөс, бөмбөлөг үүсгэнэ)");
  const hopC = X.add(new T.Mesh(res.geo(new T.CylinderGeometry(0.6, 0.35, 0.5, 4, 1, true)), X.mat("#a16207", { m: 0.3, side: 2 })), CX, 1.15, CZ); hopC.rotation.y = Math.PI / 4;
  const rolls = [-0.14, 0.14].map((dx) => { const r = X.add(X.cyl(0.13, 0.13, 0.7, "#9ca3af", { m: 0.8, seg: 12 }), CX + dx, 0.82, CZ - 0.35); r.rotation.x = Math.PI / 2; return r; });
  const heapM = res.mat("#86efac", { r: 0.3 }), heap = X.add(new T.Mesh(res.geo(new T.ConeGeometry(0.55, 0.45, 24).translate(0, 0.225, 0)), heapM), CX + 1.15, 0, CZ); heap.scale.setScalar(0.01); X.tag(heap, "Бутласан цуллет (шихтэд нэмнэ)");
  // шил хайлуулах зуух
  const FX = 2.0, FZ = -2.0;
  const brick = X.mat("#9a3412", { r: 0.9 }), refr = X.mat("#d6d3d1", { r: 0.9 });
  X.tag(X.add(X.box(4.6, 1.5, 1.7, brick), FX, 0, FZ), "Регенератив шил хайлуулах зуух (1500–1550 °C; бодитоор ≈ 10 × 5 м, ≈ 1:25 загвар): шихт + цуллет хайлж, тунгалагжина");
  const crown = X.add(new T.Mesh(res.geo(new T.CylinderGeometry(0.85, 0.85, 4.6, 24, 1, false, 0, Math.PI)), refr), FX, 1.5, FZ); crown.rotation.set(0, 0, Math.PI / 2); X.tag(crown, "Динас (цахиур) тоосгон бөмбөгөр");
  const GLL = X.col("#ff7a1a"), GLH = X.col("#ffb02e"), glowM = res.basic("#ff7a1a", { op: 0.95 }), glow = X.add(new T.Mesh(res.geo(new T.PlaneGeometry(3.4, 0.9)), glowM), FX, 0.85, FZ + 0.86); X.tag(glow, "Хайлмал шил (харах нүх)");
  X.add(X.box(3.6, 0.08, 0.06, "#1f2937"), FX, 1.3, FZ + 0.87); X.add(X.box(3.6, 0.08, 0.06, "#1f2937"), FX, 0.36, FZ + 0.87);
  const flM = res.basic("#ffb347", { op: 0.0, add: true }); const flames = [0.4, 1.4, 2.4, 3.4].map((dx) => { const c = X.add(new T.Mesh(res.geo(new T.ConeGeometry(0.1, 0.6, 12, 1, true)), flM), FX - 1.9 + dx, 1.0, FZ + 0.9); c.rotation.z = -Math.PI / 2; return c; });
  X.tag(X.add(X.box(1.0, 1.1, 0.9, "#475569", { m: 0.4 }), FX - 2.75, 0, FZ + 0.2), "Шихт ачигч (doghouse): шихт + цуллетын холимгийг тасралтгүй өгнө");
  const blanket = X.add(X.box(0.9, 0.08, 1.1, X.mat("#e7e5e4", { r: 1 })), FX - 1.8, 1.25, FZ); blanket.visible = false;
  X.tag(X.add(X.box(4.6, 1.2, 0.6, X.mat("#7c2d12", { r: 0.9 })), FX, 0, FZ - 1.15), "Регенератор — утааны дулаанаар шатаах агаарыг 1200 °C хүртэл халаана");
  X.tag(X.add(X.cyl(0.25, 0.3, 4.2, "#78716c", { r: 0.9 }), FX + 1.7, 1.2, FZ - 1.15), "Яндан");
  const fScr = X.screen(1.4, 0.3, { px: 380, bg: "#06140d" }); X.add(fScr.mesh, FX, 0.2, FZ + 0.86);
  // хөнгөн цагаан хайлуулах тигель зуух
  const AX = 5.4, AZ = 1.3;
  X.tag(X.add(X.cyl(1.0, 1.05, 1.5, "#57534e", { r: 0.8 }), AX, 0, AZ), "Тигель зуух (хий, ≈ 10 кг Al) — хуучин лаазыг (UBC) 720–750 °C-д хайлуулна");
  const alM = res.mat("#cbd5e1", { m: 0.6, r: 0.35, e: "#ff6a00", ei: 0 }), alS = X.add(new T.Mesh(res.geo(new T.CircleGeometry(0.7, 32)), alM), AX, 1.46, AZ); alS.rotation.x = -Math.PI / 2;
  X.add(new T.Mesh(res.geo(new T.TorusGeometry(0.76, 0.07, 8, 32)), X.mat("#3f3f46")), AX, 1.5, AZ).rotation.x = Math.PI / 2;
  const cans = [[6.85, 0.55], [7.55, 0.55], [6.85, 1.25], [7.55, 1.25]].map(([x, z], i) => X.add(X.cyl(0.33, 0.33, 1.15, i % 3 ? "#e5e7eb" : "#dc2626", { m: 0.7, seg: 20 }), x, 0, z));
  X.tag(cans[0], "Хуучин ундааны лааз (UBC, 330 мл, ≈ 13 г) — Al 3104/5182 хайлш, лак будагтай");
  X.tag(X.add(X.box(2.0, 0.2, 0.9, "#475569", { m: 0.6 }), 7.0, 0, 2.75), "Гулдмайн хэв (ширэм)");
  const ingM = res.mat("#d1d5db", { m: 0.85, r: 0.3, e: "#ff5a00", ei: 0 }), ings = [0, 1, 2].map((i) => { const m = X.add(X.box(0.55, 0.22, 0.7, ingM), 6.35 + i * 0.65, 0.2, 2.75); m.visible = false; return m; });
  X.tag(ings[0], "Хөнгөн цагаан гулдмай");
  // самбар
  const bd = board(X, 3.6, 2.3, { px: 900, y: 2.0 }); X.add(bd.g, 6.15, 0, -2.6); X.tag(bd.g, "Эрчим хүч ба CO₂: анхдагч ба дахин боловсруулсан материал");
  const L = { so: X.label("Оптик ялгагч", [-4.25, 2.9, 1.0]), cr: X.label("Бутлуур", [CX, 1.75, CZ]), fu: X.label("Шил хайлуулах зуух", [FX, 2.75, FZ + 0.4]), al: X.label("Al тигель зуух", [AX, 2.25, AZ]) };

  /* ---- цуллет хэсгүүд ---- */
  const CAP = 160, im = inst(X, res, new T.IcosahedronGeometry(1, 0), CAP); im.count = CAP; const free = []; for (let i = CAP - 1; i >= 0; i--) { free.push(i); putI(im, i, 0, -50, 0, 0, 0, 0, 0, 0); } im.instanceMatrix.needsUpdate = true;
  let act = [], st = "idle", Tm = 0, dur = 0, batch = null, crushed = 0, runs = [], alRes = null, spawnA = 0, nSort = 0;
  const quick = () => p.quick !== false;
  function sortModel() {
    // нэг шатны CSP илрүүлэлт η₁ (мэдрэмж ↑, ачаалал ↑ үед давхцал ихсэж ↓); 2 шаттай бол η = 1 − (1 − η₁)²
    const s = +p.sens, Q = +p.q, c0 = +p.csp, two = !!p.dbl, pd1 = (1 - Math.exp(-(s - 0.3) * 7)) * (1 - 0.006 * (Q - 4)), pd = two ? 1 - (1 - pd1) ** 2 : pd1;
    const fr = (0.003 + 0.25 * Math.max(0, s - 0.75) ** 2) * (two ? 1.6 : 1), m = 0.002 + 0.012 * Q / 20;
    const out = GC.map((g, i) => { const own = g.w / 100 * (1 - fr) * (1 - m), oth = GC.reduce((a, h, j) => a + (j !== i ? h.w / 100 * (1 - fr) * m / 2 : 0), 0); return { own, oth }; });
    const cspPass = c0 * 1e-6 * (1 - pd); // т/т орц → тунгалаг саванд
    const fl = out[0].own + out[0].oth + cspPass;
    const r = rng(77 + Math.round(s * 100) * 31 + Q * 7 + c0 + (two ? 5 : 0) + 1013 * nSort); // CSP-г 1 т дээжээр гараар ялгаж жигнэнэ — дээж авалтын алдаа ≈ 12 %
    return { pd, two, fr, m, out, cspFlint: cspPass / fl * 1e6 * Math.exp(0.12 * gss(r)), colFlint: out[0].oth / fl * 100, pur: out.map((o, i) => o.own / (o.own + o.oth + (i === 0 ? cspPass : 0)) * 100), loss: fr * 100, rejGlass: fr };
  }
  function spawn() {
    const r = Math.random(); let cls; if (r < 0.07) cls = 3; else { const u = Math.random() * 100; cls = u < 45 ? 0 : u < 76 ? 1 : 2; }
    if (!free.length) return; const M = batch.M, i = free.pop(), k = 0.07 + Math.random() * 0.06;
    let bin; if (cls === 3) bin = Math.random() < M.pd ? 0 : 3; else if (Math.random() < M.fr * 3) bin = 0; else if (Math.random() < M.m * 2) { bin = [1, 2, 3].filter((b) => b !== 3 - cls)[Math.random() < 0.5 ? 0 : 1]; } else bin = 3 - cls;
    im.setColorAt(i, X.col(cls === 3 ? (Math.random() < 0.5 ? "#f5f5f4" : "#78716c") : GC[cls].c)); if (im.instanceColor) im.instanceColor.needsUpdate = true;
    act.push({ i, cls, bin, x: -7.7, y: 1.4 + k, z: 1.0 + (Math.random() - 0.5) * 0.6, k, ry: Math.random() * 6, arc: null });
  }
  function upd(it, dt) {
    if (it.arc) { const a = it.arc; a.t += dt / a.d; const t = Math.min(1, a.t); it.x = lerp(a.ax, a.bx, t); it.z = lerp(a.az, a.bz, t); it.y = lerp(a.ay, a.by, t) + 4 * t * (1 - t) * a.h; if (t >= 1) { it.gone = true; batch.cnt[it.bin]++; } return; }
    it.x += 2.6 * dt; it.ry += dt; if (it.x >= -4.3) it.arc = { t: 0, d: 0.45, ax: it.x, ay: it.y, az: it.z, bx: BINX[it.bin] + (Math.random() - 0.5) * 0.25, by: 0.3, bz: 1.0 + (Math.random() - 0.5) * 0.4, h: 0.25 + it.bin * 0.12 };
  }
  // зуух
  function furnace(c, seed) { const r = rng(seed), E = E0 * (1 - SAVE * c) * (1 + 0.012 * gss(r)), co2 = E * GAS / 1000 + PROC * (1 - c / 100); const csp = batch?.res ? batch.res.cspFlint : +p.csp; const stones = c / 100 * csp * 0.004; return { c, E, co2, stones, raw: 1.2 * (1 - c / 100) }; }
  function drawBoard() {
    bd.scr.set((c, Wd, Hd) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, Wd, Hd);
      const M = MET(), A = [["Al анхдагч", M.alP], ["Al дахин", M.alS], ["Ган BF-BOF", M.stB], ["Ган EAF", M.stE]];
      txt(c, "Эрчим хүч ГЖ/т (баар) · CO₂ т/т", 16, 30, { f: F(36, 800) });
      const x0 = 205, wB = Wd - x0 - 230, mx = 170;
      A.forEach(([nm, q], i) => { const y = 70 + i * 86; txt(c, nm.replace("Ган ", ""), 16, y + 25, { f: F(32, 800) }); c.fillStyle = i % 2 ? "#16a34a" : "#dc2626"; c.fillRect(x0, y, Math.max(3, q.E / mx * wB), 50); txt(c, nf(q.E, q.E < 10 ? 1 : 0), x0 + Math.max(3, q.E / mx * wB) + 8, y + 25, { f: F(32, 800) }); txt(c, nf(q.co2, 2), Wd - 14, y + 25, { f: F(32, 800), a: "right", c: "#475569" }); });
      const sv = (1 - M.alS.E / M.alP.E) * 100; txt(c, `Al ${nf(sv, 1)} % · ган EAF ${nf((1 - M.stE.E / M.stB.E) * 100, 0)} % хэмнэлт`, 16, Hd - 74, { f: F(32, 800), c: "#15803d" });
      const g = runs[runs.length - 1]; txt(c, g ? `Шил ${g.c} % цуллет: ${nf(g.E, 2)} ГЖ/т, ${nf(g.co2 * 1000, 0)} кг CO₂/т` : "Шил: зуухыг ажиллуулаагүй", 16, Hd - 28, { f: F(30, 700), c: "#334155" }); });
  }
  function chart() {
    const M = MET();
    if (p.ch === "met") { X.chartCfg({ x: "Материал, технологи", y: "Эрчим хүч, ГЖ/т", lines: [], fit: false }); X.bars([["Al анхдагч", +M.alP.E.toFixed(1), "#dc2626"], ["Al дахин", +M.alS.E.toFixed(1), "#16a34a"], ["Ган BF-BOF", +M.stB.E.toFixed(1), "#dc2626"], ["Ган EAF", +M.stE.E.toFixed(1), "#16a34a"], ["Шил 0 %", E0, "#f59e0b"], ["Шил 90 %", +(E0 * (1 - SAVE * 90)).toFixed(2), "#0ea5e9"]]); return; }
    if (p.ch === "co2") { X.chartCfg({ x: "Материал, технологи", y: "CO₂, т/т бүтээгдэхүүн", lines: [], fit: false }); X.bars([["Al анхдагч", +M.alP.co2.toFixed(2), "#dc2626"], ["Al дахин", +M.alS.co2.toFixed(2), "#16a34a"], ["Ган BF-BOF", +M.stB.co2.toFixed(2), "#dc2626"], ["Ган EAF", +M.stE.co2.toFixed(2), "#16a34a"], ["Шил 0 %", +(E0 * GAS / 1000 + PROC).toFixed(2), "#f59e0b"], ["Шил 90 %", +(E0 * (1 - SAVE * 90) * GAS / 1000 + PROC * 0.1).toFixed(2), "#0ea5e9"]]); return; }
    X.bars(null); X.chartCfg({ x: "Цуллетын хувь, %", y: "Хайлуулах эрчим хүч, ГЖ/т шил", type: "scatter", fit: true, xr: [0, 100], series: [{ n: "Хэмжилт", c: "#dc2626" }], lines: [] });
    X.plotSet(0, runs.map((g) => [g.c, +g.E.toFixed(3)]));
  }
  const ready = () => { if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү"); return false; } return true; };
  const ACT = {
    sort() { if (!ready()) return; nSort++; batch = { M: sortModel(), cnt: [0, 0, 0, 0], n: 0 }; crushed = 0; heap.scale.setScalar(0.01); X.note("Анимацид CSP хэсгийг (саарал/цагаан) харагдахуйц болгохын тулд бодит ≈ 0.25 %-иас олон (≈ 7 %) харуулав; үр дүнг массын балансаар тооцно"); st = "sort"; Tm = 0; dur = quick() ? 5 : 14; spawnA = 0; },
    crush() { if (!ready()) return; if (!batch?.res) { X.note("Эхлээд цуллетыг өнгөөр ялгаж CSP-г зайлуул — бохирдолтой цуллетыг бутлахад керамик жижгэрч илрүүлэх боломжгүй болно", true); return; } st = "crush"; Tm = 0; dur = quick() ? 2 : 5; },
    melt() { if (!ready()) return; const c = +p.cul; if (c > 0 && crushed <= 0) { X.note("Цуллет бэлэн биш: «Цуллет ялгах» → «Бутлах» (эсвэл цуллетын хувийг 0 болго)", true); return; } st = "melt"; Tm = 0; dur = quick() ? 3 : 8; blanket.visible = true; },
    al() { if (!ready()) return; st = "al"; Tm = 0; dur = quick() ? 4 : 10; cans.forEach((c) => { c.visible = true; c.scale.set(1, 1, 1); }); ings.forEach((m) => (m.visible = false)); },
  };
  function finish() {
    const was = st; st = "idle";
    if (was === "sort") { const R0 = batch.M; batch.res = R0; X.step(0); if (R0.cspFlint <= 20) X.step(1);
      X.row(["Ялгалт", `S = ${nf(+p.sens, 2)}, ${p.q} т/ц${R0.two ? ", 2 шат" : ""}`, `CSP илрүүлэлт ${nf(R0.pd * 100, 1)} %`, `${nf(R0.cspFlint, 0)} г/т`, `цэвэр ${R0.pur.map((v) => nf(v, 1)).join("/")} %`]);
      X.result(`Оптик ялгалт (мэдрэмж ${nf(+p.sens, 2)}): CSP илрүүлэлт <b>${nf(R0.pd * 100, 1)} %</b>, тунгалаг цуллет дахь CSP <b>${nf(R0.cspFlint, 0)} г/т</b> ${R0.cspFlint <= 20 ? "— ≤ 20 г/т шаардлагыг хангав" : "— 20 г/т-ээс их: шилэнд «чулуу» согог үүснэ, мэдрэмжийг өсгө эсвэл давхар ялга"}. ` +
        `Өнгөний цэвэр байдал тунгалаг/хүрэн/ногоон: ${R0.pur.map((v) => nf(v, 1)).join(" / ")} %; сайн шил хаягдалд ${nf(R0.loss, 1)} %. Тунгалаг цуллет дахь өнгөт шил <b>${nf(R0.colFlint, 2)} %</b> ${R0.colFlint <= 0.5 ? "(≤ 0.5 % — тунгалаг шилэнд тохирно)" : "— 0.5 %-иас их: тунгалаг шил өнгө орно, ачааллыг бууруул"}.` + (R0.cspFlint > 20 && !R0.two ? " Нэг шаттай ялгалтаар 20 г/т-д хүрэхэд хэцүү — «Хоёр шаттай ялгалт»-ыг туршаад үз." : "")); }
    if (was === "crush") { crushed = 1; X.step(2); X.note("Цуллет ≤ 15 мм болж бутлагдав — шихтэд нэмэхэд бэлэн"); }
    if (was === "melt") { const c = +p.cul, g = furnace(c, 900 + c * 7 + runs.length); runs = runs.filter((q) => q.c !== c); runs.push(g); runs.sort((a, b) => a.c - b.c); blanket.visible = false;
      X.row(["Зуух 24 ц", `${c} % цуллет`, `${nf(g.E, 2)} ГЖ/т`, `${nf(g.co2 * 1000, 0)} кг CO₂/т`, `түүхий эд ${nf(g.raw, 2)} т/т · чулуу ${nf(g.stones, 2)}/кг`]);
      X.step(3); if (runs.length >= 3) X.step(4);
      let fit = null; if (runs.length >= 2) { const n = runs.length, sx = sum(runs.map((q) => q.c)), sy = sum(runs.map((q) => q.E)), sxx = sum(runs.map((q) => q.c * q.c)), sxy = sum(runs.map((q) => q.c * q.E)), d = n * sxx - sx * sx; if (d > 0) { const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n; fit = { a, b }; } }
      X.result(`${c} % цуллеттай: хайлуулах энерги <b>${nf(g.E, 2)} ГЖ/т</b>, CO₂ <b>${nf(g.co2 * 1000, 0)} кг/т</b> (шаталт ${nf(g.E * GAS, 0)} + карбонатаас ${nf(PROC * (1 - c / 100) * 1000, 0)}), ${nf(g.raw, 2)} т түүхий эд/т шил.` +
        (fit ? ` Шугаман регресс: E = ${nf(fit.b, 3)} ${fit.a < 0 ? "−" : "+"} ${nf(Math.abs(fit.a) * 10, 3)}·(c/10) → <b>10 % цуллет тутамд ${nf(-fit.a * 10 / fit.b * 100, 2)} % хэмнэлт</b> (ном зүйд 2.5–3 %).` : " Өөр цуллетын хувиар дахин ажиллуулж хамаарлыг байгуул.") +
        (g.stones > 0.05 ? ` Анхаар: цуллет дахь CSP-ээс шилэнд хайлаагүй «чулуу» ≈ ${nf(g.stones, 2)}/кг — бүтээгдэхүүн голно.` : "")); }
    if (was === "al") { const r = rng(4242 + Math.round(ef() * 100)), M = MET(), meas = M.alS.E * 0.42 * (1 + 0.04 * gss(r)), yld = 92 + 2 * gss(r); alRes = { meas, yld };
      X.row(["Al хайлуулалт", "UBC, 740 °C", `${nf(meas, 2)} ГЖ/т (зуух)`, `гарц ${nf(yld, 1)} %`, `${nf((1 - M.alS.E / M.alP.E) * 100, 1)} % хэмнэлт`]); X.step(5); if (runs.length) X.step(6);
      X.result(`Хөнгөн цагаан лаазыг хайлуулахад зуухны түлш ${nf(meas, 2)} ГЖ/т (бүх шат дамжлагатай ≈ ${nf(M.alS.E, 1)} ГЖ/т), металлын гарц ${nf(yld, 1)} % (лак шатаж, исэл/хог үүснэ). Анхдагч Al (боксит → глинозем → Холл–Эру электролиз, ≈ 14.5 МВт·ц/т) ≈ ${M.alP.E} ГЖ/т тул <b>${nf((1 - M.alS.E / M.alP.E) * 100, 1)} % энерги</b>, CO₂ ${nf(M.alP.co2, 1)} → ${nf(M.alS.co2, 2)} т/т хэмнэнэ (сүлжээ ${nf(ef(), 2)} т/МВт·ц). Ган: EAF ${M.stE.E} vs BF-BOF ${M.stB.E} ГЖ/т, CO₂ ${nf(M.stE.co2, 2)} vs ${nf(M.stB.co2, 2)} т/т.`); }
    drawBoard(); chart(); X.sync();
  }
  let Q = []; // дараалалд орсон үйлдлүүд
  const I = {
    title: "Шил, металл дахин боловсруулах: цуллет ялгах, хайлуулах энерги",
    goal: "Шилний хэлтэрхийг (цуллет) <b>өнгөөр ялгаж</b>, керамик, чулуу, шаазан (CSP) бохирдлыг илрүүлэх; бутлаад шихтэд нэмэхэд <b>хайлуулах энерги, CO₂</b> хэрхэн буурахыг (≈ 2.5–3 % / 10 % цуллет) хэмжих; хөнгөн цагааныг дахин хайлуулах (≈ 95 % хэмнэлт), гангийн EAF ба домен–конвертерийн замыг харьцуулах.",
    kit: ["Чичиргээт тэжээгч, тууз", "Оптик өнгө/CSP ялгагч (LED, камер, агаарын хошуу)", "Булт бутлуур", "Регенератив шил хайлуулах зуух (загвар), хийн тоолуур", "Тигель зуух, гулдмайн хэв, хуучин Al лааз", "Халуунд тэсвэртэй хувцас, нүүрний хаалт"],
    theory: "<b>Цуллет</b>: хайлах урвалгүй (Na₂CO₃ + SiO₂ → Na₂SiO₃ + CO₂ шингээх дулаан шаардлагагүй), хайлах температур бага тул эрчим хүч ≈ <b>2.5–3 % / 10 % цуллет</b> хэмнэнэ: E(c) ≈ E₀(1 − 0.0027c). 1 т цуллет ≈ 1.2 т түүхий эдийг орлож, карбонатын ≈ 0.2 т CO₂-г бууруулна.<br>" +
      "<b>CSP</b> (керамик, чулуу, шаазан) 1500 °C-д хайлдаггүй — шилэнд «чулуу» согог үүсгэнэ; цуллетын шаардлага ихэвчлэн ≤ 20 г/т. Оптик ялгагч гэрэл нэвтрүүлэлтээр тунгалаг бус хэсгийг илрүүлнэ; мэдрэмж ↑ → илрүүлэлт ↑, гэхдээ сайн шил хаягдах нь ↑. Нэг шатны илрүүлэлт η₁ ≈ 90–98 % тул ≈ 2500 г/т-ээс 20 г/т хүрэхэд ихэвчлэн <b>хоёр шаттай</b> ялгана: η = 1 − (1 − η₁)²; C<sub>гарах</sub> ≈ C<sub>орох</sub>(1 − η)/(тунгалаг шилний хувь).<br>" +
      "<b>Хөнгөн цагаан</b>: анхдагч ≈ 150–170 ГЖ/т (электролиз ≈ 14–15 МВт·ц/т), дахин хайлуулах ≈ 5–8 ГЖ/т → ≈ 95 % хэмнэлт. <b>Ган</b>: BF-BOF ≈ 20–23 ГЖ/т, ≈ 2.1 т CO₂/т; EAF (100 % хаягдал) ≈ 400–500 кВт·ц/т, CO₂ ≈ 0.45·EF + 0.1 т/т (EF — сүлжээний ялгарлын коэффициент).",
    safety: "Хайлмал шил (1500 °C), хөнгөн цагаан (740 °C) — хамгаалалтын хувцас, нүүрний хаалт. <b>Чийгтэй лаазыг хайлмалд хийвэл уурын тэсрэлт</b> болно — урьдчилан халааж хатаа. Шилний хэлтэрхий — зүсэлтэд тэсвэртэй бээлий; бутлуурын тоос (цахиур) — FFP3 маск.",
    steps: ["Мэдрэмж, ачааллыг сонгож цуллетыг өнгөөр ялга", "Тунгалаг цуллет дахь CSP ≤ 20 г/т болтол тохиргоог сайжруул (мэдрэмж, ачаалал, 2 шат)", "Цуллетыг бутла (≤ 15 мм)", "Цуллетын хувийг сонгож зуухыг ажиллуул (24 ц), энерги, CO₂-г бүртгэ", "3+ цуллетын хувиар E(c) муруй байгуулж 10 % тутмын хэмнэлтийг тооцоол", "Хөнгөн цагаан лаазыг дахин хайлуулж энергийг анхдагч Al-тай харьцуул", "Ган EAF ба BF-BOF-ийг харьцуулж дүгнэ"],
    params: [
      { k: "sens", n: "CSP илрүүлэх мэдрэмж", min: 0.5, max: 0.99, step: 0.01, v: 0.85 },
      { k: "q", n: "Ялгагчийн ачаалал", u: "т/ц", min: 4, max: 20, step: 2, v: 10 },
      { k: "csp", n: "Түүхий цуллет дахь CSP", u: "г/т", min: 500, max: 6000, step: 250, v: 2500 },
      { k: "dbl", n: "Хоёр шаттай ялгалт (давтан ялгах)", bool: true, v: false },
      { k: "cul", n: "Шихт дэх цуллет", u: "%", min: 0, max: 90, step: 10, v: 50 },
      { k: "ef", n: "Сүлжээний ялгарлын коэф.", u: "т CO₂/МВт·ц", min: 0.05, max: 1.2, step: 0.05, v: 1.0 },
      { k: "ch", n: "График", opts: [["glass", "Шил: энерги – цуллет %"], ["met", "Эрчим хүч (баар)"], ["co2", "CO₂ (баар)"]], v: "glass" },
      { k: "quick", n: "Хурдан хөдөлгөөнт дүрс", bool: true, v: true },
    ],
    actions: [{ k: "sort", n: "Цуллет ялгах", pri: true }, { k: "crush", n: "Бутлах" }, { k: "melt", n: "Зуух ажиллуулах (24 ц)", pri: true }, { k: "al", n: "Al лааз хайлуулах", pri: true }],
    chart: { x: "Цуллетын хувь, %", y: "Хайлуулах эрчим хүч, ГЖ/т шил", type: "scatter", fit: true, xr: [0, 100], series: [{ n: "Хэмжилт", c: "#dc2626" }] },
    cols: ["Үйлдэл", "Нөхцөл", "Хэмжилт 1", "Хэмжилт 2", "Тайлбар"],
    view: { pos: [0.2, 8.4, 16.8], target: [0.2, 1.3, -0.4] },
    reset() { Q = []; act.forEach((it) => { free.push(it.i); putI(im, it.i, 0, -50, 0, 0, 0, 0, 0, 0); }); act = []; im.instanceMatrix.needsUpdate = true; st = "idle"; batch = null; crushed = 0; runs = []; alRes = null; binF.forEach((f) => (f.scale.y = 0.001)); heap.scale.setScalar(0.01); blanket.visible = false;
      cans.forEach((c) => { c.visible = true; c.scale.set(1, 1, 1); }); ings.forEach((m) => (m.visible = false)); alM.emissiveIntensity = 0; flM.opacity = 0.5; scrSet(fScr, ["1520 °C"]); drawBoard(); chart(); X.result(null); },
    onParam(k) { if (k === "ch") chart(); if (k === "ef") { drawBoard(); chart(); } if ((k === "sens" || k === "q" || k === "csp" || k === "dbl") && batch?.res) X.note("Шинэ тохиргоогоор дахин «Цуллет ялгах» хэрэгтэй"); },
    onAction(k) { if (st !== "idle") { queue(X, Q, k); return; } ACT[k]?.(); },
    tick(dt0) {
      const dt = Math.min(dt0, 0.05);
      flames.forEach((f, i) => { const s = 0.85 + 0.15 * Math.sin(Tm * 17 + i * 2); f.scale.set(1, s, 1); }); glowM.color.copy(st === "melt" ? GLH : GLL);
      if (st === "idle" && !act.length) { if (Q.length) { const k = Q.shift(); ACT[k]?.(); } return; }
      Tm += dt; const k = dur ? Math.min(1, Tm / dur) : 1;
      if (st === "sort" || act.length) { B.move(2.6 * dt); ledM.opacity = 0.5; if (st === "sort" && Tm < dur - 0.6) { spawnA += dt * (6 + +p.q * 0.6); while (spawnA >= 1) { spawnA -= 1; spawn(); } }
        let j = 0; for (const it of act) { upd(it, dt); if (it.gone) { free.push(it.i); putI(im, it.i, 0, -50, 0, 0, 0, 0, 0, 0); } else { act[j++] = it; putI(im, it.i, it.x, it.y, it.z, it.ry, it.ry * 0.7, it.k, it.k * 0.7, it.k); } } act.length = j; im.instanceMatrix.needsUpdate = true;
        if (batch) { const tot = sum(batch.cnt) || 1; binF.forEach((f, i) => (f.scale.y = Math.max(0.001, Math.min(0.6, 0.6 * Math.sqrt(batch.cnt[i] / 60))))); }
        if (st === "sort" && Tm >= dur && !act.length) { ledM.opacity = 0; finish(); } return; }
      if (st === "crush") { rolls.forEach((r, i) => (r.rotation.y += dt * (i ? -10 : 10))); heap.scale.setScalar(Math.max(0.01, k)); if (k >= 1) finish(); }
      else if (st === "melt") { const c = +p.cul; blanket.position.x = FX - 1.8 + 0.6 * ((Tm * 0.5) % 1); flM.opacity = 0.75; scrSet(fScr, [`${nf(1520 + 15 * Math.sin(Tm), 0)} °C · ${nf(24 * k, 0)} ц`]); if (k >= 1) { flM.opacity = 0.5; scrSet(fScr, ["1520 °C"]); finish(); } }
      else if (st === "al") { alM.emissiveIntensity = 0.3 + 0.9 * smo(k * 2); cans.forEach((c, i) => { const t = clamp(k * 3 - i * 0.2, 0, 1); c.scale.set(1, Math.max(0.05, 1 - t), 1); if (t >= 1) c.visible = false; });
        ings.forEach((m, i) => { m.visible = k > 0.6 + i * 0.1; }); ingM.emissiveIntensity = k < 0.95 ? 1.2 * (1 - k) + 0.2 : 0; if (k >= 1) { alM.emissiveIntensity = 0.25; finish(); } }
    },
    read() {
      const M = batch?.res, g = runs[runs.length - 1], c = +p.cul, Mt = MET();
      return [["CSP илрүүлэлт / сайн шил алдагдал", M ? `${nf(M.pd * 100, 1)} / ${nf(M.loss, 2)}` : "—", "%"], ["CSP тунгалаг цуллетад", M ? nf(M.cspFlint, 0) : "—", "г/т"], ["Цуллет бутлагдсан", crushed ? "тийм" : "үгүй"],
        ["Шил: E (онол, " + c + " %)", nf(E0 * (1 - SAVE * c), 2), "ГЖ/т"], ["Шил: сүүлийн хэмжилт", g ? `${nf(g.E, 2)} (${g.c} %)` : "—", "ГЖ/т"], ["Шил CO₂ (онол)", nf((E0 * (1 - SAVE * c) * GAS / 1000 + PROC * (1 - c / 100)) * 1000, 0), "кг/т"],
        ["Al дахин / анхдагч", `${nf(Mt.alS.E, 1)} / ${Mt.alP.E}`, "ГЖ/т"], ["Ган EAF CO₂", nf(Mt.stE.co2, 2), "т/т"]];
    },
    busy: () => st !== "idle" || act.length > 0,
    snap: () => ({ runs: runs.map((g) => ({ c: g.c, E: g.E, co2: g.co2, stones: g.stones, raw: g.raw })), sorted: batch?.res ? { s: +p.sens, q: +p.q, csp: +p.csp } : null, crushed, alRes, nSort }),
    load(s) { if (!s) return; st = "idle"; runs = s.runs || []; crushed = s.crushed || 0; nSort = s.nSort || 0; alRes = s.alRes || null; batch = s.sorted ? { M: sortModel(), cnt: [0, 0, 0, 0] } : null; if (batch) batch.res = batch.M; heap.scale.setScalar(crushed ? 1 : 0.01); drawBoard(); chart(); },
    dispose() { res.dispose(); },
  };
  return I;
};

/* ======================= бүртгэл ======================= */
const ORDER = ["char", "sort", "plastic", "paper", "glass"];
SG.sim("waste", (X, mode) => (W[mode] || W[ORDER.find((k) => W[k])])(X));
})();
