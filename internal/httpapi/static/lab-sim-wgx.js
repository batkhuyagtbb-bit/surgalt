/* surgalt.mn — лабораторийн хөдөлгүүр «wgx»: Вагон судлал 6–10 (ангилал «wagonsci»), 1520 мм цариг, их сургуулийн «Вагон», «Вагоны тоормос»,
   «Вагоны цахилгаан ба уур амьсгалын тоноглол», «Техникийн оношилгоо» хөтөлбөрийн түвшин.
   brake — 4 тэнхлэгт ачааны вагоны тоормосны хөшүүргийн дамжуулгын тооцоо (prb нь пневматик ажиллагааг 3D-ээр хийсэн — энд хүч, харьцаа):
           цилиндр Ø356, горимын даралт (хоосон/дунд/ачаатай/авторежим), ЗР 78 л-тэй тэнцэх даралт, P_шт = F·p·η_ц − (F₁ + Ж·l + F₂),
           n = 4·(a/b)·(c+d)/d, K = n·η·P_шт/8, ϑ = ΣK/Q, φ_к(K, v) (чугун/композит), гулсалтгүй нөхцөл, ишний гаралт l = n·δ + l_уян ба
           авторегулятор, динамометрээр K хэмжиж дамжуулгын АҮК η олох; seed — бодит η, анхны завсар, элэгдэл
   coupl — СА-3 автохолбогч ба шингээгч аппарат: хоёр вагоны мөргөлдөөн μẍ = −F(x/2) (2 аппарат цуваа), ачаалах/буцах муруйн гистерезис
           (пүрш-үрэлтийн, металл-керамик, эластомер — хурдаас хамаарах), шингээсэн энерги, F_max, явалт дуусахад хатуу цохилт; түгжээ, түгжээ
           баригч, салгах хөшүүрэг; холбогчийн тэнхлэгийн өндөр 950–1080 мм, зөрүү ≤ 100 мм (seed), зөвшөөрөгдөх хурд (сургалтын ≤ 5 км/ц)
   elec  — зорчигчийн вагоны 110 В тогтмол гүйдлийн хангамж: тэнхлэгийн генератор (залгагдах хурд — seed), хүчдэлийн тохируулагч (U_цэн),
           аккумулятор (SOC, E(SOC), дотоод эсэргүүцэл, хэт цэнэглэлт), 6 ачааллын салаа, гал хамгаалагч (seed гэмтэл), 20 цагийн аяллын хурдны
           профиль (зогсоол, шөнө, хилийн удаан зогсоол); хэлхээний диаграм (идэвхтэй салаа гэрэлтэнэ)
   hvac  — купе вагоны дулааны баланс Q = Σk·F·Δt + ρ·c·L·Δt − Q_зорч − Q_нар, хоёр зангилаат RC загвар (агаар + бүтэц), халаагуур (нүүрсэн усан
           бойлер — инерцтэй, цахилгаан — хурдан), хөргөгч, термостат, CO₂-ийн тэнцвэр dC/dt = (N·G − L·(C − C₀))/V; агаарын урсгалын бөөмс
   diag  — элэгдэл (прокат, гребень, колодк, үрэлтийн шаантаг) гүйлтээр — шугаман + seed хэлбэлзэл, шугаман регресс → хязгаарт хүрэх гүйлт;
           хажуугийн рамын ядрах ан цав: Парисын хууль da/dN = C·ΔK^m, ΔK = Y·Δσ·√(πa), a_c = (K_IC/(Y·σ_max))²/π, илрүүлэх магадлал POD(a),
           үзлэгийн интервалын Монте-Карло (seed) → эвдрэлийн магадлал ба зардал
   Норм, тоон утга: итгэлтэй нормоос бусад нь СУРГАЛТЫН УТГА (горим бүрийн kit/theory-д тэмдэглэв). Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд.
   Нэгж: 1 = 1 дм; том биетийг масштабтай диорамаар. Кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо —
   зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GR = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
// итгэлгүй өгөгдөл: тоо — муж руу хавчина, сонголт — жагсаалтаас
const num = (v, a, b, d) => clamp(fin(typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? +v : NaN, d), a, b);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v), s = a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); return (v < 0 && +s !== 0 ? "−" : "") + s; };
const grp = (v) => Number.isFinite(v) ? (v < 0 ? "−" : "") + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const OK = (b) => b ? "✓" : "✗";
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
let seedCtr = 0;
const newSeed = () => ((Date.now() ^ Math.imul(++seedCtr, 0x9E3779B1)) >>> 0) || 1;
const subSeed = (sd, k) => ((sd ^ Math.imul(k + 1, 0x85EBCA6B)) >>> 0) || 1;
const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
// x тэнхлэгийн дагуух цилиндр: байрлалаас −x тийш len (cylX) · төвөөрөө x (cylXc) ба z (cylZc) тэнхлэгийн дагуу
const cylX = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.rotation.z = Math.PI / 2; return m; };
const cylXc = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.z = Math.PI / 2; return m; };
const cylZc = (X, r, len, c, o = {}) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.x = Math.PI / 2; return m; };
function inst(X, geo, m, list, cols, parent) {
  const im = new T.InstancedMesh(geo, m, Math.max(1, list.length)), o = new T.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6] || 0, q[7] || 0, q[8] || 0); o.scale.set(q[3] ?? 1, q[4] ?? 1, q[5] ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    if (cols) im.setColorAt(i, X.col(cols[i % cols.length])); });
  im.instanceMatrix.needsUpdate = true; (parent || X.g).add(im); return im;
}
/* ---------- динамик InstancedMesh, сегмент ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
const XV = T ? new T.Vector3(1, 0, 0) : null, _e = T ? new T.Euler() : null;
function imesh(X, geo, mt, n, parent, col) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); for (let i = 0;
  i < Math.max(1, n); i++) hide(m, i); if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); } return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function put3(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx, ry, rz, "XYZ"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// bar — x тэнхлэгийн дагуух нэгж урттай дам (төвөөрөө); seg(bar, a, b) — хоёр цэгийн хооронд байрлуулна (кадр бүрд шинэ объектгүй)
const bar = (X, t, c, o, parent) => { const m = new T.Mesh(new T.BoxGeometry(1, t, t), typeof c === "string" ? X.mat(c, o || {}) : c); (parent || X.g).add(m); return m; };
function seg(m, ax, ay, az, bx, by, bz) {
  _v.set(bx - ax, by - ay, bz - az); const l = _v.length(); if (l < 1e-6) { m.visible = false; return; }
  m.visible = true; m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); m.quaternion.setFromUnitVectors(XV, _v.multiplyScalar(1 / l)); m.scale.x = l;
}
/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function line2(c, pts, col, lw = 2, dash) { c.strokeStyle = col; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
  if (dash) c.setLineDash([]); }
/* ---------- 3D хэрэгсэл ---------- */
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.38, 0, -0.06); g.add(leg); });
  return { g, scr };
}
// манометр (1 эсвэл 2 зүүтэй): {g, set(v, v2)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, lo = o.min ?? 0, hi = o.max ?? 10, st = o.step || (hi - lo) / 5, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const ang = (v) => (-135 + 270 * (v - lo) / (hi - lo)) * D2R;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, ang(o.red) - Math.PI / 2, ang(hi) - Math.PI / 2); c.stroke(); }
  for (let v = lo; v <= hi + 1e-9; v += st / 5) { const a = ang(v), maj = Math.abs((v - lo) / st - Math.round((v - lo) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4;
    c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = lo; v <= hi + 1e-9; v += st) { const a = ang(v); c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "бар", 0, 46); if (o.title) { c.font = F(17, 700); c.fillText(o.title, 0, 72); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.063; g.add(face);
  const mk = (cc, z) => { const ng = new T.BoxGeometry(0.02, r * 0.8, 0.006); ng.translate(0, r * 0.8 / 2 - r * 0.1, 0); const n = new T.Mesh(ng, X.mat(cc, { r: 0.4 })); n.position.z = z; g.add(n); return n; };
  const n1 = mk(o.c1 || "#dc2626", 0.072), n2 = o.two ? mk(o.c2 || "#111827", 0.078) : null;
  const cl = (v) => clamp(fin(v, lo), lo - 0.02 * (hi - lo), hi * 1.04);
  return { g, set(v, v2) { n1.rotation.z = -ang(cl(v)); if (n2 && v2 != null) n2.rotation.z = -ang(cl(v2)); } };
}
// бөөмсийн систем (ShaderMaterial): нэг draw call, бөөм бүр өөрийн өнгө, тунгалаг, хэмжээтэй
function ptsys(X, n, o = {}) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("pcol", new T.BufferAttribute(pc, 3)); geo.setAttribute("alpha", new T.BufferAttribute(al, 1)); geo.setAttribute("psize",
    new T.BufferAttribute(sz, 1));
  const m = new T.ShaderMaterial({ uniforms: { uS: { value: o.scale || 700 } }, transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: "attribute vec3 pcol; attribute float alpha; attribute float psize; uniform float uS; varying vec3 vC; varying float vA; void main(){ vC = pcol; vA = alpha; vec4 mv = modelViewMatrix * " +
      "vec4(position, 1.0); gl_PointSize = clamp(psize * uS / max(0.2, -mv.z), 1.0, 96.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r)); }" });
  const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 6; (o.parent || X.g).add(p);
  return { p, pos, pc, al, sz, n, upd() { for (const k of ["position", "pcol", "alpha", "psize"]) geo.attributes[k].needsUpdate = true; } };
}
/* ---------- төмөр зам, дугуйн хос, тэрэг 18-100 (s — нэгж/м масштаб) ---------- */
function trackKit(X, o = {}) {
  const s = o.s || 1, x0 = o.x0 ?? -8, x1 = o.x1 ?? 8, rt = o.rt ?? 0.18 * s, hr = Math.min(0.15 * s, rt * 0.75), ys = rt - hr, sp = 0.55 * s, z0 = o.z || 0;
  const n = Math.max(2, Math.floor((x1 - x0) / sp)), sl = [];
  for (let i = 0; i < n; i++) sl.push([x0 + sp * (i + 0.5), 0, z0]);
  const slM = inst(X, new T.BoxGeometry(0.25 * s, Math.max(0.01, ys), 2.75 * s).translate(0, Math.max(0.01, ys) / 2, 0), X.mat("#6b5d4f", { r: 0.9 }), sl);
  X.add(X.box(x1 - x0, 0.012, 3.3 * s, "#8b857a", { r: 0.95 }), (x0 + x1) / 2, 0, z0);
  const rails = [-1, 1].map((k) => X.add(X.box(x1 - x0, hr, 0.072 * s, "#a1a1aa", { m: 0.85, r: 0.3 }), (x0 + x1) / 2, ys, z0 + k * 0.79 * s));
  return { sl: slM, rails, rt };
}
// дугуйн профиль (r, y): y — тэнхлэгийн дагуу (−гадна тал … +гребень), тойргийн радиус 0.4785 м, конус 1:20; pw — прокат, fw — гребень нимгэрэлт (м)
function wheelPts(pw = 0, fw = 0) {
  const r0 = 0.4785, P = [[0.1, -0.07], [0.3, -0.07], [r0 - 0.0065, -0.068], [r0 - 0.003, -0.06]];
  for (let y = -0.05; y <= 0.0251; y += 0.0125) { const w = Math.abs(y) < 0.036 ? pw * (1 - (y / 0.036) ** 2) : 0; P.push([r0 + y / 20 - w, y]); }
  P.push([r0 + 0.005, 0.031 + fw], [r0 + 0.018, 0.041 + fw], [r0 + 0.028, 0.052 + fw * 0.5], [r0 + 0.027, 0.059], [r0 + 0.014, 0.067], [r0 - 0.012, 0.072], [0.3, 0.075], [0.1, 0.075]);
  return P;
}
const wheelGeo = (s, pw, fw) => new T.LatheGeometry(wheelPts(pw, fw).map(([r, y]) => new T.Vector2(r * s, y * s)), 44);
function wheelset(X, s = 1, o = {}) {
  const g = new T.Group(), wm = o.wm || X.mat("#6b7280", { m: 0.75, r: 0.35, side: 2 }), wg = o.wg || wheelGeo(s);
  g.add(cylZc(X, 0.085 * s, 2.2 * s, o.ac || "#52525b", { m: 0.7, r: 0.4, seg: 20 }));
  const wheels = [-1, 1].map((k) => { const w = new T.Mesh(wg, wm); w.position.z = k * 0.79 * s; w.rotation.x = -k * Math.PI / 2; g.add(w); return w; });
  inst(X, new T.BoxGeometry(0.04 * s, 0.76 * s, 0.006 * s), X.mat("#e5e7eb", { r: 0.5 }), [-1, 1].flatMap((k) => [0, 1].map((i) => [0, 0, k * 0.868 * s, 1, 1, 1, 0, 0, i * Math.PI / 2])), null, g);
  return { g, wheels };
}
// хажуугийн рамын контур (м, тэнхлэгийн төвөөс): букс-ын эрүү, рессорын төв нүх, 2 хажуугийн цонх
function sfShape() {
  const O = [[-1.25, 0.22], [1.25, 0.22], [1.25, -0.04], [1.06, -0.04], [1.06, 0.1], [0.79, 0.1], [0.79, -0.04], [0.62, -0.04], [0.38, -0.36], [-0.38, -0.36], [-0.62, -0.04], [-0.79, -0.04], [-0.79, 0.1], [-1.06, 0.1],
    [-1.06, -0.04], [-1.25, -0.04]];
  const sh = new T.Shape(O.map(([x, y]) => new T.Vector2(x, y)));
  const H = [[[-0.28, -0.27], [0.28, -0.27], [0.28, 0.14], [-0.28, 0.14]], [[0.36, 0.14], [0.68, 0.14], [0.68, 0.03], [0.44, -0.2], [0.36, -0.2]], [[-0.36, 0.14], [-0.36, -0.2], [-0.44, -0.2], [-0.68, 0.03], [-0.68,
    0.14]]];
  H.forEach((h) => sh.holes.push(new T.Path(h.map(([x, y]) => new T.Vector2(x, y)))));
  return sh;
}
const sfGeo = (s, d = 0.12) => { const g = new T.ExtrudeGeometry(sfShape(), { depth: d, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -d / 2); g.scale(s, s, s); return g; };
function bogie(X, o = {}) {
  const s = o.s || 1, rt = o.rt ?? 0.18 * s, AY = rt + 0.4785 * s, g = new T.Group(); g.position.x = o.x || 0; (o.parent || X.g).add(g);
  const sg = sfGeo(s), sm = X.mat(o.fc || "#3a3f47", { m: 0.35, r: 0.6 });
  const frames = [-1, 1].map((k) => { const m = new T.Mesh(sg, sm); m.position.set(0, AY, k * 1.018 * s); g.add(m); return m; });
  g.add(at(X.box(0.38 * s, 0.3 * s, 2.36 * s, o.bc || "#454b55", { m: 0.35, r: 0.55 }), 0, AY + 0.02 * s, 0));
  g.add(at(X.cyl(0.16 * s, 0.16 * s, 0.03 * s, "#71717a", { m: 0.6 }), 0, AY + 0.32 * s, 0));
  inst(X, new T.CylinderGeometry(0.05 * s, 0.05 * s, 0.27 * s, 12).translate(0, 0.135 * s, 0), X.mat("#a16207", { m: 0.5, r: 0.45 }), [-1, 1].flatMap((k) => [-0.19, -0.065, 0.065, 0.19].map((dx) => [dx * s,
    AY - 0.26 * s, k * 1.018 * s])), null, g);
  inst(X, new T.BoxGeometry(0.27 * s, 0.25 * s, 0.24 * s).translate(0, -0.025 * s, 0), X.mat("#27272a", { m: 0.5, r: 0.5 }), [-1, 1].flatMap((k) => [-0.925, 0.925].map((dx) => [dx * s, AY, k * 1.018 * s])), null, g);
  const ws = [-0.925, 0.925].map((dx) => { const w = wheelset(X, s, o); w.g.position.set(dx * s, AY, 0); g.add(w.g); return w; });
  return { g, ws, frames, AY };
}

// зорчигчийн (купе) вагоны огтлол 1:8 (1 нэгж = 0.8 м): газар, зам (дэр гүйнэ), тэргэнцэр, рам, шал, хана, цонх, купе, орон — elec, hvac
function coachKit(X, o = {}) {
  const S = o.s || 1.25, RT = o.rt ?? 0.225, FL = RT + 1.3 * S, TOP = 4.9, K = { S, RT, FL, TOP };
  X.add(X.box(16.4, 0.012, 4.4, "#8b857a", { r: 0.95 }), 0, 0, 0);
  [-1, 1].forEach((k) => X.add(X.box(16.4, 0.15, 0.09, "#a1a1aa", { m: 0.85, r: 0.3 }), 0, 0.075, k * 0.99));
  K.slp = imesh(X, new T.BoxGeometry(0.31, 0.075, 3.4).translate(0, 0.0375, 0), X.mat("#6b5d4f", { r: 0.9 }), 24);
  K.scroll = (sx) => { for (let i = 0; i < 24; i++) put(K.slp, i, -8.2 + ((((i * 0.69 - sx) % 16.56) + 16.56) % 16.56), 0, 0); U(K.slp); };
  K.bg = bogie(X, { s: S, rt: RT, x: -6.0 });
  const metal = X.mat("#3f4651", { m: 0.45, r: 0.55 }), wallC = X.mat("#1e5a8c", { r: 0.55 }), inner = K.inner = X.mat("#e7dcc8", { r: 0.7 }), berth = X.mat("#7c2d12", { r: 0.8 });
  X.add(X.box(11.0, 0.45, 3.6, metal), -2.5, FL - 0.45, 0);
  X.add(X.box(11.0, 0.06, 3.84, X.mat("#a8a29e", { r: 0.85 })), -2.5, FL, 0);
  X.add(X.box(11.0, TOP - FL, 0.08, wallC), -2.5, FL, -1.92);
  K.winM = own(X, "#93c5fd", { m: 0.1, r: 0.15, e: "#1e3a5f", ei: 0.25 });
  inst(X, new T.BoxGeometry(1.0, 0.9, 0.02), K.winM, [-7.0, -4.5, -2.0, 0.5, 2.2].map((x) => [x, FL + 1.25, -1.87]));
  X.add(X.box(0.08, TOP - FL, 3.84, wallC), 3.0, FL, 0);
  const ceil = X.add(X.box(11.0, 0.04, 3.84, own(X, "#e2e8f0", { op: 0.12 })), -2.5, TOP, 0); ceil.renderOrder = 4;
  X.add(X.box(7.5, TOP - FL, 0.06, inner), -4.25, FL, -0.72);
  [-5.5, -3.0, -0.5].forEach((x) => X.add(X.box(0.06, TOP - FL, 2.64, inner), x, FL, 0.6));
  K.comp = [[-8, -5.5], [-5.5, -3.0], [-3.0, -0.5]];
  K.comp.forEach(([a, b]) => {
    [a + 0.45, b - 0.45].forEach((x) => { X.add(X.box(0.78, 0.12, 2.3, berth), x, FL + 0.55, 0.62); X.add(X.box(0.78, 0.1, 2.3, berth), x, FL + 1.95, 0.62); });
    X.add(X.box(0.7, 0.06, 0.6, inner), (a + b) / 2, FL + 0.95, 1.6);
  });
  K.seats = []; K.comp.forEach(([a, b]) => [a + 0.45, b - 0.45].forEach((x) => K.seats.push([x, FL + 0.67, 0.25], [x, FL + 0.67, 1.0], [x, FL + 2.05, 0.7])));
  return K;
}

const M = {};

/* ======================= brake — тоормосны хөшүүргийн дамжуулга: харьцаа, шахалт, ϑ, ишний гаралт ======================= */
M.brake = (X) => {
  const P = X.p;
  // цилиндр Ø356 (см²), η_ц, суллах пүрш F₁ + Ж·l, тохируулагчийн пүрш F₂ (кН, кН/мм), босоо хөшүүрэг (c+d)/d, вагоны таар/бүтэн масс (т),
  // хортой эзэлхүүн V₀ ба ЗР (л), цэнэглэлт (кгс/см²), нэрлэсэн η — бүгд сургалтын утга (ачааны 4 тэнхлэгт вагоны жишгээр)
  const AC = Math.PI * 35.6 * 35.6 / 4, KG = 0.00980665, ETC = 0.98, F1 = 1.5, ZH = 0.0065, F2 = 1.4, VR = 3.5, TARE = 24, QMX = 94, V0 = 2.5, VZR = 78, PZR = 5.0, PA = 1.033, ETN = 0.9, AMIN = 0.28;
  const MP = { e: 1.6, m: 3.0, l: 4.2 }, MN = { e: "Хоосон", m: "Дунд", l: "Ачаатай", a: "Авторежим" };
  const SH = { c: { n: "Композит", th: [0.14, 0.32], l: [40, 100], nn: [4.8, 6.6], t0: 50, tm: 14, w: [1.2, 2.0], a0: 140, col: "#3b3532" },
    i: { n: "Чугун", th: [0.25, 0.45], l: [75, 125], nn: [8.0, 9.8], t0: 60, tm: 12, w: [2.6, 4.0], a0: 195, col: "#71717a" } };
  const phi = (sh, K, v) => sh === "i" ? 0.6 * (1.6 * K + 100) / (8 * K + 100) * (v + 100) / (5 * v + 100) : 0.44 * (K + 200) / (4 * K + 200) * (v + 150) / (2 * v + 150);
  const pEq = (l) => { const vc = V0 + AC * l / 10000; return ((PZR + PA) * VZR + PA * vc) / (VZR + vc) - PA; };
  const modeP = (m, Q) => m === "a" ? MP.e + (MP.l - MP.e) * clamp((Q - TARE - 4) / (QMX - TARE - 10), 0, 1) : (MP[m] ?? MP.l);
  const nOf = (a) => 4 * a / (500 - a) * VR;
  const Frod = (p, l) => Math.max(0, AC * p * ETC * KG - (F1 + ZH * l + F2));
  function calc(o) {
    const n = nOf(o.a), pm = modeP(o.m, o.Q); let l = 60, p = pm, Pr = 0;
    for (let i = 0; i < 10; i++) { p = Math.min(pm, pEq(l)); Pr = Frod(p, l); l = n * o.gap + 0.6 * Pr; }
    const SK = n * o.eta * Pr, K = SK / 8, W = o.Q * GR, Bw = phi(o.sh, K, 10) * K, lim = o.psi * W / 8;
    return { n, pm, p, l, Pr, SK, K, th: SK / W, a60: phi(o.sh, K, 60) * SK / o.Q, Bw, lim, slide: Bw > lim, eqLim: p < pm - 0.01 };
  }
  let seed = 1, eta = 0.9, gap = 6, wt = 0, km = 0, runs = 0, cyc = 0, on = false, pc = 0, adj = false, dyn = null, svc = 0, cT = null, cA = null, dirty = true, lastPc = -1;
  const Qt = () => TARE + +P.q, shp = () => SH[P.sh] || SH.c;
  const opt = (e) => ({ a: +P.a, m: P.mode, Q: Qt(), sh: P.sh, gap, eta: e, psi: P.wet ? 0.09 : 0.13 });
  function seedInit(sd) { seed = sd >>> 0 || 1; const r = rng(seed); eta = 0.78 + 0.16 * r(); gap = 5 + 3 * r(); wt = 0; km = 0; runs = 0; cyc = 0; on = false; pc = 0; adj = false; dyn = null; svc = 0; }
  function gapFor(lt) { const o = opt(eta), p = Math.min(modeP(o.m, o.Q), pEq(lt)); return clamp((lt - 0.6 * Frod(p, lt)) / nOf(o.a), 2, 30); }

  /* ---- 3D: зам, тэрэг 18-100 ×2, вагоны рам (диорам 1:10 — 1 нэгж = 1 м), тоормосны тоноглол ---- */
  const RT = 0.18, AY = RT + 0.4785, XB = 4.325, XL = 0.3915, ZC = 0.62, CYY = 0.92, XF = 0.25, XR = -0.75, ZL = ZC - 0.5, YT = 1.04, YM = AY - 0.02, YBo = YM - 0.16;
  trackKit(X, { x0: -8, x1: 8, s: 1, rt: RT });
  const bg = [-XB, XB].map((x) => bogie(X, { s: 1, rt: RT, x }));
  X.tag(bg[1].frames[1], "Тэрэг 18-100 (хажуугийн рам, надрессорын дам нуруу, пүршний багц, дугуйн хос Ø957 мм)");
  const steel = X.mat("#3f4651", { m: 0.45, r: 0.55 });
  X.tag(X.add(X.box(13.92, 0.42, 0.34, steel), 0, 1.0, 0), "Хребтовая (төв) дам нуруу — тоормосны цилиндр, хөшүүргийг рамд бэхэлнэ");
  // огтлол: рамын ойрын (+z) хагасыг харуулахгүй — доод тоноглол харагдана
  X.add(X.box(13.92, 0.22, 0.12, steel), 0, 1.18, -1.5); X.add(X.box(13.92, 0.03, 0.03, "#f59e0b", { e: "#f59e0b", ei: 0.4 }), 0, 1.4, 0.17);
  [-XB, XB].forEach((x) => X.add(X.box(0.5, 0.36, 1.7, steel), x, 1.0, -0.65));
  [-6.86, 6.86, -2.6, -1.3, 1.3, 2.6].forEach((x, i) => X.add(X.box(i < 2 ? 0.2 : 0.16, i < 2 ? 0.42 : 0.3, 1.7, steel), x, i < 2 ? 1.0 : 1.12, -0.65));
  const floor = X.add(X.box(13.92, 0.05, 1.5, own(X, "#78716c", { op: 0.35 })), 0, 1.42, -0.75); floor.renderOrder = 4;
  X.tag(floor, "Хагас вагоны шал (огтлол, тунгалаг) — 12-132 төрлийн, таар 24 т, даац 70 т (сургалтын)");
  [-1, 1].forEach((k) => { X.add(cylXc(X, 0.08, 0.5, "#52525b", { m: 0.6 }), k * 7.15, RT + 1.04, 0); X.add(X.box(0.26, 0.3, 0.36, "#3f3f46", { m: 0.5 }), k * 7.45, RT + 0.89, 0); });
  // агаарын хэсэг: шугам, төгсгөлийн кран, салгах кран, агаар хуваарилагч, ЗР, авторежим
  const air = X.mat("#1e3a5f", { m: 0.4, r: 0.5 });
  X.tag(X.add(cylXc(X, 0.035, 13.9, air), 0, 0.96, -0.32), "Тоормосны шугам (магистраль) — цэнэглэлт 5.0 кгс/см²");
  [-1, 1].forEach((k) => { X.add(X.box(0.1, 0.1, 0.1, "#dc2626", { m: 0.3 }), k * 6.8, 0.92, -0.32); X.add(X.tube([[k * 6.95, 0.96, -0.32], [k * 7.15, 0.7, -0.25], [k * 7.3, 0.55, -0.2]], 0.035, "#111827",
    { seg: 12 }), 0, 0, 0); });
  X.add(cylZc(X, 0.03, 0.78, air), -1.4, 0.96, 0.07);
  const cock = X.add(X.box(0.14, 0.1, 0.1, "#b91c1c", { m: 0.3 }), -1.4, 0.91, -0.08); X.tag(cock, "Салгах кран — вагоны тоормосыг шугамаас салгана (засварын үед хаана)");
  const dist = X.add(X.rbox(0.42, 0.34, 0.3, 0.04, "#475569", { m: 0.4 }), -1.4, 0.8, 0.5); X.tag(dist, "Агаар хуваарилагч №483: горимын шилжүүлэгч (хоосон/дунд/ачаатай), шугамын даралт буурахад ЗР-аас ТЦ-д агаар өгнө");
  const zr = X.add(cylXc(X, 0.17, 0.86, "#52606d", { m: 0.45, r: 0.45 }), 1.75, 0.9, -0.6); X.tag(zr, "Нөөц (запасный) резервуар 78 л — тоормослоход ТЦ-ийг тэжээнэ");
  X.add(cylZc(X, 0.025, 0.5, air), 1.15, 0.95, -0.35);
  const amode = X.add(X.rbox(0.26, 0.3, 0.26, 0.04, "#0f766e", { m: 0.3 }), -XB + 0.4, 0.72, ZC); X.tag(amode, "Авторежим: тэргийн пүршний суултаар (ачаагаар) ТЦ-ийн даралтыг тасралтгүй тохируулна");
  X.add(X.box(0.04, 0.22, 0.04, "#94a3b8", { m: 0.6 }), -XB + 0.4, 0.5, ZC);
  // тоормосны цилиндр, иш, хэвтээ хөшүүрэг, затяжка, тяга, авторегулятор
  const cylB = X.add(cylX(X, 0.2, 0.6, "#475569", { m: 0.5, r: 0.4, seg: 28 }), 0, CYY, ZC);
  X.add(X.cyl(0.215, 0.215, 0.05, "#334155", { m: 0.5 }), 0, CYY, ZC).rotation.z = Math.PI / 2;
  X.tag(cylB, "Тоормосны цилиндр Ø356 мм (F = 995 см²): ишний хүч P_шт = F·p_ц·η_ц − пүршний эсэргүүцэл");
  const rigM = own(X, "#9ca3af", { m: 0.6, r: 0.4 }), cGrey = X.col("#9ca3af"), cHot = X.col("#f97316");
  const rodM = X.cyl(0.035, 0.035, 1, "#e5e7eb", { m: 0.85, r: 0.25 }); rodM.rotation.z = Math.PI / 2; X.g.add(rodM);
  const levF = new T.Group(), levR = new T.Group(); X.g.add(levF, levR);
  const lfM = X.box(0.05, 0.05, 1, rigM), lrM = X.box(0.05, 0.05, 1, rigM); levF.add(lfM); levR.add(lrM);
  lfM.geometry.translate(0, -0.025, 0); lrM.geometry.translate(0, -0.025, 0);
  X.tag(lfM, "Хэвтээ хөшүүрэг (a + b = 500 мм): цилиндрийн хүчийг a/b харьцаагаар тягад дамжуулна; нүхийг солиход n өөрчлөгдөнө");
  const zat = bar(X, 0.035, rigM), tyF = bar(X, 0.035, rigM), tyR = bar(X, 0.035, rigM); X.tag(zat, "Затяжка — хоёр хэвтээ хөшүүргийн дунд нүхийг холбоно"); X.tag(tyF,
    "Тяга — хэвтээ хөшүүргээс тэргийн босоо хөшүүрэг рүү");
  const reg = new T.Group(); X.g.add(reg); const regB = cylXc(X, 0.07, 0.7, "#0e7490", { m: 0.4 }); reg.add(regB);
  X.tag(regB, "Авторегулятор (тохируулагч): колодк элэгдэхэд тягын уртыг богиносгож ишний гаралтыг l* утгад барина");
  // тэрэг бүрийн босоо хөшүүрэг ×2, распорка, триангель ×2 (колодктой)
  const shoeM = own(X, SH.c.col, { r: 0.8 }), triM = X.mat("#64748b", { m: 0.5, r: 0.5 });
  const B = [-1, 1].map((sd) => {
    const L = { sd, vi: bar(X, 0.045, rigM), vo: bar(X, 0.045, rigM), sp: bar(X, 0.035, rigM), tri: [], br: bar(X, 0.05, "#3f4651") };
    for (let j = 0; j < 2; j++) {
      const t = new T.Group(); X.g.add(t);
      t.add(cylZc(X, 0.028, 1.66, triM)); [-1, 1].forEach((k) => { const st = bar(X, 0.03, triM, null, t); seg(st, 0, 0, k * 0.8, 0.16, 0, 0); });
      const shoes = [-1, 1].map((k) => { const s = X.box(0.05, 0.3, 0.09, shoeM); s.geometry.translate(0, -0.15, 0); s.position.set(-0.03, 0, k * 0.79); t.add(s); return s; });
      L.tri.push({ g: t, shoes });
    }
    X.tag(L.vi, "Босоо хөшүүрэг (c + d = 400 + 160 мм): триангелийг дугуй руу шахна; (c + d)/d = 3.5");
    X.tag(L.tri[0].shoes[1], "Колодк (композит эсвэл чугун) — триангелийн башмакт бэхлэгдэнэ; нэг талын шахалт, тэрэгт 4 колодк");
    return L;
  });
  const dynG = new T.Group(); X.g.add(dynG); dynG.add(at(X.rbox(0.22, 0.32, 0.16, 0.03, "#facc15", { r: 0.5 }), 0, 0, 0)); const dynS = X.screen(0.18, 0.1, { px: 256, bg: "#0b1220" }); dynS.mesh.position.set(0, 0.22,
    0.085); dynG.add(dynS.mesh);
  X.tag(dynG, "Динамометр: колодк ба дугуйн хооронд хавчиж бодит шахалт K-г хэмжинэ"); dynG.visible = false;
  // самбар: манометр ТЦ, ЗР ба тооцооны дэлгэц
  const pan = stand(X, 6.0, 2.7, 1.75, { px: 1024 }); X.add(pan.g, 1.6, 0, -2.75); X.tag(pan.scr.mesh, "Тооцооны самбар: n, P_шт, K, ϑ, нормын бүс");
  const gTC = gauge(X, { r: 0.5, min: 0, max: 6, step: 1, unit: "кгс/см²", title: "ТЦ", red: 4.5 }); X.add(gTC.g, -2.65, 3.15, -2.72);
  const gZR = gauge(X, { r: 0.42, min: 0, max: 8, step: 2, unit: "кгс/см²", title: "ЗР" }); X.add(gZR.g, -3.8, 3.15, -2.72);
  X.add(X.box(2.4, 1.0, 0.08, "#1f2937", { r: 0.5 }), -3.2, 2.62, -2.8); [-4.1, -2.3].forEach((x) => X.add(X.cyl(0.05, 0.06, 2.62, "#475569", { m: 0.5 }), x, 0, -2.86));
  X.label("Тоормосны цилиндр Ø356", [-0.3, 1.3, ZC]); X.label("Агаар хуваарилагч №483", [-1.6, 0.42, 0.5]); X.label("Нөөц резервуар 78 л", [2.2, 1.72, -0.6]);
  X.label("Хэвтээ хөшүүрэг", [XF + 0.1, 0.62, ZL + 0.3]); X.label("Авторегулятор", [1.75, 0.55, ZL]); X.label("Авторежим", [-XB + 0.4, 1.3, ZC]);
  X.label("Босоо хөшүүрэг, триангель, колодк", [XB - 0.4, 1.35, ZL]);
  X.add(X.box(0.16, 0.12, 0.1, "#334155", { m: 0.5 }), -0.68, CYY - 0.06, ZC);
  const kLbl = X.label("", [XB + 0.47, 0.25, 0.95], { cls: "hot" });

  function layoutStatic() {
    const a = +P.a / 1000; shoeM.color.copy(X.col(shp().col));
    for (const L of B) seg(L.br, L.sd * (XB + 0.19), 0.99, ZL, L.sd * (XB + XL), YT, ZL);
    lfM.scale.z = 0.5; lrM.scale.z = 0.5; lfM.position.z = a - 0.25; lrM.position.z = -0.25;
  }
  // pose — цилиндрийн одоогийн даралт pc-ээр хөшүүргийн байрлал (хөшүүрэг жинхэнэ кинематикаар, колодкийн завсар ×4 томруулсан)
  function pose() {
    const a = +P.a / 1000, b = 0.5 - a, s = smooth(clamp(pc / 0.45, 0, 1)), Pr = Frod(pc, cA.l), e = (cA.n * gap * s + 0.6 * Pr) / 1000;
    const th = Math.asin(clamp(e / 2 / a, -0.95, 0.95)), sn = Math.sin(th), cs = Math.cos(th), gv = 4 * gap / 1000 * (1 - s);
    rodM.position.set(XF + e, CYY, ZC); rodM.scale.y = XF + e;
    levF.position.set(XF + e / 2, CYY, ZC - a); levF.rotation.y = th; levR.position.set(XR, CYY, ZC); levR.rotation.y = -th;
    seg(zat, XR + e / 2, CYY, ZC - a, XF + e / 2, CYY, ZC - a);
    const pF = [XF + e / 2 - b * sn, ZC - a - b * cs], pR = [XR + 0.5 * sn, ZC - 0.5 * cs];
    for (const L of B) {
      const sd = L.sd, d = sd > 0 ? Math.max(0, b * sn - e / 2) : 0.5 * sn, ti = sd * (XB - XL) - sd * d, to = sd * (XB + XL);
      const mi = sd * (XB - XL + gv), mo = sd * (XB + XL - gv), bi = mi + (mi - ti) * 0.4, bo = mo + (mo - to) * 0.4;
      seg(L.vi, ti, YT, ZL, bi, YBo, ZL); seg(L.vo, to, YT, ZL, bo, YBo, ZL); seg(L.sp, bi, YBo, ZL, bo, YBo, ZL);
      L.tri[0].g.position.set(mi, YM, 0); L.tri[1].g.position.set(mo, YM, 0);
      L.tri[0].g.rotation.y = sd > 0 ? 0 : Math.PI; L.tri[1].g.rotation.y = sd > 0 ? Math.PI : 0;
      if (sd > 0) seg(tyF, pF[0], CYY, pF[1], ti, YT, ZL); else seg(tyR, pR[0], CYY, pR[1], ti, YT, ZL);
    }
    reg.position.set(lerp(pF[0], XB - XL, 0.38), lerp(CYY, YT, 0.38), lerp(pF[1], ZL, 0.38)); reg.quaternion.copy(tyF.quaternion);
    rigM.color.copy(cGrey).lerp(cHot, clamp(Pr / 42, 0, 1));
    gTC.set(pc); gZR.set(PZR - pc * (V0 + AC * cA.l / 10000 * s) / VZR);
    const contact = pc > 0.45; kLbl.show(contact); if (contact) kLbl.set(`K ≈ ${nf(cA.K * clamp((pc - 0.45) / Math.max(0.1, cA.p - 0.45), 0, 1), 1)} кН`);
    dynG.position.set(XB + XL + 0.1, AY - 0.05, 1.05); dynG.visible = !!dyn;
  }
  function drawPanel() {
    const N = shp(), c = cT, ca = cA;
    pan.scr.set((g, W, H) => {
      txt(g, `${MN[P.mode] || ""} горим · ${N.n} колодк · Q = ${nf(Qt(), 0)} т`, 26, 38, { f: F(34, 800), c: "#93c5fd" });
      txt(g, on ? "ТООРМОСЛОСОН" : "СУЛЛАСАН", W - 26, 38, { f: F(28, 800), c: on ? "#fb923c" : "#4ade80", a: "right" });
      let y = 96; const kv = (k, v, col) => { txt(g, k, 26, y, { f: F(26, 700), c: "#cbd5e1" }); txt(g, v, W - 26, y, { f: F(28, 800), c: col || "#f8fafc", a: "right" }); y += 42; };
      kv("Цилиндрийн даралт (горим / тэнцэх)", `${nf(c.p, 2)} кгс/см²${c.eqLim ? " — ЗР-тай тэнцсэн!" : ""}`, c.eqLim ? "#fbbf24" : null);
      kv("Хөшүүргийн харьцаа n = 4·(a/b)·3.5", `${nf(c.n, 2)}  (a = ${+P.a} мм, b = ${500 - +P.a} мм)`, c.n >= N.nn[0] && c.n <= N.nn[1] ? "#4ade80" : "#fbbf24");
      kv("Ишний хүч P_шт · ишний гаралт", `${nf(c.Pr, 1)} кН · ${nf(c.l, 0)} мм`, c.l >= N.l[0] && c.l <= N.l[1] ? null : "#f87171");
      kv("Колодкийн шахалт K · ΣK (η = 0.90)", `${nf(c.K, 1)} кН · ${nf(c.SK, 0)} кН`);
      kv("Саатуулалт (60 км/ц) · гулсалт (10 км/ц)", `${nf(c.a60, 2)} м/с² · ${c.slide ? "ГУЛСАНА" : "үгүй"}`, c.slide || c.a60 < AMIN ? "#f87171" : "#4ade80");
      kv("Динамометр: бодит K · η", dyn ? `${nf(dyn.K, 1)} кН · ${nf(dyn.eta, 2)}` : "хэмжээгүй", dyn ? (dyn.eta < 0.85 ? "#f87171" : "#4ade80") : "#94a3b8");
      const x0 = 40, x1 = W - 40, yb = H - 54, sc = (v) => x0 + (x1 - x0) * clamp(v / 0.8, 0, 1);
      g.fillStyle = "#1e293b"; g.fillRect(x0, yb - 16, x1 - x0, 32); g.fillStyle = "rgba(34,197,94,.45)"; g.fillRect(sc(N.th[0]), yb - 16, sc(N.th[1]) - sc(N.th[0]), 32);
      g.fillStyle = "#f8fafc"; g.fillRect(sc(c.th) - 4, yb - 24, 8, 48); if (dyn) { g.fillStyle = "#fb923c"; g.fillRect(sc(ca.th) - 3, yb - 20, 6, 40); }
      txt(g, `ϑ = ΣK/Q = ${nf(c.th, 3)}   норм ${N.th[0]}…${N.th[1]} (сургалтын)`, W / 2, yb - 38, { f: F(24, 800), c: "#e2e8f0", a: "center" });
    });
  }
  function setChart() {
    const base = opt(ETN), N = shp();
    ["e", "m", "l", "a"].forEach((m, i) => { const pts = []; for (let q = TARE; q <= QMX + 0.01; q += 5) pts.push([q, +Math.min(1.5, calc(Object.assign({}, base, { m, Q: q })).th).toFixed(4)]); X.plotSet(i, pts); });
    X.chartCfg({ lines: [{ y: N.th[0], n: "норм доод", c: "#16a34a" }, { y: N.th[1], n: "норм дээд", c: "#16a34a" }, { x: Qt(), n: "Q", c: "#64748b" }] });
  }
  function recalc() { cT = calc(opt(ETN)); cA = calc(opt(eta)); dirty = true; setChart(); }
  function regulate() {
    const e = cA.l - +P.lset; if (Math.abs(e) <= 2) return;
    gap = clamp(gap - clamp(e, -10, 10) / cA.n, 2, 30); recalc();
    X.note(`Авторегулятор: ишний гаралт ${nf(e > 0 ? Math.min(e, 10) : Math.max(e, -10), 0)} мм-ээр ${e > 0 ? "богиносгов" : "уртасгав"} → ${nf(cA.l, 0)} мм`);
  }
  function brk() {
    on = !on; adj = false; X.act("brk", { n: on ? "Суллах" : "Тоормослох (бүрэн үйлчилгээний)", on });
    X.note(on ? `Тоормослолт: ТЦ ${nf(cA.p, 2)} кгс/см² хүртэл дүүрнэ (${MN[P.mode] || ""} горим)` : "Суллалт: ТЦ-ийн агаар гарч, суллах пүрш поршенийг буцаана");
  }
  function run() {
    runs++; km += 20000; const N = shp(), r = rng(subSeed(seed, runs)), w = N.w[0] + (N.w[1] - N.w[0]) * r(); wt += w; eta = Math.max(0.7, eta - 0.012 * r());
    if (P.reg) gap = gapFor(+P.lset); else gap = clamp(gap + w, 2, 30);
    recalc(); X.step(4);
    const thick = N.t0 - wt;
    X.note(`Гүйлт ${grp(km)} км: колодк ${nf(w, 1)} мм элэгдэв (зузаан ${nf(thick, 0)} мм)${P.reg ? " — тохируулагч гаралтыг барив" : ` — тохируулагчгүй: ишний гаралт ${nf(cA.l, 0)} мм`}${thick < N.tm ? " · КОЛОДК " +
      "ХЯЗГААРТ ХҮРСЭН — солих!" : ""}`, thick < N.tm || (!P.reg && cA.l > N.l[1]));
  }
  function measure() {
    if (!on || pc < cA.p - 0.02) { X.note("Эхлээд бүрэн тоормослоод (ТЦ-ийн даралт тогтворжсоны дараа) динамометрээр хэмжинэ", true); return; }
    const r = rng(subSeed(seed, 900 + cyc)), K = cA.K * (1 + 0.012 * r.g()); dyn = { K, eta: 8 * K / Math.max(1e-6, cA.n * cA.Pr) };
    X.step(3); dirty = true;
    X.note(`Динамометр: K = ${nf(K, 1)} кН (тооцоо η = 0.90-ээр ${nf(cT.K, 1)} кН) → дамжуулгын АҮК η = ${nf(dyn.eta, 2)}${dyn.eta < 0.85 ? " — хэт бага: холбоосыг тослож, элэгдсэн втулка солих" : ""}`, dyn.eta < 0.85);
  }
  function service() {
    svc++; eta = 0.93; wt = 0; gap = P.reg ? gapFor(+P.lset) : 6; dyn = null; recalc();
    X.note("Засвар үйлчилгээ: хөшүүргийн холбоосыг тосолж элэгдсэн втулка, колодкийг шинээр солив (η ≈ 0.93) — дахин динамометрээр шалга");
  }
  function record() {
    const c = cA; X.row([MN[P.mode] || "", Qt(), shp().n, +nf(c.n, 2), +nf(c.p, 2), Math.round(c.l), +nf(c.Pr, 1), +nf(c.SK, 0), +nf(c.th, 3), +nf(c.a60, 2), c.slide ? "гулсана" : "үгүй"]);
    if (X.rows.length >= 3) X.step(2);
  }
  function summary() {
    const N = shp(), c = cA, s = [
      [c.th >= N.th[0] && c.th <= N.th[1], 20, `ϑ = ${nf(c.th, 3)} (бодит η = ${nf(eta, 2)}) — норм ${N.th[0]}…${N.th[1]}`],
      [!c.slide, 15, `гулсалтгүй: φ_к·K = ${nf(c.Bw, 2)} ≤ ψ·q = ${nf(c.lim, 2)} кН`], [c.a60 >= AMIN, 15, `саатуулалт 60 км/ц-т ${nf(c.a60, 2)} ≥ ${AMIN} м/с²`],
      [c.l >= N.l[0] && c.l <= N.l[1], 15, `ишний гаралт ${nf(c.l, 0)} мм — ${N.l[0]}…${N.l[1]} мм`], [c.n >= N.nn[0] && c.n <= N.nn[1], 10,
        `n = ${nf(c.n, 2)} ${N.n.toLowerCase()} колодкт тохирсон (${N.nn[0]}…${N.nn[1]})`],
      [!!dyn, 10, "динамометрээр бодит шахалтыг хэмжсэн"], [eta >= 0.85, 5, `дамжуулгын АҮК η = ${nf(eta, 2)} ≥ 0.85`], [X.rows.length >= 3, 10, `${X.rows.length} хувилбар хүснэгтэд бүртгэсэн (≥ 3)`]];
    const sc = s.reduce((a, q) => a + (q[0] ? q[1] : 0), 0); X.step(5);
    X.result(`<b>Тоормосны хөшүүргийн тооцоо — ${sc}/100</b> (${esc(MN[P.mode] || "")} горим, Q = ${nf(Qt(), 0)} т, ${esc(N.n.toLowerCase())} колодк, p_ц = ${nf(c.p, 2)} кгс/см²)<br>` +
      s.map((q) => `${OK(q[0])} ${q[2]}`).join("<br>") + `<br>P_шт = ${nf(c.Pr, 1)} кН, ΣK = ${nf(c.SK, 0)} кН, K = ${nf(c.K, 1)} кН/колодк.` +
      (c.eqLim ? " ⚠️ Ишний гаралт их тул ТЦ-ийн даралт ЗР-тай тэнцэж горимын утгад хүрсэнгүй." : "") + " Нормын бүс — сургалтын утга.");
  }
  const g5 = gate(5);
  const I = {
    title: "Вагоны тоормос: хөшүүргийн харьцаа, колодкийн шахалт, тоормосны коэффициент, ишний гаралт",
    goal: "Ачааны 4 тэнхлэгт хагас вагоны <b>тоормосны хөшүүргийн дамжуулгыг</b> тооцоолох: горимоор цилиндрийн даралт, <b>ишний хүч</b> P<sub>шт</sub>, хэвтээ ба босоо хөшүүргээс <b>харьцаа n</b>, <b>колодкийн " +
      "шахалт K</b> ба <b>тоормосны коэффициент ϑ = ΣK/Q</b>-г нормтой харьцуулж, гулсалтгүй нөхцөл, <b>ишний гаралт</b> ба авторегуляторын ажлыг шалгах; динамометрээр бодит шахалтыг хэмжиж дамжуулгын АҮК-г " +
      "тодорхойлох.",
    kit: ["Ачааны 4 тэнхлэгт хагас вагоны доод хэсэг (12-132 төрлийн, тэрэг 18-100) — диорам 1:10", "Тоормосны цилиндр Ø356 мм, нөөц резервуар 78 л, агаар хуваарилагч №483, авторежим",
      "Хэвтээ хөшүүрэг a + b = 500 мм (нүхний байрлал сонгогдоно), босоо хөшүүрэг 400/160 мм, триангель, 8 колодк", "Авторегулятор (ишний гаралтын тохиргоо l*)", "Динамометр, манометр (ТЦ, ЗР)",
      "Норм: ϑ, ишний гаралт, саатуулалтын доод хязгаар, пүршний хүч, η, ψ — сургалтын утга (ПТО-ны жишгээр)"],
    theory: "<p><b>Ишний хүч:</b> P<sub>шт</sub> = (πd<sub>ц</sub>²/4)·p<sub>ц</sub>·η<sub>ц</sub> − (F<sub>1</sub> + Ж·l<sub>шт</sub> + F<sub>2</sub>); d<sub>ц</sub> = 356 мм (995 см²), η<sub>ц</sub> = 0.98, суллах " +
      "пүрш F<sub>1</sub> = 1.5 кН, Ж = 6.5 Н/мм, тохируулагчийн пүрш F<sub>2</sub> = 1.4 кН (сургалтын).</p>" +
      "<p><b>Хөшүүргийн харьцаа</b> (4 тэнхлэг, нэг талын шахалт, 8 колодк): хэвтээ хөшүүрэг — цилиндрийн нүхнээс затяжка хүртэл a, затяжкаас тяга хүртэл b (a + b = 500 мм); босоо хөшүүрэг (c + d)/d = (400 + 160)/160 " +
        "= 3.5 → <b>n = 4·(a/b)·(c + d)/d</b>. Чугун колодкт a = 195 мм → n ≈ 8.95; композитод нүхийг цилиндр тийш (a ≈ 140 мм) шилжүүлж n ≈ 5.4. Колодкийн шахалт <b>K = n·η·P<sub>шт</sub>/8</b> (η — дамжуулгын АҮК, " +
        "≈ 0.9), <b>ϑ = ΣK/(Q·g)</b>.</p>" +
      "<p><b>Цилиндрийн даралт</b>-ыг агаар хуваарилагч горимоор барина (хоосон 1.4–1.8, дунд 2.8–3.2, ачаатай 3.9–4.5 кгс/см²; авторежим — ачаагаар тасралтгүй), гэхдээ ЗР-тай тэнцэх даралтаас хэтрэхгүй: " +
        "p<sub>тэнц</sub> = ((p<sub>ЗР</sub> + 1)·V<sub>ЗР</sub> + V<sub>ц</sub>)/(V<sub>ЗР</sub> + V<sub>ц</sub>) − 1, V<sub>ц</sub> = V<sub>0</sub> + F<sub>ц</sub>·l<sub>шт</sub> — ишний гаралт их бол даралт " +
        "буурна.</p>" +
      "<p><b>Колодкийн үрэлтийн коэффициент</b> (K — кН, v — км/ц): чугун φ<sub>к</sub> = 0.6·(1.6K + 100)/(8K + 100)·(v + 100)/(5v + 100); композит φ<sub>к</sub> = 0.44·(K + 200)/(4K + 200)·(v + 150)/(2v + 150). " +
        "Саатуулалт a ≈ Σφ<sub>к</sub>K/m; <b>гулсалтгүй нөхцөл</b> φ<sub>к</sub>·K ≤ ψ·Q·g/8 (ψ = 0.13 хуурай, 0.09 нойтон — сургалтын). Хоосон вагонд ачаатай горим — гулсалт, дугуйн хавтгайрал; ачаатай вагонд " +
        "хоосон горим — тоормос сул.</p>" +
      "<p><b>Ишний гаралт</b> l<sub>шт</sub> = n·δ + l<sub>уян</sub> (δ — колодк ба дугуйн завсар, l<sub>уян</sub> ≈ 0.6 мм/кН·P<sub>шт</sub>). Колодк элэгдэхэд δ өсөж гаралт уртасна; авторегулятор тоормослолт бүрд " +
        "дамжуулгын уртыг ≤ 10 мм-ээр тохируулж l* утгад барина. Норм (ПТО-ны жишиг, сургалтын): композит 40–100 мм, чугун 75–125 мм.</p>",
    safety: "Хөшүүргийн дамжуулгыг зөвхөн салгах кранаар тоормосыг шугамаас салгаж, нөөц резервуарын агаарыг гаргасны дараа засна; ишний гаралтыг хэмжихдээ ишний хөдөлгөөний бүсэд гар хийхгүй; вагоны доор орохын өмнө " +
      "хөдөлгөөнийг хамгаалах дохиогоор хааж, гар тоормос, дэр тавина; хязгаарын зузаанаас (композит 14, чугун 12 мм — сургалтын) нимгэн колодкийг ашиглахгүй; динамометрийг зөвхөн бүрэн үйлчилгээний тоормослолтоор, " +
      "вагон хөдөлгөөнгүй үед хавчина.",
    steps: ["Ачааны масс, колодкийн төрлийг тохируулж зөв горимыг (хоосон / дунд / ачаатай / авторежим) сонго", "Хэвтээ хөшүүргийн нүхийг (a) колодкийн төрөлд тохируулж харьцаа n-ийг тооцоол",
      "Тоормослож p_ц, ишний гаралт, K, ϑ-г хүснэгтэд бүртгэ (≥ 3 хувилбар — ачаа, горимоор)",
      "Динамометрээр колодкийн шахалтыг хэмжиж дамжуулгын АҮК η-г тодорхойл; бага бол засвар үйлчилгээ хий", "Гүйлтээр колодк элэгдэхэд ишний гаралт тохируулагчтай/тохируулагчгүй үед хэрхэн өөрчлөгдөхийг харьцуул",
        "Дүгнэлт: ϑ, гулсалт, саатуулалт, ишний гаралтыг нормтой тулга"],
    params: [
      { k: "q", n: "Ачааны масс (таар 24 т)", u: "т", min: 0, max: 70, step: 1, v: 66 },
      { k: "mode", n: "Агаар хуваарилагчийн горим", opts: [["e", "Хоосон (1.4–1.8 кгс/см²)"], ["m", "Дунд (2.8–3.2)"], ["l", "Ачаатай (3.9–4.5)"], ["a", "Авторежим (ачаагаар)"]], v: "l" },
      { k: "sh", n: "Колодкийн төрөл", opts: [["c", "Композит"], ["i", "Чугун"]], v: "c" },
      { k: "a", n: "Хэвтээ хөшүүргийн гар a (b = 500 − a)", u: "мм", min: 100, max: 300, step: 5, v: 140 },
      { k: "lset", n: "Тохируулагчийн тохиргоо l*", u: "мм", min: 40, max: 160, step: 5, v: 70 },
      { k: "reg", n: "Авторегулятор ажиллана", bool: true, v: true },
      { k: "wet", n: "Нойтон төмөр зам (ψ = 0.09)", bool: true, v: false },
    ],
    actions: [{ k: "brk", n: "Тоормослох (бүрэн үйлчилгээний)", icon: "play", pri: true }, { k: "dyn", n: "Динамометрээр K хэмжих", icon: "eye" }, { k: "rec", n: "Хүснэгтэд бүртгэх", icon: "rec" },
      { k: "run", n: "Гүйлт +20 000 км (элэгдэл)", icon: "timer" }, { k: "svc", n: "Засвар: тослох, колодк солих", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Вагоны бүтэн масс Q, т", y: "ϑ = ΣK/Q", type: "line", series: [{ n: "Хоосон", c: "#0891b2" }, { n: "Дунд", c: "#f59e0b" }, { n: "Ачаатай", c: "#dc2626" }, { n: "Авторежим", c: "#7c3aed" }], xr: [24,
      94] },
    cols: ["Горим", "Q, т", "Колодк", "n", "p_ц, кгс/см²", "l_шт, мм", "P_шт, кН", "ΣK, кН", "ϑ", "a, м/с²", "Гулсалт"],
    view: { pos: [0.6, 4.2, 12.6], target: [0, 1.25, -0.4] },
    reset() { seedInit(newSeed()); recalc(); layoutStatic(); pose(); X.clearRows(); X.result(null); X.act("brk", { n: "Тоормослох (бүрэн үйлчилгээний)", on: false }); },
    onParam(k) {
      if (k === "sh") { wt = 0; X.note(`Колодк солигдов: хэвтээ хөшүүргийн нүхийг тохируул — ${SH[P.sh] ? `a ≈ ${SH[P.sh].a0} мм` : ""} (сургалтын)`); }
      if (k === "q" || k === "mode" || k === "sh") X.step(0); if (k === "a") X.step(1);
      recalc(); layoutStatic();
    },
    onAction(k) { if (k === "brk") brk(); else if (k === "dyn") measure(); else if (k === "rec") record(); else if (k === "run") run(); else if (k === "svc") service(); else if (k === "chk") summary(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const tg = on ? cA.p : 0, rate = on ? 1.6 : 2.4;
      pc += clamp(tg - pc, -rate * dt, rate * dt);
      if (on && !adj && Math.abs(pc - tg) < 1e-9) { adj = true; cyc++; if (P.reg) regulate(); }
      pose();
      if (g5(dt) && (dirty || Math.abs(pc - lastPc) > 0.01)) { dirty = false; lastPc = pc; drawPanel(); if (dyn) dynS.set([`${nf(dyn.K, 1)} кН`]); }
    },
    read() {
      const N = shp();
      return [["Цилиндрийн даралт (одоо / горим)", `${nf(pc, 2)} / ${nf(cA.p, 2)}`, "кгс/см²"], ["Ишний гаралт l_шт", nf(cA.l, 0), "мм"], ["Ишний хүч P_шт", nf(cA.Pr, 1), "кН"], ["Хөшүүргийн харьцаа n", nf(cT.n, 2)],
        ["Колодкийн шахалт K (η = 0.90)", nf(cT.K, 1), "кН"], ["ΣK · ϑ (тооцоо)", `${nf(cT.SK, 0)} кН · ${nf(cT.th, 3)}`], ["Саатуулалт (60 км/ц)", nf(cT.a60, 2), "м/с²"],
        ["Гулсалт (10 км/ц)", cT.slide ? "ГУЛСАНА" : "үгүй", `${nf(cT.Bw, 2)} / ${nf(cT.lim, 2)} кН`], ["Динамометр K · η", dyn ? `${nf(dyn.K, 1)} кН · ${nf(dyn.eta, 2)}` : "—"],
        ["Гүйлт · колодкийн зузаан", `${grp(km)} км · ${nf(N.t0 - wt, 0)} мм`]];
    },
    busy: () => on && Math.abs(pc - cA.p) > 1e-6,
    snap: () => ({ sd: seed, eta, gap, wt, km, runs, cyc, on, pc, adj, svc, dyn: dyn ? [dyn.K, dyn.eta] : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); eta = num(s.eta, 0.6, 0.99, eta); gap = num(s.gap, 2, 30, gap); wt = num(s.wt, 0, 80, 0); km = num(s.km, 0, 2e7, 0);
      runs = int(s.runs, 0, 1000, 0); cyc = int(s.cyc, 0, 1e6, 0); on = s.on === true; pc = num(s.pc, 0, 6, 0); adj = s.adj === true; svc = int(s.svc, 0, 999, 0);
      dyn = Array.isArray(s.dyn) && s.dyn.length === 2 ? { K: num(s.dyn[0], 0, 300, 0), eta: num(s.dyn[1], 0, 2, 0) } : null;
      recalc(); layoutStatic(); pose(); X.act("brk", { n: on ? "Суллах" : "Тоормослох (бүрэн үйлчилгээний)", on });
    },
    dispose() {},
  };
  return I;
};

/* ======================= coupl — СА-3 автохолбогч, шингээгч аппарат: мөргөлдөөн, гистерезис, энерги, өндрийн хэмжилт ======================= */
M.coupl = (X) => {
  const P = X.p, S = 4, RT = 0.72, VOK = 5, FALW = 2.5, VLOCK = 0.14;
  // аппаратын шинж (нэг аппарат): s — бүрэн явалт (м), F0 — урьдчилсан чангалалт, Fc — хаагдах хүч (МН), p — муруйн зэрэг, r — буцах/ачаалах харьцаа,
  // c — зуурамтгай эсэргүүцэл (МН·с/м), ks — хаагдсаны дараах (хатуу) хатуулаг (МН/м) — бүгд сургалтын утга
  const GEAR = {
    sf: { n: "Пүрш-үрэлтийн (Ш-1-ТМ төрлийн), явалт 70 мм", sh: "пүрш-үрэлт", s: 0.07, F0: 0.1, Fc: 1.6, p: 2.0, r: 0.25, c: 0, ks: 60, col: "#a16207", b: 1 },
    mk: { n: "Металл-керамик үрэлтийн, явалт 110 мм", sh: "металл-керамик", s: 0.11, F0: 0.12, Fc: 2.0, p: 2.2, r: 0.2, c: 0, ks: 60, col: "#7c3aed", b: 2 },
    el: { n: "Эластомер (хурдаас хамаарах), явалт 90 мм", sh: "эластомер", s: 0.09, F0: 0.05, Fc: 1.5, p: 3.0, r: 0.55, c: 0.45, ks: 60, col: "#0891b2", b: 4 } };
  const gearOf = () => GEAR[P.gear] || GEAR.sf;
  function gearF(G, xg, vg) {
    if (xg <= 0) return 0;
    const xs = Math.min(xg, G.s), fl = G.F0 + (G.Fc - G.F0) * (xs / G.s) ** G.p, fu = G.r * fl, sg = clamp(0.5 + vg / 0.06, 0, 1);
    return Math.max(0, fu + (fl - fu) * sg + G.ks * Math.max(0, xg - G.s) + G.c * vg * (0.4 + xs / G.s));
  }
  const wCap = (G) => G.s * (G.F0 + (G.Fc - G.F0) / (G.p + 1)) * 1000; // кДж, хаагдах хүртэл (статик ачаалах муруй)
  let seed = 1, hL = 1040, hR = 1010, need = false, fixed = false, wrongFix = false, meas = false, measEarly = false, ph = "apart", u1 = -0.5, u2 = 0, v1 = 0, v2 = 0;
  let coupled = false, risk = false, nImp = 0, gUsed = 0, okSlow = false, fastSeen = false, nUnc = 0, tU = 0, lk = 0, ke0 = 0, vr0 = 0, xm = 0, fm = 0, solid = false, Fnow = 0, last = null, pts = [], prev = [],
    sampT = 0;
  function heights(sd) {
    const r = rng(subSeed(sd, 7)), u = r();
    if (u < 0.3) { hL = Math.round(1030 + 40 * r()); hR = Math.round(hL - 105 - 30 * r()); }
    else if (u < 0.45) { hL = Math.round(990 + 60 * r()); hR = Math.round(928 + 18 * r()); }
    else { hL = Math.round(985 + 85 * r()); hR = Math.round(clamp(hL - 75 + 85 * r(), 955, 1075)); }
    need = Math.abs(hL - hR) > 100 || Math.min(hL, hR) < 950 || Math.max(hL, hR) > 1080;
    if (fixed) { hR = Math.round(clamp(hL - 25, 960, 1075)); if (hL > 1080 || hL < 950) hL = 1030; }
  }
  const dh = () => Math.abs(hL - hR), elig = () => vr0 >= VLOCK && dh() <= 150;

  /* ---- 3D: зам (дэр гүйнэ), 2 вагоны төгсгөл (огтлол, 1:2.5 — 1 нэгж = 0.25 м), СА-3 толгой, шингээгч аппарат ---- */
  X.add(X.box(16.4, 0.02, 7.0, "#8b857a", { r: 0.95 }), 0, 0, 0);
  [-1, 1].forEach((k) => X.add(X.box(16.4, 0.56, 0.29, "#a1a1aa", { m: 0.85, r: 0.3 }), 0, 0.16, k * 3.16));
  const slp = imesh(X, new T.BoxGeometry(1.0, 0.16, 7.0).translate(0, 0.08, 0), X.mat("#6b5d4f", { r: 0.9 }), 8);
  const metal = X.mat("#3f4651", { m: 0.45, r: 0.55 }), sillM = own(X, "#475569", { op: 0.22, r: 0.5 }), wallM = own(X, "#9a3412", { op: 0.16, r: 0.6 });
  function wagonEnd(sign) {
    const g = new T.Group(); X.g.add(g); g.rotation.y = sign > 0 ? 0 : Math.PI;
    const W = { g, sign }, h = () => RT + (sign > 0 ? hL : hR) / 1000 * S;
    W.body = new T.Group(); g.add(W.body);
    const sill = X.box(2.6 * S, 0.36 * S, 0.4 * S, sillM); sill.position.set(-1.9 * S, -0.17 * S, 0); sill.renderOrder = 5; W.body.add(sill);
    X.tag(sill, "Төв (хребтовая) дам нуруу — огтлол: дотор нь шингээгч аппарат урд ба хойд тулгуурын хооронд байрлана");
    X.tag(W.body.add(at(X.box(0.08 * S, 0.55 * S, 1.6 * S, metal), -0.64 * S, -0.25 * S, 0)).children.at(-1), "Төгсгөлийн (буферийн) дам нуруу");
    const fl = X.box(2.6 * S, 0.04 * S, 1.6 * S, own(X, "#57534e", { op: 0.55 })); fl.position.set(-1.9 * S, 0.47 * S, 0); W.body.add(fl);
    const wl = X.box(0.04 * S, 0.45 * S, 1.6 * S, wallM); wl.position.set(-0.63 * S, 0.51 * S, 0); wl.renderOrder = 5; W.body.add(wl);
    [-1, 1].forEach((k) => { W.body.add(at(X.box(0.07 * S, 0.12 * S, 0.06 * S, "#6b7280", { m: 0.5 }), -0.9 * S, -0.06 * S, k * 0.13 * S));
      W.body.add(at(X.box(0.07 * S, 0.12 * S, 0.06 * S, "#6b7280", { m: 0.5 }),
      -1.6 * S, -0.06 * S, k * 0.13 * S)); });
    W.plate = X.screen(2.2, 0.66, { px: 512, bg: "#f8fafc", fg: "#0f172a" }); W.plate.mesh.position.set(-1.3 * S, 0.68 * S, sign * 0.8 * S + sign * 0.01);
      W.plate.mesh.rotation.y = sign > 0 ? 0 : Math.PI;
      W.body.add(W.plate.mesh);
    // салгах хөшүүрэг (төгсгөлийн дам нурууны нүүрэнд), гинж
    W.lev = new T.Group(); W.lev.position.set(-0.58 * S, 0.23 * S, 0.1 * S); W.body.add(W.lev);
    const lr = X.cyl(0.02 * S, 0.02 * S, 0.65 * S, "#dc2626", { m: 0.4 }); lr.rotation.x = Math.PI / 2; W.lev.add(lr);
    const hd = X.cyl(0.02 * S, 0.02 * S, 0.22 * S, "#dc2626", { m: 0.4 }); hd.position.set(0, -0.2 * S, 0.65 * S); W.lev.add(hd);
    W.body.add(at(X.box(0.05 * S, 0.08 * S, 0.05 * S, "#334155"), -0.58 * S, 0.19 * S, 0.62 * S));
    X.tag(lr, "Салгах (расцепной) хөшүүрэг: бариулыг эргүүлэхэд гинжээр түгжээ өргөгчийг татаж түгжээг холбогчийн толгой руу оруулна");
    W.chain = bar(X, 0.012 * S, "#1f2937", null, g);
    // СА-3 толгой (аппаратын явалтаар хөдөлнө)
    W.head = new T.Group(); g.add(W.head);
    const hm = X.mat("#52525b", { m: 0.55, r: 0.45 }), B = (x0, x1, z0, z1, y0, y1, m) => { const b = X.box((x1 - x0) * S, (y1 - y0) * S, (z1 - z0) * S, m || hm);
      b.position.set((x0 + x1) / 2 * S, y0 * S,
      (z0 + z1) / 2 * S); W.head.add(b); return b; };
    const body = B(-0.36, -0.13, -0.15, 0.15, -0.15, 0.15); B(-0.13, -0.02, 0, 0.15, -0.15, 0.15); B(-0.13, 0.02, -0.15, -0.12, -0.15, 0.15);
    const tooth = B(-0.02, 0.1, 0, 0.07, -0.12, 0.12, X.mat("#71717a", { m: 0.6, r: 0.4 }));
    W.lock = B(-0.07, -0.01, -0.12, -0.07, -0.1, 0.1, X.mat("#ef4444", { m: 0.3, r: 0.45, e: "#7f1d1d", ei: 0.3 }));
    W.hold = B(-0.11, -0.07, -0.12, -0.09, 0.06, 0.12, X.mat("#facc15", { m: 0.3 }));
    B(-0.95, -0.36, -0.07, 0.07, -0.07, 0.07, X.mat("#475569", { m: 0.5 }));
    [-1, 1].forEach((k) => B(-1.62, -0.93, -0.12, 0.12, k > 0 ? 0.13 : -0.16, k > 0 ? 0.16 : -0.13, X.mat("#334155", { m: 0.5 })));
    B(-0.98, -0.93, -0.13, 0.13, -0.13, 0.13, X.mat("#94a3b8", { m: 0.6 }));
    X.tag(body, "Автохолбогч СА-3: толгой (их ба бага шүд, ам), хөл (хвостовик), татах хомут — аппаратын явалтаар хөдөлнө");
    X.tag(tooth, "Их шүд — нөгөө холбогчийн аманд орж түгжээгээр түгжигдэнэ (СА-3-ын контур)");
    X.tag(W.lock, "Түгжээ (замок): нөгөө холбогчийн шүд түлхэхэд толгой руу орж, шүд өнгөрөхөд буцаж гарч түгжинэ");
    X.tag(W.hold, "Түгжээ баригч (замкодержатель): өөрөө салахаас хамгаална; салгах үед түгжээг дотор нь барина");
    // шингээгч аппарат (их бие — шахагдана, өнгө — хүч)
    W.gearM = own(X, GEAR.sf.col, { m: 0.4, r: 0.45 }); W.gearM.emissive = X.col("#ff5a00"); W.gearM.emissiveIntensity = 0;
    W.gear = new T.Mesh(new T.BoxGeometry(1, 0.22 * S, 0.22 * S).translate(0.5, 0, 0), W.gearM); g.add(W.gear);
    X.tag(W.gear, "Шингээгч (поглощающий) аппарат: мөргөлдөх энергийн ихэнхийг үрэлтээр дулаан болгон шингээнэ; явалт дуусвал хатуу цохилт");
    W.rod = X.cyl(0.012 * S, 0.012 * S, 1, "#e5e7eb", { m: 0.7 }); W.rod.visible = false; g.add(W.rod);
    W.y = h; W.run = new T.Group(); W.run.rotation.y = g.rotation.y; X.g.add(W.run); W.bg = bogie(X, { s: S, rt: RT, x: -10.2, parent: W.run });
    return W;
  }
  const WL = wagonEnd(1), WR = wagonEnd(-1);
  const fLbl = X.label("", [0, 7.0, 0], { cls: "big" }), hLb = [X.label("", [-1.2, 2.6, 1.2]), X.label("", [1.2, 2.6, 1.2])];
  X.label("Шингээгч аппарат", [-5.2, 5.9, 0]); X.label("СА-3 толгой", [-2.2, 6.1, 0]); X.label("Салгах хөшүүрэг", [-2.3, 5.8, 2.9]);

  function plates() { const G = gearOf(); WL.plate.set([`Вагон 1 · ${+P.m1} т`, G.sh]); WR.plate.set([`Вагон 2 · ${+P.m2} т`, G.sh]);
    WL.gearM.color.copy(X.col(G.col)); WR.gearM.color.copy(X.col(G.col)); }
  function place() {
    const xr = u1 - u2, xg = ph === "imp" ? Math.max(0, xr / 2) : 0, gL = Math.min(0.62 - 0.05, 0.57) - xg;
    for (const W of [WL, WR]) {
      const y = W.y(), off = W === WL ? xr * S : 0;
      W.g.position.set(off, y, 0); W.head.position.x = -xg * S;
      W.gear.position.set(-1.55 * S, 0, 0); W.gear.scale.x = Math.max(0.05, gL) * S;
      W.lock.position.z = (-0.095 - 0.05 * lk) * S;
      W.lev.rotation.z = ph === "unc" ? -1.1 * smooth(clamp(tU / 0.5, 0, 1)) * (tU > 2.1 ? smooth(clamp((2.5 - tU) / 0.4, 0, 1)) : 1) : 0;
      seg(W.chain, -0.58 * S, 0.21 * S, 0.0, -0.1 * S - xg * S, 0.16 * S + 0.06 * S * lk, -0.1 * S);
      W.gearM.emissiveIntensity = clamp(Fnow / 2.5, 0, 1) * 0.9;
      W.run.position.x = off; const ang = -(W === WL ? u1 : -u2) / 0.4785; W.bg.ws.forEach((w) => (w.g.rotation.z = ang));
    }
    for (let i = 0; i < 8; i++) { const x = -8 + ((((i * 2.2 - u2 * S) % 17.6) + 17.6) % 17.6); put(slp, i, x - 0.8, 0, 0); } U(slp);
    for (const [i, W] of [WL, WR].entries()) {
      W.rod.visible = meas; if (meas) { W.rod.position.set(-0.6, RT - W.y(), W === WL ? 1.1 : -1.1); W.rod.scale.y = W.y() - RT; }
      const lp = hLb[i].pos; lp[0] = (W === WL ? xr * S - 0.9 : 0.9); lp[1] = W.y() + 0.75; lp[2] = 1.1; hLb[i].show(meas);
        hLb[i].set(meas ? `h${i + 1} = ${i ? hR : hL} мм` : ""); }
    fLbl.show(ph === "imp" || last != null); fLbl.set(ph === "imp" ? `F = ${nf(Fnow, 2)} МН · x = ${nf(xg * 1000, 0)} мм` : last ? `F_max = ${nf(last.F, 2)} МН · x_max = ${nf(last.x, 0)} мм` : "");
  }
  function startImpact() { ph = "imp"; vr0 = v1 - v2; const mu = (+P.m1 * +P.m2) / (+P.m1 + +P.m2); ke0 = 0.5 * mu * vr0 * vr0; xm = 0; fm = 0; solid = false;
    prev = pts; pts = []; sampT = 0; X.plotSet(1, prev);
    X.plotSet(0, []); }
  function endImpact() {
    const G = gearOf(), mu = (+P.m1 * +P.m2) / (+P.m1 + +P.m2), vr = v1 - v2, ke1 = 0.5 * mu * vr * vr, wab = Math.max(0, ke0 - ke1) / 2, et = ke0 > 0 ? (ke0 - ke1) / ke0 : 0;
    const vkm = vr0 * 3.6, can = elig() && xm > 0.002;
    coupled = can; risk = can && dh() > 100; nImp++; gUsed |= G.b;
    if (vkm <= VOK + 1e-6 && !solid && coupled) okSlow = true; if (vkm > VOK + 1e-6) fastSeen = true;
    last = { v: vkm, x: xm * 1000, F: fm, W: wab, e: et, sol: solid };
    X.row([+nf(vkm, 1), +P.m1, +P.m2, G.sh, Math.round(xm * 1000), +nf(fm, 2), +nf(wab, 1), Math.round(et * 100), solid ? "тийм" : "үгүй", coupled ? (risk ? "тийм (эрсдэлтэй)" : "тийм") : "үгүй"]);
    if (coupled) { const vc = (+P.m1 * v1 + +P.m2 * v2) / (+P.m1 + +P.m2); v1 = v2 = vc; u1 = u2; }
    ph = "post"; X.step(2); if (nImp >= 3) X.step(3); if ((gUsed & (gUsed - 1)) !== 0) X.step(4);
    const msg = !coupled ? (vr0 < VLOCK ? "Хурд хэт бага — түгжээ түлхэгдээгүй, холбогдсонгүй" : "Өндрийн зөрүү их — толгой хальтарч холбогдсонгүй") : risk ? "Холбогдсон боловч өндрийн зөрүү > 100 мм — өөрөө салах " +
      "эрсдэлтэй!" : "Холбогдлоо (түгжээ буцаж гарч түгжив)";
    X.note(`${msg}. F_max = ${nf(fm, 2)} МН, x_max = ${Math.round(xm * 1000)} мм${solid ? " — АППАРАТ ХААГДАЖ ХАТУУ ЦОХИЛТ!" : ""}`, !coupled || risk || solid || fm > FALW);
  }
  function stepImp(h) {
    const G = gearOf(), xr = u1 - u2, xg = Math.max(0, xr / 2), vg = (v1 - v2) / 2, F = xr > 0 ? gearF(G, xg, vg) : 0;
    v1 -= F * 1000 / +P.m1 * h; v2 += F * 1000 / +P.m2 * h; u1 += v1 * h; u2 += v2 * h; Fnow = F;
    if (xg > xm) xm = xg; if (F > fm) fm = F; if (xg > G.s) solid = true;
    sampT += h; if (sampT >= 0.0025 && xr > 0) { sampT = 0; pts.push([+(xg * 1000).toFixed(1), +F.toFixed(3)]); X.plot(0, +(xg * 1000).toFixed(1), +F.toFixed(3)); }
    if (u1 - u2 <= 0 && v1 - v2 <= 0) { Fnow = 0; endImpact(); }
  }
  function sim(dt) {
    if (ph === "app") { const h = dt * 0.35; u1 += v1 * h; u2 += v2 * h; const g = u2 - u1; lk = g < 0.1 ? smooth((0.1 - g) / 0.1) : 0;
      if (u1 - u2 >= 0) startImpact(); }
    else if (ph === "imp") { let t = dt * 0.05; while (t > 1e-9 && ph === "imp") { const h = Math.min(1e-4, t); stepImp(h); t -= h;
      } lk = ph !== "imp" || (elig() && (u1 - u2) > 0.004) ? 0 : 1; }
    else if (ph === "post") {
      const h = dt * 0.6, dec = 0.25 * h; v1 = Math.sign(v1) * Math.max(0, Math.abs(v1) - dec); v2 = Math.sign(v2) * Math.max(0, Math.abs(v2) - dec);
      u1 += v1 * h; u2 += v2 * h; if (coupled) u1 = u2; lk = 0;
      if (Math.abs(v1) < 1e-4 && Math.abs(v2) < 1e-4) { v1 = v2 = 0; ph = coupled ? "cpl" : "apart"; }
    } else if (ph === "unc") {
      tU += dt; lk = tU < 0.5 ? smooth(tU / 0.5) : tU < 2.1 ? 1 : 0;
      if (tU > 0.5 && tU <= 2.1) u1 = u2 - 0.5 * smooth((tU - 0.5) / 1.6);
      if (tU >= 2.5) { tU = 0; ph = "apart"; coupled = false; risk = false; u1 = u2 - 0.5; nUnc++; X.step(5);
        X.note("Салгалаа: хөшүүргийг эргүүлж түгжээг оруулаад вагоныг татаж холдуулав"); }
    }
  }
  function push() {
    if (ph === "cpl") { X.note("Вагонууд холбогдсон байна — эхлээд салгах хөшүүргээр салга", true); return; }
    if (ph !== "apart") return;
    if (!meas && nImp === 0) X.note("Анхааруулга: холбохын өмнө холбогчийн тэнхлэгийн өндрийг хэмжих ёстой", true);
    u1 = u2 - 0.5; v1 = +P.v / 3.6; v2 = 0; ph = "app"; X.step(1);
  }
  function measure() {
    meas = true; if (nImp === 0) measEarly = true; X.step(0);
    X.note(`Холбогчийн тэнхлэгийн өндөр: вагон 1 — ${hL} мм, вагон 2 — ${hR} мм, зөрүү ${dh()} мм (норм 950–1080 мм, зөрүү ≤ 100 мм)`, need && !fixed);
  }
  function fix() {
    if (!meas) { X.note("Эхлээд өндрийг хэмж", true); return; }
    if (fixed) { X.note("Өндрийг аль хэдийн тохируулсан"); return; }
    if (!need) { wrongFix = true; X.note("Өндөр, зөрүү нормын дотор — засвар шаардлагагүй байсан (илүү зардал)", true); return; }
    fixed = true; heights(seed); X.note(`Засвар: тэргийн пүрш/жийргэвч, холбогчийн төвлөрүүлэгчийг тохируулав → ${hL} / ${hR} мм, зөрүү ${dh()} мм`);
  }
  function uncouple() {
    if (ph !== "cpl") { X.note(ph === "apart" ? "Вагонууд холбогдоогүй байна" : "Вагон зогссоны дараа салгана", true); return; }
    ph = "unc"; tU = 0;
  }
  function summary() {
    const s = [[measEarly, 15, "холбохын өмнө тэнхлэгийн өндрийг хэмжсэн"], [need ? fixed : !wrongFix, 15, need ? `өндрийн зөрүү/муж нормоос гарсныг илрүүлж зассан (${dh()} мм)` : "өндөр нормын дотор — илүү засвар " +
      "хийгээгүй"],
      [okSlow, 20, `≤ ${VOK} км/ц-т аппарат хаагдалгүй холбогдсон мөргөлдөөн`], [fastSeen, 10, `> ${VOK} км/ц-ийн мөргөлдөөний хүчийг харьцуулсан`], [nImp >= 3, 10, `${nImp} мөргөлдөөн бүртгэсэн (≥ 3)`],
      [(gUsed & (gUsed - 1)) !== 0, 15, "хоёроос доошгүй төрлийн аппаратыг харьцуулсан"], [nUnc > 0, 15, "салгах хөшүүргээр зөв салгасан"]];
    const sc = s.reduce((a, q) => a + (q[0] ? q[1] : 0), 0), G = gearOf(); X.step(6);
    X.result(`<b>Автохолбогч ба шингээгч аппарат — ${sc}/100</b><br>` + s.map((q) => `${OK(q[0])} ${q[2]}`).join("<br>") +
      (last ? `<br>Сүүлийн мөргөлдөөн: v = ${nf(last.v, 1)} км/ц, x_max = ${nf(last.x, 0)} мм, F_max = ${nf(last.F, 2)} МН, нэг аппаратад ${nf(last.W, 1)} кДж, шингээлт ${nf(last.e * 100, 0)}%${last.sol ? " — хатуу " +
        "цохилт" : ""}.` : "") +
      ` ${esc(G.sh)} аппаратын хаагдах хүртэлх энерги ≈ ${nf(wCap(G), 0)} кДж (сургалтын). Зөвшөөрөгдөх хурд ≤ ${VOK} км/ц, хүч ${FALW} МН — сургалтын утга.`);
  }
  const I = {
    title: "СА-3 автохолбогч ба шингээгч аппарат: холбох, салгах, мөргөлдөөний хүч ба энерги",
    goal: "Автохолбогч СА-3-ын <b>түгжээний механизмын</b> ажиллагааг (холбогдох, түгжигдэх, салгах хөшүүргээр салах) 3D-д ажиглах; холбохын өмнө <b>холбогчийн тэнхлэгийн өндөр</b> ба <b>өндрийн зөрүүг</b> хэмжиж " +
      "нормтой тулгах; мөргөлдөх хурд, массаас <b>шингээгч аппаратын хүч–явалтын гистерезис</b>, шингээсэн энерги, хамгийн их хүч хэрхэн хамаарахыг судалж, явалт дуусах (<b>хатуу цохилт</b>) хурдыг тодорхойлох.",
    kit: ["Хоёр ачааны вагоны төгсгөл (огтлол, 1:2.5): төв дам нуруу, урд/хойд тулгуур, төгсгөлийн дам нуруу", "Автохолбогч СА-3: толгой, түгжээ, түгжээ баригч, салгах хөшүүрэг",
      "Шингээгч аппарат: пүрш-үрэлтийн (70 мм), металл-керамик (110 мм), эластомер (90 мм) — шинж нь сургалтын утга",
      "Өндөр хэмжих туйвай (төмрийн толгойноос холбогчийн тэнхлэг хүртэл)", "Хүч–явалтын бичигч (график)", "Норм: тэнхлэгийн өндөр 950–1080 мм, зөрүү ≤ 100 мм (ачааны); мөргөлдөх хурд ≤ 5 км/ц, хүч 2.5 МН — сургалтын"],
    theory: "<p><b>Мөргөлдөөн:</b> хоёр вагоныг харьцангуй координат x = u<sub>1</sub> − u<sub>2</sub>-ээр авч μ·ẍ = −F, μ = m<sub>1</sub>m<sub>2</sub>/(m<sub>1</sub> + m<sub>2</sub>); хоёр ижил аппарат цуваа тул нэг " +
      "аппаратын явалт x<sub>а</sub> = x/2. Анхны харьцангуй кинетик энерги W<sub>0</sub> = μv²/2 — хоёр аппарат ба вагоны бүтцэд хуваарилагдана.</p>" +
      "<p><b>Аппаратын шинж:</b> ачаалах муруй F<sub>ач</sub> = F<sub>0</sub> + (F<sub>х</sub> − F<sub>0</sub>)·(x<sub>а</sub>/s)<sup>p</sup>, буцах F<sub>буц</sub> = r·F<sub>ач</sub> (үрэлт — гистерезис); эластомерт " +
        "нэмэлт зуурамтгай хүч c·ẋ (хурдаас хамаарна). Гогцооны талбай — <b>шингээсэн энерги</b>, η = W<sub>шинг</sub>/W<sub>0</sub>. Явалт s дуусвал (аппарат хаагдвал) рамын хатуулаг k<sub>х</sub> ≈ 60 МН/м-ээр " +
        "<b>хатуу цохилт</b> болж хүч огцом өснө — ачаа, рам, холбогч гэмтэнэ.</p>" +
      "<p><b>Холбогдох нөхцөл:</b> их шүд нөгөө холбогчийн аманд орж түгжээг түлхэн оруулж, өнгөрсний дараа түгжээ буцаж гарна (сургалтын загварт v ≥ 0.5 км/ц). Тэнхлэгийн өндөр 950–1080 мм, хоёр холбогчийн <b>зөрүү " +
        "≤ 100 мм</b> (ачааны вагон) — их бол контурын давхцал багасаж өөрөө салах эрсдэл үүснэ (> 150 мм — хальтарна).</p>",
    safety: "Мөргөлдүүлэн холбохдоо хурдыг ≤ 5 км/ц (аюултай ачаатай ≤ 3 км/ц) барина; хоёр вагоны хооронд хөдөлгөөний үед орохыг хориглоно — салгах хөшүүргийг зөвхөн хажуунаас, вагон зогссон үед эргүүлнэ; " +
      "холбогдсоны дараа «татаж шалгах» (вагоныг бага зэрэг татаж) түгжигдсэнийг баталгаажуулна; өндрийн зөрүү хэтэрсэн вагоныг галт тэрэгт оруулахгүй.",
    steps: ["Холбохын өмнө хоёр холбогчийн тэнхлэгийн өндрийг хэмжиж (950–1080 мм, зөрүү ≤ 100 мм) шаардлагатай бол засварла",
      "Хурд, масс, аппаратын төрлийг сонгоод вагоныг түлхэж мөргөлдүүл — түгжээний ажиллагааг ажигла", "F–x гогцоо, x_max, F_max, шингээсэн энергийг хүснэгтээс уншиж харьцуул",
      "Хурдыг 1–12 км/ц-ийн хооронд өөрчилж аппарат хаагдах (хатуу цохилт) хурдыг ол (≥ 3 мөргөлдөөн)", "Өөр төрлийн аппаратаар давтаж энерги шингээлтийг харьцуул", "Салгах хөшүүргээр вагоныг салга",
        "Дүгнэлт: зөвшөөрөгдөх хурд, аппаратын нөөц"],
    params: [
      { k: "v", n: "Мөргөлдөх хурд", u: "км/ц", min: 1, max: 12, step: 0.5, v: 4 },
      { k: "m1", n: "Түлхэгдэх вагоны бүтэн масс m₁", u: "т", min: 24, max: 94, step: 1, v: 90 },
      { k: "m2", n: "Зогсож буй вагоны масс m₂", u: "т", min: 24, max: 94, step: 1, v: 60 },
      { k: "gear", n: "Шингээгч аппарат", opts: [["sf", "Пүрш-үрэлтийн (70 мм)"], ["mk", "Металл-керамик (110 мм)"], ["el", "Эластомер (90 мм)"]], v: "sf" },
    ],
    actions: [{ k: "meas", n: "Тэнхлэгийн өндөр хэмжих", icon: "eye" }, { k: "fix", n: "Өндрийн зөрүүг засах", icon: "reset" }, { k: "push", n: "Түлхэж мөргөлдүүлэх", icon: "play", pri: true },
      { k: "unc", n: "Салгах хөшүүргээр салгах", icon: "arrow" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Аппаратын явалт x, мм", y: "Хүч F, МН", type: "line", series: [{ n: "Энэ мөргөлдөөн", c: "#dc2626" }, { n: "Өмнөх", c: "#94a3b8" }], xr: [0, 140], lines: [{ y: FALW, n: "2.5 МН (сургалтын)",
      c: "#f59e0b" }] },
    cols: ["v, км/ц", "m₁, т", "m₂, т", "Аппарат", "x_max, мм", "F_max, МН", "W нэг апп., кДж", "Шингээлт, %", "Хатуу цохилт", "Холбогдсон"],
    view: { pos: [0.4, 9.8, 25.5], target: [0, 3.6, 0] },
    reset() {
      seed = newSeed(); fixed = false; wrongFix = false; meas = false; measEarly = false; heights(seed); ph = "apart"; u1 = -0.5; u2 = 0; v1 = v2 = 0;
        coupled = risk = false; nImp = 0; gUsed = 0;
        okSlow = fastSeen = false; nUnc = 0;
      tU = 0; lk = 0; last = null; pts = []; prev = []; Fnow = 0; X.clearRows(); X.result(null); X.plotClear(); plates();
        X.chartCfg({ lines: [{ y: FALW, n: "2.5 МН (сургалтын)", c: "#f59e0b" }, { x: gearOf().s * 1000,
        n: "явалт дуусах", c: "#64748b" }] }); place();
    },
    onParam(k) { plates(); if (k === "gear") X.chartCfg({ lines: [{ y: FALW, n: "2.5 МН (сургалтын)", c: "#f59e0b" }, { x: gearOf().s * 1000, n: "явалт дуусах", c: "#64748b" }] }); },
    onAction(k) { if (k === "push") push(); else if (k === "meas") measure(); else if (k === "fix") fix(); else if (k === "unc") uncouple();
      else if (k === "chk") summary(); },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); sim(dt); place(); },
    read() {
      const xr = u1 - u2, xg = ph === "imp" ? Math.max(0, xr / 2) : 0, st = { apart: "салангид", app: "ойртож байна", imp: "мөргөлдөж байна", post: "өнхөрч байна", cpl: risk ? "холбогдсон (эрсдэлтэй)" : "холбогдсон",
        unc: "салгаж байна" }[ph] || "—";
      return [["Төлөв", st], ["Тэнхлэгийн өндөр (1 / 2)", meas ? `${hL} / ${hR}` : "хэмжээгүй", meas ? "мм" : ""], ["Өндрийн зөрүү Δh", meas ? String(dh()) : "—", "мм (≤ 100)"],
        ["Аппаратын явалт (одоо / max)", `${nf(xg * 1000, 0)} / ${nf(ph === "imp" ? xm * 1000 : last ? last.x : 0, 0)}`, "мм"], ["Хүч (одоо / max)", `${nf(Fnow, 2)} / ${nf(ph === "imp" ? fm : last ? last.F : 0, 2)}`,
          "МН"],
        ["Шингээсэн энерги (нэг аппарат)", last ? nf(last.W, 1) : "—", "кДж"], ["Шингээлтийн коэффициент", last ? nf(last.e * 100, 0) : "—", "%"],
        ["Хаагдах хүртэлх нөөц", nf(wCap(gearOf()), 0), "кДж"], ["Вагоны хурд (1 / 2)", `${nf(v1 * 3.6, 2)} / ${nf(v2 * 3.6, 2)}`, "км/ц"], ["Мөргөлдөөн", String(nImp)]];
    },
    busy: () => ph !== "apart" && ph !== "cpl",
    snap: () => ({ sd: seed, fx: fixed, wf: wrongFix, ms: meas, me: measEarly, ph, u1, u2, v1, v2, cp: coupled, rk: risk, n: nImp, gu: gUsed, os: okSlow, fs: fastSeen, nu: nUnc, tU, lk, ke0, vr0, xm, fm, so: solid,
      fn: Fnow,
      last: last ? [last.v, last.x, last.F, last.W, last.e, last.sol ? 1 : 0] : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); fixed = s.fx === true; wrongFix = s.wf === true; meas = s.ms === true; measEarly = s.me === true; heights(seed);
      ph = oneOf(s.ph, ["apart", "app", "imp", "post", "cpl", "unc"], "apart"); u1 = num(s.u1, -50, 50, -0.5); u2 = num(s.u2, -50, 50, 0);
        v1 = num(s.v1, -5, 5, 0); v2 = num(s.v2, -5, 5, 0);
      coupled = s.cp === true; risk = s.rk === true; nImp = int(s.n, 0, 9999, 0); gUsed = int(s.gu, 0, 7, 0); okSlow = s.os === true; fastSeen = s.fs === true;
        nUnc = int(s.nu, 0, 9999, 0);
      tU = num(s.tU, 0, 3, 0); lk = num(s.lk, 0, 1, 0); ke0 = num(s.ke0, 0, 1e4, 0); vr0 = num(s.vr0, 0, 5, 0); xm = num(s.xm, 0, 1, 0); fm = num(s.fm, 0, 100, 0);
        solid = s.so === true; Fnow = num(s.fn, 0, 100, 0);
      const l = Array.isArray(s.last) && s.last.length === 6 ? s.last : null;
      last = l ? { v: num(l[0], 0, 50, 0), x: num(l[1], 0, 1000, 0), F: num(l[2], 0, 100, 0), W: num(l[3], 0, 1e4, 0), e: num(l[4], 0, 1, 0), sol: l[5] === 1 } : null;
      pts = []; prev = []; plates(); place();
    },
    dispose() {},
  };
  return I;
};

/* ======================= elec — зорчигчийн вагоны 110 В хангамж: генератор, тохируулагч, аккумулятор, ачаалал, гал хамгаалагч ======================= */
M.elec = (X) => {
  const P = X.p, S = 1.25, RT = 0.225, CAP = 300, RB = 0.08, PG = 8.0, ICH = 60, TEND = 1200;
  // аяллын хурдны профиль: [мин (16:00-оос), км/ц] — сургалтын (хилийн өртөөнд 2.5 ц зогсоол, өгсүүрт 38 км/ц)
  const PROF = [[0, 0], [15, 0], [20, 80], [140, 80], [150, 0], [170, 0], [176, 38], [296, 38], [302, 80], [415, 80], [425, 0], [575, 0], [580, 70], [820, 70], [830, 0], [845, 0], [851, 85], [1075, 85], [1085, 30],
    [1110, 30], [1118, 0], [1200, 0]];
  const STN = { 0: "Хөдөлсөн өртөө", 150: "Завсрын өртөө", 425: "Хилийн өртөө (2.5 ц)", 830: "Завсрын өртөө", 1118: "Төгсгөлийн өртөө" };
  const vAt = (t) => { for (let i = 1; i < PROF.length; i++) if (t <= PROF[i][0]) { const [t0, v0] = PROF[i - 1], [t1, v1] = PROF[i];
    return t1 > t0 ? v0 + (v1 - v0) * (t - t0) / (t1 - t0) : v1; } return 0; };
  const hod = (t) => (16 + t / 60) % 24, night = (t) => { const h = hod(t); return h >= 22 || h < 6; };
  const hm = (t) => { const m = Math.round(16 * 60 + t) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  const EMF = (s) => 100 + 22 * s + 8 * s ** 8; // аккумуляторын ЦХХ (В), SOC 0…1 — сургалтын
  // ачааллын салаа: кВт (өдөр/шөнө), гал хамгаалагч
  const LD = [{ k: "light", n: "Гэрэлтүүлэг", s: "Гэрэл", f: "F1" }, { k: "fan", n: "Сэнс (агааржуулалт)", s: "Сэнс", p: 1.4, f: "F2" }, { k: "pump", n: "Усны насос", s: "Насос", p: 0.18, f: "F3" },
    { k: "sock", n: "Цэнэглэх үүр", s: "Үүр", pd: 0.8, pn: 0.5, f: "F4" }, { k: "heat", n: "Халаалтын удирдлага", s: "Халаалт", p: 0.9, f: "F5" }, { k: "serv", n: "Үйлчилгээ (хөргөгч, ус буцалгагч)", s: "Үйлчилгээ",
      p: 1.2, f: "F6" }];
  const FC = ["pump", "sock", "serv"];
  let seed = 1, von = 38, soc0 = 0.78, fzK = "sock", fzT = 500, t = 0, run = false, done = false, soc = 0.78, smin = 0.78, oc = 0, dark = 0, cold = 0, hot = 0, gen = false, fz = 0, fw = 0, eg = 0, el = 0, vlast = NaN,
    nEv = 0, plT = -1;
  function seedInit(sd) { seed = sd >>> 0 || 1; const r = rng(seed); von = Math.round(33 + 9 * r()); soc0 = 0.7 + 0.15 * r(); fzK = FC[Math.floor(r() * 3) % 3];
    fzT = Math.round(200 + 700 * r()); }
  function brP(i, tt) {
    const d = LD[i], o = P[d.k]; if (d.k === "light") return o === "full" ? 1.6 : o === "night" ? 0.35 : 0;
    if (!o) return 0; if (d.k === fzK && fz === 1) return 0; return d.pd != null ? (night(tt) ? d.pn : d.pd) : d.p;
  }
  function state(tt = t, s = soc, g = gen) {
    const v = vAt(tt), br = LD.map((_, i) => brP(i, tt)), shed = s <= 0.03; let PL = br.reduce((a, b) => a + b, 0); if (shed) PL = Math.min(PL, 0.2);
    const E = EMF(s), Pav = g ? PG * clamp((v - von) / 20 + 0.35, 0, 1) : 0; let U, Ib;
    if (g) { Ib = Math.min((+P.uset - E) / RB, ICH); U = E + Ib * RB;
      if (PL * 1000 + U * Ib > Pav * 1000) { U = (E + Math.sqrt(Math.max(0, E * E + 4 * RB * (Pav - PL) * 1000))) / 2; Ib = (U - E) / RB; } }
    else { U = (E + Math.sqrt(Math.max(0, E * E - 4 * PL * 1000 * RB))) / 2; Ib = -(PL * 1000) / Math.max(1, U); }
    const Ig = g ? (PL * 1000) / Math.max(1, U) + Ib : 0;
    return { v, br, PL, E, Pav, U, Ib, Ig, Pg: g ? U * Ig / 1000 : 0, shed };
  }
  function event(txt0, st) { nEv++; X.row([hm(t), txt0, Math.round(st.v), Math.round(soc * 100), +nf(st.PL, 2), +nf(st.Pg, 2)]); }
  function step(h) { // h — минут
    const v = vAt(t);
    if (!gen && v >= von) { gen = true; vlast = v; event(`Генератор залгав (v = ${nf(v, 0)} км/ц)`, state()); X.step(1); }
    else if (gen && v < von - 4) { gen = false; event(`Генератор салгав (v = ${nf(v, 0)} км/ц)`, state()); }
    if (fz === 0 && t >= fzT && P[fzK]) { fz = 1; const d = LD.find((q) => q.k === fzK);
      event(`${d.f} гал хамгаалагч тасарлаа — «${d.n}» салаанд богино холболт`, state());
      X.note(`${d.f} гал хамгаалагч тасарлаа: «${d.n}» салаа гэмтэлтэй. Салааг унтрааж (тусгаарлаж) байгаад сольно`, true); }
    const st = state(); let dAh = st.Ib * h / 60; if (dAh > 0) dAh *= 0.92;
    if (soc >= 0.97 && st.Ib > 6) oc += st.Ib * h / 60;
    soc = clamp(soc + dAh / CAP, 0, 1); smin = Math.min(smin, soc);
    eg += st.Pg * h / 60; el += st.PL * h / 60;
    if (night(t) && (P.light === "off" || st.shed)) dark += h;
    if (P.season === "w" && (!P.heat || st.shed)) cold += h; if (P.season === "s" && !night(t) && (!P.fan || st.shed)) hot += h;
    t += h;
    if (plT < 0 || t - plT >= 5) { plT = t; X.plot(0, +(t / 60).toFixed(3), +(soc * 100).toFixed(2)); X.plot(1, +(t / 60).toFixed(3), +st.v.toFixed(1)); }
    for (const k in STN) if (t - h < +k && t >= +k && +k > 0) event(`Өртөө: ${STN[k]}`, st);
    if (t >= TEND) { t = TEND; run = false; done = true; X.step(3); X.act("go", { n: "Аялал дууссан", on: false });
      X.note(`Аялал дууслаа: SOC ${nf(soc * 100, 0)}% — «Дүгнэлт» дар`, soc < 0.3); }
  }

  /* ---- 3D: купе вагоны огтлол (1:8 — 1 нэгж = 0.8 м), дугуйн хос → генератор, тохируулагч, аккумулятор, ачаалал; хэлхээний самбар ---- */
  const K = coachKit(X), bg = K.bg, AY = bg.AY, FL = K.FL, TOP = K.TOP, comp = K.comp;
  const pax = inst(X, new T.CylinderGeometry(0.16, 0.2, 0.85, 10).translate(0, 0.425, 0), X.mat("#ffffff", { r: 0.7 }),
    [[-7.55, FL + 0.67, 0.3], [-5.95, FL + 0.67, 0.9], [-3.45, FL + 0.67, 0.5], [-2.55, FL + 0.67, 1.1], [-0.95, FL + 0.67, 0.4]], ["#2563eb", "#be123c", "#15803d", "#a16207", "#7c3aed"]);
  inst(X, new T.SphereGeometry(0.14, 12, 9), X.mat("#e0b48f", { r: 0.7 }), [[-7.55, FL + 1.66, 0.3], [-5.95, FL + 1.66, 0.9], [-3.45, FL + 1.66, 0.5], [-2.55, FL + 1.66, 1.1], [-0.95, FL + 1.66, 0.4]]);
  X.tag(pax, "Зорчигчид (купе — 4 ортой тасалгаа)");
  // гэрэл, сэнс, цэнэглэх үүр
  const lampK = own(X, "#fefce8", { e: "#fde68a", ei: 0 }), lampC = own(X, "#fefce8", { e: "#fde68a", ei: 0 }), sockM = own(X, "#1f2937", { e: "#22c55e", ei: 0 });
  comp.forEach(([a, b]) => X.add(X.box(0.9, 0.06, 0.5, lampK), (a + b) / 2, TOP - 0.08, 0.6));
  [-6.75, -4.25, -1.75, 0.75].forEach((x) => X.add(X.box(0.5, 0.06, 0.3, lampC), x, TOP - 0.08, -1.3));
  X.tag(X.g.children.at(-1), "Коридорын (жижүүрийн) гэрэл — шөнийн горимд зөвхөн энэ асна");
  const fans = comp.map(([a, b]) => { const f = new T.Group(); f.position.set((a + b) / 2 + 0.6, TOP - 0.25, 1.2); X.g.add(f);
    f.add(X.cyl(0.06, 0.06, 0.2, "#334155")); inst(X, new T.BoxGeometry(0.5, 0.015, 0.09),
    X.mat("#cbd5e1", { m: 0.4 }), [0, 1, 2].map((i) => [0, 0, 0, 1, 1, 1, 0, i * TAU / 3, 0]), null, f); return f; });
  X.tag(fans[0], "Агааржуулалтын сэнс — 1.4 кВт (бүх вагоноор, сургалтын)");
  comp.forEach(([a]) => X.add(X.box(0.04, 0.1, 0.14, sockM), a + 0.05, FL + 1.2, 1.7));
  // үйлчилгээний хэсэг: цахилгааны самбар, бойлер, усны сав ба насос
  const panel = X.add(X.rbox(0.9, 1.6, 0.3, 0.04, "#cbd5e1", { r: 0.5 }), 1.2, FL + 0.9, -1.72);
    X.tag(panel, "Цахилгааны самбар (электрощит): гал хамгаалагч F1–F6, салааны унтраалга, вольтметр, амперметр");
  const ledM = LD.map(() => own(X, "#111827", { e: "#22c55e", ei: 0 }));
    ledM.forEach((m, i) => X.add(X.box(0.08, 0.08, 0.04, m), 0.88 + (i % 3) * 0.32, FL + 1.95 - Math.floor(i / 3) * 0.28, -1.56));
  X.add(X.cyl(0.34, 0.34, 1.6, "#7c2d12", { m: 0.35, r: 0.5 }), 0.0, FL, 1.3);
    X.tag(X.g.children.at(-1), "Халаалтын бойлер — эргэлтийн насос, автомат удирдлага 0.9 кВт");
  const tank = X.add(cylXc(X, 0.35, 1.6, "#94a3b8", { m: 0.5 }), 1.8, TOP - 0.45, 1.0); X.tag(tank, "Усны сав ба насос (0.6 кВт, ажлын мөчлөг ~30%)");
  const pumpR = X.add(X.cyl(0.14, 0.14, 0.3, "#0e7490", { m: 0.4 }), 2.6, FL + 0.1, 1.5);
  // доод тоноглол: кардан → генератор, тохируулагч, аккумуляторын хайрцаг
  const genG = new T.Group(); genG.position.set(-3.2, FL - 0.75, 0.55); X.g.add(genG);
  genG.add(cylXc(X, 0.3, 0.9, "#1e3a5f", { m: 0.45, r: 0.45 })); const genR = new T.Group(); genR.position.x = -0.5; genG.add(genR);
    genR.add(cylXc(X, 0.18, 0.1, "#64748b", { m: 0.6 }));
  genR.add(at(X.box(0.12, 0.32, 0.03, "#facc15"), 0, -0.16, 0));
  X.tag(genG.children[0], "Тэнхлэгийн генератор (сургалтын 8 кВт, 110 В): дугуйн хосоос редуктор-карданаар эргэнэ; залгагдах хурдаас доош салгагдана");
  const card = bar(X, 0.06, "#71717a"); seg(card, -6.0 + 1.156 * S, AY, 0.55, -3.75, FL - 0.75, 0.55);
  X.add(X.box(0.3, 0.3, 0.3, "#52525b", { m: 0.5 }), -6.0 + 1.156 * S, AY - 0.15, 0.55);
  const regB = X.add(X.rbox(0.8, 0.6, 0.6, 0.05, "#0f766e", { r: 0.5 }), -1.6, FL - 0.95, 0.6);
    X.tag(regB, "Хүчдэлийн тохируулагч ба урвуу гүйдлийн реле: генераторын хүчдэлийг U* барьж, аккумуляторын цэнэглэх " +
    "гүйдлийг хязгаарлана");
  const relM = own(X, "#111827", { e: "#22c55e", ei: 0 }); X.add(X.box(0.12, 0.12, 0.04, relM), -1.6, FL - 0.55, 0.92);
  const batB = X.add(X.box(2.6, 0.7, 1.2, own(X, "#334155", { op: 0.4 })), 1.3, FL - 1.05, 0.4); batB.renderOrder = 4;
  X.tag(batB, "Аккумуляторын батарей (сургалтын 300 А·ц, 110 В) — генератор салгагдсан үед бүх ачааллыг тэжээнэ");
  inst(X, new T.BoxGeometry(0.26, 0.5, 0.42), X.mat("#1f2937", { r: 0.5 }), Array.from({ length: 16 }, (_, i) => [0.2 + (i % 8) * 0.31, FL - 1.0, 0.13 + Math.floor(i / 8) * 0.52]));
  const socM = own(X, "#22c55e", { e: "#22c55e", ei: 0.8 }), socB = X.add(X.box(1, 0.1, 0.02, socM), 0.05, FL - 0.62, 1.01); socB.geometry.translate(0.5, 0, 0);
  const cabM = own(X, "#f59e0b", { e: "#f59e0b", ei: 0 }); [[-2.75, -2.0], [-1.2, 0.0]].forEach(([a, b]) => { const c = bar(X, 0.05, cabM);
    seg(c, a, FL - 0.7, 0.85, b, FL - 0.7, 0.85); });
  // хэлхээний самбар (канвас)
  const dg = stand(X, 4.6, 3.45, 1.1, { px: 1024, bg: "#0b1220" }); X.add(dg.g, 5.65, 0, 0.6, -0.32);
    X.tag(dg.scr.mesh, "Хэлхээний диаграм: идэвхтэй салаа шараар гэрэлтэнэ, тасарсан гал хамгаалагч — улаан");
  X.label("Тэнхлэгийн генератор", [-4.4, FL - 1.6, 1.2]); X.label("Тохируулагч", [-1.4, FL - 0.7, 1.2]); X.label("Аккумулятор 300 А·ц", [1.6, FL - 1.6, 1.2]);
  X.label("Цахилгааны самбар", [1.2, FL + 2.0, -1.4]); X.label("Купе: гэрэл, сэнс, үүр", [-4.3, TOP + 0.25, 0.6]);
  const stLbl = X.label("", [-4.0, TOP + 0.9, -1.2], { cls: "big" });

  let ang = 0, sx = 0, dirty = true, pT = 0; const cGo = X.col("#22c55e"), cBad = X.col("#ef4444");
  function look(dt) {
    const st = state(), vv = st.v / 3.6 * S * 0.15, on = !st.shed;
    sx += vv * dt; ang += vv / (0.4785 * S) * dt; bg.ws.forEach((w) => (w.g.rotation.z = -ang)); genR.rotation.x = ang * 3.2;
    K.scroll(sx);
    const uk = clamp((st.U - 90) / 30, 0.2, 1.1);
    lampK.emissiveIntensity = P.light === "full" && on ? 1.5 * uk : 0; lampC.emissiveIntensity = (P.light !== "off" && on) ? 1.2 * uk : 0;
    fans.forEach((f) => { if (P.fan && on) f.rotation.y += dt * 14 * uk; });
    pT += dt; if (P.pump && on && !(fzK === "pump" && fz === 1) && (pT % 3) < 1) pumpR.rotation.y += dt * 10;
    sockM.emissiveIntensity = P.sock && on && !(fzK === "sock" && fz === 1) ? 0.9 : 0;
    LD.forEach((d, i) => { const ok = !(d.k === fzK && fz === 1); ledM[i].emissive.copy(ok ? cGo : cBad);
      ledM[i].emissiveIntensity = st.br[i] > 0 || !ok ? 0.9 : 0.05; });
    relM.emissiveIntensity = gen ? 1.0 : 0.05; cabM.emissiveIntensity = gen ? 0.4 + 0.3 * Math.sin(pT * 6) : 0;
    socB.scale.x = Math.max(0.02, soc * 2.5); socM.color.setRGB(soc < 0.3 ? 0.9 : soc < 0.5 ? 0.9 : 0.1, soc < 0.3 ? 0.15 : soc < 0.5 ? 0.6 : 0.75, 0.15);
      socM.emissive.copy(socM.color);
    stLbl.set(`${hm(t)} · ${nf(st.v, 0)} км/ц · SOC ${nf(soc * 100, 0)}%`);
    return st;
  }
  function drawDiag(st) {
    dg.scr.set((g, W, H) => {
      const Y = 190, on = (i) => st.br[i] > 0, ACT = "#facc15", OFF = "#475569";
      txt(g, "Вагоны 110 В тогтмол гүйдлийн хэлхээ", 24, 34, { f: F(32, 800), c: "#93c5fd" });
        txt(g, `${hm(t)} · ${nf(st.v, 0)} км/ц${night(t) ? " · шөнө" : ""}`, W - 24, 34, { f: F(28, 800), c: "#fde68a",
        a: "right" });
      // генератор, реле
      g.lineWidth = 4; g.strokeStyle = gen ? ACT : OFF; g.beginPath(); g.arc(90, Y, 44, 0, TAU); g.stroke();
        txt(g, "Г", 90, Y, { f: F(40, 800), c: gen ? ACT : "#94a3b8", a: "center" });
      txt(g, gen ? `${nf(st.Pg, 1)} кВт` : "салгагдсан", 90, Y + 66, { f: F(20, 700), c: gen ? "#fde68a" : "#94a3b8", a: "center" });
      line2(g, [[134, Y], [176, Y]], gen ? ACT : OFF, 4); line2(g, gen ? [[176, Y], [226, Y]] : [[176, Y], [220, Y - 26]], gen ? ACT : "#f87171", 4);
        txt(g, "K", 200, Y - 40, { f: F(22, 800), c: "#cbd5e1",
        a: "center" });
      txt(g, `U* = ${+P.uset} В`, 90, Y + 100, { f: F(20, 700), c: "#5eead4", a: "center" });
      // шин
      line2(g, [[226, Y], [W - 30, Y]], st.U > 104 ? ACT : "#fb923c", 7);
        txt(g, `+110 В шин: U = ${nf(st.U, 1)} В`, 640, Y - 32, { f: F(24, 800), c: "#f8fafc", a: "center" });
      // аккумулятор
      const bx = 300; line2(g, [[bx, Y], [bx, 300]], Math.abs(st.Ib) > 0.5 ? ACT : OFF, 4);
      for (let k = 0; k < 4; k++) { line2(g, [[bx - 34, 300 + k * 18], [bx + 34, 300 + k * 18]], "#e2e8f0", 4);
        line2(g, [[bx - 18, 309 + k * 18], [bx + 18, 309 + k * 18]], "#e2e8f0", 7); }
      rr(g, bx - 50, 392, 100, 26, 6); g.strokeStyle = "#94a3b8"; g.lineWidth = 2; g.stroke();
        g.fillStyle = soc < 0.3 ? "#ef4444" : soc < 0.5 ? "#f59e0b" : "#22c55e"; g.fillRect(bx - 48, 394, 96 * soc, 22);
      txt(g, `SOC ${nf(soc * 100, 0)}%`, bx, 438, { f: F(22, 800), c: "#f8fafc", a: "center" });
      txt(g, st.Ib >= 0 ? `цэнэглэж +${nf(st.Ib, 1)} А` : `цэнэг гаргаж ${nf(st.Ib, 1)} А`, bx, 466, { f: F(20, 700), c: st.Ib >= 0 ? "#4ade80" : "#fb923c", a: "center" });
      // салаанууд
      LD.forEach((d, i) => {
        const x = 420 + i * 98, a = on(i), bad = d.k === fzK && fz === 1, c = a ? ACT : OFF;
        line2(g, [[x, Y], [x, 238]], c, 4); g.strokeStyle = bad ? "#ef4444" : c; g.lineWidth = 3; g.strokeRect(x - 10, 238, 20, 34);
          if (bad) { line2(g, [[x - 14, 234], [x + 14, 276]], "#ef4444", 4); line2(g, [[x + 14,
          234], [x - 14, 276]], "#ef4444", 4); }
        txt(g, d.f, x + 16, 255, { f: F(16, 700), c: "#94a3b8" });
        const sw = d.k === "light" ? P.light !== "off" : !!P[d.k]; line2(g, [[x, 272], [x, 300]], c, 4);
          line2(g, sw ? [[x, 300], [x, 336]] : [[x, 300], [x + 22, 330]], sw ? c : "#94a3b8", 4); line2(g, [[x, 336], [x,
          350]], c, 4);
        g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(x, 376, 26, 0, TAU); g.stroke(); if (a) { g.fillStyle = "rgba(250,204,21,.25)"; g.fill(); }
        txt(g, d.s, x, 424, { f: F(19, 800), c: a ? "#fde68a" : "#94a3b8", a: "center" });
          txt(g, a ? `${nf(st.br[i] * 1000 / Math.max(1, st.U), 1)} А` : "—", x, 452, { f: F(18, 700), c: "#e2e8f0", a: "center" });
      });
      const y2 = H - 160; g.fillStyle = "#111c2e"; g.fillRect(16, y2, W - 32, 144);
      txt(g, `Ачаалал ${nf(st.PL, 2)} кВт · генератор ${nf(st.Pg, 2)} кВт (боломжит ${nf(st.Pav, 1)})`, 32, y2 + 30, { f: F(24, 700), c: "#e2e8f0" });
      txt(g, `ЦХХ E = ${nf(st.E, 1)} В · хэт цэнэглэлт ${nf(oc, 1)} А·ц · SOC_min ${nf(smin * 100, 0)}%`, 32, y2 + 68, { f: F(24, 700), c: oc > 15 ? "#f87171" : "#cbd5e1" });
      txt(g, st.shed ? "АККУМУЛЯТОР ДУУССАН — ачааллыг тасаллаа!" : fz === 1 ? `Гал хамгаалагч ${LD.find((q) => q.k === fzK).f} тасарсан` : done ? "Аялал дууссан" : run ? "Аялал үргэлжилж байна" : "Түр зогссон", 32,
        y2 + 108, { f: F(26, 800), c: st.shed || fz === 1 ? "#f87171" : "#4ade80" });
    });
  }
  function fuse() {
    if (fz !== 1) { X.note(fz === 2 ? "Гал хамгаалагч аль хэдийн солигдсон" : "Бүх гал хамгаалагч хэвийн байна"); return; }
    const d = LD.find((q) => q.k === fzK);
    if (P[fzK]) { fw++; X.note(`«${d.n}» салаа асаалттай байна — гэмтэлтэй хэрэглэгчийг тусгаарлалгүй сольсон тул ${d.f} дахин тасарлаа. Эхлээд салааг унтраа`, true); event(`${d.f} дахин тасарлаа (тусгаарлаагүй)`,
      state()); return; }
    fz = 2; X.step(2); X.note(`${d.f}-г сольж гэмтэлтэй хэрэглэгчийг салгав — одоо «${d.n}» салааг асааж болно`);
      event(`${d.f} солигдов (салаа тусгаарлагдсан)`, state()); dirty = true;
  }
  function record() { const st = state(); X.row([hm(t), "Хэмжилт", Math.round(st.v), Math.round(soc * 100), +nf(st.PL, 2), +nf(st.Pg, 2)]); }
  function summary() {
    const s = [[done, 10, `аялал бүрэн дууссан (${hm(t)})`], [soc >= 0.3, 30, `төгсгөлийн SOC ${nf(soc * 100, 0)}% ≥ 30%`], [smin >= 0.2, 10, `хамгийн бага SOC ${nf(smin * 100, 0)}% ≥ 20%`],
      [dark <= 5, 15, `шөнө харанхуй хоцроогүй (${nf(dark, 0)} мин)`], [P.season === "w" ? cold <= 30 : hot <= 30, 15, P.season === "w" ? `халаалтын удирдлага тасраагүй (${nf(cold, 0)} мин)` : `өдөр агааржуулалт ` +
        `ажилласан (тасалдал ${nf(hot, 0)} мин)`],
      [oc <= 15, 10, `хэт цэнэглэлт ${nf(oc, 1)} ≤ 15 А·ц (U* = ${+P.uset} В)`], [fz !== 1 && fw === 0 && (fz === 2 || t < fzT), 10,
        fz === 2 ? "гал хамгаалагчийг тусгаарлаж зөв сольсон" : fz === 1 ? "тасарсан гал хамгаалагч солигдоогүй" : fw ? "тусгаарлалгүй сольсон" : "гал хамгаалагч хэвийн"]];
    const sc = s.reduce((a, q) => a + (q[0] ? q[1] : 0), 0); X.step(4);
    X.result(`<b>Вагоны цахилгаан хангамж — ${sc}/100</b><br>` + s.map((q) => `${OK(q[0])} ${q[2]}`).join("<br>") +
      `<br>Генератор залгагдах хурд ≈ ${Number.isFinite(vlast) ? nf(vlast, 0) : "—"} км/ц; үйлдвэрлэсэн ${nf(eg, 1)} кВт·ц, хэрэглэсэн ${nf(el, 1)} кВт·ц. Генератор, аккумулятор, ачааллын тоо — сургалтын утга.`);
  }
  const g5 = gate(5);
  const I = {
    title: "Зорчигчийн вагоны цахилгаан хангамж: генератор, аккумулятор, эрчим хүчний баланс",
    goal: "Купе вагоны <b>110 В тогтмол гүйдлийн хангамжийн</b> бүтцийг (тэнхлэгийн генератор, хүчдэлийн тохируулагч ба урвуу гүйдлийн реле, аккумулятор, гал хамгаалагчтай салаанууд) судалж, 20 цагийн аяллын хурдны " +
      "профиль дээр <b>генератор залгагдах хурд</b>, <b>аккумуляторын цэнэг (SOC)</b>, хэт цэнэглэлтийг ажиглах; ачааллыг удирдаж аяллыг <b>SOC ≥ 30%</b>-тай, шөнийн гэрэл, халаалтыг тасалдуулалгүй дуусгах.",
    kit: ["Купе вагоны огтлол (1:8): 3 тасалгаа, үйлчилгээний хэсэг, доод тоноглол", "Тэнхлэгийн генератор 8 кВт, 110 В (редуктор-кардан) — сургалтын", "Хүчдэлийн тохируулагч (U* 118–142 В), урвуу гүйдлийн реле",
      "Аккумулятор 300 А·ц, ЦХХ 100…130 В, дотоод эсэргүүцэл 0.08 Ом — сургалтын", "Ачаалал: гэрэл 1.6/0.35, сэнс 1.4, насос 0.18 (дундаж), үүр 0.8/0.5, халаалтын удирдлага 0.9, үйлчилгээ 1.2 кВт — сургалтын",
      "Гал хамгаалагч F1–F6, хэлхээний диаграм"],
    theory: "<p><b>Генератор</b> дугуйн хосоос эргэх тул хүчдэл ба чадал хурдаас хамаарна: урвуу гүйдлийн реле v ≥ v<sub>залг</sub> (сургалтын 33–42 км/ц) үед генераторыг шинд залгаж, v &lt; v<sub>залг</sub> − 4 км/ц " +
      "үед салгана; боломжит чадал P<sub>г</sub> = P<sub>н</sub>·min(1, 0.35 + (v − v<sub>залг</sub>)/20).</p>" +
      "<p><b>Тохируулагч</b> шинийн хүчдэлийг U* барина; аккумуляторын гүйдэл I<sub>а</sub> = (U − E)/R<sub>а</sub> (≤ 0.2C = 60 А), E(SOC) — ЦХХ. Генераторын чадал хүрэлцэхгүй бол U буурч U² − E·U − " +
        "R<sub>а</sub>(P<sub>г</sub> − P<sub>ач</sub>) = 0; генератор салгагдсан үед бүх ачаалал аккумулятороос: U² − E·U + R<sub>а</sub>·P<sub>ач</sub> = 0, I = −P<sub>ач</sub>/U.</p>" +
      "<p><b>Цэнэгийн баланс:</b> dQ/dt = I<sub>а</sub>·η<sub>цэн</sub> (η = 0.92 цэнэглэхэд), SOC = Q/C. U* хэт их бол дүүрсэн аккумулятор руу гүйдэл орсоор (хэт цэнэглэлт — ус задрал, халалт), хэт бага бол бүрэн " +
        "цэнэглэгдэхгүй. Шөнө, удаан зогсоолд ачааллыг хэмнэж (жижүүрийн гэрэл, шаардлагагүй хэрэглэгчийг унтраах) аккумуляторыг хамгаална. <b>Гал хамгаалагч</b> тасарвал гэмтэлтэй салааг тусгаарлаж байж сольно.</p>",
    safety: "110 В тогтмол гүйдлийн хэлхээнд ажиллахдаа самбарын үндсэн унтраалгыг салгаж, «Бүү залга» тэмдэг өлгөнө; гал хамгаалагчийг зөвхөн нэрлэсэн гүйдлийн утгаар, салааг тусгаарласан үед сольно (утсаар " +
      "«жийргэвч» хийхийг хориглоно); аккумуляторын хайрцгийг цэнэглэлтийн үеийн устөрөгчөөс агааржуулж, ил гал, оч гаргахгүй; генераторын кардан эргэж байхад вагоны доор ажиллахгүй.",
    steps: ["Ачааллын салаа, тохируулагчийн U*-ыг тохируулаад аяллыг эхлүүл", "Генератор хэдэн км/ц-т залгагдаж, өгсүүрийн 38 км/ц хэсэгт юу болохыг ажигла (хүснэгт)",
      "Гал хамгаалагч тасарвал салааг унтрааж (тусгаарлаж) байгаад соль",
      "Шөнө ба хилийн удаан зогсоолд ачааллыг хэмнэж аяллыг SOC ≥ 30%-тай дуусга", "Дүгнэлт: эрчим хүчний баланс, хэт цэнэглэлт, тав тух"],
    params: [
      { k: "light", n: "Гэрэлтүүлэг", opts: [["full", "Бүтэн (1.6 кВт)"], ["night", "Шөнийн/жижүүрийн (0.35 кВт)"], ["off", "Унтраасан"]], v: "full" },
      { k: "fan", n: "Сэнс — агааржуулалт (1.4 кВт)", bool: true, v: true }, { k: "pump", n: "Усны насос (0.18 кВт)", bool: true, v: true },
      { k: "sock", n: "Цэнэглэх үүр (0.8 / 0.5 кВт)", bool: true, v: true }, { k: "heat", n: "Халаалтын удирдлага (0.9 кВт)", bool: true, v: true },
      { k: "serv", n: "Үйлчилгээ: хөргөгч, ус буцалгагч (1.2 кВт)", bool: true, v: true },
      { k: "uset", n: "Тохируулагчийн хүчдэл U*", u: "В", min: 118, max: 142, step: 1, v: 134 },
      { k: "season", n: "Улирал", opts: [["w", "Өвөл (халаалт заавал)"], ["s", "Зун (өдөр агааржуулалт заавал)"]], v: "w" },
      { k: "acc", n: "Хугацааны хурдасгал", opts: [["300", "×300 (1 с = 5 мин)"], ["600", "×600 (1 с = 10 мин)"], ["1200", "×1200 (1 с = 20 мин)"]], v: "600" },
    ],
    actions: [{ k: "go", n: "Аялал эхлүүлэх", icon: "play", pri: true }, { k: "fuse", n: "Гал хамгаалагч солих", icon: "zap" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Аяллын хугацаа, ц", y: "SOC, % · хурд, км/ц", type: "line", series: [{ n: "SOC, %", c: "#16a34a" }, { n: "Хурд, км/ц", c: "#64748b" }], xr: [0, 20], yr: [0, 100], lines: [{ y: 30, n: "SOC 30%",
      c: "#dc2626" }] },
    cols: ["Цаг", "Үйл явдал", "v, км/ц", "SOC, %", "Ачаалал, кВт", "Генератор, кВт"],
    view: { pos: [-1.0, 7.0, 22.0], target: [-0.9, 2.5, 0] },
    reset() {
      seedInit(newSeed()); t = 0; run = false; done = false; soc = smin = soc0; oc = dark = cold = hot = 0; gen = false; fz = 0; fw = 0; eg = el = 0; vlast = NaN;
        nEv = 0; plT = -1;
      X.clearRows(); X.result(null); X.plotClear(); X.act("go", { n: "Аялал эхлүүлэх", on: false }); dirty = true; drawDiag(look(0));
    },
    onParam(k) { dirty = true; if (k === "uset" || k === "light") X.step(0); },
    onAction(k) {
      if (k === "go") { if (done) { X.note("Аялал дууссан — «Эхнээс» товчоор дахин эхлүүл"); return; } run = !run;
        X.act("go", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); X.step(0); }
      else if (k === "fuse") fuse(); else if (k === "rec") record(); else if (k === "chk") summary();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && !done) { let m = dt * (+P.acc || 600) / 60; while (m > 1e-9 && !done) { const h = Math.min(0.5, m); step(h); m -= h; } dirty = true; }
      const st = look(dt); if (g5(dt) && dirty) { dirty = false; drawDiag(st); }
    },
    read() {
      const st = state();
      return [["Цаг · хурд", `${hm(t)} · ${nf(st.v, 0)} км/ц`], ["Генератор", gen ? `залгагдсан · ${nf(st.Pg, 2)} кВт` : "салгагдсан"], ["Шинийн хүчдэл U", nf(st.U, 1), "В"],
        ["Аккумуляторын гүйдэл", (st.Ib >= 0 ? "+" : "") + nf(st.Ib, 1), "А"], ["Цэнэг SOC (хамгийн бага)", `${nf(soc * 100, 1)} (${nf(smin * 100, 0)})`, "%"], ["Ачаалал", nf(st.PL, 2), "кВт"],
        ["Залгагдах хурд (ажигласан)", Number.isFinite(vlast) ? nf(vlast, 0) : "—", "км/ц"], ["Хэт цэнэглэлт", nf(oc, 1), "А·ц"],
        ["Гал хамгаалагч", fz === 1 ? `${LD.find((q) => q.k === fzK).f} ТАСАРСАН` : fz === 2 ? "солигдсон" : "хэвийн"], ["Харанхуй / тав тухгүй", `${nf(dark, 0)} / ${nf(P.season === "w" ? cold : hot, 0)}`, "мин"]];
    },
    busy: () => run,
    snap: () => ({ sd: seed, t, run, done, soc, smin, oc, dark, cold, hot, gen, fz, fw, eg, el, vl: Number.isFinite(vlast) ? vlast : null, ne: nEv, pl: plT }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seedInit(int(s.sd, 1, 4294967295, seed)); t = num(s.t, 0, TEND, 0); run = s.run === true; done = s.done === true; soc = num(s.soc, 0, 1, soc0);
        smin = num(s.smin, 0, 1, soc);
      oc = num(s.oc, 0, 1e4, 0); dark = num(s.dark, 0, 2000, 0); cold = num(s.cold, 0, 2000, 0); hot = num(s.hot, 0, 2000, 0); gen = s.gen === true;
        fz = int(s.fz, 0, 2, 0); fw = int(s.fw, 0, 999, 0);
      eg = num(s.eg, 0, 1e5, 0); el = num(s.el, 0, 1e5, 0); vlast = s.vl == null ? NaN : num(s.vl, 0, 200, NaN); nEv = int(s.ne, 0, 1e5, 0);
        plT = num(s.pl, -1, TEND, -1);
      X.act("go", { n: done ? "Аялал дууссан" : run ? "Түр зогсоох" : t > 0 ? "Үргэлжлүүлэх" : "Аялал эхлүүлэх", on: run }); dirty = true; drawDiag(look(0));
    },
    dispose() {},
  };
  return I;
};

/* ======================= hvac — купе вагоны халаалт, хөргөлт, агаар сэлгэлт: дулааны баланс, RC загвар, CO₂ ======================= */
M.hvac = (X) => {
  const P = X.p, TEND = 360, V = 170, C0 = 420, GCO = 0.018, QP = 0.116, QEQ = 0.8, CP = 0.335 / 1000, LDOOR = 800, RES = 1.2, LSUP = 4500;
  // хүрээлэх бүтэц: F — талбай (м²), k — дулаан дамжуулалтын коэффициент (Вт/м²·К) — сургалтын утга (купе вагон)
  const EL = [{ n: "Хана", F: 105, k: 0.95 }, { n: "Цонх", F: 22, k: 2.6 }, { n: "Шал", F: 62, k: 1.05 }, { n: "Дээвэр", F: 68, k: 0.85 }];
  // RC загвар: агаар (CA) ба бүтэц, дотор тохижилт (CS) — кВт·мин/К; HAS — агаар↔бүтэц, UAso — бүтэц→гадна (тогтвортой үед нийлбэр нь Σk·F)
  const UAop = (EL[0].F * EL[0].k + EL[2].F * EL[2].k + EL[3].F * EL[3].k) / 1000, HAS = 1.5, UAso = 1 / (1 / UAop - 1 / HAS), CA = 20, CS = 150;
  const r1 = (v) => Math.round(fin(v) * 10) / 10;
  let seed = 1, linf = 120, kwf = 1, u0 = 0.5, doors = [], t = 0, run = false, done = false, ta = 14, ts = 14, co = 600, cmx = 0, qh = 0, qc = 0, hOn = false, cOn = false;
  let off = 0, sim = 0, eEl = 0, coal = 0, dmEnd = -1, nDoor = 0, nRec = 0, plT = -1, rwT = 0, wasDoor = false;
  const winter = () => +P.tout < 10, band = () => (winter() ? [18, 22] : [20, 26]);
  // seed: нэвчилт (хаалга, цонхны битүүмж), цонхны k-ийн өсөлт, эхний температур, зогсоолын (хаалга нээгдэх) цаг
  function seedInit(sd) {
    seed = sd >>> 0 || 1; const r = rng(seed);
    linf = Math.round(60 + 120 * r()); kwf = +(1 + 0.25 * r()).toFixed(3); u0 = r();
    doors = [70, 170, 270].map((a) => [Math.round(a + 40 * r()), Math.round(4 + 3 * r())]);
  }
  const t0In = () => (winter() ? 12 + 4 * u0 : +P.tout + 1 + 2 * u0), c0In = () => C0 + 150 + 200 * u0;
  const doorAt = (tt) => tt < dmEnd || doors.some(([a, d]) => tt >= a && tt < a + d);
  const hm = (tt) => { const m = Math.round(8 * 60 + tt) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  const bandLines = () => { const b = band(); return [{ y: b[0], n: `${b[0]} °C`, c: "#16a34a" }, { y: b[1], n: `${b[1]} °C`, c: "#16a34a" }, { y: 15, n: "CO₂ 1500", c: "#7c3aed" }]; };
  // дулааны урсгал (кВт): + — агаарт орно, − — агаараас гарна
  function flows() {
    const to = +P.tout, I = +P.sun, N = +P.n, dr = doorAt(t), lv = N * +P.q, lt = lv + linf + (dr ? LDOOR : 0), d = ta - to;
    const el = EL.map((e, i) => -(e.F * e.k * (i === 1 ? kwf : 1) / 1000) * d), st = -(HAS * (ta - ts) - UAop * d);
    const vent = -CP * lt * d, pax = N * QP, sun = 0.0045 * I, eq = QEQ, loss = el[0] + el[1] + el[2] + el[3] + st;
    return { to, I, N, dr, lv, lt, d, el, st, vent, pax, sun, eq, loss, net: loss + vent + pax + sun + eq + qh - qc, sunS: 0.004 * I };
  }
  // тооцооны (тогтвортой) чадал: өвөл — шөнө (нар 0), t_д = 20 °C; зун — t_д = 24 °C, нар тооцно; нэвчилт 120 м³/ц (нэрлэсэн)
  function req() {
    const to = +P.tout, N = +P.n, L0 = N * +P.q + 120, UA = UAop + EL[1].F * EL[1].k / 1000;
    if (winter()) return { h: Math.max(0, (UA + CP * L0) * (20 - to) - N * QP - QEQ), c: 0, L0, UA };
    return { h: 0, c: Math.max(0, (UA + CP * L0) * (to - 24) + N * QP + QEQ + 0.0085 * +P.sun), L0, UA };
  }
  function ctrl() {
    const sp = +P.sp;
    if (!P.thermo) { hOn = +P.ph > 0; cOn = +P.pc > 0; return; }
    hOn = hOn ? ta < sp + 0.3 : ta < sp - 0.5; cOn = cOn ? ta > sp + 0.2 : ta > sp + 1.0;
  }
  function row(s) { const f = flows(); X.row([hm(t), s, r1(f.to), r1(ta), Math.round(co), r1(-f.loss), r1(-f.vent), r1(f.pax + f.sun + f.eq), r1(qh), r1(qc)]); }
  function step(h) { // h — минут
    ctrl(); const f = flows();
    qh += ((hOn ? +P.ph : 0) - qh) * (1 - Math.exp(-h / (P.htype === "coal" ? 25 : 1)));
    qc += ((cOn ? +P.pc * clamp(1 - 0.015 * (f.to - 35), 0.6, 1) : 0) - qc) * (1 - Math.exp(-h / 2));
    ta += f.net * h / CA; ts += (HAS * (ta - ts) - UAso * (ts - f.to) + f.sunS) * h / CS;
    const ceq = C0 + f.N * GCO * 1e6 / f.lt; co = ceq + (co - ceq) * Math.exp(-f.lt * h / 60 / V);
    if (P.htype === "el") eEl += qh / 0.98 * h / 60; else coal += qh * h / 60 / 4.5;
    eEl += (qc / 2.6 + 0.9) * h / 60;
    if (f.dr && !wasDoor) { nDoor++; row(t < dmEnd ? "Хаалга нээв (гараар)" : "Зогсоол — хаалга нээгдэв"); X.step(2); } wasDoor = f.dr;
    t += h; const b = band();
    if (t > 60 && (ta < b[0] || ta > b[1])) off += h; if (t > 30) cmx = Math.max(cmx, co); if (qh > 0.5 && qc > 0.5) sim += h;
    if (plT < 0 || t - plT >= 3) { plT = t; const x = +(t / 60).toFixed(3); X.plot(0, x, r1(ta)); X.plot(1, x, r1(ts)); X.plot(2, x, r1(co / 100)); X.plot(3, x, r1(qh - qc)); }
    if (t - rwT >= 30 - 1e-9) { rwT += 30; row("30 мин тутмын хэмжилт"); }
    if (t >= TEND - 1e-9) {
      t = TEND; run = false; done = true; X.step(3); X.act("go", { n: "Аялал дууссан", on: false });
      X.note(`6 цагийн аялал дууслаа: T = ${nf(ta, 1)} °C, тав тухгүй ${nf(off, 0)} мин — «Дүгнэлт» дар`, off > 30);
    }
  }

  /* ---- 3D: купе вагоны огтлол — зорчигч, халаалтын хоолой, бойлер/цахилгаан халаагуур, дээврийн хөргөгч, суваг, агаарын урсгал ---- */
  const K = coachKit(X), bg = K.bg, FL = K.FL, TOP = K.TOP, comp = K.comp, low = isLow();
  const paxB = imesh(X, new T.CylinderGeometry(0.16, 0.2, 0.8, 10).translate(0, 0.4, 0), X.mat("#ffffff", { r: 0.7 }), 18);
  const paxH = imesh(X, new T.SphereGeometry(0.14, 12, 9), X.mat("#e0b48f", { r: 0.7 }), 18);
  ["#2563eb", "#be123c", "#15803d", "#a16207", "#7c3aed", "#0e7490"].forEach((c, j) => { const cc = X.col(c); for (let i = j; i < 18; i += 6) paxB.setColorAt(i, cc); });
  X.tag(paxB, "Зорчигчид — нэг бүр ~116 Вт дулаан, ~18 л/ц CO₂ ялгаруулна");
  const seatO = K.seats.filter((s) => s[1] < FL + 1).concat(K.seats.filter((s) => s[1] >= FL + 1));
  let nShown = -1;
  function paxShow() {
    const n = Math.round(clamp(+P.n, 0, 54) / 3); if (n === nShown) return; nShown = n;
    for (let i = 0; i < 18; i++) { if (i < n) { const [x, y, z] = seatO[i]; put(paxB, i, x, y, z); put(paxH, i, x, y + 0.94, z); } else { hide(paxB, i); hide(paxH, i); } }
    U(paxB); U(paxH);
  }
  const pipeM = own(X, "#9a3412", { m: 0.5, r: 0.45, e: "#f97316", ei: 0 });
  [[1.78, FL + 0.12], [1.78, FL + 0.26], [-1.82, FL + 0.12]].forEach(([z, y]) => X.add(cylXc(X, 0.045, 7.5, pipeM), -4.25, y, z));
  X.tag(X.g.children.at(-1), "Халаалтын хоолой — бойлерын халуун ус эргэлдэнэ (гэрэлтэлт = халаагуурын гаралт)");
  // нүүрсэн усан бойлер ба цахилгаан халаагуурын шүүгээ (сонголтоор)
  const boilG = new T.Group(); boilG.position.set(0.7, FL, 1.0); X.g.add(boilG);
  boilG.add(X.cyl(0.42, 0.42, 1.9, "#7c2d12", { m: 0.35, r: 0.5 })); const fireM = own(X, "#1c1917", { e: "#f97316", ei: 0 });
  boilG.add(at(X.box(0.32, 0.26, 0.05, fireM), 0, 0.3, 0.41)); boilG.add(at(X.cyl(0.08, 0.08, TOP - FL - 1.9, "#374151", { m: 0.5 }), 0, 1.9, 0));
  X.tag(boilG.children[0], "Нүүрсэн усан бойлер: түлшний хайрцаг, усан хүрэм, эргэлтийн насос — инерцтэй (τ ≈ 25 мин, сургалтын)");
  const elG = new T.Group(); elG.position.set(0.7, FL, 1.0); X.g.add(elG);
  elG.add(X.rbox(0.9, 1.5, 0.6, 0.04, "#cbd5e1", { r: 0.5 })); const coilM = own(X, "#334155", { e: "#ef4444", ei: 0 });
  inst(X, new T.BoxGeometry(0.7, 0.04, 0.05), coilM, [0, 1, 2, 3, 4].map((i) => [0, 0.35 + i * 0.2, 0.31]), null, elG);
  X.tag(elG.children[0], "Цахилгаан халаагуур (калорифер) — хурдан (τ ≈ 1 мин), өндөр хүчдэлийн шугамаас тэжээгдэнэ");
  // дээврийн хөргөгч, агаар нийлүүлэх суваг
  const acG = new T.Group(); acG.position.set(-4.25, TOP + 0.04, -0.2); X.g.add(acG);
  const acM = own(X, "#94a3b8", { m: 0.4, r: 0.45, e: "#38bdf8", ei: 0 }); acG.add(X.rbox(3.2, 0.55, 2.6, 0.08, acM));
  const acFan = new T.Group(); acFan.position.set(0.8, 0.6, 0); acG.add(acFan);
  inst(X, new T.BoxGeometry(0.44, 0.02, 0.16).translate(0.22, 0, 0), X.mat("#1f2937", { r: 0.5 }), [0, 1, 2].map((i) => [0, 0, 0, 1, 1, 1, 0, i * TAU / 3, 0]), null, acFan);
  acG.add(at(X.cyl(0.5, 0.5, 0.06, "#475569", { open: true, m: 0.5 }), 0.8, 0.55, 0));
  X.tag(acG.children[0], "Дээврийн хөргөгч (компрессор, конденсатор, ууршуулагч) — хүйтний чадал 0–40 кВт, COP ≈ 2.6 (сургалтын)");
  const ductM = own(X, "#cbd5e1", { op: 0.5 }), duct = X.add(X.box(7.6, 0.3, 0.5, ductM), -4.25, TOP - 0.34, -1.3); duct.renderOrder = 5;
  X.add(X.box(0.5, 0.4, 0.5, ductM), -4.25, TOP - 0.04, -1.3);
  inst(X, new T.BoxGeometry(0.5, 0.05, 0.3), X.mat("#64748b", { r: 0.5 }), comp.map(([a, b]) => [(a + b) / 2, TOP - 0.38, -0.62]));
  X.tag(duct, "Агаар нийлүүлэх суваг: цэвэр агаар + эргэлтийн агаар купе тус бүрд сараалжаар орно");
  const door = X.add(X.box(0.06, 2.4, 0.9, X.mat("#334155", { r: 0.5 })), 3.08, FL, -1.3); X.tag(door, "Тамбурын хаалга — зогсоолд нээгдэхэд хүйтэн агаар орно (сургалтын 800 м³/ц)");
  // агаарын урсгалын бөөмс (өнгө = температур), цас
  const NP = low ? 150 : 300, A = ptsys(X, NP), pu = new Float32Array(NP), pv = new Float32Array(NP), pj = new Float32Array(NP), pd = new Float32Array(NP);
  { const r = rng(7); for (let i = 0; i < NP; i++) { pu[i] = r(); pv[i] = 0.7 + 0.6 * r(); pj[i] = (r() - 0.5) * 2.0; pd[i] = 0.35 * r(); A.al[i] = 0.8; A.sz[i] = 0.16; } }
  const NS = low ? 60 : 140, SN = ptsys(X, NS), sp0 = new Float32Array(NS * 3);
  { const r = rng(11); for (let i = 0; i < NS; i++) { sp0[i * 3] = -8 + 16 * r(); sp0[i * 3 + 1] = 7 * r(); sp0[i * 3 + 2] = 2.3 + 2.3 * r(); SN.pc[i * 3] = SN.pc[i * 3 + 1] = SN.pc[i * 3 + 2] = 0.95; SN.sz[i] = 0.08;
    } }
  const TS = [[-30, 0.1, 0.25, 0.95], [0, 0.35, 0.65, 1.0], [16, 0.75, 0.92, 1.0], [21, 0.95, 0.95, 0.85], [26, 1.0, 0.78, 0.3], [40, 1.0, 0.25, 0.1]];
  function tcol(T0, a, k) { let i = 1; while (i < TS.length - 1 && T0 > TS[i][0]) i++; const p = TS[i - 1], q = TS[i], u = clamp((T0 - p[0]) / (q[0] - p[0]), 0, 1); a[k] = lerp(p[1], q[1], u); a[k + 1] = lerp(p[2],
    q[2], u); a[k + 2] = lerp(p[3], q[3], u); }
  // самбар: дулааны баланс; дээр нь термометр ба CO₂ мэдрэгч
  const dg = stand(X, 4.6, 3.45, 1.1, { px: 1024, bg: "#0b1220" }); X.add(dg.g, 5.65, 0, 0.6, -0.32); X.tag(dg.scr.mesh, "Дулааны балансын самбар: алдагдал — улаан, олз — ногоон");
  const gT = gauge(X, { min: -40, max: 40, step: 20, unit: "°C", title: "Дотор", r: 0.42 }), gC = gauge(X, { min: 0, max: 3000, step: 500, unit: "ppm", title: "CO₂", red: 1500, r: 0.42 });
  gT.g.position.set(-1.1, 5.12, 0.02); gC.g.position.set(1.1, 5.12, 0.02); dg.g.add(gT.g, gC.g); dg.g.add(at(X.box(3.2, 0.06, 0.08, "#475569", { m: 0.5 }), 0, 4.64, -0.05));
  X.label("Дээврийн хөргөгч", [-4.25, TOP + 0.95, -0.2]); X.label("Агаарын суваг", [-7.1, TOP - 0.55, -1.3]); X.label("Халаалтын хоолой", [-7.0, FL + 0.55, 1.95]);
  const hLbl = X.label("", [0.7, FL + 2.35, 1.0]), stLbl = X.label("", [-4.0, TOP + 1.75, -1.2], { cls: "big" }); X.label("Тамбурын хаалга", [3.1, FL + 2.7, -1.3]);

  let sx = 0, ang = 0, doorK = 0, snT = 0, dirty = true, hTyp = "";
  function look(dt) {
    const f = flows(), v = run && !f.dr ? 80 : 0, vv = v / 3.6 * K.S * 0.15, coalOn = P.htype === "coal", hk = +P.ph > 0 ? qh / +P.ph : 0;
    sx += vv * dt; ang += vv / (0.4785 * K.S) * dt; K.scroll(sx); bg.ws.forEach((w) => (w.g.rotation.z = -ang)); paxShow();
    boilG.visible = coalOn; elG.visible = !coalOn; fireM.emissiveIntensity = coalOn ? 0.15 + 1.6 * hk : 0; coilM.emissiveIntensity = coalOn ? 0 : 1.4 * hk;
    if (hTyp !== P.htype) { hTyp = P.htype; hLbl.set(coalOn ? "Нүүрсэн усан бойлер" : "Цахилгаан халаагуур"); }
    pipeM.emissiveIntensity = clamp(qh / 30, 0, 1) * (coalOn ? 0.9 : 0.35); acM.emissiveIntensity = clamp(qc / 25, 0, 1) * 0.8; acFan.rotation.y += dt * (qc > 0.5 ? 16 : 0);
    K.winM.emissiveIntensity = 0.15 + 0.9 * +P.sun / 1000; doorK += ((f.dr ? 1 : 0) - doorK) * Math.min(1, dt * 3); door.position.z = -1.3 + 0.85 * doorK;
    // бөөм: купе бүрт тойрог — суваг (тааз) → гадна хана → шал (хоолой) → коридор тал
    const tsup = ta - (f.lv / LSUP) * (ta - f.to) + ((coalOn ? 0 : qh) - qc) / (CP * LSUP), bump = coalOn ? 14 * hk : 0, cw = 0.06 * (ta - f.to);
    const spd = 0.04 + 0.05 * Math.min(1, (qh + qc) / 20) + 0.03 * Math.min(1, f.lt / 1500);
    for (let i = 0; i < NP; i++) {
      const s = (pu[i] = (pu[i] + spd * pv[i] * dt) % 1), d = pd[i], za = -0.45 + d, zb = 1.6 - d, yl = FL + 0.35 + d, yh = TOP - 0.45 - d, wz = zb - za, hy = yh - yl, L0 = s * 2 * (wz + hy);
      let z, y, T0;
      if (L0 < wz) { const u = L0 / wz; z = za + L0; y = yh; T0 = lerp(tsup, ta, u); }
      else if (L0 < wz + hy) { const u = (L0 - wz) / hy; z = zb; y = yh - (L0 - wz); T0 = ta - cw * u; }
      else if (L0 < 2 * wz + hy) { const u = (L0 - wz - hy) / wz; z = zb - (L0 - wz - hy); y = yl; T0 = ta - cw * (1 - u) + bump * (1 - u); }
      else { z = za; y = yl + (L0 - 2 * wz - hy); T0 = ta; }
      const k3 = i * 3; A.pos[k3] = -6.75 + 2.5 * (i % 3) + pj[i]; A.pos[k3 + 1] = y; A.pos[k3 + 2] = z; tcol(T0, A.pc, k3);
    }
    A.upd();
    snT += dt; const snow = f.to < 0;
    for (let i = 0; i < NS; i++) {
      const k3 = i * 3; SN.al[i] = snow ? 0.85 : 0; if (!snow) continue;
      SN.pos[k3] = sp0[k3] + 0.15 * Math.sin(snT * 0.8 + i); SN.pos[k3 + 1] = 7 - ((7 - sp0[k3 + 1] + snT * (0.5 + 0.004 * i)) % 7); SN.pos[k3 + 2] = sp0[k3 + 2];
    }
    SN.upd(); gT.set(ta); gC.set(co);
    stLbl.set(`${hm(t)} · T ${nf(ta, 1)} °C · CO₂ ${grp(co)} ppm`);
    return f;
  }
  function draw(f) {
    dg.scr.set((g, W, H) => {
      txt(g, "Дулааны баланс (одоогийн), кВт", 24, 34, { f: F(30, 800), c: "#93c5fd" }); txt(g, `${hm(t)} · Δt = ${nf(f.d, 1)} К`, W - 24, 34, { f: F(26, 800), c: "#fde68a", a: "right" });
      const R = [[`Хана  k·F = ${nf(EL[0].F * EL[0].k, 0)} Вт/К`, f.el[0]], [`Цонх  k·F ≈ ${nf(EL[1].F * EL[1].k, 0)} Вт/К`, f.el[1]], [`Шал  k·F = ${nf(EL[2].F * EL[2].k, 0)} Вт/К`, f.el[2]],
        [`Дээвэр  k·F = ${nf(EL[3].F * EL[3].k, 0)} Вт/К`, f.el[3]], ["Бүтэц (хуримтлал)", f.st], [`Агаар сэлгэлт ${grp(f.lt)} м³/ц`, f.vent], [`Зорчигч ${f.N} × 116 Вт`, f.pax],
        [`Нар ${f.I} Вт/м²`, f.sun], ["Тоноглол", f.eq], [`Халаагуур (${P.htype === "coal" ? "нүүрс" : "цахилгаан"})`, qh], ["Хөргөгч", -qc]];
      let mx = 10; R.forEach((q) => (mx = Math.max(mx, Math.abs(q[1])))); const x0 = 640, sc = 270 / mx;
      line2(g, [[x0, 62], [x0, 62 + R.length * 44]], "#475569", 2);
      R.forEach(([n, v], i) => {
        const y = 84 + i * 44, w = Math.abs(v) * sc; txt(g, n, 24, y, { f: F(21, 700), c: "#e2e8f0" });
        g.fillStyle = v < 0 ? "#ef4444" : "#22c55e"; if (w > 0.5) g.fillRect(v < 0 ? x0 - w : x0, y - 13, w, 26);
        txt(g, (v > 0 ? "+" : "") + nf(v, 1), W - 20, y, { f: F(21, 800), c: v < 0 ? "#fca5a5" : "#86efac", a: "right" });
      });
      const y2 = H - 186, rq = req(); g.fillStyle = "#111c2e"; g.fillRect(16, y2, W - 32, 172);
      txt(g, `Σ = ${f.net >= 0 ? "+" : ""}${nf(f.net, 1)} кВт → агаарын T ${f.net >= 0 ? "өснө" : "буурна"} (${nf(f.net / CA * 60, 1)} К/ц)`, 32, y2 + 30, { f: F(24, 800), c: "#f8fafc" });
      txt(g, winter() ? `Тооцооны халаалтын чадал ${nf(rq.h, 1)} кВт · нөөцтэй (×1.2) ${nf(rq.h * RES, 1)} кВт` : `Тооцооны хөргөлтийн чадал ${nf(rq.c, 1)} кВт · нөөцтэй (×1.2) ${nf(rq.c * RES, 1)} кВт`, 32, y2 + 68,
        { f: F(23, 700), c: "#fde68a" });
      txt(g, `Термостат ${P.thermo ? `${+P.sp} °C` : "УНТАРСАН"} · халаагуур ${hOn ? "ON" : "off"} · хөргөгч ${cOn ? "ON" : "off"}${f.dr ? " · ХААЛГА НЭЭЛТТЭЙ" : ""}`, 32, y2 + 104, { f: F(22, 700),
        c: f.dr ? "#f87171" : "#cbd5e1" });
      const b = band(), okT = ta >= b[0] && ta <= b[1];
      txt(g, `Дотор ${nf(ta, 1)} °C (норм ${b[0]}…${b[1]}) · CO₂ ${grp(co)} ppm · тав тухгүй ${nf(off, 0)} мин`, 32, y2 + 142, { f: F(23, 800), c: okT && co <= 1500 ? "#4ade80" : "#f87171" });
    });
  }
  function summary() {
    const rq = req(), w = winter(), cap = w ? +P.ph : +P.pc, need = (w ? rq.h : rq.c) * RES, b = band(), N = +P.n;
    const s = [[done, 10, `6 цагийн аялал бүрэн дууссан (${nf(t, 0)} / ${TEND} мин)`],
      [done && off <= 30, 30, `тав тух: ${b[0]}…${b[1]} °C-аас гадуур ${nf(off, 0)} мин ≤ 30 (эхний 60 мин тооцохгүй)`],
      [t > 30 && cmx <= 1500, 20, `CO₂-ийн дээд утга ${t > 30 ? grp(cmx) : "—"} ≤ 1500 ppm${t > 30 && cmx <= 1000 ? " (≤ 1000 — сайн)" : ""}`],
      [cap >= need - 1e-9, 20, `${w ? "Халаагуурын" : "Хөргөгчийн"} чадал ${cap} кВт ≥ 1.2 × Q_тооц = ${nf(need, 1)} кВт`],
      [sim <= 5, 10, `халаагуур ба хөргөгч зэрэг ажилласан ${nf(sim, 0)} мин ≤ 5`],
      [N === 0 || (+P.q >= 15 && +P.q <= 30), 10, `цэвэр агаар нэг хүнд ${+P.q} м³/ц (15–30)`]];
    const sc = s.reduce((a, q) => a + (q[0] ? q[1] : 0), 0); X.step(4);
    X.result(`<b>Вагоны халаалт, агаар сэлгэлт — ${sc}/100</b><br>` + s.map((q) => `${OK(q[0])} ${esc(q[2])}`).join("<br>") +
      `<br>Q_тооц = (Σk·F ${nf(rq.UA * 1000, 0)} Вт/К + 0.335·L ${grp(rq.L0)} м³/ц)·Δt ${w ? "− Q_зорч − Q_тоног" : "+ Q_зорч + Q_нар + Q_тоног"} = ${nf(w ? rq.h : rq.c, 1)} кВт. ` +
      `Зарцуулалт: цахилгаан ${nf(eEl, 1)} кВт·ц, нүүрс ${nf(coal, 0)} кг. k, F, бойлерын инерц, CO₂, агаар сэлгэлтийн норм — сургалтын утга.`);
  }
  const g4 = gate(4);
  const I = {
    title: "Вагоны халаалт, хөргөлт, агаар сэлгэлт: дулааны баланс ба агаарын чанар",
    goal: "Купе вагоны <b>дулааны балансыг</b> (хана, цонх, шал, дээвэр — k·F·Δt, агаар сэлгэлт, зорчигч, нар) тооцож халаагуур эсвэл хөргөгчийн <b>шаардлагатай чадлыг</b> сонгох; 6 цагийн аяллын туршид дотор агаарыг " +
      "<b>өвөл +20 ± 2 °C, зун +20…+26 °C</b>-д, CO₂-ийг <b>≤ 1500 ppm</b>-д барих.",
    kit: ["Купе вагоны огтлол (1:8): 3 тасалгаа, үйлчилгээний хэсэг, тамбурын хаалга", "Хүрээлэх бүтэц: хана 105 м² (k 0.95), цонх 22 м² (k 2.6), шал 62 м² (k 1.05), дээвэр 68 м² (k 0.85) — сургалтын",
      "Нүүрсэн усан бойлер (τ ≈ 25 мин) эсвэл цахилгаан халаагуур, 0–50 кВт; халаалтын хоолой", "Дээврийн хөргөгч 0–40 кВт (COP ≈ 2.6), агаар нийлүүлэх суваг, термостат",
      "Дотор агаарын термометр, CO₂ мэдрэгч, дулааны балансын самбар", "Агаарын урсгалын бөөмс — өнгө нь температур (цэнхэр — хүйтэн, улаан — халуун)"],
    theory: "<p><b>Дулааны баланс.</b> Тогтвортой үед халаагуурын шаардлагатай чадал Q<sub>х</sub> = Σk<sub>i</sub>·F<sub>i</sub>·(t<sub>д</sub> − t<sub>г</sub>) + 0.335·L·(t<sub>д</sub> − t<sub>г</sub>) − " +
      "Q<sub>зорч</sub> − Q<sub>тоног</sub> (Вт); k — дулаан дамжуулалтын коэффициент (Вт/м²·К), F — талбай (м²), L — цэвэр агаар ба нэвчилт (м³/ц), 0.335 = ρ·c/3600 Вт·ц/(м³·К), зорчигч бүр ~116 Вт. Зун хөргөгчийн " +
      "чадал Q<sub>хөр</sub> = Σk·F·(t<sub>г</sub> − t<sub>д</sub>) + 0.335·L·Δt + Q<sub>зорч</sub> + Q<sub>нар</sub> + Q<sub>тоног</sub>. Нөөцийн коэффициент 1.2 (сургалтын).</p>" +
      "<p><b>Динамик (RC загвар).</b> Агаар (C<sub>а</sub>) ба вагоны бүтэц, дотор тохижилт (C<sub>б</sub>) гэсэн хоёр дулаан багтаамж: C<sub>а</sub>·dt<sub>а</sub>/dτ = Q<sub>х</sub> − Q<sub>хөр</sub> + " +
        "Q<sub>зорч</sub> + Q<sub>нар</sub> − 0.335·L·(t<sub>а</sub> − t<sub>г</sub>) − k<sub>ц</sub>F<sub>ц</sub>·(t<sub>а</sub> − t<sub>г</sub>) − H·(t<sub>а</sub> − t<sub>б</sub>); бүтэц цагаар халж, хөрнө. " +
        "Нүүрсэн усан бойлер τ ≈ 25 мин хоцрогдолтой — хаалга нээгдэх зэрэг огцом алдагдлыг удаан нөхөж, унтрахдаа хэт халаана; цахилгаан халаагуур τ ≈ 1 мин.</p>" +
      "<p><b>Агаарын чанар.</b> V·dC/dτ = N·G − L·(C − C<sub>0</sub>), G ≈ 0.018 м³/ц хүнд, C<sub>0</sub> ≈ 420 ppm → тогтвортой үед C = C<sub>0</sub> + N·G/L. Агаар сэлгэлтийг багасгавал дулаан хэмнэгдэх ч CO₂ өснө. " +
        "Норм (сургалтын): өвөл +20 ± 2 °C, зун ≤ +26 °C, CO₂ ≤ 1000–1500 ppm, цэвэр агаар 15–30 м³/ц хүнд.</p>",
    safety: "Нүүрсэн бойлерыг галлахдаа утааны хоолой, түлшний хайрцгийн битүүмжийг шалгаж, дутуу ислийн хийнээс (CO) сэрэмжилнэ; халаалтын системийн усны түвшин, даралтыг хянаж, хоосон бойлерыг галлахгүй; өвөл " +
      "вагоныг удаан зогсооход усыг юүлж хөлдөлтөөс хамгаална; цахилгаан халаагуур, хөргөгч өндөр хүчдэлийн шугамаас тэжээгддэг тул хэлхээг салгаж, газардуулгыг шалгаж байж засна; хладагчтай ажиллахдаа нүд, гараа " +
      "хамгаална.",
    steps: ["Гадна нөхцөл, зорчигчийн тоо, нэг хүнд ногдох цэвэр агаарыг тохируулж, самбар дээрх тооцооны чадлыг ол", "Халаагуур (эсвэл хөргөгч)-ын төрөл, чадлыг сонгоод аяллыг эхлүүл — T(t), CO₂(t)-г ажигла",
      "Зогсоолд хаалга нээгдэхэд температур хэрхэн унаж, нүүрсэн ба цахилгаан халаагуур хэрхэн сэргээхийг харьцуул", "6 цагийн аяллыг тав тухын хязгаарт дуусга", "Дүгнэлт: дулааны баланс, CO₂, чадлын нөөц"],
    params: [
      { k: "tout", n: "Гадна агаарын температур", u: "°C", min: -40, max: 40, step: 1, v: -30 },
      { k: "sun", n: "Нарны цацраг", u: "Вт/м²", min: 0, max: 1000, step: 50, v: 150 },
      { k: "n", n: "Зорчигчийн тоо", u: "хүн", min: 0, max: 54, step: 1, v: 36 },
      { k: "q", n: "Цэвэр агаар нэг хүнд", u: "м³/ц", min: 0, max: 40, step: 1, v: 20 },
      { k: "htype", n: "Халаагуур", opts: [["coal", "Нүүрсэн усан бойлер (инерцтэй)"], ["el", "Цахилгаан халаагуур (хурдан)"]], v: "coal" },
      { k: "ph", n: "Халаагуурын чадал", u: "кВт", min: 0, max: 50, step: 1, v: 16 },
      { k: "pc", n: "Хөргөгчийн хүйтний чадал", u: "кВт", min: 0, max: 40, step: 1, v: 0 },
      { k: "sp", n: "Термостатын тохиргоо", u: "°C", min: 16, max: 26, step: 0.5, v: 20 },
      { k: "thermo", n: "Термостат (автомат удирдлага)", bool: true, v: true },
      { k: "acc", n: "Хугацааны хурдасгал", opts: [["60", "×60 (1 с = 1 мин)"], ["120", "×120 (1 с = 2 мин)"], ["240", "×240 (1 с = 4 мин)"]], v: "120" },
    ],
    actions: [{ k: "go", n: "Аялал эхлүүлэх", icon: "play", pri: true }, { k: "door", n: "Хаалга нээх (5 мин)", icon: "arrow" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Аяллын хугацаа, ц", y: "°C · ppm/100 · кВт", type: "line", xr: [0, 6],
      series: [{ n: "T дотор, °C", c: "#dc2626" }, { n: "T бүтэц, °C", c: "#f59e0b" }, { n: "CO₂, ppm/100", c: "#64748b" }, { n: "Халаагуур − хөргөгч, кВт", c: "#2563eb" }], lines: bandLines() },
    cols: ["Цаг", "Үйл явдал", "T гадна, °C", "T дотор, °C", "CO₂, ppm", "Хүрээлэл, кВт", "Сэлгэлт, кВт", "Олз, кВт", "Халаагуур, кВт", "Хөргөгч, кВт"],
    view: { pos: [-1.0, 7.4, 22.6], target: [-0.9, 2.7, 0] },
    reset() {
      seedInit(newSeed()); t = 0; run = false; done = false; ta = ts = t0In(); co = c0In(); cmx = 0; qh = qc = 0; hOn = cOn = false;
      off = sim = eEl = coal = 0; dmEnd = -1; nDoor = nRec = 0; plT = -1; rwT = 0; wasDoor = false; nShown = -1;
      X.clearRows(); X.result(null); X.plotClear(); X.chartCfg({ lines: bandLines() }); X.act("go", { n: "Аялал эхлүүлэх", on: false }); dirty = true; draw(look(0));
    },
    onParam(k) {
      if (k === "tout") { if (t === 0 && !run) { ta = ts = t0In(); co = c0In(); } X.chartCfg({ lines: bandLines() }); }
      if (k === "ph" || k === "pc" || k === "htype") X.step(0);
      dirty = true;
    },
    onAction(k) {
      if (k === "go") {
        if (done) { X.note("Аялал дууссан — «Эхнээс» товчоор дахин эхлүүл"); return; }
        run = !run; X.act("go", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); if (run) X.step(1);
      } else if (k === "door") {
        if (done) { X.note("Аялал дууссан"); return; }
        dmEnd = t + 5; X.note(run ? "Тамбурын хаалгыг 5 минут нээв — дотор агаарын температур, CO₂-ийг ажигла" : "Хаалга нээлттэй (5 мин) — аялал явж байхад нөлөө нь харагдана");
      } else if (k === "rec") { nRec++; row("Хэмжилт"); if (nDoor > 0) X.step(2); }
      else if (k === "chk") summary();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && !done) { let m = dt * (+P.acc || 120) / 60; while (m > 1e-9 && !done) { const h = Math.min(0.25, m); step(h); m -= h; } dirty = true; }
      const f = look(dt); if (g4(dt) && dirty) { dirty = false; draw(f); }
    },
    read() {
      const f = flows(), rq = req(), w = winter();
      return [["Цаг (аялал)", `${hm(t)} · ${nf(t, 0)}/${TEND} мин`], ["T гадна / дотор", `${nf(f.to, 0)} / ${nf(ta, 1)}`, "°C"], ["Бүтцийн температур", nf(ts, 1), "°C"],
        ["CO₂ (30 мин-ээс хойших дээд)", `${grp(co)} (${t > 30 ? grp(cmx) : "—"})`, "ppm"], ["Цэвэр агаар N·q", grp(f.lv), "м³/ц"], ["Дулааны алдагдал (хүрээлэл + сэлгэлт)", nf(-(f.loss + f.vent), 1), "кВт"],
        ["Халаагуур: гаралт / чадал", `${nf(qh, 1)} / ${+P.ph}`, "кВт"], ["Хөргөгч: гаралт / чадал", `${nf(qc, 1)} / ${+P.pc}`, "кВт"], [w ? "Тооцооны халаалтын чадал" : "Тооцооны хөргөлтийн чадал", nf(w ? rq.h : rq.c,
          1), "кВт"],
        ["Тав тухгүй (60 мин-ээс хойш)", nf(off, 0), "мин"], ["Цахилгаан / нүүрс", `${nf(eEl, 1)} кВт·ц / ${nf(coal, 0)} кг`]];
    },
    busy: () => run,
    snap: () => ({ sd: seed, t, run, done, ta, ts, co, cm: cmx, qh, qc, ho: hOn, cn: cOn, off, sim, ee: eEl, cl: coal, dm: dmEnd, nd: nDoor, nr: nRec, pl: plT, rw: rwT, wd: wasDoor }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seedInit(int(s.sd, 1, 4294967295, seed)); t = num(s.t, 0, TEND, 0); run = s.run === true; done = s.done === true; ta = num(s.ta, -60, 80, t0In()); ts = num(s.ts, -60, 80, ta);
      co = num(s.co, 300, 2e4, c0In()); cmx = num(s.cm, 0, 2e4, 0); qh = num(s.qh, 0, 60, 0); qc = num(s.qc, 0, 60, 0); hOn = s.ho === true; cOn = s.cn === true;
      off = num(s.off, 0, TEND, 0); sim = num(s.sim, 0, TEND, 0); eEl = num(s.ee, 0, 1e5, 0); coal = num(s.cl, 0, 1e5, 0); dmEnd = num(s.dm, -1, TEND + 10, -1);
      nDoor = int(s.nd, 0, 999, 0); nRec = int(s.nr, 0, 9999, 0); plT = num(s.pl, -1, TEND, -1); rwT = num(s.rw, 0, TEND, 0); wasDoor = s.wd === true; nShown = -1;
      X.chartCfg({ lines: bandLines() }); X.act("go", { n: done ? "Аялал дууссан" : run ? "Түр зогсоох" : t > 0 ? "Үргэлжлүүлэх" : "Аялал эхлүүлэх", on: run }); dirty = true; draw(look(0));
    },
    dispose() {},
  };
  return I;
};

/* ======================= diag — элэгдэл (прокат, гребень, колодк, шаантаг) ба хажуугийн рамын ядрах ан цав, үзлэгийн Монте-Карло ======================= */
M.diag = (X) => {
  const P = X.p, C = 3e-12, Y = 1.12, KIC = 60, CPK = 5, HZ = 2000, NMC = 1500, PLIM = 0.5, CREP = 120, CFAIL = 5000, VC = 6;
  // эд анги: w0 — шинэ, lim — хязгаар (мм), rt — элэгдлийн хурд мм / 10 000 км (seed муж), sg — хэмжилтийн σ, dir: +1 өснө / −1 буурна — сургалтын утга
  const PT = [{ n: "Дугуйн прокат", s: "Прокат", w0: 0, lim: 9, rt: [0.35, 0.55], sg: 0.15, dir: 1 }, { n: "Гребений зузаан", s: "Гребень", w0: 33, lim: 24, rt: [0.2, 0.4], sg: 0.2, dir: -1 },
    { n: "Колодкийн зузаан", s: "Колодк", w0: 50, lim: 14, rt: [1.2, 2.0], sg: 0.5, dir: -1 }, { n: "Үрэлтийн шаантгийн элэгдэл", s: "Шаантаг", w0: 0, lim: 8, rt: [0.2, 0.35], sg: 0.15, dir: 1 }];
  const MT = { vis: { n: "Нүдээр", a50: 15, c: 1 }, mpi: { n: "Соронзон нунтаг", a50: 4, c: 4 }, ut: { n: "Хэт авиа", a50: 3, c: 6 }, ec: { n: "Хуйлрах гүйдэл", a50: 2, c: 5 } }, MK = Object.keys(MT), IVS = [25, 50,
    100, 200, 400];
  const pod = (a, a50) => 1 / (1 + Math.exp(-4 * (Math.log(Math.max(a, 1e-3)) - Math.log(a50))));
  // Парисын хууль (m = 3): a^(−1/2) = a0^(−1/2) − ½·C·(Y·Δσ·√π)³·N, N = CPK·км; a_c = (K_IC / (Y·σ_max))² / π, σ_max = 1.6·Δσ
  function life(a0mm, ds, cf) {
    const B = Math.pow(Y * ds * Math.sqrt(Math.PI), 3) * C * cf, ac = Math.pow(KIC / (Y * 1.6 * ds), 2) / Math.PI, a0 = a0mm / 1000, ia = 1 / Math.sqrt(a0), ic = 1 / Math.sqrt(ac);
    return { kmf: 2 * (ia - ic) / B / CPK / 1000, ac: ac * 1000, a: (km) => { const x = ia - 0.5 * B * km * 1000 * CPK;
      return x <= ic ? ac * 1000 : 1000 / (x * x); } };
  }
  let seed = 1, rts = [0.45, 0.3, 1.6, 0.27], km = 0, kmR = [0, 0, 0, 0, 0], repN = [0, 0, 0, 0, 0], exc = [false, false, false, false], meas = [], nm = 0, viol = 0, early = 0, nRep = 0, broken = false;
  let tests = [], lastC = null, W = [0, 33, 50, 0], LT = [0, 0, 0, 0], fr0 = null, mcCache = new Map();
  function seedInit(sd) { seed = sd >>> 0 || 1; const r = rng(seed); rts = PT.map((p) => +(p.rt[0] + (p.rt[1] - p.rt[0]) * r()).toFixed(4)); mcCache = new Map(); }
  const segW = (p, j) => rts[p] * 2.5 * Math.max(0.2, 1 + 0.25 * rng(subSeed(seed, 100 + p * 1000 + j)).g());
  const frameS = () => { const r = rng(subSeed(seed, 9000 + repN[4]));
    return { a0: 1.5 * Math.exp(0.5 * r.g()), cf: Math.exp(0.3 * r.g()), dsf: Math.exp(0.1 * r.g()) }; };
  // Δσ-ийн тархалтыг өсөлтийн хурдад (C·k³) шингээнэ — a_c нэрлэсэн Δσ-ээр
  const crk = () => life(fr0.a0, +P.ds, fr0.cf * fr0.dsf ** 3), med = () => life(1.5, +P.ds, 1);
  function upd() {
    fr0 = frameS();
    PT.forEach((p, i) => {
      let w = 0; for (let j = kmR[i] / 25; j < km / 25; j++) w += segW(i, j); W[i] = p.w0 + p.dir * w;
      const R = Math.abs(p.lim - p.w0); let s = 0, j = kmR[i] / 25, L = NaN; for (let k = 0; k < 400; k++, j++) { const d = segW(i, j);
        if (s + d >= R) { L = k * 25 + 25 * (R - s) / d; break; } s += d; } LT[i] = L;
    });
  }
  const over = (i) => PT[i].dir * (W[i] - PT[i].lim) > 0;
  function fit(i) {
    const pts = meas.filter((q) => q[0] === i && q[3] === repN[i]).map((q) => [q[1] - kmR[i], q[2]]); if (pts.length < 3) return { pts, f: null };
    const f = X.linfit(pts); if (!f || !Number.isFinite(f.a) || f.a * PT[i].dir <= 1e-9) return { pts, f: null };
    return { pts, f, L: (PT[i].lim - f.b) / f.a };
  }
  function mcRun(mk, iv, ds) {
    const key = `${mk}${iv}x${ds}`; if (mcCache.has(key)) return mcCache.get(key);
    const r = rng(subSeed(seed, 300000 + MK.indexOf(mk) * 1000 + iv * 3 + ds)), m = MT[mk]; let nf = 0, nd = 0;
    for (let i = 0; i < NMC; i++) {
      const a0 = 1.5 * Math.exp(0.5 * r.g()), kd = Math.exp(0.1 * r.g()), L = life(a0, ds, Math.exp(0.3 * r.g()) * kd ** 3); let out = 0;
      for (let k = iv; k <= HZ + 1e-9; k += iv) { if (L.kmf <= k) { out = 1; break; } if (r() < pod(L.a(k), m.a50)) { out = 2; break; } }
      if (!out && L.kmf <= HZ) out = 1; if (out === 1) nf++; else if (out === 2) nd++;
    }
    const pf = nf / NMC * 100, pd = nd / NMC, ni = Math.floor(HZ / iv), res = { pf, pd, ni, cost: ni * m.c + pd * CREP + pf / 100 * CFAIL };
    mcCache.set(key, res); return res;
  }
  const cur = () => { const t = tests.find((q) => q[0] === P.meth && q[1] === +P.iv && q[2] === +P.ds); return t ? mcRun(t[0], t[1], t[2]) : null; };
  function best() { let b = null; MK.forEach((mk) => IVS.forEach((iv) => { const q = mcRun(mk, iv, +P.ds);
    if (q.pf <= PLIM && (!b || q.cost < b.cost)) b = { ...q, mk, iv }; })); return b; }

  /* ---- 3D: хажуугийн рам (ан цав ×6), дугуйн хос (элэгдэл томруулсан), колодк, шаантаг, хэмжих багаж, үзлэгийн карт ---- */
  const SF = 2.6, FX = -4.7, FY = 1.25, FZ = -0.6, SW = 2.4, WX = 2.1, RW = 0.4785 * SW, AYW = RW + 0.3, ZW = 0.79 * SW;
  const fr = new T.Group(); fr.position.set(FX, FY, FZ); X.g.add(fr);
  const frame = new T.Mesh(sfGeo(SF, 0.12), X.mat("#4b5563", { m: 0.35, r: 0.6 })); fr.add(frame);
  X.tag(frame, "Хажуугийн рам (цутгамал ган): буксын нүхний дээд буланд ядрах ан цав үүсэх эрсдэлтэй");
  [-2.9, 2.9].forEach((dx) => X.add(X.box(0.5, FY - 0.04 * SF, 1.0, "#78716c", { r: 0.8 }), FX + dx, 0, FZ));
  fr.add(at(X.box(0.5 * SF, 0.3 * SF, 0.5, "#52525b", { m: 0.4 }), 0, -0.25 * SF, 0));
  const wsh = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.07 * SF, 0), new T.Vector2(0, 0.15 * SF)].map((v) => v));
  const wgeo = new T.ExtrudeGeometry(wsh, { depth: 0.36, bevelEnabled: false }); wgeo.translate(0, 0, -0.18);
  const wedM = own(X, "#b45309", { m: 0.5, r: 0.45, e: "#f59e0b", ei: 0 }), wedges = [-1, 1].map((k) => { const m = new T.Mesh(wgeo, wedM); m.scale.x = -k;
    m.position.set(k * 0.27 * SF, -0.02 * SF, 0); fr.add(m);
    return m; });
  X.tag(wedges[1], "Үрэлтийн шаантаг — элэгдэхэд дээшээ «гарна» (×6 томруулсан)");
  const crackM = own(X, "#111827", { e: "#ef4444", ei: 0 }), crack = bar(X, 0.04, crackM, null, fr), CX0 = 0.79 * SF, CY0 = 0.1 * SF, CZ = 0.06 * SF + 0.012;
  const ring = new T.Mesh(new T.TorusGeometry(0.28, 0.025, 8, 28), own(X, "#facc15", { e: "#facc15", ei: 0.8 })); ring.position.set(CX0 - 0.1, CY0 + 0.2, CZ);
    fr.add(ring);
  // дугуйн хос (тэнхлэг x-ийн дагуу — профиль орой дээр харагдана), V-тулгуур, колодк
  let wg = wheelGeo(SW, 0, 0); const ws = wheelset(X, SW, { wg }); ws.g.rotation.y = Math.PI / 2 - 0.5; ws.g.position.set(WX, AYW, 0); X.g.add(ws.g);
  const wpt = (x, y, z) => { ws.g.updateMatrixWorld(true); const v = ws.g.localToWorld(new T.Vector3(x, y, z)); return [v.x, v.y, v.z]; };
  X.tag(ws.wheels[1], "Дугуйн хос: прокат (гулгах гадаргын элэгдэл) ×4, гребений нимгэрэлт ×2 томруулж харуулав");
  [-1, 1].forEach((k) => ws.g.add(at(X.box(0.6, AYW - 0.2, 0.45, "#78716c", { r: 0.8 }), 0, -AYW, k * 1.02 * SW)));
  const shoe = new T.Mesh(new T.BoxGeometry(1, 0.9, 0.2).translate(-0.5, 0, 0), X.mat("#3f3f46", { r: 0.9 })); shoe.position.set(-RW, 0, ZW); ws.g.add(shoe);
  const shH = new T.Mesh(new T.BoxGeometry(0.12, 1.0, 0.3), X.mat("#64748b", { m: 0.5 })); shH.position.set(-RW - 0.3, 0, ZW); ws.g.add(shH);
    X.tag(shoe, "Тоормосны колодк — зузаан нь нимгэрнэ (×2 томруулсан)");
  // хэмжих багаж / үзлэгийн мэдрэгч (хэмжилтийн үед 2.5 с)
  const tool = new T.Group(); X.g.add(tool); tool.add(X.box(0.12, 0.5, 0.12, "#facc15", { m: 0.3 })); tool.add(at(X.box(0.4, 0.1, 0.1, "#1f2937"), 0.1, 0.5, 0));
    tool.visible = false;
  const dg = stand(X, 3.9, 3.1, 0.9, { px: 1024, bg: "#0b1220" }); X.add(dg.g, 6.7, 0, -0.8, -0.5);
    X.tag(dg.scr.mesh, "Техникийн үзлэгийн карт: сүүлийн хэмжилт, таамаг, ан цав, Монте-Карло");
  X.label("Хажуугийн рам", [FX - 1.6, FY + 0.95, FZ]); X.label("Үрэлтийн шаантаг", [FX, FY - 1.05, FZ + 0.6]); X.label("Дугуйн хос", wpt(0, RW + 0.5, -ZW));
    X.label("Колодк", wpt(-RW - 0.2, -0.75, ZW));
  const cLbl = X.label("", [FX + CX0, FY + CY0 + 0.75, FZ + 0.4], { cls: "hot" }), stLbl = X.label("", [-1.0, 4.4, -1.0], { cls: "big" });
  const TQ = [wpt(0, RW + 0.12, ZW + 0.1), wpt(0, RW + 0.12, ZW - 0.1), wpt(-RW - 0.35, 0.6, ZW), [FX + 0.27 * SF, FY + 0.3, FZ + 0.5], [FX + CX0 - 0.2, FY + CY0 + 0.3, FZ + 0.5]];
  let toolT = 0, toolP = 0, wKey = "", dirty = true;
  function wheelUpd() {
    const pw = clamp(W[0], 0, 15) / 1000 * 4, fw = clamp(33 - W[1], 0, 12) / 1000 * 2, key = `${pw.toFixed(5)}|${fw.toFixed(5)}`; if (key === wKey) return;
      wKey = key;
    const old = wg; wg = wheelGeo(SW, pw, fw); ws.wheels.forEach((w) => (w.geometry = wg)); old.dispose();
  }
  function look(dt) {
    const L = crk(), a = L.a(km - kmR[4]), al = Math.min(a, L.ac) / 1000 * SF * VC, ex = CX0 - 0.5 * al, ey = CY0 + 0.866 * al;
    seg(crack, CX0, CY0, CZ, ex, ey, CZ); crack.scale.y = broken ? 2.2 : 1; crackM.emissiveIntensity = broken ? 1.2 : a > 0.5 * L.ac ? 0.5 : 0;
    ring.visible = !!(lastC && lastC[3] === repN[4] && lastC[2] > 0) && !broken;
    const t2 = Math.max(0.056, W[2] / 1000 * SW * 2); shoe.scale.x = t2; shH.position.x = -RW - t2 - 0.06;
    wedges.forEach((m) => (m.position.y = -0.02 * SF + Math.max(0, W[3]) / 1000 * SF * VC)); wedM.emissiveIntensity = over(3) ? 0.7 : 0;
    toolT = Math.max(0, toolT - dt); tool.visible = toolT > 0;
    if (tool.visible) {
      const o = Math.sin(toolT * 6) * 0.12, Q = TQ[toolP];
      tool.position.set(Q[0] + o, Q[1], Q[2]);
    }
    cLbl.set(broken ? "РАМ ХУГАРСАН" : `ан цав a ≈ ${nf(a, 1)} мм (a_c ${nf(L.ac, 0)})`);
    stLbl.set(`Гүйлт ${grp(km * 1000)} км · Δσ ${+P.ds} МПа`);
    return { L, a };
  }
  function draw() {
    dg.scr.set((g, Wd, H) => {
      txt(g, "Техникийн үзлэгийн карт", 24, 36, { f: F(34, 800), c: "#93c5fd" });
        txt(g, `${grp(km * 1000)} км`, Wd - 24, 36, { f: F(30, 800), c: "#fde68a", a: "right" });
      PT.forEach((p, i) => {
        const y = 96 + i * 104, q = fit(i), lm = q.pts.length ? q.pts[q.pts.length - 1][1] : null, fr1 = lm == null ? 0 : clamp(Math.abs(lm - p.w0) / Math.abs(p.lim - p.w0), 0, 1.2);
        txt(g, p.n, 24, y, { f: F(26, 800), c: "#e2e8f0" }); txt(g, `хязгаар ${p.lim} мм`, Wd - 24, y, { f: F(22, 700), c: "#94a3b8", a: "right" });
        rr(g, 24, y + 20, 620, 26, 8); g.fillStyle = "#1e293b"; g.fill(); g.fillStyle = fr1 >= 1 ? "#ef4444" : fr1 > 0.75 ? "#f59e0b" : "#22c55e";
          if (fr1 > 0) g.fillRect(28, y + 24, 612 * Math.min(1, fr1), 18);
        txt(g, lm == null ? "хэмжээгүй" : `${nf(lm, 1)} мм (${q.pts.length} хэмжилт)`, 660, y + 33, { f: F(22, 700), c: "#f8fafc" });
        txt(g, q.f ? `таамаг: хязгаарт ${grp(q.L * 1000)} км-т (солилтоос хойш)` : "таамаг: ≥ 3 хэмжилт хэрэгтэй", 24, y + 70, { f: F(21, 700), c: q.f ? "#fde68a" : "#64748b" });
      });
      const L = crk(), c = cur(), y2 = 520; g.fillStyle = "#111c2e"; g.fillRect(16, y2, Wd - 32, H - y2 - 16);
      txt(g, `Хажуугийн рам: Δσ = ${+P.ds} МПа, a_c = ${nf(L.ac, 1)} мм`, 32, y2 + 34, { f: F(25, 800), c: broken ? "#f87171" : "#e2e8f0" });
      txt(g, lastC && lastC[3] === repN[4] ? (lastC[2] > 0 ? `Сүүлийн үзлэг (${grp(lastC[0] * 1000)} км): ИЛЭРСЭН a ≈ ${nf(lastC[2], 1)} мм` : `Сүүлийн үзлэг (${grp(lastC[0] * 1000)} км): илрээгүй`) : "Үзлэг " +
        "хийгээгүй", 32, y2 + 76, { f: F(23, 700), c: lastC && lastC[2] > 0 ? "#fca5a5" : "#cbd5e1" });
      txt(g, `${MT[P.meth].n}, ${grp(+P.iv * 1000)} км тутам: ${c ? `P = ${nf(c.pf, 2)} %, зардал ${nf(c.cost, 0)}` : "Монте-Карло хийгээгүй"}`, 32, y2 + 118, { f: F(23, 800),
        c: c ? (c.pf <= PLIM ? "#4ade80" : "#f87171") : "#94a3b8" });
      txt(g, `Хязгаар хэтэрсэн ${viol} · эрт сольсон ${early} · солилт ${nRep}`, 32, y2 + 160, { f: F(22, 700), c: viol ? "#f87171" : "#94a3b8" });
    });
  }
  const CH = {
    wear: () => { const p = PT[+P.part]; return { x: "Гүйлт солилтоос хойш, мянган км", y: `${p.n}, мм`, type: "both", xr: undefined, yr: undefined, series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Шугаман таамаг",
      c: "#f59e0b" }], lines: [{ y: p.lim, n: `хязгаар ${p.lim} мм`, c: "#dc2626" }] }; },
    crack: () => { const m = med(); return { x: "Гүйлт рам суурилуулснаас хойш, мянган км", y: "Ан цавын урт a, мм", type: "both", xr: [0, Math.min(HZ, Math.max(100, m.kmf * 1.1))], yr: [0, Math.ceil(m.ac * 1.1)],
      series: [{ n: "Загвар a(L), a₀ = 1.5 мм", c: "#dc2626" }, { n: "Илэрсэн (хэмжсэн)", c: "#2563eb" }], lines: [{ y: m.ac, n: "a_c", c: "#7c3aed" }, { y: MT[P.meth].a50, n: `a₅₀ — ${MT[P.meth].n}`,
        c: "#16a34a" }] }; },
    risk: () => ({ x: "Үзлэгийн интервал, мянган км", y: "P_эвдрэл, % · зардал / 100", type: "both", xr: [0, 420], yr: undefined, series: [{ n: "P_эвдрэл, %", c: "#dc2626" }, { n: "Зардал / 100", c: "#2563eb" }],
      lines: [{ y: PLIM, n: `P ≤ ${PLIM} %`, c: "#16a34a" }] }),
  };
  function replot() {
    const v = P.view;
    if (v === "wear") { const i = +P.part, q = fit(i); X.plotSet(0, q.pts); X.plotSet(1, q.f ? [[0, +q.f.b.toFixed(3)], [+q.L.toFixed(2), PT[i].lim]] : []); }
    else if (v === "crack") { const m = med(), xe = Math.min(HZ, Math.max(100, m.kmf * 1.1)), pts = []; for (let k = 0; k <= 24; k++) { const x = xe * k / 24;
      pts.push([+x.toFixed(2), +m.a(x).toFixed(3)]);
      } X.plotSet(0, pts); X.plotSet(1, meas.filter((q) => q[0] === 4 && q[3] === repN[4] && q[2] > 0).map((q) => [q[1] - kmR[4], q[2]])); }
    else { const t = tests.filter((q) => q[0] === P.meth && q[2] === +P.ds).sort((a, b) => a[1] - b[1]).map((q) => [q[1], mcRun(q[0], q[1], q[2])]);
      X.plotSet(0, t.map(([iv, q]) => [iv, +q.pf.toFixed(3)]));
      X.plotSet(1, t.map(([iv, q]) => [iv, +(q.cost / 100).toFixed(3)])); }
  }
  function setView() { X.chartCfg(CH[P.view] ? CH[P.view]() : CH.wear()); replot(); }
  function runKm() {
    if (broken) { X.note("Хажуугийн рам хугарсан — «Ан цав» харагдацад рамыг соль", true); return; }
    km += 25; upd(); wheelUpd();
    PT.forEach((p, i) => { if (!exc[i] && over(i)) { exc[i] = true; viol++; X.row([km, p.n, +W[i].toFixed(1), p.lim, "ХЯЗГААР ХЭТЭРСЭН (үйлчилгээнд)"]);
      X.note(`${p.n} хязгаараас хэтэрлээ — ашиглалтад гаргахыг хориглоно!`, true); } });
    const L = crk(); if (km - kmR[4] >= L.kmf) { broken = true; viol++; X.row([km, "Хажуугийн рам", +L.ac.toFixed(1), +L.ac.toFixed(1), "ХУГАРСАН (a ≥ a_c)"]);
      X.note("Хажуугийн рам хугарлаа: ан цав эгзэгтэй уртад хүрсэн — үзлэгийн давтамж хангалтгүй байв", true); }
    dirty = true; replot();
  }
  function measure() {
    const r = rng(subSeed(seed, 50000 + nm)); nm++; toolT = 2.5;
    if (P.view === "wear") {
      const i = +P.part, p = PT[i], v = Math.round((W[i] + p.sg * r.g()) * 10) / 10; meas.push([i, km, v, repN[i]]); if (meas.length > 160) meas.shift(); toolP = i;
      const q = fit(i); X.row([km, p.n, v, p.lim, q.f ? `таамаг ≈ ${grp(q.L * 1000)} км` : `${q.pts.length} хэмжилт`]); if (q.pts.length >= 3) X.step(0);
    } else {
      const L = crk(), a = L.a(km - kmR[4]), m = MT[P.meth], det = !broken && r() < pod(a, m.a50), am = det ? Math.round(a * (1 + 0.1 * r.g()) * 10) / 10 : -1;
        toolP = 4;
      lastC = [km, MK.indexOf(P.meth), am, repN[4]]; meas.push([4, km, am, repN[4]]); if (meas.length > 160) meas.shift(); X.step(2);
      X.row([km, `Рам — ${m.n}`, det ? am : "—", +L.ac.toFixed(1), det ? "АН ЦАВ ИЛЭРСЭН — солих" : `илрээгүй (POD ${nf(pod(a, m.a50) * 100, 0)} %)`]);
    }
    dirty = true; replot();
  }
  function replace() {
    if (P.view === "wear") {
      const i = +P.part, p = PT[i], used = Math.abs(W[i] - p.w0) / Math.abs(p.lim - p.w0), ok = used >= 0.7 && !exc[i]; if (used < 0.7) early++;
      X.row([km, p.n, +W[i].toFixed(1), p.lim, used < 0.7 ? `эрт сольсон (${nf(used * 100, 0)} % ашигласан)` : exc[i] ? "хэтэрсний дараа сольсон" : `цагтаа сольсон (${nf(used * 100, 0)} %)`]);
      kmR[i] = km; repN[i]++; exc[i] = false; if (ok) X.step(1);
    } else {
      const det = lastC && lastC[3] === repN[4] && lastC[2] > 0; if (!det && !broken) early++;
      X.row([km, "Хажуугийн рам", "—", "—", broken ? "хугарсан рамыг сольсон" : det ? "илэрсэн ан цавтай рамыг сольсон" : "ан цав илрээгүй рамыг сольсон (эрт)"]);
      kmR[4] = km; repN[4]++; broken = false;
    }
    nRep++; upd(); wheelUpd(); dirty = true; replot();
  }
  function monte() {
    const iv = +P.iv, ds = +P.ds, q = mcRun(P.meth, iv, ds);
    if (!tests.some((t) => t[0] === P.meth && t[1] === iv && t[2] === ds)) { tests.push([P.meth, iv, ds]); if (tests.length > 40) tests.shift(); }
    X.row([iv, `MC: ${MT[P.meth].n}`, +q.pf.toFixed(2), PLIM, `зардал ${nf(q.cost, 0)} (үзлэг ${q.ni}, илрэх ${nf(q.pd * 100, 0)} %)`]);
    if (tests.filter((t) => t[2] === ds).length >= 3) X.step(3); dirty = true; replot();
  }
  function summary() {
    const fits = [0, 1, 2, 3].map(fit), nf3 = fits.filter((q) => q.pts.length >= 3).length, errs = fits.map((q, i) => (q.f && Number.isFinite(LT[i]) ? Math.abs(q.L - LT[i]) / LT[i] : null)).filter((e) => e != null);
    const merr = errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : NaN, c = cur(), b = best(), nt = tests.filter((t) => t[2] === +P.ds).length;
    const s = [[nf3 >= 2, 15, `${nf3} эд ангид ≥ 3 хэмжилт хийсэн (≥ 2)`], [errs.length > 0 && merr <= 0.15, 20, `хязгаарт хүрэх гүйлтийн таамгийн дундаж алдаа ${Number.isFinite(merr) ? nf(merr * 100, 0) : "—"} % ≤ ` +
      `15 %`],
      [viol === 0 && km >= 100, 15, viol ? `хязгаар хэтэрсэн/хугарсан ${viol} удаа` : `хязгаар хэтрээгүй (гүйлт ${grp(km * 1000)} км ≥ 100 000)`], [early === 0, 10, `эрт солилт ${early} (≥ 70 % ашиглаж байж солих)`],
      [nt >= 3, 10, `Монте-Карло ${nt} хослол (Δσ = ${+P.ds} МПа) ≥ 3`], [!!c && c.pf <= PLIM, 15, c ? `сонгосон хослол: P_эвдрэл ${nf(c.pf, 2)} % ≤ ${PLIM} %` : "сонгосон хослолд Монте-Карло хийгээгүй"],
      [!!c && !!b && c.pf <= PLIM && c.cost <= b.cost * 1.1, 15, b ? `зардал ${c ? nf(c.cost, 0) : "—"} ≤ 1.1 × хамгийн бага ${nf(b.cost, 0)} (${MT[b.mk].n}, ${grp(b.iv * 1000)} км)` : "P ≤ 0.5 %-ийг хангах хослол " +
        "алга"]];
    const sc = s.reduce((a, q) => a + (q[0] ? q[1] : 0), 0); X.step(4);
    X.result(`<b>Элэгдэл ба гэмтлийн оношилгоо — ${sc}/100</b><br>` + s.map((q) => `${OK(q[0])} ${esc(q[2])}`).join("<br>") +
      `<br>Бодит элэгдлийн хурд (мм / 10 000 км): ${PT.map((p, i) => `${p.s} ${nf(rts[i], 2)}`).join(", ")}. Ан цав: C = 3·10⁻¹², m = 3, Y = 1.12, K_IC = 60 МПа·√м, 5 цикл/км; хязгаар, POD, зардал — сургалтын утга.`);
  }
  const g4 = gate(4);
  const I = {
    title: "Вагоны техникийн оношилгоо: элэгдлийн таамаг, ядрах ан цав, үзлэгийн давтамж",
    goal: "Дугуйн <b>прокат, гребень, колодк, үрэлтийн шаантгийн</b> элэгдлийг гүйлтээр хэмжиж шугаман регрессээр <b>хязгаарт хүрэх гүйлтийг</b> таамаглах, цагтаа солих; хажуугийн рамын ядрах ан цавыг <b>Парисын " +
      "хуулиар</b> загварчилж, үзлэгийн арга ба интервалыг <b>Монте-Карлогоор</b> харьцуулан эвдрэлийн магадлал ≤ 0.5 %, зардал хамгийн бага хослолыг сонгох.",
    kit: ["Хажуугийн рам (ан цав ×6 томруулсан), холхивчийн тулгуур", "Дугуйн хос — прокат ×4, гребень ×2 томруулсан профиль", "Колодк (50 → 14 мм), үрэлтийн шаантаг (элэгдэл 8 мм хүртэл) — сургалтын",
      "Хэмжих шаблон, үзлэгийн мэдрэгч: нүдээр, соронзон нунтаг, хэт авиа, хуйлрах гүйдэл", "Үзлэгийн карт (дэлгэц), Монте-Карло тооцоолол (1500 туршилт)"],
    theory: "<p><b>Элэгдэл</b> гүйлттэй ойролцоогоор шугаман: w(L) = w₀ + v·L + ε (v — хурд, ε — санамсаргүй хэлбэлзэл). ≥ 3 хэмжилтээр хамгийн бага квадратын арга w = a·L + b → хязгаарт хүрэх гүйлт L* = " +
      "(w<sub>хязг</sub> − b)/a. Хязгаар (сургалтын): прокат ≤ 9 мм, гребений зузаан ≥ 24 мм (шинэ 33), колодк ≥ 14 мм, шаантаг ≤ 8 мм. Хэт эрт солих нь зардал, хэтрүүлэх нь аюул.</p>" +
      "<p><b>Ядрах ан цав.</b> Парисын хууль da/dN = C·ΔK<sup>m</sup>, ΔK = Y·Δσ·√(π·a). m = 3 үед a<sup>−½</sup> = a₀<sup>−½</sup> − ½·C·(YΔσ√π)³·N. Эгзэгтэй урт a<sub>c</sub> = (K<sub>IC</sub> / " +
        "(Y·σ<sub>max</sub>))² / π — үүнд хүрвэл хэврэг хугарал. Δσ өсөхөд үлдэх хугацаа ~Δσ⁻³-аар богиносно.</p>" +
      "<p><b>Үзлэгийн давтамж.</b> Илрүүлэх магадлал POD(a) = 1 / (1 + e<sup>−4·(ln a − ln a₅₀)</sup>); a₅₀ — 50 % илрэх урт (нүдээр ≈ 15, соронзон нунтаг ≈ 4, хэт авиа ≈ 3, хуйлрах гүйдэл ≈ 2 мм — сургалтын). " +
        "Монте-Карло: a₀, C, Δσ-ийн тархалттай олон рамыг 2 сая км хүртэл «гүйлгэж», үзлэг бүрт POD-оор илрүүлнэ → P<sub>эвдрэл</sub> ба зардал = n<sub>үзлэг</sub>·c + P<sub>илрэх</sub>·120 + " +
        "P<sub>эвдрэл</sub>·5000.</p>",
    safety: "Үзлэг, хэмжилтийг вагоныг тоормослож, дугуйн доор тулгуур тавьж, «Хүн ажиллаж байна» дохио байрлуулсны дараа хийнэ; соронзон нунтгийн болон хэт авианы шалгалтад зөвхөн гэрчилгээтэй ажилтан оролцож, тоног " +
      "төхөөрөмжийн хүчдэл, соронзон оронд болгоомжилно; хязгаараас хэтэрсэн эд ангитай, ан цавтай рамтай вагоныг ашиглалтад гаргахыг хориглоно.",
    steps: ["Эд анги сонгож, гүйлт нэмэх бүрт хэмжилт хийж бүртгэ (≥ 3 цэг)", "Шугаман регрессээр хязгаарт хүрэх гүйлтийг таамаглаж, хязгаар хүрэхээс өмнө (≥ 70 % ашиглаад) соль",
      "«Ан цав» харагдац: Δσ ба эгзэгтэй урт a_c-г судалж, сонгосон аргаар рамыг үзлэгд", "«Үзлэгийн эрсдэл»: арга × интервалын ≥ 3 хослолыг Монте-Карлогоор харьцуулж P ≤ 0.5 %, зардал хамгийн бага хослолыг сонго",
        "Дүгнэлт"],
    params: [
      { k: "view", n: "Харагдац", opts: [["wear", "Элэгдэл (гүйлтээр)"], ["crack", "Ан цав (Парисын хууль)"], ["risk", "Үзлэгийн эрсдэл (Монте-Карло)"]], v: "wear" },
      { k: "part", n: "Эд анги", opts: [["0", "Дугуйн прокат"], ["1", "Гребений зузаан"], ["2", "Колодкийн зузаан"], ["3", "Үрэлтийн шаантаг"]], v: "0" },
      { k: "meth", n: "Үзлэгийн арга", opts: MK.map((k) => [k, `${MT[k].n} (a₅₀ ≈ ${MT[k].a50} мм, үнэ ${MT[k].c})`]), v: "vis" },
      { k: "iv", n: "Үзлэгийн интервал", opts: IVS.map((v) => [String(v), `${grp(v * 1000)} км`]), v: "200" },
      { k: "ds", n: "Хүчдлийн далайц Δσ", u: "МПа", min: 50, max: 120, step: 5, v: 80 },
    ],
    actions: [{ k: "run", n: "Гүйлт +25 000 км", icon: "arrow", pri: true }, { k: "meas", n: "Хэмжих / үзлэг хийх", icon: "eye" }, { k: "repl", n: "Солих", icon: "reset" },
      { k: "mc", n: "Монте-Карло", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гүйлт солилтоос хойш, мянган км", y: `${PT[0].n}, мм`, type: "both", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Шугаман таамаг", c: "#f59e0b" }], lines: [{ y: PT[0].lim,
      n: `хязгаар ${PT[0].lim} мм`, c: "#dc2626" }] },
    cols: ["Гүйлт, мян.км", "Эд анги / арга", "Утга", "Хязгаар", "Тайлбар"],
    view: { pos: [0.4, 6.2, 18.6], target: [0.4, 1.5, 0] },
    reset() {
      seedInit(newSeed()); km = 0; kmR = [0, 0, 0, 0, 0]; repN = [0, 0, 0, 0, 0]; exc = [false, false, false, false]; meas = []; nm = 0; viol = early = nRep = 0;
        broken = false; tests = []; lastC = null;
      upd(); wheelUpd(); X.clearRows(); X.result(null); setView(); dirty = true;
    },
    onParam(k) { if (k === "view" || k === "part" || k === "meth" || k === "ds") setView(); else if (k === "iv") replot(); dirty = true; },
    onAction(k) { if (k === "run") runKm(); else if (k === "meas") measure(); else if (k === "repl") replace(); else if (k === "mc") monte();
      else if (k === "chk") summary(); },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); look(dt); if (g4(dt) && (dirty || toolT > 0)) { dirty = false; draw(); } },
    read() {
      const i = +P.part, q = fit(i), L = crk(), c = cur(), lm = q.pts.length ? q.pts[q.pts.length - 1][1] : null;
      return [["Гүйлт", grp(km * 1000), "км"], [`${PT[i].n} (сүүлийн хэмжилт)`, lm == null ? "—" : nf(lm, 1), "мм"], ["Хязгаарт хүрэх гүйлт (таамаг)", q.f ? grp(q.L * 1000) : "— (≥ 3 хэмжилт)", q.f ? "км" : ""],
        ["Ан цавын эгзэгтэй урт a_c", nf(L.ac, 1), "мм"], ["Рамын сүүлийн үзлэг", lastC && lastC[3] === repN[4] ? (lastC[2] > 0 ? `илэрсэн, a ≈ ${nf(lastC[2], 1)} мм` : "илрээгүй") : broken ? "ХУГАРСАН" : "—"],
        ["Үзлэг: арга · интервал", `${MT[P.meth].n} · ${grp(+P.iv * 1000)} км`], ["Монте-Карло: P_эвдрэл · зардал", c ? `${nf(c.pf, 2)} % · ${nf(c.cost, 0)}` : "—"], ["Хэтэрсэн / эрт солилт", `${viol} / ${early}`]];
    },
    busy: () => toolT > 0,
    snap: () => ({ sd: seed, km, kr: kmR.slice(), rn: repN.slice(), ex: exc.map((b) => (b ? 1 : 0)), ms: meas.map((q) => [q[0], q[1], q[2], q[3]]), nm, vi: viol, ea: early, nr: nRep, br: broken,
      ts: tests.map((t) => t.slice()), lc: lastC }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seedInit(int(s.sd, 1, 4294967295, seed)); km = Math.round(num(s.km, 0, 5000, 0) / 25) * 25;
      const arr = (v, n, f) => (Array.isArray(v) && v.length === n ? v.map(f) : null);
      kmR = arr(s.kr, 5, (v) => Math.min(km, Math.round(num(v, 0, 5000, 0) / 25) * 25)) || [0, 0, 0, 0, 0];
        repN = arr(s.rn, 5, (v) => int(v, 0, 999, 0)) || [0, 0, 0, 0, 0];
      exc = arr(s.ex, 4, (v) => v === 1) || [false, false, false, false];
      meas = (Array.isArray(s.ms) ? s.ms.slice(-160) : []).filter((q) => Array.isArray(q) && q.length === 4).map((q) => [int(q[0], 0, 4, 0), num(q[1], 0, 5000, 0), num(q[2], -1, 200, 0), int(q[3], 0, 999, 0)]);
      nm = int(s.nm, 0, 1e6, 0); viol = int(s.vi, 0, 9999, 0); early = int(s.ea, 0, 9999, 0); nRep = int(s.nr, 0, 9999, 0); broken = s.br === true;
      tests = (Array.isArray(s.ts) ? s.ts.slice(-40) : []).filter((t) => Array.isArray(t) && t.length === 3 && MK.includes(t[0]) && IVS.includes(+t[1])).map((t) => [t[0], +t[1], int(t[2], 50, 120, 80)]);
      lastC = Array.isArray(s.lc) && s.lc.length === 4 ? [num(s.lc[0], 0, 5000, 0), int(s.lc[1], 0, 3, 0), num(s.lc[2], -1, 200, -1), int(s.lc[3], 0, 999, 0)] : null;
      upd(); wheelUpd(); setView(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

L.sim("wgx", (X, mode, sub) => (M[mode] || M.brake)(X, sub));
})();
