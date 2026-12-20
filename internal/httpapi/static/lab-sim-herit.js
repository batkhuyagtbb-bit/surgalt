/* surgalt.mn — лабораторийн хөдөлгүүр «herit»: соёлын биет өвийн хадгалалт, хамгаалалтын технологи (их сургуулийн археологи,
   консерваци-сэргээн засварлалын хөтөлбөрийн түвшин). Бүх олдвор процедураар үүссэн, ерөнхий хэв шинжийн ЗОХИОМОЛ загвар —
   тодорхой музейн үзмэрийг хуулаагүй; норматив тоонууд нь «сургалтын утга».
   sfm     — ойрын зайн эргэдэг тавцант фотограмметр (SfM–MVS): цагираг, алхам, f, N, зай → оройн бүрхэлт (өнцөг < 60°, кадр, далдлалт,
             CoC-ийн тодрол), дараалсан зургийн давхцал, DoF (гиперфокал), дифракц 2.44λN, GSD, Фрейзерийн σ = q·S·σ_xy/√k, масштабын
             шугам, текселийн хэмжээ, торыг хөнгөлөх (хөвчийн сагитта + хээний алдагдал) → RMS хазайлт
   restore — хагарсан ваарны 8–14 хэлтэрхий (seeded Вороной хагарал): амсрын диаграмм, 3 цэгийн тойрог R = abc/4K, EVE, хэлтэрхийг
             тэнхлэг дээр байршуулах (ирмэгийн RMS тулгалт, snap), ирмэгийн хайлтын муруй, ялгагдах нөхөөс, Паппусын эзлэхүүн
   find    — RTI (хөдлөх гэрэл, хагас бөмбөрцөг): heightmap → normal шейдер, Ламберт + Блинн, specular enhancement, нормалийн зураглал,
             ховилын тодрол C ≈ tanβ·cot(el)·|sin Δφ|, ул мөр тэмдэглэх; морфометр (3 давталт, CV), хэв шинжийн шийдвэрийн мод
   mater   — дендрохронологи (цагиргийн өргөн, Холлштейн/Бейли–Пилчер стандартчилал, r, t = r√(n−2)/√(1−r²), Gleichläufigkeit), Карстений
             хоолой (EN 16302: шингээлт ~ √t, мл/(см²·мин½)), металлыг соронз ба % IACS-ээр эвдэлгүй ялгах (δ = 503/√(fσμ_r), lift-off)
   decay   — түргэвчилсэн хөгшрүүлэлт: ксенон гэрэл ба Blue Wool (ISO 105-B02, ΔE*ab, саарал шатлал 4), давсны талсжилт (EN 12370,
             Na₂SO₄ 14 %, массын өөрчлөлт), хүрлийн өвчний RH босго (CuCl → Cu₂(OH)₃Cl), Оддийн сорил (Ag/Cu/Pb, P/T/U)
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (олдворыг мм-ээр загварчилж 0.01-ээр масштаблана). Кадр бүрд геометр,
   материал үүсгэхгүй; канвас ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32 (snap()-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const numK = (t, d) => { for (const k in d) if (typeof d[k] === "number") t[k] = fin(+t[k], d[k]); else if (typeof d[k] === "boolean") t[k] = !!t[k]; return t; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const LOW = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, hex, o = {}) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, side: T.DoubleSide, depthWrite: o.op == null, toneMapped: false, map: o.map || null });
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh && !m.material.isShaderMaterial) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const drawKey = (scr, k) => (scr._k === k ? false : ((scr._k = k), true));
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const seedOf = (v) => (clamp(Math.round(fin(+v, 1)), 1, 2 ** 31 - 1)) >>> 0;
// seed-тэй 2D утгын шуугиан [0, 1]
function vnoise(seed) {
  const h = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed | 0, 2246822519); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
}
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _v = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UP = T ? new T.Vector3(0, 1, 0) : null;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
// txt: текст канвасаас хэтрэхгүй — maxWidth (o.mw эсвэл канвасын хүрээ) хүртэл шахна
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); const a = o.a || "left", W = (c.canvas && c.canvas.width) || 4096; c.textAlign = a; c.textBaseline = o.b || "middle";
  const mw = Math.max(8, Math.min(o.mw || 1e9, a === "left" ? W - x - 6 : a === "right" ? x - 6 : 2 * Math.min(x, W - x) - 6));
  if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y, mw); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y, mw); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, bg}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of (o.yt || ticks(ya, yb, o.ny || 4))) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of (o.xt || ticks(xa, xb, o.nx || 5))) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(o.xf ? o.xf(v) : String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (s.fill) { c.fillStyle = s.fill; c.fillRect(sx(s.fill0), Y0, sx(s.fill1) - sx(s.fill0), ph); continue; }
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let on = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || !Number.isFinite(p[0])) { on = false; continue; } const X1 = sx(p[0]), Y1 = sy(p[1]); if (on) c.lineTo(X1, Y1); else c.moveTo(X1, Y1); on = true; } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.95, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: o.bg || "#ffffff" });
  }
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
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#57534e", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#78716c", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#57534e"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// y∈[0,1] геометртэй мешийг a → b хооронд байрлуулна (босоо цилиндр)
function seg(m, a, b) { _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _v.length() || 1e-6; m.position.set(a[0], a[1], a[2]); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _v.divideScalar(len)); return m; }
const rodGeo = (r, s0 = 10) => { const g = new T.CylinderGeometry(r, r, 1, s0, 1); g.translate(0, 0.5, 0); return g; };
// хэрчмүүдийн шугам (урьдчилан нөөцөлсөн): set([[a, b], …])
function segLines(X, hex, cap, op = 0.9) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(cap * 6), at = new T.BufferAttribute(pos, 3);
  at.setUsage(T.DynamicDrawUsage); geo.setAttribute("position", at); geo.setDrawRange(0, 0);
  const line = new T.LineSegments(geo, new T.LineBasicMaterial({ color: X.col(hex), transparent: true, opacity: op })); line.frustumCulled = false;
  return { line, pos, at, n: 0, set(list) { let k = 0; for (const [a, b] of list.slice(0, cap)) { pos[k++] = a[0]; pos[k++] = a[1]; pos[k++] = a[2]; pos[k++] = b[0]; pos[k++] = b[1]; pos[k++] = b[2]; } at.needsUpdate = true; geo.setDrawRange(0, k / 3); this.n = k / 6; } };
}
// жижиг тойргийн гурвалжин: (x1,y1),(x2,y2),(x3,y3) → {r, cx, cy} (R = abc / 4K)
function circ3(a, b, c) {
  const A = Math.hypot(b[0] - c[0], b[1] - c[1]), B = Math.hypot(a[0] - c[0], a[1] - c[1]), C = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const K = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; if (K < 1e-9) return null;
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), s1 = a[0] ** 2 + a[1] ** 2, s2 = b[0] ** 2 + b[1] ** 2, s3 = c[0] ** 2 + c[1] ** 2;
  return { r: A * B * C / (4 * K), cx: (s1 * (b[1] - c[1]) + s2 * (c[1] - a[1]) + s3 * (a[1] - b[1])) / d, cy: (s1 * (c[0] - b[0]) + s2 * (a[0] - c[0]) + s3 * (b[0] - a[0])) / d };
}
// хүснэгтээр шугаман интерполяц [[x, y], …] (x өсөх)
function tab(tb, x) { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const a = tb[i - 1], b = tb[i]; return lerp(a[1], b[1], (x - a[0]) / ((b[0] - a[0]) || 1)); } return tb[tb.length - 1][1]; }
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
// хамтрагчийн массивыг шүүх: уртыг хязгаарлаж, элемент бүрийг f-ээр цэвэрлэнэ
const arrOf = (v, max, f) => (Array.isArray(v) ? v.slice(0, max).map(f) : []);

const M = {};

/* ======================= sfm — эргэдэг тавцант ойрын зайн фотограмметр ======================= */
M.sfm = (X) => {
  const P = X.p;
  // 24 МП бүтэн кадр: 36×24 мм, 6000×4000 пикс → пикселийн алхам 6 мкм; CoC = 0.03 мм (бүтэн кадрын стандарт, MVS ½ нягтралд ≈ 2.5 пикс)
  const PITCH = 0.006, SW = 18, SH = 12, COC = 0.03, LAM = 0.00055, NA = 64, NP = 60, TTR = 150;
  const OBJ = {
    vase: { n: "Шавар ваар (сийлбэр хээтэй, ~22 см) — зохиомол", s: "Ваар", H: 220, prof: [[0, 45], [10, 48], [40, 70], [90, 82], [130, 74], [165, 40], [190, 34], [205, 40], [215, 47], [220, 46]], ez: 1, tex: 0.8, gloss: 0.12, a1: "#b5683f", a2: "#5b3320", det: 0.4, detW: 1.5, kap: 1 / 70, r: 0.85, m: 0 },
    mirror: { n: "Хүрэл толь (ар тал товгор хээтэй, Ø12 см) — зохиомол", s: "Хүрэл толь", H: 16, prof: [[0, 60], [4.4, 60], [5, 55], [5.6, 11], [6.2, 9], [12, 8], [15, 5], [16, 0]], ez: 1, tex: 0.55, gloss: 0.9, a1: "#8a6a3a", a2: "#4f7f68", det: 0.5, detW: 2.0, kap: 1 / 40, r: 0.38, m: 0.55 },
    stele: { n: "Чулуун баримлын хэсэг (боржин, ~25 см) — зохиомол", s: "Чулуун баримал", H: 250, prof: [[0, 55], [60, 62], [120, 58], [150, 47], [175, 52], [220, 48], [242, 28], [250, 0]], ez: 0.72, tex: 1.0, gloss: 0, a1: "#9a958c", a2: "#4b4741", det: 0.8, detW: 2.5, kap: 1 / 50, r: 0.95, m: 0 },
  };
  const ob = () => OBJ[P.obj] || OBJ.vase;
  // ---- 3D орчин: эргэдэг тавцан, арын дэвсгэр, зөөлөн гэрэл, штатив дээрх камер ----
  const TT = [-1.4, 0, 0.6], TTH = 0.3;
  const base = X.cyl(1.7, 1.8, 0.16, "#292524", { m: 0.3, r: 0.5 }); X.add(base, TT[0], 0, TT[2]);
  const spin = new T.Group(); X.add(spin, TT[0], 0.16, TT[2]);
  const [tcv, tc] = canvas(512, 512); tc.fillStyle = "#1c1917"; tc.fillRect(0, 0, 512, 512); tc.strokeStyle = "#f5f5f4";
  for (let i = 0; i < 360; i += 5) { const a = i * D2R, r0 = i % 30 ? 236 : 214; tc.lineWidth = i % 30 ? 2 : 4; tc.beginPath(); tc.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); tc.lineTo(256 + Math.cos(a) * 252, 256 + Math.sin(a) * 252); tc.stroke(); }
  for (let i = 0; i < 360; i += 30) txt(tc, String(i), 256 + Math.cos(i * D2R) * 192, 256 + Math.sin(i * D2R) * 192, { f: F(22, 800), c: "#e7e5e4", a: "center" });
  const disc = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 0.12, 64), [own(X, "#292524", { r: 0.5 }), own(X, "#ffffff", { r: 0.7, map: ctex(tcv) }), own(X, "#292524")]); disc.position.y = 0.06; spin.add(disc);
  X.tag(disc, "Эргэдэг тавцан (5°-ийн хуваарьтай): камер хөдлөхгүй, олдвор эргэнэ");
  const hold = new T.Group(); hold.position.y = 0.12; spin.add(hold);
  const flipG = new T.Group(); hold.add(flipG);
  const artM = own(X, "#ffffff", { vc: true, r: 0.8 }); let art = null;
  // масштабын шугам: 100.00 мм, хар–цагаан кодтой бай
  const [scv, sc] = canvas(512, 64); sc.fillStyle = "#ffffff"; sc.fillRect(0, 0, 512, 64); for (let i = 0; i < 10; i++) { sc.fillStyle = i % 2 ? "#ffffff" : "#111827"; sc.fillRect(i * 51.2, 20, 51.2, 24); }
  [16, 496].forEach((x) => { sc.fillStyle = "#111827"; sc.beginPath(); sc.arc(x, 32, 14, 0, TAU); sc.fill(); sc.fillStyle = "#ffffff"; sc.beginPath(); sc.arc(x, 32, 6, 0, TAU); sc.fill(); });
  const sbM = own(X, "#ffffff", { r: 0.6, map: ctex(scv) }), bars = [];
  [[1.15, 0.9, 0.6], [-1.15, -0.9, 2.2]].forEach(([x, z, ry]) => { const b = new T.Mesh(new T.BoxGeometry(1.0, 0.02, 0.12), sbM); b.position.set(x, 0.13, z); b.rotation.y = ry; spin.add(b); bars.push(b); X.tag(b, "Масштабын шугам: баталгаат урт 100.00 ± 0.01 мм (кодтой бай)"); });
  // арын дэвсгэр
  const [bcv, bc] = canvas(512, 512);
  const bgM = own(X, "#ffffff", { r: 0.95, map: ctex(bcv), side: true });
  const bgP = new T.Mesh(new T.PlaneGeometry(7, 5.5), bgM); X.add(bgP, TT[0], 2.75, TT[2] - 3.0);
  const flM = own(X, "#f8fafc", { r: 0.95 }); const flP = new T.Mesh(new T.PlaneGeometry(7, 3.4), flM); flP.rotation.x = -Math.PI / 2; X.add(flP, TT[0], 0.01, TT[2] - 1.3);
  X.tag(bgP, "Арын дэвсгэр: жигд (цагаан) бол олдвор дээрх цэгүүд л тулгагдана");
  function drawBg() {
    bc.fillStyle = "#f8fafc"; bc.fillRect(0, 0, 512, 512);
    if (P.bg !== "box") { const r = rng(77); for (let i = 0; i < 60; i++) { bc.fillStyle = ["#1e3a8a", "#b91c1c", "#ca8a04", "#15803d", "#111827"][i % 5]; const x = r() * 512, y = r() * 512, s = 10 + r() * 40; if (i % 2) bc.fillRect(x, y, s, s * 0.6); else { bc.beginPath(); bc.arc(x, y, s / 2, 0, TAU); bc.fill(); } } txt(bc, "ПОСТЕР · ТАВИУР · ХАНА", 256, 470, { f: F(30, 800), c: "#334155", a: "center" }); }
    bgM.map.needsUpdate = true;
  }
  const softM = own(X, "#ffffff", { e: "#ffffff", ei: 0.6, r: 0.9 });
  [-1, 1].forEach((s) => { const sb = X.rbox(0.22, 2.6, 2.0, 0.05, "#1f2937", { r: 0.6 }); sb.rotation.y = s * 0.5; X.add(sb, TT[0] + s * 3.3, 1.0, TT[2] + 0.4, s * 0.5);
    const face = new T.Mesh(new T.PlaneGeometry(1.8, 2.4), softM); face.position.set(TT[0] + s * 3.17, 2.3, TT[2] + 0.48); face.rotation.y = -s * Math.PI / 2 + s * 0.5; X.g.add(face);
    const st = X.cyl(0.05, 0.05, 1.0, "#78716c", { m: 0.6 }); X.add(st, TT[0] + s * 3.3, 0, TT[2] + 0.4); X.tag(sb, "Зөөлөн гэрлийн хайрцаг (5600 K, туйлшруулагч хальстай)"); });
  // штатив ба камер (дэлхийн координат; шалны түвшин ≈ −9 дм)
  const camG = new T.Group(); X.g.add(camG);
  const body = X.rbox(0.9, 0.62, 0.5, 0.06, "#111827", { r: 0.5 }); body.position.set(0, -0.31, -0.1); camG.add(body);
  const lens = X.cyl(0.2, 0.22, 0.7, "#1f2937", { m: 0.4, r: 0.4 }); lens.rotation.x = Math.PI / 2; lens.position.set(0, 0, 0.15); camG.add(lens);
  const polF = X.cyl(0.23, 0.23, 0.06, "#64748b", { m: 0.5, op: 0.6 }); polF.rotation.x = Math.PI / 2; polF.position.set(0, 0, 0.86); camG.add(polF);
  X.tag(body, "Толин тусгалгүй камер: 24 МП бүтэн кадр (36×24 мм, пиксел 6 мкм), RAW, гараар фокус, алсын удирдлага");
  const legM = X.mat("#57534e", { m: 0.5, r: 0.4 }), legs = [0, 1, 2, 3].map(() => { const m = new T.Mesh(rodGeo(0.045, 8), legM); X.g.add(m); return m; });
  const frM = new T.LineBasicMaterial({ color: X.col("#0ea5e9"), transparent: true, opacity: 0.7 }), frG = new T.BufferGeometry(), frP = new Float32Array(8 * 6);
  frG.setAttribute("position", new T.BufferAttribute(frP, 3)); const frL = new T.LineSegments(frG, frM); frL.frustumCulled = false; X.g.add(frL);
  // камерын байрлалын тэмдэг (олдворын координатад, тавцантай хамт эргэнэ)
  const MK = 640, mkI = new T.InstancedMesh(new T.ConeGeometry(0.07, 0.2, 6), own(X, "#ffffff", { r: 0.5 }), MK); mkI.instanceMatrix.setUsage(T.DynamicDrawUsage); mkI.count = 0; flipG.add(mkI);
  const bd = board(X, 5.6, 3.3, { px: 1100, y: 0.9 }); X.add(bd.g, 5.3, 0, -2.5, -0.22); X.tag(bd.g, "Төслийн самбар: DoF, бүрхэлтийн гистограмм, боловсруулалтын тайлан");
  const lbl = X.label("", [TT[0], 4.6, TT[2]], { cls: "big" });

  // ---- олдворын геометр (мм, y дээш, суурийн төв эх) ----
  let O = null, NV = 0, pos = null, nrm = null, colA = null, alb = null, wA = null, K = null, Rtab = null, Rmax = 0, area = 0, cur = null, prv = null;
  const cLin = ["#dc2626", "#f97316", "#facc15", "#84cc16", "#16a34a", "#0f766e"].map((h) => X.col(h));
  function deco(o, th, y, r, nz) {
    if (o === OBJ.vase) return -0.4 * Math.exp(-(((y - (132 + 5 * Math.sin(8 * th))) / 1.6) ** 2)) - 0.35 * Math.exp(-(((y - 100) / 1.2) ** 2)) - 0.35 * Math.exp(-(((y - 160) / 1.2) ** 2)) + 0.6 * (nz(th * 3, y / 25) - 0.5);
    if (o === OBJ.mirror) { if (y < 4.9) return 0.15 * (nz(th * 6, r / 6) - 0.5); const ring = r > 12 && r < 54 ? 0.45 * Math.cos(r * TAU / 7) ** 8 : 0, pet = r > 24 && r < 44 ? 0.4 * Math.max(0, Math.cos(8 * th)) ** 6 : 0; return ring + pet + 0.12 * (nz(th * 9, r / 4) - 0.5); }
    const front = Math.exp(-(((th - Math.PI / 2) / 0.9) ** 2));
    return 0.9 * (nz(th * 10, y / 9) - 0.5) - 0.8 * Math.exp(-(((y - 105) / 2) ** 2)) - 0.7 * front * Math.exp(-(((y - 200) / 3) ** 2)) * Math.max(0, Math.cos(4 * (th - Math.PI / 2))) - 0.6 * (y > 60 && y < 140 ? Math.exp(-(((th - Math.PI / 2 - 0.45) / 0.05) ** 2)) + Math.exp(-(((th - Math.PI / 2 + 0.45) / 0.05) ** 2)) : 0);
  }
  function buildObj() {
    if (art) { flipG.remove(art); art.geometry.dispose(); art = null; }
    O = ob(); const nz = vnoise(S.seed);
    const pts = [[0, 0]]; for (const [y, r] of O.prof) pts.push([r, y]); pts.push([0, O.H]);
    const Ls = [0]; for (let i = 1; i < pts.length; i++) Ls.push(Ls[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const tot = Ls[Ls.length - 1], pr = [];
    for (let k = 0; k < NP; k++) { const s = tot * k / (NP - 1); let i = 1; while (i < pts.length - 1 && Ls[i] < s) i++; const u = (s - Ls[i - 1]) / ((Ls[i] - Ls[i - 1]) || 1); pr.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]); }
    NV = NP * (NA + 1); pos = new Float32Array(NV * 3); colA = new Float32Array(NV * 3); alb = new Float32Array(NV * 3); wA = new Float32Array(NV); K = new Uint16Array(NV); cur = new Uint8Array(NV); prv = new Uint8Array(NV);
    const c1 = X.col(O.a1), c2 = X.col(O.a2);
    for (let k = 0; k < NP; k++) {
      const a = pr[Math.max(0, k - 1)], b = pr[Math.min(NP - 1, k + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1, n2r = ty / tl, n2y = -tx / tl;
      for (let j = 0; j <= NA; j++) {
        const th = (j % NA) / NA * TAU, ct = Math.cos(th), st = Math.sin(th), r = pr[k][0], y = pr[k][1], d = r < 0.5 ? 0 : deco(O, th, y, r, nz), i = k * (NA + 1) + j;
        pos[i * 3] = (r + n2r * d) * ct; pos[i * 3 + 1] = y + n2y * d; pos[i * 3 + 2] = (r + n2r * d) * st * O.ez;
        const u = clamp(0.5 + (nz(th * 4 + 9, y / 30) - 0.5) * 1.4 - d * 0.9, 0, 1); _c.copy(c1).lerp(c2, O === OBJ.mirror ? clamp((nz(th * 3, r / 15 + y) - 0.45) * 2.2, 0, 1) : u * 0.7);
        alb[i * 3] = _c.r; alb[i * 3 + 1] = _c.g; alb[i * 3 + 2] = _c.b;
      }
    }
    const idx = []; for (let k = 0; k < NP - 1; k++) for (let j = 0; j < NA; j++) { const a = k * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(colA, 3)); g.setIndex(idx); g.computeVertexNormals();
    // шугамын ирмэгт нормалийг тэгшлэх (0 ба 2π давхар орой)
    nrm = g.attributes.normal.array;
    for (let k = 0; k < NP; k++) { const a = k * (NA + 1), b = a + NA; for (let q = 0; q < 3; q++) { const m = (nrm[a * 3 + q] + nrm[b * 3 + q]) / 2; nrm[a * 3 + q] = nrm[b * 3 + q] = m; } }
    area = 0; for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
      const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
      const ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; area += ar; wA[a] += ar / 3; wA[b] += ar / 3; wA[c] += ar / 3; }
    for (let i = 0; i < NV; i++) wA[i] /= area;
    Rtab = new Float32Array(Math.ceil(O.H) + 2); Rmax = 0; for (let y = 0; y < Rtab.length; y++) { Rtab[y] = tab(O.prof, Math.min(y, O.H)); Rmax = Math.max(Rmax, Rtab[y]); }
    artM.roughness = O.r; artM.metalness = O.m;
    art = new T.Mesh(g, artM); art.scale.setScalar(0.01); art.castShadow = art.receiveShadow = true; flipG.add(art);
    X.tag(art, O.n);
    flipG.rotation.x = 0; flipG.position.y = 0; paint();
  }
  const Rof = (y) => { const i = y | 0; return i < 0 || i >= Rtab.length - 1 ? 0 : lerp(Rtab[i], Rtab[i + 1], y - i); };
  function paint() {
    const cm = P.cmap && S.cams.length;
    for (let i = 0; i < NV; i++) { let r, g, b; if (cm) { const k = K[i], c = cLin[k >= 10 ? 5 : k >= 6 ? 4 : k >= 3 ? 3 : k]; r = c.r; g = c.g; b = c.b; } else { r = alb[i * 3]; g = alb[i * 3 + 1]; b = alb[i * 3 + 2]; } colA[i * 3] = r; colA[i * 3 + 1] = g; colA[i * 3 + 2] = b; }
    if (art) art.geometry.attributes.color.needsUpdate = true;
  }
  // ---- камерын төлөвлөгөө: цагираг r: e = e₀ + r·Δe, азимут j·алхам; хөмрүүлсэн багц fl = 1 ----
  // өнцгийг 0.01°-ээр квантална — хамтрагчид шахсан snap-аар яг ижил утга очно
  const q2 = (v) => Math.round(v * 100) / 100;
  function plan(fl) { const out = [], n = Math.max(1, Math.round(360 / +P.step)); for (let r = 0; r < +P.rings; r++) { const e = q2(Math.min(85, +P.elev + r * +P.de)); for (let j = 0; j < n; j++) out.push([e, q2(j * 360 / n), fl ? 1 : 0, +P.D, +P.f, +P.N, (fl ? 10 : 0) + r, +P.fo]); } return out; }
  // snap-ын шахалт: ижил [e, fl, D, f, N, цагираг, fo]-тэй дараалсан зургуудыг нэг бүлэгт — [e, fl, D, f, N, r, fo, a₁, a₂, …]
  function camsEnc(list, from = 0) { const out = []; let g = null; for (let i = from; i < list.length; i++) { const c = list[i];
      if (!g || g[0] !== c[0] || g[1] !== c[2] || g[2] !== c[3] || g[3] !== c[4] || g[4] !== c[5] || g[5] !== c[6] || g[6] !== c[7]) { g = [c[0], c[2], c[3], c[4], c[5], c[6], c[7]]; out.push(g); } g.push(c[1]); } return out; }
  function camsDec(z, max, cam) { const out = []; if (!Array.isArray(z)) return out;
    for (let k = 0; k < z.length && k < max && out.length < max; k++) { const g = z[k]; if (!Array.isArray(g) || g.length < 8) continue; for (let i = 7; i < g.length && out.length < max; i++) out.push(cam([g[0], g[i], g[1], g[2], g[3], g[4], g[5], g[6]])); } return out; }
  const cp = [0, 0, 0];
  function camPos(c, out) { const e = c[0] * D2R, a = c[1] * D2R, D = c[3]; out[0] = D * Math.cos(e) * Math.sin(a); out[1] = O.H / 2 + D * Math.sin(e); out[2] = D * Math.cos(e) * Math.cos(a); if (c[2]) { out[1] = O.H - out[1]; out[2] = -out[2]; } return out; }
  function occl(x, y, z, ux, uy, uz, len, fl) {
    const n = 32, st = len / n, R2 = Rmax * Rmax;
    for (let m = 1; m <= n; m++) { const t = st * m, qx = x + ux * t, qy = y + uy * t, qz = z + uz * t, rr = qx * qx + qz * qz;
      if (fl ? qy > O.H + 0.5 : qy < -0.5) { if (rr < TTR * TTR) return true; break; }
      if (rr > R2 && qx * ux + qz * uz > 0) break; if (qy < 0 || qy > O.H) continue;
      const R = Rof(qy) * 0.985; if (qx * qx + (qz / O.ez) ** 2 < R * R) return true; }
    return false;
  }
  // нэг зургийн харагдац: нормалийн өнцөг < 60°, кадр дотор, далдлагдаагүй, нийт бүдгэрэл ≤ CoC → k++
  function processCam(c, idx) {
    camPos(c, cp); const ay = O.H / 2, f = c[4], N = c[5], s = c[3];
    let fx = -cp[0], fy = ay - cp[1], fz = -cp[2]; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let rx = fz, rz = -fx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl; const ux = rz * fy, uy = rx * fz - rz * fx, uz = -rx * fy;
    const sf = s - (c[7] || 0), Kd = f * f / (N * Math.max(1, sf - f)), bdf = 2.44 * LAM * N, reach = 2 * Rmax + O.H;
    const same = idx > 0 && S.cams[idx - 1][6] === c[6]; let pa = 0, ia = 0;
    cur.fill(0);
    for (let i = 0; i < NV; i++) {
      const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2], nx = nrm[i * 3], ny = nrm[i * 3 + 1], nz = nrm[i * 3 + 2];
      const vx = cp[0] - px, vy = cp[1] - py, vz = cp[2] - pz, dist = Math.hypot(vx, vy, vz) || 1;
      if ((nx * vx + ny * vy + nz * vz) / dist < 0.5) continue;
      const d = -(vx * fx + vy * fy + vz * fz); if (d <= f) continue;
      const xs = f * -(vx * rx + vz * rz) / d, ys = f * -(vx * ux + vy * uy + vz * uz) / d; if (Math.abs(xs) > SW || Math.abs(ys) > SH) continue;
      if (occl(px + nx * 0.6, py + ny * 0.6, pz + nz * 0.6, vx / dist, vy / dist, vz / dist, Math.min(dist, reach), c[2])) continue;
      const bt = Math.hypot(Kd * Math.abs(d - sf) / d, bdf), w = wA[i];
      S.st.vis += w;
      if (bt > COC) continue; S.st.sharp += w; S.st.bs += bt * w; cur[i] = 1; if (K[i] < 999) K[i]++;
    }
    if (same) { for (let i = 0; i < NV; i++) if (prv[i]) { pa += wA[i]; if (cur[i]) ia += wA[i]; } if (pa > 0) { S.st.ov += ia / pa; S.st.ovn++; } }
    const t = prv; prv = cur; cur = t;
  }
  function recompute() { K.fill(0); prv.fill(0); S.st = st0(); S.cams.forEach((c, i) => processCam(c, i)); paint(); }
  const st0 = () => ({ vis: 0, sharp: 0, bs: 0, ov: 0, ovn: 0 });
  // ---- оптик ----
  function optics() {
    const f = +P.f, N = +P.N, s = +P.D - +P.fo, c = COC, H = f * f / (N * c) + f, Dn = s * (H - f) / (H + s - 2 * f), Df = s < H ? s * (H - f) / (H - s) : Infinity;
    const gsd = PITCH * (s - f) / f, fill = O.H * f / +P.D / 24, depth = 2 * Rmax * Math.max(1, O.ez), bdf = 2.44 * LAM * N;
    return { f, N, s, H, Dn, Df, dof: Df - Dn, gsd, fill, depth, bdf, bdfPx: bdf / PITCH, n: plan(0).length };
  }
  function cov() { let c3 = 0, c1 = 0, ks = 0; const h = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < NV; i++) { const k = K[i], w = wA[i]; h[k >= 10 ? 5 : k >= 6 ? 4 : k >= 3 ? 3 : k] += w; if (k >= 3) c3 += w; if (k >= 1) { c1 += w; ks += k * w; } } return { c3, c1, kbar: c1 > 0 ? ks / c1 : 0, h }; }
  // ---- боловсруулалт (SfM: тулгалт, багц тэгшитгэл; MVS: нягт тор; текстур) ----
  function process() {
    const o = optics(), cv = cov(), st = S.st, ov = st.ovn ? st.ov / st.ovn : 0, sharp = st.vis > 0 ? st.sharp / st.vis : 0, blurPx = st.sharp > 0 ? st.bs / st.sharp / PITCH : 0;
    const flip = S.cams.some((c) => c[2]), stepMax = +P.step;
    const qT = O.tex * (O.gloss > 0.5 && !P.cpol ? 0.45 : 1);
    let fail = "";
    if (!S.cams.length) fail = "зураг алга";
    else if (P.bg === "wall") fail = "хөдөлгөөнгүй тэмдэгтэй фон: тулгалт фон дээр «камер хөдлөөгүй» гэж нэгдэв — фоныг жигд болго эсвэл маск хэрэглэ";
    else if (ov < 0.6) fail = `дараалсан зургийн давхцал ${nf(ov * 100, 0)} % < 60 %`;
    else if (stepMax > 30) fail = `алхам ${stepMax}° > 30° — онцлог цэгийн тайлбарлагч (SIFT) өнцгийн өөрчлөлтөд тэсвэргүй`;
    else if (qT < 0.4) fail = "гялгар гадаргуу: тусгал зурагт шилжиж тулгалт тасарлаа — хөндлөн туйлшрал хэрэглэ";
    const linkR = +P.rings < 2 || +P.de <= 35, linkF = !flip || +P.elev <= 30;
    const sRep = Math.sqrt(0.28 ** 2 + (0.07 * blurPx) ** 2) / Math.sqrt(Math.min(1, qT));
    const q = (+P.rings >= 3 || flip) ? 0.55 : +P.rings === 2 ? 0.75 : 1.2, Sn = (o.s - o.f) / o.f;
    const sx = q * Sn * sRep * PITCH / Math.sqrt(Math.max(2, cv.kbar)) + 0.004;   // + тавцангийн/линзийн системийн үлдэгдэл (сургалтын)
    const r = rng(S.seed + S.cams.length * 7), sb = P.scale ? [0, 1].map(() => 100 + r.g() * sx * Math.SQRT2) : null;
    const n0 = 2 * area / (2 * o.gsd) ** 2, tex = Math.sqrt(area / ((+P.atlas) ** 2 * 0.7));
    return { o, cv, ov, sharp, blurPx, fail, linkR, linkF, sRep, sx, sb, sbErr: sb ? Math.abs(mean(sb) - 100) : NaN, n0, tex, q, flip };
  }
  // ---- торыг хөнгөлөх: ℓ = √(4A/(√3·n)), e_curv = κℓ²/8, e_det = ½a·(1 − exp(−(ℓ/w)²)) ----
  const tol = () => (P.use === "study" ? 0.03 : 0.1);
  const devOf = (n) => { const l = Math.sqrt(4 * area / (Math.sqrt(3) * n)); return Math.hypot(O.kap * l * l / 8, 0.5 * O.det * (1 - Math.exp(-((l / O.detW) ** 2)))); };
  function nMin() { let a = 3, b = 8; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (devOf(10 ** m) > tol()) a = m; else b = m; } return 10 ** b; }

  /* ---- төлөв ---- */
  let S = null, dirty = true, R0 = null, flash = 0, decN = 0;
  // pid — «Шинэ төсөл» бүрт нэмэгдэнэ (хамтрагчид хоосон төслийг дамжуулна); объект солиход ч хадгалагдана
  const fresh = () => ({ seed: S?.seed || 4242, pid: S?.pid || 0, cams: [], q: [], qi: 0, t: 0, st: st0(), proc: 0, okCov: 0, okOv: 0, okSharp: 0, okScale: 0, okRep: 0, okDec: 0, flipped: 0 });
  const gT = gate(8);
  // tick-д дахин ашиглах буфер (кадр бүр массив, closure үүсгэхгүй)
  const LEG = [[1.1, 0], [-0.55, 0.957], [-0.55, -0.957]], _a3 = [0, 0, 0], _b3 = [0, 0, 0], CN = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const cMkG = X.col("#16a34a"), cMkB = X.col("#2563eb"), cMkP = X.col("#a8a29e");
  let frK = 0;
  function putF(x, y, z) { _v.set(x, y, z).applyMatrix4(camG.matrixWorld); frP[frK++] = _v.x; frP[frK++] = _v.y; frP[frK++] = _v.z; }
  function camVisual(c) {
    const e = c ? c[0] : +P.elev, D = c ? c[3] : +P.D, H = O.H, y = TT[1] + 0.28 + 0.01 * (H / 2 + D * Math.sin(e * D2R)), z = TT[2] + 0.01 * D * Math.cos(e * D2R);
    camG.position.set(TT[0], y, z); _v.set(TT[0], TT[1] + 0.28 + 0.01 * H / 2, TT[2]); camG.lookAt(_v);
    polF.visible = !!P.cpol;
    const fy = -9; _b3[0] = TT[0]; _b3[1] = y - 0.6; _b3[2] = z;
    for (let i = 0; i < 3; i++) { _a3[0] = TT[0] + LEG[i][0]; _a3[1] = fy; _a3[2] = z + LEG[i][1]; seg(legs[i], _a3, _b3); }
    _a3[0] = TT[0]; _a3[1] = y - 0.3; _a3[2] = z; seg(legs[3], _b3, _a3);
    // кадрын хүрээ (frustum) — фокусын хавтгай хүртэл
    const f = c ? c[4] : +P.f, Dd = 0.01 * D, hw = Dd * SW / f, hh = Dd * SH / f; frK = 0;
    camG.updateMatrixWorld();
    for (let i = 0; i < 4; i++) { const a = CN[i], b = CN[(i + 1) % 4]; putF(0, 0, 0.5); putF(a[0] * hw, a[1] * hh, Dd); putF(a[0] * hw, a[1] * hh, Dd); putF(b[0] * hw, b[1] * hh, Dd); }
    frG.attributes.position.needsUpdate = true;
  }
  function putMk(i, c, col) { camPos(c, cp); _v.set(cp[0] * 0.01, cp[1] * 0.01, cp[2] * 0.01); _v2.set(0, O.H / 2 * 0.01, 0).sub(_v).normalize(); _q.setFromUnitVectors(UP, _v2);
    _m4.compose(_v, _q, _v2.set(1, 1, 1)); mkI.setMatrixAt(i, _m4); mkI.setColorAt(i, col); }
  function markers() {
    let i = 0; const nc = Math.min(S.cams.length, MK);
    for (let k = 0; k < nc; k++) { const c = S.cams[k]; putMk(i++, c, c[2] ? cMkB : cMkG); }
    if (S.q.length) { for (let k = S.qi; k < S.q.length && i < MK; k++) putMk(i++, S.q[k], cMkP); }
    else { const pl = plan(0); for (let k = 0; k < pl.length && i < MK; k++) putMk(i++, pl[k], cMkP); }   // зөвхөн сул үед (tick-д биш)
    mkI.count = i; mkI.instanceMatrix.needsUpdate = true; if (mkI.instanceColor) mkI.instanceColor.needsUpdate = true;
  }
  function shoot(fl) {
    if (S.q.length && S.qi < S.q.length) return X.note("Зураг авалт явагдаж байна", true);
    if (S.cams.length + plan(fl).length > 1500) return X.note("Төслийн зургийн тоо 1500-аас хэтэрнэ — «Шинэ төсөл»", true);
    S.q = plan(fl); S.qi = 0; S.t = 0; if (fl) S.flipped = 1; X.step(0);
    X.note(`${S.q.length} зураг: ${+P.rings} цагираг × ${Math.round(360 / +P.step)} байрлал${fl ? " (хөмрүүлсэн)" : ""}, f = ${+P.f} мм, f/${+P.N}, ${+P.D} мм`);
  }
  // бүрхэгдээгүй (k < 3) хэсгийн дундаж нормалийн чиглэлд 6 нэмэлт зураг
  function fillGap() {
    let sx = 0, sy = 0, sz = 0, w = 0; for (let i = 0; i < NV; i++) if (K[i] < 3) { sx += nrm[i * 3] * wA[i]; sy += nrm[i * 3 + 1] * wA[i]; sz += nrm[i * 3 + 2] * wA[i]; w += wA[i]; }
    if (!S.cams.length) return X.note("Эхлээд үндсэн багцаа ав", true);
    if (w < 0.005) return X.note("Бүрхэгдээгүй хэсэг < 0.5 % — нөхөх шаардлагагүй");
    const l = Math.hypot(sx, sy, sz) || 1, dx = sx / l, dy = sy / l, dz = sz / l, fl = dy < -0.25 ? 1 : 0, D = +P.D;
    let px = D * dx, py = O.H / 2 + D * dy, pz = D * dz; if (fl) { py = O.H - py; pz = -pz; }
    const e0 = clamp(Math.asin(clamp((py - O.H / 2) / D, -1, 1)) * R2D, 0, 85), a0 = Math.atan2(px, pz) * R2D, out = [];
    for (const de of [-6, 6]) for (const da of [-12, 0, 12]) out.push([q2(clamp(e0 + de, 0, 85)), q2(((a0 + da) % 360 + 360) % 360) % 360, fl, D, +P.f, +P.N, 20 + S.cams.length % 1000, +P.fo]);
    S.q = out; S.qi = 0; S.t = 0; if (fl) S.flipped = 1;
    X.note(`Бүрхэгдээгүй ${nf(w * 100, 1)} % хэсгийн чиглэлд 6 нэмэлт зураг (e ≈ ${nf(e0, 0)}°, a ≈ ${nf((a0 + 360) % 360, 0)}°${fl ? ", хөмрүүлж" : ""})`);
  }
  function procAct() {
    if (!S.cams.length) return X.note("Зураг алга — эхлээд «Зураг авах»", true);
    const R = process(); R0 = R; S.proc = 1; X.step(2);
    const c3 = R.cv.c3 * 100, ok = !R.fail;
    if (ok && R.cv.c3 >= 0.95) { S.okCov = 1; X.step(3); }
    if (ok && R.ov >= 0.7 && +P.step <= 20) S.okOv = 1;
    if (R.sharp >= 0.85) S.okSharp = 1;
    if (ok && R.sb && R.sbErr < 0.05) { S.okScale = 1; }
    if (ok && R.sRep <= 0.5) S.okRep = 1;
    if (S.okScale && S.okRep) X.step(4);
    X.row([O.s, S.cams.length, `${+P.rings}×${+P.step}°`, `f${+P.f}/${+P.N}`, +P.D, +R.o.gsd.toFixed(4), +(R.ov * 100).toFixed(1), +(R.sharp * 100).toFixed(1), +c3.toFixed(1), ok ? +R.sRep.toFixed(2) : "—", ok ? +(R.sx * 1000).toFixed(1) : "—", R.sb ? +R.sbErr.toFixed(3) : "масштабгүй"]);
    X.result(ok ? `<b>Тулгалт амжилттай</b>${!R.linkR ? " — <b>анхаар:</b> цагиргийн хоорондын өнцөг Δe > 35°, хоёр хэсэг тусдаа нэгдэв (холбох завсрын цагираг нэм)" : ""}${!R.linkF ? " — <b>анхаар:</b> хөмрүүлсэн багц үндсэн багцтай нийтлэг цэггүй (доод цагираг ≤ 30° байх ёстой)" : ""}. ` +
      `Бүрхэлт (k ≥ 3) <b>${nf(c3, 1)} %</b>, k̄ = ${nf(R.cv.kbar, 1)}; давхцал ${nf(R.ov * 100, 0)} %; тод орой ${nf(R.sharp * 100, 0)} % (дундаж бүдгэрэл ${nf(R.blurPx, 1)} пикс, дифракц ${nf(R.o.bdfPx, 1)} пикс). ` +
      `Дахин проекцлох алдаа σ₀ = <b>${nf(R.sRep, 2)} пикс</b>; Фрейзер: σ_XYZ = q·S·σ_xy/√k = ${R.q}·${nf((R.o.s - R.o.f) / R.o.f, 1)}·${nf(R.sRep * PITCH * 1000, 2)} мкм/√${nf(R.cv.kbar, 1)} ≈ <b>${nf(R.sx * 1000, 0)} мкм</b>. ` +
      (R.sb ? `Масштабын шугам: ${R.sb.map((v) => nf(v, 3)).join(" ба ")} мм → алдаа ${nf(R.sbErr * 1000, 0)} мкм. ` : "<b>Масштабын шугамгүй</b> — загвар нэгжгүй (хэмжээ тодорхойгүй). ") +
      `Нягт тор ≈ ${nf(R.n0 / 1e6, 1)} сая гурвалжин (½ нягтрал), GSD ${nf(R.o.gsd * 1000, 0)} мкм/пикс, текстурын ${+P.atlas}² атлас → тексел ${nf(R.tex * 1000, 0)} мкм (${nf(R.tex / R.o.gsd, 2)}·GSD).` + scoreHTML()
      : `<b>Боловсруулалт амжилтгүй:</b> ${esc(R.fail)}.` + scoreHTML());
    X.note(ok ? `Бүрхэлт ${nf(c3, 1)} %, σ₀ = ${nf(R.sRep, 2)} пикс` : "Тулгалт амжилтгүй: " + R.fail, !ok);
    dirty = true;
  }
  function decAct() {
    if (!S.proc || !R0 || R0.fail) return X.note("Эхлээд амжилттай «Боловсруулах»", true);
    const n = +P.dec * 1000, e = devOf(n), nm = nMin(); decN = n;
    const pts = []; for (let lgN = 4; lgN <= 7.2; lgN += 0.1) pts.push([+lgN.toFixed(2), devOf(10 ** lgN)]);
    X.chartCfg({ lines: [{ y: tol(), n: `хүлцэл ${tol()} мм`, c: "#dc2626" }] }); X.plotSet(0, pts); X.plotSet(1, [[Math.log10(n), e]]);
    const ok = e <= tol() && n <= nm * 1.5 && n <= R0.n0; if (ok) { S.okDec = 1; X.step(5); }
    X.row([O.s, "хөнгөлөлт", P.use === "study" ? "судалгаа" : "вэб", "", "", "", "", "", "", "", +(e * 1000).toFixed(1), `${nf(n / 1000, 0)} мян.`]);
    X.result(`Торыг <b>${nf(n / 1000, 0)} мянган</b> гурвалжин болгов (ℓ ≈ ${nf(Math.sqrt(4 * area / (Math.sqrt(3) * n)), 2)} мм): RMS хазайлт <b>${nf(e * 1000, 0)} мкм</b> (хүлцэл ${tol() * 1000} мкм). ` +
      `Хүлцэлд багтах хамгийн цөөн нь ≈ ${nf(nm / 1000, 0)} мянга. ${e > tol() ? "<b>Хүлцэл давав</b> — хээний хонхор (a ≈ " + O.det + " мм) ℓ-ээс жижиг болж арилж байна." : n > nm * 1.5 ? "Хүлцэлд багтсан ч илүүдэл гурвалжинтай — вэбэд ачаалал их." : "<b>Тохиромжтой</b>."} ` +
      `Архивын эх хувь (нягт тор ${nf(R0.n0 / 1e6, 1)} сая) хэвээр хадгалагдана — хөнгөлсөн нь зөвхөн түгээлтийн хувилбар.` + scoreHTML());
  }
  function score() { const p = [["бүрхэлт", S.okCov ? 25 : 0], ["давхцал", S.okOv ? 15 : 0], ["тодрол", S.okSharp ? 15 : 0], ["масштаб", S.okScale ? 15 : 0], ["σ₀", S.okRep ? 15 : 0], ["хөнгөлөлт", S.okDec ? 15 : 0]]; return { p, s: p.reduce((a, q) => a + q[1], 0) }; }
  const scoreHTML = () => { const s = score(); return `<br>Оноо: ${s.p.map((q) => `${q[0]} ${q[1]}`).join(" · ")} → <b>${s.s}/100</b>`; };
  function drawBoard() {
    const o = optics(), cv = cov(), key = [P.obj, P.f, P.N, P.D, P.fo, P.rings, P.step, P.elev, P.de, S.cams.length, P.atlas, S.proc, decN, P.bg, P.scale, P.cpol, S.flipped, S.pid].join("|"); if (!drawKey(bd.scr, key)) return;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#fffdf8"; c.fillRect(0, 0, W, H);
      txt(c, `${O.s} · f = ${o.f} мм, f/${o.N}, фокус ${o.s} мм (зай ${+P.D}) · GSD ${nf(o.gsd * 1000, 0)} мкм/пикс · кадрын дүүргэлт ${nf(o.fill * 100, 0)} %`, 20, 28, { f: F(23, 800) });
      // DoF: бүдгэрэл (мм) — зай
      const a = +P.D - Rmax * 1.6, b = +P.D + Rmax * 0.8, pts = [];
      for (let i = 0; i <= 80; i++) { const d = lerp(a, b, i / 80), bd0 = o.f * o.f / (o.N * (o.s - o.f)) * Math.abs(d - o.s) / d; pts.push([d, Math.hypot(bd0, o.bdf) * 1000]); }
      gplot(c, 10, 52, 540, 330, [{ fill: "#dcfce7", fill0: Math.max(a, o.Dn), fill1: Math.min(b, o.Df), pts: [] }, { fill: "rgba(181,104,63,0.25)", fill0: +P.D - Rmax, fill1: +P.D - Rmax / 2, pts: [] }, { pts, c: "#2563eb", w: 3 }],
        { fs: 17, xr: [a, b], yr: [0, 80], xl: "Зай, мм (ногоон — DoF, хүрэн — харагдах гадаргуу)", yl: "Бүдгэрэл, мкм", lines: [{ y: COC * 1000, n: "CoC 30 мкм", c: "#dc2626" }, { y: o.bdf * 1000, n: "дифракц", c: "#7c3aed" }] });
      // бүрхэлтийн гистограмм
      const hx = 590, hy = 70, hw = 470, hh = 290, lab = ["0", "1", "2", "3–5", "6–9", "≥10"], cl = ["#dc2626", "#f97316", "#facc15", "#84cc16", "#16a34a", "#0f766e"];
      txt(c, "Бүрхэлт: оройг харсан тод зургийн тоо k (талбайн %)", hx, hy - 12, { f: F(19, 800) });
      cv.h.forEach((v, i) => { const bw = hw / 6 - 12, x = hx + i * (hw / 6), bh = v * hh; c.fillStyle = cl[i]; c.fillRect(x, hy + hh - bh + 10, bw, bh); txt(c, lab[i], x + bw / 2, hy + hh + 26, { f: F(18, 700), a: "center" }); txt(c, nf(v * 100, 0), x + bw / 2, hy + hh - bh - 4, { f: F(17, 800), a: "center", c: "#334155" }); });
      const R = S.proc && R0 ? R0 : null, y0 = 420;
      const rows = [[`Зураг: ${S.cams.length} (төлөвлөгөө ${o.n}${S.flipped ? " + хөмрүүлсэн" : ""})`, `DoF: ${nf(o.Dn, 0)} … ${Number.isFinite(o.Df) ? nf(o.Df, 0) : "∞"} мм (${Number.isFinite(o.dof) ? nf(o.dof, 0) : "∞"} мм), олдвор ${nf(2 * Rmax * Math.max(1, O.ez), 0)} мм`],
        [`k ≥ 3: ${nf(cv.c3 * 100, 1)} %   k ≥ 1: ${nf(cv.c1 * 100, 1)} %`, R ? (R.fail ? "Тулгалт: АМЖИЛТГҮЙ" : `σ₀ = ${nf(R.sRep, 2)} пикс · σ_XYZ ≈ ${nf(R.sx * 1000, 0)} мкм · давхцал ${nf(R.ov * 100, 0)} %`) : "Боловсруулаагүй"],
        [R && !R.fail ? `Нягт тор ${nf(R.n0 / 1e6, 1)} сая △ · тексел ${nf(R.tex * 1000, 0)} мкм` : `Атлас ${+P.atlas}² · дифракц ${nf(o.bdfPx, 1)} пикс`, R && R.sb ? `Масштаб: ${R.sb.map((v) => nf(v, 3)).join(" / ")} мм` : P.scale ? "Масштабын шугам: 2 × 100.00 мм" : "Масштабын шугамгүй!"]];
      rows.forEach((r, i) => { txt(c, r[0], 24, y0 + i * 44, { f: F(21, 700) }); txt(c, r[1], 560, y0 + i * 44, { f: F(21, 700), c: /АМЖИЛТГҮЙ|гүй!/.test(r[1]) ? "#b91c1c" : "#0f172a" }); });
    });
  }
  function status() { if (S.q.length && S.qi < S.q.length) return `Зураг ${S.qi + 1}/${S.q.length} · e = ${nf(S.q[S.qi][0], 0)}°, a = ${nf(S.q[S.qi][1], 0)}°`; const c = cov(); return `${O.s} · ${S.cams.length} зураг · k ≥ 3: ${nf(c.c3 * 100, 1)} %`; }
  const I = {
    title: "Соёлын өвийн 3D скан: эргэдэг тавцант ойрын зайн фотограмметр (SfM–MVS)",
    goal: "Эргэдэг тавцан дээрх олдворын <b>бүх гадаргууг ≥ 3 тод зургаар</b> бүрхэх зураг авалтын төлөвлөгөө гарга: камерын өндөр (цагираг), алхмын өнцөг, фокусын урт, диафрагм, зайг сонгож <b>DoF ↔ дифракц</b>-ийн тэнцвэрийг ол; " +
      "дутуу хэсгийг нөхөж (хөмрүүлэх, нэмэлт зураг), масштабын шугамаар хэмжээг баталгаажуул; дахин проекцлох алдаа ≤ 0.5 пикс; <b>торыг хэрэглээний хүлцэлд</b> хөнгөл.",
    kit: ["Толин тусгалгүй камер 24 МП, бүтэн кадр (36×24 мм)", "Объектив 35/60/90 мм (макро), алсын удирдлага", "Эргэдэг тавцан (5°-ийн хуваарь), хар өнгийн дэвсгэр", "Зөөлөн гэрлийн 2 хайрцаг (5600 K), туйлшруулагч хальс + объективын CPL", "Масштабын шугам 2 ш (100.00 ± 0.01 мм, кодтой бай)", "Саарал карт (цагаан тэнцвэр), нитрил бээлий, зөөлөн дэвсгэр"],
    theory: "<p><b>Харагдах нөхцөл:</b> орой (гурвалжин) нэг зурагт «ашиглагдах» нь — нормал ба харах чиглэлийн өнцөг &lt; 60°, кадр (±18 × ±12 мм мэдрэгч) дотор, өөр хэсгээр далдлагдаагүй, нийт бүдгэрэл b = √(b_d² + b_f²) ≤ CoC. " +
      "SfM-д цэг бүр ≥ 2, найдвартай MVS-д ≥ 3 зураг (k ≥ 3). Дараалсан зургийн давхцал ≥ 60 % (зөвлөмж ≥ 80 %), алхам ≤ 10–15° — SIFT маягийн тайлбарлагч өнцгийн ~30°-аас их өөрчлөлтөд тулгагдахгүй.</p>" +
      "<p><b>Тодролын гүн:</b> гиперфокал H = f²/(N·c) + f; D_ойр = s(H − f)/(H + s − 2f), D_хол = s(H − f)/(H − s); бүдгэрэл b_d = f²/(N(s − f))·|d − s|/d. <b>Дифракц:</b> Эйригийн толбо 2.44·λ·N (λ = 0.55 мкм: f/8 → 10.7 мкм, f/16 → 21.5 мкм) — диафрагмыг хэт хаах нь тодролыг бууруулна. " +
      "<b>GSD</b> = p·(s − f)/f (p — пикселийн алхам).</p>" +
      "<p><b>Нарийвчлал (Фрейзер):</b> σ_XYZ ≈ q·S·σ_xy/√k, S = (s − f)/f — масштабын тоо, σ_xy = σ₀·p, q ≈ 0.5–0.8 (олон цагиргийн нийлсэн сүлжээ), > 1 (нэг цагираг). Тавцан эргэхэд фон хөдлөхгүй — тэмдэгтэй фон дээрх цэгүүд «камер хөдлөөгүй» шийд өгдөг тул фоныг жигд болгох эсвэл маскална. " +
      "Гялгар металлын тусгал олдвортой хамт хөдлөхгүй тул <b>хөндлөн туйлшрал</b> (гэрэлд ба объективт 90°) хэрэгтэй. Масштабгүй SfM загвар нэгжгүй — баталгаат шугамаар хэмжээг тогтооно. Фокусыг тэнхлэгт биш, тухайн зурагт харагдах гадаргуугийн дунд (тэнхлэгээс камер тийш ≈ 0.5–1·R) тавина.</p>" +
      "<p><b>Тексел:</b> t = √(A/(S²·η)), η ≈ 0.7 — атласын ашиглалт; t ≈ GSD бол текстур мэдээллийг алдахгүй. <b>Хөнгөлөлт:</b> ирмэгийн урт ℓ = √(4A/(√3·n)); муруйлтын алдаа κℓ²/8 (хөвчийн сагитта), хээний алдагдал ≈ ½a·(1 − e^(−(ℓ/w)²)) — сургалтын ойролцоолол. " +
      "Тоон утгууд (σ₀-ийн бүрэлдэхүүн, q, хүлцэл) — сургалтын утга; London Charter / Seville Principles-ийн дагуу эх өгөгдөл, параметрийг баримтжуулна.</p>",
    safety: "Олдворт зөвхөн нитрил бээлийтэй, хоёр гараар, доороос нь тулж хүрнэ; бариул, амсар, хагарлаас бүү барь. Тавцан дээр зөөлөн (хүчилгүй) хөөсөн дэвсгэр, хөмрүүлэхдээ дэр ашиглаж, эргэлтийн хурдыг бага байлга. " +
      "Гэрэл: зөвхөн LED (UV, IR бага), нэг удаагийн нийт тунг тэмдэглэ — гэрэлд мэдрэг (будагтай, органик) олдворыг хамгийн бага хугацаанд гэрэлтүүл. Штативын хөлийг олдворын тавцангаас зайтай, кабелийг газраар бэхэл.",
    steps: ["Олдвор, фон, гэрэл, хөндлөн туйлшрал, масштабын шугамыг бэлтгэ", "Цагираг, алхам, f, N, зайг тохируулж «Зураг авах»", "«Боловсруулах (SfM–MVS)» — тулгалт, бүрхэлт, σ₀-г шалга", "Бүрхэлт k ≥ 3 ≥ 95 % болтол «Хөмрүүлж нэмэлт багц» / «Дутууг нөхөх»", "Масштабын алдаа < 50 мкм, σ₀ ≤ 0.5 пикс-ийг бүртгэ", "Хэрэглээний хүлцэлд «Торыг хөнгөлөх»"],
    params: [
      { k: "obj", n: "Олдвор", opts: Object.keys(OBJ).map((k) => [k, OBJ[k].n]), v: "vase" },
      { k: "bg", n: "Фон", opts: [["box", "Жигд цагаан (гэрлийн хайрцаг)"], ["wall", "Тэмдэгтэй хана (маскгүй)"], ["mask", "Тэмдэгтэй хана + маск"]], v: "box" },
      { k: "rings", n: "Цагиргийн тоо", min: 1, max: 4, step: 1, v: 2 },
      { k: "elev", n: "Доод цагиргийн өндөр e₀", u: "°", min: 0, max: 60, step: 5, v: 15 },
      { k: "de", n: "Цагиргийн алхам Δe", u: "°", min: 10, max: 45, step: 5, v: 25 },
      { k: "step", n: "Тавцангийн алхам", u: "°", min: 5, max: 45, step: 5, v: 15 },
      { k: "f", n: "Фокусын урт f", u: "мм", opts: [["35", "35 мм"], ["60", "60 мм (макро)"], ["90", "90 мм (макро)"]], v: "60" },
      { k: "N", n: "Диафрагм f/N", opts: [["4", "f/4"], ["5.6", "f/5.6"], ["8", "f/8"], ["11", "f/11"], ["16", "f/16"], ["22", "f/22"]], v: "8" },
      { k: "D", n: "Камерын зай (тэнхлэг хүртэл)", u: "мм", min: 300, max: 900, step: 10, v: 600 },
      { k: "fo", n: "Фокусыг тэнхлэгээс камер руу шилжүүлэх", u: "мм", min: 0, max: 120, step: 5, v: 0 },
      { k: "cpol", n: "Хөндлөн туйлшрал (CPL)", bool: true, v: false },
      { k: "scale", n: "Масштабын шугам тавих", bool: true, v: true },
      { k: "cmap", n: "Бүрхэлтийн зураглал", bool: true, v: true },
      { k: "atlas", n: "Текстурын атлас", opts: [["2048", "2048²"], ["4096", "4096²"], ["8192", "8192²"]], v: "4096" },
      { k: "use", n: "Хэрэглээ (хүлцэл)", opts: [["web", "Вэб үзүүлэн — RMS ≤ 0.10 мм"], ["study", "Судалгааны хэмжилт — RMS ≤ 0.03 мм"]], v: "web" },
      { k: "dec", n: "Хөнгөлсөн торын гурвалжин", u: "мян.", min: 20, max: 3000, step: 10, v: 500 },
    ],
    actions: [{ k: "shoot", n: "Зураг авах", pri: true, icon: "play" }, { k: "flip", n: "Хөмрүүлж нэмэлт багц", icon: "shuffle" }, { k: "gap", n: "Дутууг нөхөх (6 зураг)", icon: "plus" }, { k: "proc", n: "Боловсруулах (SfM–MVS)", icon: "eye" }, { k: "dec", n: "Торыг хөнгөлөх", icon: "rec" }, { k: "new", n: "Шинэ төсөл", icon: "x" }],
    chart: { x: "lg N (гурвалжны тоо)", y: "RMS хазайлт, мм", type: "both", logy: true, xr: [4, 7.2], series: [{ n: "Хазайлт e(N)", c: "#2563eb" }, { n: "Сонголт", c: "#dc2626" }] },
    cols: ["Олдвор", "Зураг", "Цагираг×алхам", "f/N", "Зай, мм", "GSD, мм", "Давхцал, %", "Тод, %", "k≥3, %", "σ₀, пикс", "σ_XYZ / e, мкм", "Масштаб / N"],
    view: { pos: [1.2, 5.6, 12.5], target: [0.6, 1.6, -0.2] },
    reset() { const sd0 = S?.seed; S = fresh(); if (sd0) S.seed = sd0; R0 = null; decN = 0; buildObj(); drawBg(); camVisual(null); markers(); bars.forEach((b) => (b.visible = !!P.scale)); X.result(null); X.plotClear(); dirty = true; drawBoard(); setL(lbl, status()); },
    onParam(k) {
      if (k === "obj") { S = Object.assign(fresh(), { seed: S.seed }); R0 = null; buildObj(); camVisual(null); markers(); X.plotClear(); }
      else if (k === "bg") drawBg();
      else if (k === "scale") bars.forEach((b) => (b.visible = !!P.scale));
      else if (k === "cmap") paint();
      else if (["rings", "elev", "de", "step", "D", "f", "N", "fo"].includes(k)) { if (!(S.q.length && S.qi < S.q.length)) { camVisual(null); markers(); } }
      else if (k === "cpol") polF.visible = !!P.cpol;
      if (["bg", "cpol", "scale", "atlas"].includes(k) && S.proc) R0 = process();
      dirty = true;
    },
    onAction(k) {
      if (k === "shoot") shoot(0);
      else if (k === "flip") { if (!S.cams.length) return X.note("Эхлээд үндсэн багцаа ав", true); shoot(1); }
      else if (k === "gap") fillGap();
      else if (k === "proc") procAct();
      else if (k === "dec") decAct();
      else if (k === "new") { const s = S.seed, pid = (S.pid + 1) % 1e9; S = fresh(); S.seed = s; S.pid = pid; recompute(); R0 = null; decN = 0; markers(); camVisual(null); X.plotClear(); X.note("Шинэ төсөл — зургууд устлаа"); }
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (S.q.length && S.qi < S.q.length) {
        const rate = Math.max(10, S.q.length / 7); S.t += dt * rate; let n = 0;
        while (S.t >= 1 && S.qi < S.q.length && n < 4) { S.t -= 1; n++; const c = S.q[S.qi++]; S.cams.push(c); processCam(c, S.cams.length - 1); flash = 1; }
        const c = S.q[Math.min(S.qi, S.q.length - 1)]; spin.rotation.y = -c[1] * D2R; flipG.rotation.x = c[2] ? Math.PI : 0; flipG.position.y = c[2] ? O.H * 0.01 : 0; camVisual(c);
        if (n) { paint(); if (S.qi % 6 === 0 || S.qi >= S.q.length) markers(); }
        if (S.qi >= S.q.length) { S.q = []; S.qi = 0; X.step(1); markers(); X.note(`Зураг авалт дууслаа: нийт ${S.cams.length} зураг`); }
        dirty = true;
      }
      if (flash > 0) { flash = Math.max(0, flash - dt * 6); softM.emissiveIntensity = 0.6 + flash * 1.4; }
      if (gT(dt) && dirty) { dirty = false; drawBoard(); setL(lbl, status()); }
    },
    read() {
      const o = optics(), c = cov();
      return [["Зураг (төлөвлөгөө)", `${S.cams.length} (${o.n})`], ["GSD", nf(o.gsd * 1000, 0), "мкм/пикс"], ["DoF", `${nf(o.Dn, 0)} … ${Number.isFinite(o.Df) ? nf(o.Df, 0) : "∞"}`, "мм"], ["Олдворын гүн", nf(o.depth, 0), "мм"],
        ["Дифракц 2.44λN", nf(o.bdfPx, 1), "пикс"], ["Харагдах гадаргуу (тэнхлэгээс)", `${nf(Rmax / 2, 0)} … ${nf(Rmax, 0)}`, "мм"], ["Бүрхэлт k ≥ 3", nf(c.c3 * 100, 1), "%"], ["Давхцал", S.st.ovn ? nf(S.st.ov / S.st.ovn * 100, 0) : "—", "%"], ["σ₀ / σ_XYZ", R0 && !R0.fail ? `${nf(R0.sRep, 2)} пикс / ${nf(R0.sx * 1000, 0)} мкм` : "—"]];
    },
    busy: () => !!(S.q.length && S.qi < S.q.length),
    // зургуудыг бүлгээр шахна (cz, qz): 1500 зураг ≈ 10 КБ (өмнө нь ≈ 100 КБ)
    snap: () => ({ seed: S.seed, pid: S.pid, cz: camsEnc(S.cams.length > 1500 ? S.cams.slice(0, 1500) : S.cams), qz: camsEnc(S.q.length > 1500 ? S.q.slice(0, 1500) : S.q), qi: S.qi, f: { proc: S.proc, okCov: S.okCov, okOv: S.okOv, okSharp: S.okSharp, okScale: S.okScale, okRep: S.okRep, okDec: S.okDec, flipped: S.flipped } }),
    load(o) {
      if (!o || typeof o !== "object") return; const cam = (c) => { const a = Array.isArray(c) ? c : []; return [q2(clamp(fin(+a[0], 0), 0, 85)), q2(((fin(+a[1], 0) % 360) + 360) % 360), a[2] ? 1 : 0, clamp(fin(+a[3], 500), 300, 900), [35, 60, 90].includes(+a[4]) ? +a[4] : 60, [4, 5.6, 8, 11, 16, 22].includes(+a[5]) ? +a[5] : 8, clamp(Math.round(fin(+a[6], 0)), 0, 2000), clamp(fin(+a[7], 0), 0, 150)]; };
      const seed = seedOf(o.seed), pid = clamp(Math.round(fin(+o.pid, 0)), 0, 1e9), cams = camsDec(o.cz, 1500, cam), q = camsDec(o.qz, 1500, cam);
      // хамтын горим: бүтэц (seed, төсөл pid) ба өмнөх зургууд ижил бол дахин тооцохгүй, зөвхөн нэмэгдсэнийг боловсруулна
      const pre = (a, b) => a.length <= b.length && a.every((c, i) => c.join() === b[i].join()), n0 = S.cams.length, p0 = S.proc;
      let adj = 0, chg = false;
      if (seed !== S.seed || pid !== S.pid) { if (seed !== S.seed) { S.seed = seed; buildObj(); } S.pid = pid; S.cams = cams; recompute(); R0 = null; decN = 0; chg = true; }
      else if (pre(S.cams, cams)) { for (let i = S.cams.length; i < cams.length; i++) { S.cams.push(cams[i]); processCam(cams[i], i); } if (cams.length > n0) { paint(); chg = true; } }
      else if (pre(cams, S.cams)) adj = S.cams.length - cams.length;
      else { S.cams = cams; recompute(); chg = true; }
      S.q = q; S.qi = clamp(Math.round(fin(+o.qi, 0)) + adj, 0, q.length); Object.assign(S, numK(Object.assign({}, o.f || {}), { proc: 0, okCov: 0, okOv: 0, okSharp: 0, okScale: 0, okRep: 0, okDec: 0, flipped: 0 }));
      if (chg || S.proc !== p0 || (S.proc && !R0)) { R0 = S.proc ? process() : null; markers(); } dirty = true;
    },
    dispose() { if (art) art.geometry.dispose(); artM.dispose(); frG.dispose(); frM.dispose(); mkI.geometry.dispose(); mkI.material.dispose(); legs[0].geometry.dispose(); },
  };
  S = fresh(); S.seed = 4242; shadow(base); return I;
};

/* ======================= restore — хэлтэрхий эвлүүлэх, дижитал нөхөн сэргээлт ======================= */
M.restore = (X) => {
  const P = X.p, NS = 26, NB = 5, NA = 48, DA = TAU / NA, MAXF = 14, TOL = 2.5;
  const TRAY = [-4.7, 0, 0.1], CH = [-0.6, 0, 1.3], ST = [2.7, 0, -0.5], SAND = 0.22;
  // ---- 3D: элсэн тавиур, амсрын диаграмм, эргэдэг тавиур, профилийн шаблон, самбар ----
  const tray = X.rbox(4.6, 0.18, 3.7, 0.05, "#78716c", { r: 0.7 }); X.add(tray, TRAY[0], 0, TRAY[2]);
  const sand = X.box(4.3, 0.04, 3.4, "#e7d9bd", { r: 0.95 }); X.add(sand, TRAY[0], 0.18, TRAY[2]);
  X.tag(tray, "Хэлтэрхийн тавиур: хүчилгүй хөөс ба элсэн дэвсгэр — хэлтэрхий бүр дугаартай (бүртгэлийн №)");
  const CW = 3.2, CHh = 1.75, [ccv, cc] = canvas(1024, 560), chM = own(X, "#ffffff", { r: 0.9, map: ctex(ccv) });
  cc.fillStyle = "#fffdf6"; cc.fillRect(0, 0, 1024, 560); const cx0 = 512, cy0 = 540, pxCm = 16;
  // гаднах тойрог 30 см (радиус 480 пикс, орой y = 60) — гарчиг (y ≈ 13–35) нумтай давхцахгүй
  for (let d = 2; d <= 30; d++) { cc.strokeStyle = d % 2 ? "#94a3b8" : "#1e293b"; cc.lineWidth = d % 2 ? 2 : 3.5; cc.beginPath(); cc.arc(cx0, cy0, d * pxCm / 2 * 2, Math.PI, TAU); cc.stroke(); }
  for (let a = 0; a <= 180; a += 10) { const r0 = 2 * pxCm, r1 = 30 * pxCm; cc.strokeStyle = a % 30 ? "#cbd5e1" : "#64748b"; cc.lineWidth = a % 30 ? 1.5 : 2.5; cc.beginPath(); cc.moveTo(cx0 - Math.cos(a * D2R) * r0, cy0 - Math.sin(a * D2R) * r0); cc.lineTo(cx0 - Math.cos(a * D2R) * r1, cy0 - Math.sin(a * D2R) * r1); cc.stroke(); }
  // диаметрийн шошго — радиал шугамын дараа, өөрийн нум дээр төвлөрсөн дэвсгэртэй (32 пикс алхамд 16 пикс бичиг давхцахгүй)
  for (let d = 4; d <= 30; d += 2) { const x = cx0 - d * pxCm; cc.fillStyle = "#fffdf6"; cc.fillRect(x - 13, cy0 - 25, 26, 20); txt(cc, String(d), x, cy0 - 15, { f: F(16, 800), c: "#1e293b", a: "center" }); }
  txt(cc, "АМСРЫН ДИАГРАММ — диаметр, см · 10°-ийн хуваарь (EVE)", 20, 24, { f: F(22, 800), c: "#7c2d12" });
  const chart = new T.Mesh(new T.PlaneGeometry(CW, CHh), chM); chart.rotation.x = -Math.PI / 2; X.add(chart, CH[0], 0.012, CH[2]); chart.receiveShadow = true;
  X.tag(chart, "Амсрын диаграмм: хэлтэрхийн амсрыг тойргуудтай тулган диаметр ба хадгалагдсан нумын хувийг (EVE) уншина");
  // диаграммын төв (канвасын доод төв): 1 см диаметр = 16 пикс = 0.05 дм радиус
  const Cc = new T.Vector3(CH[0], 0.02, CH[2] + CHh / 2 - (20 / 560) * CHh);
  const loopG = new T.BufferGeometry(), loopP = new Float32Array(49 * 3); for (let i = 0; i <= 48; i++) { loopP[i * 3] = Math.cos(Math.PI + i / 48 * Math.PI); loopP[i * 3 + 2] = Math.sin(Math.PI + i / 48 * Math.PI); }
  loopG.setAttribute("position", new T.BufferAttribute(loopP, 3)); const guess = new T.Line(loopG, new T.LineBasicMaterial({ color: X.col("#dc2626") })); guess.position.copy(Cc); guess.position.y += 0.004; X.g.add(guess);
  const ptM = X.mat("#2563eb", { r: 0.4 }), pts3 = [0, 1, 2].map(() => { const m = X.sphere(0.035, ptM, { seg: 10 }); m.visible = false; X.g.add(m); return m; });
  const stand = X.cyl(1.25, 1.35, 0.2, "#44403c", { m: 0.3, r: 0.5 }); X.add(stand, ST[0], 0, ST[2]); const stTop = X.cyl(1.2, 1.2, 0.05, "#d6d3d1", { r: 0.8 }); X.add(stTop, ST[0], 0.2, ST[2]);
  X.tag(stand, "Эвлүүлэх эргэдэг тавиур: олдсон тэнхлэг дээр хэлтэрхийг байршуулна (бодит ажилд — элсэн дэр, түр туузаар бэхэлнэ)");
  const stG = new T.Group(); X.add(stG, ST[0], 0.25, ST[2]);
  const ghost = segLines(X, "#0ea5e9", 800, 0.55); stG.add(ghost.line); ghost.line.visible = false;
  const gauge = new T.Group(); X.add(gauge, ST[0] + 1.9, 0, ST[2] + 1.3, -0.4); for (let i = 0; i < 30; i++) { const p = X.box(0.012, 0.02, 0.6, "#d4d4d8", { m: 0.8, r: 0.3 }); p.position.set(-0.36 + i * 0.025, 0.06, 0); gauge.add(p); }
  gauge.add(X.rbox(0.9, 0.06, 0.16, 0.02, "#1f2937", { r: 0.5 })); X.tag(gauge, "Профилийн шаблон (самнуур): хананы профилийг хуулж зураглана");
  const bd = board(X, 5.0, 3.0, { px: 1100, y: 0.9 }); X.add(bd.g, 5.7, 0, -2.4, -0.3); X.tag(bd.g, "Сэргээн засварлалтын бүртгэлийн самбар");
  const lbl = X.label("", [ST[0], 3.3, ST[2]], { cls: "big" });
  const frM = own(X, "#ffffff", { vc: true, r: 0.82 }), fillM = own(X, "#c9a184", { r: 0.9 }), selM = own(X, "#ffffff", { vc: true, r: 0.6, e: "#f59e0b", ei: 0.35 });

  /* ---- ваарны профиль (мм) ба Вороной хагарал ---- */
  let V = null, FR = []; const LB = [];
  function genVessel(r) {
    const Rr = Math.round(55 + r() * 40), H = Math.round(150 + r() * 70), t = 5 + Math.round(r() * 30) / 10, foot = Rr * (0.45 + r() * 0.15), belly = Rr * (1.08 + r() * 0.28), yb = 0.36 + r() * 0.16, neck = Rr * (0.8 + r() * 0.1);
    const ctrl = [[0, foot], [0.06 * H, foot * 1.05], [yb * H, belly], [0.76 * H, lerp(belly, neck, 0.7)], [0.88 * H, neck], [H, Rr]];
    const prof = []; for (let k = 0; k <= 40; k++) { const y = H * k / 40; let i = 1; while (i < ctrl.length - 1 && ctrl[i][0] < y) i++; const a = ctrl[i - 1], b = ctrl[i], u = ease((y - a[0]) / ((b[0] - a[0]) || 1)); prof.push([y, lerp(a[1], b[1], u)]); }
    return { Rr, H, t, foot, prof, R: (y) => tab(prof, y) };
  }
  // торын мөр i: [r, y, n_r, n_y, s — нумын урт]; 0…NB — ёроол, NB…NS−1 — хана
  function rowsOf(v) {
    const rw = []; for (let i = 0; i <= NB; i++) rw.push([v.foot * i / NB, 0, 0, -1]);
    for (let i = NB + 1; i < NS; i++) { const y = v.H * (i - NB) / (NS - 1 - NB); rw.push([v.R(y), y, 0, 0]); }
    for (let i = NB; i < NS; i++) { const a = rw[Math.max(NB, i - 1)], b = rw[Math.min(NS - 1, i + 1)], tr = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tr, ty) || 1; let nr = ty / l, ny = -tr / l; if (i === NB) { ny -= 1; const q = Math.hypot(nr, ny) || 1; nr /= q; ny /= q; } rw[i][2] = nr; rw[i][3] = ny; }
    let s = 0; rw.forEach((q, i) => { if (i) s += Math.hypot(q[0] - rw[i - 1][0], q[1] - rw[i - 1][1]); q[4] = s; }); return rw;
  }
  function build() {
    for (const f of FR) { X.g.remove(f.G); f.mesh.geometry.dispose(); } FR = [];
    const r = rng(S.seed); V = genVessel(r); const rw = rowsOf(V), nv = NS * (NA + 1), VO = new Float32Array(nv * 3), VI = new Float32Array(nv * 3);
    const nz = vnoise(S.seed + 3), cO = X.col("#b46a43"), cD = X.col("#5b2f1c"), cIn = X.col("#7c4f35"), cFab = X.col("#d09a6c"), cCore = X.col("#3f3a36");
    const jt = []; for (let i = 0; i < NS; i++) for (let j = 0; j <= NA; j++) { const k = i * (NA + 1) + j; jt[k] = j === NA ? jt[i * (NA + 1)] : [i > 0 && i < NS - 1 ? (r() - 0.5) * 0.55 : 0, (r() - 0.5) * 0.55]; }
    for (let i = 0; i < NS; i++) for (let j = 0; j <= NA; j++) {
      const k = i * (NA + 1) + j, ji = jt[k][0], jj = jt[k][1], u = clamp(i + ji, 0, NS - 1), i0 = Math.min(NS - 2, Math.floor(u)), w = u - i0, a = rw[i0], b = rw[i0 + 1];
      const rr = lerp(a[0], b[0], w), y = lerp(a[1], b[1], w), nr = lerp(a[2], b[2], w), ny = lerp(a[3], b[3], w), th = (j + (i === 0 ? 0 : jj)) * DA, ct = Math.cos(th), st = Math.sin(th);
      VO[k * 3] = rr * ct; VO[k * 3 + 1] = y; VO[k * 3 + 2] = rr * st; VI[k * 3] = (rr - V.t * nr) * ct; VI[k * 3 + 1] = y - V.t * ny; VI[k * 3 + 2] = (rr - V.t * nr) * st;
    }
    // жинтэй Вороной: зай = (нумын урт)² + (азимут × радиус)², сайт бүрийн жин 0.6–1.4
    const nF = 8 + Math.floor(r() * 7), sites = []; for (let q = 0; q < nF; q++) sites.push({ u: q === 1 ? 1.2 : q === 0 || q === 2 || q === 3 ? NS - 1.3 - r() * 1.8 : 1 + r() * (NS - 2.5), th: q === 2 || q === 3 ? (sites[0].th + q * 2.1) % TAU : r() * TAU, w: 0.6 + r() * 0.8 });
    const sOf = (u) => { const i0 = Math.min(NS - 2, Math.floor(u)), w = u - i0; return lerp(rw[i0][4], rw[i0 + 1][4], w); }, rOf = (u) => { const i0 = Math.min(NS - 2, Math.floor(u)), w = u - i0; return Math.max(8, lerp(rw[i0][0], rw[i0 + 1][0], w)); };
    const own0 = new Int16Array((NS - 1) * NA);
    for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NA; j++) { const uq = i + 0.5, tq = (j + 0.5) * DA; let best = 0, bv = Infinity;
      sites.forEach((s, q) => { let dt = Math.abs(tq - s.th) % TAU; if (dt > Math.PI) dt = TAU - dt; const d = ((sOf(uq) - sOf(s.u)) ** 2 + (dt * rOf(uq)) ** 2) * s.w; if (d < bv) { bv = d; best = q; } }); own0[i * NA + j] = best; }
    const cnt = new Array(nF).fill(0); own0.forEach((q) => cnt[q]++);
    const ids = []; cnt.forEach((c, q) => { if (c > 0) ids.push(q); }); const remap = new Map(ids.map((q, k) => [q, k]));
    const nFr = ids.length, own1 = Int16Array.from(own0, (q) => remap.get(q));
    const vk = (i, j) => i * (NA + 1) + j, nbr = (i, j) => (i < 0 || i >= NS - 1 ? -1 : own1[i * NA + ((j % NA) + NA) % NA]);
    const vo = (k) => [VO[k * 3], VO[k * 3 + 1], VO[k * 3 + 2]], vi = (k) => [VI[k * 3], VI[k * 3 + 1], VI[k * 3 + 2]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const colO = (p) => { const y = p[1], band = Math.exp(-(((y - (0.8 * V.H + 4 * Math.sin(Math.atan2(p[2], p[0]) * 9))) / 3) ** 2)) + (y > 0.66 * V.H && y < 0.67 * V.H + 2 ? 0.8 : 0); return cO.clone().lerp(cD, clamp(band * 0.85 + (nz(p[0] / 30, p[2] / 30 + y / 40) - 0.5) * 0.35, 0, 1)); };
    for (let q = 0; q < nFr; q++) {
      const P3 = [], C3 = [], edge = new Map(), outer = new Set(); let ax = 0, ay = 0, az = 0, aw = 0, nx = 0, ny = 0, nzs = 0, rim = 0;
      // гурвалжин нэмэх: dir өгвөл нормалийг тэр зүг рүү эргүүлнэ
      const push = (A, B, C, ca, cb, c3, dir) => { const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
        const fl = dir && cx * dir[0] + cy * dir[1] + cz * dir[2] < 0, L3 = fl ? [A, C, B] : [A, B, C], LC = fl ? [ca, c3, cb] : [ca, cb, c3]; for (let m = 0; m < 3; m++) { P3.push(L3[m][0], L3[m][1], L3[m][2]); C3.push(LC[m].r, LC[m].g, LC[m].b); } return Math.hypot(cx, cy, cz) / 2; };
      for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NA; j++) {
        if (own1[i * NA + j] !== q) continue;
        const k00 = vk(i, j), k01 = vk(i, j + 1), k11 = vk(i + 1, j + 1), k10 = vk(i + 1, j);
        const o00 = vo(k00), o01 = vo(k01), o11 = vo(k11), o10 = vo(k10), i00 = vi(k00), i01 = vi(k01), i11 = vi(k11), i10 = vi(k10);
        const cen = mid(mid(o00, o11), mid(o01, o10)), cin = mid(mid(i00, i11), mid(i01, i10)), dO = [cen[0] - cin[0], cen[1] - cin[1], cen[2] - cin[2]], dI = [-dO[0], -dO[1], -dO[2]];
        let ar = 0; if (i > 0) ar += push(o00, o01, o11, colO(o00), colO(o01), colO(o11), dO); ar += push(o00, o11, o10, colO(o00), colO(o11), colO(o10), dO);
        if (i > 0) push(i00, i01, i11, cIn, cIn, cIn, dI); push(i00, i11, i10, cIn, cIn, cIn, dI);
        ax += cen[0] * ar; ay += cen[1] * ar; az += cen[2] * ar; aw += ar; nx += dO[0] * ar; ny += dO[1] * ar; nzs += dO[2] * ar;
        for (const k of [k00, k01, k11, k10]) if (Math.floor(k / (NA + 1)) > NB) outer.add(k); if (i === NS - 2) rim++;
        // хагарлын ирмэг: гадна → хар цөм → дотор (2 дөрвөлжин); амсар бол гадаргуугийн өнгө
        for (const [ka, kb, nq] of [[k00, k01, nbr(i - 1, j)], [k10, k11, i + 1 < NS - 1 ? nbr(i + 1, j) : -2], [k00, k10, nbr(i, j - 1)], [k01, k11, nbr(i, j + 1)]]) {
          if (nq === q || (nq === -1 && i === 0)) continue;
          const A = vo(ka), B = vo(kb); if (Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) < 1e-6) continue;
          const Ai = vi(ka), Bi = vi(kb), Am = mid(A, Ai), Bm = mid(B, Bi), em = mid(A, B), dir = [em[0] - cen[0], em[1] - cen[1], em[2] - cen[2]];
          const cE = nq === -2 ? cO : cFab, cM = nq === -2 ? cO : cCore;
          push(A, B, Bm, cE, cE, cM, dir); push(A, Bm, Am, cE, cM, cM, dir); push(Am, Bm, Bi, cM, cM, cE, dir); push(Am, Bi, Ai, cM, cE, cE, dir);
          if (nq >= 0) { edge.set(ka + ":" + nq, [A, nq]); edge.set(kb + ":" + nq, [B, nq]); }
        }
      }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P3, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C3, 3)); g.computeVertexNormals();
      const c = [ax / aw, ay / aw, az / aw], nl = Math.hypot(nx, ny, nzs) || 1, n = [nx / nl, ny / nl, nzs / nl];
      const mesh = new T.Mesh(g, frM); mesh.scale.setScalar(0.01); mesh.position.set(-c[0] * 0.01, -c[1] * 0.01, -c[2] * 0.01); mesh.castShadow = mesh.receiveShadow = true;
      const G = new T.Group(); G.add(mesh); X.g.add(G);
      const ops = [...outer].map((k) => [Math.hypot(VO[k * 3], VO[k * 3 + 2]), VO[k * 3 + 1]]);
      FR.push({ id: q, G, mesh, c, n, phi: Math.atan2(c[2], c[0]), area: aw, rim, edge: [...edge.values()], ops, lost: false, st: 0, tp: new T.Vector3(), tq: new T.Quaternion(), slot: 0, qf: new T.Quaternion(), lift: 0 });
    }
    // амсрын хэлтэрхий (амсрын хамгийн урт нум) үлдэнэ; ~18–32 % алдагдсан
    let rimF = 0; FR.forEach((f, k) => { if (f.rim > FR[rimF].rim) rimF = k; });
    const order = FR.map((_, k) => [k, r()]).filter((a) => a[0] !== rimF).sort((a, b) => a[1] - b[1]).map((a) => a[0]), nLost = Math.max(1, Math.round(FR.length * (0.18 + r() * 0.14)));
    order.slice(0, nLost).forEach((k) => (FR[k].lost = true));
    S.rimF = rimF; S.pres = FR.map((f, k) => (f.lost ? -1 : k)).filter((k) => k >= 0);
    // тавиур дээр: гадна тал дээш, санамсаргүй эргэлт, доод цэг элсэн дээр
    S.pres.forEach((k, s) => { const f = FR[k]; f.slot = s; _v.set(f.n[0], f.n[1], f.n[2]); f.qf.setFromUnitVectors(_v, UP); _q.setFromAxisAngle(UP, r() * TAU); f.qf.premultiply(_q);
      let mn = Infinity; const pa = f.mesh.geometry.attributes.position.array; for (let m = 0; m < pa.length; m += 9) { _v.set(pa[m] - f.c[0], pa[m + 1] - f.c[1], pa[m + 2] - f.c[2]).applyQuaternion(f.qf); mn = Math.min(mn, _v.y); } f.lift = -mn * 0.01 + 0.005;
      f.mesh.userData.pick = () => { const i = S.pres.indexOf(k); if (i >= 0) { X.setParam("frag", i + 1); I.onParam("frag"); } }; f.mesh.userData.tag = `Хэлтэрхий №${s + 1}`; });
    FR.forEach((f) => { f.G.visible = !f.lost; });
    // сүнс профиль (12 меридиан, 8 параллель)
    const segs = []; for (let m = 0; m < 12; m++) { const th = m / 12 * TAU; for (let k = 0; k < 30; k++) { const y0 = V.H * k / 30, y1 = V.H * (k + 1) / 30, r0 = V.R(y0), r1 = V.R(y1); segs.push([[r0 * Math.cos(th), y0, r0 * Math.sin(th)], [r1 * Math.cos(th), y1, r1 * Math.sin(th)]]); } }
    for (let p = 0; p < 8; p++) { const y = V.H * (p + 0.5) / 8, rr = V.R(y); for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, b = (k + 1) / 48 * TAU; segs.push([[rr * Math.cos(a), y, rr * Math.sin(a)], [rr * Math.cos(b), y, rr * Math.sin(b)]]); } }
    ghost.set(segs);
    for (let s = 0; s < MAXF; s++) if (!LB[s]) LB[s] = X.label("", [0, -50, 0]);
    LB.forEach((l, s) => { const k = S.pres[s]; if (k == null) { l.obj = null; l.show(false); } else { l.obj = FR[k].G; l.set("№" + (s + 1)); l.show(true); } });
  }
  /* ---- байрлал ---- */
  const slotPos = (s, out) => out.set(TRAY[0] - 1.55 + (s % 4) * 1.03, 0, TRAY[2] - 1.2 + Math.floor(s / 4) * 0.82);
  const sel = () => FR[S.pres[clamp((+P.frag | 0) - 1, 0, S.pres.length - 1)]];
  const kScale = () => (S.Rm > 0 ? S.Rm / V.Rr : 1);
  // тавиур дээрх байрлал: Δφ — жинхэнэ азимутаас зөрөх, Δh — өндрийн зөрүү (тэнхлэгийн координат)
  function standPose(f, dAz, dY, outP, outQ) { _v.set(f.c[0], f.c[1], f.c[2]).applyAxisAngle(UP, -dAz); _v.y += dY; outP.copy(_v.multiplyScalar(0.01)).applyAxisAngle(UP, -S.az0 * D2R).add(stG.position); outQ.setFromAxisAngle(UP, -S.az0 * D2R - dAz); }
  const wrapPi = (a) => ((a % TAU) + TAU + Math.PI) % TAU - Math.PI;
  const dAzOf = (f) => wrapPi((+P.az - S.az0) * D2R - f.phi);
  function targets() {
    const sf = sel();
    FR.forEach((f) => {
      if (f.lost) { if (S.fill) standPose(f, 0, 0, f.tp, f.tq); return; }
      if (f.st === 2) standPose(f, 0, 0, f.tp, f.tq);
      else if (f.st === 3) { const b = Math.PI / 2 - f.phi; _v.set(f.c[0], V.H - f.c[1], -f.c[2]).applyAxisAngle(UP, b).multiplyScalar(0.01).add(Cc); _v.y += 0.004; f.tp.copy(_v); _q.setFromAxisAngle(_v2.set(1, 0, 0), Math.PI); f.tq.setFromAxisAngle(UP, b).multiply(_q); }
      else if (f === sf && S.Rm > 0) { f.st = 1; standPose(f, dAzOf(f), +P.hy - f.c[1], f.tp, f.tq); }
      else { f.st = 0; slotPos(f.slot, f.tp); f.tp.y = SAND + f.lift + (f === sf ? 0.06 : 0); f.tq.copy(f.qf); }
    });
    FR.forEach((f) => { f.mesh.material = f.lost ? fillM : f === sf && f.st !== 2 ? selM : frM; });
    LB.forEach((l, s) => { const k = S.pres[s]; if (k != null) l.show(FR[k].st !== 2 && !S.fill); });
    if (FR[S.rimF] && FR[S.rimF].st !== 3) pts3.forEach((m) => (m.visible = false));
    stG.rotation.y = -S.az0 * D2R; ghost.line.visible = S.Rm > 0; ghost.line.scale.setScalar(0.01 * kScale());
    guess.scale.set(+P.Dg / 20, 1, +P.Dg / 20);
  }
  // байрлалын RMS: ирмэгийн цэгүүдийн |T(p) − p|² (+ диаметрийн алдааны r·(k − 1))
  function rmsPose(f, dAz, dY, only) {
    let s = 0, n = 0; const k1 = kScale() - 1;
    for (const [p, nq] of f.edge) { if (only && !only.has(nq)) continue; const r = Math.hypot(p[0], p[2]); s += (2 * r * Math.sin(dAz / 2)) ** 2 + dY * dY + (only ? 0 : (r * k1) ** 2); n++; }
    return n ? Math.sqrt(s / n) : NaN;
  }
  const attachedSet = () => new Set(FR.filter((f) => f.st === 2).map((f) => f.id));
  const numOf = (f) => `№${S.pres.indexOf(FR.indexOf(f)) + 1}`;
  function hSearch() {
    const f = sel(); if (!(S.Rm > 0)) return X.note("Эхлээд амсрын диаметр, тэнхлэгийг тогтоо (3 цэгээр R)", true); if (f.st === 2) return X.note("Энэ хэлтэрхий бэхлэгдсэн", true);
    if (f.ops.length < 3) { X.setParam("hy", Math.round(f.c[1])); targets(); dirty = true; return X.note("Ёроолын хэлтэрхий: хавтгай ёроол тул h = ёроолын түвшин — азимутыг ирмэгээр ол"); }
    const k = kScale(), pts = []; let best = 0, bv = Infinity;
    for (let hy = 0; hy <= Math.min(230, V.H + 10); hy += 2) { const dy = hy - f.c[1]; let s = 0; for (const [r, y] of f.ops) { const yy = y + dy, e = yy < 0 || yy > V.H ? 30 : r - k * V.R(yy); s += e * e; } const v = Math.sqrt(s / f.ops.length); pts.push([hy, v]); if (v < bv) { bv = v; best = hy; } }
    // нарийвчлах (±2 мм, 0.25 алхам)
    for (let hy = best - 2; hy <= best + 2; hy += 0.25) { const dy = hy - f.c[1]; let s = 0; for (const [r, y] of f.ops) { const yy = y + dy, e = yy < 0 || yy > V.H ? 30 : r - k * V.R(yy); s += e * e; } const v = Math.sqrt(s / f.ops.length); if (v < bv) { bv = v; best = hy; } }
    X.chartCfg({ x: "Төвийн өндөр h, мм", y: "Профилийн RMS зөрүү, мм", xr: [0, Math.min(230, V.H + 10)], lines: [{ y: TOL, n: `хүлцэл ${TOL} мм`, c: "#dc2626" }] }); X.plotSet(0, pts); X.plotSet(1, [[best, bv]]);
    X.setParam("hy", clamp(Math.round(best), 0, 230)); S.okH = 1; targets(); dirty = true; X.step(2);
    X.note(`Профилийн хайлт: h ≈ ${Math.round(best)} мм (RMS ${nf(bv, 2)} мм)${bv > TOL ? " — диаметр буруу эсвэл профиль шулуун (тодорхойгүй)" : ""}`, bv > TOL);
  }
  function aSearch() {
    const f = sel(); if (!(S.Rm > 0)) return X.note("Эхлээд тэнхлэгийг тогтоо", true); if (f.st === 2) return X.note("Энэ хэлтэрхий бэхлэгдсэн", true);
    if (!S.nAtt) return X.note("Бэхлэгдсэн хэлтэрхий алга: эхний хэлтэрхийн азимут чөлөөтэй (эргэлтийн тэгш хэм) — өндрөө олоод шууд «Тулгах»");
    const A = attachedSet(), dY = +P.hy - f.c[1]; if (!f.edge.some(([, q]) => A.has(q))) return X.note("Бэхлэгдсэн хэлтэрхийтэй нийтлэг ирмэггүй — эхлээд хөршийг нь байршуул", true);
    const pts = []; let best = 0, bv = Infinity;
    for (let a = 0; a < 360; a += 1) { const v = rmsPose(f, wrapPi((a - S.az0) * D2R - f.phi), dY, A); pts.push([a, v]); if (v < bv) { bv = v; best = a; } }
    X.chartCfg({ x: "Азимут, °", y: "Ирмэгийн RMS зай, мм", xr: [0, 360], lines: [{ y: TOL, n: `хүлцэл ${TOL} мм`, c: "#dc2626" }] }); X.plotSet(0, pts); X.plotSet(1, [[best, bv]]);
    X.setParam("az", best); X.step(3); targets(); dirty = true; X.note(`Ирмэгийн хайлт: азимут ${best}° (хөрштэй RMS ${nf(bv, 2)} мм)`);
  }
  function fit() {
    const f = sel(); if (!(S.Rm > 0)) return X.note("Эхлээд амсрын диаметр, тэнхлэгийг тогтоо", true); if (f.st === 2) return X.note("Аль хэдийн бэхлэгдсэн", true);
    const dY = +P.hy - f.c[1], first = !S.nAtt, dAz = first ? 0 : dAzOf(f), e = rmsPose(f, dAz, dY), nm = numOf(f);
    X.row([nm, +P.az, +P.hy, +(dAz * R2D).toFixed(1), +dY.toFixed(1), +fin(e, 99).toFixed(2), e <= TOL ? "бэхлэв" : "тохирохгүй"]);
    if (!(e <= TOL)) return X.note(`${nm}: ирмэгийн RMS ${nf(e, 2)} мм > ${TOL} мм — өндөр/азимутыг хайлтаар засах${Math.abs(kScale() - 1) > 0.015 ? `; диаметрийн алдаа ${nf((kScale() - 1) * 100, 1)} % нөлөөлж байна` : ""}`, true);
    if (first) S.az0 = ((+P.az - f.phi * R2D) % 360 + 360) % 360;
    f.st = 2; S.nAtt++; X.step(3);
    if (S.nAtt >= Math.ceil(S.pres.length * 0.7)) { S.okAtt = 1; X.step(4); }
    X.note(`${nm} бэхлэгдлээ (RMS ${nf(e, 2)} мм, ${S.adh === "b72" ? "Paraloid B-72" : S.adh === "epoxy" ? "эпокси" : "цианоакрилат"}) — ${S.nAtt}/${S.pres.length}`);
    const nx = S.pres.findIndex((k) => FR[k].st !== 2); if (nx >= 0) X.setParam("frag", nx + 1);
    targets(); dirty = true;
  }
  function rimAct() {
    const f = FR[S.rimF]; if (f.st === 2) return X.note("Амсрын хэлтэрхий бэхлэгдсэн байна");
    f.st = 3; X.setParam("frag", S.pres.indexOf(S.rimF) + 1); targets(); X.step(0); dirty = true;
    X.note(`Амсрын хэлтэрхий (${numOf(f)}, амсрын нум ≈ ${nf(f.rim * 7.5, 0)}°) диаграмм дээр — «Диаметрийн таамаг»-аар улаан тойргийг тулга`);
  }
  function r3Act() {
    const f = FR[S.rimF]; if (f.st !== 3 && !(S.Rm > 0)) return X.note("Эхлээд «Амсрыг диаграммд тавих»", true);
    const r = rng(S.seed + 101 + S.Rs.length * 13), pa = f.mesh.geometry.attributes.position.array, rimPts = [];
    for (let m = 0; m < pa.length; m += 3) if (Math.abs(pa[m + 1] - V.H) < 1e-3 && Math.hypot(pa[m], pa[m + 2]) > V.Rr - V.t / 2) rimPts.push([pa[m], pa[m + 2]]);
    const ang = (p) => Math.atan2(p[1], p[0]), a0 = ang([Math.cos(f.phi), Math.sin(f.phi)]);
    const uniq = [...new Map(rimPts.map((p) => [p[0].toFixed(2) + "," + p[1].toFixed(2), p])).values()].map((p) => [p, wrapPi(ang(p) - a0)]).sort((a, b) => a[1] - b[1]).map((a) => a[0]);
    if (uniq.length < 3) return X.note("Амсрын цэг хүрэлцэхгүй", true);
    const arcA = wrapPi(ang(uniq[uniq.length - 1]) - a0) - wrapPi(ang(uniq[0]) - a0);
    const pick3 = [uniq[0], uniq[Math.floor(uniq.length / 2)], uniq[uniq.length - 1]].map((p) => [p[0] + r.g() * 0.25, p[1] + r.g() * 0.25]), cr = circ3(...pick3);
    if (!cr) return X.note("Гурван цэг нэг шулуун дээр", true);
    S.Rs.push(cr.r); if (S.Rs.length > 12) S.Rs.shift(); S.Rm = mean(S.Rs); S.okR = Math.abs(S.Rm / V.Rr - 1) < 0.03 ? 1 : 0; X.step(1);
    const b = Math.PI / 2 - f.phi; pick3.forEach((p, i) => { _v.set(p[0], 0, -p[1]).applyAxisAngle(UP, b).multiplyScalar(0.01).add(Cc); _v.y += 0.03; pts3[i].position.copy(_v); pts3[i].visible = f.st === 3; });
    const c = Math.hypot(pick3[2][0] - pick3[0][0], pick3[2][1] - pick3[0][1]), h = cr.r - Math.sqrt(Math.max(0, cr.r * cr.r - c * c / 4));
    if (Math.abs(+P.Dg - 2 * V.Rr / 10) <= 1) S.okDg = 1;
    X.row(["амсар", +c.toFixed(1), +h.toFixed(2), +(arcA * R2D).toFixed(0), +cr.r.toFixed(2), +(S.Rm / 5).toFixed(2), `D, см (n = ${S.Rs.length})`]);
    X.result(`Амсрын 3 цэг (±0.25 мм) → тойрог: R = abc/(4K) = <b>${nf(cr.r, 2)} мм</b> (хөвч c = ${nf(c, 1)} мм, сагитта h = ${nf(h, 2)} мм; шалгалт R = c²/(8h) + h/2 = ${nf(c * c / (8 * h) + h / 2, 2)}). ` +
      `${S.Rs.length} хэмжилтийн дундаж R̄ = ${nf(S.Rm, 2)} мм → <b>D = ${nf(S.Rm / 5, 1)} см</b>${S.Rs.length > 1 ? ` (s = ${nf(sd(S.Rs), 2)} мм)` : ""}. Диаграммаар таамагласан ${nf(+P.Dg, 1)} см. ` +
      `Хадгалагдсан амсрын нум ≈ ${nf(arcA * R2D, 0)}° → <b>EVE = ${nf(arcA / TAU, 2)}</b>. Нум богино (&lt; 30°) бол R-ийн алдаа огцом өснө — давтан хэмжиж дунджил.` + scoreHTML());
    targets(); dirty = true;
  }
  const fillCol = (t) => (t === "same" ? "#b46a43" : t === "white" ? "#f3f1ec" : "#c9a184");
  function fillAct() {
    if (!S.okAtt) return X.note(`Нөхөхөөс өмнө ≥ 70 % хэлтэрхийг бэхэл (${S.nAtt}/${S.pres.length})`, true);
    S.fill = 1; S.tone = P.tone; fillM.color.copy(X.col(fillCol(P.tone)));
    FR.forEach((f) => { if (f.lost) { f.G.visible = true; standPose(f, 0, 0, f.tp, f.tq); f.G.position.copy(f.tp); f.G.position.y += 0.6; f.G.quaternion.copy(f.tq); } });
    S.okTone = P.tone === "dist" ? 1 : 0; X.step(5); targets(); dirty = true;
    X.note(P.tone === "dist" ? "Нөхөөс: тон доогуур — холоос нэгдмэл, ойроос ялгагдана" : P.tone === "same" ? "Анхаар: нөхөөс эх хэсгээс ялгагдахгүй — Венецийн хартийн 12-р зүйлд нийцэхгүй" : "Цагаан гипс: ялгагдах ч бүтэн дүр төрхийг тасалдуулна", P.tone !== "dist");
  }
  // Паппус: V = 2π·x̄·A (хагас огтлолын талбай A, түүний тэнхлэгээс зай x̄)
  function pappus() {
    let A = 0, Mx = 0, Aw = 0, Mw = 0; const dy = 0.5;
    for (let y = V.t; y < V.H; y += dy) { const ro = V.R(y), ri = Math.max(0, ro - V.t); A += ri * dy; Mx += ri * ri / 2 * dy; Aw += (ro - ri) * dy; Mw += (ro * ro - ri * ri) / 2 * dy; }
    Aw += V.foot * V.t; Mw += V.foot * V.foot / 2 * V.t;
    const xb = Mx / A, Vc = TAU * xb * A, xw = Mw / Aw, Vw = TAU * xw * Aw;
    const tot = FR.reduce((s, f) => s + f.area, 0), pres = S.pres.reduce((s, k) => s + FR[k].area, 0), rimTot = FR.reduce((s, f) => s + f.rim, 0), rimP = S.pres.reduce((s, k) => s + FR[k].rim, 0);
    return { A, xb, Vc, Aw, xw, Vw, pres: pres / tot, eve: rimP / Math.max(1, rimTot), m: Vw / 1000 * 1.8 };
  }
  function repAct() {
    if (!S.fill) return X.note("Эхлээд «Дутууг нөхөх»", true);
    const p = pappus(); S.rep = 1; X.step(6);
    X.row(["тайлан", +(p.pres * 100).toFixed(1), +p.eve.toFixed(2), +(p.Vc / 1e6).toFixed(2), +(p.Vw / 1e3).toFixed(0), +p.m.toFixed(0), "хадг.% · EVE · V, л · хана, см³ · масс, г"]);
    X.result(`<b>Сэргээн засварлалтын тайлан.</b> Хэлтэрхий ${FR.length} (олдсон ${S.pres.length}, бэхэлсэн ${S.nAtt}), D = ${nf(S.Rm / 5, 1)} см (жинхэнэ ${nf(V.Rr / 5, 1)}), H = ${V.H} мм, хана ${nf(V.t, 1)} мм. ` +
      `Хадгалагдсан гадаргуу <b>${nf(p.pres * 100, 1)} %</b>, амсрын EVE ${nf(p.eve, 2)}. Паппус: дотоод хагас огтлол A = ${nf(p.A / 100, 1)} см², x̄ = ${nf(p.xb, 1)} мм → <b>багтаамж V = 2π·x̄·A = ${nf(p.Vc / 1e6, 2)} л</b>; ` +
      `ханын эзлэхүүн ${nf(p.Vw / 1e3, 0)} см³ → бүтэн ваарны масс ≈ ${nf(p.m, 0)} г (ρ ≈ 1.8 г/см³, сургалтын утга). Цавуу: ${S.adh === "b72" ? "Paraloid B-72 (ацетонд уусна — буцаах боломжтой)" : "<b>буцаах боломжгүй</b> цавуу — зөвлөмжгүй"}; ` +
      `нөхөөс: ${S.tone === "dist" ? "тон доогуур, ялгагдах" : S.tone === "same" ? "ялгагдахгүй — ёс зүйн зөрчил" : "хурц ялгаатай"}.` + scoreHTML());
  }
  function score() { const p = [["диаграмм", S.okDg ? 10 : 0], ["R (3 цэг)", S.okR ? 15 : 0], ["эвлүүлэлт ≥ 70 %", S.okAtt ? 25 : 0], ["ялгагдах нөхөөс", S.okTone ? 15 : 0], ["буцаах цавуу", S.adh === "b72" && S.nAtt ? 10 : 0], ["тайлан", S.rep ? 25 : 0]]; return { p, s: p.reduce((a, q) => a + q[1], 0) }; }
  const scoreHTML = () => { const s = score(); return `<br>Оноо: ${s.p.map((q) => `${q[0]} ${q[1]}`).join(" · ")} → <b>${s.s}/100</b>`; };
  function drawBoard() {
    const f = sel(), key = [S.seed, S.nAtt, S.Rm, +P.frag, +P.az, +P.hy, S.fill, S.rep, S.az0, FR.map((g) => g.st).join("")].join("|"); if (!drawKey(bd.scr, key)) return;
    bd.scr.set((c, W) => {
      c.fillStyle = "#fffdf8"; c.fillRect(0, 0, W, 700);
      txt(c, `Олдвор: ваар (зохиомол) · хэлтэрхий ${FR.length}: олдсон ${S.pres.length}, бэхэлсэн ${S.nAtt}`, 20, 28, { f: F(24, 800) });
      txt(c, S.Rm > 0 ? `Тэнхлэг: R̄ = ${nf(S.Rm, 2)} мм (D = ${nf(S.Rm / 5, 1)} см, ${S.Rs.length} хэмжилт)` : "Тэнхлэг тогтоогоогүй — амсрын хэлтэрхийгээр R ол", 20, 66, { f: F(21, 700), c: S.Rm > 0 ? "#0f172a" : "#b91c1c" });
      const cols = 7, cw = (W - 40) / cols;
      S.pres.forEach((k, s) => { const g = FR[k], x = 20 + (s % cols) * cw, y = 100 + Math.floor(s / cols) * 96;
        c.fillStyle = g.st === 2 ? "#dcfce7" : g.st === 3 ? "#e0f2fe" : g.st === 1 ? "#fef3c7" : "#f5f5f4"; c.fillRect(x, y, cw - 10, 84); if (g === f) { c.strokeStyle = "#f59e0b"; c.lineWidth = 4; c.strokeRect(x, y, cw - 10, 84); }
        txt(c, `№${s + 1}${k === S.rimF ? " амсар" : ""}`, x + 8, y + 20, { f: F(18, 800) }); txt(c, `${nf(g.area / 100, 0)} см²`, x + 8, y + 46, { f: F(17, 600) });
        txt(c, g.st === 2 ? "бэхэлсэн" : g.st === 3 ? "диаграммд" : g.st === 1 ? "туршилт" : "тавиурт", x + 8, y + 70, { f: F(17, 700), c: g.st === 2 ? "#15803d" : "#57534e" }); });
      const y2 = 100 + Math.ceil(S.pres.length / cols) * 96 + 24;
      if (f && S.Rm > 0 && f.st !== 2) { const e = rmsPose(f, S.nAtt ? dAzOf(f) : 0, +P.hy - f.c[1]); txt(c, `Сонгосон ${numOf(f)}: азимут ${+P.az}°, төв h = ${+P.hy} мм → ирмэгийн RMS ${nf(e, 2)} мм ${e <= TOL ? "— тулгаж болно" : `(> ${TOL})`}`, 20, y2, { f: F(21, 800), c: e <= TOL ? "#15803d" : "#b45309" }); }
      if (S.fill) { const p = pappus(); txt(c, `Хадгалагдсан ${nf(p.pres * 100, 1)} % · EVE ${nf(p.eve, 2)} · V = 2π·x̄·A = ${nf(p.Vc / 1e6, 2)} л`, 20, y2 + 42, { f: F(21, 800), c: "#7c2d12" }); }
    });
  }
  function status() { const f = sel(); return S.Rm > 0 ? `Бэхэлсэн ${S.nAtt}/${S.pres.length} · сонгосон ${numOf(f)}` : "Амсрын хэлтэрхийгээр диаметр, тэнхлэгийг тогтоо"; }
  let S = null, dirty = true; const gT = gate(8);
  const fresh = (seed) => ({ seed, rimF: 0, pres: [], Rs: [], Rm: 0, az0: 0, nAtt: 0, fill: 0, tone: "", rep: 0, okDg: 0, okR: 0, okH: 0, okAtt: 0, okTone: 0, adh: "b72" });
  const I = {
    title: "Дижитал сэргээн засварлал: хэлтэрхий эвлүүлэх, амсрын диаметр, тэгш хэмээр нөхөх, эзлэхүүн",
    goal: "Хагарсан ваарны хэлтэрхийнүүдээс (зарим нь алдагдсан) <b>амсрын нумаар диаметр ба эргэлтийн тэнхлэгийг</b> тогтоож, хэлтэрхий бүрийг профиль (өндөр) ба хөрш ирмэгээр (азимут) <b>RMS ≤ 2.5 мм</b>-ээр тулгаж бэхэл; " +
      "дутууг эргэлтийн тэгш хэмээр <b>ялгагдахуйц</b> нөхөж, хадгалагдсан гадаргуугийн хувь, EVE, Паппусын томьёогоор багтаамжийг тооцож баримтжуул.",
    kit: ["Хэлтэрхийн тавиур (хүчилгүй хөөс, элсэн дэр)", "Амсрын диаграмм (диаметр 2–30 см, 10° хуваарь)", "Профилийн шаблон (самнуур), штангенциркуль", "Эвлүүлэх эргэдэг тавиур, түр тууз", "Цавуу: Paraloid B-72 (ацетонд 40–50 %), нөхөөсний гипс/пигмент", "3D сканнерын тор (хэлтэрхий бүр)"],
    theory: "<p><b>Амсрын диаметр:</b> амсрыг диаграммын тойрогтой тулгаж эсвэл нумын 3 цэгээр: R = abc/(4K) (a, b, c — гурвалжны тал, K — талбай); хөвч c, сагитта h-ээр R = c²/(8h) + h/2. " +
      "Нум богино үед h жижиг тул цэгийн ±0.25 мм алдаа R-д олон дахин өсөж нөлөөлнө — давтан хэмжиж дунджилна. <b>EVE</b> (estimated vessel equivalent) = хадгалагдсан амсрын нум / 360°.</p>" +
      "<p><b>Тулгалт:</b> профиль (хананы муруйлт r(h)) нь хэлтэрхийн өндрийг, хөрш хэлтэрхийн хагарлын ирмэг азимутыг тодорхойлно; RMS = √(Σ|T(pᵢ) − pᵢ|²/n), эргэлт Δφ-д |Δ| = 2r·sin(Δφ/2). Эхний хэлтэрхийн азимут чөлөөтэй (эргэлтийн тэгш хэм). " +
      "Диаметрийн алдаа ΔR/R нь ирмэг бүрд r·ΔR/R зөрүү өгнө. Профилийн шулуун (цилиндр) хэсэгт өндөр тодорхойгүй — хөрш ирмэгээр шийднэ.</p>" +
      "<p><b>Паппус–Гульдины II теорем:</b> V = 2π·x̄·A — хагас огтлолын талбай A ба түүний хүндийн төвөөс тэнхлэг хүртэлх зай x̄. Ханын эзлэхүүн, нягтаар (≈ 1.8 г/см³, сургалтын) массыг тооцно.</p>" +
      "<p><b>Ёс зүй:</b> Венецийн харти (1964) 12-р зүйл — нөхөөс бүхэлдээ зохицох ч эх хэсгээс ялгагдах; «6 фут / 6 инч» дүрэм — холоос нэгдмэл, ойроос ялгагдах. Материал буцаах боломжтой (Paraloid B-72), бүх нөхөөсийг баримтжуулна (ECCO, ICOM-CC). Тоон хүлцэл — сургалтын утга.</p>",
    safety: "Хэлтэрхийг нитрил бээлийтэй, зөөлөн дэвсгэр дээр, нэг удаад нэгийг барина; хагарлын ирмэгийг үрж бүү тулга (эвдэрнэ, мэдээлэл алдагдана). " +
      "Ацетон, Paraloid B-72-ын уусмалтай татах шүүгээ эсвэл сайн агааржуулалттай орчинд, нитрил бээлий, нүдний шилтэй ажилла; гал асаахгүй. Гипс зүлгэхэд FFP2 амны хаалт хэрэглэ.",
    steps: ["«Амсрыг диаграммд тавих», «Диаметрийн таамаг»-аар тойргийг тулга", "«3 цэгээр R» — диаметр, EVE, тэнхлэг", "Хэлтэрхий сонгож «Профилийн хайлт» (өндөр)", "«Ирмэгийн хайлт» (азимут) ба «Тулгах»", "≥ 70 % хэлтэрхийг бэхэл", "«Дутууг нөхөх» — ялгагдах тон", "«Тайлан»: хадгалагдсан %, EVE, Паппусын V"],
    params: [
      { k: "frag", n: "Хэлтэрхий №", min: 1, max: MAXF, step: 1, v: 1 },
      { k: "az", n: "Азимут (тавиур дээр)", u: "°", min: 0, max: 359, step: 1, v: 0 },
      { k: "hy", n: "Төвийн өндөр h", u: "мм", min: 0, max: 230, step: 1, v: 100 },
      { k: "Dg", n: "Диаметрийн таамаг (диаграмм)", u: "см", min: 6, max: 30, step: 0.5, v: 14 },
      { k: "adh", n: "Цавуу", opts: [["b72", "Paraloid B-72 (буцаах боломжтой)"], ["epoxy", "Эпокси (буцаахгүй)"], ["ca", "Цианоакрилат"]], v: "b72" },
      { k: "tone", n: "Нөхөөсний өнгө", opts: [["dist", "Тон доогуур (ойроос ялгагдана)"], ["same", "Эх өнгөтэй ижил"], ["white", "Цагаан гипс"]], v: "dist" },
    ],
    actions: [{ k: "rim", n: "Амсрыг диаграммд тавих", icon: "eye" }, { k: "r3", n: "3 цэгээр R", pri: true, icon: "rec" }, { k: "hs", n: "Профилийн хайлт", icon: "play" }, { k: "as", n: "Ирмэгийн хайлт", icon: "shuffle" }, { k: "fit", n: "Тулгах", pri: true, icon: "plus" }, { k: "fill", n: "Дутууг нөхөх", icon: "drop" }, { k: "rep", n: "Тайлан", icon: "rec" }, { k: "newv", n: "Шинэ олдвор", icon: "x" }],
    chart: { x: "Азимут, ° / өндөр, мм", y: "RMS зөрүү, мм", type: "both", series: [{ n: "Хайлтын муруй", c: "#2563eb" }, { n: "Хамгийн бага", c: "#dc2626" }] },
    cols: ["Хэлтэрхий", "Азимут, ° / хөвч", "h, мм / сагитта", "Δφ, ° / нум", "Δh, мм / R", "RMS, мм / D", "Дүн"],
    view: { pos: [-0.4, 6.8, 11.8], target: [-0.4, 0.8, 0.0] },
    reset() { const sd0 = S?.seed || 20260; S = fresh(sd0); build(); S.adh = P.adh; targets(); FR.forEach((f) => { f.G.position.copy(f.tp); f.G.quaternion.copy(f.tq); }); pts3.forEach((m) => (m.visible = false)); X.plotClear(); X.result(null); dirty = true; drawBoard(); setL(lbl, status()); },
    onParam(k) {
      if (k === "frag") FR.forEach((f) => { if (f.st === 1) f.st = 0; });
      if ((k === "az" || k === "hy") && sel().st === 3) { sel().st = 0; pts3.forEach((m) => (m.visible = false)); }
      if (k === "adh" && !S.nAtt) S.adh = P.adh;
      targets(); dirty = true;
    },
    onAction(k) {
      if (k === "rim") rimAct(); else if (k === "r3") r3Act(); else if (k === "hs") hSearch(); else if (k === "as") aSearch(); else if (k === "fit") fit();
      else if (k === "fill") fillAct(); else if (k === "rep") repAct();
      else if (k === "newv") { S = fresh((Math.imul(S.seed, 1103515245) + 12345) >>> 1 || 7); build(); S.adh = P.adh; targets(); X.plotClear(); X.result(null); pts3.forEach((m) => (m.visible = false)); X.note(`Шинэ олдвор: ${FR.length} хэлтэрхий (${S.pres.length} олдсон)`); }
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05); const a = 1 - Math.exp(-7 * dt);
      for (const f of FR) { if (!f.G.visible) continue; f.G.position.lerp(f.tp, a); f.G.quaternion.slerp(f.tq, a); }
      if (gT(dt) && dirty) { dirty = false; drawBoard(); setL(lbl, status()); }
    },
    read() {
      const f = sel(), e = f && S.Rm > 0 && f.st !== 2 ? rmsPose(f, S.nAtt ? dAzOf(f) : 0, +P.hy - f.c[1]) : NaN;
      return [["Хэлтэрхий (олдсон)", `${FR.length} (${S.pres.length})`], ["Бэхэлсэн", `${S.nAtt}/${S.pres.length}`], ["R̄ (D)", S.Rm > 0 ? `${nf(S.Rm, 2)} (${nf(S.Rm / 5, 1)} см)` : "—", "мм"], ["Сонгосон ирмэгийн RMS", nf(e, 2), "мм"],
        ["Ханын зузаан", nf(V.t, 1), "мм"], ["Диаграммын таамаг", nf(+P.Dg, 1), "см"]];
    },
    snap: () => ({ seed: S.seed, Rs: S.Rs.slice(0, 12), az0: S.az0, st: FR.map((f) => f.st), f: { fill: S.fill, rep: S.rep, okDg: S.okDg, okR: S.okR, okH: S.okH, okAtt: S.okAtt, okTone: S.okTone }, tone: S.tone, adh: S.adh }),
    load(o) {
      if (!o) return; const seed = seedOf(o.seed); if (seed !== S.seed) { S = fresh(seed); build(); }
      S.Rs = arrOf(o.Rs, 12, (v) => clamp(fin(+v, 0), 0, 500)).filter((v) => v > 1); S.Rm = S.Rs.length ? mean(S.Rs) : 0; S.az0 = ((fin(+o.az0, 0) % 360) + 360) % 360;
      const st = arrOf(o.st, FR.length, (v) => clamp(Math.round(fin(+v, 0)), 0, 3)); FR.forEach((f, k) => { f.st = f.lost ? 0 : st[k] ?? 0; });
      Object.assign(S, numK(Object.assign({}, o.f || {}), { fill: 0, rep: 0, okDg: 0, okR: 0, okH: 0, okAtt: 0, okTone: 0 }));
      S.nAtt = FR.filter((f) => f.st === 2).length; S.tone = ["dist", "same", "white"].includes(o.tone) ? o.tone : ""; S.adh = ["b72", "epoxy", "ca"].includes(o.adh) ? o.adh : "b72";
      fillM.color.copy(X.col(fillCol(S.tone))); FR.forEach((f) => { if (f.lost) f.G.visible = !!S.fill; });
      targets(); dirty = true;
    },
    // сольж хэрэглэдэг материал (selM, fillM, frM) нь тухайн үед mesh-д холбогдоогүй байж болно — өөрөө чөлөөлнө
    dispose() { for (const f of FR) f.mesh.geometry.dispose(); FR = []; frM.dispose(); fillM.dispose(); selM.dispose(); chM.map?.dispose(); chM.dispose(); loopG.dispose(); guess.material.dispose(); ghost.line.geometry.dispose(); ghost.line.material.dispose(); },
  };
  shadow(tray); shadow(stand); return I;
};

/* ======================= find — RTI (хөдлөх гэрэл), ул мөр илрүүлэх, морфометр, хэв шинж ======================= */
M.find = (X) => {
  const P = X.p, TS = LOW() ? 256 : 512, FC = [-1.9, 0, 0.4], TOP = 0.42, DOME = 2.7;
  // rough — гадаргуугийн бичил налуугийн RMS (tanβ), alb — альбедо (өнгө, хаг, патина)-гийн «шуугиан» (сургалтын утга)
  const OB = {
    stele: { n: "Бичээст чулууны хэлтэрхий (боржин, 300×220 мм) — зохиомол тэмдэг", s: "Бичээст чулуу", W: 300, H: 220, rough: 0.12, alb: 0.16, side: "#6b665e",
      ms: [["sh", "Тэмдгийн өндөр", "мм", 0.25], ["gw", "Ховилын өргөн", "мм", 0.1], ["gd", "Ховилын гүн", "мм", 0.06], ["ls", "Мөр хоорондын зай", "мм", 0.3]],
      cls: ["A — сийлж зүссэн (V огтлол, d/w ≥ 0.35)", "B — цохиж товшсон (U огтлол, 0.15 ≤ d/w < 0.35)", "C — хусаж зурсан (гүехэн, d/w < 0.15)"] },
    mirror: { n: "Хүрэл толь, ар тал (Ø ≈ 12 см) — зохиомол хээ", s: "Хүрэл толь", W: 140, H: 140, rough: 0.04, alb: 0.3, side: "#5d6b4f",
      ms: [["D", "Диаметр D", "мм", 0.05], ["rt", "Хөвчийн зузаан", "мм", 0.05], ["kd", "Товчны диаметр", "мм", 0.05], ["kh", "Товчны өндөр", "мм", 0.05]],
      cls: ["A — өргөн хөвчтэй (хөвч ≥ 4.5 мм)", "B — нимгэн хөвч, өндөр товч (h/d ≥ 0.4)", "C — нимгэн хөвч, намхан товч"] },
    tool: { n: "Цахиуран зэвсэг (ялтас/ир/хусуур, ~10 см) — зохиомол", s: "Чулуун зэвсэг", W: 130, H: 80, rough: 0.06, alb: 0.05, side: "#4b4a52",
      ms: [["L", "Урт L", "мм", 0.05], ["Wd", "Өргөн W", "мм", 0.05], ["Th", "Зузаан Th", "мм", 0.05], ["al", "Ирмэгийн өнцөг α", "°", 2]],
      cls: ["A — ир хутга (L/W ≥ 2, α ≤ 45°)", "B — хусуур (засвартай эгц ирмэг, α ≥ 55°)", "C — ялтас (бусад)"] },
  };
  const ob = () => OB[P.obj] || OB.stele;
  // ---- 3D: хар хилэн дэвсгэр, хагас бөмбөрцөг (RTI dome), чийдэн, зенит камер, хар бөмбөлөг ----
  const cloth = X.rbox(4.6, 0.06, 3.6, 0.03, "#111111", { r: 1 }); X.add(cloth, FC[0], 0, FC[2]); X.tag(cloth, "Хар хилэн дэвсгэр — сарнисан гэрлийн ойлтыг бууруулна");
  const plinth = X.rbox(3.4, TOP - 0.06, 2.6, 0.04, "#262626", { r: 0.8 }); X.add(plinth, FC[0], 0.06, FC[2]);
  const domeL = segLines(X, "#94a3b8", 700, 0.45); X.add(domeL.line, FC[0], TOP, FC[2]);
  { const s = []; for (let m = 0; m < 16; m++) { const a = m / 16 * TAU; for (let k = 0; k < 12; k++) { const e0 = k / 12 * Math.PI / 2, e1 = (k + 1) / 12 * Math.PI / 2; s.push([[DOME * Math.cos(e0) * Math.cos(a), DOME * Math.sin(e0), -DOME * Math.cos(e0) * Math.sin(a)], [DOME * Math.cos(e1) * Math.cos(a), DOME * Math.sin(e1), -DOME * Math.cos(e1) * Math.sin(a)]]); } }
    for (const e of [15, 30, 45, 65]) for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, b = (k + 1) / 48 * TAU, c = Math.cos(e * D2R) * DOME, y = Math.sin(e * D2R) * DOME; s.push([[c * Math.cos(a), y, -c * Math.sin(a)], [c * Math.cos(b), y, -c * Math.sin(b)]]); } domeL.set(s); }
  const lampM = own(X, "#fff7d6", { e: "#fff3b0", ei: 1.6 }), lamp = X.sphere(0.12, lampM, { seg: 14 }); X.g.add(lamp); X.tag(lamp, "LED чийдэн (хагас бөмбөрцөг дагуу хөдөлнө): өндөр el, азимут az");
  const rayG = new T.BufferGeometry(), rayP = new Float32Array(6); rayG.setAttribute("position", new T.BufferAttribute(rayP, 3)); const rayL = new T.Line(rayG, new T.LineBasicMaterial({ color: X.col("#f59e0b"), transparent: true, opacity: 0.7 })); rayL.frustumCulled = false; X.g.add(rayL);
  const col = X.cyl(0.07, 0.07, 3.6, "#a3a3a3", { m: 0.7, r: 0.3 }); X.add(col, FC[0] + 2.0, 0.06, FC[2] - 1.5); const arm = X.box(2.1, 0.1, 0.1, "#737373", { m: 0.5 }); X.add(arm, FC[0] + 1.0, 3.55, FC[2] - 1.5);
  const zcam = X.rbox(0.6, 0.45, 0.5, 0.05, "#111827", { r: 0.5 }); X.add(zcam, FC[0], 3.2, FC[2] - 1.5); const zl = X.cyl(0.14, 0.15, 0.35, "#1f2937", { m: 0.4 }); X.add(zl, FC[0], 2.88, FC[2] - 1.5);
  X.tag(zcam, "Зенит камер (хөдөлгөөнгүй, RAW, гар фокус): бүх зураг ижил байрлалаас — RTI-ийн нөхцөл");
  const sphM = own(X, "#050505", { r: 0.05, m: 0.2 }); [-1, 1].forEach((s) => { const b = X.sphere(0.09, sphM, { seg: 20 }); b.position.set(FC[0] + s * 1.45, TOP + 0.09, FC[2] + 1.0); X.g.add(b); X.tag(b, "Хар гялгар бөмбөлөг: тусгалын толбоор гэрлийн чиглэлийг (highlight RTI) тодорхойлно"); });
  const bd = board(X, 5.2, 3.1, { px: 1100, y: 0.9 }); X.add(bd.g, 3.6, 0, -2.3, -0.25); X.tag(bd.g, "RTI харагч ба морфометрийн самбар");
  const lbl = X.label("", [FC[0], 3.9, FC[2]], { cls: "big" });
  // ---- шейдер: heightmap → normal; гэрэлтүүлгийн горим ----
  const VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
  // tN: RGB — нормал (CPU-д тооцсон), A — өндөр (сүүдэрт); tA: RGB — альбедо, A — маск (≥ 0.5) + гялгар
  const FS = "uniform sampler2D tN;uniform sampler2D tA;uniform vec3 uL;uniform float uMode;uniform float uGain;uniform vec2 uPx;uniform vec2 uT;uniform float uHr;uniform float uSh;varying vec2 vUv;" +
    "void main(){vec4 a0=texture2D(tA,vUv);if(a0.a<0.45)discard;float gl=clamp((a0.a-0.5)*2.0,0.0,1.0);vec4 t0=texture2D(tN,vUv);" +
    "vec3 n=normalize(t0.rgb*2.0-1.0);vec3 l=normalize(uL);float d=max(dot(n,l),0.0);" +
    "float sh=1.0;if(uSh>0.5){float lx=length(l.xy);if(lx>0.001){vec2 dv=l.xy/lx*uT*2.0;float h0=t0.a*uHr;float tg=l.z/lx;for(int i=1;i<=14;i++){float hh=texture2D(tN,vUv+dv*float(i)).a*uHr-h0;if(hh>float(i)*2.0*uPx.x*tg+0.02){sh=0.3;break;}}}}" +
    "vec3 alb=pow(a0.rgb,vec3(2.2));vec3 hv=normalize(l+vec3(0.0,0.0,1.0));float nh=max(dot(n,hv),0.0);vec3 c;" +
    "if(uMode<0.5){c=alb*(0.1+0.95*d*sh)+vec3(pow(nh,24.0)*(0.08+gl*0.5)*sh);}" +
    "else if(uMode<1.5){c=vec3(0.06+0.22*d*sh)+vec3(pow(nh,70.0)*(0.9+gl*2.5)*sh);}" +
    "else if(uMode<2.5){c=pow(n*0.5+0.5,vec3(2.2));}" +
    "else{vec3 ng=normalize(vec3(n.xy*uGain,n.z));c=vec3(0.7)*(0.06+0.94*max(dot(ng,l),0.0));}" +
    "gl_FragColor=vec4(pow(clamp(c,0.0,1.0),vec3(1.0/2.2)),1.0);}";
  const U = { tN: { value: null }, tA: { value: null }, uL: { value: new T.Vector3(0, 0, 1) }, uMode: { value: 0 }, uGain: { value: 3 }, uPx: { value: new T.Vector2(1, 1) }, uT: { value: new T.Vector2(1 / TS, 1 / TS) }, uHr: { value: 1 }, uSh: { value: 1 } };
  const surfM = new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS });
  let surf = null, skirt = null, texH = null, texA = null;
  const mkL = segLines(X, "#22d3ee", 260, 1), msL = segLines(X, "#f43f5e", 8, 1); X.g.add(mkL.line, msL.line); const msLb = [0, 1, 2, 3].map(() => X.label("", [0, -50, 0]));

  /* ---- олдвор: heightmap (мм), альбедо, гялгар (ашиглалтын элэгдэл), ул мөрүүд ---- */
  let O = null, TR = [], G = null, truth = null;
  const seg2 = (px, py, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1, t = clamp(((px - a[0]) * vx + (py - a[1]) * vy) / l2, 0, 1); return Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t); };
  function gen() {
    O = ob(); const r = rng(S.seed), nz = vnoise(S.seed + 11), fbm = (x, y) => (nz(x, y) + 0.5 * nz(x * 2.1 + 5, y * 2.1) + 0.25 * nz(x * 4.3, y * 4.3 + 9)) / 1.75;
    TR = []; truth = {};
    const st = []; // штрих: {a, b, w, d, prof (V|U|R — гүдгэр нуруу), tr (ул мөрийн индекс)}
    let base, mask = () => true, gloss = () => 0, albF;
    if (O === OB.stele) {
      const tech = Math.floor(r() * 3), prof = ["V", "U", "S"][tech], wide = [3, 4.5, 3.5][tech], cols = [-105, -40, 25, 90], rowsY = [70, 25, -20, -65], worn = Math.floor(r() * 4);
      cols.forEach((cx, ci) => rowsY.forEach((cy) => { if (r() < 0.18) return; const ns = 2 + Math.floor(r() * 3), tr = TR.length, strokes = [];
        const dep = ci === worn ? 0.18 + r() * 0.1 : prof === "S" ? 0.25 + r() * 0.15 : prof === "U" ? 0.8 + r() * 0.4 : 1.3 + r() * 0.5, w = wide * (0.85 + r() * 0.3);
        for (let s = 0; s < ns; s++) { const a = [cx + (r() - 0.5) * 26, cy + (r() - 0.5) * 32], ang = (Math.floor(r() * 4) * 45 + (r() - 0.5) * 20) * D2R, len = 12 + r() * 16, b = [a[0] + Math.cos(ang) * len, a[1] + Math.sin(ang) * len]; st.push({ a, b, w, d: dep, prof, tr }); strokes.push((ang * R2D + 360) % 180); }
        const tb = prof === "V" ? 2 * dep / w : prof === "U" ? dep / (0.12 * w) : 2 * dep / w;
        TR.push({ x: cx, y: cy, phis: strokes, tb, kind: ci === worn ? "элэгдсэн тэмдэг" : "тэмдэг", gl: false, sz: 34, found: false }); }));
      const oil = [(r() - 0.5) * 120, (r() - 0.5) * 80]; gloss = (x, y) => Math.max(0.05, 0.9 * Math.exp(-(((x - oil[0]) / 34) ** 2) - (((y - oil[1]) / 26) ** 2)));
      TR.push({ x: oil[0], y: oil[1], phis: [0], tb: 0, kind: "тос түрхсэн өнгөлгөө (зан үйл)", gl: true, sz: 60, found: false });
      truth = { sh: 30 + r() * 6, gw: mean(st.map((q) => q.w)), gd: mean(st.filter((q) => TR[q.tr].kind === "тэмдэг").map((q) => q.d)) || 0.5, ls: 65 }; truth.cls = prof === "V" ? 0 : prof === "U" ? 1 : 2;
      truth.dw = truth.gd / truth.gw;
      base = (x, y) => 2.2 * (fbm(x / 70, y / 70) - 0.5) + 0.55 * (fbm(x / 2.6, y / 2.6) - 0.5);
      const lich = (x, y) => clamp((fbm(x / 25 + 30, y / 25) - 0.62) * 5, 0, 1);
      albF = (x, y, out) => { const g = 0.45 + 0.25 * (nz(x / 1.3, y / 1.3) - 0.5) + 0.1 * (fbm(x / 40, y / 40) - 0.5), l = lich(x, y); out[0] = lerp(g * 1.02, 0.62, l); out[1] = lerp(g, 0.6, l); out[2] = lerp(g * 0.95, 0.36, l); };
    } else if (O === OB.mirror) {
      const D = 108 + r() * 24, Rm = D / 2, rt = 3 + r() * 3.2, kd = 14 + r() * 8, kh = 4 + r() * 6;
      truth = { D, rt, kd, kh }; truth.cls = rt >= 4.5 ? 0 : kh / kd >= 0.4 ? 1 : 2;
      mask = (x, y) => Math.hypot(x, y) <= Rm;
      base = (x, y) => { const rr = Math.hypot(x, y), th = Math.atan2(y, x); let h = rr > Rm - 5 ? rt : 2; h += rr > Rm - 5 - 1.2 && rr <= Rm - 5 ? (rt - 2) * (rr - (Rm - 6.2)) / 1.2 : 0;
        h += 0.8 * Math.exp(-(((rr - (Rm - 12)) / 1.3) ** 2)) + 0.6 * Math.exp(-(((rr - 22) / 1.1) ** 2));
        if (rr > 25 && rr < Rm - 15) h += 0.7 * Math.max(0, Math.cos(8 * th + 0.3 * Math.sin(rr / 3))) ** 5;
        if (rr < kd / 2) h += kh * Math.sqrt(Math.max(0, 1 - (rr / (kd / 2)) ** 2)); h -= 0.3 * Math.max(0, fbm(x / 2.3, y / 2.3) - 0.62) * 5; return h + 0.15 * (fbm(x / 3, y / 3) - 0.5); };
      for (let k = 0; k < 8; k++) { const th = (k / 8 + r() * 0.05) * TAU, rr = Rm - 8.5, a = [Math.cos(th) * rr, Math.sin(th) * rr], ang = th + (r() < 0.5 ? 0 : Math.PI / 2), b = [a[0] + Math.cos(ang) * 6, a[1] + Math.sin(ang) * 6];
        st.push({ a, b, w: 1.2, d: 0.07 + r() * 0.05, prof: "V", tr: TR.length }); TR.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, phis: [(ang * R2D + 360) % 180], tb: 2 * 0.09 / 1.2, kind: "бүдэг сийлбэр", gl: false, sz: 9, found: false }); }
      gloss = (x, y) => { const rr = Math.hypot(x, y); return rr < kd / 2 + 2 ? 0.9 : rr > Rm - 5 ? 0.35 : 0.1; };
      TR.push({ x: 0, y: 0, phis: [0], tb: 0, kind: "товчны өнгөлгөө (элэгдэл)", gl: true, sz: kd + 4, found: false });
      albF = (x, y, out) => { const p = clamp((fbm(x / 14, y / 14) - 0.4) * 2.4, 0, 1), c = clamp((fbm(x / 4 + 9, y / 4) - 0.6) * 4, 0, 1); out[0] = lerp(0.52, 0.3, p) * (1 - c * 0.3); out[1] = lerp(0.4, 0.5, p); out[2] = lerp(0.24, 0.38, p); };
    } else {
      const ratio = r() < 0.45 ? 2.1 + r() * 0.8 : 1.3 + r() * 0.5, L = 82 + r() * 36, Wd = L / ratio, alpha = r() < 0.4 ? 58 + r() * 14 : 26 + r() * 22, Th = clamp(Wd * (0.16 + r() * 0.1), 6, 16);
      truth = { L, Wd, Th, al: alpha }; truth.cls = alpha >= 55 ? 1 : ratio >= 2 && alpha <= 45 ? 0 : 2;
      const sup = (x, y) => (Math.abs(x) / (L / 2)) ** 2.4 + (Math.abs(y + 0.08 * x * x / L) / (Wd / 2)) ** 2.2;
      mask = (x, y) => sup(x, y) <= 1; const ta = Math.tan(alpha * D2R);
      const edgeD = (x, y) => Math.max(0, (1 - sup(x, y)) * Math.min(L, Wd) / 4.4);
      const scars = []; for (let k = 0; k < 10; k++) scars.push([(r() - 0.5) * L * 0.8, (r() - 0.5) * Wd * 0.7, 9 + r() * 12, 0.6 + r() * 1.0]);
      base = (x, y) => { const e = edgeD(x, y); let h = Th * (1 - Math.exp(-ta * e / Th)); for (const [sx, sy, sr, sd] of scars) { const d = Math.hypot(x - sx, y - sy); if (d < sr) h -= sd * (1 - (d / sr) ** 2); } return Math.max(0.2, h) + 0.08 * (fbm(x / 1.5, y / 1.5) - 0.5); };
      // нуруу (arête): хөрш сорвины хил — гүдгэр штрих
      for (let k = 0; k + 1 < scars.length && TR.length < 7; k++) { const A = scars[k], B = scars[k + 1], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; if (!mask(mx, my) || sup(mx, my) > 0.7) continue; const ang = Math.atan2(B[1] - A[1], B[0] - A[0]) + Math.PI / 2, a = [mx - Math.cos(ang) * 8, my - Math.sin(ang) * 8], b = [mx + Math.cos(ang) * 8, my + Math.sin(ang) * 8];
        st.push({ a, b, w: 2.4, d: -(0.25 + r() * 0.25), prof: "R", tr: TR.length }); TR.push({ x: mx, y: my, phis: [(ang * R2D + 360) % 180], tb: 0.3, kind: "сорвины нуруу", gl: false, sz: 18, found: false }); }
      // цохилтын долгион (бүдэг, концентрик): нэг ул мөр
      const px0 = -L * 0.42, rip = []; for (let k = 1; k <= 5; k++) { const rr = 6 + k * 4; st.push({ a: [px0 + rr * Math.cos(-0.5), rr * Math.sin(-0.5)], b: [px0 + rr * Math.cos(0.5), rr * Math.sin(0.5)], w: 1.4, d: 0.05, prof: "V", tr: TR.length }); rip.push(90); }
      TR.push({ x: px0 + 14, y: 0, phis: rip, tb: 2 * 0.05 / 1.4, kind: "цохилтын долгион", gl: false, sz: 22, found: false });
      gloss = (x, y) => (y < 0 && edgeD(x, y) < 3.5 && Math.abs(x) < L * 0.3 ? 0.95 : 0.05);
      TR.push({ x: 0, y: -Wd * 0.38, phis: [0], tb: 0, kind: "ирмэгийн өнгөлгөө (ашиглалт)", gl: true, sz: L * 0.6, found: false });
      albF = (x, y, out) => { const g = 0.3 + 0.12 * (fbm(x / 6, y / 6) - 0.5) + 0.06 * nz(x / 0.8, y / 0.8); out[0] = g * 0.95; out[1] = g * 0.95; out[2] = g * 1.08; };
    }
    // ---- heightmap → нормал (төвийн ялгавар, мм) + өндөр (A); альбедо + маск/гялгар (A) → DataTexture ----
    const W = O.W, Hh = O.H, N = TS, hm = new Float32Array(N * N), msk = new Uint8Array(N * N), A = new Uint8Array(N * N * 4), Nd = new Uint8Array(N * N * 4), q = [0, 0, 0];
    let hmin = Infinity, hmax = -Infinity;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -W / 2 + (i + 0.5) / N * W, y = -Hh / 2 + (j + 0.5) / N * Hh, k = j * N + i; if (!mask(x, y)) continue; msk[k] = 1;
      let h = base(x, y);
      for (const s of st) { const d = seg2(x, y, s.a, s.b), hw = s.w / 2; if (d >= hw) continue; const u = d / hw;
        h -= s.prof === "V" ? s.d * (1 - u) : s.prof === "U" ? s.d * clamp((1 - u) / 0.24, 0, 1) : s.prof === "R" ? s.d * (1 - u * u) : s.d * (1 - u * u) * 0.9; }
      hm[k] = h; hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
      albF(x, y, q); A[k * 4] = clamp(q[0] * 255, 0, 255); A[k * 4 + 1] = clamp(q[1] * 255, 0, 255); A[k * 4 + 2] = clamp(q[2] * 255, 0, 255);
      A[k * 4 + 3] = 128 + Math.round(clamp(gloss(x, y), 0, 1) * 127);
    }
    const hr = Math.max(0.5, hmax - hmin), px = W / N, py = Hh / N, hAt = (i, j, k0) => { const k = clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1); return msk[k] ? hm[k] : hm[k0]; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (!msk[k]) { Nd[k * 4] = Nd[k * 4 + 1] = 128; Nd[k * 4 + 2] = 255; continue; }
      const gx = (hAt(i + 1, j, k) - hAt(i - 1, j, k)) / (2 * px), gy = (hAt(i, j + 1, k) - hAt(i, j - 1, k)) / (2 * py), l = Math.hypot(gx, gy, 1);
      Nd[k * 4] = Math.round((-gx / l * 0.5 + 0.5) * 255); Nd[k * 4 + 1] = Math.round((-gy / l * 0.5 + 0.5) * 255); Nd[k * 4 + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); Nd[k * 4 + 3] = Math.round((hm[k] - hmin) / hr * 255); }
    if (texH) texH.dispose(); if (texA) texA.dispose();
    texH = new T.DataTexture(Nd, N, N, T.RGBAFormat); texH.magFilter = T.LinearFilter; texH.minFilter = T.LinearFilter; texH.generateMipmaps = false; texH.needsUpdate = true;
    texA = new T.DataTexture(A, N, N, T.RGBAFormat); texA.magFilter = T.LinearFilter; texA.minFilter = T.LinearFilter; texA.generateMipmaps = false; texA.needsUpdate = true;
    U.tN.value = texH; U.tA.value = texA; U.uHr.value = hr; U.uPx.value.set(px, py);
    if (surf) { X.g.remove(surf); surf.geometry.dispose(); } if (skirt) { X.g.remove(skirt); skirt.geometry.dispose(); }
    surf = new T.Mesh(new T.PlaneGeometry(W / 100, Hh / 100), surfM); surf.rotation.x = -Math.PI / 2; const th = (O === OB.tool ? 0.04 : O === OB.mirror ? 0.03 : 0.25); surf.position.set(FC[0], TOP + th, FC[2]); X.g.add(surf);
    X.tag(surf, O.n);
    skirt = O === OB.stele ? X.box(W / 100 - 0.004, th - 0.004, Hh / 100 - 0.004, O.side, { r: 0.9 }) : X.cyl(O === OB.mirror ? truth.D / 200 - 0.002 : 0.01, O === OB.mirror ? truth.D / 200 - 0.002 : 0.01, th - 0.004, O.side, { r: 0.6, m: O === OB.mirror ? 0.5 : 0 }); X.add(skirt, FC[0], TOP, FC[2]); skirt.visible = O !== OB.tool;
    G = { W, H: Hh, th };
    TR.forEach((t) => (t.found = false)); drawMarks(); drawMeas();
  }
  const loc = (x, y, dy = 0.004) => [FC[0] + x / 100, TOP + G.th + dy, FC[2] - y / 100];   // олдворын (мм) → дэлхийн
  function drawMarks() { const L = []; for (const t of TR) { if (!t.found) continue; const h = t.sz / 2; const c = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([dx, dy]) => loc(t.x + dx, t.y + dy, 0.01)); for (let i = 0; i < 4; i++) L.push([c[i], c[(i + 1) % 4]]); } mkL.set(L); }
  // хэмжилтийн шугам (объект бүрд 4)
  function measGeo(k) {
    const t = truth;
    if (O === OB.tool) return k === "L" ? [[-t.L / 2, 0], [t.L / 2, 0]] : k === "Wd" ? [[0, -t.Wd / 2], [0, t.Wd / 2]] : k === "Th" ? [[t.L * 0.1, 0], [t.L * 0.1, 0], t.Th] : [[t.L * 0.2, -t.Wd / 2], [t.L * 0.2, -t.Wd / 2 + 6]];
    if (O === OB.mirror) return k === "D" ? [[-t.D / 2, 0], [t.D / 2, 0]] : k === "rt" ? [[0, t.D / 2 - 5], [0, t.D / 2]] : k === "kd" ? [[-t.kd / 2, -3], [t.kd / 2, -3]] : [[0, 0], [0, 0], t.kh];
    const g = TR.find((q) => q.kind === "тэмдэг") || TR[0] || { x: 0, y: 0 };
    return k === "sh" ? [[g.x + 18, g.y - t.sh / 2], [g.x + 18, g.y + t.sh / 2]] : k === "gw" ? [[g.x - t.gw / 2, g.y - 18], [g.x + t.gw / 2, g.y - 18]] : k === "gd" ? [[g.x, g.y - 18], [g.x, g.y - 18], -t.gd * 3] : [[-105, -92], [-40, -92]];
  }
  function drawMeas() {
    const L = [], ks = O.ms.map((m) => m[0]);
    ks.forEach((k, i) => { const m = S.ms[k]; if (!m || !m.length) { msLb[i].show(false); return; } const g = measGeo(k), a = loc(g[0][0], g[0][1], 0.02), b = loc(g[1][0], g[1][1], 0.02 + (g[2] ? g[2] / 100 : 0)); L.push([a, b]);
      msLb[i].pos = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 0.12, (a[2] + b[2]) / 2]; msLb[i].set(`${O.ms[i][1]}: ${nf(mean(m), O.ms[i][2] === "°" ? 1 : 2)} ${O.ms[i][2]}`); msLb[i].show(true); });
    for (let i = ks.length; i < 4; i++) msLb[i].show(false); msL.set(L);
  }
  /* ---- гэрэл ба тодрол (сургалтын загвар) ---- */
  const lightDir = () => { const el = clamp(+P.el, 1, 90) * D2R, az = (+P.az) * D2R; return [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)]; };
  const MODES = ["photo", "spec", "norm", "gain"], GLC = 0.55 * Math.sin(35 * D2R);   // GLC — гялгар ул мөрийн босго (el = 35°)
  const mode = () => (S.rti ? Math.max(0, MODES.indexOf(P.mode)) : 0);
  // C = M·tanβ·cot(el)·|sin(az − φ)|; бөөгнөрөл K = ½M·tanβ_r·cot(el) + альбедо (зөвхөн «зураг»); нормал: чиглэлээс үл хамаарна
  function contrast(t) {
    const md = mode(), el = clamp(+P.el, 1, 90) * D2R, ct = 1 / Math.tan(el), az = +P.az, g = +P.gain;
    // гялгар (өнгөлгөөний) ул мөр: зенит камерт тусгалын толбо зөвхөн өндөр гэрэлд (el ≥ 35°, half-vector нормалд ойр) — specular горимд
    if (t.gl) { const c = md === 1 ? 0.55 * Math.max(0.2, Math.sin(el)) : md === 0 ? 0.05 : 0.02; return { C: c, K: md === 1 ? 0.12 : 0.15, ok: md === 1 && c >= GLC - 1e-9 }; }
    const M = md === 0 ? 1 : md === 1 ? 3 : md === 2 ? 0 : g / 2;
    let vis = 0, Cs = 0, K = 0;
    for (const phi of t.phis) { let C, k;
      if (md === 2) { C = 4 * t.tb; k = 1.5 * O.rough; } else { C = M * t.tb * ct * Math.abs(Math.sin((az - phi) * D2R)); k = 0.5 * M * O.rough * ct + (md === 0 ? O.alb : 0); }
      if (el < 6 * D2R) k *= 2.5;   // хэт налуу гэрэл — сүүдэр бүх зүйлийг дарна
      Cs += C; K = k; if (C >= 0.08 && C >= 2 * k) vis++; }
    return { C: Cs / t.phis.length, K, ok: vis >= Math.ceil(t.phis.length * 2 / 3) };
  }
  // RTI цуглуулга: цагиргууд 15/30/45/65/85°
  function rtiPlan() { const n = +P.nrti, ring = [15, 30, 45, 65, 85], per = [0.3, 0.27, 0.2, 0.15, 0.08], out = []; ring.forEach((e, i) => { const m = Math.max(1, Math.round(n * per[i])); for (let j = 0; j < m; j++) out.push([e, (j / m * 360 + i * 17) % 360]); }); return out.slice(0, n); }
  const NCO = { ptm: 6, hsh2: 9, hsh3: 16 };
  function fitRTI() {
    const n = S.cap, c = NCO[P.model] || 6, low = S.minEl <= 20;
    if (n < c) return { ok: false, why: `зураг ${n} < коэффициент ${c}` };
    const res = 1.1 + 7 * c / n + (low ? 0 : 2.5) + (P.model === "ptm" ? 0.9 : 0), nerr = 1.5 + 30 * c / n + (low ? 0 : 4);
    return { ok: true, res, nerr, c, n, low };
  }
  /* ---- төлөв, үйлдэл ---- */
  let S = null, dirty = true, cap = null, flash = 0, fitR = null; const gT = gate(8);
  const fresh = (seed) => ({ seed, rti: 0, cap: 0, minEl: 90, ms: {}, cls: -1, okCls: 0, okRti: 0, marks: 0, okMeas: 0 });
  function markAct() {
    let n = 0; for (const t of TR) { if (t.found) continue; if (contrast(t).ok) { t.found = true; n++; } }
    const f = TR.filter((t) => t.found).length; S.marks = f; drawMarks(); if (mode() === 0 && f > 0) X.step(0); if (f >= Math.ceil(TR.length * 0.9)) X.step(2);
    X.row(["ул мөр", MODES[mode()], `el ${+P.el}°, az ${+P.az}°`, n, `${f}/${TR.length}`, "", ""]);
    X.note(n ? `${n} шинэ ул мөр тэмдэглэв (нийт ${f}/${TR.length})` : `Энэ гэрэлд шинэ ул мөр илрээгүй — азимут, өндөр, горимыг өөрчил (${f}/${TR.length})`, !n);
    dirty = true;
  }
  function measAct() {
    const k = P.meas, mi = O.ms.findIndex((m) => m[0] === k); if (mi < 0) return X.note("Энэ олдворт тохирох хэмжилтийг сонго", true);
    const m = O.ms[mi], r = rng(S.seed + 997 + Object.values(S.ms).reduce((a, v) => a + v.length, 0) * 31), tv = truth[k], v = m[2] === "°" ? tv + r.g() * m[3] : tv * (1 + r.g() * 0.003) + r.g() * m[3];
    (S.ms[k] = S.ms[k] || []).push(+v.toFixed(m[2] === "°" ? 1 : 2)); if (S.ms[k].length > 10) S.ms[k].shift();
    const a = S.ms[k], mu = mean(a), s = sd(a);
    X.row([m[1], +v.toFixed(2), m[2], a.length, +mu.toFixed(2), a.length > 1 ? +s.toFixed(3) : "—", a.length > 1 ? +(s / Math.abs(mu) * 100).toFixed(2) : "—"]);
    if (O.ms.every((q) => (S.ms[q[0]] || []).length >= 3)) { S.okMeas = 1; X.step(3); }
    drawMeas(); dirty = true;
  }
  function idx() {
    const g = (k) => mean(S.ms[k] || []);
    if (O === OB.tool) return { a: g("L") / (g("Wd") || 1), b: g("Wd") / (g("Th") || 1), al: g("al"), txt: `L/W = ${nf(g("L") / (g("Wd") || 1), 2)}, W/Th = ${nf(g("Wd") / (g("Th") || 1), 2)}, α = ${nf(g("al"), 1)}°` };
    if (O === OB.mirror) return { a: g("rt"), b: g("kh") / (g("kd") || 1), txt: `хөвч ${nf(g("rt"), 2)} мм, товч h/d = ${nf(g("kh") / (g("kd") || 1), 2)}, D = ${nf(g("D"), 1)} мм` };
    return { a: g("gd") / (g("gw") || 1), txt: `d/w = ${nf(g("gd") / (g("gw") || 1), 2)}, тэмдгийн өндөр ${nf(g("sh"), 1)} мм` };
  }
  function clsAct() {
    if (!O.ms.every((q) => (S.ms[q[0]] || []).length >= 1)) return X.note("Ангилахын өмнө 4 үзүүлэлтийг хэмж", true);
    const c = clamp(+P.cls | 0, 0, 2), I0 = idx(), ok = c === truth.cls; S.cls = c; S.okCls = ok ? 1 : 0; if (ok) X.step(4);
    X.row(["ангилал", O.cls[c].split(" — ")[0], I0.txt, "", "", "", ok ? "зөв" : "буруу"]);
    X.result(`<b>Хэв шинжийн түлхүүр (сургалтын, зохиомол):</b> ${O.cls.join("; ")}. Таны хэмжилтээр: ${I0.txt}. Сонголт <b>${esc(O.cls[c])}</b> — ${ok ? "<b>зөв</b>" : `буруу (түлхүүрээр ${esc(O.cls[truth.cls].split(" — ")[0])})`}. ` +
      `Ул мөр ${TR.filter((t) => t.found).length}/${TR.length} илрүүлсэн${TR.some((t) => t.gl && !t.found) ? " — гялгар (ашиглалтын/өнгөлгөөний) ул мөр specular enhancement-ээр, өндөр гэрэлд (el ≳ 35°) л харагдана" : ""}.` + scoreHTML());
    X.note(ok ? "Хэв шинж зөв" : "Хэв шинж буруу — шийдвэрийн модыг дахин шалга", !ok); dirty = true;
  }
  function score() { const f = TR.filter((t) => t.found).length; const p = [["RTI", S.okRti ? 15 : 0], ["ул мөр", Math.round(30 * f / Math.max(1, TR.length))], ["морфометр", S.okMeas ? 25 : 0], ["хэв шинж", S.okCls ? 20 : 0], ["гялгар ул мөр", TR.some((t) => t.gl && t.found) ? 10 : 0]]; return { p, s: p.reduce((a, q) => a + q[1], 0) }; }
  const scoreHTML = () => { const s = score(); return `<br>Оноо: ${s.p.map((q) => `${q[0]} ${q[1]}`).join(" · ")} → <b>${s.s}/100</b>`; };
  function setLight() {
    const d = lightDir(); U.uL.value.set(d[0], d[1], d[2]); U.uMode.value = mode(); U.uGain.value = +P.gain; U.uSh.value = P.shadow ? 1 : 0;
    const el = clamp(+P.el, 1, 90) * D2R, az = (+P.az) * D2R; lamp.position.set(FC[0] + DOME * Math.cos(el) * Math.cos(az), TOP + DOME * Math.sin(el), FC[2] - DOME * Math.cos(el) * Math.sin(az));
    rayP[0] = lamp.position.x; rayP[1] = lamp.position.y; rayP[2] = lamp.position.z; rayP[3] = FC[0]; rayP[4] = TOP + G.th; rayP[5] = FC[2]; rayG.attributes.position.needsUpdate = true;
  }
  function drawBoard() {
    const key = [P.obj, S.seed, P.el, P.az, P.mode, S.rti, S.cap, TR.filter((t) => t.found).length, JSON.stringify(S.ms), P.gain, P.model].join("|"); if (!drawKey(bd.scr, key)) return;
    bd.scr.set((c, W) => {
      c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, W, 700);
      txt(c, `${O.s} · горим: ${["Зураг (нэг гэрэл)", "Specular enhancement", "Нормалийн зураглал", "Diffuse gain"][mode()]} · el ${+P.el}°, az ${+P.az}°`, 18, 28, { f: F(23, 800) });
      // туйлын диаграмм: гэрлийн байрлал (r = 90° − el)
      const ox = 175, oy = 245, R = 150; c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.5; [30, 60, 90].forEach((e) => { c.beginPath(); c.arc(ox, oy, R * e / 90, 0, TAU); c.stroke(); });
      for (let a = 0; a < 360; a += 45) { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(a * D2R) * R, oy - Math.sin(a * D2R) * R); c.stroke(); }
      txt(c, "0°", ox + R + 6, oy, { f: F(16, 700), c: "#64748b" }); txt(c, "90°", ox, oy - R - 12, { f: F(16, 700), c: "#64748b", a: "center" });
      if (cap) cap.list.slice(0, cap.i).forEach(([e, a]) => { c.fillStyle = "#0ea5e9"; c.beginPath(); c.arc(ox + Math.cos(a * D2R) * R * (90 - e) / 90, oy - Math.sin(a * D2R) * R * (90 - e) / 90, 5, 0, TAU); c.fill(); });
      else if (S.rti) rtiPlan().forEach(([e, a]) => { c.fillStyle = "#0ea5e9"; c.beginPath(); c.arc(ox + Math.cos(a * D2R) * R * (90 - e) / 90, oy - Math.sin(a * D2R) * R * (90 - e) / 90, 5, 0, TAU); c.fill(); });
      const pe = 90 - clamp(+P.el, 1, 90); c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(ox + Math.cos(+P.az * D2R) * R * pe / 90, oy - Math.sin(+P.az * D2R) * R * pe / 90, 10, 0, TAU); c.fill();
      const rc = S.rti ? "#0f172a" : "#b45309";
      txt(c, S.rti ? `RTI: ${S.cap} зураг, ${P.model.toUpperCase()}` : "RTI цуглуулаагүй —", 20, 420, { f: F(18, 700), c: rc, mw: 345 });
      txt(c, S.rti ? (fitR ? `үлдэгдэл ${nf(fitR.res, 1)}/255, нормал ±${nf(fitR.nerr, 0)}°` : "") : "зөвхөн нэг гэрлийн зураг", 20, 446, { f: F(18, 700), c: rc, mw: 345 });
      // ул мөрийн жагсаалт
      txt(c, `Ул мөр: ${TR.filter((t) => t.found).length}/${TR.length}`, 380, 72, { f: F(21, 800) });
      TR.slice(0, 16).forEach((t, i) => { const q = contrast(t), y = 104 + i * 25, x = 380 + Math.floor(i / 16) * 0;
        txt(c, `${i + 1}. ${t.kind}`, x, y, { f: F(17, 700), c: t.found ? "#15803d" : "#334155", mw: 240 }); txt(c, t.found ? "тэмдэглэсэн" : q.ok ? "харагдаж байна" : `C ${nf(q.C, 2)} / K ${nf(q.K, 2)}`, x + 250, y, { f: F(17, 700), c: t.found ? "#15803d" : q.ok ? "#0369a1" : "#94a3b8", mw: 122 }); });
      // морфометр
      txt(c, "Морфометр (n, x̄, s, CV)", 760, 72, { f: F(21, 800) });
      O.ms.forEach((m, i) => { const a = S.ms[m[0]] || [], y = 108 + i * 64; txt(c, `${m[1]}, ${m[2]}`, 760, y, { f: F(18, 800) });
        txt(c, a.length ? `n=${a.length}  x̄=${nf(mean(a), 2)}  s=${a.length > 1 ? nf(sd(a), 2) : "—"}  CV=${a.length > 1 ? nf(sd(a) / Math.abs(mean(a)) * 100, 1) + "%" : "—"}` : "хэмжээгүй", 760, y + 26, { f: F(17, 600), c: "#334155" }); });
      txt(c, "Хэв шинжийн түлхүүр:", 760, 380, { f: F(19, 800) }); O.cls.forEach((s, i) => txt(c, s.length > 40 ? s.slice(0, 40) + "…" : s, 760, 410 + i * 26, { f: F(16, 600) }));
    });
  }
  function status() { if (cap) return `RTI цуглуулга ${cap.i}/${cap.list.length}`; return `${O.s} · ул мөр ${TR.filter((t) => t.found).length}/${TR.length}`; }
  const I = {
    title: "Археологийн олдвор: RTI гэрэлтүүлгээр ул мөр илрүүлэх, морфометр, хэв шинжийн ангилал",
    goal: "Олдворын гадаргууг <b>хөдлөх ташуу гэрлээр</b> (RTI) гэрэлтүүлж бичээс, сийлбэр, багажийн ул мөр, ашиглалтын өнгөлгөөг илрүүлж тэмдэглэ (≥ 90 %); RTI цуглуулгыг загварчилж (PTM/HSH) <b>specular enhancement, нормалийн зураглал</b>-ыг ашигла; " +
      "морфометрийн 4 үзүүлэлтийг 3+ давтан хэмжиж (CV) индексүүдээр <b>хэв шинжийн шийдвэрийн мод</b>-оор ангил.",
    kit: ["RTI хагас бөмбөрцөг (LED, 48–72 байрлал) эсвэл гар чийдэн + хар бөмбөлөг", "Зенит камер (штатив/хуулбарын тавиур), RAW", "Хар хилэн дэвсгэр, масштаб, өнгөний карт", "Штангенциркуль (0.01 мм), гүн хэмжигч, гониометр", "RTI боловсруулах программ (PTM, HSH), харагч", "Нитрил бээлий, хөөсөн дэр"],
    theory: "<p><b>RTI зарчим:</b> камер, олдвор хөдөлгөөнгүй; гэрлийн чиглэл l (el, az) өөрчлөгдсөн N зураг → пиксел бүрт I(l) функцийг PTM (6 коэфф., биквадрат) эсвэл HSH (9/16 коэфф.) суурьт тохируулна. " +
      "Үүнээс нормал n ба дурын чиглэлийн дахин гэрэлтүүлэг гарна. <b>Specular enhancement</b> — альбедог авч хаяад n·h-ийн нарийн толбоор (Блинн, k ≈ 60–80) налуугийн бага өөрчлөлтийг тодруулна; <b>diffuse gain</b> — нормалийн хэвтээ бүрдүүлэгчийг g дахин өсгөнө.</p>" +
      "<p><b>Ховилын тодрол:</b> ханын налуу β (V огтлол tanβ = 2d/w) ба гэрэл: Ламберт I ∝ n·l → C ≈ tanβ·cot(el)·|sin(az − φ)| (φ — штрихын чиглэл). Ташуу гэрэлд (бага el) тодрол өсөх ч гадаргуугийн барзгар байдал (K) хамт өсдөг; " +
      "зураг дээр альбедо (хаг, патина) нэмэгдэнэ. Штрихтэй перпендикуляр гэрэл хамгийн тод — олон чиглэлийн штрихийг нэг гэрлээр бүгдийг нь харж болохгүй; RTI-ийн нормалийн зураглал чиглэлээс үл хамаарна. Сургалтын босго: C ≥ 0.08 ба C ≥ 2K.</p>" +
      "<p><b>Морфометр:</b> L, W, Th, ирмэгийн өнцөг α; индекс L/W (сунасан байдал), W/Th; давтагдах чанар CV = s/x̄·100 %. <b>Хэв шинжийн түлхүүр</b> нь шийдвэрийн мод — энд сургалтын зорилгоор зохиосон. RTI-ийн нөхцөл: камер ба олдвор хөдлөхгүй, el ≥ 15° хүртэл бага цагираг заавал (налуу гэрлийн мэдээлэл).</p>",
    safety: "Олдворыг хөдөлгөхгүй, хуулбарын тавиурын доор зөөлөн дэр дээр байрлуул; хэмжихдээ штангенциркулийн хөлийг гадаргуу дээр чирж бүү үр (хуванцар хамгаалалт, хэмжих цэгийг сонгож нэг удаа хүргэ). " +
      "Хүрэл толийн хүрлийн өвчин (цайвар ногоон нунтаг) байвал нунтгийг тараахгүй, тусгаарлаж консерваторт мэдэгдэ. Олон зургийн цувралд LED-ийн нийт гэрлийн тунг бүртгэ; UV/IR шүүлтүүртэй гэрэл хэрэглэ.",
    steps: ["Гэрлийг хөдөлгөж нэг гэрлийн зургаар ул мөр хай", "«RTI цуглуулга» — N зураг, загвар (PTM/HSH), үлдэгдэл", "Specular enhancement / нормалаар ул мөрийн ≥ 90 %-ийг тэмдэглэ", "Морфометрийн 4 үзүүлэлтийг тус бүр ≥ 3 удаа хэмж", "Хэв шинжийг сонгож «Ангилах»"],
    params: [
      { k: "obj", n: "Олдвор", opts: Object.keys(OB).map((k) => [k, OB[k].n]), v: "stele" },
      { k: "el", n: "Гэрлийн өндөр el", u: "°", min: 2, max: 90, step: 1, v: 45 },
      { k: "az", n: "Гэрлийн азимут az", u: "°", min: 0, max: 359, step: 1, v: 30 },
      { k: "mode", n: "Харагчийн горим", opts: [["photo", "Зураг (нэг гэрэл)"], ["spec", "Specular enhancement (RTI)"], ["norm", "Нормалийн зураглал (RTI)"], ["gain", "Diffuse gain (RTI)"]], v: "photo" },
      { k: "gain", n: "Diffuse gain g", min: 1, max: 8, step: 0.5, v: 3 },
      { k: "shadow", n: "Сүүдэр тооцох", bool: true, v: true },
      { k: "nrti", n: "RTI зургийн тоо", opts: [["12", "12"], ["24", "24"], ["48", "48"], ["72", "72"]], v: "48" },
      { k: "model", n: "RTI загвар", opts: [["ptm", "PTM (6 коэфф.)"], ["hsh2", "HSH 2-р эрэмбэ (9)"], ["hsh3", "HSH 3-р эрэмбэ (16)"]], v: "hsh2" },
      { k: "meas", n: "Хэмжилт", opts: [["sh", "Тэмдгийн өндөр (чулуу)"], ["gw", "Ховилын өргөн (чулуу)"], ["gd", "Ховилын гүн (чулуу)"], ["ls", "Мөр хоорондын зай (чулуу)"], ["D", "Диаметр (толь)"], ["rt", "Хөвчийн зузаан (толь)"], ["kd", "Товчны диаметр (толь)"], ["kh", "Товчны өндөр (толь)"], ["L", "Урт L (зэвсэг)"], ["Wd", "Өргөн W (зэвсэг)"], ["Th", "Зузаан Th (зэвсэг)"], ["al", "Ирмэгийн өнцөг α (зэвсэг)"]], v: "sh" },
      { k: "cls", n: "Хэв шинж", opts: [["0", "A"], ["1", "B"], ["2", "C"]], v: "0" },
    ],
    actions: [{ k: "rti", n: "RTI цуглуулга", pri: true, icon: "play" }, { k: "mark", n: "Ул мөр тэмдэглэх", icon: "eye" }, { k: "meas", n: "Хэмжих", icon: "rec" }, { k: "cls", n: "Ангилах", icon: "plus" }, { k: "newo", n: "Шинэ олдвор", icon: "shuffle" }],
    chart: { x: "Гэрлийн азимут, °", y: "Тодрол C (сонгосон ул мөр)", xr: [0, 360], series: [{ n: "C(az)", c: "#2563eb" }, { n: "Бөөгнөрөл 2K", c: "#94a3b8" }], lines: [{ y: 0.08, n: "босго 0.08", c: "#dc2626" }] },
    cols: ["Үйлдэл / үзүүлэлт", "Утга", "Нэгж / горим", "n", "x̄", "s", "CV, % / дүн"],
    view: { pos: [-1.6, 5.6, 7.4], target: [-0.9, 0.6, -0.1] },
    reset() { const sd0 = S?.seed || 31337; S = fresh(sd0); cap = null; fitR = null; gen(); setLight(); X.plotClear(); X.result(null); curve(); dirty = true; drawBoard(); setL(lbl, status()); },
    onParam(k) {
      if (k === "obj") { S = fresh(S.seed); cap = null; fitR = null; gen(); const m0 = O.ms[0][0]; X.setParam("meas", m0); X.plotClear(); }
      if (k === "mode" && !S.rti && P.mode !== "photo") X.note("RTI цуглуулаагүй байна — эхлээд «RTI цуглуулга» (одоогоор нэг гэрлийн зураг)", true);
      setLight(); curve(); dirty = true;
    },
    onAction(k) {
      if (k === "rti") { if (cap) return X.note("Цуглуулга явагдаж байна", true); cap = { list: rtiPlan(), i: 0, t: 0, el0: +P.el, az0: +P.az }; S.rti = 0; S.cap = 0; S.minEl = 90; X.note(`RTI: ${cap.list.length} зураг (цагираг 15–85°)`); }
      else if (k === "mark") markAct(); else if (k === "meas") measAct(); else if (k === "cls") clsAct();
      else if (k === "newo") { S = fresh((Math.imul(S.seed, 1664525) + 1013904223) >>> 1 || 5); cap = null; fitR = null; gen(); setLight(); X.plotClear(); X.result(null); X.note("Шинэ олдвор (үр " + S.seed + ")"); }
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (cap) { cap.t += dt * 8; while (cap.t >= 1 && cap.i < cap.list.length) { cap.t -= 1; const [e, a] = cap.list[cap.i++]; S.cap = cap.i; S.minEl = Math.min(S.minEl, e); X.setParam("el", e); X.setParam("az", Math.round(a)); flash = 1; }
        setLight(); if (cap.i >= cap.list.length) { X.setParam("el", cap.el0); X.setParam("az", cap.az0); cap = null; S.rti = 1; fitR = fitRTI();
          if (fitR.ok) { S.okRti = fitR.res <= 3 ? 1 : 0; X.step(1); X.row(["RTI", S.cap, P.model, NCO[P.model], +fitR.res.toFixed(2), +fitR.nerr.toFixed(1), fitR.low ? "ташуу цагирагтай" : "ташуу гэрэлгүй"]);
            X.result(`RTI: ${S.cap} зураг, ${P.model.toUpperCase()} (${fitR.c} коэфф.) → тохируулгын үлдэгдэл <b>${nf(fitR.res, 2)}/255</b>, нормалийн алдаа ≈ ±${nf(fitR.nerr, 0)}°. ${fitR.res > 3 ? "Үлдэгдэл их — зураг нэмэх эсвэл коэффициент цөөтэй загвар." : "Хангалттай."} Одоо харагчийн горимыг сольж болно.` + scoreHTML()); }
          else { S.rti = 0; X.note("RTI тохируулга амжилтгүй: " + fitR.why, true); }
          setLight(); curve(); }
        dirty = true; }
      if (flash > 0) { flash = Math.max(0, flash - dt * 5); lampM.emissiveIntensity = 1.6 + flash * 3; }
      if (gT(dt) && dirty) { dirty = false; drawBoard(); setL(lbl, status()); }
    },
    read() {
      const d = lightDir(), f = TR.filter((t) => t.found).length;
      return [["Гэрэл l", `(${nf(d[0], 2)}, ${nf(d[1], 2)}, ${nf(d[2], 2)})`], ["cot(el)", nf(1 / Math.tan(clamp(+P.el, 1, 90) * D2R), 2)], ["Горим", ["зураг", "specular", "нормал", "gain"][mode()]], ["Ул мөр", `${f}/${TR.length}`], ["RTI зураг / үлдэгдэл", S.rti && fitR ? `${S.cap} / ${nf(fitR.res, 2)}` : `${S.cap} / —`], ["Индекс", O.ms.every((q) => (S.ms[q[0]] || []).length) ? idx().txt : "—"]];
    },
    busy: () => !!cap,
    snap: () => ({ seed: S.seed, rti: S.rti, cap: S.cap, minEl: S.minEl, ms: S.ms, cls: S.cls, okCls: S.okCls, okRti: S.okRti, okMeas: S.okMeas, found: TR.map((t) => (t.found ? 1 : 0)) }),
    load(o) {
      if (!o) return; const seed = seedOf(o.seed); if (seed !== S.seed) { S = fresh(seed); cap = null; fitR = null; gen(); }
      S.rti = o.rti ? 1 : 0; S.cap = clamp(Math.round(fin(+o.cap, 0)), 0, 72); S.minEl = clamp(fin(+o.minEl, 90), 0, 90); S.cls = clamp(Math.round(fin(+o.cls, -1)), -1, 2); S.okCls = o.okCls ? 1 : 0; S.okRti = o.okRti ? 1 : 0; S.okMeas = o.okMeas ? 1 : 0;
      S.ms = {}; const src = o.ms && typeof o.ms === "object" ? o.ms : {}; for (const m of O.ms) S.ms[m[0]] = arrOf(src[m[0]], 10, (v) => clamp(fin(+v, 0), -1e4, 1e4));
      const fd = arrOf(o.found, TR.length, (v) => !!v); TR.forEach((t, i) => (t.found = !!fd[i])); const fk = [S.cap, S.minEl, P.model, P.nrti].join(); if (!S.rti) fitR = null; else if (!fitR || fitR._k !== fk) { fitR = fitRTI(); fitR._k = fk; }
      drawMarks(); drawMeas(); setLight(); curve(); dirty = true;
    },
    dispose() { if (texH) texH.dispose(); if (texA) texA.dispose(); surfM.dispose(); },
  };
  // хамгийн ойрын илрээгүй ул мөрийн C(az) муруй (одоогийн el, горимд)
  function curve() {
    const t = TR.find((q) => !q.found && !q.gl) || TR[0]; if (!t) return; const az0 = P.az, pts = [], kk = [];
    for (let a = 0; a <= 360; a += 6) { P.az = a; const q = contrast(t); pts.push([a, q.C]); kk.push([a, 2 * q.K]); } P.az = az0; X.plotSet(0, pts); X.plotSet(1, kk);
  }
  S = fresh(31337); return I;
};

/* ======================= mater — дендрохронологи, Карстений хоолой, % IACS-ээр металл ялгах ======================= */
M.mater = (X) => {
  const P = X.p, Y0 = 1400, Y1 = 1950, NREF = Y1 - Y0 + 1, KA = 4.91;   // KA — хоолойн шүргэлтийн талбай, см² (Ø 2.5 см; сургалтын)
  const DX = [-4.7, 0, 0.3], KX = [-0.6, 0, 0.2], MX = [3.6, 0, 0.6];
  // ---- 3D: дендро тавцан + дээж, чулуун блок + Карстений хоолой, металл эдлэл + хэмжигч ----
  const stage = X.rbox(3.2, 0.3, 2.6, 0.05, "#3f3f46", { r: 0.5 }); X.add(stage, DX[0], 0, DX[2]); X.tag(stage, "Цагиргийн өргөн хэмжих тавцан (0.01 мм-ийн шилжилт хэмжигчтэй), стерео микроскоп");
  const [dcv, dc] = canvas(1024, 1024), discM = own(X, "#ffffff", { r: 0.8, map: ctex(dcv) });
  const disc = new T.Mesh(new T.CylinderGeometry(1, 1, 0.3, 64), [own(X, "#6b4a2e", { r: 0.9 }), discM, own(X, "#5b3d22", { r: 0.9 })]); disc.position.set(DX[0], 0.45, DX[2]); X.g.add(disc);
  X.tag(disc, "Модон эдлэлийн хөндлөн зүсэлт (шинэс, зохиомол): цөмөөс холтос хүртэл цагираг");
  const curs = X.box(0.25, 0.08, 0.03, "#ef4444", { e: "#ef4444", ei: 0.6 }); X.g.add(curs);
  const mic = new T.Group(); X.add(mic, DX[0] + 0.9, 0.3, DX[2] - 0.9); mic.add(X.cyl(0.06, 0.06, 2.4, "#a1a1aa", { m: 0.7 })); const mh = X.rbox(0.5, 0.45, 0.4, 0.05, "#e4e4e7", { r: 0.4 }); mh.position.set(-0.3, 2.0, 0.3); mic.add(mh);
  const mo = X.cyl(0.1, 0.12, 0.35, "#18181b", { m: 0.4 }); mo.position.set(-0.45, 1.65, 0.45); mic.add(mo);
  const blockM = own(X, "#d6cbb2", { r: 0.95 }), block = X.box(1.6, 1.4, 1.2, blockM); X.add(block, KX[0], 0, KX[2]); X.tag(block, "Чулуун блок (босоо гадаргуу) — Карстений хоолой холбоосон");
  const putty = X.cyl(0.2, 0.2, 0.04, "#94a3b8", { r: 0.9 }); putty.rotation.x = Math.PI / 2; putty.position.set(KX[0], 0.7, KX[2] + 0.62); X.g.add(putty);
  const bell = X.cyl(0.13, 0.17, 0.22, own(X, "#e0f2fe", { op: 0.35, r: 0.1 }), {}); bell.rotation.x = Math.PI / 2; bell.position.set(KX[0], 0.7, KX[2] + 0.64); X.g.add(bell);
  const tubeG = X.cyl(0.045, 0.045, 1.2, own(X, "#e0f2fe", { op: 0.3, r: 0.1 }), {}); tubeG.position.set(KX[0], 0.8, KX[2] + 0.85); X.g.add(tubeG);
  const water = X.cyl(0.038, 0.038, 1, own(X, "#38bdf8", { op: 0.7, r: 0.2 }), {}); water.position.set(KX[0], 0.8, KX[2] + 0.85); X.g.add(water);
  X.tag(tubeG, "Карстений хоолой (0–4 мл, 0.05 мл хуваарь): шингээлтийг хугацаагаар уншина (EN 16302)");
  const metals = [], mtM = [];
  for (let i = 0; i < 6; i++) { const m = own(X, "#b08d57", { m: 0.75, r: 0.45 }); mtM.push(m); const o = X.cyl(0.32, 0.32, 0.05, m, { seg: 28 }); X.add(o, MX[0] - 1.3 + (i % 3) * 1.0, 0.0, MX[2] - 0.4 + Math.floor(i / 3) * 1.0); metals.push(o);
    o.userData.pick = () => { X.setParam("mobj", i + 1); I.onParam("mobj"); }; X.tag(o, `Металл эдлэл №${i + 1} (хэлтэрхий/товруу, зохиомол)`); }
  const probe = new T.Group(); X.add(probe, MX[0] - 1.3, 0.5, MX[2] - 0.4); probe.add(X.cyl(0.05, 0.07, 0.7, "#1f2937", { m: 0.3 })); const pTip = X.cyl(0.07, 0.07, 0.04, "#f59e0b"); probe.add(pTip);
  const meter = X.device({ w: 1.5, h: 0.9, d: 0.9, color: "#e5e7eb", screen: { w: 1.1, h: 0.42, px: 512, bg: "#0b1a12", fg: "#86efac" }, label: "σ, % IACS" }); X.add(meter.g, MX[0] + 1.7, 0, MX[2] - 1.0, -0.3); X.tag(meter.g, "Эргүүлэг гүйдлийн цахилгаан дамжуулах чанар хэмжигч (% IACS, 60/240/480 кГц, lift-off нөхөлттэй)");
  const magnet = X.box(0.2, 0.3, 0.12, "#dc2626", { m: 0.4 }); X.add(magnet, MX[0] + 1.2, 0, MX[2] + 0.9);
  const bd = board(X, 4.6, 2.8, { px: 1100, y: 0.9 }); X.add(bd.g, 0.4, 0, -2.6); X.tag(bd.g, "Шинжилгээний самбар");
  const lbl = X.label("", [0, 4.2, -2.6], { cls: "big" });

  /* ---- өгөгдөл (seed) ---- */
  let D = null;
  const STONE = { sand: ["Элсэн чулуу (сүвэрхэг)", 0.08, "#c9a878"], lime: ["Шохойн чулуу", 0.03, "#e3dccb"], brick: ["Шатаасан тоосго", 0.12, "#b5523b"], mortar: ["Шохойн зуурмаг", 0.16, "#d9d2c3"], marble: ["Гантиг", 0.004, "#f1f0ec"], gran: ["Боржин", 0.0015, "#9a9590"] };
  const TREAT = { none: ["Боловсруулаагүй", 1], rep: ["Ус түлхэгч (силоксан)", 0.06], cons: ["Бэхжүүлэгч (этил силикат)", 0.55] };
  const ALLOY = { cu: ["Зэс (цэвэр)", 97, "#b8734a"], bz6: ["Цагаан тугалгат хүрэл Cu–6Sn", 16, "#b08d57"], bz10: ["Цагаан тугалгат хүрэл Cu–10Sn", 10, "#a88b4c"], br20: ["Гууль Cu–20Zn", 33, "#c9a646"], br35: ["Гууль Cu–35Zn", 27, "#d4b04c"], ag: ["Мөнгө", 102, "#cfd3d6"], fe: ["Төмөр", 17, "#6b5446"] };
  function genData(seed) {
    const r = rng(seed), d = {};
    // лавлах он дараалал (олон модны дундаж индекс): AR(1) уур амьсгалын дохио + огцом жилүүд
    const sig = new Float32Array(NREF); let s = 0; for (let i = 0; i < NREF; i++) { s = 0.45 * s + 0.28 * r.g(); if (r() < 0.06) s += (r() < 0.5 ? -1 : 1) * 0.6; sig[i] = s; }
    d.ref = Array.from(sig, (v) => Math.exp(v + 0.04 * r.g()));
    const n = 70 + Math.floor(r() * 50), end = 1600 + Math.floor(r() * 300), sap = r() < 0.2 ? 0 : 15 + Math.floor(r() * 30), waney = sap > 0 && r() < 0.45;
    d.n = n; d.end = end; d.sap = sap; d.waney = waney;
    d.w = []; for (let i = 0; i < n; i++) { const yr = end - (n - 1 - i), a = i + 1; d.w.push((0.45 + 2.3 * Math.exp(-a / 22)) * Math.exp(sig[yr - Y0] + 0.32 * r.g())); }
    d.ecc = r() * TAU; d.stone = Object.keys(STONE)[Math.floor(r() * 6)];
    const ks = Object.keys(ALLOY); for (let i = ks.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]]; }
    d.met = ks.slice(0, 6).map((k) => ({ k, s: ALLOY[k][1] * (1 + 0.03 * r.g()), t: 1.2 + r() * 2.6, crust: 0.15 + r() * 0.4 }));
    return d;
  }
  // дээжийн зураг: цагиргийн зах (хожуу мод), зоргодос, холтос, ан цав
  function drawDisc() {
    const c = dc, n = D.n, R = D.w.reduce((a, b) => a + b, 0), sc = 490 / R, cx = 512, cy = 512;
    c.fillStyle = "#3b2414"; c.fillRect(0, 0, 1024, 1024);
    let rr = 0; const rad = [];
    for (let i = 0; i < n; i++) { rr += D.w[i]; rad.push(rr); }
    for (let i = n - 1; i >= 0; i--) { const sapw = i >= n - D.sap, ew = sapw ? "#e8cf9f" : "#b9773f", lw = sapw ? "#b98b52" : "#7a3f1d";
      c.fillStyle = lw; c.beginPath(); c.ellipse(cx, cy, rad[i] * sc * 1.03, rad[i] * sc * 0.97, D.ecc, 0, TAU); c.fill();
      const inner = (rad[i] - D.w[i] * 0.72) * sc; c.fillStyle = ew; c.beginPath(); c.ellipse(cx, cy, Math.max(0, inner * 1.03), Math.max(0, inner * 0.97), D.ecc, 0, TAU); c.fill(); }
    if (D.waney) { c.strokeStyle = "#2b1a0f"; c.lineWidth = 8; c.beginPath(); c.ellipse(cx, cy, R * sc * 1.03 + 4, R * sc * 0.97 + 4, D.ecc, 0, TAU); c.stroke(); }
    c.strokeStyle = "rgba(20,10,5,0.75)"; c.lineWidth = 3; const rg = rng(D.n * 7 + 1); for (let k = 0; k < 5; k++) { const a = rg() * TAU, l = 120 + rg() * 260; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R * sc - l), cy + Math.sin(a) * (R * sc - l)); c.lineTo(cx + Math.cos(a) * R * sc, cy + Math.sin(a) * R * sc); c.stroke(); }
    c.strokeStyle = "#22d3ee"; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + R * sc * 1.03, cy); c.stroke(); c.setLineDash([]);
    discM.map.needsUpdate = true; D.R = R; D.rad = rad;
  }
  /* ---- дендро: стандартчилал, корреляци ---- */
  const stdz = (a, how) => { const o = new Array(a.length).fill(NaN); if (how === "HO") { for (let i = 1; i < a.length; i++) if (a[i] > 0 && a[i - 1] > 0) o[i] = 100 * Math.log(a[i] / a[i - 1]); } else { for (let i = 2; i < a.length - 2; i++) { const m = (a[i - 2] + a[i - 1] + a[i] + a[i + 1] + a[i + 2]) / 5; if (m > 0 && a[i] > 0) o[i] = Math.log(100 * a[i] / m); } } return o; };
  let refStd = null;
  function cmp(endY) {
    const m = S.ms, n = m.length; if (n < 10) return null; const sm = stdz(m, P.std), xs = [], ys = []; let same = 0, cnt = 0;
    for (let i = 0; i < n; i++) { const yr = endY - (n - 1 - i), k = yr - Y0; if (k < 0 || k >= NREF) continue; if (Number.isFinite(sm[i]) && Number.isFinite(refStd[k])) { xs.push(sm[i]); ys.push(refStd[k]); }
      if (i > 0 && k > 0) { const a = Math.sign(m[i] - m[i - 1]), b = Math.sign(D.ref[k] - D.ref[k - 1]); if (a && b) { cnt++; if (a === b) same++; } } }
    const no = xs.length; if (no < 15) return { no, r: NaN, t: NaN, glk: NaN };
    const mx = mean(xs), my = mean(ys); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < no; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
    const rr = sxy / Math.sqrt(sxx * syy || 1), t = rr * Math.sqrt(no - 2) / Math.sqrt(Math.max(1e-9, 1 - rr * rr));
    return { no, r: rr, t, glk: cnt ? same / cnt * 100 : NaN, sig: 50 + 2.33 * 50 / Math.sqrt(Math.max(1, cnt)) };
  }
  function scan() { const out = []; let best = null; for (let e = 1450; e <= Y1; e++) { const q = cmp(e); if (!q || !Number.isFinite(q.t)) continue; out.push([e, q.t]); if (!best || q.t > best.t) best = { e, ...q }; } return { out, best }; }
  /* ---- Карстен ---- */
  const kAw = () => STONE[P.stone][1] * TREAT[P.treat][1];
  const kLevel = (t) => KA * kAw() * Math.sqrt(Math.max(0, t));   // мл (нийт шингэсэн)
  /* ---- металл ---- */
  const delta = (sig, f) => 503 / Math.sqrt(f * 1e3 * sig * 0.58e6) * 1000;   // мм
  function reading(o, f) {
    if (o.k === "fe") return null;
    const dl = delta(o.s, f), gT0 = Math.tanh(o.t / dl), lo = P.spot ? 0.02 : o.crust, gL = Math.max(0.25, 1 - 0.9 * Math.sqrt(f / 60) * Math.max(0, lo - 0.1));
    return { v: o.s * gT0 * gL * (S.cal ? 1 : 1.07) + (S.cal ? 0 : 1.5), dl, thin: o.t < 2.6 * dl, lo };
  }
  /* ---- төлөв ---- */
  let S = null, dirty = true; const gT = gate(8);
  const fresh = (seed) => ({ seed, ms: [], dated: 0, okD: 0, okFell: 0, kOn: 0, kEmpty: 0, kt: 0, kOff: 0, kR: [], kFit: null, okK: 0, cal: 0, mag: [0, 0, 0, 0, 0, 0], rd: [null, null, null, null, null, null], as: ["", "", "", "", "", ""], okM: 0 });
  function rebuild() { D = genData(S.seed); refStd = stdz(D.ref, P.std); drawDisc(); D.met.forEach((o, i) => { mtM[i].color.copy(X.col(ALLOY[o.k][2])); mtM[i].roughness = 0.55; }); }
  const curR = () => (S.ms.length ? D.rad[S.ms.length - 1] : 0);
  function cursor() { const sc = 1 / D.R, r = curR() * sc; curs.position.set(DX[0], 0.6, DX[2] + r * 0.957); }
  function lookSt() { const t = P.st === "dendro" ? [DX[0], 0.6, DX[2]] : P.st === "karsten" ? [KX[0], 0.8, KX[2] + 0.5] : [MX[0], 0.4, MX[2]]; X.look(t, 7); }
  function measNext(all) {
    if (S.ms.length >= D.n) return X.note("Бүх цагираг хэмжигдсэн", true);
    const r = rng(S.seed + 77 + S.ms.length * 3); const k = all ? D.n : S.ms.length + 1;
    while (S.ms.length < k) { const i = S.ms.length; S.ms.push(+Math.max(0.05, D.w[i] * (1 + 0.01 * r.g()) + 0.01 * r.g()).toFixed(2)); }
    cursor(); if (S.ms.length >= D.n) { X.step(0); X.note(`${D.n} цагираг хэмжигдлээ (цөм → ${D.waney ? "холтосны ирмэг" : D.sap ? "зоргодос" : "цөмийн мод"}). Одоо лавлах он дараалал дээр гулсуул.`); }
    plotDendro(); dirty = true;
  }
  function plotDendro() {
    if (P.st !== "dendro") return; const n = S.ms.length, e = +P.end, sm = stdz(S.ms, P.std), a = [], b = [];
    for (let i = 0; i < n; i++) { const yr = e - (n - 1 - i), k = yr - Y0; if (k < 0 || k >= NREF) continue; if (Number.isFinite(sm[i])) a.push([yr, sm[i]]); if (Number.isFinite(refStd[k])) b.push([yr, refStd[k]]); }
    X.chartCfg({ x: "Он", y: P.std === "HO" ? "100·ln(wᵢ/wᵢ₋₁)" : "ln(100·w / 5 жилийн дундаж)", xr: a.length ? [a[0][0], a[a.length - 1][0]] : [e - 100, e], yr: null, type: "line", fit: false, lines: [] }); X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, []);
  }
  function dateAct() {
    if (S.ms.length < D.n) return X.note("Эхлээд бүх цагиргийг хэмж («Бүгдийг хэмжих»)", true);
    const e = +P.end, q = cmp(e); if (!q || !Number.isFinite(q.t)) return X.note("Давхцал хэт бага", true);
    const ok = e === D.end && q.t >= 3.5 && q.no >= 50, SMIN = 25, SMAX = 55, sp = D.sap;
    let fell = ""; if (D.waney) fell = `Холтосны ирмэг байгаа → <b>огтолсон он = ${e}</b> (сүүлийн цагиргийн улирлаар нарийвчлана)`;
    else if (sp > 0) fell = `Зоргодос ${sp} цагираг, холтосгүй → огтолсон он <b>${e + Math.max(0, SMIN - sp)}…${e + Math.max(1, SMAX - sp)}</b> (шинэсний зоргодос ${SMIN}–${SMAX} цагираг — сургалтын утга)`;
    else fell = `Зөвхөн цөмийн мод → <b>terminus post quem: ${e + SMIN}</b>-оос хойш`;
    S.dated = e; if (ok) { S.okD = 1; S.okFell = 1; X.step(1); }
    X.row(["дендро", e, q.no, +q.r.toFixed(3), +q.t.toFixed(2), +q.glk.toFixed(1), ok ? "он тогтлоо" : "батлагдсангүй"]);
    X.result(`Сүүлийн цагираг ${e} он: давхцал ${q.no} жил, r = ${nf(q.r, 3)}, <b>t = r√(n−2)/√(1−r²) = ${nf(q.t, 2)}</b>, Gleichläufigkeit ${nf(q.glk, 1)} % (p &lt; 0.01-ийн босго ≈ ${nf(q.sig, 1)} %). ` +
      (ok ? `<b>Он тогтлоо</b> (t ≥ 3.5, давхцал ≥ 50). ${fell}.` : q.t >= 3.5 ? "t өндөр ч бусад байрлалтай харьцуулж давхардсан оргилыг шалга; давхцал ≥ 50 жил байх ёстой." : "t &lt; 3.5 — энэ байрлалд тохирол батлагдахгүй.") + scoreHTML());
    X.note(ok ? `Он тогтлоо: ${e}` : `t = ${nf(q.t, 2)} — батлагдсангүй`, !ok); dirty = true;
  }
  function scanAct() {
    if (S.ms.length < 30) return X.note("Хамгийн багадаа 30 цагираг хэмж", true);
    const s = scan(); S.scan = s.out.filter((_, i) => i % 2 === 0); X.chartCfg({ x: "Сүүлийн цагиргийн он", y: "t утга", xr: [1450, Y1], yr: null, type: "line", fit: false, lines: [{ y: 3.5, n: "t = 3.5", c: "#dc2626" }] }); X.plotSet(0, s.out); X.plotSet(1, []); X.plotSet(2, s.out.filter((p) => p[1] >= 3.5));
    if (s.best) { X.setParam("end", s.best.e); X.note(`Хамгийн их t = ${nf(s.best.t, 2)} → ${s.best.e} он (давхцал ${s.best.no})`); }
    dirty = true;
  }
  function kRead() {
    if (!S.kOn) return X.note("Эхлээд «Хоолой дүүргэж эхлүүлэх»", true);
    const tot = kLevel(S.kt), inTube = tot - S.kOff; if (S.kEmpty || inTube > 4) return X.note("Хоолой хоосорсон — өгөгдөл тасарлаа. «Дахин дүүргэх»-ийг цаг тухайд нь хий", true);
    const r = rng(S.seed + 5 + S.kR.length * 17), rd = Math.round((inTube + 0.015 * r.g()) / 0.05) * 0.05, cum = rd + S.kOff;
    S.kR.push([+S.kt.toFixed(2), +rd.toFixed(2), +cum.toFixed(3)]); if (S.kR.length > 40) S.kR.shift();
    X.row(["Карстен", +S.kt.toFixed(1), +rd.toFixed(2), +cum.toFixed(2), +(cum / KA).toFixed(4), +Math.sqrt(S.kt).toFixed(2), ""]);
    plotK(); dirty = true;
  }
  function plotK() { if (P.st !== "karsten") return; const pts = S.kR.map(([t, , c]) => [Math.sqrt(t), c / KA]); X.chartCfg({ x: "√t, мин^½", y: "Шингэсэн ус Q/A, мл/см²", xr: null, yr: null, type: "scatter", fit: pts.length >= 2, lines: [] }); X.plotSet(0, pts); X.plotSet(1, []); X.plotSet(2, []); }
  function kFitAct() {
    if (S.kR.length < 5) return X.note("Дор хаяж 5 уншилт (жишээ нь 1, 5, 10, 15, 20, 30 мин)", true);
    const xs = S.kR.map((q) => Math.sqrt(q[0])), ys = S.kR.map((q) => q[2] / KA);
    const n = xs.length, mx = mean(xs), my = mean(ys); let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; } const a = sxy / (sxx || 1), b = my - a * mx;
    S.kFit = { a, b }; const tr = kAw(), err = Math.abs(a / tr - 1), okA = Math.abs(a - tr) <= Math.max(0.2 * tr, 0.003); if (okA) { S.okK = 1; X.step(2); }
    X.row(["Карстен: тохируулга", n, "", "", +a.toFixed(5), "", okA ? "зөв" : `зөрүү ${nf(err * 100, 0)} %`]);
    X.result(`EN 16302 (хоолойн арга): Q/A = A_w·√t + b → <b>A_w = ${nf(a, 4)} мл/(см²·мин½)</b> (b = ${nf(b, 4)}; ${n} уншилт). Материал: ${STONE[P.stone][0]}, ${TREAT[P.treat][0]}. ` +
      `${a > 0.05 ? "Их шингээлттэй — ус, давс нэвтрэлт, хөлдөлтийн эрсдэл өндөр." : a > 0.01 ? "Дунд зэргийн шингээлт." : "Бага шингээлт (нягт эсвэл ус түлхэгчтэй)."} Ус түлхэгчийн үр дүнг боловсруулахын өмнө/дараах A_w-ийн харьцаагаар үнэлнэ (сургалтын утгууд).` + scoreHTML());
    plotK(); dirty = true;
  }
  const curM = () => clamp((+P.mobj | 0) - 1, 0, 5);
  function magAct() { const i = curM(), o = D.met[i]; S.mag[i] = o.k === "fe" ? 2 : 1; magnet.position.set(metals[i].position.x + 0.1, o.k === "fe" ? 0.06 : 0.25, metals[i].position.z + 0.3); X.row([`№${i + 1}`, "соронз", "", "", "", "", o.k === "fe" ? "татна — ферросоронзон" : "татахгүй"]); X.note(o.k === "fe" ? `№${i + 1}: соронз татна — эргүүлэг гүйдлийн % IACS хүчингүй (μr ≫ 1)` : `№${i + 1}: соронзонд татагдахгүй — өнгөт металл`); dirty = true; }
  function iacsAct() {
    const i = curM(), o = D.met[i], f = +P.freq; probe.position.set(metals[i].position.x, 0.1, metals[i].position.z);
    const q = reading(o, f), r = rng(S.seed + 300 + i * 11 + S.rd.filter(Boolean).length * 5);
    if (!q) { const v = 3 + r() * 25; S.rd[i] = { v: +v.toFixed(1), bad: 1, f }; X.row([`№${i + 1}`, `${f} кГц`, +v.toFixed(1), "", "", "", "тогтворгүй (ферросоронзон)"]); X.note("Заалт тогтворгүй — материал соронзон байж магадгүй. Эхлээд соронзоор шалга", true); return; }
    const v = q.v + 0.15 * r.g(); S.rd[i] = { v: +v.toFixed(1), f, thin: q.thin, lo: q.lo };
    meter.scr.set([`${nf(v, 1)} % IACS`, `${f} кГц · δ ${nf(q.dl, 2)} мм`]);
    X.row([`№${i + 1}`, `${f} кГц`, +v.toFixed(1), +q.dl.toFixed(2), +o.t.toFixed(1), +q.lo.toFixed(2), `${q.thin ? "нимгэн (t < 2.6δ) " : ""}${q.lo > 0.1 ? "зэврэлтийн давхарга" : ""}` || "хүчинтэй"]);
    plotM();
    X.note(`№${i + 1}: ${nf(v, 1)} % IACS (δ = ${nf(q.dl, 2)} мм, зузаан ${nf(o.t, 1)} мм${q.thin ? " — НИМГЭН: давтамжийг өсгө" : ""}${q.lo > 0.1 ? ", lift-off " + nf(q.lo, 2) + " мм — цэвэр цэг дээр хэмж" : ""}${S.cal ? "" : ", тохируулаагүй!"})`, q.thin || q.lo > 0.1 || !S.cal); dirty = true;
  }
  function plotM() { if (P.st !== "metal") return; X.chartCfg({ x: "Эдлэл", y: "% IACS", xr: null, yr: [0, 110], fit: false, lines: [{ y: 33, n: "Cu–20Zn", c: "#ca8a04" }, { y: 16, n: "Cu–6Sn", c: "#a16207" }] }); X.bars(D.met.map((_, k) => [`№${k + 1}`, S.rd[k] ? S.rd[k].v : 0, S.rd[k]?.bad ? "#94a3b8" : "#2563eb"])); }
  function assignAct() {
    const i = curM(); S.as[i] = P.alloy; const ok = D.met.map((o, k) => S.as[k] === o.k).filter(Boolean).length; X.row([`№${i + 1}`, "оноолт", ALLOY[P.alloy][0], "", "", "", ""]);
    if (ok >= 5 && S.cal) { S.okM = 1; X.step(3); }
    const done = S.as.filter(Boolean).length; if (done === 6) X.result(`Металл ялгалт: зөв ${ok}/6 (${D.met.map((o, k) => `№${k + 1} ${S.as[k] === o.k ? "✓" : "✗ " + ALLOY[o.k][0]}`).join(", ")}). ${S.cal ? "" : "<b>Хэмжигчийг эталоноор тохируулаагүй</b> — үр дүн системийн алдаатай. "}` + scoreHTML());
    else X.note(`№${i + 1} → ${ALLOY[P.alloy][0]} (${done}/6 оноосон)`); dirty = true;
  }
  function score() { const p = [["цагираг хэмжсэн", S.ms.length >= D.n ? 20 : 0], ["он тогтоосон", S.okD ? 30 : 0], ["Карстен A_w", S.okK ? 20 : 0], ["металл ≥ 5/6", S.okM ? 20 : 0], ["тохируулга", S.cal ? 10 : 0]]; return { p, s: p.reduce((a, q) => a + q[1], 0) }; }
  const scoreHTML = () => { const s = score(); return `<br>Оноо: ${s.p.map((q) => `${q[0]} ${q[1]}`).join(" · ")} → <b>${s.s}/100</b>`; };
  function drawBoard() {
    const key = [P.st, S.ms.length, P.end, P.std, S.kR.length, Math.round(S.kt * 2), S.rd.map((q) => (q ? q.v : "")).join(), S.cal, S.as.join(), S.mag.join(), (S.scan || []).length, P.stone, P.treat, P.freq, P.mobj, S.kOn, S.kEmpty, S.kFit ? S.kFit.a : "", S.okK, Math.round(S.kOff * 100)].join("|"); if (!drawKey(bd.scr, key)) return;
    bd.scr.set((c, W) => {
      c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, W, 700);
      if (P.st === "dendro") { const q = cmp(+P.end);
        txt(c, `Дендрохронологи · цагираг ${S.ms.length}/${D.n} · стандартчилал ${P.std === "HO" ? "Холлштейн" : "Бейли–Пилчер"}`, 20, 30, { f: F(23, 800) });
        txt(c, q && Number.isFinite(q.t) ? `Сүүлийн цагираг ${+P.end} он: давхцал ${q.no}, r = ${nf(q.r, 3)}, t = ${nf(q.t, 2)}, GLK = ${nf(q.glk, 1)} %` : "Давхцал хангалтгүй / хэмжилт дутуу", 20, 70, { f: F(21, 700), c: q && q.t >= 3.5 ? "#15803d" : "#334155" });
        const sc = S.scan || []; if (sc.length) gplot(c, 10, 100, W - 20, 420, [{ pts: sc, c: "#2563eb", w: 2 }], { fs: 17, xr: [1450, Y1], xl: "Сүүлийн цагиргийн он (бүх байрлал)", yl: "t", lines: [{ y: 3.5, n: "t = 3.5", c: "#dc2626" }, { x: +P.end, n: String(+P.end), c: "#f59e0b" }] });
        else { const pts = S.ms.map((w, i) => [i + 1, w]); gplot(c, 10, 100, W - 20, 420, [{ pts, c: "#7c2d12", w: 2 }], { fs: 17, xl: "Цагиргийн № (цөмөөс)", yl: "Өргөн, мм" }); } }
      else if (P.st === "karsten") { const tot = S.kOn ? kLevel(S.kt) : 0;
        txt(c, `Карстений хоолой · ${STONE[P.stone][0]} · ${TREAT[P.treat][0]}`, 20, 30, { f: F(23, 800) });
        txt(c, S.kOn ? `t = ${nf(S.kt, 1)} мин · хоолойд ${nf(tot - S.kOff, 2)} / 4.00 мл · нийт ${nf(tot, 2)} мл` : "Туршилт эхлээгүй", 20, 70, { f: F(21, 700), c: S.kOn && tot - S.kOff > 3.6 ? "#b91c1c" : "#334155" });
        S.kR.slice(-12).forEach((q, i) => txt(c, `${nf(q[0], 1)} мин — ${nf(q[1], 2)} мл (нийт ${nf(q[2], 2)})`, 30, 120 + i * 34, { f: F(19, 600) }));
        if (S.kFit) txt(c, `A_w = ${nf(S.kFit.a, 4)} мл/(см²·мин½)`, 560, 120, { f: F(24, 800), c: "#0369a1" }); }
      else { txt(c, `Металл: % IACS · ${S.cal ? "тохируулсан (8.6 ба 101 % IACS эталон)" : "ТОХИРУУЛААГҮЙ"} · ${+P.freq} кГц`, 20, 30, { f: F(23, 800), c: S.cal ? "#0f172a" : "#b91c1c" });
        D.met.forEach((o, i) => { const y = 80 + i * 70, q = S.rd[i]; c.fillStyle = i === curM() ? "#fef3c7" : "#f5f5f4"; c.fillRect(14, y - 26, W - 28, 60);
          txt(c, `№${i + 1}`, 24, y, { f: F(21, 800) }); txt(c, S.mag[i] ? (S.mag[i] === 2 ? "соронз: татна" : "соронз: үгүй") : "соронз: —", 100, y, { f: F(19, 700), c: S.mag[i] === 2 ? "#b91c1c" : "#334155" });
          txt(c, q ? (q.bad ? "тогтворгүй" : `${nf(q.v, 1)} % IACS @${q.f}`) : "—", 330, y, { f: F(20, 800) }); txt(c, S.as[i] ? ALLOY[S.as[i]][0] : "", 620, y, { f: F(18, 600), c: "#57534e" }); });
        txt(c, "Лавлах (сургалтын): Cu ≈ 97 · Ag ≈ 102 · Cu–20Zn ≈ 33 · Cu–35Zn ≈ 27 · Cu–6Sn ≈ 16 · Cu–10Sn ≈ 10 · Fe — соронзон", 20, 520, { f: F(17, 700), c: "#475569" }); }
    });
  }
  function status() { return P.st === "dendro" ? `Дендро: ${S.ms.length}/${D.n} цагираг` : P.st === "karsten" ? (S.kOn ? `Карстен: ${nf(S.kt, 1)} мин` : "Карстен: бэлэн") : `Металл №${curM() + 1}`; }
  const I = {
    title: "Материалын судалгаа: дендрохронологи, Карстений хоолойн ус шингээлт, металлыг % IACS-ээр эвдэлгүй ялгах",
    goal: "<b>Дендро:</b> модон эдлэлийн цагиргийн өргөнийг хэмжиж стандартчилаад лавлах он дараалалтай гулсуулан тулгаж (r, t ≥ 3.5, GLK) сүүлийн цагиргийн он ба огтолсон оныг тогтоо. " +
      "<b>Карстен:</b> чулууны ус шингээлтийн коэффициентийг √t-ийн шугаман хамаарлаар ол (EN 16302). <b>Металл:</b> 6 эдлэлийг соронз ба тохируулсан хэмжигчийн % IACS-ээр (δ, lift-off) эвдэлгүй ялга.",
    kit: ["Цагиргийн хэмжих тавцан (0.01 мм), стерео микроскоп, зүсэлтийн хутга", "Лавлах он дараалал (бүс нутгийн, зохиомол сургалтын)", "Карстений хоолой (0–4 мл), хоолойн зуурмаг (пластилин), секундомер", "Эргүүлэг гүйдлийн % IACS хэмжигч (60/240/480 кГц), эталон 8.6 ба 101 % IACS", "Байнгын соронз", "Нитрил бээлий, ацетонгүй цэвэрлэгч хөвөн"],
    theory: "<p><b>Дендрохронологи:</b> насны хандлагыг арилгахын тулд цувааг стандартчилна: Бейли–Пилчер I = ln(100·wᵢ / 5 жилийн хөдөлгөөнт дундаж), Холлштейн W = 100·ln(wᵢ/wᵢ₋₁). Байрлал бүрд Пирсоны r, " +
      "<b>t = r·√(n − 2)/√(1 − r²)</b> (t ≥ 3.5 — ач холбогдолтой, ≥ 5 — найдвартай), Gleichläufigkeit (GLK) — дараалсан өөрчлөлтийн чиглэл давхцах хувь, p &lt; 0.01-ийн босго ≈ 50 + 2.33·50/√n %. Давхцал ≥ 50 жил. " +
      "Холтосны ирмэг байвал огтолсон он = сүүлийн цагиргийн он; зоргодос (sapwood) хэсэгчлэн байвал статистик хүрээгээр (шинэс 25–55 цагираг — сургалтын), зөвхөн цөмийн мод бол terminus post quem.</p>" +
      "<p><b>Карстений хоолой (EN 16302:2013, RILEM II.4):</b> Q/A = A_w·√t + b — капилляр шингээлт √t-тэй шугаман; A_w — ус шингээлтийн коэффициент, мл/(см²·мин½). A ≈ 4.9 см² (Ø 2.5 см). Хоолой хоосрохоос өмнө дахин дүүргэж нийлбэрийг хадгална.</p>" +
      "<p><b>% IACS:</b> 100 % IACS = 58.0 МС/м (Олон улсын зөөлрүүлсэн зэсийн стандарт). Эргүүлэг гүйдлийн нэвтрэх гүн <b>δ = 503/√(f·σ·μ_r)</b> (м; σ — С/м): зузаан t &lt; 2.6δ бол заалт буурна → давтамж өсгө. " +
      "Зэврэлтийн давхарга (lift-off) нөхөлтийн хязгаараас (~0.1 мм) их бол заалт буурна — жижиг цэгийг цэвэрлэх (ёс зүйн зөвшөөрөлтэй). Ферросоронзон (төмөр) материалд μ_r ≫ 1 тул % IACS хэмжилт хүчингүй — эхлээд соронзоор шалгана. Лавлах утгууд — сургалтын.</p>",
    safety: "Модон эдлэлийг зүсэхгүй — гадаргууг зөвхөн хамгийн бага талбайд хусаж, гэрэл зураг ба 3D-ээр баримтжуул. Карстений хоолойн зуурмаг тос ялгаруулдаггүй, чулуунд толбо үлдээдэггүй байх ёстой; эмзэг, давстай гадаргууд хэрэглэхгүй. " +
      "Металлын цэвэрлэх цэг ≤ 2–3 мм², консерваторын зөвшөөрөлтэй, баримтжуулсан; хүрлийн өвчинтэй (CuCl) эдлэлийг чийглэг орчинд гаргахгүй. Соронзыг электрон хэмжигч, зүрхний аппараттай хүнээс хол.",
    steps: ["Дендро: бүх цагиргийг хэмж", "Скан/гулсуулж он тогтоо (t ≥ 3.5, GLK), огтолсон оныг тодорхойл", "Карстен: дүүргэж, ≥ 5 уншилт, «Тохируулга» → A_w", "Металл: тохируул, соронз, % IACS, хайлш оноо (≥ 5/6)"],
    params: [
      { k: "st", n: "Ажлын байр", opts: [["dendro", "Дендрохронологи"], ["karsten", "Карстений хоолой"], ["metal", "Металл (% IACS)"]], v: "dendro" },
      { k: "std", n: "Стандартчилал", opts: [["BP", "Бейли–Пилчер (5 жилийн дундаж)"], ["HO", "Холлштейн (жилийн харьцаа)"]], v: "BP" },
      { k: "end", n: "Сүүлийн цагиргийн он (гулсуулах)", min: 1450, max: Y1, step: 1, v: 1700 },
      { k: "stone", n: "Чулуу / материал", opts: Object.keys(STONE).map((k) => [k, STONE[k][0]]), v: "sand" },
      { k: "treat", n: "Боловсруулалт", opts: Object.keys(TREAT).map((k) => [k, TREAT[k][0]]), v: "none" },
      { k: "spd", n: "Хугацааны хурд", opts: [["10", "×10"], ["60", "×60 (1 с = 1 мин)"], ["300", "×300"]], v: "60" },
      { k: "mobj", n: "Металл эдлэл №", min: 1, max: 6, step: 1, v: 1 },
      { k: "freq", n: "Давтамж", u: "кГц", opts: [["60", "60 кГц"], ["240", "240 кГц"], ["480", "480 кГц"]], v: "60" },
      { k: "spot", n: "Цэвэрлэсэн жижиг цэг дээр хэмжих", bool: true, v: false },
      { k: "alloy", n: "Хайлш оноох", opts: Object.keys(ALLOY).map((k) => [k, ALLOY[k][0]]), v: "cu" },
    ],
    actions: [{ k: "next", n: "Дараагийн цагираг", icon: "plus" }, { k: "all", n: "Бүгдийг хэмжих", icon: "play" }, { k: "scan", n: "Бүх байрлалаар скан", icon: "eye" }, { k: "date", n: "Он тогтоох", pri: true, icon: "rec" },
      { k: "kstart", n: "Хоолой дүүргэж эхлүүлэх", icon: "drop" }, { k: "kread", n: "Уншилт", icon: "rec" }, { k: "krefill", n: "Дахин дүүргэх", icon: "drop" }, { k: "kfit", n: "Тохируулга (A_w)", icon: "eye" },
      { k: "cal", n: "Эталоноор тохируулах", icon: "shuffle" }, { k: "mag", n: "Соронзоор шалгах", icon: "eye" }, { k: "iacs", n: "% IACS хэмжих", pri: true, icon: "play" }, { k: "assign", n: "Хайлш оноох", icon: "plus" }],
    chart: { x: "Он", y: "Индекс", series: [{ n: "Дээж / өгөгдөл", c: "#7c2d12" }, { n: "Лавлах / тохируулга", c: "#2563eb" }, { n: "t ≥ 3.5", c: "#dc2626" }] },
    cols: ["Ажил", "Утга 1", "Утга 2", "Утга 3", "Утга 4", "Утга 5", "Дүн"],
    view: { pos: [-0.4, 6.6, 11.8], target: [-0.4, 0.8, 0.0] },
    reset() { const sd0 = S?.seed || 1748; S = fresh(sd0); rebuild(); cursor(); water.scale.y = 1; blockM.color.copy(X.col(STONE[P.stone][2])); probe.position.set(MX[0] - 1.3, 0.5, MX[2] - 0.4); magnet.position.set(MX[0] + 1.2, 0, MX[2] + 0.9); X.plotClear(); X.result(null); plotDendro(); meter.scr.set(["— % IACS", "тохируулаагүй"]); dirty = true; drawBoard(); setL(lbl, status()); },
    onParam(k) {
      if (k === "st") { lookSt(); X.plotClear(); if (P.st === "dendro") plotDendro(); else if (P.st === "karsten") plotK(); else plotM(); }
      if (k === "std") { refStd = stdz(D.ref, P.std); S.scan = null; plotDendro(); }
      if (k === "end") plotDendro();
      if (k === "stone") blockM.color.copy(X.col(STONE[P.stone][2]));
      if (k === "stone" || k === "treat") { if (S.kOn) { S.kOn = 0; S.kEmpty = 0; S.kR = []; S.kFit = null; S.kt = 0; S.kOff = 0; X.note("Материал өөрчлөгдсөн — Карстений туршилтыг дахин эхлүүл"); } }
      if (k === "mobj") { const i = curM(); probe.position.set(metals[i].position.x, 0.5, metals[i].position.z); }
      dirty = true;
    },
    onAction(k) {
      if (k === "next") measNext(false); else if (k === "all") measNext(true); else if (k === "scan") scanAct(); else if (k === "date") dateAct();
      else if (k === "kstart") { S.kOn = 1; S.kEmpty = 0; S.kt = 0; S.kOff = 0; S.kR = []; S.kFit = null; X.note("Хоолойг 0 тэмдэг хүртэл дүүргэж секундомер эхлэв"); if (P.st !== "karsten") { X.setParam("st", "karsten"); I.onParam("st"); } }
      else if (k === "kread") kRead();
      else if (k === "krefill") { if (!S.kOn) return X.note("Туршилт эхлээгүй", true); const inTube = kLevel(S.kt) - S.kOff; if (S.kEmpty || inTube > 4) return X.note("Хоолой аль хэдийн хоосорсон — туршилтыг дахин эхлүүл", true); S.kOff = kLevel(S.kt); X.note(`Дахин дүүргэв: ${nf(inTube, 2)} мл нэмэгдлээ (нийт ${nf(S.kOff, 2)} мл)`); }
      else if (k === "kfit") kFitAct();
      else if (k === "cal") { S.cal = 1; meter.scr.set(["101.0 / 8.6", "тохируулсан"]); X.row(["тохируулга", "101 % IACS", "8.6 % IACS", "", "", "", "2 цэгийн"]); X.note("Хэмжигчийг 101 ба 8.6 % IACS эталоноор тохируулав (lift-off нөхөлт 0.1 мм)"); }
      else if (k === "mag") magAct(); else if (k === "iacs") iacsAct(); else if (k === "assign") assignAct();
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (S.kOn && !S.kEmpty && S.kt < 600) { S.kt = Math.min(600, S.kt + dt * (+P.spd || 60) / 60); const inTube = kLevel(S.kt) - S.kOff; if (inTube > 4) { S.kEmpty = 1; X.note("Хоолой хоосорлоо — туршилтыг дахин эхлүүл (дүүргэлтийг цаг тухайд нь хий)", true); } water.scale.y = Math.max(0.001, clamp(1 - inTube / 4, 0, 1)); dirty = true; }
      else if (S.kOn) water.scale.y = Math.max(0.001, clamp(1 - (kLevel(S.kt) - S.kOff) / 4, 0, 1));
      else water.scale.y = 1;
      if (gT(dt) && dirty) { dirty = false; drawBoard(); setL(lbl, status()); }
    },
    read() {
      const q = cmp(+P.end), inT = S.kOn ? kLevel(S.kt) - S.kOff : 0, i = curM(), o = D.met[i], rd = S.rd[i];
      return [["Цагираг", `${S.ms.length}/${D.n}`], ["r / t / GLK", q && Number.isFinite(q.t) ? `${nf(q.r, 3)} / ${nf(q.t, 2)} / ${nf(q.glk, 0)} %` : "—"], ["Карстен t", S.kOn ? nf(S.kt, 1) : "—", "мин"], ["Хоолойд", S.kOn ? nf(inT, 2) : "—", "мл"],
        [`№${i + 1} % IACS`, rd ? (rd.bad ? "тогтворгүй" : nf(rd.v, 1)) : "—"], ["δ (60 кГц, лавлах)", o.k === "fe" ? "—" : nf(delta(o.s, +P.freq), 2), "мм"]];
    },
    busy: () => !!S.kOn && !S.kEmpty && S.kt < 600,
    snap: () => ({ seed: S.seed, ms: S.ms.slice(0, 200), f: { dated: S.dated, okD: S.okD, okFell: S.okFell, kOn: S.kOn, kEmpty: S.kEmpty, kt: S.kt, kOff: S.kOff, okK: S.okK, cal: S.cal, okM: S.okM }, kR: S.kR.slice(-40), kFit: S.kFit, mag: S.mag, rd: S.rd, as: S.as }),
    load(o) {
      if (!o) return; const seed = seedOf(o.seed); if (seed !== S.seed) { S = fresh(seed); rebuild(); }
      S.ms = arrOf(o.ms, D.n, (v) => clamp(fin(+v, 0.5), 0.01, 20));
      Object.assign(S, numK(Object.assign({}, o.f || {}), { dated: 0, okD: 0, okFell: 0, kOn: 0, kEmpty: 0, kt: 0, kOff: 0, okK: 0, cal: 0, okM: 0 })); S.kt = clamp(S.kt, 0, 600); S.kOff = clamp(S.kOff, 0, 100);
      S.kR = arrOf(o.kR, 40, (q) => { const a = Array.isArray(q) ? q : []; return [clamp(fin(+a[0], 0), 0, 600), clamp(fin(+a[1], 0), 0, 5), clamp(fin(+a[2], 0), 0, 100)]; });
      S.kFit = o.kFit && Number.isFinite(+o.kFit.a) && Number.isFinite(+o.kFit.b) ? { a: +o.kFit.a, b: +o.kFit.b } : null;
      S.mag = arrOf(o.mag, 6, (v) => clamp(Math.round(fin(+v, 0)), 0, 2)); while (S.mag.length < 6) S.mag.push(0);
      S.rd = arrOf(o.rd, 6, (q) => (q && Number.isFinite(+q.v) ? { v: clamp(+q.v, 0, 200), f: [60, 240, 480].includes(+q.f) ? +q.f : 60, bad: q.bad ? 1 : 0, thin: !!q.thin, lo: clamp(fin(+q.lo, 0), 0, 2) } : null)); while (S.rd.length < 6) S.rd.push(null);
      S.as = arrOf(o.as, 6, (v) => (Object.hasOwn(ALLOY, v) ? v : "")); while (S.as.length < 6) S.as.push("");
      cursor(); dirty = true;
    },
    dispose() {},
  };
  shadow(stage); shadow(block); return I;
};

/* ======================= decay — хуурамч хөгшрүүлэлтийн туршилтууд: ксенон/Blue Wool, давсны талсжилт, хүрлийн өвчин, Oddy ======================= */
M.decay = (X) => {
  const P = X.p, XE = [-5.1, 0, -0.4], SA = [-1.9, 0, 0.5], BR = [1.5, 0, 0.3], OD = [5.4, 0, 0.0];
  const H4 = (n) => 40 * 2 ** (n - 1);                      // ГС 4 (ΔE*ab ≈ 1.7) хүрэх ксенон тунг, кЖ/м² (300–400 нм) — сургалтын
  const dEof = (H, n) => (H > 0 ? 1.7 * (H / H4(n)) ** 0.75 : 0);
  const GS = (dE) => clamp(5 - Math.log2(Math.max(dE, 0.05) / 0.85), 1, 5);
  const STO = { sand: ["Элсэн чулуу", 0.19, 0.22, 0.09], lime: ["Оолит шохойн чулуу", 0.15, 0.3, 0.022], brick: ["Шатаасан тоосго", 0.27, 0.36, 0.03], marble: ["Гантиг", 0.006, 0.95, 0.01], gran: ["Боржин", 0.012, 0.95, 0.01] };
  const RHS = { licl: ["LiCl ханасан уусмал", 11], mgcl: ["MgCl₂ ханасан уусмал", 33], k2co3: ["K₂CO₃ ханасан уусмал", 43], mgno: ["Mg(NO₃)₂ ханасан уусмал", 53], nacl: ["NaCl ханасан уусмал", 75], kcl: ["KCl ханасан уусмал", 85], gen: ["Чийгшил үүсгэгч (тохируулгат)", 0] };
  const MAT = { oak: ["Царс (банз)", "PTU", "#a16207"], mdf: ["MDF хавтан", "PTU", "#b45309"], pvac: ["PVAc цавуу (хатсан)", "PPT", "#fef3c7"], felt: ["Ноосон эсгий", "UTP", "#7f1d1d"], pu: ["Полиуретан хөөс", "TTT", "#fde047"],
    board: ["Хүчилгүй картон (буфертэй)", "PPP", "#e7e5e4"], pe: ["Полиэтилен хөөс", "PPP", "#f8fafc"], sil: ["Ацетокси силикон", "PTU", "#e2e8f0"], rub: ["Вулканжуулсан резин", "UUP", "#1f2937"], cot: ["Угаасан цагаан даавуу", "PPP", "#fafaf9"] };
  const CC = { Ag: ["#d9dde0", "#c4a96c", "#3a2f2a"], Cu: ["#d08a64", "#8a4f35", "#4b5f3a"], Pb: ["#8d939a", "#b5bac0", "#efede6"] }, GR = "PTU";
  const CCc = {}; for (const m in CC) CCc[m] = CC[m].map((h) => X.col(h));
  // CARD — шугаман (холихын тулд), CARDh — canvas-д шууд бичих sRGB hex
  const CARDh = ["#1e3a8a", "#dbe4ff", "#b4232a", "#f6d5cf"], CARD = CARDh.map((h) => X.col(h)), MATc = Object.fromEntries(Object.keys(MAT).map((k) => [k, X.col(MAT[k][2])])), STC = [X.col("#d6c7a1"), X.col("#f8fafc")];
  const lbl = X.label("", [0, 4.4, -2.8], { cls: "big" }), gT = gate(8);
  /* ---- ксенон камер (ISO 105-B02) ---- */
  const xg = new T.Group(); X.add(xg, XE[0], 0, XE[2]); const grey = "#cbd5e1";
  [[2.4, 0.15, 1.6, 0, 0, 0], [2.4, 0.15, 1.6, 0, 2.0, 0], [0.12, 2.0, 1.6, -1.14, 0.15, 0], [0.12, 2.0, 1.6, 1.14, 0.15, 0], [2.4, 2.0, 0.1, 0, 0.15, -0.75]].forEach(([w, h, d, x, y, z]) => { const b = X.box(w, h, d, grey, { m: 0.4, r: 0.45 }); b.position.set(x, y, z); xg.add(b); });
  const glassF = X.box(2.2, 1.85, 0.02, own(X, "#93c5fd", { op: 0.16, r: 0.05 }), {}); glassF.position.set(0, 0.15, 0.78); xg.add(glassF);
  const lampM = own(X, "#e0e7ff", { e: "#c7d2fe", ei: 0.1 }), lamp = X.cyl(0.07, 0.07, 1.9, lampM); lamp.rotation.z = Math.PI / 2; lamp.position.set(0.95, 1.8, -0.1); xg.add(lamp);
  const [ccv, ccx] = canvas(1024, 512), cardT = ctex(ccv), card = new T.Mesh(new T.PlaneGeometry(1.9, 0.95), new T.MeshBasicMaterial({ map: cardT, toneMapped: false })); card.position.set(0, 0.95, -0.6); xg.add(card);
  const cover = X.box(1.94, 0.4, 0.03, "#334155", { m: 0.5 }); cover.position.set(0, 0.96, -0.57); xg.add(cover);
  X.tag(xg, "Ксенон нумын туршилтын камер (ISO 105-B02): цонхны шилэн шүүлтүүр, хар стандарт температур (BST), 42 Вт/м² (300–400 нм)");
  const xd = X.device({ w: 1.3, h: 0.8, d: 0.7, color: "#e2e8f0", screen: { w: 1.0, h: 0.4, px: 512 }, label: "Ксенон" }); X.add(xd.g, XE[0] + 0.3, 2.15, XE[2] - 0.1);
  /* ---- давсны талсжилт (EN 12370) ---- */
  const tank = X.box(1.3, 0.55, 0.8, own(X, "#bae6fd", { op: 0.25, r: 0.05 }), {}); X.add(tank, SA[0] - 0.6, 0, SA[2]); X.tag(tank, "14 %-ийн Na₂SO₄·10H₂O уусмал (20 °C), 2 цаг шингээх");
  const sol = X.box(1.24, 0.4, 0.74, own(X, "#7dd3fc", { op: 0.35, r: 0.1 }), {}); X.add(sol, SA[0] - 0.6, 0.02, SA[2]);
  const oven = X.rbox(1.3, 1.2, 1.0, 0.05, "#94a3b8", { m: 0.5, r: 0.4 }); X.add(oven, SA[0] + 1.0, 0, SA[2] - 0.5); X.tag(oven, "Хатаах шүүгээ 105 °C (≥ 16 цаг), дараа нь 2 цаг хөргөнө");
  const ovL = X.box(0.9, 0.06, 0.04, own(X, "#f97316", { e: "#f97316", ei: 0.2 })); X.add(ovL, SA[0] + 1.0, 1.0, SA[2]);
  const bal = X.device({ w: 1.1, h: 0.35, d: 0.9, color: "#f1f5f9", screen: { w: 0.8, h: 0.22, px: 384, x: 0, y: 0.2 }, label: "" }); X.add(bal.g, SA[0] + 0.3, 0, SA[2] + 1.2); X.tag(bal.g, "Аналитик жин (0.01 г)");
  const CUBE = [], cubeM = [];
  for (let j = 0; j < 3; j++) { const geo = new T.BoxGeometry(0.4, 0.4, 0.4, 6, 6, 6); geo.translate(0, 0.2, 0); const m = own(X, "#d6c7a1", { r: 0.95 }); cubeM.push(m);
    const c = new T.Mesh(geo, m); c.userData.base = Float32Array.from(geo.attributes.position.array); X.add(c, SA[0] - 0.9 + j * 0.45, 0, SA[2] + 0.75); CUBE.push(c); X.tag(c, `Чулуун шоо №${j + 1} (40 мм) — EN 12370`); }
  /* ---- хүрлийн өвчин (RH босго) ---- */
  const desc = X.lathe([[0.85, 0], [0.88, 0.1], [0.86, 0.7], [0.6, 1.05], [0.15, 1.15], [0.12, 1.3], [0, 1.3]], own(X, "#e0f2fe", { op: 0.22, r: 0.05, side: true }), {}); X.add(desc, BR[0], 0.12, BR[2]); X.tag(desc, "Чийгшлийн камер: ханасан давсны уусмал эсвэл чийгшил үүсгэгчээр RH тогтооно");
  const dBase = X.cyl(0.95, 0.95, 0.12, "#64748b", { m: 0.4 }); X.add(dBase, BR[0], 0, BR[2]);
  const [kcv, kcx] = canvas(512, 512), kT = ctex(kcv), coup = [];
  for (let j = 0; j < 3; j++) { const c = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.03, 32), [own(X, "#a16207", { m: 0.7, r: 0.4 }), own(X, "#ffffff", { r: 0.8, map: kT }), own(X, "#a16207")]); c.position.set(BR[0] - 0.5 + j * 0.5, 0.2, BR[2]); X.g.add(c); coup.push(c); X.tag(c, "CuCl-ээр бохирдуулсан зэсийн туршилтын купон (эдлэлээс дээж авахгүй)"); }
  const hyg = X.device({ w: 0.9, h: 0.9, d: 0.4, color: "#f8fafc", screen: { w: 0.7, h: 0.4, px: 384 }, label: "RH" }); X.add(hyg.g, BR[0] + 1.25, 0, BR[2] + 0.6, -0.4); X.tag(hyg.g, "Тохируулсан RH/T мэдрэгч (±1.5 % RH)");
  /* ---- Oddy туршилт ---- */
  const ov2 = X.rbox(2.3, 1.7, 1.2, 0.06, "#475569", { m: 0.4, r: 0.4 }); X.add(ov2, OD[0], 0, OD[2] - 0.75); X.tag(ov2, "Термостат 60 °C, 28 хоног");
  const TB = [], CP = [], LM = [];
  for (let s = 0; s < 5; s++) { const x = OD[0] - 0.9 + s * 0.45, tb = X.cyl(0.13, 0.13, 1.1, own(X, "#e0f2fe", { op: 0.25, r: 0.05 }), { seg: 16 }); X.add(tb, x, 0, OD[2]); TB.push(tb);
    const lm = X.cyl(0.1, 0.1, 0.18, own(X, "#ffffff", { r: 0.9 }), { seg: 12 }); X.add(lm, x, 0.02, OD[2]); LM.push(lm);
    const row = []; ["Ag", "Cu", "Pb"].forEach((m, k) => { const cm = own(X, CC[m][0], { m: 0.8, r: 0.35 }), cp = X.box(0.05, 0.22, 0.012, cm); X.add(cp, x - 0.06 + k * 0.06, 0.72, OD[2]); row.push(cm); }); CP.push(row);
    X.tag(tb, s ? `Туршилтын хоолой №${s}: материал + Ag, Cu, Pb купон + 0.5 мл ус` : "Хяналтын хоолой (материалгүй): купонууд цэвэр үлдэх ёстой"); }
  const bd = board(X, 5.2, 2.6, { px: 1100, y: 0.9 }); X.add(bd.g, 0, 0, -2.8); X.tag(bd.g, "Туршилтын самбар");
  /* ---- төлөв ---- */
  let S = null, D = null, dirty = true, cardDirty = true, coupDirty = true, odDirty = true;
  function genD(seed) { const r = rng(seed); return { ns: 2 + r() * 4.5, uv: 1.2 + r() * 1.5, th: r(), rhc: 40 + Math.floor(r() * 7), cube: [0, 1, 2].map(() => [1 + 0.06 * r.g(), 1 + 0.1 * r.g(), 1 + 0.2 * r.g(), r() * 1e6 | 0]), puPb: r() < 0.5 ? 1 : 2, feltCu: r() < 0.5 ? 1 : 0 }; }
  const fresh = (seed) => ({ seed, L: { H: 0, tg: 0, ms: [], nonstd: 0, rated: 0, okR: 0, okM: 0 }, sa: { w0: 0, cyc: 0, tg: 0, ph: 0, t: 0, w: [], nonstd: 0, conc: 14, dry60: 0, cl: "", ok: 0 }, br: { runs: [], run: 0, t: 0, rh: 0, cov: 0, ok: 0, est: 0 }, od: { tb: ["", "", "", "", ""], gl: 1, day: 0, run: 0, insp: 0, rt: ["", "", "", "", ""] } });
  /* ---- гэрэл ---- */
  const fS = () => (P.filt ? 1 : 1.25 * D.uv) * (+P.bst === 63 ? 1 + 0.6 * D.th : 1), fB = () => (P.filt ? 1 : 1.25) * (+P.bst === 63 ? 1.05 : 1);
  const dES = (H) => dEof(H * fS(), D.ns), dEB = (H, n) => dEof(H * fB(), n);
  function drawCard() {
    const c = ccx, W = 1024, Hh = 512, H = S.L.H; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, Hh);
    for (let n = 1; n <= 9; n++) { const x = 20 + (n - 1) * 110, isS = n === 9, ia = isS ? 2 : 0, a = CARD[ia], b = CARD[ia + 1], dE = isS ? dES(H) : dEB(H, n);
      c.fillStyle = CARDh[ia]; c.fillRect(x, 40, 96, 210); _c.copy(a).lerp(b, 1 - Math.exp(-dE / 9)).convertLinearToSRGB(); c.fillStyle = "#" + _c.getHexString(); c.fillRect(x, 262, 96, 210);
      txt(c, isS ? "Дээж" : `BW${n}`, x + 48, 20, { f: F(22, 800), a: "center", c: "#0f172a" }); txt(c, nf(dE, 1), x + 48, 492, { f: F(20, 800), a: "center", c: "#334155" }); }
    cardT.needsUpdate = true;
  }
  function lMeas() {
    if (S.L.H <= 0) return X.note("Эхлээд гэрэлтүүл", true); if (S.L.ms.length >= 40) S.L.ms.shift();
    const r = rng(S.seed + 9 + S.L.ms.length * 13), H = S.L.H, es = Math.max(0, dES(H) + 0.08 * r.g()), eb = []; for (let n = 1; n <= 8; n++) eb.push(+Math.max(0, dEB(H, n) + 0.08 * r.g()).toFixed(2));
    S.L.ms.push([+H.toFixed(0), +es.toFixed(2), eb]); if (es >= 1.2 && es <= 2.4) { S.L.okM = 1; }
    X.row(["гэрэл", +H.toFixed(0), +es.toFixed(2), +GS(es).toFixed(1), eb.map((v, i) => `${i + 1}:${nf(v, 1)}`).slice(0, 4).join(" "), eb.map((v, i) => `${i + 1}:${nf(v, 1)}`).slice(4).join(" "), es > 2.4 ? "хэтэрсэн (ГС < 4)" : es >= 1.2 ? "ГС 4 орчим" : "дутуу"]);
    X.note(`H = ${nf(H, 0)} кЖ/м²: дээжийн ΔE*ab = ${nf(es, 2)} (саарал шатлал ≈ ${nf(GS(es), 1)})`); plotL(); dirty = true;
  }
  function plotL() { if (P.test !== "light") return; const n = clamp(Math.floor(+P.bw), 1, 8), n2 = Math.min(8, n + 1);
    X.chartCfg({ x: "Ксенон тун H, кЖ/м² (300–400 нм)", y: "ΔE*ab", xr: null, yr: null, type: "line", fit: false, lines: [{ y: 1.7, n: "ГС 4 (ΔE 1.7)", c: "#dc2626" }, { y: 3.4, n: "ГС 3", c: "#f59e0b" }], series: [{ n: "Дээж", c: "#b4232a" }, { n: `BW${n}`, c: "#1e3a8a" }, { n: `BW${n2}`, c: "#60a5fa" }] });
    X.plotSet(0, S.L.ms.map((q) => [q[0], q[1]])); X.plotSet(1, S.L.ms.map((q) => [q[0], q[2][n - 1]])); X.plotSet(2, S.L.ms.map((q) => [q[0], q[2][n2 - 1]])); }
  function lRate() {
    if (!S.L.ms.length) return X.note("Эхлээд ΔE хэмж", true);
    let last = S.L.ms[0]; for (const q of S.L.ms) if (Math.abs(q[1] - 1.7) < Math.abs(last[1] - 1.7)) last = q;   /* ГС 4-т хамгийн ойр хэмжилт */
    const bw = +P.bw, std = P.filt && +P.bst === 47 && !S.L.nonstd, near = last[1] >= 1.2 && last[1] <= 2.4, ok = std && near && Math.abs(bw - D.ns) <= 0.5;
    S.L.rated = bw; S.L.okR = ok ? 1 : 0; if (ok) X.step(0);
    X.row(["гэрэл: үнэлгээ", bw, last[1], "", std ? "стандарт нөхцөл" : "СТАНДАРТ БУС", "", ok ? "зөв" : "буруу"]);
    X.result(`ISO 105-B02 (арга 1): дээж ГС 4 (ΔE*ab ≈ 1.7, ISO 105-A02) хүрэх үед ижил өөрчлөлттэй Blue Wool → <b>гэрэлд тэсвэрлэх зэрэг ${bw}</b>. ` + (ok ? `Зөв (H = ${last[0]} кЖ/м²-ийн хэмжилтээр).` : !near ? `ГС 4-т (ΔE 1.2–2.4) ойр хэмжилт алга (хамгийн ойр нь ΔE ${nf(last[1], 2)}) — бага алхмаар гэрэлтүүлж дахин хэмж.` : std ? `Буруу — дээжийн ΔE-г BW тус бүртэй харьцуул (жинхэнэ ≈ ${nf(D.ns, 1)}).` : "Нөхцөл стандарт бус (цонхны шүүлтүүргүй эсвэл BST ≠ 47 °C) — үр дүнг жишиж болохгүй; дээжийн UV/дулааны мэдрэмж BW-ээс өөр тул зэрэг хазайна.") + scoreHTML());
    dirty = true;
  }
  /* ---- давс ---- */
  const curStone = () => STO[P.ss] || STO.sand;
  function saltAt(j, n) {
    const [nm, phi0, fc0, kL0] = curStone(), q = D.cube[j], phi = phi0 * q[0], fc = clamp(fc0 * q[1], 0.05, 0.9), kL = kL0 * q[2] * (S.sa.dry60 ? 0.6 : 1), M0 = 2.65 * (1 - phi) * 64;
    const up = phi * 64 * 1.06 * 0.062 * 0.8 * (S.sa.conc / 14); let salt = 0, loss = 0;
    for (let c = 1; c <= n; c++) { const fill = salt * 1.57 / (phi * 64 || 1); /* мирабилит ~4.2× эзэлхүүнтэй */ salt += up * Math.max(0, 1 - fill); const ex = Math.max(0, fill - fc); if (ex > 0) { const dl = M0 * kL * ex * (1 + 0.15 * c); loss += dl; salt *= Math.max(0, 1 - dl / M0 * 4); } }
    void nm; return { M0, salt, loss, M: M0 + salt - loss };
  }
  let geoK = "";
  function restCubes() { for (let j = 0; j < 3; j++) CUBE[j].position.set(SA[0] - 0.9 + j * 0.45, 0, SA[2] + 0.75); ovL.material.emissiveIntensity = 0.2; }
  function cubeGeo() {
    const gk = [S.seed, P.ss, S.sa.cyc, S.sa.conc, S.sa.dry60].join(); if (gk === geoK) return; geoK = gk;
    for (let j = 0; j < 3; j++) { const st = saltAt(j, S.sa.cyc), dmg = st.loss / st.M0, a = clamp(dmg * 1.4, 0, 0.12), g = CUBE[j].geometry, pa = g.attributes.position.array, b = CUBE[j].userData.base, sd0 = D.cube[j][3];
      for (let i = 0; i < pa.length; i += 3) { const x = b[i], y = b[i + 1] - 0.2, z = b[i + 2], e = (Math.abs(x) > 0.19) + (Math.abs(y) > 0.19) + (Math.abs(z) > 0.19);
        let h = Math.imul(Math.round(x * 1e3) * 73856093 ^ Math.round(y * 1e3) * 19349663 ^ Math.round(z * 1e3) * 83492791, 2654435761) ^ sd0; h = ((h >>> 0) % 1000) / 1000;
        const k = e >= 2 ? a * (0.5 + h) : e === 1 ? a * 0.2 * h : 0, s = 1 - k * 1.2; pa[i] = x * s; pa[i + 1] = y * s + 0.2; pa[i + 2] = z * s; }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); cubeM[j].color.copy(STC[0]).lerp(STC[1], clamp(st.salt / st.M0 * 12, 0, 0.6)); }
  }
  function sWeigh() {
    if (S.sa.ph > 0) return X.note("Мөчлөг дуусаагүй байна", true);
    if (!S.sa.w0) { S.sa.w0 = 1; S.sa.conc = +P.conc; S.sa.dry60 = +P.dryT === 60 ? 1 : 0; }
    const r = rng(S.seed + 41 + S.sa.cyc * 7), m = [0, 1, 2].map((j) => +(saltAt(j, S.sa.cyc).M + 0.01 * r.g()).toFixed(2));
    if (S.sa.w.length && S.sa.w[S.sa.w.length - 1][0] === S.sa.cyc) S.sa.w.pop(); S.sa.w.push([S.sa.cyc, m]); if (S.sa.w.length > 32) S.sa.w.shift();
    const m0 = S.sa.w[0][1], dm = m.map((v, j) => (v - m0[j]) / m0[j] * 100);
    bal.scr.set([`${nf(m[0], 2)} г`]); X.row(["давс", S.sa.cyc, m[0], m[1], m[2], +mean(dm).toFixed(2), S.sa.cyc ? `ΔM ${nf(mean(dm), 2)} %` : "M₀ (тогтмол жин)"]);
    plotS(); dirty = true;
  }
  function plotS() { if (P.test !== "salt" || !S.sa.w.length) return; const m0 = S.sa.w[0][1];
    X.chartCfg({ x: "Мөчлөг", y: "ΔM, %", xr: [0, 15], yr: null, type: "line", fit: false, lines: [{ y: 0, n: "", c: "#94a3b8" }, { y: -10, n: "−10 %", c: "#dc2626" }], series: [{ n: "Шоо 1", c: "#a16207" }, { n: "Шоо 2", c: "#16a34a" }, { n: "Шоо 3", c: "#2563eb" }] });
    for (let j = 0; j < 3; j++) X.plotSet(j, S.sa.w.map((q) => [q[0], (q[1][j] - m0[j]) / m0[j] * 100])); }
  function sConc() {
    const w = S.sa.w; if (w.length < 2) return X.note("Жигнэлт хангалтгүй", true);
    const last = w[w.length - 1], m0 = w[0][1], dm = last[1].map((v, j) => (v - m0[j]) / m0[j] * 100), md = mean(dm), cl = md >= -1 ? "good" : md >= -10 ? "mid" : "poor";
    const std = S.sa.conc === 14 && !S.sa.dry60 && !S.sa.nonstd, ok = std && last[0] >= 15 && w.length >= 10 && P.scl === cl; S.sa.cl = P.scl; S.sa.ok = ok ? 1 : 0; if (ok) X.step(1);
    const nm = { good: "тэсвэртэй", mid: "дунд зэрэг", poor: "тэсвэр муу" };
    X.row(["давс: дүгнэлт", last[0], +md.toFixed(2), +sd(dm).toFixed(2), nm[P.scl], std ? "стандарт" : "стандарт бус", ok ? "зөв" : "буруу"]);
    X.result(`EN 12370: ${curStone()[0]}, ${last[0]} мөчлөгийн дараа <b>ΔM = ${nf(md, 2)} ± ${nf(sd(dm), 2)} %</b> (3 шоо). Эхний мөчлөгүүдэд жин <b>нэмэгддэг</b> — давс сүвэнд хуримтлагдаж, эвдрэлийг далдалдаг; эвдрэл нь ирмэг, булангаас эхэлнэ. ` +
      `Ангилал (сургалтын босго: ≥ −1 % тэсвэртэй, −1…−10 % дунд, &lt; −10 % муу): <b>${nm[cl]}</b>; таны дүгнэлт: ${nm[P.scl]} — ${ok ? "зөв" : last[0] < 15 ? "15 мөчлөг дуусгаагүй" : !std ? "нөхцөл стандарт бус (14 % уусмал, 105 °C хатаалт)" : w.length < 10 ? "мөчлөг бүрийн жигнэлт дутуу" : "буруу"}.` + scoreHTML());
    dirty = true;
  }
  /* ---- хүрэл ---- */
  const rhNow = () => (P.rhs === "gen" ? +P.rh : RHS[P.rhs] ? RHS[P.rhs][1] : 50);
  function drawCoup() {
    const c = kcx, cov = S.br.cov, r = rng(S.seed + 3 + S.br.runs.length); c.fillStyle = "#9a5b34"; c.fillRect(0, 0, 512, 512);
    c.fillStyle = "rgba(60,30,20,0.5)"; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(r() * 512, r() * 512, 6 + r() * 20, 0, TAU); c.fill(); }
    const n = Math.min(400, Math.round(cov * 30)); c.fillStyle = "#86efac"; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(r() * 512, r() * 512, 3 + r() * 9, 0, TAU); c.fill(); }
    c.fillStyle = "#4ade80"; for (let i = 0; i < n / 3; i++) { c.beginPath(); c.arc(r() * 512, r() * 512, 2 + r() * 4, 0, TAU); c.fill(); }
    kT.needsUpdate = true;
  }
  function bDone() {
    const b = S.br, rhc = D.rhc + (b.bta ? 12 : 0), k = 0.036 * (b.bta ? 0.15 : 1), r = rng(S.seed + 61 + b.runs.length * 5), cov = Math.max(0, k * Math.max(0, b.rh - rhc) ** 1.5 * b.d + 0.12 * Math.abs(r.g()));
    b.cov = cov; b.run = 0; b.runs.push([b.rh, b.d, +cov.toFixed(2), b.bta ? 1 : 0]); if (b.runs.length > 30) b.runs.shift();
    const act = cov > 0.5; X.row(["хүрэл", b.rh, b.d, +cov.toFixed(2), b.bta ? "BTA" : "", "", act ? "ИДЭВХТЭЙ (ногоон нунтаг)" : "өөрчлөлтгүй"]);
    X.note(`RH ${b.rh} %, ${b.d} хоног: шинэ ногоон толбо ${nf(cov, 2)} % талбай → ${act ? "хүрлийн өвчин идэвхжсэн" : "идэвхгүй"}`, act); coupDirty = true; plotB(); dirty = true;
  }
  function plotB() { if (P.test !== "bronze") return; X.chartCfg({ x: "Харьцангуй чийгшил RH, %", y: "Шинэ толбоны талбай (хоногт), %", xr: [10, 100], yr: null, type: "scatter", fit: false, lines: [{ y: 0.5 / 7, n: "харагдах босго (7 хоног)", c: "#94a3b8" }], series: [{ n: "BTA-гүй", c: "#16a34a" }, { n: "BTA-тай", c: "#7c3aed" }, { n: "", c: "#000" }] });
    X.plotSet(0, S.br.runs.filter((q) => !q[3]).map((q) => [q[0], q[2] / q[1]])); X.plotSet(1, S.br.runs.filter((q) => q[3]).map((q) => [q[0], q[2] / q[1]])); X.plotSet(2, []); }
  function bConc() {
    const R = S.br.runs.filter((q) => !q[3]); if (R.length < 3) return X.note("BTA-гүй дор хаяж 3 туршилт хий", true);
    const est = +P.rhc, act = R.filter((q) => q[2] > 0.5).map((q) => q[0]), ina = R.filter((q) => q[2] <= 0.5).map((q) => q[0]);
    const lo = ina.length ? Math.max(...ina) : 0, hi = act.length ? Math.min(...act) : 100, ok = Math.abs(est - D.rhc) <= 2 && hi - lo <= 8; S.br.est = est; S.br.ok = ok ? 1 : 0; if (ok) X.step(2);
    X.row(["хүрэл: дүгнэлт", est, lo, hi, "", "", ok ? "зөв" : "буруу"]);
    X.result(`Хүрлийн өвчин: CuCl (нантокит) + H₂O + O₂ → Cu₂(OH)₃Cl (атакамит/паратакамит, цайвар ногоон нунтаг) — RH босгоос дээш идэвхжинэ. Таны туршилтаар идэвхгүй хамгийн өндөр RH = ${lo} %, идэвхтэй хамгийн бага RH = ${hi === 100 ? "—" : hi + " %"}; ` +
      `таны тооцсон босго <b>${est} %</b> — ${ok ? "зөв" : hi - lo > 8 ? "завсар өргөн: босгыг илүү нарийн хашиж туршина уу" : "буруу"}. Хадгалах зөвлөмж: RH ≤ ${est - 5} % (босгоос 5 %-иар доош, сургалтын). BTA нь Cu(I)-тэй полимер бүрхүүл үүсгэж идэвхжлийг сааруулна.` + scoreHTML());
    dirty = true;
  }
  /* ---- Oddy ---- */
  const grade = (s, m) => { const k = S.od.tb[s]; if (!k) return S.od.gl ? 0 : m === "Pb" ? 0 : 1; const g0 = GR.indexOf(MAT[k][1]["AgCuPb".indexOf(m) / 2]); let g = g0;
    if (k === "pu" && m === "Pb") g = D.puPb; if (k === "felt" && m === "Cu") g = D.feltCu; if (!S.od.gl && m !== "Pb") g = Math.max(g, 1); return g; };
  const overall = (s) => Math.max(grade(s, "Ag"), grade(s, "Cu"), grade(s, "Pb"));
  function coupCols() { const f = clamp(S.od.day / 28, 0, 1); for (let s = 0; s < 5; s++) ["Ag", "Cu", "Pb"].forEach((m, k) => { const g = S.od.day > 0 ? grade(s, m) : 0; CP[s][k].color.copy(CCc[m][0]).lerp(CCc[m][g], f); });
    for (let s = 0; s < 5; s++) { const k = S.od.tb[s]; LM[s].visible = !!k; if (k) LM[s].material.color.copy(MATc[k]); } }
  function oInsp() {
    if (S.od.day < 28) return X.note("28 хоног дуусаагүй", true); S.od.insp = 1;
    for (let s = 0; s < 5; s++) { const k = S.od.tb[s]; if (s && !k) continue; X.row([s ? `Oddy №${s}` : "Oddy хяналт", s ? MAT[k][0] : "материалгүй", "Ag " + GR[grade(s, "Ag")], "Cu " + GR[grade(s, "Cu")], "Pb " + GR[grade(s, "Pb")], "", s ? "" : overall(0) ? "ХЯНАЛТ БОХИРДСОН — туршилт хүчингүй" : "цэвэр — хүчинтэй"]); }
    X.note(overall(0) ? "Хяналтын купон зэврэлттэй — гараар хүрсэн (хурууны хээ). Бээлийтэйгээр дахин хий" : "Хяналт цэвэр. Хоолой тус бүрийг P/T/U-ээр үнэл", !!overall(0)); dirty = true;
  }
  function oRate() {
    if (!S.od.insp) return X.note("Эхлээд купонуудыг шалга", true); const s = clamp(+P.oslot | 0, 1, 4); if (!S.od.tb[s]) return X.note(`№${s} хоолой хоосон`, true);
    S.od.rt[s] = P.orate; const used = [1, 2, 3, 4].filter((q) => S.od.tb[q]), good = used.filter((q) => S.od.rt[q] === GR[overall(q)]).length, valid = !overall(0);
    const ok = valid && used.length >= 3 && good === used.length && used.every((q) => S.od.rt[q]); S.od.ok = ok ? 1 : 0; if (ok) X.step(3);
    X.row([`Oddy №${s}: үнэлгээ`, MAT[S.od.tb[s]][0], P.orate, "", "", "", P.orate === GR[overall(s)] ? "зөв" : "буруу"]);
    if (used.every((q) => S.od.rt[q])) X.result(`Oddy туршилт (60 °C, 100 % RH, 28 хоног; Ag, Cu, Pb купон): ${used.map((q) => `${MAT[S.od.tb[q]][0]} — <b>${S.od.rt[q]}</b>${S.od.rt[q] === GR[overall(q)] ? " ✓" : " ✗ (" + GR[overall(q)] + ")"}`).join("; ")}. ` +
      `P — үзмэрийн орчинд байнга хэрэглэж болно, T — түр (≤ 6 сар), U — хэрэглэхгүй. Нэгдсэн үнэлгээ = гурван металлын хамгийн муу нь. ${valid ? "" : "<b>Хяналт бохирдсон тул үр дүн хүчингүй.</b> "}` + scoreHTML());
    else X.note(`№${s} → ${P.orate}`); dirty = true;
  }
  /* ---- оноо, самбар ---- */
  function score() { const p = [["гэрэл: ΔE ≈ ГС 4", S.L.okM ? 10 : 0], ["гэрэл: BW зэрэг", S.L.okR ? 15 : 0], ["давс: EN 12370", S.sa.ok ? 25 : 0], ["хүрэл: RH босго", S.br.ok ? 25 : 0], ["Oddy: P/T/U", S.od.ok ? 25 : 0]]; return { p, s: p.reduce((a, q) => a + q[1], 0) }; }
  const scoreHTML = () => { const s = score(); return `<br>Оноо: ${s.p.map((q) => `${q[0]} ${q[1]}`).join(" · ")} → <b>${s.s}/100</b>`; };
  function drawBoard() {
    const key = [P.test, S.L.ms.length, Math.round(S.L.H), S.sa.cyc, S.sa.w.length, S.br.runs.length, S.br.run ? Math.round(S.br.t) : -1, S.od.day | 0, S.od.insp, S.od.tb.join(), S.od.rt.join(), P.ss, P.filt, P.bst, P.rhs, P.rh, P.bta, S.sa.ph, S.sa.w0, S.od.gl, S.od.run, S.br.ok, S.sa.ok, S.od.ok, S.L.okM, S.L.okR].join("|"); if (!drawKey(bd.scr, key)) return;
    bd.scr.set((c, W) => { c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, W, 600);
      if (P.test === "light") { txt(c, `Ксенон (ISO 105-B02) · H = ${nf(S.L.H, 0)} кЖ/м² · ${P.filt ? "цонхны шилэн шүүлтүүр" : "ШҮҮЛТҮҮРГҮЙ"} · BST ${+P.bst} °C`, 20, 30, { f: F(22, 800), c: P.filt && +P.bst === 47 ? "#0f172a" : "#b91c1c" });
        const q = S.L.ms[S.L.ms.length - 1]; if (q) { const bars = q[2].concat([q[1]]); bars.forEach((v, i) => { const x = 40 + i * 112, h = Math.min(360, v * 60); c.fillStyle = i === 8 ? "#b4232a" : "#1e3a8a"; c.fillRect(x, 470 - h, 80, h); txt(c, i === 8 ? "Дээж" : `BW${i + 1}`, x + 40, 500, { f: F(20, 800), a: "center" }); txt(c, nf(v, 2), x + 40, 456 - h, { f: F(19, 700), a: "center" }); });
          c.strokeStyle = "#dc2626"; c.setLineDash([10, 8]); c.lineWidth = 3; c.beginPath(); c.moveTo(20, 470 - 1.7 * 60); c.lineTo(W - 20, 470 - 1.7 * 60); c.stroke(); c.setLineDash([]); txt(c, "ΔE*ab = 1.7 (саарал шатлал 4)", W - 30, 470 - 1.7 * 60 - 16, { f: F(19, 700), c: "#dc2626", a: "right" }); }
        else txt(c, "Гэрэлтүүлээд «ΔE хэмжих» (спектрофотометр, D65/10°)", 20, 90, { f: F(21, 600), c: "#475569" }); }
      else if (P.test === "salt") { txt(c, `EN 12370 · ${curStone()[0]} · мөчлөг ${S.sa.cyc}/15 · ${S.sa.ph > 0 ? ["", "шингээлт 2 ц", "хатаалт 105 °C", "хөргөлт 2 ц"][S.sa.ph] : "бэлэн"}`, 20, 30, { f: F(22, 800) });
        if (S.sa.w.length) { const m0 = S.sa.w[0][1]; gplot(c, 10, 60, W - 20, 470, [0, 1, 2].map((j) => ({ pts: S.sa.w.map((q) => [q[0], (q[1][j] - m0[j]) / m0[j] * 100]), c: ["#a16207", "#16a34a", "#2563eb"][j], w: 3, dots: 5 })), { fs: 18, xr: [0, 15], xl: "Мөчлөг", yl: "ΔM, %", lines: [{ y: 0, c: "#94a3b8" }, { y: -10, n: "−10 %", c: "#dc2626" }] }); }
        else txt(c, "Шоонуудыг 105 °C-т тогтмол жин хүртэл хатааж M₀-г жигнэ («Жигнэх»)", 20, 90, { f: F(21, 600), c: "#475569" }); }
      else if (P.test === "bronze") { txt(c, `Хүрлийн өвчин · RH ${rhNow()} % (${RHS[P.rhs] ? RHS[P.rhs][0] : ""}) · ${P.bta ? "BTA-тай" : "BTA-гүй"}`, 20, 30, { f: F(22, 800) });
        if (S.br.run) txt(c, `Туршилт явж байна: ${nf(S.br.t, 0)}/${S.br.d} хоног`, 20, 75, { f: F(21, 700), c: "#0369a1" });
        S.br.runs.slice(-12).forEach((q, i) => txt(c, `RH ${q[0]} % · ${q[1]} хоног · ${q[3] ? "BTA · " : ""}толбо ${nf(q[2], 2)} % → ${q[2] > 0.5 ? "идэвхтэй" : "идэвхгүй"}`, 30, 120 + i * 36, { f: F(20, 700), c: q[2] > 0.5 ? "#15803d" : "#334155" })); }
      else { txt(c, `Oddy туршилт · ${S.od.day >= 28 ? "28 хоног дууссан" : S.od.run ? `${nf(S.od.day, 0)}/28 хоног` : "бэлдэж байна"} · ${S.od.gl ? "бээлийтэй" : "БЭЭЛИЙГҮЙ"}`, 20, 30, { f: F(22, 800), c: S.od.gl ? "#0f172a" : "#b91c1c" });
        for (let s = 0; s < 5; s++) { const k = S.od.tb[s], y = 90 + s * 92; c.fillStyle = s ? "#f5f5f4" : "#ecfeff"; c.fillRect(14, y - 32, W - 28, 80); txt(c, s ? `№${s}: ${k ? MAT[k][0] : "хоосон"}` : "Хяналт (материалгүй)", 30, y, { f: F(21, 800) });
          if (S.od.insp && (k || !s)) ["Ag", "Cu", "Pb"].forEach((m, j) => { const g = grade(s, m); c.fillStyle = CC[m][g]; c.fillRect(520 + j * 150, y - 22, 40, 44); txt(c, `${m} ${GR[g]}`, 570 + j * 150, y, { f: F(20, 800) }); });
          if (S.od.rt[s]) txt(c, `→ ${S.od.rt[s]}`, W - 40, y, { f: F(24, 800), a: "right", c: "#7c3aed" }); } }
    });
  }
  const status = () => (P.test === "light" ? `Ксенон: H ${nf(S.L.H, 0)} кЖ/м²` : P.test === "salt" ? `Давс: мөчлөг ${S.sa.cyc}/15` : P.test === "bronze" ? (S.br.run ? `RH ${S.br.rh} %: ${nf(S.br.t, 0)}/${S.br.d} хоног` : `RH ${rhNow()} %`) : `Oddy: ${nf(S.od.day, 0)}/28 хоног`);
  function look() { const t = P.test === "light" ? XE : P.test === "salt" ? SA : P.test === "bronze" ? BR : OD; X.look([t[0], 0.9, t[2]], 6.5); }
  const I = {
    title: "Хуурамч хөгшрүүлэлтийн туршилт: гэрэлд тэсвэр (Blue Wool), давсны талсжилт, хүрлийн өвчний RH босго, Oddy туршилт",
    goal: "Консервацийн материалын тэсвэрийг стандарт туршилтаар үнэл: <b>ISO 105-B02</b> ксенон камерт дээжийг Blue Wool эталонтой гэрэлтүүлж ΔE*ab-аар зэрэг тогтоох; <b>EN 12370</b> давсны 15 мөчлөгөөр чулууны жингийн өөрчлөлт; " +
      "CuCl-тэй купоноор <b>хүрлийн өвчний RH босгыг</b> хашиж тогтоох; <b>Oddy туршилтаар</b> үзмэрийн хайрцагны материалыг P/T/U ангилах.",
    kit: ["Ксенон нумын камер (цонхны шилэн шүүлтүүр, BST 47 °C), Blue Wool эталон 1–8, саарал шатлал (ISO 105-A02)", "Спектрофотометр (CIELAB, D65/10°)", "Na₂SO₄·10H₂O 14 % уусмал, 105 °C шүүгээ, 0.01 г жин, 40 мм шоо ×3", "Чийгшлийн камер, ханасан давсны уусмал / чийгшил үүсгэгч, CuCl-тэй зэс купон, BTA 3 % (этанол)", "Oddy: шилэн хоолой, Ag/Cu/Pb купон (99.5 %+), 60 °C термостат, нитрил бээлий"],
    theory: "<p><b>ISO 105-B02</b> (ксенон нум): дээжийг Blue Wool 1–8 эталонтой хамт гэрэлтүүлнэ; эталон бүр өмнөхөөсөө ойролцоогоор <b>2 дахин</b> тэсвэртэй. Дээжийн өнгөний өөрчлөлт саарал шатлал 4-т (ISO 105-A02: <b>ΔE*ab ≈ 1.7</b>) хүрэхэд ижил өөрчлөлттэй эталоны дугаар нь гэрэлд тэсвэрлэх зэрэг. " +
      "ΔE*ab = √(ΔL*² + Δa*² + Δb*²). Энд ΔE ∝ H<sup>0.75</sup> (сургалтын загвар), H — 300–400 нм-ийн тун, кЖ/м². Шүүлтүүргүй эсвэл өндөр BST-д UV/дулааны мэдрэмтгий дээж эталоноос өөрөөр өөрчлөгдөж зэрэг хазайна.</p>" +
      "<p><b>EN 12370</b>: 40 мм шоо, 14 % Na₂SO₄·10H₂O уусмалд 2 ц → 105 °C-т ≥ 16 ц → 2 ц хөргөх; 15 мөчлөг. ΔM = (M_n − M₀)/M₀·100 %. Эхэндээ давс хуримтлагдаж жин нэмэгдэнэ, сүвний дүүрэлт босгоос хэтрэхэд талсжилтын даралтаар ирмэг, булан цуурна.</p>" +
      "<p><b>Хүрлийн өвчин</b>: 4CuCl + O₂ + 4H₂O → 2Cu₂(OH)₃Cl + 2HCl, гарсан HCl дахин зэсийг идэж мөчлөг үргэлжилнэ. Ойролцоогоор RH 39–46 %-иас дээш идэвхждэг (уран зохиолд; энд seed-ээр тогтсон сургалтын босго). Ханасан давсны уусмал тогтмол RH өгнө (MgCl₂ 33 %, K₂CO₃ 43 %, Mg(NO₃)₂ 53 %, NaCl 75 % — 20–25 °C).</p>" +
      "<p><b>Oddy туршилт</b> (Robinson & Thickett-ийн 3-in-1 хувилбар): материал + Ag, Cu, Pb купон + ус, 60 °C, 28 хоног. Ag — хүхрийн нэгдэл, Cu — хлорид/хүхэр/хүчил, Pb — органик хүчил (цууны, шоргоолжны), формальдегид. " +
      "Ангилал: P (байнга), T (түр, ≤ 6 сар), U (хэрэглэхгүй). Хяналтын хоолой цэвэр байх ёстой. Материалын ангилал, тунгийн утгууд — сургалтын.</p>",
    safety: "Ксенон камерын UV — хаалгыг гэрэл унтраагүй үед бүү нээ. 105 °C шүүгээнээс халуун шоог хавчаараар ав. Na₂SO₄ уусмал нүдэнд цочроох — хамгаалалтын шил. BTA нь хоруу, хорт хавдар үүсгэж болзошгүй — татах шүүгээ, бээлий. Хар тугалгын купоныг бээлийтэй барьж, хаягдлыг тусад нь цуглуул.",
    steps: ["Гэрэл: ΔE ≈ 1.7 хүртэл гэрэлтүүлж BW зэрэг өг", "Давс: M₀, 15 мөчлөг, мөчлөг бүр жигнэж ангил", "Хүрэл: RH-аар хашиж босгыг ±2 %-д тогтоо", "Oddy: ≥ 3 материал, хяналт цэвэр, P/T/U"],
    params: [
      { k: "test", n: "Туршилт", opts: [["light", "Гэрэл (ISO 105-B02)"], ["salt", "Давс (EN 12370)"], ["bronze", "Хүрлийн өвчин (RH)"], ["oddy", "Oddy туршилт"]], v: "light" },
      { k: "filt", n: "Цонхны шилэн шүүлтүүр", bool: true, v: true },
      { k: "bst", n: "Хар стандарт температур", opts: [["47", "47 °C (стандарт)"], ["63", "63 °C"]], v: "47" },
      { k: "dose", n: "Гэрэлтүүлэх алхам", u: "кЖ/м²", opts: [["25", "25"], ["50", "50"], ["100", "100"], ["200", "200"], ["400", "400"]], v: "100" },
      { k: "bw", n: "Blue Wool зэрэг (үнэлгээ)", min: 1, max: 8, step: 0.5, v: 4 },
      { k: "ss", n: "Чулуу", opts: Object.keys(STO).map((k) => [k, STO[k][0]]), v: "sand" },
      { k: "conc", n: "Na₂SO₄·10H₂O уусмал", u: "%", opts: [["14", "14 % (стандарт)"], ["7", "7 %"], ["20", "20 %"]], v: "14" },
      { k: "dryT", n: "Хатаах температур", opts: [["105", "105 °C (стандарт)"], ["60", "60 °C"]], v: "105" },
      { k: "scl", n: "Давсны тэсвэрийн дүгнэлт", opts: [["good", "Тэсвэртэй"], ["mid", "Дунд зэрэг"], ["poor", "Тэсвэр муу"]], v: "mid" },
      { k: "rhs", n: "RH эх үүсвэр", opts: Object.keys(RHS).map((k) => [k, RHS[k][0] + (RHS[k][1] ? ` (${RHS[k][1]} %)` : "")]), v: "mgcl" },
      { k: "rh", n: "RH (үүсгэгч)", u: "%", min: 20, max: 95, step: 1, v: 50 },
      { k: "days", n: "Хугацаа", opts: [["7", "7 хоног"], ["14", "14 хоног"], ["28", "28 хоног"]], v: "7" },
      { k: "bta", n: "BTA-аар боловсруулсан купон", bool: true, v: false },
      { k: "rhc", n: "Тооцсон RH босго", u: "%", min: 25, max: 70, step: 1, v: 50 },
      { k: "oslot", n: "Oddy хоолой №", min: 1, max: 4, step: 1, v: 1 },
      { k: "omat", n: "Материал", opts: Object.keys(MAT).map((k) => [k, MAT[k][0]]), v: "oak" },
      { k: "gloves", n: "Нитрил бээлий", bool: true, v: true },
      { k: "orate", n: "Oddy үнэлгээ", opts: [["P", "P — байнга"], ["T", "T — түр"], ["U", "U — хэрэглэхгүй"]], v: "P" },
      { k: "spd", n: "Хугацааны хурд", opts: [["1", "×1"], ["3", "×3"], ["10", "×10"]], v: "3" },
    ],
    actions: [{ k: "expose", n: "Гэрэлтүүлэх", icon: "play" }, { k: "meas", n: "ΔE хэмжих", icon: "rec" }, { k: "rate", n: "BW зэрэг өгөх", pri: true, icon: "eye" },
      { k: "weigh", n: "Жигнэх", icon: "rec" }, { k: "cycle", n: "1 мөчлөг", icon: "play" }, { k: "cycle5", n: "5 мөчлөг", icon: "play" }, { k: "sconc", n: "Давс: дүгнэх", icon: "eye" },
      { k: "brun", n: "Чийгшлийн туршилт", icon: "drop" }, { k: "bconc", n: "RH босго дүгнэх", icon: "eye" },
      { k: "oload", n: "Хоолойд материал хийх", icon: "plus" }, { k: "ostart", n: "Oddy эхлүүлэх (28 хоног)", icon: "play" }, { k: "oinsp", n: "Купон шалгах", icon: "eye" }, { k: "orate", n: "Хоолой үнэлэх", icon: "rec" }, { k: "oreset", n: "Oddy шинээр", icon: "shuffle" }],
    chart: { x: "H, кЖ/м²", y: "ΔE*ab", series: [{ n: "Дээж", c: "#b4232a" }, { n: "BW", c: "#1e3a8a" }, { n: "BW+1", c: "#60a5fa" }] },
    cols: ["Туршилт", "Утга 1", "Утга 2", "Утга 3", "Утга 4", "Утга 5", "Дүн"],
    view: { pos: [0, 7.2, 13.6], target: [0, 0.9, -0.2] },
    reset() { const sd0 = S?.seed || 2311; S = fresh(sd0); D = genD(sd0); geoK = ""; X.plotClear(); X.result(null); cubeGeo(); restCubes(); lampM.emissiveIntensity = 0.1; coupCols(); cardDirty = coupDirty = dirty = true; drawCard(); drawCoup(); xd.scr.set(["0 кЖ/м²", "42 Вт/м²"]); bal.scr.set(["0.00 г"]); hyg.scr.set([`${rhNow()} % RH`, "23 °C"]); plotL(); drawBoard(); setL(lbl, status()); },
    onParam(k) {
      if (k === "test") { look(); X.plotClear(); if (P.test === "light") plotL(); else if (P.test === "salt") plotS(); else if (P.test === "bronze") plotB(); else X.chartCfg({ series: [{ n: "", c: "#000" }] }); }
      if (k === "bw") plotL();
      if ((k === "filt" || k === "bst") && S.L.H > 0) { S.L.nonstd = 1; X.note("Нөхцлийг туршилтын дундуур өөрчиллөө — үр дүн стандарт бус", true); }
      if ((k === "conc" || k === "dryT") && S.sa.w0) { S.sa.nonstd = 1; X.note("Давсны туршилтын нөхцөл дундуур өөрчлөгдлөө — стандарт бус", true); }
      if (k === "ss") { S.sa = fresh(S.seed).sa; S.sa.conc = +P.conc; cubeGeo(); restCubes(); X.plotClear(); X.note("Чулуу солигдлоо — давсны туршилтыг шинээр эхэл"); }
      if (k === "rhs" || k === "rh") hyg.scr.set([`${rhNow()} % RH`, "23 °C"]);
      dirty = true; cardDirty = true;
    },
    onAction(k) {
      if (k === "expose") { if (S.L.tg > S.L.H + 0.1) return X.note("Гэрэлтүүлэлт үргэлжилж байна", true); S.L.tg = Math.min(6000, S.L.H + +P.dose); X.note(`+${+P.dose} кЖ/м² гэрэлтүүлж байна`); }
      else if (k === "meas") lMeas(); else if (k === "rate") lRate();
      else if (k === "weigh") sWeigh();
      else if (k === "cycle" || k === "cycle5") { if (!S.sa.w0) return X.note("Эхлээд хатаасан шоог жигнэ (M₀)", true); if (S.sa.ph > 0) return X.note("Мөчлөг явж байна", true); if (S.sa.cyc >= 30) return X.note("30 мөчлөгөөс илүүг дэмжихгүй", true); S.sa.tg = Math.min(30, S.sa.cyc + (k === "cycle5" ? 5 : 1)); S.sa.ph = 1; S.sa.t = 0; }
      else if (k === "sconc") sConc();
      else if (k === "brun") { if (S.br.run) return X.note("Туршилт явж байна", true); Object.assign(S.br, { run: 1, t: 0, rh: rhNow(), d: +P.days, bta: P.bta ? 1 : 0 }); hyg.scr.set([`${rhNow()} % RH`, "23 °C"]); }
      else if (k === "bconc") bConc();
      else if (k === "oload") { if (S.od.run || S.od.day > 0) return X.note("Туршилт эхэлсэн — шинэ материал нэмэхгүй", true); const s = clamp(+P.oslot | 0, 1, 4); S.od.tb[s] = P.omat; S.od.gl = S.od.gl && P.gloves ? 1 : 0; coupCols(); X.note(`№${s} хоолойд: ${MAT[P.omat][0]} (2 г) + Ag, Cu, Pb купон${P.gloves ? "" : " — БЭЭЛИЙГҮЙ барьсан!"}`, !P.gloves); }
      else if (k === "ostart") { if (!S.od.tb.some(Boolean)) return X.note("Хоолойд материал хий", true); if (S.od.run || S.od.day >= 28) return X.note("Туршилт явж байна / дууссан", true); S.od.run = 1; }
      else if (k === "oreset") { if (S.od.run) return X.note("Туршилт явж байна", true); S.od = fresh(S.seed).od; odDirty = true; X.note("Oddy: шинэ хоолой, шинэ купон"); }
      else if (k === "oinsp") oInsp(); else if (k === "orate") oRate();
      dirty = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05); const sp = +P.spd || 3;
      if (S.L.tg > S.L.H) { S.L.H = Math.min(S.L.tg, S.L.H + 120 * sp * dt); cardDirty = true; lampM.emissiveIntensity = 2.2; } else lampM.emissiveIntensity = 0.1;
      if (S.sa.ph > 0) { S.sa.t += dt * sp; const T1 = 0.8, T2 = 2.2, T3 = 2.8; S.sa.ph = S.sa.t < T1 ? 1 : S.sa.t < T2 ? 2 : 3;
        for (let j = 0; j < 3; j++) { const c = CUBE[j]; if (S.sa.ph === 1) c.position.set(SA[0] - 1.0 + j * 0.4, 0.06, SA[2]); else if (S.sa.ph === 2) c.position.set(SA[0] + 0.75 + j * 0.25, 0.25, SA[2] - 0.5); else c.position.set(SA[0] - 0.9 + j * 0.45, 0, SA[2] + 0.75); }
        ovL.material.emissiveIntensity = S.sa.ph === 2 ? 2.5 : 0.2;
        if (S.sa.t >= T3) { S.sa.cyc++; S.sa.t = 0; cubeGeo(); if (S.sa.cyc >= S.sa.tg) { S.sa.ph = 0; restCubes(); X.note(`${S.sa.cyc} мөчлөг дууслаа — жигнэ`); } else S.sa.ph = 1; } dirty = true; }
      if (S.br.run) { S.br.t += dt * sp * 4; if (S.br.t >= S.br.d) { S.br.t = S.br.d; bDone(); } dirty = true; }
      if (S.od.run) { S.od.day = Math.min(28, S.od.day + dt * sp * 4); if (S.od.day >= 28) { S.od.run = 0; X.note("28 хоног дууслаа — купонуудыг шалга"); } odDirty = true; dirty = true; }
      if (gT(dt)) { if (cardDirty) { cardDirty = false; drawCard(); xd.scr.set([`${nf(S.L.H, 0)} кЖ/м²`, "42 Вт/м²"]); } if (coupDirty) { coupDirty = false; drawCoup(); } if (odDirty) { odDirty = false; coupCols(); } if (dirty) { dirty = false; drawBoard(); setL(lbl, status()); } }
    },
    read() { const q = S.L.ms[S.L.ms.length - 1], w = S.sa.w, m0 = w[0], lw = w[w.length - 1];
      return [["Ксенон тун H", nf(S.L.H, 0), "кЖ/м²"], ["Дээжийн ΔE*ab", q ? nf(q[1], 2) : "—"], ["Давсны мөчлөг", `${S.sa.cyc}/15`], ["ΔM (дундаж)", m0 && lw !== m0 ? nf(mean(lw[1].map((v, j) => (v - m0[1][j]) / m0[1][j] * 100)), 2) : "—", "%"], ["Камерын RH", S.br.run ? S.br.rh : rhNow(), "%"], ["Oddy хоног", nf(S.od.day, 0), "/28"]]; },
    busy: () => S.L.tg > S.L.H || S.sa.ph > 0 || !!S.br.run || !!S.od.run,
    snap: () => ({ seed: S.seed, L: { H: S.L.H, tg: S.L.tg, ms: S.L.ms.slice(-40), nonstd: S.L.nonstd, rated: S.L.rated, okR: S.L.okR, okM: S.L.okM },
      sa: { w0: S.sa.w0, cyc: S.sa.cyc, tg: S.sa.tg, ph: S.sa.ph, t: S.sa.t, w: S.sa.w.slice(-32), nonstd: S.sa.nonstd, conc: S.sa.conc, dry60: S.sa.dry60, ok: S.sa.ok },
      br: { runs: S.br.runs.slice(-30), run: S.br.run, t: S.br.t, rh: S.br.rh, d: S.br.d, bta: S.br.bta, cov: S.br.cov, ok: S.br.ok, est: S.br.est }, od: { tb: S.od.tb, gl: S.od.gl, day: S.od.day, run: S.od.run, insp: S.od.insp, rt: S.od.rt, ok: S.od.ok } }),
    // хамтын горим: seed ижил бол объект дахин барихгүй, ажиллаж буй туршилтыг (гэрэлтүүлэлт, мөчлөг, RH, Oddy) цуцлахгүй — өөрчлөгдсөнийг л шинэчилнэ
    load(o) {
      if (!o) return; const seed = seedOf(o.seed); if (seed !== S.seed) { S = fresh(seed); D = genD(seed); geoK = ""; }
      const L0 = o.L || {}, sa = o.sa || {}, br = o.br || {}, od = o.od || {}, H0 = S.L.H, nb0 = S.br.runs.length, od0 = JSON.stringify(S.od);
      S.L.H = clamp(fin(+L0.H, 0), 0, 6000); S.L.tg = clamp(fin(+L0.tg, S.L.H), S.L.H, 6000); S.L.nonstd = L0.nonstd ? 1 : 0; S.L.rated = clamp(fin(+L0.rated, 0), 0, 8); S.L.okR = L0.okR ? 1 : 0; S.L.okM = L0.okM ? 1 : 0;
      S.L.ms = arrOf(L0.ms, 40, (q) => { const a = Array.isArray(q) ? q : []; return [clamp(fin(+a[0], 0), 0, 6000), clamp(fin(+a[1], 0), 0, 100), arrOf(a[2], 8, (v) => clamp(fin(+v, 0), 0, 100)).concat([0, 0, 0, 0, 0, 0, 0, 0]).slice(0, 8)]; });
      S.sa.w0 = sa.w0 ? 1 : 0; S.sa.cyc = clamp(Math.round(fin(+sa.cyc, 0)), 0, 30); S.sa.tg = clamp(Math.round(fin(+sa.tg, S.sa.cyc)), S.sa.cyc, 30); S.sa.ph = clamp(Math.round(fin(+sa.ph, 0)), 0, 3); S.sa.t = clamp(fin(+sa.t, 0), 0, 2.8);
      if (S.sa.cyc >= S.sa.tg) S.sa.ph = 0; S.sa.nonstd = sa.nonstd ? 1 : 0; S.sa.conc = [7, 14, 20].includes(+sa.conc) ? +sa.conc : 14; S.sa.dry60 = sa.dry60 ? 1 : 0; S.sa.ok = sa.ok ? 1 : 0;
      S.sa.w = arrOf(sa.w, 32, (q) => { const a = Array.isArray(q) ? q : []; return [clamp(Math.round(fin(+a[0], 0)), 0, 30), arrOf(a[1], 3, (v) => clamp(fin(+v, 100), 1, 1000)).concat([100, 100, 100]).slice(0, 3)]; });
      S.br.runs = arrOf(br.runs, 30, (q) => { const a = Array.isArray(q) ? q : []; return [clamp(Math.round(fin(+a[0], 50)), 0, 100), [7, 14, 28].includes(+a[1]) ? +a[1] : 7, clamp(fin(+a[2], 0), 0, 100), a[3] ? 1 : 0]; }); S.br.ok = br.ok ? 1 : 0; S.br.est = clamp(fin(+br.est, 0), 0, 100);
      S.br.run = br.run ? 1 : 0; S.br.d = [7, 14, 28].includes(+br.d) ? +br.d : 7; S.br.t = clamp(fin(+br.t, 0), 0, S.br.d); S.br.rh = clamp(Math.round(fin(+br.rh, 50)), 0, 100); S.br.bta = br.bta ? 1 : 0; S.br.cov = clamp(fin(+br.cov, 0), 0, 100);
      S.od.tb = arrOf(od.tb, 5, (v) => (Object.hasOwn(MAT, v) ? v : "")).concat(["", "", "", "", ""]).slice(0, 5); S.od.tb[0] = ""; S.od.gl = od.gl ? 1 : 0; S.od.day = clamp(fin(+od.day, 0), 0, 28); S.od.run = od.run && S.od.day < 28 ? 1 : 0; S.od.insp = od.insp ? 1 : 0; S.od.ok = od.ok ? 1 : 0;
      S.od.rt = arrOf(od.rt, 5, (v) => (["P", "T", "U"].includes(v) ? v : "")).concat(["", "", "", "", ""]).slice(0, 5);
      cubeGeo(); if (!S.sa.ph) restCubes(); if (S.L.H !== H0) cardDirty = true; if (S.br.runs.length !== nb0) coupDirty = true; if (JSON.stringify(S.od) !== od0) odDirty = true; dirty = true;
    },
    dispose() {},
  };
  shadow(xg); shadow(oven); shadow(ov2); CUBE.forEach(shadow); return I;
};

L.sim("herit", (X, mode, sub) => (M[mode] || M.sfm)(X, sub));
})();
