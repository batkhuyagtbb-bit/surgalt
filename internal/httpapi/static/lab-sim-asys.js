/* surgalt.mn — лабораторийн хөдөлгүүр «asys»: нисэх онгоцны системүүд (их сургуулийн нисэх онгоцны инженер, B1 техникчийн түвшин).
   hyd   — ATA 29: бие даасан гурван гидросистем (G/Y/B, 207 бар): EDP, цахилгаан насос, PTU, RAT, аккумулятор, тэргүүлэх хавхлага; насосны p–Q
           (даралтын компенсатор), dp/dt = ΣQ/C(p) (шингэний шахагдал + аккумуляторын политроп), орифисын алдагдал, LO LEVEL → кавитац,
           систем–хэрэглэгчийн хамаарлын граф (идэвхтэй/нөөц актуатор, хоёр мотортой flap/slat), хэрэглэгч үлдэх таамгийн шалгагч, ECAM хариу
   bleed — ATA 36/21: IP/HP bleed порт, HP хавхлагын логик, PRSOV, урьдчилсан хөргөгч (FAV), агаарын циклийн машин (урвуу Брайтон, bootstrap:
           PHX → компрессор → MHX → турбин, тэнхлэгийн чадлын тэнцвэр), бүхээгийн массын баланс dp/dt = RT/V·(ṁ_in − ṁ_out), outflow хавхлагын
           шахагдах урсгал, бүхээгийн өндрийн хуваарь ба хурдны хязгаар, Δp-ийн хамгаалалт, LFE, LDL алдагдлын илрүүлэлт, багцын гэмтэл
   fuel  — ATA 28: 5 сав, өргөх насосны p–Q ба буцах хавхлагатай коллектор (төвийн савны override), crossfeed, outer → inner шилжүүлэг,
           хөндлөн тэнцвэргүй байдлын хязгаар, CG = Σm·x/Σm (% MAC) ба шатах вектор, таталцлын (suction) тэжээлийн өндрийн хязгаар,
           багтаамжийн хэмжүүр (ε, Клаузиус–Моссотти, компенсатор, MLI-ээр баталгаажуулах)
   ndt   — эргүүлэг гүйдэл: δ = 1/√(πfμσ), далайц e^(−z/δ), фазын эргэлт ≈ φ₀ + 2z₁/δ, lift-off-ыг хэвтээ болгох тохируулга, EDM эталон, тавын эгнээ (1, 2-р
           давхаргын хагарал), импедансын хавтгай; бороскоп: HPT-ийн 1-р шатны ир (shader: дугуй маск, линзний гажилт), хэмжилт, хязгаартай тулгах
   surf  — ATA 27: дамжуулгын харьцаа, нугасны момент H = C_h·q·S·c, актуаторын чадавх ба blowdown, q-feel, гар удирдлага (balance tab,
           CS-25.143), Фаулерын замнал, slat/flap дараалал, тэгш бус гаралтын илрүүлэлт (APPU, WTB) ба роллын удирдлагын нөөц, актуатор гэмтэх/гацах
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (онгоцыг масштабтай загвараар). Санамсаргүй тоо — зөвхөн seed-тэй mulberry32.
   Норматив тоо бүгд СУРГАЛТЫН УТГА (A320/B737 төрлийн ерөнхий архитектур, тодорхой онгоцны AMM/FCOM-оос хуулаагүй) — бодит нислэг, засварт
   ашиглахгүй; тухайн онгоцны AMM, FCOM, SRM, NTM-ийг мөрдөнө. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, RG = 287.05, CPA = 1005;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const sg = (v, d) => (v > 0 ? "+" : "") + nf(v, d);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const UP = new T.Vector3(0, 1, 0), _d = new T.Vector3(), _p = new T.Vector3(), _s = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _m4 = new T.Matrix4(), _c = new T.Color();
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// mergeG([[geo, Matrix4?], …]) — хэд хэдэн геометрийг нэг BufferGeometry болгоно (position, normal, uv) → нэг draw call
function mergeG(list) {
  let n = 0; const parts = list.map(([g0, m]) => { const g = g0.index ? g0.toNonIndexed() : g0; if (g !== g0) g0.dispose(); if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of parts) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); }
  const out = new T.BufferGeometry(); out.setAttribute("position", new T.BufferAttribute(pos, 3)); out.setAttribute("normal", new T.BufferAttribute(nor, 3)); out.setAttribute("uv", new T.BufferAttribute(uv, 2)); return out;
}
const boxG = (w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => [new T.BoxGeometry(w, h, d), M4(x, y, z, rx, ry, rz)];
const cylG = (r, h, seg = 20, ax = "y", r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return g; };
// x тэнхлэгийн дагуух эргэлтийн бие (профиль [[r, x], …])
const latheX = (pts, seg = 24) => { const g = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg); g.rotateZ(-Math.PI / 2); return g; };
// хавтгай дүрсийг (x, z) хавтгайд хэвтээгээр шахна (зузаан −y тийш)
const plateG = (pts, th = 0.05) => { const sh = new T.Shape(); pts.forEach(([x, z], i) => (i ? sh.lineTo(x, z) : sh.moveTo(x, z))); const g = new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }); g.rotateX(Math.PI / 2); return g; };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Date.now() ^ (performance.now() * 1e3)) >>> 0) % 2147483647 || 1;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const CM = [[0.16, 0.32, 0.86], [0.08, 0.68, 0.92], [0.22, 0.78, 0.34], [0.98, 0.82, 0.14], [0.88, 0.16, 0.12]];
function cmap(t, arr, i) { t = clamp(fin(t), 0, 1) * 4; const k = Math.min(3, Math.floor(t)), f = t - k, a = CM[k], b = CM[k + 1]; for (let j = 0; j < 3; j++) arr[i + j] = Math.pow(lerp(a[j], b[j], f), 2.2); }
const cmapS = (t) => { t = clamp(fin(t), 0, 1) * 4; const k = Math.min(3, Math.floor(t)), f = t - k, a = CM[k], b = CM[k + 1]; return `rgb(${[0, 1, 2].map((j) => Math.round(lerp(a[j], b[j], f) * 255)).join(",")})`; };
/* chartCfg нь өмнөх тохиргоотой нийлдэг тул xr, yr, fit, lines-ийг заавал дахин тавина */
const chart = (X, o) => X.chartCfg(Object.assign({ type: "line", xr: undefined, yr: undefined, fit: false, lines: [], logy: false }, o));
// ISA агаар мандал (h — м): T K, p Па; урвуу — даралтын өндөр
function isa(h) { if (h <= 11000) { const Ti = 288.15 - 0.0065 * h; return { T: Ti, p: 101325 * (Ti / 288.15) ** 5.2559 }; } return { T: 216.65, p: 22632 * Math.exp(-(h - 11000) / 6341.6) }; }
const pAlt = (p) => p >= 22632 ? 44330.8 * (1 - (Math.max(p, 1) / 101325) ** 0.190263) : 11000 + 6341.6 * Math.log(22632 / Math.max(p, 1));
const FT = 3.28084;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// o.mw — хамгийн их өргөн (px): хэтэрвэл канвас текстийг хэвтээгээр шахна (самбараас гарах, хөрш элементтэй давхцахаас сэргийлнэ)
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; const mw = o.mw > 0 ? o.mw : 0;
  if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; if (mw) c.strokeText(s, x, y, mw); else c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; if (mw) c.fillText(s, x, y, mw); else c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dots, line, dash}], {xr, yr, xl, yl, lines, fs, bg, fg}) — канвас дээрх жижиг график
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
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let st = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { st = false; continue; } if (st) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); st = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: o.bg || "#ffffff" });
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
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// бөөмсийн цэгийн текстур (зөөлөн дугуй)
function dotTex() { const [cv, c] = canvas(64, 64), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return ctex(cv); }
// puffs(X, n, {c, size, op, colors}) → {pts, P, C, n, upd()} — нэг Points; байрлалыг кадр бүрд P-д шууд бичнэ
function puffs(X, n, o = {}) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * 3).fill(-999); geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setDrawRange(0, n);
  const C = o.colors ? new Float32Array(n * 3).fill(1) : null; if (C) geo.setAttribute("color", new T.BufferAttribute(C, 3));
  const m = new T.PointsMaterial({ color: X.col(o.c || "#e5e7eb"), size: o.size || 0.12, map: dotTex(), transparent: true, opacity: o.op ?? 0.75, depthWrite: false, sizeAttenuation: true, toneMapped: false, vertexColors: !!C });
  const pts = new T.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 5;
  return { pts, P, C, n, mat: m, upd() { geo.attributes.position.needsUpdate = true; if (C) geo.attributes.color.needsUpdate = true; } };
}
// урсгалын «сум»-тай судалтай текстур (UV offset-оор урсгал харуулна)
function stripeCv() { const [cv, c] = canvas(128, 16); c.fillStyle = "#7c7c7c"; c.fillRect(0, 0, 128, 16); c.fillStyle = "#ffffff";
  for (let i = 0; i < 2; i++) { const o = i * 64; c.beginPath(); c.moveTo(o + 6, 0); c.lineTo(o + 34, 0); c.lineTo(o + 50, 8); c.lineTo(o + 34, 16); c.lineTo(o + 6, 16); c.lineTo(o + 22, 8); c.closePath(); c.fill(); } return cv; }
// flowTubes(X, [[[x,y,z],…],…], hex, r) → {mesh, set(k 0..1, v урсгалын хурд), tick(dt)} — олон шугамыг нэг mesh болгоно
function flowTubes(X, paths, hex, r = 0.035, per = 0.55) {
  const parts = [];
  for (const pts of paths) {
    const cu = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, "centripetal");
    const len = cu.getLength(), g = new T.TubeGeometry(cu, Math.max(8, Math.ceil(len * 6)), r, 6, false), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / per);
    parts.push([g]);
  }
  const tex = ctex(stripeCv()); tex.wrapS = tex.wrapT = T.RepeatWrapping;
  const base = X.col(hex).clone(), dim = X.col("#3f4652").clone();
  const m = new T.MeshBasicMaterial({ color: base.clone(), map: tex, toneMapped: false });
  const mesh = new T.Mesh(mergeG(parts), m); let v = 0;
  return { mesh, tex, mat: m, set(k, vel) { m.color.copy(dim).lerp(base, clamp(fin(k), 0, 1)); v = fin(vel); }, tick(dt) { if (v) tex.offset.x = (tex.offset.x - v * dt) % 1000; } };
}
// масштабтай онгоцны тунгалаг их бие (хамар −x, зүүн далавч +z; y = 0 их биеийн тэнхлэг)
function airframe(X, o = {}) {
  const g = new T.Group(), m = own(X, o.c || "#94a3b8", { op: o.op ?? 0.24, side: true, r: 0.3, m: 0.2 });
  const LE = (z) => -1.3 + (Math.abs(z) - 0.55) * 0.45, TE = (z) => 1.1 + (Math.abs(z) - 0.55) * (0.62 / 5.05);
  const parts = [[latheX([[0, -6.2], [0.3, -6.0], [0.5, -5.5], [0.62, -4.6], [0.64, 3.0], [0.52, 4.8], [0.3, 6.0], [0.07, 6.3]], 28)]];
  for (const s of [1, -1]) {
    const w = (pts) => pts.map(([x, z]) => [x, s * z]);
    parts.push([plateG(w([[LE(0.55), 0.55], [LE(5.6), 5.6], [LE(5.6) + 0.75, 5.6], [TE(0.55), 0.55]]), 0.06), M4(0, -0.22, 0)]);
    parts.push([plateG(w([[4.55, 0.3], [5.35, 2.2], [5.8, 2.2], [5.95, 0.3]]), 0.04), M4(0, 0.12, 0)]);
    parts.push([latheX([[0.05, -2.5], [0.3, -2.4], [0.33, -1.7], [0.26, -0.8], [0.1, -0.65]], 18), M4(0, -0.62, s * 2.1)]);
    parts.push(boxG(0.9, 0.3, 0.08, -1.4, -0.38, s * 2.1));
  }
  const fin2 = new T.Shape(); [[4.3, 0.5], [5.45, 2.6], [5.95, 2.6], [6.15, 0.5]].forEach(([x, y], i) => (i ? fin2.lineTo(x, y) : fin2.moveTo(x, y)));
  const fg = new T.ExtrudeGeometry(fin2, { depth: 0.05, bevelEnabled: false }); fg.translate(0, 0, -0.025); parts.push([fg]);
  const mesh = new T.Mesh(mergeG(parts), m); mesh.renderOrder = 1; g.add(mesh);
  return { g, mesh, mat: m, LE, TE };
}
const MD = {};

/* ======================= hyd — Гурван гидросистем (ATA 29) ======================= */
const HS = ["G", "B", "Y"], HCOL = { G: "#16a34a", Y: "#eab308", B: "#2563eb" }, HNM = { G: "Ногоон", Y: "Шар", B: "Цэнхэр" };
// сургалтын утга: p бар, Q л/мин, V л; pc/pf — компенсаторын эхлэл/тэг урсгал, pLo — LO PR, pvC/pvO — тэргүүлэх хавхлага хаагдах/нээгдэх
const HK = { pN: 207, pc: 196, pf: 210, pLo: 100, pvC: 145, pvO: 172, beta: 10000, ptuD: 34.5, ptuQ: 40, ptuK: 2.0, ratQ: 24, accV: 1.5, accP0: 130, n: 1.4, kil: 0.014, edpQ: 140, elQ: 23, rho: 850, baV0: 1.0, baP0: 69, baApp: 0.07 };
const HSY = { G: { Vl: 30, res: 14, lo: 3.0, cap: 18 }, Y: { Vl: 26, res: 12.5, lo: 3.0, cap: 16 }, B: { Vl: 18, res: 6.5, lo: 1.8, cap: 8 } };
// хэрэглэгч: s — тэжээх систем (эхнийх нь хэвийн идэвхтэй актуатор), q — удирдлагын хэрэглээ (л/мин, идэвх 100 %), lp — бага эрэмбэ, dual — хоёр мотор
const HCON = [
  { k: "ailL", n: "Элерон (зүүн)", s: ["G", "B"], q: 3, at: [1.45, -0.27, 4.75] }, { k: "ailR", n: "Элерон (баруун)", s: ["G", "B"], q: 3, at: [1.45, -0.27, -4.75] },
  { k: "elvL", n: "Өндрийн жолоо (зүүн)", s: ["G", "B"], q: 3, at: [5.78, 0.08, 1.5] }, { k: "elvR", n: "Өндрийн жолоо (баруун)", s: ["Y", "B"], q: 3, at: [5.78, 0.08, -1.5] },
  { k: "rud", n: "Чиглэлийн жолоо", s: ["G", "B", "Y"], q: 2.5, at: [5.92, 1.5, 0] }, { k: "ths", n: "Тогтворжуулагч (THS)", s: ["G", "Y"], q: 1, at: [4.85, 0.3, 0] },
  { k: "sp15", n: "Спойлер 1, 5", s: ["G"], q: 2, at: [0.72, -0.18, 1.9] }, { k: "sp24", n: "Спойлер 2, 4", s: ["Y"], q: 2, at: [0.85, -0.18, 2.75] },
  { k: "sp3", n: "Спойлер 3", s: ["B"], q: 1, at: [0.98, -0.18, 3.6] },
  { k: "slat", n: "Slat (2 мотор)", s: ["G", "B"], dual: true, lp: true, at: [-0.25, -0.28, 3.1] }, { k: "flap", n: "Flap (2 мотор)", s: ["G", "Y"], dual: true, lp: true, at: [1.35, -0.32, 1.6] },
  { k: "gear", n: "Буух төхөөрөмж (хэвийн)", s: ["G"], lp: true, at: [0.45, -0.85, 1.0] }, { k: "nws", n: "Хамрын дугуйн жолоодлого", s: ["Y"], lp: true, at: [-4.7, -0.8, 0] },
  { k: "brkN", n: "Тоормос (хэвийн)", s: ["G"], at: [0.8, -1.0, 1.3] }, { k: "brkA", n: "Тоормос (нөөц + аккум.)", s: ["Y"], acc: true, at: [0.8, -1.0, -1.3] },
  { k: "rev1", n: "Реверс 1", s: ["G"], at: [-0.85, -0.62, 2.45] }, { k: "rev2", n: "Реверс 2", s: ["Y"], at: [-0.85, -0.62, -2.45] },
  { k: "csm", n: "Аваарын генератор (CSM/G)", s: ["B"], at: [-1.7, -0.4, 0.25] }, { k: "cargo", n: "Ачааны хаалга", s: ["Y"], lp: true, at: [-2.8, -0.2, -0.62] },
];
const HSC = {
  norm: { n: "Хэвийн нислэг" }, e1: { n: "ENG 1 зогссон", e1: false }, e2: { n: "ENG 2 зогссон", e2: false },
  gl: { n: "G системийн алдагдал", leak: "G" }, yl: { n: "Y системийн алдагдал", leak: "Y" }, bp: { n: "B цахилгаан насосны гэмтэл", pf: "bel" },
  dual: { n: "Хоёр хөдөлгүүр зогссон (RAT)", e1: false, e2: false, V: 220 }, gb: { n: "G алдагдал + B насос гэмтэл", leak: "G", pf: "bel" },
  gy: { n: "G алдагдал + Y EDP гэмтэл", leak: "G", pf: "edp2" }, gnd: { n: "Газар: зөвхөн ENG 2 асаах (PTU)", e1: false, V: 0, gnd: true },
};
const orif = (p, dmm) => 0.62 * Math.PI / 4 * (dmm * 1e-3) ** 2 * Math.sqrt(2 * Math.max(0, p) * 1e5 / HK.rho) * 6e4; // л/мин
const accF = (p, V0, p0) => p > p0 ? V0 * (1 - (p0 / p) ** (1 / HK.n)) : 0;           // аккумулятор дахь шингэн, л
const accC = (p, V0, p0) => p > p0 ? V0 * (p0 / p) ** (1 / HK.n) / (HK.n * p) : 0;    // аккумуляторын уян хатан чанар, л/бар
const hStored = (p, d) => d.Vl * p / HK.beta + accF(p, HK.accV, HK.accP0);
const baP = (v) => v > 1e-4 ? HK.baP0 * (HK.baV0 / (HK.baV0 - Math.min(v, 0.95 * HK.baV0))) ** HK.n : 0;

MD.hyd = (X) => {
  const P = X.p, OFF = { G: 0.05, B: 0, Y: -0.05 };
  let seed = newSeed(), t = 0, N2 = [86, 86], rat = 0, ratCmd = false, ptuF = false, ptuOt = 0, ptuQ = 0, baV = 0, sc = "norm", plotT = 0, msg = "", score = null, recN = 0;
  const S = {}, pv = {}, lt = {}, crew = {}, pred = {}, ev = { gear: null, flap: null, brk: 0, bs: "" }, D = { G: 0, Y: 0, B: 0 }, ST = HCON.map(() => 2);
  const gt = gate(6), okS = (s, lp) => S[s].p >= HK.pLo && (!lp || pv[s]);
  const flash = (m, bad) => { msg = m; X.note(m, bad); };
  function fresh(gnd) {
    t = 0; plotT = 0; rat = 0; ratCmd = false; ptuF = false; ptuOt = 0; ptuQ = 0; score = null; msg = ""; N2 = gnd ? [0, 0] : [86, 86];
    for (const s of HS) { const d = HSY[s], p = gnd ? 0 : HK.pN; S[s] = { p, Vf: d.res + hStored(p, d), res: d.res, qp: 0, qx: 0, qi: 0, qt: 0, qg: 0, cav: 1 }; pv[s] = !gnd; delete lt[s]; delete crew[s]; }
    baV = accF(HK.pN, HK.baV0, HK.baP0); ev.gear = null; ev.flap = null; ev.brk = 0; X.plotClear();
  }
  function preset(k) {
    sc = Object.hasOwn(HSC, k) ? k : "norm"; const c = HSC[sc];
    const v = { e1: c.e1 ?? true, e2: c.e2 ?? true, edp1: true, edp2: true, yel: false, bel: true, ptu: true, apu: false, leak: c.leak || "none", pf: c.pf || "none", V: c.V ?? 250 };
    for (const kk in v) X.setParam(kk, v[kk]);
    fresh(!!c.gnd); status(); draw(true);
  }
  /* ---- загвар ---- */
  function demand(h) {
    D.G = D.Y = D.B = 0; const a = +P.act / 100;
    for (let i = 0; i < HCON.length; i++) { const c = HCON[i]; if (!c.q) continue; for (let j = 0; j < c.s.length; j++) if (okS(c.s[j])) { D[c.s[j]] += c.q * a; break; } }
    if (+P.V < 40 && S.Y.p > 50) D.Y += 3 * a;
    if (ev.gear) { if (okS("G", true)) { D.G += 80; ev.gear.pr += h / 10; } else ev.gear.st += h; }
    if (ev.flap) { const f = ev.flap; let kf = 0, ks = 0;
      if (okS("G", true)) { D.G += 22; kf++; } if (okS("Y", true)) { D.Y += 22; kf++; }   // flap: G + Y мотор
      if (okS("G", true)) { D.G += 18; ks++; } if (okS("B", true)) { D.B += 18; ks++; }   // slat: G + B мотор
      f.pf = Math.min(1, f.pf + kf / 2 * h / 16); f.ps = Math.min(1, f.ps + ks / 2 * h / 12); f.kf = kf; f.ks = ks; if (!kf && !ks) f.st += h; }
    if (ev.brk > 0) { ev.brk -= h; if ((ev.bs === "G" || ev.bs === "Y") && okS(ev.bs)) D[ev.bs] += 30; }
  }
  function step(h) {
    t += h; const V = +P.V || 0, gnd = V < 40;
    for (let i = 0; i < 2; i++) { const run = i ? P.e2 : P.e1, tg = run ? (gnd ? 60 : 86) : Math.min(15, V / 300 * 15); N2[i] += (tg - N2[i]) * Math.min(1, h / (run && N2[i] < 50 ? 8 : 2.5)); }
    const eng = N2[0] > 50 || N2[1] > 50, ac = eng || !!P.apu;
    if (!ac && !gnd && V > 100 && !ratCmd) { ratCmd = true; flash("RAT автоматаар гарлаа — AC шин 1, 2 тэжээлгүй (хоёр генератор алга)"); }
    if (ratCmd && rat < 1) rat = Math.min(1, rat + h / 3);
    demand(h);
    for (const s of HS) {
      const st = S[s], cav = clamp((st.res - 0.3) / 0.9, 0, 1), cp = st.p <= HK.pc ? 1 : st.p >= HK.pf ? 0 : (HK.pf - st.p) / (HK.pf - HK.pc);
      let qg = 0;
      if (s === "G" && P.edp1 && P.pf !== "edp1") qg += HK.edpQ * N2[0] / 100;
      if (s === "Y") { if (P.edp2 && P.pf !== "edp2") qg += HK.edpQ * N2[1] / 100; if (P.yel && ac && P.pf !== "yel") qg += HK.elQ; }
      if (s === "B") { if (P.bel && ac && eng && P.pf !== "bel") qg += HK.elQ; if (rat >= 1) qg += HK.ratQ * clamp((V - 70) / 70, 0, 1); }
      st.qg = qg; st.cav = cav; st.qp = qg * cav * cp; st.qx = P.leak === s ? orif(st.p, +P.dl || 0) : 0; st.qi = HK.kil * st.p; st.qt = 0;
    }
    // PTU: тэнцүү эзлэхүүнтэй мотор–насос; |Δp| > 34.5 бар (500 psi) үед эргэнэ
    ptuQ = 0; const G = S.G, Y = S.Y, dp = G.p - Y.p;
    if (P.ptu && !ptuF && Math.abs(dp) > HK.ptuD) {
      const hi = dp > 0 ? G : Y, lo = dp > 0 ? Y : G, q = Math.min(HK.ptuQ, HK.ptuK * (Math.abs(dp) - HK.ptuD)) * hi.cav;
      lo.qt = q * 0.92 * lo.cav; hi.qt = -q / 0.92; ptuQ = (dp > 0 ? 1 : -1) * q;
      if (q > 2 && lo.cav < 0.5) ptuOt += h;
    }
    if (Math.abs(ptuQ) < 2 || Math.min(G.cav, Y.cav) >= 0.5) ptuOt = Math.max(0, ptuOt - 0.2 * h);
    if (ptuOt > 20 && !ptuF) { ptuF = true; flash("HYD PTU FAULT — PTU хуурай эргэж хэт халлаа (насос, PTU-г унтраах байсан)", true); }
    // тоормосны аккумулятор (Y, буцах хавхлагаар цэнэглэгдэнэ)
    const pb = baP(baV), qb = Y.p > pb + 1 ? Math.min(8, 0.4 * (Y.p - pb)) : 0; baV = Math.min(0.95 * HK.baV0, baV + qb / 60 * h);
    for (const s of HS) {
      const st = S[s], d = HSY[s], net = st.qp + st.qt - D[s] * Math.min(1, st.p / 50) - st.qx - st.qi - (s === "Y" ? qb : 0);
      st.p = clamp(st.p + net / 60 * h / (d.Vl / HK.beta + accC(st.p, HK.accV, HK.accP0)), 0, 240);
      st.Vf = Math.max(0, st.Vf - st.qx / 60 * h); st.res = Math.max(0, st.Vf - hStored(st.p, d));
      if (st.p < HK.pvC) pv[s] = false; else if (st.p > HK.pvO) pv[s] = true;
      if (st.res < d.lo && lt[s] == null) { lt[s] = t; flash(`HYD ${s} RSVR LO LVL — ${HNM[s]} системийн сав доод түвшинд. ECAM: ${s === "B" ? "ELEC PUMP OFF" : (s === "G" ? "ENG 1" : "ENG 2") + " PUMP OFF, PTU OFF"}`, true); }
    }
  }
  function status() {
    HCON.forEach((c, i) => {
      if (c.dual) ST[i] = c.s.filter((s) => okS(s, true)).length;
      else if (c.acc) ST[i] = okS("Y") ? 2 : baV >= HK.baApp ? 1 : 0;
      else { const k = c.s.findIndex((s) => okS(s, c.lp)); ST[i] = k < 0 ? 0 : k === 0 ? 2 : 1; }
    });
  }
  const works = () => ST.filter((v) => v >= 1).length;
  const crewNeed = (s) => s === "B" ? !P.bel : s === "G" ? !P.edp1 && !P.ptu : !P.edp2 && !P.ptu;
  function crewChk() {
    for (const s of HS) if (lt[s] != null && crew[s] == null) {
      if (crewNeed(s)) { crew[s] = true; X.step(2); X.note(`ECAM журам биелэв: ${HNM[s]} систем — насос${s === "B" ? "" : " ба PTU"} унтарсан (${nf(t - lt[s], 0)} с)`); }
      else if (t - lt[s] > 60) { crew[s] = false; X.note(`${HNM[s]} системийн LO LEVEL-ээс хойш 60 с өнгөрсөн — насос${s === "B" ? "" : ", PTU"} унтраагдаагүй (насосны кавитац, PTU хэт халалт)`, true); }
    }
  }

  /* ---- 3D ---- */
  const AY = 1.55, af = airframe(X); X.add(af.g, 0, AY, 0);
  [-3.2, 3.2].forEach((x) => { const st = X.cyl(0.08, 0.1, AY - 0.6, "#475569", { m: 0.6, r: 0.4, seg: 12 }); X.add(st, x, 0, 0); const b = X.cyl(0.5, 0.55, 0.08, "#334155", { m: 0.4 }); X.add(b, x, 0, 0); });
  const W = (p) => [p[0], p[1] + AY, p[2]];
  const HUB = { G: [0.3, -0.62, 0.24], B: [-0.2, -0.56, 0.0], Y: [0.3, -0.62, -0.24] }, PTUP = [0.3, -0.66, 0];
  const PU = { edp1: [-1.75, -0.95, 2.1], edp2: [-1.75, -0.95, -2.1], yel: [0.0, -0.52, -0.44], bel: [-0.6, -0.52, 0.3], rat: [0.2, -0.6, -0.55] };
  function route(s, a, b) {
    const o = OFF[s], [bx, by, bz] = b;
    if (Math.abs(bz) > 1.6 && bx < 3.5) { const z = Math.sign(bz); return [a, [a[0], a[1] + o, z * 0.5], [clamp(bx, -0.6, 1.0), -0.33 + o, z * 0.95], [bx, by + o * 0.4, bz - z * 0.18]]; }
    if (bx > 3.5) return [a, [2.0, -0.45 + o, a[2] * 0.6], [4.2, 0.0 + o, a[2] * 0.3 + bz * 0.2], [bx - 0.1, by, bz]];
    if (bx < -2.5) return [a, [-1.6, -0.55 + o, a[2]], [-3.6, -0.55 + o, a[2] * 0.6], [bx + 0.1, by, bz]];
    return [a, [lerp(a[0], bx, 0.5), Math.min(a[1], by) - 0.08, lerp(a[2], bz, 0.5)], [bx, by, bz]];
  }
  const tubes = {};
  for (const s of HS) {
    const paths = [], hub = HUB[s].map((v, i) => v);
    HCON.forEach((c) => { if (c.s.includes(s)) paths.push(route(s, hub, c.at)); });
    if (s === "G") paths.push([PU.edp1, [-1.75, -0.5, 1.9], [-0.7, -0.5 + OFF.G, 0.6], hub], [hub, [0.3, -0.66, 0.12], PTUP]);
    if (s === "Y") paths.push([PU.edp2, [-1.75, -0.5, -1.9], [-0.7, -0.5 + OFF.Y, -0.6], hub], [PU.yel, [0.15, -0.6, -0.36], hub], [hub, [0.3, -0.66, -0.12], PTUP]);
    if (s === "B") paths.push([PU.bel, [-0.4, -0.56, 0.15], hub], [PU.rat, [0.0, -0.62, -0.3], hub]);
    const tb = flowTubes(X, paths.map((p) => p.map(W)), HCOL[s], 0.032); X.add(tb.mesh); tubes[s] = tb;
    X.tag(tb.mesh, `${HNM[s]} гидросистем (${s}): ${HCON.filter((c) => c.s.includes(s)).map((c) => c.n).join(", ")}`);
  }
  const conG = new T.SphereGeometry(0.17, 16, 12), conM = [own(X, "#ef4444", { e: "#7f1d1d", ei: 0.6 }), own(X, "#f59e0b", { e: "#78350f", ei: 0.5 }), own(X, "#22c55e", { e: "#14532d", ei: 0.5 })];
  conM.forEach((m) => (m.userData.keep = true));
  const cons = HCON.map((c, i) => { const m = new T.Mesh(conG, conM[2]); X.add(m, ...W(c.at)); X.tag(m, c.n, () => pickCon(i)); return m; });
  const pumpM = {}, pumpMesh = {};
  [["edp1", "G", "EDP 1 (ENG 1 хайрцаг) — 140 л/мин @ N2 100 %"], ["edp2", "Y", "EDP 2 (ENG 2 хайрцаг) — 140 л/мин @ N2 100 %"], ["yel", "Y", "Y цахилгаан насос (AC) — 23 л/мин"], ["bel", "B", "B цахилгаан насос (AC, AUTO) — 23 л/мин"]].forEach(([k, s, n]) => {
    const m = own(X, HCOL[s], { r: 0.45, m: 0.4, e: HCOL[s], ei: 0 }); pumpM[k] = m; const b = new T.Mesh(new T.BoxGeometry(0.34, 0.26, 0.3), m); X.add(b, ...W(PU[k])); X.tag(b, n); pumpMesh[k] = b; });
  const ptuG = new T.Group(); X.add(ptuG, ...W(PTUP)); const ptuBody = new T.Mesh(cylG(0.13, 0.5, 18, "z"), own(X, "#94a3b8", { m: 0.6, r: 0.35 })); ptuG.add(ptuBody);
  const ptuRot = new T.Mesh(new T.BoxGeometry(0.05, 0.3, 0.06), own(X, "#f8fafc", { e: "#f8fafc", ei: 0.2 })); ptuRot.position.z = 0.27; ptuG.add(ptuRot);
  X.tag(ptuBody, "PTU — G ↔ Y хооронд шингэн дамжуулахгүйгээр чадал дамжуулна (|Δp| > 34.5 бар)");
  const ratG = new T.Group(); X.add(ratG, ...W([0.2, -0.55, -0.55])); const ratArm = new T.Group(); ratG.add(ratArm);
  const strut = new T.Mesh(cylG(0.035, 0.7, 10), own(X, "#64748b", { m: 0.6 })); strut.position.y = -0.35; ratArm.add(strut);
  const prop = new T.Group(); prop.position.y = -0.72; ratArm.add(prop);
  prop.add(new T.Mesh(cylG(0.07, 0.14, 12, "x"), own(X, "#1e293b", { m: 0.5 })));
  const blG = new T.BoxGeometry(0.02, 0.62, 0.08); prop.add(new T.Mesh(blG, own(X, "#e2e8f0", { m: 0.3 })));
  X.tag(strut, "RAT — салхин турбин: V > 140 кт үед 24 л/мин цэнхэр системд (сургалтын)");
  const resv = {}; const resP = { G: [0.95, -0.45, 0.36], Y: [0.95, -0.45, -0.36], B: [-0.6, -0.42, -0.2] };
  for (const s of HS) { const sh = X.cyl(0.13, 0.13, 0.42, own(X, "#e2e8f0", { op: 0.3, side: true }), { seg: 16 }); X.add(sh, ...W(resP[s])); const fl = X.cyl(0.11, 0.11, 0.4, own(X, HCOL[s], { r: 0.3 }), { seg: 16 }); X.add(fl, ...W(resP[s])); fl.position.y += 0.01; resv[s] = fl; X.tag(sh, `${HNM[s]} системийн сав (≈ 3.5 бар хийн даралттай): хэвийн ${HSY[s].res} л, LO LEVEL < ${HSY[s].lo} л`); }
  const bd = board(X, 7.4, 3.4, { px: 1024, y: 2.3, bg: "#0b1220" }); X.add(bd.g, 0.4, 0, -6.4);
  X.label("ENG 1", W([-2.0, -0.2, 2.1])); X.label("ENG 2", W([-2.0, -0.2, -2.1])); X.label("PTU", W([0.3, -1.0, 0]));
  function pickCon(i) { const c = HCON[i], v = ST[i];
    X.note(`${c.n}: ${c.s.map((s) => `${s} ${nf(S[s].p, 0)} бар`).join(", ")} → ${v === 0 ? "АЖИЛЛАХГҮЙ" : v === 1 ? (c.dual ? "хагас хурдаар (нэг мотор)" : c.acc ? "зөвхөн аккумулятороор" : "нөөц систем/актуатороор") : "хэвийн"}${c.lp ? " (бага эрэмбэ — тэргүүлэх хавхлага)" : ""}`); }

  /* ---- синоптик ---- */
  const psi = (p) => Math.round(p * 14.5038 / 50) * 50;
  function draw(force) {
    bd.scr.set((c, Wd, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, H);
      txt(c, "HYD — гидросистемийн синоптик (ECAM маяг, сургалтын)", 16, 22, { f: F(19, 800), c: "#e2e8f0", mw: 600 });
      txt(c, `t = ${nf(t, 0)} с · V = ${+P.V} кт · N2 ${nf(N2[0], 0)}/${nf(N2[1], 0)} %`, Wd - 16, 22, { f: F(17, 700), c: "#94a3b8", a: "right", mw: Wd - 640 });
      const cx = { G: 95, B: 285, Y: 475 };
      for (const s of HS) {
        const st = S[s], x = cx[s], ok = st.p >= HK.pLo, col = ok ? "#22c55e" : "#f59e0b";
        txt(c, HNM[s].toUpperCase(), x, 56, { f: F(20, 800), c: HCOL[s] === "#eab308" ? "#facc15" : HCOL[s] === "#2563eb" ? "#60a5fa" : "#4ade80", a: "center" });
        txt(c, `${psi(st.p)}`, x, 92, { f: F(32, 800), c: col, a: "center" }); txt(c, `PSI · ${nf(st.p, 0)} бар`, x, 122, { f: F(16, 700), c: "#cbd5e1", a: "center" });
        c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 136); c.lineTo(x, 196); c.stroke();
        const boxes = s === "G" ? [["EDP 1", P.edp1 && P.pf !== "edp1", st.qg > 30 && st.cav > 0.5]] : s === "Y" ? [["EDP 2", P.edp2 && P.pf !== "edp2", N2[1] > 30 && st.cav > 0.5], ["ELEC", P.yel && P.pf !== "yel", st.qg > 20 && st.cav > 0.5]] : [["ELEC", P.bel && P.pf !== "bel", st.qg > 20 && st.cav > 0.5], ["RAT", rat > 0, rat >= 1 && +P.V > 90]];
        boxes.forEach(([n, on, good], k) => { const y = 200 + k * 46; rr(c, x - 58, y, 116, 36, 6); c.lineWidth = 3; c.strokeStyle = !on ? "#64748b" : good ? "#22c55e" : "#f59e0b"; c.stroke();
          txt(c, n + (!on ? " OFF" : good ? "" : " LO"), x, y + 18, { f: F(18, 800), c: !on ? "#94a3b8" : good ? "#22c55e" : "#f59e0b", a: "center" }); });
        const ry = 300, rh = 110, f = st.res / HSY[s].cap; c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(x - 20, ry, 40, rh);
        c.fillStyle = st.res < HSY[s].lo ? "#f59e0b" : "#38bdf8"; c.fillRect(x - 18, ry + rh * (1 - clamp(f, 0, 1)), 36, rh * clamp(f, 0, 1));
        const ly = ry + rh * (1 - HSY[s].lo / HSY[s].cap); c.strokeStyle = "#f87171"; c.beginPath(); c.moveTo(x - 30, ly); c.lineTo(x + 30, ly); c.stroke();
        txt(c, `${nf(st.res, 1)} л`, x + 28, ry + 14, { f: F(16, 700), c: "#e2e8f0" }); if (!pv[s]) { txt(c, "PV", x + 34, ry + 42, { f: F(16, 800), c: "#f59e0b" }); txt(c, "хаалттай", x + 34, ry + 62, { f: F(16, 700), c: "#f59e0b", mw: 88 }); }   // савны баруун талд — доод анхааруулгын мөртэй давхцахгүй
      }
      // PTU
      const py = 160, on = Math.abs(ptuQ) > 1; c.strokeStyle = ptuF ? "#f87171" : on ? "#22c55e" : P.ptu ? "#e2e8f0" : "#64748b"; c.lineWidth = 3; c.setLineDash(on ? [] : [8, 6]);
      c.beginPath(); c.moveTo(cx.G + 10, py); c.lineTo(cx.Y - 10, py); c.stroke(); c.setLineDash([]);
      txt(c, `PTU ${ptuF ? "FAULT" : !P.ptu ? "OFF" : on ? (ptuQ > 0 ? "G → Y" : "Y → G") + ` ${nf(Math.abs(ptuQ), 0)} л/мин` : "AUTO"}`, (cx.G + cx.Y) / 2, py - 14, { f: F(17, 800), c: ptuF ? "#f87171" : on ? "#22c55e" : "#cbd5e1", a: "center", halo: "#0b1220" });
      // хэрэглэгч
      txt(c, "Хэрэглэгч (G/B/Y)", 600, 56, { f: F(18, 800), c: "#e2e8f0" });
      HCON.forEach((cn, i) => { const y = 80 + i * 20.2, v = ST[i]; c.fillStyle = ["#ef4444", "#f59e0b", "#22c55e"][v]; c.beginPath(); c.arc(608, y, 6, 0, TAU); c.fill();
        txt(c, cn.n, 622, y, { f: F(16, 600), c: v ? "#e2e8f0" : "#fca5a5" }); txt(c, cn.s.join(""), 1010, y, { f: F(16, 700), c: "#94a3b8", a: "right" }); });
      const w = warns(); w.slice(0, 2).forEach((m, k) => txt(c, m[0], 16, H - 44 + k * 22, { f: F(17, 800), c: m[1] ? "#f87171" : "#fbbf24" }));
      txt(c, `Ажиллах: ${works()} / ${HCON.length}`, 560, H - 22, { f: F(17, 800), c: "#e2e8f0", a: "right" });
    });
  }
  function warns() {
    const w = [];
    for (const s of HS) { if (S[s].p < HK.pLo) w.push([`HYD ${s} SYS LO PR`, 1]); if (S[s].res < HSY[s].lo) w.push([`HYD ${s} RSVR LO LVL`, 1]); }
    if (ptuF) w.push(["HYD PTU FAULT", 0]); if (rat > 0) w.push(["HYD RAT OUT" + (rat >= 1 && +P.V < 140 ? " (V бага — урсгал буурна)" : ""), 0]);
    return w;
  }
  /* ---- 3D шинэчлэл ---- */
  function vis(dt, tt) {
    for (const s of HS) { const st = S[s], f = st.qp + Math.max(0, st.qt); tubes[s].set(st.p / HK.pN, st.p > 5 ? 0.25 + f / 45 : 0); tubes[s].tick(dt); resv[s].scale.y = clamp(st.res / HSY[s].cap, 0.01, 1); }
    HCON.forEach((c, i) => { const m = conM[ST[i]]; if (cons[i].material !== m) cons[i].material = m; });
    pumpM.edp1.emissiveIntensity = S.G.qp > 5 ? 0.6 : 0; pumpM.edp2.emissiveIntensity = P.edp2 && S.Y.qp > 5 ? 0.6 : 0;
    pumpM.yel.emissiveIntensity = P.yel && S.Y.qg > 20 ? 0.6 : 0; pumpM.bel.emissiveIntensity = S.B.qg > 20 ? 0.6 : 0;
    ptuRot.rotation.z += dt * ptuQ * 0.6; ratArm.rotation.x = -lerp(1.45, 0, ease(rat)) ; prop.rotation.x += dt * (rat >= 1 ? clamp(+P.V / 25, 0, 14) : 0);
  }
  function rec() {
    recN++; status(); X.row([+t.toFixed(1), HSC[sc]?.n || "—", +S.G.p.toFixed(0), +S.B.p.toFixed(0), +S.Y.p.toFixed(0), `${nf(S.G.res, 1)}/${nf(S.B.res, 1)}/${nf(S.Y.res, 1)}`, ptuF ? "FAULT" : Math.abs(ptuQ) > 1 ? nf(Math.abs(ptuQ), 0) : "0", `${works()}/${HCON.length}`]);
    if (sc === "norm" && S.G.p > 190 && S.Y.p > 190 && S.B.p > 190) X.step(0);
  }
  function check() {
    status(); X.step(4); let right = 0; const wrong = [];
    HCON.forEach((c, i) => { const w = ST[i] >= 1; if (pred[c.k] === (w ? 1 : 0)) right++; else wrong.push(`${c.n} (${w ? "ажиллана" : "ажиллахгүй"})`); });
    const cr = HS.filter((s) => lt[s] != null), crOk = cr.filter((s) => crew[s]).length;
    score = Math.round(100 * right / HCON.length);
    X.result(`<b>Таамгийн шалгалт (${esc(HSC[sc]?.n || "")}, t = ${nf(t, 0)} с):</b> ${right}/${HCON.length} зөв → <b>${score} оноо</b>. ` +
      `Систем: G ${nf(S.G.p, 0)}, B ${nf(S.B.p, 0)}, Y ${nf(S.Y.p, 0)} бар; ажиллах хэрэглэгч ${works()}/${HCON.length}.` +
      (wrong.length ? ` <br>Буруу: ${esc(wrong.slice(0, 8).join("; "))}${wrong.length > 8 ? "…" : ""}.` : " Бүгд зөв — хамаарлын графыг зөв уншжээ.") +
      (cr.length ? ` <br>ECAM хариу (LO LEVEL): ${cr.map((s) => `${s} ${crew[s] ? "✓" : crew[s] === false ? "✗" : "…"}`).join(", ")} (${crOk}/${cr.length}).` : "") +
      ` <br><i>Зарчим: нэг системийн гэмтэл удирдлагыг алдагдуулахгүй (CS-25.671, 1309); хоёр систем алдагдахад ч гурав дахь систем + PTU/RAT-аар хамгийн бага удирдлага үлдэнэ.</i>`);
    draw(true);
  }
  function ui() {
    const b = HCON.map((c) => { const v = pred[c.k]; return `<button type="button" class="lab-btn${v === 1 ? " on" : ""}" data-act="p:${c.k}" style="min-height:40px;padding:4px 8px"><span>${v === 1 ? "✓" : v === 0 ? "✗" : "?"} ${esc(c.n)}</span></button>`; }).join("");
    X.ui(`<div style="font:600 13px/1.4 Manrope,system-ui,sans-serif;color:#334155"><b>Таамаг:</b> гэмтлийн дараа ажиллах хэрэглэгчийг тэмдэглэ (? → ✓ ажиллана → ✗ ажиллахгүй), дараа нь «Таамаг шалгах».</div><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">${b}</div>`);
  }

  const I = {
    title: "Онгоцны гурван гидросистем: эх үүсвэр, PTU, RAT ба хэрэглэгчийн хамаарал (ATA 29)",
    goal: "A320/B737 төрлийн <b>бие даасан гурван гидросистем</b>-ийн (ногоон, цэнхэр, шар; 207 бар) эх үүсвэр (EDP, цахилгаан насос, PTU, RAT, аккумулятор) ба хэрэглэгчийн хамаарлын графыг судлах; насос, хөдөлгүүр зогсох, шингэн алдагдах үед <b>даралтын уналтын динамик</b>-ийг ажиглаж, ECAM журмаар хариу үйлдэл хийх; гэмтэл бүрт <b>аль хэрэглэгч үлдэхийг таамаглаж</b> загвартай тулгах.",
    kit: ["Онгоцны масштабтай тунгалаг загвар (3 системийн шугам, насос, PTU, RAT, сав)", "ECAM маягийн HYD синоптик дэлгэц", "Дээд самбарын HYD товч (EDP 1/2, ELEC, PTU, RAT MAN ON)", "Даралт, савны түвшний мэдрэгч, тоормосны аккумуляторын манометр", "Хэрэглэгчийн хамаарлын хүснэгт (сургалтын хуваарилалт)"],
    theory: "<p><b>Архитектур</b> (сургалтын, A320 төрлийн ерөнхий): G — EDP 1; Y — EDP 2 + цахилгаан насос (+ гар насос ачааны хаалганд); B — цахилгаан насос (AUTO) + RAT. Системүүд хоорондоо шингэн солилцдоггүй — G ↔ Y-г <b>PTU</b> (тэнцүү эзлэхүүнтэй мотор–насос) холбоно: |Δp| > 34.5 бар (500 psi) үед эргэж, бага даралттай талд урсгал өгнө. Нислэгийн удирдлагын гадаргуу бүр 2–3 системээс (идэвхтэй/сааруулагч актуатор), flap — G+Y, slat — G+B хоёр мотортой (нэг мотор алдагдвал хурд хагасдана).</p>" +
      "<p><b>Насос:</b> даралтын компенсатортой хувьсах эзлэхүүнтэй насос Q(p) = Q<sub>max</sub>·n/n<sub>max</sub> (p ≤ 196 бар), 196→210 бар-т шугаман тэг; EDP 140 л/мин @ N2 100 %, цахилгаан 23 л/мин, RAT 24 л/мин (V ≥ 140 кт). Сав хоосрох үед (V<sub>сав</sub> → 0) насосны оролт кавитацлагдаж урсгал унана.</p>" +
      "<p><b>Даралтын динамик:</b> dp/dt = (ΣQ<sub>насос</sub> ± Q<sub>PTU</sub> − Q<sub>хэрэглэгч</sub> − Q<sub>дотоод</sub> − Q<sub>алдагдал</sub>)/C(p), C = V<sub>шугам</sub>/β + C<sub>акк</sub>, β ≈ 10 000 бар; аккумулятор (хийн политроп p·V<sup>n</sup> = const, n = 1.4): V<sub>шингэн</sub> = V₀(1 − (p₀/p)<sup>1/n</sup>), C<sub>акк</sub> = V₀(p₀/p)<sup>1/n</sup>/(n·p). Гадаад алдагдал (орифис) Q = C<sub>d</sub>·A·√(2Δp/ρ), C<sub>d</sub> = 0.62, ρ = 850 кг/м³ (фосфат эфир).</p>" +
      "<p><b>Тэргүүлэх хавхлага (priority valve):</b> p < 145 бар үед бага эрэмбийн (их урсгалтай) хэрэглэгчийг (буух төхөөрөмж, flap/slat, NWS, ачааны хаалга) тасалж нислэгийн удирдлагад даралтыг хадгална; > 172 бар-т дахин нээгдэнэ. LO PR < 100 бар. Тоормосны аккумулятор (Y, p₀ = 69 бар) — нөөц тоормос ≈ 7 бүрэн дарулт.</p>" +
      "<p><b>Зарчим:</b> CS-25.671/1309 — нэг гэмтэл нислэгийн удирдлагыг алдагдуулахгүй, давхар гэмтэлд ч аюулгүй нислэг ба буулт; иймээс гурван бие даасан систем + PTU + RAT. Бүх тоо — сургалтын утга (бодит онгоцонд FCOM/AMM 29-ийг мөрдөнө).</p>",
    safety: "Онгоцыг гидравлик даралтад оруулахаас өмнө нислэгийн удирдлагын гадаргуу, буух төхөөрөмжийн хаалга, реверсийн орчинд хүн байхгүйг шалгаж «surfaces clear» мэдэгдэнэ; засвар хийхийн өмнө системийг даралтгүй болгож, аккумуляторын даралтыг гаргана (хуримтлагдсан энерги). Өндөр даралтын шингэний цацрага арьсанд нэвтэрч ноцтой гэмтэл учруулна — гараараа алдагдал бүү хайх. Фосфат эфир шингэн нүд, арьс цочроодог — хамгаалах шил, бээлий; будаг, утсан бүрээсийг гэмтээнэ. PTU ажиллахад («хуцах дуу») чихний хамгаалалт; RAT-ийг газар зөвхөн AMM-ийн дагуу туршина.",
    steps: ["Хэвийн нислэгт G, B, Y-ийн даралт (≈ 207 бар), эх үүсвэр, савны түвшинг бүртгэх", "Нэг хөдөлгүүр зогсоход PTU-ийн автомат ажиллагаа ба Δp-ийн босгыг ажиглах", "Алдагдал оруулж LO LEVEL гарахад ECAM журмаар насос ба PTU-г унтраах", "Хоёр хөдөлгүүр зогсоход RAT-аар цэнхэр системийг хадгалах, хурдны хамаарлыг тогтоох", "Гэмтэл бүрт ажиллах хэрэглэгчийг таамаглаж загвартай тулгах", "Буух төхөөрөмж, flap/slat, тоормосыг ажиллуулж хагас хурд, аккумуляторын нөөцийг шалгах"],
    params: [
      { k: "sc", n: "Тохиолдол (эхнээс)", opts: Object.keys(HSC).map((k) => [k, HSC[k].n]), v: "norm" },
      { k: "e1", n: "ENG 1 ажиллаж байна", bool: true, v: true }, { k: "e2", n: "ENG 2 ажиллаж байна", bool: true, v: true },
      { k: "edp1", n: "ENG 1 PUMP (G EDP)", bool: true, v: true }, { k: "edp2", n: "ENG 2 PUMP (Y EDP)", bool: true, v: true },
      { k: "yel", n: "Y ELEC PUMP ON", bool: true, v: false }, { k: "bel", n: "B ELEC PUMP AUTO", bool: true, v: true }, { k: "ptu", n: "PTU AUTO", bool: true, v: true },
      { k: "apu", n: "APU GEN (AC тэжээл)", bool: true, v: false },
      { k: "leak", n: "Гадаад алдагдал", opts: [["none", "Байхгүй"], ["G", "G систем"], ["B", "B систем"], ["Y", "Y систем"]], v: "none" },
      { k: "dl", n: "Алдагдлын нүхний диаметр", u: "мм", min: 0.3, max: 2.0, step: 0.1, v: 1.0 },
      { k: "pf", n: "Насосны гэмтэл", opts: [["none", "Байхгүй"], ["edp1", "G EDP 1"], ["edp2", "Y EDP 2"], ["yel", "Y цахилгаан"], ["bel", "B цахилгаан"]], v: "none" },
      { k: "V", n: "Агаарын хурд (IAS)", u: "кт", min: 0, max: 340, step: 10, v: 250 },
      { k: "act", n: "Удирдлагын идэвх (турбулент)", u: "%", min: 0, max: 100, step: 5, v: 40 },
      { k: "ts", n: "Хугацааны хурдасгал", u: "×", min: 1, max: 10, step: 1, v: 4 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "chk", n: "Таамаг шалгах", icon: "check" }, { k: "rat", n: "RAT MAN ON", icon: "play" }, { k: "gear", n: "Буух төхөөрөмж гаргах", icon: "play" }, { k: "flap", n: "Flap/slat гаргах", icon: "play" }, { k: "brk", n: "Тоормос дарах", icon: "drop" }],
    chart: { x: "t, с", y: "p, бар", series: [{ n: "G", c: "#16a34a" }, { n: "B", c: "#2563eb" }, { n: "Y", c: "#ca8a04" }], lines: [{ y: HK.pLo, n: "LO PR", c: "#dc2626" }, { y: HK.pvC, n: "PV", c: "#f59e0b" }] },
    cols: ["t, с", "Тохиолдол", "p G, бар", "p B, бар", "p Y, бар", "Сав G/B/Y, л", "PTU, л/мин", "Ажиллах"],
    view: { pos: [1.2, 9.6, 12.6], target: [0.4, 2.4, -1.6] },
    reset() { seed = newSeed(); for (const k in pred) delete pred[k]; recN = 0; X.result(null); preset(P.sc); ui();
      chart(X, { x: "t, с", y: "p, бар", series: [{ n: "G", c: "#16a34a" }, { n: "B", c: "#2563eb" }, { n: "Y", c: "#ca8a04" }], yr: [0, 230], lines: [{ y: HK.pLo, n: "LO PR", c: "#dc2626" }, { y: HK.pvC, n: "PV", c: "#f59e0b" }] }); },
    onParam(k) {
      if (k === "sc") { preset(P.sc); X.result(null); X.note(`Тохиолдол: ${HSC[P.sc]?.n || ""} — систем хэвийн төлвөөс эхэлнэ`); return; }
      if (k === "rat" || k === "ts" || k === "act") return;
      crewChk(); status(); draw(true);
    },
    onAction(k) {
      if (k.startsWith("p:")) { const c = k.slice(2); if (!HCON.some((x) => x.k === c)) return; const v = pred[c]; pred[c] = v == null ? 1 : v === 1 ? 0 : undefined; if (pred[c] === undefined) delete pred[c]; ui(); return; }
      if (k === "rec") rec();
      else if (k === "chk") check();
      else if (k === "rat") { if (+P.V < 40) { X.note("RAT-ыг газар гаргахгүй (AMM-ийн тусгай журмаар л туршина)", true); return; } if (!ratCmd) { ratCmd = true; flash("RAT MAN ON — RAT гарч байна (дахин хураахгүй, газар л хураана)"); } }
      else if (k === "gear") { if (ev.gear) return; ev.gear = { pr: 0, st: 0 }; X.step(5); X.note(okS("G", true) ? "Буух төхөөрөмж G системээр гарч байна (80 л/мин)" : "G даралтгүй эсвэл тэргүүлэх хавхлага хаалттай — хэвийн гаргалт боломжгүй", !okS("G", true)); }
      else if (k === "flap") { if (ev.flap) return; ev.flap = { pf: 0, ps: 0, st: 0, kf: 0, ks: 0 }; X.step(5); }
      else if (k === "brk") { X.step(5); const s = okS("G") ? "G" : okS("Y") ? "Y" : null;
        if (s) { ev.brk = 3; ev.bs = s; X.note(s === "G" ? "Хэвийн тоормос (G)" : "Нөөц тоормос (Y, антиюзтэй)"); }
        else if (baV >= HK.baApp) { baV -= HK.baApp; ev.bs = "ACC"; X.note(`Тоормос зөвхөн аккумулятороор (${nf(baP(baV), 0)} бар) — үлдсэн ≈ ${Math.floor(baV / HK.baApp)} дарулт`, true); }
        else X.note("Тоормосны эх үүсвэр алга! (G, Y даралтгүй, аккумулятор хоосон)", true); }
    },
    tick(dt) {
      const h = 0.004, n = Math.min(500, Math.ceil(clamp(dt, 0, 0.05) * (+P.ts || 1) / h));
      for (let i = 0; i < n; i++) step(h);
      status(); crewChk();
      if (ev.gear && ev.gear.pr >= 1) { ev.gear = null; X.note("Буух төхөөрөмж гарч түгжигдэв (3 ногоон)"); }
      else if (ev.gear && ev.gear.st > 15) { ev.gear = null; X.note("Буух төхөөрөмж гарсангүй — аваарын (gravity, free-fall) гаргалт хийнэ", true); }
      if (ev.flap && ev.flap.pf >= 1 && ev.flap.ps >= 1) { const f = ev.flap; ev.flap = null; X.note(`Flap/slat гарав${f.kf < 2 || f.ks < 2 ? " — нэг мотороор (хагас хурдаар)" : ""}`); }
      else if (ev.flap && ev.flap.st > 20) { ev.flap = null; X.note("Flap/slat хөдөлсөнгүй — хоёр мотор хоёулаа даралтгүй (буултын хурд, зайг дахин тооцно)", true); }
      if (Math.abs(ptuQ) > 3) X.step(1); if (rat >= 1 && S.B.p > HK.pLo) X.step(3);
      if (t - plotT >= 0.5) { plotT = t; X.plot(0, +t.toFixed(1), S.G.p); X.plot(1, +t.toFixed(1), S.B.p); X.plot(2, +t.toFixed(1), S.Y.p); }
      vis(dt); if (gt(dt)) draw();
    },
    read() { return [["Тохиолдол", HSC[sc]?.n || "—"], ["p G / B / Y", `${nf(S.G.p, 0)} / ${nf(S.B.p, 0)} / ${nf(S.Y.p, 0)}`, "бар"], ["Сав G / B / Y", `${nf(S.G.res, 1)} / ${nf(S.B.res, 1)} / ${nf(S.Y.res, 1)}`, "л"],
      ["Насосны урсгал G / B / Y", `${nf(S.G.qp, 0)} / ${nf(S.B.qp, 0)} / ${nf(S.Y.qp, 0)}`, "л/мин"], ["Хэрэглээ G / B / Y", `${nf(D.G, 0)} / ${nf(D.B, 0)} / ${nf(D.Y, 0)}`, "л/мин"],
      ["PTU", ptuF ? "FAULT" : Math.abs(ptuQ) > 1 ? `${ptuQ > 0 ? "G→Y" : "Y→G"} ${nf(Math.abs(ptuQ), 0)} л/мин` : P.ptu ? "AUTO (зогссон)" : "OFF"], ["RAT", rat <= 0 ? "хураалттай" : rat < 1 ? "гарч байна" : `${nf(HK.ratQ * clamp((+P.V - 70) / 70, 0, 1), 0)} л/мин`],
      ["N2 1 / 2", `${nf(N2[0], 0)} / ${nf(N2[1], 0)}`, "%"], ["Тоормосны аккумулятор", `${nf(baP(baV), 0)} бар · ${Math.floor(baV / HK.baApp)} дарулт`], ["Ажиллах хэрэглэгч", `${works()} / ${HCON.length}`], ["Хугацаа", nf(t, 0), "с"]]; },
    busy: () => true,
    snap: () => ({ seed, t, sc, N2, rat, ratCmd, ptuF, ptuOt, baV, S: HS.map((s) => [S[s].p, S[s].Vf]), pv: HS.map((s) => !!pv[s]), lt: HS.map((s) => lt[s] ?? null), crew: HS.map((s) => crew[s] ?? null), pred: { ...pred }, score, ev: { gear: ev.gear, flap: ev.flap, brk: ev.brk, bs: ev.bs } }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed; t = num(s.t, 0, 1e6, 0); plotT = t; sc = Object.hasOwn(HSC, s.sc) ? s.sc : sc;
      if (Array.isArray(s.N2)) N2 = [num(s.N2[0], 0, 110, 0), num(s.N2[1], 0, 110, 0)];
      rat = num(s.rat, 0, 1, 0); ratCmd = !!s.ratCmd; ptuF = !!s.ptuF; ptuOt = num(s.ptuOt, 0, 100, 0); baV = num(s.baV, 0, 0.95 * HK.baV0, 0); score = s.score == null ? null : num(s.score, 0, 100, 0);
      HS.forEach((k, i) => { const a = Array.isArray(s.S) && Array.isArray(s.S[i]) ? s.S[i] : null; if (a) { S[k].p = num(a[0], 0, 240, 0); S[k].Vf = num(a[1], 0, HSY[k].cap + 3, HSY[k].res); S[k].res = Math.max(0, S[k].Vf - hStored(S[k].p, HSY[k])); }
        pv[k] = Array.isArray(s.pv) ? !!s.pv[i] : pv[k]; const l = Array.isArray(s.lt) ? s.lt[i] : null; if (l == null) delete lt[k]; else lt[k] = num(l, 0, 1e6, 0);
        const c = Array.isArray(s.crew) ? s.crew[i] : null; if (c == null) delete crew[k]; else crew[k] = !!c; });
      for (const k in pred) delete pred[k]; if (s.pred && typeof s.pred === "object") for (const c of HCON) if (s.pred[c.k] === 1 || s.pred[c.k] === 0) pred[c.k] = s.pred[c.k];
      const e = s.ev && typeof s.ev === "object" ? s.ev : {};
      ev.gear = e.gear && typeof e.gear === "object" ? { pr: num(e.gear.pr, 0, 1, 0), st: num(e.gear.st, 0, 100, 0) } : null;
      ev.flap = e.flap && typeof e.flap === "object" ? { pf: num(e.flap.pf, 0, 1, 0), ps: num(e.flap.ps, 0, 1, 0), st: num(e.flap.st, 0, 100, 0), kf: num(e.flap.kf, 0, 2, 0) | 0, ks: num(e.flap.ks, 0, 2, 0) | 0 } : null;
      ev.brk = num(e.brk, 0, 5, 0); ev.bs = ["G", "Y", "ACC"].includes(e.bs) ? e.bs : "";
      status(); ui(); draw(true);
    },
    dispose() { conG.dispose(); conM.forEach((m) => m.dispose()); blG.dispose(); X.ui(""); },
  };
  return I;
};

/* ======================= bleed — Bleed агаар, ACM, бүхээгийн даралт (ATA 36/21) ======================= */
// сургалтын утга (Па, м², кг/с, K): preg — PRSOV-ийн зохицуулах илүүдэл (≈ 45 psig), Tpc — урьдчилсан хөргөгчийн гаралт 200 °C, Tovh — OVHT 257 °C,
// dpMax 8.06 psi, dpSafe 8.6 psi (аюулгүйн хавхлага), dpNeg −0.5 psi, V — даралтжуулах эзлэхүүн, cabWarn 9550 фут, mask 14 000 фут
const BK = { preg: 3.1e5, Tpc: 473.15, Tovh: 530, ldl: 124, dpMax: 0.5557e5, dpSafe: 0.593e5, dpNeg: -0.0345e5, V: 140, Aofv: 0.045, Aleak: 0.0015, Aseal: 0.009, Asv: 0.02, mPack: 0.45, cabWarn: 2911, mask: 4267 };
const DEST = { pek: { n: "Бээжин (≈ 35 м)", e: 35 }, icn: { n: "Инчон (≈ 7 м)", e: 7 }, uln: { n: "Улаанбаатар (≈ 1300 м)", e: 1300 } };
const DEP = 1300; // хөөрөх нисэх буудал — Улаанбаатар (сургалтын ойролцоо өндөр)
const PSI = 6894.76;
// шахагдах орифисын массын урсгал (кг/с) pu → pd (тэмдэгтэй), Cd = 0.6, γ = 1.4; r ≤ 0.528 — дуу шуугиант (choked)
function mflow(pu, pd, Tu, A) {
  if (!(A > 0)) return 0; let s = 1; if (pd > pu) { const q = pu; pu = pd; pd = q; s = -1; }
  const r = Math.max(pd / Math.max(pu, 1), 0), psi = r <= 0.5283 ? 0.6847 : Math.sqrt(Math.max(0, 7 * (r ** (2 / 1.4) - r ** (2.4 / 1.4))));
  return s * 0.6 * A * pu * psi / Math.sqrt(RG * Math.max(Tu, 150));
}
// агаарын циклийн машин (bootstrap, урвуу Брайтон): 1 → PHX → 2 → компрессор → 3 → MHX → 4 → турбин → 5; ram хаалга r (0..1)
// тэнхлэгийн тэнцвэр: W_турбин·(1 − f_сэнс) = W_компрессор → πc-г хоёр хуваалтаар
function acm(p1, T1, Tram, pout, r, em) {
  const k = 0.2857, eP = 0.85 * (0.15 + 0.85 * r) * em, eM = 0.9 * (0.15 + 0.85 * r) * em, ec = 0.78, et = 0.8, ff = 0.1;
  const T2 = T1 - eP * (T1 - Tram), p2 = p1 * 0.95;
  // full = false → зөвхөн тэнцвэрийн үлдэгдэл d (скаляр; хоёр хуваалтад объект үүсгэхгүй), true → станцын бүх утга
  const f = (pc, full) => { const p3 = p2 * pc, T3 = T2 * (1 + (pc ** k - 1) / ec), T4 = T3 - eM * (T3 - Tram), p4 = p3 * 0.95, prt = Math.max(1.0001, p4 / pout), T5 = T4 * (1 - et * (1 - prt ** -k));
    const d = (T4 - T5) * (1 - ff) - (T3 - T2); return full ? { p1, T1, p2, T2, p3, T3, p4, T4, T5, pc, d } : d; };
  let a = 1, b = 4.5; if (f(b, false) > 0) return f(b, true);
  for (let i = 0; i < 28; i++) { const m = (a + b) / 2; if (f(m, false) > 0) a = m; else b = m; }
  return f((a + b) / 2, true);
}
// багцын температурын хяналт: T5 = зорилт болтол ram хаалгыг (r) хоёр хуваалтаар; хүрэхгүй бол r = 1 (дээд хөргөлт) эсвэл bypass (халуун агаар нэмнэ)
function packRun(p1, T1, Tram, pout, tgt, em) {
  let o = acm(p1, T1, Tram, pout, 1, em); if (o.T5 >= tgt) { o.r = 1; o.max = true; return o; }
  o = acm(p1, T1, Tram, pout, 0, em); if (o.T5 <= tgt) { o.r = 0; o.byp = true; o.T5 = tgt; return o; }
  let a = 0, b = 1; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (acm(p1, T1, Tram, pout, m, em).T5 > tgt) a = m; else b = m; }
  o = acm(p1, T1, Tram, pout, (a + b) / 2, em); o.r = (a + b) / 2; return o;
}

MD.bleed = (X) => {
  const P = X.p, low = isLow();
  const PH = ["Зогсоол (хөдөлгүүр сул)", "Хөөрөлт", "Авиралт", "Аялал", "Бууралт", "Ойртолт", "Буулт, таксидах", "Нислэг дууссан", "Аваарын бууралт", "10 000 фут-д тэгшилсэн"];
  const N2PH = [58, 95, 92, 86, 62, 70, 60, 58, 72, 84];
  let run = false, ph = 0, pt = 0, t = 0, h = DEP, M = 0, N2 = 58, pc = isa(DEP).p, Tc = 297, ofv = 1, href = DEP, prefP = pc, vs = 0, hcPrev = DEP, svOpen = false;
  let iso = false, leak2 = false, ovh = [0, 0], ovhF = [false, false], Tz = 25, warnF = {}, maxCab = DEP, maxDp = 0, maxUp = 0, maxDn = 0, tdDp = null, leakErr = 0, emerT = null, cabT = null, histT = -99, B = null, score = null;
  const hist = [], gt = gate(6);
  const dest = () => (DEST[P.dest] || DEST.pek).e, FLm = () => num(P.fl, 150, 410, 350) * 100 / FT;
  const lfeSet = () => P.lfe === "auto" ? dest() : num(P.lfe, -300, 4000, 0);
  const gnd = () => ph === 0 || ph >= 6 && ph <= 7 || (ph === 1 && pt <= 30);
  function next(k) { ph = k; pt = 0; if (k === 6) { const pa = isa(h).p; tdDp = (pc - pa) / PSI; X.note(`Газардлаа: Δp = ${sg(tdDp, 2)} psi${Math.abs(tdDp) > 0.15 ? " — бүхээг газрын даралттай тэнцээгүй (LFE-г шалга); хаалгыг Δp = 0 болохоос өмнө нээхгүй!" : " — хэвийн"}`, Math.abs(tdDp) > 0.15); X.step(4); } }
  function fly(hs) {
    pt += hs; const fpm = (v) => v / FT / 60 * hs;
    if (ph === 0 && pt > 60) next(1);
    else if (ph === 1) { if (pt > 30) h += fpm(2000); if (pt > 45) next(2); }
    else if (ph === 2) { h += fpm(lerp(2500, 900, clamp((h - DEP) / 11000, 0, 1))); if (h >= FLm()) { h = FLm(); next(3); } }
    else if (ph === 3) { if (h > FLm() + 30) h -= fpm(1500); if (pt > 600) next(4); }
    else if (ph === 4) { h -= fpm(2200); if (h <= dest() + 900) next(5); }
    else if (ph === 5) { h -= fpm(800); if (h <= dest()) { h = dest(); next(6); } }
    else if (ph === 6) { if (pt > 90) { next(7); run = false; X.act("fly", { n: "Шинэ нислэг", on: false }); eval_(true); } }
    else if (ph === 8) { h -= fpm(6000); if (h <= Math.max(3048, dest() + 600)) next(9); }
    else if (ph === 9 && pt > 180) next(4);
    M = gnd() ? (ph === 1 ? 0.2 * clamp(pt / 30, 0, 1) : 0) : clamp(0.3 + 0.48 * h / 11000, 0.3, 0.78);
    N2 += (N2PH[ph] - N2) * Math.min(1, hs / 4);
  }
  // cabin altitude schedule (CPC): авиралтад хөөрөх буудлаас аялалын бүхээгийн өндөр рүү шугаман, бууралтад LFE рүү
  function schedule() {
    const fl = FLm(), lf = lfeSet(), hcr = Math.min(num(P.cmax, 5000, 8000, 8000) / FT, Math.max(pAlt(isa(fl).p + 0.985 * BK.dpMax), Math.min(DEP, lf)));
    if (ph >= 4 && ph <= 5 || ph >= 8) return lerp(lf, hcr, clamp((h - lf) / Math.max(100, fl - lf), 0, 1));
    return lerp(DEP, hcr, clamp((h - DEP) / Math.max(100, fl - DEP), 0, 1));
  }
  function sys() {
    const A = isa(h), Ta = A.T + num(P.dT, -40, 40, 0), pa = A.p, g = gnd(), r0 = 1 + 0.2 * M * M, Tt2 = Ta * r0, pt2 = pa * r0 ** 3.5, phi = clamp((N2 - 50) / 45, 0, 1.15), OPR = 1 + 29 * phi ** 1.5;
    const PRi = OPR ** 0.55, PRh = OPR ** 0.75, Tst = (pr) => Tt2 * (1 + (pr ** 0.2857 - 1) / 0.86), Tfan = Tt2 * (1 + ((1 + 0.6 * phi) ** 0.2857 - 1) / 0.9), apu = !!P.apu && h < 6100;
    const eng = [0, 1].map((i) => {
      const hp = pt2 * PRi < pa + 2.0e5, sp = pt2 * (hp ? PRh : PRi), sT = Tst(hp ? PRh : PRi), stuck = P.fail === "fav" && i === 0;
      const eps = stuck ? 0.05 : clamp((sT - BK.Tpc) / Math.max(1, sT - Tfan), 0, 0.8), To = sT - eps * (sT - Tfan);
      const on = !!(i ? P.b2 : P.b1) && !apu && !ovhF[i] && !(i === 0 && iso);
      return { hp, sp, sT, To, fav: stuck ? 0 : eps / 0.8, on, p: Math.min(sp - 0.1e5, pa + BK.preg), T: To, pIP: pt2 * PRi, pHP: pt2 * PRh };
    });
    const AP = { p: pa + 2.6e5, T: 470, apu: true }, xo = P.xb === "open" || (P.xb === "auto" && apu && !iso);
    const dL = eng[0].on ? eng[0] : apu ? AP : xo && eng[1].on ? eng[1] : null, dR = eng[1].on ? eng[1] : xo ? (eng[0].on ? eng[0] : apu ? AP : null) : null;
    const leaking = P.fail === "leak" && !!dL, duct = [dL ? { p: dL.p * (leaking ? 0.85 : 1), T: dL.T } : { p: pa, T: Ta }, dR ? { p: dR.p, T: dR.T } : { p: pa, T: Ta }];
    const want = P.packs === "12" ? [1, 1] : P.packs === "1" ? [1, 0] : P.packs === "2" ? [0, 1] : [0, 0], fsel = { lo: 0.8, norm: 1.0, hi: 1.2 }[P.flow] || 1;
    const on = [0, 1].map((i) => !!want[i] && !(P.fail === "pack1" && i === 0) && duct[i].p > pa + 0.3e5 && pc < duct[i].p), nOn = on[0] + on[1];
    const Tram = g ? Ta + 5 : Ta + 0.9 * (Tt2 - Ta), em = g ? 0.75 : 1, Q = 150 * 75 + 6000 + (g ? 6000 * clamp((Ta - 283) / 20, 0, 1) : 0), UA = 450;
    const mset = BK.mPack * (nOn === 1 ? 1.2 : fsel), m = on.map((o, i) => o ? Math.max(0, Math.min(mset, 0.5 * (duct[i].p - pc) / 1e5)) : 0), mt = m[0] + m[1];
    const tgt = mt > 0.05 ? clamp(Tc - (Q - UA * (Tc - Tram) + 3000 * (Tc - (273.15 + num(P.tset, 18, 30, 24)))) / (mt * CPA), 275, 343) : 290;
    const pk = on.map((o, i) => o ? packRun(0.9 * duct[i].p, duct[i].T, Tram, pc + 0.05e5, tgt, em) : null);
    return { pa, Ta, g, Tt2, Tfan, eng, apu, xo, duct, leaking, on, nOn, m, mt, pk, Tram, Q, UA, tgt, dL: !!dL, dR: !!dR };
  }
  function press(hs) {
    const pa = B.pa, kV = BK.V / (RG * Tc), mleak = mflow(pc, pa, Tc, BK.Aleak + (P.fail === "seal" ? BK.Aseal : 0));
    let cmd = 1;
    if (P.man) cmd = num(P.ofv, 0, 100, 50) / 100;
    else if (!B.g) {
      const hc = schedule(); href += clamp(hc - href, -num(P.rdn, 200, 750, 350) / FT / 60 * hs, num(P.rup, 300, 1000, 500) / FT / 60 * hs);
      const pref = clamp(isa(href).p, pa, pa + BK.dpMax), dpr = (pref - prefP) / hs; prefP = pref;
      const mdes = B.mt - mleak - kV * (dpr + 0.3 * (pref - pc)), cap = mflow(pc, pa, Tc, BK.Aofv);
      cmd = cap > 1e-5 ? clamp(mdes / cap, 0, 1) : 1;
    } else { href = pAlt(pc); prefP = pc; }
    if (P.fail !== "ofv") ofv += clamp(cmd - ofv, -0.2 * hs, 0.2 * hs);
    const dp = pc - pa; let msv = 0; svOpen = false;
    if (dp > BK.dpSafe) { msv = mflow(pc, pa, Tc, BK.Asv * clamp((dp - BK.dpSafe) / 1000, 0, 1)); svOpen = true; }
    else if (dp < BK.dpNeg) msv = mflow(pc, pa, Tc, BK.Asv * clamp((BK.dpNeg - dp) / 1000, 0, 1));
    pc = Math.max(5000, pc + (B.mt - mflow(pc, pa, Tc, BK.Aofv * ofv) - mleak - msv) / kV * hs);
    let qp = 0; B.pk.forEach((o, i) => { if (o) qp += B.m[i] * CPA * (o.T5 - Tc); });
    Tc = clamp(Tc + (qp + B.Q - B.UA * (Tc - B.Tram)) / 1.6e6 * hs, 250, 330);
  }
  function monitor(hs) {
    const hc = pAlt(pc), dpp = (pc - B.pa) / PSI;
    if (!B.g) { maxCab = Math.max(maxCab, hc); maxDp = Math.max(maxDp, dpp); maxUp = Math.max(maxUp, vs); maxDn = Math.max(maxDn, -vs); }
    const W = (k, c, m) => { if (c && !warnF[k]) { warnF[k] = true; X.note(m, true); } };
    if (hc > BK.cabWarn && !B.g) { W("cab", 1, "CAB PR EXCESS CAB ALT — бүхээгийн өндөр > 9550 фут: хүчилтөрөгчийн маск, аваарын бууралт!"); if (cabT == null) cabT = t; }
    W("mask", hc > BK.mask && !B.g, "Зорчигчийн хүчилтөрөгчийн маск автоматаар унав (бүхээг > 14 000 фут)");
    W("sv", svOpen, "SAFETY VALVE OPEN — Δp > 8.6 psi (OFV хаалттай гацсан эсвэл буруу удирдлага)");
    // LDL — алдагдлын илрүүлэх утас (зүүн далавч/пилон)
    const hot = B.leaking ? 1 : 0; Tz += (hot * 0.08 * (B.duct[0].T - 273.15 - Tz) - 0.01 * (Tz - 25)) * hs;
    if (Tz > BK.ldl) { if (!iso) { iso = true; X.note("AIR L WING LEAK — LDL > 124 °C: ENG 1 BLEED ба X-BLEED автоматаар хаагдав", true); X.step(3); }
      else if (P.xb === "open" && !leak2) { leak2 = true; leakErr++; X.note("Алдагдал дахин илэрлээ — X-BLEED-ийг гараар нээснээр ENG 2-ын агаар гэмтэлтэй сувагт орлоо (журмаар X-BLEED SHUT)", true); } }
    for (let i = 0; i < 2; i++) { const e = B.eng[i]; if (e.on && e.To > BK.Tovh) { ovh[i] += hs; if (ovh[i] > 5 && !ovhF[i]) { ovhF[i] = true; X.note(`ENG ${i + 1} BLEED FAULT (OVHT ${nf(e.To - 273.15, 0)} °C > 257 °C) — PRSOV хаагдав. Журам: X-BLEED OPEN (нөгөө хөдөлгүүрээс тэжээх)`, true); X.step(3); } } else ovh[i] = 0; }
  }
  function stepAll(dt) {
    const hsTot = clamp(dt, 0, 0.05) * num(P.ts, 1, 60, 20); let n = Math.min(400, Math.ceil(hsTot / 0.05)); const hs = hsTot / Math.max(1, n);
    B = sys();
    for (let i = 0; i < n; i++) { if (run) fly(hs); t += hs; press(hs); }
    if (n && hsTot > 0) { const hc = pAlt(pc); vs = lerp(vs, (hc - hcPrev) / hsTot * FT * 60, 0.3); hcPrev = hc; monitor(hsTot); }
    if (t - histT >= 5) { histT = t; const row = [t / 60, h * FT, pAlt(pc) * FT, (pc - B.pa) / PSI, vs]; hist.push(row); if (hist.length > 600) hist.shift(); plotRow(row); }
  }
  /* ---- 3D ---- */
  const CO = { g: X.col("#22c55e"), a: X.col("#f59e0b"), s: X.col("#64748b"), r: X.col("#ef4444") };
  const tA = [0, 0, 0], tmat = (m, TK) => { cmap(((TK - 273.15) + 60) / 360, tA, 0); m.color.setRGB(tA[0], tA[1], tA[2]); };
  const nac = new T.Group(); X.add(nac, -5.6, 2.2, 0.2);
  nac.add(new T.Mesh(latheX([[0.82, -1.6], [0.95, -1.3], [0.95, 0.4], [0.75, 1.5]], 32), own(X, "#cbd5e1", { op: 0.22, side: true, m: 0.4 })));
  nac.add(new T.Mesh(latheX([[0.2, -1.2], [0.42, -0.9], [0.48, -0.2], [0.36, 0.9], [0.22, 1.7]], 24), own(X, "#64748b", { m: 0.6, r: 0.4 })));
  const fan = new T.Group(); fan.position.x = -1.25; nac.add(fan);
  fan.add(new T.Mesh(mergeG([[cylG(0.14, 0.2, 16, "x")], ...Array.from({ length: 16 }, (_, i) => boxG(0.05, 0.72, 0.12, 0, 0.45 * Math.cos(i * TAU / 16), 0.45 * Math.sin(i * TAU / 16), i * TAU / 16, 0, 0))]), own(X, "#cbd5e1", { m: 0.7, r: 0.3 })));
  const disc = new T.InstancedMesh(cylG(1, 0.05, 20, "x"), own(X, "#9ca3af", { m: 0.7, r: 0.35 }), 9);
  for (let i = 0; i < 9; i++) { const r = lerp(0.46, 0.34, i / 8); disc.setMatrixAt(i, M4(-0.5 + i * 0.12, 0, 0, 0, 0, 0, 1, r, r)); } nac.add(disc);
  X.tag(disc, "HPC шатууд: IP порт (5-р шат) ба HP порт (9-р шат) — bleed авах цэгүүд (сургалтын)");
  const tubeAt = (pts, r, m) => { const cu = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), false, "centripetal"); const o = new T.Mesh(new T.TubeGeometry(cu, 40, r, 10, false), m); X.add(o); return o; };
  const dM = [0, 1, 2, 3].map(() => own(X, "#f97316", { m: 0.5, r: 0.35 }));
  const dIP = tubeAt([[-5.85, 2.6, 0.2], [-5.85, 3.3, 0.2], [-4.9, 3.55, 0.2]], 0.06, own(X, "#a8a29e", { m: 0.6 })), dHP = tubeAt([[-5.2, 2.55, 0.2], [-5.2, 3.3, 0.2], [-4.8, 3.5, 0.2]], 0.06, dM[0]);
  const d1 = tubeAt([[-4.8, 3.55, 0.2], [-4.3, 3.62, 0.2], [-4.0, 3.62, 0.2]], 0.075, dM[0]);
  const d2 = tubeAt([[-3.4, 3.62, 0.2], [-2.8, 3.5, 0.25], [-2.2, 2.2, 0.35], [-1.9, 1.0, 0.4], [-1.65, 0.95, 0.4]], 0.08, dM[1]);
  const d3 = tubeAt([[0.75, 1.0, 0.4], [1.1, 1.05, 0.25], [1.3, 1.1, 0.0]], 0.08, dM[2]);
  const d4 = tubeAt([[1.6, 1.9, 0], [1.9, 2.8, 0], [2.7, 3.35, 0], [7.2, 3.35, 0]], 0.09, dM[3]);
  X.tag(dHP, "HP порт → HP хавхлага (IP даралт хүрэлцэхгүй үед нээгдэнэ)"); X.tag(dIP, "IP порт → буцах хавхлага"); X.tag(d1, "PRSOV — bleed-ийн даралтыг ≈ 45 psig-т зохицуулж хаана (OVHT, LEAK, гал)");
  X.tag(d2, "Bleed суваг (далавч/пилон) — LDL алдагдлын илрүүлэх утсаар хамгаалсан"); X.tag(d4, "Бүхээгийн хангамжийн суваг (дээд тараах)");
  const pcool = X.box(0.6, 0.5, 0.6, own(X, "#b45309", { m: 0.5, r: 0.4 })); X.add(pcool, -3.7, 3.37, 0.2); X.tag(pcool, "Урьдчилсан хөргөгч (precooler) — сэнсний агаараар (FAV) 200 °C хүртэл");
  tubeAt([[-6.3, 2.95, 0.2], [-5.6, 3.9, 0.2], [-3.9, 3.9, 0.2], [-3.7, 3.65, 0.2]], 0.05, own(X, "#7dd3fc", { m: 0.3 }));
  const vM = [own(X, "#22c55e", { e: "#16a34a", ei: 0.4 }), own(X, "#22c55e", { e: "#16a34a", ei: 0.4 }), own(X, "#22c55e", { e: "#16a34a", ei: 0.4 })];
  const valves = [[-4.85, 3.5, 0.2], [-4.2, 3.62, 0.2], [-0.2, 3.3, -0.6]].map((p, i) => { const v = new T.Mesh(cylG(0.13, 0.08, 18, "x"), vM[i]); X.add(v, ...p); return v; });
  X.tag(valves[0], "HP хавхлага"); X.tag(valves[1], "PRSOV (ENG 1 BLEED)"); X.tag(valves[2], "X-BLEED хавхлага (хоёр талын сувгийг холбоно)");
  tubeAt([[-2.6, 3.0, 0.3], [-1.2, 3.3, -0.5], [-0.2, 3.3, -0.6], [1.0, 3.3, -0.8]], 0.05, own(X, "#a8a29e", { m: 0.5, op: 0.7 }));
  const phx = X.box(0.6, 0.55, 0.7, "#94a3b8", { m: 0.6 }); X.add(phx, -1.3, 0.62, 0.4); const mhx = X.box(0.6, 0.5, 0.7, "#94a3b8", { m: 0.6 }); X.add(mhx, -0.6, 1.35, 0.4);
  X.tag(phx, "Анхдагч дулаан солилцуур (PHX) — ram агаараар"); X.tag(mhx, "Үндсэн дулаан солилцуур (MHX) — компрессорын дараа");
  const acmG = new T.Group(); X.add(acmG, 0.1, 0.95, 0.4);
  const whl = (x, r, c) => { const g = mergeG([[cylG(r, 0.12, 20, "x"), M4(x, 0, 0)], ...[0, 1, 2, 3].map((k) => boxG(0.13, r * 1.7, 0.05, x, 0, 0, k * Math.PI / 4, 0, 0))]); return new T.Mesh(g, own(X, c, { m: 0.75, r: 0.3 })); };
  acmG.add(new T.Mesh(cylG(0.05, 1.3, 10, "x"), own(X, "#cbd5e1", { m: 0.8 })), whl(-0.5, 0.26, "#93c5fd"), whl(0.05, 0.24, "#fca5a5"), whl(0.55, 0.27, "#a5b4fc"));
  X.tag(acmG, "ACM (агаарын циклийн машин): сэнс – компрессор – турбин нэг тэнхлэгт; турбины ажил = компрессор + сэнс");
  const pack2 = X.box(2.4, 1.0, 0.8, "#cbd5e1", { op: 0.35 }); X.add(pack2, -0.5, 0.3, -1.1); X.tag(pack2, "PACK 2 (ижил бүтэцтэй)");
  tubeAt([[-2.6, 0.25, 1.05], [-1.3, 0.55, 1.0], [0.1, 0.55, 1.0], [1.0, 0.2, 1.05]], 0.12, own(X, "#38bdf8", { op: 0.45 }));
  const mix = X.cyl(0.38, 0.38, 1.0, "#64748b", { m: 0.5 }); X.add(mix, 1.6, 0.9, 0); X.tag(mix, "Холих камер: багцын хүйтэн агаар + бүхээгийн дахин эргүүлэх агаар (≈ 40 %)");
  const cab = new T.Mesh(cylG(1.5, 5.4, 36, "x"), own(X, "#bfdbfe", { op: 0.16, side: true })); cab.geometry.dispose(); cab.geometry = new T.CylinderGeometry(1.5, 1.5, 5.4, 36, 1, true); cab.geometry.rotateZ(Math.PI / 2); X.add(cab, 5.0, 2.2, 0); cab.renderOrder = 2;
  X.tag(cab, "Даралтжуулсан бүхээг (V ≈ 140 м³, сургалтын)");
  const blk = new T.Mesh(new T.CircleGeometry(1.5, 36), own(X, "#93c5fd", { op: 0.25, side: true })); blk.rotation.y = Math.PI / 2; X.add(blk, 7.7, 2.2, 0); X.tag(blk, "Арын даралтын хаалт (bulkhead): аюулгүйн хавхлага 2");
  X.add(X.box(5.3, 0.06, 2.6, "#e2e8f0"), 5.0, 1.25, 0);
  const seat = new T.InstancedMesh(new T.BoxGeometry(0.34, 0.5, 0.34), own(X, "#1d4ed8", { r: 0.7 }), 28); let si = 0;
  for (let r = 0; r < 7; r++) for (const z of [-0.95, -0.55, 0.55, 0.95]) seat.setMatrixAt(si++, M4(2.9 + r * 0.66, 1.53, z)); X.add(seat);
  const ofvG = new T.Group(); X.add(ofvG, 7.25, 0.72, 0.55); const ofvD = X.box(0.55, 0.05, 0.42, "#f59e0b", { m: 0.4 }); ofvD.position.x = 0.27; ofvG.add(ofvD); X.tag(ofvD, "Outflow хавхлага (OFV) — CPC нээлтийг тохируулж бүхээгийн даралтыг удирдана");
  const svM = own(X, "#64748b", { m: 0.5 }), svs = [0.45, -0.45].map((z) => { const s = new T.Mesh(cylG(0.12, 0.08, 16, "x"), svM); X.add(s, 7.74, 2.7, z); return s; });
  const bd = board(X, 7.8, 3.0, { px: 1024, y: 2.55, bg: "#0b1220" }); X.add(bd.g, 0.0, 0, -3.4);
  X.label("ENG 1 (IP/HP)", [-5.6, 3.4, 0.9]); X.label("ACM", [0.1, 1.55, 0.9]); X.label("Бүхээг", [5.0, 3.9, 0.6]); X.label("OFV", [7.4, 0.35, 1.0]);
  // агаарын бөөмс: замын цэг ба станцын температурын түлхүүр
  const WP = [[[-5.2, 2.6, 0.2], "sT"], [[-5.2, 3.3, 0.2], "sT"], [[-4.6, 3.6, 0.2], "sT"], [[-3.7, 3.62, 0.2], "To"], [[-2.8, 3.5, 0.25], "To"], [[-2.0, 1.4, 0.38], "To"], [[-1.3, 0.62, 0.4], "T2"], [[-0.45, 0.95, 0.4], "T2"], [[0.15, 0.95, 0.4], "T3"], [[-0.6, 1.35, 0.4], "T4"], [[0.65, 0.95, 0.4], "T5"], [[1.6, 1.0, 0], "Ts"], [[1.9, 2.8, 0], "Ts"], [[2.8, 3.3, 0], "Ts"], [[5.0, 2.4, 0], "Tc"], [[7.0, 1.0, 0.5], "Tc"], [[7.9, 0.4, 1.2], "Ta"]];
  const NS = 220, segL = [], tbl = new Float32Array(NS * 3), tk = new Uint8Array(NS), tf = new Float32Array(NS); let Ltot = 0;
  for (let i = 0; i < WP.length - 1; i++) { const a = WP[i][0], b = WP[i + 1][0], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); segL.push(l); Ltot += l; }
  for (let k = 0; k < NS; k++) { let s = k / (NS - 1) * Ltot, i = 0; while (i < segL.length - 1 && s > segL[i]) { s -= segL[i]; i++; } const f = clamp(s / segL[i], 0, 1), a = WP[i][0], b = WP[i + 1][0];
    for (let j = 0; j < 3; j++) tbl[k * 3 + j] = lerp(a[j], b[j], f); tk[k] = i; tf[k] = f; }
  const NPt = low ? 260 : 520, PT = puffs(X, NPt, { size: 0.13, colors: true, op: 0.85 }); X.g.add(PT.pts);
  const R0 = rng(77), pu = new Float32Array(NPt), jit = new Float32Array(NPt * 3);
  for (let i = 0; i < NPt; i++) { pu[i] = R0(); jit[i * 3] = R0() - 0.5; jit[i * 3 + 1] = R0() - 0.5; jit[i * 3 + 2] = R0() - 0.5; }
  const stT = {}, tB = [0, 0, 0];
  function visAir(dt) {
    const e = B.eng[0], p = B.pk[0] || B.pk[1];
    Object.assign(stT, { sT: B.dL ? e.sT : B.Ta, To: B.duct[0].T, T2: p ? p.T2 : B.Ta, T3: p ? p.T3 : B.Ta, T4: p ? p.T4 : B.Ta, T5: p ? p.T5 : Tc, Ts: p ? (0.6 * p.T5 + 0.4 * Tc) : Tc, Tc, Ta: B.Ta });
    const sp = B.mt * 0.18 * num(P.ts, 1, 60, 20) ** 0.35;
    for (let i = 0; i < NPt; i++) {
      pu[i] = (pu[i] + sp * dt * (0.8 + 0.4 * jit[i * 3 + 1] + 0.4)) % 1; const k = Math.min(NS - 1, Math.floor(pu[i] * NS)), seg = tk[k];
      const sp3 = seg >= 13 && seg <= 14 ? 1.1 : 0.12;
      PT.P[i * 3] = tbl[k * 3] + jit[i * 3] * sp3 * 1.6; PT.P[i * 3 + 1] = tbl[k * 3 + 1] + jit[i * 3 + 1] * sp3; PT.P[i * 3 + 2] = tbl[k * 3 + 2] + jit[i * 3 + 2] * sp3 * 1.8;
      if (B.mt < 0.01) PT.P[i * 3 + 1] = -999;
      const Ta = stT[WP[seg][1]], Tb2 = stT[WP[seg + 1][1]]; cmap((lerp(Ta, Tb2, tf[k]) - 273.15 + 60) / 360, PT.C, i * 3);
    }
    PT.upd();
  }
  function vis(dt) {
    const e = B.eng[0], p = B.pk[0];
    tmat(dM[0], B.dL ? e.sT : B.Ta); tmat(dM[1], B.duct[0].T); tmat(dM[2], p ? p.T5 : Tc); const ps = B.pk.find((o) => o); tmat(dM[3], ps ? 0.6 * ps.T5 + 0.4 * Tc : Tc);
    tmat(pcool.material, B.duct[0].T);
    vM[0].color.copy(e.hp && e.on ? CO.g : CO.s); vM[1].color.copy(e.on ? CO.g : CO.a); vM[2].color.copy(B.xo ? CO.g : CO.s);
    valves[0].rotation.x = e.hp && e.on ? Math.PI / 2 : 0; valves[1].rotation.x = e.on ? Math.PI / 2 : 0; valves[2].rotation.x = B.xo ? Math.PI / 2 : 0;
    fan.rotation.x += dt * N2 * 0.25; acmG.rotation.x += dt * (p ? clamp(Math.sqrt(Math.max(0, p.T4 - p.T5)) * 2.5, 0, 30) : 0);
    ofvG.rotation.z = -ofv * 1.0; svM.color.copy(svOpen ? CO.r : CO.s);
    visAir(dt);
  }
  /* ---- ECAM ---- */
  function draw() {
    if (!B) return; const e = B.eng, pa = B.pa, dpp = (pc - pa) / PSI, hc = pAlt(pc) * FT;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.strokeStyle = "#334155"; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2, 10); c.lineTo(W / 2, H - 10); c.stroke();
      txt(c, "BLEED", 16, 22, { f: F(20, 800), c: "#e2e8f0" }); txt(c, `${PH[ph]} · ${nf(h * FT, 0)} фут · M ${nf(M, 2)} · N2 ${nf(N2, 0)} %`, W / 2 - 12, 22, { f: F(16, 700), c: "#94a3b8", a: "right", mw: W / 2 - 112 });
      [0, 1].forEach((i) => { const x = 110 + i * 270, en = e[i], dk = B.duct[i];
        txt(c, `ENG ${i + 1}`, x, 58, { f: F(19, 800), c: "#e2e8f0", a: "center" });
        txt(c, `${en.hp ? "HP" : "IP"} ${nf(en.sT - 273.15, 0)} °C`, x, 86, { f: F(17, 700), c: "#cbd5e1", a: "center" });
        txt(c, `PRSOV ${en.on ? "НЭЭЛТТЭЙ" : ovhF[i] ? "OVHT" : i === 0 && iso ? "LEAK" : "ХААЛТТАЙ"}`, x, 114, { f: F(17, 800), c: en.on ? "#22c55e" : "#f59e0b", a: "center" });
        txt(c, `PC ${nf(dk.T - 273.15, 0)} °C · FAV ${nf(en.fav * 100, 0)} %`, x, 142, { f: F(17, 700), c: en.To > BK.Tovh ? "#f87171" : "#cbd5e1", a: "center" });
        txt(c, `${nf(Math.max(0, (dk.p - pa) / PSI), 0)} PSI`, x, 172, { f: F(24, 800), c: "#22c55e", a: "center" });
        const pk = B.pk[i]; txt(c, `PACK ${i + 1} ${B.on[i] ? `${nf(B.m[i], 2)} кг/с` : "OFF"}`, x, 210, { f: F(18, 800), c: B.on[i] ? "#22c55e" : "#f59e0b", a: "center" });
        if (pk) { txt(c, `гаралт ${nf(pk.T5 - 273.15, 0)} °C · ram ${nf(pk.r * 100, 0)} %`, x, 238, { f: F(16, 700), c: "#cbd5e1", a: "center" }); txt(c, `πc ${nf(pk.pc, 2)}${pk.max ? " · MAX COOL" : pk.byp ? " · BYPASS" : ""}`, x, 262, { f: F(16, 700), c: pk.max ? "#fbbf24" : "#94a3b8", a: "center" }); } });
      txt(c, `X-BLEED ${B.xo ? "НЭЭЛТТЭЙ" : "ХААЛТТАЙ"} (${P.xb.toUpperCase()})${B.apu ? " · APU BLEED" : ""}`, W / 4, 296, { f: F(17, 800), c: B.xo ? "#22c55e" : "#cbd5e1", a: "center" });
      txt(c, `LDL зүүн: ${nf(Tz, 0)} °C${iso ? " · ТУСГААРЛАСАН" : ""}`, W / 4, 324, { f: F(17, 700), c: Tz > 100 ? "#f87171" : "#94a3b8", a: "center" });
      txt(c, `Бүхээгийн T ${nf(Tc - 273.15, 1)} °C (зорилт ${num(P.tset, 18, 30, 24)})`, W / 4, 352, { f: F(17, 700), c: "#cbd5e1", a: "center" });
      // CAB PRESS
      const x0 = W / 2 + 20; txt(c, "CAB PRESS", x0, 22, { f: F(20, 800), c: "#e2e8f0" }); txt(c, `${P.man ? "MAN" : "AUTO"} · LDG ELEV ${nf(lfeSet() * FT, 0)} фут`, W - 16, 22, { f: F(16, 700), c: "#94a3b8", a: "right" });
      const G = (cx, cy, v, a, b, lab, u, red) => { c.strokeStyle = "#475569"; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, 62, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
        const an = Math.PI * 0.75 + clamp((v - a) / (b - a), 0, 1) * Math.PI * 1.5; c.strokeStyle = red ? "#f87171" : "#22c55e"; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(an) * 56, cy + Math.sin(an) * 56); c.stroke();
        txt(c, lab, cx, cy + 50, { f: F(16, 700), c: "#94a3b8", a: "center" }); txt(c, u, cx, cy + 74, { f: F(20, 800), c: red ? "#f87171" : "#22c55e", a: "center" }); };
      G(x0 + 80, 120, dpp, -1, 9, "ΔP, psi", nf(dpp, 1), dpp > 8.6 || dpp < -0.5);
      G(x0 + 250, 120, vs, -2000, 2000, "V/S, фут/мин", nf(vs, 0), Math.abs(vs) > 1800);
      // CAB ALT — V/S заагчийн (x0 + 250 ± 62) баруун талын багана [x0 + 324, W − 16]-д хоёр мөрөөр
      const ca = (x0 + 324 + W - 16) / 2, cw = W - 16 - (x0 + 324);
      txt(c, "CAB ALT", ca, 92, { f: F(18, 800), c: hc > 9550 ? "#f87171" : "#22c55e", a: "center", mw: cw });
      txt(c, `${nf(hc, 0)} фут`, ca, 120, { f: F(22, 800), c: hc > 9550 ? "#f87171" : "#22c55e", a: "center", mw: cw });
      txt(c, `зорилт ${nf(href * FT, 0)}`, ca, 148, { f: F(16, 700), c: "#94a3b8", a: "center", mw: cw });
      c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(x0 + 30, 236, 300, 26); c.fillStyle = "#f59e0b"; c.fillRect(x0 + 32, 238, 296 * clamp(ofv, 0, 1), 22);
      txt(c, `OUTFLOW ${nf(ofv * 100, 0)} %${P.fail === "ofv" ? " (гацсан)" : ""}`, x0 + 30, 222, { f: F(17, 800), c: "#e2e8f0", mw: W - 46 - x0 });   // мөрний дээр — баруун ирмэгээс гарахгүй
      txt(c, `SAFETY ${svOpen ? "OPEN" : "CLOSED"} · ṁ in ${nf(B.mt, 2)} кг/с`, x0 + 30, 290, { f: F(17, 700), c: svOpen ? "#f87171" : "#cbd5e1", mw: W - 46 - x0 });
      txt(c, `Хамгийн их: бүхээг ${nf(maxCab * FT, 0)} фут · Δp ${nf(maxDp, 2)} psi`, x0 + 30, 318, { f: F(16, 700), c: "#94a3b8", mw: W - 46 - x0 });
      txt(c, `Хурд: ↑${nf(maxUp, 0)} / ↓${nf(maxDn, 0)} фут/мин${tdDp != null ? ` · газардах Δp ${sg(tdDp, 2)} psi` : ""}`, x0 + 30, 344, { f: F(16, 700), c: "#94a3b8", mw: W - 46 - x0 });
      const w = []; if (pAlt(pc) > BK.cabWarn && !B.g) w.push("CAB PR EXCESS CAB ALT"); if (svOpen) w.push("CAB PR SAFETY VALVE OPEN"); if (iso && P.fail === "leak") w.push("AIR L WING LEAK"); ovhF.forEach((f, i) => f && w.push(`AIR ENG ${i + 1} BLEED FAULT`));
      if (P.fail === "pack1") w.push("AIR PACK 1 FAULT"); w.slice(0, 2).forEach((m, k) => txt(c, m, 16 + k * (W / 2), H - 20, { f: F(18, 800), c: "#f87171" }));
    });
  }
  /* ---- график ---- */
  function setChart() {
    const cv = P.cv;
    if (cv === "acm") { const p = B && (B.pk[0] || B.pk[1]); chart(X, { x: "станц", y: "T, °C", series: [{ n: "T" }] });
      X.bars(p ? [["1 оролт", p.T1 - 273.15, "#dc2626"], ["2 PHX", p.T2 - 273.15, "#f97316"], ["3 комп.", p.T3 - 273.15, "#ef4444"], ["4 MHX", p.T4 - 273.15, "#f59e0b"], ["5 турбин", p.T5 - 273.15, "#2563eb"], ["бүхээг", Tc - 273.15, "#16a34a"]] : [["багц OFF", 0]]); return; }
    X.bars(null);
    if (cv === "dp") chart(X, { x: "t, мин", y: "Δp, psi · V/S, ×100 фут/мин", series: [{ n: "Δp, psi", c: "#7c3aed" }, { n: "Бүхээгийн V/S ÷ 100", c: "#0891b2" }], lines: [{ y: 8.06, n: "8.06 psi", c: "#f59e0b" }, { y: 8.6, n: "аюулгүйн 8.6", c: "#dc2626" }] });
    else chart(X, { x: "t, мин", y: "Өндөр, фут", series: [{ n: "Онгоц", c: "#2563eb" }, { n: "Бүхээг", c: "#dc2626" }], lines: [{ y: 9550, n: "CAB ALT 9550", c: "#dc2626" }, { y: 8000, n: "8000", c: "#f59e0b" }] });
    X.plotSet(0, hist.map((r) => [r[0], cv === "dp" ? r[3] : r[1]])); X.plotSet(1, hist.map((r) => [r[0], cv === "dp" ? r[4] / 100 : r[2]]));
  }
  function plotRow(r) { if (P.cv === "acm") return; X.plot(0, r[0], P.cv === "dp" ? r[3] : r[1]); X.plot(1, r[0], P.cv === "dp" ? r[4] / 100 : r[2]); }
  function rec() {
    const p = B.pk[0] || B.pk[1]; X.step(1);
    X.row([+(t / 60).toFixed(1), PH[ph], Math.round(h * FT), Math.round(pAlt(pc) * FT), +((pc - B.pa) / PSI).toFixed(2), Math.round(vs), +B.mt.toFixed(2), p ? +(p.T5 - 273.15).toFixed(1) : "—", +(Tc - 273.15).toFixed(1)]);
    if (p) X.result(`<b>ACM станцууд (багц ${B.pk[0] ? 1 : 2}, ${PH[ph]}):</b> 1 оролт ${nf(p.p1 / 1e5, 2)} бар/${nf(p.T1 - 273.15, 0)} °C → 2 PHX ${nf(p.T2 - 273.15, 0)} °C → 3 компрессор π<sub>c</sub> = ${nf(p.pc, 2)}, ${nf(p.T3 - 273.15, 0)} °C → 4 MHX ${nf(p.T4 - 273.15, 0)} °C → 5 турбин ${nf(p.p4 / 1e5, 2)}→${nf((pc + 0.05e5) / 1e5, 2)} бар, <b>${nf(p.T5 - 273.15, 1)} °C</b>. ` +
      `Ram хаалга ${nf(p.r * 100, 0)} %${p.max ? " (дээд хөргөлт — хүрэлцэхгүй)" : p.byp ? " (bypass нээлттэй)" : ""}; T<sub>ram</sub> = ${nf(B.Tram - 273.15, 0)} °C. Тэнхлэг: c<sub>p</sub>(T₄ − T₅)(1 − f<sub>сэнс</sub>) = c<sub>p</sub>(T₃ − T₂) → ${nf((p.T4 - p.T5) * 0.9, 1)} ≈ ${nf(p.T3 - p.T2, 1)} K. ` +
      `Хөргөх чадал Q = ṁc<sub>p</sub>(T<sub>бүх</sub> − T₅) = ${nf(B.mt * CPA * (Tc - p.T5) / 1000, 1)} кВт (дулааны ачаалал ${nf(B.Q / 1000, 0)} кВт).`);
  }
  function eval_(auto) {
    let s = 100; const why = [];
    if (maxCab * FT > 9550) { s -= 20; why.push(`бүхээг ${nf(maxCab * FT, 0)} фут > 9550`); }
    if (maxDp > 8.6) { s -= 15; why.push(`Δp ${nf(maxDp, 2)} > 8.6 psi`); }
    if (maxUp > 750) { s -= 10; why.push(`бүхээгийн авиралт ${nf(maxUp, 0)} > 750 фут/мин`); } if (maxDn > 500) { s -= 10; why.push(`бүхээгийн бууралт ${nf(maxDn, 0)} > 500 фут/мин (чих өвдөнө)`); }
    if (tdDp != null && Math.abs(tdDp) > 0.15) { s -= 15; why.push(`газардах Δp ${sg(tdDp, 2)} psi (LFE)`); }
    if (leakErr) { s -= 20; why.push("алдагдалтай сувагт X-BLEED нээсэн"); }
    if (cabT != null && (emerT == null || emerT - cabT > 120)) { s -= 25; why.push("CAB ALT-ын дараа 2 минутад аваарын бууралт эхлээгүй"); }
    score = Math.max(0, s); X.step(5);
    X.result(`<b>Нислэгийн дүгнэлт${auto ? " (автомат)" : ""}: ${score} оноо.</b> Бүхээгийн хамгийн их өндөр ${nf(maxCab * FT, 0)} фут, Δp<sub>max</sub> ${nf(maxDp, 2)} psi, бүхээгийн V/S ↑${nf(maxUp, 0)} / ↓${nf(maxDn, 0)} фут/мин${tdDp != null ? `, газардах Δp ${sg(tdDp, 2)} psi` : ""}. ` +
      (why.length ? `Хасалт: ${esc(why.join("; "))}.` : "Бүх шалгуур хангагдсан (CS-25.841: хэвийн нислэгт бүхээг ≤ 8000 фут; сургалтын тав тухын хязгаар ↑ 750, ↓ 500 фут/мин).") +
      ` <i>CS-25.841(a)/(b): даралтын хяналтын гэмтэлд бүхээг 15 000 фут-аас хэтрэхгүй, аюулгүйн хавхлага ба сөрөг Δp-ийн хавхлага заавал.</i>`);
  }
  function newFlight() { ph = 0; pt = 0; t = 0; h = DEP; M = 0; N2 = 58; pc = isa(DEP).p; Tc = 273.15 + 15 + num(P.dT, -40, 40, 0) * 0.5 + 8; ofv = 1; href = DEP; prefP = pc; vs = 0; hcPrev = DEP; iso = false; leak2 = false; ovh = [0, 0]; ovhF = [false, false]; Tz = 25;
    for (const k in warnF) delete warnF[k]; maxCab = DEP; maxDp = 0; maxUp = 0; maxDn = 0; tdDp = null; leakErr = 0; emerT = null; cabT = null; histT = -99; hist.length = 0; score = null; X.plotClear(); B = sys();
    for (let i = 0; i < 600; i++) press(0.05); vs = 0; hcPrev = pAlt(pc); } // газрын тогтвортой төлөв (OFV бүрэн нээлттэй)

  const I = {
    title: "Bleed агаар, агаарын циклийн машин ба бүхээгийн даралтжуулалт (ATA 36/21)",
    goal: "Хөдөлгүүрийн компрессорын <b>IP/HP порт</b>-оос авах bleed агаарын даралт, температурыг нислэгийн үе бүрт тодорхойлж PRSOV, урьдчилсан хөргөгчийн ажиллагааг шалгах; <b>агаарын циклийн машин</b>-ы (урвуу Брайтон) станцын T, p-г тэнхлэгийн чадлын тэнцвэрээс тооцоолох; <b>бүхээгийн массын баланс</b> ба outflow хавхлагын удирдлагаар бүхээгийн өндөр, Δp, босоо хурдыг хуваарийн дагуу барих; алдагдал, хэт халалт, багц/OFV-ийн гэмтэл, буруу LFE-д зөв хариу үйлдэл хийх.",
    kit: ["Турбофаны зүсэлт: IP (5-р шат) ба HP (9-р шат) порт, HP хавхлага, PRSOV", "Урьдчилсан хөргөгч, сэнсний агаарын хавхлага (FAV), LDL утас", "Агаар бэлтгэх багц: PHX, MHX, ACM (сэнс–компрессор–турбин), ram агаарын суваг", "Холих камер, бүхээгийн хэсэг (V ≈ 140 м³), outflow ба аюулгүйн хавхлага", "ECAM BLEED ба CAB PRESS дэлгэц (сургалтын)"],
    theory: "<p><b>Bleed:</b> T<sub>t2</sub> = T(1 + 0.2M²), p<sub>t2</sub> = p(1 + 0.2M²)<sup>3.5</sup>; портын T = T<sub>t2</sub>[1 + (π<sup>0.286</sup> − 1)/η<sub>c</sub>] (энд хөдөлгүүрийн циклийг давтахгүй — порт бүрийн π-г N2-оос сургалтын шугамаар авсан). IP даралт хүрэлцэхгүй (сул ажиллагаа, бууралт) үед HP хавхлага нээгдэнэ. PRSOV — ≈ 45 psig; урьдчилсан хөргөгч сэнсний агаараар 200 °C; > 257 °C 5 с → OVHT, хавхлага хаагдана. Сувгийн алдагдлыг LDL (> 124 °C) илрүүлж тусгаарлана.</p>" +
      "<p><b>Агаарын циклийн машин (bootstrap):</b> 1→2 PHX: T₂ = T₁ − ε<sub>P</sub>(T₁ − T<sub>ram</sub>); 2→3 компрессор: T₃ = T₂[1 + (π<sub>c</sub><sup>0.286</sup> − 1)/η<sub>c</sub>]; 3→4 MHX; 4→5 турбин: T₅ = T₄[1 − η<sub>t</sub>(1 − (p₅/p₄)<sup>0.286</sup>)]. Нэг тэнхлэг: c<sub>p</sub>(T₄ − T₅)(1 − f<sub>сэнс</sub>) = c<sub>p</sub>(T₃ − T₂) → π<sub>c</sub>. Ram хаалга ε-г өөрчилж гаралтын T-г зорилтод барина (дээд хөргөлт / bypass).</p>" +
      "<p><b>Бүхээгийн даралт:</b> m = pV/(RT) → <b>dp/dt = (RT/V)(ṁ<sub>багц</sub> − ṁ<sub>OFV</sub> − ṁ<sub>алдагдал</sub> − ṁ<sub>аюулгүй</sub>)</b>; ṁ = C<sub>d</sub>A·p<sub>u</sub>Ψ(r)/√(RT), r ≤ 0.528-д choked (Ψ = 0.685). CPC: бүхээгийн өндрийн хуваарь (авиралтад хөөрөх буудлаас, бууралтад LFE рүү шугаман), хурдны хязгаар (↑/↓), Δp ≤ 8.06 psi; аюулгүйн хавхлага 8.6 psi, сөрөг Δp −0.5 psi. ISA: p = 101325(1 − 2.2558·10⁻⁵h)<sup>5.256</sup>.</p>" +
      "<p><b>Шаардлага:</b> CS-25.841 — хэвийн үед бүхээг ≤ 8000 фут; CS-25.831 — агаар зорчигч бүрт ≥ 0.25 кг/мин; 9550 фут-аас дээш CAB ALT анхааруулга (сургалтын), 14 000 фут-д маск. Бүх тоо — сургалтын утга.</p>",
    safety: "Bleed суваг 200–250 °C, 3 бар хүртэл — засварын өмнө хөдөлгүүр/APU-г зогсоож, bleed хавхлагыг хааж түгжинэ (lockout), хөргөсний дараа л задална. Даралтжуулсан онгоцны хаалгыг Δp = 0 болохоос өмнө бүү нээ (хаалга хүчтэй түлхэгдэнэ); газрын даралтын сорил (pressure check) хийхэд бүхээгт хүнгүй, хэмжигчтэй, аюулгүйн хавхлагыг шалгасан байна. Ram агаарын оролт, OFV-ийн ойр гараа бүү хий; APU/хөдөлгүүр ажиллахад сорох, гаргах бүсээс зайлсхий.",
    steps: ["Нислэг эхлүүлж үе бүрт IP/HP порт, PRSOV, урьдчилсан хөргөгчийн T, p-г ажиглах", "ACM-ийн станцын T, p-г бүртгэж тэнхлэгийн чадлын тэнцвэрийг шалгах", "Бүхээгийн өндрийн хуваарь, хурдны хязгаар, Δp-ийн хязгаарыг тавьж авиралт/аялал/бууралтыг ажиглах", "Гэмтэл оруулж (алдагдал, OVHT, багц, OFV, лац) ECAM журмаар хариулах", "LFE-г буруу оруулсны газардах Δp-ийг тайлбарлах", "Нислэгийн дүгнэлт (оноо) гаргах"],
    params: [
      { k: "fl", n: "Аялалын өндөр (FL)", min: 150, max: 410, step: 10, v: 350 },
      { k: "dest", n: "Очих буудал", opts: Object.keys(DEST).map((k) => [k, DEST[k].n]), v: "pek" },
      { k: "lfe", n: "LDG ELEV (CPC-д оруулсан)", opts: [["auto", "FMS-ээс автомат (зөв)"], ["0", "0 м"], ["1300", "1300 м"], ["2000", "2000 м"]], v: "auto" },
      { k: "rup", n: "Бүхээгийн авиралтын хязгаар", u: "фут/мин", min: 300, max: 1000, step: 50, v: 500 },
      { k: "rdn", n: "Бүхээгийн бууралтын хязгаар", u: "фут/мин", min: 200, max: 750, step: 25, v: 350 },
      { k: "cmax", n: "Аялалын бүхээгийн дээд өндөр", u: "фут", min: 5000, max: 8000, step: 250, v: 8000 },
      { k: "b1", n: "ENG 1 BLEED", bool: true, v: true }, { k: "b2", n: "ENG 2 BLEED", bool: true, v: true }, { k: "apu", n: "APU BLEED", bool: true, v: false },
      { k: "xb", n: "X-BLEED", opts: [["auto", "AUTO"], ["open", "OPEN"], ["shut", "SHUT"]], v: "auto" },
      { k: "packs", n: "PACK", opts: [["12", "PACK 1 + 2"], ["1", "Зөвхөн PACK 1"], ["2", "Зөвхөн PACK 2"], ["0", "Хоёулаа OFF"]], v: "12" },
      { k: "flow", n: "PACK FLOW", opts: [["lo", "LO (80 %)"], ["norm", "NORM"], ["hi", "HI (120 %)"]], v: "norm" },
      { k: "fail", n: "Гэмтэл", opts: [["none", "Байхгүй"], ["leak", "Зүүн далавчны сувгийн алдагдал"], ["fav", "ENG 1 FAV хаалттай гацсан"], ["pack1", "PACK 1 гэмтэл"], ["ofv", "OFV гацсан"], ["seal", "Хаалганы лацны алдагдал"]], v: "none" },
      { k: "man", n: "CAB PRESS MAN (гар горим)", bool: true, v: false }, { k: "ofv", n: "OFV гар командаар", u: "%", min: 0, max: 100, step: 1, v: 30 },
      { k: "dT", n: "ISA-аас хазайлт", u: "°C", min: -30, max: 30, step: 1, v: 10 }, { k: "tset", n: "Бүхээгийн T зорилт", u: "°C", min: 18, max: 30, step: 1, v: 24 },
      { k: "ts", n: "Хугацааны хурдасгал", u: "×", min: 1, max: 60, step: 1, v: 20 },
      { k: "cv", n: "График", opts: [["alt", "Онгоц ба бүхээгийн өндөр"], ["dp", "Δp ба бүхээгийн V/S"], ["acm", "ACM станцын T"]], v: "alt" },
    ],
    actions: [{ k: "fly", n: "Нислэг эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх (ACM станц)", icon: "rec" }, { k: "emer", n: "Аваарын бууралт", icon: "drop" }, { k: "eval", n: "Дүгнэх", icon: "check" }],
    chart: { x: "t, мин", y: "Өндөр, фут", series: [{ n: "Онгоц", c: "#2563eb" }, { n: "Бүхээг", c: "#dc2626" }] },
    cols: ["t, мин", "Үе", "Онгоц, фут", "Бүхээг, фут", "Δp, psi", "V/S, фут/мин", "ṁ, кг/с", "T багц, °C", "T бүхээг, °C"],
    view: { pos: [0.4, 8.6, 16.8], target: [0.4, 2.2, -0.8] },
    reset() { run = false; newFlight(); X.result(null); X.act("fly", { n: "Нислэг эхлүүлэх", on: false }); setChart(); draw(); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "fail") { iso = false; leak2 = false; ovhF = [false, false]; ovh = [0, 0]; Tz = 25; if (P.fail !== "none") X.step(3); }
      if (k === "lfe" || k === "dest") X.step(4); if (k === "rup" || k === "rdn" || k === "cmax") X.step(2);
      B = sys(); draw();
    },
    onAction(k) {
      if (k === "fly") { if (ph === 7) { newFlight(); setChart(); } run = !run; X.act("fly", { n: run ? "Нислэгийг түр зогсоох" : "Нислэг үргэлжлүүлэх", on: run }); X.step(0); }
      else if (k === "rec") { if (!B) B = sys(); rec(); if (P.cv === "acm") setChart(); }
      else if (k === "emer") { if (gnd()) { X.note("Газар байна — аваарын бууралт хамааралгүй"); return; } if (ph === 8) return; emerT = t; next(8); run = true; X.act("fly", { n: "Нислэгийг түр зогсоох", on: true }); X.note("Аваарын бууралт: 6000 фут/мин-ээр 10 000 фут (эсвэл MORA) хүртэл, маск зүүнэ", true); X.step(3); }
      else if (k === "eval") eval_(false);
    },
    tick(dt) { stepAll(dt); vis(dt); if (gt(dt)) { draw(); if (P.cv === "acm") setChart(); } },
    read() {
      if (!B) return []; const e = B.eng[0], p = B.pk[0] || B.pk[1];
      return [["Үе", PH[ph]], ["Онгоцны өндөр / M", `${nf(h * FT, 0)} фут / ${nf(M, 2)}`], ["Орчин p / T", `${nf(B.pa / 1000, 1)} кПа / ${nf(B.Ta - 273.15, 0)} °C`], ["ENG 1 порт", `${e.hp ? "HP" : "IP"} ${nf(e.sp / 1e5, 2)} бар, ${nf(e.sT - 273.15, 0)} °C`],
        ["Суваг L / R", `${nf(B.duct[0].p / 1e5, 2)} / ${nf(B.duct[1].p / 1e5, 2)} бар`], ["Урьдчилсан хөргөгч", `${nf(B.duct[0].T - 273.15, 0)} °C`], ["Багцын урсгал", nf(B.mt, 2), "кг/с"], ["Багцын гаралт T₅", p ? nf(p.T5 - 273.15, 1) : "—", "°C"],
        ["Бүхээгийн өндөр", nf(pAlt(pc) * FT, 0), "фут"], ["Δp", nf((pc - B.pa) / PSI, 2), "psi"], ["Бүхээгийн V/S", nf(vs, 0), "фут/мин"], ["OFV", nf(ofv * 100, 0), "%"], ["Бүхээгийн T", nf(Tc - 273.15, 1), "°C"]];
    },
    busy: () => run,
    snap: () => ({ run, ph, pt, t, h, M, N2, pc, Tc, ofv, href, vs, iso, leak2, ovhF, Tz, warnF: Object.keys(warnF), maxCab, maxDp, maxUp, maxDn, tdDp, leakErr, emerT, cabT, score, hist: hist.slice(-200).map((r) => r.map((v) => +v.toFixed(3))) }),
    load(s) {
      if (!s || typeof s !== "object") return; run = !!s.run; ph = num(s.ph, 0, 9, 0) | 0; pt = num(s.pt, 0, 1e5, 0); t = num(s.t, 0, 1e6, 0); h = num(s.h, -400, 13000, DEP); M = num(s.M, 0, 0.9, 0); N2 = num(s.N2, 0, 110, 58);
      pc = num(s.pc, 5000, 110000, isa(h).p); Tc = num(s.Tc, 250, 330, 297); ofv = num(s.ofv, 0, 1, 1); href = num(s.href, -400, 13000, DEP); prefP = isa(href).p; vs = num(s.vs, -2e4, 2e4, 0); hcPrev = pAlt(pc);
      iso = !!s.iso; leak2 = !!s.leak2; ovhF = Array.isArray(s.ovhF) ? [!!s.ovhF[0], !!s.ovhF[1]] : [false, false]; Tz = num(s.Tz, -50, 400, 25);
      for (const k in warnF) delete warnF[k]; if (Array.isArray(s.warnF)) s.warnF.slice(0, 10).forEach((k) => { if (["cab", "mask", "sv"].includes(k)) warnF[k] = true; });
      maxCab = num(s.maxCab, -400, 13000, DEP); maxDp = num(s.maxDp, -5, 20, 0); maxUp = num(s.maxUp, 0, 1e5, 0); maxDn = num(s.maxDn, 0, 1e5, 0); tdDp = s.tdDp == null ? null : num(s.tdDp, -20, 20, 0);
      leakErr = num(s.leakErr, 0, 100, 0) | 0; emerT = s.emerT == null ? null : num(s.emerT, 0, 1e6, 0); cabT = s.cabT == null ? null : num(s.cabT, 0, 1e6, 0); score = s.score == null ? null : num(s.score, 0, 100, 0);
      hist.length = 0; if (Array.isArray(s.hist)) s.hist.slice(-200).forEach((r) => { if (Array.isArray(r) && r.length >= 5) hist.push([0, 1, 2, 3, 4].map((j) => fin(+r[j]))); }); histT = hist.length ? hist[hist.length - 1][0] * 60 : -99;
      X.act("fly", { n: run ? "Нислэгийг түр зогсоох" : ph === 7 ? "Шинэ нислэг" : "Нислэг үргэлжлүүлэх", on: run }); B = sys(); setChart(); draw();
    },
    dispose() { PT.mat.map?.dispose(); },
  };
  B = sys();
  return I;
};

/* ======================= fuel — Түлшний систем, crossfeed, CG (ATA 28) ======================= */
// сав (сургалтын, A320 төрлийн ерөнхий): s0..s1 — далавчны дагуу (м, тэнхлэгээс), H/D — өндөр/гүн (язгуур, үзүүр, м), cap — багтаамж (кг @ 0.785), xr — язгуурын станц (м)
const FTK = [
  { k: "LO", n: "Зүүн гадна", sd: -1, s0: 10.0, s1: 12.6, H: [0.44, 0.36], D: [1.35, 1.1], cap: 690, xr: 17.4, pr: [0.3, 0.75], mli: [0.2, 0.7] },
  { k: "LI", n: "Зүүн дотор", sd: -1, s0: 2.1, s1: 10.0, H: [0.78, 0.44], D: [2.3, 1.35], cap: 5500, xr: 17.4, pr: [0.06, 0.2, 0.38, 0.56, 0.74, 0.92], mli: [0.15, 0.45, 0.8] },
  { k: "C", n: "Төвийн", sd: 0, s0: -2.1, s1: 2.1, H: [1.1, 1.1], D: [2.4, 2.4], cap: 6500, xr: 16.3, pr: [0.15, 0.4, 0.6, 0.85], mli: [0.5] },
  { k: "RI", n: "Баруун дотор", sd: 1, s0: 2.1, s1: 10.0, H: [0.78, 0.44], D: [2.3, 1.35], cap: 5500, xr: 17.4, pr: [0.06, 0.2, 0.38, 0.56, 0.74, 0.92], mli: [0.15, 0.45, 0.8] },
  { k: "RO", n: "Баруун гадна", sd: 1, s0: 10.0, s1: 12.6, H: [0.44, 0.36], D: [1.35, 1.1], cap: 690, xr: 17.4, pr: [0.3, 0.75], mli: [0.2, 0.7] },
];
const FK = { dih: 5 * D2R, sw: 25 * D2R, mac: 4.19, lemac: 17.1, kp: 0.6 / 3600, pW: 1.6, pC: 2.2, Kcm: 0.3309, imb: 1500, xfer: 750, ceilA: 15000, ceilD: 30000, deaer: 1800, ofuel: 0.785 };
// насос: tank — сав, man — коллектор (0 зүүн → ENG 1, 1 баруун → ENG 2), p0 — тэг урсгалын даралт (бар) — төвийн насос өндөр (override)
const FPU = [{ k: "L1", n: "L TK PUMP 1", tank: 1, man: 0, p0: FK.pW }, { k: "L2", n: "L TK PUMP 2", tank: 1, man: 0, p0: FK.pW }, { k: "CL", n: "CTR TK PUMP L", tank: 2, man: 0, p0: FK.pC },
  { k: "CR", n: "CTR TK PUMP R", tank: 2, man: 1, p0: FK.pC }, { k: "R1", n: "R TK PUMP 1", tank: 3, man: 1, p0: FK.pW }, { k: "R2", n: "R TK PUMP 2", tank: 3, man: 1, p0: FK.pW }];
const FSC = {
  norm: { n: "Хэвийн аялал (FL350)", load: 14000 }, e1: { n: "ENG 1 зогссон — тэнцвэржүүлэх", e1: false, load: 11000 }, lp: { n: "Зүүн далавчны 2 насос гэмтэл (suction)", fail: ["L1", "L2"], ts: 3, load: 9000 },
  ctr: { n: "Төвийн савны насос гэмтэл", fail: ["CL", "CR"], load: 16000 }, leak: { n: "ENG 1-ийн шугамын түлш алдагдал", leak: true, load: 11000 }, gau: { n: "Хэмжүүрийн компенсатор гэмтэл, ТС-1 −35 °C", comp: false, ft: "ts1", T: -35, load: 11000 },
};
const FTYPE = { jet: { n: "Jet A-1 (ρ₁₅ = 0.804)", r15: 0.804 }, ts1: { n: "ТС-1 (ρ₁₅ = 0.785)", r15: 0.785 } };
// хүснэгт: түвшин y (м, язгуурын ёроолоос) → V (л) ба Σ V·x (л·м), Σ V·y_lat
function tankTab(tk) {
  const N = 48, wing = tk.sd !== 0, L = tk.s1 - tk.s0, zb = (s) => wing ? (s - tk.s0) * Math.tan(FK.dih) : 0, Hs = (s) => lerp(tk.H[0], tk.H[1], (s - tk.s0) / L), Ds = (s) => lerp(tk.D[0], tk.D[1], (s - tk.s0) / L);
  const xs = (s) => wing ? tk.xr + (Math.abs(s) - 2.1) * Math.tan(FK.sw) : tk.xr;
  let ymax = 0; for (let i = 0; i <= N; i++) { const s = tk.s0 + L * i / N; ymax = Math.max(ymax, zb(s) + Hs(s)); }
  const NY = 80, Y = new Float64Array(NY + 1), V = new Float64Array(NY + 1), MX = new Float64Array(NY + 1), MY = new Float64Array(NY + 1);
  for (let j = 0; j <= NY; j++) { const y = ymax * j / NY; let v = 0, mx = 0, my = 0;
    for (let i = 0; i < N; i++) { const s = tk.s0 + L * (i + 0.5) / N, w = clamp(y - zb(s), 0, Hs(s)), dv = Ds(s) * w * L / N; v += dv; mx += dv * xs(s); my += dv * s * (wing ? tk.sd : 1); }
    Y[j] = y; V[j] = v; MX[j] = mx; MY[j] = my; }
  const k = tk.cap / FK.ofuel / 1000 / V[NY]; for (let j = 0; j <= NY; j++) { V[j] *= k * 1000; MX[j] *= k * 1000; MY[j] *= k * 1000; } // → л
  const at = (arr, y) => { const f = clamp(y / ymax, 0, 1) * NY, j = Math.min(NY - 1, Math.floor(f)); return lerp(arr[j], arr[j + 1], f - j); };
  const yOf = (v) => { if (v <= 0) return 0; if (v >= V[NY]) return ymax; let a = 0, b = NY; while (b - a > 1) { const m = (a + b) >> 1; if (V[m] < v) a = m; else b = m; } return lerp(Y[a], Y[b], (v - V[a]) / Math.max(1e-9, V[b] - V[a])); };
  return { ymax, Vmax: V[NY], zb, Hs, Ds, xs, yOf, V: (y) => at(V, y), MX: (y) => at(MX, y), MY: (y) => at(MY, y) };
}
const rhoT = (r15, Tc) => r15 * (1 - 0.00095 * (Tc - 15));            // кг/л (сургалтын тэлэлт)
const epsR = (r) => (1 + 2 * FK.Kcm * r) / (1 - FK.Kcm * r);            // Клаузиус–Моссотти: (ε − 1)/(ε + 2) = K·ρ
const ENV = { fwd: [[17, 40], [17, 62], [23, 77]], aft: [[38, 40], [39.5, 70], [37, 77]] }; // % MAC – масс (т), сургалтын хүрээ
const envAt = (pts, m) => { if (m <= pts[0][1]) return pts[0][0]; for (let i = 1; i < pts.length; i++) if (m <= pts[i][1]) return lerp(pts[i - 1][0], pts[i][0], (m - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1])); return pts[pts.length - 1][0]; };

MD.fuel = (X) => {
  const P = X.p, TB = FTK.map(tankTab), KS = 0.4, AY = 1.7;
  let seed = newSeed(), RN = rng(seed), run = false, t = 0, m = FTK.map(() => 0), fu = [0, 0], fob0 = 0, sc = "norm", fail = new Set(), leak = false, comp = true;
  let tr = [false, false], deaer = 0, starve = [0, 0], fo = [false, false], q = FPU.map(() => 0), pm = [0, 0], suct = [0, 0], short = [0, 0], plotT = -99, maxImb = 0, cgOut = false, xfLeak = false, ctrOff = false, score = null;
  const hist = [], gt = gate(6);
  const rho = () => rhoT((FTYPE[P.ft] || FTYPE.jet).r15, num(P.T, -50, 50, 15)), ck = (i) => TB[i].Vmax * rho(); // багтаамж (кг) — эзлэхүүнээр хязгаарлагдана
  function load(tot) { // цэнэглэх дараалал: гадна → дотор → төвийн
    let r = clamp(tot, 0, FTK.reduce((a, k, i) => a + ck(i), 0));
    m = [0, 0, 0, 0, 0]; const put = (idx, cap) => { const v = Math.min(r / idx.length, cap); idx.forEach((j) => (m[j] = v)); r -= v * idx.length; };
    put([0, 4], ck(0)); put([1, 3], ck(1)); put([2], ck(2)); fob0 = m.reduce((a, b) => a + b, 0); fu = [0, 0];
  }
  function preset(k) {
    sc = Object.hasOwn(FSC, k) ? k : "norm"; const c = FSC[sc]; fail = new Set(c.fail || []); leak = !!c.leak; I._iw = false;
    const v = { e1: c.e1 ?? true, e2: true, xf: false, L1: true, L2: true, CL: true, CR: true, R1: true, R2: true, comp: c.comp ?? true, ft: c.ft || "jet", T: c.T ?? -20, ts: c.ts || 60, load: c.load || 14000 };
    for (const kk in v) X.setParam(kk, v[kk]);
    run = false; t = 0; tr = [false, false]; deaer = 0; starve = [0, 0]; fo = [false, false]; maxImb = 0; cgOut = false; xfLeak = false; ctrOff = false; score = null; hist.length = 0; plotT = -99;
    load(num(P.load, 3000, 18880, 14000)); X.plotClear(); X.act("run", { n: "Зарцуулалт эхлүүлэх", on: false }); flowSolve(); setChart(); draw();
  }
  /* ---- коллектор: зэрэгцээ насос + буцах хавхлага → Σ Q_i(p) = D (хоёр хуваалт) ---- */
  const fac = (i) => { const tk = FPU[i].tank, mm = m[tk]; return FPU[i].tank === 2 ? clamp(mm / 80, 0, 1) : clamp(mm / 40, 0, 1); };
  const pOn = (i) => !!P[FPU[i].k] && !fail.has(FPU[i].k) && !(FPU[i].tank === 2 && ctrOff);
  const Qp = (i, p) => { const f = fac(i), p0 = FPU[i].p0 * f; return p < p0 ? f * Math.sqrt((p0 - p) / FK.kp) : 0; };
  function solve(ids, D) {
    if (D <= 0) return { p: Math.max(0, ...ids.map((i) => FPU[i].p0 * fac(i))), sh: 0 };
    const f = (p) => ids.reduce((a, i) => a + Qp(i, p), 0);
    if (f(0) < D) return { p: 0, sh: D - f(0) };
    let a = 0, b = 3; for (let k = 0; k < 40; k++) { const c = (a + b) / 2; if (f(c) > D) a = c; else b = c; } return { p: (a + b) / 2, sh: 0 };
  }
  const ffL = (i) => (i ? P.e2 && !fo[1] : P.e1 && !fo[0]) ? num(P.ff, 400, 3500, 1300) / (rho() * 60) : 0;   // л/мин
  function flowSolve() {
    const D = [ffL(0), ffL(1)], lk = leak && P.e1 && !fo[0] ? 1000 / (rho() * 60) : 0; D[0] += lk;
    q = FPU.map(() => 0); suct = [0, 0]; short = [0, 0];
    const grp = P.xf ? [[0, 1]] : [[0], [1]];
    for (const g of grp) {
      const ids = FPU.map((_, i) => i).filter((i) => pOn(i) && g.includes(FPU[i].man)), Dg = g.reduce((a, j) => a + D[j], 0), r = solve(ids, Dg);
      ids.forEach((i) => (q[i] = Qp(i, r.p))); g.forEach((j) => (pm[j] = r.p));
      if (r.sh > 0) { // насосоор хүрэлцэхгүй — хөдөлгүүрийн насос өөрийн дотор савнаас сорно (suction feed)
        const ceil = deaer >= FK.deaer ? FK.ceilD : FK.ceilA, alt = num(P.alt, 0, 41000, 35000);
        g.forEach((j) => { const need = r.sh * (Dg > 0 ? D[j] / Dg : 0), tk = j ? 3 : 1; if (alt <= ceil && m[tk] > 30) suct[j] = need; else short[j] = need; });
      }
    }
    return D;
  }
  function step(h) {
    const D = flowSolve(), r = rho();
    FPU.forEach((p, i) => { m[p.tank] = Math.max(0, m[p.tank] - q[i] * r / 60 * h); });
    m[1] = Math.max(0, m[1] - suct[0] * r / 60 * h); m[3] = Math.max(0, m[3] - suct[1] * r / 60 * h);
    for (let j = 0; j < 2; j++) { fu[j] += ffL(j) * (1 - (short[j] > 0 ? clamp(short[j] / Math.max(1e-6, D[j]), 0, 1) : 0)) * r / 60 * h; // FU — урсгал хэмжигчээр (алдагдал орохгүй)
      if (short[j] > 0.2 * Math.max(D[j], 1e-6) && ffL(j) > 0) { starve[j] += h; if (starve[j] > 45 && !fo[j]) { fo[j] = true; X.note(`ENG ${j + 1} FLAMEOUT — түлшний өлсгөлөн (suction feed-ийн өндрийн хязгаар ${deaer >= FK.deaer ? "30 000" : "15 000"} фут-аас дээш)`, true); } } else starve[j] = Math.max(0, starve[j] - h); }
    // outer → inner шилжүүлэг (дотор сав 750 кг хүрэхэд хавхлага нээгдэж түгжигдэнэ)
    [[0, 1], [4, 3]].forEach(([o, i], k) => { if (m[i] < FK.xfer && !tr[k]) { tr[k] = true; X.note(`${k ? "R" : "L"} OUTER TK XFR — гадна савны түлш дотор сав руу таталцлаар`); } if (tr[k] && m[o] > 0) { const d = Math.min(m[o], 25 / 60 * h, Math.max(0, ck(i) - m[i])); m[o] -= d; m[i] += d; } });
    if (m[2] < 1 && (P.CL || P.CR) && !ctrOff) { ctrOff = true; X.note("CTR TK PUMPS — төвийн сав хоосорч насос автоматаар зогсов"); }
    if (num(P.alt, 0, 41000, 35000) > FK.ceilA) deaer += h; t += h;
  }
  /* ---- CG, тэнцвэр, хэмжүүр ---- */
  function cg() {
    const r = rho(), zfw = num(P.zfw, 45, 62, 58) * 1000, xz = FK.lemac + num(P.zcg, 18, 38, 27) / 100 * FK.mac; let M = zfw, Mx = zfw * xz, My = 0;
    FTK.forEach((tk, i) => { const v = m[i] / r, y = TB[i].yOf(v), V = TB[i].V(y); if (V > 1e-6) { Mx += m[i] * TB[i].MX(y) / V; My += m[i] * TB[i].MY(y) / V; } M += m[i]; });
    const x = Mx / M; return { M, x, pc: (x - FK.lemac) / FK.mac * 100, My, roll: My * 9.81 / 1000 };
  }
  const imb = () => (m[0] + m[1]) - (m[3] + m[4]);
  function gauge(i) { // багтаамжийн хэмжүүр: датчик бүрийн C = C₀[1 + (ε − 1)·w/H] → w → y → V → m
    const tk = FTK[i], T0 = TB[i], r = rho(), eT = epsR(r), y = T0.yOf(m[i] / r), L = tk.s1 - tk.s0, eU = comp ? eT : 2.08, rU = comp ? r : 0.785, out = [];
    let ys = 0, n = 0, full = 0;
    for (const f of tk.pr) { const s = tk.s0 + L * f, H = T0.Hs(s), zb = T0.zb(s), w = clamp(y - zb, 0, H), C0 = 35 * H / 0.6, C = C0 * (1 + (eT - 1) * w / H), we = (C - C0) * H / (C0 * (eU - 1));
      out.push({ s, C, w, we }); if (we > 0.005 && we < H - 0.005) { ys += zb + we; n++; } else if (we >= H - 0.005) full = Math.max(full, zb + Math.min(we, H)); }
    const ye = n ? ys / n : full, me = T0.V(clamp(ye, 0, T0.ymax)) * rU;
    return { probes: out, me, eT, eU, rU, y, ye };
  }
  /* ---- 3D ---- */
  const W = (s, yv, x) => [s * KS, AY + yv * KS, (x - 17.5) * KS];       // (дэлгэц: зүүн −x, хамар −z)
  function loft(tk, T0, inset = 0) { // савны призм
    const N = 12, L = tk.s1 - tk.s0, st = [];
    for (let i = 0; i <= N; i++) { const s = tk.s0 + L * i / N, sx = tk.sd ? tk.sd * s : s, H = T0.Hs(s) - inset * 2, D = T0.Ds(s) - inset * 2, zb = T0.zb(s) + inset, xc = T0.xs(s) + 0.6;
      st.push([W(sx, zb - 0.3, xc - D / 2), W(sx, zb - 0.3 + H, xc - D / 2), W(sx, zb - 0.3 + H, xc + D / 2), W(sx, zb - 0.3, xc + D / 2)]); }
    const pos = [], add = (a) => pos.push(a[0], a[1], a[2]);
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = st[i][j], b = st[i][(j + 1) % 4], c = st[i + 1][j], d = st[i + 1][(j + 1) % 4]; add(a); add(c); add(b); add(b); add(c); add(d); }
    for (const S of [st[0], st[N]]) { add(S[0]); add(S[1]); add(S[2]); add(S[0]); add(S[2]); add(S[3]); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  const shellM = own(X, "#94a3b8", { op: 0.16, side: true }), planes = FTK.map(() => new T.Plane(new T.Vector3(0, -1, 0), 0));
  const fuelM = FTK.map((_, i) => { const mm = own(X, "#38bdf8", { op: 0.62, side: true, r: 0.25 }); mm.clippingPlanes = [planes[i]]; return mm; });
  FTK.forEach((tk, i) => { const sh = new T.Mesh(loft(tk, TB[i]), shellM); sh.renderOrder = 1; X.add(sh); const fl = new T.Mesh(loft(tk, TB[i], 0.02), fuelM[i]); fl.renderOrder = 2; X.add(fl);
    X.tag(sh, `${tk.n} сав — ${tk.cap} кг (@ 0.785), датчик ${tk.pr.length}`); X.tag(fl, `${tk.n} савны түлш`); });
  const fus = new T.Mesh(cylG(0.78, 11.5, 28, "z"), own(X, "#cbd5e1", { op: 0.14, side: true })); fus.renderOrder = 1; X.add(fus, 0, AY + 0.25, 0.4);
  const wingSk = new T.Mesh(mergeG([-1, 1].map((sd) => { const pts = [[2.1, 16.6], [12.8, 16.6 + 10.7 * Math.tan(FK.sw)], [12.8, 18.9 + 10.7 * Math.tan(FK.sw)], [2.1, 21.4]].map(([s, x]) => [sd * s * KS, (x - 17.5) * KS]);
    const g = plateG(pts, 0.03); return [g, M4(0, AY + 0.18, 0, 0, 0, sd * FK.dih)]; })), own(X, "#cbd5e1", { op: 0.12, side: true })); wingSk.renderOrder = 1; X.add(wingSk);
  [-1, 1].forEach((sd) => { const n = new T.Mesh(latheX([[0.05, -0.75], [0.3, -0.7], [0.33, 0.1], [0.24, 0.55], [0.08, 0.65]], 18), own(X, "#64748b", { m: 0.5, r: 0.4 })); n.rotation.y = Math.PI / 2; X.add(n, sd * 5.75 * KS, AY - 0.45, (15.6 - 17.5) * KS); X.tag(n, `ENG ${sd < 0 ? 1 : 2} — HP түлшний насос (сорох чадвартай), FF хэмжигч`); });
  const pumpM = FPU.map(() => own(X, "#22c55e", { e: "#16a34a", ei: 0.3 })), pumpG = cylG(0.1, 0.22, 14);
  const PUMPAT = [[-2.6, 17.9], [-2.6, 18.7], [-1.0, 16.5], [1.0, 16.5], [2.6, 17.9], [2.6, 18.7]];
  FPU.forEach((p, i) => { const tk = FTK[p.tank]; const mm = new T.Mesh(pumpG, pumpM[i]); X.add(mm, ...W(PUMPAT[i][0], (tk.sd ? TB[p.tank].zb(Math.abs(PUMPAT[i][0])) : 0) - 0.18, PUMPAT[i][1]));
    X.tag(mm, `${p.n} (${p.tank === 2 ? "override, p₀ = 2.2 бар" : "p₀ = 1.6 бар"}) — дарж асаах/унтраах`, () => { X.setParam(p.k, !P[p.k]); I.onParam(p.k); }); });
  const eng = [-5.75, 5.75].map((s) => W(s, -0.6, 16.3)), man = [W(-2.0, -0.45, 16.9), W(2.0, -0.45, 16.9)];
  const tL = flowTubes(X, [[W(-2.6, -0.4, 18.3), W(-3.4, -0.5, 17.4), eng[0]], [W(-2.6, -0.4, 18.3), man[0]]], "#0ea5e9", 0.05), tR = flowTubes(X, [[W(2.6, -0.4, 18.3), W(3.4, -0.5, 17.4), eng[1]], [W(2.6, -0.4, 18.3), man[1]]], "#0ea5e9", 0.05);
  const tC = flowTubes(X, [[W(-1.0, -0.45, 16.5), W(-1.5, -0.45, 16.9), man[0]], [W(1.0, -0.45, 16.5), W(1.5, -0.45, 16.9), man[1]]], "#a855f7", 0.045);
  const tX = flowTubes(X, [[man[0], W(0, -0.62, 16.9), man[1]]], "#f59e0b", 0.05);
  [tL, tR, tC, tX].forEach((o) => X.add(o.mesh)); X.tag(tX.mesh, "Crossfeed шугам ба хавхлага — хоёр коллекторыг холбоно"); X.tag(tC.mesh, "Төвийн савны насосны шугам (override)");
  const xv = new T.Mesh(cylG(0.14, 0.08, 18, "x"), own(X, "#f59e0b", { m: 0.4 })); X.add(xv, ...W(0, -0.62, 16.9)); X.tag(xv, "X FEED хавхлага — дарж нээх/хаах", () => { X.setParam("xf", !P.xf); I.onParam("xf"); });
  const cgCone = new T.Mesh(new T.ConeGeometry(0.16, 0.42, 16), own(X, "#16a34a", { e: "#16a34a", ei: 0.4 })); cgCone.rotation.x = Math.PI; X.add(cgCone, 0, AY + 1.45, 0);
  const macBar = X.box(FK.mac * KS, 0.05, 0.16, "#475569"); macBar.rotation.y = Math.PI / 2; X.add(macBar, 0, AY + 1.05, (FK.lemac + FK.mac / 2 - 17.5) * KS); X.tag(macBar, `MAC = ${FK.mac} м (LEMAC ${FK.lemac} м, сургалтын)`);
  X.tag(cgCone, "Хүндийн төв (CG) — % MAC");
  const arrM = own(X, "#dc2626", { e: "#dc2626", ei: 0.3 }), arr = new T.Group(); arr.add(new T.Mesh(cylG(0.05, 1, 10).translate(0, 0.5, 0), arrM)); const ah = new T.Mesh(new T.ConeGeometry(0.13, 0.3, 14), arrM); ah.rotation.x = Math.PI; arr.add(ah); X.add(arr, 0, 0, 0);
  const bd = board(X, 7.0, 3.2, { px: 1024, y: 2.8, bg: "#0b1220" }); X.add(bd.g, 0, 0, -6.6);
  X.label("ENG 1", [eng[0][0], eng[0][1] - 0.4, eng[0][2]]); X.label("ENG 2", [eng[1][0], eng[1][1] - 0.4, eng[1][2]]); X.label("CG", [0, AY + 1.9, 0]);
  function vis(dt) {
    const r = rho();
    FTK.forEach((tk, i) => { const y = TB[i].yOf(m[i] / r); planes[i].constant = AY + (y - 0.3 + 0.02) * KS; fuelM[i].visible = m[i] > 1; });
    FPU.forEach((p, i) => { const mm = pumpM[i], on = pOn(i), f = fail.has(p.k); mm.color.copy(f ? CO.r : !P[p.k] ? CO.s : q[i] > 1 ? CO.g : CO.a); mm.emissiveIntensity = q[i] > 1 ? 0.5 : 0; });
    const qL = q[0] + q[1] + suct[0], qR = q[4] + q[5] + suct[1], qc = q[2] + q[3];
    tL.set(qL > 0.5 ? 1 : 0.15, qL / 25); tR.set(qR > 0.5 ? 1 : 0.15, qR / 25); tC.set(qc > 0.5 ? 1 : 0.15, qc / 25); tX.set(P.xf ? 1 : 0.15, P.xf ? 0.6 : 0);
    [tL, tR, tC, tX].forEach((o) => o.tick(dt)); xv.rotation.x = P.xf ? Math.PI / 2 : 0;
    const c = cg(), ok = !cgOutNow(c); cgCone.position.z = (c.x - 17.5) * KS; cgCone.material.color.copy(ok ? CO.g : CO.r); cgCone.material.emissive.copy(ok ? CO.g : CO.r);
    const d = imb(), L = clamp(Math.abs(d) / 1500, 0.05, 2.2); arr.visible = Math.abs(d) > 50; arr.position.set((d > 0 ? -1 : 1) * 4.0, AY + 0.4 + L, 0.6); arr.scale.set(1, L, 1);
    arrM.color.copy(Math.abs(d) > FK.imb ? CO.r : CO.a); arrM.emissive.copy(Math.abs(d) > FK.imb ? CO.r : CO.a);
  }
  const CO = { g: X.col("#22c55e"), a: X.col("#f59e0b"), s: X.col("#64748b"), r: X.col("#ef4444") };
  const cgOutNow = (c) => c.pc < envAt(ENV.fwd, c.M / 1000) || c.pc > envAt(ENV.aft, c.M / 1000);
  /* ---- синоптик ---- */
  function draw() {
    const c = cg(), fob = m.reduce((a, b) => a + b, 0), G = [0, 1, 2, 3, 4].map(gauge), fqi = G.reduce((a, g) => a + g.me, 0), d = imb();
    bd.scr.set((cx, Wd, H) => {
      cx.fillStyle = "#0b1220"; cx.fillRect(0, 0, Wd, H);
      txt(cx, "FUEL — түлшний синоптик (сургалтын)", 16, 22, { f: F(19, 800), c: "#e2e8f0" }); txt(cx, `FOB (FQI) ${Math.round(fqi / 10) * 10} кг · FU ${Math.round((fu[0] + fu[1]) / 10) * 10} кг`, Wd - 16, 22, { f: F(18, 800), c: "#22c55e", a: "right" });
      // схем x ∈ [16, 696], мэдээллийн багана x ∈ [716, Wd − 16] — хоорондоо давхцахгүй
      const bx = [68, 196, 356, 516, 644], bw = [104, 136, 160, 136, 104], ix = 716, iw = Wd - 16 - ix;
      FTK.forEach((tk, i) => { const x = bx[i] - bw[i] / 2, y = 150, h = 90, f = m[i] / ck(i); cx.strokeStyle = "#94a3b8"; cx.lineWidth = 2; cx.strokeRect(x, y, bw[i], h);
        cx.fillStyle = "#0e7490"; cx.fillRect(x + 2, y + h - (h - 4) * clamp(f, 0, 1) - 2, bw[i] - 4, (h - 4) * clamp(f, 0, 1));
        txt(cx, `${Math.round(G[i].me / 10) * 10}`, x + bw[i] / 2, y + h / 2, { f: F(24, 800), c: "#ffffff", a: "center", halo: "#0b1220" }); txt(cx, tk.n, x + bw[i] / 2, y + h + 18, { f: F(16, 700), c: "#94a3b8", a: "center", mw: bw[i] + 20 }); });
      FPU.forEach((p, i) => { const x = [166, 226, 326, 386, 486, 546][i], y = 270, on = pOn(i), f = fail.has(p.k), lo = on && fac(i) < 0.5;
        rr(cx, x - 26, y, 52, 32, 5); cx.lineWidth = 3; cx.strokeStyle = f || lo ? "#f59e0b" : !P[p.k] ? "#64748b" : "#22c55e"; cx.stroke();
        txt(cx, f ? "FLT" : lo ? "LO" : !P[p.k] ? "OFF" : p.k, x, y + 16, { f: F(16, 800), c: f || lo ? "#f59e0b" : !P[p.k] ? "#94a3b8" : "#22c55e", a: "center" }); });
      cx.strokeStyle = P.xf ? "#22c55e" : "#64748b"; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(196, 340); cx.lineTo(516, 340); cx.stroke();
      txt(cx, `X FEED ${P.xf ? "НЭЭЛТТЭЙ" : "ХААЛТТАЙ"}`, 356, 362, { f: F(17, 800), c: P.xf ? "#22c55e" : "#cbd5e1", a: "center" });
      [0, 1].forEach((j) => { const x = j ? 516 : 196; txt(cx, `ENG ${j + 1} ${fo[j] ? "FLAMEOUT" : (j ? P.e2 : P.e1) ? `${Math.round(ffL(j) * rho() * 60)} кг/ц` : "OFF"}`, x, 72, { f: F(18, 800), c: fo[j] ? "#f87171" : "#e2e8f0", a: "center", mw: 300 });
        txt(cx, `${nf(pm[j], 2)} бар${suct[j] > 0 ? " · SUCTION" : ""}${short[j] > 0 ? " · ӨЛСГӨЛӨН" : ""}`, x, 98, { f: F(16, 700), c: short[j] > 0 ? "#f87171" : suct[j] > 0 ? "#fbbf24" : "#94a3b8", a: "center", mw: 300 }); });
      txt(cx, `GW ${nf(c.M / 1000, 1)} т · CG ${nf(c.pc, 1)} % MAC`, ix, 160, { f: F(18, 800), c: cgOutNow(c) ? "#f87171" : "#22c55e", a: "left", mw: iw });
      txt(cx, `Тэнцвэргүй: ${Math.round(Math.abs(d))} кг ${d > 0 ? "(зүүн хүнд)" : d < 0 ? "(баруун хүнд)" : ""}`, ix, 190, { f: F(17, 700), c: Math.abs(d) > FK.imb ? "#f87171" : "#cbd5e1", mw: iw });
      txt(cx, `Роллын момент ${nf(Math.abs(c.roll), 0)} кН·м`, ix, 218, { f: F(16, 700), c: "#94a3b8", mw: iw });
      txt(cx, `FOB + FU ${Math.round(fqi + fu[0] + fu[1])} / эхэнд ${Math.round(fob0)}`, ix, 246, { f: F(16, 700), c: fob0 - (fob + fu[0] + fu[1]) > 300 ? "#f87171" : "#94a3b8", mw: iw });
      txt(cx, `FL${Math.round(num(P.alt, 0, 41000, 35000) / 100)} · suction ≤ ${deaer >= FK.deaer ? "30 000" : "15 000"} фут`, ix, 274, { f: F(16, 700), c: "#94a3b8", mw: iw });
      txt(cx, `ε = ${nf(G[1].eT, 3)} · ρ = ${nf(rho(), 3)} кг/л`, ix, 302, { f: F(16, 700), c: comp ? "#94a3b8" : "#fbbf24", mw: iw });
      if (!comp) txt(cx, "КОМПЕНСАТОР ГЭМТЭЛ", ix, 358, { f: F(16, 800), c: "#fbbf24", mw: iw });
      const w = []; if (Math.abs(d) > FK.imb) w.push("FUEL IMBALANCE"); fo.forEach((f, j) => f && w.push(`ENG ${j + 1} FLAMEOUT`)); if (short[0] + short[1] > 0) w.push("FUEL FEED LO PR");
      FPU.forEach((p, i) => { if (fail.has(p.k) && P[p.k]) w.push(`${p.k} PUMP LO PR`); }); if (leak && fob0 - (fob + fu[0] + fu[1]) > 300) w.push("FUEL LEAK? (FOB + FU)");
      w.slice(0, 3).forEach((s, k) => txt(cx, s, 16 + k * 300, H - 22, { f: F(18, 800), c: "#f87171" }));
      txt(cx, `t = ${Math.floor(t / 3600)} ц ${String(Math.floor(t / 60) % 60).padStart(2, "0")} мин`, ix, 330, { f: F(16, 700), c: "#94a3b8", mw: iw });
    });
  }
  /* ---- график ---- */
  function setChart() {
    const cv = P.cv;
    if (cv === "qty") { chart(X, { x: "t, мин", y: "Түлш, кг", series: FTK.map((tk, i) => ({ n: tk.n, c: ["#0ea5e9", "#2563eb", "#7c3aed", "#dc2626", "#f97316"][i] })) }); FTK.forEach((_, i) => X.plotSet(i, hist.map((r) => [r[0], r[3 + i]]))); return; }
    if (cv === "imb") { chart(X, { x: "t, мин", y: "Тэнцвэргүй (зүүн − баруун), кг", series: [{ n: "Δm", c: "#dc2626" }], lines: [{ y: FK.imb, n: "+хязгаар", c: "#dc2626" }, { y: -FK.imb, n: "−хязгаар", c: "#dc2626" }] }); X.plotSet(0, hist.map((r) => [r[0], r[8]])); return; }
    chart(X, { x: "CG, % MAC", y: "Масс, т", type: "line", xr: [12, 44], series: [{ n: "Урд хязгаар", c: "#64748b" }, { n: "Ар хязгаар", c: "#64748b" }, { n: "Шатах вектор", c: "#2563eb" }] });
    X.plotSet(0, ENV.fwd.map(([a, b]) => [a, b])); X.plotSet(1, ENV.aft.map(([a, b]) => [a, b])); X.plotSet(2, hist.map((r) => [r[2], r[1]]));
  }
  function push() {
    const c = cg(), row = [t / 60, c.M / 1000, c.pc, ...m, imb()]; hist.push(row); if (hist.length > 500) hist.shift();
    if (P.cv === "qty") FTK.forEach((_, i) => X.plot(i, row[0], row[3 + i])); else if (P.cv === "imb") X.plot(0, row[0], row[8]); else X.plot(2, row[2], row[1]);
  }
  function rec() {
    const c = cg(), G = [0, 1, 2, 3, 4].map(gauge), fqi = G.reduce((a, g) => a + g.me, 0), fob = m.reduce((a, b) => a + b, 0); X.step(0);
    X.row([`${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, "0")}`, Math.round(num(P.alt, 0, 41000, 0)), Math.round(fqi), Math.round(fob), Math.round(imb()), +c.pc.toFixed(1), +(c.M / 1000).toFixed(2), Math.round((ffL(0) + ffL(1)) * rho() * 60)]);
  }
  function mli() {
    const r = rho(), rs = Math.round(r * 1000) / 1000; let tot = 0, totF = 0; const L = [];
    FTK.forEach((tk, i) => { // хэд хэдэн MLI-аас түвшин нь хүрээнд (хэсэгчлэн норсон) байгааг сонгоно
      const T0 = TB[i], y = T0.yOf(m[i] / r), g = gauge(i).me; let mm = 0, txt2 = "";
      const st = tk.mli.map((f, j) => { const s = tk.s0 + (tk.s1 - tk.s0) * f, zb = T0.zb(s), H = T0.Hs(s); return { j, zb, H, w: y - zb }; }), ok = st.find((o) => o.w > 0.005 && o.w < o.H - 0.005);
      if (ok) { const rd = Math.round(ok.w * 200) / 2; mm = T0.V(ok.zb + rd / 100) * rs; txt2 = `MLI №${ok.j + 1} ${nf(rd, 1)} см`; }
      else if (st.every((o) => o.w >= o.H - 0.005)) { mm = T0.Vmax * rs; txt2 = "бүх MLI дүүрэн (сав дүүрэн)"; } else txt2 = "хоосон";
      tot += mm; totF += g; L.push(`${tk.n}: ${txt2} → ${Math.round(mm)} кг (FQI ${Math.round(g)})`); });
    X.step(3);
    X.result(`<b>MLI (соронзон түвшний заагч) ба нягтын дээжээр шалгалт (ρ = ${nf(rs, 3)} кг/л, ${num(P.T, -50, 50, 15)} °C):</b> ${esc(L.join("; "))}. Нийт MLI ${Math.round(tot)} кг, FQI ${Math.round(totF)} кг → зөрүү <b>${sg((totF - tot) / Math.max(1, tot) * 100, 2)} %</b>. ` +
      `Багтаамжийн датчик (ε − 1)-ийг хэмждэг ба (ε − 1)/(ε + 2) = K·ρ тул ε нь нягттай бараг пропорциональ — компенсатор (ε) ба денситометр (ρ) ажиллахад алдаа ≈ 0. ${comp ? "" : "Компенсатор гэмтэлтэй үед ε = 2.08, ρ = 0.785 гэж авна: эзлэхүүний алдаа ба нягтын алдаа эсрэг тэмдэгтэй тул массын алдаа багасна (гэхдээ тэг биш)."} <i>Хүлцэл (сургалтын): ±(0.5 % + 1 % FOB).</i>`);
  }
  function fuChk() {
    const G = [0, 1, 2, 3, 4].map(gauge), fqi = G.reduce((a, g) => a + g.me, 0), d = fob0 - (fqi + fu[0] + fu[1]); X.step(4);
    X.result(`<b>FOB + FU шалгалт:</b> эхэнд ${Math.round(fob0)} кг; одоо FOB ${Math.round(fqi)} + FU ${Math.round(fu[0] + fu[1])} = ${Math.round(fqi + fu[0] + fu[1])} кг → зөрүү <b>${Math.round(d)} кг</b>. ` +
      (d > 300 ? "Зөрүү их — <b>түлшний алдагдал</b> байж болзошгүй: тэнцвэргүй байдлын өсөлт (аль талаас), хөдөлгүүрийн FF-ийг харьцуул. Журам (сургалтын): алдагдалтай үед <b>X FEED-ийг нээхгүй</b> (сайн талын түлшийг алдана); алдагдал хөдөлгүүрт бол тэр хөдөлгүүрийг зогсооно." : "Зөрүү хүлцэлд — алдагдал илрээгүй."));
  }
  function evalF() {
    let s = 100; const why = [], c = cg();
    if (maxImb > FK.imb) { s -= 25; why.push(`тэнцвэргүй ${Math.round(maxImb)} кг > ${FK.imb}`); }
    fo.forEach((f, j) => { if (f) { s -= 30; why.push(`ENG ${j + 1} flameout`); } });
    if (xfLeak) { s -= 25; why.push("алдагдалтай үед X FEED нээсэн"); } if (cgOut) { s -= 20; why.push("CG хүрээнээс гарсан"); }
    score = Math.max(0, s); X.step(5);
    X.result(`<b>Дүгнэлт (${esc(FSC[sc].n)}): ${score} оноо.</b> Хамгийн их тэнцвэргүй ${Math.round(maxImb)} кг, CG ${nf(c.pc, 1)} % MAC (${nf(c.M / 1000, 1)} т), FOB ${Math.round(m.reduce((a, b) => a + b, 0))} кг, ашиглах боломжгүй (trapped) ${Math.round((fail.has("CL") && fail.has("CR") ? m[2] : 0) + (fo[0] ? 0 : 0))} кг. ` +
      (why.length ? `Хасалт: ${esc(why.join("; "))}.` : "Бүх шалгуур хангагдсан.") + " <i>Зарчим: crossfeed-ээр хүнд талаас хоёр хөдөлгүүрийг тэжээж (хөнгөн талын насосыг унтраана) тэнцвэржүүлнэ; suction feed нь өндрийн хязгаартай; төвийн сав түрүүлж (override) зарцуулагдана.</i>");
  }

  const I = {
    title: "Түлшний систем: насос, crossfeed, тэнцвэр ба хүндийн төв (ATA 28)",
    goal: "Далавчны ба төвийн савны <b>өргөх насосны p–Q ба буцах хавхлагатай коллектор</b>-ын зарчмаар төвийн сав түрүүлж зарцуулагдахыг тогтоох; нэг хөдөлгүүрээр нисэх, насос гэмтэх, алдагдал гарах үед <b>crossfeed</b>-ээр тэнцвэржүүлж, <b>таталцлын (suction) тэжээлийн өндрийн хязгаар</b>-ыг тайлбарлах; түлш зарцуулагдахад <b>CG = Σm·x/Σm (% MAC)</b> шилжихийг хүрээтэй тулгах; багтаамжийн хэмжүүрийг MLI-ээр баталгаажуулах.",
    kit: ["Тунгалаг далавч, төвийн сав (5 сав, датчик, MLI)", "Өргөх насос 6 (далавч 2+2, төвийн 2 — override), буцах хавхлага", "Crossfeed хавхлага, коллектор, хөдөлгүүрийн HP насос (suction bypass)", "FQI: багтаамжийн датчик, компенсатор, денситометр; MLI, нягтын дээж", "FUEL синоптик, жин ба тэнцвэрийн хүрээ (сургалтын)"],
    theory: "<p><b>Коллектор:</b> насос бүр Q = √((p₀ − p)/k) (төвийн p₀ = 2.2, далавчны 1.6 бар, сургалтын); буцах хавхлагатай зэрэгцээ холболтод Σ Q<sub>i</sub>(p) = D-г хангах p тогтоно → төвийн насосны даралт өндөр тул далавчны насос урсгал өгөхгүй (<b>төвийн сав түрүүлж</b>). Crossfeed нээлттэй үед хоёр коллектор нэг болно. Насос хүрэлцэхгүй бол хөдөлгүүрийн насос өөрийн <b>дотор савнаас сорно</b> — уусмал агаар ялгарах тул өндрийн хязгаартай: 15 000 фут (аялалд 30 мин+ агааржсан бол 30 000 фут; сургалтын).</p>" +
      "<p><b>Шилжүүлэг:</b> дотор сав 750 кг хүрэхэд гадна савны хавхлага нээгдэж таталцлаар урсна (далавчийг ачааллаас хөнгөлөх тул гадна түлшийг сүүлд). <b>Тэнцвэргүй байдал</b> Δm = m<sub>зүүн</sub> − m<sub>баруун</sub> ≤ 1500 кг (сургалтын), роллын момент M = Σm·g·y.</p>" +
      "<p><b>CG:</b> x<sub>CG</sub> = (m<sub>ZFW</sub>x<sub>ZFW</sub> + Σ m<sub>i</sub>x<sub>i</sub>)/M, %MAC = (x − x<sub>LEMAC</sub>)/MAC·100; савны түлшний төв нь түвшнээс хамаарна (далавчны дихедрал 5°, сум 25° — түлш язгуурт хуримтлагдана). Төвийн сав урд байрлалтай тул түүнийг зарцуулахад CG ар тийш шилжинэ.</p>" +
      "<p><b>Багтаамжийн хэмжүүр:</b> датчик C = C₀[1 + (ε − 1)w/H]; Клаузиус–Моссотти (ε − 1)/(ε + 2) = Kρ (K ≈ 0.331 л/кг) → компенсатор ε-г, денситометр ρ-г хэмжинэ; ρ(T) = ρ₁₅[1 − 0.00095(T − 15)]. Олон датчикийн түвшнээс V(y) хүснэгтээр эзлэхүүн, m = ρV. MLI-ээр газар шалгана. Бүх тоо — сургалтын утга.</p>",
    safety: "Түлшний савны ажил — битүү орон зай (confined space): уур шатамхай, хүчилтөрөгч дутагдал — агааржуулалт, хийн хэмжүүр, ажиглагч, гал үүсгэхгүй багаж, статик цахилгааны газардуулга. Түлш цэнэглэх/шавхахад онгоц, машиныг газардуулж, гал унтраагуурыг бэлэн байлгана; MLI-г татахад түлш асгарахаас болгоомжил. ТС-1/Jet A-1 арьс цочроодог — бээлий, нүдний хамгаалалт.",
    steps: ["Хэвийн аялалд насос, коллекторын даралт, төвийн сав түрүүлж зарцуулагдахыг бүртгэх", "ENG 1 зогсоход тэнцвэргүй байдал өсөхийг ажиглаж crossfeed-ээр тэнцвэржүүлэх", "Зүүн насос гэмтэхэд suction feed-ийн өндрийн хязгаарыг шалгаж хариу үйлдэл хийх", "MLI-ээр багтаамжийн хэмжүүрийг баталгаажуулах (компенсаторын нөлөө)", "FOB + FU-ээр алдагдлыг илрүүлэх (X FEED-ийг нээхгүй)", "Шатах вектор ба CG хүрээг шалгаж дүгнэх"],
    params: [
      { k: "sc", n: "Тохиолдол (эхнээс)", opts: Object.keys(FSC).map((k) => [k, FSC[k].n]), v: "norm" },
      { k: "load", n: "Түлшний ачаа (эхэнд)", u: "кг", min: 3000, max: 18800, step: 200, v: 14000 },
      { k: "L1", n: "L TK PUMP 1", bool: true, v: true }, { k: "L2", n: "L TK PUMP 2", bool: true, v: true }, { k: "CL", n: "CTR TK PUMP L", bool: true, v: true }, { k: "CR", n: "CTR TK PUMP R", bool: true, v: true },
      { k: "R1", n: "R TK PUMP 1", bool: true, v: true }, { k: "R2", n: "R TK PUMP 2", bool: true, v: true }, { k: "xf", n: "X FEED (crossfeed) нээх", bool: true, v: false },
      { k: "e1", n: "ENG 1 ажиллана", bool: true, v: true }, { k: "e2", n: "ENG 2 ажиллана", bool: true, v: true },
      { k: "ff", n: "Түлшний зарцуулалт (хөдөлгүүр бүр)", u: "кг/ц", min: 400, max: 3500, step: 50, v: 1300 },
      { k: "alt", n: "Нислэгийн өндөр", u: "фут", min: 0, max: 39000, step: 1000, v: 35000 },
      { k: "zfw", n: "ZFW (түлшгүй масс)", u: "т", min: 45, max: 62, step: 0.5, v: 58 }, { k: "zcg", n: "ZFW CG", u: "% MAC", min: 18, max: 38, step: 0.5, v: 27 },
      { k: "ft", n: "Түлш", opts: Object.keys(FTYPE).map((k) => [k, FTYPE[k].n]), v: "jet" }, { k: "T", n: "Түлшний температур", u: "°C", min: -45, max: 45, step: 1, v: -20 },
      { k: "comp", n: "Компенсатор/денситометр ажиллана", bool: true, v: true },
      { k: "ts", n: "Хугацааны хурдасгал", u: "×", min: 1, max: 240, step: 1, v: 60 },
      { k: "cv", n: "График", opts: [["cg", "CG – масс (шатах вектор)"], ["qty", "Савны түлш – хугацаа"], ["imb", "Тэнцвэргүй байдал – хугацаа"]], v: "cg" },
    ],
    actions: [{ k: "run", n: "Зарцуулалт эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "mli", n: "MLI-ээр шалгах", icon: "check" }, { k: "fu", n: "FOB + FU шалгах", icon: "info" }, { k: "eval", n: "Дүгнэх", icon: "check" }],
    chart: { x: "CG, % MAC", y: "Масс, т", series: [{ n: "Урд хязгаар" }, { n: "Ар хязгаар" }, { n: "Шатах вектор" }] },
    cols: ["t", "Өндөр, фут", "FOB (FQI), кг", "FOB бодит, кг", "Δm (З−Б), кг", "CG, % MAC", "GW, т", "FF, кг/ц"],
    view: { pos: [0, 8.4, 11.6], target: [0, 2.4, -1.8] },
    reset() { seed = newSeed(); RN = rng(seed); comp = true; X.result(null); preset(P.sc); },
    onParam(k) {
      if (k === "sc") { preset(P.sc); X.result(null); X.note(`Тохиолдол: ${FSC[P.sc]?.n || ""}`); return; }
      if (k === "load") { load(num(P.load, 3000, 18880, 14000)); hist.length = 0; setChart(); }
      if (k === "cv") { setChart(); return; }
      if (k === "comp") comp = !!P.comp;
      if (k === "xf") { if (P.xf && leak) { xfLeak = true; X.note("Анхаар: алдагдлын үед X FEED нээх нь сайн талын түлшийг алдагдал руу урсгана!", true); } if (P.xf) X.step(1); }
      if ((k === "e1" || k === "e2") && P[k]) fo[k === "e1" ? 0 : 1] = false;
      if (k === "alt" && fo.some((f) => f)) {}
      flowSolve(); draw();
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); X.step(0); }
      else if (k === "rec") rec(); else if (k === "mli") mli(); else if (k === "fu") fuChk(); else if (k === "eval") evalF();
    },
    tick(dt) {
      comp = !!P.comp;
      if (run) { const hs = clamp(dt, 0, 0.05) * num(P.ts, 1, 240, 60), n = Math.min(240, Math.ceil(hs / 1)), h = hs / Math.max(1, n); for (let i = 0; i < n; i++) step(h);
        const c = cg(); maxImb = Math.max(maxImb, Math.abs(imb())); if (cgOutNow(c)) cgOut = true; if (Math.abs(imb()) > FK.imb && !I._iw) { I._iw = true; X.note(`FUEL IMBALANCE — ${Math.round(Math.abs(imb()))} кг > ${FK.imb} кг (сургалтын хязгаар)`, true); }
        if (sc === "lp" && (short[0] > 0 || suct[0] > 0)) X.step(2);
        if (t - plotT >= 120) { plotT = t; push(); }
        if (m.reduce((a, b) => a + b, 0) < 200) { run = false; X.act("run", { n: "Зарцуулалт эхлүүлэх", on: false }); X.note("Түлш дууслаа (сургалтын)", true); } }
      else flowSolve();
      vis(dt); if (gt(dt)) draw();
    },
    read() {
      const c = cg(), G = [0, 1, 2, 3, 4].map(gauge);
      return [["Тохиолдол", FSC[sc].n], ["Сав (З гадна/дотор · төв · Б дотор/гадна)", `${m.map((v) => Math.round(v)).join(" · ")}`, "кг"], ["FOB бодит / FQI", `${Math.round(m.reduce((a, b) => a + b, 0))} / ${Math.round(G.reduce((a, g) => a + g.me, 0))}`, "кг"],
        ["Коллектор З / Б", `${nf(pm[0], 2)} / ${nf(pm[1], 2)}`, "бар"], ["Насосны урсгал (L1 L2 CL CR R1 R2)", q.map((v) => Math.round(v)).join(" "), "л/мин"], ["Suction З / Б", `${nf(suct[0], 1)} / ${nf(suct[1], 1)}`, "л/мин"],
        ["Тэнцвэргүй Δm", Math.round(imb()), "кг"], ["Роллын момент", nf(c.roll, 0), "кН·м"], ["GW / CG", `${nf(c.M / 1000, 2)} т / ${nf(c.pc, 1)} % MAC`], ["ρ / ε", `${nf(rho(), 3)} кг/л / ${nf(epsR(rho()), 3)}`], ["FU", Math.round(fu[0] + fu[1]), "кг"], ["Хугацаа", `${Math.floor(t / 60)} мин`]];
    },
    busy: () => run,
    snap: () => ({ seed, run, t, m: m.map((v) => +v.toFixed(2)), fu, fob0, sc, fail: [...fail], leak, tr, deaer, starve, fo, maxImb, cgOut, xfLeak, ctrOff, score, hist: hist.slice(-150).map((r) => r.map((v) => +(+v).toFixed(3))) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed; run = !!s.run; t = num(s.t, 0, 1e7, 0); sc = Object.hasOwn(FSC, s.sc) ? s.sc : sc;
      if (Array.isArray(s.m)) m = FTK.map((tk, i) => num(s.m[i], 0, tk.cap * 1.06, 0));
      fu = Array.isArray(s.fu) ? [num(s.fu[0], 0, 4e4, 0), num(s.fu[1], 0, 4e4, 0)] : [0, 0]; fob0 = num(s.fob0, 0, 3e4, 0);
      fail = new Set(Array.isArray(s.fail) ? s.fail.filter((k) => FPU.some((p) => p.k === k)).slice(0, 6) : []); leak = !!s.leak;
      tr = Array.isArray(s.tr) ? [!!s.tr[0], !!s.tr[1]] : [false, false]; deaer = num(s.deaer, 0, 1e7, 0); starve = Array.isArray(s.starve) ? [num(s.starve[0], 0, 100, 0), num(s.starve[1], 0, 100, 0)] : [0, 0];
      fo = Array.isArray(s.fo) ? [!!s.fo[0], !!s.fo[1]] : [false, false]; maxImb = num(s.maxImb, 0, 2e4, 0); cgOut = !!s.cgOut; xfLeak = !!s.xfLeak; ctrOff = !!s.ctrOff; score = s.score == null ? null : num(s.score, 0, 100, 0);
      hist.length = 0; if (Array.isArray(s.hist)) s.hist.slice(-150).forEach((r) => { if (Array.isArray(r) && r.length >= 9) hist.push(r.slice(0, 9).map((v) => fin(+v))); }); plotT = hist.length ? hist[hist.length - 1][0] * 60 : -99;
      X.act("run", { n: run ? "Түр зогсоох" : "Зарцуулалт эхлүүлэх", on: run }); flowSolve(); setChart(); draw();
    },
    dispose() { planes.length = 0; },
  };
  return I;
};

/* ======================= ndt — Эргүүлэг гүйдэл (тавын нүх) ба бороскоп (HPT ир) ======================= */
// бүрээс 2024-T3: σ = 17.4 МС/м (30 % IACS), μr = 1; 1-р давхарга 1.6 мм, 2-р давхарга (давхарлагч) 1.6 мм; тавын алхам 25 мм (сургалтын)
const ND = { sig: 17.4e6, mu0: 4e-7 * Math.PI, t1: 1.6, t2: 1.6, pitch: 25, nh: 8, rh: 2.4, K: 1.6, base: 160, fa: 0.25, dd: 2.0, gw: 2.2 };
const FREQ = [1, 2, 5, 10, 20, 50, 100, 200, 500];
const delta = (fk) => 1e3 / Math.sqrt(Math.PI * fk * 1e3 * ND.mu0 * ND.sig); // мм
// гүний [z1, z2] цонхтой эх үүсвэрийн хариу: далайц = e^(−z1/δ) − e^(−z2/δ);
// фаз (lift-off-оос цагийн зүүний дагуу) = φ0 + 2·z1/δ + φd·(1 − e^(−(z2−z1)/δ)) — дээд ирмэгийн гүнд хүрэх тойргийн замын хоцрогдол 2β ба гүнзгийрэх тусам нэмэгдэх хэсэг
const PH0 = 0.45, PHD = 0.3;
const etA = (z1, z2, d) => Math.exp(-z1 / d) - Math.exp(-z2 / d);
const etP = (z1, z2, d) => PH0 + 2 * z1 / d + PHD * (1 - Math.exp(-(z2 - z1) / d));
const REFN = [[20, 0, 0.2], [50, 0, 0.5], [80, 0, 1.0], [110, 1.6, 2.6]]; // эталоны ховил: байрлал мм, z1, z2
const BLIM = {
  crack: { n: "Ирний хагарал", u: "мм (урт)", lim: [0, 0], t: "аливаа хагарал → авах" },
  burn: { n: "Үзүүрийн түлэгдэл/элэгдэл", u: "мм (гүн)", lim: [1.5, 3.0], t: "≤ 1.5 хэвийн; ≤ 3.0 давтан үзлэг (50 мөчлөг); > 3.0 авах" },
  tbc: { n: "TBC бүрхүүлийн ховхрол", u: "% талбай", lim: [20, 40], t: "≤ 20 % хэвийн; ≤ 40 % давтан үзлэг (100 мөчлөг); > 40 % авах" },
  nick: { n: "Арын ирмэгийн цохилт", u: "мм (гүн)", lim: [0.5, 0.8], t: "≤ 0.5 хэвийн; ≤ 0.8 давтан үзлэг; > 0.8 авах" },
  curl: { n: "Үзүүрийн нугаралт (curl)", u: "мм", lim: [1.0, 2.0], t: "≤ 1.0 хэвийн; ≤ 2.0 давтан үзлэг; > 2.0 авах" },
};
const VERD = { ok: "Хэвийн (serviceable)", rep: "Давтан үзлэг (интервал богиносгох)", rem: "Хөдөлгүүрийг авах (засварт)" };
const verdOf = (ty, v) => { const L = BLIM[ty].lim; return ty === "crack" ? (v > 0 ? "rem" : "ok") : v <= L[0] ? "ok" : v <= L[1] ? "rep" : "rem"; };
const BOREV = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const BOREF = "uniform sampler2D map; uniform float uT; varying vec2 vUv;\nfloat hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n" +
  "void main(){ vec2 c = vUv - 0.5; float r = length(c); vec2 uv = 0.5 + c * (0.86 + 0.5 * r * r); vec3 col = texture2D(map, clamp(uv, 0.0, 1.0)).rgb;\n" +
  " col *= 1.2 - 1.6 * r * r; col += (hs(floor(vUv * 360.0) + uT) - 0.5) * 0.06; float m = smoothstep(0.5, 0.485, r); float ring = smoothstep(0.47, 0.5, r) * m;\n gl_FragColor = vec4(mix(col, vec3(0.02), ring * 0.8) * m, 1.0); }";

MD.ndt = (X) => {
  const P = X.p, NB = 60;
  let seed = newSeed(), RN = rng(seed), holes = [], blades = [], lo0 = 0, ph1 = 0, ph2 = 0, mark = new Set(), nulled = false, loAng = null, refAmp = null, refAmp2 = null, calOk = false, scanned = false, etScore = null;
  let anim = null, u = 0, etDirty = true, bdec = {}, bmeas = {}, boScore = null, trN = 0, stN = 0, lastBlade = -1, borDirty = true;
  const TR = new Float32Array(1800), ST = new Float32Array(900), gt = gate(10);
  function gen() {
    RN = rng(seed); holes = []; lo0 = 200 + RN() * 120; ph1 = RN() * TAU; ph2 = RN() * TAU;
    const pick = (n, ex) => { const out = new Set(); while (out.size < n) { const k = Math.floor(RN() * ND.nh); if (!ex.has(k)) out.add(k); } return out; };
    const c1 = pick(2 + (RN() < 0.4 ? 1 : 0), new Set()), c2 = pick(2, c1);
    for (let i = 0; i < ND.nh; i++) holes.push({ x: 10 + i * ND.pitch, c1: c1.has(i) ? { L: 0.9 + RN() * 2.1, sd: RN() < 0.5 ? -1 : 1 } : null, c2: c2.has(i) ? { L: 1.2 + RN() * 2.3, d: 0.8 + RN() * 0.8, sd: RN() < 0.5 ? -1 : 1 } : null });
    blades = Array.from({ length: NB }, () => null); const types = ["crack", "burn", "tbc", "nick", "curl", "burn", "tbc"], used = new Set();
    types.forEach((ty) => { let k; do k = Math.floor(RN() * NB); while (used.has(k)); used.add(k);
      const v = ty === "crack" ? 0.6 + RN() * 2.4 : ty === "burn" ? 0.8 + RN() * 3.6 : ty === "tbc" ? 8 + RN() * 45 : ty === "nick" ? 0.25 + RN() * 0.9 : 0.5 + RN() * 2.2;
      blades[k] = { ty, v: +v.toFixed(2), y: 0.25 + RN() * 0.5 }; });
  }
  /* ---- эргүүлэг гүйдлийн загвар ---- */
  const dl = () => delta(FREQ[clamp(+P.f | 0, 0, FREQ.length - 1)] ?? 100);
  const gs = (x) => Math.exp(-(x * x) / (ND.gw * ND.gw));
  const out = [0, 0], dv = [0, 0];
  // хариу (түүхий, нэгж): ялгавар (differential) ороомгийн хос — эх үүсвэрийн байрлал us, далайц A, фаз ph (lift-off-оос цагийн зүүний дагуу)
  function addSrc(us, A, ph, uu, o) { const th = lo0 * D2R - ph, ga = gs(uu - us - ND.dd), gb = gs(uu - us + ND.dd), re = ga - gb, im = 0.28 * (ga + gb), c = Math.cos(th), s = Math.sin(th); o[0] += A * (re * c - im * s); o[1] += A * (re * s + im * c); }
  function src(uu, onRef, d, o) {
    if (onRef) { for (const [x, z1, z2] of REFN) addSrc(x, ND.K * 0.625 * etA(z1, z2, d), etP(z1, z2, d), uu, o); return; } // EDM ховил: урт 10 мм → K·10/(10+6)
    for (const h of holes) {
      addSrc(h.x, ND.fa * etA(0, ND.t1, d), 3.0, uu, o);                                                      // тав ба нүх: том, lift-off-той ойр шугамын дохио
      if (h.c1) { const z2 = Math.min(ND.t1, h.c1.L); addSrc(h.x + h.c1.sd * (ND.rh + h.c1.L / 2), ND.K * h.c1.L / (h.c1.L + 3) * etA(0, z2, d), etP(0, z2, d), uu, o); }
      if (h.c2) { addSrc(h.x + h.c2.sd * (ND.rh + h.c2.L / 2), ND.K * h.c2.L / (h.c2.L + 3) * etA(ND.t1, ND.t1 + h.c2.d, d), etP(ND.t1, ND.t1 + h.c2.d, d), uu, o); }
    }
  }
  function raw(uu, onRef) { // uu — мм
    const d = dl(), thLO = lo0 * D2R; out[0] = out[1] = 0; src(uu, onRef, d, out);
    const w = onRef ? 0.03 * RN.g() : 0.08 * Math.sin(uu / 7 + ph1) + 0.05 * Math.sin(uu / 3.1 + ph2) + 0.01 * RN.g(); // будаг/барзгараас lift-off-ын хэлбэлзэл
    out[0] += w * Math.cos(thLO) + 0.006 * RN.g(); out[1] += w * Math.sin(thLO) + 0.006 * RN.g();
    return out;
  }
  const loRaw = (l) => { const a = 1.5 * (1 - Math.exp(-l / 0.15)), th = lo0 * D2R; out[0] = a * Math.cos(th); out[1] = a * Math.sin(th); return out; };
  const gain = () => 10 ** ((num(P.gain, 20, 80, 46) - 40) / 20);
  function disp(v) { const g = gain(), a = num(P.ph, 0, 360, 0) * D2R, c = Math.cos(a), s = Math.sin(a); dv[0] = g * (v[0] * c - v[1] * s); dv[1] = g * (v[0] * s + v[1] * c); return dv; }
  // эталоны нэг ховлын оргил далайц (% FSH, 5 хуваарь = 100 %) — дуу чимээгүй загвараас
  function notchFSH(j) { const d = dl(), [x] = REFN[j]; let m = 0; const o = [0, 0];
    for (let s = x - 8; s <= x + 8; s += 0.25) { o[0] = o[1] = 0; const [, z1, z2] = REFN[j]; addSrc(x, ND.K * 0.625 * etA(z1, z2, d), etP(z1, z2, d), s, o); m = Math.max(m, Math.hypot(o[0], o[1])); }
    return m * gain() / 5 * 100; }
  function pushTr(v) { const k = trN % 900; TR[k * 2] = v[0]; TR[k * 2 + 1] = v[1]; trN++; }
  function pushSt(x, y) { const k = stN % 450; ST[k * 2] = x; ST[k * 2 + 1] = y; stN++; }
  /* ---- 3D: тавын хавтан, датчик, эталон, ET багаж ---- */
  const PZ = 0.9;
  const skin = X.box(5.6, 0.08, 2.2, "#cbd5e1", { m: 0.6, r: 0.35 }); X.add(skin, -3.4, 0.6, PZ); X.tag(skin, "Бүрээс (1-р давхарга) 2024-T3, 1.6 мм — тавын эгнээтэй давхарласан холбоос");
  const strg = X.box(5.6, 0.1, 0.7, "#94a3b8", { m: 0.6, r: 0.35 }); X.add(strg, -3.4, 0.5, PZ); X.tag(strg, "Стрингер/давхарлагч (2-р давхарга) 1.6 мм — бүрээсний доор, нүднээс далд");
  [-5.9, -0.9].forEach((x) => X.add(X.box(0.3, 0.5, 2.0, "#475569"), x, 0, PZ));
  const fhM = own(X, "#9ca3af", { m: 0.8, r: 0.3 }), mkM = own(X, "#dc2626", { e: "#dc2626", ei: 0.6 }), fhG = new T.CylinderGeometry(0.11, 0.11, 0.02, 20), mkG = new T.TorusGeometry(0.17, 0.025, 8, 24);
  const mk = [], holeX = (i) => -5.7 + i * 0.6, uToX = (uu) => -5.7 + (uu - 10) / ND.pitch * 0.6;
  for (let i = 0; i < ND.nh; i++) { const xx = holeX(i);
    const m = new T.Mesh(fhG, fhM); X.add(m, xx, 0.69, PZ); X.tag(m, `Тав №${i + 1} — дарж «гэмтэлтэй» гэж тэмдэглэх/болих`, () => toggleMark(i));
    const r = new T.Mesh(mkG, mkM); r.rotation.x = Math.PI / 2; X.add(r, xx, 0.7, PZ); r.visible = false; mk.push(r);
    X.add(new T.Mesh(fhG, fhM), xx, 0.69, PZ + 0.7); }
  X.label("Шалгах эгнээ (тав 1–8)", [-3.4, 1.15, PZ + 0.1]);
  X.add(X.box(1.9, 0.6, 0.8, "#475569"), -2.0, 0, 2.4);
  const ref = X.box(1.6, 0.18, 0.5, "#cbd5e1", { m: 0.6, r: 0.3 }); X.add(ref, -2.0, 0.6, 2.4); X.tag(ref, "Эталон дээж (2024-T3): EDM ховил 0.2, 0.5, 1.0 мм (1-р давхарга) ба 1.0 мм (1.6 мм бүрхүүл дор, 2-р давхарга)");
  [-2.42, -2.14, -1.86].forEach((x, j) => X.add(X.box(0.012 + j * 0.008, 0.012, 0.4, "#111827"), x, 0.775, 2.4));
  const probe = new T.Group(); X.add(probe, holeX(0), 0.7, PZ); const pb = new T.Mesh(cylG(0.07, 0.55, 14), own(X, "#1f2937", { m: 0.3 })); pb.position.y = 0.3; probe.add(pb);
  const pt = new T.Mesh(cylG(0.045, 0.06, 12), own(X, "#f59e0b", { m: 0.4 })); pt.position.y = 0.03; probe.add(pt); X.tag(pb, "Гулсагч (sliding, reflection) датчик — ялгавар ороомог");
  const etB = board(X, 3.6, 3.0, { px: 600, y: 1.0, bg: "#04140c" }); X.add(etB.g, -4.0, 0, -2.4); X.label("Эргүүлэг гүйдлийн багаж (импедансын хавтгай)", [-4.0, 4.4, -2.4]);
  /* ---- 3D: HPT диск, бороскоп ---- */
  const disk = new T.Group(); X.add(disk, 3.9, 1.95, 1.3); disk.rotation.y = -0.5; disk.scale.setScalar(0.72);
  disk.add(new T.Mesh(cylG(1.05, 0.25, 40, "z"), own(X, "#9ca3af", { m: 0.8, r: 0.3 })));
  const bl = new T.InstancedMesh(new T.BoxGeometry(0.06, 0.42, 0.2), own(X, "#d6cfc0", { m: 0.4, r: 0.5 }), NB); disk.add(bl);
  const bcol = new T.Color(); for (let i = 0; i < NB; i++) { const a = i / NB * TAU; bl.setMatrixAt(i, M4(Math.sin(a) * 1.25, Math.cos(a) * 1.25, 0, 0.35, 0, -a)); bl.setColorAt(i, bcol.set(1, 1, 1)); }
  X.tag(bl, "HPT 1-р шатны ир (60 ш, TBC бүрхүүлтэй) — эргүүлэх багажаар (turning tool) нэг нэгээр нь бороскопын портод авчирна");
  const case_ = new T.Mesh(new T.CylinderGeometry(1.55, 1.55, 0.7, 40, 1, true, 0, Math.PI * 1.5), own(X, "#64748b", { op: 0.35, side: true })); case_.rotation.x = Math.PI / 2; disk.add(case_);
  X.add(X.box(0.5, 0.9, 0.6, "#475569"), 3.9, 0, 1.3);
  const scope = X.tube([[3.9, 3.05, 1.3], [3.85, 3.5, 1.7], [3.3, 3.1, 2.5], [2.8, 1.45, 2.8]], 0.035, "#111827"); X.add(scope); X.tag(scope, "Бороскоп (уян, 6 мм, хос өнцгийн үзүүр, стерео хэмжилт)");
  X.add(X.box(0.5, 0.9, 0.3, "#1e293b"), 2.8, 0.6, 2.8);
  const [bcv, bcx] = canvas(512, 512), btex = new T.CanvasTexture(bcv);
  const bM = new T.ShaderMaterial({ uniforms: { map: { value: btex }, uT: { value: 0 } }, vertexShader: BOREV, fragmentShader: BOREF });
  const bmon = new T.Mesh(new T.PlaneGeometry(3.0, 3.0), bM); X.add(bmon, 1.4, 2.65, -2.4); X.add(X.box(3.3, 3.3, 0.12, "#111827"), 1.4, 0.95, -2.5); X.add(X.cyl(0.08, 0.08, 1.0, "#475569"), 1.4, 0, -2.5);
  X.tag(bmon, "Бороскопын дэлгэц — дугуй харагдац, линзний гажилт (shader)"); X.label("Бороскопын дэлгэц", [1.4, 4.45, -2.4]);
  const [mcv, mcx] = canvas(512, 128), mtex = ctex(mcv); const mlab = new T.Mesh(new T.PlaneGeometry(3.0, 0.75), new T.MeshBasicMaterial({ map: mtex, toneMapped: false })); X.add(mlab, 1.4, 0.55, -2.38);
  /* ---- ET дэлгэц ---- */
  function drawET() {
    const d = dl(), fk = FREQ[+P.f | 0] ?? 100;
    etB.scr.set((c, W, H) => {
      c.fillStyle = "#04140c"; c.fillRect(0, 0, W, H); const S = 330, ox = 12, oy = 12, dv = S / 10, cx = ox + S / 2, cy = oy + S / 2;
      c.strokeStyle = "#14532d"; c.lineWidth = 1; for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(ox + i * dv, oy); c.lineTo(ox + i * dv, oy + S); c.stroke(); c.beginPath(); c.moveTo(ox, oy + i * dv); c.lineTo(ox + S, oy + i * dv); c.stroke(); }
      c.strokeStyle = "#22c55e"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, oy); c.lineTo(cx, oy + S); c.moveTo(ox, cy); c.lineTo(ox + S, cy); c.stroke();
      const n = Math.min(trN, 900); c.save(); c.beginPath(); c.rect(ox, oy, S, S); c.clip(); c.strokeStyle = "#facc15"; c.lineWidth = 2; c.lineJoin = "round"; c.beginPath();
      for (let k = 0; k < n; k++) { const j = (trN - n + k) % 900, x = cx + TR[j * 2] * dv, y = cy - TR[j * 2 + 1] * dv; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore();
      const L = (s, y, col) => txt(c, s, ox + S + 14, y, { f: F(17, 700), c: col || "#bbf7d0" });
      L(`f = ${fk} кГц`, 30); L(`δ = ${nf(d, 2)} мм`, 56); L(`Фаз ${num(P.ph, 0, 360, 0)}°`, 82); L(`Өсгөлт ${num(P.gain, 20, 80, 46)} дБ`, 108);
      L(`Тэнцвэр: ${nulled ? "✓" : "—"}`, 140, nulled ? "#bbf7d0" : "#fbbf24"); L(`Lift-off: ${loAng == null ? "—" : nf(loAng, 0) + "°"}`, 166, loAng == null ? "#fbbf24" : Math.abs(loAng - 180) <= 10 ? "#bbf7d0" : "#fca5a5");
      L(`Эталон 1.0: ${refAmp == null ? "—" : nf(refAmp, 0) + " %"}`, 192, refAmp == null ? "#fbbf24" : refAmp >= 40 && refAmp <= 80 ? "#bbf7d0" : "#fca5a5"); L(`2-р давх.: ${refAmp2 == null ? "—" : nf(refAmp2, 0) + " %"}`, 218);
      L(`Зорилт: ${P.task === "l2" ? "2-р давхарга" : "1-р давхарга"}`, 252, "#93c5fd"); L(`Тэмдэглэсэн: ${[...mark].sort((a, b) => a - b).map((i) => i + 1).join(",") || "—"}`, 278, "#fca5a5");
      // strip chart: босоо бүрэлдэхүүн — байрлал
      const sy0 = oy + S + 18, sh = H - sy0 - 10; c.strokeStyle = "#14532d"; c.strokeRect(ox, sy0, W - 2 * ox, sh); const mid = sy0 + sh / 2;
      for (let i = 0; i < ND.nh; i++) { const x = ox + (10 + i * ND.pitch) / 220 * (W - 2 * ox); c.strokeStyle = "#166534"; c.beginPath(); c.moveTo(x, sy0); c.lineTo(x, sy0 + sh); c.stroke(); txt(c, String(i + 1), x + 3, sy0 + 12, { f: F(16, 700), c: mark.has(i) ? "#f87171" : "#4ade80" }); }
      const m2 = Math.min(stN, 450); c.strokeStyle = "#facc15"; c.lineWidth = 2; c.beginPath();
      for (let k = 0; k < m2; k++) { const j = (stN - m2 + k) % 450, x = ox + ST[j * 2] / 220 * (W - 2 * ox), y = clamp(mid - ST[j * 2 + 1] * sh / 10, sy0, sy0 + sh); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    });
  }
  /* ---- бороскопын зураг (канвас → shader) ---- */
  const BI = () => clamp((+P.blade | 0) - 1, 0, NB - 1);
  function drawBore() {
    const i = BI(), b = blades[i], c = bcx, px = 12.8; // px/мм (харах талбар ≈ 40 мм)
    const gr = c.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, "#1a1410"); gr.addColorStop(1, "#050404"); c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
    const blade = (dx, sh, a) => { c.save(); c.translate(dx, 0); c.globalAlpha = a; const g2 = c.createLinearGradient(130, 0, 390, 0); g2.addColorStop(0, "#8f887a"); g2.addColorStop(0.25, "#e7dfcd"); g2.addColorStop(0.7, "#c9bfa9"); g2.addColorStop(1, "#7f776a");
      c.fillStyle = g2; c.beginPath(); c.moveTo(150, 470); c.bezierCurveTo(120, 330, 135, 170, 165 + sh, 60); c.lineTo(370 + sh, 52); c.bezierCurveTo(385, 200, 390, 340, 372, 470); c.closePath(); c.fill(); c.restore(); };
    blade(-300, 0, 0.45); blade(300, 0, 0.45); blade(0, b && b.ty === "curl" ? b.v * px * 0.35 : 0, 1);
    c.fillStyle = "#3b3a37"; for (let k = 0; k < 9; k++) { c.beginPath(); c.arc(162 + (k % 2) * 8, 110 + k * 38, 3.2, 0, TAU); c.fill(); } for (let k = 0; k < 10; k++) c.fillRect(362, 90 + k * 36, 8, 12);
    c.fillStyle = "#6b6257"; c.fillRect(120, 468, 280, 30); txt(c, "платформ", 260, 486, { f: F(16, 700), c: "#d6d3d1", a: "center" });
    if (b) { const yy = 60 + b.y * 380, R2 = rng(seed + i * 977);
      if (b.ty === "crack") { c.strokeStyle = "#1c1917"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(152, yy); let x = 152, y = yy; for (let k = 1; k <= 8; k++) { x += b.v * px / 8; y += (R2() - 0.5) * 6; c.lineTo(x, y); } c.stroke(); }
      if (b.ty === "burn") { c.fillStyle = "#050404"; c.beginPath(); c.moveTo(250, 48); for (let k = 0; k <= 8; k++) c.lineTo(250 + k * 12, 56 + b.v * px * (0.6 + 0.4 * Math.sin(k * 0.9 + R2() * 2))); c.lineTo(352, 48); c.closePath(); c.fill(); c.strokeStyle = "#9a3412"; c.lineWidth = 4; c.stroke(); }
      if (b.ty === "tbc") { c.fillStyle = "#6f7680"; const n = 3 + Math.floor(b.v / 10); for (let k = 0; k < n; k++) { c.beginPath(); c.ellipse(190 + R2() * 160, 130 + R2() * 290, 10 + b.v * 0.9 * R2(), 8 + b.v * 0.7 * R2(), R2() * 3, 0, TAU); c.fill(); } }
      if (b.ty === "nick") { c.fillStyle = "#050404"; c.beginPath(); c.moveTo(390, yy - 10); c.lineTo(390 - b.v * px, yy); c.lineTo(390, yy + 10); c.closePath(); c.fill(); }
    }
    const ms = bmeas[i]; if (ms) { c.strokeStyle = "#22d3ee"; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(110, 30); c.lineTo(400, 30); c.stroke(); c.setLineDash([]); }
    btex.needsUpdate = true;
    mcx.fillStyle = "#0f172a"; mcx.fillRect(0, 0, 512, 128);
    txt(mcx, `HPT 1-р шат · ир №${i + 1}/${NB}`, 14, 26, { f: F(20, 800), c: "#e2e8f0" });
    txt(mcx, ms ? `Хэмжилт: ${BLIM[ms.ty]?.n || "гэмтэлгүй"} ${ms.ty ? nf(ms.v, 2) + " " + BLIM[ms.ty].u : ""}` : "«Хэмжих» — стерео хэмжилт", 14, 62, { f: F(18, 700), c: ms ? "#67e8f9" : "#94a3b8" });
    txt(mcx, bdec[i] ? `Шийдвэр: ${VERD[bdec[i]]}` : "Шийдвэр бүртгээгүй", 14, 98, { f: F(18, 700), c: bdec[i] ? "#fbbf24" : "#64748b" });
    mtex.needsUpdate = true; borDirty = false;
  }
  /* ---- үйлдэл ---- */
  function toggleMark(i) { if (mark.has(i)) mark.delete(i); else mark.add(i); mk[i].visible = mark.has(i); X.step(2); drawET(); X.sync(); }
  function evalET() {
    const tgt = P.task === "l2" ? "c2" : "c1", truth = new Set(holes.map((h, i) => h[tgt] ? i : -1).filter((i) => i >= 0)); let tp = 0, fp = 0;
    mark.forEach((i) => (truth.has(i) ? tp++ : fp++)); const fn = truth.size - tp;
    etScore = Math.max(0, Math.round(100 * tp / Math.max(1, truth.size) - 20 * fp - (calOk ? 0 : 20)));
    mk.forEach((r, i) => { r.visible = mark.has(i) || truth.has(i); r.material = truth.has(i) && !mark.has(i) ? mkMiss : mkM; });
    return `<b>Эргүүлэг гүйдэл (${P.task === "l2" ? "2-р давхарга" : "1-р давхарга"}, f = ${FREQ[+P.f | 0]} кГц, δ = ${nf(dl(), 2)} мм): ${etScore} оноо.</b> Зөв илрүүлсэн ${tp}/${truth.size}, алдсан ${fn}, худал дохио ${fp}${calOk ? "" : " (тохируулга дутуу −20)"}. ` +
      `Бодит хагарал: ${holes.map((h, i) => h[tgt] ? `№${i + 1} (${nf(h[tgt].L, 1)} мм)` : "").filter(Boolean).join(", ")}. ` +
      `<i>2-р давхаргын хагарал z ≥ ${ND.t1} мм: далайц ∝ e^(−z/δ) тул өндөр давтамжид (100 кГц, δ ≈ 0.38 мм) илрэхгүй; бага давтамжид (2–5 кГц) илэрч фаз нь 2z̄/δ-ээр эргэж гадаргуугийн хагарлаас ялгагдана.</i>`;
  }
  const mkMiss = own(X, "#f59e0b", { e: "#f59e0b", ei: 0.6 });
  function evalBore() {
    let ok = 0, n = 0, fc = 0; const L = [];
    const SV = { ok: 0, rep: 1, rem: 2 }, near = (b) => BLIM[b.ty].lim.some((l) => l > 0 && Math.abs(b.v - l) <= 0.05 * l + (b.ty === "tbc" ? 3 : 0.1));
    blades.forEach((b, i) => { if (b) { n++; const v = verdOf(b.ty, b.v), d = bdec[i]; const good = d === v || (d && SV[d] > SV[v] && near(b)); if (good) ok++; /* хязгаарт ойр бол хэмжилтийн алдааг тооцож илүү хатуу шийдвэрийг зөвд тооцно */ L.push(`№${i + 1} ${BLIM[b.ty].n} ${nf(b.v, 2)} ${BLIM[b.ty].u} → ${VERD[v]}${d ? (good ? (d === v ? " ✓" : " ✓ (хатуу шийдвэр, хязгаарт ойр)") : ` (таны: ${VERD[d]}) ✗`) : " (бүртгээгүй) ✗"}`); } else if (bdec[i] && bdec[i] !== "ok") fc++; });
    boScore = Math.max(0, Math.round(100 * ok / Math.max(1, n) - 10 * fc));
    return `<b>Бороскоп (HPT 1-р шат): ${boScore} оноо</b> — ${ok}/${n} зөв шийдвэр, худал татгалзал ${fc}. ${esc(L.join("; "))}.`;
  }
  function measure() {
    const i = BI(), b = blades[i], R2 = rng(seed + 31 * i + (bmeas[i]?.k || 0) * 7919);
    const m = b ? { ty: b.ty, v: Math.max(0, b.v * (1 + 0.03 * R2.g()) + (b.ty === "tbc" ? 1.5 : 0.05) * R2.g()), k: (bmeas[i]?.k || 0) + 1 } : { ty: null, v: 0, k: 1 };
    bmeas[i] = m; X.step(4); borDirty = true;
    X.row(["Бороскоп", `ир №${i + 1}`, m.ty ? BLIM[m.ty].n : "гэмтэлгүй", m.ty ? +m.v.toFixed(2) : 0, m.ty ? BLIM[m.ty].u : "—", m.ty ? BLIM[m.ty].t : "—"]);
    X.note(m.ty ? `Ир №${i + 1}: ${BLIM[m.ty].n} ≈ ${nf(m.v, 2)} ${BLIM[m.ty].u} (хязгаар: ${BLIM[m.ty].t})` : `Ир №${i + 1}: гэмтэл ажиглагдсангүй`);
  }
  function startAnim(k) { if (anim) return; anim = { k, t: 0 }; if (k === "scan") { stN = 0; X.step(2); } if (k === "ref" || k === "lo") { trN = 0; } }
  function tickAnim(dt) {
    if (!anim) return; anim.t += dt; const a = anim;
    if (a.k === "lo") { const l = 0.3 * Math.sin(Math.min(1, a.t / 2) * Math.PI); probe.position.set(-2.0, 0.78 + l * 0.6, 2.4); pushTr(disp(loRaw(l)));
      if (a.t >= 2) { const v = disp(loRaw(0.3)); loAng = ((Math.atan2(v[1], v[0]) * R2D) + 360) % 360; anim = null; X.step(0); X.note(`Lift-off-ын чиглэл ${nf(loAng, 0)}° — ${Math.abs(loAng - 180) <= 10 ? "хэвтээ (зүүн) ✓" : "«Фаз»-ыг эргүүлж 180°-д тааруул"}`); calCheck(); } }
    else if (a.k === "ref") { const u1 = a.t * 30; for (let s = Math.max(0, u1 - 30 * dt); s <= u1; s += 0.5) pushTr(disp(raw(s, true))); probe.position.set(-2.6 + u1 / 130 * 1.2, 0.79, 2.4);
      if (u1 >= 130) { anim = null; const d = dl(); refAmp = notchFSH(2); refAmp2 = notchFSH(3); X.step(1);
        X.row(["ET эталон", `${FREQ[+P.f | 0]} кГц`, "EDM 1.0 мм / 2-р давх.", `${nf(refAmp, 0)} / ${nf(refAmp2, 0)}`, "% FSH", `фазын зөрүү ${refAmp2 < 5 ? "— (дохиогүй)" : nf((etP(1.6, 2.6, d) - etP(0, 1, d)) * R2D % 360, 0) + "°"}`]);
        X.note(`Эталон: 1.0 мм ховил ${nf(refAmp, 0)} % FSH (зорилт 40–80 %), 2-р давхаргын ховил ${nf(refAmp2, 0)} % — фазын зөрүү ${refAmp2 < 5 ? "— (дохиогүй)" : nf((etP(1.6, 2.6, d) - etP(0, 1, d)) * R2D % 360, 0) + "°"}`); calCheck(); } }
    else if (a.k === "scan") { const u0 = u, u1 = Math.min(220, a.t * 30); for (let s = u0; s <= u1; s += 0.5) { const v = disp(raw(s, false)); pushTr(v); pushSt(s, v[1]); } u = u1; probe.position.set(uToX(u), 0.7, PZ);
      if (u >= 220) { anim = null; u = 0; scanned = true; X.note("Эгнээг гүйлгэж дууслаа — дохиотой тавыг тэмдэглэ (тав дээр дарах эсвэл «Тав №» + «Тэмдэглэх»)"); } }
  }
  function calCheck() { calOk = nulled && loAng != null && Math.abs(loAng - 180) <= 10 && refAmp != null && refAmp >= 40 && refAmp <= 80; if (calOk) X.note("Тохируулга хүчинтэй: тэнцвэр, lift-off хэвтээ, эталон 40–80 % FSH ✓"); }

  const I = {
    title: "Эргүүлэг гүйдлээр тавын нүхний хагарал илрүүлэх ба HPT ирийн бороскопын үзлэг",
    goal: "Бүрээсийн тавын эгнээг <b>эргүүлэг гүйдлийн</b> гулсагч датчикаар шалгах: эталоноор тохируулж (тэнцвэр, <b>lift-off-ыг хэвтээ</b> болгох, EDM ховилоор өсгөлт), давтамжийг нэвтрэх гүн <b>δ = 1/√(πfμσ)</b>-ээр сонгож 1-р ба 2-р давхаргын хагарлыг <b>импедансын хавтгай</b> дээрх далайц, фазаар ялгаж тэмдэглэх; <b>бороскопоор</b> HPT 1-р шатны ирийг нэг нэгээр нь үзэж гэмтлийг хэмжин <b>зөвшөөрөгдөх хязгаартай</b> тулгаж шийдвэр гаргах.",
    kit: ["Эргүүлэг гүйдлийн багаж (импедансын хавтгай, 1–500 кГц)", "Гулсагч (sliding/reflection) датчик, кабель", "Эталон дээж 2024-T3: EDM ховил 0.2/0.5/1.0 мм, 2-р давхаргын ховил", "Уян бороскоп 6 мм (хос өнцгийн үзүүр, LED, стерео хэмжилт), эргүүлэх багаж (turning tool)", "NTM/EMM-ийн хязгаарын хүснэгт (сургалтын)"],
    theory: "<p><b>Нэвтрэх гүн:</b> δ = 1/√(πfμσ); 2024-T3 (σ ≈ 17.4 МС/м, 30 % IACS): 100 кГц-д δ ≈ 0.38 мм, 2 кГц-д ≈ 2.7 мм. Гүнд z байгаа эх үүсвэрийн хариу ~e<sup>−z/δ</sup>-ээр суларч, фаз нь β = z/δ-ээр хоцорно — импедансын хавтгайд дохио <b>2β</b>-ээр (тойргийн зам) цагийн зүүний дагуу эргэнэ. Иймээс гадаргуугийн хагарал lift-off-оос бага өнцөгт, далд (2-р давхаргын) хагарал илүү эргэсэн фазтай гарна.</p>" +
      "<p><b>Тохируулга:</b> (1) эталоны сайн хэсэгт тэнцвэржүүлэх (null); (2) датчикийг өргөж lift-off-ын дохиог <b>хэвтээ (зүүн)</b> болгох — фазаар эргүүлнэ, тэгвэл будаг, барзгараас үүсэх lift-off хэлбэлзэл хэвтээ, хагарлын дохио босоо бүрэлдэхүүнтэй болно; (3) EDM 1.0 мм ховилыг 40–80 % FSH болгох өсгөлт. Давтамж: 1-р давхаргад 100–200 кГц, 2-р давхаргад δ ≈ 1–1.5·t<sub>1</sub> байх 2–5 кГц.</p>" +
      "<p><b>Бороскоп:</b> HPT ирийг эргүүлэх багажаар нэг нэгээр портод авчирч, хагарал (аливаа нь — авах), үзүүрийн түлэгдэл/элэгдэл, TBC ховхрол, арын ирмэгийн цохилт, curl-ийг стерео хэмжилтээр (±3 %) тодорхойлж EMM/NTM-ийн хязгаартай (энд сургалтын утга) тулгана: хэвийн / интервал богиносгож давтан үзлэг / хөдөлгүүрийг авах.</p>" +
      "<p>Бүх хязгаар, давтамж, эталоны хэмжээ — сургалтын утга; бодит үзлэгт тухайн онгоцны NTM (ATA 51/05) ба хөдөлгүүрийн EMM-ийг мөрдөнө. Энэ лаб нь хэт авиа, рентген, соронзон, нэвчүүлэх аргыг хамрахгүй.</p>",
    safety: "Онгоцон дээрх NDT-д тэжээлийг салгасан, хөдөлгүүр/APU асахгүйгээр түгжсэн (lockout/tagout) байна. Бороскопын үзлэгт хөдөлгүүр хөрсөн (HPT дээр халуунаар хүрэхгүй), эргүүлэх багажаар (turning tool) роторыг гараар бус эргүүлнэ; бороскопын үзүүрийг ир хооронд хавчуулахгүй, гарахдаа шулуун болгоно. Эргүүлэг гүйдлийн датчик ба кабелийг гагнуур, нисэх онгоцны түлшний уур орчинд гал үүсгэхгүй байдлаар хэрэглэнэ.",
    steps: ["Эталон дээр тэнцвэржүүлж lift-off-ыг хэвтээ (зүүн) болгох (фаз)", "EDM 1.0 мм ховилыг 40–80 % FSH болгох өсгөлт тохируулах", "Зорилтот давхаргад давтамж сонгож тавын эгнээг гүйлгэх, дохиотой тавыг тэмдэглэх", "Эргүүлэг гүйдлийн үр дүнг дүгнэх (зөв/алдсан/худал)", "Бороскопоор ир бүрийг эргүүлж гэмтэлтэйг олж хэмжих", "Хязгаартай тулгаж шийдвэр бүртгэх, бороскопын дүгнэлт"],
    params: [
      { k: "task", n: "Үзлэгийн зорилт (тавын эгнээ)", opts: [["l1", "1-р давхарга — гадаргуугийн хагарал"], ["l2", "2-р давхарга — далд хагарал"]], v: "l1" },
      { k: "f", n: "Давтамж", opts: FREQ.map((f, i) => [i, `${f} кГц (δ = ${nf(delta(f), 2)} мм)`]), v: 6 },
      { k: "ph", n: "Фаз (эргүүлэлт)", u: "°", min: 0, max: 355, step: 5, v: 0 },
      { k: "gain", n: "Өсгөлт", u: "дБ", min: 20, max: 80, step: 1, v: 46 },
      { k: "hole", n: "Тав №", min: 1, max: ND.nh, step: 1, v: 1 },
      { k: "blade", n: "Бороскоп: ирний №", min: 1, max: NB, step: 1, v: 1 },
      { k: "verd", n: "Бороскоп: шийдвэр", opts: Object.keys(VERD).map((k) => [k, VERD[k]]), v: "ok" },
    ],
    actions: [{ k: "null", n: "Тэнцвэржүүлэх (null)", icon: "check" }, { k: "lo", n: "Lift-off шалгах", icon: "play" }, { k: "ref", n: "Эталон гүйлгэх", icon: "play" }, { k: "scan", n: "Тавын эгнээг гүйлгэх", pri: true, icon: "play" },
      { k: "mark", n: "Тав тэмдэглэх/болих", icon: "rec" }, { k: "next", n: "Ир +1 (эргүүлэх)", icon: "play" }, { k: "meas", n: "Ирийг хэмжих", icon: "rec" }, { k: "dec", n: "Шийдвэр бүртгэх", icon: "check" }, { k: "eval", n: "Дүгнэх", icon: "info" }],
    chart: { x: "z, мм", y: "Харьцангуй далайц", series: [{ n: "e^(−z/δ) одоогийн f", c: "#2563eb" }, { n: "100 кГц", c: "#94a3b8" }, { n: "2 кГц", c: "#16a34a" }], lines: [{ x: ND.t1, n: "1-р давхаргын ёроол", c: "#dc2626" }] },
    cols: ["Арга", "Байршил", "Илрэл", "Утга", "Нэгж", "Хязгаар / тайлбар"],
    view: { pos: [-0.8, 7.4, 11.4], target: [-0.8, 1.6, -0.4] },
    reset() { seed = newSeed(); gen(); mark.clear(); bdec = {}; bmeas = {}; nulled = false; loAng = null; refAmp = refAmp2 = null; calOk = false; scanned = false; etScore = boScore = null; anim = null; u = 0; trN = stN = 0;
      mk.forEach((r) => { r.visible = false; r.material = mkM; }); X.result(null); setChart(); drawET(); drawBore(); },
    onParam(k) {
      if (k === "f") { setChart(); X.step(2); if (refAmp != null) { refAmp = refAmp2 = null; calOk = false; X.note("Давтамж өөрчлөгдсөн — эталоноор дахин тохируулна (lift-off, өсгөлт)", true); } loAng = null; }
      if (k === "ph" || k === "gain") { if (k === "gain" && refAmp != null) { refAmp = null; calOk = false; } if (k === "ph") loAng = null; }
      if (k === "blade" || k === "verd") borDirty = true;
      drawET();
    },
    onAction(k) {
      if (k === "null") { nulled = true; trN = 0; X.note("Тэнцвэржүүлэв — цэг төвд"); calCheck(); drawET(); }
      else if (k === "lo" || k === "ref" || k === "scan") { if (k !== "lo" && !nulled) X.note("Эхлээд тэнцвэржүүл (null)", true); startAnim(k); }
      else if (k === "mark") toggleMark(clamp((+P.hole | 0) - 1, 0, ND.nh - 1));
      else if (k === "next") { X.setParam("blade", (BI() + 1) % NB + 1); borDirty = true; }
      else if (k === "meas") measure();
      else if (k === "dec") { const i = BI(); bdec[i] = VERD[P.verd] ? P.verd : "ok"; X.step(5); borDirty = true; X.row(["Бороскоп", `ир №${i + 1}`, "шийдвэр", "—", "—", VERD[bdec[i]]]); X.sync(); }
      else if (k === "eval") { X.step(3); X.step(5); X.result(evalET() + "<br>" + evalBore()); drawET(); }
    },
    tick(dt) {
      if (anim) { tickAnim(clamp(dt, 0, 0.05)); etDirty = true; } bM.uniforms.uT.value = (bM.uniforms.uT.value + dt * 37) % 1000;
      const i = BI(); if (i !== lastBlade) { lastBlade = i; borDirty = true; }
      disk.rotation.z = lerp(disk.rotation.z, i / NB * TAU, Math.min(1, dt * 6));
      if (gt(dt)) { if (anim || etDirty) { etDirty = false; drawET(); } if (borDirty) drawBore(); }
    },
    read() { const d = dl(); return [["Давтамж / δ", `${FREQ[+P.f | 0]} кГц / ${nf(d, 2)} мм`], ["e^(−t₁/δ) (2-р давхарга)", nf(Math.exp(-ND.t1 / d), 3)], ["Lift-off-ын өнцөг", loAng == null ? "—" : nf(loAng, 0), "°"], ["Эталон 1.0 мм / 2-р давх.", refAmp == null ? "—" : `${nf(refAmp, 0)} / ${nf(refAmp2, 0)}`, "% FSH"], ["Тохируулга", calOk ? "хүчинтэй" : "дутуу"], ["Тэмдэглэсэн тав", [...mark].map((i) => i + 1).join(", ") || "—"], ["Бороскоп: ир", `${BI() + 1} / ${NB}`], ["Шийдвэр бүртгэсэн ир", Object.keys(bdec).length], ["Оноо ET / бороскоп", `${etScore ?? "—"} / ${boScore ?? "—"}`]]; },
    busy: () => !!anim,
    snap: () => ({ seed, mark: [...mark], nulled, loAng, refAmp, refAmp2, calOk, scanned, bdec, bmeas, etScore, boScore }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; gen(); }
      mark = new Set(Array.isArray(s.mark) ? s.mark.map((v) => v | 0).filter((v) => v >= 0 && v < ND.nh).slice(0, ND.nh) : []); mk.forEach((r, i) => { r.visible = mark.has(i); r.material = mkM; });
      nulled = !!s.nulled; loAng = s.loAng == null ? null : num(s.loAng, 0, 360, 0); refAmp = s.refAmp == null ? null : num(s.refAmp, 0, 1e4, 0); refAmp2 = s.refAmp2 == null ? null : num(s.refAmp2, 0, 1e4, 0); calOk = !!s.calOk; scanned = !!s.scanned;
      bdec = {}; if (s.bdec && typeof s.bdec === "object") for (const k in s.bdec) { const i = k | 0; if (i >= 0 && i < NB && Object.hasOwn(VERD, s.bdec[k])) bdec[i] = s.bdec[k]; }
      bmeas = {}; if (s.bmeas && typeof s.bmeas === "object") for (const k in s.bmeas) { const i = k | 0, o = s.bmeas[k]; if (i >= 0 && i < NB && o && typeof o === "object") bmeas[i] = { ty: Object.hasOwn(BLIM, o.ty) ? o.ty : null, v: num(o.v, 0, 100, 0), k: num(o.k, 0, 1e4, 1) | 0 }; }
      etScore = s.etScore == null ? null : num(s.etScore, 0, 100, 0); boScore = s.boScore == null ? null : num(s.boScore, 0, 100, 0); borDirty = true; drawET();
    },
    dispose() { btex.dispose(); bM.dispose(); fhG.dispose(); mkG.dispose(); mkM.dispose(); mkMiss.dispose(); },
  };
  function setChart() { const d = dl(), z = Array.from({ length: 41 }, (_, i) => i * 0.1); chart(X, { x: "z, мм", y: "Харьцангуй далайц e^(−z/δ)", series: [{ n: `${FREQ[+P.f | 0]} кГц`, c: "#2563eb" }, { n: "100 кГц", c: "#94a3b8" }, { n: "2 кГц", c: "#16a34a" }], xr: [0, 4], yr: [0, 1], lines: [{ x: ND.t1, n: "1-р давхаргын ёроол", c: "#dc2626" }] });
    X.plotSet(0, z.map((v) => [v, Math.exp(-v / d)])); X.plotSet(1, z.map((v) => [v, Math.exp(-v / delta(100))])); X.plotSet(2, z.map((v) => [v, Math.exp(-v / delta(2))])); }
  gen();
  return I;
};

/* ======================= surf — Удирдлагын гадаргуу: нугасны момент, PCU, мэдрэмж, хаалт/слат, тэгш бус байдлын хамгаалалт ======================= */
// бүх утга сургалтын: ps − pr = 207 − 3.5 бар; H = C_h·q·S·c, C_h = C_h0 + C_hα·α + C_hδ·δ; H_cap = n·Δp·A·r
const DPA = (207 - 3.5) * 1e5, KTS = 0.514444, RHO0 = 1.225;
const SRF = {
  ail: { n: "Элерон", ax: "roll", ata: "27-10", S: 2.7, c: 0.6, ch0: 0, cha: -0.15, chd: -0.45, lo: -25, hi: 25, np: 2, A: 20, r: 0.12, rate: 60, Lm: 0.57, k0: 300, kq: 0, tab: -0.20 * -1.2, man: true },
  elev: { n: "Өндрийн жолоо (elevator)", ax: "pitch", ata: "27-30", S: 3.6, c: 0.7, ch0: 0, cha: -0.10, chd: -0.40, lo: -30, hi: 17, np: 2, A: 30, r: 0.15, rate: 50, Lm: 0.30, k0: 600, kq: 0.09, tab: -0.18 * -1.2, man: true },
  rud: { n: "Чиглэлийн жолоо (rudder)", ax: "yaw", ata: "27-20", S: 5.0, c: 0.9, ch0: 0, cha: -0.12, chd: -0.40, lo: -30, hi: 30, np: 3, A: 25, r: 0.16, rate: 50, Lm: 0.19, k0: 2500, kq: 0, tab: 0, man: false },
  spl: { n: "Спойлер (roll/speedbrake)", ax: "roll", ata: "27-60", S: 1.4, c: 0.5, ch0: 0, cha: -0.05, chd: -0.35, lo: 0, hi: 50, np: 1, A: 14, r: 0.10, rate: 60, Lm: 0, k0: 0, kq: 0, tab: 0, man: false },
};
// CS-25.143(d): түр (хоёр гар / нэг гар) ба удаан хугацааны хүч, Н (75/50/10, 50/25/5, 150/—/20 lbf)
const CS143 = { pitch: [334, 222, 44.5], roll: [222, 111, 22], yaw: [667, 667, 89] };
const ACTM = { 2: "Бүх PCU идэвхтэй (active/active)", 1: "Нэг PCU, бусад нь damping горимд", 0: "Гидравлик алга — бүх PCU damping (чөлөөт хөвөлт)", man: "Гар удирдлага (manual reversion, тэнцвэржүүлэх tab)", jam: "PCU-ийн хяналтын хавхлага гацсан (jam)" };
// хаалт/слатын тохиргоо (сургалтын, A320 төрлийн ерөнхий бүтэц): слат°, хаалт°, VFE kt
const CONF = [["0", 0, 0, 350], ["1", 18, 0, 230], ["1+F", 18, 10, 215], ["2", 22, 15, 200], ["3", 22, 20, 185], ["FULL", 27, 35, 177]];
const HL = { fR: 1.2, sR: 1.0, asym: 2.5, kb: 3.5e-5, kf: 0.09, clA: 0.12 * 25 * Math.PI / 180 + 0.045, FMAX: 35, fow: 0.28 };
const rtl = (V) => V <= 160 ? 30 : Math.max(3.5, 30 * (160 / V) ** 2);
const fowT = (df) => { const s = clamp(df / HL.FMAX, 0, 1) ** (1 / 1.4); return 1 - (1 - s) ** 2; }; // Fowler: эхлээд ар тийш шилжиж, дараа нь эргэнэ

MD.surf = (X) => {
  const P = X.p, gt = gate(10), gc = gate(4);
  let dS = 0, dRate = 0, mode = "ok", recN = 0, predOk = null, manF = null, t = 0;
  let sl = [0, 0], fl = [0, 0], locked = false, disc = false, wtbFail = false, motHalf = false, asymSeen = false, hist = [], maxAsym = 0, rollPct = 0, extDone = false, retDone = false;
  const sp = () => SRF[P.srf] || SRF.ail, act = () => (ACTM[P.act] ? String(P.act) : "2");
  const qd = () => 0.5 * RHO0 * (num(P.V, 100, 350, 250) * KTS) ** 2;
  const cap1 = (s) => DPA * s.A * 1e-4 * s.r;
  function capNow(s, a) { return a === "2" ? s.np * cap1(s) : a === "1" ? cap1(s) : 0; }
  const Ch = (s, d, a) => s.ch0 + s.cha * num(P.alpha, -10, 15, 2) * D2R + (a === "man" ? s.chd + s.tab : s.chd) * d * D2R;
  const Hn = (s, d, a) => Ch(s, d, a) * qd() * s.S * s.c; // Н·м (+ — TE дээш эргүүлэх)
  const lim = (s) => s === SRF.rud ? rtl(num(P.V, 100, 350, 250)) : null;
  const range = (s) => { const r = lim(s); return r ? [-r, r] : [s.lo, s.hi]; };
  function bdAng(s, a, dc) { const c = capNow(s, a), hq = qd() * s.S * s.c, C = Ch(s, dc, a); if (Math.abs(C) * hq <= c) return dc; const al = num(P.alpha, -10, 15, 2) * D2R; return ((Math.sign(C) * c) / hq - s.ch0 - s.cha * al) / s.chd * R2D; }
  const floatA = (s) => -(s.ch0 + s.cha * num(P.alpha, -10, 15, 2) * D2R) / s.chd * R2D;
  const cmd = () => { const s = sp(), [a, b] = range(s); return clamp(num(P.dc, -30, 50, 10), a, b); };
  function pilotF(s, a, d) { if (!s.Lm) return null; if (a === "man") return Math.abs(Hn(s, d, a)) / s.Lm; return (s.k0 + s.kq * qd()) * s.Lm * Math.abs(d) * D2R; }

  /* ---- 3D: онгоц (хамар −x, зүүн далавч +z) ---- */
  const AY = 1.55, LE = (z) => -1.2 + (z - 0.55) * Math.tan(25 * D2R), CH = (z) => 2.8 - (z - 0.55) / 4.25 * 1.8;
  const FR = (z) => LE(z) + 0.12 * CH(z), RR = (z) => LE(z) + CH(z) * 0.72;
  const skinM = own(X, "#94a3b8", { m: 0.35, r: 0.5, side: true }), movM = own(X, "#3b82f6", { m: 0.2, r: 0.5, side: true }), hiM = own(X, "#f59e0b", { m: 0.2, r: 0.45, side: true, e: "#f59e0b", ei: 0.25 });
  const slM = own(X, "#818cf8", { m: 0.2, r: 0.5, side: true }), flM = own(X, "#22c55e", { m: 0.2, r: 0.5, side: true });
  X.add(new T.Mesh(latheX([[0, -6], [0.32, -5.6], [0.55, -4.6], [0.62, -3], [0.62, 3.4], [0.45, 5.4], [0.12, 6.4], [0, 6.45]], 28), own(X, "#e2e8f0", { m: 0.3, r: 0.5 })), 0, AY - 0.1, 0);
  [-3, 3].forEach((x) => X.add(X.cyl(0.08, 0.12, AY - 0.6, "#475569", { m: 0.5 }), x, 0, 0));
  function hingePanel(par, p0, p1, cA, cB, th, m, y) { const h = new T.Group(); h.position.set(p0[0], y, p0[1]); h.rotation.y = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); par.add(h);
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), rot = new T.Group(); h.add(rot); const mesh = new T.Mesh(plateG([[0, 0], [cA, 0], [cB, len], [0, len]], th), m); rot.add(mesh); return { rot, mesh }; }
  const sides = [1, -1].map((s) => { const g = new T.Group(); g.scale.z = s; X.add(g, 0, 0, 0);
    const wing = new T.Mesh(plateG([[FR(0.55), 0.55], [FR(4.8), 4.8], [RR(4.8), 4.8], [RR(0.55), 0.55]], 0.12), skinM); wing.position.y = AY; g.add(wing);
    const sla = hingePanel(g, [FR(0.9), 0.9], [FR(4.7), 4.7], -0.12 * CH(0.9), -0.12 * CH(4.7), 0.08, slM, AY - 0.02);
    const fla = hingePanel(g, [RR(0.55), 0.55], [RR(3.2), 3.2], 0.28 * CH(0.55), 0.28 * CH(3.2), 0.06, flM, AY - 0.03);
    const ail = hingePanel(g, [RR(3.3), 3.3], [RR(4.75), 4.75], 0.28 * CH(3.3), 0.28 * CH(4.75), 0.05, movM, AY - 0.03);
    const spl = [[1.3, 2.2], [2.3, 3.2]].map(([a, b]) => hingePanel(g, [RR(a) - 0.42, a], [RR(b) - 0.42, b], 0.4, 0.4, 0.025, movM, AY + 0.025));
    const shaft = new T.Mesh(cylG(0.03, 2.75, 8, "z"), own(X, "#475569", { m: 0.7 })); shaft.position.set(RR(1.9) - 0.12, AY - 0.16, 1.9); shaft.rotation.y = Math.atan2(RR(3.2) - RR(0.55), 2.65); g.add(shaft);
    const wtb = new T.Mesh(new T.BoxGeometry(0.16, 0.16, 0.16), own(X, "#64748b", { m: 0.5 })); wtb.position.set(RR(3.25) - 0.12, AY - 0.16, 3.25); g.add(wtb);
    const appu = new T.Mesh(cylG(0.07, 0.12, 12, "z"), own(X, "#0ea5e9", { m: 0.3 })); appu.position.set(RR(3.25) - 0.12, AY - 0.16, 3.42); g.add(appu);
    const st = new T.Mesh(plateG([[4.3, 0.4], [5.0, 2.3], [5.45, 2.3], [5.35, 0.4]], 0.06), skinM); st.position.y = AY + 0.1; g.add(st);
    const elv = hingePanel(g, [5.35, 0.4], [5.45, 2.3], 0.55, 0.3, 0.05, movM, AY + 0.1);
    X.tag(sla.mesh, "Слат (LE) — урд ирмэгийн мөрөөр урагш, доош гарч α_max-ийг өсгөнө"); X.tag(fla.mesh, "Fowler хаалт — мөрөөр ар тийш шилжиж (Δc/c), дараа нь эргэнэ"); X.tag(ail.mesh, "Элерон — 2 PCU (active/active эсвэл active/damping)");
    spl.forEach((p) => X.tag(p.mesh, "Спойлер — 1 PCU, их q-д blowdown")); X.tag(elv.mesh, "Өндрийн жолоо — 2 PCU, q-feel"); X.tag(wtb, "WTB (wing tip brake) — тэгш бус байдал илэрвэл torque shaft-ыг түгжинэ"); X.tag(appu, "APPU — далавчны үзүүрийн байрлалын мэдрэгч (SFCC харьцуулна)");
    return { g, sla, fla, ail, spl, elv, wtb, shaft };
  });
  const finM = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(4.1, 0), new T.Vector2(5.1, 2.3), new T.Vector2(5.7, 2.3), new T.Vector2(5.25, 0)]), { depth: 0.08, bevelEnabled: false }), skinM); X.add(finM, 0, AY + 0.45, -0.04);
  const rudH = new T.Group(); rudH.position.set(5.25, AY + 0.45, 0); rudH.rotation.z = -Math.atan2(5.7 - 5.25, 2.3); X.add(rudH); const rudR = new T.Group(); rudH.add(rudR);
  const rudM = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.6, 0), new T.Vector2(0.4, 2.3), new T.Vector2(0, 2.3)]), { depth: 0.06, bevelEnabled: false }), movM); rudM.position.z = -0.03; rudR.add(rudM); X.tag(rudM, "Чиглэлийн жолоо — 3 PCU, RTL (хурдаар хязгаарлах)");
  const pcu = X.box(0.4, 0.25, 0.5, "#475569", { m: 0.6 }); X.add(pcu, RR(0.55) - 0.12, AY - 0.42, 0); X.tag(pcu, "Хаалтын PCU — 2 гидромотор, хурдны хасах дифференциал, POB (тоормос)");
  const bd = board(X, 8.4, 3.4, { px: 1100, y: 2.0, bg: "#0b1220" }); X.add(bd.g, -0.5, 0, -6.6);
  X.label("Зүүн далавч", [0.6, AY + 0.4, 3.6]); X.label("Баруун далавч", [0.6, AY + 0.4, -3.6]);
  const wtbOn = own(X, "#dc2626", { e: "#dc2626", ei: 0.7 }), wtbOff = sides[0].wtb.material, shOk = sides[0].shaft.material, shBad = own(X, "#dc2626", { e: "#dc2626", ei: 0.5 });

  /* ---- хаалт/слат ---- */
  function hlTick(dt) {
    const c = CONF[clamp(+P.lev | 0, 0, 5)], k = motHalf ? 0.5 : 1, q = qd();
    if (!locked) {
      const extS = c[1] > (sl[0] + sl[1]) / 2 + 0.05, retF = c[2] < (fl[0] + fl[1]) / 2 - 0.05;
      const slTurn = !retF || Math.abs((fl[0] + fl[1]) / 2 - c[2]) < 0.1; // хаалт түрүүлж орно
      for (let i = 0; i < 2; i++) if (slTurn) sl[i] += clamp(c[1] - sl[i], -HL.sR * k * dt, HL.sR * k * dt);
      const flTurn = !extS || Math.abs((sl[0] + sl[1]) / 2 - c[1]) < 0.1;  // слат түрүүлж гарна
      for (let i = 0; i < 2; i++) { if (disc && i === 0) continue; if (flTurn) fl[i] += clamp(c[2] - fl[i], -HL.fR * k * dt, HL.fR * k * dt); }
    }
    if (disc && !(locked && !wtbFail)) fl[0] = Math.max(0, fl[0] - HL.kb * q * fl[0] * dt);              // тасарсан тал агаарын ачаалалд буцаж хураагдана (blowback)
    const asym = Math.abs(fl[0] - fl[1]); maxAsym = Math.max(maxAsym, asym);
    if (!locked && asym > HL.asym) { locked = true; asymSeen = true; X.step(4); X.note(`SFCC: хаалтын тэгш бус байдал ${nf(asym, 1)}° > ${HL.asym}° (APPU) → ${wtbFail ? "WTB ажилласангүй! PCU зогссон, зүүн тал агаарын ачаалалд хураагдсаар" : "WTB түгжив, PCU зогсов — FLAPS LOCKED"}`, true); }
    rollPct = Math.abs(HL.kf * (fl[0] - fl[1]) * D2R) / HL.clA * 100;
    if (Math.abs(fl[0] - c[2]) < 0.05 && Math.abs(fl[1] - c[2]) < 0.05 && Math.abs(sl[0] - c[1]) < 0.05) { if (+P.lev === 5 && !locked) { extDone = true; } if (+P.lev === 0 && extDone && !locked) { retDone = true; X.step(3); } }
  }
  /* ---- гадаргуугийн PCU-ийн хөдөлгөөн ---- */
  function surfTick(dt) {
    const s = sp(), a = act(), dc = cmd();
    if (a === "jam") { mode = "jam"; dRate = 0; return; }
    if (a === "0" || (a === "man" && !s.man)) { const fa = clamp(floatA(s), s.lo, s.hi); dRate = (fa - dS) * 2; dS += (fa - dS) * Math.min(1, dt * 2); mode = "float"; return; }
    if (a === "man") { dRate = clamp(dc - dS, -40 * dt, 40 * dt) / dt; dS += dRate * dt; manF = pilotF(s, a, dS); mode = "man"; return; }
    const tgt = bdAng(s, a, dc), c = capNow(s, a), H = Math.abs(Hn(s, dS, a)), aid = Math.sign(tgt - dS) === Math.sign(Ch(s, dS, a)) || Math.abs(dS) > Math.abs(tgt);
    const r = s.rate * (a === "1" && s.np > 1 ? 0.75 : 1) * (aid ? 1 : Math.sqrt(Math.max(0.02, 1 - H / c)));
    dRate = clamp(tgt - dS, -r * dt, r * dt) / Math.max(dt, 1e-3); dS += dRate * dt; mode = Math.abs(tgt - dc) > 0.2 ? "bd" : "ok";
  }

  /* ---- 3D шинэчлэл ---- */
  function pose() {
    const k = P.task === "hl" ? "" : P.srf;
    sides.forEach((sd, i) => {
      const fT = fowT(fl[i]); sd.fla.rot.position.set(0.55 * fT, -0.06 * fT, 0); sd.fla.rot.rotation.z = -fl[i] * D2R;
      const sk = sl[i] / 27; sd.sla.rot.position.set(-0.14 * sk, -0.06 * sk, 0); sd.sla.rot.rotation.z = sl[i] * D2R;
      sd.ail.rot.rotation.z = k === "ail" ? -(i ? -dS : dS) * D2R : 0; sd.elv.rot.rotation.z = k === "elev" ? -dS * D2R : 0;
      sd.spl.forEach((p) => (p.rot.rotation.z = k === "spl" && i === 0 ? dS * D2R : 0));
      sd.ail.mesh.material = k === "ail" ? hiM : movM; sd.elv.mesh.material = k === "elev" ? hiM : movM; sd.spl.forEach((p) => (p.mesh.material = k === "spl" ? hiM : movM));
      sd.wtb.material = locked && !wtbFail ? wtbOn : wtbOff;
    });
    sides[0].shaft.material = disc ? shBad : shOk; rudR.rotation.y = k === "rud" ? dS * D2R : 0; rudM.material = k === "rud" ? hiM : movM;
  }
  /* ---- самбар ---- */
  function drawBd() {
    const s = sp(), a = act(), q = qd(), c = capNow(s, a), H = Hn(s, dS, a), F = a === "man" ? manF : pilotF(s, a, dS), L = CS143[s.ax], cf = CONF[clamp(+P.lev | 0, 0, 5)], V = num(P.V, 100, 350, 250);
    bd.scr.set((cx, W, Hh) => {
      cx.fillStyle = "#0b1220"; cx.fillRect(0, 0, W, Hh); const T1 = (s1, x, y, o) => txt(cx, s1, x, y, Object.assign({ f: F2(20), c: "#e2e8f0" }, o));
      if (P.task === "hl") { // хаалт/слат
        T1(`FLAPS/SLATS — CONF ${cf[0]} (S ${cf[1]}° / F ${cf[2]}°, VFE ${cf[3] < 350 ? cf[3] + " kt" : "—"})`, 20, 34, { f: F2(24, 800), c: "#7dd3fc" });
        [["Слат", sl, 27, "#a5b4fc"], ["Хаалт", fl, HL.FMAX, "#86efac"]].forEach(([n, arr, mx, col], j) => { const y = 70 + j * 92;
          arr.forEach((v, i) => { const x = 20 + i * 540; cx.fillStyle = "#1e293b"; cx.fillRect(x, y, 500, 26); cx.fillStyle = col; cx.fillRect(x, y, 500 * clamp(v / mx, 0, 1), 26); T1(`${n} ${i ? "R" : "L"} ${nf(v, 1)}°`, x, y + 50, { f: F2(20, 700) }); }); });
        T1(`Fowler: Δc/c = ${nf(HL.fow * fowT((fl[0] + fl[1]) / 2) * 100, 0)} % · V = ${nf(V, 0)} kt · q = ${nf(q / 1e3, 2)} кПа`, 20, 268);
        T1(locked ? (wtbFail ? "FLAP ASYM — WTB INOP! (PCU зогссон)" : "FLAPS LOCKED — WTB түгжсэн") : disc ? "torque shaft тасарсан (одоохондоо илрээгүй)" : motHalf ? "PCU: нэг мотор — хагас хурд" : "SFCC: хэвийн", 20, 312, { f: F2(22, 800), c: locked ? "#f87171" : disc || motHalf ? "#fbbf24" : "#86efac" });
        T1(`Тэгш бус ${nf(Math.abs(fl[0] - fl[1]), 1)}° → өнхрөх удирдлагын ${nf(rollPct, 0)} % зарцуулагдана`, 20, 356, { c: rollPct > 60 ? "#f87171" : rollPct > 25 ? "#fbbf24" : "#86efac" });
        if (V > cf[3]) T1(`VFE ХЭТЭРСЭН (${nf(V, 0)} > ${cf[3]} kt)`, 20, 400, { f: F2(22, 800), c: "#f87171" });
        return; }
      T1(`F/CTL — ${s.n} (ATA ${s.ata})`, 20, 34, { f: F2(24, 800), c: "#7dd3fc" });
      T1(`V = ${nf(V, 0)} kt EAS · q = ${nf(q / 1e3, 2)} кПа · α = ${nf(num(P.alpha, -10, 15, 2), 1)}°`, 20, 76);
      T1(`Команд ${sg(cmd(), 1)}° → гадаргуу ${sg(dS, 1)}°${lim(s) ? ` (RTL ±${nf(lim(s), 1)}°)` : ""}`, 20, 114);
      T1(`H = C_h·q·S·c = ${nf(Ch(s, dS, a), 3)}·${nf(q / 1e3, 2)}·${s.S}·${s.c} = ${sg(H / 1e3, 2)} кН·м`, 20, 152);
      T1(`PCU: ${ACTM[a]}`, 20, 190, { c: a === "2" ? "#86efac" : "#fbbf24" });
      T1(`H_max = n·Δp·A·r = ${a === "2" ? s.np : a === "1" ? 1 : 0}·${nf(DPA / 1e5, 1)} бар·${s.A} см²·${s.r} м = ${nf(c / 1e3, 2)} кН·м`, 20, 228);
      const md = { ok: ["ХЭВИЙН", "#86efac"], bd: ["BLOWDOWN — агаарын ачаалал PCU-ийн чадлаас их", "#f87171"], float: ["ЧӨЛӨӨТ ХӨВӨЛТ — δ_float = −(C_h0 + C_hα·α)/C_hδ", "#fbbf24"], man: ["ГАР УДИРДЛАГА (manual reversion)", "#fbbf24"], jam: ["ГАЦСАН — өөр гадаргуугаар (спойлер) удирдана", "#f87171"] }[mode] || ["", "#fff"];
      T1(md[0], 20, 268, { f: F2(22, 800), c: md[1] });
      if (F != null && L) { const x0 = 20, y0 = 296, w = 1040, fx = (v) => x0 + clamp(v / (L[0] * 1.5), 0, 1) * w;
        cx.fillStyle = "#1e293b"; cx.fillRect(x0, y0, w, 28); cx.fillStyle = F > L[0] ? "#dc2626" : F > L[2] ? "#f59e0b" : "#16a34a"; cx.fillRect(x0, y0, fx(F) - x0, 28);
        [[L[0], "CS-25.143 түр (2 гар)"], [L[2], "удаан"]].forEach(([v, n]) => { cx.fillStyle = "#e2e8f0"; cx.fillRect(fx(v) - 1, y0 - 4, 3, 36); T1(n, fx(v) + 6, y0 + 50, { f: F2(16, 700), c: "#cbd5e1" }); });
        T1(`Нисгэгчийн хүч ${nf(F, 0)} Н (${nf(F / 4.448, 0)} lbf) — ${a === "man" ? "F = |H|/(dx/dδ)" : "мэдрэмж F = (k₀ + k_q·q)·x"}`, x0, y0 + 100); }
      else T1(s.Lm ? "" : "Спойлер: нисгэгчид хүч шууд дамжихгүй (servo/FBW)", 20, 320, { c: "#94a3b8" });
    });
  }
  const F2 = (px, w = 700) => F(Math.round(px * 1.3), w);
  /* ---- график ---- */
  function setChart() {
    if (P.task === "hl") { chart(X, { x: "t, с", y: "δ, °", series: [{ n: "Хаалт L", c: "#16a34a" }, { n: "Хаалт R", c: "#2563eb" }, { n: "Слат", c: "#7c3aed" }], xr: undefined, yr: [0, 40], lines: [] }); X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2]])); X.plotSet(2, hist.map((h) => [h[0], h[3]])); return; }
    const s = sp(), a = act(), [lo, hi] = [s.lo, s.hi], c = capNow(s, a) / 1e3, pts = [];
    for (let i = 0; i <= 48; i++) { const d = lo + (hi - lo) * i / 48; pts.push([d, -Hn(s, d, a === "man" ? "man" : "2") / 1e3]); }
    chart(X, { x: "δ, °", y: "PCU-д шаардах момент −H, кН·м", series: [{ n: "−H(δ) аэро", c: "#2563eb" }, { n: "Одоогийн цэг", c: "#dc2626" }], xr: [lo, hi], yr: undefined,
      lines: c > 0 && a !== "man" ? [{ y: c, n: `+H_max (${a === "2" ? s.np : 1} PCU)`, c: "#16a34a" }, { y: -c, n: "−H_max", c: "#16a34a" }] : [] });
    X.plotSet(0, pts);
  }
  function rec() {
    const s = sp(), a = act(), H = Hn(s, dS, a), F = a === "man" ? manF : pilotF(s, a, dS), L = CS143[s.ax]; recN++; X.step(0);
    if (a === "man" && F != null) X.step(2);
    X.row([s.n, ACTM[a].split(" (")[0], nf(num(P.V, 100, 350, 250), 0), nf(num(P.alpha, -10, 15, 2), 1), sg(cmd(), 1), sg(dS, 1), sg(H / 1e3, 2), nf(capNow(s, a) / 1e3, 2), F == null ? "—" : nf(F, 0), F == null ? "—" : F <= L[2] ? "удаан ✓" : F <= L[0] ? "зөвхөн түр" : "ХЭТЭРСЭН"]);
  }
  function check() {
    const s = sp(), a = act(), dc = cmd(), dl = bdAng(s, a === "man" || a === "0" || a === "jam" ? "1" : a, dc > 0 ? range(s)[1] : range(s)[0]), pr = num(P.pred, -40, 50, 0), ok = Math.abs(pr - dl) <= 1.5;
    predOk = ok; if (ok) X.step(1);
    X.note(`${s.n}: команд ${dc > 0 ? "хамгийн их" : "хамгийн бага"} үед гадаргуу ${nf(dl, 1)}°-д зогсоно (${Math.abs(dl - (dc > 0 ? range(s)[1] : range(s)[0])) < 0.05 ? "blowdown үгүй" : "blowdown"}); таны таамаг ${nf(pr, 1)}° — ${ok ? "зөв ✓" : "±1.5°-аас зөрүүтэй ✗"}`, !ok);
  }
  function evalAll() {
    const sc = [recN >= 3, predOk === true, manF != null, retDone, asymSeen, maxAsym > 10 && wtbFail]; const n = sc.filter(Boolean).length; X.step(6);
    return `<b>Үнэлгээ: ${Math.round(100 * n / sc.length)} оноо</b> (${n}/${sc.length}). ` + ["бичлэг ≥ 3", "blowdown таамаг", "гар удирдлагын хүч", "0→FULL→0 дараалал", "APPU→WTB түгжилт", "WTB-гүй тэгш бус байдал"].map((k, i) => `${sc[i] ? "✓" : "✗"} ${k}`).join(" · ") +
      `<br><i>Дүгнэлт: H ∝ q·S·c тул хурд хоёр дахин өсөхөд момент 4 дахин өснө; нэг PCU алдагдахад чадал хоёр дахин буурч өндөр q-д blowdown үүснэ — хоёр дахь PCU, спойлер нь удирдлагыг хадгална. Тэгш бус хаалт ${nf(maxAsym, 1)}° хүрч өнхрөх удирдлагын ${nf(HL.kf * maxAsym * D2R / HL.clA * 100, 0)} %-ийг идсэн — иймээс APPU/WTB хамгаалалт (CS-25.701-ийн зарчим) заавал байна.</i>`;
  }
  function applyFl() { const f = P.fl; disc = f === "disc" || f === "wtb"; wtbFail = f === "wtb"; motHalf = f === "mot"; }

  const I = {
    title: "Удирдлагын гадаргуу: нугасны момент, PCU-ийн чадал, мэдрэмж ба хаалт/слатын тэгш бус байдлын хамгаалалт",
    goal: "Элерон, өндрийн ба чиглэлийн жолоо, спойлерын <b>нугасны момент H = C_h·q·S·c</b>-ийг хурд, α, хазайлтаар хэмжиж <b>PCU-ийн чадал</b> H_max = n·Δp·A·r-тэй харьцуулах; нэг PCU алдагдсан, гидравлик алга, гацсан, <b>гар удирдлагын</b> (manual reversion) үед гадаргуу хаана тогтох (blowdown, чөлөөт хөвөлт), нисгэгчийн хүч <b>CS-25.143(d)</b>-ийн хязгаарт багтах эсэхийг шалгах; хаалт/слатын <b>дараалал</b>, <b>Fowler</b> хөдөлгөөн, torque shaft тасрахад <b>APPU → WTB</b> түгжилт ба өнхрөх удирдлагын нөөцийг үнэлэх.",
    kit: ["Онгоцны загвар: элерон, спойлер ×2, Fowler хаалт, слат, өндрийн ба чиглэлийн жолоо", "PCU (servo control) — active/active, active/damping", "Хаалтын PCU (2 гидромотор), torque shaft, WTB, APPU, SFCC", "q-feel (мэдрэмжийн) нэгж, RTL (rudder travel limiter)", "F/CTL самбар, хүчний хэмжүүр"],
    theory: "<p><b>Нугасны момент:</b> H = C_h·q·S·c, q = ½ρ₀V²<sub>EAS</sub>, C_h = C_h0 + C_hα·α + C_hδ·δ (C_hα, C_hδ &lt; 0 — агаар гадаргууг саармаг руу буцаана). Иймээс момент хурдны квадрат ба гадаргуугийн хэмжээний кубтэй (S·c) пропорциональ — том онгоцонд гидравлик PCU зайлшгүй.</p>" +
      "<p><b>PCU-ийн чадал:</b> H_max = n·(p_s − p_r)·A·r. |H(δ)| &gt; H_max бол гадаргуу команддаа хүрэхгүй, |H| = H_max болох δ<sub>bd</sub> = (±H_max/(qSc) − C_h0 − C_hα·α)/C_hδ-д тогтоно (<b>blowdown</b>). Хурд: δ̇ = δ̇<sub>max</sub>·√(1 − |H|/H_max) (servo хавхлагын ачаалал–урсгалын хамаарал). Нэг PCU алдагдахад нөгөө нь <b>damping</b> горимд шилжиж чадал хоёр дахин буурна; бүгд алдагдвал гадаргуу δ<sub>float</sub> = −(C_h0 + C_hα·α)/C_hδ-д хөвнө (α өндөрт элерон дээш хөвнө).</p>" +
      "<p><b>Мэдрэмж:</b> сервотой удирдлагад хүчийг хиймэл мэдрэмж өгнө: F = (k₀ + k_q·q)·x (өндрийн жолоонд q-feel). <b>Гар удирдлагад</b> F = |H|/(dx/dδ), H-ийг тэнцвэржүүлэх (geared balance) tab C_hδ-г багасгана. CS-25.143(d): түр хүч — pitch 75 lbf (2 гар), roll 50 lbf, yaw 150 lbf; удаан — 10/5/20 lbf. <b>RTL:</b> δ<sub>max</sub> ≈ 30°·(160/V)² — q·δ тогтмол байлгаж сүүлний ачааллыг хязгаарлана.</p>" +
      "<p><b>Хаалт/слат:</b> гаргахад слат түрүүлж, хураахад хаалт түрүүлж хөдөлнө (α_max-ийн нөөц). Fowler хаалт эхлээд ар тийш шилжиж (Δc/c — бага эсэргүүцэлтэй өргөлт), дараа нь эргэнэ. Torque shaft тасарвал тэр тал агаарын ачаалалд хураагдана; SFCC APPU-уудыг харьцуулж тэгш бус &gt; " + HL.asym + "° бол <b>WTB</b>-ээр түгжинэ. Өнхрөх момент C_l ≈ k·(δ_L − δ_R)-ыг элерон+спойлерын нөөц C_l,max-тай харьцуулна.</p>" +
      "<p>Бүх тоо (коэффициент, талбай, даралт, хязгаар) — сургалтын утга; бодит нислэг, техникийн үйлчилгээнд тухайн онгоцны AMM/FCOM-ыг мөрдөнө. Автомат нисгэгч, нислэгийн динамикийг энэ лаб хамрахгүй.</p>",
    safety: "Удирдлагын гадаргууг газар хөдөлгөхөөс өмнө гадаргуу, хаалт, слатын ойр хүн, багаж байхгүйг шалгаж «flight controls — clear» гэж зарлана; гидравлик даралт өгөхдөө гадаргуу гэнэт саармаг руу үсрэх аюултай. Хаалтын механизм дээр ажиллахдаа хаалтын хөшүүргийг түгжиж, PCU-ийн цахилгааныг салгаж, тэмдэглэгээ (tag) өлгөнө. Гадаргууг гараар хөдөлгөхөд PCU-ийн bypass горимыг AMM-ийн дагуу хийнэ.",
    steps: ["Гадаргуу сонгож q, α, δ-д H-ийг хэмжиж бичих (≥ 3)", "Нэг PCU-тэй үеийн blowdown өнцгийг таамаглаж шалгах", "Гар удирдлагын хүчийг CS-25.143(d)-тэй тулгах", "Хаалт/слат 0 → FULL → 0: слат түрүүлж гарч, хаалт түрүүлж орохыг ажиглах", "Torque shaft тасрахад APPU → WTB түгжилтийг ажиглах", "WTB ажиллахгүй үеийн тэгш бус байдал, өнхрөх нөөцийг үнэлэх", "Дүгнэх"],
    params: [
      { k: "task", n: "Даалгавар", opts: [["hm", "Нугасны момент, PCU, мэдрэмж"], ["hl", "Хаалт/слат, тэгш бус байдал"]], v: "hm" },
      { k: "srf", n: "Гадаргуу", opts: Object.keys(SRF).map((k) => [k, SRF[k].n]), v: "ail" },
      { k: "V", n: "Хурд (EAS)", u: "kt", min: 100, max: 350, step: 5, v: 250 },
      { k: "alpha", n: "Орчны α (рудерт β)", u: "°", min: -10, max: 15, step: 0.5, v: 2 },
      { k: "dc", n: "Команд δ (+ TE доош / спойлер дээш)", u: "°", min: -30, max: 50, step: 1, v: 10 },
      { k: "act", n: "PCU-ийн төлөв", opts: Object.keys(ACTM).map((k) => [k, ACTM[k]]), v: "2" },
      { k: "pred", n: "Таамаг: тогтох өнцөг (хамгийн их команд)", u: "°", min: -40, max: 50, step: 0.5, v: 20 },
      { k: "lev", n: "Хаалтын хөшүүрэг", opts: CONF.map((c, i) => [i, `CONF ${c[0]} (S ${c[1]}° / F ${c[2]}°)`]), v: 0 },
      { k: "fl", n: "Хаалтын гэмтэл", opts: [["none", "Хэвийн"], ["disc", "Зүүн torque shaft тасарсан"], ["wtb", "Тасарсан + WTB ажиллахгүй"], ["mot", "PCU-ийн нэг мотор (гидро) алга"]], v: "none" },
      { k: "ts", n: "Хугацааны хурдасгал", opts: [[1, "×1"], [4, "×4"], [10, "×10"]], v: 4 },
    ],
    actions: [{ k: "rec", n: "Бичих", pri: true, icon: "rec" }, { k: "chk", n: "Таамаг шалгах", icon: "check" }, { k: "fix", n: "Засвар: shaft холбох, WTB reset", icon: "play" }, { k: "eval", n: "Дүгнэх", icon: "info" }],
    chart: { x: "δ, °", y: "−H, кН·м", series: [{ n: "−H(δ)", c: "#2563eb" }, { n: "Одоогийн цэг", c: "#dc2626" }] },
    cols: ["Гадаргуу", "PCU", "V, kt", "α, °", "Команд, °", "δ, °", "H, кН·м", "H_max, кН·м", "F, Н", "CS-25.143"],
    view: { pos: [3.6, 9.6, 11.0], target: [0.4, 1.8, -1.8] },
    reset() { dS = 0; dRate = 0; recN = 0; predOk = null; manF = null; t = 0; sl = [0, 0]; fl = [0, 0]; locked = false; asymSeen = false; hist = []; maxAsym = 0; rollPct = 0; extDone = retDone = false; applyFl(); X.result(null); setChart(); pose(); drawBd(); },
    onParam(k) {
      if (k === "fl") { applyFl(); locked = false; X.note(`Хаалтын төлөв: ${{ none: "хэвийн", disc: "зүүн torque shaft тасарсан — хөшүүргийг хөдөлгөж ажигла", wtb: "тасарсан ба WTB ажиллахгүй", mot: "нэг мотор — хурд хагас" }[P.fl] || ""}${disc && fl[1] < 5 ? " (хаалт гарсан үед сонговол агаарын ачааллаар хураагдах нь илүү тод харагдана)" : ""}`); }
      if (k === "task") { if (P.task === "hl" && +P.V > 200) X.setParam("V", 180); X.note(P.task === "hl" ? "Хаалтын хөшүүргийг шат шатаар хөдөлгөж слат/хаалтын дарааллыг ажигла (V = 180 kt)" : "Гадаргуу, хурд, PCU-ийн төлвийг сонгож H-ийг хэмж"); }
      if (k === "act" && P.act === "man" && !sp().man) X.note(`${sp().n}-д гар удирдлагын горим байхгүй — гидравлик алдагдвал чөлөөт хөвнө`, true);
      if (k === "srf") dS = 0;
      if (k !== "pred" && k !== "ts" && k !== "lev") setChart();
      drawBd();
    },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "chk") check();
      else if (k === "fix") { X.setParam("fl", "none"); applyFl(); locked = false; fl[0] = fl[1] = Math.min(fl[0], fl[1]); X.note("Torque shaft холбогдож WTB reset хийгдэв (газар, AMM-ийн дагуу) — хоёр тал ижил байрлалд"); }
      else if (k === "eval") X.result(evalAll());
      drawBd();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const ts = clamp(+P.ts || 1, 1, 10); t += dt * ts;
      surfTick(dt); for (let i = 0; i < ts; i++) hlTick(dt);
      if (!Number.isFinite(dS)) dS = 0; for (let i = 0; i < 2; i++) { if (!Number.isFinite(fl[i])) fl[i] = 0; if (!Number.isFinite(sl[i])) sl[i] = 0; }
      pose();
      if (gc(dt) && P.task === "hl") { hist.push([+t.toFixed(1), +fl[0].toFixed(2), +fl[1].toFixed(2), +((sl[0] + sl[1]) / 2).toFixed(2)]); if (hist.length > 600) hist.shift(); X.plot(0, hist[hist.length - 1][0], hist[hist.length - 1][1]); X.plot(1, hist[hist.length - 1][0], hist[hist.length - 1][2]); X.plot(2, hist[hist.length - 1][0], hist[hist.length - 1][3]); }
      if (gt(dt)) { drawBd(); if (P.task !== "hl") X.plotSet(1, [[dS, -Hn(sp(), dS, act()) / 1e3]]); }
    },
    read() { const s = sp(), a = act(), F = a === "man" ? manF : pilotF(s, a, dS); return [["q", nf(qd() / 1e3, 2), "кПа"], ["δ команд / бодит", `${sg(cmd(), 1)} / ${sg(dS, 1)}`, "°"], ["H", sg(Hn(s, dS, a) / 1e3, 2), "кН·м"], ["H_max", nf(capNow(s, a) / 1e3, 2), "кН·м"], ["Хөдлөх хурд", nf(Math.abs(dRate), 1), "°/с"], ["Нисгэгчийн хүч", F == null ? "—" : nf(F, 0), "Н"], ["Слат L/R", `${nf(sl[0], 1)} / ${nf(sl[1], 1)}`, "°"], ["Хаалт L/R", `${nf(fl[0], 1)} / ${nf(fl[1], 1)}`, "°"], ["Өнхрөх нөөц зарцуулалт", nf(rollPct, 0), "%"], ["WTB", locked ? (wtbFail ? "INOP" : "ТҮГЖСЭН") : "чөлөөтэй"]]; },
    busy: () => Math.abs(dRate) > 0.05 || (!locked && Math.abs(fl[1] - CONF[clamp(+P.lev | 0, 0, 5)][2]) > 0.05),   // WTB түгжсэн бол зорилтод хүрэхгүй
    snap: () => ({ dS, sl, fl, locked, recN, predOk, manF, asymSeen, maxAsym, extDone, retDone, t, hist: hist.slice(-300) }),
    load(s) {
      if (!s || typeof s !== "object") return; dS = num(s.dS, -40, 60, 0); const ar = (v) => (Array.isArray(v) ? [num(v[0], 0, 40, 0), num(v[1], 0, 40, 0)] : [0, 0]);
      sl = ar(s.sl); fl = ar(s.fl); locked = !!s.locked; recN = num(s.recN, 0, 1e4, 0) | 0; predOk = s.predOk == null ? null : !!s.predOk; manF = s.manF == null ? null : num(s.manF, 0, 1e6, 0);
      asymSeen = !!s.asymSeen; maxAsym = num(s.maxAsym, 0, 40, 0); extDone = !!s.extDone; retDone = !!s.retDone; t = num(s.t, 0, 1e6, 0);
      hist = Array.isArray(s.hist) ? s.hist.slice(-300).filter((h) => Array.isArray(h) && h.length === 4).map((h) => h.map((v) => num(v, -1e6, 1e6, 0))) : []; applyFl(); setChart(); pose(); drawBd();
    },
    dispose() { for (const m of [hiM, movM, wtbOn, wtbOff, shOk, shBad]) m.dispose(); },   // сольж хэрэглэдэг материал — тухайн үед mesh-д холбогдоогүй байж болно
  };
  return I;
};

L.sim("asys", (X, mode, sub) => (MD[mode] || MD.hyd)(X, sub));
})();
